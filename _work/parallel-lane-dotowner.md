# parallel/dotowner · 异常效应伤害的**逐角色归属账** ⇒ 穗穗 C2「造成对应异常效应伤害后」覆盖 DOT 周期跳伤（**C694**）

> **派单**：数字助理 2026-12-06 09:04。**独立克隆** `C:\002START\ww-parallel\lane-dotowner`、分支 **`parallel/dotowner`**、基线 **`0bd25ed`**。
> **边界（派单明令）**：不构建 `ui-v2/dist`、不跑 `verify-all` 与本项目的「两档」（受限令牌档），不碰主仓库、不推送；跑**五闸**（`test-engine` / `baseline-run` / `schema-check` / `phase-fields` / `migrate-fingerprint`）。
> **本批结论一句话**：归属账建在**目标状态**上（`own`），DOT 的每一跳按它给出 `effOwner`；**单来源可追溯、多来源/无账本/账本对不上不触发并登记**；C2 的效应伤害路改为「只认 `effOwner`」，**伤害数值与既有附加路径一位未动**（`baseline-run` **1237/1237**、指纹 **4233 行·差异 0**）。

---

## 1. 原文与目标

`_scripts\_appfeng-cache\1110.json` → `mingzuo[1]`【霞铺万顷欲流金】（穗穗 C2），逐字：

> **山河水境**内附近队伍中所有角色触发以下效果后，使**触发效果的角色**暴击伤害提升50%，持续30秒：
> ·为目标附加【光噪效应】、【聚爆效应】、【霜渐效应】、【风蚀效应】、【电磁效应】，**或造成对应异常效应伤害**。
> ·**消耗目标【虚湮效应】层数。**
> 队伍中登场角色不处于山河水境内时，该暴击伤害提升效果暂时失效。

本批要接的就是第二句里 **「造成对应异常效应伤害」中的 DOT 周期跳伤那一半**：
DOT 是**挂在目标身上的环境量**（98 号 §33.1），`TL.dotStep` 产出的伤害在 `pushEff` 里只带「**本事件的施放者**」——
用 `evChr` 归属 = 把爆伤发给「这一拍恰好出手的人」（C692 当年只能把 DOT 整支排除，反向臂已证那是误发）。

**目标**：为异常效应伤害建立**可追溯的逐角色归属账**，让 C2 覆盖 DOT，同时**不得把 DOT 误归给当前事件角色**；
**归属不明时保守不触发并登记，不猜**。

---

## 2. 归属账的设计（引擎侧，唯一出处）

### 2.1 账本形态

```js
targetState["风蚀效应"] = { stacks: 2, until: 16, nextTick: 4, __proto__: …, own: { by:"夏空", n:2, split:false } }
```

* `own` 是条目上的**非枚举**属性（`Object.defineProperty(…, enumerable:false)`）⇒ 不进 `stateSnap`、不进指纹行、
  不进任何诊断 JSON（与 `targetState.__offIcd` 同一款处理）。C694 ① 直接钉住 `Object.keys(entry)` 里**没有 `own`**。
* `by` = **唯一施加者**（当前**全部**层数都由他附加）；`split:true` = 多来源；`n` = 记账时刻的层数，
  **读侧还要校验** `n === stacks`（层数被任何未接线的路径改过 ⇒ 归属不明）。

### 2.2 三个写入口 + 一个读口（别处不许再写 `own`）

| 入口 | 位置 | 用途 |
|---|---|---|
| `_effOwnNote(state, name, by, pre)` | `stackAdd` / `_applyTargetStep`（`effect` 与非 `effect` 两条）/ `floorPass` | **附加**：`pre`=变化前层数；`pre===0` 开新账本；`pre>0` 且账本缺失/对不上/已多来源 ⇒ 永久「归属不明」；同一人继续加/减 ⇒ 仍是他的；换人 ⇒ `split` |
| `_effOwnSync(state, name)` | `stateTick`（衰减 / 到期）、`dotTicks`（`tickDelta` / `halveOnTick` 扣层） | **层数原地变化**：只把 `n` 对上；归 0 ⇒ 账本作废 |
| `_effOwnCarry(prev, next)` | `_applyTargetStep` 的 `take` 分支（C693 那条原语） | **部分消耗**：条目被重建时把账本搬过去（单一来源时被拿走的层数只可能来自他；清到 0 则作废） |
| `_effOwnOf(ent)` → `{by, why}` | `TL.dotStep`（**在 `dotTicks` 之前**读）与 C694 | 读口；`by` 空 = 归属不明（`why` = `split` / `none` / `drift` / `merge`，供登记与取证） |

