# B5c · 伤害资源统一模型正式默认开启集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点 HEAD：`8614617c7ac6b48c304b9fe6d999429f5bf75815`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5c`
> 来源分支：`parallel/dmg-res-runtime-b5c`｜来源提交：`0341a7abc19172173ae87ce04c2fb9b6ee9629ff`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5c\_work\dmg-res-runtime-b5c.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | `0341a7ab` → `75f956db76f465229fc6011cddc8713f293614b8`；cherry-pick 一次成功、无冲突 |
| 正式默认 | `RESOURCE_MODEL_RUNTIME_DEFAULT = 1`；未写开关的旧方案/旧轴卡默认接管 |
| 显式关闭 | UI「关闭」→ patch `null` → `teamStore` 落 `resourceModelRuntime: 0` → 引擎走 legacy；0 随方案/工作区 JSON 往返 |
| 构建期关闸 | `RESOURCE_MODEL_RUNTIME=0` 或 `false` 时注入常量 0；未设/空串/其它值注入常量 1 |
| 417 轴等价 | 默认臂 vs 显式关闭臂：**轴 417 / 逐位一致 417 / 差异 0**；两臂 flag 分别为 `compiled=1/effective=1` 与 `compiled=1/effective=0` |
| runtime / UI 专项 | **tests 28 / pass 28 / fail 0 / skipped 0**（runtime 20 + UI 8） |
| ui-v2 全量 | **tests 451 / pass 451 / fail 0 / skipped 0** |
| test-engine | **全部通过 (742 项)**；C743 默认开启/显式关闭/0-1 读数通过；C745 两条 417 轴判据均 0 差异 |
| baseline-run | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| 准入冻结 | `--admission --check` **PASS**；**264 supported / 0 blocked**；SHA-256 `357dbed078c7a023f9206425ac16b692912c1f48f593dc7a6729960289450f06` |
| 七类自证 | **classes 7 / passed 7 / failed 0 / axes 264**；58 条见证轴改坏全部报红，包与结果逐字节还原 |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 0 failedChecks / 29 passedChecks**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅固定 `test-engine@sandbox`，按派单不跑受限档且不计 PASS |
| 构建 | `npm run build` exit 0；Vite 6.4.6；**226 modules transformed** |
| dist | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,685,672 B** |
| dist SHA-256 | **`449b81f5091a3023baa6730bc08818a038f26b10cfb3a5a52aabdf113fb88dca`** |
| SW 版本 | **`449b81f5091a`**（`dist/sw.js` 的 `CACHE_VERSION`，等于 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,685,672 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `0341a7abc19172173ae87ce04c2fb9b6ee9629ff` | `75f956db76f465229fc6011cddc8713f293614b8` | 构建期默认开启、flag 0/1 三态、UI 默认选项与显式关闭落库、`--default-vs-explicit-off`、C743/C745 扩展、准入重冻结、来源报告与 WORKLOG；13 文件 |

- 来源提交父提交正是主库起点 `8614617c`。主库起初无该对象，从指定本地克隆 fetch 后按原哈希 cherry-pick；未改来源克隆、未推送远程。
- cherry-pick 无冲突、无手工解冲突。
- 保护面：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html`、既有基准卡与指纹存档未进入本批 diff；构建产物 `ui-v2/dist/` 被忽略，不提交。
- 集成收尾只提交必要的 `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 与本报告；未使用 `git add -A`。

---

## 3. 默认开启与三层回滚

### 3.1 当前正式默认

`C:\002START\鸣潮伤害模拟器2\ui-v2\build\resourceModelRuntimeSource.js`：

```js
const runtimeEnv = String(process.env.RESOURCE_MODEL_RUNTIME ?? '1').trim().toLowerCase()
const runtimeDefault = runtimeEnv === '0' || runtimeEnv === 'false' ? 0 : 1
```

- 未设置 `RESOURCE_MODEL_RUNTIME` 时正式注入 `RESOURCE_MODEL_RUNTIME_DEFAULT = 1`。
- `_rmFlagValue` 语义不变：输入 `undefined / null / ''` 跟随构建期常量；`0 / false` 关闭；`1 / true` 开启。
- `flag.compiled / runtime / effective` 全部为 0/1 读数；默认臂实测 `result.flag = {compiled:1, runtime:null, effective:1}`，显式关闭臂为 `{compiled:1, runtime:0, effective:0}`，`fingerprint.flag` 同源。

