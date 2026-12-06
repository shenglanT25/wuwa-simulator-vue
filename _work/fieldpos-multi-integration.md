# fieldpos-multi 集成 —— 穗穗 C2「多段离界」（C695 扩展）合入主库 ＋ 全量重生成 ＋ 九闸与两档验收

> 派单：数字助理 2026-12-06 19:16（**fieldpos-multi 唯一集成会话**）
> 主库：`C:\002START\鸣潮伤害模拟器2`；起点 **`82361dad`**
> 来源克隆：`C:\002START\ww-parallel\lane-fieldpos-multi`、分支 **`parallel/fieldpos-multi`**、交付 **`4f52e30`（实现）→ `549989e`（docs）**
> merge-base = **`2fc3627`**（lane 从 ui-ranking/wiki-snapshot 之后开出；主库其后只有 `e30ce16`（wiki-snapshot）＋ maint 五笔）
> 边界：**不改引擎 html、不改 `ui-v2`**；**不构建** dist；不夹带 `_export/` 与 `ui-v2.zip`；**未推送**

---

## 1. 提交链

| 提交 | 内容 | 规模 |
|---|---|---|
| `eb2d5b7` | 认领（WORKLOG 进行中一行） | 1 文件 +1 |
| **`c1c7e12`** | **cherry-pick `4f52e30`（C695 扩展到多段离界）** | **5 文件 +728 −22** |
| **`000f46b`** | cherry-pick `549989e`（lane docs） | 4 文件 +30 −1 |
| **`baab121`** | 全量重生成 **420 轴**（60 卡仅戳记、J-71 四卡 `verifyNote` 恢复、`manifest.files` sha 同步） | 61 文件 +201 −193 |
| `ce271c3` | `manual-checklist` 抬头刷新 + 两张新卡入清单 | 1 文件 +4 −2 |
| 末位 docs | 本报告 + AGENTS/MEMORY/WORKLOG/112/98 | — |

三处冲突**全部落在生成物**（`_scripts\baseline\cards\穗穗.json`、`_scripts\baseline\manifest.json`、`_scripts\baseline\report\manual-checklist.md`）—— 两侧差异只有戳记（`generatedAt` / `engine.git`）与**两侧各自的重生成历史**。处置 = **取 ours（HEAD 侧，保住 maint 的 418 轴与 J-71 登记）后全量重生成**（重生成会把两张新轴卡与新计数补回来），不在冲突里手工拼 JSON。docs 提交的四个文件（MEMORY/WORKLOG/98/112）按语义解：**双方记录全文保留**，lane 的 98 **§76 → §77**、112 **§7.166 → §7.167**（撞号顺延，各加「集成后顺延：lane 原写 §NN」一行）。

### 1.1 ★ 主库 maint 集成内容一位未动（逐项核）

| 项 | 证据 |
|---|---|
| **wiki-snapshot 构建兜底** | `git diff 82361dad HEAD -- ui-v2 _scripts/data 鸣潮伤害模拟器.html data/角色-技能.js data/武器-数据.js` **空**；`_scripts\data\武器_Weapons.json` 在位 **2,750,179 B**（124 条） |
| **引擎 html** | `git diff --stat 82361dad HEAD -- 鸣潮伤害模拟器.html` **空**（本批引擎 0 行：判据仍是数据侧 `SS_C2_SUSPEND`，求值口仍是 `Mech.buffSuspend`） |
| **C219 恢复（`dualBad`/`pendBad` 拆行）** | `_scripts\test-engine.mjs` 第 5791 行 `&& o.dualBad.length === 0 && o.pendBad.length === 0` 仍在；对 lane tip 的 diff **只有这 3 行 maint 内容**（`git diff 549989e HEAD -- _scripts/test-engine.mjs` = 一段 hunk，全是 v602 注释＋两条判据） |
| **`unitBasis` 实测反解（武器谐振基座）** | `_scripts\baseline-gen.mjs` 第 7800 行 `function unitBasis(engine, cn, key, baseHit)` 在；对 lane tip 的 diff **只有** `unitBasis`/`unitFormula` 的 v602 段（`crExtra`/`defIgn`/`basisNote`/def 分支基座） |
| **`ui-v2`** | `git diff --stat 82361dad HEAD -- ui-v2` **空**（四个新轴级输入由 `DATA_AXIS_FIELDS` 数据驱动，UI 自动出现且一律 `Number(...)`） |
| **C695 实现文件** | `data\机制-状态.js`、`_scripts\test-engine.mjs`、`_scripts\baseline-gen.mjs`、两张新轴卡 —— 除上述 maint 两段外，**与 lane tip 逐字节相同**（`git diff --stat 549989e HEAD -- <data/机制-状态.js + 两张新卡>` 空） |

