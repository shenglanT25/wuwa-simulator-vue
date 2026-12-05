# parallel/ls2 · 洛瑟菈 2 链追忆状态机 + 蒙太奇声骸半边 + a11/a41 动态伤害类型

- 工作区 `C:\002START\ww-parallel\lane-ls2` ｜ 分支 `parallel/ls2` ｜ 基线 `74f81a0`（evcov 集成 + ls2 起点）
- 派单：数字助理 2026-12-05 21:10 —— 「① 2 链追忆状态 + 退出后保留 30 秒状态机；② 蒙太奇声骸半边：下一个登场角色
  声骸技能伤害加深 50%/14s，切人或洛瑟菈切模态提前结束；③ a11/a41 按模态动态声明声骸技能伤害类型，不能写死普攻。
  新增 C673 与必要成对轴/探针，四闸 + phase-fields，报告本文件，显式路径提交 `parallel/ls2`。
  不跑 verify-all/两档，不构建 dist。」
- 原文依据：`_scripts\_appfeng-cache\1109.json` —— `skill[2]` 记忆宫殿（遗忘的两种伤害类型）、`skill[3]` 历历在目
  （追忆状态 / 断舍离的两种伤害类型）、`skill[5]` 蒙太奇（霜渐半边 + **声骸半边**）、`mingzuo[1]` 酣睡的月光（2 链）。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **① 2 链追忆状态机** | **建成**。`res.recall`（追忆，0/1）+ `res.keepAt`（保留截止时刻）+ `stack.c2eff`（两条窗的**层数容器**，恒 1）；两条 2 链效果（id 一字未改：`ls_c2_gndeep` / `ls_c2_skl`）从静态 `DATA_BUFFS` **搬进 `stack.c2eff.buff[]`**，存在性由 `if: "chain >= 2 && mode === '<该半边>' && (res.recall >= 1 || t <= res.keepAt)"` **每事件重判**。`init:1`（旧「常驻近似」）已删除 —— 没有 a21 的轴 2 链**不再存在** |
| **② 蒙太奇声骸半边** | **新增**静态条目 `ls_yy_skdeep`：`forNext`（收件人 = 下一位登场角色）+ `zone:"skilldeep"` + `type:"声骸"` + `0.50` / `14s` + `onlyMode:"声骸"`（开窗门）+ `modeWin:true`（切模态提前结束）+ **`offOnLeave:"afterEnter"`**（切人提前结束，且「收件人登场前授权者在场」不清窗） |
| **③ a11/a41 动态伤害类型** | **新增** `DATA_MODS` 一条：`when:{skills:["a11","a41"], mode:"声骸"}` → `set:{types:["声骸"]}`。为此给 `_modMatch` 补 **`when.mode`** 门（唯一出处 `_modeOf(st)`，与规则侧 `mode` 同源）。霜渐模态仍是数据里的「普攻」；`castTypes` 一字未动 |
| **引擎改动** | **2 处 / +22 −3 行**：`_modMatch` 的 `when.mode`、`TL.offOnLeaveStep` 的 `"afterEnter"` 档（都不认角色名，旧调用一位不变） |
| **数据改动** | `机制-状态.js`（洛瑟菈 res/stack/rules）、`增益-BUFFS.js`（2 条搬家 + 1 条新增）、`机制-修正.js`（1 条 MODS） |
| **新增测试** | **C673** 六组（形状/源码锚、追忆状态机、切模态、蒙太奇声骸半边、动态伤害类型、反向四发）；`test-engine` **668 → 669** |
| **新增成对轴** | **3 组 6 张**：`lsC2Hold@c3` **166,455** ↔ `lsC2Exp@c3` **163,895**（保留 30 秒边界）｜`lsMsWin@c0` **55,145** ↔ `lsMsExp@c0` **47,570**（蒙太奇 14 秒边界）｜`lsTypeSh@c3` **178,723** ↔ `lsTypeSj@c3` **174,489**（同一串行、只差模态） |
| **重锁** | **10 张既有卡**（4 条数值 + 6 条纯账本），`manifest.relock.history` 两条 `pending` 记录留 from→to |
| **四条 KPI** | **一位未动**：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** |
| **闸** | `test-engine` **669/669**｜`baseline-run` **1214/1214 · 漂移 0/0 · exempt 1**（闸0 60/**388**/296/181/288/1、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0 · W73（S3 72 / S4 1）**（未新增告警）｜`migrate-fingerprint` **4156 行 · 内部差 0**；`--vs-archive evcov-final` = **6 行 / 6 硬失败，全部纯账本**（洛瑟菈 @c3/@c6，累计逐位相同）｜`phase-fields` **PASS · 踩点 0（445 rules / 22 档位）** |

