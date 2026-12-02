# pocketcc 跨天采集 汇总补全清单（DAY2）

> 生成时间：2026-12-02 10:43（定时汇总）
> 数据来源：dashcam/store 全量录制（20 个会话文件，73,914 条报文）
> 对比基线：DAY1/NIGHT1 的 `diff-before-toggle.json`（采集 209 cmd / 缺失 176）
> 原则：**只学协议与行为，不抄口袋管家实现代码**

---

## 一、采集规模总览

| 指标 | 数值 |
|---|---|
| 聚合报文总条数 | **73,914** |
| 录制会话文件 | 20（含 anon + 主号 10125526011147） |
| 观测到不同 (dir,cmd) 组合 | 611 |
| 观测到不同 cmd | **381** |
| pocketcc 协议注册表条目 | 274 |
| 注册表已覆盖 | 106 |
| **注册表缺失（补齐候选）** | **275** |
| 协议覆盖率 | 27.8% |

**跨天增量**：相比 NIGHT1 基线（缺失 176），本次跨天采集**新增缺失 cmd 100 个**，其中 **C2S 请求命令 46 个**、纯推送 54 个。这是本次补全的核心清单来源。

方向分布（本次全部观测）：
- `req:send` 154 cmd · `req:sendPB` 24 · `req:sendPBV2` 53 · `resp` 229 · `push` 151

---

## 二、本次跨天新增的缺失 cmd（100 个）

### 2.1 C2S 请求命令（46 个）—— 可用于实现功能

| cmd | 权威名称 | 方向 | 次数 | 样本请求字段 | 样本应答字段 |
|---|---|---|---|---|---|
| 180 | BATCH_BUILD_ORDER | send,resp | 3 | ids,posList | finishNowNum,num,trainingNum |
| 303 | GET_DAILY_QUEST_REWARD | send,resp | 27 | — | — |
| 304 | GET_DAILY_QUEST_BOX_REWARD | send,resp | 9 | — | — |
| 445 | ISLE_SWEEP | send,resp | 6 | — | — |
| 449 | ISLE_RESET | send,resp | 6 | — | — |
| 742 | LIMITED_TIME_OFFER_SCORE_FREE_REWARD | send,resp | 3 | — | — |
| 750 | GET_TIMECARD_REWARD | send,resp | 3 | — | — |
| 842 | GET_ACTIVITY_REWARD | send,resp | 51 | — | — |
| 846 | GET_SHAREBOX_ACTIVITY_REWARD | send,resp | 3 | — | — |
| 862 | HERO_RECRUIT | send,resp | 18 | — | — |
| 905 | GET_MARCH_TIME | send,resp | 147 | — | — |
| 917 | getBossInfo | send,resp | 3 | — | — |
| 1020 | THRONE_KING_GIFT | send,resp | 3 | — | — |
| 1021 | GetRefugee | send,resp | 24 | — | points |
| 1061 | RegisterSystemPush | send,resp | 15 | id | — |
| 1062 | UnregisterSystemPush | send,resp | 3 | id | — |
| 1409 | ACTIVITY_RECHARGE_SCORE_SHOP_INFO | send,resp | 3 | — | — |
| 1577 | ENIGMA_BEAST_BREEDING_MAIN_INFO | sendPBV2,resp | 3 | — | — |
| 1633 | Adventure_Reward | send,resp | 3 | — | — |
| 1634 | Adventure_Sweep_Reward | send,resp | 3 | — | — |
| 1642 | ACTIVITY_GET_SCORE_REWARD | send,resp | 21 | — | — |
| 1664 | ARENA_PVE_RECORD_LOG | send,resp | 9 | — | — |
| 1731 | CROSS_ARENA_MAIN_INFO | send,resp | 3 | — | — |
| 1733 | CROSS_ARENA_GET_CHALEENGE_LIST | send,resp | 120 | — | — |
| 1734 | CROSS_ARENA_ATTACK | send,resp | 27 | — | — |
| 1767 | HERO_USE_ACTIVE_SKILL | send,resp | 3 | — | — |
| 1775 | ActivityMonthSignIn | send,resp | 3 | — | — |
| 1777 | ACTIVITY_GET_ALL_SCORE_REWARD | send,resp | 18 | — | — |
| 1802 | MONEY_TREE_CLICK_V1 | send,resp | 3 | — | — |
| 3103 | ACTIVITY_GET_SINGLE_INFO | send,resp | 287 | id | festivalIcon,extra2,atarget,timeType,para1..para6,type,serverId,type_para10 |
| 3140 | ACTIVITY_GET_ALL_TASK_REWARD | send,resp | 18 | — | — |
| 3227 | NBATTLE_ARENA_PVE_NEW_MORE_ATTACK | send,resp | 3 | — | — |
| 3517 | RadarStrength | send,resp | 3 | — | — |
| 3630 | DECORATION_DRAW_ACTIVITY_DRAW | sendPB,resp | 3 | — | — |
| 3963 | DECORATION_CONTENT_SHOP_GET_INFO | sendPB,resp | 8 | header,decorationContentShopGetInfo | header,decorationContentShopGetInfo |
| 4203 | SHOPPING_CAR_BUY | sendPB,resp | 2 | — | — |
| 4807 | ROLL_DISCOUNT_RECHARGE_SCORE_SHOP | sendPB,resp | 3 | — | — |
| 6471 | ESCORT_TRUCK_REFRESH | sendPBV2,resp | 24 | — | — |
| 6472 | ESCORT_TRUCK_ESCORT | sendPBV2,resp | 10 | — | — |
| 6481 | ESCORT_TRUCK_GET_REWARD | sendPBV2,resp | 15 | — | — |
| 6485 | ESCORT_TRUCK_GET_INFO | sendPBV2,resp | 8 | — | — |
| 7423 | MINE_CAVE_SHARE_HELP | sendPBV2,resp | 12 | — | — |
| 7426 | MINE_CAVE_SHARE_GATHER | sendPBV2,resp | 2 | — | — |
| 9628 | HAPPY_GO_BUILDING_DRAW | sendPBV2,resp | 96 | — | — |
| 9708 | GET_ALL_AD_MONTH_CARD_REWARD | sendPBV2,resp | 2 | — | — |
| 9881 | GOLD_BRICK_GET_ONCE_TOKEN | sendPBV2,resp | 2 | — | — |

