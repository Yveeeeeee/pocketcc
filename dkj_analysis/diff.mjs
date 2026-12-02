/**
 * 差集：dashcam 观测到的 cmd vs pocketcc 协议注册表。
 * 用法：node diff.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PCC = 'C:/Users/yve10/Desktop/pocketcc';
const OUT = path.join(PCC, 'dkj_analysis');

// 1) 载入注册表
const regDir = path.join(PCC, 'scripts/protocol/registry');
const reg = new Map(); // cmd -> entry
for (const f of fs.readdirSync(regDir)) {
  if (!f.endsWith('.mjs')) continue;
  const mod = await import(pathToFileURL(path.join(regDir, f)).href);
  for (const e of mod.default || []) {
    const prev = reg.get(e.cmd);
    if (prev) {
      prev.dirs.add(e.dir);
      prev.notes.push(e.note || '');
      prev.feats.push(...(e.usages || []).map((u) => u.feat));
    } else {
      reg.set(e.cmd, {
        cmd: e.cmd,
        dirs: new Set([e.dir]),
        notes: [e.note || ''],
        feats: (e.usages || []).map((u) => u.feat),
      });
    }
  }
}

// 2) 载入观测
const summary = JSON.parse(fs.readFileSync(path.join(OUT, 'capture-summary.json'), 'utf8'));
const observed = summary.rows;

// 3) 分类
const buckets = {
  covered: [], // 观测到且注册表已有
  missing: [], // 观测到但注册表没有 —— 补齐候选
  pushOnly: [], // 只有推送、没有 C2S
};

const dirSet = new Map();
for (const r of observed) {
  let d = dirSet.get(r.cmd) || new Set();
  d.add(r.dir);
  dirSet.set(r.cmd, d);
}

for (const r of observed) {
  const dirs = dirSet.get(r.cmd);
  const e = reg.get(r.cmd);
  const names = r.names.join(' / ');
  const rec = { cmd: r.cmd, names, dirs: [...dirs], count: r.count };
  if (e) {
    rec.regDirs = [...e.dirs];
    rec.feats = [...new Set(e.feats)].filter(Boolean);
    rec.note = e.notes.find(Boolean) || '';
    buckets.covered.push(rec);
  } else {
    buckets.missing.push(rec);
  }
}

// 按 cmd 合并同 cmd 多 dir
function merge(rows) {
  const m = new Map();
  for (const r of rows) {
    const cur = m.get(r.cmd);
    if (!cur) m.set(r.cmd, { ...r, dirs: [...new Set(r.dirs)], count: r.count });
    else {
      cur.count += r.count;
      r.dirs.forEach((d) => { if (!cur.dirs.includes(d)) cur.dirs.push(d); });
    }
  }
  return [...m.values()].sort((a, b) => a.cmd - b.cmd);
}

const cov = merge(buckets.covered);
const mis = merge(buckets.missing);

const report = {
  registryTotal: reg.size,
  observedDistinctCmd: dirSet.size,
  covered: cov.length,
  missing: mis.length,
  coverageRate: ((cov.length / dirSet.size) * 100).toFixed(1) + '%',
  missingList: mis,
  coveredList: cov,
};
fs.writeFileSync(path.join(OUT, 'diff-result.json'), JSON.stringify(report, null, 2));

let md = `# 口袋管家实测 cmd vs pocketcc 协议注册表\n\n`;
md += `- pocketcc 注册表条目：**${reg.size}**\n`;
md += `- 本次实测到不同 cmd：**${dirSet.size}**\n`;
md += `- 注册表已覆盖：**${cov.length}**\n`;
md += `- 注册表缺失（补齐候选）：**${mis.length}**\n`;
md += `- 覆盖率：**${report.coverageRate}**\n\n`;
md += `## 缺失清单（按 cmd）\n\n| cmd | name | 方向 | 次数 |\n|---|---|---|---|\n`;
for (const r of mis) md += `| ${r.cmd} | ${r.names || '(未知)'} | ${r.dirs.join(',')} | ${r.count} |\n`;
md += `\n## 已覆盖（抽样 40 条）\n\n| cmd | name | 归属 feat |\n|---|---|---|\n`;
for (const r of cov.slice(0, 40)) md += `| ${r.cmd} | ${r.names} | ${(r.feats || []).slice(0, 2).join(',')} |\n`;
fs.writeFileSync(path.join(OUT, 'diff-report.md'), md);

console.log(`registry=${reg.size} observed=${dirSet.size} covered=${cov.length} missing=${mis.length} rate=${report.coverageRate}`);
console.log('missing cmds:', mis.map((r) => r.cmd).join(','));
