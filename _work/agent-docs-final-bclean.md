# agent-docs-final-bclean · 最终审核报告

> 独立克隆：`C:\002START\ww-parallel\lane-agent-docs-final-bclean`
> 分支：`parallel/agent-docs-final-bclean`
> 起点：`7bec784d7ee6`（主库 `C:\002START\鸣潮伤害模拟器2` 当前 HEAD）
> 日期：2026-12-11
> 禁令遵守：未 build、未跑受限档、未推送；仅本地显式路径提交。

## 1. 结论先行

1. **39 段已逐段复核并完成最终分类：15 段已过期/已迁移维持删除，12 段 B 类文字删除或改检查器短指针，9 段 C 类判断保留，3 段资源语义保留在 119。**
2. **Top10 检查器/门禁已合入并完成指定检查。** “完成”指入口、自证和既有 CI 接线落地，不等于所有规则都是硬闸。
3. **资源不变量仍为 7 covered / 11 partial / 0 missing。** 11 条 partial 明确归伤害 B1~B5，未因命令 exit 0 冒充完成。
4. **指定静态检查与四个新检查器 selftest 全绿；完整九闸最终为 9/0/0。**
5. 首次九闸因独立克隆缺少 `jsdom` 与 `_backup/v350-tq.html` 失败；补齐测试依赖和忽略的基线 fixture 后复跑通过。未为绿灯修改任何生产件、检查器或测试判据。

## 2. 克隆独立性

| 核验项 | 结果 |
|---|---|
| 创建方式 | `git clone --no-hardlinks` 后从 `7bec784d` 建分支 |
| 分支 | `parallel/agent-docs-final-bclean` |
| 起点 HEAD | `7bec784d7ee6` |
| `.git` | 独立目录，不是 gitfile |
| `objects/info/alternates` | 不存在 |
| 主库未跟踪项 | 未夹带 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/` 等主库未跟踪内容 |

## 3. 文档绝对路径索引

下表给出报告中使用的文档标签与绝对路径；39 段表使用标签，避免重复长路径。

| 标签 | 绝对路径 |
|---|---|
| AGENTS | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\AGENTS.md` |
| MEMORY | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_memory\MEMORY.md` |
| WORKLOG | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_memory\WORKLOG.md` |
| 113 | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\机制交流\113-新测试编写规范.md` |
| 118 | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\机制交流\118-协作与交付规则-v2.1.md` |
| 119 | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\机制交流\119-资源机制统一模型（草案）.md` |
| MECHANICS-CORE | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_memory\MECHANICS-CORE.md` |
| 架构说明 | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_docs\架构说明与调试流程.md` |
| UI README | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\ui-v2\README.md` |
| DOM README | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_vendor\domtest\README.md` |
| segments README | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_scripts\segments\README.md` |
| CASES | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_memory\CASES.md` |
| ADR | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_memory\ADR.md` |
| 矩阵 | `C:\002START\ww-parallel\lane-agent-docs-final-bclean\_work\b-class-mechanization-matrix.md` |

## 4. 39 段最终分类

分类口径：**B**＝已被工具化的规则文字删除/改短指针；**C**＝不可机械化判断保留；**过期**＝维持删除；**资源**＝语义保留在 119。

