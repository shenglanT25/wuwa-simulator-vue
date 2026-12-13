# WORKLOG.md · 当前协作状态

> 本页只保留当前状态、认领规则、最近完成摘要与归档指针，不积累历史认领长表或旧 KPI。

## 1. 认领与并行规则

1. 同一工作区同一时间**只允许一个写者**；其他会话只读或换独立工作区。
2. 跨任务使用独立克隆/目录，最终由唯一集成会话串行合入。
3. 开工前先读本页与 `_memory/MEMORY.md`，在「当前认领」登记会话、范围、开始时间与预计文件；完成、等待或阻塞都须更新状态。
4. 同一文件或同一 `.git` 的写任务串行；后到的让路。掉线接管须先由经理确认并注明来源，不凭时间猜测。
5. 给用户的项目文件路径使用完整绝对路径；提交只加显式路径。

## 2. 当前认领

---

| 会话/任务 | 范围 | 状态 |
|---|---|---|

| buff-model-p3p4-integration（主库唯一集成会话 `01a26e55-7eda-7e98-8cff-40f96de2b698`；来源 Buff `e62b361a`、C691 `1050a16f`；禁止触碰 v3） | 按序合入 Buff 审计整改与 C691 测试修复；逐行归因 C469/C512，按受影响角色处理 C672/C678；定向验收、正式九闸、报告与显式路径提交；不推送、不构建 dist、不改存档语义 | 🚧 2026-12-13 16:08 +08:00 用户明确授权；起点 `d3763b13`；主库两项未提交修复已备份到 `.jxai/tmp/main-freeze-integration-fixes.patch`，且与 `e62b361a` 文件哈希一致；预计文件：`_memory/WORKLOG.md`、`_scripts/test-engine.mjs`、`_scripts/resource-model-adapter.mjs`、`_scripts/baseline/manifest.json`、`_work/buff-model-p3p4-integration.md`、Buff/C691 提交涉及的生产与测试文件；仅证据充分时重锁基准/指纹 |

| c691-void-expiry（独立 lane · `C:\002START\ww-parallel\lane-c691-void-expiry` · `parallel/c691-void-expiry` · 基线 `05f2b2834093183862823ad1a9cfe0e9b4378f25`） | 定位并修复 C691 穗穗【虚湮】到期清零臂；仅写本 lane 的测试、必要生产件、探针与 `_work/c691-void-expiry.md`；定向 C691／邻近闸／schema／受影响 baseline；禁止修改主库与 Buff lane、禁止推送、禁止构建 dist、禁止全量九闸 | ✅ 2026-12-13；根因=测试口径错（重击 `e01` 吃到天之苍苍 12% 穿防），引擎 `stateTick` 到期正常；C691、C690/C692/C693 均绿，反向改坏必红；schema 既有 H=1 单列；0 数字漂移；报告 `_work/c691-void-expiry.md`；未推送、未构建 dist |

