/**
 * 免费抽奖（Casino 每日免费次数，日常任务形态，单链）
 *
 * 玩法：娱乐城每天给若干次免费抽取机会，用完后需等次日重置。本功能只做免费线，
 *   付费/消耗道具的抽奖一律不碰。
 *
 * 协议（2026-12-01 实机验证，两发都真打过）：
 *   867 CASINO_QUERY，空载荷，应答 JSON 串 {dayCount, dayFreeCount, lastFreeTime}
 *       - dayFreeCount 是「今天还剩几次免费」，> 0 即可抽。
 *   868 CASINO_GET_REWARD，空载荷，抽一次并直接发奖。
 *       - 无免费次数时返回 code=3 + 文案 activity_120003（业务拒绝，非格式错）。
 *
 * 判据：完全依赖 867 的服务器权威读，不做任何本地推算——免费次数与 lastFreeTime
 *   的口径（跨日重置还是滚动 24h）未经验证，本地猜会错。故每轮先查再决定是否抽。
 *
 * 调度：查 → 有免费次数就抽（抽完立刻再查，连抽直到 0）→ 无次数则睡到日界。
 *   单轮内最多连抽 MAX_DRAW_PER_ROUND 次，防服务端计数异常导致无限抽。
 *
 * 合规：只发 867/868，不 OpenUI、不消耗付费资源；不行军不参战，offInCombat:false。
 */
import { CODE_NOT_SENT, rejectText, safeParse } from '../../../core/util.js';
import { createLog } from '../../../core/log.js';
import { reactor } from '../../../core/reactor.js';
import { createCycle } from '../../../core/cycle.js';

import { CMD_CASINO_QUERY, CMD_CASINO_GET_REWARD } from './constants.js';

/** @type {ReturnType<createLog>} 模块日志器（tag=CASINO-FREE） */
const log = createLog('CASINO-FREE');

/** @type {number} 日切唤醒缓冲（毫秒），对齐其它日常 feat 的日界留白口径 */
const DAY_ROLL_BUFFER_MS = 1000 * 60 * 5;

/** @type {number} 无免费次数后的巡检间隔（毫秒）：非日界也偶尔回查，防重置口径不是整日 */
const IDLE_TICK_MS = 1000 * 60 * 30;

/** @type {number} 单轮连抽上界：防服务端计数异常导致死循环抽奖 */
const MAX_DRAW_PER_ROUND = 20;

/** @type {number} 连续被拒达此次数后拉长退避（活动未开放/本号无此玩法） */
const REJECT_BACKOFF_AT = 3;

/** @type {object|null} 网络底座 */
var net;

/** @type {object|null} reactor 上下文 */
var ctxRef = null;

/** @type {number} 连续被拒次数 */
var rejectStreak = 0;

/** @type {number} 今日已抽次数（仅面板展示与日志，不作判据） */
var drawnToday = 0;

/** @type {string|null} drawnToday 归属的游戏日，跨日清零 */
var drawnDay = null;

/**
 * 距下一个本地日界的毫秒数 + 缓冲；封顶 26h。
 * @returns {number}
 */
function msToDayRoll() {
  var now = new Date();
  var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  var ms = next.getTime() - now.getTime() + DAY_ROLL_BUFFER_MS;
  return Math.min(Math.max(ms, 1000), 1000 * 60 * 60 * 26);
}

/**
 * 本地日键（仅用于 drawnToday 归零，不参与领取裁决）。
 * @returns {string}
 */
