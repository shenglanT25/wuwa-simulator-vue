# dmg-r2-qiuluo · R2 空角色资源批（秋水 雾滴6/雾化子弹/迷雾潜行 ＋ 洛可可 想象力300/珍奇箱/飞跃幻想）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-r2-qiuluo`
> 分支：`parallel/dmg-r2-qiuluo`｜起点：`a8f534318f8a153299b8c0a68743ff2c1ea6a887`（主库 `C:\002START\鸣潮伤害模拟器2` 当前 HEAD）
> 克隆方式：`git clone --no-hardlinks --branch main --single-branch`；`.git` **独立**（`objects/info/alternates` 不存在、`--git-common-dir` = 本仓 `.git`）
> 依据（**主库未跟踪的只读参考，不在本克隆内**）：`C:\002START\鸣潮伤害模拟器2\_work\resource-gap-reaudit-2026-12-12.md`（§0.3 第 3 条点名的 7 个空块角色）、`C:\002START\鸣潮伤害模拟器2\_work\resource-master-group4-2026-12-11.md`（§2.3 洛可可 / §2.8 秋水）、原文缓存 `_scripts\_appfeng-cache\{1403,1606}.json`
> 边界：按原文建**资源/形态窗**；未知生成走轴级输入**默认 0** + `gen:"unknown"`，**不编时长、不编数量**；W-01 不吞技能；**不擅自新增乘区读者**；未跑九闸 / build / 8787；**未推送**。

---

## 0. 结论先行

| 项 | 实测结果 |
|---|---|
| 新增资源 | **7 条**：秋水【雾滴 6】/【雾化子弹】/【迷雾潜行】/【虚实之门】；洛可可【想象力 300】/【飞跃幻想】/【珍奇箱】 |
| 新增规则 | **15 条**（`data/机制-状态.js`）：秋水 +7、洛可可 +8 |
| 轴行字段 | **2 个默认满值入口**：秋水 `qsd`（雾滴 6）、洛可可 `lokI`（想象力 300） |
| 轴级输入 | **3 个（默认 0）**：`qsMistDrink`（秋水·每次进入潜行消耗的雾滴）/ `lokImagHit`（洛可可·常态攻击每次回复）/ `lokImagCharge`（洛可可·蓄力回复） |
| 模型包 | 角色包 **56 → 56**（两人都已有包）；资源/pilot **327 → 334**；窗 **63 → 65**；编译件 resources **334 → 341**、windows **64 → 66**（partial 0 / blocksB1c 0 / errors 0 / violations 0 / reconcile 0） |
| 准入冻结 | **334 supported / 0 blocked**；SHA-256 `709c179f6d7b89b5da7455ea263046a4639a18f04ecacc373d4aa48bc7ff1e3d`；`--check` PASS |
| 426 轴对拍 | flag 关=开 **426/426 逐位一致 / 差异 0**；默认臂=显式关闭臂 **426/426 / 差异 0**（含 `resourceStateLedger`） |
| test-engine | **全部通过（785 项）**（新增 C792–C793；C416 轴级输入清单 +3；C743/C744 327 → 334） |
| baseline-run | **1255/1255**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓（60 角色卡 / 430 轴卡 = 426 输出 + 4 预设）、闸1b ✓、闸2 19 类 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1，与批前同）；`DATA_STATES` 57 |
| ui-v2 | **478 tests / 478 pass / 0 fail / 0 skipped** |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 0 failedChecks**（含 `--strict-path-refs`）；文档漂移 **11 份 / 0 违规**；路径 **352 文件 / 0 违规** |
| 数字归因 | **0 数字变动**：7 条资源**都无乘区读者**（只进资源账本/诊断）；1255/1255 全绿、426 轴 0 差异 |
| 推送 | **未推送**（按派单） |

---

## 1. 克隆与环境

