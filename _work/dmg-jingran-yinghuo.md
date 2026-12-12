# dmg-jingran-yinghuo · 景燃【荧惑】本体魑魅魍魉召唤（按施放去重原语）

> 日期：2026-12-12｜lane：`C:\002START\ww-parallel\lane-dmg-jingran-yinghuo`（分支 `parallel/dmg-jingran-yinghuo`，起点 `45b80eac`）
> 主库：`C:\002START\鸣潮伤害模拟器2`（HEAD `45b80eac`，本 lane 只读引用，未改动）
> 依据：`_work/dmg-jingran-xingtu.md` §9 待裁 #4、`_work/resource-master-group4-2026-12-11.md` §2.1 R8 缺口、
> `_work/dmg-res-g4-integration.md` §12、原文缓存 `_scripts/_appfeng-cache/1212.json`（skill[3]【荧惑】段）
> 边界：**不推送**；**不跑九闸 / build / 8787**；`.git` 为独立克隆（`--no-hardlinks`，无 `objects/info/alternates`，`origin` 仅指向主库用于对拍）

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 克隆 | `--no-hardlinks` 独立克隆；`git rev-parse HEAD` = `45b80eac`，分支 `parallel/dmg-jingran-yinghuo` 自 `45b80eac` 起；`.git/objects/info/alternates` **不存在**，`config` 无 alternates 段，`objects` 自持 256 个分桶 |
| 新原语 | **`rule.oncePerAction`**（按**施放**去重）＝ 引擎 `_castKeyOf(ev)` 给的**显式事件身份**：一个「施放」= 一条轴行 = 一个事件对象；段模式下动作起点行与全部段事件共享 `_segRoot` ⇒ 同一次施放只放行一次，**不同施放各算一次**（不是时间窗、不是每场一次） |
| 数据 | 景燃 `rules` **+1 条**（末尾追加，**不改任何既有规则下标**）：`when:{skills:["z01","z11"]}` + `if:"res.yhUntil >= 0 && t <= res.yhUntil && mainMult > 0"` + `oncePerAction:true` + `append:{skill:"z21", tag:"景燃·魑魅魍魉(荧惑本体·{code})"}`；景燃规则 26 → **27**，全库角色规则 612 → **613**（`phase-fields` 报「627 条 rules，含通用块 14 条」= 613 + 14） |
| 数字归因 | **只多 2 条 z21 命中行/轴**（z01@7、z11@8 各 1 发；`{code}` 认触发技能）：官方 rotation 4 张 cum **+7,583.317 / +7,583.317 / +7,583.317 / +20,609.955**（@c0/@c1/@c3/@c6）；其余 59 角色 0 漂移；重锁 **4 张**（`--relock=pending`，manifest 记 14/14/15/20 处 from→to） |
| 指纹 | fixture `evcov-pre.json` 4 段 rebaselined（景燃 @0/@1/@3/@6，**同键替换**，总数仍 93）；新档 `_scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo.json`（4,253 行 / 3,034,742 B），`migrate-fingerprint` 差异 **0**、`--vs-archive` 差异 **0** |
| 模型 | 资源计数不变（**291 supported / 0 blocked**），admission 重冻结（sha256 `a89c5ef1…561d24`）；schema/adapter/loader **同批补了 `oncePerAction` 的搬运与审计**（漏搬 / 不一致都 fail-closed）；内联包生成件重生成（`--check` PASS） |
| 指定检查 | `test-engine` **760/760**；`baseline-run` **1251/1251**（verified 0 / pending 0 / exempt 1，闸2 19/19）；`schema-check` **H=0 / W=72**；`runtime-verify` **422 轴 / 差异 0 / 291 supported**；`admission --check` **PASS**；`default-vs-explicit-off` **422 / 0**；runtime selftest **7/7 / 264 轴**；`ui-v2 npm test` **452/452**；`phase-fields` **踩点 0**；lint **0/0**；doc-drift **11 文档 / 0 违规**；check-paths **350 文件 / 0 违规** |
| 提交 / 推送 | 显式路径提交（**1 个提交**，见 §10），**未推送** |

---

## 2. 原文依据（逐字）

`_scripts/_appfeng-cache/1212.json` → `skill[3]`「万鬼同葬」的**【荧惑】小节**：

> 「·**重击·劫魄**或**重击·踏罡**造成伤害时景燃召唤**魑魅魍魉**进行攻击，造成热熔伤害，**本次伤害为重击伤害**。
> **每次重击·劫魄或重击·踏罡仅可触发一次**。」