| # | 文档 / 段落 | 最终分类 | 本批处置（删除/保留文字） | 检查器映射 / 边界 |
|---:|---|---|---|---|
| 1 | AGENTS 头部路径 | B | 保留主库路径；追加 `check-paths` 与 `agent-text-lint --strict-path-refs` 短指针 | 路径硬闸；文档不在 check-paths 扫描面 |
| 2 | AGENTS §5 按需参考 | B | 保留指针表，不扩写 118/119 正文 | lint 查链接；duplication 仅 4 份且 warn |
| 3 | AGENTS §1 必读与认领 | C | 保留开工必读、改测试读 113、WORKLOG 认领 | 无 session-start gate |
| 4 | AGENTS §2 第 1~3 条 | C | 保留见名知意、组件化、简洁可读 | 工程品味不可机械化 |
| 5 | AGENTS §2 第 5~6 条 | C | 保留轴行为诊断入口、未知不编造 | UI 诊断取舍不可完全机械化 |
| 6 | AGENTS §3 验收 | B | 删除两条长护栏，压为 `verify-all --final --metrics` 与 skipLedger 指针 | `--final` 拒绝 `--only`；CI 未调用 verify-all |
| 7 | AGENTS 旧回滚段 | 过期 | 维持删除 | 历史归 Git/报告 |
| 8 | AGENTS 旧“最新进度” | 过期 | 维持删除 | lint 禁标题、大小硬闸 |
| 9 | AGENTS 旧目录树/规模 | 过期 | 维持删除；当前结构看架构说明 | 不维护第二份目录树 |
| 10 | AGENTS 旧核心概念表 | 过期 | 维持删除；伤害语义看 MECHANICS-CORE，资源语义看 119 | 避免双份真值 |
| 11 | AGENTS v163 历史 | 过期 | 维持删除 | 历史归 Git |
| 12 | AGENTS 旧验证清单/读数 | B | 与 §3 合并，只留正式命令；读数由 summary/metrics 产出 | verify-all 解析末行与退出码 |
| 13 | AGENTS 旧下一步建议 | 过期 | 维持删除 | 待办归派单/ADR/总账 |
| 14 | AGENTS 旧环境段；MEMORY §3 | B | AGENTS 旧段维持删除；MEMORY 改 env-probe/skipLedger 指针，保留 ENOENT/ACL 根因 | 环境可观测；根因仍人工判断 |
| 15 | AGENTS v478~v499 | 过期 | 维持删除 | 历史归 Git/报告 |
| 16 | MEMORY 旧基线快照 | 过期 | 维持压缩，不恢复 | 现值由 baseline/verify-all 产出 |
| 17 | MEMORY §1 数据权威 | C | 整段保留 | 权威冲突取舍不可机械化 |
| 18 | MEMORY 八条铁律 | 过期 | 维持删除；唯一正文在 118 §2 | B7 由 check-commit-scope 拦禁用路径 |
| 19 | MEMORY 当前工程状态/上一档 | 过期 | 维持删除 | 每次提交即过期 |
| 20 | MEMORY §3 环境坑表 | B | 跳过判定改检查器指针；保留已复核根因 | env-probe + skipLedger |
| 21 | MEMORY 变更日志 | 过期 | 维持删除 | lint 禁历史标题/短语 |
| 22 | 118 §1~§4、§6~§10、§14 | C | 方法论主体保留；B5/B7 改检查器指针 | 授权、阶段门、DoR/DoD 仍是 C |
| 23 | 118 §15 M1~M5 | B | 删除五行长表，改 metrics.json 短指针 | verify-all --metrics 已实现 |
| 24 | 118 §5、§13 | C | 保留单写者、独立克隆、WIP、续跑与沟通节奏 | 全局会话状态在仓库外 |
| 25 | 119 §1 | 资源 | 整段保留；不向通用文档复制 | resource-invariant-runner；partial 不升级 |
| 26 | 119 §5 I1~I18 | 资源 | 保留 18 条语义；加 7/11/0 状态；I12 旧名改 `resourceAnomalySource` | 11 条 partial 归伤害 B1~B5 |
| 27 | 119 §2~§3 | 资源 | 保留五实体与 kind；标题改“契约已提供，生产迁移未完成”；补 counter/internal/window 待裁注记 | resource-model-schema 未接 CI |
| 28 | 113 §0~§7 | C | 六问、归属/失效、成对臂、不放宽、覆盖面/鉴别力保留；B 子项加检查器指针 | assertion-contract-lint 仅结构关键词 |
| 29 | 113 样板编号/历史实证 | 过期 | 删除 5 组易过期样板编号；保留一个现成样板入口与语义正文 | 历史编号不机械维护 |
| 30 | CASES | C | 全部保留 | 根因与证据链不可机械化 |
| 31 | ADR | C | 全部保留 | 决策理由与授权边界不可机械化 |
| 32 | `_memory/协作约定.md` | 过期 | 文件不存在，禁止重建 | 有效口径见 AGENTS/118/MEMORY |
| 33 | MECHANICS-CORE | B | 删除 §4 资源语义表，改 119 指针；保留公式、乘区、效应/偏谐/协同与伤害消费入口 | doc-code-drift 挡旧函数/旧版本/旧 KPI |
| 34 | 旧 `ww-change-acceptance/SKILL.md` | 过期 | 不存在，禁止恢复 | lint NO-STALE-SKILL |
| 35 | 旧 `ww-mechanic-intake/SKILL.md` | 过期 | 不存在，禁止恢复 | lint NO-STALE-SKILL |
| 36 | UI README | B | 命令真值改 package.json/CI 指针；Actions 顺序指向 workflow；产品口径保留 | doc-code-drift 查 npm 脚本；deploy 先 test |
| 37 | DOM README | B | 删除九支脚本职责表，改 `run-all.mjs` 的 SUITE 指针；jsdom 能力边界保留 | run-all/verify-all 硬跑 |
| 38 | segments README | B | 三个长命令块改 `--help`/`--check` 指针；保留帧精度、归属与 fixture 边界 | 归属拒写由脚本硬执行 |
| 39 | 架构说明 | B | 开工步骤改 AGENTS/118 指针；验证命令表改 verify-all 指针；结构、症状表与调试边界保留 | doc-code-drift 挡过期架构词 |

