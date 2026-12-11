# 第二批文本规则检查器与 README 清理集成验收

- 验收时间：2026-12-11
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 起点 HEAD：`5026af333a61a5b1f004edb6611e8437f6a8858c`
- 最终代码 HEAD：`986aa70a1b5f03efdb016d4ad165db4027ceb96e`
- 远程推送：未推送
- 构建与桌面：未构建 `dist`，未操作浏览器或桌面

## 1. 来源提交与合入结果

| 来源 | 来源提交 | 主库提交 | 内容 | 结果 |
|---|---|---|---|---|
| `C:\002START\ww-parallel\lane-agent-checkers-b` | `45716251e14802364df8489aae861a030d45e646` | `70d86cba47d767a8c281901030403c299667067f` | 资源不变量 runner、断言契约 lint、提交范围闸、活跃文档重复 lint、三个 CI workflow | cherry-pick exit 0 |
| `C:\002START\ww-parallel\lane-agent-readme-cleanup` | `17e79e5ef8026fffa422f2731013b9d5f1f7bd2c` | `2f3ed02727ce36bd2f1ec62dbab0d7533d355969` | `ui-v2/README.md`、`_vendor/domtest/README.md`、`_scripts/segments/README.md` | cherry-pick exit 0 |
| 集成修复 | — | `986aa70a1b5f03efdb016d4ad165db4027ceb96e` | 恢复 `deploy-pages.yml` 的 `ui-v2` 工作目录契约，兼容既有 PWA workflow 测试；回写 WORKLOG | commit exit 0 |

第一批依赖 `_scripts/env-probe.mjs`、`_scripts/check-paths.mjs`、`_scripts/doc-code-drift-check.mjs`、测试与 allowlist 均已在主库，未重复创建。两个来源对象最初不在主库对象库，已从各自来源仓库本地 `fetch --no-tags` 后按序 cherry-pick；未访问远程。

## 2. 逐项命令实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-text-checkers-integration\`。

| # | 命令 | 退出码 | 末行 | 关键读数 |
|---|---|---:|---|---|
| 1 | `node --test _scripts/resource-invariant-runner.test.mjs _scripts/assertion-contract-lint.test.mjs _scripts/check-commit-scope.test.mjs _scripts/active-doc-duplication-lint.test.mjs` | 0 | `ℹ duration_ms 11881.3181` | `tests 18 / pass 18 / fail 0 / skipped 0` |
| 2 | `node _scripts/resource-invariant-runner.mjs --selftest` | 0 | `SELFTEST: 7/7 PASS, 0 FAIL` | 7/7 |
| 3 | `node _scripts/assertion-contract-lint.mjs --selftest` | 0 | `SELFTEST: 5/5 PASS, 0 FAIL` | 5/5 |
| 4 | `node _scripts/check-commit-scope.mjs --selftest` | 0 | `SELFTEST: 10/10 PASS, 0 FAIL` | 10/10 |
| 5 | `node _scripts/active-doc-duplication-lint.mjs --selftest` | 0 | `SELFTEST: 4/4 PASS, 0 FAIL` | 4/4 |
| 6 | `node _scripts/resource-invariant-runner.mjs --check` | 0 | `RESULT: PASS | covered=7 partial=11 missing=0 passed=- failed=- skipped=- coverageComplete=false` | 7 covered / 11 partial / 0 missing |
| 7 | `node _scripts/resource-invariant-runner.mjs --run` | 0 | `RESULT: PASS | covered=7 partial=11 missing=0 passed=23 failed=0 skipped=0 coverageComplete=false` | 全量仅跑一次；23/23 证据命令通过；partial 保持 partial |
| 8 | `node _scripts/assertion-contract-lint.mjs --base 5026af33` | 0 | `RESULT: PASS | mode=warn blocks=0 complete=0 incomplete=0` | 0 阻断 |
| 9 | `node _scripts/check-commit-scope.mjs --base 5026af33` | 0 | `RESULT: PASS | files=15 violations=0` | 15 文件 / 0 违规 |
| 10 | `node _scripts/active-doc-duplication-lint.mjs` | 0 | `RESULT: PASS | mode=warn documents=4 paragraphs=21 duplicateGroups=0` | 0 重复组 |
| 11 | `node _scripts/agent-text-lint.mjs --json` | 0 | `}` | `ok=true`；errors 0 / warnings 0 / passedChecks 29 |
| 12 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `}` | `ok=true`；11 文档 / 0 违规 |
| 13 | `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json --json` | 0 | `}` | `ok=true`；340 文件 / 0 违规 |
| 14 | `node _scripts/check-paths.mjs` | 1 | `RESULT: FAIL` | 79 处既有历史违规，涉及 42 文件；无本次新增绝对路径 |
| 15 | `npm --prefix ui-v2 test`（首次） | 1 | `}` | 423 项：422 pass / 1 fail；PWA workflow 契约要求 `working-directory: ui-v2` |
| 16 | `npm --prefix ui-v2 test`（修复后最终全量） | 0 | `ℹ duration_ms 18019.4274` | 423 项：423 pass / 0 fail / 0 skipped |
| 17 | PyYAML 三 workflow 校验脚本 | 0 | `report=C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-text-checkers-integration\workflow-yaml-validation.json` | `ok=true` / 0 violations |
| 18 | `node _scripts/verify-all.mjs --final --metrics --tag agent-text-checkers-integration --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json` | 0 | `明细：_work\verify\agent-text-checkers-integration\*.log（含 summary.json）（含 metrics.json）` | 9 通过 / 0 失败 / 0 跳过 |

