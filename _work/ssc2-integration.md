# ssc2 集成报告 · `parallel/ssc2`（C692 穗穗 C2 两个触发源）合入主库 ＋ 全量重生成 ＋ 两档验收

> 会话：本工作区**唯一集成会话**（数字助理 2026-12-06 07:41 派发 —— **穗穗 C2 两个触发源集成**）。
> 主库起点 **`802f341b`**；lane 克隆 `C:\002START\ww-parallel\lane-ssc2`、分支 **`parallel/ssc2`**、提交 **`545701c`**。
> 派单口径：**不得改**秧秧 take 原语；**暂不构建** `ui-v2/dist`、**不推送**；不夹带 `_export/` 与 `ui-v2.zip`。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **合入形态** | lane 六笔（认领 → C692 → docs → lane 报告 → 报告补两笔），**merge-base = `bd9e23d`**；主库其后一笔 `802f341` 只动 `ui-v2` 三文件、`_work/ui-ssvoid-dist.md` 与 WORKLOG。`git fetch <路径>` ＋ 逐笔 cherry-pick（跳过只加 WORKLOG 的认领笔）⇒ **唯一冲突 = `_memory/WORKLOG.md` 表首**，按语义解 = 认领行 / ui-ssvoid-dist 行 / lane 完成行**三行全留**（并清掉冲突标记）；其余全部自动合并 |
| **C692 一字未改** | 四个生产件（`鸣潮伤害模拟器.html` / `data\机制-状态.js` / `_scripts\test-engine.mjs` / `机制交流\98-近似机制清单.md`）与 lane **逐字节相同**（`git diff` 空）；`_memory\MEMORY.md`、`_work\parallel-lane-ssc2.md` 亦然；本会话**不新增 C** |
| **引擎 +22 −7** | 唯一引擎改动 = `pushEff` 第 5 参 `src`（缺省 `"pushEff"`，**只有 `TL.dotStep` 记账点传 `"dotStep"`**）＋ `_noteEffDamage` 归并键带 `src` ＋ 派发器 env 的 `effSrc` ＋ `_fn` 声明；`htmlSha f8d5d204…30fa4fab`（1,343,660 B / CRLF 0，与 lane 同值）；`pushEff` 其余 9 个调用点一字未动，**C690 的「上限 +3」口径不看 `src`** |
| **终态五闸** | `test-engine` **688**（687 → 688 只 +C692）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**｜`schema-check` **H=0 · W73（S3 72 / S4 1，未新增）**｜`phase-fields` **462 rules · 26 档位 · 44 字段 · 踩点 0**｜指纹 `--vs-archive`（ssvoid 档）**4233 行 · 差异 0** |
| **旧读数** | 四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；轴卡仍 **409**；`DATA_APPROX` 仍 **28 / wired 13**（`suisui_field` **再收窄**，非删除） |
| **九闸** | `verify-all --tag ssc2-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.9s** |
| **新档** | `_backup\ssc2\post\fp-archive-ssc2.json`（tag **`ssc2`**、git `b539276`、**60 角色 / 236 段 / 4233 行 / 事件 27**、2,735,879 B）；★ `axes` 与 ssvoid 档**逐字节相同**，唯一顶层差异 = `htmlSha`（本批引擎 +22 −7） |
| **卡网** | **未加**成对轴（轴卡仍 409）：`ssC2Src=1/0` 在每张既有轴上逐位相同 ⇒ 假闸（D205）；判据全落 **C692 十组** |
| **未做** | 不构建 dist、不跑 UI 测试（`ui-v2` 0 行改动）、不推送；DOT 逐角色归属账与秧秧·玄翎 `e01` take 原语登记为**下一批入口** |

---

## 1. 合入过程

### 1.1 fetch 与分叉核实

```
主库 HEAD（起点） : 802f341b827db67cd47b1d2c9838cf418b50e2bd
lane HEAD         : 545701ca0289319eebd342d8f85cf17e35e0b6b7  （parallel/ssc2）
git merge-base    : bd9e23de82d886792e4050ae943538abb10d07af  （= 主库 ssvoid 集成后的 HEAD）
lane 提交数        : 6（4bebea6 认领 → f9a8755 C692 → a0478b9 docs → 0fe5576 lane 报告 → 87294ed → 545701c）
主库其后          : 1 笔 802f341（ui-v2 三文件 ＋ _work/ui-ssvoid-dist.md ＋ WORKLOG 一行）
```

⇒ `git fetch 'C:\002START\ww-parallel\lane-ssc2' 'parallel/ssc2:parallel/ssc2-lane'` 后**逐笔 cherry-pick**；lane 的认领笔（只加 WORKLOG 一行）**跳过**，由本会话自己的认领行代替。

### 1.2 cherry-pick 清单

| # | lane 提交 | 合入后 | 文件 | 冲突 |
|---|---|---|---|---|
| 1 | （本会话）认领 | `209dc60` | `_memory/WORKLOG.md` +1 | — |
| 2 | `f9a8755` C692 实现 | **`e593aba`** | 4 文件 **+425 −35** | **0** |
| 3 | `a0478b9` docs | **`0ec4f5e`** | 2 文件 +3 −0 | **1 = WORKLOG**（三行全留） |
| 4 | `0fe5576` lane 报告 | `9cd89a2` | `_work/parallel-lane-ssc2.md` 172 行 | 0 |
| 5 | `87294ed` pre 档路径 | `8ed7a44` | 同报告 1 行 | 0 |
| 6 | `545701c` 复跑读数 | `92d7f38` | 同报告 4 行 | 0 |

`node --check` 两个被改脚本（`_scripts\test-engine.mjs` / `data\机制-状态.js`）**全 exit 0**；`git status --short` 在每笔之后都只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）。

### 1.3 合入后逐项核对

| 核对 | 结果 |
|---|---|
| C692 四文件 vs lane | `git diff --stat parallel/ssc2-lane HEAD -- <四文件>` ⇒ **空**（逐字节相同） |
| MEMORY / lane 报告 vs lane | 同上，**空** |
| 合并树 vs lane 全量 | `git diff --name-status parallel/ssc2-lane HEAD` ⇒ 只有主库侧既有的 5 项：`M _memory/WORKLOG.md`（认领行）、`A _work/ui-ssvoid-dist.md`、`M ui-v2/{build/factorySource.js,src/rotation/importAxisCard.js,tests/importAxisCard.test.js}`（均来自 `802f341`，与 ssc2 无关） |
| 行尾 | `鸣潮伤害模拟器.html` CRLF **0** / 1,343,660 B；`data\机制-状态.js` CRLF **9,374** / 850,422 B；`_scripts\test-engine.mjs` CRLF **0** / 3,647,367 B —— 与 lane 报告逐位一致，**无行尾事故** |

---

## 2. C692 改了什么（引擎 +22 −7）

| 文件 | 改动 | 说明 |
|---|---|---|
| `data\机制-状态.js` | **+2 条规则**（+109 −12） | `DATA_STATES.穗穗.rules`：`on:"effectDamage"`（造成对应异常效应伤害后）紧随「附加」那条；`on:"effectConsume"`（消耗目标【虚湮效应】层数）紧随「消耗虚湮 → 湮灭穿透」那条。两条与「附加」那条**同一个 `ss_c2_cdm`**（`zone:"cdm"` / `0.50` / `dur:30` / `scope:"team"` / `chainMin:2` / `anyChr`，`name` 逐字同）⇒ 同 id 刷新（原文「触发以下效果后」＋「无法叠加」）；归属 `["{evChr}"]` / `["{consumeBy}"]`；**都不标 `thisHit`**（触发那一拍自己的命中不吃，与「附加」那条实测同构） |
| 同上 | **+1 个轴级输入** | `ssC2Src`（`select`，`def:1` = 按原文接入 / `0` = 旧口径只认附加），原版面板由 `DATA_AXIS_FIELDS` 数据驱动自动出现 |
| 同上 | **登记项再收窄** | `DATA_APPROX.suisui_field` 改写为剩下两句（第三句离场失效 ＋ DOT 归属），条数仍 **28 / wired 13**，`wired:false` |
| `鸣潮伤害模拟器.html` | **+22 −7 行（唯一引擎改动）** | `pushEff(dmg, details, t, chr, src)` 第 5 参 `src`（缺省 `"pushEff"`，**只有 `TL.dotStep` 记账点传 `"dotStep"`**，其余 9 个调用点一字未动）；`_noteEffDamage` 归并键加 `src`；`Mech.effectDamage` 的 env 暴露 `effSrc`；`_fn` 声明 `effSrc=env.effSrc||''` |
| `_scripts\test-engine.mjs` | **+C692**（+258 −9） | 十组，见 §3 |
| `机制交流\98-近似机制清单.md` | +36 −7 | §0.2 第 22 行 ＋ §9.10 改写 ＋ 新增 **§64**（lane 落号） |

两条新规则（对拍「附加」那条）：

| # | on | when | if（逐字） | forChr | thisHit |
|---|---|---|---|---|---|
| 原有 | `hit` / `phase:"pre"` | `effAny:[5 种效应]` | `field.山河水境.open` | `["{effRecips}"]` | — |
| **新①** | `effectDamage` | `effect:[光噪/聚爆/霜渐/霜冻/风蚀/电磁]` | `field.山河水境.open && axisVal('ssC2Src') > 0 && effSrc !== 'dotStep'` | `["{evChr}"]` | false |
| **新②** | `effectConsume` | `effect:["虚湮效应"]` | `field.山河水境.open && axisVal('ssC2Src') > 0` | `["{consumeBy}"]` | false |

三条 buff 逐字同：`id:"ss_c2_cdm"` / `zone:"cdm"` / `value:0.50` / `dur:30` / `scope:"team"` / `who:"穗穗"` / `name:"穗穗2链·触发异常效应者爆伤+50%(30s)"`。

**归属取舍（本批核心判断，lane 结论照收）**：效应伤害路只认**有归属**的那一半 —— 引擎的 `pushEff` 记账在「本事件施放者」账上，DOT 周期跳伤没有「这一跳是谁附加的」账（98 §33.1 同一理由）⇒ 只加一个**只读**字段把 DOT 那一支标出来（`effSrc === "dotStep"`），数据侧排除。**代价 = DOT 为主的那一类仍低估**；收益 = 归属正确、旧轴 0 漂移、判据有牙（C692 ③ 反向臂）。

---

## 3. C692 十组（`test-engine` **688**）

| 组 | 判据 |
|---|---|
| ① 形状/源码锚 | `effectDamage` 共 2 条／`effectConsume` 共 3 条；三条 C2 规则同 id/zone/value/dur/scope/name ＋ `chainMin:2` ＋ `anyChr` ＋ **都不带 `thisHit`**；两条 `if` 逐字；开关 `ssC2Src = [select, def 1, 2 选项]`；引擎锚 5 条（签名 / `, "dotStep")` 恰好 1 处 / `noteEffDamage(..., src \|\| "pushEff")` / `effSrc=env.effSrc` / 归并键 `rec.src !== sc`） |
| ② 效应伤害路 | **摘掉「附加」规则隔离**后，穗穗 `a14`（附加即结算霜渐）仍开窗 `[1,31]`、归属 = 事件主体、`value 0.5`；触发拍 `has=false` / 下一击 `has=true`；`ssC2Src=0` ⇒ 0 条；效应伤害本体照旧（395.687） |
| ③ DOT 负向 ＋ 反向 | 夏空 `e1` 风蚀 DOT 逐跳进 `Mech.effectDamage` 但 `effSrc="dotStep"` ⇒ **0 条**；摘掉 `effSrc` 判据 ⇒ 立刻 1 条、归属 = 当前事件角色（**守岸人**） |
| ④ 消耗虚湮路 | 千咲 `e01` 的 `afterEffects` 夹具 `write:{targetClear:"虚湮效应"}` ⇒ 窗 `[2,32]`、归属**千咲**、触发拍 `has=false` / 下一击 `true`、同刻旁人（守岸人）`false`；开关关 0 条；无场地 0 条 |
| ⑤ 非效应/非虚湮负向 | 纯直伤轴 `a01/a02` ⇒ 0 条且 `effTotal=0`；消耗**光噪**（非虚湮）⇒ C2 0 条，**烟岚当探测器**证明消耗真发生 |
| ⑥ 30 秒含等 | consume@2 ⇒ `[2,32]`：`t=32.0` 带、`t=32.5` 不带 |
| ⑦ 刷新/无法叠加 | consume@2 与 @20 ⇒ 窗 `[20,50]`；同 id 仍 1 条、`value` 恒 0.5；`t=45/50.0` 带、`50.5` 不带 |
| ⑧ 归属/链门 | `forChr` 改穗穗 ⇒ 千咲那一击退回对照臂；1 链 ⇒ 0 条（`chainMin:2`） |
| ⑨ 反向（组内四发） | 摘两条新规则 ⇒ 0 条且与 `ssC2Src=0` 逐位相同；摘场地门 ⇒ 没开也开窗；全规则 + DOT 轴：账本仍归「附加」那一拍的夏空；还原后与基线臂逐位相同 |
| ⑩ 源码锚（文件级） | 同 ① 的引擎 5 条 |

**改口 5 处（判据一律不放宽）**：C416 轴级输入清单 +`ssC2Src`（并补 `defs.ssC2Src===1`）｜C687 `nRules 6→8`｜C690 ① 从「`effectDamage` 恰好 1 条」改成**按 buff id 认**（`sui_effcap_dyn` 在 effectDamage 上恰好 1 条 ＋ `edTotal===2`）｜C691 ① `ecTotal 2→3`（按 id 认穿透那条仍是 1 条）｜C692 新增。

**反向（文件级一发，lane 实测、本会话照收）**：`when.effect` 由「虚湮效应」改「电磁效应」⇒ `test-engine` **失败 1 项 / 共 688（唯一 C692）**，同一现场 `baseline-run` **仍 1235/1235 全绿** ⇒ **卡网结构性看不见、牙齿只在 C692**（D205）；按字节逐位还原（`6335f498…` / 850,422 B / CRLF 9,374）后复绿。

---

## 4. 合入态五闸（`e593aba`，重生成前）

| 闸 | 读数 | exit |
|---|---|---|
| `test-engine` | 末行 **`全部通过 (688 项)`**（C692 分组十项全 `true`） | 0 |
| `baseline-run` | **`1235/1235 通过 ｜ 权威漂移 0 条 ｜ 未核漂移 0 条 ｜ 不适用 1 条`**；闸0 `60 角色卡 / 409 轴卡（输出轴 405 / 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、文件面 **469**；闸1b **三处逐字相等**；闸1c **verified 140 张**；闸2 **19/19** | 0 |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**（W 仍 73 ⇒ 无新警告） | 0 |
| `phase-fields` | **`462 条 rules（通用块 14 条 / 7 个块）／53 个已声明角色／26 个档位／44 个字段`**、`踩点 0 条`、**`RESULT: PASS`**（460 → 462 = +本批 2 条） | 0 |
| 指纹 `--vs-archive`（ssvoid 档） | **`合计：命中 4233 行 ｜ 差异 0 行`**、`逐位等价` | 0 |

