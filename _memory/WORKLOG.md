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
| dmg-res-runtime-b3-integration | 来源 `abe0035d` 合入、检查、九闸、build、8787、报告与显式路径提交 | ✅ 完成（2026-12-12；`abe0035d`→`9896f17e`；17/440/741/1245；九闸 9/0/0；dist 3235727 B／SW `9ffaf143c0d8`；8787 双地址逐字节一致；未推送） |
| dmg-res-runtime-b3（本 lane · 独立克隆 `lane-dmg-res-runtime-b3`，分支 `parallel/dmg-res-runtime-b3`，起点 `7e320177`） | loader B3（读者四族 linear/conditional/threshold/获得触发、`AxisIn.provided` 区分显式0与未提供、千咲⑥ 实轴、一角色一包多资源、`report().fingerprint` 审计）、pilot 13→17、runtime 专项十六组（17 条）、test-engine C743/C744、报告与显式路径提交 | ✅ 完成（2026-12-12；runtime 17/17、ui-v2 440/440、test-engine 741/741（C743 子进程 pass=17）、baseline-run 1245/1245（漂移 0／未核 0／exempt 1／闸2 19 类）、schema H=0/W=72、lint 0/0/29、文档漂移 0、路径 0；生成件 89,767 B sha256 `df039ff3…`；未跑九闸／未 build／未跑 8787／未推送；报告 `_work/dmg-res-runtime-b3.md`） |
| dmg-res-runtime-b2c-integration（本会话） | 来源 `0da9b119`／`861f8025` 按序 cherry-pick、指定检查、九闸终验、ui-v2 build、8787 两地址字节核验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-12；主库起点 `17d0787a`；来源 `0da9b119`→主库 `1babef52`、`861f8025`→`a3176bdb`；runtime 专项 14/14、ui-v2 437/437、test-engine 741/741、baseline-run 1245/1245（漂移 0）、schema H=0/W=72；九闸 9/0/0；build `dist/index.html` 3202915 B／SHA-256 `4709089179ab…07bec`／SW `4709089179ab`；8787 两地址 200 且逐字节等于 dist；报告 `_work/dmg-res-runtime-b2c-integration.md`；未跑受限档、未推送） |
| dmg-res-runtime-b2c（本 lane · 独立克隆 `lane-dmg-res-runtime-b2c`，分支 `parallel/dmg-res-runtime-b2c`，起点 `17d0787a`） | loader B2c 五件（同规则 take→gain 有序 / 一角色多 pilot / 带 target 步的写点按目标分桶 / passives+anomalies 读数接入 result / unknown+param 走轴级输入）、pilot 5→13、runtime 专项十组（14 条）、test-engine C743/C744、报告与显式路径提交 | ✅ 完成（2026-12-12；runtime 专项 14/14、ui-v2 437/437、test-engine 741/741、baseline-run 1245/1245（权威漂移 0／未核漂移 0／exempt 1／闸2 19/19）、schema H=0/W=72、lint 0/0/29、文档漂移 0、路径 0；生成件 69,914 B sha256 `d53d5f63…`；未跑九闸／未 build／未跑 8787／未推送；报告 `_work/dmg-res-runtime-b2c.md`） |
| dmg-res-runtime-b2b-integration（本会话） | 来源 `24f477ce`／`21daad52` 按序 cherry-pick、指定检查、九闸终验、ui-v2 build、8787 两地址字节核验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-12；主库起点 `2d3e6233`；来源 `24f477ce`→主库 `d9d2d281`、`21daad52`→`f0b85b9a`；runtime 专项 8/8、ui-v2 431/431、test-engine 741/741、baseline-run 1245/1245（漂移 0）、schema H=0/W=72；九闸 9/0/0；build `dist/index.html` 3150321 B／SHA-256 `58a5270d…73fe`／SW `58a5270df574`；8787 两地址 200 且逐字节等于 dist；报告 `_work/dmg-res-runtime-b2b-integration.md`；未跑受限档、未推送） |
| dmg-res-runtime-b2a-integration（本会话） | 来源 `281b9e3e` cherry-pick、指定检查、九闸终验、ui-v2 build、8787 两地址字节核验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-12；主库起点 `1aef84e0`；来源 `281b9e3e`→主库 `f3a98a68`；runtime 专项 8/8、ui-v2 431/431、test-engine 740/740、baseline-run 1245/1245、schema H=0/W=72；九闸 9/0/0；build `dist/index.html` 3124130 B／SHA-256 `a5d27c56…67bf`／SW `a5d27c56f0ef`；8787 两地址 200 且逐字节等于 dist；报告 `_work/dmg-res-runtime-b2a-integration.md`；未跑受限档、未推送） |
| dmg-res-model-b1e（本 lane · 独立克隆 `lane-dmg-res-model-b1e`，分支 `parallel/dmg-res-model-b1e`，起点 `eb51e621`） | `心.chilingArm` 处置（typed `open.fromEngine` 桥接）、16 条 `init:0` 在模型包继续 -99、秋水 `mist`／莫特斐 `mtWin` t=0 首拍、弗洛洛 `cmdUntil` 提前结束成对、新增 `resource-model-compile.mjs`（55 包 validate + 确定性编译）、schema/adapter/test/selftest 更新、报告与显式路径提交 | ✅ 完成（2026-12-11；schema 自检 90/90、adapter 45/45、compile 9/9；`node --test` 54/54；dry-run exit 0，errors=0／violations=0／blocksB1c=0／windows.partial=0／reconcile mismatches=0；编译 59 包；报告 `_work/dmg-res-model-b1e.md`；未跑九闸/build、未推送） |
| dmg-res-model-b1d-integration（本会话） | 来源 `2615bee0`／`3f029fee` 按序 cherry-pick、指定检查、adapter dry-run、九闸终验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `c211f35d`；来源 `2615bee0`→主库 `6f017fe1`、`3f029fee`→主库 `f4d7b779`；自检 79/79、41/41，单测 45/45；dry-run 预期 exit 1（errors=0/violations=0/unmapped=454/blocksB1c=1/reconcile mismatches=0）；九闸 9/0/0；报告 `_work/dmg-res-model-b1d-integration.md`） |
| dmg-res-model-b1c-integration（本会话） | 来源 `1a7d5cbc` cherry-pick、指定检查、adapter dry-run、九闸终验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `fa121934`；来源 `1a7d5cbc`→主库 `93d9c08f`；自检 67/67、36/36，单测 43/43；dry-run 预期 exit 1（errors=0/violations=3/unmapped=478/blocksB1c=23/reconcile mismatches=0）；九闸 9/0/0；报告 `_work/dmg-res-model-b1c-integration.md`） |
| agent-text-audit-completion（本会话） | 来源 `f6869d78`／`22ff589e` 串行合入、WORKLOG 冲突按派单保留主库、指定检查、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `997fa532`；`f6869d78`→`a25b5024`、`22ff589e`→`005dfade`；九闸 9/0/0；报告 `_work/agent-text-audit-completion-2026-12-11.md`） |
| agent-t3-d-integration（本会话） | T3-D2 `baf37ed7` 与 T3-D3 `13426d85` 串行合入、指定检查、D-1/归档保护核对、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `e5d37e32`；来源 `baf37ed7`→主库 `9693615d`、`13426d85`→主库 `c70e3e1c`；九闸 9/0/0；报告 `_work/agent-t3-d-integration.md`） |
| dmg-res-model-b1a-integration（本会话） | 来源 `3271d9e0` 串行合入、指定检查、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `5573e133`；来源 `3271d9e0`→主库 `9ffa100a`；九闸 9/0/0；报告 `_work/dmg-res-model-b1a-integration.md`） |
| dmg-res-model-b1b-integration（本会话） | 来源 `parallel/dmg-res-model-b1b` 四提交按实际顺序串行合入、适配器/dry-run 指定验收、九闸终验、B1c 缺口与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `7bec784d`；来源基点 `e5d37e32`；`7a37183d`→`3c598dcf`、`940b51d5`→`50374715`、`aed46f70`→`23299ac2`、`f1fc4599`→`9c11bb06`；自检 24/24、单测 20/20；dry-run 预期 exit 1（errors=0/violations=3）；九闸 9/0/0；报告 `_work/dmg-res-model-b1b-integration.md`） |
| agent-t3-b-integration（本会话） | T3-B 8 份撤跟踪及引用修订串行合入、指定检查、九闸终验、C/D 保护核对、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `01507e24`；来源 `26d788ba`→主库 `6a90ef98`、`dded9462`→主库 `26b955f7`；九闸 9/0/0；报告 `_work/agent-t3-b-integration.md`） |
| agent-paths-final-integration（本会话） | 历史路径清理批2/批3串行合入、指定检查、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `d8961e00`；来源 `29e0e2bf`→`e99513e7`、`e0100ef6`→`d4a2ee45`；历史路径 79→0；九闸 9/0/0；报告 `_work/agent-paths-final-integration.md`） |
| agent-t3-a-integration（本会话） | T3-A 169 份撤跟踪合入、指定检查、九闸终验、B/C/D 保护核对、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `298bf1ae`；来源 `240f15f7`→主库 `92e846b3`；九闸 9/0/0；报告 `_work/agent-t3-a-integration.md`） |
| agent-paths-batch1b-integration（本会话） | 批1b 两提交串行合入、指定检查、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `7d0bc2eb`；来源 `517f90ff`→`76b0c450`、`ad63418b`→`357454f9`；九闸 9/0/0；报告 `_work/agent-paths-batch1b-integration.md`） |
| agent-paths-safe-main-integration（本会话） | 安全批 0＋1a 两提交串行合入、指定检查、九闸终验、报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `8752ce27`；来源 `5c1262d6`→`963e865f`、`47cc9724`->`77c65076`；九闸 9/0/0；报告 `_work/agent-paths-safe-integration.md`） |
| agent-text-cleanup-main-integration（本会话） | 三提交合入、lint/九闸、白名单核对、报告与显式路径提交 | ✅ 完成（2026-12-11；起点 `e7598cf8`，三提交 `c9734f53`／`5fc807b1`／`ee2d23cf`） |
| agent-text-checkers-batch1（本会话） | 第一批文本规则检查器、测试、113/118 指针、九闸验收与显式路径提交 | ✅ 完成（2026-12-11；起点 `884e4f27`；验收 `_work/verify/agent-text-checkers-batch1/`） |
| agent-text-checkers-batch2-integration（本会话） | 第二批检查器与三份 README 串行合入、全量验收、报告与显式路径提交 | ✅ 完成（2026-12-11；起点 `5026af33`；来源 `45716251`→`70d86cba`、`17e79e5e`→`2f3ed027`；验收 `_work/verify/agent-text-checkers-integration/`） |
| dmg-res-model-b1e-integration（本会话） | 来源 `c237ac96`／`9429eee3` 按序 cherry-pick、指定检查、adapter dry-run、compile 两次哈希、九闸终验、WORKLOG/集成报告与显式路径提交 | ✅ 完成（2026-12-11；主库起点 `eb51e621`；来源 `c237ac96`→`59b6ab08`、`9429eee3`→`270debf9`；自检 90/90、45/45、9/9，单测 54/54；dry-run exit 0 且 errors/violations/blocksB1c/windows.partial/reconcile mismatches 全 0；59 包编译、两次 61 文件逐字节一致；九闸 9/0/0；报告 `_work/dmg-res-model-b1e-integration.md`；未 build、未跑受限档、未推送） |
| dmg-res-runtime-b2a（本会话） | B2a 运行时 loader（浏览器兼容独立源码 + 引擎注入、flag 默认关闭）接入 ui-v2 工厂、试点 长离·离火、五条断言（flag off 0 漂移／flag on 逐击一致／模型变异必变／旧轴无新字段兼容／非法包 fail-closed）、报告与显式路径提交 | ✅ 完成（2026-12-12；独立克隆 `lane-dmg-res-runtime-b2a`、分支 `parallel/dmg-res-runtime-b2a`、起点 `1aef84e0`；test-engine 740/740、baseline-run 1245/1245、schema H=0/W=72、runtime 专项 8/8、ui-v2 431/431；未 build／未跑九闸／未推送；报告 `_work/dmg-res-runtime-b2a.md`） |
| dmg-res-runtime-b2b（本 lane · 独立克隆 `lane-dmg-res-runtime-b2b`，分支 `parallel/dmg-res-runtime-b2b`，起点 `2d3e6233`） | loader 扩到 energy/stack/flag/window/form + gate/icd/targetScoped、落账改走正式写口 `_set`（禁止直写 `st.res`）、`env.removed/gained` 回填实际量、包来源改构建期内联生成件（`resourceModelPackages.js --write/--check`）、五个 pilot（长离·离火／忌炎·锐意／菲比·告解／景燃·阴阳交错／千咲·C1 待结算）、runtime 专项八组、test-engine C743/C744、报告与显式路径提交 | ✅ 完成（2026-12-12；runtime 专项 8/8、ui-v2 431/431、test-engine 741/741、baseline-run 1245/1245（漂移 0）、schema H=0/W=72、lint 0/0、文档漂移 0、路径 0；未 build／未跑九闸与 8787／未推送；报告 `_work/dmg-res-runtime-b2b.md`） |

