# parallel/m（lane-m）· J-121 —— **追加段（append）补「事件级协同触发」**

> 克隆 `C:\002START\ww-parallel\lane-m`，分支 **parallel/m**，基线 HEAD `3004b0b577bd30b013d1dcff31a9abc120d775a9`（v594 后）。
> 只在**本克隆**内动手：主仓库与其他 lane 一个字节未碰。派单：数字助理 2026-12-05 13:35。
> 新增测试编号 = **C648**（全库 `C648` 只在 `_scripts\test-engine.mjs` 与本批的数据注释里出现，未占用别人的号）。
> 本通道**只跑** `test-engine` / `baseline-run` / `schema-check` / `migrate-fingerprint`（另加 `phase-fields` 作 D223 的配套自查）；
> **不跑** `verify-all`、不跑两档串行、不构建 `dist`。

## 0. 结论（先看这张）

| 项 | 结果 |
|---|---|
| **方案（最小可靠）** | 段级协同（`append.coop`）在**本段结算之前**补一次 `TL.triggerBuffs`：`coopOverride:true`（这一段是协同）+ `_segmentCoopOnly:true`（只开 `onCoopHit` 条目）；本段命中**之后**把当拍暴击率写进 `_coopHist`（`probWin` 原料）。三处消费点与既有的 `_coopHit`(生效面)/账本 `coop`(韶光)/`coopSegments`(J-117) **同一优先级**，不新增原语、不造新事件 |
| **卡卡罗 C6 猎杀影** | 穿 `gtgzzq`：`gtgzzq_p5b` 窗 **唯一一条 `start=1 end=5 instOf=卡卡罗`**；**第一段本击不吃自己新开的窗**（`p5b=false`，数字一位不动）、**第二段吃前一段开的窗**（`p5b=true`，Δatk = 0.20×p₁×W）；后续命中吃到 P = 1−(1−p₁)² |
| **不改的** | 死告本体 `z21`（`p5a/p5b` 全 false、`atk/dmg` 与不穿套装**逐位相同**）｜`auto` 且非协同的派生命中（达妮娅蚀域 `r11` 穿/不穿 gtgzzq **逐位相同**）｜**普通追加段**（凌阳 C5 `r1` 的 200% 追加，穿/不穿 **逐位相同**）｜链门（链 0 无追加段、无窗） |
| **不产生无限递归** | 触发只写 `buffMap`（窗口），不产出事件；`hits` 行数与改前一致（5/5）。**不重复开窗**：同一 id 的窗只刷新 `end`（`_openStaticWin`），`buffs` 里仍只有一条；每击 `p5b` 至多 1 条 |
| **引擎改动面** | `鸣潮伤害模拟器.html` **+50 / −5**（3 处：`_coopCtxOf`+`_coopSegActive` 抽出、`_splitSegs` 复用同一份 ctx、append 消费点逐段补触发+入账）＋ 两处注释；`data\机制-状态.js` 只改注释（+10/−6） |
| **测试** | `test-engine` **644 → 645**（+**C648** 六组；**C643 ② 同批改口**：`p5b 逐段 [false,true]`）。末行 `全部通过 (645 项)` / exit 0 |
| **基线变化 = 0** | `baseline-run` **1189/1189 · 漂移 0/0 · exempt 1**（闸0 ✓ 60/365/296/179/288/1｜闸1b 三处逐字｜闸2 **19/19**）；两条预设 KPI **1,091,341 / 2,294,977 一位未动**；`migrate-fingerprint` **4025 行 / 差异 0 / 逐位等价**；`schema-check` **S0~S5 H=0（W 72+1）** |
| **零漂移的性质** | **条件不达（D396）**：卡网/指纹轴里没有「卡卡罗 + `gtgzzq`」的轴（他的卡都不穿这套），机制本体全部由 **C648** 硬守（§5） |
| **提交** | 见 §7（显式路径 `git add`，分支 `parallel/m`） |

## 1. 原文与判据

