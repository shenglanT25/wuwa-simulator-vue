# dmg-res-g4 · 缺失资源批（景燃炁 / 灯灯黄红灯光能 / 琳奈溢彩·流光·本色 / 莫特斐怒气）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-g4`
> 分支：`parallel/dmg-res-g4`｜起点：`57c264cc37cef9b25ea72e6c2478f91f7b143436`（主库 `C:\002START\鸣潮伤害模拟器2` 当前 HEAD）
> 克隆方式：`git clone --no-hardlinks`；`.git` 独立（无 `objects/info/alternates`，对象全量 11 个 pack）
> 依据（**主库未跟踪的只读参考**，不在本克隆内）：`C:\002START\鸣潮伤害模拟器2\_work\resource-master-group4-2026-12-11.md`、`C:\002START\鸣潮伤害模拟器2\_work\all-character-resource-mechanics-audit.md`、`C:\002START\鸣潮伤害模拟器2\_work\resource-mechanics-unified-master-2026-12-11.md`、当前统一 schema/adapter/runtime、`机制交流/119-资源机制统一模型（草案）.md`
> 边界：只接**原文数值齐全**的部分；未知生成量 = 轴级输入默认 0 + `gen:"unknown"`，不猜；W-01 不吞技能；未跑九闸/build/8787；未推送。

---

## 0. 结论先行

| 项 | 实测结果 |
|---|---|
| 新增资源 | **9 条**：景燃【炁 300】、灯灯【黄灯光能 100】/【红灯光能 100】、琳奈【溢彩 120】/【流光 120（360）】/【本色 3】、莫特斐【怒气值 100】/【激昂变奏 5 秒窗】、灯灯内部位【红灯模式】（flag） |
| 新增规则 | **21 条**（`data/机制-状态.js`）：景燃 +3（a03/a04/a13/a14 +50、s01/s11/e11/e31/变1 +100、z01/z11 take；r1 的 gain 扩为「命火+炁」属既有规则扩写）、灯灯 +8、琳奈 +5、莫特斐 +5 |
| 轴行字段 | **5 个默认满值入口**：景燃 `qi`、灯灯 `ddH`/`ddR`、琳奈 `yc`；另琳奈 `lg`（`def:0` 手填起始值） |
| 轴级输入 | **5 个**（默认 0）：`ddHuangHit`/`ddHongHit`/`linYcHit`/`mtNuHit`/`mtNuExtra` |
| 模型包 | 角色包 **52 → 53**（灯灯首次有资源）；资源 **273 → 282**；窗 **54 → 55**；源 **158 → 170**；消耗 **98 → 105**；写点 **354 → 359**；异常 **12 → 19**；轴输入 **23 → 28** |
| 准入冻结 | **282 supported / 0 blocked**；SHA-256 `f198e81c140de7c9a5856ded4065570f3d1ca2716ebf590f57b571acc4ec3762`；`--check` PASS |
| 417 轴对拍 | flag 关=开 **417/417 逐位一致 / 差异 0**；默认臂=显式关闭臂 **417/417 / 差异 0** |
| test-engine | **全部通过（750 项）**（新增 C750–C753；C743 53 包/282 资源） |
| baseline-run | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19 类 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1）；`DATA_STATES` 57（+灯灯） |
| ui-v2 | **451 tests / 451 pass / 0 fail / 0 skipped** |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 0 failedChecks**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 数字归因 | **0 数字变动**：9 条资源都无乘区读者（只进资源账本/诊断）；1246/1246 全绿、417 轴 0 差异 |
| 推送 | **未推送**（按派单） |

---

## 1. 克隆与环境