## 3. 等待 / 阻塞

当前无。权限、验收资源或外部依赖阻塞应在此点名，并写明解除条件。

## 4. 最近完成摘要

- **B3 集成验收**：来源 `abe0035d` 已 cherry-pick 为 `9896f17e`。四族读者、`provided`、千咲⑥、多资源与审计接入。runtime 17/17、ui-v2 440/440、test-engine 741/741、baseline 1245/1245（漂移 0）、schema H=0/W=72；九闸 9/0/0。dist 3235727 B／SHA-256 `9ffaf143c0d8…f1845`／SW `9ffaf143c0d8`；8787 双地址逐字节一致。报告 `_work/dmg-res-runtime-b3-integration.md`；未推送。

- **B3 伤害资源统一模型运行时扩展（读者四族 / unknown+provided / 千咲⑥ / 多资源包 / 可审计）**：独立克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b3`（`--no-hardlinks`、无 alternates、分支 `parallel/dmg-res-runtime-b3`、起点 `7e320177`）。loader 新增读者四族（linear 含 per/min/gate/only*/forChr/who/presence/duration、conditional、threshold 锚定生产 `if` 门、获得动作触发派生 `resourceGain/resourceSpend`），全部只读（`applied:false`）并与引擎 `buffMap` 同拍对拍（`engineActive/mirrorOk`）；`AxisIn.provided` 区分显式 0 与未提供，未提供 ⇒ 默认 0/`known:false`/`partial:true`，已知部分自动算；千咲规则 ⑥ 补真轴（击败→解弦视界→队友命中→补绞痕 30s，台账 rule 6 / t=8 / 34→38）；投影改一角色一包多资源（11 包 / 17 pilot，同键双包整条拒绝）；`report().fingerprint` 记录 flag 三态、每 pilot 源包 sha256、实际写规则、unknown/param/anomaly/passive/trigger 计数与 FNV-1a64 摘要。runtime 17/17、ui-v2 440/440、test-engine 741/741（C743 子进程 pass=17）、baseline-run 1245/1245（漂移 0）、schema H=0/W=72、lint 0/0/29、文档漂移 0、路径 0；生成件 89,767 B sha256 `df039ff3…`；未跑九闸／未 build／未跑 8787／未推送。报告 `_work/dmg-res-runtime-b3.md`。

- **B2c 伤害资源统一模型运行时扩展集成验收**：来源克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b2c` 的 `0da9b119`／`861f8025` 已按序 cherry-pick 为主库 `1babef52`／`a3176bdb`，无冲突。loader 新增同规则 take→gain 有序落账、一角色多 pilot、带 target 步写点按目标分桶、passives/anomalies 读数、unknown/param 轴级输入；pilot 5→13（7 个角色）。runtime 专项 14/14、ui-v2 437/437、test-engine 741/741、baseline-run 1245/1245（权威／未核漂移均 0、exempt 1、闸2 19/19）、schema H=0/W=72；完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 按派单不跑，skipLedger 1）。build 223 modules，`dist/index.html` 3202915 B／SHA-256 `4709089179ab5591a5e4ca27c8620a4a4a7af975931c946397dca24072507bec`，SW 版本 `4709089179ab`；`http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 200 且逐字节等于 dist。报告 `_work/dmg-res-runtime-b2c-integration.md`；未提交 dist、未推送。

- **B2b 伤害资源统一模型运行时扩展集成验收**：来源克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b2b` 的 `24f477ce`／`21daad52` 已按序 cherry-pick 为主库 `d9d2d281`／`f0b85b9a`，无冲突。loader 支持 count/energy/stack/flag/window/form/internal、self/target、const/expr、clear/all/upTo/fixed 与 open/close/stamp 写点；落账只走正式 `_set`，未变异时连 `_set` 都不进；`env.removed/gained` 按夹取后的实际量回填；浏览器包来自构建期内联 canonical JSON。五个 pilot 为长离·离火／忌炎·锐意／菲比·告解／景燃·阴阳交错／千咲·C1 待结算。runtime 专项 8/8、ui-v2 431/431、test-engine 741/741、baseline-run 1245/1245（漂移 0）、schema H=0/W=72；完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 按派单不跑，skipLedger 1）。build 223 modules，`dist/index.html` 3150321 B／SHA-256 `58a5270df574019c31c651e24416727f19fbc2af0fc340dec5f0e2436af873fe`，SW 版本 `58a5270df574`；`http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 200 且逐字节等于 dist。报告 `_work/dmg-res-runtime-b2b-integration.md`；未提交 dist、未推送。

- **B2b 运行时 loader 扩展**：`ui-v2/build/resourceModelRuntimeSource.js` 从 count/self/const 扩到 energy/stack/flag/window/form + gate/icd/targetScoped；落账只走引擎正式写口 `_set`（flag 布尔化／目标桶／层数簿记／声明级门／上限夹取全由它承担），未变异时连 `_set` 都不进；`env.removed/gained` 回填**实际**量；包来源改为构建期内联生成件（`ui-v2/build/resourceModelPackages.js --write`，`--check` 与 C744 守漂移）。五个 pilot 各证 flag off 0 漂移、flag on 逐击一致、变异必变、坏包 fail-closed；runtime 专项 8/8、test-engine 741/741、ui-v2 431/431、baseline-run 1245/1245。报告 `_work/dmg-res-runtime-b2b.md`。

- **B2a 伤害资源统一模型运行时 loader 集成验收**：来源克隆 `C:\002START\ww-parallel\lane-dmg-res-runtime-b2a` 的 `281b9e3e` 已 cherry-pick 为主库 `f3a98a68`，无冲突。loader 在 ui-v2 工厂按 `legacyRule` 同刻改写试点资源，flag 构建期缺省 0、运行期须 `resourceModelRuntime=1` 且带包；试点为长离·离火 `count`（max 4，a11/a21 +1、r1 +4、z21 清空）。专项 8/8、ui-v2 431/431、test-engine 740/740、baseline-run 1245/1245（漂移 0）、schema H=0/W=72；完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 按派单不跑，skipLedger 1）。build 223 modules，`dist/index.html` 3124130 B／SHA-256 `a5d27c56f0ef205679fda250f38189d88f47eb49c7f6cbdeb2ac05ea7af567bf`，SW 版本 `a5d27c56f0ef`；`http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 200 且逐字节等于 dist。报告 `_work/dmg-res-runtime-b2a-integration.md`；未提交 dist、未推送。

