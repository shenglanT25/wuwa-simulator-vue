# parallel/x · 基础 10 层与剩余证据项只读核查

- 工作区：`C:\002START\ww-parallel\lane-x`
- 分支：`parallel/x`
- 基线 HEAD：`36a90cce470a1c53abad5eebb21bdd7b642558ad`
- 核查方式：只读源码、本地官方缓存、机制交流 98/112 号、既有 lane 报告与公开 Wiki；未改生产件、未提交、未跑 `verify-all`。
- 外部限制：Fandom 不再重试；`wutheringwaves.wiki.gg` 的 Spectro Frazzle / Frostbane 页返回 HTTP 401；坎特蕾拉 `wuthering.wiki` 页可正常访问。

## 0. 证据等级

| 等级 | 含义 |
|---|---|
| A | 官方文本/本地 `_scripts\_appfeng-cache` 原文，或生产代码可直接证明的事实 |
| B | 可访问的公开 Wiki、项目内记录的实测/探针结果 |
| C | 项目推定、玩家默认、社区口径，不能写成官方常数 |

## 1. 结论先行

| 项 | 结论 | 证据等级 | 可执行处置 |
|---|---|---|---|
| ① 基础 10 层 | **官方无明文**；项目内有“无穗穗叠到 10、有穗穗叠到 12”的记录，但这是项目实测/一致性证据，不是独立游戏实测。10 只能保留为显式项目近似 | A+B/C | 保留 10 就销账并删死字段；要开关就真正接进 `effectMaxStacks()`，并同时修菲比 C1 |
| ① `DATA_APPROX` | `eff_base_layer` 当前 `wired:false`，全库无 `approx('eff_base_layer')` 读者，**开关不控数**；`shuangfrost.baseCap` 也是无读者死字段 | A | 二选一：真实接线或降级为纯登记；不得继续显示为可切换近似 |
| ② J-115b | 引擎代施延1由 `duetOnSwitch()` 在模拟运行时才生成，早于它的 `expandAuto()` 静态展开看不到该事件，故雷痕不会派发 | A | 在 `sw.extra` 分支用真实 `_hadDuet` 调同一 auto 排程器；不要继续补静态轴级猜门 |
| ③ J-119b | `a12` 是独立技能条；`onlySkills:["a11"]` 精确匹配技能码，**不会**覆盖 `a12`。当前折枝无任何 a11-only 条目，旧 `zhe_c5_mh` 已删 | A | 保持现状；未来“墨鹤全体增益”须同时覆盖 a11/a12 或改用 type/cast/coop 判据 |
| ④ J-124 | 官方缓存与公开 Wiki 的 `14.54%*21` 属于**解放水母 `a41/mq1`**；`a23` 原文只写“3 次协同攻击”，没有单段倍率。`a23c=14.54` 是玩家默认/借用值 | A+B | 保留可手填与显式标注；不得改称官方值 |
| ⑤ `xlls_p5c` | **应补** `forNext:true` + `requireSkill:"变*"`。当前只有 `scope:"onfield"`，受益面和起算时刻都不符合“下一个变奏技能登场” | A | 数据侧最小改动；与 `bbfs_p5b`、`ygyczy_p5_next` 同构 |
| ⑥ 剩余欠账 | 13 条老通配仍准确；J-87/J-89 仍开；另有 **1 条台账外真数值欠账**：菲比 C1 写死 10 且绕过 `stackAdd` | A | 见 §7.3；建议新登记并优先修 |

## 2. ① 光噪/霜冻基础 10 层与开关接线

### 2.1 官方原文能证明什么

本地官方缓存 `_scripts\_appfeng-cache\1506.json`（菲比）只给出“附加 1/5/8 层”“提升至目标可附加层数的上限”等措辞；`1108.json`（绯雪）只写“按照目标当前【霜冻效应】上限层数结算”，并出现“不低于 10 层”的霜结门槛。**两者都没有给出光噪/霜冻的基础最大层数 = 10。**

`data\声骸-套装.js` 的“此间永驻之光”原文引用“存在 10 层【光噪效应】”，这是**条件门槛**，不是“基础上限”定义。

项目报告 `机制交流\74-机制欠账批报告.md` §5.2 记录：

- 菲比 `z11 ×12` 附加，无穗穗 → 10 层；
- 有穗穗 → 12 层（上限 13）；
- 再叠千咲 → 上限 16。