---

## 1. ① 2 链追忆状态机（原文三句话 ⇒ 三个状态 + 一个容器）

原文（`1109.json`）：

- `skill[3]`：「造成冷凝伤害并**进入【追忆状态】**…**施放【断舍离】后，退出【追忆状态】。**」
- `mingzuo[1]`：「**追忆状态持续期间**，上述效果持续存在。**退出追忆状态后，上述效果保留30秒。**
  **洛瑟菈切换模态时，上述效果提前结束。**」

### 1.1 为什么不能留在静态表（三条实测理由）

| # | 事实 | 后果 |
|---|---|---|
| ① | `TL.preloadBuffs` 把 `dur>=999` 的条目**从 t=0 就挂上**，预加载**不查** `resGate` | `c2win.init=0` 也挡不住 t=0 那一份（「没有 a21 就没有 2 链」表达不了） |
| ② | 命中遍**不复查** `resGate`（只有触发遍判） | 一旦挂上，保留期到点也不会消失（差一整场） |
| ③ | 「30 秒到点」需要**在 `nowActive` 快照之前**执行的删除点 | `buff:off` 只能写在规则里，而规则跑在快照之后 ⇒ 差一拍 |

⇒ 唯一能在快照前删窗的钩子是 **`Mech.stackStep`**，所以两条窗改成 `stack.<容器>.buff[]`。

### 1.2 落成什么

```
res.recall  { max:1, init:0 }      追忆状态（a21 置 1 / a41 或切模态置 0）
res.keepAt  { max:1e9, init:-99 }  退出追忆后的保留截止时刻（a41 ⇒ t+30；a21 / 切模态 ⇒ -99 作废）
res.c2eff   { max:1, init:1 }      两条窗的**层数容器**（恒 1；`stack.c2eff` 只为拿到「每事件一次重写」）
stack.c2eff { max:1, decay:"none", buff:[ ls_c2_gndeep, ls_c2_skl ] }
    ls_c2_gndeep: effectdeep/霜渐效应/0.80, if "chain >= 2 && mode === '霜渐' && (res.recall >= 1 || t <= res.keepAt)"
    ls_c2_skl   : skill/声骸/0.40/team,     if "chain >= 2 && mode === '声骸' && (res.recall >= 1 || t <= res.keepAt)"
规则 ①（a21）  set { recall:1, keepAt:-99, c2eff:1 }        ＋ gain 胶卷4/变焦1
规则 ④b（a41） if "res.recall >= 1" → set { recall:0, keepAt:"t + 30" }
规则 ⑤（modeSwitch, chainMin 2, if evRealSwitch） set { recall:0, keepAt:-99 } + buff:[两条 off]
```

**没有「先清再起」的两步写**：`if` 里的 `t <= res.keepAt` 直接吃事件时刻（`stackStep` 的 env 有 `t`），
所以「退出追忆 ⇒ 保留 30 秒 ⇒ 到点当拍失效」是一条表达式，不受规则顺序影响
（踩过的坑：把 `recall` 归 0 与「重开窗口」写成两条规则时，第二条的 `if:"res.recall >= 1"` 读到的是**已被第一条清掉的值** ⇒ 永远不成立）。

### 1.3 实测（逐位，`test-engine` C673 ②③ + 探针）