- **B2a 运行时 loader（试点 长离·离火）**：独立克隆 `lane-dmg-res-runtime-b2a`（`--no-hardlinks`、无 alternates、分支 `parallel/dmg-res-runtime-b2a`、起点 `1aef84e0`）。新增 `ui-v2/build/resourceModelRuntimeSource.js`（浏览器兼容 loader 源码 + 三个注入锚点）并接进 `factorySource`：模型条目按 `legacyRule` 映射到同一条引擎规则、在 `_steps()` 的同一时刻改写试点资源，**默认关闭**（`RESOURCE_MODEL_RUNTIME` 构建期缺省 0；运行期 `input.resourceModelRuntime`；只给包不给开关不接管）。flag 关闭：整份结果对象除新增只读读数外逐位相同、`steps=0`；flag 开启：5 行轴与真基准 rotation `长离@c0`（12 行）逐击/逐行逐位相同、`steps=5`（`rules=[2,0,0,0,1]`）。模型变异必变：generation `+1→+2` ⇒ `total +988.720737`、逐击 `Δ=[0,0,+155.7586,+192.0493,+640.9129]`；consumption `clear→扣3` ⇒ `total +1048.454715`；改回即 `Δ=0`。13 类非法包 fail-closed（`ok=false`、`steps=0`、数字与 legacy 逐位相同）。读数：test-engine 740/740（新增 C743）、baseline-run 1245/1245、schema H=0/W=72、runtime 专项 8/8、ui-v2 431/431；原版 HTML sha256 与 baseline manifest 逐字相同（生产件未动）。报告 `_work/dmg-res-runtime-b2a.md`。

