# B1c 统一资源模型集成验收报告

> 执行日期：2026-12-11
> 主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1c`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-model-b1c\_work\dmg-res-model-b1c.md`
> 本报告：`C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1c-integration.md`

---

## 1. 结论

| 项目 | 结果 |
|---|---|
| 主库起点 | `fa121934a5d22bc95055e35b52d30b9a5f8a01a2` |
| 来源提交 | `1a7d5cbcb7c2cb465cefda22e726faf07f6aee0f` |
| 主库合入提交 | `93d9c08fd30ceeafe874f4355c6b2bbcf986a5fd` |
| cherry-pick | 成功，无冲突 |
| schema 自检 | **67/67** |
| adapter 自检 | **36/36** |
| 定向单测 | **43/43** |
| adapter dry-run | **预期 exit 1**；`errors=0`、`violations=3`、`unmapped=478`、`blocksB1c=23`、`reconcile mismatches=0` |
| 生产数据 | 两份关键数据文件 SHA-256 前后不变 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过** |
| build / 受限档 | 按派单未运行 |
| 推送 | 未推送 |

一句话：B1c 的 schema v2 与适配器扩展已无冲突合入主库，指定检查、dry-run 预期和完整九闸均符合派单；剩余 23 条全部是 B1d 待裁项，不是未映射或歧义残留。

---

## 2. 提交映射与边界

| 项 | 来源克隆 | 主库 |
|---|---|---|
| 提交 | `1a7d5cbcb7c2cb465cefda22e726faf07f6aee0f` | `93d9c08fd30ceeafe874f4355c6b2bbcf986a5fd` |
| 父提交 | `997fa532`（来源 lane 基点） | `fa121934a5d22bc95055e35b52d30b9a5f8a01a2`（主库起点） |
| 标题 | `feat(res-model): B1c schema v2 + adapter extension (writes/gate/icd/stack dur/buff/anyChr/resGain/generic/manualFields)` | 同左 |
| 改动规模 | 5 files changed, 3992 insertions(+), 2098 deletions(-) | 同左 |

主库首次直接 cherry-pick 时对象库尚无来源提交，Git 报 `fatal: bad revision '1a7d5cbc'`，未产生冲突或工作树改动。随后仅从指定本地克隆 fetch 该提交对象，未配置远程、未推送；重试 cherry-pick 成功。

合入提交只含以下 5 个显式路径：

1. `_scripts/resource-model-schema.mjs`
2. `_scripts/resource-model-schema.test.mjs`
3. `_scripts/resource-model-adapter.mjs`
4. `_scripts/resource-model-adapter.test.mjs`
5. `_work/dmg-res-model-b1c.md`

未改 `data/`、引擎或 UI；未运行 build；未使用 `git add -A`；未推送。

---

## 3. 指定检查

以下命令均在 `C:\002START\鸣潮伤害模拟器2` 实跑。

