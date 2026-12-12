# WORKLOG.md · 当前协作状态

> 本页只保留当前状态、认领规则、最近完成摘要与归档指针，不积累历史认领长表或旧 KPI。

## 1. 认领与并行规则

1. 同一工作区同一时间**只允许一个写者**；其他会话只读或换独立工作区。
2. 跨任务使用独立克隆/目录，最终由唯一集成会话串行合入。
3. 开工前先读本页与 `_memory/MEMORY.md`，在「当前认领」登记会话、范围、开始时间与预计文件；完成、等待或阻塞都须更新状态。
4. 同一文件或同一 `.git` 的写任务串行；后到的让路。掉线接管须先由经理确认并注明来源，不凭时间猜测。
5. 给用户的项目文件路径使用完整绝对路径；提交只加显式路径。

## 2. 当前认领

| 会话/任务 | 范围 | 状态 |
|---|---|---|
| dmg-linna-c3-mofei-card-integration | 来源 `C:\002START\ww-parallel\lane-dmg-linna-c3-mofei-card` 的 `e58fb250`／`4b00dfb9` 按序 cherry-pick、指定检查/九闸/build/8787、集成报告与显式收尾提交 | ✅ 2026-12-12；主库起点 `ae711757`；`e58fb250`→`96b367be`（无冲突）、`4b00dfb9`→`8cc30ef6`（仅 WORKLOG 文档新增行冲突，并集解决）；761/1254/456；425 轴 0 差；准入 293/293/0；九闸 9/0/0（按派单未跑受限档）；dist 3,807,660 B／SHA-256 `9db4558b…a1e29`／SW `9db4558b9a29`；8787 双地址 200 且逐字节一致；报告 `_work/dmg-linna-c3-mofei-card-integration.md`；未推送 |
| ui-stack-flow-integration | 来源 `e0f892cf` cherry-pick、指定检查/九闸/build/8787、集成报告与显式收尾提交 | ✅ 2026-12-12；主库起点 `45b80eac`；`e0f892cf`→`4d93078e`，无冲突；456/759/1251；422轴0差；准入291/291；九闸9/0/0（按派单未跑受限档）；dist 3799544 B／SHA-256 `535754bc…cfff7`／SW `535754bc144d`；8787 双地址200且逐字节一致；报告 `_work/ui-stack-flow-integration.md`；未推送 |
| ui-stack-flow（本 lane · 独立克隆 `lane-ui-stack-flow`，分支 `parallel/ui-stack-flow`，起点 `45b80eac`） | 行检查器「资源流转」纳入 `stack.*`；行级覆盖白名单；res/stack 同键去重；UI 测试与指定全量 | ✅ 2026-12-12；456/456、759/759、1251/1251、422轴0差、291/291、H=0/W=72、lint 0/0/29、文档11/0、路径350/0；报告 `_work/ui-stack-flow.md`；未跑九闸/build/8787；未推送 |
| dmg-linna-c3-mofei-card（本 lane · 独立克隆 `lane-dmg-linna-c3-mofei-card`，分支 `parallel/dmg-linna-c3-mofei-card`，起点 `45b80eac`） | 琳奈 C3 预调色「流光 ≥120」时间门（防双算、逐行归因/重锁）＋ 莫特斐 `songLayers@c4` 多层/窗末边界输出轴卡；模型包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；761/1254/452；425 轴 0 差；293/293/0；报告 `_work/dmg-linna-c3-mofei-card.md`；未跑九闸/build/8787，未推送） |
| dmg-dengdeng-linna-integration | 灯灯 `ec1ba73d`→`9a5ee188`、琳奈 `c0034858`→`308f6dfe` 按序合入；C758-760→C761-763／C758-759→C764-765；289 资源；758/1251/452；422 轴 0 差；九闸 9/0/0；dist 3789015 B／SW 8097a68c514a；8787 双地址一致 | ✅ 报告 `_work/dmg-dengdeng-linna-integration.md`；未推送 |
| dmg-jingran-xingtu-integration | 1ddf5aa0→a30b9d58；284/284；753/1251/452；422轴0差；九闸9/0/0；dist 3765005 B／SW 6fd3f5baa1c7；8787✓ | ✅报告 _work/dmg-jingran-xingtu-integration.md；未推送 |
| dmg-res-g4-integration | 源87c02bdd合入/验收/build/8787 | ✅ 2026-12-12；主库起点 `86e9e4c0`→`beac8fd2`；冲突 3 文件按主库口径解决；53 包/282 资源/282 准入；752/1251/452；422 轴 0 差异；九闸 9/0/0；dist 3,758,358 B／SW `6b2a2dd78b1f`；8787 双地址逐字节一致；报告 `_work/dmg-res-g4-integration.md`；未推送 |
| dmg-cardo-c3-integration | 源347964ad合入、验收/build/8787 | ✅ 2026-12-12；347964ad→ac63fe59；748/1251/452；422轴0差；九闸9/0/0；8787一致；_work/dmg-cardo-c3-integration.md；未推送 |
| dmg-res-runtime-b5c-integration | 来源 `0341a7ab` cherry-pick、检查/九闸/build/8787、报告与显式提交 | ✅ 2026-12-12；主库起点 `8614617c`；来源 `0341a7ab`→`75f956db`，无冲突；28/451/742/1246；417 轴默认=显式关闭 0 差异；准入 264/264/0；七类自证 7/7；九闸 9/0/0；dist 3685672 B／SHA-256 `449b81f5…88dca`／SW `449b81f5091a`；8787 双地址 200 且逐字节一致；报告 `_work/dmg-res-runtime-b5c-integration.md`；未跑受限档、未推送 |
| dmg-res-runtime-b5c（本 lane · 独立克隆 `lane-dmg-res-runtime-b5c`，分支 `parallel/dmg-res-runtime-b5c`，起点 `8614617c`） | B5c 正式默认开启（保留显式关闭）：`RESOURCE_MODEL_RUNTIME_DEFAULT` 0→1、UI 默认选项跟随 `flag.compiled`、显式关闭落 0 回 legacy、`--default-vs-explicit-off` 全库对拍、C743/C745 扩、准入重冻结 | ✅ 完成（2026-12-12；417 轴默认=显式关闭 0 差异、28/28、451/451、742/742、1246/1246、schema H=0/W=72；报告 `_work/dmg-res-runtime-b5c.md`；未 build/8787/推送） |
| 历史集成批（dmg-res-runtime-b1b~b5c、b2a~b3、agent-* 等 23 项） | 逐版范围、读数与报告指针见 Git 历史与 `_work/*-integration.md`；本页按 ACTIVE-SIZE 限额不再保留长表 | ✅ 已归档 |
| dmg-mofei-layers-integration | 莫特斐 `cab039cc`→`fa2e36ba`、`855433fd`→`6bca3e1d`；C758→**C766**（景燃/灯灯/琳奈编号保留）；资源 289→291；759/1251/452；422 轴 0 差；九闸 9/0/0；dist 3,799,191 B／SW `5fea15e3d4fd`；8787 双地址逐字节一致 | ✅ 报告 `_work/dmg-mofei-integration.md`；未推送 |

