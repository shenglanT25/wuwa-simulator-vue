# B1b 统一资源模型迁移适配器（只读 dry-run）报告

> 执行日期：2026-12-11
>
> 克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1b`（`--no-hardlinks`，分支 `parallel/dmg-res-model-b1b`，起点 `e5d37e32`）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`（本次**未写**主库、未推送）
>
> 依据：`_scripts/resource-model-schema.mjs`（B1a）、`_work/resource-mechanics-unified-master-2026-12-11.md`、`_work/dmg-res-model-b1a-integration.md`

## 1. 结论

| 项目 | 结果 |
|---|---|
| 克隆独立性 | `git clone --no-hardlinks`；`.git/objects/info/alternates` **不存在**；对象库自带 3 个 pack |
| 分支 / 起点 | `parallel/dmg-res-model-b1b` @ `e5d37e324a0d8254441be4e457bed8a9d58e1206` |
| 新增文件 | `_scripts/resource-model-adapter.mjs`、`_scripts/resource-model-adapter.test.mjs`、本报告 |
| 转换覆盖 | res 键 **242/242**、stack 键 **28/28** → 264 个 ResourceDef（6 处 res+stack 同键合并：奥古斯塔 crown、弗洛洛 cmdEff、赞妮 ember、洛瑟菈 juan/jiao/c2eff） |
| 写点覆盖 | gain **149/149** → SourceDef；take **45/45** + clear **48/48** → ConsumerDef |
| 读者 / 异常 / 窗口 | stack.buff 35 → 17 PassiveDef + 18 未映射；11 条未知来源 → 11 AnomalyDef；4 条升 WindowDef |
| `validateModel` | 51 个非 N/A 角色包 **全部 ok**（errors=0）；4 个角色 N/A（无 res/stack，不造资源） |
| 双向对账 | 8 项检查 **diff 全 0**；逐角色写点一一对应 **55/55** |
| 未映射 / 歧义 | 1016 条：`unmapped` 608 / `out-of-scope` 350 / `ambiguous` 58；其中 `blocksB1c=true` 576 条 |
| 硬错误 / 违规 | errors **0**；violations **3**（全部是景燃 `lx` 的 flag 数值写，F4 拒绝并点名） |
| 自检 | `--selftest` **24/24**（`failed=0`） |
| 单测 | `node --test _scripts/resource-model-adapter.test.mjs` **20/20**（与 B1a 一起跑 34/34） |
| schema-check | H=0，W=72（S3 71 / S4 1），`结论：结构契约通过` |
| 只读自证 | dry-run 前后 `data/机制-状态.js`、`data/枚举-乘区.js` 的 sha256 不变（单测守） |
| 推送 | **未推送**；未跑九闸 / build（按派单） |

一句话：**旧库的资源声明能整体搬进 B1a 六实体，一位数字不动；搬不过去的不是「漏了」，而是 B1a 缺三类原语（写原语、ConsumerDef 的门、stack 的时长）**，已逐条列进 `unmapped.json` 并给出 B1c 顺序。

## 2. 克隆、边界与只读自证

### 2.1 克隆

```powershell
git clone --no-hardlinks "C:\002START\鸣潮伤害模拟器2" "C:\002START\ww-parallel\lane-dmg-res-model-b1b"
git -C "C:\002START\ww-parallel\lane-dmg-res-model-b1b" checkout -b parallel/dmg-res-model-b1b e5d37e32
```

| 检查 | 实测 |
|---|---|
| `git rev-parse HEAD` | `e5d37e324a0d8254441be4e457bed8a9d58e1206` |
| `git rev-parse --abbrev-ref HEAD` | `parallel/dmg-res-model-b1b` |
| `Test-Path .git\objects\info\alternates` | `False`（真独立克隆，不共享对象库） |
| `.git/objects/pack` | 3 个独立 pack（13.3MB / 3.6MB / 30.0MB） |

### 2.2 只读边界

- 适配器只 `vm.runInContext` **读** `data/*.js`，不执行任何写盘代码；
- 产物只落 `.jxai/tmp/resource-model-dryrun/`（`--out` 可改，但 `guardOut()` 拒绝写 `data/` 与仓库根）；
- 单测 `dry-run：产物只落 .jxai/tmp；data/ 关键文件 sha256 前后不变` 直接守这条边界（改坏适配器去写数据会红）。

产物清单（10 类）：

| 文件 | 内容 |
|---|---|
| `model/<角色>.json`（55 个：51 个非空包 + 4 个 N/A） | 逐角色模型包（已过 B1a `validateModel`；每次运行先清残包） |
| `summary.json` | 总量、冻结口径、事件/乘区词表、errors/violations、对账汇总、轴级输入覆盖 |
| `legacy-to-model.json` | 旧→新**逐键映射**（每字段搬去哪、怎么搬） |
| `unmapped.json` | 未映射/歧义/面外**逐条清单**（按 nature + class 分组） |
| `kinds.json` | 按 kind 统计 + 判定依据计数 |
| `coverage.json` | **每角色覆盖率**（res/stack/gain/take/clear/set 六列） |
| `reconcile.json` | legacy ↔ model **双向对账**（逐项 diff） |
| `windows.json` | 时刻戳 → WindowDef 判定（候选/非候选、拒绝原因） |
| `enums.json` | 24 种事件、32 个乘区（含来源与统计） |
| `README.md` | 产物索引与生成时间 |