这能证明项目模型内部一致，且与社区常见口径一致，但**不是独立的游戏内实测报告**。因此证据等级应写 B/C，不能写 A。

### 2.2 当前真正读点

- `data\枚举-效应.js`：`DATA_EFFECT_MECH["光噪效应"].maxStacks = 10`；`DATA_EFFECT_MECH["霜冻效应"].maxStacks = 10`。
- `鸣潮伤害模拟器.html:14446`：`effectMaxStacks()` 读 `EFFECT_MECH[name].maxStacks`，再叠加 `effCap` 来源。
- `DATA_EFFECT_PARAMS.shuangfrost.baseCap = 10` 只在 `data\枚举-效应.js` 声明，**全库无读者**；真正生效的是 `DATA_EFFECT_MECH["霜冻效应"].maxStacks`。

### 2.3 开关是否接线

`data\机制-状态.js:7882` 的 `eff_base_layer`：

- `def:true`；
- `wired:false`；
- `delta:"0（登记项…）"`。

全库检索只有声明处与文档提及，没有任何 `approx('eff_base_layer')` / `approxV('eff_base_layer')` 读者。结论：**当前开关不接线，勾选/取消不会改变数字。**

### 2.4 建议

1. 若保留 10：把该项改成“已接受项目值”，从可切换近似清单移除或明确 `wired:false` 为纯登记；删除 `shuangfrost.baseCap` 死字段，避免两个 10 并存。
2. 若要保留开关：在 `effectMaxStacks()` 内增加基础层数读取口，仅对“光噪效应/霜冻效应”应用 `approxOn('eff_base_layer') ? 10 : 1`，然后把 `wired` 改 true。
3. 无论选哪条，都必须同时修 §7.3 的菲比 C1；否则动态上限仍会被写死 10 吃掉。

## 3. ② J-115b：引擎代施延1为何看不到同奏门

### 3.1 时序根因

1. `runSimulation()` 先执行 `const fullAxis = expandAuto(_axisPlay)`（`鸣潮伤害模拟器.html:9549`）。
2. `expandAuto()` 只遍历原始手写轴 `base`，`auto.gate` 在 `html:8233` 检查“本角色此前 within 秒内施放 afterSkill，且期间没有别的角色轴行”。
3. 同奏切人发生在模拟主循环：`duetOnSwitch()` 发现持有者离场后，生成 `sw.extra = {chr: 锁暝, skill: 延1}`（`html:9415` 附近）。
4. 主循环在 `html:11523` 的 `if (sw.extra)` 里直接处理这次代施延1；它**从来没有进入 `base`，也没有再调用 `expandAuto()`**。

所以 J-115b 不是“gate 判错”，而是**引擎代施事件结构性绕过了整个静态 auto 展开**。

### 3.2 最小正确修法

在现有 `sw.extra` 分支做运行时接线，不再扩展静态 `auto.gate`：

1. 进入分支时 `_hadDuet` 已在本事件开头捕获（`html:9415`），它就是“锁暝是否在同奏未过期时被切走”的真值。
2. 若 `_hadDuet && _sd2.auto && _sd2.auto.summon`，调用与 `expandAuto()` 共用的 auto 排程函数，显式传 `gateSatisfied:true`，用当前时刻后的真实事件作 triggers。
3. 将生成的雷痕事件并入按时间排序的运行时队列；不要直接 `push` 到 `fullAxis` 尾部，否则会破坏时序。
4. 手动延1仍走静态 `expandAuto()`，`duetOnSwitch()` 已避免同刻重复代施，因此不会双派。

约 30–50 行的小重构：抽 `expandAutoEvent()`、加运行时队列/合并点。比继续加“猜同奏”的静态条件更小，也更可靠。

### 3.3 必补验收

- 锁暝 `r01@1` → 心 `变1@2`（轴面无锁暝延1）→ 心连续命中：应派发最多 6 道雷痕。
- 同轴删 `r01`：0 道。
- `r01` 后先切第三人再切心：0 道（同奏已消耗）。
- 手动延1臂仍保持原 C633 行为，且不得与代施臂重复派发。

## 4. ③ J-119b：折枝 `a12` 独立技能条的 `onlySkills` / 乘区口径

### 4.1 当前技能条

`data\角色-技能.js`：

