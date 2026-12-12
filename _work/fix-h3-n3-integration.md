# fix-h3-n3-integration · H3 派生来源行 + N3 轴起手值首行语义 集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`668063a3`（`docs(fix-append-beforehit-integration)`）
>
> 来源克隆：`C:\002START\ww-parallel\lane-fix-h3-n3`（分支 `parallel/fix-h3-n3`，起点 `668063a3`）
>
> 来源提交：`865f10c8`（实现，10 文件 +304 −30）与 `08e3e98e`（报告 + WORKLOG 认领，2 文件 +159 −2），基于 `668063a3`
>
> 派单（2026-12-12 10:40）：按序 cherry-pick；冲突停止；H3/N3 实现保留；`data/机制-状态.js` 只合并来源文案/字段标题；
> 包/准入从合并后数据重算；WORKLOG 保留主库历史；指定检查/九闸/build/8787；只提交必要文件、禁 `git add -A`、不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `668063a3` → `865f10c8` cherry-pick 为 **`30a4d47a`**（10 文件，+304 −30）；`08e3e98e` → **`c4607143`**（2 文件，+159 −2：来源报告 + WORKLOG 认领行）；末笔 docs（本报告 + WORKLOG 集成登记） |
| 冲突 | **零冲突**（lane 起点与主库 HEAD 同为 `668063a3`，两个提交逐文件原样落地）。派单预设的 `data/机制-状态.js` / `resourceModelPackagesData.js` / `admission` 冲突**没有发生**：主库自 `668063a3` 起未再前进，生成件随后也证明与合并后数据自洽 |
| `data/机制-状态.js` | 只落地来源的**文案/字段标题**（9 条显式 `title` + 1 条通用模板 + 2 条通用 `note` + 2 条角色 `hint` + 1 条字段 `note`，其余是注释）；**无数字改动**（编译包 `changed=false`、准入资源矩阵 309 行逐字未动；acorn AST 抹掉全部 9,236 条字符串字面量后两版逐字相同） |
| 引擎 | `鸣潮伤害模拟器.html` 唯一改动 6 行：`attach` 记录的 `TL.record` 补 `srcRow: ev._rowIdx`（只加来源追踪，不写 `_rowIdx`） |
| H3 台账 | 全库 429 卡不变量违反 **28 → 0** 行（22 派生事件 + 6 内联追加段）；台账记录 **3,424 → 3,649**、多记录行 **0 → 22**；**25 张卡**台账变化，其余 404 卡逐位不变 |
| H3 数字面 | **0 漂移**：429 卡「除台账外的全部字段」逐卡哈希 **429 卡全部相同 / 变化 0**（`core` 含 `hits`/`rows[].direct`/`resourceAnomalies`/`autoSources`/总伤）；`baseline-run` 1254/1254、`test-engine` 771、指纹 4,253 行对 post-append 档 **0 差异** |
| N3 界面 | 行字段改「轴起手值」**首行专用入口**：首行仍给输入框 + 说明；非首行**不再渲染输入框**，改红边警告并点名「第 N 步」+ 本行旧值（与首行同值时不点名）；旧轴数值原样保留；引擎 `seedAxis` 未动 |
| 资源模型 | 55 包 / **309 资源** / 准入 **309 supported / 0 blocked**；`--admission --write` 重算 **UNCHANGED**（sha256 `d61f6b2d…`）；内联包 `--write` 重算 **changed=false**（713,876 B，与改前逐字节相同） |
| 断言 | 新增 **6 项**（`ui-v2/tests`，全打在 ui-v2 生产件上）；合并后树上 5 档反向自证全部「改坏必红、还原逐字节复绿」 |
| 核心读数 | ui-v2 **462/462**；test-engine **771**；baseline **1254/1254**（漂移 0）；runtime **425 轴 0 差异 / 309 准入**；默认=显式关闭 **425/0**；selftest 7/7/265；schema **H=0/W=72** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（两轮：121.2 s、123.9 s）；`skipLedger 1` = 按派单「无需受限档」未跑 `test-engine@sandbox`（跳过 ≠ 通过） |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,880,752 B**（append 3,877,777，**+2,975 B**） |
| dist SHA-256 | `01949e63060768f9950d5ce7990c7f020a97e7147ffea13067241a65813c34b1` |
| SW 版本 | `01949e630607` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,880,752 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `668063a3` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `ui-v2` 测试 | 456/456 | **462/462** | **+6** | 两个新测试文件各 3 项（台账来源行 3 + 轴起手值首行 3） |
| `test-engine` 项数 | 771 | **771** | 0 | 本批不新增 C 号；`data/机制-状态.js` 只改文案 |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 数字面 0 漂移 ⇒ 无需重锁 |
| runtime 轴 | 425 | **425** | 0 | 与 baseline 同源 |
| 角色包 / 资源 / 准入 | 55 / 309 / 309 | **55 / 309 / 309** | 0 | 无资源写点变化 |
| 准入冻结件 sha256 | `3c01a772…` | **`d61f6b2d…`** | 哈希变、计数 0 | 只刷 `source.engine`/`source.data` 的 bytes+sha256（引擎 +562 B、数据 +870 B） |
| 内联包 | 713,876 B `1ddecb94…` | **713,876 B `1ddecb94…`** | 0 | 文案不进编译包（`--write` 报 `changed=false`） |
| `data/机制-状态.js` | 1,211,758 B `00b7c9b7…` | **1,212,628 B `480b733e…`** | +870 B | 10 组文案/标题改口（纯文本） |
| `鸣潮伤害模拟器.html` | 1,429,770 B `a1e2ca94…` | **1,430,332 B `0586df95…`** | +562 B | `attach` 记录补 `srcRow` + 4 行注释 |
| 台账记录（429 卡合计） | 3,424 | **3,649** | **+225** | 派生事件不再首跳闭合 ⇒ 同一行另起追随记录（22 行多记录） |
| 台账不变量违反 | **28 行** | **0 行** | −28 | 22 派生事件（`srcRow` 认领）+ 6 内联追加段（命中账本续末刻） |
| `dist/index.html` | 3,877,777 B | **3,880,752 B** | **+2,975 B** | `ui-v2/build/*` 三个旁路 + `RowOverrideForm.vue`（非首行警告/首行说明）随单文件构建内联 |
| SW 版本 | `fe47fe1025be` | **`01949e630607`** | — | 随新 dist sha256 前 12 位重写 |

