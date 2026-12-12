# dmg-r5-scatter-a-integration · R5 数值散点批 A 集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`3aabaaacbd2a415567f2fd0e11bd08cc2efd5a17`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-scatter-a`（分支 `parallel/dmg-r5-scatter-a`）
>
> 来源提交：`fe7c6356735ce51a45d7568068194f4d2e9a5ddf`（实现＋报告同提交），基于 `6752b3e7`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r5-scatter-a.md`、`_work\dmg-r5-system-b-integration.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `3aabaaac`（主库起点）＋ `fe7c6356` = **`1707ca64`**（8 文件 / +2290 −100）；报告随来源提交一并入库；收尾 **`3edb9839`**（`_memory/WORKLOG.md` + 本报告，2 文件 / +267 −6）＋ 其后一条 docs 补记提交（只补收尾提交号与末轮九闸读数，**不涉生产件**） |
| 冲突 | **6 文件冲突**（admission.json / selftest.mjs / verify.mjs / test-engine.mjs / resourceModelPackagesData.js / ui-v2 测试计数）；`data/机制-状态.js` **自动合并 0 冲突**（按角色块） |
| 解冲突口径 | 派单口径全部生效：test-engine 断言块 **C801–C806 → C805–C810**；`data/机制-状态.js` 按角色块并集；admission / 内联包 / runtime-policy / selftest / ui 测试计数 **从合并后数据重算**（359 → **382**） |
| WORKLOG | 来源 lane **未改** `_memory\WORKLOG.md` ⇒ 派单预设的「并集」未触发；本集成提交在收尾时登记 |
| 资源面 | 新增 **23 条资源**（赞妮 1 / 嘉贝莉娜 1 / 洛瑟菈 4 / 陆·赫斯 6 / 珂莱塔 3 / 卡提希娅 8）、**30 条新规则 + 改写 1 条**、**5 个轴行字段**、**3 个轴级输入**；规则总数 **773 → 803** |
| Bundle / 准入 | 角色包 **64**（角色 60 + 通用 4，不变）；资源 **359 → 382**；准入 **382 supported / 0 blocked**（sha256 `b9ad6373…39fa`），`--check` PASS |
| 核心读数 | test-engine **802/802**｜baseline **1255/1255**（漂移 0）｜ui-v2 **478/478**｜runtime **426 轴 0 差异**｜默认臂=显式关闭臂 **426/0**｜selftest **7/7/265**｜schema **H=0 / W=72**｜phase-fields **803 rules 踩点 0** |
| 数字面 | **0 数字漂移**（23 条资源全无乘区读者；唯一语义改动——洛瑟菈 a11 照片门——在基准卡上不触发）；**未重锁任何基准卡**、**不新建指纹档** |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`（sha256 `1f9289ad…285d`）**差异 0 / 登记 0 / 硬失败 0** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**｜`skipLedger 1`（`test-engine@sandbox`，按派单「无需受限档」，跳过 ≠ 通过）｜171.0 s |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,153,811 B** |
| dist SHA-256 | `a2d0189c8b5bc202666219b7a8d38c996dd60c9b9be7ccb58a0d697772d38ce8` |
| SW 版本 | `a2d0189c8b5b`（`ui-v2\dist\sw.js` 的 `CACHE_VERSION` = dist SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 4,153,811 B / SHA-256 同 dist**；`fc /b` 两对比 `no differences encountered` |
| 推送 | **未推送** |

### 1.1 数字变动（相对 R5 体系链批 B 交付 `3aabaaac`）

| 指标 | 批前 `3aabaaac` | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `DATA_STATES` 资源（准入口径） | 359 | **382** | **+23** | 赞妮 1 / 嘉贝莉娜 1 / 洛瑟菈 4 / 陆·赫斯 6 / 珂莱塔 3 / 卡提希娅 8 |
| 准入 supported / blocked | 359 / 0 | **382 / 0** | +23 / 0 | 23 条全部结构合规（六维见 §4） |
| 模型包（角色包 / 资源） | 64 / 359 | **64 / 382** | 0 / +23 | 六人都已有包，包数不动 |
| `DATA_STATES` 规则总数（`phase-fields` 首行） | 773 | **803** | **+30** | 赞妮 4 / 嘉贝莉娜 2 / 洛瑟菈 5（另 1 条改写）/ 陆·赫斯 7 / 珂莱塔 4 / 卡提希娅 8 |
| 编译件 resources / windows | 382 / 71 | **389 / 77** | +7 / **+6** | `resources` = pilots 382 + 7（通用包口径）；windows +6 = 系统链批 B 的 4 条（专注/回声/凝语/统御窗）+ 本批 2 条（镀色晶Until / 显化Until） |
| test-engine | 796 | **802** | **+6** | 新增 C805–C810（来源 C801–C806 顺延） |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 23 条资源无乘区读者；a11 照片门在基准卡上不触发（§5） |
| ui-v2 测试 | 478 | **478** | 0 | 只改计数（359 → 382）与注释，**不增删用例** |
| runtime 轴 / 准入 / 包 | 426 / 359 / 64 | **426 / 382 / 64** | 轴 0｜资源 **+23**｜包 0 | 426 轴双跑逐位一致 |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变 |
| `data/机制-状态.js` | 1,366,611 B | **1,419,216 B** | **+52,605 B** | 与来源 lane 的 +52,605 B **逐字节等量**（并集无交互项） |
| `ui-v2/build/resourceModelPackagesData.js` | 845,069 B | **893,972 B** | **+48,903 B** | 23 条资源 + 5 个轴行字段重编 |
| `_scripts/resource-model-admission.json` | 290,590 B（`cb4414a6…`） | **309,665 B（`b9ad6373…`）** | **+19,075 B** | 23 条资源的准入证据锚点与六维 |
| `dist/index.html` | 4,083,006 B | **4,153,811 B** | **+70,805 B** | A/B 实测：`data/` 输入 +27,389、内联包输入 +43,416，相加 = +70,805（§7.2） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `3aabaaac` | 主库起点（R5 体系链批 B 集成报告补记） |
| `fe7c6356`（`feat(res): R5 数值散点批 A——赞妮/嘉贝莉娜/洛瑟菈/陆·赫斯/珂莱塔/卡提希娅 13 条原文资源`） | **`1707ca64`** | 8 文件 / +2290 −100：`data/机制-状态.js`、`_scripts/test-engine.mjs`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`、新增来源报告 `_work/dmg-r5-scatter-a.md` |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r5-scatter-a parallel/dmg-r5-scatter-a`（只引入提交对象，不改来源分支）。
- cherry-pick 报 **6 处冲突**，逐条处理如下（**冲突即停、按派单口径解，无自行取舍**）：

| 文件 | 冲突实质 | 处理 |
|---|---|---|
| `data/机制-状态.js` | 来源与主库都改同一文件 | **0 冲突**（git 自动合并）：来源的六角色块 + `DATA_AXIS_FIELDS` 尾块与主库的系统链批 B 四角色块互不相邻；`洛瑟菈 rules[1]`（照片门）主库侧未动 ⇒ 直落 |
| `_scripts/test-engine.mjs` | 5 小段（FULL_KEYS / C416 / C477 / C660 / C671 / C673 / C743 / C744 计数）+ 5 大段（新断言块） | 断言块 **C801–C806 → C805–C810**（主库 C801–C804 被系统链批 B 占用，来源整块顺延，判据一字未改）；`FULL_KEYS` 按语义合并（见下）；计数 359 → **382**；C660 stack 36→**39**/layer 6→**9**；C416 轴级输入 +3；C477 洛瑟菈登记下标 3→**8**；C671/C673 的 a41 选择器加 `&& r.set`（同批新增一条无 `set` 的【铭记】清零规则） |
| `_scripts/resource-model-admission.json` | 两侧各自重冻结 | 取主库后 **从合并后数据重算**：`--admission --write` ⇒ 382/382/0，sha `b9ad6373…39fa`；`--check` PASS |
| `ui-v2/build/resourceModelPackagesData.js` | 两侧各自重生成 | 取主库后 `node ui-v2\build\resourceModelPackages.js --write` ⇒ **893,972 B**、`--check` PASS（幂等）；与「从合并后数据现编」逐字节一致 |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` 计数与批次注释 | 取主库后改 **382**，并补齐系统链批 B+本批两段注释（口径：从合并后数据重算） |
| `_scripts/resource-model-runtime-selftest.mjs` | `expectedSupported` 默认值与注释 | 取主库后改 **382**（两处调用点同值） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 处资源计数 | 取主库后改 **382**（含 `fp.counts.*` 与 `adm.*` 断言串），**不增删用例** |

