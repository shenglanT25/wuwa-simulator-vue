# dmg-g6-readers · 炽霞【加麻加辣】/ 清宵三资源生成 / 清宵 W-27 去双算（独立 lane）

> 日期：2026-12-12
> 独立克隆：`C:\002START\ww-parallel\lane-dmg-g6-readers`（`--no-hardlinks`；`.git` 独立、**无 alternates / 无 commondir**；分支 `parallel/dmg-g6-readers`）
> 起点：主库 `C:\002START\鸣潮伤害模拟器2` 的 **`668063a3`**（= 本 lane 的 `HEAD` 与分支起点）
> 原文权威：`_scripts/_appfeng-cache/1202.json`（炽霞）、`1413.json`（清宵）
> 本批不改动主库；**未推送**；按派单**未跑九闸 / build / 8787**。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 炽霞【加麻加辣】 | **接成真层数**（`stack.加麻加辣`，0~30 层 / 逐层独立 10 秒 / 每层攻击 +1%）；e11（热压弹伤害）每发命中 +1 层（**有弹才叠**）；C5「叠至满层 +30%」由 needFlag 手改门改成 `resGate:{res:"加麻加辣",min:30}`（读真层数） |
| 清宵【琴心】/【剑韵】/【心剑意】 | **未知生成接上**：三条都标 `gen:"unknown"` + `genWhy`，生成量走**轴级输入** `qingQinHit`/`qingJianHit`/`qingXinHit`（默认 0，不猜数）；按原文补触发点与两条门（天心空明 ×2 / 昙体仙身期间不能拿琴心·剑韵） |
| 清宵 W-27（`qing_lock` 双算） | **删静态 `qing_lock`，保留逐层 `deep`**（ADR-10）。原文只按**目标真实层数**、只加深**清宵本人 5 类技能**；静态条目是「恒 15 层 = +65% + 全队」⇒ 清宵本人双算、队友白吃。两张绑它的对比卡由 ×1.433333 改口为 ×1.000000 |
| **引擎缺陷（同批收口）** | `TL.preloadBuffs` **不查 `resGate`**：`dur:999` + 无 `skills` 的状态门条目会在 t=0 被无条件挂上 ⇒ C5 在 0 层就会 +30%。已加 `if (b.resGate) continue;`（预加载只跳门，逐拍仍由 `Engine.Buff.isActive` 按真层数判；实测只影响本批这一条） |
| 数字漂移 | 官方轴：**炽霞 5 段 +10 段里的 5 段**（见 §5）；**清宵 5 段全降**（−604,276.102 ～ −1,227,999.681，全部来自 `qing_lock` 的 ×1.65）。基准卡 **1 文件 / 12 个数值路径**重锁，其余 **0 漂移** |
| 核心读数 | `test-engine` **774**（+3）；`baseline-run` **1254/1254**（权威 0 / 未核 0 / exempt 1）；`ui-v2` **456/456**；runtime **425 轴 0 差 / 311 准入**；默认臂=显式关闭臂 **425/0**；schema **H=0 / W=72**；lint 0/0/29；文档 11/0；路径 350/0；phase-fields 676 条 0 踩点 |
| 提交 | 待提交（显式路径）；**未推送** |

---

## 2. 炽霞【加麻加辣】（读者：攻击区 + C5 阈值）

### 2.1 原文（`1202.json`，逐字）

- skill[7]「加麻加辣」（固有技能）：「共鸣技能**咔咔压制**持续期间，**每发【热压弹】命中**可使**攻击提升1%**，**持续10秒**，**可叠加30层**。」
- mingzuo C5：「固有技能加麻加辣**叠加至满层**时，攻击**额外提升30%**。」

### 2.2 落地

