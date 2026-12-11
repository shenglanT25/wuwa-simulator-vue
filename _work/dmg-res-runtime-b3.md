# B3 · 伤害资源统一模型运行时（读者四族 / unknown+provided / 千咲⑥ / 多资源包 / 可审计）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b3`
> 分支：`parallel/dmg-res-runtime-b3`（起点 `7e320177`，主库 HEAD 同点；`.git` 独立、`objects/info/alternates` 不存在）
> 依据：`ui-v2/build/resourceModelRuntimeSource.js`、`ui-v2/build/resourceModelPackages.js`、
> `_work/dmg-res-runtime-b2c-integration.md`、`_work/resource-mechanics-unified-master-2026-12-11.md`、
> `机制交流/113-新测试编写规范.md`、`data/机制-状态.js` / `鸣潮伤害模拟器.html`（生产件复核）。
> 边界：**未推送**；未跑九闸 / build / 8787；`data/`、`鸣潮伤害模拟器.html`、基准卡、指纹与编译器/校验器一位未动。

## 0. 依据缺口（如实）

派单点名的 `_work/resource-anomaly-consumption-2026-12-11.md` **在主库与克隆里都不存在**（`_work/` 全量检索无此文件；
仅 `_backup/resource-anomaly/post/fp-archive-res-anomaly.json` 是旧存档）。本批以 `_work/dmg-res-runtime-b2c.md` §4.2/§4.4、
master §2.1/§2.3/§3.5/§3.6/§3.8 与生产件（`resourceAnomalySource` 的口径）替代；异常只做元数据的边界未扩大。

## 1. 结论

| 项 | 实测 |
|---|---|
| 运行时开关 | `RESOURCE_MODEL_RUNTIME` **默认关闭**（注入源码常量 `RESOURCE_MODEL_RUNTIME_DEFAULT = 0`），本批未改 |
| 投影粒度 | **一角色一包多 pilot**：11 包 / **17 pilot**（B2c 13 + B3 4），多资源包 5 个、多 pilot 角色 5 个 |
| 读者四族 | linear（含 per/min/gate/only*/forChr/who/presence/duration）｜conditional（value+gate+who+presence）｜threshold（达阈读数，锚定生产 `if` 门）｜获得动作触发（落账派生 `resourceGain/resourceSpend`） |
| unknown / partial | `AxisIn.provided(key)` 区分**显式 0** 与**未提供**；未提供 ⇒ 默认 0、`known:false`、`partial:true`（有已知来源时）；已知部分照常算；异常只做元数据（`applied:false`） |
| 千咲规则 ⑥ | **实轴覆盖**：击败（绞痕 + 虚湮之线）→ 解弦视界 3s → 队友命中 → 补绞痕 30s；模型台账 `rule 6, t=8, before 34 → after 38` |
| 可审计 | `report().flag`、`report().fingerprint`（flag 三态、每 pilot 源包 sha256、实际写规则、unknown/param/anomaly/passive/trigger 计数、FNV-1a64 摘要） |
| runtime 专项 | **17/17**（十六组断言，fail 0 / skipped 0） |
| ui-v2 全量 | **440/440**（fail 0 / skipped 0） |
| test-engine | **741/741**（C743 / C744 重写并通过；C743 子进程 `pass=17 fail=0`） |
| baseline-run | **1245/1245**；权威漂移 **0**、未核漂移 **0**、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19 类 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1，与 B2c 同读数） |
| lint / 文档漂移 / 路径 | **0 errors / 0 warnings / 29 checks**｜documents 11 / violations **0**｜filesScanned 347 / violations **0** |
| 生成件 | `resourceModelPackagesData.js` **89,767 B**，sha256 `df039ff37bd56f7787758d26524c6103f34cf7c7dd8e11924a3c6ab7d285483b` |
| 提交 | 5 个生产/测试文件 + WORKLOG + 本报告，显式路径提交，**未推送** |

## 2. Passive 支持矩阵（条件 / 阈值 / 线性 / 获得动作触发）

口径：**触发仍归引擎**（when/if/chainMin/gate/icd/phase/anyChr 由 `_steps` 调用方判定）；loader 只做「读数 + 审计」，
读者**只读不写回**（`applied:false`，不写 buffMap、不改伤害）。时序 = **本事件第一次 `_steps` 开工那一刻**
（`stackStep`/`nowActive` 之后、本事件规则写入之前，故「本击叠的层不算本击」）。

