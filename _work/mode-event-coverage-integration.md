# 洛瑟菈模态 + 事件覆盖集成 · 报告（C671 + C672）

- 派单：数字助理 2026-12-05 20:37（本会话为**唯一集成会话**）
- 主仓库：`C:\002START\鸣潮伤害模拟器2` ｜ 起点 HEAD **`4dbaa7e`**（cons 集成回执）
- 两路：`lane-ls`（`C:\002START\ww-parallel\lane-ls`，分支 `parallel/ls`，提交 `bb44be2` + `3231935`）｜`lane-evcov`（`C:\002START\ww-parallel\lane-evcov`，分支 `parallel/evcov`，提交 `6e250e0`）
- 两路共同基点 **同为 `4dbaa7e`**（`git merge-base` 逐个核实）
- 边界：只做 fetch + 逐层 cherry-pick（ls → evcov）；**不构建** `ui-v2/dist`；不动 `_export/`、`ui-v2.zip`；仓库无远程、未推送。**C 编号一字未改**（C671 / C672）。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **合入** | `d4c67c8`(ls C671，26 文件 +2757 −55，**0 冲突**) → `dc9d485`(ls docs) → `10e9fea`(evcov C672，15 文件 +4936 −53，**5 处冲突 + 1 处判据冲突**) → `7a1ff14`(重生成) → `881b34b`(fixture 重录) → `b0b4da5`(C672 受限档 EPERM 口径) |
| **冲突语义解** | ① `test-engine.mjs` 尾块按 **C671 → C672** 拼接；② `MEMORY.md` 两条目全留；③ **112 撞号 §7.138** ⇒ ls 保留、evcov 顺延 **§7.139**（集成回执 **§7.140**）；④ `manifest.json` / `manual-checklist.md` 取 HEAD 版后重生成；⑤ **C672 旧轴 fixture 与 C671 纯账本冲突** ⇒ 显式重录 3 段（判据不放宽，见 §4.3） |
| **逐层闸** | L1：**667** / 1207/1207 / H=0 W73 / 444 rules 踩点 0 / 指纹 4067·差 0（vs cons-final **6 行·纯账本**）｜L2：**668** / 1208/1208 / H=0 W73 / 444·0 / 指纹 **4156·差 0**（vs cons-final 6 行 + **AXIS_NEW 1 条**） |
| **全量重生成** | 60 / 296 / 181 / 288 / **382 轴**；变化面 **65 文件** = 60 卡（仅戳记）+ **3 张 ms\* 补事件账** + manifest + checklist；**379 张轴卡逐字节不变**；`relock.oldValues` **4 条**；`history` 滚动 10 条 |
| **四条 KPI** | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动** |
| **指纹归因** | vs `cons-final`（4067 行 / 234 段）：**6 行纯账本**（心 电磁 链 1/3/6 ×2 行，`buffIds` 少 `xin_c1_same`，**每轴累计逐位相同**）＋ **1 条 `AXIS_NEW`**（丹瑾 `evcovLong@1`）；旧 234 段结构 0 变化、累计差 **0** |
| **新档** | `_backup\evcov-final\post\fp-archive-evcov-final.json`（tag `evcov-final`，**235 段 / 4156 行 / 事件 15**）；对新档 `--vs-archive` **差 0 / 硬失败 0** |
| **九闸** | `verify-all --tag evcov-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.0s** |
| **受限令牌档** | 两轮：第一轮 `d09e9e0134eb2cf745`（HEAD `881b34b`）三闸读数全对、12 件哈希 0 项不一致，唯一红 = `C672 spawnSync EPERM`；按 **C454 同一口径**改（`b0b4da5`）后第二轮 `501740d49533d2aa70`（HEAD `b0b4da5`）**四闸 exit 0 / 668 项 / 12 件 0 项不一致**（`C672` 旧轴子判据与 `C454` CLI 子判据跳过，**跳过 ≠ 通过**）—— 见 §6 |
| **登记** | **无新增 J**；`DATA_APPROX` 仍 **28 / wired 13**；四条边界照实（§7） |

---

## 1. 合入顺序与提交

```
4dbaa7e  docs(cons): 报告提交链改为描述式引用        ← 起点
d4c67c8  feat(ls): 洛瑟菈切模态的窗口生命周期(C671) -- onlyMode 开窗门/归属者模态/2链存续旗标 + on:modeSwitch 数据规则
dc9d485  docs(ls): 报告补两处读数口径
10e9fea  feat(evcov): 事件长轴与指纹覆盖 C672 -- 60.4s 轴含 damaged/revive/lockOn，事件字段进指纹与比较器
7a1ff14  chore(mode-evcov): 全量重生成 -- 382 轴 / manifest relock 4 条 / checklist 1208
881b34b  fix(mode-evcov): C672 旧轴签名 fixture 按 C671 纯账本显式重录 3 段（心@1/3/6）
b0b4da5  fix(mode-evcov): C672 旧轴子判据按 C454 口径处理受限档 spawnSync EPERM（跳过 ≠ 通过）
<末位 docs 提交>  docs(mode-evcov): 集成回执 + 报告 + 112 §7.140 / 98 §49
```

`git fetch` 走本地路径（`refs/heads/parallel/ls:refs/remotes/lane/ls`、`…/evcov:…/lane/evcov`），两次 exit 0；两路 cherry-pick **C 编号与 lane 报告一字未改**。

---

## 2. 冲突清单（逐处按语义解）

| # | 文件 | 形态 | 解 |
|---|---|---|---|
| 1 | `_scripts/test-engine.mjs` | 尾块：HEAD 的 **C671** 块 vs theirs 的 **C672** 块（同一插入点：C670 之后、`const failed` 之前） | 删三行标记，按 **C671 → C672** 拼接（两块各自 `let c671/c672` 块作用域无撞名）；`node --check` + 最终 **668 项**实证 |
| 2 | `_memory/MEMORY.md` | 表头处两条新条目互撞 | 条目**全留**（ls 在上、evcov 在下），表头一份 |
| 3 | `机制交流/112-机制层完善_待你评判.md` | **撞号 §7.138**（两路各写一节） | ls 保留 **§7.138**、evcov 顺延 **§7.139**；集成回执落 **§7.140** |
| 4 | `_scripts/baseline/manifest.json` | 生成件，9 处标记（头 / history / 列表） | 取 **HEAD（ls 版，381 轴）**，随后全量重生成覆盖 ⇒ 382 轴 |
| 5 | `_scripts/baseline/report/manual-checklist.md` | 生成件，6 处标记 | 取 **HEAD**，随后 `baseline-run` 重写为 **1208 条**（含 evcov 新卡） |
| 6 | **判据冲突（不在文本里）** | C672 的「**4dbaa7e 234 段旧轴 0 漂移**」fixture 与 **C671 的纯账本改动**冲突（心@1/@3/@6 的 `fp` 变了） | 见 §4.3：fixture **显式重录 3 段**（`rebaselined` 带 `fpFrom→fpTo` + 原 `cum/rows`），C672 逐段要求「当前 `cum/rows` 与 4dbaa7e 原值逐位相同、其余 231 段 `fp` 严格相等」—— **判据不放宽** |

> 自动合并成功的（已逐处核过）：`_scripts/baseline-gen.mjs`（evcov 的 `event-coverage` import + `mateChains/axisIn` 与 ls 的 5 条 `rotationExtra` 并存）、`_scripts/baseline/{core,comparators}.mjs`、`_scripts/migrate-fingerprint.mjs`、`_scripts/fingerprint/archive.mjs`、`_memory/WORKLOG.md`、`rotations/丹瑾.evcovLong@c1.json`（新）、5 张 `洛瑟菈.ms*@c3.json`（新）。

---

## 3. 逐层闸（每层先跑 test-engine / baseline-run / schema-check / phase-fields / migrate-fingerprint）

| 闸 | L1（ls 合入后，HEAD `dc9d485`） | L2（evcov 合入 + 重生成后，HEAD `881b34b`） |
|---|---|---|
| `test-engine` | **667 / exit 0**（666 + C671） | **668 / exit 0**（+C672；首跑 C672 红 = 旧轴漂移 3，fixture 重录后绿） |
| `baseline-run` | **1207/1207** · 权威漂移 0 · 未核漂移 0 · exempt 1（闸0 **60/381/296/181/288/1**、闸1b 三处逐字、闸2 19/19） | **1208/1208** · 漂移 0/0 · exempt 1（闸0 **60/382/296/181/288/1**、闸1b 三处逐字、闸2 19/19） |
| `schema-check` | **H=0**，W73（S3 72 / S4 1） | **H=0**，W73（S3 72 / S4 1） |
| `phase-fields` | PASS，**444 rules / 22 档位 / 踩点 0** | PASS，**444 rules / 22 档位 / 踩点 0** |
| `migrate-fingerprint`（内部 legacy on/off） | **4067 行 / 差异 0** | **4156 行 / 差异 0**（含新事件段） |
| `migrate-fingerprint --vs-archive cons-final` | **6 行 / 6 硬失败**（心 电磁 链 1/3/6 ×2 行，**纯账本**） | **6 行 + AXIS_NEW 1**（同 6 行 + 丹瑾 `evcovLong@1`）＝硬失败 7 |

日志：`.jxai\tmp\mei\L{1,2}-*.txt`。

---

## 4. 全量重生成与指纹

### 4.1 重生成（`node _scripts\baseline-gen.mjs --relock=verified --reason=…`）

| 项 | 值 |
|---|---|
| 产物 | 60 角色 / 296 单技能 / 181 对比 / 288 注入 / **382 轴（预设 4）** |
| 变化面 | **65 文件** = 60 张角色卡（**仅 `generatedAt` / `engine` 戳记**）+ **3 张 `洛瑟菈.ms{Same,SklCut,Switch}@c3`**（补 `eventCount/events`）+ `manifest.json` + `manual-checklist.md` |
| 轴卡复现性 | **379 张逐字节不变**；★ 其中 5 张是「先回退 `4dbaa7e` 再生成」的（`丹瑾.djC1Damaged@c1`、心@c1/c3/c6、`洛瑟菈.xlRitualNext@c0`），生成结果与 lane 提交版**逐字节相同**（不进 diff） |
| 事件账补齐 | 3 张 ms\* 卡的 `eventCount/events` 与轴里 `modeSwitch` 行**一一对应**（`msSame` 1 条 @4、`msSwitch` 2 条 @4/@6、`msSklCut` 2 条 @4/@6），**`cum` 262929 / 253838 / 75367 与 `hitCount` 5 一位未动** |
| `relock.oldValues` | **4 条**：`心@c1/c3/c6`（`expect.hits[15].buffIds` 少 `xin_c1_same`，**纯账本**）＋ `洛瑟菈.xlRitualNext@c0`（`cum 41866→42847`、`cumRaw 41866.053→42846.831`、`hits[3] 6654.292→7245.784`、`buffIds` 加 `ls_gy_res`/`ls_yy_gndeep`） |
| `relock.history` | 滚动 10 条，索引 0 = 本批（reason = 「mode-event-coverage 集成…」） |
| 60 卡内容 | 去 `generatedAt/engine` 后 **0 内容差异** |
| 四条 KPI | `plan_jin 1,091,341`｜`plan_zanfei 2,319,469`｜50s `5,495,161`｜60s `3,761,131` —— **一位未动** |

### 4.2 指纹归因（vs `_backup\cons-final\post\fp-archive-cons-final.json`，tag `cons-final`、4067 行、234 段）

| 归因面 | 行数 | 证据 |
|---|---|---|
| **LS 的纯账本** | **6 行** | 全在 **心（电磁）链 1/3/6**：第 17 行 `t=15 谐1`、第 22 行 `t=20 谐1`，`buffIds` 由 `…,xin_c1_same,…` → 去掉 `xin_c1_same`（C671 `onlyMode` **写侧门**：同奏专属窗按**归属者**模态判，电磁模态下不再开窗）；**每轴累计逐位相同**（526798.4229316381 = 526798.4229316381 / 738355.0075831851 / 1161128.8762482095） |
| **EVCOV 的新事件段** | **1 条 `AXIS_NEW`** | 「丹瑾 轴 `evcovLong` · 模态 - · 链 1：当前有这一段，存档里没有」—— C672 的 60.4s 共享长轴（104 行 / 15 事件：12 `damaged` + 1 `revive` + 2 `lockOn`），卡 `丹瑾@c1.evcovLong` **1,041,303**（89 命中 / effTotal 35,895.817） |
| 旧 234 段 | 除上述 6 行外 **0 结构变化** | 无 `AXIS_GONE`、无行数变化；`cum` 差 **0** |

新档：`_backup\evcov-final\post\fp-archive-evcov-final.json`（tag `evcov-final`，**235 段 / 4156 行 / 事件 15 条**，2,674,393 B）；对它 `--vs-archive` ⇒ **差异 0 / 登记 0 / 硬失败 0**。

### 4.3 ★ C672 判据冲突的唯一处理（判据不放宽）

- **冲突**：C672 内置「旧轴 0 漂移」判据，fixture `_scripts\fingerprint\evcov-pre.json` 存的是 `4dbaa7e` 的 **234 段 `fp/cum/rows`**；C671 让心@1/@3/@6 三段的 `fp` 变了（账本少 `xin_c1_same`），首跑 `FAIL C672`（漂移 3）。
- **处理**：fixture 增 `rebaselined` 段显式登记 3 段（`fpFrom→fpTo` 与原 `cum/rows` + `why`），`axes` 里这 3 段 `fp` 重录为新值；`test-engine.mjs` 的 C672 新增 `rebOk` 断言：
  - `rebaselined.length === 3`；
  - 每段 `fpFrom !== fpTo` 且当前 `fp === fpTo`；
  - 每段**当前 `cum/rows` 与 `4dbaa7e` 原值逐位相同**（⇒ 证明是纯账本、不是数字漂移）；
  - 其余 **231 段 `fp` 仍严格相等**，`curMap.size === 234`，事件段恰 1 条。
- **结果**：`④旧轴 234 段签名漂移 0（无），重录 3 段[心@1(428d3181→e0b45241)/心@3(9056d89b→11b7a333)/心@6(a738bb99→9a4bf3a5)] cum/rows 逐位相同=true，事件段=1`。

---

## 5. 九闸（完全访问档）

`node _scripts\verify-all.mjs --tag evcov-final --vs-archive _backup\evcov-final\post\fp-archive-evcov-final.json --json`

```
[PASS] fingerprint          4156 行 / 差异 0
[PASS] vs-archive           差异 0
[PASS] baseline-run         1208/1208 ｜闸0 ✓｜闸2 19/19
[PASS] test-engine          668 项
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过 → §6 补齐）
[PASS] schema-check         H=0｜W 73（S3 72 / S4 1）
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0
[PASS] audit-role-branches  真分支 0 处
[PASS] phase-fields         踩点 0 条 / PASS
[PASS] domtest              9/9 支 / 失败 0
9 项：9 通过 / 0 失败 / 0 跳过｜耗时 72.0s
```

明细：`_work\verify\evcov-final\*.log` + `summary.json`；终端日志 `.jxai\tmp\mei\verify-all-evcov-final.txt`。

**交付 HEAD 复跑**：docs 提交后 HEAD `180a898`，`verify-all --tag evcov-final-head --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 71.9s**，逐项读数与上表**逐字相同**（指纹 4156/差 0｜vs-archive 差 0｜baseline 1208/1208·闸0 ✓·闸2 19/19｜test-engine 668｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；明细 `_work\verify\evcov-final-head\*.log`。

