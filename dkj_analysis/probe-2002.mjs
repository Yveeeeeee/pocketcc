/**
 * 探测 2002 GET_VIP_DAY_REWARD 的正确载荷格式。
 * 直接在游戏页发不同形状的包，看哪个 s=0。
 */
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const t = list.find((x) => x.type === 'page' && x.url.includes('warh5.rivergame.net'));

const ws = new WebSocket(t.webSocketDebuggerUrl);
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

const EXPR = `
(async () => {
  const p = window.pocketcc;
  const net = p.net;
  const out = [];
  const bodies = [
    ['string', 'vip_freereward1'],
    ['obj_key', { key: 'vip_freereward1' }],
    ['obj_type', { type: 'vip_freereward1' }],
    ['obj_rewardId', { rewardId: 'vip_freereward1' }],
    ['obj_reward', { reward: 'vip_freereward1' }],
    ['obj_empty_arr', { ids: ['vip_freereward1'] }],
    ['num_1', 1],
    ['obj_day', { day: 1 }],
  ];
  for (const [label, body] of bodies) {
    const r = await net.send(2002, body);
    out.push({ label, code: r && r.code, data: r && r.data });
    await new Promise((res) => setTimeout(res, 600));
  }
  return out;
})()
`;

const r = await send('Runtime.evaluate', { expression: EXPR, awaitPromise: true, returnByValue: true });
console.log(JSON.stringify(r.result?.value ?? r, null, 2));
ws.close();
