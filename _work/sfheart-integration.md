# sfheart 唯一集成 —— **sf（C687 · 穗穗【山河水境】30 秒场地接真 ＋ 旧轴补零伤 `r1`）＋ heart（C688 · 心【敕令】自动消费 ＋ 飞阙真实命中 ＋ `DATA_DUET` 遗留映射修正）** 逐层合入 ＋ 全量重生成 ＋ 两档验收

- 工作区：`C:\002START\鸣潮伤害模拟器2`｜主库起点 **`f62fb7a`**（`docs(audit): 补记 count-final 两档验收`）
- lane：`C:\002START\ww-parallel\lane-sf`（`parallel/sf` @ **`3d414a3`**，C687）｜`C:\002START\ww-parallel\lane-heart`（`parallel/heart` @ **`c325bd1`**，C688）
- 派单：数字助理 **2026-12-06 03:51**（sfheart 唯一集成会话）
- 边界：**不构建** `ui-v2/dist`、不夹带 `_export/` 与 `ui-v2.zip`、仓库无远程**未推送**；**`r02` 倍率待办已于 2026-12-06 核销：11.37 正确，20.74 为 `skillInfo.array` 第 20 行误读**（生产件 0 改动）

---

## 0. 结论先行

| 项 | 结论 |
|---|---|
| **合入方式** | 两 lane 的**父提交都是主库 HEAD `f62fb7a`**（`git fetch <路径>` 后逐层 cherry-pick）。sf 共 5 笔（认领 1 ＋ 实现 1 ＋ docs 3）：**跳过认领笔**（只加一行 WORKLOG），pick 实现与 3 笔 docs；heart 单笔全 pick |
| **提交** | `ed1af96`（认领）→ **`1fb0ecf`**（sf C687，26 文件 **+2748 −591**，**0 冲突**）→ `72e05d7`＋`9ac6a7b`＋`75e1252`（sf docs/报告/复跑读数，其中 1 笔 **1 冲突** = `WORKLOG`）→ **`902e6ed`**（heart C688，17 文件 **+2806 −34**，**3 处冲突**）→ **`516195a`**（全量重生成：405 轴 / 60 卡仅戳记，62 文件 **+289 −344**）→ 末位 docs |
| **C 编号** | **C687 / C688 一字未改**；本会话不新增 C |
| **逐层五闸** | L1（sf）：`test-engine` **683**｜`baseline-run` **1224/1224 · 漂移 0/0 · exempt 1**（闸0 60/**398**/296/181/288/1、文件面 458、闸1b 三处逐字、闸2 19/19）｜`schema-check` **H=0 · W73（S3 72 / S4 1）**｜`phase-fields` **455 rules · 24 档位 · 44 字段 · 踩点 0**｜`migrate-fingerprint` **4233 行 · 自比差 0**　L2（heart）：`test-engine` **684**｜`baseline-run` **1231/1231**（闸0 60/**405**/296/181/288/1、文件面 465、输出轴 401/预设 4、闸2 19/19）｜`schema-check` **H=0 · W73**｜`phase-fields` **457 rules · 24 · 44 · 0**｜指纹 **4233 · 0** |
| **冲突** | **4 处（1 ＋ 3）全部按语义解**：`WORKLOG`（两行全留）｜`_scripts/fingerprint/evcov-pre.json`（**重录 9 vs 6 ⇒ 10 段**：穗穗 4 ＋ 心/同奏/@6）｜`test-engine.mjs` 三段（①C672④ 重录条数 **9/6 ⇒ 10**；②C678④ 同；③尾块 **C687 → C688** 两段都留）。生成件 `manifest.json` / `manual-checklist.md` 取 ours 后**全量重生成**。自动合并的 `baseline-gen.mjs` / `data\机制-状态.js` / `schema-check.mjs` / `鸣潮伤害模拟器.html` / `cards\*.json` 逐处核过 |
| **全量重生成** | 60 / 296 / 181 / 288 / **405 轴**（输出轴 401 ＋ 预设 4）；**62 文件 +289 −344 = 60 卡（仅 `generatedAt` ＋ `engine.git/htmlSha`）＋ `manifest.json` ＋ `manual-checklist.md`**；**405 张轴卡逐字节不变**（sf 4 张 ＋ heart 7 张新卡随 lane 字节入场）；**60 卡去戳记 0 内容差异**（脚本逐卡核）；`relock.oldValues` **0 条**、`history` 10 条（新条带 reason）；四条 KPI **一位未动**：1,091,341 / 2,319,469 / 5,495,161 / 3,761,131 |
| **指纹归因（vs `wave7` 236 段 / 4229 行 / 27 事件）** | 段级：**231 段逐字相同 / 5 段变化** —— ①**穗穗 4 条链各多 1 条零伤 `r1` 行**（18 → 19 行，**每轴累计逐位相同**，按 `sid` 对齐后逐行 `dmg`/`buffIds` **0 差**）；②**心（同奏）· 链 6 第 22 行 `谐1`** 的 `buffIds` 少 `xin_c4_elem`（**纯账本**，累计逐位相同，已由 `heart-c688-intent.json` 登记）。**全库 236 段累计合计逐位相同**（58,446,595.27203266 = 同值）。工具原始口径（按行序对齐）**差异 73 行 / 硬失败 76**＝插入行造成的整段位移，**不是数字漂移**；加 `--intent-diff` 后 **登记 1 / 未登记 72** |
| **新档** | `_backup\sfheart\post\fp-archive-sfheart.json`（tag **`sfheart`**、git `516195a`、**60 角色 / 236 段 / 4233 行 / 事件 27**、2,735,882 B），**自比差 0 / 硬失败 0** |
| **九闸** | `verify-all --tag sfheart-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.4s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1231/1231**·闸0 ✓·闸2 19/19｜test-engine **684**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9） |
| **受限令牌档** | 子会话 **`a19804ceb254c00fea`**（`workspace-write`，工作区 = 项目根，**HEAD `4b45cc2` 跑前=跑后**）串行四闸 exit 0 —— **684 / `1231/1231·漂移 0/0·exempt 1`（闸0 60/405（输出轴 401 ＋ 预设 4）/296/181/288/1、闸1b 逐字、闸2 19/19）/ `结论：结构契约通过` H=0 W73 / `236 段·4233 行·事件 27·差 0·硬失败 0`**；**29 件受测件 sha256+字节 0 项不一致**；**3 条 EPERM 子判据跳过**（`C454` CLI / `C672` ④ / `C678` ④，跳过 ≠ 通过，完全访问档已真跑） |
| **登记** | `DATA_APPROX` **+0 / −0**（仍 **28 / wired 13**，`suisui_field` 为**收窄**非删除）；**无新增 J**；heart 未写 112/98（避免撞号）⇒ 集成统一落号：112 **§7.151 / §7.152**、98 **§59 / §60**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、未构建 dist |

---

## 1. 起点与两 lane 核验

| 项 | sf | heart |
|---|---|---|
| 克隆 | `C:\002START\ww-parallel\lane-sf` | `C:\002START\ww-parallel\lane-heart` |
| 分支 / HEAD | `parallel/sf` / `3d414a3` | `parallel/heart` / `c325bd1` |
| 父提交 | `f62fb7a`（= 主库 HEAD） | `f62fb7a`（= 主库 HEAD） |
| 提交链 | `2083193`(认领) → `716360b`(C687) → `42c6349`(docs 98/112/MEMORY) → `acdc14c`(报告) → `3d414a3`(复跑读数) | `c325bd1`（实现 ＋ 报告一笔） |
| 内容 | `角色-技能.js` 补零伤 `r1`【康衢之谣】＋ `机制-状态.js` 的 `DATA_FIELDS['山河水境']`(30s) 与两条场地门 ＋ `ss_shanhe_er_dmg` 的 `gate` ＋ `baseline-gen` 6 处补 `r1`/4 张新卡 ＋ `migrate-fingerprint` 指纹轴补 `r1` ＋ `evcov-pre` 重录 4 段 ＋ C687；**引擎 HTML 0 行** | 引擎 **+170 −8**（`Mech.stateSet` ＋ 通用「资源自动消费」执行器六函数 ＋ 主循环两处接线 ＋ 8 处 `consumeTick` 隔离）＋ `机制-状态.js` 心 六条 `res`/`autoConsume`/两条规则/`DATA_DUET` 修正 ＋ `schema-check` S5 ＋ `baseline-gen` 7 张成对轴 ＋ C688 |

`git status --short` 起点与终点都只有两个长期未跟踪项：`_export/`、`ui-v2.zip`（全程未 `add`）。

---

## 2. 逐层五闸（同一棵树，逐条原文）

| 闸 | L1 · sf（C687） | L2 · heart（C688，**已含 L2 全量重生成**） |
|---|---|---|
| `test-engine` | **683 项全部通过**（682 → 683，`+C687`；改口的 7 条只是**夹具**补 `r1` 前置、5 条计数跟到 1351/451/127） | **684 项全部通过**（683 → 684，`+C688`；改口 C69/C289/C378/C386/C392 的同奏来源 `r01`→`转相`、C357 res 6→12 / rules 23→25、C672/C678 重录 5→6——本层再并到 10） |
| `baseline-run` | **1224/1224 · 漂移 0/0 · exempt 1**；闸0 **60 / 398 / 296 / 181 / 288 / 1**，文件面 **458**；闸1b 三处逐字（1,091,341 / 2,319,469）；闸2 **19/19** | **1231/1231 · 漂移 0/0 · exempt 1**；闸0 **60 / 405（输出轴 401 ＋ 预设 4）/ 296 / 181 / 288 / 1**，文件面 **465**；闸1b 三处逐字；闸2 **19/19** |
| `schema-check` | **结论：结构契约通过**，**H=0 · W=73（S3 72 / S4 1）** —— 未新增告警 | 同左（heart 新增的 S5 `autoConsume` 六条形状契约未新增 H/W） |
| `phase-fields` | **PASS · 踩点 0**：**455 条 rules**（通用块 14 条 / 7 块）／ 53 角色 ／ **24 档位** ／ 44 字段 | **PASS · 踩点 0**：**457 条 rules**（+2 = 敕令的「转相授予」「down 清层」）／ 24 档位 ／ 44 字段 |
| `migrate-fingerprint` | **4233 行 · 差异 0 · 硬失败 0**（自比） | **4233 行 · 差异 0 · 硬失败 0**（自比） |
| 四条 KPI | 1,091,341 / 2,319,469 / 5,495,161 / 3,761,131 —— **一位未动** | 同左，**一位未动** |

> L2 的 `baseline-run` / `schema-check` / `phase-fields` / 指纹 是在**全量重生成之后**跑的（重生成只改戳记与新卡，见 §4）。

---

## 3. 冲突 4 处（按语义解，判据一律不放宽）

| # | 文件 | 冲突形状 | 解法 |
|---|---|---|---|
| 1 | `_memory/WORKLOG.md` | sf docs 笔：本表的「进行中」首行（集成认领）vs lane 的「✅ 完」行 | **两行全留**：集成认领在上、lane 完成行在下（与既有表序一致） |
| 2 | `_scripts/fingerprint/evcov-pre.json` | `rebaselined` 末位追加：sf **+4**（穗穗 4 链，`rows 18 → 19`）vs heart **+1**（心/同奏/@6） | **合成 10 段**（5 原有 ＋ 4 穗穗 ＋ 1 心）；`axes` 里 `心/同奏/6` 的 `fp` 取 heart 的 **`942dfb3e → c9baade9`**（sf 未动这条，heart 的 `cum 971891.1255283912` / `rows 22` 逐位不变），穗穗 4 条的 `fp/rows` 取 sf 的 **`19` 行**。逐项 `JSON.parse` 校验通过 |
| 3 | `_scripts/test-engine.mjs` | 三段：①C672④ 注释＋`rebaselined.length === 9` vs `=== 6`；②C678④ 同（9 vs 6）；③尾块 C687（201 行）vs C688（181 行） | ①② **合并成 `=== 10`**（注释写清 9＋1 的来源与「其余 **224** 段严格相等」）；③ **C687 → C688 两段都留**（`node --check` exit 0，684 = 682 + 1 + 1 实证） |
| 4 | `_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md` | 两 lane 各自生成件 | 取 **ours（sf 版）** 作起点，随后 `baseline-gen --relock=verified --reason=…` **全量重生成**（checklist 由 `baseline-run` 重写抬头） |

**自动合并（逐处核过，语义无冲突）**

| 文件 | 核过什么 |
|---|---|
| `_scripts/baseline-gen.mjs` | sf：穗穗 `rotation.rows`/`rotation.extra`（4 张）/`comps[].axis`（2 条）补 `r1` ＋ 4 张新卡；heart：7 张敕令成对轴 ＋ `comp/心~卡卡罗/延1/duetSwitch` 的 `r01@2 → 转相@2`；两侧互不遮挡 |
| `data\机制-状态.js` | sf：`DATA_FIELDS['山河水境']`（`dur:30`/`open.skill:"r1"`/`expire`/**无 `close`**）＋ C2 与 `effectNotice` 两条规则**各** `if:"field.山河水境.open"`；heart：心 六条 `res` ＋ `autoConsume` 七键 ＋ 两条规则 ＋ `DATA_DUET.chars.心.gainCond = ["转相"]`；两处都 `node --check` 过 |
| `_scripts/schema-check.mjs` | heart 的 S5 `autoConsume` 段（sf 未碰此文件的该段） |
| `鸣潮伤害模拟器.html` | heart 引擎 8 处（`Mech.stateSet` / `_consumeSpecs` / `_consumeArm` / `_consumeTick` / `_consumeExpire` / `_consumePush` / 主循环两处 / 8 处 `consumeTick` 隔离）；sf **0 行** ⇒ 无叠加 |
| `cards\{心,锁暝}.json` | lane 侧生成件，随后被全量重生成覆盖（去戳记 0 内容差异） |

---

## 4. 全量重生成（`baseline-gen --relock=verified --reason=…`）

| 项 | 读数 |
|---|---|
| 计数 | **60 角色 / 296 单技能 / 181 对比 / 288 注入 / exempt 1 / 405 轴**（输出轴 401 ＋ 预设 4；sf +4、heart +7） |
| 变化面 | **62 文件 +289 −344** = **60 卡（仅 `generatedAt` / `engine.git 902e6ed` / `engine.htmlSha 9b0244bd…2fa1`）** ＋ `manifest.json` ＋ `manual-checklist.md` |
| 轴卡 | **405 张逐字节不变**（含 sf 4 张与 heart 7 张新卡：`ssFieldOn/Off/Expire/Refresh`、`chilingOn/Off/Stop/Down/Expire/NoSelf/Dense`） |
| 卡内容 | 60 卡**去掉戳记后 0 内容差异**（脚本逐卡 `json` 比对），戳记 `htmlSha` 全部指向新引擎 |
| 重锁 | `relock.mode = verified`、`reason` = 本批人话、`oldValues` **0 条**、`history` 10 条（新条在 `history[0]`，带 reason） |
| 四条 KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜`plan_zanfei_50s_ref` **5,495,161**｜`plan_jin_60s_ref` **3,761,131** —— **一位未动** |

> 交接链：heart lane 的生成件带的是「lane 自己的引擎戳记」，与本树不同 ⇒ 本步只刷新戳记，**没有一条既有轴卡的数字变动**（`oldValues` 0 条即证据）。

---

## 5. 指纹归因（vs `wave7`）＋ 新档

**段级归因（脚本按 `(角色, 轴, 模态, 链号)` 对齐比 `fp/cum/rows/events`，逐行按 `sid` 对齐比 `dmg/mult/types/castTypes/buffIds/buffs`）**

| 段 | 变化 | 证据 |
|---|---|---|
| **231 / 236 段** | **逐字相同** | `fp` 与 `cum` 全等 |
| **穗穗 ×4（链 0/1/3/6）** | 18 → **19** 行，多 1 条 **`r1` 零伤行**（`t=0`） | **每轴累计逐位相同**（128032.68996780316 / 128032.68996780316 / 128249.42889508654 / 189920.07380757044）；按 `sid` 对齐后**逐行 `dmg` 0 差 / `buffIds` 0 差** |
| **心（同奏）· 链 6** | 22 行不增不减 | 第 22 行 `t=20 谐1` 的 `buffIds` **少 `xin_c4_elem`**（`r01@19` 不再凭空给【同奏】⇒ C4 的「获得同奏 → 全队全属性 +20%/30s」门槛不成立）；该行 `dmg` 两侧相同、该轴累计 `971891.1255283912` **逐位相同**（`谐1` 是处决固定伤害、不吃增伤区）⇒ **纯账本** |
| **全库累计** | `58,446,595.27203266 → 58,446,595.27203266`（**差 0.0**） | 236 段 |

**工具原始口径（按行序对齐）如实记**：`差异行 73 / 硬失败 76`（= 4 链 × 18 行的整体位移 ＋ 每轴「行数不同」1 条 ＋ 心 1 行账本）；加 `--intent-diff _scripts\fingerprint\heart-c688-intent.json` 后 **登记 1 / 未登记 72**。**插入行场景下「全库按行序严格相等」做不到也不该做到**（sf lane 同口径），所以本批的 0 漂移证据是 ①每轴累计逐位相同 ②按 `sid` 对齐后逐行 `dmg`/`buffIds` 0 差 ③`baseline-run` 1231/1231 与四条 KPI 逐位不变。

**新档**：`_backup\sfheart\post\fp-archive-sfheart.json` —— `schema ww-fp-archive/1`、tag **`sfheart`**、git **`516195a`**、`htmlSha 9b0244bd…2fa1`、**60 角色 / 236 段 / 4233 行 / 事件 27**、**2,735,882 B**；`--vs-archive` **自比 0 差 / 硬失败 0**。守门：**C687 七组 ＋ C688 十三组 ＋ 11 张成对轴**（`ssFieldOn↔Off`、`ssFieldExpire`、`ssFieldRefresh`、`chilingOn↔Off`、`chilingStop/Down/Expire/NoSelf/Dense`）。

---

## 6. 九闸（`verify-all --tag sfheart-final --vs-archive <新档>`）

```
[PASS] fingerprint          4233 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1231/1231 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          684 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）→ 见 §7
[PASS] schema-check         H=0｜W 73（S3 72 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜耗时 60.4s
```

明细：`_work\verify\sfheart-final\*.log`。

**交付 HEAD 复跑**（回填受限令牌档读数后的 docs 提交，HEAD **`b3edd69`**）`--tag sfheart-final-head --vs-archive <同一新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 81.0s**，逐项读数逐字相同（指纹 4233/差 0｜vs-archive 差 0｜baseline 1231/1231·闸0 ✓·闸2 19/19｜test-engine 684｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只剩两个未跟踪项（`_export/`、`ui-v2.zip`），**受测件 0 变动** ⇒ 不另复跑。明细 `_work\verify\sfheart-final-head\*.log`。