---

## 6. 受限令牌档（串行四闸 + 受测件哈希）

- 12 件受测件：`鸣潮伤害模拟器.html`｜`data\机制-状态.js`｜`data\增益-BUFFS.js`｜`_scripts\test-engine.mjs`｜`_scripts\schema-check.mjs`｜`_scripts\baseline-run.mjs`｜`_scripts\migrate-fingerprint.mjs`｜`_scripts\baseline\core.mjs`｜`_scripts\baseline\comparators.mjs`｜`_scripts\event-coverage.mjs`｜`_scripts\fingerprint\archive.mjs`｜`_scripts\baseline\manifest.json`

### 6.1 第一轮（HEAD `881b34b`，子会话 `d09e9e0134eb2cf745`）

| 闸 | 读数 | 判定 |
|---|---|---|
| `test-engine` | **exit 1**，`失败 1 项 / 共 668` —— 唯一红 = **`FAIL C672 … ERR spawnSync C:\Program Files\nodejs\node.exe EPERM`** | ⚠ 环境性（受限令牌下 `execFileSync` 派生不了子进程） |
| `baseline-run` | **1208/1208**｜权威 0｜未核 0｜exempt 1｜闸0 **60/382/296/181/288/1**｜闸2 **19/19**｜exit 0 | ✅ |
| `schema-check` | **H=0，W73（S3 72 / S4 1）**｜exit 0 | ✅ |
| `migrate-fingerprint --vs-archive <新档>` | **235 段 / 4156 行 / 事件 15 / 差异 0 / 硬失败 0**｜exit 0 | ✅ |
| **12 件受测件哈希** | **0 项不一致**（sha256 + 字节跑前=跑后） | ✅ |
| HEAD / `git status` | `881b34b` 跑前=跑后；`manual-checklist.md` 被 `baseline-run` 重写但**逐字节同一**（mtime 变、`git diff --stat` 空） | ✅ |

