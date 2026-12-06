# axis-structure-dashboard 集成报告（轴结构动态／开区间删除 ＋ 输出轴分析导航）

> 派单：数字助理 2026-12-07 03:08（本会话为**两批唯一集成会话**）
> 主库：`C:\002START\鸣潮伤害模拟器2`，起点 HEAD **`9678c361ce0701052c5cecc50f62d180a71ac3c4`**（派单给出值，实测一致）
> 来源：
> 1. `C:\002START\ww-parallel\lane-axis-structure` · 分支 `parallel/axis-structure` · 交付 **`de9baf72`**（= `85535ec` 实现 + docs）
> 2. `C:\002START\ww-parallel\lane-dashboard-nav` · 分支 `parallel/dashboard-nav` · 交付 **`67ab1f29`**
> **merge-base 实测两者都 = 主库起点 `9678c361`** ⇒ `git fetch <路径> <分支>:refs/heads/integ/<名>` ＋ 逐笔 `cherry-pick`
> 范围：只动 `ui-v2/**`（源码／测试／README）与 `_memory/**`、`_work/**`。**引擎 `鸣潮伤害模拟器.html`、`data/**`、`_scripts/**`、基准卡全部 0 行改动**（§5 实测）。

---

## 0. 结论摘要

| 项 | 读数 |
|---|---|
| 提交链（主库） | `799e3db`（认领）→ **`7147e15`**（axis-structure 实现，10 文件 **+305 −15**）→ **`768ac7e`**（axis-structure docs，2 文件 +3）→ **`e8e6d86`**（dashboard-nav，14 文件 **+329 −28**）→ 末位 docs |
| 合并方式 | 3 笔 cherry-pick；**实现笔 0 冲突**，docs 笔冲突 **3 处全在 `_memory`**，双方记录**全文保留**（无一行被覆盖） |
| 代码面 | 合计 **21 文件 +638 −43**（其中 `ui-v2` **18 文件 +517 −43**） |
| ui-v2 全量测试 | **`ℹ tests 246 / pass 246 / fail 0 / skipped 0`**，exit 0（含 **420 张轴卡／3793 条命中**对拍，卡数动态读目录） |
| `baseline-run` | **1246/1246 通过 · 权威漂移 0 · 未核漂移 0 · exempt 1**，exit 0（7201 ms） |
| `npm run build` | exit 0 · **167 modules** · 1.42s · **未设 `WEAPON_WIKI_JSON`** |
| dist | 单文件 **2,830,103 B** · SHA-256 **`d28de63715af9c4a8bbda493e218596e40fff23f52d01da7a4cd3ea801cf99b7`** · 外链 JS/CSS **0/0** · 内联 script/style **2/1** · 远程 `src|href|url()` **0** |
| 保护面 | `git diff --stat 9678c361 HEAD -- 鸣潮伤害模拟器.html data _scripts` **空**（基准卡在 `_scripts\baseline`，同属该口径） |
| 浏览器验收 | **本轮不做 Edge／桌面浏览器验收**（派单禁令：禁 windows-mcp／CUA／`browser_*`／SendKeys／窗口切换／桌面点击／Alt+F4）⇒ **不宣称**真机点击、控制台异常或横向溢出已实测；替代证据 = 组件级测试 ＋ 生产件反向自证（§6） |

---

## 1. 合入过程（逐笔）

| # | 提交 | 内容 | 冲突 | 处理 |
|---|---|---|---|---|
| 1 | `799e3db` | 本表／WORKLOG 认领 | — | — |
| 2 | `7147e15` | `85535ec` 轴结构动态 ＋ 开区间删除（10 文件 +305 −15） | **0** | 自动合并 |
| 3 | `768ac7e` | `de9baf72` lane docs（MEMORY/WORKLOG） | `_memory/WORKLOG.md` | **认领行 ＋ lane 完成行两行全留**，仅删冲突标记（标记行按行号精确删除，未动正文） |
| 4 | `e8e6d86` | `67ab1f29` 输出轴分析改名 ＋ 定位返回（14 文件 +329 −28） | `_memory/MEMORY.md`、`_memory/WORKLOG.md` | **两条 lane 记录全文保留**（axis-structure 在前、dashboard-nav 在后）；`README.md`／`RotationView.vue`／`teamStore.js` **自动合并，逐处核过语义**（§1.1） |

