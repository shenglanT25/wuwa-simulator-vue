# dmg-r3-emptyblocks-integration · R3 空角色资源批集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`42a8acc2ab238f89051d2713090749fd98de6acc`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r3-emptyblocks`（分支 `parallel/dmg-r3-emptyblocks`，起点 `a8f534318f8a153299b8c0a68743ff2c1ea6a887`）
>
> 来源提交：`8a092344006f2a000fd074da141f0e44e2c93d3f`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r3-emptyblocks.md`、`_work\dmg-r2-qiuluo-integration.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `42a8acc2`（主库起点）＋ `8a092344` = **`72e60c66`**（7 文件 / **+1222 −53**；来源为 +1216 −51，差额 6/2 全部是期望计数与注释改口） |
| 冲突 | **7 文件全部报冲突**，按派单口径逐类处置：`_scripts/test-engine.mjs`（来源 C792–C795 撞主库 C792–C796 ⇒ **顺延 C797–C800**）、`data/机制-状态.js`（`DATA_AXIS_FIELDS` 尾部同点追加 ⇒ **按角色块并集**）、`_scripts/resource-model-admission.json` 与 `ui-v2/build/resourceModelPackagesData.js`（生成件 ⇒ **从合并后数据重算**）、`_scripts/resource-model-runtime-verify.mjs`／`resource-model-runtime-selftest.mjs`／`ui-v2/tests/resourceModelRuntime.test.js`（准入基数与计数字面量 ⇒ 从合并后数据重算 334→**346**、56→**60**） |
| 生产数据 | `data/机制-状态.js` 与来源的唯一差异是主库既有 R2（秋水/洛可可）与 R1（达妮娅 ADR-11）块；**无一行来源内容被删**（`git diff 8a092344 HEAD -- data/机制-状态.js` 的 12 行删除全部落在主库既有块） |
| 断言映射 | 来源 C792/C793/C794/C795 ⇒ **C797/C798/C799/C800**；四块与来源**逐字节相等**（改号后 6,842／8,257／5,277／4,537 字符，判据一字未改） |
| 资源面 | 新增 **12 条资源**（渊武 6 / 桃祈 4 / 维里奈 1 / 秧秧1402 1）、**22 条规则**（5/7/5/5）、**4 个轴行入口**；准入 **346 resources / 346 supported / 0 blocked**，矩阵 sha256 `bfe6f7bc…9660` |
| 数字面 | **0 数字漂移**：12 条资源**均无乘区读者**，1255/1255 逐卡逐位不变、426 轴双跑 0 差异 |
| 核心读数 | test-engine **792/792**｜baseline **1255/1255 漂移 0**｜ui-v2 **478/478**｜runtime **426 轴 0 差异 / 346 准入 / 60 包** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单「无需受限档」，跳过 ≠ 通过）；119.0 s |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json` **差异 0** ⇒ **不新建指纹档、不重锁 baseline** |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,039,610 B** |
| dist SHA-256 | `e701643631a7a9ad6e3747198ed22c271068cd04eaf88381aa48be1f18963d76` |
| SW 版本 | `e701643631a7`（`ui-v2\dist\sw.js` 的 `CACHE_VERSION`，= dist SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 4,039,610 B / SHA-256 同 dist**；三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | R2 集成后（`42a8acc2`） | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `DATA_STATES` 角色块 | 57 | **60** | **+3** | 渊武 / 桃祈 / 秧秧 新建块；维里奈原有空块 |
| `res` 键 | 304 | **316** | **+12** | 渊武 6 / 桃祈 4 / 维里奈 1 / 秧秧 1 |
| `DATA_STATES[*].rules` | 715 | **737** | **+22** | 渊武 5 / 桃祈 7 / 维里奈 +5 / 秧秧 5（`_meta` 通用块 rules 仍 0） |
| 轴行字段 `DATA_AXIS_FIELDS` | 51 | **55** | **+4** | 锋芒 `ywFeng`／磐岩护壁 `tqWall`／光合能量 `wlnGh`／流响 `yyFx` |
| test-engine | 788 | **792** | **+4** | 新增 **C797–C800**；主库 C792–C796 原样保留 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 12 条资源都无乘区读者 ⇒ 逐卡逐位不变（verified 漂移 0 / pending 漂移 0 / exempt 1） |
| ui-v2 测试 | 478 | **478** | 0 | `resourceModelRuntime.test.js` 只改计数（56→60、334→346）与注释，**不增删用例** |
| runtime 轴 / 准入 / 包 | 426 / 334 / 56 | **426 / 346 / 60** | 轴 0｜资源 **+12**｜包 **+4** | 426 轴双跑逐位一致；准入矩阵重冻结 |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变 |
| 内联包 `resourceModelPackagesData.js` | 784,398 B | **814,470 B** | **+30,072 B** | 从合并后生产件重生成（与来源实测同值） |
| `_scripts/resource-model-admission.json` | 269,877 B（`fb886f9e…`） | **279,904 B（`bfe6f7bc…`）** | **+10,027 B** | 12 条资源 + 5 个窗 + 1 个读者门槛（桃祈受击规则） |
| `data/机制-状态.js` | 1,298,557 B | **1,332,563 B** | **+34,006 B** | 来源 +403 行（CRLF 14,097 → 14,500） |
| `dist/index.html` | 3,993,611 B | **4,039,610 B** | **+45,999 B** | A/B 实测：内联包输入 **+19,480 B**、`data/` 输入 **+26,519 B**，两者相加恰等于总差（见 §7.2） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `42a8acc2` | 主库起点（R2 集成报告与 WORKLOG 收尾） |
| `8a092344` | **`72e60c66`** | `feat(res): R3 空角色资源批——渊武/桃祈/维里奈/秧秧1402 建池`；7 文件 / +1222 −53 |
| — | 收尾 docs 提交 | 本报告 + `_memory/WORKLOG.md` 最终登记（主题 `docs(dmg-r3-emptyblocks-integration): 集成验收报告与 WORKLOG 登记`）；未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r3-emptyblocks parallel/dmg-r3-emptyblocks`，只引入提交对象，不改来源分支。
- **冲突 7 处，逐项处置**：

