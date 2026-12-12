# dmg-r2-qiuluo-integration · R2 秋水/洛可可资源批集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`89c34f020532edcb8c296e4805d2bd03b3dedf54`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r2-qiuluo`（分支 `parallel/dmg-r2-qiuluo`，起点 `a8f534318f8a153299b8c0a68743ff2c1ea6a887`）
>
> 来源提交：`7d528987d183f03375a5c3c9736fd147d411a29e`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r2-qiuluo.md`（本批随来源提交入库）、`_work\dmg-r6-governance-integration.md`、`_memory\ADR.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `89c34f02`（主库起点）＋ `7d528987` = **`c14437a5`**（8 文件 / **+1028 −55**，与来源提交计数一致） |
| 冲突 | **3 处**：`_scripts/test-engine.mjs`（来源 C792/C793 与主库 C792/C793/C794 撞号 ⇒ **顺延 C795/C796**）、`_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js`（后两者为生成件，**按合并后数据重算**）；`_memory/WORKLOG.md` 来源未改 ⇒ 无冲突 |
| 生产数据 | `data/机制-状态.js` **按角色块自动合并**；与来源的唯一差异是主库既有 `dmg-r1-followup` 的达妮娅 ADR-11 块（22 行），秋水/洛可可块与来源逐字一致 |
| C795 / C796 | 来源 C792（秋水）/ C793（洛可可）顺延为 **C795 / C796**；整块 15,192 字符与来源在改号后**逐字节相等**，判据一字未改 |
| 资源面 | 新增 **7 条资源**（秋水 4 / 洛可可 3）、**15 条规则**（+7 / +8）；准入 **334 resources / 334 supported / 0 blocked**，矩阵 sha256 `fb886f9e…f5ee` |
| 数字面 | **0 数字漂移**：7 条资源**均无乘区读者**，1255/1255 逐卡逐位不变、426 轴双跑 0 差异 |
| 核心读数 | test-engine **788/788**｜baseline **1255/1255 漂移 0**｜ui-v2 **478/478**｜runtime **426 轴 0 差异 / 334 准入** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单「无需受限档」，跳过 ≠ 通过）；首轮 129.9 s、收尾 118.9 s，两次均 9/0/0 |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json` **差异 0**（本批无伤害变化 ⇒ **不新建指纹档、不重锁 baseline**） |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **3,993,611 B** |
| dist SHA-256 | `355cc0cfce42125fa95b04c848d3d1f1e7f01fd9303e215e5b47541414fb5e59` |
| SW 版本 | `355cc0cfce42`（`ui-v2\dist\sw.js` 的 `CACHE_VERSION`，= dist SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,993,611 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | R6 集成后（`89c34f02`） | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| test-engine | 786 | **788** | **+2** | 新增 **C795/C796**；主库 C792/C793/C794 原样保留 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 7 条资源都无乘区读者 ⇒ 逐卡逐位不变（权威漂移 0 / 未核漂移 0 / exempt 1） |
| ui-v2 测试 | 478 | **478** | 0 | `resourceModelRuntime.test.js` 只改计数（327 → 334）与注释，**不增删用例** |
| runtime 轴 / 准入 | 426 / 327 | **426 / 334** | 轴 0｜资源 **+7** | 426 轴双跑逐位一致；准入矩阵重冻结（`fb886f9e…`） |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变 |
| 内联包 `resourceModelPackagesData.js` | 767,332 B | **784,398 B** | **+17,066 B** | 从合并后生产件重生成（详见 §4） |
| `_scripts/resource-model-admission.json` | 264,151 B（`d32843a4…`） | **269,877 B（`fb886f9e…`）** | **+5,726 B** | 7 条资源 + 达妮娅 bundle sha 变化（ADR-11 后的合并态） |
| `data/机制-状态.js` | 1,276,038 B | **1,298,557 B** | **+22,519 B** | 来源 +256/−7 行（CRLF 14,097 = 批前 14,085 + 净 12 行） |
| `dist/index.html` | 3,965,397 B | **3,993,611 B** | **+28,214 B** | A/B 实测：内联包输入 **+15,125 B**、`data/` 输入 **+13,089 B**，两者相加恰等于总差（详见 §7.2） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `89c34f02` | 主库起点（R6 治理集成报告与 WORKLOG 收尾） |
| `7d528987` | **`c14437a5`** | `feat(res): 秋水雾滴6/雾化子弹/迷雾潜行 + 洛可可想象力300/珍奇箱/飞跃幻想（dmg-r2-qiuluo）`；8 文件 / +1028 −55 |
| — | 收尾 docs 提交 | 本报告 + `_memory/WORKLOG.md` 最终登记（主题 `docs(dmg-r2-qiuluo-integration): 集成验收报告与 WORKLOG 登记`，哈希以 `git log -1 --oneline` 为准）；未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r2-qiuluo parallel/dmg-r2-qiuluo`，只引入提交对象，不改来源分支。
- **冲突 3 处，全部落在派单预授权面**，逐项处置：