---

## 2. 提交映射与工作区

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `668063a3` | 主库起点（`fix-append-beforehit-integration` 收尾） |
| `865f10c8` | **`30a4d47a`** | `fix(engine,ui)`：引擎 `attach` 补 `srcRow` + 台账边界/续末刻/诊断去重 + 行字段首行入口 + 数据文案 + 准入源锚 + 2 个新测试（10 文件，+304 −30） |
| `08e3e98e` | **`c4607143`** | `docs(fix-h3-n3)`：来源报告 `_work/fix-h3-n3.md` + WORKLOG 认领行（2 文件，+159 −2） |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 集成登记（`_work/` 为 ignore 目录，报告用 `git add -f`；该提交自身哈希以 `git log -1` 为准） |

- 提交前 `git status --short`：仅 4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`）；tracked 全干净。
- 全部**显式路径** `git add -- <path>`，无 `git add -A`；未提交 `ui-v2/dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117…`。
- 生成件重算结果：`resource-model-packages --write` **changed=false**、`--check` PASS；`--admission --write` **UNCHANGED**、`--check` PASS ⇒ 合并后的数据与来源冻结件自洽，无需改写（不是「跳过重算」，而是重算后逐字节相同）。

---

## 3. H3 修法与台账读数（28 → 0）

### 3.1 落点

1. `ui-v2/build/resourceStateSource.js`
   - 新增 `_rsRowOf(ev)`：`Number.isInteger(ev._rowIdx)` 优先；否则**只在 `ev.auto === true` 且 `srcRow` 是整数**时回落（手写轴行可带任意键，导入 JSON 能塞 `srcRow`，不能让它改记账）。
   - `_rsBoundary` 改用 `_rsRowOf`：同一行「不关不开、只更新末刻」⇒ `repeat` 定时跳 / `followUp` 落地 / `auto` 召唤与来源行合并成同一条记录，不再在第一跳闭合；`after` 覆盖随 `close` 回到下一真实行边界写（仍只写一次）。
   - 新增 `_rsTouchHit(ev, hit)`：`ledger.cumSeries.push(...)` 之后调用，把**内联追加段**（`attach`，不进 `fullAxis`、没有事件边界）的时刻续进「当前开着的行」的 `lastT`；只写观测字段，不碰任何数值。
2. `鸣潮伤害模拟器.html`（唯一引擎改动，6 行）
   - `sd.attach` 的 `TL.record(ledger, {... attachOf, srcRow: ev._rowIdx }, ...)`：只加来源追踪；`_rowIdx` 仍未写 ⇒ `hits[].rowIdx` 仍为空、`rows[].direct` 不变（0545 §2.5 裁定「不改变派生 vs 行直伤的显示口径」）。
3. `ui-v2/build/autoSourceTrace.js`：通用 `autoSources` 推送加 `ev.attachOf == null`，同一条命中的来源只记一次。
4. `ui-v2/build/resourceAnomalySource.js`：`resAnomalyScan` 只读**本行动作那一条**记录（`derived` 追随记录在本行已有动作记录时跳过）⇒ 异常面与改前逐位相同，不给同一行刷重复「生成未知」。

### 3.2 合并后树上的实测（探针 `node` 直跑生产 `bridge.js`，429 张 `_scripts/baseline/rotations`）

| 档 | 台账记录 | 多记录行 | 不变量违反 | 首条违例 |
|---|---:|---:|---:|---|
| 基线（合并后） | **3,649** | **22** | **0** | — |
| 只摘 `_rsRowOf` 的 `srcRow` 回落 | 3,424 | 0 | **22** | `plan_jin 第 6 步：台账末刻 1.4 < 最后一击 24` |
| 只摘 `_rsTouchHit` 钩子 | 3,649 | 22 | **6** | `plan_jin 第 26 步：台账末刻 13.8 < 最后一击 14` |
| 两者全摘（= 改前语义） | 3,424 | 0 | **28** | 22 + 6 逐条相加 |

- 逐卡对拍：**429 卡中 25 卡台账哈希变化**（`plan_jin`、`plan_jin_60s_ref`、今汐 @0/@1/@3/@6、坎特蕾拉 @0/@1/@3/@6、折枝 @0/@1/@3/@6、白芷 @0/@1/@3/@6、达妮娅 @0/@1/@3/@6、`釉瑚.jzCoop@c0`、`釉瑚.jzNone@c0`、`锁暝.jzWin@c0`），**其余 404 卡逐位不变**；「除台账外的全部字段」（含 `hits` 时刻/技能/行号/伤害、`rows[].direct`、`resourceAnomalies`、`autoSources`、总伤）**429 卡 0 变化**。
- 与来源报告的 25 卡清单、3,424→3,649、22 多记录行逐项一致 ⇒ 合并后树与来源树行为等价。

---

## 4. N3 修法与界面入口

### 4.1 落点

1. `ui-v2/build/rowOverridesSource.js`（`rowSettings`）：按引擎同口径求「本角色第一条非事件行」（`input.rows.findIndex(r => !r.event && chrCN(r.chr) === owner)`），返回
   `fieldsActive`（本行就是那一条）、`fieldsFirstRow`（1 基步号，`-1` = 本角色没有动作行）、`fieldsEffective`（**引擎真正读的那一行**的字段值，只带有值的键）。
2. `ui-v2/src/rotation/RowOverrideForm.vue`
   - 首行：仍渲染输入框 + 一行说明「轴起手值：只有本角色的第一条非事件行（本行）读它…」（`data-axis-fields-active`）。
   - 非首行：**不渲染输入框**，渲染红边警告（`data-axis-fields-inactive`）：「轴起手值（雪锈、…）只在**第 N 步**生效 —— 引擎只读该角色的第一条非事件行；本行填的值**不会进计算**，所以这里不再给输入框」。
   - 本行旧值与首行生效值**不同**时追加 `data-axis-fields-stale`：「本行已存：雪锈 3（引擎不读，改到那一行才会生效）」；整列同值的冗余旧值不点名（存量 425 张轴卡里只有 `陆·赫斯.cut@c0/c3` 的 2 张 4 行，值都与首行相同的 `energy=300`）。
3. `data/机制-状态.js`：9 条显式 `title` + 通用模板 `cn + "资源（…）"` 改「轴起手值·仅本角色第一条非事件行生效」；通用 `note` 两条（默认 0／默认满值）、卡提希娅 `hint`+字段 `note`、绯雪 `hint` 同步改口（卡提希娅 `label` 未动——`test-engine` 有既有形状断言在盯它）。
   **纯文案**：编译包 `changed=false`、准入资源矩阵 309 行逐字未动、`schema-check` H=0/W=72 与改前一致。
   **AST 自证**：用 `acorn` 解析改前/改后两版，抹掉全部字符串字面量（两版各 **9,236** 条）并去掉位置字段后，AST JSON **逐字相同** ⇒ 改的只有字符串与注释，标识符/数字/结构 0 变化（脚本 `.jxai\tmp\fix-h3-n3-integration\data-textonly-check.mjs`）。

### 4.2 界面入口（给 Wu）

- 入口：`输出轴` → 选中某一行 → 展开「行设置」→「前置与条件」区。
- **首行**（该角色第一条动作行）：看到「雪锈 / 心念 / …」等输入框 + 灰字说明（轴起手值只在本行读）。
- **非首行**：同一位置变成一条左侧红边提示，写明「只在第 N 步生效 / 本行填的值不会进计算」；历史上存过值时点名「本行已存：雪锈 3（引擎不读）」。
- **输入后交互**：首行改动仍走「应用到本行并重算」（`parseRowOverrides` → `AxisFieldsApply`），总伤立即刷新；非首行没有输入口，旧值不会被删除或迁移（旧轴兼容）。
- **本批无新增输入项**：非首行是**减少**输入口，数据标题/提示改口；输出显示处仍是原有轴表/命中明细与总伤。

---

## 5. 断言与反向自证（合并后树）

新增 6 项（`ui-v2/tests`，全部打在 ui-v2 生产构建旁路上）：

| 文件 | 断言 |
|---|---|
| `resourceStateRowTrace.test.js`（3） | ① 重复事件续到最后一跳：`lastT===17`、4 跳都在 `autoSources` 归第 0 行、`hits[].rowIdx` 仍 `null`、`delta.cores===3`、`manualAfter` 只写一次、下一行读到覆盖后的值、流转选择器聚合 `delta`；② 协同召唤：末刻 = 最后一次召唤、同一步「生成未知」不重复；③ **全库不变量**：429 卡任一台账行末刻 ≥ 该行最后一笔被归属命中 |
| `rowAxisFieldsFirstRow.test.js`（3） | ① `fieldsActive/fieldsFirstRow/fieldsEffective` 与 `seedAxis` 同口径（事件行跳过；生效值只带首行有值的键）；② `xl=3` 放首行 ≠ 放非首行，且非首行恒等于不填（现状钉住）+ 界面拿到的生效值不是本行 + `parseRowOverrides` 保留旧值；③ 组件 SSR：首行有输入框与 `data-axis-fields-active`，非首行只有 `data-axis-fields-inactive` + 「第 2 步」+ `data-axis-fields-stale`「雪锈 3」、且该字段无 `input`；与首行同值时**不**点名 |

**合并后树上的反向自证**（逐档改坏 → 跑定向测试 → 二进制还原 → 核 sha256）：

| 反向档 | 改坏方式 | 实测红项 | 还原后 sha256（= 交付件） |
|---|---|---|---|
| H3 来源行 | 摘掉 `_rsRowOf` 的 `srcRow` 回落 | 3/3 全红：`末刻 = 最后一跳，不是首跳`、`台账末刻 1 应等于最后一次召唤 27`、`台账末刻早于本行最后一击` | `636c5c08…`（13,238 B） |
| H3 内联追加段 | 注释掉 `_rsTouchHit` 钩子 | 1 红：`台账末刻早于本行最后一击`（其余 2 项仍绿） | 同上 |
| H3 诊断去重 | 判定层不跳过追随记录 | 1 红：`第 1 步的生成项重复：坎特蕾拉\|迷离` | `3f3b2973…`（23,640 B） |
| N3 首行语义 | `fieldsActive` 恒 `true` | 2/3 红：`第 3 步不是首行`、生效值不在本行 | `7ec8afeb…`（12,934 B） |
| N3 界面 | 模板 `v-if="true"`（每行都渲染） | 1 红：非首行缺 `data-axis-fields-inactive` | `c7132f9d…`（18,127 B） |

还原后 `resourceStateRowTrace` **3/3**、`rowAxisFieldsFirstRow` **3/3** 复绿；5 个被改坏文件 sha256 与来源报告逐字一致（`636C5C08…`／`0AD19DEB…`／`3F3B2973…`／`7EC8AFEB…`／`C7132F9D…`）⇒ 合并树源码与来源树逐字节相同。

---

## 6. 资源模型（309）与准入重算

| 项 | 实测 |
|---|---|
| 角色包 / 资源 / 准入 | **55 / 309 / 309 supported 0 blocked** |
| 准入冻结件 | `_scripts/resource-model-admission.json` 249,229 B，sha256 `d61f6b2d19062243b32f8d1f17652d932e6e530e01be0d9e397153ef59af73ea`；`--admission --write` **UNCHANGED**；`--check` **PASS** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **713,876 B**，sha256 `1ddecb9418f960ef99d1a4fbe6f6e53ad04beec59dd2e9160c4cc447c1d43818`（与改前**逐字节相同**）；`--check` **PASS** |
| 运行时 | 425 轴 / 与 legacy 逐位一致 425 / 差异 0 / 准入 309-309；`--default-vs-explicit-off` 425 / 差异 0（默认臂 `compiled=1/effective=1`、关闭臂 `1/0`）；`selftest` classes=7 passed=7 failed=0 axes=265 |
| 口径说明 | 本批只改「台账观测 + 文案 + 行字段入口」：不产生资源写点、不改数值求值 ⇒ 资源条目/准入维度/运行时数字都不该变，实测与「只差源锚哈希」一致 |

准入冻结件本次**未改写**：来源已在 lane 内按同一份合并后数据重冻结，主库重算逐字节吻合（这是「从合并后数据重算」的最强证据形式：重算结果与已提交件相同，且 `--check` 通过）。

---

## 7. 指定检查读数

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `cd ui-v2 && npm test` | 0 | **tests 462 / pass 462 / fail 0 / skipped 0**（25,826 ms；456 存量 + 6 新增） |
| `node _scripts/test-engine.mjs` | 0 | **全部通过（771 项）**；C771/C772/C775/C776/C779 等尾部块全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威漂移 0 / 未核 0 / exempt 1；闸0 60 角色 / **429 轴**（输出轴 425 + 预设 4）/ 单技能 295 / 对比 181 / 注入 288 / 文件 489；闸1b 三处逐字相等；闸1c verified 144；闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425 / 逐位一致 425 / 差异 0 / 准入 309/309** |
| `… --default-vs-explicit-off` | 0 | **425 / 差异 0** |
| `… --admission --check` | 0 | **CHECK PASS**；resources=309 supported=309 blocked=0 sha256 `d61f6b2d…` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265** |
| `node ui-v2/build/resourceModelPackages.js --write` / `--check` | 0 | `changed=false bytes=713876`；`--check` PASS |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0**；**29 项检查全 pass**（WORKLOG **30,310 B** < 30,720 B 限额） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `git diff --check`（含 `-c core.whitespace=cr-at-eol`） | 0 | 干净树两种口径均 exit 0 |
| 台账探针（合并后树，429 卡） | 0 | 记录 **3,424 → 3,649**、多记录行 **0 → 22**、不变量 **28 → 0**；25 卡台账变化 / 429 卡「非台账字段」0 变化 |
| 数据文案 AST 归一化（`acorn`，改前 `668063a3` vs 合并后） | 0 | 抹掉全部 **9,236** 条字符串字面量与位置字段后 AST JSON **逐字相同** ⇒ 只改字符串/注释 |

---

## 8. 指纹与九闸

### 8.1 指纹

```powershell
node _scripts/migrate-fingerprint.mjs                      # 对 in-tree fixture
node _scripts/migrate-fingerprint.mjs --vs-archive _scripts\fingerprint\archive\fp-archive-fix-append-beforehit-integration.json
```

| 项 | 实测 |
|---|---|
| in-tree 指纹 | 命中 **4,253 行** / **差异 0 行** / 逐位等价 ✅ |
| 对 post-append 存档 | 60 角色 / 236 段轴 / **4,253 行逐行比对**｜差异行 **0（登记 0 / 未登记 0）**｜**硬失败 0** ✅ |

- 本批不改任何数值 ⇒ **不新建指纹档**（沿用 `fp-archive-fix-append-beforehit-integration.json` 作为 `--vs-archive` 基线，新旧档逐行 0 差）；旧档全部保留。
- 台账变化不进指纹（指纹只比伤害行/累计），因此「台账 25 卡变化 + 指纹 0 差」正是 0 漂移的直接证据。

### 8.2 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag fix-h3-n3-integration --vs-archive _scripts\fingerprint\archive\fp-archive-fix-append-beforehit-integration.json --json
node _scripts/verify-all.mjs --final --metrics --tag fix-h3-n3-integration-final --vs-archive _scripts\fingerprint\archive\fp-archive-fix-append-beforehit-integration.json --json
```