| 项 | 值 |
|---|---|
| 克隆命令 | `git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-res-g4` |
| 分支创建 | `git checkout -b parallel/dmg-res-g4 57c264cc37cef9b25ea72e6c2478f91f7b143436` |
| `.git` 独立性 | `objects/info/alternates` **不存在**；`objects/pack` 11 个全量 pack（非硬链接/非 alternates） |
| 依赖 | 从主库复制 `ui-v2/node_modules`（未跟踪产物，约 40 MB；不进入提交） |
| 未跟踪项 | 无（clone 后 `git status` 干净） |

---

## 2. 逐角色资源（资源 / 生成 / 消耗 / 读者 / 入口）

> 代码：`k` 后为技能 code（`data/角色-技能.js`）；原文一律 `_scripts/_appfeng-cache/<id>.json`。
> 「读者」= Wu 四类（A 数值 / B 门槛替换 / C 形态窗口 / D 段位）。本批 9 条资源**均无乘区读者**（B/C 类只记账）。

### 2.1 景燃 ·【炁 300】（`1212.json` skill[2] 逆渡三途）

| 项 | 内容 |
|---|---|
| 声明 | `res.炁`：`max:300`、`init:300`（默认满值）；轴行字段 `qi`；`initFromAxis.炁 = "qi"` |
| 生成（已知，按数接） | a03/a04（摄召 3/4 段）+50；a13/a14（灭煞 3/4 段）+50；s01/s11（探幽/守明）+100；e11/e31（黄泉渡/往生送）+100；变1（挑灯问冢）+100；r1（万鬼同葬）+200（扩写既有 r1 规则 `gain:{命火:100, 炁:200}`） |
| 消耗 | z01/z11（重击·劫魄/踏罡）`take:{炁:"min(300, res.炁)"}`（`phase:"beforeHit"`；W-01：不足 300 也照打、按实际扣） |
| 读者 | **无**（B 类门槛/替换：「拥有 300 点才可施放」只作提示，不建吞技能门） |
| 入口 | 轴行「炁」字段（`qi`，默认 300，填 0 = 显式从 0 起）；资源流转台账 |
| 原文边界 | 上限 300、普攻 3/4 段 +50、闪避反击/共鸣技能/变奏 +100、r1 +200 —— 全部有原文数；未接「持有【行途】时 z01/z11 +200」（行途不在本批，见 §8） |
| 默认值口径 | 有明确上限 + 0 链解锁 ⇒ 满值 300；`on:enter`/荧惑清空等其他规则不动 |

### 2.2 灯灯 ·【黄灯光能 100】/【红灯光能 100】（`1504.json` skill[2] 信号闪耀）

| 项 | 黄灯光能 | 红灯光能 |
|---|---|---|
| 声明 | `max:100`、`init:100`、`gen:"unknown"` + `genWhy`；轴行 `ddH` | `max:100`、`init:100`、`gen:"unknown"` + `genWhy`；轴行 `ddR` |
| 生成（量未知 ⇒ 轴级输入默认 0） | a01（黄灯·普攻）/a11（飞星）/a31（强光）/a51（强化·后撤）命中 + 变1（专项派送）施放：`axisVal('ddHuangHit')` | 红灯/红灯聚光常态攻击：a21/a22/a23（红灯·普攻）、z01（红灯·重击）、a13（红灯·下落）、s1（红灯·闪避反击）、a14/a15/a16/z11（红灯聚光）：`axisVal('ddHongHit')` |
| 消耗 | 延1（护航，延奏）`take:{黄灯光能:"all"}`，仅 `!res.ddRed`（黄灯模式） | 延1 `take:{红灯光能:"all"}`，仅 `res.ddRed`（红灯模式） |
| 读者 | 无（满值 → 强化·前扑/后撤的**替换门**按 W-01 不建，由玩家选 a41/a51 表达） | 同左（强化·后撤） |
| 入口 | 轴行「黄灯光能」`ddH`（默认 100） | 轴行「红灯光能」`ddR`（默认 100） |
| 辅助状态 | `ddRed`（flag，初始 true = 红灯）：`on:"enter"`/`on:"fieldEnter"` → true（登场前扑）；e01/a41 → true；e11/a51 → false；唯一读者 = 延1 的「当前模式」分支 | — |
| 原文边界 | 「消耗当前模式的全部【光能】」按模式只清**当前**池（内部位 `ddRed`）；强光穿射段数（≥25、每 25 +1、≤4）、聚光退出计数（4/6）未接，见 §8 | — |