同桶另两句（本批只读、不改）：

> 「·进入荧惑状态，持续15秒。」（⇒ `res.yhUntil`，r1 开、⑤ 到期清）
> 「·荧惑状态结束时清空【命火】。」

`skill[3].skillInfo`：「魑魅魍魉伤害 42.00% … **83.51%**（10 级）」——即 `z21`（`type:"重击"`、`elem:"热熔"`，
`desc` 与上面整段逐字同源），与 C6【万鬼同行】共用同一条技能条。

**三条落地判断（逐条对应数据注释）**

1. **触发面 = `z01`/`z11`**：景燃现有四处「施放重击·劫魄/踏罡」的声明（C2【命火】增量、C2 平 +46%、
   −300【炁】、−1 层【行途】）全部落在这一对上；本批沿用同一 convention，不新造第二个「重击」判据。
   `mainMult > 0` 落原文「**造成伤害时**」（0 倍率行不召唤）。
2. **窗 = 【荧惑】**（`res.yhUntil`）：`res.yhUntil >= 0 && t <= res.yhUntil`，边界口径与 C6 的 `t <= res.whUntil` 同刻；
   到期那一击由 ⑤ 的 `pre` 档先把 `yhUntil` 写回 −1 ⇒ 窗外结构性 0（C767 的 t=17 臂）。
3. **「每次仅 1 次」用 `oncePerAction`，不用 ICD**：原文没给间隔；任何 0.x 秒窗都会把**两次连打**并成一次（少算），
   也会把**同一次施放的多段/多次派发**判成两次（多算）——两个方向都错，所以判据必须是事件身份。

---

## 3. 原语设计（`oncePerAction`）

### 3.1 判据与账本（引擎 `_castKeyOf` + `_afterRules`）

| 项 | 口径 |
|---|---|
| 施放根 | `ev._segRoot || ev`（段模式的动作起点行与段事件共享同一个 `_segRoot`；段事件是 `Object.assign({}, 动作起点行)` 的副本，见 `expandAuto`） |
| 身份 | `WeakMap<施放根, 序号>`：**按对象身份**发号，同刻的两次不同施放拿到两个序号（不像时间窗那样并成一次）；每场模拟的事件对象都是新建的 ⇒ 序号不跨场复用 |
| 账本键 | `"cp" + 命名空间 + ":" + 序号`，写进 `st.last`（与 `icd` 的 `st.last[i]`、`oncePerChr` 的 `"oc…"`、`stamp` 的 `"oc…"` 同一本账，互不覆盖） |
| 命名空间 | 缺省 `r<规则下标>`；写字符串可让两条触发臂**共用一次去重**（写法与 `oncePerChr` 逐字同源） |
| 档位 | **`hit/after`**（`Mech._afterRules`）。`_scripts/phase-fields.mjs` 的 `hit/after` 行同批登记 ⇒ S5 / C485 矩阵闸守；别的档要接时复用 `_castKeyOf` 一处即可（当前无用户） |
| 与其它原语的分工 | `icd` 比**时间**（原文给了「间隔 N 秒」才用）｜`oncePerChr` 比**施放者**（「每名角色仅可触发 1 次」）｜`stamp` 比**事件给出的角色名单**（一次处决多名应答者）｜`oncePerAction` 比**这一次施放本身** |

### 3.2 为什么不是别的写法（三条反例）

- **ICD（例如 0.2 秒）**：两次连打（z01@7、z11@8 是 1 秒）会被并成一次；而同一施放的两次派发（0 秒内）会被并成一次 ——
  看着「对」，但判的是时间不是归属，**换一条更密的轴就错**，且与原文无据。
- **`oncePerChr`**：那是「每名角色仅一次」，整场只放行一次 ⇒ 第二次重击不召唤（少算）。
- **`stamp`**：靠事件给出的角色名单记账，与「施放」不是同一个主体。

### 3.3 覆盖 / 失效判据（写进 C767）

- 生效：`Mech.post` 用**同一件 `ev`** 连派发两次 ⇒ 第 2 次 `appends` 长度 0；换一件 `ev` ⇒ 又是 1。
- 失效：把 `oncePerAction` 改成 `false` ⇒ 同一件 `ev` 第 2 次也召唤（**改坏必红**）。

---

## 4. 归属证据（不靠时间猜来源）

