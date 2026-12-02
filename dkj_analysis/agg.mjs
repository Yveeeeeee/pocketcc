/**
 * 聚合 dashcam 录制：按 cmd 统计收发、名称、样本，输出汇总 JSON + 可读报告。
 * 用法：node agg.mjs <storeRoot> [outDir]
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2] || 'C:/Users/yve10/Desktop/pocketcc/dashcam/store';
const outDir = process.argv[3] || 'C:/Users/yve10/Desktop/pocketcc/dkj_analysis';

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.ndjson')) acc.push(p);
  }
  return acc;
}

const files = walk(root);
const stats = new Map(); // key = dir|cmd
let total = 0;
const sessions = [];

for (const f of files) {
  if (f.endsWith('index.ndjson')) continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  let n = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (!e.cmd) continue;
    n++; total++;
    const key = `${e.dir}|${e.cmd}`;
    let s = stats.get(key);
    if (!s) {
      s = { dir: e.dir, cmd: e.cmd, names: new Set(), count: 0, firstTs: e.ts, lastTs: e.ts, sample: null, reqBytes: 0 };
      stats.set(key, s);
    }
    s.count++;
    if (e.name) s.names.add(e.name);
    if (e.ts < s.firstTs) s.firstTs = e.ts;
    if (e.ts > s.lastTs) s.lastTs = e.ts;
    if (!s.sample) s.sample = { name: e.name, data: e.data, raw: e.raw ? { c: e.raw.c, o: e.raw.o, s: e.raw.s, binaryLength: e.raw.binaryLength } : null };
    if (e.raw && e.raw.binaryLength) s.reqBytes += e.raw.binaryLength;
  }
  sessions.push({ file: path.basename(f), lines: n });
}

const rows = [...stats.values()].map((s) => ({
  dir: s.dir,
  cmd: s.cmd,
  names: [...s.names],
  count: s.count,
  sampleDataKeys: s.sample && s.sample.data ? Object.keys(s.sample.data).slice(0, 40) : [],
  sampleRaw: s.sample ? s.sample.raw : null,
}));

rows.sort((a, b) => (a.dir === b.dir ? a.cmd - b.cmd : a.dir < b.dir ? -1 : 1));

fs.writeFileSync(path.join(outDir, 'capture-summary.json'), JSON.stringify({ total, files: sessions, rows }, null, 2));

// 可读报告
const byDir = { 'req:send': [], 'req:sendPB': [], 'req:sendPBV2': [], resp: [], push: [], other: [] };
for (const r of rows) (byDir[r.dir] || byDir.other).push(r);

let md = `# dashcam 录制聚合\n\n总报文条数：${total}\n文件：${files.length}\n不同 (dir,cmd) 组合：${rows.length}\n\n`;
for (const k of Object.keys(byDir)) {
  if (!byDir[k].length) continue;
  md += `## ${k}（${byDir[k].length} 个 cmd）\n\n| cmd | name | 次数 |\n|---|---|---|\n`;
  for (const r of byDir[k]) md += `| ${r.cmd} | ${r.names.join(' / ') || '(未知)'} | ${r.count} |\n`;
  md += '\n';
}
fs.writeFileSync(path.join(outDir, 'capture-report.md'), md);

console.log(`total=${total} files=${files.length} distinct(dir,cmd)=${rows.length}`);
console.log(Object.fromEntries(Object.entries(byDir).map(([k,v])=>[k,v.length])));