### 3.2 三层回滚/关闸

| 层级 | 操作 | 影响面 | 验收证据 |
|---|---|---|---|
| ① 方案/轴级显式关闭（推荐临时回滚） | UI 选「关闭」，输入保存 `resourceModelRuntime: 0` | 单方案/工作区；引擎走 legacy | `--default-vs-explicit-off` 417 轴 0 差异；UI/store 专项核 0 往返 |
| ② 构建期关闸 | 构建前设 `RESOURCE_MODEL_RUNTIME=0`（或 `false`）再 `npm run build` | 整个产物默认走 legacy；显式写 1 的方案仍可接管 | 来源批反向臂：env=0 时新判据 417 轴必红；旧 flag 关=开判据仍绿 |
| ③ 源码级整批回退 | `git revert 75f956db…` | 回到 B5b 的默认关闭 + 删键语义；测试与冻结件同批撤下 | 单提交包含生产件、测试、冻结件和报告，可整体 revert；回退后新默认判据按设计报红 |

> 默认开启后「删键」等于「跟随默认开启」，所以显式关闭必须保存数值 `0`，不能再用删键表达关闭。

---

## 4. UI 入口、输入与输出

### 4.1 入口

右侧栏「目标与计算口径」面板 → fieldset **「统一资源模型运行时（实验）」**。

- 表单：`C:\002START\鸣潮伤害模拟器2\ui-v2\src\calculation\CalculationSettings.vue`
- 状态：`C:\002START\鸣潮伤害模拟器2\ui-v2\src\calculation\ResourceModelRuntimeStatus.vue`
- 落库：`C:\002START\鸣潮伤害模拟器2\ui-v2\src\team\teamStore.js`

### 4.2 输入项与交互

| 项 | 位置 | 行为 |
|---|---|---|
| 运行期开关 `select[name=resourceModelRuntime]` | fieldset 第一行 | 「关闭」= 0；「开启（实验）」= 1 |
| 默认选项 | 同上 | 输入没有该键时回填 `flag.compiled`；B5c 默认显示「开启（实验）」 |
| 说明文案 | fieldset 说明段 | 动态显示「默认跟随构建期设置（当前：开启）」 |
| 提交按钮 | 面板底部「应用并重算」 | 开启 ⇒ patch `resourceModelRuntime: 1`；关闭 ⇒ patch `null`，store 落成显式 `0`，随后重算 |

输入之后：表单 patch → `teamStore.applyCalculationSettings` → 方案/工作区 JSON → 引擎 `input.resourceModelRuntime` → 同一 fieldset 的状态块刷新。旧方案未动表单时不凭空添键，计算时按构建期默认接管。

### 4.3 输出显示处

同一 fieldset 内的只读状态块（仪表盘也复用）显示：

| 格/行 | 数据源 |
|---|---|
| 状态 | `report.enabled` + `flag.effective`：开启·已接管 / 关闭·未接管 |
| 包 sha | 主角色资源包源 sha 前 12 位，或整场包集合摘要 |
| 资源 | `admission.supported / blocked`，当前 264 / 0 |
| 指纹 | `fingerprint.digest`（FNV-1a 64） |
| 开关 | `runtimeFlagLabel(flag)`：构建期默认开启 / 运行期=1 / 运行期=0 |
| 未准入原因 | `admission.blockedReasons` 前二；当前 blocked=0，不显示 |

UI 只读引擎 `result.resourceModelRuntime`，不另算第二本账；旧结果/缺字段降级为「—」。

---

## 5. 417 轴等价（默认开启 = 显式关闭）

```text
node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 264/264
[res-runtime-default-vs-off] 轴 417 条 ｜ 默认臂（构建期 1）与显式关闭臂（0）逐位一致 417 ｜ 差异 0 ｜ 默认臂 flag compiled=1/effective=1 ｜ 关闭臂 flag compiled=1/effective=0
结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）；默认开启与显式关闭全库逐位一致（默认 1 = 显式 0）
```