| 项 | 实现 |
|---|---|
| 层数 | `DATA_STATES.炽霞.stack.加麻加辣 = { max:30, dur:10, decay:"layer", buff:[{ id:"chx_jmjl_atk", zone:"atk", per:0.01 }] }` |
| 计时口径 | `decay:"layer"` = **逐层独立 10 秒**（原文「持续10秒」挂在「每发命中」上，没有「重复获得刷新持续时间」的措辞；整窗刷新会把先叠的几层一起续命） |
| 生成 | e11（热压弹伤害）每发命中 **+1 层**；`if:"res.热压弹 > 0"`（**有弹的那一发才叠**；「消耗完毕退出咔咔压制」⇒ 0 弹不发弹、不叠层。W-01 只保证技能不被吞，不凭空给层） |
| 为什么不是满值起手 | 层数只能由咔咔压制的命中生成（原文没有「进战自带」）⇒ 默认 **0 层**（与莫特斐【节奏自由】`stack.加强音` 同一口径；ADR-2 的「默认满值只是初始值」不适用于「只能战斗内生成」的层数） |
| C5 | `chx_c5_atk` 从 `needFlag:true + cond:{"加麻加辣":{">=",30}}` 改成 `resGate:{res:"加麻加辣",min:30}`（读 `Mech.stackLive`，衰减已计入）；`chainRefs[4].needFlag` 同步改 false；条件列术语「加麻加辣」标 `_deprecated`（唯一消费者已改真层数 ⇒ 填了不再影响判定） |
| 时序 | 照 D149：`stackStep` 在 `nowActive` 快照之前 ⇒ **本击叠的层本击不吃**，下一击起才 +1% |

### 2.3 界面入口 / 输入 / 输出

- **入口**：行检查器 →「资源流转」（`stack` 键已由 `ui-stack-flow` 纳入，显示「加麻加辣 N 层 / 剩 10 秒」）。
- **输入**：无轴行字段（层数只能战斗内生成；要「起手就满层」请排 30 发 e11）。**不再需要**在「条件」列填 `加麻加辣=30`（该术语已标 `_deprecated`，填了不产生判定）。
- **输出**：攻击区（每层 +1%、满 30 层 C5 再 +30% ⇒ 满层共 **+60% 攻击**）→ 进入后续每一击的伤害；满层/未满层可在 `buffIds` 里看 `chx_c5_atk` 是否出现。

---

## 3. 清宵【琴心】/【剑韵】/【心剑意】（未知生成 = 轴级输入 + gen:unknown）

### 3.1 原文（`1413.json` skill[2]，逐字）

- 「【琴心】获取规则 上限100点。**藏剑式**造成伤害时，获得【琴心】。处于【昙体仙身】状态时，**无法获得**【琴心】。」
- 「【剑韵】获取规则 上限100点。**执剑式**造成伤害时，获得【剑韵】。处于【昙体仙身】状态时，**无法获得**【剑韵】。」
- 「【心剑意】获取规则 上限100点。**普攻·昙体仙身、闪避反击·昙体仙身**造成伤害时，获得【心剑意】。」
- 「天心空明：**藏剑式/执剑式**造成伤害时，获得【琴心】/【剑韵】**效率提升100%**。」
- 招式归属（skill[0]/skill[1]）：「普攻·弦剑第1/4段为藏剑式；第2/3段为执剑式」「空中攻击·弦剑／闪避反击·弦剑／浮声一刹·凌霄 …该技能为执剑式」。

### 3.2 落地

| 资源 | 声明 | 触发点（`phase:"after"`） | 门 |
|---|---|---|---|
| 琴心 `qin` | `gen:"unknown"` + `genWhy`；`max:100 / init:100`（默认满值口径不变） | `a01`/`a04`（藏剑式） | ① `!res.tantai` ② 天心空明期间**同额再加一条**（= ×2） |
| 剑韵 `jian` | 同上 | `a02`/`a03`、`空1`/`空2`/`空3`、`s01`（闪避反击·弦剑）、`e11`（凌霄） | 同上 |
| 心剑意 `xinjian` | `gen:"unknown"` + `genWhy`；`init` **仍 0**（W-28 待裁，本批不动） | `a11`~`a14`（普攻·昙体仙身）、`s11`（闪避反击·昙体仙身） | 无（这两个技能只在昙体仙身下存在 = 技能本身即门；效率 +100% 只写给琴心/剑韵 ⇒ 不翻倍） |

- 新增状态旗标 `res.tantai`（昙体仙身）：`z01` 置 1（同时清空琴心/剑韵）、`z11` 置 0；`tianxin` 的注释同步改成「真读者」。
- **为什么把 ×2 拆成两条规则**：模型侧只把**纯 `axisVal(<键>)`** 认成「未知量来源」，`axisVal(...) * (res.tianxin?2:1)` 会降级成 `expr`，导致 `gen:"unknown"` 与来源对不上（`ADAPTER.GEN_UNKNOWN_WITHOUT_UNKNOWN_SOURCE`）。拆成「基础一条 + 天心空明同额一条」后两条都是纯 `axisVal`，语义也更贴原文（「效率提升100%」= 同额再加一次）。
- `DATA_APPROX.qing_xinjian`（「心剑意没有自动积攒路径」）**整条移出**：缺口已从「无路径」缩成「单次量未知」，后者由轴级输入表达。