**归属者怎么定**（`_applyTargetStep` 的 `_ownBy`，判据顺序写在代码里）：

1. 声明侧写了 `spec.by` ⇒ 用它（环境补层 `floor` 的「声明者」就是这个）；
2. 没写 ⇒ **声明者自己**（`env.selfCN`）—— 关键：`anyChr` / `preAny` 的规则会在**别人的事件**里跑，
   用事件施放者会把「卜灵的阵补的电磁」「千咲机制补的虚湮」记到队友头上（98 §33.1 的误发根源）；
3. 没有声明者上下文 ⇒ 退回事件施放者；都没有 ⇒ 空串（fail-closed）。

技能自带附加（`TL.applyEffects`，含绯雪改写的霜冻、洛瑟菈胶卷的追加）与「布防消费」那一笔（卡提希娅 C2）
⇒ 归属 = **本次事件施放者**，与既有 `_attachByEff` / `appliedNow` 口径逐字一致。

### 2.3 每一跳怎么交给消费者

`TL.dotStep` → `ownMap[效应名] = {by, why}` → `pushEff(dmg, details, t, chr, "dotStep", ownMap)`
→ `Mech.noteEffDamage(effect, dmg, by, src, own, ownWhy)`（账本记录带 `own`/`ownWhy`；同一 `(效应, src)` 两笔归属不同 ⇒ 并成「不可归属」）
→ **`Mech.effectDamage`** 派发器：`env.effOwner = rec.own || (src !== "dotStep" ? evChr : "")`；
若 `src === "dotStep"` 且 `own` 空 ⇒ **登记**进 `Mech.effOwnMiss()`（`{t, effect, dmg, why}`，每场模拟清零，只读旁路账）。

⇒ 数据侧 C2 的效应伤害路：

```js
on: "effectDamage", anyChr: true, chainMin: 2,
if: "field.山河水境.open && axisVal('ssC2Src') > 0 && effOwner !== ''",
when: { effect: ["光噪效应","聚爆效应","霜渐效应","霜冻效应","风蚀效应","电磁效应"] },
buff: [{ id:"ss_c2_cdm", zone:"cdm", value:0.50, dur:30, scope:"team", who:"穗穗", forChr:["{effOwner}"], … }]
```

* 非 DOT 的效应伤害（附加即结算 / 主动结算 / 引爆 / 震谐响应）`effOwner = evChr` ⇒ **与 C692 逐位一致**；
* DOT 单来源 ⇒ `effOwner` = 施加者；多来源 / 无账本 ⇒ `effOwner` 空 ⇒ **不触发**。

---

## 3. 改了什么（3 个文件）

| 文件 | 行数 | 内容 |
|---|---|---|
| `鸣潮伤害模拟器.html` | **+177 −12** | ① `_effOwnGet/Put/Note/Sync/Carry/Of` 六个函数 + 归属账注释块；② `stackAdd(…, dur, by)` 新增第 8 参并在「满层清零」之后记一笔；③ `stateTick` / `dotTicks` 各加一次 `_effOwnSync`；④ `_applyTargetStep` 新增 `_ownBy`（判据见 §2.2）、`take` 分支 `_effOwnCarry`、`effect` 分支传 `by`、非 `effect` 分支补 `_effOwnNote`；⑤ `floorPass` 传 `cnx`（声明者）；⑥ `applyEffects` / 布防消费两处 `stackAdd` 传 `ev.chr`；⑦ `TL.dotStep` 在 `dotTicks` 之前读 `_effOwnOf`、返回 `own`；⑧ `pushEff(…, src, ownMap)`；⑨ `_noteEffDamage(…, own, ownWhy)` + 归并键差异即不可归属；⑩ `effectDamage` 派发器 `effOwner` + 归属不明登记；⑪ `_fn` 绑定 `effOwner`；⑫ `Mech.effOwnMiss / effOwnMissClear`；⑬ `runSimulation` 每场清零登记簿 |
| `data\机制-状态.js` | **+41 −28** | C2 的 `effectDamage` 规则：`if` 换 `effOwner !== ''`、`forChr` 换 `{effOwner}`、注释与 `why` 同步；`DATA_APPROX.suisui_field` 收窄到**只剩第三句**（name/lack/now/effect/hint/delta + 段头注释） |
| `_scripts\test-engine.mjs` | **+277 −23** | **C694** 十组（新增）；**C692** 改口（③ 从「DOT 负向」改判为「DOT 归施加者、当前事件角色一行都不带」；①的 `forChr` / `if` / 源码锚随新实现更新；⑧ 的 `withAdd` 不再钉 `start`——见 §6 注） |

