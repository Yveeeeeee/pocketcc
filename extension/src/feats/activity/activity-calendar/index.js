/**
 * 活动日历（活动开放窗口探测，只读，日常任务形态，单链）
 *
 * 用途：游戏里很多活动只在特定日期开放（周末活动、限时活动、节日活动）。
 *   盲目轮询这些活动的协议只会得到 code=3 拒绝，既浪费请求也会刷日志。
 *   本功能把「现在哪些活动开着」变成可查询的本地事实，供其它 feat 判断是否该跑。
 *
 * 协议（2026-12-02 实机验证）：
 *   841 GET_ACTIVITY_DATA，空载荷 {}，应答 {alist:[{id,type,showUiType,para1,para2,today,condition,...}]}
 *     - para1 = 开始时间串，格式 "YYYY-M-D-H-M-S"（注意月/日/时/分/秒不补零）
 *     - para2 = 结束时间串，同格式
 *     - 有的活动 para2 是裸数字（如 "0" / "1" / "3"），表示「相对天数」而非绝对日期，
 *       这类无法本地解析，按「未知」处理，不猜。
 *
 * 判据：纯本地解析时间串 + 本地钟比较，零发包推理。
 *   只有 para1/para2 都是合法绝对时间串时才判定 open/closed，否则标 unknown。
 *   宁可标 unknown 也不瞎猜——活动没开却去跑，等于白发包。
 *
 * 面板：列出当前进行中的活动数与即将结束的（24h 内）。
 *   本功能不发任何动作包，只读，故不设战斗门控。
 *
 * 合规：只发 841 查询，不 OpenUI、不改游戏态；不行军不参战，offInCombat:false。
 */
import { CODE_NOT_SENT, rejectText, safeParse } from '../../../core/util.js';
import { createLog } from '../../../core/log.js';
import { gameData } from '../../../core/game-api.js';
import { reactor } from '../../../core/reactor.js';
import { createCycle } from '../../../core/cycle.js';

import { CMD_GET_ACTIVITY_DATA } from './constants.js';

/** @type {ReturnType<createLog>} 模块日志器（tag=ACT-CAL） */
const log = createLog('ACT-CAL');

/** @type {number} 刷新间隔（毫秒）：活动窗口不会分钟级变化，30 分钟足够 */
const REFRESH_MS = 1000 * 60 * 30;

/** @type {number} 临期提醒阈值（毫秒）：24h 内结束算「即将结束」 */
const CLOSING_SOON_MS = 1000 * 60 * 60 * 24;

/** @type {object|null} 网络底座 */
var net;

/** @type {object|null} reactor 上下文 */
var ctxRef = null;

/** @type {Array<object>} 最近一次解析出的活动表（含 open 判定） */
var activities = [];

/** @type {number} 最近一次成功刷新的时刻（Date.now()） */
var lastRefresh = 0;

/** @type {number} 连续失败次数 */
var failStreak = 0;

/**
 * 解析游戏的时间串 "YYYY-M-D-H-M-S"（各段不补零）。
 * @param {*} s 原始值
 * @returns {number|null} 毫秒时间戳；无法解析返回 null
 */
function parseGameTime(s) {
  if (typeof s !== 'string') return null;
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2})$/.exec(s.trim());
  if (!m) return null;
  var y = +m[1];
  var mo = +m[2];
  var d = +m[3];
  // 月/日越界即视为脏数据，不猜
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return new Date(y, mo - 1, d, +m[4], +m[5], +m[6]).getTime();
}

/**
 * 把一条原始活动记录解析成带窗口判定的结构。
 * @param {object} a 841 的 alist 元素
 * @param {number} now 当前毫秒时刻
 * @returns {object}
 */
function normalize(a, now) {
  var start = parseGameTime(a && a.para1);
  var end = parseGameTime(a && a.para2);
  var state;
  if (start === null || end === null) state = 'unknown'; // 相对天数/脏值：不猜
  else if (now < start) state = 'pending';
  else if (now > end) state = 'ended';
  else state = 'open';
  return {
    id: a && a.id,
    type: a && a.type,
    ui: (a && a.showUiType) || '',
    name: (a && a.name) || '',
    start: start,
    end: end,
    state: state,
    closingSoon: state === 'open' && end !== null && end - now <= CLOSING_SOON_MS,
  };
}