- **B1e 伤害资源统一模型集成验收**：来源 `c237ac96`／`9429eee3` 已按序 cherry-pick 为主库 `59b6ab08`／`270debf9`，无冲突。schema/adapter/compile 自检 90/90、45/45、9/9，`node --test` 54/54；adapter dry-run exit 0，errors=0、violations=0、blocksB1c=0、windows.partial=0、15 项 reconcile mismatches=0（unmapped=453，均不阻断）；59 包编译 9 项门槛全过，两次落盘 61 个文件逐字节一致（index `9534de04…`、manifest `9a8b3a2f…`）。完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/dmg-res-model-b1e-integration.md`。

- **B1e 伤害资源统一模型收口（模型覆盖 + 可迁移包）**：独立克隆 `lane-dmg-res-model-b1e`（`--no-hardlinks`、无 alternates、分支 `parallel/dmg-res-model-b1e`、起点 `eb51e621`）。唯一剩余 `心.chilingArm` 不再用「猜」收口：新增 typed `open.fromEngine`（hook `_consumeArm` + 来源行 `鸣潮伤害模拟器.html:11803` + writes + notModeled 词表），schema C26 禁写桶宽/排程字段、要求与 `fromInit`/`opens[]` 互斥，adapter 读**引擎源码**校验「定义行在、开窗写存在、不建模标记仍在」（漂移即 `ADAPTER.ENGINE_OPEN_DRIFT` 硬错误），并带数据前提 fail-closed（撤 `autoConsume` 就退回 `window.partial`）。dry-run 由 exit 1 转 **exit 0**：`windows.partial=0`、`blocksB1c=0`、`unmapped 454→453`、`windows 51→52`、`form 34→33`，15 项对账仍全 0。新增 `_scripts/resource-model-compile.mjs`：55 角色包（含 4 个 N/A）+ 4 通用包逐个过生产校验器、canonical 确定性编译到 `.jxai/tmp/resource-model-compiled/`（index `sha256=3b2ffd91…`、manifest `9a8b3a2f…`，两次编译逐字节相同），不改 `data/`、不切引擎。另补 16 条 `init:0→-99` 在模型包的读数、秋水 `mist`／莫特斐 `mtWin` t=0 首拍成对、弗洛洛 `cmdUntil` 谢幕/切回提前结束成对；新记 B2 边界 `W_WINDOW_CLOSE_GATE_ONLY`（`close.cond` 只是门，触发在 `stateWrites[role="close"]`）。报告 `_work/dmg-res-model-b1e.md`。

- **B1d 伤害资源统一模型收口集成**：来源 `2615bee0`／`3f029fee` 已按序 cherry-pick 为主库 `6f017fe1`／`f4d7b779`，无冲突。schema 自检 79/79、adapter 自检 41/41、单测 45/45；景燃 `lx` 仅 3 行 `1/1/0 → true/true/false`，引擎 `!!v`、C532 与基线三层等价。`test-engine` 739 项、`baseline-run` 1245/1245 全过且漂移 0；dry-run 预期 exit 1，errors=0、violations=0、unmapped=454、blocksB1c=1、15 项对账 mismatches=0，唯一剩余为 `心.chilingArm` 引擎内联开窗点；完整九闸 9/0/0。报告 `_work/dmg-res-model-b1d-integration.md`。

- **B1c 统一资源模型 schema v2 + 适配器扩展集成**：来源 `1a7d5cbc` 已 cherry-pick 为主库 `93d9c08f`，无冲突。schema 自检 67/67、adapter 自检 36/36、单测 43/43；dry-run 预期 exit 1，errors=0、violations=3、unmapped=478、blocksB1c=23、15 项对账 mismatches=0，两份生产数据哈希不变；完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 固定 SKIP 不计 PASS）。B1d 剩余 23 条均为 pending：`window.partial` 19、`targetScoped.nonNumeric` 3、`passive.legacyProse` 1；另记景燃 `lx` 数据卫生 3 条，不属于模型缺口。报告 `_work/dmg-res-model-b1c-integration.md`。

- **智能体文本审计收尾集成**：来源 `f6869d78`／`22ff589e` 已按序 cherry-pick 为 `a25b5024`／`005dfade`；第一笔仅 `_memory/WORKLOG.md` 冲突，按派单保留主库全文并追加 bclean 摘要。指定检查全部 exit 0；最终九闸 9/0/0（fingerprint 4233/0、vs-archive 0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-text-audit-completion-2026-12-11.md`。