- `a11`：墨鹤，`mult:65.21`，`type:"普攻"`，`castTypes:["共鸣解放"]`，`coop:true`，`backstage:true`。
- `a12`：额外墨鹤，`mult:91.294`，`type:"普攻"`，`castTypes:["共鸣解放"]`，`coop:true`，`backstage:true`，`summonedBy:"r1"`。
- `r1.auto.extra`：5 链起每 3 只基础墨鹤额外派发 1 只 `a12`。

### 4.2 `onlySkills` 的精确语义

`鸣潮伤害模拟器.html:7700`：

```js
if (b.onlySkills && b.onlySkills.indexOf(sid) < 0) continue;
```

这是**技能码精确匹配**，不会按 `sname`、`group`、`type` 或“都是墨鹤”自动扩展。

因此：

- `onlySkills:["a11"]` 的条目只放大基础墨鹤，**不会**放大 `a12`。
- 当前全库没有任何折枝条目用 `onlySkills:["a11"]` 或 `onlySkills:["a12"]`；旧 `zhe_c5_mh` 已删除，现为注释。
- 泛型“普攻伤害”“共鸣解放伤害”“协同攻击伤害”条目会按 `type` / `castTypes` / `coop` 命中 `a12`，与 `a11` 同乘区。
- `a12` 作为独立命中，会被 `onCoopHit`、概率窗、今汐协同桶等逐击消费者看到，这是 J-119 想要的效果。

### 4.3 处置

- **不需要**给 `a12` 再补一条“继承 a11 全部 onlySkills”的通用机制；那会把技能码白名单语义弄乱。
- 未来若新增“墨鹤伤害提升”类条目，必须明确：
  - 只基础墨鹤：`onlySkills:["a11"]`；
  - 全部墨鹤：`onlySkills:["a11","a12"]`；
  - 或按原文使用 `type:"普攻"` / `onlyCoop` 等泛型判据。
- 旧 `+46.67%` 折算项绝不能恢复，否则 `a12` 会被二次放大。

## 5. ④ J-124：坎特蕾拉 `a23` 单段 14.54% 的公开证据状态

### 5.1 已确认的官方数据

本地官方缓存 `_scripts\_appfeng-cache\1607.json`：

- `skill[3].skillInfo[1].array[9] = "14.54%*21"`；
- 对应共鸣解放【陷溺】的【弥漫】织梦水母，即生产件 `a41` 召唤的 `mq1`。

公开 Wiki `https://wuthering.wiki/character_1607.html` 同样列出：

- `Diffusion DMG`：Lv10 `14.54%*21`；
- `Phantom Sting Stage 3 DMG`：Lv10 `64.62%*4`；
- Forte Circuit 只写“第三段触发 3 次 Coordinated Attacks”，**没有给这 3 次协同的单段倍率**。

### 5.2 结论

- `14.54%` 是**公开官方值，但属于解放水母 `a41/mq1`**。
- `a23c` 的 `14.54%` 是项目把这值借来当玩家默认，**没有公开官方单段证据**。
- 当前 `a23c.desc` 已明确写“玩家默认值，可手填；暂无公开资料确认官方单段倍率”，处理正确。
- 建议保持默认值与手填入口，继续标注 C 级证据；不要将其升级为官方常数。

## 6. ⑤ `xlls_p5c` 是否应补 `requireSkill`

### 6.1 原文

`data\声骸-套装.js` 的 `xlls.p5`：

> 角色施放延奏技能时，将清除【落雪】效果，使**下一个变奏技能登场的角色**冷凝伤害提升25%，持续15秒。

### 6.2 当前实现

`data\增益-BUFFS.js:347`：

```js
{ id:"xlls_p5c", chr:"*", fromSet:"xlls", wear:true,
  resGate:{ res:"落雪", min:1 }, skill:"延1", dur:15,
  zone:"elem", elemType:"冷凝", value:0.25,
  name:"雪落无声之愿5件套·【落雪】延奏后下一位登场冷凝+25%",
  who:"套装", scope:"onfield" }
```

缺少 `forNext:true` 与 `requireSkill:"变*"`。当前 `scope:"onfield"` 只排除后台伤害，**不把收件人锁到下一位**，因此窗口内其他前台角色也可能吃到。

### 6.3 最小修法

