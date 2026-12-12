# parallel/event-dodge-success · 通用「成功闪避」事件（dodgeSuccess）首个试点

- 工作区：`C:\002START\ww-parallel\lane-event-dodge-success`（独立克隆 `--no-hardlinks`，独立 `.git`）
- 分支：`parallel/event-dodge-success`　起点：`f29e4198`（主库 `C:\002START\鸣潮伤害模拟器2`）
- 日期：2026-12-12　｜　不推送、不碰主库
- 派单口径（Wu 2026-12-12 20:20）：「轴里实际释放主动技能，即视为完成该技能要求的键盘/动作前置；纯被动无输入动作不自动触发。」
  ＋「本 lane 只落 `dodgeSuccess` 首个试点，不实现其他事件；但要保留通用『主动技能动作 → 派生前置事件』扩展点（按 castTypes/声明标记，
  不认角色名）；全库影响审计另有只读任务」。

---

## 0. 结论

| 项 | 结果 |
|---|---|
| 通用事件 | 引擎第八个事件类型 **`dodgeSuccess`（成功闪避）**；由「闪避反击」技能**自动 emit**，不是轴行事件 |
| 触发标记 | 技能侧 `dodgeCounter: true` **或** `castTypes` 含「闪避反击」；**已标 99 条 / 60 角色，零漏标零多标** |
| 一次性 | 一次施放**只 emit 一次**：段事件（`_segChild`）与派生行（`auto`/`consumeTick`/`seqTick`）一律不 emit |
| 顺序 | 调用点在行内管线**最前面** ⇒ 结构上早于该技能的任何 `hit`（在 `Mech.floor`/`Mech.pre`/`preAny`/首个 `Engine.Damage.hit` 之前） |
| 零伤 | 不造命中、不造伤害、不进伤害账本、不自动扣资源；资源只可能被数据规则显式写（`gain/take/set/…`） |
| 穗穗 | `ssForm=0 ⇒ syx+35`（水云息）；`ssForm=1 ⇒ ffx+102`（芳菲信）；原闪避反击普攻公式**一位未改** |
| 数字漂移 | **0**：baseline 1255/1255、runtime 426 轴逐位一致、指纹 4253 行差异 0 |
| 未做（明确） | 其他「动作 → 前置事件」一律未实现（只留扩展点）；`_scripts/_inline.js` 摘录未重生成（它没有任何运行读者） |

---

## 1. 事件入口（引擎五件，文件名/函数名可直达）

文件：`鸣潮伤害模拟器.html`

| # | 件 | 位置/名字 | 作用 |
|---|---|---|---|
| ① | 类型表 | `const EVENT_KINDS = { …, dodgeSuccess: 1 }` | 派发器 `eventStep` 认它（不认就被拒收进 `__EV_MISS`） |
| ② | 登记表 | `const ACTION_PRE_EVENTS = [{ mark:"闪避反击", event:"dodgeSuccess", flag:"dodgeCounter" }]` | **唯一的「动作 → 事件」登记表**（加新动作只加一行） |
| ③ | 判定 | `function actionPreEventsOf(sd)` | 由**数据标记**算该技能该 emit 哪些事件（`sd[flag]===true` 或 `castTypes` 含 `mark`） |
| ④ | 派发 | `function actionEvents(map, ev2, sd, t, targetState, hooks)`（导出 `Mech.actionEvents`） | 循环调 `Mech.eventStep`（与轴级事件**同一个派发器**）；返回 `{events, healQ}`，治疗由调用方 `_healFired` 接手 |
| ⑤ | 调用点 | `runSimulation` 行内管线：`if (!ev._segChild && !ev.auto && !ev.consumeTick && !ev.seqTick && Mech.actionEvents) { … }` | **唯一调用点**，位于 `attachClear()`/`syncTargetScoped()` 之后、`Mech.floor` 之前 |

装载链（白名单式拷贝必须同步，否则数据写了引擎读不到，D83 家族）：
`loadSkillsFor()` 里新增 `dodgeCounter: it.dodgeCounter === true`。

