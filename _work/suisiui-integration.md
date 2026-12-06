# suisiui 集成报告 —— 穗穗【翾舞】的 600【芳菲信】计时（`autoSeq` 定时派生序列 · C697）

- 集成会话：数字助理派发，2026-12-06 16:52（**suisiui 唯一集成会话**）
- 主库：`C:\002START\鸣潮伤害模拟器2`
- 集成前 HEAD：`aed21b5ddaf74fbd141a6730b52ec0694f4bde40`
- 来源克隆：`C:\002START\ww-parallel\lane-suisiui`
- 来源分支：`parallel/suisiui`；交付提交：`4420224ecdbb11fc6cb7ae8de97850e4bce8031e`；基线：`e514a8a`（= merge-base 实测）
- J 号：**J-132**（新增；**不覆盖 J-128** —— 那是赞妮余烬，与本批无关）
- 最终交付 HEAD：见本轮末位 `git rev-parse HEAD` 回执（末位文档提交）

## 1. 结论

`parallel/suisiui` 三笔（C697 实现 → lane docs → lane 报告）已逐笔 cherry-pick 合入主库。C697 的**引擎、数据、契约**三件与 lane tip **逐字节相同**；集成侧只在两处按语义解冲突：`data\角色-技能.js`（主库 891 条 `castTypes` 与 lane 新增 `xw1` **并存**）与 `_scripts\test-engine.mjs`（C680 修复 + C696 与 C697 **并存**）。

终态实测：`test-engine` **693 项全绿**（`全部通过 (693 项)`，改前 693 项里 C224 因冲突解决时「注释吞掉判据」被我一度打红，已按完整判据恢复）；`baseline-run` **1244/1244 · 漂移 0/0 · exempt 1**；`schema-check` **H=0 · W73**；`phase-fields` **踩点 0**；指纹对 **casttypes 档 4233 行 · 差异 0 · 硬失败 0**。全量重生成 **418 轴**（413 → +5 张 `ssXw` 成对轴）、**60 卡仅戳记**、四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。九闸 **9 通过 / 0 失败 / 0 跳过 · 61.7s**。

**未构建 `ui-v2/dist`**（本批不构建，待 datagen 集成后统一重建最终离线包）、**未碰 `_export/` 与 `ui-v2.zip`**、**未推送**（仓库无远程）。

## 2. 真正的口径（派单 6 条 + 原文四问）

原文全部取自本地技能缓存 `_scripts\_appfeng-cache\1110.json` **skill[5] 延奏·渌水盈盈**（逐字）：

| # | 派单口径 | 落地（真正口径） |
|---|---|---|
| ① | 延奏一次性消耗所有芳菲信 | **延奏那一拍一次性消耗「所有」【芳菲信】**；档位按**消耗量**判（≥200 / ≥400 / ≥600），**不是**「持有 ≥600 且保留」。数据侧 = `DATA_STATES.穗穗.autoSeq[0].countFrom.tiers = [[200,1],[400,2],[600,3]]`，次数 = 命中档位的**最大次数**（200/400/600 → 1/2/3） |
| ② | 按 200/400/600 档获得 1/2/3 次翾舞 | 同上（`_seqCap`）。**不按窗口自动排满**（与 `repeat.count:"auto"` 相反 —— 原文写了次数） |
| ③ | 每次翾舞不再消耗芳菲信 | **每次【翾舞】消耗 0**：原文只把【芳菲信】写在延奏那一句，④ 的【翾舞】载荷里没有任何资源扣减。引擎在派生行上**不写任何 res**，只写 `xwDone`（已进行次数） |
| ④ | 默认间隔 6 秒（轴级输入 `ssXwIv`） | 原文只说「飞仙演舞**一定时间**后」⇒ **缺外参 ⇒ 轴级输入 + 固定默认**：`DATA_AXIS_FIELDS._axis.fields.ssXwIv`（`number`，**def 6**）。首次 = 延奏 + 该值，此后每该值一次；`ssXwFfx`（延奏消耗的【芳菲信】，`number`，**def 0 = 不建模**） |
| ⑤ | 穗穗回前台是暂停并保留进度，回后台续上 | **暂停 ≠ 清零**：`_seqWhen` 只在「穗穗不是登场角色」的时间上走表（在场时间线取**手写轴行的施放者**）⇒ 暂停段**不计入时钟**，回后台按剩余时长**接着走**。实测：`延1@1` + `穗穗 a01@4` ⇒ 三跳 **13 / 19 / 25**（整体后移 6 秒 = `[4,10)` 暂停量），**不是** 7/13/19、**也不是** 2 跳 |
| ⑥ | 山河水境消失是退出仙游碧落、终止 | **终止 ≠ 暂停**：场地到期（`r1` 的 30 秒窗）后 `_seqFieldOk` 不过 ⇒ 到点行**整行 `continue`**（不进命中、不进账本、不进曲线 ⇒ **结构性**不生成 0 伤幽灵行）。实测：`延1@22` ⇒ 第 1 跳 28 在窗内、第 2 跳 **34 > until 30 被丢弃**（只有 1 条 `xw1`） |
| ⑦ | 再次延奏重新起算 | **世代票**：`xwGen + 1` ⇒ 旧排程作废（`_seqTick` 验票失败即丢）。实测：`延1@1` 与 `延1@8` ⇒ `xw1` 落在 **7 / 14 / 20 / 26**（4 条；**13 那行不存在**），不是「两条链并行」的 5 条 |

