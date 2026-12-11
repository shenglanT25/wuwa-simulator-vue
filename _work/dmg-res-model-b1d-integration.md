# B1d 伤害资源统一模型集成验收报告

> 执行日期：2026-12-11
> 主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1d`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-model-b1d\_work\dmg-res-model-b1d.md`
> 本报告：`C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1d-integration.md`

---

## 1. 结论

| 项目 | 结果 |
|---|---|
| 主库起点 | `c211f35d61a19987fbb4b77034afa1524824be0b` |
| 来源提交 | `2615bee06f41ebef55e775507ce2cae402b7285e`、`3f029fee8b0109b5f8ac1864de868a95e9d0fcc9` |
| 主库合入提交 | `6f017fe1895b6ae268f4a6ac43341f97409f47cc`、`f4d7b779288681fdda5dbee88eaf975d92037d55` |
| cherry-pick | 按序成功，无冲突 |
| schema 自检 | **79/79** |
| adapter 自检 | **41/41** |
| 定向单测 | **45/45** |
| flag 数据卫生 | 景燃 `lx` 仅 3 行 `1/1/0 → true/true/false`；引擎、C532、基线三层等价 |
| `test-engine` | **739 项全部通过** |
| `baseline-run` | **1245/1245 通过**；verified 漂移 0、pending 漂移 0、exempt 1 |
| adapter dry-run | **预期 exit 1**；`errors=0`、`violations=0`、`unmapped=454`、`blocksB1c=1`、`reconcile mismatches=0` |
| dry-run 唯一剩余 | `心.chilingArm` 的引擎内联开窗点 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过** |
| build / 受限档 | 按派单未运行 |
| 推送 | 未推送 |

一句话：B1d 的 23 条阻塞与 flag 数据卫生已按序合入主库；指定检查、dry-run 预期和完整九闸均符合派单，唯一剩余项已明确保留为 `心.chilingArm` 的引擎内联开窗待迁移缺口。

---

## 2. 提交映射与边界

| 顺序 | 来源克隆 | 主库 | 标题 |
|---:|---|---|---|
| 1 | `2615bee06f41ebef55e775507ce2cae402b7285e` | `6f017fe1895b6ae268f4a6ac43341f97409f47cc` | `feat(res-model): B1d close 23 blocks (window init sentinel/dur expr/fromInit, W-20 per-target bucket all kinds, passive prose adjudication, 景燃 lx flag bool)` |
| 2 | `3f029fee8b0109b5f8ac1864de868a95e9d0fcc9` | `f4d7b779288681fdda5dbee88eaf975d92037d55` | `docs(res-model): B1d report (23 items itemised, 1 remaining pending, dry-run before/after)` |

两笔来源提交的父链起点均为 `c211f35d61a19987fbb4b77034afa1524824be0b`，与主库派发起点一致。

主库首次直接 cherry-pick 时对象库尚无来源提交，Git 报 `fatal: bad revision '2615bee0'`，未产生冲突或工作树改动。随后仅从指定本地克隆 fetch `parallel/dmg-res-model-b1d` 分支对象，未配置远程、未推送；按序重试两笔 cherry-pick 均成功。

第一笔主库提交包含 6 个显式路径：

1. `_memory/ADR.md`
2. `_scripts/resource-model-adapter.mjs`
3. `_scripts/resource-model-adapter.test.mjs`
4. `_scripts/resource-model-schema.mjs`
5. `_scripts/resource-model-schema.test.mjs`
6. `data/机制-状态.js`

第二笔主库提交仅新增来源报告 `_work/dmg-res-model-b1d.md`。本集成报告与 WORKLOG 由文档收尾提交单独落盘。

---

## 3. 指定检查

以下命令均在 `C:\002START\鸣潮伤害模拟器2` 实跑。

| 命令 | exit | 实测结果 |
|---|---:|---|
| `node --check _scripts/resource-model-schema.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `[resource-model-schema:selftest] PASS cases=79 failed=0` |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `[resource-model-adapter:selftest] PASS cases=41 failed=0` |
| `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 45 / pass 45 / fail 0 / skipped 0` |
| `node _scripts/schema-check.mjs` | 0 | `S3：H 0 ｜ W 71`、`S4：H 0 ｜ W 1`、`结论：结构契约通过` |
| `node _scripts/test-engine.mjs` | 0 | `全部通过 (739 项)` |
| `node _scripts/baseline-run.mjs` | 0 | `1245/1245 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；`结论：✓ 全绿` |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`、`errors=0`、`warnings=0`、`passedChecks=29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `ok=true`、`violations=0` |
| `git diff --check` | 0 | 无空白错误 |

`baseline-run` 关键读数：

- 闸0：60 角色卡 / 420 轴卡（输出轴 416 / 预设方案 4）/ 单技能 295 / 对比 181 / 注入 288 / exempt 1，六项与 manifest 逐项相等。
- 闸1b：`plan_jin=1134033`、`plan_zanfei=2496994` 在 C5 常量、预设卡、manifest 三处逐字相等。
- 闸2：19/19 类反向自证全部被抓到。

---

## 4. flag 等价性（景燃 `lx`）

生产数据差异仅 `data\机制-状态.js` 3 行：

```diff
- set: { lx: 1 }
+ set: { lx: true }

- set: { lx: 1 }
+ set: { lx: true }

- gain: { gh: 15 }, set: { lx: 0 }
+ gain: { gh: 15 }, set: { lx: false }
```

等价性证据：