| buff-model-p1p2-integration（主库唯一集成会话，来源 `C:\002START\ww-parallel\lane-buff-model-v4` 的 `a97ca20ad8163d730512ae0fa67a489d70d44782`；禁止触碰 v3） | Buff canonical schema／admission／compiler／gap-report；穗穗延奏与伤害类型语义修复；C839–C843；只跑派单定向测试、compile、受影响 baseline；不重锁、不改存档、不构建 dist、不推送 | ✅ 2026-12-13；起点 `f83cdea2`，认领 `d1492e44`，`a97ca20a`→**`065135af`**（仅 WORKLOG 冲突按并集解）；schema/adapter **9/9**、compile ok、定向引擎 **10/10**；baseline **124/135**（verified 0、pending 11，穗穗 +25%／爱弥斯 z02 +19.57%／陆·赫斯 c6.xwXfer +4.39%）；未重锁、未改指纹；存档 SHA `9fd5ee73…3cf` 前后一致；报告 `_work/buff-model-p1p2-integration.md`；未构建 dist、未推送 |
| buff-model-p3p4（lane `lane-buff-model-v4` · `parallel/buff-model` · 起点 `a97ca20a`） | Buff 运行时实例生命周期、逐击贡献/排除回读、栖霞饮露根因、C844–C848 与 admission 收敛 | ✅ 2026-12-13；栖霞饮露 7.58–8.74 秒真实激活并消费 2 次，第56步因条件到期排除；新增实例/条件/消费/贡献字段与中文 UI；3 条 pending 关闭、2 条保留；定向引擎 7/7、C485 1/1、UI 29/29、schema/adapter 9/9、schema H=0；baseline 92/101（verified 0、pending 9，未重锁）；报告 `_work/buff-model-p3p4.md`；未构建、未推送 |
| buff-model-p3p4-audit-fix（lane `lane-buff-model-v4` · `parallel/buff-model` · 起点 `818ab384`；新会话 `01a26e55-7eda-7e98-8cff-40f96de2b698` 经用户明确授权续接） | 修复 B1–B4 实例/消费边界、C1–C3 逐击累积点、D1–D3 可见语义、E1–E3 常驻闸；分离真实数值变更与观测守恒并验收 | ✅ 2026-12-13；C844/C848 **2/2**、C 号集合 **8/8**、C743–C745 **3/3**、UI 五文件 **35/35**、schema/adapter **9/9**、compile ok、schema H=0、资源包 check PASS；baseline **92/101**（verified 0、pending 9，均为既有穗穗延奏归因，未重锁）；adapter 证据行 12038→12051并同步生成包；报告 `_work/buff-model-p3p4-audit-fix.md`；未碰主库/v3/用户存档，未构建 dist、未推送 |
| buff-model（lane `lane-buff-model-v4` · `parallel/buff-model` · 基线 `f83cdea2`） | Buff canonical schema／admission／compiler；穗穗延奏与伤害类型判定修复；C839–C843 常驻闸与定向验收 | ✅ 2026-12-13；schema/adapter 9/9、定向引擎 10/10；全轴第56步 deep=1.53；灼霜成对臂 0.4884318766→0.5147656462；baseline 124/135（verified 0 漂移、pending 11，未重锁）；主库基线仅 C485；报告 `_work/buff-model-p1p2.md`／`_work/buff-model-gap-report.md`；未推送、未构建 dist |
| resource-buff-graph-integration（主库唯一集成会话，来源 `C:\002START\ww-parallel\lane-resource-buff-timing` 的 `e18e0ff50658d91693cbdf51239da1da266f0507`） | Buff 专用流向图、行检查器可见文案去内部术语；定向测试、构建、8787 字节核验与独立浏览器截图 | ✅ 2026-12-13；`e18e0ff5`→`b61e28fa`；视觉验收发现净变化表仍显示内部键，最小修复 `1fdc662e`（复用逐笔中文标签与 internal 标记，资源逻辑不改）；定向 75/75；dist 4,364,967 B／SHA `0197efc9…d9377`／SW `0197efc923b4`；8787 双地址 200 且逐字节一致；独立 Edge 截图 1508×1008，8 节点与无内部键回读通过；报告 `_work/resource-buff-graph-integration.md`；未推送 |
| resource-buff-timing-followup-integration（主库唯一集成会话，来源 `C:\002START\ww-parallel\lane-resource-buff-timing` 的 `6daed190`／`3c5b5f65`／`ef701403`） | 续接第 8 项：合并资源检查器入口、常驻规则文案与配套测试；核对其他近期 lane 已等效／未合项 | ✅ 2026-12-13；`6daed190`→`1be6e44c`；`3c5b5f65` 与 `850d006f` 等效，不重复合；`e8487ce6`／`e532926d`／`ef701403` 为验证记录，已并入主库台账；定向 49/49；dist 4,351,172 B／SHA `d40f1f3b…966153`／SW `d40f1f3be126`；8787 双地址 200 且逐字节一致；报告 `_work/resource-buff-timing-followup-integration.md`；未推送 |
| resource-buff-timing-integration（主库唯一集成会话，来源 `C:\002START\ww-parallel\lane-resource-buff-timing` 的 `4234b9fc`→`9c071883`） | 输出轴第 8 项：全队资源逐笔时序、净变化与 Buff 逐击证据；定向验证、构建并发布 8787 | ✅ 2026-12-13；来源提交映射 `20665ee3`／`3bb90342`／`98f95f29`，构建重复属性修复 `850d006f`；主库定向 47/47；dist 4,350,786 B／SHA `161539a6…560fb`／SW `161539a6cdd7`；8787 双地址 200 且逐字节一致；报告 `_work/resource-buff-timing-integration.md`；未推送 |
| axis-editor-polish（`d89b406d`） | 输出轴编辑收尾 | ✅ 主库定向 81/81，8787 一次构建、双地址字节一致。来源报告 `_work/axis-editor-polish.md` |
| buff-row-tracking（`303a9941`） | Buff 行内追踪 | ✅ 主库 88/88，第 18／56 步通过，8787 双地址字节一致；`_work/buff-row-tracking.md` |
| ui-buff-integration | UI `04c96ff3`／Buff `96efede4` | ✅ 已归档，见 `_work/ui-buff-integration.md` |
| axis-stability（lane · 0cc93c324acb4c39bb · parallel/axis-stability · 77148b54） | 起手/草稿保护、轴体检 | ✅ lane UI 502/502、九闸9/9；主库 `34d745be`；集成定向13/13、build 4,330,013 B；8787本机/10.77.116.130字节一致；未推送；报告 `_work/axis-stability-integration.md` |
| ui-fixes-integration | 资源异常归属／穗穗延奏死字段，`9b3a11b7`／`d8e34aa8` | ✅ 已归档，未推送；报告 `_work/ui-fixes-integration.md`，收尾 `0f659e7f` |
| resource-anomaly-owner-filter（lane · `parallel/resource-anomaly-owner-filter`，起点 `10a0b076`） | 资源异常按当前轴角色集合过滤；通配来源只贴所有者，点名技能跨角色仍归发生行；`resourceAnomaly.test.js` 15→19，生产源码 harness + 改坏必红 | ✅ 2026-12-12；lane ui-v2 486/486、test-engine 823/823、baseline 1255/1255；报告 `_work/resource-anomaly-owner-filter.md`；未推送 |
| batch-integration-dodge-qx-linna-cards | 主库唯一集成会话：按序合入 7 个 lane 提交（dodgeSuccess `6c38fdeb`→C832／dodge-consumers `f757540e`→C833-C834／千咲 `98c9db5d`→C835／琳奈 `a05f5fb0`→C836／守岸人卡 `243fc2c6`／读者卡 `b3d347db`／贯珠卡 `961755b3`）；`data/` 按角色块并集（穗穗保留主库能量公式 + 加 `dodgeSuccess` 监听）；admission／内联包／runtime policy／selftest／ui 计数从最终数据重算；丹瑾两卡 relock 原样保留；只跑一次全量九闸 + 一次 build + 8787 双地址 | ✅ 2026-12-12；`10a0b076`→`dd7eaee5`（+收尾文档提交）；**416 资源**/416 准入（`eef07b5d…`）/860 规则；**828/1259/482**；430 轴 0 差、默认=显式关闭 430/0、selftest 7/7/268、schema H=0/W=72；九闸 **9/0/0**（skipLedger 1）；dist **4,310,607 B**／SHA `61a5513d…6317`／SW `61a5513d63c4`；8787 双地址逐字节一致；报告 `_work/batch-integration-dodge-qx-linna-cards.md`；未推送 |
| 本批 4 条 lane（`event-dodge-success`/`dodge-consumers`/`qx-energy-formula`/`dmg-r5-guanzhu-card`，2026-12-12） | 逐项范围、读数与待裁见 `_work\event-dodge-success.md`、`dodge-consumers.md`、`qx-energy-formula.md`、`dmg-r5-guanzhu-card.md`；四者已由 `batch-integration-dodge-qx-linna-cards` 按序合入主库 | ✅ 已归档 |
| dmg-r5-form-followup-integration | 来源 `c91f2078` cherry-pick（6 处冲突，不外扩 C 号）；读数/冲突/dist 摘要见 §4 与 `_work/dmg-r5-form-followup-integration.md` | ✅ 2026-12-12；`0eeb6f21`；412 资源；821/1255/482；九闸 9/0/0；未推送 |
| dmg-r5-form-followup（本 lane · `lane-dmg-r5-form-c`，分支 `parallel/dmg-r5-form-followup`，起点 `acbaffcd`） | R5 收尾批：秧秧·玄翎 C2【贯珠】337.98% 追加段（独立 tag 与一链抗坠拆账）／千咲 `s31` 掠行＋消耗 50→25＋【电锯模式】形态位／釉瑚【飞白】待裁＋修千咲 `initFromAxis` 缺 3 映射 | ✅ 已归档（2026-12-12；375 资源/839 规则/1354 技能；813/1255/478、405/405/0、0 漂移；报告 `_work/dmg-r5-form-followup.md`） |
| 历史集成批（dmg-r5-readers / dmg-r4-windows / dmg-r5-scatter-a / dmg-r5-system-b，2026-12-12） | 逐版范围、读数、冲突与报告指针见 §4 和 `_work/<批次>-integration.md`；历史详情仍可从 Git 追溯 | ✅ 已归档 |