- **`FULL_KEYS` 的规范化（唯一一处非逐字落地的合并）**：来源把本批四条默认满值资源写成一段**重复键**（`"赞妮"`/`"嘉贝莉娜"`/`"陆·赫斯"` 各出现两次，靠 JS 字面量「后写覆盖」生效），另加 `"珂莱塔": ["镜向箔"]`。集成侧改为**并入既有行**（`"赞妮": ["ember","yan","冗余动能"]`、`"嘉贝莉娜": ["yu","zuihuo"]`、`"陆·赫斯": ["layers","energy","日辉庇覆"]`）＋新增 `"珂莱塔": ["镜向箔"]`，**语义等价**（夹具里这四条 init 一律归零，产品默认值由 `runFull()` 臂守），且避免重复键这种隐性写法。C805/C806/C809 的读数与来源报告逐项相同（§6.1）可证等价。
- 落地后核对：`git diff fe7c6356 HEAD -- data/` 只包含系统链批 B 的内容（**19 行删除 = 主库侧更新后的版本**，无本批内容丢失）；`data/机制-状态.js` 体积增量 `+52,605 B` 与来源单侧增量**完全相等** ⇒ 并集无交互项。
- `_work/` 在 `.gitignore` 但 `git ls-files _work/dmg-r5-scatter-a.md` 有输出（随 cherry-pick 落地为已跟踪）；`_work/dmg-r5-scatter-a.md` 由来源提交带入，本批不另行改写。

