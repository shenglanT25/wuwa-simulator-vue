# dotowner 集成 —— **异常效应伤害的逐角色归属账（C694）合入主库 ＋ 全量重生成 ＋ 两档验收**

> **派单**：数字助理 2026-12-06 09:32（本会话为 **dotowner 唯一集成会话**）。
> **主线（一句话）**：把 lane `parallel/dotowner` 的 **C694**（`targetState[效应].own` 归属账 ⇒ 穗穗 C2「造成对应异常效应伤害后」**覆盖 DOT 周期跳伤**，多来源/无账本**保守不触发并登记**）合入主库；**伤害数值一位未动** —— `test-engine` **690**、`baseline-run` **1237/1237·漂移 0/0·exempt 1**、指纹对 yytake 档 **4233 行·差异 0**、九闸 **9/0/0**。
> **边界（派单明令）**：**不得改** `target.take` 原语 / **C693**；不构建 `ui-v2/dist`、不夹带 `_export/` 与 `ui-v2.zip`、**不推送**。

---

## 1. 起点 / 分支 / 取回方式

| 项 | 值 |
|---|---|
| 工作区（主库） | `C:\002START\鸣潮伤害模拟器2` |
| 主库起点 HEAD | **`b0ca6d87f47633b8a056d7cb335686b935acbc2f`**（派单给定，实测 `git rev-parse HEAD` 一致） |
| lane 克隆 / 分支 / tip | `C:\002START\ww-parallel\lane-dotowner`、**`parallel/dotowner`**、**`88bab2cc6421742539559d80810542bc6f768d18`** |
| merge-base | **`0bd25ed2ae3acf19a6d0c31a88fd84465a9ea6fe`**（= 主库起点的父提交；主库起点那一笔 `b0ca6d8` **只新增** `_work/ui-final-c2-yytake-dist.md`） |
| lane 待合入笔数 | **1 笔**（`88bab2c`，7 文件 **+779 −77**） |
| 取回 | `git fetch C:\002START\ww-parallel\lane-dotowner parallel/dotowner` ＋ **cherry-pick `88bab2c`** |

**为什么不是逐笔**：lane 只有一笔实现提交（认领笔只加 WORKLOG、已在 `0bd25ed` 之前），且 `b0ca6d8` 与它无文件交集 ⇒ 一次 cherry-pick 即可；实测**唯一冲突 = `_memory/WORKLOG.md` 表首**。

---

## 2. 提交序列（本会话，全部显式路径）

| 提交 | 内容 | 规模 |
|---|---|---|
| `991a187` | `chore(claim)` 认领（WORKLOG 表首一行） | 1 文件 +1 |
| **`8879b10`** | **C694 合入**（cherry-pick `88bab2c`，**唯一冲突 = WORKLOG**：认领行 / lane 完成行 / ui-final 行**三行全留**） | 7 文件 **+780 −77** |
| **`89c991b`** | **全量重生成**（`baseline-gen --relock=verified` 后 `baseline-run` 刷 checklist 抬头） | **62 文件 +253 −253** |
| docs | 本报告 ＋ AGENTS/MEMORY/WORKLOG/112/98（`427f613`，6 文件 **+223 −1**） | Markdown only |

**合并树与 lane 的一致性**（在 `8879b10` 上量）：`git diff --name-status 88bab2c HEAD` ⇒ 只有 `M _memory/WORKLOG.md`（认领/完成两行并排）＋ `A _work/ui-final-c2-yytake-dist.md`（主库侧既有、lane 没有的独立文件）。**C694 的 6 个实现/测试/数据/文档文件与 lane 逐字节相同**。

**终态（`fa021216`）再量一次**：`鸣潮伤害模拟器.html`、`data\机制-状态.js`、`_scripts\test-engine.mjs`、`_work\parallel-lane-dotowner.md` 对 lane **仍然逐字节相同**（`git diff --stat` 空）；**60 张角色卡对 lane 只差戳记**（本会话重生成把 `engine.git` 刷成 `8879b10`、`htmlSha` 刷成 `a96e3d2a…`；剥 `generatedAt`/`engine` 后 **0 内容差异**）；`机制交流\98` 的差 = 本会话新增的 **§68**（17 行）。

---

## 3. C694 是什么（引擎侧设计，一句话版）

