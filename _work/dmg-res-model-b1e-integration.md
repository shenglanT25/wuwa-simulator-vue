# B1e 伤害资源统一模型 · 主库集成验收报告

> 验收日期：2026-12-11
> 主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1e`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-model-b1e\_work\dmg-res-model-b1e.md`
> 主库起点：`eb51e621 docs(res-model): record B1d integration acceptance`
> 边界：不 build、不跑受限档、不推送；只做模型层集成与完整九闸验收。

---

## 1. 结论

| 项目 | 实测结果 |
|---|---|
| 提交映射 | `c237ac96 → 59b6ab08`；`9429eee3 → 270debf9`；按序 cherry-pick，无冲突 |
| schema 自检 | **90/90**，exit 0 |
| adapter 自检 | **45/45**，exit 0 |
| compile 自检 | **9/9**，exit 0 |
| 两文件单测 | **54/54**（schema 17 + adapter 37），fail 0 / skipped 0 |
| adapter dry-run | **exit 0**；errors=0、violations=0、blocksB1c=0、windows.partial=0、reconcile mismatches=0 |
| 可迁移包编译 | **59 包**（55 角色，含 4 N/A；4 通用；3 面外块）；9 项门槛全过 |
| 编译确定性 | 两次均 exit 0；61 个落盘文件逐字节一致 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**，exit 0 |
| 生产件边界 | `data/`、`鸣潮伤害模拟器.html`、`ui-v2/`、基准卡、指纹与九闸口径均未由本批改动 |

---

## 2. 提交映射与合入过程

| 顺序 | 来源提交 | 主库提交 | 内容 | 冲突 |
|---:|---|---|---|---|
| 1 | `c237ac96` | `59b6ab08` | typed `open.fromEngine` 桥接、schema/adapter/test 扩展、确定性 compile 入口、MEMORY/WORKLOG | 无 |
| 2 | `9429eee3` | `270debf9` | 来源 B1e 报告 `_work/dmg-res-model-b1e.md` | 无 |

说明：主库对象库最初没有来源提交，首次 `git cherry-pick` 报 `bad revision`，未开始合入；随后仅从本地来源克隆 fetch `parallel/dmg-res-model-b1e` 分支对象，再按序 cherry-pick。未访问远程、未推送。

---

## 3. 指定检查

| # | 命令 | exit | 关键结果 |
|---:|---|---:|---|
| 1 | `node --check _scripts/resource-model-schema.mjs` | 0 | 语法通过 |
| 2 | `node --check _scripts/resource-model-adapter.mjs` | 0 | 语法通过 |
| 3 | `node --check _scripts/resource-model-compile.mjs` | 0 | 语法通过 |
| 4 | `node _scripts/resource-model-schema.mjs --selftest` | 0 | `PASS cases=90 failed=0` |
| 5 | `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `PASS cases=45 failed=0` |
| 6 | `node _scripts/resource-model-compile.mjs --selftest` | 0 | `PASS cases=9 failed=0` |
| 7 | `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 54 / pass 54 / fail 0 / skipped 0` |
| 8 | `node _scripts/schema-check.mjs` | 0 | `结论：结构契约通过`；H=0，W=72（S3 71 / S4 1） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors=0 / warnings=0 / failedChecks=0 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents=11 / violations=0 |
| 11 | `git diff --check` | 0 | 无空白错误 |

WORKLOG 回写后复检：`agent-text-lint` 仍为 0/0，`doc-code-drift-check` 仍为 0 违规，`git diff --check` exit 0。

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b1e-integration-checks\`

---

## 4. adapter dry-run 归零

命令：`node _scripts/resource-model-adapter.mjs --dry-run`

| 指标 | 实测 |
|---|---:|
| exit | **0** |
| errors | **0** |
| violations | **0** |
| blocksB1c | **0** |
| windows.partial | **0** |
| reconcile checks | 15 |
| reconcile mismatches | **0** |
| unmapped | 453（均不阻断；分类收口，不是强行清零） |
| windows | 53（promoted 53 / partial 0） |
| fromEngine / fromInit | 1 / 1 |
| legacy init:0 → 模型 -99 | 16 |

证据：
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\summary.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\reconcile.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\windows.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b1e-integration-checks\12-adapter-dry-run-metrics.json`

---

## 5. 59 包编译与确定性

命令：`node _scripts/resource-model-compile.mjs --json`（连续执行两次）