| 文件 | 冲突形态 | 处置 |
|---|---|---|
| `_scripts/test-engine.mjs` | 6 个 hunk：①C743 `pilotsOk` 计数 ②C743 读数文本 ③C743 名称 ④C744 `kindsOk` ⑤C791 之后整段断言块 ⑥同段第二半 | 主库 C792–C796 **原样保留**；来源四块整块**顺延为 C797–C800**（`c792/n792 → c797/n797` … 名称/注释同步改号），**判据一字未改**；四处计数改为合并态 **60 包 / 346 资源**；`FULL_KEYS` 上方「由 C792–C795 的 `runFull()` 臂守」同步改 **C797–C800**（主库同名注释另指 C795/C796，保留） |
| `data/机制-状态.js` | `DATA_AXIS_FIELDS` 尾部单点追加（主库加秋水/洛可可、来源加渊武/桃祈/维里奈/秧秧） | **按角色块并集**：主库两条在前、来源四条接后，闭合括号补齐；`DATA_STATES` 侧自动合并成功 |
| `_scripts/resource-model-admission.json` | 整文件（矩阵戳记/证据锚点/bundle sha） | **不手改数字**：`node _scripts\resource-model-runtime-verify.mjs --admission --write` 从合并后生产件重冻结，`--check` 复验 PASS（346/346/0） |
| `ui-v2/build/resourceModelPackagesData.js` | 整文件（单行 canonical JSON） | `node ui-v2\build\resourceModelPackages.js --write` 从合并后数据重生成，`--check` 复验 PASS（bytes=814470） |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` + 批次注释同一行区 | 保留主库 R2 注释，接来源 R3 注释并把数字改口为合并态（334 → **346**；角色包 61 → **64**／角色 57 → 60）；`ADMISSION_POLICY = { total: 346, supported: 346, blocked: 0 }` |
| `_scripts/resource-model-runtime-selftest.mjs` | 2 处 `expectedSupported` 默认值 | 改 **346**（两处）；文件头「准入 334/334」改 **346/346** 并点名 R3 的 12 条 |
| `ui-v2/tests/resourceModelRuntime.test.js` | 7 个 hunk（注释历史、`test()` 标题、三条计数断言、fp/adm 计数） | 历史并集（R2 334 + R3 +12）；计数改 **60 包 / 346 资源 / 346 准入**；**不增删用例** |

- 落地后核对（`git diff --stat 8a092344 HEAD` 的差异面 = 主库既有历史 + 改号 + 计数）：
  - 来源四块断言与来源**逐字节相等**（去掉号后字符数 6,842／8,257／5,277／4,537 完全相同，`norm(C792–C800→CX)` 后 `==`）。
  - `data/机制-状态.js` 的 12 行删除全部落在主库既有块（秋水 `status`、达妮娅 ADR-11、洛可可 `status`/`res {}`），**来源行 0 删除**。

---

## 3. 本批语义（12 条资源 / 22 条规则 / 4 个入口）

> 原文一律 `_scripts\_appfeng-cache\{1303,1601,1503,1402}.json`；「读者」= Wu 四类（A 数值／B 门槛替换／C 形态窗口／D 段位）—— 本批 12 条资源**均无乘区读者**（只进资源账本/窗口门），故 0 数字漂移。

### 3.1 渊武（appfeng 1303 · 导电·臂铠）—— 新建块（6 资源 / 5 规则）

| 资源 | 声明 | 生成 | 消耗 | 窗口 / 状态 |
|---|---|---|---|---|
| 【锋芒】 | `count max:100 init:100` | ① 场上存在雷之楔时**每秒 +6**（`anyChr`，按事件**整秒补齐**）② 协同攻击 e11 命中 **+5**（雷池窗内 + 1.2 秒 ICD） | e13 万壑雷**消耗所有** | 雷厉风行期间不回复 |
| `ywWedgeUntil` | `window init:-1` | e01 开窗 **+12 秒** | 关窗 = e13 / r1 引爆 | 锋芒「每秒 +6」的窗门 |
| `ywPoolUntil` | `window init:-1` | e01 开窗 **+1.5 秒**（雷池） | 关窗 = e13 / r1 引爆 | 锋芒「协同 +5」的窗门 |
| `ywCoopIcd` | `form init:-1` | e11 命中后 = `t + 1.2` | — | 协同 +5 的 ICD 门 |
| `ywLxUntil` | `window init:-1` | e13 / r1 各 **+10 秒**（雷厉风行） | 到期 | 「不回复」门 + 新楔计时起点 `max(t, ywLxUntil)` |
| `ywLast` | `form init:-1` | e01 时 = `max(t, 雷厉风行截止)` | — | 「每秒 +6」的整秒簿记 |

### 3.2 桃祈（appfeng 1601 · 湮灭·长刃）—— 新建块（4 资源 / 7 规则）

| 资源 | 声明 | 生成 | 消耗 | 窗口 |
|---|---|---|---|---|
| 【磐岩护壁】 | `count max:3 init:3` | e1 固若金汤 **+3**（夹 3） | ① 登场角色**受击 −1**（轴行事件 `damaged`，`anyChr`）② a04 第 4 段普攻**全消**转刚柔化势 ③ C3 起**到期**剩余全转 | 到期窗 `tqWallUntil` |
| 【刚柔化势】 | `count max:3 init:0` | = 护壁**实消量** | 御反之隙 a21/a22/a23 **每段 −1** | — |
| `tqWallUntil` | `window init:-1` | e1 + **30 秒**（**仅 `chainMin:3`**，原文只给 C3 的 30 秒） | 到期转化规则关窗 | 到期转化规则的门 |
| `tqGuardUntil` | `window init:-1` | z1 重击 **+3 秒**（磐岩守势） | 到期 | **只记账**（a11 由玩家排，W-01） |

### 3.3 维里奈（appfeng 1503 · 衍射·音感仪）—— 空块补资源（1 资源 / 5 新规则）

| 资源 | 声明 | 生成 | 消耗 |
|---|---|---|---|
| 【光合能量】 | `count max:4 init:4` | a5 第 5 段普攻 +1；e1 扩繁试验 +1（**C2 起 +2**）；变1 蔓延 +1 | z11 重击·星星花绽放 −1；空11/空12/空13 各 −1 |

### 3.4 秧秧（appfeng 1402 · 气动·迅刀）—— 新建块（1 资源 / 5 规则）

| 资源 | 声明 | 生成 | 消耗 |
|---|---|---|---|
| 【流响】 | `count max:3 init:3` | a4 第 4 段普攻 +1；z11 重击·风吟 +1；e1 流风载域 +1；变1 湛蓝礼赞 +1 | 空11 释羽 **take all** |

> ⚠ 与 `秧秧·玄翎`（1610）的【流响 **100 点**】是两条不同资源（角色键 / 行字段 / 上限都不同）；C800 与既有 C715 各守一段。

### 3.5 UI 入口（`DATA_AXIS_FIELDS`，零新组件，全部由既有数据驱动渲染器承接）

| 角色 | `key` | `row` | `label` | `type` | min/max/def | 位置 → 交互 |
|---|---|---|---|---|---|---|
| 渊武 | 锋芒 | `ywFeng` | 锋芒 | int | 0 / 100 / 100 | 输出轴轴表「渊武资源（轴起手值·仅本角色第一条非事件行生效）」→ 填 0 = 显式从 0 起，留空 = 声明初值，改动立即重算 |
| 桃祈 | 磐岩护壁 | `tqWall` | 磐岩护壁 | int | 0 / 3 / 3 | 同上（标题换角色） |
| 维里奈 | 光合能量 | `wlnGh` | 光合能量 | int | 0 / 4 / 4 | 同上 |
| 秧秧 | 流响 | `yyFx` | 流响 | int | 0 / 3 / 3 | 同上 |

- 资源流转面板：渊武 6 行（锋芒 / 雷之楔 / 雷池 / 协同 ICD / 雷厉风行 / 按秒簿记）、桃祈 4 行、维里奈 1 行、秧秧 1 行，逐行显示前后值与差值（−1 = 窗未开）。
- **未加** `DATA_AXIS_RES_COL`（轴行「资源」列）：四条资源**没有读者**，加上去会造出「填了没人读」的第二入口（审计 I1 同型坑）。

---

## 4. 生成件与准入重算（从合并后数据）

| 项 | 值 |
|---|---|
| 编译视图 `resource-model-compile.mjs --no-write` | 角色包 **64**（角色 60 / N/A 0；通用 4 / 面外 3）｜resources **353**｜windows **71**（`partial 0` / `blocksB1c 0` / errors 0 / violations 0 / reconcile ok(0)） |
| 内联包 | **60 包 / 346 资源**；`--write` → **814,470 B**；`--check` **PASS**（幂等） |
| 准入冻结 | **346 / 346 / 0**；sha256 `bfe6f7bccfb2c7ae063a3ce8eeaa159f6a565c64ae571e1f28bc42ccefbb9660`；`--check` PASS |
| 六维（`summary.dimensions`） | kind 346｜write 340+6na｜reader **41**+305na｜target 3+343na｜unknown **29**+317na｜window **70**+276na |
| 与 R2 的差 | reader 40→**41**（桃祈受击规则的 `if: res.磐岩护壁 > 0` 被适配器记成 threshold PassiveDef，是**资源侧门槛**登记，非乘区读者）；window 65→**70**（+5 窗）；unknown 29→29（本批无未知量） |
| 运行时 loader | `ui-v2\build\resourceModelRuntimeSource.js` **0 行改动**（本批只用既有原语：`count`/`window`/`form`、`gain`/`set`/`take`、`max` 表达式、`chainMin`） |

---

## 5. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r3-emptyblocks-integration\`

| # | 命令 | exit | 实测末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（792 项）**；C792–C796 与 C797–C800 全 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 60 角色/430 轴｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19**；7,916 ms |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0/S0b/S1/S2/S3/S4/S5 各 H=0**；W **72**（S3 71 / S4 1）；`结论：结构契约通过` |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **346/346** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 `compiled=1/effective=1` vs 关闭 `1/0`） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS`；resources **346** / supported **346** / blocked **0**；sha256 `bfe6f7bc…9660` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（25.8 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`；errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check` | 0 | 无输出（另跑 `git -c core.whitespace=cr-at-eol diff --cached --check` 亦 exit 0；`data/机制-状态.js` 保持索引内 CRLF） |