---

## 3. 语义面（23 条资源 / 30 条新规则 / 5 轴行字段 / 3 轴级输入）

> 原文出处 `_scripts\_appfeng-cache\{1507,1208,1109,1510,1107,1409}.json`（逐字）。本批**只做资源账与入口**：13 条「资源条目」= 23 个 `DATA_STATES` 资源对象，**全部无乘区读者** ⇒ 0 数字漂移。

| 角色（appfeng） | 新增资源 | 生成 / 消耗 / 窗口（要点） | 入口 |
|---|---|---|---|
| 赞妮（1507） | `冗余动能` 1 | 常态攻击 a1~a5/z01/空1/s1、变1、e01、e02 命中各 **+`znKdHit`**（未知量，默认 0）；**a3 另 +10**（原文给数）；**灼焰形态内不获得**（`if: t > res.blazeUntil`）；e11/e12 **`take:"all"`**（W-01 池空照打） | 轴行 `znKd`(100)｜轴级 `znKdHit`(0) |
| 嘉贝莉娜（1208） | `zuihuo`（罪火）1 | 阈限状态（`!res.emo`）五类命中各 **+`gblZuihuoHit`**（默认 0）；e11「罪火转化为等值的净炼火」⇒ **清空**（净炼火仍由既有 `set:{ember:100}` 写） | 轴行 `gblZh`(100)｜轴级 `gblZuihuoHit`(0) |
| 洛瑟菈（1109） | `印象` / `照片` / `impAcc` / `铭记` 4 | 印象五来源**原文全给数**（变奏 100 / 追光 50 / 可圈可点 50 / 补光 25 / 乏善可陈 25）；**每累计回复 50 点自动冲洗 1 张照片**（`impAcc` 记余量、照片封顶 3 不排队）；**a11【遗忘】真的消耗 1 张照片**（0 张时照打、只是不给胶卷/变焦）；C6 追忆中消耗照片 **+1 铭记**，a41【断舍离】清零 | 轴行 `lsImp`(150)/`lsPhoto`(3) |
| 陆·赫斯（1510） | `日辉庇覆` / `日辉Cd` / `续写白昼` / `续写Cd` / `诊律` / `诊律Until` 6 | 日辉 变1 +1、C1 金裁量内 e11/e21/e31 +1、**受击（`on:"damaged"`）−1 + 1 秒 ICD**；「非战斗 >4 秒」无事件源 ⇒ 起手满值承担；续写白昼 **`on:"defeat"` + `killSrc==='hit'` + 目标【集谐·干涉】>0 ⇒ 层数 = 目标层数**，`谐1` 命中且目标有【集谐·偏移】⇒ 清层（1 秒 ICD，**只记账不写目标状态**）；黄金诊律 他自己登场 ⇒ 诊律 false + **+200 日髓能流**、**24 秒后**复位 | 无轴行（防御态/内部簿记）；资源流转台账 6 行 |
| 珂莱塔（1107） | `镜向箔` / `镀色晶` / `镀色晶Until` 3 | 死兆 e31 **+1**（夹 4）；致死以终 e22 且 **满 4 ⇒ 归零**（**口径推定**，原文未写清空，登记待裁）；镀色晶 **22 秒**激活态（z21 末路见行 ⇒ 进冷却、到点复位） | 轴行 `lcMx`(4) |
| 卡提希娅（1409） | 神权/异权/人权**剑之影** 3 + 人权之心/神权之意/异权之力 **hearts** 3 + `显化` / `显化Until` 2 | 召唤 a04 / z01 / e01 各 +1（**20 秒、至多 1 把**，`stack{dur:20,decay:"layer"}`）；空11/空12/空13 **回收全部三把**并分别置位三 hearts；【显化】**12 秒**由轴级 `ktyXhAt` 开窗（默认 -1 = 不建模），到期清 hearts、进入那一拍清【决意】 | 轴级 `ktyXhAt`(-1) |