**取证账分离**：轴事件账是 `window.__EV_LOG`（事件覆盖闸按轴行逐条配对，**一个键都不能多**）。自动事件改走
`hooks.evLedger` ⇒ `window.__DS_LOG`（`eventStep` 里 `const _lg = (hooks && hooks.evLedger) ? hooks.evLedger : (window.__EV_LOG = …)`）。
C830 除了断言 `__DS_LOG` 长度，还断言 `__EV_LOG.length === 0`（不污染既有闸）。

---

## 2. 触发标记（数据侧，不认角色名）

- 标记字段：`data/角色-技能.js` 每个技能对象上的 `"dodgeCounter":true`（**99 条**，60 个角色各 ≥1，`s1` 类普攻闪避反击 40 条）。
- 等价通道：`castTypes` 数组里含「闪避反击」（引擎两路任一成立即算带标记，`actionPreEventsOf` 实测 `{castTypes:['闪避反击']} ⇒ ['dodgeSuccess']`）。
- 标记的**判据**（schema-check 新增契约块 S5c-3，双向判红）：
  - `want = 技能名含「闪避反击」` **或** 在 `DODGE_MARK_EXTRA` 里逐条登记（必须带原文依据）。
    当前登记 **1 条**：千咲 `s11`（技能名叫「解弦之眼·收弦伤害」，原文写「成功闪避后保持按住闪避，将会施放**闪避反击**·解弦之眼·收弦」）。
  - `got = sd.dodgeCounter === true`。`want !== got` ⇒ 硬错误：漏标（穗穗类消费者静默少算）／多标（普攻也会 emit，资源凭空获得）。
  - 实测：`markCount=99`、`名称命中=98`、`偏差=0`。

---

## 3. 顺序与「一次施放一次」为什么是结构性的

```
runSimulation 行内管线（每条轴行）：
  … 命中侧快照/账本清零
  → attachClear() / syncTargetScoped()
  → ★ Mech.actionEvents()      ← dodgeSuccess 在这里 emit（含数据规则的 gain/write/buff/icd）
  → Mech.floor()  → Mech.pre() → Mech.preAny()  → 段拆分
  → Engine.Damage.hit(...)     ← 首个 hit 在这里
```
- 顺序靠**代码位置**保证，不靠数据排序（C830 ③ 用包装取证：`ORD[0]={tag:'emit', hitsBefore:0}`，`hit` 全在其后）。
- 一次施放一次：`_segChild`（同一次施放的后续段）/ `auto` / `consumeTick` / `seqTick`（引擎派生行，不是玩家施放）**都不调用**。
  C830 ④ 用「内存注入 3 段段表」造出「一次施放 4 次 hit 调用」，emit 仍为 1、资源只加一次（跑完原样还原）。
- 事件本身零伤：C830 ⑥ 摘掉穗穗两条规则后 `cum`/`hits` 与有规则臂**逐位相同**（`1859.4258891277984` vs 同值，hit 1 vs 1）。

---

## 4. 数据侧：穗穗两条通用规则（只写规则，不写代理）

文件：`data/机制-状态.js` · `DATA_STATES.穗穗.rules[14] / rules[15]`

| # | on | if | gain | 原文（`_scripts\_appfeng-cache\1110.json` skill[2] 穗摇金，逐字） |
|---|---|---|---|---|
| 14 | `dodgeSuccess` | `res.ssForm === 0` | `{ syx: "35" }` | 「【水云息】获取规则 上限120点。浣尘时期间：…·施放闪避·拨云雾见**触发成功闪避**时，回复35点【水云息】。」 |
| 15 | `dodgeSuccess` | `res.ssForm === 1` | `{ ffx: "102" }` | 「【芳菲信】获取规则 上限600点。濯雨时期间：…·施放闪避·拨云雾见**触发成功闪避**时，回复102点【芳菲信】。」 |

- 两形态**分开两条规则**（不用三元），同一次事件只落一条资源；上限由 `res.syx.max=120` / `res.ffx.max=600` 夹（满值吃满、不溢出，与 Wu「默认满值」口径一致）。
- 与旧口径的**分工**：「普攻/闪避反击·浣尘时命中回复（单次量原文未给）」仍是那条 `axisVal('ssSyxHit')` / `axisVal('ssFfxHit')` 规则（按「命中」），
  本组只接「成功闪避」（按「事件」）——两条不重复。原 `res.syx`/`res.ffx` 的 `note` 与块头「未建模」段已同步改口（不再是「引擎无 dodge 档 ⇒ 未接」）。