### 2.3 开工必读

克隆内 `AGENTS.md`、`_memory/MEMORY.md`、`机制交流/113-新测试编写规范.md` 已按约定先行通读（与主库同版本，commit `e5d37e32`）；三份依据文档逐节核对 §3.2/§3.2b/§3.3–§3.6/§3.14/§3.15/§4.1–§4.3/§5.2。

## 3. 六项冻结口径（默认冻结，报告留痕）

| id | 口径 | 执行点（代码） | 现状读数 |
|---|---|---|---|
| F1 | 事件枚举 = **生产数据实际 24 种**（旧文档 18 种过期） | `deriveEventEnum()` → `validateModel(bundle,{eventEnum})` 的 SCHEMA 硬校验；未知 `on` 先报 `ADAPTER.EVENT_UNKNOWN` | DATA_STATES 规则 18 种 + 同奏门 6 种（cap/gain/respond/cast/perStack/stacks）= **24** |
| F2 | 乘区词表**从现有代码/类型派生** | `deriveZoneEnum()` → `validateModel(bundle,{zoneEnum})`；适配器自产的 `zone` 先查词表 | `DATA_ZONES` 的 add 22 ∪ buff 28 ∪ buffOnly 6 ∪ sideChannel 4 = **32**（removed 不复活） |
| F3 | `scope:target` × stack **按目标分桶** | `bucketOf()`：数值资源（energy/stack/count）→ `perTarget`；window/flag/form/internal → `scopeOnly` 并登记差异 | targetScoped **3** 条（千咲 2 时刻戳 + 1 flag）⇒ 按本口径 **0 条进桶**，3 条差异进清单 |
| F4 | flag **只允许布尔写** | `assertFlagWrites()`：`gain/take` 硬错误；`set` 数值写**拒绝并记 violation**；再叠 B1a C8 | 违规 **3** 条（景燃 `lx`，rules[11]/[12]/[15] 写 1/1/0） |
| F5 | `param/na` **默认关闭**，仅显式 `allowGenParamNa` 开启 | `convertCharacter({allowGenParamNa})`：关闭时先报 `ADAPTER.GEN_PARAM_DISABLED`，开启后交 C13/C2 | 现库 **0** 条 param/na；开关行为由自检 3 条用例守（关→硬错误；开 na→过；开 param→只剩 C2 判红） |
| F6 | `gate` **沿用现有表达式语法**，不造新语法 | `gateExprs()`：`if` 直搬；`chainMin` → `chain >= N`；`gate:{res,min}` → `res.<键> >= <min>` | 产物 100% 是旧库已在用的变量表达式；表达式里的 `res.<键>` 再由 B1a REF 复核 |

补充说明（写进报告而不是藏进口径里）：

- **F1 的边界**：引擎还有 `switchTarget`（EVENT_KINDS 第 6 类），当前 0 条声明使用，**不在** 24 种内；写了会被拒（要扩枚举须显式改口径）。适配器把它记在 `engineOnly` 字段里，不偷偷放行。
- **F3 的差异**：引擎 `_set` 对 targetScoped 资源**一律**走 `st.tres`（含 flag 与时刻戳），而总账 §3.13 只让数值资源进桶。按冻结口径执行后，千咲三条资源在模型里「不分桶」，与引擎现状不一致 —— 这条差异由 B1c 定夺（放宽 §3.13 或改引擎），适配器只登记、不替谁做主。
- **F4 的性质**：`gain/take` 到 flag 会造出数值型 Source/Consumer，属结构性破坏 ⇒ 直接 fail-fast；`set:1` 不进模型（模型本来没有写原语）⇒ 拒绝该写、登记 violation，包仍产出 —— 这样报告不会因为一条数据卫生问题丢掉一整个角色。

## 4. 转换结果

### 4.1 总量

| 面 | 旧声明 | → 模型实体 | 覆盖率 |
|---|---:|---:|---:|
| `DATA_STATES.*.res` 键 | 242 | 242 ResourceDef（其中 6 条与 stack 同键） | 100% |
| `DATA_STATES.*.stack` 键 | 28 | 28（6 条与 res 合并 → 净 22 条独立） | 100% |
| `rules[].gain` | 149 | 149 SourceDef | 100% |
| `rules[].take` | 45 | 45 ConsumerDef（`upTo`/`all`） | 100% |
| `rules[].clear` | 48 | 48 ConsumerDef（`clear`） | 100% |
| `rules[].set` | 348 | 4（升窗口的开窗/关窗写点） | **1.1%**（模型无写原语，见 §6） |
| `stack.*.buff[]` | 35 | 17 PassiveDef{linear} | 48.6% |
| 未知来源（axisVal 单值） | 11 | 11 AnomalyDef{genUnknown} | 100% |
| 时刻戳资源 | 81 | 4 WindowDef + 77 form | 4.9% 升窗 |
| `DATA_AXIS_FIELDS._axis` | 42 | 20 条 AxisInputDef（按包内实际读取取子集） | 47.6%（其余只在乘区面被读） |

