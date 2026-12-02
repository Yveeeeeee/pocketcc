/**
 * 购物车一键购买（每日购物车全量购买，日常任务形态，单链）
 *
 * 玩法：游戏内「购物车」是一个跨商店的收藏夹——把各商店想买的东西勾好份数放进去，
 *   每天可以一次性按购物车清单下单，买完次日再买。
 *
 * 协议（2026-12-02 采集实证，含 s=0 成功样本）：
 *   4204 SHOPPING_CAR_INFO，sendPB，载荷 {header:{}, shoppingCarInfo:{}}
 *     → {shoppingCarInfo:{singleShopData:[{shopType, productPurchasedData:[
 *          {productId, chooseNum, purchasedBuyNum}]}]}}
 *   4203 SHOPPING_CAR_BUY，sendPB，载荷
 *     {header:{}, shoppingCarBuy:{shopData:[{shopType, productData:[{productId, buyNum}]}]}}
 *     → {shoppingCarBuy:{reward, shopPurchasedInfo}}
 *
 * 判据（全部走服务器权威读，不做本地推测）：
 *   待买数 = chooseNum - purchasedBuyNum；> 0 的才下单。
 *   买完立刻重查 4204，直到全部 purchasedBuyNum >= chooseNum（或触顶/失败）为止。
 *   因此「今日已买完」是查出来的，不是本地记账推的——换设备、重装都不会重复买。
 *
 * 调度：查 → 有差额就下单 → 再查 → 无差额睡到日界。
 *   日界按本地 0 点 + 5 分钟缓冲（与其它日常 feat 同口径），另加 30 分钟巡检兜底，
 *   防「购物车每日重置时间不是整日」的情况。
 *
 * 安全：
 *   - 只买「已在购物车里勾好」的东西（chooseNum 由玩家在游戏内设定），本功能不自己挑商品。
 *   - 单轮最多下单 MAX_BUY_PER_ROUND 次，防服务端计数异常导致死循环。
 *   - 默认关闭：涉及消耗货币，需玩家主动勾选。
 *
 * 合规：只发 4203/4204，不 OpenUI、不改游戏本地态；不行军不参战，offInCombat:false。
 */
import { CODE_NOT_SENT, rejectText, safeParse } from '../../../core/util.js';
import { createLog } from '../../../core/log.js';
import { reactor } from '../../../core/reactor.js';
import { createCycle } from '../../../core/cycle.js';

import { CMD_SHOPPING_CAR_INFO, CMD_SHOPPING_CAR_BUY } from './constants.js';

/** @type {ReturnType<createLog>} 模块日志器（tag=SHOP-CART） */
const log = createLog('SHOP-CART');

/** @type {number} 日切唤醒缓冲（毫秒） */
const DAY_ROLL_BUFFER_MS = 1000 * 60 * 5;

/** @type {number} 无待买项后的巡检间隔（毫秒）：非日界也偶尔回查 */
const IDLE_TICK_MS = 1000 * 60 * 30;

/** @type {number} 单轮最多下单次数：防服务端计数异常导致死循环 */
const MAX_BUY_PER_ROUND = 10;

/** @type {number} 连续被拒达此次数后拉长退避 */
const REJECT_BACKOFF_AT = 3;

/** @type {object|null} 网络底座 */
var net;

/** @type {object|null} reactor 上下文 */
var ctxRef = null;

/** @type {number} 连续被拒次数 */
var rejectStreak = 0;

/** @type {number} 今日累计购买的商品条目数（面板展示用） */
var boughtToday = 0;

/** @type {string|null} boughtToday 归属的游戏日 */
var boughtDay = null;

/** @type {number} 最近一次查询到的待买条目数（面板展示用） */
var pendingCount = 0;

/** @type {string} 最近一次结果摘要 */
var lastResult = '';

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
 * 本地日键。
 * @returns {string}
 */
function localDay() {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

/**
 * 查购物车，算出待买清单。
 * @returns {Promise<{ok:boolean, code:number, shops:Array<{shopType:number,productData:Array<{productId:number,buyNum:number}>}>, pending:number, reason?:string}>}
 */
async function queryCart() {
  var ret = await net.sendGuarded(
    CMD_SHOPPING_CAR_INFO,
    { header: {}, shoppingCarInfo: {} },
    {
      protocol: 'sendPB',
      onError: function (err) {
        log.warn('cmd 4204 send threw: %s', err && err.message);
      },
    }
  );
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) {
    return { ok: false, code: code, shops: [], pending: 0, reason: ret && ret.reason };
  }
  var d = safeParse(ret.data);
  if (!d || typeof d !== 'object') {
    return { ok: false, code: code, shops: [], pending: 0 };
  }
  // 应答外层可能包一层 header；singleShopData 在 shoppingCarInfo 下
  var info = d.shoppingCarInfo || d;
  var single = Array.isArray(info.singleShopData) ? info.singleShopData : [];
  var shops = [];
  var pending = 0;
  for (var i = 0; i < single.length; i++) {
    var s = single[i] || {};
    var list = Array.isArray(s.productPurchasedData) ? s.productPurchasedData : [];
    var need = [];
    for (var j = 0; j < list.length; j++) {
      var p = list[j] || {};
      var want = Number(p.chooseNum) || 0;
      var got = Number(p.purchasedBuyNum) || 0;
      var diff = want - got;
      if (diff > 0 && p.productId) {
        need.push({ productId: Number(p.productId), buyNum: diff });
        pending++;
      }
    }
    if (need.length) shops.push({ shopType: Number(s.shopType), productData: need });
  }
  return { ok: true, code: code, shops: shops, pending: pending };
}