### 1.1 交叠文件语义核对（重点）

- **`ui-v2/src/rotation/RotationView.vue`**：自动合并后同时具备
  - axis-structure：`useAxisEditActions` 解构新增 `deleteSegment`／`removeStepRange`（L140）、`AxisToolbar` 新增 `@remove-range`／`@delete-segment`（L164）；
  - dashboard-nav：`defineEmits(['applyTiming','returnToDashboard'])`、`defineExpose({ …, closeInspector, clearDashboardReturn })`、`openRow(row, hitIndex, fromDashboard)`、`inspectHit(rowIndex, hitIndex, fromDashboard)`、模板「返回输出轴分析」按钮、`ShaoguangLedger @jump` 显式传 `false`。
  - 两批的 `dashboardReturnVisible`（返回上下文）与「批量/删段」互不相干，没有共用状态被覆盖。
- **`ui-v2/src/team/teamStore.js`**：同时具备
  - axis-structure：`import { syncAxisStructure }`、`replaceRows` / `replaceAxis` 统一走 `syncAxisStructure(...)`（元数据随实际行收缩/消失，历史快照仍是完整 input）；
  - dashboard-nav：`schemeVersion`（切预设／恢复／导入／换角色时 `++`）与 `return { …, schemeVersion, … }`。
  - 口径：`replaceRows`/`replaceAxis`（普通行编辑）**不**递增 `schemeVersion` ⇒ 轴内编辑不会清掉返回上下文；只有整方案级切换才清。
- **`ui-v2/README.md`**：节点 B 新增两段（复制段动态派生 ＋ 开区间删除，与 lane 逐字一致）与节点 E 改名（「输出轴分析」、返回状态说明、390px 段）并存；`轴看板` 在 dist 中 **0 命中**。
- **`ui-v2/tests/axisTimingUi.test.js`**：唯一改动是 dashboard-nav 的测试名改口（「看板」→「输出轴分析」），**判据未动**；axis-structure 未碰该文件 ⇒ 无第三处冲突。

### 1.2 来源逐字节对拍（证明「按语义合并」而非整文件覆盖）

| 组 | 命令 | 结果 |
|---|---|---|
| axis-structure 独占 7 件（`axisStructure.js`、`axisStructure.test.js`、`AxisBatchBar.vue`、`AxisTimingBar.vue`、`AxisToolbar.vue`、`useAxisEditActions.js`、`rotationStore.js`） | `git diff --stat de9baf72 HEAD -- <7 件>` | **空**（逐字节相同） |
| dashboard-nav 独占 9 件（`App.vue`、`AxisDashboard.vue`、`axisDashboard.css`、`dashboardNavigation.js`、`dashboardNavigation.test.js`、`rotation.css`、`axisDashboard.test.js`、`axisTimingUi.test.js`、`_work/lane-dashboard-nav.md`） | `git diff --stat 67ab1f29 HEAD -- <9 件>` | **空**（逐字节相同） |
| 交叠 3 件（`RotationView.vue`、`teamStore.js`、`README.md`） | 见 §1.1 | 两批内容俱在，见功能清点 §2／§3 |

---

## 2. 功能 A · 轴结构动态、点击删段、开区间删除（界面入口 → 输入 → 输出）

### 2.1 界面入口

- **工具栏「批量选择」**（桌面与手机同一入口）→ 批量条内新增表单「起始步（不含）／结束步（不含）」＋「删除开区间」按钮。
- **「段落复制」展开区**（时间轴设置同一处）→「当前轴结构」时间带：复制段由 `<i>` 改为 **可点击按钮**；时间带下方新增 **复制段列表**（段名按钮、实际时间范围、行数、「删除」）。

### 2.2 输入