角色：`DATA_STATES` 55 个角色键（`_meta` 不算角色）→ **51 个非空包 + 4 个 N/A**（卡卡罗、夏空、炽霞、维里奈：`res:{}`、规则只有 `append`，按 §1.4 不造资源）。

### 4.2 按 kind 统计

| kind | 条数 | 判定依据（逐条写在 `resources[].legacy.notes`） |
|---|---:|---|
| `count` | 106 | 有 max 的数值资源，默认 count（`skillPool`/`层·枚` 之外） |
| `form` | 77 | 时刻戳：键名/标签像时间 + 时间写点或 `-99/-1` 哨兵 |
| `stack` | 37 | 22 条来自 `stack` 表 + 9 条 label 含「层/枚」+ 6 条 res+stack 同键 |
| `flag` | 34 | `flag:true` |
| `window` | 4 | 时刻戳子集升窗（单开窗/无 if/单技能/哨兵 -99） |
| `energy` | 3 | `skillPool:true`（锯环残响/锻雪/韶光） |
| `internal` | 3 | `internal:true` |

> kind 判定口径：**行为证据优先**（写点/哨兵），名称只作线索。反例守点：`心.zxReady`（名字像时刻戳、写点却是 1/0 计数）被判 `count`，自检里有专门用例。

### 4.3 WindowDef（4 条升窗 + 54 条候选被拒）

| 角色.键 | open | refresh | close |
|---|---|---|---|
| 凌阳.sfx | `hit:r1` / 14s | reset | expire |
| 千咲.xianUntil | `hit:延1` / 20s | reset | expire |
| 嘉贝莉娜.emoUntil | `hit:e11` / 50s | reset | expire |
| 漂泊者-气动.shiUntil | `hit:延1` / 30s | reset | expire |

候选被拒原因（54 条，逐条在 `windows.json`）：`init` 不是 `-99` 哨兵 31、开窗规则带 `if` 24、`when` 不是单一技能 20、多条开窗写点 10、关窗规则带 `if` 7、开窗不是命中档 2、写法不是 `t + N`（`t` / `-99` / 三元 / `max(res, t+N)` 之外）8。

> 不硬凑：`open.at` 只写「事件:技能」，条件（`if`）与多触发点一律不猜；宁可降级 `form` 并在报告点名。

### 4.4 事件枚举 24 / 乘区词表 32

```
cap, cast, damaged, defeat, down, effectAdd, effectConsume, effectDamage, effectNotice,
effects, enter, fieldEnter, gain, harm, hit, lockOn, manual, modeSwitch, perStack,
respond, revive, shieldSelf, shieldTeam, stacks
```

```
atk, cdm, crit, deep, def, defMult, defPct, dmg, effCap, effect, effectSettle, effectSettleOnce,
effectdeep, elem, elemdeep, er, final, fixAtk, fixDmg, harm, harmMult, hpPct, mult, multAdd,
multType, res, resBoost, skill, skillBoostMult, skilldeep, utility, vuln
```

## 5. 旧 → 新逐键映射

### 5.1 关键变换（每条都有对应字段记录）

| # | 旧写法 | 新写法 | 为什么这么搬 |
|---|---|---|---|
| 1 | `take: {res: N}` / `'all'` | `ConsumerDef{mode:'upTo',amount}` / `{mode:'all'}` | 引擎 `_steps` 先算 amt、再由 `_set` 夹 0 ⇒ 语义就是 `min(当前,N)` |
| 2 | `if` / `chainMin` / `gate:{res,min}` | `SourceDef.gate[]` 表达式 | F6：全部用旧库已有变量（`chain >= N` / `res.<键> >= N`） |
| 3 | `gain: {res: "axisVal('k')"}` | `amount{mode:'unknown',unknownInput:'k'}` | 生成量未知的唯一写法；混合表达式（`min(res.x, axisVal(...))`）保留 `expr` 并进 `reader.expression` 观察 |
| 4 | `res.X` + `stack.X` 同键（6 处，见 §4.1 名单） | 合并成一条 ResourceDef（res 出 max/init/门，stack 出读者/时长） | 引擎两者都写 `st.res[键]`，是两个声明面同一个槽位；分开会撞 id |
| 5 | `flag:true` + `init:false` | `kind:'flag'` + `init{mode:'const',value:false}` | C1：flag 不得有 max；init 必须布尔 |
| 6 | `internal:true` + `max` | `kind:'internal'`，max 丢弃（84 条登记） | C1：非数值资源不得有 max；旧哨兵值原样记进清单 |
| 7 | `init === max` / `init:0` / `init:'chain>=3?4:2'` | `full` / `zero` / `expr` | 默认满值只走 `full`（且必须有 max）；C15 禁 init 读 `res.` —— 现库 0 例 |
| 8 | `stack.<键>.buff[{zone,per}]` | `PassiveDef{kind:'linear',per,zone,scope,duration}` | 每层系数就是线性读者；带 `min/if/value/who/forChr/onlySkills` 的不硬塞（18 条进清单） |

