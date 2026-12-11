# dmg-res-g4-integration · 缺失资源 G4 批（景燃/灯灯/琳奈/莫特斐）合入与验收

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-g4`（分支 `parallel/dmg-res-g4`）
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | 主库起点 `86e9e4c0`（卡卡罗 C3 集成档）；来源 `87c02bdd` → 主库 `beac8fd2`，**有冲突、已按派单口径解决** |
| 冲突文件 | 3 个（`_scripts/test-engine.mjs`、`_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js`）；`data/机制-状态.js`、`ui-v2/tests/resourceModelRuntime.test.js` 自动合并无冲突 |
| C 号重映射 | G4 四条断言 `C750–C753` → **`C754–C757`**；主库 `C750/C751`（卡卡罗 C3 读者 + 覆盖卡契约）原样保留 |
| 数据增量 | **9 资源 / 21 规则 / 5 轴行字段（5 条默认满值 + 1 条手填起手 0）/ 5 轴级输入（默认 0）**；`DATA_STATES` 56→57（灯灯首块），全库规则 569→590 |
| 模型包 / 准入 | 角色包 **52→53**、资源 **273→282**、准入 **282 supported / 0 blocked**；冻结件 sha256 `381a73cf…bd895`，`--check` PASS |
| 指定检查 | `test-engine` **752/752**；`baseline-run` **1251/1251**；`ui-v2 npm test` **452/452**；schema **H=0/W=72**；runtime **422 轴 / 差异 0**；默认臂=显式关闭臂 **422 / 0 差异**；selftest **7/7 / 264 轴** |
| 数字归因 | **0 数字变动**：9 条资源均无乘区读者，只进资源账本与诊断 ⇒ baseline 1251/1251、指纹 4233 行 0 差异、422 轴 0 差异 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（`skipLedger` 1：固定 `test-engine@sandbox`，按派单不计 PASS） |
| dist | `ui-v2/dist/index.html`：**3,758,358 B**／SHA-256 `6b2a2dd78b1fdf5329948d6be5812f1069f1c37ad97f092ae47e44e2dddc278a`／SW `6b2a2dd78b1f` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,758,358 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 指纹档 | 归档 `_scripts/fingerprint/archive/fp-archive-agent-text-final.json` **无需重写**（与本轮 0 差异，仍为卡卡罗档 sha256 `4d22d2e1…b589e2`） |

---

## 2. 提交映射与现场

| 阶段 | 提交 / 状态 |
|---|---|
| 主库起点 | `86e9e4c03d4af88ceb5c9c8fc182f3cb50913c41`（卡卡罗 C3 集成 + 指纹刷新） |
| 来源提交 | `87c02bddee06099d319e345b0ede3935a0a09007`（基于 `57c264cc`，即卡卡罗批之前的主库） |
| 取对象 | 主库本地 `git fetch` 来源克隆后 cherry-pick（来源克隆未改动） |
| cherry-pick 结果 | `beac8fd2`（提交正文追加「主库集成」段，记录重编号与重生成口径） |
| 冲突 | 3 个文件，见 §3 |
| 推送 | 未推送 |

---

## 3. 冲突处理（逐文件）

| 文件 | 冲突形态 | 处置 |
|---|---|---|
| `_scripts/test-engine.mjs` | 单一冲突块：来源把 G4 四条断言插在 `C749` 之后，主库同一位置已有卡卡罗 `C750/C751` | 保留主库 `C750`（C3 窗读者）/`C751`（C3+蜃境覆盖卡契约）全文，把 G4 四条整体后移并**重编号**（见 §4）；变量 `c750–c753/n750–n753` 同步改为 `c754–c757/n754–n757`，块首注释 `C750–C753` 改 `C754–C757`；其余 hunk（`FULL_KEYS`、`C416` 轴键清单、`C743/C744` 计数）自动合并 |
| `data/机制-状态.js` | 自动合并成功（两侧改的是不同角色块） | 逐项回核：卡卡罗 C3 规则（`chainMin:3` + `if:"t <= res.kkSAUntil"`）与 G4 四角色块（景燃 `炁`、灯灯首块、琳奈三资源、莫特斐怒气/窗）**同时在场**；`DATA_STATES` 56→57、规则 569→590、四角色规则增量为 +3/+8/+5/+5=21，与来源报告一致 |
| `_scripts/resource-model-admission.json` | 生成件冲突 | **不手改**：取主库侧占位后按合并后数据 `--admission --write` 重冻结（282/282/0） |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件冲突 | **不手改**：`node ui-v2/build/resourceModelPackages.js --write` 按合并后数据重生成（635,644 B，幂等 `changed` 由 `--check` 守） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 自动合并（来源只改计数与说明） | 保留来源改法（53 包 / 282 资源 / 282 准入），与合并后生产包实测一致 |
| `_memory/WORKLOG.md` | 来源**未改** WORKLOG（lane 明确不改） | 主库历史保留：本会话追加认领行与摘要，并压缩各已完成行的流程套话（「指定检查、九闸终验、两地址字节核验…」→ 简写）以守住 ACTIVE-SIZE 30,720 B（30,712→30,605 B）；**未删任何一行、未改任何提交号/读数** |

> 生成物纪律：admission 冻结件与内联包都是**从合并后 `data/` 重算**的结果，没有手工调数字；`resource-model-runtime-verify.mjs --admission --check` 与 `resourceModelPackages.js --check`（C744）双双守漂移。

---

## 4. C 号重映射

| 来源编号 | 主库编号 | 断言名（短名） | 关键读数 |
|---|---|---|---|
| `C750` | **`C754`** | 景燃炁300（上限·满值·显式0·六来源·消耗min·W-01·反向） | 声明 `[300,300]`、轴行 `["qi",300,300]`；生成 50×4 / 100×5 / r1 200；三连夹 300；z01 满→0、0→0；W-01 伤害逐位同；摘 gain⇒0、摘 take⇒300 |
| `C751` | **`C755`** | 灯灯黄/红灯光能100（未知量轴级输入·模式分支清空·W-01·反向） | 黄/红 `[[100,100],[100,100]]`、`gen:unknown`；未知量 0 / 填 7/9 ⇒ 7/9；黄灯 e11→延1 ⇒ 黄 0/红 100、红灯 e01→延1 ⇒ 黄 100/红 0；三条反向均逐字节还原 |
| `C752` | **`C756`** | 琳奈溢彩120/流光120(360)/本色3（变1+100·1/3消耗·清空·W-01·反向） | 溢彩变1 +100、双变1 夹 120、灵感碰撞清 0；流光 40−40=0 / 120−40=80 / 6 链 360−120=240；本色 +1/三段 3/视觉冲击 −3 |
| `C753` | **`C757`** | 莫特斐怒气100（未知量轴级输入·5秒窗·怒火赋格清空·W-01·反向） | e01@1 ⇒ 窗 6；窗内 t=3 27（10+10+7）/ 窗外 t=7 20（10+10）；e11 清空；摘窗⇒[20,−1]、摘 take⇒100 |

主库 `C750`（卡卡罗 C3 窗读者）与 `C751`（C3/蜃境覆盖卡契约）在本轮实测仍全绿，未被覆盖或改名。

---

## 5. 9 资源 / 21 规则 / 轴入口

| 角色 | 资源（声明） | 新增规则 | 轴行字段 | 轴级输入（默认 0） |
|---|---|---|---|---:|
| 景燃 | 炁 `max300/init300`（+1） | +3：a03/a04/a13/a14 +50；s01/s11/e11/e31/变1 +100；z01/z11 `min(300,res.炁)`（`phase:beforeHit`）；r1 的 `gain` 扩为 `{命火:100, 炁:200}`（既有规则扩写） | `qi`（300/300） | — |
| 灯灯 | 黄灯光能 `100/100`、红灯光能 `100/100`、`ddRed`（内部 flag，init true）（+3） | +8：模式位 4（enter/fieldEnter/e01,a41→红；e11,a51→黄）+ 黄/红各 1 条 `axisVal` 生成 + 延1 按模式清当前池 2 条 | `ddH`、`ddR`（100/100） | `ddHuangHit`、`ddHongHit` |
| 琳奈 | 溢彩 `120/120`、流光 `chain>=6?360:120 / init0`、本色 `3/0`（+3） | +5：溢彩 `axisVal` 生成、变1 +100、a11/a12/a13 清空；a51–a53 `take` 1/3 上限 + 本色 +1；a31/a41 `take` 本色 3 | `yc`（120/120）、`lg`（360/0 手填） | `linYcHit` |
| 莫特斐 | 怒气 `100/100`、`mtRageUntil` 窗 `9999/-1`（+2） | +5：常态 a1–a6/空1/空2/s1 `axisVal` 生成；变1 生成；e01 `set t+5` + 生成；窗内 `if:"t <= res.mtRageUntil"` 额外生成；e11 `take all` | `nu`（100/100） | `mtNuHit`、`mtNuExtra` |

- 口径：W-01 —— 资源不足不抹技能其他后果（`min` / `all`），替换/可施放条件不建吞技能门；「单次量原文未给」一律轴级输入默认 0。
- 附带元数据修正：景燃 `appfengId` `1312 → 1212`（1312 是锁暝），0 数字影响。
- 本批**没有乘区读者**：所有条目只 `gain/take/clear/set` 资源，不写 `add/buff/vuln/mult`。

---

## 6. 模型包、准入与运行时

| 指标 | 起点 `86e9e4c0` | 合并后 | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 52 | **53** | +1（灯灯首次出包） |
| 资源条目 | 273 | **282** | +9 |
| 窗（character） | 54 | **55** | +1（`mtRageUntil`） |
| 准入 | 273/273/0 | **282/282/0** | +9 supported |
| 内联包生成件 | 608,185 B（lane 基线）→ 合并后重生成 | **635,644 B** | 与卡卡罗批合并后重算，非手写 |
| 冻结件 sha256 | `ddd9b149…06097d`（卡卡罗档） | **`381a73cfee0cbd13ad73bbb35ea21473039cc8a179116ec491c4ab449b2bd895`** | 按合并后数据重冻结，`--check` PASS |

> 冻结件哈希与来源 lane 的 `f198e81c…ec3762` 不同是预期的：主库数据多了卡卡罗 C3 读者/元数据，准入矩阵按合并后数据重算；**supported/blocked 计数与 lane 一致（282/0）**。

---

## 7. 数字归因（为什么 0 漂移）

| 事实 | 证据 |
|---|---|
| 9 条资源都不写乘区（只记账 + 真扣） | `data/机制-状态.js` 新增规则的 `why` 与 `res.*.note`；runtime 准入矩阵 `readers` 为空 |
| 景燃 r1 只多写一个资源键（`炁:200`），不改命火/窗口/伤害 | `C754` r1 = 200；baseline 景燃 4 链卡 0 漂移 |
| 灯灯首发 `DATA_STATES` 块，但引擎内 0 处内联分支，新规则无伤害写口 | baseline 灯灯 4 链卡 0 漂移；`schema-check` `DATA_STATES` 57 |
| 莫特斐 e01 只写 `mtRageUntil`，不参与既有 `mtWin/mtIcd` 协同 | `C757` 窗值 6；baseline 莫特斐 4 链卡 0 漂移 |
| 全库数字面 | `baseline-run` **1251/1251**（权威漂移 0 / 未核漂移 0 / exempt 1）；`fingerprint` **4233 行 / 差异 0**；`vs-archive` 差异 0；runtime **422 轴 / 差异 0**；默认臂=显式关闭臂 **422 / 差异 0** |

---

## 8. 指定检查结果

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（752 项）**；C750/C751（卡卡罗）与 C754–C757（G4）全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓（60 角色/426 轴）、闸1b ✓、闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 / 逐位一致 422 / 差异 0 / 准入 supported 282/282** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 / 422 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **282/282/0**；sha256 `381a73cf…bd895` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0（`ok: true`） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| `git diff --check` | 0 | 工作树无输出；本轮提交用 `git -c core.whitespace=cr-at-eol diff --check HEAD~1 HEAD` 复核 **exit 0 无输出** |

> `git diff --check` 说明（沿用来源报告 §6 的既有事实）：`data/机制-状态.js` 在索引里是 **CRLF**，仓库未设 `core.whitespace=cr-at-eol`，直接对提交用裸 `git diff --check` 会把每条新增行的 CR 报成 trailing whitespace；本批**未改行尾**（113 §8：CRLF 不得转 LF），因此按 cr-at-eol 口径复核为 0。卡卡罗 P0 提交同样如此。

---

## 9. 九闸终验

```powershell
node _scripts\verify-all.mjs --final --metrics --tag dmg-res-g4-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