| dmg-r3-emptyblocks-integration | 来源 `lane-dmg-r3-emptyblocks` 的 `8a092344` cherry-pick；R3 C792–C795 顺延 **C797–C800**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算 | ✅ 已按 ACTIVE-SIZE 限额归档；`72e60c66`；60 包/346 资源/346 准入；792/1255/478；九闸 9/0/0；报告 `_work/dmg-r3-emptyblocks-integration.md`；未推送 |
| dmg-r5-form-c（lane · `lane-dmg-r5-form-c`，起点 `6752b3e7`） | R5 形态/段位批 C（釉瑚/鉴心/秧秧·玄翎/景燃/千咲/绯雪）lane 侧：11 资源 / 22 规则 / 8 轴行字段 / 3 轴级输入；逐条原文与边界见报告 | ✅ 已归档；报告 `_work/dmg-r5-form-c.md` |
| dmg-r4-followup-integration | 来源 `lane-dmg-r4-windows` 的 `c9d669d8`（基于 `acbaffcd`）cherry-pick（冲突停止）；R4 收尾 C822-C824 顺延 **C824-C826**；`data/机制-状态.js` 按角色块合并；admission/runtime verify/selftest/内联包重算；0 数字漂移、不重锁、指纹不变 | ✅ 2026-12-12；`c9d669d8`→**`7032e552`**；**410 资源**；818/1255/482；读数见报告 `_work/dmg-r4-followup-integration.md`；未推送 |
| dmg-queue-k1-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r5-system-b` 的 `1ac6d9d9`（基于 `acbaffcd`）cherry-pick（冲突停止）；K1 **C822→C823**；`data/机制-状态.js` 按角色块合并（弗洛洛 K1 ＋ 绯雪 405）；包/准入/runtime/selftest 从合并后数据重算；K1 新增 0 资源、0 数字漂移、不重锁 baseline；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `e8a49552`；`1ac6d9d9`→**`dbb5855d`**（2 生成件冲突从合并后数据重算；405 准入 `236aba30…`）；**815/1255/482**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist 4,259,543 B／SHA `9ccb4eab…c3bc`／SW `9ccb4eab2328`；8787 双地址逐字节一致；报告 `_work/dmg-queue-k1-integration.md`；未推送 |
| dmg-r5-form-c-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r5-form-c` 的 `866f1d33`（基于 `6752b3e7`）cherry-pick（冲突停止）；形态C **C801–C806 顺延 C816–C821**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；0 数字漂移、不重锁 baseline；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `474041e1`；`866f1d33`→**`adeadd3e`**（8 文件冲突：断言块顺延 C816–C821、`_axis.fields`/`FULL_KEYS` 并集、admission 与内联包重算 393→404）；60 包/**404 资源**/404 准入（`737b3a8c…`）；**813/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist 4,245,611 B／SHA `8a1e69c9…073d`／SW `8a1e69c99b46`；8787 双地址逐字节一致；报告 `_work/dmg-r5-form-c-integration.md`；未推送 |
| dmg-r1-followup-integration | 来源 `13a8e227`（`lane-dmg-r1-followup`）cherry-pick 至 `49ff52d0`（零冲突）；C792/C793＋ADR-11；九闸/build/8787 | ✅ 2026-12-12；785/1255/478；426 轴 0 差；327/327/0；9/0/0；dist 3,965,310 B／SW `f3d785db0c08`；报告 `_work/dmg-r1-followup-integration.md`；未推送 |
| dmg-r1-followup（本 lane · `lane-dmg-r1-followup`，`a8f53431`） | R1 后续小批：C792/C793 成对断言＋达妮娅 r31 W-01 收口（ADR-11） | ✅ 已归档；785/1255/478、426 轴 0 差、327/327/0；报告 `_work/dmg-r1-followup.md` |
| 历史集成批（dmg-r6-governance / fix-t3-t4-followup / dmg-r2-qiuluo / dmg-g5-readers / dmg-res-g3 / dmg-g6-readers / fix-t2-t5 / fix-t3-t4 共 14 项） | 逐版范围、读数与 dist 摘要见 Git 历史、§4 与 `_work/<批次>-integration.md`；本页按 ACTIVE-SIZE 限额归档 | ✅ 已归档 |
| dmg-g6-readers（本 lane · `lane-dmg-g6-readers`，`668063a3`） | 炽霞【加麻加辣】真层数 ＋ 清宵三资源未知生成 ＋ 删静态 `qing_lock`（ADR-10） | ✅ 已归档；读数见报告 `_work/dmg-g6-readers.md` |
| dmg-res-g5-integration | 来源 `lane-dmg-res-g5` 的 `22cdaf2c` cherry-pick；G5 `C767-771`→**C773-777**；按角色块合并，包/准入/runtime/selftest/baseline 重算 | ✅ 已归档；读数与报告 `_work/dmg-res-g5-integration.md`；未推送 |
| dmg-res-g6-integration | 来源 `lane-dmg-res-g6` 的 `d2e74c2f` cherry-pick；C767-769→C770-772；按角色块合并，包/准入/runtime/selftest 重算 | ✅ 已归档；报告 `_work/dmg-res-g6-integration.md` |
| fix-append-beforehit（本 lane · `lane-fix-append-beforehit`，起点 `54604b…`） | `append` 与 `beforeHit` 次序修正 | ✅ 已归档；报告 `_work/fix-append-beforehit.md` |
| dmg-jingran-yinghuo-integration | 来源 `e9da02dc` cherry-pick ＋ 删官方轴手写 `z21` | ✅ 已归档；报告 `_work/dmg-jingran-yinghuo-integration.md`；未推送 |
| dmg-linna-c3-mofei-card-integration | 来源 `e58fb250`／`4b00dfb9` 按序 cherry-pick | ✅ 已归档；报告 `_work/dmg-linna-c3-mofei-card-integration.md`；未推送 |
| ui-stack-flow-integration | 来源 `e0f892cf` cherry-pick；行检查器资源流转 | ✅ 已归档；报告 `_work/ui-stack-flow-integration.md`；未推送 |
| ui-stack-flow（本 lane · `lane-ui-stack-flow`，起点 `45b80eac`） | 行检查器「资源流转」纳入 `stack.*`；行级覆盖白名单；res/stack 同键去重；UI 测试与指定全量 | ✅ 已归档；读数与报告见 `_work/ui-stack-flow.md` |
| dmg-linna-c3-mofei-card（本 lane · `lane-dmg-linna-c3-mofei-card`，起点 `45b80eac`） | 琳奈 C3 预调色「流光 ≥120」时间门（防双算、逐行归因/重锁）＋ 莫特斐 `songLayers@c4` 多层/窗末边界输出轴卡；模型包/准入/runtime/test-engine 同步 | ✅ 已归档；报告 `_work/dmg-linna-c3-mofei-card.md` |
| 历史 lane（dmg-res-runtime-b5c / dmg-res-g3 / dmg-r5-form-c 等，2026-12-11~12） | 各自独立 lane 的资源/形态/段位批与集成批；逐条读数见 `_work/` 下同名报告与本表下方汇总行 | ✅ 已集成，不重复登记（本行只为控制 WORKLOG 体积而压缩原两行） |
| dmg-res-runtime-b5c（本 lane · 独立克隆 `lane-dmg-res-runtime-b5c`，分支 `parallel/dmg-res-runtime-b5c`，起点 `8614617c`） | B5c 正式默认开启（保留显式关闭）：`RESOURCE_MODEL_RUNTIME_DEFAULT` 0→1、UI 默认选项跟随 `flag.compiled`、显式关闭落 0 回 legacy、`--default-vs-explicit-off` 全库对拍、C743/C745 扩、准入重冻结 | ✅ 完成（2026-12-12；417 轴默认=显式关闭 0 差异、28/28、451/451、742/742、1246/1246、schema H=0/W=72；报告 `_work/dmg-res-runtime-b5c.md`；未 build/8787/推送） |
| 历史集成批（dmg-res-runtime-b1b~b5c、b2a~b3、dmg-dengdeng-linna / dmg-jingran-xingtu / dmg-res-g4 / dmg-cardo-c3、fix-append-beforehit-integration、fix-h3-n3-integration、agent-* 等 29 项） | 逐版范围、读数与报告指针见 Git 历史与 `_work/*-integration.md`（如 `dmg-dengdeng-linna` / `dmg-jingran-xingtu` / `dmg-res-g4` / `dmg-cardo-c3`）；本页按 ACTIVE-SIZE 限额不再保留长表 | ✅ 已归档 |
| dmg-mofei-layers-integration | 莫特斐 `cab039cc`→`fa2e36ba`、`855433fd`→`6bca3e1d`；C758→**C766**（景燃/灯灯/琳奈编号保留）；资源 289→291；759/1251/452；422 轴 0 差；九闸 9/0/0；dist 3,799,191 B／SW `5fea15e3d4fd`；8787 双地址逐字节一致 | ✅ 报告 `_work/dmg-mofei-integration.md`；未推送 |