明细 `.jxai\tmp\ssc2-int\{te,br,sc,pf,fp}-merge.log`。

---

## 5. 全量重生成

命令：`node _scripts\baseline-gen.mjs --relock=verified --reason="ssc2 集成（C692 穗穗 C2 两个触发源，全量重生成，数值 0 变动）"`

| 项 | 读数 |
|---|---|
| 计数 | 60 / 296 / 181 / 288 / **409 轴**（`manifest.counts` 六项：panels 60 / cases 296 / comps 181 / units 288 / exempt 1 / rotations 409） |
| 变化面 | **61 文件 +252 −252** = **60 张角色卡仅戳记**（`generatedAt` / `engine.git` `92d7f38`）＋ `manifest.json` |
| 轴卡 | **409 张逐字节不变**（脚本逐文件 sha256：`rotation files changed: 0`） |
| 卡内容 | **60 卡去戳记后 0 内容差异**（脚本：去 `generatedAt` 与 `engine` 后逐卡 `==`） |
| `relock` | `oldValues` **0 条**、`history` 10 条（滚动；`history[0].reason` = 本批中文原文，`--reason=` 等号形式**一次到位**，无 ssvoid 那次 `--reason "…"` 空格事故）、`mode: verified` |
| 四条 KPI | **一位未动**：`plan_jin` 1,091,341｜`plan_zanfei` 2,319,469｜50s 5,495,161｜60s 3,761,131 |
| checklist | `_scripts\baseline\report\manual-checklist.md` 抬头随重生成刷新（基准生成时间 `2026-12-05T23:44:04.126Z`、引擎 `92d7f38`）⇒ 单独提交 `8a9ed31` |