/**
 * 刷新一次活动表。
 * @returns {Promise<boolean>} 是否成功
 */
async function refresh() {
  var ret = await net.sendGuarded(CMD_GET_ACTIVITY_DATA, {}, {
    onError: function (err) {
      log.warn('cmd 841 send threw: %s', err && err.message);
    },
  });
  var code = ret ? ret.code : CODE_NOT_SENT;
  if (!ret || !ret.ok) {
    log.info('activity refresh failed. code=%s;data=%s', code, rejectText(ret) || '-');
    return false;
  }
  var d = safeParse(ret.data);
  if (!d || !Array.isArray(d.alist)) {
    log.warn('activity payload unexpected shape.');
    return false;
  }
  var now = Date.now();
  activities = d.alist.map(function (a) {
    return normalize(a, now);
  });
  lastRefresh = now;
  var open = activities.filter(function (a) {
    return a.state === 'open';
  });
  var soon = open.filter(function (a) {
    return a.closingSoon;
  });
  log.info(
    'activities: %d total, %d open, %d closing within 24h.',
    activities.length,
    open.length,
    soon.length,
  );
  return true;
}

/**
 * cycle 单轮：定时刷新，纯本地择时。
 * @returns {Promise<number>}
 */
async function cycleRun() {
  var ok = await refresh();
  if (!ctxRef || !ctxRef.alive()) return 0;
  if (ok) failStreak = 0;
  else failStreak++;
  return failStreak >= 3 ? REFRESH_MS * 4 : REFRESH_MS;
}

const cycle = createCycle({ log: log, alive: aliveFn, run: cycleRun, fallback: REFRESH_MS });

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
 * 运行：立即刷一次。
 * @param {object} ctx reactor 上下文
 */
function run(ctx) {
  ctxRef = ctx;
  failStreak = 0;
  log.info('started.');
  cycle.kick();
}

/**
 * 查询某活动当前是否开放（供其它 feat 判断是否该跑）。
 * 未加载或状态未知时返回 false —— 宁可不跑，也不对未确认的活动发包。
 * @param {number|string} id 活动 id
 * @returns {boolean}
 */
export function isActivityOpen(id) {
  for (var i = 0; i < activities.length; i++) {
    if (String(activities[i].id) === String(id)) return activities[i].state === 'open';
  }
  return false;
}

/**
 * 取当前开放的活动列表（只读快照）。
 * @returns {Array<object>}
 */
export function openActivities() {
  return activities.filter(function (a) {
    return a.state === 'open';
  });
}

/**
 * 注册说明书：只读探测，不设战斗门控。
 */
reactor.register({
  id: 'activityCalendar',
  label: '活动日历',
  storageKey: 'pocketcc.feat.activityCalendar',
  symbols: ['dataCenter'],
  places: ['base', 'world'],
  kinds: ['homeland'],
  offInCombat: false,
  defaults: { enabled: true },
  fields: [
    {
      key: '_actSummary',
      type: 'text',
      label: '进行中',
      get: function () {
        if (!lastRefresh) return '未加载';
        var open = activities.filter(function (a) {
          return a.state === 'open';
        });
        var soon = open.filter(function (a) {
          return a.closingSoon;
        });
        return open.length + ' 个' + (soon.length ? '，' + soon.length + ' 个24h内结束' : '');
      },
    },
    {
      key: '_actClosing',
      type: 'text',
      label: '即将结束',
      get: function () {
        var soon = activities.filter(function (a) {
          return a.closingSoon;
        });
        if (!soon.length) return '无';
        return soon
          .slice(0, 3)
          .map(function (a) {
            var h = Math.max(0, Math.round((a.end - Date.now()) / 3600000));
            return (a.ui || a.id) + '(' + h + 'h)';
          })
          .join('、');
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
export { parseGameTime, normalize, refresh, activities as _activities, install as installForTest };
/** 单测专用：复位在飞态 */
export function resetForTest() {
  activities = [];
  lastRefresh = 0;
  failStreak = 0;
}
