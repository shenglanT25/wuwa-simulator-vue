# parallel/lane-ls · 洛瑟菈 `modeSwitch` 数据规则与窗口生命周期

- 工作区 `C:\002START\ww-parallel\lane-ls` ｜ 分支 `parallel/ls` ｜ 基线 `4dbaa7e`（cons 集成回执）
- 派单：数字助理 2026-12-05 19:58 —— 「确认 EV1 引擎能力是否已足够；补缺失的 `on:"modeSwitch"` 数据规则 / 资源清理 /
  旧窗终止 / 切回不复活，确保声骸与霜渐模态技能、层数、30 秒窗正确；同模态切换不清层。新增 C671 与必要成对轴/探针，
  四闸 + `phase-fields`，报告本文件，显式路径提交 `parallel/ls`。不跑 verify-all/两档，不构建 dist。」
- 原文依据：`_scripts\_appfeng-cache\1109.json`（洛瑟菈）—— `skill[2]` 记忆宫殿（既视感/胶卷/变焦/遗忘）、
  `skill[5]` 蒙太奇、`skill[6]` 慢镜头、`mingzuo[1]` 酣睡的月光（2 链）。四处都写了 **「洛瑟菈切换模态时…（该/上述）效果提前结束」**。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **EV1 引擎够不够** | **不够 —— 三处缺口**（都有实测证据）：**G1** `onlyMode` 只有消费门、没有开窗门（异模态施放会在 `buffMap` 里留下会复活的「幽灵窗」）；**G2** 命中遍的 `onlyMode` 读**受益者**模态（队伍级模态条目对队友恒不生效，实测绯雪一手都吃不到慢镜头的 -8% 冷凝抗）；**G3** 2 链【酣睡的月光】两条是 `dur:999` 常驻近似、`schema-check` 禁止挂 `modeWin` ⇒ 「提前结束」无处落地（切回会复活） |
| **缺的 `on:"modeSwitch"` 数据规则** | **确实缺**：EV1 只做了 `stack.<id>.mode`（清层）与 `modeWin:true`（删有限长窗），**没有任何数据规则接这个事件**。本批补 **1 条**（`DATA_STATES.洛瑟菈.rules` ⑤）：`chainMin:2` + `if:"evRealSwitch"` + `set:{c2win:0}` + `buff:[{id:"ls_c2_gndeep",off:true},{id:"ls_c2_skl",off:true}]` |
| **资源清理 / 旧窗终止 / 切回不复活** | 层数（胶卷/变焦）与三扇 30 秒窗（蒙太奇 60%、慢镜头 -8% / +25%）**EV1 已经够**（C667 ③④ 守，本批补「声骸→霜渐」方向）；**2 链两条**由本批数据规则 + `resGate:{res:"c2win"}` 补齐（切回不复活，只有 a21 历历在目能恢复） |
| **同模态切换不清层** | 引擎 `realSwitch` 已守；本批把同一条判据交到数据侧（新表达式变量 `evFromMode` / `evRealSwitch`），规则用 `if:"evRealSwitch"` 挡掉「原地切一下」 |
| **顺带修掉（同族）** | `ls_c2_skl` 缺 `scope:"team"`（原文「**队伍中的角色**声骸技能伤害加成提升40%」）⇒ 旧条目只给洛瑟菈自己，队友一手都吃不到 |
| **新增测试** | **C671**（七组：形状/开窗门/三臂/2 链存续/团队归属/同模态/反向四发）；`test-engine` **666 → 667** |
| **新增成对轴** | `rotation/洛瑟菈.msKeep@c3` **262,929** ↔ `.msSwitch@c3` **253,838**（切走再切回，末拍 a41 111,363→102,272 = ÷1.088889 的 `ls_gy_res` -8% 冷凝抗）↔ `.msSame@c3` **262,929**（同模态 ≡ keep）；`rotation/洛瑟菈.msSklKeep@c3` **96,392** ↔ `.msSklCut@c3` **75,367**（声骸半边，收件人 = 西格莉卡 `a11`，真·声骸伤害类型；30,510→19,998） |
| **闸** | `test-engine` **667/667**｜`baseline-run` **1207/1207 · 漂移 0/0 · exempt 1**（闸0 ✓ / 闸1b 逐字 / 闸2 19/19）｜`schema-check` **H=0 · W73（S3 72 / S4 1）**（未新增告警）｜`migrate-fingerprint` **4067 行 / 内部差异 0**；`--vs-archive cons-final` = **6 行 / 6 硬失败，全部是「纯账本」**（心（电磁）谐1 ×2 行 ×3 链，累计逐位相同）｜`phase-fields` **PASS · 踩点 0（444 rules / 22 档位）** |
| **数字** | 四条 KPI **一位未动**：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**（baseline-run 闸1b 三处逐字相等验证） |

