# parallel/axis-timing-ui · 时间轴三窗口 UI

- 工作区：`C:\002START\ww-parallel\lane-axis-timing-ui`
- 分支：`parallel/axis-timing-ui`
- 基线：`5221e89`
- 核心来源：`C:\002START\ww-parallel\lane-axis-timing-core`，提交 `6b636130`
- 边界：只改 `ui-v2` 展示/状态桥接与测试；不改引擎、`data`、`_scripts`；不构建 `dist`，不碰 `_export` / `ui-v2.zip`，不推送。

## 1. 界面入口 → 输入 → 输出

| 界面入口 | 输入 | 交互 / 输出 |
|---|---|---|
| 输出轴顶部「段落复制」→「时间轴三窗口设置」 | 启动段起点/终点、循环段起点/终点、正计时/倒计时、实战窗口时长（默认 120）、复制份数、循环间隔 | 输入变更立即 emit `applyTiming`，由 `App.vue` 调 `teamStore.applyAxisTiming()`；只更新 `input.axisTiming` 并重算，其他输入字段原样保留 |
| 同面板「复制循环段到末尾」 | 循环区间、总份数、间隔 | emit `copyLoop`；集成层调用核心 `copyLoopSegment()`，技能/事件/标记一起复制并稳定排序；无效或空循环段安全回落 |
| 面板双时间带 | 启动段起点、实战窗口、循环段、理想轴末时刻 | 第一轨显示实战窗口/超时区，第二轨显示循环窗口/理想轴；按共同时间域缩放，窄屏两列字段布局 |
| 输出轴轴行时间 | timing 与核心 `timerDisplay()` | 正计时显示内部实际时间；倒计时显示 `practicalDuration - (actualT - practicalStart)`，超时区可为负数 |
| 轴行时间编辑 | 用户输入的显示时间 | 核心 `timerToActual()` 转回非负内部实际时间，再走既有 `updateRow('t')`；同刻顺序、最新编辑行、虚拟滚动逻辑未改 |
| 顶部伤害总览 | 可选 `timingSummary` | 保留旧总伤害/平均 DPS/耗时；新增实战窗口伤害、超时伤害、启动段伤害、单轮循环伤害、实战 DPS、循环 DPS、理想 DPS |
| 「轴看板」总览 | 可选 `timingSummary` | 追加三窗口伤害与三 DPS；原有总览/时间线/命中/Buff/效应五页签不变 |
| 「DPS 排行」 | 候选可选 `practicalDps` / `loopDps` / `idealDps` | 有三 DPS 时显示对应列/卡片读数并允许排序；缺字段时排序回落旧 `dps`，旧候选展示不变 |
| 方案保存 / 刷新 | `input.axisTiming` | 沿用既有工作区存档；实测刷新后时长、份数、间隔与方案名完整恢复 |

## 2. 核心接口集成

临时 `axisTimingView.js` 已删除，UI 直接引用核心导出：

- `normalizeAxisTiming`
- `timerDisplay`
- `timerToActual`
- `selectTimingSummary`
- `copyLoopSegment`

同时按核心提交原样接入 `axisTiming.js`、`damageWindow.js`、`rotationSegments.js` 与核心测试 `axisTiming.test.js`。四件文件与核心 lane 的 SHA-256 逐件相同：

| 文件 | SHA-256 |
|---|---|
| `axisTiming.js` | `156C80B4F883231171DDD05D6984D8D528104F06506925DC693D918AD56A4169` |
| `damageWindow.js` | `3B84370BEE09BB92CFA240FD88D0EE613A659DB3B0C94B495BCBFEB2D6D82C7C` |
| `rotationSegments.js` | `5DD950777875317DE5D15F94EA2E5405F1161584B1A4CDFA5B6C50C0EB0A199E` |
| `axisTiming.test.js` | `1946502E059AF06AFEACCC6954F2A62E40AE3CC74C271ABD0857975C7FDB142E` |

