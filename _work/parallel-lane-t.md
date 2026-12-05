# parallel/t · 绯雪登场位（J-126）＋ 洛瑟菈切模态语义裁定（J-127）＋ C655

> 派单：数字助理 2026-12-05 14:47（并行第四波 lane-t）。
> 工作区：`C:\002START\ww-parallel\lane-t`（独立克隆）｜分支 `parallel/t`｜基线 `36a90cce470a1c53abad5eebb21bdd7b642558ad`。
> **只在本克隆工作**；不跑 `verify-all`／两档 `test-engine`、不构建 `ui-v2/dist`、不碰主仓库。仓库无远程，未推送。

---

## 0. 一句话结论

| 项 | 结论 |
|---|---|
| J-126 绯雪 | 【细雪】四处「**自身为队伍中登场角色时**」从「**绯雪在队**」近似改成「**本拍在场者**」（v583 的 `onfieldChr` 语义）——顺带修掉一条更深的缺陷：这条 30%/60% 加深此前**从未在「附加即结算」的霜冻伤害上生效过**（buff 是 `hit/pre` 写的，只在绯雪自己命中时进表）。 |
| J-127 洛瑟菈 | 原文「切换模态时上述效果**提前结束**」= **那两扇 30 秒窗口提前终止**（层数依附窗口 ⇒ 等效清零），**不是**移除【胶卷】/【变焦】的状态定义。模态是**整场前提**（`ECHO_CONFIG[].mode`），轴行与 `rule.on` 都没有切换事件源 ⇒ **结构性不可达**，按派单「缺少事件源时不要猜」**不新建假事件源**，只裁语义 + 钉边界。 |
| 测试 | `test-engine` **650 → 651**（新增固定 **C655**；C323 按事实改口）。 |
| 卡网 | 既有 5 张**纯账本**重锁（数字一位未动）＋ 新增成对轴 `@c0.fxOnfield` / `@c0.fxNotOnfield`；`baseline-run` **1195/1195 · 漂移 0/0 · 闸0 ✓ · 闸1b 逐字 · 闸2 19/19**。 |
| 指纹 | vs wave3 档 4025 行 / **差异 2 行**（绯雪链 3、链 6 第 1 行账本多 `bx_sf_deep`，累计逐位相同）⇒ 内容级登记后 **未登记 0 / 硬失败 0**；新档 `_backup\v596\post\fp-archive-v596.json`，对新档 **差 0**。 |
| 四闸 | `test-engine` 651 ｜ `baseline-run` 1195/1195 ｜ `schema-check` H=0 W73 ｜ `migrate-fingerprint` 4025/差0（＋`phase-fields` PASS）。 |

---

## 1. 原文（逐字，`_scripts\_appfeng-cache\1108.json`）

`skill[6]`【细雪】：

```
队伍中的角色附加【霜渐效应】或【虚湮效应】时，绯雪获得1层【雪锈】。【雪锈】最多可叠加3层，每名角色仅可通过上述方式使绯雪获得1层【雪锈】。绯雪根据持有的【雪锈】层数，获得以下增益，可叠加：
1层【雪锈】：自身为队伍中登场角色时，一定范围内的目标受到【霜冻效应】伤害加深30%。绯雪的暴击伤害提升40%。
2层【雪锈】：自身为队伍中登场角色时，每次自身附加【霜渐效应】时，额外附加一段102%异常倍率的【霜冻效应】伤害。
3层【雪锈】：自身为队伍中登场角色时，一定范围内的目标受到【霜冻效应】伤害额外加深30%。
角色编入队伍时，重置该效果。
```

`mingzuo[2]`（C3）：`持有2层【雪锈】时，自身为队伍中登场角色时，每次自身附加【霜渐效应】时，额外附加的异常倍率提升488%。`
`mingzuo[5]`（C6）：`…「自身为队伍中登场角色时，每次自身附加…」改为「自身为队伍中登场角色时，每次队伍中的角色附加…」／持有3层【雪锈】时，队伍中登场角色一定范围内的目标受到【霜冻效应】的最终伤害提升25%。`