### 2.3 琳奈 ·【溢彩 120】/【流光 120（C6 360）】/【本色 3】（`1509.json` skill[2] 色光混合律）

| 项 | 溢彩 | 流光 | 本色 |
|---|---|---|---|
| 声明 | `max:120`、`init:120`、`gen:"unknown"`；轴行 `yc` | `max:"chain >= 6 ? 360 : 120"`、`init:0`（原文「退出绮彩巡游时清除所有【流光】」⇒ 起手 0）；轴行 `lg`（`def:0` 手填起始值） | `max:3`、`init:0`（同上清零句） |
| 生成 | 变1（来点儿颜色瞧瞧）+100（原文给数）；a01~a03（普攻）/e01（琳奈式创想）/空01（空中攻击）/s01（闪避反击）命中 +`linYcHit`（单次量原文未给，默认 0） | **未接**（每秒 ±20% 与「退出巡游清空」缺绮彩巡游状态位；见 §8） | a51/a52/a53（幻光折跃三段）各 +1（战斗状态） |
| 消耗 | a11/a12/a13（灵感碰撞 1/2/3 级）`clear:["溢彩"]` | a51/a52/a53 `take:{流光:"min(res.流光, (chain>=6?360:120)/3)"}`（原文「消耗1/3最大【流光】」） | a31（虹彩飞溅）/a41（视觉冲击）`take:{本色:"min(res.本色, 3)"}` |
| 读者 | 无（灵感碰撞 1/2/3 级由玩家按流光档位选，不建门） | 无（预调色 C3 仍读轴行 `yd` 手填；「流光 ≥120」的门未接） | 无 |
| 入口 | 轴行「溢彩」`yc`（默认 120） | 轴行「流光」`lg`（默认 0；填值 = 起手已积攒量） | 无轴行字段（起手 0；靠轴内生成） |

### 2.4 莫特斐 ·【怒气值 100】+【激昂变奏 5 秒窗】（`1204.json` skill[2] 怒火赋格）

| 项 | 内容 |
|---|---|
| 声明 | `res.怒气`：`max:100`、`init:100`、`gen:"unknown"` + `genWhy`；轴行 `nu`；`res.mtRageUntil`（window，`max:9999`、`init:-1`） |
| 生成 | 常态攻击 a1~a6（普攻四段/瞄准/完全蓄力）/空1/空2/s1 命中 +`mtNuHit`；变1（不协和音）命中 +`mtNuHit`；e01（激昂变奏）命中 +`mtNuHit` 且 `set:{mtRageUntil:"t + 5"}`；e01 后 5 秒内（`t <= res.mtRageUntil`）常态攻击再 +`mtNuExtra`（默认 0） |
| 消耗 | e11（怒火赋格）`take:{怒气:"all"}`（W-01：不满 100 也照打） |
| 读者 | 无（「到达 100 时共鸣技能替换为怒火赋格」= 可施放/替换条件，不建门） |
| 入口 | 轴行「怒气值」`nu`（默认 100）；窗口由 e01 自动开 |

---

## 3. 未知量（全部走轴级输入、默认 0，不猜）