---

## 2. 口径核对（派单逐条，全部独立实测，不引用 lane 结论）

### 2.1 四个新轴级输入，默认 -1

```
key: "ssOutFrom",  label: "穗穗·离界时段·第1段·起", type: "number", min: -1, max: 9999, def: -1
key: "ssOutTo",    label: "穗穗·离界时段·第1段·止", type: "number", min: -1, max: 9999, def: -1
key: "ssOut2From", label: "穗穗·离界时段·第2段·起", type: "number", min: -1, max: 9999, def: -1
key: "ssOut2To",   label: "穗穗·离界时段·第2段·止", type: "number", min: -1, max: 9999, def: -1
key: "ssOut3From", label: "穗穗·离界时段·第3段·起", type: "number", min: -1, max: 9999, def: -1
key: "ssOut3To",   label: "穗穗·离界时段·第3段·止", type: "number", min: -1, max: 9999, def: -1
```
轴级输入总清单（C416）现为 25 项；C416 **PASS**（清单逐字 + `def` 逐项：`ssC2Pos 0`、六格 `-1`）。第 1 段的键名/语义**一字未改** ⇒ 单段输入与旧轴完全兼容。

### 2.2 `SS_C2_SUSPEND`：三段并集 · 半开区间 · 空段不生效

`data\机制-状态.js` L507 起（唯一出处，三条 C2 规则共用）：

```js
var SS_C2_SUSPEND = "axisVal('ssC2Pos') > 0"
  + " && (!field.山河水境.open"
  + " || (axisVal('ssOutFrom')  >= 0 && t >= axisVal('ssOutFrom')  && t < axisVal('ssOutTo'))"
  + " || (axisVal('ssOut2From') >= 0 && t >= axisVal('ssOut2From') && t < axisVal('ssOut2To'))"
  + " || (axisVal('ssOut3From') >= 0 && t >= axisVal('ssOut3From') && t < axisVal('ssOut3To')))";
```

- **半开**：每段 `起 >= 0 && t >= 起 && t < 止`（起含、止不含）—— 与 C695 单段判据**逐字同源**；
- **并集**：三段是同一条布尔式里的 `||` ⇒ 逐击幂等，**重叠不叠加、不重复扣**；
- **空段不生效**：`起 = -1` 该段直接短路；`止 <= 起`（含 `止 = -1`）恒不命中 —— 四种写法都退化成「这段不存在」（C695 ⑩ 逐位钉住）。

### 2.3 C695 扩到 12 组（原 8 组判据一字未改）

`test-engine` 实跑 PASS 行原文：

```
PASS C695 …离界暂时失效(逐击挂起/离场/恢复/刷新/场地到期/多角色/反向/旧口径0漂移/多段两段·重叠·空段·段边界)
 分组[形状·源码锚/离场/恢复/刷新·场地到期·再展开/多角色/反向/旧口径0漂移/多段·两段/重叠·并集/空段/段边界·第3段]
 = [true,true,true,true,true,true,true,true,true,true,true,true]
```

