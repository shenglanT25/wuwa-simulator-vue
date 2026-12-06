# 全轴 DPS 排行＋当前轴独立看板 · 主库集成报告

## 1. 结论

- 已将隔离分支 `parallel/ui-ranking-dashboard` 的四笔指定提交合入主库，并应用共享入口补丁。
- ui-v2 全量测试 **137/137 通过，0 失败，0 跳过**；其中 **418 张轴卡／3,781 条命中**与原版回放对拍通过。
- `baseline-run` **1,244/1,244 通过，权威漂移 0，未核漂移 0，exempt 1**；闸1b 三处逐字相等。
- 正式构建成功，`dist/index.html` 为单文件，外链 JS/CSS **0/0**。
- Edge `file://` 桌面 1280×900 与 390×844 验收通过；控制台异常 **0**，横向溢出 **0**。
- 原版引擎、`data/`、`_scripts/`、基准卡、`package.json`、锁文件与 Vite 配置相对起点 **零改动**。
- 未提交 `dist`、`_export/`、`ui-v2.zip`，未推送。

## 2. 来源、起点与提交链

| 项目 | 值 |
|---|---|
| 主库 | `C:\002START\鸣潮伤害模拟器2` |
| 主库起点 | `c3a067baf2b4834226d309453ae7556e9f26d6b8` |
| 来源克隆 | `C:\002START\ww-parallel\lane-ui-ranking-dashboard` |
| 来源分支 | `parallel/ui-ranking-dashboard` |
| 来源交付 | `a6a2825` |
| 隔离基线 | `9020b21b96021e09df7f61cf888917bb124a58a6` |
| 取入提交 | `56c7003`、`5d04054`、`e32bec7`、`a6a2825` |
| 明确跳过 | `1f30cfe`、`7b75d17`（初始化／交接文档，不在祖先链） |

主库提交链：

1. `9d80a2d` — cherry-pick `56c7003`，全轴 DPS 排行。
2. `f7542eb` — cherry-pick `5d04054`，当前轴独立看板。
3. `77d9b35` — cherry-pick `e32bec7`，390px 看板筛选区修复。
4. `f1b7954` — cherry-pick `a6a2825`，带入 `_work/shared-entry.patch` 与 lane 结果报告。
5. `0b04aef` — 共享入口、README、记忆与集成报告。

`git merge-base --is-ancestor` 对 `1f30cfe` 与 `7b75d17` 均返回非零，确认两笔初始化／交接提交未被带入。

## 3. 共享入口补丁审核与应用

补丁只修改 `ui-v2/src/App.vue`，审核确认：

- 新增 `AxisDashboard` 与 `AxisRankingView` 两个展示组件导入。
- 排行载入预设走 `workspace.selectPreset(id)`，自建方案走 `workspace.open(name)`，当前草稿保持当前轴。
- 顶部挂载「DPS 排行」入口。
- 总览下挂载「轴看板」，Top 命中与既有分析模块一样接到 `rotationView.inspectHit(rowIndex, hitIndex)`。

`git apply --check _work/shared-entry.patch` 退出码 0，随后直接应用成功。四笔功能文件与测试相对 `a6a2825` 无差异；集成侧新增仅 `App.vue` 的共享接线。

## 4. 功能与输入输出

### 全轴 DPS 排行

- 入口：顶部「DPS 排行」。
- 输入：名称搜索、来源筛选（全部／预设／自建／当前草稿）、排序（DPS／总伤／时长／名称）。
- 输出：桌面表格／390px 卡片显示名次、名称、来源、队伍、总伤、平均 DPS、时长、直伤、效应与状态；计算中显示进度，失败项隔离显示。
- 载入：预设与自建方案切换当前工作区；当前草稿不修改工作区，仅关闭弹窗。

### 当前轴独立看板

- 入口：伤害总览下方「轴看板」。
- 输入：起始秒、结束秒、角色筛选、重置；命中页 Top 10／20；Buff 页名称或 ID 搜索。
- 页签：总览、时间线、命中、Buff、效应。
- 输出：KPI、角色占比、累计曲线、每秒伤害、Top 命中、Buff 窗口与关联命中、效应汇总及逐条明细。
- 跳转：Top 命中或 Buff 关联命中关闭看板并打开对应轴行检查器；无归属命中明确标注。

## 5. 构建数据与 Wiki 快照

默认路径 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 不存在。只读检索本机后，仅找到隔离分支已用于验收的规范快照：

`C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json`