### 3.3 界面入口 / 输入 / 输出

- **输入**：轴表上方「轴级输入」条新增 3 项——「清宵·每次获得【琴心】」「清宵·每次获得【剑韵】」「清宵·每次获得【心剑意】」（number，0–100，**默认 0**）。填 10 ⇒ 每次命中按该量获得（琴心/剑韵在天心空明期间按 20）。
- **入口（资源）**：轴行「琴心 / 剑韵」起始值字段照旧（`qin`/`qj`）；行检查器「资源流转」显示三条资源的命中前后值；`z01`（重击·弦剑）仍清空琴心/剑韵、`z11` 仍清空心剑意。
- **输出**：三条资源本身**不进乘区**（读点仍是「琴心+剑韵充满 ⇒ 可施放 z01」「心剑意充满 ⇒ 可施放 z11」的玩家自选门槛，W-01 不吞技能）⇒ 本批对 KPI 的 0 影响由「默认 0」保证；填了输入才影响「能不能排 z01/z11」的资源流水。

---

## 4. W-27 原文裁定（ADR-10）与 ADR

### 4.1 逐字对原文 vs 引擎现状

| 项 | 原文（1413.json skill[2]/skill[7]） | 引擎现状（改前） | 判定 |
|---|---|---|---|
| 受益面 | 「受到**清宵**以下技能伤害加深 2% …」+ 5 类点名技能（重击·弦剑 / 普攻·昙体仙身 / 闪避反击·昙体仙身 / 重击·天钧荡煞·昙体仙身 / 共鸣解放·天光云影沧澜兴） | 逐层规则（`rules[10]`）**完全同形**；静态 `qing_lock` 是 `team:true`、`skill:"a01"`、`zone:"deep"` **无技能白名单** ⇒ 发给全队、放大全部技能 | 静态条目 **越界** |
| 数值 | 按**真实层数**：每层 2%，前 7 层每层再 +5%（0 链 1 层 = 7%；2 链可到 25 层 = 85%） | 逐层规则同形；静态条目 `value:0.65` = 「15 层满配」的**上限值** | 静态条目 **恒上限**（低层偏大、2 链被封顶） |
| 是否并存 | 只应有一份 | 两份并存 ⇒ 清宵本人**双算**、队友**白吃 65%** | **不得继续双算** |

### 4.2 裁定

**保留逐层 `deep`（`rules[10]`），删除静态 `qing_lock`。** 依据：① 与原文逐字同形（层数 + 白名单 + 受益者）；② 单一入口；③ 上限/前 7 层额外项逐层表达式能表达，静态条目只能给恒值。全文见→ **ADR-10**（`C:\002START\ww-parallel\lane-dmg-g6-readers\_memory\ADR.md`）。

### 4.3 落地与守门

- `data/增益-BUFFS.js`：删 `qing_lock`，原位留注释（原文依据 + 「别再按旧写法复活」）。
- 基准卡（`_scripts/baseline-gen.mjs`）：`comp/清宵~赞妮/z13/withMate`、`withMate-c4` 的 `expectRange` → `[1,1]`、`expectExact: 1`，note 写明「W-27/ADR-10」：**队友一口都不吃**（谁把 team 的 65% 加回来就红）。
- 断言 **C782**：全库 0 条 `qing_lock`；逐层规则 `add` 与 8 个 code 逐字；队友臂（清宵 a01 vs z11 → 赞妮）逐位相同；**反向**：按旧写法把 `qing_lock` 塞回 `DATA_BUFFS` ⇒ 赞妮恰好 ×1.433333（= `(1+0.5+0.65)/(1+0.5)`，被删掉的那一份双算），摘掉后逐位复原。
- 未改：清宵本人的逐层加深、凝识/清邪剑诀/万物和鸣/心识锁定上限等（C73/C571/C657/C682 仍守）。

---

## 5. 数字归因（逐行 / 逐段）

### 5.1 官方轴（`migrate-fingerprint`，4253 行 / 差异 0）