---

## 7. 受限令牌档（`workspace-write` 子会话，串行四闸 ＋ 受测件哈希）

子会话 **`a19804ceb254c00fea`**（`workspace-write`，工作区 = 项目根，**HEAD `4b45cc2` 跑前 = 跑后**）。日志：`.jxai\tmp\sfheart\sandbox\*`。

| 闸 | exit | 末行 / 关键行（逐字） |
|---|---|---|
| `test-engine` | **0** | **`全部通过 (684 项)`**，**FAIL 行 0** |
| `baseline-run` | **0** | `汇总：1231/1231 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 9533 ms` ／ `结论：✓ 全绿（退出码 0）`；闸0 `60 角色卡 / 405 轴卡（其中输出轴 401 / 预设方案 4） / 单技能 296 / 对比 181 / 注入 288 / exempt 1 —— 与 manifest.counts 六项逐项相等`、**文件面 465**；闸1b `✓ 三处逐字相等`（1,091,341 / 2,319,469）；闸2 **19/19 全被抓到**；闸1c verified 140（既有 ⚠「人工登记 0 ＋ v443 前自动升格 140」） |
| `schema-check` | **0** | `结论：结构契约通过`；**H 合计 0 ／ W 合计 73**（S3 H0/W72、S4 H0/W1，S0/S0b/S1/S2/S5 全 0） |
| `migrate-fingerprint --vs-archive _backup\sfheart\post\fp-archive-sfheart.json` | **0** | `结果：60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`；`合计：命中 4233 行 ｜ 差异 0 行`；存档标记 `tag sfheart ｜ git 516195a` |