- **唯一改到既有链的地方**：洛瑟菈 `rules[1]`（a11 遗忘）由「无条件给胶卷/变焦」改为 `if: res.照片 >= 1` + `take: { 照片: 1 }`（原文判据本就是「每次**消耗**【照片】时」）。其余既有条目一条未动。
- **本批只用既有原语**（`gain/take/set/clear`、`flag`、`stack{dur,decay}`、`count`、`window`、`icd`、`max` 表达式、`chainMin`、`axisVal`、`on:damaged/defeat/fieldEnter`）⇒ `ui-v2\build\resourceModelRuntimeSource.js` **0 行改动**。
- **未建/待裁**（与来源报告 §8 逐条一致，原样交接）：赞妮「衔接普攻第3段」时窗无秒数；珂莱塔镜向箔清空时机为推定；陆·赫斯「非战斗 >4 秒」与【续写白昼】目标状态转移（后者会点亮六链乘区读者）；12 点协奏能量；卡提希娅显化暂停/恢复、神权之意+显化风蚀加深 50%（会新增乘区读者）、异权之力复制风蚀；洛瑟菈 C6【怀恋】与【铭记】逐层读者（现仍是静态 `ls_c6_dmg` 满 3 层 600%）。

### 3.1 UI 入口（零新增组件）

| 角色 | 轴行「资源起始值」新字段 | 位置 → 交互 |
|---|---|---|
| 赞妮 | 冗余动能 `znKd`（100/100） | 输出轴轴表「<角色>资源（轴起手值·仅本角色第一条非事件行生效）」→ 填 0 = 显式从 0 起，留空 = 声明初值；改动立即重算 |
| 嘉贝莉娜 | 罪火 `gblZh`（100/100） | 同上 |
| 洛瑟菈 | 印象 `lsImp`（150）/ 照片 `lsPhoto`（3） | 同上（两行） |
| 珂莱塔 | 镜向箔 `lcMx`（4/4） | 同上 |
| 轴级输入条 | `znKdHit`(0) / `gblZuihuoHit`(0) / `ktyXhAt`(**-1 = 不建模**) | 轴表上方「轴级输入（目标 / 装备 / 面板）」段，`DATA_AXIS_FIELDS._axis.fields` 声明，schema S5 双向对账 |
| 资源流转面板 | 赞妮 1 行 / 嘉贝莉娜 1 行 / 洛瑟菈 4 行 / 陆·赫斯 6 行 / 珂莱塔 3 行 / 卡提希娅 8 行 | 「资源流转」与行检查器逐行显示前后值/差值（`-99` = 窗未开）；赞妮【冗余动能】、嘉贝莉娜【罪火】带「生成未知」徽标 + `genWhy` |

- **未加** `DATA_AXIS_RES_COL` / `DATA_AXIS_HINTS`：23 条资源**没有乘区读者**，加进轴行「资源」列会造「填了没人读」的第二入口。

---

## 4. 生成件与准入重算（从合并后数据）