**没有动**：`data\角色-技能.js`、`data\增益-BUFFS.js`、`_scripts\{schema-check,phase-fields,baseline-gen,migrate-fingerprint}.mjs`、`ui-v2\**`、任何基准卡 JSON。

---

## 4. 生命周期逐项对照派单要求

| 派单要求 | 落点 | 判据（C694 组） |
|---|---|---|
| **单来源** | `own.by` = 唯一施加者，DOT 每跳按它归 | ①（4 跳全归夏空、窗 `[11,41]`）②（夏空自击 `dmg 1546.385 > 1331.551`） |
| **多来源叠层** | 第二个不同任务人附加 ⇒ `split:true` ⇒ 不触发 + 登记 | ③（0 条 + `["风蚀效应","split"]`） |
| **消耗 / 移除** | `take` 搬账本（单来源剩余仍是他的）；`targetClear` / 引爆重建 / 到期 ⇒ 账本随条目作废 | ⑤（2→1 层、仍归夏空、登记 0）；⑧（到期后 0 条） |
| **转化** | 转化把层数搬空 ⇒ 账本作废；转化**那一笔**伤害走 `pushEff`（归属 = 施加者） | ⑥（`[11,41]` 归千咲＝转化后重挂的新账本；菲比@5 带窗＝转化那一笔开过窗；登记 0） |
| **目标切换** | 条目整条随转火删除 ⇒ 账本一起没；新目标重新开账本 | ⑦（归千咲、登记 0）＋ 对照臂（去掉事件行 ⇒ 叠成多来源 ⇒ 0 条 + `split`） |
| **刷新 / 到期** | 同一人再挂 ⇒ 不变成多来源、窗照旧刷新；到期 ⇒ 层数归 0 ⇒ 账本作废 | ⑧（刷新仍 1 条/宽 30/登记 0；到期 0 条、`eff 0`） |
| **归属不明 ⇒ 保守不触发并登记** | `why = split / none / drift / merge` 四类，全部落 `Mech.effOwnMiss()` | ③④（`split` / `none` 各命中；`seed + 补挂` 判 `split`） |

---

## 5. 旧轴逐行归因（pre ↔ post 逐字段对拍）

**做法**：`git worktree add .jxai\tmp\prewt 0bd25ed`，同一支一次性探针（自推导项目根）在两棵树各跑一遍，
对 **15 张含穗穗的轴**输出 `rows[t,chr,sid,dmg,buffIds含C2]` / `effDetail[t,name,dmg]` / `effTotal` / C2 窗 / DOT 记录 / 归属不明簿，逐字段比对。

| 轴 | 行数 | `effTotal` | pre↔post `rows`/`effDetail`/`effTotal` | DOT 跳伤 | 归属 | C2 窗（pre → post） | 带窗行 |
|---|---|---|---|---|---|---|---|
| `穗穗@c0/c1` | 19 / 19 | 2,152.214 | **完全相同** | 0 | — | 无 → 无 | 0 |
| `穗穗@c3/c6` | 19 / 19 | 2,152.214 | **完全相同** | 0 | — | `[9,39] 穗穗` → 同 | 0 |
| `穗穗.feiC2@c1/c3` | 4 / 4 | 0.000 | **完全相同** | 0（光噪已挂但轴内 0 跳） | — | 无 / `[1,31] 菲比` → 同 | 0 |
| **`穗穗.ssEffDmgOn@c3`** | 6 | 2,907.088 | **完全相同** | **4 跳 × 726.771979** | **夏空** | `[1,31] 夏空` → **`[14,44] 夏空`** | **0 / 0** |
| **`穗穗.ssEffDmgOff@c3`** | 6 | 2,907.088 | **完全相同** | **4 跳 × 726.771979** | **夏空** | `[1,31] 夏空` → **`[14,44] 夏空`** | **0 / 0** |
| `穗穗.ssYanlanOn/Off@c3` | 5 / 5 | 484.515 | **完全相同** | 0 | — | `[1,31] 菲比` → 同 | 0 |
| `穗穗.ssCsOn@c0` / `Off@c0` | 5 / 4 | 395.687 | **完全相同** | 0 | — | 无 → 无 | 0 |
| `穗穗.ssFieldOn/Expire/Refresh@c3` | 4 / 3 / 4 | 395.687 | **完全相同** | 0 | — | `[1,31] / [30,60] / [45,75] 穗穗` → 同 | 0 |

