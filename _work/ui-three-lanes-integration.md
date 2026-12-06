# ui-three-lanes 集成报告 —— 多怪队列／转火 ＋ 同刻顺序可视化 ＋ 皮肤自定义最小版 三批串行合入 ＋ 最终离线 HTML 重建

- **派单**：数字助理 2026-12-06 19:39（本会话为 ui-three-lanes 唯一集成会话）。
- **主库起点**：`fdc878f485a1473f19167ca60473a57735618952`（实测一致；工作树除 `_export/`、`ui-v2.zip` 两个既有未跟踪项外干净）。
- **来源**（merge-base 均为 `2fc3627`，各只有一笔 feature 提交）：
  1. `C:\002START\ww-parallel\lane-multitarget` · `parallel/multitarget` · `0b0cc860`（22 文件 +822 −30）
  2. `C:\002START\ww-parallel\lane-axis-order` · `parallel/axis-order` · `0e7c8d91`（15 文件 +374 −23）
  3. `C:\002START\ww-parallel\lane-skin-theme` · `parallel/skin-theme` · `21736717`（7 文件 +322 −0）
- **提交链**：`58b8a6b`（WORKLOG 认领）→ **`4d6eff6`**（multitarget）→ **`90ede49`**（axis-order）→ **`91b64b1`**（skin-theme）→ 末位 docs（本报告 + WORKLOG/MEMORY/README）。
- **边界**：不改引擎 html、`data/`、`_scripts/`、基准卡；不提交 dist、`_export/`、`ui-v2.zip`；**未推送**。

## 1. 合入过程与冲突语义

- `git fetch` 三个来源克隆后按 **multitarget → axis-order → skin-theme** 逐笔 cherry-pick（派单建议顺序，无调整必要：三批功能面互不覆盖）。
- **冲突全部只在 `_memory/MEMORY.md` 与 `_memory/WORKLOG.md`**（三批各自的结案/认领记录 vs 主库 fieldpos-multi/maint 记录）——按「双方记录全文保留」解决，只删冲突标记行，不改任何一方文字。
- **代码面 0 冲突**：主库自 merge-base 以来在 ui-v2 只动过 `build/equipmentTextSource.js`（wiki-snapshot 批），三个 lane 都不碰它。lane 之间的交叠文件（`App.vue`：multitarget×skin-theme；`RotationView.vue`：multitarget×axis-order；`ui-v2/README.md`：三批）全部自动合并，逐处核过语义：
  - `App.vue`：`queueSwitch`（multitarget）与 `<AppearanceControls />`（skin-theme）并存，排行入口不动。
  - `RotationView.vue`：axis-order 的 `annotateAxisOrder`/`sortNotice`/`orderGroupCount` 叠在 multitarget 版本之上，multitarget 的事件/目标接线一行未丢（对 `4d6eff6` 的 diff 只有 axis-order 新增）。
- **主库现有内容保全（逐项实证）**：`git diff --exit-code fdc878f4 HEAD -- 鸣潮伤害模拟器.html data _scripts ui-v2/build/equipmentTextSource.js ui-v2/src/ranking ui-v2/src/analysis package.json ui-v2/package.json ui-v2/vite.config.js` ⇒ **exit 0（零改动）**。即：排行／看板、武器 Wiki 快照（`_scripts/data/武器_Weapons.json` 124 条）与构建兜底链、C219 恢复（test-engine）、unitBasis 实测反解（baseline-gen）、多段离界轴级输入（data/机制-状态.js）、J-71 四卡 verifyNote（基准卡）全部一位未动。
- **UI 测试期望**：轴卡对拍测试（`importAxisCard.test.js`）**动态读 rotations 目录**，无写死 418 ⇒ 420 张自动纳入，**无需改任何测试期望**（判据未放宽）。

## 2. 三批功能说明（界面入口 → 输入 → 交互输出）

### 2.1 多怪队列／转火（lane-multitarget）

- **界面入口**：左栏「目标与计算口径」卡（手机端为顶栏「目标设置」抽屉）→「目标模式」下拉选 **多怪队列**。
- **输入项**：
  - 「添加目标」按钮逐只追加；每只一个fieldset：目标来源（默认怪／自建目标／怪物资料非官方表）、名称（自建必填）、Cost／危险等级（**登记字段**）、血量（留空不限制）、等级、Lv100 基础防御、七属性抗性；「删除」「设为首目标」「同步计算口径」「填入资料血量」按钮。
  - 「计算口径（全轴共用）」区块：Cost 计算口径、阶级计算口径、溢出模式（状态1 只转余量／状态2 转临死一击全额）——**实际参与计算的是轴级输入 `harmCost/targetTier`（原版 v430 口径）**，逐只 Cost/阶级只是登记，不冒充逐目标计算。
  - 改完点「应用并重算」。