生成件守漂移：`node ui-v2/build/resourceModelPackages.js --check` → `PASS … bytes=814470`；`--admission --check` → PASS。

### 5.1 C797–C800 关键判据（来源原文，未改一字）

| 断言 | 关键读数 |
|---|---|
| **C797 渊武** | 声明 `锋芒[100,100] gen=known`／轴行 `["ywFeng",100,100]`／窗 5 条；成对臂 100/0；每秒 +6 `t6=30`、窗末封顶 `t20=72`；协同 +5「池内 11 / ICD 内 11 / 出池 17」；e13 全消 0 + 引爆楔 −1 + 雷厉风行至 17；窗内开楔后 `t18=6 / t19=12`（**雷厉风行不回复**）；**无读者** 5 击逐位同；反向：摘 tick⇒0、摘 e13 take⇒30、摘协同⇒6，全部逐位还原 ✓ |
| **C798 桃祈** | 声明 `磐岩护壁[3,3,"known"]`／`刚柔化势[3,0]`／轴行 `["tqWall",3,3]`；成对 3/0；e1→3、`a04` 全消 ⇒ `[0,3]`；御反之隙「一段 2 / 三段 0（第 4 段 0 层照打）」；受击（自己/队友）`2/1`；C3 到期 `0/3`（窗 31）、0 链不建 `3/0`；守势窗至 8；无读者 5 击同；反向 5 处全还原 ✓ |
| **C799 维里奈** | 声明 `光合能量[4,4] gen=known`／轴行 `["wlnGh",4,4]`；成对 4/0；生成 `{a5:1,e1c0:1,e1c2:2,bian:1,cap:4}`；消耗 `{z11:0,air:0,zero:0}`；无读者（10 击含 C6 append 同）；反向 3 处全还原 ✓ |
| **C800 秧秧** | 声明 `流响[3,3] gen=known`／轴行 `["yyFx",3,3]`；成对 3/0；生成 `{a4:1,z11:2,e1cap:3}`；释羽清空 `{all:0,zero:0}`；无读者（z21/空11 同轴 4 击同）；反向 2 处全还原 ✓ |