**四条读得出来的事实**：

1. **唯一有 DOT 的两张轴**（`ssEffDmgOn/Off@c3`，夏空 `e1` 的风蚀）：4 跳、每跳 **726.771979**，每跳都**发生在守岸人的事件里**，
   账本**全部归夏空**（`effNotes`：`["风蚀效应",726.771979,"守岸人","dotStep","夏空",""]`）；而两臂**没有任何一行**带 `ss_c2_cdm`（夏空在被杀时间内 0 命中）。
2. **一处账本位移（非数字）**：C2 的窗在这两张轴上从 `[1,31]` 变成 `[14,44]` —— 口径是**既有**的「同一 id 复触发 = 后者覆盖（`start` 取最后一次触发拍）」，
   C692 边界 ③ 已登记；因为这些轴没有一行吃这扇窗 ⇒ `baseline-run` / 指纹看不见它（**本报告不隐瞒**：这是账本位移，不是数字位移）。
3. `effOwnMiss` 在**全部旧轴**上 **0 条** ⇒ 旧轴上没有「归属不明」被静默吞掉的形态。
4. 因此 **`baseline-run` 1237/1237 · 漂移 0/0·exempt 1**、**指纹 4233 行 · 差异 0 · 硬失败 0** 不是巧合，
   而是「旧轴上 DOT 的施加者与当前事件角色**从来不是同一个人**、且施加者在窗内 0 命中」的结构结果（D396 意义上的**条件不达**，
   但这次不是「机制没接」，而是「接了之后对旧数字没有影响」——牙齿在 C694/C692 与反向 B 里）。

---

## 6. 反向自证（两发，都逐字节还原）

**A · 引擎侧：摘掉唯一那行记账**

* 改动：`stackAdd` 里的 `_effOwnNote(state, name, by, _preSt);`（只此一行，按字节摘掉）⇒ `own` 永不写。
* 结果：`test-engine` **失败 2 项 / 共 690**（唯一 **C694** + **C692**）；同一现场 `eff 2180.315938` **一位未动**
  —— 即「只丢归属、不改伤害」被同时证明。
* 还原：按 `sha256 A96E3D2A…E77D` / **1,362,193 B** / CRLF **0** 逐位还原 ⇒ `test-engine` **690 全绿**。

**B · 数据侧：把 `forChr` 改回 `{evChr}`（= 旧口径的误发）**

* 结果：`test-engine` **失败 2 项**（C694 + C692）**且 `baseline-run` 1235/1237：红的两张正是
  `rotation/穗穗@c3.ssEffDmgOn` 与 `ssEffDmgOff`** —— 守岸人白吃那 +50%（因它在 t=20 还有命中）。
* 还原：按 `sha256 B3E28D83…D787` / **855,761 B** / CRLF **9,419** 逐位还原 ⇒ `test-engine` **690**、`baseline-run` **1237/1237** 复绿。

> **结论**：这条机制的**风险方向**（误归当前事件角色）被**卡网**抓住；**正确方向**（归施加者）在旧轴上不产生数字
> ⇒ 卡网两臂恒等（会变成 D205 禁止的假闸），所以**不加新卡**，牙齿落在 C694 十组 + C692 ③（D205④ 的分工声明）。

**C694 内建的消费者反向**（内存改数据、逐项还原，见 ⑨）：`forChr → {evChr}` ⇒ 跳伤立刻把爆伤发给**守岸人**（误发）；
摘掉 `if` 里的 `effOwner !== ''` ⇒ 多来源臂照样开窗 ⇒ 「保守不触发」的判据有牙；两步都还原后与基线臂**逐位相同**。

---

## 7. 五闸读数（终态，本 lane 树）