口径已对齐：`outputDamage = totalDamage - startupDamage`；无循环段时 `loopStart/loopEnd/loopDps = null`；`copyLoopSegment` 对无循环段、空区间安全回落，对非法份数/间隔明确报错。

## 3. 组件与状态接线

- 新增 `ui-v2/src/rotation/AxisTimingBar.vue`：纯展示 + 本地 draft，通过 `apply` / `copyLoop` emits 提交。
- `AxisToolbar.vue`：新面板嵌入原「段落复制」区域，原按步复制表单与事件保留。
- `RotationView.vue`：桌面/手机共用工具栏；`timerDisplay` / `timerToActual` 作为 props 下传至桌面表格与手机卡片。
- `AxisTimeInput.vue`：默认行为保持旧正计时；倒计时标签为「剩余时间」，允许超时区负值，提交前转实际时间。
- `TopSummaryBar.vue` / `AxisDashboard.vue` / `axisDashboard.js`：可选 `timingSummary`，未提供时走旧渲染。
- `AxisRankingView.vue` / `axisRanking.js` / `useAxisRanking.js`：可选摘要选择器与三 DPS 排序回落。
- `teamStore.js`：新增 `applyAxisTiming(timing)`，仅替换 `input.axisTiming` 后重算。

## 4. 测试与验收

### ui-v2 全量

命令：`npm test`（工作目录 `C:\002START\ww-parallel\lane-axis-timing-ui\ui-v2`）

末行原文：

```text
ℹ tests 172
ℹ suites 0
ℹ pass 172
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

覆盖：

- 核心模型 8 项（原样接入核心 lane 测试）。
- UI 新增 10 项：组件入口与 emits、默认 120 秒、倒计时负数、显示/实际时间互转、三窗口摘要、循环复制、桌面/手机倒计时渲染、三 DPS 展示、排序回落、保存刷新恢复、390px 紧凑布局。
- 既有全量测试含同刻顺序、最新编辑行、虚拟滚动、轴卡对拍等回归，全部通过。

### Edge 390×844

使用本机 Edge 的 390×844 iframe 挂载生产 `AxisTimingBar` 并加载生产 scoped CSS：

```text
innerWidth = 390
documentElement.scrollWidth = 390
body.scrollWidth = 390
axis-timing rect = left 0 / right 390 / width 390
fields = 8
bands = 4
gridTemplateColumns = 183.833px 183.833px
```

无横向溢出。完整 App 的开发服务器页面因本克隆缺少 `_scripts/_appfeng-cache/`（既有环境物料，不在本批范围）无法启动；因此真浏览器验收采用生产组件 + 生产 store 的直接挂载，未修改受限目录。

### 保存刷新

Edge 同源 localStorage 实测：

```text
applyAxisTiming.ok = true
saved.practicalDuration = 60
saved.copies = 3
saved.gap = 0.4
刷新恢复 active = 390px 三窗口
刷新恢复 practicalDuration = 60 / copies = 3 / gap = 0.4
```

### 静态检查

- `node --check`：`axisTiming.js`、`damageWindow.js`、`rotationSegments.js`、`axisRanking.js`、`useAxisRanking.js`、`axisDashboard.js`、`teamStore.js` 全 exit 0。
- `git diff --check`：通过。
- 手写源文件均小于 200 行（`RotationView.vue` 199，核心 `axisTiming.js` 199）。
- 受保护路径 `鸣潮伤害模拟器.html`、`data/`、`_scripts/`、`factorySource.js`、`buffTraceSource.js`、`useRotationWindow.js`、`BuffLaneOverlay.vue`、`dist/`、`_export/`、`ui-v2.zip`：`git diff --name-only` 为空。

## 5. 已知限制

- 本批按派单不构建 `dist`；未生成或提交离线包。
- 完整 App 的真浏览器验收受克隆缺少 `_scripts/_appfeng-cache/` 阻挡；组件与 store 已在真实 Edge 中分别验证，未通过复制受限目录绕过。
- 未推送远程。