```js
{ id:"xlls_p5c", chr:"*", fromSet:"xlls", wear:true,
  resGate:{ res:"落雪", min:1 }, skill:"延1", dur:15,
  zone:"elem", elemType:"冷凝", value:0.25,
  forNext:true, requireSkill:"变*",
  name:"雪落无声之愿5件套·【落雪】延奏后下一个变奏登场冷凝+25%",
  who:"套装", scope:"onfield" }
```

- `forNext:true`：收件人 = 往后第一条不同角色。
- `requireSkill:"变*"`：该角色必须先以变奏技能登场，普通上场行不得提前吃窗；窗口从变奏行起算。
- `scope:"onfield"` 可保留；`forNext` 已把角色锁死。

注意：当前 `nextEventOf()` 只扫描手写轴行，引擎代施变奏不在其中。若后续要支持“同奏代施变奏”作为 xlls 的登场事件，需要另补运行时前瞻；本项先按现有 J-47 原语收口。

## 7. ⑥ 剩余 13 条老通配、J-87/J-89 与台账外真欠账

### 7.1 13 条老通配：当前仍准确

对当前 `DATA_BUFFS` 实算：`chr:"*" + fromSet` 共 30 条，17 条已有 `wear:true`，13 条仍无。13 条均为自身型，命中遍已有 `selfSetOnly()` 本人套装门，欠的是**触发遍 `wear:true`**。

#### 7 条无条件常驻（先只补 `wear:true`）

| 套装 | id | 效果 |
|---|---|---|
| `ylhc` | `ylhc_p2` | ER +10% |
| `wjltzy` | `wjltzy_p2` | ER +10% |
| `wjltzy` | `wjltzy_p5a` | 攻击 +15% |
| `wjltzy` | `wjltzy_p5b` | ER≥250% 全属性 +30% |
| `lljdzx` | `lljdzx_p2` | 共鸣技能伤害 +12% |
| `qingyun` | `qingyun_p2` | ER +10% |
| `gtgzzq` | `gtgzzq_p2` | ER +10% |

#### 6 条触发窗（补 `wear:true + {chr}`，先量双穿戴者串窗）

| 套装 | id | 效果 |
|---|---|---|
| `lljdzx` | `lljdzx_p5a` | 共鸣技能后冷凝 +22.5%，15s |
| `lljdzx` | `lljdzx_p5b` | 共鸣解放后共鸣技能 +36%，5s |
| `thyyzy` | `thyyzy_p5a` | 声骸技能暴击 +20%，5s |
| `thyyzy` | `thyyzy_p5b` | 声骸技能后气动 +15%，5s |
| `ydrgzl` | `ydrgzl_p5a` | 命中风蚀目标后暴击 +10%，10s |
| `ydrgzl` | `ydrgzl_p5b` | 命中风蚀目标后气动 +30%，10s |

### 7.2 J-87 / J-89 仍开

- **J-87**：伤害侧 `_jxLayersLive` 仍默认等于上限；无谐度破坏时 `state=0` 也吃 cap 层；达妮娅 C6 的标量 +1 可越 cap。C638 只钉现状，没有正例证明“按实际层数计伤”。
- **J-89**：`ningshiFirst` 是队伍级一次性开关，多怪转火不重置；没有“失去意识”事件；凝识仍按整块 30 秒到期。

这两项都已在 112 号登记，不属于“未登记”。

### 7.3 台账外真欠账

#### U-01（真数值欠账，建议新登记）：菲比 C1 仍写死补到 10，且绕过 `stackAdd`

`data\机制-状态.js:3307`：

```js
target: { name: "光噪效应", add: "10 - target.光噪效应", max: 10, dur: 30 }
```

问题有两层：

1. **动态上限丢失**：穗穗/千咲把光噪上限抬到 13/16 时，C1 仍只补到 10。
2. **附加通路丢失**：该 `target` 未写 `effect:true`，`_applyTargetStep()` 走直接写状态分支，不调用 `stackAdd()`，也不会写 `hooks.applied`。因此这条 C1 附加对 `onEffect + realAttach`、赞妮光噪转换/烈阳余烬等下游消费者不可见。

最小修法可复用秧秧 `z51` 的现成写法：

```js
target: { name: "光噪效应", add: 99, effect: true, dur: 30 }
```

由 `stackAdd()` 按 `effectMaxStacks()` 夹到动态上限，并进入真实附加账。若只想先修数值、暂不扩大记账面，则需给 Mech 表达式注入 `effectCap('光噪效应')` 再写 `add: cap - target.光噪效应`，但代码更多。

