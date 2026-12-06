# lane-dashboard-nav · 输出轴分析改名与 Top 命中定位返回

- 日期：2026-12-07
- 工作区：`C:\002START\ww-parallel\lane-dashboard-nav`
- 分支：`parallel/dashboard-nav`
- 起点 HEAD：`9678c361ce0701052c5cecc50f62d180a71ac3c4`
- 范围：只改 `ui-v2` 展示/交互/测试与文档；引擎、`data/`、`_scripts/`、基准卡零改动。

## 1. 界面入口 → 输入 → 输出

| 入口 | 输入/操作 | 输出 |
|---|---|---|
| 伤害总览下方「输出轴分析」 | 点击按钮 | 打开「输出轴分析」弹窗；总览/时间线/命中/Buff/效应五页签 |
| 输出轴分析 → 命中 | 设置起止秒、角色、Top 10/20，点某条 Top 的「第 N 步」 | 关闭分析，定位输出轴对应行并打开行检查器，高亮对应命中 |
| 输出轴面板顶部「返回输出轴分析」 | 点击返回（行检查器打开时按钮存在但位于模态层后方；关闭检查器后可直接点击） | 关闭检查器并重新打开输出轴分析，恢复命中页签、时间/角色/Top/Buff 筛选和原滚动位置，并按命中身份标记刚才那一击 |
| 普通轴行、整轴分析、Buff 关联命中、韶光账本跳转 | 打开行检查器 | 不显示返回按钮 |

## 2. 实现

- 文案：「轴看板」→「输出轴分析」；「当前轴独立看板」→「输出轴分析」；补 `aria-label="打开输出轴分析"`，页签 aria-label 改为「输出轴分析页签」，相关测试文案同步。`ui-v2` 源码与测试旧文案检索 0 命中。
- 新增 `ui-v2/src/analysis/dashboardNavigation.js`：只允许 `source === 'hits'` 且命中具备整数 `rowIndex/hitIndex` 时保存返回上下文；保存页签、起止秒、角色、Top 数量、Buff 搜索/选中项、滚动位置和命中身份。返回时强制「命中」页签，并优先按 `key`、再按 `hitIndex`、最后按原 `rowIndex` 找回目标。
- `AxisDashboard.vue` 暴露保存/恢复方法。恢复后保留原 `scrollTop`，给原命中行加 `data-return-hit` 焦点标记；不通过强制滚动覆盖用户原滚动位置。
- `RotationView.vue` 的返回可见性只由 `openRow(..., fromDashboard)` 决定；`@closed` 不清它，因此关闭检查器后仍可返回。普通 `openRow/openEvent` 显式关闭可见性；`inspectHit` 默认 `fromDashboard=false`，只有 `App.vue` 的输出轴分析命中路径传 `true`，整轴分析和韶光跳转均传 `false`。
- `teamStore` 增加只读 `schemeVersion`：切换预设、恢复/导入方案、导入轴卡、换角色时递增；普通轴编辑不递增。`App.vue` 监听它清除返回上下文，避免返回旧方案。
- 不改计算、存档、排行、多怪、时间轴与撤回/重做逻辑。

## 3. 测试与反向自证

新增 `ui-v2/tests/dashboardNavigation.test.js` 6 项，覆盖：状态保存、非命中路径不保存、命中页签/筛选/滚动恢复、Top 命中身份回落、返回按钮仅定位路径显示且关闭检查器不清、方案切换代次。既有 `axisDashboard.test.js` 增加新名称与 aria 断言，`axisTimingUi.test.js` 同步测试文案。

定向（`dashboardNavigation` + `axisDashboard` + `axisTimingUi`）：**28/28，失败 0，跳过 0**。

反向自证：

1. 把来源门槛从 `source !== 'hits'` 改成只排除 `timeline` ⇒ `dashboardNavigation` **失败 1/6**，普通路径错误地生成返回上下文。
2. 在行检查器 `@closed` 中清 `dashboardReturnVisible` ⇒ `dashboardNavigation` **失败 1/6**，关闭后无法返回。

两处均已用 `edit` 还原；还原后定向 **28/28**，全量 **236/236**。

## 4. 验收原文

### ui-v2 全量（含 420 张轴卡对拍）

命令：`node --test tests/*.test.js`（cwd `ui-v2`）

```text
ℹ tests 236
ℹ suites 0
ℹ pass 236
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 11427.0256
```

轴卡对拍原文：

```text
✔ 所有存量轴卡与原版回放对拍
ℹ 420 张轴卡，3793 条命中
```

### baseline-run

命令：`node _scripts\baseline-run.mjs`

```text
【闸0 · 装载完整性】✓ 60 角色卡 / 420 轴卡（其中输出轴 416 / 预设方案 4） / 单技能 296 / 对比 181 / 注入 288 / exempt 1
【闸1b · 基线账本三方交叉】✓ 三处逐字相等
【闸1c · verified 登记台账】✓ verified 144 张 = 人工登记齐全 4 ＋ v443 前自动升格（无登记）140
汇总：1246/1246 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条
结论：✓ 全绿（退出码 0）
```

文件面 480 个全部在位、全部可解析；四条 KPI 未变。

### build 与 dist

命令：`npm run build`；`WEAPON_WIKI_JSON` 实测未设置。

```text
✓ 166 modules transformed.
✓ built in 1.50s
dist/index.html  2,823.56 kB
```

| 项 | 实测 |
|---|---|
| 文件 | `C:\002START\ww-parallel\lane-dashboard-nav\ui-v2\dist\index.html` |
| 大小 | **2,823,558 B** |
| SHA-256 | **`04dbc42e43b8a529f5b67f4c9bd858deb9fcfa2a04fc6f98d806b0b5703dc522`** |
| 外链 JS / CSS | **0 / 0** |
| 内联 JS / CSS | **2 / 1** |
| 远程 `src/href` | **0** |
| 新名称出现次数 | 5 |
| 旧名称出现次数 | 0 |

### 保护面

`git diff --exit-code -- 鸣潮伤害模拟器.html data _scripts`：**exit 0，numstat 空**。基准卡未改。

## 5. 过程说明与边界

- 克隆初始没有 `node_modules`，首次定向测试报 `ERR_MODULE_NOT_FOUND: vue`；执行 `npm ci --no-audit --no-fund` 后依赖安装成功（36 packages；esbuild 有 npm install-scripts 未覆盖提示，不影响后续 test/build）。
- 首次全量重定向路径误建在 `ui-v2/.jxai`， PowerShell 报目录不存在；改为工作区根 `.jxai/tmp/lane-dashboard-nav/` 后重跑成功，误建目录已删除。
- 按派单禁令**未做桌面自动化、windows-mcp、CUA、browser_*、SendKeys 或真浏览器点击验收**；不宣称真机控制台异常、实际滚动像素或横向溢出已实测。返回交互由状态单测、源码接线断言、全量组件测试与正式构建共同验证。
- `RotationView.vue` 现 **221 行**（起点 216 行），仍超过项目手写源 <200 行约定；本轮只加返回状态与按钮接线，未做额外重构。
- dist 不提交；`_export/`、`ui-v2.zip` 未碰；未推送。

## 6. 证据文件

- `.jxai/tmp/lane-dashboard-nav/ui-v2-full.txt`
- `.jxai/tmp/lane-dashboard-nav/baseline-run.txt`
- `.jxai/tmp/lane-dashboard-nav/build.txt`
- `.jxai/tmp/0b1dad1ee97b3a97f8/verify-dashboard-dist.py`（dist 结构核验脚本）