结果：**9 通过 / 0 失败 / 0 跳过**，`skipLedger=1`（固定 `test-engine@sandbox`，按派单不跑独立受限档、不计 PASS），耗时 110.7 s。
证据：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-g4-integration\`（各闸 `.log`、`summary.json`、`metrics.json`）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4233 行／差异 0 |
| vs-archive | PASS｜差异 0 |
| baseline-run | PASS｜1251/1251／闸0 ✓／闸2 19/19 |
| test-engine | PASS｜752 项 |
| schema-check | PASS｜H=0／W=72（S3 71 / S4 1） |
| audit-duplicates | PASS｜⑥=0／⑦=0 |
| audit-role-branches | PASS｜真分支 0 处 |
| phase-fields | PASS｜踩点 0 条 |
| domtest | PASS｜9/9 支／失败 0 |

旧档对照：`fp-archive-agent-text-final.json` 保持卡卡罗档（3,018,929 B／sha256 `4d22d2e1…b589e2`），**本轮 0 差异故不重写**，满足「不覆盖历史证据」。

---

## 10. 构建、dist 与 8787

### 10.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,758,358 B**。
- SHA-256：**`6b2a2dd78b1fdf5329948d6be5812f1069f1c37ad97f092ae47e44e2dddc278a`**。
- `dist/sw.js` 的 `CACHE_VERSION`：**`6b2a2dd78b1f`**。

### 10.2 8787 逐字节核验

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,758,358 | `6b2a2dd78b1f…d278a` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,758,358 | `6b2a2dd78b1f…d278a` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-g4-integration\8787-verification.json`。