## 3. 等待 / 阻塞

当前无。权限、验收资源或外部依赖阻塞应在此点名，并写明解除条件。

## 4. 最近完成摘要


- **Buff 模型 P1/P2 集成（`buff-model-p1p2-integration`）**：`f83cdea2`→认领 `d1492e44`→来源 **`a97ca20a`→`065135af`**（仅 WORKLOG 冲突，主库认领行与 lane 完成行并集）。canonical damage/cast 语义保持 v4，不把 `onlyTypes` 回退为 `onlyCastTypes`；schema/adapter **9/9**、compile `ok=true`、定向引擎 **10/10**。受影响 baseline **124/135**：verified 漂移 0、pending 漂移 11；穗穗 5 张窗口卡 **+25%**、爱弥斯 `case/z02` c3–c6 **+19.57%**、陆·赫斯 `rotation/@c6.xwXfer` **+4.39%**，均未重锁卡或指纹；baseline 生成的人工清单已还原。用户 `workspace.json` SHA-256 前后均 `9fd5ee73…3cf`。C485 为主库既有失败，单列不扩大修复；未跑全量九闸/UI、未构建 dist、未推送。报告 `_work/buff-model-p1p2-integration.md`。

- **Buff 模型 P3/P4 审计整改（`buff-model-p3p4-audit-fix`，`818ab384` 起点）**：修复 C844 改坏/还原锚点、C848 生产流向图逐击贡献与未知来源投影；四个合成窗口改为独立实例，C848 强化原始 zone 键禁用。同步 P3/P4 引起的 adapter 证据行 12038→12051并重建资源模型生成件。C844/C848 **2/2**、C 号集合 **8/8**、C743–C745 **3/3**、UI 五文件 **35/35**、schema/adapter **9/9**、compile ok、schema H=0、资源包 check PASS；baseline **92/101**（verified 0、pending 9，均为既有穗穗延奏归因，未重锁）。报告 `_work/buff-model-p3p4-audit-fix.md`；未碰主库/v3/用户存档，未构建 dist、未推送。


