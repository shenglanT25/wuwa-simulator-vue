# 伤害机制核心摘要

> 结论：本文只保留跨批次成立的伤害语义与查证入口。具体角色数值、层数、上限、时序和断言，以生产数据与测试为准；逐版记录查 Git 和批次报告。

## 1. 唯一计算入口

`computeHit` 已删除。当前唯一伤害入口是 `Engine.Damage.hit`；处决与响应分别走 `Engine.Harm.execute`、`TL.harmStep`，异常效应走 `effectHitDamage`。

```text
recalc → currentAxis → runSimulation(axis)
  runSimulation → expandAuto(axis) → 逐事件推演
  事件 → TL.triggerBuffs / dotStep / harmStep / applyEffects
      → Engine.Damage.hit → TL.record
```

定位时先认入口，再沿调用点向下找；不要在文档或测试中复刻第二套公式。

## 2. 稳定伤害公式

```text
直伤 = atk × mult/100 × dmgMult × deepMult × vulnMult
     × finalMult × critExp × defF × resF × redF × times + fixDmg
```

| 项 | 当前稳定口径 |
|---|---|
| `atk` | 默认 `whiteAtk × (1 + atkPct) + fixAtk`；`scale:"life"` / `"def"` 的技能改用对应面板基准，不吃攻击%与固定攻击 |
| `mult` | 基础倍率吃 `mult` 乘算与 `multAdd` 加算；资源倍率、防御倍率、表达式倍率按技能声明追加 |
| `dmgMult` | `1 + dmg + elem + skill + effect`，同桶加算 |
| `deepMult` | `1 + deep + 对应加深`；技能带效应时吃 `effectdeep`，无效应时吃 `elemdeep`，另加匹配的 `skilldeep` |
| `vulnMult` | `1 + vuln`；带 `type` 的条目按技能伤害类型匹配 |
| `finalMult` | `1 + final`；集谐干涉等最终伤害修正进这里 |
| `critExp` | 期望值 `1 + critRate × (critDmg − 1)`；必暴模式按 `critDmg` |
| `defF` | 角色防御项 ÷（目标防御项 ×（1−有效无视防御）+ 角色防御项）；目标防御读怪物数据，无视防御按当前实现封顶 |
| `resF` | `max(0.1, 1 −（目标抗性 + res）)`；`res` 为减抗，负值表示减抗 |
| `redF` | `1 − 目标减伤` |
| `fixDmg` | 最后加入，不参与上述乘区 |

防御、抗性、目标减伤和等级参数的**唯一真值**在 `data/怪物-数据.js` 与当前引擎读取点；本文不另抄数值表。

## 3. 乘区与词表

| 数据落点 | 消费位置 / 语义 |
|---|---|
| `data/枚举-乘区.js` → `DATA_ZONES` | 乘区词表唯一来源；分加算侧、buff 侧、旁路和非伤害项 |
| `data/增益-BUFFS.js` | 带触发条件与时长的静态 Buff |
| `data/机制-状态.js` → `DATA_STATES` / `DATA_FIELDS` | 资源、层数、形态、窗口、队伍场地及命中内规则 |
| `data/机制-修正.js` → `DATA_MODS` | 命中属性、伤害类型、施放类型及条件乘区修正 |
| `鸣潮伤害模拟器.html` → `Engine.Damage.hit` | 实际累加、过滤与结算 |

新增乘区必须同时登记词表、实现消费点并通过契约与行为测试；写进数据但无人读取等同于错误。

## 4. 资源与层数语义

| 规则 | 口径 |
|---|---|
| 声明 | `res` 可表数值或布尔状态；`max`、`init`、`chainMin`、`flag` 与 `gen` 共同决定初值和可解锁性 |
| 推进 | `gain` / `take` / `clear` / `set` 改变存量，`gate` 拦触发，`use` 把存量换成乘区，`add` 写命中修正 |
| 时序 | `pre` 读命中前快照；`before` / `beforeHit` 可参与本击；`after` / `post` 影响后续。触发当击是否吃新窗，按规则阶段与原文判定 |
| 默认 | 有明确上限且当前链或模态已解锁的能量/层数默认满值；显式 0、手填和轴级设置优先；未解锁为 0 且不生成不消耗；无上限不猜满 |
| 放轴 | 技能已放进轴即按释放结算，不因资源不足静默吞技能；门槛不满足时按声明拦住对应效果并保留可诊断结果 |
| 未知 | 原文未给生成量时标 `gen:"unknown"` 与原因；用轴级输入或显式近似入口，不把猜测写成真值 |

资源层数不是独立乘区：只有声明 `use`、`resPerPoint`、`resBinding` 或规则明确读取时才影响伤害。同名资源在不同角色或模态下不得共享状态。

## 5. 异常效应、偏谐、协同与同奏

| 体系 | 当前指针 |
|---|---|
| 异常效应 | `data/枚举-效应.js` 的 `DATA_EFFECT_MECH` / `DATA_OFFSET_MECH` / `DATA_EFFECT_PARAMS`；倍率函数在 `data/效应-倍率.js`；结算入口 `TL.dotStep`、`effectHitDamage` |
| 偏谐值 | `data/机制-状态.js` 的 `DATA_HARM_GAUGE`；目标级共享状态与处决时机在 `runSimulation`、`Engine.Harm.execute` |
| 偏移与响应 | `DATA_OFFSET_MECH` 定义偏移→干涉；`TL.harmStep` 与角色的 `harmResp` 负责震谐/骇破响应，响应技能段数读 `data/角色-技能.js` |
| 协同/召唤 | 技能 `auto` 声明与 `expandAuto`；派生命中必须保留真实来源轴行，协同自身不重复触发排程 |
| 同奏/响应同奏 | `data/机制-状态.js` 的 `DATA_DUET`；持有、切换、代施延奏、增益层数与链数门槛由 `duetOnSwitch` 等入口解释 |

异常效应加成/加深按效应名分桶；`effect:"*"` 表示全部异常效应。偏移、干涉、响应是不同状态，不得用层数或伤害类型互相替代。

## 6. 容易误解的口径示例

以下均为**示例，真值以数据/断言为准**：

1. “伤害提升”进 `dmg` / `elem` / `skill` 等增伤区；“倍率提升”进 `mult`，二者不相乘。
2. `type` / `types` 是伤害类型，`castTypes` 是施放类型；同一技能可同时具有普攻施放与重击伤害。
3. 资源池上限与单次消耗上限是两回事；默认满值不代表每次消耗都清空。
4. 层数上限、当前层数、本次消耗量分别读取；不能用上限冒充当前存量。
5. 技能本身带效应时走对应 `effectdeep`；无效应技能走 `elemdeep`，不能把属性加深套到效应技能上。

## 7. 不可违背的规则

- 同一资源、倍率或效果只保留一个真值入口；禁止静态数据与动态规则双算。
- 不猜原文、不猜生成量、不猜无上限资源；未知必须显式登记。
- 不静默吞技能，不擅自改写用户轴字段，不用防御性兜底掩盖数据错误。
- 伤害类型与施放类型分离；效应名、模态、目标与归属条件必须逐项匹配。
- 改语义必须补能鉴别的定向断言，并确认改坏会红；最终以 `schema-check`、定向 `node` 测试和 `verify-all` 为准。
- 具体数值查 `data/机制-状态.js`、`data/角色-技能.js`、`data/枚举-乘区.js`、`data/枚举-效应.js`；行为查 `_scripts/schema-check.mjs` 与 `_scripts/test-engine.mjs`。