| 轴级输入 | 归属 | 语义 | 默认 | 接通点 |
|---|---|---|---:|---|
| `ddHuangHit` | 灯灯 | 【黄灯光能】每次获得量（5 条来源原文未给） | 0 | 黄灯光能 5 条 gain |
| `ddHongHit` | 灯灯 | 【红灯光能】每次获得量（红灯/红灯聚光常态攻击原文未给） | 0 | 红灯光能 10 个 code 的 gain |
| `linYcHit` | 琳奈 | 【溢彩】每次回复量（普攻/琳奈式创想/空中攻击/闪避反击期间回复原文未给） | 0 | 溢彩 6 个 code 的 gain |
| `mtNuHit` | 莫特斐 | 【怒气值】每次回复量（常态攻击/变奏/共鸣技能命中原文未给） | 0 | 怒气 3 组 gain |
| `mtNuExtra` | 莫特斐 | 激昂变奏后 5 秒内常态攻击**额外**回复量（原文未给） | 0 | 怒气窗内 gain |

> 全部在 `DATA_AXIS_FIELDS._axis.fields` 声明（`schema-check` 双向对账：声明 ↔ 数据里的 `axisVal` 读取点）。
> 未接入的未知：琳奈【流光】每秒 ±20%（并非「单次量未知」，而是**缺巡游状态位/时序原语**；见 §8）。

---

## 4. 模型包 / 准入 / 运行时

| 指标 | 起点 `57c264cc`（本 clone 基线，检出该提交现算） | 本 lane | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 52 | **53** | +1（灯灯首次出包） |
| 资源条目 | 273 | **282** | +9 |
| 窗（character） | 54 | **55** | +1（`mtRageUntil`） |
| SourceDef | 158 | **170** | +12 |
| ConsumerDef | 98 | **105** | +7 |
| StateWriteDef | 354 | **359** | +5 |
| AnomalyDef（生成未知） | 12 | **19** | +7 |
| AxisInputDef | 23 | **28** | +5 |
| `windows.partial` / `blocksB1c` / adapter errors / violations | 0 | **0 / 0 / 0 / 0** | 0 |
| 准入 | 273/273/0 | **282/282/0** | +9 supported |

- 生成件 `ui-v2/build/resourceModelPackagesData.js`：**608,185 → 634,601 B**（canonical JSON，`--write` 幂等，`changed=false`）。
- 准入冻结件 `_scripts/resource-model-admission.json`：`--admission --write` 重冻结；**SHA-256 `f198e81c140de7c9a5856ded4065570f3d1ca2716ebf590f57b571acc4ec3762`**，`--check` PASS。
- 运行时 loader **无需改代码**：本批只用既有能力（`unknown`+`axisVal`、`take all/min(expr)`、`window`、`flag`、`max` 表达式、`clear`）；`resourceModelRuntimeSource.js` 0 行改动。
- 逐资源准入：9 条全部 `supported`；溢彩/怒气/黄/红 `unknown` 维 `supported`，`mtRageUntil` `window` 维 `supported`（见准入矩阵）。
- adapter/reconcile：`errors=0`、`violations=0`、`blocksB1c=0`、9 项 reconcile `mismatches=0`。

---

## 5. 数字归因（为什么 0 漂移）

| 事实 | 证据 |
|---|---|
| 9 条资源都**没有乘区读者**：不写 `add/buff/vuln/mult`，只 `gain/take/clear/set` 资源 | `data/机制-状态.js` 新增规则的 `why` 与 `res.*.note`；adapter 逐资源 `readers=[]` |
| 因此伤害路径一位不动 | `baseline-run` **1246/1246**，权威/未核漂移 **0/0**；417 轴 flag 关=开 **0 差异**；默认臂=显式关闭臂 **0 差异** |
| 景燃 r1 规则扩写（`gain` 加 `炁:200`）不改 r1 的伤害/窗口/命火（同一 `_steps` 里只多写一个资源键） | C750 `r1` = 200；baseline 景燃 4 链卡 0 漂移 |
| 灯灯新增 `DATA_STATES` 块后 `legacyOn` 切到声明侧，但灯灯在引擎里 **0 处内联分支**、新规则无伤害写口 | 引擎源码 `灯灯` 命中 **0** 行；baseline 灯灯 4 链卡 0 漂移 |
| 莫特斐 e01 开窗只写 `mtRageUntil`，不参与既有 `mtWin/mtIcd` 协同链 | C753 窗值 6；baseline 莫特斐 4 链卡 0 漂移 |
| 现有测试夹具（FULL_KEYS）把新默认满值资源归零，机制断言口径不变 | `_scripts/test-engine.mjs` FULL_KEYS +C750–C753 全部从 0 起做生成/消耗 |

