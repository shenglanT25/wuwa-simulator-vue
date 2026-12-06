# parallel/multitarget · Vue 多怪队列／转火 ＋ Cost／阶级／溢出完整操作

- 克隆：`C:\002START\ww-parallel\lane-multitarget`，分支 `parallel/multitarget`
- 基线 HEAD：`2fc3627c8f96dfb50fb7c7b426398577c83e242e`（开工实测一致）
- 派单：数字助理 2026-12-06 18:29
- 范围：把**原版引擎已有**的多怪队列／转火／Cost／阶级／溢出能力接到 Vue，不重新发明引擎机制。
- 边界：**引擎 `鸣潮伤害模拟器.html`、`data/`、`_scripts/`、基准卡 0 行改动**（`git diff --stat` 空）；不提交 dist/_export/ui-v2.zip；不推送、不合并主库。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| ui-v2 全量测试 | **145/145 · 0 失败 · 0 跳过**（基线 137 → +8 新增） |
| 418 张轴卡对拍 | **418 张 / 3,781 命中**，多怪卡（multiKill/multiNoKill）**真跑队列**并比对终态 |
| baseline-run | **1244/1244 · 权威漂移 0 · 未核漂移 0 · exempt 1** |
| npm run build | exit 0 · 单文件 `dist/index.html` **2,728,002 B** · 外链 JS/CSS **0/0** · 远程属性 0 |
| Edge 桌面 1280×900 | 横向溢出 **0**；多怪配置/转火/事件联动/保存刷新全过 |
| Edge 390×844 | 横向溢出 **0**；目标设置抽屉无内溢；队列恢复/转火按钮状态正确 |
| 引擎/data/_scripts/基准卡 | **0 行改动** |
| 手写源文件 | 全部 **<200 行** |

> Edge 验收说明：本会话内嵌浏览器面板塌缩成 43×43、headed 启动失败（与上一轮 UI 会话遇到的「内嵌面板 43px 异常」同型）。按上一轮既定兜底，改用**本机 Edge headless＋CDP**（`Emulation.setDeviceMetricsOverride` 精确设 1280×900 与 390×844）实测，截图与 OCR 留证 `.jxai/tmp/desktop-queue.png`、`mobile-queue.png`。功能与布局读数均真实跑出。

---

## 1. 引擎接口只读证据（不猜、不改引擎）

原版引擎早已实现多怪队列，Vue 此前只接单目标。本批**只接线、不改口径**：

| 能力 | 引擎唯一入口（html 行号） | Vue 接线 |
|---|---|---|
| 装填队列 | `Mon.setQueue(list)`（`monQueueSet` L3755，每项与 `TARGET_CFG` 同形，缺字段回落默认怪） | `input.monsters` 非空 → `applyTargets` 调 `Mon.setQueue` |
| 溢出两态 | `Mon.setMode(0/1)`（L4106；0=状态1 只转余量、1=状态2 转临死一击全额） | `input.monMode` → `Mon.setMode` |
| 当前目标 | `curMon()`（L3714，队列非空按 `MON_IDX` 取） | 终态视图 `res.mon.idx/queue` |
| 轴事件转火 | `Mon.switchTo`（`monSwitchTo` L3933，C681；fail-closed：single/unknown/same/dead） | 既有 `switchTarget` 事件行，无需改 |
| 死亡转火/溢出/清层 | `monAdvance`/`monAbsorb`/D3 hook（旁路账 `MON_EVENTS`） | 终态视图 `switches/overs/kills/clears/misses/book` |
| 锁定目标 | `lockOn` 事件按 `canonTargetKey` 派发规则，**不切当前目标** | 既有 `lockOn` 事件行 |

**★ Cost／阶级的计算口径 = 轴级输入，全轴共用（原版 v430 口径，本批不改）**：
- 证据：`harmCostNow()`（html L14941）读 `axisVal('harmCost')`；`data/机制-状态.js` 阶级门一律 `axisVal('targetTier')`（L694/1249/6883…）；`data/怪物-数据.js` L39-40 注释明写「cost档 = AxisIn('harmCost')；危险等级 = AxisIn('targetTier')」。
- 引擎**不读**逐目标 `cost/tier` 进伤害计算（`curMon().cost/tier` 仅用于身份/存档回落）。
- 因此 Vue 把**逐目标 Cost／危险等级做成登记字段**（随队列保存、可编辑、可从怪物表带入），**计算口径仍由轴级 `harmCost/targetTier` 驱动**；队列面板提供「计算口径（全轴共用）」区块与每只「同步计算口径」按钮，并明确文案说明二者关系。**没有把登记字段冒充成逐目标计算口径**（测试 `登记 Cost/阶级不冒充计算口径` 钉住：只改登记字段数字一位不动；改轴级口径数字必变）。
- 这不是接口缺口，是原版既定口径，故**无需改引擎**。

