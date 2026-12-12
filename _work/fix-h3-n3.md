# 修复批：H3 派生来源行 + N3 轴起手值首行语义

- 日期：2026-12-12
- 派单：数字助理（2026-12-12 10:09）｜执行：小星
- 工作区：`C:\002START\ww-parallel\lane-fix-h3-n3`（独立克隆）
- 分支：`parallel/fix-h3-n3`｜起点：`668063a3`（主库 `main` 同点；开工前 `git status` 仅 4 项既有未跟踪）
- 克隆口径：`git clone --no-hardlinks`｜`.git` 为独立实体目录（258 个 object 子目录 + 3 个 pack，`objects/info/alternates` **不存在**）
- 依赖：`ui-v2/node_modules` 从主库整份复制（752 文件 / 39.8 MB，未入库）
- 依据：`_work/defect-hunt-summary-2026-12-10.md`（批 5 H3、批 7 N3/S3）、`_work/defect-hunt-2026-12-10-0545.md` §3/§3.5/§3.6、`_work/defect-hunt-2026-12-10-0507.md` §3.1、`AGENTS.md`、`_memory/MEMORY.md`、`机制交流/113-新测试编写规范.md`

## 1. 结论

| 项 | 根因 | 修复 | 结果 |
|---|---|---|---|
| **H3** | `expandAuto` 的 `repeat`（蚀域定时跳）/ `followUp` / `auto` 召唤是新建对象，原版只写 `srcSkill`；台账边界 `_rsBoundary` 只认 `_rowIdx` ⇒ 第一个派生拍就把来源行闭合（`after` 覆盖随之提前写），`followUps` 已归属的伤害在台账里被截断 | 边界按「`_rowIdx` 优先、派生事件回落构建旁路记下的 `srcRow`」认领来源行；同次施放追加段（`attach`，内联记录不进 `fullAxis`）由命中账本钩子续末刻；来源行被别的行打断时按模块 ② 另起一条追随记录（UI 按行号聚合） | 台账末刻接住最后一跳/最后一次召唤；`after` 覆盖回到下一真实行边界写；全库不变量违反 **28 → 0** 行；数字面 **0 漂移** |
| **N3** | 引擎 `seedAxis` 只读「本角色第一条非事件行」，但 ui-v2 行检查器**每一行都渲染**同一份轴行字段、数据标题还写「本行起始值」⇒ 非首行填的值静默无效（`xl=3` 放首行 54,672.126 / 放第二行 50,061.678） | 行字段改「轴起手值」**首行专用入口**：`rowSettings` 给出 `fieldsActive/fieldsFirstRow`，非首行不再渲染输入框，改为明确警告并点名「第 N 步」与本行旧值；数据 10 组标题 + 2 条通用文案改口 | 非首行不再有输入口、也不再静默无效；旧轴数值原样保留（引擎语义未动） |

## 2. H3 实现

### 2.1 落点

1. `ui-v2/build/resourceStateSource.js`
   - 新增 `_rsRowOf(ev)`：`Number.isInteger(ev._rowIdx)` → 用它；否则**只在 `ev.auto === true` 且 `srcRow` 是整数时**用 `srcRow`。
     `auto` 门是必须的：手写轴行可以带任意键（导入 JSON 能塞 `srcRow`），不能让伪造键把该行记到别的行上。
   - `_rsBoundary` 改用它；同一行仍「不关不开、只更新末刻」，因此派生跳与来源行合并成同一条记录。
   - 新增 `_rsTouchHit(ev, hit)`：`ledger.cumSeries.push(...)` 之后调用，把**内联追加段**（`attach`：`TL.record` 直接记账、不进 `fullAxis`，因此没有事件边界）的时刻续进「当前开着的行」的 `lastT`。只写观测用的 `lastT`，不碰任何数值。
   - 模块头 ② 口径补一段说明（派生事件靠 `srcRow` 认领、不许在首跳闭合）。
2. `鸣潮伤害模拟器.html`（唯一引擎改动，6 行）
   - `sd.attach` 的 `TL.record(ledger, {... attachOf: ...})` 记录对象补 `srcRow: ev._rowIdx`。
     **只加来源追踪**：`_rowIdx` 仍未写 ⇒ `hits[].rowIdx` 为空、`rows[].direct` 不变（0545 §2.5 裁定「不改变派生 vs 行直伤的显示口径」）。
3. `ui-v2/build/autoSourceTrace.js`
   - 通用 `autoSources` 推送加 `ev.attachOf == null`：`attach` 记录现在也带 `srcRow`，同一条命中的来源只记一次（kind 仍是 `attach`，由 `attachedOf` 那一处记）。