- **B 类活跃文本最终清理（bclean）**：39 段完成分类（15 过期／12 工具化／9 判断／3 资源语义），主库既有 WORKLOG 历史全部保留；来源报告 `_work/agent-docs-final-bclean.md`。

- **B1b 统一资源模型迁移适配器集成**：来源四提交按实际父链顺序 `7a37183d`／`940b51d5`／`aed46f70`／`f1fc4599` 合入为主库 `3c598dcf`／`50374715`／`23299ac2`／`9c11bb06`，无冲突。自检 24/24、单测 20/20；dry-run 预期 exit 1，errors=0、violations=3（仅景燃 `lx` F4 数值写），reconcile 8 项 diff=0，两份数据文件哈希不变；完整九闸 9/0/0（fingerprint 4233/0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9）。B1c 必修缺口与提交边界见 `_work/dmg-res-model-b1b-integration.md`。

- **T3-D2/D3 集成**：来源 `baf37ed7`／`13426d85` 已按序 cherry-pick 为主库 `9693615d`／`c70e3e1c`，无冲突。D-1 `机制交流/103-未建模机制盘点与分批计划.md` 保留 tracked 且 SHA-256 未变；D2 归档 19,109 B、D3 归档 6,155 B，均与来源归档哈希一致。指定检查全部 exit 0；完整九闸 9/0/0（fingerprint 4233/0、vs-archive 0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9；`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-t3-d-integration.md`。

