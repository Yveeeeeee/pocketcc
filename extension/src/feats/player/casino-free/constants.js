/**
 * player/casino-free · 协议号常量
 * 注册表：scripts/protocol/（开发期单一真相）；改动后须重跑 npm run protocol:extract。
 */

/**
 * @type {number} RequestId.CASINO_QUERY=867，查询免费抽奖剩余次数。
 * 来源：实机验证（pocketcc 采集 + 主动发包，2026-12-01）：空载荷返回 code=0，
 *   data={dayCount,dayFreeCount,lastFreeTime}。dayFreeCount>0 即还有免费次数。
 */
export const CMD_CASINO_QUERY = 867;

/**
 * @type {number} RequestId.CASINO_GET_REWARD=868，领取/抽取一次免费奖励。
 * 来源：实机验证（2026-12-01）：无免费次数时返回 code=3 + 文案 activity_120003。
 *   注意该文案是「活动未开放/无次数」的业务拒绝，不代表载荷格式错。
 */
export const CMD_CASINO_GET_REWARD = 868;
