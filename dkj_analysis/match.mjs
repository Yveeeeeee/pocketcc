/**
 * 交叉匹配：口袋管家 topwar.js 里用到的 RequestId 符号名 vs 本次实测 cmd。
 */
import fs from 'node:fs';

const OUT = 'C:/Users/yve10/Desktop/pocketcc/dkj_analysis';
const diff = JSON.parse(fs.readFileSync(`${OUT}/diff-result.json`, 'utf8'));
const sum = JSON.parse(fs.readFileSync(`${OUT}/capture-summary.json`, 'utf8'));

// 从 topwar.js 动态提取所有 RequestId['XXX'] / RequestId.XXX 引用
const body = fs.readFileSync(`${OUT}/topwar.js`, 'utf8');
const syms = new Set();
for (const m of body.matchAll(/RequestId\s*(?:\[\s*['"]([A-Za-z0-9_]+)['"]\s*\]|\.\s*([A-Za-z_$][\w$]*))/g)) {
  syms.add(m[1] || m[2]);
}

// 观测到的 cmd -> names
const obsByName = new Map();
for (const r of sum.rows) {
  for (const n of r.names) {
    if (!obsByName.has(n)) obsByName.set(n, []);
    obsByName.get(n).push({ cmd: r.cmd, dir: r.dir, count: r.count });
  }
}

const hit = [];
const miss = [];
for (const s of [...syms].sort()) {
  const o = obsByName.get(s);
  if (o) hit.push({ sym: s, hits: o });
  else miss.push(s);
}

const missingSet = new Set(diff.missingList.map((x) => x.cmd));

const report = {
  requestIdSymbolsFound: syms.size,
  matchedInCapture: hit.length,
  unmatched: miss.length,
  details: hit.map((h) => {
    const cmds = [...new Set(h.hits.map((x) => x.cmd))];
    return {
      sym: h.sym,
      cmds,
      dirs: [...new Set(h.hits.map((x) => x.dir))],
      count: h.hits.reduce((a, b) => a + b.count, 0),
      inPccRegistry: cmds.filter((c) => !missingSet.has(c)),
    };
  }),
};
fs.writeFileSync(`${OUT}/kdj-symbol-match.json`, JSON.stringify(report, null, 2));

console.log(`RequestId 符号总数: ${syms.size}`);
console.log(`本次录制命中: ${hit.length}`);
console.log(`未命中: ${miss.length}`);
console.log('\n命中明细:');
for (const d of report.details) {
  console.log(`  ${d.sym.padEnd(34)} -> cmd ${d.cmds.join(',')}  (${d.dirs.join(',')}) x${d.count}  pcc已有:[${d.inPccRegistry.join(',')}]`);
}
console.log('\n未命中(需操作对应功能才会发包):');
console.log('  ' + miss.join(', '));