⇒ **四处**（1 层加深 / 2 层额外 102% / 3 层再加深 / C6 final 25%）都带同一前置，且 C6 改写后**仍带**它。

洛瑟菈（`1109.json` `skill[2]`【记忆宫殿】·既视感）：
`处于共鸣模态·霜渐时，获得4层【胶卷】，持续30秒，可叠加4层，持续时间结束清除全部层数。·处于共鸣模态·声骸时，获得1层【变焦】，持续30秒，可叠加1层，持续时间结束清除全部层数。洛瑟菈切换模态时，上述效果提前结束。`

---

## 2. 改前实测（三个后果，探针 `.jxai\tmp\lane-t\probe*.mjs`）

| # | 现象 | 根因 |
|---|---|---|
| ① | 队友附加霜冻那一拍 `boost` **恒 0** | `bx_sf_deep` 写在 `on:"hit", phase:"pre"`（缺省只跑**声明者自己的事件**）⇒ 只有绯雪自己命中时才把窗写进 `buffMap`；霜冻是「附加即结算」，结算发生在**附加者**那一拍 |
| ② | 一旦写过就 `dur:999` 常驻 ⇒ **延奏离场后目标仍吃 30%/60%** | 98 号 `feixue_onfield` 的「按在队近似」：没有任何在场判据 |
| ③ | 2 层起的额外 102%（C3 +488%）**没有前置门** | 规则 ③④ 的 `if` 只有 `res.雪锈 >= 2 && chain<6 / >=6` |

一条实测（改前）：`[绯雪 a01@1, 绯雪 a03@2, 绯雪 延1@3, 洛瑟菈 e21@4, e21@5]` ⇒ t=4/t=5 的霜冻明细 `boost: 0.3`（**她已离场**）、且 `xlls_p5a` 仍在表里 —— 这就是「在队 ≠ 在场」的可见后果。

---

## 3. 改法

### 3.1 引擎（6 处，`鸣潮伤害模拟器.html`）

| # | 位置 | 内容 |
|---|---|---|
| 1 | `Engine.Buff.presenceYes(b, chr, onfieldChr)` | **在场判据唯一出处**。三态：`onfieldChr === undefined`（没有该值：补算 / 面板诊断 / 建状态）⇒ 不卡、退回旧口径；`null` ⇒ 本拍**明确无人**（延奏之后）；归属 = `owner ‖ 实名 chr（通配 "*" 不算）‖ who`（规则 buff 的 `who` = 声明者中文名）。 |
| 2 | `Engine.Damage.hit` 主循环 | 把 `presence` 从「只服务 `scope:onfield\|backstage`」升成**独立判据**；⚠ **只对不带 `scope` 的条目**生效 —— `scope:backstage` 的在场语义方向相反（要求「不在场」），仍由 v583 的 `_onFieldNow` 判。 |
| 3 | `effBoostOf` | 目标侧「效应加深」收集点：逐条过 `presenceYes`，在场者取 `TL._onfieldChr`。 |
| 4 | `effFinalOf` | 「效应最终伤害」收集点：同一判据。 |
| 5 | `_mkBuff` | 补拷 `buff[].presence`（白名单式拷贝漏字段 = 「数据写了、引擎读不到」）。 |
| 6 | `_env` / `_fn` | 新增 `onfield`（本拍在场者原值）与 `onfieldIs(x)`（`chrSame` 判据）；缺省用**内联** `function(){return false}`（`new Function` 在全局作用域，读不到闭包里的 `_noOnfield` —— C364 首跑就是这条报 `_noOnfield is not defined`）。另：`TL._onfieldChr` + `TL.setOnfield()`（由 `runSimulation` 每事件写、结束复位 `undefined`），`Mech.pre/preAny/effectNotice` 的 `_env` 透传 `onfield`。 |

