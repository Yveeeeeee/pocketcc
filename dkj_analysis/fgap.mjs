/**
 * 口袋管家 81 项功能 vs pocketcc feats 目录 —— 人工映射 + 缺口清单。
 */
import fs from 'node:fs';
import path from 'node:path';

const PCC = 'C:/Users/yve10/Desktop/pocketcc';
const OUT = path.join(PCC, 'dkj_analysis');
const kdj = JSON.parse(fs.readFileSync(path.join(OUT, 'kdj-features.json'), 'utf8'));

// 列出 pocketcc 所有 feat 目录
const featDirs = [];
for (const cat of fs.readdirSync(path.join(PCC, 'extension/src/feats'))) {
  const catPath = path.join(PCC, 'extension/src/feats', cat);
  if (!fs.statSync(catPath).isDirectory()) continue;
  for (const f of fs.readdirSync(catPath)) {
    if (fs.statSync(path.join(catPath, f)).isDirectory()) featDirs.push({ cat, feat: f });
  }
}

// 口袋管家 key -> pocketcc feat 目录（人工映射；null = pocketcc 无对应）
const MAP = {
  attackMonster: 'auto-hunt',
  createAssembly: 'alliance-rally',
  helpRefugee: null,
  joinAssembly: 'alliance-rally',
  worldBoss: 'source-of-war',
  quickRepair: 'quick-repair',
  avoidAttacked: 'auto-defense',
  fastAttack: 'quick-attack',
  sustainAttack: 'quick-attack',
  avaBattlefield: null,
  airdropActivity: null,
  deepseaTreasure: 'sea-treasure',
  dwarfMiner: null,
  crossTreasure: 'domain-treasure',
  carnivalShopping: null,
  personalDefender: 'alliance-defender',
  specialMineGather: 'wl-mine',
  bargainShop: 'daily-deal',
  commonTask: null,
  pioneerBP: null,
  easterGacha: null,
  heroSpin: null,
  casino: null,
  enigmaSecret: 'secret-realm',
  treasureShipDelivery: null,
  endlessPve: null,
  limitedExchange: null,
  recoveryShop: null,
  gunfightBattle: 'launch-silo',
  heroGrandSlam: null,
  maskMystery: 'mask-dance',
  treasureMap: null,
  treasureShop: null,
  treasureBoss: null,
  dailySupply: 'daily-supply',
  vip: null,
  weekCard: null,
  monthlyCard: null,
  goldBrickLoginGift: null,
  limitScore: null,
  financialCenter: null,
  radar: 'radar-task',
  wilderness: null,
  empireTreasure: null,
  arenaPve: null,
  adventure: null,
  crossPvp: null,
  mineCave: 'mine-cave',
  island: null,
  dailyQuest: null,
  birthdayCake: 'birthday-bless',
  shareBox: null,
  truck: 'truck-intercept',
  titanBless: 'titan-blessing',
  airdropExchange: null,
  giftCode: null,
  gatherResource: 'auto-farm',
  skillDecompose: null,
  recruit: null,
  allianceBuild: null,
  collect: 'auto-coin-collect',
  material: 'armory-material',
  potionFactory: 'potion-craft',
  talent: null,
  enigmaBeastBreed: 'beast-breed',
  beastAttrView: null,
  secretWeapon: 'secret-weapon-drop',
  citySkill: 'city-skill',
  conquerorGather: null,
  useItem: null,
  deleteLowArmy: null,
  trainingArmy: null,
  mergeArmy: null,
  allianceMecha: 'alliance-behemoth',
  relicItem: 'relic-reward',
  donate: null,
  allianceHelp: 'alliance-help',
  allianceGift: 'alliance-gift',
  launchTower: 'launch-silo',
  allianceDefender: 'alliance-defender',
  allianceBP: 'energy-convoy',
};

const rows = kdj.items.map((it) => ({
  key: it.key,
  label: it.label,
  pccFeat: MAP[it.key] || null,
}));

const gaps = rows.filter((r) => !r.pccFeat);
const covered = rows.filter((r) => r.pccFeat);

// pocketcc 有但口袋管家面板无对应的
const usedFeats = new Set(rows.map((r) => r.pccFeat).filter(Boolean));
const pccOnly = featDirs.filter((f) => !usedFeats.has(f.feat));

const report = {
  kdjTotal: rows.length,
  mapped: covered.length,
  gaps: gaps.length,
  pccFeatDirs: featDirs.length,
  pccOnlyCount: pccOnly.length,
  gapList: gaps.map((g) => ({ key: g.key, label: g.label })),
  coveredList: covered,
  pccOnly,
};
fs.writeFileSync(path.join(OUT, 'feature-gap.json'), JSON.stringify(report, null, 2));

let md = `# 口袋管家 vs pocketcc 功能差距（实测面板提取）\n\n`;
md += `- 口袋管家面板功能项：**${rows.length}**\n`;
md += `- pocketcc 已有对应：**${covered.length}**\n`;
md += `- 缺口：**${gaps.length}**\n`;
md += `- pocketcc feat 目录总数：**${featDirs.length}**\n`;
md += `- pocketcc 独有（口袋管家面板无）：**${pccOnly.length}**\n\n`;
md += `## 缺口清单\n\n| # | key | 功能名 |\n|---|---|---|\n`;
gaps.forEach((g, i) => { md += `| ${i + 1} | ${g.key} | ${g.label} |\n`; });
md += `\n## pocketcc 独有\n\n| 分类 | feat |\n|---|---|\n`;
pccOnly.forEach((f) => { md += `| ${f.cat} | ${f.feat} |\n`; });
fs.writeFileSync(path.join(OUT, 'feature-gap.md'), md);

console.log(`口袋管家 ${rows.length} 项 / 已覆盖 ${covered.length} / 缺口 ${gaps.length} / pcc独有 ${pccOnly.length}`);
console.log('\n缺口:');
gaps.forEach((g) => console.log(`  ${g.key.padEnd(24)} ${g.label}`));
console.log('\npcc 独有:');
pccOnly.forEach((f) => console.log(`  ${f.cat}/${f.feat}`));
