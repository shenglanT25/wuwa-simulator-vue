# dmg-jingran-xingtu · 景燃【行途】+【炁】联动（独立 lane）

> 日期：2026-12-12｜lane：`C:\002START\ww-parallel\lane-dmg-jingran-xingtu`（分支 `parallel/dmg-jingran-xingtu`，起点 `bbca9f36`）
> 主库：`C:\002START\鸣潮伤害模拟器2`（HEAD `bbca9f36`，本 lane 只读引用，未改动）
> 依据：`_work/dmg-res-g4-integration.md` §12-1（下一批建议）、`_work/resource-master-group4-2026-12-11.md` §2.1 R1/R6、原文缓存 `_scripts/_appfeng-cache/1212.json`
> 边界：**不推送**；**不跑九闸 / build / 8787**；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；`.git` 为独立克隆（`--no-hardlinks`，无 `objects/info/alternates`，`origin` 仅指向主库用于对拍）

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 克隆 | `--no-hardlinks` 独立克隆，`git rev-parse HEAD` = `bbca9f36`，分支 `parallel/dmg-jingran-xingtu` 自 `bbca9f36` 起；`.git/objects/info/alternates` **不存在**，`packed-refs`/`objects/*` 全部自持（8 个 0x00~0xff 分桶齐全），`config` 无 alternates 段 |
| 数据增量 | 景燃 **+2 资源**（`行途` 3 层满值 / `xtUntil` 15 秒窗）、**+3 规则**、**+1 轴行字段**（`xt`）；景燃规则 23 → **26**，全库规则 590 → **593** |
| 语义 | `r1 +3 层`（`gain` 夹上限）＋开 15 秒窗；`z01/z11` 各 **−1 层**且**持有**时 **+200 炁**（一句原文一条规则、门槛只读一次）；到期 `pre` 档清零；**W-01**：0 层只是拿不到 200 点，重击照打 |
| 模型包 / 准入 | 角色包 **53（不变）**、资源 **282 → 284**；准入 **284 supported / 0 blocked**，冻结件 sha256 `03d4fb35…d7b714`，`--check` PASS |
| 数字归因 | **伤害 0 变动**：`baseline-run` **1251/1251**（verified 漂移 0 / pending 漂移 0 / exempt 1）；主库 vs lane 六条景燃轴逐位相同；`resource-model-runtime-verify` 422 轴差异 0。变化的只有**资源账**（炁 / 行途），逐行见 §5 |
| 重锁 baseline 卡 | **0 张**（0 漂移 ⇒ 无须重锁）；改口的只有**测试侧**三处（C754 两臂隔离、ui-v2 规则下标、C743/C744 资源计数），oldValues/reason 见 §6 |
| 指定检查 | `test-engine` **753/753**；`baseline-run` **1251/1251**；`schema-check` **H=0 / W=72**；`runtime-verify` **422 轴 / 差异 0 / 284 supported**；`admission --check` **PASS**；`default-vs-explicit-off` **422 / 0**；runtime selftest **7/7 / 264 轴**；`ui-v2 npm test` **452/452**；lint **0/0**；doc-drift **11 文档 / 0 违规**；check-paths **350 文件 / 0 违规** |
| 提交 / 推送 | 显式路径提交（8 文件），**未推送** |

---

## 2. 原文依据（逐字）

`_scripts/_appfeng-cache/1212.json`（景燃，热熔·长刃）

**`skill[3]` 万鬼同葬（共鸣解放）**

> 「攻击目标，造成热熔伤害，本次伤害为重击伤害，施放时获得100点【命火】。
> 施放后获得下述效果。
> ·若景燃的当前生命值大于生命上限的50%，将当前生命值降至生命上限的50%。
> ·获得200点【炁】。
> ·**获得3层行途**。
> ·进入荧惑状态，持续15秒。」

**【行途】（同一桶内独立小标题）**

> 「**行途**上限为3层，施放重击·劫魄或重击·踏罡时，**获得200点【炁】，并减少1层行途，持续15秒**。」