> 净效果：本批只把「资源账」接起来（生成/消耗/窗/未知量），**不改任何伤害数字**；玩家默认值从「没有池子」变成「满值起手、按原文流转」。

---

## 6. 测试读数

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（750 项）**；C743 53 包/282 资源；C745 417 轴/差异 0/282 准入；C750–C753 全 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓（60 角色卡/421 轴卡/417 输出轴）、闸1b ✓、闸2 19 类 |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`DATA_STATES` 57 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 417 / 逐位一致 417 / 差异 0 / 准入 supported 282/282** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **417 / 417 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **282/282/0**；SHA-256 `f198e81c…ec3762` |
| 7 | `cd ui-v2 && npm test` | 0 | **451 tests / 451 pass / 0 fail / 0 skipped** |
| 8 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| 9 | `node _scripts/agent-text-lint.mjs --root .`（另跑 `--strict-path-refs`，见 §9） | 0 | errors 0 / warnings 0 / failedChecks 0 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 11 | `node _scripts/check-paths.mjs` | 0 | filesScanned 350 / violations 0 |

> `git diff --check` 说明：`data/机制-状态.js` 是 **索引内 CRLF**（`i/crlf w/crlf`），在 `core.autocrlf=false` 且无 `core.whitespace=cr-at-eol` 时，`git diff --check` 会把**每一行新增的 CR**报成 trailing whitespace（既有事实：P0 提交 `e46ae351` 同样如此）。本批**未改行尾**（113 §8：CRLF 不得转 LF）；用 `git -c core.whitespace=cr-at-eol diff --check` 复核 **exit 0 无输出**。

### 6.1 C750–C753 关键判据（节选 test-engine 末行）

| 断言 | 关键读数 |
|---|---|
| **C750 景燃·炁** | 声明 `[300,300]`、轴行 `["qi",300,300]`；生成 a03/a04/a13/a14 = 50×4、s01/s11/e11/e31/变1 = 100×5、r1 = 200；三连 s01 夹到 300；z01 满→0、0→0，**W-01 伤害逐位同**；反向：摘 a03 gain ⇒ 0（还原 50）、摘 z01 take ⇒ 300（还原 0）；逐字节还原 ✓ |
| **C751 灯灯·光能** | 黄/红 `[100,100]`、`gen=["unknown","unknown"]`；未知量默认 0、填 7/9 ⇒ 7/9；模式分支：黄灯 e11→延1 ⇒ 黄 0/红 100（red=false）、红灯 e01→延1 ⇒ 黄 100/红 0（red=true）；反向：摘黄 take ⇒ 100（还原 0）、摘 e11 模式写 ⇒ [100,0]（还原 [0,100]）、摘黄 gain ⇒ 0（还原 7）；逐字节还原 ✓ |
| **C752 琳奈·三资源** | 溢彩/流光/本色 `[[120,120],["chain >= 6 ? 360 : 120",0],[3,0]]`；溢彩 变1 +100、双变1 夹 120、灵感碰撞清 0、未知量 0/填 5 ⇒ 5；流光 40−40=0、120−40=80、0 起 0、6 链 360−120=240；本色 +1/三段 3/视觉冲击 −3；反向：摘溢彩 clear ⇒ 120、摘流光 take ⇒ 40、摘本色 gain ⇒ 0，全部逐字节还原 ✓ |
| **C753 莫特斐·怒气** | `[100,100]`、窗 `[9999,-1]`；未知量默认 0、填 10 ⇒ 10；e01@1 ⇒ 窗 6；窗内 t=3 = 27（10+10+7）/ 窗外 t=7 = 20（10+10）；e11 清空；反向：摘 e01 窗 ⇒ [20,-1]（还原 [27,6]）、摘 e11 take ⇒ 100（还原 0）；逐字节还原 ✓ |