4. `ui-v2/build/resourceAnomalySource.js`
   - `resAnomalyScan` 只读**本行动作那一条**记录（`derived` 且该行已有动作记录的追随记录跳过）。
     理由：追随记录里的生成/消耗事件在 H3 修复前根本不会单独出现在台账里；跳过它们 ⇒ 异常面口径与改前逐位相同，也不给同一行刷重复的「生成未知」。本行没有动作记录时（`consumeTick`/`seqTick` 行）仍按原口径读派生记录。

### 2.2 读数（探针，均打在 ui-v2 生产构建旁路上）

达妮娅 `r31@1`（蚀域 4 跳 t=5/9/13/17，行上 `after:{conformal:0}`）+ `a01@20`：

| 读数 | 改前（主库） | 改后 |
|---|---|---|
| 第 1 步台账 `lastT` | **1** | **17** |
| 第 1 步 `delta.cores` | 2（派生跳的黯核获取全丢） | **3** |
| `manualAfter` | `['conformal']` | `['conformal']`（仍只写一次） |
| 下一行 `before.conformal` | 0 | 0（`after` 覆盖在 t=20 边界写） |
| 派生跳 `hits[].rowIdx` | `null` | `null`（显示口径不变） |
| 总伤 | 66,672.063 | 66,672.063（逐位相同） |

坎特蕾拉 `a41`（水母召唤，4 跳在 t=7…27）：第 1 步台账末刻 **1 → 27**（= 最后一次召唤），并另起 3 条追随记录（UI 按行号聚合）。

全库（429 张 `_scripts/baseline/rotations`）：

| 指标 | 改前 | 改后 |
|---|---|---|
| 台账记录数 | 3,424 | 3,649 |
| 多记录行 | 0 | 22 |
| 「台账末刻 < 本行最后一笔被归属命中」的行 | **28**（22 派生事件 + 6 内联追加段） | **0** |
| `after − before === delta` 不符 | 0 / 3,424 | 0 / 3,649 |

台账发生变化的卡（25 张，**总伤/行直伤/命中账一律未变**）：`plan_jin`、`plan_jin_60s_ref`、`今汐@c0/c1/c3/c6`、`坎特蕾拉@c0/c1/c3/c6`、`折枝@c0/c1/c3/c6`、`白芷@c0/c1/c3/c6`、`达妮娅@c0/c1/c3/c6`、`釉瑚.jzCoop@c0`、`釉瑚.jzNone@c0`、`锁暝.jzWin@c0`。

489 卡对拍（429 rotation + 60 仅面板卡）逐卡摘要：`total`、`rows[].direct`、`hits`（时刻/技能/行号/伤害）摘要、`resourceAnomalies`、`autoSources` **全部与改前逐位相同**，只有 `resourceStateLedger` 变。

## 3. N3 实现与界面入口

### 3.1 落点

1. `ui-v2/build/rowOverridesSource.js`（`rowSettings`）
   - 按引擎同口径求「本角色第一条非事件行」：`input.rows.findIndex(r => !r.event && chrCN(r.chr) === owner)`；
   - 返回 `fieldsActive`（本行就是那一条）、`fieldsFirstRow`（1 基步号；`-1` = 本角色没有动作行）与
     `fieldsEffective`（**引擎真正读的那一行**的字段值；只带有值的键）。界面靠 `fieldsEffective` 区分
     「本行值与首行不同（真的会误导）」和「整列同值的冗余旧值（不点名）」。
2. `ui-v2/src/rotation/RowOverrideForm.vue`
   - 首行：仍渲染输入框，并加一行说明「轴起手值：只有本角色的第一条非事件行（本行）读它…」（`data-axis-fields-active`）。
   - 非首行：**不渲染输入框**，改渲染警告（`data-axis-fields-inactive`）：
     「轴起手值（雪锈、…）只在**第 N 步**生效 —— 引擎只读该角色的第一条非事件行；本行填的值**不会进计算**，所以这里不再给输入框」；
     本行旧值与首行**生效值不同**时追加 `data-axis-fields-stale`：「本行已存：雪锈 3（引擎不读，改到那一行才会生效）」。
     整列同值的冗余旧值不点名（存量轴卡里只有 `陆·赫斯.cut@c0/c3` 的 2 张 4 行属于这种，值都是 `energy=300`）。
3. `data/机制-状态.js`（只改文案）
   - 10 组 `DATA_AXIS_FIELDS` 标题 `…（本行起始值）` → `…（轴起手值·仅本角色第一条非事件行生效）`（含通用循环生成的 `cn + "资源（…）"`）；
   - 通用 `note` 两条（默认 0 / 默认满值）与绯雪、卡提希娅的 hint/note 同步改口（卡提希娅字段 `label` 未动——`test-engine` 有既有形状断言在盯它）。

### 3.2 界面入口（给 Wu）