新增四组：⑧ **多段·两段**（seg1 `[3,6)`+seg2 `[10,14)` ⇒ `t=5` 停 / `t=7` 吃 / `t=12` 停 / `t=16` 吃；「第 2 段起 = -1」⇒ 与「只有第 1 段」**逐位相同**；「判位置但一段不写」⇒ 与旧口径**逐位相同**；两臂 C2 窗口逐位相同）｜⑨ **重叠·并集**（`[3,10)+[6,14)` ≡ `[3,14)` 逐位相同）｜⑩ **空段**（`止=起`/`止=-1`/`止<起` 三种都 ≡「该段不存在」，并另钉 `seg1Only` 真有挂起防假闸）｜⑪ **段边界·第 3 段**（`2.9/3/5.9/6/10/13.9/14 → true/false/false/true/false/false/true`；只用第 3 段同理）。
`test-engine` 项数 **696 → 696**（不新增断言号，C695 扩组）；改口一处 = **C416** 轴级清单 +4 并补 `def=-1`（判据未放宽）。

### 2.4 C695 成对轴 `ssFieldOutSeg2On` / `ssFieldOutSeg2Off`

| 卡 | 总伤 | 命中 | `axisIn` |
|---|---|---|---|
| `rotation/穗穗@c3.ssFieldOutSeg2On` | **8,412** | 6 | `ssC2Pos=1, ssOutFrom=2, ssOutTo=3.5, ssOut2From=6, ssOut2To=7.5` |
| `rotation/穗穗@c3.ssFieldOutSeg2Off` | **8,710** | 6 | `ssC2Pos=1, ssOutFrom=2, ssOutTo=3.5`（第 2 段留默认 -1/-1） |

两臂**同轴同 `ssC2Pos=1`**、逐行对齐，**只差第 2 段那两格** ⇒ 差异只可能来自 `a12@6.5` 那一击（中性面板探针 `561.117552` ↔ `574.803346`，其余五行逐位相同）。两臂 C2 窗口逐位相同（挂起不是删窗）。

---

## 3. 全量重生成（主库 HEAD 上跑）

```
node _scripts\baseline-gen.mjs --relock=verified --reason="fieldpos-multi 集成：C695 扩展多段离界（第2/3段轴级输入，默认 -1/-1 = 该段不用），单段与旧轴数值 0 变动；新增成对轴 ssFieldOutSeg2On/Off（轴卡 420）"
manifest：_scripts\baseline\manifest.json（60 角色 / 296 单技能 / 181 对比 / 288 注入 / 420 轴）
```

| 项 | 读数 |
|---|---|
| 生成规模 | 60 / 296 / 181 / 288 / **420 轴**（输出轴 416 ＋ 预设 4） |
| 卡面 | **60 张卡去戳记（`generatedAt` / `engine`）后 0 内容差异**（逐卡 JSON 深比） |
| 轴卡 | 磁盘 `rotations\*.json` **420 个**；既有 418 张**逐字节不变**，两张新卡与 lane **逐字节相同** |
| 四条 KPI | **一位未动**：`plan_jin` 1,091,341 ｜ `plan_zanfei` 2,319,469 ｜ `plan_zanfei_50s_ref` 5,495,161 ｜ `plan_jin_60s_ref` 3,761,131 |
| `manifest.relock` | `mode=verified`、`reason` 见上、`oldValues=[]`（本轮**无任何数值变动**） |
| `manifest.files` | **481 条**（+2 新轴卡），480 件与磁盘逐件 sha 相同；唯一「不同」= `manifest.json` **记自己**的历史值（既定行为） |

### 3.1 ★ J-71 四张 rotation 卡的 `verifyNote` 已按原文逐字恢复

重生成照旧把这四张人工核验卡的 `verifyNote` 刷成生成器默认文案（**既定已知坑，本批未改工具语义**）。恢复方式 = 用**重生成前**的字节写回，并同步 `manifest.files` 四项 `sha256`：

| 卡 | 恢复后 `sha256`（前 16） | 与 cherry-pick 后逐字节相同 |
|---|---|---|
| `rotation/秧秧·玄翎.multiKill@c0` | `57eb5a6a681a8a76` | ✓（4,772 B / CRLF 0） |
| `rotation/秧秧·玄翎.multiNoKill@c0` | `bcf75dd2da0cb68f` | ✓（4,615 B / CRLF 0） |
| `rotation/穗穗.feiC2@c1` | `75331c071b100964` | ✓（6,850 B / CRLF 0） |
| `rotation/穗穗.feiC2@c3` | `be039243eaa09e4e` | ✓（6,868 B / CRLF 0） |

