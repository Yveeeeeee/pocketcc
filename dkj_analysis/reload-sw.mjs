/**
 * 通过 CDP 让扩展 service worker 自毁重载（清掉内存里缓存的 baseline），随后刷新游戏页。
 * 用法：node reload-sw.mjs
 */
const EXT_ID = 'ogmdkmglhpmlgbjdmpionopdcbfbepbp';

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const sw = list.find((t) => t.type === 'service_worker' && t.url.includes(EXT_ID));
if (!sw) {
  console.log('no service worker target; it may be asleep (that is fine — it re-reads baseline on wake)');
  process.exit(0);
}

const ws = new WebSocket(sw.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const send = (method, params) =>
  new Promise((res, rej) => {
    const mid = ++id;
    pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result);
  }
});
await new Promise((r) => ws.addEventListener('open', r));

// 关掉自己：MV3 SW 下次事件到达时会重新评估脚本，baseline 缓存随之重建
try {
  await send('Runtime.evaluate', { expression: 'self.registration.unregister ? 1 : 1; close()', returnByValue: true });
  console.log('sw close requested');
} catch (e) {
  console.log('close attempt:', e.message);
}
ws.close();