**炽霞（+1 层攻击 1%；e11@7.0 之后生效）**

| 段 | 改前 cum | 改后 cum | 差额 | 归因（逐行） |
|---|---:|---:|---:|---|
| `炽霞@c0` | 83,263.446 | **83,588.332** | **+324.886** | e21@7.8 +42.198、空1@9 +3.108、s1@10 +32.799、e21@11 +42.198、r1@12 +153.450、延1@15 +51.133（谐1/q 无 dmg） |
| `炽霞@c1` | 91,507.179 | **91,876.042** | **+368.863** | 同上比例（1 链 e21 必暴 ⇒ 各行增量按暴击档放大） |
| `炽霞@c3` | 91,507.179 | **91,876.042** | **+368.863** | 与 c1 同值（该轴 C2/C3 无额外写口） |
| `炽霞@c5` | 91,507.179 | **91,876.042** | **+368.863** | 与 c1 同值 —— 官方轴只排 1 发 e11 ⇒ **1 层** ⇒ C5 的「满 30 层」**不成立**（改前 needFlag 手工门在官方轴里也是关的） |
| `炽霞@c6` | 92,374.585 | **92,748.075** | **+373.490** | C6「轰轰后全队普攻 +25%」在 t=7.8 已开，1 层攻击摊到普攻行上 |

**清宵（删 `qing_lock`：a01 之后 15 秒内、清宵全部技能 ×1/1.65）**

| 段 | 改前 cum | 改后 cum | 差额 |
|---|---:|---:|---:|
| `清宵@c0` | 1,997,601.415 | **1,393,325.313** | **−604,276.102** |
| `清宵@c1` | 2,408,083.047 | **1,662,527.609** | **−745,555.438** |
| `清宵@c2` | 2,644,885.505 | **1,873,161.044** | **−771,724.461** |
| `清宵@c3` | 2,958,011.891 | **2,098,572.297** | **−859,439.594** |
| `清宵@c6` | 4,615,613.026 | **3,387,613.345** | **−1,227,999.681** |

逐行机制（同一套轴、临时把 `qing_lock` 塞回 vs 不加，生产 `runAxis` 探针实录）：a01@5.0 之后**每一行**（a01/a02/a03/a04/a11~a14/空1~空4/s01/s11/z01/z11/r1/延1/q …）都恰好吃 ×1.65；0 链 a01 行 5,302.456 → 8,749.052、z11@17 207,929.137 → 298,636.479。链越高双算越重（a9 追加行也吃，c1 起 5.0 行另有 a9 79,059.431 → 130,448.061）。

### 5.2 基准卡（`baseline-run`，1254/1254、漂移 0）

`manifest.relock.oldValues` 只记 **1 个文件 / 12 个数值路径**（两张 comp 同属 `cards/清宵.json`）：

| 路径 | from | to |
|---|---:|---:|
| `comps[0].expect.targetDmg` / `targetParts[0].dmg` | 131,558.588 | **91,785.062** |
| `comps[0].expect.targetBuffIds` | `qing_lock/wp:zan:0/…` | `wp:zan:0/…`（少 qing_lock） |
| `comps[0].expect.ratio` / `expectRange[0..1]` | 1.433333 / [1.35,1.55] | **1** / **[1,1]** |
| `comps[1].expect.targetDmg` / `targetParts[0].dmg` | 131,558.588 | **91,785.062** |
| `comps[1].expect.targetBuffIds` | 同上 | 同上 |
| `comps[1].expect.ratio` / `expectRange[0..1]` | 1.433333 / [1.40,1.47] | **1** / **[1,1]** |

`reason`（写进 `manifest.relock.reason`）：「dmg-g6-readers（W-27·ADR-10）：删静态 qing_lock（a01 触发 / deep +65% / team:true）后，comp/清宵~赞妮 两张卡由 1.433333 回到 1.000000（原文只加深清宵本人 5 类技能）；炽霞【加麻加辣】接真层数但官方轴无 e11 行 ⇒ 0 漂移」。
其余 1252 张卡（含炽霞 @c0~@c6 输出轴、清宵 `j131Boundary`）**逐位不动**（炽霞官方轴无 e11 行 ⇒ 层数为 0；清宵输出轴无 a01 前置 ⇒ 从未触发 `qing_lock`）。

### 5.3 指纹（`_scripts/fingerprint/evcov-pre.json`）