## 5. 各文档实际删除 / 保留摘要

| 文档 | 删除或压缩 | 保留 |
|---|---|---|
| AGENTS | 两条长验收护栏、重复参数说明 | 正式命令、skipLedger 指针、覆盖面/鉴别力判断 |
| MEMORY | 重复的“跳过≠通过”规则 | 数据权威顺序、环境根因、工具入口 |
| WORKLOG | 10 行历史认领与长篇 KPI 摘要 | 认领规则、当前任务、归档指针、最近完成短摘要 |
| 113 | 5 组样板编号、重复环境/验收护栏 | 六问、语义判据、断言骨架、安全改文件 |
| 118 | M1~M5 长表、B7 禁用路径清单 | 阶段门、DoR/DoD、授权、证据等级、ADR 生命周期 |
| 119 | 旧入口名 `resAnomalyScan` | 全部资源语义、18 条不变量、50 条待裁；只更新状态 |
| MECHANICS-CORE | 资源默认/门控/消耗/异常语义副本 | 唯一入口、公式、乘区、效应、偏谐、协同 |
| 架构说明 | 开工步骤与分闸命令表 | 当前结构、调用链、症状定位、调试禁令 |
| UI README | 重复命令真值与部署顺序描述 | 页面入口、交互、计算、存档、PWA 产品语义 |
| DOM README | 九支脚本职责表 | SUITE 指针、公共底座、jsdom 能与不能测 |
| segments README | 长命令块与参数表 | 60fps 精度、归属拒写、fixture/生产分界 |

## 6. Top10 检查器映射与实际强制层级

| # | 检查器 / 门禁 | 状态 | 边界 |
|---:|---|---|---|
| 1 | `resource-invariant-runner` | CI `--check` 已接线；本批实跑 7 covered / 11 partial / 0 missing | partial 不因 exit 0 升级 |
| 2 | `assertion-contract-lint` | 已实现；CI warn；本批 selftest 5/5 | 非硬闸；关键词不等于语义 |
| 3 | `env-probe` + `verify-all skipLedger` | 已实现；本批 capability=true | 探测 exit 0 不证明能力齐全 |
| 4 | `ci-gates.yml` | 已串入 lint、路径、漂移、资源 check、断言 warn、提交范围、schema、engine、baseline、domtest、UI test | 未调用 verify-all、resource-model-schema |
| 5 | `verify-all --final --metrics` | 已实现；本批正式验收 9/0/0 | 未接 CI |
| 6 | `check-paths` | CI 硬闸；本批 341 文件 0 违规 | 不扫文档 |
| 7 | `doc-code-drift-check` | CI 硬闸；本批 11 文档 0 违规 | 模式匹配，不是完整语义检查 |
| 8 | `agent-text-lint` / `active-doc-duplication-lint` | lint 硬跑；duplication warn；本批 0/0 | activeDocs 仅 4 份；CI 未开 strict-path-refs |
| 9 | `resource-model-schema` | 静态契约与 selftest 已实现；本批 28/28 | 未接 CI；生产迁移未完成 |
| 10 | `check-commit-scope` | CI 硬闸；本批 selftest 10/10 | 不是任务级 Allowlist |

## 7. 指定检查结果