---

## 1. EV1 能力体检（先测，再改）

探针 `.jxai\tmp\ls\probe1b.mjs`（改前）与 `probe2.mjs`（改后），同一台引擎、同一组轴：

| # | 场景 | 改前 | 改后 | 判定 |
|---|---|---|---|---|
| A | 洛瑟菈霜渐模态施放追光(e21) → **队友绯雪**（无模态体系）命中 | 伤害 `700.1797798701841 → 700.1797798701841`（**一位不差**）、`buffIds` 里 **0 条 `ls_gy_*`** | `700.1797798701841 → 762.4179825253116`（×1.088888888…）、`buffIds` 含 `ls_gy_res` | **G2 缺口成立**（`modeOfChr('绯雪')` 回落 `"震谐"` ⇒ 队伍级模态条目对队友恒不生效） |
| B | 洛瑟菈**声骸**模态施放 延1 + e21（霜渐那两扇本不该开）→ 切到霜渐 → 断舍离命中 | `ls_gy_res`（窗 `[0,30]`）**凭空复活**、`a41@6` 的 `buffIds` 里出现它 | 窗一扇都不建（终态只剩 1 链那扇 10 秒暴击窗），切到霜渐后也不出现 | **G1 缺口成立**（开窗不看模态 ⇒ 切回会复活） |
| C | 霜渐开窗 → 切声骸 → 切回霜渐 | 三扇 30 秒窗按 `modeWin` 删除、切回不复活 ✔ | 同（未变） | EV1 这边**够用** |
| D | 2 链：a21 开 2 链两条 → 切声骸 → 切回霜渐 → 命中 | 切回后**复活**（`ls_c2_gndeep` 仍在 `buffIds`） | 切走当拍撤窗、`c2win=0` ⇒ 切回**不复活**，重新 a21 才回来 | **G3 缺口成立**（只有数据规则 + `resGate` 能表达） |
| E | 同模态切换（霜渐→霜渐） | 层数不清 ✔（`realSwitch`） | 同；且数据侧 `if:"evRealSwitch"` 也把「原地切」挡掉（`c2win` 仍 1） | EV1 够用，本批把判据交到数据侧 |
| F | 异模态施放 延1/e21 的窗 | 两模态的窗**全都建**（`ls_yy_gndeep` / `ls_gy_res` / `ls_gy_skl` 同时躺在 `buffMap` 里） | 只建本模态那一扇 | 同 G1 |

> 三条缺口的共同点：**`onlyMode` 原来是「消费侧判据」，被当成「存在性判据」用**。EV1 把「模态」从常量变成时间线以后，
> 这两件事不再等价 —— 一扇窗「在不在表里」必须按开窗那一刻的模态判。

---

## 2. 改法（引擎 3 处 + 数据 4 处）

### 2.1 引擎（`鸣潮伤害模拟器.html`，+61/−5）

| # | 位置 | 改动 | 为什么 |
|---|---|---|---|
| E1 | `Engine.Buff.isActive`（`resGate` 之后） | 新增 **`onlyMode` 写侧门**：按**归属者**（`Engine.Buff.cfgOf(b)`）的模态判，不符合 ⇒ 不开窗 | 开窗/续窗的**唯一入口**（`TL.triggerBuffs` 与 `TL.lateTrig` 共用）。修 G1；与消费门同源同词 |
| E2 | `Engine.Damage.hit`（buff 循环里的 onlyMode） | 判据从 `modeOfChr(chr)`（受益者）改成 `modeOfChr(b.chr \|\| chr)`（归属者） | 修 G2；与 `effBoostOf`（v393 起就是 `b.chr`）**同一份口径**，两处不再分叉 |
| E3 | `Mech.eventStep` 的 `modeWin` 删除段 | 只删「**切换者自己的**」那扇窗（`chrSame(b.chr \|\| b.owner, subj)`） | 「提前结束」的原文主语是洛瑟菈；她切模态不该顺手删别人（心 / 以后任何双模态角色）挂在同名旧模态上的窗 —— 防跨角色串删 |
| E4 | `Mech.eventStep` 的 `_evExtra` + `_fn` 绑定表 | 新增 **`evFromMode`**（切换前的模态）与 **`evRealSwitch`**（是否真换了模态） | 原文的「提前结束」只写在**切走**那一拍；事件档原先只有 `evMode`（新模态）⇒ 数据侧无法排除「同模态切换」 |