| 族 | 模型字段（与生产逐项对拍） | runtime 行为 | 时序 | 持续 | 不双算证据 |
|---|---|---|---|---|---|
| **linear** | `per`、`min`、`gate`、`onlySkills/onlyTypes/skillType/elemType/effect/forChr/who/presence`、`zone`、`buffRef`、`duration` | `value = per × liveN`；`min` 未达 ⇒ `active:false/minOk:false`；`gate` 求值与生产 `if` 逐字同源 | 事件拍快照（本击不加层） | `until`/`remaining`（`stk`）+ `engineWindow`（`hasBuff.on`） | `applied:false`；`engineActive` 与 `active` 逐拍对拍（`mirrorOk`），总伤逐位不变 |
| **conditional** | `value`、`gate`、`who`、`presence`、`elemType`、`scope`、`buffRef` | 条件成立 ⇒ `value = value × liveN`（引擎同口径 `per×n`）；`presence` 用 `env.onfield` 判 | 同上 | 同上 | 同上 |
| **threshold** | `threshold`、`cmp`（`>=`/`>`）、`zone`、可选 `buffRef` | `reached = cmp(liveN, threshold)`；未达且输入未知 ⇒ 只报元数据（不阻塞伤害） | 事件拍快照 | `duration/buffRef` 声明面 | 引擎的 `if res.x >= N` 仍是唯一门；`applied:false`，伤害逐位不变 |
| **获得动作触发（⑥）** | 由 `SourceDef/ConsumerDef` 落账派生，**无新 PassiveDef kind** | `triggers.gain/spend`：`{on, rule, t, amount, applied:false, owner:'engine'}`；计数与合计不封顶、明细封顶 200 | 落账同刻 | — | 只派生事件、不重放效果（Wu 口径：第 ⑥ 类是正常规则，引擎持有触发权） |

**生产实例**：linear 31 条（20 条带 min/gate/only*/forChr/who/presence 修饰、11 条纯线性；B2c 只接 2 条试点纯线性，B3 接全量）/ conditional 4 条（弗洛洛 C6）/
threshold 生产 0 条（adapter 把 `res.passive` 散文登记为 resolvedBy，避免与 rule 门双算）——threshold 支持面由
**variant 包 + fail-closed** 守（见 §6.4）；获得动作触发由 17 pilot 的落账派生（B3 共 12 gain / 3 spend，忌炎@c6 实测）。

## 3. 新增 pilot（17 条 / 11 角色）

| # | pilot | kind | 本批证明 |
|---:|---|---|---|
| 1–13 | B2c 原 13 条（长离.lihuo / 忌炎.锐意·破阵值·破阵 / 菲比.gaojie·fy / 景燃.yinYangUntil·命火 / 千咲.c1FixAt·jiaoUntil / 珂莱塔.灵萃·ksz / 卡提希娅.决意） | count/stack/flag/window/form | B2c 全部行为保持（0 漂移/变异/fail-closed 不回归） |
| 14 | 弗洛洛.cmdEff | stack（层数恒 1 容器） | **conditional ×4**：gate（chain/cmdAt/t/cmdUntil）、who、presence（onfield/backstage）、scope team/self |
| 15 | 西格莉卡.祝福 | stack | **linear + min 6**（团队两档 per 0.03、自身两档 per 0.05）+ presence/elemType/type |
| 16 | 洛瑟菈.jiao | stack（res+stack 双声明） | **linear + onlyTypes（声骸）+ team + duration 30** |
| 17 | 露西.后门 | stack | **linear + forChr（露西/丽贝卡）+ min 2 + duration 120**；击败 → 后门 +1（触发元数据） |

## 4. unknown / partial unknown / 显式 0（派单 ②）

自构轴 `变1 · a1 · a1 · e1`，`pz=0` 起手（忌炎 c6；规则 7 = 未知来源 `jyPzGain`，规则 8 = 已知 +30）：

| 轴级输入 | `provided` | `known` | `partial` | 已知部分 `knownGained` | 未知部分 `unknownGained` | 异常视图 | 伤害 |
|---|---:|---:|---:|---:|---:|---|---|
| 未提供（无键） | false | false | **true** | 30 | 0 | `events 3 / known false / applied false` | 基线 |
| **显式 0**（`{jyPzGain:0}`） | **true** | **true** | false | 30 | 0 | `events 3 / known true` | **与未提供逐位相同**（数值 0 同，元数据不同） |
| 手填 10 | true | true | false | 30 | 30（3 次 × 10） | `gained 30 / known true` | 规则 9 的 e1 门翻转（≥30） |