- **交互输出**：
  - 「本场队列结果（引擎旁路账，只读）」：每只血量/存活/已击败@时刻/当前目标高亮；扣血合计（直伤/效应）；转火记录（击杀推进 vs 轴事件）；溢出记录（@时刻、来源、#from→#to、转移量、余量/全额）；击败记录；转火清层（含偏谐槽）；未生效切换及原因。
  - 每只「转火到此」按钮（已击败/当前目标禁用）→ 在**轴末追加一条 `switchTarget` 事件行**，重算后队列结果出现「（轴事件）」转火记录。
  - 事件编辑器（添加行→事件→切换目标）的目标输入带 **datalist**，选项 = 队列各只身份。
  - 同名/同 id 目标出现红色警告（转火按名称识别 fail-closed）。
  - `monsters/monMode` 随工作区自动保存、方案导出导入、轴卡导入完整保留；刷新后模式/队列/血量/结果恢复。
- **实现要点**：队列变更全部上提到 `CalculationSettings` 的 ref 层同步合并（子组件纯展示），修同 tick 旧 props 竞态；工厂 `applyTargets` 只调原版唯一入口 `Mon.setQueue/setMode`，终态只读 `res.mon`；**引擎 0 行改动**。

### 2.2 同刻顺序可视化（lane-axis-order）

- **界面入口**：输出轴面板（桌面表格 / 手机卡片），无需任何输入即自动显示。
- **输入**：无新输入；改轴行时间（秒输入框）使多行落在同一秒即触发分组；「按时间排序」按钮触发轻提示。
- **交互输出**：
  - 同一秒 ≥2 个手动轴行时，每行步号旁显示**同刻序号徽标**「1/3、2/3…」，悬浮说明「同一秒（N–N+1 秒）共 X 个轴行，按轴内先后顺序执行；第 S 步是同刻第 P 位」。
  - 组内行左侧 **2px 连接线**（start/middle/end 三态，绝对定位，不参与行高与虚拟滚动测量）；派生小行只延伸连接线、不占序号。
  - 轴头**图例**「同刻 1/3 · 按轴内顺序」（有分组才出现）。
  - 「按时间排序」若实际移动了轴行 ⇒ 轻提示「已按时间排序，N 行位置变化；同一秒内仍按轴内先后顺序执行。」；同刻相对顺序稳定不变。
- **实现要点**：`axisOrder.js` 纯展示层标注，不改轴输入、事件结构或引擎排序；`rotationStore.sortByTime` 稳定排序并报告移动行数。

### 2.3 皮肤自定义最小版（lane-skin-theme）

- **界面入口**：顶栏「外观」按钮（排行按钮旁）→ 外观对话框。
- **输入**：8 个预设强调色（默认金/晴空蓝/薄荷青/丁香紫/珊瑚粉/柑橘橙/新芽绿/月光白）＋ 自定义取色器（`#rrggbb`）＋「恢复默认」。
- **交互输出**：点选即时生效（写 `document.documentElement` 的 `--accent`，全站强调色跟随）；状态行「已保存，刷新后自动恢复。」；存 `localStorage['ww-ui-v2-accent/1']`，刷新/重开自动恢复；浏览器拒绝存储时明示「本次打开已生效，但浏览器拒绝本地保存」。
- **实现要点**：`appearance.js` 归一化/读/写/应用四函数，非法色值回落默认；只影响显示，不进任何计算与存档格式。

## 3. 验收读数（全部实测）

### 3.1 测试与基线

| 项 | 读数 |
|---|---|
| ui-v2 全量（`npm test`） | **154/154 · 0 失败 · 0 跳过**（10.6s；lane1 后 145/145，三批合计 +9） |
| 轴卡对拍 | **420 张轴卡 / 3,793 条命中**（动态读目录，含多怪卡真跑队列终态比对） |
| `node _scripts\baseline-run.mjs` | **1246/1246 通过 · 权威漂移 0 · 未核漂移 0 · exempt 1**（7.7s，exit 0）；闸0：60 角色卡 / **420 轴卡（输出轴 416＋预设 4）** / 296 单技能 / 181 对比 / 288 注入 / exempt 1，文件面 480；闸1c verified 144 = 人工 4＋140 |
| 受保护面 | `git diff --exit-code fdc878f4 HEAD -- 鸣潮伤害模拟器.html data _scripts ui-v2/build/equipmentTextSource.js ui-v2/src/ranking ui-v2/src/analysis …` ⇒ **0** |

### 3.2 构建与 dist

- `npm run build`：**exit 0 · 1.35s**，**未设 `WEAPON_WIKI_JSON`**（项目内快照 `_scripts/data/武器_Weapons.json` 兜底生效）。
- `ui-v2/dist/index.html`：**2,737,921 B**（gzip 567.77 kB）；**SHA-256 `84dee104e8e08e465446d57b7f8d66639b6efa5d284af0e55cdd9f9cca1ef54e`**。
- 单文件：目录内仅 index.html；**外链 JS 0 / 外链 CSS 0**；内联 JS 2 / 内联 CSS 1；远程 src/href 属性 0。dist 不提交。

### 3.3 Edge 功能验收（本机 Edge headless＋CDP，桌面 1280×900 与 390×844）

> 通道说明：内嵌浏览器面板出现既知的 43×43 异常、headed 启动失败（与上一批记录一致）⇒ 按既有兜底用本机 Edge headless＋CDP（端口 9222）。脚本与逐段读数：`.jxai/tmp/ui3/acceptance{,2,3}.cjs` / `acceptance{,2,3}.json`；截图 13 张同目录。