| 项 | 值 |
|---|---|
| 编译 | `node _scripts\resource-model-compile.mjs --no-write` → **角色包 64（角色 60 / 通用 4）/ resources 389 / windows 77（fromEngine 1 / fromInit 1 / init:0→-99 17）/ partial 0 / errors 0 / violations 0 / reconcile ok(0)** |
| 内联包重算 | `node ui-v2\build\resourceModelPackages.js --write` → `changed=true bytes=893972`；`--check` **PASS**（幂等） |
| 准入重冻结 | `node _scripts\resource-model-runtime-verify.mjs --admission --write` → resources **382** / supported **382** / blocked **0**；sha256 `b9ad637319d66ce3b84bd4202d18272c40866f51c7a3837092ab66b20b6739fa`；`--check` **CHECK PASS** |
| 结构契约 | `schema-check`：`BUFFS 525 ｜ 角色 60 ｜ DATA_STATES 61 ｜ DATA_MODS 11`；S0–S5 **H=0**，W **72**（S3 71 / S4 1，与批前一致） |
| 规则矩阵 | `phase-fields`：**803 条 rules**（含通用块 14 条）/ 60 角色 / 26 档位 / 45 字段；**踩点 0 条**、登记例外 0 |
| 六维（批前 359 → 本批 382） | `kind` **382 supported**；`write` 376/6 na；`reader` 45/337 na（**+2 全是 `if` 条件判据**：洛瑟菈.照片 `>= 1`、珂莱塔.镜向箔 `>= 4`，**不是乘区写入**）；`unknown` 33（+2 = 赞妮.冗余动能、嘉贝莉娜.zuihuo 的 `gen:"unknown"`）；`target` 3（不变）；`window` 76（+6 = 系统链批 B 4 + 本批镀色晶Until/显化Until） |

---

## 5. 数字归因（为什么 0 漂移）

| 事实 | 证据 |
|---|---|
| 23 条资源**都没有乘区读者**：规则只用 `gain/take/set/clear`，不写 `add/buff/vuln/mult` | 准入 `reader` 维只有 2 条 supported，且都是 `if` 条件判据；其余 21 条 `na` |
| **唯一改到既有链的地方**：洛瑟菈 a11 的胶卷/变焦生成加了照片门 | `baseline-run` **1255/1255**、权威漂移 **0** / 未核漂移 **0**（未重锁任何卡）；基准卡 `rotation/洛瑟菈@c3.lsModeLong` 里 e21 的 +50 印象持续补满照片 ⇒ 12 次 a11 都有照片可消耗，伤害与账本双不变 |
| 伤害路径一位不动 | 426 轴 flag 关=开 **0 差异**；默认臂=显式关闭臂 **426/0**；指纹 **4253 行差异 0**；`--vs-archive` 差异 0 |
| 资源账**真的在流转**（不是空转） | C805–C810 的生产读数（§6.1）：冗余动能 0→35→100、罪火 7→0 + 净炼火 100、印象 0→100、照片 0→2、铭记 0→1→3→0、日辉 1→0、续写白昼 0→2/3、诊律 true→false→true、镜向箔 0→4→0、三剑之影 1/1/1、显化 13 |
| 来源侧中间态漂移已清除 | 来源报告 §5.1：`impAcc.max` 曾误写 49 导致 `lsModeLong` 事件账本变化，修正 999 后还原三份基准件；**落地提交里 `_scripts/baseline/*` 零改动**（本批 `git diff --stat 3aabaaac HEAD -- _scripts/baseline/` 为空） |

---

## 6. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\\.jxai\\tmp\\dmg-r5-scatter-a-integration\\checks\\`；九闸日志：`C:\002START\鸣潮伤害模拟器2\\_work\\verify\\dmg-r5-scatter-a-integration\\`

| # | 命令 | exit | 实测末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts\test-engine.mjs` | 0 | **全部通过（802 项）**；C805–C810 全 PASS；C801–C804（系统链批 B）原样保留；C416 +3 轴级输入、C660 39 条 stack / layer 9 名、C671/C673 选择器、C477 洛瑟菈下标 8 |
| 2 | `node _scripts\baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 60 角色/430 轴｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 19/19；11,742 ms |
| 3 | `node _scripts\schema-check.mjs` | 0 | **S0–S5 H=0**；W **72**（S3 71 / S4 1）；`结论：结构契约通过` |
| 4 | `node _scripts\resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **382/382** |
| 5 | `… --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 `compiled=1/effective=1` vs 关闭 `1/0`） |
| 6 | `… --admission --check` | 0 | `CHECK PASS`；resources **382** / supported **382** / blocked **0**；sha256 `b9ad6373…39fa` |
| 7 | `node _scripts\resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（35.8 s） |
| 9 | `node _scripts\agent-text-lint.mjs --json` | 0 | `ok=true`；errors **0** / warnings **0** |
| 10 | `node _scripts\doc-code-drift-check.mjs --json` | 0 | `ok=true`；documents **11** / violations **0** |
| 11 | `node _scripts\check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check`（附 `-c core.whitespace=cr-at-eol`） | 0 | 无输出（`data/机制-状态.js` 是 CRLF，按 `cr-at-eol` 判；默认口径下会把每行 CR 报成 trailing whitespace，属误报） |
| 13 | 生成件守漂移 | 0 | `resourceModelPackages.js --check` PASS `bytes=893972`；`--admission --check` PASS 382/382/0 |