- 条目数：**124**。
- 文件大小：**2,750,179 B**。
- 使用方式：仅通过 `WEAPON_WIKI_JSON` 环境变量供测试与构建读取。
- 未复制进 `data/`，未提交，未修改项目数据源。

## 6. 自动化验收

| 验收项 | 实测结果 | 证据 |
|---|---|---|
| Wiki 快照 | 124 条 | 构建前结构化读取 |
| ui-v2 全量测试 | **137/137，fail 0，skipped 0，9.847s** | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\npm-test.log` |
| 轴卡对拍 | **418 张／3,781 条命中** | 同上，末行摘要 |
| baseline-run | **1,244/1,244；权威漂移 0；未核漂移 0；exempt 1；7,433ms** | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\baseline-run.log` |
| 正式构建 | **132 modules，exit 0，1.33s** | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\build.log` |
| 受保护文件 | `git diff --exit-code c3a067b -- 鸣潮伤害模拟器.html data _scripts ui-v2/package.json ui-v2/package-lock.json ui-v2/vite.config.js` **exit 0** | 命令回执 |

测试与构建均使用上述 124 条 Wiki 快照。未改测试期望或基准卡。

## 7. Edge file:// 验收

使用本机 Edge＋CDP 直接打开最终 `file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html`。为新文档注入错误收集钩子，覆盖控制台 error、window error、unhandledrejection 与 Log error。

完整机器证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\edge-acceptance.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\edge-acceptance.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\edge-desktop.png`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ranking-dashboard-integration\edge-mobile-add-row.png`

### 桌面 1280×900

- 页面横向溢出 **0**，外链 JS/CSS 资源请求 **0**。
- 通过界面「另存方案」创建自建方案；排行候选 **4 条**：2 预设＋1 自建＋1 当前草稿，全部 `ready`。
- 搜索「赞菲」得 **1 条**；来源筛选「自建」得 **1 条**；名称排序与 DPS 排序均实际重排。
- 自建方案载入成功；随后载入「赞菲光（帧轴实测）」，总伤变为 **2,319,469**，排行弹窗关闭。
- 看板五页签逐一实际切换，`aria-selected=true` 且对应面板可见；KPI 为总伤 **2,319,468.84**、DPS **93,829.65**、时长 **24.72 秒**、命中／轴步 **67/67**。
- 命中页 Top 10，首条为第 **35 步**；点击后看板关闭，行检查器打开。
- 添加行浮窗矩形 `left=69.74 / right=369.74 / top=557.19 / bottom=793.17`，完整落在 1280×900 视口内。
- 67 步长轴滚动：`scrollTop 0 → 2817.33`，首步「启明之誓愿」到末步「声骸技能」均可达。

### 手机 390×844

- 页面横向溢出 **0**。
- 排行显示 **4 张卡片**，桌面表格隐藏；弹窗 `left=18 / right=372`，弹窗横向溢出 **0**，搜索框与两个下拉均未越界。
- 搜索「赞菲」得 **1 条**；来源筛选「自建」得 **1 条**；名称排序实际重排；载入赞菲预设成功。
- 看板五页签逐一实际切换且可见；五个页签按钮均在视口内，弹窗与页面横向溢出均 **0**。
- Top 命中点击后行检查器打开。
- 添加行浮窗矩形 `left=16 / right=316 / top=200.07 / bottom=436.05`，「添加技能」按钮完整可见可点。
- 67 步长轴滚动：`scrollTop 0 → 5925.33`，首步「启明之誓愿」到末步「声骸技能」均可达。
- 控制台异常 **0**：`consoleAPICalled(error)`、`exceptionThrown`、`Log.entryAdded(error)` 与注入钩子四类均为空。

## 8. dist 交付指纹

| 项目 | 值 |
|---|---|
| 路径 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` |
| 大小 | **2,711,372 B** |
| SHA-256 | **`70fec2f770a7f5e77b9f76b875936b6d0965b5ced59f7380611e95c1ba893bbd`** |
| dist 文件数 | **1** |
| 外链 JS / CSS | **0 / 0** |
| 内联 JS / CSS | **2 / 1** |

`dist/` 未纳入 Git 提交，作为最终离线 HTML 交付。

## 9. 冲突、边界与未完成项

- 四笔 cherry-pick **无冲突**；未使用整文件覆盖。
- 未发现排行口径、缓存或跳转的明确缺陷，未做额外代码修复。
- 当前草稿的「载入」按语义只关闭弹窗，不改变当前工作区。
- 未完成项：**无**。
- 未推送远程；未提交 `dist`、`_export/`、`ui-v2.zip`。