| 命令 | exit | 实测结果 |
|---|---:|---|
| `node --check _scripts/resource-model-schema.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `[resource-model-schema:selftest] PASS cases=67 failed=0` |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `[resource-model-adapter:selftest] PASS cases=36 failed=0` |
| `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 43 / pass 43 / fail 0 / skipped 0` |
| `node _scripts/schema-check.mjs` | 0 | `S3：H 0 ｜ W 71`、`S4：H 0 ｜ W 1`、`结论：结构契约通过` |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`、`errors=0`、`warnings=0`、`passedChecks=29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `ok=true`、`violations=0` |
| `git diff --check` | 0 | 无空白错误 |

---

## 4. adapter dry-run 验收

命令：

```powershell
node _scripts/resource-model-adapter.mjs --dry-run
```

预期且实测 **exit 1**。末行原文：

```text
[resource-model-adapter] FAIL 角色 55（失败 0）通用块 7（成包 4）resources=264+7 stateWrites=345+4 sources=149 consumers=93 passives=35 anomalies=11 windows=33 axisInputs=22 manualFields=2 resGain=1 kinds=count:104/energy:3/flag:34/form:52/internal:3/stack:41/window:34 unmapped=478 blocksB1c=23 errors=0 violations=3
```

| 指标 | 预期 | 实测 |
|---|---:|---:|
| exit | 1 | 1 |
| `errors` | 0 | 0 |
| `violations` | 3 | 3 |
| `unmapped` | 478 | 478 |
| `blocksB1c` | 23 | 23 |
| `reconcile.ok` | true | true |
| `reconcile.mismatches` | 0 | 0 |
| 对账检查数 | 15 | 15，全部 `diff=0` |

3 条 violation 均为景燃 `lx` 的 flag 数值写：`rules[11]=1`、`rules[12]=1`、`rules[15]=0`。按派单未改生产数据，登记为 `flag.numericWrite`（`nature=data-defect`），不计入 `blocksB1c`。

### 4.1 数据哈希

| 文件 | dry-run 前 SHA-256 | dry-run 后 SHA-256 | 结果 |
|---|---|---|---|
| `C:\002START\鸣潮伤害模拟器2\data\机制-状态.js` | `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8` | `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8` | 不变 |
| `C:\002START\鸣潮伤害模拟器2\data\枚举-乘区.js` | `1967B8BCE4D98A25BB3032A2BB537D1FCF6D2A0CB22C988A7882C632A46EAB8B` | `1967B8BCE4D98A25BB3032A2BB537D1FCF6D2A0CB22C988A7882C632A46EAB8B` | 不变 |

dry-run 产物只落 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\`。

---

## 5. B1d 剩余 23 条分类

机器口径来自 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\gaps.json`。23 条全部为 `nature=pending`；无 `unmapped` / `ambiguous` 阻断残留。

| 类别 | 条数 | 性质 | 处置方向 |
|---|---:|---|---|
| `window.partial` | 19 | 已按 `form.role="window"` + `StateWriteDef` 建模，只差 `WindowDef` 糖 | 裁定窗口哨兵、表达式时长与轴级开窗写点 |
| `targetScoped.nonNumeric` | 3 | 模型 F3 只对数值资源分桶，引擎 `st.tres` 对时刻戳/flag 也按目标记账 | 按 W-20 统一口径 |
| `passive.legacyProse` | 1 | 卡提希娅·决意旧 `passive` 只有散文 | 按原文裁 `threshold/per/zone` 后构造 `PassiveDef` |
| **合计** | **23** | **全部 pending** | **B1d 待裁** |

### 5.1 `window.partial`（19 条）

| # | 资源 | 待裁原因 |
|---:|---|---|
| 1 | `凌阳.xing` | 开窗时长是表达式 `t + (t <= res.sfx ? 10 : 5)`，`WindowDef.opens[].dur` 当前只收正数 |
| 2 | `吟霖.c6win` | `init:0`，0 会让“未开窗”看起来像窗内 |
| 3 | `安可.winUntil` | `init:0` |
| 4 | `尤诺.until` | `init:0` |
| 5 | `尤诺.domain` | `init:0` |
| 6 | `弗洛洛.cmdUntil` | `init` 是轴级表达式，且没有开窗写点；窗口起点由轴级输入决定 |
| 7 | `心.chilingUntil` | `init:0` |
| 8 | `心.chilingArm` | 没有开窗写点，起点由 `init` 表达式决定 |
| 9 | `爱弥斯.aimUntil` | `init:0` |
| 10 | `秋水.mist` | `init:0` |
| 11 | `穗穗.xwUntil` | `init:0` |
| 12 | `莫特斐.mtWin` | `init:0`，且开窗时长是 `t + (chain >= 4 ? 17 : 10)` |
| 13 | `达妮娅.bbfsUntil` | `init:0` |
| 14 | `达妮娅.entropyUntil` | `init:0` |
| 15 | `达妮娅.jxUntil` | `init:0` |
| 16 | `达妮娅.jianUntil` | `init:0` |
| 17 | `锁暝.jinsuo` | `init:0` |
| 18 | `锁暝.xieqi` | `init:0` |
| 19 | `锁暝.outroWin` | `init:0` |

