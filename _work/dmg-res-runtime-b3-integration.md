# B3 · 伤害资源统一模型运行时扩展集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点 HEAD：`7e320177ef6c1458529dbb54e7df09cf035c3de5`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b3`｜来源分支：`parallel/dmg-res-runtime-b3`
> 来源提交：`abe0035dbd6c82c07441eba46c426b0b17276869`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-runtime-b3\_work\dmg-res-runtime-b3.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| 提交映射 | 来源 `abe0035d` → 主库 `9896f17e`；cherry-pick 无冲突 |
| 合入内容 | 5 个生产/测试文件 + 来源 WORKLOG/报告；未改 `data/`、原版 HTML、基准卡、指纹与编译器/校验器 |
| 投影粒度 | **一角色一包多 pilot：11 包 / 17 pilot**（B2c 13 + B3 4）；多资源包 5 个、多 pilot 角色 5 个 |
| 读者四族 | linear｜conditional｜threshold｜获得动作触发（`resourceGain/resourceSpend`） |
| unknown / partial / 显式 0 | `AxisIn.provided(key)` 以轴级输入是否有键区分；未提供 ⇒ 默认 0、`known:false`、`partial:true`；显式 0 ⇒ `provided:true/known:true/partial:false` |
| 千咲规则 ⑥ | 真轴覆盖：击败（绞痕 + 虚湮之线）→ 解弦视界 3s → 队友命中 → 补绞痕 30s；台账 `rule 6, t=8, before 34 → after 38` |
| 可审计 | `report().flag`、`report().fingerprint`：flag 三态、每 pilot 源包 sha256、实际写规则、unknown/param/anomaly/passive/trigger 计数、FNV-1a64 摘要 |
| runtime / UI | runtime 专项 **17/17**；`ui-v2 npm test` **440/440**，fail 0 / skipped 0 |
| 引擎 / 基线 | `test-engine` **741/741**；`baseline-run` **1245/1245**，权威漂移 0、未核漂移 0、exempt 1；闸2 19/19 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 | `npm run build` exit 0，223 modules；`dist/index.html` **3,235,727 B**，较 B2c **+32,812 B** |
| dist SHA-256 | **`9ffaf143c0d8bc74aa27f98f8fcd29a2071f361de9580cbdd10d7410869f1845`** |
| SW | cache 版本 **`9ffaf143c0d8`**（新 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,235,727 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `abe0035dbd6c82c07441eba46c426b0b17276869` | `9896f17e` | `feat(res-runtime): B3 readers (linear/conditional/threshold/gain), AxisIn.provided, qianxiao rule6 axis, per-chr multi-resource packages, audit fingerprint`；7 文件，+1335/−320 |

主库起初没有来源对象，先从本地来源克隆 fetch `abe0035dbd6c82c07441eba46c426b0b17276869`，再 cherry-pick。首次因 WORKLOG 认领行的未提交改动被 Git 阻止，未发生合并冲突、未产生提交；仅暂存该认领行后重试成功，随后自动恢复认领行。真实 cherry-pick 无冲突、无手工解冲突。