| 项 | 值 |
|---|---|
| 克隆命令 | `git clone --no-hardlinks --branch main --single-branch C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-r2-qiuluo` |
| 分支创建 | `git checkout -b parallel/dmg-r2-qiuluo a8f534318f8a153299b8c0a68743ff2c1ea6a887` |
| `.git` 独立性 | `objects/info/alternates` **不存在**；`rev-parse --git-common-dir` = `.git`（本仓），对象全量拷贝 |
| 依赖 | 从主库复制 `ui-v2\node_modules`（未跟踪产物，752 文件 / 39,841,958 B；不进入提交） |
| 开工必读 | `AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`机制交流\119-资源机制统一模型（草案）.md`（草案）、`_memory\MECHANICS-CORE.md` |

---

## 2. 逐角色资源 / 生成 / 消耗 / 窗口 / 入口

> 原文一律 `_scripts\_appfeng-cache\<id>.json`（`skill[].des` 逐字）。「读者」= Wu 四类（A 数值／B 门槛替换／C 形态窗口／D 段位）—— 本批 7 条资源**均无乘区读者**（B/C 类只记账）。

### 2.1 秋水（appfeng **1403**，气动·佩枪）

原文（skill[2] 共鸣回路「雾色掩护」）：
「当秋水穿过【雾气】或【虚实之门】时，会进入迷雾潜行状态。／迷雾潜行 ·移动速度提升；·期间可持续消耗【雾滴】，每消耗1点【雾滴】，生成1颗共鸣技能【雾化子弹】。／雾滴获取规则 【雾滴】上限6点。普攻或空中攻击穿过【雾气】命中目标时，回复1点【雾滴】。」
skill[1]：「…并在幻影周围生成6颗【雾化子弹】，造成气动伤害。」；skill[3]：「在面前生成【虚实之门】…【虚实之门】持续10秒。」

| 资源 | 声明 | 生成 | 消耗 | 窗口 / 状态 | 读者 | 入口 |
|---|---|---|---|---|---|---|
| **【雾滴】** | `max:6 init:6`（原文「上限6点」） | 普攻 a1~a5 / 空中攻击 空1 **穿过【雾气】命中** +1（`t <= res.mist`，与既有 C3 穿雾**同一判据来源**） | 进入【迷雾潜行】时按 `qsMistDrink` 换【雾化子弹】（1:1） | — | **无**（B 类：≥1 才产弹，但产弹只是账） | 轴行「雾滴」`qsd`（默认 6，填 0 = 显式从 0 起）；资源流转台账 |
| **【雾化子弹】** | `max:9999 init:0`（★ 原文**未给上限** ⇒ 9999 只是 schema 哨兵，不按满值口径） | e01（移位戏法）**+6**（原文给数）；潜行期每消耗 1 点雾滴 → +1 颗 | 每段 **e11** 射出 1 颗（`take: min(res.雾化子弹,1)`，W-01 池空也照打） | — | **无** | 资源流转台账（起手 0，原文无上限不猜满） |
| **【迷雾潜行】** | `flag:true init:false`（状态位） | 穿过【雾气】（`t <= res.mist`）**或**穿过【虚实之门】（`t <= res.qsDoorUntil`） | — | 退出 = **两窗都过期**（`t > mist && t > qsDoorUntil` ⇒ 置 0）；★ 原文**没给结束条件**，此条是近似，登记待裁 | **无** | 资源流转台账（C4 减伤 / C5 气动 / 固有回耐力仍是既有静态条目，未动） |
| **【虚实之门】** | `window max:9999 init:-1` | r1（雾里观花）**`t + 10`**（原文「持续10秒」） | 到期 | 10 秒（原文给数） | **无**（只作迷雾潜行的**入口判据**） | 资源流转台账 |

规则落点（`data/机制-状态.js`，按数组序；读窗规则一律排在 a4 开窗规则**之前**）：

| # | 触发 | 动作 | 原文 |
|---:|---|---|---|
| ① | hit/pre e01·e11 | `set mist = t+8`（**既有，未改**） | skillInfo「雾化幻影持续时间 8」 |
| ② | hit/after C3（chainMin 3）普攻5段+空1，`t<=mist` | `append 2×0.25*mainMult`（**既有，未改**） | mingzuo C3 |
| ③ | hit/after 普攻5段+空1，`t<=mist` | `gain {雾滴:1}` | skill[2] 雾滴获取规则 |
| ④ | hit/after `res.qsStealth && t > mist && t > qsDoorUntil` | `set {qsStealth:false}`（退出近似） | 无（原文缺结束条件，登记） |
| ⑤ | hit/after 普攻5段+空1，`!res.qsStealth && (t<=mist \|\| t<=qsDoorUntil)` | `gain {雾化子弹: min(雾滴, qsMistDrink)}` + `set {雾滴: max(0, 雾滴-qsMistDrink), qsStealth:true}` | skill[2]「每消耗1点…生成1颗」 |
| ⑥ | hit/after e01 | `gain {雾化子弹: 6}` | skill[1]「生成6颗」 |
| ⑦ | hit/pre e11 | `take {雾化子弹: min(res.雾化子弹,1)}` | skill[1]「雾化子弹 造成气动伤害」 |
| ⑧ | hit/pre r1 | `set {qsDoorUntil: t+10}` | skill[3]「持续10秒」 |
| ⑨ | hit/after a4 | `set mist = t+1.5`（**既有，未改**；必须排最后） | 常态攻击「第4段扩散【雾气】1.5秒」 |

> 序的口径：**读窗（②③⑤）在写窗（⑨）之前** —— a4 这一击不吃自己刚扩散的雾，但吃之前已有的雾（与既有 ④ 条注释同一理由）。
> C3「穿雾额外生成 2 颗子弹」是**伤害追加**（既有 append），**不**往【雾化子弹】池子里加，避免双算。

### 2.2 洛可可（appfeng **1606**，湮灭·臂铠）

原文（skill[2] 共鸣回路「道具师的自我修养」）：
「飞跃幻想 ·洛可可处于飞跃幻想状态时，若至少拥有100点【想象力】，可短按普攻，消耗100点【想象力】施放普攻幻想照进现实。·该状态会在洛可可不处于空中状态、或处于后台时解除。／普攻·幻想照进现实 ·…第1段、第2段攻击落地后，若【想象力】大于100点，会将洛可可送上空中，进入飞跃幻想状态。／【想象力】获取规则 ·【想象力】上限300点 ·常态攻击造成伤害可回复【想象力】。·持续按住普攻进行蓄力可获得【想象力】。·施放共鸣技能高难度设计时，回复100点【想象力】·施放变奏技能佩洛，来帮忙时，回复100点【想象力】。」
skill[0] 重击：「命中目标时若【想象力】至少有100点，则将洛可可送上空中，进入飞跃幻想状态。」；skill[7]：「施放延奏技能后，下一个登场角色的探索工具，替换为【珍奇箱】。…【珍奇箱】持续14秒…」

| 资源 | 声明 | 生成 | 消耗 | 窗口 / 状态 | 读者 | 入口 |
|---|---|---|---|---|---|---|
| **【想象力】** | `max:300 init:300`；`gen:"unknown"` + `genWhy` | **已知**：e1（高难度设计）+100；C1（chainMin 1，e1 再 +100）；变1（佩洛，来帮忙）+100。**未知**：常态攻击命中 +`lokImagHit`；蓄力 +`lokImagCharge`（都默认 0） | z11/z12/z13（幻想照进现实三段）各 −100（`min(res.想象力,100)`，W-01 不足也照打） | — | **无**（「≥100 才可施放 / 才进飞跃幻想」是**可施放条件**，W-01 不建吞技能门） | 轴行「想象力」`lokI`（默认 300，填 0 = 显式从 0 起）；资源流转台账 |
| **【飞跃幻想】** | `flag:true init:false` | z01 命中且 `res.想象力 >= 100`；e1 施放；z11/z12 扣完 100 后 `res.想象力 > 100`（原文三处） | — | ★ 解除条件「不处于空中 / 处于后台」**没有轴行事件源** ⇒ 本批只记账不清除（与漂泊者-湮灭【暗涌】「进过就一直算」同一近似口径），登记待裁 | **无** | 资源流转台账 |
| **【珍奇箱】** | `window max:9999 init:-1` | 延1（掌声鼓励）`t + 14`（原文「持续14秒」） | 到期 | 14 秒（原文给数） | **无** | 资源流转台账 |

规则落点：

| # | 触发 | 动作 | 原文 |
|---:|---|---|---|
| ① | hit/pre z11·z12·z13 | `take {想象力: min(res.想象力,100)}` | skill[2]「消耗100点【想象力】施放…」 |
| ② | hit/pre z01，`res.想象力 >= 100` | `set {lokFly:true}` | skill[0] 重击「命中时若…至少100点」 |
| ③ | hit/pre z11·z12，`res.想象力 > 100`（排①之后 ⇒ 判据是**扣完**的值） | `set {lokFly:true}` | skill[2]「第1段、第2段攻击落地后…大于100点」 |
| ④ | hit/pre e1 | `set {lokFly:true}` | skill[1]「把洛可可送上空中」 |
| ⑤ | hit/after a1~a4·空1·s1 | `gain {想象力: axisVal('lokImagHit')}` | skill[2]「常态攻击造成伤害可回复」 |
| ⑥ | hit/after z01 | `gain {想象力: axisVal('lokImagHit') + axisVal('lokImagCharge')}` | 同上（重击）+ skill[0] 蓄力 |
| ⑦ | hit/after e1 | `gain {想象力: 100}` | skill[2]「回复100点」 |
| ⑧ | hit/after chainMin 1 e1 | `gain {想象力: 100}` | mingzuo C1「额外回复100点」 |
| ⑨ | hit/after 变1 | `gain {想象力: 100}` | skill[2]「变奏技能佩洛，来帮忙时」 |
| ⑩ | hit/pre 延1 | `set {lokBoxUntil: t + 14}` | skill[7]「持续14秒」 |

> z11~z13 属「普攻·幻想照进现实」另一族，原文**没有**回复句 ⇒ ⑤ 不含它们（登记待裁，见 §8 #5）。
> ①（扣）与 ②③（判）都在 `pre` 档、按数组序执行 ⇒ 「命中时 ≥100」取**本击前**的值、「落地后 >100」取**扣完**的值 —— 顺序即语义。

---

## 3. 未知项（全部走轴级输入、默认 0，不猜）

| 轴级输入 | 归属 | 语义 | 默认 | 接通点 |
|---|---|---|---:|---|
| `qsMistDrink` | 秋水 | 【迷雾潜行】期**每次进入**消耗的【雾滴】数（原文只写「持续消耗」，**速率与时长都没给**） | 0 | ⑤ 换弹规则的 gain/set；`res.qsStealth` 置位后一次潜行只结算一次 |
| `lokImagHit` | 洛可可 | 【想象力】常态攻击**单次**回复量（原文「可回复」，没给数） | 0 | ⑤ a1~a4/空1/s1、⑥ z01 |
| `lokImagCharge` | 洛可可 | 【想象力】蓄力回复总量（原文「蓄力越久能获得越多」，没给数） | 0 | ⑥ z01（蓄力结束自动施放重击 ⇒ 记在同一拍） |

三条都在 `DATA_AXIS_FIELDS._axis.fields` 声明，`schema-check` S5 **双向对账**通过（声明 ↔ 数据里的 `axisVal()` 读取点），并由 test-engine **C416** 守「默认值 = 0」。

**没有用轴级输入顶替的未知**（一律如实登记，不编数）：
- 秋水【迷雾潜行】的**结束条件**（原文没写：既无秒数也无解除句）→ 近似「两窗都过期」。
- 洛可可【飞跃幻想】的**解除条件**（「不处于空中 / 处于后台」无事件源）→ 只记账不清除。
- 【珍奇箱】**100 点固定伤害**（技能库无条目，见 §8 #1）。

---

## 4. 模型包 / 准入 / 运行时

| 指标 | 起点 `a8f53431`（本 clone 基线现算） | 本 lane | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 56 | **56** | 0（两人都已有包） |
| 资源 / pilot | 327 | **334** | +7 |
| 窗（character，运行时视图） | 63 | **65** | +2（`qsDoorUntil` / `lokBoxUntil`） |
| 编译件 resources / windows | 334 / 64 | **341 / 66** | +7 / +2 |
| `windows.partial` / `blocksB1c` / errors / violations / reconcile | 0 / 0 / 0 / 0 / 0 | **0 / 0 / 0 / 0 / 0** | 0 |
| 准入 | 327/327/0 | **334/334/0** | +7 supported |

- 生成件 `ui-v2\build\resourceModelPackagesData.js`：**767,857 → 784,923 B**（canonical JSON；`--write` 幂等、`--check` PASS）。
- 准入冻结件 `_scripts\resource-model-admission.json`：`--admission --write` 重冻结；**SHA-256 `709c179f6d7b89b5da7455ea263046a4639a18f04ecacc373d4aa48bc7ff1e3d`**；`--check` PASS。
- 六维（`dimensions`）：kind 334 supported / write 328+6na / reader 41+293na / unknown **29**（+1：想象力）/ target 3+331na / window **65**（+2）。
- **运行时 loader 0 行改动**：本批只用既有原语（`unknown`+`axisVal`、`gain`/`set`/`take min(expr)`、`flag`、`window`、`max` 表达式）——`ui-v2\build\resourceModelRuntimeSource.js` 未改。
- 逐资源准入（7 条全部 `supported`，无 blocked）：`秋水.雾滴(count)`、`秋水.雾化子弹(count)`、`秋水.qsStealth(flag)`、`秋水.qsDoorUntil(window)`、`洛可可.想象力(count, unknown)`、`洛可可.lokFly(flag)`、`洛可可.lokBoxUntil(window)`。

---

## 5. 数字归因（为什么 0 漂移）

| 事实 | 证据 |
|---|---|
| 7 条资源**都没有乘区读者**：只 `gain/take/set` 资源，不写 `add/buff/vuln/mult` | 新增规则的 `why` 与 `res.*.note`；准入矩阵 `reader` 维 7 条全 `na` |
| 既有跨区条目一条未动：C3 穿雾 append、C4 雾化子弹 +30%、C5 潜行 +25% 气动、C6 暴击/重击、C1~C6 洛可可静态条目 | `data\增益-BUFFS.js` / `data\机制-状态.js` 的 `DATA_STATES` diff 只有新增块；`grep` 无改动行 |
| 伤害路径一位不动 | `baseline-run` **1255/1255**、权威/未核漂移 **0/0**；426 轴 flag 关=开 **0 差异**；默认臂=显式关闭臂 **0 差异** |
| 资源账在新规则下**真的流转**（不是空转） | 生产桥实测（`ui-v2/src/engine/bridge.js`，秋水 9 行 / 洛可可 8 行轴）：秋水 雾滴 6→3→4→5、子弹 0→6→9→8→7、`qsStealth` 1 后 t=20 回到 0、门窗 15；洛可可 想象力 300→200→100→0→7→107、`lokFly` 1、`lokBoxUntil` 22（= t8+14）。两档（模型接管 / 显式关闭 legacy）`total/direct/effect/hits/resourceStateLedger` **逐位相同** |
| 夹具口径：新默认满值资源在机制测试里归零，看产品默认走 `runFull()` | `_scripts\test-engine.mjs` 的 `FULL_KEYS` + `"秋水": ["雾滴"]`、`"洛可可": ["想象力"]` |

> 净效果：本批只把「资源账 + 入口」接起来，**不改任何伤害数字**；玩家侧从「没有池子」变成「满值起手、按原文流转、未知量填了才算」。

---

## 6. 测试读数

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts\test-engine.mjs` | 0 | **全部通过（785 项）**；C416（轴级输入清单含 3 条新键、默认 0）、C743（56 包 / 334 资源 / runtime 专项 pass=21）、C744（跨进程逐字节 `sha256=e21cf314…` / 784923 B）、C745（426 轴 0 差异 / 334-334）、**C792 / C793 全 PASS** |
| 2 | `node _scripts\baseline-run.mjs` | 0 | **1255/1255**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓（60 角色卡 / 430 轴卡 = 426 输出 + 4 预设）、闸1b ✓、闸1c ✓（verified 144 / 棘轮 140）、闸2 19 类 |
| 3 | `node _scripts\schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`DATA_STATES` 57 |
| 4 | `node _scripts\resource-model-runtime-verify.mjs` | 0 | **轴 426 / 逐位一致 426 / 差异 0 / 准入 supported 334/334** |
| 5 | `node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **426 / 426 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `node _scripts\resource-model-runtime-verify.mjs --admission --check` | 0 | **334/334/0**；SHA-256 `709c179f…1e3d` |
| 7 | `cd ui-v2 && npm test` | 0 | **478 tests / 478 pass / 0 fail / 0 skipped** |
| 8 | `node _scripts\resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、包与结果逐字节还原 |
| 9 | `node _scripts\agent-text-lint.mjs --root . --strict-path-refs` | 0 | `RESULT: PASS | errors=0 warnings=0 failedChecks=0` |
| 10 | `node _scripts\doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| 11 | `node _scripts\check-paths.mjs` | 0 | 扫描 **352** 个代码文件；违规 **0** |