---

## 6. 终态五闸（最终字节，重生成后）

| 闸 | 读数 |
|---|---|
| `test-engine` | **`全部通过 (688 项)`** |
| `baseline-run` | **`1235/1235 通过 ｜ 漂移 0/0 ｜ exempt 1`**；闸0 `60 / 409（输出轴 405 ＋ 预设 4）/ 296 / 181 / 288 / 1`、文件面 469；闸1b 三处逐字相等；闸2 19/19 |
| `schema-check` | **`H=0 ｜ W 73（S3 72 / S4 1）`**、`结论：结构契约通过` |
| `phase-fields` | **`462 条 rules`** / 26 档位 / 44 字段 / **踩点 0** / `RESULT: PASS` |
| 指纹（ssvoid 档） | **4233 行 · 差异 0** |

（终态读数取自 `verify-all` 明细 `_work\verify\ssc2-final\*.log`，与 §4 合入态逐项相同 —— 重生成只换戳记。）

---

## 7. 指纹归因与拍档

### 7.1 为什么「差异 0」

工具：`migrate-fingerprint --vs-archive _backup\ssvoid\post\fp-archive-ssvoid.json` ⇒ `命中 4233 行 ｜ 差异 0 行 ｜ 逐位等价`。

**不是漏跑，是条件不达（D396）**。可复验的三条事实（lane 已逐条实测，本会话按新档复验）：
1. 附加即结算的那一拍：`effectDamage` 路与「附加」路**同拍、同 id、同值（0.5）、同受益人** ⇒ 幂等；
2. DOT 周期跳伤的 `effSrc === "dotStep"` 被数据判据挡掉（C692 ③ 反向臂：摘掉它，风蚀 DOT 立刻把爆伤发给当前事件角色）；
3. 消耗虚湮路在生产数据里**没有消费者**（§63 的三条事实照旧：虚湮 `kind:"debuff"` 无 DOT/引爆/`clearsOnMax`/`convertOf`；六个记账点里只有 `write.targetClear` 能清它而全库 0 条声明；秧秧·玄翎 `e01` 未建模）。

