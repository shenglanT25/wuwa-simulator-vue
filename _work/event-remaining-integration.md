# 剩余事件能力集成 · 报告（C675 + C674 + C673）

- 派单：数字助理 2026-12-05 21:48（本会话为**剩余事件能力唯一集成会话**）
- 主仓库：`C:\002START\鸣潮伤害模拟器2` ｜ 起点 HEAD **`74f81a09a322b0eb9015601bf83cccea6b99dd2b`**（工作区仅 `_export/`、`ui-v2.zip` 两个既有未跟踪项）
- 三路：`lane-evwrite`（`C:\002START\ww-parallel\lane-evwrite`，分支 `parallel/evwrite`，`ced0d75`）｜`lane-qxfix`（`…\lane-qxfix`，`parallel/qxfix`，`bf8ea8b`）｜`lane-ls2`（`…\lane-ls2`，`parallel/ls2`，`f198291` + `2c0b26c`）
- 三路共同基点 **同为 `74f81a0`**（逐个 `git merge-base HEAD 74f81a0` 核实）
- 边界：只做 fetch + 逐层 cherry-pick（evwrite → qxfix → ls2）；**不构建** `ui-v2/dist`；不动 `_export/`、`ui-v2.zip`；仓库无远程、未推送。**C 编号一字未改**（C675 / C674 / C673）；本会话不新增 C 编号。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **合入** | `abc7ef8`(evwrite C675，7 文件 +284 −24，**0 冲突**) → `38d1be6`(qxfix C674，12 文件 +1095 −396，**2 处冲突**) → `63c4b77`(ls2 C673，22 文件 +2978 −173，**2 处冲突**，含两笔 lane 提交) → **`b84f7c0`（全量重生成：390 轴 / relock 9 文件 / checklist 1216，62 文件 +1126 −380）** → `29b750e`(ls2 docs) → 末位 docs |
| **冲突语义解** | ① `test-engine.mjs` 尾块：HEAD 的 **C675** vs theirs 的 **C674** ⇒ 删标记、按 **C674 → C675** 拼接（块作用域无撞名，`node --check` + 670 项实证）；② `WORKLOG.md` 两条目全留；③ `MEMORY.md`：ls2 条目在上、evwrite 条目在下（表头一份）；④ 生成件 `manifest.json` / `manual-checklist.md` 取 **HEAD（= 起点版）**，随后从 `74f81a0` 复位整棵 `_scripts\baseline` 再全量重生成；⑤ **无文本外判据冲突**：C672 的旧轴 fixture 由 ls2 重录 **5 段**（心@1/3/6 + 洛瑟菈@3/@6），qxfix 只动**事件账**、不动轴签名 ⇒ 两层都过（见 §3、§8.5） |
| **逐层闸** | L1 **669** / **1208/1208·漂移 0/0·exempt 1**（闸0 60/**382**/296/181/288/1）/ **H=0 W73** / 指纹 **4156·差 0** / **444 rules·踩点 0**｜L2 **670** / **1210/1210·漂移 0/0**（闸0 60/**384**/…）/ **H=0 W73** / **4156·0** / **446·0**｜L3（已重生成）**671** / **1216/1216·漂移 0/0**（闸0 60/**390**/…）/ **H=0 W73** / **4156·0** / **447·0** |
| **全量重生成** | 60 / 296 / 181 / 288 / **390 轴**（382 + 8 张新卡）；`relock.oldValues` **9 文件 / 48 条 from→to**；`history` 滚动 10 条；60 卡去戳记 **0 内容差异**；**374 张既有轴卡逐字节不变**、8 张按 lane 产物逐字节复现 |
| **四条 KPI** | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动** |
| **指纹归因（vs `evcov-final` 235 段 / 4156 行）** | **6 行纯账本**（洛瑟菈 链 3 / 链 6 各 3 行：`buffIds` 少 `ls_c2_gndeep`，**每轴累计逐位相同** `21080.519811544335` / `66514.24002304152`）＋ **1 条 `EVENT_DIFF`**（丹瑾 链 1 事件 #6 `lockOn@20`：`rules 2→3`、`targetRes` 多 `千咲.c1FixAt:20`，**命中/累计/效应 0 变**）⇒ 硬失败 7，全部有意 |
| **新档** | `_backup\evremain\post\fp-archive-evremain.json`（tag `evremain`、git `63c4b77`、**60 角色 / 235 段 / 4156 行 / 事件 15**）；对新档 `--vs-archive` **差 0 / 硬失败 0** |
| **九闸** | `verify-all --tag evremain-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.2s**（指纹 4156/差 0｜vs-archive 差 0｜baseline **1216/1216**·闸0 ✓·闸2 19/19｜test-engine **671**｜schema **H=0 W73（S3 72 / S4 1）**｜⑥⑦ 0｜真分支 0｜踩点 0（447 rules / 22 档位）｜domtest 9/9） |
| **受限令牌档** | 子会话 **`a02d437eafa6a1e271`**（`workspace-write`，工作区 = 项目根，HEAD `268cba9` 跑前=跑后）**四闸 exit 0**：`test-engine` **671 / FAIL 0**、`baseline-run` **1216/1216·漂移 0/0·exempt 1**（闸0 60/390/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）、schema **H=0 W73**、指纹 **235 段/4156 行/事件 15 · 差 0/硬失败 0**；**12 件受测件 sha256+字节 0 项不一致**；唯一跳过 = `C672` 旧轴子判据与 `C454` CLI 子判据的 `EPERM spawnSync`（**跳过 ≠ 通过**，两层已在完全访问档真跑） |
| **登记** | **无新增 J**；`DATA_APPROX` 仍 **28 / wired 13**；四条边界照实（§9） |

---

## 1. 合入顺序与提交

```
74f81a0  build(ui-v2): 验证洛瑟菈模态事件离线构建        ← 起点
abc7ef8  feat(events): 补齐五类事件 write/addEnergy 通路与 C675
38d1be6  fix(qxfix): 千咲C1固定伤害改pending fix表(C674)
63c4b77  feat(ls2): 洛瑟菈2链追忆状态机+蒙太奇声骸半边+a11·a41动态伤害类型(C673)
b84f7c0  build(baseline): 全量重生成 —— 390 轴 / relock 9 文件 / checklist 1216（evwrite+qxfix+ls2 集成）
29b750e  docs(ls2): 结案回执 -- … 112 §7.141、98 §50、26 §4.149/D481~D484
<末位 docs>  docs(evremain): 集成回执 + 报告 + 112 §7.142 / 98 §51 / 26 §4.150
```

`git fetch` 走本地路径三次（`parallel/evwrite` / `parallel/qxfix` / `parallel/ls2` → `refs/lane/*`），三路 tip 与派单给的短号逐位对上（`ced0d75cd7a7…` / `bf8ea8be69e4…` / `6046e9734c55…`）。ls2 是**两笔**：`f198291`（代码/数据/测试/卡网/报告）+ `2c0b26c`（docs：AGENTS / MEMORY / WORKLOG / 112 §7.141 / 98 §50 / 26 §4.149）—— 只 cherry-pick tip 会漏掉代码，故按 **f198291 → 2c0b26c** 逐笔合入。

---

## 2. 冲突清单（逐处按语义解）

| # | 文件 | 形态 | 解 |
|---|---|---|---|
| 1 | `_scripts/test-engine.mjs` | qxfix 层：尾块同一插入点（C672 之后、`const failed` 之前）HEAD 是 **C675**（evwrite），theirs 是 **C674** | 删三行标记，按 **C674 → C675** 拼接（两块各自 `let c674/c675` 块作用域、`add()` 各一条）；`node --check` exit 0 + 最终 **671 项**实证 |
| 2 | `_memory/WORKLOG.md` | qxfix 层 / ls2 层各一次：认领行互撞 | 两条目**全留**（evwrite、qxfix、ls2 三行并存，表头一份） |
| 3 | `_memory/MEMORY.md` | ls2 docs 层：ls2 条目 vs evwrite 条目 | 两条目全留（ls2 在上、evwrite 在下） |
| 4 | `_scripts/baseline/manifest.json` | ls2 层：生成件冲突（qxfix 384 轴 vs ls2 388 轴） | 取 **HEAD**（= 起点 `74f81a0` 版），随后从 `74f81a0` 复位整棵 `_scripts\baseline` 再全量重生成 ⇒ **390 轴** |
| 5 | `_scripts/baseline/report/manual-checklist.md` | ls2 层：生成件冲突 | 同上取 HEAD，最终由 `baseline-run` 重写为 **1216 条** |
| 6 | **判据冲突（不在文本里）** | C672 的旧轴 fixture 在 ls2 里重录 **5 段**（心×3 + 洛瑟菈@3/@6），而 qxfix 只改**事件账** | **无冲突**：fixture 的三条心段是 C671 纯账本（上一批）、两条洛瑟菈段是 C673 纯账本；qxfix 的 `evcovLong` 变化落在**事件段**（C672 ④ 只比旧 234 段的轴签名）⇒ L2 / L3 两层的 C672 都通过（L3 读数：`旧轴 234 段签名漂移 0（无），重录 5 段[心@1/心@3/心@6/洛瑟菈@3/洛瑟菈@6] cum/rows 逐位相同=true`） |

> 自动合并成功的（已逐处核过）：`鸣潮伤害模拟器.html`（evwrite 的 `eventStep`/`_writeDo`/`_fireEvent` 与 ls2 的 `_modMatch.when.mode` / `offOnLeaveStep "afterEnter"` **区域不重叠**，`_writesTarget`、`evChr: subjCN`、`when.mode`、`afterEnter` 四段源码锚全部在位）｜`data\机制-状态.js`（千咲 `res.c1FixAt` + ⑥a-lock/-fix/-pending 与洛瑟菈 `recall/keepAt/c2eff` + `stack.c2eff` + ④b **共存**）｜`data\增益-BUFFS.js`（ls2 两条搬家 + `ls_yy_skdeep`）｜`data\机制-修正.js`（`when.mode` 一条）｜`_scripts/baseline-gen.mjs`（qxfix 千咲 `rotation.extra` 2 条 × ls2 洛瑟菈 `rotationExtra` 6 条并存，生成输出逐条点名）｜`_scripts/fingerprint/evcov-pre.json`（ls2 重录 5 段）｜`_scripts/schema-check.mjs`（evwrite 的 `WRITE_ALLOWED` + ls2 的 S5/S5c-2 两条规则）｜`_scripts/phase-fields.mjs`（evwrite 的 `EVENT_READS + write`）。

---

## 3. 逐层闸（每层先跑 test-engine / baseline-run / schema-check / phase-fields / migrate-fingerprint）

| 层 | test-engine | baseline-run | schema-check | 指纹（内部） | phase-fields |
|---|---|---|---|---|---|
| **L1** evwrite `abc7ef8` | **669** / exit 0 | **1208/1208** · 漂移 0/0 · exempt 1（闸0 `60/382/296/181/288/1`、闸1b 逐字、闸2 19/19）/ exit 0 | **H=0 · W73**（S3 72 / S4 1） | **4156 行 · 差异 0** | **444 rules · 踩点 0** |
| **L2** qxfix `38d1be6` | **670** / exit 0 | **1210/1210** · 漂移 0/0 · exempt 1（闸0 `60/384/296/181/288/1`）/ exit 0 | **H=0 · W73** | **4156 · 0** | **446 · 0** |
| **L3** ls2 `63c4b77` + 重生成 `b84f7c0` | **671** / exit 0 | **1216/1216** · 漂移 0/0 · exempt 1（闸0 `60/390/296/181/288/1`、闸1b 逐字、闸2 19/19）/ exit 0 | **H=0 · W73** | **4156 · 0** | **447 · 0** |

- 日志：`.jxai\tmp\evremain\{L1,L2,L3}\*.txt`。
- L3 的 `baseline-run` 在**重生成之后**跑（闸0 的六项与 manifest 逐项相等，文件面 **450 个**全部在位）。
- 每层 `test-engine` 均为 `全部通过 (N 项)` + exit 0；L2 首跑即绿（C675 的 `targetMiss` 读数由 `千咲:14` 变成 `千咲:16` —— qxfix 把 ⑥a-lock 拆成三条规则 ⇒ 规则下标后移，而 C675 的判据是 `(targetMiss||[]).length === 1`，**不是**下标常量，判据未变）。
- L1 的指纹 0 差异属**条件不达**（本批能力无数据消费者），由 C675 + 文件级反向守（lane 报告 §4）。

---

## 4. 全量重生成

### 4.1 做法

```powershell
git checkout 74f81a0 -- _scripts/baseline          # 先把整棵生成件复位到起点
node _scripts\baseline-gen.mjs --relock=verified --reason="event-remaining 集成：evwrite(C675) + qxfix(C674) + ls2(C673) 全量重生成"
```

> 过程注记：在受控重生成之前误跑过一次不带 `--relock` 的 `baseline-gen`（把参数 `--help` 当成了未知开关）。该次只刷新了 60 张卡的戳记、未写 manifest；随后按上面的步骤**先把 `_scripts\baseline` 整棵复位 `74f81a0`** 再重生成 ⇒ 最终 `relock.oldValues` 的「旧值」取自起点树，读数不受影响（已用 `git diff` 逐文件核对）。

### 4.2 结果

| 项 | 值 |
|---|---|
| 计数 | 60 角色 / 296 单技能 / 181 对比 / 288 注入 / **390 轴**（其中预设方案 4） |
| 变化面 | **60 卡（仅 `generatedAt` / `engine` 戳记）** + `manifest.json` + `manual-checklist.md`；60 卡**去戳记 0 内容差异** |
| 轴卡 | 既有 **382** 张里 **374 张逐字节不变**；**8 张**按 lane 产物逐字节复现（见 4.3）；**新增 8 张**（千咲 2 + 洛瑟菈 6） |
| `relock.oldValues` | **9 文件 / 48 条 from→to**：`丹瑾.evcovLong@c1`(1)｜`洛瑟菈@c3`(4)、`@c6`(4)、`msKeep/msSame/msSwitch`(各 4)、`msSklKeep`(9)、`msSklCut`(3)｜`cards/洛瑟菈.json`(15) |
| `relock.history` | 滚动 **10 条**，最新 = `{mode:"verified", reason:"event-remaining 集成：…"}` |
| KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** |

### 4.3 数值/账本变化（相对起点 `74f81a0`）

| 文件 | 变化 | 归因 |
|---|---|---|
| `洛瑟菈@c3` / `@c6` / `msKeep` / `msSame` / `msSwitch` | `effTotal` **2003.565 → 1113.092**（同值 −890.473；`msSwitch` 5165.314→4274.840） | C673：a21 之前的 e21 附加（1 层霜渐 = 基准 1113.092）不再吃 2 链 +80% ⇒ `0.8 × 1113.092 = 890.473` 逐位 |
| `msSklKeep` | 累计 **96,392 → 119,506（+23,113.817）** | C673：蒙太奇声骸半边 +50%（技能加深桶 1.32→1.82），西格莉卡两击各 **×1.378787901**，Δ 11,556.909 ×2 = Σ逐行 |
| `丹瑾.evcovLong` | `events[5].log.rules 2→3`、`targetRes + 千咲.c1FixAt:20` | C674：⑥a-lock 拆三条规则（atk / lock-fix / pending）⇒ 该事件多命中一条；**命中/累计 0 变** |
| `cards/洛瑟菈.json` | 15 处 `cases[].rows[].buffIds` 少 `ls_c2_gndeep` | C673 纯账本（伤害/倍率 0 变） |

### 4.4 新卡（8 张，四对）

| 卡 | cum | 命中 | 说明 |
|---|---:|---:|---|
| `千咲@c1.lockFix` / `lockFixOff` | **66,008** / **4,205** | 2 / 2 | C674 pending fix：差**恰 61,803**（三态关闭不吃但欠账照清） |
| `洛瑟菈@c3.lsC2Hold` / `lsC2Exp` | **166,455** / **163,895** | 4 / 4 | C673 保留 30 秒边界 |
| `洛瑟菈@c0.lsMsWin` / `lsMsExp` | **55,145** / **47,570** | 3 / 3 | C673 蒙太奇 14 秒边界 |
| `洛瑟菈@c3.lsTypeSh` / `lsTypeSj` | **178,723** / **174,489** | 5 / 5 | C673 同一串行只差模态 |

---

## 5. 指纹归因

- **新档**：`_backup\evremain\post\fp-archive-evremain.json`（schema `ww-fp-archive/1`，tag **`evremain`**，git **`63c4b77`**，**60 角色 / 235 段 / 4156 行 / 事件 15**）。
- **对新档自比**：`--vs-archive` **差异 0 / 硬失败 0**；`migrate-fingerprint` 内部（legacy on/off）**4156 行 · 差异 0**。
- **对上一档 `_backup\evcov-final\post\fp-archive-evcov-final.json`（tag `evcov-final`，git `10e9fea`，235 段 / 4156 行 / 事件 15）**：

| 差异 | 条数 | 内容 | 归因 |
|---|---:|---|---|
| `ROW_DIFF`（洛瑟菈 链 3） | 3 行 | 第 1/2/3 行（t=0.5 a41、t=1.5 e21、t=2.5 变11）`buffIds` 少 `ls_c2_gndeep`；**累计 `21080.519811544335 = 21080.519811544335`** | C673：2 链两条窗从静态表搬进 `stack.c2eff.buff[]`，`if` 每事件重判 ⇒ 没有 a21 的轴不再有那两条；这一轴只差账本 |
| `ROW_DIFF`（洛瑟菈 链 6） | 3 行 | 同上（第 1/2/3 行）；**累计 `66514.24002304152 = 66514.24002304152`** | 同上 |
| `EVENT_DIFF`（丹瑾 链 1 事件 #6） | 1 条 | `lockOn@20`：`log.rules 2→3`、`targetRes + 千咲.c1FixAt: 20`；`row` 与 `attached` 逐字相同 | C674：⑥a-lock 拆三条；pending 表是新的目标作用域资源 ⇒ 旁路账多一格 |

**结论**：7 条硬失败全部是「账本 / 事件旁路账」级变化，**6 行差异的每轴累计严格相等**，其余 234 段（含全部命中行、累计、`buffIds`）逐字相同；本批在指纹上**没有改变任何伤害数字**。事件行仍不进指纹 `AXES`（C672 的 `evcovLong` 是唯一带事件账的段），所以「事件写通路在长轴上无害」不由 0 差异证明 —— 该性质由 **C675** 与**两张成对轴**（`lockFix` ↔ `lockFixOff`，差恰 61,803）承担。

---

## 6. 九闸

```
node _scripts\verify-all.mjs --tag evremain-final --vs-archive .\_backup\evremain\post\fp-archive-evremain.json --json
```

结果 **9 通过 / 0 失败 / 0 跳过 · 72.2s**：

| 闸 | 读数 |
|---|---|
| fingerprint | 4156 行 / 差异 0 / exit 0 |
| vs-archive | 差异 0 / exit 0 |
| baseline-run | **1216/1216** / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | **671 项** / exit 0 |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话，跳过 ≠ 通过 ⇒ 由 §7 补） |
| schema-check | **H=0｜W 73（S3 72 / S4 1）** / exit 0 |
| audit-duplicates | ⑥=0 ｜ ⑦=0 |
| audit-role-branches | 真分支 0 处 |
| phase-fields | 踩点 0 条 / PASS |
| domtest | 9/9 支 / 失败 0 |

明细：`_work\verify\evremain-final\*.log` + `summary.json`。**交付 HEAD 复跑**（docs 提交后 HEAD `268cba9`）`--tag evremain-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 74.6s**，逐项读数与上表逐字相同；明细 `_work\verify\evremain-final-head\*`。**受限令牌档回填后的末位 docs `ac56b4c` 再复跑** `--tag evremain-final-head2` ⇒ **9/0/0 · 68.5s**（该提交只含文档回填与报告，受测件 0 变动）；明细 `_work\verify\evremain-final-head2\*`。**`test-engine@sandbox` 的跳过 ≠ 通过** —— 由 §7 的受限令牌档补齐。

---

## 7. 受限令牌档（串行四闸 + 哈希）

- 子会话 **`a02d437eafa6a1e271`**（`workspace-write`，工作区 = 项目根），**HEAD `268cba9`**（跑前 = 跑后），2026-12-05 22:03:56 → 22:08:58，node v26.13.0；未 add / 未 commit / 未联网 / 未改源码。
- 四闸**串行、逐闸落盘**（`.jxai\tmp\evremain\sandbox\*.txt` + `.exit.txt`），退出码全 **0**：

| 闸 | 末行摘要 |
|---|---|
| `test-engine` | `全部通过 (671 项)`（PASS 671 / FAIL 0）/ exit 0 |
| `baseline-run` | `1216/1216 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 8789 ms` / exit 0；闸0 `60 / 390（预设 4）/ 296 / 181 / 288 / exempt 1` 与 manifest 六项逐项相等，文件面 450 个全部在位；闸1b `plan_jin 1091341` / `plan_zanfei 2319469` 三处逐字；闸1c verified 140；闸2 反向自证 **19/19** |
| `schema-check` | `结构契约通过` / exit 0；**H 合计 0**（S0~S5 全 0），**W 合计 73**（S3=72、S4=1，均为已登记近似源） |
| `migrate-fingerprint --vs-archive <新档>` | `60 角色 / 235 段轴 / 4156 行逐行比对 ｜ 事件 15 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0` / exit 0；合计 `命中 4156 行｜差异 0 行`；存档标记 `ww-fp-archive/1 / tag evremain / git 63c4b77` |

- **12 件受测件 sha256+字节跑前/跑后：0 项不一致**（完整 64 位哈希见 `.jxai\tmp\evremain\sandbox\{pre,post}-hashes.txt`）：

| 受测件 | 字节 | SHA-256（前 16 位） |
|---|---:|---|
| `鸣潮伤害模拟器.html` | 1,272,213 | `0933FC33060ACF16` |
| `data\机制-状态.js` | 778,591 | `10AC60282CD6163C` |
| `data\增益-BUFFS.js` | 308,857 | `FE4F01084D2C8FD8` |
| `data\机制-修正.js` | 10,758 | `4738BB7DAEFA67A3` |
| `_scripts\test-engine.mjs` | 3,392,092 | `B35AE85041072F3B` |
| `_scripts\baseline-gen.mjs` | 531,463 | `6D0A124BCABB5B65` |
| `_scripts\schema-check.mjs` | 185,200 | `492A2FBBB0998F2C` |
| `_scripts\phase-fields.mjs` | 25,404 | `7C6F616F0C9E4262` |
| `_scripts\migrate-fingerprint.mjs` | 98,052 | `B67F3BEA040DD277` |
| `_scripts\baseline\manifest.json` | 114,110 | `85A2A06847096074` |
| `_scripts\fingerprint\evcov-pre.json` | 31,391 | `42CE8C80FC4C2770` |
| `_scripts\baseline\rotations\千咲.lockFix@c1.json` | 4,605 | `D6C483A6132A59DC` |

- **跳过项（原文，跳过 ≠ 通过）**：① `C672 ④旧轴 子判据=跳过（环境起不到子进程：spawnSync 被拒：EPERM spawnSync C:\Program Files\nodejs\node.exe EPERM；牙齿探针=true）`；② `C454 CLI 子判据＝跳过（环境不支持…）`。两项在受限档被计 PASS，实质是**子进程层未验证**：C672 旧轴 0 漂移已由完全访问档真跑（`重录 5 段 cum/rows 逐位相同=true`）、C454 CLI 三层已由完全访问档 `verify-all` 真跑并出现三条 `退出码=2`。其余闸内**无任何 EPERM / 跳过**。
- `manual-checklist.md` 被闸②重写（mtime 22:06:12），**内容与仓库版逐字相同** ⇒ `git status` 仍只有既有未跟踪项 `_export/`、`ui-v2.zip`；HEAD 跑前 = 跑后。

---

## 8. 语义交叉核对（文本自动合并之外的六处）

1. **引擎 `eventStep` × `onlyMode` / `modeWin`**：evwrite 在事件规则末尾加 `_writeDo(rule, env, eh, {harm,harmAdd,targetState})`；ls2 的 `modeWin` 删除与 `offOnLeaveStep` 在**不同函数**，互不遮蔽。源码锚四段全部在位：`_writesTarget`（6783）、`evChr: subjCN`（6690）、`when.mode`（7178）、`offOnLeave "afterEnter"`（9128~9140）。
2. **`data\机制-状态.js` 三处并存**：千咲 `res.c1FixAt`（init −1 / `targetScoped`）+ ⑥a-lock / ⑥a-lock-fix / ⑥a-pending；洛瑟菈 `res.recall` / `keepAt` / `c2eff` + `stack.c2eff.buff[]` + 规则 ④b；两者区域不重叠，逐条 grep 过（`c1FixAt` 6 处注释+1 处 res+2 处 set；`c2eff` 9 处）。
3. **`baseline-gen.mjs` 两套 `rotationExtra` 并存**：千咲 2 条（lockFix/lockFixOff）+ 洛瑟菈 6 条（lsC2Hold/Exp、lsMsWin/Exp、lsTypeSh/Sj），重生成的 390 轴逐条点名；`extraPanels` 与 `mode` 字段各自保留。
4. **测试尾块**：C674 / C675 顺序拼接后 `node --check` 通过；C673 由 auto-merge 落在 C672 之后；三项 `add()` 各一条，最终 671 项与三层增量（669→670→671）逐项一致。
5. **C672 fixture 与 qxfix/ls2 的交叉**：fixture 重录 5 段（心×3 = C671 纯账本、洛瑟菈×2 = C673 纯账本）；C672 ④ 在 L2（qxfix 后）与 L3（ls2 后）都要求「其余 230/229 段严格相等」，两次都过 ⇒ qxfix 未改轴签名、ls2 的改动已在重录段内。
6. **`schema-check` / `phase-fields`**：evwrite 的 `WRITE_ALLOWED`（四键 + 五档）与 ls2 的 S5/S5c-2（模态真值、`onlyMode` 归属）同时生效，H=0、W 仍 73（未新增告警）；`phase-fields` 从 444 → 446 → **447**（qxfix +2 拆分、ls2 +1 条 a41 规则），踩点 0。

---

## 9. 登记与边界（照实）

**无新增 J**；`DATA_APPROX` **+0 / −0**（仍 **28 条 / wired 13**）。

| # | 边界 | 影响 / 守门 |
|---|---|---|
| ① | **事件 `write` 只补能力，无数据消费者**：五类事件可写 `harmGauge/harmGaugeAdd/concerto/targetClear`，但本批没有给任何角色新增「无原文依据」的事件写规则 | 不改变任何数字；C675 五组 + 文件级反向守 |
| ② | `write.targetClear` 只代表**当前目标**；显式异目标整条 **fail-closed**（记 `targetMiss`，不是排队待结算） | 多目标场景下异目标写入会整条拒绝；C675 ④ 守 |
| ③ | 千咲 61803 **只落在千咲自己的真实命中**（`hit/pre` 不带 `anyChr`，与 ⑥a 的 `forChr:["千咲"]` 同口径）；队友命中不消费欠账 | 队友无法替千咲落地固定伤害；C674 附臂守 |
| ④ | 「真实命中」= `mainMult > 0`（与规则 ④ 同源）；轴行 `mult` 覆盖为 0 的行仍会消费 | 同口径，不另立判据；C674 ② 守 |
| ⑤ | 三态关闭时**欠账照清**（关的是 buff，不是账） | `lockFixOff` 卡把它钉在数字面（0/0 vs 61803/0） |
| ⑥ | `rotation/丹瑾@c1.evcovLong` 的 lockOn 轴行写 `target:"怪"`，而默认怪的 `monTargetKey` 取 `monId` ⇒ 该串是**死键**，千咲的 target 作用域状态在这张卡上**结构性看不见** | **既有覆盖面缺口（C672 遗留）**，本批不改；守门 = C670 ⑤（真键/别名/同名怪）+ 两张新卡（`lockOn` 不带 target ⇒ 回落当前目标） |
| ⑦ | C673：`a21`（历历在目）本体的伤害类型仍写死「普攻」——原文与 a11/a41 逐字同构，但派单只点名 a11/a41 | **是缺口不是近似**；补法 = `DATA_MODS` 的 `when.skills` 加 `"a21"`（机制已通用）；方向 = 低估 |
| ⑧ | C673：追忆状态**不承载**「普攻 / 闪避反击 / 空中攻击 / 变奏技能 替换为溯念留形 / 追忆 / 硬切」 | 那些在 `data\角色-技能.js` 里是独立 code，由轴行自选，本来没有状态门 |
| ⑨ | C673：蒙太奇声骸半边是 `forNext` ⇒ **单角色轴结构性 0**（没有下一位登场者） | 成对轴带队友面板（`extraPanels`）守 |
| ⑩ | 指纹：事件行仍不进 `AXES`；本批唯一的事件面变化是 `evcovLong` 的旁路账（`EVENT_DIFF`） | 「事件写在长轴上无害」由 C675 + 成对卡承担，**不是** 0 差异证出来的 |
| ⑪ | 读数移位：C675 的 `targetMiss` 从 `千咲:14` 变 `千咲:16`（qxfix 拆规则导致下标后移） | 断言按**条数**判，不按下标常量，**判据未放宽** |
| ⑫ | 洛瑟菈仍不在指纹 `AXES` 的 `modeSwitch` 形状里 ⇒ 8 张洛瑟菈成对卡只在 `baseline-run`（390 轴） | 模态窗口在长轴上的无害性由 C671/C673 与成对卡守 |

---

## 10. 材料与命令

- 本报告：`_work\event-remaining-integration.md`
- lane 报告：`_work\parallel-lane-evwrite.md` / `_work\parallel-lane-qxfix.md` / `_work\parallel-lane-ls2.md`（随各自提交入库）
- 闸日志：`.jxai\tmp\evremain\{L1,L2,L3,verify1}\*.txt`；九闸明细 `_work\verify\evremain-final\*`、`_work\verify\evremain-final-head\*`
- 新档：`_backup\evremain\post\fp-archive-evremain.json`

**未构建** `ui-v2/dist`；**未跑** `ui-v2` 全量（本批 0 行 ui-v2 改动）；**未夹带** `_export/`、`ui-v2.zip`；**未推送**（仓库无远程）。