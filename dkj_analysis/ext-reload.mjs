/**
 * 调用 chrome.runtime.reload() 让扩展整体重启（SW 内存态清空 → 重新读 baseline）。
 * 只重载扩展，不动 Chrome 进程，游戏页刷新后由看门狗自动恢复录制。
 */
const EXT_ID = 'ogmdkmglhpmlgbjdmpionopdcbfbepbp';

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const sw = list.find((t) => t.type === 'service_worker' && t.url.includes(EXT_ID));
if (!sw) {
  console.log('no SW target');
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

try {
  const r = await send('Runtime.evaluate', {
    expression: 'chrome.runtime.reload(); "reload-requested"',
    returnByValue: true,
  });
  console.log('runtime.reload:', JSON.stringify(r.result?.value ?? r));
} catch (e) {
  console.log('reload threw (expected, SW dies):', e.message);
}
ws.close();