### 3.2 数据（4 处，`data\机制-状态.js`）

- ②（1/3 层加深）：`on:"hit", phase:"pre"` → **`phase:"pre", anyChr:true`**（跨角色、每事件写）+ `buff.presence:"wearer"` + `buff.thisHit:true`。
- ⑤（C6 final 25%）：同上（`chainMin:6`）。
- ③（自身附加的额外 102%）：`if` 加 `onfieldIs(self) &&`。
- ④（C6 队伍附加的额外 102%）：同。
- 头部注释改写（近似 → 已真判）、`DATA_APPROX.feixue_onfield` 收窄成「编入队伍按进场初值」那一半。

### 3.3 时序边界（实测钉住，C655 B 组）

`nowActive` 快照早于 `preAny` ⇒ `thisHit` 只在**同 id 还不在快照里**时补新实例：
- 雪锈 0→1 那一拍的附加结算 **吃 0.3**（首次写入）；
- 同 id 已在快照里 ⇒ 保持上一拍实例（雪锈 2→3 那一拍仍 0.3、下一拍才 0.6）。

与 v509「本击不吃本击附加的层」同族；要改成同拍就绪得动 `nowActive` 的补写语义，另批。

---

## 4. 实测（C655 原文，末行 `全部通过 (651 项)`）

```
PASS C655 绯雪登场位=本拍在场者(v596/J-126:登场/层数/离场/C6/后台/切模态/反向)
A登场 拍1 boost=0/拍2 boost=0.3 比=1.300000 账本=true
｜B层数 3层满拍 boost=0.3/次拍=0.6 额外102%=1
｜C离场 boost=0 额外=0
｜D C6 在场 boost=0.6 final=1.25 / 离场 boost=0 final=1
｜E presence 三态=[true,false,true,false,true]
｜F 直调 墨鹤×1.294 a01×1.294 无值×1.294（backstage true/false）
｜G 切模态 霜渐 juan=4 / 声骸 juan=0·jiao=1 31s juan=0 dur60→4 还原=true
｜H 反向 摘presence 离场 boost 0→0.6／摘thisHit 首次 0.3→0／摘onfieldIs(C6④) 额外明细 0→1／摘C6 presence final 1→1.25
   （还原 {"A":true,"C":true,"sfPresence":true,"sfThisHit":true,"sfIf":true,"finPresence":true}）
```

**「后台命中不误伤」怎么证**：F 组用同一个 `presence:"wearer"` 临时 buff 直调 `Engine.Damage.hit`——
`backstage:true` 的墨鹤（折枝 a11）与普通普攻（a01）在「在场 / 无人 / 没有该值」三态下的比值**逐位相同**
（各 ×1.294；1.294 = `(1+0.5+既有加成)/(1+既有加成)`）⇒ 判据只看「本拍在场的是谁」，不看 `sd.backstage`。
自动命中读 `_onfieldNow`（上一行动行者），所以**绯雪在场时她派生的自动命中照吃**。

---

## 5. 卡网与逐行归因

`node _scripts\baseline-gen.mjs --chars=绯雪 --relock=pending --reason="…"`：

- 既有 **5 张纯账本**重锁：`case/绯雪/{s01,e21,r11}`（链 3/4/5/6）与 `rotation/绯雪@c3/@c6` 第 1 行多 `bx_sf_deep`，
  **数字一位未动**（链 ≥3 时 `res.雪锈.init = 1` ⇒ `res.雪锈 > 0` ⇒ 每拍都写这条目标侧 buff）。
- 新增成对轴：
  - `rotation/绯雪@c0.fxOnfield` = **22,061**：`[a03@0.5, a03@1.5, a03@2.5]` ⇒ boost **0 / 0.3 / 0.3**（雪锈 0→1→2→3，第三拍写 0.6、快照读 0.3）；
  - `rotation/绯雪@c0.fxNotOnfield` = **78,991**：`[绯雪 a03@0.5, 洛瑟菈 e21@1.5, e21@2.5]` ⇒ boost **0 / 0 / 0**
    （**她仍在队但不在场**）—— effTotal 9,873 vs 12,803，差额全部来自霜冻加深。