> 没有新增派发器、没有新增事件类型、没有按角色名写死任何东西（三条判据都只认字段）。

### 2.2 数据（`data\机制-状态.js` +50 / `data\增益-BUFFS.js` +13）

| # | 位置 | 改动 |
|---|---|---|
| D1 | `DATA_STATES.洛瑟菈.res.c2win` | 新资源 `{max:1, init:1}`（0/1 旗标，语义 = 「本模态内的 2 链效果是否存续」）。**`init:1` 是「追忆窗口未建模」的等价保留** —— 没有 `modeSwitch` 行的轴与改动前**逐位等价** |
| D2 | `DATA_STATES.洛瑟菈.stack.c2win` | `{max:1, decay:"none"}` —— 不衰减、只由两条规则读写，给 `resGate` 提供读值口（`Mech.stackLive` ⇒ `_liveN`） |
| D3 | 规则 ①（a21 历历在目） | 追加 `set:{c2win:1}` —— 「施放共鸣解放·历历在目时…」是 2 链的**唯一恢复点**（切过模态之后靠它） |
| D4 | **规则 ⑤（新增，`on:"modeSwitch"`）** | `chainMin:2` + `if:"evRealSwitch"` + `set:{c2win:0}` + `buff:[{id:"ls_c2_gndeep",off:true},{id:"ls_c2_skl",off:true}]`；`why` 写原文。**不**重复清胶卷/变焦/三扇 30 秒窗（那是 `stack.mode` / `modeWin` 的活，唯一出处） |
| D5 | `ls_c2_gndeep` / `ls_c2_skl` | 追加 `resGate:{res:"c2win", min:1}` —— 切过模态之后**不再开窗**（`off` 撤掉的是已开的那扇；门挡的是「下一次命中又把它点亮」） |
| D6 | `ls_c2_skl` | 追加 `scope:"team"` —— 原文「**队伍中的角色**声骸技能伤害加成提升40%」；旧条目没有归属字段，被命中遍的「角色专属」分支锁在洛瑟菈自己身上 |

### 2.3 静态契约（`_scripts/schema-check.mjs`，+49/−30）

| 规则 | 内容 |
|---|---|
| S5c-2 ②（新） | 轴行 `modeSwitch` 的 `mode` 必须是**该角色真有的模态**（`CHAR_MODES`）；主体没有模态体系直接判红。拼错的模态名会让两条支线**同时静默失效**（清层比不到 + 规则判定全 false） |
| S5 ⑥（新） | `DATA_BUFFS` 的 `onlyMode` 必须是**该条目归属者真有的模态**（`b.chainOf \|\| b.chr`）；`chr:"*"` 且无 `chainOf` ⇒ 判红（「按谁的模态判」不唯一） |
| `ID_TPL_VARS` | 登记 `evFromMode` / `evRealSwitch`（与引擎 `_fn` 绑定表成对） |

---

## 3. 测试

### 3.1 C671（新增，七组）

