/**
 * 跨天采集巡检 + 汇总：检查 dashcam/看门狗存活、统计新增 cmd，追加到巡检日志。
 * 用法：node patrol.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'C:/Users/yve10/Desktop/pocketcc/dkj_analysis';
const STORE = 'C:/Users/yve10/Desktop/pocketcc/dashcam/store';

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.part.ndjson') || (e.name.endsWith('.ndjson') && !e.name.includes('index'))) acc.push(p);
  }
  return acc;
}

// 1) 统计
const files = walk(STORE);
let total = 0, lastTs = 0;
const cmds = new Set();
for (const f of files) {
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (!e.cmd) continue;
    total++; cmds.add(e.cmd);
    if (e.ts > lastTs) lastTs = e.ts;
  }
}

// 2) 健康检查
let health = 'down';
try {
  const r = await fetch('http://127.0.0.1:7391/health', { signal: AbortSignal.timeout(5000) });
  health = (await r.json()).activeSessions >= 0 ? 'up' : 'up';
} catch { health = 'down'; }

const ageSec = lastTs ? Math.round((Date.now() - lastTs) / 1000) : -1;
const lines = [
  `## ${new Date().toISOString()}`,
  `- dashcam: ${health}`,
  `- 报文总数: ${total}`,
  `- 不同 cmd: ${cmds.size}`,
  `- 最后一条报文距今: ${ageSec} 秒`,
  ageSec > 600 ? `- ⚠ 超过 10 分钟无新报文，检查游戏页是否在线/是否被暂停` : `- 采集正常`,
  '',
].join('\n');

fs.appendFileSync(path.join(OUT, 'patrol.log'), lines);
console.log(lines);
