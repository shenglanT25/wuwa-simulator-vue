# B5b-1 · 伤害资源统一模型集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点 HEAD：`516660b07bfc08ae42c2441c51dd7d603b0f9ebd`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1`
> 来源分支：`parallel/dmg-res-runtime-b5b1`｜来源提交：`97f72d11f4c71c5c8b955c1d93d850685de05b3c`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5b1\_work\dmg-res-runtime-b5b1.md`
> 边界：只合入脚本 / CI / 准入 JSON 与必要 WORKLOG / 报告；不 build、不更新 8787、不跑独立受限档、不推送。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | `97f72d11` → `f10a3f58`；cherry-pick 一次成功、无冲突 |
| 冻结准入矩阵 | **264 supported / 0 blocked**；六维 blocked 全 0 |
| 矩阵文件 | `C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-admission.json` |
| 矩阵字节 / SHA-256 | **212,069 B** / **`6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032`** |
| 准入检查 | `--admission --check` **PASS**；canonical 对拍无差异 |
| 七类常驻自证 | **classes 7 / passed 7 / failed 0 / axes 264**；58 条见证轴改坏全部报红，包与结果逐字节还原 |
| 全库双跑 | **417 轴 / 逐位一致 417 / 差异 0 / supported 264/264** |
| runtime / UI 专项 | **tests 27 / pass 27 / fail 0**（runtime 20 + UI 7） |
| ui-v2 全量 | **tests 450 / pass 450 / fail 0 / skipped 0** |
| test-engine | **全部通过 (742 项)**；C743 `pass=20 fail=0`；C745 417 轴 / 差异 0 / 准入 264/264 |
| baseline-run | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 29 checks**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 / 8787 | **未 build、未更新 8787** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `97f72d11f4c71c5c8b955c1d93d850685de05b3c` | `f10a3f58` | 冻结准入矩阵、runtime selftest、CI 两步、来源报告与 WORKLOG；6 文件 |

- 来源提交父提交正是主库起点 `516660b0`。主库起初无来源对象，先从指定本地克隆 fetch 该提交，再按原哈希 cherry-pick；未改来源克隆、未推送远程。
- cherry-pick 无冲突、无手工解冲突。
- 保护面：未改 `data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html`、基准卡、指纹、`ui-v2/dist/`；未构建、未跑 8787。
- 代码合入后只追加必要 WORKLOG 收尾记录与本集成报告；未使用 `git add -A`。

---

## 3. 冻结准入矩阵

```text
[admission] CHECK PASS ...\resources=264 supported=264 blocked=0 sha256=6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032
```

矩阵由生产桥现算读数生成，冻结件参与源文件哈希、13 个源码锚点、逐资源六维读数、拒绝原因、包 SHA-256 与源码条目锚点的 canonical 对拍；不是只比汇总数字。

| 维度 | supported | blocked | na |
|---|---:|---:|---:|
| kind | 264 | 0 | 0 |
| write | 258 | 0 | 6 |
| reader | 35 | 0 | 229 |
| unknown | 11 | 0 | 253 |
| target | 3 | 0 | 261 |
| window | 52 | 0 | 212 |
| admission | 0 | 0 | 264 |

内联生产包未变：`C:\002START\鸣潮伤害模拟器2\ui-v2\build\resourceModelPackagesData.js`，**588,917 B**，SHA-256 **`9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455`**。

---

## 4. 七类常驻反向自证（7/7）

脚本：`C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-runtime-selftest.mjs`。

| 类 | 定向轴数 | 见证轴 | 改坏报红 | blocked / 数字差 | 摘除项 |
|---|---:|---:|---:|---:|---|
| A amount 外参 | 82 | 8 | 8 | 8 / 0 | 删除 `vpor#src2.amount.inputs` |
| B icd 同步 | 29 | 8 | 8 | 8 / 0 | 删除 `cores#set5.icd=12` |
| C kind 数据面 | 74 | 3 | 3 | 3 / 0 | 无 stack 宿的 `集意层` count→stack |
| D flag 数值写 | 19 | 8 | 8 | 8 / 0 | `pbBurst#use1` clear→all |
| E 零写三态 | 27 | 4 | 4 | 4 / 0 | 删除 `韶光.engineGain` |
| F 动态开窗 | 25 | 19 | 19 | 19 / 0 | `t + (表达式)`→支持集外形状 |
| G refresh 续期 | 8 | 8 | 8 | 8 / 0 | 删除 rule 36 的 refresh role |
| **合计** | **264** | **58** | **58** | **58 / 0** | — |