**`skill[2]` 逆渡三途「【炁】获取规则」（与本批的接口句）**

> 「·施放共鸣解放·万鬼同葬**或持有行途时**施放重击·劫魄或重击·踏罡，获得200点【炁】。」

**读法（本批落地的三条判断，逐条对应数据注释）**

1. **「持续15秒」判给【行途】本身**：r1 开窗 `xtUntil = t + 15`，窗内每发重击 −1 层，15 秒内没打完的层数一起作废。理由：该句主语是【行途】（「行途上限为3层…持续15秒」），且与同桶「进入荧惑状态，持续15秒」同刻开窗；`resource-master-group4` §2.1 R6 也把它记成「3 层 / 15 秒」。
2. **「获得200点 + 减少1层」是一条规则**（不是两条）：门槛 `res.行途 > 0` 只读一次 ⇒ 只剩 1 层时「+200 炁」与「扣到 0」两件事都发生。拆成两条会被前一条扣光层数、后一条读不到 ⇒ 少算 200 点。
3. **「持有」= 层数 > 0**，不再叠加窗口判断：窗口到期由独立规则清零，`pre` 档先于本击 `beforeHit` ⇒ 到期那一击看到的已经是 0 层（没有「窗口过期但层数还在」的缝）。

---

## 3. 资源 / 规则 / 读者

### 3.1 资源（`data/机制-状态.js` → `DATA_STATES.景燃.res`）

| 键 | 声明 | 上限 | 初值 | 轴行字段 | 依据 |
|---|---|---|---:|---:|---|---|
| `行途` | `{ label:"行途", max:3, init:3 }` | 3 层 | **3（满值）** | `xt` | skill[3]「行途上限为3层」「获得3层行途」 |
| `xtUntil` | `{ label:"行途截止时刻", max:1e9, init:-1 }` | — | **−1**（哨兵 = 未持有过） | —（内部窗，无输入口） | skill[3]「…持续15秒」 |

- **默认满值 3**：按 Wu 口径「有明确上限且已解锁的能量/层数资源默认满值」（与【炁 300】【命火 100】【鬼护 50】同一把尺子）；轴行 `xt` 填 0 = 显式从 0 起（`DATA_AXIS_FIELDS.景燃` 的 `def` 与 `res.init` 由 schema S5 硬对账）。
- **不给 `gen:"unknown"`**：生成量原文给了（r1 +3），不是未知量，不进「生成量未知」异常面板。
- 轴行字段 `xt` 的新增走 `default-full-resources` 那张表（`["xt","行途",3,3,"层"]`），UI 文案自动生成「默认满值 3 层；填 0 = 显式从 0 起」。

### 3.2 规则（三条，数组顺序即执行序）

| # | 位置（景燃 `rules` 下标） | 触发 | 写点 | 一句话 |
|---|---|---|---|---|
| ⑤b | **5** | `on:"hit" phase:"pre" if:"res.xtUntil >= 0 && t > res.xtUntil"` | `set:{xtUntil:-1}` + `clear:["行途"]` | 15 秒到期清零（写法与 ⑤【荧惑结束清空命火】同源） |
| ⑧b | **10** | `on:"hit" phase:"after" when:{skill:"r1"}` | `gain:{行途:3}` + `set:{xtUntil:"t + 15"}` | r1 一次给满 3 层并开窗（`gain` 被 `max` 夹；与【荧惑】同刻开） |
| ⑨b | **25** | `on:"hit" phase:"beforeHit" when:{skills:["z01","z11"]} if:"res.行途 > 0"` | `gain:{炁:200}` + `take:{行途:1}` | 持有【行途】时 +200 炁 并 −1 层（排在【炁】−300 之后 = 先付门票再返还） |

- ⑨b 的 `_steps` 内部序是 `take → gain`（引擎固定序）：先扣 1 层行途、再加 200 炁；两个键互不相干，序不影响读数。
- ⑨b 排在 `炁 −300`（下标 24）**之后**：`rules` 数组顺序 = 同档执行序 ⇒ 与原文语序「消耗300点可施放」→「施放时获得200点」一致；两条都只写资源、不改伤害。
- 三条规则都带 `why`（逐字引文 + 归属说明），符合「每条 rule 必须能指出原文出处」。