| 证据 | 落点 |
|---|---|
| 规则本体 | `data/机制-状态.js` → `DATA_STATES.景燃.rules[26]`：`on:"hit"` / `phase:"after"` / `when:{skills:["z01","z11"]}` / `if:"res.yhUntil >= 0 && t <= res.yhUntil && mainMult > 0"` / `oncePerAction:true` / `append.skill:"z21"` / `why` 逐字引文 |
| 每笔账指认触发技能 | `append.tag = "景燃·魑魅魍魉(荧惑本体·{code})"` ⇒ 账本 `hits[].chainHit.tag` 实际是 `…(荧惑本体·z01)` / `…(荧惑本体·z11)`（`{code}` = 引擎 `_evInfo` 的 `code`，与 `when.skill` 同源） |
| 每笔账标记来源 | `hits[].mechAppend: true`（引擎对所有 append 段统一打标），`chainHit.mult = 83.51`（魑魅魍魉倍率）、`sid = z21` |
| 与 C6 区分 | C6 的 tag 是 `景燃6·魑魅魍魉(万鬼同行)`（另一条来源、另一段原文）；本批**不读** `whN/whLast`，C6 也不读 `yhUntil` |
| 与手写 z21 行区分 | 官方轴里手写的 `z21@10` 是**普通轴行**：`chainHit` 为空（tag `null`）、`mechAppend` 缺省 ⇒ 账本层面可与召唤区分（见 §9 待裁 #1） |

---

## 5. 防重复（三层，逐层可核）

| 层 | 机制 | 证据 |
|---|---|---|
| ① 同一次施放只 1 发 | `oncePerAction`（事件身份） | C767 的 `Mech.post` 同 ev 两派发臂：`1 → 0`；改坏 ⇒ `1 → 1` |
| ② 荧惑窗关闭后不再补 | ⑤ 的 `pre` 档 `set:{yhUntil:-1}` + 本条的 `res.yhUntil >= 0` 双门 | C767 t=17 臂 = 0；摘 `if` 的窗门 ⇒ 1（改坏必红） |
| ③ 与 C6 两条来源不互吃 | C6 读 `whUntil/whN/whLast`、本条读 `yhUntil`；`append` 段不是事件 ⇒ 不递归触发 | @c6 轴：既有 7 发万鬼同行 + 本批 2 发，逐行可见（§6.2） |

> ⚠ **第三层之外还有一处「双算」是轴级而不是规则级**：官方轴里手写的那发 `z21@10` 与本条召唤叠加
> （每轴 3 发 z21 而不是游戏里的 2 发）。本批**不擅自改用户轴**（AGENTS / MECHANICS-CORE：不擅自改写用户轴字段），
> 数字与处置见 §9 待裁 #1。

---

## 6. 模型 / 数据变化

### 6.1 数据（`data/机制-状态.js`）

| 项 | 变化 |
|---|---|
| `DATA_STATES.景燃.rules` | **末尾追加 1 条**（下标 26），既有规则下标**一个不动** ⇒ 资源模型里所有 `legacyRule` 映射无需改号 |
| `res` | **0 条新增**（本条只 `append`，不写资源） |
| `note` | 把「★ 仍未建模：荧惑本体那条…」改成「★ dmg-jingran-yinghuo：已接…」 |
| 行尾 | 保持 CRLF（改前 12,407 CRLF / 0 bare LF → 改后 12,433 CRLF / 0 bare LF；`+1,680` 字符 = 新规则块与 note 改口） |

### 6.2 模型面（schema / adapter / runtime / 生成件）

| 文件 | 变化 |
|---|---|
| `_scripts/resource-model-schema.mjs` | `ConsumerDef` / `StateWriteDef` 收 `oncePerAction`（bool，`SourceDef` 早已预留该字段）；三个实体同名字段同一口径 |
| `_scripts/resource-model-adapter.mjs` | `oncePerAction` 随规则落进 source / consumer / stateWrite（与 `icd` / `oncePerChr` 同款）；另：`ENGINE_OPEN_BRIDGES` 的 `心.chilingArm` 证据行号 **11803 → 11842**（本批在 `_evInfo` 后插入 39 行，钩子定义整体下移 —— 工具自己的 `ENGINE_OPEN_DRIFT` 抓到的） |
| `ui-v2/build/resourceModelRuntimeSource.js` | loader 的 `trigger()` 审计补 `oncePerAction` 与引擎规则逐字一致（fail-closed）；**只读判据，不改调度**（「何时触发」仍由引擎判） |
| `ui-v2/build/resourceModelPackagesData.js` | `--write` 重生成（`--check` PASS）；**内容里 0 处 `oncePerAction`**（本条没有资源写点 ⇒ 不进模型实体，符合预期） |
| `_scripts/resource-model-admission.json` | `--admission --write` 重冻结：`resources=291 supported=291 blocked=0`，sha256 `a89c5ef1bc1cf5bc9f0ff11231e670ba39cd9ee8849786e5a3a31e1ac1561d24` |
| `_scripts/phase-fields.mjs` | `hit/after` 档补 `oncePerAction`（字段×档位矩阵的唯一来源；S5/C485 同源） |