- `baseline-run`：**1195/1195 通过 · 权威 0 漂移 · 未核 0 漂移 · exempt 1**，闸0 六项相等（60/371/296/179/288/1）、闸1b 三处逐字、闸2 19/19。

⚠ **过程中踩到一次「卡不刷新」**：`--relock=pending` 在 `cum` 未变时不会重写 `effTotal` ⇒ `fxNotOnfield` 保留了
「presence 尚未生效」时的 11,848（实测差 −1,974.688）。处置 = 删该卡重建（`diff-rot.mjs` 复验 `ok=true`）。
**归因：不是引擎问题，是 relock 的更新条件只看整轴累计。** 记在此处，供后续批次参考。

---

## 6. 指纹归因（vs `_backup\wave3\post\fp-archive-wave3.json`，只读主仓库档）

```
结果：60 角色 / 234 段轴 / 4025 行逐行比对 ｜ 差异行 2（登记 0 / 未登记 2） ｜ 硬失败 2
  ✗ 绯雪 · 链 3：差异 1 行｜累计 13809.616840785355 = 13809.616840785355
      ✗ 第 1 行 t=0.5 s01：buffIds [] → [bx_sf_deep]；buffs [] → [绯雪·细雪：目标受到【霜冻效应】伤害加深30%]
  ✗ 绯雪 · 链 6：差异 1 行｜累计 23719.031316580156 = 23719.031316580156
      ✗ 第 1 行 t=0.5 s01：buffIds [] → [bx_sf_deep]；buffs [] → […加深30%]
```

**性质 = 纯账本**（累计逐位相同、该轴不附加霜渐 ⇒ 没有霜冻结算消费者）。用
`--intent-diff _backup\v596\intent-diff-feixue.json` 做**内容级登记**（差集恰等于 `{bx_sf_deep}` + 名称集合 + `cumStrictEq`）：

```
结果：60 角色 / 234 段轴 / 4025 行逐行比对 ｜ 差异行 2（登记 2 / 未登记 0） ｜ 硬失败 0   （exit 0）
```

新档 `_backup\v596\post\fp-archive-v596.json`（tag `v596`，4025 行）；对该档 `--vs-archive` ⇒ **差异 0 / 硬失败 0**。

---

## 7. 洛瑟菈切模态（J-127）：不实现，说明为什么

| 问题 | 结论 |
|---|---|
| 「提前结束」还是「移除」？ | **提前结束** —— 宾语是那两扇 30 秒窗（「持续30秒…持续时间结束清除全部层数」）；层数依附于窗口 ⇒ 窗口终止即层数清零。**不是**移除【胶卷】/【变焦】的状态定义、也不是停掉「在新模态下按历历在目/铭记重新获取」的资格。 |
| 有事件源吗？ | **没有**。模态是**整场前提**：`ECHO_CONFIG[<角色>].mode`（唯一读点 `modeOfChr`）；轴行没有「切换模态」字段；`rule.on` 的合法值里没有模态档（`PHASE_READS` 436 条 rules 0 命中）。 |
| 因此做了什么？ | 判据与**将来落地形状**（切换那一拍把 `juan/jiao` 置 0 并把窗 `end` 提前）写进 `DATA_STATES.洛瑟菈.stack` 上方注释、98 号 §18.2、103 号 B4；C655 **G 组**钉现状边界（键集合只有 `{label,max,dur,decay,note}`、无切换字段、两模态各自成场、31 秒 juan 0、`dur 30→60` 反向 31 秒仍 4）。 |
| 为什么不写一个「切模态」轴行？ | 派单明写「缺少事件源时不要猜」：新造输入字段 = 新语义假设，且会改变指纹/卡网的输入面 —— 属另一件事，要 Wu 裁。 |