| 命令 | 结果 |
|---|---|
| `node _scripts/agent-text-lint.mjs --root <clone> --json --strict-path-refs` | exit 0；errors=0，warnings=0，passedChecks=29 |
| `node _scripts/doc-code-drift-check.mjs --root <clone> --json` | exit 0；documents=11，violations=0 |
| `node _scripts/check-paths.mjs --root <clone> --json` | exit 0；filesScanned=341，violations=0 |
| `node _scripts/active-doc-duplication-lint.mjs --root <clone> --json` | exit 0；documents=4，paragraphs=21，duplicateGroups=0 |
| `node _scripts/resource-invariant-runner.mjs --selftest --json` | 7/7 PASS |
| `node _scripts/assertion-contract-lint.mjs --selftest --json` | 5/5 PASS |
| `node _scripts/active-doc-duplication-lint.mjs --selftest --json` | 4/4 PASS |
| `node _scripts/check-commit-scope.mjs --selftest --json` | 10/10 PASS |
| `node _scripts/resource-invariant-runner.mjs --check --json` | exit 0；7 covered / 11 partial / 0 missing；coverageComplete=false |
| `node _scripts/resource-model-schema.mjs --selftest --json` | 28/28 PASS |
| `node _scripts/env-probe.mjs --json` | capability=true；spawn status=0；UTF-8 roundTrip=true |
| `git diff --check` | exit 0 |

四个新检查器 selftest 合计 **26/26 PASS**。

## 8. 九闸终验

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag agent-docs-final-bclean --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json
```

| 闸 | 结果 | 关键读数 |
|---|---|---|
| fingerprint | PASS | 4233 行 / 差异 0 |
| vs-archive | PASS | 差异 0 / exit 0 |
| baseline-run | PASS | 1245/1245；闸0 ✓；闸2 19/19 |
| test-engine | PASS | 739 项 / exit 0 |
| schema-check | PASS | H=0；W=72（S3 71 / S4 1） |
| audit-duplicates | PASS | ⑥=0；⑦=0 |
| audit-role-branches | PASS | 真分支 0 处 |
| phase-fields | PASS | 踩点 0 条 |
| domtest | PASS | 9/9 支；失败 0 |
| **合计** | **9 PASS / 0 FAIL / 0 SKIP** | 73.9s |

`summary.json` 另有 1 条固定 `test-engine@sandbox` SKIP 台账项，明确 `countsAsPass=false`；按派单要求未跑受限档，不计入九闸通过数。

指标：M1=9/9；M2 verified=0、pending=0；M3=19（仅现有 baseline selftest 登记数）；M4=739；M5 当批活跃文档节约 7695 B。

### 首次失败与修复留痕

- 首次 `domtest` 在 `check-data-list` 报 `ERR_MODULE_NOT_FOUND: jsdom`，九闸为 8/1/0。
- 在独立克隆执行 `npm --prefix _vendor/domtest ci`，新增 28 个依赖包，0 vulnerabilities。
- 随后 `structure` 报忽略的基线 fixture `_backup/v350-tq.html` 不存在；从主库复制同名 478675 B fixture 到克隆忽略目录。
- 复跑 `domtest` 9/9，再跑完整九闸 9/0/0。未修改生产件、检查器或测试判据。

## 9. 未完成边界

1. **11 条资源 partial 未完成**：I2、I3、I4、I7、I10、I11、I12、I13、I15、I16、I17，仍归伤害 B1~B5。
2. `resource-model-schema` 未接 CI/verify-all；生产数据尚未全量迁移到五实体。
3. 119 的 `counter` 与 schema 的 `internal/window` 术语映射待裁，本批未静默改名。
4. `assertion-contract-lint` 与 `active-doc-duplication-lint` 在 CI 仍为 warn，不是硬闸。
5. `agent-text-lint` 当前 activeDocs 仅 4 份；CI 未开启 `--strict-path-refs`。
6. `verify-all --final` 未接 CI，正式验收仍依赖调用方显式使用。
7. 无 session-start/认领机器闸，无全局单写者锁；相关流程继续保留为 C 类规则。
8. 按派单未 build、未跑受限档、未推送。

## 10. 提交范围

本报告与以下显式路径同一提交：

- `AGENTS.md`
- `_memory/MEMORY.md`
- `_memory/WORKLOG.md`
- `机制交流/113-新测试编写规范.md`
- `机制交流/118-协作与交付规则-v2.1.md`
- `机制交流/119-资源机制统一模型（草案）.md`
- `_memory/MECHANICS-CORE.md`
- `_docs/架构说明与调试流程.md`
- `ui-v2/README.md`
- `_vendor/domtest/README.md`
- `_scripts/segments/README.md`
- `_work/b-class-mechanization-matrix.md`
- `_work/agent-docs-final-bclean.md`

`_work/` 与测试依赖/基线 fixture 被 `.gitignore` 忽略；报告与矩阵用显式路径强制加入，测试依赖和 fixture 不提交。
