# 全轴 DPS 排行＋当前轴独立看板 · lane 交付报告

## 基线与边界

- base：`9020b21b96021e09df7f61cf888917bb124a58a6`
- lane 初始化 HEAD：`7b75d17d86c0bd18020845d093bb9f85a917b586`
- 交付代码 HEAD：`e32bec7`（排行 `56c7003`／看板 `5d04054`／窄屏修复 `e32bec7`）
- 分支：`parallel/ui-ranking-dashboard`
- 只新增 `ui-v2` 展示层文件与两份测试；未改原版引擎、`data/`、`_scripts/`、基准卡、`package.json`、锁文件、Vite 配置或共享 store。
- 共享入口未直接修改；精确补丁：`_work/shared-entry.patch`。

## 功能与界面说明

### 全轴 DPS 排行

- **入口**：顶部方案管理区右侧的「DPS 排行」按钮（由 `AxisRankingView.vue` 自带，共享补丁将其挂在 `App.vue` 头部）。
- **输入项及位置**：弹窗顶部依次为名称搜索框、来源筛选（全部／预设／自建／当前草稿）、排序（DPS／总伤／时长／名称）。
- **交互输出位置**：搜索与筛选即时更新下方桌面表格／390px 卡片；计算期间显示「正在计算 N/M」；失败项显示「计算失败」并可查看错误；点「载入」通过 `load` 事件交给集成层切换当前轴并关闭弹窗。
- **纯展示输出位置**：排行表格/卡片展示名次、名称、来源、队伍、总伤、平均 DPS、时长、直伤、效应与状态。

### 当前轴独立看板

- **入口**：伤害总览下方的「轴看板」按钮（由 `AxisDashboard.vue` 自带，共享补丁将其挂在 `TopSummaryBar` 之后）。
- **输入项及位置**：弹窗顶部为起始秒、结束秒、角色筛选与重置按钮；命中页签另有 Top 10／20 选择；Buff 页签另有名称/ID 搜索。
- **交互输出位置**：时间与角色筛选更新时间线、命中、Buff、效应页签；页签按钮切换内容；点击 Top 命中或 Buff 关联命中通过 `inspect` 事件通知集成层定位轴行并关闭看板。
- **纯展示输出位置**：总览页签显示 KPI 与角色占比；时间线显示累计曲线、每秒堆叠伤害和既有伤害明细；命中页签显示 Top 命中；Buff 页签显示窗口、触发次数、持续时间与关联命中；效应页签显示汇总与逐条明细。

## 共享入口补丁

`_work/shared-entry.patch` 只修改 `ui-v2/src/App.vue`：

1. 导入 `AxisRankingView` 与 `AxisDashboard`；
2. 增加 `loadRankingAxis(candidate)`，预设走 `workspace.selectPreset`、自建走 `workspace.open`、当前草稿保持当前轴；
3. 在头部挂载排行入口；
4. 在总览后挂载看板，并将命中跳转接到既有 `rotationView.inspectHit(rowIndex, hitIndex)`。

已执行 `git apply --check _work/shared-entry.patch`，退出码 0。

## 验证读数

### 自动化与构建

- 定向测试：`node --test tests/axisRanking.test.js tests/axisDashboard.test.js` → **16/16 通过**。
- 文件级反向自证：排序方向、Top 命中比较器、缓存键资源规则三处改坏均只让对应测试变红；逐项还原后 **16/16 复绿**。
- 全量 `npm test`（`WEAPON_WIKI_JSON` 指向临时 Wiki 快照）→ **137/137 通过，0 失败，0 跳过**；其中轴卡对拍 **418 张／3,781 条命中**。
- `node _scripts/baseline-run.mjs` → **1,244/1,244 通过，权威漂移 0，未核漂移 0，exempt 1**。
- `npm run build` → **125 modules，退出码 0**；`dist/index.html` **2,696,750 B**，外链 JS/CSS **0/0**。
- 共享补丁集成临时构建 → **132 modules，退出码 0**；单文件 **2,731,580 B**，外链 JS/CSS **0/0**。
- 原版引擎、`data/`、`_scripts/`、`package.json`、锁文件、Vite 配置相对 base **零改动**；`dist` 未提交。

### Wiki 快照说明

当前环境没有项目默认引用的 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`。为完成全量测试和构建，本会话从库街区 Wiki 只读抓取武器目录 1106 的 125 条详情，存为 `.jxai/tmp/ui-ranking-dashboard/武器_Weapons.json`，仅通过 `WEAPON_WIKI_JSON` 临时注入。测试期望的历史快照不含「沉冥」，因此临时验证快照移除该新条目后为 124 条；**该文件不在仓库内、未提交，也不代表修改项目数据源**。

### Edge 真浏览器验收

使用本机 Edge headless＋CDP，对共享补丁集成后的单文件 `file://` 成品验收：

- **桌面 1280×900**：排行入口可见；候选 3 条（2 预设＋当前草稿）均为已完成；搜索「赞菲」得 1 条；来源筛选「当前草稿」得 1 条；点首行载入后总伤 **1,091,341 → 2,319,469**，排行弹窗关闭。
- **看板桌面**：五个页签齐全；KPI 为总伤 **1,091,341.22**、DPS **39,256.88**、时长 **27.80 秒**、命中/轴步 **71/48**；时间线 canvas 存在、28 个秒段；命中页 Top 10；点首条定位后看板关闭且既有「行检查器」打开。
- **390×844**：页面横向溢出 **0**；排行显示 3 张卡片、桌面表格隐藏、弹窗横向溢出 **0**；看板五页签可切换，弹窗与页面横向溢出均为 **0**；控制台异常 **0**。

## 未完成项与集成事项

- 共享入口需集成会话审核并应用 `_work/shared-entry.patch`；本 lane 未直接改 `App.vue`。
- 集成环境需提供默认 Wiki JSON，或继续用 `WEAPON_WIKI_JSON` 指向真实快照；否则默认 `npm test`／`npm run build` 会因外部文件缺失失败。
- 按约定未提交 `dist`、`_export/`、`ui-v2.zip`，未 merge、未 rebase、未推送。