> **为什么模型面要动**：`oncePerAction` 是**规则级门**。将来任何「有资源写点」的规则加上它，模型若漏搬就会按
> 「每击都写」判（数字放大且不报错）。本批把搬运 + 审计一次做齐，并用 adapter 测试三臂（落进 → 摘掉必掉 → 非布尔被 schema 拒）钉住。

### 6.3 测试侧改口（测试文件自身）

| # | 文件:位置 | oldValue → newValue | reason |
|---|---|---|---|
| 1 | `_scripts/test-engine.mjs` C672 / C678 的 `rebaselined.length` | `93` → **仍是 93**（新增 4 键 + 同键替换 4 条） | 景燃 @0/@1/@3/@6 指纹重录；按既有口径「同键替换、不叠加」，旧条目（critical-resource-fix 那批）删掉换成现状值 |
| 2 | `_scripts/fingerprint/evcov-pre.json` | 4 段 `fp/cum/rows` 重写 + 4 条 `rebaselined` | 同上；每段 `why` 写了触发原因与算式（见 §7.3） |
| 3 | `_scripts/resource-model-adapter.test.mjs` | **新增 1 条**（`oncePerAction` 三臂） | 模型面新字段的正/反向自证 |

> 没有任何容差被放宽、没有删技能/删门换绿；`rebaseline` 每条都要求 `fpFrom ≠ fpTo` 且当前值**恰等于**重录值。

---

## 7. 数字归因（+2 条 z21 命中行，逐轴逐行）

### 7.1 官方 rotation（4 张卡，`baseline-run --chars=景燃`）

| 轴 | 改前 cum | 改后 cum | Δ | 新增命中行 |
|---|---:|---:|---:|---|
| `rotation/景燃@c0` | 839,043.347 | **846,626.664** | **+7,583.317** | t=7 z21 3,791.658；t=8 z21 3,791.658 |
| `rotation/景燃@c1` | 903,472.506 | **911,055.823** | **+7,583.317** | 同上（同值） |
| `rotation/景燃@c3` | 1,359,703.063 | **1,367,286.380** | **+7,583.317** | 同上（同值） |
| `rotation/景燃@c6` | 1,907,150.102 | **1,927,760.057** | **+20,609.955** | t=7 / t=8 各 10,304.977（吃 C6 的 `jr_c6_mult` +80% 与同刻生效 buff） |

- **Σ逐行 = 整轴差**：`3,791.658 × 2 = 7,583.316`（差 0.001 = 卡面 3 位小数的取整）；c6 `10,304.977 × 2 = 20,609.954`。
- **新增行的倍率与类型**：`mult 83.51`、`type 重击`、`elem 热熔`、`sid z21` —— 与原文「本次伤害为重击伤害」逐条对齐。
- **其余 59 角色 0 漂移**、景燃的面板/单技能/对比/单位卡 0 漂移（本条只写 `append`，不碰任何乘区）。

### 7.2 为什么召唤那两发比手写的那发小（既有缺口，本批只登记）

| 同一时刻（t=7） | 手工轴行 `z21` | 引擎 append `z21` |
|---|---:|---:|
| `atk` | 2,138.419（含【阳变阴合】+36/1000 生命 = `fixAtk`） | 1,334.640（**没有** `fixAtk`） |
| `dmgMult` | 2.394908（含固有【幽而复明】`elem` +1.5%/1000） | 2.060000（**没有** `elem`） |
| `dmg` | **2,742.783** | **1,472.452**（−46.3%） |