### 5.2 字段表（完整表在 `legacy-to-model.json` 的 `fieldMap`）

| 旧字段 | 新位置 | 条数 |
|---|---|---:|
| `label` / `note` | `label` / `note` | 264 / 246 |
| `max` 数值 / 表达式 | `max{const}` / `max{expr}` | 134 / 16（表达式含 13 条 stack 的 `chain>=N?…` 与 赞妮 `t <= res.blazeUntil ? 150 : 100`） |
| `init`（0 / =max / 数值 / 表达式 / 布尔） | `zero` / `full` / `const` / `expr` / `const:bool` | 64 / 75 / 116（其中 flag 布尔 34）/ 9 |
| `chainMin` / `onlyMode` | `unlock.chainMin` / `unlock.onlyMode` | 8 / 1 |
| `gen`+`genWhy` | `determinism.gen`+`why` | unknown 11 / known 253 |
| `skillPool` | `pool.skillPool` | 3 |
| `targetScoped` | `scope:'target'` | 3 |
| `initFromAxis[键]` | `ui.rowField` | 74（与 `DATA_AXIS_FIELDS` 逐条对上） |
| `DATA_AXIS_RES_COL` | `ui.resCol` | 6（2 条找不到资源 ⇒ 清单） |
| `DATA_COND_TERMS`（同名） | `ui.condTerm` | 3（念意/雪锈/决意） |

## 6. 未映射 / 歧义清单（1016 条）

### 6.1 三种性质

| nature | 条数 | 含义 |
|---|---:|---|
| `unmapped` | 608 | 模型没有对应字段/实体，B1c 必须补 |
| `out-of-scope` | 350 | 本就不在资源模型面（乘区/Buff/追加段/读者表达式/轴级输入附加字段） |
| `ambiguous` | 58 | 判不了、必须人裁（窗口候选被拒、targetScoped 非数值、gen 缺省派生） |

其中 `blocksB1c=true` 共 **576** 条（B1c 不补这些字段，迁移不成立）。

### 6.2 逐类（按条数）

| class | nature | n | blocksB1c | 说明 |
|---|---|---:|---|---|
| `reader.expression` | out-of-scope | 198 | — | add/use/if/set 里读资源的点未抽成 PassiveDef（B1c 按表达式抽 linear 系数） |
| `stateWrite.numeric` | unmapped | 153 | ✓ | 数值 `set`：模型无写原语 |
| `stateWrite.form` | unmapped | 122 | ✓ | 时刻戳 `set`：未升窗的写点 |
| `rule.op.outOfResourceFace` | out-of-scope | 110 | — | add/use/buff/append/emit/target/log/tick/… 逐 op 汇总（237 次） |
| `res.max.dropped` | unmapped | 84 | — | C1 要求非数值资源无 max，旧值已留档 |
| `rule.anyChr` | unmapped | 74 | ✓ | `anyChr`（逐角色实例化）无模型字段（21 个角色） |
| `stateWrite.flag` | unmapped | 66 | ✓ | flag 布尔 `set` 也没有实体 |
| `window.rejected` | ambiguous | 54 | ✓ | 窗口候选被拒（原因见 §4.3） |
| `consumer.gate` | unmapped | 43 | ✓ | **ConsumerDef 没有 gate 字段**（SourceDef 有）—— 门只能写进 note |
| `axisInput.extraFields` | out-of-scope | 42 | — | AxisInputDef 无 `label/opts/unit` |
| `stack.duration` | unmapped | 28 | ✓ | `stack.dur/decay` 无模型字段（层数时长/刷新/衰减） |
| `stack.buff.shape` | unmapped | 18 | ✓ | 带 `min/if/value/who/forChr/onlySkills/onlyTypes/effect/type` 的 buff |
| `genericBlock` | unmapped | 7 | ✓ | `DATA_STATES_GENERIC` 7 块（whenSet 条件包） |
| `condTerm.deprecated` | unmapped | 5 | — | 彤华/狮子奋迅/决意/小孩子才做选择/烟岚攻击提升 |
| `targetScoped.nonNumeric` | ambiguous | 3 | ✓ | 千咲三条（§3 F3 差异） |
| `flag.numericWrite` | unmapped | 3 | ✓ | 景燃 `lx` 的 1/1/0（F4 拒绝） |
| `resCol.noResource` | unmapped | 2 | ✓ | 丹瑾「彤华」（无 res）、爱弥斯「即刻响应」（label 与资源不同名） |
| `passive.legacyProse` | unmapped | 1 | ✓ | 卡提希娅「决意」只有散文，缺 threshold/per/zone |
| `determinism.inferred` | ambiguous | 1 | — | 忌炎「破阵值」缺 `gen`，但来源是 axisVal ⇒ 包内派生 unknown |
| `consumer.icd` | unmapped | 1 | ✓ | 清宵 rules[12].take.jue 的 1 秒 ICD |
| `resGain.branch` | unmapped | 1 | ✓ | 今汐「韶光」`DATA_RES_GAIN` 的 normal/coop 两支缺 when 键 |