| 文件 | 冲突形态 | 处置 |
|---|---|---|
| `_scripts/test-engine.mjs` | 双方都在 `C791` 之后追加断言块：主库已有 C792（心照世心）/ C793（仇远挑灯问剑）/ C794（H4 oneHit），来源追加自己的 C792（秋水）/ C793（洛可可） | 主库 C792/C793/C794 **原样保留**；来源块整块**顺延为 C795/C796**（变量 `c792/n792 → c795/n795`、`c793/n793 → c796/n796`、`add()` 名称与注释同步改号），**判据一字未改**；`FULL_KEYS` 上方自动合并进来的注释「显式 0 臂由 C792/C793 …」同步改为 **C795/C796**（避免指向主库另外两条断言） |
| `_scripts/resource-model-admission.json` | 整文件（矩阵戳记/证据锚点/bundle sha） | **不手改数字**：`node _scripts\resource-model-runtime-verify.mjs --admission --write` 从合并后生产件重冻结，`--check` 复验 PASS |
| `ui-v2/build/resourceModelPackagesData.js` | 整文件（单行 canonical JSON） | `node ui-v2\build\resourceModelPackages.js --write` 从合并后数据重生成，`--check` 复验 PASS（bytes=784398） |

- 落地后核对（`git diff --stat 7d528987 HEAD` 的差异面 = 主库既有历史 + 改号）：
  - `_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`ui-v2/tests/resourceModelRuntime.test.js` 与来源提交 **空 diff ⇒ 逐字节一致**。
  - `data/机制-状态.js` 与来源的差异只有主库 `dmg-r1-followup` 的达妮娅 ADR-11 块（`git diff -U2 7d528987 HEAD -- data/机制-状态.js` 全部落在 `DATA_STATES.达妮娅` 的 `vpor`/`conformal` 注释与 r31 清空规则）。
  - `_scripts/test-engine.mjs` 与来源的差异逐 hunk 归为三类：主库 R1 收尾（C97/C730/虚质粒子读数）、主库 R6（C792/C793/C794 块）、**本批改号**（C795/C796 与 1 行注释）；无第四类。

---

## 3. 本批语义（7 条资源 / 15 条规则）

> 原文一律 `_scripts\_appfeng-cache\{1403,1606}.json`（`skill[].des` 逐字）；「读者」= Wu 四类（A 数值／B 门槛替换／C 形态窗口／D 段位）—— 本批 7 条资源**均无乘区读者**（只进资源账本/诊断），故 0 数字漂移。

### 3.1 秋水（appfeng 1403 · 气动·佩枪）

| 资源 | 声明 | 生成 | 消耗 | 窗口 / 状态 |
|---|---|---|---|---|
| 【雾滴】 | `max:6 init:6`（原文「上限6点」） | 普攻 a1~a5 / 空中攻击 空1 **穿过【雾气】命中** +1（`t <= res.mist`，与既有 C3 同一判据来源） | 进入【迷雾潜行】按 `qsMistDrink` 换【雾化子弹】（1:1） | — |
| 【雾化子弹】 | `max:9999 init:0`（★ 原文未给上限 ⇒ 9999 只是 schema 哨兵，**不按满值口径**） | e01（移位戏法）+6；潜行期每消耗 1 点雾滴 +1 | 每段 **e11** 射出 1 颗（`take: min(池,1)`，W-01 池空也照打） | — |
| 【迷雾潜行】（`qsStealth`） | `flag init:false` | 穿过【雾气】或穿过【虚实之门】 | — | 退出 = 两窗都过期（★ 原文**没给结束条件**，近似，登记待裁） |
| 【虚实之门】（`qsDoorUntil`） | `window init:-1` | r1（雾里观花）`t+10`（原文「持续10秒」） | 到期 | 10 秒 |

规则 7 条（按数组序，读窗规则排在 a4 写窗规则之前）：③ 穿雾命中 `gain 雾滴:1`、④ 两窗过期 `qsStealth:false`、⑤ 进潜行 `gain 雾化子弹: min(雾滴, qsMistDrink)` + `雾滴 -= qsMistDrink` + 置位、⑥ e01 `gain 雾化子弹:6`、⑦ e11 `take`、⑧ r1 `qsDoorUntil: t+10`；另有既有 ①（e01/e11 开 8 秒雾）、②（C3 穿雾 append）、⑨（a4 开 1.5 秒雾）三条**未改**。

### 3.2 洛可可（appfeng 1606 · 湮灭·臂铠）

| 资源 | 声明 | 生成 | 消耗 | 窗口 / 状态 |
|---|---|---|---|---|
| 【想象力】 | `max:300 init:300` + `gen:"unknown"` + `genWhy` | **已知**：e1 +100、C1（chainMin 1）e1 再 +100、变1 +100；**未知**：常态攻击 +`lokImagHit`、蓄力 +`lokImagCharge`（都默认 0） | z11/z12/z13 各 −100（`min(池,100)`，W-01 不足也照打） | — |
| 【飞跃幻想】（`lokFly`） | `flag init:false` | z01 命中且 `想象力 >= 100`；e1 施放；z11/z12 扣完 100 后 `> 100` | — | ★ 解除条件「不处于空中／处于后台」无轴行事件源 ⇒ 只记账不清除，登记待裁 |
| 【珍奇箱】（`lokBoxUntil`） | `window init:-1` | 延1（掌声鼓励）`t+14`（原文「持续14秒」） | 到期 | 14 秒 |

规则 8 条：① z11~z13 `take 想象力`、② z01 命中 `>=100` 置 `lokFly`、③ z11/z12 **扣完** `>100` 再置位（顺序即语义）、④ e1 置位、⑤ a1~a4/空1/s1 `gain lokImagHit`、⑥ z01 `gain lokImagHit + lokImagCharge`、⑦ e1 `gain 100`、⑧ C1 e1 `gain 100`、⑨ 变1 `gain 100`、⑩ 延1 开窗 14 秒。

### 3.3 未知项与入口（不猜数）

| 轴级输入 | 归属 | 语义 | 默认 | 接通点 |
|---|---|---|---:|---|
| `qsMistDrink` | 秋水 | 每次进入【迷雾潜行】消耗的雾滴数（原文只写「持续消耗」，速率与时长都没给） | 0 | ⑤ 换弹规则 |
| `lokImagHit` | 洛可可 | 常态攻击**单次**回复量（原文「可回复」，没给数） | 0 | ⑤ a1~a4/空1/s1、⑥ z01 |
| `lokImagCharge` | 洛可可 | 蓄力回复总量（原文「蓄力越久能获得越多」，没给数） | 0 | ⑥ z01（蓄力结束自动重击 ⇒ 记在同一拍） |

三条都在 `DATA_AXIS_FIELDS._axis.fields` 声明（`schema-check` S5 双向对账通过），test-engine **C416** 守「清单含这 3 键且默认 0」。

### 3.4 UI 入口与交互（本批零新组件，全部由既有数据驱动渲染器承接）

| 入口 | 位置 | 输入 → 输出 |
|---|---|---|
| 轴行「资源起始值」 | 输出轴轴表的资源列（通用 `DATA_AXIS_FIELDS` 渲染，无角色名分支） | 秋水「雾滴」(6)、洛可可「想象力」(300)；填 0 = 显式从 0 起，留空 = 声明初值 |
| 轴级输入条 | 轴表上方「轴级输入（目标 / 装备 / 面板）」 | 秋水「每次进入【迷雾潜行】消耗的【雾滴】」、洛可可「常态攻击每次回复【想象力】」「蓄力回复（记在重击那一拍）」；默认 0，填了立刻重算 |
| 资源流转台账 | 「资源流转」面板 / 行检查器「检查」抽屉 | 秋水 5 行（`mist` 窗 / 雾滴 / 雾化子弹 / 迷雾潜行 / 虚实之门）+ 洛可可 4 行（想象力 / 飞跃幻想 / 珍奇箱 / 湮灭层数），逐行显示前后值与差值（−1/−99 = 窗未开） |
| 资源异常徽章 | 轴行 / 行检查器 | 洛可可【想象力】显示「生成未知」+ `genWhy`（异常只作元数据，不改伤害） |

---

## 4. 生成件与准入重算（从合并后数据）

| 项 | 值 |
|---|---|
| 编译视图 `resource-model-compile.mjs --no-write` | 角色包 61（角色 57 / N-A 1；通用 4 / 面外 3）｜resources **341**｜windows **66**（`partial 0` / `blocksB1c 0` / errors 0 / violations 0 / reconcile ok(0)） |
| 内联包 | 56 包 / **334 资源**；`--write` → **784,398 B**；`--check` **PASS**（幂等） |
| 准入冻结 | **334 / 334 / 0**；sha256 `fb886f9e9d0234d59e9ec0961a6db6abef94d41b4d8964e14d66ef9333d3f5ee`；`--check` PASS |
| 六维（`summary.dimensions`） | kind 334+0na｜write 328+6na｜reader **40**+294na｜target 3+331na｜unknown **29**（+1 想象力）+305na｜window **65**（+2）+269na |
| 新增 7 条逐资源 | 秋水 `雾滴(count)`/`雾化子弹(count)`/`qsStealth(flag)`/`qsDoorUntil(window)`；洛可可 `想象力(count,unknown)`/`lokFly(flag)`/`lokBoxUntil(window)` —— 全部 `supported`，无 blocked |
| 运行时 loader | `ui-v2\build\resourceModelRuntimeSource.js` **0 行改动**（本批只用既有原语：`unknown`+`axisVal`、`gain`/`set`/`take min(expr)`、`flag`、`window`、`max` 表达式） |

**与来源报告字节数的差异必须点名（都可归因，不是异常）**：

1. 来源 §4 记内联包 `767,857 → 784,923 B`。主库同一起点之后的 `dmg-r1-followup`（ADR-11）**删掉了达妮娅 `conformal#pas1` 门槛被动项**，使内联包从 767,857 **缩到 767,332 B（−525）**；本批在合并态重生成得 **784,398 = 784,923 − 525**，`--check` PASS。
2. 来源 §4 记准入 `reader 41 + 293na`；合并态实测 **40 + 294na**。同一原因：ADR-11 把 r31 的 `if: "res.conformal >= 100"` 从清空规则里拿掉 ⇒ 该 `if` 原本对应的读者消失（41 → 40）；本批 7 条资源均无读者（na +7），总数仍 334。
3. 来源 §0 记 `DATA_STATES 57`；**两树实测均为 58**（在来源克隆与主库分别跑 `schema-check` 皆为 `DATA_STATES 58`）—— 来源报告该数字为笔误，以 `schema-check` 末行为准。

