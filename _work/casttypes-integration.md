# casttypes 施放类型治理批次集成报告

- 集成会话：数字助理派发，2026-12-06 16:45
- 主库：`C:\002START\鸣潮伤害模拟器2`
- 集成前 HEAD：`38923999c039743eb82b3d72c84b462f75df84c4`
- 来源克隆：`C:\002START\ww-parallel\lane-casttypes`
- 来源分支：`parallel/casttypes`
- 来源基线：`e514a8a52f8874a59b81423aa7b449c6c5aacc97`
- 交付提交：`78dd5f2f4ebc298c670d6978f5128e5953c10b2f`
- 认领提交：`21cae1d`
- cherry-pick 集成提交：`8d42dc9`
- 最终交付 HEAD：见本轮最终 `git rev-parse HEAD` 回执（末位文档提交）

## 1. 结论

`parallel/casttypes` 已合入主库。治理结果为全库 1351 条技能中显式 `castTypes` 由 451 条增至 1342 条：新增 891 条，明确留空 7 条，待证据 2 条；既有 451 条 `castTypes` 一字未改，其他技能字段 0 变化。

集成后 C696 新增测试与主库 J-71 的 C680 修复同时保留，`test-engine` 为 **692 项全绿**，不再遗留 lane 基于旧 UI 锚点产生的 C680 预存红。引擎 HTML 与 `ui-v2/` 对集成前零改动；旧轴数值 0 漂移，四条 KPI 不变。

按派单只运行 `test-engine`、`baseline-run`、`schema-check`、`phase-fields`、`migrate-fingerprint` 五闸，全部退出码 0。未运行 verify-all、两档回归或 dist 构建；未推送；未夹带 `_export/` 与 `ui-v2.zip`。

## 2. 集成与冲突处理

1. 先在 `_memory\WORKLOG.md` 增加本会话认领行并提交 `21cae1d`。
2. 执行 `git fetch C:\002START\ww-parallel\lane-casttypes parallel/casttypes`，`FETCH_HEAD` 实测为 `78dd5f2f4ebc298c670d6978f5128e5953c10b2f`。
3. 执行 `git cherry-pick 78dd5f2f4ebc298c670d6978f5128e5953c10b2f`。
4. 冲突共 2 个文件：
   - `_memory\MEMORY.md`：主库 J-71 集成记录、parallel/j71 结案记录与 lane casttypes 结案记录相邻插入。按语义解决为**三条全文全部保留**。
   - `_memory\WORKLOG.md`：本会话认领行、J-71 完成行与 lane casttypes 完成行相邻插入。按语义解决为**三条全文全部保留**。
5. 冲突标记清除后继续，得到集成提交 `8d42dc9`。lane 的 98 §71 原文保留；本集成另落 **98 §72** 与 **112 §7.162**，无撞号。

## 3. 改动边界核验

以集成前 `38923999` 为对照，用 Node `vm` 加载生产件 `data\角色-技能.js` 前后快照并逐技能比较：

| 核验项 | 实测 |
|---|---:|
| 技能总数 | 1351 |
| 既有显式 `castTypes` | 451 |
| 新增显式 `castTypes` | 891 |
| 治理后显式 `castTypes` | 1342 |
| 删除/修改既有 `castTypes` | 0 / 0 |
| 去掉 `castTypes` 后仍有变化的技能条目 | 0 |
| 角色键集合、技能 code/顺序变化 | 0 |

`data\角色-技能.js` 实测 SHA-256：`3852966ff5d954a2e4b9507c262af806c4154eef618e7ef39726706af0672810`；1,027,016 B；CRLF 0。

```text
git diff --stat 38923999c039743eb82b3d72c84b462f75df84c4 -- 鸣潮伤害模拟器.html ui-v2
# 空输出，exit 0
```

`data\角色-技能.js`、`_work\parallel-lane-casttypes.md`、`机制交流\98-近似机制清单.md` 与 lane tip 逐字节相同；`_scripts\test-engine.mjs` 对 lane tip 仅保留主库 J-71 的 C680 锚点维修（+3/−2），C696 本体未改。

## 4. C680 与 C696

- **C680 保留主库修复**：`RotationView.vue` 已无 `card-mode-tag`，当前 `AxisRowCard.vue` 含该锚点；测试读取 `rowCardSrc`，五组判据其余部分未改。集成后 C680 五组全 `true`。
- **C696 原样合入**：覆盖 1342/1351、缺失恰为留空 7 + 待证据 2、42 条精确值、维里奈 z02「施放重击/伤害普攻」分歧，以及摘补值/填留空/填待证据/改精确值四发内存反向。集成后 C696 全绿。
- `node --check _scripts\test-engine.mjs`：exit 0。