**处置（不是判绿了事）**：C672 原来用 `execFileSync` 取 `migrate-fingerprint --json`，受限档下直接 `EPERM` ⇒ **整项** FAIL。按 **C454 同一口径**改（提交 `b0b4da5`）：先探一次「起不起得到子进程」，起不到才把「旧轴签名」这一层判「环境不支持 → 跳过」（错误原文打进正文、并加**牙齿探针**：不存在的可执行文件必须也被判成不可 spawn）；起得到就照旧逐段硬判 —— **判据不放宽**，只是把「环境做不到」与「判据不成立」分开。完全访问档 `668` 项全绿、`④旧轴` 真跑（漂移 0 / 重录 3 段 `cum/rows` 逐位相同）。

### 6.2 复跑（HEAD `b0b4da5`，子会话 `501740d49533d2aa70`）

| 闸 | 读数 | 判定 |
|---|---|---|
| `test-engine` | **`全部通过 (668 项)` / exit 0**；`C672` 明细 `④旧轴 子判据=跳过（环境起不到子进程：spawnSync 被拒：EPERM …；牙齿探针=true）—— 跳过 ≠ 通过，完全访问档已补真跑`；`C454` CLI 子判据仍跳过（三条拒绝路径的函数级判据照旧硬判） | ✅（跳过项单列，**不是** PASS 的同义词） |
| `baseline-run` | **1208/1208**｜权威 0｜未核 0｜exempt 1｜闸0 **60/382/296/181/288/1**｜闸2 **19/19**｜exit 0 | ✅ |
| `schema-check` | **H=0，W73（S3 72 / S4 1）**｜exit 0 | ✅ |
| `migrate-fingerprint --vs-archive <新档>` | **235 段 / 4156 行 / 事件 15 条 / 差异 0 / 硬失败 0**｜exit 0 | ✅ |
| **12 件受测件哈希** | **0 项不一致**（sha256 + 字节跑前=跑后） | ✅ |
| HEAD / `git status` | `b0b4da5` 跑前=跑后；除父会话 5 个文档改动外无其它变化 | ✅ |