/**
 * 下单一次。
 * @param {Array<{shopType:number,productData:Array}>} shops 待买清单
 * @returns {Promise<{ok:boolean, code:number, items:number, reason?:string}>}
 */
async function buyOnce(shops) {
  var body = { header: {}, shoppingCarBuy: { shopData: shops } };
  var ret = await net.sendGuarded(CMD_SHOPPING_CAR_BUY, body, {
    protocol: 'sendPB',
    onError: function (err) {
      log.warn('cmd 4203 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) {
    return { ok: false, code: code, items: 0, reason: ret && ret.reason };
  }
  var d = safeParse(ret.data);
  var items = 0;
  if (d && typeof d === 'object') {
    var r = (d.shoppingCarBuy && d.shoppingCarBuy.reward) || d.reward;
    if (r && Array.isArray(r.items)) items = r.items.length;
  }
  return { ok: true, code: code, items: items };
}

/**
 * cycle 单轮：查 → 有差额就买 → 再查 → 择时。
 * @returns {Promise<number>} 下一次扫描间隔（毫秒）
 */
async function cycleRun() {
  if (boughtDay !== localDay()) {
    boughtDay = localDay();
    boughtToday = 0;
  }
  var q = await queryCart();
  if (!ctxRef || !ctxRef.alive()) return 0;
  if (!q.ok) {
    rejectStreak++;
    log.info('cart query failed (streak #%d). code=%s;data=%s', rejectStreak, q.code, rejectText(q) || '-');
    return rejectStreak >= REJECT_BACKOFF_AT ? IDLE_TICK_MS * 4 : IDLE_TICK_MS;
  }
  rejectStreak = 0;
  pendingCount = q.pending;
  if (q.pending <= 0) {
    lastResult = boughtToday > 0 ? '今日已买 ' + boughtToday + ' 项' : '购物车无待买';
    log.info('cart empty (bought %d today).', boughtToday);
    return msToDayRoll();
  }
  // 有差额：下单，最多 MAX_BUY_PER_ROUND 轮
  var round = 0;
  var totalItems = 0;
  while (round < MAX_BUY_PER_ROUND && ctxRef.alive()) {
    var r = await buyOnce(q.shops);
    if (!ctxRef.alive()) return 0;
    if (!r.ok) {
      rejectStreak++;
      lastResult = '下单被拒';
      log.info('buy rejected (streak #%d). code=%s;data=%s', rejectStreak, r.code, rejectText(r) || '-');
      break;
    }
    round++;
    totalItems += r.items;
    boughtToday += q.pending;
    log.info('cart buy round #%d ok: %d entry(ies), %d item(s).', round, q.pending, r.items);
    // 买完立刻重查，看还有没有差额
    q = await queryCart();
    if (!ctxRef || !ctxRef.alive()) return 0;
    if (!q.ok) break;
    pendingCount = q.pending;
    if (q.pending <= 0) break;
  }
  lastResult = totalItems > 0 ? '已购 ' + boughtToday + ' 项' : '待买 ' + pendingCount + ' 项';
  if (round >= MAX_BUY_PER_ROUND) log.warn('hit per-round cap %d, will retry next round.', MAX_BUY_PER_ROUND);
  // 还有待买就立刻再来一轮；否则睡到日界
  if (q.ok && q.pending > 0) return 1000;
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
  boughtToday = 0;
  boughtDay = localDay();
  lastResult = '';
  log.info('started.');
  cycle.kick();
}

/**
 * 注册说明书：地图限定 base/world；日常任务形态——启用开关 + 一行只读状态。
 */
reactor.register({
  id: 'shopCart',
  label: '购物车一键购买',
  storageKey: 'pocketcc.feat.shopCart',
  symbols: ['dataCenter'],
  places: ['base', 'world'],
  kinds: ['homeland'],
  offInCombat: false,
  defaults: { enabled: false },
  fields: [
    {
      key: '_cartStatus',
      type: 'text',
      label: '状态',
      get: function () {
        if (rejectStreak >= REJECT_BACKOFF_AT) return '未开放';
        if (lastResult) return lastResult;
        return pendingCount > 0 ? '待买 ' + pendingCount + ' 项' : '待检查';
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
export { msToDayRoll, queryCart, buyOnce, install as installForTest };
/** 单测专用：复位在飞态 */
export function resetForTest() {
  rejectStreak = 0;
  boughtToday = 0;
  boughtDay = null;
  pendingCount = 0;
  lastResult = '';
}
