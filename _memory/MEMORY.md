# MEMORY.md · 稳定事实

> 只记录跨批次仍成立的事实与入口。逐版基线、变更日志、当前 KPI 和个人偏好不进入本页；历史事实查 Git 与批次报告。

## 1. 数据权威顺序

1. **Wu 确认的实机/视频证据与已拍口径**：最高权威，即时生效。
2. **游戏官方原文缓存**：`_scripts/_appfeng-cache/`；缓存可能滞后，关键结论须结合实机证据与当前生产实现核对。
3. **当前生产数据与结构契约**：`data/`、`data/_manifest.js`、`_scripts/schema-check.mjs`；字段真值以生产件为准。
4. **当前测试与基准实测**：验证生产实现的行为与数值，不替代原文语义裁定。
5. **历史备份与旧报告**：只用于溯源和对比，不直接作为现状依据。

已知例外不抄数值，查结构化登记 `_scripts/skill-overrides.json`、`_memory/ADR.md` 与 `机制交流/112-机制层完善_待你评判.md`。发现冲突时保留原文、生产值与证据来源，按优先级处置。

## 2. 当前工具入口

| 用途 | 入口 |
|---|---|
| 开工与认领 | 本页、`_memory/WORKLOG.md` |
| 测试编写 | `机制交流/113-新测试编写规范.md` |
| 协作与交付 | `机制交流/118-协作与交付规则-v2.1.md` |
| 资源语义 | `机制交流/119-资源机制统一模型（草案）.md`（草案） |
| 九闸验收 | `node _scripts/verify-all.mjs --tag <标签> --final --metrics --json` |
| 文本与链接 lint | `node _scripts/agent-text-lint.mjs --root <仓库根> --json --strict-path-refs` |
| 环境与跳过台账 | `node _scripts/env-probe.mjs`、`verify-all` 的 `skipLedger` |
| 路径与文档漂移 | `node _scripts/check-paths.mjs`、`node _scripts/doc-code-drift-check.mjs` |
| 资源不变量登记 | `node _scripts/resource-invariant-runner.mjs --check`（partial 不因 exit 0 升级） |
| 资源模型可迁移包 | `node _scripts/resource-model-compile.mjs`（B1e；只写 `.jxai/tmp/resource-model-compiled/`，不切引擎） |
| 统一资源模型运行时 | `node _scripts/resource-model-runtime-verify.mjs`（`--admission --check` 冻结件、`--default-vs-explicit-off` 默认臂对拍）；**B5c 起默认开启**，显式 `input.resourceModelRuntime: 0` 或构建期 `RESOURCE_MODEL_RUNTIME=0` 回 legacy |
| 结构契约 | `node _scripts/schema-check.mjs` |
| 基准与预设 | `node _scripts/baseline-run.mjs`、`_scripts/test-engine.mjs` 的 `BASELINE` 与 C5 |
| 伤害语义与代码定位 | `_memory/MECHANICS-CORE.md`；以当前生产源码复核 |
| 历史证据 | Git 历史、`_work/` 批次报告、`_memory/CASES.md` |

## 3. 环境根因与例外

- 历史 ENOENT 的已复核主因是路径拼写/旧副本，而非 Node 间歇失效；先核完整绝对路径，再查拼写与文件是否存在。
- 真正的沙箱 ACL 故障表现为 `SetNamedSecurityInfoW failed (Win32 5)` 或权限拒绝；按当前运行环境申请所需权限，不把权限绕过当修复。
- 环境能力与跳过台账由 `node _scripts/env-probe.mjs` 与 `verify-all` 的 `skipLedger` 强制；SKIP/EPERM 不计 PASS，须在允许权限档补验。环境根因仍按现场证据判断，不以探测替代归因。

## 4. 已确认的自动门控

- 绯雪固有【细雪】的暴击伤害 +40% 读真实 `res.雪锈 ≥1`（`bx_gy_cdm1.resGate`），不再由轴行 `flag/cond` 手填。
- 穗穗【山河水境】的全队额外伤害由【仙游碧落】期间每次【翾舞】获得的 6 秒【重明照影】窗门控（`ss_shanhe_er_dmg` 声明规则）；空窗不吃，ER 换算主体仍为穗穗。
