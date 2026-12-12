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
| dodge-consumers（本 lane · `lane-event-dodge-success`，分支 `parallel/dodge-consumers`，起点 `6c38fdeb`） | 通用 `dodgeSuccess` 的**前两名消费者**（引擎零改动）：①秧秧·玄翎 `res.dodgeWin` 窗口（z01/z11/e01/e11/e12 开窗）＋`on:"dodgeSuccess"` `take{流响:min(50,现有)}`（W-01 不吞事件）＋轴级 `yyDodgeWin`(def 0)；②丹瑾绯光从「轴行手填 `闪避反击=1`」改真事件：`stack.djDodge`（`dur:axisVal('djDodgeWin')`/refresh，`take all`+`gain 1` 刷新窗）＋`dj_pass_gz.resGate:{djDodge,min:1}`＋术语 `闪避反击` 标 `_deprecated`；成对卡 `djGzOn/djGzOff` 重写（同批行、只差 `djDodgeWin` 3/0，两臂各补 `s1` 行）按 113 重锁 verified；新增 **C831/C832**；同步 C350/C416/C515/C537/C660/C711/C743/C744、schema `W/S1`（condText 认 needFlag/resGate）、admission 412→414、ui 两用例载体换吟霖 | ✅ 2026-12-12；**824/1255/482**（只加 C831/C832）；schema H=0 W=72（与改前同数）；runtime 426 轴 0 差、准入 **414/414** `9ac4a50f…`、默认臂=显式关闭臂 426/0；指纹 4253 行差异 0；九闸 **8/0/1**（skipLedger 2：vs-archive 无存档、sandbox 需受限子会话；退出码 1 来自 `SKIP>0`）；报告 `_work/dodge-consumers.md`；未推送 |
| event-dodge-success（本 lane · `lane-event-dodge-success`，分支 `parallel/event-dodge-success`，起点 `f29e4198`） | 通用「成功闪避」**派生前置事件**首个试点：引擎 `EVENT_KINDS` +`dodgeSuccess`、登记表 `ACTION_PRE_EVENTS`（动作⇒事件，不认角色名）、`actionEvents` 唯一调用点 = 行内管线最前（早于任何 hit）、段事件/派生行不 emit、独立取证账 `__DS_LOG`；`loadSkillsFor` 白名单 +`dodgeCounter`；99 条闪避反击技能打标；穗穗 2 条 `on:"dodgeSuccess"`（`ssForm`0⇒syx+35 / =1⇒ffx+102）；闸同步 schema-check（S5c-3 契约、轴行 7/规则 8 两名单）、phase-fields（`dodgeSuccess/pre`，不开放 `when`）、adapter 行号、ui-v2 行类型表 | ✅ 2026-12-12；**822/1255/482**（改前 `f29e4198` 实测 821/1255，只加 C830）；schema H=0 W=72（与改前同）；runtime 426 轴 0 差、准入 412/412 `333394c7…`；九闸 8/0/1（2 个 SKIP：无存档 vs-archive、需受限子会话 sandbox）；报告 `_work/event-dodge-success.md`；未推送 |
| qx-energy-formula（分支 `parallel/qx-energy-formula`，起点 `10a0b076`） | 千咲能量公式批（Wu 四轮口径）：【锯环残响】生成 a01/a02=总倍率/8.3、其余常态攻击+e01=/5.8；消耗 e21=/0.67、e22/e23/e24/e25/e26/r11/s21/s22=/1.8（oncePerAction、`min(…,res)` 只扣现有、W-01 不吞技能）；【电锯热力】无自然衰减，进模式起 6 秒、模式内造成伤害回满并刷新、满 6 秒下一击**先**退模式再结算不续命（退出即重置【命弦·本流】）；掠行 s31 扣 50（C5→25）并禁按秒回复 1 秒；`qxSawHit`/`qxSawUse` 手填口全删；报告 `_work/qx-energy-formula.md` | ✅ 2026-12-12；千咲 res 10→**12**、rules 26→**29**、轴级 77→**75**、全局资源 382→**384**；test-engine **824/824**（新增 C832 含反向自证）；baseline **1255/1255 漂移 0**（无卡有 e2x→r21 序列）⇒ **不重锁/不建新档**；指纹 `--vs-archive` 4253 行 0 差；runtime 426/0、默认=关闭 426/0、准入 **414/414/0**；ui-v2 **482/482**（面板夹具迁布兰特·喝彩、⑤ 臂改露帕·狼焰）；schema H=0/W=72；lint 0/0、文档 11/0、路径 352/0；未跑九闸/build/8787，未推送 |
| dmg-r5-guanzhu-card（本 lane · `lane-dmg-r5-form-c`，分支 `parallel/dmg-r5-guanzhu-card`，起点 = 主库 `f29e4198`） | 只补卡网：按 113 §4 新增输出轴 **`rotation/秧秧·玄翎@c3.guanzhu`**（4 行：a01 / a04 / revive / a11；**实际触发 C2【贯珠】337.98% 追加**，5 击含 2 发 `z52`，a04 无追加作对照）；`baseline-gen` 加声明、manifest/checklist 重生成、C745 轴数 426→427、新指纹档 `fp-archive-dmg-r5-guanzhu-card`；**`data/` 一位未动、无生产机制改动**；报告 `_work/dmg-r5-guanzhu-card.md` | ✅ 完成（2026-12-12；轴 **426→427**、轴卡 430→**431**、`manifest.files` 491→**492**；卡 `cum=75589`/`hitCount=5`；baseline **1256/1256 全绿**、权威 0 漂移；test-engine **821/821**（C745 轴 427、C247 问题 0）；fingerprint **4253 行 0 差**＋对上一档 **0 差**；runtime 轴 427/差异 0、默认=显式关闭 427/0；admission **PASS 412/412/0**（`db060206…`，未重写）；schema H0/W72；lint 0/0、文档 11/0、路径 352/0；未跑九闸/build/8787，未推送） |
| dmg-r5-form-followup-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r5-form-c` 的 `c91f2078`（基于 `acbaffcd`）cherry-pick（6 处冲突）；**不新增 C 号**，就地扩容既有 **C818/C820**；`data/机制-状态.js` 按角色块自动合并（千咲/秧秧·玄翎 与来源全等）；admission/runtime verify/selftest/内联包从合并后数据重算；0 数字漂移、不重锁、指纹不变；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `e9c88997`；`c91f2078`→**`0eeb6f21`**（断言体零改写直落、5 处计数冲突重算为 **412**）；60 包/**412 资源**/412 准入（`db060206…`）；**821/1255/482**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（skipLedger 1）；dist 4,288,510 B／SHA `09465fe1…647d`／SW `09465fe19514`；8787 双地址逐字节一致；报告 `_work/dmg-r5-form-followup-integration.md`；未推送 |
| dmg-r5-form-followup（本 lane · `lane-dmg-r5-form-c`，分支 `parallel/dmg-r5-form-followup`，起点 `acbaffcd`） | R5 收尾批：秧秧·玄翎 C2【贯珠】337.98% 追加段（独立 tag 与一链抗坠拆账）／千咲 `s31` 掠行＋消耗 50→25＋【电锯模式】形态位／釉瑚【飞白】待裁＋修千咲 `initFromAxis` 缺 3 映射 | ✅ 已归档（2026-12-12；375 资源/839 规则/1354 技能；813/1255/478、405/405/0、0 漂移；报告 `_work/dmg-r5-form-followup.md`） |
| dmg-r5-readers-integration | 来源 `lane-dmg-r5-scatter-a` 的 `8ef3552d`（基于 `acbaffcd`）cherry-pick（冲突停止）；R5 数值读者 C822/C823/C824 顺延 **C827/C828/C829**；`data/` 按角色块合并；admission/runtime verify/selftest/内联包重算；洛瑟菈两卡逐行归因重锁 | ✅ 2026-12-12；`8ef3552d`→**`74bd98e6`**；**411 资源**、规则 850；读数与冲突清单见报告 `_work/dmg-r5-readers-integration.md`；未推送 |
| dmg-r4-windows-integration | 来源 `lane-dmg-r4-windows` 的 `2c659d1a`（基于 `6752b3e7`）cherry-pick；R4 C801–C805 顺延 **C811–C815**；`data/` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；0 数字漂移、不重锁 | ✅ 2026-12-12；`2c659d1a`→**`e75bdf02`**；393 资源/393 准入；807/1255/478；426 轴 0 差；九闸 9/0/0；dist 4,197,859 B／SW `2ef2b8724f7c`；8787 逐字节一致；报告 `_work/dmg-r4-windows-integration.md`；未推送 |
| dmg-r5-scatter-a-integration | 来源 `lane-dmg-r5-scatter-a` 的 `fe7c6356`（基于 `6752b3e7`）cherry-pick；散点A C801–C806 顺延 **C805–C810**；`data/` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；0 数字漂移、不重锁 | ✅ 2026-12-12；`fe7c6356`→**`1707ca64`**；382 资源/382 准入；802/1255/478；426 轴 0 差；九闸 9/0/0；dist 4,153,811 B／SW `a2d0189c8b5b`；8787 逐字节一致；报告 `_work/dmg-r5-scatter-a-integration.md`；未推送 |
| dmg-r5-system-b-integration | 来源 `lane-dmg-r5-system-b` 的 `2cbf98ec`（实现）／`ba31418f`（报告）按序 cherry-pick（**零冲突**）；C801–C804 直落不改号；露帕 3 卡账本重锁、伤害不变 | ✅ 2026-12-12；→**`2dab52e9`**／**`97b1962b`**；359 资源/359 准入；796/1255/478；426 轴 0 差；九闸 9/0/0；dist 4,083,006 B／SW `5c26f5ebfdb7`；8787 逐字节一致；报告 `_work/dmg-r5-system-b-integration.md`；未推送 |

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