- 417 = 421 张输出轴卡 − 4 张预设方案卡。
- 默认臂不带 `resourceModelRuntime`；显式关闭臂带 `resourceModelRuntime: 0`。
- 比较 `total / direct / effect / hits[].dmg / resourceStateLedger` 与除只读读数外的整份结果；逐轴同时核 `result.flag` 和 `fingerprint.flag`。
- C745 每次 `test-engine` 都跑两条全库判据：显式 flag 关=开、默认=显式关闭；本批两条均为 417/0。

---

## 6. 指定检查读数

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | **28 / 28 / 0 / skipped 0** |
| 2 | `cd ui-v2 && npm test` | 0 | **451 / 451 / 0 / skipped 0** |
| 3 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (742 项)**；C743 `status=0 pass=20 fail=0`；C745 417 轴 / 差异 0 / 264/264 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | CHECK PASS；264/264/0；SHA-256 `357dbed0…450f06` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **7/7 类、264 轴**；58 见证轴全红；包与结果逐字节还原 |
| 8 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **417 轴 / 逐位一致 417 / 差异 0** |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| 12 | `git diff --check` | 0 | 无输出 |

过程日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5c-integration\checks\`。

### 6.1 `singleTarget.test.js` 两处比较口径归因

默认开启后，旧方案提交可能把 `axisInputs` 显式补齐，导致只读诊断中的 `unknown.*.provided / known / fingerprint.digest` 合法变化；数字侧 `total / hits[].dmg / resourceStateLedger` 逐位不变。来源批将两处整份 `result` 深比较拆为「除只读诊断外整份结果比较 + `total` 与 `hits[].dmg` 显式相等」，未放宽容差、未删技能、未改 seed。

---

## 7. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b5c-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1246/1246 / exit 0**；闸0 ✓、闸1b ✓、闸2 19/19 |
| test-engine | **742 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**。`test-engine@sandbox` 为固定 SKIP 且 `countsAsPass=false`；按派单不跑独立受限档，不把跳过写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b5c-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。

---

## 8. 构建、dist 与 8787

### 8.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- 构建前 `RESOURCE_MODEL_RUNTIME` 为 unset，走正式默认开启。
- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,685,672 B**。
- SHA-256：**`449b81f5091a3023baa6730bc08818a038f26b10cfb3a5a52aabdf113fb88dca`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`449b81f5091a`**。
- 构建日志与指纹：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5c-integration\build.log`、`build-result.json`。

### 8.2 8787 逐字节核验