> **一处未建模（如实登记）**：原文「每次进行【翾舞】时，使附近队伍中所有角色获得 6 秒的【重明照影】」——**没有乘区读者**（它只 gate ≥400 档那条「若持有重明照影则伤害提升」，而 `ss_shanhe_er_dmg` 仍走轴行人工确认 + 场地门）⇒ **不建窗口、也不假装它已自动**。另一处「为山河水境内附近队伍中登场角色回复生命值」量原文未给 ⇒ 与延 1 同处置**记 0**。

## 3. 实现（引擎 194 行 / 数据 101 行 / 契约 68 行，与 lane 逐字节相同）

| 层 | 内容 | 实测 |
|---|---|---|
| 引擎 `鸣潮伤害模拟器.html` | `runSimulation` 内新增 `autoSeq` 执行器：`_seqSpecs` / `_seqRes` / `_seqSetR` / `_seqPresenceOf` / `_seqPresenceUpto` / **`_seqWhen`**（飞仙演舞走表器）/ `_seqCap` / `_seqIv` / `_seqFieldOk` / `_seqPush` / **`_seqArm`** / **`_seqTick`**；`seqTick` 派生行标记 **9 处接线**（`nextChrMap` / `_autoSummonArm` / `nextEventOf` / `_consumeArm` / `_hitOpts.onfieldChr` / `_onfieldNow` / `shieldOnHit` / 相里要链式追击 / 同奏派发） | **+194 −9**，`sha256 2019e41f…` / 1,378,159 B / CRLF 0 |
| 数据 `data\角色-技能.js` | **+1 条零伤技能 `xw1`【翾舞】**：`type:"协奏"`、`mult:0`、`hits:[0]`、`applyEffect:"霜渐效应"` / `applyStacks:1`、`backstage:true`、**`castTypes` 留空**（不是玩家施放动作；与零伤 `r1`【康衢之谣】同族）。技能总数 1351 → **1352** | **+1 −1**（单行整文件），`sha256 6e3f3dd1…` / 1,028,283 B / CRLF 0 |
| 数据 `data\机制-状态.js` | ① `DATA_STATES.穗穗.res` **+4**：`xwStart`（进入时刻，init -1）/ `xwUntil`（截止，init 0）/ `xwGen`（排程世代，init 0）/ `xwDone`（已进行次数，init 0）；② `rules` **+1 条**「入【仙游碧落】」：`on:"hit"` / `phase:"pre"` / `when.skills:["延1"]` / `if:"field.山河水境.open"`，`set` 四键（`xwStart:"t"` / `xwUntil:"t + 30"` / `xwGen:"res.xwGen + 1"` / `xwDone:0`）；③ **`autoSeq` +1 条**声明；④ `DATA_AXIS_FIELDS._axis.fields` **+2**：`ssXwFfx`（def 0）/ `ssXwIv`（def 6） | **+101 −0**，`sha256 a707bed1…` / 867,999 B / CRLF **9,540** |
| 契约 `_scripts\schema-check.mjs` | S5 `autoSeq` **六条硬契约**：键白名单 / `trigger`·`emit` 必须在该角色技能库 / `countFrom.tiers` 严格升序且次数随档位递增 / `res` 四键必须在 `DATA_STATES[x].res` 声明过 / `field` 必须是已登记 `DATA_FIELDS` / 缺 `why` 警告 | **+68 −0**，`sha256 0803eaba…` / 206,383 B / CRLF **2,793** |
| 测试 `_scripts\test-engine.mjs` | **+C697 九组**（形状/契约 / 三档次数 / 后台不被打断 / 暂停保留进度 / 场地到期终止 / 重起算 / 无场地 / 反向自证 / 源码锚）；改口 **C2**（1351→1352）、**C216**（协奏 61→62、n 1351→1352）、**C224**（n 1351→1352）、**C416**（轴级清单 +`ssXwFfx`/`ssXwIv` 与默认 0/6）、**C677**（`hpCap`「最后一个键」→「与 `hpInit` 相邻」）、**C687**（`nRules 8→9`、场地门源码锚 2→3）。集成侧另加 **C696 覆盖不变量**（n 1351→1352、缺失 +`穗穗|xw1`）与 **C224 判据恢复** | lane **+190 −18**；集成修正 **+3 −1** |