### 3.3 读者（谁读【行途】/【炁】）

| 资源 | 读者 | 落区 | 结论 |
|---|---|---|---|
| `行途` | ⑨b 的门槛 `res.行途 > 0`（+200 炁 与 −1 层） | **资源账** | **无乘区读者** |
| `行途` | ⑤b 的 `clear` | 资源账 | 同上 |
| `炁` | 0 处（本批前后都只有 `gain`/`take`） | — | **无乘区读者** |
| `xtUntil` | ⑤b 的门槛 | 资源账 | 无乘区读者 |

> 因此本批**结构性不改伤害**：`行途`/`炁` 全链路只改资源账本与 UI 资源流水，不写 `add / buff / vuln / mult`。这也是 §5「0 数字变动」的根因，不是「碰巧没漂」。

---

## 4. 模型包 / 准入 / 运行时

| 指标 | 起点 `bbca9f36` | 本 lane | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0 |
| 资源条目（`migration.pilots` 合计） | 282 | **284** | **+2**（`行途`、`xtUntil`） |
| 景燃包内资源 | 11 | **13** | +2 |
| 景燃旧规则下标留痕 | `命火:[4,7,8]` / `炁:[8,20,21,22]` | `命火:[4,8,9]` / `炁:[9,22,23,24,25]` / `行途:[5,10,25]` / `xtUntil:[5,10]` | ⑤b 插在下标 5 ⇒ 其后整体 +1（命火 7/8→8/9、炁 8/20/21/22→9/22/23/24）；⑨b = 25、⑧b = 10。落盘按字符串序（文件里 `行途:[10,25,5]`） |
| 准入 | 282/282/0，sha256 `381a73cf…bd895` | **284/284/0**，sha256 `03d4fb35…d7b714` | +2 supported |
| 内联包生成件 | 635,644 B | **640,762 B** | +5,118 B（`--write` 重生成，非手改） |
| 冻结件 | 226,572 B | **228,217 B** | `--admission --write` 重冻结 |

**生成物纪律**：`ui-v2/build/resourceModelPackagesData.js` 与 `_scripts/resource-model-admission.json` 都是**从改后 `data/` 重算**的结果，没有手工调数字；漂移由 `resourceModelPackages.js --check`（C744）与 `--admission --check` 双双守。

**运行时接管**（`ui-v2/build/resourceModelRuntimeSource.js` 的 loader）：条目按 `legacyRule` 映射到同一条引擎规则，「何时触发」仍由引擎判（`when`/`if`/`chainMin`/`icd`/`phase`），loader 只替换「写多少」。本批新增的三条规则在模型里落成：`行途` source(rule 10, +3) / consumer(rule 25, upTo 1) / consumer(rule 5, clear)；`xtUntil` stateWrite(rule 10 open / rule 5 close)；`炁` source(rule 25, +200, gate `res.行途 > 0`) —— 与生产 `rules[]` 逐字对拍通过（`resource-model-schema` C16/C17/C25 全绿）。

---

## 5. 数字归因（为什么 0 漂移，以及资源账怎么变）

### 5.1 伤害：主库 vs lane 同轴逐位相同（A/B）

同一份 HEAD 代码（`bbca9f36`），只换 `data/`：主库（未改） vs lane（行途已接），**四条官方 rotation 轴**逐位比较 —— **0 差异**。

| 轴 | cum（主库 = lane） | 命中行 |
|---|---:|---:|
| `rotation/景燃@c0` | 839,043.3471067277 | 18 |
| `rotation/景燃@c1` | 903,472.5063125815 | 18 |
| `rotation/景燃@c3` | 1,359,703.0631951946 | 18 |
| `rotation/景燃@c6` | 1,907,150.1016577268 | 25 |