---

## 7. UI 入口与交互

| 入口 | 位置 | 输入 → 输出 |
|---|---|---|
| 轴行「资源起始值」 | 轴表资源列（通用 `DATA_AXIS_FIELDS` 渲染） | 景燃「炁」(300)、灯灯「黄灯光能」/「红灯光能」(100)、琳奈「溢彩」(120)、「流光」(0)、莫特斐「怒气值」(100)；填 0 = 显式从 0 起，留空 = 声明初值 |
| 轴级输入条 | 轴表上方（`_axis`） | 5 个输入：灯灯黄/红每次获得、琳奈溢彩每次回复、莫特斐怒气每次回复/额外回复；默认 0，填了立即重算 |
| 资源流转台账 | 「资源流转」面板 | 9 条资源 + `mtRageUntil` 窗逐行显示前后值/差值；−99 表示窗关闭 |
| 资源异常 | 行检查器 / 轴行徽章 | 灯灯黄/红、琳奈溢彩、莫特斐怒气显示「生成未知」+ `genWhy`（异常只作元数据，不改伤害） |

> 未新增 UI 组件；全部由既有数据驱动渲染器承接（`DATA_AXIS_FIELDS` / `DATA_AXIS_RES_COL` / 资源流转）。

---

## 8. 剩余待裁 / 本批未接（如实记录）

| # | 项 | 现状 | 建议 |
|---|---|---|---|
| 1 | 景燃「持有【行途】时 z01/z11 +200」 | **未接**（【行途】3 层/15 秒窗不在本批范围；炁的 r1 +200 已接） | 单开「行途」小批（池 + r1 +3 + z01/z11 −1 + 与炁 +200 联动） |
| 2 | 灯灯 强光穿射段数 | **未接**（延1 已按模式清空光能；「≥25 可施放、每 25 +1 段、≤4」需要「读延奏实际消耗量 → 派生段数」） | 复用 `append.times` / `countFrom` 形态；先裁是否建段数派生 |
| 3 | 灯灯 聚光退出计数（红灯 4 / 黄灯 6）、满光能替换门 | **未接**（按 W-01 替换由玩家选 a41/a51；退出计数属合法性/循环） | 登记；若要做，需聚光状态位 |
| 4 | 灯灯「红灯聚光期间回复的【光能】增加」 | **未接**（原文未给增量数值） | 需原文/实测补数后接；否则保持未知 |
| 5 | 琳奈 流光 每秒 ±20% / 退出巡游清空 / C6 巡游中变奏 +120 | **未接**（缺绮彩巡游状态位：进入=灵感碰撞、退出=琳奈式创想/延奏/切人，且 e01 短按/长按同 code 分不开） | 补「巡游」形态位 + 时间驱动原语；本批先给起手 `lg` 手填 |
| 6 | 琳奈 蓄力转换（15 点溢彩 → 12.5% 流光 / 0.2 秒） | **未接**（时序原语 + 蓄力行为不可由轴行表达） | 与 #5 同批 |
| 7 | 琳奈 灵感碰撞 1/2/3 级按流光 % 读取 | **未接**（由玩家选 a11/a12/a13 表达） | 若接档位读值，需流光 % → 技能选择的派生规则 |
| 8 | 莫特斐 加强音层数（1.5%/层、≤50、窗结束重置） | **未接**（A 类读者，本批范围只到怒气） | 单独立项（会改数字，需 baseline 归因与重锁） |
| 9 | 溢彩「变1 +100」的「光学取样阶段」前提 | 按默认阶段**无门**接入（她是初始阶段；灵感碰撞才进巡游） | 若后续建巡游状态位，需补门 |
| 10 | 灯灯 `ddRed` 作为一等形态位 | 本批按**内部 flag**（初始红灯、四个技能切换），只服务延奏「当前模式」分支 | 若接聚光/替换门，升级为形态资源 |
| 11 | `migrate-fingerprint` 注释仍把灯灯列在「无 DATA_STATES 的 6 人」 | 灯灯已有声明，但本批**不改指纹口径**（两档对拍仍等价，行数不变） | 集成时若要改注释/名单，需另跑指纹与归档对拍 |