**`seqTick` 与 `auto`/`consumeTick` 的分界（为什么必须新开一个标记）**：`TL.triggerBuffs` 第一行对 `auto` 直接 `return 0`（会把【翾舞】的附加变成**不触发任何窗口**），而 `consumeTick` 已被 heart 的【敕令】占用（那条派发器会把非「心」的行判死）。`seqTick` = 「**后台定时派生的一下**」：不进「下一位登场角色」、不算登场、不算受击、不算协同/同奏，但**走普通命中链**（`TL.applyEffects` 真附加 1 层霜渐 ⇒ `sui_effcap_dyn` 与 `ylhc_p5c` 都在 `buffIds` 里）。

## 4. 提交与冲突处理

| 提交 | 内容 | 说明 |
|---|---|---|
| `8dc05fc` | 认领（WORKLOG 表首行） | — |
| **`dedd6b3`** | C697 实现（**73 文件 +3011 −335**） | **2 处冲突** |
| `5ee5531` | lane docs（98 §71→**§73** / 112 §7.160→**§7.163** / 26 §4.152 / MEMORY / WORKLOG） | **4 处冲突** |
| `a76f133` | lane 报告 `_work\parallel-lane-suisiui.md`（176 行） | 0 冲突 |
| `d1fa2a2` | 集成修正：**C224 完整判据恢复** | 见下 |
| `fd90abc` | 全量重生成（61 文件 +252 −252 = 60 卡戳记 + manifest） | — |
| `9020b21` | `manual-checklist` 抬头随重生成刷新 | — |

**冲突 1：`data\角色-技能.js`**（单行整文件）。ours = 主库 891 条 `castTypes` 治理后的 1351 条；theirs = lane 的 1352 条（含 `xw1`、无 castTypes 治理）。**语义解 = ours + `xw1`**：在穗穗数组内 `延1` 与 `a01` 之间插入 lane 的 `xw1` 条目（634 字符，逐字节取自 lane），并把 `xw1` 加进 C696 的「缺失」白名单（`BLANK + PENDING + ['穗穗|xw1']`）。终态：技能 **1352**、显式 `castTypes` **1342**（`xw1` 不声明 = 与 `坎特蕾拉 a23c` 同类的「非玩家施放」）。

**冲突 2：`_scripts\test-engine.mjs`**（3 块）。
- C216：取 lane 的 `n === 1352` 与 `distOk`（协奏 62），保主库的 `withCast === 1342`。
- C224：取 lane 的 `n === 1352`，保主库的 `withCast === 1342`。
- 块 3：C696 段与 C697 段**两段都留**（编号顺序：C695 → C696 → C697）。
- ⚠ **集成侧自查发现的一处真缺陷**：lane 的 C224 把 `&& o.bad.length === 0 && o.frozenBad.length === 0;` 与 `n224 = "…"` 写在了**行尾 `//` 注释之后**（JS 里等于被注释掉）⇒ 那两条判据长期没被真跑、`n224` 恒空。集成时我按语义把它拆成两行并**恢复完整判据**（比 lane 更严）：实跑 `bad 0 / frozenBad 0`，C224 PASS。同类写法在 C219 里也有（v601 casttypes 引入），**属既有事实、本批不动**，登记在 §12。
- 集成侧另改 C696：`coverOk` 的 `n===1351 → 1352`、`wantMissing + '穗穗|xw1'`、文案 `缺失 N = 留空7+待证据2+xw1`、C219 文案分母 `/1351 → /1352`。

**冲突 3–6：MEMORY / WORKLOG / 98 / 112**。MEMORY 与 WORKLOG 双方条目**全文保留**（WORKLOG：本会话认领行在前、lane 完成行在后；MEMORY：lane 结案条在前、casttypes 结案条在后）。**文档撞号按派单顺延**：lane 的 98 §71 → **§73**（主库已占 §71 casttypes / §72 casttypes 集成）、112 §7.160 → **§7.163**（主库已占 §7.160 j71 / §7.161 j71 集成 / §7.162 casttypes 集成），并在两节内各加一行「编号顺延（集成）」说明、同步两节互相引用。26 号 §4.152 **不撞号**（主库最大 §4.151），保留。**J-132 保留**。