### 6.1 C805–C810 关键判据（实测末行摘录）

| 断言 | 关键读数 |
|---|---|
| **C805 赞妮**（来源 C801） | 声明 `冗余动能[100,100,"unknown"]`／轴行 `["znKd",100,100]`／map `znKd`；成对臂 100 / 0；生成 五来源默认 **0**、填 7 ⇒ **35**、a3 填 7+10 ⇒ **17**、5 连夹 **100**；灼焰门 a1 **7** → r01 后仍 **7**；消耗 e11 满池 **0**／显式 0 **0**／e11+e12 **0**／e12 **0**；W-01 e11 伤害逐位同；反向 3 处（摘常态攻击 gain ⇒ 0 还原 7、摘 a3 gain ⇒ 0 还原 17、摘 e11 take ⇒ 100 还原 0）；逐字节还原 ✓ |
| **C806 嘉贝莉娜**（来源 C802） | 声明 `罪火[100,·,"unknown"]`（`run()` 夹具归零后 init 0，产品默认由 `runFull()` 臂 = 100 守）／轴行 `["gblZh",100,100]`／获得规则 `if ["!res.emo"]`；生成 五类默认 **0**、填 7 ⇒ **35**、夹 **100**；转化 罪火 **7 → 0**、净炼火 **100**、`emo` true；恶魔位格门 罪火 **0**；W-01 逐位同；反向（摘 gain ⇒ 0 还原 7、摘 e11 clear ⇒ 7 还原 0）；逐字节还原 ✓ |
| **C807 洛瑟菈**（来源 C803） | 声明 `印象[150,150]`／`照片[3,3]`／`铭记["chain >= 6 ? 3 : 0",0]`／`impAcc max 999`；轴行 `[["lsImp",150,150],["lsPhoto",3,3]]`；成对臂 `[150,3,0]` / `[0,0,0]`；印象 变奏 **100**、追光 **50**、可圈可点 **50**、补光 **25**、乏善可陈 **25**、夹 **150**；冲洗 100⇒**2** 张、50⇒**1**、25+25⇒**1**、单 25⇒**0**；消耗 有照片 ⇒ 照片 **2**/胶卷 **2**，无照片 ⇒ **0/0**；C6 铭记 1 次 **1**、3 次 **3**、断舍离清 **0**、链 0 **0**；W-01 a11 伤害逐位同；反向（摘照片门 ⇒ 胶卷 2 还原 0、摘铭记 gain ⇒ 0 还原 1）；逐字节还原 ✓ |
| **C808 陆·赫斯**（来源 C804） | 声明 `日辉庇覆["chain >= 1 ? 2 : 1"]`／`续写白昼["chain >= 3 ? 4 : 2",0]`／`诊律[true,true]`；成对臂 链0 `[1,0,true]`、链1 `[2,0,true]`、链3 `[2,0,true]`；日辉 变1 **1**、受击后 **0**（Cd **2.2**）、1 秒后再击 **0**；续写白昼 链0 干涉 3 层 ⇒ **2**、链3 ⇒ **3**、0 层 ⇒ **0**、效应账击杀 ⇒ **0**（生产派发 `Mech.onDefeat`）；诊律 登场 ⇒ false/日髓 **200**/截止 **28**、24 秒后复位 **true**；反向 3 处；逐字节还原 ✓ |
| **C809 珂莱塔**（来源 C805） | 声明 `镜向箔[4,·]`／`镀色晶[true,true]`／冷却窗 init −99／轴行 `["lcMx",4,4]`／map `lcMx`；产品默认 **4**；生成 e31×1 **1**、×2 **2**、×6 夹 **4**；消耗 攒满 4 ⇒ e22 **0**、只攒 3 ⇒ **3**；镀色晶 起手 **true**、z21 后 `[false,23]`、t=30 **true**；W-01 e22 逐位同；反向 3 处；逐字节还原 ✓ |
| **C810 卡提希娅**（来源 C806） | 声明 `神权剑之影[1,0,20,"layer"]`／`人权之心[true,false]`／`显化[true,-99]`；召唤 a04 **1**、z01 **1**、e01 **1**、重复 a04 夹 **1**；20 秒到期 **0**；回收 空11 ⇒ `[true,0,0,0]`、空12 ⇒ 神权之意 true、空13 ⇒ 异权之力 true；显化 进入 `[true,13,0]`（含清决意）、退出 `[false,false]`、默认(-1) **false**；反向 3 处；逐字节还原 ✓ |