该项在 lane-q 报告 Q-02 被点到，但 112/98 没有独立 J 号；以正式台账论，仍属**未登记真欠账**。

#### U-02（维护欠账，不是当前数值错）：`shuangfrost.baseCap` 死字段

`DATA_EFFECT_PARAMS.shuangfrost.baseCap = 10` 无读者，真正读点是 `DATA_EFFECT_MECH["霜冻效应"].maxStacks`。建议删除死字段，或把它改成唯一读点；保留两个 10 会让后续调参只改到无效的那一个。

### 7.4 已登记但不属于“未登记真欠账”

- `xlls_p5c` 受益面：J-37 同族已登记，本报告给出精确修法。
- J-115b / J-119b：98 号 §35.4/§35.5 与 lane-d 已登记。
- J-124：98 号 §36.4 已登记。
- J-125：UI 陈旧期望已登记，不是机制数值欠账。
- J-71：四张卡已存在但仍 pending，属于核卡销账，不是机制缺失。

## 8. 建议执行顺序

| 优先级 | 动作 | 理由 |
|---|---|---|
| P0 | 新登记并修 U-01 菲比 C1：`add:99, effect:true`，补动态上限 + 赞妮转换两臂 | 当前确定少算/漏账，且与基础 10 层直接相关 |
| P1 | 修 `xlls_p5c`：`forNext:true + requireSkill:"变*"`，补普通上场负向臂 | 数据侧小改，受益面明确错误 |
| P1 | 处置 `eff_base_layer`：真实接线或降级纯登记；删 `shuangfrost.baseCap` | 避免“看得到开关但不控数” |
| P2 | 修 J-115b：抽 auto 排程函数，在 `sw.extra` 用 `_hadDuet` 运行时展开 | 结构性缺口，静态补丁不可靠 |
| P2 | 13 条老通配分两批补 `wear`，先量双穿戴者 | 数量与清单已确认，可直接排活 |
| P3 | J-87 / J-89 继续按原登记推进 | 已有台账，先补实际层数与多怪/失去意识正例 |

## 9. 本次未做

- 未改任何生产件、测试、基线卡或共享台账。
- 未提交、未推送。
- 未跑 `verify-all`、`test-engine`、`baseline-run`。
- 未调用豆包：本会话“操作电脑”能力未授权，且本地证据已足够完成裁决。

---

## 10. U-01 实现批回执（**v596** · 2026-12-05 · 本会话接管后）

> §0~§9 是**只读核查**（那时一笔生产件都没改）。本节开始是**实现与验收**，改动已提交在 `parallel/x`。

### 10.1 改了什么（生产件 4 处 + 测试 + 基线）

