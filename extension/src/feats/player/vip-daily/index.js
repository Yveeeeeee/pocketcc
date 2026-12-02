/**
 * 军级奖励（VIP 每日奖励，日常任务形态，单链）
 *
 * 玩法：军级（VIP）等级每天可领一次奖励，次日 0 点重置。
 *
 * 协议（2026-12-02 采集实证，含一条 s=0 成功样本）：
 *   2002 GET_VIP_DAY_REWARD，V1 send（JSON），载荷 **必须是空对象 {}**。
 *   应答 {reward:{items:[{itemId,itemCount}],...}, freeFlag:<unix秒>}
 *
 * 关键校正（早期实现错在这里）：
 *   之前把服务端拒绝文案 `vip_freereward1` 当成入参 key 传，结果永远被拒 s=3，
 *   于是误判成「本号没开放 VIP 功能」。实际上该串只是错误码的回显，正确载荷是 `{}`。
 *   实证：2026-12-02 00:04:17 那条 `{}` 请求返回 s=0 并给了完整奖励清单。
 *
 * 判据：优先用应答里的 freeFlag（服务器权威的下次可领时刻）排程。
 *   拿到 freeFlag → 睡到该时刻 + 小缓冲；没有 freeFlag（异常应答）→ 退回本地日界。
 *   本地不推断「能不能领」，直接发一拍由服务器裁决：可领则成功，不可领则 s=3，
 *   后者按退避拉长间隔，不逐拍硬刷。
 *
 * 直发不回写：脚本发 2002 不经游戏 UI 回调，故用内存镜像 claimedUntil 记录
 *   「本端已知的下次可领时刻」，跨进程 reload 丢失也只会多付一次被拒请求。
 *
 * 合规：只发 2002，不 OpenUI、不改游戏本地态；不行军不参战，offInCombat:false。
 */
import { CODE_NOT_SENT, rejectText, safeParse } from '../../../core/util.js';
import { createLog } from '../../../core/log.js';
import { reactor } from '../../../core/reactor.js';
import { createCycle } from '../../../core/cycle.js';

import { CMD_GET_VIP_DAY_REWARD } from './constants.js';

/** @type {ReturnType<createLog>} 模块日志器（tag=VIP-DAILY） */
const log = createLog('VIP-DAILY');

/** @type {number} 到点唤醒的缓冲（毫秒），避开服务器结算时序 */
const READY_BUFFER_MS = 1000 * 15;

/** @type {number} 未到点时的巡检间隔（毫秒）：有 freeFlag 时纯本地读，零发包 */
const IDLE_TICK_MS = 1000 * 60 * 30;

/** @type {number} 单次睡眠上界（毫秒）：切段防超长定时器漂移 */
const WAIT_CAP_MS = 1000 * 60 * 60 * 6;

/** @type {number} 连续被拒达此次数后拉长退避 */
const REJECT_BACKOFF_AT = 3;

/** @type {object|null} 网络底座 */
var net;

/** @type {object|null} reactor 上下文 */
var ctxRef = null;

/** @type {number} 连续被拒次数，成功即清零 */
var rejectStreak = 0;

/** @type {number} 已知的下次可领时刻（unix 秒）；0 = 未知，需发一拍探 */
var freeFlag = 0;

/** @type {string} 最近一次领取结果摘要（面板展示） */
var lastResult = '';

/**
 * 距下一个本地日界的毫秒数 + 缓冲（无 freeFlag 时的兜底排程）。
 * @returns {number}
 */
function msToDayRoll() {
  var now = new Date();
  var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  var ms = next.getTime() - now.getTime() + READY_BUFFER_MS;
  return Math.min(Math.max(ms, 1000), 1000 * 60 * 60 * 26);
}

/**
 * 按 freeFlag 算还要睡多久；没有 freeFlag 走日界兜底。
 * @returns {number} 毫秒
 */