**合并树对 lane tip 的差异清单**（`git diff --name-status 4420224 HEAD`）：只有主库侧既有物 —— `MEMORY`/`WORKLOG`（双方记录）、4 张 J-71 rotation 卡 + manifest + checklist（J-71 核验状态）、`test-engine`（C680 修复 + C696 + C224 修正）、`data\角色-技能.js`（castTypes 891）、`ui-v2/*`（主库 UI 改动）、98/112（§71/§72 与 §7.160-7.162）、以及 `_work/` 里既有的 5 份报告。**C697 四件（html / 机制-状态.js / schema-check.mjs / baseline-gen.mjs）与 lane tip 逐字节相同**（`git diff 4420224 HEAD -- <四件>` 空输出）。

## 5. 全量重生成

命令：`node _scripts\baseline-gen.mjs --reason="suisiui 集成（C697 穗穗【翾舞】600【芳菲信】计时）：全量重生成，轴卡 413→418（+5 张 ssXw 成对轴），60 卡仅戳记，旧轴与四条 KPI 0 漂移，无重锁"` → exit 0。

| 项 | 实测 |
|---|---|
| 计数 | 60 角色 / 296 单技能 / 181 对比 / 288 注入 / **418 轴**（输出轴 414 ＋ 预设 4）/ exempt 1 |
| 改动面 | **61 文件 +252 −252** = 60 张角色卡（仅 `generatedAt` / `engine.git` / `engine.htmlSha` 戳记）＋ `manifest.json`；`manual-checklist.md` 抬头另提一笔（`9020b21`） |
| 去戳记内容差异 | **60 卡 0 条**（脚本剥 `generatedAt`/`engine` 后逐卡比 JSON） |
| 既有 413 轴 | **逐字节不变**（新 5 张轴对 lane 逐字节相同，见下） |
| 新 5 张轴 vs lane | `ssXwOn` 7,077 B / `ssXwOff` 6,433 B / `ssXwStop` 7,256 B / `ssXwExpire` 6,471 B / `ssXwReArm` 7,243 B **全部 `lane bytes == cur bytes`** |
| `relock` | `mode:"pending"`、`reason` = 上句原文、`oldValues` **0 条**、`history` 10 条（新条 `at 2026-12-06T08:58:48.479Z`、`oldValues` 空）；**本轮无任何数值重锁** |
| 四条 KPI | `plan_jin` **1,091,341** ｜ `plan_zanfei` **2,319,469** ｜ `plan_zanfei_50s_ref` **5,495,161** ｜ `plan_jin_60s_ref` **3,761,131** —— **一位未动** |
| 生成件指纹 | `engine.git d1fa2a2`、`engine.htmlSha 2019e41f…`、`engine.testBaseline {plan_jin:1091341, plan_zanfei:2319469}`、`files` 479 项、`counts.rotations 418` |

**一处如实记（重生成覆盖人工备注，已修复并同步）**：全量重生成把 4 张 J-71 人工核验 rotation 卡（`穗穗.feiC2@c1/c3`、`秧秧·玄翎.multiKill/multiNoKill`）的 `verifyNote` 由 J-71 人工备注刷成生成器默认文案（`verified` / `verifiedBy` / `verifiedAt` / `verifiedRef` 四字段与全部数值都**原样保留**）。集成侧把 `verifyNote` 逐字恢复为 J-71 原文，并同步 `manifest.files` 该 4 项的 `sha256`（`36c2ad05→75331c07`、`a4d7b568→be039243`、`e5ae85c8→57eb5a6a`、`2082ba3b→bcf75dd2`）。恢复后这 4 张卡与集成前 **逐字节相同**（`git status` 不再列出）。

## 6. 卡网（+5 张成对轴，轴卡 413 → 418）

五张轴都不设 `ssXwFfx` 之外的轴级输入（`ssXwIv` 取默认 6 秒）⇒ 差异只来自「芳菲信消耗量」与「在场 / 场地」两个变量。观测量 = `expect.effTotal`（异常效应伤害）＋逐行 `hits`（`xw1` 行的**位置与条数**）；直伤只在 `ssXwStop`（多一行 `穗穗 a01`）与 `ssXwReArm`（栖霞饮露双条件窗）被间接带动。