- **B1a 统一资源模型 schema 集成**：来源 `3271d9e0` 已 cherry-pick 为主库 `9ffa100a`，仅新增 `resource-model-schema.mjs`、对应 14 项单测与来源报告，未改生产数据/引擎/UI。指定检查全部 exit 0；自证 28/28、单测 14/14；完整九闸 9/0/0（fingerprint 4233/0、baseline 1245/1245、test-engine 739、schema H=0/W=72、⑥⑦=0、domtest 9/9）。报告 `_work/dmg-res-model-b1a-integration.md`。

- **T3-B 撤跟踪集成**：来源 `26d788ba`／`dded9462` 已逐笔 cherry-pick 为主库 `6a90ef98`／`26b955f7`；8 份报告删除且归档 8/8 哈希一致，C 类 20 份、D 类 3 份保护文件 0 变化。指定检查全部 exit 0；完整九闸 9/0/0（`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-t3-b-integration.md`。

- **历史路径清理最终集成**：来源 `29e0e2bf`／`e0100ef6` 已逐笔 cherry-pick 为主库 `e99513e7`／`d4a2ee45`；历史路径累计 79→0，allowlist 为空，plain 与显式 allowlist 均 0 违规。指定检查全部 rc0；11 个 Python 与 3 个 MJS 语法检查通过；ui-v2 423/423 且锁文件不变；完整九闸 9/0/0。报告 `_work/agent-paths-final-integration.md`。