| 组 | 断言 | 实测 |
|---|---|---|
| ① 形状 | `stack.juan/jiao.mode`、`res.c2win(init1/max1)`、`stack.c2win(decay none)`、`modeSwitch` 规则逐字段（`chainMin/if/set/buff`）、两条 `resGate`、`onlyMode`、`scope:team` 三处、a21 的 `set`、引擎源码锚（写侧门 / 归属者模态 / `modeWin` 归属校验 / `evFromMode`+`evRealSwitch`）| 全 true |
| ② 开窗门（幽灵窗） | 声骸模态施放 延1+e21 ⇒ 霜渐窗一扇不建，切霜渐后也不出现；同轴霜渐施放 ⇒ 三扇齐开（且声骸半边**不**开）；直调 `isActive` 本模态 on / 异模态 off | `["ls_c1_crit"]` / 同轴 `["ls_c2_gndeep","ls_c2_skl","ls_yy_gndeep","ls_c1_crit","ls_gy_res"]` / `[true,false]` |
| ③ 三臂（窗口生命周期） | keep 与 same 累计**逐位相同**；cut 显著更小；cut 末拍只剩 `ls_c1_crit`；keep 末拍三扇全在；三臂命中数相同（事件行不产命中） | `29303.750 / 28414.016 / 29303.750`，命中 `5 / 5` |
| ④ 2 链存续 | a21 后 `ls_c2_gndeep` 在；切走 ⇒ 撤窗 + `c2win=0`；切回 + 命中 ⇒ **仍不在**；重新 a21 ⇒ 回来 | `[["ls_c2_gndeep"],[],[],["ls_c2_gndeep"]]`、`c2win=[0,0,1]` |
| ⑤ 团队归属（G2） | 霜渐：绯雪命中含 `ls_gy_res`、比值 ×1.088889；摘 `scope:"team"` ⇒ 队友不吃（比值 1）；声骸：西格莉卡 `a11` 含 `ls_gy_skl`+`ls_c2_skl`+`ls_jiao_cdm`、比值 ×1.372865；切走后 ids 空；摘 `ls_c2_skl` 的 team ⇒ 只剩两声骸窗 | 全部符合 |
| ⑥ 同模态切换 | 累计 / 胶卷 / `c2win` / 窗集合与「无事件轴」逐位相同 | `18743.158/18743.158`、胶卷 `[8,8]`、`c2win=[1,1]` |
| ⑦ 反向四发 | 摘规则 ⇒ `c2win=1` 且切回**复活**；摘 `resGate` ⇒ 切回复活；`if` 放宽成 `"true"` ⇒ 同模态切换也清 0；全部逐位还原；`__RESGATE_MISS` 无 `ls_c2_*` | 全 true |

### 3.2 既有断言改口（**判据一律不放宽**）

| 编号 | 改口内容 | 理由 |
|---|---|---|
| C667 ④ | 「永久 2 链条目仍在 = [true,true]」→「霜渐半边/声骸半边切后都不在」+ **注入合成条目**证明「引擎不按 onlyMode 一刀切」+ 补「声骸→霜渐」方向的删窗 | 写侧门让 `ls_c2_skl` 在霜渐模态里**从未开过**；2 链两条被**数据规则**合法撤掉。原来拿 2 链当「不删」的证人，现在换成合成条目 —— 判断本身保留得更硬 |
| C477 登记表 | 新增 `["洛瑟菈", 0, 2]` | a21 是共鸣回路本体（0 链就有胶卷，不能挂链门），`why` 点了「2 链」⇒ 按该闸的设计**登记**（门在消费侧：两条 C2 自带 `chain:2` + `resGate`） |
| C515 ① | 「全库带 `resGate` 的正好 2 条」→ **4 条逐条点名**（两条 xlls + 两条 C2） | 仍是精确清单 |
| C660 ① | 全库 `stack` 24→**25** 条、`none` 3→**4**（+`洛瑟菈.c2win`）；layer 两名 / tick 一名逐字不动 | 计数跟着数据走 |

---

## 4. 卡网（5 张成对轴 + 2 个角色重锁）

| 卡 | 链 | 累计 | 判据 |
|---|---|---|---|
| `rotation/洛瑟菈.msKeep@c3` | 3 | **262,929** | 不切：三扇窗 + 2 链两条全在（末拍 a41 **111,363**） |
| `rotation/洛瑟菈.msSwitch@c3` | 3 | **253,838** | 切声骸再切回霜渐：末拍 a41 **102,272**（= 111,363 ÷ 1.088889，掉的那部分正是 `ls_gy_res` 的 -8% 冷凝抗）⇒ **切回不复活**；两扇 `effectdeep`（蒙太奇 60% / 2 链 80%）只在「霜渐本体开关」打开时才有数字，本卡以 **`buffIds` 三扇并存 / 全消失** 为判据 |
| `rotation/洛瑟菈.msSame@c3` | 3 | **262,929** | 同模态切换 ≡ keep（**逐位相同**；反向改成切声骸就退化成 `msSwitch`） |
| `rotation/洛瑟菈.msSklKeep@c3` | 3 | **96,392** | 声骸模态：西格莉卡 `a11` **30,510**（吃 +40%/+25%/变焦） |
| `rotation/洛瑟菈.msSklCut@c3` | 3 | **75,367** | 切霜渐再切回声骸：`a11` **19,998**（窗删了不复活）→ 比值 **×1.5257** |

