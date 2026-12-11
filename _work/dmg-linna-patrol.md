# dmg-linna-patrol · 琳奈【绮彩巡游】状态位批（并行 lane）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-linna-patrol`
> 分支：`parallel/dmg-linna-patrol`（起点 `bbca9f36`，主库当前 HEAD）
> 依据：`_work/dmg-res-g4-integration.md`、`_work/resource-master-group4-2026-12-11.md`（主库）、原文缓存 `_scripts\_appfeng-cache\1509.json`
> 边界：不推送；不跑九闸 / build / 8787；不提交 `dist/`、`node_modules/`、`_export/` 等派单外产物。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 克隆独立性 | `git rev-parse --git-dir --git-common-dir` 均为 `.git`（**不共享**）；`.git\objects\info\alternates` **不存在**；`.git` 206.7 MB（`--no-hardlinks` 全量对象副本） |
| 分支 | `parallel/dmg-linna-patrol`，起点 = 主库 HEAD `bbca9f36`（`docs(res-g4): record integration acceptance and 8787 bytes`） |
| 本轮接入 | 【绮彩巡游】**状态位** `linPatrol` ＋【流光】每秒 ±20%（事件驱动按整秒补齐）＋ 退出巡游清空【流光】/【本色】＋ C6 巡游中变奏 +120 ＋ 蓄力转换（每 0.2 秒 15 点【溢彩】→ 上限 12.5% 的【流光】） |
| 改动规模 | `data\机制-状态.js` 琳奈块 **+7 规则 / +2 资源**（全库规则 590→597、`res` 键 260→262）；`_axis` 两个新输入；引擎 `鸣潮伤害模拟器.html` **0 行改动**（复用既有 `floor(t − last)` 补齐范式） |
| 数字归因 | **0 数字变动**：`baseline-run` **1251/1251**（权威漂移 0 / 未核漂移 0 / exempt 1）、`resource-model-runtime-verify` **422 轴 / 差异 0**；新增规则**没有一条**写乘区（只有 `take/gain/set/clear`） |
| 重锁 | **无需重锁**：无 baseline 卡数字变化 ⇒ 未改 `_scripts/baseline/**`、未新增 `oldValues`/`reason` 留痕（口径见 §5） |
| 模型包 / 准入 | 角色包 **53**（不变）、资源 **282→284**、准入 **284 supported / 0 blocked**；冻结件 sha256 `4979c2c90500e9c00019625e15b2a03d25de06b2150ec5b0d2d65ca96e4ea786`，`--check` PASS；内联生成件 643,678 B（`--check` 由 C744 守） |
| 指定检查 | `test-engine` **754/754**（C758/C759 新增全 PASS，C416 轴键清单与默认值同步更新）；`schema-check` **S0~S5 H=0 / W=72**（S3 71 / S4 1，与起点同）；`ui-v2 npm test` **452/452**；`runtime-selftest` **7/7 / 264 轴**；`lint` 0/0/29；`doc-drift` 11/0；`check-paths` 350/0 |
| 提交 | 8 文件显式路径提交（§10），**未推送** |

---

## 2. 现场与克隆

