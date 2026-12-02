# 口袋管家 → pocketcc 实测补齐报告

> 生成时间：2026-12-01 23:10
> 方法：路线 B（被动录制）。pocketcc 与口袋管家在同一页面共存，pocketcc 的 `net.stream`
> 同时 hook `NetMgr.NET` 与 `NetMgrSimple.prototype`，因此口袋管家发出的包被零改动地录到 dashcam。

## 一、链路验证结果（全部打通）

| 环节 | 状态 | 证据 |
|---|---|---|
| pocketcc 构建 | OK | `extension/dist/` 8 个产物，remote.js 2.6MB |
| pocketcc 装入 Chrome | OK | 扩展 id `ogmdkmglhpmlgbjdmpionopdcbfbepbp`，`window.pocketcc` 就绪 |
| Chrome CDP | OK | `127.0.0.1:9222`，Chrome 125.0.6422.113 |
| 口袋管家共存 | OK | `window.__buxinHelperInjected = true` |
| 次通道 hook | OK | `net.secondaryStatus() = "ok"`（NetMgrSimple.prototype 已包） |
| dashcam 落盘 | OK | `dashcam/store/rec/<uid>/*.ndjson`，17MB |

关键结论：**路线 B 成立且无需修改口袋管家任何代码**。两个扩展的守卫标记互不相交
（`window.pocketcc` vs `window.__buxinHelperInjected`），共存无冲突。

## 二、本次录制规模

- 报文总条数：**1027**
- 不同 (方向, cmd) 组合：**344**
- 不同 cmd：**209**
- 方向分布：`req:send` 96 / `req:sendPB` 18 / `req:sendPBV2` 22 / `resp` 134 / `push` 74

覆盖范围仅限：**登录 → 主城加载 → 世界地图初始化**。这是进入游戏后自动发生的包，
不含任何口袋管家主动触发的功能包。

## 三、协议层差距

pocketcc 协议注册表 271 条，本次实测 209 个 cmd 中：

| 指标 | 数量 |
|---|---|
| 注册表已覆盖 | 33 |
| 注册表缺失 | 176 |
| 覆盖率 | 15.8% |

- 缺失中**客户端主动发送**（可直接补成协议条目）：**113 个**
- 缺失中**仅服务端推送/应答**：**63 个**

> 注意：这 176 个不代表「口袋管家有而 pocketcc 没有的功能」。其中绝大多数是游戏本体
> 的基础协议（登录、主城、邮件、联盟、世界地图），pocketcc 只是没把它们登记进注册表。
> 真正有价值的是「口袋管家功能会调用的包」。

## 四、功能层差距（实测面板提取，最可靠）

从运行中的口袋管家面板 DOM 提取到 **81 项功能开关**（`[id^=kd-cb-]`）。

| 指标 | 数量 |
|---|---|
| 口袋管家功能项 | 81 |
| pocketcc 已有对应 | 36 |
| **缺口** | **45** |
| pocketcc feat 目录总数 | 54 |
| pocketcc 独有（口袋管家无） | 22 |

### 4.1 缺口清单（45 项）

按实现难度与收益分层：

**A. 纯领取/查询类（最容易，单包触发，ROI 最高）**
| key | 功能 |
|---|---|
| vip | 军级奖励 |
| weekCard | 周卡奖励 |
| monthlyCard | 月卡奖励 |
| dailyQuest | 悬赏任务 |
| goldBrickLoginGift | 金砖登录有礼 |
| limitScore | 特惠礼包 |
| airdropExchange | 空投兑换 |
| giftCode | 礼品码 |
| treasureShop | 宝藏商店道具 |
| recoveryShop | 道具回收 |
| limitedExchange | 限时兑换 |
| shareBox | 天降宝箱 |
| financialCenter | 金融中心 |
| commonTask | 超值活动 |

