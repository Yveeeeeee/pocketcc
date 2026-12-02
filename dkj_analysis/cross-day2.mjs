/**
 * 跨天汇总交叉分析（DAY2）：
 * 找出本次跨天采集(相对 NIGHT1 基线)新增的缺失 cmd，
 * 并把这些 cmd 与 45 个功能缺口做 keyword 映射，标注哪些缺口功能真正产生了新 cmd。
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'C:/Users/yve10/Desktop/pocketcc/dkj_analysis';
const reqid = JSON.parse(fs.readFileSync(path.join(OUT, 'requestid.json'), 'utf8')).table;
const detail = JSON.parse(fs.readFileSync(path.join(OUT, 'cmd-detail.json'), 'utf8'));
const cur = JSON.parse(fs.readFileSync(path.join(OUT, 'diff-result.json'), 'utf8'));
const prev = JSON.parse(fs.readFileSync(path.join(OUT, 'diff-before-toggle.json'), 'utf8'));
const fg = JSON.parse(fs.readFileSync(path.join(OUT, 'feature-gap.json'), 'utf8'));

// cmd -> 权威名（requestid 表是 name->cmd，反查取最小名）
const cmdName = {};
for (const [name, c] of Object.entries(reqid)) {
  if (typeof c !== 'number') continue;
  if (!cmdName[c]) cmdName[c] = name;
}
// cmd-detail 补充字段
const dMap = {};
for (const d of detail) if (d && typeof d.cmd === 'number') dMap[d.cmd] = d;

// 本次相对 NIGHT1 基线新增的缺失 cmd
const prevSet = new Set(prev.missingList.map((r) => r.cmd));
const newCands = cur.missingList.filter((r) => !prevSet.has(r.cmd));

// 45 个功能缺口 -> 关键字
const KW = {
  helpRefugee: ['REFUGEE'], avaBattlefield: ['AVA_BATTLE', 'BATTLEFIELD', '_AVA'],
  airdropActivity: ['AIRDROP_ACT', 'AIRDROP_REWARD', 'AIRDROP'], dwarfMiner: ['DWARF_MINE', 'MINER'],
  carnivalShopping: ['CARNIVAL'], commonTask: ['COMMON_TASK'], pioneerBP: ['PIONEER_BP', 'PIONEER'],
  easterGacha: ['EASTER_GACHA', 'GACHA'], heroSpin: ['HERO_SPIN', '_SPIN'], casino: ['CASINO'],
  treasureShipDelivery: ['TREASURE_SHIP', 'SHIP_DELIVERY'], endlessPve: ['ENDLESS_PVE'],
  limitedExchange: ['LIMITED_EXCHANGE', 'EXCHANGE'], recoveryShop: ['RECOVERY_SHOP', 'RECYCLE'],
  heroGrandSlam: ['GRAND_SLAM'], treasureMap: ['TREASURE_MAP', 'MAP_MERGE'],
  treasureShop: ['TREASURE_SHOP'], treasureBoss: ['TREASURE_BOSS'],
  vip: ['VIP'], weekCard: ['WEEK_CARD', 'TIMECARD', 'TIME_CARD'], monthlyCard: ['MONTH_CARD', 'MONTHLY_CARD'],
  goldBrickLoginGift: ['GOLD_BRICK', 'GOLD_BRICK_ACT'], limitScore: ['LIMIT_SCORE', 'LIMITED_TIME_OFFER_SCORE', 'SCORE_OFFER'],
  financialCenter: ['BULLION'], wilderness: ['WILDERNESS'], empireTreasure: ['EMPIRE_TREASURE'],
  arenaPve: ['ARENA_PVE', 'NBATTLE_ARENA_PVE'], adventure: ['ADVENTURE', 'Adventure'],
  crossPvp: ['CROSS_ARENA', 'CROSS_PVP'], island: ['ISLE', 'ISLAND'],
  dailyQuest: ['DAILY_QUEST', 'DAILY_TASK'], shareBox: ['SHAREBOX', 'SHARE_BOX'],
  airdropExchange: ['AIRDROP_EXCHANGE'], giftCode: ['GIFT_CODE', 'GIFTCODE'],
  skillDecompose: ['SKILL_DECOMPOSE', 'DECOMPOSE'], recruit: ['RECRUIT'], allianceBuild: ['ALLIANCE_BUILD', 'ALLIANCE_GATHER'],
  talent: ['TALENT', 'OFFICER_COLLEGE'], beastAttrView: ['BEAST_ATTR', 'ENIGMA_BEAST'],
  conquerorGather: ['CONQUEROR'], useItem: ['ITEM_USE', 'USE_ITEM'], deleteLowArmy: ['DELETE_LOW', 'LOW_ARMY'],
  trainingArmy: ['TRAINING_ARMY', 'ARMY_TRAIN'], mergeArmy: ['MERGE_ARMY', 'ARMY_MERGE'], donate: ['DONATE'],
};

// 计算本次新增 cmd 里真正产生新样本的（即出现 req:send / req:sendPB / req:sendPBV2 的 C2S 命令）
const newC2S = newCands.filter((r) => r.dirs.some((d) => d.toLowerCase().includes('req')));
const newC2SMap = new Map(newC2S.map((r) => [r.cmd, r]));

// 对每个功能缺口，扫本次新增 C2S cmd 的权威名，命中则标注
const gapMatch = [];
for (const g of fg.gapList) {
  const kws = KW[g.key] || [];
  const hit = [];
  for (const r of newC2S) {
    const name = (cmdName[r.cmd] || r.names || '');
    if (kws.some((k) => name.toUpperCase().includes(k))) hit.push(r.cmd);
  }
  if (hit.length) gapMatch.push({ key: g.key, label: g.label, cmds: hit });
}

const result = {
  day: 'DAY2',
  baselineMissing: prev.missingList.length,
  curMissing: cur.missingList.length,
  newMissingCount: newCands.length,
  newC2SCount: newC2S.length,
  gapNewCmdCount: gapMatch.length,
  newC2S: newC2S.map((r) => {
    const d = dMap[r.cmd];
    const name = cmdName[r.cmd] || r.names || '';
    return {
      cmd: r.cmd, name, dirs: r.dirs, count: r.count,
      reqFields: d ? d.reqKeys : null, respFields: d ? d.respKeys : null, pushFields: d ? d.pushKeys : null,
    };
  }),
  gapMatched: gapMatch,
};
fs.writeFileSync(path.join(OUT, 'cross-day2.json'), JSON.stringify(result, null, 2));
console.log(`基线缺失=${prev.missingList.length} 现值缺失=${cur.missingList.length}`);
console.log(`本次新增缺失cmd=${newCands.length} 其中C2S=${newC2S.length} 命中缺口功能=${gapMatch.length}`);
