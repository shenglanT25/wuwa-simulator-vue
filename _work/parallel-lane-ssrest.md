# parallel/ssrest · 穗穗「造成对应异常效应伤害后 → 上限+3」＋【烟岚】「消耗效应层数后 → 攻击提升」（C690）

- 工作区：`C:\002START\ww-parallel\lane-ssrest`
- 分支：`parallel/ssrest`
- 基线：`9f38563 docs(r02): 核销飞阙倍率误读并回填C689两档验收`
- 派单：数字助理 2026-12-06 05:34
- 范围：只在本克隆实现；**不跑** `verify-all`／两档、**不构建** `ui-v2/dist`、不碰主仓库、未推送
- **不夹带**：消耗虚湮层数 → 湮灭穿透（派单明写「留下一批」）

## 0. 结论先行

| # | 目标 | 结果 |
|---|---|---|
| ① | 「造成对应异常效应伤害后」→ 对应异常效应上限 +3，覆盖 DOT / 即时效应 / 视为效应伤害 | ✅ 引擎新增 **`on:"effectDamage"` 事件源**（`Mech.effectDamage`）；账本 = `pushEff()` 里 `dmg > 0` 的**异常效应明细**（DOT 每一跳 / 附加即结算 / 引爆 / 主动结算 / `dmgMult` 追加段都算）；「霜冻伤害视为霜渐伤害」按原文再记一笔霜渐 |
| ② | 【烟岚】按原文接「消耗效应」事件源；**缺时长/缺 code 不猜** | ✅ 引擎新增 **`on:"effectConsume"` 事件源**（`Mech.effectConsume`），六个**真实**层数取走点（转化 / 电磁爆发耗尽 / 引爆移除 / 声明式清空）；`ss_yanlan_er_atk` 从静态条目搬到声明侧，`forChr:"{consumeBy}"`、`erConv{base:200,per:0.12,gain:0.1,cap:50}`、`dur:6`、`thisHit`。**获取链路不建**（【翾舞】无 code、「一定时间」无时长）⇒ 授予时刻走轴级输入 `ssYanlan`（默认 **-1 = 不建模**），14 秒用原文给的数 |
| ③ | 保持现有附加触发路径 + 旧轴 0 漂移 | ✅ 「附加」那条规则**一字未改**；新的「造成伤害」那条与它**共用同一个 buff id**（原文「或」＋「无法消除叠加」）⇒ 同拍幂等。`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**、指纹对 pre 档 **4233 行 · 差异 0**、四条 KPI 一位未动 |
| ④ | 新增 C690（效应伤害触发 / 烟岚消耗 / 非效应负向 / 场地门 / 到期刷新 / 反向） | ✅ 七组全绿；`test-engine` **685 → 686** |
| ⑤ | 补 On/Off 成对轴 · 跑五闸 · 报告 · 显式路径提交 | ✅ 4 张成对轴（轴卡 **405 → 409**）；五闸见 §5；报告 = 本文件；提交见 §10 |

## 10. 提交（显式路径，仓库无远程 · 未推送）

| 提交 | 内容 |
|---|---|
| **`f75e23a`** | `feat(ssrest)` 实现：14 文件 **+3433 −103** —— `鸣潮伤害模拟器.html`（+271 −3）／`data\{机制-状态,增益-BUFFS}.js`／`_scripts\{test-engine,schema-check,phase-fields,baseline-gen}.mjs`／`_scripts\baseline\{cards\穗穗.json,manifest.json,report\manual-checklist.md}`／4 张新卡 |
| **本笔（docs）** | `docs(ssrest)`：4 文件 **+201 −10** —— `_memory\{MEMORY,WORKLOG}.md`／`机制交流\98-近似机制清单.md`／`_work\parallel-lane-ssrest.md`（`_work` 在 ignore 里、`-f` 入库） |

## 1. 原文（逐字）

`_scripts\_appfeng-cache\1110.json` → `skill[3]` 共鸣解放【康衢之谣】：

> 「施放时，在场上展开【山河水境】，持续30秒。…山河水境内附近队伍中所有角色获得以下效果：
> · 为目标附加【光噪效应】、【聚爆效应】、【霜渐效应】、【风蚀效应】，**或造成对应异常效应伤害后**，使目标对应的【异常效应】层数上限增加3层，持续15秒，该效果无法叠加。
> · 为目标附加【电磁效应】，**或造成对应异常效应伤害后**，使目标【电磁效应】和【电磁爆发】的层数上限增加3层，持续15秒，该效果无法叠加。
> · 消耗目标【虚湮效应】层数后，使自身造成的湮灭伤害无视目标6%防御，且无视目标12%湮灭抗性，持续30秒，该效果无法叠加。」

同文件 `skill[5]` 延奏【渌水盈盈】「消耗至少600点芳菲信」段：

> 「·第1次【翾舞】时，山河水境内附近队伍中登场角色在穗穗本次【仙游碧落】期间获得额外效果：下一次施放延奏技能时，穗穗使下一个登场角色获得【烟岚】，持续14秒。持有【烟岚】的角色**消耗目标【异常效应】或【电磁爆发】层数后**，攻击提升：穗穗自身共鸣效率大于200%时，每超过0.12%的共鸣效率计算为0.1%的攻击提升，上限50%，持续6秒，【烟岚】被移除时移除攻击提升效果，若切换至其他角色则提前移除【烟岚】。」

## 2. 改前口径（基线 `9f38563`）

| 处 | 改前 |
|---|---|
| 上限 +3 | 只有一条规则 `on:"effectNotice"`（= 「为目标**附加**对应异常效应后」），`effect:"{effName}"`、`value 3 / dur 15`、`team:true` |
| 「造成效应伤害后」 | **没有事件源**（引擎的 effect 系统只在 `pushEff` 收伤害账，没有任何规则订阅它） |
| 【烟岚】 | 静态条目 `ss_yanlan_er_atk`（`chr:"*"` + `cond:{"烟岚攻击提升"}`）—— 轴行**条件列手填 1** 才开窗（98 号 §35.1 的「不拿附加效应冒充消耗」） |
| 「消耗效应层数」 | **没有事件源**（98 号 §9.10 登记） |

## 3. 改了什么

### 3.1 引擎（`鸣潮伤害模拟器.html`）

| 段 | 内容 |
|---|---|
| **两个派发器** | `Mech.effectDamage(map, ev, list, t, targetState, nowActive, hooks)` / `Mech.effectConsume(...)` —— 与 `effectNotice` 同形（`when.effect` 过滤 / `chainMin` / `anyChr` / `if` / `gate` / `icd`（账本键 `ed`/`ec`）/ `buff` / `_steps`），**逐条 rec 各跑一遍**（`effName` / `consumeEffect` / `consumeStacks` / `consumeBy` 每轮确定） |
| **两本账** | `_noteEffDamage` / `_noteEffConsume`（聚合：同效应在伤害账里合并、消耗账逐条）+ `effEventClear` / `effEvent` 只读取证 |
| **清零点** | **事件循环体第一行**（`for (const ev of fullAxis) {` 之后）。⚠ 第一版放在 `attachClear` 那一段 —— 那一段**在 `TL.dotStep` 之后**，会把本事件 DOT 刚记的账清掉（实测 `effEvent()` 恒空、上限窗永不刷新），本批已改正并写进注释 |
| **派发点（唯一）** | `Mech.afterEffects` 之后、主伤害 `Engine.Damage.hit` 之前（本事件全部效应结算已落账；「消耗后攻击提升」要对本拍命中生效） |
| **六个记账点** | `pushEff`（效应伤害）、`TL.dotStep` 的 `burstConsume`（电磁爆发）、`_writeDo` 的 `targetClear`、`TL.convertEffectNow`（赞妮转化光噪，`convertOf` 返回值多带一个 `by` = 声明者）、`_doBurst` 的 `remove`、`burstPass` 的 `clear` |
| **`_mkBuff`** | 补 `erConv` / `erConvOwner` 透传（白名单式拷贝漏字段 = 数据写了引擎读不到） |
| **`_erConvFirstPass`** | 声明侧 `buff[].erConv` 的**第一遍换算**（与 `TL.triggerBuffs` 的静态路径同源）；命中遍 `zoneValOf()` 仍是唯一读数口 |
| **`_fn`** | 表达式变量 +`effDmg` / `consumeEffect` / `consumeStacks` / `consumeBy`（`effName` 已有） |

### 3.2 数据（`data\`）

| 文件 | 改动 |
|---|---|
| `机制-状态.js` · `DATA_STATES.穗穗.rules` | **+2 条**：① `on:"effectDamage"`（`if:"field.山河水境.open && axisVal('ssEffDmg') > 0"`，`when.effect` 与「附加」那条逐字相同，buff = **同 id `sui_effcap_dyn`** + `effect:"{effName}"` + `value 3 / dur 15 / team`，另 + `sui_effcap_burst`（`if:"effName === '电磁效应'"`））；② `on:"effectConsume"`（`if:"axisVal('ssYanlan') >= 0 && t >= axisVal('ssYanlan') && t <= axisVal('ssYanlan') + 14"`，buff = `ss_yanlan_er_atk`） |
| 同上 · `DATA_AXIS_FIELDS._axis` | +`ssEffDmg`（select，**def 1** = 按原文接入）/ +`ssYanlan`（number，**def -1** = 不授予） |
| 同上 · `DATA_APPROX.suisui_field` | **再收窄**（不删除）：「造成对应异常效应伤害后」这半已接真，只剩「消耗【虚湮效应】层数 → 湮灭穿透」；条数仍 **28 / wired 13** |
| 同上 · `DATA_COND_TERMS["烟岚攻击提升"]` | 术语保留但标注「已废弃（C690）」，不再有消费者 |
| `增益-BUFFS.js` | **删除**静态条目 `ss_yanlan_er_atk`（换成一段说明注释）：同 id 两条会互相覆盖窗口 + 记一次撞名；语义差别如实登记 |

### 3.3 契约层 / 矩阵

| 文件 | 改动 |
|---|---|
| `_scripts\phase-fields.mjs` | +两档 `"effectDamage/pre"` / `"effectConsume/pre"`（`when`/`chainMin`/`anyChr`/`if`/`gate`/`icd`/`buff`/`_steps`；**不开放** `write`/`heal`/`add`/`use`/`field`/`settle*`/`append`/`emit`/`log`/`dmgMult`/`tick`/`say`/`target`）；`WHEN_SUBKEY_ONLY` +这两档（只读 `when.effect`） |
| `_scripts\schema-check.mjs` | 新增 **S5c-1b**：数据用了这两种 `on` ⇒ 引擎必须**五件齐全**（两个函数定义 / 导出 / 调用点 / 账本写入口 / 清零口）；`when.effect` 只能是 `DATA_EFFECT_MECH` 的键 ∪ `电磁爆发`（拼错 = 死规则判红）；反向（引擎有派发档、数据 0 条使用）只告警 |
| `_scripts\test-engine.mjs` | +**C690**（七组）；**改口 4 条**（见 §6）—— 判据一条未放宽 |

## 4. 数字与账本（旧轴 0 漂移）

| 项 | 读数 |
|---|---|
| `baseline-run` | **1235/1235 通过 · 漂移 0/0 · exempt 1**（闸0：60 角色 / **409 轴**（输出轴 405 ＋ 预设 4）/ 296 单技能 / 181 对比 / 288 注入 / exempt 1，文件面 **469**；闸1b 三处逐字相等；闸2 19 类） |
| 四条 KPI | **一位未动**：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s 参考轴 **5,495,161**｜60s 参考轴 **3,761,131** |
| 指纹 | pre 档（本 lane 用 `git worktree` 在 **`9f38563`** 现跑，tag `ssrest-pre`）**4233 行**；`--vs-archive` ⇒ **命中 4233 行 · 差异 0** |
| `manifest.relock` | `oldValues` **0 条**（本批数字 0 变动） |

**为什么 0 漂移**（两条独立理由，缺一不可）：

1. **同 id 幂等**：新的「造成伤害」那条与「附加」那条写的是**同一个 buff id + 同一个 value/dur/effect**（原文「或」＋「无法消除叠加」）⇒ 同拍只刷新一次；既有穗穗卡里唯一会同时触发两条路径的是**霜渐附加即结算**（`a14`），同刻同值 ⇒ 账本一字不变。
2. **旧轴里没有「纯效应伤害」场景**：基线/指纹里 `effTotal > 0` 的穗穗轴只有霜渐本体（与附加同拍）；唯一带 DOT 的 `feiC2` 轴 `effTotal = 0`（光噪 `dur:3` 在轴长内没跳）⇒ 新通道在旧轴上**一次都没触发**。这不是「没接」，是**条件不达**（守门 = C690 七组 + 4 张成对轴）。

## 5. 五闸

| 闸 | 读数 |
|---|---|
| `test-engine` | **686 项全部通过**（685 → 686，只 +C690；改口 4 条，判据未放宽） |
| `baseline-run` | **1235/1235 · 漂移 0/0 · exempt 1**（闸0 见上；跑后 `git status` 无受测件变动） |
| `schema-check` | **`结论：结构契约通过`**，H=0，W=**73**（S3 72 / S4 1）—— 未新增告警 |
| `phase-fields` | **PASS · 踩点 0**：**459 条 rules**（通用块 14 条 / 7 块）／ 53 角色 ／ **26 档位** ／ 44 字段 |
| `migrate-fingerprint` | 自比 4233 行 · 差 0；**对 pre 档（`9f38563` 现跑）4233 行 · 差异 0** |

## 6. C690 七组（判据不抄实测）

| 组 | 判据 | 实测读数 |
|---|---|---|
| ① 形状/源码锚 | 穗穗 rules 里 `effectDamage` 1 条 / `effectConsume` 1 条；上限 buff = `["sui_effcap_dyn","effCap","{effName}",3,15,team]` 且与 `effectNotice` 那条**同 id**；烟岚 = `ss_yanlan_er_atk` / `atk` / `dur 6` / `forChr ["{consumeBy}"]` / `thisHit` / `erConv{200,0.12,0.1,50}` / `owner 穗穗`；静态条目残留 **0**；轴级输入 `[["ssEffDmg","select",1],["ssYanlan","number",-1]]`；引擎锚：派发器函数签名 / 导出 / 调用点 / 记账口 2+5 处 / 清零口 / `_erConvFirstPass` / 清零点在事件循环体首行 | 全 ✓ |
| ② 效应伤害触发（真实 DOT） | 夏空 `e1` 附加【风蚀效应】(1 层，`interval 3 / dur 15 / tickDelta 0`) ⇒ 每 3 秒 tick 造成**真实效应伤害**。`ssEffDmg=1` ⇒ 每次 tick 把窗刷到 `t+15`（末跳 t=14 ⇒ 末窗 **`[14,29]`**）、t=20 观测行**带** `sui_effcap_dyn`；`ssEffDmg=0` ⇒ 只有「附加」那一次（末窗 **`[1,16]`**）、t=20 **不带** | `end 29` vs `16`；两臂 `effTotal` **2907.087918 / 2907.087918**、直伤 **1438.934298 / 1438.934298**（上限不参与直伤） |
| ③ 烟岚消耗（真实消耗） | 菲比 `z11` 附加【光噪效应】⇒ 赞妮共鸣回路「立刻结算全部层数并转化为【烈阳余烬】」= 一次真实消耗（`consumeBy` = 声明者赞妮）。`ssYanlan=0` ⇒ buff `{v 0.25, win 6, forChr 赞妮}`、观测行（守岸人）**不带**（不是受益者）；把 `forChr` 临时改成守岸人 ⇒ 观测行**带**（证明归属过滤 + `zoneValOf` 现算都真的接上）；`ssYanlan=-1` ⇒ 无 buff | `{v:0.25,win:6,forChr:"赞妮"}` / `forChr→守岸人` 时观测行带 / `null` |
| ④ 非效应负向 | 纯直伤轴（穗穗 `a01`/`a02`，无 `applyEffect`、无 DOT）⇒ `effTotal === 0` 且**没有** `sui_effcap_dyn`（普通直伤走 `TL.record`、不进 `pushEff` ⇒ 结构性不可能被误算） | `eff 0`、上限 buff `null` |
| ⑤ 场地门 | 同一根 DOT 轴**不展开山河水境**（无 `r1`）⇒ 效应伤害照旧（`effTotal > 0`）但上限 buff **一条都没有** | DOT 伤害 2907.087918、上限 buff `null` |
| ⑥ 到期/刷新 | 见 ②：末窗 `[14,29]`（被 t=14 的 tick 刷新）vs `[1,16]`（只由附加）；**到期含等**由 `end = start + 15` 本身钉住 | 同 ② |
| ⑦ 反向四发（内存，逐项还原） | A 摘两条规则 ⇒ 不开窗 / 无烟岚；B 把 `Mech.noteEffDamage` 摘成空函数 ⇒ **不再刷新**（末窗回到 `16`）；C 还原后与基线臂 `JSON` **逐位相同** | 全 ✓、还原逐位 |

**改口 4 条**（都是「测试把旧口径接成期望」，判据未放宽）：

| 断言 | 改前 | 改后 | 理由 |
|---|---|---|---|
| **C416** 轴级输入清单 | 12 个 key | **14 个**（+`ssEffDmg` / `ssYanlan`）＋ 默认值判据 +2 | 新声明必须进清单（否则「声明了但没人读」没人守） |
| **C442** 轴表渲染 byte 锚 | `584358/5e117967`、`403859/9f0ff094` | `561320/70440e46`、`387357/558d1c04` | 删掉静态 `ss_yanlan_er_atk` ⇒ `condKeysOf()` 少一个条件术语 ⇒ 每个轴行的「条件」单元格 `title` 少一段（**−343.85 字符/行 × 67 / −343.79 × 48**）。**同批加归因断言**：`condKeysOf('穗穗')` 不含「烟岚攻击提升」 |
| **C636** 穗穗 ER 链 | `out.yl = def('ss_yanlan_er_atk')`（静态条目）＋ 轴行 `cond` 手填 | 从**声明侧**取同一条 buff 定义 ＋ 真实消耗事件（菲比 z11 → 赞妮转化）驱动 | 条目已搬走；公式判据（三档 ER → `[0,0.25,0.5]`）与窗判据一字未改 |
| **C687** 形状组 | `sh.nRules === 3` | `=== 5` | 新增两条规则；`c2If` / `capIf` / `gateIf` 三个锚一字未动（只看「原有三条还在不在原位」） |

## 7. 反向自证（文件级，逐字节还原）

| 发 | 改坏 | 判据 | 还原 |
|---|---|---|---|
| **A** | `on: "effectDamage"` → `effectDamageX` | `baseline-run` **1232/1235**（退出码 1）：红 `ssEffDmgOn` / `ssYanlanOn` / `ssYanlanOff` —— 后两条是因为**赞妮转化时 `continue` 跳过了 `effectNotice`**（光噪那一拍只有「造成伤害」这一路开窗），属真实覆盖面 | `sha256 6a7dd6d8dd3f5d03` / **831,195 B** / CRLF **9187** 逐位 |
| **B** | `on: "effectConsume"` → `effectConsumeX` | `baseline-run` **1234/1235**，**唯一红 = `ssYanlanOn`** | 同上逐位 |
| **C** | 摘 `pushEff` 里那句 `Mech.noteEffDamage(...)` | `test-engine` **失败 1 项 / 共 686**（唯一 C690 的「效应伤害触发」组 `false`） | html `sha256 e211838d…` / **1,341,767 B** / CRLF **0** 逐位 |

## 8. 口径与边界（照实登记）

1. **「消耗」的判据**：只认引擎里**显式把层数拿走**的六处 —— `convertEffectNow`（转化为别的资源）/ `burstConsume`（爆发「触发后移除」与「消耗全部」）/ `_doBurst` 的 `remove`（「引爆后移除层数」）/ `burstPass` 的 `clear`（「>5 层引爆并移除」）/ `write.targetClear`（声明侧显式清空）。**不认**到期清零（`stateTick`）与满层自动清零（`clearsOnMax` 冰冻 / `stackAdd` 的 full）—— 那两句官方用「移除」而不是「消耗」。判据写在 `Mech.effectDamage` 上方，别处不许再分叉。
2. **同一事件多效应 = 低估**：`sui_effcap_dyn` 只有一条，`effect:"{effName}"` 会被最后一条覆盖 ⇒ 其余效应这一拍少 +3。改成按效应分 id 会把 12 张既有穗穗卡的 `buffIds` 全部改名（账本漂移）⇒ **另批处理**。
3. **【烟岚】的获取链路不建**（派单「缺时长/缺 code 不猜」）：【翾舞】在技能库里**没有 code**（穗穗 20 条技能里没有它）；「飞仙演舞**一定时间**后进行第 N 次【翾舞】」**没给时长**；【仙游碧落】状态也没建 ⇒ 授予时刻只能由轴级输入 `ssYanlan` 给（默认 -1 = 不建模）。**14 秒与 6 秒都是原文给的数，照接**。
4. **「移除烟岚时移除攻击提升」「切人提前移除烟岚」**：与 3 同一缺口（没有「烟岚被移除」这个事件）⇒ 攻击提升按 6 秒自然到期（**最多高估 6 秒**）。
5. **沙箱里赞妮技能未加载**（`ensureChar` 的拼音/中文键问题，与本批无关：`DATA_SKILLS_DB` 只有中文键、第二分支用 `c.k` 查表）⇒ 她那条命中恒 0 伤害 ⇒ C690 ③ 的「数字差」不可观测，判据落在 `buffIds` 归属与 `value` 上（数值公式由 C636 的三档 `[0,0.25,0.5]` 守）。
6. **声明侧 `erConv` 的诊断值**靠 `_erConvFirstPass` 补第一遍（否则面板永远显示 0）；命中遍 `zoneValOf()` 仍是唯一读数口。
7. **`effectConsume` 的 `icd` 会计**（`st.last["ec"+i]`）/ `effectDamage` 用 `ed`+下标，与 pre 档的 `st.last[i]`、beforeHit 的 `"bh"+i` 分开。
8. **`field.山河水境.open` 在事件档的时序**：`_fireEvent` 不推进 `fieldStep`（sf 的既有边界）—— 本批两条规则都在 `hit` 事件上下文里读场地（`fieldStep` 已在本事件开头跑过），不受影响。

## 9. 文件清单

| 文件 | 说明 |
|---|---|
| `鸣潮伤害模拟器.html` | 两个派发器 + 两本账 + 六处记账点 + `_mkBuff` 的 `erConv` 透传 + `_erConvFirstPass` + `_fn` 四个变量（+约 170 行） |
| `data\机制-状态.js` | 穗穗 +2 条规则、`_axis` +2 项、`DATA_APPROX.suisui_field` 收窄、`DATA_COND_TERMS["烟岚攻击提升"]` 标注废弃 |
| `data\增益-BUFFS.js` | 删除静态 `ss_yanlan_er_atk`（换注释说明） |
| `_scripts\phase-fields.mjs` | +两档 + `WHEN_SUBKEY_ONLY` |
| `_scripts\schema-check.mjs` | +S5c-1b（派发器五件 + `when.effect` 白名单） |
| `_scripts\test-engine.mjs` | +C690；C416 / C442 / C636 / C687 改口 |
| `_scripts\baseline-gen.mjs` | +4 张成对轴（`ssEffDmgOn/Off`、`ssYanlanOn/Off`） |
| `_scripts\baseline\rotations\穗穗*.json`（4 新 + 16 重生成）／`manifest.json`／`cards\穗穗.json` | `baseline-gen --chars=穗穗 --relock=verified` |
| `机制交流\98-近似机制清单.md` | §0.2 第 22 行 + §9.10 改写 + 新增 **§61** |
| `_memory\{MEMORY,WORKLOG}.md` | 条目 / 认领→完成 |
| 报告 | 本文件 |

**闸日志**：`.jxai\tmp\ssrest\*`（`base-before/base2/base3/base-final/base-v2`、`te1..te3/te-final/te-final2/te-v2`、`schema1..3/schema-final/schema-v2`、`phase1/phase2/phase-final/phase-v2`、`fp-post/fp-vs/fp-vs2/fp-v2`）；pre 档 = `.jxai\tmp\ssrest\fp-archive-ssrest-pre.json`（2,735,880 B；由 `git worktree` 在 **`9f38563`** 现跑后拷回，worktree 已清理）。

**未夹带** `_export/`、`ui-v2.zip`；**未跑** `verify-all`／两档／`domtest`（派单口径）；**未构建** `ui-v2/dist`；**未推送**（仓库无远程）。