- **Buff 模型 P3/P4（`buff-model-p3p4`，`a97ca20a` 起点）**：`buffWindowHistory` 增加稳定实例、生命周期、双条件来源、实际消费与刷新/覆盖计数；`buffTrace` 增加实例、乘区数值、匹配与中文排除原因、实际贡献，保留旧账本。栖霞饮露确认 7.58–8.74 秒真实生效，第18/19步消费攻击+20%，第56步因染雪色/生漪均过期而明确排除，未硬开窗。新增绯雪延奏目标效应条件（霜冻可视为霜渐、排除本人），关闭 ss-passive-crit-dmg／bx-outro-cond-deep／ls-c4-stack-atk 三条 pending。C844–C848 7/7、C485 1/1、UI 29/29、schema/adapter 9/9、schema H=0；baseline 92/101（verified 0、pending 9，均为既有穗穗延奏归因，未重锁）。报告 `_work/buff-model-p3p4.md`；未构建、未推送。

- **Buff 模型 P1/P2（`buff-model`，`f83cdea2` 基线）**：新增 canonical schema／adapter／12 条当前队伍 admission（7 supported、5 pending）／compiler 与全库 gap-report（524 静态声明、518 缺口）；穗穗延奏全队全伤加深 25%/30 秒已接入，完整 version 690 第 56 步 `deepMult=1.53`；武器 `onlyTypes` 不再隐式转 `onlyCastTypes`。新增 C839–C843，更新 C49/C89/C214/C565/C610 精确断言；schema/adapter 9/9、定向引擎 10/10。按生产防御公式确认 `defIgn=0→0.4884318766`、`0.1→0.5147656462`，纠正原任务书倒置；C842 回退旧语义必红。受影响 baseline 124/135（verified 0、pending 11），穗穗约 +25%、爱弥斯 z02 +19.57%、陆·赫斯 c6.xwXfer +4.39%，均未重锁；主库 test-engine 829/830（仅既有 C485）。报告 `_work/buff-model-p1p2.md`；未推送、未构建 dist。

- **通用「成功闪避」事件 + 前两名消费者 + 千咲/琳奈公式 + 四张鉴别卡（`batch-integration-dodge-qx-linna-cards`）**：`10a0b076`→**`dd7eaee5`**（7 个来源提交按序 cherry-pick，18 处冲突：新断言块 **C830→C832**、C831/C832→**C833/C834**、C832→**C835**、C832→**C836**；`data/机制-状态.js` 穗穗块保留主库「命中回复 = 总倍率/3.579、/0.94」并加两条 `on:"dodgeSuccess"`；admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 **412→416**；三批卡只有 C745 轴数 426→**430**、C744 资源数 412→416）。新增 5 条断言（C832 事件七组／C833 秧秧流响／C834 丹瑾绯光／C835 千咲公式／C836 琳奈溢彩）；C830 对 `s1` 补 **+35**（闪避反击同时命中），C832 用 `ssSyxHit/ssFfxHit=0` 把公式臂压掉、隔离事件贡献。规则 852→**860**、`res` 键 382→**385**、stack 40→**41**、轴级输入 77→**76**、技能 1354 不变。基准卡 1255→**1259**（4 张输出轴卡）、输出轴 426→**430**、轴卡 430→**434**；**本批唯一有意变更 = 丹瑾两张成对卡**（绯光门从手填改真事件、两臂各补 `s1`，`relock=verified` 的 oldValues/reason/history 保留在 `manifest.relock.history`），指纹 4253 行差 0。**828/1259/482**；430 轴 0 差、默认=显式关闭 430/0、准入 416/416/0、selftest 7/7/268、schema H=0/W=72、踩点 0；九闸 **9/0/0**（skipLedger 1）；dist **4,310,607 B**／SHA `61a5513d…6317`／SW `61a5513d63c4`；8787 双地址逐字节等于 dist；报告 `_work/batch-integration-dodge-qx-linna-cards.md`；未推送。