保护面核对：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html`、`_scripts/baseline/`、`_scripts/fingerprint/`、`_scripts/resource-model-*.mjs` 均未进入本批 diff；构建产物 `ui-v2/dist/` 被忽略，不提交。

---

## 3. 四族读者

口径：**触发仍归引擎**（when/if/chainMin/gate/icd/phase/anyChr 由 `_steps` 调用方判定）；loader 只做「读数 + 审计」，读者只读不写回（`applied:false`，不写 buffMap、不改伤害）。时序 = 本事件第一次 `_steps` 开工那一刻（`stackStep`/`nowActive` 之后、本事件规则写入之前），故「本击叠的层不算本击」。

| 族 | 模型字段 | runtime 行为 | 不双算证据 |
|---|---|---|---|
| **linear** | `per`、`min`、`gate`、`onlySkills/onlyTypes/skillType/elemType/effect/forChr/who/presence`、`zone`、`buffRef`、`duration` | `value = per × liveN`；`min` 未达 ⇒ `active:false/minOk:false`；`gate` 与生产 `if` 同源 | `applied:false`；`engineActive` 与 `active` 逐拍对拍（`mirrorOk`），总伤逐位不变 |
| **conditional** | `value`、`gate`、`who`、`presence`、`elemType`、`scope`、`buffRef` | 条件成立 ⇒ `value = value × liveN`；`presence` 用 `env.onfield` 判 | 同上；弗洛洛 C6 四条条件读者覆盖 gate/who/presence/scope |
| **threshold** | `threshold`、`cmp`（`>=`/`>`）、`zone`、可选 `buffRef` | `reached = cmp(liveN, threshold)`；未达且输入未知 ⇒ 只报元数据 | 引擎 `if res.x >= N` 仍是唯一门；`applied:false`，伤害逐位不变 |
| **获得动作触发** | 由 `SourceDef/ConsumerDef` 落账派生，无新 PassiveDef kind | `triggers.gain/spend`：`{on, rule, t, amount, applied:false, owner:'engine'}`；计数与合计不封顶、明细封顶 200 | 只派生事件、不重放效果；引擎持有触发权 |

生产实例：linear 31 条（20 条带 min/gate/only*/forChr/who/presence 修饰、11 条纯线性）；conditional 4 条（弗洛洛 C6）；threshold 生产 0 条（adapter 把 `res.passive` 散文登记为 resolvedBy，避免与 rule 门双算），其支持面由 variant 包 + fail-closed 守；获得动作触发由 17 pilot 落账派生。

---

## 4. unknown / partial unknown / 显式 0

自构轴 `变1 · a1 · a1 · e1`，`pz=0` 起手（忌炎 c6；规则 7 = 未知来源 `jyPzGain`，规则 8 = 已知 +30）：

| 轴级输入 | `provided` | `known` | `partial` | 已知部分 `knownGained` | 未知部分 `unknownGained` | 伤害 |
|---|---:|---:|---:|---:|---:|---|
| 未提供（无键） | false | false | **true** | 30 | 0 | 基线 |
| **显式 0**（`{jyPzGain:0}`） | **true** | **true** | false | 30 | 0 | **与未提供逐位相同**（数值 0 同，元数据不同） |
| 手填 10 | true | true | false | 30 | 30（3 次 × 10） | 规则 9 的 e1 门翻转（≥30） |

- `provided` 的唯一判据 = `AxisIn.provided(key)` → `FEATURES.axisIn` 有键；不再用「值 ≠ def」猜。
- 已知部分自动算：三次运行 `knownGained` 均为 30；未提供未知量不会把已知来源一起归零。
- `param` 分支：来源改 `{mode:'param', paramKeys:['jyPzGain']}` + 异常改 `paramMissing` ⇒ `mode='param'`；默认不手填 ⇒ 0（不伪造）；手填 10 ⇒ `after [10,50,60]`；未声明的 `paramKeys:['lifeMaxPct']` ⇒ fail-closed，数字回 legacy。
- 异常只做元数据：`anomalies[].applied=false / owner='engine'`；`events/gained` 来自模型落账，不是抄声明。

---

## 5. 千咲规则 ⑥ 实轴

9 行轴（千咲 c6 / 队友菲比；A/B 双怪，A 的血量按两次伤害现算）：

| t | 事件 | 作用 |
|---:|---|---|
| 1 | 千咲 延1 | 拖曳终焉之弦窗（`xianUntil=t+20`） |
| 2 | 千咲 e11 | A 得绞痕（`jiaoUntil=32`） |
| 3 | switchTarget B | — |
| 4 | 千咲 e11 | B 得绞痕（`jiaoUntil=34`） |
| 5 | 菲比 z11 | B 附加光噪 → 虚湮之线（`qx_line_菲比`，target B） |
| 6 | switchTarget A | — |
| 7 | 菲比 z11 | A 被击败（溢出转 B）→ 规则 ⑤：`jxUntil=t+3=10`（解弦视界） |
| 8 | 菲比 z11 | 规则 ⑥（anyChr，目标 B）：`jiaoUntil=t+30=38`，真实 target 桶 |
| 20 | 菲比 z11 | 终焉窗内/外对照（窗长变异时伤害 46,294 → 41,508） |

模型台账（flag on，与 legacy 总伤/逐击逐位相同）：

```text
{"key":"jiaoUntil","rule":0,"t":2,"before":-99,"after":32}
{"key":"jiaoUntil","rule":0,"t":4,"before":-99,"after":34}
{"key":"jiaoUntil","rule":6,"t":8,"before":34,"after":38}
```

击败确实发生（`monQueue.kills` 有 A，`switches` 有 A→B），且规则 ⑥ 写点落在 target 早退分支之前。变异：规则 ⑥ 窗长 30→5（同步改 `opens[2].dur` 以过包校验）⇒ 台账 `after 13`；t=20 末击 46,294 → 41,508，总伤必降。B2c 只能由包校验/结构断言守的 ⑥ 行为缺口已闭合。

---

## 6. 多资源投影与可审计

### 6.1 多资源投影

- `resourceModelPilotPackages()` 按角色分组 → **11 包**；`bundle.resources` 只含该角色 pilot 资源，`migration.pilots[]` 与资源一一对应（键/id/kind/legacyRuleIndexes/整包 sha256）。
- 多资源包 5 个：忌炎（3）／菲比（2）／景燃（2）／千咲（2）／珂莱塔（2）；其余 6 个单资源包。
- 每 pilot 独立 `pack`（自己的 value/last/byRule/ledger/triggers）；同一 key 包内或跨包重复均整条拒绝。
- `projectPilotPackage()` 保留单 pilot 视图，B2c 的 `migration.pilot` 单条形状继续可读。

### 6.2 可审计字段

`result.resourceModelRuntime`：

| 字段 | 内容 |
|---|---|
| `flag` | `{compiled, runtime, effective}`：构建期常量 0 / 运行期输入原值 / 是否真的接管 |
| `fingerprint.algorithm` | `fnv1a64`（浏览器无 crypto；包级真值仍是源码里的 sha256） |
| `fingerprint.digest` | 16 位十六进制，对 `flag + packages[] + counts` 的 canonical JSON 求摘要 |
| `fingerprint.packages[]` | 每 pilot：`rid/sha256/ok/steps/writes/writtenRules[]`、unknown/anomaly/passive/trigger 计数与明细 |
| `fingerprint.counts` | packages/pilots/ok/steps/writes/writtenRules/unknownInputs/unknownEvents/unknownGained/knownGained/paramInputs/anomalyEvents/anomalyDeclared/passives/passiveActive/passiveMirrorBad/gainTriggers/spendTriggers |
| `packages[].writtenRules` | 实际调用 `_set` 的规则下标（去重、升序；未变异 = `[]`，强于单纯数字相同） |
| `packages[].passives[]` | 四族读数与引擎镜像：`layers/amount/value/active/known/gateOk/minOk/reached/until/windowOk/remaining/engineActive/engineWindow/mirrorOk/filter/thisTime/applied/owner/timing/atT` |
| `packages[].anomalies[]` | `events/gained/known/input{key,value,def,provided}/applied:false/owner:'engine'` |
| `packages[].triggers` | gain/spend 计数 + 明细（封顶 200） |
| `ledger[]` | 每行 `rule/t/before/after/removed/gained`，可按时刻回查 |

flag off 时 `packages=[]`、`counts` 全 0、`digest` 为常量；指纹工具比较的既有字段不受影响。

---

## 7. 指定检查

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | 0 | **17/17**，fail 0 / skipped 0 |
| 2 | `cd ui-v2 && npm test` | 0 | **440/440**，fail 0 / skipped 0 |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**；C743（11 包/17 pilot、B3 契约、六锚点、子进程 pass=17）与 C744（多资源包、kind 矩阵、跨进程逐字节）通过 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 347 / violations 0 / files 0 |
| 9 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b3-integration\`。

---

## 8. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b3-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1245/1245 / exit 0**；闸0 ✓；闸2 19/19 |
| test-engine | **741 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜77.7s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 且不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b3-integration\`（`summary.json`、`metrics.json` 与各闸原始日志）。

---

## 9. 构建、dist 与 8787

### 9.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**223 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,235,727 B**。
- SHA-256：**`9ffaf143c0d8bc74aa27f98f8fcd29a2071f361de9580cbdd10d7410869f1845`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`9ffaf143c0d8`**。
- B2c dist 为 3,202,915 B；本批增加 **32,812 B**。`dist/` 被忽略，不提交。
- 构建期内联包 `ui-v2/build/resourceModelPackagesData.js`：**89,767 B**，SHA-256 `df039ff37bd56f7787758d26524c6103f34cf7c7dd8e11924a3c6ab7d285483b`。

### 9.2 8787 逐字节核验

8787 既有服务进程 PID `15220` 持续托管 `ui-v2/dist`，每次请求读取当前 `dist/index.html`；构建后对两个地址执行完整 HTTP GET，并与本地 dist 做逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,235,727 | `9ffaf143c0d8bc74aa27f98f8fcd29a2071f361de9580cbdd10d7410869f1845` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,235,727 | `9ffaf143c0d8bc74aa27f98f8fcd29a2071f361de9580cbdd10d7410869f1845` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b3-integration\8787-verification.json`。