根因（**既有**，非本批引入）：`Mech.hitAdds` 的 `beforeHit` 档有 `if (!token.bhDone)` —— 设计上「本事件只跑一次，
追加/协同命中复用 token」⇒ **所有 append 段都不吃 `beforeHit` 的 `add`**（C6 的万鬼同行召唤、灯灯的强光穿射段同族）。
本批不改这条通路（会同时动到 9 个角色的追加段与大量卡片），只把它量化登记到 §9 待裁 #3。

### 7.3 指纹（fixture + 新档）

| 段 | fp | cum | rows |
|---|---|---|---:|
| 景燃@0 | `1e765138` → `d62c1097` | 267,507.658 → **270,452.562**（+2,944.904） | 18 → **20** |
| 景燃@1 | `97380d59` → `93fcf63e` | 289,410.279 → **292,355.183**（+2,944.904） | 18 → **20** |
| 景燃@3 | `c7d94eec` → `b93e3627` | 419,883.667 → **422,828.571**（+2,944.904） | 18 → **20** |
| 景燃@6 | `fa914aad` → `aa321f3a` | 587,673.356 → **595,815.015**（+8,141.659） | 25 → **27** |

（指纹轴的面板与官方 rotation 卡不同 ⇒ 绝对值不同、增量同源：@0/@1/@3 是 `2 × 1,472.452`，@6 是 `2 × 4,070.830`。）

---