| 项 | 原文（逐字） | 判据 |
|---|---|---|
| J-116（上一批，本批承接） | 「施放重击「死告」时，卡卡罗将会**召唤2个猎杀影进行协同攻击**，每个猎杀影可造成卡卡罗100.00%攻击的导电伤害，此次伤害为共鸣解放伤害。」（`_scripts\_appfeng-cache\1301.json` mingzuo C6） | 「协同」只落在**猎杀影那两段** ⇒ 段级 `append.coop:true`；**死告本体不是协同** |
| J-112（v585）后半句 | 「**协同攻击命中敌人且暴击时**，队伍中登场角色攻击力提升20%，持续4秒。」（`data\声骸-套装.js` p5） | 触发源 = **协同命中这一拍**（`onCoopHit`），不是「施放」⇒ 追加段只要是协同命中，就该算一拍 |
| 暴击口径（v585 已裁） | 引擎没有「这一击暴没暴」⇒ `P = 1 − Π(1 − p_i)`，`p_i` = 窗期内**更早事件**的协同命中当拍暴击率 | 本批沿用同一算式；本段入账放在**命中之后** ⇒ 触发那一击不吃自己新开的窗 |

**为什么改前是缺陷**：`TL.triggerBuffs` / `TL.lateTrig` 都在**本事件主命中之前**跑一次；`append` 是主命中**之后**由 `Mech.post` 产出的追加命中，**没有自己的事件** ⇒ 那时「这一段是协同」这个事实还不存在 ⇒ `gtgzzq_p5b` 永远开不了窗、`_coopHist` 也收不到这两段（v594 报告 §6 第 1 条登记的边界）。

## 2. 改了什么（2 个受测件 + 1 个测试件）

| 文件 | 位置 | 改动 |
|---|---|---|
| `C:\002START\ww-parallel\lane-m\鸣潮伤害模拟器.html` | `runSimulation` 事件循环（~11037） | 新增 **`_coopCtxOf()`**（惰性 ctx，两个消费者共用）与 **`_coopSegActive(base,t,evt)`**（补触发 + 把「这次新开的 `onCoopHit` 窗」并进本段生效列表）；`_splitSegs` 的 `_segCtx` 改为复用 `_coopCtxOf()`（逐字段等价，仅多一个 `nextEvent`，无 `onCoopHit` 条目用它） |
| 同上 | append 消费点（~11243） | 逐段：`_apActive = _ap2.coop ? _coopSegActive(_ap2.buffs, _tEv, {...ev, chr:_apKey, skill:_ap2.skill}) : _ap2.buffs`；`Engine.Damage.hit`/`TL.record` 都用它；本段命中后 `if (_ap2.coop) _coopHist.push({t, p: CRIT_MODE==="crit"?1:critRate, chr: chrCN(_apKey)})` |
| 同上 | `TL.triggerBuffs`（~8526）、`_coopHist`（~10200） | 只补注释：段级协同走 `_segmentCoopOnly` 分支、追加段也进协同暴击账 |
| `C:\002START\ww-parallel\lane-m\data\机制-状态.js` | `DATA_STATES.卡卡罗` 的 `note`（~3508） | **只改注释**：把「⚠ 边界：追加段不驱动事件级触发」改写成「段级 coop 的四个消费者」+ J-121 已补；`rules` 一个字未动（`append.coop` 原样） |
| `C:\002START\ww-parallel\lane-m\_scripts\test-engine.mjs` | 尾部 | **+C648**（六组）；**C643 ② 改口**（`p5b 逐段 [false,true]`）+ 头部边界注释与细节串同步 |

**为什么不给 `z21` 标 `coop`、也不新造技能条**：见 v594（C643 ⑥ 现场复现：本体 Δdm = +0.80）。**为什么不造「段事件」**：`append` 的语义就是「同一次施放里的追加命中」，造事件会牵动 `lateTrig`/`target` 步/账本行号一整套（另一族，§8 第 2 条）。

## 3. 逐击证据（改前 / 改后同臂对拍）