- **边界（登记不猜）**：穗穗「闪避·拨云雾见」本体**不是技能行**（数据里没有它的 mult）⇒ 轴里用 `s1`（闪避反击·浣尘时）代表这次成功闪避，
  事件就 emit 在那一行；没有做「按键输入模拟」，也没有按角色名判。
- 原闪避反击**普攻公式**（`s1` 的 `mult`/`hits`/`castTypes`）与 `a01..a04` 命中回复规则**一位未改**（`data/角色-技能.js` 对 `s1` 只加了 `dodgeCounter`，`mult` 未动；baseline 0 漂移佐证）。

---

## 5. 涉及文件（本 lane 全部改动，10 个）

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | ①`EVENT_KINDS` +`dodgeSuccess`；②`ACTION_PRE_EVENTS` 登记表（含三条硬边界注释）；③`actionPreEventsOf`；④`actionEvents` + `Mech.actionEvents/actionPreEventsOf/actionEventKinds` 导出；⑤`runSimulation` 唯一调用点（含 4 类不 emit 判据、healQ、偏谐槽回流）；⑥`eventStep` 取证账可改写（`hooks.evLedger`）；⑦`loadSkillsFor` 白名单 +`dodgeCounter` |
| `data/角色-技能.js` | 99 条闪避反击技能 +`"dodgeCounter":true`（纯插入，`git diff` 可验证其余字符逐字不变） |
| `data/机制-状态.js` | 穗穗 +2 条 `on:"dodgeSuccess"` 规则；`res.syx/ffx` 的 note 与「未建模」段改口 |
| `_scripts/schema-check.mjs` | 名单拆分 `AXIS_EV_KINDS`(7) / `EV_KINDS`=7+`dodgeSuccess`；轴行写 `dodgeSuccess` 判红；`dodgeSuccess` 规则禁 `when`；`_eventWrite`/`targetClear` 归入事件档；新增契约块 **S5c-3「派生前置事件契约」**（引擎五件接线 + 调用点顺序 + 标记双向 + 消费者正向锚） |
| `_scripts/phase-fields.mjs` | 新增档 `"dodgeSuccess/pre"`（读口 = 七档同源**去掉 `when`**：emit 点在附加账清零之后，`when` 必然不成立） |
| `_scripts/test-engine.mjs` | 新增 **C830**（七组判据）；既有 **C666/C681/C682** 的「类型表逐字全等」由七类改八类并注明；**C687** 穗穗 `nRules 19 → 21`；C682 的 schema 源码锚改口 `AXIS_EV_KINDS`/`EV_KINDS` |
| `_scripts/resource-model-adapter.mjs` | `ENGINE_OPEN_BRIDGES` 的 `_consumeArm` 行号 `11927 → 12008`（本批在其前插 81 行；adapter 的 `ENGINE_OPEN_DRIFT` 会抓，留旧行号 = 证据错位） |
| `ui-v2/tests/axisEventDown.test.js` | 引擎类型表断言改八类；新增三条：UI 行类型表仍七类、`dodgeSuccess` 不进行类型表、手写 `event:"dodgeSuccess"` 被 `normalizeEventRow` 拒收 |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件重算（`node ui-v2/build/resourceModelPackages.js --write`）：穗穗规则索引位移 |
| `_scripts/resource-model-admission.json` | 准入矩阵重冻（`--admission --write`）：412 资源 / supported 412 / blocked 0，`sha256=333394c7…` |

> `_scripts/_inline.js` 未重生成（它是旧摘录、无任何运行读者；本批没有改到它被引用做源码锚的那几行）。按惯例由独立 chore 提交重生成。

---

## 6. 测试读数（本 lane 实跑）