WORKLOG 最终回写后补跑轻量闸：

| 命令 | 退出码 | 末行 | 关键读数 |
|---|---:|---|---|
| `node _scripts/agent-text-lint.mjs --json` | 0 | `}` | errors 0 / warnings 0 / passedChecks 29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `}` | 11 文档 / 0 违规 |
| `node _scripts/check-commit-scope.mjs --base 5026af33` | 0 | `RESULT: PASS | files=15 violations=0` | 0 违规 |
| `node _scripts/active-doc-duplication-lint.mjs` | 0 | `RESULT: PASS | mode=warn documents=4 paragraphs=22 duplicateGroups=0` | 0 重复组 |

说明：UI-v2 首次全量因 workflow 契约不一致失败，已用最小 CI 修复恢复 `working-directory: ui-v2` 与 `npm ci` / `npm test` / `npm run build` 语义，再跑最终全量。资源 runner `--run` 全程只执行一次。

## 3. 资源 runner 实际读数

- `--check`：`covered=7 partial=11 missing=0`，`coverageComplete=false`。
- `--run`：`covered=7 partial=11 missing=0 passed=23 failed=0 skipped=0`，`coverageComplete=false`。
- 23 条证据命令均为 exit 0。
- 11 条 `partial` 未伪装为 `covered`；`missing=0` 不代表全覆盖。

## 4. UI-v2 与锁文件

- 最终全量：`tests 423 / pass 423 / fail 0 / skipped 0`。
- `ui-v2/package-lock.json` SHA-256 前后均为 `9db19c9b5a1993e6ed3f4e7127aa731e091bde0ab61b1d31cd8e35f7e41664b2`，锁文件未变化。
- 首次失败项：`tests/pwa.test.js:233`，期望 `/working-directory: ui-v2/`；修复 `deploy-pages.yml` 后复绿，未放宽测试期望。

## 5. 三个 workflow 的 PyYAML 校验

| Workflow | YAML 解析 | checkout `fetch-depth: 0` | PR `base.sha` / push `before` 回退 `HEAD^` | run step 退出码 | 违规 |
|---|---|---:|---:|---|---:|
| `.github/workflows/agent-text-lint.yml` | 通过 | 1/1 | 2/2 | 15/15 不吞退出码 | 0 |
| `.github/workflows/ci-gates.yml` | 通过 | 1/1 | 2/2 | 17/17 不吞退出码 | 0 |
| `.github/workflows/deploy-pages.yml` | 通过 | 2/2 | 2/2 | 19/19 不吞退出码 | 0 |

`deploy-pages.yml` 依赖链为 `test -> build -> deploy`：`build.needs=test`，`deploy.needs=build`。所有 run step 未发现 `|| true`、`|| :`、`|| exit 0`；使用 `set +e` 的步骤均显式 `exit "$code"`。

## 6. 最终九闸

| 闸 | 结果 | 实测 |
|---|---|---|
| fingerprint | PASS | 4233 行 / 差异 0 / exit 0 |
| vs-archive | PASS | 差异 0 / exit 0 |
| baseline-run | PASS | 1245/1245 / exit 0；闸0通过；闸2 19/19 |
| test-engine | PASS | 739 项 / exit 0 |
| schema-check | PASS | H=0；W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS | ⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | PASS | 真分支 0 处 / exit 0 |
| phase-fields | PASS | 踩点 0 条 / exit 0 |
| domtest | PASS | 9/9 支 / 失败 0 / exit 0 |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过**。`test-engine@sandbox` 为固定 SKIP，`countsAsPass=false`，未计入 PASS；按派单，第一批已由受限档 739 项补验，本批未改引擎/data，不重复跑受限档。

## 7. M5 与指标

- M1：9/9，passRate=1。
- M2：verified 0 / pending 0 / exempt 1 / total 0。
- M3：19（现有 baseline selftest 登记数，仅作规模读数）。
- M4：739。
- M5：
  - 累计基线：`e7598cf8e3dbf1d8849373c9c50a586a45958bf1`
  - 累计 previousActiveDocsBytes：3,704,890
  - 当前 activeDocsBytes：19,910
  - 累计 savedBytes：3,684,980
  - 当批基线：HEAD；当批 previousActiveDocsBytes：19,044；当批 savedBytes：-866
  - -866 表示本批活跃文档净增 866 字节，来自 WORKLOG 最终验收回写；累计仍节约 3,684,980 字节。

## 8. 工作树、提交范围与未完成项

- 已提交来源合入：`70d86cba`、`2f3ed027`。
- 已提交集成修复与 WORKLOG：`986aa70a`。
- 本报告单独显式路径提交；未使用 `git add -A`。
- 未提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿或 `机制交流/117`。
- 报告提交后工作树预期仅保留既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未完成项：授权范围内无。未推送远程；未构建 dist；未操作浏览器/桌面；受限档未重复运行；plain `check-paths` 的 79 条历史违规按显式历史基线保留，未新增、未扩充 allowlist。

## 9. 证据路径

- 九闸摘要：`C:\002START\鸣潮伤害模拟器2\_work\verify\agent-text-checkers-integration\summary.json`
- 指标：`C:\002START\鸣潮伤害模拟器2\_work\verify\agent-text-checkers-integration\metrics.json`
- 九闸日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\agent-text-checkers-integration\`
- 命令原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-text-checkers-integration\`
- workflow 校验：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-text-checkers-integration\workflow-yaml-validation.json`