## 3. 等待 / 阻塞

当前无。权限、验收资源或外部依赖阻塞应在此点名，并写明解除条件。

## 4. 最近完成摘要

- **琳奈 C3 预调色时间门 + 莫特斐多层轴集成验收**：来源 `e58fb250`／`4b00dfb9` 已按序 cherry-pick 为主库 `96b367be`／`8cc30ef6`；实现零冲突，`4b00dfb9` 仅 `_memory/WORKLOG.md` 文档新增行冲突，按并集保留双方记录。琳奈 C3 删 manual 满层入口、`yudiao.init` 25→0，按原文接战斗/非战斗 × 流光高/低四分支时间门（`linYdMode`/`linYdLast` 簿记 + `linCombat` 轴级输入），e11 拍暂停获得、结束清空；防双算：manual 规则 0、静态旧副本 0、读者 1。新增 `琳奈.c3PrecolorGain@c3`（53,455）／`c3PrecolorLoss@c3`（58,174）／`莫特斐.songLayers@c4`（24,290，17.5 窗末仍有 `mtf_song_dmg`、17.6 回基）。指纹对旧档仅琳奈 @3/@6 的 t=4 e11 两行变化（−53,455.653156／−58,899.686434），Σ逐行 Δ = 整轴 Δ，新档 4,245 行 `--vs-archive` 0 差；既有 60 卡 426 轴 0 漂移。53 包/293 资源/293 准入（+2 内部簿记，sha256 `3bc9ecd0…`）；test-engine 761、baseline 1254、ui-v2 456、runtime 425 轴 0 差、默认=显式关闭 425/0、selftest 7/7、schema H=0/W=72、lint 0/0/29、文档 11/0、路径 350/0；九闸 **9/0/0**（`test-engine@sandbox` 按派单未跑，skipLedger 1）。build 226 modules，dist 3,807,660 B／SHA-256 `9db4558b9a29080605d5a544b6bfb41fcef8f3b7573ba2e291df468170ba1e29`／SW `9db4558b9a29`；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-linna-c3-mofei-card-integration.md`；未提交 dist、未推送。
- **资源流转表纳入 stack 资源集成**：来源 `e0f892cf` 已 cherry-pick 为主库 `4d93078e`，无冲突。行检查器资源流转先收角色 `res`、再补 `stack` 独有键，同键 `res` 优先；通用套装块走 `Mech.genDefOf` 生产合并口；flag/时间戳/ICD/世代等内部键仍默认折叠。456/456、759/759、1251/1251；422 轴默认模型与 legacy 逐位一致、差异 0；准入 291/291/0；schema H=0/W=72；lint 0/0/29、文档 11/0、路径 350/0；九闸 9/0/0（`test-engine@sandbox` 按派单未跑，skipLedger 1）。build 226 modules，dist 3799544 B／SHA-256 `535754bc144dc8c94d76286f05f7af5d5f5628bb811ce2bb5d21d395c05cfff7`／SW `535754bc144d`；8787 双地址 200 且逐字节等于 dist。报告 `_work/ui-stack-flow-integration.md`；未提交 dist、未推送。
- **琳奈 C3 预调色门 + 莫特斐多层专用轴**：独立克隆 `C:\002START\ww-parallel\lane-dmg-linna-c3-mofei-card`（`--no-hardlinks`、`.git` 独立无 alternates、分支 `parallel/dmg-linna-c3-mofei-card`、起点 `45b80eac`）。琳奈删除 manual 满层入口、`yudiao.init` 25→0，按原文接战斗/非战斗 × 流光高/低四分支时间门（`linYdLast`/`linYdMode` + `linCombat`），e11 期间暂停获得、结束清空；唯一读者仍是 e11 的 55%/层。新增 `琳奈.c3PrecolorGain@c3`／`c3PrecolorLoss@c3` 与 `莫特斐.songLayers@c4`；莫特斐卡在 17.5 窗末有 `mtf_song_dmg`、17.6 窗外回基。指纹琳奈 @3/@6 仅 e11 行变化（−53,455.653／−58,899.686），新档案 4,245 行 `--vs-archive` 0 差；既有基准卡 0 漂移、新增 3 卡。53 包/293 资源/293 准入；test-engine 761、baseline 1254、ui-v2 452、runtime 425 轴 0 差、默认=显式关闭 425/0、selftest 7/7、schema H=0/W=72、lint 0/0/29、文档 11/0、路径 350/0；未跑九闸/build/8787，未推送。

- **灯灯+琳奈双批集成**：ec1ba73d→9a5ee188、c0034858→308f6dfe；C758-760→C761-763、C758-759→C764-765；灯灯4卡重锁+11,005.433×3、+26,981.349；琳奈0漂移；289资源/289准入；758/1251/452；422轴0差；九闸9/0/0；dist 3,789,015 B／SW 8097a68c514a；8787双地址逐字节一致；报告 _work/dmg-dengdeng-linna-integration.md；未推送。

- **G4 缺失资源集成**：87c02bdd→beac8fd2；9资源/21规则，53包/282资源/282准入；752/1251/452，422轴0差；九闸9/0/0；dist 3,758,358 B／SW 6b2a2dd78b1f；8787 双地址一致；报告 _work/dmg-res-g4-integration.md；未推送。

- **P0 四角色资源接真集成**：361d0e47→e46ae351；9资源/16规则，52包/273资源/273准入；746/1246/451，417轴0差，九闸9/0/0；报告 _work/dmg-res-p0-integration.md；未推送。

- **莫特斐加强音层数集成**：`cab039cc`→`fa2e36ba`、`855433fd`→`6bca3e1d`；C758→**C766**；`stack.加强音`（1.5%/层·≤50·窗末重置·0.35s ICD）+ `mtSongIcd` ⇒ 53 包/291 资源/291 准入；三张 rotation 重锁 +19.375/+21.765/+47.144（指纹三段 +8.500/+9.086/+20.087）；759/1251/452；422 轴 0 差、默认臂=显式关闭 422/0；九闸 9/0/0；dist 3,799,191 B／SHA-256 `5fea15e3…f38a76`／SW `5fea15e3d4fd`；8787 双地址 200 且逐字节等于 dist；新档 `fp-archive-mofei-layers.json`（4,245 行），旧档保留；报告 `_work/dmg-mofei-integration.md`；未推送。
- **B5c 伤害资源统一模型正式默认开启集成验收**：来源 `0341a7ab` 已 cherry-pick 为主库 `75f956db`，无冲突。构建期默认 0→1，显式关闭保存 `resourceModelRuntime:0` 回 legacy，`RESOURCE_MODEL_RUNTIME=0` 保留构建期关闸；UI 默认选项跟随 `flag.compiled`，状态块显示 compiled/runtime/effective 0/1 读数。417 轴默认=显式关闭逐位一致；runtime/UI 28/28、ui-v2 451/451、test-engine 742/742、baseline 1246/1246（漂移 0）、schema H=0/W=72、准入 264/264/0、七类自证 7/7、lint 0/0/29、文档 11/0、路径 350/0；九闸 9/0/0。build 226 modules，dist 3685672 B／SHA-256 `449b81f5…88dca`／SW `449b81f5091a`；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-res-runtime-b5c-integration.md`；未提交 dist、未跑受限档、未推送。