| 闸 | 命令 | 读数 |
|---|---|---|
| 引擎测试 | `node _scripts/test-engine.mjs` | **822/822 全通过**（改前 `f29e4198` 实测 **821/821**，本批只加 C830） |
| 基线 | `node _scripts/baseline-run.mjs` | **1255/1255**；闸0 ✓；闸1b 三方交叉逐字相等；闸1c verified 144 张；**权威漂移 0 / 未核漂移 0 / exempt 1**；1255 项 0 数字漂移 |
| 结构契约 | `node _scripts/schema-check.mjs` | **H=0**，W 72（S3 71 / S4 1）—— 与改前 `f29e4198` 的 W 数**相同**（72），无新增告警 |
| 资源模型运行时 | `node _scripts/resource-model-runtime-verify.mjs` | **426 条轴逐位一致 / 差异 0**；准入 supported 412/412 |
| 资源模型准入 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | **CHECK PASS**，resources=412 supported=412 blocked=0 |
| UI 单测 | `cd ui-v2; npm test` | **482/482 通过**（0 fail） |
| 九闸 | `node _scripts/verify-all.mjs --final` | **8 通过 / 0 失败 / 1 跳过**：fingerprint（4253 行，差异 0）、baseline-run、test-engine、schema-check、audit-duplicates（⑥⑦=0）、audit-role-branches（0 处）、phase-fields（踩点 0）、domtest（9/9）；`[SKIP] vs-archive`（无存档）＋ `[SKIP] test-engine@sandbox`（需受限子会话）⇒ 按项目口径「跳过≠通过」，脚本退出码 1 是这两个 skip 造成的，不是失败 |

C830 七组读数（`test-engine` 明细行原样）：

| 组 | 读数 |
|---|---|
| ① 形状 | 类型 `damaged/revive/fieldEnter/modeSwitch/lockOn/switchTarget/down/dodgeSuccess`（轴行 7 ＋ 自动 1）；登记表 `["闪避反击>dodgeSuccess>dodgeCounter"]`；判定 `[["dodgeSuccess"],[],["dodgeSuccess"],["dodgeSuccess"],[]]`；标记 99 条（名称命中 98、偏差 0）；引擎接线/schema/矩阵全 true；调用点早于 `Mech.pre` = true |
| ② 普通攻击不 emit | `a01`：emit=0、`__DS_LOG`=0、syx/ffx=0/0、hit=1 |
| ③ 闪避反击 emit 一次＋先于 hit | `s1`：emit=1、`ORD[0]={"tag":"emit","hitsBefore":0}`、hit 调用=1、syx=35 |
| ④ 多 hit 不重复 | 3 段段表注入：hit 调用=4、emit=1、syx=35（只加一次） |
| ⑤ 两形态 | 形态0 syx/ffx=35/0；形态1（`e11`→`s1`）syx/ffx=0/102、`ssForm=1` |
| ⑥ 其他角色无副作用 | 丹瑾 `s1`：emit=1 但 `rules=0`、穗穗 syx/ffx=0/0；摘穗穗规则后 `cum=1859.4258891277984` 与有规则臂逐位相同（hit 1 vs 1） |
| ⑦ 反向＋还原 | 摘 `s1.dodgeCounter` ⇒ emit=0、syx=0；还原 emit=1、syx=35、逐位还原=true |

**环境备注（不是代码问题）**：本克隆首次运行时 `ui-v2`、`_vendor/domtest` 都没装依赖 ——
`npm install`（`ui-v2`：acorn/vite…；`_vendor/domtest`：jsdom 31，`.gitignore` 里本就忽略）＋ 把
`C:\002START\鸣潮伤害模拟器2\_backup\v350-tq.html`（`_backup/` 被 ignore，克隆里没有）拷进本 clone 的 `_backup/` 后，
domtest 9/9 复绿。两者都不进版本控制，也不影响任何数字。

---

## 7. 后续怎么复用这个扩展点（加新事件 = 5 步，引擎只加一行表项）

1. 引擎 `EVENT_KINDS` 加类型名（如 `dodgeCounterSuccess`/`perfectBlock`…）。
2. 引擎 `ACTION_PRE_EVENTS` 加一行 `{ mark: "<castTypes 词>", event: "<事件类型>", flag: "<技能布尔字段>" }`
   —— **只登记「动作 ⇒ 事件」**，不写谁受益、不写数值。