`Compare-Object` 两文件：**无输出**（含 `effTotal`/命中行数一并相同）。景燃的 6 张 comp 卡与 5 张 case 卡、panel/unit 卡由 `baseline-run` 的「0 漂移」覆盖（那批卡直接对**入库的锁定期望**比，等价于与本批之前的实现 A/B）。全库口径见 `baseline-run` **1251/1251、verified 漂移 0、pending 漂移 0**。

### 5.2 资源账：`景燃@c3` 逐行（前缀跑，读 `result.mech['景燃']`）

| t | 技能 | 行途 | xtUntil | 炁 | 说明 |
|---:|---|---:|---:|---:|---|
| 0.5 | z01 | 2 | −1 | 200 | 默认满值 3 层 ⇒ 持有；炁 300−300=0 → +200 |
| 1 | z02 | 2 | −1 | 200 | — |
| 1.6 | e01 | 2 | −1 | 200 | — |
| 2.2 | e11 | 2 | −1 | 300 | +100（夹上限 300） |
| 2.8 | e21 | 2 | −1 | 300 | — |
| 3.4 | e31 | 2 | −1 | 300 | — |
| 4 | z11 | 1 | −1 | 200 | −1 层 + 炁 300−300+200 |
| 4.6 | z12 | 1 | −1 | 200 | — |
| 5.2 | a11（布兰特） | 1 | −1 | 200 | 非景燃事件，不动她的账 |
| 6 | r1 | **3** | **21** | 300 | +3 层（夹 3）、开窗 15 秒、炁 +200 |
| 7 | z01 | 2 | 21 | 200 | −1 层 + 200 |
| 8 | z11 | 1 | 21 | 200 | −1 层 + 200 |
| 9 | z02 | 1 | 21 | 200 | — |
| 10 | z21 | 1 | 21 | 200 | — |
| 12 | 变1 | 1 | 21 | 300 | +100 |
| 13 | 延1 | 1 | 21 | 300 | — |
| 22 | z01 | **0** | **−1** | **0** | 22 > 21 ⇒ 到期清零；0 层 ⇒ **无 +200**；炁 300−300=0 |
| 23 | 谐1 | 0 | −1 | 0 | — |

- **只有这一列变**（炁 / 行途 / 窗），伤害列（cum）与主库逐位相同。
- 到期那一发（t=22）是本批唯一的「少拿 200 点」位置 —— 正是原文「持续15秒」的判据，C758 的窗边界臂（t=16 有 / t=16.001 无）单独钉住。

### 5.3 全库闸读数（伤害面）

| 事实 | 证据 |
|---|---|
| 非目标角色逐位不变 | `baseline-run` 1251/1251（verified 144 张 0 漂移；pending 0 漂移；exempt 1 条 = `dmg-res-g4` 的既有豁免） |
| 目标角色 4 条官方轴 + 6 张 comp 卡不变 | 同上（`--chars=景燃` 30/30 张卡 0 漂移，其中 rotation 4 条 + comp 6 条 + unit 5 条 + case 5 条 + panel 1 条；★ 该子集跑退出码为 1，原因是闸2 的 19 类自证在**子集**里选不到靶（`rotationEffTotal`/`caseParts`/`compParts`/`compSoloParts` 报「选靶失败」），与漂移无关；全量跑闸2 19/19 全抓到） |
| 统一运行时接管后逐轴一致 | `resource-model-runtime-verify` 422 轴 / 差异 0；`--default-vs-explicit-off` 422 / 差异 0 |

---

## 6. 重锁与改口（oldValues / reason）

### 6.1 baseline 卡：**0 张重锁**

- 依据：`baseline-run` **1251/1251**、verified 漂移 **0**、pending 漂移 **0**。本批无伤害读者 ⇒ 没有任何卡需要 `oldValues/reason` 重锁。
- 因此 `_scripts/baseline/manifest.json` 的 `relock` 台账**未新增条目**（无重锁可留痕）。

### 6.2 测试侧三处「改口」（不是放宽期望，是隔离/下标/计数）