---

## 5. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r2-qiuluo-integration\`

| # | 命令 | exit | 实测末行/关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（788 项）**；C792/C793/C794/C795/C796 全 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 60 角色/430 轴｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19**；7744 ms |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0/S0b/S1/S2/S3/S4/S5 各 H=0**；W **72**（S3 71 / S4 1）；`结构契约通过`；BUFFS 525 / 角色 60 / **DATA_STATES 58** / DATA_MODS 11 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **334/334** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 `compiled=1/effective=1` vs 关闭 `1/0`） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS`；resources **334** / supported **334** / blocked **0**；sha256 `fb886f9e…f5ee` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（25.9 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true；errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check` | 0 | 无输出（另用 `git -c core.whitespace=cr-at-eol diff --check` 复核亦 exit 0；`data/机制-状态.js` 是索引内 CRLF，本批未改行尾） |

生成件守漂移：`node ui-v2/build/resourceModelPackages.js --check` → `PASS … bytes=784398`（exit 0）；`--admission --check` → PASS。

### 5.1 C795 / C796 关键判据（来源原文，未改一字）

| 断言 | 关键读数 |
|---|---|
| **C795 秋水** | 声明 `雾滴[6,6]`／`雾化子弹[9999,0]`／旗标 `[true,false]`／门窗 init `-1`／轴行 `["qsd",6,6]`；成对臂 6 / 0（子弹起手 0）；生成 e01 **6**、穿雾 **1**、无雾 **0**、8 连夹 **6**、空攻 **1**；潜行（drink=3）雾滴 1 / 子弹 7 / 状态 true；过期 t=20 状态 false / 子弹 6；穿门 门窗 11 / 状态 true；e11 射弹 满池 5 / 空池 0；**W-01** e11 伤害逐位同 true；反向：摘雾滴 gain ⇒ 0（还原 1）、摘 e01 gain ⇒ 0（还原 6）、摘 e11 take ⇒ 6（还原 5）、摘 r1 门窗 ⇒ `[-1,false]`（还原 `[11,true]`）、摘潜行置位 ⇒ false（还原 true）；逐字节还原 ✓ |
| **C796 洛可可** | 声明 `想象力[300,300,"unknown"]` + `genWhy`／状态位 init false／窗 init -1／轴行 `["lokI",300,300]`；成对臂 300 / 0；生成 e1 **100**、e1+1 链 **200**、变1 **100**、a1 默认 **0**、三连夹 **300**、a1 填 7 ⇒ **7**、z01 填 7+5 ⇒ **12**；消耗三段 `[200,100,0]`、0 起 0；飞跃幻想 z01 满 true / z01 零 false / e1 零 true / z11(300) true / z11(200) false / z11(150) false；珍奇箱 延1 ⇒ **15**；**W-01** z11 伤害逐位同 true；反向：摘 take ⇒ 300（还原 200）、摘 e1 gain ⇒ 0（还原 100）、摘 z01 状态 ⇒ false（还原 true）、摘延1 窗 ⇒ -1（还原 15）；逐字节还原 ✓ |

