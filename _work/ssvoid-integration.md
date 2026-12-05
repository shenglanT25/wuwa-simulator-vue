# ssvoid 集成报告 · `parallel/ssvoid`（C691 消耗虚湮层数 → 湮灭穿透）合入主库 ＋ 全量重生成 ＋ 两档验收

> 会话：本工作区**唯一集成会话**（数字助理 2026-12-06 06:49 派发 —— **穗穗剩余第二批集成**）。
> 主库起点 **`2a53a43`**；lane 克隆 `C:\002START\ww-parallel\lane-ssvoid`、分支 **`parallel/ssvoid`**、提交 **`12cb59e`**。
> 派单口径：**不得改**第一批 `effectDamage` /【烟岚】逻辑；**暂不构建** `ui-v2/dist`、**不推送**；不夹带 `_export/` 与 `ui-v2.zip`。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **合入形态** | lane **一笔** `12cb59e`，**父提交 = 主库 HEAD**（`git merge-base` 实测 `2a53a43`）⇒ `git fetch <路径>` ＋ cherry-pick **等价 fast-forward**；**1 处冲突**（`WORKLOG` 表首两行）按语义解 = **两行全留**；合并树对 lane **逐字节相同**（只多认领行） |
| **C691 一字未改** | 本会话**不新增 C**；`data\机制-状态.js` 纯新增（+1 条 `effectConsume` 规则 ＋ 1 个轴级输入 `ssVoidPen` ＋ 注释同步 ＋ `DATA_APPROX.suisui_field` 收窄），**第一批 `effectDamage` 与【烟岚】规则本体 0 改动**（`git show` 逐段核过） |
| **引擎 0 行** | `鸣潮伤害模拟器.html` 未出现在任何 diff 里；`manifest.engine.htmlSha = e211838d…7c97d42` **与 ssrest 档同值** |
| **终态五闸** | `test-engine` **687**（686 → 687 只 +C691）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**｜`schema-check` **H=0 · W73（S3 72 / S4 1）**｜`phase-fields` **460 rules · 26 档位 · 44 字段 · 踩点 0**｜指纹 `--vs-archive`（ssrest 档）**4233 行 · 差异 0** |
| **旧读数** | 四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；轴卡仍 **409**；`DATA_APPROX` 仍 **28 / wired 13** |
| **九闸** | `verify-all --tag ssvoid-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.3s** |
| **新档** | `_backup\ssvoid\post\fp-archive-ssvoid.json`（tag **`ssvoid`**、git `a3c2da0`、**60 角色 / 236 段 / 4233 行 / 事件 27**、2,735,881 B）；★ 排除 `tag`/`at`/`git` 后**与 ssrest 档逐字节相同** |
| **卡网** | **未加**成对轴（生产数据里没有虚湮消费者 ⇒ 两臂必逐位相同 = 假闸），全部判据由 **C691 十一组**承担 |
| **未做** | 不构建 dist、不跑 UI 测试（`ui-v2` 0 行改动）、不推送；C2 两个触发源与秧秧·玄翎 `e01`（需 take 计数原语）登记为**下一批入口** |

---

## 1. 合入过程

### 1.1 fetch 与父提交核实

```
主库 HEAD        : 2a53a439e72c4f7b1cdfa192cb904ef2ac4281b8
lane HEAD        : 12cb59e34c68699dd2ed69cd8bb976f29d6d32dd  （parallel/ssvoid）
git merge-base   : 2a53a439…  = 主库 HEAD
lane 提交数       : 1（12cb59e「feat(ssvoid): … (C691)」）
```

⇒ lane 是在主库 HEAD 上直接开的一笔，`git fetch 'C:\002START\ww-parallel\lane-ssvoid' 'parallel/ssvoid:parallel/ssvoid-lane'` 后 cherry-pick。

### 1.2 cherry-pick（1 处冲突）

`git cherry-pick 12cb59e` 报 `CONFLICT (content): Merge conflict in _memory/WORKLOG.md` —— 本会话认领行与 lane 的完成行都插在表首。
按语义解：**两行全留**（认领行在前、lane 完成行在后），并清掉删除标记行后残留的三个空行（否则 Markdown 表格被断成三张）。

其余 6 个文件**自动合并**：`_memory/MEMORY.md`（lane 条目落在最前，ssrest 结案条目紧随，顺序正确）、`机制交流/98-近似机制清单.md`、`_scripts/schema-check.mjs`、`_scripts/test-engine.mjs`、`data/机制-状态.js`、`_work/parallel-lane-ssvoid.md`（新文件）。

### 1.3 合入后逐项核对

| 核对 | 结果 |
|---|---|
| 合并树 vs lane | `git diff --name-status 12cb59e HEAD` ⇒ **只有 `M _memory/WORKLOG.md`**（= 多出的认领行），其余 6 文件逐字节相同 |
| 语法 | `node --check` 三个被改脚本（`_scripts\test-engine.mjs` / `_scripts\schema-check.mjs` / `data\机制-状态.js`）**全 exit 0** |
| 第一批逻辑未动 | `git show dfb7b2e -- data/机制-状态.js` 逐段核过：新增块在「上限 +3 的 `effectDamage` 那条」之后、【烟岚】`effectConsume` 那条之前；`effectDamage` 与烟岚规则**本体一字未改**（只在 diff 里作为上下文出现） |
| 越界文件 | `git status --short` 除两个既有未跟踪项（`_export/`、`ui-v2.zip`）外干净；未被扫进提交 |

---

## 2. C691 改了什么（引擎 0 行）

| 文件 | 改动 | 说明 |
|---|---|---|
| `data\机制-状态.js` | **+1 条规则** | `DATA_STATES.穗穗.rules` 新增 `on:"effectConsume"`：`when.effect:["虚湮效应"]`、`if:"field.山河水境.open && axisVal('ssVoidPen') > 0"`；两条 buff 见下表 |
| 同上 | **+1 个轴级输入** | `DATA_AXIS_FIELDS._axis` 新增 `ssVoidPen`（`select`，`def:1` = 按原文接入 / `0` = 旧口径「不建模」） |
| 同上 | **注释三处 + 登记收窄** | 穗穗段头 ③ 改「已接（C691）」；`DATA_FIELDS['山河水境'].note` 同步；`DATA_APPROX.suisui_field` **再收窄**为「C2 的两个触发源」（条数仍 28 / wired 13，`name`/`lack`/`now`/`off`/`effect`/`hint`/`delta` 同步改写，`skills:["延1"]→["r1"]`） |
| `_scripts\schema-check.mjs` | **+1 行判定表 + 1 处白名单** | 新增 `ELEM_FILTER_ZONES_EXTRA = ["def"]`：引擎 `case "def"` / `case "res"` **真的按 `sd.elem` 过滤**，原来那句「带 elemType 但 zone=xxx（引擎只在 elem/res/elemdeep 读它）」会**错报**本批两条 buff；**不**并进 `ELEM_FILTER_ZONES`（那张表同时是「不写 elemType ⇒ 等同全属性」的警告名单，并进去会凭空多出 14 条假警告）。判据本身一字未放宽 |
| `_scripts\test-engine.mjs` | **+C691**（约 +200 行）＋ **4 处改口** | 改口见 §2.2，判据一条未放宽 |
| `机制交流\98-近似机制清单.md` | §0.2 第 22 行 + §9.10 改写 | 「skill[3] 三个圆点已全接」+ 「C691 已知边界」行 + 下一批入口；引用 **§63**（本会话落号） |

两条新 buff（引擎 `_mkBuff` 原样透传，**没有新字段**）：

| id | zone | elemType | value | dur | 归属 | thisHit |
|---|---|---|---|---|---|---|
| `ss_shanhe_voidpen_def` | `def`（无视防御） | `湮灭` | `0.06` | 30 | `["{consumeBy}"]` | true |
| `ss_shanhe_voidpen_res` | `res`（抗性，负值 = 减抗） | `湮灭` | `-0.12` | 30 | `["{consumeBy}"]` | true |

**落区判据同源（不新口径）**：`def` 与千咲【虚湮之线】18%、虚湮效应每层 2% 同一格（唯一读点 `Engine.Damage.hit` 的 `defIgn` → `defF`）；`res` 与漂泊者-湮灭 C4 的 −10% 同族（`resF = max(0.1, 1 − (目标抗性 + res))`）。两格都按 `sd.elem` 过滤 ⇒ **只作用于湮灭伤害**。

### 2.2 改口 4 条（判据一律不放宽）

| # | 断言 | 为什么改 | 是否放宽 |
|---|---|---|---|
| 1 | **C416** 轴级输入清单 | 多一个 `ssVoidPen` ⇒ `keys.join(",")` 期望串补一项、`defs.ssVoidPen === 1` 补一条 | 否（**加严**：多钉一个默认值） |
| 2 | **C636** ⑥ 烟岚条目取法 | `rules.filter(r => r.on === 'effectConsume')[0]` 原来唯一，现在第 1 条是穿透 ⇒ 改成**按 buff id `ss_yanlan_er_atk` 认** | 否（**顺序无关**，更稳） |
| 3 | **C690** ① 形状 + ③ `forChr` 变异臂 | 同上：按 id 认 | 否（原来靠顺序，现在靠 id） |
| 4 | **C687** ① 形状的 `nRules` | 穗穗 rules **5 → 6**；三个原有锚（`c2If` / `capIf` / `gateIf`）一字未动 | 否（条数跟着声明走） |

---

## 3. 合入态五闸（`dfb7b2e`，重生成前）

| 闸 | 读数 | exit |
|---|---|---|
| `test-engine` | 末行 **`全部通过 (687 项)`**（`C691` 分组 `[形状/源码锚/真实消耗/到期清零/满层不清/别的效应/落区/含等/刷新/归属/反向]` = 全 `true`） | 0 |
| `baseline-run` | **`1235/1235 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`**；闸0 `60 角色卡 / 409 轴卡（输出轴 405 / 预设方案 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、文件面 **469**；闸1b **三处逐字相等**；闸1c **verified 140 张**；闸2 **19 类** | 0 |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**（W 仍 73 ⇒ 没引入新警告；`ELEM_FILTER_ZONES_EXTRA` 正是为此） | 0 |
| `phase-fields` | **`460 条 rules（通用块 14 条 / 7 个块）／53 个已声明角色／26 个档位／44 个字段`**、`踩点 0 条`、**`RESULT: PASS`**（459 → 460 = +本批 1 条） | 0 |
| 指纹 `--vs-archive`（ssrest 档） | **`合计：命中 4233 行 ｜ 差异 0 行`**、`结论：逐位等价` | 0 |