3. `loadSkillsFor()` 白名单加那个 `flag`（不加 = 数据写了引擎读不到）。
4. 数据侧：给相关技能打 `flag:true`（或让 `castTypes` 带上 `mark` 词）；写 `on:"<事件类型>"` 的消费者规则。
5. 闸同步：`_scripts/phase-fields.mjs` 加 `"<事件类型>/pre"` 档；`_scripts/schema-check.mjs` 的 `EV_KINDS` 加类型
   ＋（若是自动事件）轴行白名单**不要**加它 + 加一条「标记 ⇔ 名称/登记双向」的硬契约；`ui-v2` 行类型表**不要**加它。
6. 测试照 C830 的七组写：不 trigger 的动作不 emit / 触发动作 emit 一次 / 顺序（包装 `actionEvents`+`Damage.hit`）/ 多段不重复 /
   消费者两个分支（若有形态）/ 他人无副作用 + 零伤 / 反向（摘标记、摘规则）。

三条硬边界（加新行时必须逐条守住，已写进引擎注释）：① 不认角色名、不认技能 code 前缀；② 事件语义完全在数据规则里；
③ 派发复用 `eventStep`（同一套 `if/gate/icd/buff/write/_steps`），零伤。

---

## 8. 与「穗穗」「绯雪」任务的边界

- **本 lane 只做事件通道 + 穗穗的两条「成功闪避」资源规则**。穗穗其余机制（闪耀/形态切换以外的项）与**绯雪**的任何机制
  **一行未动**；`data/机制-状态.js` 里绯雪块 `0 处` 差异（baseline 0 漂移 + `git diff` 只落在穗穗块）。
- 穗穗「闪耀」类读数（若有 lane 在改）不受影响：本 lane 不碰 `ssForm` 的写入规则（`ssForm` 只被既有三条规则改），
  只**读** `ssForm` 做二选一。
- 全库影响审计（其他角色是否该有 dodgeSuccess 消费者、以及「动作→前置事件」其他候选）由只读任务 `34f67a08c43d2e7c99` 负责，
  本 lane 不越界；所以**其他 59 个角色目前没有任何闪避反击相关副作用**（C830 ⑥ 已用丹瑾实测 `rules=0`）。
- 集成提示（给串行合并会话）：本批新增 **C830**；`ui-v2/build/resourceModelPackagesData.js` 与
  `_scripts/resource-model-admission.json` 是**生成件**，合并后必须从合并后的 `data/` 重算
  （`node ui-v2/build/resourceModelPackages.js --write`、`node _scripts/resource-model-runtime-verify.mjs --admission --write`）；
  `ENGINE_OPEN_BRIDGES` 的 `_consumeArm` 行号会随合并冲突再变（以 adapter 的 `ENGINE_OPEN_DRIFT` 报的真实行号为准）。

---

## 9. 未完成 / 风险（如实登记）

1. **其他「动作 → 前置事件」未实现**（按派单要求只留扩展点）：目前登记表只有 1 行。
2. **`dodgeSuccess` 没有轴行**：用户无法手写事件行（schema-check 判红、UI 行类型表不含它）。若将来需要「手动标记一次成功闪避」，
   要另开一条「轴级事件 → 既非命中也非角色动作」的口径，不在本批。
3. **`when` 在该档不可用**（emit 点在附加账清零之后）：需要条件时只能用 `if`/`gate`（能读 `res`/`chain`/`t`）。
4. **`_scripts/_inline.js` 未重生成**（旧摘录、无运行读者）；下次 chore 该文件会带上本批 81 行偏移。
5. `verify-all --final` 的两个 SKIP（`vs-archive` 无存档、`test-engine@sandbox` 需受限子会话）按项目口径不计通过；
   本批的数字证据由 baseline-run/fingerprint/runtime-verify 三条独立承担（均 0 漂移）。
6. 事件在**行内管线最前**派发（早于 `Mech.floor`/`pre`）：如果将来某条 `dodgeSuccess` 规则想读「本击的 pre 结果 / 本击附加账」，
   读不到 —— 这是有意的（成功闪避发生在动作之前），不要把它挪到 `Mech.pre` 之后来解决。