探针 `.jxai/tmp/lane-m/probe-j121.mjs`：改前臂 = `git worktree add --detach .../prewt HEAD` 的**逐字节 HEAD 版 html**（1,180,458 B），改后臂 = 工作树；
**两臂同一份数据、同一支探针**（`Mon.setMode(0)`、行 `mult:null/times:1/res:0`、配装 `ECHO_CONFIG` 显式钉住）。
原始 dump：`.jxai/tmp/lane-m/probe-pre.txt` / `probe-post.txt` / `probe-j121-{pre,post}.json`。

| 臂（同轴） | 改前 | 改后 |
|---|---|---|
| 卡卡罗 C6 **不穿** gtgzzq | 12,881.668539 | 12,881.668539（**逐位**） |
| 卡卡罗 C6 **穿** gtgzzq | 13,621.290083 | **13,656.472796（+35.182713）** |
| 摘 `append.coop`（穿 gtgzzq） | 12,881.668539 | 12,881.668539（**逐位**，= 不穿套装） |
| 凌阳 C5 **非协同**追加段（穿 / 不穿） | 8,060.043957 / 8,060.043957 | 8,060.043957 / 8,060.043957（**逐位相同**） |
| 达妮娅 `r31` 蚀域 `r11`（**auto 非协同**，穿 / 不穿） | 204,188.553435 / 204,188.553435 | 204,188.553435 / 204,188.553435（**逐位相同**） |

**逐击（卡卡罗 C6 穿 gtgzzq；W = 白值 437，p₁ = 0.05）**：

| 行 | 改前 dm / atk / dmg | 改后 dm / atk / dmg | 说明 |
|---|---|---|---|
| `z21` 本体 t=1 | 1.72 / 996.76 / 7773.54631 | **同（一位不动）** | `p5a=false p5b=false`（本体不是协同） |
| 猎杀影 #1 t=1 | 2.52 / 996.76 / 1164.903931 | **同（一位不动）** | `p5a=true p5b=false` = **本击不吃自己新开的窗**（P=0，条目被 `P<=0 ⇒ 当作没这条` 跳过） |
| 猎杀影 #2 t=1 | 2.52 / 996.76 / 1164.903931 | 2.52 / **1001.13** / **1170.011109** | `p5b=true`；**Δatk 4.37 = 0.20×0.05×437**（1 笔前序协同暴击） |
| `z01` t=2 | 1.84 / 996.76 / 1758.967955 | 1.84 / **1005.2815** / **1774.005723** | `p5b=true`；**Δatk 8.5215 = 0.20×(1−0.95²)×437**（2 笔后饱和） |
| `z01` t=3 | 1.84 / 996.76 / 1758.967955 | 1.84 / **1005.2815** / **1774.005723** | 同上（窗内仍是那 2 笔） |

- **窗口唯一性**：`buffs` 里 `gtgzzq_p5b` **恰 1 条**，`{start:1, end:5, instOf:"卡卡罗"}` —— 两段各触发一次**只刷新 end**，没有第二条、也没有被顶到 `t+dur` 之外。
- **窗期过滤**：第二臂（`z21@1` + `z21@7` + `z01@8`）⇒ 窗 `{start:7, end:11}`；`z01@8` 的 Δatk 仍 **8.5215**（= 只有 t=7 那 2 笔）⇒ t=1 的两笔**在 4 秒窗外不计**（若漏过滤会到 `1−0.95⁴`）。
- **不产生额外事件**：`hits` 行数 5/5（改前改后一致）；每击 `p5b` 至多 1 条（`p5bN [0,0,1,1,1]`）。
- **Δ 合计可对账**：5.107178（段2）+ 15.037768 + 15.037768（两行 z01） = **35.182714 ≈ Δcum 35.182713**（1e-6，无暗行）。

> C648 运行时的落地读数（末行细节串原文）：`p1=0.05、W=437、Δatk 段2/后两行 4.37/8.5215/8.5215（应 4.37/8.5215/8.5215）、触发段 Δatk=0`｜`窗 [{"id":"gtgzzq_p5b","start":1,"end":5,"instOf":"卡卡罗"}]`。

## 4. 闸回执（派单指定的四道，另加 phase-fields 配套）