### 7.2 新档

```
node _scripts\migrate-fingerprint.mjs --archive-out _backup\ssc2\post\fp-archive-ssc2.json --archive-tag=ssc2
```

| 字段 | 值 |
|---|---|
| tag | **`ssc2`** |
| git | `b539276`（全量重生成那笔） |
| htmlSha | `f8d5d204c5066597a773e1cd68ff05c543dac536cfa3e6f5216ec80830fa4fab` |
| 规模 | **60 角色 / 236 段 / 4233 行 / 事件 27** |
| 字节 | **2,735,879 B** |
| ★ 关键证据 | **`axes` 与 ssvoid 档逐字节相同**（脚本比对 `sa["axes"]==sb["axes"]` ⇒ `True`）；唯一顶层差异 = **`htmlSha`**（本批引擎 +22 −7；ssvoid 批是引擎 0 行，所以那次连 `htmlSha` 都相同） |

⇒ 对既有指纹轴 **0 影响**；`htmlSha` 的变化正是本批唯一引擎改动（`pushEff` 第 5 参 `src`）的戳记。
`_backup` 被 `.gitignore` 忽略 ⇒ 档**只落盘、不入库**（与历史各档一致）。

---

## 8. 九闸 `verify-all`

```
node _scripts\verify-all.mjs --tag ssc2-final --vs-archive _backup\ssc2\post\fp-archive-ssc2.json
```