## 8. 指定检查（逐条实测末行）

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（760 项）**；新增 **C767**（荧惑本体魑魅魍魉）PASS；C672/C678（旧轴指纹）复绿 |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**｜权威(verified) 漂移 0｜未核(pending) 漂移 0｜不适用(exempt) 1；闸0 ✓、闸1b ✓、闸1c ✓、闸2 **19/19**；用时 8,082 ms |
| `node _scripts/schema-check.mjs` | 0 | S0/S0b/S1/S2 **H=0**；S3 **W 71**、S4 **W 1**（合计 W=72）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；结论「结构契约通过」 |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS —— 踩点 0 条`（627 条 rules，含通用块 14 条） |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 ｜ 与 legacy 逐位一致 422 ｜ 差异 0 ｜ 准入 supported 291/291** |
| `… --admission --check` | 0 | `CHECK PASS … resources=291 supported=291 blocked=0 sha256=a89c5ef1bc1cf5bc9f0ff11231e670ba39cd9ee8849786e5a3a31e1ac1561d24` |
| `… --default-vs-explicit-off` | 0 | **轴 422 ｜ 默认臂=显式关闭臂 422 ｜ 差异 0**（默认臂 compiled=1/effective=1，关闭臂 1/0） |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=264`（七项改坏必红、包与结果逐字节还原） |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | `PASS … bytes=663290` |
| `cd ui-v2 && npm test` | 0 | **tests 452 / pass 452 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | `ok: true`；errors **0** / warnings **0** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/migrate-fingerprint.mjs` | 0 | 合计命中 **4,253 行** / **差异 0 行** |
| `… --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo.json` | 0 | 差异 **0**（新档 tag `dmg-jingran-yinghuo`） |
| `node --test _scripts/resource-model-adapter.test.mjs` | 1 | 新增用例 **PASS**；**1 红为既有**：`B1e：可迁移包编译` 断言 55 包而现库 **56** 包 —— 主库 `HEAD 45b80eac` 同一条红（本批未触碰该断言，登记待集成会话收口） |

> 未跑（按派单）：九闸 `verify-all --final`、`npm run build`、8787 两地址核验。理由：派单明确「不要跑九闸/build/8787」；
> 指纹与九闸由集成会话在合入后统一跑（本 lane 已产出新指纹档供 `--vs-archive` 直接使用）。

---

## 9. 待裁 / 交集成

| # | 项 | 现状 | 需要谁 |
|---|---|---|---|
| 1 | **官方轴里手写的 `z21@10` 与本条召唤双算** | 现每轴 3 发 z21（2 自动 + 1 手写），游戏里是 2 发。若不删手写行，本批把「1 发多算」锁进了 4 张 rotation 卡。**若删**（`baseline-gen` 的 `rows` + `mtWear/mtLazy` 两段 extra，共 3 处）：c0 `846,626.664 → 837,584.585`（−9,042.079）、c3 同理 −10,753.044、c6 −28,834.848；与**改前**相比则变成 −1,458.762（因为 append 那两发只有手写那发的 54%，见 #3） | Wu 拍：保留手写行（现状，过 1 发）还是删掉（干净 2 发、数值下降）；本批按「不擅自改用户轴」保留 |
| 2 | **C6 与本体的叠加是否同时结算** | 两条原文都是「召唤魑魅魍魉」：C6 的「造成伤害时（1 秒间隔/≤8 次）」+ 本体的「每次重击仅 1 次」⇒ 同一发重击会各召唤 1 发（@c6 轴实测 t=7/t=8 各 2 发）。按「两段独立条款」建模；若实机是「同一发重击只出 1 个魑魅魍魉」，需要把两条来源改成互斥 | Wu / 实机证据；本批按独立条款落，并在报告点名 |
| 3 | **append 段不吃 `beforeHit` 的 `add`（既有缺口）** | 量化：同刻同 buff 下 append `z21` = 1,472.452 vs 手工轴行 2,742.783（−46.3%），根因 `Mech.hitAdds` 的 `if (!token.bhDone)`。受影响面：C6 万鬼同行召唤、景燃本体召唤、灯灯强光穿射段、以及所有 `append` 族（9 个角色） | 单开批：要么把 `beforeHit` 的 `add` 按段重算（会动 9 人 + 大量卡），要么显式裁定「append 不吃 beforeHit」并写进 119。本批只登记 |
| 4 | **`r1` 那一击是否也该召唤** | 原文只说「重击·劫魄或重击·踏罡造成伤害时」；`r1`（万鬼同葬）虽 `type:"重击"` 但不是劫魄/踏罡 ⇒ 本批**不**在它身上召唤。若判「r1 也算重击」，再加 `when.skills` 一条即可（会多 1 发/轴） | Wu 拍（低风险，倾向维持现状） |
| 5 | **`DATA_AXIS_RES_COL.景燃` 的旧文案** | 仍是「命火（C2 门槛）」，`resource-master-group4` §4.2 #2/#4 已登记过时 | 单开小批统一改口（与本批无关，沿用 xingtu lane 的登记） |
| 6 | **`resource-model-adapter.test.mjs` 的既有红** | `B1e：可迁移包编译` 断言 55 包 / 现库 56 包（主库同红） | 集成会话：确认第 56 个包是谁加的，按「计数要有来源」改断言（不在本批范围） |
| 7 | **WORKLOG / 112 登记** | 本 lane **未改** `_memory/WORKLOG.md` 与 112（沿用 G4/xingtu lane 口径：lane 不碰热文件，交集成会话登记认领与摘要） | 集成会话 |
| 8 | **九闸 / build / 8787 / 推送** | 全部未跑、未推（派单边界） | 集成会话 |

---

## 10. 工作树与提交边界

- 提交：本 lane **一个提交**（基于 `45b80eac`；本地分支 `parallel/dmg-jingran-yinghuo`，**未推送**），**显式路径**共 **79 文件**：
  · 代码/数据/生成件 12 个：`data/机制-状态.js`、`鸣潮伤害模拟器.html`、`_scripts/phase-fields.mjs`、
    `_scripts/test-engine.mjs`、`_scripts/resource-model-schema.mjs`、`_scripts/resource-model-adapter.mjs`、
    `_scripts/resource-model-adapter.test.mjs`、`_scripts/resource-model-admission.json`、
    `ui-v2/build/resourceModelPackagesData.js`、`ui-v2/build/resourceModelRuntimeSource.js`、
    `_scripts/fingerprint/evcov-pre.json`、`_scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo.json`（新档）；
  · 基准 66 个：`_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md`、
    `_scripts/baseline/rotations/景燃@c0|c1|c3|c6.json`、`_scripts/baseline/cards/*.json`（60 张，每张仅
    `generatedAt`/`engine.git`/`engine.htmlSha` 三行戳记，逐张核过数字未动）；
  · 报告 1 个：`_work/dmg-jingran-yinghuo.md`（本文件，`_work/` 被 `.gitignore` 忽略 ⇒ `git add -f`，与既有 `_work/*.md` 同一处置）。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；`ui-v2/node_modules` 从主库复制（`.gitignore` 已忽略）。
- 构建输入（不入库）：`.jxai/tmp/echo_final2.json` 从主库复制 —— `baseline-gen` 的 `loadOfficial()` 必需（`_scripts/baseline/core.mjs` 的 `OFFICIAL_JSON`）。
- 行尾：`data/机制-状态.js` 保持 **CRLF**；`*.mjs` / `*.js`（含 ui-v2）保持原 LF；`evcov-pre.json` 保持 LF。
- **未推送**：远程 `origin` 只是主库路径（克隆来源），没有 `push` 动作。