> `git diff --check` 说明：`data\机制-状态.js` 是**索引内 CRLF**（`i/crlf w/crlf`），在 `core.autocrlf=false` 且无 `core.whitespace=cr-at-eol` 时会把每条新增行的 CR 报成 trailing whitespace。本批**未改行尾**（113 §8），用 `git -c core.whitespace=cr-at-eol diff --check` 复核 **exit 0 无输出**。

### 6.1 C792 / C793 关键判据（节选）

| 断言 | 关键读数 |
|---|---|
| **C792 秋水** | 声明 `雾滴[6,6]` / `雾化子弹[9999,0]` / `旗标[true,false]` / 门窗 init `-1` / 轴行 `["qsd",6,6]` / map `qsd`；成对臂 满值 6 / 显式 0；生成 e01 **6**、穿雾 **1**、无雾 **0**、8 连夹 **6**、空攻 **1**；潜行（drink=3）雾滴 1 / 子弹 7 / 状态 true；过期 t=20 状态 false / 子弹 6；穿门 门窗 11 / 状态 true；e11 射弹 满池 5 / 空池 0；**W-01** e11 伤害逐位同；反向：摘雾滴 gain ⇒ 0（还原 1）、摘 e01 gain ⇒ 0（还原 6）、摘 e11 take ⇒ 6（还原 5）、摘 r1 门窗 ⇒ [-1,false]（还原 [11,true]）、摘潜行置位 ⇒ false（还原 true）；逐字节还原 ✓ |
| **C793 洛可可** | 声明 `想象力[300,300,"unknown"]` + `genWhy` / 状态位 init false / 窗 init -1 / 轴行 `["lokI",300,300]` / map `lokI`；成对臂 300 / 0；生成 e1 **100**、e1+1链 **200**、变1 **100**、a1 默认 **0**、三连夹 **300**、a1 填 7 ⇒ **7**、z01 填 7+5 ⇒ **12**；消耗 三段 `[200,100,0]`、0 起 0；飞跃幻想 z01满 true / z01零 false / e1零 true / z11(300) true / z11(200) false / z11(150) false；珍奇箱 延1 ⇒ **15**；**W-01** z11 伤害逐位同；反向：摘 take ⇒ 300（还原 200）、摘 e1 gain ⇒ 0（还原 100）、摘 z01 状态 ⇒ false（还原 true）、摘延1窗 ⇒ -1（还原 15）；逐字节还原 ✓ |