**问题**：DOT 是挂在**目标身上**的环境量，`TL.dotStep` 产出的伤害过去只带「**本事件的施放者**」；用它做归属 = 把爆伤发给「这一拍恰好出手的人」（C692 当年只能把 DOT 整支排除，反向臂已证那是误发）。

**解法（唯一出处，全在引擎）**：

| 件 | 落点 | 语义 |
|---|---|---|
| 账本 | `targetState[<效应名>].own = { by, n, split }` | **非枚举**属性（`Object.defineProperty`）⇒ 不进 `stateSnap` / 指纹行 / 诊断 JSON；`by` 空 = 归属不明 |
| 写入口 ① | `_effOwnNote(state,name,by,pre)` | **附加**：`stackAdd` / `_applyTargetStep`（`effect` 与非 `effect` 两条）/ `floorPass`；`pre===0` 开新账本，`pre>0` 且账本缺失/对不上/已多来源 ⇒ 永久「归属不明」；换人 ⇒ `split` |
| 写入口 ② | `_effOwnSync(state,name)` | **层数原地变化**：`stateTick`（衰减/到期）、`dotTicks`（`tickDelta` / `halveOnTick` 扣层）；归 0 ⇒ 账本作废 |
| 写入口 ③ | `_effOwnCarry(prev,next)` | **`target.take` 部分消耗**：条目被重建时把账本搬过去（清到 0 作废） |
| 读口 | `_effOwnOf(ent) → {by, why}` | `TL.dotStep` 在 `dotTicks` **之前**读（之后读会把「单一来源的最后一跳」误判成不明）；`why = split / none / drift / merge` |
| 归属者判据 | `_applyTargetStep` 的 `_ownBy` | ① `spec.by` ② 否则**声明者**（`env.selfCN`）③ 否则事件施放者 ④ 都没有 ⇒ 空串（fail-closed）—— ②是「卜灵的阵补的电磁」「千咲机制补的虚湮」不被记到队友头上的关键 |
| 交给消费者 | `pushEff(…, src, ownMap)` 第 6 参 → `Mech.noteEffDamage(…, own, ownWhy)` | 同一 `(效应, src)` 两笔归属不同 ⇒ 并成**不可归属**（`merge`） |
| 派发 | `Mech.effectDamage` env **`effOwner`** | DOT 读账本；非 DOT 来源 = `evChr`（**与 C692 逐位一致**）；DOT 且账本空 ⇒ 登记 `Mech.effOwnMiss()`（`split/none/drift/merge`，每场模拟清零，**只读旁路账**） |
| 数据 | `DATA_STATES.穗穗.rules` 的 `effectDamage` 那条 | `if`：`effSrc !== 'dotStep'` → **`effOwner !== ''`**；`forChr`：`{evChr}` → **`{effOwner}`**；`DATA_APPROX.suisui_field` **收窄到只剩一句**（C2 第三句「离场暂时失效」），条数仍 **28 / wired 13** |

**测试**：`test-engine` 新增 **C694 十组**（单来源 DOT / 归属落施加者 / 多来源 / 无账本 / 部分消耗 / 转化 / 目标切换 / 负向·到期·刷新 / 反向 / 源码锚）；**C692 ③ 改判**（DOT 从「负向 0 条」改为「归施加者、当前事件角色一行都不带」），① 的 `forChr`/`if`/源码锚随实现改口 —— **判据未放宽**。

**引擎/数据规模**：`鸣潮伤害模拟器.html` **+177 −12**、`data\机制-状态.js` **+41 −28**、`_scripts\test-engine.mjs` **+277 −23**。`htmlSha` **`a96e3d2a09af0fb268f70d6be46d958c125e53c917d8465be910420dcd76e77d`**（**1,362,193 B** / CRLF 0）；`data` `sha256 B3E28D83…D787`（**855,761 B** / CRLF **9,419**）。

---

## 4. 「不得改 take / C693」的实证（不是口头）