| 闸 | 命令 | 末行 / 结论 | 退出码 |
|---|---|---|---|
| 引擎测试 | `node _scripts\test-engine.mjs` | **`全部通过 (645 项)`**（644 → 645；+C648，C643 改口） | 0 |
| 基准卡 | `node _scripts\baseline-run.mjs` | `汇总：1189/1189 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 5148 ms` → `结论：✓ 全绿（退出码 0）`；闸0 `60 角色卡 / 365 轴卡 / 296 / 179 / 288 / 1` 与 `manifest.counts` 六项逐项相等、文件面 425 个在位；闸1b 三处逐字 `plan_jin 1091341` / `plan_zanfei 2294977`；闸2 **19/19** | 0 |
| 结构契约 | `node _scripts\schema-check.mjs` | `S0~S5：H 0`（S3 W 72 / S4 W 1）→ **`结论：结构契约通过`** | 0 |
| 指纹（对改前） | `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\lane-m\fp-pre.json` | **`合计：命中 4025 行（阈值 |Δ| < 1e-9）｜差异 0 行`** → `结论：逐位等价 ✅` | 0 |
| （配套）矩阵闸 | `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条（登记例外表 0 条）`（436 条 rules） | 0 |

- 改前存档 `fp-pre.json`（`--archive-tag=v594-pre`，4025 行）由 **`git worktree add --detach .jxai/tmp/lane-m/prewt HEAD`**（逐字节 HEAD 版）跑同一支工具生成 ——
  ★ 如实记：先试的 `git show HEAD:… > pre.html` 经 PowerShell 管道**丢/改了 163 字节**（1,180,459 vs 1,180,458、sha 不同）⇒ 该文件作废，改用 worktree（1,180,458 B，与改前工作树**逐位相同**）；worktree 跑完已 `git worktree remove`。
- 日志：`.jxai\tmp\lane-m\{te-final,base1,schema1,fp-pre,fp-post,phase1}.txt`。
- **提交后复跑（HEAD `074f63d`）**：`test-engine` 末行仍 `全部通过 (645 项)`；`baseline-run` 汇总仍 `1189/1189 通过 ｜ 权威 0 ｜ 未核 0 ｜ exempt 1 ｜ 用时 5136 ms` → `✓ 全绿（退出码 0）`（日志 `te-post-commit.txt` / `base-post-commit.txt`）。

## 5. 「哪道闸真吃得到」（D205 明写）

| 改动 | 指纹 | 卡网 | 断言 |
|---|---|---|---|
| 段级协同补事件级触发（p5b 开窗 + `_coopHist` 入账） | ❌ 看不见（`runOnce` 不写 `set` ⇒ 卡卡罗结构性穿不上 `gtgzzq`） | ❌ 看不见（卡卡罗的 5 张单技能卡 + 3 张对比卡都不穿 `gtgzzq`） | ✅ **C648**（六组）＋ **C643 ②**（改口后的 `p5b 逐段 [false,true]`） |

## 6. 反向自证（文件级六发，全部逐位还原）

| 档 | 坏法（`鸣潮伤害模拟器.html`） | 结果 | 还原后 |
|---|---|---|---|
| **REV-A** | `_coopSegActive` 首行改成 `if (true) return base;`（= 摘掉段级协同的事件级触发） | **失败 2 项 / 645：C643 + C648**（C648 ① 窗 `[]`、p5b 全 false） | 645 全绿 |
| **REV-B** | 把 `_coopHist.push`（append 段）改成 `if (false && …)`（= 摘掉 `probWin` 原料） | **失败 2 项：C643 + C648**（窗仍开 `1-5`，但 P≡0 ⇒ p5b 永不生效、`Δatk` 全 0） | 645 全绿 |
| **REV-D** | 把 `_ap2.coop ? … : _ap2.buffs` 改成「所有追加段都补触发」 | **失败 1 项：C648**（⑥ 反向臂：摘 `append.coop` 后窗仍在 ⇒ `w5b(rev) = 1` 而不是 0） | 645 全绿 |
| **REV-D2** | `_afterRules` 的 `coop: !!rule.append.coop` → `coop: true`（= 把段级标注泛化成「所有追加段都是协同」） | **失败 2 项：C643 + C648**（C648 ⑤：凌阳非协同追加段 cum `2655.694990778715 → 3013.19327459914`、`p5b 任一行 true`） | 645 全绿 |
| **REV-E** | 把 `_coopHist.push` 原样保留、再在命中前**多推一笔**（重复入账） | **失败 1 项：C648**（②：`Δatk 段2/后两行` 全部偏大 —— 重复记账会白抬 P） | 645 全绿 |
| **REV-F** | 把入账**挪到命中之前**（= 本击吃自己新开的窗） | **失败 2 项：C643 + C648**（C648 ① p5b 逐击变 `[false,true,true,true,true]`、② `Δatk 段2` 8.5215 而非 4.37） | 645 全绿 |