| 输入 | 位置 | 语义 |
|---|---|---|
| 起始步 / 结束步 | 批量条表单（`input[type=number]`，min=1，max=当前轴行数） | 当前 **1-based 轴行号**；**严格开区间**：只删 `start < step < end`，两端保留 |
| 「删除开区间」按钮 | 同上 | 非整数／越界／起 ≥ 止／内部无行 ⇒ `disabled` ＋ 就地提示（`role="status"`），表单 `submit.prevent` 也拦一次（不能绕过） |
| 点击复制段（像素条 / 段名 / 「删除」） | 时间带与复制段列表 | 传**当前派生索引**；索引失效则返回「复制段已不存在，请刷新后重试」 |

### 2.3 输出（一次原子提交，可撤回/重做）

- **开区间删除**：`deleteOpenStepRange()` → 一次 `replaceRows(...)`；label 例：`删除第 6–9 步（开区间 5–10）`；新增 `rotations` 无（纯 UI 层）。判定与前处理都在 `axisStructure.js`（`openStepRangeError` 供表单与提交共用同一份判据）。
- **删段**：`deleteCopySegment()` → 一次 `replaceAxis(...)`（行 ＋ `axisTiming.loopSegments` 一起），label 例：`删除复制段 N（X 步）`；撤一次同时恢复行与段元数据。
- **轴结构动态派生**：`deriveCopySegments(rows, timing)` 每渲染现读实际行 —— 空段**消失**、部分删除**收缩**到剩余行的最小/最大时间、按实际起点稳定排序后**重新编号**，`rowCount` 为实际行数；像素条、`title`/`aria-label`、列表「时间范围／行数」**同源**（不会出现「标签说 5 行、实际 2 行」）。
- **元数据同步口唯一**：`syncAxisStructure()` 在 `teamStore.replaceRows` / `replaceAxis` 内调用 ⇒ 普通删除／复制／编辑／排序之后也不会留下名义空段；历史栈仍保存**完整 input**（含旧 `loopSegments`），撤回复原一致。

## 3. 功能 B · 输出轴分析改名、Top 命中定位返回、`schemeVersion` 清上下文（界面入口 → 输入 → 输出）

### 3.1 界面入口

- 顶栏／总览下方入口按钮：**「输出轴分析」**（原「轴看板」）；弹窗标题、`aria-label`（`打开输出轴分析`）、页签 `aria-label`（`输出轴分析页签`）同步改名。
- **输出轴面板顶部**：仅从「输出轴分析 → 命中」定位过来时出现 **「返回输出轴分析」** 按钮。

### 3.2 输入

| 输入 | 位置 | 语义 |
|---|---|---|
| 点「输出轴分析 → 命中」表格里的「第 N 步」 | 分析弹窗 · 命中页签 | `inspect(hit, 'hits')` ⇒ 记录**返回上下文**：页签、起止秒、角色筛选、Top 数量、Buff 搜索/选中、弹窗滚动位置、命中身份（`key` + `hitIndex` + `rowIndex`） |
| 点「返回输出轴分析」 | 输出轴面板 | 关闭行检查器 → 重开分析并恢复上下文 |
| 切预设／恢复方案／导入轴卡／换角色 | 既有入口 | `teamStore.schemeVersion++` ⇒ `App.vue` 的 `watch` 清空返回上下文 |

**不产生返回上下文**（按钮不出现）：普通轴行检查器、整轴分析（`AxisAnalysis`）定位、Buff 页关联命中、韶光账本跳转（后两者显式传 `fromDashboard=false`）。

### 3.3 输出

- **返回**：`restoreInspectionState(saved)` 强制回「命中」页签，逐项恢复筛选（越界值跳过：Top 只认 10/20、角色须仍在队、Buff 须仍存在），按 `key → hitIndex → rowIndex` **尽力找回同一击**并 `data-return-hit` 高亮＋聚焦，弹窗滚动位置还原；关闭行检查器**不清**返回标记，只有返回或切方案才清。
- **改名副作用**：`emit('inspect', { ...hit, source })` 让分析弹窗知道自己从哪个页签发出；整轴分析与 Buff 关联网格走的仍是「只关闭弹窗并定位」的旧路径（`source=null` ⇒ 不显示返回按钮）。

---

## 4. 既有功能保全（逐项核）