- 入口：`输出轴` → 选中某一行 → 展开「行设置」→「前置与条件」区。
- **首行**（该角色第一条动作行）：看到「雪锈 / 心念 / …」等输入框 + 一行灰字说明（轴起手值只在本行读）。
- **非首行**：同一位置变成一条左侧红边提示，写明「只在第 N 步生效 / 本行填的值不会进计算」；若该行历史上存过值，提示里点名「本行已存：雪锈 3（引擎不读）」。
- 输入后交互：首行改动仍走「应用到本行并重算」（`parseRowOverrides` → `AxisFieldsApply`），总伤立即刷新；非首行没有输入口，旧值不会被删除或迁移（旧轴兼容）。

## 4. 断言

新增 6 项（`ui-v2/tests`，全部打在 ui-v2 生产件上）：

| 文件 | 断言 |
|---|---|
| `resourceStateRowTrace.test.js` | ① 重复事件续到最后一跳：`lastT===17`、4 跳都在 `autoSources` 归第 0 行、`hits[].rowIdx` 仍为 `null`、`delta.cores===3`、`manualAfter` 只写一次、下一行读到覆盖后的值、流转选择器聚合 `delta`；② 协同召唤：末刻 = 最后一次召唤、同一步的「生成未知」不重复；③ **全库不变量**：429 卡任一台账行末刻 ≥ 该行最后一笔被归属命中 |
| `rowAxisFieldsFirstRow.test.js` | ① `fieldsActive/fieldsFirstRow/fieldsEffective` 与 `seedAxis` 同口径（事件行跳过；生效值只带首行有值的键）；② `xl=3` 放首行 ≠ 放非首行，且非首行恒等于不填（现状钉住）+ 界面拿到的生效值不是本行 + `parseRowOverrides` 保留旧值；③ 组件 SSR：首行有输入框与 `data-axis-fields-active`，非首行只有 `data-axis-fields-inactive` + 「第 2 步」+ `data-axis-fields-stale`「雪锈 3」、且该字段无 `input`；与首行同值时**不**点名（`fieldsEffective` 生效） |

反向自证（改坏 → 见红 → 逐字节还原；日志在 `.jxai/tmp/fix-h3-n3/`）：

| 反向档 | 临时改动 | 实测红项 | 日志 |
|---|---|---|---|
| H3 来源行 | 摘掉 `_rsRowOf` 的 `srcRow` 回落 | 3/3 全红，首条 `1 !== 17` | `reverse-h3-srcRow.log` |
| H3 内联追加段 | 注释掉 `_rsTouchHit` 钩子 | 不变量红：`plan_jin 第 26 步 13.8 < 14`、`第 47 步 26.2 < 26.4` | `reverse-h3-attach.log` |
| H3 诊断去重 | 判定层不跳过追随记录 | 红：`第 1 步的生成项重复：坎特蕾拉\|迷离` | `reverse-h3-anomaly.log` |
| N3 首行语义 | `fieldsActive` 恒 `true` | 2/3 红：`第 3 步不是首行`、`未提交 fields 时旧值保留` 前一条（生效值不在本行） | `reverse-n3-fieldsActive2.log` |
| N3 界面 | 模板 `v-if="true"`（每行都渲染） | 红：非首行缺 `data-axis-fields-inactive`，且渲染出 `雪锈` 输入 | `reverse-n3-vue.log` |

还原后逐字节核对：`resourceStateSource.js` sha256 `636C5C08…`、`autoSourceTrace.js` `0AD19DEB…`、`resourceAnomalySource.js` `3F3B2973…`、`rowOverridesSource.js` `7EC8AFEB…`、`RowOverrideForm.vue` `C7132F9D…`（与改前快照一致），复跑 462/462。

## 5. 验收读数（按派单：跑指定项，未跑九闸/build/8787）

| 项 | 命令 | 读数 |
|---|---|---|
| ui-v2 全量 | `node --test tests/*.test.js`（`ui-v2`） | **462/462**，fail 0，25.3 s（456 存量 + 6 新增） |
| test-engine | `node _scripts/test-engine.mjs` | **771 项 全部通过**，`EXIT=0` |
| baseline-run | `node _scripts/baseline-run.mjs` | **1254/1254**；权威漂移 0、未核 0、exempt 1；闸1b 三方逐字相等；闸1c verified 144；退出码 0 |
| schema-check | `node _scripts/schema-check.mjs` | 结构契约通过；S0/S0b/S1/S2/S3/S4/S5 **H=0**；**W=72**（S3 71 / S4 1） |
| 资源模型运行时 | `node _scripts/resource-model-runtime-verify.mjs` | 轴 **425 条**，与 legacy 逐位一致 **425**，差异 **0**；准入 supported **309/309** |
| 准入冻结件 | `… --admission --check`（先 `--write`） | `--write` 重冻结 sha256 **`d61f6b2d…`**；`--check` **PASS** 309/309/0（**只有 4 处源锚变化**：`data/机制-状态.js` 1,211,758→1,212,628 B、`鸣潮伤害模拟器.html` 1,429,770→1,430,332 B；资源矩阵 309 行逐字未动） |
| 资源不变量 | `node _scripts/resource-invariant-runner.mjs --check` | PASS｜covered=7 partial=11 missing=0（partial 不因 exit 0 升级） |
| 文本 lint | `node _scripts/agent-text-lint.mjs --root . --strict-path-refs` | **PASS**｜errors=0 warnings=0 failedChecks=0 |
| 文档漂移 | `node _scripts/doc-code-drift-check.mjs` | 11 份文档，违规 0，PASS |
| 路径纪律 | `node _scripts/check-paths.mjs` | 350 个代码文件，违规 0，PASS |