| # | 文件 | 改动 | 依据 |
|---|---|---|---|
| ① | `data\机制-状态.js` | 菲比 rules ⑧（C1）`target`：`{ name:"光噪效应", add:"10 - target.光噪效应", max:10, dur:30 }` → `{ name:"光噪效应", add:99, effect:true, dur:30 }` | 原文「告解状态下…附加【光噪效应】层数提升至**目标可附加层数的上限**」；`99` 只是「远大于任何当前上限」的补层请求，由 `stackAdd` 按 `effectMaxStacks()` 的**动态上限**夹取；`effect:true` 让它进 `appliedEffects` 与逐事件真实附加账 |
| ② | 同文件 `DATA_APPROX.eff_base_layer` | `wired:false`→**`true`**、`hint/delta` 改成开关两向 | 开关原本无读者（98 号 §4.5 登记项） |
| ③ | `data\增益-BUFFS.js` | `xlls_p5c` 补 `forNext:true + requireSkill:"变*"`，显示名改「延奏后下一个**变奏**登场冷凝+25%」 | 原文「使**下一个变奏技能登场**的角色冷凝伤害提升25%」，改前收件人是**穿戴者自己**（`scope:"onfield"` 只排除后台） |
| ④ | `data\枚举-效应.js` | 删 `DATA_EFFECT_PARAMS.shuangfrost.baseCap`（无读者死字段）；注释改为「唯一基础读点 = `effectMaxStacks()`」 | 全库真正生效的是 `DATA_EFFECT_MECH["霜冻效应"].maxStacks`，两个 10 并存 ⇒ 调参只改到无效的那个 |
| ⑤ | `鸣潮伤害模拟器.html` | ①`effectBaseStacks(name,m)`：光噪/霜冻读 `approxOn("eff_base_layer") ? maxStacks : 1`，其它效应仍走 `maxStacks`；`effectMaxStacks`/`effectCapBreakdown` 改用它是唯一读点。②`stackAdd(..., dur)` 加第 7 参（`target` 步可显式传 duration）。③`TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap)`：把赞妮「光噪附加即结算并转烈阳余烬」抽成**单一转换器**，`applyEffects` 与命中内 `target` 步共用。④`_applyTargetStep` 的 `effect:true` 分支在末尾调 `hooks.effectConvert(name)` | 「同一句机制不许两处各写一遍」；`target` 步此前**结构性看不见**赞妮转化 |
| ⑥ | `_scripts\schema-check.mjs` | S5：`shuangfrost.baseCap` 从「必须项」改成**禁止项**（出现即硬错） | ④ 的数据契约 |
| ⑦ | `_scripts\test-engine.mjs` | 新增 **C659**（五组）；改口 5 条既有断言（C30 条数 36→**37**、C434 wired 15→**16**、C442 结构指纹按实测重录、C545 `pushEff(` 10→**11**、C645/C650 的静态门槛名单 1→**2** 条）；C515 ⑤ 的「第二半」改由**双角色臂**守（单角色轴 p5c 结构性 0 是**新事实**，由 `every` 恒 0 钉住） | 全部**不放宽判据**：多出来的项都是本批真新增的真实条目/真新增的一次收口调用；名单类仍逐字段精确比 |
| ⑧ | `_scripts\baseline-gen.mjs` ＋ 卡 | 新增 **`rotation/菲比@c1.c1zanni`**（C1 补层 × 赞妮转化）与 **`rotation/洛瑟菈@c0.xlRitualNext`**（p5c 收件人正半）；`xlRitual` 的 `why` 按新语义改口；重锁 `xlRitual`/`xlRitualOff`（manifest `relock.oldValues` 有 from→to，`reason` 写明） | D40「会动数字的机制同批补覆盖窗口的卡」；D199「档位卡成对」 |

### 10.2 四闸读数（同一棵树，逐条原文）

| 闸 | 读数 |
|---|---|
| `test-engine` | **全部通过 (651 项)**（改前 650 项 / 失败 8 项） |
| `baseline-run` | **1195/1195 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1**；闸0 ✓ 60 角色卡 / **371 轴卡**（预设 4）/ 296 / 179 / 288 / exempt 1；闸1b 三处逐字（`1091341` / `2288638`）；闸2 **19/19 全被抓到**；闸1c verified 140 = 棘轮上限 |
| `schema-check` | **结构契约通过**（H=0；W 73 = S3 72 / S4 1，与 wave3 同一条） |
| `migrate-fingerprint` | 自证：**4025 行 / 差异 0**；`--vs-archive _backup\u01\pre\fp-archive-u01-pre.json` ⇒ **差异 8 行 / 硬失败 8**（见 §10.3，全部有意）；重打 `_backup\u01\post\fp-archive-u01-post.json`（tag `u01-post`）后 `--vs-archive` **差异 0 / 硬失败 0** |
| 附：`phase-fields` | **RESULT: PASS —— 踩点 0 条**（436 条 rules 含通用块 12 条，字段全落「该档真的读」的位置） |

**两条预设 KPI 一位未动**：`plan_zanfei` **2,288,638** / `plan_jin` **1,091,341**。

### 10.3 指纹归因（vs `u01-pre` 存档 = 8 行 / 8 硬失败，全部有意）

- **根因唯一**：`xlls_p5c` 补 `forNext+requireSkill` 后，收件人从「穿戴者自己」变成「下一位**变奏**登场者」。
- **命中面** = 「穗穗」4 条链（0/1/3/6）各 **2 行**：`t=10 延1`（穗穗自己的延奏行）与 `t=11 谐1`（紧随其后的达妮娅谐度破坏行）**少 `xlls_p5c`** 及其显示名，**伤害一位不动**（四段累计逐位相同：`128470.832…` / `128470.832…` / `128687.571…` / `190358.216…`）。
- **为什么伤害不动**：穗穗穿 xlls 放延1 后窗口内的下一行是**达妮娅的谐度破坏**（不是变奏登场、也不是冷凝收益者）⇒ 改前那 25% 冷凝加成挂在穗穗自己身上但后续没有她的冷凝命中，改后无人可给 ⇒ 只有账本少一条。
- **菲比 C1 在指纹里 0 行**：`AXES` 的菲比段落条件不达（无赞妮、且 C1 需链 1）⇒ **覆盖面缺口**（D205 ⑥），由**新卡 `rotation/菲比@c1.c1zanni` + C659 ③** 守（D48「落在哪本账」）。
- 新档 `_backup\u01\post\fp-archive-u01-post.json`（tag `u01-post`，4025 行）。