- **B5c 伤害资源统一模型正式默认开启（保留显式关闭）**：独立克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b5c`（`--no-hardlinks`、`.git` 独立无 alternates、分支 `parallel/dmg-res-runtime-b5c`、起点 `8614617c`）。构建期常量 `RESOURCE_MODEL_RUNTIME_DEFAULT` **0→1**（`RESOURCE_MODEL_RUNTIME=0` 保留为构建期关闸）；`flag` 三态改 0/1 读数（`compiled`/`runtime`/`effective`），`result.resourceModelRuntime.fingerprint.flag` 同源留痕 `effective=1/compiled=1`。UI「统一资源模型运行时」默认选项改读 `flag.compiled`（不再硬编码），提交仍是「开启=1 / 关闭=null」，`teamStore` 把 null 落成**显式 0**（默认开启后删键 = 回到开启，用户会关不掉）——显式关闭随方案/工作区往返并回 legacy。新增 `resource-model-runtime-verify.mjs --default-vs-explicit-off`（默认臂 vs 显式关闭臂**全库 417 轴**逐位对拍 + 两臂读数），接入 `test-engine` C745；C743 增「默认开启 + 显式关闭回 legacy + 0/1 读数」结构判据。readings：417 轴默认=显式关闭 **0 差异**、runtime/UI 专项 **28/28**、ui-v2 **451/451**、test-engine **742/742**、baseline-run **1246/1246**（漂移 0）、schema **H=0/W=72**、admission `--check` PASS（264/264/0、sha256 `357dbed0…`）、七类自证 7/7、lint 0/0/29、文档 11/0、路径 350/0；九闸 9/0/0。报告 `_work/dmg-res-runtime-b5c.md`；未 build／8787／推送。

- **B4 伤害资源统一模型集成验收**：来源 `56628dac`／`f639cdc0`／`706f9483`／`1b0a36f7` 已按序 cherry-pick 为主库 `d699e61f`／`39196aa4`／`874bf222`／`ac81a710`，无冲突。55 个编译角色包（51 个有偿包 / 264 资源 + 4 个 N/A）全部内联；逐资源准入 **supported 227 / blocked 37**，未准入 fail-closed；规则门抽 16 条 `threshold` 只读镜像；千咲⑥正式卡 `cum 375489`、`rule 6 t=8 34→38`；UI 增只读状态与实验开关，默认关闭。runtime 19/19、UI 专项 7/7、ui-v2 449/449、test-engine 742/742、baseline-run 1246/1246（漂移 0）、schema H=0/W=72、lint 0/0/29、文档漂移 0、路径 0；全库 417 轴 flag 关=开逐位一致。完整九闸 **9/0/0**（`test-engine@sandbox` 按派单不跑，skipLedger 1）。build 226 modules，`dist/index.html` 3681163 B／SHA-256 `5e16a5f8addc48aaddf33748280c125d7c9d1c402b680bcc3edeed6cae09bd84`／SW `5e16a5f8addc`；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-res-runtime-b4-integration.md`；未提交 dist、未推送。

