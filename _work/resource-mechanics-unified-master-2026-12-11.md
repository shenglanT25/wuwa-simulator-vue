# 统一资源机制总账 · 数据模型 / 迁移方案 / 验收不变量 / 冲突汇总

> 生成：2026-12-11 ｜ 工作区 `C:\002START\鸣潮伤害模拟器2` ｜ 起点 HEAD `90dc8003`
> **本轮只读**：不修改 `data/`、`ui-v2/src`、`鸣潮伤害模拟器.html`、`_scripts`、基准卡、测试；不构建、不提交、不跑全量、**不操作浏览器/桌面**。
> 开工 HEAD `90dc8003`；**pilot 并入时主库已推进到 `d8961e00`（其他 lane 的提交，本报告未参与）**。`git status` 只余 4 个既有未跟踪项（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-…md`），**生产件 0 改动**。
> **阅读导航**：§0 结论先行（读数 + 六组汇总 + 五条结论 + 一句话派单）→ §1 现状测绘 → §2 四类口径归类 → §3 统一数据模型 → §4 迁移方案与冲突 → §5 分批并入顺序 → §6 验收不变量（含六组覆盖矩阵）→ §7 待 Wu 裁定 50 条 → §8 合成（60 角色总表 / 统计 / 审计误读 / 双入口 / 0 链残留）→ §9 附录

> **范围（2026-12-11 02:34 数字助理调整）**：本报告只负责 **①统一数据模型 ②迁移方案 ③验收不变量 ④冲突汇总 ⑤最终合成**。
> 全 60 角色逐条清单由 6 个分组只读任务产出（**已全部到齐**）；本报告 §8 按同一 schema 合表（§8.6 60 角色总表、§8.7 统计），**不重复逐角色扫描**。合成时间 2026-12-11 03:19。
> 原文权威 = `_scripts\_appfeng-cache\<id>.json`；`data\角色-技能.js` 只作 code 绑定（沿用审计 §1.1 三层口径）。

---

## 0. 结论先行

### 0.1 现状机器读数（本报告全部数字来自 `.jxai\tmp\res-model\probe*.mjs` 实跑，见 §9-A）

| 维度 | 读数 | 说明 |
|---|---|---|
| 角色 | **60**（`_scripts\baseline\cards` 60 张 / `DATA_STATES` **53 条**） | 7 个角色**没有** `DATA_STATES` 块：守岸人、桃祈、椿、渊武、灯灯、白芷、秧秧 |
| `res` 键 | **229**（40 个角色有 `res`） | 派单写的 **193** 是 2026-12-10 03:30 `resource-buff-editing` 批 schema I1 的读数；**+36** 由其后的六批新增/改键（critical-resource-fix、multiplier-pool、wanderer、threshold 等；**精确逐条差额由迁移脚本 dry-run 输出，不以 193/229 作硬编码**） |
| `rules` | **517** 条 | 18 种 `on`、6 种 `phase`、14 种 `when` 键、10 种资源写原语（`gain/take/clear/set/tick/append/stamp/seqPush/write/target`） |
| `res` 字段 | 13 个：`label/max/init/flag/chainMin/onlyMode/gen/genWhy/passive/skillPool/targetScoped/internal/note` | **形状只有 14 种**（§1.2），是「形状驱动迁移」可行的根据 |
| 声明级门 | `chainMin` **8** 条、`onlyMode` **1** 条 | 规则级 `chainMin` **128** 条、规则级 `onlyMode` **0** 条 |
| 生成确定性 | `gen:"unknown"` **10**、`gen:"known"` **1**、未声明 **218** | 未声明一律按「已知」处理（现行判定层口径） |
| 特殊种类 | `flag` **34**、`skillPool` **3**、`targetScoped` **3**、`internal` **4**、`passive` **1**、无 `max` **40** | 「无 `max`」的 40 条多数是时刻戳 / 内部开关 / flag，**不是资源** |
| UI 入口 | 轴级输入 **40**（`_axis`）、角色轴行字段 **68**、`initFromAxis` **68**（逐条对上）、资源列 **8**（gate 5 / layers 3）、行快捷输入 **3**、条件术语 **20**（4 条 `_deprecated`） | `DATA_AXIS_FIELDS` 共 35 角色 + `_axis` |
| 判定层 | `resourceAnomalySource.js` **唯一判定** → `result.resourceAnomalies {items,byRow,genRows,total,open,blocking}` | 行级处置 `row.resourceFixes[].sig`，行级覆盖 `row.resourceStateOverrides{before,after}` |
| 指纹可见性 | `AXES`（手写轴）+ `OFFICIAL`（官方轴 **28 人**，0/1/3/6 链）+ `DECL_ONLY` **23 人** | `DECL_ONLY` 的 23 人资源只在「声明层」进指纹，**数值指纹结构性看不见** → 必须有 cards/rotations 与断言补守；三者有重叠，**人数不作互斥口径**（以脚本枚举为准） |

### 0.1b 六组已全部并入（2026-12-11 03:19 合成）

| 组 | 报告 | 角色数 | 条目 | 完整 | 部分 | 缺失 | 已知 | 未知 | 参数未知 | N/A |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `resource-master-group1-2026-12-11.md` | 10 | 53 | 45 | 0 | 8 | 36 | 10 | 0 | 7 |
| 2 | `...group2...` | 10 | 51 | 27\* | 11 | 13 | 见组报 §4 | 4（2 已声明） | 2（占位近似） | 25 簿记 |
| 3 | `...group3...` | 10 | 36 | 9 | 1 | 26 | 26 | 6 | 0 | 4 |
| 4 | `...group4...` | 10 | 59 | 21 | 8 | 30 | 见组报 §2 | 11 | 0 | — |
| 5 | `...group5...` | 10 | 51 | 22 | 9 | 20 | 见组报 §4.2 | 4 | 3 | flag/时刻类 |
| 6 | `...group6...` | 11 | 48 | 16 | 17 | 15 | 见组报 §4.3 | 8 | 2 | — |
| **合计（去重前）** | — | **61 键** | **298** | **140** | **46** | **112** | — | — | — | — |

> `*` g2 的「27 完整」为推算（51 − 13 缺失 − 11 部分；含 25 条簿记/状态位按「已实现」计）。
| **去重后** | 秧秧·玄翎 在 g1/g6 各计一次（按资源名对齐重复 **7** 条） | **60** | **291** | **136** | **46** | **109** | — | **41** | **3** | — |

> **去重依据**：g1 秧秧·玄翎 8 条、g6 9 条，重复 7 条（流响/苍翎/绝息/流岚/风息相依/风我同频/止如槁木；完整 4 / 缺失 3），g6 另多「羽誓（完整）」「贯珠（缺失）」。
> **未知 41 条** = 已声明 `gen:"unknown"` **10** + 组报新发现应补 **31**（g3 6、g2 2、g4 11、g5 4、g6 8）；其中 **param 3**（尤诺·灵性、达妮娅·虚质粒子/共形能量）。逐条见各组 §4.3 / §6.3 / §5.4。
> **口径差（如实）**：各组「完整/部分/缺失」的判据一致（有声明＋有写点＋有读点或明确无读者＋有入口），但 g2 把 25 条簿记/状态位也算「条目」，g1 把计算缓冲单列、g3 把 1 条非资源（布兰特·戏中人生）排除在 36 之外。合表时**不重算**，以各组自报为唯一出处。

### 0.1c pilot（dmg-res-p0-3）并入（2026-12-11 21:47）

| 项 | 结论 | 落点 |
|---|---|---|
| 可迁模式 | `ResourceDef` 形状、默认满值+显式 0 三分支、窗口=时刻资源、未知生成三档（含时间窗型=回数）、W-01 消耗语义、两条机器契约 | §3.1 原则 7/8、§3.2、**§3.2b WindowDef**、§3.8、§3.15 C13/C14、§3.17 P1~P6 |
| 必须等定稿 | 有序队列、跨资源 `init` 表达式、环境态事件源、生成粒度、同拍派生语义 | §3.16、§3.17 K1~K5 |
| 待裁 | D-1~D-8 → **W-51~W-58**（A 2 / B 2 / C 4） | §7.6 |
| 主库状态 | pilot 在独立克隆 `dmg-res-p0-3` 验证，**主库未集成**；本报告统计与 §8.6 现状列不变 | §5.6 B0 复用其声明形状 |

### 0.2 五条结论（作为派单口径）

1. **「资源」现在是六种东西共用一张表**：能量条、层数、次数/计数器、flag/开关、形态窗（时刻戳）、内部簿记。它们共用 `res` 结构，但语义、默认值、消耗方式、异常口径完全不同。**统一模型的第一步不是合并，而是按 `kind` 分治**；否则「默认满值 / 未知生成 / 链门」三套口径会互相误伤（审计 §4.4 已手工排掉 27 条「计算缓冲」，就是没有 `kind` 的代价）。
2. **Wu 四类口径已经有一套可运行实现**（`resourceAnomalySource._raDeclOf / resAnomalyScan`），但它是**弱类型**的：靠「表达式里有没有 `axisVal(` / `approxV(`」判确定性、靠 `min(...)` 正则抽 cap、靠 `if` 正则抽阈值。统一模型应把它提升为 **5 个一等实体（ResourceDef / SourceDef / ConsumerDef / PassiveDef / AnomalyDef）**，把「判据」从字符串正则变成字段；现有实现保留为**参考实现与对拍基准**。
3. **迁移不是重写**：229 条声明中 218 条「未声明确定性」按已知、10 条 unknown、1 条 known；形状 14 种 ⇒ 声明层可 **100% 机械迁移**。真正需要人判断的只有四类：无 `max` 的 40 条（分流为 flag/时刻戳/内部）、`flag` 34 条（`init` 布尔语义）、资源列 gate 5 条（「本次消耗」双入口）、条件术语 20 条（第二份手填入口）。
4. **冲突集中在 8 处**（§4.7）：193/229 计数口径、非资源混入 `res`、倍率池双入口、资源列 gate 与真资源并存、条件术语重复、`targetScoped` 未真分账、同 code 多分支、`变01` castTypes 错位。每处都给出兼容层，不需要先破坏旧轴。
5. **验收不变量 18 条**（§6），其中 6 条是「旧轴 0 漂移」硬闸；另有一类**结构性盲区**必须显式补守：`DECL_ONLY` 23 人的资源数值指纹看不见（D205 第一种缺口），只能靠 `baseline-run` 的 cards/rotations + 定向断言。

### 0.3 一句话派单

> 先落**模型与校验**（批 A，零角色改动、零数字漂移），再按 **kind 分五批**把 229 条声明转成统一声明（批 B1~B5，每批只跑定向不变量 + 受影响卡的 baseline 子集），最后做 **UI 与旧轴兼容**（批 C）。
> 任何一批都**不猜原文**：未知 → `gen:"unknown"` + 轴级输入默认 0；无上限 → 不猜满；不能证明已解锁 → 0 且不生成不消耗。

### 0.4 R6 治理收尾（2026-12-12 · 起点 `a8f53431`）

| 项 | 状态／读数 |
|---|---|
| S2 资源覆盖文案 | ✅ `ResourceFlowSection.vue` 列头／aria／说明由「本行后」改为「下一事件前」；存储键仍叫 `after`，写入时刻与时间戳语义不变 |
| H4 `oneHit` 保真 | ✅ `runSimulation` 的响应派生分支只清 `dmgVal`，保留 `oneHit`；`monAbsorbHit` 增加 `dmgVal>0` 守卫；新增 **C792** 生产链断言（有限血不扣血＋摘 `respSkill` 反向＋逐位还原） |
| 审计 67 处回写 | ✅ `all-character-resource-mechanics-audit.md` 保留 2026-12-10 原文，追加 §10 的 67 行更正与当前生产摘要；69 条自报扣 2 条复核／确认后为 67 |
| 当前资源面 | `DATA_STATES` **57 个角色块**（含 `_meta` 共 58 键）；`res=297`／`stack=36`／`rules=699`；准入 **327/327/0**（`reader` 41/286、`target` 3/324） |
| 当前缺口 | 12-12 复账：原 109 缺失中 **58 已落地／12 半接／54 仍缺**；**15 条待裁**未拍 |
| 本批不做 | 九闸、build、8787、推送；W-20 赞妮 `targetScoped` 不在本批范围 |
| 指定验收 | ui-v2 **478/478**；test-engine **784**；baseline **1255/1255**（0 漂移、闸2 19/19）；schema **H=0/W=72**；runtime **426 轴 0 差／默认=显式关闭 426/0**；lint **0/0/29**；文档 **11/0**；路径 **352/0** |

> 本节是 12-11 总账的**状态增量**；§0.1–§0.3 与 §8.6–§8.10 保留原合成口径，不回改历史。

---

## 1. 现状测绘（机器读数与结构）

### 1.1 `res` 声明的 14 种形状（按条数降序）

| # | 字段组合 | 条数 | 典型语义 | 迁移去向 |
|---|---|---|---|---|
| 1 | `init,label,max,note` | 159 | 标准数值资源（能量/层数/次数） | `ResourceDef{kind:'energy'/'stack'/'count'}` |
| 2 | `flag,init,label,note` | 24 | 布尔状态（无 max） | `ResourceDef{kind:'flag'}` |
| 3 | `init,label,max` | 9 | 标准资源（无 note） | 同 ① |
| 4 | `gen,genWhy,init,label,max,note` | 9 | **未知生成**资源 | `kind` + `determinism.gen='unknown'` |
| 5 | `chainMin,init,label,max,note` | 8 | 链门资源 | `unlock.chainMin` |
| 6 | `flag,init,label` | 8 | 布尔状态（无 note） | `kind:'flag'` |
| 7 | `init,internal,label,max,note` | 3 | 内部簿记（不进 UI） | `ui.internal=true` |
| 8 | `init,label,max,note,targetScoped` | 2 | 按目标记账 | `scope:'target'` |
| 9 | `init,label,max,note,skillPool` | 2 | 倍率池 | `pool.skillPool=true` + `ConsumerDef{pool}` |
| 10 | `flag,init,label,note,targetScoped` | 1 | 目标态布尔 | `kind:'flag'` + `scope:'target'` |
| 11 | `gen,genWhy,init,label,max,note,skillPool` | 1 | 未知生成 + 池 | ④+⑨ |
| 12 | `init,label,max,note,onlyMode` | 1 | 模态门 | `unlock.onlyMode` |
| 13 | `flag,init,internal,label,note` | 1 | 内部布尔 | `kind:'flag'` + `internal` |
| 14 | `gen,genWhy,init,label,max,note,passive` | 1 | 未知生成 + 被动读者 | ④ + `PassiveDef` |

> 结论：**形状驱动迁移可覆盖全部 229 条**；需要人判断的只是「`kind` 归属」与「读者挂接」，与字段搬运无关。

### 1.2 写原语与规则面

| 面 | 实测 | 统一模型含义 |
|---|---|---|
| 资源写原语 | `gain / take / clear / set / tick / append / stamp / seqPush / write / target`（10 种） | `SourceDef`（gain/append/tick/seqPush/stamp/write）+ `ConsumerDef`（take/clear）+ `FormDef`（set/target）+ 内部簿记 |
| 事件 `on` | `hit / effectAdd / effectConsume / effectDamage / effectNotice / effects / enter / fieldEnter / harm / lockOn / manual / modeSwitch / damaged / defeat / down / revive / shieldSelf / shieldTeam`（18 种） | `Trigger.on` 开放枚举；`manual` 是**手填入口**不是事件 |
| `phase` | `pre / before / beforeHit / after / afterEffects / settle`（6 种） | 触发粒度的一部分（§3.10） |
| `when` 键 | `skills/skill/stype/cast/effect/effAny/declEff/skillEffect/applied/appliedAuto/appliedReal/attachedReal/burst/harmKind`（14 种） | `Trigger.when`（结构化条件，不再靠 `if` 字符串） |
| 规则级门 | `chainMin` 128 条 / `onlyMode` 0 条 | 规则门保留；但统一模型要求**声明级门 + 规则级门双写**（§3.15 C7） |
| `if` 表达式 | 274 条 | 表达式允许，但**轴级输入/参数必须走 `axisVal()`/`approxV()` 规范写法**，否则确定性判不出来 |
| 其他规则能力 | `gate` 9、`use` 0、`burst` 2、`seqPush/seqClear` 5、`tick` 1、`stamp` 2、`target/targets` 33 | 阈值/线性/形态/序列/目标状态各归其位（§3.3~3.5） |

### 1.3 契约落点（现状，迁移期间必须保住）

| 层 | 落点 | 现状判据 |
|---|---|---|
| schema S2 | `DATA_STATES` 结构：`res.max` 必须 >0 或非空表达式、`chainMin∈[0,6]`、`onlyMode` 非空串、`skillPool` 布尔且必须有 `label`、`skillPool` 与 `flag` 互斥、`targetScoped` 布尔且不能与 `stack` 同名 | 已落地，H=0 |
| schema S5 | `initFromAxis` ↔ `DATA_AXIS_FIELDS` 逐项对账（68 ↔ 68）、`init` 必须数值（keep-init 分支由源码锚守）、`autoSeq` 六条 | 已落地，H=0；**迁移后仍需保持同一判据** |
| schema ⑪（I1/I4/I5/I8/I11） | 每个 `res` 键「有写者 或 有手填入口」、`off` 条目有声明、死术语带 `_deprecated`、`initFromAxis` 有 UI 字段 | 已落地（I1 白名单 2 条），**现库 229 键仍 H=0** |
| test-engine | C709~C712（资源台账/覆盖/off/条件）、C715（链门枚举）、C720（默认满值 44 条枚举）、C721（倍率池）、C722（漂泊者五条）、C723~C727（阈值 Buff） | 724 项全绿；**迁移的定向不变量应挂在这些形状上** |
| ui-v2 | `resourceAnomaly.test.js` 15 + `resourceAnomalyBounds.test.js` 11 + `resourceStateFlow` 等 | 423/423 |

### 1.4 角色覆盖

| 集合 | 数量 | 名单 / 处置 |
|---|---|---|
| 60 张基准卡 | 60 | 丹瑾…露西（全表见 `_scripts\baseline\cards`） |
| 有 `DATA_STATES` | 53 | — |
| **无 `DATA_STATES`** | **7** | 守岸人、桃祈、椿、渊武、灯灯、白芷、秧秧 ⇒ 统一模型里 `ResourceDef[] = []`（**N/A**），迁移不得凭空造资源；分组报告若发现原文有资源，按「新增」走批 B，不走迁移 |
| 有 `res` 键 | 40 | 其余 13 个有 state 但无 `res`（只有 `stack`/`rules`/其他） |

---

## 2. 按 Wu 四类口径归类

### 2.1 四类的定义与「是否算异常」

| 类 | 定义 | 正常 / 异常 | 数据判据（现状） | 统一模型判据 |
|---|---|---|---|---|
| **① 消耗方已知** | 生成有明确数值（原文给了每次/每秒多少，或由已知量可算出） | **正常规则**：按当前实际资源自动扣（`min(res.x,N)`），不标异常 | 生成规则里**没有** `axisVal(`/`approxV(` | `SourceDef.amount.mode='const'/'expr'` 且不含未知符号 |
| **② 消耗方未知** | 有生成机制、但「每次多少」原文没给 | **异常**：生成行标「生成量未知」；消耗方按「已知量够不够」分阻塞/非阻塞；`take all` 必阻塞 | `gen:"unknown"` 或 gain 表达式含 `axisVal(` | `SourceDef.amount.mode='unknown'` + `unknownInput` |
| **③ 消耗方部分未知（混合来源）** | 同一资源有多条来源，一部分已知、一部分未知 | **按来源分档**（不是整资源一刀切） | `genSkills` vs `knownGenSkills` 两张名单 | 每个 `SourceDef` 各自的 `mode`；`ResourceDef.determinism` = 聚合视图 |
| **④ 阈值被动** | 资源达到 N 时触发 Buff / 改倍率 | 已知量已达阈值 ⇒ **正常自动触发**；未达且来源未知 ⇒ 异常（阻塞） | `if` 里 `res.x >= N` + `passiveSkills[{skill,threshold}]` | `PassiveDef{kind:'threshold',threshold}` |
| **⑤ 线性被动** | 资源每点/每层进乘区（含窗口时长 ∝ 资源） | 已知部分自动计入；未知部分逐次固定（pin） | `add/use` 读 `res.x`，无阈值 | `PassiveDef{kind:'linear', per}` |
| **⑥ 获得动作触发** | 「获得资源时/消耗资源时」再触发别的效果（如长离 C2「获得离火时」、穗穗 C2「消耗虚湮层数时」） | **正常规则，不新增异常类别** | `on:'effectConsume'`/`effectAdd` + `when.effect` | `Trigger.on='resourceGain'/'resourceSpend'`（`ResourceEvent` 派生） |

> **口径钉死（Wu 明示）**：获得动作触发**不是**第五类异常，它是正常规则。异常只来自「生成量不可知 / 参数不可知 / 分支不可知」。

### 2.2 当前库里的归类实数（按声明层）

| 归类 | 条数 | 已知名单（本报告只给聚合与判据，角色级明细由分组报告落表） |
|---|---|---|
| ① 已知生成 | **218**（未声明 `gen`）+ `gen:"known"` 1 = **219** | 全部按 `grant` 规则数值或表达式判定；含 `gain:{k:1}`、`gain:{k:'res.k+3'}` 等 |
| ② 未知生成（整资源） | **10** | 千咲·锯环残响、漂泊者-湮灭·暗流、漂泊者-衍射·尘微之声、丽贝卡·狂热、绯雪·寒意、漂泊者-导电·电涌、漂泊者-导电·霆怒、穗穗·水云息、穗穗·芳菲信、卡提希娅·决意（本次积攒量） |
| ③ 部分未知（混合来源） | **0 条显式声明**，但**运行时按来源判定**（`_raDeclOf` 逐条 gain 判） | 典型：穗穗芳菲信（`延1/变1/e11/*` 全部 vs 主来源）、绯雪寒意（`r11` 全部 / `a21` 固定 100）、千咲锯环（`r21` 整池） |
| ④ 阈值被动 | 由 `if` 正则自动抽（`_raThresholdOf`） | 样例：卡提希娅决意 30/60/90/120 阶梯；丽贝卡手感火热 120；珂莱塔灵萃 120；相里要演算 100/超算 5 |
| ⑤ 线性被动 | `passive` 显式 1 条（卡提希娅决意 `passive:true`）+ `add/use` 读资源者 | 样例：赞妮焰光 9.95%/点、今汐韶光 44.54/点、千咲锯环 2.59/点、绯雪锻雪 795.24/点 |
| ⑥ 获得动作触发 | 规则层 `on:'effectConsume'/'effectAdd'`（穗穗 C2、秧秧·玄翎 take 等） | 正常规则 |

### 2.3 阈值被动 / 线性被动的「已知 / 未知」二分

阈值与线性本身**不是异常来源**；异常只看「喂给它的资源量是否可知」。因此两者各分两档：

| 读者 | 资源量已知 | 资源量未知（或部分未知） |
|---|---|---|
| **阈值被动** | 达到阈值 ⇒ **自动触发**（正常规则，不标异常） | 已达阈值 ⇒ 自动触发 + 绿色提示「已知量已覆盖」；**未达** ⇒ 阻塞（需确认「按已知量 / 固定当前值 / 满消耗」） |
| **线性被动** | 已知部分**自动按 `per` 计入**（正常规则） | 已知部分自动计入 + 未知部分**逐次固定**（`canPin`，每行可 pin 一次）；轴末仍有未消费未知生成 ⇒ 最底行挂持续条目（`sticky`） |

判据（机器）：
- 阈值：`PassiveDef.threshold` 存在且可求值（`>=` / `>` 显式）＝ 阈值已知；阈值表达式含未知符号 ＝ 阈值未知（进 §7 待裁）。
- 线性：`PassiveDef.per` 可求值 ＝ 线性系数已知；资源侧 `SourceDef.amount.mode ∈ {unknown,param}` ＝ 输入未知。
- 二者与「生成确定性」的组合共 4 种（已知/未知 × 阈值/线性），只有「资源量未知」的两种会产异常；阈值/线性本身不新增异常类别。

### 2.4 四类口径 → 五实体的映射

| Wu 口径 | 统一模型实体 | 关键字段 |
|---|---|---|
| 资源本体 | `ResourceDef` | `kind/max/init/unlock/scope/determinism/pool/ui` |
| 生成来源（已知/未知/参数） | `SourceDef` | `amount.mode`、`per`、`icd`、`attribution`、`unknownInput` |
| 消耗方（固定/全部/歧义） | `ConsumerDef` | `mode:'fixed'/'all'/'upTo'`、`cap`、`ambiguous`、`clamp` |
| 阈值/线性被动 | `PassiveDef` | `kind:'threshold'/'linear'`、`threshold`、`per`、`zone`、`buffRef` |
| 异常（生成未知/参数缺失/分支歧义） | `AnomalyDef` | `kind`、`resolveBy`、`sigKeys`、`blockingRule`、`pinAllowed` |

---

## 3. 统一数据模型建议

### 3.1 设计原则（六条，按优先级）

1. **一条资源一个 `ResourceDef`，不再把时刻戳/flag/内部簿记混进来**：`kind` 必填，`kind` 决定默认值、能否 `take`、是否进异常、是否显示。
2. **确定性挂在来源上，不挂在资源上**：同一资源可有已知来源 + 未知来源（混合来源），资源级 `determinism` 只是聚合视图（§3.8）。
3. **所有「量」只有四种形态**：`const`（原文数值）、`expr`（引用资源/面板/链，**必须可静态枚举依赖**）、`unknown`（有机制无数字，配 `unknownInput`）、`param`（公式已知、外参缺失，配 `paramKeys`）。禁止裸字符串表达式作为唯一真值（保留兼容但降级为 `expr.legacy`）。
4. **读者必须点名**：`PassiveDef` 必须写 `zone/buffRef/target`（或 `why` 说明无数值后果），否则校验判「死资源」（I1 的硬化版）。
5. **默认值只由 `init.mode` 决定**：`full`（有上限 + 已解锁 ⇒ max）、`zero`、`const`、`expr`、`keep`（沿用旧轴/引擎内联值）。**无上限 ⇒ 禁止 `full`**。
6. **旧轴零漂移优先于模型优雅**：任何迁移都必须能构造「旧声明 → 新声明」的等价映射，并由不变量 INV-07 证明。
7. **消耗永不 gate 技能（W-01 写进默认语义）**：`ConsumerDef` 只记账与扣减，**不得**因资源不足把技能的其他后果归 0；替换/可用性一律由玩家在轴里显式选技能表达，诊断只进账本与异常视图。pilot 已在卡卡罗/卜灵/坎特蕾拉/西格莉卡四人上验证该语义（`take: min(res.x, N)`，0 点照打）。唯一例外（莫宁 `block`）必须在数据里显式标 `gateSkill:true` 并逐条登记（W-22）。
8. **同一 `set` 内按声明序求值**：同拍派生（如卜灵「少阳先写、阴阳相生后读」）依赖键序；模型必须把「声明序」固化为语义，或用显式 `derive` 字段替代（§3.16）。

### 3.2 `ResourceDef`

| 字段 | 类型 | 必填 | 语义 | 旧字段来源 |
|---|---|---|---|---|
| `id` | string | ✓ | 全局唯一：`<角色>.<键>`（键沿用旧 `res` 键，不改名，避免指纹/存档断链） | `DATA_STATES[chr].res[rid]` |
| `chr` / `key` / `label` | string | ✓ | 角色 / 键 / 显示名 | `res[rid].label` |
| `kind` | enum | ✓ | `energy`（能量条）/`stack`（层数）/`count`（次数/计数器）/`flag`（布尔）/`form`（形态窗，时刻戳）/`internal`（内部簿记） | 新判（决策树 §4.1） |
| `max` | `{mode:'const'\|'expr', value}` | 数值资源必填 | 上限；**允许表达式**（可读链/模态/**其他资源**，如 `res.句点 >= 50 ? 4 : 2`，pilot 已用）；**无上限 ⇒ 不填 + `kind∈{flag,form,internal}`** | `res[rid].max` |
| `init` | `{mode:'full'\|'zero'\|'const'\|'expr'\|'keep', value}` | ✓ | 起手值；`full` 只在 `max` 存在且已解锁时允许。**`init` 只允许「不依赖其他资源」的表达式**（链/模态可），禁止 `res.<其他资源>`——建场时 `initTeam` 用空 `res` 求值，跨资源读会恒取 0（pilot 实测：符文 `init:"chain>=3?4:2"` 尚可，`res.句点` 恒 2，见 §3.16） | `res[rid].init` |
| `unit` | string | — | 点/层/枚/次/秒 | `DATA_AXIS_RES_COL[chr].unit` / note |
| `unlock` | `{chainMin?, onlyMode?, cond?}` | — | 声明级解锁门；唯一判据 `_resLocked` | `res[rid].chainMin/onlyMode` |
| `determinism` | `{gen:'known'\|'unknown'\|'param'\|'na', why}` | ✓ | 聚合确定性（由 `SourceDef` 聚合；`na` = 无生成机制） | `res[rid].gen/genWhy` |
| `scope` | `'self'\|'team'\|'target'` | ✓ | 作用域；`target` ⇒ per-target 桶 | `res[rid].targetScoped` |
| `pool` | `{skillPool:boolean, resName?, resPerPoint?, resMax?}` | — | 倍率池声明（池资源必须 `kind='energy'/'stack'` 且数值） | `res[rid].skillPool` + 技能 `resName/resPerPoint/resMax` |
| `readers` | `PassiveDef[]` | ✓（可为空 + `noReaderWhy`） | 阈值/线性读者 | `res[rid].passive` + `rules[].add/use/if` |
| `ui` | `{rowField?, axisField?, axisKey?, resCol?, condTerm?, hint?, internal?}` | — | 手填入口；**一个资源最多一个主入口**；`axisField` 必须与 `initFromAxis` 同名（pilot 两条机器契约之二） | `initFromAxis` / `DATA_AXIS_FIELDS` / `DATA_AXIS_RES_COL` / `DATA_COND_TERMS` |
| `legacy` | `{shape, ruleIndexes[], notes[]}` | — | 迁移留痕（形状 + 原 rule 下标），供对拍与回滚 | 新 |

```jsonc
// 示例：穗穗·芳菲信（未知生成 + 池 + 全部消耗 + 混合来源）
{
  "id": "穗穗.ffx", "chr": "穗穗", "key": "ffx", "label": "芳菲信",
  "kind": "energy", "max": { "mode": "const", "value": 600 },
  "init": { "mode": "full" }, "unit": "点",
  "unlock": { "chainMin": 0 },
  "determinism": { "gen": "unknown", "why": "skill[2]「普攻·濯雨时、重击·濯雨时命中目标时回复【芳菲信】」单次量原文未给" },
  "scope": "self",
  "pool": { "skillPool": false },
  "ui": { "rowField": "ffx", "axisKey": "ssFfxHit", "hint": "填 0 = 从 0 起" },
  "legacy": { "shape": "gen,genWhy,init,label,max,note", "ruleIndexes": [12, 13, 41] }
}
```

### 3.2b `WindowDef`（窗口 = 时刻资源，pilot 已验证）

pilot 把「窗口」统一表达为**一条时刻资源**，而不是独立机制。三条语义都已在四人上出现，模型必须三选一显式声明：

| 字段 | 类型 | 语义 | pilot 样例 |
|---|---|---|---|
| `kind='window'` | — | 时刻资源；`init = -99` 表示「进场时窗在过去（已关）」 | `kkSAUntil`（杀戮武装 11s）、`ktlShelUntil`（蜃境 8s） |
| `max` | 数值 | 哨兵上限（`9999`，只作夹取，不作数值资源） | 同上 |
| `open` | `{at, dur}` | 开窗写法：`t + dur` | 卡卡罗 `变01 → t+11` |
| `refresh` | `'reset' \| 'keep'` | `reset` = 覆盖式开窗；`keep` = **已在窗内不刷新**（`t <= res.win ? res.win : t + dur`） | 坎特蕾拉蜃境 = `keep`（原文「不会重新进入蜃境状态」） |
| `close` | `{when:'expire' \| 'cond', cond?}` | 到点关 / **条件提前关**（`res.迷离 === 0 → -99`，且必须排在 take 之后） | 坎特蕾拉「迷离归 0 关窗」 |
| `read` | `t < res.win [&& cond]` | 读方：窗内 + 附加条件（如 `&& res.迷离 > 0`） | 同上 |

```jsonc
// 卡卡罗：覆盖式开窗 + 到点关
{ "id": "卡卡罗.kkSAUntil", "kind": "window", "max": 9999, "init": { "mode": "const", "value": -99 },
  "open": { "at": "hit:变01", "dur": 11 }, "refresh": "reset", "close": { "when": "expire" } }
// 坎特蕾拉：不刷新 + 条件提前关
{ "id": "坎特蕾拉.ktlShelUntil", "kind": "window", "max": 9999, "init": { "mode": "const", "value": -99 },
  "open": { "at": "cast:z11", "dur": 8 }, "refresh": "keep",
  "close": { "when": "cond", "cond": "res.迷离 === 0" } }
```

> **迁移映射**：旧 `res.<k>` 中名字含 `Until/At/Last` 的条目（约 12 条，§4.1）全部归 `WindowDef`；它们**不参与**默认满值、不产「生成未知」异常、不进乘区。

### 3.3 `SourceDef`（生成来源）

| 字段 | 类型 | 必填 | 语义 |
|---|---|---|---|
| `id` | string | ✓ | `<资源id>#src<n>` |
| `res` | ref | ✓ | 指向 `ResourceDef.id` |
| `on` | enum | ✓ | 18 种事件之一；`manual` 表示「用户手填」而非事件 |
| `phase` | enum | ✓ | `pre/before/beforeHit/after/afterEffects/settle` |
| `when` | object | — | 结构化条件（`skills/stype/effect/applied/...`） |
| `gate` | ref[] | — | 额外门（链/模态/形态/场地）——与 `unlock` 分开，便于 lint |
| `amount` | `{mode:'const'\|'expr'\|'unknown'\|'param', value?, expr?, unknownInput?, paramKeys?}` | ✓ | **确定性只在这里** |
| `per` | enum | ✓ | `action`（动作级一次）/`hit`（每命中）/`segment`（每段）/`tick`（每 N 秒）/`stack`（每层） |
| `icd` | number | — | 同类触发间隔（秒） |
| `oncePerChr` / `oncePerAction` | bool | — | 去重口径 |
| `attribution` | `{by:'self'\|'caster'\|'owner'\|'evChr'\|'consumeBy', scope:'self'\|'team'}` | ✓ | 生成记到谁头上（跨角色关键） |
| `why` | string | ✓ | 原文摘录（迁移期强制保留，等于现在的 `why`） |
| `legacyRule` | number | — | 原 `rules[]` 下标 |

```jsonc
// 已知：卡卡罗·残忍（共鸣技能命中 +1，杀戮武装下不可获得）
{ "id": "卡卡罗.残忍#src1", "res": "卡卡罗.残忍", "on": "hit", "phase": "after",
  "when": { "skills": ["e1", "e2", "e3"] }, "gate": ["!form.杀戮武装"],
  "amount": { "mode": "const", "value": 1 }, "per": "hit",
  "attribution": { "by": "self", "scope": "self" },
  "why": "1301.json skill[2]「共鸣技能灭杀指令命中目标时，获得1点【残忍】」", "legacyRule": 3 }

// 未知：凌阳·狮魂（三条来源，单次量原文全未给）
{ "id": "凌阳.狮魂#src1", "res": "凌阳.狮魂", "on": "hit", "phase": "after",
  "when": { "skills": ["e11", "变1", "r1"] },
  "amount": { "mode": "unknown", "unknownInput": "lyShihunGain" }, "per": "action",
  "attribution": { "by": "self", "scope": "self" },
  "why": "1104.json skill[2]「施放共鸣技能/变奏技能/共鸣解放时，回复【狮魂】」（单次量未给）", "legacyRule": null }
```

### 3.4 `ConsumerDef`（消耗方）

| 字段 | 类型 | 必填 | 语义 |
|---|---|---|---|
| `id` | string | ✓ | `<资源id>#use<n>` |
| `res` | ref | ✓ | — |
| `on` / `phase` / `when` | 同 `SourceDef` | ✓ | 触发点 |
| `mode` | enum | ✓ | `fixed`（固定 N）/`all`（全部）/`upTo`（最多 N，按当前值扣）/`clear`（清零，与 all 的差别：clear 不产生「消耗量」语义） |
| `amount` | `{mode:'const'\|'expr'\|'unknown', value?}` | `fixed/upTo` 必填 | 固定量；`unknown` 只允许出现在「本次消耗量由用户手填」的资源列入口 |
| `cap` | number | — | 单次上限（由 `min(res.x,N)` 抽出） |
| `clamp` | `{max?:number\|expr, min?:number}` | — | 写回钳制（防 0 链填超上限，如达妮娅黯核） |
| `ambiguous` | `string[]` | — | 同 code 多分支（两个不同 cap ⇒ 判异常，要求人确认分支） |
| `thisHit` | bool | — | 触发那一拍自己是否吃效果（原文「…后」= false） |
| `attribution` | 同 `SourceDef` | ✓ | 消耗记给谁（`consumeBy` 用于「消耗者得收益」） |
| `why` / `legacyRule` | — | ✓ | — |

### 3.5 `PassiveDef`（阈值 / 线性）

| 字段 | 类型 | 必填 | 语义 |
|---|---|---|---|
| `id` | string | ✓ | `<资源id>#pas<n>` |
| `res` | ref | ✓ | — |
| `kind` | `'threshold'` \| `'linear'` | ✓ | — |
| `threshold` | number\|expr | `threshold` 必填 | 达阈判定（**`>=` / `>` 必须显式**，不再靠正则） |
| `per` | number\|expr | `linear` 必填 | 每点/每层的系数 |
| `zone` | enum | ✓ | 进哪个乘区（`mult/atk/elem/def/res/dmg/deep/...`） |
| `buffRef` | string | — | 若是 Buff 窗口，给 `DATA_BUFFS` id |
| `scope` | `'self'\|'team'\|'target'` | ✓ | 受益者 |
| `duration` / `thisHit` | number / bool | — | 窗口时长 / 触发拍是否自吃 |
| `why` / `legacyRule` | — | ✓ | — |

### 3.6 `AnomalyDef`（异常元数据，不产伤害）

| 字段 | 类型 | 必填 | 语义 |
|---|---|---|---|
| `id` | string | ✓ | `<资源id>#anm` |
| `res` / `source` | ref | ✓ | 异常挂在哪条来源（混合来源必须挂来源，不挂资源） |
| `kind` | `'genUnknown'` \| `'paramMissing'` \| `'branchAmbiguous'` | ✓ | 三类，**不新增第五类** |
| `resolveBy` | `'consume'` \| `'param'` \| `'branch'` \| `'passive'` | ✓ | 用户该做什么 |
| `blockingRule` | `{knownEnough:'no', allConsume:'always', thresholdReached:'no'}` | ✓ | 何时阻塞（§2.1 ② / §2.3） |
| `sigKeys` | string[] | ✓ | 事件指纹键（默认 `skill/known/actual/cap/ambiguous/param/resVintage`） |
| `pinAllowed` | bool | ✓ | 是否允许「固定当前值」 |
| `targetScoped` | bool | ✓ | 是否按目标隔离 |
| `ui` | `{rowBadge, barText}` | — | 只读视图 |

> 关键：`AnomalyDef` **不是运行时算出来的第二份真值**，而是「声明 + 事件」的**派生视图**。现行 `resourceAnomalies` 就是这个视图的实现；迁移后仍只读。

### 3.7 求值伪代码（统一引擎侧）

```js
// 输入：team, chain[], modes[], axis(events), axisInputs, rowOverrides, confirms
// 输出：ledger（逐行 before/after/delta）、anomalies（派生）、damage（不变）
function runResources(ctx) {
  // 1) 建场：声明 → 状态；唯一门 = unlock
  for (const def of ctx.resources) {
    const bucket = def.scope === 'target' ? perTarget(ctx.targets) : ctx.self;
    const locked = isLocked(def, ctx);            // chainMin / onlyMode
    bucket[def.key] = locked ? zeroOf(def) : initOf(def, ctx);  // init.mode
    if (def.kind === 'form') bucket[def.key] = def.init.keep ? ctx.legacyValue : -99;
  }

  // 2) 逐事件（引擎已排好序，见 3.9）：
  for (const ev of ctx.events) {
    openRow(ev);                                   // 资源台账行边界
    applyRowOverrides(ev, 'before');               // 优先级 1（§3.11）

    // 2.1 衰减/到期（先于生成与消耗）
    tickDecay(ev);

    // 2.2 生成（按来源，逐条判确定性）
    for (const src of sourcesOf(ev)) {
      if (!gateOk(src, ev)) continue;
      const amt = amountOf(src, ev);               // const/expr/unknown/param
      const eff = clampToMax(bucket, src.res, amt);
      write(bucket, src.res, eff, src.attribution);
      if (src.amount.mode === 'unknown' || src.amount.mode === 'param')
        markAnomaly(src, ev);                      // 只记元数据
    }

    // 2.3 消耗（顺序：clear → all → fixed/upTo，同刻按声明下标）
    for (const use of consumersOf(ev)) {
      if (!gateOk(use, ev)) continue;
      const real = realTake(bucket, use);          // min(当前, N) / all / 0 层安全
      writeLedger(ev, use.res, -real, use.attribution);
      if (use.ambiguous?.length) markAnomaly(use, ev, 'branchAmbiguous');
    }

    // 2.4 阈值被动（生成/消耗之后）
    for (const pas of passivesOf(ev).filter(p => p.kind === 'threshold')) {
      const reached = compare(bucket[pas.res], pas.threshold);  // >= / > 显式
      if (reached) applyBuff(pas, ev);
      else if (unknownPending(pas.res)) markAnomaly(pas, ev, 'passive');
    }

    // 2.5 线性被动（每点进乘区；在命中结算处读，不在事件里写）
    //     命中段由 damage 管线读 linearReaders(res, ctx)（自动加）
    //     未知部分由 anomaly 视图给「pin」入口

    applyRowOverrides(ev, 'after');                // 优先级 1（after 只在行边界一次）
    closeRow(ev);                                  // before/after/delta 快照
  }
  return { ledger: ctx.ledger, anomalies: deriveAnomalies(ctx), damage: ctx.damage };
}
```

### 3.8 `unknown` / `0` / `N/A` / `param` 四值区分（机器可判）

| 值 | 含义 | 数据写法 | 是否产异常 | UI |
|---|---|---|---|---|
| `unknown` | 有生成机制，原文没给数 | `amount.mode='unknown'` + `unknownInput`（默认 0） | **是**（按 §2.1 ② 分级） | 生成行「生成量未知」；消耗方三选一/提示 |
| `0` | 明确为 0（原文写「无法获得」/「不回复」/显式 0） | `amount.mode='const', value:0` 或 `gen:'known'` | 否 | 不显示 |
| `N/A` | 该角色/该链根本没有这条资源 | 不建 `ResourceDef`；或 `determinism.gen='na'` | 否 | 不显示（轴行字段不出现） |
| `param` | 公式已知，外参缺失（如生命上限百分比） | `amount.mode='param'` + `paramKeys` | **是**，但只提示「补参数」，**不给消耗三选一** | 「参数未知：补 X」 |
| `unknown(window)` | **时间窗型未知**：来源是「每隔 N 秒 / 在水中每 5 秒」这类环境节奏，缺的是**回数** | `amount.mode='unknown'` + `unknownInput`（语义 = **回数**，一次性补记） | 是（只在她自己的行） | 「生成未知」+ `genWhy`；**绝不按命中次数放大** |

> pilot 样板：坎特蕾拉 `ktlWater5`（水中每 5 秒 +1，输入 = 回数，默认 0，首次命中补记一次、受上限夹取）。若写成「每次命中 +N」＝按命中次数放大＝编造。

> 反例（现状）：`gen` 缺失被当成已知（218 条），这是**对的默认**；但 `gen:'na'`/`gen:0` 库里目前 **0 条**（anomaly 报告 §8-6）⇒ 迁移时应把「明确为 0」的条目显式写出来，否则与「未声明」不可区分。

### 3.9 同刻顺序（tie-break）

| 优先级 | 规则 | 说明 |
|---|---|---|
| 1 | 事件序号（引擎事件数组下标） | 台账已按引擎结算序记录，**判定层不重排**（anomaly 边界 3） |
| 2 | 同一动作：动作起点行 < 段行 | 现有段模式已用「动作起点 0 伤 + N 段」表达 |
| 3 | 同一时刻多个资源操作：**衰减/到期 → 生成 → 消耗 → 阈值 → 线性** | 统一模型固定此序；`clear` 排在 `all` 前 |
| 4 | 同一时刻同资源多条生成：声明下标升序 | 保证 `Σ` 可复现 |
| 5 | 同一时刻同资源多条消耗：`clear` → `all` → `fixed/upTo` → 声明下标 | 防「先扣固定再清空」导致差额 |
| 6 | 同 id 重复触发：**刷新窗口，不叠加**（原文「无法叠加」） | 与现有 Buff 语义一致（C692/C691） |

### 3.10 触发粒度

| 粒度 | 取值 | 现状证据 | 统一模型 |
|---|---|---|---|
| 动作级 | 一次施放一次（`per:'action'`） | 资源扣减/开 Buff/效应首段/偏谐值整技能一次（114 §9 锚点表） | `SourceDef.per/ConsumerDef.per` |
| 命中级 | 每命中一次（`per:'hit'`） | `on:'hit'` + `when.skills` | 同上 |
| 段级 | 每段（`per:'segment'`） | 段模式 `_segChild`，9 处动作级副作用隔离 | 同上 |
| 层/跳 | 每层/每 DOT 跳（`per:'stack'`） | `dotTicks`、`tick` | `TickDef` 派生 |
| 持续速率 | 每秒/每 N 秒（`per:'tick', icd:N`） | 丽贝卡每秒 +10、漂泊者-导电霆怒每秒 −10%上限 | `TickDef` + `lastTick` 簿记 |
| 手填 | 用户显式（`on:'manual'`） | 前置/资源列/行覆盖 | **不是事件**：`ui` 入口 |

### 3.11 手填优先级（从高到低）

| 级 | 入口 | 语义 | 现状实现 |
|---|---|---|---|
| 1 | `row.resourceStateOverrides.before/after` | 行边界**强制写状态**（用户显式） | `_rsApply`（同一 `Mech.stateSet`，按 max 夹） |
| 2 | `row.resourceFixes[]` | 异常处置（固定当前值 / 满消耗 / 手填消耗） | `_raApplyFixes`；行级字段已填 ⇒ `fixedSkipped` |
| 3 | 轴行字段（`initFromAxis`） | 本行起始值（0 = 显式从 0 起） | `seedAxis` + `_stkSeed` |
| 4 | 轴级输入（`DATA_AXIS_FIELDS._axis`） | 原文没给的单次量/环境量（默认 0 = 不建模） | `axisVal()` |
| 5 | 资源列 `DATA_AXIS_RES_COL` | 「本行消耗了几个」（gate/layers） | 消费侧读 `resCol` |
| 6 | 声明 `init` | 默认满值/0 | `initTeam` / `_set` |
| 7 | 引擎缺省 | 0 / false / -99 | — |

> 冲突规则：同一资源同一行同时有 ①②③ 时，**① 覆盖 ②**（用户直接写状态优先于异常处置）；② 在「行级字段已显式填写」时**跳过**（现行为 `fixedSkipped`，保留）。

### 3.12 确认失效（stale）

| 项 | 现状 | 统一模型 |
|---|---|---|
| 指纹 | `sig = [skill, known, |delta|, cap, ambiguous, param].join('|')` | `sig = hash(skill, knownAmount, actual, cap, ambiguous, param, **resVintage**, **srcVintage**)` |
| 失效 | `sig` 对不上 ⇒ `stale:true` + 「旧确认失效」 | 同；额外：**同一资源上游任一来源的确定性变化 ⇒ 全部下游确认失效**（不只是本行） |
| 粒度 | 一行一个事件（同资源同技能 ⇒ 1 条） | 保持；段模式按「段事件」独立（`per:'segment'` 时） |
| 重新确认 | 用户再点一次 | 同；UI 不自动清空，标 stale |

### 3.13 多目标隔离

| 项 | 现状 | 统一模型 |
|---|---|---|
| 标记 | `res.<k>.targetScoped`（3 条） | `ResourceDef.scope='target'` |
| 记账 | 引擎仍按「当前目标镜像」记账（anomaly §8-4） | `scope='target'` ⇒ `bucket[targetId][key]`；切目标不串账（INV-12） |
| 异常 | 判定层透传 `targetScoped`，但不分箱 | `AnomalyDef.targetScoped` + `byRow` 带 `targetId` |
| 迁移风险 | 千咲的时间戳/flag 标了 `targetScoped` 但不是真资源 | 按 `kind` 分流：`form/internal` 的 `targetScoped` 不参与资源桶 |

### 3.14 旧字段兼容映射（逐字段）

| 旧字段 / 入口 | 新位置 | 转换规则 | 条数 |
|---|---|---|---|
| `res.<k>.label` | `ResourceDef.label` | 直搬 | 229 |
| `res.<k>.max`（数值/表达式） | `max{mode:'const'|'expr'}` | 数值→const；含 `chain/mode/res.` → expr | 189（229−40 无 max） |
| `res.<k>.init`（数值/表达式） | `init.mode` | `init===max` → `full`；`0` → `zero`；其他 → const/expr；`keep` 保留 | 229 |
| `res.<k>.flag` | `kind:'flag'` | 直搬（`init` 布尔） | 34 |
| `res.<k>.chainMin` | `unlock.chainMin` | 直搬 | 8 |
| `res.<k>.onlyMode` | `unlock.onlyMode` | 直搬 | 1 |
| `res.<k>.gen`/`genWhy` | `determinism.gen/why` | `unknown` 直搬；缺省 → `known` | 10 / 1 |
| `res.<k>.passive` | `readers[]` | **需人工展开**（当前只 1 条：卡提希娅决意） | 1 |
| `res.<k>.skillPool` | `pool.skillPool` | 直搬；同时校验有 `label`、非 `flag` | 3 |
| `res.<k>.internal` | `ui.internal` | 直搬（不显示、不进异常） | 4 |
| `res.<k>.targetScoped` | `scope:'target'` | 仅 `kind∈{energy,stack,count}` 生效 | 3 |
| `res.<k>.note` | `ResourceDef.note` + `SourceDef.why` | note 保留；`why` 逐条迁 | 全 |
| `initFromAxis[k] = field` | `ui.rowField` | 直搬 + 对账 `DATA_AXIS_FIELDS` | 68 |
| `DATA_AXIS_FIELDS[chr].fields[]` | `ui.rowField` + `AxisInputDef` | 角色字段→`rowField`；`_axis` 字段→`axisInput` | 108（40+68） |
| `DATA_AXIS_RES_COL[chr]` | `ui.resCol` + `ConsumerDef{mode:'upTo'}` | `kind:'gate'`→`PassiveDef{threshold}`/`ConsumerDef{mode:'fixed'}`；`layers`→`ConsumerDef{mode:'upTo'}` | 8 |
| `DATA_COND_TERMS[term]` | `PassiveDef.condRef` / `ResourceDef.ui.condTerm` | 有同名 res → 指向 res（只读）；无 res → 保留手填术语并登记「无资源对象」 | 20（3 废弃） |
| `res.<k>` 里 `*Until/*From/*Last/*At/*Start` | `kind:'form'`（`FormDef`） | 时刻戳语义；**不进满值/异常** | 十余条（以脚本分流为准） |
| `row.resourceStateOverrides{before,after}` | `RowOverride{before,after}` | 直搬；校验未知资源/负值判错 | 按行 |
| `row.resourceFixes[]` | `AnomalyConfirm{res,mode,amount,sig}` | 直搬 + `sig` 升 vintage | 按行 |
| `result.resourceAnomalies` | `AnomalyView`（派生） | **不落盘**；结构保持（items/byRow/genRows/total/open/blocking） | 1 |
| `rules[].gain/take/clear/set/tick/append/stamp/seqPush/write/target` | `SourceDef/ConsumerDef/FormDef/内部` | 按 op 拆；`set` 若写资源=FormDef，若写 flag=FormDef | 517 |

### 3.15 新校验契约（`schema v2`，12 条硬规则）

| # | 规则 | 判据 | 现状对应 |
|---|---|---|---|
| C1 | `kind` 必填且与 `max/flag` 自洽 | `flag`/`form`/`internal` 不得有 `max`；`energy/stack/count` 必须有 `max` | 新增（现状 40 条无 max 会被逼出真身） |
| C2 | `determinism.gen='unknown'` 必须带 `why` 且至少一条 `SourceDef.amount.mode='unknown'` | 双向 | 现状 gen+genWhy 已有 |
| C3 | 每个 `SourceDef` 的 `amount.mode` 与表达式自洽 | `expr` 必须能静态枚举依赖；含 `axisVal(` ⇒ 必须 `unknown` 或显式 `exprKnown` | 现靠正则 |
| C4 | 每个 `ConsumerDef` 必须有 `mode`；`fixed/upTo` 必须有 `amount`/`cap` | 禁止裸 `res.x - N` 写回 | 现靠约定 |
| C5 | `max` 是静态值但原文按链变化 ⇒ 必须表达式 | 人工登记表 `CHAIN_LOCKED`（审计 §0.5.3） | 审计已给 lint 伪代码 |
| C6 | 声明级门与规则级门双写 | 链专属资源必须 `unlock.chainMin` **且**每条写/读规则有 `gate` 或 `chainMin` | 现状 8 声明 vs 128 规则 |
| C7 | 无 `ui` 入口的资源必须「有自动来源 或 有读者」，否则判「死资源」 | I1 的硬化版（现状白名单 2 条） | I1 |
| C8 | `flag` 不得被 `take/gain` 数值写 | 写 op 白名单 | 新增 |
| C9 | `skillPool` 资源必须数值 + 有 `label` + 非 `flag`；`resName` 必须唯一绑定 | 现状 S2 已有 | S2 |
| C10 | `targetScoped` 资源不得同时挂 `stack`；且必须进 per-target 桶 | 现状 S2 已有，补「桶」判据 | S2 扩展 |
| C11 | 条件术语若有同名资源 ⇒ 必须只读引用，不得二次手填 | 新增（消 I11 类冲突） | 新 |
| C12 | 异常只读：`AnomalyDef` 不得出现在伤害/资源写路径 | 源码锚 + 行为对拍（mode:'known' 与不处置逐位相同） | anomaly 边界 8 |
| C13 | `gen` 只能取 `known` / `unknown`（+ `param` / `na`）；写 `unknown` **必须**带非空 `genWhy` | 数据结构校验 | **pilot 已落地（schema S5）** |
| C14 | 任意位置出现 `axisVal('<key>')` ⇒ 必须存在同名 `_axis.fields` | **整棵 `DATA_STATES.<角色>` 序列化后正则扫**，覆盖 `gain/take/set/if/buff/append`，不依赖白名单 | **pilot 已落地（schema S5）** |
| C15 | `init` 表达式不得引用其他资源（`res.<other>`） | 静态扫描 `init` 字符串 | 新增（对应 §3.16 已知失效点） |
| C16 | `WindowDef` 必须声明 `refresh`（`reset`/`keep`）与 `close.when` | 新模型校验 | 新增 |

---

### 3.16 同拍派生语义（pilot 现状 + 模型建议）

| 项 | pilot 现状 | 问题 | 模型建议 |
|---|---|---|---|
| 卜灵「消耗卦象 → 少阳 → 阴阳相生」 | 同一条规则里 `take` + `set:{shaoyang:true, yinyang:"res.shaoyin && res.shaoyang"}`，**靠键序**（shaoyang 先写、yinyang 后读） | 键序是隐式契约，JSON 重排/迁移会静默改变结果 | ① 固化「同一 `set` 内按声明序求值」**并**在 schema 里校验派生字段排在依赖字段之后；或 ② 新增 `derive` 字段（声明依赖图，引擎拓扑求值）。**建议 ① 先行 + ② 作为 D-4 后的升级** |
| 坎特蕾拉「迷离归 0 → 关窗」 | 必须排在 `take` 之后、同 `phase:"pre"`、`if` 读实时值 | 规则顺序依赖数组下标（pilot 已因「插在前面」踩红 C477/C643） | 模型改为**显式 `after:['<consumerId>']`**，禁止靠数组位置表达先后 |
| 卡卡罗 `rules[0]` 必须是 C6 猎杀影 | 断言表按**数组下标**引用（C477/C643） | 迁移会打乱下标 | 迁移脚本必须「追加在末尾」，并把下标引用改成 id 引用（记入 B0 的迁移约束） |
| 西格莉卡「符文 take」与「日灵能量两档 take」 | 分两条规则 | `_steps` 的 `env.removed` 只记最后一次 take，合并会把两档判据算成 2 | 模型要求**同一资源的多次 take 分条**，`removed` 改为累计数组 |

> 这四条是 pilot 实测踩出来的「顺序即语义」清单；§4.1 的迁移决策树必须把它们作为例外登记（不能按 JSON 键序机械搬运）。

### 3.17 pilot 结论：可直接迁入 vs 必须等模型定稿

> 来源：`C:\002START\ww-parallel\lane-dmg-res-p0-3\_work\dmg-res-p0-3.md` §7（独立克隆 `dmg-res-p0-3`，主库未集成）。

**可直接迁（已在卡卡罗/卜灵/坎特蕾拉/西格莉卡四人上形状一致）**

| # | 模式 | 模型落点 | pilot 证据 |
|---|---|---|---|
| P1 | `ResourceDef = {label, max, init, gen?, genWhy?, axisField?}`，`max` 允许表达式、`init` 只允许数值/不依赖其他资源的表达式 | §3.2 | 四人 6 条资源 |
| P2 | 默认满值 + 显式 0 三分支（`init` / 轴行留空 = keep-init / 轴行 0 = 显式从 0） | §3.2 `init.mode`、§3.11 | 5 个轴行字段 |
| P3 | 窗口 = 时刻资源（`-99` 哨兵 + `reset`/`keep` + 条件提前关） | **新增 §3.2b `WindowDef`** | `kkSAUntil` / `ktlShelUntil` |
| P4 | 未知生成三档 + `genWhy` 必填 + `axisInput.ref`；时间窗型未知 = **回数**、一次性补记 | §3.8 新增 `unknown(window)` 行 | `ktlWater5`（水中每 5 秒） |
| P5 | **W-01**：消耗永不 gate 技能；替换/可用性由玩家显式选技能 | §3.1 原则 7 | 5 个替换技能全部「选了就打」 |
| P6 | 两条机器契约（`gen` 三档 + `axisVal` ↔ `_axis`） | §3.15 C13/C14 | schema S5 |

**必须等模型定稿（单列，pilot 只能标 unknown / 待裁）**

| # | 缺口 | 为什么现在做不了（pilot 实测） | pilot 临时处理 | 定稿后动作 |
|---|---|---|---|---|
| K1 | **有序队列**（卦象艮/震牌型与顺序、符文期望/答问） | `res` 只能存数字；`seq` 原语是「最近 N 次技能序列」，不支持「带类型有序牌 + 左移移除 + 组合判定」 | 只计枚数（上限夹取 = 「左移一格」的枚数等价） | 新增 `QueueDef`（元素类型 + FIFO/LIFO + 左移/右移 + 组合判定），D-4 |
| K2 | **跨资源 init 表达式** | `Mech.initTeam` 用**空 `res`** 求 init ⇒ `res.句点` 恒 0（符文 `init` 会恒 2） | `init` 写数值 4，上限用 `max` 表达式（运行时实时读） | 引入建场拓扑序（依赖图）或规定 `init` 禁读 `res`（C15），D-7 |
| K3 | **环境态 / 在场事件源** | 引擎没有「在水中 / 在某区域内」状态位 | `ktlWater5` 轴级输入（回数、一次性补记） | 新增 `EnvStateDef`（区域/状态位 + 进入/离开事件），D-6 |
| K4 | **生成粒度（按命中 vs 按施放）** | 原文「命中目标时，回复1点」没说每段还是每次施放 | 按**每个命中事件** +1（与千咲锯环同口径） | 模型 `SourceDef.per` 已有枚举，缺的是**原文判据表**（哪些技能算「一次施放」），D-3 |
| K5 | **同拍派生语义** | 现靠 `set` 键序（shaoyang 先写、yinyang 后读）；数组下标还被断言表引用 | 键序 + 规则写在 take 之后 | §3.16 两条方案（声明序校验 / `derive` 字段），D-4 前置 |

## 4. 迁移方案（现有入口 → 统一模型）

### 4.1 229 条 `res` 键的分流决策树

```
for each res key:
  if max 存在（数值或表达式）:
      if skillPool → kind='energy'（池）
      elif label 含 '层' / 原文是层数 → kind='stack'
      elif label 含 '次数'/'剩余'/'已' → kind='count'
      else → kind='energy'
  else:  # 40 条无 max
      if flag === true → kind='flag'
      elif key 匹配 /(Until|From|Last|At|Start|Done|Used|Ok|Ready)/ → kind='form'
      elif internal === true → kind='internal'
      elif label 是形态/状态名（念相/布景之形/幻灭之形/恶魔位格/统御众机…） → kind='form'
      else → **待人工判定**（进 §7 待裁，禁止猜）
```

| 分流结果（预估，按探针清单逐条可复现） | 条数 | 迁移批 |
|---|---|---|
| `kind='energy'`（含池 3 条，含 10 条 unknown） | 约 110 | B1 |
| `kind='stack'` | 约 45 | B2 |
| `kind='count'` | 约 30 | B3 |
| `kind='flag'` | 34 | B4 |
| `kind='form'`（时刻戳/形态窗） | 约 20 | B5 |
| `kind='internal'`（`internal` 4 + 内部计数器） | 约 10 | B5 |
| 无 `max` 但有原文数值（**缺口：上限未声明**） | 至少 2（仇远 `lzzy` 600 / `zhuzhao` 400） | 先补 `max` 再迁移 |

> 口径：以上是**分流规则 + 量级**，不是逐条结论；逐条以分组报告 + 迁移脚本的 dry-run 清单为准（脚本必须输出「键 → kind → 批」三列，人工抽检 10%）。

### 4.2 `DATA_AXIS_RES_COL`（8 条）

| 角色 | 资源 | 现 `kind` | 统一模型 | 迁移动作 |
|---|---|---|---|---|
| 丹瑾 | 彤华 | gate | `PassiveDef{threshold:60}` + `ui.resCol`（只读替代） | 先保留 gate；补真 res 后 gate 变只读镜像 |
| 赞妮 | 焰光 | layers | `ConsumerDef{mode:'upTo',cap:40}` + res `yan` | 与 res 双入口**互斥**（现状已互斥），统一为「res 唯一真值，resCol 只是本行消耗覆盖」 |
| 达妮娅 | 黯核 | layers | `ConsumerDef{mode:'upTo'}` + `clamp.max='chain>=3?5:3'` | 补 clamp（现状手填不夹） |
| 心 | 霆心域 | layers | `ConsumerDef{mode:'upTo'}` + `gate:chain>=1 && mode==='电磁'` | 补门（现状手填无门） |
| 景燃 | 命火 | gate | `PassiveDef{threshold:1}` + `gate:chain>=2` | **补 chainMin:2**（审计唯一 P0 误算） |
| 爱弥斯 | 即刻响应 | gate | `PassiveDef{threshold:1}` + `gate:chain>=1` | 现状 MOD 有链门，统一到声明级 |
| 陆·赫斯 | 日髓能流 | gate | `PassiveDef{threshold:300}` | 与 `res.energy` 合并（现状双入口） |
| 秧秧·玄翎 | 流响 | gate | `PassiveDef{threshold:1}`（ER 门）+ res `lx` | 现状 OR 兼容（`res.流响>0 || resCol>0`），迁移后 res 唯一 |

### 4.3 `DATA_AXIS_FIELDS`（108 条）

| 类别 | 条数 | 迁移 | 校验 |
|---|---|---|---|
| `_axis` 轴级输入 | 40 | `AxisInputDef{key,type,def,min,max,note}` | 键必须在 `SourceDef.amount.unknownInput` 或 `PassiveDef` 中被引用，否则「死输入」判警 |
| 角色轴行字段 | 68 | `ResourceDef.ui.rowField` | 必须与 `initFromAxis` 逐条对上（现状 S5 已对账） |
| 其中默认满值批（44 条，`T` 集中表） | 44 | `init.mode='full'` + `ui.rowField` | `def === res.max`（S5 硬对账，一位不差）；现库 `initFromAxis` 共 **68** 条（44 为 default-full 批口径） |

### 4.4 条件术语（20 条，4 条 `_deprecated`）

| 类型 | 例子 | 迁移 |
|---|---|---|
| 有同名资源 | 彤华、雪锈、决意、念意 | 改为**只读引用**（读 `ResourceDef`），删掉第二份手填（C11） |
| 无资源对象的纯手填 | 普攻叠层、加麻加辣、杀戮武装、天籁、朱蚀之刻、缚罪标记、闪避反击、解离、月相流转、荷蓑出林、山河水境额外伤害 | 保留为 `ManualTermDef`，但必须登记「为什么没有资源对象」（多数是目标状态/单次判定） |
| 已废弃 | 狮子奋迅、决意（旧）、小孩子才做选择、烟岚攻击提升（4 条带 `_deprecated`） | 迁移时物理删除（或保留 `_deprecated` + `_deprecatedWhy` 到下一批） |

### 4.5 `resourceStateOverrides` / `resourceFixes`

| 项 | 迁移 |
|---|---|
| `row.resourceStateOverrides = {before:{资源:值}, after:{…}}` | `RowOverride{before,after}`，校验（未知资源/负值 fail-closed）原样保留 |
| `row.resourceFixes = [{res,mode:'full'|'manual'|'known',amount,sig}]` | `AnomalyConfirm`；`sig` 升为 `vintage`（含来源指纹） |
| 空数组/空对象 = 删除键 | 保持（旧轴无字段 ⇒ 一次都不写） |

### 4.6 `resourceAnomalies`（派生视图）

| 字段（现状） | 迁移后 | 说明 |
|---|---|---|
| `items[]` | `AnomalyView.items` | 结构不变（含 `chr/rid/label/kind/rowIndex/skill/srcRowIndex/srcT/cap/knownAmount/actual/sig/stale/blocking/resolved/fixed`） |
| `byRow` / `genRows` | 同 | 只读 |
| `total/open/blocking` | 同 | 计数口径：`open = !resolved`，`blocking = blocking && !resolved` |
| `fixedSkipped` | 同 | 行级字段已填 ⇒ 跳过确认 |

### 4.7 冲突清单（8 类）与兼容层

| # | 冲突 | 证据 | 影响 | 兼容层（迁移期） |
|---|---|---|---|---|
| 1 | **计数口径 193 vs 229** | schema I1 读数 193（2026-12-10 03:30）vs 现库 229 | 迁移脚本若写死 193 会漏 36 条 | 脚本按现库枚举 + 白名单快照；报告与 schema 注释同步改「当前 229（可漂移）」 |
| 2 | **非资源混入 `res`** | 40 条无 `max`；审计 §4.4 手工排 27 条「计算缓冲」 | 满值/未知口径误伤时刻戳与内部开关 | `kind` 分流（4.1）；`form/internal` 不参与 `full`/异常/UI |
| 3 | **倍率池双入口** | 3 条 `skillPool`（韶光/锯环/锻雪）+ 轴行资源列手填 | 手填优先 vs 池读真资源不统一（赞妮互斥、秧秧 OR、今汐手填优先） | 统一为「res 唯一真值 + 本行消耗覆盖」；池读 `ResourceDef`；旧 `resCol` 保留只读 |
| 4 | **资源列 gate 与真 res 并存** | 8 条（5 gate / 3 layers） | 同一资源两套语义（剩余 vs 本次消耗） | `ConsumerDef.mode:'upTo'` + `ui.resCol` 只作「本行覆盖」；gate 类迁 `PassiveDef.threshold` |
| 5 | **条件术语重复** | 20 条中 4 条与 res 同名（彤华/雪锈/决意/念意） | 两份手填可能不一致 | C11：同名 ⇒ 只读引用；旧术语保留映射到 res |
| 6 | **`targetScoped` 未真分账** | 3 条标记，引擎仍按当前目标镜像 | 切目标可能串账（INV-12 现在只能靠「没这种资源」侥幸过） | `scope='target'` + per-target 桶；迁移期先只对 `kind∈{energy,stack,count}` 生效 |
| 7 | **同 code 多分支** | 菲比 `fy` 15/30、达妮娅 `cores` ≤5、穗穗 `ffx` 档位 | 消耗量/阈值不确定 | `ConsumerDef.ambiguous` + `resolveBy:'branch'`；有歧义即阻塞 |
| 8 | **`变01` castTypes 错位** | 卡卡罗 `变01` type=共鸣解放、castTypes=["变奏"]；C5 `onlySkills:["变01","变02"]` | 形态窗由谁开、C5 打错技能 | **建窗前单列小批核 code↔技能↔castTypes**（第3组 D6），不进迁移 |

### 4.8 迁移判定表（每条资源四问）

| 问 | 答案 → 动作 |
|---|---|
| 有 `max` 吗？ | 无 → 只能 `flag/form/internal`；若原文有数值（仇远 600/400）→ **先补 max** |
| 有生成机制吗？ | 无 → `determinism.gen='na'`；有但无数 → `unknown` + 轴级输入 |
| 有读者吗？ | 无 → 只登记，不声称完成（B 类门槛资源允许「读者=可用性诊断」） |
| 有 UI 入口吗？ | 无 → 保留自动链路 + 在资源流水只读显示；有多个 → 收敛为一个主入口 |

---

## 5. 分批并入顺序

### 5.1 批 A · 基础引擎与统一校验（零角色改动）

| 项 | 内容 | 验收 |
|---|---|---|
| A1 | 新增 `Engine.Resource` 解释器（ResourceDef/SourceDef/ConsumerDef/PassiveDef/AnomalyDef 的**读取**，不接任何生产声明） | 单测：模型 → 与现有 `Mech` 对同一批声明求值，**逐位相同**（对拍基准 = 现库 229 条） |
| A2 | `schema-check` 加 12 条硬规则（§3.15），先只对「新声明」生效；旧声明走兼容层（`legacy:true`） | `schema` H=0（旧声明不红、新声明缺字段必红） |
| A3 | 统一 lint：chain-mode 不变量（审计 §0.5.3 的 lint 落地）、死输入、死资源、双入口 | 报告列出存量告警（允许 W，不允许 H） |
| A4 | 异常视图统一（`AnomalyView` = 现 `resourceAnomalies` 的字段超集） | `ui-v2` 423 项全绿 + 新增 3 项视图等价断言 |

> 批 A **不产生任何数字变化**（INV-07 必须成立）；`baseline-run` 1245/1245、指纹 4233/差 0。

### 5.2 批 B · 按资源类型批量转换（B1~B5）

| 批 | 范围 | 迁移动作 | 定向不变量 | 数字面 |
|---|---|---|---|---|
| B1 | `kind='energy'`（约 110，含 3 池、10 unknown） | 声明 → `ResourceDef`；`gain/take` → `Source/Consumer`；池绑定 | INV-01/02/03/04/07/08 | 允许「无变化」或「按已知量扣」的差分，逐行归因 |
| B2 | `kind='stack'`（约 45） | 同上 + 衰减 `refresh/decay` → `TickDef` | INV-01/05/09 | 同上 |
| B3 | `kind='count'`（约 30） | 计数器/次数（含「已消耗计数器」方向反的条目） | INV-01/06/08 | 方向反的条目**先待裁**（§7） |
| B4 | `kind='flag'`（34） | 布尔 → `kind:'flag'`，禁止数值写 | INV-01/10 | 0 漂移（flag 不进乘区） |
| B5 | `kind='form'/'internal'`（约 30） | 时刻戳 → `FormDef`；内部簿记 → `ui.internal`、不进异常 | INV-07/11 | 0 漂移（不参与满值/异常） |

> 每批只跑「该批新增/改写的资源」的定向断言 + 受影响 cards/rotations 的 baseline 子集；**不跑全量**。全量留到批 C 结束。

### 5.3 批 C · UI 与旧轴兼容

| 项 | 内容 | 验收 |
|---|---|---|
| C1 | 行检查器资源区（生成/消耗/被动/异常）接新模型；旧「资源」段保留只读镜像 | `ui-v2` 全量 + 资源相关定向 |
| C2 | 轴行字段/轴级输入/资源列三入口统一渲染（数据驱动） | 68 + 40 + 8 逐项快照 |
| C3 | 旧轴兼容层：旧声明（`legacy:true`）+ 旧存档（`resourceStateOverrides/resourceFixes`）双向 | INV-07、导入→导出→导入幂等 |
| C4 | 最终统一跑：九闸 + `baseline-run`（1245/1245，基线以当时为准）+ `test-engine` + `ui-v2` + `npm run build` | 9/0/0、H=0、KPI 逐位/逐行归因 |

### 5.4 每批的门槛（不提前、不合并）

| 阶段 | 必须跑 | 明确不跑（理由） |
|---|---|---|
| 批 A | `schema-check`、模型单测、`ui-v2` 定向、`test-engine` 定向 | 全量九闸（无生产声明变更） |
| 批 B1~B5 | 该批定向断言 + `baseline-run` **子集**（受影响卡）+ 指纹 **diff 定向** | 全量九闸（跨批累积会重复跑） |
| 批 C | 九闸 + 全量 baseline + ui-v2 全量 + build + 两档 | — |

### 5.5 回滚策略

| 层 | 策略 |
|---|---|
| 单批 | `git checkout` 该批文件；基线卡按 `manifest.relock.oldValues` 回滚；指纹按 `_backup/<批次>/pre/` 回滚 |
| 兼容层 | 旧声明保留 `legacy:true`，可逐角色翻回（沿用 `FEATURES.legacyRoleBranches` 的开关思路） |
| 数据 | `_backup/<批次>/post/fp-archive-*.json` + `_scripts/baseline/manifest.json` 双留痕 |

---

### 5.6 按六组缺口的接入顺序（2026-12-11 03:19 合成后修订）

> 原则不变（先引擎与校验 → 按类型批量 → UI 与旧轴），但**批 B 之前先插一个 B0**：六组交叉核对后，有 21 条「真缺陷」属「已有声明但接错/接漏」，它们必须先修，否则 B1~B5 会把错误一起搬进新模型。

| 批 | 范围 | 条数 | 具体条目（合并去重） | 定向验收 |
|---|---|---|---|---|
| **A** | 引擎 + 校验（零角色改动） | — | 见 §5.1 | INV-07/13/14/18 |
| **B0** | **真缺陷修复**（改数字，先修再迁；**pilot 四人已在独立克隆接真，可直接复用其声明形状**：卡卡罗 残忍/杀意/kkSAUntil、卜灵 卦象/yinyang、坎特蕾拉 迷离/颤栗/ktlShelUntil/ktlWater、西格莉卡 句点/符文） | **21** | 丽贝卡 C3 链门（W-18）｜珂莱塔灵萃 `z11/z21`（W-16）｜陆·赫斯双入口 + 6 链 136%（W-14/W-15）｜达妮娅 黯核 5 枚 + `r31` 清空（W-10/W-13）｜丹瑾 C4 双算（W-26）｜清宵 凝识 25（W-11）｜菲比 祈愿/福音（W-12）｜白芷 念意治疗（W-07）｜忌炎 破阵值（W-08）｜秧秧·玄翎 苍翎/绝息/流岚（W-09）｜椿 含苞（W-06）｜爱弥斯 于万籁之前 + C3（W-02/W-03）｜布兰特 戏中人生（W-23）｜奥古斯塔 起手满（W-24）｜安可 C6 锚点（W-25）｜莫宁 拆 block（W-22）｜坎特蕾拉 治疗门（W-31） | 每条 1 条成对断言 + 受影响卡逐张重锁 + `ledger.delta` 点名 |
| **B1** | `kind='energy'`（含 3 池 + 41 条未知/参数） | 约 110 | 六组全部能量条（韶光/焰光/余烬/锯环/锻雪/水云息/芳菲信/寒意/电涌/霆怒/暗流/尘微/狂热/决意/灵萃/…） | INV-01/02/03/04/07/08 |
| **B2** | `kind='stack'` | 约 45 | 层数类（决意层/流金/集意/该你了/睿知/以众愿为冕/羔羊/羽誓/蕾/…） | INV-01/05/09 |
| **B3** | `kind='count'` | 约 30 | 次数/计数器（卦象/残忍/杀意/迷离/颤栗/实论数据/战势/权炳/威慑/灵韵/极意/透视/热压弹/破阵值/本色/符文/句点/雾滴/想象…） | INV-01/06/08 |
| **B4** | `kind='flag'` | 34 | 布尔状态（阴阳相生/风我同频/天心空明/赦罪/告解/即刻响应/…） | INV-01/10 |
| **B5** | `kind='form'/'internal'` | 约 30 | 时刻戳/形态窗/内部簿记（杀戮武装/蜃境/燃焰/鹤影/星域/失序窗/冰痕/…） | INV-07/11 |
| **C** | UI + 旧轴兼容 + 文案 | — | W-47 景燃元数据 4 处、W-48 审计 67 处、三入口统一渲染 | 九闸 + 全量 baseline + build |

> **顺序理由**：B0 的 21 条全部属「改数字」，若留到 B1~B5 之后，迁移期的「0 漂移」基线会被错误数字污染；B0 完成后冻结一版基线，B1~B5 才有可信的对照物。

## 6. 自动验收策略（不变量清单）

### 6.1 不变量 INV-01 ~ INV-18

| # | 不变量 | 判据（机器） | 落点 | 反向自证 | 批 |
|---|---|---|---|---|---|
| INV-01 | 资源非负 | 所有 `bucket[k] >= 0`（`-99`/`-1` 时刻哨兵白名单） | 台账逐行 + 断言 | 摘 `take` 的 `min` ⇒ 出现负数即红 | A/B |
| INV-02 | 已知+未知=总量 | 手填 N ⇒ 池归零且 `delta=-N`；未知来源不计入总量 | 台账 + anomaly | 摘 `unknown` 标记 ⇒ 总量少算即红 | B1 |
| INV-03 | 消耗不超上限 | `take = min(当前, cap)`，`cap` 与原文一致（`_raCapOf` 两种写法） | 断言 + 台账 | 把 `min` 改成写死 N ⇒ 空池仍扣 ⇒ 红 | B1 |
| INV-04 | 未知生成分级正确 | 已知够 ⇒ 非阻塞；不够 ⇒ 阻塞；`all` ⇒ 必阻塞 | anomaly 单测 | 把 known 改成 0 ⇒ 分级翻转 ⇒ 红 | B1 |
| INV-05 | 链门 | `chain < chainMin` ⇒ 0 且不生成不消耗（声明级 + 规则级双写） | C715 式枚举 + lint | 摘 `chainMin` ⇒ 0 链得值 ⇒ 红 | B1~B3 |
| INV-06 | 模态门 | `onlyMode` 匹配才可用；不匹配 ⇒ 0 | 同上 | 摘 `onlyMode` ⇒ 非电磁模态得值 ⇒ 红 | B1~B3 |
| INV-07 | 旧轴 0 漂移 | 未触碰声明/卡的 `digits`/`cum`/`hits` 逐位不变 | `baseline-run` + 指纹 | 任意迁移引入差异必须逐行归因，否则红 | 全批 |
| INV-08 | 确认不重复消费 | 一次确认只解决当前事件；后续未知生成再次产生条目 | anomaly 单测 5 | 连点两次确认 ⇒ 第二次不得再扣 ⇒ 红 | B1 |
| INV-09 | 阈值前/达到/超过三态 | 未达不触发、达到触发、超过不重复触发 | C723 式 + 成对轴 | 把 `>=` 改 `>` ⇒ 达阈不触发 ⇒ 红 | B1~B3 |
| INV-10 | flag 不参与数值 | `kind:'flag'` 无 `take/gain` 数值写 | lint + 断言 | 给 flag 写 `gain:1` ⇒ 红 | B4 |
| INV-11 | 异常仅元数据 | 处置前后 `total/hits/ledger.delta` 逐位相同（除被处置值） | anomaly 边界 8 | 把处置写进 `Engine.Damage` ⇒ 数字变 ⇒ 红 | A/B |
| INV-12 | 切目标不串账 | `scope='target'` 资源独立桶；切目标后 A 目标的层数不落到 B | 多目标测试 | 关掉桶 ⇒ 串账 ⇒ 红 | B/C |
| INV-13 | 旧字段兼容 | 旧声明（`legacy:true`）在新解释器下与旧 `Mech` 逐位相同 | 对拍（229 条全量） | 改一个映射 ⇒ 对拍差异 ⇒ 红 | A |
| INV-14 | 同刻顺序 | 衰减→生成→消耗→阈值；`clear` 先于 `all` | 构造同刻事件 | 交换顺序 ⇒ 台账差异 ⇒ 红 | A |
| INV-15 | 触发粒度 | 动作/命中/段/tick 各自计数正确（段模式动作级副作用一次） | C702~C708 式 | 把动作级改每段 ⇒ 双算 ⇒ 红 | B1/B2 |
| INV-16 | 手填优先级 | ①行覆盖 > ②确认 > ③轴行字段 > ④轴级 > ⑤资源列 > ⑥init | 组合用例（4×4） | 任意两级交换 ⇒ 期望值变 ⇒ 红 | C |
| INV-17 | 确认失效 | `sig` 变化 ⇒ `stale:true` + 「旧确认失效」 | anomaly 单测 | 改上游生成量 ⇒ 确认不失效 ⇒ 红 | B1 |
| INV-18 | 上限/默认自洽 | `init.mode='full'` ⇒ `def === max`（S5）；无 `max` ⇒ 禁止 `full` | schema S5 + 新 C1 | 无 max 写 full ⇒ 红 | A/C |

### 6.2 门禁分层（防「跑绿≠看见」）

| 层 | 内容 | 触发 |
|---|---|---|
| L0 静态 | schema 12 条 + lint（chain-mode/死资源/死输入/双入口） | 每次提交 |
| L1 定向 | 该批资源的「声明枚举 + 成对条件 + 反向自证 + 账本点名」（§4.6 第3组形状） | 每批 |
| L2 全量 | 九闸 + `baseline-run` + `ui-v2` + build | 批 C 结束 |
| L3 结构盲区补守 | `DECL_ONLY` 23 人 + `OFFICIAL` 官方轴覆盖不到的窗 ⇒ 必须由 cards/rotations + 断言点名（D205 第一种缺口） | 批 B/C |

### 6.3 反假绿清单（必须写进每批报告）

| 假绿形态 | 判据 |
|---|---|
| 只证明「条目存在」不证明「数字变了」 | 必须有 `ledger.delta` 逐行点名 |
| 两臂恒等（D205） | 成对轴/成对条件必须能构造出差异；造不出 ⇒ 改断言，不加卡 |
| 夹具自带字段导致转发逻辑没被测到 | 夹具必须构造「只有被测代码能提供该字段」的形态 |
| 指纹看不见 | `DECL_ONLY`/无轴卡角色 ⇒ 显式点名补守人 |
| 跳过=通过 | `test-engine@sandbox` SKIP 必须另派受限档；EPERM 子判据跳过必须写明 |

---

### 6.4 18 条不变量的六组覆盖矩阵（谁已经被守、谁还空着）

> `✓` = 该组已有可复用的断言/基线卡；`△` = 部分覆盖（只守声明层或只守单侧）；`空` = 无覆盖，必须新写。

| # | 不变量 | g1 | g2 | g3 | g4 | g5 | g6 | 补守建议 |
|---|---|---|---|---|---|---|---|---|
| INV-01 | 资源非负 | ✓ | ✓ | ✓ | 空 | △ | 空 | 每批统一断言（全库扫） |
| INV-02 | 已知+未知=总量 | ✓ | △ | 空 | 空 | △ | 空 | 41 条未知资源逐条补 |
| INV-03 | 消耗不超上限 | ✓ | ✓ | ✓ | 空 | ✓ | △ | B3 计数类统一 |
| INV-04 | 未知生成分级 | ✓ | ✓ | 空 | 空 | △ | 空 | UI 层已有，补数据侧断言 |
| INV-05 | 链门 | ✓ | △ | ✓ | 空 | △ | 空 | 心·霆心域（W-46 类）先修 |
| INV-06 | 模态门 | ✓ | △ | 空 | 空 | ✓ | 空 | 仅 1 条 onlyMode（心） |
| INV-07 | 旧轴 0 漂移 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 全库唯一全员覆盖项 |
| INV-08 | 确认不重复消费 | ✓ | 空 | 空 | 空 | 空 | 空 | ui-v2 已有，数据侧补 |
| INV-09 | 阈值三态 | ✓ | ✓ | △ | 空 | ✓ | △ | 阈值类逐条 |
| INV-10 | flag 不参与数值 | 空 | △ | △ | 空 | 空 | △ | B4 统一 |
| INV-11 | 异常仅元数据 | ✓ | 空 | 空 | 空 | 空 | 空 | 全库对拍 |
| INV-12 | 切目标不串账 | 空 | 空 | 空 | 空 | 空 | 空 | **全库无覆盖**（赞妮 W-20 是唯一 targetScoped 候选） |
| INV-13 | 旧字段兼容 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 对拍 229 条 |
| INV-14 | 同刻顺序 | 空 | △ | 空 | 空 | 空 | 空 | 新写（衰减→生成→消耗→阈值） |
| INV-15 | 触发粒度 | △ | △ | △ | △ | △ | △ | 段模式已有，资源侧缺 |
| INV-16 | 手填优先级 | ✓ | ✓ | △ | 空 | ✓ | △ | 三入口统一后补 |
| INV-17 | 确认失效 | ✓ | 空 | 空 | 空 | 空 | 空 | 41 条未知资源补 |
| INV-18 | 上限/默认自洽 | ✓ | ✓ | ✓ | △ | ✓ | △ | S5 已有；无 max 40 条补 C1 |

> **三个「全库空白」必须新写**：INV-12（切目标不串账）、INV-14（同刻顺序）、INV-02/04/11 的数据侧部分。它们不在任何组的既有断言里 —— 这是本轮合成**唯一新增的验收工作量**。

## 7. 仍需 Wu 裁定（六组合并 · 2026-12-11 03:19）

> 来源：六组待裁清单（g1 §8、g2 §6、g3 §6、g4 §6.2、g5 §5.4、g6 §6）＋ handover §5 ＋ 本报告原 §7，合并去重为 **50 条**，按「改数字 / 只挡施放 / 形态 / 文案」四类排列。
> 每条保留**原文证据（逐字关键句）**与**报告出处**；括号内是组内原编号。**未拍板前一律 fail-closed**（见 §7.5）。

### 7.1 改数字（A 类：会动伤害/治疗/ER/上限/起手值）— 31 条

| # | 决策点 | 原文证据 | 现状 / 影响 | 选项 → 建议 | 出处 |
|---|---|---|---|---|---|
| W-01 | **资源不足是否抹掉技能级后果**（原 D2） | 「持有3点【残忍】时，重击替换为重击「仁慈」」「持有5点【杀意】时，普攻替换为重击「死告」」 | B ⇒ 卜灵/卡卡罗/坎特蕾拉现有轴**全部下降** | A 不抹（只记账+扣+可得性诊断）→ **A** | handover §5-D2、g1 §8-D1、g3 §6-D2 |
| W-02 | 爱弥斯 C3「星与星之间」替换 60%/层、终结 +25% | `1210 mingzuo C3` | 现按 20%/30% ⇒ 少算 | A 接 → **A** | g4 G4-D1 |
| W-03 | 爱弥斯【于万籁之前】200% 加深（0 链固有） | `1210 skill[7]` | 0 落点 ⇒ 少算 200% | A 接（`deep`，门=即刻响应）→ **A** | g4 G4-D2 |
| W-04 | 琳奈【流光】上限 120 / C6 360 + 档位 | `1509 skill[2]`「【流光】上限120点」 | 只建池不接档 ⇒ 三档倍率无门 | A 建池+档位 → **A** | g4 G4-D7 |
| W-05 | 灯灯强光穿射段数（每 25 点 +1，≤4） | `1504 skill[2]` | 段数不可算 | A `append.times` 读消耗量 → **A** | g4 G4-D5 |
| W-06 | 椿【含苞】+50% / 蕾 +5%/层≤50% / C6 250% | `1603 skill[2]`、C6 | 全缺；C3 +58% 按常驻 ⇒ 一半偏小一半偏大 | A 建 15 秒窗+蕾层 → **A** | g6 §6-6 |
| W-07 | 白芷【念意】每点 1 跳治疗（63+0.31%，2 秒）+4/+8 协奏 | `1103 skill[2]`、C1 | 只有条件术语 | A 建资源+治疗 → **A** | g6 §6-7 |
| W-08 | 忌炎【破阵值】e1 +20% / r1 后动门 | `1404 skill[2]`「【破阵值】上限60」 | `res` 空（审计误判为有声明） | A 建 + 轴级输入 → **A** | g6 §4.1-4、§6-8 |
| W-09 | 秧秧·玄翎【苍翎 2/绝息/流岚 +160%×2（25s ICD）】 | `1610 skill[2]`「【苍翎】上限2点…暴击伤害提升160%」 | 0 落点（审计误记「原文空白」） | A 全接 → **A** | g6 §4.1-2、§6-9 |
| W-10 | 达妮娅 `r02` 每枚 +150% 按 C3 的 5 枚 | `1211 skill[1]`（无 3 枚上限） | `min(3,…)` 夹到 3 ⇒ C3 少算 300% | A 放开 `chain>=3?5:3` → **A** | g6 §4.1-7、§6-1 |
| W-11 | 清宵【凝识】上限随 C2 → 25 | `1413 mingzuo C2`「层数上限提升至25」 | `max` 固定 15 | A `chain>=2?25:15` → **A** | g6 §4.2-5、§6-2 |
| W-12 | 菲比 祈愿 120 / 福音 60（生成 `z11`/`e11` +60） | `1506 skill[2]` | 现 100/100、生成挂 `r1` | A 按原文 → **A** | g6 §4.2-8/9、§6-10、Q1 |
| W-13 | 达妮娅 `r31` 清空虚质粒子 | `1211 skill[2]`「消耗所有【共形能量】与【虚质粒子】」 | 只清共形 | A 清空 → **A** | g6 §4.2-4、§6-11 |
| W-14 | 陆·赫斯 6 链 136% 是否双算 | `1510 mingzuo C3/C6`（C6 无 136% 条款） | 空11 合计 382% vs 原文 246% | 先跑链 6 空11 读数 → **A 删 MODS 的 1.36** | g2 §6-D3 |
| W-15 | 陆·赫斯【日髓】双入口（资源列 vs 真资源） | `1510 skill[2]`「已满300则进入【黄金的裁量】」 | 只按真资源跑低估、只按资源列跑无退出 | 统一为真资源唯一真值 → **A** | g2 §0.2-2、§6 |
| W-16 | 珂莱塔【灵萃】补 `z11`/`z21` 消耗全部 | `1107 skill[0]/[2]`「消耗所有【灵萃】」 | 只有 `e22` 清空 ⇒ 阈值几乎恒满 | 补 `take:all` → **A** | g2 §5.1、§6-D5 |
| W-17 | 洛瑟菈【照片 3】/【印象 150】建不建 | `1109 skill[2]` | 未建模 ⇒ 胶卷恒满 10 | A 建（照片约束胶卷/变焦）→ **A** | g2 §6-D6 |
| W-18 | 丽贝卡 C3 判据（`chainMin` 2→3） | `1308 mingzuo[2]` = **C3** | 2 链提前一链拿到满手感火热 | 改 → **A** | g2 §5.1、§6-D4 |
| W-19 | 千咲 C3「倍率增加效果提升120%」写法 | `1508 mingzuo C3` | 现整技能 `mult +120%` | 改 `resBoost 1.2`（只放大资源增量）→ **A** | g1 §8-D2 |
| W-20 | 赞妮【烈阳余烬】按目标分箱 | `1507 skill[2]` | 全局 | 加 `targetScoped` → **A** | g1 §8-D3 |
| W-21 | 绯雪 `r11` 的 1~2 点锻雪 | `1108 skill[2]`「归零后自动施放」 | 现 ≥3 才扣 | 改 `take:all` + 蓄力逐点 → **A** | g1 §8-D4 |
| W-22 | 莫宁 `block`（资源不足伤害归 0） | `1209 z11/z21` | 全库唯一真拦 | 拆 `block`（与 W-01 一致）→ **A** | g2 §6-D1 |
| W-23 | 布兰特【戏中人生】1560/2600 攻击基座 | `1206 skill[2]/[3]`「12点/%…上限1560」 | 0 落点（审计误记为喝彩） | 新增 `zone:"atkFlat"` → **A** | g3 §6-D9 |
| W-24 | 奥古斯塔 以众愿为冕/威慑 起手满 | `1306 skill[7]`「非战斗>4秒…补至上限」 | `crown` 0 起、威慑无声明 | A 起手满 → **A** | g3 §0.2-3、§6-D10 |
| W-25 | 安可 C6 窗锚点（`r11` vs 黑咩大暴走） | `1203 mingzuo[5]` | 现锚 `r11` ⇒ 羔羊最多 2 层 | A 改锚解放施放 → **A** | g3 §6-D11 |
| W-26 | 丹瑾 C4 双算（资源列 + 静态 `cond`） | `1602 mingzuo C4` | 同时填 ⇒ 暴击 +30% | A 删静态 `dj_c4_crit` → **A** | g6 §4.4-1、§6-3 |
| W-27 | 清宵 `qing_lock` 双算 | `1413` | 有基准卡 `comp/清宵~赞妮` 依赖 | B/C（先确认 `team:true` 是否含本人） | g6 §4.4-2、§6-4 |
| W-28 | 默认满值扩到 黯核/心剑意/福音 | `1211`/`1413`/`1506` | 三条 `init 0` | A 全扩 → **A** | g6 §6-5 |
| W-29 | 尤诺【灵性】消耗量 / 每点换算 | `1410 skill[2]`「可消耗【灵性】，提升该次技能的伤害倍率」 | 强化版定值已在库 | 参数未知，消耗量走轴级输入 → **不编** | g5 D-G5-3 |
| W-30 | 吟霖【审判之雷】每次打几个目标 | `1302 skill[2]`「对所有携带惩罚印记的目标…每秒最多1次」 | 多目标可 N 倍 | 按全目标合计 1 次/秒 → **A** | g5 D-G5-2 |
| W-31 | 坎特蕾拉治疗门（原 D4） | `1607 skill[2] skillInfo`「消耗【迷离】时治疗量 90+21.60%」 | 现无条件 | 加 `heal.if` → **A** | handover §5-D4 |

### 7.2 只挡施放（B 类：门槛/替换，不改单条伤害）— 8 条

| # | 决策点 | 原文证据 | 现状 / 影响 | 选项 → 建议 | 出处 |
|---|---|---|---|---|---|
| W-32 | 卜灵卦象 FIFO 顺序 | `1307 skill[0]`「达上限时…所有【卦象】将左移1格」 | 未建模顺序 | ① 纯数值计数 → **①**（`note` 登记顺序未建模） | handover §5-D7、g3 §6-D13 |
| W-33 | 桃祈【磐岩护壁】基础持续时间 | `1601 skill[2]` 只给「C3 → 30 秒」 | 只有 C3 utility 窗 | 建池+计数，基础时长**不编** | g4 G4-D8 |
| W-34 | 露帕【赛点沸腾】是否区分两种形态 | `1207 skill[2]` + `skillInfo` 12 秒 | 未建 | 按单一 12 秒窗 → **A** | g5 D-G5-4 |
| W-35 | 釉瑚【霜色】上限 | 只写「达到上限」，`skill[0]/[1]/skillprop` 均无数 | 门槛无法建 | **不猜**：给实机值或只登记 | g5 D-G5-1 |
| W-36 | 洛可可【珍奇箱】「视为施放声骸技能」 | `1606 skill[2]` | 只做 100 点伤害 | B 先做，A 单列小批（跨角色联动） | g4 G4-D6 |
| W-37 | 时间驱动生成（锋芒每秒 +6、流溢辉光、流光 ±20%） | `1303 skill[2]`「每秒恢复6点」等 | 未建 | A 复用 `seqTick` 事件驱动 → **A** | g4 G4-D4 |
| W-38 | 散华三造物是否改「派生行」 | `1102 skill[1]/[3]/[4]` + `z11` 引爆 | 现状玩家手排 3 行 | 先只做存在性诊断 → **②** | g3 §6-D12 |
| W-39 | 穗穗「水云息满 → 醒春潮」是否当门 | `1110 skill[2]` | 现按玩家选技能 | 只做诊断（随 W-01=A）→ **①** | Q9 |

### 7.3 形态 / 窗口（C 类）— 7 条

| # | 决策点 | 原文证据 | 现状 / 影响 | 选项 → 建议 | 出处 |
|---|---|---|---|---|---|
| W-40 | 卡卡罗 `变01` castTypes=变奏；C5 `onlySkills` 落点 | `1301 skill[3]`；C5「变奏技能全境通缉及…必要的手段」 | 建窗后「谁开窗」取决于它 | **先单列小批核 code↔技能↔castTypes** | handover §5-D6、g3 §6-D6 |
| W-41 | 狮魂「持续消耗」怎么落 | `1104 skill[2]`「持续消耗【狮魂】…维持5秒（奋迅10秒）」 | 现固定 5/10 秒窗、不读资源 | ② 窗长=`min(cap, res/速率)`（20/s、10/s 推导）→ **②** | handover §5-D3 |
| W-42 | 安可【失序/黑咩失序】窗时长 | `1203 skill[2]` 只写「状态结束后施放失控之炎」 | 无时长 | **不编时长**：一次重击→一次失控之炎 | g3 §0.2-5 |
| W-43 | 千咲「电锯热力 / 命弦·本流」是否建模 | `1508 skill[2]` | 纯形态门、无乘区 | 建计数不建门 → **建议建** | Q10、g1 §8-D5 |
| W-44 | 无上限但有原文值（淋漓醉墨 600 / 竹照 400） | `1411 skill[2]` | `max` 缺省 ⇒ 不能满值 | 先补 `max` 再满值 → **A** | 本报告 §4.1 |
| W-45 | 景燃「万鬼同行已召唤次数」方向反 | `1212 skill[2]`「至多召唤8只」 | 已消耗计数器满值=少 8 次 | 保持 0（不套满值）→ **①** | Q4 |
| W-46 | 赞妮「本次重斩消耗焰光」是展示字段还是资源 | `1507` `resCol` | 展示（现状） | 保持展示 → **①** | Q5 |

### 7.4 文案 / 元数据（不改数字）— 4 条

| # | 决策点 | 内容 | 处置 | 出处 |
|---|---|---|---|---|
| W-47 | 景燃元数据笔误 4 处 | `appfengId` 1312→**1212**；`DATA_AXIS_RES_COL.why`「1306」→1212；`hint`「C2 门槛」→**0 链基础**；`res.gh` 注释与 `init:50` 矛盾 | 一并改口（批 C 文案批） | g4 §4.2 |
| W-48 | 审计 `all-character-resource-mechanics-audit.md` 更正 **67 处** | 见 §8.8 去重表 | 数据/文档同步；**本轮未改审计文件** | §8.8 |
| W-49 | 清宵【天心空明】「写而不读」 | 审计记「写而不读」= **正确**（`res.tianxin` 全库无读点） | 登记为「合规不建模」，不改 | g6 §0 |
| W-50 | 双入口 14 处 | 见 §8.9 | 逐条按 §8.9 处置列 | §8.9 |

### 7.6 pilot（dmg-res-p0-3）追加 8 条 · D-1~D-8（标 A/B/C）

> 分类沿用 §7.1~7.4：**A = 改数字**、**B = 只挡施放/事件源**、**C = 形态/语义/展示**。编号接 W-50 之后为 W-51~W-58。
> 来源：`ww-parallel\lane-dmg-res-p0-3\_work\dmg-res-p0-3.md` §8（pilot 结论：不猜、不改数字）。

| # | pilot | 决策点 | 原文 / 现状 | 影响 | 选项 → 建议 | 类 |
|---|---|---|---|---|---|---|
| W-51 | D-1 | 卡卡罗 C3「杀戮武装期间 导电 +25%」仍读**轴行条件术语** `kk_c3_elem`，不读新窗 `kkSAUntil` | 静态条目 `cond` 走手工勾选 | 改读者会动数字（旧卡不勾 ⇒ 少 25% 或多算） | ① 改读窗（自动判窗，旧卡需重锁）② 保留手填 → **先保留，随 W-01 批次统一** | **A** |
| W-52 | D-2 | 卡卡罗 `变01` `castTypes`=变奏 / `type`=共鸣解放；C5 `onlySkills` 含 变01/变02 | 窗按 **code** 开，不读 `castTypes` ⇒ 当前不受影响 | C5 落点、窗由谁开 | 单开一条核（同 W-40）→ **先核后接** | **C** |
| W-53 | D-3 | 残忍/杀意生成粒度：`e1–e3`、`a11–a15` 是「每命中 +1」还是「每次施放 +1」 | 现按每个命中事件 +1 | 5 段普攻会 +5；按施放则 +1 | 原文「命中目标时」→ **按命中**，请拍 | **A** |
| W-54 | D-4 | 卦象/符文**牌型与顺序**，及「两枚同型/异型 → 爆破/链刃/日灵」效果差 | 牌型未建，只计枚数 | 编号伤害差（e11/e21/e31 由玩家选） | 需 `QueueDef`（K1）→ **等模型** | **C** |
| W-55 | D-5 | 卜灵 艮为山/震为雷/鬼门占卦三条**技能库无伤害条目** ⇒ 消耗无事件源 | 只能靠前置手填少阴或 `blGx` | 卦象消耗无法自动记账 | ① 补技能条目 ② 新增「治疗型技能」事件源 → **② 更通用** | **B** |
| W-56 | D-6 | 坎特蕾拉水中每 5 秒 +1：`ktlWater5` 是**回数一次性补记**；且该规则**无 `when`** ⇒ 她自己每一行都标「生成未知」 | 近似已落地（默认 0） | 徽章噪声（仅她的行） | ① 收窄成固定技能名单 ② 等环境态事件源（K3）→ **②** | **C** |
| W-57 | D-7 | 句点被 `q21` 清空后，已累积的 4 枚符文是否**塌缩**到 2 | 不塌缩（`max` 只在下次写入夹取） | 只影响展示（符文无乘区读者） | 原文只写「累积」上限 → **不塌缩**，请拍 | **C** |
| W-58 | D-8 | 句点 100「可施放 q21」与「100 点时【专注】不生效」 | 未建（前者按 W-01 不建门；后者【专注/回声】整块未建模） | 需【专注/回声】模型 | 与 1412 专注/回声同批 → **B** | **B** |

> pilot 另登记两条「已知不碰」：坎特蕾拉 6 条 `heal` 是 v486 J-4 遗留（B0-b 已登记）、迷梦（850055）层数与「感知汲取视为声骸技能」不在本批。

### 7.5 执行纪律

- 以上任一条未拍板前，迁移脚本遇到即 **fail-closed**（保持旧行为 + 打 `pendingDecision` 标记），**不得「先按推荐值落库再问」**。
- 已拍板项按「改数字 / 只挡施放 / 形态 / 文案」分批：改数字类必须逐条重锁受影响卡；只挡施放类默认 0 漂移；形态类必须造成对边界；文案类不跑数字闸。
- **W-01 是总开关**：它决定 W-06/W-07/W-08/W-09/W-22/W-31/W-38/W-39 的落地形态；建议 Wu 先拍 W-01。

## 8. 分组报告挂接位与最终合成

### 8.1 挂接位（六组已全部到齐 · 2026-12-11 03:19）

| 组 | 报告路径 | 状态 | 合入字段 |
|---|---|---|---|
| 第 1 组 | `_work\resource-master-group1-2026-12-11.md`（67 KB） | **已收** | 53 条（10 角色）、9 处审计勘误、D1~D6 |
| 第 2 组 | `_work\resource-master-group2-2026-12-11.md`（80 KB） | **已收** | 51 条（10 角色）、12 处审计差异、D1~D6 |
| 第 3 组 | `_work\resource-master-group3-2026-12-11.md`（92 KB）＋ `resource-p0-batch2-handover-2026-12-11.md` | **已收** | 36 条（10 角色，37 行含 1 非资源）、15 处审计更正、D2/D3/D6/D9~D13 |
| 第 4 组 | `_work\resource-master-group4-2026-12-11.md`（115 KB） | **已收** | 59 条（10 角色）、18 处误读 + 6 处文档笔误、G4-D1~D8 |
| 第 5 组 | `_work\resource-master-group5-2026-12-11.md`（86 KB） | **已收** | 51 条（10 角色）、5 处误读、D-G5-1~4 |
| 第 6 组 | `_work\resource-master-group6-2026-12-11.md`（61 KB） | **已收** | 48 条（11 角色）、10 处（9 误读 + 1 确认）、11 条待裁 |

> 合计 298 条（去重 291）、审计误读 67 处（原报 69）、待裁 50 条（合并去重）。

### 8.2 合成后的「全 60 角色资源机制总表」列契约（分组报告必须按此对齐）

| 列 | 取值 | 来源 |
|---|---|---|
| 角色 | 60 张卡名 | `_scripts\baseline\cards` |
| 资源名 | `label` | `res.label` / 原文【】 |
| 类型 | `energy/stack/count/counter/flag/form` | 本报告 §4.1 决策树 |
| 上限 | 数值（原文逐字）/— | appfeng |
| 初始默认 | `full/zero/const/expr/keep` | `init.mode` |
| 链与模态门 | `chainMin/onlyMode/—` | `unlock` |
| 生成来源及确定性 | 来源清单 + `known/unknown/param/N-A` | `SourceDef` |
| 消耗方 | `fixed/all/upTo/clear/—` | `ConsumerDef` |
| 阈值被动 | `≥N`/— | `PassiveDef` |
| 线性被动 | `per`/— | `PassiveDef` |
| 获得动作触发 | 有/无（**正常规则**） | `Trigger.on='resourceGain/spend'` |
| 目标作用域 | `self/team/target` | `scope` |
| 当前实现状态 | 完整/部分/缺失/形态/全局系统 | 审计口径 |
| UI 入口 | 轴行字段/轴级/资源列/条件/— | `ui` |
| 缺口 | 文字 + 分类（P0/P1/P2） | 分组报告 |
| 证据 | appfeng 文件 + 下标 | 分组报告 |

### 8.3 已收分组摘要（第 3 组 · 四角色 7 条资源 + 3 形态窗）

> 来源 `_work\resource-p0-batch2-handover-2026-12-11.md` §3.5（**原文已逐条核对；生产件 0 改动**）。本报告只引用，不重复扫描。

| # | 角色 | 资源/形态 | 原文上限 | 审计写法 | 现状 | 缺口 | 建议键/字段 | 读者类型 |
|---|---|---|---|---|---|---|---|---|
| 1 | 凌阳 | 狮魂 | **100 点** | 10 点 ✗ | 无 | 完全缺失 | `狮魂(100,init100,gen unknown)` + `lyShihunGain` | A 数值（行狮窗时长） |
| 2 | 卜灵 | 卦象（艮/震） | **4 枚** | 1 次 ✗ | 无 | 完全缺失 | `卦象(4,init4)` + `blGx` | B 门槛（−2/次、少阳少阴前提） |
| 3 | 卜灵 | 阴阳相生 | 状态（非点数） | 25 点 ✗ | 两 flag | 形态 | 表达式派生 | C 形态 |
| 4 | 卡卡罗 | 残忍 | **3 点** | 3 点 ✓ | 无 | 完全缺失 | `残忍(3,init3)` + `kkCr` | B 门槛（−3 + 杀戮武装门） |
| 5 | 卡卡罗 | 杀意 | **5 点** | 1 点 ✗ | 无 | 完全缺失 | `杀意(5,init5)` + `kkSy` | B 门槛（−5 + 杀戮武装门） |
| 6 | 卡卡罗 | 杀戮武装（形态窗） | 11 秒 | 未列 | 无 | 完全缺失 | `kkSAUntil`（时刻） | C 形态（生成门） |
| 7 | 坎特蕾拉 | 迷离 | **5 点** | 1 点 ✗ | 无 | 完全缺失 | `迷离(5,init5)` + `ktlMl` | A 治疗门 + C 窗 |
| 8 | 坎特蕾拉 | 颤栗 | **3 点** | 1 点 ✗ | 无 | 完全缺失 | `颤栗(3,init3)` + `ktlZl` | B 门槛（take all） |
| 9 | 坎特蕾拉 | 蜃境（形态窗） | 8 秒 / 耗尽 | 未列 | 无 | 完全缺失 | `ktrlShel`（时刻） | C 形态 |
| 10 | 卜灵 | 雷法三段 `stage` / 五雷荡煞阵 | — / 24 秒 | P1 ×3 / 部分 | **已实现** | 无 | — | D 段位 / C 窗 |
| 11 | 凌阳 | 行狮 / 狮子奋迅 / 普攻 3 秒窗 | 5/10、14、3 秒 | — | **已实现** | 改「时长读狮魂」 | — | C 窗 |

> 该组的 6 处审计数字更正（狮魂 100、卦象 4、阴阳相生=状态、杀意 5、迷离 5、颤栗 3）已并入 §7 D1；D2/D3/D6 已并入 §7。

### 8.4 合成规则（冲突处理）

1. **原文不一致**：以 `_scripts\_appfeng-cache` 为准；分组报告与审计冲突时，合成稿采用原文并**单列「审计更正」行**（如第3组 6 处）。
2. **同一资源多组重复**：按「角色 + 资源键」去重；重复条目合并生成/消耗来源，若上限不同以原文逐字为准并标 `CONFLICT`。
3. **状态冲突**（一组说已实现、另一组说缺失）：以磁盘现况（`DATA_STATES`/`rules`）为准，另一方标「口径差」。
4. **未收到组**：合成稿对应角色标 `PENDING`，不填猜测值；**不因缺组而阻塞其他组**。

### 8.5 合成状态

- **六组全部已收并合表**（2026-12-11 03:19）：§0.1b 汇总、§7 待裁 50 条、§8.6 60 角色总表、§8.7 统计、§8.8 审计误读、§8.9 双入口、§8.10 0 链残留。
- 本报告**未回改**六组原文；冲突按 §8.4 规则处理（原文优先、同资源去重、状态以磁盘为准）。
- 后续增量只改三处：§8.6 增行、§8.7 数字、§7 拍板结果；**模型/迁移/不变量章节不回改**。

---

### 8.6 全库 60 角色合成总表（15 列 schema 的角色聚合版）

> 口径：**条目** = 资源/形态/造物/状态位（含计算缓冲）；**完整/部分/缺失** = 各组自报（g4/g5/g6 只在组级给合计，角色级不拆，避免编造）；**未知/参数** = 该角色应标 `gen:"unknown"` / `param` 的条数；**主要资源** 括注 `kind`。逐条 15 列明细见各组报告（末列「组报节」）。

| # | 角色 | 组 | 条目 | 完整 | 部分 | 缺失 | 未知/参数 | 主要资源（kind） | 关键缺口 / 待裁 | 组报节 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 漂泊者-导电 | g1 | 4 | 4 | 0 | 0 | 2 | 电涌·霆怒（energy） | 临界共鸣/千声翻涌单次量 | g1 §4.1 |
| 2 | 漂泊者-气动 | g1 | 2 | 2 | 0 | 0 | 0 | 弦风息（energy） | — | g1 §4.2 |
| 3 | 漂泊者-衍射 | g1 | 2 | 2 | 0 | 0 | 1 | 尘微之声（energy） | 单次量未知 | g1 §4.3 |
| 4 | 漂泊者-湮灭 | g1 | 2 | 2 | 0 | 0 | 1 | 暗流（energy） | 单次量未知 | g1 §4.4 |
| 5 | 今汐 | g1 | 3 | 3 | 0 | 0 | 0 | 韶光（energy·池） | 双入口（§8.9） | g1 §4.5 |
| 6 | 千咲 | g1 | 7 | 5 | 0 | 2 | 2 | 锯环残响·命弦·本流（energy·池） | 电锯热力/命弦·本流（W-19/W-43） | g1 §4.6 |
| 7 | 赞妮 | g1 | 5 | 4 | 0 | 1 | 1 | 焰光·烈阳余烬·冗余动能（energy/stack） | 冗余动能（W-20/W-46） | g1 §4.7 |
| 8 | 秧秧·玄翎 | g1 | 8 | 5 | 0 | 3 | 0 | 流响·风息相依·止如槁木（energy/stack） | 苍翎/绝息/流岚（W-09） | g1 §4.8、g6 §2.7 |
| 9 | 穗穗 | g1 | 10 | 10 | 0 | 0 | 2 | 水云息·芳菲信（energy·池） | 全部消耗/档位（W-39） | g1 §4.9 |
| 10 | 绯雪 | g1 | 10 | 8 | 0 | 2 | 1 | 雪锈·心念·寒意·锻雪（energy·池） | 沉息/居合架势（W-21） | g1 §4.10 |
| 11 | 丽贝卡 | g2 | 6 | 4 | 1 | 1 | 1 | 手感火热·狂热（energy） | 狂热单次量；C3 链门（W-18） | g2 §3.1 |
| 12 | 珂莱塔 | g2 | 2 | 0 | 2 | 0 | 0 | 灵萃·可塑晶质（energy） | 灵萃 `z11/z21`（W-16） | g2 §3.2 |
| 13 | 卡提希娅 | g2 | 6 | 3 | 2 | 1 | 1 | 决意·集意层（energy/stack） | 剑之影/显化 | g2 §3.3 |
| 14 | 嘉贝莉娜 | g2 | 4 | 2 | 1 | 1 | 1 | 余火·净炼火（energy） | 罪火；净炼火消耗量 | g2 §3.4 |
| 15 | 相里要 | g2 | 5 | 4 | 0 | 1 | 1 | 睿知·演算效能·超算·幻方（energy） | 演算效能单次量 | g2 §3.5 |
| 16 | 洛瑟菈 | g2 | 8 | 5 | 0 | 3 | 0 | 胶卷·变焦（energy） | 印象/照片（W-17） | g2 §3.6 |
| 17 | 弗洛洛 | g2 | 7 | 3 | 2 | 2 | 1 | 余响·溢出（energy） | C2 +14 层未建 | g2 §3.7 |
| 18 | 长离 | g2 | 3 | 2 | 1 | 0 | 0 | 离火·赫羽三相（energy） | 赫羽无手填 | g2 §3.8 |
| 19 | 陆·赫斯 | g2 | 4 | 1 | 2 | 3 | 0 | 终局之释义·日髓能流（energy） | 双入口 + 136%（W-14/W-15） | g2 §3.9 |
| 20 | 莫宁 | g2 | 10 | 8 | 1 | 1 | 1 | 静·相·干涉标记（energy） | `block`（W-22） | g2 §3.10 |
| 21 | 凌阳 | g3 | 3 | 2 | 0 | 1 | 1 | 狮魂（energy） | 狮魂池 + 窗时长（W-41） | g3 §3.1 |
| 22 | 卜灵 | g3 | 4 | 2 | 1 | 1 | 1 | 卦象·阴阳相生·雷法·五雷（count/flag/stage） | 卦象顺序（W-32） | g3 §3.2 |
| 23 | 卡卡罗 | g3 | 3 | 0 | 0 | 3 | 2 | 残忍·杀意·杀戮武装（count/form） | castTypes（W-40） | g3 §3.3 |
| 24 | 坎特蕾拉 | g3 | 4 | 1 | 0 | 3 | 2 | 迷离·颤栗·蜃境·弥漫（count/form） | 治疗门（W-31） | g3 §3.4 |
| 25 | 奥古斯塔 | g3 | 4 | 1 | 0 | 3 | 1 | 战势·权炳·威慑·以众愿（energy/count/stack） | 起手满（W-24） | g3 §3.5 |
| 26 | 守岸人 | g3 | 3 | 1 | 0 | 2 | 0 | 实论数据·坍缩核·星域（count/form） | 造物/区域 | g3 §3.6 |
| 27 | 安可 | g3 | 3 | 1 | 0 | 2 | 1 | 失序值·失序窗·迷失羔羊（energy/form/stack） | 窗锚点/无时长（W-25/W-42） | g3 §3.7 |
| 28 | 布兰特 | g3 | 3 | 0 | 0 | 3 | 1 | 喝彩·燃焰·幕间掌声（energy/form/flag） | 戏中人生（W-23） | g3 §3.8 |
| 29 | 折枝 | g3 | 4 | 1 | 0 | 3 | 1 | 灵韵·极意·鹤影·墨鹤（energy/stack/count） | 鹤影存在性 | g3 §3.9 |
| 30 | 散华 | g3 | 5 | 0 | 0 | 5 | 0 | 冰棱·冰棘·冰川·透视·冰痕（count/stack） | 派生行（W-38） | g3 §3.10 |
| 31 | 景燃 | g4 | 9 | 6 | 0 | 3 | 1 | 鬼护·祸兮福兮·敛神·命火·荧惑·万鬼·炁（energy/flag/form） | 炁 300；元数据（W-47） | g4 §2.1 |
| 32 | 桃祈 | g4 | 4 | 3 | 1 | 0 | 1 | 御反之隙·护心·磐岩护壁（form/count） | 磐岩护壁时长（W-33） | g4 §2.2 |
| 33 | 洛可可 | g4 | 3 | 2 | 0 | 1 | 1 | 湮灭层·沉浸式·想象力（stack/energy） | 想象力 300 | g4 §2.3 |
| 34 | 渊武 | g4 | 4 | 2 | 2 | 0 | 0 | 雷之楔·雷厉风行·锋芒·雷池（form/energy） | 锋芒每秒 +6（W-37） | g4 §2.4 |
| 35 | 灯灯 | g4 | 4 | 4 | 0 | 0 | 1 | 红灯/黄灯聚光·光能×2（form/energy） | 强光段数（W-05） | g4 §2.5 |
| 36 | 爱弥斯 | g4 | 13 | 6 | 3 | 4 | 2 | 同步率·共鸣率·流溢辉光·星与星（energy/form） | 于万籁 200%（W-03） | g4 §2.6 |
| 37 | 琳奈 | g4 | 5 | 3 | 0 | 2 | 1 | 溢彩·流光·本色（energy/count） | 流光档位（W-04） | g4 §2.7 |
| 38 | 秋水 | g4 | 6 | 4 | 1 | 1 | 1 | 雾滴·雾气·雾化子弹（count/form） | 雾滴 6 点 | g4 §2.8 |
| 39 | 莫特斐 | g4 | 4 | 3 | 0 | 1 | 1 | 浮翼狂想·加强音·怒气值（form/stack/energy） | 加强音 50 层（W-37） | g4 §2.9 |
| 40 | 西格莉卡 | g4 | 7 | 4 | 0 | 3 | 1 | 日灵能量·天赋·语义祝福·符文·句点（energy/count） | 符文 4/句点 100 | g4 §2.10 |
| 41 | 露帕 | g5 | —\* | 22\* | 9\* | 20\* | 1 | 狼焰·狼魂·追猎·赛点沸腾（energy/stack/form） | 赛点两形态（W-34） | g5 §3.1 |
| 42 | 露西 | g5 | — | 同上 | — | — | 2 | SQL·传输协议·根权限（energy） | 算法压缩 65%（未建模） | g5 §3.2 |
| 43 | 心 | g5 | — | 同上 | — | — | 1 | 应世心·照世心·霆心域·敕令（energy） | 霆心域无 `chainMin`（§8.10） | g5 §3.3 |
| 44 | 锁暝 | g5 | — | 同上 | — | — | 1 | 妄执·念相·协契·禁锁（energy/stage/form） | `变1` 清空未单列 | g5 §3.4 |
| 45 | 吟霖 | g5 | — | 同上 | — | — | 1 | 审判值·缚罪·惩罚印记（energy/flag） | 审判之雷目标数（W-30） | g5 §3.5 |
| 46 | 仇远 | g5 | — | 同上 | — | — | 1 | 挑灯问剑·金药玉馔·醉墨·竹照（energy） | 无 max 有原文值（W-44） | g5 §3.6 |
| 47 | 维里奈 | g5 | — | 同上 | — | — | 0 | 光合能量（energy） | 上限 4 层（审计误读） | g5 §3.7 |
| 48 | 釉瑚 | g5 | — | 同上 | — | — | 1 | 吉兆·霁青·霜色（count/stack） | 霜色上限未知（W-35） | g5 §3.8 |
| 49 | 鉴心 | g5 | — | 同上 | — | — | 2 | 气·混元气旋·周天段位（energy/stage） | 气=flag（审计误读） | g5 §3.9 |
| 50 | 尤诺 | g5 | — | 同上 | — | — | 2 | 灵性·祝颂·月相流转·满月领域（energy/stack/form） | 灵性每点（W-29）；25 vs 30 秒 | g5 §3.10 |
| 51 | 达妮娅 | g6 | —\* | 16\* | 17\* | 15\* | 2 | 黯核·虚质粒子·共形能量（energy） | 5 枚/`r31` 清空（W-10/W-13） | g6 §2.1 |
| 52 | 清宵 | g6 | — | 同上 | — | — | 2 | 琴心·剑韵·心剑意·天心·凝识（energy/stack） | 凝识 25（W-11）；双算（W-27） | g6 §2.2 |
| 53 | 忌炎 | g6 | — | 同上 | — | — | 2 | 破阵值·破阵状态（energy/form） | 建池（W-08） | g6 §2.3 |
| 54 | 椿 | g6 | — | 同上 | — | — | 1 | 红椿·蕊·含苞·蕾（energy/form/stack） | 含苞窗（W-06） | g6 §2.4 |
| 55 | 白芷 | g6 | — | 同上 | — | — | 1 | 念意（energy） | 治疗（W-07） | g6 §2.5 |
| 56 | 秧秧 | g6 | — | 同上 | — | — | 0 | （无资源；风蚀/同奏系统） | — | g6 §2.6 |
| 57 | 炽霞 | g6 | — | 同上 | — | — | 2 | 热压弹·加麻加辣（count/stack） | 弹量 70 | g6 §2.8 |
| 58 | 丹瑾 | g6 | — | 同上 | — | — | 1 | 彤华·朱蚀之刻（energy/gate） | C4 双算（W-26） | g6 §2.9 |
| 59 | 夏空 | g6 | — | 同上 | — | — | 1 | 音律·音律独奏（count/flag） | 3 格（审计误读） | g6 §2.10 |
| 60 | 菲比 | g6 | — | 同上 | — | — | 1 | 祈愿·福音·赦罪·告解（energy/flag） | 120/60（W-12） | g6 §2.11 |

> **注**：秧秧·玄翎（#8）已按 g1 口径入表，g6 §2.7 作为复核来源；g6 的 48 条已扣除该角色 7 条重复。

### 8.7 全库统计（准确数 / 区间数 / 口径差，分三档标明）

| 指标 | 数值 | 口径 |
|---|---|---|
| 总条目 | **291**（去重后；去重前 298） | 六组自报合计；秧秧·玄翎 7 条重复已扣 |
| 完整 / 部分 / 缺失 | **136 / 46 / 109** | 六组自报（140/46/112 扣重复 4/0/3） |
| 缺失占比 | **37.5%**（109/291） | — |
| 磁盘 `res` 键 | **229**（40 角色） | 探针实测（§1） |
| 磁盘真实数值资源 | **195**（有 `max`，含 3 池、3 `targetScoped`） | 探针：`num` 195 / `flag` 34 / 无 `max` 40 |
| 已知 / 未知 / 参数未知 / N/A | **已知 ≈ 247 / 未知 41 / 参数 3 / N/A 按条目** | 未知 = 已声明 10 + 组报新发现 31 |
| A / B / C / D（主读者，可跨类） | **A ≈ 30 ｜ B ≈ 50 ｜ C ≈ 55 ｜ D 2** | 按组表加总（g2 13/11/9/0、g4 12/21/21/0、g3 5+6、g5/g6 未给全量）→ **区间数，不作硬指标** |
| 0 链门残留 | **1 条真残留 + 1 条错链** | 心·霆心域（无 `chainMin`）；丽贝卡 C3 写成 C2 |
| 双入口 | **13 处** | §8.9 |
| 审计误读（去重） | **67 处** | §8.8 |
| 未建模但「原文有数」 | **109 条中约 60 条**（其余为形态/造物/无读者） | 各组缺口分级（P0 约 25 / P1 约 60 / P2 约 24） |

> **三档诚实标注**：① 准确数 = 291/136/46/109/229/195/41/3/67/13；② 区间数 = A/B/C/D 与「原文有数未建模」；③ 口径差 = g2 的 25 条簿记、g1 的 1 条计算缓冲、g3 的 1 条非资源（布兰特·戏中人生）—— 它们都算「条目」但不算「资源」。

### 8.8 审计误读去重（67 处）

| 组 | 自报 | 去重后 | 代表条目（原文逐字 → 审计写法） | 处置 |
|---|---|---|---|---|
| g1 | 9 | 9 | 千咲命弦 100（审计 50）｜赞妮冗余动能 100（10）｜焰光 100/150（1 层）｜烈阳余烬 60（1 层）｜绯雪心念 300（1 次）｜寒意 300（100）｜武霜 3（1）｜居合架势=形态（100 点）｜流响 100（—） | 其中电涌 60→120、尘微 50→100 数据已修（`wanderer` 批），审计文档未改 |
| g2 | 12 | 12 | 丽贝卡手感火热「缺失」→已完整｜珂莱塔可塑晶质「缺失」→完整｜长离离火「部分」→完整｜相里要/莫宁/陆·赫斯「零缺口」→另有 6 条未列｜洛瑟菈胶卷/变焦整条未列｜弗洛洛指挥状态未列｜卡提希娅决意两端未提 | 补行/改状态 |
| g3 | 15 | 15 | 狮魂 100（10）｜卦象 4 枚（1 次）｜阴阳相生=状态（25 点）｜杀意 5（1）｜迷离 5（1）｜颤栗 3（1）＋10 条本组新增（战势/权炳/实论/失序值/迷失羔羊/喝彩/灵韵/极意/透视/坍缩核） | 全部按原文 |
| g4 | 18 | **17** | 炁 300（50）｜刚柔化势 3（1）｜想象力 300（100）｜珍奇箱=造物｜光能 100×2（4 次）｜同步率 200（100）｜流溢辉光 600（200）｜溢彩/流光 120（15）｜本色 3（1）｜雾滴 6（1）｜雾气=窗（1 个）｜符文 4（30）｜答问=类型（50 点）｜日灵能量 60（30）｜命火归属（前批已改正，仅复核）｜即刻响应=状态｜怒气值可消耗｜磐岩护壁部分 | 扣 1 条「复核」 |
| g5 | 5 | 5 | 狼焰/狼魂 50/50 → **100 / 2**｜光合能量 1 层 → **4 层**｜审判值「1 次」→ **上限 100**｜鉴心「气」→ `qx/qxUsed` 是 flag | 全部按原文 |
| g6 | 10 | **9** | 红椿·蕊 100（10）｜念意 4（1）｜破阵值 60（30）｜音律 3 格（1 次）｜彤华 120（60）｜苍翎 2（空白）｜热压弹 70（30 层）｜破阵值归属（误判有声明）｜热压弹归属（同）｜天心空明「写而不读」= **确认正确** | 扣 1 条「确认非误读」 |
| **合计** | **69** | **67** | — | — |

### 8.9 双入口（13 处，按资源去重）

| # | 资源/机制 | 入口 A | 入口 B | 冲突后果 | 处置 |
|---|---|---|---|---|---|
| 1 | 今汐·韶光 | 轴行字段 `sg` | 技能资源列（`e42`） | 两处都填 → 双份 | 统一「res 唯一真值 + 本行覆盖」 |
| 2 | 千咲·锯环残响 | 轴行 `jh` | 技能资源列 `r21` | 同上 | 同上 |
| 3 | 绯雪·锻雪 | 轴行 `dg` | 技能资源列 `r11` | 同上 | 同上 |
| 4 | 赞妮·焰光 | 真资源 `yan` | 资源列 `layers` | 互斥已实现，但语义两套 | 资源列降为「本行消耗覆盖」 |
| 5 | 达妮娅·黯核 | 真资源 `cores` | 资源列 `layers` | 手填可越上限（0~2 链） | 加 `clamp` |
| 6 | 心·霆心域 | 真资源 `txy` | 资源列 `layers` | 无链/模态门 → 0 链可手填 | 加 `chainMin:1` |
| 7 | 陆·赫斯·日髓能流 | 真资源 `energy` | 资源列 `gate` | 只按一侧跑会低估/无退出 | 真资源唯一真值（W-15） |
| 8 | 秧秧·玄翎·流响 | 真资源 `lx` | 资源列 `gate` | OR 兼容（现 0 漂移） | 真资源唯一真值 |
| 9 | 丹瑾·彤华 | 真资源/条件术语 | 资源列 `gate` | 双填 → C4 +30% | 去双算（W-26） |
| 10 | 爱弥斯·即刻响应 | 资源列 `gate` | `DATA_MODS` `resLayers` | 双填 → 双份 | 统一到一个判据 |
| 11 | 景燃·命火 | 真资源 `命火`（`mh`） | 资源列 `gate` | 双填风险 | 统一 |
| 12 | 丹瑾 C4 | `DATA_MODS`（资源列） | 静态 `dj_c4_crit`（`cond`） | **+30% 暴击** | 删静态（W-26） |
| 13 | 清宵 心识锁定 | `rules[5]` 逐层 `deep` | 静态 `qing_lock`（`a01` 团队 65%） | 自己吃两份 | 先确认 `team:true` 是否含本人（W-27） |

### 8.10 0 链门残留（1 条 + 1 条错链）

| 项 | 审计原判 | 现况（六组核实） | 结论 |
|---|---|---|---|
| 景燃·命火 | P0 真·0 链误算 | `critical-resource-fix` 已建真资源 + `chainMin:2`（两截） | **已修** |
| 达妮娅·黯核 | P1 手填越上限 | `_set` 按 `max` 夹（0 链填 5 与填 3 逐位相同），判据已显式化 | **已修**（但 0~2 链口径见 W-10） |
| 心·霆心域 | P1 无 `chainMin` | g5 §0 复核：只声明 `onlyMode:"电磁"`，手填仍可越 C1 | **仍残留（唯一）** |
| 露帕·荣光 C3 | 待核 | 已核实为静态条目 `lupa_c3_res`（chain 3 / dur 35 / −15% 抗） | **已核，非缺口** |
| 丽贝卡 手感火热 | — | 原文 C3，数据 `chainMin:2` | **错链（1 条）** |

## 9. 附录

### 9.A 探针与读数出处（只读，可在 `.jxai\tmp\res-model` 复跑）

| 文件 | 内容 |
|---|---|
| `.jxai\tmp\res-model\probe-state.mjs` | `DATA_STATES` 字段/形状/规则/事件/phase/axis 表统计 |
| `.jxai\tmp\res-model\probe2.mjs` | `res` 键清单、`gen` 分布、无 `max` 清单、`initFromAxis` 对账、资源列 kind、规则 op 计数、7 个无 state 角色 |
| `.jxai\tmp\res-model\state.json` / `state2.txt` | 上述探针原始输出 |
| `_work\all-character-resource-mechanics-audit.md` | 266 条资源 × 8 列总表、§0.5 链门清单、§4 满值清单、§7 P0/P1/P2 |
| `_work\resource-p0-batch2-handover-2026-12-11.md` | 第3组：四角色 7 条资源 + 3 形态窗 + 六件套/四类读者 + D2~D8 |
| `_work\resource-anomaly-consumption-2026-12-11.md` | Wu 四类口径落地、混合来源、边界 11 条、数据结构 |

| 六组报告 | `_work\resource-master-group{1..6}-2026-12-11.md`（合计 501 KB，298 条逐条梳理） |
| 第3组交接 | `_work\resource-p0-batch2-handover-2026-12-11.md`（四角色 7 条资源 + 3 形态窗 + 六件套） |
| 本报告合成探针 | `.jxai\tmp\res-model\probe3.mjs`（229 条 kind/生成/消耗/入口画像） |
| `_scripts\baseline\cards` | 60 张基准卡（角色全集权威） |
| `_scripts\migrate-fingerprint.mjs` | `AXES` 手写轴 + `OFFICIAL` 28 人 + `DECL_ONLY` 23 人（可见性口径） |

| pilot 报告 | `C:\002START\ww-parallel\lane-dmg-res-p0-3\_work\dmg-res-p0-3.md`（四人接真 · 独立克隆 · 主库未集成） |
### 9.B 现有引擎原语（迁移时不得破坏）

| 原语 | 作用 | 迁移后 |
|---|---|---|
| `_resLocked(def, st)` | 唯一声明级门（`chainMin`/`onlyMode`），卡 `_set`/`initTeam`/`seedAxis` | 保留，`unlock` 映射到它 |
| `_set(mech, cn, rid, val, t)` | 写资源（夹 max、走门） | 保留，`Consumer/Source` 都经它 |
| `_stkInit` / `_stkSeed` | 层数初值/按 `dur` 起算窗口 | 保留（`kind='stack'` 的 `init`） |
| `Mech.stateSet(mech, cn, rid, val, t)` | 外部写（行覆盖/异常处置） | 保留 |
| `Mech.seedAxis` | 轴行起始值（`initFromAxis`） | 保留 |
| `Mech.initTeam` | 建场（含门） | 保留 |
| `_fn` 表达式环境 | `min/max/res/chain/mode/axisVal/field` | 保留；`amount.mode='expr'` 复用 |
| `_raCapOf/_raThresholdOf` | 正则抽 cap/阈值 | 迁移期对拍基准；新模型用字段 |

### 9.C 术语表

| 术语 | 含义 |
|---|---|
| 生成 / 消耗 | `gain`/`take/clear` 的资源写读 |
| 阈值被动 | 资源达 N 触发 Buff/倍率 |
| 线性被动 | 每点/每层进乘区（含窗口时长 ∝ 资源） |
| 获得动作触发 | 「获得/消耗资源时」再触发（**正常规则**） |
| 未知生成 | 有机制、单次量原文未给 |
| 参数未知 | 公式已知、外参缺失 |
| 分支歧义 | 同 code 多分支，消耗量/阈值不确定 |
| `full` | 默认满值（有上限 + 已解锁） |
| 显式 0 | 轴行字段填 0 / 行覆盖写 0 |
| 0 漂移 | 旧轴数字逐位不变 |

---

*本报告只读产出：未修改 `data/`、`ui-v2/src`、`鸣潮伤害模拟器.html`、`_scripts`、基准卡与测试；未构建、未提交、未跑全量。*