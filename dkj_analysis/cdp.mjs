/**
 * 极简 CDP 客户端：连到 9222，在指定 target 上 Runtime.evaluate 一段表达式并打印结果。
 * 用法：node cdp.mjs <urlSubstr> <exprFile|--expr "js">
 */
import fs from 'node:fs';

const [, , urlSub, ...rest] = process.argv;
if (!urlSub) {
  console.error('usage: node cdp.mjs <urlSubstr> (--expr "js" | <file>)');
  process.exit(1);
}

let expr;
if (rest[0] === '--expr') expr = rest[1];
else expr = fs.readFileSync(rest[0], 'utf8');

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find((t) => t.type === 'page' && t.url.includes(urlSub));
if (!target) {
  console.error('target not found. available:');
  list.forEach((t) => console.error(' ', t.type, t.url));
  process.exit(2);
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

function send(method, params) {
  const mid = ++id;
  return new Promise((res, rej) => {
    pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(JSON.stringify(msg.error)));
    else res(msg.result);
  }
});

await new Promise((r) => ws.addEventListener('open', r));

const r = await send('Runtime.evaluate', {
  expression: `(async()=>{ ${expr} })()`,
  awaitPromise: true,
  returnByValue: true,
  userGesture: true,
});

if (r.exceptionDetails) {
  console.error('EXCEPTION:', JSON.stringify(r.exceptionDetails, null, 2));
} else {
  console.log(JSON.stringify(r.result.value, null, 2));
}
ws.close();
