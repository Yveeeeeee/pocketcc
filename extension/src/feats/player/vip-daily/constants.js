/**
 * player/vip-daily · 协议号常量
 * 注册表：scripts/protocol/（开发期单一真相）；改动后须重跑 npm run protocol:extract。
 */

/**
 * @type {number} RequestId.GET_VIP_DAY_REWARD=2002，领取军级（VIP）每日奖励。
 *
 * 载荷必须是**空对象 {}**——这是实证校正的结果：
 *   2026-12-02 00:04:17 采集到一条 s=0 的成功样本，请求体正是 `{}`；
 *   而带 `"vip_freereward1"` 之类参数的全部被拒（s=3，d 回显该串）。
 *   该串是服务端的「错误码文案」，不是入参——早期把它当 key 传是误判。
 *
 * 应答：{reward:{items:[{itemId,itemCount}],...}, freeFlag:<下次可领 unix 秒>}
 *   freeFlag 是权威的「下次可领时刻」，直接拿它排程，不本地猜日界。
 */
export const CMD_GET_VIP_DAY_REWARD = 2002;