| 卡 | `ssXwFfx` | 轴（t / 角色 / 技能） | 命中 | `cumRaw` | `effTotal` | `xw1` 条数 | 实测时刻 |
|---|---|---|---|---|---|---|---|
| `穗穗.ssXwOn@c0` | **600** | 0 穗穗 r1 ｜ 1 延1 ｜ 2 千咲 a11 ｜ 8.5 千咲 a12 | 7 | **3,608.217** | **2,152.214** | **3** | 7 / 13 / 19 |
| `…ssXwOff` | **0** | 同上（逐行对齐） | 4 | 3,608.217 | **0** | **0** | — |
| `…ssXwStop` | 600 | 0 r1 ｜ 1 延1 ｜ **4 穗穗 a01** ｜ 10 千咲 a11 ｜ 18 千咲 a12 | 8 | **4,334.813** | 2,152.214 | 3 | **13 / 19 / 25** |
| `…ssXwExpire` | 600 | 0 r1 ｜ **22 穗穗 延1** ｜ 25 千咲 a11 | 4 | 3,608.217 | **395.687** | **1** | **28**（34 > 30 被丢） |
| `…ssXwReArm` | 600 | 0 r1 ｜ 1 延1 ｜ **8 延1** ｜ 9 千咲 a11 | 8 | **4,262.789** | **3,513.054** | **4** | **7 / 14 / 20 / 26** |

### 逐行归因（差额都能解释）

1. **`On` vs `Off`（只差 `ssXwFfx`）**：直伤 `cumRaw` **逐位相同 3,608.217**，差全在 `effTotal`（2,152.214 vs 0）与 3 条 `xw1` 行。逐层边际：1 层 **395.687**（`Expire`）、2 层 **1,113.092**（+717.405）、3 层 **2,152.214**（+1,039.122）、4 层 **3,513.054**（+1,360.840）—— 比值 `1 : 1.8131 : 2.6262 : 3.4393` 与【霜渐效应】的 `f(n)=0.1992n+0.0458`（n=1..4 → `1 : 1.8129 : 2.6260 : 3.4384`）**逐位吻合** ⇒ 每一跳都是「1 层附加 + 即时结算」，没有第二套口径混进来。
2. **`Stop`（回前台暂停）**：`cumRaw` 的 **+726.596** = 多出来的 `穗穗 a01@4` 直伤；`effTotal` 与 `On` **逐位相同**（仍 3 层）；**判据在顺序上** —— 三跳整体后移 6 秒到 **13 / 19 / 25**（`[4,10)` 的暂停量），**不是** 7/13/19（把暂停当没暂停）、**也不是** 2 跳（把暂停当清零）。
3. **`Expire`（场地到期终止）**：第 1 跳 28 在窗内（`effTotal 395.687`），第 2 跳 **34 > `until=30`** ⇒ 整行被丢弃 ⇒ 只有 1 条 `xw1`。这就是「终止 ≠ 暂停」的判据：若实现成暂停，34 那行会照打（多 1 层 = 1,113.092）。
4. **`ReArm`（再次延奏重起算）**：`xw1` **4 条** = 旧链第 1 跳（7）＋新链三跳（**14 / 20 / 26**），`effTotal 3,513.054`（4 层）；**13 那行不存在**（世代票作废）⇒ 不是「两条链并行」（那会是 5 条）。`cumRaw` 的 **+654.572**（4,262.789 − 3,608.217）= `千咲 a11@9` 吃到了**栖霞饮露【生漪】双条件窗**（`pair{霜渐,heal}`）：`xw1@7` 附加霜渐 + `延1@8` 的治疗都在 6 秒内 ⇒ `wp:穗穗:0` 进 `buffIds`；`On` 的 `a11@2` 那时**还没有**霜渐（第一跳在 7）⇒ 不带该 id。**这是机制真的生效的副产品，不是串味**。
5. **`buffIds` 侧证（附加是"真"的）**：`xw1` 行与之后的命中带 **`sui_effcap_dyn`**（山河水境「附加对应异常效应 ⇒ 层数上限 +3」）与 **`ylhc_p5c`**（羽落空尘 5 件套「每次附加霜渐 ⇒ 全队攻击」）⇒【翾舞】的附加**走的是普通附加通路**（这正是拒绝 `auto:true` 的原因）。

**没有假闸**：`On/Off` 两臂逐行对齐、只差 `ssXwFfx`，且 `cumRaw` 逐位相同 ⇒ 差值只能来自【翾舞】的附加与结算（不是 D205 的「两臂恒等」）。

## 7. 指纹归档与归因

**新档**：`_backup\suisiui\post\fp-archive-suisiui.json`（`tag suisiui` / `git fd90abc` / `htmlSha 2019e41f…` / 60 角色 / **2,735,882 B**）。`_backup` 被 gitignore ⇒ 档**只落盘不入库**。