| 场景 | 结果 |
|---|---|
| 没有 a21，t=1 打 a41 | `ls_c2_gndeep` **不在**（改前在 = 常驻近似） |
| a21@0 → a41@1 | 在（追忆中） |
| …再在 t=**31.0** 打 a41 | **在**（保留期含端：`keepAt = 1+30 = 31`） |
| …再在 t=**31.0001** 打 a41 | **不在**（差 0.0001 秒就掉） |
| a21@0, a41@1, a41@20 | 在，且 `keepAt` 仍 **31**（**再次 a41 不续窗**） |
| …再 a41@40 | 不在（保留期已过） |
| a21@0, a41@1, a21@20, a41@**200** | 在（**再次 a21 = 重新进入追忆，无期限**） |
| 追忆中切模态 → 切回 → a41 | **不在**（切回不复活；恢复点只有 a21） |
| 保留期内切模态 → a41 | **不在** |
| 同模态切换（`evRealSwitch=false`） | 与「没有事件行」**逐位相同**（`cum` 18743.158 / 18743.158） |

---

## 2. ② 蒙太奇声骸半边（原文第二段此前整条缺）

原文（`skill[5]`）：「处于共鸣模态·**声骸**时，**下一个登场角色声骸技能伤害加深50%，持续14秒**。
**切换至其他角色或洛瑟菈切换模态时，该效果提前结束。**」

```
ls_yy_skdeep  chr:洛瑟菈  skill:延1  dur:14  zone:"skilldeep"  type:"声骸"  value:0.50
              forNext:true  onlyMode:"声骸"  modeWin:true  offOnLeave:"afterEnter"
```

| 分句 | 判据 | 实测（C673 ④） |
|---|---|---|
| 「下一个登场角色」 | `forNext`（收件人 = 下一位**不同角色**的手写行） | 洛瑟菈延1@0.5 → 西格莉卡 a11@10 带 `ls_yy_skdeep` |
| 「持续14秒」 | `dur:14`（窗 `[0.5, 14.5]`） | 14.5 **在** / 15.0 **不在**；伤害 4131.660 → 2754.440 |
| 「洛瑟菈切换模态」 | `modeWin:true`（`eventStep` 当拍删窗并记 `windows`） | `modeSwitch@2` 的旁路账 `windows=["ls_yy_skdeep"]`，之后一击不带 |
| 「切换至其他角色」 | **`offOnLeave:"afterEnter"`**（本批新档） | 收件人登场后换绯雪 ⇒ 再回来不带 |
| 「收件人**还没**登场」 | 同上：`_enter` 未置位时，授权者本人留在场上**不算离场** | `延1@0.5 → 洛瑟菈 e21@1 → 洛瑟菈 a21@2 → 西格莉卡 a11@10` 仍带（**布尔档在这里会立刻删窗**） |
| 「处于共鸣模态·声骸时」 | `onlyMode:"声骸"`（开窗门） | 霜渐模态施放延1 ⇒ 这条不建（`ls_yy_gndeep` 照旧在） |

> 为什么必须是新档而不是布尔 `true`：`forNext` 窗在**触发当拍**就把 `forChr` 记成下一位；
> 布尔档的判据是「收件人必须一直在场」⇒ 只要延1 之后洛瑟菈还有自己的行，窗当场被删
> （本仓 5 张 `ms*` 卡与 3 张新卡的形状全是这样）。

---

## 3. ③ a11 / a41 的伤害类型随模态

原文两处逐字同构：

