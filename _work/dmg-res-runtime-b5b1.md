# B5b-1 · 伤害资源统一模型：冻结准入矩阵 + 常驻反向自证

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1`
> 分支：`parallel/dmg-res-runtime-b5b1`｜起点：`516660b07bfc08ae42c2441c51dd7d603b0f9ebd`
> 克隆方式：`git clone --no-hardlinks`；`.git` 与 `.git/objects/info/alternates` 独立核验，**无 alternates**
> 边界：不跑九闸、不 build、不跑 8787、不推送；`RESOURCE_MODEL_RUNTIME` 构建期默认值仍为 **0**

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 冻结准入矩阵 | **264 supported / 0 blocked**；六维 blocked 全 0 |
| 矩阵文件 | `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_scripts\resource-model-admission.json` |
| 矩阵字节 / SHA-256 | **212,069 B** / **`6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032`** |
| `--admission --write` | **UNCHANGED**；复跑不产生漂移 |
| `--admission --check` | **PASS**；逐项 canonical 对拍无差异 |
| 漂移反向自证 | 把冻结件 `policy.supported` 改成 265 ⇒ **exit 1**，报 `policy.supported: actual=265 expected=264`；还原后复绿 |
| 七类常驻自证 | **classes 7 / passed 7 / failed 0 / axes 264**；58 条见证轴改坏全部报红，包与结果均逐字节还原 |
| 全库双跑 | **417 轴 / 逐位一致 417 / 差异 0 / supported 264/264** |
| runtime / UI 专项 | **tests 27 / pass 27 / fail 0**（runtime 20 + UI 7） |
| ui-v2 全量 | **tests 450 / pass 450 / fail 0 / skipped 0** |
| test-engine | **全部通过 (742 项)**；C743 `pass=20 fail=0`；C745 417 轴 / 差异 0 / 准入 264/264 |
| baseline-run | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 29 checks**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **588,917 B**，SHA-256 `9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455` |
| 默认开关 | `runtimeDefault = Number(process.env.RESOURCE_MODEL_RUNTIME ?? 0) === 1 ? 1 : 0`；注入常量仍为 0 |
| 提交 / 推送 | 本轮仅做显式路径提交；**未推送**（提交哈希见最终回执） |

---

## 2. 冻结矩阵字段

矩阵由生产桥现算准入读数生成，不手工维护第二份权威。序列化复用 `canonicalJson`：对象键递归排序、数组保持生产序、无时间戳。

| 字段 | 内容与用途 |
|---|---|
| `format` | 固定 `ww-resource-model-admission/1` |
| `generatedBy` | 固定记录生成入口 `_scripts/resource-model-runtime-verify.mjs --admission --write` |
| `policy` | 冻结策略 `{ total: 264, supported: 264, blocked: 0 }`；不满足时 `--write` 拒绝落盘、`--check` 判红 |
| `source.packages/runtime/adapter/schema/data/engine/generator` | 七个受测源文件的 `file`、`bytes`、`sha256`；任一相关源码/数据/引擎/生成器漂移都会进入对拍 |
| `source.anchors` | 13 个精确源码锚点：默认开关、amount inputs、开窗形状、零写证据、refresh role、规则序、准入与汇总、adapter 三口、schema 两口；每项含文件、行号、 needle |
| `summary` | `total/supported/blocked/blockedReasons` 与七项维度计数（六维 + `admission`） |
| `resources[]` | 264 条资源，每条含 `rid/chr/key/kind/status/dimensions/reasons/packageSha256` |
| `resources[].sourceAnchors` | `resource` 定位、`legacyRules` 旧规则下标、`sources/consumers/stateWrites` 条目 id；与整包 sha 一起形成可追溯锚点 |

六维读数：

```text
kind      supported 264  blocked 0  na   0
write     supported 258  blocked 0  na   6
reader    supported  35  blocked 0  na 229
unknown   supported  11  blocked 0  na 253
target    supported   3  blocked 0  na 261
window    supported  52  blocked 0  na 212
admission supported   0  blocked 0  na 264
```

关键源码锚点（冻结件内为完整清单）：

| 锚点 | 文件:行 |
|---|---|
| 默认关闭 | `ui-v2/build/resourceModelRuntimeSource.js:83` |
| amount inputs | `ui-v2/build/resourceModelRuntimeSource.js:207` |
| 开窗形状 | `ui-v2/build/resourceModelRuntimeSource.js:270` |
| 逐资源准入 | `ui-v2/build/resourceModelRuntimeSource.js:800` |
| 准入汇总 | `ui-v2/build/resourceModelRuntimeSource.js:920` |
| 零写证据 | `ui-v2/build/resourceModelRuntimeSource.js:972` |
| 同规则次序 | `ui-v2/build/resourceModelRuntimeSource.js:1112` |
| adapter amount | `_scripts/resource-model-adapter.mjs:691` |
| adapter kind | `_scripts/resource-model-adapter.mjs:610` |
| adapter stateWrite | `_scripts/resource-model-adapter.mjs:1172` |
| schema amount inputs | `_scripts/resource-model-schema.mjs:930` |
| schema flag clear | `_scripts/resource-model-schema.mjs:1437` |

---

## 3. `--write/--check` 判据

1. `--write`、`--check` 只能与 `--admission` 同用，且二者互斥；否则 exit 2。
2. 冻结模式禁止 `--chars/--limit`，必须覆盖全库；否则 exit 2。
3. 现算矩阵必须满足 `total=264 / supported=264 / blocked=0`；`--write` 在不满足时**不写文件**并 exit 1。
4. `--check` 要求冻结件存在且为合法 JSON；缺失或非法即 exit 1。
5. 冻结件与现算矩阵按 canonical 正文逐字节比较；不一致时输出最多 40 条 `path / actual / expected` 并 exit 1。
6. 源文件哈希、源码行锚点、逐资源维度、原因、包 sha、源码条目锚点全部参与对拍，不是只比汇总数字。
7. 普通全库双跑也新增硬判据：除逐轴差异 0 外，`admission.blocked` 必须为 0，否则 exit 1。

漂移实测：

```text
$ node _scripts/resource-model-runtime-verify.mjs --admission --check
[admission] CHECK FAIL ...（漂移 1 处）
  ✗ policy.supported: actual=265 expected=264