| 对比 | 读数 |
|---|---|
| **vs casttypes 档**（`_backup\casttypes\post\fp-archive-casttypes.json`） | **60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0 ｜ 结论：✓ 与存档逐行等价** |
| 顶层结构 | **`axes` 与 casttypes 档逐字节相同**（`json.dumps(sort_keys)` 相等）；排除 `tag`/`at`/`git` 后**唯一**顶层差异 = **`htmlSha`**（本批引擎 +194 −9） |

**为什么 0 差异是「条件不达」而不是「覆盖缺口」**（D396），三条可复验的结构事实：

1. **`AXES` 里没有任何一张指纹轴设置 `ssXwFfx`**（默认 0 = 不建模）⇒ 五张新轴不进指纹轴集合（`grep ssXwOn _scripts\migrate-fingerprint.mjs` **0 命中**）；
2. `ssXwIv` 默认 6 秒，而 `autoSeq` 只在「延奏那一刻 `res.xwStart` 被写」时才排程 —— 旧轴里穗穗的延奏**没有一次**在【山河水境】开着的窗内发生（`ssXwFfx` 也恒 0）⇒ `_seqArm` 对旧轴**结构性 no-op**；
3. **C697 ⑦「无场地」臂**实跑 `xw` 四键 `{start:-1,until:0,gen:0,done:0}`、`xw1` 0 条 ⇒ 与「默认未进入」逐位相同（test-engine 常驻守）。

## 8. 九闸（完全访问档）

`node _scripts\verify-all.mjs --tag suisiui-final --vs-archive _backup\suisiui\post\fp-archive-suisiui.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 61.7s**（exit 0）；明细 `_work\verify\suisiui-final\*.log`。

| 闸 | 读数（原始末行摘要） |
|---|---|
| `fingerprint` | **4233 行 / 差异 0 / exit 0** |
| `vs-archive` | **差异 0 / exit 0** |
| `baseline-run` | **1244/1244 / exit 0 ｜闸0 ✓｜闸2 19/19**（闸0 **60 角色卡 / 418 轴卡（输出轴 414 ＋ 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1**、文件面 **478**；闸1b 三处逐字相等；闸1c **verified 144 张 = 人工登记齐全 4 ＋ v443 前自动升格 140**；汇总：权威 `verified` 漂移 **0**、未核 `pending` 漂移 **0**、`exempt` **1**；`结论：✓ 全绿`） |
| `test-engine` | **693 项 / exit 0**（`全部通过 (693 项)`；C697 九组全 true；C696 覆盖 1342/1352、缺失 10、反向四发全真） |
| `test-engine@sandbox` | `[SKIP]` —— 由独立受限令牌子会话补跑（见 §9），**跳过 ≠ 通过** |
| `schema-check` | **H=0 ｜ W 73（S3 72 / S4 1）/ exit 0**（`结论：结构契约通过`，`S5：H 0 ｜ W 0` 含新六条 `autoSeq` 契约） |
| `audit-duplicates` | **⑥=0 ｜ ⑦=0 / exit 0** |
| `audit-role-branches --strict` | **真分支 0 处 / exit 0** |
| `phase-fields` | **踩点 0 条 / PASS / exit 0**（464 rules：463 → +1 条「入仙游碧落」） |
| `domtest` | **9/9 支 / 失败 0 / exit 0** |

跑后 `git status --short` 只多 `_scripts/baseline/report/manual-checklist.md`（抬头时间戳，已单独提交 `9020b21`），其余只剩两个既有未跟踪项 ⇒ **受测件 0 变动**。

**交付 HEAD 复跑**（docs 提交 `51b4c1d` 之后）：`verify-all --tag suisiui-final-head --vs-archive <同一新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 70.7s**，逐项读数与上表**逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1244**·闸0 ✓·闸2 19/19｜test-engine **693**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只剩两个既有未跟踪项 ⇒ **受测件 0 变动**；明细 `_work\verify\suisiui-final-head\*`。相对受测件 HEAD（`9020b21`）只多 **Markdown**（`AGENTS.md` / `MEMORY` / `WORKLOG` / 98 / 112 ＋ 本报告）⇒ 受限令牌档四闸与九闸指向**同一份生产件**。

## 9. 受限令牌档（`workspace-write` 子会话 · 串行四闸 ＋ 受测件哈希）

