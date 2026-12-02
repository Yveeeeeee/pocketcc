/**
 * 用已知的口袋管家 RequestId 符号名（静态分析所得 33 个）匹配本次实测 cmd。
 */
import fs from 'node:fs';

const OUT = 'C:/Users/yve10/Desktop/pocketcc/dkj_analysis';
const diff = JSON.parse(fs.readFileSync(`${OUT}/diff-result.json`, 'utf8'));
const sum = JSON.parse(fs.readFileSync(`${OUT}/capture-summary.json`, 'utf8'));

const KNOWN = [
  'ALLIANCE_Assembly_Repatriation', 'NO_QUEUE_HEART', 'LOGIN', 'USE_CASTLE_FACE',
  'ChangeHeroSkillsIndex', 'CHANGE_ARMY_EQUIP_GROUP', 'ITEM_USE', 'GET_WORLD_INFO',
  'RECALL_MARCH', 'ALLIANCE_Assembly_Cancel', 'GET_MARCH_INFO', 'GoldBuyItem',
  'March_Speed_Up_City_Skill_Use', 'MARCH_SPEED_UP', 'GET_TERRITORY_INFO',
  'GET_ALL_MY_MARCH_INFO', 'MOVE_CITY_POSITION', 'MARCH_WORLD_POINT', 'MARCH_WORLD_Build',
  'ALLIANCE_Assembly_Create', 'ALLIANCE_Assembly_Join', 'WORLD_SEARCH_MONSTER',
  'GET_MY_CASTLE_FACE', 'FORGET_HERO_SKILL', 'STUDY_HERO_SKILL', 'DELETE_BUILDING',
  'DELETE_ARMY', 'ARMY_HELP', 'ARMY_HELP_ALL', 'ARMY_BATCH_MERGE', 'BATCH_BUILD_ORDER',
  'ARMY_CANCEL_PRODUCE_ALL', 'CREATE_TREASURE_MAP_DATA',
];

const obsByName = new Map();
for (const r of sum.rows) {
  for (const n of r.names) {
    if (!obsByName.has(n)) obsByName.set(n, []);
    obsByName.get(n).push({ cmd: r.cmd, dir: r.dir, count: r.count });
  }
}

const missingSet = new Set(diff.missingList.map((x) => x.cmd));
const rows = [];
for (const s of KNOWN) {
  const o = obsByName.get(s) || [];
  const cmds = [...new Set(o.map((x) => x.cmd))];
  rows.push({
    sym: s,
    cmds,
    dirs: [...new Set(o.map((x) => x.dir))],
    count: o.reduce((a, b) => a + b.count, 0),
    pccCovered: cmds.filter((c) => !missingSet.has(c)),
    pccMissing: cmds.filter((c) => missingSet.has(c)),
  });
}

fs.writeFileSync(`${OUT}/kdj-symbol-match.json`, JSON.stringify(rows, null, 2));

const hit = rows.filter((r) => r.cmds.length);
console.log(`已知口袋管家 RequestId 符号: ${KNOWN.length}`);
console.log(`本次操作中实际触发: ${hit.length}`);
console.log('');
console.log('符号'.padEnd(34), 'cmd', ' 方向', ' pcc');
for (const r of rows) {
  const st = r.cmds.length ? r.cmds.join(',') : '-';
  const p = r.cmds.length ? (r.pccMissing.length ? '缺失' : '已有') : '-';
  console.log(r.sym.padEnd(34), st.padEnd(8), (r.dirs.join(',') || '-').padEnd(18), p);
}