> 备注：大多数 PB/PBV2 命令的字段在 pb 负载内（reqKeys 未解出），实机实现时需抓原始负载补字段。

### 2.2 纯推送通知（54 个，节选高价值）

关键推送可用于**被动感知**事件，驱动自动行为：

| cmd | 名称 | 次数 | 说明 |
|---|---|---|---|
| 10031 | PUSH_REWARD | 171 | 通用奖励推送（可做奖励到手感知） |
| 12000 | PUSH_ALLIANCE_Assembly | 3259 | 联盟集结海量推送 |
| 12001/12002/12004 | PUSH_ALLIANCE_Assembly_Del / _Success / _Assemblyed | ~800 各 | 集结生命周期 |
| 10205 | ARMY_INFO_LIST | 149 | 军队信息列表 |
| 10901 | PUSH_ACTIVITY_STATE | 139 | 活动状态变更 |
| 11036 | PUSH_HERO_STATE_CHANGE | 122 | 英雄状态变更 |
| 11041 | PUSH_HERO_SKILL_TIPS | 48 | 英雄技能提醒 |
| 20045 | FORMATION_V2_INFO | 104 | 编队信息 |
| 10428/10433/10434 | PUSH_ALLIANCE_HELP_REMOVE / _SHOP / _BUILDING_CHANGE | 36/2/48 | 联盟帮助移除/商店/建筑变更 |
| 10163 | MARCH_ATTACKMONSTER_FINISH | 52 | 攻击黑暗敌军完成 |
| 10004 | PUSH_COMMON_TIPS | 180 | 通用提示 |
| 20032 | PUSH_ONE_MECHA_CHANGE | 10 | 机甲变化 |

---

## 三、功能缺口 × 新 cmd 交叉（13 项缺口本次真的产生新 C2S cmd）

结合 `kdj-features.json`（口袋管家 81 项面板）与 `feature-gap.json`（45 项 pocketcc 尚无对应），交叉后确认 **13 项缺口功能在本次跨天采集里真正产生了新 cmd**：

| 缺口功能 key | 名称 | 面板状态 | 本次新增 C2S cmd |
|---|---|---|---|
| dailyQuest | 悬赏任务 | ✅已开 | 303,304 |
| crossPvp | 跨战区演习 | ✅已开 | 1731,1733,1734 |
| arenaPve | 沙盘演习 | ✅已开 | 1664,3227 |
| island | 岛屿作战 | ✅已开 | 445,449 |
| adventure | 远征行动 | ✅已开 | 1633,1634 |
| recruit | 英雄招募 | ✅已开 | 862 |
| shareBox | 天降宝箱 | ✅已开 | 846 |
| limitScore | 特惠礼包 | ✅已开 | 742 |
| goldBrickLoginGift | 金砖登录有礼 | ✅已开 | 9881 |
| monthlyCard | 月卡奖励 | ✅已开 | 9708 |
| helpRefugee | 自动拯救难民 | ⬜未开 | 1021 |
| weekCard | 周卡奖励 | ⬜未开 | 750 |
| beastAttrView | 宠物属性透视 | ⬜未开 | 1577 |