---

## 11. 工作树与提交边界

- cherry-pick 提交：`beac8fd2`（8 文件，+1249/−76，含来源报告 `_work/dmg-res-g4.md`）。
- 本会话另提交：`_memory/WORKLOG.md`（认领行 + 摘要；为守 ACTIVE-SIZE 上限，把各已完成行里重复的流程套话改成简写，30,712→30,605 B）、本报告 `_work/dmg-res-g4-integration.md`。
- WORKLOG 未删行：`agent-text-audit` / `agent-t3-a·b·d` / `agent-paths-final·batch1b·safe-main` / `dmg-res-model-b1b·b1e-integration` 等 26 条已完成认领的提交号、读数与报告路径全部保留，只压缩了「指定检查、九闸终验、build、8787 两地址字节核验、WORKLOG/集成报告与显式路径提交」这类重复套话。
- `ui-v2/dist/` 为构建产物，不提交；`ui-v2/node_modules` 未跟踪。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 指纹档未改（0 差异）；未推送远程。

---

## 12. 下一批建议

1. **景燃【行途】**：单开小批（池 3 层/15 秒、r1 +3、z01/z11 −1、与炁 +200 联动）——本批只接了炁，行途是唯一挡在「炁完整闭环」外的依赖。
2. **灯灯**：强光穿射段数（读延奏实际消耗量派生段数）、聚光退出计数（红 4 / 黄 6）、满光能替换门；三者都需要「模式/聚光状态位」，建议与琳奈「绮彩巡游」状态位同批设计形态位原语。
3. **琳奈**：流光每秒 ±20%、退出巡游清空、C6 巡游中变奏 +120、蓄力转换（15 溢彩→12.5% 流光/0.2 s）——同一形态位 + 时间驱动原语；完成后可撤掉 `lg` 手填入口。
4. **莫特斐**：加强音层数（1.5%/层、≤50、窗结束重置）是 A 类读者，会动数字，需单独 baseline 归因与重锁。
5. 后续批次如再撞 C 号，沿用本轮口径：**保留已合入编号、把后到批次整块顺延重编号**，并在集成报告写映射表；生成件一律「重算不手改」。