---

## 9. 工作树与提交边界

- 改动文件（7 个）：
  - `C:\002START\ww-parallel\lane-dmg-res-g4\data\机制-状态.js`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\_scripts\resource-model-runtime-verify.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\_scripts\resource-model-runtime-selftest.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\_scripts\resource-model-admission.json`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\_scripts\test-engine.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\ui-v2\build\resourceModelPackagesData.js`
  - `C:\002START\ww-parallel\lane-dmg-res-g4\ui-v2\tests\resourceModelRuntime.test.js`
  - 另新增本报告 `C:\002START\ww-parallel\lane-dmg-res-g4\_work\dmg-res-g4.md`
- 不提交：`ui-v2/node_modules`（本地复制，未跟踪）、`ui-v2/dist`、`.jxai/tmp`、构建产物；**未跑 build / 8787 / 九闸**；**未推送**。
- `_memory/WORKLOG.md` **未改**：ACTIVE-SIZE 上限 30,720 B，当前 30,710 B（仅 10 B 余量），按「唯一集成会话合入」由集成会话统一登记/压缩，避免本 lane 改写他人历史行。
- 提交只加显式路径（不用 `git add -A`）；提交后回核文件清单与哈希。

---

## 10. 复现命令（本 lane 实测）

```powershell
$g = "C:\002START\_tools\Git\cmd\git.exe"
& $g -C C:\002START\ww-parallel\lane-dmg-res-g4 branch --show-current          # parallel/dmg-res-g4
& $g -C C:\002START\ww-parallel\lane-dmg-res-g4 rev-parse HEAD                 # 起点 57c264cc…

cd C:\002START\ww-parallel\lane-dmg-res-g4
node _scripts\resource-model-adapter.mjs --dry-run --json                       # errors/violations/blocksB1c = 0
node ui-v2\build\resourceModelPackages.js --write                               # 53 包 / 282 资源
node _scripts\resource-model-runtime-verify.mjs --admission --write             # 重冻结 282/282/0
node _scripts\resource-model-runtime-verify.mjs --admission --check             # PASS
node _scripts\test-engine.mjs                                                   # 750 项
node _scripts\baseline-run.mjs                                                  # 1246/1246
node _scripts\schema-check.mjs                                                  # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                                 # 417 / 0 差异
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off       # 417 / 0 差异
node _scripts\resource-model-runtime-selftest.mjs                               # 7/7 类 / 264 轴
cd ui-v2; npm test                                                              # 451/451
cd ..
node _scripts\agent-text-lint.mjs --root . --strict-path-refs
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs
```

---

## 11. 交接摘要（给集成会话）

1. **合入顺序**：本 lane 单提交；cherry-pick 后先跑 `resource-model-runtime-verify --admission --check`（应 282/282/0、sha `f198e81c…ec3762`）与 `test-engine`（750 项）。
2. **准入 policy** 已改为 `{total:282, supported:282, blocked:0}`；若主库同时推进其他 lane，先确认 `ADMISSION_POLICY` 与 `resource-model-admission.json` 同源，再重算/重冻结。
3. **WORKLOG** 未改（见 §9）；请在集成收尾统一登记本 batch。
4. **不要**把 `ui-v2/node_modules`、`dist`、`.jxai/tmp` 带进提交；本 lane 未跑 build/8787/九闸。