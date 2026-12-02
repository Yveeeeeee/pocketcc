/**
 * player/shop-cart · 协议号常量
 * 注册表：scripts/protocol/（开发期单一真相）；改动后须重跑 npm run protocol:extract。
 */

/**
 * @type {number} RequestId.SHOPPING_CAR_INFO=4204，查购物车内容（sendPB 通道）。
 * 载荷：{header:{}, shoppingCarInfo:{}}。
 * 应答：{header, shoppingCarInfo:{singleShopData:[{shopType, productPurchasedData:[{productId, chooseNum, purchasedBuyNum}]}]}}
 *   chooseNum     = 玩家加入购物车时选定的份数（想买几份）
 *   purchasedBuyNum = 今日已购买的份数
 *   待买 = chooseNum - purchasedBuyNum（>0 才需要买）
 */
export const CMD_SHOPPING_CAR_INFO = 4204;

/**
 * @type {number} RequestId.SHOPPING_CAR_BUY=4203，按购物车下单购买（sendPB 通道）。
 * 载荷：{header:{}, shoppingCarBuy:{shopData:[{shopType, productData:[{productId, buyNum}]}]}}
 *   buyNum = 本次要买几份（差值 chooseNum - purchasedBuyNum）。
 * 应答：{header:{ts,s}, shoppingCarBuy:{reward:{...}, shopPurchasedInfo:{...}}}
 */
export const CMD_SHOPPING_CAR_BUY = 4203;