---

## 4. 全量重生成

命令：`node _scripts\baseline-gen.mjs --relock=verified --reason="ssvoid 集成（C691 消耗虚湮→湮灭穿透，全量重生成，数值 0 变动）"`

| 项 | 读数 |
|---|---|
| 计数 | 60 / 296 / 181 / 288 / **409 轴**（`manifest.counts` 六项逐项相等：panels 60 / cases 296 / comps 181 / units 288 / exempt 1 / rotations 409） |
| 变化面 | **61 文件 +191 −191** = **60 张角色卡仅戳记**（`generatedAt` / `engine.git` `1280ca0→dfb7b2e`）＋ `manifest.json` |
| 轴卡 | **409 张逐字节不变**（脚本逐文件 sha256：471 个 json 里 `rotation files changed: 0`） |
| 卡内容 | **60 卡去戳记后 0 内容差异**（脚本：`json` 去 `generatedAt` 与 `engine` 后逐卡 `==`） |
| `relock` | `oldValues` **0 条**、`history` 10 条（滚动；新条 reason 非空）、`mode: verified` |
| 四条 KPI | **一位未动**：`plan_jin` 1,091,341｜`plan_zanfei` 2,319,469｜50s 5,495,161｜60s 3,761,131 |

### 4.1 一处自摆事故（如实记）