**口径结论**：两档串行成立 —— **完全访问档** `test-engine` **668** 项全绿且 `④旧轴` 真跑（漂移 0 / 重录 3 段 `cum/rows` 逐位相同）；**受限令牌档**同样的 668 项，唯一「跳过」是 `C672` 的旧轴子判据与 `C454` 的 CLI 子判据（均为 `spawnSync EPERM`，正文原文写明、牙齿探针成立）。**跳过 ≠ 通过**：这两层已在完全访问档真跑并留下读数。日志：`.jxai\tmp\mei-sandbox\`（第一轮）、`.jxai\tmp\mei-sandbox2\`（复跑）。

---

## 7. 登记 / 边界（照实）

1. **无新增 J 号**；`DATA_APPROX` 仍 **28 条 / wired 13**（两路均 +0/−0）。
2. **C671 边界**（lane-ls §7 原样保留）：① 2 链「追忆状态 + 退出后保留 30 秒」仍未建模 —— `c2win` 的 `init:1` 就是这条的**等价保留**，本批只减掉「切过模态之后」那一段；② 蒙太奇**声骸半边**（下一个登场角色声骸技能加深 50%/14 秒）窗口本体仍缺，本批只补了归属（`scope:"team"`）与模态门两件基础能力；③ 洛瑟菈 `a11/a41` 在数据里仍是「普攻」伤害类型 ⇒ 声骸两条在**她自有伤害**上结构性看不见，故声骸成对轴改用队友真·声骸技能（西格莉卡 `a11`）当收件人。
3. **C672 边界**：事件轴是**覆盖率/归因轴**，不替换两条预设或四条参考方案轴；`evcovLong` 段只进指纹（`AXIS_NEW`），不进 `baseline-run` 的预设 KPI。
4. **覆盖面缺口（照实）**：`洛瑟菈` 仍不在指纹 `AXES` 的 `modeSwitch` 形状里（指纹轴只按 `chain`/`mode` 取卡、不写事件行）⇒ **本批新增的 5 张 ms\* 卡只在 `baseline-run`（382 轴）里，指纹 0 差异不能当成「模态窗口在长轴上无害」的证据**；该性质由 **C671 ③⑤⑥**（三臂/团队归属/同模态）+ `baseline-run` 的 5 张成对卡承担。
5. **未做**：`ui-v2` 全量测试（本批 0 行 `ui-v2` 改动）、`domtest` 之外的浏览器实测、dist 构建；未夹带 `_export/` 与 `ui-v2.zip`；未推送（仓库无远程）。

---

## 8. 文件面（本批新增/改动）

| 面 | 文件 |
|---|---|
| 引擎/数据（来自 lane） | `鸣潮伤害模拟器.html`（+61/−5：`onlyMode` 写侧门、命中遍归属者模态、`modeWin` 归属校验、`evFromMode`/`evRealSwitch`）｜`data\机制-状态.js`（+50/−3：`res.c2win`、`stack.c2win`、规则 ① `set`、规则 ⑤ `on:"modeSwitch"`）｜`data\增益-BUFFS.js`（+13/−2：两条 C2 的 `resGate`、`ls_c2_skl` 的 `scope:"team"`） |
| 指纹/生成器（来自 lane） | `_scripts\event-coverage.mjs`（新）｜`_scripts\fingerprint\evcov-pre.json`（新，234 段 fixture）｜`_scripts\migrate-fingerprint.mjs`（事件行/事件账进指纹与比较）｜`_scripts\fingerprint\archive.mjs`（`EVENT_DIFF`）｜`_scripts\baseline\core.mjs`（`opts.axisIn` + 事件日志）｜`_scripts\baseline\comparators.mjs`（逐字段比事件账）｜`_scripts\baseline-gen.mjs`（`mateChains/axisIn` + 5 条 `rotationExtra`） |
| 测试/契约 | `_scripts\test-engine.mjs`（C671 七组 + C672 五组 + C667④/C477/C515/C660 计数改口 + **本会话 C672 `rebaselined` 判据**）｜`_scripts\schema-check.mjs`（S5c-2 ②、S5 ⑥、`ID_TPL_VARS`） |
| 卡网 | 新增 6 张：`洛瑟菈.ms{Keep,Switch,Same,SklKeep,SklCut}@c3`、`丹瑾.evcovLong@c1`；3 张 ms\* 补事件账；`manifest.json`（382 轴、relock 4 条）｜`manual-checklist.md`（1208 条） |
| 文档/回写 | `AGENTS.md`｜`_memory\{MEMORY,WORKLOG}.md`｜`机制交流\112`（§7.138 / **§7.139** / **§7.140**）｜`机制交流\98`（**§49**）｜`_work\parallel-lane-ls.md`、`_work\parallel-lane-evcov.md`（随 lane 提交入库）｜本报告 |

**提交（显式路径；未夹带 `_export/`、`ui-v2.zip`）**：

```
git fetch C:/002START/ww-parallel/lane-ls     refs/heads/parallel/ls:refs/remotes/lane/ls
git fetch C:/002START/ww-parallel/lane-evcov  refs/heads/parallel/evcov:refs/remotes/lane/evcov
git cherry-pick bb44be2 3231935                # L1（0 冲突）
git cherry-pick 6e250e0                        # L2（5 处冲突按 §2 解）
git add -- <60 张 cards + 8 张 rotations + manifest + checklist>   # 7a1ff14
git add -- _scripts/test-engine.mjs _scripts/fingerprint/evcov-pre.json   # 881b34b
git add -- _scripts/test-engine.mjs                                        # b0b4da5（受限档 EPERM 口径）
```