| # | 文件:位置 | oldValue | newValue | reason |
|---|---|---|---|---|
| 1 | `_scripts/test-engine.mjs` **C754** 两臂 + 反向两臂 | `sim([mk('z01')])` / `sim([mk('z01',{qi:0})])`（隐式吃默认 `行途`=3 ⇒ 得到 200/200） | `mk('z01',{xt:0})` / `mk('z01',{qi:0,xt:0})`（反向臂同步） | C754 守的是「炁 −300 的 `take`」这一支；本批给 z01/z11 加了「持有行途 +200 炁」支路后，原两臂会把两支混在一起（满→200 而不是 0）。**期望值一位没改**（full→0、zero→0），只把 `xt` 显式清零把新支路摘掉；新支路由 **C758** 单独成对守。 |
| 2 | `ui-v2/tests/resourceModelRuntime.test.js` **③d** 景燃命火账本 | `ledger.map(rule) = [8,7,7,7]`；变异目标 `legacyRule === 7`；过滤 `entry.rule === 7` | `[9,8,8,8]`；`legacyRule === 8`；`entry.rule === 8` | ⑤b 插在 rules 下标 5 ⇒ 命火的「扣 25」（原 7）与「生成 100」（原 8）各后移 1。**判据与期望账本值（gained 0 / removed 25,25,25 / after 75,50,25；变异后 60,40 与 40,0）一位不动**，只改下标。 |
| 3 | `_scripts/test-engine.mjs` C743/C744 + `resource-model-runtime-verify.mjs` `ADMISSION_POLICY` + `resource-model-runtime-selftest.mjs` 默认参数 + `ui-v2/tests/resourceModelRuntime.test.js` 四处计数 | 282 | **284**（`total/supported`；pilots；`fp.counts.*`；`adm.total/supported`） | 本批新增 **2** 条资源（`行途` + `xtUntil`），不是 1 条（G4 批的 9 条也是按 res 键计）。计数属「有来源的定数」：来源 = `resourceModelPackages()` 实测 `flatPilots.length`。 |

> 这三处都在报告里点名了 old/new 与理由；没有任何容差被放宽、没有删技能/删门换绿。

---

## 7. 新增断言 C758（四件套）

`add("C758", "景燃行途3层15秒(r1+3·重击−1并+200炁·到期清空·W-01·反向)", ...)`，读数原文：

```
①声明 行途/窗 [[3,3],[1000000000,-1]]、轴行 ["xt",3,3]／map xt
②满值 {"xt":3,"until":-1} / 显式0 {"xt":0,"until":-1}
③r1@1 ⇒ 行途 3、窗 16、炁 200；r1 两连 ⇒ 行途 3（上限夹）、窗 17
④重击 −1：1 发 ⇒ 行途 2/炁 200；4 发 ⇒ 行途 0/炁 0（第 4 发起无 +200）
⑤窗边界：t=16 行途 1/炁 200；t=16.001 行途 0/炁 0
⑥W-01 伤害逐位同 true
⑦反向：摘 r1 gain ⇒ 行途 0（应 0，还原 3）、摘到期 clear ⇒ [1,200]（应 [1,200]，还原 [0,0]）、摘 +200 gain ⇒ 炁 0（应 0，还原 200）
⑧逐字节还原 ✓
```

- **生产件**：全部 `runSimulation` 真跑 + `Mech.initTeam`/`Mech.seedAxis` 生产初值通道；不另写迷你比较器。
- **成对臂**：默认满值 3 ↔ 显式 `xt:0`；持有 ↔ 0 层；窗内 t=16 ↔ 窗外 t=16.001。
- **改坏必红**：三处（r1 的 `gain`、到期 `clear`、+200 的 `gain`）各摘一次，读数全变；还原后逐字节等于起点（`JSON.stringify(DATA_STATES['景燃'])`）。
- **夹具口径**：`行途` 已进 `FULL_KEYS.景燃`（机制断言一律从 0 起），产品默认值用 `runFull()` 看真值。

---

