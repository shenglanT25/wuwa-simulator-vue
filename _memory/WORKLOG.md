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
| dmg-r4-windows-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r4-windows` 的 `2c659d1a`（基于 `6752b3e7`）cherry-pick（冲突停止）；R4 C801–C805 顺延 **C811–C815**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；本批 0 数字漂移、不重锁 baseline；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `e13d8a66`；`2c659d1a`→**`e75bdf02`**（7 文件全冲突：断言块顺延 C811–C815、`_axis.fields`/`FULL_KEYS` 并集、admission 与内联包重算 382→393）；60 包/**393 资源**/393 准入（`fba5e970…`）；**807/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist 4,197,859 B／SHA `2ef2b872…ec37`／SW `2ef2b8724f7c`；8787 双地址逐字节一致；报告 `_work/dmg-r4-windows-integration.md`；未推送 |
| dmg-r5-scatter-a-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r5-scatter-a` 的 `fe7c6356`（基于 `6752b3e7`）cherry-pick（冲突停止）；散点A C801–C806 顺延 **C805–C810**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；本批 0 数字漂移、不重锁 baseline；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `3aabaaac`；`fe7c6356`→**`1707ca64`**（6 处冲突，按派单口径解）；23 资源/**382**/准入 382（`b9ad6373…`）；**802/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist 4,153,811 B／SHA `a2d0189c…d38ce8`／SW `a2d0189c8b5b`；8787 双地址逐字节一致；报告 `_work/dmg-r5-scatter-a-integration.md`；未推送 |
| dmg-r5-system-b-integration | 来源 `C:\002START\ww-parallel\lane-dmg-r5-system-b` 的 `2cbf98ec`（实现）／`ba31418f`（报告）按序 cherry-pick（冲突停止），两者均基于 `6752b3e7`；**C801–C804 直落不改号**；包/准入/runtime/selftest 从合并后数据重算（幂等）；露帕 3 卡 buff 账本重锁、伤害不变；指定检查/九闸/build/8787、报告与显式收尾提交；不推送 | ✅ 2026-12-12；主库起点 `6752b3e7`；`2cbf98ec`→**`2dab52e9`**、`ba31418f`→**`97b1962b`**（**零冲突**：lane 起点=主库 HEAD，WORKLOG 并集与 C 号顺延口径均未触发；落地树与来源逐字节相同）；60 包/**359 资源**/359 准入（`cb4414a6…`）；**796/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist 4,083,006 B／SHA `5c26f5eb…105eb`／SW `5c26f5ebfdb7`；8787 双地址逐字节一致；报告 `_work/dmg-r5-system-b-integration.md`；未推送 |
| dmg-r3-emptyblocks-integration | 来源 `lane-dmg-r3-emptyblocks` 的 `8a092344` cherry-pick；R3 C792–C795 顺延 **C797–C800**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算 | ✅ 已按 ACTIVE-SIZE 限额归档；`72e60c66`；60 包/346 资源/346 准入；792/1255/478；九闸 9/0/0；报告 `_work/dmg-r3-emptyblocks-integration.md`；未推送 |
| dmg-r1-followup-integration | 来源 `13a8e227`（`lane-dmg-r1-followup`）cherry-pick 至 `49ff52d0`（零冲突）；C792/C793＋ADR-11；九闸/build/8787 | ✅ 2026-12-12；785/1255/478；426 轴 0 差；327/327/0；9/0/0；dist 3,965,310 B／SW `f3d785db0c08`；报告 `_work/dmg-r1-followup-integration.md`；未推送 |
| dmg-r1-followup（本 lane · `lane-dmg-r1-followup`，`parallel/dmg-r1-followup`，`a8f53431`） | R1 后续小批：C792/C793 成对断言＋达妮娅 r31 W-01 收口（ADR-11）；包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；785/1255/478；426 轴 0 差、327/327/0；0 数字漂移；报告 `_work/dmg-r1-followup.md`；未跑九闸/build/8787，未推送） |
| dmg-r6-governance（`lane-dmg-r6-governance`，`parallel/dmg-r6-governance`，`a8f53431`） | R6：S2/H4/审计67/master | ✅ 2026-12-12；ui478/引擎784/基线1255；报告 `_work/dmg-r6-governance.md`；未推送 |
| dmg-r2-qiuluo-integration | 来源 `7d528987`（`lane-dmg-r2-qiuluo`）cherry-pick 至 `c14437a5`（3 处冲突：test-engine 顺延 C795/C796、admission 与内联包重算）；九闸/build/8787 | ✅ 2026-12-12；56 包/334 资源/334 准入；788/1255/478；426 轴 0 差；9/0/0；dist 3,993,611 B／SW `355cc0cfce42`；报告 `_work/dmg-r2-qiuluo-integration.md`；未推送 |
| dmg-r2-qiuluo（本 lane · `lane-dmg-r2-qiuluo`，`parallel/dmg-r2-qiuluo`，`a8f53431`） | 秋水【雾滴 6】/【雾化子弹】/【迷雾潜行】/【虚实之门】＋ 洛可可【想象力 300】/【飞跃幻想】/【珍奇箱】；7 资源 / 15 规则 / 2 轴行字段 / 3 轴级输入；包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；785/1255/478；426 轴 0 差；334/334/0；H=0/W=72；0 数字漂移；报告 `_work/dmg-r2-qiuluo.md`；未推送） |
| dmg-r6-governance-integration | 来源 `9a5e4318`（`lane-dmg-r6-governance`）cherry-pick；C792 顺延 C794、S2/H4/审计67/master；WORKLOG 并集；内联包/准入重算；九闸/build/8787 | ✅ 已按 ACTIVE-SIZE 限额归档；`9a5e4318`→**`50e05db9`**；读数、冲突与 dist 摘要见 §4 与 `_work/dmg-r6-governance-integration.md`；未推送 |
| fix-t3-t4-followup-integration | 来源 `1f48ff14`（`lane-fix-t3-t4-followup`）cherry-pick；单表保存事务＋坏存档诊断；UI 源码不得整文件覆盖 | ✅ 已按 ACTIVE-SIZE 限额归档；`1f48ff14`→**`9bfcb2be`**；读数与 dist 摘要见 §4 与 `_work/fix-t3-t4-followup-integration.md`；未推送 |
| fix-t3-t4-followup（lane-fix-t3-t4-followup，parallel/fix-t3-t4-followup，2a7f2421） | 单表保存候选→引擎先验→存储→失败回滚；损坏本机存档坏键诊断；旧行孤立 switchPolicy 提示 | ✅ 已按 ACTIVE-SIZE 限额归档；读数见 Git 历史与 `_work/fix-t3-t4-followup.md`；未跑九闸/build/8787，未推送 |
| dmg-g5-readers-integration | 来源 `lane-dmg-g5-readers` 的 `f08d10a7`／`e546a54b` 按序 cherry-pick；G5 `C780-784`→**C787-791**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest/指纹重算；露西 5 卡＋尤诺 panel/2 comp 重锁 | ✅ 已按 ACTIVE-SIZE 限额归档；56 包/327 资源/327 准入；783/1255/462；九闸 9/0/0；报告 `_work/dmg-g5-readers-integration.md`；未推送 |
| dmg-g5-readers（本 lane · `lane-dmg-g5-readers`，`parallel/dmg-g5-readers`，`668063a3`） | 露西【算法压缩】/ 露帕【赛点沸腾】12s / 心【疾霆】至多 16 层 / 尤诺【月相流转】15s＋弦月/新月 / 菲比 C6 输出轴卡；包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；776/1255/456；426 轴 0 差；准入 316/316/0；5 卡重锁＋指纹 5 段；报告 `_work/dmg-g5-readers.md`；未推送） |
| dmg-res-g3-integration | 来源 `C:\002START\ww-parallel\lane-dmg-res-g3` 的 `fab43686`（实现）／`e392e429`（报告）按序 cherry-pick（冲突停止）；G3 `C780-783`→**C783-786**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；WORKLOG 保留主库历史；本批 0 数字漂移、不重锁 baseline；指定检查/九闸/build/8787、报告与显式收尾提交 | ✅ 2026-12-12；主库起点 `e3323560`；`fab43686`→`dee63674`、`e392e429`→`873130ed`；56 包/320 资源/320 准入；**778/1254/462**；425 轴 0 差；九闸 9/0/0；dist 3,932,141 B／SHA `20d553cc…c3088c`／SW `20d553cc5217`；8787 双地址逐字节一致；报告 `_work/dmg-res-g3-integration.md`；未推送 |
| dmg-g6-readers-integration | 来源 `d3efe475`／`861debdb`、`7b1497f4`（`lane-dmg-g6-readers`）按序 cherry-pick；逐层 `deep` 保留、静态 `qing_lock` 删除（ADR-10）；包/准入/runtime/selftest 重算；指纹新档；九闸/build/8787 | ✅ 已按 ACTIVE-SIZE 限额归档；`d3efe475`→`66374b32`、`861debdb`→`696a64db`、`7b1497f4`→`ab771b49`；读数、冲突与 dist 摘要见 §4 与 `_work/dmg-g6-readers-integration.md`；未推送 |
| fix-t2-t5（lane-fix-t2-t5，parallel/fix-t2-t5，213a3697） | T2 生成器爆伤推导/缓存兜底；T5 负零显示；定向与指定检查 | ✅ 2026-12-12；6/463/771/1254 全绿、0 漂移；报告 `_work/fix-t2-t5.md`；未跑九闸/build/8787，未推送 |
| fix-t2-t5-integration | 来源 `e0518861`（`lane-fix-t2-t5`）cherry-pick；T2 生成器/check_panel_wiki/6 测试＋T5 damage.js/测试；保留主库 WORKLOG 历史 | ✅ 已按 ACTIVE-SIZE 限额归档；`e0518861`→**`be339491`**；读数与 dist 摘要见 §4 与 `_work/fix-t2-t5-integration.md`；未推送 |
| fix-t3-t4（lane `lane-fix-t3-t4`，起点 `213a3697`） | T3 导入先验/回滚/清空；T4 `segPlan` 门控；UI 测试与指定全量；报告 `_work/fix-t3-t4.md` | ✅ 2026-12-12；468/771/1254；425轴0差；H0/W72；lint 0/0/29；文档11/0；路径350/0；未跑九闸/build/8787，未推送 |
| fix-t3-t4-integration | `d128777a`→`35305202`；T3 事务/清空、T4 门控；九闸/build/8787/报告/显式提交 | ✅ 2026-12-12；469/783/1255；426 轴 0 差；327/327/0；九闸 9/0/0；dist 3,959,785 B／SHA `9281b1a5…`／SW `9281b1a5f2dd`；8787 双地址逐字节一致；未推送 |
| dmg-g6-readers（本 lane · `lane-dmg-g6-readers`，`parallel/dmg-g6-readers`，`668063a3`） | 炽霞【加麻加辣】真层数 ＋ 清宵琴心/剑韵/心剑意未知生成 ＋ **W-27 删静态 `qing_lock`、保留逐层 deep**（ADR-10）；另修 `TL.preloadBuffs` 不查 `resGate` 的缺口；包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；774/1254/456；425 轴 0 差、311 准入；4253 行 0 差、`rebaselined` 94→104；报告 `_work/dmg-g6-readers.md`；未推送） |
| dmg-res-g5-integration | 来源 `C:\002START\ww-parallel\lane-dmg-res-g5` 的 `22cdaf2c` cherry-pick（冲突停止）；G5 `C767-771`→**C773-777**；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest/baseline 从合并后数据重算；指定检查/九闸/build/8787、报告与显式收尾提交 | ✅ 2026-12-12（读数、归因与 dist 摘要见 §4；报告 `_work/dmg-res-g5-integration.md`）；未推送 |
| dmg-res-g6-integration | 来源 `lane-dmg-res-g6` 的 `d2e74c2f` cherry-pick（冲突停止）；C767-769→C770-772；`data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算 | ✅ 2026-12-12；主库起点 `54604bc0`；3 资源（炽霞热压弹70/丹瑾彤华120/夏空音律3）55 包/**296 资源**/296 准入；765/1254/456；425 轴 0 差；九闸 9/0/0；dist 3,824,632 B／SW `9e61867a2df2`；报告 `_work/dmg-res-g6-integration.md`；未推送 |
| fix-append-beforehit（本 lane · 独立克隆 `lane-fix-append-beforehit`，起点 `54604bc0`） | `Mech.hitAdds` 的 `beforeHit` 拆「数值贡献／结算簿记」两截；C779 成对断言；4 角色 12 卡重锁＋指纹重录 | ✅ 完成（2026-12-12；读数见 §4 与报告 `_work/fix-append-beforehit.md`；未跑九闸/build/8787，未推送） |
| dmg-jingran-yinghuo-integration | 来源 `e9da02dc` cherry-pick＋经理裁定删官方轴手写 `z21`；基准/模型/指纹按合并后数据重算 | ✅ 2026-12-12；读数、归因与 dist 摘要见 §4；报告 `_work/dmg-jingran-yinghuo-integration.md`；未推送 |
| dmg-linna-c3-mofei-card-integration | 来源 `e58fb250`／`4b00dfb9` 按序 cherry-pick、指定检查/九闸/build/8787、报告与显式收尾提交 | ✅ 2026-12-12；读数与 dist 摘要见 §4；报告 `_work/dmg-linna-c3-mofei-card-integration.md`；未推送 |
| ui-stack-flow-integration | 来源 `e0f892cf` cherry-pick、指定检查/九闸/build/8787、集成报告与显式收尾提交 | ✅ 已按 ACTIVE-SIZE 限额归档；`4d93078e`；456/759/1251；准入 291/291；九闸 9/0/0；报告 `_work/ui-stack-flow-integration.md`；未推送 |
| ui-stack-flow（本 lane · 独立克隆 `lane-ui-stack-flow`，分支 `parallel/ui-stack-flow`，起点 `45b80eac`） | 行检查器「资源流转」纳入 `stack.*`；行级覆盖白名单；res/stack 同键去重；UI 测试与指定全量 | ✅ 2026-12-12；456/456、759/759、1251/1251、422轴0差、291/291、H=0/W=72、lint 0/0/29、文档11/0、路径350/0；报告 `_work/ui-stack-flow.md`；未跑九闸/build/8787；未推送 |
| dmg-linna-c3-mofei-card（本 lane · 独立克隆 `lane-dmg-linna-c3-mofei-card`，分支 `parallel/dmg-linna-c3-mofei-card`，起点 `45b80eac`） | 琳奈 C3 预调色「流光 ≥120」时间门（防双算、逐行归因/重锁）＋ 莫特斐 `songLayers@c4` 多层/窗末边界输出轴卡；模型包/准入/runtime/test-engine 同步 | ✅ 完成（2026-12-12；761/1254/452；425 轴 0 差；293/293/0；报告 `_work/dmg-linna-c3-mofei-card.md`；未跑九闸/build/8787，未推送） |
| dmg-res-runtime-b5c-integration | 来源 `0341a7ab` cherry-pick、检查/九闸/build/8787、报告与显式提交 | ✅ 2026-12-12；读数与 dist 摘要见 §4；报告 `_work/dmg-res-runtime-b5c-integration.md`；未推送 |
| dmg-res-runtime-b5c（本 lane · 独立克隆 `lane-dmg-res-runtime-b5c`，分支 `parallel/dmg-res-runtime-b5c`，起点 `8614617c`） | B5c 正式默认开启（保留显式关闭）：`RESOURCE_MODEL_RUNTIME_DEFAULT` 0→1、UI 默认选项跟随 `flag.compiled`、显式关闭落 0 回 legacy、`--default-vs-explicit-off` 全库对拍、C743/C745 扩、准入重冻结 | ✅ 完成（2026-12-12；417 轴默认=显式关闭 0 差异、28/28、451/451、742/742、1246/1246、schema H=0/W=72；报告 `_work/dmg-res-runtime-b5c.md`；未 build/8787/推送） |
| dmg-res-g3（本 lane · 独立克隆 `lane-dmg-res-g3`，分支 `parallel/dmg-res-g3`，起点 `668063a3`） | 凌阳【狮魂100】／守岸人【实论数据5段】／折枝【灵韵90·鹤影3幅·极意2层】／散华【冰棱·冰棘·冰川·透视】；模型包/准入/runtime/test-engine 同步 | ✅ 已按 ACTIVE-SIZE 限额归档；读数与归因见 §4 与 `_work/dmg-res-g3.md` |
| 历史集成批（dmg-res-runtime-b1b~b5c、b2a~b3、dmg-dengdeng-linna / dmg-jingran-xingtu / dmg-res-g4 / dmg-cardo-c3、fix-append-beforehit-integration、fix-h3-n3-integration、agent-* 等 29 项） | 逐版范围、读数与报告指针见 Git 历史与 `_work/*-integration.md`（如 `dmg-dengdeng-linna` / `dmg-jingran-xingtu` / `dmg-res-g4` / `dmg-cardo-c3`）；本页按 ACTIVE-SIZE 限额不再保留长表 | ✅ 已归档 |
| dmg-mofei-layers-integration | 莫特斐 `cab039cc`→`fa2e36ba`、`855433fd`→`6bca3e1d`；C758→**C766**（景燃/灯灯/琳奈编号保留）；资源 289→291；759/1251/452；422 轴 0 差；九闸 9/0/0；dist 3,799,191 B／SW `5fea15e3d4fd`；8787 双地址逐字节一致 | ✅ 报告 `_work/dmg-mofei-integration.md`；未推送 |

## 3. 等待 / 阻塞

当前无。权限、验收资源或外部依赖阻塞应在此点名，并写明解除条件。

## 4. 最近完成摘要

- **R4 形态窗批：爱弥斯流溢辉光600/光翼共奏之时5s/流光增幅15s/于此释放60s + 布兰特喝彩100/幕间掌声 + 奥古斯塔战势100/权炳100 + 安可失序值100/黑咩失序 + 守岸人坍缩核5枚（`dmg-r4-windows-integration`）**：`e13d8a66`→**`e75bdf02`**（`2c659d1a` cherry-pick，7 文件全冲突：断言块 **C801–C805 顺延 C811–C815**、`_axis.fields` 尾块并集、`FULL_KEYS` 并入既有条目、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 382→**393**）。11 条资源 / 26 条规则 / 6 个轴行字段 / 5 个轴级输入 ⇒ 规则 803→**829**；64 包 / **393 资源** / 准入 393（`fba5e970…`）、内联包 **925,231 B**。11 条**全无乘区读者** ⇒ **0 数字漂移、未重锁任何卡**；`baseline-run` 1255/1255、指纹 4253 行差异 0、`--vs-archive` 差异 0。**807/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265、schema H=0/W=72、phase-fields 829 条踩点 0；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,197,859 B**／SHA `2ef2b872…ec37`／SW `2ef2b8724f7c`（A/B：内联包 +27,794、`data/` +16,254，相加 = +44,048 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r4-windows-integration.md`；未推送。

- **R5 数值散点批 A：赞妮冗余动能/嘉贝莉娜罪火/洛瑟菈印象·照片·铭记/陆·赫斯日辉庇覆·续写白昼·黄金诊律/珂莱塔镜向箔·镀色晶/卡提希娅剑之影·显化12s（`dmg-r5-scatter-a-integration`）**：`3aabaaac`→**`1707ca64`**（`fe7c6356` 直落，6 处冲突按派单口径解：断言块 **C801–C806 顺延 C805–C810**、`data/机制-状态.js` 自动合并、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 359→**382**；`FULL_KEYS` 把来源的重复键并入既有行，语义等价）。23 条资源 / 30 条新规则 + 改写 1 条（洛瑟菈 a11 照片门）⇒ 规则 773→**803**、5 个轴行字段、3 个轴级输入；64 包 / **382 资源** / 准入 382（`b9ad6373…`）、内联包 **893,972 B**。23 条**全无乘区读者** ⇒ **0 数字漂移、未重锁任何卡**；`baseline-run` 1255/1255、指纹 4253 行差异 0、`--vs-archive` 差异 0。**802/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265、schema H=0/W=72、phase-fields 803 条踩点 0；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,153,811 B**／SHA-256 `a2d0189c…d38ce8`／SW `a2d0189c8b5b`（A/B：`data/` +27,389、内联包 +43,416，相加 = +70,805 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-scatter-a-integration.md`；未推送。

- **R5 体系链批 B：弗洛洛乐声6/定音 + 西格莉卡专注/回声20s/凝语30s + 露帕追杀 + 心统御13s/了尘愿/承天则24s（`dmg-r5-system-b-integration`）**：`6752b3e7`→**`97b1962b`**（`2cbf98ec`→`2dab52e9`、`ba31418f`→`97b1962b`，**零冲突**：lane 起点与主库 HEAD 同为 `6752b3e7` ⇒ WORKLOG 并集与 C 号顺延口径均未触发；落地树与来源 `ba31418f` 逐字节相同）。13 条资源（弗洛洛 2/西格莉卡 4/露帕 2/心 5）、22 条规则、2 个轴行字段（`fllLs`/`xgNy`）；规则 751→**773**、准入 **359/359/0**（`cb4414a6…`）、内联包 **845,069 B**。12 条资源**无乘区读者** ⇒ 0 数字漂移；唯一进账本是露帕 r21「你无法逃离！」清队伍追猎/荣光（C6 起不清）⇒ 3 张露帕轴卡 `hits[4].buffIds` 各少 `lp_hunt_atk/lp_hunt_elem/lp_rong_res`，**伤害逐位不动**，已按 113 §3 逐行归因并重锁（`relock.reason/at/oldValues[3]/history` 10 条）；`manifest.json` 差异面只有 `.files[483..485].sha256` ＋ `.relock`（其余 488 条 sha 与 `counts` 逐字段相同）。**796/1255/478**；426 轴 0 差、默认=显式关闭 426/0、selftest 7/7/265；schema H=0/W=72；**九闸 9/0/0**（未跑受限档，skipLedger 1）；dist **4,083,006 B**／SHA-256 `5c26f5eb…105eb`／SW `5c26f5ebfdb7`（A/B：`data/` +16,378 B、内联包 +27,018 B，相加 = +43,396 无交互项）；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-r5-system-b-integration.md`；未推送。

- **R3 空角色资源批（`dmg-r3-emptyblocks-integration`）**：已按 ACTIVE-SIZE 限额归档；`8a092344`→**`72e60c66`**（12 资源、0 漂移、C797–C800）；读数、冲突与 dist 摘要见 `_work/dmg-r3-emptyblocks-integration.md` 与 Git 历史；未推送。

- **R2 空角色资源批：秋水雾滴/雾化子弹/迷雾潜行 + 洛可可想象力/飞跃幻想/珍奇箱（`dmg-r2-qiuluo-integration`）**：已按 ACTIVE-SIZE 限额归档；`7d528987`→**`c14437a5`**，56 包/334 资源、788/1255/478、九闸 9/0/0、dist 3,993,611 B／SW `355cc0cfce42`；逐项归因见 `_work/dmg-r2-qiuluo-integration.md`；未推送。

- **R6 治理收尾（`dmg-r6-governance-integration`）**：已按 ACTIVE-SIZE 限额归档；`9a5e4318`→**`50e05db9`**（0 数字漂移）；读数、冲突与 dist 摘要见 `_work/dmg-r6-governance-integration.md` 与 Git 历史；未推送。

- **R1 后续小批：心 z06 / 仇远退出清零 / 达妮娅 r31 清空侧不设门（`dmg-r1-followup-integration`）**：已按 ACTIVE-SIZE 限额归档；`13a8e227`→**`49ff52d0`**（零冲突）；785/1255/478、426 轴 0 差、默认=显式关闭 426/0、准入 327/327/0、九闸 **9/0/0**（未跑受限档，skipLedger 1）、dist 3,965,310 B／SHA-256 `f3d785db…012b0c`／SW `f3d785db0c08`；C792/C793、ADR-11 与逐行归意见 Git 历史与 `_work/dmg-r1-followup-integration.md`；未推送。

- **T3/T4 后续：单表保存事务 + 坏存档诊断 + 旧 `switchPolicy` 残留提示（`fix-t3-t4-followup-integration`）**：`1f48ff14`→**`9bfcb2be`**（无内容冲突；10 个 UI 文件与来源逐字一致）。单表保存改为候选→引擎先验→存储后写→失败回滚；启动逐键诊断坏存档、保留合法子表与原文并允许显式修复/清空；孤立 `switchPolicy` 只读提示、不删字段。ui **478**、引擎 **783**、基线 **1255**；426 轴 0 差、准入 327/327/0；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist **3,965,244 B**／SHA-256 `b1e97087…8dea`／SW `b1e970876df8`；8787 双地址 200 且逐字节等于 dist。报告 `_work/fix-t3-t4-followup-integration.md`；未推送。

- **T3 帧表导入事务/清空全部 + T4 `segPlan` 门控集成验收（`fix-t3-t4-integration`）**：已按 ACTIVE-SIZE 限额归档；`d128777a`→`35305202`（仅 WORKLOG 冲突，按主库历史＋来源 lane 行＋本行并集解），读数/冲突/dist 摘要见 Git 历史与 `_work/fix-t3-t4-integration.md`；未推送。

- **T2 官方面板爆伤生成 + T5 负零显示集成验收（`fix-t2-t5-integration`）**：`e0518861`→**`be339491`**（仅 WORKLOG 冲突，Wu 授权并集）。T2 官方总爆伤减 1.5、全角百分号归一、缓存保守兜底；未跑 `main()`，生产 data 哈希不变。T5 统一负零归一，`-0/-MIN_VALUE/-0.49→0`、`-0.5→-1`，底层精度不变。Python 6/6、ui **463**、引擎 **783**、基线 **1255**；426 轴 0 差、准入 327/327/0；九闸 **9/0/0**（未跑受限档，skipLedger 1）；dist **3,958,443 B**／SHA-256 `aab154f2…ca6a05`／SW `aab154f2ecbc`；8787 双地址 200 且逐字节一致。报告 `_work/fix-t2-t5-integration.md`；未推送。

- **G5 剩余 A 类读者批集成验收（`dmg-g5-readers-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `f08d10a7`／`e546a54b`→`22f68be6`／`7c509b29`＋`6c61072c`，读数、冲突、重锁与 dist 摘要见 Git 历史和 `_work/dmg-g5-readers-integration.md`；未推送。

- **组3 剩余资源批集成验收（`dmg-res-g3-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `fab43686`／`e392e429` 按序 cherry-pick 为 `dee63674`／`873130ed`，读数、冲突清单、重算与 dist 摘要见 Git 历史与 `_work/dmg-res-g3-integration.md`；未推送。

- **组6 剩余读者 + 清宵 W-27 集成验收（`dmg-g6-readers-integration`）**：已按 ACTIVE-SIZE 限额归档；来源 `d3efe475`／`861debdb`／`7b1497f4` 按序 cherry-pick 为 `66374b32`／`696a64db`／`ab771b49`，读数、冲突清单、重锚与 dist 摘要见 Git 历史与 `_work/dmg-g6-readers-integration.md`；未推送。

- **H3 派生来源行 + N3 轴起手值首行语义集成验收（`fix-h3-n3-integration`）**：来源 `865f10c8`／`08e3e98e` 按序 cherry-pick 为主库 `30a4d47a`／`c4607143`，**零冲突**（lane 起点与主库 HEAD 同为 `668063a3`，生成件也无需改写）。H3 台账边界改「`_rowIdx` 优先、`auto===true` 的派生事件回落 `srcRow`」＋同次施放追加段由命中账本续末刻＋诊断层跳过追随记录：全库 429 卡不变量违反 **28→0** 行（22 派生＋6 追加段；台账记录 3,424→**3,649**、多记录行 0→**22**），25 张卡台账变化而总伤/行直伤/命中账逐位不变。N3 行字段改「轴起手值」首行专用入口、非首行只给警告并点名「第 N 步」与旧值，10 组标题＋2 条通用文案改口（只改文案，资源矩阵 309 行逐字未动）。462/771/1254、425 轴 0 差、默认=显式关闭 425/0、准入 309/309/0（`d61f6b2d…`）、schema H=0/W=72、lint 0/0/29、文档 11/0、路径 350/0；九闸 **9/0/0**（按派单未跑受限档，skipLedger 1）；dist 3,880,752 B／SHA-256 `01949e63…34b1`／SW `01949e630607`；8787 双地址 200 且逐字节等于 dist。报告 `_work/fix-h3-n3-integration.md`；未提交 dist、未推送。

- **append 派生段吃 `beforeHit` 的 `add` 集成验收（`fix-append-beforehit`）**：已按 ACTIVE-SIZE 限额归档；来源 `40400889`→`357f8895`、`a409cebd`→`90594c50`、`31f687dc`、`c928fc88` 按序落库，读数/冲突/12 卡重锁/指纹新档/dist 摘要见 Git 历史与 `_work/fix-append-beforehit-integration.md`；未推送。
- **高影响五角色资源批集成验收（露帕狼焰/狼魂 · 露西传输协议/根权限 · 心霆霓 · 吟霖审判值/审判之雷 · 尤诺灵性）**：已按 ACTIVE-SIZE 限额归档；来源 `22cdaf2c`→`e75e82fc`、另有 `21261ca1`，读数/冲突/重锁/dist 摘要见 Git 历史与 `_work/dmg-res-g5-integration.md`；未推送。

- **组6 剩余资源批集成验收（炽霞热压弹 / 丹瑾彤华 / 夏空音律）**：来源 `d2e74c2f` 已 cherry-pick 为主库 `20ab3e5a`（7 文件，+598/−74）。`data/机制-状态.js` 按角色块自动合并零冲突（炽霞 `res {}`→热压弹+3 规则、丹瑾 rules 4→7、夏空 `res {}`→音律+3 规则；景燃/琳奈/莫特斐/清宵块逐字未动）。6 处冲突全在生成件/计数：admission 与内联包取主库后按合并后数据重算，verify/selftest/ui 测试计数 293→296、55 包，test-engine 尾部断言块保留主库 C767/C768 后接来源三块并顺延 **C770/C771/C772**（断言体一字未改）。三条资源均**无乘区读者**：炽霞 e11 每发 −1 + 协奏 0.5、C4 r1 +60；丹瑾 z11 清空 / z12 扣 120、C4 仍读旧「资源」列；夏空 a4（C3 +2）/变1 生成、z21 清空；两条「单次量原文未给」走 `chxHeatHit`/`djThGain` 默认 0。清宵凝识**只核不改**（C571/C657/C682 PASS，`qing_lock` W-27 未动）。55 包/**296 资源**/296 准入（sha256 `0642a9c9…`）；test-engine **765**、baseline **1254/1254**（漂移 0、闸2 19/19）、ui-v2 **456**、runtime **425 轴 0 差**、默认=显式关闭 425/0、selftest 7/7/265、schema H=0/W=72、phase-fields 639 条 0 踩点、lint 0/0/29、文档 11/0、路径 350/0；九闸 **9/0/0**（`test-engine@sandbox` 按派单未跑，skipLedger 1）。build 226 modules，dist **3,824,632 B**／SHA-256 `9e61867a2df2a9d4a5c45bf4b8ea39cd6f5d67edf32fce30a4106ba3d1739e3b`／SW `9e61867a2df2`；8787 双地址 200 且逐字节等于 dist。报告 `_work/dmg-res-g6-integration.md`；未提交 dist、未推送。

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