| 功能 | 证据 |
|---|---|
| 输出轴撤回/重做（50 步）＋批量删除 ＋ 循环复制反馈 | `useAxisHistoryShortcuts.js` / `axisHistory.test.js` 未改，全量测试含其用例；`replaceRows` 仅在 `teamStore` 内多了 `syncAxisStructure`，`record()` 时机不变 |
| `structuredClone` 修复（`clonePlain`） | `teamStore.js` 的 5 处 `clonePlain` 调用与 `axisRowActions` / `rotationSegments` 未动；dist 内 `structuredClone(` **0** 命中 |
| 时间轴三窗口（含三 DPS） | `axisTiming.js` / `damageWindow.js` / `TopSummaryBar` / 排行三列未改；测试 `axisTimingUi.test.js` 只改名 |
| Buff 泳道 | `BuffLaneOverlay.vue` / `useBuffLanes.js` / `buffLaneModel.js` 未改 |
| 多怪队列／转火 | `Mon.setQueue/setMode` 桥接与 `MultiTarget` 组件未改 |
| 排行／看板五页签 | `ranking/**` 未改；看板五页签、Top 命中跳转由改名后的 `AxisDashboard.vue` 保留（`@click="inspect(hit, 'hits')"`） |
| 同刻顺序、外观强调色、下拉分组 | 对应模块与测试未改 |
| `schemeVersion` 清上下文 | 新增；只在整方案级切换递增，轴内编辑不递增（避免撤回/编辑时误清返回态） |

---

## 5. 验收读数（本会话实测）

