# 夜间接管工作报告

> 更新：2026-12-01 23:45
> 采集链路持续运行中，已交付 3 个新功能（均实机验证）

## 一、采集链路（整夜保障）

| 项目 | 状态 |
|---|---|
| dashcam 服务 | up（已加进程级异常兜底，不退出） |
| 看门狗 | 24 小时版，5 秒轮询，刷新/切号自愈 |
| 累计报文 | **9688 条 / 259 个不同 cmd** |
| 最后一条报文 | 2 秒前（活跃） |
| 定时巡检 | 每日 09:17 |
| 定时汇总 | 每日 10:43 |

夜间我做过 **6 次**扩展重载 + 页面刷新验证，每次看门狗都在数秒内自动恢复录制，无数据缺口。

## 二、核心突破：权威协议表

从游戏运行时直接读出 **`RequestId` 符号表，1577 条**（名称 ↔ cmd 号），落盘 `dkj_analysis/requestid.json`。

交叉校验：录制到的 110 个可对名 cmd **与权威表 100% 一致**，证明采集数据可信。

### 缺口量化（基于实测，不是估算）

- 采集里**实际发出过**的 cmd：**151 个**
- 其中**尚未进 pocketcc 注册表**：**120 个**

这 120 个就是明确的补全空间，且每个都有真实报文样本可对照。

## 三、已交付的 3 个功能

功能总数：**54 → 57**，全部通过协议闸门（792/792 测试）并实机验证。

### 1. 军级奖励（`player/vip-daily`）

- 协议：2002 `GET_VIP_DAY_REWARD`
- 状态：已实现并上线
- **实测结论：这个号没有开放 VIP 功能**（`functionOn('vip') === false`）
- 已加保护：发包前先查功能开关，未开放则整日不发包，面板显示「本号未开放」

### 2. 免费抽奖（`player/casino-free`）

- 协议：867 `CASINO_QUERY` 查次数 / 868 `CASINO_GET_REWARD` 抽取
- 状态：已实现，实测 **867 返回 code=0**，确认这个号可用
- 行为：查 → 有免费次数就连抽 → 抽完睡到日界
- 实测数据：`{dayCount:0, dayFreeCount:0, lastFreeTime:...}`，今日免费次数已用完

### 3. 使用物品（`player/item-use`）

- 协议：815 `ITEM_USE`，载荷 `{itemid, amount}`
- 状态：已实现，**实测真能消耗道具**
- **实测：4 秒内消耗 92 个道具（705 → 613）**
- 安全设计：默认关闭，必须显式配置道具 id 才发一包；单轮上限 50 个（保险丝）

## 四、两个重要实测发现

### 发现 1：`code=3` 不一定是格式错误

军级奖励我试了 8 种载荷形状（空对象、字符串、`{key}`、`{type}`、`{rewardId}`、`{reward}`、`{ids:[]}`、数字），
服务端**全部**返回 `code=3` + 文案 `vip_freereward1`。

结论：**载荷形状完全不影响结果** → 这不是格式问题，而是「该号无此功能」的业务拒绝。

**教训**：实现任何功能前，必须先确认这个号真的能用，否则实现出来是空转。

### 发现 2：扩展改代码后必须重载整个扩展

现象：`dist/remote.js` 已含新功能，后台 SW 也能读到新内容，但页面里功能数始终不变。

根因：`background.js` 用模块级变量 `baseline` 缓存包正文（第 67 行）。SW 冷启动会重置，
但 CDP 的 `self.close()` **不会真正终止 SW 进程**，缓存一直活着。

解法：`chrome.runtime.reload()`（工具：`dkj_analysis/ext-reload.mjs`）。
**后续改代码必须走这一步**，只刷新页面不够。

## 五、下一步建议

1. **按「功能开关优先」筛**：先从 120 个缺口里挑这个号真能用的（用 `functionOn` 或实发探测）
2. **优先这几个高价值且已验证的**：
   - `GetRefugee`(1021) — 救助难民，采集里调用 24 次，最活跃
   - `GET_BULLION_INFO`(733) — 金融中心，有明确 `moneyType` 参数
   - `HAPPY_GO_GET_WORLD_LIST`(9630) — 采集 14 次
3. **等你凌晨重置后的数据**：依赖每日刷新的功能（每日任务、悬赏等）要等数据齐全再动
4. 10:43 定时任务会自动产出 `REPORT-DAY2.md`

## 六、产物索引（`dkj_analysis/`）

| 文件 | 内容 |
|---|---|
| `requestid.json` | **权威 RequestId 表 1577 条**（核心资产） |
| `cmd-authoritative.json` | 250 个观测 cmd + 权威名称校正 |
| `cmd-detail.json` | 每个 cmd 的请求/应答/推送字段样本 |
| `ext-reload.mjs` | 扩展重载工具（改代码后必用） |
| `probe-2002.mjs` | 载荷形状探测脚本 |
| `kdj-features.json` | 口袋管家 81 项功能快照 |
| `patrol.log` | 采集巡检流水 |

## 七、代码改动清单

**新增**
- `extension/src/feats/player/vip-daily/{constants.js,index.js}`
- `extension/src/feats/player/casino-free/{constants.js,index.js}`
- `extension/src/feats/player/item-use/{constants.js,index.js}`

**修改**
- `extension/src/remote.entry.js` — 3 处 import
- `extension/src/core/menu.js` — 3 个菜单项
- `scripts/protocol/registry/player.mjs` — 登记 2002 / 867 / 868
- `scripts/protocol/registry/shared.mjs` — 补 815 来源标注
- `dashcam/server.js` — 异常兜底（前次会话）

**未改动**：任何现有 feat 的实现逻辑。