**B. 活动自动化（中等，需状态机）**
| key | 功能 |
|---|---|
| airdropActivity | 空投补给获得 |
| dwarfMiner | 矿产大亨 |
| carnivalShopping | 狂欢购物 |
| pioneerBP | 先锋试炼 |
| easterGacha | 幸运扭蛋 |
| heroSpin | 装备转转乐 |
| casino | 幸运寻宝 |
| treasureShipDelivery | 夺宝飞船运送 |
| treasureMap | 合并藏宝图 |
| treasureBoss | 宝藏守卫攻击 |
| heroGrandSlam | 英雄大满贯 |
| empireTreasure | 帝国宝藏 |
| island | 岛屿作战 |
| wilderness | 荒野行动 |

**C. 战斗/推图（较难，多包协同）**
| key | 功能 |
|---|---|
| helpRefugee | 自动拯救难民 |
| avaBattlefield | 无双与小队 |
| endlessPve | 卡特兹 |
| arenaPve | 沙盘演习 |
| adventure | 远征行动 |
| crossPvp | 跨战区演习 |
| conquerorGather | 征服者采集 |
| allianceBuild | 联盟采集 |
| donate | 联盟捐献 |

**D. 内政/养成（需要大量本地状态）**
| key | 功能 |
|---|---|
| skillDecompose | 拆解英雄技能 |
| recruit | 英雄招募 |
| talent | 军官院校 |
| useItem | 使用物品 |
| deleteLowArmy | 删除低级兵 |
| trainingArmy | 一键造兵 |
| mergeArmy | 自动合兵 |
| beastAttrView | 宠物属性透视（只读，最容易） |

### 4.2 pocketcc 独有（口袋管家没有，属自身优势，不要丢）

`activity/cs-hunt`、`activity/floatcar`、`activity/mecha-treasure`、`alliance/alliance-boss`、
`alliance/alliance-science`、`battle/imperial-decree`、`cq26/*`（8 个）、`player/ad-diamond`、
`player/fear-star-rally`、`player/one-click-claim`、`player/player-like`、`system/chat`、
`system/hotkey`、`system/map`

## 五、下一步：如何把 45 项缺口变成可实现的协议条目

当前录制只覆盖登录阶段。要把某个缺口功能变成「cmd + 字段 + 触发条件」，按这个流程：

1. 在口袋管家面板勾选该功能（例如 `vip` 军级奖励）
2. 触发一次（回主城 / 点刷新）
3. dashcam 会自动记录新增的 `req:*` 与 `resp`
4. 用 `node agg.mjs && node diff.mjs` 重跑，新增的 cmd 就是该功能的协议

我已把 dashcam 录制做成刷新自愈（`watch.mjs` 看门狗），切号/刷新不会中断采集。

## 六、纪律边界（必须守住）

- 只学协议与行为观测，**不抄口袋管家实现代码**（GPL 污染 + 版权）
- 不移植：云挂机（需服务端）、画质纹理调节（改渲染）、反调试
- 动态采集建议用测试号
- 协议条目入库时在 `src` 字段标注来源：
  `来源：口袋管家 v1.1.349 运行时观测，2026-12-01`

## 七、产物索引

| 文件 | 内容 |
|---|---|
| `capture-summary.json` | 按 (dir,cmd) 聚合的全量统计 + 样本字段 |
| `capture-report.md` | 可读的 cmd 清单表 |
| `diff-result.json` / `diff-report.md` | 与 pocketcc 271 条注册表的差集 |
| `feature-gap.json` / `feature-gap.md` | 81 项功能对比与缺口分层 |
| `kdj-features.json` | 口袋管家面板原始功能清单 |
| `kdj-symbol-match.json` | 已知 33 个 RequestId 符号的实测命中 |
| `agg.mjs` / `diff.mjs` / `fgap.mjs` | 可重跑的聚合、差集、功能对比脚本 |
| `watch.mjs` | 录制看门狗（刷新自愈） |
| `cdp.mjs` / `shot.mjs` | CDP 求值 / 截图工具 |
