/**
 * 让扩展 service worker 真正重启：先 Stop，再唤醒（重新评估脚本 → 重新读 baseline）。
 * 用法：node restart-sw.mjs
 */
const EXT_ID = 'ogmdkmglhpmlgbjdmpionopdcbfbepbp';

async function targets() {
  return (await (await fetch('http://127.0.0.1:9222/json/list')).json()).filter(
    (t) => t.type === 'service_worker' && t.url.includes(EXT_ID),
  );
}

function rpc(wsUrl) {
  const ws = new WebSocket(wsUrl);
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
  return { ws, send, ready: new Promise((r) => ws.addEventListener('open', r)) };
}

// 1) 连上 SW，问它当前 baseline 里有没有 vipDaily
let t = await targets();
if (!t.length) {
  console.log('SW asleep — waking it by opening a page context');
} else {
  const { ws, send, ready } = rpc(t[0].webSocketDebuggerUrl);
  await ready;
  const r = await send('Runtime.evaluate', {
    expression: `(async()=>{ const res=await fetch(chrome.runtime.getURL('dist/remote.js')); const txt=await res.text(); return { len: txt.length, hasVip: txt.includes('vipDaily'), sha: txt.length }; })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log('SW 读到的 baseline:', JSON.stringify(r.result?.value ?? r));
  // 2) 强制 SW 停掉
  try {
    await send('Runtime.evaluate', { expression: 'self.close ? self.close() : 0', returnByValue: true });
  } catch {}
  ws.close();
}

// 3) 触发一次页面请求，让 SW 冷启动并重新读 baseline
await new Promise((r) => setTimeout(r, 2500));
t = await targets();
console.log('SW targets after close:', t.length);
if (t.length) {
  const { ws, send, ready } = rpc(t[0].webSocketDebuggerUrl);
  await ready;
  const r2 = await send('Runtime.evaluate', {
    expression: `(async()=>{ const res=await fetch(chrome.runtime.getURL('dist/remote.js')); const txt=await res.text(); return { hasVip: txt.includes('vipDaily') }; })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log('重启后 baseline:', JSON.stringify(r2.result?.value ?? r2));
  ws.close();
}