function localDay() {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

/**
 * 查一次免费次数。应答是 JSON 串，需自行解析。
 * @returns {Promise<{ok:boolean, free:number, code:number, raw?:*, reason?:string}>}
 */
async function queryFree() {
  var ret = await net.sendGuarded(CMD_CASINO_QUERY, {}, {
    onError: function (err) {
      log.warn('cmd 867 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) return { ok: false, free: 0, code: code, raw: ret && ret.data, reason: ret && ret.reason };
  var d = safeParse(ret.data);
  if (!d || typeof d !== 'object') return { ok: false, free: 0, code: code, raw: ret.data };
  var free = Number(d.dayFreeCount) || 0;
  return { ok: true, free: free, code: code };
}

/**
 * 抽一次。
 * @returns {Promise<{ok:boolean, code:number, raw?:*, reason?:string}>}
 */
async function drawOnce() {
  var ret = await net.sendGuarded(CMD_CASINO_GET_REWARD, {}, {
    onError: function (err) {
      log.warn('cmd 868 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) return { ok: false, code: code, raw: ret && ret.data, reason: ret && ret.reason };
  return { ok: true, code: code, raw: ret.data };
}

/**
 * cycle 单轮：查 → 有次数就连抽 → 按剩余次数择时。
 * @returns {Promise<number>} 下一次扫描间隔（毫秒）
 */
async function cycleRun() {
  if (drawnDay !== localDay()) {
    drawnDay = localDay();
    drawnToday = 0;
  }
  var q = await queryFree();
  if (!ctxRef || !ctxRef.alive()) return 0;
  if (!q.ok) {
    rejectStreak++;
    log.info('casino query failed (streak #%d). code=%s;data=%s', rejectStreak, q.code, rejectText(q) || '-');
    return rejectStreak >= REJECT_BACKOFF_AT ? IDLE_TICK_MS * 4 : IDLE_TICK_MS;
  }
  rejectStreak = 0;
  if (q.free <= 0) {
    log.info('no free draw left today (drawn %d).', drawnToday);
    return msToDayRoll();
  }
  // 有免费次数：连抽到 0 或触顶
  var n = 0;
  while (n < MAX_DRAW_PER_ROUND && ctxRef.alive()) {
    var r = await drawOnce();
    if (!ctxRef.alive()) return 0;
    if (!r.ok) {
      rejectStreak++;
      log.info('draw rejected (streak #%d). code=%s;data=%s', rejectStreak, r.code, rejectText(r) || '-');
      break;
    }
    n++;
    drawnToday++;
    log.info('free draw #%d ok.', drawnToday);
    var again = await queryFree();
    if (!again.ok || again.free <= 0) break;
  }
  if (n >= MAX_DRAW_PER_ROUND) log.warn('hit per-round cap %d, will retry next round.', MAX_DRAW_PER_ROUND);
  // 抽完按剩余次数择时：还有就立刻再查一轮，没有就睡到日界
  var after = await queryFree();
  if (after.ok && after.free > 0) return 1000;
  return msToDayRoll();
}

const cycle = createCycle({ log: log, alive: aliveFn, run: cycleRun, fallback: IDLE_TICK_MS });

/**
 * 运行态读取。
 * @returns {boolean}
 */
function aliveFn() {
  return !!(ctxRef && ctxRef.alive());
}

/**
 * 安装：取网络底座。
 * @param {object} ctx reactor 上下文
 * @returns {boolean}
 */
function install(ctx) {
  ctxRef = ctx;
  net = ctx.net;
  if (!net || !net.install()) {
    log.warn('install failed: pocketcc.net unavailable');
    net = null;
    return false;
  }
  log.info('installed.');
  return true;
}

/**
 * 运行：复位 → 立即判一拍。
 * @param {object} ctx reactor 上下文
 */
function run(ctx) {
  ctxRef = ctx;
  rejectStreak = 0;
  drawnToday = 0;
  drawnDay = localDay();
  log.info('started.');
  cycle.kick();
}

/**
 * 注册说明书：地图限定 base/world；日常任务形态——启用开关 + 一行只读进度。
 */
reactor.register({
  id: 'casinoFree',
  label: '免费抽奖',
  storageKey: 'pocketcc.feat.casinoFree',
  symbols: ['dataCenter'],
  places: ['base', 'world'],
  kinds: ['homeland'],
  offInCombat: false,
  defaults: { enabled: false },
  fields: [
    {
      key: '_casinoInfo',
      type: 'text',
      label: '今日',
      get: function () {
        if (rejectStreak >= REJECT_BACKOFF_AT) return '未开放';
        return drawnToday > 0 ? '已抽 ' + drawnToday + ' 次' : '待抽';
      },
    },
  ],
  toModuleCfg: function () {
    return {};
  },
  install: install,
  run: run,
});

// 单测导出（运行期无消费方）
export { msToDayRoll, queryFree, drawOnce, install as installForTest };
/** 单测专用：复位在飞态 */
export function resetForTest() {
  rejectStreak = 0;
  drawnToday = 0;
  drawnDay = null;
}