---

## 6. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r2-qiuluo-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（当前 post-G5-readers 档；本批无伤害变化 ⇒ **不新建指纹档**）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0 |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜788 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，`countsAsPass=false`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / PASS / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**。两次运行：**首轮 129.9 s**（`2026-12-12T05:46:17Z`，实现提交后）与**收尾 118.9 s**（本报告与 WORKLOG 终态后复跑，覆盖最终交付树；门内 `test-engine` 仍为 **788 项**、`fingerprint` 仍为 4253 行/差异 0），两次均 **9/0/0**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r2-qiuluo-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 7. 构建与 8787

### 7.1 交付构建

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，1.87 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,993,611 B** |
| SHA-256 | `355cc0cfce42125fa95b04c848d3d1f1e7f01fd9303e215e5b47541414fb5e59` |
| SW `CACHE_VERSION` | `355cc0cfce42`（= dist SHA-256 前 12 位） |
| 其它产物 | `manifest.webmanifest` 564 B、`sw.js` 2,121 B |
| 可复现 | 同一轮内 3 次重建（含 A/B 还原后重建）字节与 SHA 完全相同 |

### 7.2 dist 差额归因（A/B 实测，可加性成立）

| 步骤 | 操作 | dist 字节 | 差额 |
|---|---|---:|---:|
| A | `git checkout 89c34f02 -- data/机制-状态.js ui-v2/build/resourceModelPackagesData.js`（撤本批两件 bundle 输入）后重建 | **3,965,397** | —（与 R6 交付值逐字节相同，SHA `7ff2c12f…ab486b`） |
| D | 只把 `data/机制-状态.js` 回退（内联包留本批） | **3,980,522** | **+15,125**（内联包输入贡献） |
| P | 只把内联包回退（`data/` 留本批） | **3,978,486** | **+13,089**（`data/` 输入贡献） |
| B | 两件输入全为本批 | **3,993,611** | **+28,214** |