**桌面 1280×900**：

| 项 | 实测 |
|---|---|
| 初始 | overflowX **0**；外部资源请求 **0**；总伤 1,091,341（plan_jin 默认） |
| 外观 | 对话框 8 色在视口内；选「晴空蓝」⇒ `--accent=#7cc7ff`、localStorage 同值、状态「已保存，刷新后自动恢复。」；**刷新后 #7cc7ff 恢复**；恢复默认 ⇒ #f0c67e |
| 排行 | 4 候选（赞菲光/三批验收自建方案/今折守/当前草稿 = 2 预设＋1 自建＋1 草稿）；搜索「赞菲」⇒ 1 行；来源筛选 plan ⇒ 1 行；按名称排序生效；载入 ⇒ 总伤 2,319,469；对话框 overflowX 0 |
| 看板 | **5 页签**（总览/时间线/命中/Buff/效应）逐一切换面板可见；KPI 2,319,468.84 / 93,829.65 / 24.72s / 67 命中；Top 命中（11.12s 赞妮 z13 222,728.36）点「定位」⇒ 看板关闭、**行检查器打开** |
| 多怪队列 | 添加 3 只／删除 1 只 ⇒ 2 只；「设为首目标」按内容核实交换与换回；应用后：#1 天演溯心 0/1000 HP 已击败@0.5s、击杀推进 #1→#2、**溢出 1 笔转移 4760.52（余量）**、转火清层偏谐槽 7；「转火到此」#3 ⇒ **转火 2 次：#2→#3 @61.8s（轴事件）**，轴末追加 switchTarget 行 |
| 事件 datalist | 类型 switchTarget 时 `#axis-event-targets` 选项 = 队列身份（天演溯心/验收木桩B/验收木桩C），输入框绑定 list |
| 保存刷新 | 刷新后模式=queue、3 只（含自建名/HP1000）恢复、结果在；滚到轴末 **第 113 步 = switchTarget**（112 步轴＋转火事件） |
| 同刻顺序 | 徽标 1/7…7/7（0–1 秒 7 行）、悬浮说明逐字；start/middle/end 连接线 **2px**；轴头图例「同刻 1/3 · 按轴内顺序」；改时间后「按时间排序」⇒ **「已按时间排序，3 行位置变化；同一秒内仍按轴内先后顺序执行。」**，排序后组内顺序恢复轴序 |
| 长轴慢滑 | 导入 plan_jin_60s_ref ⇒ **112 步 / 3,761,131**；`.rotation-viewport`（scrollH 6664）向下 1600 帧×4px **跳变 0**、末步 112 可达；向上 1600 帧 **跳变 0**、首步 2 可达 |
| 浮窗 | 添加行浮窗（69.7–369.7）、徽标说明（139.6–439.6，4 条）均在视口内 |
| 控制台 | console.error **0** / 异常 **0** / Log error **0** / 页面 error 事件 **0**；overflowX **0** |

**390×844（mobile 仿真）**：

| 项 | 实测 |
|---|---|
| 初始 | overflowX **0**；卡片视图正常 |
| 多怪队列 | 「目标设置」抽屉内开队列、添加自建「手机木桩」、HP2000 应用 ⇒ 击败@0.5s、**溢出 3760.52（余量）**；可见条目/结果 rect 28–362 全在视口；overflowX 0 |
| 同刻顺序 | 卡片徽标 1/2、2/2，连接线 2px，图例在 |
| 徽标说明 | 浮窗 16–316 在视口、elementFromPoint 命中自身、4 条说明 |
| 更多菜单 | 首行菜单 216.8–366.8 / 443.2–530.8 全在视口，↑↓复制删除四按钮 |
| 添加行浮窗 | 16–316 在视口 |
| 外观 | 对话框 18–372 在视口、8 色；选薄荷青 ⇒ #79d6c5 |
| 排行/看板 | 排行 4 行、控件全在视口、overflowX 0；看板 5 页签、overflowX 0 |
| 长轴慢滑 | 向上 3013 帧×4px 全程**真跳变 0**（唯一 2.67px 偏差发生在 scrollTop 钳到 0 的最后一帧，该帧实际滚动 1.33px<4px，属边界测量伪差；复跑两次同位置同值，非内容跳变） |
| 控制台 | 异常 **0**；overflowX **0** |

## 4. 已知限制（照 lane 登记，不扩大）

1. **逐目标独立 Cost/阶级进伤害**需改引擎口径，超本批边界未做（原版即轴级共用）；队列里逐只 Cost/危险等级是登记字段，界面已明示「计算口径（全轴共用）」。
2. 同刻顺序是**纯展示层**：不改轴输入、事件结构、引擎排序与保存格式。
3. 外观强调色只存当前浏览器 localStorage，不进方案存档、不影响计算。
4. 怪物资料表为非官方来源，缺项留空、计算沿用原版默认。

## 5. 未完成项

无。三批功能全保留、主库现有内容零改动、全部验收项通过；dist 已重建并记录指纹（不提交）。