| 闸 | 结果（两轮相同） |
|---|---|
| fingerprint | **PASS**；4,253 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 = post-append 档 / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；771 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条（**670** 条 rules，含通用块 14 条；56 角色 / 26 档位 / 45 字段）/ exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；121.2 s（tag `fix-h3-n3-integration`）与 123.9 s（tag `fix-h3-n3-integration-final`） |

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false` —— **跳过 ≠ 通过**，不以完全访问档结果冒充受限档。

机器证据：`_work\verify\fix-h3-n3-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 771）与 9 份 `*.log`；`…-final\summary.json`、`metrics.json`。两轮生产件相同（同一份引擎/数据/基准/指纹；末笔只追加本报告与 WORKLOG 登记，不参与任何闸的判定）。

---

## 9. 构建、dist 与 8787

`cd ui-v2 && npm run build`：exit 0，**226 modules** transformed（gzip 780.80 kB）。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,880,752 B**（append 3,877,777，**+2,975 B**） |
| SHA-256 | `01949e63060768f9950d5ce7990c7f020a97e7147ffea13067241a65813c34b1` |
| SW `CACHE_VERSION` | `01949e630607` |
| 8787 服务 | 既有 `node server/serve.mjs --port 8787`（PID 15220）托管 `ui-v2\dist`，重建后直接提供新产物 |

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,880,752 | `01949e63…34b1` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,880,752 | `01949e63…34b1` | **是** |