| 闸 | 读数 |
|---|---|
| fingerprint | 4233 行 / 差异 0 |
| vs-archive | 差异 0 |
| baseline-run | 1235/1235 · 闸0 ✓ · 闸2 19/19 |
| test-engine | 688 项 |
| test-engine@sandbox | **[SKIP]** —— 由 §9 受限令牌档子会话补 |
| schema-check | H=0 · W 73（S3 72 / S4 1） |
| audit-duplicates | ⑥=0 ｜ ⑦=0 |
| audit-role-branches | 真分支 0 处 |
| phase-fields | 踩点 0 / PASS |
| domtest | 9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过 ｜ 耗时 60.9s**；明细 `_work\verify\ssc2-final\*.log`。

跑后 `git status` 只多 `_scripts/baseline/report/manual-checklist.md`（基准生成时间与引擎戳记随重生成刷新）—— 已单独提交 `8a9ed31`，此后该文件逐字节稳定（受测件 0 变动）。

**交付 HEAD 复跑**：文档回写全部提交后 HEAD **`5075e8b`**，同一命令 `--tag ssc2-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.8s**，逐项读数与 `ssc2-final` **逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1235·闸0 ✓·闸2 19/19｜test-engine 688｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**，不另复跑。明细 `_work\verify\ssc2-final-head\*.log`。

---

## 9. 受限令牌档（`workspace-write` 子会话）

| 项 | 内容 |
|---|---|
| 权威子会话 | **`81eb8f14492b216a03`**（`workspace-write`，工作区 = 项目根） |
| HEAD / 工作区 | **`5075e8b` 跑前 = 跑后**；`git status --short` 跑前=跑后只有两个既有未跟踪项（`_export/`、`ui-v2.zip`），`--untracked-files=no` 的 tracked 变更集为空 |
| 四闸（串行，全 exit 0） | `test-engine` **688 / FAIL 0**（末行 `全部通过 (688 项)`，33s）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**（闸0 `60 角色卡 / 409 轴卡（输出轴 405 / 预设方案 4）/ 296 / 181 / 288 / exempt 1`、文件面 **469**；闸1b `plan_jin 1091341` 与 `plan_zanfei 2319469` **三处逐字相等**；`结论：✓ 全绿`，6,369 ms）｜`schema-check` **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**（S0/S0b/S1/S2/S5 均 `H 0 ｜ W 0`）｜指纹 **`合计：命中 4233 行（阈值 \|Δ\| < 1e-9）｜差异 0 行`、`结论：逐位等价`** |
| 受测件哈希 | **627 件 / 18,124,624 B**，逐件 `sha256` + `size`：**changed 0 / missing 0 / added 0**（`hash-before.json` ↔ `hash-after.json`） |
| EPERM 跳过 | **3 条，无第四条**：`C454` 的 **CLI 子判据**（`spawnSync` 被拒 `EPERM`；同项三条拒绝路径的**函数级**判据 `humanMark`/`assertRef` 仍硬判）｜`C672` **④ 旧轴**子判据（`spawnSync EPERM`，牙齿探针 = true）｜`C678` **④ 指纹**子判据（同上）。**跳过 ≠ 通过** —— 同一判据在完全访问档（§4/§6/§8）已真跑 |
| 副作用 | 闸2 按设计重写 `_scripts\baseline\report\latest.json`（`.gitignore:60` 忽略、git 从未跟踪、已排除在受测件之外）—— 受测件哈希 **0 变动**可佐证 |
| 日志 | `.jxai\tmp\ssc2-sandbox\{g1-test-engine,g2-baseline-run,g3-schema-check,g4-migrate-fingerprint}.log`、`before.txt`/`after.txt`、`hash-before/after.json`、`hash-src.mjs`/`hash-diff.mjs`、`EVIDENCE-C692-restricted.md` |

⇒ **受限档四闸通过**（含「跳过 ≠ 通过」的三条单列），受测件零变动。

---

## 10. 卡网：为什么不加 On/Off 轴（轴卡仍 409）

`ssC2Src=1` 与 `=0` 在**每一张既有轴上逐位相同**（§7.1 三条事实）⇒ 成对轴**必然两臂恒等** = D205 明令禁止的**假闸**，还会把轴卡 409→413、`baseline-run` 1235→1239 却零信息量。
全部判据改由 **C692 十组**承担（效应伤害路用「摘掉附加规则」隔离，消耗路用生产原语 `write.targetClear` 造真实消耗），98 §64 与 §9.10 已登记「**卡面覆盖的前提 = DOT 归属账或虚湮消费者落地**」。

---

## 11. 文档回写

| 文件 | 内容 |
|---|---|
| `_memory\MEMORY.md` | lane 条目（自动合并，最前）＋ 本会话**集成条目**（置顶） |
| `_memory\WORKLOG.md` | 认领行改为**完成态**并填结果 ＋ lane 完成行（语义解保留） |
| `AGENTS.md` | 「最新进度」置顶条目（本批） |
| `机制交流\112-机制层完善_待你评判.md` | **§7.155** |
| `机制交流\98-近似机制清单.md` | **§65**（集成小节；lane 已落 §64，无撞号） |
| `_work\ssc2-integration.md` | 本报告 |

---

## 12. 边界（照实登记）

**lane 五条（照旧）**
1. **DOT 周期跳伤不认**（`effSrc === "dotStep"`，无逐角色归属账，98 §33.1）⇒ DOT 为主的那一类**低估**；反向臂证明判据有牙。
2. **触发那一拍自己的命中不吃**（三条 C2 规则都不标 `thisHit`，原文「…后」）⇒ 少给一拍（保守）。
3. 同一时刻两个不同触发者时，按 **buff id** 只留一条实例、后触发者覆盖前一位（原文「无法叠加」⇒ 同 id 是刻意的）。
4. 第三句「登场角色**不处于**山河水境内 → 暂时失效」**未建**（无位置/离场语义）⇒ 可能**高估**（场地关掉后的尾巴 ≤30 秒）。
5. 「震谐响应」那一路的效应伤害归属也是 `ev.chr`（既有引擎口径，不在本批范围）。

**集成侧三条**
6. 指纹与 `baseline-run` **结构性看不见**本批 ⇒ 0 差异属条件不达（D396），不是「跑绿即通过」。
7. 重生成**只换戳记**（60 卡去戳记 0 差异、409 轴逐字节不变、`relock.oldValues` 0 条）。
8. `ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** `dist`。