- **R5 形态段位收尾批：秧秧·玄翎贯珠追加段 / 千咲掠行+电锯模式 / 釉瑚飞白待裁（`dmg-r5-form-followup-integration`）**：`e9c88997`→**`0eeb6f21`**（`c91f2078` cherry-pick，6 处冲突：**不新增 C 号**、C818/C820 就地扩容且断言体零改写，`admission`/内联包/runtime policy/selftest/ui 计数按合并后数据重算 405/404→**412**）。千咲 `s31`（mult 0 非伤害行）＋掠行扣 50/25 ＋ `res.电锯模式` 形态位（进入 e11/e12、退出 r21，读者只有资源账）＋ 补 `initFromAxis` 3 条；规则 850→**852**、res 键 381→**382**、轴行 205→**206**、技能 1353→**1354**。**全部新资源无乘区读者 ⇒ 0 数字漂移、未重锁、指纹 4253 行差 0**（鉴别力缺口：无 C2+ 贯珠轴，由 C818 守）。**821/1255/482**；426 轴 0 差、默认=显式关闭 426/0、准入 412/412/0、selftest 7/7/265、schema H=0/W=72；九闸 **9/0/0**（skip 1）；dist **4,288,510 B**／SHA `09465fe1…647d`／SW `09465fe19514`；8787 双地址逐字节等于 dist。报告 `_work/dmg-r5-form-followup-integration.md`；未推送。

- **R5 数值读者批：洛瑟菈【铭记】逐层 / 陆·赫斯【续写白昼】→ 目标【集谐·干涉】/ 卡提希娅【神权之意】×【显化】风蚀加深 50%（`dmg-r5-readers-integration`）**：`8b3bc36c`→**`74bd98e6`**（`8ef3552d` cherry-pick，6 文件冲突：断言块 **C822–C824 顺延 C827–C829**、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 410→**411**；`data/机制-状态.js` 按角色块自动合并）。**+1 资源**（卡提希娅 `sqxh` 窗容器）、角色块规则 **850**（含通用 864）、静态 BUFFS **−1**（`ls_c6_dmg` 下线，同名账本 buff 改由规则逐击生成）、stack 容器 **39→40**（none 5→6）。**本批反向：三条读者都会动数字** ⇒ 与改前档逐行比 **差异 1 行 + 1 累计**（洛瑟菈链 6 a41 166,955.366741→38,856.619881，×0.232737 = 1/(1+6.00/1.8195)；整轴 191,163.688580→63,064.941720），其余 **4,252 行逐位相同**；洛瑟菈 2 卡按 `--relock=verified` 逐行归因重锁（`oldValues` 2 文件 / 7 路径）。**821/1255/482**；426 轴 0 差、默认=显式关闭 426/0、准入 411/411/0、selftest 7/7/265、schema H=0/W=72、踩点 0；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist **4,281,253 B**／SHA-256 `8859b7f3…b4946`／SW `8859b7f3b0fa`（A/B：内联包 +1,331、`data/` +2,456，相加 = +3,787 无交互项；UI 源 0）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-readers-integration.md`；未推送。

- **R4 收尾批：安可白咩失序 + 爱弥斯共鸣率4点/即刻响应 + 守岸人坍缩核6秒自动演化（`dmg-r4-followup-integration`）**：`ede0909b`→**`7032e552`**（6 文件冲突：断言块 C822–C824 顺延 C824–C826、admission/内联包/runtime policy/selftest/ui 计数 405→410）；规则 841→**850**；**0 数字漂移、未重锁**；**818/1255/482**、九闸 9/0/0、dist 4,277,646 B／SW `a3c8d7818eb9`；报告 `_work/dmg-r4-followup-integration.md`；未推送。

- **K1 队列原语试点：弗洛洛【乐声】弦/管/彩（`dmg-queue-k1-integration`）**：`e8a49552`→**`dbb5855d`**（2 生成件冲突重算、K1 `C822` 顺延 **C823**）；0 新增资源（405 不变）、规则 854→**855**、字段 45→**46**；**815/1255/482**、九闸 9/0/0、dist 4,259,543 B／SW `9ccb4eab2328`；0 数字漂移、未重锁；报告 `_work/dmg-queue-k1-integration.md`；未推送。


- **R5 形态/段位批 C：釉瑚霜色/飞白 + 鉴心气120/周天段位 + 秧秧·玄翎贯珠C2 + 景燃负阴抱阳 + 千咲电锯热力/命弦·本流 + 绯雪居合架势（`dmg-r5-form-c-integration`）**：`474041e1`→**`adeadd3e`**（`866f1d33` cherry-pick，8 文件全冲突：断言块 **C801–C806 顺延 C816–C821** 并移到 C815 之后、`FULL_KEYS` 并入既有条目（秧秧·玄翎 +贯珠、鉴心 +气）、C416 轴级输入三键并集（yhSfHit/jxQiHit/qxMxPerSec）、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 393→**404**）。11 资源 / 22 规则 / 8 轴行字段 / 3 轴级输入 ⇒ 规则 829→**851**；64 包 / **411 编译资源** / 82 窗；60 角色包 / **404 准入**（`737b3a8c…`）、内联包 **953,553 B**。11 条**全无乘区读者** ⇒ **0 数字漂移、未重锁任何卡**；`baseline-run` 1255/1255、指纹 4253 行差异 0、`--vs-archive` 差异 0。**813/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265、schema H=0/W=72、phase-fields 851 条踩点 0；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,245,611 B**／SHA-256 `8a1e69c9…073d`／SW `8a1e69c99b46`（A/B：内联包 +25,073、`data/` +22,679，相加 = +47,752 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-form-c-integration.md`；未推送。