---

## 7. UI 入口与交互

| 入口 | 位置 | 输入 → 输出 |
|---|---|---|
| 轴行「资源起始值」 | 轴表资源列（通用 `DATA_AXIS_FIELDS` 渲染，**零角色名分支**） | 秋水「雾滴」(6)、洛可可「想象力」(300)；填 0 = 显式从 0 起，留空 = 声明初值（`seedAxis` keep-init 分支） |
| 轴级输入条 | 轴表上方「轴级输入（目标 / 装备 / 面板）」 | 新增 3 个：秋水「每次进入【迷雾潜行】消耗的【雾滴】」、洛可可「常态攻击每次回复【想象力】」、「蓄力回复（记在重击那一拍）」；默认 0，填了立即重算 |
| 资源流转台账 | 「资源流转」面板 / 行检查器 | 秋水 5 行（`mist` 窗 / 雾滴 / 雾化子弹 / 迷雾潜行 / 虚实之门）+ 洛可可 4 行（想象力 / 飞跃幻想 / 珍奇箱 / 湮灭层数），逐行显示前后值/差值；−1/−99 表示窗未开 |
| 资源异常 | 行检查器 / 轴行徽章 | 洛可可【想象力】显示「生成未知」+ `genWhy`（异常只作元数据，不改伤害） |

