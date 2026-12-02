/**
 * 使用物品（按配置的道具 id 逐个消耗，日常任务形态，单链）
 *
 * 玩法：背包里有些道具需要「用掉」才有收益（资源箱、经验道具、材料等）。
 *   本功能按用户配置的道具 id 列表，逐个发 815 消耗，直到用完或触顶。
 *
 * 协议（2026-12-01 口袋管家运行时观测）：
 *   815 RequestId.ITEM_USE，JSON send，载荷 {itemid, amount}
 *   应答 {itemId, amount}，其中 amount 是「使用后的剩余数量」——可直接当下一轮的持有量用。
 *   实证：itemid=1700039 连续 8 发，应答 amount 从 708 递减到 705，确认为逐个消耗。
 *
 * 判据：持有量走 gameData.itemAmount(id) 权威读；发之前先查，为 0 即跳过该 id。
 *   不做本地扣减推算——应答回的 amount 就是最新权威值，直接采用。
 *
 * 安全闸（重要）：本功能会真实消耗道具，故默认关闭，且必须显式配置 itemIds 才发一包。
 *   单轮最多用 MAX_PER_ROUND 个，防止配错 id 时瞬间清空背包。
 *
 * 合规：只发 815，不 OpenUI；不行军不参战，offInCombat:false。
 */
import { CODE_NOT_SENT, rejectText } from '../../../core/util.js';
import { createLog } from '../../../core/log.js';
import { gameData } from '../../../core/game-api.js';
import { reactor } from '../../../core/reactor.js';
import { createCycle } from '../../../core/cycle.js';

import { CMD_ITEM_USE } from './constants.js';

/** @type {ReturnType<createLog>} 模块日志器（tag=ITEM-USE） */
const log = createLog('ITEM-USE');

/** @type {number} 无道具可用时的巡检间隔（毫秒） */
const IDLE_TICK_MS = 1000 * 60 * 30;

/** @type {number} 单轮最多使用个数：配错 id 时的保险丝，防止瞬间清空背包 */
const MAX_PER_ROUND = 50;

/** @type {number} 连续被拒达此次数后拉长退避 */
const REJECT_BACKOFF_AT = 3;

/** @type {object|null} 网络底座 */
var net;

/** @type {object|null} reactor 上下文 */
var ctxRef = null;

/** @type {number[]} 要消耗的道具 id 列表（面板配置） */
var itemIds = [];

/** @type {number} 连续被拒次数 */
var rejectStreak = 0;

/** @type {number} 本功能累计使用个数（仅日志/面板展示） */
var usedTotal = 0;

/**
 * 读某道具当前持有量；取不到按 0 处理（宁可不动，不可误判有货）。
 * @param {number} id 道具 id
 * @returns {number}
 */
function held(id) {
  try {
    return Number(gameData.itemAmount(id)) || 0;
  } catch (e) {
    return 0;
  }
}

/**
 * 用掉一个。永不 reject。
 * @param {number} id 道具 id
 * @returns {Promise<{ok:boolean, code:number, remain?:number, raw?:*, reason?:string}>}
 */
async function useOne(id) {
  var ret = await net.sendGuarded(CMD_ITEM_USE, { itemid: id, amount: 1 }, {
    onError: function (err) {
      log.warn('cmd 815 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) return { ok: false, code: code, raw: ret && ret.data, reason: ret && ret.reason };
  var d = ret.data;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (e) {
      d = null;
    }
  }
  var remain = d && d.amount !== undefined ? Number(d.amount) : undefined;
  return { ok: true, code: code, remain: remain };
}

/**
 * cycle 单轮：按配置的 id 列表逐个消耗，直到用完或触顶。
 * @returns {Promise<number>} 下一次扫描间隔（毫秒）
 */
async function cycleRun() {
  if (!itemIds.length) return IDLE_TICK_MS; // 未配置：静默，不刷包
  var n = 0;
  for (var i = 0; i < itemIds.length; i++) {
    if (!ctxRef || !ctxRef.alive()) return 0;
    var id = itemIds[i];
    while (n < MAX_PER_ROUND && ctxRef.alive()) {
      if (held(id) <= 0) break;
      var r = await useOne(id);
      if (!ctxRef.alive()) return 0;
      if (!r.ok) {
        rejectStreak++;
        log.info('use %d rejected (streak #%d). code=%s;data=%s', id, rejectStreak, r.code, rejectText(r) || '-');
        break;
      }
      n++;
      usedTotal++;
      rejectStreak = 0;
      if (n % 10 === 0) log.info('used %d items so far.', n);
      // 应答带剩余量：为 0 即该 id 清空，直接跳出
      if (r.remain !== undefined && r.remain <= 0) break;
    }
    if (n >= MAX_PER_ROUND) {
      log.warn('hit per-round cap %d, will continue next round.', MAX_PER_ROUND);
      break;
    }
  }
  if (n > 0) log.info('round done: used %d, total %d.', n, usedTotal);
  // 还有货就立刻再来一轮，否则按巡检间隔
  var anyLeft = itemIds.some(function (id) {
    return held(id) > 0;
  });
  if (anyLeft && n >= MAX_PER_ROUND) return 1000;
  return anyLeft ? IDLE_TICK_MS : IDLE_TICK_MS * 2;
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
 * 配置变更：解析面板给的 id 列表。
 * @param {object} cfg 面板配置
 */
function configure(cfg) {
  var raw = cfg && cfg.itemIds;
  var list = [];
  if (Array.isArray(raw)) {
    list = raw.map(Number).filter(function (v) {
      return Number.isInteger(v) && v > 0;
    });
  } else if (typeof raw === 'string') {
    list = raw
      .split(/[\s,，、]+/)
      .map(Number)
      .filter(function (v) {
        return Number.isInteger(v) && v > 0;
      });
  }
  itemIds = list;
  log.info('configured %d item id(s): %s', itemIds.length, itemIds.join(',') || '-');
}

/**
 * 运行：复位 → 立即判一拍。
 * @param {object} ctx reactor 上下文
 */
function run(ctx) {
  ctxRef = ctx;
  rejectStreak = 0;
  log.info('started with %d id(s).', itemIds.length);
  cycle.kick();
}

/**
 * 注册说明书：日常任务形态——启用开关 + 道具 id 输入 + 一行进度。
 */
reactor.register({
  id: 'itemUse',
  label: '使用物品',
  storageKey: 'pocketcc.feat.itemUse',
  symbols: ['dataCenter'],
  places: ['base', 'world'],
  kinds: ['homeland'],
  offInCombat: false,
  defaults: { enabled: false, itemIds: '' },
  fields: [
    {
      key: 'itemIds',
      type: 'string',
      label: '道具ID',
      hint: '逗号分隔，如 1700039,1700040',
      get: function () {
        return itemIds.join(',');
      },
      set: function (v) {
        configure({ itemIds: v });
      },
    },
    {
      key: '_itemUseInfo',
      type: 'text',
      label: '今日',
      get: function () {
        if (!itemIds.length) return '未配置道具';
        return '已用 ' + usedTotal + ' 个';
      },
    },
  ],
  toModuleCfg: function (cfg) {
    return { itemIds: cfg.itemIds || '' };
  },
  configure: configure,
  install: install,
  run: run,
});

// 单测导出（运行期无消费方）
export { held, useOne, configure, install as installForTest };
/** 单测专用：复位在飞态 */
export function resetForTest() {
  rejectStreak = 0;
  usedTotal = 0;
  itemIds = [];
}