还原证据（跑前 = 跑后**逐位相同**）：

| 文件 | SHA-256（前 16 位） | 字节 | 行尾 |
|---|---|---|---|
| `鸣潮伤害模拟器.html` | `D4F58AC14AAC7B08` | 1,184,159 | LF（CRLF 0） |
| `data\机制-状态.js` | `1F4B8C22FAAD7BC6` | 739,798 | CRLF（8,343） |
| `_scripts\test-engine.mjs` | `A941513492A1DB2D` | 3,051,455 | LF（CRLF 0） |

## 7. 提交

- 分支 **parallel/m**（基线 `3004b0b`），显式路径 `git add`：`鸣潮伤害模拟器.html`、`data\机制-状态.js`、`_scripts\test-engine.mjs`、`_work\parallel-lane-m.md`（`_work/` 在 .gitignore 里，需 `git add -f`，与 `parallel-lane-{a..l}.md` 同例）。
- 仓库**无远程**，未推送；主仓库与其他 lane 未碰。
- 本批四道闸都只跑 node 脚本，**没有需要从主仓库复制的 gitignored 物料**（未跑 domtest）。
- **未回写** 112 号 / 98 号 / AGENTS / MEMORY / WORKLOG —— 按并行规则留给经理合并。建议登记：112 号 **§7.118**（J-121 结案；注意 §7.117 已被 wave2 集成占用）、98 号无需新增近似项（本批不引入近似）。

## 8. 仍挂（本批未做，逐条写清）

| # | 项 | 说明 |
|---|---|---|
| 1 | **`TL.lateTrig` 这一半仍然看不见追加段** | 本批只补了 `TL.triggerBuffs`（`onCoopHit` 类静态条目）。声明式的 `onEffect`/`realAttach`（`lateTrig` 开窗）与 `target` 步仍**结构性不可达**追加段 —— 追加段没有自己的事件，`lateTrig` 首行还带 `if (!ev || ev.auto || ev.skipBuffs) return 0`。要补得给 append 造事件（另一族，牵动账本行号/诊断），未做 |
| 2 | **规则侧 `buff:[…]` 白名单不拷贝 `onCoopHit`/`probWin`/`approxGate`** | v585 登记的边界，本批未动（也不该动：规则侧发这类条目会把「协同命中」写成可被规则伪造）。将来若要规则发，必须同步加白名单并配反向自证 |
| 3 | **同一施放内「后一段吃前一段开的窗」是口径选择** | 与 J-117（`_splitSegs`）一致：每段 = 一次独立协同命中，后段吃到前段那一笔（P 由 `_coopHist` 现算）。`times:N` **不带 `split`** 的追加段仍只记**一笔** hist（与主命中同口径），没有拆成 N 笔 —— 现有 coop 追加段（卡卡罗）是 `split:true`，该口径暂不可达 |
| 4 | **卡网无覆盖** | 建议后续批补成对轴 `rotation/卡卡罗@c6.gtg`（穿 `gtgzzq`）↔ `.gtgNone`，把「段2 +0.2×p₁×W / 本体 0」落成卡；本批按派单**不动** `manifest.json` / 卡（并行 lane 会撞车） |
| 5 | **未做的验证** | `verify-all` / 两档串行 / `domtest` / `ui-v2` 测试；`dist` 未构建（派单明确不做）。UI 侧无可观测变化：`hits[]` 字段集合未变（`mechAppend`/`coop`/`buffIds` 都是既有字段） |