- `provided` 的唯一判据 = `AxisIn.provided(key)` → `FEATURES.axisIn` **有键**（`AxisIn.set` 写入）；不再用「值 ≠ def」猜。
  `AxisIn.provided` 由 loader 在 `_rmOpen` 幂等补挂（只读方法，不改原版取值/夹取/存档）。
- 已知部分自动算：三次运行 `knownGained` 均为 30（C2 的 +30），**未提供未知量不会把已知来源一起归零**。
- `param` 分支：来源改 `{mode:'param', paramKeys:['jyPzGain']}` + 异常改 `paramMissing` ⇒ `mode='param'`；默认不手填 ⇒ 0（不伪造）；
  手填 10 ⇒ `after [10, 50, 60]`；`paramKeys:['lifeMaxPct']`（未声明）⇒ fail-closed，数字回 legacy；`fingerprint.counts.paramInputs` 留痕。
- 异常只做元数据：`anomalies[].applied=false / owner='engine'`；`events/gained` 来自模型落账（按来源 id 汇总），不是抄声明。

## 5. 千咲规则 ⑥ 实轴（派单 ③）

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
| 8 | 菲比 z11 | 规则 ⑥（anyChr，目标 B）：`jiaoUntil = t+30 = 38`，真实 target 桶 |
| 20 | 菲比 z11 | 终焉窗内/外对照（窗长变异时伤害 46,294 → 41,508） |

模型台账（flag on，与 legacy 总伤/逐击逐位相同）：

```text
{"key":"jiaoUntil","rule":0,"t":2,"before":-99,"after":32}
{"key":"jiaoUntil","rule":0,"t":4,"before":-99,"after":34}
{"key":"jiaoUntil","rule":6,"t":8,"before":34,"after":38}
```

- 击败确实发生（`monQueue.kills` 有 A，`switches` 有 A→B），且规则 ⑥ 的写点落在 **target 早退分支之前**（B2c 的锚点 ④）。
- 变异：规则 ⑥ 窗长 30→5（同时改 `opens[2].dur`，否则包校验 fail-closed）⇒ 台账 `after 13`；t=20 末击 46,294 → 41,508，总伤必降。
- 覆盖缺口已闭合：B2c 只能用「包校验 + 结构断言」守的三处写点（①/①b/⑥），现在 ⑥ 有真轴与真落账。

## 6. 0 漂移 / 变异 / fail-closed（派单 ⑥）

### 6.1 0 漂移（flag off）与逐击一致（flag on）

11 角色 × 25 条真基准 rotation（B2c 原 20 条 + 弗洛洛/西格莉卡/洛瑟菈/露西 8 条）：

- flag off（只给包不给开关）：`enabled=false`、`steps=0`，总伤/逐击/资源账/整份结果（除只读读数）**逐位相同**；
- flag on：每个 pilot 的包 `ok=true`、`writes=0`，总伤/逐击/资源账与 legacy **逐位相同**；
- 每条有写条目的 pilot 在覆盖 rotation 里 `steps>0`；纯读者/低频样板（西格莉卡·祝福 / 洛瑟菈·jiao / 露西·后门 / 弗洛洛·cmdEff）
  由 §7 的自构轴证明 `steps>0`（弗洛洛是零写条目容器，`steps=0` 属定义）。

### 6.2 变异必变（每种形状至少一条，均带还原复绿）

| 形状 | 变异 | 结果 |
|---|---|---|
| count | 长离 a11/a21 +1→+2 | 离火更多 ⇒ 总伤上升；`writes=2`、`writtenRules=[0]` |
| stack | 忌炎·锐意 +1→+2 | r1 的 120/层翻倍 |
| flag | 菲比·告解 `set true→false` | r1 少 90% 倍率 |
| window | 景燃·阴阳交错 15s→1s | 后续命中吃不到 C3；还原逐位复绿 |
| form+target | 千咲 C1 销账 `-1→3` | 多结算一次 61,803 |
| take→gain | 珂莱塔扣点 `all→upTo 2` / 生成 `10→120` | 台账 20 = 10×2；生成 120 ⇒ e21 ×1.8（57,510） |
| 多 pilot | 菲比 fy 60→30 | fy 账变；告解逐行不变、伤害一位不动 |
| 命火 | 景燃扣点 25→60 | 第三发丢 C2 倍率 |
| target 窗 | 千咲绞痕 30→5 | t=12 逐击 3,824→2,701 |
| 千咲⑥ | 规则 ⑥ 窗长 30→5 | t=20 末击 46,294→41,508 |
| unknown | 忌炎破阵值 0→10 | 规则 9 的 ≥30 门翻转 ⇒ 伤害上升 |

### 6.3 fail-closed（40 例包变异，含 2 例包形状；另 1 例跨包同键）