- `15,125 + 13,089 = 28,214` **恰等于** A→B 的总差 ⇒ 两件输入各自线性贡献，无交互项；本批**没有**来自其它路径的字节漂移。
- 引擎 HTML 与 `_scripts/_inline.js` 本批未改（资源只进数据/包），所以 dist 增量全部来自 Vue bundle 里的数据投影（规则/注释/资源包文本）。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`npm run serve -- --port 8787` 起，2026-12-12 00:30 起在跑；`serveStatic` 每请求现读 `dist/index.html`，构建后即时生效，**未重启**） |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,993,611 B，SHA-256 `355cc0cf…5e59` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,993,611 B，SHA-256 `355cc0cf…5e59` |
| 逐字节核验 | `fc /b dist local`、`fc /b dist lan`、`fc /b local lan` 均 **`FC: no differences encountered` / exit 0** |

> 说明：该服务是**单文件托管**（`serve.mjs` 对任何非 `/api/*` 路径返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`355cc0cfce42`）。

---

## 8. 工作树与提交

- 实现提交 `c14437a5` 已包含来源 8 文件（含来源报告 `_work/dmg-r2-qiuluo.md`，268 行，随来源提交入库）；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-r2-qiuluo-integration.md`（`_work/` 在 `.gitignore`，用 `git add -f -- <显式路径>`）
- WORKLOG 限额：合并前 **29,661 B**（上限 30,720 B）。为容纳本批集成本行并守住 ACTIVE-SIZE，把已完成历史摘要按既有规则压缩成指针（**保留其 §2 认领行与报告路径**）；终态 **29,205 B**，`agent-text-lint --json` 与 `--strict-path-refs` 均 **0 errors / 0 warnings / 0 failedChecks / 29 passedChecks**。
- 既有未跟踪项保持不动、不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`；全程**未使用 `git add -A`**。
- 全程**未推送**。