function delayUntilReady() {
  if (!freeFlag) return msToDayRoll();
  var nowSec = Math.floor(Date.now() / 1000);
  var leftMs = (freeFlag - nowSec) * 1000;
  if (leftMs <= 0) return 1000; // 到点了，立刻可领
  return Math.min(leftMs + READY_BUFFER_MS, WAIT_CAP_MS);
}

/**
 * 直发一条 2002 领取（空载荷）。永不 reject。
 * @returns {Promise<{ok:boolean, code:number, data?:*, reason?:string}>}
 */
async function claimOnce() {
  var ret = await net.sendGuarded(CMD_GET_VIP_DAY_REWARD, {}, {
    onError: function (err) {
      log.warn('cmd 2002 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) {
    return { ok: false, code: code, data: ret && ret.data, reason: ret && ret.reason };
  }
  var d = safeParse(ret.data);
  if (d && typeof d === 'object') {
    // freeFlag 是服务器权威的下次可领时刻，优先采用
    var ff = Number(d.freeFlag);
    if (ff > 0) freeFlag = ff;
    var items = d.reward && Array.isArray(d.reward.items) ? d.reward.items : [];
    if (items.length) {
      var brief = items
        .slice(0, 3)
        .map(function (it) {
          return it.itemId + '×' + it.itemCount;
        })
        .join(', ');
      lastResult = '已领 ' + items.length + ' 项';
      log.info('vip daily claimed: %d item(s) [%s], next free at %s.', items.length, brief, new Date(freeFlag * 1000).toLocaleString());
    } else {
      lastResult = '已领取';
      log.info('vip daily claimed (no items in payload), next free at %s.', new Date(freeFlag * 1000).toLocaleString());
    }
  } else {
    lastResult = '已领取';
    log.info('vip daily claimed (unparsable payload).');
  }
  rejectStreak = 0;
  return { ok: true, code: code };
}

/**
 * cycle 单轮：没到点就纯本地睡；到点发一拍，按结果排下拍。
 * @returns {Promise<number>} 下一次扫描间隔（毫秒）
 */
async function cycleRun() {
  var nowSec = Math.floor(Date.now() / 1000);
  // 已知还没到点：零发包，纯本地排程
  if (freeFlag && nowSec < freeFlag) return delayUntilReady();
  var res = await claimOnce();
  if (!ctxRef || !ctxRef.alive()) return 0;
  if (!res.ok) {
    rejectStreak++;
    log.info('claim rejected (streak #%d). code=%s;data=%s', rejectStreak, res.code, rejectText(res) || '-');
    lastResult = '未到可领时间';
    // 被拒说明还没到点：按退避拉长，避免逐拍硬刷
    return rejectStreak >= REJECT_BACKOFF_AT ? IDLE_TICK_MS * 2 : IDLE_TICK_MS;
  }
  return delayUntilReady();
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
  log.info('started.');
  cycle.kick();
}

/**
 * 注册说明书：日常任务形态——启用开关 + 一行只读状态。
 */
reactor.register({
  id: 'vipDaily',
  label: '军级奖励',
  storageKey: 'pocketcc.feat.vipDaily',
  symbols: ['dataCenter'],
  places: ['base', 'world'],
  kinds: ['homeland'],
  offInCombat: false,
  defaults: { enabled: false },
  fields: [
    {
      key: '_vipStatus',
      type: 'text',
      label: '状态',
      get: function () {
        if (lastResult) return lastResult;
        if (freeFlag) {
          var nowSec = Math.floor(Date.now() / 1000);
          if (nowSec < freeFlag) {
            var h = Math.ceil((freeFlag - nowSec) / 3600);
            return '待领（' + h + 'h 后可领）';
          }
          return '可领取';
        }
        return '待检查';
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
export { delayUntilReady, msToDayRoll, claimOnce, install as installForTest };
/** 单测专用：复位在飞态 */
export function resetForTest() {
  rejectStreak = 0;
  freeFlag = 0;
  lastResult = '';
}