重锁（`manifest.relock.oldValues` **4 条**，`--relock=pending`）：

| 文件 | from → to | 性质 |
|---|---|---|
| `rotation/洛瑟菈.xlRitualNext@c0` | `41,866 → 42,847`（`cumRaw` 41866.053→42846.831；散华三击 ×1.088889） | **数值**（G2 修正：散华三击真的该吃 -8% 冷凝抗） |
| `rotation/心@c1 / @c3 / @c6` | 只有 `expect.hits[15].buffIds` 少一条 `xin_c1_same` | **纯账本**（写侧门：同奏专属窗不再出现在电磁模态的账里；累计逐位相同） |

---

## 5. 闸（逐条真实输出）

| 闸 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **全部通过（667 项）**，exit 0（666 + C671） |
| `node _scripts\baseline-run.mjs` | **1207/1207 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜6983 ms；闸0 = 60 角色卡 / **381 轴卡（预设 4）** / 单技能 296 / 对比 181 / 注入 288 / exempt 1；闸1b `plan_jin 1,091,341` / `plan_zanfei 2,319,469` 三处逐字；闸2 反向自证 19/19 |
| `node _scripts\schema-check.mjs` | **结构契约通过**，exit 0；**H=0**（S0~S5 全 0），W = **S3 72 / S4 1**（与本批前一致，未新增告警） |
| `node _scripts\migrate-fingerprint.mjs` | **4067 行 / 差异 0**，exit 0（内部 legacy on/off 等价） |
| `node _scripts\migrate-fingerprint.mjs --vs-archive <主库 cons-final 档>` | **4067 行逐行比对：差异 6 行 / 硬失败 6**，全部在 **心（电磁）链 1/3/6**、全部是 `buffIds` 少 `xin_c1_same`、**每轴累计逐位相同**（526798.4229316381 = 526798.4229316381 等）⇒ **有意差异（纯账本）**，待集成时拍新档 |
| `node _scripts\phase-fields.mjs` | exit 0；**444 条 rules / 22 档位 / 43 字段**；**现存规则踩 ✗ 格 0 条** |