**关键结论**：10 项是口袋管家面板里**已开启**的功能 —— 正是用户实际在用的功能，属于最高优先级补全对象。`helpRefugee`（1021）虽面板未开，但在本次采集里调用 24 次，且 NIGHT1 已建议优先实现。

---

## 四、落地建议（按实现难度分层）

### P0 — 低难度·高价值·面板已开（本号已实测可用）

| cmd | 名称 | 次数 | 理由 |
|---|---|---|---|
| 303/304 | GET_DAILY_QUEST_REWARD / _BOX_REWARD | 27/9 | **悬赏任务**（面板已开），纯领取型，负载简单，跨天数据已齐全 |
| 842 | GET_ACTIVITY_REWARD | 51 | **活动奖励**统一领取，最活跃之一 |
| 3103 | ACTIVITY_GET_SINGLE_INFO | 287 | 活动单信息（本号最热 cmd），带 id 参数，可支撑多活动查询 |
| 1021 | GetRefugee | 24 | **自动拯救难民**，NIGHT1 已点名为最高活跃，应答有 points 字段 |

### P1 — 中难度·面板已开·跨天数据刚齐

| cmd | 名称 | 次数 | 涉及功能 |
|---|---|---|---|
| 1733/1734 | CROSS_ARENA_GET_CHALEENGE_LIST / _ATTACK | 120/27 | **跨战区演习**（面板已开），列表+进攻一套可闭环 |
| 1664/3227 | ARENA_PVE_RECORD_LOG / NBATTLE_ARENA_PVE_NEW_MORE_ATTACK | 9/3 | **沙盘演习**（面板已开） |
| 445/449 | ISLE_SWEEP / ISLE_RESET | 6/6 | **岛屿作战**（面板已开），扫荡+重置组合 |
| 1633/1634 | Adventure_Reward / Adventure_Sweep_Reward | 3/3 | **远征行动**（面板已开），扫荡领奖一体化 |
| 862 | HERO_RECRUIT | 18 | **英雄招募**（面板已开） |
| 846 | GET_SHAREBOX_ACTIVITY_REWARD | 3 | **天降宝箱**（面板已开） |

### P2 — 中高难度·卡/月卡·需先验证本号可用

| cmd | 名称 | 次数 | 涉及功能 |
|---|---|---|---|
| 750 | GET_TIMECARD_REWARD | 3 | **周卡奖励**（面板未开，需先核实本号开通） |
| 9708 | GET_ALL_AD_MONTH_CARD_REWARD | 2 | **月卡奖励**（面板已开） |
| 9881 | GOLD_BRICK_GET_ONCE_TOKEN | 2 | **金砖登录有礼**（面板已开） |
| 742 | LIMITED_TIME_OFFER_SCORE_FREE_REWARD | 3 | **特惠礼包**（面板已开） |
| 1577 | ENIGMA_BEAST_BREEDING_MAIN_INFO | 3 | **宠物属性透视**（面板未开），PBV2 需解 pb |

### P3 — 高难度·纯推送驱动（行为感知增强，非必须）

`PUSH_REWARD`(10031)、`PUSH_ALLIANCE_Assembly*`(12000-12004)、`ARMY_INFO_LIST`(10205)、`MARCH_ATTACKMONSTER_FINISH`(10163) 等——用于让现有功能"事件驱动、不再空轮询"，建议后续迭代。

---

## 五、实现前必做的两个校验（沿用 NIGHT1 教训）

1. **功能开关优先**：实现前先确认该号真的能用（`functionOn(...)` 或实发探测）。`code=3` 多为"本号无此功能"的业务拒绝，而非格式问题（NIGHT1 军级奖励教训）。
2. **PB/PBV2 需抓原始负载**：`req:sendPB*` 的命令字段在 protobuf 负载内，`cmd-detail.json` 里 reqKeys 为空，需从录制原始报文解析 pb 字段后才能落地。

---

## 六、产物索引（`dkj_analysis/`）

| 文件 | 内容 |
|---|---|
| `capture-summary.json` | 本次全量聚合（611 组合，73,914 条） |
| `diff-result.json` | 注册表差集（274 注册 / 381 观测 / 275 缺失） |
| `feature-gap.json` | 81 项功能对比（36 覆盖 / 45 缺口 / 25 独有） |
| `cross-day2.json` | **本次交叉分析主产物**（100 新增缺失 / 46 C2S / 13 缺口命中） |
| `REPORT-DAY2.md` | 本报告 |

---

**下一步**：从 P0（303/304、842、3103、1021）入手实现，均已在本次跨天数据里获得真实报文样本与字段；实现后按 NIGHT1 流程走 `chrome.runtime.reload()` 重载扩展并实机验证。