| 闸 | 命令 | 读数 |
|---|---|---|
| ui-v2 全量 | `cd ui-v2; node --test tests/*.test.js` | `ℹ tests 246 / pass 246 / fail 0 / skipped 0`，exit 0；日志 `.jxai\tmp\axis-dashboard\ui-test.log`；其中一行 `ℹ 420 张轴卡，3793 条命中` |
| 轴卡对拍 | 同上（卡数动态读 `_scripts/baseline/rotations`） | **420 张／3793 命中**，无硬编码项数 |
| 基线 | `node _scripts\baseline-run.mjs` | **1246/1246 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1 ｜ 7201 ms**，`结论：✓ 全绿（退出码 0）`；闸0 `60 角色卡 / 420 轴卡（输出轴 416 / 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、文件面 **480**；闸1b 三处逐字 `1091341`／`2319469`；闸1c `verified 144 = 人工 4 ＋ 140`；闸2 19 类 |
| 构建 | `cd ui-v2; npm run build`（**未设 `WEAPON_WIKI_JSON`**） | exit 0 · **167 modules** · **1.42s** · `dist/index.html` 2,830.10 kB |
| dist 静态检查 | Python 读 `ui-v2/dist/index.html` | 单文件（目录内仅 `index.html`）；外链 `<script src>` **0**、`<link rel=stylesheet>` **0**；内联 `<script` **2**、`<style` **1**；远程 `src|href|url()` **0**；大小 **2,830,103 B**；SHA-256 **`d28de63715af9c4a8bbda493e218596e40fff23f52d01da7a4cd3ea801cf99b7`** |
| 保护面 | `git diff --stat 9678c361 HEAD -- 鸣潮伤害模拟器.html data _scripts` | **空**（0 行）⇒ 原版引擎、`data/**`、`_scripts/**`（含 420 张轴卡与 manifest）零改动 |
| 工作树 | `git status --porcelain` | 只剩两个**既有未跟踪项** `?? _export/`、`?? ui-v2.zip`（本轮未碰、未提交） |
| 交付 HEAD 复跑（Markdown-only 之后） | 同两条命令 | ui-v2 **246/246 · fail 0 · skipped 0**（`ℹ 420 张轴卡，3793 条命中`）｜`baseline-run` **1246/1246 · 权威 0 · 未核 0 · exempt 1 · 7373 ms**，`结论：✓ 全绿` —— 与上一轮逐项读数相同 |

> 项数不做「预期值」声明：以上为末行实测；du / 卡数全部由测试与闸自己统计。

---

## 6. 反向自证（证明合并后的牙齿还在）

两发都打在**生产件**上，各自只跑受影响的定向测试（按 D203：改坏窗口不与共享闸并行），改完按 `sha256` 逐字节还原并复跑。

| 发 | 改坏点 | 期望 | 实测 | 还原 |
|---|---|---|---|---|
| A | `axisStructure.js` 的 `actualRange` 去掉区间过滤（等价「按名义区间派生」） | 轴结构类断言必须红 | `node --test tests/axisStructure.test.js` ⇒ **tests 10 / pass 5 / fail 5**，exit 1（日志 `.jxai\tmp\axis-dashboard\reverse-a.log`） | `git checkout --` 后 sha256 **`3e6c46cc8254dca770718d207fafd43687490499390e5640f8238f911b05ff6d`** ＝改前 |
| B | `dashboardNavigation.js` 去掉 `source !== 'hits'` 门槛（等价「任何页签都留返回上下文」） | 必须恰好红一条 | `node --test tests/dashboardNavigation.test.js` ⇒ **tests 6 / pass 5 / fail 1**，exit 1（日志 `.jxai\tmp\axis-dashboard\reverse-b.log`） | `git checkout --` 后 sha256 **`b392ec39ab8bff7b2413131e146ca607ae79d72f474a858bd200bb49ca53d21b`** ＝改前 |
| 复绿 | — | — | `node --test tests/axisStructure.test.js tests/dashboardNavigation.test.js` ⇒ **16/16 · fail 0**，exit 0（`reverse-restore.log`） | `git status --porcelain` 回到只剩两个既有未跟踪项 |

---

## 7. 离线包（dist）

```
ui-v2\dist\index.html
  大小      2,830,103 B（构建报告 2,830.10 kB）
  SHA-256   d28de63715af9c4a8bbda493e218596e40fff23f52d01da7a4cd3ea801cf99b7
  形态      单文件；外链 JS 0 / 外链 CSS 0；内联 script 2 / style 1；远程引用 0
  构建      npm run build（未设 WEAPON_WIKI_JSON；武器 Wiki 走项目内快照 _scripts/data/武器_Weapons.json）
  入库      ✗ 不提交（ui-v2/.gitignore 已忽略 dist/）；本轮也不打包 zip、不碰 _export/
```

---

## 8. 未做 / 已知边界 / 遗留

1. **未做 Edge／桌面浏览器验收**：按派单禁令（windows-mcp／CUA／`browser_*`／SendKeys／窗口切换／桌面点击／Alt+F4 全禁）⇒ 本报告**不宣称**真机点击路径、控制台异常 0、390px 横向溢出 0 已实测。替代证据 = 246 条组件/逻辑测试（含 420 卡对拍）＋ 两发生产件反向自证。
2. **`RotationView.vue` 221 行**（约定手写源文件 <200 行）：起点 216 行，dashboard-nav 加返回按钮与 3 个透传参数后 221 行；本批不做额外拆分（避免把两批改动混进重构）。
3. **返回状态只在内存**：`dashboardReturn` 是 `App.vue` 的模块级变量，刷新页面后不保留（与看板筛选本身一致），未写存档。
4. **开区间删除用「步号」不是「秒」**：步号按当前 1-based 轴行号（含派生小行不参与），与「批量删除所选」共用同一套 `replaceRows` 历史；若未来插入派生行参与编号，需要同步改 `openStepRangeError` 的提示口径。
5. **复制段索引**：删段传的是「当前派生索引」，若两次渲染之间行集变化，索引可能失效 —— 已 fail-loud（返回「复制段已不存在，请刷新后重试」），不静默删错段。
6. 反向自证 A 的 5 条红里有 3 条属「实际范围/收缩/像素列表」组、2 条属列表行数/排序组（与 lane 报告的分类一致）；B 的 1 条红正是「只从命中页签留上下文」那条。

---

## 9. 复现命令

```powershell
cd C:\002START\鸣潮伤害模拟器2
git log --oneline -5                     # 799e3db / 7147e15 / 768ac7e / e8e6d86

cd ui-v2
node --test tests/*.test.js              # 246/246
npm run build                            # 167 modules（不要设 WEAPON_WIKI_JSON）

cd ..
node _scripts\baseline-run.mjs           # 1246/1246 · 漂移 0/0 · exempt 1
git diff --stat 9678c361 HEAD -- 鸣潮伤害模拟器.html data _scripts   # 空
```