### 6.3 B1c 必读（按优先级）

| # | 问题 | 证据 | 不处理的后果 |
|---|---|---|---|
| 1 | **模型没有写原语**（348 条 `set` 只搬了 4 条） | `stateWrite.{numeric,form,flag}=341` + 窗口 4 | 资源状态机搬不过去；B1c 必须先定 `StateWriteDef`（或给 ResourceDef 加 `write` 原语） |
| 2 | **ConsumerDef 没有 `gate`** | 43 条消耗带门（`if`/`chainMin`/`gate`） | 消耗会在不该发生的行发生；只能靠 note 提醒 |
| 3 | **stack 的 `dur/decay` 无字段** | 28 条 | 层数时长/刷新/衰减语义丢失（`decay` 有 refresh/layer/none/tick 四值） |
| 4 | **`stack.buff` 只搬纯线性形** | 18/35 未搬（min/if/value/who/forChr/onlySkills/onlyTypes/effect/type） | 动态 buff 与带条件/门槛的每层 buff 会漏 |
| 5 | **`DATA_RES_GAIN` 无法表达** | 今汐韶光 normal/coop 两支 | 韶光生成整块断链（当前由引擎内联实现兜着） |
| 6 | **`DATA_STATES_GENERIC` 无归属** | 7 块（套装条件包） | 7 套装的层数/规则搬不进模型 |
| 7 | **`anyChr` 无字段** | 74 条规则 / 21 角色 | 逐角色实例化语义丢（attribution 只能按 self/self 落） |
| 8 | **flag 数值写** | 景燃 lx 3 条 | 与 F4 冲突的数据卫生问题，改成 true/false 即等价（引擎 `!!v`） |
| 9 | **旧 `passive` 只有散文** | 卡提希娅决意 1 条 | 阈值读者构造不出来（原文没给 threshold/per） |
| 10 | **resCol / res 不同名** | 丹瑾彤华、爱弥斯即刻响应 | 资源列没有对应资源实体（B1c 要么补资源要么降级为只读列） |

## 7. legacy ↔ model 双向对账

`reconcile.json`（`ok=true`，`mismatches=0`）：

| 检查 | legacy | model | diff |
|---|---:|---:|---:|
| res 键 ↔ ResourceDef | 242 | 242 | 0 |
| stack 键 ↔ ResourceDef{stack} | 28 | 28 | 0 |
| gain ↔ SourceDef | 149 | 149 | 0 |
| take+clear ↔ ConsumerDef | 93 | 93 | 0 |
| 未知 gain ↔ AnomalyDef | 11 | 11 | 0 |
| stack.buff ↔ PassiveDef + 未映射 | 35 | 35 | 0 |
| 窗口 ↔ 开窗写点 | 4 | 4 | 0 |
| 逐角色一一对应（55 个包） | 55 | 55 | 0 |

逐角色不变量（任一违反即 `diff>0`）：

1. 每个旧写点（gain/take/clear/set）要么指向一个**存在**的模型实体，要么在 `unmapped` 里有一条**同规则下标 + 同资源**的登记；
2. 模型实体 id 全局唯一且非空（res/src/use/pas/anm 五类共同检查）；
3. 每条 SourceDef / ConsumerDef 都带 `legacyRule`（能反查回原规则）；
4. 每个 WindowDef 至少有一条 mapped 的开窗写点，每条 mapped 窗口写点都指向 window 资源。

## 8. 每角色覆盖率

明细逐条在 `.jxai/tmp/resource-model-dryrun/coverage.json`；下表同源（`set` 列 = 升窗口的写点 / 全部 set 写点）。

