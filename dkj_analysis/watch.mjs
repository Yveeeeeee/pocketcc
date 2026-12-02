/**
 * 录制看门狗：轮询游戏页，若 pocketcc 未在录制则自动重启录制（扛住登录/切号导致的整页刷新）。
 * 用法：node watch.mjs [intervalSec] [durationMin]
 */
const INTERVAL = Number(process.argv[2] || 3) * 1000;
const DURATION = Number(process.argv[3] || 120) * 60 * 1000;
const t0 = Date.now();

async function pickTarget() {
  try {
    const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
    return list.find((t) => t.type === 'page' && t.url.includes('warh5.rivergame.net')) || null;
  } catch {
    return null;
  }
}

function evaluate(wsUrl, expression) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error('timeout')); }, 10000);
    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id === 1) {
        clearTimeout(timer);
        try { ws.close(); } catch {}
        if (m.result?.exceptionDetails) reject(new Error(JSON.stringify(m.result.exceptionDetails.text || 'exception')));
        else resolve(m.result?.result?.value);
      }
    });
    ws.addEventListener('error', (e) => { clearTimeout(timer); reject(e); });
  });
}

const EXPR = `(() => {
  const p = window.pocketcc;
  if (!p || !p.netCollect) return { state: 'no-pcc' };
  if (p.netCollect.isRecording()) {
    let sock = false;
    try { const m = p.game.get('NetMgr'); sock = !!(m && m.NET && m.NET._socket); } catch (e) {}
    return { state: 'rec', session: p.netCollect.session(), socket: sock };
  }
  try { p.net.reprobeSecondary(); } catch (e) {}
  try { p.netCollect.start({ enabled: true, ingestUrl: 'http://127.0.0.1:7391/ingest', flushSec: 2, note: 'kdj-passive' }); } catch (e) { return { state: 'start-fail', err: String(e && e.message) }; }
  return { state: 'restarted', session: p.netCollect.session() };
})()`;

let last = '';
while (Date.now() - t0 < DURATION) {
  const t = await pickTarget();
  if (!t) {
    if (last !== 'notarget') { console.log(new Date().toISOString(), 'no game page'); last = 'notarget'; }
  } else {
    try {
      const r = await evaluate(t.webSocketDebuggerUrl, EXPR);
      const s = JSON.stringify(r);
      if (s !== last) { console.log(new Date().toISOString(), s); last = s; }
    } catch (e) {
      const s = 'err:' + e.message;
      if (s !== last) { console.log(new Date().toISOString(), s); last = s; }
    }
  }
  await new Promise((r) => setTimeout(r, INTERVAL));
}
console.log('watchdog finished');