首次重生成误用 PowerShel 空格形式 `--reason "…"`，而 `baseline-gen.mjs` 的解析器只认 `--k=v` 形式（`argv.find(a => a.startsWith("--" + k + "="))`）⇒ `manifest.relock.reason` 落成空串、`history[0].reason` 也为空。
处置沿用 wave7 同一口径：`git checkout -- _scripts/baseline/manifest.json` **复位**（把空 reason 条退掉），再用 `--reason="…"` 重跑 —— 复跑后 `relock.reason` 为中文原文、`history[0]` 带 reason、`history[1]` 是 ssrest 那条，`oldValues` 仍 0 条。

---

## 5. 终态五闸（最终字节，重生成后）

| 闸 | 读数 |
|---|---|
| `test-engine` | **`全部通过 (687 项)`** |
| `baseline-run` | **`1235/1235 通过 ｜ 漂移 0/0 ｜ exempt 1`**；闸0 `60 / 409（输出轴 405 ＋ 预设 4）/ 296 / 181 / 288 / 1`、文件面 469；闸1b **三处逐字相等** |
| `schema-check` | **`H=0 ｜ W 73（S3 72 / S4 1）`**、`结论：结构契约通过` |
| `phase-fields` | **`460 条 rules`** / 26 档位 / 44 字段 / **踩点 0** / `RESULT: PASS` |
| 指纹（ssrest 档） | **4233 行 · 差异 0** |