exit=1
```

还原后：

```text
[admission] CHECK PASS ... resources=264 supported=264 blocked=0 sha256=6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032
exit=0
```

---

## 4. 七类常驻反向自证

脚本：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_scripts\resource-model-runtime-selftest.mjs`。

每类执行三臂：

1. **正臂**：按 B5a 原 `--chars` 子集跑生产内联包，要求 flag off/on 逐位一致、准入 264/264。
2. **反臂**：只给目标角色生产包，摘掉该项 B5a 修复；同角色见证轴必须出现数字差异或 admission blocked。
3. **还原臂**：从 canonical 原文逐字节重建包，核包字节相同，再逐字节复跑见证轴结果；最后七类子集在还原包上完整复绿。

| 类 | `--chars` 子集 | 轴数 | 见证轴 | 改坏必红 | blocked / 数字差 | 摘除项 |
|---|---|---:|---:|---:|---:|---|
| A amount 外参 | 千咲、嘉贝莉娜、椿、相里要、秧秧·玄翎、穗穗、莫宁、达妮娅 | 82 | 8 | 8 | 8 / 0 | 删除 `vpor#src2.amount.inputs` |
| B icd 同步 | 心、景燃、达妮娅 | 29 | 8 | 8 | 8 / 0 | 删除 `cores#set5.icd=12` |
| C kind 数据面 | 卡提希娅、安可、尤诺、景燃、爱弥斯、秧秧·玄翎、赞妮、穗穗、绯雪 | 74 | 3 | 3 | 3 / 0 | 无 stack 宿的 `集意层` count→stack |
| D flag 数值写 | 仇远、达妮娅 | 19 | 8 | 8 | 8 / 0 | `pbBurst#use1` clear→all |
| E 零写三态 | 今汐、弗洛洛、绯雪、莫宁 | 27 | 4 | 4 | 4 / 0 | 删除 `韶光.engineGain` |
| F 动态开窗 | 凌阳、莫特斐 | 25 | 19 | 19 | 19 / 0 | `t + (表达式)`→支持集外形状 |
| G refresh 续期 | 达妮娅 | 8 | 8 | 8 | 8 / 0 | 删除 rule 36 的 refresh role |
| **合计** | 七类子集（角色有重叠） | **264** | **58** | **58** | **58 / 0** | — |

说明：本轮七项反臂全部由**准入 fail-closed** 捕获（`blocked=58`、数字差 `0`），不是数字对拍偶然放行。每条都核了目标资源的首条拒绝原因；包与见证轴结果均逐字节还原。普通全库 417 轴仍另跑数字对拍，两类判据分工明确。

原始末行：

```text
[resource-model-runtime-selftest] classes=7 passed=7 failed=0 axes=264
结论：✓ 七类定向轴全绿；七项改坏必红；包与结果均逐字节还原
```

---

## 5. CI 接线

在 `.github/workflows/ci-gates.yml` 的 `ui-v2 npm ci` 之后、`ui-v2 npm test` 之前新增两步：

| step id | 命令 | 作用 |
|---|---|---|
| `resource-model-admission` | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 冻结矩阵、源哈希与源码锚点漂移即红 |
| `resource-model-runtime-selftest` | `node _scripts/resource-model-runtime-selftest.mjs` | 七类定向轴 + 改坏必红 + 逐字节还原 |

两步均按既有风格记录真实退出码到 `GITHUB_OUTPUT` 并原样 `exit "$code"`。

---

## 6. 指定验收读数