| 检查 | 结果 |
|---|---|
| `git diff b0ca6d8 HEAD -- 鸣潮伤害模拟器.html` 里 `taken` / `noteEffConsume` / `targetTake` 的**增删行** | **0 行**（take 分支只多了 `_effOwnCarry(_prevT, targetState[name]);` 一行搬账本，`taken` 取小、`noteEffConsume(…,"targetTake")`、`until` 不刷、`_evAttach` 不记 全部原样） |
| 同上 diff 里 `data/机制-状态.js` 的 `秧秧` / `take` / `targetTake` 命中 | **0 行**（秧秧·玄翎那条 `take:1` 规则一字未动） |
| `_scripts/test-engine.mjs` 的 `add("C693", …)` 行 | 在 diff 里是**上下文行**（未增未删）⇒ C693 十组原样 |
| `C693` 实跑 | **PASS**（十组全 true），且 690 项总数 = 689 ＋ C694 |

---

## 5. 终态五闸（合并树 `89c991b`，闸输出重定向后只读摘要）

| 闸 | 读数 |
|---|---|
| `node _scripts\test-engine.mjs` | **`全部通过 (690 项)`**、exit 0（689 → 690，只 +C694；C692 改口 4 处） |
| `node _scripts\baseline-run.mjs` | **1237/1237 通过 ｜ 权威 漂移 0 ｜ 未核 漂移 0 ｜ exempt 1 ｜ `结论：✓ 全绿`**；闸0：**60 角色卡 / 411 轴卡（输出轴 407 ＋ 预设 4）/ 296 / 181 / 288 / exempt 1**、文件面 **471**；闸1b 三处逐字；闸1c verified 140；闸2 19/19 |
| `node _scripts\schema-check.mjs` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**（未新增 H/W） |
| `node _scripts\phase-fields.mjs` | **463 条 rules（通用块 14 条 / 7 块）／ 53 个已声明角色 ／ 26 档位 ／ 44 字段 ／ 踩点 0**、`RESULT: PASS`（与 HEAD 同数：本批不新增规则） |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\yytake\post\fp-archive-yytake.json` | **`合计：命中 4233 行…｜差异 0 行`、`结论：逐位等价 ✅`** |

---

## 6. 全量重生成

* 命令：`node _scripts\baseline-gen.mjs --relock=verified --reason="dotowner 集成：C694 own 归属账（伤害数值 0 变动，仅戳记重生成）"`（`--reason=` **等号形式**一次到位），随后 `baseline-run` 刷 `manual-checklist` 抬头。
* 规模：**60 角色 / 296 单技能 / 181 对比 / 288 注入 / 411 轴**；**62 文件 +253 −253** = **60 张角色卡仅戳记** ＋ `manifest.json` ＋ `report\manual-checklist.md`。
* 核过：**60 卡去戳记后 0 内容差异**（脚本剥 `generatedAt`/`engine` 后逐卡比 JSON）、**411 张轴卡逐字节不变**（`git status` 里 `rotations/` 0 项）、`relock.oldValues` **0 条**（无数值变动）、`history` **10 条**（新条 `reason` 非空、`oldValues: []`）。
* 四条 KPI **一位未动**：`plan_jin` **1,091,341** / `plan_zanfei` **2,319,469** / `plan_zanfei_50s_ref` **5,495,161** / `plan_jin_60s_ref` **3,761,131**。
* 戳记：`engine.git 8879b10`、`engine.htmlSha a96e3d2a…e77d`；`manual-checklist` 抬头 `基准生成时间 2026-12-06T01:34:49.425Z ｜ 引擎 8879b10`。

---

## 7. 指纹归因（vs yytake 档 ＝ `_backup\yytake\post\fp-archive-yytake.json`）

| 项 | 读数 |
|---|---|
| 归因结果 | **60 角色 / 236 段 / 4233 行 ｜ 差异 0（登记 0 / 未登记 0） ｜ 硬失败 0** ⇒ **条件不达（D396）** |
| 新档 | `_backup\dotowner\post\fp-archive-dotowner.json`（tag **`dotowner`**、git `89c991b`、htmlSha `a96e3d2a…e77d`、**60 角色 / 236 段 / 4233 行 / 事件 27**、**2,735,883 B**） |
| 与旧档的关系 | **`axes` 逐字节相同**（`json.dumps(sort_keys)` 相等 ⇒ `True`）；**排除 `tag`/`at`/`git` 后唯一差异 = `htmlSha`**（本批引擎 +177 −12）⇒ 对既有指纹轴 **0 影响**；`_backup` 被 gitignore ⇒ 档只落盘不入库 |

**0 差异的结构理由（三条，可复验）**：① 旧轴里唯一有 DOT 跳伤的是 `穗穗@c3.ssEffDmgOn/Off`（夏空 `e1` 的风蚀，**4 跳 × 726.771979**，每跳都发生在**守岸人**的事件里），而两臂**没有任何一行**带 `ss_c2_cdm`（夏空在窗内 0 命中）⇒ 行级 0 差异；② 其余含穗穗的轴 `effTotal` 里**没有纯效应伤害**（`feiC2` 光噪轴内 0 跳）；③ `effOwnMiss` 在**全部旧轴** 0 条 ⇒ 没有「归属不明」被静默吞掉。**一处账本位移（非数字，不隐瞒）**：那两张轴的 C2 窗 `[1,31]` → `[14,44]`（既有「同 id 复触发 = 后者覆盖」语义，C692 边界 ③），因为无一行吃这扇窗，两条闸都看不见它。

---

## 8. 九闸（`verify-all`）

```
node _scripts\verify-all.mjs --tag dotowner-final --vs-archive _backup\dotowner\post\fp-archive-dotowner.json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0** |
| vs-archive | **差异 0** |
| baseline-run | **1237/1237｜闸0 ✓｜闸2 19/19** |
| test-engine | **690 项** |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话 —— **跳过 ≠ 通过**，见 §9） |
| schema-check | **H=0｜W 73（S3 72 / S4 1）** |
| audit-duplicates | **⑥=0 ｜ ⑦=0** |
| audit-role-branches | **真分支 0 处** |
| phase-fields | **踩点 0 条 / PASS** |
| domtest | **9/9 支 / 失败 0** |