### 10.4 反向自证（**外改坏 → 判红 → 逐位还原**，两次）

| 臂 | 改坏处 | 红项 | 还原 |
|---|---|---|---|
| A | `机制-状态.js` 的 C1 `target` 摘掉 `effect: true` | `test-engine` **失败 3 项**：C659（②「无千咲 100 层 / 千咲窗内 100 层」= `add:99` 不再被夹！）、C136（1 链光噪 100）、C651（realAttach 晚判）｜`baseline-run` **1194/1195**，唯一红 = `rotation/菲比@c1.c1zanni`（效应账 6,771.335 → 726.772） | `sha256 B5E0335F…` 逐位相同、`git diff --numstat` 回到 9/6 |
| B | `增益-BUFFS.js` 的 `xlls_p5c` 摘 `forNext:true + requireSkill:"变*"` | `test-engine` **失败 6 项**：C659、C515、C645、C650、C30（forNext 条数 37→36）、C468（xlRitual 卡回旧值）｜`baseline-run` **1192/1195**，红 = `xlRitual` / `xlRitualNext` / `xlRitualOff` | `sha256 CCBA4EF9…` 逐位相同、numstat 回到 3/1 |

两臂都在**独占窗口**内跑（D203：没有并行验收会话在读这棵树），改坏窗口结束后复跑四闸全绿（§10.2）。

### 10.5 卡网变化（60 角色 / 296 单技能 / 179 对比 / 288 注入 / **371 轴**）

- 新增 `rotation/菲比@c1.c1zanni`：**59,244**（原位 59,243.950）、**effTotal 6,771.335**（旧写法 726.772）、4 行；直伤逐位不动 ⇒ 判别力全在效应侧。
- 新增 `rotation/洛瑟菈@c0.xlRitualNext`：**41,866**（41866.053）、6 行；`变1` 与窗内 `a1` 带 `xlls_p5c`、`t=18.0` 那击**不带**（窗 = 2.5+15 = 17.5）。
- 重锁 `xlRitual` **21,307 → 20,276**、`xlRitualOff` **145,957 → 139,687**（`manifest.relock.oldValues` 5 条改动/张：cum、cumRaw、两条 buffIds、一条 dmg；`reason` 已写）。

### 10.6 本批仍未做 / 仍挂

- **J-115b**（引擎代施延1 绕开静态 auto 展开）、**13 条老通配补 `wear`**、J-87/J-89：按 §8 的优先级表**未动**（不在本批派单范围）。
- 未跑 `verify-all`／两档 `test-engine`／`domtest`；未构建 `ui-v2/dist`；未碰主仓库。
- 光噪/霜冻**层数本身**不进卡网（无伤害差）⇒ 由 C659 ②/④ 断言守（D205 ⑥ 走「覆盖面缺口」登记，不假装卡网能看见）。

### 10.7 提交

- **实现提交 `6e411cc`**（分支 `parallel/x`，20 个文件；分支**无 upstream、未推送**，与其余 lane 同形：集成会话从本克隆路径 `git fetch`）。
- 提交后复跑：`test-engine` **651/651**、`baseline-run` **1195/1195 · 漂移 0/0**、`schema-check` **H=0**、指纹 `--vs-archive u01-post` **差异 0 / 硬失败 0** —— 与 §10.2 同读数（同一棵已提交树）。
- `manifest.relock` 的清理照实记：本批生成器跑了 3 次（先 `--chars=洛瑟菈`、再 `--chars=洛瑟菈,菲比`、最后带 `--reason` 重跑），每次都会往 `history` 追加一条 ⇒ 手工删掉两条**无 reason 的重复项**，把 `history` 复原成 `[本批] + 原 9 条`（wave3 的 91 文件、wave2 的 17 文件等留痕一条不少）；`relock.oldValues` 按生成器口径仍是**本次运行**的 2 张卡（旧批次记录在 `history` 里，与 wave3 同形）。