- **R4 形态窗批：爱弥斯流溢辉光600/光翼共奏之时5s/流光增幅15s/于此释放60s + 布兰特喝彩100/幕间掌声 + 奥古斯塔战势100/权炳100 + 安可失序值100/黑咩失序 + 守岸人坍缩核5枚（`dmg-r4-windows-integration`）**：`e13d8a66`→**`e75bdf02`**（`2c659d1a` cherry-pick，7 文件全冲突：断言块 **C801–C805 顺延 C811–C815**、`_axis.fields` 尾块并集、`FULL_KEYS` 并入既有条目、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 382→**393**）。11 条资源 / 26 条规则 / 6 个轴行字段 / 5 个轴级输入 ⇒ 规则 803→**829**；64 包 / **393 资源** / 准入 393（`fba5e970…`）、内联包 **925,231 B**。11 条**全无乘区读者** ⇒ **0 数字漂移、未重锁任何卡**；`baseline-run` 1255/1255、指纹 4253 行差异 0、`--vs-archive` 差异 0。**807/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265、schema H=0/W=72、phase-fields 829 条踩点 0；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,197,859 B**／SHA `2ef2b872…ec37`／SW `2ef2b8724f7c`（A/B：内联包 +27,794、`data/` +16,254，相加 = +44,048 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r4-windows-integration.md`；未推送。

- **R5 数值散点批 A：赞妮冗余动能/嘉贝莉娜罪火/洛瑟菈印象·照片·铭记/陆·赫斯日辉庇覆·续写白昼·黄金诊律/珂莱塔镜向箔·镀色晶/卡提希娅剑之影·显化12s（`dmg-r5-scatter-a-integration`）**：`3aabaaac`→**`1707ca64`**（`fe7c6356` 直落，6 处冲突按派单口径解：断言块 **C801–C806 顺延 C805–C810**、`data/机制-状态.js` 自动合并、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 359→**382**；`FULL_KEYS` 把来源的重复键并入既有行，语义等价）。23 条资源 / 30 条新规则 + 改写 1 条（洛瑟菈 a11 照片门）⇒ 规则 773→**803**、5 个轴行字段、3 个轴级输入；64 包 / **382 资源** / 准入 382（`b9ad6373…`）、内联包 **893,972 B**。23 条**全无乘区读者** ⇒ **0 数字漂移、未重锁任何卡**；`baseline-run` 1255/1255、指纹 4253 行差异 0、`--vs-archive` 差异 0。**802/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265、schema H=0/W=72、phase-fields 803 条踩点 0；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,153,811 B**／SHA-256 `a2d0189c…d38ce8`／SW `a2d0189c8b5b`（A/B：`data/` +27,389、内联包 +43,416，相加 = +70,805 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-scatter-a-integration.md`；未推送。

- **R5 体系链批 B：弗洛洛乐声6/定音 + 西格莉卡专注/回声20s/凝语30s + 露帕追杀 + 心统御13s/了尘愿/承天则24s（`dmg-r5-system-b-integration`）**：`6752b3e7`→**`97b1962b`**（`2cbf98ec`→`2dab52e9`、`ba31418f`→`97b1962b`，**零冲突**：lane 起点与主库 HEAD 同为 `6752b3e7` ⇒ WORKLOG 并集与 C 号顺延口径均未触发；落地树与来源 `ba31418f` 逐字节相同）。13 条资源（弗洛洛 2/西格莉卡 4/露帕 2/心 5）、22 条规则、2 个轴行字段（`fllLs`/`xgNy`）；规则 751→**773**、准入 **359/359/0**（`cb4414a6…`）、内联包 **845,069 B**。12 条资源**无乘区读者** ⇒ 0 数字漂移；唯一进账本是露帕 r21「你无法逃离！」清队伍追猎/荣光（C6 起不清）⇒ 3 张露帕轴卡 `hits[4].buffIds` 各少 `lp_hunt_atk/lp_hunt_elem/lp_rong_res`，**伤害逐位不动**，已按 113 §3 逐行归因并重锁（`relock.reason/at/oldValues[3]/history` 10 条）；`manifest.json` 差异面只有 `.files[483..485].sha256` ＋ `.relock`（其余 488 条 sha 与 `counts` 逐字段相同）。**796/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；schema H=0/W=72；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,083,006 B**／SHA-256 `5c26f5eb…105eb`／SW `5c26f5ebfdb7`（A/B：`data/` +16,378 B、内联包 +27,018 B，相加 = +43,396 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-system-b-integration.md`；未推送。

- **R3 空角色资源批（`dmg-r3-emptyblocks-integration`）**：`8a092344`→**`72e60c66`**（12 资源、0 漂移、C797–C800）；读数、冲突与 dist 摘要见 `_work/dmg-r3-emptyblocks-integration.md` 与 Git 历史；未推送。

- **R2 空角色资源批：秋水雾滴/雾化子弹/迷雾潜行 + 洛可可想象力/飞跃幻想/珍奇箱（`dmg-r2-qiuluo-integration`）**：`7d528987`→**`c14437a5`**，56 包/334 资源、788/1255/478；逐项归因见 `_work/dmg-r2-qiuluo-integration.md`；未推送。

- **R6 治理收尾（`dmg-r6-governance-integration`）**：`9a5e4318`→**`50e05db9`**（0 数字漂移）；读数、冲突与 dist 摘要见 `_work/dmg-r6-governance-integration.md` 与 Git 历史；未推送。

- **R1 后续小批：心 z06 / 仇远退出清零 / 达妮娅 r31 清空侧不设门（`dmg-r1-followup-integration`）**：已按 ACTIVE-SIZE 限额归档；`13a8e227`→**`49ff52d0`**（零冲突）；785/1255/478、426 轴 0 差、默认=显式关闭 426/0、准入 327/327/0、九闸 **9/0/0**（未跑受限档，skipLedger 1）、dist 3,965,310 B／SHA-256 `f3d785db…012b0c`／SW `f3d785db0c08`；C792/C793、ADR-11 与逐行归意见 Git 历史与 `_work/dmg-r1-followup-integration.md`；未推送。

- **T3/T4 后续：单表保存事务 + 坏存档诊断 + 旧 `switchPolicy` 残留提示（`fix-t3-t4-followup-integration`）**：`1f48ff14`→**`9bfcb2be`**（无内容冲突；10 个 UI 文件与来源逐字一致）。单表保存改为候选→引擎先验→存储后写→失败回滚；启动逐键诊断坏存档、保留合法子表与原文并允许显式修复/清空；孤立 `switchPolicy` 只读提示、不删字段。ui **478**、引擎 **783**、基线 **1255**；426 轴 0 差、准入 327/327/0；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist **3,965,244 B**／SHA-256 `b1e97087…8dea`／SW `b1e970876df8`；8787 双地址 200 且逐字节等于 dist。报告 `_work/fix-t3-t4-followup-integration.md`；未推送。

- **T3 帧表导入事务/清空全部 + T4 `segPlan` 门控集成验收（`fix-t3-t4-integration`）**：已按 ACTIVE-SIZE 限额归档；`d128777a`→`35305202`（仅 WORKLOG 冲突，按主库历史＋来源 lane 行＋本行并集解），读数/冲突/dist 摘要见 Git 历史与 `_work/fix-t3-t4-integration.md`；未推送。

- **T2 官方面板爆伤生成 + T5 负零显示集成验收（`fix-t2-t5-integration`）**：已按 ACTIVE-SIZE 限额归档；`e0518861`→`be339491`（仅 WORKLOG 冲突，Wu 授权并集）；读数/冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/fix-t2-t5-integration.md`；未推送。