- **B5a 伤害资源统一模型（清理 37 条 blocked，仍默认关闭）**：独立克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b5a`（`--no-hardlinks`、`.git` 独立无 alternates、分支 `parallel/dmg-res-runtime-b5a`、起点 `cba260cb`）。B4 的 **37 条 blocked 全部清零**（supported 264/264）：七类根因逐条给原文/引擎证据——amount 读外参 10 条（纯 axisVal 仍 unknown + consume unknown 接管 / 其余 expr 带 `amount.inputs[]`）、写点 icd 5 条（`StateWriteDef.icd`）、kind 判 stack 无数据宿 12 条（数据面优先 count、internal 保留 max）、flag 带 clear 3 条（与 schema C8 同口径）、零写条目 5 条（`engineGain`/`inputOnly`/`param` 三态、steps=0）、开窗写法 2 条（`t + (表达式)`）、`role:'refresh'` 1 条（refresh + `max(...)` keep）。补 **⑬b `_rmRuleKeyOrder` 成对断言**：摘掉排序 ⇒ 卡提希娅 3 条轴必红（−12,943.885/−30,474.447/−220,323.886），还原逐位复绿。读数：`--verify` **417 轴/差异 0/264**；七类 `--chars` 定向复核 82/29/74/19/27/25/8 轴全 0；runtime 20/20、UI 7/7、ui-v2 **450/450**、test-engine **742/742**、baseline **1246/1246**（漂移 0）、schema H=0/W=72、lint 0/0、文档 0、路径 0；内联件 588,917 B。未跑九闸/build/8787/未推送；报告 `_work/dmg-res-runtime-b5a.md`。

- **B4 伤害资源统一模型（生产包全覆盖 + 迁移准入 + UI/旧轴兼容，仍默认关闭）**：独立克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b4`（`--no-hardlinks`、无 alternates、分支 `parallel/dmg-res-runtime-b4`、起点 `7523e2cb`）。投影从 17 条 pilot 样板扩到**全库 51 个角色包 / 264 条资源**（`b4-runtime/1` 视图只留 loader 契约字段，内联件 587,669 B），loader 新增**逐资源准入**（kind/写口/读者/unknown/target/window 六维 + 构建期 deny，`supported 227 / blocked 37`，未准入 fail-closed 且数字回 legacy）；adapter 从**规则门**抽 16 条 `threshold` 只读镜像（`enforcedBy:'ruleGate'`，schema 禁 per/value/buffRef ⇒ 与引擎 if 二选一），reconcile 增「规则门 ↔ 镜像」一对；修掉一处真缺陷——同规则多资源处理次序必须按引擎 op 序（卡提希娅 决意层/决意 曾差 3 条轴，修后归零）；补 `千咲.qxRule6@c6` 正式输出轴卡（9 步/链 6/双怪，cum 375489，`rule 6 t=8 34→38`）；UI 增只读状态 + 可选开关（默认关闭、小屏换行流式）；旧轴/方案/轴卡无模型字段一律走旧路径。读数：runtime 19/19、UI 专项 7/7、ui-v2 449/449、test-engine 742/742（C743/C744 扩 + 新增 C745 全库双跑）、baseline-run **1246/1246**（漂移 0）、schema H=0/W=72、lint 0/0、文档漂移 0、路径 0；`--verify` 417 轴 flag 关=开逐位一致。未跑九闸／build／8787／未推送；报告 `_work/dmg-res-runtime-b4.md`。
- **更早批次摘要（B1d～B5a、B2a～B3 等）**：已按 ACTIVE-SIZE 限额归档；原文从 Git 历史（本文件被精简前的提交）与 `_work/` 对应报告读取。
## 5. 归档指针

- 逐版提交与合并证据：Git 历史（按提交号、批次标签与路径检索）。
- 批次验收原文：`_work/`、`_work/verify/<标签>/`；这些历史报告不是活跃规范。
- 测试纪律历史论证：`机制交流/26-声明化迁移台账.md`；施工入口以 113 为准。
- 技能分段实施/审查：115/116 已归档（`git show 2f3ed027:机制交流/115-技能分段实施记录.md`），仅作历史记录；活跃规格为 114。
- 旧版 WORKLOG 的完整认领表：从本文件被精简前的 Git 提交读取，不在本页复制。