> **未新增 UI 组件**：全部由既有数据驱动渲染器承接（`DATA_AXIS_FIELDS` / 资源流转）；`DATA_AXIS_RES_COL`（行「资源」列）与 `DATA_AXIS_HINTS` 本批**未动**（无 `resCol` 读者）。

---

## 8. 剩余待裁 / 本批未接（如实记录）

| # | 项 | 现状 | 建议 |
|---|---|---|---|
| 1 | 洛可可【珍奇箱】**100 点固定伤害**（探索工具伤害、「视为施放声骸技能」） | **未接**：`data\角色-技能.js` 没有该技能条目 ⇒ 无事件源；也**不**冒充声骸技能（否则会给西格莉卡日灵能量等声骸类读者送假事件） | 先裁「是否建一条探索工具固定伤害条目」；建了才谈「视为声骸技能」的跨角色联动 |
| 2 | 秋水【迷雾潜行】**结束条件** | 原文**没写**（无秒数、无解除句）⇒ 现按「雾气窗与门窗都过期」近似 | 请 Wu 拍口径（实测/视频证据优先）；定下来后只改 ④ 条一处 |
| 3 | 洛可可【飞跃幻想】**解除条件**（「不处于空中 / 处于后台」） | 轴行没有「起身/切后台」事件 ⇒ 只记账不清除（近似「进过就一直算」） | 若要做真状态，需「空中/后台」事件源（与 l 型形态类同批设计） |
| 4 | 秋水【雾滴】→【雾化子弹】的**持续消耗速率** | 原文「期间可持续消耗」无速率；现用 `qsMistDrink`（每次进入潜行消耗量，默认 0） | 有实测（每秒几点 / 潜行多长）再换真时序；届时 ⑤ 条拆成消耗规则 |
| 5 | 「常态攻击」是否含 z11~z13（幻想照进现实） | 本批**不含**（原文把它单列一节且无回复句） | 若 Wu 认定算，则 ⑤ 条 `when.skills` 加 z11/z12/z13 |
| 6 | 洛可可 C1 的**10 点协奏能量** | **未接**：本表无协奏能量记账原语 | 与「协奏能量账」另一批统一接 |
| 7 | 秋水「穿门攻击 **+10%**」（虚实之门基础乘区） | **未接**（本批不新增乘区读者） | 单开小批：`qsDoorUntil` 已在，接 `zone:"atk"` 的窗口条目即可（会动数字，需重锁基线） |
| 8 | 秋水【雾化分身】（1 个 / 8 秒造物）+ C2「攻击被分身嘲讽目标 +15% 攻击」的门 | **未接**（造物无伤害条目；C2 攻击 +15% 已是静态无条件条目） | 若做造物，需先裁「分身存在性」是否影响 C2 门 |
| 9 | 秋水 e01/e11 都开 8 秒【雾气】窗（既有近似） | **未改**（`DATA_APPROX.qiu_mist` 登记项） | 与「雾气本身时长」同批处置（雾滴的生成量现在依赖这扇窗） |

