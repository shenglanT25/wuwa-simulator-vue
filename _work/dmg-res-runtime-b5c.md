# B5c · 伤害资源统一模型正式默认开启（保留显式关闭）

> 日期：2026-12-12
> 独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5c`
> 分支：`parallel/dmg-res-runtime-b5c`
> 起点：`8614617c7ac6b48c304b9fe6d999429f5bf75815`（主库 `C:\002START\鸣潮伤害模拟器2` 当前 HEAD）
> 边界：不 build `dist`、不起 8787、不跑独立受限档、不推送；主库只读（未写入任何文件）

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 独立克隆 | `--no-hardlinks` + `--no-checkout` + `git switch -c`；`.git` 为独立隐藏**目录**（`Hidden, Directory`，非文件/链接）；`.git/objects/info/alternates` **不存在**；`git status --porcelain=v1` 起始 0 行 |
| 构建期默认 | `RESOURCE_MODEL_RUNTIME_DEFAULT` **0 → 1**（正式默认开启）；`RESOURCE_MODEL_RUNTIME=0/false` 保留为构建期关闸 |
| UI 默认选项 | 改读引擎读数 `flag.compiled`（不再硬编码）；缺省输入显示「开启（实验）」，显式 0 显示「关闭」 |
| 显式关闭兼容 | UI 提交仍按老契约写 `null`；`teamStore` 把 null 落成**显式 0**（默认开启后删键 = 回到开启）；0 随方案/工作区 JSON 往返，引擎读 0 ⇒ legacy |
| 417 轴等价 | `--default-vs-explicit-off`：**轴 417 / 默认臂 vs 显式关闭逐位一致 417 / 差异 0** |
| 读数（本批） | runtime/UI 专项 **28/28/0**；ui-v2 全量 **451/451/0**；test-engine **742 项全过**（C743 默认开启=true、C745 两条 417 轴 0 差异）；baseline-run **1246/1246**（权威漂移 0 / 未核漂移 0 / exempt 1；闸0 ✓、闸1b ✓、闸2 19/19）；schema **H=0 / W=72**（S3 71 / S4 1）；admission `--check` **PASS**（264/264/0，sha256 `357dbed0…`）；七类自证 **7/7**（axes 264）；lint **0/0/29**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**（`skipLedger=1`：固定 `test-engine@sandbox`，不计 PASS）；`--vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json` 差异 0 |
| 提交 | 显式路径单一提交（12 个 tracked 文件 + 本报告），**未推送** |

---

## 2. 独立克隆与起点核验

```powershell
git clone --no-hardlinks --no-checkout 'C:\002START\鸣潮伤害模拟器2' 'C:\002START\ww-parallel\lane-dmg-res-runtime-b5c'
git -C 'C:\002START\ww-parallel\lane-dmg-res-runtime-b5c' switch --create parallel/dmg-res-runtime-b5c 8614617c7ac6b48c304b9fe6d999429f5bf75815
```

| 核验项 | 结果 |
|---|---|
| clone exit / switch exit | 0 / 0 |
| HEAD / 分支 | `8614617c…` / `parallel/dmg-res-runtime-b5c` |
| `.git` | 独立目录（`Attributes=Hidden, Directory`，`LinkType` 空） |
| `.git/objects/info/alternates` | `Test-Path` = False |
| `git diff --quiet` / `git diff --cached --quiet` | exit 0 / exit 0 |

全新克隆不带 `node_modules`、`_backup/`（Git 忽略）。按 B5b-2 同一份前置补齐，**只产生 Git 忽略的依赖与历史测试基线**：

| 前置 | 命令 / 来源 | 结果 |
|---|---|---|
| ui-v2 依赖 | `cd ui-v2; npm ci` | exit 0（`node_modules/acorn` 在位） |
| domtest 依赖 | `cd _vendor/domtest; npm ci` | exit 0（added 28 / audited 29） |
| 历史测试基线 | 从主库原样复制 `_backup\v350-tq.html` | 478,675 B，SHA-256 `8c2c7a58…023ce`（与 B5b-2 记录逐字相同） |

---

## 3. 默认切换：改了什么

### 3.1 构建期常量与关闸

`ui-v2/build/resourceModelRuntimeSource.js`：

```js
// B5c：构建期默认**开启**。RESOURCE_MODEL_RUNTIME=0 / false 是唯一的构建期关闸（回滚、与旧路径对拍都用它）；
// 未设、空串或其它值 ⇒ 1（默认接管）。
const runtimeEnv = String(process.env.RESOURCE_MODEL_RUNTIME ?? '1').trim().toLowerCase()
const runtimeDefault = runtimeEnv === '0' || runtimeEnv === 'false' ? 0 : 1
```

- 注入到引擎的常量仍是 `var RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault};`（浏览器不读 `process.env`，注入体内无 node 依赖，C743 静态守）。
- 开关语义（`_rmFlagValue`）**未改**：输入 `undefined / null / ''` ⇒ 跟随构建期常量；`0`/`false` ⇒ 关闭；`1`/`true` ⇒ 开启。默认值只由构建期常量决定。

### 3.2 flag 三态改 0/1 明确读数（派单 ⑥）

| 字段 | 位置 | 值 |
|---|---|---|
| `flag.compiled` | `result.resourceModelRuntime.flag`、`…fingerprint.flag` | 构建期常量 0/1（B5c = **1**） |
| `flag.runtime` | 同上 | 输入里的显式值（`null` = 没写；`1`/`0` = 用户显式） |
| `flag.effective` | 同上 | 本场是否接管：**1 / 0**（B5c 前是布尔） |

三处同步改：`_rmOpen` 的初值（`effective: 0`）、接管时（`base.flag.effective = 1`）、`_rmReport` 的「loader 未创建」兜底（`compiled: RESOURCE_MODEL_RUNTIME_DEFAULT, effective: 0`）。UI 映射 `runtimeStatusOf` 同时认旧布尔 `true`，旧结果不炸。

读法（派单要求「result/fingerprint 明确 effective=1/compiled=1」）：

```text
默认臂（输入不带开关）：result.flag = { compiled: 1, runtime: null, effective: 1 }
                        result.fingerprint.flag = { compiled: 1, runtime: null, effective: 1 }