恢复后 `git status` 里这四张卡**不再出现**；`manifest.files` 481 条逐件复核 = **mismatch 0**（`manifest.json` 自身 1 条例外）。

---

## 4. 五闸 / 九闸（完全访问档，主库）

| 闸 | 读数 | exit |
|---|---|---|
| `test-engine` | **全部通过 (696 项)**，`FAIL` 行 0 | 0 |
| `baseline-run` | **1246/1246 通过 ｜ 权威(verified) 漂移 0 ｜ 未核(pending) 漂移 0 ｜ 不适用(exempt) 1**、`结论：✓ 全绿`。闸0：60 角色卡 / **420 轴卡（输出轴 416 / 预设 4）** / 296 / 181 / 288 / exempt 1、**文件面 480**；闸1b 三处**逐字**相等；闸1c `verified 144 = 人工 4 + 自动升格 140`；闸2 反向自证 **19 类** | 0 |
| `schema-check` | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过` | 0 |
| `phase-fields` | **464 条 rules（含通用块 14）· 踩点 0**、`RESULT: PASS`（本批不新增规则/档位） | 0 |
| `migrate-fingerprint --vs-archive _backup\datagen\post\fp-archive-datagen.json` | **命中 4233 行 ｜ 差异 0 行**、`结论：逐位等价 ✅` | 0 |
| **`verify-all --tag fieldpos-multi-final --vs-archive <当前主库档>`（九闸）** | **9 通过 / 0 失败 / 0 跳过 · 71.9s**（`fingerprint` 4233/差 0｜`vs-archive` 差 0｜`baseline-run` 1246/1246·闸0 ✓·闸2 19/19｜`test-engine` 696｜`[SKIP] test-engine@sandbox`（另档补跑）｜`schema-check` H=0 W73｜⑥=0 ⑦=0｜真分支 0｜踩点 0｜`domtest` 9/9） | 0 |

明细：`_work\verify\fieldpos-multi-final\*.log` ＋ `summary.json`；终端日志 `.jxai\tmp\fieldpos-multi\{te,br,schema,phase,fp,verify-all}.txt`。

**交付 HEAD 复跑**：文档提交（Markdown-only：报告 + AGENTS/MEMORY/WORKLOG/112/98，**受测件 0 行**）后在交付 HEAD 上连跑三次九闸（`--tag fieldpos-multi-final-head` / `-head2` / `-head3` / `-head4`）⇒ **每次 9 通过 / 0 失败 / 0 跳过 · 72.0s**，逐项读数与上表那一轮**逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1246/1246·闸0 ✓·闸2 19/19｜test-engine 696｜schema H=0 W73｜⑥=0 ⑦=0｜真分支 0｜踩点 0｜`domtest` 9/9）；明细 `_work\verify\fieldpos-multi-final-head\*`。
跑完 `git status --porcelain` **只剩两个既有未跟踪项**（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**。

### 4.1 指纹归因（vs 当前主库指纹档 = `_backup\datagen\post\fp-archive-datagen.json`）

- **4233 行 · 差异 0（登记 0 / 未登记 0）· 硬失败 0** ⇒ **条件不达（D396）**，三条可复验证据：
  1. **引擎 html 0 行** ⇒ `htmlSha` 与存档相同（本批只动 `data/` 与测试/生成器）；
  2. **新增的四格默认 `-1`** ⇒ 第 2/3 段恒短路；`ssC2Pos` 默认仍 `0` ⇒ 整条 `SS_C2_SUSPEND` 恒 false（C695 ⑦ 原判据未动）；
  3. **新卡不进指纹口径**：`grep -c 'ssFieldOut|ssOut2|ssC2Pos' _scripts\migrate-fingerprint.mjs` = **0**；指纹 `AXES` 里的既有轴**没有一行**设置 `ssC2Pos`（全库只有 4 张 `ssFieldOut*` 卡设它）。
- 因此**不另拍新指纹档**（数字面与 datagen 档逐位相同，再拍只会多一个 tag 差异）；`_backup` 被 gitignore ⇒ 档只落盘不入库。

---

## 5. 反向自证（两发，全部按 `sha256` 逐字节还原）

| 发 | 改坏什么 | 实测红 | 还原 |
|---|---|---|---|
| **A 摘掉多段判据** | `SS_C2_SUSPEND` 只留第 1 段（删第 2/3 段两行） | `test-engine` **失败 1 / 共 696（唯一 C695）**：`[形状·源码锚/离场/恢复/刷新/多角色/反向/旧口径0漂移/多段·两段/重叠·并集/空段/段边界·第3段] = [false,true,true,true,true,true,true,true,`**`false`**`,`**`false`**`,true,`**`false`**`]`（形状·源码锚 / 多段 / 重叠 / 段边界四组红）＋ `baseline-run` **1245/1246**（唯一红 `rotation/穗穗@c3.ssFieldOutSeg2On`，未核漂移 1 条） | `git checkout -- data/机制-状态.js` ⇒ `sha256 B9864092C988D5B6…` / **871,589 B** / CRLF **9,580**（与 lane 记录一致） |
| **B 破半开边界** | 第 2 段 `t < axisVal('ssOut2To')` → `t <= …`（结束点也算离界） | `test-engine` **失败 1 / 共 696（唯一 C695）**：形状·源码锚 / 重叠 / **段边界** 三组红（`14 → false`）；同一现场 `baseline-run` **仍 1246/1246 全绿** —— **卡上没采 `7.5` 这个边界点** ⇒ 牙齿在断言（D205 分工，如实记） | 同上逐字节还原 |

**复绿实测**：`test-engine` **全部通过 (696 项)** ＋ `baseline-run` **1246/1246 · 漂移 0/0 · exempt 1** ＋ `git status` 只剩两个既有未跟踪项。

日志：`.jxai\tmp\fieldpos-multi\{revA-te,revA-br,revB-te,revB-br,te-green,br-green}.txt`。

★ **D203 合规（改坏窗口不污染并行验收）**：两发反向自证都在**派发受限令牌档子会话之前**完成（改坏窗口 19:19–19:23，`git checkout` 还原后 19:24 提交 `ce271c3`，子会话 19:26 才派、19:27 起闸）⇒ 子会话起跑时现场是**已修态**（`data\机制-状态.js` = `B9864092…` / 871,589 B）。窗口内无其他会话在读同一棵树。

---

## 6. 两档：受限令牌档（子会话）＋ 受测件哈希

### 6.1 受限令牌档（子会话 `0512959c81ca9e8f9f`，`workspace-write`，工作区 = 项目根）

- **HEAD 跑前 = 跑后 = `ce271c3d`**（本会话最后一笔受测件提交；子会话**未提权、无 git 写操作**）。
- 四闸**串行**、全部 exit 0：

| 闸 | 受限档原文末行 | exit |
|---|---|---|
| `test-engine` | **`全部通过 (696 项)`**，行首 `FAIL` **0** 行 | 0 |
| `baseline-run` | **`汇总：1246/1246 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 7776 ms`**、`结论：✓ 全绿（退出码 0）`；闸0 `60 角色卡 / 420 轴卡（其中输出轴 416 / 预设方案 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1 …文件面 480 个全部在位` | 0 |
| `schema-check` | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过` | 0 |
| `migrate-fingerprint --vs-archive _backup\datagen\post\fp-archive-datagen.json` | **`合计：命中 4233 行（阈值 |Δ| < 1e-9）｜差异 0 行`**、`结论：逐位等价 ✅` | 0 |