原始末行：

```text
[resource-model-runtime-selftest] classes=7 passed=7 failed=0 axes=264
结论：✓ 七类定向轴全绿；七项改坏必红；包与结果均逐字节还原
```

七项反臂均由准入 fail-closed 捕获（`blocked=58`、数字差 0）；普通全库 417 轴另跑数字对拍，两类判据分工明确。

---

## 5. 417 轴 0 差异

```text
node _scripts/resource-model-runtime-verify.mjs
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 264/264
结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）
```

- 417 = 421 张输出轴卡 − 4 张预设方案卡。
- 每条轴跑 `resourceModelRuntime:0/1` 两档；比 total、direct、effect、逐击伤害、资源账本与整份结果（除只读读数）。
- 普通全库双跑新增硬判据：`admission.blocked` 必须为 0，否则 exit 1。

---

## 6. 指定检查读数

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | CHECK PASS；264/264/0；矩阵 SHA-256 `6152f8f6…7032` |
| 2 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | 7/7 类、264 轴、58 见证轴全红、还原复绿 |
| 3 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | **27 / 27 / 0** |
| 4 | `cd ui-v2 && npm test` | 0 | **450 / 450 / 0 / skipped 0** |
| 5 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (742 项)**；C743 pass=20；C745 417/0/264 |
| 6 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；漂移 0；闸0 ✓；闸2 19/19 |
| 7 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 8 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **417 轴 / 差异 0 / supported 264/264** |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| 12 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5b1-integration\`。

---

## 7. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b5b1-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1246/1246 / exit 0**；闸0 ✓；闸2 19/19 |
| test-engine | **742 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**。`test-engine@sandbox` 为固定 SKIP 且不计 PASS；按派单不跑独立受限档，不把跳过写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b5b1-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。本报告定稿后以同一命令再跑一次最终九闸，作为提交前最后验证。

---

## 8. 工作树与提交边界

- 合入后 tracked 改动仅 `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`（认领与收尾）及本报告；来源提交已包含脚本、CI、准入 JSON 和来源报告。
- 未暂存、未提交以下既有未跟踪项：
  - `C:\002START\鸣潮伤害模拟器2\_export\`
  - `C:\002START\鸣潮伤害模拟器2\ui-v2.zip`
  - `C:\002START\鸣潮伤害模拟器2\技能草稿\`
  - `C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`
- 未提交 `ui-v2/dist/`；未 build；未更新 8787；未跑独立受限档；未推送。
- 最终只对显式路径执行 `git add --` 并提交，提交后回核实际文件清单与工作树。

---

## 9. B5b-2 独立重复验收建议

1. 从 B5b-1 的**已提交哈希**再建一个 `--no-hardlinks` 独立克隆，核 `.git` 独立且无 alternates；不要复用 B5b-1 工作树或 `.jxai/tmp`。
2. 不改生产语义、不改 `RESOURCE_MODEL_RUNTIME` 默认值 0、不重锁基准；只做第二轮独立验收。
3. 必跑：`--admission --check`、`resource-model-runtime-selftest.mjs`、全库 `resource-model-runtime-verify.mjs`、runtime/UI 专项、`ui-v2 npm test`、`test-engine`、`baseline-run`、`schema-check`、lint/doc-drift/check-paths。
4. 对比哈希：矩阵应仍为 `6152f8f6933a5caef5536c81df0b82a3d87046be995186bdd017fca176ad7032`；内联包应仍为 `9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455`；不一致先归因，不得直接重写冻结件。
5. 通过标准：连续两批 417 轴 0 差异；准入 264/264、blocked 0；七类自证 7/7；ui-v2 450/450、test-engine 742/742、baseline 1246/1246；schema H=0；lint/文档/路径无新增违规。
6. 九闸、build、8787 仍按集成会话授权执行；B5b-2 若只做独立重复验收，不擅自扩大范围。两批均通过后，默认开关是否由 0 改 1 仍需另行评审，本批不改。