- **G5 剩余 A 类读者批集成验收（`dmg-g5-readers-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `f08d10a7`／`e546a54b`→`22f68be6`／`7c509b29`＋`6c61072c`，读数、冲突、重锁与 dist 摘要见 Git 历史和 `_work/dmg-g5-readers-integration.md`；未推送。

- **组3 剩余资源批集成验收（`dmg-res-g3-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `fab43686`／`e392e429` 按序 cherry-pick 为 `dee63674`／`873130ed`，读数、冲突清单、重算与 dist 摘要见 Git 历史与 `_work/dmg-res-g3-integration.md`；未推送。

- **组6 剩余读者 + 清宵 W-27 集成验收（`dmg-g6-readers-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `d3efe475`／`861debdb`／`7b1497f4` 按序 cherry-pick 为 `66374b32`／`696a64db`／`ab771b49`，读数、冲突清单、重锚与 dist 摘要见 Git 历史与 `_work/dmg-g6-readers-integration.md`；未推送。

- **H3 派生来源行 + N3 轴起手值首行语义集成验收（`fix-h3-n3-integration`）**：已按 ACTIVE-SIZE 限额归档；`865f10c8`／`08e3e98e`→`30a4d47a`／`c4607143`；读数与逐项归意见 Git 历史与 `_work/fix-h3-n3-integration.md`；未推送。

- **append 派生段吃 `beforeHit` 的 `add` 集成验收（`fix-append-beforehit`）**：已按 ACTIVE-SIZE 限额归档；来源 `40400889`→`357f8895`、`a409cebd`→`90594c50`、`31f687dc`、`c928fc88` 按序落库，读数/冲突/12 卡重锁/指纹新档/dist 摘要见 Git 历史与 `_work/fix-append-beforehit-integration.md`；未推送。
- **高影响五角色资源批集成验收（露帕狼焰/狼魂 · 露西传输协议/根权限 · 心霆霓 · 吟霖审判值/审判之雷 · 尤诺灵性）**：已按 ACTIVE-SIZE 限额归档；来源 `22cdaf2c`→`e75e82fc`、另有 `21261ca1`，读数/冲突/重锁/dist 摘要见 Git 历史与 `_work/dmg-res-g5-integration.md`；未推送。

- **组6 剩余资源批集成验收（炽霞热压弹 / 丹瑾彤华 / 夏空音律）**：已按 ACTIVE-SIZE 限额归档；`d2e74c2f`→`20ab3e5a`；读数与 dist 摘要见 Git 历史与 `_work/dmg-res-g6-integration.md`；未推送。

- **景燃【荧惑】召唤（oncePerAction）+ 删官方轴手写 z21 集成验收**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-jingran-yinghuo-integration.md`。

- **琳奈 C3 预调色时间门 + 莫特斐多层轴集成验收**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-linna-c3-mofei-card-integration.md`。
- **资源流转表纳入 stack 资源集成**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/ui-stack-flow-integration.md`。
- **琳奈 C3 预调色门 + 莫特斐多层专用轴（lane）**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-linna-c3-mofei-card.md`。

- **灯灯+琳奈双批 · G4 缺失资源 · P0 四角色资源 · 莫特斐加强音层数 四条更早集成**：已按 ACTIVE-SIZE 限额归档为指针；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-dengdeng-linna-integration.md`、`_work/dmg-res-g4-integration.md`、`_work/dmg-res-p0-integration.md`、`_work/dmg-mofei-integration.md`。
- **B5c 伤害资源统一模型正式默认开启集成验收**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-res-runtime-b5c-integration.md`。

- **B4 伤害资源统一模型集成验收**：已按 ACTIVE-SIZE 限额归档；读数、冲突与 dist 摘要见 Git 历史（本文件精简前的提交）与 `_work/dmg-res-runtime-b4-integration.md`。

- **更早批次摘要（B1d～B5c、B2a～B3 等）**：已按 ACTIVE-SIZE 限额归档；原文从 Git 历史（本文件被精简前的提交）与 `_work/` 对应报告读取（B4/B5a/B5c 的 lane 侧原文见 `_work/dmg-res-runtime-b4.md`、`b5a`、`b5c`）。
## 5. 归档指针

- 逐版提交与合并证据：Git 历史（按提交号、批次标签与路径检索）。
- 批次验收原文：`_work/`、`_work/verify/<标签>/`；这些历史报告不是活跃规范。
- 测试纪律历史论证：`机制交流/26-声明化迁移台账.md`；施工入口以 113 为准。
- 技能分段实施/审查：115/116 已归档（`git show 2f3ed027:机制交流/115-技能分段实施记录.md`），仅作历史记录；活跃规格为 114。
- 旧版 WORKLOG 的完整认领表：从本文件被精简前的 Git 提交读取，不在本页复制。