`rebaselined` **94 → 104**（+10：清宵 @0/@1/@2/@3/@6 五段 + 炽霞 @0/@1/@3/@5/@6 五段），每条带 why 与 `fpFrom/fpTo/cum/rows`；其余 224 段严格相等（C672/C678 双守）。

---

## 6. 资源模型 / 准入 / 运行时（从合并后数据重算）

| 项 | 改前（668063a3） | 本批后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| 角色包 | 55 | **55** | 0 | 两人原本就有包 |
| 角色资源（admission） | 309 | **311** | +2 | 清宵 `tantai`（flag）+ 炽霞 `加麻加辣`（stack） |
| 资源总量（含通用块） | 316 | **318** | +2 | 同上 |
| `resKeys` / `stackKeys` | 286 / 29 | **287 / 30** | +1 / +1 | 同上 |
| sources / consumers | 205 / 127 | **211 / 127** | +6 / 0 | 5 条清宵 gain + 1 条加麻加辣 gain |
| passives | 53 | **54** | +1 | `stack.加麻加辣.buff`（每层攻击） |
| anomalies | 26 | **31** | +5 | 清宵 qin×2（基础+天心空明）/ jian×2 / xinjian×1「生成未知」 |
| stateWrites | 390 | **392** | +2 | `加麻加辣` / `tantai` 写点 |
| axisInputs | 39 | **42** | +3 | `qingQinHit` / `qingJianHit` / `qingXinHit` |
| rules（legacy 侧统计） | 656 | **662** | +6 | 清宵 +5、炽霞 +1 |
| windows | 59 | **59** | 0 | — |
| 内联包 `resourceModelPackagesData.js` | 713,876 B | **725,058 B** | **+11,182 B** | 2 条资源 + 6 条规则 + 3 条轴级输入 + 新 stack 的投影 |
| 准入冻结件 sha256 | `3c01a772…` | **`46354659ff8e8ccec10d250f2a6b7ae9aaeca15b8561aa8057620766b845deeb`** | — | 311/311/0 |
| 模型编译门槛 | 全过 | **全过** | — | ADAPTER errors 0 / violations 0 / blocksB1c 0 / windows.partial 0 / reconcile 17 检查 0 不符 / 引擎桥接证据全过 |

> 引擎桥接证据：本批在 `TL.preloadBuffs` 插了 7 行 ⇒ `_consumeArm` 行号 11861 → **11868**，`ENGINE_OPEN_BRIDGES` 的 `source.line` 同步（否则 `ADAPTER.ENGINE_OPEN_DRIFT`）。

---