> ⚠ 本克隆里没有 `_backup\`（`.gitignore` 掉），`--vs-archive` 用的是**主库**
> `C:\002START\鸣潮伤害模拟器2\_backup\cons-final\post\fp-archive-cons-final.json`（tag `cons-final`、git `85c10cb`、4067 行）。

---

## 6. 反向自证（外改坏 3 发，全部逐位还原）

| 发 | 改坏处 | 期望 | 实测 |
|---|---|---|---|
| R1 | 删掉 `DATA_STATES.洛瑟菈.rules` 的 `on:"modeSwitch"` 整条 | 2 链「切回不复活」失效 | **C667 FAIL + C671 FAIL**（`C671` ⑦「摘规则 c2win=1 / 切回 ids 含 `ls_c2_gndeep`」）；还原后 667 复绿 |
| R2 | 摘掉 `Engine.Buff.isActive` 的 `onlyMode` 写侧门 | 幽灵窗重新出现 | **只有 C671 FAIL**（①源码锚 + ②`["ls_c1_crit"]` ⇄ 同轴 `["ls_c2_gndeep","ls_c2_skl",…]`）；还原后复绿 |
| R3 | 命中遍 onlyMode 退回 `modeOfChr(chr)`（受益者） | 队伍级模态条目对队友失效 | **只有 C671 FAIL**（①`ownerMode` 锚 + ⑤绯雪 ids 空/比值 1）；还原后复绿 |

**事故与如实记录**：R2/R3 第一次是用 Python 整文件读写做的，把 html 的 **LF 变成了 CRLF**（全文件 19026 行重写），
连带 C452（源码行扫描类断言）假红；随即改为**按字节替换**（`\.jxai\tmp\ls\patch-html.py`，快照 → 改坏 → 还原），
CRLF 全部还原为 LF（`git diff` 只剩 61 增 5 删的真实改动），C452 复绿。**结论：反向自证的读数以 R2/R3 第二次为准。**

---

## 7. 边界与未做（照实登记）

1. **2 链的「追忆状态 + 退出后保留 30 秒」仍未建模**：`c2win` 的 `init:1` 就是这条近似的等价保留（本批只减掉「切过模态之后」的那一段，不动没有 `modeSwitch` 的轴）。要真做，需要 a21 起窗 + a41 退出 + 30 秒保留的状态机（另批）。
2. **蒙太奇声骸半边（「下一个登场角色声骸技能伤害加深50%/14秒；切换至其他角色或洛瑟菈切换模态时提前结束」）仍缺**：本批只补了它的「归属」与「模态门」两件基础能力（`scope:team` 归属、`modeWin` 删窗），窗口本体未建（98 号原有登记，未变）。
3. **洛瑟菈自己的 `a11`/`a41` 在数据里仍是「普攻」伤害类型**（原文「声骸模态下此次伤害为声骸技能伤害」是动态类型）⇒ 声骸两条在她的自有伤害上**结构性看不见**；本批的声骸成对轴因此改用**队友真·声骸技能**（西格莉卡 `a11`）当收件人。
4. **事件行仍不进指纹 `AXES`**：本批新增的 5 张成对轴在 `baseline-run` 里（381 张），但指纹仍按 `rotations/洛瑟菈@c{0,1,3,6}` 取行（4067 行未变）。「事件行在长轴上不改数字」这条性质由 C666⑤ / C671③ 承担；**把事件轴接进指纹**建议单开一批（改 `OFFICIAL` 取卡规则，属结构性改动）。
5. `--vs-archive` 的 6 行有意差异（心 电磁 谐1 账本）需要集成任务**拍新档**；本 lane 不建 `_backup`。
6. 未跑 `verify-all`、两档串行、`domtest`；未构建 `ui-v2/dist`（派单明确不做）。

---

## 8. 文件与提交

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | **+61/−5**：写侧 onlyMode 门、命中遍归属者模态、`modeWin` 归属校验、`evFromMode`/`evRealSwitch`（含 `_fn` 绑定） |
| `data\机制-状态.js` | **+50/−3**：`res.c2win` / `stack.c2win` / 规则 ① 的 `set` / **规则 ⑤ `on:"modeSwitch"`** / 注释与 `note` 回写 |
| `data\增益-BUFFS.js` | **+13/−2**：两条 C2 的 `resGate` + `ls_c2_skl` 的 `scope:"team"` + 判据注释 |
| `_scripts\schema-check.mjs` | **+49/−30**：S5c-2 ②、S5 ⑥、`ID_TPL_VARS` |
| `_scripts\test-engine.mjs` | **+303/−6**：C671（七组）；C667 ④ 改口；C477/C515/C660 计数与清单改口 |
| `_scripts\baseline-gen.mjs` | **+84**：5 张 `rotationExtra`（`msKeep`/`msSwitch`/`msSame`/`msSklKeep`/`msSklCut`，链 3） |
| `_scripts\baseline\rotations\洛瑟菈.ms*@c3.json`（5 新） | 新卡 |
| `_scripts\baseline\{cards,rotations,manifest.json,report}` | 重锁：心 ×3（纯账本）/ `洛瑟菈.xlRitualNext`（数值）/ 清单与 checklist 头信息 |
| `_work\parallel-lane-ls.md` | 本报告 |

提交（`parallel/ls`，**显式路径**）：

```
git add -- "鸣潮伤害模拟器.html" "data/机制-状态.js" "data/增益-BUFFS.js" \
  "_scripts/schema-check.mjs" "_scripts/test-engine.mjs" "_scripts/baseline-gen.mjs" \
  "_scripts/baseline/cards/心.json" "_scripts/baseline/cards/洛瑟菈.json" \
  "_scripts/baseline/rotations/心@c1.json" "_scripts/baseline/rotations/心@c3.json" "_scripts/baseline/rotations/心@c6.json" \
  "_scripts/baseline/rotations/洛瑟菈.xlRitualNext@c0.json" \
  "_scripts/baseline/rotations/洛瑟菈.msKeep@c3.json" "_scripts/baseline/rotations/洛瑟菈.msSwitch@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.msSame@c3.json" "_scripts/baseline/rotations/洛瑟菈.msSklKeep@c3.json" \
  "_scripts/baseline/rotations/洛瑟菈.msSklCut@c3.json" \
  "_scripts/baseline/manifest.json" "_scripts/baseline/report/manual-checklist.md" \
  "_work/parallel-lane-ls.md"
```

**未推送（仓库无远程）、未碰主仓库、未构建 dist。**