### 6.2 覆盖面 vs 鉴别力（如实）

- **`baseline` / 指纹看不见**这 23 条无读者资源（只进资源账与诊断）——只能由 C805–C810 的声明层 + 成对臂 + 生成/消耗/窗口读数 + W-01 + 反向判据守（113 §7 的**覆盖面缺口**型）。
- **`schema-check` 看不见行为**：S5 只守轴行字段 / 资源声明 / `initFromAxis` 的形状与双向对账（H=0 说明 23 条声明与 `DATA_AXIS_FIELDS` / `initFromAxis` 全部对齐）；语义（照片门、诊律复位、显化到期清 hearts）只由 C807/C808/C810 守。
- **`phase-fields` 是第三只眼**：30 条新规则全部落在「该档真的读」的格子上（踩点 0）；`on:damaged` / `on:defeat` / `on:fieldEnter` 事件档与 `hit/pre·after` 的 `gain/take/set/clear` 都有矩阵背书。

---

## 7. 九闸与构建

### 7.1 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r5-scatter-a-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（与 R5 批 B / R3 同一档；本批无伤害变化 ⇒ **不新建指纹档、不重锁**）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（登记 0 / 未登记 0 / 硬失败 0） |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜**802 项** / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`；**跳过 ≠ 通过**） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜803 条 rules 踩点 **0** 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜171.0 s**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r5-scatter-a-integration\summary.json`、`metrics.json` 与同目录 `*.log`（首轮日志另存 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r5-scatter-a-integration\verify-run1\`）。

**两轮均 9/0/0、门内项数完全相同**：**首轮 171.0 s**（实现提交 `1707ca64` 后的树上跑）、**末轮 153.2 s**（收尾提交 `3edb9839` 后的树上复跑；此后 `_work/`／`_memory/` 均不在任何闸的输入里，dist 与 8787 读数亦未变）。

### 7.2 交付构建与 dist 差额归因

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，2.18 s） |
| `...\ui-v2\dist\index.html` | **4,153,811 B** |
| SHA-256 | `a2d0189c8b5bc202666219b7a8d38c996dd60c9b9be7ccb58a0d697772d38ce8` |
| SW `CACHE_VERSION` | `a2d0189c8b5b` |
| 其它产物 | `manifest.webmanifest` 564 B（SHA `4b726087…56db`，与批前逐字节相同）、`sw.js` 2,121 B（SHA `1959493f…41d9`） |
| 输入还原自证 | A/B 脚本结束核 `data/机制-状态.js` 与内联包 SHA-256 与开跑前**逐字节相同** |

dist 差额归因（A/B 实测，可加性成立）：

| 点 | 输入（`data/机制-状态.js` / 内联包） | dist 字节 | SHA-256 前 16 | 差额 |
|---|---|---:|---|---:|
| A | 均为 `3aabaaac`（批前） | **4,083,006** | `5c26f5ebfdb7f8df` | —（与上批交付值逐字节相同 ⇒ 无外来漂移） |
| D | 本批 `data/` ＋ 批前内联包 | **4,110,395** | `307a9f6c803184d3` | **+27,389**（`data/` 输入贡献） |
| P | 批前 `data/` ＋ 本批内联包 | **4,126,422** | `144f34b2d782c200` | **+43,416**（内联包输入贡献） |
| B | 均为本批 | **4,153,811** | `a2d0189c8b5bc202` | **+70,805** |

- `27,389 + 43,416 = 70,805` **恰等于** A→B 总差 ⇒ 两件输入线性贡献，无交互项、无其它路径漂移（引擎 HTML、`resourceModelRuntimeSource.js`、`ui-v2/src` 本批均未改）。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`0.0.0.0:8787` LISTENING，启动于 2026-12-12 00:30）；`serveStatic` 每请求现读 `dist/index.html` ⇒ 重建后即时生效，**未重启** |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，4,153,811 B，SHA-256 `a2d0189c…8ce8` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，4,153,811 B，SHA-256 `a2d0189c…8ce8` |
| 逐字节核验 | Node `Buffer.equals` 三对比（`dist==local` / `dist==lan`）**全 true**；另以 `fc.exe /b` 复核 `dist↔local`、`dist↔lan` 均 `FC: no differences encountered`（exit 0） |