---

## 9. 工作树与提交边界

- 改动文件（7 个，全部**显式路径** `git add`，不用 `-A`）：
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\data\机制-状态.js`（**+263 行**：7 资源 / 15 规则 / 2 轴行字段 / 3 轴级输入）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\_scripts\test-engine.mjs`（C416 清单 +3、C743/C744 计数、FULL_KEYS +2、新增 C792–C793）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\_scripts\resource-model-runtime-verify.mjs`（`ADMISSION_POLICY` 334 + 口径注释）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\_scripts\resource-model-runtime-selftest.mjs`（expectedSupported 334）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\_scripts\resource-model-admission.json`（重冻结）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\ui-v2\build\resourceModelPackagesData.js`（重生成）
  - `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\ui-v2\tests\resourceModelRuntime.test.js`（计数 327 → 334）
  - 另新增本报告 `C:\002START\ww-parallel\lane-dmg-r2-qiuluo\_work\dmg-r2-qiuluo.md`
- 编码/行尾自证（113 §8）：`data\机制-状态.js` 无 BOM、**CRLF 14,085 / bareLF 0**（1,274,520 → 1,297,039 B）；其余 6 个文件维持原 BOM/LF（`test-engine.mjs` 等为 UTF-8 BOM + LF）。
- 不提交：`ui-v2\node_modules`（本地复制，未跟踪）、`.jxai\tmp`（编译产物 `resource-model-compiled/`）、`dist`。
- **未跑**：九闸 `verify-all --final`、`npm run build`、8787；**未推送**。
- `_memory\WORKLOG.md` **未改**：`agent-text-lint` 的 ACTIVE-SIZE 上限 30,720 B，当前 30,688 B（仅 32 B 余量）⇒ 按「唯一集成会话合入」由集成会话统一登记/压缩，避免本 lane 撞上限。