---

## 10. 提交与工作树

- 实现提交：**`9896f17e`**（来源 `abe0035d` 的 cherry-pick）。
- 最终文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b3-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 提交后工作树仅保留 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动。
- 未推送远程；按派单未跑独立受限档。

---

## 11. B4 建议

| # | 事项 | 现状 | B4 建议 |
|---:|---|---|---|
| 1 | 阈值读者生产实例 | loader 支持并测试，但 adapter 不为 rule 门另挂 PassiveDef（避免双算），生产包 0 条 | 从 `if res.x >= N` + 该规则 `buff` 抽只读 `PassiveDef{kind:'threshold'}`；首个样例用忌炎 e1/r1 的 ≥30 门，并过 adapter 计数与 dry-run |
| 2 | 读者修饰的逐拍真值 | onlyTypes/elemType/effect/skillType 只报声明值，真值仍由 `Engine.Buff.isActive` 判 | 若 UI 要逐拍过滤读数，把 `Engine.Buff.isActive` 结论作为只读输入接进快照，不复制规则 |
| 3 | 获得动作触发的正式实体 | 目前是 `triggers[]` 元数据（无 schema 实体） | 若 UI 要展示「获得时触发」，schema 加 `TriggerDef{on:'resourceGain'/'resourceSpend'}`，runtime 仍只读派生 |
| 4 | 缺 buffMap 档位的镜像 | `triggerBuffs` 等路径的 `hasBuff` 是 `_noBuff`，快照保留上一拍真副本 | 给 `_buffHas` 补「无 buffMap」标记，让 `engineActive` 明确报 `null` 而不是靠保留策略 |
| 5 | 多资源包体积 | 17 pilot 全量内联 89,767 B（构建产物 +~90 KB） | 扩 pilot 前先量首屏与构建体积；若需懒加载，保持构建期确定性与包 sha 不变 |
| 6 | 读者读数进 UI | 只进 `result.resourceModelRuntime` | 接行抽屉时挂 `resourceStateLedger` 行键，不建第二本账 |
| 7 | 全库 flag on 准入 | COVER 11 角色 / 25+8 条轴 | 扩到 60 角色全量 0 漂移后再谈默认切换；切换前把 flag 做成可审计设置项并纳入指纹 |
| 8 | 「未达且未知」阻塞语义 | 只做元数据（`blockingRule` 原样保留） | 接异常三选一 UI 时不动伤害；若要阻塞，先按 master §2.3 补齐 `blockingRule` 消费面 |