B2c 原 29 例全部保留（含 `pilot.kind`、`clear 指向 take`、`target 映射不全` 三条）；B3 新增 11 例：条件读者 `value/gate/presence` 不一致、线性读者 `min/forChr/duration` 不一致、
阈值读者无生产 `if` 门 / `cmp` 非法；包形状 2 例：**包内同键双份**、**资源漏挂 `migration.pilots`**；外加跨包同键（同一角色两包同 key）。
每例断言：`enabled=true`（尝试过）、`ok=false`、`errors` 非空、该 pilot `steps=0`、总伤/逐击/资源账与 legacy 逐位相同。

## 7. 多 pilot 单包多资源投影（派单 ④）

- `resourceModelPilotPackages()`：按角色分组 → **11 包**；`bundle.resources` 只含该角色 pilot 资源，
  `migration.pilots[]` 与资源一一对应（键/id/kind/legacyRuleIndexes/整包 sha256）；同角色所有 pilot 共用同一 `sourcePackageSha256`。
- 多资源包 5 个：忌炎（3）／菲比（2）／景燃（2）／千咲（2）／珂莱塔（2）；其余 6 个单资源包。
- loader：`byChr[chr]` = 数组，每 pilot 独立 `pack`（自己的 value/last/byRule/ledger/triggers）；同一 key 出现两次（包内或跨包）**整条拒绝**；
  `_rmPackageShapeErrors` 另守「资源必须列进 pilots」「pilots 指向的资源必须在包内」「包内资源键唯一」。
- 兼容：`projectPilotPackage()` 仍产出单 pilot 视图（测试/探针用），B2c 的 `migration.pilot` 单条形状继续可读。

## 8. 可审计字段（派单 ⑤）

`result.resourceModelRuntime`：

| 字段 | 内容 |
|---|---|
| `flag` | `{compiled, runtime, effective}`：构建期常量 0 / 运行期输入原值 / 是否真的接管 |
| `fingerprint.algorithm` | `fnv1a64`（浏览器无 crypto；包级真值仍是源码里的 sha256） |
| `fingerprint.digest` | 16 位十六进制，对 `flag + packages[] + counts` 的 canonical JSON 求摘要 |
| `fingerprint.packages[]` | 每 pilot：`rid/sha256/ok/steps/writes/writtenRules[]`、`unknown{inputs[{key,mode,provided,events,gained}],knownGained,unknownGained,partial,known}`、`anomalies{declared,events,known}`、`passives{declared,active,mirrorBad}`、`triggers{gain,spend}` |
| `fingerprint.counts` | `packages/pilots/ok/steps/writes/writtenRules/unknownInputs/unknownEvents/unknownGained/knownGained/paramInputs/anomalyEvents/anomalyDeclared/passives/passiveActive/passiveMirrorBad/gainTriggers/spendTriggers` |
| `packages[].writtenRules` | **实际调用 `_set` 的规则下标**（去重、升序；未变异 = `[]`，比「数字相同」更强） |
| `packages[].passives[]` | 四族读数：`layers/amount/value/active/known/gateOk/minOk/reached/until/windowOk/remaining/engineActive/engineWindow/mirrorOk/filter/thisTime/applied/owner/timing/atT` |
| `packages[].anomalies[]` | `events/gained/known/input{key,value,def,provided}/applied:false/owner:'engine'` |
| `packages[].triggers` | `gain/spend` 计数 + 明细（封顶 200） |
| `ledger[]` | 每行 `rule/t/before/after/removed/gained`（**新增 `t`**，可按时刻回查） |

flag off 时 `packages=[]`、`counts` 全 0、`digest` 为常量；指纹工具比较的既有字段不受影响（baseline 1245/0 漂移）。

## 9. 指定检查（按派单顺序，全部 exit 0）

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `cd ui-v2 && node --test tests/resourceModelRuntime.test.js` | 0 | **17/17**，fail 0 / skipped 0（十六组断言） |
| 2 | `cd ui-v2 && npm test` | 0 | **440/440**，fail 0 / skipped 0 |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**（C743：11 包/17 pilot、B3 读者/审计/provided 契约、六锚点、子进程 pass=17；C744：11 包/17 pilot、kind 矩阵、多 pilot 角色 5、多资源包 5、整包 sha256、跨进程 74,750 B 逐字节） |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19 类 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；结构契约通过 |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 347 / violations 0 |
| 9 | `git diff --check` | 0 | 无输出（三份文件的行尾已核回 LF） |

未跑（按派单）：九闸 `verify-all`、`npm run build`、8787 字节核验、`ui-v2.zip`/`dist` 相关。