- **T3-A 撤跟踪集成**：来源 `240f15f7` 已 cherry-pick 为主库 `92e846b3`，仅 169 个删除；归档 169/169 哈希一致，B/C/D 31 份保护文件 0 变化。指定检查全部 exit 0；完整九闸 9/0/0（`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-t3-a-integration.md`。

- **历史路径清理批1b集成**：来源 `517f90ff`／`ad63418b` 已逐笔 cherry-pick 为主库 `76b0c450`／`357454f9`；allowlist 61→26，plain 保留 26 条历史红，allowlist 0 违规。路径单测 6/6、lint 0/0、文档漂移 0、17 个 Python 文件编译通过；完整九闸 9/0/0（`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-paths-batch1b-integration.md`。

- **第二批文本规则检查器集成**：来源 `45716251`／`17e79e5e` 已逐笔 cherry-pick 为 `70d86cba`／`2f3ed027`；恢复 `deploy-pages.yml` 的 `ui-v2` 工作目录契约以兼容既有 PWA 测试。检查器单测 18/18、四个 selftest 26/26；资源 runner 为 7 covered／11 partial／0 missing（23/23 命令通过，partial 保持 partial）；ui-v2 423/423；三个 workflow PyYAML 校验 0 违规；完整九闸 9/0/0（`test-engine@sandbox` 固定 SKIP 不计 PASS）。报告 `_work/agent-text-checkers-integration.md`。