- **EPERM 跳过（3 条，均为条目内子判据、条目本身 PASS）**：`C454` verified 只能人工置位的 **CLI 子判据**、`C672` **④旧轴**、`C678` **④指纹** —— `spawnSync 被拒：EPERM`（`C672`/`C678` 均带 `牙齿探针=true`）。**跳过 ≠ 通过**，同一批判据已在完全访问档真跑（§2/§6）。全日志只有这 3 处 EPERM，**无新增跳过点**。
- **跑前 = 跑后**：`git rev-parse HEAD` 均为 `4b45cc291d611ec3d9e27e4b177e6190680b20dc`；`git status --short` 均为 `?? _export/` 与 `?? ui-v2.zip`（`.jxai\` 被忽略）。
- **受测件哈希（29 件 = 18 基础件 ＋ 4 张穗穗新卡 ＋ 7 张心新卡）**：逐件 `sha256 + bytes` 跑前/跑后比对 ⇒ **changed 0 / missing 0 / added 0（0 项不一致）**。基础 18 件为 `鸣潮伤害模拟器.html`、`data\{角色-技能,机制-状态,增益-BUFFS,机制-修正,方案-预设,枚举-效应}.js`、`_scripts\{test-engine,baseline-run,schema-check,migrate-fingerprint,baseline-gen,phase-fields,verify-all}.mjs`、`_scripts\baseline\manifest.json`、`_scripts\baseline\report\manual-checklist.md`、`_scripts\fingerprint\{evcov-pre,heart-c688-intent}.json`。

---

## 8. 文档回写与登记

| 处 | 落点 |
|---|---|
| `AGENTS.md` | 顶部新增「最新进度（sfheart 集成 · C687 ＋ C688）」 |
| `_memory\MEMORY.md` | 两条：**parallel/heart 结案（C688）** ＋ **sfheart 集成**（sf lane 的条目已在 lane 提交里入场） |
| `_memory\WORKLOG.md` | 本会话认领行 → **✅ 完**（带结果摘要） |
| `机制交流\112-机制层完善_待你评判.md` | heart **§7.151**、集成 **§7.152**（sf 已占 §7.150；heart 未写、不撞号） |
| `机制交流\98-近似机制清单.md` | heart **§59**、集成 **§60**（sf 已占 §58） |
| 已销账 | `r02` 倍率历史待办已核销：`1311.json` `skillInfo[飞阙伤害].array` **第 10 行（index 9）= 11.37% = Lv10**，**第 20 行 = 20.74%**；生产件 `r02.mult = 11.37` 正确，0 改动（详见 `_work\r02-integration.md`） |

---

## 9. 边界（照实登记）

1. **旧轴迁移 = 推荐 A**（Wu 2026-12-06 授权）：给旧官方穗穗轴与指纹轴**补零伤 `r1`**【康衢之谣】保数 —— 账本上多 1 条 `dmg=0` 命中行是**唯一**形状变化；**没有**「按无场地真值重锁下降」这条支线。
2. **`DATA_FIELDS` 的时序**：`fieldStep` 跑在 `TL.triggerBuffs` 之前 ⇒ 展开那一拍自己就吃到门；到期判据是 `t > until`（**含等**：`t=30` 仍在窗内）。若将来在**事件档**读场地，必须补 `t <= until`（`_fireEvent` 不推进 `fieldStep`）——已写在规则注释里。心的 `autoConsume` **不读场地**，与本条无交叉。
3. **穗穗仍挂（不猜）**：延奏【翾舞】「每隔一定时间」缺时长｜【烟岚】攻击窗缺「消耗效应」事件源｜「**或造成对应异常效应伤害后**」触发源（只认「附加」）｜「**消耗【虚湮效应】层数 → 湮灭无视防御 6% / 无视抗性 12%**」（引擎无「消耗层数」事件源，且属防御/抗性穿透而非上限机制）。`DATA_APPROX.suisui_field` **收窄**（条数仍 28 / wired 13）。
4. **心 敕令的「在场角色」判据** = 手写轴行（与 `_onfieldNow` 同口径），**派生命中（`auto`）不算** ⇒ 与原文「队伍中**在场**角色造成伤害后」一致；将来若出现「后台角色也能触发」的原文要另立口径。
5. **固定秒桶的可见性**：`bucket=1` 时「同桶第二发不刷新」在 1 秒粒度的消费上**行为面结构性不可见**（同桶的 `t+3` 永远落同一整秒区间）；它在诊断面可见（`chilingGainSec`），行为面由 C688 ④ 的「同桶 == 单发、跨桶 +1 道」表述，**不夸大**。
6. **`chiling*` 六条 `res` 不上面板**：经典页与 `ui-v2` 都不直接渲染 `runSimulation().mech`（只做诊断/测试读口）。
7. **飞阙倍率历史待办已核销**：当时把 `1311.json` `skillInfo[飞阙伤害].array` 第 20 行 **20.74%** 误当 Lv10；2026-12-06 `parallel/r02` 核实**第 10 行（index 9）= 11.37% 才是 Lv10**，生产件 `r02.mult` 一直 **11.37** 正确，**不改数、不重锁**（详见 `_work\r02-integration.md`）。
8. **不推送**：仓库无远程（`git remote -v` 空），全程未 `add` `_export/` 与 `ui-v2.zip`；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist。
9. **文档撞号**：heart lane 故意不写 112/98（避免与 sf 撞号），本会话统一落号（§8）。

---

## 10. 材料与提交

| 项 | 内容 |
|---|---|
| 报告 | 本文件 `_work\sfheart-integration.md` |
| 明细日志 | `.jxai\tmp\sfheart\{L1,L2,fp}\*.log`、`_work\verify\sfheart-final\*.log` |
| 指纹档 | `_backup\sfheart\post\fp-archive-sfheart.json`（tag `sfheart`，git `516195a`） |
| 新卡（11） | `_scripts\baseline\rotations\`：穗穗 `ssFieldOn/Off/Expire/Refresh`；心 `chilingOn/Off/Stop/Down/Expire/NoSelf/Dense` |
| 提交 | `ed1af96`（认领）｜`1fb0ecf`（sf C687）｜`72e05d7`＋`9ac6a7b`＋`75e1252`（sf docs/报告）｜`902e6ed`（heart C688）｜`516195a`（全量重生成）｜末位 docs |
| 未夹带 | `_export/`、`ui-v2.zip`、`ui-v2/dist` |