8787 既有服务持续托管 `ui-v2/dist` 单文件成品；构建后对两个根地址执行完整 HTTP GET，并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,685,672 | `449b81f5091a3023baa6730bc08818a038f26b10cfb3a5a52aabdf113fb88dca` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,685,672 | `449b81f5091a3023baa6730bc08818a038f26b10cfb3a5a52aabdf113fb88dca` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5c-integration\8787-verification.json`。

> 服务按单文件 SPA 设计，对所有非 `/api/` 路径返回 `index.html`；额外探测 `/sw.js` 也返回 index，这是路由设计，不是 SW 文件。SW 版本以本地 `dist/sw.js` 为准。

---

## 9. 工作树与提交边界

- cherry-pick 后主库 HEAD：`75f956db76f465229fc6011cddc8713f293614b8`。
- 集成收尾 tracked 改动仅：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b5c-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未暂存、未提交既有未跟踪项：
  - `C:\002START\鸣潮伤害模拟器2\_export\`
  - `C:\002START\鸣潮伤害模拟器2\ui-v2.zip`
  - `C:\002START\鸣潮伤害模拟器2\技能草稿\`
  - `C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`
- 未提交 `ui-v2/dist/`；未跑独立受限档；未推送远程。
- 提交前核 `git diff --cached --name-only` 与暂存差异，提交后回核实际文件清单和提交哈希。

---

## 10. 后续 109 条资源与缺陷批 5~7 计划

### 10.1 剩余 109 条资源

来源：`C:\002START\鸣潮伤害模拟器2\_work\resource-mechanics-unified-master-2026-12-11.md` §8.7（本批只读引用，未改）。

| 指标 | 值 | 说明 |
|---|---|---|
| 总条目（去重） | **291** | 六组自报合计，已扣 7 条重复 |
| 完整 / 部分 / **缺失** | **136 / 46 / 109** | 缺失占比 **37.5%** |
| 缺失里「原文有数」 | **约 60 条** | 其余为形态/造物/无读者 |
| 缺口分级 | **P0 约 25 / P1 约 60 / P2 约 24** | 分组报告口径 |
| 已准入资源 | **264 条 / 51 角色包** | 有声明且形状受控，已由默认运行时接管 |

> 264 是「资源声明」投影，109 是「完全未建模条目」；291 按条目去重，两者不是同一集合，不能用 `291 − 264` 解释 109。

| 后续批 | 范围 | 估算 | 起点/重点 | 定向验收 |
|---|---|---:|---|---|
| **B6** | 缺失 P0 + 已声明但接错/接漏收尾 | ~25 | 景燃·命火 `chainMin:2` 回归；心·霆心域唯一残留无 `chainMin`；丽贝卡 C3 链门；菲比祈愿/福音；忌炎破阵值；秧秧玄翎苍翎/绝息/流岚 | 每条成对断言（有门/无门）+ 受影响卡逐张重锁 + `ledger.delta` 点名 |
| **B7** | 缺失 P1，按 `energy/stack/count` 分批 | ~60 | 先接有读者的生成链（线性/阈值被动），无读者形态窗排后 | INV-01/02/03/04 + 未知生成三档读数 + `AxisIn.provided` 区分显式 0 |
| **B8** | 缺失 P2 + 审计误读收口 | ~24 + 67 读数 | 形态窗/内部簿记；§8.8 审计误读去重（g2 12 / g1 9 / g3 15 / g5·g6 待补） | 只改读数不改数字；`doc-code-drift` + 覆盖率单测 |

### 10.2 缺陷批 5~7

依据：`C:\002START\鸣潮伤害模拟器2\_work\defect-hunt-summary-2026-12-10.md`，并结合 B5c 现场核对。

| 缺陷批 | 条目 | 现场核对 | 下一步 |
|---|---|---|---|
| **批 5（派生/台账）** | H2 / H3 / H4 | H2 已修：`鸣潮伤害模拟器.html:13857` 的 `ledger.hits[last].attachedOf = String(ev.skill)` 有来源行；H3 未修：`resourceStateSource.js` 无 `srcRow` fallback；H4 原 `computeHit` 已下线，需按 `rowBreakdown.js` 新链路重核 | 只补 H3，并与台账 `lastT` 不变量（23 行）同批；目标 23→0；H4 做新链路复核 |
| **批 6（段模式/存档）** | T3 / T4 | T4 已修：`SkillSegmentPlanEditor.vue` 的 `planEnabled` 已整组禁用「切人滞留」；T3 部分：导入失败有回滚，但无「清空全部本机帧表覆盖」入口，也未见按 `hits` 数的导入校验 | 补「清空全部」+ 按 `hits` 校验；坏存档导入后 `localStorage` 与导入前逐字节相同，启动不丢覆盖 |
| **批 7（数据治理/展示）** | T2 / N3 / T5 / S2 | T2 未修：官方面板与生成器仍硬编码 `bCdm: 0.0`；N3 未修：`rowOverridesSource.js` 无 `fieldsActive`；T5 未修：`formatDamage` 会把 `-0.4` 显示成 `-0`；S2 未修：`after` 标签仍写「本行后」 | 均为不改结算的治理项，可与 B8 并行；T2 先由 Wu 拍「以 `_appfeng-cache` 为准」还是「摘同步键」，避免重跑生成器清零 9 人 16% 爆伤 |

### 10.3 交接注意

1. `--default-vs-explicit-off` 已成为 C745 常驻判据；后续资源改动若让默认臂与 legacy 分开，会直接报红。
2. 改 `resourceModelRuntimeSource.js` 或 `resource-model-runtime-verify.mjs` 后必须 `--admission --write` 再 `--check`，否则源哈希漂移会红。
3. UI 显式关闭 = 保存 `0`，不是删键；未来若加「恢复默认」按钮，应删键而不是写 1。
4. 新增只读诊断可能触发现有「整份 result 深比较」测试；应拆分诊断与结算比较，不能放宽容差。