---

## 2. 界面入口 · 输入项 · 交互输出（UI 汇报口径）

### 入口
- **桌面**：左栏「目标与计算口径」面板（`CalculationSettings`），顶部新增「目标模式」下拉：`单目标 / 多怪队列`。
- **手机**：伤害总览下「目标设置」按钮 → 半屏抽屉，同一表单。
- 单目标模式 = 既有 `SingleTargetSettings`，**一字未改其结算行为**（旧方案兼容）。

### 多怪队列模式的输入项
| 输入 | 位置 | 说明 |
|---|---|---|
| 添加目标 | 队列底部「添加目标」按钮 | 追加一只（默认怪草稿） |
| 目标来源 | 每只「目标来源」下拉 | 默认怪 / 自建 / 怪物资料（非官方） |
| 目标名称 | 自建时显示，**必填** | 转火/锁定按名称识别 |
| Cost（登记） | 每只 1/3/4C | 登记字段 |
| 危险等级（登记） | 每只 轻波/巨浪/怒涛/海啸 | 登记字段 |
| 血量 | 每只，留空=不限制 | 有限血才参与击杀/溢出 |
| 等级/基础防御/防御提升/免伤/七抗 | 每只 | 与单目标同字段规格 |
| 设为首目标 | 每只（非首只） | 移到队列首位 = 初始当前目标 |
| 删除 | 每只 | 移出队列 |
| 同步计算口径 | 每只 | 把该只 Cost/阶级写入全轴计算口径 |
| Cost/阶级计算口径 | 「计算口径（全轴共用）」区块 | 轴级 `harmCost/targetTier` |
| 溢出模式 | 同上 | 状态1 只转余量 / 状态2 转全额 |

### 交互输出
- **应用并重算** → 引擎装填队列重算；队列面板下方「本场队列结果（只读）」显示：
  - 每只 `#N 名称 · 当前血/上限 · 存活/已击败@t · 当前目标`；
  - 扣血合计（直伤/效应）、转火记录（击杀推进/轴事件）、溢出明细（转移量+余量/全额）、击败、转火清层、未生效切换（fail-closed 原因）。
- **转火到此**（结果区每只按钮，存活且非当前目标可点）→ 在轴末追加一条 `switchTarget` 事件，走与手编事件相同的提交链路；重算后当前目标切到该只。
- **事件编辑器联动**：`switchTarget`/`lockOn` 的「目标」输入框带 `datalist` 候选，取自当前队列真实身份（名字/id）；`switchTarget` 仍必填。
- **保存/刷新/导入导出**：`input.monsters/monMode` 随工作区自动保存、方案另存、`ww-ui-v2-plan/1` 导出导入、`ww-baseline/1` 轴卡导入完整保留；刷新逐位恢复。

---

## 3. 改动清单（显式路径）

**新增**
- `ui-v2/build/targetQueueSource.js`（26 行）：`applyTargets`（单目标+队列装填）与 `monQueueView`（队列终态只读视图）代码片段。
- `ui-v2/src/calculation/monsterQueue.js`（75 行）：队列草稿/归一/校验/同名检测纯函数。
- `ui-v2/src/calculation/MonsterQueueEntry.vue`（72 行）：单只目标编辑。
- `ui-v2/src/calculation/MonsterQueueSettings.vue`（55 行）：队列列表+计算口径区块（纯展示，变更交回顶层）。
- `ui-v2/src/calculation/MonsterQueueResult.vue`（52 行）：队列终态只读视图+转火按钮。
- `ui-v2/tests/monsterQueue.test.js`（8 条）：装填对拍+反向、两态溢出对拍+差值归因、multiKill 卡面终态+反向、事件联动 fail-closed、保存恢复+登记不冒充口径、草稿校验、**同 tick 竞态回归**、表单/事件候选渲染。