（终态读数取自 `verify-all` 明细 `_work\verify\ssvoid-final\*.log`，与 §3 合入态逐项相同 —— 重生成只换戳记。）

---

## 6. 指纹归因与拍档

### 6.1 为什么「差异 0」

工具：`migrate-fingerprint --vs-archive _backup\ssrest\post\fp-archive-ssrest.json` ⇒ `命中 4233 行 ｜ 差异 0 行 ｜ 逐位等价`。

**不是漏跑，是条件不达（D396）**。三条可复验的事实：
1. 虚湮效应 `DATA_EFFECT_MECH['虚湮效应'] = { kind:"debuff", maxStacks:3, dur:25, defPerStack:0.02 }` —— **无** `interval`/`tickDelta`（不是 DOT）、**无** `burst`/`clearsOnMax`（不是引爆/冰冻）、`convertOf` 只认光噪（赞妮）⇒ 不转化。
2. 引擎六个记账点里能清虚湮的只有 `write.targetClear`，而全库 **0 条**规则声明 `targetClear:"虚湮效应"`（`grep` 实测：只有心的 `targetClear:"电磁爆发"`）。
3. 唯一形似的两处都不是「消耗」：漂泊者-气动 `e11`【碧霄断行】走 `targets:[{add:"-target[...]"}]`（C690 判据明确**不认**「移除」）；秧秧·玄翎 `e01`「消耗目标1层【虚湮效应】」**数据里尚未建模**。

⇒ 236 段逐位相同。**牙齿**：C691 十一组（用生产原语 `write.targetClear` 造真实消耗）＋ lane 侧三发文件级反向（`when.effect` 改电磁 / `def` 摘 `elemType`（靠新加的**冷凝受益者臂**抓到）/ 摘场地门 ⇒ 每次都**只红 C691**，逐字节还原）。

### 6.2 新档

```
node _scripts\migrate-fingerprint.mjs --archive-out _backup\ssvoid\post\fp-archive-ssvoid.json --archive-tag=ssvoid
```

| 字段 | 值 |
|---|---|
| tag | **`ssvoid`** |
| git | `a3c2da0` |
| htmlSha | `e211838de8fde503efaabed5ca4edce69998696e3d697625fac9a5bd77c97d42`（**与 ssrest 档同值** ⇒ 引擎 0 行改动） |
| 规模 | **60 角色 / 236 段 / 4233 行 / 事件 27** |
| 字节 | **2,735,881 B** |
| ★ 关键证据 | 排除 `tag` / `at` / `git` 三字段后，payload 与 ssrest 档 **逐字节相同**（脚本比对 `True`）—— 即本批对既有指纹轴 **0 影响** |

`_backup` 被 `.gitignore` 忽略 ⇒ 档**只落盘、不入库**（与历史各档一致）。

---

## 7. 九闸 `verify-all`

```
node _scripts\verify-all.mjs --tag ssvoid-final --vs-archive _backup\ssvoid\post\fp-archive-ssvoid.json
```