| 角色 | res+stack | resources | sources | consumers | passives | windows | set 覆盖 | 告警 |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 丹瑾 | 0+1 | 1 | 1 | 1 | 1 | 0 | 100% | — |
| 丽贝卡 | 5+1 | 6 | 7 | 3 | 1 | 0 | 0% | C7 |
| 仇远 | 9+0 | 9 | 2 | 2 | 0 | 0 | 0% | C7 |
| 今汐 | 3+2 | 5 | 3 | 1 | 1 | 0 | 0% | C7 |
| 凌阳 | 3+0 | 3 | 0 | 0 | 0 | 1 | 25% | C7 |
| 千咲 | 6+0 | 6 | 3 | 2 | 0 | 1 | 11% | C7 |
| 卜灵 | 6+0 | 6 | 1 | 0 | 0 | 0 | 0% | C7 |
| 卡卡罗 | 0+0 | 0 | 0 | 0 | 0 | 0 | 100% | — |
| 卡提希娅 | 4+1 | 5 | 1 | 4 | 1 | 0 | 0% | C7,W_UI_ENTRY |
| 吟霖 | 2+0 | 2 | 0 | 1 | 0 | 0 | 0% | C7 |
| 嘉贝莉娜 | 4+0 | 4 | 1 | 1 | 0 | 1 | 11% | C7 |
| 坎特蕾拉 | 2+1 | 3 | 6 | 2 | 1 | 0 | 100% | — |
| 夏空 | 0+0 | 0 | 0 | 0 | 0 | 0 | 100% | — |
| 奥古斯塔 | 2+1 | 2 | 3 | 1 | 1 | 0 | 0% | C7 |
| 安可 | 4+1 | 5 | 1 | 0 | 1 | 0 | 0% | C7 |
| 尤诺 | 5+0 | 5 | 0 | 0 | 0 | 0 | 0% | C7 |
| 布兰特 | 0+2 | 2 | 2 | 0 | 1 | 0 | 0% | — |
| 弗洛洛 | 6+1 | 6 | 6 | 0 | 0 | 0 | 0% | C7 |
| 心 | 12+0 | 12 | 3 | 4 | 0 | 0 | 0% | C7,W_UI_ENTRY |
| 忌炎 | 1+2 | 3 | 6 | 3 | 1 | 0 | 0% | — |
| 折枝 | 0+2 | 2 | 2 | 0 | 2 | 0 | 100% | — |
| 散华 | 0+1 | 1 | 1 | 0 | 1 | 0 | 100% | — |
| 景燃 | 10+0 | 10 | 5 | 2 | 0 | 0 | 0% | C7,W_UI_ENTRY |
| 椿 | 3+1 | 4 | 4 | 3 | 0 | 0 | 0% | C7 |
| 洛可可 | 0+1 | 1 | 1 | 0 | 1 | 0 | 100% | — |
| 洛瑟菈 | 5+3 | 5 | 4 | 1 | 0 | 0 | 0% | C7 |
| 清宵 | 12+0 | 12 | 2 | 7 | 0 | 0 | 0% | C7 |
| 漂泊者-导电 | 4+0 | 4 | 2 | 3 | 0 | 0 | 0% | C7 |
| 漂泊者-气动 | 2+0 | 2 | 4 | 1 | 0 | 1 | 100% | — |
| 漂泊者-湮灭 | 2+0 | 2 | 1 | 0 | 0 | 0 | 0% | — |
| 漂泊者-衍射 | 1+0 | 1 | 1 | 1 | 0 | 0 | 100% | — |
| 炽霞 | 0+0 | 0 | 0 | 0 | 0 | 0 | 100% | — |
| 爱弥斯 | 15+0 | 15 | 2 | 5 | 0 | 0 | 0% | C7 |
| 珂莱塔 | 2+0 | 2 | 5 | 5 | 0 | 0 | 100% | — |
| 琳奈 | 2+0 | 2 | 1 | 2 | 0 | 0 | 0% | — |
| 白芷 | 1+0 | 1 | 1 | 2 | 0 | 0 | 100% | W_UI_ENTRY |
| 相里要 | 4+1 | 5 | 5 | 3 | 1 | 0 | 0% | C7 |
| 秋水 | 1+0 | 1 | 0 | 0 | 0 | 0 | 0% | C7 |
| 秧秧·玄翎 | 12+1 | 13 | 7 | 4 | 0 | 0 | 0% | C7,W_UI_ENTRY |
| 穗穗 | 12+0 | 12 | 5 | 5 | 0 | 0 | 0% | C7 |
| 绯雪 | 14+0 | 14 | 11 | 8 | 0 | 0 | 0% | C7,W_UI_ENTRY |
| 维里奈 | 0+0 | 0 | 0 | 0 | 0 | 0 | 100% | — |
| 莫宁 | 10+0 | 10 | 8 | 0 | 0 | 0 | 0% | C7 |
| 莫特斐 | 2+0 | 2 | 0 | 0 | 0 | 0 | 0% | C7 |
| 菲比 | 4+0 | 4 | 3 | 2 | 0 | 0 | 0% | C7 |
| 西格莉卡 | 4+1 | 5 | 2 | 4 | 1 | 0 | 0% | C7 |
| 赞妮 | 8+1 | 8 | 8 | 1 | 0 | 0 | 0% | C7,W_UI_ENTRY |
| 达妮娅 | 19+0 | 19 | 7 | 4 | 0 | 0 | 0% | C7 |
| 釉瑚 | 0+1 | 1 | 1 | 0 | 1 | 0 | 100% | — |
| 鉴心 | 2+0 | 2 | 0 | 0 | 0 | 0 | 0% | C7 |
| 锁暝 | 5+0 | 5 | 1 | 0 | 0 | 0 | 0% | C7 |
| 长离 | 3+0 | 3 | 3 | 2 | 0 | 0 | 0% | C7 |
| 陆·赫斯 | 3+1 | 4 | 3 | 2 | 1 | 0 | 0% | C7,W_UI_ENTRY |
| 露帕 | 4+0 | 4 | 1 | 0 | 0 | 0 | 0% | C7 |
| 露西 | 2+1 | 3 | 2 | 1 | 0 | 0 | 0% | C7 |