## 7. 指定检查读数

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (774 项)**；新增 C780/C781/C782 |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威漂移 0 / 未核漂移 0 / exempt 1；闸0 ✓、闸1b 逐字相等、闸1c verified 144、闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；`BUFFS 527 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425 ｜ 逐位一致 425 ｜ 差异 0 ｜ 准入 311/311** |
| `… --default-vs-explicit-off` | 0 | **425 ｜ 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `… --admission --check` | 0 | **CHECK PASS**；resources=311、supported=311、blocked=0、sha256 `46354659…` |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；bytes=725,058 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（提交后复跑同为 456/456） |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | `ok:true`；errors **0** / warnings **0** / 检查项 **29/29**；`--selftest` **16/16 PASS** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（**676** 条 rules，含通用块 14 条） |
| `node _scripts/migrate-fingerprint.mjs` | 0 | 命中 **4253** 行 ｜ 差异 **0**；结论「逐位等价 ✅」 |
| `git diff --check` | 0 | 干净树 0 输出。注：提交前对 `data/机制-状态.js`（索引里是 **CRLF**）做 diff 会报 `trailing whitespace` —— 与既有批次同源（`20ab3e5a` 的同一命令同样报），不是本批引入；`git -c core.whitespace=cr-at-eol diff --check` **exit 0 / 无输出**（无真实行尾空白） |

### 7.1 测试台输入重锁（显式 review，不是「为绿灯改哈希」）

`机制交流/98-近似机制清单.md` 是 lint 的 `harnessInputs` 之一（C401 按 id/name 与数据表对账）。本批按「缺口消失就删条目」把 `qing_xinjian` 从 `DATA_APPROX` 移出、并把 `chx_heat` 的现状改写（弹量/层数已接真），98 号必须同步 ⇒ 哈希变化。按配置 `reviewPolicy` 走三步：

1. **改测试**：C401 的下界 `o.n >= 27` → **26**、C434 `o.n === 27` → **26**（与「条目移出」同批，判据本身没放宽：仍是「清单规模只许增不许被悄悄改小」的下界）。
2. **归因**：数据侧删除/改写的原因见 §3.2 与 98 号 §9.1/§9.4 的改写；本报告 §6 记 anomalies +5 / axisInputs +3。
3. **重锁**：`_scripts/agent-text-lint.config.json` 的 `harnessInputs["机制交流/98-近似机制清单.md"]` 由 `382052 B / 0D2B8FDE…` 改为 **`383560 B / DECB2195CAA4819CBD99FB440422547051C20C8233B11D06BB847B7331E52704`**（`--selftest` 16/16 PASS，未被夹具遮蔽）。

---

## 8. 覆盖面与鉴别力（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C780**（炽霞层数） | 声明形状（max/dur/decay/每层 0.01）、生成（+1 / 0 弹不叠 / 35 发夹 30）、逐层攻击（e21 ×1.008929）、逐层 10 秒到期回基、C5 阈值（29 层无 / 30 层有 / 0 链无）、三处反向（摘 gain / 摘 buff / 摘 resGate）+ 逐字节还原 | 满层 60% 攻击在真实配装下的绝对值（由基准卡/指纹外推） |
| **C781**（清宵三资源） | `gen:"unknown"` + genWhy、默认 0、三组触发点、天心空明 ×2 / z11 后 ×1、昙体仙身门（琴心/剑韵 0、心剑意 10）、上限 100、五条 gain 全摘 ⇒ 0、还原逐位 | 「官方每次多少点」本身（原文没给：不猜，玩家输入） |
| **C782**（W-27） | 全库 0 条 `qing_lock`、逐层规则形状（8 code + 表达式）、队友臂逐位相同、塞回旧条目必 ×1.433333 | 清宵本人层数加成（C73 另守） |
| **1254 张基准卡** | 现有卡不回退；两张 comp 改口后守「队友不吃」 | 炽霞官方轴无 e11 ⇒ 层数在卡里结构性看不见（由 C780 守） |
| **指纹 4253 行 / evcov fixture** | 逐行账本与重录值一致（其余 224 段严格相等） | 改动的 10 段以 `rebaselined` 显式登记（不是静默放过） |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启 = 显式关闭 | 「层数该不该满值起手」是产品口径（本批默认 0） |

改坏实测（本批）：摘 e11 的 `gain` ⇒ 0 层（C780 红）；摘 `stack.加麻加辣.buff` ⇒ 攻击不涨（红）；摘 C5 的 `resGate` ⇒ 29 层也 +30%（红）；摘清宵五条 `gain` ⇒ 三条资源全 0（C781 红）；把 `qing_lock` 塞回 ⇒ 队友 ×1.433333（C782 红）。全部还原后逐字节复绿。

---

## 9. 同批发现并修掉的引擎缺口（`TL.preloadBuffs` 不查 `resGate`）

- **现象**：C5 改 `resGate` 后，官方轴 @c5 的 cum 从 91,507.179 跳到 106,196.273（+16%）—— 1 层就吃到了 +30%。
- **根因**：`TL.preloadBuffs` 的预加载条件只排除 `needFlag` / `cond`，不看 `resGate`；`chx_c5_atk` 是 `dur:999` + 无 `skills` ⇒ 在 t=0 被无条件挂上（v481 记过同族：`TL.preloadBuffs` 不查 resGate）。
- **修法**：预加载加 `if (b.resGate) continue;`（**只跳预加载**；条目的存在性/生效仍由 `TL.triggerBuffs` 每事件兜底 + `Engine.Buff.isActive` 逐拍按真层数判）。
- **影响面**：全库 `resGate` 条目共 10 条，只有 `chx_c5_atk` 是 `dur:999` + 无 `skills`（其余 9 条 `dur` 短或带 `skills`）⇒ 数字只影响本批这一条；C515 的「精确清单 9 → 10 条」同步。
- **证据**：修后 @c5 = 91,876.042（与 @c1 同值，C5 不成立）；C780 的 29/30 层成对臂与「摘 resGate ⇒ 29 层也吃」反向臂。

---

## 10. 提交与工作树

- 分支 `parallel/dmg-g6-readers`，起点 `668063a3`，实现提交 **`d3efe475`**（81 文件，+1523 −1590）；**未推送**。
- 提交后干净树复跑：`test-engine` **774**、`baseline-run` **1254/1254**、`schema-check` H=0/W=72、admission `--check` PASS（311/311/0）、runtime **425 轴 0 差**、packages `--check` PASS（725,058 B）、`ui-v2` **456/456**、lint 0/0/29、文档 11/0、路径 350/0（与提交前逐项相同）。
- 显式路径提交（无 `git add -A`）；范围：`data/机制-状态.js`、`data/增益-BUFFS.js`、`鸣潮伤害模拟器.html`、`_scripts/{test-engine,baseline-gen,migrate-fingerprint,resource-model-adapter,resource-model-runtime-verify,resource-model-runtime-selftest}.mjs`、`_scripts/baseline/{manifest.json,cards/*.json}`、`_scripts/fingerprint/evcov-pre.json`、`_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`、`_memory/ADR.md`、`_memory/WORKLOG.md`、`机制交流/98-*.md`、`机制交流/103-*.md`、`_work/dmg-g6-readers.md`。
- 未入库（按派单/惯例）：`ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 行尾：`data/机制-状态.js` 保持 **CRLF**；`*.mjs`/`*.js`（含 ui-v2）保持原 LF；`resource-model-admission.json` / 内联包保持单行生成格式。

---

## 11. 待裁 / 下一批

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 清宵【心剑意】`init:0`（W-28：是否默认满值） | **本批不动**。原文只给上限 100 与获取条件，没有「进战自带」；Wu 2026-12-11 的「默认满值」口径是否扩到它仍未拍。现状：轴行「前置」/「满足」+ 轴级 `qingXinHit` 两条入口并存 |
| 2 | 清宵【天心空明】的「对目标额外累积偏谐值」与「切换角色提前结束强化」 | 本批只接「效率 +100%」；偏谐值累积与切人结束仍由既有 `z01Boost` 口径承担（未新增） |
| 3 | 炽霞「累计消耗 30 发 ⇒ 轰轰」「消耗完毕退出咔咔压制」 | 按 W-01 不建吞技能门（只作诊断）；若要「自动替换 e21」，需另拍 |
| 4 | 炽霞【加麻加辣】在**轴行**上的起手入口 | 现在只能战斗内生成。若 Wu 要「起手 30 层」做对比，可加行字段（0~30）——但要先拍「层数是否可手填」 |
| 5 | 清宵【凝识】上限 C2 25 层（W-11 已改）与 `qing_lock` 的联动 | 本批删静态条目后，2 链 25 层只会体现在逐层 `deep`（0.02×25+0.05×7 = 0.85）—— 与原文一致，但**高链清宵的绝对值会明显高于旧静态口径**（旧 65% 封顶） |
| 6 | `qing_lock` 历史文档残留 | `机制交流/112` §7.x 与 `_work/dmg-res-g6-integration.md` 仍按「未改」记述（历史记录，按惯例不改）；本批以 ADR-10 + 本报告为准 |

---

## 12. 复现

> 前置：本 lane 克隆起来时 `ui-v2/node_modules` 与 `.jxai/tmp/echo_final2.json` 都不在 git 里 —— 前者从主库目录整份复制（`acorn`/`vite` 等 27 个包，否则 C745 的 `res-runtime-verify` 起不到桥），后者是 `baseline-gen` 的官方面板源（`_scripts/baseline/core.mjs` 的 `OFFICIAL_JSON`，从主库 `.jxai/tmp/` 复制）。两者都不入库。

```powershell
# 数据/引擎断言
node _scripts\test-engine.mjs

# 基准卡（含重锁留痕）
node _scripts\baseline-run.mjs

# 结构契约 / 近似项 / 轴级输入
node _scripts\schema-check.mjs
node _scripts\phase-fields.mjs

# 资源模型（生成件 → 准入 → 运行时）
node ui-v2\build\resourceModelPackages.js --check
node _scripts\resource-model-runtime-verify.mjs --admission --check
node _scripts\resource-model-runtime-verify.mjs
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off

# 指纹（旧轴 + 事件轴）
node _scripts\migrate-fingerprint.mjs

# UI
cd ui-v2 ; npm test

# 文档/路径
node _scripts\agent-text-lint.mjs --root . --json --strict-path-refs
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json
```