- `skill[2]`【遗忘】：「·处于共鸣模态·霜渐时，此次伤害为**普攻伤害**…·处于共鸣模态·**声骸**时，此次伤害为**声骸技能伤害**。」
- `skill[3]`【断舍离】：「洛瑟菈处于共鸣模态·霜渐/共鸣模态·声骸时，此次伤害为**普攻伤害**/**声骸技能伤害**。」

```
DATA_MODS: { chr:"洛瑟菈", when:{ skills:["a11","a41"], mode:"声骸" }, set:{ types:["声骸"] } }
```

- 引擎侧只补一格：`_modMatch` 的 **`when.mode`**（比较 `_modeOf(st)`，与规则侧 `mode` 变量同源，
  没有 `modeSwitch` 行的轴读到的仍是 `ECHO_CONFIG.mode`）。
- `castTypes` **不动**：`a11` 本来就是 `["普攻","声骸"]`，`a41` 是 `["共鸣解放"]` —— 本批只改**伤害类型**。
- 结果（C673 ⑤，`types` 直接读 `hits[].detail.types`）：声骸模态 a11/a41 = `["声骸"]`，霜渐模态 = `["普攻"]`；
  声骸模态下 a41 带 `ls_c2_skl` + `ls_gy_skl` + `ls_jiao_cdm`（改前结构性看不见），伤害 22,936.930 vs
  同串行霜渐模态 18,483.286。

---

## 4. 归因（D40③：前后逐行表 + Σ逐行 = Δ累计 + 反向）

### 4.1 数值变动（4 张卡）

| 卡 | 变动 | 归因 |
|---|---|---|
| `rotation/洛瑟菈@c3` | `effTotal` **2003.565 → 1113.092**（−890.473；累计 124,486 **不动**） | a21 之前的 e21 附加（1 层霜渐，基准 1113.092）不再吃 2 链 +80%：`0.8 × 1113.092 = 890.474` ✔ 逐位 |
| `rotation/洛瑟菈@c6` | 同上（2003.565 → 1113.092） | 同上 |
| `rotation/洛瑟菈@c3.msKeep` / `.msSame` | `effTotal` **8431.330 → 7540.857**（−890.473；累计不动） | **同一个附加点**（Δ 完全同值） |
| `rotation/洛瑟菈@c3.msSwitch` | `effTotal` **5165.314 → 4274.840**（−890.474） | 同上 |
| `rotation/洛瑟菈@c3.msSklKeep` | 累计 **96,392 → 119,506（+23,113.817）** | 蒙太奇声骸半边 +50%：西格莉卡两击各 **×1.378787901**（= 技能加深桶 `1.32 → 1.82`，+0.50 恰为该条），Δ 11,556.909 ×2 = **23,113.818** = Δ累计（残差 1e-9） |

### 4.2 纯账本（6 张卡 + `panel/洛瑟菈`）

`case/洛瑟菈/{a41,e21,变11}` 各 7 档里「链 2 起」的行少一条 `ls_c2_gndeep`；
`rotation/洛瑟菈@c3.msSklCut` 少 `ls_c2_skl`；`panel/洛瑟菈` 的 13 处 `cases[].rows[].buffIds` 同步 ——
**伤害/倍率/累计一位未动**（`baseline-run` 的漂移说明逐行写着「数字可能一位没动」）。

### 4.3 反向自证（C673 ⑥，四发，全部逐位还原）

| 发 | 改坏处 | 期望 | 实测 |
|---|---|---|---|
| R1 | 删 `stack.c2eff.buff[ls_c2_gndeep].if` | 切模态后 2 链**复活** | 切回后 `ls_c2_gndeep` **在** ✔（还原后不在） |
| R2 | `a41` 规则的 `keepAt` 改 `'-99'` | 退出追忆后不再保留 | 退出后一击 **不带** ✔ |
| R3 | `ls_yy_skdeep.offOnLeave` 退回布尔 `true` | 收件人登场前的授权者行把窗删掉 | 西格莉卡 a11@10 **不带** ✔ |
| R4 | 摘 `DATA_MODS` 的 `when.mode` | 霜渐模态也变声骸类型 | `types=["声骸"]` ✔（还原后 `["普攻"]`） |

---

## 5. 闸（逐条真实输出）

| 闸 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **全部通过 (669 项)**，exit 0（668 + C673） |
| `node _scripts\baseline-run.mjs` | **1214/1214 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜8011 ms；闸0 = 60 角色卡 / **388 轴卡（预设 4）** / 单技能 296 / 对比 181 / 注入 288 / exempt 1；闸1b `plan_jin 1,091,341` / `plan_zanfei 2,319,469` 三处逐字；闸2 反向自证 19/19 |
| `node _scripts\schema-check.mjs` | **结构契约通过**，exit 0；**H=0**（S0~S5 全 0），W = **S3 72 / S4 1**（与本批前一致，未新增告警） |
| `node _scripts\migrate-fingerprint.mjs` | **4156 行 / 差异 0**，exit 0（内部 legacy on/off 等价） |
| `--vs-archive <主库 evcov-final 档>` | **4156 行逐行比对：差异 6 行 / 硬失败 6**，全部在 **洛瑟菈 链 3 / 链 6**、全部是「少一条 `ls_c2_gndeep` 的账本」、**每轴累计逐位相同**（21080.519811544335 = / 66514.24002304152 =）⇒ 有意差异（纯账本），待集成时拍新档 |
| `node _scripts\phase-fields.mjs` | exit 0；**445 条 rules / 22 档位**（444 → 445 = 新增 a41 那条）；**现存规则踩点 0 条** |

> ⚠ 本克隆里没有 `_backup\`（`.gitignore` 掉），`--vs-archive` 用的是**主库**
> `C:\002START\鸣潮伤害模拟器2\_backup\evcov-final\post\fp-archive-evcov-final.json`（tag `evcov-final`、git `10e9fea`、235 段 / 4156 行）。

---

## 6. 按测试纪律的改口（判据一律不放宽）

| 编号 | 改口内容 | 理由 |
|---|---|---|
| **C671 ①④⑥⑦** | 形状从 `res.c2win(init1)/stack.c2win(decay none)/resGate` 换成 `recall/keepAt/c2eff + stack.c2eff.buff[].if`；「2 链存续」从读 `mech.c2win` 换成读 `mech.recall/keepAt`；反向第四发从「摘 `resGate`」换成「摘 `buff[].if`」 | 状态机换了载体（静态 `resGate` 只能管开窗、管不了到点），**判据强度不降**：`if` 里同时钉住链门、模态、追忆/保留两句 |
| **C671 ②** | `own` 臂补一发 a41（让容器在 `stackStep` 里把窗写出来） | `stackStep` 每事件重写，窗在「状态改变后的下一个事件」才落表；**伤害侧无滞后**（下一击前已就位） |
| **C667 ①** | `ls_c2_gndeep/ls_c2_skl` 的 `modeWin` 断言改成「静态表 0 条 + stack 侧 id/zone/if 三件逐字」 | 两条已搬家；新判据更强（静态表若残留一条 = 双算，直接判红） |
| **C30** | `forNext` 条目 37 → **38** | +`ls_yy_skdeep`（原文逐字「下一个登场角色」），条数只钉规模不被悄悄改小 |
| **C196** | 轴里先放一发 a21（历历在目），并补「声骸模态下 2 链霜渐半边不在」 | 2 链要追忆了；「模态二选一」的判据一字未改，还多了两向 |
| **C323** | 2 链那一臂改用**洛瑟菈自己的** `e21` 作霜渐来源，分母 = 同轴**链 1**（不是链 0） | a21 会给 4 层胶卷 ⇒ 回路 ③（队友附加霜渐消耗胶卷追加 2 次）污染层数（实测 ×8.55）；链 1 起才有 `ls_c1_crit`，「直伤一位不动」才干净。**60% 与「声骸两条都不给」两臂逐位同旧值**（1.6 / 1.0） |
| **C477** | 登记项 `["洛瑟菈",0,2]` → `["洛瑟菈",3,2]` | 规则 ①（a21）不再自称「2 链」；新的自称点是规则 ④（a41 退出追忆 ⇒ 保留 30 秒），它的链门在 `stack.c2eff.buff[].if` 的 `chain >= 2`（同一句话的唯一出处） |
| **C515 ①** | 「全库 4 条 `resGate`」→ **2 条**（xlls 两半，逐条点名） | 2 链两条不再走 `resGate`（走 `if`）；仍是精确清单 |
| **C672 ④** | 旧轴 fixture 重录 3 → **5** 段（洛瑟菈 @3/@6 加进来） | 两条轴**纯账本**漂移（累计/行数逐位相同）；判据形状不变：`fpFrom ≠ fpTo`、当前值恰等于重录值、其余 232 段严格相等 |

---

## 7. 边界与未做（照实登记）

1. **`a21`（历历在目）本体也是「随模态变伤害类型」**（`skill[3]` 同一段：「·处于共鸣模态·霜渐时，此次伤害为普攻伤害。
   ·处于共鸣模态·声骸时，此次伤害为声骸技能伤害」）—— 派单只点名 a11/a41，本批**未做**；`a21` 在数据里仍是普攻类型。
   要补只需在 `DATA_MODS` 那条的 `skills` 加 `"a21"`（机制已通用）。
2. **「追忆状态」只承载 2 链的存续**：原文里追忆还改写了普攻/闪避反击/空中攻击/变奏技能（替换为溯念留形/追忆/硬切），
   那些**本来就没有状态门**（技能是数据里的独立 code，由轴行自己选），本批不动。
3. **模态无关的 2 链「40% 声骸技能加成」仍按 `zone:"skill"`**（增伤区），与蒙太奇声骸半边的 `zone:"skilldeep"`（加深区）
   分属两个桶 —— 按术语约定「加成→增伤区、加深→加深区」，**不是**双算；两张卡的数字差可验证（`msSklKeep` ×1.3788 只来自
   加深桶 +0.50）。
4. **`c2eff` 是「容器」而不是可操作资源**：值为 1 是契约，轴里填它只会让两条窗凭空消失（a21 会复位）。
5. 蒙太奇声骸半边是 `forNext` ⇒ **单角色轴结构性 0**（没有下一位登场者）；成对轴因此带队友面板（`extraPanels`）。
6. `--vs-archive` 的 6 行有意差异（洛瑟菈 @3/@6 纯账本）需要集成任务**拍新档**；本 lane 不建 `_backup`。
7. 未跑 `verify-all`、两档串行、`domtest`；未构建 `ui-v2/dist`（派单明确不做）。

---

## 8. 文件与提交

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | **+22/−3**：`_modMatch` 的 `when.mode`、`TL.offOnLeaveStep` 的 `"afterEnter"` 档（含注释） |
| `data\机制-状态.js` | **+66/−24**：`res.recall` / `res.keepAt` / `res.c2eff`、`stack.c2eff`（含两条窗）、规则 ① 的 set、规则 ④b（a41）、规则 ⑤ 的 set |
| `data\增益-BUFFS.js` | **+21/−16**：两条 2 链移出静态表（注释交代搬家理由与「不许再补」）+ 新增 `ls_yy_skdeep` |
| `data\机制-修正.js` | **+21/−0**：洛瑟菈 `a11/a41` 的 `set.types`（`when.mode`） |
| `_scripts\test-engine.mjs` | **+389/−80**：C673（六组）；C671/C667/C30/C196/C323/C477/C515/C672 改口 |
| `_scripts\baseline-gen.mjs` | **+75/−0**：三组 `rotationExtra`（`lsC2Hold/Exp`、`lsMsWin/Exp`、`lsTypeSh/Sj`） |
| `_scripts\baseline\{cards,rotations,manifest.json,report}` | 重锁 10 张（见 §4）+ 清单与 checklist 头信息；**新卡 6 张**（`洛瑟菈.ls{C2Hold,C2Exp}@c3` / `.ls{MsWin,MsExp}@c0` / `.lsType{Sh,Sj}@c3`） |
| `_scripts\fingerprint\evcov-pre.json` | 重录 5 段（心 ×3 保留 + 洛瑟菈 @3/@6 新增，`fpFrom→fpTo` + cum/rows） |
| `_work\parallel-lane-ls2.md` | 本报告 |

提交（`parallel/ls2`，**显式路径**）：

```
git add -- "鸣潮伤害模拟器.html" "data/机制-状态.js" "data/增益-BUFFS.js" "data/机制-修正.js" \
  "_scripts/test-engine.mjs" "_scripts/baseline-gen.mjs" \
  "_scripts/fingerprint/evcov-pre.json" \
  "_scripts/baseline/cards/洛瑟菈.json" "_scripts/baseline/manifest.json" \
  "_scripts/baseline/rotations/洛瑟菈@c3.json" "_scripts/baseline/rotations/洛瑟菈@c6.json" \
  "_scripts/baseline/rotations/洛瑟菈.msKeep@c3.json" "_scripts/baseline/rotations/洛瑟菈.msSame@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.msSwitch@c3.json" "_scripts/baseline/rotations/洛瑟菈.msSklKeep@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.msSklCut@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.lsC2Hold@c3.json" "_scripts/baseline/rotations/洛瑟菈.lsC2Exp@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.lsMsWin@c0.json" "_scripts/baseline/rotations/洛瑟菈.lsMsExp@c0.json" \
  "_scripts/baseline/rotations/洛瑟菈.lsTypeSh@c3.json" "_scripts/baseline/rotations/洛瑟菈.lsTypeSj@c3.json" \
  "_scripts/baseline/report/manual-checklist.md" \
  "_work/parallel-lane-ls2.md"
```

**未推送（仓库无远程）、未碰主仓库、未构建 dist。**