**合计：9 通过 / 0 失败 / 0 跳过 · 60.9s**；明细 `_work\verify\dotowner-final\*`；跑后 `git status` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**。

**交付 HEAD `427f613` 复跑**（`--tag dotowner-final-head --vs-archive <新档>`）⇒ **9 通过 / 0 失败 / 0 跳过 · 61.5s**，逐项读数逐字相同（指纹 4233/差 0、vs-archive 差 0、baseline 1237/闸0 ✓/闸2 19/19、test-engine 690、schema H=0 W73、⑥⑦ 0、真分支 0、踩点 0、domtest 9/9）；跑后 `git status` 仍只剩两个既有未跟踪项 ⇒ 受测件 0 变动；明细 `_work\verify\dotowner-final-head\*`。**其后仅 Markdown 提交**（`fa02121` 回填、`7cc1ca4` 报告补句），受测件 0 变动 ⇒ **不另复跑**。

---

## 9. 受限令牌档（`workspace-write` 子会话，串行四闸 ＋ 受测件哈希）

**子会话 `44f81ed2bd4a9d9352`**（`workspace-write`，工作区 = 项目根，**HEAD `89c991ba…` 跑前 = 跑后**，未申请提权、未提交）串行四闸**全 exit 0**：

| 闸 | 读数（逐字） |
|---|---|
| `test-engine` | **`全部通过 (690 项)`**、行首 `FAIL` **0** 条 |
| `baseline-run` | 闸0 `✓ 60 角色卡 / 411 轴卡（其中输出轴 407 / 预设方案 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1 —— 与 manifest.counts 六项逐项相等…文件面 471 个全部在位`；闸1b `plan_jin ① 1091341 ｜ ② 1091341 ｜ ③ 1091341 ✓ 逐字相等`、`plan_zanfei ① 2319469 ｜ ② 2319469 ｜ ③ 2319469 ✓ 逐字相等`；闸2 19 类；**`汇总：1237/1237 通过 ｜ 权威 漂移 0 条 ｜ 未核 漂移 0 条 ｜ 不适用 1 条`、`结论：✓ 全绿（退出码 0）`**；`✗` 行 0 |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`** |
| `migrate-fingerprint --vs-archive _backup\dotowner\post\fp-archive-dotowner.json` | **`合计：命中 4233 行（阈值 |Δ| < 1e-9）｜差异 0 行`、`结论：逐位等价 ✅`** |

**受测件**：**629 件 / 18,212,094 B** 的 `sha256` + `size` 跑前=跑后 —— **changed 0 / missing 0 / added 0**；`git status --porcelain` 跑前=跑后逐字相同（只有 `_export/` 与 `ui-v2.zip` 两个既有未跟踪项），`.jxai/tmp/` 之外无新增被跟踪变化。

**3 条 EPERM 子判据跳过**（**跳过 ≠ 通过**，同一判据在完全访问档已真跑）：`C454` CLI 层（`spawnSync 被拒：EPERM`）、`C672` ④ 旧轴、`C678` ④ 指纹（后两条牙齿探针 = `true`）。副作用仅 `latest.json`（`.gitignore` 内、已排除在受测件外）。日志与取证：`.jxai\tmp\dotowner-sandbox\{before,after,comparison}.json` + `g1..g4*.log`。

---

## 10. 反向自证（**在本会话的合并树上做**，两发，都逐字节还原）

| 发 | 改动（按字节摘/换） | 结果 | 还原 |
|---|---|---|---|
| **A 引擎侧** | 摘掉 `stackAdd` 里唯一那行 `_effOwnNote(state, name, by, _preSt);` | `test-engine` **失败 2 项 / 共 690**（唯一 **C692 ＋ C694**）；C694 的九组变 false、只源码锚仍 true ⇒ 「只丢归属、不改伤害」 | 按 `sha256 A96E3D2A…E77D` / 1,362,193 B / CRLF 0 逐位还原 ⇒ **690 全绿** |
| **B 数据侧** | `forChr: ["{effOwner}"]` → `["{evChr}"]`（= 旧口径的误发） | `test-engine` **失败 2 项**（C692 ＋ C694）＋ `baseline-run` **1235/1237**，红的两张正是 `穗穗@c3.ssEffDmgOn` / `ssEffDmgOff`（守岸人白吃 +50%） | 按 `sha256 B3E28D83…D787` / 855,761 B / CRLF **9,419** 逐字节还原 ⇒ **690 ＋ 1237/1237 复绿** |

> **结论**：这条机制的**风险方向**（误归当前事件角色）被**卡网**抓住；**正确方向**（归施加者）在旧轴上不产生数字 ⇒ 成对轴会两臂恒等（**D205 禁止的假闸**），所以**不加新卡**（轴卡仍 411），牙齿落在 **C694 十组 ＋ C692 ③**。

---

## 11. 卡网 / 登记 / 边界

* **卡网：不加新卡**（轴卡仍 **411**、`baseline-run` 仍 **1237**）—— 理由见 §10 分工声明；98 §67/§68 已登记。
* `DATA_APPROX` **+0 / −0**（仍 **28 / wired 13**）：`suisui_field` **收窄到只剩一句**（C2 第三句「队伍中登场角色不处于山河水境内时该暴击伤害提升效果暂时失效」—— 需要位置/离场语义，引擎没有；**不删**，`wired:false` 仍是登记项）。
* **无新增 J**。
* 边界（沿用 lane，照实）：① 多来源叠层（≥2 人各叠一部分）⇒ 归属不明 ⇒ **不触发并登记**（原文没给份额口径，不猜；方向 = 可能低估）；② 引爆 / 主动结算的归属仍取「本事件施放者」；③ 没有账本的层数（`seed.targetState`、`_doBurst.remove` 重建后剩余、任何绕过 `stackAdd`/`_applyTargetStep` 的直接写层）⇒ 归属不明（fail-closed，只登记不猜）；④ DOT 那一跳的**伤害数值**仍按合层层数算（本批只改归属）；⑤ 同一 id 三条 C2 触发源共用一扇窗、复触发**覆盖**（C692 边界 ③）；⑥ `take` 只认 `hit` 档（C693 已登记）。
* `ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist。

---

## 12. 交付边界

* **未推送**（仓库无远程）；**未夹带** `_export/` 与 `ui-v2.zip`（两者是既有未跟踪项，`git status` 里始终只有它们）。
* 提交一律**显式路径**：`_memory/WORKLOG.md`、`_scripts/baseline/cards`、`_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md`、`_work/dotowner-integration.md`（`_work/` 被 gitignore，需 `-f`）等。
* 材料：报告 `_work\dotowner-integration.md`；闸明细 `_work\verify\dotowner-final\*`、`.jxai\tmp\dotowner\*`；lane 报告 `_work\parallel-lane-dotowner.md`；98 号 **§68**（lane 已占 §67）；112 号 **§7.157**。