汇总：res/stack/gain/take/clear 五列**每角色都是 100%**；`set` 列只有 14 个角色 100%（因为它们没有 set 写点或全升了窗），其余为 0% —— 这是**模型缺写原语**的结构性结果，不是适配器漏搬。

`validateModel` 告警（只告警不判红）：**C7 死资源 147**、**W_UI_ENTRY 多主入口 8**（卡提希娅/心/景燃/白芷/秧秧·玄翎/绯雪/赞妮/陆·赫斯）。C7 集中在 form/flag（无 UI 入口、无自动来源、无读者的簿记类资源），B1c 接上写原语后应大幅下降。

## 9. 测试与读数

| 命令 | exit | 实测末行 / 读数 |
|---|---:|---|
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.test.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `[resource-model-adapter:selftest] PASS cases=24 failed=0` |
| `node --test _scripts/resource-model-adapter.test.mjs` | 0 | `tests 20 / pass 20 / fail 0 / skipped 0` |
| 同上 + `resource-model-schema.test.mjs` | 0 | `tests 34 / pass 34 / fail 0` |
| `node _scripts/resource-model-adapter.mjs --dry-run` | 1 | `FAIL 角色 55（失败 0）resources=264 sources=149 consumers=93 passives=17 anomalies=11 windows=4 axisInputs=20 kinds=count:106/energy:3/flag:34/form:77/internal:3/stack:37/window:4 unmapped=1016 errors=0 violations=3`（退出码 1 只因为 3 条 F4 违规） |
| `node _scripts/schema-check.mjs` | 0 | `S0~S5 H=0`（W 72：S3 71 / S4 1）；`结论：结构契约通过` |
| 九闸 / build | — | 按派单**未跑** |

自检 24 条覆盖（`SELFTEST_CASES`）：合法转换（六实体齐备）、缺 label、缺 why、kind 歧义、窗口候选带 if 降级、未知 kind、未知事件、未知乘区、target 分桶、flag 数值 gain（硬错）、flag 数值 set（violation）、param 默认关闭、na 开关放行、param 开关只放行 C13（仍受 C2）、gen unknown 无 why、gen unknown 无来源、轴级输入未声明、轴级输入取子集、写点悬空、stack 面（dur/decay/线性读者）、双向对账、事件枚举（fixture + 生产 24）、乘区词表。

单测 20 条另外守：`loadLegacy` 16 文件、生产事件枚举 24、乘区并集、千咲三面（targetScoped/未知生成/倍率池）、景燃 F4 违规 + 改布尔复绿（反向自证）、确定性（两次跑逐字节相同）、全量 55 包 validateModel + 对账 0、未映射类别全在 `UNMAPPED_CLASSES` 内、`MODEL_INVALID` 路径、`DATA_LOAD` 路径、dry-run 只写 `.jxai/tmp` 且 `data/` sha256 不变、拒绝写 `data/` 与仓库根、CLI 退出码语义、冻结表 6 条且每条点名执行函数。

## 10. 发现的真问题（按优先级）

| 级别 | 问题 | 证据 | 建议处置 |
|---|---|---|---|
| P0 | **B1a 没有写原语**：`set` 是资源状态机的主力（348 条） | `stateWrite.*` 341 + 窗口 4 | B1c 先加 `StateWriteDef`（`res/mode:set|add|max/amount/phase/when/gate`），否则 B1~B5 无法迁任何状态机 |
| P0 | **ConsumerDef 缺 `gate`** | 43 条消耗带门 | B1c 给 ConsumerDef 补 `gate[]`（与 SourceDef 同名同义） |
| P1 | **stack 时长语义无字段** | 28 条 `dur/decay` | B1c 加 `StackDef`/`ResourceDef.decay{dur,mode}`，并把 `decay` 四值（refresh/layer/none/tick）做成枚举 |
| P1 | **`DATA_RES_GAIN` 无对应实体** | 今汐韶光（normal/coop 两支 + 驭时窗） | B1c 需要 `SourceDef` 的「攻击类别」判据（`when.attackKind`），否则整块迁不动 |
| P1 | **`DATA_STATES_GENERIC` 无归属** | 7 块套装条件包 | B1c 加「按受益者实例化」的包级条件（`bundle.whenSet`） |
| P1 | **flag 数值写（数据卫生）** | 景燃 `lx` rules[11]/[12]/[15] 写 1/1/0 | 改成 `true`/`false`（引擎 `_set` 走 `!!v`，运行时等价）；同批扫一遍其它 flag 是否还有 0/1 写 |
| P2 | **旧 `passive` 只有散文** | 卡提希娅决意 | 按原文补 threshold/per/zone（需机制批给数），或明确「只作 UI 提示、无数值读者」 |
| P2 | **resCol 与资源不同名/缺资源** | 丹瑾彤华（无 res）、爱弥斯即刻响应 | 丹瑾补资源或把资源列降级为只读；爱弥斯改 label 对齐或走 `resCol.ref` |
| P2 | **忌炎「破阵值」缺 `gen`** | 1 条 axisVal 来源但没写 gen（旧库缺省 known） | 补 `gen:'unknown'` + `genWhy`（S5 只查 gen→来源单向，漏了反向） |
| P3 | **`condTerm.deprecated` 5 条** | 彤华/狮子奋迅/决意/小孩子才做选择/烟岚攻击提升 | 迁移时物理删除或保留到下一批，别让旧存档静默引用 |