- 子会话 **`10bb1971bb79b07e60`**（权限档 `workspace-write`，工作区 = 项目根，**未申请提权、无 git 写操作**）
- **HEAD `9020b21b96021e09df7f61cf888917bb124a58a6` 跑前 = 跑后**；`git status --porcelain` 跑前 = 跑后 = `?? _export/` ＋ `?? ui-v2.zip`（逐字相同）
- **四闸串行，全 exit 0**：

| 闸 | 读数（原始末行/关键行） |
|---|---|
| `test-engine` | **`全部通过 (693 项)`**、行首 `  FAIL ` **0** 条（34s） |
| `baseline-run` | **`汇总：1244/1244 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`**、`结论：✓ 全绿（退出码 0）`（闸0 **60 角色卡 / 418 轴卡（输出轴 414 ＋ 预设 4）/ 296 / 181 / 288 / 1**、文件面 **478**；闸1b 三处逐字相等；闸1c **verified 144 张 = 人工 4 ＋ 遗留 140**） |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过`** |
| `migrate-fingerprint --vs-archive <新档>` | **`60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`**、`结论：✓ 与存档逐行等价` |

- **受测件 947 件 / 25,552,315 B**（范围：`鸣潮伤害模拟器.html` ＋ `data\**\*.js` ＋ `_scripts\**` 递归全部文件 ＋ `serve.py`），`sha256` ＋ `size` 比对：**changed 1 / missing 0 / added 0**；收尾 `hash-final` 与 `hash-pre` 同为 **changed 1 / 0 / 0**
- 唯一变动件 = **`_scripts\baseline\report\latest.json`**（`b51c482d…` → `fc34476e…`，**大小不变 181,025 B**）：`.gitignore:60` 显式忽略的**生成物**，`baseline-run` 每次运行都会重写（内容只有 `at` 时间戳与 `ms` 计时字段变，counts/engine/manifestSha 与闸输出一致；git 侧无 diff）⇒ **946 件生产受测件 0 变动**
- **无 EPERM、无 `EACCES` / `spawnSync` / `Access is denied`、没有任何子判据被跳过**（本轮受限档 `C454` 也真跑了：`全库 1244 张子卡…verified 144（人工 4 ｜ 遗留 140 ｜ 名单外新出的无登记 0）`）⇒ **两档末行项数一致（693 = 693）**
- 日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\suisiui-sandbox\`（`test-engine.log` / `baseline-run.log` / `schema-check.log` / `fingerprint.log` / `hash-pre.txt` / `hash-post.txt` / `hash-final.txt` / `hash-diff.txt` / `hash-final-diff.txt` / `pre.txt` / `post.txt`）
- ★ 如实记：子会话按我给的**短 sha `9020b21` 前缀**去 `git cat-file` 查完整 sha 时报 `fatal: could not get object info`（我在任务书里把完整 sha 写错成 `9020b215c38a…`）；实际 HEAD 短 sha 一致、四闸与哈希均在该 HEAD 上跑 —— 属任务书笔误，不影响任何读数。

## 10. 反向自证（三发，本会话在合并树上做，**都逐字节还原**）

| 发 | 改法（文件级） | 改后实测 | 还原证据 |
|---|---|---|---|
| **A 引擎侧** | 摘掉到点派发那一行：`if (ev.seqTick && !_seqTick(ev, Number(ev.t) || 0)) continue;` → `if (false && ev.seqTick) continue;` | `test-engine` **失败 1 项 / 共 693**（唯一 **C697**，分组 `[true,false,false,false,false,false,true,false]`）；`baseline-run` **1241/1244**（红 3 张 = `ssXwOn` / `ssXwStop` / `ssXwReArm`） | `sha256 2019e41f…` / **1,378,159 B** / CRLF **0** 逐位 |
| **B 数据侧** | 「入【仙游碧落】」规则的 `set` 四键清空（`set: { xwStart:"t", xwUntil:"t + 30", xwGen:"res.xwGen + 1", xwDone:0 }` → `set: {}`） | `test-engine` **失败 1 项**（C697 形状组 `null`）；`baseline-run` **1240/1244**（红 **4 张** = `ssXwOn/Stop/Expire/ReArm`） | `sha256 a707bed1…a4` / **867,999 B** / CRLF **9,540** 逐位 |
| **C 契约侧** | `countFrom.tiers` 顺序写反 `[[200,1],[400,2],[600,3]]` → `[[600,3],[400,2],[200,1]]` | `schema-check` **`S5：H 4`**（升序 ×2 ＋ 次数递增 ×2）、`结论：存在 4 条硬错误`、**exit 1** | 还原后 `S5：H 0 ｜ W 0`、`结论：结构契约通过` |

**复绿实测（还原后同轮）**：`test-engine` **`全部通过 (693 项)`** ＋ `baseline-run` **1244/1244 · 漂移 0/0 · exempt 1** ＋ `schema-check` **H=0 · W73（S3 72 / S4 1 / S5 0）**。三发都在**独占窗口**内做、每发之间互不重叠，跑完立即逐位还原并复跑（D203）。

## 11. 登记 / 边界 / 未完成

| 项 | 结论 |
|---|---|
| `DATA_APPROX` | **+0 / −0**（仍 **27 条 / wired 13**）：「6 秒」不是近似登记项，而是**轴级输入 + 固定默认**（与 `ssYanlan`/`ssC2Pos` 同处置）；原文没给数的那一项已在 98 §73 点名登记 |
| 新增 J | **J-132**（98 §73 / 112 §7.163）；**J-128 未被占用/覆盖** |
| C 号 | **C697**（lane 原写 C696，16:45 编号协调后改；C696 归 `parallel/casttypes`，两笔在合并树里**并存**） |
| 未建模三条 | ①【重明照影】6 秒窗（**无乘区读者** ⇒ 不建窗、也不假装 `ss_shanhe_er_dmg` 已自动）；②【翾舞】的「回复生命值」（量原文未给 ⇒ 记 0）；③ ≥400 档那条（仍静态条目 + 轴行勾选） |
| 已知边界三条 | ① `ssXwFfx` 是**整条轴共用**的（同一轴里多次延奏都按同一点数算）⇒ 多次不同消耗请拆轴；② **同刻多行**：在场时间线按「晚于延奏那一行」切片（实测无差）；③ `seqTick` 派生行**不进**「下一位登场角色」/不算登场/不算受击/不算协同/不算同奏（9 处接线） |
| 既有缺陷（本批不动、登记） | **C219 的 `&& o.dualBad…/pendBad…` 与 `n219` 也被行尾注释吞掉**（v601 casttypes 引入的写法，与本批 C224 同型）。集成时**只修 C224**（C697 的 C224 改口正好经过那一行），C219 保持原样以免越界改判据 —— 下次动 C219 时按 C224 同法恢复 |
| 材料哈希（实测） | `鸣潮伤害模拟器.html` **`2019e41f…` / 1,378,159 B / CRLF 0** ｜ `data\机制-状态.js` **`a707bed1…` / 867,999 B / CRLF 9,540** ｜ `data\角色-技能.js` **`6e3f3dd1…` / 1,028,283 B / CRLF 0** ｜ `_scripts\test-engine.mjs` **`14892eba…` / 3,729,268 B** ｜ `_scripts\schema-check.mjs` **`0803eaba…` / 206,383 B / CRLF 2,793** ｜ `_scripts\baseline-gen.mjs` **`f427f38f…` / 568,012 B** |
| ★ lane 报告的两处数字与实际不符（如实记） | lane 报告 §7 写 `html sha256 68df4bbd…`、`机制-状态.js 53259d49…`；**lane tip 的实际值 = `2019e41f…` 与 `a707bed1…`**（字节数与 CRLF 数一致：1,378,159 / CRLF 0、867,999 / CRLF 9,540）⇒ lane 报告那两个哈希前缀是笔误，**内容本身一致**（本批以实测为准） |
| 未做 | 未跑 `ui-v2` 测试（`ui-v2` **0 行改动**）、**未构建 `ui-v2/dist`**、未碰 `_export/` 与 `ui-v2.zip`、**未推送**；本批不构建 dist，待 datagen 集成后统一重建最终离线包 |
| 下一批入口 | 【重明照影】要变成真窗口，得先给它一个**乘区读者**（现在是静态条目 `ss_shanhe_er_dmg` + 轴行勾选）；【翾舞】的治疗量需原文数值 |

## 12. 材料

- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\suisiui-integration.md`
- lane 报告：`C:\002START\鸣潮伤害模拟器2\_work\parallel-lane-suisiui.md`
- 九闸日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\suisiui-final\`（`fingerprint.log` / `vs-archive.log` / `baseline-run.log` / `test-engine.log` / `schema-check.log` / `audit-duplicates.log` / `audit-role-branches.log` / `phase-fields.log` / `domtest.log`）
- 集成过程日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\suisiui\`（`test-engine-pre.txt` / `test-engine-pre2.txt` / `baseline-gen.txt` / `fp-new.txt` / `fp-vs-casttypes.txt` / `verify-all-final.txt`）
- 指纹档：`C:\002START\鸣潮伤害模拟器2\_backup\suisiui\post\fp-archive-suisiui.json`
- 文档：98 **§73**、112 **§7.163**、26 **§4.152**、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`AGENTS.md`