1. **引擎按构造等价**：`鸣潮伤害模拟器.html:6273` 的 `_set` 对 flag 走 `isFlag ? (_lk ? false : !!v) : ...`，因此 `!!1 === true`、`!!0 === false`。
2. **没有数值比较旁路**：`data/*.js` 与 HTML 中未检出 `res.lx` 的 `=== / !== / == / != / > / <` 数值比较；`res.lx` 只作真值门使用。
3. **真实派发路径可鉴别**：`test-engine` 的 C532 在 `lx.flag=true` 下通过，队友获盾档倍率 `1.095861`、`Δgh=[18]`（自身 +1、队友 +2、敛神 +15），反向 `Mech.onShield=noop` 后归 `1.000000`，还原复绿。
4. **基线逐位不动**：`test-engine` 739 项、`baseline-run` 1245/1245 全过，verified/pending 漂移均 0；C5 两值 `1134033` / `2496994` 未重锁。
5. **模型侧收益**：3 条数值写从 `flag.numericWrite` 违规转为合法 `StateWriteDef`；`stateWrites` 由 `345+4` 增至 `348+4`，`violations` 由 3 归 0，`unmapped` 由 478 降至 454。

`data\机制-状态.js` 当前 SHA-256：`7E1BC9F26A6806117B68F0B744F61F5662EC8F89F05749106513299782D7E924`。

---

## 5. adapter dry-run 验收

命令：

```powershell
node _scripts/resource-model-adapter.mjs --dry-run
```

预期且实测 **exit 1**。末行原文：

```text
[resource-model-adapter] FAIL 角色 55（失败 0）通用块 7（成包 4）resources=264+7 stateWrites=348+4 sources=149 consumers=93 passives=35 anomalies=11 windows=51 axisInputs=22 manualFields=2 resGain=1 kinds=count:104/energy:3/flag:34/form:34/internal:3/stack:41/window:52 unmapped=454 blocksB1c=1 errors=0 violations=0
```

| 指标 | 预期 | 实测 |
|---|---:|---:|
| exit | 1 | 1 |
| `errors` | 0 | 0 |
| `violations` | 0 | 0 |
| `unmapped` | 454 | 454 |
| `blocksB1c` | 1 | 1 |
| `reconcile.ok` | true | true |
| `reconcile.mismatches` | 0 | 0 |
| 对账检查数 | 15 | 15，全部 `diff=0` |

窗口汇总：`candidates=53 / promoted=52 / partial=1 / fromInit=1 / exprDur=2 / normalizedInit=16`。

### 5.1 唯一剩余

`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\gaps.json` 只剩一组一条：

```json
{
  "code": "window.partial",
  "n": 1,
  "nature": "pending",
  "at": "心.chilingArm",
  "reasons": [
    "开窗写点不在数据层（init 是常量哨兵 = 窗不靠 init 打开；开窗在引擎内联/尚未迁移）"
  ]
}
```

该资源已有两条关窗写点，但开窗发生在 `鸣潮伤害模拟器.html` 的 `_consumeArm()` 内联逻辑中；不能冒用 `open.fromInit`，否则会把常量哨兵伪写成开窗来源。本批保留待裁，不静默丢弃。

---

## 6. 最终九闸

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-model-b1d-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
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

`test-engine@sandbox` 在 `skipLedger` 中固定登记为 SKIP，`countsAsPass=false`，不计入九闸通过数；按派单未运行独立受限档。最终 `summary.json` 的 `SKIP=0`，`skipLedger=1`。

证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1d-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1d-integration\metrics.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1d-integration\13-verify-all-console.log`

---

## 7. 工作树与提交纪律

主库开工时只有既有未跟踪项，无 tracked 改动：

- `_export/`
- `ui-v2.zip`
- `技能草稿/`
- `机制交流/117-爱弥斯机制全覆盖描述.md`

本次文档收尾只暂存以下显式路径：

1. `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
2. `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1d-integration.md`

既有未跟踪项保持原样，不暂存、不提交；未使用 `git add -A`；未运行 build；未运行独立受限档；未推送。

---

## 8. B1e 建议

1. **`init:0 → -99` 随数据迁移落地**：16 条归一中，7 条读者使用 `t <= res.x`。先改数据再立即跑 `baseline-run` + `test-engine`，重点核 `秋水.mist`、`莫特斐.mtWin` 的 t=0 首拍；若出现真实数字差，逐条归因，不顺手改期望。
2. **弗洛洛 `cmdUntil`**：迁移为 `init:{mode:"expr"}` + `open:{fromInit:true}`，补“谢幕 / 切回弗洛洛提前结束”成对卡。
3. **心 `chilingArm`**：推荐把 `_consumeArm()` 的开窗搬进数据规则，同时处理 `chilingGainSec` 秒桶与 `chilingNext` 排程；只搬 `chilingArm` 会与 `_consumePush` 脱节。迁移完成后 dry-run 应达到 `blocksB1c=0`。
4. **卡提希娅 `决意` 散文**：降级为指向 `stack.决意层` 的 note；若要构造真 `PassiveDef`，先新增 `kind:"step"` 原语，避免与现有 `stack.buff` 双算。
5. **W-20 数据侧**：赞妮【烈阳余烬】的 `targetScoped` 属 A 类改数字，放 B0 缺陷批；模型侧已就绪。
6. **UI/账本**：按目标查看资源时不要再按 kind 过滤，flag/时刻戳与数值资源一样使用 `st.tres` 分箱。
7. **收口判据**：B1e 报告贴 `windows.json.summary.partial=0` 与 `blocksB1c=0`，届时 dry-run exit 0 才有完整收口意义。

---

## 9. 其他证据路径

- 指定检查日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1d-integration\`
- dry-run 原始输出：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1d-integration\12-adapter-dry-run.log`
- dry-run 汇总：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\summary.json`
- dry-run 对账：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\reconcile.json`
- dry-run 缺口：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun\gaps.json`
- 九闸日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1d-integration\`