## 6. 0 漂移归因

- 引擎只加了一个来源追踪键（`attach` 记录的 `srcRow`）与台账观测代码：`hits`、`rows[].direct`、乘区、资源写入都没动。489 卡对拍逐位相同、`baseline-run` 1254/1254 漂移 0、`test-engine` 771 项（含 C417/C713 等数值断言）全过，是预期真等价。
- `data/机制-状态.js` 只改 `DATA_AXIS_FIELDS` 的标题/说明文字（34 行 diff 全是文案），不参与编译包与准入矩阵：`resourceModelPackagesData.js` 里搜不到这些文案、准入 309 行逐字未动（只刷了源锚）。`schema-check` H=0/W=72 与改前一致。
- 台账面的变化是本批的**目标**：25 张卡的「本行前/后/差值」现在覆盖整行（含派生跳），不再停在首跳。数字面不变的前提是 `after` 覆盖在本库现有卡里没有喂给派生跳的读者（0545 §3.4 的「强嫌疑、未复现」在本批复核后仍是 0 例）。

## 7. 变更文件

- `鸣潮伤害模拟器.html`
- `data/机制-状态.js`
- `ui-v2/build/resourceStateSource.js`
- `ui-v2/build/autoSourceTrace.js`
- `ui-v2/build/resourceAnomalySource.js`
- `ui-v2/build/rowOverridesSource.js`
- `ui-v2/src/rotation/RowOverrideForm.vue`
- `ui-v2/tests/resourceStateRowTrace.test.js`（新增）
- `ui-v2/tests/rowAxisFieldsFirstRow.test.js`（新增）
- `_scripts/resource-model-admission.json`（重冻结：仅 4 处源锚）
- `_memory/WORKLOG.md`（认领行）、本报告

## 8. 剩余边界

1. **派生伤害仍不并入行直伤**：`repeat`/`followUp`/`auto`/`attach` 的命中继续保持 `hits[].rowIdx == null`，只是补了来源追踪。若将来要把它们算进 `rows[].direct`，属显示口径变更，需单独裁定（0545 §2.5 已建议不在本批做）。
2. **一个轴行可能对应多条台账记录**（模块 ② 既有设计：「同一行在别处再出现会另起一条，UI 按行号聚合」）。聚合口径是 `before`=首条、`after`=末条、`delta`=逐条之和 ⇒ 聚合后 `after − before` 与 `delta` 可能不等（逐条记录仍严格相等，3,649 条 0 处不符）。要不要改成「单条合并」留待后续裁定。
3. **派生跳自己引发的生成/消耗仍不单独报资源异常**：判定层只看本行动作记录（这是为保持异常面 0 变化）。若将来要报，得先定「同一行动作的派生半场算不算独立异常」。
4. **`lastT` 的两个前提**：派生事件续末刻依赖构建旁路 `autoSourceTrace` 的 `srcRow`（锚点数量 2，缺失/重复会构建期报错，fail-closed）；内联追加段依赖命中账本钩子，只能续「当前开着的行」——若追加段落在那行记录被别的行闭合之后（多行同刻/极密），仍按旧口径不续。当前 429 卡 0 例。
5. **N3 只收紧入口与提示，不改引擎**：`seedAxis` 仍只读首行；非首行旧值原样留在行上（引擎不读）。若要「逐行 seed」是机制变更（会改数字），须另立批次并成对重锁。存量 425 张轴卡里「非首行填了轴字段」的只有 `陆·赫斯.cut@c0/c3` 两处 4 行，且值都与首行相同（`energy=300`）——界面只给基础提示、不点名旧值。
6. **老式单文件 html 的诊断弹窗**：`AxisFieldsHtml(row)` 仍每行渲染字段块，本批只把标题改成「轴起手值（仅本角色第一条非事件行生效）」，没有做入口收紧（ui-v2 行检查器才是新入口）。
7. **未验证面**：未跑九闸 `verify-all`、未 build、未起 8787（按派单）；未做桌面/手机视觉与 390px 实测。
8. 未推送远程；提交用显式路径。