---

## 6. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r3-emptyblocks-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（当前 post-G5-readers 档；本批无伤害变化 ⇒ **不新建指纹档**）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0 |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜792 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / PASS / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**。三次运行均 **9/0/0**、门内项数完全相同：**首轮 119.0 s**（实现提交 `72e60c66` 之后）、**次轮 119.4 s**（本报告与 WORKLOG 落盘后）、**末轮 122.1 s**（收尾 docs 提交后的树上复跑；此后仅动本报告的措辞，`_work/` 不在任何闸的输入里）。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r3-emptyblocks-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 7. 构建与 8787

### 7.1 交付构建

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，1.86 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **4,039,610 B** |
| SHA-256 | `e701643631a7a9ad6e3747198ed22c271068cd04eaf88381aa48be1f18963d76` |
| SW `CACHE_VERSION` | `e701643631a7`（= dist SHA-256 前 12 位） |
| 其它产物 | `manifest.webmanifest` 564 B（SHA `4b726087…56db`）、`sw.js` 2,121 B（SHA `0ccfcab8…5e55`） |
| 可复现 | 同一轮内独立重建（A/B 还原后的 B 点）字节与 SHA 完全相同 |

### 7.2 dist 差额归因（A/B 实测，可加性成立）

| 点 | 输入（`data/机制-状态.js` / 内联包） | dist 字节 | SHA-256 前 16 | 差额 |
|---|---|---:|---|---:|
| A | 均为 `42a8acc2`（批前） | **3,993,611** | `355cc0cfce421 25f` | —（与 R2 交付值逐字节相同 ⇒ 无外来漂移） |
| D | 本批 `data/` ＋ 批前内联包 | **4,013,091** | `36600e51422b5fbc` | **+19,480**（内联包输入贡献） |
| P | 批前 `data/` ＋ 本批内联包 | **4,020,130** | `2e40452df963a1b9` | **+26,519**（`data/` 输入贡献） |
| B | 均为本批 | **4,039,610** | `e701643631a7a9ad` | **+45,999** |

