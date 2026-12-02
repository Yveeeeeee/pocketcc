const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
function esc(k) {
  return [...k].map((c) => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');
}
function has(k) {
  return s.includes(k) || s.includes(esc(k));
}
const words = ['购物车一键购买', '军级奖励', '免费抽奖', '活动日历', '使用物品', '基础设置', '晚风'];
console.log('--- 中文 ---');
words.forEach((k) => console.log('  ' + k.padEnd(10), has(k)));
console.log('--- 标识 ---');
['shopCart', 'vipDaily', 'casinoFree', 'activityCalendar', 'playerBasics', 'pc-en', 'pc-new'].forEach((k) =>
  console.log('  ' + k.padEnd(18), s.includes(k)),
);
console.log('--- 欢迎弹窗是否已移除 ---');
['pcw-card', 'pcw-btn', 'pcw-title', 'pocketcc-welcome-host'].forEach((k) =>
  console.log('  ' + k.padEnd(22), s.includes(k)),
);
console.log('--- 协议号 ---');
[2002, 4203, 4204, 867, 868].forEach((n) => console.log('  ' + n, s.includes(String(n))));
console.log('文件大小:', (s.length / 1024 / 1024).toFixed(2), 'MB');