## 8. 指定检查（逐条实测末行）

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（753 项）**；C743（53 包/284 资源内联、runtime 专项 21/21）、C744、C745、C754（满→0 / 0→0）、**C758** 全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**｜权威(verified) 漂移 0 条｜未核(pending) 漂移 0 条｜不适用(exempt) 1 条；闸0 ✓、闸1b ✓（三处逐字相等）、闸1c ✓（verified 144 = 登记 4 + 冻结 140）、闸2 **19/19** 改坏被抓到；用时 8,044 ms |
| `node _scripts/schema-check.mjs` | 0 | S0/S0b/S1/S2/S3/S4/S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 条｜与 legacy 逐位一致 422｜差异 0｜准入 supported 284/284** |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS … resources=284 supported=284 blocked=0 sha256=03d4fb352d9c102d0dbf86a0a19d67787916370ab429a068d219037830d7b714` |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **轴 422｜默认臂=显式关闭臂逐位一致 422｜差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **tests 452 / pass 452 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | `ok: true`；errors **0** / warnings **0** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |

> 未跑（按派单）：九闸 `verify-all --final`、`npm run build`、8787 两地址核验、指纹 `migrate-fingerprint`。理由：派单明确「不要跑九闸/build/8787」，本 lane 也不产出 `dist/`；指纹与九闸由集成会话在合入后统一跑。

---

## 9. 待裁 / 交集成

| # | 项 | 现状 | 需要谁 |
|---|---|---|---|
| 1 | **「持续15秒」的落点** | 判给【行途】本身（r1 开窗 15 秒，到期清零）；另一种读法是「+200 炁 这句持续 15 秒」（无意义）或「层数逐层各自 15 秒」 | Wu/经理确认；若改成「逐层计时」，需要逐栈时间戳原语（当前 `stack` 只支持整池窗） |
| 2 | **默认满值 3 带来的「开局即持有」** | 按 Wu 口径默认满值 ⇒ 未放 r1 时也持有 3 层、重击仍 +200 炁（只影响炁账，0 伤害）；轴行 `xt` 可填 0 压掉 | 若要求「必须 r1 才有行途」，把 ⑨b 的门槛加 `t <= res.xtUntil`、并把默认初值改 0（两条都要 Wu 拍） |
| 3 | **资源流水 / 资源列入口** | 轴行 `xt`（默认满值，填 0 = 从 0 起）+ 行检查器资源流水已可用；`DATA_AXIS_RES_COL.景燃` 仍是旧的「命火（C2 门槛）」文案（`resource-master-group4` §4.2 #2/#4 已登记为过时） | 与本批无关，建议单开小批统一改口（涉及 UI 文案与 `kind:"gate"` 口径） |
| 4 | **荧惑本体那条「重击造成伤害时召唤魑魅魍魉（每次重击仅 1 次）」** | 仍未建模（C6【万鬼同行】已接线；本体那条要「按技能去重」记账，`resource-master-group4` §2.1 与 `dmg-res-g4-integration` §12 均登记） | 需「按技能去重」原语，另批 |
| 5 | **WORKLOG / 112 登记** | 本 lane **未改** `_memory/WORKLOG.md`（沿用 G4 lane 口径：lane 不碰热文件，交集成会话登记认领与摘要） | 集成会话 |
| 6 | **九闸 / build / 8787 / 推送** | 全部未跑、未推（派单边界） | 集成会话在本 lane 合入后统一跑 |

---

## 10. 工作树与提交边界

- 提交：本 lane 一个提交，**显式路径** 8 文件（`data/机制-状态.js`、`_scripts/test-engine.mjs`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`、`_work/dmg-jingran-xingtu.md`）。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；`ui-v2/node_modules` 从主库复制（构建/测试依赖，`.gitignore` 已忽略，不入库）。
- 行尾：`data/机制-状态.js` 保持 **CRLF**（改前 12,056 CRLF / 0 bare LF → 改后 12,117 CRLF / 0 bare LF，无行尾事故）；`*.mjs` / `*.js`（ui-v2）保持原 LF。
- **未推送**：远程 `origin` 只是主库路径（克隆来源），没有 `push` 动作。