显式关闭臂（输入 0）：  result.flag = { compiled: 1, runtime: 0, effective: 0 }
```

`--default-vs-explicit-off` 在**每条轴**上都核这两组读数（不是只核一条样板）。

### 3.3 准入冻结件重算（只换了源哈希与锚点行号）

`ui-v2/build/resourceModelRuntimeSource.js` 与 `_scripts/resource-model-runtime-verify.mjs` 变了 ⇒ `_scripts/resource-model-admission.json` 的 `source.*` 必然漂移。按脚本自带流程重算（`--admission --write` → `--check` PASS）：

| 项 | 旧 | 新 |
|---|---|---|
| `sha256` | `6152f8f6…` | `357dbed0…` |
| `summary` | total 264 / supported 264 / blocked 0 | **同左**（策略仍 264/264/0） |
| `resources[]`（逐资源六维矩阵） | — | **逐条未变**（diff 只在 `source.runtime`／`source.generator`／`source.anchors` 与锚点键名 `defaultClosed → defaultOn`，共 13 行替换） |

锚点 `defaultOn` 指向 `var RESOURCE_MODEL_RUNTIME_DEFAULT =`（行号随注释增行 +8）。冻结策略仍是「264 supported / 0 blocked」，没有任何「为了绿灯放宽」。

---

## 4. UI：入口 / 输入 / 输出

入口：**「目标与计算口径」面板 → fieldset「统一资源模型运行时（实验）」**
（`ui-v2/src/calculation/CalculationSettings.vue`，轴行下方的口径面板，默认折叠为页面上的 `<details>`）

### 4.1 输入项与位置

| 项 | 位置 | 说明 |
|---|---|---|
| 运行期开关 `select[name=resourceModelRuntime]` | fieldset 内第一行「运行期开关」 | 两项：`关闭` = `0`、`开启（实验）` = `1` |
| 默认选项 | 同上（渲染时选定） | **跟随构建期常量**：输入没有这个键（旧方案 / 旧轴卡）⇒ 回填 `flag.compiled` 那一项（B5c = 开启）；输入写了 1/0 ⇒ 回填用户显式值 |
| 提示文案 | fieldset 说明段 | 动态显示「默认跟随构建期设置（当前：开启）」，不再写死 |
| 提交按钮 | 面板底部「应用并重算」 | 提交 `patch.resourceModelRuntime`：开启 ⇒ `1`；关闭 ⇒ `null` |

### 4.2 输入之后发生什么（交互 → 落库 → 引擎）

| 用户动作 | `patch`（组件 → store） | `input.resourceModelRuntime`（落库） | 引擎读数 | 状态块显示 |
|---|---|---|---|---|
| 不动表单（旧方案按「应用并重算」） | `1`（select 的当前显示值） | `1`（显式开启；与默认等价） | `{compiled:1, runtime:1, effective:1}` | 开启 · 已接管；开关：运行期=1 |
| 选「开启（实验）」 | `1` | `1` | 同上 | 同上 |
| 选「关闭」 | `null` | **`0`**（`teamStore` 落成显式关闭） | `{compiled:1, runtime:0, effective:0}` | 关闭 · 未接管；开关：运行期=0 |
| 输入里本来没有开关（旧轴卡/旧方案，未动表单） | — | 不加键（逐位不变） | `{compiled:1, runtime:null, effective:1}` | 开启 · 已接管；开关：构建期默认开启 |

### 4.3 输出显示处

`ui-v2/src/calculation/ResourceModelRuntimeStatus.vue`（同一个 fieldset 内，标题 `title=false`；也用于仪表盘只读状态块）——四格 + 两行说明：

| 格 | 数据源 | 示例（默认臂） |
|---|---|---|
| 状态 | `report.enabled` + `flag.effective` | `开启 · 已接管` |
| 包 sha | 主角色某包的源 sha 前 12 位，或整场包集合摘要 | `9b9b02fc5ce4`（源包） |
| 资源 | `admission.supported / blocked` | `264 / 0` |
| 指纹 | `fingerprint.digest`（FNV-1a 64） | 16 位十六进制 |
| 开关 | `runtimeFlagLabel(flag)` | `构建期默认开启` / `运行期=1` / `运行期=0` |
| 未准入原因 | `admission.blockedReasons` 前二 | 生产件 blocked=0 ⇒ 不显示 |

---

## 5. 显式关闭兼容（回滚路径）

三层，逐层可单独用：

| 层级 | 怎么关 | 生效范围 | 证据 |
|---|---|---|---|
| ① 方案/轴级（推荐） | UI 选「关闭」⇒ 输入 `resourceModelRuntime: 0`（引擎读 0 = legacy） | 单个方案/工作区 | ui-v2 专项：`teamStore` 测试、`⑭` 方案往返；`--default-vs-explicit-off` 417 轴 0 差异 |
| ② 构建期关闸 | `RESOURCE_MODEL_RUNTIME=0 node …` / 构建前设环境变量 | 整个构建产物（注入常量 = 0，注入代码全程 no-op） | 反向臂：`env=0` 时 `--default-vs-explicit-off` 必红（见 §6.2） |
| ③ 显式开启 | 输入 `resourceModelRuntime: 1` | 单方案强制接管 | `②`/`⑫`/`⑭` 断言 |

关键兼容点（B5c 必须改的一处语义）：

- 旧实现「关闭 ⇒ 删键」。默认开启后**删键 = 跟随默认 = 开启**，用户会关不掉；因此 `teamStore.applyCalculationSettings` 改为把显式关闭落成 `0`（`ui-v2/src/team/teamStore.js`）。UI → store 的契约（patch 写 `null`）**保持不变**。
- `0` 是普通 JSON 值，`planFile.readPlan/encodePlan` 与 `importAxisCard` 都原样保留（`normalizeResourceStateOverrides` 是 `{...input}` 浅拷贝，不丢键）；`⑭` 测了「显式关闭导出 → 导入 → 仍关闭 → 数值等于旧路径」。
- 旧方案（输入里没有这个键）**逐位不变**：不加键、不写 0，只是计算时按构建期默认接管；`⑭①` 三条存量轴卡（含千咲⑥）默认臂与显式关闭臂都复现卡上锁定的 `cum`，逐击一致。

---

## 6. 417 轴等价（默认 = 显式关闭）

### 6.1 新增 `--default-vs-explicit-off`（`_scripts/resource-model-runtime-verify.mjs`）

- 默认臂：`simulateAxis(inputOfRotation(rot))`（**不带** `resourceModelRuntime`）⇒ 跟随构建期常量 1。
- 显式关闭臂：`simulateAxis({ ...input, resourceModelRuntime: 0 })` ⇒ legacy。
- 逐轴对拍：`total / direct / effect / hits[].dmg / resourceStateLedger /` 除只读读数外的整份结果（与既有 `compareRotation` 共用同一个 `resultProblems`，不另建第二本账）。
- 逐轴再核两臂读数与 `fingerprint.flag`：默认臂 `compiled=1/effective=1/runtime=null`，关闭臂 `compiled=1/effective=0/runtime=0`（任何一条不符即红）。
- 用法：`node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off [--json] [--chars=…] [--limit=…]`；与 `--admission` 互斥（用法错误 exit 2）。
- `--json` 的 `summary.defaultVsExplicitOff` 里给 `rotations / diffs / flagged / defaultArm / explicitOffArm`（两臂读数取**实测**，不是常量）。

### 6.2 全库读数与反向臂

| 跑法 | 末行 | exit |
|---|---|---|
| 全库 | `[res-runtime-default-vs-off] 轴 417 条 ｜ 默认臂（构建期 1）与显式关闭臂（0）逐位一致 417 ｜ 差异 0 ｜ 默认臂 flag compiled=1/effective=1 ｜ 关闭臂 flag compiled=1/effective=0` | 0 |
| 反向臂 ①（`RESOURCE_MODEL_RUNTIME=0`，全库） | `轴 417 ｜ 一致 0 ｜ 差异 417`，逐轴 `默认臂未接管（enabled=false）；flag.compiled=0 ≠ 1；fingerprint.flag 0/0 ≠ 1/1` | **1** |
| 反向臂 ②（`RESOURCE_MODEL_RUNTIME=0`，`--chars=长离,千咲` 12 轴） | `轴 12 ｜ 一致 0 ｜ 差异 12` | **1** |
| 同一 `env=0` 下的旧判据（flag 关 = 开） | `轴 12 ｜ 与 legacy 逐位一致 12 ｜ 差异 0` | 0 |

结论：新判据**有鉴别力**（把默认值改回 0 立刻全库红），而**旧判据在 `env=0` 下仍然绿** —— 这正是「默认开启」这件事以前没人守的缺口，现在由 C745 常驻守。同时证明构建期关闸能让老路径逐位复现。

### 6.3 两条老判据保留

| 判据 | 保留方式 |
|---|---|
| flag 关 = flag 开（显式 0 vs 显式 1） | `compareRotation` 未改，`--verify` 与七类自证继续跑 |
| 七类自证（改坏必红 / 逐字节还原） | `_scripts/resource-model-runtime-selftest.mjs` 未改，本批 `classes=7 passed=7 failed=0 axes=264` |

---

## 7. 测试与九闸读数

### 7.1 逐命令真实读数

| # | 命令 | exit | 真实读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | runtime 20/20 + UI 8/8 = **28 通过 / 0 失败 / 0 跳过** |
| 2 | `cd ui-v2 && npm test` | 0 | `tests 451 / pass 451 / fail 0` |
| 3 | `node _scripts/test-engine.mjs` | 0 | `全部通过 (742 项)`；C743 `默认开启=true 显式关闭回legacy+0/1读数=true`；C745 `轴 417 ｜ 差异 0 ｜ 264/264 ｜ 默认臂 vs 显式关闭：轴 417 差异 0（compiled=1/effective=1 vs 1/0）` |
| 4 | `node _scripts/baseline-run.mjs` | 0 | `汇总：1246/1246 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1`；`【闸0】✓ 60 角色卡 / 421 轴卡（输出轴 417 / 预设 4）`；`【闸1b】✓ 三处逐字相等`；`【闸2】19/19` |
| 5 | `node _scripts/schema-check.mjs` | 0 | `S0..S5 H 0`；`W：S3 71 / S4 1` ⇒ **H=0 / W=72** |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS … resources=264 supported=264 blocked=0 sha256=357dbed078c7a023f9206425ac16b692912c1f48f593dc7a6729960289450f06` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=264`；`结论：✓ 七类定向轴全绿；七项改坏必红；包与结果均逐字节还原` |
| 8 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | `轴 417 ｜ 逐位一致 417 ｜ 差异 0`（默认臂 compiled=1/effective=1） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | `errors 0 / warnings 0 / failedChecks 0 / passedChecks 29` |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | `filesScanned 350 / violations 0` |
| 12 | `node _vendor/domtest/run-all.mjs` | 0 | `跑了 9 ／ 9 支，失败 0 支` |
| 13 | `node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b5c --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json` | 0 | `9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 109.7s`（同一份内容复跑三次：108.8s / 108.8s / 109.7s，九闸逐项相同） |

### 7.2 九闸明细

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**（显式 `_scripts\fingerprint\archive\fp-archive-agent-text-final.json`） |
| baseline-run | **1246/1246 / exit 0**；闸0 ✓、闸1b ✓、闸2 19/19 |
| test-engine | **742 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

`metrics.json`：`M1={passed:9,total:9,failed:0,skipped:0,warnings:0,passRate:1}`、`M2={verified:0,pending:0,exempt:1}`、`M3=19`、`M4=742`；`skipLedger` 仅固定 `test-engine@sandbox`（`countsAsPass=false`）。

> 量纲按 113 §10：**测试项 742** 取 `test-engine` 末行「全部通过 (742 项)」；**基准卡 1246** 取 `baseline-run`「汇总：1246/1246」；**指纹行 4233** 取 `fingerprint` 门「合计：命中 4233 行」；**准入资源 264** 取 `--admission` 的 `resources=264 supported=264`；**全库轴 417** 取 `--default-vs-explicit-off` 的「轴 417 条」（= 421 张输出轴卡 − 4 张预设方案卡）。

### 7.3 本批新增/改写的断言（含「改坏必红」）

| 断言 | 正臂 | 反臂 |
|---|---|---|
| `①` 默认开启 + 显式关闭双臂 | 默认臂 `enabled/effective/compiled` 全对，数字与显式关闭逐位相同 | 显式关闭臂 `steps=0`、`flag={1,0,0}`；`env=0` 时 `--default-vs-explicit-off` 全库红 |
| `⑫` 可审计三态读数 | `result.flag` 与 `fingerprint.flag` 同源 1/1/1 与 1/0/0 | 旧期望（布尔/compiled=0）已被替换，改回即红 |
| `⑭` 旧轴/方案往返 | 旧卡无键 ⇒ 默认臂与显式臂都复现 `cum`；显式 0 原样往返 | 若 `teamStore` 改回「删键」，`input` 的 `0` 会消失 ⇒ 断言红 |
| UI 默认选项 | 缺省输入回填 `1`（读 `flag.compiled`） | **构造** `flag.compiled=0` 的读数 ⇒ 表单必须回填 `0`、文案变「当前：关闭」（证明不是写死） |
| UI 提交链 | `1 ⇒ patch 1`；`0 ⇒ patch null ⇒ store 落 0 ⇒ 引擎未接管` | 只核 patch 不核落库会漏掉「删键 = 开启」这一类回归，故两层都断言 |
| C743 结构判据 | `DEFAULT = 1`、`_rmFlagValue` 缺省回落、`effective: 0 → 1` 三处 | 改回 `= 0` 或删 `flag.effective = 1` ⇒ C743 红 |
| C745 全库实测 | 同一子进程跑「flag 关 = 开」+「默认 = 显式关闭」，两条都必须 417/0 | 任一差异或 `defaultVsExplicitOff` 缺失 ⇒ C745 红 |

---

## 8. 改动清单（12 个 tracked 文件）

| 文件 | 改动 | 为什么 |
|---|---|---|
| `ui-v2/build/resourceModelRuntimeSource.js` | 构建期默认 1 + env 关闸；`flag.effective` 0/1；`_rmReport` 兜底；顶部口径注释 | 派单 ①⑥ |
| `ui-v2/src/calculation/CalculationSettings.vue` | 默认选项读 `flag.compiled`；说明文案带当前默认；提交注释 | 派单 ②「UI 默认选项跟随 compiled default」 |
| `ui-v2/src/calculation/resourceModelRuntimeStatus.js` | `effective` 认 0/1（兼容旧布尔）；开关文字改「构建期默认开启/关闭」；模型加 `compiled` | 默认开启后不能再把「没写开关」显示成「关闭」 |
| `ui-v2/src/team/teamStore.js` | 显式关闭落 `0`（不再删键） | 派单 ②「显式关闭仍写 null 并回 legacy」的落库侧 |
| `_scripts/resource-model-runtime-verify.mjs` | 新增 `--default-vs-explicit-off`（含两臂读数与 JSON 段）；抽出 `resultProblems`；锚点键 `defaultClosed → defaultOn`；用法互斥 | 派单 ④ |
| `_scripts/resource-model-admission.json` | 重冻结（源哈希/锚点行号变化，策略与 264 条矩阵不变） | `--check` 必须能对上现算矩阵 |
| `_scripts/test-engine.mjs` | C743 默认开启 + 显式关闭回 legacy + 0/1 读数；C745 加跑 `--default-vs-explicit-off` 并双条断言 | 派单 ③④：让九闸真吃得到 |
| `ui-v2/tests/resourceModelRuntime.test.js` | `①` 改双臂；`②`、`⑬b`、`⑬` 的 legacy 参照改显式 0；`⑫` 三态 1/0 读数；`⑭` 默认跟随 + 显式 0 往返 | 派单 ③「所有默认关闭断言改默认开启 + 显式关闭双臂」 |
| `ui-v2/tests/resourceModelRuntimeUi.test.js` | 拆「默认臂 / 显式关闭臂」两条；`teamStore` 落 0；表单默认选项跟随 `compiled`（含构造 0 的反向臂）；SSR 文案 | 同上 + 派单 ② |
| `ui-v2/tests/singleTarget.test.js` | 两处「整份结果逐位相同」改为「结算逐位相同 + 总伤/逐击显式相等」；诊断块不比 | 归因见 §9（不是放宽，是**把诊断与结算分开**并补更强的数字断言） |
| `_memory/WORKLOG.md` | 认领行 + 本批摘要；按页内章程删掉最早 3 条已完成摘要与 2 条最早认领行（限额 30,720 B） | 开工登记（AGENTS §1） |
| `_memory/MEMORY.md` | 工具入口表加「统一资源模型运行时」一行：`--admission --check`、`--default-vs-explicit-off`、**默认开启 + 两条回 legacy 的路** | 跨批次稳定事实；避免后续会话按旧「默认关闭」办事 |

---

## 9. 一处必须说明的测试改动（归因）

`ui-v2/tests/singleTarget.test.js` 原断言「提交旧方案的默认目标不得改变结算」与「恢复默认后结果等于初始结果」用的是**整份 `result` 深比较**。默认开启后 `result.resourceModelRuntime` 里有两处**合法**变化：

- `unknown.*.provided`：B3 口径「显式 0 与未提供必须可区分」。表单提交会把 `axisInputs` 显式补齐（`{harmCost:3,targetTier:0}` 或全字段），于是 `provided` 由 `false` 变 `true`、`known` 由 `false` 变 `true`、`fingerprint.digest` 随之变 —— 这是**读数在如实记录用户填过**，不是结算漂移。
- 数字侧逐位不变（`total`、`hits[].dmg`、`resourceStateLedger` 全部相同）。

处置：比较「除只读诊断外的整份结果」+ 额外显式断言 `total` 与 `hits[].dmg` 逐位相等（比原来更严，原来靠整份深比较顺带覆盖）。**没有**放宽任何数值容差，也**没有**删技能/改 seed。

---

## 10. 回滚方式

| 场景 | 动作 | 影响面 |
|---|---|---|
| 想回到 B5b 的行为（默认关闭） | `ui-v2/build/resourceModelRuntimeSource.js` 顶部把 `runtimeEnv` 的缺省从 `'1'` 改回 `'0'`（或构建时 `RESOURCE_MODEL_RUNTIME=0`） | 注入常量变 0；所有没写开关的输入走 legacy；写死 `1` 的方案仍接管 |
| 只想回滚某一层 | `git revert` 本批提交（单一提交，含测试与冻结件） | 回到「默认关闭 + 删键」状态；`--default-vs-explicit-off` 会红（默认不再接管），须同批撤 C745 的新断言 |
| 用户侧临时关掉 | UI「关闭」⇒ 输入 `0` | 单方案，随方案保存/往返 |
| 只回滚冻结件 | `node _scripts/resource-model-runtime-verify.mjs --admission --write` | 重算矩阵（策略仍 264/0） |

回滚后建议复跑：`node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off`（此时应红，证明默认真的没接管）、`node --test ui-v2/tests/resourceModelRuntime*.test.js`、`node _scripts/test-engine.mjs`、`node _scripts/verify-all.mjs --final`。

---

## 11. B5 之后：剩余 109 条资源 与 缺陷批 5~7 建议

### 11.1 剩余 109 条（总账口径：`缺失 = 完全未建模`）

来源：主库 `C:\002START\鸣潮伤害模拟器2\_work\resource-mechanics-unified-master-2026-12-11.md` §8.7（本批只读引用，未改）：

| 指标 | 值 | 说明 |
|---|---|---|
| 总条目（去重） | **291** | 六组自报合计，已扣 7 条重复 |
| 完整 / 部分 / **缺失** | **136 / 46 / 109** | 缺失占比 **37.5%** |
| 缺失里「原文有数」 | **约 60 条** | 其余为形态/造物/无读者 |
| 缺口分级 | **P0 约 25 / P1 约 60 / P2 约 24** | 分组报告口径 |
| 已准入（本批实测） | **264 条**资源 / 51 角色包 | 有声明且形状受控 ⇒ 已被默认接管 |

> 口径对齐：264 = **已建模且准入**的资源条数；109 = **完全没建模**的条目。两者不是同一集合的减法（291 是按「条目」去重统计，264 是按「资源声明」投影），所以 291 − 264 ≠ 109，报告不复用这个减法。

### 11.2 建议：资源侧批 6 / 7 / 8（承接 B5，三条并行前提成立后串行）

| 批 | 范围 | 条数（估） | 起点（总账点名） | 定向验收 |
|---|---|---|---|---|
| **B6**（缺失里的 P0） | 「已声明但接错/接漏」的收尾 + 缺失里 P0 | ~25 | 景燃·命火 `chainMin:2`（已修，需回归钉住）｜心·霆心域**唯一残留**无 `chainMin`｜丽贝卡 C3 链门｜菲比 祈愿/福音｜忌炎 破阵值｜秧秧·玄翎 苍翎/绝息/流岚 | 每条 1 条成对断言（有门/无门）+ 受影响卡逐张重锁 + `ledger.delta` 点名 |
| **B7**（缺失里的 P1，按 kind 分批） | `energy / stack / count` 三类的未建模生成链 | ~60（其中约 40 条原文有数） | 六组清单里「原文有数未建模」条目；先接**有读者**的（线性/阈值被动），无读者形态窗排后 | INV-01/02/03/04 + 未知生成三档读数（`known/partial`）+ `AxisIn.provided` 区分显式 0 |
| **B8**（缺失里的 P2 + 审计误读收口） | 形态窗 / 内部簿记 / 审计 67 处口径差 | ~24 + 67 读数 | §8.8 审计误读去重表（g2 12 / g1 9 / g3 15 / g5·g6 待补） | 只改读数不改数字；`doc-code-drift` + 覆盖率单测 |

### 11.3 建议：缺陷批 5~7（按 `_work\defect-hunt-summary-2026-12-10.md` 原编号，附本批现场核对）

| 批 | 条目 | 现场核对（本克隆 HEAD + 本批改动） | 建议 |
|---|---|---|---|
| **批 5（派生/台账）** | H2 / H3 / H4 | **H2 已修**：`鸣潮伤害模拟器.html:13857` `ledger.hits[last].attachedOf = String(ev.skill)`（丽贝卡类派生段有来源行）。**H3 未修**：`ui-v2/build/resourceStateSource.js` 里没有 `srcRow` fallback（台账来源行仍会提前闭合）。**H4 失效**：`computeHit` 已从 html 下线（v197），`oneHit` 现在只读于 `ui-v2/src/rotation/rowBreakdown.js`，需按新链路重核一次 | 本批只剩 H3 一条真缺口 + H4 重核；建议 H3 与「台账 `lastT` 不变量（23 行）」同批做，验收用全库不变量 23→0 |
| **批 6（段模式/存档）** | T3 / T4 | **T4 已修**：`SkillSegmentPlanEditor.vue` 多处 `planEnabled` 把「切人滞留」整组禁用。**T3 部分**：`App.vue` 的 `importSegmentOverrides` 有失败回滚（`syncSegmentOverrides()` 失败即报错），但**没有**「清空全部本机帧表覆盖」入口（全仓 grep 无「清空全部」），也未见按 `hits` 数的导入校验 | 补「清空全部」+ 导入按 `hits` 校验；验收：坏存档导入后 `localStorage` 与导入前逐字节相同、启动不丢覆盖 |
| **批 7（数据治理/展示）** | T2 / N3 / T5 / S2 文案 | **T2 未修**：`data/角色-官方面板.js` 仍全表 `bCdm: 0.0`；`_scripts/gen_official_panel.py:48` 仍硬编码 `"bCdm": 0.0`（重跑生成器会清零 9 人 16% 爆伤）。**N3 未修**：`rowOverridesSource.js` 无 `fieldsActive`（轴行字段仍每行渲染、仍写「本行起始值」）。**T5 未修**：`formatDamage` 就是 `Intl.NumberFormat('zh-CN',{maximumFractionDigits:0}).format`，实测 `-0.4 → "-0"`、`-0.6 → "-1"`。**S2 未修**：`after` 覆盖标签仍写「本行后」 | 批 7 全是「不改结算」的治理项，适合与 B8 并行（不同文件）；T2 必须先由 Wu 拍「以 `_appfeng-cache` 为准」还是「摘同步键」，否则重跑生成器会把 9 人 16% 爆伤清零 |

### 11.4 与本批的交接注意

1. **`--default-vs-explicit-off` 已成为常驻判据**（C745 每次 `test-engine` 都跑）：以后任何资源模型改动只要让默认臂与 legacy 分开，这条会红 —— 不要再靠「跑绿了」判断等价。
2. **准入冻结件含源哈希**：改 `resourceModelRuntimeSource.js` 或 `resource-model-runtime-verify.mjs` 后必须 `--admission --write` 再 `--check`，否则 `admission --check` 会因源哈希漂移报红（本批已按此流程重冻结）。
3. **UI 落库语义变了**：显式关闭 = `0`（不是删键）。后续若有人加「恢复默认开关」按钮，请写「删键」而不是写 1。
4. **只读诊断不进结算比较**：新增任何 `result.resourceModelRuntime.*` 读数都可能让「整份 result 深比较」的旧测试变红（本批只命中 `singleTarget.test.js` 两处），改法是拆开比，不是放宽容差。

---

## 12. 证据路径与边界

- 九闸明细：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5c\_work\verify\dmg-res-runtime-b5c\*.log`（含 `summary.json`、`metrics.json`）
- 逐命令过程日志：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5c\.jxai\tmp\b5c\`（ui-v2 三次全量、test-engine、baseline、lint/drift/paths JSON、verify-all 两次）
- 未做（按派单）：未 build `dist`、未起/更 8787、未跑独立受限档（`test-engine@sandbox` 固定 SKIP，`countsAsPass=false`）、未推送；主库 `C:\002START\鸣潮伤害模拟器2` 未写入。
- 提交边界：显式路径 `git add`（`_work/` 报告用 `-f`），单一提交，不带 `ui-v2/node_modules`、`_backup/`、`.jxai/`。