- **第一批文本规则检查器**：新增 `env-probe`、全仓 `check-paths`（含 79 条历史路径显式基线）与 `doc-code-drift-check`；`agent-text-lint` 的 DOC-LINK/PATH-REF 扩展到全部 activeDocs；`verify-all` 新增 `--metrics`、`--final` 与 `skipLedger`。定向测试 37/37，lint selftest 16/16，verify-all selftest 30/30；完整九闸 9/0/0（指纹 4233/0、baseline 1245/1245、test-engine 739、domtest 9/9）。详细证据见 `_work/verify/agent-text-checkers-batch1/`。

- **文本清理已合入主库**：来源三提交 `d973dc81`（lint+CI）、`16eb70b1`（第一批文档清理）、`5f71e5a2`（修正数据权威顺序）已逐笔 cherry-pick 为主库 `c9734f53`／`5fc807b1`／`ee2d23cf`；合并前 HEAD `e7598cf8`。验收：文本 lint exit 0（errors=0／warnings=0）、selftest 14/14、node --test 15/15；九闸 `agent-text-cleanup-main-integ` **9 通过／0 失败／0 跳过**（指纹 4233／差 0，vs-archive 差 0，baseline 1245/1245，test-engine 739，schema H=0，⑥⑦=0，真分支 0，踩点 0，domtest 9/9；完全访问档 EPERM 0）。四个既有未跟踪项未夹带；报告 `_work/agent-text-cleanup-main-integration.md`。

- **B0 集成**：真缺陷修复与语义合并已集成，提交 `e8cfaf47`；交付 HEAD 文档提交 `e7598cf8`。证据见 `_work/b0-final-integration.md` 与对应 `verify-all` 日志。
- **协作规范 v2.1**：118 方法论正文、CASES、ADR 与 119 草案已落地；现行入口见 `机制交流/118-协作与交付规则-v2.1.md`。
- **文本审计与 lint**：盘点、消融预登记和 `_scripts/agent-text-lint.mjs` 已建立；配置锁定 active-context 预算与三件测试台输入哈希。施工依据见 `_work/agent-text-cleanup-plan.md`（审计 lane）。
- **第一批文本清理**：精简 AGENTS/MEMORY/WORKLOG/113，更新 118，删除过期技能草稿与旧协作约定；结果与提交见 `_work/agent-text-cleanup-batch1.md`。

## 5. 归档指针

- 逐版提交与合并证据：Git 历史（按提交号、批次标签与路径检索）。
- 批次验收原文：`_work/`、`_work/verify/<标签>/`；这些历史报告不是活跃规范。
- 测试纪律历史论证：`机制交流/26-声明化迁移台账.md`；施工入口以 113 为准。
- 技能分段实施/审查：115/116 已归档（`git show 2f3ed027:机制交流/115-技能分段实施记录.md`），仅作历史记录；活跃规格为 114。
- 旧版 WORKLOG 的完整认领表：从本文件被精简前的 Git 提交读取，不在本页复制。