归类：16 条为 `init:0`（其中 `莫特斐.mtWin` 同时带表达式时长）；`凌阳.xing` 为纯表达式时长；`弗洛洛.cmdUntil` 为轴级 `init` 表达式且无开窗写点；`心.chilingArm` 为无开窗写点。

### 5.2 `targetScoped.nonNumeric`（3 条）

| # | 资源 | kind | 待裁原因 |
|---:|---|---|---|
| 1 | `千咲.jiaoUntil` | window | F3 只对数值资源分桶；引擎 `_set` 对时刻戳也走 `st.tres` |
| 2 | `千咲.c1FixDone` | flag | F3 只对数值资源分桶；引擎 `_set` 对 flag 也走 `st.tres` |
| 3 | `千咲.c1FixAt` | form | F3 只对数值资源分桶；引擎 `_set` 对时刻戳也走 `st.tres` |

### 5.3 `passive.legacyProse`（1 条）

| # | 资源 | 待裁原因 |
|---:|---|---|
| 1 | `卡提希娅.决意` | 旧 `passive` 只有 `{what, kind}` 散文，缺 `threshold/per/zone`，不能构造 `PassiveDef` |

### 5.4 已知数据卫生（3 条，不计入 23）

景燃 `lx` 的 `rules[11]/[12]/[15]` 把 flag 写成 `1/1/0`。B1d 首步建议改为 `true/true/false`；引擎 `_set` 对 flag 走 `!!v`，预期运行时逐位等价，dry-run 的 `violations` 应归 0、exit 应归 0。

---

## 6. 最终九闸

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-model-b1c-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

实测 exit 0，汇总 **9 项：9 通过 / 0 失败 / 0 跳过**。

| 闸 | 结果 | 实测读数 |
|---|---|---|
| `fingerprint` | PASS | 4233 行 / 差异 0 / exit 0 |
| `vs-archive` | PASS | 差异 0 / exit 0；显式使用 `fp-archive-agent-text-final.json` |
| `baseline-run` | PASS | 1245/1245 / exit 0；闸0 ✓；闸2 19/19 |
| `test-engine` | PASS | 739 项 / exit 0 |
| `schema-check` | PASS | H=0 / W 72（S3 71 / S4 1）/ exit 0 |
| `audit-duplicates` | PASS | ⑥=0 / ⑦=0 / exit 0 |
| `audit-role-branches --strict` | PASS | 真分支 0 处 / exit 0 |
| `phase-fields` | PASS | 踩点 0 条 / exit 0 |
| `domtest` | PASS | 9/9 支 / 失败 0 / exit 0 |

`test-engine@sandbox` 在 `skipLedger` 中固定登记为 SKIP，`countsAsPass=false`，因此不计入九闸通过数；按派单不运行独立受限档。最终 `summary.json` 的 `SKIP=0`，`skipLedger=1`。

证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1c-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1c-integration\metrics.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1c-integration\11-verify-all.log`

---

## 7. 工作树与提交纪律

主库开工时只有既有未跟踪项，无 tracked 改动：

- `_export/`
- `ui-v2.zip`
- `技能草稿/`
- `机制交流/117-爱弥斯机制全覆盖描述.md`

本次文档收尾只暂存以下显式路径：

1. `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
2. `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1c-integration.md`

既有未跟踪项保持原样，不暂存、不提交；未使用 `git add -A`；未推送。代码合入提交 `93d9c08f` 与文档收尾提交分开，文档提交哈希以 `git log -1` 为准。

---

## 8. 其他证据路径

- 指定检查日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1c-integration\`
- dry-run 原始输出：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1c-integration\10-adapter-dry-run.log`
- dry-run 汇总：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\summary.json`
- dry-run 对账：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\reconcile.json`
- B1d 缺口：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\gaps.json`