| 闸 | 读数 |
|---|---|
| `node _scripts\test-engine.mjs` | **`全部通过 (690 项)`**（689 → 690 只 +C694；C692 改口 4 处、判据未放宽） |
| `node _scripts\baseline-run.mjs` | **1237/1237 通过 ｜ 权威(verified) 漂移 0 ｜ 未核(pending) 漂移 0 ｜ exempt 1 ｜ `结论：✓ 全绿`**；闸0：60 角色卡 / **411 轴卡（输出轴 407 ＋ 预设 4）** / 296 / 181 / 288 / exempt 1、文件面 **471**；闸1b 三处逐字相等；闸1c verified 140；闸2 19 类 |
| `node _scripts\schema-check.mjs` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**（未新增 H/W） |
| `node _scripts\phase-fields.mjs` | **463 条 rules（通用块 14 条 / 7 个块）／ 53 个已声明角色 ／ 26 个档位 ／ 44 个字段 ／ 踩点 0**、`RESULT: PASS`（与 HEAD 同数：本批不新增规则） |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\dotowner\pre\fp-archive-dotowner-pre.json` | **60 角色 / 236 段轴 / 4233 行 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0**、`结论：✓ 与存档逐行等价`；新档 `_backup\dotowner\post\fp-archive-dotowner.json`（tag **`dotowner`**） |

> pre 档是在 `0bd25ed` 的 `git worktree` 里现跑的（tag `dotowner-pre`），不是拿别批的档凑。
> `_backup` 被 gitignore ⇒ 两个档**只落盘不入库**；跑完 `git worktree remove` 已清。

---

## 8. C694 十组（判据打在生产件上；不抄今天的实测值当期望）

| 组 | 判据要点（相对量 / 结构量） | 本树读数 |
|---|---|---|
| ① 单来源 DOT | 夏空挂风蚀、**事件全是守岸人** ⇒ 窗 `forChr = 夏空`、`[11,41]`；守岸人**一行都不带**；`ssC2Src=0` 0 条；**`effTotal` 与直伤 `cum` 两臂逐位相同**（伤害数值不变）；`Object.keys(entry)` 里没有 `own`（非枚举） | `窗 [11,41] 夏空 / 带窗行 0 / eff 2180.315938 = 2180.315938、cum 1438.934298 = 1438.934298` |
| ② 归属真的落到施加者 | 夏空自己的命中排到跳伤之后 ⇒ 那一击**带** `ss_c2_cdm`、且 `dmg >` Off 臂 | `true / off false、1546.385 > 1331.551` |
| ③ 多来源叠层 | 夏空 + 千咲各加 1 层 ⇒ **0 条** + 登记 `split`；DOT 照常进 `effTotal` | `0 条、[["风蚀效应","split"],…]、eff 5450.790` |
| ④ 没有账本 | `seed.targetState` 直接写层（= 未接线的写层路径）⇒ 0 条 + `none`；先 seed 再由夏空补 ⇒ 判 `split`（**不猜**） | `0 条 + none；0 条 + split` |
| ⑤ 部分消耗 | 单一来源 2 层 → `take 1` → 1 层 ⇒ 仍归夏空、登记 0；对照臂（多来源）不触发 | `1 条 归夏空、2→1 层、登记 0` |
| ⑥ 转化 | 赞妮在队：菲比 z11 光噪 → 立刻结算并转烈阳余烬 ⇒ 结算那一笔归菲比（菲比@5 带窗）；账本被清空 ⇒ 千咲重挂后归千咲（**不是** split） | `窗 [11,41] 千咲、菲比@5 true、登记 0` |
| ⑦ 目标切换 | A 上夏空风蚀 → `switchTarget` → 千咲在 B 上附加 ⇒ 归千咲、登记 0；**去掉事件行** ⇒ 叠成多来源 0 条 + `split` | `1 条 归千咲 / 0 条 + split` |
| ⑧ 负向 / 到期 / 刷新 | 纯直伤 0 条且 `eff 0`；风蚀到期后（t=17/25）0 条 0 效应伤害；同一人再挂 ⇒ 1 条、宽 30、登记 0 | `0/eff 0；0/eff 0；1 条 宽 30 登记 0` |
| ⑨ 反向 | `forChr→{evChr}` ⇒ 归**守岸人**（误发）；摘 `effOwner !== ''` ⇒ 多来源也开窗；还原后与基线臂逐位相同 + 规则文本还原 | `守岸人 / 1 条 / 逐位 true、[true,true]` |
| ⑩ 两条路并存 | 全规则（附加 + DOT）⇒ 窗仍归**夏空**（附加那条开窗、DOT 顶到末跳 +30） | `1 条 归夏空、[11,41]` |
| 源码锚 | 10 条正则（`_effOwnOf/Note`、`own` 非枚举、`_effOwnSync` ≥2、`_effOwnCarry(take)`、`stackAdd(…by)`、`pushEff(…ownMap)`、`, "dotStep", _dot.own)` 恰 1 处、`noteEffDamage(…, own`、`effOwner=env.effOwner`、`effMiss` 两件、派发器登记行）+ 数据侧 `forChr`/`if` | `true` |

**C692 改口 4 处（判据只收紧、不放宽）**：

1. ① 的 `forChr` 断言：`{evChr}` → **`{effOwner}`**；`if` 断言：`effSrc !== 'dotStep'` → **`effOwner !== ''`**；
2. ① 的源码锚：`pushEff(dmg, details, t, chr, src, ownMap)` / `, "dotStep", _dot.own)` 恰 1 处 / `noteEffDamage(pe, dmg, chr, src||"pushEff",` / `effOwner=env.effOwner` / `effOwner: String(rec.own||"")`；
3. ③ 从「DOT 负向（0 条）」**改判**为「DOT 归**夏空**、守岸人一行不带、窗 `[14,44]`」，反向仍是「改回 `{evChr}` ⇒ 守岸人」（**牙齿照旧**）；
4. ⑧ 的 `withAdd` 不再钉 `start`（原因：附加那条会在 t=1 开窗，DOT 第 4 跳在事件 14 **覆盖**它 —— 见 §5 第 2 条；`forChr` 与 `end > 31` 两条判据保留）。

---

## 9. 边界与登记（照实，不猜）

1. **多来源叠层**（≥2 人各叠一部分）⇒ 归属不明 ⇒ **不触发并登记**（原文没给份额口径；每跳是合层层数的函数，拆不出份额）。
   方向 = 可能低估，但**绝不误发**。
2. **引爆 / 主动结算**的归属仍是「本事件施放者」（结构性 = 谁把它打出来），与 C692 口径一致；本批不改它们。
3. **没有账本**的层数（`seed.targetState`、`_doBurst.remove` 重建条目后剩下的层、任何绕过 `stackAdd`/`_applyTargetStep` 的直接写层）
   ⇒ 归属不明（fail-closed：只登记不猜）。
4. DOT 那一跳的**伤害数值**仍按合层层数算 —— 本批只改归属（A 反向里 `effTotal` 逐位相同即证据）。
5. 同一 id 的三条 C2 触发源**共用一扇窗**、复触发**覆盖**（C692 边界 ③ 照旧；§5 第 2 条给了它在本批的实例）。
6. 数据侧 `take` 只认 `hit` 档（C693 已登记）⇒ 轴级事件取不走层数，账本也就不会被它们改（一致）。

**近似账本**：`DATA_APPROX` **+0 / −0**（仍 **28 / wired 13**）；`suisui_field` **收窄到只剩一句**（C2 第三句「离场暂时失效」），
条目**不删**、`wired:false` 仍是登记项；98 号 §0.2 第 22 行 / §9.10 / §33.1 已同步改写，新增 **§67**。

---

## 10. 下一批入口

1. **C2 第三句**「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果**暂时失效**」—— 需要**位置 / 离场语义**（引擎没有位置概念）；
   现在还是「场地关掉后增益走完自己的 30 秒 ⇒ 最多高估」。
2. 若将来要「多来源按份额归属」，需要**原文口径**（谁占几成）—— 今天没有，按「不猜」登记。
3. `_doBurst.remove` 之后的剩余层数若要保留归属，需要在那条分支里补一次 `_effOwnCarry`（本批刻意不做：会动到引爆族，属另一批）。

---

## 11. 复现命令（全部在本 lane 树根）

```powershell
node _scripts\test-engine.mjs
node _scripts\baseline-run.mjs
node _scripts\schema-check.mjs
node _scripts\phase-fields.mjs
git worktree add .jxai\tmp\prewt 0bd25ed
node .jxai\tmp\prewt\_scripts\migrate-fingerprint.mjs --archive-out _backup\dotowner\pre\fp-archive-dotowner-pre.json --archive-tag=dotowner-pre
node _scripts\migrate-fingerprint.mjs --vs-archive _backup\dotowner\pre\fp-archive-dotowner-pre.json --archive-out _backup\dotowner\post\fp-archive-dotowner.json --archive-tag=dotowner
git worktree remove .jxai\tmp\prewt --force
```