## 10. 改动清单

| 文件 | 内容 |
|---|---|
| `ui-v2/build/resourceModelRuntimeSource.js` | loader B3：`AxisIn.provided`（幂等补挂）、读者四族校验/快照/读数（linear/conditional/threshold + 修饰 + `engineActive` 镜像）、`resourceGain/resourceSpend` 触发元数据、`unknown/partial/knownGained`、多资源包形状校验、`report().flag/fingerprint`（sha256/写规则/计数/FNV 摘要）、`ledger.t`、`writtenRules[]` |
| `ui-v2/build/resourceModelPackages.js` | 投影改「一角色一包多资源」（`projectCharacterPackage` / `migration.pilots[]`），`projectPilotPackage` 保留单 pilot 视图；pilot 13→17 |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件（89,767 B；确定性由 C744 跨进程守） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 十六组断言（17 条）：0 漂移 / 逐击一致 / 五形状+⑥ 变异 / take→gain / 多 pilot 不串 / 命火 / 绞痕窗 / 千咲⑥ 实轴 / 旧轴种子 / 40 例 fail-closed / env 回填 / target 分桶 / 读者四族+镜像 / unknown·partial·显式0 / 审计指纹 / 多资源投影与同键双包 |
| `_scripts/test-engine.mjs` | C743（11 包/17 pilot、B3 静态契约、锚点顺序、子进程）与 C744（多资源包、kind 矩阵、跨进程逐字节） |

未改：`data/`（16 文件一位未动）、`鸣潮伤害模拟器.html`、`_scripts/resource-model-*.mjs`、`_scripts/baseline/**`、`_scripts/fingerprint/**`。

## 11. 提交

显式路径提交到本克隆的 `parallel/dmg-res-runtime-b3` 分支（**未推送**；本批提交父 `7e320177`，提交号见 `git log` 首条）：

```text
ui-v2/build/resourceModelRuntimeSource.js
ui-v2/build/resourceModelPackages.js
ui-v2/build/resourceModelPackagesData.js
ui-v2/tests/resourceModelRuntime.test.js
_scripts/test-engine.mjs
_memory/WORKLOG.md
_work/dmg-res-runtime-b3.md（_work/ 被忽略，git add -f）
```

未使用 `git add -A`；未提交 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。

## 12. B4 建议

| # | 事项 | 现状 | B4 建议 |
|---:|---|---|---|
| 1 | 阈值读者生产实例 | loader 支持并测试，但 adapter 不为 rule 门另挂 PassiveDef（避免双算），生产包 0 条 | 从 `if res.x >= N` + 该规则 `buff` 抽 `PassiveDef{kind:'threshold'}`（只读），首个样例用忌炎 e1/r1 的 ≥30 门；过一遍 adapter 计数与 dry-run |
| 2 | 读者修饰的逐拍真值 | onlyTypes/elemType/effect/skillType 只报声明值，真值仍由 `Engine.Buff.isActive` 判 | 若 UI 要逐拍过滤读数，把 `Engine.Buff.isActive` 的结论作为只读输入接进快照（不复制规则） |
| 3 | 获得动作触发的正式实体 | 目前是 `triggers[]` 元数据（无 schema 实体） | 若 UI 要展示「获得时触发」，在 schema 加 `TriggerDef{on:'resourceGain'/'resourceSpend'}`，runtime 仍只读派生 |
| 4 | 缺 buffMap 档位的镜像 | `triggerBuffs` 等路径的 `hasBuff` 是 `_noBuff`，快照保留上一拍真副本 | 给 `_buffHas` 补「无 buffMap」标记，让 `engineActive` 明确报 `null` 而不是靠保留策略 |
| 5 | 多资源包体积 | 17 pilot 全量内联 89,767 B（构建产物 +~90 KB） | 扩 pilot 前先量首屏与构建体积；若需懒加载，保持「构建期确定性 + 包 sha」不变 |
| 6 | 读者读数进 UI | 只进 `result.resourceModelRuntime` | 接行抽屉（逐行读数）时挂 `resourceStateLedger` 行键，不建第二本账 |
| 7 | 全库 flag on 准入 | COVER 11 角色 / 25+8 条轴 | 扩到 60 角色全量 0 漂移后再谈默认切换；切换前把 flag 做成可审计设置项并纳入指纹 |
| 8 | 「未达且未知」阻塞语义 | 只做元数据（`blockingRule` 原样保留） | 接异常三选一 UI 时不动伤害；若要阻塞，先按 master §2.3 补齐 `blockingRule` 消费面 |