- **两档末行项数一致**：`696 = 696`、`1246 = 1246`、`4233 = 4233`。
- **3 条 EPERM 子判据（日志里 `EPERM` 共出现 6 次 = 3 行 × 每行 2 处；跳过 ≠ 通过）**：`C454` 的 **CLI 层**（`EPERM spawnSync C:\Program Files\nodejs\node.exe EPERM`，三条拒绝路径的**函数级**判据照旧硬判）、`C672` **④ 旧轴**（牙齿探针 = `true`）、`C678` **④ 指纹**（牙齿探针 = `true`）—— 三处正文都写明「环境不支持 → 跳过、跳过 ≠ 通过」。**完全访问档（§4 那一轮）`test-engine` 696 项里 `EPERM` 出现 0 次** ⇒ 三条子判据已在完全访问档**真跑**。

### 6.2 受测件哈希（`git ls-files` 去掉 109 项排除：`ui-v2/dist/`、`_export/`、`_backup/`、`_work/`、`.jxai/`、`node_modules`、`ui-v2.zip` 等）

| 项 | 读数 |
|---|---|
| 集合 | **1265 件 / 38,164,145 B**（比 maint 批多 2 件 = 两张新轴卡） |
| 跑完复查 | **1265 件 / 38,186,140 B**；`missing 0 / added 0 / unreadable 0` |
| **changed 4 件** | `AGENTS.md`、`_memory/MEMORY.md`、`机制交流/112-…`、`机制交流/98-…` —— **全部是父会话（本会话）在 19:27:48–19:28:23 写的四份 Markdown 文档**（起闸窗口内回写末位文档），字节变化 = 本轮新增的集成记录本身 |
| 受测输入（html / `data/` / `_scripts/**` / 基准卡 / `manifest`） | **sha256 + 字节 0 变动**（1261/1261 逐位相同；`manual-checklist.md` 被本档 `baseline-run` 重写后与跑前**逐字节相同**，故未进 changed 列表） |