## 11. B1c 迁移建议（顺序即依赖）

1. **先补 schema（不改数据）**：`StateWriteDef`、`ConsumerDef.gate[]`、`ConsumerDef.icd`、`StackDef{max,dur,decay,mode,buff[]}`、`bundle.whenSet`、`SourceDef.when.attackKind`。验收：B1a 现有 24 条自检 + 新增 6 条自检全绿，旧声明仍 `H=0`。
2. **再补数据卫生**：景燃 `lx` → 布尔；忌炎 `破阵值` 补 `gen/genWhy`；丹瑾/爱弥斯 resCol 对齐。验收：`--dry-run` **violations=0** 且 `unmapped` 里 `flag.numericWrite` / `determinism.inferred` 归零。
3. **写原语落地后再重跑 dry-run**：目标 `stateWrite.*` 从 341 → 0、`set` 覆盖率 1.1% → 100%；`windows.json` 的 54 条拒绝原因按「有 if / 多开窗 / 哨兵」逐类收窄。
4. **读者抽取**：把 `add/use` 里的 `res.<键>` 抽成 `PassiveDef{linear,per}`（198 条读取点），并让 `noReaderWhy` 自动降为「真无读者」；验收：C7 从 147 降下来，且每个降下来的资源都有可点名的读者。
5. **stack 面**：`dur/decay` + 18 条非纯线性 buff（`min/if/value/who/forChr`）补进模型后，stack 资源的 100% 覆盖才成立。
6. **最后**：`schema-check` 的 S5 换成「读模型包 + 断言等价」的薄壳（B1a 集成报告 §6 的第 6 步），并保留旧 S5 一段时间做对拍。

验收口令（每步都要有）：

```powershell
node _scripts/resource-model-adapter.mjs --selftest
node --test _scripts/resource-model-adapter.test.mjs
node _scripts/resource-model-adapter.mjs --dry-run --json   # errors=0；violations 是否清零由该步目标决定
node _scripts/schema-check.mjs                              # H=0
```

## 12. 工作树与提交

提交只加显式路径（不用 `git add -A`）；`_work/` 在 `.gitignore` 的历史产物目录里，报告按既有惯例 `git add -f` 显式加入：

- `C:\002START\ww-parallel\lane-dmg-res-model-b1b\_scripts\resource-model-adapter.mjs`
- `C:\002START\ww-parallel\lane-dmg-res-model-b1b\_scripts\resource-model-adapter.test.mjs`
- `C:\002START\ww-parallel\lane-dmg-res-model-b1b\_work\dmg-res-model-b1b.md`

不提交：`.jxai/tmp/resource-model-dryrun/`（临时产物，已被 `.gitignore` 忽略）、`data/`（未改动）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`（主库遗留未跟踪项不在本克隆）。

文件指纹：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `_scripts\resource-model-adapter.mjs` | 111,285 | `31127B9991569C5783F3BD856EA4CF18B86398C6366A5AE7037F5707CC80F10E` |
| `_scripts\resource-model-adapter.test.mjs` | 21,426 | `D63CD526F899E047E883CE91B2040138FB2E36CD8A84A36CFC7243DB45CD1233` |

提交：

| 提交 | 内容 |
|---|---|
| `7a37183d` | `feat(res-model): B1b read-only migration adapter + dry-run`（适配器 + 单测，2 文件 / 2381 insertions） |
| `aed46f70` | `fix(res-model): B1b dry-run clears stale model bundles before writing`（清掉上一次运行的残包，避免陈包冒充本次产物） |
| 本报告提交（HEAD） | `docs(res-model): B1b dry-run report`（本报告=唯一文件；含最终读数与文件指纹） |

**未推送**。本克隆的 `parallel/dmg-res-model-b1b` 分支留给集成会话按显式路径 cherry-pick。