| 项目 | 实测 |
|---|---|
| 包数 | **59** = 55 角色（N/A 4：卡卡罗、夏空、炽霞、维里奈）+ 4 通用 |
| 面外块 | 3：`sxbazm_p3`、`yongzhu_p5_crit_ember`、`yyynzw_p5` |
| 9 项编译门槛 | errors=0、violations=0、blocksB1c=0、windows.partial=0、reconcile=ok(0/15)、角色包 validate 全过、通用包 validate 全过、引擎桥接证据全过、编译错误=0 |
| 资源读数 | resources=271、stateWrites=352、sources=153、consumers=97、passives=37、anomalies=11、windows=53 |
| 窗口读数 | fromEngine=1、fromInit=1、init:0→-99=16、init:-99 合计 37、partial=0、closeGateOnly=1 |
| 两次落盘文件数 | 61 / 61（59 包 + index.json + manifest.json） |
| 逐文件比较 | **identical=true** |
| `index.json` SHA-256 | `9534de049be45b9f7c61112371faf54b25efb114faf48a7ea0f09b438d21d4dd` |
| `manifest.json` SHA-256 | `9a8b3a2f833f7e26ef925b5315fcc4a793a8dde05e627fad41b62e77887de1ff` |

产物目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-compiled\`

确定性证据：
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b1e-integration-checks\13-compile-run1.sha256`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b1e-integration-checks\14-compile-run2.sha256`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b1e-integration-checks\14-compile-determinism.json`

---

## 6. 最终九闸

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-model-b1e-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | PASS：4233 行 / 差异 0 / exit 0 |
| vs-archive | PASS：差异 0 / exit 0 |
| baseline-run | PASS：1245/1245；闸0 ✓；闸2 19/19 |
| test-engine | PASS：739 项 / exit 0 |
| schema-check | PASS：H=0 / W=72（S3 71 / S4 1） |
| audit-duplicates | PASS：⑥=0 / ⑦=0 |
| audit-role-branches | PASS：真分支 0 处 |
| phase-fields | PASS：踩点 0 条 |
| domtest | PASS：9/9 支 / 失败 0 |
| **合计** | **9 通过 / 0 失败 / 0 跳过；exit 0** |

`test-engine@sandbox` 按脚本固定记入 skipLedger（SKIP，不计 PASS）；派单明确无需受限档，本批未补跑。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1e-integration\`
结构化摘要：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1e-integration\summary.json`

---

## 7. 工作树与提交边界

九闸完成后、文档提交前：

- tracked 改动仅 `_memory/WORKLOG.md` 的本轮认领/完成回写；
- 本报告为待提交新增文件；
- 既存未跟踪项保持原样：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；
- 未暂存、未提交任何既存未跟踪项；
- 最终文档提交只包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1e-integration.md`
- 来源报告 `_work/dmg-res-model-b1e.md` 已由 `9429eee3 → 270debf9` 带入，不在最终文档提交重复添加；
- 不使用 `git add -A`，不推送。

---

## 8. B2 运行时 loader 建议

| # | 建议 |
|---:|---|
| 1 | `close.cond` 只是“窗还在”的门，不是关窗触发；事件驱动的提前结束必须读 `stateWrites[role="close"].on/when`。生产命中 `W_WINDOW_CLOSE_GATE_ONLY` 1 条（弗洛洛 `cmdUntil`）。 |
| 2 | `open.fromEngine` 是证据桥接，不是运行时实现。B2 推荐保留引擎 `_consumeArm`，模型只做记账/校验；不要在引擎仍内联时把桥接当成“已迁移”。 |
| 3 | `source.line` 是硬证据。`鸣潮伤害模拟器.html` 若在 11803 行前增删行，dry-run/compile 会判红；必须同步更新 `ENGINE_OPEN_BRIDGES[0].source.line` 后重跑。 |
| 4 | 16 条 `init:0 → -99` 只在模型侧，生产 `data/` 仍为 0。B2 切运行时必须同时切换数据 init 与读者语义，避免双真相，并重跑 `test-engine` + `baseline-run`。 |
| 5 | `reader.expression` 198 条仍按引擎表达式求值；B2 要么保持现状，要么专门设计阈值/线性读者，不要在 loader 里临时解析字符串。 |
| 6 | loader 按 manifest 对齐 4 个 N/A 角色与 3 个面外块，不要把这些当成丢包。 |
| 7 | `determinism.inferred` 1 条（忌炎·破阵值）非阻塞但语义待裁，保留登记，不为绿灯强清。 |
| 8 | `_scripts/_inline.js` 已漂移（钩子 9575 vs 生产 11803），不得作为引擎证据；后续另批删除或加重生成校验。 |