| 闸 | 读数 |
|---|---|
| fingerprint | 4233 行 / 差异 0 |
| vs-archive | 差异 0 |
| baseline-run | 1235/1235 · 闸0 ✓ · 闸2 19/19 |
| test-engine | 687 项 |
| test-engine@sandbox | **[SKIP]** —— 由 §8 受限令牌档子会话补 |
| schema-check | H=0 · W 73（S3 72 / S4 1） |
| audit-duplicates | ⑥=0 ｜ ⑦=0 |
| audit-role-branches | 真分支 0 处 |
| phase-fields | 踩点 0 / PASS |
| domtest | 9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过 ｜ 耗时 60.3s**；明细 `_work\verify\ssvoid-final\*.log`。

跑后 `git status` 只多出 `_scripts/baseline/report/manual-checklist.md`（**基准生成时间**随重生成刷新、引擎 `dfb7b2e`）—— 已单独提交 `39b4e1e`，此后重跑闸该文件逐字节稳定（受测件 0 变动）。

**交付 HEAD 复跑**：文档回写全部提交后 HEAD **`439960f`**，同一命令 `--tag ssvoid-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 61.0s**，逐项读数与 `ssvoid-final` **逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1235·闸0 ✓·闸2 19/19｜test-engine 687｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**，不另复跑。明细 `_work\verify\ssvoid-final-head\*.log`。

---

## 8. 受限令牌档（`workspace-write` 子会话）

**两轮**：第一轮 `e1af9703428f1d9f91` 跑窗内 HEAD 被本会话的文档提交推进（`39b4e1e → b7f4b21`）⇒ 按 wave7 同一处置**作废重跑**（证据保留为 `.jxai\tmp\ssvoid-sandbox\round1-*`）。**权威 = 第二轮**。

| 项 | 内容 |
|---|---|
| 权威子会话 | **`392426adde9392e587`**（`workspace-write`，工作区 = 项目根） |
| HEAD / 工作区 | **`b7f4b21` 跑前 = 跑后**；`git status --short` 跑前=跑后（只有两个既有未跟踪项 `_export/`、`ui-v2.zip`，无 `M`/`A`/`D`） |
| 四闸（串行，全 exit 0） | `test-engine` **687 / FAIL 0**（末行 `全部通过 (687 项)`）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**（闸0 `60 角色卡 / 409 轴卡（输出轴 405 / 预设方案 4）/ 296 / 181 / 288 / exempt 1`、文件面 **469**；闸1b `plan_jin 1091341` 与 `plan_zanfei 2319469` **三处逐字相等**；闸1c verified 140；闸2 **19 类**全被抓到）｜`schema-check` **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**｜指纹 `--vs-archive` **`60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`** |
| 受测件哈希 | **627 件 / 18,091,861 B**，**changed 0 / missing 0 / added 0**（逐件 `sha256` + `size`）。口径 = `鸣潮伤害模拟器.html` ＋ `data/**/*.js` ＋ `_scripts/` 顶层 `*.mjs` ＋ `_scripts/baseline/**`（除 `report/latest.json`）＋ `_scripts/fingerprint/**` ＋ `_backup/ssvoid/post/fp-archive-ssvoid.json`；脚本 `.jxai\tmp\ssvoid-sandbox\hash-src.mjs` |
| ★ 三方哈希 | 主档 before（本会话 `hash-full-before.json`）↔ 受限 before（`hash-s2-before.json`）↔ 受限 after（`hash-s2-after.json`）**逐件相同**（脚本比对 `full-before == s2-before == s2-after` 均 `True`） |
| EPERM 跳过 | **3 条，无第四条**：`C454` 的 **CLI 子判据**（CLI 退出码层；三条拒绝路径的**函数级**判据仍硬判）｜`C672` **④ 旧轴**子判据｜`C678` **④ 指纹**子判据。**跳过 ≠ 通过** —— 同一判据在完全访问档（本会话 §3 合入态五闸 + §7 九闸）已真跑，日志 `.jxai\tmp\ssvoid-sandbox\*-s2.log` |

---

## 9. 卡网：为什么没有交成对轴（派单 ④ 的处置）

派单要求「全量重生成，指纹对 ssrest 档归因并拍新档」，lane 的 ⑤ 项是成对轴 —— 本会话**评判为不加**，理由在 §6.1 的三条事实之上再加一条工程判据：

- 若硬加 `ssVoidPenOn/Off/Expire/Refresh` 四张卡，**两臂必然逐位相同**（连 `buffIds` 都不会有差）—— 卡片只是把「0 差异」锁死，这正是 **D205 明令禁止的「假闸」**；
- 代价却有：轴卡 409 → 413、`baseline-run` 1235 → 1239，零信息量；
- 全部判据改由 **C691 内的成对臂**承担（真实消耗 / 到期清零不算 / 满层不算 / 别的效应不算 / 落区 / 含等 / 刷新 / 归属 / 反向），并在 98 §9.10 登记「**卡面覆盖的前提 = 先有生产消费者**」。

**一旦下一批补上秧秧·玄翎 `e01`（她是湮灭角色、`e01` 有真倍率）**，`ssVoidPenOn/Off` 两臂就会在数字上分开，那时再补卡才有意义。

---

## 10. 文档回写

| 文件 | 内容 |
|---|---|
| `_memory\MEMORY.md` | lane 条目（自动合并，在最前）+ 本会话**集成条目** |
| `_memory\WORKLOG.md` | 认领行（改为完成态并填结果）+ lane 完成行 |
| `AGENTS.md` | 「最新进度」置顶条目（本批） |
| `机制交流\112-机制层完善_待你评判.md` | **§7.154** |
| `机制交流\98-近似机制清单.md` | **§63**（lane 已引用，本会话落号）+ §0.2 第 22 行 / §9.10（lane 改写） |
| `_work\ssvoid-integration.md` | 本报告 |

---

## 11. 边界（照实登记）

**lane 三条（照旧）**
1. **生产数据里没有虚湮消费者** ⇒ 卡网两臂恒等（条件不达），卡面牙齿不存在；由 C691 承担。
2. 「消耗…**后**」的时序取 `thisHit:true` —— 消耗那一拍自己的命中就吃（与同一条延奏里【烟岚】同口径）；若将来要严格「下一击起」，删这一个字段即可。
3. 参数化的是**消耗者** `{consumeBy}`，不是施放者（声明式清空的施放者与声明者可以不是同一人）。

**集成侧三条**
4. 指纹与 `baseline-run` **结构性看不见**本批 ⇒ 0 差异属条件不达（D396），不是「跑绿即通过」。
5. 重生成**只换戳记**（60 卡去戳记 0 差异、409 轴逐字节不变、`relock.oldValues` 0 条）。
6. `ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** `dist`。

**下一批入口（两条，均在本批实测确认过）**
- **C2（`mingzuo[1]`）的两个触发源**：`on:"effectDamage"` / `on:"effectConsume"` 的 `ss_c2_cdm` 两条规则（同 id 刷新 = 原文「触发以下效果后」＋30 秒窗）。
- **「谁消耗虚湮」这条链在数据里是断的**：最小接法 = 给秧秧·玄翎 `e01`【剑式流转·苍】补原文「命中目标时，消耗目标1层【虚湮效应】」—— 但需要「取走 N 层（不是清空全部）」的原语（`write.targetClear` 只能清空），且会动她的虚湮层数账 ⇒ `秧秧·玄翎@c0/c1/c3/c6` 与指纹 4 条链可能漂移，**属另一件事（要 take 计数原语 + 重锁）**。

---

## 12. 提交（显式路径，仓库无远程 · 未推送）

| 提交 | 内容 | 文件 |
|---|---|---|
| `c54e98b` | 认领 | 1 文件 +1 |
| **`dfb7b2e`** | **C691**（lane `12cb59e` 的 cherry-pick，1 冲突按语义解） | **7 文件 +577 −41** |
| **`a3c2da0`** | 全量重生成（409 轴 / 60 卡仅戳记） | **61 文件 +191 −191** |
| `39b4e1e` | `manual-checklist` 抬头随重生成刷新（引擎 `dfb7b2e`） | 1 文件 +1 −1 |

- 一律 `git commit -- <显式路径>`；`_export/` 与 `ui-v2.zip` 从未被 `git add`（仍是未跟踪项）。
- 仓库**无远程**，**未推送**。