★ 子会话独立归因（原文摘）：四闸脚本的**写盘点**只有 `baseline-run.mjs:319 → manual-checklist.md` 与 `migrate-fingerprint.mjs:1418 → 存档 JSON`，四份 Markdown 在四闸里出现 0 次写、`test-engine` 里 5 处全是**读**（`fs.readFile`／`docHas470`）⇒ 那 4 个 ` M` 是父会话记账，不是闸造成的；`ce271c3..79d899bf` 的文件面 = **6 个文档、无任何受测件**（时间线：4 件 mtime 19:27:48–19:28:23，`WORKLOG`/报告落在 19:30:08 采样之后）。
★ **如实记时间窗重叠（与 maint 批同型）**：这四份文档**不在任何一道闸的读入口径内**（`test-engine`/`baseline-run`/`schema-check`/`migrate-fingerprint` 只读引擎 html、`data/`、`_scripts/`），且它们的 mtime 早于本档最后一道闸产物（`fp.txt` 19:29:12）⇒ 结论不受影响；子会话按规矩**没有回退**父会话的文档改动。日志：`.jxai\tmp\fieldpos-multi-sandbox\{te,br,schema,fp}.txt`、`hashes-{before,after}.json`、`diff.txt`。

---

## 7. 登记 / 边界 / 没做什么

| 项 | 结论 |
|---|---|
| `DATA_APPROX` | **+0 / −0**（仍 **27 / wired 13**；`suisui_field` 已在 fieldpos 批整条移出，本批只把注释里的「三个轴级输入」改成「三段六格」） |
| 新增 C / J | **无**（C695 扩组、不新增断言号；无新 J） |
| `ui-v2` | **0 行** ⇒ 未跑 UI 测试、**未构建 dist**（四个输入由 `DATA_AXIS_FIELDS` 数据驱动，UI 自动出现） |
| 引擎 html | **0 行**（判据是数据侧一行表达式，求值口仍是 `Mech.buffSuspend`） |
| 已知限制（照旧，交后续批） | ① **至多三段**（第 4 段请拆轴）、每段起止只能是常数（不支持条件表达式/轴行事件）；② 外参只能手填（官方无坐标/时段，默认不离界 ⇒ 默认口径仍可能高估）；③ `suspendIf` 只对**规则侧声明**的 buff 生效（静态 `DATA_BUFFS` 无读取点）；④ **A 口径照旧**（逐击全局，原文主语「队伍中登场角色」）；⑤ 新卡为 `pending`，等人工核后 `--relock=verified`；⑥ J-71 四卡 `verifyNote` 每轮全量重生成都会被打回（既定行为，本轮已恢复；根治需让 `inheritMarks` 连 `verifyNote` 一起按 id 继承，属另一批）；⑦ 第 2 段 `t <=` 这类边界错**卡面看不见**（新卡未采 `7.5`），只能靠 C695 ⑪ 守 —— 如实记 |