**下一批入口（两条）**
- **DOT 的逐角色归属账**：在附加时把归属写进目标状态 ⇒ 会同时动 DOT / 引爆 / 结算三族的归属，需单独一批 + 重锁。
- **秧秧·玄翎 `e01`「消耗目标 1 层虚湮」**：需要「取走 N 层」的 take 计数原语（`write.targetClear` 只能清空），且会动她的层数账 ⇒ `秧秧·玄翎@c0/c1/c3/c6` 与指纹 4 条链可能漂移（派单明令本批不改）。

---

## 13. 提交（显式路径，仓库无远程 · 未推送）

| 提交 | 内容 | 文件 |
|---|---|---|
| `209dc60` | 认领 | 1 文件 +1 |
| **`e593aba`** | **C692**（lane `f9a8755` 的 cherry-pick，**0 冲突**） | **4 文件 +425 −35** |
| **`0ec4f5e`** | lane docs（MEMORY/WORKLOG，**1 冲突**按语义解） | 2 文件 +3 −0 |
| `9cd89a2` / `8ed7a44` / `92d7f38` | lane 报告三笔 | 1 文件 +172 / ±1 / +4 |
| **`b539276`** | 全量重生成（409 轴 / 60 卡仅戳记） | **61 文件 +252 −252** |
| `8a9ed31` | `manual-checklist` 抬头随重生成刷新 | 1 文件 ±1 |
| （回填） | 文档回写（AGENTS/MEMORY/WORKLOG/112/98 ＋ 本报告） | — |

- 一律 `git commit -- <显式路径>`；`_export/` 与 `ui-v2.zip` 从未被 `git add`（仍是未跟踪项）。
- 仓库**无远程**，**未推送**。