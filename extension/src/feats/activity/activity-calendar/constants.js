/**
 * activity/activity-calendar · 协议号常量
 * 注册表：scripts/protocol/（开发期单一真相）；改动后须重跑 npm run protocol:extract。
 */

/**
 * @type {number} RequestId.GET_ACTIVITY_DATA=841，全量活动查询。
 * 空载荷 {}，应答 {alist:[...]}，每个活动带 para1（开始）/para2（结束）时间串。
 * 来源：实机验证（2026-12-02）：34 个活动，31 个在有效期内，3 个未开启。
 */
export const CMD_GET_ACTIVITY_DATA = 841;