机器证据：`.jxai\tmp\fix-h3-n3-integration\` 下构建日志与 8787 核验输出（两地址 `eqDist=True`）。

---

## 10. 提交与工作树

- 提交（全部**显式路径**）：
  - `30a4d47a` `fix(engine,ui)`（cherry-pick `865f10c8`，10 文件 +304 −30）
  - `c4607143` `docs(fix-h3-n3)`（cherry-pick `08e3e98e`，2 文件 +159 −2）
  - 末笔 `docs(fix-h3-n3-integration)`：本报告 + `_memory/WORKLOG.md` 集成登记（`git add -f` 报告；自身哈希以 `git log -1` 为准）
- 未入库（按派单）：`ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；未打包 zip；**未推送**。
- 工作树：`git status --short` 仅剩上述 4 个既有未跟踪项；tracked 全干净。
- 行尾：`data/机制-状态.js` 与 `鸣潮伤害模拟器.html` 保持原 CRLF/LF 各自原样（`git diff --check` 双口径 0）；生成件保持单行 JSON 格式。

---

## 11. 覆盖面与鉴别力（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **6 项 ui 测试** | H3：末刻接住最后一跳/最后一次召唤、`delta` 覆盖整行、`after` 覆盖写在下一真实行边界、`hits[].rowIdx` 仍为 `null`（显示口径不变）、诊断不重复、全库 429 卡不变量；N3：`fieldsActive/fieldsFirstRow/fieldsEffective` 与 `seedAxis` 同口径、非首行等于不填、SSR 警告文案与旧值点名 | 「派生伤害该不该并入 `rows[].direct`」属显示口径裁定，测试刻意钉住现状；非首行旧值的*删除/迁移*未实现（旧轴兼容） |
| **baseline 1254 张** | 既有 60 角色不回退；本批 0 重锁 | 台账是 UI 观测面，基准卡不读 `resourceStateLedger` ⇒ 它对 H3 的台账修复**结构性无感**（鉴别力 0），由 ui 测试负责 |
| **指纹 4,253 行 / vs-archive** | 逐行账本 + 每轴累计严格相等；对 post-append 档 0 差 | 同上：台账不在指纹口径内；本批用它证明「数字面未动」 |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启 = 显式关闭 | 本批不改资源写点 ⇒ 对 H3/N3 结构性无感，登记在案 |
| **反向自证** | 5 档改坏全部见红（含 `srcRow`、`attach` 续末刻、诊断去重、首行语义、界面渲染），还原逐字节复绿 | 极端「多行同刻、追加段落在那行被别的行闭合之后」当前 429 卡 0 例，只有旧口径兜底 |