---

## 9. 剩余边界与下一批建议

1. **本批只接资源账与入口，未接乘区读者**：秋水「穿门攻击 +10%」（`qsDoorUntil` 已在，接 `zone:"atk"` 的窗口条目即可，但**会动数字**，须同批跑 baseline 归因与重锁）；洛可可【珍奇箱】100 点固定伤害（`data\角色-技能.js` 无条目 ⇒ 无事件源；也不冒充声骸技能，否则会给西格莉亚日灵能量等读者送假事件）。
2. **两条近似口径待 Wu 拍板**：① 秋水【迷雾潜行】**结束条件**（原文无秒数、无解除句，现按「雾气窗与门窗都过期」近似）；② 洛可可【飞跃幻想】**解除条件**（「不处于空中／处于后台」无轴行事件源，现只记账不清除）。定下来后各只改一条规则。
3. **三条未知量仍是轴级输入默认 0**（`qsMistDrink` / `lokImagHit` / `lokImagCharge`）：有实测（每秒几点、单次回多少）再换真时序/真数，届时同批补 C795/C796 的读数。
4. **「常态攻击」是否含 z11~z13**（幻想照进现实）本批**不含**（原文单列一节且无回复句）；若 Wu 认定算，⑤ 条 `when.skills` 加 z11/z12/z13 即可，会动资源账不动伤害。
5. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`countsAsPass=false`）。若要当「可发布级」证据，需另派 `workspace-restricted` 子会话复跑同批路径与同哈希的 `node _scripts/test-engine.mjs`，末行须同为 **788**。
6. **来源报告两处笔误已在 §4 点名**（`DATA_STATES 57`、`reader 41`），合并态以主库实测为准；下批若再引用来源数字，请以本报告 §4 的口径覆盖。
7. **指纹看不见本批**：7 条资源无乘区读者 ⇒ 426 轴 / 4253 行逐位不变，守门人是 **C795/C796** 的声明层 + 成对臂 + 生成/消耗读数 + W-01 + 反向五层判据。下批若给这些资源接读者，必须新建指纹档并重锁受影响的基准卡。
8. **下一批建议**：① 先做「秋水穿门 +10%」与「珍奇箱固定伤害」两项**待裁转实施**（各自单开小批、≤2 角色、跑九闸）；② 资源缺口批次继续按「54 条完全缺失」P0 推进（每批 ≤6 角色）；③ 待裁 15 条并入机制批交 Wu 拍板；④ 文档批可顺手统一来源报告与审计文档的行尾（`git diff --cached --check` 口径已写进 R6 报告，仍未进 118）。