---

## 8. 文件级反向自证（三档，逐位还原）

| REV | 坏法 | 哪道闸红 | 还原证据 |
|---|---|---|---|
| A | 摘 `bx_sf_deep.presence` | `C655`（离场 boost 0→**0.6**）＋ `baseline-run`：`rotation/绯雪@c0.fxNotOnfield` 红（在场臂不红） | `机制-状态.js` sha256 `6675EDCE…5EAA73` 逐位还原；`test-engine` 651 / `baseline-run` 1195 复绿 |
| B | 摘规则 ④（C6 队伍附加）的 `onfieldIs(self)` | `C655` 红（额外明细 0→1）；**卡网不红**（链 0 卡不覆盖 C6） | 同上 |
| C | 引擎 `Engine.Buff.presenceYes` 恒 `return true` | `C655` 红 ＋ `baseline-run`：`fxNotOnfield` 红 | `html` sha256 `F13E2EE8…2185D81` 逐位还原；651 / 1195 复绿 |

---

## 9. 四闸原文（最终件）

| 闸 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | `全部通过 (651 项)` / exit 0（650 → 651，+C655；C323 按事实改口） |
| `node _scripts\baseline-run.mjs` | `汇总：1195/1195 通过 ｜ 权威 0 ｜ 未核 0 ｜ exempt 1`；闸0 `60 角色卡 / 371 轴卡（预设 4） / 单技能 296 / 对比 179 / 注入 288 / exempt 1` 与 manifest 六项相等；闸1b 三处逐字；闸2 19/19；`结论：✓ 全绿（退出码 0）` |
| `node _scripts\schema-check.mjs` | `S0~S5 H 0`（W：S3 72 / S4 1，与基线同）；`结论：结构契约通过` / exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\v596\post\fp-archive-v596.json` | `4025 行 ｜ 差异 0（登记 0 / 未登记 0） ｜ 硬失败 0` / exit 0 |
| （附加）`node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`（436 条 rules） |

**未跑**：`verify-all`、两档 `test-engine`、`domtest`（派单划定：本 lane 只跑四闸）；未构建 `ui-v2/dist`、未打 zip。

---

## 10. 仍挂 / 交下一批

1. **3 链「角色编入队伍后 2 秒获得 1 层【雪锈】」**仍按 `res.雪锈.init` 近似（98 号 §9.9 已收窄为这一半）—— 缺「编队 / 恢复意识」事件源。
2. **洛瑟菈切模态**（J-127）：语义已裁、判据已定、形状已写死，等事件源。
3. **同族「登场角色时」近似**：秧秧·玄翎 `yyxl_onfield`、穗穗 `suisui_field`、弗洛洛「不为登场角色时」——`onfieldIs` 现在可用，但它们各有自己的缺口（场地窗口 / 无事件），**本批未动**。
4. `--relock=pending` 的「cum 未变就不重写」行为（见 §5 末尾）——建议后续批次在改「只影响副账」的机制时**删卡重建**或核 `effTotal`。

---

## 11. 材料

- 报告：本文件（`C:\002START\ww-parallel\lane-t\_work\parallel-lane-t.md`）
- 意图登记：`_backup\v596\intent-diff-feixue.json`
- 指纹档：`_backup\v596\post\fp-archive-v596.json`（tag `v596`）
- 日志：`.jxai\tmp\lane-t\{te*,base*,schema*,fp*,pf*,gen*,revA*,revB*,revC*}.txt`
- 探针：`.jxai\tmp\lane-t\{probe1..7,dump-ref,diff-cards,diff-rot}.mjs`
- 112 号 **§7.121**；98 号 §9.9 / §0.2 表 21 行 / §18.2；103 号 B4；`_memory\{MEMORY,WORKLOG}.md`