| 项 | 值 |
|---|---|
| 主库 | `C:\002START\鸣潮伤害模拟器2`，HEAD `bbca9f36`，`main` 分支，工作树仅有派单外未跟踪项（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`） |
| 克隆命令 | `git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-linna-patrol` |
| 分支 | `git checkout -b parallel/dmg-linna-patrol` |
| 独立性核对 | `.git\objects\info\` 只有 `commit-graphs\` 与 `packs` ⇒ 无 `alternates`；`git rev-parse` 三问均答本地 `.git` |
| 依赖 | `ui-v2` 依赖未随克隆带来（`node_modules` 不入库）⇒ `npm ci`（36 包）后 `npm test` 可跑；`acorn` 就位后 C743 子进程 / C745 恢复 |

---

## 3. 原文依据（逐字，`_scripts\_appfeng-cache\1509.json`）

| 议题 | 原文 |
|---|---|
| 进入巡游 | `skill[2]`（色光混合律）「琳奈施放普攻·灵感碰撞时，进入绮彩巡游状态。」；`skill[0]`「松开普攻进入绮彩巡游状态。」 |
| 退出巡游 | `skill[5]`（延奏·有空一起兜风！）「施放延奏技能时，退出绮彩巡游状态。」 |
| C6 不退 | `mingzuo[5]`「施放延奏技能·有空一起兜风！时，琳奈不会退出绮彩巡游状态。」 |
| 流光上限 | `skill[2]`「【流光】上限120点。」；`mingzuo[5]`「【流光】上限由120提升至360。」 |
| 每秒回复 | `skill[2]`「绮彩巡游状态下：·处于地面/攀爬移动状态，或地面成功闪避，或施放绮彩巡游·普攻、绮彩巡游·地面重击、绮彩巡游·空中重击、绮彩巡游·闪避反击、加色混合、地面闪避技能、变奏技能、普攻·向着多彩的明天！的一定时间内，每秒回复20%的【流光】。」 |
| 每秒失去 | `skill[2]`「·处于地面/攀爬/游泳待机状态、不在场时、或施放上述技能的一定时间后，每秒失去20%的【流光】。」 |
| 第三分支 | `skill[2]`「·不处于上述状态时，【流光】不会持续回复或失去。」 |
| 退出清空 | `skill[2]`「退出绮彩巡游时清除所有【流光】。」／「【本色】…退出绮彩巡游状态时清除所有【本色】。」 |
| C6 变奏 | `mingzuo[5]`「施放变奏技能时，若处于绮彩巡游状态，回复120点【流光】。」 |
| 蓄力转换 | `skill[0]`「蓄力期间，每0.2秒将15点【溢彩】转换为12.5%的【流光】…松开普攻或【流光】满时，琳奈将根据当前转换的【流光】百分比造成衍射伤害：1级 <50%／2级 50%~<100%／3级 =100%」 |
| 1/3 消耗（G4 已接） | `skill[2]`「至少拥有1/3【流光】上限时…消耗1/3最大【流光】」 |

**未猜的两处口径**（写进数据 `note`，并进 §9 待裁）：

1. **「20%的【流光】」的基数 = 上限**：若按「当前值 20%」成比例，起手 0 点会永远停在 0，与「每秒回复」自相矛盾；且原文其余两处（`1/3【流光】上限`、`12.5%的【流光】`）都是「占上限比例」口径，`8×12.5% = 100%` 与 `8×15 = 120 = 【溢彩】满值` 亦互证。⇒ 24 点/秒（上限 120）、72 点/秒（C6 上限 360）。
2. **a13 的蓄力拍数 = 8（可推不猜）**：3 级定义是「当前【流光】=100%」＋每拍 12.5% ＋ 溢彩满值 120/15 = 8 拍，三条互证；a11（<50%）与 a12（50%~<100%）的**具体拍数原文未给**（是区间）⇒ 走轴级输入 `linChargeTicks`（默认 0）。

---

## 4. 状态位 / 规则 / 读者

### 4.1 新增声明（`DATA_STATES.琳奈.res`）

| 键 | 类型 | 上限 / 初值 | 含义与写入点 |
|---|---|---|---|
| `linPatrol` | flag | `init:false` | 【绮彩巡游】状态位。**置位**：a11/a12/a13（灵感碰撞）；**清位**：延1（且 `chain < 6`，C6 不退） |
| `linLgLast` | 时刻戳（`max 1e9`） | `init:0` | 【流光】「每秒 ±20%」的按事件补齐簿记（与丽贝卡 `rqLast`、漂泊者-霆怒 `tnLast` 同型）。`init 0` = 开战起算（**不是 -99**，否则进巡游首拍会一次补满） |

`_axis` 新增两个轴级输入（整条轴共用，`DATA_AXIS_FIELDS._axis`）：

| 键 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `linFlowDir` | select（3 档） | **1**（回复） | 0 = 不结算（原文第三分支）／1 = 每秒回复 20% 上限（地面移动、技能后一定时间内）／2 = 每秒失去 20% 上限（待机、不在场、技能后超时） |
| `linChargeTicks` | int 0~8 | **0**（不转换） | 蓄力节拍数（0.2 秒/拍）；a13 固定 8 拍，不吃本输入 |

### 4.2 新增 7 条规则（顺序 = 数组顺序）

| # | on / phase | when / if | 动作 | 为什么 |
|---|---|---|---|---|
| 0 | hit / pre | `res.linPatrol && linFlowDir===0` | `set linLgLast=t` | 原文「不处于上述状态时…不会持续回复或失去」：只推进起点，切回 1/2 档不会把静止段一次性补上 |
| 1 | hit / pre | `res.linPatrol && linFlowDir===1 && (t−linLgLast)≥1` | `gain 流光 = 0.2×上限×floor(t−linLgLast)`、`set linLgLast=t` | 「每秒回复20%」；事件驱动按整秒补齐，不足 1 秒不更新起点 |
| 2 | hit / pre | `res.linPatrol && linFlowDir===2 && (t−linLgLast)≥1` | `take 流光 = min(res.流光, 0.2×上限×floor(...))`、`set linLgLast=t` | 「每秒失去20%」；`min` 最多扣到 0 |
| 3 | hit / pre | when a11/a12/a13 | `take 溢彩 = min(res.溢彩, (a13?8:linChargeTicks)×15)`；`gain 流光 = 0.125×上限×(removed/15)` | 蓄力转换；`removed` = 本规则**实际**扣掉的溢彩 ⇒ 不足一拍按实际转（W-01） |
| 4 | hit / pre | when a11/a12/a13 | `set linPatrol=true, linLgLast=t` | 原文「施放普攻·灵感碰撞时，进入绮彩巡游状态」 |
| 5 | hit / pre | when 变1，`chainMin:6`，`if res.linPatrol` | `gain 流光 = 120` | C6「若处于绮彩巡游状态，回复120点【流光】」（上限由 `_set` 按 `max` 夹） |
| 6 | hit / pre | when 延1，`if chain < 6` | `set linPatrol=false`；`clear 流光, 本色` | 延奏退出巡游 + 退出清空；C6 不退（`if chain < 6`） |

> 顺序要点：③④ 必须排在 G4 的「灵感碰撞清除【溢彩】」**之前**（原文的转换在蓄力过程中、清空在施放之后）；①② 排在「本拍写入」之前（先补齐流逝时间，再算本拍），与丽贝卡【手感火热】同一范式。

### 4.3 读者（乘区）核对

| 资源 | 乘区读者 | 说明 |
|---|---|---|
| `linPatrol` | **无** | 只做 `if` 门与「谁在巡游中」的判据（C6 变奏 +120、每秒结算） |
| `linLgLast` | **无** | 纯簿记 |
| `流光` | **无**（本批） | 只被 `take`（幻光折跃 1/3、每秒流失）、`gain`（±20%、蓄力转换、C6 变奏）、`clear`（退出巡游）读写 |
| `本色` | **无** | 同上（G4 起）＋本批新增「退出巡游清空」 |
| `溢彩` | **无** | 本批新增「蓄力转换」一个 `take`（原为 `clear`） |

全库实测：`DATA_STATES.琳奈.rules` 里写乘区的只有 `rules[1]`（`add elem = 0.55×res.yudiao`）与 `rules[4]`（`add vuln = 0.30×res.xzcai`）—— 都是既有 C3/C6 条目，本批 7 条**一条也没碰**。

---

## 5. 数字归因（0 变动）与重锁

### 5.1 逐层归因

| 事实 | 证据 |
|---|---|
| 新规则只写资源账本与状态位 | §4.2 七条的动作列只有 `take/gain/set/clear`；`node` 直读 `DATA_STATES.琳奈.rules` 的写口清单 = `[[1,"add",…],[4,"add",…]]`（既有两条） |
| 基准卡里根本不进巡游 | 4 张 `琳奈@c0/c1/c3/c6` rotation 卡的技能序列 = `a41, e21, a61, 变1`（**无 a11/a12/a13**）⇒ `linPatrol` 恒 false ⇒ 每秒结算与蓄力转换都不触发；`变1` 在 6 链也因 `if res.linPatrol` 而不给 +120 |
| 全库数字面 | `baseline-run` **1251/1251**（权威漂移 0、未核漂移 0、exempt 1、闸0 ✓、闸1b ✓、闸2 19/19）；`resource-model-runtime-verify` **422 轴 / 逐位一致 422 / 差异 0**；`--default-vs-explicit-off` **422 / 差异 0** |
| 相邻批次回归 | `test-engine` C704 的回归四角色（丽贝卡 114371.521456／爱弥斯 28918.095605／琳奈 91188.753600／莫宁 14459.290229）逐位不变；C756（G4 琳奈资源断言）仍全绿 |

### 5.2 重锁

**无**。0 数字变动 ⇒ 未改 `_scripts/baseline/cards/**`、未改 `manifest.json`、未新增 `oldValues`/`reason`（重锁只在「真的有卡数字变」时做，口径同 118/113）。

> 说明：`baseline-run` 的「闸1b 三方交叉」（C5 常量 / plan 卡 / manifest 账本）仍逐字相等（plan_jin 1134033×60、plan_zanfei 2496994×60），未因本批改动漂移。

---

## 6. 模型包 / 准入 / 运行时变化

| 指标 | 起点 `bbca9f36` | 本批 | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0（琳奈原已在包内） |
| 资源条目（模型 pilot） | 282 | **284** | **+2**（`linPatrol` = flag、`linLgLast` = form） |
| 琳奈包内资源 | 5 | **7** | +2；包内 `stateWrites` 7 / `sources` 7 / `consumers` 9 / `passives` 0 |
| 准入 | 282/282/0 | **284/284/0** | +2 supported |
| 内联生成件 | 635,644 B | **643,678 B** | 重生成（`node ui-v2/build/resourceModelPackages.js --write`，非手写） |
| 冻结件 sha256 | `381a73cf…bd895` | **`4979c2c90500e9c00019625e15b2a03d25de06b2150ec5b0d2d65ca96e4ea786`** | 按本批数据重冻结，`--check` PASS |

生成物纪律：`ui-v2\build\resourceModelPackagesData.js` 与 `_scripts\resource-model-admission.json` 都是**重算**结果（`--write` / `--admission --write`），没有手改数字；冻结策略常量 `ADMISSION_POLICY` 由 282 → 284（与 p0/g4 同一做法），`--check` 与 C743/C744 双双守漂移。

**运行时**：`ui-v2\build\resourceModelRuntimeSource.js`、`factorySource.js`、引擎 HTML 均**未改**——新资源的模型条目自动由构建期投影生成，`linPatrol`（flag）/`linLgLast`（form）走既有 `_set` 写口；`resourceStateSource` 的 `_rsInternal` 已把 flag 与 `Last` 尾缀归为「内部」（资源面板折叠，不占流光/溢彩的展示位）。

---

## 7. 界面入口与输入项（UI 汇报）

| 项 | 位置与行为 |
|---|---|
| 输入项 ① | **轴表顶部「🎯 轴级输入」行** → `琳奈·【流光】每秒结算方向`（下拉：不结算 / 每秒回复 20% 上限（默认） / 每秒失去 20% 上限）。改完**立即重算**并落存档 |
| 输入项 ② | 同一行的 `琳奈·蓄力转换节拍数`（数字，0~8，单位「拍（0.2 秒/拍）」，默认 0 = 不转换）；`title` 里带原文出处与「现在按…」提示 |
| 既有输入（不变） | 轴行「琳奈」列的 `预调色 yd`（0~25）、`心之彩 xz`（0~3）、`溢彩 yc`（0~120）、`流光 lg`（0~360，也当**起手量**用） |
| 输出显示处 | **行检查器 →「资源流转」**：每行的【溢彩】/【流光】/【本色】处理前/后与行内变化（`linPatrol`、`linLgLast` 属内部键，默认折叠）；`ui-v2` 的「统一资源模型运行时」状态块读 `flag compiled/runtime/effective`（本批未改开关） |
| 无新增弹窗/页面 | 状态位不新开面板：巡游是否成立由 `linPatrol` 的置/清位决定，玩家通过「流光是否随时间涨」与行检查器的资源变化观察 |

---

## 8. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（754 项）**；新增 C758（状态位/±20%/退出/C6/反向）、C759（蓄力转换）PASS；C416 轴键清单与默认值已同步（`linFlowDir=1`、`linChargeTicks=0`）；C743 **53 包/284 资源**、C744 pilot 284、C745 422 轴 0 差异 + 准入 284/284 |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 / 逐位一致 422 / 差异 0 / 准入 284/284** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **284/284/0**；sha256 `4979c2c9…4ea786` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | errors 0 / warnings 0（29 检查全过） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| `node _scripts/assertion-contract-lint.mjs` | 0 | C758 / C759 结构关键词齐全（blocks=2 complete=2） |

**未跑（按派单）**：九闸（`verify-all`，含指纹/档案对拍/重复审计/角色分支/踩点/DOM 测试）、`npm run build`、8787 双地址核验、独立受限档。

---

## 9. 待裁清单（Wu）

| # | 议题 | 现状 | 选项 |
|---|---|---|---|
| 1 | `linFlowDir` 默认 = **1（每秒回复 20%）** | 轴级下拉，默认回复（巡游的地面移动是常态玩法） | A 保持默认 1（推荐：巡游里就是在轮滑移动）／B 默认 0 = 不结算（更保守，账面只认手填） |
| 2 | 蓄力拍数与所选档位的**自洽性** | `linChargeTicks` 可与档位不匹配（如选 a13 而填 2 拍；a13 已固定 8 拍不吃输入，a11/a12 仍自由填 0~8） | A 保持自由填（记账相位差，0 数字影响）／B 加「档位 ↔ 拍数」一致性提示（a11 ≤3 拍、a12 4~7 拍），需 UI 校验 |
| 3 | **e01 长按退出巡游** | 未接：`e01`（琳奈式创想）短按/长按同 code，轴里分不开 | A 新增行级「长按」标记（新原语，影响面大）／B 轴级开关「本次 e01 为长按」／C 保持不接（现口径，登记） |
| 4 | **切换角色退出巡游** | 未接：单角色轴不建模切人；延奏（延1）已覆盖「她自己离场」这条主路径 | A 保持（推荐）／B 队伍轮转轴里把「换人 = 退出」写成事件（需 `fieldEnter`/换人事件源） |
| 5 | **C3 预调色「流光 ≥120 每秒 +1 层」门** | 未接：预调色仍由轴行 `yd` 手填（默认 25 满层） | 接门会**动数字**（默认满值与真生成冲突）⇒ 必须单独一批做数字归因 + baseline 重锁；本批不动 |
| 6 | **流光档位读取（灵感碰撞 1/2/3 级）** | 由玩家选 a11/a12/a13 表达（W-01 不建门） | 保持；若要做「按流光自动判级」= 技能替换门，与 W-01 冲突，需 Wu 明确例外 |
| 7 | 驾驶科考摩托自动进入巡游（机动 + 每秒 20%） | 未建模（不进伤害） | 保持 |
| 8 | `FIELD`/多段「失去」段（延奏后不在场） | 6 链延奏不退巡游时，原文「不在场 ⇒ 每秒失去 20%」在单角色轴里没有后续事件可结算 | 保持（无事件源，登记） |

---

## 10. 提交（显式路径，未推送）

```powershell
cd C:\002START\ww-parallel\lane-dmg-linna-patrol
git add -- data/机制-状态.js _scripts/test-engine.mjs _scripts/resource-model-runtime-verify.mjs `
  _scripts/resource-model-runtime-selftest.mjs _scripts/resource-model-admission.json `
  ui-v2/build/resourceModelPackagesData.js ui-v2/tests/resourceModelRuntime.test.js `
  _memory/WORKLOG.md _work/dmg-linna-patrol.md
git commit -m "feat(dmg-linna-patrol): 绮彩巡游状态位/流光每秒±20%/退出清空/C6变奏+120/蓄力转换" -- <同上显式路径>
```

| 文件 | 改动性质 |
|---|---|
| `data\机制-状态.js` | 琳奈块：+2 资源（`linPatrol`/`linLgLast`）、+7 规则、`_axis` +2 输入；块头/块尾 note 与 `status` 同步（**CRLF 保持**，12184 行 CR 全在） |
| `_scripts/test-engine.mjs` | +C758/C759 两条断言；C416 轴键清单与默认值、C743/C744 计数（282→284）同步 |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` 282→284（冻结策略随资源增量）＋注释 |
| `_scripts/resource-model-runtime-selftest.mjs` | 三处 282→284（断言默认值/子集期望） |
| `_scripts/resource-model-admission.json` | 重冻结（只新增 `琳奈.linLgLast` / `琳奈.linPatrol` 与琳奈包 sha 更新） |
| `ui-v2\build\resourceModelPackagesData.js` | 重生成内联包（643,678 B） |
| `ui-v2\tests\resourceModelRuntime.test.js` | 计数与说明 282→284 |
| `_memory\WORKLOG.md` | 认领行 + 摘要；为守 ACTIVE-SIZE 30,720 B 压缩两条历史摘要套话（30,605→**30,254 B**，未删行、未改提交号/读数） |
| `_work\dmg-linna-patrol.md` | 本报告 |

工作树另存（**未跟踪、不提交**）：`ui-v2\node_modules\`（`npm ci` 装回，gitignore 内）。

---

## 11. 边界与遗留

- 未推送远程；未跑九闸 / build / 8787（按派单）。
- 未改引擎 `鸣潮伤害模拟器.html` 一行；时序复用既有「`floor(t − last)` 按整秒补齐」范式（丽贝卡/漂泊者），不新造原语。
- 本批只做**琳奈**；组 4 的下一批建议（景燃行途 / 灯灯强光穿射段数 / 莫特斐加强音层）不变，见 `_work\dmg-res-g4-integration.md` §12。