> 该服务是**单文件托管**（任何非 `/api/*` 路径都返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`a2d0189c8b5b`）。

---

## 8. 工作树与提交

- 实现提交 `1707ca64` 已包含来源 8 文件（`data/机制-状态.js`、`_scripts/test-engine.mjs`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`、来源报告 `_work/dmg-r5-scatter-a.md`）。
- 收尾只加两条显式路径（本报告 + `_memory\WORKLOG.md`）提交为 **`3edb9839`**（`git diff --cached --name-only` 恰为这两行）：未使用 `git add -A`；`git -c core.whitespace=cr-at-eol diff --cached --check` exit 0。
- WORKLOG 限额：合并前 **30,372 B**（上限 30,720 B）。为容纳本批认领行与 §4 摘要，把 5 条已完成行（`dmg-r6-governance-integration`、`fix-t3-t4-followup-integration`、`fix-t3-t4-followup`、`fix-t2-t5-integration`、`dmg-g6-readers-integration`、`dmg-res-g3`）压成指针（**保留认领行与报告路径**）；终态 **30,693 B**，`agent-text-lint --json` **ok=true／0 errors／0 warnings／29 passedChecks**（`--strict-path-refs` 同批 exit 0）。
- 不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`（四条既有未跟踪，保持原状）、`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交后工作树：`git status --short` 仅剩上述 4 条既有未跟踪项。
- 全程**未推送**。

---

## 9. 剩余边界与下一批建议

1. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`skipLedger 1`），跳过 ≠ 通过。若需「可发布级」证据，另派受限令牌子会话对同批路径/同哈希复跑 `node _scripts/test-engine.mjs`，末行须同为 **802**。
2. **两条口径推定仍挂待裁**：① 珂莱塔【镜向箔】在 e22 且满 4 时归零（原文只说「达到 4 点时…可施放【致死以终】」，未写清空）；② 赞妮 a3 的 +10 不设时窗（原文「一定时间内」无秒数）。
3. **会动数字的读者必须单开批 + 重锁**：陆·赫斯【续写白昼】目标状态转移（会点亮六链 `target['集谐·干涉'] > 0` 乘区读者）、卡提希娅「神权之意 + 显化 ⇒ 风蚀加深 50%」、洛瑟菈【铭记】逐层读者（现仍是静态 `ls_c6_dmg` 满 3 层 600%）。
4. **缺事件源的族**：陆·赫斯「非战斗 >4 秒」、洛瑟菈 C6【怀恋】、卡提希娅显化暂停/恢复、西格莉卡 C2 脱战 —— 与绯雪/丽贝卡脱战族一起等「脱战时刻 / 形态切换」轴级输入（可复用 `fxOutAt` 同款）。
5. **协奏能量账**：陆·赫斯诊律的 12 点协奏能量未接（引擎侧账，`DATA_STATES` 无该资源）——建议与同奏/协奏批次统一。
6. **牌型/队列原语（K1）仍是最大结构缺口**（承 R5 体系链批 B §9-2 判断）：弗洛洛乐声三色、西格莉卡符文「额外一枚不同的/相同的」、卡提希娅「按场上实际把数自动选档」都要它；建好后本批三处近似可一次性收窄。
7. **下一批建议排序**：① 队列原语（K1，先做原语再接语义）→ ② 陆·赫斯【续写白昼】目标状态转移（会动数字：单批 + 逐行归因 + 重锁）→ ③ 卡提希娅神权之意风蚀加深 50%（同上）→ ④ 洛瑟菈【铭记】逐层读者（同上）→ ⑤ 脱战/形态切换轴级输入族（0 漂移，可与 ③④ 并行）→ ⑥ 珂莱塔镜向箔清空口径待 Wu 一句裁定后再动。
8. **不要用「九闸全绿」冒充「机制被守住」**：本批 23 条资源在 baseline/指纹里**完全不可见**，守门人只有 C805–C810；给它们接读者时必须新建指纹档并重锁受影响基准卡（113 §7）。