日志目录：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\.jxai\tmp\dmg-res-runtime-b5b1\`。

| # | 命令 | exit | 原始读数 / 日志 |
|---:|---|---:|---|
| 1 | `node _scripts/resource-model-runtime-verify.mjs --admission --write` | 0 | `UNCHANGED`；264/264/0；`01-admission-write.log` |
| 2 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS`；sha `6152f8f6…7032`；`02-admission-check.log` |
| 3 | 冻结件改坏后 `--admission --check` | 1 | `policy.supported actual=265 expected=264`；`03-admission-drift.log` |
| 4 | `node _scripts/resource-model-runtime-verify.mjs --write` | 2 | 用法错误：只能与 `--admission` 同用；`04-admission-usage.log` |
| 5 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | 7/7 类、264 轴、58 见证轴全红、还原复绿；`20-selftest-final.log`（最终复跑） |
| 6 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | tests 27 / pass 27 / fail 0 / skipped 0；`06-runtime-ui.log` |
| 7 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 417 / 逐位一致 417 / 差异 0 / supported 264/264；`07-runtime-verify.log` |
| 8 | `npm --prefix ui-v2 test` | 0 | tests 450 / pass 450 / fail 0 / skipped 0；`08-ui-v2-test.log` |
| 9 | `node _scripts/test-engine.mjs` | 0 | 全部通过 (742 项)；C743 pass=20；C744 588,917 B；C745 417/0/264；`09-test-engine.log` |
| 10 | `node _scripts/baseline-run.mjs` | 0 | 1246/1246；权威/未核漂移 0；exempt 1；闸2 19/19；`10-baseline-run.log` |
| 11 | `node _scripts/schema-check.mjs` | 0 | S3 H0/W71；S4 H0/W1；合计 H0/W72；`11-schema-check.log` |
| 12 | `node _scripts/agent-text-lint.mjs --json --strict-path-refs` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29；`12-agent-text-lint.log` |
| 13 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0；`13-doc-code-drift.log` |
| 14 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0；`14-check-paths.log` |
| 15 | `node ui-v2/build/resourceModelPackages.js --check` | 0 | PASS；588,917 B；`15-packages-check.log` |
| 16 | 最终 `--admission --check` | 0 | CHECK PASS；sha `6152f8f6…7032`；`16-admission-final-check.log` |
| 17 | `git diff --check` | 0 | 无输出 |

过程记录：首次 lint 因新增认领行使 `_memory/WORKLOG.md` 达到 31,017 B，超过 30,720 B 上限 297 B 而失败；压缩本批认领行与 B5a 已完成行的冗余描述后复跑为 0/0/29，未放宽阈值。

---

## 7. 改动清单与保护面

| 文件 | 改动 |
|---|---|
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_scripts\resource-model-runtime-verify.mjs` | 新增冻结矩阵构建、源哈希/源码锚点、`--write/--check`、深 diff、用法校验；导出生产比较器供自证复用；全库双跑增加 blocked=0 硬判据 |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_scripts\resource-model-admission.json` | 新增 264 条资源冻结矩阵，212,069 B |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_scripts\resource-model-runtime-selftest.mjs` | 新增七类定向复核、改坏必红、包/结果逐字节还原 |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\.github\workflows\ci-gates.yml` | 新增 admission check 与 runtime selftest 两步 |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_memory\WORKLOG.md` | 登记本批并压缩冗余行以满足 active-size |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_work\dmg-res-runtime-b5b1.md` | 本报告 |

保护面：未改 `data/`、`鸣潮伤害模拟器.html`、基准卡、指纹、`ui-v2/dist/`；未构建、未跑 8787、未跑九闸、未推送。

---

## 8. B5b-2 独立重复验收建议

1. 从 B5b-1 的**已提交哈希**再建一个 `--no-hardlinks` 独立克隆，核 `.git` 独立且无 alternates；不要复用 B5b-1 工作树或 `.jxai/tmp`。
2. 不改生产语义、不改 `RESOURCE_MODEL_RUNTIME` 默认值 0、不重锁基准；只做第二轮独立验收。
3. 必跑：`--admission --check`、`resource-model-runtime-selftest.mjs`、全库 `resource-model-runtime-verify.mjs`、runtime/UI 专项、`ui-v2 npm test`、`test-engine`、`baseline-run`、`schema-check`、lint/doc-drift/check-paths。
4. 对比哈希：矩阵应仍为 `6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032`；内联包应仍为 `9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455`；不一致先归因，不得直接重写冻结件。
5. 通过标准：连续两批 417 轴 0 差异；准入 264/264、blocked 0；七类自证 7/7；ui-v2 450/450、test-engine 742/742、baseline 1246/1246；schema H=0；lint/文档/路径无新增违规。
6. 九闸、build、8787 仍按集成会话授权执行；B5b-2 若只做独立重复验收，不擅自扩大范围。