台账口径变化（记录数 +225、25 卡）是**目标行为**而非回归：`core` 哈希 429 卡全同、baseline/指纹/runtime 三层数字面 0 漂移。

---

## 12. 待裁与下一批建议

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 派生伤害是否并入 `rows[].direct` | H3 只补来源追踪（`hits[].rowIdx` 仍 `null`）；改显示口径需单独裁定 + 重锁，建议单批 |
| 2 | 一行多条台账记录（22 行）的聚合口径 | 现状：`before`=首条、`after`=末条、`delta`=逐条之和（逐条记录仍严格 `after−before===delta`，3,649 条 0 处不符）；是否改「单条合并」待裁 |
| 3 | 派生跳自己的生成/消耗是否单独报资源异常 | 判定层只看本行动作记录（为保异常面 0 变化）；若要报，先定「同一动作的派生半场算不算独立异常」 |
| 4 | `lastT` 前提 | 依赖构建旁路 `autoSources` 的 `srcRow`（锚点缺失/重复构建期 fail-closed）与命中账本钩子（只能续「当前开着的行」）；多行同刻/极密场景当前 0 例 |
| 5 | N3「逐行 seed」 | 属机制变更（会改数字）→ 另立批次并成对重锁；`seedAxis` 语义本批未动 |
| 6 | 老式单文件 html 的诊断弹窗 | `AxisFieldsHtml(row)` 仍每行渲染字段块，本批只改标题；入口收紧只做了 ui-v2 行检查器 |
| 7 | 受限档补验 | 本批按派单未跑 `test-engine@sandbox`；发布档前安排独立 `workspace-write` 子会话串行复跑并核受测文件 SHA-256 |
| 8 | 承接 append 报告未完项 | 露西【算法压缩】8 秒窗 65% 衍射、露帕【赛点沸腾】/【追杀】、心「疾霆期间上限增加再补／目标离开范围移除」与「心相心生进入时重置照世相」、尤诺月相 15 秒窗与换算、菲比 C6 缺输出轴卡 —— 均属会动数字的机制面，需单开小批 + 重锁 |
| 9 | 指纹存档 | 本批 0 数字变化，未新建档；下一批若动数字，开工前先按当前树拍 `pre` 档，再建交付档 |