- `19,480 + 26,519 = 45,999` **恰等于** A→B 的总差 ⇒ 两件输入线性贡献，无交互项、无其它路径漂移。
- 引擎 HTML 与 `_scripts/_inline.js` 本批未改（资源只进数据/包）。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`npm run serve -- --port 8787` 起，仍在跑；`serveStatic` 每请求现读 `dist/index.html`，重建后即时生效，**未重启**；本轮两次重复启动都被 `EADDRINUSE` 拒，证明确有单实例在听） |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，4,039,610 B，SHA-256 `e7016436…3d76` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，4,039,610 B，SHA-256 `e7016436…3d76` |
| 逐字节核验 | `fc /b dist local`、`fc /b dist lan`、`fc /b local lan` 均 **`FC: no differences encountered` / exit 0**；另以 Python 逐字节相等三对复核（dist==local==lan 全 True） |

> 说明：该服务是**单文件托管**（对任何非 `/api/*` 路径返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`e701643631a7`）。

---

## 8. 工作树与提交

- 实现提交 `72e60c66` 已包含来源 7 文件（`data/机制-状态.js`、`_scripts/test-engine.mjs`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`）。来源报告 `_work/dmg-r3-emptyblocks.md` **未随提交**（`_work/` 是 ignore 目录，来源 lane 也只在本地写报告，与 R2 的「报告随来源入库」不同，特此点名）。
- 收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-r3-emptyblocks-integration.md`（`_work/` 在 `.gitignore`，用 `git add -f -- <显式路径>`）
- WORKLOG 限额：合并前 **29,205 B**（上限 30,720 B）。为容纳本批集成本行并守住 ACTIVE-SIZE，把已完成的 R2 集成详细行与 R1 集成行压成指针（**保留其 §2 认领行与报告路径**），并把 R2 的 §4 摘要改为归档指针；终态 **29,608 B**，`agent-text-lint --json` 复跑 **ok=true／0 errors／0 warnings／29 passedChecks**（`--strict-path-refs` 同批 0 违规）。
- 既有未跟踪项保持不动、不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`；全程**未使用 `git add -A`**。
- 全程**未推送**。

---

## 9. 剩余边界与下一批建议

1. **本批只接资源账与入口，未接乘区读者**：渊武 C5「雷之楔在场 12 秒 ⇒ 共鸣解放 +50%」与 C6「范围内 def+32%」仍走静态条目；窗口（`ywWedgeUntil`）已备好，接读者会动数字，须单开批并跑 baseline 归因。
2. **四条近似/未建口径待裁**：① 渊武固有【敛光】「离场补雷之楔」——引擎无离场事件源（未建，块内 note 登记）；② 桃祈护壁**基础持续时间**原文未给（0~2 链不建到期，C3 才建 30 秒）；③ 桃祈「磐岩守势期间受击 ⇒ 自动施放后发制人」——需「守势窗 × 受击」自动补技能（W-01 下不自动补，`a11` 由玩家排）；④ 维里奈「消耗 1 层换协奏/治疗」——引擎只有白芷的 `heal` 通路（未接，池子只进资源账）。
3. **`damaged` 事件下的模型臂未被 426 张基准轴覆盖**（现有轴卡里没有「桃祈 + 受击」组合）：本批用一次性对拍（`resourceModelRuntime 1 vs 0`）实测 `total/hits` 逐位相同。建议下批补一张「桃祈 + 受击」输出轴卡，把这条通道钉进 426 轴。
4. **秧秧【流响 3 声】≈ 风袭门槛未建诊断**（W-01 不建吞技能门）；若要可见性，可学灯灯 `res.blocked` 加法做「<3 声」计数，单开小批。
5. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`skipLedger 1`）。若要当「可发布级」证据，需另派受限令牌子会话复跑同批路径与同哈希的 `node _scripts/test-engine.mjs`，末行须同为 **792**。
6. **指纹看不见本批**：12 条资源无乘区读者 ⇒ 426 轴 / 4253 行逐位不变，守门人是 **C797–C800** 的声明层 + 成对臂 + 生成/消耗/窗口读数 + W-01 + 反向 5/5/3/2 层判据。下批给这些资源接读者时，必须新建指纹档并重锁受影响的基准卡。
7. **下一批建议**：① 先做 R4「渊武雷之楔/雷厉风行接乘区读者」（会动数字，同批 baseline 归因 + 重锁）；② 资源缺口批次继续按组报 P0 推进（每批 ≤6 角色）；③ 桃祈「受击轴卡」与 ④ 待裁 6 条并入机制批交 Wu 拍板；⑤ 文档批可顺手统一来源报告与审计文档的行尾（`git diff --cached --check` 口径仍未进 118）。