**修改**
- `ui-v2/build/factorySource.js`：引入 `targetQueueSource`；`calculate` 用 `applyTargets(input)` 替换原单目标块；返回 `...monQueueView(input, res.mon)`（单目标结果形状不变）。
- `ui-v2/src/engine/bridge.js`：校验 `monsters`（对象数组）/`monMode`（0/1）。
- `ui-v2/src/calculation/CalculationSettings.vue`：目标模式切换；队列草稿/口径 ref 与**全部变更在 ref 层同步合并**（修同 tick 旧 props 竞态）；提交分发单目标/队列；恢复默认清队列。
- `ui-v2/src/calculation/targetSettings.js`：导出 `numberFields`/`targetFieldSpecs` 供队列复用。
- `ui-v2/src/calculation/SingleTargetSettings.vue`：改用共享 `targetFieldSpecs`（行为不变）。
- `ui-v2/src/team/teamStore.js`：`applyCalculationSettings` 处理 `monsters/monMode`（非空装填、null/空回单目标）。
- `ui-v2/src/rotation/importAxisCard.js`：轴卡导入保留 `monsters/monMode`。
- `ui-v2/src/rotation/AxisEventDialog.vue`：`targetOptions` prop + 目标 `datalist`。
- `ui-v2/src/rotation/RotationView.vue`：透传 `targetOptions`。
- `ui-v2/src/App.vue`：`targetOptions` 计算 + `queueSwitch`（转火快捷入口）。
- `ui-v2/src/layout/MobileTargetDrawer.vue`：转发 `switch` 事件。
- `ui-v2/tests/importAxisCard.test.js`：对拍期望侧装填队列，多怪卡比对 `idx/queue/kills/switches/clears`（**增强，非放宽**）。
- `ui-v2/README.md`：节点 C 改写多怪队列说明。

---

## 4. 验收读数（真实跑出）

- `npm test`（`WEAPON_WIKI_JSON` 注入隔离快照）：**145/145 · 0 失败 · 0 跳过**；`418 张轴卡，3781 条命中`。
- `node _scripts/baseline-run.mjs`：**1244/1244 · 权威漂移 0 · 未核漂移 0 · exempt 1**（闸1c verified 144）。
- `npm run build`：exit 0；`dist/index.html` **2,728,002 B**，SHA-256 `25574FD86E65F3CA8B22BA3062C73D9B3B8C10946973A031560E7B5D93A41FB2`；外链 JS/CSS 0/0、内联 2/1、远程属性 0。
- **Edge 桌面 1280×900**（CDP）：默认/队列横向溢出 **0**；队列 A=5000 被击杀@2.2s、自动转火 B、溢出余量 **637.01**、扣血合计直伤 **1,091,341.22**（= plan_jin KPI）；A 改无限血后「转火到此 B」→ 轴事件 `switchTarget@28.3s`、当前目标 B；事件 datalist 候选 `A/B`、必填；刷新后队列与转火事件逐位恢复。
- **Edge 390×844**（CDP）：横向溢出 **0**；目标设置抽屉打开、模式=queue、A/B 恢复、抽屉 `scrollWidth==clientWidth`（无内溢）；转火按钮 A 可点/B 禁用（当前目标）；OCR 确认表单完整渲染。

---

## 5. 未完成项 / 边界（如实列明）

- **无未完成的核心项**：多怪队列（添加/编辑/删除/设为首目标）、转火（击杀自动+轴事件+快捷按钮）、Cost/阶级/HP 登记、溢出两态展示、事件联动、保存恢复全部落地。
- **Cost/阶级逐目标计算口径**：原版即轴级共用（v430），本批按原样展示，**未实现逐目标独立 Cost/阶级进伤害**——那需要改引擎口径，超出「不重新发明引擎机制」边界，未做。
- **同名/同 id 多怪**：转火按名称识别会 fail-closed（引擎 `canonTargetKey` 既定行为），UI 给出同名警告并建议改名；未改引擎归一逻辑。
- **单怪默认态的 switchMiss**：引擎记 `single`，但 Vue 单目标结果不返回 `monQueue` 视图（保持旧形状），故单怪下无效切换不在界面显示原因（事件编辑器文案已提示「单怪队列下无效」）。
- **Edge 验收通道**：内嵌面板 43px 异常 + headed 启动失败，按上一轮兜底用本机 Edge headless＋CDP；非产品缺陷，是验收环境限制，已如实记录。