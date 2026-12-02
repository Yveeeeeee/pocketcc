/**
 * player/item-use · 协议号常量
 * 注册表：scripts/protocol/（开发期单一真相）；改动后须重跑 npm run protocol:extract。
 */

/**
 * @type {number} RequestId.ITEM_USE=815，使用指定数量的道具。
 * 来源：口袋管家运行时观测（pocketcc 被动采集，2026-12-01）：
 *   请求 {"itemid":1700039,"amount":1}，应答 {"itemId":1700039,"amount":<使用后的剩余数>}。
 *   该号在采集窗口内被连续调用 8 次（708→705），确认是「逐个消耗」语义。
 */
export const CMD_ITEM_USE = 815;