## 5. 五闸实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\casttypes-integration\`

| 闸 | 命令 | 退出码 | 实测末行/摘要 |
|---|---|---:|---|
| test-engine | `node _scripts\test-engine.mjs` | 0 | `全部通过 (692 项)`；C680 PASS、C696 PASS |
| baseline-run | `node _scripts\baseline-run.mjs` | 0 | `汇总：1239/1239 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；`结论：✓ 全绿` |
| schema-check | `node _scripts\schema-check.mjs` | 0 | `S3：H 0 ｜ W 72`；`S4：H 0 ｜ W 1`；`S5：H 0 ｜ W 0`；`结论：结构契约通过` |
| phase-fields | `node _scripts\phase-fields.mjs` | 0 | `RESULT: PASS —— 踩点 0 条`；现存 463 条 rules（含通用块 14 条） |
| migrate-fingerprint | `node _scripts\migrate-fingerprint.mjs --archive-out _backup\casttypes\post\fp-archive-casttypes.json --archive-tag casttypes --vs-archive _backup\fieldpos\post\fp-archive-fieldpos.json` | 0 | `合计：命中 4233 行（阈值 \|Δ\| < 1e-9）｜差异 0 行`；`结论：逐位等价 ✅` |

baseline-run 闸0：60 角色卡 / 413 轴卡（输出轴 409 + 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1；文件面 473 个全部在位、全部可解析。闸1b 三处逐字相等；闸1c verified 144；闸2 19/19。

## 6. 四条 KPI

| KPI | 集成前 | 集成后 | 差额 |
|---|---:|---:|---:|
| `plan_jin` | 1,091,341 | 1,091,341 | 0 |
| `plan_zanfei` | 2,319,469 | 2,319,469 | 0 |
| 赞菲光参考轴 | 5,495,161 | 5,495,161 | 0 |
| 今折守参考轴 | 3,761,131 | 3,761,131 | 0 |

C5、C641 与 baseline-run 闸1b 的实测读数一致；无卡重锁、无 baseline 生成件改动。

## 7. 指纹存档与 0 差异归因

新档：`C:\002START\鸣潮伤害模拟器2\_backup\casttypes\post\fp-archive-casttypes.json`

- tag：`casttypes`
- git：`8d42dc9`
- htmlSha：`3f3576aed7decbc32a84332c43e94a5e6eaa75ff7ade2f8db0102bf42f89e684`
- 大小：2,735,884 B
- SHA-256：`7dc80885e54396f39a2e0d43ef1a6377c06d74636b38a5207bff2f197b7352fb`
- 与 `_backup\fieldpos\post\fp-archive-fieldpos.json`：`axes` 逐字节相同；排除 `tag/at/git` 后顶层差异 0。

本次 0 差异是**真等价**，不是条件不达：891 条新增中 890 条填值等于引擎原回落 `[sd.type]`，有效 `castTypes` 逐位不变；唯一真分歧维里奈 z02 不在任何轴卡/指纹轴中使用。lane 报告实测指纹中 2351 行 / 423 个技能正是本批新填技能，属于真实覆盖。`_backup` 被 gitignore，档只落盘不入库。

## 8. 登记、边界与未完成项

- `DATA_APPROX` **+0/−0**（仍 27 / wired 13）；本批是字段治理，不是近似机制。
- 无新增 J；98 §71 的两条待证据（丽贝卡 `z31b`、露西 `r11b`）继续保留，不猜。
- 引擎 HTML、`ui-v2/` 零改动；未跑 UI 测试，未构建 dist。
- 按派单未跑 verify-all、两档回归、domtest。
- 未推送；`_export/`、`ui-v2.zip` 保持既有未跟踪状态，未暂存、未提交。
- 本批集成未完成项：**无**。两条待证据属于 lane 已登记的外部证据缺口，不阻塞本次集成。

## 9. 材料

- 集成报告：`C:\002START\鸣潮伤害模拟器2\_work\casttypes-integration.md`
- lane 报告：`C:\002START\鸣潮伤害模拟器2\_work\parallel-lane-casttypes.md`
- 五闸日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\casttypes-integration\`
- 指纹档：`C:\002START\鸣潮伤害模拟器2\_backup\casttypes\post\fp-archive-casttypes.json`
- 登记：98 §71 / §72；112 §7.162；WORKLOG / MEMORY。