---

## 10. 复现命令（本 lane 实测）

```powershell
$g = "C:\002START\_tools\Git\cmd\git.exe"
& $g -C C:\002START\ww-parallel\lane-dmg-r2-qiuluo branch --show-current     # parallel/dmg-r2-qiuluo
& $g -C C:\002START\ww-parallel\lane-dmg-r2-qiuluo rev-parse HEAD            # 起点 a8f53431…

cd C:\002START\ww-parallel\lane-dmg-r2-qiuluo
node _scripts\schema-check.mjs                                                # H=0 / W=72
node _scripts\resource-model-compile.mjs --no-write                           # resources=341 / windows=66 / partial 0
node ui-v2\build\resourceModelPackages.js --write                             # 56 包 / 334 资源（784,923 B）
node ui-v2\build\resourceModelPackages.js --check                             # PASS
node _scripts\resource-model-runtime-verify.mjs --admission --write           # 重冻结 334/334/0
node _scripts\resource-model-runtime-verify.mjs --admission --check           # PASS（sha 709c179f…）
node _scripts\test-engine.mjs                                                 # 785 项
node _scripts\baseline-run.mjs                                                # 1255/1255
node _scripts\resource-model-runtime-verify.mjs                               # 426 / 0 差异
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off     # 426 / 0 差异
node _scripts\resource-model-runtime-selftest.mjs                             # 7/7 类 / 265 轴
cd ui-v2; npm test                                                            # 478/478
cd ..
node _scripts\agent-text-lint.mjs --root . --strict-path-refs
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs
```

---

## 11. 交接摘要（给集成会话）

1. **合入顺序**：本 lane 单提交；cherry-pick 后先跑 `resource-model-runtime-verify --admission --check`（应 **334/334/0**、sha `709c179f…1e3d`）与 `test-engine`（应为 **785 项**）。
2. **准入 policy** 已改为 `{total:334, supported:334, blocked:0}`；若主库同时推进其他 lane，先确认 `ADMISSION_POLICY` 与 `resource-model-admission.json` 同源，再重算/重冻结（生成件 `resourceModelPackagesData.js` 必须同批 `--write`）。
3. **WORKLOG 未改**（见 §9）；请在集成收尾统一登记本 batch。
4. **数字面**：本批 0 漂移（7 条资源无乘区读者）；若后续接 §8 #7（穿门 +10% 攻击）等读者，必须重跑 baseline 归因与重锁。
5. 不要把 `ui-v2\node_modules`、`.jxai\tmp` 带进提交；本 lane 未跑 build / 8787 / 九闸。