# 工作区记忆（跨会话 · 只在本工作区生效）

> 任何会话在本工作区开工，**先读这一页**，再读 `AGENTS.md`。
> 格式：一条一个事实，带日期。改动请追加，不要覆盖历史条目。

- 2026-12-11：**B0 真缺陷修复批 · 集成完成（21 条资源真缺陷 + lane A/B 语义合并 + 三条必修 + 两个发现 + C728~C742 断言）**（数字助理 05:05 派发；主库起点 **`53ebe7d7`**，工作树保留 `90dc8003` 的 B0 WIP 未提交件；三 lane 独立克隆：A `3406df05`+`0ed33448`、B `6171bd56`、C 只读审计）。① **合并口径**：A/B 克隆都带同一份 WIP 起步 ⇒ 只取「相对 WIP 的语义增量」（A 的 `test-engine.mjs` +630/−30、B 的 `机制-状态.js` +61/−23 与 `增益-BUFFS.js` +9/−2）；`鸣潮伤害模拟器.html` **只手工加 1 行** `healExtra: Array.isArray(it.healExtra) ? it.healExtra : null`（L15092，`loadSkillsFor` 白名单；全库该赋值唯一 1 处，治疗段 WIP 未重复）。② **Lane C 三条必修全收口**：**(a) 陆·赫斯【黄金的裁量】** —— `e31/pre` 由 `set:{golden:"res.energy>=300"}`（会把 true 覆盖回 false）改 `if + set:{golden:true}`（只置真不清假）＋**新增 `on:"enter"` 起手满即入状态** ⇒ `cut@c0` 43,696 → **91,762**、`cut@c3` → **151,189**（= 改前正确值，改前是**少算 48,066 的回归**）；**(b) 秧秧·玄翎【流岚】** 补 `thisHit:true`（原文「**此次**重击·羽剑式」；`pre` 档 buff 在 `nowActive` 快照后落地，不标就只从下一击生效）⇒ z31 本击 24,304.6 → **26,244.3**；**(c) 莫宁** 不恢复 `zeroCases:["z21"]`（拆 block 后 z21 已有真伤害，恢复会让闸1 判红）⇒ **显式登记卡面迁移**（5 张轴 z11→z21）＋把 **+1,787.674 拆成「解挡 z21 +4,007.305 − 换行 z11 2,219.631」**，并写进 C469 恒等式断言。③ **Lane A 两个发现处置**：**C730** 的「第二条共形清零路径」= **不存在**（同序列复跑 `if=false ⇒ 共形 100`；全库只有 r02 gain / r31 clear(带 if) / r31 manual **set 100**（不是清零）三条）⇒ `if=false` 臂正式装回判据，且「共形满」改用轴行前置 100 顶满（夹具把默认满值 init 归零，否则会退化成恒等假绿）；**C736** 的「燃焰 20 点/% 不生效」根因 = 两条 `fixAtk` 都 `dur:999`+`skill:"任意"` 被 `TL.preloadBuffs` 无条件预加载（不查 resGate），B0-b 改 `dur:0` 后**账本互斥成立**（燃焰外只有 `blt_xzrs_atk`、燃焰内只有 `blt_wdrs_atk`）⇒ 升级成真成对（互斥 + 线性比值 + 摘门槛反向）。④ **断言**：新增 **C737~C742**（陆·赫斯 C3 136% 唯一 / 爱弥斯两臂模态互斥 / 于万籁 200% 四重击 ×3 / 椿蕾→酣梦 ×1.1 / 奥古斯塔起手 1-2-2-4 / 珂莱塔灵萃「充满」门）；改口 C469④（裁量臂重写）、C469②（拆账）、C730、C732（触发拍）、C733（C6 两分句：a31 `2.0`、a32 恰好 `"2.5"`）、C736；`test-engine` **724 → 739**。⑤ **归因 4 处更正**：爱弥斯 `@c3/@c6` **回到旧值**（+21,983/+30,775 全额是 C3 25% 双算，已撤销）；陆·赫斯 `cut` 是 golden 回归（已改正）；莫宁是「解挡 +4,007 − 换行 2,220」；椿的差额全额来自「C3 从常驻变窗内 + C6 从常驻 +150% 变两分句窗内」（酣梦在该轴一次未生效）。⑥ **数字面**：**35 张 rotation** 变化 / 10 角色（奥古斯塔 +103,287~+146,199、布兰特 +68,009~+146,507、景燃 +39,663~+44,046（队友布兰特）、忌炎 +2,262~+2,884、椿 −73,702/−152,054、珂莱塔 −72,067/−78,398、莫宁 +1,787/+1,711、菲比 +1,552、陆·赫斯 +22,833~+22,834、安可 +4,506）；`plan_zanfei` 2,483,901 → **2,496,994**（+13,093 全额来自菲比 W-12）、`plan_jin`/两条 ref 一位未动；**J-71 四卡 `verifyNote` 与数字 `git diff` 空**。⑦ **指纹**：漂移 **13 段**全部在 `rebaselined` 里**替换**（条数仍 84）；`--vs-archive` 对 pre-B0 档（`_backup/resource-anomaly/post/…`）= **289 行差异/313 硬失败/10 角色**（逐条可归因），对 post-B0 新档（`.jxai/tmp/b0int/fp-archive-b0.json`）= **差 0**。⑧ **验收**：九闸 `verify-all --tag b0-integ-final` **9/0/0 · 73.3s**（指纹 4233/0、`baseline-run` **1245/1245**·权威 0·未核 0·exempt 1·闸0 ✓·闸2 19/19、`test-engine` **739**（`EPERM` **0**）、schema **H=0 W72（S3 71/S4 1）**、⑥⑦ 0、真分支 0、踩点 0、domtest 9/9）；**受限档**子会话 **`ccd5519483b1789096`** 四闸全 exit 0（**739 / 1245-1245·0·0·exempt 1 / H=0 / 4233·差 0**，6 个受测件 sha256 跑前=跑后；**3 条 EPERM 子判据跳过 ≠ 通过**：C454 CLI／C672④／C678④）；`ui-v2` **423/423**；build **223 modules**、`dist/index.html` **3,116,622 B**／`43299A16…8C82B12`，8787 两地址（127.0.0.1 与 10.114.48.130）逐字节等于 dist（`/sw.js`、`/manifest` 返回 index.html 是 `serve.mjs` 的**单文件设计**，非回归）。⑨ **反向自证 1 轮 4 发**（陆·赫斯 enter／秧秧 thisHit／爱弥斯 mode 门／布兰特 dur:0→999）⇒ **失败 7 项**（C469/C732/C736/C738 四目标全中 + C737 连带 + C672/C678 指纹），两文件按 pre 副本二进制还原（`5308A424…`/`704F6B8B…`，CRLF 11,479/0）后复绿 739。⑩ **事故如实记（D191 同型）**：第一版改坏脚本用 Python `read_text/write_text` 把 `机制-状态.js` 的 CRLF 变 LF（1,051,615 → 1,040,113 B），**当场按 pre 副本二进制还原**，之后一律 `read_bytes→decode→encode→write_bytes`。⑪ **UI 测试改口 5 个**（判据未放宽）：`rowOverrides`（莫宁 z21 `dmg===0` → `>0` 且与原版逐位一致 + 前置列已不是门）、`blaze`（第 39 步焰光 opening 80→105 = W-12 下游）、`bridge`/`followUps`/`planStore`（赞菲光 KPI → 2,496,994）。⑫ 报告 `_work/b0-final-integration.md`。**提交 `e8cfaf47`**（116 文件 +6,406 −7,013，显式路径；交付 HEAD 复跑 `b0-integ-head` **9/0/0·72.5s**，跑后 `git status` 只剩 4 个既有未跟踪项）。**未推送、未提交 `dist/`／`_export/`／`ui-v2.zip`、未做桌面/浏览器自动化。**

- 2026-12-11：**协作规范 v2.1 落地**（数字助理 04:38 派发）。入口 `机制交流\118-协作与交付规则-v2.1.md`（已生效）；案例库 `_memory\CASES.md`（9 条）；决策记录 `_memory\ADR.md`（7 条已确认）；资源统一模型 `机制交流\119-资源机制统一模型（草案）.md`（**草案，待 Wu 审批 50 条待裁项后生效**）。AGENTS.md 顶部新增「协作规范入口」指针。文档优先级：用户已拍口径 > AGENTS 硬约束 > 118 方法 > 专项规范 > 报告/记忆。

- 2026-12-10：**threshold-resource-buffs 完成 —— 资源阈值触发 Buff 批（丽贝卡／珂莱塔／卡提希娅／嘉贝莉娜／相里要）**（数字助理 23:51 派发；起点 `b95d6ecd`）。① **丽贝卡**：【手感火热 120】→【小孩子才做选择！】12 秒 = **真资源阈值**（规则 `if: res.rq >= 120 && !res.xhzx`，四条 `lbk_xhzx_*` 从 `needFlag + cond`（条件列手填 = 手动 flag）改 **`resGate:{res:"xhzx",min:1}`**）；手感火热/狂热两条真资源（`rq`/`kr`，init=max 120 + 轴行显式 0）；已知生成/消耗全接（每秒 +10 事件驱动按整秒补齐、z31/z41 +40（C6 再 +20）、C2 变奏 +120、窗口内每秒 −10 且不回复、z31/z41 清空狂热）；补「获得小孩子 ⇒ 固有【该你了！】+1 层」。② **珂莱塔**：【灵萃 120】/【可塑晶质 6】两条真资源 + 全文生成链（变1 +30、e11 消耗全部 ×10、a11~a13 每段 1 颗 ×10、s1 1 颗、六处 +3、e22 清空灵萃）；【揭幕者】+80% 从「dur:999 常驻近似」改 **`resGate:{res:"灵萃",min:120}`**。③ **卡提希娅**：【决意】补生成（轴级输入 `ktyJdGain` 默认 0）＋ r1 清空；阈值 = C1「每 30 点折 1 层爆伤」读真资源（阶梯/显式 0/链 0 双门已断言）；【显化】12 秒**不建模**（听骑士无伤害条目 ⇒ 无事件源，数值读者只在未建模的【剑之影】体系）。④ **嘉贝莉娜**：【净炼火 100】从「展示字段」升级成**真池**（init=100 + 轴行 `jlh` 显式 0 + 恶魔位格内按轴级输入 `gblEmberHit` 扣 + **耗尽即退出并清空余火**）。⑤ **相里要**：三资源（演算 100/超算 5/幻方 3）阈值与消耗链核对＋补「万方法则只在洞见期间」来源门。⑥ **★ 引擎陷阱（本批踩到并修）**：`TL.preloadBuffs` 只预加载 `dur>=999 && !b.skills`、且**不查 `resGate`**、命中遍也不复查 ⇒ 给这类条目挂 `resGate` 会在 t=0 无条件生效（首版实测单技能卡 +8.31%／68 卡漂）⇒ 相关条目一律补 `skills`（触发名单）+ 短 `dur`。⑦ **测试**：新增 **C723~C727**（五发内嵌反向 + 阶梯/显式0/链门/窗口消耗），`test-engine` **719 → 724**；改口 C416（`_axis` +3 键与默认 0）、C515（`resGate` 精确清单 2 → 7 条）、C711（死术语 +小孩子才做选择）、C477（why 去掉 C1 自称）、C672/C678（rebaselined 57 → 64）。⑧ **数字面**：只有 **4 张丽贝卡输出轴卡重锁**（c0/c1 +5,783.000、c3 +6,156.000、c6 +43,361.000，Σ逐行 = Δ累计逐位吻合；e11 该你了攻击、z31 `lbk_xhzx_def`、z41 `lbk_xhzx_cdm`）；珂莱塔/心 7 段指纹是**纯账本**（cum/rows 逐位同）、嘉贝莉娜/相里要/卡提希娅 0 漂移。⑨ **验收**：`verify-all --tag threshold-resource-buffs --vs-archive _backup\threshold-resource-buffs\post\fp-archive-threshold.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.6s**（指纹 4233/差 0、`baseline-run` 1245/1245、`test-engine` 724、schema H=0 W73、⑥⑦ 0、真分支 0、踩点 0、domtest 9/9）；`ui-v2` **397/397**；build **216 modules**、`dist/index.html` **3,063,368 B**／`F2A830708A2CE3004E47D635E33230BBC3E42EB05C9E2CC62FF57D1DCC94240B`，8787 两地址逐字节一致。⑩ **事故如实记**：中途用 Python 整文件重写 `机制-状态.js` 把 CRLF 变 LF（D191），当场按字节还原（CRLF 10,911 / bare LF 0，`git diff --numstat` 回到 +320/−21），之后一律用 `edit`。⑪ **两档**：完全访问档 `EPERM` 0；**受限令牌档**子会话 **`1d252c7842501956f3`**（`workspace-write`）四闸串行全 exit 0 —— **724**（FAIL 0）／**1245-1245·权威 0·未核 0·exempt 1**（`结论：✓ 全绿（退出码 0）`）／**H=0（S3 W72·S4 W1）**／指纹 **60 角色·236 段轴·4233 行·事件 27·差异 0·硬失败 0**（`逐位等价`）；**3 条 `EPERM` 子判据跳过**（`C454` CLI 层／`C672` ④ 旧轴／`C678` ④ 指纹；函数级判据仍硬判，**跳过 ≠ 通过**，完全访问档已真跑）；★ **如实记**：回执窗口内 HEAD 被我自己的提交 `f85c2bd0`（00:29:16）推进（回执跑前 `b95d6ecd`），但该提交只是把跑前那 12 项 `M` 原样收库（内容未变），判据输入 mtime 全在起跑前、跑后 tracked 全干净 ⇒ 读数对应内容 = 提交内容；窗口内被外部改动的只有 MEMORY/WORKLOG/112/checklist 四份文档，不进任何闸口径。⑫ **交付 HEAD 复跑**：`verify-all --tag threshold-resource-buffs-head` ⇒ **9/0/0 · 71.7s**（读数与 final 逐字相同）。报告 `_work/threshold-resource-buffs-2026-12-10.md`。**未推送、未提交 dist/`_export/`/`ui-v2.zip`、未做桌面/浏览器自动化。**

- 2026-12-10：**wanderer-resources 完成 —— 漂泊者四属性资源机制批（电涌／霆怒／弦风息／尘微之声／暗流）**（数字助理 23:19 派发；起点 `c1bd8b73`）。① **五条真资源**（审计 §4.5/§7.1 的 P0 族）：漂泊者-导电【电涌 `dy` **120**】+【霆怒 `tn` **100**】、气动【弦风息 `xf` **120**】、衍射【尘微之声 `cw` **100**】、湮灭【暗流 `al` **100**】—— 上限一律取**原文**；★ **纠正审计两处**：§7.1/§4.5 写的「电涌 60」「尘微之声 50」其实是**消耗量**（「消耗 60 点协奏能量」/「若超过 50 点则消耗 50 点」），原文是「上限120点」「上限100点」。② 默认满值（`init = max`）+ 显式 0（轴行字段 `dy/tn/xf/cw/al`，走 `default-full-resources` 的集中表 `T` + `initFromAxis`）+ 零链门（四条都是 0 链基础资源）。③ **接原文已给的生成/消耗/清空**：电涌「不处于临界共鸣时才回」+ 超负荷 e11 清空；霆怒「进入临界共鸣补满至上限」+ **每秒 −10% 上限**（事件驱动按整秒补齐 `floor(t−tnLast)`）+ 延奏 延1 清除全部；弦风息 抃风儛润每段 +25（空11/空12）、变奏 +20、普攻 3/4 段与闪避反击 +10、**卡提希娅在队时万象归墟 r1 额外 +25**（`1409.json` 固有·以心织就颂愿，写在漂泊者自己的块里，卡提希娅表 0 行），缥缈无相每段 −60（`min(res.xf,60)` 夹 0）；尘微之声 旋音 e11「超过 50 则 −50」（`if: res.cw > 50`）；暗流四条来源（a1~a5/z01/空1/s1、e1、z23/z210、变1）。④ **原文没给的单次量 → 四个轴级输入默认 0**：`wdDyHit` / `wdTnHit` / `wdCwHit` / `wdAlHit`（气动原文全给了数 ⇒ 无输入）。⑤ **引擎 0 行**（全部走既有原语 `gain/take/set/clear/if/gate`）⇒ **数字面 0 漂移**：`baseline-run` **1245/1245·权威 0·未核 0·exempt 1**、指纹 **4233/差 0**，**不重锁任何卡、不另拍指纹档**（四条资源都不驱动任何乘区，420 卡也不设这些字段）。⑥ **不双算 + ui-v2 统一到真资源**：`ui-v2/build/resourceLedgerSource.js` 的「排轴资源试算」从**独立账本**（从 0 起、旋音自动补到 51）改成**读引擎真值**（`opening` = `_rsOpen.before` 行首快照、`after/spent/gained` = `_mech` 真值）；`input.resourceRules`（生成规则）**写进引擎真资源**（`Mech.stateSet`，受 max 夹取，与 `wdCwHit` 二选一、本表优先）；新增 1 条对拍断言「试算账本与引擎资源台账逐行同一份真值（默认满值 / 轴行 `cw=0`）」。⑦ **测试**：新增 **C722**（七组判据 + 五发反向）；C416 改口（`_axis` 键表 +4、四个默认 0）；`test-engine` **719**；`ui-v2` **397/397**（`resourceLedger`/`resourceRules`/`resourceAutoReadout` 三处期望改成引擎读数，判据未放宽）。⑧ **验收**：`verify-all --tag wanderer-resources --vs-archive _backup\multiplier-pool-resources\post\fp-archive-multiplier-pool.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 71.2s**；**交付 HEAD 复跑** `wanderer-resources-head` ⇒ **9/0/0 · 70.5s**；build **216 modules**、`dist/index.html` **3,048,581 B**／SHA-256 `5F9277D5…40EB5`，8787 两地址逐字节一致；**受限档**子会话 `1f698b68a16683c027` 四闸全 exit 0（**719**／**1245-1245·0·0·exempt 1**／**H=0（S3 W72·S4 W1·S5 W0）**／**4233·差 0**），`EPERM` 3 条子判据（C454 CLI／C672④／C678④）跳过＝跳过≠通过（完全访问档已真跑）；子会话跑中 HEAD 由父会话 `23:44:45` 提交推进（只移指针、源文件 mtime 全早于其开工）。**提交 `f1b5499b`**（11 文件 +649 −54，显式路径）。⑨ 边界（报告 §8）：两条「造伤回复」单次量原文未给（走轴级输入）；超负荷短按/长按同 code（按长按建，登记近似）；「电涌满→换超负荷」「霆怒耗尽→退临界共鸣」是技能替换/形态门 ⇒ 不挡施放（Wu 口径）；暗流原文没给消耗 ⇒ 不建清空；【微光】没有自身层数 ⇒ 不另建资源。报告 `_work/wanderer-resources-2026-12-10.md`。**未推送、未提交 dist/`_export/`/`ui-v2.zip`、未做桌面/浏览器自动化。**

- 2026-12-10：**multiplier-pool-resources 完成 —— 倍率池资源化批（今汐韶光／千咲锯环残响／赞妮焰光／秧秧·玄翎流响）**（数字助理 22:30 派发；起点 `d420830c`）。① **四条倍率池建真 res 对象**（审计 §4.2/§4.5）：韶光 50／锯环残响 100／焰光 100（保留 `max` 表达式 100-150）／流响 100，**默认满值** + 轴行字段**显式 0**（`sg/jh/yg/lx`，中央表 + `DATA_AXIS_FIELDS`）；四条都是 0 链基础资源 ⇒ 无 `chainMin`/`onlyMode`。② **生成侧按原文**：今汐沿用 `DATA_RES_GAIN` 两桶（1/3s 属性、2/3s 协同）+ 驭时窗（1/20s），但**池子绑真资源**（`resKey`；`RES_AUTO` 读写经 `Mech.stateSet`，`st.pool` 只是镜像）；千咲 `r31 +40`／`变1 +20`／常态攻击·解弦之眼 `+qxSawHit`／疾攻·电锯闪反 `−qxSawUse`／`r21 清空`；赞妮**既有规则一字未动**（转化 5/层、e11/e12 +10、r01 +50）；秧秧 `e01/e11 +100`／`z51 清空`／常态攻击 `−yyLxUse`。**原文没给的单次量 = 轴级输入默认 0**（`qxSawHit`/`qxSawUse`/`yyLxUse`，不编造）。③ **消费读同一真资源**：韶光/锯环残响 `skillPool:true`（`Engine.Damage.hit` 直接读；轴行「资源」列 > 0 仍手填优先）；赞妮两入口互斥（`resCol <= 0 || spend != null`，**未加第三条**）；秧秧 ER 门改 `res.流响 > 0 || resCol > 0`（旧列兼容）。④ **数字差只两族**：`plan_jin 1,091,341 → 1,134,033`（+42,692.159794，**恰好 1 行** e42@13.8s：韶光 41→50）、`plan_jin_60s_ref 3,761,131 → 3,928,797`（+167,665.209，e42@8s：4→50）；**赞菲光两条一位未动**（无今汐）。⑤ **卡网/指纹**：全量重生成后 **16 张卡**数值重锁（`manifest.relock.oldValues` 两批 14+2 条，`history` 两条 reason 都在），**指纹 15 段同键重录**（千咲 3／赞妮 4／达妮娅 8，`rebaselined` 仍 57）；`migrate-fingerprint` 4233 行差 0。⑥ **测试**：新增 **C721**（七组判据 + 四向反向：摘 `skillPool`／摘 `resKey`／`init` 改 0）；`FULL_KEYS` +4；改口 C5／C290／C294（局部 `JIN0`）／C384（无声明角色换丹瑾）／C396·C399（**修既有详情串缺陷** `o.plans`）／C416（+3 输入）／C442（结构锚重录 + 归因断言）／C467（改 `RJFull`）／C641·C661（参考轴 3,928,797；泄漏臂 1,499,609）／C649（res 键 +1）／C672·C678（15 段），判据一律未放宽；`ui-v2` **396/396**（blaze/spectroApplications 把焰光、followUpView 把韶光起始值钉 0 保鉴别力；bridge/followUps/importAxisCard/planStore 的 KPI 改口）。⑦ **验收**：`verify-all --tag multiplier-pool-final --vs-archive _backup\multiplier-pool-resources\post\fp-archive-multiplier-pool.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 70.2s**（`test-engine` **718**、`baseline-run` **1245/1245**·闸0 ✓·闸2 19/19、schema **H=0 W73**、⑥⑦ 0、真分支 0、`phase-fields` 踩点 0、domtest 9/9、指纹 4233/差 0）；**交付 HEAD 复跑** `multiplier-pool-head` **9/0/0 · 71.4s**；build **216 modules**、`dist/index.html` **3,036,432 B**／`E81FE476…F88E`，8787 两地址逐字节一致。⑧ **两档**：完全访问档 `EPERM` 0；受限档**第一份回执被本会话反向自证窗口污染（D203）作废**（子会话 `509f0f5cb6cea926e0`），重派干净回执子会话 **`be20e5a831360afa49`**（起跑前自证 HEAD `a7d0a9b8`、受测件 status 空、`韶光 init=50`、`resKey` 在位）：四闸串行全 exit 0 —— **718**（FAIL 0）／**1245-1245·权威 0·未核 0·exempt 1**（`结论：✓ 全绿`）／**H=0（S3 W72·S4 W1·S5 W0）**（`结构契约通过`）／指纹 **4233 行·差 0**（`逐位等价`）；`EPERM` 3 条子判据跳过（C454 CLI 层／C672 ④／C678 ④，牙齿探针 true，**跳过 ≠ 通过**，完全访问档已真跑）；两档末行 **718 = 718**。⑨ **提交 `a7d0a9b8`**（79 文件 +2417 −721，显式路径）。报告 `_work/multiplier-pool-resources-2026-12-10.md`。**未推送、未提交 dist/`_export/`/`ui-v2.zip`、未做桌面/浏览器自动化。**

- 2026-12-10：**multiplier-pool-resources 开工（倍率池资源化：今汐韶光／千咲锯环残响／赞妮焰光／秧秧·玄翎流响）**（数字助理 22:30 派发；起点 `d420830c`）。审计 §4.2/§4.5 的 5 条倍率池里本批做 4 条（绯雪锻雪·归刃已在 critical-resource-fix 资源化，不动）：**建真 res 对象**（上限取原文 50/100/100-150/100；默认满值 + 显式 0 轴行字段 + 未解锁 0）、**接原文已给的生成规则**、`skillPool` 让倍率池读同一份真资源（不双算）、原文没给的单次量走轴级输入默认 0。会动 420 卡里的相关读数 ⇒ baseline 逐行归因 + 只重锁受影响卡 + 指纹重录。**不改其他角色；不推送、不提交 dist/`_export/`/`ui-v2.zip`、不做桌面/浏览器自动化。**

- 2026-12-10：**default-full-resources 完成 —— 玩家资源默认满值批（审计 §4.1 的 44 条）**（数字助理 20:55 派发；起点 `a48ad017`）。① **范围 = §4.1 里「已有 res 对象、有明确上限、玩家资源」44 条**：`res.<key>.init = max`（max 是表达式的，init 写同一目标的表达式）；带链/模态解锁的 8 条补 `chainMin`（清宵.wanwu 3｜琳奈.yudiao 3／xzcai 6｜达妮娅.jian 2｜秧秧·玄翎.zgLeft 6｜吟霖.c6n 6）／`onlyMode`（心.txy 电磁）⇒ **未解锁一律 0**；门仍在声明层（`_resLocked`，`_set`/`initTeam`/`seedAxis` 三处同一判据）。② **显式 0 通道**：数据文件末尾加一张集中表，把 44 条接到**轴行字段**（`DATA_AXIS_FIELDS` + `DATA_STATES[x].initFromAxis`，44 字段／24 角色），填 0 = 从 0 起、不填 = 满值；ui-v2 的「行资源覆盖」是第二入口。③ **引擎只加一格通用簿记**：`_stkSeed`（`_stkInit` 与 `seedAxis` 共用）——初值 > 0 的**层数**按声明侧 `dur` 起算窗口（赞妮余烬 6s tick、洛瑟菈胶卷/变焦 30s refresh），不再一律 `until:999`（永不衰减）。④ **不改**（报告 §8 逐条）：§4.4 的 27 条（`净炼火`／`念相` 同时在两表 ⇒ 按 §4.4 排除，登记待裁）；菲比祈愿/福音（120/60 vs 100/100 待 Wu 裁定）；景燃【万鬼同行已召唤次数】（已消耗计数器，满值 = 少 8 次召唤）；赞妮【本次重斩消耗焰光】（展示字段）；清宵【凝识】（原文进战 1 层）。⑤ **数字差只有一族可归因**：赞菲光 2,319,469 → **2,483,901**（+164,432，逐项隔离证明 100% 来自赞妮【烈阳余烬】60 层），`plan_zanfei_50s_ref` 5,495,161 → **5,627,049**；今折守 1,091,341 **一位未动**。⑥ **卡网/指纹**：全量重生成后 **87 张输出轴卡 × 23 单技能卡 × 30 对比卡**重锁（`manifest.relock.reason`+`oldValues`；`cases 296 → 295` —— 莫宁 `z01` 是「z11 算不出正伤害时顺延」的 fallback，满值后 z11 自己能算 ⇒ 不再生成，如实记）；**12 张对比卡「背景资源钉 0」**（仇远 td／尤诺 gbs／弗洛洛 ys:10／景燃 gh+ghx／赞妮 ember）；指纹 **47 段重锁**（`evcov-pre.json` rebaselined 16 → **57**，同键替换），`migrate-fingerprint` 的 `LEGACY_GONE` **+琳奈**（她的旧内联早已物理删除，旧口径两侧都是 0 层所以看不出，本批满值后暴露 22 行差异）。⑦ **测试**：夹具口径改成「页面里把这 44 条 init 归零 + `runFull()` 看产品默认 + `openEngine0()` 第二引擎」（否则 ~90 条从 0 攒起的机制断言全改口、`res.X>0` 恒真会退化成恒等）；**新增 C720**（44 条自动枚举 × 开态=init 且 init=max／锁态=0／轴行字段填 0 生效＋三发反向：摘 wanwu.chainMin、摘 txy.onlyMode、摘 initFromAxis.gh）；改口 20 余条（C5/C442/C447/C450/C460/C461/C641/C661 看成产品默认、C234/C242/C486/C664/C685 余响显式 12/13/10 层、C397 ICD 臂 1,22、C672/C678 rebaselined 16→57 等），判据一律未放宽。⑧ **验收**：`verify-all --tag default-full-final --vs-archive _backup\default-full-resources\post\fp-archive-default-full.json` **9/0/0 · 71.2s**（指纹 4233/差 0、vs-archive 差 0、`baseline-run` **1245/1245**、`test-engine` **717**、schema H=0 W73、⑥⑦ 0、真分支 0、`phase-fields` 493 rules 踩点 0、`domtest` 9/9）；`ui-v2` **396/396**；build **216 modules**、`dist/index.html` **3,029,645 B**／`fb5237c9…`，8787 两地址逐字节一致；受限档子会话四闸复跑见回执。⑨ `schema-check` S5·I11 的「`initFromAxis` 只许数值 init」判据**前提被引擎改掉**（keep-init 分支）⇒ 换成**源码锚**（分支必须在）。报告 `_work\default-full-resources-2026-12-10.md`。⑩ **提交 `1263473b`**（186 文件 +7995 −4862，显式路径）｜**受限令牌档**子会话 `1ec44c0a9121494c6e` 四闸串行全 exit 0：**717 / 1245-1245·0-0·exempt 1 / S3 H0 W72·S4 H0 W1·S5 H0 W0 / 4233 行·差 0**，HEAD `1263473b` 跑前=跑后、618 件受测件 sha256 617 件不变（唯一变化是 `.gitignore` 内的 `report/latest.json`）；3 条 `EPERM` 子判据跳过（C454 CLI 层／C672 ④／C678 ④，**跳过 ≠ 通过**，完全访问档已真跑）｜**交付 HEAD 复跑** `verify-all --tag default-full-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 70.5s**（读数与 final 逐字相同）。**未推送、未提交 dist/`_export/`/`ui-v2.zip`、未做桌面/浏览器自动化。**

- 2026-12-10：**critical-resource-fix 完成 —— 资源机制急救批（0 链门 ＋ 穗穗 ＋ 绯雪）**（数字助理 19:59 派发；起点 `df7d9c50`）。① **引擎（+70 行，全是通用原语）**：新增**资源声明层的链/模态门** `res.<key>.chainMin` / `res.<key>.onlyMode`，唯一判据 `_resLocked(r,st)` 卡在 `_set`／`initTeam`／`seedAxis` 三处 ⇒ 规则写入、轴行手填、`Mech.stateSet` 全走同一道门（未解锁 = 0 且不生成不消耗；没有这两个字段的资源一位不变）；`autoSeq.countFrom.res` 让【翾舞】档位读**真消耗量**（`ffxSpent`）；技能倍率池支持**读声明侧真资源**（`res.<key>.skillPool:true` 且 `label === sd.resName`，轴行「资源」列 >0 仍手填优先），段模式用动作起点行快照 `_poolUse`（`_segRoot` 回指 `_segActionRow`，否则 actionStart 扣完后面的段读 0 ⇒ Σ段dmg ≠ 聚合）。② **审计归属两处改正**：景燃【命火】是 `1212.json skill[2] 逆渡三途` 的 **0 链基础**（r1 给 100 / 荧惑结束清 / z01/z11 各 −25），C2 只加「平 +46%」与「命火增量 ×1.46」；达妮娅【黯核】手填本来就被 `_set` 按 `max` 夹（0 链填 5 与填 3 逐位相同）⇒ 只把判据显式化并补断言。露帕 C3 荣光是**已实现**的静态条目 `lupa_c3_res`（chain:3 / skill:r01 / dur:35 / −15% 热熔抗）⇒ 只修注释 + 补断言。③ **穗穗**：`syx`(水云息 120)/`ffx`(芳菲信 600) 真资源（`init = max`，轴行字段 `syx`/`ffx` 填 0 = 显式 0）；醒春潮 e11 / 变奏 变1 消耗全部水云息 + 进濯雨时（清空芳菲信）、15 秒/延奏退出再清空、延奏写 `ffxSpent` 并清空、C3 点翠（e21 获得 → a14 消耗 +350 芳菲信 +20 协奏，25 秒 ICD）；`ssXwFfx` 默认 **-1 = 读真实芳菲信**（0 = 显式不消耗、>0 = 覆盖），C717 守 0/200/400/600 四档。④ **绯雪**：`xn/hy/ws/ch/dg`（心念 300 / 寒意 300 / 武霜 3 / 淬寒 3 / 锻雪 3）全部默认满值 + 显式 0 通道；接 a03/e01/r21 心念、z01 消耗 300、r01 见心（+3 武霜 / 清 300 / 回 50 / 进预求身）、r11 归刃（3 点则清空 / 清心念寒意 / 退预求身）、a21（−100 寒意；有武霜 −1 +1 淬寒 +3 层霜渐）、z21（−3 淬寒 +1 锻雪）、无常世基础 vs C2（`chainMin:2`）；`dg` 标 `skillPool:true` ⇒ r11 倍率池 994.05 → 3379.77。⑤ **数字变化只有两族、逐行归因**：景燃 z01/z11 ×1.46（@3 ΣΔ 39,725.337816 = Δcum 逐位；@6 58,380.030837）、绯雪 r11 52290.662809×3 / 138176.972492（@6）；基准 **7 张卡重锁**（景燃@c3/@c6、绯雪@c0/@c1/@c3/@c6、cards/绯雪.json 22 条）带 `manifest.relock.reason` + `oldValues`；指纹 6 段重录进 `_scripts/fingerprint/evcov-pre.json`（rebaselined 10 → 16）。⑥ **测试**：新增 C715（自动枚举带门资源 + 锁态/开态 + 反向 + 源码锚）／C716（命火真资源、4 次见底、2 链 5 连打第 4 发仍 ×1.46）／C717（穗穗四档 + 显式 0 + 点翠 + 反向删 `countFrom.res`）／C718（绯雪五资源门槛 + C2 无常世门 + 反向）／C719（露帕 C3 替换门 + 达妮娅夹取）；`test-engine` **716 项全绿**。⑦ **验收**：`verify-all --tag crit-resource-final3 --vs-archive _backup\crit-resource\post\fp-archive-crit-resource.json` **9/0/0·70.8s**（指纹 4233/差 0、vs-archive 差 0、baseline **1246/1246**、schema H=0 W73、⑥⑦ 0、真分支 0、phase-fields 492 rules 踩点 0、domtest 9/9）；`ui-v2` **396/396**；build 216 modules、`dist/index.html` **3,025,997 B**／`0b38261b…`，`127.0.0.1:8787` 与 `10.114.48.130:8787` 逐字节一致。⑧ **两档 + 反向**：受限 `workspace-write` 子会话 `d2f241407121321b1a` 哈希钉住窗口复跑 **716 / 1246-1246 / H=0 / 4233-0**，四件受测件跑前=跑后（3 条 EPERM 子判据跳过 ≠ 通过；中途哈希变化是本会话自己改文件所致，已在报告里更正）；文件级反向 2 发：摘 `onlyMode`、摘 `_lk` 各 ⇒ **唯一 C715 红**（`baseline-run` 都看不见 ⇒ 牙齿在断言），逐字节还原（`f2c75c90…` / `e5d6c566…`）。⑨ **边界（报告 §7）**：闪避成功 +35/+102 未接（引擎无 `dodge` 事件档）；三条「单次回复量原文未给」走轴级输入默认 0（`ssSyxHit`/`ssFfxHit`/`fxHyHit`）；心念「切人失去强化」、C2「重置霜罚冷却」、沉息/居合架势形态、穗穗「水云息满→醒春茶替换」不建模；命火没有独立荧惑状态位。报告 `_work\critical-resource-fix-2026-12-10.md`。**只改这三人机制；未推送、未提交 dist/`_export/`/`ui-v2.zip`、未做桌面/浏览器自动化。** 提交 `e774c42e`（21 文件 +1639 −151）；交付 HEAD 复跑 `crit-resource-head` **9/0/0·70.4s**。

- 2026-12-10：**缺陷修复批 4（D3 + D4 + N4/N5）开工**（数字助理 18:56 派发；起点 `637c9fb1`，批 3 已完成）。先修导入/引擎旁路负数校验，再清换角色残留，最后补未声明覆盖的可见→清除→保存出路；`parseRowOverrides` 保持 fail-closed。验收按派单跑 ui-v2 全量、九闸、baseline-run 1246/1246、dist/8787，反向删 `overrideOnly` 与清空逻辑必须红；不推送、不提交 dist/`_export/`/`ui-v2.zip`、不做桌面/浏览器自动化。

- 2026-12-10：**缺陷修复批 3（D2 + N2）完成**（数字助理 18:41 派发；起点 `92752b7a`；执行期间批 2 受限档回执把 HEAD 推进到 `4d2cc27e`，两提交间仅 MEMORY/WORKLOG 文档变化、生产件 0 变动）。① **D2**：`buffWindowTraceSource` 的 `_bwOff` 布尔改为 `_bwOffIds` 集合，off 规则一次标记全部展开目标 id；`_bwOnDelete` 先查窗口，落空不消费，真实闭合对应窗口才记 `off` 并消费该 id，非目标仍记 `delete`；每个事件/模拟复位集合。爱弥斯双延1两条旧窗均 `off@2`（`aim_mode_千咲`/`aim_mode_守岸人`），不再退化成 `delete`。② **N2**：`rowSettings` 在候选读取前执行 `modeTLInit(input.rows)` + `modeTLCursor(Number(row.t)||0)`，让 `onlyMode` 与引擎同读行时刻模态；洛瑟菈 0.5s 霜渐行候选 `ls_gy_res/ls_yy_gndeep`，1s 切声骸后 2s 行候选含 `ls_gy_skl`、不含 `ls_gy_res/ls_yy_gndeep`，实际生效 `ls_gy_skl`。③ **入口**：输出轴 → 行检查器 →「Buff 流转」（D2 关闭原因只读）／「逐条 Buff · N 项候选」（N2 候选与强制开关）；输入均为既有轴行/`modeSwitch` 事件，无新增输入。④ **测试**：新增 `rowBuffCandidateMode.test.js` 1 项、扩充 `resourceStateFlow.test.js` 1 项；旧实现定向 **7/9（2 红）**，修后 **9/9**；反向摘集合 ⇒ D2 1 红（回 `delete@2`），摘时间线/游标 ⇒ N2 1 红（缺 `ls_gy_skl`），均逐字节还原（`40E1BC4A…`／`3511ADD2…`）。⑤ **验收**：ui-v2 **391/391·fail 0·skip 0**（420 卡/3793 命中）；`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（闸0/1b/1c/2 全绿）；`verify-all --tag batch3-d2-n2-final --vs-archive _backup\datagen\post\fp-archive-datagen.json` **9/0/0·93.4s**（指纹 4233/差 0、test-engine 711、schema H=0 W73、⑥⑦ 0、真分支 0、phase-fields 0、domtest 9/9）。⑥ **两档**：完全访问档 EPERM 0；独立 `workspace-write` 子会话 `f292b83eb013681b6b` 复跑 **711/FAIL 0/exit 0**，四文件哈希跑前=跑后；`EPERM` 6 次＝C454/C672④/C678④ 三条 CLI 子判据，完全访问档已真跑，跳过≠通过。⑦ **build** 216 modules·exit 0；dist **3 文件/3,006,910 B**，index **3,004,225 B**／SHA-256 `8EC6A114E70429412183C9BB5421D6468483F17A534D30023500375FD7CBBC9D`，SW `8ec6a114e704`；`127.0.0.1:8787` 与 `10.114.48.130:8787` 均 200 且逐字节等于 dist。未重锁基线、未新建基准卡、未提交 dist/`_export/`/`ui-v2.zip`、未推送、未做桌面/浏览器自动化（8787 仅 HTTP 字节核验）。报告 `_work\defect-fix-batch3-d2-n2.md`。

- 2026-12-10：**缺陷修复批 2（H1 + T1）完成**（数字助理 18:15 派发；主库起点 `c5cb4d1f`）。**H1**（0545 §1.3）：`harmResponseDamage` 写死 `BASE=10027`（4C），处决已按档位、响应留在 4C ⇒ 打 1C 目标高估 ×14.004。修法：新增 `harmBaseOf()`（唯一表 `DATA_HARM_GAUGE.costBase`，默认 4 ⇒ 10027 逐位不变），`harmResponseDamage` 加第 6 参 `base`，逐段/单发两个调用点都传 `_hbBase`；抗性语义未动。**T1**（0701 §1.3）：`expandAuto` 段事件 `_segBase` 只认 `hitMults×_segScale`、从不读 `ev.coopMult` ⇒ 变11 段/聚合差 −37.0%。修法：新增 `_segBaseOf(_si)`，协同段优先 `Number(ev.coopMult)`（与聚合 `_splitSegs` 同判据、**不乘 `_segScale`**）。**读数**：响应 1C/3C/4C = **8,166.950171 / 24,512.256867 / 114,371.521456**（比值 716/2149/10027，默认 4C 与 C704 钉值逐位相同，effect 同步变）；变11 `coopMult=50` 段模式 == 聚合 **1,624.721318735758（逐位相等）**、协同段 `mult=50`，不填 `coopMult` 回 data 值（16.9，两模式比 268.3/169）。**测试**：`test-engine` **711 项全绿**（+C713/C714）。**反向**：A 改回常量 ⇒ C713 红（比值=1、effect 不变、表读无效、源码锚 false）；B 摘 `coopMult` 分支 ⇒ C714 红（1,023.399 vs 1,624.721，Δ −601.3 = −37.0%，段 mult 回 16.9）；两次均逐字节还原（`sha256 3E88E2EA…F1FEA` / 1,412,317 B）。**数据侧只改注释**（`harmCost.note`/`costBaseWhy`/`①` 注明响应同用档位表）。**九闸** `verify-all --tag batch2-h1-t1-final --vs-archive _backup\datagen\post\fp-archive-datagen.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 91.1s**（指纹 **4233/差 0**｜`vs-archive` 差 0｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（闸0 60/420（416＋4）/296/181/288/1、文件面 480、闸1b 三处逐字、闸1c 144、闸2 19/19）｜`test-engine` **711**｜schema **H=0 W73（S3 72/S4 1）**｜⑥⑦ 0｜真分支 0｜`phase-fields` 踩点 0｜`domtest` 9/9）；`test-engine@sandbox` **SKIP＝跳过≠通过**（另派 `workspace-write` 子会话 `1d5a3767400d81f9fa` 在已提交件上哈希夹紧复跑：**711 项 / FAIL 0 / exit 0**，跑前=跑后 `0a465135…`/`7dc214f5…`/`8ca1f745…`；`C454`/`C672` ④/`C678` ④ 三条 CLI 子判据 `EPERM` 跳过，完全访问档已真跑、EPERM 0）。**0 漂移归因**：420 卡 **0 张**设 `harmCost`（默认 4 ⇒ `harmBaseOf()===10027` 逐位不变）＋生产 4 条段表 `pending-video`/`segMode` 默认 0/无卡带 `coopMult` ⇒ 分支在卡面不可达，牙齿在 C713/C714。**build** 216 modules、`dist/index.html` **3,004,073 B**／`0588D05D…9BBEC`（内联引擎已含 `harmBaseOf` 与 6 参响应函数，无 `BASE=10027` 残留）；`127.0.0.1:8787` 与 `10.114.48.130:8787` 均 200 且逐字节相等。未提交 dist/`_export/`/`ui-v2.zip`、未推送、未重锁基线、未新建基准卡、未做桌面/浏览器自动化（8787 仅 HTTP 字节核验）。报告 `_work\defect-fix-batch2-h1-t1.md`。

- 2026-12-10：**缺陷修复批 1（D1 + N1）完成**（数字助理 18:05 派发；主库起点 `5d1e3047`）。① **D1**：`teamStore.applyCalculationSettings` 改为先继承当前 `input`、只覆盖明确提交的组；局部 `axisInputs` 写回逐位保留 `target/monsters/monMode/conditions/critMode`，`replaceTarget:true` 仍只恢复默认目标，显式 `monsters:null/[]` 才清队列；无参数不再吞组。② **N1**：`applyCalculationSettings/changeLoadout/applyEchoLoadout` 成功后 `record(before,label)` 进入既有 50 步撤回/重做；历史项新增 `reuseMembers` 标记，配装类 undo/redo 重建成员视图，避免输入恢复但面板留旧值。③ **入口**：顶部/手机「目标与计算口径」、行检查器「轴级输入 · 整条轴共用」、左栏/手机「队伍配置」与高级声骸配装；工具条或 Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z 撤回/重做。④ **验收**：新增 `calculationSettingsMerge.test.js` 3 项；旧测试中依赖隐式清组的调用改为显式提交；ui-v2 **389/389·fail 0·skip 0**｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·闸0/1b/1c/2 全绿**｜build **216 modules·3,003,688 B·SHA-256 `A63A6B9A70D3B1675FD1D2E0C3FA0E483EFF3E96775D158ABEE1CDF4F5376C70`**；`127.0.0.1:8787` 与 `10.114.48.130:8787` 均 200 且逐字节等于 dist。⑤ **反向自证**：合并改回解构 ⇒ `target 必须逐位保留` 红；摘三处 `record` ⇒ `'' !== '修改配装'` 红；还原后新测试 3/3、全量 389/389 复绿。报告 `_work/defect-fix-batch1-d1-n1.md`；未重锁基线，未碰引擎/data/_scripts/基准卡，未提交 dist/`_export/`/`ui-v2.zip`，未推送，未做桌面/浏览器自动化。

- 2026-12-10：**统一资源与 Buff 流转编辑/可追溯（resource-buff-editing）落地**（数字助理 03:28 派发；主库起点 `87d63479`；**原版 html 0 行改动**、**旧轴 0 漂移**）。① **资源台账（ui-v2 构建旁路）**：新增 `ui-v2/build/resourceStateSource.js` + `factorySource` 注入 4 点（`_mech` 后 reset / 事件循环最前 boundary / `TL.setOnfield(undefined)` 前 close / 返回值出口），逐轴行记 `DATA_STATES` 前后快照与差值（同 id 连续事件合并、按行号聚合）；结果新增 `resourceStateLedger`。② **显式覆盖**：`row.resourceStateOverrides = {before:{资源:值}, after:{…}}`，在**行边界**经 `Mech.stateSet`（同一 `_set`、按 `res.max` 夹取）写入，`parseRowOverrides` 校验（未知资源/负值判错、空串删键）⇒ 默认无键旧轴逐位不变；随方案/工作区/轴卡往返。③ **真手填入口**：`DATA_STATES.绯雪.initFromAxis={雪锈:"xl"}` + `DATA_AXIS_FIELDS.绯雪`（max3/def0）；`DATA_AXIS_FIELDS.漂泊者-湮灭`（anyong，修审计 I11）；新增 `DATA_AXIS_ROW_INPUTS`（穗穗 延1/r1/xw1 → `ssXwFfx`/`ssXwIv` 快捷框，**仍写轴级 axisInputs**）；`DATA_AXIS_HINTS` +3（r1/xw1 0 伤、芳菲信=0 不派生翾舞）。④ **假入口清理**：`rowSettings` 新增 `preUsable`/`spendUsable`（扫 `on:"manual"` 与 `if` 里的 `spend`），`RowOverrideForm` 前置/消耗按真读者渲染；条件改「术语+数值」结构化编辑（保留高级文本）＋固定提示「条件只决定 Buff 是否生效，不写资源层数」；资源列加 `kind`（`DATA_AXIS_RES_COL` 8 条）＝进倍率/规则读层数/门槛（只开门）/自动累积。⑤ **Buff 流转**：`buffWindowTraceSource` 新增 `off`（`if (bf.off) {` 处打标记，同栈 delete 取走）与 `end_of_axis`（轴末未闭合；声明 end 已过按 expire），`closedAt` 未知不再编造 0；行检查器新增「Buff 流转」区（本行来源窗口 + 本行续窗）。⑥ **闸**：`schema-check` 新增 ⑪ 段 I1（193 键，白名单 2 条带原因；`弗洛洛.cmdEff` 属 stack 容器**引擎写者**不算违反）/I4/I5（19 条 off；**修掉「off 条目自证存在」的假绿**，并把声明来源扩到 `stack.buff[]`+通用块）/I8（3 死术语 `_deprecated`+原因）/I11（6 组全对上）+ `initFromAxis` 的 `init` 必须数值 + `kind` 白名单；`test-engine` +**C709~C712**（709 项）；ui-v2 新增 `resourceStateFlow.test.js` 7 项 + `rowEditingGates.test.js` 7 项（386 项）。⑦ **读数**：`baseline-run` **1246/1246·漂移 0·exempt 1**｜指纹 **4233 行·差 0**｜schema **S3 H0 W72/S4 H0 W1/S5 H0 W0**｜`phase-fields` 465 rules 踩点 0｜`ui-v2` **386/386**｜`verify-all --tag resource-buff-editing` **9 通过/0 失败/0 跳过·116.7s**｜build 216 modules·`index.html` **3,003,414 B**／`300670D9…D5B6`，`127.0.0.1:8787` 与 `10.114.48.130:8787` 均逐字节等于新 dist。⑧ **反向 13 发**（schema 7 / test-engine 2 / ui-v2 4）全红且归属正确、逐字节还原。⑨ 边界：I3/I2/I6/I10 未落地（原因见报告）、`initFromAxis` 键的 `init` 表达式不再被求值（已钉硬错误，现库 6 组全数值 ⇒ 0 影响）、受限令牌档未跑（`test-engine@sandbox` SKIP）。报告 `_work/resource-buff-editing-integration.md`；未推送、未提交 dist/`_export/`/`ui-v2.zip`。

- 2026-12-10：**技能帧表编辑器 ＋ 技能分段六阶段合入主库 ＋ 伤害数字整数显示（C705~C708 顺延）**（数字助理 00:19 派发 / 00:20 追加「伤害数字只保留整数」；主库起点 `e169f33c6857791e8150f2a01aab984da43a020c`，来源 `C:\002START\ww-parallel\lane-skill-segments`／`parallel/skill-segments-frame-editor`／tip `7ef87545748a8f6f7729e327e485363a2a4f6120`，**merge-base `87abc85c`**，lane 48 笔 / 主库 10 笔）。① **合入方式**：fetch → `git merge --no-commit` **只用于定位冲突** → 语义解 → 重置索引 → 按语义分组 3 笔 + chore + docs：`7a6074da`（引擎/数据/schema/基准管线段 16 文件 +2,998 −30）→ `3f53e861`（ui-v2 段计划编辑器 + 帧表编辑器 + 行检查器段倍率/段伤害 39 文件 +2,787 −45）→ `5fdebdf6`（整数显示 22 文件 +228 −46）→ `176a8950`（`chore(_inline)` +334 −25）→ 末位 docs。② **冲突 5 个**（`test-engine.mjs` C 号撞车 / `data/角色-技能.js` 单行数据 / `ui-v2/build/factorySource.js` respOnly vs hits+segments / `MEMORY.md` / `WORKLOG.md`），**无整文件覆盖**；自动合并的 `schema-check.mjs` **行尾被转成 LF 已手工转回 CRLF**（diff 收敛为 +209 −0），`html`/`机制-状态.js`/`RowBreakdownDrawer.vue` 锚点逐项核过。③ **C 号顺延**：lane `C701~C704` → 主库 **`C705~C708`**（test-engine 4 处 `add` + 注释 + fixture 标记、schema-check 注释、114/115/116 全文＋集成注）；主库 `C701~C704` 一位未动（6 漂泊者 hits／景燃 s21 定值 55／露西 `respSkill:"c01"`／一致性闸全在）。④ **入口**：行检查器「编辑技能帧表」条件 = `skill.hits.length` 非空（不依赖 `segments`）⇒ 数据侧 1,353 条技能 hits 全部非空、入口全可用（4 条已带段表）；静态断言 + SSR 双守。⑤ **整数显示**：新增 `ui-v2/src/format/damage.js`（`maximumFractionDigits: 0`，四舍五入+千分位），18 个展示面接入（KPI/轴行总伤/行检查器逐击逐段/分析页/排行/养成对比/多轴对比/Buff 效应/怪物队列），分析页经 `axisAnalysis` re-export；引擎/缓存/排序/CSV/JSON **全精度**；倍率/时间/资源/装备不动；**旧版 html 本来就整数，未动**。⑥ **九闸** `seg-frame-main-integ-2` ⇒ **9 通过 / 0 失败 / 0 跳过 · 101.5s**（指纹 4233/差 0、vs-archive 差 0、baseline-run **1246/1246**、test-engine **705**、schema H=0 W73、⑥⑦ 0、真分支 0、phase-fields 0、domtest 9/9）；`test-engine@sandbox` 仍 SKIP（跳过≠通过）；两档串行由受限档子会话补（报告 §7.2）｜ui-v2 **372/372**｜build 209 modules、`index.html` **2,975,053 B**。⑦ **反向 5 发**全见红并逐字节还原：摘帧表入口 2 红／摘覆盖注入 1 红／摘段执行 **C706–C708 3 红**／摘 `c01` **4 红 + schema H=1**／压 `e02` 单段 **C701/C702 2 红**。⑧ **边界**：段表 4 条仍 `pending-video` 帧位全 0（不猜帧，schema C8 硬拦），段基准 17 例为注入 fixture，待按 114 §2 录 60fps；未推送、未提交 dist/_export/ui-v2.zip。报告 `_work\skill-segments-frame-editor-main-integration.md`。

- 2026-12-09：**skill-data-repair 集成完成 —— 技能段数／固定伤害数据修复 ＋ 露西骇破响应接 `c01` 真值 ＋ hits↔官方展开一致性闸（C701/C702/C703/C704）合入主库**（数字助理 23:40 派发；主库起点 `87abc85c2b13aa4d96bf8e4b32bda60fb068c457`，来源 `C:\002START\ww-parallel\lane-skill-data-repair`／`parallel/skill-data-repair`／tip `05e0babf`，**merge-base = 起点**）。① 提交链 `d0831cbc`（数据修复＋C701/C702/C703）→ `081b87fb`（C703 返工走轴路径＋对照组）→ `f44b3c66`（C704 引擎接线）→ `9c0e5d2e`（C704 断言＋三条钉值改真值）→ `40d821ea`（schema S5⑨⑩）→ `a19b7ce3`（ui-v2 `respOnly`）→ `d00ea72a`（98 §79＋记忆）→ `f71f2c14`（`_inline.js` 重生成）→ `17696179`（文档计数 700→701）→ 末位集成 docs；**9 笔 cherry-pick 0 冲突**，合并面 **13 文件 +13,860 −1,812**。② `git diff integ/skill-data-repair HEAD` **空输出 exit 0** ⇒ 合并树 = 来源 tip；**主库保护面 0 行**（`ui-v2/src/{plans,team,analysis,layout}`、`RotationView.vue`、`AxisToolbar.vue`；420 轴卡未增未减、`_scripts/baseline/**` 0 文件改动）⇒ plan-axis-ui 方案区／轴工具条分组、multi-axis-config 逐队配置、teamCompare/teamMatrix 全在。③ 独立探针 **25/25 PASS**：6 条漂泊者 `hits` 与双 code 逐段相同、`mult` 不动；景燃 `s21` `mult 0`/`hits [0]` ＋ `fixDmg 55` 唯一规则；露西 `harmResp` 只剩 `respSkill:"c01"`、`c01` 5 段 Σ**1367.75**、`castTypes` 留空；引擎 `_respSegsOf`/`_respDerivedOf`/fail-closed/`dmgVal` 归零/`segs` 账本；schema ⑨⑩。④ 九闸 `skill-data-repair-final --vs-archive _backup\datagen\post\fp-archive-datagen.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 100.1s**（指纹 **4233/差 0**｜vs-archive **差 0**｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（闸0 60／420（416＋4）／296／181／288／1、文件面 480、闸1b 三处逐字、闸1c 144＝4＋140、闸2 19/19）｜`test-engine` **701**｜schema **S3 H0 W72／S4 H0 W1／S5 H0 W0**｜⑥⑦ 0｜真分支 0｜`phase-fields` **465 rules·踩点 0**｜`domtest` 9/9）；跑后只剩两个既有未跟踪项 ⇒ 受测件 0 变动。⑤ 反向 **3 发**（`git checkout` 逐字节还原）：摘 `"respSkill":"c01",` ⇒ test **4 红**（C347/C547/C552/C704）＋ schema **S5 H=1 exit 1**；摘景燃 `fixDmg` 规则（21 行/2,196 B）⇒ **C703 红**；`e02`/`a05` `hits` 压单段（绕过配对）⇒ **C701（A 1214→1212）＋ C702 红**；还原后 sha 回 `F8B99D45…`/`19BB0D4F…`/`320CD79D…`、复绿 **701 ＋ H=0**（`baseline-run` 三发均看不见 = 牙齿在断言，D205）。⑥ 0 漂移归因 = **真「无使用」**：`s21`/`c01`/`z24`/`z25`/`z27`/`z210`/`e211` 在卡与指纹 **0 命中**，`e02` 28 处命中全是心／釉瑚自己的 `e02` ⇒ **不重锁、不另拍新档**。⑦ `ui-v2` **312/312·fail 0·skip 0**（来源批 310 ＋ 本会话补 `tests/respOnlyLabel.test.js` 2；**420 卡／3793 命中**）；build **187 modules·exit 0**（未设 `WEAPON_WIKI_JSON`）；dist **5 文件／2,927,482 B**，index **2,910,493 B**／SHA-256 `6E661EC105E588DFAC1E819E70FF3E2AE02361570B614E393FF84CC3928B9CCC`，外链 JS/CSS **0/0**、内联 2/1、远程 0、SW `6e661ec105e5`。⑧ 两档：完全访问档九闸真跑（`EPERM` 0、C454/C672/C678 均真跑）＋ 受限令牌档独立 `workspace-write` 子会话四闸串行（读数同、受测件 sha256 前后 0 变动）。⑨ `_inline.js` **无运行时读者**（html 0 命中，只有 `_extract.mjs` 写它），重跑 `_extract.mjs` 产物 sha 相同 `23BB8376…`。⑩ `DATA_APPROX` **+0/−0**（27/wired 13）、**无新增 J**、**未新建基准卡**（响应读数只被 C704 守，下一批入口 = 一张真踩「谐度破坏→骇破响应」的轴卡）；未做浏览器／桌面自动化、**未推送**、未提交 `dist`／`_export/`／`ui-v2.zip`。报告 `_work/skill-data-repair-integration.md`；98 **§80**、112 **§7.169**。

- 2026-12-09：**skill-data-repair · C704 收口 —— 露西【骇破响应·数据崩解】接 `c01` 真实 5 段，`hack:12` 占位下线；响应派生技能不许当轴行直伤（防双算）**（数字助理 23:21 转达集成前审计的 7 条收尾项；同分支 `parallel/skill-data-repair`，接在 `9004ec2a` 之后）。① **数据**：`DATA_CHAR_DB.露西.harmResp` = `{"respSkill":"c01","cd":8,"chainMult":{"3":1.65}}`，`hack` **物理删除**（唯一出处 = 技能库 `c01.hits`，引擎不抄第二份数值）。② **引擎**（`鸣潮伤害模拟器.html`）：`_respSegsOf(chr,hr)` 从 `skillDef(中文名, respSkill).hitMults` 取段 → `TL.harmStep` 逐段 `harmResponseDamage(seg/100 × _mulScale)` 求和（`_mulScale` = C3 `chainMult` ×1.65 × `harmMult` 旁路，**乘在每段**）；账本仍**一条** `骇破响应·露西` + `segs[]`/`respSkill`；`_respDerivedOf(chr,sd)` 用**同一字段**认出「响应派生」⇒ `Engine.Damage.hit` 直伤恒 0、`computeHit` 写 `detail.respDerived={owner,skill,why}`；**fail-closed**：声明了 `respSkill` 但技能取不到 ⇒ **抛错**（审计 R7：不许静默按 0）。③ **UI**：`teamView().skills[].respOnly`（先 `CHARS` 后回落 `CHAR_DB`）、选项标签后缀 `· 响应派生·不计直伤`、行检查器显示原因（`data-resp-derived`）。④ **schema 补牙（S5 ⑨⑩）**：`harmResp` 倍率来源 `hack`/`mult`/`respSkill` **恰好一个**、`respSkill` 必须能在该角色技能库查到且 `Σhits≈mult`、`chainMult`/`cd` 结构；`zone:"fixDmg"` 的 `value` 正数、`thisHit` 布尔且必须 `start=end:"t"`、`when.skills` 必须存在。反向 3 发（坏 `respSkill` + 并存 `hack` ⇒ H×2；景燃 `fixDmg 0` ⇒ H×1）→ **H=3 / exit 1**，还原 **H=0 / exit 0**。⑤ **读数**：露西响应链 0 **66,315.787710**（旧占位 12 ⇒ 58,182.376350，×1367.75/1200）、链 ≥3 **109,421.049722**；1 层 72,947.366481 / 2 层 82,894.734638 / 2 层无满层 5% 79,578.945252（比值逐位不变）；丽贝卡 114,371.52145611824 / 爱弥斯 28,918.0956051671 / 琳奈 91,188.75359961441 / 莫宁 14,459.290229151673 **逐位不变**。⑥ **六闸**：`test-engine` **701 全绿**（+C704，含 fail-closed 与手动 `c01` 双算拦截）｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（0 漂移：露西卡里 `谐1` 行 dmg=0，响应从未触发）｜`schema-check` **H=0·W73**｜`phase-fields` **465 rules·踩点 0**｜ui-v2 **310/310**｜build **187 modules·exit 0**。⑦ **反向 11 发**（C704 新增 4：摘 `respSkill`⇒0／插回⇒复值／坏 code⇒抛错／摘抛错段⇒C704 红）+ schema 3 发 + 文件级 1 组。⑧ `_scripts/_inline.js` 按 `_extract.mjs` 重生成（自 v357 未同步，本次一并追上，无运行时读者）；`ui-v2/dist` 重建；98 §79 / MEMORY / WORKLOG / `_work` 报告同步；dist／`_export`／`ui-v2.zip` 不提交、**未推送**。

- 2026-12-09：**skill-data-repair（独立克隆 `parallel/skill-data-repair`）完成 —— 技能伤害段数与固定伤害数据修复 ＋ hits↔官方展开一致性闸（C701/C702/C703）**（数字助理 22:26 派发；基线 **`87abc85c2b13aa4d96bf8e4b32bda60fb068c457`**）。① **6 条漂泊者重复 code 补 `hits`**（`导电 e02` `[56.12,84.17]`、`e211` `[91.51,91.51,94.28]`；`湮灭 z24` `[37.13×3,111.39]`、`z25` `[28.52×4,114.07]`、`z27` `[126.65,9.95×4]`、`z210` `[276.35×2,9.95×4]`）——**`mult`/`desc`/`type`/`castTypes` 一位未动**，逐值对 `_appfeng-cache\{1309,1310,1604,1605}.json` 复核（病根 = `merge-skills.cjs:20` 的兜底 `o.hits = b.hits ? b.hits : [s.mult]`，同技能第二份 code 被 `build-skills.cjs` 的 `used` 去重挡掉）。② **景燃 `s21`【潜影】= 固定 55 伤害**（Wu 2026-12-09 确认「30+25 是固定伤害，不是 55% 倍率」；官方 `1212.json` skill[0] `array[9]="30+25"` 无百分号）：数据侧 `mult 0` / `hits [0]`（`desc` 保留官方原文、另加 `tag` 说明），机制侧新增 `DATA_STATES.景燃.rules` 第 ⑩ 条 `on:"hit"/phase:"pre"/when.skills:["s21"]/buff zone:"fixDmg" value:55/start=end:"t"/thisHit:true/forChr:["景燃"]`（同千咲 C1 的 61803 落法，`dmgVal = oneHit×times + fixDmg` ⇒ **不进任何乘区**）。③ **露西新增 `c01`【骇破响应·数据崩解伤害】**（官方 `1511.json` skill[2] 黑墙深度 ＝ `1094.19%+68.39%*4`，`mult 1367.75`、`hits` 5 段）：code 前缀 `c` = 共鸣回路槽（先例白芷 `c01`）；`type` **共鸣技能**（震谐响应 3 条 + 丽贝卡 `z31b` 同口径，官方只写「骇破伤害」而 `TYPES` 无此词 ⇒ 不新造）；**`castTypes` 留空**（响应类按既有震谐响应口径，**不猜**）。★ **边界**：`TL.harmStep` 仍用 `harmResp.hack`（占位基数 12）结算，**不读** `DATA_SKILLS_DB` ⇒ `c01` 是数据层官方记录、**未接进响应结算**（当轴行加会双算），接真值需另批。**（★ 2026-12-09 C704 已收口：见同日上一条 —— `harmResp` 改 `respSkill:"c01"`、`hack` 物理删除，响应按 `c01` 的 5 段逐段结算，手动 `c01` 轴行直伤恒 0 并给原因；本条"未接结算"只作历史记录，现状以 C704 为准。）**④ **63 条官方延奏 `skillInfo` 全空**（63 槽 / 0 条伤害行），库里 62 条延奏（20 条 `mult>0`、42 条 0）**一个数值未改** ⇒ 「来源缺失」登记 98 **§79** 与 C701 的 `K_UNPAIRED` **E 类 20 条**。⑤ **新增 C701 一致性闸**：遍历全库 **1,353 条**，官方 `array[9]` 按 `+`/`*N` 展开、三层配对（名同/子串/合计唯一）⇒ **A 1,214**（1201/9/5）、`Σhits==mult` **0 违例**、B（官方多段·hits 单段）**0**、官方无源 **29/29 已登记**（E20/N3/D3/X3，没登记即红）；`Σhits==mult` 与 `mult≤0 ⇒ Σhits==0` 两条全库硬断言；**景燃 s21 例外有牙**（断言 `mult0/hits[0]`，填回 `mult` 立刻变「未登记无源」判红）。⑥ **C702** 7 条参数化（逐条对官方 + `mult` 不动 + **同技能双 code 段数全等**）；**C703** 三挡（基线 / 抗性 80%+防御+200%+Lv1+免伤 50% / `CRIT_MODE=crit`）轴行恒 **55**、每挡 `oneHit=0 && fixDmg=55`（乘法归零的代数判据）、**对照组 `a01` 被同样两杠杆打歪**（484.139→44.285/→645.519，还原回位 ⇒ 杠杆真生效）、**摘规则 ⇒ 0** / 插回 ⇒ 55（★ 第一版直接调 `Engine.Damage.hit` 恒 0、未 `ensureChar` 时 `atk=0` ⇒ 假绿温床，已改成轴路径 + 对照组）。⑦ **读数**：`test-engine` **700 全绿**（697→700；**C704 收口后为 701**，见上一条）｜`baseline-run` **1246/1246 · 权威 0 · 未核 0 · exempt 1**（闸0 60/420（416＋4）/296/181/288/1、文件面 480、闸1b 逐字、闸1c 144=4+140、闸2 19/19）｜`schema-check` **H=0 · W73（S3 72/S4 1/S5 0）**｜`phase-fields` **465 rules（+1）· 踩点 0**｜ui-v2 **310/310**｜build **187 modules · exit 0**。⑧ **0 漂移 = 真「无使用」**：`s21`/`c01`/`z24`/`z25`/`z27`/`z210`/`e211` 在 `baseline\{cards,rotations}` 与 `migrate-fingerprint` **0 命中**（`e02` 的命中全是釉瑚/心/丽贝卡自己的 `e02`）⇒ 四条 KPI 与 420 卡逐位不变、**不重锁**。⑨ **反向 7 发**（常驻 4：摘漂泊者 hits／删露西整条／压单段「绕过闸」／`Σhits`+1；+2：摘 `z27` hits、改 `z210` 段值；+1 摘景燃规则）；**文件级 1 组**：`e02` 改回 `[140.29]` ＋ 删 ⑩ ⇒ `test-engine` **失败 3 项/700**（C701 点名「官方[56.12,84.17] 现[140.29]」、C702 hits 不符＋双 code 不一致、C703 缺规则），逐字节还原（`320CD79D…`／`19BB0D4F…`）后 **700 全绿 + 1246/1246**。⑩ **指纹**：`data\角色-技能.js` **1,029,470 B**／`320CD79DF90EA9B8`／LF 15·CRLF 0；`data\机制-状态.js` **873,785 B**／`19BB0D4F3DC99C0F`／CRLF 9,601；技能 **1,353**（+1）。引擎 html／`ui-v2`／420 卡＋manifest＋checklist **0 处改动**；未跑九闸／受限档／domtest；`dist`／`_export/`／`ui-v2.zip` 不提交、**未推送**、未做桌面/浏览器自动化。报告 `_work/skill-data-repair.md`（gitignore，只落盘）。

- 2026-12-09：**parallel/skill-segments-frame-editor 行检查器分段倍率／伤害展示开工**。起点 `9924a673a71c507516a63a1cbf9c4f7b4314eac5`；新增 `SkillDamageSegments.vue` 并接入 `RowBreakdownDrawer.vue`：所有有 `hits` 的技能始终按 `skill.hits` 显示分段倍率，段模式仅按真实 `row.hits[].segmentIndex` 显示段伤害，旧聚合模式显示「当前聚合结算」；轴主表仍只显示 `row.direct`。只改 `ui-v2` 展示/测试与本轮文档，不改 data、引擎、_scripts、基准卡；验收 ui-v2 全量／420 卡对拍／baseline-run 1246/1246／build、至少两发反向红测；构建后核 8794 新 dist；显式路径提交，不推送、不提交 dist/_export/ui-v2.zip、不做桌面/浏览器自动化。

- 2026-12-09：**行检查器分段倍率／伤害展示完成**。新增 `SkillDamageSegments.vue`（103 行）并在 `RowBreakdownDrawer.vue` 的 `SkillOriginal` 后、帧表入口前接入；倍率只读 `skill.hits`，段伤害只读真实 `row.hits[].segmentIndex`，缺失段显示「当前聚合结算」；桌面表格／≤720px 手机卡片自适应，补 `data-seg-mult-row` / `data-seg-damage-row`。定向 **7/7**；反向两发（删倍率列表 **4 红**｜删段伤害映射 **2 红**）还原后复绿。ui-v2 **364/364·0/0**（**420 卡／3793 命中**）；baseline **1246/1246·权威 0·未核 0·exempt 1**；build **208 modules·exit 0**。dist **5 文件／2,989,130 B**，index **2,972,141 B**／SHA-256 `5475b516f7f4d1ca15529f5b6723e0b2973a5225cdc42ce90353a002e01940f0`；8794 返回字节/SHA 与本地新 dist 一致。引擎/data/_scripts/基准卡及 `AxisRotationTable`/`AxisRowCard` 对起点 **0 行**；报告 `_work/skill-segment-row-breakdown-display.md`；未推送、未提交 dist/_export/ui-v2.zip、未做桌面/浏览器自动化。

- 2026-12-09：**parallel/skill-segments-frame-editor 开工（中文字段与手机卡片布局）**。起点 `343c0719f78910775570e5b39a824b77434241b8`；只改 `SkillSegmentFrameEditor.vue`、其测试与本轮文档。字段中文为主、英文 key 小字辅助；桌面表格最小约 960px；≤720px 隐藏表格改逐段卡片（`data-seg-mobile-cards` / `data-seg-mobile-step`）。**存储结构、校验逻辑、计算口径不改**；验收 ui-v2 全量／420 卡对拍／baseline-run／build、至少两发反向红测；构建后核 8794 新 dist 大小/SHA；显式路径提交，不推送、不提交 dist/_export/ui-v2.zip、不做桌面/浏览器自动化。

- 2026-12-09：**parallel/skill-segments-frame-editor 中文字段与手机布局完成（实现 `4f9f4e9`）**。新增 `SkillSegmentFrameTable.vue`／`SkillSegmentFrameMobileCards.vue`／`skillSegmentFrameFields.js`，父组件保持 196 行；桌面表格最小 960px、名称列/输入 8rem，≤720px 隐藏表格并显示逐段卡片（只读倍率段/技能倍率/协同＋五帧位两列网格，来源/备注整行）。定向 **12/12**；反向两发（删「开始帧」中文映射 → 2 红｜手机卡片 `v-if=false` → 1 红）均逐字节还原。ui-v2 **362/362·0/0**（**420 卡／3793 命中**）；baseline **1246/1246·权威 0·未核 0·exempt 1**；build **206 modules·exit 0**。dist **5 文件／2,984,705 B**，index **2,967,716 B**／SHA-256 `DCADA63888BF15DB661CF01A4D8B150EE0706FC5054C0E50B497E4D868931D2D`；8794 服务返回大小/SHA 与本地新 dist 逐字节一致。引擎/data/_scripts/校验/覆盖/帧形状对起点 **0 行**；未推送、未提交 dist/_export/ui-v2.zip、未做桌面/浏览器自动化。报告 `_work/skill-segment-frame-editor-i18n-mobile.md`。

- 2026-12-09：**对抗性审查第五轮打回 2 条，已修（`00699986`）；至此五轮 24 条打回项全部处置完毕**。① **`Mech.floor` 的 `!ev._segChild` 隔离是过度修复**（与第二轮 `settleMods` 同型）—— 全库仅 1 条 `floor` 规则（爱弥斯「共鸣模态·聚爆」环境补层 `{effect:"聚爆效应",mode:"聚爆",min:1}`），`floorPass` 自带 `if (cur >= min) continue` ⇒ **天然不重复**；引擎注释明写「**每事件一次**」；旧拆段路径同样每事件一次。隔离的后果：段 0 引爆清 0 后，段 1 按原文「层数为 0 ⇒ 补 1 层」**漏拍**。→ **撤回隔离**，并**同时**去掉补层那处 `trail` 的 `_segNoTrail1` 守卫（floor 撤回后段事件可能真有补层，守卫会丢那几笔聚爆轨迹）。② **SSR「只打了 2/4 段」是假绿** —— fixture 的动作起点行**自带** `subsetSegs/castSegs`，`{...hit}` 就已带着，转发逻辑根本没被测到。→ 新增**真转发判据**：构造「段行什么都不带」的原始账本，调 `selectRowBreakdown` 后断言段行 `endedEarly/plannedEndFrame/actualEndFrame/castSegs/subsetSegs` 全部继承。③ 反向 **4 发**：A1（floor 又隔离）红、A2（补层 trail 又加段判断）红、B1（删转发）红、B2（白名单缺 4 字段）红 —— **B3（只铺段行）不红且判定为合理**（动作起点行自带字段，不需要转发）；全部逐字节还原 `sha256 8788061f…` / 1,403,114 B 与 `rowBreakdown.js` 原档。④ 读数：`test-engine` **701**｜`baseline-run` **1246/1246**｜`seg-baseline` **21/21**｜`seg-lazy-probe` **416 卡/差异 0**｜`ui-v2` **325/325**（+1 真转发判据）｜`verify-all`（`seg-final-v8`）**9/0/0·68.7s**｜build exit 0 · dist index **2,934,804 B** / `c517f6fa…` / 合计 2,951,793 B（未提交）。

- 2026-12-09：**对抗性审查第四轮必修 1 条（+ 待核 1 条），已修（`2ef8f1f7`）**。① **UI「一段都没打」「只打了 M/N 段」永不渲染** —— 表层是 `rowBreakdown.js` 的 `castEnd` 白名单只有 5 个字段、且只铺段行；**真根因是引擎的动作起点行没写 `castSegs`**（UI 的分母 `undefined` ⇒ 渲染 `NaN`）。修：白名单补 `segEmpty/subsetSegs/truncatedSegs/castSegs` + `{...hit,...castEnd}` 同时铺 `segAction` 行 + 引擎 `_lhA0.castSegs = Number(ev._segCast) || 0`。② **`Mech.floor` 加 `!ev._segChild` 隔离**（第四轮待核项）—— 「处于战斗状态时」的补层是动作级一次，逐段跑会 N 倍补层（比轨迹丢失更严重）。③ 新断言：C702 检查动作起点行 `castSegs === 2`；SSR 断言「只打了 2/4 段」。④ **反向 1 发有效**（删 `_lhA0.castSegs` ⇒ C702 红）、逐字节还原 `sha256 bd9f6008…` / 1,402,803 B / CRLF 0。**另 2 发反向被判为「假绿」**：`rowBreakdown` 白名单改回 / 只铺段行 **都不红** —— 因为我的 SSR fixture 的 action 行**自带** `subsetSegs/castSegs`，转发逻辑根本没被测到（已在第五轮派单里请审查给出「只能由转发提供字段」的 fixture 形态）。⑤ 读数：`test-engine` **701**｜`baseline-run` **1246/1246**｜`seg-baseline` **21/21**｜`verify-all`（`seg-final-v7`）**9/0/0·69.5s**｜`ui-v2` **324/324**｜build exit 0 · dist index **2,934,849 B** / `d570e0a2…` / 合计 2,951,838 B。⑥ 第五轮放行审查已派发。

- 2026-12-09：**对抗性审查第三轮打回 5 条，全部修完（`ad8119b5`）**。① **`Mech.trail` 按「是不是段事件」跳过是错的**（高，真数值差）—— `trailPass` 按「本事件实际附加笔数」驱动（`if (!(n > 0)) continue`）⇒ 天然幂等；改成按「本拍有无附加」：两处守卫都加 `!ev._segFirst`（首段才跑）。② **`followUp/repeat/attach` 在段模式全丢**（高）—— `expandAuto` 段分支 `continue` 跳过了它们在 `out.push(ev)` 之后的展开 ⇒ schema 从 **warn 改 hard**（`calibrated:true` + 这三者 ⇒ 判红）。③ **`only:[null]/[""]` 静默打段 0**（`Number(null)===0`、`Number("")===0` 的 JS 陷阱）→ `_ints` 加**类型门** `typeof x === "number"`。④ **`skipAll` 的 `endedEarly` 与 `segEmpty` 冲突**（UI 双行矛盾）→ `_segEndedEarly = _segTrunc > 0 || (_segRows.length === 0 && !_segPlanNow.empty)`。⑤ **`cancelAfter:""` 被当 0 截断**（与 `_madeChoice` 判据不一致）→ 加 `=== "" || typeof !== "number"`。⑥ 基准新增 3 条：`onlyNull`（null ⇒ 0 伤）、`cancelEmpty`（空串当没填 ⇒ 全程 2 段）、`onlyPartial`（`[0,9]` ⇒ 只打段 0，不被早返回误伤）⇒ 共 **21 条**。⑦ 反向 **3 发有效**（trail 守卫 / `_ints` 真 `map(Number)` / `cancelAfter` 空串）全红、逐字节还原 `sha256 b58d9593…` / 1,402,494 B / CRLF 0 —— 期间发现两发**假红**（`Number.isInteger(Number(x))` 只检查不转换值、锚点抓错位置），已订正为真能变红的形态。⑧ 读数：`test-engine` **701**｜`baseline-run` **1246/1246**｜`seg-baseline` **21/21**｜`verify-all`（`seg-final-v6`）**9/0/0·69.0s**｜`ui-v2` **324/324**｜build exit 0 · dist index **2,934,731 B** / `24844c0c…` / 合计 2,951,720 B（未提交）。⑨ 第四轮放行审查已派发。

- 2026-12-09：**对抗性审查第二轮（同一专家）打回 4 条 + 3 新洞，全部修完（`e9ff8020` 引擎 / `bddafbea` UI）**。① **`only:[5]` 越界仍满伤害**（上一轮致命项只修一半：`_ints` 过滤后 `only=[]` ⇒ 当没写 ⇒ picked 全部段 ⇒ 不进空计划分支）→ 加 `_onlyRawN && !only.length` ⇒ 空计划；C702 新增 `Jj` 臂（`only:[9]` ⇒ 1 条动作起点 0 伤）+ 基准 `fx.r11.onlyOob`。② **`subset` 混进 `truncated`** ⇒ 「只打第 2 段」被 UI 误报「提前结束」→ 拆 `subsetSegs`（only/skip）/`truncatedSegs`（cancelAfter+窗口）；`endedEarly = truncated>0 || 0 段`；UI 改三态文案「只打了 M/N 段」/「被打断（planned/actual）」/「一段都没打（0 伤）」。③ **`fx.r21.on` 的 why 与读数不符** → 改为 `hits=[51.54,206.13] + resPerPoint=2.59 ⇒ 206.13+2×2.59=211.31`（我原写 `+2×51.54` 是错的）。④ **`settleMods` 隔离是过度修复**（纯读函数、全库 4 条 settleMod 规则会丢 `noDecay/crit`）→ **撤回**，只保留 `Mech.trail` 隔离（它推进游标）；C704 加源码锚防回退。⑤ **空计划 `plannedEnd:0`** → 取 `sg.endFrame`（118，UI 不再显示「0/0」）。⑥ **`empty` 死字段** → 用起来：账本 `segEmpty` + UI「一段都没打」。⑦ 段账本字段再拆分：`caster`（动作起点=施放者）/ `onfieldChr`（段=本拍在场者），不再一名两义（`8b26d22f`）。⑧ 基准 **18/18**（新增 onlyOob），读数：`test-engine` 701｜`baseline-run` 1246/1246｜`verify-all`（`seg-final-v5`）**9/0/0**｜`ui-v2` **324/324**｜build exit 0 · dist index **2,934,617 B** / `309db3b0…`。⑨ 第二轮反向 **3 发**（only 越界 / settleMods 隔离 / subset 混 truncated）全红、逐字节还原 `sha256 a5bb8b8b…` / 1,401,612 B / CRLF 0。⑩ 入库版实施记录 `机制交流/115-技能分段实施记录.md`（`38b62255`）。

- 2026-12-09：**对抗性审查（专家 ff770f568cb1dc0cb2）打回 12 条，已修 10 条 + 1 条判既有 + 1 条降级；修复后读数全绿**。**3 条致命**：① **`at`（倍率落点）控件完全失效** —— `_segmentPlanOf` 只读数据侧 `sd.multExpr.at`，UI 写轴行 `segPlan.at`；改「轴行唯一真相、数据侧只作默认」+ C702 新增 `Ii` 臂（`at:"first"` ⇒ `2584.53/795.24`）+ 「first/last 必须不同」判据。② **全不选/越界 only/负 cancelAfter 静默回落满伤害**（`picked` 空 ⇒ `return null` ⇒ 聚合）—— 改「显式选择过却一段不落地 ⇒ **空计划 0 伤**」，`fx.r11.skipAll` 期望从 21787.78 改为 **0 伤**。③ **技能效应落在动作起点而非「第一段实际伤害后」**（比第一段早 `damageFrame/60` 秒，且第一段自己就吃到）—— 改「动作起点 `skipEffects:true`、**第一个落地段**（`_segFirst`）才附加」，UI 文案同步，114 §11 加修订记录。**语义洞**：④ `endedEarly` 恒 false（`dropped` 只统计窗口丢弃，cancelAfter/only 不算）+ `actual(110)<planned(118)` 矛盾 —— 改 `dropped = castSegs − 落地段数`、`actual = (dropped==0) ? sg.endFrame : 末落地段 endFrame`、`early = dropped>0 || actual<planned`；`r11.on` 变 **118/118/false**、`cancel0` 变 **early:true**。⑤ `_coopHist` 段事件重复推（潜伏）→ 加 `!ev._segChild`。⑥ `Mech.settleMods` 未隔离 → 加 `!ev._segChild`。⑦ **「滞留不算在场」补可断言证据**：段账本写 `onfield`（动作起点=施放者、段行=本拍真实在场者），C704 新增 `H` 臂（绯雪@1 + 千咲@1.1 ⇒ 段1(t=1.3667) `onfield=千咲`）；反向「改回 `ev.chr`」⇒ 失败 2 项。**测试质量**：⑧ 删 C702 装饰性 `doubleBad`（常量算术、不参与判定）改读引擎「单段Σ=43026.93」；⑨ C703 补 `dByMode.off===4`；⑩ `seg-baseline` 加 **WHY 表**（17 条手算依据）＋ `--update` **拒绝无 why 的 key**。**判既有**：`afterHitAdds` 每段一次（旧拆段路径同样，审查自标未验证）。**降级**：§2.5「Buff 在实际结束帧关闭」→ 仅记账（`buffMap` 无稳定 `src`；无验收样本），114 §11 登记。**审查确认安全**：`_resAdd`/`_splitSegs`/`followUp`/`_so1`/`_offBuffIds` 均无洞，且**「Buff 快照逐段实时」是数值级真的**（`nowActive` 每事件按 `ev.t` 重算）。另加同刻排序显式第二键（动作起点行 < 段行，原实现脆）。读数：`test-engine` **701**｜`baseline-run` **1246/1246·0/0**｜`schema-check` **H=0·W73**｜`ui-v2` **324/324**｜`seg-baseline` **17/17**｜`verify-all`（tag `seg-final-v4`）**9 通过/0 失败/0 跳过·69.4s**｜build **exit 0**·dist index **2,933,769 B** / `9d47fc6f…` / 合计 2,950,758 B（未提交）。本轮反向 **3 发**（onfield/at/skipAll）全红、逐字节还原 `sha256 94b04f0e…` / 1,399,913 B / CRLF 0。报告 `_work/skill-segment-review-round1.md`。

- 2026-12-09：**技能分段 阶段 5 完成 —— UI 段计划编辑 + 切人滞留编辑 + 段账本明细 + 存档往返（`c16948bc`）；六阶段全部落地**。① 新增 `ui-v2/src/rotation/skillSegmentPlan.js`（`normalizeSegPlan`/`normalizeSwitchPolicy`/`toggleSegmentSelection`：空值不写键、`only`/`skip` 互斥、`mode` 三值白名单、`lingerFrames` 仅 `frames` 保留）＋ `SkillSegmentPlanEditor.vue`（只打这几段/跳过/第几段后取消后摇/加性·资源倍率落点 + 滞留模式/滞留帧/离场帧/保留未完成段；`pending-video` 显式提示「帧位未校准，段模式不会生效」）＋ `SegmentHitMeta.vue`（动作起点（0 伤）＋「资源/Buff/效应/偏谐在此拍一次」、第 N/M 段·t=Xs＋「只结算命中与扣血」、协同段、提前结束（planned/actual））。② 持久化：`rotationStore.updateRow` 支持两字段；`planFile/planStore/importAxisCard` 存档、JSON 导入导出、轴卡导入都往返不丢。③ 读数：`ui-v2` **323/323**（315→323，fail 0/skip 0）｜`npm run build` **exit 0**｜dist index **2,932,954 B** / `c98b8657…` / dist 合计 2,949,943 B（未提交）｜`verify-all`（tag `seg-final-v2`）**9 通过/0 失败/0 跳过 69.2s**（fingerprint 4233 行差 0、vs-archive 差 0、baseline 1246/1246、test-engine 701、schema H=0 W73、⑥⑦=0、phase-fields 踩点 0、domtest 9/9）。④ 反向 4 发：摘 `only`/`skip` 互斥 ⇒ 红；摘 `mode` 白名单 ⇒ 红；改 `data-seg-action` 属性名 ⇒ **绿（说明该属性不是判据）⇒ 订正为改文案「动作起点（0 伤）」⇒ 红**；全部逐字节还原。⑤ 合并期修 3 件：`ui-v2/build/blazeTraceSource.js` 观测锚点因我复制 `r = (_execOK && _moOK)` 变 3 处 ⇒ 18 个 ui 测试抛「锚点缺失或重复」⇒ 段分支改名 `_segHitRes`、动作起点改名 `_actHitRes`（判据未放宽）；子任务测试从 `member.skills`（无 segments）取技能 ⇒ 改 `getTeamView(getPresetInput('plan_zanfei'))`；删掉死字段 `cancelOnSwitch`（引擎不认）。⑥ 已知限制：`pending-video` 技能可编辑但不生效（已提示）；手机端只做 CSS 级验证（禁止浏览器自动化，未截图）。报告 `_work/skill-segment-stage5.md`。

- 2026-12-09：**技能分段 阶段 3b / 4 / 6 完成 —— 段时刻真正驱动主循环 ＋ 切人滞留 ＋ 注入式段基准（另有 1 个真 bug 修掉）**。① **阶段 3b**（`a37e687`）：`expandAuto` 在三重闸下把原行改成**动作起点行**（`_segActionOnly`，倍率照算、`dmgVal=0`）并另发 **N 条段事件**（`_segChild`，`t = round(row.t + damageFrame/60, 6)`）；**9 处动作级副作用隔离**（`_onfieldNow` / `offOnLeaveStep` / `fieldStep` / `Mech.pre` / `Mech.post` / `resAutoSpend` / `_splitSegs` / 偏谐累积 / `sd.attach`）＋段事件只结算「命中 + 协同 + 账本 + 扣血」。断言 **C703**：动作起点 `dmg=0@null`、段 `1483.687@1` / `5934.749@1.366667`、`Σ段dmg` 与默认关**逐位相等**、多怪臂 A 死/转火 1 次/B 掉血/段2 晚于击杀拍、偏谐峰值段模式 **2.8 == 默认关 2.8**（未隔离则 8.4）、变11 coop 段模式 3 条 `[0,1,2]` == 旧拆段路径 3 条。反证 3 发（摘偏谐隔离 ⇒ 8.4、摘动作起点 0 伤 ⇒ 7418.44 双算、摘段展开 ⇒ coop 0 条）全红，还原 `sha256 e74186ae` / 1,392,935 B。② **阶段 4**（`15a2c95`）：`switchPolicy`（`remainingAction`/`frames`/`none`、`lingerFrames`/`leaveFrame`/`keepPendingSegments`）—— 窗口只决定「还能落地几段」不改时刻；账本写 **`plannedEndFrame/actualEndFrame/endedEarly/segDropped/switchPolicy`**；段事件取 **`_onfieldNow`**（滞留不算在场）。**C704** 六臂：默认 2 段 45/45、`none` 1 段 actual 15 early=true、`frames:15` 1 段、`frames:30` 2 段、`keepPending` 2 段、`leaveFrame:30` 2 段；schema 6 条（mode 白名单/`frames` 必须给 `lingerFrames`/帧位非负整数/布尔/未知键）。反证 3 发全红、还原 `sha256 1072bcec` / 1,396,223 B。③ **阶段 6 基准**（`17265df4`）：`_scripts/segments/seg-baseline.mjs` ＋ `seg-baseline.expect.json` —— **注入式 fixture 基准 13 条**（r11 off/on/gateOff/only1/cancel0/res3/lingerNone/linger30、r21 on/off、z13 on、b11 on/off），逐位比对；**静态轴卡不可做段模式基准**（生产 4 条段表全 `pending-video` ⇒ 三重闸不达 ⇒ 恒等假闸 D205）。**修掉 1 个真 bug**：`only`/`skip` 时用 `_segPlanNow.steps[_sk]` 取段 ⇒ 倍率对、时刻错（`only[1]` 的段 1 落在 1.233333 而非 1.966667），改 `steps[_sidx]`。反证 3 发（摘 only 原始下标 ⇒ `fx.r11.only1` 红、摘 `segMode` 闸 ⇒ `fx.r11.gateOff` 红、摘 `frames` 分支 ⇒ `fx.r11.linger30` 红）全红，还原 `sha256 7eb04360` / 1,396,453 B。④ 管线（子代理）：`_scripts/segments/{extract-frames,hits-to-segments,make-fixture}.mjs` ＋ README ＋ 4 份 fixture；真视频 `202611032200.mp4` **原生 30fps**（60fps 抽帧 = 插值，60 帧仅 30 个唯一画面 ⇒ 精度上限 ±2 帧@60fps）；`hits-to-segments --emit-segments` 因 `skillHint/chrHint` 全 null **拒绝生成**（不得猜常数，exit 1、不写文件）。⑤ 读数：`test-engine` **701 全绿**｜`baseline-run` **1246/1246·0·0·exempt 1**｜`schema-check` H=0｜`seg-baseline` **13/13**。⑥ 已知限制：滞留「不算在场」只有结构级证据（源码锚）；切人时刻未独立建模（窗口是相对施放时刻的截止帧）；段模式跳过技能级 `followUp/repeat/attach`。

- 2026-12-09：**技能分段 长跑收尾（阶段 0–3 完成 / 阶段 3 部分达成 / 4–6 未开工）—— 九闸 9/0/0、旧轴 0 漂移、23 发反向自证**。① 提交链 `245349d`（认领）→ `228cd63`（阶段 0 规格）→ `c9e26bb`（阶段 1 数据+只读展示）→ `7844436`（阶段 2 倍率表达式）→ `c6b0ae8`（阶段 3 段执行核心）→ 末位 docs。② **九闸** `verify-all --tag seg-final2 --vs-archive .jxai/tmp/seg1/fp-pre.json`（pre 档在 `87abc85` 的临时 worktree 现拍）⇒ **9 通过 / 0 失败 / 0 跳过 · 105.5s**：fingerprint **4233 行/差异 0**｜vs-archive **差异 0**｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（闸1b `1091341`/`2319469` 逐字、闸2 19/19）｜`test-engine` **699**｜`schema-check` **H=0·W73（S3 72/S4 1）**｜⑥⑦ 0｜真分支 0｜`phase-fields` **464 rules·踩点 0**｜`domtest` **9/9**。③ **build** `npm run build` exit 0·**190 modules**·1.65s（未设 `WEAPON_WIKI_JSON`）；dist index **2,917,049 B**／SHA-256 `6d98e4c7b3f65366c6ee534dd90775ce6dbcbe934b1c943fc59d96cce16d4811`、dist 合计 **2,934,038 B**（**未提交**）。④ **旧轴 0 漂移三层证据**：卡网 1246/1246＋指纹对 `87abc85` 现拍档 4233 行差 0＋机制性理由（生产 4 条段表 `pending-video`、`segMode` 默认 0、旧 420 卡无 `segPlan`、`multExpr/resBinding` 生产 0 声明）。⑤ **反向自证 23 发**：阶段 1 schema 9 发（C1/C2/C3/C8/C4/C6/C9/未知键/C10）＋阶段 2 schema 8 发（mode 拼错/res 双算/base 非首/未知 k/白写 perPoint/resName 不一致/capFrom/terms 未知键）＋C701 内 3 发＋C702 内 3 发＋阶段 3 文件级 3 发（摘 `segmentResOnce` ⇒ `Σ段dmg 43026.93 ≠ 25222.68`、摘 `segMode` 闸、摘 `cancelAfter`）——全部红且归属正确、全部逐字节还原（`data dd7cf3e1…`/1,031,173 B、`html 0bab0baa…`/1,387,178 B）。⑥ **未达成**：段时刻驱动主循环（独立 damageFrame 真实时序）——段只写账本 `hitT`、仍在同一拍结算；`switchPolicy`/UI 编辑/段模式专用卡（阶段 4/5/6）**未开工**，理由见最终报告 §5（9 处副作用隔离 + 无生产帧表验收）。⑦ **新增基准卡 0 张**（注入 fixture 验数值；成对轴会成 D205 假闸）。⑧ **物料**：`_vendor/domtest/node_modules`（jsdom）与 `_backup/v350-tq.html` 本 lane 缺，已从 `lane-d` **只读复制**（gitignore 未入库）；`_work/verify/seg-final2/*` 为九闸明细。报告 `_work/skill-segment-final-report.md`、`skill-segment-stage{1,2,3}.md`。**未提交 dist、未推送、未操作桌面/浏览器。**

- 2026-12-09：**技能分段 阶段 3 完成（部分达成，差距已逐条登记）—— 段执行核心：三重闸 + segPlan + 段账 + 资源倍率一次性（R1 修复）**。① 引擎：`loadSkillsFor` 拷 `segments`；`currentAxis()` 映射轴行 `segPlan`（不塞 undefined）；新增 **`_segmentPlanOf(sd,ev)`**（三重闸 = `segMode>0` ＋ `status∈{video,derived}` 且 `calibrated` ＋ 轴行有 `segPlan`，缺一返回 null；`only`/`skip` 互斥、`cancelAfter` 截断、`keepOnSwitch` 解析、`multExpr.at` 决定资源倍率落点）；`_splitSegs` 泛化（遍历计划选中段；`segmentAddOnce` 末段、`segmentResOnce` 落在 `at` 段；`_lh.segmentIndex/castSegs/hitT` 只在段模式写）；`Engine.Damage.hit` 的 **`_resAdd` 拆成 `_resAddAll` + `segmentResOnce`**（缺省不写键 = 每段都算 = 今天逐位）。② 数据：`DATA_AXIS_FIELDS._axis` 新增 **`segMode`**（select，**默认 0 = 旧聚合路径**）。③ 断言 **C702**（+96 行）：绯雪 `r11` 注入已校准 fixture（帧 0/9/15/15/24 与 15/22/30/30/38），五臂 —— A 默认关 **1 条 3379.77**｜B 段模式 **198.81@1 / 3180.96@1.366667**（`segmentIndex 0/1`、`castSegs 2/2`、**Σ段dmg == 整段**）｜C `cancelAfter:0` **1 条 2584.53**（资源已扣不返还）｜D `only:[1]` / E `skip:[0]` **3180.96**｜F `at:"first"` **2584.53/795.24**；反向三臂（pending→聚合 / segMode=0→聚合 / 还原）全 true。④ **反向自证 3 发全红且归属正确**：摘 `segmentResOnce` ⇒ B 变 `2584.53/3180.96`、`Σ段dmg 43026.93 ≠ 25222.68`；摘 `segMode` 闸 ⇒ `segMode=0→聚合 false`；摘 `cancelAfter` ⇒ C 臂 2 条。逐字节还原 **`sha256 0bab0baa…` / 1,387,178 B / CRLF 0**。⑤ 读数：`test-engine` **699 全绿**（698→699；**C416 改口 +`segMode` 默认 0**）、`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**、ui-v2 **315/315·0/0**（420 卡/3793 命中）。⑥ **必要维修**：`ui-v2/build/blazeTraceSource.js` 的原版观测锚点原为 `_resAdd` 整行字面量，R1 修复拆行后 18 个 ui 测试在 `sliceEngine` 抛「原版观测锚点缺失或重复」⇒ 锚点搬到新行同一语义位置、观测值改用 `_resAddAll`（旧路径两者相等），**判据未放宽**。⑦ **未达成（如实）**：**「独立 damageFrame 驱动主循环」没做** —— 段时刻只写账本 `hitT`、仍在同一拍结算（Buff 快照不逐段实时、状态推进不按段）。原因：要「原行降级 0 伤 + N 条段事件 + 9 处动作级副作用隔离（Mech.manual/enter、triggerBuffs、fieldStep、offOnLeaveStep、效应、偏谐、资源扣减、同奏、_consumeArm）」，漏一处即双算，而生产段表全 `pending-video`（无视频帧表）无法验收；剩余时间不足，按纪律选择「做扎实 + 标注差距」。`keepOnSwitch` 只解析未接入（属阶段 4）。报告 `_work/skill-segment-stage3.md`。

- 2026-12-09：**技能分段 阶段 2 完成 —— 倍率表达式引擎（`multExpr` 有序 terms + `resBinding` 四模式），旧技能默认 legacy，旧轴 0 漂移**。① 引擎（`鸣潮伤害模拟器.html` **+68 −6**）：新增纯函数 **`Engine.Damage.multOf`**（`{base,baseIsOverride,multBoost,multAdd,defAdd,resPct,terms,binding} → {mult,base}`；`legacy`/`addAfterSum`/`mulAfterSum`/`mulTerm` 四模式；**未知 binding 回落 legacy（fail-safe）**；未知 k 跳过）；`Engine.Damage.hit` 倍率区拆出 `_defAdd`（同一表达式、浮点顺序未变）并加 `_exprMultOn = !!(sd.multExpr || sd.resBinding)` 分支 —— **false 走原算式逐字不动**；`loadSkillsFor` 白名单拷 `multExpr`/`resBinding`（深拷贝一层）。② 四模式算式冻结：`legacy ≡ addAfterSum = B×(1+MB)+MA+R+D`｜`mulAfterSum = (B×(1+MB)+MA)×(1+R/100)+D`｜`mulTerm = B×(1+MB+R/100)+MA+D`。③ schema（`schema-check.mjs` **+70 行**）：`multExpr` 键白名单/terms≤8/`k∈{base,mult,res,const}`/`op∈{add,mul}`/**base 必须第一且不许带 op·v**/`const·mult` 有限 v/**`res` 项与 `resBinding` 互斥（双算判红）**；`resBinding` 键白名单/**mode 四值白名单**（拼错静默回落 ⇒ 判红）/非 legacy 必须有 perPoint 或 `sd.resPerPoint`/`capFrom` 只许 `resMax`/`resName` 必须与 `sd.resName` 同名。④ 断言 **C701**（`test-engine.mjs` **+109 行**，三层）：纯函数手算（335/335/377/355、terms 序 680 vs 650、const 307、override 230、typo→335）｜生产贯通千咲 `r21` 注入 `resBinding` 跑真轴（**566.874→825.874→825.874→2035.07766→1234.2393**，判据 `Δlegacy=R=259`、`ΔmulTerm=B×R/100=667.3653`、`mulAfterSum=m0×(1+R/100)`、`mulTerm≠legacy`、还原回 legacy）｜反向 3 发（换掉 multOf 实现/摘绑定/颠倒 terms）全 true。⑤ 读数：**698 项全绿**（697→698）｜`baseline-run` **1246/1246·0·0·exempt 1**｜`schema-check` **H=0**｜ui-v2 **315/315·0/0**（420 卡/3793 命中）。⑥ schema 反向 8 发全红且归属正确、数据按 `sha256 dd7cf3e1…`/1,031,173 B 逐字节还原。⑦ 已知口径差（已登记 114 §11）：**新路径 override 态 = `B+MA`**，legacy = `B`（只在声明了表达式的技能上出现；阶段 2 生产 0 条声明 ⇒ 0 影响）｜`mulAfterSum` 与 `mulTerm` 在 `MB=MA=D=0` 的技能上代数同值（鉴别力落在纯函数层）｜`capFrom` 只是声明（上限唯一来源仍 `sd.resMax`）｜**未做数据迁移**（4 条仍走 legacy，显式等价留到阶段 3）。报告 `_work/skill-segment-stage2.md`、114 §11 修订记录。

- 2026-12-09：**技能分段 阶段 0+1 完成 —— 规格冻结（机制交流 114）＋ 4 技能段表 + 10 条 schema 契约 + 输出轴只读段时间轴**（独立克隆 `C:\002START\ww-parallel\lane-skill-segments`／`parallel/skill-segments`／基线 `87abc85c2b13aa4d96bf8e4b32bda60fb068c457`；数字助理 00:39 派发的六阶段长跑）。① **阶段 0** `228cd63`：`机制交流/114-技能分段规格（阶段0冻结）.md`（`_work/skill-segment-master-plan.md` 同内容），冻结 `segments`/`multExpr`/`resBinding`/`segPlan`/`switchPolicy` 五套 schema、**9 行事件锚点表**（Buff/资源→actionStart、效应只首段、偏谐值整技能一次、协同逐段、目标逐段结算、Buff 快照逐段、技能级加性一次）、**旧模式三层等价定义**（L0 无 segments / L1 未校准或无 segPlan 或 segMode=0 / L2 三重闸）、测试矩阵与 R1~R7 已知雷（R1 = `_resAdd` 每段重复，靶子 = 千咲 `r21`/绯雪 `r11`/赞妮 `z13`）。② **阶段 1** 数据：`data\角色-技能.js` 给 绯雪 `r11`／千咲 `r21`／赞妮 `z13`（各 2 段）与 坎特蕾拉 `变11`（4 段、`coopSegments [0,1,2]`）在 `hits[]` 之后字节级插入 `segments`，**一律 `status:"pending-video"` + `calibrated:false` + 帧位全 0**（本 lane 无 `_work/video-parse/out` 产物、无视频素材 ⇒ **不猜常数**；C8 契约让「pending 填猜测帧」直接判红）；`+2890 B`、LF 15 / CRLF 0 不变、去掉 `segments` 后与原数据 **deep-equal**（1352 条技能）。③ 契约：`_scripts\schema-check.mjs` **+118 行** S5 十条硬契约（C1 段数=hits 数 / C2 `hit` 恰为 0..n-1 排列 / C3 非负整数帧+fps=60 / C4 `start≤damage≤end` / C5 取消窗 / C6 严格递增且不重叠 / C7 动作尾部 / C8 pending 全 0 否则完整合法 / C9 source+note 必填 / C10 协同段必须被段表覆盖）。④ 只读展示：`ui-v2/src/rotation/skillSegments.js`（新增，`segmentRows`/`frameToSeconds` 6 位小数）+ `SkillSegmentTable.vue`（新增，段号/倍率/协同/前摇/判定/后摇/取消窗，pending 显式「待视频校准」，≤720px 两列）+ `RowBreakdownDrawer.vue` 接线 + `build/factorySource.js` 的 `skills[]` 带出 `hits/segments`（从 `window.DATA_SKILLS_DB` 读，**引擎 html 0 行**）。⑤ 实测：`schema-check` `结构契约通过` H=0（S3 72/S4 1/S5 0）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1**（闸1b `1091341`/`2319469` 三处逐字）｜`test-engine` **697 全绿**｜ui-v2 **315/315·fail 0·skip 0**（含 420 张轴卡／3793 命中对拍）。⑥ **反向 9 发**（C1/C2/C3/C8/C4/C6/C9/未知键/C10）全红且归属正确（各只命中预期那条硬错误），按字节还原 ⇒ `sha256 dd7cf3e1…`／1,031,173 B 逐位相同。⑦ 边界：帧位未录（阶段 1 唯一外部阻塞）；`segments` 目前**无数值读者** ⇒ 指纹/基准的 0 差异属**条件不达**（不是覆盖证明），补守人 = S5 十条 + 5 条 UI 定向 + C8 反向。报告 `_work/skill-segment-stage1.md`。

- 2026-12-09：**plan-axis-ui 集成完成 —— 方案区合并、空白方案、轴工具条分组与计时显示**（数字助理 00:07 派发；主库起点 `8bb0840492091f0e2504d8abd0d05580f480e7f2`，来源 `C:\002START\ww-parallel\lane-plan-axis-ui`／`parallel/plan-axis-ui`／基线 `edc50fb1b79569546e8e9d597e5307d670b9e69e`／交付 `95285689210ce09e2fe59c90ff859c184c92117c`）。① 提交链 `2f4fdda`（认领）→ `6de6067`（实现）→ `a058511`（来源 docs；唯一 MEMORY 冲突保留主库 multi-axis-config 与来源 plan-axis-ui 双方记录）→ `d78355f`（空白草稿／计时修正）→ `9cea2867`（来源最终 docs）→ `2d5e5b7`（集成 docs／README 删除入口修正）→ `d5412c1`（第二次本地写失败门禁）→ 末位验收 docs。② 删除 `duplicateCurrent`／「复制当前轴」；`newBlank` 先保存旧草稿／旧方案，旧内容保存失败拒绝切换；空白草稿先预写，第二次本地写失败拒绝切换且不上传未采用状态；保留队伍／配装／目标／条件／资源规则，清空输出轴、历史时间别名与轴卡来源；预设／自建合并为带 `preset:`／`plan:` 前缀的「载入方案」下拉；文件操作收进「方案文件」。③ 轴工具条固定撤回／重做／排序，分「行操作」与「循环与时间轴」；按行复制、批量／开区间删除、删除复制段在行操作，三窗口／循环复制／进战标记在循环时间轴。④ 正计时一位小数带 `s`，倒计时 `n:m.k`（含 `-0:01.2`）；输入兼容秒、`s/秒`、分秒与全角冒号，内部实际时间非负。⑤ 定向 **43/43**；ui-v2 **310/310·fail 0·skip 0·exit 0**（**420 张轴卡／3793 命中**）；baseline **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60／420〔416＋4〕／296／181／288／1、文件面 480、闸1b 三处逐字、闸1c 144＝4＋140、闸2 19/19）；build **187 modules·exit 0**。⑥ dist **5 文件／2,923,908 B**，index **2,906,919 B**／SHA-256 `3d0d879257cf4a61208a8f0e8c7afe1d32b5216bac6a8f200731bfaf50058108`，外链 JS/CSS **0/0**、内联 2/1；来源 lane 历史 303 项／2,918,601 B，集成后 +7 项／+5,307 B，其中 +4 项／+5,017 B 来自保留的主库 multi-axis-config 7 文件，+3 项／+290 B 来自集成审查补强的第二次本地写失败门禁。⑦ 引擎／data／_scripts／基准卡对起点 **0 行**；按派单未做浏览器／桌面自动化，未跑九闸／受限档；dist／`_export/`／`ui-v2.zip` 不提交、**未推送**。报告 `_work/plan-axis-ui-integration.md`（gitignore，只落盘）；最终 HEAD 见交付回执。

- 2026-12-08：**multi-axis-config 集成完成 —— 多轴对比每队独立配置＋逐队组合数＋图表序列勾选**（数字助理 23:46 派发；主库起点 `edc50fb1b79569546e8e9d597e5307d670b9e69e`，来源 `C:\002START\ww-parallel\lane-multi-axis-config`／`parallel/multi-axis-config`／交付 `0c4307d8d9e3e3a54daa5fd36e01f9e775cc9f90`）。① 提交链 `5297b18`（认领）→ `fbcccb2f`（实现）→ `a1b8ad7`（来源 docs）→ 末位集成 docs；唯一冲突 `MEMORY.md` 已保留主库与来源双方记录，`WORKLOG.md` 自动合并保留双方。② `teamConfigForTeam` 按 `configsByTeam[teamKey]` 取配置并兼容旧单套 config；预览返回 `teamCounts` 并求和，缓存按队伍输入＋该队配置签名隔离；复制当前配置到所有选中队为深拷贝，取消选择保留配置、重新选择恢复，恢复默认只作用选中队。③ 当前配置队伍选择、复制、恢复默认已接线；图例 checkbox／全选／清空只移除 SVG 折线与点，汇总和明细不变，计算完成默认全显示。④ 定向 **13/13**；反向忽略逐队配置 **10/13（3 红）**、预览首队数量相乘 **11/13（2 红）**、图表忽略隐藏 **11/13（2 红）**，逐字还原后 **13/13**。⑤ 最终 ui-v2 **297/297·fail 0·skip 0·exit 0**（**420 张轴卡／3793 命中**）；baseline **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60／420〔416＋4〕／296／181／288／1、文件面 480、闸1b 三处逐字、闸1c 144＝4＋140、闸2 19/19）；build **187 modules·exit 0**。⑥ dist **5 文件／2,919,117 B**，index **2,902,128 B**／SHA-256 `4e3114b09602ebd10d083536fd43e5a71ff2bd36b4ce1116d99e991b10398b05`，外链 JS/CSS **0/0**、内联 2/1。⑦ 引擎／data／_scripts／基准卡对起点 **0 行**；按禁令未做浏览器／桌面自动化，不宣称真机视觉验收；未跑九闸／受限档。报告 `_work/multi-axis-independent-config-integration.md`（gitignore，只落盘）；dist／`_export/`／`ui-v2.zip` 不提交、**未推送**；最终 HEAD 见交付回执。

- 2026-12-08：**multi-axis-config 集成开工 —— 多队伍独立配置＋配置复制＋图表序列勾选**（数字助理 23:46 派发；主库起点 `edc50fb1b79569546e8e9d597e5307d670b9e69e`，来源 `C:\002START\ww-parallel\lane-multi-axis-config`／`parallel/multi-axis-config`／交付 `0c4307d8d9e3e3a54daa5fd36e01f9e775cc9f90`）。fetch + 逐笔 cherry-pick，冲突按语义解并保留双方记录；核每队独立配置、配置复制、逐队组合数与图表序列勾选；跑 ui-v2 全量／420 轴卡对拍／baseline-run／build。**不改引擎/data/_scripts/基准卡；不提交 dist/_export/ui-v2.zip；不推送；不做浏览器/桌面自动化。**
- 2026-12-08：**parallel/plan-axis-ui 开工 —— 方案区、轴工具条与倒计时显示调整**（数字助理 23:46 派发；独立克隆 `C:\002START\ww-parallel\lane-plan-axis-ui`、分支 `parallel/plan-axis-ui`、基线 `edc50fb1b79569546e8e9d597e5307d670b9e69e`，已核实工作区干净）。只改 `ui-v2` 展示/交互/测试与文档：删除「复制当前轴」；新增先按既有机制保存当前草稿再切换的「新建空白方案」（保留队伍/配装/目标/条件/资源规则，清空输出轴与时间轴复位，不覆盖原方案）；预设/自建合并为一个「载入方案」下拉；方案文件统一菜单；轴工具条分组并把「段落复制」改为「按行复制」；正计时显示秒数、倒计时显示 `n:m.k`、输入兼容秒与分秒，内部实际时间仍非负。验收 ui-v2 全量（420 轴卡对拍）、baseline-run 1246/1246、build、保护面 diff、至少三发反向自证；报告 `_work/plan-axis-ui-adjustments.md`。**不改引擎/data/_scripts/基准卡；不提交 dist/_export/ui-v2.zip；不推送；不操作桌面/浏览器；独立菜单页留到最后。**

- 2026-12-08：**parallel/plan-axis-ui 完成 —— 方案区、轴工具条与倒计时显示调整**（数字助理 23:46 派发；独立克隆 `C:\002START\ww-parallel\lane-plan-axis-ui`、分支 `parallel/plan-axis-ui`、基线 `edc50fb`，提交链 `64994d4`（实现）→ `00048c5`（文档）→ `802b1a8`（审查修正））。① 删除 `duplicateCurrent`／「复制当前轴」；新增 `newBlank`／「方案文件 → 新建空白方案」：先按既有机制保存，保存失败拒绝切换；草稿自动另存为「草稿备份」（重名编号）自建方案，已激活方案只保存原方案；再深拷贝保留队伍/配装/目标/条件/资源规则，清空输出轴、旧时间轴与轴卡来源，不覆盖原方案。② 一个「载入方案」下拉按当前草稿／预设／自建分组，选项值加 `preset:`／`plan:` 前缀避免同名冲突；文件操作收进「方案文件」，顶部保留保存与载入。③ 轴工具条固定撤回/重做/排序（添加行仍在轴标题），分为行操作与循环时间轴；「段落复制」改「按行复制」，复制段删除只留在行操作。④ 正计时 `12.3s`、倒计时 `n:m.k`（含 `-0:01.2`），输入兼容分秒/秒，内部实际时间非负。⑤ 反向 6 发（旧草稿不保留副本／旧时间轴未清／删除入口回时间轴组／计时负号丢失／等价输入被忽略／默认模式误判）各只红对应断言，全部还原；最终 ui-v2 **303/303·0 失败·0 跳过**（**420 卡／3793 命中**）、baseline **1246/1246·权威 0·未核 0·exempt 1**、build **186 modules·exit 0**。dist **5 文件／2,918,601 B**，index **2,901,612 B**／SHA-256 `0e4abf9e9473a8c8cd133e988213a7383f9fb54a6abef58759f7bc908af2548b`。保护面 diff 0；未操作浏览器/桌面，未提交 dist/_export/ui-v2.zip，未推送。报告 `_work/plan-axis-ui-adjustments.md`。

- 2026-12-08：**绯雪 r11「锻雪·归刃」倍率读法核验 —— 数据口径本来是对的，坏的是参数化测试表（`RES_SKILLS` 的 `resMax` 旧值 1）**（数字助理 23:24 派发；起点 `6cb9e53faa887b7599f94c29bf94662707625558`；只处理 r11 倍率，不做全库资源治理）。① **官方两行**（`_scripts\_appfeng-cache\1108.json` `skill[3]` 预求我身）：`预求我身·归刃基础伤害` L10 = `198.81%+795.24%`（两段合计 **994.05 = 0 点基础**）＋ `每点【锻雪·归刃】共增加预求我身·归刃伤害` L10 = `795.24%`（每点加成）；资源上限原文 = `skill[2] 万世霜天`「【锻雪·归刃】上限3点」＋ `skill[3] desc`「若当前拥有3点…则消耗所有」⇒ **`mult 994.05` 不含任何层数加成，`resMax=3`**。两行数值都是 795.24 是 L1 都写 400.00% 的巧合，不是双算。② **一贯口径对照**：今汐 `e42` 347.92+44.54/50、千咲 `r21` 257.67（51.54+206.13）+2.59/100、赞妮 `z13` 397.63（135.20+262.43)+9.95/40 —— 与绯雪 `994.05（198.81+795.24)+795.24/3` 完全同构。③ **历史 49 笔提交**（`596bda45`→`87dfbc18`）逐笔 eval：`mult/hits/resPerPoint` **49/49 从未变过**，只有 `resMax` 在 `87dfbc18`（12-08）由 1→3。④ **引擎路径**：`_resAdd = resPerPoint × 层数 × (1+resBoost)`（html L9183）加在**总倍率**（L9196），再同吃 `critExp/增伤/加深/防御`（L9242/L9305）；`resMax` 是单次消耗上限（L13023）。实测 mult = 994.05／1789.29／2584.53／3379.77（0–3 点），4 点起夹回 3379.77。⑤ **改动（只改测试）**：`RES_SKILLS` 绯雪项 `resMax 1 → 3`（12-08 改数据后没跟着改 ⇒ 本轮改前 `test-engine` **失败 1/696**，点名 `期望 795.24/1 实际 795.24/3`）＋新增 **C7c「资源倍率读法」**（四技能三字段对官方行 + 绯雪 0–4 点逐层 + 超上限夹回 + 常驻反向）。**`data\角色-技能.js` 0 字节改动**（sha256 `F60E0DA4…` 不变）。⑥ **读数**：`test-engine` **697 全绿**（696→697，+C7c）｜`baseline-run` **1246/1246·0/0·exempt 1**（420（416＋4）、文件面 480）｜ui-v2 **293/293·0/0**（**420 轴卡／3793 命中**）｜schema **S3 H0 W72／S4 H0 W1／S5 H0 W0**｜build exit 0·dist index **2,897,111 B**／sha256 `7A272AF6…`（与整合批逐位相同）。⑦ **反向两发（逐字节还原）**：`mult→198.81` ⇒ 5 项红（C6/C7c/C13/C672/C678，绯雪@0/1/3 旧轴漂移）；`resPerPoint→0` ⇒ 2 项红；`git checkout` 后 sha256 与 HEAD blob 逐位相同。⑧ **归因 = 条件不达**：引擎/data/卡 0 行 ⇒ 数字面 0 变化；**不另拍指纹档**。已知缺口：**没有一张基准卡采「3 点档」**（4 张绯雪轴卡与 `case/绯雪/r11` 都不带 `res`）⇒ 3379.77 只被 C7c 守、没进基线（新增卡需另批）。报告 `_work\feixue-mult-verification.md`（`_work\` gitignore，只落盘）；**未跑** verify-all 九闸/phase-fields/domtest/两档（派单只列 5 项，且改的是测试文件）；未推送、未提交 dist／`_export/`／`ui-v2.zip`。

- 2026-12-08：**echo-template-axis-copy 集成完成 —— 高级配装副词条模板库＋复制当前轴／方案**（数字助理 23:15 派发；主库起点 `87dfbc18f670585d16c3d8ffdab569df60925ea6`，来源 `C:\002START\ww-parallel\lane-loadout-axis-copy`／`parallel/loadout-axis-copy`／交付 `a99ee6bf347473a7d613a286f4d140d387cf2062`）。① 提交链：`150cba91`（认领）→ `dcc884e6`（cherry-pick，11 文件 +493/−5）→ 末位 docs；冲突只有 MEMORY／WORKLOG，主库绯雪记录与 lane 完成记录均全文保留，功能文件对来源逐字节一致。② 高级配装新增 localStorage 模板库（`ww-echo-sub-templates/1`）：只存副词条布局与档位，不存角色／COST／主词条；支持默认命名、套装筛选、重命名、删除、套用草稿；未知词条保留原值并提示，仍过生产校验，存储失败不阻断配装。③ 方案选择旁「复制当前轴」：active 方案或草稿均深拷贝完整 input/source，自动「副本／副本 2…」（≤60 字、不覆盖），持久化并激活，成功／失败均有反馈。④ 定向 **14/14**；反向摘 COST 校验 **7/8**、复制共享输入 **4/6**，逐字节还原后最终 ui-v2 **293/293·fail 0·skip 0·exit 0**（**420 张轴卡／3793 命中**）；`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60／420〔416＋4〕／296／288、文件面 480；闸1b 三处逐字；闸1c 144＝4＋140；闸2 19/19）；build **186 modules·exit 0**。⑤ dist **5 文件／2,914,100 B**，index **2,897,111 B**／SHA-256 `7a272af6c83ea2139fb9121b9d70b0f1b9ae806da2113fb97031c499810cf936`，外链 JS/CSS **0/0**、内联 **2/1**。⑥ 引擎／data／_scripts／基准卡对起点 **0 行**；未跑九闸／受限档；按禁令未做浏览器／桌面自动化，不宣称真机点击、控制台或横向溢出已实测。报告 `_work/echo-template-axis-copy-integration.md`；dist／`_export/`／`ui-v2.zip` 不提交、**未推送**；未完成项无，最终 HEAD 见交付回执。
- 2026-12-08：**multi-axis-independent-config 开工 —— 多轴对比每队独立配置＋图表序列勾选**（数字助理 23:10 派发；独立克隆 `C:\002START\ww-parallel\lane-multi-axis-config`、分支 `parallel/multi-axis-config`、基线 `87dfbc18`）。把多轴对比从共用一套 fixed/chainValues 改为 `configsByTeam[teamKey]`，兼容旧单套 config；预览/缓存/计算逐队读取各自配置。界面新增当前配置队伍、复制配置到所有选中队、恢复所有默认；图表新增图例 checkbox 与全选/清空，隐藏只影响图表、不影响汇总和明细。验收 ui-v2 全量、420 轴卡对拍、baseline-run、build、dist 指纹、保护面 diff 与至少 3 发反向自证；报告 `_work/multi-axis-independent-config.md`。不改引擎/data/_scripts/基准卡，不提交 dist/_export/ui-v2.zip，不推送，不操作桌面/浏览器。
- 2026-12-08：**multi-axis-independent-config 完成 —— 多轴对比每队独立配置＋图表序列勾选**（同一起点/分支）。① `teamConfigForTeam` 统一逐队取配置，`configsByTeam` 与旧单套 config 兼容；预览新增 `teamCounts` 并求和，缓存按各队自己的配置签名；新增 55 行 `useTeamCompareConfigs.js`，取消选择保留配置、重新选择恢复，复制为深拷贝。② 当前配置队伍选择、复制到所有选中队、恢复所有默认已接线；图例 checkbox／全选／清空只影响 SVG，隐藏序列不渲染折线与点，表格不受影响，计算完成默认全显示。③ 定向 **13/13**；反向 3 发全红并逐字节还原。④ ui-v2 **286/286·0/0·exit 0**（**420 卡／3793 命中**）；baseline **1246/1246·权威 0·未核 0·exempt 1·exit 0**；build **186 modules·exit 0**；dist **5 文件／2,911,443 B**，index **2,894,454 B**／SHA-256 `0113d42f8c54f9c60568de7f09835c4a3acd980922bda6acdcc94355dcd6b9cf`，外链 JS/CSS **0/0**、内联 2/1。⑤ 保护面 diff 0；按禁令未操作浏览器／桌面，不宣称真机视觉验收。实现提交 **`2033b93`**；报告 `_work/multi-axis-independent-config.md`；dist／`_export/`／`ui-v2.zip` 不提交、未推送。

- 2026-12-08：**绯雪「锻雪·归刃」资源上限修复＋「技能原文」当前技能行高亮完成**（数字助理 22:55 派发；主库 `main` 起点 `52f0a478d6011bb0514dd0ed55ce3d7e468d8d06`）。① 程序化审计绯雪名称含「锻雪／归刃」的技能仅 `r11`：`name=预求我身·归刃基础伤害`、`group=预求我身`、`resPerPoint=795.24`、原 `resMax=1`、`resName=锻雪·归刃`、`resCost=null`、`type=共鸣解放`、`castTypes=["共鸣解放"]`；本地原文明确「若当前拥有3点【锻雪·归刃】」「每隔一定时间消耗1点」。根因是数据 `resMax=1`：`rowSettings.resource.cap` 与 `parseRowOverrides` 都读 `skill.resMax || 50`，表单 `max` 亦读该 cap，故保存 3 被生产解析钳到 1；只改必要字段为 `resMax=3`，未改 UI／保存链／引擎。② 新增真实组件→`resourceDraft`→`rotationStore.saveRowResources`→`applyOverrides`→`parseRowOverrides` 回归：保存 3 仍为 3、4 钳到 3、0/空值仍为 0；`resource.auto=false` 不变；生产引擎探针 `(dmg3-dmg0)/(dmg1-dmg0)=3` 且 `dmg4=dmg3`。反向自证临时改回 1 后资源测试 **fail 1/3（1 !== 3）**，立即还原；最终数据与「HEAD 仅替换该字段」逐字节相同，SHA-256 **`f60e0da48bb56c49c11468e2764fb62d13315155864fb14b4d50e37f8f393c31`**／1,028,283 B。③ `SkillOriginal.vue` 逐行渲染并给唯一当前行加金色左边框／淡底／「当前技能」徽章；`skillOriginals.js` 按 name（兼容去「基础伤害／伤害」后缀）→group→code/id→sname 优先整行精确、再标题式前缀、最后包含命中，只标一行，保留原文换行；无命中不高亮。④ 定向 **5/5**；ui-v2 全量 **282/282·fail 0·skip 0·exit 0**（含 **420 张轴卡／3793 命中**）；`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**；build **185 modules·exit 0**。dist **5 文件／2,906,418 B**，`index.html` **2,889,429 B**／SHA-256 **`a3b2675fa708f8badc7aa8c351dff37faff6df72fd0044897aaccd6837995394`**。⑤ 未做全库资源审计（按 Wu 22:59 指示另派 `292882186ce2773ea5`）；未跑九闸／受限档（派单未列）；按禁令未操作浏览器／桌面，不宣称真机视觉验收。报告 `_work/feixue-resource-skill-highlight.md`；dist／`_export/`／`ui-v2.zip` 不提交，**未推送**；提交链与最终 HEAD 见交付回执。
- 2026-12-08：**loadout-axis-copy 完成 —— 副词条模板库＋复制当前轴**（数字助理 23:04 派发；独立克隆 `C:\002START\ww-parallel\lane-loadout-axis-copy`、分支 `parallel/loadout-axis-copy`、基线 `52f0a478d6011bb0514dd0ed55ce3d7e468d8d06`）。① 高级配装新增 localStorage 模板库（`ww-echo-sub-templates/1`）：只存副词条布局与档位设置，不存角色/COST/主词条；支持默认命名、套装筛选、重命名、删除、套用草稿，未知词条保留原值并提示，最终仍走生产 COST 等校验；存储失败不影响普通配装。② 自建方案旁新增「复制当前轴」：active 方案或草稿均深拷贝完整 input/source，自动「副本／副本 2…」（≤60 字、不覆盖），持久化并激活，成功提示「已复制为：xxx」。③ 定向 **17/17**；反向 A 摘 COST 校验 **7/8**、B 共享输入 **4/6**，还原复绿。④ ui-v2 **291/291·0/0**（**420 卡／3793 命中**）；baseline **1246/1246·权威 0·未核 0·exempt 1**；build **186 modules·exit 0**；dist **5 文件／2,912,755 B**，index **2,895,766 B**／SHA-256 `d0f3ffb10d1dc01c95a77d385e69fa50b6733d9d607f00480e64389d8ed89599`，外链 JS/CSS 0/0。⑤ 引擎/data/_scripts/基准卡 diff 0；未做浏览器/桌面自动化，不提交 dist/_export/ui-v2.zip，不推送。报告 `_work/echo-template-axis-copy.md`（gitignore，只落盘）。

- 2026-12-08：**多轴对比第一版完成 —— 多队伍 × 养成变体伤害对比**（数字助理 01:23 派发；起点 `ac16d912`，实现提交见交付回执）。① **入口**：App 顶部「多轴对比」，与「养成对比」并存；候选＝`collectRankingCandidates`（预设／自建／当前草稿），**默认只选当前草稿**，支持多选、搜索、来源筛选、全选/清空；所有选中队伍**共用同一套 `teamMatrixConfig`**（复用 `TeamMatrixConfig.vue` 与 `TEAM_COMPARE_ATTRIBUTES`＝6 个角色无关属性），每队独立生成变体、**横轴按相同变体序号对齐**；默认配置＝主C 0 链＋三把武器 1 阶定量、两副C 链数 0–6 变化 ⇒ **每队 49 变体**。② **模型**：`analysis/teamCompare.js` 的 `buildTeamCompareAsync` → `{ rows, summaries, errors }`，每行 `teamKey/teamName/source/sourceLabel/variantIndex/globalKey`（`key`=`globalKey`、队内原键留 `variantKey`）；缓存键 `rankingCacheKey(input)+配置签名` ⇒ **相同队伍＋配置第二次 0 次 simulate**；进度 `{completed,total,currentTeam}`；取消从入口到每队边界都查 `signal`，中途取消整体 reject、**不返回半成品也不写缓存**；`teamMatrix.js` 新导出 `buildTeamMatrixDetailAsync`（`{plan,baseline,rows}`），`buildTeamMatrixAsync` 变薄包装、现有行为逐字不变。③ **界面**：组合数预览＝队伍数 × 每队变体数，**>1000 条明确警告但仍可算、可随时取消**；图表复用 `TeamMatrixChart` 的 `series`，**默认当前指标 Top 10 队伍＋「显示全部」开关**，图例移到 SVG 外 `.chart-legend-bar`（`overflow-x:auto`）并扩到 10 组配色，单队伍用法输出不变；队伍汇总表＝当前实战／最高实战·循环·理想／对应最佳变体序号／相对当前提升；明细表 18 列（排名全局按当前指标）＋表头排序＋按队伍/角色筛选＋CSV（BOM+CRLF，武器 0 阶写原值 0）；≤720px 明细转卡片、汇总表横向滚动。④ **验收**：定向 **9/9**；反向 9 发各只红一条（缓存键忽略配置／序号 0 基／图表忽略 showAll／取消不真 abort／图例去 overflow-x／汇总提升算错／CSV 少列／角色筛选恒真／卡片复用桌面标记），按 `sha256` 逐字节还原后复绿；ui-v2 **280/280·0 失败·0 跳过·exit 0**（**420 卡／3793 命中**）；`baseline-run` **1246/1246·权威 0·未核 0·exempt 1·exit 0**；build **185 modules·exit 0**；dist **5 文件／2,905,073 B**，index **2,888,084 B**／SHA-256 **`72805ed7f58a8104c52c2a353167e5696cd897fc99af8bb3d0caeb1e4031bec5`**，外链 JS/CSS **0/0**、内联 2/1、远程 0。⑤ **生产引擎真跑**：两真实预设 × 默认配置 **98 行 / 0 错误**，今汐 **1,091,341.22 → 1,443,163.19**（+351,821.97，变体 #20）、赞菲 **2,319,468.84 → 3,379,754.25**（+1,060,285.40，变体 #42），基准与 `selectTimingSummary(simulateAxis(输入))` 相等。⑥ **保护面**：引擎／`data/`／`_scripts/`／基准卡对起点 **0 行**；按禁令未做浏览器/桌面自动化，不宣称真机点击、控制台或横向溢出已实测。报告 `_work/team-compare.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。

- 2026-12-08：**team-matrix 规则改造完成 —— 6 属性选 3–6 定量、其余笛卡尔积**（Wu 00:07 起逐轮确认；起点 `ae66dc7`，实现提交 **`6ce8466`**）。6 属性＝主C/1号副C/2号副C各链数与武器阶；每次一组、取消 01/11。固定链 0–6、固定阶 0–5；变化链默认 0–6 可自定义非空子集、变化阶 1/5；未自定义链最少 4 定量、自定义链最少 3、最多 6，全定量 1 行，合法最大 294 组合。新增 `teamMatrixConfig.js`／`TeamMatrixConfig.vue`，配置表显示固定/变化、定量值、链子集与组合数；图表动态宽度保持 12px 点距；排行/CSV/手机卡片显示三人六项配置；计算中禁用配置，配置变化与输入切换清旧结果。**0 阶＝引擎0阶·非完整无武器**：移除武器副词条但保留武器白值与 1 阶谐振，`getTeamView` 显示 1 阶；界面/表格/图表如实标注，CSV 保留 0，本轮不改引擎。中文别名 loadout 按引擎规则读取并防覆盖。定向 **15/15**；反向 0 阶误标 **13/15（2 红）**、别名退化 **14/15（1 红）**、固定图宽 **14/15（1 红）**，还原复绿；含配置组件与面板客户端挂载测试。ui-v2 **271/271·0 失败·0 跳过**（**420 卡／3793 命中**）；baseline **1246/1246·权威 0·未核 0·exempt 1·exit 0**；build **178 modules·exit 0**。dist **5 文件／2,878,004 B**，index **2,861,015 B**／SHA-256 **`4f0ae1a74927f026b683f79d4ee2cf0d38bba8934017dfb025a35728a9dbbf10`**，外链 JS/CSS **0/0**、内联 2/1。保护面 diff 0；按禁令未做真实浏览器/桌面自动化，不宣称真机点击、控制台或横向溢出已实测。报告 `_work/team-matrix-prototype.md` §9；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**；最终 HEAD 见交付回执。

- 2026-12-07：**team-matrix-prototype 开工 —— 当前队伍 42 种养成变体伤害排行与折线图**（数字助理 23:32 派发；实际起点 HEAD `98aae915fedebc169ab9b26045f82742ef101421`，经理确认无其他会话改 ui-v2/占用测试构建与 Git 窗口）。只改 `ui-v2` 展示/分析层及测试/文档：对当前 3 人分别枚举链 0–6 × 武器阶 1/5（每人 14、共 42），其余两人与当前轴保持；主角色写 `cardChain.value`、队友写 `mateChains[key]`，并同步 `loadout[key].chain/weapon` 防覆盖。每变体走生产 `simulateAxis` + `selectTimingSummary`，无 `axisTiming` 安全回退；同步/异步模型、SVG 42 点分组折线、排行/筛选/排序/双向定位/CSV、手机卡片与 App 顶部入口。验收定向测试＋ui-v2 全量（含 420 轴卡对拍）＋baseline-run 1246/1246＋build＋dist 大小/SHA-256/外链 JS·CSS 0/0；报告 `_work/team-matrix-prototype.md`，更新 README/WORKLOG/MEMORY，显式路径提交。**不改引擎/data/_scripts/基准卡；不提交 dist/_export/ui-v2.zip；不推送；禁用 windows-mcp/CUA/browser_*/SendKeys/窗口切换/桌面点击/Alt+F4。**

- 2026-12-07：**team-matrix-prototype 完成 —— 当前队伍 42 变体伤害排行与折线图**（实际起点 `98aae915`，实现提交 **`6039479`**）。① 新增 `analysis/teamMatrix.js`、`teamMatrixView.js`、`TeamMatrixChart.vue`、`TeamMatrixView.vue`、`teamMatrix.css`，App 顶部「养成对比」；3 人各链 0–6 × 武器阶 1/5，共 42，单人变体不改其他两人；主角色 `cardChain.value`、队友 `mateChains[key]`，同步 `loadout.chain/weapon` 防覆盖。② 生产 `simulateAxis`＋`selectTimingSummary`，六指标有限，无 timing 循环指标回退 0，`baselineDelta=实战总伤−基准`；同步/异步模型，异步每 2 条让出，入口/最终让出尊重取消。③ SVG 380px／42 点／3×14 分组、网格刻度/悬停/点击、多序列共同横域/配色/图例；排行筛选排序、表图双向可见定位、当前表格 CSV、≤720px 卡片。输入切换取消旧任务并重置筛选；图表点跨筛选恢复全部；键盘焦点可见；表格自动列宽避免全局 fixed/百分比冲突。④ 定向 **9/9**；反向 loadout **7/9（2 红）**、手机定位 **8/9（1 红）**，还原复绿；只读审查问题全部修正。⑤ ui-v2 **265/265·0 失败·0 跳过**（**420 卡／3793 命中**）；baseline **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**；build **176 modules·exit 0**。⑥ dist **5 文件／2,868,104 B**，index **2,851,115 B**／SHA-256 **`66bb08561dfece2fff272a9ddcf2aba2bb350410e7e62bae03cd302a4cc3c1d8`**，外链 JS/CSS **0/0**、内联 2/1。⑦ 引擎／data／_scripts／基准卡对起点 diff 0；按禁令未做真实浏览器/桌面自动化，不宣称真机点击、控制台或横向溢出已实测。报告 `_work/team-matrix-prototype.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**；最终 HEAD 见交付回执。

- 2026-12-07：**GitHub Pages 首次提交完成、推送阻塞**（数字助理 19:58 派发；经理确认主库文档窗口独占）。① 发布目录 `C:\002START\ww-github-pages` 初始 `git status --porcelain` **7**；仅设置本仓库身份 `shenglanT25` / `shenglanT25@users.noreply.github.com`，未改全局。② `git add .` 曾误纳入助手 `.jxai/snapshots/...`，立即仅从 Git 索引移除并 `commit --amend`；最终 HEAD **`aaf1f400f2f2b27438202697bea48f77d665823c`**，提交恰好 **7 个静态文件**（`.nojekyll`、README、192/512 PNG、index、manifest、sw），`main` 与 `origin=https://github.com/shenglanT25/wwa-simulator-pages.git` 已配置。③ `git push -u origin main` 在 `GIT_TERMINAL_PROMPT=0`／`GCM_INTERACTIVE=Never` 下 **120 秒超时、无输出、退出码 1**；宿主 `git_sync` 两次因远程跟踪分支 `gone` 拒绝代推。按派单停止继续认证尝试，**未确认推送成功**。④ 最终本地状态 `main...origin/main [gone]`，仅 `.jxai/` 未跟踪；7 个静态文件 SHA-256 已记录且未修改。报告 `C:\002START\_work\github-first-push.md`；主库仅显式提交 WORKLOG/MEMORY，未推送主库、未配置 GitHub Pages、未使用任何桌面/浏览器自动化。

- 2026-12-07：**Git 与 GitHub Pages 发布目录准备完成**（数字助理 19:51 派发；主库起点 HEAD `82dc21ee3fa0621d86ae5d8a1f73bc15bf8f9801`）。① Git `C:\002START\_tools\Git\cmd\git.exe` 实测 `git version 2.56.0.windows.4`、exit 0；用户 PATH 已含 `C:\002START\_tools\Git\cmd`，用户级与系统级 PATH 均未修改。② 新建独立仓库 `C:\002START\ww-github-pages` 并 `git init -b main`，仅有 **7 个静态文件**：`index.html`、`manifest.webmanifest`、`sw.js`、`icons/icon-192.png`、`icons/icon-512.png`、`README.md`、空 `.nojekyll`；前五件从 `ui-v2\dist` 对应路径复制，SHA-256 逐件一致，index **2,833,904 B**／`1736533feab595128907cfe5e6ad1b8422d3ed918ee83d6947c11e463fc814a4`。③ 未复制主项目源码、`_export`、`ui-v2.zip`、`_memory`、`_work`、`.jxai`、`node_modules`；发布目录**未设全局 user.name/user.email、未暂存、未 commit、未 push、未配置远程**。④ 报告 `C:\002START\_work\git-pages-setup.md`（主库 gitignore，不入发布目录）；主库仅显式提交 WORKLOG/MEMORY 文档，原有未跟踪 `_export/`、`ui-v2.zip` 未夹带。⑤ 按禁令未做浏览器/真机/GitHub Pages 在线验收。

- 2026-12-07：**PWA + GitHub Pages 完成**（数字助理 18:17 派发；起点 HEAD `2f3393dd`）。① 新增 manifest、版本化 SW、`pwa.js`/`PwaControls.vue`、Apple meta 与 System.Drawing 自绘非官方 192/512 PNG；`file://` 静默不注册，HTTPS/localhost 支持「添加到桌面」与 waiting 版本「发现新版本，立即更新」，仅用户请求更新后的 controllerchange 才刷新。② `build/pwaCacheVersion.js` 用最终 index.html SHA-256 前 12 位 stamping dist/sw.js，页面变化即产生新 SW；Vite `base:'./'`、manifest/SW 全部相对路径，导航 network-first、离线回退、静态 cache-first、activate 清旧缓存并 claim、API 不拦截。③ 新增 `.github/workflows/deploy-pages.yml`（Node 20／ui-v2 npm ci＋build／上传 dist／deploy-pages）；README 补手动根目录或 docs 与 Actions 两种发布方式。④ 验收：ui-v2 **256/256·fail 0·skipped 0**（PWA 契约 10 项；**420 张轴卡／3793 命中**）｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1·exit 0**｜build exit 0·**170 modules·1.47s**｜dist **5 文件／2,850,893 B**，index **2,833,904 B**／SHA-256 **`1736533feab595128907cfe5e6ad1b8422d3ed918ee83d6947c11e463fc814a4`**，外链 JS/CSS **0/0**、远程 src/href 0、SW 版本 `1736533feab5`。⑤ 引擎 html/data/_scripts/基准卡对起点 diff 0；按禁令未做真实浏览器/真机安装/控制台/横向溢出验收，不宣称这些已实测；未跑九闸（保护面 0 改动且派单未列）。报告 `_work/pwa-github-pages.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。

- 2026-12-07：**axis-structure-dashboard 集成 —— `parallel/axis-structure`（轴结构动态＋点击删段＋开区间删除）与 `parallel/dashboard-nav`（输出轴分析改名＋Top 命中定位返回）串行合入主库 ＋ 最终离线包重建**（数字助理 03:08 派发；主库起点 **`9678c361`**；来源 `C:\002START\ww-parallel\lane-axis-structure`（`parallel/axis-structure`，交付 **`de9baf72`**＝`85535ec` 实现＋docs）与 `C:\002START\ww-parallel\lane-dashboard-nav`（`parallel/dashboard-nav`，交付 **`67ab1f29`**），**merge-base 均 = 起点 `9678c361`** ⇒ `git fetch <路径> <分支>:refs/heads/integ/<名>` ＋ 逐笔 cherry-pick；本会话不新增 C/J）。① **提交**：`799e3db`（认领）→ **`7147e15`**（axis-structure 实现，10 文件 **+305 −15**，**0 冲突**）→ **`768ac7e`**（axis-structure docs，2 文件 +3，**唯一冲突 `WORKLOG`：认领行与 lane 完成行两行全留**）→ **`e8e6d86`**（dashboard-nav，14 文件 **+329 −28**，**冲突 `MEMORY`＋`WORKLOG`：两条 lane 记录全文保留**；`README`／`RotationView.vue`／`teamStore.js` **自动合并、逐处核过语义**）→ 末位 docs。② **按语义合并不整文件覆盖（逐字节证据）**：axis-structure 独占 7 件对 `de9baf72` **`git diff --stat` 空**；dashboard-nav 独占 9 件对 `67ab1f29` **空**；交叠 3 件两批内容俱在 —— `RotationView.vue` 同时有 `deleteSegment`／`removeStepRange` 解构与 `AxisToolbar` 的 `@remove-range`/`@delete-segment`、以及 `returnToDashboard`/`closeInspector`/`clearDashboardReturn`/`inspectHit(...,fromDashboard)`/「返回输出轴分析」按钮；`teamStore.js` 同时有 `syncAxisStructure`（`replaceRows`/`replaceAxis` 统一同步 `loopSegments`）与 `schemeVersion`（切预设/恢复/导入/换角色递增，**轴内编辑不递增**）；`README` 节点 B 两段新文案 ＋ 节点 E 改名并存。③ **口径保全**：撤回/重做 50 步与「批量删除所选」历史时机未变；`clonePlain` 8 处未动（dist 内 `structuredClone(` **0**）；时间轴三窗口、Buff 泳道、多怪、排行、同刻顺序、外观均未改；开区间删除 = 严格 `start < step < end`（1-based 轴行号，两端保留）、非法范围禁用 ＋ 表单兜底、一次 `replaceRows`、label 例「删除第 6–9 步（开区间 5–10）」；删段 = 一次 `replaceAxis`（行 ＋ `loopSegments` 同步），索引失效 fail-loud。④ **验收**：ui-v2 全量 **`tests 246 / pass 246 / fail 0 / skipped 0`**（含 **420 张轴卡／3793 条命中**，卡数动态读目录）｜`baseline-run` **1246/1246 · 权威漂移 0 · 未核漂移 0 · exempt 1 · exit 0**（7201 ms；闸0 60/420（416＋4）/296/181/288/1、文件面 480；闸1b 三处逐字；闸1c 144＝4＋140；闸2 19/19）｜`npm run build` exit 0 · **167 modules** · 1.42s · **未设 `WEAPON_WIKI_JSON`**｜dist 单文件 **2,830,103 B**／SHA-256 **`d28de63715af9c4a8bbda493e218596e40fff23f52d01da7a4cd3ea801cf99b7`** · 外链 JS/CSS **0/0** · 内联 2/1 · 远程 0 · 旧名「轴看板」0 命中。⑤ **反向自证（生产件、逐字节还原）**：A `axisStructure.js` 的 `actualRange` 去掉区间过滤 ⇒ `axisStructure` **pass 5 / fail 5**；B `dashboardNavigation.js` 去掉 `source !== 'hits'` 门槛 ⇒ **pass 5 / fail 1**；两次都按 sha256（`3e6c46cc…`／`b392ec39…`）还原后定向 **16/16** 复绿。⑥ **保护面 0 行**：`git diff --stat 9678c361 HEAD -- 鸣潮伤害模拟器.html data _scripts` **空**（含 420 张轴卡与 manifest）；跑后 `git status` 只剩两个既有未跟踪项 `_export/`、`ui-v2.zip`（未碰、未提交）。⑦ 按派单禁令**未做 Edge／桌面浏览器验收**（禁 windows-mcp／CUA／`browser_*`／SendKeys／窗口切换／桌面点击／Alt+F4）⇒ **不宣称**真机点击、控制台异常与横向溢出已实测，替代证据 = 246 条测试 ＋ 两发反向；`RotationView.vue` **221 行**（起点 216，仍超 <200 约定，本批不额外重构）；返回上下文仅在内存（刷新不保留）、开区间用步号不用秒。报告 `_work/axis-structure-dashboard-integration.md`，README「开发与验收」补集成段。**dist 不提交、未碰 `_export/`·`ui-v2.zip`、未推送**。⑧ **交付 HEAD 复跑**：Markdown-only 之后 ui-v2 仍 **246/246**、`baseline-run` **1246/1246·0/0·exempt 1**（7373 ms），读数逐项相同。**最终 HEAD `95b38f41`＋本笔 docs**（实现 `7147e15`／`e8e6d86`，docs 中间笔 `768ac7e`／`95b38f4`）。

- 2026-12-07：**parallel/axis-structure 结案 —— 轴结构动态更新、点击删除复制段、按步数开区间批量删除**（数字助理 03:00 派发；独立克隆 `C:\002START\ww-parallel\lane-axis-structure`、分支 `parallel/axis-structure`、起点 **`9678c361`**）。① 新增 `axisStructure.js`：`deriveCopySegments` 按实际剩余行派生复制段，空段消失、部分删除收缩到最小/最大时间、按实际起点稳定排序重编号，并带真实 `rowCount`；`syncAxisStructure` 在 `teamStore.replaceRows/replaceAxis` 统一同步 `axisTiming.loopSegments`，普通删除/复制/编辑/排序不留名义空段。② `AxisTimingBar` 的像素条、工具提示与新增复制段列表共用同一派生结果；点击像素条、段名或删除按钮均发当前段索引，`rotationStore.deleteSegment` 一次 `replaceAxis` 删除全部实际行与元数据，label=`删除复制段 N（X 步）`，撤一次同时恢复行与段。③ `AxisBatchBar` 新增「起始步（不含）／结束步（不含）」与「删除开区间」：当前 1-based 轴行号，严格删 `start < step < end`；非整数/越界/起≥止/无内部行禁用并提示，表单也不能绕过；一次 `replaceRows`，label 如「删除第 6–9 步（开区间 5–10）」，可撤回/重做。≤720px 两列可收缩输入、按钮独占一行。④ 新增定向 **10/10**；反向两发：派生范围改回名义完整区间 ⇒ **失败 3/10**（实际范围/收缩/像素列表），开区间改成含结束步 ⇒ **失败 2/10**（端点与一次提交/label/撤回）；还原后复绿。⑤ ui-v2 全量 **240/240·0 失败·0 跳过**（**420 张轴卡／3793 条命中**）；`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480；闸1b 逐字；闸1c 144；闸2 19/19）；build exit 0·**166 modules·1.43s·未设 WEAPON_WIKI_JSON**；dist **2,826,669 B**／SHA-256 **`d3438654d3c11927211782ab00eb1c42c2b283fd8804d29bf3d8f9042c883c1f`**·单文件·外链 JS/CSS **0/0**·内联 2/1·远程 0。⑥ 引擎／data／`_scripts`／基准卡对起点 diff 0；按禁令未做桌面/浏览器自动化，不宣称真机点击、控制台异常或真实 390px 横向溢出已实测。实现提交 **`85535ec`**；报告 `_work/lane-axis-structure.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。
- 2026-12-07：**lane-dashboard-nav 结案 —— 输出轴分析改名与 Top 命中定位返回**（独立克隆 `C:\002START\ww-parallel\lane-dashboard-nav`，分支 `parallel/dashboard-nav`，起点 HEAD `9678c361ce0701052c5cecc50f62d180a71ac3c4`）。① 「轴看板/当前轴独立看板」统一为「输出轴分析」，aria-label、页签标签与测试同步，旧文案源码/测试 0 命中。② 新增 `dashboardNavigation.js`：仅从命中页签定位时保存页签、时间范围、角色、Top 数量、Buff 搜索/选中、滚动位置与命中身份；返回强制命中页签，按 key→hitIndex→rowIndex 找回目标并保留原滚动位置。③ 返回按钮在输出轴面板，仅 `fromDashboard=true` 显示，关闭检查器不清；普通轴行、整轴分析、Buff 关联命中与韶光跳转不显示。`teamStore.schemeVersion` 在切预设/恢复/导入/换角色时递增，返回上下文随之清除，普通轴编辑不清。④ 定向 **28/28**；反向两发（放宽来源门槛／关闭检查器清返回标记）各 **失败 1/6**，还原后复绿。⑤ ui-v2 全量 **236/236·0 失败·0 跳过**（**420 张轴卡／3793 命中**）；`baseline-run` **1246/1246·权威 0·未核 0·exempt 1·exit 0**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480；闸1b 逐字；闸1c 144）；`npm run build` exit 0·**166 modules**·1.50s·未设 `WEAPON_WIKI_JSON`。⑥ dist **2,823,558 B**／SHA-256 **`04dbc42e43b8a529f5b67f4c9bd858deb9fcfa2a04fc6f98d806b0b5703dc522`**·单文件·外链 JS/CSS **0/0**·内联 2/1·远程 0·新名称 5/旧名称 0。⑦ 引擎/data/_scripts/基准卡对起点 diff 0；按禁令未做桌面／浏览器自动化，不宣称真机点击、控制台或横向溢出已实测。`RotationView.vue` 221 行（起点 216）仍超 <200 约定，未额外重构。报告 `_work/lane-dashboard-nav.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、未推送。

- 2026-12-07：**structured-clone-fix —— ui-v2 的 Vue 代理深拷贝修复**（数字助理 02:19 派发；起点 HEAD `66217842258cc51a1203ab033093969608a9a500`）。原生 `structuredClone` 拒绝 Vue 响应式 Proxy，导致输出轴历史记录/撤回/重做、复制行、段落复制偶发报 `#<Object> could not be cloned`。新增 `ui-v2/src/utils/clonePlain.js`，对项目 JSON 输入/轴行做 `JSON.parse(JSON.stringify(...))` 安全往返，剥离代理且保持 JSON 语义；替换 `teamStore` 5 处、`axisRowActions` 1 处、`rotationSegments` 2 处，共 **8 处**。输入、存档、计算口径与 UI 入口均未改。验收：新增定向 **5/5**；ui-v2 全量 **230/230·0 失败·0 跳过**（含 **420 张轴卡／3793 条命中**对拍）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480；闸1b 三处逐字；闸2 19/19）｜`npm run build` exit 0·**165 modules**·1.40s·**未设 `WEAPON_WIKI_JSON`**｜dist **2,820,128 B**／SHA-256 **`822c03edba346867edba56cd3daf50dc921f8ed2485e33c6e21c8e4fad5bbb53`**·单文件·外链 JS/CSS **0/0**·内联 2/1·远程 0·`structuredClone(` 0。反向自证：把 `clonePlain` 临时改回原生克隆 ⇒ 定向 **失败 4/5**（四条功能测试全红），逐字节还原后 **5/5**；`clonePlain` 还原 SHA-256 `460f32c9…16ed`。原版引擎／`data/`／`_scripts/` 对起点 `git diff --exit-code` = 0。按派单禁令**未做桌面／浏览器自动化验收**，不宣称真机控制台异常或横向溢出已实测。实现提交 **`4d9f39321c11c6ab8255278105316d9dbdb178e5`**；报告 `_work/structured-clone-fix.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。

- 2026-12-07：**mobile-collapse-top3 —— 手机端伤害总览默认仅显示前三项**（数字助理 01:42 派发；起点 **`31bb0ae81cc4612420a58b9aa2ead0402ec834d0`**）。截图圈选的是结果页顶部 `TopSummaryBar` 伤害汇总卡；≤720 px 默认只保留「总伤害／平均 DPS／耗时」，三窗口指标与占比条／图例收起，底部「展开更多／收起」切换；状态仅当前页面有效，不入存档。桌面端补充区仍完整显示、入口隐藏。**计算／数据／存档结构零改动**。验收：新增组件测试后 ui-v2 全量 **225/225·0 失败·0 跳过**（含 **420 张轴卡／3793 条命中**对拍）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480；闸1b 三处逐字；闸2 19/19）｜`npm run build` exit 0·**164 modules**·1.45s·**未设 `WEAPON_WIKI_JSON`**｜dist **2,820,180 B**／SHA-256 **`89cc1dc01a1b213dc13b2ed077d79f2424e29f2b0c873b8af3561279cfcf3231`**·单文件·外链 JS/CSS **0/0**·内联 2/1·远程 0。反向两发（默认改展开／删手机折叠 CSS）各 **fail 1**，还原后定向 **15/15**。按派单禁令**未做浏览器／桌面自动化验收**，不宣称真机点击、控制台异常或横向溢出已实测。报告 `_work/mobile-collapse-top3.md`；dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。

- 2026-12-07：**axis-undo 集成 —— `parallel/axis-undo`（输出轴撤回/重做 50 步历史、批量选择删除、循环复制预览与原子提交、`axisTiming.loopSegments` 结构带）合入主库 ＋ 最终离线包重建**（数字助理 01:19 派发；主库起点 **`b18cf5b6`**，来源 `C:\002START\ww-parallel\lane-axis-undo`／`parallel/axis-undo`／**`e95df4bf`**，父提交 = 主库 HEAD ⇒ `git fetch` ＋ `cherry-pick` 一笔，**唯一冲突 `_memory/WORKLOG.md`：认领行与 lane 完成行两行全留**，删标记；合并树对 lane tip 只多 1 行认领记录 ⇒ **代码逐字节相同**）。① **提交**：`6985f3c9`(认领)→**`b84d077c`**(29 文件 **+979 −109**)→末位 docs；本批**不新增 C/J**。② **键盘监听核对（派单要求）**：新增 `useAxisHistoryShortcuts.js` 只认 `Ctrl+Z`／`Ctrl+Y`／`Ctrl+Shift+Z`，门槛先排除 `metaKey/altKey/输入控件/defaultPrevented/isComposing`；`Ctrl+C` 落到 `return false`、**不 `preventDefault`**（既有 `QuickAxisBar` 的 `keydown` 在 `ctrlKey` 时也直接 return）⇒ **不拦截复制、不改系统级快捷键**；集成侧把这三点写成**常驻断言**（`axisHistory.test.js` +8 行，`Ctrl+C`／`Ctrl+Shift+C`／无 Ctrl 的 `z` 均须 `false && !prevented`，原判据未放宽）。③ **验收**：ui-v2 全量 **223/223·0 失败·0 跳过**（`node --test tests/*.test.js` 末行 `ℹ pass 223 / fail 0`）｜**420 张轴卡／3793 条命中**（动态读目录，未硬编码）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1·exit 0**（闸0 **60 角色 / 420（输出轴 416＋预设 4）/ 296 / 181 / 288 / 1**、文件面 **480**）｜`npm run build` exit 0·**164 modules**·1.43s·**未设 `WEAPON_WIKI_JSON`**｜dist 单文件 **2,819,679 B**／SHA-256 **`21ddf23715602a26e0c1fbc0f57ff8fa02cda1860e8ee7998cf803c225f66ebe`**·外链 JS/CSS **0/0**·内联 2/1·远程 `src|href|url()` **0**。④ **保护面零改动**：`git diff --stat b18cf5b6 HEAD -- 鸣潮伤害模拟器.html data _scripts` **空**（含 420 张轴卡与 manifest）⇒ 未跑 `verify-all` 九闸（被测件全未变，派单亦未列），**不宣称九闸绿**。⑤ **反向两发（逐字节还原）**：把 `Ctrl+C` 也拦 ⇒ `axisHistory` **fail 1**；摘 `replaceRows` 的 `record()` ⇒ **fail 5**（50 步历史/label/失败不入栈/清空历史/批量删除）；还原后 sha256 `3fec7fd0…`／`9954a83f…` 逐位相同、复绿 223。⑥ **未做 Edge/桌面浏览器验收**（派单禁令：禁 windows-mcp／CUA／`browser_*`／SendKeys／窗口切换／桌面点击）⇒ **不宣称**控制台异常 0、横向溢出 0；替代证据 = 组件级测试。⑦ **遗留**：`RotationView.vue` **216 行**（约定 <200，已抽 `useAxisEditActions`/`useAxisBatchSelection`/`useAxisCopyFeedback` 三个 composable，仍超 16 行，本轮不做额外重构）；`Ctrl+Y` 未扩 `Cmd`（Mac 另批）。dist 不提交、未碰 `_export/`·`ui-v2.zip`、**未推送**。报告 `_work/axis-undo-integration.md`。

- 2026-12-07：**parallel/axis-undo 结案 —— 输出轴撤回/重做、批量删除、循环复制反馈**（独立克隆 `C:\002START\ww-parallel\lane-axis-undo`、分支 `parallel/axis-undo`、基线 `b18cf5b`）。① `teamStore` 增加最多 50 步轴向历史（完整 `input` 快照＋label），`replaceRows`/`replaceAxis`/`applyAxisTiming` 成功后才入栈；循环复制改为一次原子提交，撤一次同时恢复行与时间轴；切预设、恢复/导入、换角色清空历史，失败操作不入栈；非输入焦点 `Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z`，输入框保留原生撤销。② 桌面表格与手机卡片增加批量复选框，派生小行不可选；全选/反选/Shift 区间/退出；`deleteMany` 一次 `replaceRows`，label=`批量删除 N 步`，删后聚焦最近剩余行且可撤回。③ 循环复制预览显示区间、总份数（含原段）、新增份数/行数、追加时间与复制后轴末；成功提示、首行高亮定位、提示内撤回、1.2 秒防连点；`axisTiming.loopSegments` 记录实际复制段，时间带显示启动/原循环/各复制段。④ 验收：新增定向 **17/17**；ui-v2 全量 **223/223·0 失败·0 跳过**（含 **420 张轴卡/3,793 命中**）；`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1**；build **164 modules·exit 0**，dist **2,819,679 B**／SHA-256 **`21ddf23715602a26e0c1fbc0f57ff8fa02cda1860e8ee7998cf803c225f66ebe`**·单文件·外链 JS/CSS **0/0**。⑤ 引擎/data/_scripts/基准卡零改动；dist 不提交、未碰 `_export`/`ui-v2.zip`、未推送。⑥ 按本轮禁令**未做桌面浏览器验收**，不宣称 Edge 实际点击、控制台异常与横向溢出已实测；组件级 390px/112 步慢滑契约随全量通过。报告 `_work\lane-axis-undo.md`。

- 2026-12-06：**parallel/axis-undo 开工 —— 输出轴撤回/重做、批量删除、循环复制反馈**（数字助理 23:33 派发；独立克隆 `C:\002START\ww-parallel\lane-axis-undo`、分支 `parallel/axis-undo`、基线 `b18cf5b607dc96328a18f79a602af95aecec3d53`）。只改 `ui-v2` 状态/交互/测试与文档：轴向历史最多 50 步且循环复制一次原子提交；批量选择删除一次提交并可撤回；复制预览、成功提示、临时高亮/定位、1.2 秒防连点与时间带分段标签。验收 ui-v2 全量、420 轴卡对拍、baseline-run 1246/1246、build、Edge 1280/390px、112 步慢滑；原版引擎/data/`_scripts`/基准卡零改动；不提交 dist/_export/ui-v2.zip，不推送、不合并主库。

- 2026-12-06：**parallel/axis-timing-ui 结案 —— 时间轴三窗口 UI**（独立克隆 `C:\002START\ww-parallel\lane-axis-timing-ui`、分支 `parallel/axis-timing-ui`、基线 `5221e89`）。新增 `AxisTimingBar.vue` 并接入原段落复制区；桌面/手机轴行显示倒计时、编辑转实际时间；顶栏/看板/排行兼容可选 `timingSummary` 与三 DPS；`teamStore.applyAxisTiming` 只更新 `input.axisTiming` 并重算。临时 `axisTimingView.js` 已删除，直接集成核心 lane `6b636130` 的 `axisTiming.js`／`damageWindow.js`／`rotationSegments.js`／`axisTiming.test.js`，四件 SHA-256 逐件相同；口径对齐 `outputDamage=total-startup`、无循环段 `loopStart/loopEnd/loopDps=null`、无效/空循环段安全回落。ui-v2 全量 **172/172·0 失败·0 跳过**；Edge 390×844 生产组件 `scrollWidth=390`、无横向溢出，localStorage 刷新恢复 `60s/3份/0.4s/方案名`。受保护路径零改动；未构建 dist、未碰 `_export`/`ui-v2.zip`、未推送。报告 `_work\lane-axis-timing-ui.md`。

- 2026-12-06：**parallel/axis-timing-ui 开工 —— 时间轴三窗口 UI**（数字助理 21:47 派发；独立克隆 `C:\002START\ww-parallel\lane-axis-timing-ui`、分支 `parallel/axis-timing-ui`、基线 `5221e89`）。只改 `ui-v2` 展示/状态桥接与测试：新增 `AxisTimingBar.vue`，接入现有段落复制区；轴行按 timing 显示倒计时、编辑时转回内部实际时间；顶栏/看板/排行兼容可选 `timingSummary` 与三 DPS；`teamStore.applyAxisTiming` 只更新 `input.axisTiming` 并重算。核心模型 lane 稍后提供 `axisTiming.js`，本克隆**不创建同名生产文件**，组件以 props/emits 接线、测试用 mock。验收 ui-v2 全量测试；报告 `_work\lane-axis-timing-ui.md`；显式路径提交。**不改**引擎/data/_scripts、`axisTiming.js`、`damageWindow.js`、`factorySource.js`、`buffTraceSource.js`、`useRotationWindow.js`、`BuffLaneOverlay.vue`；**不构建 dist、不碰 `_export`/`ui-v2.zip`、不推送**。

- 2026-12-06：**axis-timing-buff-sort 集成 —— 下拉拼音/属性/Cost 分组排序 ＋ 时间轴三窗口（含三 DPS）＋ Buff 全程观测（`buffWindowHistory`）＋ 桌面纵向 Buff 泳道 四批串行合入主库 ＋ 最终离线 HTML 重建**（数字助理 22:07 派发；主库起点 **`5221e89d`**；来源 `lane-dropdown-sort`/`parallel/dropdown-sort` **`dceb1299`**、`lane-axis-timing-ui`/`parallel/axis-timing-ui` **`ed28ce54`**、`lane-buff-core`/`parallel/buff-core` **`82934314`**、`lane-buff-ui`/`parallel/buff-ui` **`ce7404dd`→`d16a50cb`→`32bea925`→`c5ab39f3`**，**merge-base 四者都是 `5221e89d`**）。① **提交**：`b0da71f7`(认领)→**`b4b41054`**(dropdown-sort)→**`edcccc8c`**(axis-timing-ui)→**`53a8125d`**(buff-core)→`cde71a3`+`0e5452d`+`dc423f4d`+`1bcf7ed7`(buff-ui 四笔)→集成修复＋docs；**代码面 0 冲突**（只有 WORKLOG 每笔冲突，双方记录全留）。**补合 `ce7404dd`**：派单只列后三笔，但 `d16a50cb` 是改造它新建的 `BuffLaneOverlay.vue`/`buffLaneOverlay.css`，跳过必报错。② **受保护面零改动**：`git diff --stat 5221e89d -- 鸣潮伤害模拟器.html data _scripts ui-v2/build/equipmentTextSource.js` **空** ⇒ 排行/看板、多怪、同刻顺序、外观、武器 Wiki 快照与构建兜底、C219、`unitBasis` 实测反解、多段离界、J-71 `verifyNote` 全在。③ **集成期 6 处真缺陷（各补测试）**：**(a)** `buildBuffLanesFromRows` 返回 `{lanes,…}` 被当数组 ⇒ 泳道永不渲染（取 `.lanes`）；**(b)** 补丁在 `<script setup>` 里写 `result.duration` ⇒ 有窗口历史即 ReferenceError（`props.result.duration`）；**(c)** `offsetOf(sourceRowIdx)` 把轴行下标当展示下标 ⇒ 有派生行的轴竖线偏 **114px**（`useBuffLanes` 换 `displayIndexOfRow`）；**(d)** 泳道是表格兄弟节点、坐标含 `<thead>` ⇒ 全部竖线偏 **36.08px**（`useRotationWindow` 新增 `headerHeight` 实测，`offsetOf/offsetAtTime/totalHeight` 三处同源加上）；**(e)** `App` 裸传双参 `timerDisplay/timerToActual` 而消费方只传时间 ⇒ 倒计时永远按默认 120 秒、**用户设的实战窗口不生效且永不出现负数**（App 包 `displayTime/actualTime` 闭包当前 `axisTiming`）；**(f)** `nameSort` 的 `ELEMENT_ORDER` 写「雷/火/冰/水/风」而数据 `elem` 是「导电/热熔/冷凝/湮灭」⇒ 角色下拉只分得出「未知」（改数据真值顺序 ＋ 生产 catalog 断言）。另 `factorySource` 的 `element` 由 `CHARS[key]?.elem` 回落 `CHAR_DB[].elem`（catalog 阶段多数角色还没 `ensureChar`，否则只有 10 人有属性）。④ **口径**：`element` 只是分组数据（引擎 0 行）；泳道点击 **技能行 `openRow`／事件行 `openEvent`／`sourceRowIdx=null` 不跳**；泳道坐标原点含表头、上沿按列头 30px 让位；`<1024px` 不渲染像素列。⑤ **验收**：ui-v2 **206/206·0 失败·0 跳过**（**420 张轴卡/3,793 命中**，动态读目录）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480、闸1b 三处逐字、闸1c **144 = 人工 4 + 140**）｜`npm run build` exit 0·**153 modules·1.41s·未设 `WEAPON_WIKI_JSON`**｜dist **2,801,077 B**／SHA-256 **`575e80f9705b3ff81edca972e727ae0e78d8cc2068423b0782445d5e5849bc07`**·单文件·外链 JS/CSS **0/0**·内联 **2/1**·远程 0。⑥ **Edge 1280×900 / 390×844 共 35 项全过**（本机 Edge headless＋CDP；内嵌面板 43px 既有异常照旧）：三窗口 8 输入＋四条时间带（实战/超时/理想/循环）、**倒计时负数 −16.2…−21.8**、循环复制 **48→60 步**且总伤变、三 DPS 与排行三列可排序、角色**六属性**/武器 **A-Z**/怪物 **1C·3C·4C** 分组、泳道 **12 列**右排＋同技能同列（重叠必换子轨）、**竖线起点与来源行差 30px（＝列头高）**、列宽 144↔240（竖线 8↔14）、**点竖线跳第 13 步**、**null 来源不跳**、添加行/徽标说明/行「更多」三处浮窗在视口内、看板五页签含三窗口总览、同刻徽标与图例在、外观 8 色可保存、390px 不渲染泳道且时间轴两列、**112 步长轴（3,761,131）向上慢滑手机 3013 帧/桌面 1537 帧跳变 0**、多怪队列可切换（2 条队列项）；**控制台异常 0、横向溢出 0**。⑦ **未做/边界**：`RotationView.vue` **207 行**（约定 <200；泳道桥接已抽 `useBuffLanes.js`，余 7 行为模板包装/import/解构）；本 preview 队伍无「事件触发 Buff」⇒ `event|` 列真机画不出，**事件行跳转由 `tests/buffLaneClick.test.js` 客户端挂载守**；**未新建基准卡**（纯展示层，1246/1246 即「没动数字」）；未跑 `verify-all` 九闸（派单未列）、不提交 dist、未夹带 `_export/`·`ui-v2.zip`、**未推送**。报告 `_work\axis-timing-buff-sort-integration.md`、README 新增「节点 G/H/I」。

- 2026-12-06：**ui-three-lanes 集成 —— 三个 UI 并行批（多怪队列/转火 ＋ 同刻顺序可视化 ＋ 皮肤自定义最小版）串行合入主库 ＋ 最终离线 HTML 重建**（数字助理 19:39 派发；主库起点 **`fdc878f4`**；来源 `lane-multitarget`/`parallel/multitarget` **`0b0cc860`**、`lane-axis-order`/`parallel/axis-order` **`0e7c8d91`**、`lane-skin-theme`/`parallel/skin-theme` **`21736717`**，merge-base 均 `2fc3627`）。① **提交**：`58b8a6b`(认领)→**`4d6eff6`**(multitarget)→**`90ede49`**(axis-order)→**`91b64b1`**(skin-theme)→末位 docs；**冲突全在 MEMORY/WORKLOG**（双方记录全文保留），代码面 0 冲突（主库自 merge-base 在 ui-v2 只动过 `equipmentTextSource.js`，三 lane 都不碰）；`App.vue`/`RotationView.vue` 交叠自动合并逐处核过语义。② **受保护面零改动**：`git diff --exit-code fdc878f4 HEAD -- 鸣潮伤害模拟器.html data _scripts ui-v2/build/equipmentTextSource.js ui-v2/src/ranking ui-v2/src/analysis …` **exit 0** ⇒ 排行/看板、武器 Wiki 快照（124 条）与构建兜底、C219 恢复、unitBasis 实测反解、多段离界轴级输入、J-71 四卡 verifyNote 全在。③ **测试期望无需改**：轴卡对拍动态读 rotations 目录，420 张自动纳入（无写死 418）。④ **验收**：ui-v2 **154/154·0 失败·0 跳过**（**420 张轴卡/3,793 条命中**，多怪卡真跑队列终态）｜`baseline-run` **1246/1246·权威漂移 0·未核漂移 0·exempt 1**（闸0 60/**420（416＋4）**/296/181/288/1、文件面 480、闸1c 144=4+140）｜`npm run build` exit 0·1.35s·**未设 WEAPON_WIKI_JSON**（项目内快照兜底）｜dist **2,737,921 B**／SHA-256 **`84dee104e8e08e465446d57b7f8d66639b6efa5d284af0e55cdd9f9cca1ef54e`**·单文件·外链 JS/CSS **0/0**·内联 2/1·远程 0。⑤ **Edge 桌面 1280×900/390×844**（内嵌面板 43px 异常＋headed 失败 ⇒ 本机 Edge headless＋CDP 兜底，脚本/读数/截图 `.jxai\tmp\ui3\`）：多怪添加/编辑/删除/设首目标（按内容核交换）/转火（**#2→#3 @61.8s 轴事件**，轴末第 113 步 switchTarget）/溢出（**4760.52/3760.52 余量**）/事件 datalist（队列身份）/保存刷新恢复（3 只+HP+结果）；同刻徽标 1/7…、连接线 **2px**、轴头图例「同刻 1/3 · 按轴内顺序」、排序轻提示「已按时间排序，3 行位置变化…」；外观 8 色/晴空蓝 #7cc7ff 保存刷新恢复/恢复默认/390px 薄荷青；排行 4 候选（2 预设+1 自建+1 草稿）/搜索/来源/排序/载入、看板 **5 页签**/Top 命中跳行检查器；112 步长轴（plan_jin_60s_ref，3,761,131）桌面双向 1600 帧×4px 慢滑**跳变 0**、手机 3013 帧**真跳变 0**（唯一 2.67px 偏差在 scrollTop 钳 0 的最后一帧，实际滚动 1.33px<4px，属测量伪差，复跑两次同位置同值）；添加行/更多菜单/徽标说明浮窗两档全在视口；**控制台异常 0、横向溢出 0**。⑥ **功能口径**：多怪队列只接原版 `Mon.setQueue/setMode`（引擎 0 行），逐只 Cost/阶级是**登记字段**、计算口径仍是轴级 `harmCost/targetTier`（界面明示「计算口径（全轴共用）」＋「同步计算口径」按钮）；同刻顺序纯展示层（不改轴输入/事件/引擎排序/保存格式）；外观只存 localStorage `ww-ui-v2-accent/1`（不进方案存档）。⑦ 报告 `_work\ui-three-lanes-integration.md`（含三批「界面入口→输入→交互输出」）；README 开发与验收节补集成记录。**dist 不提交、未夹带 `_export/`·`ui-v2.zip`、未推送**。

- 2026-12-06：**fieldpos-multi 集成 —— `parallel/fieldpos-multi`（穗穗山河水境「多段离界」／C695 扩展：轴级输入从「一对起止」扩成「三对」）合入主库 ＋ 全量重生成 ＋ 九闸与两档验收**（数字助理 19:16 派发；主库起点 **`82361dad`**，来源 `C:\002START\ww-parallel\lane-fieldpos-multi`、分支 **`parallel/fieldpos-multi`**、交付 **`4f52e30`（实现）→ `549989e`（docs）**、merge-base **`2fc3627`**）。① **提交**：`eb2d5b7`(认领)→**`c1c7e12`**（实现，**5 文件 +728 −22**，**三处冲突全在生成物**：`cards\穗穗.json`／`manifest.json`／`manual-checklist.md` ⇒ 取 ours 后全量重生成）→**`000f46b`**（docs，4 文件 +30 −1，四份文档冲突 **双方记录全文保留**，lane 98 **§76→§77**、112 **§7.166→§7.167** 顺延）→**`baab121`**（全量重生成 **420 轴**，61 文件 +201 −193）→`ce271c3`（checklist 抬头）→末位 docs；本会话不新增 C/J。② **主库 maint 保全**：引擎 html **0 行**、`ui-v2` **0 行**、`data\角色-技能.js`／`data\武器-数据.js`／`_scripts\data\武器_Weapons.json`（**124 条 / 2,750,179 B**）**0 行**；**C219 恢复**（`test-engine` L5791 `dualBad`/`pendBad`）与 **`unitBasis` 实测反解**（`baseline-gen` L7800）均在 ⇒ 对 lane tip 的 diff **只有这两段 maint 内容**。③ **口径**：四个新轴级输入 `ssOut2From`·`ssOut2To`·`ssOut3From`·`ssOut3To` **默认 -1**（C416 PASS，轴级输入 **25 项**）；`SS_C2_SUSPEND` 三段 `||` **并集**、每段半开 `[起,止)`（起含止不含）、`起=-1` 短路 + `止<=起` 恒不命中 ⇒ **空段不生效**；**C695 12 组全 true**（原 8 组一字未改）；`ssFieldOutSeg2On` **8,412** ↔ `Seg2Off` **8,710**（同轴同 `ssC2Pos=1`、只差第 2 段两格，探针 `561.117552` ↔ `574.803346`）。④ **重生成**：60/296/181/288/**420 轴**；**60 卡去戳记 0 内容差异**、既有 418 轴逐字节不变、两张新卡与 lane 逐字节相同、四条 KPI 一位未动（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；`relock.mode=verified`、`oldValues=[]`；**J-71 四卡 `verifyNote` 逐字恢复**（`57eb5a6a…`/`bcf75dd2…`/`75331c07…`/`be039243…`）＋ `manifest.files` 四项 sha 同步（**481 条 mismatch 0**）。⑤ **五闸**：`test-engine` **696 全绿**｜`baseline-run` **1246/1246 · 权威漂移 0 · 未核漂移 0 · exempt 1**（闸0 60/**420（416＋4）**/296/181/288/1、**文件面 480**、闸1b 逐字、闸1c **144 = 人工 4 + 140**、闸2 19/19）｜`schema-check` **H=0 · W73（S3 72 / S4 1 / S5 0）**｜`phase-fields` **464 rules · 踩点 0**｜`migrate-fingerprint --vs-archive`（当前主库档 `_backup\datagen\post\fp-archive-datagen.json`）**4233 行 · 差异 0 · 逐位等价**。⑥ **九闸**：`verify-all --tag fieldpos-multi-final --vs-archive <当前主库档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 71.9s**；明细 `_work\verify\fieldpos-multi-final\*`；跑后只剩两个既有未跟踪项 ⇒ **受测件 0 变动**；**交付 HEAD（Markdown-only）复跑 ⇒ 9/0/0 · 72.0s**（`-head`/`-head2`/`-head3`/`-head4` 四处各一次，读数逐字相同）。⑦ **指纹 0 差异 = 条件不达（D396）**：html 0 行（`htmlSha` 同存档）＋ 四格默认 -1 ＋ `ssC2Pos` 默认 0 ⇒ 判据恒 false；且 **新卡不进指纹口径**（`migrate-fingerprint.mjs` 对 `ssFieldOut|ssOut2|ssC2Pos` **0 命中**，指纹 `AXES` 既有轴无一行设 `ssC2Pos`，全库只有 4 张 `ssFieldOut*` 卡设它）⇒ **不另拍新档**。⑧ **反向两发（逐字节还原）**：**A 摘多段判据** ⇒ `test-engine` **失败 1/696（唯一 C695；形状·源码锚/多段/重叠/段边界四组红）** ＋ `baseline-run` **1245/1246 唯一红 `ssFieldOutSeg2On`**；**B 第 2 段 `t<`→`t<=`** ⇒ `test-engine` **失败 1/696（唯一 C695；形状/重叠/段边界）**，同一现场 `baseline-run` **1246/1246 全绿**（卡面未采 `7.5` ⇒ 牙齿在断言）；两次按 `sha256 B9864092C988D5B6…` / **871,589 B** / CRLF **9,580** 还原后复绿。⑨ **两档**：受限令牌档子会话四闸＋受测件哈希见 `_work\fieldpos-multi-integration.md` §6（**EPERM 跳过 ≠ 通过**，完全访问档已真跑：`test-engine` 696 项里 `EPERM` 出现 **0** 次）。⑩ **登记 / 边界**：`DATA_APPROX` **+0 / −0**（仍 **27 / wired 13**）；**无新增 C/J**；**`ui-v2` 0 行** ⇒ 未跑 UI 测试、**未构建 dist**；边界照 lane（至多三段／每段常数／只对规则侧 buff 生效／A 口径照旧／新卡 `pending`／J-71 四卡 `verifyNote` 每轮重生成必被打回）。报告 `_work\fieldpos-multi-integration.md`、112 **§7.168**、98 **§78**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**maint 集成 —— `parallel/maint`（C219 两条被行尾 `//` 吞掉的判据恢复 ＋ `unitBasis()` 按实测反解武器谐振基座）合入主库 ＋ 全量重生成 ＋ 九闸与两档验收**（数字助理 18:54 派发；主库起点 **`6357f971`**，来源 `C:\002START\ww-parallel\lane-maint`、分支 `parallel/maint`、交付 **`994c1f0b`**、父提交 = 主库 `2fc3627`）。① **提交**：`4eaa3c3`（认领）→ **`b1b817c`**（cherry-pick，**70 文件 +551 −227**，**唯一冲突 = WORKLOG**：maint 认领行 / wiki-snapshot 完成行 / lane-maint 完成行**三行全留**、清掉删标记残留空行）→ **`227127a`**（全量重生成 418 轴，62 文件 +193 −216）→ 末位 docs；本会话不新增 C/J。② **保全主库**：`git diff 6357f97 HEAD -- ui-v2 _scripts/data 鸣潮伤害模拟器.html data` **空** ⇒ wiki-snapshot 批的 `武器_Weapons.json`（124 条）与 `equipmentTextSource.js` 兜底链一位未动；AGENTS 的两处 v602 追记按 lane 原文收录（旧事实不删）。③ **C219**：`dualBad`/`pendBad` 拆行恢复后**实跑** `双施放 0 不符 / 冻结 0 被填 / 覆盖 1342/1352` PASS；反向两发（填 `爱弥斯|e21` + 摘 `仇远|延1` 保计数 ⇒ 修好版 FAIL、被吞版 PASS；`仇远|z11` 少写声骸 ⇒ FAIL），数据按 `sha256 6e3f3dd1…` 逐字节还原。④ **4 条注入卡**：集成侧对 `6357f97` 逐字段对拍 —— `ratio`/`formulaValue`/`expect.base` 五项/`dmg`/`applied` **全同**（景燃 `1.044444444 / 1.044444444 / 1.064318035`、奥古斯塔 `1.066899751`），同角色另 6 条 unit 也同 ⇒ **10/10**；变化只有 `basis`（`cr 0.13→0.25`、新增 `defIgn 0.3/0.36`）与 `formula` 文案（手写推导 → 生成器通用式，解释改由 `basis.critTotal/defIgnTotal` 承担）。⑤ **重生成**：60/296/181/288/**418 轴**；**60 卡去戳记 0 内容差异**、**418 张 rotation 逐字节不变**、四条 KPI 一位未动（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；`relock.mode=verified`、`oldValues=[]`、REVERSE-PROOF 残留 0；★ **J-71 四卡 `verifyNote` 按原文逐字恢复**并同步 `manifest.files` 四项 sha（`57eb5a6a…/bcf75dd2…/75331c07…/be039243…`，恢复后对 HEAD 逐字节相同）；`manifest.files` 479 条、478 件与磁盘逐件相同（`manifest.json` 记自己是既定行为）。⑥ **五闸**：**696 全绿**｜**1244/1244·权威漂移 0·未核漂移 0·exempt 1**（闸0 60/**418（414＋4）**/296/181/288/1、文件面 478、闸1b 三处逐字、闸1c 144=4+140、闸2 19/19）｜**H=0·W73（S3 72/S4 1/S5 0）**｜**464 rules·踩点 0**｜指纹对**当前主库档**（`_backup\datagen\post\fp-archive-datagen.json`）**4233 行·差异 0·逐位等价**。⑦ **九闸** `verify-all --tag maint-final --vs-archive <当前主库档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 73.5s**（[SKIP] test-engine@sandbox 另档补跑）；跑后只剩两个既有未跟踪项 ⇒ 受测件 0 变动；**交付 HEAD `7fef99f8`（Markdown-only）复跑 `maint-final-head` ⇒ 9/0/0 · 72.4s，读数逐字相同**。⑧ **指纹 0 差异 = 真等价**：本批 html 0 行 + data 0 行 ⇒ 输入全同；**不另拍新档**（数字面与 datagen 档逐位相同）。⑨ **反向 3 发**（逐字节还原）：C219 两发 ＋ `unitBasis(...,null)` 只重生成 景燃/奥古斯塔 ⇒ `baseline-run` **1240/1244**（权威 1 `奥古斯塔/z21/def+0.1`、未核 3 `景燃/r1/{crit,cdm,def}`）⇒ `git checkout` 五件后 **1244/1244** 复绿。⑩ **两档 / 登记**：受限令牌档子会话 **`1b38df7d3df2d9b87b`**（`workspace-write`，**HEAD `227127a` 跑前=跑后**、未提权、无 git 写）四闸串行全 exit 0 —— **696 / FAIL 0**｜**1244/1244·权威漂移 0·未核漂移 0·exempt 1**（闸0 60/**418（414＋4）**/296/181/288/1、文件面 478、闸1c 144=4+140、`结论：✓ 全绿`）｜**`S3：H 0 ｜ W 72`·`S4：H 0 ｜ W 1`·`S5：H 0 ｜ W 0`·`结论：结构契约通过`**｜指纹 **`合计：命中 4233 行 ｜ 差异 0 行`·`逐位等价`**；受测件 **1263 件 / 38,114,538 B**：**changed 0 / missing 0 / added 0**（1263/1263 sha256 逐位相同、总字节 Δ 0；只有 `manual-checklist.md` 的 mtime 被本档 `baseline-run` 刷新 19:09:59，sha 与字节数不变）；**3 条 EPERM 子判据**（`C454` CLI 层 / `C672` ④ 旧轴 / `C678` ④ 指纹，`spawnSync …node.exe EPERM`、牙齿探针 true，**跳过 ≠ 通过**）—— **完全访问档同轮 `EPERM` 出现 0 次、三条均已真跑**；两档末行项数一致（696 / 1244 / 4233）。★ **如实记时间窗重叠**：子会话跑前 status 干净，但起闸前 19:06:26–19:06:57 父会话在回写末位文档 ⇒ 跑后 status 多出 5 个 ` M`（AGENTS/MEMORY/WORKLOG/112/98，`5 files changed, 44 insertions(+), 1 deletion(-)`），这些文档不在任何闸读入口径内、mtime 早于第一道闸产物（19:08:48），四闸期间受测件 sha256 0 变动 ⇒ 结论不受影响；子会话按规矩未回退。日志 `.jxai\tmp\maint-sandbox\`。；`DATA_APPROX` **+0 / −0**（仍 **27 / wired 13**）；**无新增 J**；`ui-v2` **0 行** ⇒ 未跑 UI 测试、**未构建 dist**；留下三条已知限制（`relockDiff` 不吃新增数字键/字符串；J-71 四卡 `verifyNote` 每轮重生成必被打回；`unitBasis` 反解依赖 `critRate>0`）。报告 `_work\maint-integration.md`、112 **§7.166**、98 **§76**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**lane-maint 结案 —— C219 行尾注释吞判据恢复（`dualBad`/`pendBad`）＋ datagen 4 条 unit 注入卡的武器谐振基座回归生成器（`unitBasis` 按实测反解）**（独立克隆 `C:\002START\ww-parallel\lane-maint`、分支 **`parallel/maint`**、基线 **`2fc3627`**；派单 18:29）。① **C219**：`c219 = o.withCast===1342 && o.actBad.length===0   // …&& o.dualBad.length===0 && o.pendBad.length===0` —— 两条判据写在行尾 `//` 注释之后（v601 casttypes 引入，与 C224 同型）⇒ 长期没真跑、`n219` 却一直打印名单。拆行恢复（判据一字未放宽）后**实跑** `双施放 0 不符 / 冻结项 0 被填 / 覆盖 1342/1352` = PASS，**数据本来合规**；反向两发（A 填 `爱弥斯|e21` 并摘 `仇远|延1` 保 withCast=1342；B `仇远|z11` 少写声骸）⇒ **修好版 FAIL、被吞版 PASS**（被吞版文案里明明写着「被填了 爱弥斯|e21=…」仍判绿），数据按 `sha256 6e3f3dd1…` 逐字节还原。`test-engine` 复扫无第三处同型写法。② **4 条注入卡**：`unitBasis()` 原来只算「角色+空面板 wpOf 副词条+突破」，漏掉 `installBare` 后**照样生效的武器谐振**（千般渡 crit 0.12/defIgnore 0.3、驭冕铸雷之权 0.072×5=0.36）⇒ 重生成必回退。**方案 = 让 unitBasis 支持谐振基座**（不采用人工推导冻结标记）：`core.mjs` 的 `hitDirect()` 补 `critRate` **读数**（引擎 0 行改动），`unitBasis(engine,cn,key,baseHit)` 改为按**本卡实测基准伤害反解** —— `cr`=实测 critRate、`cd`=由 critExp 反解、`defIgn`=由 defF 反解（**非 0 才写进卡**），差额单列「武器谐振/静态」＋`空面板下 wpOf 武器 = <名>`；反解回代对不上写 `basisNote`（fail-loud）；`unitFormula` 的 def 分支带 `i0` 并按引擎夹 0.9。**`cmpUnit` 硬闸（ratio===formulaValue + 基座五项）一位未动**。③ **重生成**：60/296/181/288/**418 轴**；58 卡只有戳记、`rotations/` 0 改动、四条 KPI **一位未动**（1,091,341/2,319,469/5,495,161/3,761,131）；**2 卡 10 条 unit 只有 basis 文案/字段变化，ratio 与 formulaValue 逐位相同**（`景燃 crit/cdm 1.044444444`、`def 1.064318035`；`奥古斯塔 def 1.066899751`）。`manifest.relock` mode=verified、reason 写清；★ `relockDiff` 只记「旧档已有数字路径」⇒ 新增 `defIgn` 与字符串 `formula` 不进 `oldValues`，逐行归因写在报告 §2.3（未改留痕工具）。★ 重生成照旧打回 4 张 J-71 rotation 卡 `verifyNote`，已按原文恢复（对 HEAD 逐字节相同）＋同步 `manifest.files` 四项 sha。④ **反向自证**：把基座反解摘掉（传 `null`）重生成 2 人 ⇒ `baseline-run` **1240/1244**，红的正是那 4 条（权威 1 + 未核 3）⇒ 还原后 **1244/1244·0/0·exempt 1**。⑤ **五闸**：`test-engine` **696 全绿**｜`baseline-run` **1244/1244**｜`schema-check` **H=0·W73（S3 72/S4 1/S5 0）**｜`phase-fields` **464 rules·踩点 0**｜指纹对基线 pre 档 **4233 行·差异 0**。**九闸** `verify-all --tag lane-maint --vs-archive .jxai\tmp\lane-maint\fp-archive-maint-pre.json` ⇒ **9 通过/0 失败/0 跳过·79.3s**（domtest 9/9）。⑥ **环境物料**：`.jxai\tmp\echo_final2.json`（从主库只读复制 73,553 B）、`node_modules` 装 `jsdom`（domtest 需要）、`_backup\v350-tq.html`（structure 基线）、基线指纹档在 `2fc3627` 临时 worktree 现生成（用完 remove）。⑦ **边界**：不改引擎（html 0 行）、不改 data（0 行）、`ui-v2` 0 行、未构建 dist、未碰 `_export/`·`ui-v2.zip`、**未推送、未合并主库**。报告 `_work\lane-maint.md`。

- 2026-12-06：**parallel/fieldpos-multi 结案 —— 穗穗山河水境「多段离界」支持（C695 扩展：轴级输入从「一对起/止」扩成「三对」）**（独立克隆 `C:\002START\ww-parallel\lane-fieldpos-multi`、分支 **`parallel/fieldpos-multi`**、基线 **`2fc3627`**；派单 18:29）。① **结的是 C695 的已知边界①**（「本批只表达**一段**离界」）：`ssC2Pos` 仍是开关（**默认 0 = 旧口径，一位不动**）；`ssOutFrom`·`ssOutTo` 保持**第 1 段**（键名/语义一字未改 ⇒ **单段输入完全兼容**），新增 **第 2/3 段** `ssOut2From`·`ssOut2To` / `ssOut3From`·`ssOut3To`（number，**默认 -1/-1** = 该段不用）。② **引擎 0 行改动**（判据仍是 `Mech.buffSuspend` 求值的那一份 `SS_C2_SUSPEND`）＋ **`ui-v2` 0 行改动**（轴级输入由 `DATA_AXIS_FIELDS` 数据驱动）。③ **判据**：每段 `起 >= 0 && t >= 起 && t < 止`（**半开、起含止不含，与 C695 逐字一致**）；三段取**并集**（逐击布尔 ⇒ 重叠不叠加/不重复扣）；**空段恒不命中**（`止=起`／`止<起`／`止=-1`／`起=-1` 四种写法都退化成「这段不存在」）。④ **为什么不用文本时段表/轴行事件**：轴级输入 `type` 契约只有 `select/int/number`（`schema-check` S5 ③），`ui-v2` 的 `CalculationSettings.vue` 对非 select 一律 `Number(...)` ⇒ 文本表读成 `NaN`；轴行事件要新增 `EVENT_KINDS` 档位，而 `suspendIf` 求值环境是**受益者自己的声明环境**（无事件状态）⇒ 还得再造跨受益者的「此刻是否在场内」状态。⑤ **C695 8 → 12 组**（新增 ⑧ 多段·两段 / ⑨ 重叠·并集 / ⑩ 空段 / ⑪ 段边界·第 3 段；原 8 组判据一字未改）；**C416 改口**（轴级输入清单 +4 并补 `def=-1`）。⑥ **卡网 +2（轴卡 418 → 420）**：`ssFieldOutSeg2On` **8,412** ↔ `ssFieldOutSeg2Off` **8,710**，两臂**同轴同 `ssC2Pos=1`**、逐行对齐、**只差第 2 段那两格** ⇒ 差异只来自 `a12@6.5`（中性面板探针 `561.117552` ↔ `574.803346`）；`ssC2Pos=0` 且两段都写 ⇒ 六行全吃（`2,276.387094`）。⑦ **五闸**：`test-engine` **696 → 696**｜`baseline-run` **1244/1244 → 1246/1246·漂移 0/0·exempt 1**（闸0 60/**420**（输出轴 416＋预设 4）/296/181/288/1、文件面 **480**）｜`schema-check` **H=0（S3 72/S4 1/S5 0）**｜`phase-fields` **464 rules·踩点 0**｜`migrate-fingerprint --vs-archive`（pre 档现拍）**4233 行·差异 0·硬失败 0**；四条 KPI 一位未动。⑧ **反向两发（文件级、逐字节还原 `B9864092…`/871,589 B/CRLF 9,580）**：A 摘掉多段判据 ⇒ `test-engine` **失败 1/696 唯一 C695**（形状/多段/重叠/边界四组红）＋ `baseline-run` **1245/1246 唯一红 `ssFieldOutSeg2On`**；B 第 2 段 `t <` → `t <=` ⇒ `test-engine` **失败 1/696 唯一 C695**（形状/重叠/边界三组红、`14 → false`；卡上未采 7.5 ⇒ 牙齿在断言）。⑨ **边界**：至多三段（再多拆轴）、每段起止只能常数、外参只能手填（默认不离界 ⇒ 仍可能高估）、`suspendIf` 只对规则侧声明的 buff 生效、**A 口径照旧**（逐击全局）、新卡 `pending` 等人工核。⑩ `DATA_APPROX` **+0/−0**（仍 **27 / wired 13**）；**无新增 J**；★ 过程如实记：`baseline-gen --chars=穗穗` 会把 `rotation/穗穗.feiC2@c1/c3` 的 `verifyNote`（J-71 人工文案）刷成默认 ⇒ 已 `git checkout --` **逐字节还原**（既有已知坑）；**未跑** verify-all/两档/domtest、**未构建 dist**、未推送。报告 `_work\lane-fieldpos-multi.md`（gitignore）、98 **§77**（集成后顺延：lane 原写 §76）、112 **§7.167**（原写 §7.166）。
- 2026-12-06：**parallel/multitarget 结案 —— Vue 多怪队列／转火＋Cost／阶级／溢出完整操作（只接原版引擎已有能力，引擎 0 行改动）**（独立克隆 `C:\002START\ww-parallel\lane-multitarget`、分支 `parallel/multitarget`、基线 HEAD `2fc3627c`；数字助理 18:29 派发）。① **接线不改口径**：`input.monsters/monMode` → 工厂 `applyTargets` 调原版唯一入口 `Mon.setQueue/setMode`（v498）；终态 `monQueueView` 只读 `res.mon`（idx/queue/switches/overs/kills/clears/misses/book），单目标结果形状不变。② **Cost/阶级计算口径 = 轴级输入 `harmCost/targetTier`（原版 v430，全轴共用）**——只读证据：`harmCostNow` 读 `axisVal('harmCost')`、阶级门一律 `axisVal('targetTier')`、引擎不读逐目标 cost/tier 进伤害 ⇒ Vue 把逐目标 Cost/危险等级做成**登记字段**（随队列保存），计算口径仍轴级驱动，面板「计算口径（全轴共用）」＋每只「同步计算口径」按钮，**未把登记冒充逐目标计算**（测试钉住）。③ **界面**：目标模式 单目标/多怪队列；队列添加/编辑/删除/设为首目标；每只来源/名称(自建必填)/Cost/危险等级/HP/等级/防御/七抗；溢出两态；「本场队列结果」只读＋「转火到此」追加 switchTarget 事件；事件编辑器目标 datalist 取队列身份；保存/刷新/导出导入/轴卡导入完整保留 monsters/monMode。④ **修同 tick 旧 props 竞态**：队列全部变更上提到 CalculationSettings 的 ref 层同步合并（子组件纯展示），加回归测试。⑤ **验收**：ui-v2 全量 **145/145·0 失败·0 跳过**（418 张/3,781 命中，多怪卡真跑队列并比对终态）｜baseline-run **1244/1244·漂移 0/0·exempt 1**｜build exit 0·单文件 **2,728,002 B**·外链 0/0｜Edge 桌面 1280×900 与 390×844 **横向溢出 0**、多怪/转火/事件联动/保存刷新全过（内嵌面板 43px 异常＋headed 失败，按上一轮兜底用本机 Edge headless＋CDP 实测，截图/OCR 留证）。⑥ **引擎/data/_scripts/基准卡 0 行改动**；手写源全 <200 行；dist 不提交、未推送、不合并主库。报告 `_work/lane-multitarget.md`。未完成项：逐目标独立 Cost/阶级进伤害需改引擎口径，超边界未做（原版即轴级共用）。
- 2026-12-06：**parallel/axis-order 开工 —— 同刻顺序可视化**（数字助理 18:29 派发；独立克隆 `C:\002START\ww-parallel\lane-axis-order`、分支 `parallel/axis-order`、基线 `2fc3627c8f96dfb50fb7c7b426398577c83e242e`）。只改 `ui-v2` 展示层与必要测试：同一秒的技能／事件／标记视觉成组并按轴内顺序编号，补说明与排序变化轻提示；保持行高、虚拟滚动、聚焦、菜单和浮窗。验收 ui-v2 全量／418 轴卡对拍／build／Edge 桌面与 390px；报告 `_work\lane-axis-order.md`；显式路径提交，不提交 dist/_export/ui-v2.zip，不推送、不合并主库。
- 2026-12-06：**parallel/axis-order 结案 —— 同刻顺序可视化**（独立克隆 `C:\002START\ww-parallel\lane-axis-order`、分支 `parallel/axis-order`、基线 `2fc3627c8f96dfb50fb7c7b426398577c83e242e`）。① 新增 `axisOrder.js`：按秒分组、手动轴行 1/N 序号、start/middle/end 连接边界；派生小行只延伸连接线不占序号。② 桌面表格与手机卡片显示同刻徽标，标题说明“同一秒内按轴内先后顺序执行”，轴头常驻图例；连接线绝对定位，不参与行高。③ `rotationStore.sortByTime()` 按原始输入统计移动行数，排序实际变化时显示轻提示；同刻相对顺序保持。④ ui-v2 全量 **142/142·0 失败·0 跳过**，含 **418 张轴卡／3,781 命中**对拍；build **133 modules·exit 0**。⑤ Edge 固定视口承载正式 dist：1280×900 与 390×844 均同刻 1/3·2/3·3/3 可识别；桌面行高 48/48/58.615px、手机 96px；横向溢出均 0；慢滑最大漂移桌面 0.333px／手机 0；最新编辑行 5→9 聚焦正常；添加行浮窗与手机更多菜单均在视口内；控制台异常 0。⑥ dist **2,715,573 B**／SHA-256 **`3944cb0b7ef3cedba7e1473f75e639321269c666b1f6236f8fd296280d9ece66`**，外链 JS/CSS 0/0；Wiki 快照仅经 `WEAPON_WIKI_JSON` 注入，未提交。⑦ 引擎／data／_scripts／基准卡／`App.vue` 对基线 `git diff --exit-code` 0；dist 不提交、未推送。报告 `_work\lane-axis-order.md`；未完成项无。

- 2026-12-06：**ui-ranking-dashboard 集成开工 —— 全轴 DPS 排行＋当前轴独立看板合入主库**（数字助理 17:45 派发；主库起点 `c3a067baf2b4834226d309453ae7556e9f26d6b8`，来源 `C:\002START\ww-parallel\lane-ui-ranking-dashboard`、分支 `parallel/ui-ranking-dashboard`、交付 `a6a2825`、隔离基线 `9020b21`）。只取四笔 feature/docs：`56c7003`、`5d04054`、`e32bec7`、`a6a2825`，跳过初始化/交接 `1f30cfe`、`7b75d17`；审核 `shared-entry.patch` 后按同等语义接入 `App.vue`。要求排行（预设轴/自建方案/当前草稿，搜索/来源筛选/排序/载入）与看板（总览/时间线/命中/Buff/效应五页签、Top 命中跳轴行）；390px 不横向溢出。验收 ui-v2 全量＋418 轴卡对拍＋baseline 1244/1244·漂移0＋正式 build＋Edge 桌面/390px；原版引擎/data/_scripts/基准卡零改动；dist 单文件交付且不提交；显式路径提交、不推送。

- 2026-12-06：**ui-ranking-dashboard 集成完成 —— 全轴 DPS 排行＋当前轴独立看板合入主库，ui-v2 137/137、418 轴卡对拍、baseline 1244/1244、Edge 桌面/390px 全通过**（数字助理 17:45 派发；主库起点 `c3a067baf2b4834226d309453ae7556e9f26d6b8`，来源 `C:\002START\ww-parallel\lane-ui-ranking-dashboard`、分支 `parallel/ui-ranking-dashboard`、交付 `a6a2825`、隔离基线 `9020b21`）。**四笔 cherry-pick**：`9d80a2d`（56c7003 排行）→`f7542eb`（5d04054 看板）→`77d9b35`（e32bec7 窄屏修复）→`f1b7954`（a6a2825 补丁/报告）→`0b04aef`（共享入口/README/记忆/集成报告），**0 冲突**；初始化/交接 `1f30cfe`、`7b75d17` 不在祖先链。审核 `shared-entry.patch` 后 `git apply --check` exit 0 并直接应用；排行预设/自建/草稿载入与看板 `inspectHit` 均接既有 store/组件。**验收**：Vue 全量 **137/137·0 失败·0 跳过**（**418 张/3,781 命中**）；`baseline-run` **1244/1244·漂移 0/0·exempt 1**；build **132 modules·exit 0**；Edge `file://` 1280×900 与 390×844 实测 4 候选（2 预设+1 自建+1 草稿）、搜索/来源/排序/载入、五页签、Top 命中跳行检查器、添加行浮窗、67 步长轴首末可达，**控制台异常 0、横向溢出 0**。**Wiki**：默认 JSON 缺失，只读检索仅找到隔离快照 `C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json`（**124 条/2,750,179 B**），仅经 `WEAPON_WIKI_JSON` 注入，未复制进 data/未提交。**dist**：`ui-v2\dist\index.html` **2,711,372 B**／SHA-256 **`70fec2f770a7f5e77b9f76b875936b6d0965b5ced59f7380611e95c1ba893bbd`**，单文件、外链 JS/CSS **0/0**。原版引擎/data/_scripts/基准卡/package/锁文件/Vite 配置对起点 `git diff --exit-code` **0**；dist 不提交、未推送。报告 `_work\ui-ranking-dashboard-integration.md`；未完成项无。

- 2026-12-06：**datagen 集成 —— 武器／专武／配装三项数据治理（DB2 84 把归档 ＋ 29 专武映射 ＋ 49 默认配装物化）合入主库，`test-engine` 696 项全绿、轴卡 418 保持、四条 KPI 一位未动**（数字助理 17:14 派发；主库起点 **`d97215f1`**，来源 `C:\002START\ww-parallel\lane-datagen`、分支 `parallel/datagen`、交付 `10f54c10`、基线 `e514a8a` = merge-base 实测）。**一笔 cherry-pick**：`299a924`（认领）→ **`e00a7c9`**（datagen，**82 文件 +5390 −1464**，**65 个冲突**）→ **`041f6f4`**（全量重生成 418 轴，62 文件 +289 −264）→ 末位 docs。**冲突语义解**：62 件生成物（60 卡 ＋ `manifest.json` ＋ `manual-checklist.md`）**取 theirs 后全量重生成** —— 主库侧差异只是 suisiui 戳记，lane 侧带着 29 映射重锁后的数值与 `manifest.relock` 两条 datagen 记录（含 134 卡 `oldValues`），取 ours 会丢整份重锁留痕；`test-engine` 文件尾单块冲突 ⇒ **C696＋C697 段与 C698/C699/C700 段三段全留**；27 条改口/隔离（5 值推导／2 计数／18 `runNoWpn`／2 fixture）自动合并；MEMORY/WORKLOG 双方记录全文保留。**语义底线**：数据四文件＋归档件与 lane 逐字节相同；**`data\角色-技能.js` 一行未动** ⇒ `castTypes` **1342/1352**、`xw1` 在；5 张 `ssXw` 轴与 J-71 四卡登记字段全在。**三项治理集成侧独立复核**：① DB2 归档 **84 条 / 42,666 B / sha256 `ab6050fe…509e07a1`**，与 `d97215f` 的 live（**扁平数组 84 把**）逐把逐键深比 = true，live 现为 `[]`（变量名保留）；② `DATA_DEFAULT_WEAPON` **33→62 键**，带 `appfeng <id>` 证据新增 **29** 条，逐条对 `official.weapon[0]` **失败 0**、**29/29** 在 `WEAPON_DB`(124) 内；③ `DATA_ECHO_CONFIG` **60 = 11 手写 ＋ 49 `autoConfig`**，boot 快照按 `buildDefaultEchoConfig` 比七字段 **49 条全 true**。**全量重生成**：60/296/181/288/**418 轴**；**`rotations/` 0 张改动**；58 张卡只有三行戳记；**四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。★ **已知限制（待判，如实记）**：`景燃` `units[2].basis.cr`＋`units[2/3/4].expect.formula/formulaValue`、`奥古斯塔` `units[4].expect.formulaValue` 共 4 条是 lane 按**武器谐振基座**人工推导（千般渡 crit 0.12／defIgnore 0.3；驭冕铸雷之权 defIgnore 0.072×5），而 `unitBasis()` 取 `installBare` 后的**空面板**基数 ⇒ 重生成必回退（实测 `baseline-run` **1240/1244**）；已按 lane 原值**逐字恢复**（只留新戳记）⇒ **1244/1244**，`cmpUnit` 硬校 `ratio === formulaValue` 兜底（fail-closed），**下次重生成必须复核这 4 条**。另 4 张 J-71 rotation 卡 `verifyNote` 同样被打回，已逐字恢复并同步 `manifest.files` 四项 sha（恢复后与 `e00a7c9` 逐字节相同）。**五闸**：`test-engine` **696**（`全部通过 (696 项)`）｜`baseline-run` **1244/1244·漂移 0/0·exempt 1**（闸0 60/**418（414＋4）**/296/181/288/1、文件面 478、闸1b 三处逐字、闸1c 144＝4＋140、闸2 19/19）｜`schema-check` **H=0·W73**｜`phase-fields` **464 rules·踩点 0**｜指纹自比 **4233·差 0**。**九闸 9/0/0 · 98.2s**（`--tag datagen-final --vs-archive` 新档）；跑后只剩两个既有未跟踪项 ⇒ **受测件 0 变动**。**指纹归因（vs suisiui 档 `fd90abc`）**：**122 段 / 1474 行 / 31 个角色** —— 恰为 **29 新映射 ＋ 心 ＋ 露帕**，**非预期 0**、29 映射无一人漏、**Σ逐行 = Δ累计**（逐段最大偏差 2.7e-9），合计 Δ累计 **6,827,601.058470812**；新档 `_backup\datagen\post\fp-archive-datagen.json`（tag `datagen`、git `e00a7c9`、2.7 MB 级、236 段/4233 行/事件 27）。**两档**：受测件 **947 件 / 25,630,392 B**：仅 `.gitignore` 内生成物 `_scripts/baseline/report/latest.json` **1 件变动**（字节数不变 181,029，只换时间戳/耗时）、**其余 946 件 0 变动**；**3 条 EPERM 子判据**（`C454` CLI 层 / `C672` ④ 旧轴 / `C678` ④ 指纹）在受限档**跳过 ≠ 通过**、**完全访问档均已真跑出读数**；**完全访问档 `test-engine` 696 真跑、无 EPERM、无跳过** ⇒ 无需补跑；两档末行项数一致（696/1244/4233）。`DATA_APPROX` **+0/−0**（27/wired 13）；**无新增 J**；`ui-v2` **0 行**；**未构建 dist、未碰 `_export/` 与 `ui-v2.zip`、未推送**。报告 `_work\datagen-integration.md`、98 §75、112 §7.165。**最终 HEAD `fe546eb`**（Markdown-only；受测件 946 件与受限档逐行相同、仅 gitignore 生成物 `latest.json` 不同）。
- 2026-12-06：**suisiui 集成 —— 穗穗【翾舞】600【芳菲信】计时（C697）合入主库，`test-engine` 693 项全绿、轴卡 413→418**（数字助理 16:52 派发；主库起点 **`aed21b5d`**，来源 `C:\002START\ww-parallel\lane-suisiui`、分支 `parallel/suisiui`、交付 `4420224e`、基线 `e514a8a`）。**逐笔 cherry-pick**：`8dc05fc`（认领）→ **`dedd6b3`**（C697，73 文件 +3011 −335）→ `5ee5531`（lane docs）→ `a76f133`（lane 报告）→ `d1fa2a2`（C224 判据恢复）→ **`fd90abc`**（全量重生成 418 轴 / 60 卡仅戳记）→ `9020b21`（checklist 抬头）。**冲突语义解**：`data\角色-技能.js` 取 ours（891 条 `castTypes`）＋ lane 的 `xw1` 并存 ⇒ **1352 条技能 / 1342 显式 castTypes**（`xw1` 不声明 = 非玩家施放）；`test-engine` 三块（C216/C224 取 lane 的 `n 1352` 并保 `withCast 1342`；**C696 段与 C697 段两段都留**；另改 C696 覆盖不变量 +`穗穗|xw1`）。**C697 四件与 lane tip 逐字节相同**；**文档撞号顺延** lane 98 §71→**§73**、112 §7.160→**§7.163**，26 §4.152 不撞，**J-132 保留（J-128 未覆盖）**。★ 集成侧抓到 lane 一处真缺陷：**C224 的 `&& o.bad…/frozenBad…` 与 `n224 = …` 被行尾 `//` 注释吞掉**（判据半年没真跑）⇒ 拆行恢复完整判据（实跑 bad/frozenBad 0，比 lane 更严）；同型写法在 **C219 也存在（v601 引入），本批只登记不改**。**五闸**：`test-engine` **693**（`全部通过 (693 项)`）｜`baseline-run` **1244/1244·0/0·exempt 1**（闸0 60/**418（414＋4）**/296/181/288/1、文件面 478、闸1b 逐字、闸1c 144＝4＋140）｜`schema-check` **H=0·W73**｜`phase-fields` **464 rules·踩点 0**｜指纹对 casttypes 档 **4233 行·差异 0·硬失败 0**。**九闸 9/0/0·61.7s**（`--tag suisiui-final --vs-archive` 新档）。**两档**：受限档子会话 `10bb1971bb79b07e60`（`workspace-write`，HEAD `9020b21` 跑前=跑后）四闸全 exit 0 —— **693**｜**1244/1244**｜**S3 H0 W72 / S4 H0 W1 / S5 H0 W0**｜指纹 **4233·差 0**；受测件 **947 件/25,552,315 B**：changed **1**（`.gitignore` 内生成物 `latest.json` 仅时间戳）、**946 件生产件 0 变动**；**无 EPERM、无跳过**。**反向三发**（逐字节还原）：A 摘到点派发 ⇒ test 失败 1（C697）＋ baseline 1241/1244（On/Stop/ReArm）｜B 清空「入仙游碧落」`set` ⇒ 失败 1 ＋ 1240/1244（4 张）｜C `tiers` 写反 ⇒ schema S5 H4。**卡网 +5（413→418）**：`ssXwOn` 3,608.217 / eff 2,152.214（`xw1` **7/13/19**）↔ `ssXwOff` eff 0；`ssXwStop` ⇒ **13/19/25**（暂停保留进度）；`ssXwExpire` 仅 **28**（34>30 丢弃）；`ssXwReArm` ⇒ **7/14/20/26**（世代票）。**四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；**未构建 dist、未碰 `_export/` 与 `ui-v2.zip`、未推送**。报告 `_work\suisiui-integration.md`、98 §74、112 §7.164。
- 2026-12-06：**parallel/suisiui 结案 —— 穗穗【翾舞】的 600【芳菲信】计时（`autoSeq` 定时派生序列 · C697）**（独立克隆 `C:\002START\ww-parallel\lane-suisiui`、分支 **`parallel/suisiui`**、基线 **`e514a8a`**；派单 16:14）。① **四个口径点全按原文**：「满 600」= **延奏那一刻消耗量 ≥600**（原文「施放时…消耗所有【芳菲信】，且根据消耗的【芳菲信】解锁效果」⇒ 按消耗量分档）；**每次【翾舞】消耗 0**，次数上限由那次档位决定（200/400/600 → 1/2/3），**不是**「每 6 秒无限跳」；首次「延奏+6」**原文没给数**（只写「飞仙演舞一定时间后」）⇒ 轴级输入 `ssXwIv` 默认 6；**「暂停」与「终止」是两件事** —— 「穗穗为队伍中登场角色时**暂停**飞仙演舞」= 保留进度（暂停段不计入时钟），「山河水境不存在时**退出【仙游碧落】状态**」= 终止，**再次延奏 = 重新起算**。② **新原语**：`DATA_STATES[x].autoSeq` + 引擎 `_seqWhen`（只在「不是登场角色」的时间上走表）/`_seqArm`/`_seqTick`（验世代票 + 场地门 + 30 秒门 + 次数门，票废整行 `continue` ⇒ 结构性无 0 伤幽灵行）；每次【翾舞】= 零伤 `xw1` 行 + `applyEffect:霜渐效应`×1（即时结算）⇒ 效应伤害是可观测落点。③ **派生行标记 `seqTick` 9 处接线**（**不能用 `auto`**：`TL.triggerBuffs` 对 `auto` 直接 `return 0`，附加就不触发任何窗口；**也不能用 `consumeTick`**：heart 的派发器会把非「心」的行判死）。④ **五闸**：`test-engine` **`失败 1 项 / 共 692`**（+C697 九组全 true；**唯一红 C680 是 lane 基线即红** —— 纯净 HEAD 树复现，根因 `ui-v2\src\rotation\RotationView.vue` 无 `card-mode-tag`）｜`baseline-run` **1244/1244·漂移 0/0·exempt 1**（轴卡 413 → **418**）｜`schema-check` **H=0·W73**（S5 + `autoSeq` 六条契约）｜`phase-fields` **464 rules·踩点 0**｜指纹 **4233 行·差异 0**（pre 档由纯净 HEAD 树现生成）。⑤ **卡网 +5**：`ssXwOn` **3,608.217/effTotal 2,152.214/7 命中（xw1 7·13·19）** ↔ `ssXwOff` **0**；`ssXwStop` **4,334.813**（xw1 后移 6 秒 = `[4,10)` 暂停量）；`ssXwExpire` **395.687（只 1 条 xw1）**；`ssXwReArm` **4,262.789/3,513.054（旧 13 作废、新 14/20/26）**；逐层边际 **395.687/717.405/1,039.122/1,360.840** 与霜渐 `f(n)` 比值逐位吻合。⑥ **登记**：`DATA_APPROX` **+0/−0**（仍 27/wired 13）、**新 J-132**（**J-128 未覆盖**）、C 号经协调 **C696 → C697**；未建模三条（【重明照影】6 秒窗无乘区读者 / 【翾舞】治疗量原文未给记 0 / ≥400 档仍静态条目）。⑦ **事故如实记**：`schema-check.mjs`（全 CRLF）被脚本重写时 LF 化（2725→0），已按原 CRLF 逐行还原、`numstat` 回 `68/0`。报告 `_work\parallel-lane-suisiui.md`。
- 2026-12-06：**casttypes 集成 —— `parallel/casttypes` 施放类型治理批次合入主库，C696 与主库 C680 修复并存后 692 项全绿**（数字助理 16:45 派发；主库起点 **`38923999`**，来源 `C:\002START\ww-parallel\lane-casttypes`、分支 `parallel/casttypes`、交付提交 **`78dd5f2`**、基线 `e514a8a`）。① **提交 / 冲突**：认领 `21cae1d` → fetch/cherry-pick **`8d42dc9`**；2 个冲突文件 `_memory\{MEMORY,WORKLOG}.md`，主库 J-71 两条记录与 lane casttypes 结案记录、本会话认领行均**全文保留**；98 lane §71 保留，集成落 **§72**，112 落 **§7.162**，无撞号。② **治理结果**：1351 条技能，既有 451 条 castTypes 一字未改，新增 **891**，治理后 **1342**；留空 7 / 待证据 2；删除/改旧值 **0/0**，去掉 castTypes 后仍有变化条目 **0**。`data\角色-技能.js` SHA-256 `3852966f…2810` / 1,027,016 B / CRLF 0。③ **C680 / C696**：J-71 的 C680 锚点维修完整保留（读 `AxisRowCard.vue` 的 `card-mode-tag`，五组判据未放宽）；lane C696 原样合入。`test-engine` **692 项全绿**，C680/C696 均 PASS，**不留 lane 的 C680 预存红**。④ **零运行时改动**：`git diff 38923999 -- 鸣潮伤害模拟器.html ui-v2` 空；引擎/ui-v2 **0 行**。数据、lane 报告、98 §71 与 lane tip 逐字节相同；test-engine 对 lane 仅多主库 C680 维修。⑤ **五闸**：`test-engine` **692**｜`baseline-run` **1239/1239·权威漂移0·未核漂移0·exempt1**（闸0 60/413（409＋4）/296/181/288/1、文件面473；闸1b 逐字；闸1c 144；闸2 19/19）｜`schema-check` **H=0·W73（S3 72/S4 1/S5 0）**｜`phase-fields` **463 rules·26 档位·44 字段·踩点0**｜指纹 **4233 行·差异0·硬失败0**。⑥ **KPI / 指纹**：四条 KPI **1,091,341 / 2,319,469 / 5,495,161 / 3,761,131** 一位未动。新档 `_backup\casttypes\post\fp-archive-casttypes.json`（tag `casttypes` / git `8d42dc9` / 2,735,884 B）与 fieldpos 档 `axes` 逐字节相同、排除 tag/at/git 后顶层差异0；0 差异是**真等价**（890/891 填值等于原回落 `[sd.type]`，维里奈 z02 无轴使用；指纹 2351 行/423 技能真实覆盖）。⑦ `DATA_APPROX` **+0/−0**（27/wired 13），无新增 J；两条待证据（丽贝卡 z31b / 露西 r11b）继续保留、不猜。按派单**未跑** verify-all／两档／domtest，**未构建** dist，**未推送**；`_export/`、`ui-v2.zip` 未夹带。报告 `_work\casttypes-integration.md`、98 **§72**、112 **§7.162**；无集成未完成项。

- 2026-12-06：**J-71 集成 —— 四卡核验销账批次合入主库＋三闸复验**（数字助理 16:26 派发；主库起点 **`dee357f`**，来源 `C:\002START\ww-parallel\lane-j71`、分支 `parallel/j71`、交付提交 **`4f5d515`**、基线 `e514a8a`）。① **提交 / 冲突**：认领 `40fa955` → fetch/cherry-pick **`657bbd8`**；唯一冲突 `_memory\WORKLOG.md`，主库 UI 深查完成记录与 lane J-71 完成记录**两条全文保留**，认领行保留；lane 112 **§7.160** 原样保留，集成落 **§7.161**，WORKLOG/MEMORY 双方记录全留。② **四卡**：对集成前仅 `verified`/`verifyNote`/`verifiedBy`/`verifiedAt`/`verifiedRef` 五类字段变化，非登记字段 **0**；四 SHA 与 manifest 逐项匹配，manifest 路径集合/counts 不变、SHA 变化恰好四卡；checklist verified **140→144**（人工 **0→4**）。③ **C680**：`RotationView.vue` 已无 `card-mode-tag`、`AxisRowCard.vue` 有；`test-engine.mjs` 仅 **+2/−1**（新增读新组件＋同一语义锚 `viewSrc→rowCardSrc`），五组判据其余部分未改，**未放宽**。④ **零运行时改动**：`git diff dee357f 657bbd8 -- 鸣潮伤害模拟器.html data ui-v2` 空；四卡数值/轴与四 KPI **1,091,341 / 2,319,469 / 5,495,161 / 3,761,131** 一位未动。⑤ **三闸**：`test-engine` **691/691**｜`baseline-run` **1239/1239·权威漂移0·未核漂移0·exempt1**（闸0 60/413（409＋4）/296/181/288/1、文件面473；闸1b 三处逐字；闸1c 144＝4＋140；闸2 19/19）｜`schema-check` **H=0·W73（S3 72/S4 1/S5 0）**，均 exit 0。⑥ 按派单**未跑** verify-all／两档／domtest，**未构建** dist，**未推送**；`_export/`、`ui-v2.zip` 未夹带。报告 `_work\j71-integration.md`；无未完成项。

- 2026-12-06：**parallel/j71 结案 —— J-71 四张基准卡人工核验与销账**（独立克隆 `C:\002START\ww-parallel\lane-j71`、分支 `parallel/j71`、基线 `e514a8a`；派单 16:14）。① **四卡全过并置 verified**：`rotation/穗穗@c1.feiC2` 1 链 `ss_c2_cdm=0`、菲比 a01 `1261.576754`；`@c3.feiC2` 3 链 `ss_c2_cdm=1`、窗 `[1,31]`、值 0.5、归属菲比、a01 `1473.963413`。`multiKill` A=75738 ⇒ `kill/switch/clear=1/1/1`、idx=1、B 首击虚湮 1 层/`10127.579854`；`multiNoKill` A=1e9 ⇒ `0/0/0`、idx=0、末击虚湮 3 层/`12221.631073`；两臂前三击相同，末击/累计差均 `2094.051220`。`clear.stacks=1` 是目标状态条目数，不是虚湮层数。② **反向两发（内存、还原逐位）**：只摘穗穗 C2 附加规则 ⇒ 3 链 C2 消失、菲比 a01 降至 `1261.576754`，其余命中/账本不变；只令 `Mon.takeSwitches` 不消费 ⇒ clear=0、末击回到 3 层/`12221.631073`。③ **C637/C638** 已分别守多怪证明缺失/改血量必报与 J-71 两臂 kill/switch/clear、层数、羽誓及摘清层反向；本次只提升人工权威状态，不改机制。④ 四卡经 `baseline-verify.mjs` 置 verified 并留三项登记；manifest 同步四 SHA；checklist verified `140→144`（人工 `0→4`）；112 **P3-3 / §7.160** 销账。⑤ **三闸**：`test-engine` **691/691**｜`baseline-run` **1239/1239·权威漂移0·未核漂移0·exempt1**（闸0 60/413（409＋4）/296/181/288/1、文件面473；闸1b `1091341`/`2319469`；闸1c 144=4＋140；闸2 19/19）｜`schema-check` **H=0·W73（S3 72/S4 1/S5 0）**；四 KPI 一位未动。⑥ **必要测试维修**：首跑 test-engine 690/691，唯一 C680 因上游把 `card-mode-tag` 从 `RotationView.vue` 抽到 `AxisRowCard.vue` 而读旧组件；改前 `git diff e514a8a -- ui-v2 _scripts/test-engine.mjs data 鸣潮伤害模拟器.html` 为 0，证明基线既有。只把同一语义锚点改读当前组件，判据/UI/机制未动，复跑 691/691。⑦ 引擎/data/ui-v2 对基线 0 改动；未跑 verify-all/两档/domtest，未构建 dist、未碰 `_export/`/`ui-v2.zip`、未推送。报告 `_work\parallel-lane-j71.md`。

- 2026-12-06：**parallel/casttypes 结案 —— castTypes 数据治理（112 号 §3.1「约 899 条未显式声明」⇒ 实测 900 条全量审计分类 · C696）**（独立克隆 `C:\002START\ww-parallel\lane-casttypes`、分支 **`parallel/casttypes`**、基线 **`e514a8a`**；派单 16:14；主仓库另一会话改 UI，本 lane 不碰）。① **分类 900 = ①确定性补齐 891 + ②明确留空 7 + ③待证据 2**；治理后显式 castTypes **1342/1351 = 99.33%**，缺失恰为那 9 条。判定 cascade（用户规则①②，10 号 §1.1 / 34 号 §1.3）：**name 前缀 302 > sname 原文前缀 247 > 动作词 169（空中/下落/闪避反击→普攻，v370 拍板）> desc 替换明文 12 > 分支默认 161**；共鸣回路无默认读原文。② **②留空 7**：v372 冻结 6（爱弥斯/琳奈/莫宁 e21 震谐响应＝状态结算无施放、吟霖 e41 纯被动、白芷 c01 空壳、露帕 e23 状态描述）＋ **坎特蕾拉 a23c**（J-117 蛰幻**协同**攻击无独立施放动作，`coop:true`，**本批新增冻结守卫**，此前 C215/C219/C224 都没守）。零伤但有真实施放的动作（60 谐1 处决 / 守岸人 r01 终末回环 / 折枝 r1 虚实境趣）**不属留空**，已按分支默认/前缀补。③ **③待证据 2（不猜，保留回落）**：**丽贝卡 z31b**「骇破响应·熔触伤害」（type 共鸣技能/mult 2358.89）、**露西 r11b**「欺骗程式·运动失能伤害」（type 共鸣解放/mult 911.83）——**无分支**（DATA_SKILL_BRANCH 无 code）、desc 仅重复行名、34 号 §1.2「数据里补的响应伤害，原作无对应行」；缺原作技能页/链原文确认有无独立施放动作 ⇒ C696 PENDING 冻结（填值即 FAIL），**不用伤害类型硬套施放类型**。④ **关键引擎事实**：`loadSkillsFor`（html L14393 白名单）**只拷 `type` 单数与 `castTypes`，不拷 `types` 复数数组**（全库 `it.types` 命中 0）⇒ `hit()` 的 `sdTypes` 恒 `[sd.type]`、缺 castTypes 回落 = `[type]`；DB 双元素 types（赞妮 e11/e12 `["共鸣技能","光噪效应"]`、卡提希娅 空01 `["普攻","风蚀效应"]`）只是 C216 TYPES8/schema 元数据，光噪/风蚀走 applyEffect 不进施放词。⑤ **唯一真分歧 维里奈 z02**「空中重击伤害」sname=重击 → 施放 **重击**/伤害 **普攻**（与椿 z1 同构），**不在任何轴卡/指纹轴**（0 实测影响），C696 精确值守；另 赞妮 e11/e12、卡提希娅 空01 双伤害类型→单施放词，填值 == 引擎现回落。⑥ **旧轴 0 漂移（真等价，非条件不达）**：`baseline-run` **1239/1239·漂移 0/0·exempt 1**（闸0 60/413（409＋4）/296/181/288/1、文件面 473、闸1b 逐字、闸1c 140、闸2 19/19），四条 KPI 一位未动（1,091,341/2,319,469/5,495,161/3,761,131）；指纹 vs e514a8a 现跑 pre 档 **4233 行·差异 0·硬失败 0**。**归因**：890/891 填值 == `[sd.type]`（有效 castTypes 逐位不变）+ 维里奈 z02 无轴使用；指纹 **2351 行/423 个技能**正是本批新填技能（真实 exercising）⇒ 0 差异是真等价不是没覆盖。**无卡重锁**（relock.oldValues 0），不跑 baseline-gen 重生成。⑦ **测试**：改口 **C215/C216/C219/C224** withCast 451→**1342**（C215 EXC 15→54，+39 本批新填逐条证据 = sname 原文前缀 24/动作词 3/desc 替换 12，**name 前缀与分支默认判据一字未改、未放宽**）；新增 **C696**（覆盖不变量 1342/1351·缺失恰 9 + **42 条精确值** + 留空 7/待证据 2 冻结 + 维里奈 z02 分歧 + **反向四发**内存）。`test-engine` **692 项**（691+C696），失败 **1 = C680 预存红**（基线 e514a8a 是主仓库 UI 提交，移除 `RotationView.vue` 的 `card-mode-tag` 源码锚 ⇒ C680 第5组 false；**改前干净树即失败 1/691**，非本批，不碰 UI 故不修，验收口径=失败数不增）。`schema-check` **H=0 W73（S3 72/S4 1/S5 0）**、`phase-fields` **463 rules·26 档位·44 字段·踩点 0** 均未新增。⑧ **反向文件级两发（生产件 data\角色-技能.js，逐字节还原）**：A 摘 维里奈 z02 补值（−23 B）⇒ test-engine **失败 6/692**（C215/C216/C219/C224 withCast 1341 + C696 exactBad + C680）；B 填 坎特蕾拉 a23c（+23 B）⇒ **失败 6**（C696 blankBad）；按 `sha256 3852966f…72810`/1,027,016 B/CRLF 0 还原 ⇒ **失败 1/692（唯一 C680）**。★ baseline/指纹对两发**不红**（填值行为中性）⇒ 牙齿在 test-engine（D205 分工，数据治理批不强求卡网红）。⑨ **落数据写法**：字节级插入（按角色键定位段、段内 `"code":"X",` 后插 `"castTypes":["值"],`），891 处 delta **+21,831 B = 各插入串字节和**，LF 15/CRLF 0 保持；verify-fill 重 parse 生产件证 name/sname/group/type/types/mult/desc/branch/键集**一字未动**、DATA_SKILL_BRANCH 0 变化。⑩ **登记/边界**：98 **§71** 新增（治理结案 + ③2 条待证据登记）；112 §3.1「待判」经 98 §71 交叉引用闭合（**不改 112** 避免撞号）；`DATA_APPROX` **+0/−0**（27/wired 13，字段治理非近似机制）；**无新增 J**；引擎 **0 行**/ui-v2 **0 行**/dist **未构建**/`_export/`·`ui-v2.zip` 未碰/**未推送**；既有 451 条 castTypes **一字未改**（安可 s11=共鸣解放、炽霞 z2=普攻 等早期批裁定与 sname/动作词表面不一致者不在本批 scope，仅记录）；**未跑** verify-all/两档/domtest（派单只列五闸、ui-v2 未动）。报告 `_work\parallel-lane-casttypes.md`（含 891 条逐技能附录）。
- 2026-12-06：**parallel/datagen 结案 —— 武器/专武/配装数据治理三项全完成（DB2 84 把归档 ＋ 29 专武映射 ＋ 49 默认配装；编号两次协调后新增 C698/C699/C700）**（独立克隆 `lane-datagen`、分支 `parallel/datagen`、基线 `e514a8a`）。① **DB2**：证明全库无计算读点（引擎仅写回登记、UI 武器源编辑器实读 `WEAPON_DB`、`stats-terms` 取而不用、历史生成器写死旧机器路径）⇒ live `DATA_WEAPON_DB2` 清空 `[]`（变量名保留、引擎 **0 行改动**），84 把载荷逐字归档 `_docs/archive/武器DB2-84把-归档.json`（sha256 `ab6050fe…509e07a1`）＋归档说明（含恢复方法）；数值 0 影响，C698 守。② **29 专武**：全部有 appfeng `official.weapon[0]` 权威证据且武器在 `WEAPON_DB`（124）内 ⇒ `DATA_DEFAULT_WEAPON` 33→62 键覆盖全 60 人（**0 缺证据、0 猜测**），C699 守。③ **49 配装**：物化 `buildDefaultEchoConfig`（`SET_BY_ELEM` 套装＋`defaultSlots` 主词条＋必要字段，副词条空=未知/默认档显式 `autoConfig:true`）⇒ `DATA_ECHO_CONFIG` 11→60，与运行时默认逐字段相同（**0 漂移、0 近似冒充实锤**），11 手写保留，C700 守。④ **唯一数值影响=29 映射**：预设 KPI 四条**一位未动**（1091341/2319469/5495161/3761131，预设两队用 11 手写角色）；官方面板基准卡 0 影响（武器本就取 appfeng）；指纹 pre↔post **122 段/31 角色**全归因（29 本人轴＋心/露帕队友行，**0 意外、Σ逐行=Δ累计 0 偏差**），post 档自比 0；基准卡 `--relock=verified` 重锁（manifest.relock 两条 datagen reason；漂移卡全属 29 角色 unit/echoPath，plan 卡 0 漂移）。⑤ **测试**：27 条引入失败逐条处置——5 值推导（C190/191/195/414/560，武器谐振进机制桶/双爆/加深，算术推导＋摘映射复位实证）/2 计数（C379 33→62、C387 11→60）/18 隔离（`runNoWpn`/`probeNNN` 计算前摘 29 映射 WEAPONS＋finally 还原，原常量一位不改逐位复绿=反向自证内置）/2 fixture 重锁（C672/C678 共用 `evcov-pre.json` 120 段 axes＋10 重录段重锁到 post 值）；另 4 张 unit 注入卡 formulaValue 按武器谐振基座独立推导（奥古斯塔 defIgnore 0.072×5=0.36、景燃 crit 0.12/defIgnore 0.3，DB 实值）。**C680 既有失败保留不动**（ui-v2 源码锚，与武器无关，禁碰 ui-v2，两态逐字相同）。⑥ **五闸**：test-engine **693 PASS/1 FAIL（C680）/共 694**｜baseline-run **1239/1239 全绿·漂移 0/0·exempt 1**（闸0/闸1b 三方逐字/闸2 反向）｜schema **结构契约通过 H=0**｜phase-fields **463 rules·踩点 0**｜指纹 **4233 行·差 0·逐位等价**。⑦ 98 §19⑤ 标记 DB2 解除；报告 `_work/parallel-lane-datagen.md`（含 27 条台账＋4 卡推导＋反向自证方法）。**不改引擎、不推送、不构建 dist、不碰 `_export/`·`ui-v2.zip`·主仓库**。
- 2026-12-06：**parallel/datagen 开工 —— 武器/专武/配装数据治理（DB2 84 把死武器归档 ＋ 29 人专武映射 ＋ 49 人默认配装）**（独立克隆 `C:\002START\ww-parallel\lane-datagen`、分支 `parallel/datagen`、基线 `e514a8a`；数字助理 16:14 派发）。① **DB2**：`DATA_WEAPON_DB2`（84 把）全库无计算读点（引擎仅 `html:18508` 写回登记、`_inline.js:5464` 同；UI 武器源编辑器 `REC_KINDS.weapon` 实读 `WEAPON_DB`；`stats-terms.mjs:45` 取而不用；test-engine/schema-check/ui-v2/baseline-gen 0 命中）⇒ 归档到 `_docs/archive/`、live 表清空保留变量名（写回登记仍有效、引擎 0 行改动）。② **29 专武**：`DATA_DEFAULT_WEAPON` 现 31 人（33 键含 xin/suo），缺 29 人**全部**有 appfeng `official.weapon[0]` 且武器都在 `WEAPON_DB`（124）内 ⇒ 按官方首发位补齐（与基准卡 `buildPanelSpec` 同源）。③ **49 配装**：`DATA_ECHO_CONFIG` 现 11 手写，缺 49 人 ⇒ **物化引擎自身默认**（`buildDefaultEchoConfig`：`SET_BY_ELEM` 套装 + `defaultSlots` 主词条 + 副词条空=未知/默认档，`autoConfig:true`），与运行时逐字段相同 ⇒ 配装侧 0 漂移；官方推荐仍只读展示（D130/97 不动）。④ **唯一数值影响 = 29 专武映射**（`wpOf` 白值/副词条/谐振）：指纹 pre 档已拍（`_backup/datagen/pre/`，4233 行）；预设 KPI（plan_jin/plan_zanfei 用 11 手写角色）预期 0 影响、官方面板基准卡 0 影响（武器本就取 appfeng），echoPath 卡与指纹受影响须逐行归因重锁。⑤ 只改数据/测试/文档，**不改引擎**；跑五闸；报告 `_work/parallel-lane-datagen.md`；不推送/不构建 dist/不碰 `_export/`·`ui-v2.zip`/不碰主仓库。
- 2026-12-06：**parallel/fieldpos 结案 —— 穗穗 C2 第三句「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果暂时失效」（C695）**（独立克隆 `C:\002START\ww-parallel\lane-fieldpos`、分支 **`parallel/fieldpos`**、基线 **`2ad660a`**；派单 09:50）。① **判定 = 能确定性建模**：缺的不是机制而是**外参**（人何时走出场地），按「缺外参 ⇒ 轴级输入 + 默认值钉死」接 —— 引擎加**一个通用原语** `buff[].suspendIf`（**逐击挂起**：唯一读口 `Mech.buffSuspend`，窗口/账本/`end` 全不动 ⇒ 回场**自然恢复**；`nowActive` 过滤与 `thisHit` 补表**两处同一份**判据），数据侧三条 C2 规则（附加 / 效应伤害 / 消耗虚湮）的 `ss_c2_cdm` 共用一份表达式 `SS_C2_SUSPEND`，轴级输入 **三个**：`ssC2Pos`（select，默认 **0 = 不判位置 = 旧口径** / 1 = 按原文判）、`ssOutFrom`·`ssOutTo`（number，默认 **-1/-1 = 不离界**，半开区间 `[起,止)`）。② **口径（待 Wu 复核）**：「不处于山河水境内」= **场地不在（含 30 秒到期/未展开）** 或 **人在离界时段**，且判据**逐击全局**（原文主语「队伍中登场角色」）；「只卡持有者自己在场上且在场内」的读法**未采用**（112 §7.158 登记，改一行表达式即可切）。③ **旧轴 0 漂移**：默认恒 false ⇒ `baseline-run` **1239/1239 · 漂移 0/0 · exempt 1**（闸0 60 / **413 轴**（输出轴 409＋预设 4）/ 296 / 181 / 288 / exempt 1、文件面 **473**）、指纹对 `2ad660a` worktree 现跑的 pre 档 **4233 行 · 差异 0 · 硬失败 0**、穗穗卡 diff **只有戳记**、四条 KPI 一位未动。④ **卡网 +2**（411 → **413**）：`ssFieldOutOn` **6,355**（raw 6,355.185）↔ `ssFieldOutOff` **6,502**（raw 6,501.559），两臂逐行对齐只差 `ssC2Pos`，t=2 那一行 **1,012.226 vs 1,158.600**（差 **146.374** = 该击 +50% 爆伤）⇒ 真闸。⑤ **C695 八组**（形状·源码锚 / 离场 / 恢复 / 刷新·场地到期·再展开 / 多角色 / 反向三发 / 旧口径 0 漂移），`test-engine` **690 → 691**；改口三条 **C416**（轴级清单 +3 并补默认值判据）、**C434**（近似清单 28 → **27**，wired 13 不变）、**C401**（下界 28 → **27**），判据未放宽。⑥ **反向三发（内存、逐项还原）**：摘三条 `suspendIf` / 摘 `Mech.buffSuspend` ⇒ 判位置臂与旧口径臂**逐位相同**；摘 `ss_c2_cdm` ⇒ 被挂起那一击**恰好等于**「压根没有这条 buff」。⑦ `DATA_APPROX` **−1**（28 → **27**，wired 13 不变）：`suisui_field` **整条移出**（与 `feixue_onfield` 同一处置），§0.2 第 22 行改划线、§9.10 改写 + 新增 **§69**。⑧ 五闸：`test-engine` **691**｜`baseline-run` **1239/1239**｜`schema-check` **H=0（S3 72 / S4 1 / S5 0）**｜`phase-fields` **463 rules·26 档位·44 字段·踩点 0**｜指纹 **4233·差 0·硬失败 0**。⑨ 边界：外参只能手填、本批只表达**一段**离界（多段需扩时段表/事件档，另批）；`suspendIf` 目前只对**规则侧声明**的 buff 生效（静态 `DATA_BUFFS` 没有读点）；同 id 单实例口径未动。报告 `_work\parallel-lane-fieldpos.md`、112 **§7.158**、98 **§69**。**未跑** verify-all／两档／domtest、**未构建** dist、未碰主仓库、未推送。
- 2026-12-06：**fieldpos 集成 —— `parallel/fieldpos`（C695 穗穗 C2 第三句「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果暂时失效」＝ buff 逐击挂起 `buff[].suspendIf` ＋ 三个轴级输入 `ssC2Pos`/`ssOutFrom`/`ssOutTo`）合入主库 ＋ 全量重生成 ＋ 两档验收；离场语义按推荐 A 口径（逐击全局判定）集成、A 口径保持不变**（数字助理 10:47 派发；主库起点 **`8bc8ef4`**，lane 分支 `parallel/fieldpos` tip **`e94c866`**（两笔：`31a2acf` C695 ＋ `e94c866` 标题去粗体），**merge-base = `2ad660a`**（主库其后一笔 `8bc8ef4` 只动 `ui-v2/build/spectroTraceSource.js`／WORKLOG／`_work/ui-final-dotowner-dist.md`）⇒ `git fetch <路径>` ＋ **逐笔 cherry-pick**；本会话为 **fieldpos 唯一集成会话**）。① **提交**：`d81fc29`(认领)→**`e9c5d56`**(C695，14 文件 **+1144 −71**，**唯一冲突 = WORKLOG**：认领行 / lane 完成行 / ui-final 行**三行全留**)→`4c5d065`(lane docs，0 冲突)→**`73dabde`**(全量重生成 **413 轴** / 60 卡仅戳记，**62 文件 +251 −1228**)→末位 docs；合并树对 lane 只多三项（WORKLOG 认领行 ＋ 主库侧既有 `ui-final-dotowner-dist.md` 与 `spectroTraceSource.js`）⇒ **C695 六文件（html/data/test-engine/baseline-gen/两张新卡）与 lane 逐字节相同**；`node --check` 两脚本 exit 0；**无 98/112 撞号**（lane 占 98 **§69** / 112 **§7.158** ⇒ 本会话落 98 **§70**、112 **§7.159**）。② **C695 是什么**：**引擎 +34 −0** —— `_mkBuff` 透传 `suspendIf`；**唯一读口 `Mech.buffSuspend(b,t,map)`（L5173）**（按受益者 `forChr[0]`→`chr`→`who` 取状态、用**受益者自己的声明环境**求值，`res`/`chain`/`mode`/`t`/`axisVal()`/`field.<场地>` 全在）；`Mech` 导出；**`nowActive`（L12151）与 `thisHit`（L12165）两处同一份判据**（`thisHit` 不许绕过）。**窗口/账本/`end`/`buffIds` 一概不动** ⇒ 回场**自然恢复**（不需要第二套状态）。**数据 +58 −31**：一份表达式 **`SS_C2_SUSPEND`**（L497）＝ `axisVal('ssC2Pos') > 0 && (!field.山河水境.open || (axisVal('ssOutFrom') >= 0 && t >= axisVal('ssOutFrom') && t < axisVal('ssOutTo')))`，三条 C2 规则（附加/效应伤害/消耗虚湮）的 `ss_c2_cdm` 各带 `suspendIf`（id/zone/value/dur/forChr/name 一字未动）；三输入 `ssC2Pos`(select,**def 0**)/`ssOutFrom`·`ssOutTo`(number,**def -1/-1**，半开 `[起,止)`)；`DATA_APPROX.suisui_field` **整条移出**（**28→27**，wired 13 不变，与 `feixue_onfield` 同处置）。`htmlSha 3F3576AE…E684`（**1,365,417 B**/CRLF 0）、`data 81003D38…2772`（**857,192 B**/CRLF **9,439**）。③ **A 口径（保持不变）**：「不处于境内」= **场地不在**（含 30 秒到期/未展开）**或** 人在离境时段；判据**逐击全局**（场上角色不在境内 ⇒ 对所有受益者都不生效，依据 = 原文主语「队伍中登场角色」）；备选「只卡持有者」未采用，切换 = 改 `SS_C2_SUSPEND` 一行（C695 ⑤ 立刻判红）。④ **终态五闸**：`test-engine` **691**（690→691 只 +C695；改口 **C416**（+3 并补 `def` 0/-1/-1）/ **C434**（28→27）/ **C401**（28→27），判据未放宽）｜`baseline-run` **1239/1239·漂移 0/0·exempt 1**（闸0 60/413（输出轴 409＋预设 4）/296/181/288/1、文件面 **473**、闸1b 三处逐字 `1091341`/`2319469`、闸1c 140、闸2 19/19）｜`schema-check` **`结论：结构契约通过` H=0·W73（S3 72 / S4 1 / S5 0）**｜`phase-fields` **463 rules·26 档位·44 字段·踩点 0**（不新增规则）｜指纹对 dotowner 档 **4233 行·差异 0**。⑤ **重生成** 60/296/181/288/**413 轴**；**62 文件 +251 −1228** = 60 卡仅戳记（`engine.git 4c5d065`/`htmlSha 3f3576ae…`）＋ manifest ＋ checklist；**60 卡去戳记 0 内容差异**、**413 轴逐字节不变**、`relock.oldValues` **0 条**、history 10 条（新条 verified/reason 非空）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。★ `manifest` 的 `+72 −1049` 主要来自 **history 滚动 10 条**把 `parallel/sf` 两条含大 `oldValues` 的旧条挤出（`baseline-gen` 既定行为，本轮**无任何数值重锁**）。⑥ **指纹归因（vs `_backup\dotowner\post\fp-archive-dotowner.json`）**：**4233 行·差异 0（登记 0/未登记 0）·硬失败 0** ⇒ **条件不达（D396）**，三条证据：① **409 张既有输出轴没有一行设置 `ssC2Pos`**（`Select-String rotations\*.json` 只命中两张新卡与 `why` 文本）⇒ 全部走 `def 0` ⇒ `suspendIf` 恒 false；② 新卡不进指纹 `AXES`（`grep ssFieldOut migrate-fingerprint.mjs` **0 命中**）；③ C695 ⑦「默认 vs 摘掉全部 `suspendIf`」两臂**逐位相同**。新档 `_backup\fieldpos\post\fp-archive-fieldpos.json`（tag **`fieldpos`**、git **`73dabde`**、**60 角色/236 段/4233 行/事件 27**、**2,735,883 B**）；★ **`axes` 与 dotowner 档逐字节相同**，排除 `tag/at/git` 后**唯一**顶层差异 = `htmlSha`；★ 与 lane post 档除 `tag/at/git` 外**完全一致**，lane pre 档 `htmlSha a96e3d2a…` 与 post 的 `axes` 逐字节相同；`_backup` gitignore ⇒ 只落盘不入库。⑦ **卡网（+2，411→413）**：`ssFieldOutOn` **6,355**（raw 6,355.185/5 命中）↔ `ssFieldOutOff` **6,502**（raw 6,501.559/5 命中），只差 `ssC2Pos`；t=2 那行 **1,012.226 vs 1,158.600**（差 **146.374** = 该击 +50% 爆伤）⇒ **真闸**（非 D205 假闸）。⑧ **九闸** `verify-all --tag fieldpos-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 61.1s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1239**·闸0 ✓·闸2 19/19｜test-engine **691**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；明细 `_work\verify\fieldpos-final\*`；跑后只剩两个既有未跟踪项 ⇒ 受测件 0 变动；**交付 HEAD `99b84a9`（docs-only）复跑 `fieldpos-final-head` ⇒ 9 通过 / 0 失败 / 0 跳过 · 61.3s**（逐项读数逐字相同、跑后只剩两个既有未跟踪项）。⑨ **受限令牌档**：子会话 **`c32f889a21f8baa868`**（`workspace-write`，**HEAD `73dabde` 跑前=跑后**、`git status` 逐字相同、未提权）串行**四闸全 exit 0** —— **691 / FAIL 0**｜**1239·漂移 0-0·exempt 1**（闸0 60/413（409＋4）/296/181/288/1、文件面 473、闸1b 逐字、闸1c 140、闸2 19 类、`结论：✓ 全绿`）｜**`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结构契约通过`**｜**4233 行·差异 0·硬失败 0·逐位等价**；受测件 **631 件 / 18,224,963 B** 的 `sha256`+`size` **changed 0 / missing 0 / added 0**（收尾 `hash-final` 与 `hash-pre` 差异 0 行）；**3 条 EPERM 子判据跳过**（`C454` CLI / `C672` ④ / `C678` ④，牙齿探针 `true`，**跳过 ≠ 通过** —— 完全访问档已真跑）；日志 `.jxai\tmp\fieldpos-sandbox\`。★ 子会话看到的 11:00–11:01 两笔「外来改动」实为**本会话反向自证 B 发**，11:01 已逐字节还原。⑩ **反向两发（合并树、逐字节还原）**：**A 引擎** `buffSuspend` 返回行→`return false;` ⇒ `test-engine` **失败 1/691 唯一 C695**（`[true,true,false,true,false,false,false,true]`）＋ `baseline-run` **1238/1239 唯一红 `ssFieldOutOn`**，按 `3F3576AE…`/1,365,417 B/CRLF 0 还原；**B 数据** `> 0`→`> 9`（恒 false）⇒ 同上两处红（形状组也红），按 `81003D38…`/857,192 B/CRLF 9,439 还原；复绿 691 ＋ 1239/1239·0-0·exempt 1 ＋ 指纹 4233·差 0。⑪ **登记/边界**：`DATA_APPROX` **−1**（28→27，wired 13 不变，`suisui_field` **整条移出**）；**无新增 J**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；lane 七条边界照旧 ＋ 集成两条（**A 口径保持不变** / 指纹 0 差异属**条件不达**）。报告 `_work\fieldpos-integration.md`、112 **§7.159**、98 **§70**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**dotowner 集成 —— `parallel/dotowner`（C694 异常效应伤害的逐角色归属账 ⇒ 穗穗 C2「造成对应异常效应伤害后」覆盖 DOT 周期跳伤；多来源/无账本保守不触发并登记）合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 09:32 派发；主库起点 **`b0ca6d87`**，lane 分支 `parallel/dotowner` tip **`88bab2cc`**，**merge-base = `0bd25ed`**（主库其后一笔 `b0ca6d8` 只加 `_work/ui-final-c2-yytake-dist.md`）⇒ `git fetch <路径>` ＋ **cherry-pick 一笔**；本会话为 **dotowner 唯一集成会话**）。① **提交**：`991a187`(认领)→**`8879b10`**(C694，7 文件 **+780 −77**，**唯一冲突 = WORKLOG**：认领行 / lane 完成行 / ui-final 行**三行全留**)→**`89c991b`**(全量重生成 **411 轴** / 60 卡仅戳记，**62 文件 +253 −253**，含 `manifest.json` 与 `manual-checklist` 抬头)→末位 docs；**C694 一字未改**（合并树对 lane 只多 `_memory/WORKLOG.md` 与 `_work/ui-final-c2-yytake-dist.md`）⇒ **C694 六文件与 lane 逐字节相同**；**无 98/112 撞号**（lane 占 98 **§67** ⇒ 本会话落 98 **§68**、112 **§7.157**）。② **C694 是什么**：**引擎 +177 −12** —— `targetState[<效应名>].own = { by, n, split }`（**非枚举**，不进 `stateSnap`/指纹行/诊断 JSON）；**三处写入口** `_effOwnNote`（附加：`stackAdd` / `_applyTargetStep` 两条 / `floorPass`）/ `_effOwnSync`（`stateTick` / `dotTicks` 层数**原地**变化）/ `_effOwnCarry`（`target.take` **部分消耗**搬账本）＋ **读口** `_effOwnOf`（`TL.dotStep` 在 `dotTicks` **之前**读）；**归属者判据** `_applyTargetStep._ownBy` = `spec.by` → **声明者**（`env.selfCN`）→ 事件施放者 → 空串（fail-closed，这一条是「卜灵的阵补的电磁」「千咲机制补的虚湮」不被记到队友头上的关键）；`pushEff(…, src, ownMap)` 第 6 参 → `noteEffDamage(…, own, ownWhy)`（同 `(效应,src)` 两笔归属不同 ⇒ **不可归属** `merge`）→ 派发器 env **`effOwner`**（DOT 读账本、其余来源 = `evChr`，与 C692 逐位一致）＋ **「归属不明」登记簿** `Mech.effOwnMiss()`（`split/none/drift/merge`，每场清零，只读旁路账）。**数据 +41 −28**：C2 效应伤害路 `if` → **`effOwner !== ''`**、`forChr` → **`{effOwner}`**；`DATA_APPROX.suisui_field` **收窄到只剩一句**（C2 第三句离场失效，条数仍 **28 / wired 13**）。`htmlSha a96e3d2a…e77d`（**1,362,193 B** / CRLF 0）、`data` `B3E28D83…D787`（**855,761 B** / CRLF **9,419**）。③ **测试 +277 −23**：**C694 十组**（单来源 DOT / 归属落施加者 / 多来源 / 无账本 / 部分消耗 / 转化 / 目标切换 / 负向·到期·刷新 / 反向 / 源码锚）＋ **C692 ③ 改判**（DOT 从「负向 0 条」改成「归施加者、当前事件角色一行都不带」）＋ C692 ① 的 `forChr`/`if`/源码锚改口，**判据未放宽**。④ **take / C693 未动（实证）**：`git diff b0ca6d8 HEAD` 里 html 的 `taken`/`noteEffConsume`/`targetTake` 增删行 **0**（take 分支只多 `_effOwnCarry` 一行搬账本）、data 的 `秧秧`/`take` 命中 **0**、test-engine 的 `add("C693", …)` 是**上下文行**；C693 十组实跑 PASS。⑤ **终态五闸**：`test-engine` **690**（689→690 只 +C694）｜`baseline-run` **1237/1237 · 漂移 0/0 · exempt 1**（闸0 60/411（输出轴 407＋预设 4）/296/181/288/1、文件面 **471**、闸1b 逐字、闸1c 140、闸2 19/19）｜`schema-check` **`结论：结构契约通过` H=0 · W73（S3 72 / S4 1，未新增）**｜`phase-fields` **463 rules（通用块 14 / 7 块）· 26 档位 · 44 字段 · 踩点 0**（不新增规则）｜指纹对 yytake 档 **4233 行 · 差异 0**。⑥ **重生成** 60/296/181/288/**411**；**62 文件 +253 −253** = 60 卡仅戳记（`engine.git 8879b10` / `htmlSha a96e3d2a…`）＋ `manifest.json` ＋ `report\manual-checklist.md`；**60 卡去戳记 0 内容差异**、**411 轴逐字节不变**、`relock.oldValues` **0 条**、`history` 10 条（新条 reason 非空）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑦ **指纹归因（vs yytake 档 = `_backup\yytake\post\fp-archive-yytake.json`）**：**4233 行 · 差异 0 · 硬失败 0** ⇒ **条件不达（D396）** —— 旧轴唯一有 DOT 的两张 `ssEffDmgOn/Off@c3`（夏空风蚀 **4 跳 × 726.771979**，事件全是**守岸人**）**没有一行**带 `ss_c2_cdm`；`effOwnMiss` 全轴 **0 条**。★ 一处**账本位移（非数字，不隐瞒）**：那两张轴 C2 窗 `[1,31]`→`[14,44]`（既有「同 id 复触发 = 后者覆盖」，C692 边界 ③），无人吃窗 ⇒ 两条闸看不见。新档 `_backup\dotowner\post\fp-archive-dotowner.json`（tag **`dotowner`**、git `89c991b`、**60 角色 / 236 段 / 4233 行 / 事件 27**、2,735,883 B）；★ **`axes` 与 yytake 档逐字节相同**，排除 `tag/at/git` 后唯一顶层差异 = **`htmlSha`** ⇒ 对既有指纹轴 **0 影响**；`_backup` gitignore ⇒ 只落盘不入库。⑧ **九闸** `verify-all --tag dotowner-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.9s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1237**·闸0 ✓·闸2 19/19｜test-engine **690**｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后只剩两个既有未跟踪项 ⇒ 受测件 0 变动；明细 `_work\verify\dotowner-final\*`；**交付 HEAD `427f613` 复跑 `dotowner-final-head` ⇒ 9 通过 / 0 失败 / 0 跳过 · 61.5s**（逐项读数逐字相同、跑后只剩两个既有未跟踪项）。⑨ **反向两发（本会话在合并树上做，逐字节还原）**：**A 引擎**摘 `stackAdd` 里唯一那行 `_effOwnNote` ⇒ `test-engine` **失败 2 项**（唯一 C692＋C694，C694 九组转 false、只源码锚仍 true），按 `sha256 A96E3D2A…E77D`/1,362,193 B/CRLF 0 逐位还原后 **690** 复绿；**B 数据** `forChr` 改回 `{evChr}` ⇒ `test-engine` **2 项** ＋ `baseline-run` **1235/1237**（红 `穗穗@c3.ssEffDmgOn`/`ssEffDmgOff` = 守岸人白吃 +50%），按 `sha256 B3E28D83…D787`/855,761 B/CRLF 9,419 还原后复绿。⑩ **受限令牌档**：子会话 **`44f81ed2bd4a9d9352`**（`workspace-write`，工作区 = 项目根，**HEAD `89c991b` 跑前=跑后**、`git status` 逐字相同）串行**四闸全 exit 0** —— **690 / FAIL 0**｜**1237·漂移 0-0·exempt 1**（闸0 60/411（407＋4）/296/181/288/1、文件面 471、闸1b 三处逐字 `1091341`/`2319469`、闸2 19 类、`结论：✓ 全绿`）｜**`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**｜指纹 **命中 4233 行·差异 0·逐位等价**；受测件 **629 件 / 18,212,094 B** 的 `sha256`+`size` **changed 0 / missing 0 / added 0**；**3 条 EPERM 子判据跳过**（`C454` CLI / `C672` ④ / `C678` ④，牙齿探针 true，**跳过 ≠ 通过** —— 完全访问档已真跑）；日志 `.jxai\tmp\dotowner-sandbox\`。⑪ **卡网 / 登记 / 边界**：**不加新卡（轴卡仍 411）** —— 正确归属在旧轴不产生数字（成对轴会两臂恒等 = D205 假闸），错误归属当场被卡网抓住 ⇒ 牙齿在 **C694 十组 ＋ C692 ③**；`DATA_APPROX` **+0/−0**（仍 **28 / wired 13**，`suisui_field` 收窄非删除）；**无新增 J**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；**下一批入口**：C2 第三句「队伍中登场角色不处于山河水境内时暂时失效」需要**位置/离场语义**。报告 `_work\dotowner-integration.md`、112 **§7.157**、98 **§68**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/dotowner 结案 —— 异常效应伤害的逐角色归属账 ⇒ 穗穗 C2「造成对应异常效应伤害后」覆盖 DOT 周期跳伤（C694）**（独立克隆 `C:\002START\ww-parallel\lane-dotowner`、分支 **`parallel/dotowner`**、基线 **`0bd25ed`**；派单 09:04）。① **账本形态**：`targetState[<效应名>].own = { by:<角色中文名>, n:<层数>, split:<bool> }` —— **非枚举**属性（不进 `stateSnap` / 指纹行 / 诊断 JSON）；`by` = 唯一施加者、`split` = 多来源、`n` = 记账时刻层数（**读侧校验** `n === stacks`，否则 fail-closed）。② **写入口三处**：`_effOwnNote`（附加：`stackAdd` / `_applyTargetStep` 的 `effect` 与非 `effect` 两条 / `floorPass`）、`_effOwnSync`（层数原地变化：`stateTick` 衰减·到期 / `dotTicks` 的 `tickDelta`·`halveOnTick`）、`_effOwnCarry`（`target.take` 部分消耗搬账本）；**读口** `_effOwnOf(ent) → {by, why}`。**归属者判据**（唯一出处，写在 `_applyTargetStep` 的 `_ownBy`）：`spec.by` → 否则**声明者**（`env.selfCN`）→ 否则事件施放者 → 都没有 = 空串（**这一条是「卜灵的阵补的电磁」「千咲机制补的虚湮」不被记到队友头上的关键**）。③ **交给消费者**：`TL.dotStep` 在 `dotTicks` **之前**读归属 ⇒ `ownMap[效应]` ⇒ `pushEff(…, "dotStep", ownMap)` ⇒ `Mech.noteEffDamage(…, own, ownWhy)`（同 `(效应,src)` 两笔归属不同 ⇒ 并成不可归属）⇒ 派发器 env **`effOwner`**（DOT 读账本、其余来源 = 本事件施放者）+ **「归属不明」登记簿** `Mech.effOwnMiss()`（`split/none/drift/merge`，每场模拟清零）。④ **数据**：C2 的效应伤害路 `if` 从 `effSrc !== 'dotStep'` 换成 **`effOwner !== ''`**、`forChr` 从 `{evChr}` 换成 **`{effOwner}`**；`DATA_APPROX.suisui_field` **收窄到只剩一句**（C2 第三句「离场暂时失效」），条数仍 **28 / wired 13**。⑤ **五闸**：`test-engine` **690**（689→690 只 +C694；C692 ③ 从「DOT 负向」**改判**为「归施加者、当前事件角色一行都不带」，①的 `forChr`/`if`/源码锚改口，判据未放宽）｜`baseline-run` **1237/1237 · 漂移 0/0 · exempt 1**（闸0 60/**411**（输出轴 407＋预设 4）/296/181/288/1、文件面 **471**、闸1b 逐字、闸1c 140、闸2 19/19）｜`schema-check` **H=0 W73（S3 72 / S4 1，未新增）**｜`phase-fields` **463 rules·26 档位·44 字段·踩点 0**（与 HEAD 同数：不新增规则）｜指纹对 pre 档（`0bd25ed` worktree 现跑、tag `dotowner-pre`）**4233 行·差异 0·硬失败 0**；新档 `_backup\dotowner\post\fp-archive-dotowner.json`（tag **`dotowner`**）。⑥ **旧轴逐行归因（15 张含穗穗的轴，pre↔post 逐字段对拍）**：唯一有 DOT 的是 `ssEffDmgOn/Off@c3`（夏空风蚀 **4 跳 × 726.771979**，每跳都发生在**守岸人**的事件里、账本**全归夏空**），两臂**没有任何一行**带 `ss_c2_cdm` ⇒ 行级 0 差；`feiC2@c1/c3` 光噪轴内 0 跳；其余 12 张无 DOT；`effOwnMiss` 在**全部旧轴** 0 条。★ 一处**账本位移（非数字）**：那两张轴的 C2 **窗** `[1,31]`→`[14,44]`（既有「同 id 复触发 = 后者覆盖」语义，C692 边界 ③），因为没有一行吃这扇窗 ⇒ 两条闸都看不见。⑦ **反向两发（逐字节还原）**：**A 引擎**摘 `stackAdd` 里唯一那行 `_effOwnNote` ⇒ `test-engine` **失败 2 项**（唯一 C694+C692）、同现场 `eff 2180.315938` **一位未动**（只丢归属不改伤害），按 `sha256 A96E3D2A…`/1,362,193 B/CRLF 0 还原后 690 复绿；**B 数据** `forChr` 改回 `{evChr}` ⇒ `test-engine` **失败 2 项** ＋ `baseline-run` **1235/1237**（红 `穗穗@c3.ssEffDmgOn`/`ssEffDmgOff` = 守岸人白吃 +50%），按 `sha256 B3E28D83…`/855,761 B/CRLF 9,419 还原后复绿。⑧ **卡网：不加新卡（轴卡仍 411）** —— 正确归属在旧轴不产生数字（成对轴会两臂恒等 = D205 假闸），错误归属当场被卡网抓住（反向 B 的两张红卡）⇒ 牙齿在 C694 十组 + C692 ③（D205④ 分工声明）。⑨ **边界（登记）**：多来源叠层 / 没有账本（`seed.targetState`、`_doBurst.remove` 重建、任何绕过 `stackAdd`/`_applyTargetStep` 的写层）⇒ **不触发并登记**（保守、不猜）；引爆/主动结算归属仍取本事件施放者；DOT 那一跳的**伤害数值**不变。⑩ 报告 `_work\parallel-lane-dotowner.md`；98 **§67** + §0.2 第 22 行 + §9.10 + §33.1 已同步；**未跑** verify-all／两档／domtest、**未构建** dist、未碰主仓库、未推送。

- 2026-12-06：**yytake 集成 —— `parallel/yytake`（C693 通用「取走 N 层」原语 ＋ 秧秧·玄翎 `e01`/`e11` 命中消耗 1 层【虚湮效应】）合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 08:27 派发；主库起点 **`7aad3041`**，lane 分支 `parallel/yytake` tip **`1520f1e7`**，**merge-base = `bd9e23d`**（主库其后 ssc2 六笔）⇒ `git fetch <路径>` ＋ 逐笔 cherry-pick；本会话为 **yytake 唯一集成会话**）。① **提交**：`6d700d9`(认领)→**`cee8fa4`**(C693，11 文件 **+1481 −6**，**6 处冲突**)→`7de2d9d`＋`bb90736`＋`a2dc277`(lane docs 三笔，**2 处冲突**：lane 自述行按 theirs 回填)→**`00875da`**(全量重生成 **411 轴** / 60 卡仅戳记，**62 文件 +265 −255**)；**跳过 lane 的 `19cd523`（戳记随实现刷新）** —— 只改三件生成件的戳记，效果被全量重生成完整覆盖。② **C693 一字未改**：五处实现区（引擎 take 分支 / 数据 `rules[12]` / `schema-check` 的 `TAKE_PHASES` / `test-engine` 的 C693 十组 / `baseline-gen` 两卡）对 lane tip 的差异行里 **take·C693·TAKE_PHASES·yyTake 命中 0 行**，`schema-check.mjs` 与 `baseline-gen.mjs` 与 lane **逐字节相同**，两张新轴卡与 lane 报告**逐字节相同**；**穗穗 C2（C692）0 行改动**。③ **引擎 +43**（`_applyTargetStep` 的 `take` 分支：`taken=min(cur,want)`、0 层不动作、不刷 `until`、不记 `_evAttach`、`Mech.noteEffConsume(…,"targetTake")` 与 `targetClear`/`burstRemove`/`burstConsume`/`convertEffectNow` **同一本账**）＋ 数据 +1 条（`afterEffects` + `skills:["e01","e11"]` + `take:1`，**数组末尾**⇒既有 12 条下标与 ICD 账不动）＋ 契约 +39（S5⑤ 四条硬错误：`on` 必须 `hit`、`phase` 必须早于 `effectConsume` 派发点、键白名单、`take` 正数且 `name` 已登记）。`htmlSha 8d155d41…389173`（1,347,636 B / CRLF 0）；`data` `sha256 5d38eb5d…0e07fd22`（854,183 B / CRLF 9,406）。④ **终态五闸**：`test-engine` **689**（688→689 只 +C693；改口 2 条 C564③ 6→5、C691 两处秧秧 `e01`→`a01`）｜`baseline-run` **1237/1237 · 漂移 0/0 · exempt 1**（闸0 60/**411**（输出轴 407＋预设 4）/296/181/288/1、文件面 **471**、闸1b 三处逐字 `1091341`/`2319469`、闸1c 140、闸2 19/19）｜`schema-check` **H=0 W73（S3 72 / S4 1，未新增）**｜`phase-fields` **463 rules·26 档位·44 字段·踩点 0**（462→463 = +本批 1 条）｜指纹对 ssc2 档 **4233 行·差异 0**。⑤ **重生成** 60/296/181/288/**411**；**既有 409 张轴逐字节不变**、**60 卡去戳记 0 内容差异**、`relock.oldValues` **0 条**、`history` 10 条（新条 reason 非空）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；新卡 `yyTakeOn` **37,379** ↔ `yyTakeOff` **36,432**（Σ逐行 946.511 = Δ累计）。⑥ **指纹 0 差异 = 条件不达（D396）**：`AXES` 里她 4 张官方轴**没有一次 `e01/e11`**；两张 c1 轴的 `e01@0/e11@1` **早于首次附加 `变1@2`** ⇒ 命中那拍 0 层、`take` 结构性 no-op（C693 ⑦ 常驻守）。新档 `_backup\yytake\post\fp-archive-yytake.json`（tag **`yytake`**、git `a2dc277`、**60 角色/236 段/4233 行/事件 27**、2,735,881 B）；★ **`axes` 与 ssc2 档逐字节相同**，顶层只差 `tag`/`at`/`git`/`htmlSha`；`_backup` gitignore ⇒ 只落盘不入库。⑦ **九闸** `verify-all --tag yytake-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 61.0s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1237**·闸0 ✓·闸2 19/19｜test-engine **689**｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只剩两个既有未跟踪项 ⇒ 受测件 0 变动；明细 `_work\verify\yytake-final\*`。⑧ **反向两发（本会话在合并树上做，逐字节还原）**：**A 引擎**摘 `noteEffConsume(…,"targetTake")` ⇒ `test-engine` **失败 1/689 唯一 C693** ＋ `baseline-run` **1236/1237 唯一 `yyTakeOn`**，还原 `sha256 8d155d41…` 逐位后复绿；**B 数据**`take:1→0` ⇒ baseline **1235/1237**（`yyTakeOn`＋`yyTakeOff`），还原 `sha256 5d38eb5d…` 逐位后复绿。⑨ `DATA_APPROX` **+0/−0**（仍 **28 / wired 13**，`suisui_field` 不动）；**无新增 J**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；⑩ **受限令牌档**：子会话 **`ecb549501cc859e5c7`**（`workspace-write`，工作区 = 项目根，**HEAD `68f8996` 跑前=跑后**、`git status --short` 逐字相同、未申请提权）串行**四闸全 exit 0** —— `test-engine` **689 / FAIL 0**（末行 `全部通过 (689 项)`）｜`baseline-run` **1237/1237 · 漂移 0/0 · exempt 1**（闸0 `60 / 411（输出轴 407 ＋ 预设 4）/ 296 / 181 / 288 / 1`、文件面 471；闸1b 三处逐字；闸1c 140；闸2 19 类；`结论：✓ 全绿`）｜`schema-check` **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**｜指纹 **`命中 4233 行 ｜ 差异 0 行`、`结论：逐位等价`**；受测件 **629 件 / 18,174,006 B** 的 `sha256`+`size` **changed 0 / missing 0 / added 0**；**3 条 EPERM 子判据跳过**（`C454` CLI 层 / `C672` ④ 旧轴 / `C678` ④ 指纹，牙齿探针均为 `true`，**跳过 ≠ 通过** —— 完全访问档已真跑）；副作用仅闸2 重写 `.gitignore` 内的 `latest.json`（已排除在受测件外）；日志 `.jxai\tmp\yytake-sandbox\`。报告 `_work\yytake-integration.md`、112 **§7.156**、98 **§66**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**ssc2 集成 —— `parallel/ssc2`（C692 穗穗 C2 的两个触发源「造成对应异常效应伤害」＋「消耗【虚湮效应】层数」→ 触发者暴击伤害 +50%/30 秒）合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 07:41 派发；主库起点 **`802f341b`**，lane 六笔、merge-base **`bd9e23d`**（主库其后一笔 `802f341` 只动 `ui-v2`/WORKLOG）⇒ `git fetch <路径>` ＋ 逐笔 cherry-pick，跳过只加 WORKLOG 的认领笔；本会话为 **ssc2 唯一集成会话**）。① **提交**：`209dc60`(认领)→**`e593aba`**(C692，4 文件 **+425 −35**，**0 冲突**)→**`0ec4f5e`**(lane docs，2 文件 +3 −0，**1 冲突 = WORKLOG**：认领行 / ui-ssvoid-dist 行 / lane 完成行**三行全留**，另清掉冲突标记)→`9cd89a2`+`8ed7a44`+`92d7f38`(lane 报告三笔)→**`b539276`**(全量重生成 **409 轴** / 60 卡仅戳记，**61 文件 +252 −252**)→`8a9ed31`(checklist 抬头，引擎 `92d7f38`)；合并树对 lane 只多**主库侧既有 5 项**（WORKLOG 认领行 ＋ `802f341` 的 `ui-v2` 三文件与 `_work/ui-ssvoid-dist.md`），**C692 四文件与 `MEMORY`、lane 报告逐字节相同**；`node --check` 两脚本 exit 0；**无 98/112 撞号**（lane 已占 98 **§64**，主库此前最高 §63 ⇒ 本会话落 **§65**；112 落 **§7.155**）。② **C692 一字未改**：**引擎 +22 −7**（本批唯一引擎改动）—— `pushEff(dmg,details,t,chr,src)` 第 5 参 `src`（缺省 `"pushEff"`，**只有 `TL.dotStep` 记账点传 `"dotStep"`**，其余 9 个调用点一字未动）＋ `_noteEffDamage` 归并键带 `src` ＋ `Mech.effectDamage` env 的 `effSrc` ＋ `_fn` 声明；`htmlSha f8d5d204…30fa4fab`（1,343,660 B / CRLF 0）。数据 +2 条规则（`effectDamage` / `effectConsume`），与「附加」那条**同一个 `ss_c2_cdm`**（cdm/0.50/30s/`scope:"team"`/`chainMin:2`/`anyChr`，name 逐字同）、归属 `["{evChr}"]`/`["{consumeBy}"]`、**都不标 `thisHit`**；轴级输入 `ssC2Src`（select，def **1**）。**归属取舍**：只认有归属的那一半（`effSrc !== 'dotStep'`），DOT 周期跳伤无逐角色归属账（98 §33.1）⇒ 仍**低估**；**C690 的「上限 +3」口径一字未改**（不看 `src`）。③ **终态五闸**：`test-engine` **688**（687→688 只 +C692；改口 5 条 C416 +`ssC2Src`／C687 `nRules 6→8`／C690 ①·C691 ① **改按 buff id 认并计总数**，判据未放宽）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**（闸0 60/**409**（输出轴 405＋预设 4）/296/181/288/1、文件面 469、闸1b 三处逐字、闸1c 140、闸2 19/19）｜`schema-check` **H=0 W73（S3 72 / S4 1，未新增）**｜`phase-fields` **462 rules·26 档位·44 字段·踩点 0**｜指纹对 ssvoid 档 **4233 行·差异 0**。④ **重生成** 60/296/181/288/**409**；**61 文件 +252 −252** = 60 卡仅戳记 ＋ `manifest.json`；**409 轴逐字节不变**、**60 卡去戳记 0 内容差异**、`relock.oldValues` **0 条**、`history` 10 条（新条 reason 非空，`--reason=` 等号形式**一次到位**，无 ssvoid 那次空格事故）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；`manual-checklist` 抬头随之刷新（`8a9ed31`）。⑤ **指纹 0 差异 = 条件不达（D396）**：① 附加即结算那一拍两路**同拍同 id 同值同受益人**（幂等）② DOT 跳伤被 `effSrc` 判据挡掉（C692 ③ 反向臂：摘掉即把爆伤发给当前事件角色）③ 消耗虚湮路**无消费者**（§63 三条事实照旧）。新档 `_backup\ssc2\post\fp-archive-ssc2.json`（tag **`ssc2`**、git `b539276`、htmlSha `f8d5d204…`、**60 角色/236 段/4233 行/事件 27**、2,735,879 B）；★ **`axes` 与 ssvoid 档逐字节相同**（`sa["axes"]==sb["axes"]` ⇒ True），唯一顶层差异 = **`htmlSha`**（本批引擎 +22 −7）⇒ 对既有指纹轴 **0 影响**；`_backup` gitignore ⇒ 只落盘不入库。⑥ **九闸** `verify-all --tag ssc2-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.9s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1235**·闸0 ✓·闸2 19/19｜test-engine **688**｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后只多 `manual-checklist` 抬头 ⇒ 提交 `8a9ed31` 后受测件 0 变动；明细 `_work\verify\ssc2-final\*`；**交付 HEAD `5075e8b` 复跑 `ssc2-final-head` ⇒ 9/0/0 · 60.8s**（逐项读数逐字相同、跑后只剩两个既有未跟踪项）。⑦ **受限令牌档**：子会话 **`81eb8f14492b216a03`**（`workspace-write`，工作区 = 项目根，**HEAD `5075e8b` 跑前=跑后**、tracked 变更集为空）串行**四闸全 exit 0** —— **688 / FAIL 0**｜**1235·漂移 0-0·exempt 1**（闸0 60/409（输出轴 405＋预设 4）/296/181/288/1、文件面 469；闸1b 三处逐字；`结论：✓ 全绿`）｜**`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`**｜指纹 **4233 行·差异 0·逐位等价**；受测件 **627 件 / 18,124,624 B** 的 `sha256`+`size` **changed 0 / missing 0 / added 0**；**3 条 EPERM 子判据跳过**（`C454` CLI 层 / `C672` ④ 旧轴 / `C678` ④ 指纹，牙齿探针均为 true，**跳过 ≠ 通过**，完全访问档已真跑）；副作用仅闸2 重写 `.gitignore` 内的 `latest.json`（已排除在受测件外）。⑧ **卡网：不加轴（轴卡仍 409）** —— `ssC2Src=1/0` 在每张既有轴上逐位相同 ⇒ 成对轴 = **D205 假闸**；判据全落 **C692 十组**（效应伤害路「摘掉附加规则」隔离、消耗路生产原语 `write.targetClear`）。⑨ `DATA_APPROX` **+0/−0**（仍 **28 / wired 13**，`suisui_field` **再收窄**为「C2 第三句离场失效 ＋ DOT 归属」，非删除）；**无新增 J**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；报告 `_work\ssc2-integration.md`、112 **§7.155**、98 **§65**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/ssc2 结案 —— 穗穗 C2（`mingzuo[1]`）的两个触发源「造成对应异常效应伤害」＋「消耗【虚湮效应】层数」→ 触发者暴击伤害 +50%/30 秒（C692）**（独立克隆 `C:\002START\ww-parallel\lane-ssc2`、分支 `parallel/ssc2`、基线 **`bd9e23d`**；派单 07:12）。① **复用 C690/C691 事件源、不新开**：`DATA_STATES.穗穗.rules` +2 条 —— `on:"effectDamage"`（`when.effect` = 光噪/聚爆/霜渐/霜冻/风蚀/电磁）与 `on:"effectConsume"`（`when.effect:["虚湮效应"]`），与「附加」那条**同一个 `ss_c2_cdm`**（cdm/0.50/30s/`scope:"team"`/`chainMin:2`/`anyChr`，`name` 逐字同）⇒ 同 id 刷新（「无法叠加」、值不累加）。② **归属**：效应伤害路 `forChr:["{evChr}"]`、消耗虚湮路 `forChr:["{consumeBy}"]`（都不是穗穗自己）；三条 C2 规则**都不标 `thisHit`** ⇒ 触发那一拍自己的命中不吃（与「附加」那条**实测同构**；原文「…后」）—— 这一条是 0 漂移的关键（首版标了 `thisHit`，`ssFieldOn/Expire` 各 **+264.629607** 当场漂移）。③ **归属取舍（本批最重要）**：引擎的效应伤害账里 **DOT 周期跳伤没有逐角色归属账**（`TL.dotStep` 产出的伤害记在「本事件的施放者」账上，98 号 **§33.1** 已判「按谁算都会错 ⇒ 不建模」）⇒ **引擎只加 5 行只读接线**：`pushEff(dmg, details, t, chr, src)` 第 5 参 `src`（缺省 `"pushEff"`，**只有 `TL.dotStep` 记账点传 `"dotStep"`**，其余 9 个调用点一字未动）＋ `_noteEffDamage` 归并键带 `src` ＋ `Mech.effectDamage` env 的 `effSrc` ＋ `_fn` 声明；数据侧 `if:"field.山河水境.open && axisVal('ssC2Src') > 0 && effSrc !== 'dotStep'"` ⇒ **只认有归属的那一半**（附加即结算/主动结算/引爆/震谐响应），DOT 那一半仍**未建模（低估）**。**C690 的「造成对应异常效应伤害后 → 上限+3」口径一字未改**（它不看 `src`）。④ **轴级输入** `ssC2Src`（select，def **1** = 按原文 / 0 = 旧口径只认附加）。⑤ **五闸**：`test-engine` **688**（687→688 只 +C692）｜`baseline-run` **1235/1235 · 漂移 0/0 · exempt 1**（闸0 60/**409**（输出轴 405＋预设 4）/296/181/288/1、文件面 469、闸1b 三处逐字、闸2 19/19）｜`schema-check` **H=0 W73（S3 72 / S4 1，未新增）**｜`phase-fields` **462 rules（通用块 14/7 块）· 26 档位 · 44 字段 · 踩点 0**（460→462 = +本批 2 条）｜指纹对 pre 档（`bd9e23d` worktree 现跑，tag `ssc2-pre`）**60 角色/236 段/4233 行/事件 27 · 差异 0 · 硬失败 0**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **C692 十组**（形状/源码锚 · 效应伤害（**摘掉「附加」规则隔离**：`a14` 附加即结算 ⇒ 窗 `[1,31]`、触发拍 `has=false` / 下一击 `true`）· **DOT 负向**（风蚀 DOT ⇒ 0 条）＋**反向**（摘 `effSrc` 判据 ⇒ 立刻 1 条、归属 = 当前事件角色**守岸人**）· 消耗虚湮（生产原语 `write.targetClear` 夹具 ⇒ 窗 `[2,32]`、归属**千咲**、同刻旁人 `false`）· 非效应/非虚湮负向（纯直伤 0 条；消耗光噪 0 条、烟岚探测器证消耗真的发生）· 30s **含等**（t=32.0 带 / 32.5 不带）· **刷新**（`[20,50]`、同 id 1 条、值恒 0.5）· 归属/链门（forChr→穗穗 ⇒ 千咲退回；1 链 0 条）· 反向四发）。⑦ **改口 5 处（判据不放宽）**：C416 轴级输入清单 +`ssC2Src`（并补 `defs.ssC2Src===1`）｜C687 `nRules 6→8`｜C690 ① 与 C691 ① 改**按 buff id 认**（`sui_effcap_dyn` 在 effectDamage 上恰好 1 条 ＋ `edTotal===2`；`ecTotal 2→3`）｜C692 新增。⑧ **反向（文件级一发）**：`when.effect` 由「虚湮效应」改「电磁效应」⇒ `test-engine` **失败 1 项 / 共 688（唯一 C692）**，同一现场 `baseline-run` **仍 1235/1235 全绿**（卡网结构性看不见 ⇒ 牙齿只在 C692，D205）；按字节回写 `sha256`/字节/CRLF **逐位相同**（`6335f498…`/850,422 B/CRLF 9,374），复跑全绿。⑨ **卡网：不加 On/Off 轴（轴卡仍 409）** —— `ssC2Src=1` 与 `=0` 在每张既有轴上**逐位相同**（附加即结算同拍同值幂等 ＋ DOT 被判据挡掉 ＋ 消耗无消费者）⇒ 成对轴 = **D205 禁止的假闸**；判据全落 C692。⑩ `DATA_APPROX` **+0/−0**（仍 **28 / wired 13**）：`suisui_field` **再收窄**为剩下两句（① C2 第三句「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果**暂时失效**」未建 —— 无位置/离场语义、场地关掉后增益仍走完 30 秒 ⇒ 最多**高估**；② DOT 归属，见 ③）；98 号 §0.2 第 22 行、§9.10 与新增 **§64** 同步；报告 `_work\parallel-lane-ssc2.md`；提交 `4bebea6`(认领)→`f9a8755`(实现，4 文件 **+425 −35**)→docs。⑪ `ui-v2` **0 行改动**（`ssC2Src` 由 `DATA_AXIS_FIELDS` 数据驱动，原版面板自动出现）⇒ 未跑 UI 测试、**未构建** dist；**未跑** verify-all／两档／domtest；**未碰主仓库、未推送**。

- 2026-12-06：**parallel/yytake 结案 —— 通用「取走 N 层（非清空全部）」原语 ＋ 秧秧·玄翎 `e01`/`e11`「命中消耗 1 层【虚湮效应】」（C693）**（独立克隆 `C:\002START\ww-parallel\lane-yytake`、分支 `parallel/yytake`、基线 **`bd9e23d`**；派单 07:12）。① **引擎 +43 行**：`_applyTargetStep` 新增目标状态的**第三个方向** `target:{ name, take:N }` —— `taken = min(现有, N)`（**0 层 / 超量都安全**：取不到就 return，不写状态不记账不派发）、**真实消耗** `Mech.noteEffConsume(name, taken, by, "targetTake")`（与 `targetClear`/`burstRemove`/`burstConsume`/`convertEffectNow` **同一本账**，由 `Mech.effectConsume` 在 `afterEffects` 之后唯一派发）、**不刷 `until`**、**不记 `_evAttach`**（不是附加）、不写 `env.cleared`。② **数据 +1 条**（`rules[12]`，数组末尾 ⇒ 既有下标/ICD 账一位不动）：`on:"hit", phase:"afterEffects", when:{skills:["e01","e11"]}, target:{name:"虚湮效应", take:1}`，**不写 `if` 门**（0 层由原语夹住）。③ **契约层 +39 行**（`schema-check` S5 ⑤，四条硬错误）：`on` 必须 `hit`、`phase` ∈ `pre/preAny/settle/afterEffects`（**早于 `effectConsume` 派发点**，写 `beforeHit`/`after` 会「减了层、没人知道」）、条目键只许 `name/take/by/note`（`add/effect/max/dur/log/ledgerOnly` 属加法通路）、`take` 正数或表达式 + `name` 已登记。④ **C693 十组**（`test-engine` **687 → 688**）：take 1 / 超量 / 0 层 / effectConsume 归属（`by`=消耗者、`when.effect` 按效应名各派各的）/ `e01`·`e11` 真通路（`a01`/`变1`/`z21` 账本 0 条）/ **穗穗 C691 联动**（窗 `[3,33]`、`thisHit`、265.27→310.36）/ 旧轴结构 no-op / 反向（含**档位改 `beforeHit` ⇒ 层数照减但探测器收不到**）+ 源码锚。⑤ **五闸**：**688**｜**1237/1237·漂移 0/0·exempt 1**（闸0 60/**411**（输出轴 407＋预设 4）/296/181/288/1、文件面 471、闸1b 逐字、闸1c 140、闸2 19/19）｜**H=0 W73（S3 72/S4 1）**｜**461 rules·53 角色·26 档位·44 字段·踩点 0**｜指纹 vs pre 档 **4233 行·差异 0·硬失败 0**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **既有 409 张轴 0 漂移 = 条件不达（可复验）**：官方秧秧轴（`@c0/c1/c3/c6`，行 = `e12/z51/变1`）**一次 `e01/e11` 都没有**，两张 c1 轴的 `e01/e11` **早于**首次附加 ⇒ 命中那刻 0 层、`take` 结构性 no-op；**无卡需重锁**（`relock.oldValues` 0 条）。⑦ **新增一对轴**（轴卡 409→**411**）：`yyTakeOn` **37,379** ↔ `yyTakeOff` **36,432**（逐行相同、只差 `ssVoidPen`；`e01` +497.208 / `a01` +449.303 / **Σ逐行 = Δ累计 946.511**）—— 摘掉 `take` 规则时两臂**同时掉**（因为层数也由它决定）。⑧ **反向四发（逐字节还原）**：`take=0` ⇒ baseline **1235/1237**（红 2 = 两张新卡）；摘整条规则 ⇒ 同量级；`phase→beforeHit` ⇒ `schema-check` **1 条硬错误** + baseline **1236/1237**；摘引擎 `noteEffConsume` ⇒ `test-engine` **唯一红 C693**（六组同红、0 层与形状组仍绿）+ baseline **1236/1237**。⑨ **改口 2 条（不放宽）**：C564 ③ `6 → 5`（风我同频 6 层 − 同拍消耗 1 = 5，算术推导）；C691 主臂末行与 ⑥ 归属臂里 `秧秧 e01` → `a01`（`e01` 现在是**真消费者**，留着会把穿透窗刷成 `[4.5,34.5]`）。⑩ **过程事故（已修）**：python 文本模式重写 `test-engine.mjs` 把 **LF 全量转 CRLF**（diff 一度 46,622/46,382）⇒ 按 D191 用字节替换写回（**+246 −5 / CRLF 0**），五闸在最终字节上重跑；`manifest` 首跑漏 `--reason` ⇒ 复位后带 `--reason="…"` 重跑，空 reason 条未入库。⑪ `DATA_APPROX` **+0/−0**（仍 **28 / wired 13**）；**无新增 J**；98 号 §63「下一批入口 ②」已追加结案；`ui-v2` 0 行改动 ⇒ 未跑 UI 测试、**未构建** dist；报告 `_work\parallel-lane-yytake.md`；提交 **`2e4d938`**（实现，14 文件 +1512 −26）＋ **`19cd523`**（戳记随实现刷新：`manifest.engine.git 2e4d938` / 秧秧卡戳记 / checklist 抬头），交付 HEAD 五闸复跑逐项相同；**未夹带** `_export/`、`ui-v2.zip`、`_backup/`，未推送。

- 2026-12-06：**ssvoid 集成 —— `parallel/ssvoid`（C691 穗穗「消耗虚湮层数 → 湮灭穿透」）合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 06:49 派发；主库起点 **`2a53a43`**，lane 一笔 `12cb59e`，**父提交 = 主库 HEAD** ⇒ `git fetch <路径>` + cherry-pick 等价 fast-forward；本会话为 **ssvoid 唯一集成会话**）。① **提交**：`c54e98b`(认领)→**`dfb7b2e`**(C691，7 文件 **+577 −41**，**1 冲突 = WORKLOG**：认领行与 lane 完成行**两行全留**，另清掉删标记后残留的三个空行以免表格断开)→**`a3c2da0`**(全量重生成 **409 轴** / 60 卡仅戳记，**61 文件 +191 −191**)→`39b4e1e`(checklist 抬头，引擎 `dfb7b2e`)；合并树对 lane **逐字节相同**（`git diff --name-status 12cb59e HEAD` 只有 `M _memory/WORKLOG.md`）；`node --check` 三脚本 exit 0；**无 98/112 撞号**（lane 只改 98 §0.2/§9.10 并**引用 §63**，主库此前最高 §62 ⇒ 本会话落 **§63**；112 落 **§7.154**）。② **C691 一字未改**：**引擎 0 行**（`htmlSha e211838d…7c97d42` 与 ssrest 同值），复用 C690 的 `on:"effectConsume"` + `when.effect:["虚湮效应"]`（**只认真实消耗**，到期清零/满层自动清零结构性不算）；数据 +1 条规则（`if:"field.山河水境.open && axisVal('ssVoidPen') > 0"`）＋ 两条 buff `ss_shanhe_voidpen_def`(`def`/湮灭/0.06/30s)、`ss_shanhe_voidpen_res`(`res`/湮灭/**−0.12**/30s)，都 `forChr:["{consumeBy}"]` + `thisHit:true`；轴级输入 `ssVoidPen`(select, def **1**)；`schema-check` 补 **`ELEM_FILTER_ZONES_EXTRA = ["def"]`**（引擎 `case "def"`/`case "res"` 都按 `sd.elem` 过滤；**不**并进 `ELEM_FILTER_ZONES` 以免 14 条静态 def 条目凭空多 14 条假警告）。③ **第一批未动**：`effectDamage` 与【烟岚】规则**本体 0 改动**（`git show` 逐段核过，只作为上下文出现在 diff 里）。④ **终态五闸**：**687**（686→687 只 +C691；改口 4 条 C416 `ssVoidPen`／C636 与 C690 烟岚条目**改按 buff id 认**（顺序无关）／C687 `nRules 5→6`，判据未放宽）｜**1235/1235·漂移 0/0·exempt 1**（闸0 60/**409**（输出轴 405＋预设 4）/296/181/288/1、文件面 469、闸1b 三处逐字、闸1c 140、闸2 19/19）｜**H=0 W73（S3 72 / S4 1）**｜**460 rules·26 档位·44 字段·踩点 0**｜指纹对 ssrest 档 **4233 行·差异 0**。⑤ **重生成 60/296/181/288/409**；**409 轴逐字节不变**、**60 卡去戳记 0 内容差异**、`relock.oldValues` **0 条**、history 10 条（新条带 reason）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。★ **事故**：首跑误用 `--reason "…"` 空格形式，而 `baseline-gen` 只认 `--k=v` ⇒ `relock.reason` 空；按 wave7 同一处置 **复位 manifest 后带 `--reason="…"` 重跑**，空 reason 条未入库。⑥ **指纹 0 差异 = 条件不达（D396）**：生产数据里**没有虚湮消费者**（虚湮 `kind:"debuff"`、无 DOT/引爆/`clearsOnMax`/`convertOf`；六个记账点里只有 `write.targetClear` 能清它而全库 0 条声明；漂泊者-气动【碧霄断行】走 `targets[]` 负增量不认「移除」；秧秧·玄翎 `e01` 未建模）⇒ 守门 = **C691 十一组** + lane 三发文件级反向（每次只红 C691）。新档 `_backup\ssvoid\post\fp-archive-ssvoid.json`（tag **`ssvoid`**、git `a3c2da0`、**60 角色/236 段/4233 行/事件 27**、2,735,881 B）；★ **排除 tag/at/git 后与 ssrest 档逐字节相同**（`payload identical: True`），`_backup` 被 gitignore ⇒ **档只落盘不入库**。⑦ **卡网未加轴**（派单 ④ 处置）：无虚湮消费者 ⇒ 成对臂必逐位相同 = **D205 禁止的假闸**（还会把轴卡 409→413、baseline 1235→1239 却零信息量）；全部判据落 C691，98 §9.10 登记「卡面覆盖的前提 = 先有生产消费者」。⑧ **九闸** `verify-all --tag ssvoid-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.3s**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1235·闸0 ✓·闸2 19/19｜test-engine 687｜schema H0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 只多 `manual-checklist` 抬头 ⇒ 单独提交 `39b4e1e` 后逐字节稳定（受测件 0 变动）；**交付 HEAD `439960f` 复跑 `ssvoid-final-head` ⇒ 9/0/0 · 61.0s**（读数逐字相同）。⑨ **受限令牌档**：**两轮**（第一轮 `e1af9703428f1d9f91` 跑窗内 HEAD 被本会话文档提交推进 `39b4e1e→b7f4b21` ⇒ 按 wave7 同一处置**作废重跑**，证据留 `.jxai\tmp\ssvoid-sandbox\round1-*`）；**权威 = 子会话 `392426adde9392e587`**（`workspace-write`，**HEAD `b7f4b21` 跑前=跑后**）串行**四闸全 exit 0** —— **687 / FAIL 0**｜**1235·漂移 0-0·exempt 1**（闸0 60/409（输出轴 405＋预设 4）/296/181/288/1、文件面 469、闸1b 三处逐字、闸1c 140、闸2 19 类）｜**`结论：结构契约通过` H=0（S3 72 / S4 1）**｜指纹 **236 段·4233 行·事件 27·差 0（登记 0/未登记 0）·硬失败 0**；受测件 **627 件 / 18,091,861 B** 的 `sha256`+`size` **changed 0 / missing 0 / added 0**，且**主档 before ↔ 受限 before ↔ 受限 after 三方逐件相同**；**3 条 EPERM 子判据跳过**（`C454` CLI 层 / `C672` ④ / `C678` ④ —— 跳过 ≠ 通过，完全访问档已真跑）。⑩ `DATA_APPROX` **+0/−0**（仍 **28 / wired 13**，`suisui_field` **再收窄**为「C2 的两个触发源」非删除）；**无新增 J**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；报告 `_work\ssvoid-integration.md`、112 **§7.154**、98 **§63**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/ssvoid 结案 —— 穗穗【山河水境】第三圆点「消耗虚湮层数 → 湮灭穿透」（C691）**（独立克隆 `C:\002START\ww-parallel\lane-ssvoid`、分支 `parallel/ssvoid`、基线 **`2a53a43`**；派单 06:23，**穗穗剩余第二批**）。① **引擎 0 行**：复用 C690 的 `on:"effectConsume"`，`when.effect:["虚湮效应"]` ⇒ **只认真实消耗**（到期清零 / 满层自动清零结构性不算，判据只有引擎那一处）。② **数据 +1 条规则**（`DATA_STATES.穗穗.rules`，放在上限 +3 那条之后、烟岚之前）：`if:"field.山河水境.open && axisVal('ssVoidPen') > 0"` ＋ 两条 buff `ss_shanhe_voidpen_def`(`zone:"def"`/`elemType:"湮灭"`/0.06/30s) 与 `ss_shanhe_voidpen_res`(`zone:"res"`/`elemType:"湮灭"`/**−0.12**/30s)，都 `forChr:["{consumeBy}"]`（**收益 = 消耗者本人**）＋ `thisHit:true`（消耗那一拍自己的命中就吃，与同条延奏里【烟岚】同口径）；同 id ⇒ 只刷新窗口、值不累加（「无法叠加」）。③ **轴级输入** `ssVoidPen`（select，def **1** = 按原文接入 / 0 = 旧口径「不建模」）。④ **C691 十一组**（形状/源码锚 · 真实消耗 · 到期清零 · 满层不清 · 别的效应消耗不触发 · 6%防御+12%抗性落区 · 30s 含等 · 刷新/无法叠加 · 归属 · 反向），`test-engine` **686 → 687**。⑤ **五闸**：**687**｜`baseline-run` **1235/1235·漂移 0/0·exempt 1**（闸0 60/**409**/296/181/288/1、文件面 469）｜`schema-check` **H=0 W73（S3 72 / S4 1）**｜`phase-fields` **460 rules·26 档位·44 字段·踩点 0**｜指纹 vs pre 档（`2a53a43` worktree 现跑）**4233 行·差异 0**；四条 KPI **一位未动**。⑥ **反向三发**（文件级、逐字节还原，每次只红 C691）：`when.effect` 改电磁效应 / def 摘 `elemType` / 摘场地门。⑦ **改口 4 条**（C416 清单 +`ssVoidPen`、C636 与 C690 的烟岚条目改**按 buff id 认**（顺序无关）、C687 `nRules 5→6`），判据未放宽。⑧ **`schema-check` 顺带校正**：`ELEM_FILTER_ZONES_EXTRA = ["def"]`（引擎 `case "def"`/`case "res"` 都按 `sd.elem` 过滤，原来会错报「引擎不读 elemType」；**不**并进 `ELEM_FILTER_ZONES` 以免 14 条静态 def 条目凭空多出假警告）。⑨ **关键发现**：**生产数据里今天没有虚湮消费者** —— 虚湮 = `kind:"debuff"`（无 DOT/引爆/`clearsOnMax`/`convertOf`），引擎六个记账点里只有 `write.targetClear` 能清它，全库 **0 条**声明；漂泊者-气动【碧霄断行】走 `targets[]` 负增量（C690 判据不认「移除」）、秧秧·玄翎 `e01`「消耗目标1层虚湮」**尚未建模** ⇒ **本条在卡网上两臂恒等（条件不达，D396）**，牙齿 = C691（用生产原语 `write.targetClear` 造真实消耗），**未加 On/Off/Expire/Refresh 卡**（两臂必逐位相同 = 假闸）。⑩ **登记不实现**：C2（`mingzuo[1]`）的另两个触发源（造成效应伤害 / 消耗虚湮 → 触发者爆伤+50%）；`DATA_APPROX` **28 / wired 13**（`suisui_field` **再收窄**为 C2 那两个源，未删）；**无新增 J**（建议集成会话落号）。⑪ 98 号 §0.2 第 22 行 + §9.10 改写；报告 `_work\parallel-lane-ssvoid.md`。**未跑** verify-all／两档、**未构建** dist、未碰主仓库、未推送。

- 2026-12-06：**parallel/ssrest 结案 —— 穗穗「造成对应异常效应伤害后 → 上限+3」＋【烟岚】「消耗效应层数后 → 攻击提升」（C690）**（独立克隆 `C:\002START\ww-parallel\lane-ssrest`、分支 `parallel/ssrest`、基线 **`9f38563`**；派单 05:34）。① **两个新事件源**（引擎 +约 170 行）：`on:"effectDamage"`（造成对应异常效应伤害后）/ `on:"effectConsume"`（消耗效应层数后）—— 派发器 `Mech.effectDamage` / `Mech.effectConsume`、两本账 `noteEffDamage`/`noteEffConsume` + 清零口 `effEventClear`（**事件循环体第一行**；⚠ 放 `attachClear` 那一段会清掉本事件 DOT 的账，实测窗永不刷新，已改正并写进注释）、唯一派发点 = `afterEffects` 之后 / 主伤害之前。② **六个真实记账点**：`pushEff`（`dmg>0` 且是异常效应；「霜冻」再记一笔霜渐）、`TL.dotStep` 的 `burstConsume`、`_writeDo` 的 `targetClear`、`TL.convertEffectNow`（`convertOf` 多返回 `by`）、`_doBurst` 的 `remove`、`burstPass` 的 `clear`；**「消耗」不认到期清零与满层自动清零**（官方用「移除」）。③ **数据**：穗穗 +2 条规则（上限 +3 与「附加」那条**同 id `sui_effcap_dyn`** ⇒ 原文「或」＋「无法叠加」⇒ 同拍幂等；烟岚 `ss_yanlan_er_atk` 搬到声明侧、`forChr:"{consumeBy}"`、`erConv{200,0.12,0.1,50}`、`dur:6`、`thisHit`）、删静态 `ss_yanlan_er_atk`、`_axis` +`ssEffDmg`(def **1**)/`ssYanlan`(def **-1**)、`suisui_field` **再收窄**（仍 28/wired 13，只剩「消耗虚湮 → 湮灭穿透」）。④ **旧轴 0 漂移**：`baseline-run` **1235/1235·漂移 0/0·exempt 1**（闸0 60/**409**/296/181/288/1、文件面 469）、指纹对 pre 档 **4233 行·差异 0**、四条 KPI **一位未动**。⑤ **4 张成对轴**（405→**409**）：`ssEffDmgOn`↔`Off`（9,201 两臂相同；风蚀 DOT 末窗 `[14,29]` vs `[1,16]`）｜`ssYanlanOn`↔`Off`（38,312 两臂相同；赞妮 a01@2 带/不带烟岚 buff）。⑥ **C690 七组**，`test-engine` **685 → 686**；改口 4 条（C416 清单 +2、C442 byte 锚 `561320/70440e46`·`387357/558d1c04` + 归因断言「条件术语已无烟岚攻击提升」、C636 改读声明侧 + 真实消耗、C687 `nRules 3→5`），判据未放宽。⑦ **反向三发**（逐字节还原）：改 `effectDamage` 档名 ⇒ baseline **1232/1235**；改 `effectConsume` 档名 ⇒ **1234/1235**（唯一 `ssYanlanOn`）；摘 `pushEff` 的 `noteEffDamage` ⇒ test-engine **失败 1/686**（唯一 C690）。⑧ **五闸**：**686**｜**1235·0/0·exempt 1**｜**H=0 W73**｜**459 rules·26 档位·44 字段·踩点 0**｜指纹 **4233·差 0**（pre 档 = `C:\002START\ww-parallel\_wt-ssrest-pre` worktree 在 `9f38563` 现跑）。⑨ **边界**：同一事件多效应时 `sui_effcap_dyn` 只保留最后一个 `effect`（低估，分 id 会让 12 张卡改名 ⇒ 另批）；【烟岚】获取链路**不建**（【翾舞】无 code、「一定时间」无时长）⇒ `ssYanlan` 默认 -1，14 秒/6 秒用原文；「移除烟岚 / 切人提前移除」同缺 ⇒ 最多高估 6 秒；沙箱里赞妮技能未加载（`ensureSkill` 拼音/中文键问题）⇒ 烟岚卡判据落在 `buffIds` 账本上。⑩ 98 号 **§9.10 改写 + §0.2 第 22 行 + §61**；报告 `_work\parallel-lane-ssrest.md`。**未跑** verify-all／两档／domtest、**未构建** dist、未推送。**消耗虚湮层数 → 湮灭穿透留下一批**。

- 2026-12-06：**ssrest 集成 —— `parallel/ssrest`（C690 穗穗两个新事件源 `effectDamage` / `effectConsume`）合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 06:07 派发；主库起点 **`9f38563`**，lane 两笔 `f75e23a`（实现）＋`cac22d7`（docs），**父提交 = 主库 HEAD** ⇒ `git fetch <路径>` + 逐笔 cherry-pick；本会话为 **ssrest 唯一集成会话**）。① **提交**：`61efde0`(认领)→**`3dd1941`**(C690，14 文件 +3433−103，**0 冲突**)→**`1280ca0`**(docs，4 文件 +201−10，**1 冲突 = WORKLOG**：认领行与 lane 完成行两行全留)→**`45a3df0`**(全量重生成 **409 轴** / 60 卡仅戳记，61 文件 +250−250)→`5c35752`(checklist 抬头)；合并树对 lane **逐字节相同**（只多认领行）；`node --check` 四脚本 exit 0；**无 98/112 撞号**（lane 占 98 §61）。② **C690**：引擎 **+约 170 行**两个事件源（`effectDamage` 造成对应异常效应伤害后 / `effectConsume` 消耗效应层数后）—— 派发器 `Mech.effectDamage`/`effectConsume`、两本账 `noteEffDamage`/`noteEffConsume` ＋ 清零口 `effEventClear`（**事件循环体第一行**；放 `attachClear` 会清掉本事件 DOT 的账 ⇒ 窗永不刷新）、唯一派发点 = `afterEffects` 之后 / 主伤害之前；**六个真实记账点**（`pushEff`/`burstConsume`/`targetClear`/`convertEffectNow`/`_doBurst.remove`/`burstPass.clear`）；数据侧穗穗 +2 条规则（上限 +3 与「附加」**同 id** ⇒ 幂等；烟岚搬进声明侧 `forChr:"{consumeBy}"`）、**删静态 `ss_yanlan_er_atk`**、`_axis` +`ssEffDmg`(1)/`ssYanlan`(-1)、`suisui_field` **再收窄**；`phase-fields` **+2 档（26 档位）**、`schema-check` **S5c-1b**。③ **终态五闸**：**686** / **1235·漂移 0-0·exempt 1**（闸0 60/**409**（输出轴 405＋预设 4）/296/181/288/1、文件面 469、闸1b 逐字、闸2 19/19）/ **H=0 W73（S3 72/S4 1）** / **459 rules·26 档位·44 字段·踩点 0** / 指纹对 r02 档（`sfheart`）**4233 行·差异 0**。④ **重生成**：60/296/181/288/**409**；**409 轴逐字节不变**、**60 卡去戳记 0 内容差异**、`relock.oldValues` **0 条**、history 仍 10 条；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑤ **指纹**：0 差异属**条件不达**（旧轴无「纯效应伤害/真实消耗」形状；`feiC2` 的 `effTotal=0`；烟岚默认 -1），守门 = **C690 七组 + 4 张成对轴**；新档 `_backup\ssrest\post\fp-archive-ssrest.json`（tag **`ssrest`**、git `5c35752`、**60 角色/236 段/4233 行/事件 27**、2,735,881 B），自比差 0。⑥ **九闸** `ssrest-final` **9/0/0·60.1s**（**交付 HEAD `0f11930` 复跑 `ssrest-final-head` ⇒ 9/0/0·60.5s，逐项读数逐字相同**）（指纹 4233/差0｜vs-archive 差0｜baseline 1235·闸0✓·闸2 19/19｜test-engine 686｜schema H0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）。⑦ **受限令牌档**：子会话 **`93423fb0725e475565`**（`workspace-write`，HEAD `5c35752` 跑前=跑后）串行四闸全 exit 0 —— **686 / 1235·漂移 0-0·exempt 1 / H=0 W73 / 236 段·4233 行·事件 27·差 0**；受测输入 **627 件** sha256+字节 changed/missing/added **全 0**；**3 条 EPERM 子判据跳过**（C454 CLI / C672 ④ / C678 ④，跳过≠通过，完全访问档已真跑）；日志 `.jxai\tmp\ssrest-sandbox\`。⑧ `DATA_APPROX` **+0/−0**（仍 28/wired 13）；**无新增 J**；**消耗虚湮层数 → 湮灭穿透（第二批）未做**；`ui-v2` 0 行改动 ⇒ 未跑 UI 测试、未构建 dist；报告 `_work\ssrest-integration.md`、112 **§7.153**、98 **§62**。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**r02 倍率核查结论集成 —— 飞阙 `r02.mult=11.37` 正确，20.74 是 `skillInfo.array` 第 20 行误读；C689 守口径，生产件 0 改动**（数字助理 04:45 派发；主库起点 **`d075c7c`**，lane-r02 tip **`2f5303d8`**，两笔 `a2c2a83`→`2f5303d8`，merge-base `ffb06d0`；提交 **`96fa6f9`** 认领→**`c4f9f8d`** C689→**`62bd3ef`** lane 复跑读数，0 冲突）。① **结论**：`1311.json` `skillInfo[飞阙伤害].array` 20 行、技能 `max:10`，**第 10 行 index9=11.37%=Lv10**，**第 20 行 index19=20.74%**；生成器 `si.array[9]` 4 处/`array[19]` 0 处；nanoka 显示 11.37%、`rate_lv[9]=1137`/`[19]=2074`；全库 1243 条非零 hits 中 1210 条与第 10 行逐位相同、只与第 20 行相同 0 条。**11.37 正确、20.74 误读**，`data/`、引擎、baseline 0 改动，不重锁、不拍新档。② **C689**：`test-engine.mjs` +201 行，九组布尔（权威表/nanoka/录入源/生成器锚/手写=自动/连乘/旧值反向/覆盖/反向），**684→685**；lane 文件级改成 20.74 ⇒ C689/C672/C678 3 红、baseline 1221/1231、指纹 8 差异行/16 硬失败，逐字节还原复绿。③ **五闸**：**685** / **1231/1231·漂移 0/0·exempt 1**（闸0 60/405（401+4）/296/181/288/1、文件面 465、闸1b 逐字、闸2 19/19）/ **H=0 W73（S3 72/S4 1）** / **457 rules·24 档位·44 字段·踩点 0** / **236 段·4233 行·事件 27·差异 0·硬失败 0**（对 sfheart 档）。④ **九闸** `r02-final` **9/0/0·60.4s**（指纹 4233/差0｜vs-archive 差0｜baseline 1231·闸0✓·闸2 19/19｜test-engine 685｜schema H0 W73｜⑥⑦0｜真分支0｜踩点0｜domtest 9/9）。⑤ **受限令牌档**：权威子会话 **`0e58341f97d2e6714d`**（workspace-write，HEAD `62bd3ef` 跑前=跑后）四闸全 exit0：**685 / 1231·0-0·exempt1 / H0 W73 / 236段·4233行·事件27·差0·硬失败0**；列明 **22 件**受测输入 SHA-256+字节跑前=跑后，changed/missing/added 全0；3 条 EPERM 子判据跳过（C454 CLI/C672④/C678④，跳过≠通过，完全访问档已真跑），日志 `.jxai\tmp\r02-sandbox-new\`。⑥ **销账**：`_work\sfheart-integration.md`、112 §7.151/§7.152、98 §59/§60 已改为“历史待办已核销：11.37 正确、20.74 为第20行误读”；`DATA_APPROX` +0/−0（28/wired 13），无新增 J；未构建 dist、未夹带 `_export/`/`ui-v2.zip`、未推送。报告 `_work\r02-integration.md`。

- 2026-12-06：**sfheart 集成 —— sf（C687 穗穗【山河水境】30 秒场地接真 ＋ 旧轴补零伤 `r1`）＋ heart（C688 心【敕令】自动消费 ＋ 飞阙真实命中 ＋ `DATA_DUET` 映射修正）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 2026-12-06 03:51 派发；主库起点 **`f62fb7a`**，两 lane 父提交都是主库 HEAD ⇒ 逐层 `git fetch <路径>` + cherry-pick：sf 4 笔＝实现＋3 笔 docs（跳过只加 WORKLOG 的认领笔）、heart 1 笔；本会话为 **sfheart 唯一集成会话**）。① **提交**：`ed1af96`(认领)→**`1fb0ecf`**(sf C687，26 文件 +2748−591，**0 冲突**)→`72e05d7`+`9ac6a7b`+`75e1252`(sf docs/报告/复跑读数，**1 冲突** = WORKLOG)→**`902e6ed`**(heart C688，17 文件 +2806−34，**3 处冲突**)→**`516195a`**(终态全量重生成：**405 轴** / 60 卡仅戳记，62 文件 +289−344)→末位 docs；**C687/C688 一字未改**，本会话不新增 C；112 **§7.151/§7.152**、98 **§59/§60**。② **sf**：`角色-技能.js` 补零伤 `r1`【康衢之谣】（mult 0/hits[0]）、`DATA_FIELDS['山河水境']`（`dur:30`/`open.skill:"r1"`/`expire`/**无 close**/`gate`）、C2 与上限两条规则补 `if:"field.山河水境.open"`；引擎 **0 行**；旧轴迁移 = Wu 授权**推荐 A**（12 张穗穗轴＋2 comp＋指纹 4 链补 `r1` 保数）。③ **heart**：引擎 **+170−8** 增**通用「资源自动消费」执行器**（声明来源 = `DATA_STATES[x].autoConsume`，不认角色名；`Mech.stateSet` ＋ 六函数 ＋ 8 处 `consumeTick` 隔离；停机靠**世代号验票**⇒ 0 伤幽灵行结构性不存在；飞阙 = `auto:false` 的真实协同命中）；数据侧心六条 `res`（21 层/45 秒/3 秒窗/秒桶/下次消费）＋ `autoConsume` 七键 ＋ 两条规则；`DATA_DUET.chars.心.gainCond` **`["r01","r02"]→["转相"]`**；`schema-check` 补 S5 `autoConsume`。④ **逐层五闸**：L1 **683** / **1224/1224·漂移 0/0·exempt 1**（闸0 60/**398**/296/181/288/1、文件面 458、闸1b 逐字、闸2 19/19）/ **H=0 W73（S3 72/S4 1）** / **455 rules·24 档位·44 字段·踩点 0** / 指纹 **4233·差 0**；L2 **684** / **1231/1231**（闸0 60/**405**（输出轴 401＋预设 4）/296/181/288/1、文件面 465）/ **H=0 W73** / **457 rules·24·44·0** / **4233·0**。⑤ **冲突 4 处按语义解**：`WORKLOG` 两行全留；`_scripts\fingerprint\evcov-pre.json` 的 `rebaselined` **9（sf）vs 6（heart）⇒ 10 段**（穗穗 4 链 rows 18→19 ＋ 心/同奏/@6），`axes` 里该段 `fp 942dfb3e→c9baade9`；`test-engine.mjs` 三段（C672④/C678④ 条数 **9/6⇒10**、尾块 **C687→C688 两段都留**，`node --check` exit 0、**684 = 682+1+1**）；生成件 `manifest.json`/`manual-checklist.md` 取 ours 后全量重生成。自动合并的 `baseline-gen.mjs`（穗穗 6 处补 `r1`＋4 卡 × 心 7 卡＋`duetSwitch` 改 `转相`）、`data\机制-状态.js`、`schema-check.mjs`、`鸣潮伤害模拟器.html` 逐处核过。⑥ **重生成**：60/296/181/288/**405 轴**；**62 文件 +289−344 = 60 卡仅戳记 ＋ manifest ＋ checklist**；**405 轴逐字节不变**、**60 卡去戳记 0 内容差异**、`relock.oldValues` **0 条**、history 10 条（新条带 reason）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑦ **指纹 vs `wave7`（236 段/4229 行/27 事件）**：段级 **231 段逐字相同 / 5 段变化** —— 穗穗 4 链各多 1 条零伤 `r1` 行（18→19、**累计逐位相同**、按 `sid` 对齐逐行 `dmg`/`buffIds` **0 差**）＋ 心/同奏/链 6 第 22 行 `buffIds` 少 `xin_c4_elem`（**纯账本**，累计逐位相同，已由 `heart-c688-intent.json` 登记）；**236 段累计合计逐位相同**（58,446,595.27203266）；工具按行序对齐报 **73 行/硬失败 76**（= 插入行位移，非数字漂移），加 `--intent-diff` 后 **登记 1/未登记 72**。新档 `_backup\sfheart\post\fp-archive-sfheart.json`（tag **`sfheart`**、git `516195a`、**236 段/4233 行/事件 27**、2,735,882 B），自比 **差 0/硬失败 0**。⑧ **九闸** `verify-all --tag sfheart-final --vs-archive <新档>` ⇒ **9/0/0 · 60.4s**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1231/1231**·闸0 ✓·闸2 19/19｜test-engine **684**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；明细 `_work\verify\sfheart-final\*`。**交付 HEAD 复跑**（HEAD `b3edd69`，docs-only）`--tag sfheart-final-head` ⇒ **9/0/0 · 81.0s**（逐项读数逐字相同；跑后 `git status` 只剩两个未跟踪项、受测件 0 变动 ⇒ 不另复跑）。⑨ **受限令牌档**：子会话 **`a19804ceb254c00fea`**（`workspace-write`，工作区 = 项目根，**HEAD `4b45cc2` 跑前=跑后**）串行四闸**全 exit 0** —— **684** / **1231·漂移 0-0·exempt 1**（闸0 60/405（输出轴 401＋预设 4）/296/181/288/1、文件面 465、闸1b 逐字、闸2 19/19）/ **`结构契约通过` H=0 W73** / **236 段·4233 行·事件 27·差 0·硬失败 0**；**29 件受测件 sha256+字节 0 项不一致**；**3 条 EPERM 子判据跳过**（C454 CLI / C672 ④ / C678 ④，跳过 ≠ 通过，完全访问档已真跑）。⑩ **登记/边界**：`DATA_APPROX` **+0/−0**（仍 28/wired 13，`suisui_field` 收窄非删除）；**无新增 J**；**`r02` 倍率 11.37 vs 20.74 不改（另立待办）**；旧轴迁移=推荐 A（账本多 1 条 `dmg=0` 行是唯一形状变化）；heart 四条边界（在场判据/固定秒桶可见性/六条 `res` 不上面板/飞阙倍率）；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、未构建 dist。报告 `_work\sfheart-integration.md`。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/heart 结案 —— 心【敕令】自动消费（21 层 / 45 秒 / 3 秒窗 / 每秒 1 层 / 飞阙 = 完整真实协同命中）＋ `DATA_DUET` 遗留映射修正（C688 · v600）**（独立克隆 `C:\002START\ww-parallel\lane-heart`、分支 `parallel/heart`、基线 `f62fb7a`；派单 03:15；**本 lane 故意不写 112/98**，避免与 `parallel/sf` 撞号 —— 条目由集成会话落号 112 **§7.151** / 98 **§59**）。① **原文**（`1311.json` `skill[3]`【引枢作清辉】「敕令」段）：施放【转相】得 **21 层、上限 21、持续 45 秒、到期移除全部**；**在场角色造成伤害后**在**后续 3 秒内**自动消耗（每秒至多 1 次、重复获得刷新）；消耗时召唤【飞阙】协同攻击；**每秒至多自动消耗 1 层**；**飞阙自己的伤害不获得该效果**；**失去意识移除全部**。② **引擎 +170 −8**：**通用「资源自动消费」执行器**（唯一声明来源 `DATA_STATES[x].autoConsume`，**不认角色名**——C688 ① 用「执行器块 0 处 `"心"`」钉住）：`Mech.stateSet`（声明侧 `res` 唯一写口，与规则侧 `set` 同一 `_set`）/`_consumeSpecs`（队内声明＋`res` 有 stack＋技能库有 `emit` code 才启用，fail-closed）/`_consumeArm`（`dmgVal>0` 真实正伤害＋非 `auto`＋非 tick＋`excludeSelf`（含**手写**飞阙）⇒ 窗 `t+3`；`bucket=floor(t)` 同桶只刷一次）/`_consumeTick`（验世代票→结 45 秒到期→0 层/窗停/作废 `return false` **整行丢弃**；合法扣 1 层并续排）/`_consumeExpire`/`_consumePush`（唯一插入口，`spliceRuntimeEvents` 按真实时刻插回同一遍遍历）＋主循环两处接线＋**8 处 `consumeTick` 隔离**（`nextChrMap`/`_autoSummonArm` 触发源/`nextEventOf`/`_onfieldNow`/`_hitOpts.onfieldChr`/同奏块/相里要追击/`shieldOnHit`）。**停机靠世代号而不是删行**（行插进数组就删不动）⇒ 0 伤幽灵行**结构性不存在**。**飞阙是 `auto:false`**：`TL.triggerBuffs` 对 `auto` 只放行 `onCoopHit`，而口径要「完整真实协同命中、正常触发普通 Buff」⇒ 生成行必须是「一次真实命中」，副作用逐处隔离。③ **数据 +82 −2**：心 `res` 六条（`chiling` 21 层真身/`chilingUntil`/`chilingGen`/`chilingArm`/`chilingGainSec`/`chilingNext`）＋ `autoConsume:{stack:"chiling",emit:"r02",armWindow:3,bucket:1,interval:1,excludeSelf:true}` ＋ 两条规则（`on:"hit" phase:"pre" when:{skill:"转相"}` 授予、`on:"down"` 清层）；`DATA_DUET.chars.心.gainCond` **`["r01","r02"]→["转相"]`**（核过技能库：转相是独立 code、`r01`=万阙垂天、`r02`=飞阙）。④ **7 张成对轴**（轴卡 394→401）：`chilingOn` **53,962** ↔ `Off` **50,002**｜`Stop` **45,541**（3 道）｜`Down` **48,168**（t=4 整行消失）｜`Expire` **57,380**（到期 46 ⇒ `[21,22,23,45,46]`）｜`NoSelf` **42,123**（手写飞阙 0 次、层数保持 21）｜`Dense` **53,170**（同桶==单发、跨桶+1）。⑤ **C688 十三组**（形状/源码锚·21 上限·3 秒窗/下一整秒/1 秒节流·同秒多段·`down`·到期·`NoSelf`·**飞阙=完整真实协同命中**（穿高天共奏与手写 `[dmg,coop,auto,buffIds]` 逐位相同、`gtgzzq_p5a` 同样开启）·`DATA_DUET` 不误回能（手写 `r02`/`r01` 0 次、`转相` 1 次）·反向五发），`test-engine` **682→683**。⑥ **反向（文件级）**：`autoConsume.stack` 改成未声明 `"nope"` ⇒ `schema-check` **exit 1**（唯一硬错误 `[H/S5]`）、`test-engine` **唯一 C688 红**、`baseline-run` **1222/1227**（未核漂移 5 条 = `chilingOn/Stop/Down/Expire/Dense`；`chilingOff`/`chilingNoSelf` 不变）；还原复绿。⑦ **五闸**：**683** / **1227/1227·漂移 0/0·exempt 1**（闸0 60/401/296/181/288/1、文件面 461、闸1c 140）/ **H=0 W73** / **457 rules·24 档位·44 字段·踩点 0** / 指纹自比 **4229·差 0**，对 `f62fb7a` pre 档 **1 行（登记 1/硬失败 0）** = 心/同奏/链 6 第 22 行 `buffIds` 少 `xin_c4_elem`（**纯账本**，`cum 971891.1255283912` 逐位相同；登记 `_scripts\fingerprint\heart-c688-intent.json`）；四条 KPI 一位未动。⑧ **边界**：①**飞阙倍率口径差**（`1311.json` `skillInfo` Lv10 **20.74%** vs 生产件 `r02.mult` **11.37**）本批不改、另立待办；②「在场角色」= 手写轴行（派生命中不算）；③固定秒桶 1 秒粒度下「同桶不刷新」行为面结构性不可见（诊断面 `chilingGainSec` 可见）；④`chiling*` 六条 `res` 不上面板。`DATA_APPROX` **+0/−0**。报告 `_work\parallel-lane-heart.md`。**未跑** verify-all／两档／domtest、**未构建** dist、未碰主仓库、未推送。

- 2026-12-06：**parallel/sf 结案 —— 穗穗【山河水境】30 秒场地接真（零伤 `r1`【康衢之谣】＋ `DATA_FIELDS` ＋ 场地门 · C687 · v599）**（独立克隆 `C:\002START\ww-parallel\lane-sf`、分支 `parallel/sf`、基线 `f62fb7a`；派单 03:05；**引擎 HTML 0 行改动**）。① **吴口径（推荐 A，已授权）**：给现有官方穗穗轴与指纹轴**补零伤 `r1`** 保持当前数字与 Buff 生产，同时接真实 30 秒场地；**没有**「按无场地真值重锁下降」的支线。② **落地**：`data\角色-技能.js` 穗穗 +`r1`【康衢之谣】（`mult 0 / hits [0]`、`castTypes:["共鸣解放"]`，与心【转相】同一写法）＋分支 `r1:"共鸣解放"`（技能数 1350→**1351**）｜`data\机制-状态.js` +`DATA_FIELDS['山河水境']`（`dur:30`、`open={who:"owner",when:{skill:"r1"},stage:1}`、`expire` 到期、`gate:{ss_shanhe_er_dmg:1}`，**无 `close`** —— 原文没有提前结束分句）｜C2 与 `effectNotice`（上限 +3）两条规则各 +`if:"field.山河水境.open"`｜`suisui_field` **收窄**（窗口已接，剩「造成对应异常效应伤害后」触发源与「消耗虚湮层数 → 湮灭无视防御/抗性」两条分句；条数仍 **28 / wired 13**）。③ **旧轴 0 漂移**：12 张既有轴 + 2 张 comp 卡 + 指纹 4 条链轴补 `r1` 后**逐行 `dmg`/`buffIds` 一位未动、`cum`/`effTotal` 逐位相同**（对齐后 0 差），只多 1 条 `dmg=0` 命中行（`hitCount` +1）；四张官方轴 KPI 仍 **89,564 / 89,564 / 92,045 / 210,746**。④ **四张新卡**（轴卡 394→**398**）：`ssFieldOn` **5,343** ↔ `ssFieldOff` **4,899**（只少 `r1`）｜`ssFieldExpire` **2,989**（附加落 `t=30.0` = **含等**）｜`ssFieldRefresh` **2,989**（`r1@20` 把窗口改写成 `[20,50]`）。⑤ **C687 七组**（形状/源码锚 · 开关 · 30s 含等 · 刷新 · C2 归属0.5/30秒/2链起 · 上限 11 次附加「窗内 11 层 vs 窗外 1 层」 · 旧轴 0 漂移 + 反向四发），`test-engine` **682 → 683**。⑥ **指纹**：pre `_backup\sf\pre\fp-archive-sf-pre.json`（`sf-pre`，236 段/4229 行/事件 27，`git worktree f62fb7a` 现跑）｜post `_backup\sf\post\fp-archive-sf-post.json`（`sf-post`，236 段/**4233 行**/事件 27）**自比差 0**；pre↔post **按段对齐** = 59 段不变 / 4 段各 +1 条零伤行 / 累计逐轴逐位相同 / 逐行 dmg 差 0 / buffIds 差 0（工具按行序对齐报 72 行位移差，**不是数字漂移**）。⑦ **五闸**：`test-engine` **683/683**｜`baseline-run` **1224/1224·漂移 0/0·exempt 1**（闸0 60/**398**（输出轴 394+预设 4）/296/181/288/1、文件面 **458**、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0 W73（S3 72/S4 1）**｜`phase-fields` **455 rules（通用块 14/7）·24 档位·44 字段·踩点 0**｜`migrate-fingerprint` 新档 4233 行·差 0。⑧ **反向（文件级）**：删掉两条规则的 `if` ⇒ `baseline-run` **1223/1224**，唯一红 = `rotation/穗穗@c3.ssFieldOff`；逐字节还原后复绿。⑨ **仍挂（不猜）**：延奏【翾舞】「每隔一定时间」缺时长｜【烟岚】攻击窗缺「消耗效应」事件源｜「造成对应异常效应伤害后」｜「消耗虚湮层数 → 湮灭无视防御/抗性」。⑩ **改口 7 条既有断言**（C189/C345/C349/C559/C561/C588/C636 的**夹具**补 `r1` 前置、C636 观测行改「最后一条命中」；C2/C215/C216/C219/C224 计数跟到 1351/451/共鸣解放 127；C672/C678 的 `rebaselined` 5→9）—— **判据一条未放宽**。**交付 HEAD 复跑**（`acdc14c`，五闸串行、读数逐项相同：683 / 1224·漂移 0-0·exempt 1 / H=0 / 踩点 0 / 4233 行·差 0），跑后 `git status` 干净；提交 `716360b`(实现) → `42c6349`(98/112/MEMORY/WORKLOG) → `acdc14c`(报告)。报告 `_work\parallel-lane-sf.md`、112 号 **§7.150**、98 号 **§9.10/§35.1/§58**。**未跑** verify-all／两档／domtest、**未构建** dist、未碰主仓库、未推送。

- 2026-12-06：**baseline-run 注入计数 288/289 口径已澄清并加固定断言（C686）**（基线 `fd1161d7b9d2cdfd9ba6ca40e22cb0398c946757`）。结论：不是统计错误；闸0的 **288** 是 `cards[].units` 原始注入卡，汇总的 **289** 是 `units + exempt` 的结果行（exempt 1 条不比对数值但占一条通过行）；轴卡 **394 = 输出轴 390 + 预设方案 4**。`baseline-run.mjs` 统一输出「注入 288 + exempt 1（合计 289）」并在闸0点明「输出轴 390 / 预设方案 4」；`integrity.mjs` 新增 `auditSummaryCounts` 且纳入退出码；`test-engine.mjs` 新增 **C686**（生产计数/文案锚/exempt 与 plan 内存反向/改坏 counts 必红）。验收：`baseline-run` **1220/1220·漂移 0/0·exempt 1**、`test-engine` **682 项**（681→682，仅新增 C686）、`schema-check` **H=0 W73（S3 72/S4 1）**；455 个基准文件 SHA-256 改前=改后，四条 KPI **1,091,341 / 2,319,469 / 5,495,161 / 3,761,131** 一位未动。报告 `_work\baseline-count-audit.md`。最终验收：完全访问档 `verify-all --tag count-final --vs-archive _backup\wave7\post\fp-archive-wave7.json` **9/9/0·59.6s**；受限令牌档子会话 **`eaaef986b65b6a54f3`** 串行四闸全 exit 0（**682 / 1220·0-0·exempt1 / H=0 W73 / 4229 行差 0·硬失败 0**），**612 个受测输入文件**主档 pre↔受限 pre↔post 三方哈希 changed/missing/added 均 0；受限档 3 条 EPERM 子判据跳过（C454 CLI／C672④／C678④，跳过≠通过），完全访问档同轮已真跑。未改生产逻辑、未构建 dist、未推送。

- 2026-12-06：**wave7 集成 —— j129（C684 `handOutro` 门票）＋ j130（C685 弗洛洛【指挥状态】）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（数字助理 2026-12-06 02:09 派发；主库起点 **`1bb2785`**，两 lane 父提交都是主库 HEAD ⇒ 逐层 `fetch <路径>` + cherry-pick，j129 一笔 → j130 两笔；本会话为 **wave7 唯一集成会话**）。① **提交**：`81f494d`(认领)→**`f8d7ff2`**(j129 C684，8 文件 +379−15，**1 冲突** = WORKLOG)→**`b5dad3f`**(j130 C685，9 文件 +733−21，**3 冲突** = MEMORY/WORKLOG/112)→`8353b66`(j130 docs)→**`b8df23f`**(终态全量重生成：394 轴 / 60 卡仅戳记，61 文件 +252−336)→末位 docs；**C684/C685 一字未改**，本会话不新增 C；112 **§7.149**、98 **§57**。② **j129**：手写延1 落在切人后 0.3 秒内时去重窗吞掉代施、手写行三道门全关 ⇒ 雷痕 0 道；修法 = 0.3 秒谓词抽成唯一出处 `_handOutroRow`、去重命中且行**严格晚于**切换 ⇒ 发 `out.handOutro` 门票、由该手写行自己的主循环分支消费并经 `_autoSummonArm`（与代施臂同一落地口）派发；同拍/切人前不发（否则 12 道）；引擎 **4 处 +63−13**。③ **j130**：**引擎 0 行**，全在 `DATA_STATES.弗洛洛` —— 24 秒真窗走**轴级输入 `fllCmdAt`**（默认 **-1 = 不建模**；进入指挥状态的共鸣解放技能库**无伤害条目** ⇒ 缺事件源、不猜）、漂浮**不改变**登场判定（仍 `opts.onfieldChr`）、C6 两条搬进 `stack.cmdEff.buff[]`（旧 id 未声明窗口照旧常驻 / `_cmd` 两条按 `scope` 二选一）、队友 `q` ⇒ 余响 +1（≤10 次）；`schema-check` 补 `isLiveCode`（`q` 通用 code、`codesOf` 未动）＋ S5 豁免带 `buff[]` 的容器。④ **逐层五闸**：L1 **680** / **1220/1220·漂移 0/0·exempt 1**（闸0 60/**394**/296/181/288/1、闸1b 逐字、闸2 19/19）/ **H=0 W73（S3 72/S4 1）** / **452 rules·24 档位·44 字段·踩点 0** / 指纹 vs `j131` **4229·差 0·硬失败 0**；L2 **681** / 1220 同 / H=0 W73 / **455 rules·24·44·0** / **4229·0·0**。⑤ **冲突 4 处按语义解**：WORKLOG 行全留、MEMORY 两条目全留、**112 两 lane 都写 §7.147** ⇒ j129 保留 §7.147、j130 顺延 **§7.148**、集成 **§7.149**、旧 §7.130 表内指针改 §7.148；`test-engine.mjs` **自动合并**（C684→C685 顺序、`node --check` exit 0、**681 = 679+1+1**）、`schema-check.mjs` 与 `data/{机制-状态,增益-BUFFS}.js` 与 lane-j130 **逐字节相同**；98 自动合并无撞号（j129 §35.4 / j130 §56 并存），26 号 §4.151 随合入。⑥ **重生成** 60/296/181/288/**394**；**61 文件 +252−336 = 60 卡仅戳记 + manifest**；**394 轴逐字节不变**、**60 卡去戳记 0 差异**、`relock.oldValues` **0 条**、history 10 条（新条带 reason；首跑漏 `--reason` ⇒ 复位后带 reason 重跑，空条未入库）；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑦ **指纹 vs `j131` = 差 0/硬失败 0 ⇒ 条件不达（D396）**，两条独立证据：指纹唯一「持同奏→切人→手写延1」形状在锁暝轴（7 链×23 行），每条 `r01@9 → 心 变1@10 → 锁暝 延1@11`，**Δt=1.0s > 0.3s** ⇒ 去重窗不触发；弗洛洛 chain 6 的 9 行仍带旧 id（`ch__6_vuln_25`/`ch__6_elem_26` 各 9 次）、`_cmd` **0 次** ⇒ 默认 -1 走旧口径（C685 ⑥ 等价臂逐位相同）。新档 `_backup\wave7\post\fp-archive-wave7.json`（tag **`wave7`**、git `b8df23f`、236 段/4229 行/事件 27、2,734,916 B），自比差 0；守门 = **C684 八组 + C685 七组**。⑧ **九闸** `verify-all --tag wave7-final --vs-archive <新档>` ⇒ **9/0/0 · 60.7s**（baseline **1220/1220**·闸0 ✓·闸2 19/19｜test-engine **681**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）。⑨ **受限令牌档**：两轮（第一轮 `36a1c1948e22ec07e5` 跑窗内 HEAD 被本会话文档提交推进 ⇒ **作废重跑**）；权威 = 子会话 **`08757a709a1390d715`**（`workspace-write`，工作区 = 项目根，**HEAD `97ed496` 跑前=跑后**）串行四闸 exit 0 —— **681 / 1220·漂移 0-0·exempt 1（闸0 60/394/296/181/288/1、闸1b 三处逐字、闸2 19/19、闸1c 140）/ `结构契约通过` H=0 W73 / 236 段·4229 行·事件 27·差 0·硬失败 0**；**12 件受测件哈希+字节 0 项不一致**；**3 条 EPERM 子判据跳过**（C454 CLI / C672 ④ / C678 ④，跳过 ≠ 通过，完全访问档已真跑）。顺带记：`baseline-run` 闸0「注入 288」与汇总行「注入 289 / 输出轴 390 / 预设 4」的差在 `j131-final` 日志**逐字相同** ⇒ 既有口径差、非本批引入。⑩ **J-129 / J-130 双结案**；`DATA_APPROX` **+0/−0**（仍 28 / wired 13）；**无新增 J**；**field 两项待裁不实现**；`ui-v2` **0 行改动** ⇒ 未跑 UI 测试、未构建 dist。边界：j129 窗口锚 = 手写行自己的时刻 / 窗内两行只给最早那条 / 同奏过期再切人仍 0 道；j130 三件仍不建（赫卡忒本体伤害缺【乐声】⇒ 低估、同名声骸一次缺声骸名 ⇒ 高估、「攻击提升120%」属另一缺口不夹带）+ 单窗口 + 40% 支只能用 `auto` 行。⑪ 报告 `_work\wave7-integration.md`。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/j129 结案 —— J-129「手写延1 落在切人后 0.3 秒内时雷痕为 0」已修（`handOutro` 门票 ＋ `_autoSummonArm` 唯一落地口，C684 · v598）**（独立克隆 `C:\002START\ww-parallel\lane-j129`、分支 `parallel/j129`、基线 `1bb2785`；派单 01:42）。① **病灶**：`duetOnSwitch` 的 0.3 秒去重窗把「代施延1」吃掉（轴上已有手写行 ⇒ 不代施），而那条手写行**三道门全关** —— 切换那一拍已 `duet.hold.delete`（它自己的 `duetOnSwitch` 读到 `hadDuet=false`）、静态 `auto.gate.noSwitch` 判「`r01` 与延1 之间隔着那一拍切人」失败、`sw.extra` 分支不走手写轴行 ⇒ **雷痕 0 道**（应 6 道）。② **改法（引擎 4 处 +63 −13，不新增口径、不补静态猜门、不认角色名）**：把原来内联的 0.3 秒谓词**原样**抽成唯一出处 `_handOutroRow`；`duetOnSwitch` 一次判定两用 —— 没命中 ⇒ `out.extra`（旧口径一字未变）、命中且那条行**严格晚于**切换时刻 ⇒ `out.handOutro`（发「切换前确实持有同奏」的门票，同拍/切人之前**不发**）；主循环 `sw.extra` 分支后**只登记**门票、`if (duet && !ev.auto)` 开头**消费**（`delete` 后派发），代施臂原 9 行内联收成同一个 `_autoSummonArm`（= `planAutoSummons` + `spliceRuntimeEvents` 的唯一落地口）。两条臂从此**互斥且必有一条**。③ **判定（C684 八组）**：窗内 0.2/0.3 秒 ⇒ **6 道 `[4,5,6,7,8,9]`**、全 `auto`、`mult 59.65`、**与「无手写行」的代施臂时刻与每道伤害逐位相同**、`duet.outros` **为空**（归属判据）；窗外 0.5 秒 ⇒ 6 道 `[3.5,4.5,5.5,7,8,9]`（代施臂）且与**同刻占位行**臂逐位相同；同拍 ⇒ 6 道（**不是 12**）；切人之前 `1.8` ⇒ 6 道 `[3..8]`；无同奏 / 触发源全在 8 秒窗外 ⇒ 0 道；8 触发源仍截到 6 道。④ **反向两发（文件级、逐字节还原，窗口 01:51:13–01:52:43）**：A 门票发放换 `void 0` ⇒ `test-engine` **唯一 C684 红**（窗内两臂 0 道、窗外/同拍/切人前全绿）；B `> t` 改 `>= t`（同拍也发票）⇒ **唯一 C684 ④ 同拍 12 道**；另数据侧三发（摘 `延1.auto` ⇒ 0、`holdDur=0` ⇒ 0、`times=3` ⇒ 3 道 `[4,5,6]`）还原逐位。⑤ **四闸 + phase-fields**：`test-engine` **680**（679→680）｜`baseline-run` **1220/1220·漂移 0/0·exempt 1**（闸0 60/**394**/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）｜`schema-check` **H=0 · W73（S3 72 / S4 1）**｜指纹 `--vs-archive`（pre 档 = `HEAD` worktree 现跑）**60 角色 / 236 段轴 / 4229 行 / 事件 27 · 差异 0 / 硬失败 0**｜`phase-fields` **452 rules（通用块 14/7 块）· 24 档位 · 44 字段 · 踩点 0**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **爆炸半径普查**：全库带 `auto.times` 的伤害条 3 条（坎特蕾拉 `a41` / 折枝 `r1` / 锁暝 `延1`）、能持同奏 3 人（今汐/锁暝/心）、**延奏带 `auto` 的只有锁暝** ⇒ 门票只会落到锁暝。⑦ **覆盖面（照实记）**：指纹与 `baseline-run` **结构性看不见**（全库没有该形状轴卡）⇒ 0 差异属**条件不达**，守门 = **C684**；集成批可加 `锁暝.jzCast`（代施臂）/ `锁暝.jzCastHand`（切人后 0.2 秒手写延1）一对（两者数值逐位相同，作用是「把形状钉进指纹」）。⑧ **边界**：窗口锚 = **手写行自己的时刻**（切人与手写行之间的手写行不进本窗口触发源）；窗内写两行只给最早那条发票（仍 6 道）；同奏过期再切人 ⇒ 0 道（门不达）；`Mech.seedAxis` 仍看不见运行时插入事件。⑨ **J-129 结案**；98 号 **§35.4**、112 号 **§7.147**、26 号 **§4.151（D489/D490）**；报告 `_work\parallel-lane-j129.md`。**未跑 verify-all／两档／domtest、未构建 dist、未重生成基准卡、未碰主仓库、未推送**。
- 2026-12-06：**parallel/j130 结案 —— 弗洛洛【指挥状态】：24 秒真窗口 ＋ 漂浮期间登场判据 ＋ 后台强化攻击 → 余响（C685）**（独立克隆 `C:\002START\ww-parallel\lane-j130`、分支 `parallel/j130`、基线 `1bb2785`；派单 01:42；**引擎 html 0 行改动**，`sha256 EC0952FF…414D13` / 1,304,203 B / CRLF 0 跑前=跑后）。① **核清三件**：**24 秒窗口**——进入指挥状态的那条共鸣解放（**往日深渊的圆舞曲**）在技能库里**没有伤害条目**（`r1` 是「谢幕」的伤害；20 条 code 里没有它）⇒ **缺事件源** ⇒ 开窗时刻走**轴级输入 `fllCmdAt`**（默认 **-1 = 不建模**，不猜）；**漂浮期间登场判据**——漂浮**不改变**登场判定（原文把它写成同一指挥状态下的两支 + 「若切换回弗洛洛，提前结束指挥状态」收口）⇒ 判据仍是 `opts.onfieldChr`（与 C664 同一份）；**余响获取**——①「不为登场角色」施放强化攻击（C664 已真判、本批未动）② 指挥状态期间**队友施放声骸技能(`q`)** ⇒ 赫卡忒强化攻击 ⇒ **+1 层（至多 10 次）**。② **落地（只动声明 `data\机制-状态.js`）**：`res.cmdAt/cmdUntil/cmdEcho/cmdEff` 四项 ＋ `stack.cmdEff` 四条窗（`ch__6_vuln_25`/`ch__6_elem_26` **从静态 `DATA_BUFFS` 搬进来**，id/name/乘区/数值一字未改，未声明窗口时用；`_cmd` 两条用 `scope:"backstage"|"onfield"` 表达两支）＋ 规则三条（谢幕 `r1` 关窗 `after` 档、轴级事件 `fieldEnter` 关窗、队友 `q` ⇒ 余响）；`DATA_AXIS_FIELDS._axis` 加 `fllCmdAt`。③ **C685 七组**（形状/窗口内外/登场判据/后台强化攻击/关窗与链门/**旧轴0漂移**/反向四发）`test-engine` **679 → 680**；判据不抄实测：`legacy/inSelf` 伤害比 **1.4**、`inSelf−窗口外` 的 `dmgMult` 差 **0.6**、余响进伤害 = `a11` 的 `mult` 差 **82.55×1.75=144.4625**、边界 24.2 在窗内 / 24.2001 在窗外。④ **四闸 + matrix**：**680** / **1220/1220·漂移 0/0·exempt 1**（闸0 60/394/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）/ **H=0 W73（S3 72/S4 1，未新增）** / 指纹 vs 基线 `1bb2785` 现跑档 **236 段·4229 行·事件 27·差异 0·硬失败 0** / `phase-fields` **455 rules·24 档位·44 字段·踩点 0**。⑤ **旧轴 0 漂移三层证据**：`baseline-run` 1220/1220 漂移 0/0（四条 KPI 一位未动）＋ 指纹 0 差异 ＋ C685 ⑥ **旧口径等价臂**（历史静态条目塞回 + 清空容器 ⇒ `cum`/每击 `dmg`/`buffIds` 逐位相同）。⑥ **改口 3 处**（C177 抽样 `ch__6_elem_26`→`ch__5_elem_81` 搬家、C416 轴级 +`fllCmdAt`、C660 stack 25→26 / none 4→5），判据均未放宽；**脚本两处小修**：`schema-check` 补 `isLiveCode`（`q` 是通用合成 code，`codesOf` 本体未动）＋ S5「死声明」豁免**带 `buff[]` 的 stack 容器**（都有反向自证：C336 反向发仍判红）。⑦ **边界四类**：赫卡忒那一下的**本体伤害不建**（取决于未建模的【乐声】6 枚队列 ⇒ 低估）｜「同名声骸仅可触发1次」不建（事件面无声骸名 ⇒ 高估）｜【指挥状态】「**攻击提升120%**」全库从未建模、属另一条缺口、**不夹带**｜40% 那支只能用 `auto` 行表达（UI 轴行无 `auto` 字段）。⑧ **J-130 结案**；`DATA_APPROX` **+0/−0**（仍 28/wired 13）；无新增 J；112 **§7.147**、98 **§56**、98 §9.12 抬头改写；报告 `_work\parallel-lane-j130.md`。**未跑** verify-all／两档／domtest、**未构建** dist、未碰主仓库、未推送。
- 2026-12-06：**J-131 唯一集成 —— `parallel/j131` 合入 ＋ 全量重生成 ＋ 两档验收**（派单 01:00；主库起点 `6c6ab05`；lane 克隆 `C:\002START\ww-parallel\lane-j131`、分支 `parallel/j131`、提交 `c9bc014`，**父提交 = 主库 HEAD** ⇒ cherry-pick 退化为 fast-forward 等价、新哈希 `a707f37`、树逐字节相同、只多认领行；本会话为 J-131 唯一集成会话）。① **提交**：`fce8722`(认领)→**`a707f37`**(C683，10 文件 +625 −21，**1 冲突**)→**`24bdbce`**（终态全量重生成：394 轴 / 60 卡仅戳记，61 文件 +250 −334）→checklist 抬头→docs；**C683 一字未改**，112 **§7.146**、98 **§55**。② **病灶/修法**：事件原按「时刻 ≤ 本行」**整批**派发在 `Mech.enter` 之前 ⇒ 轴首「down→revive→才开打」时 `enter` 在复活后执行、`res.downed` 已回 0 ⇒ 多给 1 层【凝识】；修法 = **只动派发切分点**（行首 `while` 在「晚于本行进战点」处 `break`，`Mech.enter` 块后补派那一段并 `modeTLCursor(ev.t)`），**`Mech.enter` 位置/函数体一字未动**、不认角色名；无待派进战点 ⇒ `_nextEnterT = Infinity` ⇒ 与改前逐位同构（引擎 **+24 −1**，`sha256 ec0952ff…414d13` / 1,304,203 B / CRLF 0）。③ **语义**：凝识 `1→0`、标记 `1→0`、锁定 `4→3`、`a11` deep `0.28→0.21`（比值恰 `1.28/1.21`）、累计 `6,420.816217966889 → 6,254.868406260877`；「down→开打」仍压掉开战 1 层。④ **合入后五闸**：**679**（`全部通过 (679 项)`）/ **1220/1220·漂移 0/0·exempt 1**（闸0 60/**394**/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）/ **H=0 W73** / **452 rules·24 档位·44 字段·踩点 0** / 指纹 **4229·差 0·硬失败 0**（对 `evclose`）。⑤ **重生成** 60/296/181/288/**394**；**61 文件 +250 −334 = 60 卡仅戳记 + manifest**；**394 轴逐字节不变**（含新卡）、**60 卡去戳记 0 差异**、`relock.oldValues` **0 条**、history 10；四条 KPI 一位未动（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **新卡** `清宵@c0.j131Boundary` **45,186（raw 45,185.931）/ 2 命中 / 2 事件**；轴卡 **393→394**。⑦ **指纹 vs `evclose`（236 段/4229 行/27 事件）= 差异 0 / 硬失败 0 ⇒ 条件不达（D396）**：`AXES` 无 `down`；唯一走进新分支的 `evcovLong.revive@0.1` 所属队伍无 `on:"enter"` 规则、首行无 `pre/flag`。新档 `_backup\j131\post\fp-archive-j131.json`（tag **`j131`**、git `a707f37`、236 段/4229 行/事件 27、2,734,915 B），自比差 0。守门 = C683 六组 + 新卡（lane A 发唯一红项）。⑧ **九闸** `verify-all --tag j131-final --vs-archive <新档>` ⇒ **9/0/0 · 59.4s**（baseline **1220/1220**·闸0 ✓·闸2 19/19｜test-engine **679**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；**交付 HEAD `cd06a5a` 复跑 `j131-final-head` 9/0/0 · 64.4s**（逐项逐字相同、跑后 `git status` 干净）。⑨ **受限令牌档**子会话 **`0533de563f4a2ccabf`**（`workspace-write`，HEAD `24bdbce` 跑前=跑后）**四闸 exit 0**（679 / 1220·漂移 0-0·exempt 1 / `结构契约通过` H=0 W73 / 236 段·4229 行·事件 27·差 0），**12 件受测件哈希 0 项不一致**；**3 个子判据 `EPERM spawnSync` 跳过**（C454 CLI / C672 ④ / C678 ④，跳过 ≠ 通过，完全访问档已真跑）。⑩ **J-131 结案**（98 号 §54 边界③ 销账）；`DATA_APPROX` **28 / wired 13**；无新增 J；`ui-v2` 0 行改动 ⇒ 未跑 UI 测试、未构建 dist。四条边界：只排序不做「时间旅行」/ 同一行多进战点仍旧口径；同刻仍事件优先；`modeTLCursor` 兜底行只被源码锚守；指纹 0 差异属条件不达。⑪ 报告 `_work\j131-integration.md`。**未夹带 `_export/` 与 `ui-v2.zip`、未推送**。

- 2026-12-06：**parallel/j131 结案 —— J-131「进战作用点」与轴级事件按时刻排队（C683）**（独立克隆 `C:\002START\ww-parallel\lane-j131`、分支 `parallel/j131`、基线 `6c6ab05`；派单 00:42）。① **病灶**（C682 §8.3 登记的那条边界）：主循环把「时刻 ≤ 本行」的事件**整批**派发在 `Mech.enter` 之前 ⇒ 轴首「down → revive → 才开打」时 `Mech.enter(0)` 在复活之后才跑，清宵 `on:"enter"`（`if:"res.downed < 1"`）白多给 1 层【凝识】。② **修法（引擎 2 段 / +24 −1，`Mech.enter` 执行位置一字未动、不认角色名）**：事件派发按「时刻」在进战点处切两段 —— 时刻 ≤ `_nextEnterT` 的仍在本行开头派（**同刻事件仍在前**，C682 口径不变），时刻晚于进战点但仍早于本行的挪到 `Mech.enter` 之后、`stateTick` 之前；本行没有待派进战点 ⇒ `_nextEnterT = Infinity`、一次都不 break ⇒ **与改前逐位相同**。③ **语义结果**：`down@0.5→revive@1.2→z01@2→a11@3` 由 `1,4,1`（凝识/锁定/首击标记）变 **`0,3,0`**，`a11` 那一击比值恰 **1.28/1.21**、累计 **6,420.816217966889 → 6,254.868406260877**（−165.947811706012 = 该击差）；「down→开打」仍压掉开战 1 层；「enter→down→revive」逐位不变。④ **新卡** `rotation/清宵@c0.j131Boundary`（`rotation.extra`，走 `baseline-gen --chars=清宵 --relock=verified`）：`down@0.5→revive@1.2→z01@2→a11@3`，**cum 45,186（raw 45,185.931）/ 2 命中 / 2 事件**，轴卡 **393→394**；`manifest.relock` 新增一条 history（`oldValues []` = 既有卡数值 0 变动），`cards/清宵.json` 只换戳记。⑤ **C683 六组**（形状/源码锚 · down→enter · **down→revive→命中** · enter→down→revive · 旧轴 0 漂移 + 零伤 · 多进战点 `seed.combatAt=[3]`），`test-engine` **678 → 679**；判据不抄实测（③ 用 `deep = 0.02×锁定 + 0.05×min(7,锁定)` 自己推出 1.28/1.21 与「累计差 = 该击差」）。⑥ **反向自证两发（文件级，逐字节还原）**：A 退回改前引擎 ⇒ `test-engine` **唯一 C683 红**（`[false,false,false,true,true,false]`，C682 全绿）+ `baseline-run` **唯一红 = 新卡**（1219/1220）；B 只删模态游标兜底行 ⇒ 只有 C683 **形状组** 红、数值面全绿（如实登记「这行只有源码锚守」）。⑦ **五闸**：`test-engine` **679**｜`baseline-run` **1220/1220·漂移 0/0·exempt 1**（闸0 60/**394**/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）｜schema **H=0 W73（S3 72/S4 1）**｜`phase-fields` **452 rules / 24 档位 / 44 字段·踩点 0**｜指纹 `--vs-archive j131-pre` **60 角色/236 段/4229 行/事件 27·差异 0·硬失败 0**。⑧ **旧轴 0 漂移**：四条 KPI 一位未动（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；真正走到新分支的既有卡只有 `千咲.lockFix*`（事件 1 < 首行 3）与 `丹瑾.evcovLong`（0.1 < 0.4），队伍里都没有 `on:"enter"` 角色、首行也无 `pre/flag` ⇒ 读数逐位不变（**走得到但无感**，与"走不到"分开记）。⑨ **行尾事故（如实记）**：python `pathlib.write_text` 把 `test-engine.mjs` 的 LF 全量转 CRLF（`+116` 一度变 44,817/44,701），按 D191 用 `read_bytes().replace(b"\r\n", b"\n")` 写回后 `+116 −0`、`CRLF 0`，**五闸全部在最终字节上重跑**。⑩ 边界：`Mech.enter` 的 `env` 仍用自己的 `_enterT`；同一行多个进战点仍沿用「一行只调用一次、用最早的那个」旧口径；同刻仍事件优先；`ui-v2` 未跑、未构建 dist。**未跑** verify-all／两档／domtest、未碰主仓库、未推送。报告 `_work\parallel-lane-j131.md`。

- 2026-12-05：**事件体系收尾集成 —— C681 `switchTarget` ＋ C682 `down` ＋ C679 穗穗治疗事件 ＋ C680 模态技能筛选 四路逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 23:57；主库起点 `2e323095`，四路共同基点同为 `2e323095`；本会话为**事件体系收尾唯一集成会话**）。① **提交**：`3591d03`(认领)→`c873f8a`(C681，11 文件 +486 −19，**1 冲突**)→`7bc39b9`(C682，12 文件 +548 −42，**7 文件/14 块冲突**)→`066749f`+`58bc9e7`(C679，11 文件 +1399 −60 ＋docs，**4+2 块**)→`4e8626c`+`004f49e`+`2995d31`(C680，13 文件 +471 −22 ＋fix ＋docs，**3+1 处**)→**`527df30`（终态重生成：393 轴 / 60 卡仅戳记，61 文件 +253 −253）**→docs；C 一字未改，112 **§7.145**、98 **§54**。② **事件体系五类→七类**：`EVENT_KINDS` 加 `switchTarget`/`down`；同批同源改到原版 `EVENT_KIND_META`、`schema-check` 的 `EV_KINDS`/`write` 白名单/`targetClear`、`phase-fields`（`switchTarget/pre` 第 23 档 + `down/pre` 第 24 档 ⇒ **24 档位 / 44 字段**）、Vue `EVENT_TYPES`、`ui-v2/README.md`。③ **逐层五闸**：L1 **675**/1217·0-0·exempt1（闸0 391）/H=0 W73/**447·23 档·0**/4229·0｜L2 **676**/1217（391）/H=0 W73/**450·24·0**/4229·0｜L3 **677**/**1219**（闸0 **393**）/H=0 W73/**452（通用块 14/7 块）·24·44·0**/4229·0｜L4 **678**/1219/H=0 W73/452·24·0/4229·0。④ **冲突 15 处全按语义解**：L2 `html` 的 `EVENT_KINDS`/`EVENT_KIND_META`/形状注释、`phase-fields` 两档 + `WHEN_SUBKEY_ONLY` + 短名、`schema-check` 三处名单、`test-engine` 的 **C666 ① 逐字全等断言跟到七类** + 尾块 C681→C682、`axisEvent.js` 两条都留；L3 尾块 **C681→C682→C679**、`eventStep` hooks **`targetSwitch` 与 `healLog` 两行都留**；L4 尾块 **C679→C680**。**判据不放宽**的语义增量：`heal` 文案改「轴级事件档（七类点名）」（判据仍 `EV_KINDS.indexOf`）、`axisEventDown.test.js` 名单六→**七类**（`004f49e`）、README 补 `down`、C681/C682 的 shape 名单补齐。⑤ **重生成** 60/296/181/288/**393**；**61 文件 +253 −253 = 60 卡仅戳记 + manifest**；60 卡去戳记 **0 内容差异**；**393 轴逐字节不变**；`relock.oldValues` **0 条**（无数值变动、不先回退）；**四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **新卡**：`ssCsOn` **48,235**（2 命中/2 事件）↔ `ssCsOff` **47,726**（2/1）。⑦ **指纹 vs `evlast`（236 段/4229 行/27 事件）= 差异 0 / 登记 0 / 硬失败 0 ⇒ 条件不达（D396）**，三条证据：指纹带事件的只有 `evcovLong`(15) 与 `lsModeLong`(12)、**无 switchTarget/down**；`data\` 的 `event:"switchTarget"` 0 处、`event:"down"` 3 处全在注释、`方案-预设.js` 0 处事件、`heal` 只在 `suisui_cs` 块；新卡不进指纹。新档 `_backup\evclose\post\fp-archive-evclose.json`（tag **`evclose`**、git `2995d31`、60 角色/236 段/4229 行/事件 27），自比差 0。⑧ **九闸** `verify-all --tag evclose-final --vs-archive <新档>` ⇒ **9/0/0 · 59.7s**（baseline **1219/1219**·闸0 ✓·闸2 19/19｜test-engine **678**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）。⑨ **受限令牌档**子会话 **`fb46ef0f796b636737`**（`workspace-write`，HEAD `527df30` 跑前=跑后）**四闸 exit 0**（678·FAIL 0 / 1219·漂移 0-0 / H=0 W73 / 236 段·4229 行·事件 27·差 0），**12 件受测件哈希 0 项不一致**；**3 个子判据 `EPERM spawnSync` 跳过**（C454 CLI / C672 ④ / C678 ④，跳过≠通过，完全访问档已真跑）。⑩ **ui-v2**：定向 **13/13**、**全量 102/102·0 失败·0 跳过**（36.4s）；**未构建 dist**。⑪ **登记/边界**：**J-131 只登记不实现**（`down` 与 `enter` 执行点先后，改它要整体前移 `Mech.enter`、与旧轴 0 漂移冲突）；`DATA_APPROX` **28 / wired 13**；`switchTarget` 单怪不支持/不做残伤结算、`down` 不是死亡系统且恢复不补层、润物无时长/春生不建层/生命门只判一次、模态过滤只是 UI 可放性。⑫ 交付 HEAD `7efa322` 复跑 `--tag evclose-final-head` ⇒ **9/0/0 · 59.9s**（逐项逐字相同；只含文档与生成件头信息）；末位 docs 只动 Markdown ⇒ 受测件 0 变动、不另复跑。⑬ 报告 `_work\event-close-integration.md`。**未夹带 `_export/`/`ui-v2.zip`、未推送**。

- 2026-12-05：**parallel/switchtarget 结案 —— 第六类轴级事件 `switchTarget`（多目标切换，C681）**（独立克隆 `C:\002START\ww-parallel\lane-switchtarget`、分支 `parallel/switchtarget`、基线 `2e323095`；派单 23:29／23:33 转达）。① **契约**：轴行 `{t, chr, event:"switchTarget", target}`（`target` 唯一载荷、事件行无 `skill`、零伤）；`EVENT_KINDS` 五类→**六类**，`EVENT_KIND_META` 与 phase-fields 第 **23** 档 `switchTarget/pre`（= `EVENT_READS`，与 `lockOn/pre` 逐项相同）。② **引擎 6 处**（html **+128** 行，CRLF 0）：`Mon.switchTo`（**唯一实现**，`canonTargetKey` 归一后落到队列某一只；**不推** `MON_SWITCHES`）+ `Mon.noteClear`（清状态取证）；`_fireEvent` 的 switchTarget 分支 = **切目标 → 清 `targetState` 整表 + 偏谐槽 → `syncTargetScoped`**，全部在 `Mech.eventStep` **之前**（同一条事件的 `on:"switchTarget"` 规则看到的就是新目标，可以立刻给新目标写状态）；`eventStep` 的 `targetKey` = 切换后 `currentTargetKey()` + `log.fromTarget/switched/switchReason` + 新表达式变量 **`evFromTarget`**；`_swBlocked` 时**一条规则都不跑**。③ **fail-closed 四种**（`mon.events.switchMiss.reason`）：`single`（队列空 = 单怪默认态，不新建假目标）/ `unknown`（未知名不猜）/ `same`（含**缺 `target`** ⇒ 归一成当前目标）/ `dead`（尸体不接）——`changed:false` 时 idx 不动、状态一字不清。④ **`nextChr`/`forNext` 不重建也不需要重建**：事件行本来就被 `_axisPlay` 摘掉、不进 `fullAxis`；C681 ④ 用「事件行 `chr` 写成同队第三人」的对照臂钉住（`qingyun_atk_散华` 的 `forChr` 两臂都是「西格莉卡」、`cum 1129.2043722942078` 逐位相同）。⑤ **C681 七组**（形状／单怪+零伤／转火+同刻轴序／forNext／目标状态／未知+缺target+尸体／反向三发），`test-engine` **674 → 675**；读数：`idx 0→1`、`switch{vía:event}0→1`、`clear{stacks:1, hgFrom:90}`、镜像 `jiao 31→-99→31`、同刻 `32 vs -99`、规则写新目标 `102/103`、零伤 `cum 171.5339310105008` 两臂相同、偏谐 `hgFrom 2.8 → 2.8`；反向「摘 `Mon.switchTo` ⇒ 退化成无事件臂 / 摘 `Mon.noteClear` ⇒ 状态照清只少证据 / 还原逐位」。**改口 1 条**：C666 ① 事件表由五类改六类（仍是逐字全等，未放宽）。⑥ **静态**：`schema-check` `EV_KINDS` 加第六类、**硬错误**（`switchTarget` 缺 `target`）、`_eventWrite`/`write.targetClear` 由五档扩到六档、`hpAfter` 警告。⑦ **Vue**：`axisEvent.js` 加 `switchTarget:'切换目标'` + `normalizeEventRow` 必填 `target`；`AxisEventDialog.vue` 目标输入 `required` + 专属提示；`tests/axisEvent.test.js` 新增 1 条契约测试（标题五类→六类）；`ui-v2/README.md` 事件类型表。⑧ **四闸 + phase-fields**（日志 `.jxai\tmp\switchtarget\*.log`）：`test-engine` **675** / exit 0｜`baseline-run` **1217/1217·漂移 0/0·exempt 1**（闸0 60/391/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）｜`schema-check` **H=0 W73（S3 72/S4 1，未新增）**｜`migrate-fingerprint --vs-archive`（pre 档 = `git archive 2e323095` 副本现跑）**60 角色/236 段轴/4229 行/事件 27·差异 0·硬失败 0**｜`phase-fields` **RESULT: PASS·踩点 0**（447 rules / **23 档位**）。⑨ **边界**：单怪默认态结构性不支持｜只清目标状态、不做旧目标残伤结算｜静态面查不到「目标此刻在不在队列」（运行期 `switchMiss` 记账）｜Vue 全量测试未跑（无 `node_modules`、派单不构建 dist）｜不跑 verify-all/两档/domtest、不推送。报告 `_work\parallel-lane-switchtarget.md`。
- 2026-12-05：**parallel/down 结案 —— 第六个轴行事件 `down`（失去意识）＋清宵【凝识】改成「按事件停止获取 / 当拍清层」（C682）**（独立克隆 `C:\002START\ww-parallel\lane-down`、分支 `parallel/down`、基线 `2e323095`；派单 23:29）。① **引擎 2 处 / +7−2**：`EVENT_KINDS` 五类→**六类**（末位 `down`，同一个 `Mech.eventStep`，不新增分支、不认角色名）+ 原版 UI `EVENT_KIND_META` 加「失去意识」行；事件仍零命中零伤、同刻早于命中。② **数据 +51−11（引擎 0 行）**：清宵新增 `res.downed`（`max:1`，**init = `axisVal('qingDown') > 0 ? 1 : 0`**）+ 三条规则 `on:"down"`（置 1 + 清 `ningshi`）/`revive`/`fieldEnter`（置回 0）；**三道门改读 `downed`**（`enter=res.downed < 1`、`defeat=… && res.downed < 1`、常驻清层 `res.downed > 0 && res.ningshi > 0`）；`qingDown` 轴级输入**保留**、降级为初值/旧档兼容。③ **静态**：`phase-fields` 新增 `down/pre` 档（同一份 17 字段 `EVENT_READS`，22→**23 档位**）；`schema-check` 的 `EV_KINDS`/事件 `write` 白名单/`targetClear` 名单同步。④ **Vue**：`EVENT_TYPES` 加 `down:'失去意识'`（编辑器/行摘要/导入导出全链自动覆盖）+ 新增**零依赖**定向测试 `ui-v2/tests/axisEventDown.test.js` **2/2 通过**（含引擎 `EVENT_KINDS` 与「失去意识」行模板的源码锚）。⑤ **C682 七组全绿**：当拍清层 `{n:1,d:0,u:30}→{0,1,30}`、之后击败仍 0、首击臂 `4,1,1` vs `3,0,0`、`revive`/`fieldEnter` 恢复后击败给 9（不凭空补层）、旧轴 `1,4,1,0` 与 `qingDown=1` 的 `0,3,0` 逐位不变、纯事件 `hits 0/cum 0`、真轴插两行 `6011.51894231912` 逐位相同、同刻前/后轴序读数相同、三发内存反向 + 未知类型拒收。⑥ **改口 4 处不放宽**：C666① 六类名单、C638「失去意识规则 0→1 条且清层」、C571 三处形状变量名、C657 四处定位串改 `downed`（读数断言一字未动）。⑦ **反向两发文件级**：摘引擎 `down` ⇒ 只 C666+C682 红（`3AE23925…`/1,282,872 B/CRLF 0 还原）；删数据 `on:"down"` ⇒ 只 C638+C682 红（`93E9B40F…`/784,313 B/CRLF 8722 还原）；schema 注入合法 `down` 行 exit 0、加 `skill` 后 exit 1（2 条硬错误，`方案-预设.js` 逐位还原）。⑧ **四闸+矩阵**：`test-engine` **675**（674→675）｜`baseline-run` **1217/1217·漂移 0/0·exempt 1**（闸0 60/391/296/181/288/1、闸1b 逐字、闸2 19/19）｜schema **H=0 W73（S3 72/S4 1 未新增）**｜指纹 `--vs-archive down-pre` **60 角色/236 段/4229 行/事件 27·差异 0·硬失败 0**｜`phase-fields` **450 rules / 23 档位 / 43 字段·踩点 0**；**四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131），**无卡重锁、无生成件改动**。⑨ **边界**：`down` 只派规则不动 HP/死亡；恢复只开门不补层；★ **`enter` 执行点仍在首行行首** ⇒ 「先倒地→复活→才开打」会多给 1 层（语义应为 0）—— 本批不改（会影响清宵/达妮娅/心/景燃 四家 `enter` 次序、与「旧轴 0 漂移」冲突），**建议集成会话登记 J-131**；事件按主体派发（别人倒地不碰她）。⑩ 报告 `_work\parallel-lane-down.md`。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送**。
- 2026-12-05：**parallel/suisui 结案 —— 穗穗【润物】/【春生】：`fieldEnter` 事件消费者 ＋ 数据侧「治疗」事件源（C679）**（独立克隆 `C:\002START\ww-parallel\lane-suisui`、分支 `parallel/suisui`、基线 `2e323095`；派单 23:29）。① **口径**：98 号 §21.1 挂了一整轮的「春生治疗」按原文接上 —— 三件原语（EV1 `fieldEnter` / C679 条件性治疗 / C677 `hpNow-hpMax-hpPct`）全齐，**不是近似**；治疗量只进 `healTotal`（25 号 §8-D1），改乘区的是**事件**那一层。② **落地**：数据 `DATA_STATES_GENERIC["suisui_cs"]`（**无 `whenSet`** ⇒ 全队每人一份状态）两条规则 —— 穗穗 `e11`/`变1` → 全队 +1 层【润物】（`res.runwuIcd` 25 秒）；该角色 `fieldEnter` 且持有润物 → `take` 1 层 + 两条 `heal`（润物 `ticks:1` 1144+6.24%；春生 `ticks:10, per:2` 62+0.34%、`if:"hpPct < 1"`；均 `by:"穗穗"` + `chainMul:[{chain:4,mul:1.5}]`）。引擎 3 处：`_healRecord`（规格归一）＋ `_steps.heal`（只认 `hooks.healLog`）＋ `runSimulation` 的 `_healSetWindows`（套装窗唯一出处，技能路原样搬入）/`_healFired`（三类消费者唯一派发点：套装 p5 动态窗 · 静态 `trigByHeal` 条目 · 栖霞饮露【生漪】标记）/`_fireEvent` 收 `healLog` 即派发。③ **实测**：润物 1 跳 + 春生 10 跳 ⇒ `healTotal` **3,780.041216 / jumps 11**；满血只 **1 跳**（2,449.248256）；4 链 ×1.5 = **5,670.061824（比值 1.500000000）**；窗口 `set_yin_atk_穗穗 [1.2,51.2,0.15]`、`set_xg_atk_穗穗 [1.2,25.2,0.20]`、星序协响 `wp:穗穗:0 [1.2,51.2,0.14]`、生漪 `[1.2,6.5,0.20]`；Δcum(有/无 fieldEnter) **54.2538**、套装 `none` 差 **0**；25 秒 ICD 序列 jumps **2**。④ **成对轴** `ssCsOn` **48,235** ↔ `ssCsOff` **47,726**（只差一条事件行），轴卡 **391→393**。⑤ **闸**：`test-engine` **675**（+C679 六组；C494 切块锚点搬到 `_healSetWindows`、C515⑦/C516②/C517② 逐字期望 +`suisui_cs`，判据未放宽）｜`baseline-run` **1219/1219·漂移 0/0·exempt 1**（闸0 60/**393**/296/181/288/1）｜`schema-check` **H=0 W73**｜`migrate-fingerprint` **4229 行·差 0**（另对主库 `evlast` 档 236 段/4229 行/27 事件 `--vs-archive` ⇒ 差异行 0/硬失败 0）｜`phase-fields` **449 rules（通用块 14/7 块）· 踩点 0**；四条 KPI 一位未动。⑥ **反向三发**（文件级、逐字节还原）：摘 `res.润物 >= 1` ⇒ baseline **1218/1219**（唯一红 `ssCsOn`）；摘 `_healFired` 派发 ⇒ **唯一 C679 红** + baseline 同上；`heal` 挪到 `hit` 档 ⇒ schema **H/S5 ×1** + phase-fields **踩点 1**（`机制-状态.js:462`）。⑦ **顺带修**：`phase-fields.locateGenRuleLines` 锚点 → `window.DATA_STATES_GENERIC`（旧写法取全文第一次出现，`ruleStarts` 扫不到任何块 —— HEAD 上实测 `blocks: 0` ⇒ 通用块行号永远 `?`）。⑧ **登记/边界**：**无新增 J**；`DATA_APPROX` **+0/−0**（仍 28/wired 13）；98 号 **§53**（§21.1 改「已接线」）、112 号 **§7.144**。三条边界：润物**原文没给时长** ⇒ 「留到被登场消耗」（不猜）；春生**不建层数资源**（10 层 = `ticks:10, per:2`，不驱动乘区；重复消耗按「再开 10 跳」）；生命门**只判一次**（引擎无治疗回升 HP 通路）。**仍挂**：延奏【翾舞】「每隔一定时间」缺时长 + 缺【康衢之谣】code/场地窗口（与 `suisui_field` 同族）；治疗量势按 v586 裁定只做展示。报告 `_work\parallel-lane-suisui.md`。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送。**

- 2026-12-05：**parallel/modeui 开工 —— Vue 技能下拉模态筛选 + 轴行当前模态标签（C680）**（独立克隆 `C:\002START\ww-parallel\lane-modeui`、分支 `parallel/modeui`、基线 `2e323095`；数字助理 23:29 派发）。口径：技能可放性只按原文明确限定模态的分支过滤（心 变1/变4=电磁，变2/变3/变5/变6=同奏；爱弥斯/琳奈 e21=震谐）；洛瑟菈 a11/a21/a41 在两模态都只是伤害类型/附加效果变化，**不得按 `effectMode` 隐藏**，达妮娅亦无模态专属技能。时间线读取与引擎同源语义：默认模态来自 `echo.mode`，轴内 `modeSwitch` 按 `t <= 当前行.t` 生效、同刻取轴序最后一条；无模态角色不过滤。旧轴已有但当前模态不在候选里的技能保留下拉保留项，不阻断历史轴。新增 C680 与定向 UI 测试，四闸 + `phase-fields`，报告 `_work\parallel-lane-modeui.md`；**不跑** verify-all/两档/domtest，**不构建** dist。
- 2026-12-05：**parallel/modeui 结案 —— Vue 技能下拉模态筛选 + 轴行当前模态标签（C680）**（独立克隆 `C:\002START\ww-parallel\lane-modeui`、分支 `parallel/modeui`、基线 `2e323095`）。① 新增 `modeTimeline.js`：默认 `echo.mode` + 轴内 `modeSwitch` 时间线，`t<=当前时刻` 生效、同刻取轴序末条；无模态透传。② 只过滤原文明确限定模态的技能：心 变1/变4=电磁，变2/变3/变5/变6=同奏；爱弥斯/琳奈 e21=震谐；洛瑟菈 a11/a21/a41 两模态都只是类型/附加变化，全部保留，达妮娅不过滤。③ 桌面行下拉、手机选择器、底栏全部技能/快捷技能、轴行模态标签与 store 写回校验共用同一实现；旧轴当前技能不在候选时仍显示保留项，`replaceRows` 不过滤。④ C680 五组全绿，`test-engine` **675**；定向 UI **5/5**，相关回归 **13/13·0 失败·0 跳过**。⑤ 四闸+矩阵：**675 / 1217·漂移0-0·exempt1 / H=0 W73 / 4229行·差0 / 447 rules·踩点0**。⑥ 未改原版引擎/data/基准卡，四条 KPI 无数值变化；未跑 verify-all/两档/domtest、未构建 dist、未推送。实现提交 `a9924a7`，报告 `_work\parallel-lane-modeui.md`。
- 2026-12-05：**最后事件欠账集成 —— a21 动态类型（C676）＋ 事件目标键/modeSwitch 长轴指纹（C678）＋ HP 简单状态（C677）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 22:49；主库起点 `2dfd1e3`，三路共同基点同为 `2dfd1e3`；本会话为唯一集成会话）。① **提交**：`5987d88`(认领)→`7f57353`(C676，13 文件，**1 冲突**)→`3773d0c`(C678，72 文件，**6 冲突**；含 L2 全量重生成)→`fb1ae82`(C677，6 文件，**3 冲突**)→`476e508`(**终态重生成：391 轴 / 60 卡仅戳记**，61 文件)→docs；C 一字未改，112 **§7.143**、98 **§52**。② **逐层五闸**：L1 **672**/1216·0-0（闸0 390）/H=0 W73/447·0/4156·0｜L2 **673**/1217（391）/H=0 W73/447·0/4229·0（vs evremain 58 行/61 硬失败，有意）｜L3 **674**/1217/H=0 W73/447·0/4229·0。③ **冲突 10 处全按语义解**：test-engine 尾块 C676→C678→C677、MEMORY/WORKLOG 全留、生成件取 theirs 后全量重生成；**文本外判据无冲突**（C678 旧 234 段 0 漂移在 a21 合并后仍成立）。④ **重生成** 60/296/181/288/**391**；60 卡去戳记 0 差异；391 轴终态逐字节不变；relock.history 10 条（L2 lsModeLong 8 处 3226529→3232345；a21 2 文件/6 处；evcov2 evcovLong 63 处）；KPI 一位未动。⑤ **新卡/数值**：`lsModeLong` **3,232,345**（85 行/12 modeSwitch/73 命中）｜`evcovLong` **1,176,792**｜`msSklKeep` **120,475** / `msSklCut` **76,336**（各 +969）。⑥ **指纹 vs evremain**：**58 ROW_DIFF**（Σ=71,097.1649163092 vs CUM_DIFF 71,097.16491630905，残差 1.5e-10）+ **1 EVENT_DIFF**（lockOn target `怪`→`340000331`）+ **1 CUM_DIFF** + **1 AXIS_NEW**；新档 tag `evlast`、git `476e508`、**236 段/4229 行/27 事件**，自比差 0/硬失败 0。⑦ **跨 lane 交互**：lsModeLong 3,226,529→3,232,345（+5,815.376475802623）= 6 行 a21 各 +969.2294126336383，Σ=5,815.37647580183（残差 8e-10）、还原逐位；对 lane evcov2 档同一批 6 行 ROW_DIFF + 链 3 CUM_DIFF +1,249.46092695673。⑧ **九闸** `evlast-final` **9/0/0·57.9s**、**交付 HEAD 复跑 `evlast-final-head` 9/0/0·57.6s**；受限令牌档子会话 **`f416ef51dc05fca2e3`**（`workspace-write`，HEAD 跑前=跑后）**四闸 exit 0** —— **674 / 1217·漂移0-0 / H=0 W73 / 236 段·4229 行·事件27·差0**、**12 件哈希 0 项不一致**；**3 个子判据 `EPERM spawnSync` 跳过**（C454 CLI / C672 ④旧轴 / C678 ④指纹，**跳过 ≠ 通过**，同一判据在完全访问档 L2/L3 已真跑）；HEAD 跑前=跑后，`git status` 跑窗内唯一新增 = 本会话并行回写的 98 号 §52（四闸无写入口），受测件 0 变动。⑨ **登记/边界**：无新增 J；`DATA_APPROX` 28/13；a21 只改伤害类型、`castTypes` 不动、追忆不做技能替换、蒙太奇 `forNext` 单角色 0；HP 只记 `{now,max}`、无死亡/护盾/治疗/受击换算、`hpAfter` 只在 damaged/revive、`hpMax` 取轴级 `hpCap`、`__HP_LOG`/`runSimulation().hp` 不进账本/指纹（0 差异条件不达）；`"怪"/"默认怪"`=当前目标；lsModeLong 只覆盖洛瑟菈链 3、默认 234 段仍不含事件。⑩ 报告 `_work\event-last-integration.md`。**未构建 dist、未跑 ui-v2 全量、未夹带 `_export/`/`ui-v2.zip`、未推送**。

- 2026-12-05：**parallel/a21 结案 —— 洛瑟菈【历历在目】本体 a21 动态伤害类型（C676）**（独立克隆 `C:\002START\ww-parallel\lane-a21`、分支 `parallel/a21`、基线 `2dfd1e35`）。① 原文 `1109.json` skill[3]：霜渐模态为普攻伤害、声骸模态为声骸技能伤害；只把 `a21` 加进 C673 现有 `DATA_MODS.when.skills`（`["a11","a21","a41"]`），引擎 0 行，`castTypes` 一字未动。② C676 四组（形状/两模态/只影响 a21/反向）全绿，`test-engine` **671→672**；文件级摘 a21 ⇒ C673/C676 红，还原后 672 复绿。③ 390 轴中 **388 张数值 0 漂移**；`msSklKeep` 119506→120475、`msSklCut` 75367→76336（各 +969，同一发 a21 7055.99→8025.22）；`lsTypeSh/Sj` 仅说明变化。④ 四闸+矩阵：**672 / 1216·漂移0-0 / H=0 W73 / 4156·差0·硬失败0 / 447 rules·踩点0**；四条 KPI 一位未动。⑤ 无新增 J，`DATA_APPROX` 28/13 不变；未跑 verify-all/两档/domtest、未构建 dist、未推送。报告 `_work\parallel-lane-a21.md`。

- 2026-12-05：**parallel/evcov2 开工 —— 事件目标键修正 + 洛瑟菈 modeSwitch 长轴指纹覆盖（C678）**（独立克隆 `C:\002START\ww-parallel\lane-evcov2`、分支 `parallel/evcov2`、基线 `2dfd1e35`；数字助理 22:31 派发）。目标：① 修 `evcovLong` 的 `lockOn target:"怪"` 死键，使默认怪名/别名归一到当前 `monId`；② 补一条含洛瑟菈 `modeSwitch` 的真实长轴并纳入 `migrate-fingerprint`，让事件行与窗口清理旁路账进指纹；③ 新增 **C678** 覆盖目标键、modeSwitch 长轴归因、去事件反向、旧轴 0 漂移。只跑四闸 + `phase-fields`，报告 `_work\parallel-lane-evcov2.md`，显式路径提交；**不跑** `verify-all`/两档/`domtest`，**不构建** dist。
- 2026-12-05：**parallel/evcov2 结案 —— 事件目标键修正 + 洛瑟菈 modeSwitch 长轴指纹覆盖（C678）**（独立克隆 `C:\002START\ww-parallel\lane-evcov2`、分支 `parallel/evcov2`、基线 `2dfd1e35`）。① `canonTargetKey` 把 `"怪"/"默认怪"` 归到当前 `monId`，真名/id 仍精确匹配、未知目标 fail-closed；`evcovLong` 官方面板累计 **1,041,303→1,176,792（+135,489）**，58/89 命中行变化，89 命中/15 事件/effTotal 35,895.817 不变。② 新增共享 60.4s 洛瑟菈长轴 `lsModeLong`（85 行/12 modeSwitch/73 命中/3,226,529）并纳入 `migrate-fingerprint`；事件行与 cleared/windows 旁路账进 FNV/存档。③ C678 覆盖目标键、窗口清理、去事件归因、Σ逐行=Δ累计、窗口改坏 `EVENT_DIFF`、旧轴 0 漂移；`test-engine` **672**。④ 四闸+矩阵：baseline **1217/1217·漂移0/0·exempt1**（闸0 60/391/296/181/288/1、闸2 19/19）｜schema **H=0 W73**｜指纹新档 **236 段/4229 行/事件27·差0**｜phase-fields **447 rules·踩点0**；旧 234 段默认轴漂移 0，四条 KPI 一位未动。⑤ pre 档 235 段/4156 行/15 事件；对 pre = 58 `ROW_DIFF` + 1 `EVENT_DIFF` + 1 `CUM_DIFF` + 1 `AXIS_NEW`，全部有意；post 档 `_backup\evcov2\post\fp-archive-evcov2.json`。报告 `_work\parallel-lane-evcov2.md`。**未跑 verify-all/两档/domtest、未构建 dist、未推送。**
- 2026-12-05：**parallel/hp 结案 —— 角色当前 HP 简单状态（C677）**（独立克隆 `C:\002START\ww-parallel\lane-hp`、分支 `parallel/hp`、基线 `2dfd1e35`；派单 22:31）。① **口径**：只记「这个角色此刻还剩多少 HP」这一个量（**不建完整战斗血量系统**）——不做掉落/死亡/护盾/治疗/受击伤害换算；`hpAfter` 是玩家填的**观测值**、不是引擎算的伤害结果，事件行仍**零伤**（`hits/cum/effTotal` 一位不动）。② **落地**：`initTeam` 按 `_TEAM_KEYS`（含没有 `DATA_STATES` 的旧角色）建 HP 账，`max = axisVal('hpCap')`、`now = clamp(axisVal('hpInit'), 0, max)`（`data\机制-状态.js` 的 `_axis` 新增两项，默认 **100/100**）；**唯一写点** = `runSimulation` 的 `_fireEvent`（`Mech.hpEvent` → `_hpEventWrite`），只有 `damaged`（带 `hpAfter` 才写，不带一字不改）与 `revive`（不带则回满）；其它三类事件带 `hpAfter` **不写**。③ **读口**：表达式 `hpNow / hpMax / hpPct`（`_env` 按声明者取）+ `runSimulation().hp`（只读视图）。④ **取证**：`window.__HP_LOG`（限 200 条）——**不进** `__EV_LOG`：事件账是 evcov/cons 批的逐字判据，多一个键就是「事件账变了」，本批实测 C672/C457/C455 当场红后改成独立账。⑤ **C677 六组**（形状/契约、hpAfter 写入、上下限夹限、revive、无 hpAfter 不变 + 其它事件类型不写、同刻顺序 + 反向），`test-engine` **671 → 672**；文件级摘 `Mech.hpEvent` 调用 ⇒ **唯一 C677 红**，按字节还原（`sha256 0415B308…` / **1,281,681 B** / CRLF 0）后复绿。⑥ **四闸 + phase-fields**：`test-engine` **672**｜`baseline-run` **1216/1216·漂移 0/0·exempt 1**（闸0 60/390/296/181/288/1、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0 W73**｜`migrate-fingerprint` **4156 行·差异 0**（另拍 HEAD 存档 `--vs-archive` 也是差异 0）｜`phase-fields` **447 rules·踩点 0**。⑦ **四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑧ **边界**：不读角色面板生命（`panel.life` 只在命中内有真值、且会动乘区）⇒ HP 是**比例量**，上限由轴级输入给；`runSimulation().hp` 与 `__HP_LOG` 都不进指纹 ⇒ 指纹 0 差异属**条件不达**（现有数据无 `hpAfter` 消费者），由 C677 + 文件级反向守。报告 `_work\parallel-lane-hp.md`。**未跑 verify-all／两档／domtest、未构建 dist、未碰主仓库、未推送。**

- 2026-12-05：**剩余事件能力集成 —— evwrite（C675 事件 write/addEnergy）＋ qxfix（C674 千咲 pending fix）＋ ls2（C673 洛瑟菈追忆/蒙太奇/动态类型）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 21:48；主库起点 `74f81a0`，三路共同基点同为 `74f81a0`；本会话为唯一集成会话）。① **提交**：`abc7ef8`(evwrite C675，7 文件 +284 −24，**0 冲突**) → `38d1be6`(qxfix C674，12 文件 +1095 −396，**2 冲突**) → `63c4b77`(ls2 C673，22 文件 +2978 −173，**2 冲突**；ls2 两笔 f198291 + 2c0b26c) → **`b84f7c0`（全量重生成：390 轴 / relock 9 文件 / checklist 1216，62 文件）** → `29b750e`(ls2 docs) → 末位 docs。② **C 一字未改**：C675 / C674 / C673；**112 不撞号**（ls2 已占 §7.141 ⇒ 集成 **§7.142**）、98 号 **§51**、26 号 **§4.150/D485~D488**。③ **逐层五闸**：L1 **669** / **1208/1208·漂移 0/0·exempt 1**（闸0 60/**382**/296/181/288/1）/ **H=0 W73** / 指纹 **4156·差 0** / **444 rules·踩点 0**｜L2 **670** / **1210/1210**（闸0 60/**384**）/ **H=0 W73** / **4156·0** / **446·0**｜L3（已重生成）**671** / **1216/1216**（闸0 60/**390**、闸2 19/19）/ **H=0 W73** / **4156·0** / **447·0**。④ **冲突 4 处全按语义解**：test-engine 尾块（qxfix 层 C675×C674）**C674→C675** 拼接（`node --check` + 670 实证）；WORKLOG 两处三行全留；MEMORY 两条目全留；生成件取起点版 + 复位 `_scripts\baseline` 后重生成。★ **文本外判据无冲突**：C672 fixture 由 ls2 重录 5 段（心×3 + 洛瑟菈@3/@6），qxfix 只改事件账不动轴签名 ⇒ 两层 C672 都过（`重录 5 段 cum/rows 逐位相同=true`）。⑤ **重生成**：60/296/181/288/**390 轴**；60 卡去戳记 **0 内容差异**；既有 382 张里 **374 张逐字节不变**、8 张按 lane 产物复现；`relock.oldValues` **9 文件 / 48 条 from→to**（洛瑟菈 6 轴 + panel + 丹瑾 evcovLong 事件账），history 10 条；KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑥ **新卡 8 张**：千咲 `lockFix` **66,008** ↔ `lockFixOff` **4,205**（差恰 61,803）｜洛瑟菈 `lsC2Hold` **166,455** ↔ `lsC2Exp` **163,895**、`lsMsWin` **55,145** ↔ `lsMsExp` **47,570**、`lsTypeSh` **178,723** ↔ `lsTypeSj` **174,489**。⑦ **指纹归因 vs evcov-final（235 段 / 4156 行）**：**6 行纯账本** = 洛瑟菈 链 3 / 链 6 各 3 行 `buffIds` 少 `ls_c2_gndeep`，**每轴累计逐位相同**（21080.519811544335 / 66514.24002304152）｜**1 条 EVENT_DIFF** = 丹瑾 链 1 事件 #6 `lockOn@20` `rules 2→3` + `targetRes + 千咲.c1FixAt:20`（命中/累计 0 变）；新档 `_backup\evremain\post\fp-archive-evremain.json`（tag `evremain`、git `63c4b77`、235 段 / 4156 行 / 事件 15），对新档 **差 0 / 硬失败 0**。⑧ **九闸**：`verify-all --tag evremain-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.2s**（baseline **1216/1216**·闸0 ✓·闸2 19/19｜test-engine **671**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；**交付 HEAD `268cba9` 复跑** `--tag evremain-final-head` ⇒ **9/0/0 · 74.6s**。**受限令牌档**子会话 **`a02d437eafa6a1e271`**（`workspace-write`，工作区=项目根，HEAD 跑前=跑后）四闸 exit 0 —— **671 / 1216·漂移 0/0 / H=0 W73 / 235 段 4156 行 事件 15·差 0**、**12 件受测件 sha256+字节 0 项不一致**；唯一跳过 = `C672` 旧轴子判据与 `C454` CLI 子判据 `EPERM spawnSync`（**跳过 ≠ 通过**，两层完全访问档已真跑）。⑨ **登记 / 边界**：**无新增 J**；`DATA_APPROX` 仍 **28 / wired 13**；四条边界：事件 `write` 只补能力无数据消费者／`targetClear` 只当前目标异目标 fail-closed／千咲 61803 只落自己的真实命中且三态关闭时欠账照清（`evcovLong` 的 `target:"怪"` 是死键 = 既有缺口）／`a21` 动态类型未做 + 蒙太奇 `forNext` 单角色轴结构性 0 + 事件行仍不进指纹 `AXES`。⑩ 报告 `_work\event-remaining-integration.md`。**未构建 `ui-v2/dist`、未跑 ui-v2 全量（0 行 ui-v2 改动）、未夹带 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）**。

- 2026-12-05：**parallel/ls2 结案 —— 洛瑟菈「2 链追忆状态机 + 蒙太奇声骸半边 + a11/a41 动态伤害类型」（C673）**（独立克隆 `C:\002START\ww-parallel\lane-ls2`、分支 `parallel/ls2`、基线 `74f81a0`；派单 21:10）。① **① 2 链追忆状态机**：`res.recall`（追忆 0/1）+ `res.keepAt`（保留截止时刻）+ `res.c2eff`（两条窗的**层数容器**，恒 1）；两条效果（id 一字未改 `ls_c2_gndeep`/`ls_c2_skl`）从静态 `DATA_BUFFS` **搬进 `stack.c2eff.buff[]`**，存在性由 `if:"chain >= 2 && mode === '<该半边>' && (res.recall >= 1 || t <= res.keepAt)"` **每事件重判**（`stackStep` 在 `nowActive` 快照之前 ⇒ 到点那一拍即失效）。旧 `c2win.init=1`（常驻近似）**已删**。② **② 蒙太奇声骸半边**：新静态条目 `ls_yy_skdeep`（`forNext` + `skilldeep`/`声骸`/0.50/14s + `onlyMode:"声骸"` 开窗门 + `modeWin:true` 切模态提前结束 + **`offOnLeave:"afterEnter"`** 切人提前结束且「收件人登场前授权者在场不清窗」）。③ **③ a11/a41 动态类型**：`DATA_MODS` 一条 `when:{skills:["a11","a41"], mode:"声骸"}` → `set:{types:["声骸"]}`；引擎给 `_modMatch` 补 **`when.mode`** 门（唯一出处 `_modeOf(st)`）。引擎共 **2 处 +22/−3 行**（另：`TL.offOnLeaveStep` 新档）。④ **测试**：新增 **C673** 六组（形状/源码锚、追忆状态机、切模态、蒙太奇声骸半边、动态类型、反向四发），`test-engine` **668 → 669**；改口 8 条（C671①④⑥⑦/C667①/C30 37→38/C196 补 a21/C323 换臂/C477 登记 0→3/C515 4→2/C672 重录 3→5）**判据一律不放宽**。⑤ **成对轴 3 组 6 张**：`lsC2Hold@c3` 166,455 ↔ `lsC2Exp@c3` 163,895（保留 30 秒边界）｜`lsMsWin@c0` 55,145 ↔ `lsMsExp@c0` 47,570（蒙太奇 14 秒边界）｜`lsTypeSh@c3` 178,723 ↔ `lsTypeSj@c3` 174,489（同串行只差模态）。⑥ **归因**：`@c3/@c6` 与 `msKeep/msSame/msSwitch` 的 `effTotal` **−890.473**（= 同一个 e21 附加点基准 1113.092 × 0.8，逐位）；`msSklKeep` 累计 **96,392 → 119,506（+23,113.817）**= 西格莉卡两击各 ×1.378787901（技能加深桶 1.32→1.82，+0.50 恰为蒙太奇）×2 = Σ逐行；其余 6 张**纯账本**（伤害一位未动）。⑦ **四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑧ **闸**：`test-engine` **669**｜`baseline-run` **1214/1214·漂移 0/0·exempt 1**（闸0 60/**388**/296/181/288/1、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0 W73（S3 72/S4 1，未新增）**｜指纹 **4156 行·内部差 0**；`--vs-archive evcov-final`（主库档）= **6 行纯账本**（洛瑟菈 @c3/@c6，累计逐位相同）｜`phase-fields` **445 rules·踩点 0**。⑨ **反向自证四发**（摘 `buff.if` ⇒ 切回复活｜`keepAt` 置 -99 ⇒ 退出后不保留｜`afterEnter` 退回布尔 ⇒ 收件人登场前被删｜摘 `when.mode` ⇒ 霜渐也变声骸类型）全部逐位还原。⑩ **登记 / 边界**：`DATA_APPROX` **+0/−0**（仍 28/wired 13）；`a21` 本体同一句「随模态变类型」**未做**（派单只点名 a11/a41，机制已通用，加个 id 即可）；追忆不承载「普攻/闪反/空攻/变奏替换」（那些在数据里是独立 code）；蒙太奇是 `forNext` ⇒ 单角色轴结构性 0。报告 `_work\parallel-lane-ls2.md`。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送。**

- 2026-12-05：**parallel/evwrite 结案 —— 五类事件 write/addEnergy 通路（C675）**（独立克隆 `C:\002START\ww-parallel\lane-evwrite`、分支 `parallel/evwrite`、基线 `74f81a09`）。① **引擎**：`eventStep` 复用 `_writeDo`，五类事件开放 `harmGauge/harmGaugeAdd/concerto/targetClear`；`_fireEvent` 补真实 `addEnergy`，能量记事件主体（`evChr:subjCN`），偏谐槽按事件账夹 `0..max` 并更新 peak；`targetClear` 异目标整条 fail-closed，当前目标 id 按 String 归一。② **静态**：phase-fields 五档开放 `write`；schema 限定四键并检查真实 hooks，`add/use/field/block/settle*/append/emit/log/logEff/dmgMult/tick/say` 仍拒绝。③ **C675 五组**：切模态回能 `{洛瑟菈:30}` 且事件独跑 `hits=0/cum=0`、同刻两轴序日志相同；lockOn 清电磁层 `2→0`；damaged `hg/peak=50/50`、能量 7、两次 14；异目标层 4 保留且 `targetMiss=千咲:14`、当前目标层 0；摘 write 回 hg90/无能量、还原逐位相同。④ **反向**：文件级摘事件 `_writeDo` ⇒ test-engine 失败 1 项（唯一 C675），还原复绿；schema 注入合法四键 + 非法 `field` ⇒ 恰好 1 条硬错误，还原 H=0。⑤ **四闸+矩阵**：`test-engine` **669**｜`baseline-run` **1208/1208·漂移0/0·exempt1**｜schema **H=0 W73**｜指纹 **4156行·差异0**｜phase-fields **444 rules·踩点0**；四条 KPI 一位未动。指纹 0 差异属条件不达（无新数据消费者），由 C675 + 文件级反向守。报告 `_work\parallel-lane-evwrite.md`。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送。**
- 2026-12-05：**洛瑟菈模态 + 事件覆盖集成 —— lane-ls（C671 洛瑟菈 `modeSwitch` 窗口生命周期）＋ lane-evcov（C672 事件长轴与指纹覆盖）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 20:37；主库起点 `4dbaa7e`，两路共同基点同为 `4dbaa7e`；本会话为唯一集成会话）。① **提交**：`d4c67c8`(ls C671，26 文件 +2757 −55，**0 冲突**) → `dc9d485`(ls docs) → `10e9fea`(evcov C672，15 文件 +4936 −53) → **`7a1ff14`（全量重生成：382 轴 / relock 4 条 / checklist 1208，65 文件）** → **`881b34b`（C672 旧轴 fixture 按 C671 纯账本显式重录 3 段）** → 末位 docs。② **C 一字未改**：C671 / C672。**112 撞号** ⇒ ls 保留 **§7.138**、evcov 顺延 **§7.139**、集成 **§7.140**；98 号集成 **§49**。③ **逐层五闸**：L1 **667** / **1207/1207·漂移 0/0·exempt 1**（闸0 60/**381**/296/181/288/1、闸1b 逐字、闸2 19/19）/ **H=0 W73** / **444 rules·踩点 0** / 指纹 **4067·差 0**（vs cons-final **6 行纯账本**）｜L2 **668** / **1208/1208·漂移 0/0·exempt 1**（闸0 60/**382**/296/181/288/1、闸2 19/19）/ **H=0 W73** / **444·0** / 指纹 **4156·差 0**（vs cons-final 6 行 + **AXIS_NEW 1**）。④ **冲突 6 处全按语义解**：test-engine 尾块 **C671→C672** 拼接（`node --check` + 668 实证）；MEMORY 两条目全留；112 撞号见②；`manifest.json`/`manual-checklist.md` 取 HEAD 版 + 重生成；★ **判据冲突（不在文本里）**：C672 的「4dbaa7e 234 段旧轴 0 漂移」fixture 与 C671 纯账本冲突 ⇒ fixture 增 `rebaselined` **显式重录 3 段**（心@1/3/6，`fpFrom→fpTo` + 原 `cum/rows`），C672 新增 `rebOk` 要求「当前 cum/rows 与 4dbaa7e 原值逐位相同、`fp` 恰等于重录值、其余 231 段严格相等」—— **判据不放宽**；`baseline-gen.mjs`（ls 的 5 条 `rotationExtra` × evcov 的 `mateChains/axisIn`）自动合并成功并逐处核过。⑤ **重生成**：60 / 296 / 181 / 288 / **382 轴**；变化面 **65 文件** = 60 卡（**仅戳记**）+ **3 张 `洛瑟菈.ms{Switch,Same,SklCut}@c3` 补事件账**（`cum 262929/253838/75367`、`hitCount 5` 一位未动）+ manifest + checklist；**379 张轴卡逐字节不变**（★ 其中 5 张「先回退 4dbaa7e 再生成」的卡与 lane 产物**逐字节相同**：`丹瑾.djC1Damaged@c1`、心@c1/c3/c6、`洛瑟菈.xlRitualNext@c0`）；`relock.oldValues` **4 条**（心×3 纯账本 + `xlRitualNext 41866→42847`）；`history` 滚动 10 条；60 卡去戳记 **0 内容差异**。⑥ **四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。⑦ **指纹归因 vs cons-final（4067 行 / 234 段）**：**6 行纯账本** = 心（电磁）链 1/3/6 第 17 行 `t=15 谐1` 与第 22 行 `t=20 谐1` 的 `buffIds` 少 `xin_c1_same`（写侧门：同奏专属窗按归属者模态判），**每轴累计逐位相同**（526798.4229316381 / 738355.0075831851 / 1161128.8762482095）｜**1 条 `AXIS_NEW`** = 丹瑾 `evcovLong@1`（60.4s / 104 行 / 15 事件，卡 **1,041,303** / 89 命中 / eff 35,895.817）；旧 234 段结构 0 变化、累计差 **0**；新档 `_backup\evcov-final\post\fp-archive-evcov-final.json`（tag `evcov-final`，**235 段 / 4156 行 / 事件 15**），对新档 **差 0 / 硬失败 0**。⑧ **九闸**：`verify-all --tag evcov-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.0s**（指纹 4156/差 0｜vs-archive 差 0｜baseline **1208/1208**·闸0 ✓·闸2 19/19｜test-engine **668**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；明细 `_work\verify\evcov-final\*.log`。**交付 HEAD 复跑**（docs 提交后 HEAD `180a898`）`--tag evcov-final-head` ⇒ **9/0/0 · 71.9s**，逐项读数逐字相同。⑨ **受限令牌档（两轮）**：第一轮 **`d09e9e0134eb2cf745`**（`workspace-write`，工作区 = 项目根，HEAD `881b34b`）—— baseline **1208/1208**、schema **H=0 W73**、指纹 **235 段/4156 行/事件 15·差 0**、**12 件受测件哈希 0 项不一致**；★ 唯一红 = **`C672 ERR spawnSync EPERM`**（受限令牌起不到子进程 ⇒ 整项 FAIL）。按 **C454 同一口径**改（`b0b4da5`）⇒ 第二轮 **`501740d49533d2aa70`**（HEAD `b0b4da5`）**四闸 exit 0**：`test-engine` **668 项**（`C672 ④旧轴 子判据=跳过（EPERM；牙齿探针=true）`、`C454` CLI 子判据跳过）、baseline **1208/1208·漂移 0/0·exempt 1**（闸0 60/382/296/181/288/1、闸2 19/19）、schema **H=0 W73**、指纹 **235 段/4156 行/事件 15/差 0/硬失败 0**、**12 件哈希 0 项不一致**，HEAD 与 `git status` 跑前=跑后；**跳过 ≠ 通过**（两层已在完全访问档真跑）。⑩ **登记 / 边界**：**无新增 J**；`DATA_APPROX` 仍 **28 / wired 13**。四条边界：**洛瑟菈仍不在指纹 `AXES` 的 `modeSwitch` 形状里** ⇒ 5 张 `ms*` 卡只在 `baseline-run`（382 轴），「模态窗口在长轴上无害」由 **C671 ③⑤⑥** 与成对卡承担、**不是** 0 差异证出来的／2 链「追忆 + 退出后 30 秒」仍未建模（`c2win.init=1` 等价保留）／蒙太奇**声骸半边**窗口本体仍缺（本批只补 `scope:team` + `modeWin` 两件基础）／洛瑟菈 `a11/a41` 仍是「普攻」伤害类型 ⇒ 声骸两条在她自有伤害上结构性看不见。⑪ 报告 `_work\mode-event-coverage-integration.md`。**未构建 `ui-v2/dist`、未跑 ui-v2 全量（本批 0 行 ui-v2 改动）、未夹带 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）**。

- 2026-12-05：**parallel/ls 结案 —— 洛瑟菈「切换模态」的数据规则与窗口生命周期（C671）**（独立克隆 `C:\002START\ww-parallel\lane-ls`、分支 `parallel/ls`、基线 `4dbaa7e`；派单 19:58）。① **EV1 不够，三处缺口**（探针实测）：G1 `onlyMode` 缺**开窗门** ⇒ 异模态施放留下「幽灵窗」（声骸模态施放追光，切霜渐后 `ls_gy_res` 复活）；G2 命中遍 onlyMode 读**受益者**模态 ⇒ 队伍级模态条目对队友恒不生效（绯雪 `700.1797798701841 → 700.1797798701841`）；G3 2 链【酣睡的月光】两条 `dur:999` 常驻近似不能挂 `modeWin` ⇒「提前结束」无处落地（切回复活）。② **引擎 3 处**：`Engine.Buff.isActive` 新增 onlyMode **写侧门**（按归属者 `cfgOf(b)`）、`Engine.Damage.hit` 改读归属者（与 `effBoostOf` 同口径）、`eventStep` 的 `modeWin` 删除加归属者校验；另补 **`evFromMode` / `evRealSwitch`** 两个表达式变量（`_fn` + `ID_TPL_VARS`）。③ **数据**：`res.c2win`（`max1/init1` = 追忆未建模的等价保留）+ `stack.c2win`（`decay:none`）、规则 ① 加 `set:{c2win:1}`、**新增规则 ⑤ = 缺的那条 `on:"modeSwitch"`**（`chainMin:2`+`if:"evRealSwitch"`+`set:{c2win:0}`+`buff:[两条 off]`）、两条 C2 加 `resGate:{res:"c2win",min:1}`、`ls_c2_skl` 补 `scope:"team"`。④ **静态契约**：`schema-check` 新增「轴行 `modeSwitch.mode` 必须是该角色真有的模态」「`DATA_BUFFS.onlyMode` 必须是归属者真有的模态」。⑤ **C671 七组**（形状/开窗门/三臂 29303.750↔28414.016↔29303.750/2 链存续/团队 1.088889 与 1.372865/同模态/反向四发），`test-engine` **666→667**；改口 4 条（C667④ / C477 登记 / C515 4 条 resGate / C660 25+nones 4）均不放宽。⑥ **成对轴 5 张（链 3）**：`msKeep` 262,929 ↔ `msSwitch` 253,838 ↔ `msSame` 262,929；`msSklKeep` 96,392 ↔ `msSklCut` 75,367（西格莉卡 a11 30,510→19,998）。⑦ **重锁 4 条**：`洛瑟菈.xlRitualNext` 41,866→42,847（散华三击 ×1.088889，数值）；心 @c1/c3/c6 只少一条 `xin_c1_same`（纯账本）。⑧ **闸**：`test-engine` **667**｜`baseline-run` **1207/1207·漂移0/0·exempt1**（闸0 60/381/296/181/288/1、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0 W73（S3 72/S4 1）**｜指纹 **4067 行·内部差 0**；`--vs-archive cons-final`（主库档）= **6 行纯账本**（心（电磁）谐1 ×2 行 ×3 链，累计逐位相同）｜`phase-fields` **444 rules·踩点 0**。**四条 KPI 一位未动**。⑨ **反向自证**：R1 摘规则 ⇒ C667+C671 红；R2 摘写侧门 ⇒ 只 C671 红；R3 退回受益者模态 ⇒ 只 C671 红；★ R2/R3 第一轮把 html 的 LF 写成 CRLF（C452 假红），改按字节替换重做后行尾还原。⑩ **登记**：无新 J；`DATA_APPROX` 仍 28/13；四条边界见报告 §7。报告 `_work\parallel-lane-ls.md`、112 号 **§7.138**、98 号 **§48**、26 号 **§4.148/D477~D480**。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送。**
- 2026-12-05：**parallel/evcov 结案 —— 事件长轴与指纹覆盖（C672）**（独立克隆 `C:\002START\ww-parallel\lane-evcov`、分支 `parallel/evcov`、基线 `4dbaa7e`）。① **共享长轴**：`_scripts\event-coverage.mjs` 统一生成 60.4 秒 / 104 行 / 15 事件（12 damaged + 1 revive + 2 lockOn），丹瑾 C1、绯雪 C3、千咲 C1 都是真消费者；`axisIn={fxJoinAt:-1,fxReviveAt:-1}`、队友链 `{绯雪:3,千咲:1}`。② **指纹**：丹瑾新增 `evcovLong` 段，事件行生成 `EVENT|<序号>|<七字段+消费旁路账>` 进 FNV；存档比事件字段与 `rules/cleared/windows/attached/targetRes`，旧 234 段轴签名不变。③ **卡网/比较器**：`core.runAxis` 返回规范化事件账；生成器写 `expect.events/eventCount/axisIn/mateChains`；`cmpRotation` 逐字段比事件账并继续比命中/累计/效应伤害。新卡 `丹瑾.evcovLong@c1` **1,041,303**（89 命中 / eff 35,895.817），既有 `djC1Damaged` 补 3 条事件账、10 张旧丹瑾轴内容 0 漂移。④ **C672**：形状/零命中、三类事件逐项去臂、比较器与存档改坏、旧轴 0 漂移；实测去 damaged Δcum **+16,031.730869**、去 revive Δeff **+27,667.950849**、去 lockOn Δcum **+431.156196**，Σ逐行=Δ累计。⑤ **四闸+矩阵**：`test-engine` **667**｜`baseline-run` **1203/1203·漂移0/0·闸0✓·闸2 19/19**｜schema **H=0 W73（72+1）**｜指纹新档 **235 段/4156 行/事件15·差异0**｜`phase-fields` **443 rules·踩点0**。对 `4dbaa7e` 旧档 **4067 行·差异0**，唯一硬项 = 新事件段 `AXIS_NEW`；fixture `_scripts\fingerprint\evcov-pre.json`。报告 `_work\parallel-lane-evcov.md`。**未跑 verify-all/两档/domtest、未构建 dist、未推送。**

- 2026-12-05：**事件消费者三路集成 —— cons1（C668 丹瑾 `damaged`）/ cons2（C669 绯雪 `fieldEnter`·`revive`）/ cons3（C670 千咲 `lockOn` 目标隔离）逐层合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 19:41；主库起点 `dd5ddff`，三路共同基点同为 `9b39cb0`；本会话为**首批事件消费者唯一集成会话**）。① **提交**：`b0cc5d5`(cons1, 16 文件 +1012 −716) → `921a71a`(cons2, 7 文件 +293 −12) → `85c10cb`(cons3, 12 文件 +652 −80) → **`82e93ae`（全量重生成：60 卡戳记 + manifest，61 文件 +253 −418）** → 末位 docs。② **C 一字未改**：C668 / C669 / C670。**112 撞号三连**：cons1 保留 **§7.134**、cons2 **§7.135**、cons3 **§7.136**，集成 **§7.137**；98 号 cons1 §46、集成 **§47**。③ **逐层四闸**：L1 **664** / L2 **665** / L3 **666**；每层 `baseline-run` **1202/1202 · 漂移 0/0 · exempt 1 · 闸0 ✓（60/376/296/181/288/1）· 闸2 19/19**；`schema-check` **H=0 W73（S3 72 / S4 1）**；`phase-fields` **踩点 0**（rules 439 → 441 → **443**，22 档位）；L1 的 `--vs-archive ev-final` **4067 行·差 0**。④ **冲突 8 处全按语义解**：test-engine 尾块 ×2 ⇒ **C668→C669→C670** 拼接（块作用域无撞名，`node --check` + 666 项实证）；`_memory/{MEMORY,WORKLOG}` ×4 ⇒ 条目全留、表头一份；AGENTS ×1 ⇒ cons3 段在上、cons1 段在下；112 撞号 ×2 见②；`data\机制-状态.js`（丹瑾 `damaged`／绯雪两时间戳两事件规则／千咲 ①b+⑥a-lock）与 html 单路改动**全部自动合并**。⑤ **重生成**：`baseline-gen --relock=verified` ⇒ 60/296/181/**288/376**；**60 卡去戳记 0 内容差异**、**376 张轴卡字节未变**、checklist 仅头信息（生成时间 / 引擎哈希）随重生成刷新并补提交；`relock.oldValues` **0 条**（数值变动文件数 = 0）、history 10 条。⑥ **四条 KPI 一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）；cons1 新增 `丹瑾@c1.djC1NoDamaged` **43,620** ↔ `djC1Damaged` **42,122**（均 7 命中，只差 3 条 `damaged`）。⑦ **指纹 vs ev-final**：60 角色 / 234 段轴 / **4067 行·差异 0·硬失败 0** ⇒ **条件不达（D396）**（`migrate-fingerprint` 0 处 `event`；376 张轴卡里只有 `丹瑾.djC1Damaged@c1.json` 1 张含 `"event"`；方案预设 0 处 `event:`）；新档 `_backup\cons-final\post\fp-archive-cons-final.json`（tag `cons-final`，4067 行）。守门：C668 + 丹瑾成对卡（`take:1→0` ⇒ 1201/1202）／C669（绯雪不在 AXES）／C670。⑧ **九闸**：`verify-all --tag cons-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.4s**（指纹 4067/差 0｜vs-archive 差 0｜baseline **1202/1202**·闸0 ✓·闸2 19/19｜test-engine **666**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；**交付 HEAD `754c31c` 复跑** `--tag cons-final-head` ⇒ **9/0/0 · 60.9s**（逐项逐字相同）。⑨ **受限令牌档**：子会话 **`b638b4bea06d4b7475`**（`workspace-write`，工作区 = 项目根，HEAD `82e93ae`）串行四闸 exit 0（666 / 1202·漂移0/0 / H=0 W73 / 4067·差0）、**12 件受测件 sha256/字节 0 项不一致**，明细见报告 §7 与 112 号 §7.137；**唯一跳过 = C454 CLI 子判据 `EPERM`（跳过 ≠ 通过，完全访问档已补）**。⑩ **登记 / 边界**：**无新增 J**；`DATA_APPROX` 仍 **28 / wired 13**；`qianxiao_void` 只剩齿轨轮回缺时长。三条边界：事件行仍不进指纹轴（0 差异 = 条件不达，建议下批补指纹事件轴）／千咲 C1 固定伤害只认同刻目标匹配命中（不跨刻待结算，同刻无匹配也消耗一次性标志）／多目标缺省 target 取当前目标、同刻多非当前目标 `lockOn` 同名 `qx_c1_fix` 会覆盖（不支持）。⑪ 报告 `_work\event-consumers-integration.md`。**未构建 `ui-v2/dist`、未跑 ui-v2 全量（本批 0 行 ui-v2 改动）、未夹带 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）**。

- 2026-12-05：**parallel/cons1 结案 —— 丹瑾 C1「每次受到伤害减少 1 层」接 EV1 通用 `damaged` 事件（C668）**（独立克隆 `C:\002START\ww-parallel\lane-cons1`、分支 `parallel/cons1`、基线 `9b39cb0`；派单 18:53）。① **原文与落地**：`1602.json` C1「…持续6秒，可叠加6层，每次受到伤害时减少1层」⇒ `DATA_STATES.丹瑾.rules` 新增 `{on:"damaged", chainMin:1, if:"res.朱蚀 > 0", take:{朱蚀:1}}`；引擎 HTML **0 行**。0 层门不可省：`take → _set` 只夹上限、不夹下限；窗外由 `_fireEvent → stackStep` 先清层，事件不复活。② **C668 六组**：形状/单一消费者｜链门与真实叠层｜窗内三受击｜同刻双事件 + 事件早于命中｜0 层/扣干/6.6s 边界/纯事件零伤｜摘规则反向并逐位还原；`test-engine` **663→664**，C350 条数 3→4（判据未放宽）。③ **卡网**：新增 `rotation/丹瑾@c1.djC1NoDamaged` **43,620** ↔ `rotation/丹瑾@c1.djC1Damaged` **42,122**（两臂均 7 命中、只差 3 条事件行）；生成/比较两处 `fullRow` 对事件行原样透传，不补技能字段；轴卡 **374→376**。④ **四闸 + 矩阵**：`test-engine` **664/664**｜`baseline-run` **1202/1202·漂移0/0·exempt1**（闸0 ✓、闸1b 逐字、闸2 19/19）｜`schema-check` **H=0/W73（72+1）**｜`migrate-fingerprint --vs-archive ev-final` **4067 行·差异0**｜`phase-fields` **PASS·踩点0（439 rules / 22 档位）**。⑤ **文件级反向**：`take:1→0` ⇒ `baseline-run` **1201/1202**，唯一红 = `djC1Damaged`（42,122→43,620，+1,498 / +3.56%）；还原后复绿。⑥ **基线**：`plan_jin 1,091,341`／`plan_zanfei 2,319,469`／50s `5,495,161`／60s `3,761,131` 一位未动。⑦ **登记**：无新增 J；`DATA_APPROX` **+0/−0**（仍 28/wired 13）；98 §17.1 改「已接线」+ §46；112 §7.134；26 §4.147/D475~D476。报告 `_work\parallel-lane-cons1.md`。**未跑 verify-all/两档/domtest、未构建 dist、未碰主仓库、未推送。**
- 2026-12-05：**parallel/cons2 结案 —— 绯雪 C3 接入 `fieldEnter`/`revive` 真事件源（C669）**（独立克隆 `C:\002START\ww-parallel\lane-cons2`、分支 `parallel/cons2`、基线 `9b39cb0`）。① **落地**：新增角色时间戳资源 `fxJoinAt` / `fxReviveAt`（初值取轴级输入，默认 0 / -1）＋ `on:"fieldEnter" set:{fxJoinAt:"t"}` / `on:"revive" set:{fxReviveAt:"t"}`；C665 两秒轮询只把读口换成角色资源，`fxJoinDone` 共用逻辑不变；引擎 HTML 0 行。② **默认**：初始编队仍不自动派发 `fieldEnter`，无事件轴 3 链仍从 2.0s 起补 1 层；中途编入/恢复需先把对应轴级时间戳设为 -1，再插事件。③ **C669** 五组：事件写时 5/8、join/revive 各 6.9=0/7.0=1、两来源先后与同刻均只给 1 层、默认 1.9=0/2.0=1 且日志 0、摘事件规则两路均 0 后还原复绿。④ **四闸 + 矩阵**：`test-engine` **664**｜`baseline-run` **1200/1200·漂移0/0·exempt1**｜schema **H=0 W73（72+1）**｜指纹 vs pre **4067 行·差异0**｜`phase-fields` **440 rules·踩点0**。⑤ **基线**：`plan_jin=1,091,341`、`plan_zanfei=2,319,469` 一位未动，无需重锁；绯雪不在指纹 `AXES`，0 差异属覆盖面缺口，由 C669 + C665/边界卡守。⑥ 98 号 §9.9、112 号 §7.135、报告 `_work\parallel-lane-cons2.md`。**未跑 verify-all/两档、未构建 dist、未碰主仓库、未推送。**
- 2026-12-05：**parallel/cons3 结案 —— 千咲 `lockOn` 非伤害事件消费者（C670）**（独立克隆 `C:\002START\ww-parallel\lane-cons3`、分支 `parallel/cons3`、基线 `9b39cb0`；派单 18:53）。① **接入**：千咲规则 ①b `on:"lockOn"` 写 30 秒虚无绞痕窗口与真实附加账；`jiaoUntil/c1FixDone` 按 `targetScoped` 分目标记账（单怪 monId、队列 id#下标），缺省 target 用当前目标，显式 name/id 归一，异目标不串。② **C1/终焉**：⑥a-lock 只消费同一事件 `effAny:["虚无绞痕"]`；`qx_c1_atk` 开 15s，`qx_c1_fix` 写 target 绑定同刻窗，由同刻真实命中消费；事件独跑 `hits=0/cum=0`，普通命中不能替代 lockOn；终焉/虚湮之线绑定 target，转火后旧目标 `buffOn` 也不泄漏。③ **测试**：新增 **C670** 六组（刷新31/50、C1、无lockOn、同刻两种轴序、target缺省/实名/id/异目标/转火/同名键/事件自读、四发反向）；C658 ledger 2→3、C649 近似判据改口，均不放宽。④ **四闸+phase-fields**：`test-engine` **664/exit0**｜`baseline-run` **1200/1200·漂移0/0·exempt1**（闸0 60/374/296/181/288/1、闸1b逐字、闸2 19/19）｜`schema-check` **H=0 W73（72+1）**｜`migrate-fingerprint --vs-archive ev-final` **4067行·差异0**｜`phase-fields` **PASS·踩点0**（440 rules/22档）。⑤ **登记**：`qianxiao_void` 只剩齿轨轮回「一定时间内」缺时长；lockOn 已接。报告 `_work\parallel-lane-cons3.md`、112 号 **§7.136**。**未跑 verify-all/两档/domtest、未构建 dist、未推送。**

- 2026-12-05：**EV 事件框架集成 —— 两路（lane-ev1 / lane-ev2）合入主库 ＋ 戳记重生成 ＋ 两档验收**（派单 18:14；主库起点 `5d4a075`，两路共同基点同为 `5d4a075`；本会话为唯一集成会话）。① **提交**：`aa7e4b0`(ev1) → `b07c91d`(ev2) → **`920ca5f`（集成：60 卡戳记重生成 + ui-v2 三处胶水）** → 末位 docs。② **编号 C 一字未改**：**C666**（轴级非伤害事件契约：五类 `damaged/revive/fieldEnter/modeSwitch/lockOn`、`Mech.eventStep` 一个通用派发器、`_axisPlay` 唯一摘除点、同刻按轴序且事件早于命中、真轴追加 4 条事件行 KPI/命中数逐位相同）／**C667**（模式时间线 `modeAt/modeBefore`、切模态清层「切回不复活」、`modeWin:true` 删持续窗、反向「删 `stack.juan.mode` 后清不动」）；EV2 无新 C 号，本会话不新增 C。③ **逐层三闸**：ev1 **663**/1200·漂移 0/0·H=0 W73/指纹 4067 差 0｜ev2 同三闸 + `ui-v2` **94/94·0 失败·0 跳过**（外部 Wiki JSON `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`）。④ **集成胶水 3 处（全在 ui-v2 构建期/测试面，原版引擎与 `data/` 0 行）**：`build/legacySource.js` helpers 白名单补**模式时间线整族**（`__MODE_TL`/`modeTLInit`/`modeTLEnd`/`modeTLCursor`/`_modeAtX`/`modeAt`/`modeBefore`/`_modeBaseOf` —— 漏一条即 `ReferenceError: modeAt is not defined`）；`build/blazeTraceSource.js` 余焰终值快照锚点跟随 EV1 在循环后新增的补派块（**必须仍在主循环体内最后一行**，`_blaze` 是 iteration 局部）；`tests/axisEvent.test.js` 的 Vite `root` 改 `fileURLToPath`（`.pathname` 在中文目录下是百分号编码，SSR 报 `Does the file exist?`；EV2 克隆是 ASCII 路径所以自测绿）。⑤ **重生成**：`baseline-gen --relock=verified` ⇒ 60/296/181/288/**374**；变化面 = **60 卡（仅 `generatedAt`/`engine`）＋ `manifest.json`**，374 轴卡字节未变；**60 卡去戳记 0 内容差异**；`relock.oldValues` **0 条**（本批数值变动文件数 = 0 ⇒ 不按 wave5/wave6「先回退数值变动文件」做，回退只会把戳记退回去）；**四条 KPI 一位未动**（`plan_jin 1,091,341`／`plan_zanfei 2,319,469`／50s `5,495,161`／60s `3,761,131`）。⑥ **指纹归因 vs wave6**：60 角色/234 段轴/**4067 行差异 0 · 未登记 0 · 硬失败 0** ⇒ **条件不达（D396）**，三条独立证据 = `migrate-fingerprint.mjs` 全文 0 处 `event`、374 张 `rotations` 0 处 `"event"`、`data\方案-预设.js` 0 处 `event:`；新档 `_backup\ev-final\post\fp-archive-ev-final.json`（tag `ev-final`，4067 行）。⑦ **九闸**：`verify-all --tag ev-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 44.7s**（指纹 4067/差 0｜vs-archive 差 0｜baseline **1200/1200**·闸0 ✓·闸2 19/19｜test-engine **663**｜schema **H=0 W73（72/1）**｜⑥⑦ 0｜真分支 0｜踩点 0（`phase-fields` **22 档位**）｜domtest 9/9）；**受限令牌档**子会话 `5fc40e114a64285af1`（`workspace-write`，工作区 = 项目根，HEAD `b1db1a7` 跑前=跑后）四闸 exit 0 —— `test-engine` **663 / FAIL 0**（唯一跳过 = C454 CLI `EPERM`，跳过≠通过）／`baseline-run` **1200/1200·漂移 0/0·exempt 1**（闸0 60/374/296/181/288/1、闸1b 逐字、闸2 19 类）／`schema-check` **H 全 0 · W73（72/1）**／指纹 **4067 行·差 0·硬失败 0**；**12 件受测件 sha256+bytes 跑前=跑后（0 项不一致）**、`git status` 跑前=跑后（checklist 重写但逐字节同一）。⑧ **解除 / 登记**：**J-127（洛瑟菈切模态）由 EV1 解除**（窗口提前终止 + 切回不复活）；**无新增 J 号**；`DATA_APPROX` 仍 **28 / wired 13**（+0/−0，98 §45）。⑨ **覆盖面缺口（照实登记）**：事件行**不进**任何基准卡/指纹轴 ⇒ 0 差异不能证明「事件行在真实长轴无害」，该性质由 C666⑤ 承担；建议下一批补**指纹事件轴**（洛瑟菈全轴带 `modeSwitch`）。⑩ 报告 `_work\event-framework-integration.md`、112 号 **§7.133**、98 号 **§45**。**未构建 `ui-v2/dist`、未夹带 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）**。

- 2026-12-05：**parallel/ev2 开工 —— Vue 桌面/手机轴级事件编辑器**（独立克隆 `C:\002START\ww-parallel\lane-ev2`、分支 `parallel/ev2`、基线 `5d4a075`）。按与 lane-ev1 统一契约 `{t,chr,event,mode?,target?,hpAfter?,note?}` 实现：新增「添加事件」共用入口与事件行编辑/复制/删除/排序，保存/导入导出/轴卡保留事件字段，角色配置直接暴露默认模态；事件行不产生伤害或命中。只改 `ui-v2` 与报告/工作记录，不改原版引擎、`data/`、`_scripts/`，不构建 dist、不跑共享九闸。
- 2026-12-05：**parallel/ev2 完成 —— Vue 轴级事件编辑器**。新增 `axisEvent.js`／`AxisEventDialog.vue`，桌面与手机共用五类事件入口；事件行复用轴行写回、复制、删除、上下移动与稳定时间排序，桥接过滤旧引擎零伤事件命中并重映射派生来源；方案保存/恢复、JSON 与角色轴卡导入导出保留事件字段；角色卡直接暴露并保存默认模态。顺带修复 J-119 后 `autoSourceTrace` 旧锚点失效（改在 `planAutoSummons` 调用处补 `srcRow`，未改原版引擎）。新增定向测试 **5/5**，`ui-v2` 全量 **94/94·0 失败·0 跳过**（外部 Wiki JSON 从 `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 只读提供）。报告 `_work\parallel-lane-ev2.md`；未构建 dist、未跑共享九闸。

- 2026-12-05：**wave6 集成 —— 四路（lane-z / lane-aa / lane-ab / lane-ac）合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 17:32，主库起点 `cf05870`，四路共同基点同为 `cf05870`；本会话为下一波唯一集成会话）。① **提交**：`71973b0`(z) → `cbc95eb`(aa) → `0aeea1a`(ab) → **`040f3b9`（C661 期望改口）** → `80f0ea4`(ac) → `ada7fe1`(逐层重生成) → `7c2d21d`(终态重生成) → 末位 docs。② **编号 C 一字未改**：**C661**(lane-z `applyPlanEcho` 冻结默认+复位、不再泄漏上一方案 `ECHO_CONFIG`)／**C662**(lane-aa 引擎代施延1 进 `auto` 排程：`planAutoSummons` 唯一排程 + `spliceRuntimeEvents` 按 t 插回同一遍遍历，锁暝雷痕代施臂 6 道)／**C664**(lane-ab `scope:"onfield"` 从 `!sd.backstage` 升级成 `chrSame(onfieldChr,chr)`，并把 `onfield` 补进 `after`/`afterEffects`/`settle` 三档 env —— 此前写在 `after` 的 `onfieldIs` **静默恒假**)／**C665**(lane-ac 绯雪 C3 `fxJoinAt`/`fxReviveAt` + `fxJoinDone`，纯数据引擎 0 行)；C663 本波无 lane 使用 ⇒ 空缺。③ **逐层三闸**：z **658**/1199｜aa **659**/1199｜ab **660**/1199（首跑 C661 红：它把 `plan_jin_60s_ref` KPI 写死 3,777,087，而 lane-ab 改成 3,761,131 ⇒ 改期望 3,761,131 / 泄漏臂 1,446,342，**判据未放宽**）｜ac **661**/**1200**（首跑闸0 红因 manifest 取 HEAD 与磁盘 374 轴不一致 ⇒ 重生成后绿）。④ **冲突逐处按语义解**：test-engine 尾块按 C661→C662→C664→C665 拼接；**C434 计数合并为 `28/13`**（ab −4 含 3 条 wired、ac −1 登记项）；MEMORY/WORKLOG 四条全留；**112 撞号** ab 顺延 **§7.131**、集成 §7.132；**J 号撞号** ab 的 J-129 顺延 **J-130**（同步 C664 注释/§7.131/MEMORY/WORKLOG）；98 第 21/22 行分取 ac/ab ⇒ 集成 **§44**；生成件取 HEAD 版 + 重生成。⑤ **重生成**：★ 先把 9 个数值变动文件回退 `cf05870` 再 `baseline-gen --relock=verified`；60/296/181/288/**374**；`relock.oldValues` **9 条 from→to**（弗洛洛 4 轴 + panel、绯雪 2 轴 + panel、`plan_jin_60s_ref` KPI 3777087→3761131）、`history` 10 条。⑥ **KPI**：`plan_jin 1,091,341`｜`plan_zanfei 2,319,469`｜50s `5,495,161` **一位未动**｜`plan_jin_60s_ref` **3,777,087 → 3,761,131（−15,956）**。⑦ **指纹 vs wave5**：工具口径 **70 差异行 / 91 硬失败**（含 7 条 ROWCOUNT）；按**行签名多重集差** = 锁暝 **+42 行 0 删**（7 链各 +6 道 r02 t=12..17）｜折枝 **10/10**（比值恒 **×1.200000**，在场墨鹤吃自己延奏加深）｜弗洛洛 **21/21**（`a11` mult 恒少 **247.65=82.55×3**）｜绯雪 **4/4 纯账本**（dmg 相同）；**16/16 轴 Σ逐行==Δ累计**（残差 ≤2.9e-9）、合计 **+58,005.245475**；新档 `_backup\wave6\post\fp-archive-wave6.json`（tag `wave6`，**4067 行**）。⑧ **九闸**：`verify-all --tag wave6-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 43.4s**（指纹 4067/差 0｜vs-archive 差 0｜baseline **1200/1200**·闸0 ✓·闸2 19/19｜test-engine **661**｜schema **H=0 W73（72/1）**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；`test-engine@sandbox` 由受限档补。⑨ **受限令牌档**：子会话 `948001693a27d03fea`（`workspace-write`，工作区=项目根）四闸 exit 0：`test-engine` **661/FAIL 0**（唯一跳过 = C454 CLI `EPERM`，跳过≠通过）／`baseline-run` **1200/1200·漂移 0/0·exempt 1**（闸0 60/374/296/181/288/1、闸1b 逐字、闸2 19/19）／`schema-check` **H 全 0 · W73（72/1）**／`migrate-fingerprint --vs-archive` **4067 行·差 0·硬失败 0**；**12 件受测件 sha256+bytes 跑前=跑后（0 项不一致）**、HEAD `7c2d21d` 跑前=跑后；跑测窗口内只多出 5 个文档 `M`（受测件 0 变动）。⑩ **登记**：**J-129**（lane-aa 0.3 秒去重窗，低估）｜**J-130**（lane-ab 弗洛洛【指挥状态】）｜`DATA_APPROX` **33→28**、wired **16→13**。⑪ 报告 `_work\parallel-next-integration.md`、112 号 **§7.132**、98 号 **§44**。**未构建 dist、未跑 ui-v2 全量测试、未推送（仓库无远程）**。

- 2026-12-05：**parallel/z · applyPlan 声骸配置隔离修复（C661）**（独立克隆 `C:\002START\ww-parallel\lane-z`、分支 `parallel/z`、基线 `cf05870`）。① **根因**：`applyPlanEcho()` 在 `p.echo` 为空时直接返回，带 echo 的参考方案切到无 echo 预设时残留 `ECHO_CONFIG`；生产件实测 `plan_jin_60s_ref → plan_jin` = `3,777,087 → 1,452,671 → 1,452,671`。② **修复**：启动时冻结 `ECHO_CONFIG_DEFAULT`；每次应用方案先把当前队三人复位到仓库默认，再应用 echo。含 `slots` 或旧 `c1a/subsEcho` 字段视为完整快照；少数字段合并到默认；只覆盖当前队，旧方案多余角色快照不污染队外。③ **结果**：同序列 `3,777,087 → 1,091,341 → 1,091,341`；反向换回旧实现仍复现 1,452,671，还原后回 1,091,341。④ **C661** 覆盖双向切换、重复切换、默认复位、旧档迁移、部分字段、默认不回写、Vue 调用链；`test-engine` 657→**658**。C40/C123 改为先 `applyPlan` 再取得当前配置对象，断言未放宽。⑤ **四闸**：`test-engine` **658**｜`baseline-run` **1199/1199·漂移0/0·exempt1**｜schema **H=0/W73（72+1）**｜指纹 vs wave5 **4025 行·差异0·未登记0·硬失败0**；四条 KPI 一位未动，**无需重锁**。⑥ Vue 定向 **10/10**，同工厂实例参考→预设 `3,777,087→1,091,341`、`catalog` 仍 2 项、`teamAxis` 仍 48 行；全量 UI 测试因环境缺 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 报 `ENOENT`，不计通过。⑦ 报告 `_work\parallel-lane-z.md`。**未跑 verify-all/两档、未构建 dist、未推送。**
- 2026-12-05：**parallel/aa · J-115b 结案 —— 引擎代施的延1 也走 auto 排程（锁暝【凄雨瘴雷】→ 雷痕 `r02` 最多 6 道）**（独立克隆 `C:\002START\ww-parallel\lane-aa`、分支 `parallel/aa`、基线 `cf05870d`；派单 17:00）。① **病灶**：`expandAuto()` 跑在模拟之前、只看手写轴行；「拥有同奏时切人 → 持有者施放自身延奏」是 `duetOnSwitch()` 在运行中才生成的（`sw.extra`），这条代施延1 从不进 `expandAuto` ⇒ 雷痕在代施路径上**结构性 0 道**（改前探针实测 0）。② **改法（引擎 3 处，html +148 −70）**：抽 `planAutoSummons(chr, skillId, t0, triggerTs, notePrefix)` 当 `auto` 召唤的**唯一**排程（间隔/窗/burst/上限 `times`+`timesAdd`/全局最小间隔/`auto.extra`）；`duetOnSwitch()` 多返回 `hadDuet`（切换前真实 `duetHolder`），`sw.extra` 分支用它当门槛（**不再补静态猜门**）；新增 `spliceRuntimeEvents()` 按 t 把派生事件插回**同一遍**遍历的队列（同刻次序与静态展开一致、`nextChrMap` 同步补登记）；`expandAuto` 内联排程段换成同一次调用（静态 gate 一字未动）。触发源只取手写轴行（原文「雷痕造成的伤害不会触发该效果」）。③ **判定（C662 九组）**：代施臂 6 道 `[4,5,6,7,8,9]`（全 auto、59.65%）｜手动臂 6 道且 `[t,dmg]` 与代施**逐位相同**（共用排程的直接证据；同拍去重 ⇒ 不是 12）｜无同奏 / 无后续伤害 / 窗外 t=20 / `延1@11` **均 0**｜同奏被第三人消耗 ⇒ 手写实例 0（与同刻占位行 `锁暝 a01` 逐位相同）、代施实例按真实同奏派发｜8 触发源仍 6 道｜反向三发（摘 `延1.auto` / `DUET.holdDur=0` / `auto.times=3`）⇒ 0 / 0 / 3 道并逐位还原｜穿 `gtgzzq` 逐道 `Δdm` 恒 +0.80。④ **改口（不放宽）**：**C639 ④** 旧读「切人后 0 道」在真同奏口径下不成立（那一拍切人本身就会代施延1）⇒ 新判据 = 「手写延1 与**同刻占位行**的 r02 集合逐位相同」＋「代施实例 6 道」；C639 ①②③⑤⑥ 一字未动。⑤ **四闸**：`test-engine` 末行 **`全部通过 (658 项)`**（657→658）｜`baseline-run` **1199/1199 · 漂移 0/0 · exempt 1**（闸0 60/373/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）｜`schema-check` **H=0 W73（S3 72 + S4 1）**｜`migrate-fingerprint` 新档 **4067 行·差异 0**。⑥ **指纹（对 pre 档 = 4025 行 / 差异 35 / 硬失败 49，全有意）**：唯一根因 = 代施延1 派发雷痕；命中面 = **锁暝一条轴 7 条链全部**，每链**纯新增 6 行 `r02`（t=12..17）**、**0 删除行、既有行数字 0 变动**，Σ新增 == Δ累计 **7/7**（<1e-6），合计 **+110,960.853**（链 0/1 14,051.173161｜2/3 15,603.375139｜4/5/6 17,217.252137）；新档 `_backup\j115b\post\fp-archive-post.json`（tag `j115b-post`）。⑦ **重锁**：**不需要**（现有 3 张锁暝卡都不是「持同奏时切人」形状：`jzWin` 的延1 与切换同拍且为手写行 ⇒ 0.3 秒去重、`jzNoDuet` 无同奏）⇒ 卡网结构性看不见，由**指纹轴 + C662** 两层守；若要卡网也吃到，建议集成批加 `锁暝.jzCast@c0` / `锁暝.jzCastNoDuet@c0` 成对轴。⑧ **反向自证（外改坏 2 发，独占窗口）**：关掉代施排程 ⇒ C662+C639 红、`migrate-fingerprint --vs-archive post` 退回 **4025/35/49**；窗口锚点偏 1 秒 ⇒ 只 C662 红（时刻 `[3..8]`）；两发都按 `sha256 D4B231BC…264E84B` / **1,216,214 B** 逐位还原；还原后四闸复绿。⑨ **新登记 J-129（未修）**：手写延1 落在**切人后 0.3 秒内**（`duetOnSwitch` 去重窗）⇒ 代施被去重、静态 gate 又判「期间切过人」⇒ **0 道**（应为 6 道）；实测 `r01@1→心 变1@2→延1@2.2` = 0、延1 挪到 `2.5` = 6、延1 写在切人**之前** `1.8` = 6。⑩ 报告 `_work\parallel-lane-aa.md`、98 号 **§35.4**（改成「已修」+ 边界）、112 号 **§7.130**、26 号 **§4.146 / D471~D474**；**未跑** verify-all／两档／domtest／phase-fields、**未构建** dist、未碰主仓库、未推送。
- 2026-12-05：**parallel/ab 结案 —— 「登场角色时」同族收口（在场 / 离场 / 后台 / 队友）＋ C664**（独立克隆 `C:\002START\ww-parallel\lane-ab`、分支 `parallel/ab`、基线 `cf05870d`；派单 17:00）。① **收口的四条**：`yyxl_onfield`（秧秧·玄翎 C6「若秧秧·玄翎为队伍中登场角色」→ **`onfieldIs(self)`**）｜`fuluoluo_reso`（弗洛洛余响「**不为**队伍中登场角色」→ **`!onfieldIs(self)`**）｜`xg_yiyi_field`（西格莉卡「队伍中登场角色」→ `stack.buff[].scope:"onfield"`）｜`gtgzzq_p5b_onfield`（高天共奏 p5 后半 → `scope:"onfield"`、删 `approxGate`）；同族顺带：仇远万钧一断 `scope:"team"→"onfield"`、秧秧固有【羽誓】、景燃 C6。`DATA_APPROX` **33→29**（wired 16→13）。② **`suisui_field` 核后判「不属本族」**：原文两句受益面都是「山河水境内附近队伍中**所有角色**」，缺的是**场地窗口事件源**（与守岸人【星域】同族），`onfieldIs` 解决不了 ⇒ 只改 `DATA_APPROX.name` 保留条目。③ **引擎 5 处（唯一判据）**：`Engine.Damage.hit` 的 `scope:"onfield"` 从 `!sd.backstage`（招式属性）升级成 **`chrSame(opts.onfieldChr, chr)`（受益者 = 本拍在场者）**，三态不变（`undefined` 退回旧口径 / `null` 本拍无人）；★ 另把 `onfield` 补进 **`after`/`afterEffects`/`settle`** 三档 env —— 此前只有 `pre`/`preAny`/`effectNotice` 有 ⇒ 写在 `after` 的 `onfieldIs` **静默恒假**（本批踩到并修掉，景燃 C6/弗洛洛/秧秧三处的门都在这一档）；`runSimulation` 的三个 hooks 补 `onfieldChr`。④ **数字**：`plan_jin_60s_ref` **3,777,087→3,761,131（−15,956）**｜`rotation/弗洛洛@c0 284,300→260,078`、`@c1 334,391→309,491`、`@c3 485,313→443,368`、`@c6 1,220,176→1,137,587`｜`plan_jin 1,091,341`、`plan_zanfei 2,319,469`、50s `5,495,161` **一位未动**｜`comp/弗洛洛/a11/ysGain` 比值 ×1.199324466（区间内；轴改「前置 13 层」，因为三次手写强化攻击在新口径下不再加层）。⑤ **指纹 vs wave5 = 31 行 / 7 轴 / 38 硬失败，全归因**：折枝 10 行（**在场**的墨鹤吃自己延奏加深 `zhe_yy_deep`，比值恒 **×1.2**）+ 弗洛洛 21 行（`a11` mult 恒少 **247.65 = 82.55×3**）；**7/7 轴 Σ逐行 == Δ累计**（残差 ≤2.4e-11），合计 **−52,955.607536**；新档 `_backup\parallel-ab\post\fp-archive-ab.json`（tag `parallel-ab`，4025 行）⇒ 对新档 **差 0/硬失败 0**。⚠ `--intent-diff` 不接受数字差（要求 `cum` 严格相等）⇒ 另存新档 + 逐行归因表。⑥ **测试 657→658**：新增固定 **C664** 六组（秧秧四种语料 `[1,0,1,0]`、弗洛洛两支 `[10,12]`、西格莉卡三臂、折枝墨鹤 4/4 vs 1/4、四处形状逐个点名、**四条反向**）；改口 6 条（C234/C409/C488/C608/C625/C626）+ 计数三处（C401 29、C434 29/13、C641 KPI）—— 全是「测试把旧口径接成期望」，判据不放宽。⑦ **四闸**：`test-engine` **658/exit0**｜`baseline-run` **1199/1199·漂移 0/0·exempt 1**（闸0 六项、闸1b 三处逐字、闸2 19/19）｜`schema-check` **H=0 W73（S3 72/S4 1）**｜`migrate-fingerprint` **4025 行/差 0（对新档）**；附 `phase-fields` **PASS·踩点 0（437 rules）**。⑧ **J-130（新登记）**：弗洛洛【指挥状态】仍不建模（24 秒窗 / 漂浮期间谁算登场）⇒ C6 的 40%/60% 仍常驻；单角色轴里「她一直在场」⇒ 余响获取 = 0 = **低估**（真实换手期后台强化攻击无事件源）。⑨ 报告 `_work\parallel-lane-ab.md`、112 号 **§7.131**（原写 §7.130，与 lane-aa 撞号 ⇒ 集成顺延）、98 号 **§43**（另 §9.10/§9.12/§13.1/§23.1/§31 各留「已移出」说明）、103 号 **G3** 改口。**未跑 verify-all/两档、未构建 dist、未推送（仓库无远程）**。
- 2026-12-05：**parallel/ac 结案 —— 绯雪 C3「编入队伍 / 恢复意识 2 秒后获得 1 层【雪锈】，最多 1 次」**（独立克隆 `C:\002START\ww-parallel\lane-ac`、分支 `parallel/ac`、基线 `cf05870d48cd`；派单 17:18）。① **纯数据落地**：`雪锈.init=0`；新增轴级 `fxJoinAt=0` / `fxReviveAt=-1` 与 `fxJoinDone`；`hit/preAny + chainMin:3` 在首个 `t>=joinAt+2` 或 `t>=reviveAt+2` 的事件前补 1 层并置标志，两来源共用最多一次；引擎 HTML 0 行。② **测试**：新增 **C665** 七组（形状／0·1·2 链不触发／3 链 2.0s 边界／自定义 join·revive／3 层夹上限／重复不给／`init:1` 反向），同步改口 C342 夹具、C416 轴级输入、C434 近似清单 33→32、C655 规则索引。③ **卡网**：新增 `rotation/绯雪@c3.fxC3JoinBoundary`（18,949／3 命中），轴卡 373→**374**；既有绯雪卡伤害数字未动，16 处 `bx_sf_deep` 账本按新时序重锁，`manifest.relock.oldValues` 3 文件／16 处 from→to。④ **四闸**：`test-engine` **658**／`baseline-run` **1200/1200·漂移0/0·闸0✓·闸2 19/19**／`schema-check` **H=0 W73（72+1）**／`migrate-fingerprint` **4025 行·差0**；`phase-fields` **438 rules·踩点0**。⑤ **基线**：`plan_jin=1,091,341`、`plan_zanfei=2,319,469` 一位未动。⑥ **覆盖面**：绯雪不在指纹 `AXES`，0 差异是覆盖面缺口，由 C665 + 新边界卡补守。报告 `_work\parallel-lane-ac.md` §8、98 号 §9.9。**未跑 verify-all/两档、未构建 dist、未碰主仓库、未推送。**

- 2026-12-05：**wave5 集成 —— lane-y「赞妮【烈阳余烬】自动减层 = 全局 6 秒减 1 层（`stack.decay:"tick"`）」合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 16:31；主库起点 `ff46bef`（`5b03d16` 之后两条 docs-only），lane-y 提交 `ed8f5f6`（基线 `043d686`）；本会话为唯一集成会话）。① **提交**：`c020a4e`(lane-y 合入，11 文件 / +577 −29) → `0df9596`(全量重生成 + C442 重录，63 文件 / +352 −3,761) → 末位 docs。② **编号**：**C654~C659 一字未改**，新增 **C660**（七组）；改口 C427 枚举 +`tick`、C566 注释（断言未动）、C442 结构指纹 `584,341→584,358` / `c4829a65→5e117967`；C5/C641 → **2,319,469 / 5,495,161**；`test-engine` 656 → **657**。③ **冲突 10 处全按语义解**：html 与 `机制-状态.js` 自动合并（只有 tick 相关 +52 行 / 1 段数据）；test-engine 尾块 C654~C659 全留 + C660 追加；MEMORY/WORKLOG 两边全留；**112 撞号** ⇒ lane-y §7.121 顺延 **§7.128**、集成 **§7.129**；**98 撞号** ⇒ lane-y §38 顺延 **§41**、集成 **§42**；生成件取 HEAD 版再生成。④ **重生成**：★ 先把两张方案卡回退 `ff46bef` 再 `baseline-gen --relock=verified`；60/296/181/288/**373**；`relock.oldValues` **2 条 from→to**（`plan_zanfei 2288638→2319469`、`plan_zanfei_50s_ref 5275153→5495161`）、`history` 滚动 10 条；**逐文件去戳记后只有 `manifest.json` 有真实变动**（60 卡 + 2 方案卡除 KPI/戳记外 0 内容差异）。⑤ **四条 KPI**：`plan_zanfei` **2,288,638 → 2,319,469（+30,831）**｜50s **5,275,153 → 5,495,161（+220,008）**｜`plan_jin 1,091,341` 与 60s `3,777,087` **一位未动**。⑥ **指纹 vs wave4 = 4 行 / 8 硬失败，全归因**：赞妮 4 条链各第 12 行 `延1@t=9`，比值**恒 ×1.100000000**（`vuln = 0.1×层数`：layer 命中前 **0 层**、tick **1 层**；该行 `buffIds` 两臂相同、`buffs` 差异键 0）；**4/4 轴 Σ逐行 == Δ累计**（残差 0），合计 **+7,692.439171**；新档 `_backup\wave5\post\fp-archive-wave5.json`（tag wave5，4025 行）。方案卡逐行：`plan_zanfei` 1 行（#53 ×1.75）｜50s 3 行（×2.833333/×2.615385/×1.857143）｜`plan_jin`、60s **0 行**。⑦ **九闸**：`verify-all --tag wave5-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 42.0s**（指纹 4025/差 0｜vs-archive 差 0｜baseline **1199/1199**·闸0 ✓·闸2 19/19｜test-engine **657**｜schema **H=0 W73（72/1）**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9；**交付 HEAD `ae42805` 复跑 `--tag wave5-head` 同 9/0/0 · 42.2s**）。⑧ **受限令牌档**：子会话 `a3197631d5fe6b7eae`（`workspace-write`，工作区 = 项目根，HEAD `0df9596` 跑前=跑后未变）四闸 exit 0 —— `test-engine` **657**（FAIL 0）／`baseline-run` **1199/1199·漂移 0/0·exempt 1**（闸0 60/373/296/181/288/1、闸1b 逐字、闸2 19/19、闸1c 140）／`schema-check` **H 全 0 · W73（72/1）**／指纹 `--vs-archive` **4025 行·差异 0·硬失败 0**；**11 件受测件 sha256+bytes 跑前=跑后 0 项不一致**；唯一跳过 = C454 CLI `EPERM`（跳过≠通过）。⑨ **登记**：**J-128**（lane-y 原写 J-126，与 lane-t 撞号 ⇒ 集成顺延；派单推算「正确应为 13」与 Wu 口径数学上不相容 —— tick 下 131→132 步 = **20→21**；若实机 13，缺口在**入账侧**）｜**+0 / −0 条 `DATA_APPROX`**（仍 29 项）｜文案笔误一处（`机制-状态.js` 第 3004 行「…掉到 7」应为 **8**，纯注释、本批不改）。⑩ 报告 `_work\wave5-ember-tick-integration.md`、112 号 **§7.129**、98 号 **§42**；lane-y 报告 `_work\parallel-lane-y.md` 随 `c020a4e` 入库。**未构建 dist、未跑 ui-v2 全量测试、未推送（仓库无远程）**。

- 2026-12-05：**parallel/y · 赞妮【烈阳余烬】自动减层 = 全局 6 秒减 1 层**（独立克隆 `C:\002START\ww-parallel\lane-y`、分支 `parallel/y`、起点 `043d686`；派单 15:43 + **Wu 2026-12-05 15:44 当面口径**）。① **口径五条**：一个全局 6 秒计时器每次到期**总层数减 1**／从**首次获得**起算、新获得**不重置**／归零**停表**、重获**重新起算**／同刻**先到期后获得**／**不是**每层独立、不是同批消失、不是整窗刷新（例：t0 得 10→t6 为 9→t12 为 8；t0 得 5、t3 再得 5→t6 为 9）。② **改前错**：`stack.ember` 的 `decay:"layer"`（v514 读法）让**同批入账的层按同一时刻表整批判死** ⇒ 50s 参考轴 131→132 步 **13→8**。③ **落地**：引擎新增第四型 **`decay:"tick"`**（`_stkInit` 加 `tickAt`；**`_stackSync` 唯一写方**：`prev<=0 → tickAt=t+dur`、`nv<=0 → tickAt=-1` 停表、`until=tickAt+dur*(n-1)`；**`_liveN`** 与 **`stackStep`** 同源 tick 分支，`while(n>0 && tt>=tickAt)` 追平，**到期含等**；`stackStep` 在 html **10353 行** = 命中/结算之前 ⇒ 同刻顺序天然成立）；数据侧 `layer→tick`（`max 60`/`dur 6` 不动）。④ **普查**：24 条 `stack` = refresh **18** / layer **2**（露西.后门、卡提希娅.决意层，各自原文明确**不动**）/ none **3** / tick **1**；引擎自动减层 6 条路径逐条过，只有 `stackStep`+`_liveN` 加分支，DOT 四型字段一位未动；全库 133 处同类句式扫过 ⇒ **没有第二条需要 tick 的资源**（穗穗【春生】不在 `stack` 且不驱动乘区）。⑤ **★ 与派单「正确应为 13」的差异（J-126）**：tick 下到 51.8s 入账 75 层、上次归零 35.1s、只到期 2 次 ⇒ **20→21**；13 是「旧轨迹 13−1+1」的推算，而旧轨迹 13 本身是整批到期错出来的 ⇒ **数学上到不了**，若实机确为 13 则缺口在**入账侧**（余烬 +层量/转化上限/光噪层数），已登记 **J-126** 请 Wu 复核。⑥ **测试**：新增固定 **C660** 七组（形状/全库分布、Wu 四例**含 t5 手动消耗 1 后 t6 仍自动 −1**、真实通路、50s 轴 129~132 步 tick-vs-layer-vs-none、`stackLive` 同源、其他资源回归、反向自证），`test-engine` 650→**651**；**改口 3 处**：C427 枚举 +tick、C566 注释（断言未动，计时交给 C660）、C442 结构指纹 `585,681/151b3799→585,698/3bb64ba3`；C5 常量与 C641 实测 → **2,319,469 / 5,495,161**。⑦ **数字**：`plan_zanfei` **2,288,638→2,319,469（+30,831，仅 #53 延1@19.27 一行）**｜50s 轴 **5,275,153→5,495,161（+220,008，仅 3 行延1）**｜`plan_jin`/60s 轴一位未动｜**Σ逐行==Δ累计**。⑧ **重锁**：仅 2 张方案卡 `expect.kpi`，`oldValues` 2 条 from→to（先回 HEAD、改完 C5 常量再生成才不会空）。⑨ **四闸**：`test-engine` **651/exit0**｜`baseline-run` **1193/1193·漂移0/0·exempt1/exit0**（闸0 ✓、闸1b 三处逐字、闸2 19/19、闸1c 140）｜`schema-check` **H=0/W73（72+1）/exit0**｜`migrate-fingerprint` **4025 行/差异0/exit0**。⑩ 报告 `_work\parallel-lane-y.md`、112 号 **§7.121**、98 号 **§38**、术语约定 **§6.17.1**（新增 `stack` 四型判据表）。**未跑 verify-all/两档、未构建 dist、未碰主仓库**；★ 环境差异：`baseline-gen` 需要 `.jxai\tmp\echo_final2.json`（非仓库件），本克隆从主库拷入（sha256 `75D3015F…3725265`）。

- 2026-12-05：**并行第四波集成 —— 六路（lane-s/t/u/v/w/x）合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 16:03，主库起点 `043d686`，六路共同基点同为 `36a90cc`；本会话为唯一集成会话；lane-y 不在本批）。① **提交**：`af12319`(s) → `6f43bcb`+`5ad527e`(t) → `2d082f4`+`1c7d23b`+`16412ba`(u) → `22b2efa`+`87c97c8`(v) → `f51e8e3`+`db36ba1`(w) → `4619fe1`+`ec4b68e`+`2528a90`(x) → **`c8d5a15`(终态全量重生成)** → 末位 docs。② **编号 C 一字未改**：**C654**(13 条老通配 `wear:true`)／**C655**(绯雪本拍在场者＋洛瑟菈切模态裁定)／**C656**(电髓实际持有人/切人闭合)／**C657**(J-87 干涉实际层数+基础上限／J-89 凝识按目标)／**C658**(追加段 realAttach 晚判＋千咲 C1)／**C659**(菲比 C1 动态上限+赞妮转化／xlls_p5c 变奏收件人／eff_base_layer 接线)；`test-engine` 650→**656**。③ **逐层三闸**：s 651/1193｜t 652/**1195**｜u 653/**1197**｜v 654/1197｜w 655/1197｜x 656/**1199**；每层漂移 0/0·闸0 ✓·闸1b 逐字·闸2 19/19，schema 全 H=0。④ **冲突**：test-engine 尾块 ×5（按 C 编号拼接）；MEMORY/WORKLOG 全留；**112 六路都写 §7.121** ⇒ s 保留、t/u/v/w/x 顺延 **§7.122~§7.126**、集成回执 **§7.127**；**26 撞号** ⇒ u 保留 §4.144/D465~D466、v 改 **§4.145/D467~D470**；**98 撞号** ⇒ u 保留 §38、x 改 **§39**、集成回执 **§40**；生成件一律取 HEAD + 各层 `baseline-gen --relock=verified` 重生成。⑤ **终态重生成**：60/296/**181**/288/**373**；**四条 KPI 一位未动**（`plan_jin 1,091,341`／`plan_zanfei 2,288,638`／50s `5,275,153`／60s `3,777,087`）；★ **先回退 75 个数值变动文件到 `043d686` 再生成**；`relock.oldValues` **74 文件**、`history` 10 条；**复现性 = 与逐层产物 canonical 0 差异（75/75）**。⑥ **指纹 vs wave3 = 868 行/903 硬失败全归因**：**s 0｜t 2(纯账本)｜u 0｜v 850（爱弥斯256/达妮娅206/莫宁144/清宵109/陆·赫斯75/琳奈56/穗穗4，自身合计 −356,327.345，与其克隆自测逐位一致）｜w 8（千咲6/丽贝卡1/夏空1，+4,029.750）｜x 8(纯账本)**；**6 升/852 降**、**35/35 轴 Σ逐行=Δ累计**、合计 **−352,297.595**；新档 `_backup\wave4\post\fp-archive-wave4.json`（tag wave4，4025 行）+ 逐层档 `_backup\wave4\layers\`。⑦ **九闸**：`verify-all --tag wave4-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.6s**（baseline **1199/1199**·闸0 ✓·闸2 19/19｜test-engine **656**｜schema **H=0 W73（72/1）**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9｜指纹与 vs-archive 差 0；**交付 HEAD `d4c0e01` 复跑 `--tag wave4-head` 同 9/0/0 · 51.6s**）。⑧ **受限令牌档**（子会话 `2848dde30e2e58e542`，`workspace-write`，工作区 = 项目根，HEAD `a5a78d9` 全程未变）四闸 exit 0：`test-engine` **656**（FAIL 0，唯一跳过 = C454 CLI 子判据 `EPERM`，跳过≠通过）／`baseline-run` **1199/1199·漂移 0/0·exempt 1**（闸0 `60/373/296/181/288/1`、闸1b `1091341`/`2288638` 三处逐字、闸2 19/19、闸1c verified 140）／`schema-check` **H=0 W73（72+1）**／`migrate-fingerprint --vs-archive` **4025 行·差异 0·硬失败 0**；**11 件受测文件 sha256 跑前=跑后 0 项不一致**、`git status` 跑前=跑后（`manual-checklist` 重写逐字节相同）；两档项数一致（656/656、1199/1199、4025/4025）。⑨ **登记**：lane-w 沿用 **J-121/J-122**（判为同族延续，未重编号；要区分可另立 J-128/J-129）；各 lane 仍挂原样保留（绯雪 3 链编队 2 秒无事件源、洛瑟菈切模态 J-127、齿轨轮回/锁定目标、千咲锁定目标、`eff_base_layer` 层数不进卡网）。⑩ 报告 `_work\parallel-wave4-integration.md`、112 号 **§7.127**、98 号 **§40**；lane 报告 s/t/u/v/w/x 随各自提交入库。**未构建 dist、未跑 ui-v2 测试、未推送（仓库无远程）**。

- 2026-12-05：**parallel/s · 13 条老通配触发遍 `wear:true` 收口（C654）**（独立克隆 `C:\002START\ww-parallel\lane-s`、分支 `parallel/s`、起点 `36a90cce470a1c53abad5eebb21bdd7b642558ad`）。① **逐条核原文**：当前 13 条 `chr:"*"+fromSet` 且无 `wear` 全是自身型套装效果；7 条静态常驻（`ylhc_p2`、`wjltzy_p2/p5a/p5b`、`lljdzx_p2`、`qingyun_p2`、`gtgzzq_p2`）只补 `wear:true`、保留原 id；6 条持续窗（`lljdzx_p5a/p5b`、`thyyzy_p5a/p5b`、`ydrgzl_p5a/p5b`）补 `wear:true` + `{chr}` 模板，双穿戴者各开各窗。② **测试**：新增固定 **C654**（13 条形状／全库 30 条通配全部 wear／直调 `isActive` 队友 off、本人 on／六族双穿戴者实名窗与 `instOf` 不串窗／队友单独触发窗空／摘 wear 与改常量 id 两档反向），`test-engine` 650→**651**。③ **重锁**：24 文件 / 30 张卡 / 98 处 `buffIds` 字符串 from→to，**数值变化 0**；`plan_jin 1091341`、`plan_zanfei 2288638` 一位未动。④ **四闸**：`test-engine` **651/exit0**｜`baseline-run` **1193/1193·漂移0/0·exempt1**（闸0 ✓、闸1b 三处逐字、闸2 19/19）｜`schema-check` **H=0/W73（S3 72+S4 1）**｜`migrate-fingerprint` **4025 行·差异0·硬失败0**；pre/post 指纹差 0 = 默认配装条件不达，由 C654 + 30 张重锁卡守。⑤ 未跑 verify-all/两档、未构建 dist、未推送；报告 `_work\parallel-lane-s.md`、112 号 **§7.121**。

- 2026-12-05：**parallel/t（lane-t）结案 —— J-126 绯雪【细雪】四处「自身为队伍中登场角色时」从「在队近似」改成「本拍在场者」＋ J-127 洛瑟菈「切换模态」裁定（无事件源 ⇒ 结构性不可达，不猜）**（独立克隆 `C:\002START\ww-parallel\lane-t`、分支 `parallel/t`、基线 `36a90cce470a1c53abad5eebb21bdd7b642558ad`；派单 14:47）。① **原文**（`_appfeng-cache\1108.json`）：1 层加深 30%／2 层额外 102%／3 层再加深 30%／C6 final 25% **四处都带**「自身为队伍中登场角色时」。② **改前三个后果**：`bx_sf_deep` 是 `hit/pre`（只在自己命中时写）⇒ 队友附加那一拍读不到（boost 恒 0）；写过就 `dur:999` 常驻 ⇒ **延奏离场后仍吃**；③④ 两条额外 102% 无前置门。③ **引擎 6 处**：`Engine.Buff.presenceYes`（唯一判据，三态：`undefined` 退回旧口径／`null` 本拍无人／归属 `owner‖实名chr‖who`）｜`Engine.Damage.hit` 主循环升成独立判据（**只对不带 `scope:onfield|backstage` 的条目** —— 那两个 scope 的在场语义由 `_onFieldNow` 判、方向相反）｜`effBoostOf`／`effFinalOf` 共用同一函数（在场者取 `TL._onfieldChr`）｜`_mkBuff` 补拷 `presence`｜`_env` 新增 `onfield`/`onfieldIs(x)`（`_fn` 默认内联兜底，`new Function` 访问不到闭包）。**数据 4 处**：②⑤ 改 `hit/preAny`+`presence`+`thisHit`；③④ `if` 加 `onfieldIs(self)`。④ **时序边界**：`nowActive` 快照早于 `preAny` ⇒ `thisHit` 只在同 id 不在快照里时补新实例（0→1 层那拍吃 0.3；2→3 层那拍仍 0.3、下一拍 0.6）。⑤ **C655（+1 → 651）**：登场 0→0.3（比 1.300000、账本出 id）／3 层 0.3→0.6／**离场 0**／C6 在场 0.6+final1.25 vs 离场 0+1／presence 三态／**后台不误伤**（backstage 与普通技能在场/无人比值逐位相同 ×1.294）／**切模态结构性不可达**（stack 键集合、`rule.on` 无模态档、两模态各自成场、31s 清层、dur30→60 反向）／**四档反向**（摘 presence 离场 0→0.6；摘 thisHit 首次 0.3→0；摘 C6④ onfieldIs 额外明细 0→1；摘 C6 presence final 1→1.25）逐位还原。⑥ **卡网**：`baseline-gen --chars=绯雪 --relock=pending` ⇒ 既有 5 张**纯账本**重锁（`case/绯雪/{s01,e21,r11}` 链 3~6、`rotation/@c3/@c6` 第 1 行多 `bx_sf_deep`，数字一位未动）＋成对轴 `@c0.fxOnfield` 22,061 ↔ `@c0.fxNotOnfield` 78,991（同一「雪锈 1→3、三次附加」，只差第 2/3 拍谁在行动）；`baseline-run` **1195/1195 · 漂移 0/0 · 闸0 ✓ · 闸1b 逐字 · 闸2 19/19**。⑦ **指纹**：vs wave3 档 **4025 行 / 差异 2 行**（绯雪链 3、链 6 第 1 行 `s01`，`buffIds []→[bx_sf_deep]`，累计逐位相同）⇒ `--intent-diff` 内容级登记后 **未登记 0 / 硬失败 0**；新档 `_backup\v596\post\fp-archive-v596.json`，对新档差 0。⑧ **四闸**：`test-engine` **651**｜`baseline-run` **1195/1195**｜`schema-check` **H=0 W73**｜`migrate-fingerprint` **4025/差0**；另 `phase-fields` PASS（436 rules / 踩点 0）。**未跑** verify-all/两档、未构建 dist。⑨ **J-127 洛瑟菈**：语义 = **窗口提前终止**（层数依附窗口 ⇒ 等效清零），**不是**移除状态定义/停掉新模态下重新获取；模态是整场前提（`ECHO_CONFIG[].mode`）⇒ 无切换事件源 ⇒ **不新建**（判据与将来形状写死在 `DATA_STATES.洛瑟菈.stack` 注释 + 98 号 §18.2 + 103 号 B4，C655 G 组钉边界）。⑩ **C323 改口**：读数收窄到第一拍（t=2、两臂同为雪锈 0），判据 1.6/2.4 一字未放宽（v596 后第二拍真的开始吃 30%）。⑪ **仍挂**：3 链「编入队伍」按 `res.雪锈.init` 近似（无编队事件）；同族「登场角色时」近似（秧秧·玄翎 `yyxl_onfield`／穗穗 `suisui_field`／弗洛洛「不为登场角色时」）本批未动，`onfieldIs` 已可用。报告 `_work\parallel-lane-t.md`、112 号 **§7.121**；未推送（仓库无远程）。

- 2026-12-05：**parallel/u 结案 —— 漂泊者-导电【电髓】实际持有人与切人闭合**（派单 14:47，克隆 `C:\002START\ww-parallel\lane-u`，分支 `parallel/u`，起点 `36a90cce470a1c53abad5eebb21bdd7b642558ad`）。① **原文** `1309.json` skill[5]：下一位角色获得电髓 20 秒、切人移除；持有人本人附加异常效应后消耗电髓并获得 14 秒全伤加深，切人提前结束。② **落地**：新增 `buffOnFor(id,chr)`（窗口时刻 + 实例 `forChr`）与 `TL.offOnLeaveStep`（普通手写行施放者 / 自动行上一行动行人 / 延奏行后 null）；静态标记与动态加深带 `offOnLeave:true`，删 `res.dmUntil` 近似，加深去掉 `scope:"onfield"`。③ **C656** 覆盖实际持有人/授予者自己/非持有人、切人删窗且返回不复活、持有人延奏离场、20 秒到期、14 秒边界、新延奏刷新、后台命中不替持有人消耗、两发生产件反向；`test-engine` **650→651**。④ **卡网** 1193→**1195**：新增 `diemiSwitch`/`diemiExpire` 两张 ×1 负向对比卡，既有 `withOutro` ×1.25 与两条 KPI **1,091,341 / 2,288,638 一位不动**；`oldValues=0`（只新增，既有卡数字 0 漂移）。⑤ **四闸**：`baseline-run` **1195/1195·漂移0/0·闸0✓·闸2 19/19**｜`schema-check` **H=0 W73（S3 72/S4 1）**｜指纹 **4025 行·差异0**（pre/post/自一致均 0）｜`phase-fields` 踩点 0。⑥ 98 号 §38、112 号 §7.123、26 号 §4.144/D465~D466；代码提交 **`5d133c5`**；报告 `_work\parallel-lane-u.md`。未跑 verify-all/两档，未构建 dist，未碰主仓库。

- 2026-12-05：**lane-v · J-87 结案（集谐·干涉按「目标实际层数 + 基础上限」计伤；达妮娅 C6 不再越上限）＋ J-89 结案（凝识首击/干涉附赠按目标记账、失去意识轴级输入、到期整块清层）**（独立克隆 `C:\002START\ww-parallel\lane-v`、分支 `parallel/v`、起点 `36a90cce`；派单 14:47；**不跑** verify-all/两档、**不构建** dist、不碰主仓库）。① **原文**：J-87 = 5 位响应者「每有一层…最终伤害 +0.12%」＋「层数**上限** +1」（清宵 1413 / 达妮娅 1211 / 莫宁 1209 / 琳奈 1509 / 陆·赫斯 1510 逐字同构）；J-89 = `1413.json` skill[6]「心识锁定…**同一目标只能触发1次**」／「谐度破坏额外 +1 层【集谐·干涉】…同一目标只能触发1次」／「**失去意识**⇒不再获得且已有失效」／「直接造成的伤害击败…」／「上限 15、持续 30 秒」。② **改前病灶**：`layers` **恒 = cap**（v402「目标常驻在上限」）⇒ 没出过谐度破坏也白吃 cap 层（`state/layers/cap = 0/3/3`），达妮娅 C6 只能抬标量 ⇒ `layers/cap = 3/2` **越上限**；`res.ningshiFirst` / `_jxQingDone` 是**队伍级一次性** ⇒ 多怪转火后新目标不再触发（B 锁定 3）；「失去意识」无事件源（`on:"down"` 0 条）。③ **落地**：引擎 3 处 —— `Engine.Damage.hit` 读 `opts.targetState["集谐·干涉"]`（`stacks>0 && until>hitT`）并 `min(opts.jxCap,…)`（直接调用仍退回 `opts.jxLayers`）；`_hitOpts` 增 `jxCap`、删 `_jxLayersLive/_jxBonus` 与达妮娅 C6 常驻块；处决段新增 `_jxOnce`（目标级 `once:` 记账，转火随目标状态清）+ `_jxAddLayers`（夹 cap），清宵凝识与达妮娅 C6 共用，C6 补 `cd:达妮娅·集谐干涉` 3 秒目标级窗。数据 3+3 —— 删 `res.ningshiFirst`、首击改 `targets:[心识锁定, 凝识·首击]`、新增失去意识清层 pre 规则、`enter`/`defeat` 加 `axisVal('qingDown')<=0` 门、`_axis` 新增 **`qingDown`**（0/1，默认 0）。UI 只改文案（「集谐干涉层数」→「集谐干涉上限…按目标实际层数结算」）。④ **实测**：无处决 `0/0`（响应者 `finalMult` 全 1）；一处决 `2/2`、`finalMult−1 = 0.024`（反解 2 层）；t=40 过期 `fin 0`；清宵 3 链 1+2=3 夹到 cap 2；达妮娅 C6 `2/2` 不越顶、同目标 3 秒内二次 exec 只留 1、10 秒后 +1；多怪 A→B 转火后 B 状态 2、同目标二次 exec 1；凝识单目标 4/4/4、多怪 B 锁定 **7**（改前 3）、直伤击败 9/until 50、效应击杀不变、锁定 20 夹 15、`qingDown=1` ⇒ 0 层/锁定 3/击败 0。⑤ **测试 650 → 651**：新增 **C657** 八组（形状／J-87 每层精确+过期+夹上限／多目标与 C6 3 秒窗／J-89 单目标／多怪转火／击败／失去意识／**反向四臂**：干涉 `dur=0`⇒fin 0、达妮娅 5 链⇒状态 1、摘 `凝识·首击`⇒三击 4→6、拆 enter 门后留/再拆清层规则⇒0/3 ↔ 1/4）。**改口 12 项**（C33/C340/C416/C506/C569/C570/C571/C614/C615/C620/C621/C638；绝对值一律按 `1/(1+hb×0.12%×cap)` 换算，未放宽）。⑥ **卡网**：`--chars=清宵,达妮娅,莫宁,琳奈,陆·赫斯,穗穗 --relock=pending` ⇒ **6 角色 / 69 张卡**（`rotation/清宵 292230`、`@c6 达妮娅 935906`、`莫宁@c0 24992`、`陆·赫斯@c0.lj3 93861`、`琳奈@c6 486202`、`穗穗@c0 89564`）；**两条预设 KPI 一位未动**（1,091,341 / 2,288,638 = 两队都无响应者）。⑦ **指纹 vs pre596（现拍）**：**850 行 / 31 轴 / 硬失败 881**，**31/31 轴 Σ逐行==Δ累计**、合计 **−356,327.345**；比值只有 **1.024 / 1.036 / 1.01171875 / 1.011857708**（后两个是 C6 臂 3→2、2→1 层）；逐角色行数 爱弥斯 256｜达妮娅 206｜莫宁 144｜清宵 109｜陆·赫斯 75｜琳奈 56｜穗穗 4；新档 `_backup\v596\post\fp-archive-v596.json`。⑧ **四闸**：`test-engine` **651** / `baseline-run` **1193/1193·漂移 0/0·exempt 1**（闸0 ✓·闸1b 逐字·闸2 19/19）/ `schema-check` **H=0 W73** / `migrate-fingerprint` **4025 行·差 0**（对 v596 档 `--vs-archive` 差 0）；另跑 `phase-fields` **PASS/踩点 0**。⑨ **仍挂**：失去意识只有轴级输入（无事件源、整条轴共用）｜凝识逐层衰减原文未给（30 秒整块清）｜陆·赫斯 C6「无视上限」仍走 `add.final`｜达妮娅 C6 的「失谐」由「偏谐值满才能处决」隐含｜**本批不涉及 `DATA_APPROX`**（98 号未动）。报告 `_work\parallel-lane-v.md`、112 号 **§7.124**、26 号 **§4.145 / D467~D470**、术语约定 §3.10.1 改口。


- 2026-12-05：**parallel/w 结案 —— J-121 追加段真实附加晚判 + J-122 千咲 C1 真附加（C658）**。独立克隆 `C:\002START\ww-parallel\lane-w`、分支 `parallel/w`、基线 `36a90cce470a1c53abad5eebb21bdd7b642558ad`。① **J-121**：`Mech.attachOf(from)`/`TL.lateTrig` 增加附加账游标；post 前记游标，append 段结算前只补一次 `realAttach` 窄晚判，共享 `realAttachDone`、`deferNow:true`，不重跑 Mech.post、不递归、不重复开窗。② **J-122**：规则 ①/⑥ 用 `target.ledgerOnly` 写真实附加账，规则 ⑥a 同拍建 `qx_c1_atk`（+30%攻/15s）与 `qx_c1_fix`（61803/每战一次）；静态 `qx_c1_fix` 删除，旧生产件缺失的 `qx_c1_atk` 按原文补回。③ **测试**：650→**651**，新增 C658（append/非append/队友/本击下一击/反向/C1）；C610 源码锚更新为带游标签名，C614 追加段“下一击”断言改口。④ **重锁**：`cards/千咲.json`、`cards/丽贝卡.json`、`rotations/丽贝卡@c6.json` 三文件；千咲单技能卡移除非附加首击的 61803、e11 增加攻击窗；丽贝卡 c6 395758→**429953**。⑤ **指纹** vs pre = **8 行/12 硬失败**（千咲链4/6各3、丽贝卡链6 1、夏空链6 1），四轴 Σ逐行=Δ累计（最大误差 1.91e-11）；post 自比 **4025行/差0**。⑥ **四闸**：test-engine **651**、baseline **1193/1193·漂移0/0·exempt1**、schema **H=0 W73（72+1）**、指纹 **4025/差0**。两条 KPI 未动。未跑 verify-all/两档、未构建 dist、未推送。报告 `_work\parallel-lane-w.md`、112 号 **§7.125**（原写 §7.121 与 lane-s 撞号）、98 号 **§9.13/§36.2/§37.2** 已同步。

- 2026-12-05：**lane-x / U-01 实现批开工**（独立克隆 `C:\002START\ww-parallel\lane-x`、分支 `parallel/x`、起点 `36a90cce470a1c53abad5eebb21bdd7b642558ad`）。范围：菲比 C1 `target` 补层改走 `stackAdd` 动态上限与真实附加账；`xlls_p5c` 补 `forNext + requireSkill:"变*"`；`eff_base_layer` 在 `effectMaxStacks()` 真接线并删除 `shuangfrost.baseCap` 死字段；固定 **C659**、普通/变奏成对轴、指定四闸。pre 指纹已存 `_backup/u01/pre/fp-archive-u01-pre.json`（4025 行）。不跑 verify-all/两档、不构建 dist、不碰主仓库。

- 2026-12-05：**lane-x / U-01 实现批完成（v596）—— 菲比 C1 动态补层 ＋ `xlls_p5c` 变奏收件人 ＋ `eff_base_layer` 真接线**（分支 `parallel/x`，起点 `36a90cc`；本批**只在本克隆**，未碰主仓库）。① **①菲比 C1**：`target` 从 `{add:"10 - target.光噪效应", max:10}` 改成 `{add:99, effect:true, dur:30}` —— 由 `stackAdd` 按 `effectMaxStacks()` **动态上限**夹取（千咲 `effCap +3` 窗内 10→**13** 层；开关关时 1／1+3=**4**），并进 `appliedEffects` 与逐事件真实附加账。② **赞妮转化**：新增单一转换器 `TL.convertEffectNow`（`applyEffects` 与命中内 `target` 步共用）+ `hooks.effectConvert` ⇒ C1 补层那一拍**立刻结算并转烈阳余烬**（队里有赞妮时 `effTotal` 726.772→**6,771.335**、`conv` 1→**11**、`embers 11`、焰光 55、目标光噪清零）；`stackAdd` 加第 7 参 `dur`（`target` 步可显式传）。③ **`xlls_p5c`** 补 `forNext:true + requireSkill:"变*"`：收件人从**穿戴者自己**改成「下一位**变奏**登场者」（普通上场不吃、窗从变奏行起算 15 秒、单角色轴结构性 0）。④ **`eff_base_layer`**：新 `effectBaseStacks(name,m)`（只作用于光噪/霜冻，其它效应仍走 `maxStacks`）→ `wired:true`；删 `DATA_EFFECT_PARAMS.shuangfrost.baseCap` 死字段，`schema-check` S5 把它改成**禁止项**（出现即硬错）。⑤ **测试 650→651**：新增 **C659**（五组：形状／动态上限／赞妮转化／开关两向／xlls 收件人 + 两条内嵌反向）；改口 5 条既有断言**不放宽判据**（C30 forNext 36→37、C434 wired 15→16、C442 结构指纹按实测重录 ＝ `eff_base_layer.delta` 文案每行短 20 字符 × 67/48 行、C545 `pushEff(` 10→11、C645/C650 静态门槛名单 1→2 条）；C515 ⑤ 的「第二半」改由**双角色臂**（洛瑟菈 xlls ＋ 散华）守。⑥ **卡网 369→371**：新增 `rotation/菲比@c1.c1zanni`（59,244 / effTotal 6,771.335）与 `rotation/洛瑟菈@c0.xlRitualNext`（41,866，变1 与窗内 a1 带 p5c、t=18.0 不带）；重锁 `xlRitual` **21,307→20,276**、`xlRitualOff` **145,957→139,687**（`manifest.relock.oldValues` 有 from→to + reason）。⑦ **四闸**：`test-engine` **651/651**｜`baseline-run` **1195/1195 · 漂移 0/0 · exempt 1**（闸0 60/**371**/296/179/288/1、闸1b `1091341`/`2288638` 三处逐字、闸2 19/19、闸1c 140）｜`schema-check` **H=0 W73（S3 72 / S4 1）**｜`migrate-fingerprint` **4025 行 / 差异 0**；附 `phase-fields` **PASS 踩点 0**。⑧ **指纹 vs `u01-pre` = 8 行 / 8 硬失败，全部有意**：唯一根因 = `xlls_p5c` 收件人改口径，命中「穗穗」4 条链各 2 行（`t=10 延1` 与 `t=11 谐1` **少 `xlls_p5c`**），**伤害一位不动**（四段累计逐位相同）；**菲比 C1 在指纹里 0 行** = `AXES` 条件不达（无赞妮/链 0）⇒ **覆盖面缺口**（D205 ⑥），由新卡 + C659 ③ 守；新档 `_backup\u01\post\fp-archive-u01-post.json`（tag `u01-post`）。⑨ **外改坏反向自证两次**（独占窗口，D203）：摘 C1 `effect:true` ⇒ test-engine 失败 3（C659/C136/C651）+ baseline 1194/1195（唯一红 = 新卡）｜摘 `xlls_p5c` 的 `forNext+requireSkill` ⇒ 失败 6（C659/C515/C645/C650/C30/C468）+ baseline 1192/1195（xlRitual/xlRitualNext/xlRitualOff）；两次都逐位还原（`B5E0335F…` / `CCBA4EF9…`）。⑩ **两条预设 KPI 一位未动**（2,288,638 / 1,091,341）；报告 `_work\parallel-lane-x.md` §10、112 号 **§7.126**（原写 §7.121 与 lane-s 撞号）、98 号 **§4.5 + §39**（原写 §38 与 lane-u 撞号）；**实现提交 `6e411cc`**（本克隆 `parallel/x`，**未推送、未碰主仓库**）。**未跑 verify-all／两档／domtest、未构建 dist、未推送**。

- 2026-12-05：**并行第三波集成 —— 六路（lane-m/n/o/p/q/r）合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 14:09，主库起点 `3004b0b`，六路共同基点同为 `3004b0b`；本会话为唯一集成会话）。① **提交**：`9650761`+`20d32c7`(m) → `d2043db`(n) → `f502e4d`(o) → `e253836`+`f21fb6e`(p) → `430e09a`+`312e64b`(q) → `744d83b`+`50bdf1f`(r) → **`a2e7d84`(终态全量重生成)** → 末位 docs。② **编号一字未改**：**C648**(J-121 append 段事件级协同触发)／**C649**(J-122 千咲绞痕来源收窄+两态)／**C650**(J-123 `bbfs_p5b` `requireSkill:"变*"`)／**C651**(命中内 realAttach 晚判)／**C653**(Q-12 删折枝 `zhe_c6_atk`)／**C652**(Q-01 声骸副词条防御固定)；`test-engine` 644→**650**。③ **逐层三闸**：m 645/1189｜n 646/1189｜o 647/**1191**｜p 648/1191｜q 649/1191｜r 650/**1193**；每层漂移 0/0·闸0 ✓·闸1b 逐字·闸2 19/19，schema 全 H=0。④ **冲突 5 处**：test-engine 尾块 ×5（按编号拼接，**实际顺序 C647→C651→C648→C649→C650→C653**）；MEMORY/WORKLOG 条目全留、表头一份；**112 号撞号**（n 与 q 都写 §7.118 ⇒ n 保留、q 改 **§7.119**、集成回执落 **§7.120**）；生成件取 HEAD 再生成；**★ C650×C651 测试隔离**——C651 的 `arm()` 就地改 4 人 `ECHO_CONFIG` 不还原 ⇒ 残留「卡提希娅 chain=4」让 C650 普通臂凭空吃 `ch__4_elem_31`（2734.211792→**3016.089296**，+10.31%）；**修隔离不改期望**（整键快照 + `finally` 还原），C651 自身读数一位不变。⑤ **终态重生成**：60/296/179/288/**369**；`plan_jin` **1,091,341 未动**｜`plan_zanfei` **2,294,977→2,288,638**｜50s 参考轴 **5,283,294→5,275,153**｜60s 参考轴 3,777,087 未动；★ **先把本批数值变动的 91 个文件回退 `3004b0b` 再生成**，否则 `oldValues` 空；**复现性自证 = 与逐层产物逐文件（去戳）0 差异**；`relock.oldValues` **91 文件**、`history` 10 条。⑥ **指纹 vs wave2 = 105 行/148 硬失败全归因**：**lane-n 26**（千咲）｜**lane-p 54**（13 角色 realAttach 晚判）｜**lane-q 27**（折枝）｜**m/o/r 0 = 条件不达（D396）**，由 C648/C650/C652 + 4 张成对卡守；**0 升/105 降**、**234/234 轴 Σ逐行=Δ累计**（最大偏差 6e-10）、合计 **−174,912.132**；新档 `_backup\wave3\post\fp-archive-wave3.json`（tag wave3，4025 行）+ 逐层档 `_backup\wave3\layers\`。⑦ **九闸**：`verify-all --tag wave3-final2 --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 41.7s**（baseline 1193/1193·闸0 ✓·闸2 19/19｜test-engine **650**｜H=0 W73（72/1）｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9｜指纹与 vs-archive 差 0）。⑧ **受限令牌档**：**第一次派发作废**（`7259963b960211d4bb`——本会话在它跑测窗口内回退 91 文件+重生成，工作区被改；它自己在稳定树上补跑 passB 得同一结论），改派第二次 `0d07b79b22885bf003`（`workspace-write`，工作区=项目根，HEAD `8f7cd2c` 全程未变）四闸 exit 0：`test-engine` **650** / `baseline-run` **1193/1193·漂移 0/0·exempt 1**（闸0 60/369/296/179/288/1、闸1b `1091341`/`2288638` 三处逐字、闸2 19/19、闸1c 140）/ `schema-check` **H=0 W73（S3 72 / S4 1）** / 指纹 **4025 行·差异 0·硬失败 0**；**11 件受测文件 sha256 跑前=跑后 0 项不一致**；唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`（跳过≠通过，函数级三条仍硬判）。⑨ **ui-v2**：`echoLoadout` **2/2**、`rowOverrides`+`equipmentTexts` **8/8**；全量 **79/89**，10 条**陈旧硬编码期望**（KPI 2,294,977→2,288,638、焰光 `[110,110,115]`→`[105,105,105]`；另 1 条 `bridge.test.js:147` `er:1` 既有）⇒ **未改**，登记 **J-125**。⑩ 报告 `_work\parallel-wave3-integration.md`、112 号 **§7.120**、98 号 **§37**；lane 报告 o/p/q/r 四份从克隆补入。**未构建 dist、未推送（仓库无远程）**。

- 2026-12-05：**parallel/n · J-122 千咲绞痕收窄 ＋「绞痕 / 绞痕·终焉」两态**（独立克隆 `C:\002START\ww-parallel\lane-n`，分支 `parallel/n`，起点 `3004b0b`；派单 13:35）。① **原文**（`_appfeng-cache\1508.json` skill[2]）列 4 种附加方式：共鸣技能命中 / 施放齿轨轮回一定时间内命中 / 收弦命中 / **锁定目标**；改前规则 ① 是「千咲**任意命中**」（探针实测 **23 个 code 全中**，含普攻/重击/解放/变奏/延奏/处决）。② **收窄**：`when:{skills:["e01","e11","e12","s11"]}`（共鸣技能【碎面构图】三个伤害 code ＋ 收弦；**不按 `sd.type` 判** —— `e21` 锯环·疾攻在那个字段写「共鸣技能」，与原文「共鸣解放伤害」冲突）；`phase:"pre"`/`if`/`set` 一字未动。③ **未建两条（不猜）**：齿轨轮回「一定时间内」**缺时长**、**锁定目标**无事件源 ⇒ 登记 `DATA_APPROX.qianxiao_void`（skills 已改那四个 code）＋ 98 号 §9.13/§36.2；方向 = 这类轴**低估**。④ **两态裁决 = 原文足以确定**：C6「强化为」是**静态升级**（六链是配装事实）、终焉「拥有绞痕的所有效果」⇒ 三档表（无/绞痕/终焉）判据唯一出处 = 规则 ① + ⑥b；**不新增 `jiaoTier`**（chain 已是唯一事实源，同族先例 = 清宵 C2「强化为 6 层」写表达式）；继承面由 **C649 ④** 钉（同串行链 6 与链 5 `defF` 逐位相同）。⑤ **测试 644 → 645**：新增 **C649**（形状/单一出处、合法四来源开窗+刷新、非法 **14 个 code** 全不刷、终焉窗+链门+继承面、受益面 `_8` 结算 ×1.3 与 `_9` 只千咲、**反向五发**）；**改口 8 条既有断言/夹具**（C227/C426/C548/C560/C564/C622/C623/C631/C632/C628/C629/C644 里凡拿 `a01`/`a1`/`r31` 当开窗/附加的换 `e01`/`e11`，理由全写在注释；判据未放宽）。⑥ **卡**：`baseline-gen` 里 4 张 `comp/千咲~赞妮/z13/*` 与 2 条 `qxLine{Win,Expire}` 的开窗/附加技能 `a01→e11`（否则 `c6win` 掉到 ×1.210261 出区间、两条 qxLine 臂重合 = 判别力归零；换完 4 张 comp 卡**零漂移**）；千咲系 6 张卡重锁（`rotation/千咲 109380→108866`、`qxWin 90846→67161`、`qxNoWin 12349→12022`、`qxLineWin 90938→97249`、`qxLineExpire 82591→88902`、`panel/千咲` 84 项）；**两条预设 KPI 一位未动**（1,091,341 / 2,294,977）、`manifest.counts` 不变（60/296/179/288/365）。⑦ **指纹** vs `wave2` 旧档 = **26 行 / 29 硬失败，全在千咲一条轴**（链 0 三行、链 4 九行、链 6 十四行）；**Σ逐行差 == Δ累计** 三条链到 1e-10（−96.879839 / −2,008.821468 / −16,884.782154，无暗行），代表行链 6 `z13@32.3` −9,958.868（终焉窗过期 deep 1.8→1.5，比值恰 1.5/1.8）；新档 `_backup\v595\post\fp-archive-v595.json`（tag v595，4025 行）。⑧ **四闸原文**：`test-engine` **645** ｜ `baseline-run` **1189/1189 · 漂移 0/0 · exempt 1** ｜ `schema-check` **H=0 W73（S3 72/S4 1）** ｜ `migrate-fingerprint` **4025 行 · 差异 0**；另跑 `phase-fields` **PASS / 踩点 0**。**未跑** verify-all/两档 `test-engine`/`domtest`，未构建 dist。⑨ **仍挂**：齿轨轮回窗口缺时长｜锁定目标无事件源｜**1 链 `qx_c1_fix`/`qx_c1_atk` 仍是静态 `once`+`skill:"任意"`**（按首次命中触发，与新口径「真的附加那一拍」可能错一拍，改它会动 61803 与攻击窗 ⇒ 待裁）｜【无解的命途】无冷却模型。报告 `_work\parallel-lane-n.md`、112 号 **§7.118**。

- 2026-12-05：**parallel/o · J-123 完成**（独立克隆 `C:\002START\ww-parallel\lane-o`、分支 `parallel/o`、起点 `3004b0b577bd30b013d1dcff31a9abc120d775a9`）。按 lane-j 的 `forNext.requireSkill` 给 `bbfs_p5b` 补 `requireSkill:"变*"`：普通下一位不得益、下一个变奏登场受益，窗口从变奏行起算。C583 同步为 `[6,21]`；新增固定 C650（普通 a1 2734.211792 与 solo 逐位相同，变1 9177.162668、后续 a1 3086.558672；摘门槛反向判红）。新增 pending 卡 `达妮娅@c0.bbfsNextOrd` 9400 / `bbfsNextVariation` 16195；摘门槛 baseline-run 1190/1191（唯一红普通卡），还原后 1191/1191。指定四闸：test-engine **645**、baseline-run **1191/1191·漂移0/0**、schema **H=0 W72+1**、migrate-fingerprint **4025 行·差异0**（对 wave2 存档）。全库同句 forNext 仅 ygyczy（已有门槛）与 bbfs（本批补）；xlls_p5c 与首位声骸同文条目不是 forNext，未扩改。未跑 verify-all/两档、未构建 dist。报告 `_work\parallel-lane-o.md`。
- 2026-12-05：**parallel/p 结案 —— 通用命中内晚判（C651）**。独立克隆 `C:\002START\ww-parallel\lane-p`、分支 `parallel/p`、起点 `3004b0b577bd30b013d1dcff31a9abc120d775a9`。保留原 `TL.lateTrig`，在主命中 `Mech.hitAdds` 后补一次仅面向尚未处理的 `realAttach` 族晚判；同一事件共用 `realAttachDone` 防双开，新窗只写后续事件，本击不加入 `nowActive`（触发那一击不吃、下一击起生效），非 realAttach 的 onAny/offset 不变。C651 六组覆盖菲比 C1 告解 r1 × 卡提希娅 C4、队友附加、非目标技能/效应、旧窗与反向自证。指定四闸全绿：test-engine **645**、baseline-run **1189/1189·漂移0/0·闸0✓·闸2 19/19**、schema **H=0 W72+1**、指纹 post **4025 行·差0**。`plan_zanfei 2294977→2288638（−6339）`、54.49s 参考轴 `5283294→5275153（−8141）`、`plan_jin 1091341` 不动；重锁 90 文件/889 路径。vs 改前指纹 54 行/96 硬失败均为有意差。未跑 verify-all/两档、未构建 dist。报告 `_work\parallel-lane-p.md`。
- 2026-12-05：**Q-12 / parallel-q —— 删除无原文依据的折枝 `zhe_c6_atk`**（独立克隆 `C:\002START\ww-parallel\lane-q`，分支 `parallel/q`，起点 `3004b0b`）。① **原文**：`_scripts\_appfeng-cache\1105.json` C6【传移摹写】只有「神来之笔/极意·神来之笔 → 额外白鹤，造成神来之笔120%伤害，此次为普攻伤害」；没有「变1后全队攻击+20%/20s」。② **改动**：`data\增益-BUFFS.js` 删除静态 `zhe_c6_atk`；`data\机制-状态.js` 真实 C6 append（`e11` / `times:1` / `mult:357.864`）一字未动；`_scripts\test-engine.mjs` 新增固定 **C653** 负向断言。③ **行为**：变1→今汐命中 chain6/chain5 的 atk/buffIds/伤害逐位相同（atk 2391.007，无旧 id）；e21@c6 仍追加一只 357.864% 白鹤（6913.051）；反向塞回旧条目 ⇒ 队友 atk +199.8（白值999×20%）、旧窗 `[1,21]`，还原逐位恢复。④ **重锁**：仅 `rotation/折枝@c6`，整轴 **391628.556→374675.298（−16953.258）**；卡 `expect.cum` **391629→374675**；`manifest.relock.oldValues` 1 条/54 处。⑤ **指纹 vs pre**：60 角色/234 段轴/4025 行，仅折枝链6 **27 行**（24 行真数字降、3 行0伤纯账本），累计 **163443.640932→151707.100974（−11736.539958）**，Σ逐行差误差 `9.46e-11`；post 档比对 **差异0/硬失败0**。⑥ **四闸**：`test-engine` **645**、`baseline-run` **1189/1189·漂移0/0·exempt1**（闸0 ✓/闸1b 三处逐字/闸2 19/19）、`schema-check` **H=0/W73（72+1）**、`migrate-fingerprint --vs-archive` **4025行/差0**。未跑 verify-all/两档、未构建 dist。报告 `_work\q12-zhe-c6-atk.md`；pre/post 档 `_backup\q12\{pre,post}\`。

- 2026-12-05：**lane-r / Q-01 已结 —— 声骸随机副词条「防御固定」补齐**（独立克隆 `C:\002START\ww-parallel\lane-r`，分支 `parallel/r`，起点 `3004b0b577bd30b013d1dcff31a9abc120d775a9`）。① **数值**：公开 Roll 40/50/60/70 四档（Prydwen `Echoes Stats` 与 WuWa Tools 逐值表）；`_scripts\afyg\sample-project.json` 只有主词条与既有副词条样本，未含固定防御，不能作为数值出处。`SUB_TIERS.defFlat` 为保 8 行形状写 70/60/50/40/40/40/40/40，引擎只开放前 4 档。② **改动**：`DATA_ECHO_SUB` 12→13；`subValue/subTierCount/subTierLabel`、`echoBonus.fixDef`、原版常驻摘要/角色面板/来源表、Vue `echoOptions/equipmentPanel/EquipmentPanel`；引擎 `panel.def`、`scale:"def"` 基准与治疗 `_defH` 同步加固定防御，防御%原路径不变。③ **测试**：新增固定 **C652**（池13类／四档／缺字段 undefined 与显式0区分／空池 fixDef=0／莫宁 r11 16010.008300→16836.483655，比值 1.051622419 与自算逐位相同／Vue+原版+schema 源码锚／70→0→还原逐位反向）；`test-engine` 644→**645**。④ **卡网**：新增 `rotation/莫宁@c0.defFlat0`（16624.086）↔ `.defFlat70`（17450.562），`baseline-run` 1189→**1191/1191**、权威/未核漂移均 0、闸0/1b/2 全绿；`plan_jin 1091341`、`plan_zanfei 2294977` 一位不动。⑤ **四闸**：`schema-check` H=0 W73（S0b H0）、`migrate-fingerprint --vs-archive wave2` 4025 行/差0/硬失败0。⑥ **边界**：未跑 verify-all/两档、未构建 dist；Vue 定向测试因沙箱 `spawn EPERM` 与缺 `vue` 依赖未跑通，C652 已做 Vue 生产源码锚。报告 `_work\parallel-lane-r.md`。

- 2026-12-05：**并行第二波集成 —— 五路（lane-h/i/j/k/l）合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 05:16，主库起点 `eaa36b1`（v593），五路共同基点同为 `eaa36b1`；本会话为唯一集成会话）。① **提交**：`5e239e5`(h)+`0bada21`(h docs) → `b3e77a1`(i) → `8db8177`(j) → `9465590`+`252b7dd`(k 两笔) → `fabd2e5`(l) → **`05d24cd`(全量重生成)**。② **测试编号一字未改**：**C642**(J-114 韶光协同桶)／**C643**(J-116 卡卡罗段级 coop)／**C644**(P0-1b 千咲终焉真窗口)／**C645**(J-47 forNext.requireSkill)／**C646**(J-117 坎特蕾拉分段协同)／**C647**(赞妮 zan_set5_crit 按余烬触发)；`test-engine` 638→**644**。③ **逐层三闸**：h 640 / 1187/1187｜i 641 / **1189/1189**(对比 179)｜j 642 / 1189｜k 643 / 1189｜l 644 / 1189；每层 `baseline-run` 漂移 0/0、闸0 ✓、闸1b ✓、闸2 19/19，`schema-check` 全 H=0。④ **冲突 4 处全按语义解**：test-engine 尾块 ×4 ⇒ 按 C642→C647 顺序拼接；WORKLOG 两份表头 ⇒ 留一份 + j/l 两行；**html `onlyCoop` 判据**（h 的 `_coopHit` vs k 的 `coopOverride`）⇒ 合成唯一出处 `_coopHit = opts.coopOverride != null ? opts.coopOverride : (sd.coop || opts.coop)`（优先级：逐段覆盖 > 段级 append > 技能条）；生成件（千咲卡/manifest/checklist）⇒ 取 HEAD 版 + 全量重生成（**先回 HEAD 再生成**，否则 `RELOCK_OLD` 认为没变化、`oldValues` 会空）。⑤ **★ 集成胶水（唯一额外代码 3 行）**：`TL.record` 的账本 `coop` 补读 `ev.coopOverride` —— 否则 `变11` 前 3 段在损伤侧是协同、账本侧不是（不计韶光）；与 `_coopHit`/`_evCoop` 同优先级；无「坎特蕾拉+今汐」卡 ⇒ 结构性不可达（D396），baseline 1189/1189、指纹差 0。⑥ **全量重生成**：60/296/**179**/288/**365**；`plan_jin 1,091,341` 一位未动｜`plan_zanfei` **2,291,162→2,294,977**｜`plan_zanfei_50s_ref` **5,279,478→5,283,294**｜`plan_jin_60s_ref 3,777,087`；**17 个文件有真实数字差**（11 卡 + 6 轴，其余 49 个仅 generatedAt/engine），`manifest.relock.oldValues` **17 条 from→to**；与 lane-l 成品逐值对拍：千咲卡除 lane-i 的 2 张新卡外**同 id 0 差异**、其余 10 卡 4 轴 0 差异。⑦ **指纹 vs wave1 旧档 = 113 行 / 128 硬失败，唯一根因 = lane-l 的 `zan_set5_crit`**：**33 行移除该条**、**80 行只改显示名**；伤害 0 升 / 30 降，两档比值恰为常数 **×1.151768893**（20 行，= C647 暴击期望比）与 **×1.013835878**（10 行，稀释比）；**15/15 轴 Σ逐行差 == Δ累计**（1e-6，无暗行）；**千咲 21 行不是 lane-i 的**（千咲轴攻击者是赞妮 z13，lane-i 的窗只作用于千咲自己）；h/j/k 在指纹轴条件不达（0 行）。新档 `_backup\wave2\post\fp-archive-wave2.json`（tag wave2，4025 行）。⑧ **验收**：`verify-all --tag wave2-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 40.6s**（指纹 4025 差 0｜vs-archive 差 0｜baseline 1189/1189 闸0 ✓ 闸2 19/19｜test-engine **644**｜schema H=0 W73（S3 72/S4 1）｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；**受限令牌档**（子会话 `e68cbf3064ac0c69b1`，workspace-write，工作区=项目根，HEAD `05d24cd`）四闸 exit 0（`test-engine` 644 FAIL 0 / `baseline-run` 1189·漂移 0/0·闸0 ✓·闸1b 逐字·闸2 19/19 / schema H=0 W73 / 指纹 4025 差 0），**11 件受测文件 sha256 跑前=跑后（5:32 复核仍相同）**，唯一跳过 = C454 的「CLI 退出码」子判据 `EPERM spawnSync`（跳过≠通过；函数级三条拒绝路径照旧硬判 PASS，CLI 层完全访问档已补齐）；跑测窗口内 HEAD 变过一次（本会话 docs-only `05d24cd` → 本会话的 docs-only 提交），闸不读文档、11 件不变、`manual-checklist` 重写为同一 blob（`8d98098c…`）⇒ 读数有效。⑨ **新登记（未实现）**：**J-121** append 段不驱动事件级协同触发（不开 `gtgzzq_p5b` 窗、不进 `_coopHist`）｜**J-122** 千咲绞痕「任意命中即刷新」宽口径 + 未建绞痕→终焉两态｜**J-123** `bbfs_p5b` 同句「下一个变奏技能登场」未加 `requireSkill`｜**J-124** 坎特蕾拉 `a23` 单段 14.54% 缺官方证据；**J-120 已被 lane-k 做掉**（`replaceAll(...,2)`）。⑩ **编号说明**：派单写「112 号 §7.116」，实际 §7.116 已被 lane-l 占用 ⇒ 集成回执落 **§7.117**；98 号 **§36**。报告 `_work\parallel-wave2-integration.md`；lane 报告 `_work\parallel-lane-{h,i,j,k,l}.md` 已入库。**未构建 ui-v2/dist、未跑 ui-v2 测试、未推送（仓库无远程）**

- 2026-12-05：**parallel/l · 赞妮 `zan_set5_crit` 触发口径已完成**（独立克隆 `C:\002START\ww-parallel\lane-l`，分支 `parallel/l`，起点 `eaa36b11a80c8ee06cea62851de5a1891251b02a`）。Wu 原文：【烈阳余烬】上限 60 层、每层 6 秒，该层数可触发【此间永驻之光】。移除技能白名单，改在 `hit/afterEffects` 读 `res.ember>0` 开/刷新 15 秒暴击 +20% 窗；该读点在逐层过期之后、队友光噪转化之后、主伤害之前。本人 e11/e12 的直接加层仍在 `hit/after`，故从下一次有余烬的命中起刷新；余烬归零后不刷新，已有 15 秒窗自然到期。新增固定 C647 六组；指定四闸全绿：test-engine **639**、baseline-run **1187/1187·漂移0/0**、schema **H=0 W72+1**、指纹 post 档 **4025 行·差0**。基线 `plan_zanfei 2291162→2294977（+3815）`、54.49s 参考轴 `5279478→5283294（+3816）`、`plan_jin 1091341` 不动；vs 改前指纹 113 行有意差。未跑 verify-all/两档、未构建 dist。报告 `_work\parallel-lane-l.md`、112 号 §7.116。

- 2026-12-05：**参考轴批 —— Wu 新校验的 54.49s / 61.3s 两条长轴固化成「参考轴 + 隐藏方案 + 基准卡」**（派单 03:13，起点 `416a979`；**不替换**预设、不改它们 KPI、不构建 `ui-v2/dist`、不改机制语义）。① **来源** = `ui-v2\.workspace\workspace.json`（version **417**，`2026-12-04T17:27:51Z`）的 `input.rows`：「01赞菲光-冒烟轴-粗校」（`presetId: plan_zanfei`，**139 行**、末行 **54.49 秒**、19 行 `spend`）与「01今折守-双喷轴」（`plan_jin`，**112 行**、末行 **61.3 秒**）；`verify-extract.mjs` 逐行逐字段比对 **差异 0 处**。② **数据**：`data\方案-预设.js` 新增 `zanfei50_ref` / `jin60_ref` + 两条 `hidden:true` 方案 `plan_zanfei_50s_ref` / `plan_jin_60s_ref`（`echo` = 存档 `loadout` 冻结快照：赞菲光只覆盖「漂泊者-衍射 chain 6」，今折守三人整槽，**折枝穿 `gtgzzq`**）。③ **实测**：**5,279,478**（139 命中 / 末行 54.49 / duration 54.31 / effTotal 84,102.102）与 **3,777,087**（153 命中 / 末行 61.3 / **末击 64.3** —— 末行后还有 `延1` 派生命中）；**预设 1,091,341 / 2,291,162 一位不动**。④ **隐藏隔离三条通路**：原版 `renderPlanBar` 过滤 + 计数按可见数；Vue `catalog().presets` 过滤 **且 `teamAxis` 只按可见方案匹配**（否则「换人不换队」默认轴被 139 行长轴顶替）；读档 `withHiddenPlans` 把数据侧 hidden 条目补回（旧存档 `PLANS` 是保存当时快照，不补会在「保存源数据」时把参考轴冲掉）；`deletePlan` 落到第一个可见方案。引擎侧不认 `hidden`。⑤ **生成器**：`baseline-gen` 的 `PLANS` +2、计划卡支持逐条 `authoritative`/`verifyNote`（参考轴写「本卡实测即权威，不是 C5 双基线」）、新增 `--plans=<id,…>` 局部生成（与 `--chars` 互斥、不派生角色）。两张新卡 `rotation/plan_zanfei_50s_ref`（5,279,478/139）、`rotation/plan_jin_60s_ref`（3,777,087/153）。⑥ **测试 637→638**：+**C641** 六组（行序 FNV 签名 `9b9bab4b`/`9ee89615`、`spend` 19 处对位、基准内核实测、预设不动、原版下拉、Vue 源码两条过滤点、存档前提）+三臂反向（摘 `hidden` ⇒ C641+C387；末行 `times`1→2 ⇒ C641 + `baseline-run` **1186/1187**；摘 `!x.hidden` ⇒ 只 C641），三臂逐位还原。⑦ **★ 顺带修掉隔离缺陷**：C5/C8 跑完 `applyPlan` 后**没复位 `ECHO_CONFIG`** ⇒ 带 `echo` 的方案一进可见集就让后面「预设 KPI == C5 常量」整批假红（REV-A 首跑连带 10 项）；已补快照复位 + 重新 `applyPlan('plan_zanfei')`，前后状态逐位相同；C387/C388 按事实改口（方案 2→4、方案行 48/67→**48/67/139/112**）。⑧ **验收**：`verify-all --tag v593b` **9/0/0 · 40.6s**（指纹 4025 差 0｜vs-archive 差 0｜baseline **1187/1187** 闸0 ✓ 365 轴卡·4 方案｜闸2 19/19｜test-engine **638**｜schema H=0 W73｜⑥⑦0｜真分支 0｜踩点 0｜domtest 9/9）；**指纹未另拍档**（只加方案/轴/卡）。⑨ **★ 顺带发现（只登记不改）**：`ui-v2` 观测锚点 `srcSkill: ev.skill,` 被 lane-d（J-119，`52d0439`）写成 2 处 ⇒ `autoSourceTrace.js` 的 `replace()` 抛「锚点缺失或重复」，`node --test ui-v2/tests/*.test.js` 自 `52d0439` 起全红（`309f75a` 时 1 处）；候选最小修 = `replaceAll(..., 2)`；本批无 UI 件授权 ⇒ 登记 **J-120**（112 号 §7.115）。⑩ **未另拍指纹档 / 未改默认配装 / 未改机制语义**。⑪ **两档串行**：受限令牌档（子会话 `93ce3fbf13cca72be1`，`workspace-write`，**工作区 = 项目根**，起点 HEAD `9dabc3c`）四道闸 exit 0 —— `test-engine` **638**、`baseline-run` **1187/1187·漂移 0/0**（闸0 ✓ 闸2 19/19）、`schema-check` **H=0 结构契约通过**、`migrate-fingerprint` **4025 行/差异 0/逐位等价**；**8 件受测文件 sha256 跑前跑后逐位相同**、`git status` 跑前=跑后（跑测窗口内本会话又提交了一条 docs-only `16c9283`，受测件 0 变动）；唯一跳过 = C454 CLI 子判据 `EPERM`（跳过≠通过）。**提交 `9dabc3c`（fix+data+cards+docs，14 文件 / +666 −39）+ `16c9283`（docs 112 号）**；仓库无远程、未推送。报告 `_work\reference-axes-50s-60s.md`、112 号 §7.115
- 2026-12-05：**并行第一波集成 —— 五路（lane-a/b/c/d/g）合入主库 ＋ 全量重生成 ＋ 两档验收**（派单 02:33，主库起点 `d81b46d`，五路共同基点 `5b1b8d5`；只在主仓库操作，逐层 cherry-pick）。① **提交**：`309f75a`(a) → `69e6f2c`(b) → `079e25a`(c) → `52d0439`(d) → `174a53d`(g) → `4c5cf69`(全量重生成) → `3f8ef93`(verify-all 闸2 17→19；`27c35a6` 的 amend 前身，后者不在祖先链)。**编号**：lane-g 保留 **C633/C634**；a C633→**C635**；b C633→**C636**；c C633/C634→**C637/C638**；d C633/C634→**C639/C640**。② **语义合并**：`ylhc_p5c` = 真附加(`onEffect+realAttach:"self"`) ＋ ER 换算(`value:0`/`erConv{0,1,0.1,25}`/`erConvOwner:"穗穗"`)，C632⑪ 两半同格都断言；`data/角色-技能.js` 一行 JSON 取 lane-d 版后**按对象级差异回填 lane-b 的 9 处**（布兰特 r1 `heal.flat 950`/`erPoint 3.32`；秧秧 a01~a04/a11~a14 流响/100）；菲比/折枝/釉瑚/锁暝卡解冲突后 `baseline-gen --chars` 重生成；C442 重录 `plan_zanfei 585,078/a72e6d39`、`plan_jin 404,387/fdec5810`。③ **集成胶水（引擎 1 处）**：`TL.lateTrig` 补 `erConv` 换算 —— `realAttach` 只能晚判开窗，早判 `_erConvIds` 扫不到 ⇒ 账面 `value` 停在 0（命中遍 `zoneValOf` 本就现算、伤害数字对）；主体口径与早判/命中遍同源，`selfSetOnly` 仍留给命中遍。④ **闸改口**：verify-all 闸2 **17→19**（lane-c 把 `compSoloParts/compSoloBuffIds` 纳入反向自证），`--selftest` 26/26。⑤ **数字**：`test-engine` 629→**637**；`baseline-run` 1177→1181→**1185/1185**（+8 张成对轴，既有卡 0 漂移；全量重生成 60 卡**数值 0 漂移**）；`rotations 355→363`；**KPI 1,091,341 / 2,291,162 一位未动**；指纹 4023→**4025 行**。⑥ **指纹 vs v591 = 33 行/36 硬失败，全有意**：折枝链6 **10 行 + ROWCOUNT + CUM −3,112.779895**（lane-d J-119）｜心(同奏) 4 链各 **2 行**失 `xmzs_p5a/b`（lane-a）｜卜灵链0 **2 行**（lane-a 链门）｜心(电磁)链6 **13 行浮点尾差**（累计逐位相同；`realAttach` 晚判改 `nowActive` 顺序）。新档 `_backup\wave1\post\fp-archive-wave1.json`（tag wave1，4025 行），v591 旧档保留。⑦ **验收**：完全访问 `verify-all --tag wave1-final` **9/0/0 · 37.6s**（baseline 1185/1185 闸0 ✓ 闸2 19/19｜test-engine 637｜schema H=0 W73(72/1)｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9｜指纹与 vs-archive 均差 0）；**受限令牌档**（子会话 `0b69aad5af8e08c701`，workspace-write，工作区=项目根，HEAD `3f8ef93`）四道闸 exit 0：**637** / **1185/1185·漂移 0/0** / **H=0 W73** / **4025 行·差 0**；**10 件受测文件 sha256 跑前跑后逐位相同**、`git status` 跑前=跑后（唯一既有改动 `manual-checklist.md` 头信息一行，跑前就在，重写 numstat 仍 1/1）；唯一跳过 = C454 CLI `EPERM spawnSync`（跳过≠通过，已由完全访问档补齐）。⑧ **待裁（未实现）**：J-114、`zan_set5_crit`、山河水境/烟岚自动生命周期、流响自动扣数、J-115b、J-119b、J-87/J-89（只做边界）。报告 `_work\parallel-wave1-integration.md`、112 号 §7.114、98 号 §35
- 2026-12-05：**v591 · P1-3a 结案 —— `ylhc_p5a/p5b`（羽落空尘之歌 p5·【玄翎之羽】）从技能白名单收口成「本人真添加虚湮那一拍」**（派单 01:44，起点 `8e9912b`；**不碰** `ylhc_p5c` 的 ER→攻击近似、其他机制、Vue/dist、`_export/`、`ui-v2.zip`）。① **原文**（`data\声骸-套装.js` `ylhc` p5 逐字）：「角色为敌人添加【虚湮效应】时，获得【玄翎之羽】：**自身**暴击提升20%，重击伤害加成提升35%，持续15秒。角色为敌人添加【霜渐效应】时，获得【重明之羽】：…」⇒ 触发 = **穿戴者本人**添加虚湮那一拍、受益 = 自身。② **★ 主语裁决（派单里「穗穗」与数据不符，已如实记 112 号）**：穗穗 **只有霜渐**（`e11`/`a14`/`变1` 三条 `applyEffect:"霜渐效应"`、0 条虚湮通路），她对应同一套装的**另一半** `ylhc_p5c`；`ylhc_p5a/p5b` 的归属角色是 **秧秧·玄翎**（卡网里她官方推荐套 = `ylhc`）⇒ 按原文主语裁决「本人 = 秧秧·玄翎」，「穗穗真附加霜渐不触发」做成负向臂、`p5c` 旧读法留成新红线。③ **落地 = 数据 2 条 + 引擎 0 行**：`onEffect:"虚湮效应"` + `realAttach:"owner"`（v579 原语，与千咲 / 秧秧 `mlhy_p3a/b` 同一条句式）+ **删 `skills`**；`chr`/`dur 15`/`zone crit 0.20`/`zone skilldeep 重击 0.35` 一字未动。④ **旧写法三个坑**：声明腿（`skipEffects` 也开窗，多算 2672.777 vs 2289.261）｜漏规则式附加（风我同频 `e01`/`e11` 6 层，`e01@30` 窗停在 `1-26`）｜漏 `z51`（v590 起在 `afterEffects`，改前窗空）。⑤ **逐击实测（同臂改前/改后）**：正常路径**逐位不变**（`1-16`、2970.446/763.614/654.043）｜`skipEffects` 窗→**空**且与摘条目臂逐位相同｜`e01@30` 窗→**`30-45`**、`e01` 890.700→**1039.917**（×1.16753 = `critExp` 比）｜`z51@1` 窗→**`1-16`**、27059.136→**42649.606** = **1.16753 × 1.35**｜队友附加/非目标技能/非目标效应/不穿套装 一律窗空。⑥ **通道拆解**：只留 `p5a` ⇒ `z51` ×1.16753；只留 `p5b` ⇒ `z51` **×1.35000 整**（普攻与 `noBuff` 技能不受它影响）。⑦ **卡网 5 张重锁**（`case/秧秧·玄翎/z51` 120,850.906→**163,148.724**；`rotation@c0/c1` 141,176→**183,474**、`@c3` 352,665→**394,963**、`@c6` 486,243→**545,460**；每张 4 条 `oldValues` from→to 含 `buffIds`），其余 9 张秧秧卡零漂移 ⇒ `baseline-run` **1177/1177**。★ 比值**恰好 1.35** 是因为她卡面板 `critRate` 已 **1.0**，`+20%` 被 `Math.min(1,…)` 吃掉 ⇒ 只剩重击深。⑧ **指纹 vs v590 存档 = 差异 0**，性质 **条件不达（D396）**：指纹轴只写 `chain`/`mode`、不写 `set`，她默认 `ECHO_CONFIG.set = "mlhy"` ⇒ `ylhc` 结构性不穿；新存档 `_backup\v591\post\fp-archive-v591.json`。⑨ **测试 628 → 629**（+**C632** 十二臂；**C623⑦ 改口** = 同一串行下 `ylhc` 也开窗 `30-45`，D389 红线转正例；**C612①** `realAttach` 清单 **14→16**）。⑩ **反向三发**（`data\增益-BUFFS.js` sha256 `A0EAF937…C8AD14` 逐位还原）：REV-A 摘 `realAttach` ⇒ C612+C623+C632 红｜REV-B `owner→true` ⇒ **只 C632**｜REV-C 整条退回白名单 ⇒ C612+C623+C632 红 + `baseline-run` **1172/1177**。⑪ **验收**：`verify-all --tag v591`（对 v591 存档）**9/0/0 · 37.8s**（指纹 4023 差 0｜vs-archive 差 0｜baseline 1177/1177 闸0 ✓ 闸2 17/17｜test-engine **629**｜H=0 W75｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；提交后 `--tag v591-commit` **9/0/0 · 36.6s**、注释收尾后 `--tag v591-final` **9/0/0 · 36.9s**。**两档串行**：受限令牌档（子会话 `9713b89ddcc9736df3`，`workspace-write`，**工作区=项目根**，HEAD `5b1b8d5`）`test-engine` **`全部通过 (629 项)`/exit 0/FAIL 0**（唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过）、`baseline-run` **1177/1177·漂移 0/0·exempt 1/exit 0**（闸0 ✓｜闸1b 三处逐字｜闸2 17/17）、`schema-check` **H=0（W 74+1）/exit 0**、`migrate-fingerprint` **4023 行/差异 0/硬失败 0/exit 0**；**6 件受测文件 sha256+字节跑前跑后逐位相同**（`增益-BUFFS A0EAF937…`/295,799｜`机制-状态 D6B718B5…`/731,010｜`html A7F224A3…`/1,157,470｜`test-engine F8EB7BD8…`/2,891,515｜`schema-check E62A9EE4…`/165,709｜`manifest 5B9B435A…`/253,612），`baseline-run` 写盘无 EPERM；跑测窗口内唯一多出的工作区改动 = 本会话的**文档回写**（112 号一行 + 26 号 docs 提交 `4f7162f`，6 件受测文件 0 变动），由子会话独立归因、非跑测副作用；两档项数 629/629 一致。⑫ **仍挂**：`ylhc_p5c`（白名单＋ER 近似，P1-3b）｜`mlhy`/`lyjs` 其余、`zhe_c6_atk`、`nybs_own_{chr}`、`yongzhu_p5b_{chr}`、27 条老通配、`forNext`｜命中内 `target` 步读不到本击附加｜`realAttach:"owner"` 对穗穗结构性不可达。报告 `_work\v591-ylhc-p5a-b真附加.md`、112 号 **§7.113**
- 2026-12-05：**v590 · P1-2 结案 —— 秧秧·玄翎 z51「附加【虚湮效应】至上限」那一拍：命理崩毁之弦 p3 在**本击**成立，【恒守之誓】仍读**附加前**层数**（派单 01:13，起点 `d21b980`；**不涉及近似**）。① **两难**：套装 `mlhy_p3a/p3b`（`onEffect:"虚湮效应"`+`realAttach:"owner"`）的窗**只能由事件级晚判 `TL.lateTrig` 开**（跑在命中前）；而【恒守之誓】按 v509 口径要「本击读**附加前**层数」⇒ 那个 `target` 步必须排在它之后。原来写在 `phase:"beforeHit"`（命中内、晚判之后）⇒ z51 自己那一拍**永远开不了套装窗**（v580 §0⑦ 登记的边界）。② **落地 = 数据 2 处 + 1 res、引擎 0 行**：`target:{虚湮效应,add:99,effect:true}` 的 `phase` `beforeHit`→**`afterEffects`**（早判与晚判之间，数组位置不变）；同档、**数组序紧前**插捕获规则 `set:{xyPre:"target['虚湮效应']"}`（无 `when` ⇒ 每条事件刷新）；**恒守之誓** 改读 `res.xyPre`（公式与 1~3/4~6 层分档**一字未动**）；`res.xyPre={max:99,init:0}`。③ **实测（同支探针改前/改后）**：`z51@1`（mlhy）窗 `[]`→**`mlhy_p3a@1-6,mlhy_p3b@1-6`**、18,226.137893→**19,808.591132**、`deepMult` **1 未变**、`defF` 未变；`a01`/`e01` 窗空且逐位不变；`z21` 逐位不变；先铺 2 层→z51 窗 **`@0.5-7`**（真的又添加一次）、deep 仍 **1.2**；4 层档 **1.36**、3 链 **2.75**；千咲 `a01`（`by:"千咲"`）不开秧秧的窗、秧秧 z51 窗 start = 她自己的 t、deep 仍 **1.1**。④ **归因**：四条链 + 两个臂的 mlhy/none 比值**全 = 1.086823289**（9 位小数）⇒ 差值只来自 `atk +0.20` 与 `skilldeep(共鸣解放) +0.30`。⑤ **指纹 4 行 + 4 CUM**（全在秧秧 z51 第 2 行 t=1.5）：链 0/1 **+1,582.4532389648339**、链 3 **+4,351.746407153296**、链 6 **+6,092.444970014607**，`buffIds []→[mlhy_p3a,mlhy_p3b]`，**Σ每行差 == CUM_DIFF 到 1e-10**；其余 60 角色 / 234 段轴 **0 差异** ⇒ 新存档 `_backup\v590\post\fp-archive-v590.json`。⑥ **卡网 1175→1177**：重锁 1 张 `rotation/秧秧·玄翎@c0.echoPath`（22,245→**23,827**，`oldValues` 4 处 from→to）＋新增成对轴 `@c0.z51pre`（**225,998**，钉「恒守之誓 本击读 2 层=1.2」）↔ `@c0.z51none`（**208,136**，`set:"none"`）；其余 8 张秧秧卡零漂移（她官方推荐套是 `ylhc`）。⑦ **测试 627 → 628**（+**C631** 六组；**C563 ⑦ 改口** = z51 至上限规则按新档位数，层数语义一位没放宽）。⑧ **反向三发**（逐位还原，`机制-状态.js sha256 D6B718B5…F555F0D`/731,010 B）：REV-A 挪回 `beforeHit` ⇒ C631+C563+C468 红 + baseline **1176/1177**｜REV-B 恒守之誓 读回 `target` ⇒ C631+C468 红 + **8 张卡**红｜REV-C 捕获挪到 `pre` ⇒ C426+C468+C560+C631 红 + **10 张卡**红。⑨ **验收**：`verify-all --tag v590`（对 v589 存档）**8/1/0 · 48.0s**（唯一失败 = 4 行有意差）；`--tag v590-post`（对 v590 存档）**9/0/0 · 48.3s**；提交后 `--tag v590-commit` **9/0/0 · 36.9s**（指纹 4023 差 0｜baseline **1177/1177** 闸0 ✓ 闸2 17/17｜test-engine **628**｜H=0 W75｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）。**两档串行**：受限令牌档（子会话 `8dfbee05e31c89d6a6`，`workspace-write`，**工作区=项目根**，HEAD `dd7bfae`）`test-engine` **`全部通过 (628 项)`/exit 0/FAIL 0**（唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过）、`baseline-run` **1177/1177·漂移 0/0·exempt 1/exit 0**（闸0 文件面 415｜闸1b 三处逐字｜闸2 17 类）、`schema-check` **S0~S5 H=0（W 74+1）**、`migrate-fingerprint` **4023 行/差异 0/逐位等价**；**5 件受测文件 sha256+字节跑前跑后逐位相同**（`机制-状态 D6B718B5…`/731,010｜`html A7F224A3…`/1,157,470｜`test-engine 0887C6A8…`/2,871,170｜`schema-check E62A9EE4…`/165,709｜`manifest 38C322F2…`/260,842），`git status` 跑前=跑后、全程无 EPERM，两档项数 628/628 一致。**提交 `dd7bfae`**（14 文件 / +810 −877）。⑩ **仍挂**：同类缺口另一半（`菲比 r1`/`白芷 e11` 等命中内 `target` 步同样读不到本击附加，通用化 = 引擎级「命中内晚判」）｜`ylhc_p5a/p5b` 仍是技能白名单（P1-3/J-73）｜`mlhy`/`ch__4_elem_31` 对 z51 的附加在现有轴里**条件不达**。纪律 26 号 **§4.142 / D459~D461**；报告 `_work\v590-z51至上限时机.md`、112 号 **§7.112**
- 2026-12-04：**v589 · P1-1 结案 —— 同族「协同攻击」`coop` 标注补齐（7 条）＋ 协同维度与 `auto` 解耦 ＋ `probWin` 归属收口**（派单 23:49，起点 `7b0db10`）。① **判据**：`coop:true` 只给「原文逐字写了『协同攻击』**且该技能自身造成该伤害**」的技能，**不靠 backstage/auto 推断**。② **落地 7 条**（原文逐字 → 数据 id）：坎特蕾拉 `mq1`（织梦水母）｜维里奈 `r2`（「协同攻击伤害」）｜忌炎 `延1`（长枪 313.40%）｜心 `r02`（飞阙）｜渊武 `e11`（雷之楔协同）｜**回扫新增** 白芷 `r1`（频隙回响）｜莫特斐 `r11`（加强音）；加 v582 的折枝 `a11` ⇒ 全库 **8 条**。③ **不标并写明依据**：吟霖（正文 0 处「协同」，只有角色 tag）｜今汐（唯一「协同」是消费句）｜相里要（`chase` 追伤原文未称协同）｜渊武 e12/e13/e01、心 r01、坎特蕾拉 a41/a51/a23、维里奈 r1、忌炎 a1、白芷 e1、莫特斐 r01、折枝 延1。④ **引擎 2 处**：`TL.triggerBuffs` 的 `onCoopHit` 判据从 `_autoCoop`（只认 auto）换成 `_evCoop = !!sd.coop` —— v585 那样写是因为当时只有折枝一条 coop 且恰好是 auto；本批 8 条里 **6 条是手写/追加命中**，旧判据下**永远开不了窗**。⑤ **`probWin` 归属**：`_coopHist` 每条带 `chr`、`probWinP` 按开窗者 `b.instOf` 过滤、`instOf` 记录条件加 `onCoopHit||probWin`（原文主语 = **当前角色**；v582 时该泄漏结构上不可达，补齐后可达）；缺字段退回旧口径。⑥ **实测**：七条各自穿/不穿 gtgzzq，**协同行 `dmgMult` 差恒 +0.800000**（mq1 323.069945→441.627723｜r2 66.854343→97.949386｜延1 2687.388652→3937.336862｜r02 338.712847→485.979302｜e11 127.123324→182.394334｜r1 626.879244→918.450985｜r11 193.957769→278.287233），同轴非协同行差 **0**；维里奈 `r2`（**auto=false**）自己不带 p5b、紧随 `r1` 带 ⇒ 非 auto 协同也能开窗且本击不吃自己的窗；达妮娅蚀域 `r11`（auto 且非协同）7 行 Δdm 全 0；折枝+维里奈只摘 `r2.coop` 两臂 ⇒ **折枝逐位相同**，`probWinP` 直调 **0.3/0.5/0.65**。⑦ **测试 623 → 627**（+**C630** 六组；**改口 C624**：旧「coop 只有折枝 a11」→ 8 条，名单明细交给 C630）。⑧ **反向四发**：A 摘 `r2.coop` ⇒ C624+C630 红、**baseline 仍 1175/1175**（卡网看不见）｜B `p5a.value 0.80→0.60` ⇒ C624+C630 红 + **baseline 1170/1175**（折枝 5 卡）｜C `onCoopHit` 退回 auto 判据 ⇒ **只 C630 红**（③紧随 r1 p5b=false）｜D 摘 `probWinP` 归属 ⇒ **只 C630 红**（⑤逐位相同=false、0.65/0.65/0.65）；四发跑完 4 件 sha256 逐位还原。⑨ **验收**：`verify-all --tag v589 --vs-archive _backup\v588\post\fp-archive-v588.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 45.9s**（指纹 **4023 差 0**｜vs-archive 差 0｜baseline **1175/1175·闸0 ✓·闸2 17/17**｜test-engine **627**｜schema H=0 W75｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；提交后 `--tag v589-post`（对 `_backup\v589\post\fp-archive-v589.json`）**同 9/0/0 · 47.4s**；**零漂移 = 条件不达**（没有卡让这 7 人穿 gtgzzq；机制本体由折枝 5 卡守）⇒ **无需重锁**。**两档串行**：受限令牌档（子会话 `7dbbbdffd1035739fc`，`workspace-write`，**工作区=项目根**，HEAD `cfcacab`）`test-engine` **`全部通过 (627 项)`/exit 0/FAIL 0**（唯一跳过 = C454 CLI 子判据 `EPERM`）、`baseline-run` **1175/1175/漂移 0/0/exempt 1/exit 0**、`schema-check` **S3 H0 W74 / S4 H0 W1**、指纹 **4023 行差 0**，**5 件 sha256 与字节跑前跑后逐位相同**；★ 第一次派出的受限档因**子会话工作目录是 `C:\002START`**（不是项目根）被沙箱「跨会话工作区保护」禁写整棵树，`baseline-run` 在闸0~闸3 算完、打印汇总前写 `manual-checklist.md` 时 `EPERM`（探针证明与 ACL 无关）⇒ 改派「工作区=项目根」后四道全绿，两档项数 627/627 一致。⑩ **新登记**：**J-114** 今汐【韶华共济】协同桶判据仍是 `h.auto`（非 auto 协同少算 +1、auto 非协同多算 +2）｜**J-115** 锁暝 雷痕未建模｜**J-116** 卡卡罗 猎杀影借 `z21` 条｜**J-117** 坎特蕾拉「3 次协同」分段口径｜**J-118** 釉瑚 延奏【鉴珍】协同伤害加深 100% 未建模｜**J-119** 折枝 C5【经营位置】额外墨鹤未建模。报告 `_work\v589-协同标注补齐.md`、112 号 **§7.111**、98 号 **§34**
- 2026-12-04：**v588 · P0-2 结案 —— 千咲【虚湮之线】建成真状态（15 秒窗 / 18% 无视防御进防御区 / 「拥有虚湮之线的角色」主语收口）**（派单 22:52，起点 `f568866`；**不碰 P0-1b**）。① **原文三处**（`_appfeng-cache\1508.json`）：「【虚湮之线】对拥有【虚无绞痕】的目标造成伤害时，可**无视其18%防御**」（skill[2]）｜延奏「拖曳终焉之弦状态下：…**附加【异常效应】或造成【异常效应伤害】后，获得【虚湮之线】，持续15秒**」（skill[5]）｜固有「**队伍中拥有虚湮之线的角色**击败…／…造成伤害时，千咲对目标附加虚无绞痕」（skill[7]）。② **改前**：生产件 0 条目（只在注释里）；★ **口径更正**：43 号/23 号把 `defPerStack`（每层 2%、≤3 层 = 6%）说成「18% 的近似」，经核它其实是【虚湮效应】**自身**的官方条款（40 号 §2「基础上限 3 层，每层降低 2% 防御」）⇒ **保留**，与 18% **加算**；真缺口 = 18% **完全没建** + 两条主语按「任一角色」放行。③ **落地**：数据 +2 规则（⑦ `attachedReal` 真附加 / ⑧ `skillEffect` = 伤害被视为某效应伤害，全库 8 条：赞妮 6 + 卡提希娅 空01）；buff `qx_line_{forChr}`（`zone:"def"` 0.18、`start:t`、`end:"min(t + 15, res.jiaoUntil)"`）；⑤/⑥ 加 `buffOn('qx_line_' + evChr)`；引擎 4 处（`_buffHas().on(id,t)` 窗口时刻判据 / `_env` 绑 `buffOn` / `_fn` 白名单 / `_match` 两个 when 键 + `_stampAppliedNow` 的 `__appliedNowAE`）。④ **实测**：x（defF 反解）= `0.18+2%×层`（窗内）/ `2%×层`（到期）/ `0.18+2%×3`（刷新）｜3 层两臂**差恒 0.18** ⇒ 18% 与层数无关｜露西拿不到、秧秧/赞妮拿得到｜`t=41` 开窗 `[41,55]`、41.5 吃 / 56 不吃｜露西（无状态）击败 `jx=-99`、千咲 `jx=4`；解弦视界内露西命中不续绞痕（31）、千咲续到 32.5。⑤ **指纹 7 行 + 2 CUM（全「千咲」段）**：链 4 `+263.126040`、链 6 `+368.376456`，链 0 CUM 一位不动、只第 17 行账本差（根因 = 规则 ② 的 ICD `chain>=4?1:2`）⇒ 新存档 `_backup\v588\post\fp-archive-v588.json`、`vs-archive` 差 0。⑥ **卡网 1175 张零漂移 + 新增 2 张**（`qxLineWin` 90,938 ↔ `qxLineExpire` 82,591，比值 1.103762 = `defF(0.22)/defF(0.04)`），`oldValues` 0。⑦ **测试 625 → 626**（+C629 九组；**C548 改口** = 旧「任一角色」口径的化石 → 四条臂 + 中性面板 + `hp=1`）。⑧ **反向**：测试内四发（摘规则 / 退主语 / 摘 skillEffect / 拆绞痕 cap）各判红；文件级两发：`value 0.18→0.10` ⇒ baseline **1173/1175**（恰好两张新卡红）、**拆主语门 ⇒ baseline 仍 1175/1175 全绿、只有 C548/C629 红**（D205 活例）。⑨ **验收**：`verify-all --tag v588`（v587 档）8/1（唯一失败 = 7 行有意差）；`--tag v588-post --vs-archive v588.json` **9/0/0 · 35.8s**（指纹 4023 差 0｜baseline 1175/1175 闸0 ✓ 闸2 17/17｜test-engine 626｜H=0 W75｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）。⑩ **仍挂**：结算类效应伤害无逐角色归属（只接 `sd.effect`）｜`min(t+15,绞痕)` 不回溯延长｜规则 ② 无 `mainMult>0`（`延1` 也附加 1 层）—— 三条登记 98 号 **§33**；纪律 26 号 **§4.140 / D453~D455**。报告 `_work\v588-千咲虚湮之线.md`、112 号 **§7.110**。
- 2026-12-04：**v587 · P0-1 结案 —— 千咲 6 链「虚无绞痕·终焉」两半按原文落地（+30% 异常效应加深 / +40% 受到千咲伤害）＋ `effect:"*"` 通配补契约**（派单 22:31，起点 `a902d19`）。① **原文**（`_appfeng-cache\1508.json` `mingzuo[5]` 逐字）：「…·拥有【虚无绞痕·终焉】的目标**受到异常效应伤害加深30%**。·拥有…的目标**受到千咲伤害提升40%**。」② **改前缺陷**：两条 zone 都写 `effectdeep`、**都没写 `effect`** ⇒ 记进 `elemAcc.effectdeep[""]`，三个读点都按效应名取键 ⇒ **一条都不生效**（`buffIds` 里照样出现）；探针 `r31@c6` 带/摘**逐位相同**。③ **落地**：30% → `effectdeep` + **`effect:"*"`** + `team:true`（目标 debuff，谁的效应伤害都吃）；40% → **`vuln`**（`chr:"千咲"`、无 type、非 team ⇒ 只她；与 `xg_c6_vuln` 同形），旧 id `_9` 名不副实改名 **`ch__6_vuln_9`**。④ **通配契约（不是枚举）**：原文是**类别**；枚举 = 每条千咲命中多 6~7 条 id 进账本 + 新效应静默漏。`effect:"*"` 沿用 `effCap` 的 v403 先例，推广到 `effect`/`effectdeep`：hit 的 `effectDmg`/`effectDeep` 各加 `elemAcc.*["*"]`、`effBoostOf` 两分支各加 `|| b.effect === "*"`；无 `"*"` 条目时恒 0 ⇒ 零行为变化。⑤ **门（术语约定 §10-22 要求的收口）**：`schema-check` S3 新硬规则 —— `zone∈{effect,effectdeep}` 必须写 `effect` 且是`DATA_EFFECTS ∪ DATA_EFFECT_MECH` 名或 `"*"` ⇒ 这一类**从静默变异硬失败**（REV-E 实证 H=1）。⑥ **实测（C628 六组，全相对量）**：`r31@c6` 可加成部分 **×1.400000000**（C1 `fixDmg` 61803 原文不受伤害加成、不参与）｜赞妮 `z13` `deepMult 1.5→1.8`、比值 **1.200000000**｜绯雪霜渐结算 **×1.300000000**｜a01（无 effect）零影响｜chain 0 无该条｜`vuln_9` 只管千咲（赞妮 z13 开/关逐位相同）。⑦ **数字**：5 张千咲单技能卡 c6 行 **+1.60%~+27.89%**（差由 61803 固定伤害占比决定）；3 条输出轴（全 c0）与两条预设 KPI **一位不动**（1,091,341 / 2,291,162）。⑧ **指纹 17 行 + CUM（只有「千咲」链 6 一段轴）**：千咲自身 11 行**精确 ×1.4**、赞妮 z13 6 行**精确 ×1.2**、`延1`/`谐1` 只变 buffIds；**Σ每行差 = CUM_DIFF 73,619.313892 到 1e-6** ⇒ 无暗行；新存档 `_backup\v587\post\fp-archive-v587.json`。⑨ **测试 624 → 625**（+C628）；**反向五发各只红它一项**：A 摘 effect（①④⑤）｜B zone 改回 effectdeep（①②）｜C 摘引擎 `effectdeep["*"]`（**只** ④）｜D 摘 `effBoostOf` 的 `"*"`（**只** ⑤）｜E schema H=1；四发跑完两文件 SHA-256 逐位还原。⑩ **验收（两档串行）**：**完全访问档** `verify-all --tag v587`（v586 档）8/1（唯一失败 = 17 行有意差）；`--tag v587-post --vs-archive v587.json` **9 通过 / 0 失败 / 0 跳过 · 38.2s**（指纹 4023 差 0｜baseline 1173/1173 闸0 ✓ 闸1b ✓ 闸2 17/17｜test-engine 625｜schema H=0 W 75｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9），**C454 的 CLI 子判据真跑**（三条全 `退出码=2`）；**受限令牌档**（子会话 `f50eba8083589e4d90`，HEAD `28c0684`）`test-engine` 625/exit 0（唯一跳过 = C454 CLI `EPERM`，已由完全访问档补齐）、`baseline-run` 1173/1173、`schema-check` H=0/W 75、指纹 4023 差 0，**5 件受测文件 sha256 跑前跑后逐位相同**。⑪ **仍挂**：两半的**前提**「目标拥有虚无绞痕·终焉」= `res.jiaoUntil` 窗口，静态条目读不到时间戳 ⇒ 现按 `chain:6` 常驻（旧口径，属 P0-2 相邻，待裁）；43 号报告对 `_9` 的历史表述保留原样。报告 `_work\v587-千咲C6两半.md`、112 号 **§7.109**。
- 2026-12-02：**v517 · J-85 结案 —— 清宵【凝识】的谐度破坏句（+1 层【集谐·干涉】）＋ 复活一条从未触发的心识锁定规则**（起点 `64135bb`）。① **原文**（`1413.json` skill[6]）：「队伍中的角色施放【谐度破坏】时，如果目标有【集谐·偏移】效果，将**额外附加1层【集谐·干涉】**，该效果对同一目标只能触发1次」；同段 skill[2]「**每次**…附加【集谐·干涉】后，对目标附加**1层**心识锁定」；C3「【凝识】效果**附加【集谐·干涉】层数提升至2层**」。② **派单问的「基础层/额外层」**：**基础 = 1 层**（`TL.harmStep` 把 `偏移→干涉` 置 `stacks:1`）、**额外层 = 0**（原文这条没接）。③ **★ 顺带抓到的死规则**：`harmStep` **集谐一路一条 detail 都没有**（只有震谐/骇破 push `details`）⇒ 清宵 `on:"harm", whenDetail:"集谐·干涉"` 的**心识锁定规则自 v397 迁移过来从未触发**（改前实测：`z01→谐1` 心识锁定 3 = 只有 z01 天心空明，队伍处决 0 贡献；引擎注释还写着「就走这条」）。④ **改动**（引擎 4 处 + 数据 3 处）：`harmStep` 记 `jxInterfere`；规则引擎补**零伤害合成 detail**（`_hs.details` 不动 ⇒ 账本/`effTotal` 一位不变）；首次满足条件的处决 ⇒ `_jxQingBonus = chain>=3?2:1` 累进 `_jxBonus` → `_jxLayersLive`/`_hitOpts.jxLayers`（**与达妮娅 C6 同一落点**）＋ `targetState` 层数同步；新增 `DATA_BRIDGES.slots.qingJx`（D4 去名）；心识锁定 `add` **3链2层 → 恒 1 层**（C3 放大的是干涉层数，D414）。⑤ **行为**：清宵/队友处决 ⇒ 干涉 **1→2** 层、心识锁定 **3→4**、`jx.layers` **2→3**；**两次处决仍 2 层**（「同一目标只触发1次」）；3 链 ⇒ 干涉 **3** 层、心识锁定 7；目标无偏移 ⇒ 全 0。⑥ **数字**：两条预设 KPI **一位未动**（2,291,162 / 1,089,427，两队都无清宵）、`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17** ⇒ **无需重锁**；`panel/清宵` 卡也没动（卡里没有 `谐1` 行）。⑦ **vs-archive 26 行（有意差异，全归因）**：全部在清宵轴 —— **纯干涉行 ×1.01171875**（链 0~2，+1 层）／**×1.02343750**（链 3/6，+2 层），系数 = `谐度破坏增幅 9.765625 × 0.0012` **逐位命中**；混合行（z01/z11/a9）再乘心识锁定 +1 层残留（链 3/6 的 z11 另含万物和鸣 `mult 1767.586→1788.463`）；累计 +13,337.772/+15,090.736/+13,904.082/+32,363.360/+56,901.624。⑧ **测试 565 → 566**（+**C569** 七组）。⑨ **反向三档**：REV1 一次性判据失效 ⇒ 失败 1（⑤ `jx.layers` 4）｜REV2 额外层归零 ⇒ 失败 1（①干涉 1、伤害回 57,608.48）｜REV3 合成 detail 失效 ⇒ 失败 1（①心识锁定 3）⇒ 三个方向都被守住。⑩ **两档串行**：完全访问档 **566 / exit 0**；沙箱档子会话 `c4428a6b10bb260be1`（`workspace-write`）**`全部通过 (566 项)` / EXITCODE=0 / FAIL 0**（270,512 B / 577 行），**提交后** `21ee7cc` 复跑 `a3fa13db9b338003ab` **566 / 0 FAIL**；三文件 sha256 跑前跑后逐位一致（html `726F584B…D479` / test-engine `3989F26F…2C12` / 机制-状态 `2AC5FA33…AE8B`）；唯一跳过 = C454 CLI `EPERM spawnSync`。⑪ **验收**：`verify-all --tag v517` ⇒ **8 通过 / 1 失败 / 0 跳过 · 41.8s**（唯一失败 = vs-archive 26 行，机制批既有口径，同 v513/v514）；两档 `test-engine` 见 AGENTS。⑫ **收口复核（v517c/v517d）**：新档 `--vs-archive _backup\v517\post\fp-archive-21ee7cc.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 42.2s**、`vs-archive` **差 0**；旧档复跑 ⇒ **8 通过 / 1 失败 · 41.7s**，26 行**逐行因子复核通过**（15 行纯干涉精确 `×1.01171875`／`×1.02343750`，11 行混合 = 同因子 × 心识锁定 +1 层残留，异常行 0），且 **Σ每行差 = CUM_DIFF 到 1e-9**（链 0/1/2/3/6）⇒ 无暗行。⑬ 纪律 26 号 **§4.123 / D412~D414**；112 号 **§7.40**；报告 `_work\v517-清宵凝识干涉.md`；提交 `21ee7cc` + `c26a8ba`。⑭ **仍挂**：**J-86**（集谐·干涉层数上限未建模）｜「同一目标只触发1次」的读法待 Wu 定（若要读成每次处决各 +1，改 `if (!_jxQingDone)` 一行）｜凝识本体（层数/30s/击败获取）、目标阶级门｜**J-84**（达妮娅 2s / 爱弥斯 3s 窗口）｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v518 · J-86 结案 —— 【集谐·干涉】层数上限 = `1 + 队内响应者数`；清宵那 +1 已在其中，v517 的标量 +1 属重复计数（已撤正）**（起点 `c26a8ba`）。① **v517 收尾**：新档 `--vs-archive v517 post` ⇒ **9/0/0 · 42.2s、差 0**；旧档复跑 ⇒ **8/1 · 41.7s**、26 行可复现且**逐行因子复核通过**（15 行纯干涉精确 `×1.01171875`／`×1.02343750`，11 行混合 = 同因子 × 心识锁定残留），**Σ每行差 = CUM_DIFF 到 1e-9** ⇒ 无暗行。② **原文（5 位响应者逐字同构）**：「X 在编队中时，目标的【集谐·干涉】效果的**层数上限增加1层**」—— 清宵 1413 / 达妮娅 1211 / 莫宁 1209 / 琳奈 1509 / 陆·赫斯 1510；而引擎 `jxLayers = 1 + 队内 jxResp 数` **就是这条上限**（v402 注释即如此）⇒ **清宵 +1 已在里面**。③ **v517 的错**：把【凝识】+1 也加到伤害侧标量 ⇒ 同一层数两遍（清宵 0 链 state 2 / cap 2 / **layers 3**；3 链 state 3 / cap 2 / **layers 4**）。④ **改法（引擎 3 处、零数据）**：新增 `_jxCapLive = jxLayers`；【凝识】段删标量 +1，改 `state = Math.min(cap, 1 + 额外层)`；`diag.jx` 加 `cap/state/stateUntil`。**达妮娅 C6 不动**（v402 近似、会越上限 → **J-87**）。⑤ **行为**：清宵 0 链 **2/2/2**；3 链 state 夹到 **2**；清宵+达妮娅 cap 3 / state 2 / layers 3；**3 链+达妮娅 state 3**（C3 只在 cap≥3 可见）；陆·赫斯无谐度破坏 state **0**。⑥ **数字**：KPI **一位未动**、`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**；指纹 **vs v517 post 26 行 = 精确 `1/干涉因子`**（撤正）、**vs v516 post 收敛 11 行**（只剩心识锁定 `1.0081~1.0338`）。⑦ **测试 566 → 567**（+**C570** 七组：resp/cap/state/layers、cap≥3 才见 C3、无谐度破坏 state 0、不变式、5 位响应者、源码锚）；C569 断言按撤正口径更新；**反向自证**：把 v517 标量 +1 加回 ⇒ **C569+C570 同时红**。⑧ **验收**：`--tag v518` **8/1/0 · 40.8s**、`v518b`（vs v516）**8/1**（11 行）；两档 `test-engine`：完全访问 **567 / exit 0**、沙箱档子会话 `17b8d103458897418f`（`workspace-write`，HEAD `008502a`）。⑨ 纪律 26 号 **§4.124 / D415~D417**；112 号 **§7.41**（§7.40 已加撤正注）；术语约定 §3.10.2；报告 `_work\v518-清宵干涉上限.md`；提交 **`008502a`**。⑩ **仍挂**：**J-87**（`layers` 仍取上限近似：无谐度破坏也吃 cap 层／达妮娅 C6 越上限／缺「基础上限」原文）｜凝识获取·持续｜目标阶级门｜心识锁定上限语义｜**J-84**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v519 · J-88 结案 —— 清宵【凝识】本身：开战 1 层 / 上限 15 / 30 秒窗口 / 首击联动心识锁定 / 击败刷新**（起点 `f6d43c2`）。① **原文**（`1413.json` skill[6]）：「进入战斗时，获得1层【凝识】」／「队伍中的角色对目标造成伤害后，将附加**等同清宵的【凝识】层数**的心识锁定，该效果对同一目标只能触发1次」／「层数上限为15，持续30秒」／「队伍中的角色**直接造成的伤害**击败带心识锁定目标后…取锁定层数」。② **改前**：凝识**完全没建模**（无层数/窗口/首击）⇒ 队伍第一击从不挂锁定（弦剑 +3、干涉 +1、加深 2%+5% 本来就有）。③ **改动（纯数据，引擎零改动）**：`res.ningshi`(max15)/`ningshiUntil`(1e9,init−99)/`ningshiFirst`(flag) ＋ 四条规则：`enter` 置 1 且 `t+30`／`hit/pre anyChr` 超窗清 0／`hit/after anyChr + gate` 一次性 `+min(15,ningshi)`／`defeat`（`killSrc==='hit'`）`min(15,max(现值,锁定))` + 刷窗。④ **行为**：清宵 z01 锁定 3→**4**、三击仍 4；**队友先手也挂 1 层**；无清宵 0；40 秒超窗 ⇒ 凝识 0/锁定 3；击败 eff 不给、hit 9→9 且 until 50、锁定 20 夹 **15**。⑤ **测试 567→568**（+C571 七组）；四条既有断言按 +1 更新（C99 3→4／C170 6·12→6·13／C171 6→7／C172 3·6·6→4·7·7／C569③ 0→1）；**反向自证**（gate 失效）⇒ **6 项同时红**。⑥ **数字**：KPI 一位未动；`baseline-run` 初 1171/1173 → 归因后重锁 ⇒ **1173/1173 · 闸0 ✓ · 闸2 17/17**（`rotation/清宵` r1 ×1.07、`comp/清宵/z11/afterSelf` 吃侧 ×1.07 ⇒ 比值 1.2748→1.3640，区间按新口径钉 **[1.28,1.42]**）。⑦ **指纹 vs v518 post 57 行**（全清宵，= 5 条轴首击之后全部命中；4 行精确 ×1.07、其余 ×1.0308~1.0583 基值稀释；累计 +43,759/+49,510/+34,987/+48,881/+85,225）。⑧ **验收**：`--tag v519c` **8/1/0 · 44.2s**（唯一失败 = vs-archive 57 行，机制批既有口径）；`schema-check` 初 H=1（`ningshiUntil` 缺 max）→ 补 `max:1e9` 后 H=0；两档 `test-engine`：完全访问 **568**、沙箱档子会话 `c72269e3ac3aafe974`（`workspace-write`，HEAD `c48a875`）。⑨ 纪律 26 号 **§4.125 / D418~D420**；112 号 **§7.42**；报告 `_work\v519-清宵凝识.md`；提交 **`c48a875`**。⑩ **仍挂**：**J-89**（失去意识无事件／「1 次」在多怪下应按目标重置／凝识逐层衰减原文未给）｜**J-87**（干涉实际层数计伤 + 基础上限）｜目标阶级门（怒涛·海啸额外 +1 层心识锁定）｜**J-84**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v520 · J-90 结案 —— 清宵对怒涛级/海啸级目标额外 +1 层心识锁定（阶级门）**（起点 `c6623d7`）。① **出处核对**：这条**不在** skill[2] 回路、**不在** skill[6] 凝识，而在 **skill[7]「通晓万物，指名破祟」（固有技能）**：「每次队伍中的角色对**怒涛级或海啸级**目标附加【集谐·干涉】后，对目标**额外附加1层**心识锁定」。② **两句原文 ⇒ 两条规则**：回路那句无阶级门（+1），skill[7] 这句带门（+1）⇒ 同一「附加干涉」事件在怒涛/海啸上**同时命中 = 一次 +2 层**（不是重复计数）。③ **触发事件**：`on:"harm"` + `whenDetail:"集谐·干涉"`（与回路同源，都是 v517 那条合成 detail）；没有谐度破坏就没有这条。④ **阶级表示**：轴级输入 `axisVal('targetTier')`（1=怒涛/海啸（默认=旧口径）、0=其他；与露帕【追猎】/露西【傀儡标记】同一出处，不新增字段）。⑤ **行为**：默认 `z01→谐1` ⇒ 锁定 **6**（弦剑3+首击1+回路1+阶级1）；`targetTier=0` ⇒ **5**；8 轮 ⇒ 上限 **15/25**；无谐度破坏 ⇒ **4**。⑥ **测试 568 → 569**（+C572 六组）；**C569 钉 `targetTier=0`** 做隔离（一条测试只证一条原文）；**反向自证**（阶级门改 `>99`）⇒ **只有 C572① 红**。⑦ **数字**：KPI 一位未动；`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**（baseline 里清宵的轴无谐度破坏，不进这条）；指纹 vs v519 post **11 行**（全清宵、都在处决之后 `t=23/24`，因子 ×1.0078~×1.0200 基值稀释；累计 +3,757.74/+4,251.62/+4,658.99/+11,497.17/+19,835.37）。⑧ **验收**：`--tag v520` **8/1/0 · 41.0s**（唯一失败 = vs-archive 11 行，机制批既有口径）；两档 `test-engine`：完全访问 **569 / exit 0**、沙箱档子会话 `ebfadc877ab641faef`（`workspace-write`，HEAD `fb71892`）。⑨ 纪律 26 号 **§4.126 / D421~D422**；112 号 **§7.43**；报告 `_work\v520-清宵怒涛海啸心识.md`；提交 **`fb71892`**。⑩ **仍挂**：**J-87**（干涉实际层数计伤 / 基础上限疑点）｜**J-89**（失去意识无事件／「1 次」多怪重置／凝识逐层衰减原文未给）｜**J-84**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v521 · J-84（达妮娅部分）结案 —— 【集谐·偏移】的适用模态 / 技能范围 / 同一技能同一目标 2 秒 1 次**（起点 `8de68d2`）。① **原文**（`1211.json` skill[2] 共鸣回路·共鸣模态·集谐）：「处于共鸣模态·集谐时…·以下技能造成伤害时，可为目标附加【集谐·偏移】，刷新目标【集谐·干涉】的持续时间，**同一技能对同一目标2秒内只能触发1次**」＋**11 条技能名单**（变01/变11/r21/r31/r11/a03/a04/a13/a14/空13/空14）。② **改前**：`data\角色-面板.js` 的 `da` 带 `effects:["集谐·偏移"]`（=「任何技能任何状态都附加」的强断言）⇒ 三重限定全被抹平：a01/e01/z01 也挂、聚爆/无模态也挂、同技能 1 秒内连打两次挂两次。③ **改动**：删 `da.effects`（回到技能级 `offsetModeIn:"集谐"` 的 11 条）＋ `da.offsetIcd:2` ＋ 引擎 `TL.applyEffects` 窗口判据（键=施放者+`sd.code`；窗口内整次施放的偏移全挡；窗口表挂 `targetState` 的非枚举属性，不进指纹/诊断）；**清宵 `effects` 不动**（她的原文是无门无名单的全称句）。④ **行为**：名单 10 条单发各 1、r31（本体+蚀域）11；非名单 5 条 **0**；聚爆/无模态 **0**；同技能 1s **1**/隔 3s 2/不同技能 1s 2；清宵同技能 1s 仍 2。⑤ **数字**：指纹 **差异 0 行**、`baseline-run` **1173/1173**、KPI 未动 —— 指纹轴是单角色轴且不设集谐模态 ⇒ 偏移层不进被比字段（探针 14 实证 `cumNew===cumOld`）；**跨角色会变**：`达妮娅 a01 + 清宵 a01` 累计 **11,759.634 → 9,408.801（−2,350.833）**、`wp:qing:0` 不再点亮 ⇒ 这才是本批修掉的错值（现有卡未覆盖）。⑥ **测试 569 → 570**（+C573 六组）；三条既有断言按新口径修（C168 轴行 a01→a04、C567④ 反证三段、C568④ e01 1→0）；**反向两档**：REV1 加回 `effects` ⇒ C567/C568/C573 三红；REV2 删 `offsetIcd` ⇒ 只有 C573④ 红。⑦ **验收**：`--tag v521` **9 通过 / 0 失败 / 0 跳过 · 39.8s**（vs-archive 差异 0、H=0、⑥⑦=0、domtest 9/9）；两档 `test-engine`：完全访问 **570**、沙箱档子会话 `f07a57362aa655121d`（`workspace-write`，HEAD `a24a277`）。⑧ 纪律 26 号 **§4.127 / D423~D424**；112 号 **§7.44**；报告 `_work\v521-达妮娅偏移模态与窗口.md`；提交 **`a24a277`**。⑨ **新登记**：**J-91**「刷新目标【集谐·干涉】持续时间」未建模＋爱弥斯 3 秒窗口未做（`offsetIcd:3` 可复用本批原语）｜**J-92** 集谐偏移「偏谐值上限 **50%**（300s 1 次）」只有 C2 的 100% 版，0/1 链的 50% 版缺（是否共用同一冷却需 Wu 判）。⑩ **仍挂**：**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v522 · J-91（达妮娅部分）结案 —— 附加【集谐·偏移】时刷新已有【集谐·干涉】的持续时间**（起点 `d559d38`）。① **原文**（`1211.json` skill[2] 共鸣模态·集谐）：「以下技能造成伤害时，可为目标附加【集谐·偏移】，**刷新目标【集谐·干涉】的持续时间**，同一技能对同一目标2秒内只能触发1次」。② **核对**：【集谐·干涉】持续 **30 秒**（`DATA_OFFSET_MECH["集谐·偏移"].dur`）、偏移 25 秒；干涉只能由【谐度破坏】（`TL.harmStep`）转出来；改前 `a04@10` 再附加偏移 ⇒ 干涉 `until` 仍 32（刷新缺失）。③ **改动**：引擎 `TL.applyEffects` 偏移**真实落点之后**（v516 去重 / v521 2 秒窗口之后）加刷新：`CHARS[chr].offsetRefresh` 与 `OFFSET_MECH[eff].toInterfere` 对齐 ⇒ 已有干涉（`stacks>0`）只推 `until = t + dur`；数据 `da.offsetRefresh = "集谐·干涉"`（清宵不声明）。④ **三条口径**：只刷新**不新建**／**不动层数**／**被窗口挡掉的施放不刷新**（`a04@10`→40、`a04@11` 被挡 ⇒ 仍 40 不是 41）。⑤ **行为**：无干涉不新建；t=10 刷新 32→**40**、层数仍 1；非名单 a01 不刷；聚爆不刷；清宵附加偏移不刷（无声明）；累计伤害**一位不变**。⑥ **测试 570 → 571**（+C574 七组）；**反向两档**：REV1 短路刷新 ⇒ 只有 C574 红；REV2 缺了就凭空建 ⇒ 只有 C574① 红。⑦ **数字**：指纹 vs v521 post **差异 0 行**、baseline **1173/1173**、KPI 未动 —— 干涉只在谐度破坏后存在，现有指纹/baseline 没有「先处决再附加偏移」的轴（0 差异 = 没误伤）。⑧ **验收**：`--tag v522` **9/0/0 · 43.4s**；两档 `test-engine`：完全访问 **571 / exit 0**、沙箱档子会话 `7598f9d05e51c714a0`（`workspace-write`，HEAD `eed232d`）。⑨ 纪律 26 号 **§4.128 / D425**；112 号 **§7.45**；报告 `_work\v522-达妮娅刷新干涉.md`；提交 **`eed232d`**。⑩ **仍挂**：爱弥斯 3 秒窗口（`offsetIcd:3` 可复用）｜**J-92**（偏谐值 50% 版与 300 秒冷却是否与 C2 共用，需 Wu 判）｜**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v523 · J-91（爱弥斯部分）—— 共鸣回路 8 条白名单的双模态附加 + 同一技能同一目标 3 秒 1 次**（起点 `5bc42ca`）。① **原文**（`1210.json` skill[2] 共鸣回路·为寂静赋形）：「处于共鸣模态·震谐/共鸣模态·聚爆时，以下技能造成伤害时，可为目标附加【震谐·偏移】/【聚爆效应】，**同一技能对同一目标3秒内只能触发1次**」＋8 条（a03/a04/a13/a14/r01/r11/变01/变11）。② **改前**：这 8 条**一条附加都没有**（审计 A12）；唯一位移来源是 z01/z02/z11/z12 的 `applyOffset`，而那是 C3+即刻响应的另一句（本批不动）。③ **★ 派单点名「能不能共用 offsetIcd」的答案：不能** —— `offsetIcd` 是角色级、只吃偏移；爱弥斯这句跨「偏移+异常效应」⇒ 新增**技能级** `attachIcd`（窗口表另存 `targetState.__atIcd`，非枚举），两套并存各管各的句子。④ **改动**：数据 8 条各加 `offsetModeIn:"震谐"`＋`applyEffect:"聚爆效应", applyStacks:1, effectMode:"聚爆"`＋`attachIcd:3`；引擎两处 —— `loadSkillsFor` 白名单拷贝加 `attachIcd`（**不加就「数据写了引擎读不到」**，REV1 实证）、`TL.applyEffects` 加技能级窗口（被挡时整次施放附加全不落）。⑤ **行为**：震谐 8 条各 1 偏移/聚爆 0；聚爆 8 条各 1 聚爆/偏移 0；名单外 7 条两模态 0；**3 秒窗口两条分支都生效**（同技能 1s=1、隔 4s=2、不同技能 1s=2）；默认模态震谐 ⇒ a03 偏移 1。⑥ **测试 571 → 572**（+C575 七组）；**反向两档**：REV1 拷贝置 0 ⇒ 只有 C575 红；REV2 摘 a13 的 `offsetModeIn` ⇒ 只有 C575① 红。⑦ **数字**：指纹 vs v522 post **差异 0 行**、baseline **1173/1173**、KPI 未动、schema **H=0** —— 附加的**状态**变了但**没人读**（见⑧）。⑧ **★ 证据缺口 J-94（已查明未改）**：**a** 爱弥斯固有 skill[7]「附加震谐·偏移→暴伤+20%×3」规则存在但**无 `appliedAuto`** ⇒ 对自动附加看不见（探针 19）；**b** 套装 `clqz_p5c` 白名单只写 z01/z02/z11/z12 ⇒ 新 8 条点不亮；**c** **达妮娅聚爆句也有 2 秒窗口**而 `offsetIcd` 只管偏移 ⇒ 她的聚爆路径无窗口（`attachIcd:2` 可直接用，派单留后续）。⑨ **验收**：`--tag v523b` **9/0/0 · 41.0s**；两档 `test-engine`：完全访问 **572 / exit 0**、沙箱档子会话 `7b3ba8c848ddbec785`（HEAD `a1df8f9`）。⑩ 纪律 26 号 **§4.129 / D426~D427**；112 号 **§7.46**；报告 `_work\v523-爱弥斯双模态附加与3秒.md`；提交 **`a1df8f9`**。⑪ **仍挂**：三链误配四招｜聚爆其余机制｜**J-92**｜**J-94-a/b/c**｜**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v525 · J-95 结案 —— 爱弥斯【星与星之间】震谐分支的第二臂「或造成震谐伤害时」接通**（起点 `7b33279`）。① **原文**（`1210.json` skill[7]）：「…队伍中的角色附加【震谐·偏移】**或造成震谐伤害**时，爱弥斯暴击伤害提升20%，最多3层。**该效果每名角色仅可触发1次**。达到3层时终结伤害加深25%」。② **★ 事件归属**：主语是**应答者**（处决里各打一发【震谐响应】的 `harmResp` 角色：爱弥斯/琳奈/莫宁），不是施放谐度破坏的人 ⇒ `harmStep` 的 `details[]` 带 `chr`，`hit` 汇总 `harmChrs`（`kind==="震谐·干涉"` 且 **`dmg>0`**）经 hooks 进规则。③ **★ 两臂共享每角色一次**（原文「**该效果**」= 整条效果）⇒ 共用同一把键 `st.last["ocaimStar:<角色>"]`：臂1 `oncePerChr:"aimStar"`／臂2 `stamp.ns:"aimStar"`；同事件只 +1、反序也只 +1。④ **新原语**：`when.harmKind`（看伤害，`whenDetail` 看转出哪种干涉）｜`rule.stamp`（按事件给的名单逐个记账、`stamped` 暴露给表达式）｜`oncePerChr` 支持字符串命名空间｜`_fn` 头补 `stamped`｜矩阵 `hit/after` 补登记 `stamp`。⑤ **行为**：只靠震谐伤害 ⇒ **2 层**；无处决 ⇒ 1；同事件 ⇒ 1；反序 ⇒ 2；三应答 ⇒ **3 层 + r31**；丽贝卡 0 伤害 ⇒ 不加层；聚爆 ⇒ 0。⑥ **测试 573 → 574**（+C577 八组；C576⑦ cdm 规则数 1→2）；**REV1** 去掉 `dmg>0` ⇒ 只红 C577（⑥ 2→3）；**REV2** 臂2 独立命名空间 ⇒ 只红 C577（③ 1→2、④ 2→3）。⑦ **指纹 96 行（有意差异，全归因）**：全在爱弥斯轴（链 0/1/3/6 各 24 行，起点 `t=11 r21`），全是 `aim_star_cdm` **+0.2（多 1 层）**，比值 ×1.0523（cdm 2.62→2.82）/×1.0293（即刻响应行 5.62→5.82）；**新增那 1 层来自琳奈**（她挂集谐·偏移，t=11 的震谐响应才是她首次满足）；轴累计 +7,942.71/+7,942.71/+9,879.965/+13,321.89。⑧ **数字**：`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**、KPI **未动**、H=0/W75；`verify-all --tag v525` **8/1/0 · 42.0s**（唯一失败 = 96 行）。⑨ **验收**：完全访问 **574**；沙箱档子会话 `4c4c3f0ec592ea2bcc`（HEAD `c467135`）。⑩ **Vue 切片接点**：hooks 再追加 `harmKinds`/`harmChrs`（都在 `appliedNow` **之后**）⇒ 旧定位前缀仍匹配；`TL.applyEffects` 返回与签名未变；**未触碰 `ui-v2/**`（含 dist）**。⑪ 纪律 26 号 **§4.131 / D430~D431**；112 号 **§7.48**；报告 `_work\v525-爱弥斯造成震谐伤害臂.md`；提交 **`c467135`**。⑫ **仍挂**：爱弥斯**聚爆分支**（cdm+30%/2 层，同构未接）｜三链四招｜**J-94-b**｜**J-94-c**｜**J-92**｜**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。⑬ **取证限制**：同一应答者两次处决各打一发 ⇒ 只 1 层，**未能行为级取证**（偏谐值累积受 `harm_gain` 近似默认关 + 5 秒真空期限制，第二次处决不可达），只由同一把去重键保证。
- 2026-12-02：**v524 · J-94-a 结案 —— 爱弥斯【星与星之间】震谐分支的暴伤按「真附加」判据接上**（起点 `c64adae`）。① **原文**（`1210.json` skill[7]）：「处于共鸣模态·震谐时，队伍中的角色附加【震谐·偏移】**或造成震谐伤害**时，爱弥斯暴击伤害提升20%，最多**3层**。**该效果每名角色仅可触发1次**。达到3层时，共鸣解放星辉破界而来·终结伤害加深25%」。② **改前**：这条规则**完全不存在**（全库只有 5 件套 `clqz_p5c` 与延1 的 `aim_mode_*`）⇒ v523 补的 8 条合法附加「状态变了、没人读」。③ **★ 新原语 `when.appliedReal`**：读 `TL.applyEffects` **实跑后真的落进目标状态**的附加名（逐事件 `_appliedNow`，三处 `appliedEffects.add` 同步 push）；对照 `applied`（读声明）/`appliedAuto`（声明+模态声明）—— 那两者对「被 v516 去重 / v521~v523 窗口 / 轴行 `skipEffects`」挡掉的施放**照样命中**。只在 `phase:"after"` 有真值。④ **实现**：`TL.applyEffects` 返回 `appliedNow` → `Mech.post/postAny` hooks 多带一格 → `_afterRules` 写 `st.__appliedNow`（非枚举）→ `_match` 读；顺带给 `hit/after` 档补 `rule.oncePerChr`（此前只有 `effectNotice` 有）+ `PHASE_READS` 登记。数据：res `aimStar`(max 3) + 暴伤规则（cdm 0.2×层）+ 满 3 层 `aim_star_r31`（dmg 0.25、`onlySkills:["r31"]`）。⑤ **行为**：同角色 3 条名单技能 ⇒ **1 层(0.2)**；被 3 秒窗口挡 ⇒ 仍 0.2；隔 9 秒 ⇒ 仍 0.2；聚爆/名单外/`skipEffects` ⇒ **0**；两角色 0.4、三角色 **0.6+r31 增伤**。⑥ **测试 572 → 573**（+C576 八组）；**反向两档**：REV1 短路 `appliedReal` ⇒ 只 C576 红（名单外 0→0.2）；**REV2 换回 `applied+appliedAuto` ⇒ 只 C576⑧ 红（`skipEffects` 行 0→0.2 = 凭空点亮）**。⑦ **指纹 180 行（有意差异，全归因）**：全在爱弥斯轴（链 0/1/3/6 各 45 行），全部是 `aim_star_cdm` 进 `buffIds` 后 dmg 变大；**4 个比值精确等于 `(1+cdm+0.2)/(1+cdm)`**（×1.0302 cdm5.62 / ×1.0552 2.62 / ×1.0604 2.31 / ×1.1105 0.81），**无 `aim_star_r31`**（指纹轴只有 2 名能产震谐·偏移 ⇒ 2 层<3）；轴累计 +22,529.026/+22,529.026/+33,020.006/+44,186.429。⑧ **数字**：`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**、两条 KPI **未动**、H=0 / W 75；`verify-all --tag v524` **8/1/0 · 39.9s**（唯一失败 = 上述 180 行）。⑨ **验收**：两档 `test-engine`：完全访问 **573**、沙箱档子会话 `46b9128d585375a7eb`（HEAD `6f56534`）。⑩ 纪律 26 号 **§4.130 / D428~D429**；112 号 **§7.47**；报告 `_work\v524-爱弥斯星与星之间暴伤.md`；提交 **`6f56534`**。⑪ **引擎 hook 契约（给 Vue 桥接）**：`Mech.post/postAny` hooks 多一格 `appliedNow`（`applied` 原样保留）；`TL.applyEffects` 返回多 `appliedNow`；**本批之后不再动这三处**。⑫ **仍挂**：**J-95**（同句「造成震谐伤害时」那臂）｜**J-94-b**（套装白名单）｜**J-94-c**（达妮娅聚爆 2 秒窗口）｜三链四招｜聚爆其余｜**J-92**｜**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v516 · J-83 结案 —— 清宵【集谐·偏移】频次落地「每次施放一次」**（起点 `06f8045`）。① **原文**（`1413.json` skill[9]）：「清宵技能造成伤害后，对目标附加【集谐·偏移】，**每次技能对同一目标只能触发1次**」；同族：达妮娅 `1211.json`「同一技能同一目标 **2 秒** 1 次」、爱弥斯 `1210.json`「**3 秒** 1 次」（时间窗口那半登记 **J-84**）。② **★ 改前实测推翻 v515 §9 的假设**：清宵 `z01`（**10 段**）= **1 次**、`a01` `times=5` = 1 次、`a01` 两次施放 = 2 次、`进战` = 0 次、`谐1` = 1 次 ⇒ **「每次施放 1 次」改前就已经成立**（一次施放 = 一个事件；多段 `hitSegs` 只喂偏谐值槽、`times` 在 `Engine.Damage.hit` 里折叠，`TL.applyEffects` 每事件只跑一次）。③ **真缺陷 = 多来源同事件**：达妮娅 集谐模态白名单 6 招（`a04/a14/空14/r21/变01/变11`）= `offsetModeIn` + 角色级 `effects` 各落一次 ⇒ **2 次**；`r31`（本体 + 蚀域 7 次 `r11`）16 → **8**。④ **改动（引擎一处、数据零改动）**：`TL.applyEffects` 加 `var _offDone = {};`（每次调用 = 每次施放一份）＋ 偏移分支 `if (_offDone[eff]) continue; _offDone[eff] = 1;`，`appliedEffects.add` 挪到判据之后；**只去重偏移**（1 层状态），层数模型多来源各加 N 层合法（洛瑟菈胶卷 +2 次霜渐）**不许并**（D411）。⑤ **行为**：清宵多段/次数 = 1、再次施放 = 2（30s 那次 `until=55` 窗口刷新）、进战 = 0；达妮娅 6 招 2 → 1；套装/链天窗仍每次施放各一次（`qing_4c_trig=elem:0.1` / `qing_set5=elem:0.3` / `qing_set5c=cdm:0.2` / `qing_c4_atk=atk:0.2` 逐字不变）。⑥ **数字 = 零**：两条预设 KPI **一位未动**（2,291,162 / 1,089,427）、`baseline-run` **1173/1173**、指纹 **4023 行 / 差 0**、`--vs-archive`（v515 post）**差 0**（同 `t` 同 `until` ⇒ `targetState` 逐位相同，只有「附加调用次数」变）。⑦ **测试 564 → 565**（+**C568** 七组：多段 1 次／再次施放 2 次且 `until=55`／进战 0／双来源 1 次／套装链数不掉档／数据面／源码锚 2 处）。⑧ **反向两档**：REV1 判据失效 ⇒ **失败 1 项**（只 C568 ④ 达妮娅 `a04` = 2）；REV2 去重跨事件不清 ⇒ **失败 13 项**（C568 ②「再次施放 = 0 条」+ 12 项既有偏移用例）⇒ 两个方向都被守住；还原无 `REV` 残留。⑨ **验收**：`verify-all --tag v516` ⇒ **9 通过 / 0 失败 / 1 跳过 · 39.5s**；两档 `test-engine`：完全访问档 565 / exit 0；沙箱档子会话 `3093d81cd0426a3fe3`（`workspace-write`）**`全部通过 (565 项)` / EXITCODE=0 / FAIL 0**（唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）。⑩ **v515 沙箱回执收尾**：MEMORY/AGENTS 那份已由 `90541d6`（21:28，v515c）登记；本批补的是 **112 号 §7.38** 缺的「两档 `test-engine`」行（子会话 `65a8592eb3ea74bc53`，564 / exit 0，日志 269,108 B）。⑪ 纪律 26 号 **§4.122 / D409~D411**；112 号 **§7.39**；报告 `_work\v516-清宵偏移频次.md`；post 档 `_backup\v516\post\fp-archive-1253f52.json`（tag `v516-post`，4023 行）。⑫ **仍挂**：**J-84**（偏移附着的时间窗口 ICD：达妮娅 2s / 爱弥斯 3s）｜清宵其余（凝识 / 集谐·干涉 +1 / 怒涛海啸阶级门）｜独立补卡｜**J-71**｜**J-73**。⑬ **提交 `1253f52`**（7 files / +129 / −4）。
- 2026-12-02：**v515 · J-82 结案 —— 折枝 CHARS 级 `effects:["集谐·偏移"]` 误挂已删**（起点 `644a880`）。① **原文核实**（`1105.json`）：折枝 **10 个技能 0 处**「集谐·偏移」；唯一「偏谐」是通用【谐度破坏·音感仪】那句；② `data\角色-技能.js` 折枝 17 个技能码**无一** `applyEffect`/`applyOffset`；③ 该条目自**初始提交 `596bda4`（v357 状态）**就在，**无任何后续依据**；④ 术语约定那句是 `effects` **示例清单**（同句「赞妮=光噪」已在 v503 判误删）⇒ **描述现状、非裁定**（D407）。⑤ **对照防误删**：清宵 `1413.json`「清宵**技能**造成伤害后…附加【集谐·偏移】」= 全称句 ⇒ 合法；达妮娅 `1211.json` 同有 ⇒ 合法，二者 `effects` **保留**。⑥ **改动**：`data\角色-面板.js` 删 `zhe.effects`；`机制交流\术语约定.md` 两处示例改准。⑦ **行为**：折枝 a01/e01/r1 命中后偏移 **0 层**（改前 1）；清宵/达妮娅仍 1 层；**达妮娅 C2**（`appliedAuto` 谐度+20）在折枝单独出手时不再点亮（0 条，C567 ⑤）。⑧ **数字**：两条预设 KPI **一位未动**（2,291,162 / 1,089,427）、`baseline-run` **1173/1173**、指纹**差异 0** —— 折枝不在赞菲光，今折守无集谐响应者；**唯一可观测变化 = `plan_jin` 轴表渲染**（389,578/`b7fba35d` → **385,493/`0c6ba183`**，C442 重录）。⑨ **反向自证**：放回 `effects` ⇒ **失败 2 项**（C567 + C442），还原 **564 全绿**。⑩ **验收**：`verify-all --tag v515` ⇒ **9 通过 / 0 失败 / 1 跳过 · 42.0s**；post 档 `_backup\v515\post\fp-archive-8242d33.json` ⇒ `v515-post` **9 通过 / 0 失败 · 41.8s**（`test-engine` **563 → 564**，+C567）。⑩b **两档串行**：完全访问档 564 / exit 0；沙箱档子会话 `65a8592eb3ea74bc53`（`workspace-write`）**`全部通过 (564 项)` / EXITCODE=0 / FAIL 0**（日志 269,108 B；跑前跑后 `角色-面板.js` / `test-engine.mjs` sha256 逐位一致；唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）。⑪ 纪律 26 号 **§4.121 / D406~D408**；112 号 **§7.38**；**提交 `8242d33`**（3 files / +60 / −4）。⑫ **仍挂**：独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v514 · J-81 结案 —— 赞妮【烈阳余烬】改「逐层独立 6 秒」**（起点 `e93dd1c`）。① **原文**：「【烈阳余烬】层数上限为 60 层，**每层持续 6 秒**」⇒ 逐层计时，不是整批。② **改前（v513）**：`set:{ember:"min(60,(t-emberT>6?0:ember)+N)",emberT:"t"}` = 「整批 6 秒」近似，**任何一次进账都重置全部层的计时** ⇒ 早已过期的层被留到后面的延1 上。③ **改动**：新增 `stack.ember = {label,max:60,dur:6,decay:"layer"}`；② 转化改 `gain:{conv,yan,ember:"effStacks"}`、③b 直接附加改 `gain:{ember:1}`、延1 清层 `set:{ember:0}`、删 `res.emberT`。④ **三条路径分清（D404/D405）**：自然到期 = `stackStep` 每事件按 `t > ts+6` 剔层（末端含等）；上限 = `res.ember.max 60`（到顶新层不进账，不顶掉最旧）；延奏消耗 = 延1 `set:{ember:0}` 一次清空。⑤ **两条旧口径没被污染**：直接附加仍不产生光噪、不额外给焰光（`conv` 不动、焰光 +10）；转化仍 `conv`+N、焰光 5×N。⑥ **逐层实证**：e11@1 → 5s 仍 1 层、8s 后 0 层；e11@1+e12@2 → 2 层；e11@1+e12@8 → 1 层；**延1 两段** 3s ×1.320（1.2 斩棘 × 1.1 vuln）/ 8s ×1.200（只剩斩棘）。⑦ **数字**：指纹 4 行全在赞妮 `延1`：链0 **19,199.101 → 15,999.251**、链1 24,147.323→20,122.769、链3/6 24,481.423→20,401.186。⑧ **★ KPI**：`plan_zanfei` **2,332,270 → 2,291,162（−41,108）**、`plan_jin` **1,089,427 一位未动**；四处账本一次改齐（BASELINE / 卡网 / manifest / C442 `562,069/6154f25f → 562,040/330cb956`）。⑨ **卡网**：重锁后**唯一数字变动 = 60 张卡的 `testBaseline` 戳记**，**无任何卡数值变**（赞妮卡轴没有「附加后 6 秒外才放延1」的组合）。⑩ **反向自证**：`dur:6→60` ⇒ **失败 10 项**（C5/C442/C450/C460/C461/C566 全红），还原 563 全绿。⑪ **验收**：`verify-all --tag v514` ⇒ **8 通过 / 1 失败**（唯一失败 = `vs-archive` 4 行真差）；post 档 `_backup\v514\post\fp-archive-ac95f6c.json` ⇒ `v514-post` **9 通过 / 0 失败 · 42.4s**；`baseline-run` **1173/1173**。⑪b **两档串行**：完全访问档 563 / exit 0；沙箱档子会话 `0bb589064ae77f3109`（`workspace-write`）**`全部通过 (563 项)` / FAIL 0**（日志 268,710 B；唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）。⑫ 纪律 26 号 **§4.120 / D403~D405**；112 号 **§7.37**；**提交 `ac95f6c`**（65 files / +320 / −750）。⑬ **仍挂**：独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v513 · J-80 结案 —— 赞妮 集中压制/破袭反击（e11/e12）直接附加 1 层【烈阳余烬】**（起点 `717bee5`）。① **原文**（`1507.json` 共鸣技能·无眠守望）：「施放集中压制或破袭反击时，进入斩棘状态，**对命中的目标附加1层【烈阳余烬】**。最后一段攻击施放后自身获得【焰光】。」＋获取规则「施放后获得 10 点焰光」。② **改前**：e11/e12 只给 10 焰光、**不加层**（`res.ember` 只由 ② 光噪转化驱动）。③ **改动**：`data\机制-状态.js` 赞妮 rules 新增 ③b（`after` + `skills:["e11","e12"]` + `set:{ember:"min(60,(t-res.emberT>6?0:res.ember)+1)", emberT:"t"}`）。④ **判据三分（D400）**：直接附加 = 层 +1 / `conv` **0** / 焰光 **10**；转化路径（菲比附加光噪）= `conv` +1 / 焰光 **5** / 层 +1 —— 两条路进同一本账但资源不同。⑤ **计时沿用既有裁定**：`emberT` + 「6 秒整批过期」近似（6 秒内两发 2 层、隔 7 秒 1 层），**不是**逐层计时。⑥ **数字**：指纹 4 行 ROW_DIFF/4 条 CUM_DIFF 全在赞妮：第 12 行 `延1` 链0 **17,599.176 → 19,199.101**（链1 +2,012.277、链3/6 +2,040.119）；机制 = 目标余烬 +1 层 ⇒ 延1 本体 vuln 0.1 与 A17「队伍对带余烬目标衍射 +20%」**同时开门**（×1.32 = 1.1×1.2）。⑦ **★ KPI 改口**：`plan_zanfei` **2,298,013 → 2,332,270（+34,257）**、`plan_jin` **1,089,427 一位未动**；四处账本一次改齐（BASELINE 常量 / 卡网 / manifest 戳记 / C442 黄金值 562,040→562,069·df6f426c→6154f25f）—— **顺序必须是「改常量 → 跑 baseline-gen → 重录 C442」**（D402）。⑧ **连带修复**：C477 链门登记表下标 3→4 / 11→12（插规则要同步，D401）。⑨ **验收**：`verify-all --tag v513` ⇒ **8 通过 / 1 失败**（唯一失败 = `vs-archive` 4 行真实数字差）；post 档 `_backup\v513\post\fp-archive-bb52581.json` ⇒ `v513-post` **9 通过 / 0 失败 · 37.1s**（`test-engine` **562 → 563**，+C566）；`baseline-run` **1173/1173**。⑨b **两档串行**：完全访问档 563 / exit 0；沙箱档子会话 `05016494bbdbf7401e`（`workspace-write`）**`全部通过 (563 项)` / EXITCODE=0 / FAIL 0**（日志 268,668 B；跑前跑后 `机制-状态.js` / `test-engine.mjs` sha256 逐位一致；唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）。⑩ 纪律 26 号 **§4.119 / D400~D402**；112 号 **§7.36**；报告 `_work\v513-赞妮烈阳余烬.md`；**提交 `bb52581`**（65 files / +354 / −1,289）。⑪ **仍挂**：烈阳余烬**逐层计时**（严格「每层 6 秒」需新原语，本批沿用整批近似；若 Wu 要精确，KPI 会再动）｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v512 · J-79b 结案 —— 陆·赫斯 空02/空03（镰刀·剖解）误挂的【集谐·偏移】按原文删除**（起点 `c87cd46`）。① **授权链**：原文两句并排（剖解「通过短按**普攻**施放时，使用镰刀·剖解进行攻击。」／裁断「通过短按**跳跃**施放时，使用镰刀·裁断进行攻击，**对命中目标附加【集谐·偏移】**，持续25秒」）＋ **23 号 v356 核查表**（v365 B3）逐字「e01/e11/e21/e31/变1 **漏挂**、空02/空03 剖解**反而多挂**（要逐条改 `角色-技能.js`）」⇒ 与 v511 合起来是该条核查的闭环。② **无证据冲突**：全库没有「剖解也附加偏移」的裁定。③ **改动**：`空02`/`空03` 删 `applyOffset`；**保留** 空04/空05（裁断）与 v511 五招；白名单收窄 9 → **7 条**（e01/e11/e21/e31/变1/空04/空05）。④ **实测**：剖解 **0 层**、裁断 **1 层**、五招 **1 层**、a11/r1 **0 层**；反向自证（把 `applyOffset` 放回 空02）⇒ 1 层，还原 ⇒ 0 层。⑤ **连带面**：`test-engine` 两处把 空02 当「本技能附加偏移」样本（C214 专武／C363 达妮娅延1）⇒ 换 **空04**，仍 PASS。⑥ **数字**：`baseline-run` **1173/1173**、指纹 `--vs-archive`（对 v511 档）**差异 0** —— **★ 性质 = 条件不达**（无任何卡/轴用剖解两段），不是「没改」（D396/D399）。⑦ **验收**：`verify-all --tag v512` ⇒ **9 通过 / 0 失败 / 1 跳过 · 37.2s**（`test-engine` 仍 562，C565 断言面扩大）；⑩ **两档**：完全访问档 562 / exit 0；沙箱档子会话 `9bb39dcbf38bb1ba39`（`workspace-write`）**`全部通过 (562 项)` / FAIL 0**（日志 218,272 B，跑在 v512 树上；唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）；post 档 `_backup\v512\post\fp-archive-b59c9c3.json` ⇒ `v512-post` **9 通过 / 0 失败 · 36.8s**。⑧ 纪律 26 号 **§4.118 / D398~D399**；112 号 **§7.35**；报告 `_work\v512-陆赫斯剖解偏移.md`；**提交 `b59c9c3`**（2 files / +22 / −15）。⑨ **仍挂**：独立补卡｜**J-71**｜**J-73**｜其他角色单项漏配。
- 2026-12-02：**v511 · J-79 —— 陆·赫斯 e01/e11/e21/e31/变1 按原文补「附加【集谐·偏移】」**（起点 `814eec0`）。① **原文**（`1510.json`）：流金回潮 e01「…并为命中目标附加【集谐·偏移】，持续25秒」；斩杀日冕 e11/e21/e31「斩杀日冕造成的伤害为普攻伤害，并为命中目标附加【集谐·偏移】，持续25秒」；变奏 变1「…为命中目标附加【集谐·偏移】，并发出日髓碎刃」。② **改前**：`DATA_SKILLS_DB['陆·赫斯']` 带 `applyOffset` 的只有空中四段（空02~空05），五招全无 ⇒ 打了不挂偏移。③ **改动（纯数据）**：五招各加 `"applyOffset":"集谐·偏移"`，无规则/引擎改动。④ **数字**：官方轴（指纹对 v510 档）**78 行 ROW_DIFF / 3 条 CUM_DIFF，全在陆·赫斯**：链 0/1 累计 **247,500.964 → 280,996.824（+33,495.860 / +13.53%）**、链 3 **407,313.872 → 461,263.875**；代表行 `空11` 7,651.101 → 9,676.332、`a21` 3,825.551 → 4,590.661。来源 = 专武【白昼之脊】「附加偏移后普攻伤害加深20%」被点亮（非黄金 +110%）。⑤ **C89 改写**：旧断言「非黄金 e31→a21 应 ≈×1」已不成立 ⇒ 拆三段比值（z1 填充 1.000 / 非黄金 1.200 / 黄金 2.520 = 1.20×2.1），把武器项与黄金项分开（D395）。⑥ **反向自证**：现场摘 `skillDef(...).applyOffset` ⇒ 偏移 0 层、`e31→a21` 回 ×1.000，还原逐位。⑦ **卡网**：重锁 8 张陆·赫斯卡；**全库数字差通检 = 0**（只 buffIds/generatedAt 变）⇒ `baseline-run` **1173/1173**；★ **卡网 0 数字差 ≠ 无数字影响**（官方轴 78 行真差，D396）。⑧ **验收**：`verify-all --tag v511` ⇒ **8 通过 / 1 失败**（唯一失败 = `vs-archive` 真实数字差，全在陆·赫斯）；post 档 `_backup\v511\post\fp-archive-cd6fa15.json` ⇒ `v511-post` **9 通过 / 0 失败 · 37.7s**（`test-engine` **561 → 562**，+C565）。⑧b **两档 `test-engine`**：完全访问档 562 / exit 0；沙箱档子会话 `36b3d990db7c85a62d`（`workspace-write`）⇒ **`全部通过 (562 项)` / EXITCODE=0 / FAIL 0**（日志 268,062 B；**唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过**）。★ 该档跑在 **v511 快照（`c87cd46`）** 上（子会话自己按「C565 ② 白名单 9 条仍 PASS」反证读到的是 v511 数据），跑测期间 `data\角色-技能.js` 被**本任务的上游会话**写成了 v512 —— **v512 另有一支沙箱档在跑**（见 v512 条目）。⑨ 纪律 26 号 **§4.117 / D394~D397**；112 号 **§7.34**；报告 `_work\v511-陆赫斯集谐偏移.md`；**提交 `cd6fa15`**（70 files / +594 / −610，含卡网重锁）。⑩ **仍挂**：**J-79b**（空02/空03 剖解段是否该挂偏移：原文只写在裁断那半句，需拍板）｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v510 · J-78 结案 —— 秧秧·玄翎 固有【一生一器】的风息相依 → 风我同频 → 剑式流转·苍/羽附加 6 层**（起点 `f71ea47`）。① **原文五句**（`1610.json`）：「附近队伍中的角色对目标附加【虚湮效应】时…获得1层风息相依，获得间隔1秒，最多叠加6层」「叠加至6层时…移除全部风息相依，并获得风我同频」「拥有风我同频时…施放共鸣技能·剑式流转·苍/羽时，召唤释羽·玄翎，为目标附加6层【虚湮效应】」「拥有风我同频时，无法获得风息相依」「召唤后移除风我同频」。② **纯数据实现**（`data\机制-状态.js`）：`res.fengxi`(max 6)+`res.fengwo`(flag) + 三条规则（`after`+anyChr+`effAny:虚湮`+`icd:1`+`if:"!res.fengwo"`+gain 1｜`after`+anyChr+`res.fengxi>=6`+`set:{fengxi:0,fengwo:true}`｜`pre`+`skills:[e01,e11]`+`if:"res.fengwo"`+`target:{虚湮,add:6,effect:true}`+`set:{fengwo:false}`）。③ **两条可复用纪律**：**D390**「叠到 N 转状态」必须同档两条规则按数组顺序（`if` 在 `gain` 之前求值，写一起永远差一拍；拆档会推迟到下一事件）；**D392**「施放时附加」用 `pre`（本击 deep + defPerStack 都吃），与 v509 的「命中目标时」用 `beforeHit` 是**两种原文两套落点**，不统一。④ **实测**：6 次附加 → fw=true；转化后再附加 → fengxi 仍 0；有 fw 时 e01（层数已过期）→ **6 层**并消耗 fw；仅 3 层风息时 e01 → **0 层**；**千咲 `target` 直挂驱动**（anyChr + v505 `_evAttach`）同样叠满；a01 不消耗。⑤ **基线**：`baseline-run` 1173/1173、`--vs-archive` **差异 0** —— **★ 性质 = 条件不达**（秧秧 9 张卡里没有「≥6 次附加」的轴），不是没改。⑥ **反向自证**：阈值 6→7 ⇒ 失败 1 项／561（只 C564）。⑦ **验收**：`verify-all --tag v510` ⇒ **9 通过 / 0 失败 / 1 跳过 · 38.1s**（`test-engine` **560 → 561**）；⑪ **两档 `test-engine`**：完全访问档 561 / exit 0；沙箱档子会话 `fb9e6d3d7536784c99`（`workspace-write`）⇒ **`全部通过 (561 项)` / FAIL 0**（日志 267,388 B；唯一跳过 = C454 CLI `EPERM spawnSync`，跳过≠通过）；post 档 `_backup\v510\post\fp-archive-12509f6.json` ⇒ `v510-post` **9 通过 / 0 失败 · 37.6s**。⑧ **证据缺口（D393，不近似）**：风息相依原文无持续时间 ⇒ **不衰减**；释羽·玄翎无伤害数值 ⇒ **不生成命中行**。⑨ 纪律 26 号 **§4.116 / D390~D393**；112 号 **§7.33**；报告 `_work\v510-秧秧风我同频.md`；**提交 `12509f6`**（2 files / +114 / −5）。⑩ **仍挂**：独立补卡｜**J-71**｜**J-73**｜其他角色单项漏配。
- 2026-12-02：**v509 · J-77 结案 —— 秧秧·玄翎 变奏【羽挟苍空】的 1 层虚湮 ＋ 解放【裁羽寂万音】的「至上限」**（起点 `b59e6f4`）。① **原文**：变奏「羽挟苍空造成伤害时，会为目标附加 **1 层**【虚湮效应】」；固有【一生一器】「施放共鸣解放裁羽寂万音**命中目标时**，附加【虚湮效应】**至目标可附加层数的上限**」。② **改动**：`变1` 加 `applyEffect:"虚湮效应", applyStacks:1`；`DATA_STATES` 新增 `on:"hit", phase:"beforeHit", when:{skill:"z51"}, target:{虚湮效应, add:99, effect:true}`（排最后 ⇒【恒守之誓】先跑）；`mlhy_p3a/p3b`、`ylhc_p5a/p5b` 的 `skills` 补 `变1`。③ **写法（★ 可复用）**：「至上限」= `add:99` 交给 `stackAdd` 按 `effectMaxStacks()` 夹住 —— **上限是动态的**（虚湮基础 3 + C3 的 `effcap_yyxl` +3 = 6），写死数字会漏；必须带 `effect:true`（记 `appliedEffects` + `_evAttach` + 吃上限）。④ **层数**：变1 **1 层**（改前 0）；z51@0链 **3 层**；变1(→上限6) 后 z51 **6 层**；先铺 2 层再 z51 → **3 层**（补满不叠加）。⑤ **数字**：变1 968.476784 → **1,076.336855**；z51@c0 17,666.703224 → **18,226.137893**；z51@c3 48,583.433866 → **50,121.879207**；官方轴累计 链0 21,160.993 → **22,244.521**、链3 52,077.723 → **54,140.262**、链6 71,595.183 → **74,308.251**。⑥ **时序口径（D388）**：规则排【恒守之誓】之后 ⇒ 本击 deep 不吃本击附加的层、防御区（defPerStack）吃 —— 实测 z51 从 0 层 17,666.703 → 18,226.138（+3.17% = 3 层 × 2% 虚湮无视防御），先铺 2 层再加到 3 层只 +1.05%。⑦ **红线**：`e01`（风我同频那一半）仍 **0 层**；上一批「变1 = 0 层」的红线按 D389 转正例。⑧ **卡网**：`baseline-gen` 只跑 1 次（9 张秧秧卡）+ **全库通检只有 8 文件有数值差、全是秧秧**；`baseline-run` **1173/1173**；两条预设 **1,089,427 / 2,298,013 一位未动**。⑨ **验收**：`verify-all --tag v509` ⇒ **8 通过 / 1 失败**（唯一失败 = `vs-archive` 8 行真实数字差，全在秧秧）；post 档 `_backup\v509\post\fp-archive-31575ed.json` ⇒ `v509-post` **9 通过 / 0 失败 / 0 跳过 · 38.4s**（`test-engine` **559 → 560**，+C563）。⑫ **两档 `test-engine`**：完全访问档 560 / exit 0；沙箱档子会话 `8b338b7a79aeb3022e`（`workspace-write`）⇒ **`全部通过 (560 项)` / EXITCODE=0 / FAIL 0**（日志 266,820 B；起跑前自证 HEAD `5ca3746` + C563 命中 4 处，跑后 html/机制-状态/角色-技能/增益-BUFFS 四文件 sha256 逐位未变；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过**）。⑩ 纪律 26 号 **§4.115 / D387~D389**；112 号 **§7.32**；报告 `_work\v509-秧秧变奏与解放.md`；**提交 `31575ed`**（73 files / +945 / −601，含卡网重锁）。⑪ **仍挂**：**风我同频**（共鸣技能 6 层）｜独立补卡｜**J-71**｜**J-73**。
- 2026-12-02：**v508 · J-76 结案 —— 秧秧·玄翎 普攻·苍剑式/羽剑式第 4 段（a04/a14）的 C3 额外 1 层【虚湮效应】**（起点 `69ac2bb`）。① **改动只有一行**：`DATA_STATES.秧秧·玄翎` 的 C3 规则 `when.skills` `["z21","z31"]` → `["z21","z31","a04","a14"]`（`phase:"afterEffects"` / `chainMin:3` / `target:{add:1}` 一字未动 ⇒ 时序口径继承 v507）。② **层数**：a04/a14 链 0 仍 **1 层**、链 3 **1 → 2 层**；重击 z21/z31 仍 2/3 层。**底数与链上追加分开验**（重击底数 2、普攻底数 1；只断言「链 3 比链 0 多 1」查不出 `applyStacks` 被改回，只断言底数查不出 C3 规则丢失）。③ **数字**（探针同轴，改前 `69ac2bb` → 改后）：a04@c3 **1,862.490258 → 2,053.029982**、a14@c3 **2,393.856331 → 2,638.756793**、链 0 一位未变、后续 a01 478.791333 → **527.773478**。④ **范围红线**：变1（变奏）链 0/链 3 层数都还是 0、伤害逐位相等（变奏/解放/风我同频留后续批）。⑤ **基线**：`baseline-run` **1173/1173 · 0 漂移**、指纹 `--vs-archive` **差异 0** —— **★ 性质 = 条件不达**（卡网无任何卡含 a04/z21/z31）。⑥ **反向自证**：`when.skills` 缩回两支 ⇒ 失败 1 项／559（C562 a04 链 3 层数 1）；还原后无 `REV` 残留。⑦ **验收**：`verify-all --tag v508` ⇒ **9 通过 / 0 失败 / 0 跳过 · 38.1s**（`test-engine` 仍 559，C562 断言面扩大、项数不变）。⑨ **两档 `test-engine`**：完全访问档 559 / exit 0；沙箱档子会话 `e0e28ea7a0be9dcb25`（`workspace-write`）⇒ **`全部通过 (559 项)` / FAIL 0**（日志 266,370 B；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过**）。⑧ 纪律 26 号 **§4.114 / D385~D386**；112 号 **§7.31**；报告 `_work\v508-秧秧普攻C3.md`；**提交 `ea3701a`**（2 files / +23 / −13）。⑨ **仍挂**：变奏【羽挟苍空】附加｜解放【裁羽寂万音】至上限｜**风我同频** 6 层｜**J-71**｜**J-73**。
- 2026-12-02：**v507 · J-75 结案 —— 秧秧·玄翎 重击·苍剑式 / 羽剑式（z21/z31）的【虚湮效应】层数 1 → 2，C3 再 +1 → 3**（起点 `9d28df5`）。① **原文**（`1610.json`）：共鸣回路「重击·苍剑式/羽剑式会为命中的目标附加 **2 层**」＋ mingzuo C3「普攻第4段、重击·苍/羽**额外**附加 **1 层**」⇒ 链 0 = 2、链 3 = 3（改前一律 1）。② **改动**：`data\角色-技能.js` `z21`/`z31` 的 `applyStacks` 2；`data\机制-状态.js` 加一条 `phase:"afterEffects" + chainMin:3 + when.skills:[z21,z31] + target:{虚湮效应,add:1,effect:true}` —— **位置 = 紧跟 `TL.applyEffects`、命中之前**（写 pre 会早于技能字段那 2 层、写 after 会晚于命中，两种都会让本击的 `beforeHit` deep 与虚湮 defPerStack 读错层数）。**`applyStacks` 只能常数**，链上追加必须走 `target` 原语。③ **数字**（探针同轴 `zXX@1 → a01@3`，改前 → 改后）：z21@c0 **4,835.695395 → 5,330.405133**、z21@c3 **7,463.790718 → 9,007.057745**、z31@c0 **2,329.673241 → 2,568.007534**、z31@c3 **3,595.800003 → 4,339.293462**；后续 a01 478.791333 → **527.773478**（deep 10%→20%）。④ **范围红线**：普攻 `a04` 链 0/链 3 层数都还是 1、伤害链间逐位相等（C3 的普攻那一半留后续批）。⑤ **基线**：`baseline-run` **1173/1173 · 0 漂移**、指纹 `--vs-archive`（`_backup\v506\post\fp-archive-1d4c7d5.json`）**差异 0** —— **★ 性质 = 条件不达**（卡网无任何卡含 z21/z31，`秧秧·玄翎@c*` 只有 e12/z51/变1），**不是没改**。⑥ **反向自证**：REV1 `applyStacks` 2→1 ⇒ 失败 1 项/559（C562 链 0 层数 1）；REV2 C3 规则 `chainMin` 3→4 ⇒ 失败 2 项（C562 + **C477 链门族回扫**）；还原后两个数据文件 sha256 逐位相同。⑦ **验收**：`verify-all --tag v507`（`--vs-archive` v506 post）⇒ **9 通过 / 0 失败 / 0 跳过 · 37.6s**（`test-engine` **558 → 559**，+C562）；还原后复跑 `v507b` 同 9/9。⑨ **两档 `test-engine`**：完全访问档 559 / exit 0；沙箱档子会话 `1590a9273f89c84a34`（`workspace-write`）⇒ **`全部通过 (559 项)` / 退出 0 / FAIL 0**（日志 266,168 B；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过**）。⑧ 纪律 26 号 **§4.113 / D382~D384**；112 号 **§7.30**；报告 `_work\v507-秧秧虚湮层数.md`；**提交 `6c98d20`**（3 files / +84 / −1）。⑨ **仍挂**：普攻 a04/a14 的 C3 +1｜变奏/解放/风我同频的层数｜**J-71**｜**J-73**。
- 2026-12-02：**v506 · J-74 结案 —— 穗穗 变1（泠泠漱玉声）/ e11（醒春潮）补「附加 1 次【霜渐效应】」**（起点 `ecb7da3`）。① **原文核对**（`_scripts\_appfeng-cache\1110.json`）：变1 自带「为命中的目标附加1次【霜渐效应】」；**醒春潮（e11）**「施放时…进入濯雨时，造成冷凝伤害，为命中的目标附加1次【霜渐效应】」；**濯雨时（e21）三段原文没有这句** ⇒ 派单写的「共鸣技能·濯雨时（e21）」逐字核后应落 **e11**，`e21` **不落**（C561 ④ 红线：只放 e21 必须 0 条霜渐；要改挂 e21 是一行改动，但按原文不应挂）。② **改动**：`data\角色-技能.js` 的 `变1`/`e11` 各加 `applyEffect:"霜渐效应", applyStacks:1`（`a14` 既有不动）；`data\增益-BUFFS.js` 的 `xlls_p5a_穗穗`/`ylhc_p5c` 触发面 `["a14"]` → `["a14","e11","变1"]`（原文「角色为敌人**添加【霜渐效应】时**」）。③ **数字（官方轴 `穗穗@c0`）**：整轴效应伤害 **395.687 → 2,152.214（+1,756.527）**；链 3/6：`e31` 686.784476 → **703.183342**、`e41` 704.251751 → **721.067696**、`变1` 6,027.567943 → **6,171.492679（+143.924736；链6 7,466.815303 → 7,610.740039）**、`延1` 账本 +`ss_c2_cdm`；累计链3 **128,564.624813 → 128,741.764359（+177.139546 / +0.138%）**、链6 190,289.463119 → 190,466.602665。**≤1 链只有效应伤害变**（C2 `chainMin:2`）。④ **基线**：`baseline-run` **1173/1173 · 0 漂移**；两条预设 **1,089,427 / 2,298,013 一位未动**。⑤ **卡网重锁**：`baseline-gen` **只跑 1 次**（`--relock=pending`）⇒ 穗穗 10 张卡重锁；**通检**全 69 个卡文件数值差 ⇒ 只有 9 文件（穗穗 8 张真机制 + 赞妮 4 个 `expectRange` 端点）。⑥ **假漂移修复**：`comp/赞妮/z13/afterSelf-c0/c6` 卡面人工区间被 spec 旧值覆盖（`[1.6,1.95]`/`[2.8,3.5]` 都不含真值 2.000930519/4.589122691）⇒ **spec 与卡面同批回填 `[1.9,2.1]`/`[4.4,4.8]`**。⑦ **验收**：`verify-all --tag v506` ⇒ **8 通过 / 1 失败**（唯一失败 = `vs-archive` 对 v505 档的 8 行真实数字差：全部在穗穗，结构上不可登记）；拍 post 档 `_backup\v506\post\fp-archive-1d4c7d5.json` ⇒ `verify-all --tag v506-post` **9 通过 / 0 失败 / 0 跳过 · 36.9s**（`test-engine` **557 → 558**，+C561）。⑨ **两档 `test-engine`**：完全访问档 558 项 / exit 0；沙箱档子会话 `f009e8a741db21d233`（`workspace-write`）⇒ **`全部通过 (558 项)` / EXITCODE=0 / FAIL 0**（日志 265,656 B / 568 行；跑后 html `C1270223…041B0C` / 1,035,869 B 逐位未变；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过**）。⑧ 纪律 26 号 **§4.112 / D379~D381**；报告 `_work\v506-穗穗霜渐附加.md`；112 号 **§7.29**；**提交 `1d4c7d5`**（74 files / +5,386 / −6,070）。⑨ **仍挂**：濯雨时（e21）按原文不挂｜**翾舞**（渌水盈盈）不在本批｜**J-71**｜**J-73**。
- 2026-12-02：**v505 · J-72 结案 —— `target`/`targets` 的「实际附加」对「附加后」触发可见**（千咲【虚湮效应】→ 秧秧·玄翎【羽誓】；起点 `a437b69`）。① **根因（v504 的另一半）**：v504 补的是「技能**声明**要附加什么」（声明式 `say`），本条是「**已经真写进目标状态**」——千咲的虚湮写在规则 ② 的 `target:{name:"虚湮效应", add:1, effect:true}` 里，技能字段**没有** `applyEffect` ⇒ `when.effAny` 读不到 ⇒ 羽誓修前**一层不叠**。② **改法**：`_applyTargetStep` 在 `add>0` 时 push 进 `_evAttach`（**每事件**记账，`Mech.attachClear()` 在 `runSimulation` 每个事件开头清零，export 出了 `attachClear`）；`when.effAny`/`when.applied` 各加一处读取（与 v504 `_declSayNames` **并列**，一管声明一管实际，不合并）；数据侧秧秧·玄翎羽誓规则 `phase:"pre"` → `"after"`（`preAny` 按队伍顺序遍历 ⇒ 留在 pre 会把结果挂在队伍排序上；`stackStep` 在命中之前跑完 ⇒ 改档不进数字）。③ **红线**：`_evAttach` **按事件清空**、只记 `add>0` ⇒ 「目标已有层数」不算附加、清层/负增量不算；ICD 由千咲自己的规则消费，记账点在其后 ⇒ 层数跟 ICD 走（C0 2 层 / C4 3 层），不是每击一次。④ **数字**：千咲+秧秧轴，z21 命中 **4,835.695 → 6,173.565**（C0，羽誓 2 层）、**8,066.093**（C4，3 层）、无千咲 **4,835.695 一位不变**（0 层）；t=5.6 目标 3 层虚湮（deep 1.30）但羽誓窗过期 ⇒ 不吃。⑤ **基线**：两条预设 **1,089,427 / 2,298,013 一位未动**（★ 按磁盘 `BASELINE.plan_zanfei`；**2,339,258 是 v503 之前的旧值，勿沿用**）、卡网 1173/1173 漂移 0、指纹 `--vs-archive`（`_backup\\v504\\post\\fp-archive-5cd9f74.json`）差异 0 = **条件不达**（预设队无「千咲+秧秧·玄翎」）。⑥ **反向自证**：`if (false && add > 0)` ⇒ **失败 1 项／557**（只 C560，**C559 仍绿** = 两半独立），还原后无删行/无 REV 残留。⑦ **验收**：`verify-all --tag v505` ⇒ **9 通过 / 0 失败 / 1 跳过 · 33.3s**（`test-engine` **556 → 557**，+C560；跳过 = `test-engine@sandbox` 需独立受限令牌，**跳过≠通过**）。⑨ **两档 `test-engine` 串行**：完全访问档 557 项 / exit 0；沙箱档子会话 `86c9a8c1be74ec79f1`（`workspace-write`）⇒ **`全部通过 (557 项)` / EXIT=0 / FAIL 0**（起跑前自证 `5b5f293` + C560 命中 12 处、跑后 html `C1270223…041B0C` / 1,035,869 B 逐位未变；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，跳过≠通过**）。⑩ **提交后复验**：拍 `_backup\v505\post\fp-archive-5b5f293.json` ⇒ `verify-all --tag v505-post` **9 通过 / 0 失败 / 0 跳过 · 37.6s**；提交 `5b5f293`（6 files / +132 / −7，显式路径 `git add`）。⑧ 纪律 26 号 **§4.111 / D376~D378**；报告 `_work\\v505-target附加触发.md`；112 号 **§7.28**；**J-71 / J-73 仍挂**（不扩到此批）。
- 2026-12-02：**v504 声明式附加对「附加后」类触发可见**（二阶链路首批，起点 `0e085ed`）。① **根因**：`TL.applyEffects` 的附加清单有四个来源（`applyEffect`/`applyEffectAlt`、`eff`、`CHARS[].effects`、声明式 `on:"effects"`+`say`），而 `when.effAny`/`when.applied` 只读前三个 ⇒ 菲比（z11/e11 各 1、z21 5、r1 8）、漂泊者-衍射（e11 2、r1 6）、洛瑟菈（胶卷 2 次）这类「写在 `DATA_STATES` 里」的附加，对穗穗 C2（`when.effAny` → 触发者爆伤+50%/30s）**结构性不成立**（修前实测 `ss_c2_cdm` 一条不出）。② **改法（html +62/−3）**：新增 `_declSayNames(mapx,ev2,sd,t)` —— 复用 `Mech.effects` 那一份规则、同一个 `_match`、同一个 `if` env（判据同源），只认 `on:"effects"`+`say`、**跳过 `rule.anyChr`**（洛瑟菈胶卷那条「除洛瑟菈以外」归 `Mech.effectsAny`）、`_inDeclSay` 递归护栏；`when.effAny`/`when.applied` 两处各补一次收集，其余口径一字未动；新增 `_ST_MAP`（WeakMap：状态对象→队伍表，`initTeam` 挂一次）供 `_match` 反查——**不给 `_match` 的 12 个调用点（8 个阶段函数）补参数**，漏传一处就是「同一份声明在不同阶段读不同答案」。③ **判据红线（不许越）**：`sd.effect`（「此次伤害**同时视为**【X效应】伤害」，赞妮 e11/e12/延1、卡提希娅 空01）**不是附加**，混进来会让「只是被视为该效应伤害」的技能凭空点亮附加类触发。④ **数字**：穗穗 2 链 + 菲比 z11 → 菲比 a01 **1,279.245674 → 1,484.297026（+205.051／+16.03%）**、`ss_c2_cdm` 归属 `forChr=菲比`；光主 e11 同形；赞妮 e11/z13 **仍不触发**（红线守住）。⑤ **★ 两条预设基线 1,089,427 / 2,298,013 一位未动**（账本口径 = `test-engine.mjs` 的 `BASELINE.plan_zanfei`；**本行初稿误写 2,339,258 —— 那是 v503 之前的旧值**，按磁盘与 C453 实测更正）；卡网 **1173/1173 漂移 0**；指纹 `--vs-archive`（`_backup\v504\pre\fp-archive-0e085ed.json`，在干净 worktree `0e085ed` 现拍）**差异 0** —— 0 漂移的性质 = **条件不达**（全库无「穗穗≥2链 + 声明的附加者」卡；两条预设队都没有穗穗），**不是「没改」**。⑥ **反向自证两档（都打在引擎上，非数据）**：REV1 `_mapD=null` ⇒ 失败 1 项／556；REV2 塞回 `sd.effect` ⇒ 失败 1 项／556（赞妮两条红线 + 源码判据同时红）；还原 `html 111F0A0F…D097F8E7／1,033,548 B` 逐位相同。⑦ **验收**：`verify-all --tag v504` ⇒ **9 通过 / 0 失败 / 0 跳过 · 31.8s**（指纹 4023/差 0、`baseline-run` 1173/1173 + 闸0 ✓ + 闸2 17/17、`test-engine` **556 项**、schema H=0 W 75、⑥⑦ 0、rb 0、踩点 0、domtest 9/9）；**首跑 9 道全红是 `spawnSync EPERM`**（受限令牌，属环境不属代码），用户常设授权「允许工作区外执行命令」后复跑全绿。⑧ **两档 `test-engine` 串行**：完全访问档 556 项 / exit 0 / FAIL 0；沙箱档子会话 `ffe1f85cb279f81d18`（`workspace-write`）⇒ **`全部通过 (556 项)` / TE_EXIT=0 / FAIL 0**，起跑前自证 html sha256 与「工作树已修态」，跑后复查 html 逐位未变；**唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`（跳过≠通过，函数级三条拒绝路径照旧硬判）**；提交后拍 post 档 `_backup\v504\post\fp-archive-5cd9f74.json` ⇒ `verify-all --tag v504-post` **9 通过 / 0 失败 · 31.9s**；提交 `5cd9f74`（5 files / +156 / −3）。⑧ **登记**：**J-71** 卡级成对轴待出（`穗穗@c0 × 菲比`，需跑 `baseline-gen`）｜**J-72** `target:{name,add}` 即时附加仍不进 `effAny`（千咲加虚湮 ⇒ 秧秧·玄翎【羽誓】不叠层，同族第二半）｜**J-73** `skillEffectNames`（`onAny` 侧）是否与 `_match` 统一，静态条目面需先量、等排批。纪律 26 号 **§4.110 / D370~D372**；报告 `_work\v504-声明式附加触发.md`；112 号 **§7.27**。

- 2026-12-02：修正赞妮 CHARS 级 `effects:["光噪效应"]` 误配置 + 补漂泊者-衍射光噪附加（v503）。① 赞妮：删除 `data/角色-面板.js` zan.effects:["光噪效应"]（原导致 21 个技能全部附加 1 层光噪→自转化→虚高 26,987 效应伤害+21 余烬+105 焰光）。② 光主：补 `data/机制-状态.js` DATA_STATES 规则——e11(旋音)+2层、r1(回响奏鸣)+6层（1501.json 原文「附加2层/6层【光噪效应】」）。基线 plan_zanfei：2,339,258→2,020,937（仅修赞妮）→2,298,013（补光主后，净−41,245）。归因：赞妮 −318,321（焰光/余烬损失叠乘）+ 光主 +277,076（e11+2、r1+6 → 7条效应结算 18,858）。verify-all 6/3（fp/schema/audit/rb/phase/domtest ✅，vs-archive/baseline/test ❌=基线口）。光主 e12（回声）Wu 2026-12-02 拍板确认**不附加光噪**（v503 存疑已校正）。微光已补（v503b）：e11 `target:{name:"微光",add:1,max:1,dur:9}` + `settleMod:{effect:"光噪效应",noDecay:true}, if:"target.微光>0"`（心·电磁模态同原语）；功能探针：连续 e11 tick 层数 [2,4,6,8] 单调不减（阻衰减正确，不阻 dur:3 超时）。微光不影响 plan_zanfei 基线（赞妮 effectConvert 立即清零光噪）；verify-all 9/9 全绿（C442 hash 562040/df6f426c）。
- 2026-11-27：赞妮焰光编辑批基于 eadeba3 开工，实际池、实扣与额外倍率独立，沿用原版结算。
- 2026-11-27：赞妮焰光编辑验收，释放前支持手填0并按100/150点上限裁剪，重斩三式独立调实扣。赞菲光第32步手填10、请求扣40，经光噪+5后实扣15，第35步直伤222728.36→139166.38。Vue 44/44，原版九闸9/9、4023行归档零差，离线构建通过，保持右栏关闭。
- 2026-11-28：UI v2 局域网同步开工。手机可直接打开单文件成品，数据存各自浏览器；新增 ui-v2/server 服务托管成品并提供 /api/workspace 存档接口，两端共用 ui-v2/.workspace/workspace.json。
- 2026-11-28：UI v2 局域网同步验收。存档按版本递增、坏档与超2MiB拒收、并发写串行化；载入另一端编辑不回推。Vue 49/49，原版九闸9/9，接口实测 index 2,004,145 B、往返与拒收符合预期。
- 2026-11-30：UI v2 保存反馈批。新增四态保存状态（未保存/保存中/已保存时刻/失败附原因）+ 手动保存按钮；localStorage 写失败与不可用不再静默；远端载入失败进入 offline 并暂停上传，PUT 带 baseVersion，另一端先写返回 409 不覆盖，坏档改 400。实测 409/400 与版本递增，Vue 56/56。
- 2026-11-30：乘区中文名批。原版 ZONE_LABEL 经 factory zones() 暴露，UI 只补 effect/multType/skillBoostMult/resBoost/utility/effCap/effectSettle/effectSettleOnce/harmMult/er/fixDmg，并把 def→无视防御%、res→抗性穿透；界面统一「中文（原字段）」，行检查器系数后标原字段。测试断言 DATA_ZONES.all 全覆盖。
- 2026-11-30：移动端排轴批。手机卡片改两行：步号+角色技能+直伤、秒数输入+命中数+操作按钮；秒数就地可编辑，操作按钮右移，行高 108→84，输入与按钮 36px；行检查器本行设置去掉 desktop 限制，手机可编辑；AxisTimeInput 加 inputmode=decimal。
- 2026-11-30：手机真机反馈秒数空白，Vue 渲染复现 AxisTimeInput 未解析；补 RotationView 导入后手机与桌面均渲染实际数值。手机底栏隐藏重复的四个快捷技能，保留全部技能与追加；桌面不变。Vue 58/58，原版九闸 9/9，已构建；未做真机复验。
- 2026-11-30：核对用户"两条自建轴消失"。服务端 ui-v2/.workspace/workspace.json（v8）实存 1 条「01赞菲光冒烟轴」68 行，history 7 版均只有该 1 条，未见第二条；消失的可能是 file:// 或不同 origin 的浏览器本地存档，需同路径同方式打开才可见。

- 2026-11-27：Buff 三色首批，Vue 观测原版乘区读取及附加效应。赞妮第13步无视防御使直伤6648.73→6932.44，光噪加深使即时结算484.51→726.77。Vue 40/40、原版九闸9/9、离线构建通过。其他效应旁路仍待确认。

- 2026-11-27：尘微之声生成规则分享批开工。确认量按技能保存，离线 HTML 嵌入规则数据，浏览器本地保存与仓库源码独立。
- 2026-11-27：生成规则分享批验收。按动作确认生成量、上限裁剪、跨方案生效和撤销恢复未知。Vue 39/39、原版九闸9/9、4023行零差，DOM 确认和嵌入 HTML 启动通过。

- 2026-11-27：尘微之声资源首批开工。原文上限100、旋音超过50扣50、回声为后续独立技能；常规回复量未知。Vue 事件账本独立记录排轴补足与消耗。
- 2026-11-27：尘微之声首批验收。第18步 e11 自动 0→51→1，e12/a11/a12 继承1且不重复扣；手填80、消耗10后余70。原版伤害仍按选定技能计算，常规回复量未知。Vue 37/37、九闸9/9、4023行零差、DOM独立控件提交通过。

- 2026-11-27：Vue 实用反馈首批基于 `15bada7` 开工。接入技能分支，收紧 Buff 候选并区分本行生效记录和手填覆盖，展示余烬账本快照。核对光主六链计算与窗口。
- 2026-11-27：赞菲光预设光主为 0 链。第 18 步 e11 在 6 链正常触发时抗性系数 0.90→1.00，逐击和窗口均记长路归鸣，整轴保留窗口 4.44–43.19 秒。5 链或禁用全部对应技能的 Buff 触发时无该窗口。仅屏蔽第 18 步该条目，直伤回到开启时的 90%。计算规则沿用原版。Vue 测试 35/35，原版九闸 9/9，归档 4023 行零差，成品 DOM 通过技能分组、队伍候选、余烬及窗口到命中交互检查。

- 2026-11-26：菲比光噪行归因基于 `3d5ee31` 开工。由 UI v2 桥接读取实际附加与即时转化事件，以原版事件轴行号归属。
- 2026-11-26：菲比光噪归因验收。赞菲光第 2 步光噪 0→1→0，即时结算 484.51，赞妮获 1 层烈阳余烬、5 点焰光。同刻第 1 步无附加记录。关闭第 2 步附加后该行记录消失，直伤仍为 7883.784168060006。Vue 31/31，原版九闸 9/9、4023 行归档零差，离线成品 DOM 原位重算通过。

- 2026-11-26：赞妮 z13 行检查器基于 `9729044` 开工。UI v2 桥接从原版切片的实际结算点读取焰光和倍率贡献，原版 HTML 与数据保留为计算对照。
- 2026-11-26：赞妮 z13 行检查器验收。赞菲光第 35 步动作开始 110，光噪转化 +5；自动 / 消耗 0 / 资源 20 / 资源 20 加消耗 10 分别实扣 40 / 0 / 0 / 10，资源列倍率贡献 0 / 0 / 199 / 199，实扣倍率贡献 398 / 0 / 0 / 99.5 个百分点。六链回补与扣除分开，手填倍率覆盖消耗加算但仍扣焰光。原版 HTML 和 data 对照 `9729044` 无差，Vue 29/29、原版九闸 9/9、4023 行归档零差、离线成品原位重算冒烟通过。

- 2026-11-26：今汐 e42 行检查器基于 `351c051` 开工。接入原版韶光命中账本和轴行定位，编辑仍走本行设置与整轴重算。
- 2026-11-26：今汐 e42 行检查器验收。今折守第 47 步自动扣 37，手填 20 实扣 20，两档均扣至 0 后获得 1。27 笔累计来源有 7 笔带原版轴行归属。完整 `resAuto.trace` 尚缺命中和事件引用，现从 `hits[].shg` 与 `hits[].shgSpend` 读取已入账的获得与消耗。Vue 测试 27/27、原版九闸 9/9、4023 行归档零差，离线构建及成品 DOM 冒烟通过。两预设仍为 1,089,427 / 2,339,258。

- 2026-11-26：UI v2 节点 D 基于 `1018e97` 接入桌面整轴分析，累计、构成、逐击、按秒和 Buff 窗口共用计算快照。命中反查轴行并查看韶光和目标状态快照。Vue 25/25，原版九闸 9/9，归档 4023 行零差，离线构建和 DOM 冒烟通过。Wu 的界面设计纪律已写入 AGENTS。

- 2026-11-26：UI v2 节点 C 高级配装基于 `036530a` 接入桌面五槽、逐条档位和有效配装面板。导入轴卡保留原配置，编辑随方案保存，可恢复来源配装。Vue 22/22、原版九道闸 9/9、归档指纹 4023 行零差、离线构建及成品 DOM 冒烟通过。预设仍为 1,089,427 / 2,339,258。

- 2026-11-26：UI v2 节点 C 第二批接续 `2a32a76`，桌面行检查器支持倍率、次数、资源与消耗、前置、满足、行内条件及 Buff 三态，沿用原版计算口径。Vue 20/20，原版九道闸全通过，预设 1,089,427 / 2,339,258。离线成品通过 DOM 冒烟，目标浏览器目视未执行。高级配装另批。

- 2026-11-26：UI v2 Step 2 开工，基于 `3d6d8b4` 在 `ui-v2` 接入响应式框架、总览与队伍配置，复用原版默认轴和计算桥接，验收两条预设基线。

- 2026-11-26：UI v2 Step 2 验收，Edge 实测 1024 px 配置栏与吸顶总览、393×852 半屏配置抽屉，横向溢出均为 0。桥接对拍 4/4，原版回归 9/9，预设基线 1,089,427 / 2,339,258。

- 2026-11-26：UI v2 Step 3 开工。基于 `ff62286` 实现桌面轴表、窄屏卡片、共享轴编辑状态与超过 50 行的虚拟滚动。

- 2026-11-26：UI v2 Step 3 验收通过。Edge 1024×852 桌面表格、393×852 手机卡片均零横向溢出。50 步全量渲染，51 步虚拟渲染且可滚动到末步。桥接测试 5/5，原版回归 9/9，两条基线为 1,089,427 / 2,339,258。

- 2026-11-26：UI v2 Step 4 开工，基于 `5bb9b3a` 接入快捷追加技能和逐击乘区、Buff 查阅。

- 2026-11-26：UI v2 Step 4 验收。Edge 桌面数字键和窄屏按钮均可连续追加，轴行抽屉显示原版乘区与 Buff。桥接测试 6/6，原版回归 9/9，预设基线 1,089,427 / 2,339,258。

- 2026-11-26：UI v2 Step 5 开工，基于 `46e85a3` 对齐存量轴卡导入与原版回放，验收最终离线单文件。

- 2026-11-26：UI v2 Step 5 验收。351 张存量轴卡、3,002 条命中完成原版回放对照，UI 测试 8/8，原版回归 9/9。最终单文件在 Edge 桌面和窄屏离线运行，资源请求及横向溢出均为 0。

- 2026-11-26：UI v2 节点 A 开工，基于 `6a07ed2` 加入自建方案、本地恢复和离线文件往返。

- 2026-11-26：UI v2 节点 A 验收。命名方案、自动保存、独立工作区的文件往返与基准轴卡导入通过。成品 DOM 验证恢复 49 行及总伤 1,376,198。UI 测试 11/11，原版验收 9/9。

- 2026-11-26：UI v2 节点 B 开工，基于 `23afd75` 增加精确排轴、桌面行检查器和键盘定位。

- 2026-11-26：UI v2 节点 B 验收。精确编辑、进战与段落复制对照原版一致，方案可恢复。成品独立 DOM 验证虚拟列表阈值、键盘编辑及新增行定位。Vue 测试 13/13，原版验收 9/9。

- 2026-11-26：UI v2 节点 C 首批开工，基于 `77b35ec` 接入目标、暴击口径、全轴条件及轴级输入，并将 Wu 的编程要求写入 AGENTS.md。

- 2026-11-26：UI v2 节点 C 首批验收。桌面目标与计算口径面板经独立 DOM 验证可提交、恢复默认并随方案重载。Vue 测试 16/16，原版九道闸 9/9，双预设显示基线为 1,089,427 / 2,339,258。编程与维护纪律已写入 AGENTS.md。


- 2026-12-03：**v571 · J-73 套装 `onEffect` 批 3 —— 清宵 C4 `qing_c4_atk` 改成「本事件真附加 + 受益 = 附加者本人」**（派单 23:44，承接 v570 `75ea2ee`）。① **原文**（`_appfeng-cache\1413.json` mingzuo[3]「红尘杳渺且偕行」）：「**队伍中的角色**附加【集谐·偏移】**后，该角色**攻击提升20%，持续8秒。」⇒ 触发 = 本事件真附加（跨角色）、受益 = **附加者本人**。② **旧写法错在哪**：`chr:"qing" + team:true + onEffect` —— `canApplyEffect(清宵)` 恒真 ⇒ 她每一击都开窗（滞后一拍、永不闭合），`team:true` 又把 +20% 攻击**发给全队**（v568 §4.2 判为受益面错）。③ **落地**：数据 `qing_c4_atk_{chr}`（`chr:"*"` + `chainOf:"清宵"` + `chain:4` + `realAttach:true` + **新原语 `forCaster:true`**，去 `team`）；引擎 3 点：`Engine.Buff.benefitOf` 增 `forCaster` 分支（窗的 `instOf` 必须 == 受益者，缺则 off = fail-closed）、`TL.triggerBuffs`/`TL.lateTrig` 实例化 `|| b.forCaster`（无模板也记施放者）。④ **行为**：清宵自己 `a01@1` **同拍吃** ×1.063779（3984.296→4238.433）；队友附加（达妮娅 `a04@1`）窗 **`qing_c4_atk_达妮娅@1-9`**、达妮娅 ×1.090075/×1.081288，**赞妮一位不变 3040.582（不发全队）**；`@12` 回落基线（不靠旧附加续时）；链 3 / 没附加 ⇒ 窗空；两人各附加 ⇒ 两条窗并存各吃各的。⑤ **漂移 6 卡全归因**：`case/清宵/{r1,延1,z11,z01,a9}` c4~c6 **仅账本改名** `qing_c4_atk`→`qing_c4_atk_清宵`（数字 0 处）；`comp/清宵~赞妮/z13/withMate-c4` **-5,375.812**（71,124.516→**65,748.704**）、ratio 1.550527→**1.433333**，人工区间改口 `[1.40,1.47]`（= (1+0.65+0.5)/(1+0.5)，只剩 `qing_lock`）⇒ `--relock=verified --chars=清宵,赞妮`（oldValues 2 处 / history 第 10 条）。⑥ **顺带修掉一处测试隔离泄漏**（被本批照出来）：C386 把 `陆·赫斯/爱弥斯/莫宁/清宵/达妮娅` 的 `ECHO_CONFIG[*].chain` 设 6 **只设不还** ⇒ 其后全部测试按「清宵 6 链」跑（老条目 `chr:"qing"` 看不见，`chr:"*"` 之后直接污染 C565 ④ 专武 1.200→1.394）。补 `oc5` 用完即还原，C565 回 1.200。⑦ **测试**：新增 **C614（八组）**；C612①（`realAttach` 全库 = 4 条）/ C514①（通配+chain 2→3）/ C568⑤（模板 id + 实名）改口；**611 项**。⑧ **真机反向**：REV-A 摘 `forCaster` ⇒ **1 红**（窗变 `达妮娅@1-9, 赞妮@4-20` = 全队受益）；REV-B 摘 `realAttach` ⇒ **2 红**（窗 `@12-20`/`@4-20` = 旧附加续时）；`B8B1CFD4…/278,782` 逐位还原。⑨ **验收**：verify-all（`v571b` + `--vs-archive _backup\v571\post\fp-archive-v571.json`）**9/9 · 32.3s**｜指纹 4023 差 0｜baseline **1173/1173 · 闸0 ✓ · 闸2 17/17**｜schema H=0（W 75）｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9｜改前 vs v570 存档 18 行 `ROW_DIFF` 全是清宵链 6 的 buffIds 改名、数字 0 处。⑩ **仍挂**：`lbk_c5_skl`（声明腿）｜`ch__4_elem_31` 枚举/触发收窄｜`mlhy`/`lyjs` 主语裁决｜`qing_4c_trig`/`qing_set5`/`qing_set5c`（清宵另三条 `onEffect` 受益面复核，本批未动）｜`forCaster` 遇 `by:` 声明附加是否改判「声明者」⇒ 待 Wu 裁。**两档串行**：完全访问 **611/exit 0**；受限令牌 `84077309231c0ea50b` ⇒ **`全部通过 (611 项)` / `exitcode=0` / FAIL 0 / PASS 611**（日志 255,725 B / 622 行；五件跑前=跑后逐位相同；唯一跳过 = C454 CLI 子判据 `EPERM`，跳过≠通过）。**提交 `66667fc`（fix）＋ `aa3e974`（docs）**；提交后 `v571c` **9/9 · 32.7s**；报告 `_work\v571-清宵C4-附加者本人.md`；112 号 **§7.92**。
- 2026-12-04：**v585 · J-112 高天共奏之曲 p5 后半落地 —— 协同暴击→队伍攻击+20%/4s，期望按概率折算、本击不吃自己新开的窗**（派单 21:10，承接 v584 三问；Wu 拍板「期望模式按概率折算」+「触发那一击从后续命中开始吃」+「在队近似/默认开/98 号」＝ v584 建议 A2+B2+C2）。① **原文**（`声骸-套装.js:25` p5 分号后）「协同攻击**命中**敌人且**暴击**时，队伍中登场角色攻击力提升20%，持续4秒。」② **落地**：引擎 3 处 —— `TL.triggerBuffs` 给 `ev.auto` 守卫开**白名单例外**（只放 `sd.coop` 的 auto 事件、只驱动 `onCoopHit` 条目；反向 `onCoopHit` 只认协同命中）＋ 新算式 `Engine.Damage.probWinP(b,opts)`（`P = 1 − Π(1 − p_i)`，p_i = 窗期内**更早事件**的协同命中当拍暴击率；`crit` 模式 p≡1 ⇒ P=1，不分叉）＋ `zoneValOf` 按 P 折算、主循环 `P<=0 ⇒ 当作没这条`（否则零值条目写进 buffIds，全库每张卡多一条 id）、`hit()` 回传 `critRate`、`isActive` 加 `approxGate`。③ **数据**：`gtgzzq_p5b`（chr:"*"+fromSet+wear+team+zone atk 0.20+dur 4+onCoopHit+probWin{dur:4}+approxGate:"gtgzzq_p5b_onfield"）+ 98 号 §31 近似项（默认开）；`a11` 的 type/castTypes/backstage/coop 一字未动。④ **实测**：c0 **208,009.461 → 222,921.227（+14,911.766 / +7.17%）**，**首只墨鹤 t=2.6 4135.256 一位不动**（本击不吃自己新开的窗）、t=2.8 起 +357.729/…/+399.833；**P 逐行对齐 14/14**（C626 ③，分数行 13 ⇒ 期望非必给）；各链 c0 +7.17% / c1 +7.19% / c3 +6.39% / c6 +5.75%；**预设 1,091,341 / 2,291,162 一位不动**。⑤ **测试 622 → 623**：+C626（七件）；改口 C434（33 项/15 接线）、C504（通配 30 / wear 清单 +gtgzzq_p5b）、C624（只守 p5a，本项内 p5b `value` 压 0、finally 内联复原 —— `const` 在 try 里 finally 看不到）。⑥ **零漂移**：指纹 4023 差 0、vs-archive（v583 档）差 0 ⇒ 新存档 `_backup\v585\post\fp-archive-v585.json`。⑦ **反向四发**（各红 C626 的 1 项）：摘 onCoopHit｜摘 probWin（必给）｜value 0.20→0.25｜让触发本击把自己算进窗。⑧ **验收（两档串行完成）**：**完全访问档** test-engine **623/exit 0**（C454 CLI 子判据真跑，三条 `退出码=2`）、baseline-run **1173/1173**（闸0 ✓ 闸1b 三处逐字 闸2 17/17）、verify-all --tag v585-post --vs-archive …v585.json ⇒ **9 通过/0 失败/0 跳过·35.2s**；**受限令牌档**（子会话 `9455409adc64b1eabc`）test-engine **623/exit 0**（C454 CLI 子判据 EPERM 跳过、函数级仍硬判）、baseline-run **1173/1173/exit 0**、指纹 **4023 行差 0**、**5 件 sha256 跑前跑后全同**；闸面两档一致（schema H=0 W75 / ⑥⑦ 0 / 真分支 0 / 踩点 0 / domtest 9/9）。⑨ **边界**：规则侧 `buff:[…]` 白名单**不拷贝** `onCoopHit`/`probWin`/`approxGate`（与 onlyCoop/onlyCastTypes 同规格）；同族 coop 标注（坎特蕾拉 mq1/维里奈 r2/忌炎 长枪/锁暝 雷痕/心 飞阙/渊武 雷之楔）仍待核。报告 `_work\v585-高天共奏p5后半.md`、112 号 §7.106
- 2026-12-04：**v584 · J-112 高天共奏 p5 后半核查（只核不接）**（派单 20:42，承接 v583 `6080984`：「协同攻击命中敌人且暴击时，**队伍中登场角色**攻击力提升20%，持续4秒」）。① **触发面 = 新原语**：`TL.triggerBuffs`（html:8186）与 `TL.lateTrig`（html:8369）都对 `ev.auto` 提前返回，而墨鹤正是 `expandAuto` 生成的 auto 事件 ⇒ 现引擎没有「命中触发」这一类；可选「不开」或「白名单例外（数据 `onCoopHit:true` 才被 auto 驱动，全局守卫不动）」。② **暴击无事件**：术语约定 §4.8，`CRIT_MODE` 唯一读点 = `critExp`、`detail` 无 `crit` 布尔；全库「暴击时」0 条、「概率」0 条 ⇒ 无先例；可用 `P(active)=1−Π(1−p_i)`（p_i = 该协同命中当拍暴击率，crit 模式自动 p=1）。③ **受益人已裁决**：「队伍中登场角色」⇒ **按在队近似 + 开关默认开 + 98 号登记**（J-12，2026-11-23 Wu 判；先例 西格莉卡/绯雪/`yyxl_onfield`）——不是新取舍。④ **落区** `zone:"atk"` 0.20 / dur 4（不是增伤区）。⑤ **影响面**：只穿 gtgzzq 的卡 = 折枝 4 轴（官方推荐套）+ `case/折枝/a11`；**plan_jin/plan_zanfei 均 0**（预设给她配轻云）。⑥ **三档实测（c0/c1/c3/c6）**：上限（窗常驻）**+7.80/7.79/6.92/6.16%**｜档 C（只接 crit 口径，每发必暴）**+7.49/7.50/6.66/5.98%**｜档 B（expect 概率加权）**+7.34/7.35/6.53/5.88%** ⇒ **B 与 C 只差 ≈0.15pp**（协同≈1 发/秒、4s 窗几乎常驻；c0 覆盖 crit 93.5% vs 期望 91.5%，p=0.7790）。⑦ **待 Wu 裁三点**：A 是否开协同命中触发白名单｜B 只接 crit（档 C）还是两档同模型（档 B）｜C 开窗那次协同命中本身吃不吃（c0 首只 +400/4,843 ≈0.19%）。**推荐 A2+B2+C1**（`gtgzzq_p5b` + `DATA_APPROX.gtgzzq_p5b_expect` 默认开 + 98 号 + 折枝 5 卡重锁）。**本批零改动**。报告 `_work\v584-J112-高天共奏p5后半核查.md`、112 号 **§7.105**。
- 2026-12-04：**v583 · J-113 琼枝冰绡「在场」判据改按「这一拍真的谁在场」**（派单 20:22，Wu「折枝武器的普攻，折枝没吃到」；口径 = 证据明确且改动集中才落地、**不许因 coop 标签一律放行**）。① **根因**：武器两半挂 `scope:"onfield"/"backstage"`，引擎拿 `sd.backstage`（招式是不是协同）顶替「人在不在场」（v385 Q6）⇒ 墨鹤既是协同伤害、又是她**在场时**打出来的，两半全落空。② **证据**：轴行语义 = 该角色在场上做这个动作 ⇒ 手写行施放者 = 在场者；自动派生命中 = 上一行动行的角色；**延奏行之后 = 无人**（离场、下一位未登场）—— 不需要新造在场时钟。③ **落地**：buff 字段 `presence:"wearer"`（**只给武器 dyn 两半**）+ `Engine.Damage.hit` 的 scope 门改读 `chrSame(opts.onfieldChr, b.owner)`；没传 `onfieldChr` 的调用（补算/同奏延奏插入行）**退回旧口径**；**数据零改动**。两半互斥：在场 ⇒ 12%×层；离场（延奏后、回场前）⇒ 52%；**回场 52% 立刻失效**（旧口径会错给）。④ **实测四臂**：她在场 5 只墨鹤全带 on；队友触发 3 只两半都不带；延奏(3层)后 6 只全带 off 不带 on；回场 t=13 两半都不带、`e01@13` 后恢复 on；`dmgMult` 差 **=0.12**（1 层）/ **=0.16**（3层on→off）。⑤ **数字**：`折枝@c0` 202,068→**208,009（+2.94%）**｜c1 +2.97%｜c3 +3.06%｜c6 +3.29%｜**plan_jin 1,089,427→1,091,341（+1,914.644；逐行 5 行全是 a11；命中 71 不变）**｜**plan_zanfei 0**｜`case/折枝/a11` 0（单技能卡无「她行动」的行 ⇒ 无层数）。⑥ **指纹**：vs v582 存档 **21 行差异全是折枝 a11**（有意机制差）⇒ 重存档 `_backup\v583\post\fp-archive-v583.json`，`--vs-archive` 该档 **差异 0**。⑦ **测试 621→622**：+**C625**（直调门/她在场/队友触发/延奏后/回场/互斥）；**C277 改口**（原「墨鹤吃 12%=0」是旧口径化石 ⇒ 「7 只里恰好 1 只吃：与今汐入场同刻、轴序在前」）；**C290/C291** 三个派生 KPI +1,915（层数 41/37、窗口、池峰值一位没变）。⑧ **反向**：REV-A 摘 `presence` ⇒ **12 红**；REV-B 判据换「一律放行」⇒ **12 红**（C625 直调门变 [true,true,false,false]、④ false）。⑨ **验收**：`test-engine` **622/exit 0**｜`baseline-run` **1173/1173**（闸0 ✓ 闸1b 三处逐字 闸2 17·17）｜`verify-all --tag v583-post --vs-archive …v583.json` **9/0/0·45.7s**；**两档串行**：受限令牌档（子会话 `98fc8a2415a80a9cb2`）`test-engine` 622/exit 0（C454 CLI EPERM 跳过）、`baseline-run` 1173/1173/exit 0、指纹 4023 差 0、5 件 sha256 相同。⑩ **仍挂**：**同一时刻轴序**（今汐入场与墨鹤同刻 ⇒ 按轴序判她在场，C277 用「恰好 1 只」钉住，要改需 Wu 拍板）｜**J-112**（gtgzzq p5 后半）｜J-106 遗留（同族 coop 标注）｜`scope` 其余 30 条延奏类条目仍用 `sd.backstage`（语义不同）。报告 `_work\v583-琼枝冰绡在场判据.md`、112 号 **§7.104**。
- 2026-12-04：**v582 · J-111 高天共奏之曲 p5 前半「协同攻击伤害+80%」落地**（派单 20:03，承接 v581 §7.102；Wu 三条硬口径：只让原文证实的协同享受／不把后台自动泛化成协同／不当独立乘区乘 1.8）。① **判据**：技能字段 `coop:true`（只标原文逐字「协同攻击」且该技能自身造成该伤害的 —— 本批**只有折枝 `a11`**）+ buff 字段 `onlyCoop:true`（`Engine.Damage.hit` 主循环一行门，紧跟 `onlyTypes`）；**不用 `backstage`/`auto`**（语义分别是后台/不在场、自动派生命中）。② **落区**：`zone:"dmg"` 增伤区加算，实测逐行 `dmgMult` 差 = **+0.800000**、比值 **1.4255~1.4706**、**不是 ×1.8**。③ **范围**：`chr:"*"+fromSet:"gtgzzq"+wear:true` ⇒ 只有穿戴者本人吃。④ **数字**：`rotation/折枝@c0` 墨鹤 2,811.974→**4,135.256**（×1.470588）/ 3,258.427→**4,644.991**（×1.425532，普攻+18% 之后），其余 16 行**一位不动**；整轴 180,294.391→**202,068.083（+21,773.692/+12.08%）**；各链 c0 +12.08%／c1 +12.14%／c3 +12.33%／c6 **+13.35%**。⑤ **预设一位不动**（今折守 1,089,427／赞菲光 2,291,162；折枝在预设队穿 `qingyun`），指纹 4023 差 0 + `--vs-archive`（v580 档）差 0 = **构造性的 0**（AXES 跑默认配装）。⑥ **改动**：数据 2 处（`角色-技能.js` a11 `coop`；`增益-BUFFS.js` +`gtgzzq_p5a`）+ 引擎 **2 行**（主循环 `if (b.onlyCoop && !sd.coop) continue;` + `SKILLS` 拷贝 `coop`）；`a11` 的 type/castTypes/backstage **一字未改**；p5 后半**未接**。⑦ **测试 620→621**（+C624 四组；C504 通配 28→29、wear 15→16）；**反向三档**：REV-A 摘 onlyCoop ⇒ 非 a11 16 条也吃（3 红）｜REV-B 摘 coop ⇒ C624 红（整轴回 180,294.387）｜REV-C zone dmg→skill+普攻 ⇒ C624 红（数字同、形状挡住）；逐位还原 `BUFFS 1DAC87EB…`/`角色-技能 FCF193F0…`。⑧ **验收**：`test-engine` **621/exit 0**、`baseline-run` **1173/1173**（闸0 ✓ 闸1b 三处逐字 闸2 17·17）、`verify-all --tag v582` **9/0/0·44.3s**、schema H=0(W75)、⑥⑦ 0、真分支 0、踩点 0、domtest 9/9；重锁 5 张（case/折枝/a11 + 4 rotation）；**两档串行**：受限令牌档（子会话 `d91229f712a1dabe79`）`test-engine` 621/exit 0（C454 CLI 子判据 EPERM 跳过、函数级判据仍硬判）、`baseline-run` 1173/1173/exit 0、5 件 sha256 跑前跑后相同。⑨ **登记**：**J-112** = p5 后半（协同暴击→队伍攻击+20%4s，先定期望暴击口径）｜**J-113** = 琼枝冰绡「在场时普攻+12%×3」对墨鹤不生效（本人普攻实测吃到 ×1.070588/×1.141176，墨鹤 ×1.000000；根因 = 武器挂 `scope:"onfield"` 而引擎用 `sd.backstage` 代表不在场，v385 Q6 就近代口径）—— 只核未改，等 Wu 裁。报告 `_work\v582-gtgzzq协同80.md`、112 号 **§7.103 + §7.103 附**。
- 2026-12-04：**v581 · 折枝 `a11` 墨鹤（派生协同）分类口径核查（只查未改，待 Wu 裁）**（派单 19:40，承接 v580 `bd1f13a`；Wu 报「墨鹤属普攻/协同，但能吃到的 buff 与显示的技能类型像共鸣解放」）。① **三层口径实测都对**：`a11` `type:"普攻"`（原文「此次伤害为普攻伤害」）⇒ 吃普攻增伤（`zhe_e21_pugong` 普攻+18% 落在 16 发墨鹤：`e21@9` 后 2,879.212→3,258.427）；`castTypes:["共鸣解放"]` = **既有裁定**（10 号 §1.1「由某技能派生（召唤）→ 跟随父技能」）；`branch="共鸣解放"` = 原版 UI 分组标签（`html:11906`），不进乘区。② **施放类型不越界**：`TL.triggerBuffs` 首行 `if (ev.auto) return 0;`（`html:8169`）、`TL.lateTrig` 首行 `if (!ev || ev.auto || ev.skipBuffs) return 0;`（`html:8352`）⇒ 墨鹤（`auto:true`）不触发/不刷新任何窗；**鉴别实验**（穿 `lljdzx`，p5b=「施放共鸣解放时 +36%共鸣技能(5s)」）：`r1@0.2` 开窗后把伤害挪到 `t=8/20`，`a11@9/10/11/21/22/23` **一条都不带 p5b**；坎特蕾拉 `mq1`（同族 `type:普攻`/`cast:解放`/`backstage`/`summonedBy=a41`）同样不带。③ **实吃 5 条**（`rotation/折枝@c0`）：`gtgzzq_p2`/`st_zhe_pass2`/`wp:zhe:top:atk`/`zhe_huihao_atk`/`zhe_e21_pugong` ⇒ **无一条解放**。④ **真缺口 = 「协同」维度不存在**：只有 `backstage:true`（引擎当「后台」），`scope:"backstage"` **全库 0 消费方**；**`gtgzzq` p5（协同+80%；协同暴击→队伍攻击+20%4s）整条未建模**，而她默认配装正是这套 ⇒ 墨鹤 **16 发 = 49,076.899 / 180,294.391 = 27.22%** 的 5 件套加成一分没算（粗估 +21.8% 整轴）。⑤ **同类回扫**：`castTypes≠type` 的派生命中 4 条 —— 折枝 `a11`、坎特蕾拉 `a41`/`mq1`（同族，行为实测一致）、相里要 `延1`（`chase` 追伤）；`r1`/`r31`（`repeat`）、`空11`（`followUp`）cast=type 不同族。⑥ **同族风险（登记）**：规则层 `auto` 只是表达式变量，`when:{cast:"共鸣解放"}` 不带 `!auto` 时墨鹤会真触发 —— 现存 1 条 `liujin_p5b`（`机制-状态.js:1939`，带 `forChr`+`thisHit`，今天打不到折枝）；`增益-BUFFS.js` 的 4 条 `skill:"共鸣解放"` 全走 `triggerBuffs` 已被 `ev.auto` 挡。⑦ **本批零改动**（`data\*`/`test-engine`/`html` 未动），候选 A 只澄清口径／B 补协同维度+落地 gtgzzq p5（需重锁基线）／C 只补 gtgzzq p5 用 `onlySkills:["a11"]` 单点接 ⇒ 交 Wu 裁；报告 `_work\v581-折枝墨鹤-分类口径核查.md`、112 号 **§7.102**。
- 2026-12-04：**v580 · J-73 套装 `onEffect` 批 12 —— 秧秧·玄翎 `mlhy_p3a`/`mlhy_p3b`（命理崩毁之弦 p3）触发 = 她本人真的添加虚湮那一拍**（派单 02:15，承接 v579 `1b05f21`）。① **原文**「为敌人添加【虚湮效应】时，攻击提升20%、共鸣解放伤害提升30%，持续5秒。」② **她的四条附加通路**：技能字段 `applyEffect`（`a04`/`a14`/`变1` 1 层、`z21`/`z31` 2 层）｜规则 C3【追念暨云陵】`afterEffects` 追加 1 层｜规则【一生一器】`pre` 步「风我同频时 `e01`/`e11` 附加 **6 层**」｜同规则 `beforeHit` 步「`z51` 附加至上限」。③ **旧写法 = 声明腿**：`skills:["a04","a14","z21","z31","变1"]` ⇒ 施放即开窗（不看是否落层）、且看不见 ② 的 `e01`/`e11`。④ **落地 = 数据 2 字段、引擎 0 行**：`onEffect:"虚湮效应"` + **`realAttach:"owner"`**（v579 原语）+ **删 `skills`**；不用 `self`（千咲规则在秧秧命中上附加时 `by="千咲"`、`ev.chr="秧秧·玄翎"`，`self` 会错开窗）。⑤ **行为（同一支探针改前/改后）**：技能字段五条窗 `1-6` **逐位不变**（2780.530/714.792/654.043、`变1` 1746.388、`z21` 13446.727）；**附加被挡**（`skipEffects`）改前窗 `1-6`、`a04` **2501.892** ⇒ 改后**窗空、2289.261**；**队友附加**（目标 1→2→3 层）前后**窗都空**；**本人规则式附加**（风我同频 `e01@20` 6 层）改前窗 `1-16`、`e01` **890.700** ⇒ 改后窗 **`20-25`**、`e01` **973.430**；`z51` 前后窗都空、27059.136 不变（**边界登记**：`beforeHit` 档晚判已跑完 ⇒ `z51` 自己那拍开不了窗，要开需挪档/命中内晚判 ⇒ 交 Wu 裁）。⑥ **零漂移**：`baseline-run` **1173/1173**（verified/pending 漂移 0）、指纹 vs `_backup\v579\post\fp-archive-v579.json` **差异行 0（登记 0/未登记 0）硬失败 0** ⇒ 未重锁。⑦ **测试 619 → 620**（+**C623 七组**：形状/直调五格/正常路径/附加被挡/队友附加/规则式附加/`ylhc` 护栏；改口 **C513②③** 按触发面形态判 + 锚 `realAttach:"owner"`、**C612①** 12→14）。⑧ **验收（两档串行完成）**：**完全访问档** `test-engine` **620/exit 0** 且 **C454 的 CLI 子判据真跑**（缺 `--by`/缺 `--ref`/空话 ref 三条全 `退出码=2`）、`verify-all --tag v580 --vs-archive _backup\v580\post\fp-archive-v580.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 33.0s**（其中 `test-engine@sandbox` 的 SKIP 指「另一个受限令牌子会话」）；**受限令牌档**（本会话开工时的 `workspace-write`）`test-engine` **620/exit 0/FAIL 0**（唯一跳过 = C454 CLI 子判据 `EPERM`，已由完全访问档补齐）；闸面两档一致：指纹 4023 差 0｜vs-archive 差 0｜baseline 1173/1173（闸0 ✓ 闸2 17·17）｜schema H=0(W75)｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9；**新存档** `_backup\v580\post\fp-archive-v580.json`；提交 `bd1f13a`（未推送）。⑨ **反向**：REV-A 摘 `owner` 3 红｜REV-B `owner`→`true` 2 红（C623⑤ 窗 `12-17`）｜REV-C1 并存挂回 `skills` 2 红（形状挡住双判据）｜REV-C2 完全退回旧写法 3 红且**复现两处原错误**（`skipEffects` 窗 `1-6`/865.100；`e01` 500.423 不带）；四次跑完 `data\增益-BUFFS.js` SHA256 `F2E5C482…A9AC1` 逐位还原。⑩ **仍挂**：`z51` 那拍｜`ylhc_p5a/p5b`（同句式仍白名单）｜`lyjs` 主语｜`zhe_c6_atk`｜**折枝 `r1` 派生墨鹤协同「普攻/协同 vs 解放」显示与 Buff 归属（下一批候选，先复现）**。报告 `_work\v580-mlhy秧秧-真附加.md`、112 号 §7.101
- 2026-12-04：**v579 · J-73 套装 `onEffect` 批 11 —— `mlhy_p3a/b_千咲`（命理崩毁之弦 p3）触发 = 千咲自己添加虚湮那一拍**（派单 01:45，承接 `5fdfb3c`）。① **原文**「为敌人添加【虚湮效应】时，攻击提升20%、共鸣解放伤害提升30%，持续5秒。」② **千咲的附加路径（本批查清）** = `DATA_STATES.千咲.rules[1]`（`anyChr`，「拥有虚无绞痕的目标受到**角色**直接造成的伤害时，千咲为目标附加 1 层虚湮」，ICD 2s/C4 1s）⇒ **队友命中也能驱动**；她技能表 `applyEffect/applyOffset` **0 条**（v568 对她能否附加前后矛盾的根因）。③ **判据 = 声明者==千咲**：`"self"` 会漏队友驱动（少算）、`true` 会算进秧秧自己附加（多算）⇒ 新引擎变体 **`realAttach:"owner"`**（声明者==条目归属角色；by 空退化成施放者==归属角色）＋ `isActive` 两处归属门对 owner 放行队友事件 ＋ 规则步补 **`by:"千咲"`**（v541 `spec.by` 首次用于规则步）。④ **实测**：同拍吃 285.567→**310.607**；队友命中驱动窗 **1-13**（改前 1-6）、**赞妮不白吃**（3106.870/3141.109）；无绞痕/不穿套装 ⇒ 窗空。⑤ **漂移 8 卡全归因**（`case/千咲/{a01,e11,e21,r21,r31}`+`rotation/千咲`+`@c0.qxWin/qxNoWin`，同拍吃）⇒ `--relock --chars=千咲`；**其他角色 0 漂移**。⑥ **测试** +C622（六组，含 by/ev 四方格）；改口 C227（层数 3 vs 2）/C609（归属门锚）/C612①（10→12）+⑦（护栏换 `lyjs_p5a/b_漂泊者-气动` 5-26）；**619 项**。⑦ **验收**：`v579b --vs-archive _backup\v579\post\fp-archive-v579.json` 9/9·47.6s；baseline 1173/1173、pending 0。⑧ **反向**：A 摘 owner 2 红、B 摘 by 1 红、C owner 分支失效 1 红；三件逐位还原。⑨ **仍挂**：**秧秧·玄翎 `mlhy_p3a/b`（同族 skills 声明腿，未动 —— 建议下批按 v573 收）**、`lyjs` 待裁、`zhe_c6_atk`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、27 条老通配实例归属、forNext 收件人。报告 `_work\v579-mlhy千咲-规则附加.md`、112 号 §7.100
- 2026-12-04：**v578 · J-73 套装 `onEffect` 批 10 —— `qing_set5`/`qing_set5c`（清邪荡煞之心 p5）触发 = 穿戴者本人真附加**（派单 01:35，承接 `3f6c3bb`）。① **原文**「**角色**为敌人添加【集谐·偏移】**时**，自身暴击伤害提升20%，气动伤害提升30%，持续15秒。」② **触发人裁定 = 穿戴者本人**：同句式先例 `xjtdzl` p3（v483，wear:true+自身受益，注释原话「主语是穿戴者本人」）、`rdzfzg`/`mtyxzd`/`sxbazm`；⚠ 对照 `qing_c4_atk`（「队伍中的角色…该角色」跨角色，v571）与 `qing_4c_trig`（「自身…时」本人，v577）—— 三处主语不同不可互抄。③ **受益人 = 自身 = 清宵**（原样）；**刷新 = 每次真附加**。④ **旧写法** `canApplyEffect(清宵,集谐·偏移)` 恒真 ⇒ 每击开窗/续窗（声明≠附加）。⑤ **实测**：正常路径逐位不变（窗 25-40、z11 28959.749、a01 4399.049）；三击全 skipEffects（0 层）改前窗照开（27435.552/4181.274）→ 改后窗空（21889.482/**3377.734**）。⑥ **落地**：数据 2 字段 `realAttach:"self"`，引擎 0 行；零漂移。⑦ **测试** +C621（六组，含「队友附加不开窗」），改口 C612①（8→10）/C620③（7966.64→6363.887），**618 项**；`v578a`/`v578b` 9/9·32.6s/32.7s。⑧ **反向**：REV-A 摘 set5 realAttach 3 红、REV-B set5c 改 true 1 红（窗从 1 起），逐位还原。⑨ **仍挂**：`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、27 条老通配实例归属、forNext 收件人（J-47）、**其它「角色…时，自身…」类套装（xjtdzl/rdzfzg/mtyxzd/sxbazm/fylmzy）触发面是否同有声明腿 ⇒ 另批核**。报告 `_work\v578-qing_set5-set5c-本人附加.md`、112 号 §7.99
- 2026-12-04：**v577 · J-73 套装 `onEffect` 批 9 —— `qing_4c_trig`（天傀劫煞首位）触发收成「清宵本人真附加那一拍」**（派单 01:12，承接 v576 `f72c71b`）。① **原文**（`声骸-首位.js` `qing`）：「在首位装配该声骸技能时，自身气动伤害加成提升10.00%；**为目标附加【集谐·偏移】时**，自身气动伤害加成**额外**提升10.00%，持续15秒。」② **不是双算**（本批关闭 MEMORY 3443 行那条待核）：面板 `first.elem` = 前半句、本条 = 后半句。③ **三问**：触发=本人真附加那一拍；受益=自身（`chr:"qing"` 原样）；刷新=每次真附加。④ **旧写法错在触发**：`onEffect` 无 `realAttach` ⇒ `canApplyEffect(清宵,集谐·偏移)` 恒真 ⇒ 每一击都开窗/续窗。⑤ **实测**：三击全 `skipEffects`（0 层）改前窗照开、`a01` 8381.569（无 buff 7966.64）→ 改后窗空、7966.64；正常路径逐位不变（a01 10705.172、真实轴 cum 363,824.030）。⑥ **落地**：数据 1 字段 `realAttach:"self"`，引擎 0 行；零漂移。⑦ **测试** +C620（五组），改口 C612①（realAttach 清单 7→8），**617 项**；`v577a`/`v577b` 9/9·32.6s/32.5s。⑧ **反向**：REV-A 摘 realAttach 2 红、REV-B 改 true 1 红、REV-C 摘晚判族过滤 **12 红**（整族共用），逐位还原。⑨ **仍挂**：`qing_set5`/`qing_set5c`（同族另两条未动）、`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、27 条老通配实例归属、forNext 收件人（J-47）。报告 `_work\v577-qing_4c_trig-本人附加.md`、112 号 §7.98
- 2026-12-04：**v576 · J-73 套装 `onEffect` 批 8 —— `jyld_p5b`（镜影流电之瞬 p5 后半句）触发=穿戴者本人延奏、受益=下一个登场角色**（派单 00:59，承接 v575 `01083a7`）。① **原文**「施放延奏技能时为下一个登场角色提供导电伤害加成」。② **改前实测差异**：谁施放都算（没穿 jyld 的漂泊者-导电 `延1` ⇒ 窗 `1-16`、心/赞妮都吃）；受益面 = 在场一切（施放者 2488.059／下一位 694.889／第三位 3040.582 全带 `jyld_p5b`）。③ **落地**：`wear:true` + `forNext:true`（`nextChrMap` 唯一出处）+ id 模板 `jyld_p5b_{chr}`，`scope:"onfield"` 保留；引擎 0 行。④ **改后**：窗 `jyld_p5b_心@1-16`、`forChr=漂泊者-导电`、`instOf=心`，只有下一位那发带，施放者自己 `a01@5` 1731.689→**1607.405**，第三位不带；非穿戴者施放/没人穿 ⇒ 窗空；两人各施放 ⇒ 两窗各归各的。⑤ **零漂移**（0 穿戴者；baseline 1173/1173、pending 0、指纹差 0）。⑥ **测试** +C619（六组），改口 C30（forNext 34→35）/C504（wear 14→15），**616 项**。⑦ **验收** `v576a`/`v576b` 9/9·32.7s/32.9s；反向 A 摘 forNext 2 红 / B 摘 wear 2 红 / C 去 {chr} 2 红，逐位还原。⑧ **仍挂**：`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、`qing_4c_trig`/`qing_set5`/`qing_set5c`、27 条老通配实例归属、**forNext 收件人 = 下一名不同角色轴行（J-47）**。报告 `_work\v576-jyld_p5b-延奏下一位.md`、112 号 §7.97
- 2026-12-04：**v575 · J-73 套装 `onEffect` 批 7 —— 核对 `jyld_p5a` 的双穿戴者串窗：结论=已由 v474 实例归属 + `{chr}` 模板挡住，零代码/零数据改动**（派单 00:50，承接 Vue 交付 `41bfa3f`）。① **原文** `声骸-套装.js` `jyld` p5 前半句「施加【电磁效应】后**自身**导电伤害提升」。② **实测（两人都穿 jyld）**：base 心 1607.405／漂泊者 676.309；心开窗 ⇒ 心 1731.689、漂泊者 **676.309（==base）**；漂泊者开窗 ⇒ 漂泊者 732.049、心 **1607.405（==base）**；两窗并存 ⇒ 各自 == 自己的单窗臂 ⇒ **不白吃、不叠加**。③ **机制**：`{chr}` 模板（v472）各开各窗 ＋ 命中遍 `Engine.Buff.selfSetOwnedBy`（**v474** J-31）`instOf`==受益者。④ **v574 报告订正**：原写「两人都会吃到任一方的窗」**不成立**（只看 `selfSetOnly`、漏 v474），已改。⑤ **产出**：测试 C618（五组，臂间等式），数据/引擎 0 行；**615 项**；baseline 1173/1173、pending 0、指纹差 0；`v575a` 9/9·32.4s。⑥ **反向**：REV-A `selfSetOwnedBy` 恒 true ⇒ 8 红（含 C617/C618，另 C495/C498/C508/C509/C510/C519）；REV-B 去 `{chr}` ⇒ 5 红（C504/C513/C612/C617/C618）；逐位还原。⑦ **仍挂**：`jyld_p5b`（延奏，未碰）、`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、`qing_4c_trig`/`qing_set5`/`qing_set5c`、**无 `{chr}` 模板的 27 条老通配条目的实例归属**（v472 §8.1，另批）。报告 `_work\v575-jyld双穿戴者-核对.md`、112 号 §7.96
- 2026-12-04：**v574 · J-73 套装 `onEffect` 批 6 —— `jyld_p5a`（镜影流电之瞬 p5 前半句）触发改成「穿戴者本人真附加电磁」**（派单 00:34，承接 v573 `766150f`）。① **原文**（`声骸-套装.js` `jyld` p5）：「**施加【电磁效应】后自身导电伤害提升**；施放延奏技能时为下一个登场角色提供导电伤害加成。」② **旧写法** `chr:"*"`+`fromSet`+`onEffect`（无 `wear`）读整场单调集 ⇒ **队友施加也算**（漂泊者-导电 `e11@1` 后穿 jyld 的心 `a01@5` 白吃 +7.7%）、滞后一拍、永不闭合。③ **穿戴者裁定（三通路）**：卡网 panels 0 人／`DATA_ECHO_CONFIG` 0 人／`SET_BY_ELEM["导电"]="xmzs"` ⇒ **0 穿戴者**（v477 同结论）⇒ 结构性 0。④ **落地**：`wear:true` + `realAttach:"self"` + id 模板 `jyld_p5a_{chr}`，**引擎 0 行**；`jyld_p5b`（延1+onfield）未动。⑤ **行为**：本人 `z05@1` ⇒ 窗 `jyld_p5a_心@1-16`、同拍带、`a01@5` 1731.689 vs `@25` 1607.405；队友附加 ⇒ 窗空；模态门挡掉 ⇒ 空；没人穿 ⇒ 空；两人都穿 ⇒ 两窗各开各的。⑥ **零漂移**（baseline 1173/1173、pending 0、指纹差 0）。⑦ **测试** +C617（七组）；改口 C504（wear 清单 13→14）/C513（`keepWild` 模板名）/C612①（`realAttach` 6→7），**614 项**。⑧ **验收** `v574a`/`v574b` 9/9·42.2s/44.6s；反向 A 摘 `wear` 2 红 / C 去 `{chr}` 4 红，逐位还原。⑨ **仍挂**：`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`（待 Wu 裁）、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、`qing_4c_trig`/`qing_set5`/`qing_set5c`、`selfSetOnly` 双穿戴者互吃窗的近似。报告 `_work\v574-jyld_p5a-本人施加.md`、112 号 §7.95
- 2026-12-04：**v573 · J-73 套装 `onEffect` 批 5 —— 丽贝卡 C5 `lbk_c5_skl` 拆掉「技能声明腿」，改成「本事件真附加且声明者是她自己」（`realAttach:"self"`）**（派单 00:19，承接 v572 `bfd718d`）。① **原文**（`_appfeng-cache\1308.json` mingzuo[4]「边缘幻梦」）：「**丽贝卡**附加【骇破·偏移】**时**，自身普攻伤害加成提升20%，持续8秒。」② **旧写法** `skills:["z31","z41","r02","变01","变11"]` = **声明腿**（五条都写 `applyOffset:"骇破·偏移"`，但「声明」≠「真附加」）。③ **病根**：`z31` 带轴行 `skipEffects` ⇒ 目标 0 层偏移、窗仍 `1-9`、`a01@3` 1082.749（基线 969.962）= 凭空点亮 9.7%。④ **落地**：数据 `onEffect:"骇破·偏移"`+**`realAttach:"self"`**+去 `skills`；**引擎 0 行**（`self` 分支自 v569 就在，本批首用）。⑤ **行为**：正常附加仍 `1-9`（等价）、`skipEffects` ⇒ 窗空回基线、队友附加不开窗、链 4 不开窗、五条偏移技能逐个仍 `1-9`；赞妮只吃 C2 的 1.15。⑥ **零漂移**（baseline 1173/1173、pending 0、指纹差 0）。⑦ **测试**：+C616（七组；②③④ 用套件内**相对**判据，不写死绝对值）、C612① 清单 5→6，**613 项**。⑧ **验收** `v573a`/`v573b` 9/9·32.5s；反向 REV-A 退回白名单 2 红 / REV-B `chr` 通配 4 红，逐位还原。⑨ **仍挂**：`mlhy`/`lyjs` 主语裁决、`zhe_c6_atk`（折枝无附加光噪技能，与 `mlhy` 同族待 Wu 裁）、`jyld_p5`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、`qing_4c_trig`/`qing_set5`/`qing_set5c`。报告 `_work\v573-丽贝卡C5-拆声明腿.md`、112 号 §7.94
- 2026-12-04：**v572 · J-73 套装 `onEffect` 批 4 —— 卡提希娅 C4 `ch__4_elem_31` 改成「队伍中角色真附加**六种异常效应之一** ⇒ 全队全属性 +20%」**（派单 2026-12-04 00:03，承接 v571 `475335f`）。① **原文**（`_appfeng-cache\1409.json` mingzuo[3]「为拯救舍弃其身」）：「**队伍中的角色**为目标附加【虚湮/聚爆/光噪/电磁/霜渐/风蚀效应】**后，使队伍中所有角色全属性伤害加成提升20%**，持续20秒。」② **旧写法三处错**（v568 §0④）：`chr:"卡提希娅"` ⇒ 只认她自己（**欠触发**，达妮娅附加聚爆窗不开）；`onEffect:"*"` ⇒ 比六效应枚举宽（**偏移也算**）；读 `appliedEffects` 整场单调集 ⇒ 滞后一拍 + 永不闭合（20s 窗续到 45）。③ **落地**：数据 `chr:"*"`+`chainOf:"卡提希娅"`+`chain:4`+`realAttach:true`+`onEffect:[六种]`（`team:1`+`elemType:"ALL"` 维持）；引擎 3 处：**`onEffect` 认数组**（`realAttachHit` 的 `Array.isArray(_wantRaw)`）、新判据 `_effectSeen`（旧读法数组版，未打标记的条目照旧用）、`isActive` 两条分支改调它。④ **行为**：自己 `e01@1` 窗 `1-21`、**同拍吃** 6380.504→7012.237；队友达妮娅 `a04@1` 聚爆 ⇒ 窗 `1-21`、**赞妮 `a1@6` 3040.582→3371.080（全队吃）**、`@30` 回 3040.582；**偏移不算**（露西骇破 / 达妮娅集谐模态两臂窗空）；链 3 / 没附加 ⇒ 窗空。⑤ **漂移 7 卡全归因**：`case/卡提希娅/{z21,e01,变01}` c4~c6 +13.16/12.51/13.16%；`r1` c6 +7.09%；`rotation/卡提希娅` +2,007、`@c6.feng1/@c6.feng4` 各 +4,182；c0~c3 与其余角色一位未动 ⇒ `--relock=verified --chars=卡提希娅`。⑥ **测试**：+C615（七组）；改口 C141（语义重复签名补 `chainOf`+`onEffect`）、C612①（`realAttach` 清单 4→5）、C612⑦（护栏换 `mlhy_p3a/b_千咲` `5-11`）、C514①（通配+chain 3→4）；C612 `arm()` 补 `mode` 存取（**前序残留模态会让护栏臂静默失效** —— 本批被它坑过一次）。**612 项**。⑦ **验收**：`v572b` 9/9·32.5s、指纹 4023 行差 0、baseline 1173/1173、schema H=0(W75)、⑥⑦ 0、真分支 0、踩点 0、domtest 9/9；反向三次（摘 `realAttach` 3 红／`chr` 回本人 2 红／引擎退回 v571 2 红）逐位还原。⑧ **仍挂**：`lbk_c5_skl`、`mlhy`/`lyjs` 主语裁决、**`zhe_c6_atk`（折枝无附加光噪技能，只能靠队友开窗，与 `mlhy` 同族，待 Wu 裁）**、`jyld_p5`、`nybs_own_{chr}`/`yongzhu_p5b_{chr}`、`qing_4c_trig`/`qing_set5`/`qing_set5c`。报告 `_work\v572-卡提希娅C4-六异常效应.md`、112 号 §7.93
- 2026-12-03：**v570 · J-73 套装 `onEffect` 批 2 —— 丽贝卡 C2 `lbk_c2_deep` / 固有 `lbk_hb30` 改成「本事件真的附加了【骇破·偏移】」**（派单 23:15，承接 v569 `f2dded8`）。① **原文**（`_appfeng-cache\1308.json`）：C2「哦，原来是你啊！」第二句「**队伍中的角色**附加【骇破·偏移】**时**，全伤害加深15%，持续30秒。」；固有 skill[6]「该你了！」第二句「**队伍中的角色**附加【骇破·偏移】**时**，谐度破坏增幅提升30点，持续30秒。」⇒ 触发 = **本事件真附加**（跨角色）。② **受益面（核过、维持原样）**：`lbk_c2_deep` = **全队**（目标承伤面，`scope:"team"`）；`lbk_hb30` = **丽贝卡本人**（主语缺省，承前主语是她自己的面板 ＋ 谐度破坏增幅属个人面板 ⇒ `forChr`）。实测 68,956.890→87,763.315（×1.4/1.1）、赞妮一位不变。③ **病根**同 v568 §4.1：`canApplyEffect || appliedEffects.has(...)`（整场单调集）⇒ 滞后一拍（start=10）＋永不闭合（续到 70）；★ 骇破无 `offsetDur` ⇒ 目标 `until=10001`「一直有」，正是不能当触发的那一格。④ **落地**：数据 2 字段 `realAttach:true`，**引擎 0 行逻辑**（复用 v569 原语，仅改注释里的用户名单）。⑤ **行为**：`z31@1→@10/@40` 两条窗 `[10,70]`→**`[1,31]`**、t=1 同拍吃、`@40` 不带；跨角色（露西 e01@1）`@3` 带/`@40` 不带且**露西那击只有 `lbk_c2_deep`**；链 1 ⇒ `lbk_c2_deep` 空 / `lbk_hb30` 仍 `1-31`；纯普攻 ⇒ 空。⑥ **漂移 16 卡全归因**：`case/丽贝卡/{z31,z41,r02,变01}` c2~c6 **各 ×1.15**（c0/c1 只 `+[lbk_hb30]`）；`rotation/丽贝卡@c3` +4,048（235,866→239,914）、`@c6` +16,820（428,242→445,062）；`rotation/丽贝卡@c0/@c1`、`rotation/心@*`、`comp/心~丽贝卡/*` 只变账本 ⇒ `--relock=verified --chars=丽贝卡,心`。⑦ **测试**：新增 **C613（六组）**；C612 两处改口（①`realAttach` 条目 = 三条；⑦护栏换成仍未打标记的 `ch__4_elem_31` 的 `5-45`）；C514 的 `lbk_c2_deep` 臂补 `evAttach`。**610 项**。⑧ **真机反向**：REV-A 摘 `realAttach` ⇒ 3 红（C613 窗回 `10-70`）；REV-B 摘晚判族过滤 ⇒ 4 红；`82BDD695…/277,329`、`BC0333B2…/1,128,891` 逐位还原。⑨ **验收**：verify-all（`v570b` + `--vs-archive _backup\v570\post\fp-archive-v570.json`）**9/9 · 31.6s**｜指纹 4023 差 0｜baseline **1173/1173 · 闸0 ✓ · 闸2 17/17**｜schema H=0（W 75）｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9｜改前 vs v569 存档 13 行 + 2 累计逐条归因。⑩ **仍挂**：`lbk_c5_skl`（声明腿，v563 同族）｜`qing_c4_atk` 受益面｜`ch__4_elem_31` 枚举/触发收窄｜`mlhy`/`lyjs` 主语裁决。**两档串行**：完全访问 610/exit 0；受限令牌 `176d2cd5dfa170d161` ⇒ **`全部通过 (610 项)` / `EXIT=0` / FAIL 0**（五件跑前=跑后逐位相同；唯一跳过 = C454 CLI `EPERM`）。**提交 `d8b03f5`**（17 files / +918 / −173）；报告 `_work\v570-丽贝卡onEffect真附加.md`；112 号 **§7.91**。
- 2026-12-03：**v569 · J-73 套装 `onEffect` 批 1 —— 露西 C4（`lx_c4_elem`）改成「本事件真的附加了【骇破·偏移】」**（派单 23:02；数据 **1 字段** `realAttach:true` ＋ 引擎 **3 点**：新判定 `Engine.Buff.realAttachHit`（只读 `ctx.evAttach`）/ `isActive` 早判短路（早判无 `evAttach` ⇒ 恒 false）/ `TL.lateTrig` 族过滤扩到 `onEffect && realAttach`；**其余 12 条 `onEffect` 一字未动**）。① **原文**（appfeng 1511 露西 C4）："队伍中的角色附加【骇破·偏移】后，使队伍中的角色全属性伤害加成提升20%，持续20秒" ⇒ 触发=本事件真附加（跨角色），受益=全队。② **病根**（v568 §4.1 实测）：`appliedEffects` 是整场单调集 ⇒ ① 滞后一拍（施加那一击吃不到，`start=12`）② 永不闭合（20s 窗被后续每击续到 45）。③ **行为**：主臂 `e01@1→@5/@25` 窗 `[12,45]`→**`[1,21]`**、t=1 **同拍吃**；旧记录臂 `z31@1→@10/@30` ⇒ `@10` 带 / `@30` 不带；跨角色臂（丽贝卡施加）`@3` 带 / `@30` 不带；链 3、纯普攻 ⇒ 空。④ **不外溢（护栏）**：`lbk_c2_deep`/`lbk_hb30` 仍 `[10,70]`、`mlhy` 仍 `[3,13]`（C612⑦ + 探针双证）。⑤ **漂移（全部归因）**：`case/露西/z31` c4/c5/c6 **+7.61%**（22906.070→24649.302；c6 45812.141→49298.605）、`rotation/露西@c6` **+257/+0.02%**（仅第 7 行 `e21` 2821.818→3078.463）⇒ `--relock=verified` 留痕（oldValues 13 处 / history 第 10 条）；方向与 D278 一致。⑥ **测试**：新增 **C612（七条）**；**C514** 增 `evAttach` 参数 + "无真实附加账 ⇒ off" 反向臂（③ 仍要求真附加 + owner 链数，**不是放宽**）；**608 → 609**。⑦ **真机反向**：REV-A 摘早判短路 ⇒ **2 红**（C612 窗回 `1-45`、C514 反向臂）；REV-B 摘晚判族过滤 ⇒ **2 红**（窗空）；两次 `77D17B77…/1,128,602` 逐位还原。⑧ **验收**：verify-all **9/9（31.7s，`v569b`）**｜指纹 **4023 行差 0**｜`vs-archive` **差 0**（改后重拍 `_backup\v569\post\fp-archive-v569.json` tag v569）｜baseline **1173/1173 · 闸0 ✓ · 闸2 17/17**｜schema H=0（W 75）｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9。⑨ **两档串行**：完全访问 **609/exit 0**；受限令牌子会话 `cad57d359f617c829b` ⇒ **`全部通过 (609 项)`** / `EXIT=0` / FAIL 0 / PASS 609（日志 253,899 B / 620 行，五件跑前=跑后逐位相同；唯一跳过 = C454 CLI 子判据 EPERM，跳过≠通过）。⑩ **提交三笔**：`1f0d122`（fix，8 files / +354 / −115）＋ `ac29836`（docs，两档回执）＋ `a51dad6`（chore，`_scripts\baseline\report\manual-checklist.md` 自动刷新：时间戳/引擎 `2512e37`/`case-露西-z31` c6 22906.070→49298.605 = 本批重锁值，无其它角色变化）；提交后 `--tag v569c` **9/9 · 31.6s**，未推送远程。⑪ **边界**：`qing_c4_atk` 受益面 / `ch__4_elem_31` 枚举与触发收窄 / `mlhy`·`lyjs` 主语裁决 / 千咲那处矛盾（派单点名**留其批次**）均未动；`ui-v2/**` 与 `dist` 0 字节。报告 `_work\v569-露西C4-真附加.md`；112 号 **§7.90**；备份 `_backup\data历史\*.bak-v569-pre`。
- 2026-12-03：**v567 · J-73 武器偏移批 —— 四把武器的「附加【X·偏移】后」改成「本事件真的附加了」**（派单 22:38「继续机制组」；承接 v566 `d37cbc8`，起点 HEAD `823f70e`；引擎 **2 处**、数据 **0**、只重锁 1 张卡）。① **原文（appfeng 逐字）**：白昼之脊 21040056「**每次为敌方怪物附加【集谐·偏移】后**，普攻伤害加深40%…6s」｜蜃影 21030056「**每次为敌方怪物附加【骇破·偏移】后**，重击伤害加深60%…14s」｜碎骨 21030066「**施放变奏技能时**…；**附加【骇破·偏移】时**，自身普攻+24%、队伍攻击+48%/30s」｜永远的启明星 21020076「**附加震谐·偏移或聚爆效应时**…8s」——无一条写「目标身上有…时」。② **两条病腿**：声明腿（`skillEffectNames` **含偏移名** ⇒ 被 `attachIcd`/`skipEffects`/链门模态门挡掉照样开窗；单技能卡 `case/爱弥斯/z02` 全场无附加也挂 `wp:爱弥斯:1`）＋「目标身上偏移没过期」（`骇破·偏移` 无 `offsetDur` 回落 1e4=永久 ⇒ 窗永不闭合）。③ **落地**：`offset:` 并入 `effect:` 的真实账腿（`ctx.evAttach`）、通用声明腿整条删除、`TL.lateTrig` 族过滤加 `offset:`；`on`/`dur`/`onlyTypes`/`team` 与原文逐条一致 ⇒ 数据一行未改。④ **实测**：露西·蜃影 `[1,19]→[1,15]`、陆·赫斯·白昼 `[1,11]→[1,7]`、丽贝卡·碎骨 `[1,19]→[1,15]`/队伍攻击 `[1,35]→[1,31]`、爱弥斯·启明星（震谐）`[1,13]→[1,9]`；他人附加 `[]`、`skipEffects` 不刷新（对照 `[1,17]`）、仅声明不开、附加那一拍自吃。⑤ **测试 607→608（+C611 六组）**；**三条改口**：C214（`onOn`/`onSelf` true→false、新增 `onReal`）、C609⑥（`[1,11]→[1,9]`）、C199（武器钉成中性只量 C1 倍率）。⑥ **反向**：REV-A 退旧口径 4 红、REV-B `lateTrig` 去 `offset:` 7 红（含 C89/C455/C462/C512/C514/C565），两次 `987CE2DB…/1,126,177` 逐位还原。⑦ **重锁**：仅 `case/爱弥斯/z02` c0 `12287.699→11058.929`、c1 `27841.749→25057.574`（各 −10.00% = 启明星 `res+10%`），`buffIds` 出 `wp:爱弥斯:1`；`--relock=verified` 留痕 oldValues 9 处 + history 追加。⑧ **数字**：baseline **1173/1173·闸0 ✓·闸2 17/17**、KPI **1089427/2291162** 未动、指纹 **4023 行差 0**、`vs-archive` **差 0**（新存档 `_backup\v567\post\fp-archive-v567.json`）。⑨ **验收**：verify-all **9/9·31.6s**｜608 项｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜phase-fields 0｜domtest 9/9。⑩ **登记**：套装 `onEffect` 13 条＝通用账本批、碎骨「同名效果不可叠加」、`骇破·偏移` 缺 `offsetDur`（112 号 §7.88）。报告 `_work\v567-武器偏移触发归属.md`。

- 2026-12-03：**v566 · J-73 案例 A 结案 —— 永远的启明星「附加聚爆效应时」= 本事件真实附加（晚判 pass 接上环境补层）**（派单 22:11；引擎 **4 处**：`Mech.attachOf()` 只读快照 / `_trigHit` 的 `effect:` 只认真实附加（`ctx.evAttach`，声明腿收窄为 `kind !== "effect"`）/ 新 **晚判 pass `TL.lateTrig`**（`Mech.afterEffects` 之后、主伤害之前，合并 `attachOf()`＋`appliedNow`）/ 开窗唯一出处 **`_openStaticWin`**（早判·晚判共用）；数据 0）。① **缺口**：环境补层 `Mech.floor` 跑在 `TL.triggerBuffs` 之后、且 `nowActive` 快照更早 ⇒ 早判读不到本拍 `_evAttach`（案例 A 窗 `[]`）；而 v565 的声明腿在「本拍根本没附加」时仍开窗（`attachIcd`/`skipEffects`/链门拦下也声明）⇒ 虚开（C610⑦ 改前 `[5,13]`）。② **行为**：主臂 `a01@1` 窗 `[]`→**`[1,9]`**、当拍 dmg ×**1.333333**（1.2/0.9，热熔抗 −30%）；声明路径 `a03@1` 窗/伤害**逐位不变**；他人附加 `[]`；ICD 第二发不刷新（层数停 2）；`skipEffects` 且无真实附加 `[]`（对照 `[5,13]`）；三态关行 `[]`；旧拍不残留。③ **测试**：**C610**（九组）＋ **C609⑤ 改口**（护栏臂按事实 `[1,9]`，不是放宽），**606 → 607**。④ **真机反向**：放开声明腿 ⇒ 1 红；调用点 `if (false)` ⇒ 2 红（C609+C610）；还原 `03882778…8FB3BEC8 / 1,124,653` 逐位相同。⑤ **零漂移**：baseline 1173/1173·闸0 ✓·闸2 17/17、闸1b 1089427/2291162、指纹 4023 差 0、vs-archive 差 0 ⇒ 无需重锁；性质 = **D205「闸绿≠闸看见」**（现存卡没有一局落在「聚爆 × 0 层 × 本行命中」），由 C610 守。⑥ **验收**：verify-all **9/9（31.5s）**；schema H=0（W 75）；⑥0⑦0；真分支 0；domtest 9/9。⑦ **边界**：未碰 `ui-v2/**`（Vue 会话在用）；队友事件里的补层不开持有者的窗；晚判只补直伤读取面。报告 `_work\v566-永远的启明星聚爆触发归属闭合.md`；⑧ **两档串行**：完全访问 607/exit 0；受限令牌子会话 `a13ef446573f9ccbbd` ⇒ `全部通过 (607 项)`/`EXIT=0`/FAIL 0/PASS 607（五件跑前=跑后逐位相同；唯一跳过 = C454 CLI 子判据 EPERM，跳过≠通过）。⑨ **提交 `999a9f0`**（4 files / +292 / −37）；提交后 `--tag v566b` 9/9·31.6s；未推送远程。112 号 **§7.87**。
- 2026-12-03：**v565 · J-73 案例 B 结案 —— 永远的启明星「附加聚爆效应时」不再读整场单调集**（派单 21:44；引擎 **1 处 / 4 行**（删读法）＋ C609；数据 0；读取侧只此一条）。① **缺口**：`onAny:["offset:震谐·偏移","effect:聚爆效应"]` 的 `effect:` 分支读 `appliedEffects`（`new Set()`，从开场累计到结束）⇒ 它回答「这场战斗里**有人曾经**附加过聚爆」，被当成「**这一击**附加了聚爆」（跨事件 + 跨目标双重虚开）：爱弥斯（聚爆）`a03@1` 真附加后，`a01@3`/`a01@5` **什么也没附加**（目标层数 2 / until 16 都不动），武器窗仍一路刷新 **`[1,13]`**（v563 §3 案例 B 原轴）。② **原文**（`_scripts/_weapon_new15.json` · 永远的启明星 S5）：「附加震谐·偏移或聚爆效应时，共鸣解放伤害无视目标（64%）防御，…（30%）热熔抗性，持续 8 秒」——**没有**「队伍中的角色」（对照秧秧·玄翎 C6 逐字有）⇒ 触发者 = 穿戴者自己。③ **落地**：删掉该读法，`effect:` 只认「本技能**声明**会附加该效应」（`skillEffectNames`）；**不加第二道归属门** —— `Engine.Buff.isActive` 既有 `if (!chrSame(b.chr, ev.chr)) return 归属不符` 已保证「施放者 = 穿戴者」，队友附加结构上进不来。④ **行为**：主臂 **`[1,13]` → `[1,9]`**；对照 `a03@8` ⇒ `[8,16]`（声明照样开窗，收紧没收错）；他人附加（达妮娅聚爆、爱弥斯持武）⇒ `[]`；**案例 A 改前 `[3,11]`（晚一拍 + 永不闭合）→ 改后 `[]`（欠账，正确应为 `[1,9]`）**；`offset:` 震谐臂 `[1,11]` 未动。⑤ **为什么不能顺手修案例 A**：单事件顺序 = `TL.triggerBuffs`（`_trigHit` 唯一调用点，:9680）→ … → `Mech.attachClear()`（:9801）→ `Mech.floor`（:9807）→ `Mech.pre` → `TL.applyEffects`（:10052）⇒ 规则求值时 `_evAttach` 还是**上一拍**的账（读它比单调集更糟：只差一拍）；只提前 clear 而不动 floor 等于没有这条腿。关闭要么挪 floor（连带 `effCap` 快照/`effDetail` 顺序/`onEffect` 族提前一拍 = 通用账本批），要么加**晚判 pass**（新原语）⇒ 登记。⑥ **C609 六组**：①形状（数据 reso[5] 两条 `on` 都含 `effect:聚爆效应` / `_trigHit` 无 `appliedEffects.has(nm)` / `isActive` 归属门仍在）②主臂 `[1,9]` 且 t=3/5 层数·until 不动 ③对照 `[8,16]` ④他人附加护栏 `[]`（目标确实 2 层）⑤案例 A 护栏 `[]` ⑥offset 护栏 `[1,11]`。⑦ **真机反向**：REV-A 恢复旧读法 ⇒ **C609 唯一红**（② `[[1,13]]`、⑤ `[[3,11]]`，与 v563 实测逐字一致）｜REV-B 拆 `isActive` 归属门 ⇒ ④ `[[3,13]]` ＋全库 **92 项**红 ⇒ 那道门承重、④ 不是空判据；两次二进制还原 `sha256 FD02A817…/1,116,253` 逐位相同。⑧ **数字 = 零漂移**：`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**、指纹 **4023 行 / 差 0**、`vs-archive` **差 0**、KPI **1,089,427 / 2,291,162** 未动（无现存卡用「爱弥斯=聚爆」⇒ 机制由 C609 守，D205 同型）；无需重锁。⑨ **验收**：verify-all **9/9（31.6s）**｜test-engine **606 项**（605 → +C609）｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜phase-fields 0｜domtest 9/9；**两档串行**：完全访问 606/exit 0 ＋ 受限令牌子会话 `543e10d50155aadc3a`（`workspace-write`，**最终字节** `D81A22AD…/2,631,828`）⇒ `全部通过 (606 项)` / `EXIT=0` / `FAIL ` 0 / `PASS ` 606（日志 250,469 B / 610 行，五件跑前=跑后逐位相同；唯一跳过 = C454 CLI 子判据 `EPERM`，跳过 ≠ 通过）；首轮 `a2355cf2b109c2a105` 跑在注释修订前字节（`2A293426…`）同样 606/exit 0，故重跑一轮以免「两档不是同一份字节」。⑩ **环境坑（记一条）**：Python `open(..., "w")` 改这份 html/mjs 会把 **LF 全转 CRLF**（`git diff` 从 +131/−4 变 +34543/−34416，已按字节还原）；CRLF 还会让 C452 的「剥注释行」判据（`.*$`）误报 1 处。⑪ **登记（本批不做）**：J-73 案例 A 仍挂；`offset:` 4 条（白昼之脊/蜃影/碎骨×2）同型虚开 = 武器偏移批（C609⑥ 钉现状）；`onEffect` 具名 12 + 通配 1 仍读「能力 OR 单调集」（J-33 同族）；`effect:` 只认声明 ⇒ 被 `attachIcd`/`applyChainMin`/`applyResMin`/`skipEffects` 挡掉的施放仍会开窗（要收紧需预演附加门，与「不加重复判据」冲突 ⇒ 晚判批）。⑫ 报告 `_work\v565-永远的启明星聚爆触发归属.md`；112 号 **§7.86**；备份 `_backup\data历史\*.bak-v565-pre`；**提交 `8ce4487`**（4 files / +149 / −5，显式路径 `git add`，**未带上另一条线在改的 `ui-v2/src/layout/MobileNavDrawer.vue`**），提交后 `--tag v565c` verify-all **9/9 · 31.5s**。
- 2026-12-03：**v564 · J-73 案例 C 结案 —— 卡提希娅 C2 布防那笔 +3 的附加进「逐事件附加账」**（派单 21:27；引擎 1 个入口 + 1 处调用 + C608 + C560 改口；读取侧 0 改动）。① **缺口（v563 §2 P4 行，现场复现）**：那笔「附加 3 层【风蚀效应】」写在 `_settleOnce` 消费块（`Engine.Damage.hit` **之后**），只写整场单调集 `appliedEffects`（`onAny:effect:`/`onEffect` 看得见），**没写 `_evAttach`/`_evReal`** ⇒ `when.effAny`/`when.applied`（「附加【X效应】后…」）**结构性看不见** —— 与案例 A（P3 只写逐事件账）**相反**的不对称。② **落地**：新入口 `Mech.attachPush(name, by)`（紧邻 `attachLen`，三笔一起写：`_evAttach`/`_evAttachBy`/`_evReal`；`by` 空串 = 施放者本人，C2 原文「**自身**技能下一次直接造成伤害后…附加 3 层」）＋ 调用点在 `appliedEffects.add(_pend.effect)` **之后**（顺序 = 语义）。③ **读取侧一行未改**：`onAny`/`onEffect` 仍读整场单调集；`skillEffectNames`、`offset:` 分支、P2 `target` 步、P3 环境补层一律未动（派单另批）。④ **生产消费者（靶）= 秧秧·玄翎 C6【止如槁木】**（`phase:"after"` + `anyChr` + `effAny` 含风蚀）：改前 t=2 **0 行 `z52`** → 改后 **1 行**（链 2 = 7,900｜链 6 = 8,759）；不布防 0、秧秧链 0 全轴 0。⑤ **保住 v562**：链 6 主臂 t=2 仍 `settleOnce`（`kty_c2_settleOnce`）+ `settle`（`kty_c6_fsSettle`）两行（层数 6、`effTotal 18,169.299`），C607/C233/C241/C545 全绿。⑥ **C608 八组**：①形状（C2 定义 / 秧秧 C6 规则 / 入口三笔齐 / 调用点顺序）②主臂 1 行 ③负臂不布防 0 ④负臂秧秧链 0 全轴 0 ⑤反向 `attachPush` noop ⑥反向摘 `effAny` 风蚀 ⑦链 6 结算不变；**C560 改口（不是放宽）**：`_evAttach` 收集点 **2 → 3**、补两条结构锚。⑦ **真机反向自证**：A 调用点 `if (false && …)` ⇒ **失败 2 项**（C560+C608）｜B 删 `attachPush` 内 `_evAttach.push(nm)` ⇒ **失败 2 项**；两次 `sha256 6A486FCB…/1,113,744` 逐位还原。⑧ **数字 = 零漂移**：`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**、指纹 **4023 行 0 差异**、`vs-archive` 差 0、KPI **1,089,427 / 2,291,162 一位未动** ⇒ **无需重锁**（D205「闸绿≠闸看见」，由 C608 守）。⑨ **验收**：verify-all **9/9（31.2s）**｜test-engine **605 项**｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜踩点 0｜domtest 9/9。⑩ **两档串行**：完全访问档 605/exit 0；受限令牌沙箱档子会话 `6875e3503592bb8efe`（`workspace-write`，工作树=已修态、起跑前四条锚命中）⇒ `全部通过 (605 项)` / 行首 `FAIL ` **0** 条 / `PASS ` **605** 条 / `EXIT=0`（日志 `.jxai\tmp\v564\te-sandbox.txt` **249,963 B / 616 行**，`te-sandbox.exit.txt` 退出码 0；五件受测文件跑前=跑后 sha256+字节**逐位相同**；唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，由完全访问档补齐，**跳过 ≠ 通过**）。⑪ 报告 `_work\v564-卡提希娅C2布防附加记账.md`；112 号 **§7.85**。⑫ **登记**：`_evReal` 这一笔当前**无产品级消费者**（套装 `lyjs` p5 的 `appliedReal` 规则长在 `afterEffects`，结构上早于本笔）⇒ 已记账、随读取面批次生效；穗穗 C2（`pre` 档）同样看不见这一拍；J-73 案例 A / B / P2 仍挂。⑬ **提交 `db6e59c`**（4 files / +160 / −6）；提交后 `--tag v564b` verify-all **9/9 · 31.4s**。
- 2026-12-03：**v563 · J-73 查证批（零代码改动）**：`skillEffectNames`/`onAny` 与「已附加」判据面。① `skillEffectNames` = **声明面**（这一招「会」附加什么），3 处调用（`:2973` 定义 / `_trigHit` `:2997` / `:9706`），**不是附加账本**。② `onAny` **只有武器共鸣在用**：4 把武器 **5 条**（白昼之脊 `offset:集谐·偏移`｜永远的启明星 `offset:震谐·偏移`+`effect:聚爆效应`｜蜃影/碎骨×2 `offset:骇破·偏移`）；同族 `onEffect` **13 条**（虚湮2/风蚀2/电磁1/集谐·偏移4/骇破·偏移3/`*`1）。③ **四条附加路径 × 四个判据面覆盖不对称**：P1 技能自带 applyEffect（`_evAttach`✓`_evReal`✓`appliedEffects`✓）｜P2 `target` 步（✓✓**✗**）｜P3 环境补层 floor（✓ ?**✗**）｜P4 C2 布防+3（**✗** ✗ ✓）。④ **案例 A（漏认·P3）**：爱弥斯 聚爆模态 `a01@1` 由 floor 真附加 1 层 ⇒ `effAny` 命中、`onAny:effect:聚爆效应`（永远的启明星）**不触发**（窗 `[]`）。⑤ **案例 B（误认·单调集）**：`a03@1` 真附加 → 换**全新目标 B** → `a01@3` 未附加仍刷新武器窗（`[1,11]`）⇒ 跨事件+跨目标虚开。⑥ **案例 C（漏认·P4）**：卡提希娅 链2 `r1@1`→`a01@2`（C2 +3 层）⇒ `effAny` **未命中**、`appliedEffects` **写入** ⇒ 与 A 相反的不对称。⑦ 「仅视为效应伤害」（DOT/引爆/结算行）不写附加账 ✓；`聚爆轨迹` 非 `effect` 的 `target` 分支同样不记 ✓。⑧ **最小修复范围（提案·未实施）**：记账侧 3 处（P2/P3 写 `appliedEffects`、P4 写 `_evAttach`）＋读取侧 3 处（`_trigHit` 的 `effect:` 分支 / `onEffect` / `onEffect:"*"` → 「本事件 `_evAttach` ∪ 目标当前 `stacks>0`」）；**不动 `skillEffectNames`**、不动 `offset:`（正确样板）。⑨ 影响面 18 条静态条目（13 `onEffect` + 5 `onAny`），升降都有 ⇒ 单独成批；建议先记账侧、再逐条量读取侧。⑩ J-73 状态 = **查证完成，待排修复批**；报告 `_work\v563-J73查证-skillEffectNames与onAny.md`；112 号 **§7.84**；探针 5 个在 `.jxai\tmp\v563\`。
- 2026-12-03：**v562 · J-110：卡提希娅 二链「主动结算」× 六链「满层再附加」交互 —— C2 那笔 +3 的附加也要进 C6 窗口**（派单 21:10；引擎 1 处 + C607 + 基准重锁）。① **原文**：C2（`mingzuo[1]`）「…附加3层【风蚀效应】，并立刻结算1次…**此次结算不消耗**【风蚀效应】层数」；C6（`mingzuo[5]` 第二句）「**队伍中的角色**对【风蚀效应】层数到达上限的目标**再次附加**【风蚀效应】时，立即结算一次」。② **确证缺口**：C2 那笔 +3 的附加发生时 C6 窗口**看不见** ⇒ 目标已满层时只结算 1 次（应 2 次：C2 自己 1 + C6 1）。结构性原因与 v540 §8②/v558「集意转移」同类：C2 的附加在 `TL.applyEffects` **之后**，C6 判据长在 `applyEffects` 里。③ **证据（口径不一致）**：同一件事换成 `r1` 自带 99 层附加（同样落满层目标）⇒ 两个窗口都命中（一拍 2 行 + C2 1 行 = 3 行）；改前 C2 那条只有 1 行。④ **落地**：`_settleOnce` 消费块内追加 C6 判据（`settleWindowOf`+`effectMaxStacks`+`effectHitDamage`，与 `applyEffects` 那条**逐字同源**，走 `pushEff` 唯一收口、**不消耗层数**）⇒ 四条附加路径（技能自带 / `target` 步 / 集意转移 / C2 布防）口径统一。⑤ **C607 六组**：② 主臂 t=2 两行（settleOnce+settle，6 层 9,085）、effTotal **18,169.299**｜③ 链 2 负臂只 1 行、全轴无 settle｜④ 对拍 r1 附加 3 行｜⑤ 反向换效应名 ⇒1 行（还原 2）｜⑥ 反向改 7 链 ⇒1 行（还原 2）。⑥ **改口（不是放宽）**：C233 6 链满层结算 2→**3**；C241 6 链 C6 计数 1→**2**；C545 `pushEff(` 调用 8→**9**（总 11 处）。⑦ **基线归因**：`rotation/卡提希娅` 只变 `effTotal 9,084.65 → 18,169.299`（**恰好 +9,084.649 = 一次 C6 结算**），**cum 770,830 不动**（直伤没变）；`cards/卡提希娅.json` 仅生成器元数据；另两条 feng 轴 0 变化；`baseline-gen --relock=verified --reason=…`；新存档 `_backup\v562\post\fp-archive-v562.json`。⑧ **★ 指纹看不见本批**（登记）：`--vs-archive v560` = **4023 行 0 差异** —— 指纹逐行字段不含 `effTotal`（D205），由 baseline 卡 + C607 守。⑨ **真机反向自证**：A `_pre2 >= _cap2` → `>` ⇒ 失败 3 项（C233+C241+C607）｜B 整段摘掉 ⇒ 失败 4 项（+C545）；两次 sha256 逐位还原。⑩ **验收**：verify-all **9/9（31.4s）**｜test-engine **604 项**｜baseline 1173/1173·闸0 ✓·闸2 17/17｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜踩点 0｜domtest 9/9｜KPI **1,089,427 / 2,291,162 未动**。⑪ 报告 `_work\v562-卡提希娅C2C6交互.md`；112 号 **§7.83**。⑫ **两档串行**：完全访问 604/exit 0；受限档 `bea8c8e4d17792f239`（HEAD `adc71af`）⇒ `全部通过 (604 项)` / `FAIL ` 0 条 / `PASS ` 604 条 / `SKIP ` 0 条，日志 248,942 B / 615 行 UTF-8 BOM，`te-sandbox.exit.txt` 退出码 0 / 14.58 s；五件受测文件跑前=跑后逐位相同；唯一跳过 = C454 的 CLI 子判据（`EPERM spawnSync`，受限令牌起不到子进程 ⇒ 完全访问档补齐，跳过 ≠ 通过）。
- 2026-12-03：**v561 · J-110 C6 第三句核对批：卡提希娅「目标受到【芙露德莉斯】的伤害提升40%」—— 无确证缺口**（派单 21:01；只改 `test-engine.mjs` 加 C606，数据/引擎/基线 0 改动）。① **原文**（`1409.json` mingzuo[5] 第三句）：「目标受到【芙露德莉斯】的伤害提升40%。」② **现有实现已对**（v375 B5）：`ch__6_vuln_32 = { chain:6, zone:"vuln", value:0.4, dur:999, onlySkills:16 条 }`，非全队、无触发技能（开场即生效）、原文无限时 ⇒ 常驻。③ **伤害来源 16 条**（skill 1003507「暴风雨」形态技能表）：a11~a15、空21~空23、z11、z21、e11（上挑）、s11（闪避反击）、e21、e31、r1（1003503 明确是【芙露德莉斯】的解放）、**变11（wiki 写作「芙露德莉斯·此剑，为自由的未来」；变01 是「卡提希娅·…潮水的过去」⇒ 不算）**；逐条实测 ×1.4。④ **形态门**：卡提希娅形态 a01/a04/变01/延1 ×1.0；形态门 ⇔ 技能门等价（16 条只能在该形态施放）。⑤ **乘区 = vuln**（目标易伤），与 ams_c6_vuln / lx_c6_vuln* / xg_c6_vuln / yy_c6_vuln 同口径；**边界**：不落到【风蚀效应】DOT（vuln 0.4 vs 0 下 effTotal 逐位相同 3,633.86）。⑥ **C606 补 C232 盲区**：C232（v375）已守 16 条/形态门（抽 4+5）/vuln/0.4；C606 补 **16 条逐条**、**DOT 边界**、**链门（链 5 不生效）**、**两反向臂**（塞 a01 / value→0，逐项还原）。⑦ **反向自证**：A onlySkills 塞 a01 ⇒ 失败 2 项（C232+C606）｜B value 0.4→0.3 ⇒ 失败 3 项（C232+C606+C455）；sha256 逐位还原。⑧ **验收**：verify-all **9/9**｜test-engine **603 项**｜baseline 1173/1173·闸0 ✓·闸2 17/17｜指纹 4023 行 0 差异（零数据改动）｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜踩点 0｜domtest 9/9｜KPI 1,089,427 / 2,291,162 未动。⑨ **两档串行**：完全访问 603/exit 0；受限档 `317492af7f9e916dd6`（HEAD `935cd5c`）⇒ `全部通过 (603 项)` / `FAIL ` 0 条 / `PASS ` 603 条（日志 247,874 B / 614 行 UTF-8 BOM；`sha-sandbox.txt` 给出跑前=跑后逐位相同，另由「五件受测文件与 `git show HEAD:` 逐位相同」复核）；唯一跳过 = C454 的 CLI 子判据 EPERM（完全访问档补齐）。⑩ 报告 `_work\v561-卡提希娅C6芙露德莉斯易伤核对.md`；112 号 **§7.82**。二链联动另排。
- 2026-12-03：**v560 · J-110 C6 首句修正：基础「每层 +20%、命中后清空」＋六链「补至上限、不再清空」（撤回 v559 的 `target.keep`）**（起点 `7936d7e`；引擎 **0 行**（`git diff HEAD~1 --numstat 鸣潮伤害模拟器.html` = 空，逐字节回到 v558）+ 数据 2 条 + C605 重写/C233·C487 改口 + 基准重锁）。① **原文两处**（`_tmp\wutheringwiki\1409.html:2556` 基础 / `1409.json` mingzuo[5] 六链）：「造成伤害时目标每拥有1层【风蚀效应】，对目标造成的伤害加深20%，至多5层，**命中后会清空目标拥有的【风蚀效应】**」；六链「附加【风蚀效应】至层数上限，且…**不再清空目标拥有的【风蚀效应】**」。② **落地**：`beforeHit` + `when.skill:"r1"` + `add:{dmg:"0.20 * min(5, target['风蚀效应'])"}`（与固有 skill[7] 同乘区**相加**）＋ `phase:"after"` + `target:{name:"风蚀效应", add:"-1e9"}` + `if:"chain < 6 && target['风蚀效应'] > 0"`（六链由 C6 覆盖）。③ **★ 时序坑（实测）**：`Mech.afterEffects`（html:10098）跑在**主伤害之前**、`Mech.post`（`phase:"after"`，html:10422）在 `Engine.Damage.hit`（html:10360）**之后** ⇒ 清层写进 `afterEffects` 会「先清层再算伤害」（r1 336 → 273，本条 amp 与固有全读 0 层）。④ **★ 对照臂坑**：链 ≥2 时 C2 `kty_c2_settleOnce` 给 r1 后**下一发直伤** +3 层 ⇒ 「清层后再放 a04」的判据必须放**链 1**（否则读成 1+3=4）。⑤ **C605 六组**：② 链1 收尾 [1,0]、a04 只 +1｜③ amp 比值 1.574 = (1+0.40+0.80)/(1+0.40)｜④ 链6 r1 补到 6 层、20 秒后**自然到期**只剩 C2 的 3 层｜⑤ 摘清层规则 ⇒ 收尾 [3,0]（还原 [1,0]）。⑥ **基线归因（不用新档掩盖）**：指纹 4023 行**只 1 行**——`卡提希娅·链6·第4行 r1` 119,069.69756901951 → 159,846.99125703986（`dmgMult` **恰好 +1.00 = 0.20×min(5,6)**，其余字段逐字不变），该轴累计 152,730.38550470228 → 193,507.67919272263；链 0–5 **指纹里无轴**（D205 闸绿≠闸看见，由 C605②/C233 守）；角色基准 `baseline-gen --chars=卡提希娅 --relock=verified --reason=…` 重锁（`rotation/卡提希娅` cum 573,585 → 770,830，另两条 feng 轴 0 变化），新存档 `_backup\v560\post\fp-archive-v560.json`。⑦ **改口（不是放宽）**：C233 链 0/2/3 收尾层数 3/6/6 → **1/1/1**（r1 清层后只剩末尾 a04 的 1 层）；C487 形状「1 条」→「2 条且固有那条逐字在位」（amp 也含『风蚀』字样）；C605 清层臂改链 1。⑧ **真机反向自证**：A 清层 `if`→false ⇒ **失败 2 项**（C233+C605）｜B amp `dmg`→"0" ⇒ **失败 3 项**（C605③+C487+C455）；两次 `sha256 e2024856…/719,032 B` 逐位还原。⑨ **验收**：verify-all **9/9**（`--tag v560b --vs-archive` 新存档）；**两档串行成立**：完全访问档 602/exit 0，受限档子会话 `75169b00dde4081351`（`workspace-write`，HEAD `9c65d33`）⇒ `全部通过 (602 项)` / exit 0 / `FAIL ` 0 条（PASS 602、日志 `.jxai\tmp\v560\te-sandbox.txt` 246,998 B / 613 行 UTF-8 BOM；四件受测文件 sha+字节逐位相同；唯一跳过 = C454 的 CLI 子判据 EPERM，由完全访问档补齐）｜test-engine **602 项**｜baseline **1173/1173 · 闸0 ✓ · 闸2 17/17**｜指纹 4023 行 0 差异｜schema H=0（W 75）｜⑥0⑦0｜真分支 0｜踩点 0｜domtest 9/9｜KPI **1,089,427 / 2,291,162 一位未动**。⑩ **教训**：「不再清空」≠「不会到期」——中文机制的『清空』几乎总指**某一次消费/结算**；判「永久」前必须找到到期那句的反证或明确授权。报告 `_work\v560-卡提希娅看潮怒风哮之刃.md`；112 号 **§7.81**（§7.80 已打修正横幅）。
- 2026-12-03：**v559（⚠ 已被 v560 整批撤回，见下条）· J-110 C6 首句：卡提希娅【看潮怒风哮之刃】附风蚀至上限 + 命中后不再清空**（起点 `7936d7e`；引擎 3 处 + 数据 1 处 + 测试 1 条；派单 19:18，口径 = 只核对、有确证缺口才接）。**★ 判错点**：把「不再清空」读成「风蚀永不超时」（`target.keep`/`until=Infinity`），被 Wu 2026-12-03 反证推翻——基础技能原文写明「命中后会清空目标拥有的【风蚀效应】」，C6 的「不再清空」只覆盖**这次技能清层**，不禁用 15 秒自然到期。① **原文**（`1409.json` mingzuo[5] 第一句）：「施放共鸣解放·看潮怒风哮之刃对命中的目标**附加【风蚀效应】至层数上限**，且…命中目标后，**不再清空目标拥有的【风蚀效应】**。」② **核对结论**：前半**本来就有**（`r1` 的 `applyStacks:99` 被 `stackAdd` 按 `effectMaxStacks` 夹住 ⇒ 一律补到上限，一字未改）；后半**确证缺口**（改前：链6 `r1@5`→6 层、`a01@25` ⇒ **0 层**，被 15 秒到期清掉）。③ **引擎**：`_applyTargetStep` 新参数 `target.keep:true`（打「不超时」印记、`until=Infinity`，`add` 可为 0）；`stackAdd` 里 `if (cur.keep) cur.until = Infinity`；`stateTick` 里 `!state[name].keep`（双保险）。④ **数据**：一条 `afterEffects` 规则（chain 6 / `when.skills:["r1"]` / `target:{name:"风蚀效应", add:0, effect:true, keep:true}`），与 v558 的 `settleAfter` 各管各的。⑤ **C605 六组**：② 主行为 `r1@5`(顶满6)→`a01@6`→`a01@25` ⇒ 仍 **6 层 / until=∞ / keep=true**、直伤 `t25=t6=193`、DOT **6 跳**｜③ 负臂(链5) 25 拍那 3 层来自 C2 `settleOnce`、**45 拍到期 0**｜④ 负臂(不放 r1，`e01@5` 只 2 层) 25 拍 **0**｜⑤ 反向(摘 keep) 25 拍 0、还原 6｜⑥ 刷新不冲印记(`r1@5→变01@6→a01@30` 仍 6 层，专守 `stackAdd` 那行)。⑥ **换目标不泄漏**：队列 `[A 有限血, B ∞]`，`r1@5` 打 A ⇒ A 带 keep；切 B 后 `B: stacks=0 / keep=false`。⑦ **真机反向**：A 删数据 `keep:true` ⇒ **失败 1 项/602**；B 引擎 `if (cur.keep)` 失效 ⇒ **失败 1 项/602**；逐位还原（`144112bb…/716,575`、`deae89ee…/1,110,632`）后 **602 全绿**。⑧ **★ 对照**：去掉 `stateTick` 的 `!keep` 判据 ⇒ C605 **仍全绿**（`until=∞` 已兜住）⇒ 该行是**双保险、当前不可观测**，不当已测项。⑨ **验收**：verify-all **9/9（42.9s）**、test-engine **602**、baseline **1173/1173 · 闸0 ✓ · 闸2 17/17 · 漂移 0**、指纹 **4023 行 0 差异**、schema H=0（W 75）、audit ⑥0⑦0、真分支 0、踩点 0（429 条 / 17 档）、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**。⑩ **实现判断**：「不再清空」按**字面**做成永久保留（风蚀 DOT 一直跳 = C6 的强度）；若 Wu 认为应限时，改一处 `until` 口径。报告 `_work\v559-卡提希娅C6看潮怒风哮之刃.md`；112 号 **§7.80**。
- 2026-12-03：**v558 · J-110 剩余 C6 联动：卡提希娅 C1【集意】转移风蚀 → C6「满层再附加 → 立即结算一次」**（起点 `e154ce5`；引擎 1 处 + 数据 1 处 + 契约 1 处 + 测试 1 条；派单 19:06，口径 = 以实际附加与原文层数门槛为准、同一招两种附加不重复结算）。① **原文**（`1409.json` mingzuo[5] 逐字）：「施放【变奏技能·此剑，为潮水的过去/此剑，为自由的未来】、共鸣解放·听骑士从心祈愿、共鸣解放·看潮怒风哮之刃后，**30秒内，队伍中的角色对【风蚀效应】层数到达上限的目标再次附加【风蚀效应】时，立即结算一次【风蚀效应】**。」② **为什么漏**：C6 窗口（`zone:"effectSettle"`，v375）长在 `TL.applyEffects`、只服务技能自带 `applyEffect`；C1 转移走 `target` 步 ⇒ 结构性看不见（v540 §8 ②）。③ **引擎**：`_applyTargetStep` 的 `add>0` 补逐笔记录 `hooks.__tgtAdds=[{name,add,pre}]`；`Mech.afterEffects` 新增字段 **`settleAfter:{effect}`**（`_steps` 之后判「本规则真的加了 ＋ 加之前已在上限 ＋ `settleWindowOf` 在」⇒ 按 `pre` 结算一次、不移除层数；函数与明细字段同 `applyEffects` 那条）。④ **★ 坑**：「真的加了」**不能**用前后层数比大小 —— 满层上限下再加不变多（实测 6→6），第一版因此 0 行；必须读逐笔记录。⑤ **数据**：C1 集意规则加 `settleAfter:{effect:"风蚀效应"}`。⑥ **C604 七组**：② 主行为（链6：变01@1 开窗+2层 / e01@2→4层 / a01@3 击杀记 4 / **r1@5 打 B**：自带 99 层顶到上限 6，转移 4 层压满层）⇒ **恰好 1 行** `[5,"风蚀效应",6,9085,"kty_c6_fsSettle"]`、`effTotal=9085`｜③ 负臂（转移前 4 层未满）0 行｜④ 负臂（链5）0 行｜⑤ 反向（窗口→7链）0 行｜⑥ 反向（摘 `settleAfter`）0 行｜⑦ **同一击两笔附加 settle 行数 = 1**。⑦ **真机反向**：A 删数据 `settleAfter` ⇒ **失败 1 项/601**；B 引擎 `pre >= cap`→`>` ⇒ **失败 1 项/601**；逐位还原（`cbf39b44…/714,896`、`ba5e4bfd…/1,109,085`）后 **601 全绿**。⑧ **验收**：verify-all **9/9（32.6s）**、test-engine **601**、baseline **1173/1173 · 闸0 ✓ · 闸2 17/17 · 漂移 0**、指纹 **4023 行 0 差异**、schema H=0（W 75）、audit ⑥0⑦0、真分支 0、踩点 0（428 条 / 17 档）、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**。⑧b **两档串行**：完全访问 601/exit 0；沙箱档子会话 `280573cd37925ddbd7`（`workspace-write` 受限令牌，HEAD `39b41fe`）⇒ `全部通过 (601 项)` / 行首 `FAIL ` 0 / PASS 601 / **EXIT=0**（日志 `.jxai\tmp\v558\te-sandbox.txt` 301,612 B / 612 行，UTF-16LE —— PS `>` 重定向老坑第四次）；四件受测文件跑前跑后 sha256+字节**逐位相同**（`ba5e4bfd/1,109,085`、`cbf39b44/714,896`、`93a8731a/2,584,401`、`76e7bd07/23,299`）；唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`（跳过 ≠ 通过，CLI 层由完全访问档补齐）。⑨ **登记**：v540 §8 ② 的 C6 半**已关闭**；「一次附加结算一次」为逐笔口径（目标本就在上限且同击两种附加 ⇒ 理论 2 次，当前不可达：转火必清 `targetState`）；C2 `settleOnce` 与 C6 叠加**原文未说**；C6 第一句/第三句不在射程。⑩ 报告 `_work\v558-卡提希娅C6集意结算联动.md`；112 号 **§7.79**。
- 2026-12-03：**v557 · J-110 套装部分：卡提希娅 × `lyjs`（流云逝尽之空）p5 —— 【集意】转移风蚀时套装漏触发**（起点 `68ef487`；数据 2 处 + 静态删 2 条 + 测试 1 条，引擎 0 行；派单 18:44，口径 = 先核实归属与实际边界、有证据再接入；「六链额外结算留独立批」）。① **原文**（`data\声骸-套装.js` `lyjs` p5 逐字）：「角色为敌人添加【风蚀效应】时，队伍中角色气动伤害提升15%，自身气动伤害额外提升15%，持续20秒。」⇒ 触发 = **真的添加了**，主语 = **穿戴者**；**集意转移的归属 = 卡提希娅本人**（`mingzuo[0]`「**自身**技能直接造成的伤害…立即为命中目标附加该层数」）。② **漏在哪（v477 白名单 `skills:["a04","e01","变01"]` 的两处必然）**：集意那一笔**没有技能码**（`target` 步写在规则里）⇒ 白名单永远看不见；带链门的 `a15`/`z21`/`空22`/`e31`（3 链）、`r1`（6 链）也附加风蚀，但 `skills` 触发面不看链门 ⇒ v477 只能记「漏算」。③ **★ 结构事实（实测）**：`when.appliedReal` **永远读不到 `target` 步的当拍附加** —— `_stampAppliedNow` 在 `_afterRules` 开头盖章、`after` 档又跑在 `afterEffects` 之前（4 条临时探针实证：两档 + `effAny` 全不触发，只 `byChr === self` 触发）⇒ 集意这一笔只能由**附加它的那条规则自己**交付。④ **落地（两个触发口）**：新规则 `when:{appliedReal:["风蚀效应"]}` + `if:"wears('lyjs') && byChr === self"`（真附加口，覆盖 applyEffects 全路径、链门不虚开）＋ **C1 集意消费规则自带** `buff`（转移口，逐条 `if:"wears('lyjs')"`）；静态 `lyjs_p5a/b_卡提希娅` 删除（id/数值/时长/受益面原样搬进规则），夏空/漂泊者-气动 四条未动。⑤ **C603 六组+两反向**：② 转移那一拍窗口 `[5,25]`、带层 3｜③ 链 0 成对不刷新（`[2,22]`）｜④ 链门修复：`z21`@c3 单独一击 `[1,21]`（旧口径为空）｜⑤ 不穿套 0 条｜⑥ 摘集意 buff ⇒ `[2,22]`｜⑦ 换效应名 ⇒ 链 3 窗口消失；逐项还原。⑥ **真机反向**：A 删集意 `buff` ⇒ **失败 2 项/600**（C603+C513）；B `appliedReal`→`["电磁效应"]` ⇒ **失败 2 项/600**；还原 `sha256 d26d76a5…/713,605 B` 逐位相同后 **600 全绿**。⑦ **改口**：C513 ①27→**25 条**、②卡提希娅一半改成「静态 0 + 两条规则在」（与爱弥斯/达妮娅同型）。⑧ **验收**：verify-all **9/9（32.3s）**、test-engine **600**；**两档串行成立**：沙箱档子会话 `55afdabef224a27faf`（`workspace-write` / 受限令牌，HEAD `19e3a8b`，现场自证 `lyjs_p5a_卡提希娅` 2 处 / 静态 0 处 / `C603` 4 处）⇒ **`全部通过 (600 项)` / `EXIT=0` / 行首 `FAIL ` 0 条**（PASS 600、日志 `.jxai\tmp\v557\te-sandbox.txt` **300,864 B** / 611 行），四件受测文件跑前跑后 sha256+字节**逐位相同**（`机制-状态 d26d76a5…/713,605`、`增益-BUFFS 1ab86113…/274,519`、`test-engine 06f1cc5e…/2,575,110`、`html bc322a68…/1,105,833`）；唯一跳过 = **C454 的 CLI 子判据 `EPERM spawnSync`**（函数级三条拒绝路径照旧硬判，**跳过 ≠ 通过**，CLI 层由完全访问档补齐）、baseline **1173/1173 · 闸0 ✓ · 闸2 17/17 · 漂移 0**、指纹 **4023 行 0 差异**（`卡提希娅` 轴指纹 `9b820b90` 不变）、schema H=0（W 75）、audit ⑥0⑦0、真分支 0、踩点 0（**428 条 rules**）、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**。⑨ **登记**：v540 §8 ② **已关闭**（不是靠扩 `appliedReal`）；`appliedReal` 的结构边界记入术语约定（**不止风蚀**）；归属边界（队友 buff 借她命中附加时 `byChr` 回落施放者）如实登记；**C6 `effectSettle` 仍未接**。⑩ 报告 `_work\v557-卡提希娅lyjs集意套装.md`；112 号 **§7.78**；备份改 Python 按 `git show` 原始字节（PowerShell `>` 落 UTF-16LE，v540 同坑再犯，已记）。
- 2026-12-03：**v556 · J-109：爱弥斯光翼共奏·聚爆「不消耗聚爆轨迹」→ 方案 A（Wu 裁定：保留轨迹 / 照常引爆 / 倍率按当时层数）**（起点 `a4d7f3e`；引擎 1 处 + 数据 4 处 + 契约 1 处）。① **原文**（`1210.json` skill[3]，逐字）：「**施放该技能后30秒内，下一次光翼共奏不消耗震谐轨迹/聚爆轨迹**」——与「星屑共振…施放2次光翼共奏后移除该状态」**分两段写** ⇒ 两条独立效果（资格不该被 2 次移除带走）。② **裁定 A 的依据**（都不是新解释）：同句式先例 卡提希娅 C2「此次结算不消耗【风蚀效应】层数」＝仍结算/层数不动/**按当前层数**算伤害（Wu 2026-11-16 Q4 拍板，45 号 §5.4）＋ 同一句另一半（震谐侧）现状就是「轨迹保留、e31 倍率照读层数」。③ **引擎**：`_doBurst` 新参数 **`burst.keepTrail`**（表达式）＝**只读层数、不移除**（`trailTaken` 照读喂 `multAdd`、另记 `detail.trailKept`）；与 v543 `takeTrail` 的差别只有「清零」这一步。④ **数据**：`res.freeUntil`（r21 置 `t+30`，**与 `starUntil` 分开**）+ 聚爆 burst `keepTrail:"res.free && t < res.freeUntil"` + **新增 1 条 `after` 规则**（聚爆侧资格消费，与震谐同形；`burst` 求值早于 `_steps` 的 `set` ⇒ 必须另起一条）+ 震谐两条消耗规则加 `t < res.freeUntil`（**顺带修掉 `free` 没有到期日这半个缺口**：此前 r21(0)→e11(40) 仍免耗）。⑤ **C602 八组**：② 免耗那一发 `[5,10,2,2,2.2,29717]`、**收尾轨迹 2**（v555 时为 0）｜③ **成对**（把 r21 的 `set.free` 临时关掉）`[5,10,2,0,2.2,**29717**]` = **该发伤害逐位相同**，唯一差别轨迹留 2/清 0（这就是方案 A 的全部内容）｜④ 第二发照常消耗（`trailKept=0`、收尾 0）｜⑤ r21@1→e01@37 资格作废（`freeUntil=31`）｜⑥ **空轨迹也吃掉资格**（摘 `floor` 构造；**实现判断**：原文「下一次光翼共奏」不限定有无轨迹 + 震谐侧同口径）｜⑦ 震谐窗口内 10 段/轨迹 10 留、窗口外 5 段/轨迹 0｜⑧ 反向四变体 收尾轨迹 **0/2/2/10**、逐项还原。⑥ **真机反向自证**：删数据里的 `keepTrail` ⇒ `test-engine` **失败 3 项/599**（C602②2→0、④第二发不再引爆、C595⑤/C601⑤ 回 **2.1**），`sha256 80d780ed…/708,682 B/CRLF 8,056` 逐位还原后 **599 全绿**。⑦ **既有改口（不是放宽）**：`C595⑤`/`C601⑤` `[2.2,2.1,0.1]` → `[2.2,**2.3**,0.1]`（第 1 次不再拿走那 2 层 ⇒ 第 2 次读 3 层），两处注释写明归因。⑧ **验收**：verify-all **9/9（32.8s，0 失败 0 跳过）**、test-engine **599 项**、baseline **1173/1173 · 闸0 ✓ · 闸2 17/17**、指纹 **4023 行 0 差异**（新存档 `_backup\v556\post\fp-archive-v556.json`，自比 0 差异）、schema H=0（W 75）、audit ⑥0⑦0、真分支 0、踩点 0（427 条 rules）、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**；原权限实测 9 项全 `EPERM`（属环境），同一条命令按常设授权复跑全绿；`test-engine@sandbox` 已补齐 → **两档串行成立**：完全访问档 **599 项 / exit 0**；沙箱档子会话 `2f9807bb4372b79ef8`（`workspace-write` / 受限令牌，HEAD `946b635`，跑前自证 `keepTrail` 1 处、`C602` 6 处）⇒ **`全部通过 (599 项)` / `EXIT=0` / 行首 `FAIL ` 0 条**（日志 `.jxai\tmp\v556\te-sandbox.txt`，299,936 B），四件受测文件跑前跑后 sha256+字节**逐位相同**（`机制-状态 80d780ed…/708,682`、`test-engine 79eccf9d…/2,563,007`、`html bc322a68…/1,105,833`、`schema-check e1a6f0b5…/164,404`）；唯一跳过 = **C454 的 CLI 子判据 `EPERM spawnSync`**（函数级三条拒绝路径照旧硬判，**跳过 ≠ 通过**，CLI 层由完全访问档补齐）⑨ **登记**：指纹 0 差异 = **条件不达**（无「爱弥斯=聚爆」卡/轴，机制由 C602 守）／空轨迹用掉资格 = 实现判断／`free` 窗口对震谐侧同受影响（>30 秒才有观测差异）／`ui-v2/**` 0 字节。⑩ 报告 `_work\v556-爱弥斯光翼共奏聚爆免耗.md`；112 号 **§7.77**。
- 2026-12-03：**v555 · J-109：星屑共振「施放2次光翼共奏后移除该状态」的震谐侧**（v549 遗留半边；起点 `08ac018`）。① **原文**（skill[3]，逐字）：「星屑共振：提升光翼共奏效果。施放2次光翼共奏后，移除该状态。」——**不带模态限定**；获得侧同句也不带（v549 已去掉 r21 的模态门）⇒ 移除条件不能只作用于聚爆。② **共享归零按证据**：`starUntil`/`starLeft` 是同一对 res、模态由 `CHAR_MODES` 二选一 ⇒ 照抄一对带模态门的规则，**不新增字段、不双扣**。③ **计数对象** = 光翼共奏施放（`e01`/`e11`），`r21`/普攻不计数。④ **第 1/2/3 次 = 10/10/5 段**；`starLeft` 2→1→0、第 2 次后 `starUntil` 清 0（链 6 同）。⑤ **顺序坑**：必须排在**追加段规则之后**——第一版按聚爆那对位置插（数组更前）⇒ 第 2 次就掉 5 段（e31 15→20 而非 →25），挪到震谐块末尾才对。⑥ **聚爆侧零改变**（`boosts` 仍 [2.2,2.1,0.1]；★ **v556 起同轴记为 `[2.2, 2.3, 0.1]`** —— 免耗方案 A 让第 1 次留下那 2 层，与本条无关，见 v556 条）。⑦ **反向自证**：关减次数／关清窗口 ⇒ 均 10/10/10（逐字节还原）。⑧ **验收**：verify-all **9/9（33.1s）**、test-engine **598 项**、baseline **1173/1173**、指纹 **4023 行 0 差异**（新存档 `_backup\v555\post\fp-archive-v555.json`）、schema H=0、audit ⑥0⑦0、domtest 9/9；引擎 **0 行**。⑨ 报告 `_work\v555-爱弥斯星屑共振2次移除震谐侧.md`；112 号 **§7.76**。
- 2026-12-03：**v554 · J-109：爱弥斯 C6「光翼共奏期间 +10 层震谐轨迹，持续30秒」（震谐那一半）**（起点 `f912004`）。① **原文**（`mingzuo[5]`）：「…层数上限提升至60层。爱弥斯施放共鸣技能光翼共奏期间，对附近目标附加10层震谐轨迹/聚爆轨迹，持续30秒」。② **实现**（数据 1 条、引擎 0 行）：`phase:"after"`、`chainMin:6`、`skills:[e01,e11]`、`if:"mode === '震谐'"`、`target:{name:"震谐轨迹",add:10,max:"chain >= 6 ? 60 : 30",dur:30}`。③ **时序核心**：排在「消耗全部轨迹」（`!res.free`→清0）**之后** ⇒ 不被同拍吃掉（依据同句「持续30秒」）；**震谐没有「移除→引爆」那套，不照抄聚爆的 afterEffects**。④ **当次 vs 下次**：当次 e31 读消耗前层数、看不到 +10（t=1 全 `109.35`）；下一次才吃（t=5 `153.09`=×1.4）。免耗时（星屑 `free`）不消耗 ⇒ 叠加（实测 20）。⑤ **C600 九组**全绿；**反向三变体**（add 20／档位改 afterEffects／去模态门）全红、逐字节还原。⑥ **指纹 25 行有意差异全归因**：爱弥斯·链 6 的 e31 行，t=6.4 `109.35→153.09`(0→10)、t=12 `196.83→240.57`(20→30)、t=13 `196.83→284.31`(20→40)，累计 890557.4064→**935102.9747**；新存档 `_backup\v554\post\fp-archive-v554.json` 比对 **0 差异**。⑦ **验收**：verify-all **9/9（33.1s）**、test-engine **597 项**、baseline **1173/1173**、schema H=0、audit ⑥0⑦0、domtest 9/9。⑧ **登记待裁**：「当次 e31 是否该吃本拍 +10」／免耗叠层／「附近目标」单目标近似。⑨ 报告 `_work\v554-爱弥斯C6光翼共奏加10层震谐轨迹.md`；112 号 **§7.75**。
- 2026-12-03：**v553 · J-109：爱弥斯 C6 震谐「爱弥斯的震谐伤害可暴击（80%/275%）」**（起点 `5802940`）。① **原文**（`mingzuo[5]`）：「处于共鸣模态·震谐时，爱弥斯的震谐伤害可暴击，暴击固定为80%，暴击伤害固定为275%」。② **「震谐伤害」取证**：项目既有裁定（v525/J-95）= **震谐响应伤害**（`harmStep` 应答者 `details[].chr`）；e21「震谐响应·星爆」desc 逐字「此次伤害为震谐伤害」、`harmResp.mult=5.9643`=596.43%；**e31 不是载体**（追加伤害/普通直伤段，进 `hits[]` 吃面板暴击 ⇒ 再乘=给普通直伤 ×2.4，派单明禁）。③ **口径**：只读应答者自己的声明（琳奈 91189 不动）／期望 **2.40**／**不吃 CRIT_MODE**／rate 0.5 ⇒ 1.875。④ **实现**：数据 `harmCrit:{interfere,mode,chainMin:6,rate:0.8,dmg:2.75}` + 引擎 `TL.harmStep` 第 6 参 `mechMap` 与 `_hmc` 乘点、明细 `critMult`。⑤ **C599 九组**：爱弥斯响应 69403/2.4 vs 摘掉 28918／链5 无／队友不吃／聚爆 0／**直伤逐位不变（含 10 条 e31）**／CRIT_MODE=crit 仍 2.4／rate 0.5⇒1.875／删声明回到无 critMult。⑥ **反向自证**三变体全红、逐字节还原。⑦ **验收**：test-engine **596 项**、baseline **1173/1173**、指纹 vs v552 存档 **4023 行差异 0**、schema H=0、audit ⑥0⑦0、KPI 常量未动；**verify-all 9/9 全绿（33.0s）**——先在原权限实测 9 项 `spawnSync EPERM`，再对同一条命令单次申请权限跑通（`test-engine@sandbox` 仍 SKIP，跳过≠通过）。⑧ **夹具**：C594 ⑥ 链 6 改用 2000 万血 + 校准倍率（响应 ×2.4 会让处决直接打死 A）。⑨ **待裁**：e31 是否也属「震谐伤害」+ 固定暴击是否替换面板暴击。⑩ 报告 `_work\v553-爱弥斯C6震谐伤害可暴击.md`；112 号 **§7.74**。
- 2026-12-03：**v552 · J-109：爱弥斯 C6「【聚爆效应】触发的伤害可暴击（固定 80% / 275%）」**（起点 `b951e32`）。① **原文**（`mingzuo[5]`）：「处于共鸣模态·聚爆，并处于战斗状态，队伍中登场角色附近的敌人受到【聚爆效应】触发的伤害可暴击，暴击固定为80%，暴击伤害固定为275%」。② **口径**：与心·电磁 C6 同一原语 `settleMod.crit`，期望 **2.40**（dmg 改 2.30 ⇒ 2.04）／主语是「敌人受到」⇒ `anyChr:true`（震谐那句是「爱弥斯的震谐伤害」限本人，未接另批）／**不吃 `CRIT_MODE`**（与 DOT 同源）／不碰直伤。③ **必须动引擎**：`settleMod.crit` 原本只喂 `dotStep`+`settle`，而【聚爆效应】是 `kind:"burst"`（无 DOT 跳伤）⇒ 新增 `_critMulOf(hooks.mods, eff)` 乘在三条引爆路径（`_doBurst`/`burstPass`/`burstOnKillPass`），无声明 = 1 ⇒ 其它角色逐位不变。④ **C598 九组**：光翼引爆 2.4（35660 vs 14858）／链5 无／震谐 0／全暴击模式仍 2.4／直伤逐位相同／超5层 2.4（22288 vs 9287）／击败即爆 链6 2.4·链2 无／dmg 2.30 ⇒ 2.04。⑤ **反向自证**三变体（删 settleMod／暴伤改 2.30／去 burstPass 乘点）全红，逐字节还原。⑥ **验收**：verify-all **9/9**、test-engine **595 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162** 未动。⑦ **登记**：震谐「爱弥斯的震谐伤害可暴击」未接｜`anyChr` 只有形状臂｜达妮娅 C6 引爆也吃。⑧ 报告 `_work\v552-爱弥斯C6聚爆可暴击.md`；112 号 **§7.73**。
- 2026-12-03：**v551 · J-109 收尾：爱弥斯 C2「敌人被击败时立即按【聚爆效应】层数上限引爆」**（起点 `b137959`）。① **原文**（`mingzuo[1]` 聚爆第三条）：「处于战斗状态，队伍中登场角色附近的敌人被击败时，立即根据【聚爆效应】层数上限引爆【聚爆效应】」。② **五条口径**：来源无关（不限定击杀者，对照 C1 封存明写「爱弥斯自身…击败」）／读**被击败那只怪**的层数（defeat 之后、S2 清零之前）／按**上限**结算（`layers:"cap"` ⇒ 10）／**不移除层数**（原文无「并移除」）／不产生击败·不递归（效应账 `pushEff`，不经 `Mon.absorb`）。③ **实现**：引擎新 pass `Mech.burstOnKill`（`on:"defeat"` 档无 `burst` 原语）+ 数据 `burstOnKill:[{effect:"聚爆效应",mode:"聚爆",layers:"cap",if:"chain >= 2",log:"aim_kill_burst"}]`，调用点在 `Mon.pending()` 段内、`onDefeat` 之后。④ **C597 九组**：4 层被杀 ⇒ `stacks=10`/`layersBefore=4`/`burstBy=爱弥斯`；链1 无；队友击杀也爆；震谐不爆；`kills=1`；0 层（摘 floor）不爆；直伤逐位不变（`effTotal` 9287 vs 0）；临时 `layers:7` ⇒ 7。⑤ **反向自证**三变体（关调用点／去链门／`layers:"cur"`）全红，逐字节还原。⑥ **验收**：verify-all **9/9**、test-engine **594 项**（C545 的 pushEff 调用点 8→9）、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162** 未动。⑦ **待拍板**：0 层是否也引爆（原文无前置条件；本批按 `cur>0`）。⑧ **登记**：「附近目标」单目标近似／一次事件多怪同死只结算一次／不清层无观测差异／C6 暴击未接。⑨ 报告 `_work\v551-爱弥斯C2击败即按上限引爆.md`；112 号 **§7.72**。**J-109 全条结案**（v542→…→v551）。
- 2026-12-03：**v550 · J-109：C6「光翼共奏期间 +10 层聚爆轨迹」（聚爆侧）**（起点 `0d06d84`）。① **原文**（`mingzuo[5]`）：「…层数上限提升至60层。爱弥斯施放共鸣技能光翼共奏期间，对附近目标附加10层震谐轨迹/聚爆轨迹，持续30秒」。② **四条口径**：加的是**聚爆轨迹**层（`target` 非 effect ⇒ 不记附加账）／**不翻倍**（10 就是 10）／**移除→引爆→再 +10**（同档 `afterEffects`、数组在后，依据「持续30秒」）／上限 60、`dur:30`。③ **实现 = 数据 1 条规则、引擎 0 行**。④ **C596 八组**：主行为（本击 trailTaken=4、施放后轨迹 10、账 `[[5,10]]`）／链5 成对 0／连续两次第 2 次 trailTaken=10／震谐不触发／上限临时 add=100 ⇒ 夹 60／反向摘 target 步／不加聚爆效应层。⑤ **反向自证**四变体（+20／链门降5／档位改 after／去模态门）全红，逐字节还原。⑥ **验收**：verify-all **9/9**、test-engine **593 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162** 未动。⑦ **登记**：震谐侧同一句 +10 层未接；「附近目标」单目标近似；上限只在 C6 下可达。⑧ 报告 `_work\v550-爱弥斯C6光翼共奏加10层轨迹.md`；112 号 **§7.71**。**J-109 余 1 条**（C2 击败即按上限引爆）。
- 2026-12-03：**v549 · J-109：星屑共振（聚爆）开启条件 + 本次引爆主目标 +200%（C2 提升至 400%）**（起点 `165c22c`）。① **旧缺口**：r21 规则带 `mode === '震谐'` 门 ⇒ 聚爆读不到星屑窗口，v543 的「+200%」一直未接。② **原文**：skill[3]「施放共鸣解放星辉破界而来·过载…星屑共振状态，持续30秒」＋「施放2次光翼共奏后移除该状态」；skill[2]·聚爆「…主目标伤害倍率额外提升200%，与聚爆轨迹的倍率提升效果相互叠加」；C2「提升至400%」。③ **改动 = 数据 4 处、引擎 0 行**：r21 去模态门 + `starLeft:2`；新增 `res.starLeft`；burst `multAdd` 加星屑项 `(t < res.starUntil ? (chain>=2?4.0:2.0) : 0)`；两条 `after`（减次数 / 归 0 清窗口）。④ **同算**：与轨迹项**相加**；C2 是**替换**（200→400）**不是** 200+400。⑤ **C595 十组**：窗口内 2.2、C2 4.3（非 6.3）、窗口外 0.2、2 次后 `[2.2,2.1,0.1]`、**直伤有/无 r21 逐位相同**、**被动引爆 boost 0**、震谐侧仍 10 段。⑥ **反向自证**四变体全红（删星屑项／C2 写 6.0／r21 加回震谐门／删清窗口规则），逐字节还原。⑦ 顺带把 r21 的 `why`（原误写「mingzuo C6」）改成原文出处，C477 登记 `["爱弥斯",2,6]` 退休（20→19）。⑧ **验收**：verify-all **9/9**、test-engine **592 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162** 未动。⑨ **登记差异**：震谐侧「2 次后移除」未接；「30 秒内下一次光翼共奏不消耗聚爆轨迹」未接（与「移除才引爆」冲突，原文未消歧）。⑩ 报告 `_work\v549-爱弥斯星屑共振聚爆.md`；112 号 **§7.70**。
- 2026-12-03：**v548 · J-109 B2：C1「轨迹封存·震谐」接入**（起点 `8cf252a`）。① **实现**：**数据 3 规则、引擎 0 行**，与 v545 聚爆侧逐行同构；载荷 = `targetState['震谐轨迹']`（v547 B1）；三 res **共用**（模态门分流，不留第二本账）。② **七条口径**：`killSrc==='hit'`+`evChr===self`／`target['震谐轨迹']>0`／保留=击败时目标层数（**不读 `res.peak`**）／10 秒／消费=下一次自身直伤（`afterEffects`、`!auto && mainMult>0`）／上限 `chain>=6?60:30`／冷却 1 秒。③ **C594 十组**：形状 1/1/1、主行为 10 层搬 B 只一次、链0 无、队友击杀无、冷却内 1 条/外 2 条、C6 一次响应 20 层、到期无、进战伪技能不吃、不误触发聚爆、**peak=10 而目标 0 层 ⇒ 不获得**。④ **反向自证**三变体全红（去轨迹门／去击败者门（连带 C592⑧）/去模态门），逐字节还原。⑤ **测试口径同步**：C592 形状按模态门过滤；C593② 改队友击杀、④写入点 2→3。⑥ **踩坑**：血量不能「总伤+1」（造轨迹的【谐1】走效应账 ⇒ killSrc=eff 不武装）；击杀倍率须同队校准（21.28 vs 29.31）；a01 多段命中会连带打死下一只。⑦ **验收**：verify-all **9/9**、test-engine **591 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162** 未动。⑧ 报告 `_work\v548-爱弥斯C1轨迹封存震谐.md`；112 号 **§7.69**。⑨ J-109 余：星屑共振 +200%（C2 400%）／C6 光翼期间 +10 层／C2 击败即按上限引爆。
- 2026-12-03：**v547 · J-109 B1：【震谐轨迹】迁到「按目标记录」**（起点 `b75a5f9`）。① **载体**：`爱弥斯.res.trail`（角色侧一份共享标量）→ **`targetState["震谐轨迹"]`**（`{stacks,until}`，与 v542【聚爆轨迹】同构；过期走 `Target.stateTick`、转火走 S2 整条清）。② **穷尽读写者 8 处**：获得（`harm`→`target{add:10/20,max:30/60,dur:30}`）／两条过期规则**删除**／消费（`target{add:-1e9}`）／倍率（`109.35*(1+0.04*target['震谐轨迹'])`）／`mainLog`·`append.log` 的 `trail` 字段／`_aimView` 去掉 trail／`aim:` 诊断改读 targetState／C477 链门表下标 `[3,6]`→`[2,6]`。**`res.trail`/`res.trailUntil` 两字段删（不留第二本账）**，`res.peak` 只留诊断。③ **单目标等价**：指纹 **4023 行差异 0**（vs v546）、C38 逐字不变、C200 峰值 30/60、KPI **1,089,427 / 2,291,162** 未动、baseline **1173/1173**。④ **转火差异有意**：旧「A 死后仍 10」→ 新「S2 清零 = 0、视图读当前目标」（v458 §3.6 口径）。⑤ **C593 反转不放宽**：目标侧 10/30s、转火 0、上限 30-60、写入点 2、过期 set 规则 0；反向自证 `max→100`／`add→5`／写错目标名 三次都红并逐字节还原。⑥ **Vue 切片 0 行**（`ui-v2/src` 无 `aim`/震谐轨迹/`aimMain` 引用），dist 未动。⑦ **验收**：verify-all **9/9**、test-engine **590 项**、schema H=0、domtest 9/9。⑧ 报告 `_work\v547-爱弥斯震谐轨迹按目标记录.md`；112 号 **§7.68**。⑨ 下一批 **B2 C1 轨迹封存·震谐**（照 v545 聚爆逐行同构）。
- 2026-12-03：**v546 · J-109 C1「轨迹封存·震谐」核查 = 不可硬接（零代码 + 护栏 C593）**（起点 `46ade0c`）。① **原文**（`mingzuo[0]`）要「**被击败目标**的轨迹层数」→「**命中目标**的轨迹层数」，即**两个不同目标**之间搬运。② **引擎现状**：【震谐轨迹】只有**角色侧共享标量** `爱弥斯.res.trail`（max 60；`on:"harm"` 响应【震谐·干涉】+10/+20；三处消费：`e31` 追加段每层 +4%、光翼共奏消耗全部、C6 上限 60）；`targetState` 里**无此键**（C593③ `tsTrailWriters=0`）。③ **转火证据**：S2 转火只清 `targetState` + `hg.v`，**不清** `res.trail` ⇒ A 带 10 层被杀、转 B 后仍 10 ⇒ 读取端在 B 上误触发、写入端「A 残留 + N」错量；若转火清零则改既有震谐伤害（派单禁改）。④ **未采用折中**：直接接／只在单怪接（无限血无可观测触发点=空实现）／转火清 `res.trail`。⑤ **拆分**：**B1【震谐轨迹】目标侧迁移**（与 v542 聚爆轨迹同构，现有卡全单目标 ⇒ `--vs-archive` 可证 0 差异）→ **B2 C1 封存·震谐**（与 v545 逐行同构只换载荷）。⑥ **本批产出**：取证 + **现状护栏 C593**（角色侧形态／转火不清／数据面无震谐侧封存字段且封存规则 3/3 带聚爆门；谁改成目标侧或偷偷接上就红）。⑦ **验收**：verify-all **9/9**、test-engine **590 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**；**引擎 0 行 / 数据 0 行**。⑧ 报告 `_work\v546-爱弥斯C1轨迹封存震谐核查.md`；112 号 **§7.67**。
- 2026-12-03：**v545 · J-109 爱弥斯 C1「轨迹封存·聚爆」**（起点 `6d32a9e`）。① **原文**（`mingzuo[0]`）：「…爱弥斯自身施放的技能直接造成的伤害击败被附加…聚爆轨迹状态的敌人时，获得轨迹封存·聚爆状态，持续10秒。…保留击败目标被附加…的最高层数。爱弥斯下一次自身施放的技能直接造成的伤害立即为命中目标附加对应层数的…聚爆轨迹，最高可叠加至当前目标的…层数上限，同时清除…状态，1秒内无法再次获得…。」② **落地**：数据 3 条规则 + 3 res（`trailSave/trailSaveUntil/trailSaveCd`）——获得（`on:"defeat"`+`killSrc==='hit'`+`evChr===self`+`target['聚爆轨迹']>0`+`mode==='聚爆'`+`t>=Cd`，记层数、`until=t+10`）／消费（下一次自身直伤 `!auto&&mainMult>0`，`take`+`target:{name:"聚爆轨迹",add:"removed",max:"chain >= 6 ? 60 : 30"}` 写**命中目标**、夹当前上限，清窗+`Cd=t+1`）／到期（`phase:"pre"` 清层）。③ **★ 不涨聚爆**：写的是轨迹，不进 `_evAttach`/`appliedEffects`/`appliedReal` ⇒ 不涨【聚爆效应】、不涨 `aimBlast`、不触发「附加后」声明。④ **★「最高层数」**= 击败时当前层数（轨迹只有「涨」与「整条归零」，归零后不满足「被附加状态」）；将来有扣层机制需改峰值。⑤ **引擎仅 2 点**：`_applyTargetStep` 非 effect 分支保留 `trail:true` 计数器的诊断字段、`log` 也写账本（S5 warning 退休）。⑥ **C592 十组** + **REV-F**（忽略 `spec.max` ⇒ ⑥ 红）。⑦ **验收**：verify-all **9/9**、test-engine **589 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**。⑧ **仍挂**：轨迹封存·震谐（`res.trail`）／星屑共振 +200%（C2 400%）／C6 光翼期间 +10 层／C2 击败即按上限引爆。⑨ 报告 `_work\v545-爱弥斯C1轨迹封存.md`；112 号 **§7.66**。
- 2026-12-03：**v544 · J-109 聚爆「层数大于 5 ⇒ 按层数上限被动引爆 + 移除层数」**（起点 `ed46225`）。① **原文**（skill[2] 共鸣模态·聚爆 段第二句）：「处于战斗状态时，…敌人【聚爆效应】**层数大于5层**时，根据【聚爆效应】**层数上限引爆**【聚爆效应】，并**移除**【聚爆效应】层数。」② **实现**：引擎 `Mech.burstOver`（`DATA_STATES[x].burstOver`，每事件一次），位置 **`TL.applyEffects` 之后、`afterEffects` 之前**；明细**并回 `_ap.details`** ⇒ effTotal/effDetail 与效应账同口径、`when.burst` 看得见；数据一行 `{effect:聚爆效应, mode:聚爆, over:5, layers:"cap", clear:true, log:"aim_bloom_over"}`。③ **五条实测口径**：严格 **>5**（5 层不引爆、第 6 层当拍引爆）、按 **cap=10** 结算（不是当前 6 层）、**清层→0** 且下一拍 v541 补层补回 1（6→0→1）、**与光翼共奏独立**（5 层放 e01：后者引爆不清层、被动不触发）、**同事件至多一次**（被动先清 0 ⇒ 同事件光翼共奏 `cur>0` 不成立；每拍最多 1 条 burst）。④ **C591 十组** + **REV-E**（`>`→`>=` ⇒ ②③④⑤⑦⑩ 全红、其余 587 绿）。⑤ **验收**：verify-all **9/9**、test-engine **588 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**。⑥ **登记**：J-109 余 3 条（星屑共振 +200%/C2 400%、C1 轨迹封存、C6 光翼期间 +10 层）；近似：被动引爆走效应账（不进 hits/KPI）、本句无倍率未写 `multAdd`、引爆**算**真引爆（回流 `when.burst`，与达妮娅 C6 `notify:false` Q1 不同）。⑦ 报告 `_work\v544-爱弥斯聚爆超5层引爆.md`；112 号 **§7.65**。
- 2026-12-03：**v543 · J-109 光翼共奏·聚爆分支 —— 移除目标【聚爆轨迹】+ 按实际移除层数加引爆倍率（每层 10%／C2 15%）**（起点 `cc4e1ed`）。① **原文**（skill[2] 光翼共奏 强化·聚爆）：「…若目标拥有聚爆轨迹，则移除目标的聚爆轨迹，并根据【聚爆效应】层数上限引爆【聚爆效应】，本次引爆不移除【聚爆效应】层数。根据目标被移除的聚爆轨迹层数，提升本次【聚爆效应】对【聚爆效应】主目标的伤害倍率，每层提升10%」＋C2「每层…提升至15%」。② **实现**：引擎 `burst.takeTrail:"聚爆轨迹"`（先整条移除目标侧计数器、层数进 `trailTaken`；`multAdd` 用带 `trailTaken` 的环境求值；`detail.trailTaken` 落 effDetail）+ `_fn` 前缀加 `trailTaken` + 数据 1 条规则（`hit/afterEffects/skills:[e01,e11]/if:"mode === '聚爆'"/layers:"cap"/remove:false`）+ schema S5 白名单加 `takeTrail`。③ **★ 同一拍口径**：v542 单档入账拆两档（`Mech.trail` 的 `evFrom/apFrom` 游标）——补层（施放之前的持续规则）那笔**可消费**（C590⑤：0层0轨迹直接放 e01 ⇒ trailTaken=1、boost 0.1）；施放者 applyEffects / post 的 target 步在事件末入账 ⇒ **不可消费**；新增 `Mech.attachLen()`。④ **C590 九组**：形状/移除(2→0,0.2)/按上限引爆(stacks=10 不清层)/C2(0.3)/当拍补层/无轨迹不引爆/震谐不触发/摘 takeTrail(轨迹留、无加成)/multAdd=0(仍清、无加成)；**REV-D**（`_doBurst` 短路 takeTrail）⇒ C590 全红、其余 586 绿。⑤ **验收**：verify-all **9/9**、test-engine **587 项**、baseline **1173/1173**、指纹/存档差异 **0**、schema H=0、domtest 9/9、KPI **1,089,427 / 2,291,162 一位未动**（domtest/verify-all 需 spawnSync ⇒ 完全访问档跑）。⑥ **登记**：J-109 余 4 条——**星屑共振「本次引爆 +200%（C2 提升至 400%）」**（需先补星屑共振在聚爆模态的开启条件；400% 是替换语义）／C1 轨迹封存／C6 光翼期间 +10 层／高层引爆；近似：单目标加成直接落本次引爆、引爆 `notify` 缺省 false（不回流给达妮娅 C2，与待拍板 Q1 同口径）。⑦ 报告 `_work\v543-爱弥斯光翼共奏聚爆.md`；112 号 **§7.64**。
- 2026-12-03：**v542 · J-109 头部接线 —— 爱弥斯【聚爆轨迹】的叠加与计时/层数（轨迹≠聚爆层、不产生附加事件）**（起点 `a2cc208`）。① **原文**（`1210.json` skill[2] 共鸣模态·聚爆 第一句）：「处于共鸣模态·聚爆，队伍中的角色附加【聚爆效应】时，附加1层聚爆轨迹，上限为30层，持续30秒。」＋C6（`mingzuo[5]`）：「…聚爆轨迹层数翻倍」「…上限提升至60层」。② **载体=目标状态**（`targetState["聚爆轨迹"]`）：原文三处都写「目标」⇒ 不进 `res`；S2 转火清零自动带走、`stateTick` 自动过期；声明键名 `bloomTrail`（`res.trail` 是震谐轨迹，避同名）。③ **计数=附加动作数**（`_evAttach` 的 `target` 步+补层 ＋ `appliedNow` 的 applyEffects，逐动作相加）⇒ 同事件「补层(爱弥斯)+队友真实附加」=2 层；`attachBy` 只有末笔归属者，**不能**用来数条数。④ **三条实测边界**：per 临时 40 打满 30 层时聚爆仍 2、`aim_blast_cdm` 仍 0.3（不当聚爆层/不发二次附加）；达妮娅自己附加 ⇒ `da_c2_elem_达妮娅` 照旧（不改写队友归属）。⑤ **实现**：`Mech.trail`（`DATA_STATES[x].bloomTrail`），位置=**事件末尾**（post/postAny/defeat 之后、S2 转火清零之前）；`r.trails` 增益账只做取证。⑥ **C589 十二组** + 改坏即红（REV-B 只数 appliedNow ⇒ ①②③④⑥ 红；REV-C 轨迹并进聚爆层 ⇒ ①4/③6/⑤82）。⑦ **验收**：verify-all **9/9**、test-engine **586 项**、baseline **1173/1173**、指纹/存档差异 **0**、KPI **1,089,427 / 2,291,162 一位未动**、domtest 9/9。⑧ **登记**：J-109 只接头部，余 4 条（光翼共奏移除+每层 +10%/C2 15%、C1 轨迹封存、C6 光翼共奏 +10 层、高层引爆）；**新登记**震谐轨迹 `res.trail` 与聚爆轨迹「目标侧」在**多怪转火**下语义不同（待单独批）；近似：计数含满层那次尝试、轨迹下一拍才进 `hits[].targetState`。⑨ 报告 `_work\v542-爱弥斯聚爆轨迹叠加.md`；112 号 **§7.63**（v541 顺延为 §7.62b）。
- 2026-12-03：**v541 · J-108 结案（上半个）—— 爱弥斯共鸣模态·聚爆「目标【聚爆效应】层数为 0 → 附加 1 层」按 Wu 裁定接入，归属=爱弥斯**（起点 `054d400`）。① **原文**（`1210.json` skill[2] 共鸣模态·聚爆 第二句）：「**处于战斗状态时**，队伍中登场角色周围的敌人【聚爆效应】层数为0，将对目标附加1层【聚爆效应】。」（v539 已核：不在任何技能名单下、无「造成伤害时」⇒ 环境规则）。② **时机**：写成 `anyChr` 规则会随队伍顺序/规则序漂 ⇒ 新增引擎原语 **`Mech.floor`**，每事件 `attachClear()` 之后、`Mech.pre`/`preAny` 之前；数据 `DATA_STATES.爱弥斯.floor=[{effect:"聚爆效应",mode:"聚爆",min:1,log:"aim_bloom_floor"}]`。③ **归属（Wu 裁定「为 0 时自动补 1 都算爱弥斯叠加的」）**：`target` 步新增 `spec.by`；补层写 `_evAttachBy`=声明者，再经 `attachBy`/`byChr`/`effRecips`/`stamp.eff`/`_evReal` 五个通用量喂既有声明；现网 40 角色的 `target` 一条都不写 `by` ⇒ 别的组合逐位不变。④ **消费侧同步 5 处**：星与星之间（`oncePerChr`→`stamp.eff` 按附加者去重）／长路启航之星 p5 与 `bbfs`（`anyChr:true`+`byChr===self`）／穗穗 C2、达妮娅 C2（`forChr`→`{effRecips}`）／新增 `when.declEff`。⑤ **实测**（达妮娅出手、爱弥斯只占位）：目标 1 层、`effDetail` 记 `floor:"爱弥斯"`；穗穗 C2 受益者=爱弥斯、达妮娅 C2 只点亮爱弥斯；爱弥斯 `aim_blast_cdm=0.30`、`clqz_p5c=true`。⑥ **C588 五组**（进战/已有层/空槽/归零/错误归属）+ **三组改坏即红**（丢归属→C588⑤红；去 `byChr===self`→C579⑥红；断补层接线→C588+C575+C578+C580 红）。⑦ **4 条既有测试期望值随之更新**（C545/C559/C560 源码形状，C575/C578/C579/C580 行为，各带「摘 floor 回旧值」反向臂）。⑧ **验收**：verify-all **9/9**、test-engine **585 项**、baseline **1173/1173**、指纹/存档差异 **0**、KPI **1,089,427 / 2,291,162 一位未动**、domtest 9/9。⑨ **登记**：J-108 结案（补层这半），遗留 effectNotice 不通知／无事件不补／UI 展示；**J-109 轨迹仍挂**；「>5 层引爆并移除」留独立批。⑩ 报告 `_work\v541-爱弥斯聚爆零层补层.md`；112 号 **§7.62b**。
- 2026-12-03：**v540 · J-110 接线 —— 卡提希娅 C1【集意】：「自身技能直伤击败带【风蚀效应】的目标 ⇒ 保留那层数，下一次技能直伤立即把该层数附加到新目标（≤ 当前上限），随后清除集意并冷却 1 秒」；数据 3 规则 + 3 res、引擎 0 行**（起点 `b96fab3`）① **原文**（`_scripts\_appfeng-cache\1409.json` `mingzuo[0]` 逐字）：「【卡提希娅】、【芙露德莉斯】自身技能直接造成的伤害击败被附加【风蚀效应】状态的目标后，获得【集意】状态，持续10秒。【集意】状态下保留击败目标被附加【风蚀效应】的最高层数，自身下一次技能直接造成的伤害立即为命中目标附加该层数，最高可叠加至当前目标的【风蚀效应】层数上限，同时清除【集意】状态，清除【集意】状态后进入冷却时间1秒。」② **是共鸣链条款、不是「指定技能」条款**：挂在 C1 下、触发是**击败**（`on:"defeat"`）。③ **依赖全现成**：`defeat`+`killSrc`（v497）、`Mon.setQueue`（v498）、`target` 步 `_evAttach`（v505）⇒ **没造新引擎事件、引擎 html 0 行**。④ **「最高层数」= 击败那一刻的当前层数**：风蚀 `tickDelta:0`/无 `decay`，层数只有「附加」与「15 秒到期整条归零」两条路径，归零后不满足「被附加状态」⇒ 峰值与当前层数逐位等价，**不补峰值原语**（接入扣层后再改）。⑤ **实现要点**：消费规则必须用 `take:{集意层:"all"}` 读 `env.removed` —— `_steps` 顺序 `take→gain→set→clear→target`，`set` 在 `target` 之前，写成 `add:"res.集意层"` 只会附加 0（**实测踩过**）；「造成伤害时」= `!auto && mainMult>0`（`进战` 不吃）。⑥ **C587 八组**：链1 3→3 只一次｜链0 全无｜队友击杀不给｜1 秒冷却内外｜链2 下 5 层**原样带走**（不是补满 6）｜`进战` 不吃｜10 秒到期清窗；**5 组「摘掉即红」反向自证**（去 chainMin→③红+C477红／去 evChr 门→④红／去冷却门→⑤红／删到期规则→⑧红／删 target 步→②⑤⑥⑦红），还原后 584 项全绿。⑦ **测试两坑**：击杀**不能**用 `mult:1e6`（`MON_MODE=0` 余量把下一只一起打死）⇒ 就地校准 `dK/dP` 定血量；`mult:0` 行照样附加但 `mainMult` 读**技能条**、不读轴行覆盖 ⇒ 不能用它当「不吃集意」的探针。⑧ **验收**：verify-all **9/9**｜test-engine **584 项**｜baseline-run **1173/1173**、闸0 ✓、闸2 17/17｜指纹 4023 行差异 0、与 v538 存档差异 0｜schema H=0｜audit ⑥0/⑦0｜phase-fields 踩点 0｜domtest 9/9｜KPI **1,089,427 / 2,291,162 一位未动**（单目标无限血轴上没有「击败」⇒ 卡网覆盖缺口，由 C587 守）。⑨ **J-110 遗留**：附加不经 `TL.applyEffects` ⇒ 不触发 C6 的 `effectSettle`／套装 p5 的 `appliedReal` 看不到／接入扣层后要改峰值／「记录量 > 上限」本引擎不可达。⑩ 报告 `_work\v540-卡提希娅C1集意.md`；112 号 **§7.62**；Wu 02:47 对 J-108 归属的裁定已记在 112 号 §7.61 末尾（未动手）。
- 2026-12-03：**v539 · J-108/J-109 登记 —— 爱弥斯聚爆「目标层数为 0 → 附加 1 层」核查：原文**不是技能条款**（常驻环境规则），本批不改码**（起点 `b96fab3`）。① **原文**（`_scripts\_appfeng-cache\1210.json` skill[2] 共鸣模态·聚爆小节逐字）：「**处于战斗状态时**，队伍中登场角色周围的敌人【聚爆效应】层数为0，将对目标附加1层【聚爆效应】。敌人【聚爆效应】层数大于5层时，根据【聚爆效应】层数上限引爆【聚爆效应】，并移除【聚爆效应】层数。」② **★ 派单转述不成立**：本句**不在任何技能名单下**（也无「造成伤害时」），触发是「战斗状态」⇒ **没有技能可挂**；转述的「指定技能」实为**下一段** 8 条 3 秒窗口（v523 已接 `attachIcd:3`）⇒ 两段被并成一句。③ **现状 = 完全未建模**：`DATA_STATES.爱弥斯` 23 条 rules 0 命中；`聚爆轨迹` 在 `机制-状态.js`/html **0 命中**；探针（真引擎 `boot()`）：聚爆模态「进战」「进战+a01」目标【聚爆效应】**0 层**、「进战+a03」才 1 层。④ **★ 接入的虚开实测（VM 注入不落盘）**：现成 `target` 原语写层 ⇒ `pre` 档点亮 **穗穗 C2 爆伤+50%（`ss_c2_cdm`）**、**达妮娅 C2 热熔+50%（`da_c2_elem_爱弥斯`，归属=行动角色）**、**达妮娅专武「赝作的矮星」`trig:"附加效应"`（`wp:da:0/1`）**；`afterEffects` 档前两条不点亮但**专武仍被点亮**；`appliedReal` 三条（星与星之间 v526／`clqz` v527／`bbfs` v530）**不响应** ⇒ **多算与少算同在**，且哪条被点亮取决于 phase／规则数组序／队伍序。⑤ **待拍板 3 件**：归属（算不算「队伍中的角色附加」→ 若不算需引擎**静默写层**新原语）／粒度（进战+每事件补齐 vs 只在过期/引爆归零后补）／是否与「>5 层引爆+聚爆轨迹」**同批**（轨迹子系统整体未建模，单接近乎空转）。⑥ **影响面**：现有卡/轴**无「爱弥斯=聚爆」**（`AXES` 默认震谐）⇒ 不动指纹/基线，不阻塞其它批。⑦ **登记** **J-108**（本条，待拍板）｜**J-109**（【聚爆轨迹】子系统 5 条连带）。⑧ **边界**：**零代码**，五件受测文件 sha256 跑前跑后逐位相同；未跑共享闸（无代码可验）；未碰 `ui-v2/**`（含 dist）。⑨ 报告 `_work\v539-爱弥斯聚爆零层补层核查.md`（pre/afterEffects 双档注入差分表）；112 号 **§7.61**。
- 2026-12-03：**v533 · J-92b 结案 —— 偏谐值「积累上限50%」由「写成50」改为「加50后夹上限」**。① 病根：`_aeOut.harm` 消费点是 `hg.v = clamp(v)`（覆盖）；空槽（0）时「设50」与「加50」同结果 ⇒ 空槽测试分辨不出。② 实证（非空槽定向对照）：改前种子 11.2 与 32.2 写后**都是 54.2**；改后 **65.4 / 86.4**（差 21 = 种子差）⇒ 前者覆盖、后者累加。③ 修法：引擎新增 `write.harmGaugeAdd`（加后夹上限）+ `harmAdd` 漏斗（afterEffects 返回 + 主循环消费）；`harm` 覆盖语义一位不动（C2「100%」仍覆盖，clamp 后等价、不叠 150%）；`schema-check` 白名单 + 表达式校验同步（先 H=1 后 H=0）。④ 连带：300s/同目标由 C370 既有断言守（300s 内第二次不写、跨 300s 2 次）；C584 新增 4 组断言。⑤ 数字：`test-engine` **580→581**；`baseline-run` **1173/1173 零漂移**；`schema-check` H=0；`phase-fields` PASS；`v533b`/`v533c` **9/0/0**。⑥ 事故（D446 同族第四例）：`schema-check.mjs` 原 CRLF，Python 改写整文件转 LF（numstat 2223/2221）⇒ 按 `git show HEAD~1` 字节重建 ⇒ **3/1**。⑦ 纪律 26 号 **§4.139 / D451~D452**；112 号 **§7.56**；报告 `_work\v533-偏谐值积累50是加不是设.md`；提交 **`c7a5a5b`**。⑧ `ui-v2/**` 0 字节（dist 未重建未覆盖）。⑨ **仍挂**：三链四招其余｜聚爆其他｜J-104｜J-87｜J-89｜独立补卡｜J-71｜J-73。
- 2026-12-03：**v532 · J-92 结案 —— 集谐「队伍附加【集谐·偏移】→ 目标积累偏谐值」补基础 50%，C2 的 100% 判为替换（同 300s 窗、不叠加）**。① 原文：① 回路（集谐）50%/300s；② **C2**（`mingzuo[1]`「坠入此世一片潮水」）「**共鸣回路效果提升**：…100%…300s」⇒ **升级/替换**、同一窗口 ⇒ **不是 150%**。② 缺口：基础 50% **完全没接**（唯一规则 `chainMin:2`）；触发面原 `applied + appliedAuto` ⇒ 被 v529 窗口挡/`skipEffects` 也点火、白烧冷却 ⇒ 改 `appliedReal`。③ 改动：引擎 `write.harmGauge` 加 **`"max*<k>"`**；数据两规则共用 `res.jianHarmUntil`（`chain<2` 与 `chainMin:2` 互斥）。④ 行为（C370）：链2 ⇒ 100/处决成功；300s 内第二次 ⇒ 2.8/被挡；跨 300s ⇒ 2 次；**链0 ⇒ 1 次、槽 ~52.8**（仍不满）；摘 write ⇒ 0 次。⑤ 数字：`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17 零漂移**（链0/1 轴无依赖处决的行）；KPI 一位未动；新档 `v532b` **9/0/0 · 31.7s**。⑥ 测试 580 不变（C352 `rules 47→48`、C370 口径、C475 按内容取规则、C477 登记 33/40/43→34/41/44）。⑦ 纪律 26 号 **§4.138 / D449~D450**；112 号 **§7.55**；报告 `_work\v532-达妮娅集谐偏谐值50与C2 100.md`；提交 **`0478f25`**。⑧ `ui-v2/**` 0 字节（dist 未重建未覆盖）。⑨ **仍挂**：三链四招其余｜聚爆其他｜J-104｜J-87｜J-89｜独立补卡｜J-71｜J-73；**J-92 关闭**。
- 2026-12-03：**v531 · J-105 结案 —— 「斑驳粉饰之沫」p5 后半「持续期间内」延奏 → 下一位登场角色热熔+25%/15s**（起点 `v530c`）。① **改前**：静态 `bbfs_p5b`（`chr:"*"`+`skill:"延1"`+`scope:"onfield"`）—— **没有「持续期间内」前置**（p5a 窗不在也点亮），受益者写 onfield（施放者自己）而原文是「下一个变奏技能登场的角色」。② **改动（引擎 0 行）**：`phase:"after"`+`when:{skills:["延1"]}`+`if:"wears('bbfs') && res.bbfsUntil > 0 && t <= res.bbfsUntil"`+`buff[].forNext:true`；p5a 规则 `set:{bbfsUntil:"t + 15"}`；`DATA_BUFFS` **526→525**（通配 28→27）。③ **★ 不用 `hasBuff('bbfs_p5a')`**：该表**过期条目仍在里面**（实测 t=20 的延1 仍被判在窗内）⇒ 真边界读 `res.bbfsUntil` 的时刻。④ **行为（C583 六组）**：窗内 ⇒ 0.25/`[5,20]`/**受益人=下一位**；无窗／过期／不穿 ⇒ 全 **无**；下一位 a01 dmgMult **1.67 vs 1.42**；静态 0／规则 1。⑤ **连带回扫**：C352 `rules 46→47`、C504 通配 **29→28**、C513 **28→27**、C582 `bbfs_p5b 静态 1→0`。⑥ **数字**：首跑 **1164/1173**，9 条**全是账本**（延1 行 `−[bbfs_p5b]`、伤害一位未动；4 达妮娅轴+4 穗穗轴+1 达妮娅~赞妮集谐对比）—— 单角色轴**没有「下一位登场」**（`forNext` 无受益人⇒整条不给）／集谐模态 p5a 窗不在 ⇒ 旧的凭空点亮被收口 ⇒ 重锁 ⇒ **1173/1173 · 闸0 ✓ · 闸2 17/17**；KPI **一位未动**；H=0/W 75；新档 `v531b` **9/0/0 · 31.9s**。⑦ **测试 579→580**（+C583）。⑦b **两档串行**：完全访问 **580 / exit 0**；沙箱档子会话 `a99d512b6c66d7b0de`（`workspace-write`）⇒ **`全部通过 (580 项)` / `EXIT=0` / `FAIL ` 0**、C583+C352+C504+C513+C582 PASS；监控三件 sha256 跑前跑后逐位相同；唯一跳过 = C454 CLI 子判据 `EPERM`（跳过≠通过）。⑧ 纪律 26 号 **§4.137 / D447~D448**；112 号 **§7.54**；报告 `_work\v531-bbfs_p5b持续期间内.md`；提交 **`2946ee8`**。⑨ **影响面**：`ui-v2/**` 0 字节（dist 未重建未覆盖）。⑩ **仍挂**：三链四招其余｜聚爆其他｜J-92｜J-104｜J-87｜J-89｜独立补卡｜J-71｜J-73；**J-105 关闭**。
- 2026-12-03：**v530 · J-94-b 姊妹批结案 —— 达妮娅身上两条套装 p5（`bbfs` 斑驳粉饰之沫 / `clqz` 长路启航之星）的触发面 = 实际附加**（起点 `5cf4dba`）。① **先核清**：`bbfs.p5` 第一句「添加【聚爆效应】时**自身**热熔+**10%**、**15s**」⇒ `bbfs_p5a`；`clqz.p5`「添加【聚爆效应】或【震谐·偏移】时**自身**暴击+**20%**、热熔+**20%**、**8s**」⇒ `clqz_p5a`+`clqz_p5b`；`bbfs_p5b`（延奏后下一位登场+25%）非附加触发，本批不动。② **病根**：三条静态 = `skills:[11]+onlyMode:"聚爆"` 白名单 ⇒ **虚开**（被 v529 2 秒窗挡掉 / `skipEffects` 照样开）+ **漏触发**（非名单来源真附加接不到，实测 t≥30.5 的 a04/r31 真附加旧实现没刷新 15s 窗）。③ **改动（引擎 0 行）**：两条规则 `phase:"afterEffects"`+`when:{appliedReal:[…]}`+`if:"wears('bbfs'|'clqz')"`+`thisHit`；`DATA_BUFFS` **529→526**（删 bbfs_p5a/clqz_p5a/clqz_p5b），`bbfs_p5b` 保留。④ **核心纪律 D444**：**同一套装在不同角色身上要按各自那套原文的数值/时长/作用面**（爱弥斯 clqz 只取暴击半句 0.20/8s；达妮娅 clqz 两半都在；bbfs 是另一套 0.10/15s）—— 三套口径不互借。⑤ **行为（C582 八组）**：真附加 ⇒ bbfs_p5a 0.10/窗[1,16]/本击就吃；同技能 2 秒内第二发 ⇒ 窗不刷新；`skipEffects`/不穿/集谐模态/队友附加 ⇒ 全 0；clqz ⇒ 0.20/8s + 0.20/8s。⑥ **连带回扫**：C352 `rules 44→46`；C513 8 套条目 **31→28**、达妮娅移出白名单核对并加 `daniaGone`（三条静态=0 且正好 2 条 wears+appliedReal 规则）。⑦ **数字**：`baseline-run` 首跑 1169/1173，4 条 `rotation/达妮娅@c*` **全部向上** +0.22~0.40%（第 23/24 行 r11 多 bbfs_p5a；t=32 的 r31 真附加距 t=34 仅 2s ⇒ 按原文必须在 ⇒ 旧值才是漏）⇒ 重锁 ⇒ **1173/1173 · 闸0 ✓ · 闸2 17/17**；KPI **1,089,427 / 2,291,162 一位未动**；H=0/W 75；新档 `v530b` **9/0/0 · 32.1s**。⑧ **测试 578→579**（+C582）。★ **事故**：`data\机制-状态.js` 是 CRLF，我用 Python 文本模式读+`newline=""` 写 ⇒ 整文件转 LF（`--numstat` 14945/14945 假 diff）；已用 `git show HEAD~1` 原始字节重建、规则块按 CRLF 插入（`CRLF 7491/LF 0`），`--numstat` 回 **38/1**、`commit --amend` 收口（D191/D204 同族第三例）。⑧b **两档串行**：完全访问 **579 / exit 0**；沙箱档子会话 `444e7f353da1b07a09`（`workspace-write`）⇒ **`全部通过 (579 项)` / `EXIT=0` / `FAIL ` 0**、C582+C352+C513 PASS；监控三件跑前跑后 sha256 逐位相同；唯一跳过 = C454 的 CLI 子判据 `EPERM`（跳过≠通过）。⑨ 纪律 26 号 **§4.136 / D444~D446**；112 号 **§7.53**；报告 `_work\v530-达妮娅两套p5实际附加.md`；提交 **`4e3b828`**。⑩ **影响面**：`ui-v2/**` 0 字节（dist 未重建未覆盖）。⑪ **仍挂**：三链四招其余｜聚爆其他｜J-92｜J-104｜**J-105**｜J-87｜J-89｜独立补卡｜J-71｜J-73。
- 2026-12-03：**v529 · J-94-c 结案 —— 达妮娅聚爆模态的 11 条技能挂上「同一技能对同一目标 2 秒内只能触发 1 次」**（起点 `e3d9d5b`）。① **原文两段**（`1211.json` skill[2] 逐字）：组 A「…可为目标附加**2 次**【聚爆效应】，同一技能对同一目标**2 秒**内只能触发 1 次」= 变01/变11/r21/r31/**蚀域 r11**；组 B 同句但 1 次 = a03/a04/a13/a14/空13/空14。改前**层数已对**（2 层/1 层），**只缺窗口**。② **改动（纯数据，引擎 0 行）**：11 条各加 `attachIcd:2` —— 复用 v523 的**技能级**窗口（`__atIcd`，键 = 施放者|技能码），与 v521 的**角色级** `offsetIcd:2`（`__offIcd`）**两张表各管各的**。③ **相互作用（派单点名核实）**：两句 = 两表、互不顶替；聚爆模态偏移不落（`offsetModeIn`）、集谐模态聚爆不落（`effectMode`）⇒ 同一拍只走一条分支。★ **两张表都「按施放」记时**（与模态无关，另一支惰性写键）；今天无可观测后果（模态按场，轴内切模态不可达）⇒ 登记 **J-104**：逐行切模态前必须先改成「真的落了才记时」。④ **行为（C581 八组）**：组B 同技能 1s 两发 ⇒ 1 层；隔 3.2s ⇒ 2 层；组A 同技能 1s 两发 ⇒ 2 层；不同技能 1.5s ⇒ 2 层；集谐 ⇒ 聚爆 0/偏移 1；全库 `attachIcd` 使用者 **19** = 爱弥斯 8（仍 3s）+ 达妮娅 11。⑤ **连带回扫（D440 同族）**：**C368** 原靠「10 发 a14 1 秒一发」堆满层 ⇒ 只剩 5 层；改用**组B 五条循环**（同技能间隔 5s）保住 10 层与 t=10 满层引爆，「抗性区」改比同一技能（空13 t=5 vs t=10）；链6 满层引爆 **5→3**、链5→2（**按原文改对**：蚀域 2 秒内连续跳伤 t=4/5/7/9/10… 只落 1 次），主动引爆 2 次不受影响。⑥ **数字**：`baseline-run` 首跑 **1172/1173**（唯一漂移 `rotation/达妮娅@c6`：第 21 行 r11 20331.422→**20108.000**、整轴 956065→**955661**，-0.04%）⇒ 重锁 ⇒ **1173/1173 · 闸0 ✓ · 闸2 17/17**；KPI **1,089,427 / 2,291,162 一位未动**；`--vs-archive`（v528 post）**2 行/硬失败 3 = 达妮娅 聚爆 链6（-254.18），本批机制的正确变化**；新档 `--tag v529b` **9/0/0 · 31.8s**；**H=0 / W 75**；`phase-fields` 402 踩点 0。⑦ **测试 577 → 578**（+C581；C368 重写断言面）。⑧b **两档串行**：完全访问 **578 / exit 0**；沙箱档子会话 `0c18df05b0c7839cdb`（`workspace-write`）⇒ **`全部通过 (578 项)` / `EXIT=0` / `FAIL ` 0**、C581+C368 PASS；三文件跑前跑后 sha256 逐位相同；唯一跳过 = C454 的 CLI 子判据 `EPERM`（跳过≠通过）。⑧ 纪律 26 号 **§4.135 / D441~D443**；112 号 **§7.52**；报告 `_work\v529-达妮娅聚爆2秒窗口.md`；提交 **`cf178ab`**。⑨ **影响面**：`ui-v2/**` **0 字节**（dist 未重建未覆盖）。⑩ **仍挂**：三链四招其余｜聚爆其他｜J-92｜J-87｜J-89｜独立补卡｜J-71｜J-73｜**J-104**。
- 2026-12-03：**v528 · J-94-d 结案 —— 爱弥斯 C3 四招 `z01/z02/z11/z12` 的误附加改口 ＋ 收口套装 p5 的旧白名单虚开**（起点 `7026829`）。① **原文三条事实源**（先分清再动手）：C3 = 「处于**【即刻响应】**状态，施放【重击·爱弥斯】/【重击·机兵】时，根据自身处于**共鸣模态·震谐/聚爆**，为附近目标附加【震谐·偏移】/【聚爆效应】」（`1210.json` mingzuo[2]）；skill[0]「施放二段蓄力/终结后**移除即刻响应**」；skill[2] 的「**同一技能对同一目标 3 秒内只能触发 1 次**」只属于**共鸣回路那 8 条**（v523 的 `attachIcd:3`）。② **病根**：四条技能裸写 `applyOffset:"震谐·偏移"` ⇒ 不看即刻响应／永远给偏移（聚爆模态错）／不看链数（C3 才给）／把 3 秒口径错套在重击上；v477 的 `clqz_p5c` 白名单正是从这四条现推 ⇒ 四条一改，白名单立刻变成**虚开暴击**。③ **引擎 2 处**：`applyChainMin` 从「只管 `applyEffect`」扩到「管本次施放的**全部**附加（偏移 + 效应）」（改前 `sd.applyOffset`/`offsetMode`/`offsetModeIn` 是**无条件** push）；新增并列字段 **`applyResMin`**（轴行「资源」列 ≥ N 才附加）——「即刻响应」沿用 `data\机制-修正.js` C1 已登记的同一口径（资源列 > 0），白名单拷贝同步（D83，C580⑥ 的 `normResMin` 守着）。④ **数据 6 处**：四条 = `offsetModeIn:"震谐"` + `applyEffect:"聚爆效应"`+`effectMode:"聚爆"`+`applyStacks:1` + `applyChainMin:3` + `applyResMin:1`（**不加** `attachIcd`）；**删** `clqz_p5c` 静态条目（`DATA_BUFFS` **530 → 529**），v527 规则改**就地内联**（id 不变、`forChr:["爱弥斯"]`/`crit 0.20`/`dur 8`/`thisHit`）⇒ 触发面**唯一**。⑤ **行为（C580 九组）**：0/2 链＋即刻响应 ⇒ **0**；3 链无即刻响应 ⇒ **0**；3 链＋即刻响应＋震谐 ⇒ 4 条各【震谐·偏移】+ p5c 窗 `[1,9]`；同上聚爆 ⇒ 各【聚爆效应】+ p5c；**8 条共鸣回路不被牵连**（`a03` 0 链 0 资源照旧附加）；形状逐字 + 归一化副本 `resMin=1`。⑥ **反向**：摘 `applyResMin` ⇒ 无即刻响应也附加（红）；摘 `applyChainMin` ⇒ 0 链也附加（红）；还原后逐位回原判定。**零影响**：`applyChainMin` 使用者 **10** 条 = 改前 6（漂泊者-导电 r1／卡提希娅 5 条）＋本批 4，**带偏移字段的恰好只有本批 4 条**。⑦ **测试 576 → 577**（+C580；C513 形状 32→31 且「爱弥斯 clqz 静态 0 条 + 规则 1 条」入判；C579⑨ 改判内联定义；**C577③④ 换杠杆** `z01`→`a03` —— 原用例拿 z01 当「她自己挂偏移」，改口后它不再无条件附加）。⑧ **数字**：`baseline-run` 首跑 **1172/1173**（唯一漂移 `case/爱弥斯/z02`，**账本 only**：c0/c1/c2 少 `clqz_p5c`、c3+ 仍由规则开窗、dmg 一位未动）⇒ `--chars=爱弥斯 --relock=pending` ⇒ **1173/1173 · 闸0 ✓ · 闸2 17/17**；KPI **1,089,427 / 2,291,162** 三处逐字相等；`fingerprint` 4023 行差 0、`--vs-archive`（v527 post）差 0；**H=0 / W 75**；`phase-fields` 402 条踩点 0；`verify-all --tag v528` **9/0/0 · 33.4s**。⑨ **影响面**：`ui-v2/**` **0 字节**（Vue 不读 `DATA_BUFFS`/新字段；**dist 未重建、未覆盖**）；离线版「增益库」少一行 `clqz_p5c`（账本/诊断里照旧按实际生效出现，id 不变）——有意为之，条目已无独立触发面。⑨b **两档串行**：完全访问档 **577 / exit 0**；沙箱档子会话 `716c0d0d407bb64b50`（`workspace-write`）⇒ **`全部通过 (577 项)` / `EXIT=0` / `FAIL ` 0 条**（日志 `.jxai\tmp\v528\te-sandbox.txt` 227,872 B）、**C580 PASS**；三文件跑前跑后 sha256 逐位相同；唯一跳过 = **C454 的 CLI 子判据 `EPERM`**（跳过≠通过）。⑩ 纪律 26 号 **§4.134 / D437~D439**；112 号 **§7.51**；报告 `_work\v528-爱弥斯C3四招附加条件.md`；**v527 的 D436 欠账在本批关闭**。⑪ **仍挂**：三链四招其余｜聚爆其他｜**达妮娅 p5a/p5b 同病根**｜J-92｜J-87｜J-89｜独立补卡｜J-71｜J-73。
- 2026-12-03：**v527 · J-94-b 结案 —— 套装【长路启航之星】p5「暴击 +20%/8s」触发面 = 实际附加**（起点 `817f78a`）。
① **原文**（`data\声骸-套装.js` 的 `clqz.p5`）：「角色为敌人添加【聚爆效应】或【震谐·偏移】时，**自身**暴击提升20%，热熔伤害提升20%，持续8秒。」
② **病根**：`clqz_p5c` 的 `skills:["z01","z02","z11","z12"]` 是 v477 从 `applyOffset` 现推的 4 条；v523 给爱弥斯补的 **8 条按模态附加**技能不是 `applyOffset` 字段 ⇒ 结构性漏触发。**不能加名单**：白名单对被 3 秒 `attachIcd` 挡掉、被 `skipEffects` 跳过的施放照样开窗。
③ **修法（引擎 4 处 ＋ 数据 1 条，静态条目原样保留）**：`Mech.afterEffects` hooks 加 `appliedNow` ＋ `_stampAppliedNow` 抽成 `hit/after`/`hit/afterEffects` 唯一出处；`buff[].from` 分支认 `thisHit`；`thisHit` 补表抽成 `_pushThisHitNow()` 并在 afterEffects 后再调一次；新变量 **`wears('<套装id>')`**（唯一出处 `Engine.Buff.wearsSet`）。数据 = `DATA_STATES.爱弥斯` 1 条：`afterEffects` + `when.appliedReal:["震谐·偏移","聚爆效应"]` + `if:"wears('clqz')"` + `buff:[{from:"clqz_p5c", thisHit:true}]`。
④ **口径**：档位必须 `afterEffects`（原文「添加**时**」⇒ 本击就吃，与静态同语义）；`anyChr` 缺省 false（「自身」）；id 走 `from` 引用（`buffIds` 零漂移）。**旧招窗口语义本批故意不动**（D436）。
⑤ **行为（C579 九组）**：震谐 `a03` ⇒ 窗 `[1,9]` + 本击就吃（暴击期望 1.35062→1.53862）｜聚爆 `a03` ⇒ 也开窗｜`a03@1+a03@2` ⇒ 仍 `[1,9]`｜`skipEffects` ⇒ 0｜旧路 `z01` ⇒ `[1,9]` 不变｜队友附加 ⇒ 0｜不穿 ⇒ 0｜三态 off ⇒ 0。
⑥ **测试 575 → 576**（+C579；C576/C578 的 appliedReal 规则数收窄到 `aim_star*`/`aim_blast*`）；**REV1** `appliedReal→appliedAuto` ⇒ 窗 `[3,11]` 红；**REV2** 摘 `wears` ⇒ ⑦ 红；**REV3** 摘 `thisHit` ⇒ ① 红；逐档还原 `sha256 176DAAB7…524347` / 642,443 B 逐位相同。
⑦ **数字**：`baseline-run` 首跑 1168/1173（5 张爱弥斯卡**只有 `buffIds +[clqz_p5c]`、dmg 一位未动 = 暴击已满**）⇒ `--chars=爱弥斯 --relock=pending` 重锁后 **1173/1173 · 闸0 ✓ · 闸2 17/17**；两轮 `verify-all` 各 **9/0/0 · 31~32s**；H=0/W 75；`rules` **401→402** 踩点 0。
⑧ **★ 同批更正**：v526 回执把赞菲光写成 2,339,258（v503 前旧值），磁盘三处 = **2,291,162**（C453 PASS）⇒ 只改 v526 文档，**基线一位未动**；本批 KPI **1,089,427 / 2,291,162 一位未动**。
⑨ **两档 `test-engine`（串行）**：完全访问档 **576 / exit 0**；沙箱档子会话 `62b46b525958ce3c9b`（`workspace-write`，跑前自证三文件 sha256 逐位一致）⇒ **`全部通过 (576 项)` / `EXIT=0` / `FAIL ` 0 条**、跑后三文件 sha256 逐位相同；唯一跳过 = C454 的 CLI 子判据 `EPERM`（跳过 ≠ 通过）。⑩ **Vue 接点：无**｜post 档 `_backup\v527\post\fp-archive-f92a26f.json`｜提交 **`f92a26f`**｜纪律 26 号 §4.133 / D434~D436、112 号 §7.50｜报告 `_work\v527-长路启航之星p5暴击触发面.md`。
⑪ **仍挂**：三链四招｜聚爆其他｜**达妮娅 p5a/p5b 同病根**｜J-92｜J-87｜J-89｜独立补卡｜J-71｜J-73。
- 2026-12-03：**v526 · J-96 结案 —— 爱弥斯【星与星之间】的聚爆分支（附加【聚爆效应】→ 暴伤 +30%/层、上限 2 层、满 2 层终结 +25%）**（起点 `b3e9319`）。① **原文**（`1210.json` skill[7] 第二段）：「处于共鸣模态·聚爆时，队伍中的角色附加【聚爆效应】时，爱弥斯暴击伤害提升30%，最多可叠加2层。该效果每名角色仅可触发1次。达到2层时，共鸣解放星辉破界而来·终结伤害加深25%。角色编入队伍或切换模态时，重置该效果。」② **判据**：`when.appliedReal:["聚爆效应"]`（v524 原语 = 真落进目标状态的附加）+ 模态门 `if:"mode === '聚爆'"` + `oncePerChr:"aimBlast"`；**不用** `applied`／`appliedAuto`（对 3 秒 `attachIcd` 挡掉、`skipEffects` 跳过的施放照样命中 ⇒ 凭空点亮）。③ **与震谐分支各记一份**（`aimBlast` ≠ `aimStar`）：两段原文**各一句**「该效果每名角色仅可触发1次」= 两条独立效果（v525 的「两臂共用一把 key」只适用于**同一条效果的多条触发臂**，D432 钉边界）。④ **改动（引擎 0 行）**：`res.aimBlast`(max 2) ＋ 规则① `aim_blast_cdm`（cdm `0.30 × 层`）＋ 规则② `gate:{res:"aimBlast",min:2}` → `aim_blast_r31`（dmg 0.25、`onlySkills:["r31"]`）。⑤ **行为（C578 九组）**：1 条名单技能 **0.3**；同角色 3 发仍 0.3；两角色 **0.6 + r31**；第三角色仍 0.6（上限 2）；**震谐模态 + 队友真附加 ⇒ 0，而既有震谐分支仍 0.2**；名单外 0；`skipEffects` 0；满 2 层 r31 那一击 `detail.dmgMult` **1.92 → 2.17（差恰 0.25）**、伤害比值 == dmgMult 比值。⑥ **测试 574 → 575**（+C578；C576⑦ `appliedReal` 规则数 1→2）；**REV1** `appliedReal→applied` ⇒ C578⑦ 0→0.3（+C576 结构面）；**REV2** 摘 `oncePerChr` ⇒ 只红 C578②（0.3→0.6）；**REV3** 摘模态门 ⇒ 只红 C578⑤（0→0.3）。⑦ **★ REV3 第一版打不红**：爱弥斯**自己的技能数据**也带 `effectMode:"聚爆"`（按她的模态把关）⇒ 震谐模态下根本不会附加，摘掉规则 `if` 仍 0；必须让**不受该门约束的来源**（队友角色级 `CHARS[].effects`）去附加才可观测（D433）。⑧ **数字**：`--vs-archive`（v525 post）**差异 0 行** —— ★ 性质 = **条件不达**（`AXES` 与全部卡/轴里 `"mode"` 没有爱弥斯 = 聚爆）｜`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**｜两条 KPI **1,089,427 / 2,291,162 一位未动**（★ v527 更正：初稿误写 2,339,258 = v503 之前旧值；C453 三处逐字 = 2,291,162）｜H=0 / W 75｜`phase-fields` **399 → 401 条 rules、踩点 0**｜`verify-all --tag v526` **9 通过 / 0 失败 / 0 跳过 · 31.6s**（首轮 9 道全红 = `spawnSync EPERM`，属环境；用户常设授权后复跑全绿）。⑨ **两档 `test-engine`**：完全访问档 **575 / exit 0**；沙箱档子会话 `7dfb6da2d30796e431`（`workspace-write`，起跑前自证两文件 sha256 逐位一致）⇒ **`全部通过 (575 项)` / `EXIT=0` / 大小写敏感 `FAIL` 0 条**、跑后两文件 sha256 逐位相同；唯一跳过 = C454 的 CLI 子判据 `EPERM`（跳过 ≠ 通过）。⑩ **Vue 切片接点**：只动 `DATA_STATES.爱弥斯`；hooks／`TL.applyEffects` 返回／`_match` 签名**未动**；`ui-v2/**`（含 dist）**一字节未动**；html sha256 `467424A2…AAE054` 不变。⑪ **事故（如实记，已恢复）**：REV1 回滚用 `str.replace` 撞到**同字面量的既有规则**（「延1 升级到 20%」那条 `pre`）⇒ 当场 3 项红（多出 C34）；按唯一锚点改回、复核 `sha256 70F45F50…D449A / 639,828 B` 逐位相同后复跑 575 全绿（并入 D204：替换串必须带上下文唯一，回滚后核 sha256）。⑫ 纪律 26 号 **§4.132 / D432~D433**；112 号 **§7.49**；报告 `_work\v526-爱弥斯聚爆分支.md`；提交 **`174da0b`**（代码+测试）+ **`ded848f`**（文档登记）；**post 档** `_backup\v526\post\fp-archive-174da0b.json` ⇒ 新档自比 `--tag v526b` **9 通过 / 0 失败 · 33.0s、差异 0**。⑬ **仍挂**：三链四招｜聚爆其余｜**J-94-b**｜**J-94-c**｜**J-92**｜**J-87**｜**J-89**｜独立补卡｜**J-71**｜**J-73**。

## 一、基线（2026-11-03 最后一次验证）

> **⚠ 本节是 2026-11-03 的历史快照，现行基线在最新条目里**：**v495（2026-11-25；**扩指纹 `AXES` 覆盖（J-65）—— 全库 60 角色全覆盖，守护件批、零机制影响** —— ① **授权口径**：本批**没有用户直接授权**（`role=user` 拍板 0 条）；执行依据 = 经理 2026-11-25 03:25 派单正文。**`鸣潮伤害模拟器.html` 与 `data\` 5 个数据文件一字未动**；只改 `_scripts\migrate-fingerprint.mjs`（覆盖）＋ `_scripts\verify-all.mjs`（自测样本量纲数字）＋ 文档。② **改前实测（不照抄报告）**：`AXES` **32 个角色键**、**125 段轴**（链数 117 ＋ `达妮娅`/`心` 各多 4 段 `modes`）、`合计 2935 行` —— ★ 台账长期写的「32 段 / 33 段」是**把「角色数」当「段轴数」**，本批起三个量纲分开报（角色 / 段轴 / 行）。全库角色以 `DATA_SKILLS_DB` 的 **60** 个键为准（`DATA_CHAR_DB` 是按索引存的对象、名字在 `v.k`，`window.CHARS` 探针里 = 0 ⇒ 用错表会得到「60 个叫 0/1/2」的假清单，D334②）。③ **缺口 28 人全部补齐**（60 − 32），做法 = **用现成官方轴卡** `_scripts\baseline\rotations\<角色>@cN.json` 的 `rows`（`baseline-gen` 产、`baseline-run` 天天跑的正式轴），**一行都不新造**；映射与手写轴同形 `[t, chr, skill, res, extra]`、`key` 取卡里的 `key`；**不动面板**（指纹只跑默认配装 ⇒ 与官方面板卡**不可横向比**，实测 秋水 6,296.669 / 椿 378,293.620）。`卡提希娅` 官方只有单链卡（`chain: 6`）⇒ 只 1 段（**登记 J-66**，不造轴）。④ **只跑声明侧的第二类名单 `DECL_ONLY`（22 人）**：实测 `FEATURES.legacyRoleBranches` = **`{}`**（全库内联早被 v397~v415 清空），而 `--legacy on` 对「有 `DATA_STATES`」的角色只是**把声明关掉**（html `Mech.initTeam`：`legacyOnFn(cn) && own ⇒ continue`）⇒ 对拍的是「声明开 vs 关」的破配置差、**不是等价**；**不许塞进 `LEGACY_GONE`**（那份名单语义 = 旧内联已物理删除）。没有声明的 6 人（漂泊者-衍射/桃祈/椿/渊武/灯灯/秧秧）照旧两档对拍、差异 0。⑤ **改后量纲**：`--archive-out` 原文 `60 角色 / 234 段轴`、`合计 4023 行`（新增 28 人 / 109 段 / 1088 行；全部非零，每角色 4 条零伤害行 = `延1` 不出伤害）。⑥ **★ 反向自证两档（本批核心证明「射程有牙」）**：秧秧 `yy_pass_huaimin` 0.08→0.16 ⇒ `差异行 4（登记 0/未登记 4）｜硬失败 8`，点名 `「秧秧」链 0/1/3/6 第 6 行 t=3.4 变1：dmg 1064.5925524861698 → 1106.7546337727506` ＋ 四条 `CUM_DIFF`；凌阳 `ly_pass_dmg` 0.50→0.60 ⇒ 同理，**只落在第 8 行 `变1`**（`onlySkills:["变1"]`），四链累计差恒 `91.2102952654459`。逐位还原 `data\增益-BUFFS.js` = `AA02CB9A…CEE7` / **275,049 B**、`git status data\` 空、复跑 `--vs-archive` 回 `差异行 0/硬失败 0/exit 0`。★ 对照 v494：同一条机制的 +271.179 当时**一格都进不了指纹**。⑦ **★ `--vs-archive` 的存档（派单点名项）**：旧档**保留未改** `_backup\v495-指纹覆盖\pre\fp-archive-pre-v495.json`（32/125/2935，tag `pre-v495`）；**结构上必须另拍新档** —— `archive.mjs` 把「当前有、存档没有」判 `ROLE_NEW` 硬失败（防轴集合悄悄变），全量跑旧档实测 `差异行 0（登记 0/未登记 0）｜硬失败 28`（**28 条是结构不是数字**：旧档里这 28 人一行都没有）；「原有覆盖一位不动」用**显式 32 角色名单**跑旧档独立实测 ⇒ `32 角色/125 段轴/2935 行｜差异行 0｜硬失败 0`；之后拍 `post\fp-archive-v495.json`（60/234/4023，tag `v495-post`）并把 `verify-all` 指过去。**不是靠重存档换来的绿**。副产品 = 免费的覆盖守卫：基线档是 60 角色 ⇒ 谁删一条 `OFFICIAL` 轴，`--vs-archive` 报 `ROLE_MISSING`。⑧ **验收（一条命令）**：`node _scripts\verify-all.mjs --tag v495 --json --vs-archive "_backup\v495-指纹覆盖\post\fp-archive-v495.json"` ⇒ **9 通过 / 0 失败 / 0 跳过 · 31.0s**（`fingerprint` **4023 行/差异 0**；`vs-archive` 差异 0；`baseline-run` **1173/1173** exit 0 + 闸0 ✓ + **闸1b 三处逐字** + 闸2 17/17；`test-engine` **539 项** exit 0；schema **H=0** W 75（S3 74/S4 1）；⑥⑦ 0；rb 0；`phase-fields` 踩点 0；`domtest` 9/9）。**两条预设基线 1,089,427 / 2,339,258 一位未动**。⑨ **`test-engine` 一位未动（仍 539 项）**：本批是「守护件」批，覆盖守卫交给 `--vs-archive` 的新基线档，没新增断言；`verify-all --selftest` 的样本数字同步成 `60 角色 / 234 段轴 / 4023 行`（格式样本、不参与判定），实测 **26 条 RESULT: PASS**。⑩ **纪律 26 号 §4.98 / D334~D337**（D334 指纹全绿的射程 = `AXES` 名单本体、三个量纲分开报；D335 扩覆盖用现成官方轴卡 + 声明型角色只能单侧、不许塞 `LEGACY_GONE`；D336 扩轴集合会让 `--vs-archive` 结构性判红 `ROLE_NEW` ⇒ 保留旧档＋显式名单证明，不许把 `ROLE_NEW` 降级；D337 反向自证要点名到角色/链/行/字段 + `sha256` 双证还原）；报告 `_work\v495-指纹覆盖扩充.md`；112 号 **§7.21** 回执（**J-65 结案** + **J-66**（卡提希娅缺 `@c0/c1/c3` 官方轴卡）/ **J-67**（新覆盖 28 人跑默认配装、与官方面板不可横比））；⑪ **两档 `test-engine` 串行**：完全访问档（`verify-all` 内）539 项 exit 0 ＋ **沙箱档子会话 `6a8c4980767a37b391`**（`workspace-write`；起跑前自证 HEAD `cc457a6` + `test-engine.mjs` sha256 `6F22E795…BBC1`，跑后复核一致）⇒ **`全部通过 (539 项)`／`TE_EXIT=0`／`^FAIL` 0**，唯一跳过 = **C454 CLI 子判据 `EPERM spawnSync`**（**跳过 ≠ 通过**，CLI 层由完全访问档补齐）。⑫ **提交后**：拍 `_backup\v495-指纹覆盖\post\fp-archive-aa6bc7f.json`（tag `v495-post` ｜ git `aa6bc7f` ｜ 60/234/4023），复跑 `verify-all --tag v495-post --vs-archive` 该档 ⇒ **9 通过 / 0 失败 / 0 跳过 · 31.5s**；**提交 `aa6bc7f`**（6 files / +160 / −17，显式路径 `git add`，**未**用 `-A`；`_backup\`、`_work\` 按 `.gitignore` 不入库）。备份 `_backup\v495-指纹覆盖\pre\`（含 `migrate-fingerprint.mjs` / `verify-all.mjs` 逐字节 + pre 存档）。**）**｜上一档 **v494（2026-11-25；**纯接线收尾 2 条固有（B-30 白芷【泛音区间】／B-32 秧秧【怀悯】）＋ J-56 凌阳 C3 改窗口判据**（纯数据，`鸣潮伤害模拟器.html` 一字未动） —— ① **B-30** = `bz_pass_harmony`（`zone:"atk"` 0.15／`dur:20`／**`team:true`**／`skill:"e1"` ＋ `cond:{"天籁"}` + `needFlag`；原文「拾取天籁的角色攻击提升15%」）⇒ **官方轴 Δ0 = 条件不达**，门开档 `Δatk = 106.800 = 0.15 × 白字 712` 逐位。② **B-32** = `yy_pass_huaimin`（`zone:"elem"` 气动 0.08／`dur:8`／`skill:"变1"`／`forChr:["秧秧"]`／**无条件门**）⇒ 秧秧 `@c0 83,392.565 → 83,663.744（+271.179／+0.3254%）`、`@c1/@c3 +271.179`、`@c6 +292.624`、`case/秧秧/变1` 7,232.717 → 7,491.028；逐行自算 `dmg_off × 0.08/dm_off` 逐位（与 v454 上界探针 `+271.1786` 吻合）。③ **J-56**：C3 原文「共鸣解放**狮子奋迅持续期间**，凌阳的普攻伤害加成提升20%，共鸣技能伤害加成提升10%」＋ `skill[3].skillInfo`「狮子奋迅持续时间 **14**」⇒ 两条条目 `ch__3_skill_55/56` **从静态表搬到 `DATA_STATES.凌阳.rules` ⑧**（id 不变、静态表同 id 条数 **0**），`when:{skill:"r1"}` + `chainMin:3` + `buff[].start:"t"` / **`end:"res.sfx"`** ⇒ 既有卡**数字一位未动**（`@c3/@c6` 只账本 +2 条/轴）。④ **成对卡 8 张**：`yyHmIn/Out` 2,106.852/1,761.764（Δdm 0.38 = xgcf 0.30 + 0.08）｜`bzHarmOn/Off` Δatk 106.8｜`lyC3AtkIn/Out` 3,733.701/2,743.705（Δdm **0.70 = 0.50+0.20**）｜`lyC3SklIn/Out` 8,234.495/6,348.013（Δdm **0.60 = 0.50+0.10**）；窗尾边界 `a01@14.3` 吃 / `@14.5` 不吃。⑤ **★ 两条预设基线 1,089,427 / 2,339,258 一位未动**（闸1b 三处逐字）。⑥ 规模：`DATA_BUFFS` **542**（−2 C3 静态 ＋2 固有）｜`rules` **376 → 377**（凌阳 7→8）｜卡网 **1165 → 1173**｜`test-engine` **537 → 539**（+C538 四组／+C539 六组；C284 名单按事实改口、C316 清单 10→9）｜`relock.oldValues` **7 组 / 45 处**。⑦ **验收（一条命令）**：`verify-all --tag v494-final --vs-archive _backup\v493-纯接线\post\fp-archive-8e81045.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 30.2s**（指纹 2935／差 0；`baseline-run` **1173/1173** exit 0 + 闸0/闸1b/闸2 17/17；`test-engine` **539 项** exit 0；schema **H=0** W 75；⑥⑦ 0；rb 0；`phase-fields` 377 条踩点 0；`domtest` 9/9）。★ **`vs-archive` 差异 0 = 部分构造性的 0**：白芷在 `AXES` 但门关（Δ0），**秧秧/凌阳不在 `AXES`（33 段）** ⇒ 本批唯一的真实数字差一格都进不了指纹（D205 第一种缺口）。⑧ **反向 3 档**（每机制一档，定向 `--only baseline-run,test-engine`，逐档 `sha256` 逐位还原 `AA02CB9A…CEE7`/275,049 B／`C4BA352B…F4B5`/594,764 B）：B-30 摘 `needFlag` ⇒ **1166/1173** ＋ C284/C316/C538 红｜B-32 `value` 0.08→0.16 ⇒ **1166/1173** ＋ C538 红｜C3 `end:"res.sfx"`→`"t"` ⇒ **1169/1173** ＋ C539 红。⑨ **两档 `test-engine` 串行**：完全访问档 `539 项 / exit 0` → **沙箱档子会话 `016af3d2a219601f5a`**（`workspace-write`，起跑前自证三个文件 sha256 全 MATCH ⇒ 现场是已修态；**`全部通过 (539 项)`／`EXIT=0`／`FAIL` 0**，唯一跳过 = **C454 的 CLI 子判据 `EPERM spawnSync`**，**跳过 ≠ 通过**，CLI 层由完全访问档补齐）。⑩ **纪律 26 号 §4.97 / D330~D332**（D330 窗口时长可以从**同一条技能的 `skillInfo`** 来、窗尾用 `end` 不许写「每击 `if`+`dur`」｜D331 把「条件列手填」改成窗口后既有卡可一位不动，但要先统计条件列被填过几次再定性｜D332 读 `atk` 必须自带读数（公共 `axis470` 不返回 atk）⇒ `NaN` 在 `&&` 里「静默红」）；`baseline-gen` **只跑 1 次**；报告 `_work\v494-纯接线收尾与凌阳C3.md`；112 号 **§7.20**；备份 `_backup\v494-纯接线收尾\pre\`；登记 **J-63**（天籁生命周期未建模）／**J-64**（规则侧 buff 吃不掉 `offBuffs`）／**J-65**（凌阳/秧秧不在指纹 `AXES`）；**提交 `515ff72`**（84 files / +6,339 / −5,918）＋ post 档 `_backup\v494-纯接线收尾\post\fp-archive-515ff72.json`（提交后 `verify-all --tag v494-post` ⇒ **9 通过 / 0 失败**）。**）**｜上一档 **v493（2026-11-25；**M3 剩余「纯接线」第 2 批 6 条固有（v492 §10 交接清单按量级取前 6）：忌炎【蕴风集流】／忌炎【垂天平澜】／卡卡罗【喋血觉悟】／凌阳【狮班免掠】／吟霖【目标专注】（一句两半）／丹瑾【绯光】（前半）** —— ① **纯数据，`鸣潮伤害模拟器.html` 一字未动**（sha256 `B7F84F07…00E41` / 982,469 B 逐位相同）；`data\增益-BUFFS.js` **535 → 542 条**（+7）：`jy_pass_cdm`（**`zone:"cdm"`** 爆伤+12%/8s/`skill:"任意"`）｜`jy_pass_atk`（atk+10%/15s/`变1`）｜`kk_pass_skill`（`skill`+`type:"共鸣解放"`+10%/15s/`z11`）｜`ly_pass_dmg`（`dmg`+`onlySkills:["变1"]`50%/`dur:999`）｜`yl_pass_focus_dmg`／`yl_pass_focus_atk`（`cond:{缚罪标记>=1}`+`needFlag`）｜`dj_pass_gz`（`dmg`+`onlySkills:[e11,e12]`20%/`cond:{闪避反击>=1}`+`needFlag`）；`data\机制-状态.js` 只多 **1 个术语 `闪避反击`**（17 → 18，`rules` 376 不变）。② **数字（全量，官方轴）**：忌炎 `@c0/c1` 128,284.828 → **134,499.372（+6,214.544／+4.8443%）**（其中 cdm 那半单独 **+4,903.077／3.8220%**、atk 那半 **+1,311.467**）、`@c3` +4.7093%、`@c6` +4.8763%｜卡卡罗 `@c0/c1/c3` 188,083.187 → **192,028.592（+3,945.405／+2.0977%）**、`@c6` +2.0666%｜凌阳 `@c0/c1/c3` 140,029.305 → **142,386.281（+2,356.976／+1.6832%）**｜吟霖／丹瑾 **官方轴 Δ0 = 条件不达**（轴行条件列不填 ⇒ 门关，可解释的 0）。**逐条自算（D187）**：cdm 用「value 0→0.24」两档反解 `crit 0.779` ⇒ `0.12×0.779 = 0.093480` 逐位、`cdm 2.856`、前 6 行比值恒 `1.038220248`；atk `Δatk 102.400 = 0.10×白字 1024` 逐位、行级比值 = `1+102.4/atk`；卡卡罗 `Δdm 0.100000` 只落共鸣解放两行、重击/变奏/协奏 Δ0 但**带账本**（`type` 限定正证）；凌阳 `Δdm 0.500000` 只落 `变1`（`1.182481752 = 3.24/2.74`）；吟霖门开档 `e11` 比值 = **两乘区乘积**（`(1+0.1/1.919)×(2553.5/2463.5) = 1.090547634`）；丹瑾 `1.099058940 = 2.219/2.019`。③ **卡网 1156 → 1165**（+8 成对轴 +1 白吃卡）：`jyAtkIn/Out` 31,330/30,635｜`kkSklIn/Out` 56,185/54,690｜`ylFocusOn/Off` 34,913/32,962｜`djGzOn/Off` 34,684/34,128｜**白吃档** `comp/散华~忌炎~凌阳/变1/passNotTeam` 比值**精确 ×1**、账本无两条 id（B-23/B-03 无「有/无事件」两臂 ⇒ 只能做白吃档，**D310/D329**）。④ **★ 两条预设基线一位未动**：1,089,426.575757075／2,339,257.704993412（闸1b 三处逐字）。⑤ **验收**：`verify-all --tag v493-final --vs-archive _backup\v492-纯接线\post\fp-archive-ea9eff8.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 30.8s**（指纹 2935／差 0；`baseline-run` **1165/1165** exit 0 + 闸0/闸1/闸1b/闸1c/闸2 17/17；`test-engine` **537 项** exit 0；schema H=0 W 75；⑥⑦ 0；rb 0；`phase-fields` 376 条踩点 0；domtest 9/9）；**`vs-archive` 差异 0 是构造性的 0**（`AXES` 里只有丹瑾、而她是条件门；三个大数字一格都没进指纹 ⇒ **不许当「没改数字」的证据**）。⑥ **反向 6 档**（每条一档，定向 `--only baseline-run,test-engine`，逐档 `sha256 D9DF3A30…2C92D2／271,180 B` 逐位还原）：cdm value 0.12→0.20 ⇒ 1150/1165＋C537②｜atk 0.10→0.20 ⇒ 1157｜摘 `type` ⇒ 1156｜摘 `onlySkills` ⇒ 1139（26 张）｜吟霖摘门 ⇒ 1160（**`ylFocusOn` 不漂 = 成对卡不对称正是证据**）｜丹瑾摘门 ⇒ 1157＋闸2 掉到 11/17。⑦ **两档 `test-engine` 串行**：完全访问档 + 沙箱档子会话 `a59345e927004d9b0f`（**两档都 `全部通过 (537 项)`、退出码都实测 0**；唯一跳过 = C454 的 CLI 子判据 `EPERM`，**跳过≠通过**）。⑧ **纪律 26 号 §4.96 / D327~D329**（D327 一行吃 N 个乘区时自算右侧必须是 N 项**乘积**；D328 带 `setOverride` 的卡必须用**同一份换过套装的 spec** 复跑比对；D329 `skill:"任意"`+`dur` 的自刷新条目 **`dur` 结构性不可观测** ⇒ 反向只能改 `value`／触发面／归属，卡网只能做白吃档）。⑨ `baseline-gen` **只跑 1 次**（生成前先 `baseline-run` 做漂移预检，一次列出会漂的 26 张卡 ⇒ 只改 1 处手写 `expectExact`）；`relock.oldValues` **18 组 / 195 处**；`test-engine` **536 → 537**（+C537 八组；C284 真条件门清单 11→**14**、C503/C505 套装门绝对值按事实改口 `165,249.231→169,194.636`／`124,349.615→130,238.112`）。⑩ 登记：**J-60**（自刷新条目 `dur` 不可观测，按原文写 8 但无闸能验）／**J-61**（B-01「闪避反击触发」只能手填术语，需编队层标触发来源）／**J-62**（「官方轴 Δ0 = 条件不达」要不要默认开门 = 改轴口径会动基线）；**未做交下批**：**B-30 白芷 0.851%／B-32 秧秧 0.329%**；报告 `_work\v493-纯接线.md`；112 号 **§7.19**；备份 `_backup\v493-纯接线\pre\`；**提交 `8e81045`**（95 files / +5,795 / −2,614）＋ post 档 `_backup\v493-纯接线\post\fp-archive-8e81045.json`（提交后复跑 `verify-all --tag v493-post` ⇒ 9 通过 / 0 失败）。**）**｜上一档 **v492（2026-11-25；**M3 剩余「纯接线」5 条固有：维里奈【自然的献礼】／吟霖【浸渍痛楚】／安可【咩咩加油歌】／丹瑾【盈溢】／莫特斐【密接和应】** —— ① **纯数据，`鸣潮伤害模拟器.html` 一字未动**（sha256 `B7F84F07…00E41` 逐位相同）；`data\增益-BUFFS.js` **530 → 535 条**（+5）：`wln_pass_atk`（atk+20%/20s/**team:true**/触发 `z11,空11~13,r1,延1`）｜`yl_pass_crit`（crit+15%/5s/`e01`）｜`ake_pass_melt`（热熔+10%/10s/`e01,e21`）｜`dj_pass_hv`（技能增伤+`type:"重击"`30%/5s/`e21~e23`）｜`mtf_pass_dmg`（`dmg`+`onlySkills:["e11"]`25%/8s/触发 `e01`）。② **数字（全量，官方轴 @c0）**：维里奈 17,493→**18,352（+859／+4.9105%）**、吟霖 104,498→**109,613（+5,115／+4.8948%）**、安可 145,919→**152,079（+6,160／+4.2215%）**、丹瑾 72,273→**74,974（+2,701／+3.7372%）**、莫特斐 40,840→**42,495（+1,655／+4.0524%）**；**逐条自算**：维里奈 Δatk 恒 **167.4 = 0.2×白字 837**（行级比值随该行 atk 分母变：1.0678195／1.0645369）、吟霖 critExp 2.6634→2.8100（`0.15×1.81` 被 `min(1,crit)` 夹到 **0.14661**，有效 crit 8.10%）、安可 Δdm **0.10**、丹瑾 Δdm **0.30**（1.1072194=1+0.3/2.798）、莫特斐 Δdm **0.25**（1.1302762=1+0.25/1.919）。③ **成对卡 10 张**（全 `rotation.extra`，判据 = 触发行动、只挪观测行时刻，D321/D306/D309）：`wlnAtkIn/Out` 7,415/7,276｜`ylCritIn/Out` 16,417/16,105｜`akeMeltIn/Out` 41,339/41,057｜`djHvIn/Out` 44,731/40,872｜`mtfSongIn/Out` 24,296/22,641。④ **★ 两条预设基线一位未动**：1,089,426.575757075 / 2,339,257.704993412（闸1b 三处逐字）。⑤ **验收**：`verify-all --tag v492-final --vs-archive _backup\v491-M3剩余\post\fp-archive-4dce4e6.json` ⇒ **8 通过 / 1 失败 / 0 跳过 · 29.0s**（`baseline-run` **1156/1156** exit 0 + 闸0/闸1/闸1b/闸1c/闸2 17/17；`test-engine` **536 项** exit 0；schema H=0 W 75；⑥⑦ 0；rb 0；`phase-fields` 376 条踩点 0；domtest 9/9）；**唯一失败 = `vs-archive` 45 行（未登记 45）/ 硬失败 52 = 真实数字差**，逐行归因 = 丹瑾 41 行 + 安可 12 行（每行 `buffs` 只多那条新条目），**不许为重存档**。⑥ **反向 5 档**（每条一档，定向 `--only baseline-run,test-engine`，逐档 `sha256 0188AC88…19F7A／262,975 B` 逐位还原）：摘 `team` ⇒ **1156/1156 全绿**（★ 卡网看不见这一半）＋C536；`dur` 5→999 ⇒ 1144/1156（12 张）；`value` 0.1→0.2 ⇒ 1148/1156（8 张）；摘 `type:"重击"` ⇒ 1149/1156（7 张）+ 闸2 14/17；摘 `onlySkills` ⇒ 1150/1156（6 张）。⑦ **哪些闸吃不到**：指纹里**没有** 维里奈／吟霖／莫特斐（`AXES` 32 段名单实测）⇒ 三条结构性看不见（D205 第一种缺口）；既有卡**看不见 `team:true`**。⑧ **纪律 26 号 §4.95 / D323~D326**（D323 同一字面量重名 `extra` 键静默覆盖 ⇒ `baseline-gen` 白跑一次；D324 断言比账本 id 要比**集合**不比顺序；D325 自算读面板量必须与跑轴同一 `installPanels` 域；D326 近上限属性要带 `min(1,·)` 夹取）。⑨ `baseline-gen` **跑了 3 次**（踩 D323 + 手写 `expectExact` 末位漂 2.4e-8），每次先 `git checkout -- _scripts/baseline`；`relock.oldValues` **24 组 / 317 处**；卡网 **1146 → 1156**（rotations 325 → 335）。⑩ 登记：**J-58**（吟霖「使用…后」自含口径）／**J-59**（维里奈「空中攻击星星绽放」= 整套三段？）；报告 `_work\v492-纯接线.md`；112 号 **§7.18**；备份 `_backup\v492-纯接线\pre\`。**）**｜上一档 **v491（2026-11-25；**M3 剩余两条机制：J-53 凌阳 `r1`【狮子奋迅】冷凝+50%/14 秒 ＋ J-54 凌阳 C6 补「行狮状态」门** —— ① **纯数据，`鸣潮伤害模拟器.html` 一字未动**（sha256 `B7F84F07…00E41` 逐位相同）。② **J-53**：原文 `1104.json` `skill[3].des`「…并受到**狮子奋迅**祝福。…凌阳的**冷凝伤害加成提升50%**」＋ `skillInfo`「狮子奋迅持续时间 **14** 秒」⇒ 静态条目 **`lx_sfx_elem`**（`chr:"凌阳"`/`skill:"r1"`/`dur:14`/`zone:"elem"`+`elemType:"冷凝"`/`0.50`/**不挂 team、不挂 scope**，原文「凌阳的…」= 自身型）；**自含 `r1` 自身那一击**（静态条目窗口从 `ev.t` 开，同族 `qx_pass_elem`/`bllyzy_p5b` 同一口径；差额已量化并登记 **J-55**）。③ **J-54 原文确有该限定**（`mingzuo[5]`「**处于共鸣回路行狮状态时**…」）⇒ 条目**从 BUFFS 搬到 `DATA_STATES.凌阳.rules` ⑥**（id 仍 `ch__6_skill_58`），门 = `if:"t <= res.xing"`；原因 = 静态 `resGate` 只读数值、读不了「时刻窗口」（**D319**）；不变量 = id 不变 ＋ **静态表同 id 条数 0**（C535 ① 硬断言，防双算）。④ **数字（全量）**：凌阳 `@c0/@c1/@c3` 125,988.685 → **140,029.305（+14,040.620／+11.1443%）**、`@c6` 143,169.838 → **159,581.423（+11.4630%）**；三行（`r1`/`变1`/`延1`）**同一系数 ×1.223350953 = 1+0.5/2.238350**（D320）；J-54 行狮内 `a11` **11,841.748** vs 外 **8,070.491**（ΔdmgMult **1.000000000**、比值 **1.467289720 = 1+1.0/2.14**）。⑤ **成对卡 6 张**（全 `rotation.extra`，判据 = **只挪时刻**，D321）：`lxSfxOn` 68,518／`lxSfxOff` 59,191｜`lxDurIn` 64,936／`lxDurOut` 57,966（**14.0 vs 14.5 = 14 秒边界的唯一鉴别点**）｜`lyC6In` 30,379／`lyC6Out` 26,607。⑥ **★ 两条预设基线一位未动**（1,089,426.575757075／2,339,257.704993412，闸1b 三处逐字）。⑦ 规模：`DATA_BUFFS` **530 不变**（−静态 C6 ＋`lx_sfx_elem`）｜`rules` **375 → 376**｜卡网 **1140 → 1146**｜`test-engine` **533 → 535**（+C534/C535）｜`relock.oldValues` **8 组 / 84 处**。⑧ **反向两档（定向 `--only baseline-run,test-engine`，逐位还原）**：`value` 0.50→0.60 ⇒ **1136/1146**（10 张）+ C534 红（`ΔdmgMult=0.6` 须 0.5）+ C511 连带｜C6 `if`→`"true"` ⇒ **1145/1146（只 `lyC6Out`）** + C535 红。⑨ **验收：`verify-all --tag v491-final --vs-archive 本批 pre 档` ⇒ 9 项 9 通过 / 0 失败 / 0 跳过 · 28.9s**（指纹 2935／差 0、vs-archive 差异 0、`baseline-run` **1146/1146** exit 0 + 闸0/闸1/闸1b/闸1c/闸2 17/17、`test-engine` **535 项** exit 0、schema H=0 W 74、⑥⑦ 0、rb 0、`phase-fields` 376 条踩点 0、domtest 9/9）；**两档 test-engine 串行**：完全访问档 + 沙箱档子会话 `ae4cc2800026265030`（**两档都 `全部通过 (535 项)`、退出码都实测 0**，唯一跳过 = C454 CLI `EPERM`，**跳过≠通过**）。⑩ **哪些闸吃不到（照实）**：**指纹/`--vs-archive` = 构造性的 0 —— 凌阳不在 `AXES` 32 段轴里**（D205 第一种缺口）｜既有卡看不见 J-54 的门（`z14` 全在行狮窗内）⇒ 只有新成对卡 + C535 守。⑪ **`baseline-gen` 跑了 2 次**：第 1 次的 `lxDurIn/Out` 只有 2 步 ⇒ `baseline-run` **闸1 ✗「输出轴至少 3 步」、整道闸 exit 1**（末行汇总仍 `1146/1146 通过` ⇒ 极易误读，**D322**）⇒ `git checkout` 还原卡面后加中性行 `e01` 重跑一次（**副作用照实记**：这两个新文件的 `oldValues` from→to 是「2 步版 → 3 步版」）。⑫ **③ 纯接线项一条未做**（理由：再改数据要再跑 `baseline-gen` ⇒ 会清空本批 `oldValues`，结构性冲突）⇒ 13 条清单交下批。纪律 **26 号 §4.94 / D319~D322**；报告 `_work\v491-M3剩余.md`；112 号 **§7.17** 回执（J-53/J-54 结案 + J-55~J-57 新登记）；备份 `_backup\v491-M3剩余\pre\`。**）｜上一档 **v490（2026-11-25；**`_scripts\verify-all.mjs` 一键验收闸（九道确定性闸收成一条命令，只吐一页摘要 + 失败上下文，明细落 `_work\verify\<tag>\*.log` ＋ `summary.json`）** —— ① **不碰机制数据**：`data\增益-BUFFS.js`（sha256 `FAB6C1FA…BD9FEB`／254,924 B）、`data\机制-状态.js`（`1C791178…27BF3`）、`鸣潮伤害模拟器.html`（`B7F84F07…00E41`）**一位未动**；档2/档3 的临时改坏**逐位还原**（sha256 == 改前、`git diff` 空）。② **一条命令 29s**：`fingerprint`／`vs-archive`／`baseline-run`／`test-engine`／`schema-check`／`audit-duplicates`／`audit-role-branches --strict`／`phase-fields`／`domtest` 串行共享同一棵树，**每闸独立 600s 超时、stdout+stderr 全捕 + 退出码记录**；开关 `--tag/--only/--quiet/--json/--vs-archive/--intent-diff/--timeout/--selftest`。③ **判据写死成内容判据（D316）**：`vs-archive` 只认工具那行「差异行 N（登记 R / 未登记 U）｜硬失败 H」⇒ **未登记 0 且 硬失败 0 = PASS（标注「已归因 N 行」）**，解析不出降 `[WARN]`，**不照抄退出码**。④ **四档反向验证（每档 sha256 逐位还原）**：干净树 **8 通过/1 失败**（`vs-archive` 真红：最新存档 = `_backup\v489-鬼护与sxbazm\pre\fp-archive-814d081.json`（tag v488）⇒ 差异 8 行（登记 0）/硬失败 12 = v489 景燃四链 8 行）｜同树对「当前态存档」**差异 0／9 项全通过**｜`value` 0.15→0.16 ⇒ `baseline-run` **1122/1140**（点名 `case/布兰特/a11`）+ `test-engine` **FAIL C530**｜`zone:"elem"→"elemX"` ⇒ `schema-check` **H=1**（`[H/S1] blt_pass_melt zone="elemX" 不在引擎白名单`）+ `audit-duplicates` **⑥=1**｜还原后复跑回到档1 同构。⑤ **`--selftest` 26 条判定自证**（合成输出两头钉，含「exit 1 但全部已归因 ⇒ PASS」一条）当场抓出两个真判据 bug。⑥ **与手跑逐字并列一致**：`migrate-fingerprint --vs-archive`＝差异行 8（登记 0/未登记 8）/硬失败 12/exit 1；`baseline-run`＝1140/1140・闸0 ✓・闸2 17/17・exit 0；`test-engine`＝全部通过 (533 项)・exit 0。⑦ **`--vs-archive` 的口径（最难的一处）**：内容级登记只接受**账本差** ⇒ 真实数字差**结构上不可登记**，这条闸对「数字变了」永远判红（= v458 §9「人工逐行归因」），**不许改闸**；建议每批提交后立刻拍 post 档。⑧ **省 token**：九道闸原先 9 次调用 + 9 份输出进上下文（`baseline-run` 41 行／`test-engine` 544 行）⇒ 现在 **1 次调用 + 11 行**。纪律 **26 号 §4.93 / D316~D318**；报告 `_work\v490-verify-all.md`；备份 `_backup\v490-verify-all\pre\`。**）｜上一档 **v489（2026-11-25；**J-2 景燃【鬼护】→【祸兮福兮】50 层 ＋ `sxbazm` 3 件套（J-14 反例）＋ **省 token 纪律入规范** —— ① **html 三处**（依据 = 经理裁决，非用户）：`Mech.onShield`（护盾事件派发：`shieldSelf` 只给收盾者 / `shieldTeam` 只给其余角色）＋ `_shEvRecv` 标记点 ＋ **`ensureChar` 第二分支补 `shieldOnHit` 复制**（真缺口：数据表里景燃一直有【画地】配置，第二分支漏复制 ⇒ 非预置角色拿不到）。② **鬼护资源** `res{gh(max50)/ghx(max50)/lx}` ＋ 7 条规则（进战 25/敛神｜延奏得敛神｜C3 +5｜自身获盾 +1 `shieldSelf` icd0.5｜队友获盾 +2／+15&移除敛神 `shieldTeam`｜`变1` `after` 转化｜每层 `beforeHit` `min(0.025, 0.0005×life/1000)×ghx`）；【画地】**不在数据侧**（事件驱动，走 `shieldOnHit`）。③ ★ **教训（被驳回一次）**：把「0.5 秒」当护盾产生周期写成定时合成规则 ⇒ 没造成伤害也加层（虚高）；正解 = 挂在真实护盾事件上，并造鉴别卡「窗内不造成伤害 ⇒ 一层不加」（`ghNoHit` 对照臂与 `ghSelfOnly` 逐位相等）。④ **8 行归因**（指纹 `--vs-archive` 对 v488 归档，exit 1）：景燃 4 链的 `延1`/`z01` 两行，Δ 之和 == 累计 Δ；自算 = **50 层 × 0.018101 = 0.90505**（该轴 life 36202）；退回本批改动 **差 0 已实测**（干净 worktree vs 同一归档）。⑤ **两条基线一位未动** 1089427／2339258（改前改后各测一次）；`baseline-run` **1140/1140**；`test-engine` 两档 **533 项 exit 0**；schema **H 0**（W = S3 73/S4 1 不新增）；`phase-fields` exit 0；rb 0；`domtest` 9/9。⑥ **sxbazm p3** 走 `DATA_STATES_GENERIC`，判据 = 轴级输入 `resEnergy`（默认 0，依据三条）；边际实测 景燃 +5.152%／西格莉卡 +33.662%（v459 的 +4.19~4.49% 是旧口径）。⑦ **省 token 纪律**（Wu 批准试验）已进 `AGENTS.md` ＋ 113 号 §11：输出重定向只读摘要／定向子集+末尾全量；**护栏 = 不许少跑闸、归因仍全量**。纪律 26 号 **§4.92 / D313~D315**。**）**｜**v488（2026-11-24；**M3 剩余 A 类第二批：**B-04 凌阳固有【勤修苦练】＋ B-20 布兰特固有【迎海投火的决意】** —— ① **★ 先核「待判」是不是真待判**（派单点名）：**J-9 早已判过「无条件常驻」**（112 号 **§1.9 末**「能判 = 无条件常驻」＋ **经理追认 2026-11-23**「状态改已判」＋ **§7 总表第 49 行**「已判」＋ v457 §2.3「判得了，不留两可」）⇒ **直接执行、不重新挂起**；**v487 §7.14 写成「维持待判 ⇒ 不做 B-20」是误读**（按 D207③ 不改 v487 历史正文，只在 112 号 §7.15 更正并附出处）。**J-10 同样早已判「做」**（§1.10 末：锚点按原文动作词 + 既有施放类型口径）⇒ 锚点 = `z14`、开窗 = `z11`。② **B-04 落地（纯数据）**：`DATA_STATES.凌阳` 加 `res{xing,sfx,ps3}`（三个时刻，`init:-99`）＋ **5 条规则**：`z11`→行狮 **5 秒**（`t <= res.sfx` 时 **10 秒**）／`r1`→`sfx = t+14`（skillInfo「狮子奋迅持续时间 14」）／`when.cast:"普攻"`→`ps3 = t+3`／`z14` 且两窗都开 → `append{skill:"z14", times:1, mult:"1.5*mainMult"}`（=165.76×150%=**248.64**，追加段沿用 z14 的「共鸣技能/冷凝」）／用掉即清 `ps3:"-99"`。**不造狮魂资源**（原文直接给了「可维持 5 秒/最多 10 秒」，回复量缺数 ⇒ 建窗口不造资源，**D311**）。③ **B-20 落地**：静态 **`blt_pass_melt`**（`chr:"布兰特"`/`skill:"任意"`/`dur:999`/`elem`+**热熔**/0.15，**不锁 `onlySkills`**、**不挂 `team`**）；抗打断那半句量侧 0 读者 ⇒ 不建只登记。④ **数字（逐条隔离）**：凌阳 `@c0/@c1/@c3` **112,317.790 → 125,988.685（+13,670.895／+12.1713%）**、`@c6` 129,498.943→**143,169.838**，命中行 **8→9**；**归因自算 = 1.5 × 该行 z14（9,113.930×1.5 逐位）**；布兰特 `@c0/@c1` **84,783.556 → 94,601.273（+11.5797%）**、`@c3` +11.4416%、`@c6` +10.4244%、`@c6.erHigh` +8.626%；景燃 4 张轴各 **+5,521.293**（只变布兰特 a11 那一行）。⑤ **★ 两条预设基线一位未动**（1,089,426.575757075／2,339,257.704993412，闸1b 三处逐字）。⑥ **成对卡 6 张**：凌阳 5 条轴（`lyXing` 正档 / `lyNoXing` 只关行狮门 / `lyNoPs` 只关 3 秒窗 / `lySfx10` ↔ `lySfx5` 10 秒 vs 5 秒档，观测行都只能是 `z14` 本身）+ 布兰特 **白吃档** `comp/炽霞~布兰特/z2/passNotTeam`（精确 ×1、炽霞账本无该 id；**无条件常驻条目没有「有/无事件」两臂 ⇒ 卡网只能做白吃档，D310**）。⑦ **规模**：`DATA_BUFFS` **529 → 530**｜`rules` **350 → 355**（含通用块 8 ⇒ 合计 **358 → 363**）｜卡网 **1129 → 1135**｜`test-engine` **529 → 531**（+C530/C531；**C314 的 append 计数 10→11 按事实更新**）。⑧ **反向三档（串行、真树、sha256 逐位还原）**：摘 `blt_pass_melt` ⇒ **1117/1135**（18 张）+ C530 红（抛 `"undefined" is not valid JSON` = 真异常判红）｜凌阳 append `if`→false ⇒ **1129/1135**（6 张）+ C531/C511 红｜行狮 `xing` 改 `t+5`（去掉 10 秒档）⇒ **1134/1135**（**只 `lySfx10`**）+ C531 ① 红。⑨ **验收**：指纹 **exit 0／2935／32 角色／125 段轴／差 0**；`--vs-archive`（v487 存档 `fp-archive-2aecaae.json`）裸跑 **exit 1／8 行／8 硬失败 = 全是账本差**（`buffIds`/`buffs` 各多 `blt_pass_melt`，**每轴累计 ===**）⇒ `--intent-diff`（同时给两个 SymDiffExactly，`scope.axes:["景燃"]`）**exit 0／登记 8／未登记 0／硬失败 0**；**归因闭环 R0**：退回两个数据文件 ⇒ `--vs-archive` **差异 0／exit 0**；`baseline-run` **1135/1135 · exit 0**（闸0 60/318/296/172/288/1·文件面 378；闸1b 三处逐字；闸2 **17/17**）；`test-engine` **两档串行均 `全部通过 (531 项)`、退出码都实测 0**（沙箱档见报告 §11，唯一跳过 = C454 CLI `EPERM`，**跳过≠通过**）；schema **H=0**（W S3 73／S4 1 不新增，BUFFS 530）；`phase-fields` PASS（**363** rules／踩点 0）；⑥⑦无；rb `--strict` 0；`domtest` **9/9**。⑩ **登记**：**J-9／J-10 结案**｜**J-53（新）**凌阳 `r1`【狮子奋迅】冷凝+50%/14 秒**全库 0 条目**（本批只用了它的时长当 `sfx` 时间戳）｜**J-54（新）**凌阳 C6 缺「行狮状态」门（现在有能力补，会动 case 卡）。纪律 **26 号 §4.91 / D310~D312**；报告 `_work\v488-凌阳布兰特.md`；112 号 **§7.15** 回执；备份 `_backup\v488-凌阳布兰特\pre\`；**`鸣潮伤害模拟器.html` 一字未动**（sha256 `0C4777A1…CBFFB63` 逐位相同）；未做交下批：J-53／J-54／J-2 景燃鬼护 50 层 +6.572%／`sxbazm` +4.19~4.49% ＋ **12 条 0.33~4.9% 纯接线项**。**）**；上一档 **v487（2026-11-24；**M3 剩余 A 类·角色固有三条：千咲【终点在此处】／菲比【启示】／桃祈【护心】** —— ① **落区判据按你自己写的三句**（「伤害提升/加成」→ 增伤区按限定语；「倍率提升」→ `mult`；**无「倍率」二字不是 `mult`**）⇒ 三条全部落**增伤/防御区**、无一条是 mult。② 落地：`qx_pass_elem`（`skills:["变1","r31"]`/12s/湮灭 0.20，**不挂 `team`**——原文没写队伍，D246）｜`DATA_STATES.菲比.rules` ⑩（`if:"res.shuzui || res.gaojie"`+`add:{elem:0.12}`，**布尔旗标门只能用规则**，静态 `resGate` 读不到 flag，D307）｜`tq_pass_def`（`requires:"shield"`/`defPct` 0.15/`state:null` = 不冒充供体，D305 的反面）。③ **数字（逐条隔离）**：千咲 `99,710.976 → 108,923.540`（**+9.239%**）｜菲比 `@c0 192,758.992 → 205,345.495`（**+6.530%**）、`@c1` +7.399%、`@c3/@c6` +6.885%｜桃祈 `@c0/@c1 33,264.368 → 35,445.768`（**+6.560%**）、`@c3` +8.13%、`@c6 55,403.748 → 58,927.623`（**+6.360%**）。④ **两条预设基线一位未动**（1,089,426.575757075／2,339,257.704993412）—— 原因**可解释的 0**：赞菲光轴里菲比 `t=0.18` 先打 `r1`（`fy += 30`）再打 `e11`，而进【告解】的门是 `res.qy>=100 && res.fy<=0` ⇒ 被堵死；实测跑完 `plan_zanfei` 后菲比 21 条命中里带 `fei_pass_dyn` 的 **0 条**（登记 J-52）。⑤ **三张成对卡（观测行绝对差）**：千咲 `e11` 9,286.467 vs 8,456.948｜菲比 `a13` **3,398.097 vs 3,114.923（比值 1.090909091 = 1.2/1.1）**｜桃祈 `a11` 2,537.566 vs 2,245.220。⑥ **本批踩的两个新坑（都写成纪律）**：**触发行会引入混杂** —— 千咲开窗行用 `变1` 会点亮武器【昙切】（差集两条）、换 `r31` 才恰一条；菲比对照臂用 `a01` 缺 p5a 白名单（比值虚到 1.2213）、换 `z21` 回到 1.0909（D308）｜**观测行必须真的吃那个乘区** —— 护心落 `defPct`，拿 `z1`（攻击桶）当观测行两臂**逐位相同 9,849.995**，换 `a11` 才有 13.02%（D309）。⑦ 规模：`DATA_BUFFS` **+2**｜rules **357 → 358**｜卡网 **1123 → 1129**｜`test-engine` **526 → 529**（+C527/C528/C529；C499 期望 0.15→**0.27 = 0.15+0.12** 按事实更新，④ 反向前先临时关 ⑩ 保鉴别力）。⑧ 反向三档（串行、真树、sha256 逐位还原）：摘 `qx_pass_elem` **1126/1129**／摘启示规则 **1114/1129**／摘 `tq_pass_def` **1121/1129**；`--vs-archive` **exit 1／66 行／73 硬失败 = 真实数字差**，退回这两条 ⇒ **差异 0／exit 0**（逐行归因达标）。⑨ 验收：指纹 **exit 0／2935／差 0**｜`baseline-run` **1129/1129 · exit 0**（闸0 60/313/296/171/288/1、闸1 60/311/2、**闸1b 三处逐字**、闸1c 140、闸2 17/17）｜`test-engine` **两档串行均 `全部通过 (529 项)`、两档退出码都实测 0**（沙箱档子会话 `6243f56a1c7192dfe9`＋补退出码 `0e71183151cb3bee02`，唯一跳过 = C454 CLI `EPERM`，**跳过≠通过**）｜schema **H=0**（W 73/1 不新增）｜`phase-fields` PASS（**358** rules／踩点 0）｜⑥⑦无｜rb `--strict` 0｜domtest **9/9**｜重锁 `--relock=pending` ＋ **21 组 / 226 处 `oldValues`**。⑩ 登记：J-5 **可结**（你已给判据）／J-7·J-50 **部分落地**（3 链起有原文依据的 30 秒窗，0~2 链基础时长仍缺数）／J-9 维持待判（布兰特 B-20 **因此不做**）／**J-51**（菲比 `comp/…/atone-c1` 比值 3.947919→4.306821 属真机制变化，卡网形状待定）／**J-52**（预设轴排法让菲比永远进不了赦罪，要不要给她补排法 = 会动基线，需你拍板）。纪律 **26 号 §4.90 / D307~D309**；报告 `_work\v487-M3剩余角色.md`；112 号 **§7.14 回执**；**`鸣潮伤害模拟器.html` 一字未动**；未做（列清交下批）：**B-20 布兰特 +11.580%**、**B-04 凌阳 +12.402%**、**J-2 景燃鬼护 50 层 +6.572%**、**`sxbazm` +4.19~4.49%**，以及 12 条 0.33%~4.9% 的纯接线项。**）**；上一档 **v486（2026-11-24；**M3 角色机制批：治疗事件驱动乘区（112 号 J-4 事件侧）＋ 护盾供体 `st_tq_c1` 改正** —— ① **J-4 事件侧已落地（不改 html）**：判据「治疗/护盾会驱动某个乘区 buff 是否触发」要建的是**事件源**，全库唯一门 = `sd.heal`（`_healTrig` / `onAny:["heal"]` / `sd.heal && !ev.skipUtility` 三条通路）⇒ 按 appfeng 原文给 **6 角色 / 11 条技能**补 `heal`（布兰特 `r1`／坎特蕾拉 `a21~a25`+`a31`／白芷 `z1`／维里奈 `r1`／卜灵 `变1`／穗穗 `延1`），带 heal 技能 **18 条/9 角色 → 29 条/12 角色**；**量侧照旧不建**（Wu 2026-11-23 对 J-4 的结论；引擎四档无共鸣效率档 ⇒ ER 量记 0 + 98 号登记）。② **护盾供体查明并改正**：`st_tq_c1` 原文只是「攻防转换**获得的护盾量**提升 40%」（量侧 0 读者），旧写法 `state:"shield"+skill:"任意"+dur:999` = **1 链起永久有盾** ⇒ 把 C6 从「磐岩护壁持续期间」放大成全程；真供体 = **`e1`【固若金汤】的【磐岩护壁】**（队伍向、C3 延长至 30 秒）⇒ 由既有 `st_tq_c3`（`skill:"e1"/dur:30/chain:3`）承担。③ **数字（方向分开）**：撤销低估 卜灵 `rotation/卜灵` 21,010.804→**21,938.428（+927.624／+4.41%）**、维里奈 @c0/c1/c3 17,483.293→**17,493.480（+10.187）**、@c6 20,812.961→**20,824.512（+11.551）**；撤销虚高 `rotation/桃祈@c6` 57,093.887→**55,403.748（−1,690.139／−2.96%，与 v459 探针逐位相同）**、`case/桃祈/a11` c6 4,828.261→**3,966.071（−17.86%）**；穗穗 4 张**纯账本**（`wp:穗穗:0` 点亮，`延1` 在轴末 ⇒ 窗口覆盖型 0）。④ **+4 张成对卡**（`坎特蕾拉.healOn@c0`/`.healOff@c0`、`桃祈.pyShield@c6`/`.pyNoShield@c6`）⇒ 卡网 **1119 → 1123**；`test-engine` **524 → 526**（+C525 治疗门五组／+C526 护盾供体四组，C150 的供体引用改 `st_tq_c3`）。⑤ **★ 两条预设基线一位未动**：今折守 **1,089,426.575757075（1089427）／赞菲光 2,339,257.704993412（2339258）**（6 个角色都不在预设两队）。⑥ **反向三档实测**：删 `坎特蕾拉 a21.heal` ⇒ 卡网 **1122/1123** + C525 红；`state:"shield"` 塞回 `st_tq_c1` ⇒ **1118/1123**（5 张）+ C526 红而 schema **H 仍 0**；摘 `st_tq_c3` 的 `state` ⇒ **1120/1123** + **C526 与 C150 双红**；三档还原 `sha256` 逐位相同。⑦ **验收**：`baseline-run` **1123/1123**（闸0 60/307/296/171/288/1·文件面 367、闸1b 三处逐字、闸2 17/17）、`test-engine` **两档串行均 `全部通过 (526 项)`（退出码都实测 0；沙箱档唯一跳过 = C454 CLI 子判据 EPERM，跳过≠通过）**、指纹 exit 0/2935/32 角色/125 段轴/差 0、`--vs-archive`（v485 存档）**构造性的 0**、schema H=0（W 73/1 不新增）、`phase-fields` PASS（357 rules）、⑥⑦无、rb `--strict` 0、`domtest` 9/9。⑧ **登记**：**J-48**（自身治疗算不算「为友方提供治疗」：桃祈 `e1`／丹瑾 `z11,z12`／卡提希娅 `r1` 三条卡住）／**J-49**（布兰特 `a11` 的 C4 治疗：`heal` 无链门 + ER 量）／**J-50**（承接 J-7：『护心』防御+15% 仍未接线，窗口本批已腾出，只剩 0~2 链基础时长缺数）。纪律 **26 号 §4.89／D304~D306**；报告 `_work\v486-治疗与护盾驱动.md`；112 号 §7.13 回执；备份 `_backup\v486-治疗与护盾驱动\pre\`（含 html 逐位对照 + `fp-archive-53b6a90.json`）**；上一档 **v485（2026-11-24；**队伍型第二批：J-44 `yyynzw` p5 后半 ＋ J-34 `ygyczy` 整套** —— ① **J-44 纯数据接上（未改 html）**：`yyynzw_p5_next`（`chr:"*"`+`wear:true`+`forNext:true`+`elem/湮灭`+0.15+15s；`wear` 必须写 = v465 白吃坑）。② **J-34 三件事**：`forNext` ＋ **受益者本人**每点谐度破坏增幅→攻击 +0.3%、上限 15%（新原语 **`hbAdd:{per:0.003,cap:0.15}`**，落**命中遍** `zoneValOf`，与 v466 `erConv` 双半同源）＋ `untilLeave` 换人提前结束（配 `{chr}` id 模板 ⇒ 通配条目归属者取 `instOf`）。③ **html 四处（经理批方案 A）**：`panel.hb`／`zoneValOf` 的 `hbAdd`／`untilLeave` 的 `instOf` 兜底／`_hbOf` 单一口径。④ **装牙**：`schema-check` 的 `PANEL_API` +`hb`，并补真缺口 —— 通用声明块 `DATA_STATES_GENERIC.*.rules` 的 `panel.*` 判据此前一道闸都过不去（改前塞 `phase:"pre"`+`panel.hb` 仍 exit 0），补后 `hit/pre`、`hit/after` exit 1、`beforeHit` exit 0。⑤ **实测**：J-44 下一値 2.22→2.37（+0.15）／10s 照吃／18s 与非下一位 0；J-34 丹瑾 变1 7922.758→8516.326（hb10）／8912.037（hb50）／hb200 **== hb50**（上限）／关窗 == solo。⑥ **验收**：指纹 exit 0／2935／32／125／差 0；`--vs-archive` 差 0 行；`baseline-run` **1119/1119**；`test-engine` **两档均 `全部通过 (524 项)`、exit 0**（沙箱档子会话 `2adf089449d590e805`，唯一 EPERM = C454 的 CLI 子判据，已标「跳过≠通过」）；schema H=0（S3 W 73／S4 W 1 不新增）；`phase-fields` exit 0；rb `--strict` 0；`domtest` 9/9；**两条基线一位未动 1089427 / 2339258**。⑦ **登记**：J-44/J-34 结案；**J-47（新）**「下一个**变奏技能登场**的角色」引擎判不了（`forNext` 不判收件人那一行是不是变1）。纪律 **26 号 §4.88／D302~D303**。报告 `_work\v485-队伍型第二批.md`。）**队伍型专批·第一批：通用块 `seq` 合并 ＋ **J-43 `xjtdzl` p3 后半结案**（J-44/J-34 交第二批）** —— ① **任务一（其余前提）：`_defWithGen()` 补 `seq` 合并**（`鸣潮伤害模拟器.html` +11 行，其中 2 行逻辑）：v483 查证的「第六种静默丢弃」收口 —— `_seqOf`/`_seqInit`/`_seqPush` 只认 `st.def.seq`，而合并函数只并 `res`/`stack`/`rules` ⇒ 通用块写 `seq` 被丢掉（`seq.count` 恒 0 = 去重恒失效、新造虚高；`max` 退回 4；**不报错**）。语义与 `res`/`stack` **同构**（按名合并、**角色自己的优先**；`rules` 仍追加在后 ⇒ 既有规则下标与 ICD 账不挪位）。**装牙三层**：`schema-check` **S2 ⑤** 两条 H（声明了没人引用／引用了没声明）｜`test-engine` **C522 ②** 直读 `st.def.seq`（`max=40`、`st.seq.声骸=[]`、角色自己的 `max=7` 优先、还原逐位）｜反向：**摘掉那两行 ⇒ C522 抛 `Cannot read properties of undefined (reading '声骸')`、test-engine 失败 2 项 / exit 1**，还原后 `html sha256 ed184b22…b347` 逐位相同。**改前实测零数字影响**（现有通用块没人写 `seq`：`baseline-run` 1100/1100、schema exit 0）。② **任务二 = J-43 四件事全建模**（经理裁决「不许只做 4%×层数」）：`DATA_STATES_GENERIC` 新块 **`xjtdzl_p3b`**（`stack.声骸层` max4/30s/`decay:"none"` ＋ `buff{zone:"skill",type:"声骸技能",per:0.04,team:true,if:"t <= res.xjzdUntil"}` ＋ `res.xjzdUntil`（max 1e9/init −99）＋ `seq.声骸{max:40}` ＋ **3 条 `hit/pre/anyChr` 规则**：过期盘点→叠层+`seqPush{value:"evChr + 竖线 + code"}`→满层续期）；受益面 = **`stack.buff[].team:true`**（复用 `benefitOf`，没有新造第二套判据、没用自身型 `wear` 顶替）。实测（`dmgMult` 绝对差）：0 层 **1.72** → 3 层 **1.84（+0.12）**、4 层 **1.88（+0.16）**；同名第二次 vs 换成 `a01` **差 0**（不同名是 +0.04）；`z11@0.5→z11@40→q01@41` vs 对照 **差恰 0.04**（消失后同名可再叠）；`dzRefresh` vs `dzExpire` 的 45 秒行 **1.88 vs 1.72（差恰 0.16，满层刷新）**；队伍型三档 **0 / +0.08 / +0.16**（0/2/4 层，账本 id = `xjtdzl_p3b_仇远`）。③ **★ 观测口径（新纪律 D301）**：`stackStep` 在 `nowActive` 快照之后（D149 全库既有）⇒ **本击自己那一次施放不计入本击**，判据只能取「与对照卡的绝对差」（对照卡 = 把多出来的那次声骸施放换成 `a01`）；照直觉写期望值会全套假红（本批第一版就红在这）。④ **数字位移（逐条归因）**：`rotation/仇远@c0` 52,469 → **53,257（+788／+1.50%）**｜`西格莉卡@c0.xjWear` 56,295 → **56,891（+596／+1.06%）**｜`西格莉卡@c0.yiyi6` 267,674 → **271,740（+4,066／+1.52%）**｜`@c6.yiyi6` 343,509 → **349,226（+5,717／+1.66%）**｜两张 `comp/仇远~西格莉卡/z11` **纯账本（数字 0）**。`manifest.relock` = `pending` ＋ reason ＋ **`oldValues` 5 文件组 / 33 处**（仇远 5＋2、`西格莉卡.yiyi6@c0/c6` 各 10、`xjWear` 6；★ 如实记录：第一次 `baseline-gen` 后我又跑了一次 ⇒ `oldValues` 被清空，处理 = `git checkout -- _scripts/baseline/{cards,rotations,manifest.json,report}` 回 v483 卡面后**重跑一次**，恢复 5 组 33 处，**没有手改 manifest**）。⑤ **成对卡 +9 张**（仇远 `rotation.extra`）：`dzL1` **13,930**（0 层基准）／`dzL2` **48,365**（不同名 1 层）／`dzSame` **81,399**（同名不叠，q01 行与 `dzL2` 逐位相同 9,398.273）／`dzL5` **82,079**（4 层 + 第 5 次不超上限：q01 9,825.467 / q11 10,039.530）／`dzReset` **81,399**／`dzRefresh` **92,118**（45 秒仍 4 层）／`dzExpire` **81,224**（45 秒 0 层）／`dzTeam` **72,199**／`dzLazy` **66,247**（`sxbazm` 完整惰性，D258）。卡网 **1100 → 1109**。⑥ **验收（退出码全部实测）**：指纹 **exit 0／2935 行 / 32 角色 / 125 段轴／差异 0**；`--vs-archive`（改前存档 `fp-archive-6e871e2.json`）**exit 0／差异 0／硬失败 0 = 构造性的 0**（指纹轴跑默认配装，仇远默认套装不是 `xjtdzl`；故未启用 `--intent-diff`）；`baseline-run` **1109/1109 · exit 0**（闸0 60/303/296/161/288/1、文件面 363；**闸1b 三处逐字** 1089427／2339258；闸1 全部通过、闸2 **17/17**）；`test-engine` **两档串行均 `全部通过 (522 项)`、`TE_EXIT=0`**（主档本机 + **沙箱档子会话 `983410db5f1c91b653`**，无 EPERM 跳过）；schema **H=0**（S3 W 73／S4 W 1／S5 0 不新增，BUFFS **525** 不变）；`phase-fields` **exit 0**（**357 条 rules / 通用块 8 条**）；⑥⑦=无（rb `--strict` 0）；`domtest` **9/9**。⑦ **★ 两条预设基线一位不动**：今折守 **1,089,426.575757075（1089427）／赞菲光 2,339,257.704993412（2339258）**（仇远/西格莉卡都不在预设两队）。⑧ **一处旧断言按事实收窄（不是改判据变绿）**：C519 原断言「白吃卡账本无任何 `xjtdzl` id」，接上队伍型后半后**应当**出现 `xjtdzl_p3b_仇远` ⇒ 收窄成「无 `p3a_*`（自身型不得泄漏）＋有 `p3b_仇远`（队伍型应当可见）」，数字判据一字未动。⑨ **登记**：**J-43 结案**｜**J-46（新）**：同名去重键 = `evChr + 竖线 + code`（同一角色的同一条声骸技能），**两名队员佩戴同名首位声骸**时会各算一层（原文只允许一次，虚高方向）⇒ 引擎无「首位声骸名」表达式变量，不新造 html 变量、如实登记等裁决｜**J-44 / J-34 交队伍型专批第二批**（原因 = 拆批自主权/上下文预算；下批入口已写进报告 §4）。纪律 **26 号 §4.87 / D299~D301**；报告 `_work\v484-队伍型专批.md`；112 号 **v484 回执**；备份 `_backup\v484-队伍型专批\pre\`（**含 html** ＋ `fp-archive-6e871e2.json`））**；上一档 **v483（2026-11-24；**套装线收口：`xjtdzl`／`yyynzw`／`mtyxzd` 三套（v464 盘点剩下的最后 3 套）** —— ① **两处停点触发并报经理**（派单硬约束「p5 原文写『队伍中角色』或『下一个登场的角色』⇒ 停下报经理」）：`xjtdzl` p3 **后半**（队伍声骸技能 +4%×4层 + 同名声骸去重）= **J-43**、`yyynzw` p5 **后半**（下一个登场角色湮灭 +15% = `forNext`）= **J-44** ⇒ **两半未接、不用 `team:true` 顶替**。② **已接的三段都是自身型**：`xjtdzl_p3a_{chr}`（p3 前半「施放声骸技能时 自身重击伤害加成 +30%/4s」⇒ `zone:"skill"`+`type:"重击"`、触发 `skill:"声骸"`；本套**只有 p3**、无 p2/p5）；`DATA_STATES_GENERIC` 新块 **`yyynzw_p5`**（`whenSet:"yyynzw"`，1 条规则 `on:hit/phase:after when.skill:延1` + `append{skill:"延1",times:1,mult:480}` = 珂莱塔 C3 同形；**不写声明侧门** = S2 ④ 第二种形状）；`mtyxzd_p2_{chr}`（p2「生命提升10%」⇒ `zone:"hpPct"` —— `echoBonus()` 的 2 件套通道**按属性名**匹配，p2 无属性名 ⇒ 那条通道结构性走不到，D297）；**`mtyxzd` p5 早已由引擎 `applyShieldSets()` 承担**（v356 起）⇒ **本批不改 html**，只补 `mtShield`/`mtShieldOff` 两张成对卡。③ **规模**：`data\增益-BUFFS.js` **523 → 525 条**（两条都是 `chr:"*"`+`wear:true`+`{chr}` 模板）｜`data\机制-状态.js` `rules` **353 → 354**（通用块 4 → **5 条**）｜卡网 **1087 → 1100 张**（+6 输出轴 +7 对比卡）｜`test-engine` **518 → 521**（+C519/C520/C521，C504 的 `wear` 清单 25 → 27）｜`manifest.relock` **10 文件组 / 345 处**（仇远 6/1/63、景燃 35/35/35/42/114、西格莉卡.yiyi6 7/7）。④ **上界→真实（D234）**：`xjtdzl` **9.49% → 仇远 51,581.952 → 52,468.719（+1.7191%）**、`case/仇远/z11` **32,602.042 → 36,000.448（+10.4239%，三个重击行同一个 ×1.104239 = 1+0.30/2.878）**；`yyynzw` **6.67% → 现有卡 Δ0（可解释的 0：坎特蕾拉的轴里一次 `延1` 都没有）**，名单外见证 **椿 118,419.103 vs 92,706.330（+25,712.773／+27.734%）**、追加/主 = **480/329 逐位**；`mtyxzd` **3.51% → 景燃 @c0 +3.0944%／@c1 +3.1517%／@c3 +3.5129%／@c6 +3.4055%**（`@c3` 落回上界 = 换到「阴阳交错 +50/1000」那一档；0~2 链是阳变阴合 +36/1000）。⑤ **★ 两条预设基线一位不动**：今折守 `1,089,426.575757075`（1089427）、赞菲光 `2,339,257.704993412`（2339258）—— 三套的穿戴者（仇远／坎特蕾拉／景燃）都不在预设两队，闸1b 三处逐字。⑥ **反向自证 5 档**（串行、逐档 `sha256` 逐位还原 `增益-BUFFS.js EA7ECDEC…`／`机制-状态.js 80D45C75…`）：**摘 `xjtdzl_p3a_{chr}.wear` ⇒ 卡网 1100/1100 全绿、只有 C519 红**（★ D298：`wear` 那半卡网结构性吃不到）｜摘 `mtyxzd_p2_{chr}.wear` ⇒ **1096/1100**（`dur:999` 走 `preloadBuffs` ⇒ 队友账本多一条）+ C521｜`yyynzw` `whenSet` 改错 ⇒ 1097/1100 + C520｜`append.mult` 240 ⇒ 1098/1100 + C520｜`xjtdzl` value 0.40 ⇒ 1093/1100 + C519。⑦ **验收**：指纹 **exit 0／2935／差 0**；`--vs-archive`（改前存档 `fp-archive-b74fd4f.json`）**exit 0／差异 0／硬失败 0 = 构造性的 0**（三套都不在 `SET_BY_ELEM` 六条默认通路）；`baseline-run` **1100/1100**（闸0 60/296/160/288/294、闸1 60/292/2、闸1b 三处逐字、闸1c 140、闸2 **17/17**）；`test-engine` **两档串行均 521 项**（沙箱档子会话 `453f8b911a04f25323`，唯一跳过 = C454 CLI `EPERM`，**跳过 ≠ 通过**；该档退出码未实测捕获、按脚本逻辑判 0，已如实标注）；schema **H=0**（W S3 73／S4 1 不新增，BUFFS **525**）；`phase-fields` PASS（**354 条 rules，通用块 5 条**）；⑥⑦无；rb `--strict` 0；`domtest` **9/9**。⑧ **登记**：J-43（`xjtdzl` 后半队伍型）／J-44（`yyynzw` 后半 forNext）／J-45（`append` 沿用 `延1` 属性，非湮灭穿戴者口径缺口）／J-40 维持。**★ 经理裁决（2026-11-24 08:14，来自经理、不是用户）**：**J-44 并入「队伍型专批」与 J-34 一起做**；**J-43 不采纳「只接 4%×层数当上界」**（D234），改为先查 `seq` ⇒ 本批只读查证结论：**`seq` 语义上够用**（`if:"seq.<名单>.count(code)===0"`+`seqPush` = 去重／`seqClear` = 效果消失时重置／`stack` 的 `dur` 满层刷新 = 4 层才续期；先例 西格莉卡【日灵能量】`机制-状态.js:710`／v462【语义共鸣】`:722`／`seqClear`:716），**但通用块不合并 `seq`**：`_defWithGen()` 只合并 `res`/`stack`/`rules`（`html:4548~4560`）⇒ 通用块里写 `seq` 被**静默丢掉**（`max` 退回默认 4、`seq.count` 恒 0 ⇒ 去重恒失效、且不报错）⇒ 下一批先补这 2 行 html ＋ 断言 ＋ 反向自证，受益面用 `stack.buff[].team:true`，与 J-44 同批。**本批未改数据与 html**。纪律 **26 号 §4.86 / D296~D298**；报告 `_work\v483-套装收口三套.md`；备份 `_backup\v483-套装收口三套\pre\`（含 html 逐位对照 + `fp-archive-b74fd4f.json`））**；上一档 **v482（2026-11-24；`xlls`【落雪】迁通用 stack（**J-38**）＋ p5b「延长 4 秒 × 至多 6 次 × 0.5 秒 ICD」（**J-37**，改 html）** —— **改 html 4 处**（全在 `TL.triggerBuffs`）：`ext` 新增三个 **opt-in** 收窄 `own`（只认受益者本人的伤害，归属走 `instOf`+`chrSame`）／`noSelf`（**开窗那一击不自延长**，靠主循环新记的 `extFrom`）／`icd`（判据 `(t-last) < icd`、**0 容差**）＋ `kind:"dmg"`（触发面按「伤害类型 ∪ 施放类型」，与 `isActive` 的 `skill:"<类型词>"` 同一句）；主循环新建/过期重开时 `extN=0`、`extFrom=ev.t`、`extLast=null`（**窗内刷新不重置**）。**不写这些键的条目与 v433 逐位相同** ⇒ 武器那条与全部既有卡零漂移。**数据**：`DATA_STATES_GENERIC` 追加第 2 块 **`xlls_p5`**（`whenSet:"xlls"`／`stack.落雪` max1/15s/refresh（无 buff）／`res.luoxueIcd` init −99／3 条规则：获得(effectNotice+25s ICD)／清除·共鸣解放／清除·延奏），洛瑟菈/绯雪/穗穗 的 **9 条复制物理删除** ⇒ `rules` **359 → 353**（−9 +3）；`xlls_p5b_{chr}` 加 **`ext:{kind:"dmg",cast:"共鸣解放",plus:4,max:6,icd:0.5,noSelf:true,own:true}`**（上限 6+24=**30 秒**）。**等价（任务一）**：既有卡**一张没重生成**（`baseline-run` **1087/1087**、`relock.oldValues` **空**）、现场换回洛瑟菈逐角色写法 ⇒ `xlSnow` 轴 `cum 31859.320394606` 逐位相同 + 6 行 `dmg`+`buffIds` 逐位、`--vs-archive`（v481 存档，**全量**）**差异 0／硬失败 0／exit 0**。**卡网 1079 → 1087**（+4 成对轴 `xlExtSelf` **23,282**／`xlExtChain` **35,037**／`xlExtMax` **81,692**／`xlExtIcd` **44,610**（echoPath 数字档）+ 4 张官方 spec 同轴对照 **147,711／207,110／478,812／262,791**，C468④）。**★ 任务二的数字只在新卡上**（既有卡里没有「开窗后 6 秒内再来共鸣解放」的组合）⇒ 两条预设基线**一位不动**：今折守 1,089,426.575757075（1089427）／赞菲光 2,339,257.704993412（2339258），`BASELINE`/C5/manifest 账本 **0 改口**。**★ schema 一处判据调整（下面 112 号 J-38 有请复核项）**：S2 ④ 从「`whenSet` ⇒ 必须有 utility 套装门且被引用」改成**两种合法形状**（有门⇒必须被引用／无门⇒规则一处都不许引用），因为 `xlls` 的规则不需要声明侧门、补门会让 `xlls_own_{chr}` 进每个穿戴者的 `buffIds`（等价两件套当场作废）；另把 `resGate.res` 的「被谁声明过」扩到通用块（`_genDeclOf`），牙保留（两边都没声明仍判 H）。**反向 5 档**（串行、逐档 `sha256` 逐位还原 `CB122EBE…`／`6ED2B225…`）：摘 `noSelf` ⇒ 卡网 **1079/1087**｜摘 `icd` ⇒ 1085｜`max:99` ⇒ 1085｜**`kind:null` ⇒ 卡网 1087/1087 全绿 + schema H0 + 指纹差 0，只有 C518 ⑥ 抓得到**｜关掉通用块 ⇒ **1075/1087 + schema H2 + test 失败 4 项（C468/C515/C517/C518）**。**验收**：`test-engine` **518 项**（两档串行）、`baseline-run` **1087/1087**（闸0 60/288/296/154/288/1・文件面 348、闸1 60/286/2、闸1b 三处逐字、闸1c 140、闸2 **17/17**）、指纹 **exit 0／2935／差 0**、schema **H=0**（W S3 73／S4 1 不新增，BUFFS 523）、`phase-fields` PASS（**353 条 rules，通用块 4 条**）、⑥⑦无、rb 0、`domtest` **9/9**。**登记**：J-41（`xlls` 落雪对**名单外角色**「有状态机、无数字」—— 全库只有洛瑟菈/绯雪/穗穗 能施加霜渐）／J-42（`ext.own` 对无模板 id 条目退回 `_ebx.chr`）／J-39、J-40 维持。纪律 **26 号 §4.85 / D293~D295**；报告 `_work\v482-xlls迁移与延长.md`；112 号 **v482 回执**；备份 `_backup\v482-xlls迁移与延长\pre\`（**含 html**）**；上一档 **v481（2026-11-24；**通用 `stack`：层数状态按受益者实例化（D276/D288 收口）＋ `nybs` 等价迁移** —— **改 html 5 处**：`Engine.Buff.wearsSet()`（「本人穿这套」抽成唯一出处，`isActive` 两处改调它）／`Mech._genBlocksOf()`＋`_defWithGen()`（按受益者合并声明）／`initTeam` 实例化 3 行／`stackStep` 的 env 补 `chr`（让 `{chr}` 模板能展开）／`_env`＋`_fn` 补 `selfCN`（声明者中文名，`self` 语义不动）。**数据**：新增顶层 **`window.DATA_STATES_GENERIC`**（1 块 `nybs_p5`／`whenSet:"nybs"`／`stack.霜层`＋1 条叠层规则），`DATA_STATES.凌阳/釉瑚/折枝` 的三份复制**物理删除**；`nybs_own_{凌阳,釉瑚,折枝}` 3 条门 → **1 条** `nybs_own_{chr}`（`chr:"*"`+`wear`+`{chr}`）。**根因（报告 §1）**：`stack` 三个消费者全按角色寻址（`initTeam` 一人一份 `st`／`rules` 挂在角色名下／`stackLive` 只认 `map.get(chrCN(chr))`）⇒ 一份声明没有「多个受益者」的表达方式；本批补的是**实例化**这一层，合并不是新判据。**等价三件**：① 三穿戴者的卡一条没重生成 ⇒ `baseline-run` **1079/1079**；② 现场换回逐角色写法 ⇒ **14 张轴 / 147 命中行** 的 `cum`+`dmg`+`buffIds` **逐位相同**（唯一差异＝下面那张收益卡）；③ `--vs-archive`（v480 存档，全量）**差异 0／硬失败 0／exit 0**。**收益（绝对值）**：`珂莱塔.nyWear` **63,108.754 → 69,552.426（+6,443.672／+10.21%）**（v476~v480 曾是结构性 0），账本出现 `nybs_own_珂莱塔`＋`nybs_p5_珂莱塔`；对照侧 `nyLazy` **63,108.754 一位不动**；逐行 Δ 相加 = 整轴差（逐位），**逐行比值 1.042/1.105/1.110/1.165 不同 = 真层数**。**装牙**：`schema-check` S2 四条硬契约（`whenSet` 必须是套装 id／`stack.buff.id` 必须带 `{chr}`／规则不许写死实名门／门↔块成对且被引用）＋ `phase-fields` 覆盖通用块＋**C516** 六组断言。**反向 5 档**（逐档 `sha256` 逐位还原 `550F2D88…`／`BEDE5860…`）：摘 `whenSet` ⇒ 卡网 **1079/1079 全绿**＋schema H=0＋**只有 C516 ② 红**（D292）；id 去 `{chr}` ⇒ 1067/1079＋schema H1；门改回实名 ⇒ 1072/1079＋schema H2；`whenSet` 写错 ⇒ 1067/1079＋H2；删门条目 ⇒ 1051/1079＋H1。**验收**：`test-engine` **516 项**（两档，见报告 §9）、`baseline-run` **1079/1079**（闸0 60/280/296/154/288/1・文件面 340、闸1 60/278/2、闸1b 三处逐字、闸1c 140、闸2 17/17）、指纹 **exit 0／2935／差 0**、schema **H=0**（W S3 73／S4 1 不新增，BUFFS 523）、`phase-fields` PASS（**359 条 rules，其中通用块 1 条**）、⑥⑦无、rb 0、`domtest` **9/9**；**两条预设基线一位不动**：今折守 1,089,426.575757075（1089427）／赞菲光 2,339,257.704993412（2339258）。纪律 **26 号 §4.84 / D290~D292**；112 号 **v481 回执**（J-38 `xlls` 迁移方案／J-39 `xlls_p5a` 白名单不可通用／J-40 通用块默认不过滤的护栏）；报告 `_work\v481-通用stack.md`；备份 `_backup\v481-通用stack\pre\`（含 html）**；上一档 **v480（2026-11-24；J-36「静态条目按角色状态门控」原语（改 html）＋ `xlls_p5b`/`p5c` 接入 —— **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**，明细见下方 v480 条）**；上一档 **v476（2026-11-24；**`nybs` 改真层数（J-32）＋ `smwgzy` 与同形条目改「自身施加」判据（J-33）** —— ① **J-32**：WIKI 合鸣 5 件套逐字复核 = 「使用普攻或重击后，冷凝伤害提升10%，该效果**可叠加3层**，持续15秒」⇒ 不是「一次给 3 层」⇒ **撤销 v475 的满层 0.30**，改走 v432 `stack` 原语：`DATA_STATES.<穿戴者>.stack.霜层`（`per:0.10`／`max:3`／`15s`／`decay:"refresh"`）＋ `hit/after` 叠层规则（`phase:"after"` ⇒ 触发那一击不吃层，与原文「使用…**后**」一致）＋ 静态套装门 `nybs_own_{凌阳,釉瑚,折枝}`（`zone:"utility"`，D156）；② **J-33**：`smwgzy` 从 `chr:"*"`＋`wear`＋`onEffect:"骇破·偏移"`（= **本场任何人施加过即长期成立**）改成 **4 条逐穿戴者 ＋ 技能白名单**（白名单从 `DATA_SKILLS_DB` 的 `applyOffset` **现推**：全库只有丽贝卡 z31/z41/r02/变01/变11 与露西 z31/e01/e21）⇒ `心` **结构性 0**；`lbk_c5_skl`（丽贝卡 C5，原文「**丽贝卡**附加…时」）同修；③ `data\增益-BUFFS.js` **509 → 513 条**、`data\机制-状态.js` **+3 rules ＋ 3 处 `stack.霜层`**、卡网 **1070 → 1073**（+`釉瑚.nyLazy`／`.ny2`／`.ny3`）、重锁 **29 张**（29 文件组；`凌阳.json` 因两人同穿卡改两记普攻再锁一次 ⇒ 两次 29＋1，from→to 在 `manifest.relock.history[1].oldValues` 与当前 `relock.oldValues`）、`test-engine` **512 项不变**（C511／C512 整块重写、C504 ① 通配 41→38・`wear` 9→6）；④ **★ 两条预设基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**；⑤ 数字（实测）：**降** 凌阳 `115,690.417 → 112,317.790`（−3,372.627）、釉瑚 `102,803.375 → 97,786.968`（−5,016.407）、心 `smWear 100,919.206 → 94,556.180`（撤销白吃）；**升** 丽贝卡 `171,844.975 → 176,158.376`（撤销「等 `appliedEffects` 记账」滞后的一击，`z31` 两行 ×1.153843 = 1+0.20/1.30）；⑥ **选项 C 的代价**：`stack` 只能逐角色声明 ⇒ `nybs` **退回逐穿戴者**，名单外角色穿上 = 0（`珂莱塔.nyWear` 从 +15.46% 掉到 **0**，与 `nyLazy` 精确相等）⇒ 纪律 **D276**；⑦ 层数递进实测（C511 ③）：四连普攻 `dmgMult 1.82→1.92→2.02→2.12`（满层写法会全等），另加两张层数门成对卡 `釉瑚.ny2` **5,826.169** / `.ny3` **7,970.523**、收益/套装门 `釉瑚.nyLazy` **96,192.690**（`釉瑚@c0` 97,786.968 = +1,594.278/+1.66%）；⑧ 反向四档（逐档还原 `机制-状态.js sha256 4D7C7855E9BE75E7…`／539,417 B／CRLF 6,407、`增益-BUFFS.js sha256 BAC958C9697D88CF…`／220,093 B／CRLF 0 逐位相同）：满层写法 ⇒ **1068/1073**、摘套装门 ⇒ **1059/1073**、`smwgzy_露西` 退回 `onEffect` ⇒ 1068/1073 ＋ C512 红、`lbk_c5_skl` 退回 `onEffect` ⇒ 1068/1073；⑨ 验收：指纹 **exit 0／2935／差 0**、`--vs-archive`（v475 存档）**exit 1／差异 2 行／硬失败 3 = 真实数字差**（丽贝卡链 6 第 8/9 行 `z31`，`CUM_DIFF 1,782.3298858454218` 逐位相等于两行 Δ 之和）、`baseline-run` **1073/1073**（闸0 60/276/296/152/288/1、闸1 60/274/2、闸1b 三处逐字、闸1c 140、闸2 **17/17**）、`test-engine` **两档串行均 512 项**（沙箱档子会话 `bb0c9679e8ec18c116`，唯一跳过 = C454 CLI `EPERM`，**跳过 ≠ 通过**）、schema **H=0**（W S3 73／S4 1 不新增）、`phase-fields` exit 0（352 条 rules、踩点 0）、⑥⑦无、rb `--strict` 0、`domtest` **9/9**；⑩ **同形回扫 24 条逐条列表**（报告 §3）：`lx_c4_elem`／`lbk_c2_deep`／`lbk_hb30` 原文主语是「**队伍中的角色**」⇒ 方向对、但另有「`chrSame` 少算」的第二层错；13 条套装（`bbfs` 12 张／`xmzs` 6／`qing` 7／`xlls` 5／`ylhc` 4／`lyjs` 3+1／`mlhy` 1）**交下批**；纪律 **26 号 §4.79 / D276~D278**；报告 `_work\v476-真层数与自身施加.md`；112 号 **§7.10 回执**；备份 `_backup\v476-真层数与自身施加\pre\`（**含 html 逐位对照**））**；上一档 **v475（2026-11-24；**用通用写法接 `nybs`／`smwgzy` 两套（`ygyczy` 队伍型整套交出）** —— 这是 v472~v474 把机制做好之后**第一次用新写法接新套装**，**没有一行逐穿戴者复制**：`nybs` 凝夜白霜 5 件套 = **1 条** `nybs_p5_{chr}`（`chr:"*"`+`wear:true`+id 模板、`zone:elem` 冷凝、`skill:"普攻"`+`triggerTypes:["普攻","重击"]`、`value:0.30`＝满 3 层）；`smwgzy` 碎梦亡鬼之魇 = **2 条** `smwgzy_p1a_{chr}`／`p1b_{chr}`（`zone:skill` 普攻桶/重击桶、`onEffect:"骇破·偏移"`、0.35/15s）；`data\增益-BUFFS.js` **506 → 509 条**；**`鸣潮伤害模拟器.html` 一字未动**（sha256 `B8B507C2…59EEB2` 与开工逐位相同）；`baseline-gen` **+9 张卡**、`test-engine` **+C511/+C512（510 → 512）**、卡网 **1061 → 1070**、`manifest.relock.history[4].oldValues` **19 文件组**（数字 from→to 留痕）；**两条预设基线一位不动**（今折守 1,089,426.575757075／赞菲光 2,339,257.704993412）；**上界→真实（D234）**：`nybs` 14.86% → 凌阳 **14.8615%**（差 0 = 上界口径就是满层、他轴 0.4–5.2 秒全在窗内）／釉瑚 **6.8723%**（−7.99pp，前 4 行都是共鸣技能、第一次开窗在 e11 `castTypes:重击`）；`smwgzy` 14.81% → 丽贝卡 **2.6359%**／露西 **6.1910%**（三源 = 触发点位置 ＞ 类型过滤 ＞ 15 秒窗）；**乘法关系**：每行 Δ 比值 = `1 + v/dmgMult_row`（露西四行 `dmgMult 2.678` ⇒ 1.130695 逐位相同）；**三张卡/套**：收益 `珂莱塔.nyWear` **72,866.330 vs 惰性 xlls 63,108.754 = +15.46%**、`心.smWear` **100,919.206 vs 无套装 90,242.780 = +11.83%**；白吃 `凌阳~釉瑚/a11` **7,316.240=对照**、`心~露西/a08` **9,428.887=对照**；两人同穿 `凌阳~釉瑚/a11` **8,447.617=对照**（账本只有自己那条）、`露西~心/a01` **8,000.983=对照**；套装门 `露西.smLazy` **423,865.517 = 改前绝对值**；**两张人工区间卡按 D187 自算改口**（`1.921539→1.795816 = 3.949/2.199`、`2.843075→2.591633 = 5.699/2.199`）；**反向五档**（数据侧、逐档还原 `增益-BUFFS.js sha256 C17445516D130DC5…`／217,228 B／CRLF 0）：A 摘 `fromSet` ⇒ **1052/1070**＋2 项｜B `value`→0.10 ⇒ 1052/1070＋1 项｜C 摘 `onEffect` ⇒ **1043/1070**（含 `rotation/嘉贝莉娜@c0.fyOff` —— 它拿 smwgzy 当惰性替代，D272）＋3 项｜D id 模板→常量 ⇒ 1052/1070＋2 项｜**E 摘 `wear` ⇒ `1070/1070` 卡网全绿＋2 项红（C511 ⑥ 直调 `isActive`）＝ D267 复现**；**哪些闸吃不到**：指纹 = **构造性的 0**（三套都不在 `SET_BY_ELEM` ⇒ 指纹轴跑默认配装、`fromSet` 恒假；`--rows` 里 `nybs`／`smwgzy` **各 0 命中**，而这几个角色**在** `AXES` ⇒ 属 D205 第二种缺口）；`baseline-run` 看不见摘 `wear`；「满层 vs 真层数」没有闸能验；**登记不改**：① `nybs` 满层读法（**J-32**，真层数档 凌阳 +12.9765%／釉瑚 +2.7808%，满层−真 = 1,898.598／3,935.793）② `smwgzy` 的 `onEffect` 粗判据「任何人在本场施加过即长期成立」、原文「**自身**添加」那半没建模（**J-33**）③ `ygyczy`（`forNext` 队伍型 + 受益者面板量 + 「切换即结束」）**整套未做**（**J-34**）；纪律 **26 号 §4.78 / D270~D272**；报告 `_work\v475-套装三套通用写法.md`；112 号 **§7.10** 回执；备份 `_backup\v475-套装三套通用写法\pre\`（**含 html** ＋ `增益-BUFFS.js` ＋ 2 脚本 ＋ `机制-状态.js` ＋ `fp-archive-c56c0d4.json`））**；再往前 **v474（2026-11-24；**命中遍补「实例归属」（J-31）＋ `chenri`／`yongzhu-elem` 账本 id 改名收敛（J-30）** —— ① **J-31（裁决=修）**：`Engine.Buff.isActive` 之外新增唯一判据 **`Engine.Buff.selfSetOwnedBy(b, chr)`**（内部只组合既有 `selfSetOnly()` + `chrSame()`），`Engine.Damage.hit` 主循环在 `selfSetOnly` 套装门之后加一行；`TL.triggerBuffs` 在**模板实例化的同一处**记 `instOf`（只给带 id 模板的条目记）⇒ **A 触发的窗只能 A 吃**；**队伍型/前台型/`forNext` 一字未动**（`selfSetOnly` 对它们恒 false），v466 双半与 v472 `wear` 语义保住；② **J-30（裁决=A 接受改名+重锁）**：`data\增益-BUFFS.js` **509 → 506 条** —— `chenri` **2 → 1**（`chenri_p5_{chr}`，触发面用原文类型词 `skill:"普攻"`+`triggerTypes:["普攻","重击"]`，逐角色双向枚举**椿 19/19、丹瑾 10/10**）、`yongzhu` **elem 半条 3 → 1**（`yongzhu_p5b_{chr}`，`onStack{光噪效应,10}` 读法一字未动），**crit 半条 3 条保留**（白名单 6/3/3，按裁决不硬合并）；**改名只动账本 id、数字一位不动**（改前漂移 13 张 = 12 椿 + 1 光主 `ln10`，**非账本差异行 0**；`manifest.relock.oldValues` **6 文件 85 处全是 `buffIds`**）；③ 卡网 **1059 → 1061**（+2 张 J-31 成对卡 `comp/丹瑾~椿/z11/mateBothWear`／`comp/丹瑾~椿/e11/mateTriggersMeNot`）、`test-engine` 509 → **510**（+C510，C495/C496/C497/C498/C504/C508/C509 改口）；④ ★ **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）** —— 派单预期「赞菲光应下降」**未兑现**，原因是**可解释的 0**：赞妮与光主**都穿** yongzhu，但 elem 半条的「10 层光噪」门槛在赞菲光里**从未达成**（账本 67 行里 `yongzhu_p5b_*` **0 行**），crit 半条**没收敛**（仍逐角色）⇒ **没有可撤销的虚高**；J-31 撤销的 **+539.245366883** 只存在于「改名但不补归属」的中间态/构造轴（摘判据才复现：渊武 2.19→2.34、卡卡罗 1.97→2.12）；⑤ 反向自证三档（真树独占、逐档逐位还原 `html sha256 B8B507C2…59EEB2`／943,772 B／`增益-BUFFS.js sha256 4E26E560…1960D2`／212,361 B／CRLF 0）：**摘实例归属** ⇒ 卡网 **1059/1061**＋test 失败 5 项；**摘 `wear`** ⇒ 卡网 **1061/1061 全绿**＋失败 1 项（C508①）⇒ 两半判据鉴别力必须分开写（D267）；**`chenri.triggerTypes` 去掉「重击」** ⇒ 1057/1061＋失败 5 项；⑥ 验收：指纹 **exit 0／2935／差 0**、`--vs-archive`（v473 存档）**差异 0／硬失败 0 = 构造性的 0**（`--rows` 3,097 行里 `chenri`/`yongzhu_p5b`/`ckml`/`xgcf`/`椿` 全 0 命中）、`baseline-run` **1061/1061**（闸0 60/268/296/148/288/1、闸1 60/266/2、闸1b 三处逐字、闸1c 140、闸2 17/17）、`test-engine` **两档串行均 510 项**（沙箱档唯一跳过 = C454 CLI `EPERM`，跳过≠通过）、schema **H=0**、`phase-fields` exit 0、⑥⑦无、rb `--strict` 0、`domtest` **9/9**；纪律 **26 号 §4.77 / D267~D269**；报告 `_work\v474-实例归属与改名收敛.md`）**；再往前 **v473（2026-11-23；**剩余「逐穿戴者复制」条目里**能等价收敛**的两套收成通用条目** —— `ckml` 彻空冥雷 **8 → 2**（两层各一条：`ckml_p5a_{chr}` 重击层／`ckml_p5b_{chr}` 共鸣技能层，D257 的两层读法一字未动）、`xgcf` 啸谷长风 **2 → 1**（`xgcf_p5_{chr}`），三条都是 `chr:"*"`＋**`wear:true`**＋**id 模板 `{chr}`** ⇒ 实例 id 仍是 `ckml_p5a_卡卡罗`／`xgcf_p5_忌炎` **逐字相同** ⇒ **零数字影响、零漂移零重锁**（卡网 1053 → **1059**，只多 6 张判据卡；引擎 `DATA_BUFFS` **516 → 509**）；**收益**：名单外角色 `漂泊者-导电` 穿 ckml **79,639.128** vs 惰性 `xmzs` **74,025.107（+7.58%）**、`漂泊者-气动` 穿 xgcf **86,730.745** vs 惰性 `lyjs` **74,888.796（+15.81%）**（复制写法下都是 0）；**白吃卡** 两张均**精确 ×1**、账本无该套装 id；★ **`chenri` 2 条与 `yongzhu` 6 条本批不收敛**（历史 id `chun_set5`／`zan_set5_elem`／`cjyd_p5b` **无法被模板逐字复现** ⇒ 收敛必改账本 id、必重锁 12／1 张卡，数字一位不动）⇒ 112 号 **J-30**；★ 另登记一条机制边界：**同队两人穿同一套时，通用写法下两人的窗互相可见**（实测 `dmgMult` 2.19→**2.34**、整轴 +539.245366883）⇒ **J-31**／26 号 **D265**；★ **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**；`test-engine` 508 → **509**（+C509）｜`鸣潮伤害模拟器.html` **一字未动**）**；再往前 **v472（2026-11-23；**套装条目通用化（不绑角色但只给「本人穿」）＋ `rslg` 试点等价迁移** —— 「每接一套都要逐穿戴者复制条目」这条系统性代价终于收口：套装 5 件套可写成**一条通用条目** = `chr:"*"` ＋ 新增显式标记 **`wear:true`**（`Engine.Buff.isActive` 的 `fromSet` 分支：**触发遍归属从「队里有人穿」收成「本次施放者本人穿」**，旧 `chr:"*"` 语义**一字未动**）＋ **id 模板 `{chr}`**（新增 `buffIdOf()`，按**受益者实名**实例化 ⇒ 与复制写法的 id/`buffIds` **逐字相同**，窗口也各自独立）；命中遍继续**复用既有的 `selfSetOnly()`**（不新造第二套判据），v466 的「触发遍=施放者／命中遍=受益者本人」双半机制原样保住；试点把 v471 的 `rslg_p5_安可/_炽霞/_长离` 三条复制换成 **1 条** `rslg_p5_{chr}`，三人的卡**没重生成** ⇒ 现读 vs 卡上 **145,918.678902／125,138.578672／277,242.362492** 逐位（<5e-4 = 3 位舍入）、现场换回三条复制**逐位同值**（含每行 buffIds）⇒ **等价重构**；★ **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**；卡网 1051 → **1053**（+`rotation/露帕@c0.rlWear` 收益卡、+`comp/露帕~安可/z11/mateWearsMeNot` 白吃卡，**零漂移零重锁**）、test-engine 507 → **508**（+C508、C504 重写、C502 改口）；**收益**：露帕（不在原名单）穿 rslg **175,868.102** vs 惰性 clqz **155,525.708 = +13.08%**（复制写法下 0）；**白吃卡**吃/中 = 对照 = **7,584.253**、比值精确 ×1；连带走火一处 = `rotation/露帕@c0.blOff` 的替代套装 `rslg`→`clqz`（rslg 通用化后不再惰性，cum 会 +13.08%，换回**改前绝对值 155,525.708**）；`ckml` 两层读法**回官方原文复核 = 现读法正确**（库街区 WIKI：「各获得一层…可叠加两层」）**登记确认、不改**）**；再往前 **v471（2026-11-23；接 `ckml`/`rslg`/`xgcf` 三套 5 件套（`ckml` 彻空冥雷 = 导电 **两层各 15%/15s**、4 穿戴者逐人两条；`rslg` 熔山裂谷 = 热熔 30%/15s、3 穿戴者；`xgcf` 啸谷长风 = 气动 30%/15s、2 穿戴者）＋ v470 留的两处「原文未给」做成 `DATA_APPROX`（`liujin_p5b_dur` / `fylmzy_p3c_time`）；★ **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**（9 个穿戴者都不在预设队）；卡网 1,048 → **1,051**（+3 张套装门对轴）、test-engine 502 → **507**、`DATA_APPROX` 30 → **32**；上界→真实：`ckml` 16.47 → **13.82/14.61/7.59/5.26**（卡卡罗/相里要/渊武/灯灯）／`rslg` 15.23 → **14.50/12.81/12.08**／`xgcf` 15.12 → **3.16/1.23**）**；再往前 **v470（2026-11-23；接剩余未接套装前三套 —— `fylmzy` 焚羽猎魔之影（嘉贝莉娜，3 件套：①② 静态 `crit`+`onlyTypes`、③ `hasBuff` 双窗规则）／`liujin` 流金溯真之式（陆·赫斯：`stack.流金层` 真层数 + 3 层门 40%，套装门走 `liujin_own` utility 条目）／`bllyzy` 奔狼燎原之焰（露帕：全队热熔 0.15 `team:true` + 自身共鸣解放 0.20）；★ **两条基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**（三个穿戴者都不在预设队）；卡网 1,040 → **1,048**（+8 张成对/判据卡）、test-engine 499 → **502**；上界→真实：27.51→**24.19**／26.11→**1.94**（3 层档 +26.66%）／22.10→**10.87**）**；再往前 **v469（2026-11-23；「10 层光噪」层数门补到 **赞妮 `zan_set5_elem`** 与 **光主 `cjyd_p5b`**（`skills` → `onStack:{光噪效应,min:10}`，删 `skills`）＋ **菲比 `r1` 告解态加 8 层光噪**（`DATA_STATES.菲比` 新 ⑦b，`chain<1` 生效、1 链起由 C1 补上限接管）；★ **基线改口：今折守 1,089,426.575757075（常量 1089427）一位不动；赞菲光 2,476,047.5515543530 → 2,339,257.704993412（常量 2339258）**，三条贡献 A-1 −116,366.0975085716（赞妮 18 行）／A-2 −20,423.7490523695（光主 22 行）／B 0（条件不达）；卡网 1,036 → 1,040（+4 张成对卡），test-engine 497 → **499**）**；再往前 **v468（2026-11-23；套装判据四修 ①②④⑤ —— `jin_set5` 摘 `team:true`／`cjyd_p5a/b` 改技能白名单／`chun_set5` 名单补 `空1/s1/a32`／`yongzhu_p5b_菲比` 加 10 层 `onStack` 门；★ **基线改口：今折守 1,091,342.4458043193 → 1,089,426.575757075（常量 1089427，Δ −1,915.8700472442 = 守岸人 5 行）；赞菲光 2,476,047.5515543530 一位不动**；改口原因 = 按原文收窄、撤销虚高，不是削弱角色；卡网 1,030 → 1,036）**；再往前 **v467（2026-11-23；`fuxing`／`chenri`／`yongzhu` 三套 5 件套逐穿戴者解绑（J-28）；两条基线 1,091,342.4458043193 / 2,476,047.5515543530 一位不动；卡网 1,028 → 1,030）**；再往前 **v466（2026-11-23；`erConv` 换算主体改施放者／受益者（J-25）＋ `xgxhz` 改读偏谐值累积效率（J-27）；两条基线 1,091,342 / 2,476,048 一位不动）**；再往前 **v465（2026-11-23；`qingyun` 轻云出月 5 件套铺到 19 个穿戴者 —— ★ **两条预设基线的「新值」= 旧值，一位没动：今折守 1,091,342.4458043193 ／ 赞菲光 2,476,047.5515543530**。改口原因如实写清：**本批没有产生基线变动** —— `BASELINE`／C5／plan 卡／`manifest.engine.testBaseline` 三处一位不改、闸1b 三处逐字相等；v464 记的「铺开会把 plan_jin 顶到 1,104,414」是**上界口径的注入估算，已作废**（本批三种写法实测 0 ／ +1,060.093 ／ +89,854，见 D237）；真正变的是**卡网 25 张对比卡 + 2 张新成对卡**）**；上一档 **v464（2026-11-23；基线同为 1,091,342 ｜ 2,476,048，本批没动基线）→ v453（2026-11-22；M1 机制层真缺口接入第一小批 3 条 —— ① 秧秧·玄翎 C1 补**链数门**（`chainMin:1`：数值与 `append z52` 早就在，缺的是「C1 条款 ⇒ 1 链起」⇒ 0 链白吃 6,006.732413493027）；② 莫宁 C2 **前半条暴伤早在位**（引擎 `_moChain>=2` 的 `mo_interfere_cdm`），**后半条「谐振场额外 +20% 偏谐值累积效率」真没接**（唯一读点把 `field.boost` 当常量）→ 用户拍板不动 html，登 98 号 §20；③ 爱弥斯 `z02` 回原文核对 = **伤害类型共鸣解放 / 施放类型重击**，数据本来就对，**不改数据**（挤掉它的是派生口径不是引擎压制）；★ **两条基线一位不动（1,091,342 ｜ 2,481,431）**、fp exit0/2935/差0、`baseline-run` **1,000 → 1,002 全绿**（+2 张轴卡 pending）、`test-engine` **469 → 471 两档全绿**（改写 C188 到「链 1 有/链 0 无」口径）、schema H=0（W S3 73／S4 1／S5 0 不增）、⑥⑦无、rb 0、domtest 9/9；新纪律 **D201~D203**（26 号 §4.56）；报告 `_work\v453-机制接入M1.md`）**；上一档 **v452（2026-11-22；E2 补卡第二小批 —— 剩余 5 人（莫宁／爱弥斯／陆·赫斯／西格莉卡／炽霞）出 **83 张卡**，`baseline-run` **917 → 1,000 全绿、零重锁**，`仍未出卡 0` ⇒ **60/60 角色全部有卡**；**莫宁 `z21` 选 `expectZero`**（实测 `seed:{res:100}` / `pre:100` / 两者一起**都打不开门** —— `res` 是 `resLayers` 不是角色资源）＋另出「反演档」轴把 258.46% 真算一次（z21 4,103.481）；**档位卡 5 张**（陆·赫斯「黄金的裁量」`res:300` ×2 `e31` 18,356→38,548 ＋110%、西格莉卡「日灵」`dl:60` ×2 `e11` 26,914→49,546 ＋84%、莫宁「反演」×1）＋ **爱弥斯 `z02`（`seed:{res:1}`）把 C1 的 +300% 爆伤接上**（c3 12,288→27,842）；**配装通路再 2 张**（`莫宁` 手写行 29,891 / `炽霞` SET_BY_ELEM 18,789），**两条通路各改一次都判红**（手写行那例数字变 −5.52%、`SET_BY_ELEM` 那例**数字一位没变、靠「套装点名比」抓到**）；★ **两条基线一位不动（1,091,342 ｜ 2,481,431）**、fp exit0/2935/差0、test-engine **468→469 两档全绿**、schema H=0（W S3 73／S4 1／S5 0 不增）、⑥⑦无、rb 0、domtest 9/9；新纪律 **D196~D199**（26 号 §4.55）；报告 `_work\v452-补卡E2.md`）**；上一档 **v451（2026-11-22；E1 补卡第一小批 —— 4 个零卡角色（琳奈/绯雪/洛瑟菈/秧秧·玄翎）出 **55 张卡**，`baseline-run` **862 → 917 全绿、零重锁**；名单改成**从 `DATA_CHAR_DB` 派生**（60−51＝9，反向差集 0，下一批只需 `--chars=` 点名）；洛瑟菈 `spec.mode` 显式「霜渐」（霜渐↔声骸 e21 −8.15%）、琳奈显式「震谐」；**配装通路覆盖 2 张卡**（`rotation/{洛瑟菈,秧秧·玄翎}@c0.echoPath`，面板每次**现读** `DATA_ECHO_CONFIG`／`SET_BY_ELEM`，两条通路各改一次实测判红）；★ **两条基线一位不动（1,091,342 ｜ 2,481,431）**、fp exit0/2935/差0、test-engine **467→468 两档全绿**、schema H=0（W S3 73／S4 1 不增）、⑥⑦无、rb 0、domtest 9/9；新纪律 **D192~D195**（26 号 §4.54）；报告 `_work\v451-补卡E1.md`）**；上一档 **v434（2026-11-21；审视批 1 小修（R1/R4/R8/R9，引擎/data 零改动）：① echarts 5.5.0 本地化 `data\vendor\echarts.min.js`（1,029,203 B）+ `defer` 不阻塞首屏 + **`onload` 补一次 recalc 补画**（`typeof echarts` 降级只保「不报错」不保「补画」：页面无 load 监听、boot recalc 解析期同步跑，纯 defer 图表会空白到首次交互，**D157**）；pack 自动扫 `<script src>` 入包，远程依赖 1→0 ② serve.py 写回接口 **Origin 白名单**（`null`=file:// 双击 + `http://127.0.0.1:<端口>`/`http://localhost:<端口>`，端口按实际启动注入不写死；无 Origin 头=非浏览器请求放行；其余 403，`ACAO:*` 改白名单回显 + `Vary: Origin`，OPTIONS 预检同挡）③ 陈旧注释/标题同步（v356→v434、「164 项」→「以末行『全部通过（N 项）』实测为准」、主内联脚本实测 **2089–13980** 行（14419 是文件末行）、title 与顶栏副标题 赞菲守→今折守/赞菲光）④ 导入弹窗 4 行 5 处 `\\n`→`\n`。顺带：serve.py docstring 改 raw（消 `SyntaxWarning: invalid escape sequence '\*'`）、pack.mjs 头注释「只有 ECharts CDN 远程」同步成本地化事实。★ **数字：两条基线一位不动（1,091,342 ｜ 2,481,431）**、测试 **437 项全部通过**（项数不变）、基准 **862/862 漂移 0**、schema 结构契约通过、audit ⑥⑦=（无）、pack zip 含 echarts（1005.1 KB）—— 验收数字均为**数字助理可用通道实跑**（改动会话命令通道损坏，只用文件工具）。新纪律 **D157**（26 号 §4.39）；报告 `_work\审视批1-小修报告-20261121.md`；备份 `_backup\v434-审视批1\pre\`）**；上一档 **v433（2026-11-21；103 号 §5 批 4「收尾批」—— **窗口族 3 条 + 轴级输入 1 条 + `stack` 登记项 2 条**：A46 漂气【碧霄断行】移除目标**全部** 5 种异常效应 → 等量换【风蚀】（原文「全部层数」不是「各 1 层」）｜A11 相里要专武「延长 5 秒×3」→ 新原语 `buff[].extend`｜A44 漂电【电髓】「附加异常效应**后**」才起算 14 秒（`on:"effectNotice"` + `forChr:["{evChr}"]` + `res.dmUntil` 20 秒）｜A26 夏空主音颜色（轴级输入 `xkMain` + 技能级 `applyEffectAlt` + 唯一读点 `applyEffectOf()`）；**98 号移出 2 条**（`stack_max` / `luosela_film` → 改用 `stack`），`DATA_APPROX` **31 → 29**；★ **剩余 22 条 → 18 条「明确不做」逐条定死**（门槛型 5 / 0 数字 2 / 一手原文缺 2 / 结构表达不了 5 / 口径题 4）⇒ **A 类 69 条全部有结论**；★ **两条预设基线一位不动（1,091,342 ｜ 2,481,431）**、基准 **862/862 零重锁**、测试 **432 → 437**（+C430~C434）、schema S0~S5 H=0、audit ⑥=0 ⑦=0、`--strict` 0、scale-basis 0、27 号重生成（BUFFS 469 不变 / 分级不变 / 引擎分支 0）；顺带查出 **103 号 5 处写错**（累计 19 处）；新纪律 **D154~D156**；报告 `机制交流\110-未建模批4收尾报告.md`）**；上一档 **v432（2026-11-20；103 号 §5 批 3「层数族」—— 新增通用原语 `stack`（层数资源 + `refresh`/`layer`/`none` 三型衰减 + 每层值×当前层数的 buff，入口 `Mech.stackStep`，位置在 `nowActive` 快照之前 = 契约 D149），**19 条「可叠 N 层」从按满层写死改成真层数**（今汐惊蛰/谪仙、奥古斯塔以众愿为冕、洛可可 C2、丹瑾朱蚀之刻、秧秧·玄翎 羽誓、忌炎 C6+C5、布兰特 C1、散华 C6、丽贝卡该你了、折枝 C3+挥毫、釉瑚霁青、卡提希娅决意、安可迷失羔羊、相里要睿知、坎特蕾拉毒），静态 BUFFS **492 → 469**；**引擎 0 处按角色名分支**；★ **两条预设基线一位不动（1,091,342 ｜ 2,481,431）**（归因见 109 号 §4.1）、基准 **862/862**（**重锁 50 张**，另改 3 条人工比值区间）、测试 **429 → 432**（+C427/C428/C429，另改写 12 条到新口径且保留反向自证）、schema S0~S5 H=0（W S3 74→73 未增）、audit ⑥=0 ⑦=0、`--strict` 0、scale-basis 0、27 号重生成（BUFFS 469、分级不变）、`DATA_APPROX` **29 → 31**（`dj_zhushi` / `kqt_jueding`，98 号新 §17）；**顺带按原文改正赞妮【灼焰形态】8 → 20 秒**（107 号登记项；该轴焰光峰值 15 < 100 → 0 数字，C429 反向自证上限确实活着）；新纪律 **D149~D153**；报告 `机制交流\109-未建模批3层数族报告.md`）**；上一档 **v431（2026-11-20；103 号 §5 批 1c「A 类纯接线剩余项」—— **10 条实做 + 7 条核实已做 + 7 条给理由不做**：莫特斐 基础【浮翼狂想】（普攻 1 发 / 重击 2 发 / 0.35 秒）｜赞妮 延1 两条（余烬 vuln 10%/层 + 清空；队伍衍射加深 20%/20s，`team.except(self)`）+ e12 补 `effect:"光噪效应"`｜仇远 万钧一断（按 `panel.crit`，>50% 每 1% → 登场角色爆伤 +2%，≤30%，**30 秒**）｜奥古斯塔 C2/C6（阈值 100%/150% 改成逐击读面板，**删掉两条按满额的静态条目**）｜景燃 C6【万鬼同行】（8 次 / 间隔 1 秒，伤害条 = `z21` 魑魅魍魉 83.51%）｜漂泊者-导电 归枢补 `untilLeave`｜秧秧·玄翎 恒守之誓（`target['虚湮效应']` 分档 10%/12%）；**引擎 0 行、0 个新原语、0 处按角色名分支**；★ **赞菲光 2,392,877 → 2,481,431（+88,554 = A16 +62,739 + A17 +25,815，A20 在预设轴里 0）**、今折守 **1,091,342 一位不动**、基准 **862/862**（**重锁 9 张 + 奥古斯塔注入卡口径变化**：`hitDirect` 对含 `panel.` 规则的角色改走真实模拟），测试 **422 → 429**（+C420~C426，每条带反向自证）、schema S0~S5 H=0（W 74/1/0 未增）、audit ⑥=0 ⑦=0、`--strict` 0、scale-basis 0、27 号重生成（BUFFS **494 → 492**、分级不变）；**顺带查出 103 号 6 处偏差**（A18 早已四技能 / A19 原文就是 14 秒 / A24+A53+A54 早已是 cond 数值门 / A40 琳奈早已佩枪 / A57 阵早已 24 秒 / A21 是 30 秒不是 8 秒）；新纪律 **D146~D148**；报告 `机制交流\107-未建模批1c报告.md`）**；上一档 **v430（2026-11-20；103 号 §9 批 2「轴级输入三件套」—— **谐度破坏基础值档位（1C/3C/4C）/ 目标阶级（怒涛海啸）/ 武器谐振层数** 全部改成**轴级输入**（`DATA_AXIS_FIELDS._axis` + `window.AxisIn` + `axisVal()` + 轴表顶部行内条），**默认值 = 旧口径（4C/怒涛海啸/满层）** → **两条基线一位没动（1,091,342 ｜ 2,392,877）**、基准 **862/862 零重锁**、测试 **418 → 422**、schema S0~S5 H=0、audit ⑥=0 ⑦=0、`--strict` 0、27 号重生成（BUFFS 494）、`DATA_APPROX` **32 → 29**（三条移出改成输入）；顺带把处决基础值收敛成唯一来源 `DATA_HARM_GAUGE.costBase`，并查出「怒涛/海啸级」判据还有**清宵/露西**两处（登记 103 号 §9.4）；新纪律 **D142~D145**；报告 `机制交流\106-未建模批2报告.md`）**；上一档 **v429（2026-11-20，见「一.ge」；103 号 §9.2「未建模机制批 1b · 资源累积」—— **纯数据、引擎 0 行**：**长离【离火】/【潜谋】/赫羽三相** + **相里要 演算效能/超算效能/幻方/洞见** + **西格莉卡【日灵能量】**（含 z11 两档消耗）+ **卜灵【少阴】/【少阳】** 全部按原文接通；★ 口径 = **门槛型资源不拦施放**（D138）→ KPI 只被「潜谋」与「西格莉卡消耗后」影响；★ **两条基线一位没动（1,091,342 ｜ 2,392,877）**、基准 **862/862**（**重锁 6 张 pending**：长离 4 张 rotation + 2 张 comp，逐卡 from→to 见 105 号 §4）、测试 **413 → 418**（+C411~C415）、schema S0~S5 H=0（W 74/1/0 未增）、audit ⑥=0 ⑦=0、`--strict` 0、scale-basis 0、27 号重生成（BUFFS 494 / 分级不变 / 引擎分支 0）、`DATA_APPROX` 30 → **32**；新纪律 **D138~D141**；**顺带查出 103 号 3 处偏差**（潜谋的原语选错 / A14 说「原文待核」其实给了数 / §0.2 与 §9.2 批 1b 清单不一致）**）**；上一档 **v428（见「一.gd」；103 号 §9.1「未建模机制批 1a · 静态条目补漏」—— **纯数据、引擎 0 行**：坎特蕾拉 固有「毒」（满层 12%）+ 延奏两条（elemdeep 湮灭 20% / skilldeep 共鸣技能 25%，`forNext`+`untilLeave`）、洛可可 固有「沉浸式演出」（攻击 +20%/12s，`skills:[e1,z01]` = **施放类型**口径）、仇远 固有【且从容】（vuln 50%/10s + **22 秒 ICD** + 忠烈死节 `write:{concerto:30}`）与【与尔同销万古愁】、秧秧·玄翎 C6【止如槁木】（六种效应 → `append z52 by:"owner"` + `emit` 必暴 + 1s 间隔 / 5 次 / 25s ICD）、漂泊者-衍射 C4 `r1.heal`（只进 `healTotal`）；★ **两条基线一位没动（1,091,342 ｜ 2,392,877）**、基准 **862/862**（**重锁 17 张 pending**，逐卡 from→to 与行级归因见 104 号 §4）、测试 **407 → 413**、schema S0~S5 H=0（W 74/1/0 未增）、audit ⑥=0 ⑦=0、`--strict` 0、scale-basis 0、27 号重生成（BUFFS 490 → **494**）、`DATA_APPROX` 29 → **30**（`yyxl_onfield` 已接线）；新纪律 **D133~D137**；**顺带查出 103 号 5 处写错**（维里奈 C6 治疗半条其实早已通、秧秧·玄翎是 6 种效应、洛可可名单混口径、坎特蕾拉写成 `skill:"q"` 永不触发、工量低估）**）**；上一档 **v427（2026-11-20，六、变更日志 v427 条；97 号 D2 —— `gndeep`（旧字段「光噪加深」）下线：3 条数据改 `effectdeep` + `effect:"光噪效应"`、乘区词表 `add 23→22 / buff 29→28 / all 32→31`、引擎 8 处 + 展示映射 4 处、审计白名单删掉旧名、新增 C404 守「写回旧字段也不生效」；**等价三件套全绿**：指纹 3120 行**逐字节相同**（SHA256 `8E1562AF…558B1`）/ 基准 **862 张**零重锁 / 两条基线 **1,091,342 ｜ 2,392,877 一位没动**；测试 **407 项**）**；上一档 **v426（2026-11-19，六、变更日志 v426 条；达妮娅 B 组（97 号 B1~B5 剩余）全部落地 —— 规则 35 → 44 条、98 号近似清单 28 → 29 项、基准重锁 10 张（旧值在 manifest.relock）、测试 **406 项** / 基准 **862 张**全绿 / 两条基线 **1,091,342 ｜ 2,392,877** 一位没动）**；上一档 **v425（2026-11-19，六、变更日志 v425 条；近似机制全量回扫 —— `DATA_APPROX` **10 → 28 项**（补 16 个角色 + 2 条全局），只多一条接线 `younuo_domain`（默认开 = 旧口径；关掉 **−584.003**），`skills:"*"` 成全局锚 + 全局项在轴行**合并成一行**；契约两条（`skills` 非空 / `"*"` 只给全局项）；测试 **404 项** / 基准 **862 张**全绿 / 两条基线 **1,091,342 ｜ 2,392,877** 一位没动）**；上一档 **v424（2026-11-19，六、变更日志 v424 条；批 5-2 —— A1 轴行「重新进战」进界面（多波次）+ A2 表达式 `segs` 改真段数（今天 0 差异）+ A4 心 1 链 15% 补 `onlyMode:"同奏"`（心指纹轴电磁档 c1/c3 **−5,943.431**、c6 **−6,492.478**）+ A5 补 2 张「0 链电磁 35%」守门卡（`effTotal` 29,067.617 → 34,881.140）+ C 锁暝 3 处只补注释 + D1 官方推荐配装只读表（65 角色）；新纪律 D127~D130）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：A4 只动心自己的指纹轴与 3 张 pending 卡，心不在预设两队；A1/A2/A5/C/D1 全是 0 数字），测试 **403 项**全绿（+C396~C400），角色基准 **862 张**全绿（+2 张 A5 新卡；重锁 3 张 `rotation/心@c1/@c3/@c6`，原因与旧值见 101 号 §2.4），指纹 **2928 行 / 差异 0**（改前存档 vs 改后只有 9 行不同 = A4 归因），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0，新增 D1 契约），audit ⑥=0 ⑦=0，`audit-role-branches --strict` 0，27 号重生成，交付包 `鸣潮伤害计算器-v424-20261119.zip`；上一档 **v423（2026-11-19，六、变更日志 v423 条；近似机制透明化 + 达妮娅【布景】初始状态 —— ① 盘出 **10 条**近似机制进 `window.DATA_APPROX`（3 条接线 / 7 条登记），轴表顶部一条汇总 + **轴行内提示与勾选框**（勾/取消立即重算，不弹窗）；② 达妮娅 `res.bu.init = true`（进场【布景】，原文固有【伪物弥留】「处于布景之形进入战斗时…」），并**按原文查出改正 r21/r31 的熵变窗口与形态切换装反**（布景之形 r21 = 熵变·幻灭 **12 秒** + 切幻灭；幻灭之形 r31 = 熵变·布景 **30 秒** + 切布景）；新纪律 D121~D126）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：达妮娅既不在预设两队、也不在预设队队友里），测试 **398 项**全绿（+C394/C395，改 C80/C93/C117/C118/C166/C352/C353），角色基准 **860 张**全绿（**两轮重锁 12 张**：达妮娅 8 + 穗穗 4，原因与旧值见 99 号 §3.4），指纹 **2928 行 / 差异 0**，schema S0~S5 H=0（新增近似项契约 6 组，4 组反向实测退出码 1），audit ⑥=0 ⑦=0，`audit-role-branches --strict` 0，27 号重生成，交付包 `鸣潮伤害计算器-v423-20261119.zip`；上一档 **v422（2026-11-19，六、变更日志 v422 条；批 5-1 —— **心【踏月归心】按链数分级（0 链 35% / 1 链起 42%）+ 心 C1「15% 平段」核实（早已在位，静态条目 `xin_c1_same`）+ 12 秒 ICD 建模（新原语 `on:"enter"` + `seed.combatAt`）+ 锁暝 C6/C3 精确化（`_duetLayerMul` / `provide`）+ 偏谐槽按真段数累积且 gain 3.2→1.4**）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：心/锁暝都不在预设两队或队友里；偏谐槽重标只让「谐1 处决」在那 8 张 pending 卡上首次成功），测试 **396 项**全绿（+C389~C393），角色基准 **860 张**全绿（**重锁 8 张**，原因与旧值见 94 号 §4.4），指纹 **2928 行 / 差异 0**，schema S0~S5 H=0（新增 `provide` 两条契约），audit ⑥=0 ⑦=0，`audit-role-branches --strict` 0，27 号重生成；**并顺带修掉 4 处测试串味**（C244/C245/C297/C300 把 `ECHO_CONFIG` 留在脏状态，实测 plan_zanfei 曾被污染成 5.18M／2.41M／2.17M／2.13M）；上一档 **v421（2026-11-19，六、变更日志 v421 条；迁移批 4-7 收官 —— **把 HTML 里最后 3 张数据表搬进 `data\`**：① 配装源表 `ECHO_CONFIG_SRC`（181 行 / 11 角色）→ `data\方案-配装.js` 的 `DATA_ECHO_CONFIG`（**P9 写回目标**：已登记进 `DATA_FILES` 且全局进 `vars()`）② 方案表 `PLANS`+`TEAM` → `data\方案-预设.js` 的 `DATA_PLANS`/`DATA_TEAM`（轴用 `axisFrom` 指路，不抄一份）③ 效应用数值表 → `data\枚举-效应.js`（机制表 6 条 / 偏移映射 3 条 / 全局参数：3674、电磁爆发三参数、霜渐本体、霜冻改写）+ `data\效应-倍率.js`（倍率表 7 条**函数**，**刻意不进 `DATA_FILES`**：JSON 化会丢函数）④ 顺手：声骸预设模板 `ECHO_PRESETS`（3 套，最后一张按角色键的表）→ 同文件 `DATA_ECHO_PRESETS`；新纪律 D112~D115；**「改角色只动 data\、改 HTML 只剩 UI」达成**）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：本批是纯数据搬迁，计算口径一字未改；`PLANS` 的轴仍由预设轴解析、`ECHO_CONFIG` 仍是同一份对象），测试 **391 项**全绿（+**C387** 三张表搬迁/同一份引用/9 处旧字面量 0 命中/5 组反向自证；+**C388** 保存→重载真往返），角色基准 **860 张**全绿（**零重锁**），指纹 **2928 行 / 差异 0**（**迁前/迁后输出文本逐字节相同**，SHA256 `35E488471460E62B952B5D374956DAE23DAB56FEFDCCB452DE464E582864DBDB`），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0，**新搬迁契约 7 组 / 66 条硬错误，10 条反向实测退出码 1**），audit ⑥=0 ⑦=0，`audit-role-branches --strict` 仍退出码 0，27 号重生成（执行代码分支 0 / 角色查找 0）；**HTML 825,378 → 812,721 字节（−251 行数据）**；★「改角色只动 `data\`、改 HTML 只剩 UI」**达成**（残余只有时间轴色带 `CHAR_TAG`，纯样式）；上一档 **v420（2026-11-19，六、变更日志 v420 条；迁移批 4-6 —— 同奏 10 处链数门槛 → `DATA_DUET.gates` + 6 处只读视图 → `DATA_MECH_VIEW.views` + 29 处槽位派生常量清零）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：7 个相关角色都不在预设两队/队友里），测试 **389 项**全绿（+C386，改写 C385），角色基准 **860 张**全绿（**零重锁**），指纹 **2928 行 / 差异 0**（迁前/迁后输出**文本逐字节相同**，SHA256 `bc347ab1…`）+ **定向探针 28 组场景 0 差异**，schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0，9 条新契约反向实测退出码 1），audit ⑥=0 ⑦=0，27 号重生成（执行代码分支 0；`buffMap.set` 25→21）；**扫描口径 N1 6→0 / N2 29→0（`--strict` 也退出码 0）**；上一档 **v419（2026-11-19，六、变更日志 v419 条；迁移批 4-5 —— **UI 字段 schema + 两个状态机对象，「执行代码里按角色名的机制分支」清零 ✅**：① UI 菲比输入块 → 数据声明 `DATA_AXIS_FIELDS` + 三个纯函数（`axisFieldsDecl` / `AxisFieldsHtml` / `AxisFieldsApply`），`currentAxis()` 的写死 `qy/fy` 改通用拷贝 → 以后加手填字段只改数据；② 莫宁 `hg` 参数下沉 `DATA_HARM_GAUGE`（max/gain/lockout + 谐振场 `owner 莫宁 +0.5·25s`），宿主留引擎（目标级共享状态）；③ 丹瑾 `resLayers` → 资源列命名表 `DATA_AXIS_RES_COL`（7 角色）；④ 新增 `_scripts\role-branch-scan.mjs` + `_scripts\audit-role-branches.mjs`（口径 = 执行代码，注释不计）+ 测试 C385 共用同一函数：B1 `chrCN(…)==="角色"` **1→0**、B2/B3/B4 = 0、N1 `_mech.get("<字面量>")` 6 处（数据键只读视图）、N2 29；新纪律 D104~D107）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：本批是纯等价迁移 + 死代码删除），测试 **388 项**全绿（+C384/C385；改写 C37/C201/C367），角色基准 **860 张**全绿（**零重锁**），指纹 **2928 行 / 差异 0**（迁前/迁后存档逐字节相同，SHA256 D795ADDA…），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0，6 条新契约反向实测退出码 1），audit ⑥=0 ⑦=0，27 号重生成（执行代码分支 0 / 状态机（引擎）0 角色 0 个）；上一档 **v418（2026-11-19，六、变更日志 v418 条；迁移批 4-4 —— **声明式效应结算（`settle` / `settleMod` / `TL.applyEffects` 返回值通路）**：心的电磁侧四件事（C1/C3 主动结算电磁效应伤害 / 电磁 dot 不衰减 / C6 电磁可暴击 80%·230% / 电磁爆发→霆心域）全部下沉到 `DATA_STATES.心` ⑬~⑱（规则 12→18），引擎里心的机制内联 **0 段**；5 件新原语 `settleMod` / `settle` / `settle.*` / `logEff` / `write.targetClear`；新纪律 D100~D103；两处口径差异已量化：`noDecay` 由「全局」收成「按效应」、C6 暴击由「dotStep 之后再乘」收成「dotStep 之内按效应乘」）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：心不在预设两队/队友里），测试 **386 项**全绿（+C382/+C383，改 C357），角色基准 **860 张**全绿（**零重锁**），指纹 **2928 行 / 差异 0**（2888 → 2928，+40 = 心轴 17→22 行 × 8 趟；迁前/迁后同轴 186 行 0 差异），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0，9 条新契约反向实测全退出码 1），audit ⑥=0 ⑦=0；上一档 **v417（2026-11-19，六、变更日志 v417 条；迁移批 4-3 —— **蚀域次数按原文改 10 次**（`r31.repeat[0].count: 7 → "auto"`：0~3 链 7 跳一位不动、4~6 链 10 跳）+ **技能护盾收敛到唯一来源 `DATA_SHIELD_GRANT`**（按原文核定：桃祈 30→18、鉴心 12/15→30、尤诺 e4 15→30、千咲 30 正确并补盾量；技能级 `shield` 字段物理删除，schema-check S5 拦新增）；新纪律 D97~D99）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：7 个相关角色都不在预设两队），测试 **384 项**全绿（+C380/+C381），角色基准 **860 张**全绿（重锁 2 张：`rotation/达妮娅@c6`、`comp/尤诺/r31`），指纹 **2888 行 / 差异 0**（2882 → 2888，+6 = 达妮娅等价轴 4~6 链各多 3 跳），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0；上一档 **v416（2026-11-19，六、变更日志 v416 条；迁移批 4-2 —— **D4 去名 8 处/4 角色 + 9 张 HTML 角色键数据表搬进 `data\`**：新增「跨系统桥登记表」`window.DATA_BRIDGES`（`team[]` 队伍级副作用 + `slots{}` 能力名→owner，「谁拥有这条桥」的唯一出处）+ 4 个技能级字段（`duetReset` / `energy.concertoSpend` / `hitTag` / `chase.tag`）；千咲（+3 效应上限）｜相里要 ×2（追击状态机+开窗）｜锁暝 ×3（provideFlag / 破隙清同奏+扣 20 协奏 / 念劫标记）｜心 ×2（pendingOn/pendingFlag）全部去名；六处角色查找族+两处 `axisChrs.has` 顺带清零；九张表全搬（专武名/武器精炼/护盾时长/同奏兜底删/模态/轴行提示/骇破死表删/charFull 删/预设轴 → 新文件 `data\方案-预设.js`）；★ 全量指纹 2882 行**迁前/迁后逐字节相同** + 20 组定点轴探针哈希相同；新纪律 D94~D96）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：千咲/相里要/锁暝/心 都不在预设两队、也不在预设队队友里），测试 **382 项**全绿（+C378/+C379），角色基准 **860 张**全绿（**零重锁**），指纹 **2882 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0；上一档 **v415（2026-11-19，六、变更日志 v415 条；迁移批 4-1 —— **守岸人星域 3 处清零 = 迁移总清零**：新原语族「声明式场地 + 段位门」（`data\机制-状态.js` 的 `window.DATA_FIELDS` = 队伍级共享状态 + `gate:{静态条目id: 需要第几段}` 的窗口改写与 `gated`；三个入口 `initFields / fieldStep / fieldGate` 的**顺序是契约** —— 推进在 `triggerBuffs` 之前、门在之后）；守岸人 9 个参数全部搬进数据、4 条静态条目去掉 `starStage`；新建守岸人指纹轴 **5 链 65 行**、迁前/迁后**逐字节相同**；新纪律 D91~D93）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：她本就在预设队，本批是等价迁移），测试 **380 项**全绿（+C377；C260~C263 改写），角色基准 **860 张**全绿（**零重锁**），指纹 **2882 行 / 差异 0**（2817 → 2882，+65 = 新轴），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0，`LEGACY_GONE` **27 → 28 人**；上一档 **v414（2026-11-19，六、变更日志 v414 条；迁移批 3f —— 批 3 的四个原语全部落地：**`tick`**（卜灵五雷荡煞阵：窗口内每 2 秒一跳、按事件补齐欠账）／**`panel.*`**（景燃每 1000 生命换算 + C2 命火）／**`seq`**（釉瑚吉兆组合的序列判定）＋给 `repeat` 补 `byChain[].count`（白芷频隙回响）；四处 258 行 0 差异；新纪律 D87~D90）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：四人都不在预设两队、也不在预设队队友里），测试 **379 项**全绿（+C373~C376），角色基准 **860 张**全绿（**零重锁**），指纹 **2817 行 / 差异 0**（2631 → 2817，+186 = 三条新轴），schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0，`LEGACY_GONE` **23 → 27 人**；上一档 **v413（2026-11-19，六、变更日志 v413 条；迁移批 3e —— 达妮娅收官：两个新原语 `repeat`（技能级：窗口/间隔/次数/起始偏移 + `byChain`，替代 `expandAuto` 里最后一处「蚀域」角色名内联）与 `write:{concerto:N}`（跨系统写的第二个键，pre 档新通路）；删 `daniaInTeam` 布尔；引擎里达妮娅专属机制 **0 处**；探针 10 组 98 行 + 指纹 234 行 0 差异；新纪律 D83~D86）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：达妮娅 不在预设两队、也不在预设队队友里），测试 **375 项**全绿（+C371~C372），角色基准 **860 张**全绿（**零重锁**），指纹 **2631 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0，`LEGACY_GONE` **仍 23 人**；上一档 **v412（2026-11-19，六、变更日志 v412 条；迁移批 3d —— 达妮娅 C2「引爆」+ C6 引爆声明化，两个新原语 `phase:"afterEffects"`+`when.burst`+`burst`（主动引爆）与 `write:{harmGauge:"max"}`（跨系统写偏谐值槽）；`daniaExtra` 整块删除；探针 55 行 hit + 7 行 effDetail + 6 组汇总全同、指纹 234 行 0 差异；新纪律 D78~D82）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动），测试 **373 项**全绿（+C368~C370），角色基准 **860 张**全绿（**零重锁**），指纹 **2631 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0，`LEGACY_GONE` **仍 23 人**；上一档 **v411（2026-11-19，六、变更日志 v411 条；迁移批 3c —— 达妮娅 C6「每击」buff 声明化（⑮ 规则：窗口 `[t,t]` + `buff[].thisHit`） + 两笔遗留账（① 爱弥斯指纹轴补 `ensureChar('琳奈')` 并与 v409 worktree 同轴对拍 **814 行 0 差异**；② UI 诊断块莫宁/爱弥斯改 **`DATA_DIAG` + `DiagStatusHtml`** 数据驱动，菲比输入块留批 4）：探针 **43 行**、达妮娅指纹 **224 行 0 差异**；新纪律 D73~D77）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动），测试 **370 项**全绿（+C365~C367），角色基准 **860 张**全绿（**零重锁**），指纹 **2631 行 / 差异 0**，schema S0~S5 H=0，audit ⑥=0 ⑦=0，`LEGACY_GONE` **仍 23 人**；上一档 **v410（2026-11-18，六、变更日志 v410 条；迁移批 3b —— `buff[].id` 模板（按受益者建实例）+ `forChr` + `hasBuff` + `when.applied` + `buff[].thisHit`：**收 3 处**（达妮娅 延1 聚爆+集谐 · 爱弥斯 延1 两段），探针 **43 命中行 + 61 行账本 0 差异**、达妮娅 **224 行** / 爱弥斯 **452 行**指纹 0 差异；新增 S5 三条契约（撞名 = H）；新纪律 D69~D72）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：达妮娅/爱弥斯 都不在预设两队、也不在预设队队友里），测试 **367 项**全绿（+C362~C364），角色基准 **860 张**全绿（**零重锁**），指纹 **2631 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1 / S5 W0），audit ⑥=0 ⑦=0，`LEGACY_GONE` **仍 23 人**；上一档 **v409（2026-11-18，六、变更日志 v409 条；迁移批 3a —— 队伍向原语 `team.*`（`all`/`count`/`except(x)`/`countOf(elem,x)`/`elem`/`has`）+ `self` + `forChr` 数组展开：**收 3 处**（心 延奏【身作千灯】「除心以外」→ `forChr:["{team.except(self)}"]`；露帕 荣光 `team.countOf('热熔', self)` + 追猎 `team.countOf('热熔')`，`DATA_STATES.露帕` 4 资源 / 6 规则），**爱弥斯 2 处登记不硬凑**（缺「每成员状态 + `buff[].id` 模板」）；逐位等价：露帕两侧对拍 **51 行 0 差异** + 删后与存档 51 行逐字节相同、心 **136 行 0 差异**；新纪律 D64~D68）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：露帕/心 都不在预设两队、也不在预设队队友里），测试 **364 项**全绿（+C359 心延奏除自己 / C360 露帕除自己热熔人数 / C361 `team.*` 契约），角色基准 **860 张**全绿（**零重锁**），指纹 **2623 行 / 差异 0**（露帕新轴 51 + 心轴补 8），schema S0~S5 H=0（S3 W74 / S4 W1），audit ⑥=0 ⑦=0，`LEGACY_GONE` **22 → 23 人**；上一档 **v408（2026-11-18，六、变更日志 v408 条；迁移批 2b-2 —— **心（4 处）**：**搬净 5 段** —— `DATA_STATES.心`（**4 资源 / 11 规则**：应世心 100（变1/2/3 +60）、照世心 300（变5/6 +300）、统御众机旗标（e03 进 / z06 退）、霆心域 100（**`res.txy.init` 表达式读 mode**：电磁+1 链进战补 50；轴行「资源」列手填走 pre 规则 `resCol`）＋ z04 消耗 100 应世心 / z06 清照世心（两条 `phase:"after"` 照抄旧位置）＋ 固有【循流引兴替】（同奏 + 变3/变6 → 自身攻击 +50%/8s）＋ C4 的「附加电磁效应/爆发」半条（`on:"effectNotice"` + `anyChr` + `chainMin:4` → 全队全属性 +20%/30s））；两个旧状态对象 `xinRes`/`xinTxy` **物理删除**，引擎只剩只读视图 `_xinView()/_xinTxyV()/_xinMech()`。**留引擎 4 段（全是通用能力缺失）**：延奏【身作千灯】「除心以外」缺 `team.except(self)`（批 3d）、C1/C3 主动结算电磁效应伤害缺「声明式效应伤害」、电磁 dot 不衰减 + C6 可暴击缺「效应结算修饰」、电磁爆发→霆心域缺跨系统返回值通路；同奏系统内 3 段（C4 的获得/响应同奏、C1/C3 同奏模态 buff、6 链同奏上限 + 变奏 pending）归批 4。★ **两个已知坑的处理**：**E3 模态** = 默认模态是「同奏」而电磁口径只在电磁成立 → 声明里 `if: mode === '电磁'`、指纹轴 `modes:[电磁,同奏]` 各 4 链（**8 趟 128 行**）、C4 用 `effectNotice`（挂在「实际附加之后」）而不是 `when.effAny`（只看技能声明）；**E4 队伍增益** = 单角色轴拿不到「除自己」的增益 → 指纹轴保留队友行（丽贝卡 z31 当受体）。新增通用能力 **D61：`res.init`/`res.max` 的表达式可读 `mode`**（首用 = 心 C1 进战补 50）。）→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：心不在预设两队/队友里），测试 **361 项**全绿（+C356 4 资源+固有+C4 / C357 内联宿量 5 删 4 留 / C358 init 可读 mode，三条都带反向自证；C180 样例换 守岸人/景燃），角色基准 **860 张**全绿（**零重锁**），指纹 **2564 行 / 差异 0**（心 8 趟 128 行 0 差异 + 40 组探针改前/改后逐字节相同），schema S0~S5 H=0（S3 W74 / S4 W1），audit ⑥=0 ⑦=0，`LEGACY_GONE` **21 → 22 人**；上一档 **v407（2026-11-18，六、变更日志 v407 条；迁移批 2b-1 —— **达妮娅（10 处 / 全库分支最多）**：67 号 §6-E2「3 条 `DATA_MODS` 是死数据」结案 = **同一逻辑的两份写法**（乘区/数值/属性改写逐字相同，**差别只在输入来源**：内联读手填口径、MODS 读真实资源）→ 取内联口径保 0 差异，「改读真实资源」的代价已量化（指纹 32 行 + 4 张卡 +5.33%/+4.28%/+3.07%，或 r02 那条 −12.95%/−10.90%/−7.83%）= **Q1 待拍板**；本批**搬净 7 段**：3 条 MODS 激活（a11~a14 +50%/视为共鸣解放、C3 满核 +1200%、r02 每枚 +150%）+ `DATA_STATES.达妮娅`（12 资源 / 19 规则：黯核间隔 12·6 秒与上限 3·5、熵变窗与布景·幻灭形态、共形 +40 与满 100 消耗、虚质 25/每秒 4、r21 熵变攻击 +30·90%/12s、C6 热熔 +60%、r02 消耗全部）；**留引擎 5 段**（延1 模态延奏要 `nextChr`+`buff[].id` 模板、C2 要「引爆」事件+跨系统写偏谐值满、C6 引爆要跨系统效应结算、蚀域等 `repeat`、C6「每击」buff 要 `buff.thisHit`）+ C3 的 +30 协奏能量（跨系统写）；★ 67 号 §6-E7 结案 = 给「黯核」一个**轴行入口**（`资源` 列 = 枚数）并新增基准卡 `case/达妮娅/a04`（0/1 链门关 128%、3/6 链门开 1328%，卡自己链敏感））→ 今折守 **1,091,342** ｜ 赞菲光 **2,392,877**（两条一位没动：达妮娅不在预设两队/队友里），测试 **358 项**全绿（+C352 资源机 / C353 MODS 激活 + 黯核入口 / C354 内联宿量边界 / C355 熵变 buff，四条都带反向自证；C180 样例换人），角色基准 **860 张**全绿（+`case/达妮娅/a04`，**零重锁**），指纹 **2564 行 / 差异 0**（达妮娅 8 趟 224 行 0 差异），schema S0~S5 H=0，audit ⑥=0 ⑦=0，`LEGACY_GONE` **20 → 21 人**；上一档 **v406（2026-11-18，六、变更日志 v406 条；迁移批 2a-3 —— **漂泊者-湮灭 C5 按原文改正**：删 `_mkE("a5",50,…)` 内联（触发技能应为 a10）+ 改 228.15×50% = **114.075%** + 补「暗涌状态」门（`res.anyong`/z11 写入）；完整轴链 5 **−2,799.150963** / 链 6 **−2,896.254935**、另「a10 单跑无暗涌」**−4,930.782040/次**）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：他不在预设两队），测试 **354 项**全绿，角色基准 **859 张**，指纹 **2564 行 / 差异 0**，schema S0~S5 H=0，audit ⑥=0 ⑦=0，`LEGACY_GONE` **20 人**；上一档 **v405（2026-11-18，七·v405 条；迁移批 2a-2 —— 陆·赫斯 空11→a21（`expandAuto` 角色名内联 → 技能级字段 `空11.followUp`）｜穗穗 C2（「使**触发该效果的角色**爆伤 +50%/30s」→ `DATA_STATES.穗穗` 的 pre 规则，**`forChr:["{evChr}"]`** 保住事件驱动归属，为此新增通用能力 `evChr` 变量 / `forChr` 的 `{}` 模板 / `when.effAny`）｜丹瑾 C2（对带【朱蚀之刻】的目标 +20% → 两条互补规则「写 + `buff[].off` 撤销」，`phase:"after"` 照抄旧内联在 `TL.applyEffects` 之后的位置）—— 三处 **226 行逐位 0 差异**、引擎里丹瑾机制分支 2 → **0 处**、穗穗进 `LEGACY_GONE`（18 → **19 人**））→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：三人都不在预设两队），测试 **353 项**全绿，角色基准 **859 张**，指纹 **2502 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1），audit ⑥=0 ⑦=0，27 号机制分支 30 处/15 角色 → **28 处/13 角色**；上一档 **v404（2026-11-18，一.fe；迁移批 2a-1 —— 露西 C2（脉冲干扰后 450% 衍射追加）搬进 `DATA_STATES.露西` 的 `append{z21,450,chainMin:2}` + C3（骇破响应·数据崩解倍率 +65%）落**数据侧** `data\角色-面板.js` 的 `harmResp.chainMult:{"3":1.65}`（`TL.harmStep` 一处通用读取）—— 引擎里露西的机制分支 2 → **0 处**，露西进 `LEGACY_GONE`（17 → **18 人**）；★ **67 号 §6-E1 结案**：复现「legacy on 侧拿不到 SQL 的 270%/560%」（`z31.mult` 238.6 vs 882.82/1574.76，每档 1 行、共 5 行），删内联后把指纹轴序**改回 e21 → z31**（指纹从此覆盖 270%/560%，行数仍 70、全量仍 2502）；⛔ **露西的 legacy 回退从此不可用** —— 写 `{"露西":true}` 只是关掉声明侧（实测丢 SQL −6,035.807754/链、丢 C2 追加 −4,216.127238~−9,301.559062），回退只能 `git revert`；等价证据 = 删前 `--legacy off --rows` **76 行** vs 删后 **76 行 0 差异** + 探针 **193 行 0 差异**（骇破响应 58,182.376350 ↔ 96,000.920977 = ×1.65））→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：露西不在预设两队、也不在预设队队友里）**，测试 **350 项**全绿（+C347 含反向自证），角色基准 **859 张**，指纹 **2502 行 / 差异 0**，schema S0~S5 H=0（S3 W74 / S4 W1），audit ⑥=0 ⑦=0，scale-basis 0；上一档 **v403（2026-11-18，一.fd；机制欠账批 = 用户 11-18 明确要求的 5 项：①绯雪【霜冻效应】（万世霜天：附加霜渐→霜冻、每次附加按**上限层数**结算、倍率共用霜渐、冰冻期间不清零、见心/居合 ≥10 层→消耗 10 层+【霜结】2 秒、霜罚移除、雪锈 1/2/3 层 30%/60%、102%+488%=590%、C6 最终伤害 25%）②洛瑟菈【胶卷】（补上缺的**消耗侧**：队友附加霜渐→消耗 1 层→追加 2 次霜渐/0.5 秒 1 次）+【变焦】（声骸技能爆伤 +10%/层）③`heal` 支持「攻击%/防御%」三档（11 个技能从 0 变真值；「治疗时」触发链零变化 —— 门判 `sd.heal` 存在性、窗口只看 ticks）④千咲/风主的「上限 +3」从「在队即给」改成「延奏窗口内、**攻击命中后**（`mainMult>0`）给 15/10 秒」⑤光噪上限**核查结论=有 2 个来源**（千咲「全异常效应+3」+ 穗穗【山衢之谣】山河水境「对应效应+3」，后者本批新接入），光噪 = 10+3+3=16；新增引擎原语 `rule.targets` / `say.times` / `on:"effects"`(跨角色) / `on:"effectNotice"` / `zone:"effCap",effect:"*"或"{effName}"` / `zone:"final"`+`effFinalOf()` / `heal.atkPct/defPct` / `res.init` 表达式 / `_num` 字符串模板）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：五个人都不在预设两队；治疗量不进 KPI 且「治疗时」判据未动）**，测试 **349 项**全绿，角色基准 **859 张**，指纹 **2502 行 / 差异 0**（穗穗 32 行登记为「有意差异」= 只多一条 `sui_effcap_dyn`、伤害逐位不变），schema S0~S5 H=0，audit ⑥=0 ⑦=0；上一档 **v402（2026-11-18，一.fc；迁移批 2-5 · 2c 收尾 —— 陆·赫斯 C6「对有【集谐·干涉】的目标视为额外 +2 层」→ `add:{final:"2 * harmBoost * 0.0012"}` + 引擎新增通用表达式变量 `harmBoost`（角色【谐度破坏增幅】，缺省 10），探针 8 组 0 差异；爱弥斯【同步率】/【共鸣率】（旧 `aimSync`/`aimReso` + 4 处内联）→ `res.sync`/`res.reso` + 5 条规则（不带模态门、`max` 写 1e6、上限走 `min(100,…)` 差值），探针 12 组 0 差异；★ `schema-check` S2 新增 `buff[].from` 死引用校验（登记字段 `fromDeadRef`/`fromDeadWhy` + 双向断言），全库只暴露 6 条（`DATA_STATES.莫宁` 的 `mo_r1_*`，条目 v366 已删）→ 判明无用途、删掉引用）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：两人都不在预设两队、陆·赫斯条款在 6 链、爱弥斯同步率不进伤害）**，测试 **344 项**全绿，60 角色 **1347** 技能，静态 BUFFS **491**，角色基准 **859 张**，指纹 **2502 行**，DATA_STATES 声明化 **33 角色**，条件术语 **17 个** / 条件门 **23 条**；上一档 **v401（2026-11-18，一.fb；迁移批 2-4 · 莫宁 r11 临界协议（`erConv` 两条静态条目）/ 谐振场窗口（`field:{harm}`）/ 观测+干涉标记（两条 `target` 规则）共 3 处声明化，引擎里莫宁机制分支 3 → 0 处、206 行逐字 0 差异；★ 仇远 C6 **按原文改正**：死引用 `变1` → 「退出【淋漓醉墨】」，链 6 +20,218.2876（15,548.0649 → 35,766.3525）、链 0 一位不动、`deadRef` 登记删除；引擎补 `erConv.base` 与 `nameTpl` 小数位；新增基准卡 `rotation/仇远@c6`）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：两人都不在预设两队、仇远条款在 6 链）**，测试 **342 项**全绿；上一档 **v400（2026-11-18，一.fa；迁移批 2-3 · 安可 C1（2 处）+ 尤诺【苍白死光的祝颂】+【满月领域】（3 处）声明化；引擎补 4 个通用能力 `buff[].start/end` 表达式、`buff[].off` 撤销、`floor/ceil/round/abs`、`preAny` 实时资源；★ 修掉两个校验盲区 —— schema-check S2 增查单数 `when.skill`（死引用须 `deadRef` 登记，双向断言）、乘区词表统一到新建的 `data\枚举-乘区.js`（add 23 / buff 29 / 旁路 3 / all 32）并由 S0 段反查引擎源码两张 switch；修完只暴露 1 条既有问题 = 仇远 C6，未改数据）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：两人都不在预设两队）**，测试 **340 项**全绿，静态 BUFFS **489**，角色基准 **858 张**，指纹 **2490 行**；上一档 **v399（2026-11-18，一.ez；迁移批 2-2 · D2 纯 append 三处：丽贝卡 C6 / 仇远 C6 / 相里要 C1，删 3 段旧内联、`LEGACY_GONE` 12→15、新增通用开关 `append.isBase`；顺带全库排查「躺尸声明」，真躺尸 4 条一个数字都没改）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：三人都不在预设两队、条款都在链 1/6 上）**；上一档 **v398（2026-11-18，一.ey；迁移批 2-1 · D2 首批 5 处：菲比/折枝/夏空 C6 + 珂莱塔 C3（`append`）+ 丹瑾 C4（`DATA_MODS` 的 `add.crit`），删 5 行旧内联、`LEGACY_GONE` 8→12）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：5 人里只有折枝在预设队，而预设链数 0、C6 是 6 链条款 → 0 影响）**；再上一档 **v397（2026-11-18，一.ex；迁移批 1 · 删 D1 死代码 28 处 + 9 个状态对象（52 隐式条件点）+ `legacyRoleBranches` 整表清空，**数据层一字未改、只做减法**）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：删前/删后 8 角色 1226 行逐位相同）**；再上一档 **v396（2026-11-18，一.ew；迁移批 0 · 给 6 个「无卡无轴」角色补覆盖：+102 张基准卡 + 6 条等价指纹轴，**引擎 / `data\*` / `test-engine` 一字未改**）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877**；上一档 **v395（2026-11-18，一.ev；异常效应修订：聚爆基准修正 + 霜渐分段线性且本体默认开 + 电磁间隔 5 秒 + 风蚀上限来源叠加到 12 层）→ 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动：光噪未改、四个效应的角色都不在预设两队、效应伤害不进直伤账）**。（上一档 v394 异常效应倍率换权威公式 `3674×f(n)` → 同值 1,091,342 ｜ 2,392,877：赞菲光那时 **−778** = 光噪 f(1) 0.30849→0.30，22 条附加即结算逐行 ×0.972473；再上一档 v393 B12-D 霜渐本体 + 四条持续治疗跳数：1,091,342 ｜ 2,393,655；v392 B12-C1 条件列 / 吟霖 C5 手动门 / 白芷治疗 10 跳：1,096,112 ｜ 2,393,655；v391 B12 第二块 追击/协同/召唤七条原语化：同值 1,096,112 ｜ 2,393,655；v390 B12 突破属性六项：1,096,112 ｜ 2,393,655；v389 B11 漂泊者四形态：今折守 1,079,476 ｜ 赞菲光 2,351,009；v388 今折守排密 + 韶光改自动：1,079,476 ｜ 2,334,779；v387 惊龙破空合成：1,151,568。）
**v480（2026-11-24；**J-36「静态条目按角色状态门控」原语（**改 html**）＋ `xlls_p5b`/`p5c` 接入** —— ① v479 登记的三处缺口（`isActive` 的 ctx 拿不到 `st.res`／`gate:{res}` 只在 rules 上／`_mkBuff` 不支持 `fromSet`）**只补第一处**：`Mech` 新增只读 `_liveN()` ＋ 导出 `Mech.stackLive()`（衰减已计入、不写簿记 —— `stackStep` 按 D149 在 `triggerBuffs` **之后**跑，直接读 `st.res` 会差一个事件）；`Engine.Buff` 新增 **`resGateFail()`**（min/max/eq 三分支，与规则侧 `gate` 同形）与 **`stateWhoOf()`**（`who` → `cfgOf(b)` → 本次施放者）；`isActive` 加 `b.resGate` 分支；`triggerBuffs` 透传 `resOf`、`runSimulation` 接 `Mech.stackLive(_mech,…)`；**四层通配判据（`erConv` 双半／`selfSetOwnedBy`／`cfgOf`／`benefitOf`）一字未动**。② **改前实测影响 = 0**（只加原语、无条目使用）：指纹 exit 0／2935／差 0、`baseline-run` **1075/1075**、`test-engine` **514**。③ 数据：`xlls_p5b` → **`xlls_p5b_{chr}`**（`wear:true` + `resGate:{res:"落雪",min:1}` + `skill:"共鸣解放"` + **`dur:6`**，旧 15 是错值）、`xlls_p5c` 补 `wear`+同 `resGate`；洛瑟菈／绯雪／穗穗 各建 `stack.落雪`(max1/15s/refresh) + `res.luoxueIcd`(25s) + 3 条 rule（获得／清除·共鸣解放／清除·延奏）⇒ rules **352 → 361（+9）**。④ 装牙：schema S2 四条硬契约（res 未声明／主语不唯一／半截条件 = **H**）、运行时 `window.__RESGATE_MISS`。⑤ 卡网 **1075 → 1079**（+4 张自造成对轴 `洛瑟菈.xlSnow` **31,859**／`.xlRitual` **21,574**／`.xlSnowOff` **199,443**／`.xlRitualOff` **147,581**），重锁 5 张（@c0/c1/c3/c6 **纯账本**；`@c0.echoPath` **13,701.318 → 13,409.288（−292.030／−2.13%）** —— 官方面板暴击率已满 100%，+25% 被 `min(1,…)` 吃掉 ⇒ D267 两半鉴别力分开证）。⑥ ★ **两条预设基线一位不动**：`plan_jin raw 1,089,426.575757075（1089427，hits 71）／plan_zanfei raw 2,339,257.704993412（2339258，hits 67）`。⑦ **`--vs-archive`（v479 存档）exit 1／62 行／硬失败 72 = 真实数字差**：62 行**全部且仅**由那两条条目解释（**R1 归因档**退回旧写法 ⇒ 全量比对 **差异 0／exit 0**）；受影响 穗穗（−3,863.75081610326／−4,061.747724391811／**−21,543.135298406938**）、珂莱塔（−4,416.110900684522／−10,155.498145041754／−10,155.498145041813）、白芷（−364.46467646831843／−403.5144632327829／−758.448561113215）、**釉瑚纯账本 4 行**；逐行比值珂莱塔/白芷恒 **1.137362637** ⇒ 单一原因，方向全部向下 = **撤销旧条目「任何技能都续 +25% 暴击」的白吃**。⑧ **代价（D288）**：`stack` 只能逐角色声明 ⇒ **名单外角色穿 xlls = p5 两半结构性 0**（上面 4 人）。⑨ 反向六档（串行、逐档 sha256 逐位还原）：摘 `resGate` ⇒ **1063/1079** + C515/C468 红｜摘 `wear` ⇒ **1079/1079 全绿**（卡网看不见这一半）+ **schema H 2** + C504/C515 红｜摘获得落雪 ⇒ 1075/1079｜摘 `resOf` ⇒ 1075/1079 + C515① 变 false｜`res` typo／删 `min` ⇒ schema **H1 + exit 1**。⑩ 验收：`baseline-run` **1079/1079**（闸0 60/280/296/154/288/1・文件面 340、闸1 60/278/2、闸1b 逐字、闸1c 140、闸2 **17/17**）、`test-engine` **两档串行均 515 项**、指纹 exit 0/2935/差 0、schema **H=0**（W S3 73／S4 1 不新增）、`phase-fields` PASS（361 rules）、⑥⑦无、rb 0、`domtest` **9/9**。**新登记 J-37**：p5b「延长 4 秒 × 至多 6 次」未建模（`ext` 会自延长开窗那一击 ⇒ 多算）。纪律 **26 号 §4.83 / D287~D289**（D289 = **子集 `--vs-archive` ≠ 全量**：子集跑出 28 行 `dania_etch_harm→elem` 假差异、全量 0）；报告 `_work\v480-静态状态门控与xlls.md`；112 号 v480 回执；备份 `_backup\v480-静态状态门控与xlls\pre\`（含 html））**；上一档 **v477（2026-11-24；**13 条同形套装 `onEffect` 主语回扫（8 套 → 20 条逐穿戴者 + 技能白名单）** —— ① 判据：原文「**角色**为敌人添加【X】时，**自身**…」⇒ 触发主语 = **穿戴者**；旧写法 `chr:"*"`+`onEffect` = 「本场任何人施加过即成立」⇒ 队友施加、穿戴者白吃，`scope:"team"` 还会把「自身」发给全队。② **独立复核推翻 v476 一处分类**：`qingxie` 那 4 条 `chr` 早已实名 `"qing"` ⇒ 不在本族、**不改**（v476 的 qing 7 张卡是上限口径）。③ **新发现 3 条施加通路**（第一版漏查 ⇒ `rotation/千咲` 一度 −24.62% 的少算已撤回）：`千咲`（虚湮·`target:{name,effect:true}` 任意命中）、`卜灵`（电磁 e11/变1）、`漂泊者-气动`（风蚀·延1 后任意命中）—— 纪律 **D280**。④ **判据分工**（D280/D281）：点名技能型 → `skills` 白名单（**`applyChainMin` 链门技能一律不进**：实测把 `ckLazy` 对照卡从 74,025.107 顶到 81,035＝+9.47%）；任意命中/声明式型 → `chr` 实名 + 保留 `onEffect`；`effectMode` 门型（心）加 `onlyMode`。⑤ 规模：`data\增益-BUFFS.js` **513 → 525 条**；卡网 **1073 张**（条数不变）；**22 条轴数字变 + 1 条只账本**（`rotation/千咲`）；`test-engine` **512 → 513**（+C513）；重锁 `manifest.relock.history[3].oldValues` **29 文件组**、`history[0]` 0 文件（最后两条追加 Δ0 的实证）。⑥ 数字（性质分开）：**撤销白吃（↓）** 心轴丽贝卡 z31 ×0.767102；**撤销低估（↑）** 施加那一击就开窗 —— 夏空 ×1.130435(1+0.30/2.9185)、洛瑟菈 ×1.052665(1+0.10/1.8995)、穗穗 ×1.054945(1+0.25/4.55)、达妮娅 ×1.058819(1+0.10/1.70)；**纯账本（0）** 千咲。⑦ ★ **两条预设基线一位不动：今折守 1,089,426.575757075（常量 1089427）／赞菲光 2,339,257.704993412（常量 2339258）**（预设 6 人都不穿这 8 套）。⑧ **对照套装连带扫描**：8 处对照/套装门卡改后**全部仍完整惰性**（`xgLazy` 74,888.796／`ckLazy` 74,025.107／`nyLazy` 63,108.754·96,192.690／`blOff` 155,525.708／`rlOff` 127,437.452／`echoPath` 18,788.944／`ckOff` 165,249.231／`xgOff` 124,349.615／`锁暝` 456,869.975 一位不动）。⑨ 验收：指纹 **exit 0／2935／差 0**；`--vs-archive`（v476 存档）**exit 1／173 行／187 硬失败 = 真实数字差**（逐行归因：卜灵 81／穗穗 36／心 33／千咲 30（0 行数字）／夏空 7）；`baseline-run` **1073/1073**（闸0 60/276/296/152/288/1、闸1 60/274/2、闸1b 三处逐字、闸1c 140、闸2 17/17）；`test-engine` **513 项**；schema **H=0**（W S3 73／S4 1 不新增）；⑥⑦无；rb 0；`phase-fields` PASS；`domtest` 9/9。⑩ 反向：整批退回通配 ⇒ `baseline-run` **1036/1073**＋`test-engine` 失败 3 项（C513/C504/C468），还原 `增益-BUFFS.js sha256 631DEAE6BA981C30…／147,845 B／LF` 逐位相同；C513 ⑥ 摘 `变1` ⇒ 夏空整轴 156,046.192→**154,593.579**（＝改前值，证明 +0.94% 全来自「施加即开窗」）。**B（3 条队伍型少算）**：`lbk_hb30` 可用 `chr:"*"`+`forChr:["丽贝卡"]` 数据修（未做）；`lx_c4_elem`／`lbk_c2_deep` **必须改 html**（`chr:"*"` 撞 `isActive` 链数门 `cfg("*")={}` ⇒ chain 门恒 false）⇒ **停下报经理**。纪律 26 号 **§4.80 / D279~D281**；报告 `_work\v477-onEffect主语回扫.md`；112 号 §7 回执；备份 `_backup\v477-onEffect主语回扫\pre\`（含 html 逐位对照）。）**；上一档 
> （再往前：v384 B9 今折守 1,134,156；v385 的 −8,007.019 = Q6 琼枝冰绡 −7,585.611 + Q8 时和岁稔白值 −421.408，逐行归因见一.el。）

```
errN = 0 ｜ 58 角色 ｜ 1278 技能 ｜ 323 BUFF ｜ BUFF 失效 0
赞菲守 1,420,258 ｜ 椿洛守 1,241,698 ｜ 今折守 1,225,406 ｜ 清达莫 1,788,719
```

跑法：`_scripts\回归探针.mjs` → `boot()` → `applyPlan+recalc`。
**任何改动后这 4 个数必须一致；不一致就必须解释，不能默默放过。**

### 一.b 现行基线（2026-11-08 · v206 声骸插槽制之后）

> 上面那行是 2026-11-03 的历史快照（当时还有 4 个方案，现已只剩 2 个），保留作对照。

```
errN = 0 ｜ 58 角色 ｜ 1278 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光（帧轴实测）1,900,474
测试 28 项全绿
```

变更原因（都要能复述）：
- **今折守 1,236,877 → 1,360,169**（+123,292）
  - 今汐 **+115,228**：3★ 主词条池补了「攻击% 30%」并真的进乘区（旧 `echoBonus` 只认 c3 的「增伤」，把「攻击%」吞了）
  - 守岸人 **+8,063**：1★ 槽第二主条「固定生命 +2280×2」计入生命基准（官方第二主音规则）
- **赞菲光 1,896,317 → 1,900,474**（+4,157）：漂泊者-衍射的声骸技能按生命缩放，吃同样那 4560 生命

**迁移等价性已实测**：把上面两条口径关掉后仍是 1,236,877 → 插槽化本身没改数字。
### 一.c 现行基线（2026-11-08 · v213 赞妮焰光被动之后）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能（v215 起含 心/锁暝）｜ BUFF 失效 0
今折守 1,360,169（未变） ｜ 赞菲光 2,412,719（v214 光噪附加即结算后；2,443,546 与 2,023,710 均已作废）
测试 30 项全绿
```

变更原因：赞妮【焰光】被动接入 —— 队友附加光噪 → 烈阳余烬 → 焰光，z13 每次吃满 40 点（详见 MECHANICS-CORE §十二）。
今折守没有赞妮，`zf=null`，一个数都不动。

### 一.d 现行基线（2026-11-08 · v217 偏谐值槽之后）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 36 项全绿（node _scripts/test-engine.mjs）
```

v217 新增（KPI 均未变）：
- **偏谐值槽**：`HARM_GAUGE`（上限/每段累积/锁定 5s），`谐1` 行满槽才处决；莫宁谐振场 +50% 累积。
  默认 gain=3.2 由赞菲光轴反推（10.09s 处决前 32 段 → 满槽）。
- **集谐层数自动**：`jxResp` 标记（莫宁/达妮娅/清宵/琳奈/陆·赫斯），层数 = 1 + 队伍响应者人数。
- **爱弥斯共鸣模态**：`ECHO_CONFIG['爱弥斯'].mode` 震谐/聚爆；延1 全队 +10%，附加对应状态者升 +20%。
- 数据缺口：appfeng 无「削韧值/偏谐值」数值，1C 自动处决与按 Cost 分档上限未建模。

### 一.e 现行基线（2026-11-08 · v218 琳奈/莫宁）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 39 项全绿（node _scripts/test-engine.mjs）
```

v218 新增（KPI 均未变；两个队都不在现有方案里）：
- **琳奈**：共鸣模态 震谐/集谐；光致变染载体（a31/a41/a51-53/变1）按模态挂偏移 25s；
  r1 全队 +24%/30s、变1 自身衍射 +25%/9s、a41 全队谐度破坏增幅 +40/30s。
- **莫宁**：静质量能 → z11 位势 → 广域 30s → 相对动能 → z21 反演 + 观测标记 30s；
  广域展开谐振场（槽 +50%）；进入广域时补 r01 三条场地 BUFF（下一次命中起）。
- `TL.harmStep` 响应伤害开始吃全队 `zone:"harm"` 增幅。
- 缺口：静质量能/相对动能每次回复量 appfeng 未给（默认每段 10，常量可调）；观测标记的干涉增伤未接。

### 一.f 现行基线（2026-11-08 · v219 爱弥斯/达妮娅）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 41 项全绿（node _scripts/test-engine.mjs）
```

v219 新增（KPI 均未变）：
- **爱弥斯震谐轨迹**：响应【震谐·干涉】+10 层（上限30/30s）；光翼共奏 e01/e11 追加 5 段
  （r21 星屑共振 10 段），每层 +4% 倍率；r21 后下一次光翼共奏免消耗轨迹。
- **达妮娅未竟的谎言**：聚爆模态 → 聚爆效应加深 60%/30s；集谐模态 → 下一位全伤 +15%/16s，
  附加集谐偏移后 +40%。旧的固定 40% `da_yy_deep` 已删除。
- 缺口：爱弥斯同步率/共鸣率/流辉、r31 终结条件；达妮娅黯核/虚质粒子/共形能量/蚀域/熵变强化。

### 一.g 现行基线（2026-11-08 · v220 共鸣链/专武）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 45 项全绿（node _scripts/test-engine.mjs）
```

v220 新增（KPI 未变；赞妮 5→6 链的 KPI 变化只在用户把 chain 调到 6 时出现）：
- **赞妮** 1/2/3/6 链修正，6 链：重斩 ×1.4 + 终夜每点焰光 +40% 加算 + 焰光<70 回 70。
  赞菲光 5→6 链 2,986,242 → 5,567,901（×1.86）。
- **折枝** 2 链：墨鹤 21→27。
- **心** 1/2/3/4/6 链；**锁暝** 1-6 链（含同奏层动态）。
- **心/锁暝专武**：玉阙玄华 / 沉冥（`WEAPONS` 默认映射）。
- 共鸣链审计：`机制交流/08-共鸣链审计.md`；145 → 132 缺失（伤害相关 45）。

### 一.h 现行基线（2026-11-08 · v221 共鸣链批次 2）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 46 项全绿（node _scripts/test-engine.mjs）
```

v221 新增（KPI 未变；链 0 基线）：
- 10 角色 / 15 条链：长离 2/6、吟霖 1、相里要 3、秋水 4/6、露帕 3、穗穗 5/6、
  尤诺 6、炽霞 1、秧秧 1/4/5、釉瑚 5。
- 链审计：132 → 117 缺失；伤害相关 45 → **30**。

### 一.i 现行基线（2026-11-08 · v222 共鸣链批次 3）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 47 项全绿（node _scripts/test-engine.mjs）
```

v222 新增（KPI 未变；链 0 基线）：
- 7 角色 / 10 条链：千咲 5、坎特蕾拉 2/3/6、卡卡罗 5、布兰特 2/6、露帕 5、忌炎 6、
  相里要 1（引擎动态：e21 额外 6 段 ×8%）。
- 链审计：117 → 107 缺失；伤害相关 30 → **20**。

### 一.j 现行基线（2026-11-08 · v223 共鸣链批次 4）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,360,169 ｜ 赞菲光 2,412,719
测试 49 项全绿（node _scripts/test-engine.mjs）
```

v223 新增（KPI 未变；链 0 基线）：
- 8 角色 / 10 条链：卡卡罗 6、凌阳 5、露西 2、夏空 4/6、散华 1、卜灵 1、安可 1、吟霖 5/6。
- 链审计：107 → 97 缺失；伤害相关 20 → **10**（剩丹瑾/千咲/尤诺/卜灵6/秋水3/莫特斐/釉瑚2/渊武3）。

### 一.k 现行基线（2026-11-08 · v224 武器谐振修复）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,440,739 ｜ 赞菲光 2,474,689
测试 50 项全绿（node _scripts/test-engine.mjs）
```

v224 基线变化原因（全部是武器谐振顶层属性此前漏算）：
- 今折守 +80,570：时和岁稔 elem ALL 12% +52,456；掣傀之手 atk12%+elem12% +23,600；星序协响 hp12% +4,513。
- 赞菲光 +61,970：焰光裁定 atk12% +10,140；和光回唱 atk12% +81,335；和光回唱 skill 类型过滤 −29,506。
- 拆分：移除全部 `:top:` buff 后回到 1,360,169 / 2,383,213（后者比旧 2,412,719 低 29,506 = 类型过滤修正）。
- 武器审计：`机制交流/09-武器谐振审计.md`；剩余 60 条 `trig&&!dur` 过度应用、vuln 效应名未匹配。

### 一.l 现行基线（2026-11-08 · v225 武器触发/类型）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,440,739 ｜ 赞菲光 2,475,953
测试 50 项全绿（node _scripts/test-engine.mjs）
```

v225 在 v224 基础上追加：
- `eff` 的 defIgnore 之前未映射到引擎 `def`，实际一直没算；现映射并 onlyTypes（焰光裁定只普攻）。
- def→defPct、hp→hpPct；附加效应触发改为通配；elemdeep 属性过滤；vuln 效应名匹配。
- 赞菲光 2,474,689 → 2,475,953（+1,264，焰光裁定普攻无视防御）。
- 仍剩凌空/翼锋/金穹/东落/骇行等少量 atk/def `trig&&!dur` 按常驻全伤害应用。

### 一.m 现行基线（2026-11-08 · v226 武器触发/焰光加深）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,566,342
测试 50 项全绿（node _scripts/test-engine.mjs）
```

v226 关键变化：
- `Engine.Buff.isActive` 支持按技能类型（普攻/重击/共鸣解放…）匹配触发，武器 `trig` 才真正生效。
- `weaponResoBuffs` 合并同一效果的多个触发方式（时和岁稔 变奏/共鸣技能 → 一条 +24%）。
- 焰光裁定：普攻后 6s，自身伤害无视 8~16% 防御 + 光噪效应加深 50~100%（按 appfeng 原文补）。
- 凌空/翼锋/金穹 15s、东落 12s、骇行 3 层已按原文补。
- 拆分：移除 `wp:jin:0` → 1,440,739；移除 `wp:zan:0` → 2,550,899；移除 `wp:zan:1` → 2,512,898。

### 一.n 现行基线（2026-11-08 · v227 武器审计收尾）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,566,342
测试 51 项全绿（node _scripts/test-engine.mjs）
```

v227 补完四把条件武器（白昼之脊/灼霜/天之苍苍/蜃影）的时长、类型、效应易伤；
KPI 未变（不在当前方案）。武器伤害相关效果已全部接入，剩余只是层数精度
（蜃影 2 层、东落逐层、骇行受伤掉层）。

### 一.o 现行基线（2026-11-08 · v228 莫特斐/秋水链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,566,342
测试 52 项全绿（node _scripts/test-engine.mjs）
```

v228 新增：莫特斐 1/5 链（加强音协同）、秋水 3 链（穿雾 2 颗子弹）。
缺失链 97→94；伤害相关 10→**7**（丹瑾 2/4、千咲 4、尤诺 2、卜灵 6、釉瑚 2、渊武 3）。

### 一.p 现行基线（2026-11-08 · v229 castTypes）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 53 项全绿（node _scripts/test-engine.mjs）
```

v229 新增技能字段 `castTypes`（施放类型）：
- 赞妮 z11/z12/z13/z15 = 普攻施放 / 重击伤害 → 焰光裁定的「施放普攻时」触发现在生效；
- 今汐 e21-e24=普攻、e25=重击；仇远 a11-a14=普攻、e1=重击；相里要 r2-r4=普攻、r5=共鸣技能；嘉贝莉娜 z13=重击。
- 赞菲光 2,566,342 → **2,938,909**（+372,567）。
- 文档 `机制交流/10-施放类型castTypes.md`。

### 一.q 现行基线（2026-11-08 · v230 丹瑾/卜灵链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 54 项全绿（node _scripts/test-engine.mjs）
```

v230 新增：丹瑾 2 链（朱蚀之刻 +20%）、卜灵 6 链（三才合一 25%→50%）。
缺失链 94→92；伤害相关 7→**5**（丹瑾4、千咲4、尤诺2、釉瑚2、渊武3）。

### 一.r 现行基线（2026-11-08 · v231 尤诺2链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 55 项全绿（node _scripts/test-engine.mjs）
```

v231 新增：尤诺 2 链（苍白死光 5 层起、满月领域每 0.5s +1 至 10 层；
4%/层，10 层额外 +40% 全伤）。缺失链 92→91；伤害相关 5→**4**
（丹瑾4、千咲4、釉瑚2、渊武3）。

### 一.s 现行基线（2026-11-08 · v232 千咲4链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 56 项全绿（node _scripts/test-engine.mjs）
```

v232 新增：千咲 4 链（虚无绞痕 → 直接伤害附虚湮，ICD 2s→1s；
虚湮每层 2% 无视防御已接入防御区）。缺失链 91→90；伤害相关 4→**3**
（丹瑾4、釉瑚2、渊武3）。

### 一.t 现行基线（2026-11-08 · v233 釉瑚2链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 57 项全绿（node _scripts/test-engine.mjs）
```

v233 新增：釉瑚 2 链（诗中物对偶/联珠/合说加成额外生效一次）。
缺失链 90→89；伤害相关 3→**2**（丹瑾4、渊武3）。

### 一.u 现行基线（2026-11-08 · v234 护盾/功能第一刀）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 58 项全绿（node _scripts/test-engine.mjs）
```

v234 新增护盾系统：
- 技能 `shield:{stat,pct,dur,team}`；渊武 r1 / 夏空 r01 / 尤诺 e4 已标注。
- 护盾事件触发荣斗铸锋（atk/cdm 5层）与冥途夜行（crit 4层+热熔）。
- 文档 `机制交流/11-护盾与功能buff.md`；C56。
- 其余护盾/治疗/能量/抗打断/牵引/不倒下待补。

### 一.v 现行基线（2026-11-08 · v235 治疗→套装）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,520,073 ｜ 赞菲光 2,938,909
测试 59 项全绿（node _scripts/test-engine.mjs）
```

v235 新增治疗事件：
- 技能 `heal:true`；釉瑚 e11 / 尤诺 e4 已标注。
- 隐世回光 p5（全队 atk +15%/30s）、星构寻辉 p5（0.2%×偏谐效率/4s）。
- C57；其余治疗/能量/抗打断/牵引/不倒下待补。

### 一.w 现行基线（2026-11-08 · v236 守岸人治疗→隐世）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 60 项全绿（node _scripts/test-engine.mjs）
```

v236 补守岸人/维里奈/白芷治疗事件；守岸人默认隐世回光，e01 治疗触发 p5
全队 atk +15%/30s，今折守 +77,915。C58。

### 一.x 现行基线（2026-11-08 · v237 渊武3链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 61 项全绿（node _scripts/test-engine.mjs）
```

v237 新增 `zone:"defMult"`（基于防御的额外基础伤害）；渊武 3 链 e11 倍率
7.96→20.67、伤害 ×2.596。缺失链 89→88；伤害相关 2→**1**（只剩丹瑾4）。

### 一.y 现行基线（2026-11-08 · v238 布兰特护盾）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 62 项全绿（node _scripts/test-engine.mjs）
```

v238 新增布兰特 a11 护盾事件（30s 全队，护盾量待补）；C60。
其余功能类继续补。

### 一.z 现行基线（2026-11-08 · v239 鉴心/桃祈护盾）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 63 项全绿（node _scripts/test-engine.mjs）
```

v239 新增鉴心 e31-e34、桃祈 a21-a23 护盾事件（15s/18s 自身，护盾量待补）；C61。
其余功能类继续补。

### 一.aa 现行基线（2026-11-08 · v240 功能状态）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 64 项全绿（node _scripts/test-engine.mjs）
```

v240 新增 `utility:{interrupt,pull,noDeath}` 与 `runSimulation.utility` 状态；
心 r01（45s）、鉴心 e31-e34（15s）已标注；C62。

### 一.ab 现行基线（2026-11-08 · v241 协奏能量）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 65 项全绿（node _scripts/test-engine.mjs）
```

v241 读取 `energy.concerto`（809 条技能），`runSimulation.energy` 累计每角色协奏；
C63；只记录不改伤害。

### 一.ac 现行基线（2026-11-08 · v242 奥古斯塔护盾）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 66 项全绿（node _scripts/test-engine.mjs）
```

v242 新增奥古斯塔被动护盾（2.5% 生命+350，5s，0.5s ICD）；
C64；其余功能类继续补。

### 一.ad 现行基线（2026-11-08 · v243 同奏）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 67 项全绿（node _scripts/test-engine.mjs）
```

v243 同奏：`DUET.gainOn` 增加锁暝 r01；C65（锁暝 r01→心 变2 响应）。
文档 `机制交流/12-同奏与响应同奏.md`。

### 一.ae 现行基线（2026-11-08 · v244 景燃画地）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 68 项全绿（node _scripts/test-engine.mjs）
```

v244 新增景燃画地被动护盾（1.6% 生命+700，5s，0.5s ICD；
变1/e01/e21 后 15s 窗口触发）；C66。

### 一.af 现行基线（2026-11-08 · v245 延奏治疗）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 69 项全绿（node _scripts/test-engine.mjs）
```

v245 新增卜灵/白芷延奏治疗事件；C67。

### 一.ag 现行基线（2026-11-08 · v246 丹瑾4链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 70 项全绿（node _scripts/test-engine.mjs）
```

v246 丹瑾 4 链：轴资源列=彤华，≥60 时缭乱/纷落暴击 +15%；C68。
缺失链 88→87；**伤害相关 1→0**（剩余全部功能性链）。

### 一.ah 现行基线（2026-11-08 · v247 心延迟同奏）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 71 项全绿（node _scripts/test-engine.mjs）
```

v247 心：变1/变2/变3 后下一次 r01/r02 获得同奏（`DUET.gainCond`）；C69。

### 一.ai 现行基线（2026-11-08 · v248 心资源）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 72 项全绿（node _scripts/test-engine.mjs）
```

v248 心资源：变奏应世相 +60 应世心、变奏照世相 +300 照世心；
`runSimulation.xin`；C70。文档 `机制交流/13-心与锁暝资源.md`。

### 一.aj 现行基线（2026-11-08 · v249 锁暝妄执）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 73 项全绿（node _scripts/test-engine.mjs）
```

v249 锁暝妄执：r01/变奏 +200，上限 800；`runSimulation.suo`；C71。

### 一.ak 现行基线（2026-11-08 · v250 莫宁干涉）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 74 项全绿（node _scripts/test-engine.mjs）
```

v250 莫宁：处决观测标记 → 干涉标记 8s + 全队暴伤
min(32%, 0.2%×(ER-100))；C72（ER120 → +4%）。

### 一.al 现行基线（2026-11-08 · v251 清宵心识）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 75 项全绿（node _scripts/test-engine.mjs）
```

v251 清宵心识锁定：集谐干涉 +1 层（上限15），每层加深2%/前7层+5%；
C73（5层 ×1.35）。

### 一.am 现行基线（2026-11-08 · v252 清宵资源）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 76 项全绿（node _scripts/test-engine.mjs）
```

v252 清宵琴心/剑韵：行罚+45、金声再+30；改韵易调+30；C74。

### 一.an 现行基线（2026-11-08 · v253 同奏上限）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 77 项全绿（node _scripts/test-engine.mjs）
```

v253 锁暝自身同奏增益上限 1 层，重复获得只刷新；C75。

### 一.ao 现行基线（2026-11-08 · v254 陆·赫斯）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 78 项全绿（node _scripts/test-engine.mjs）
```

v254 陆·赫斯：日髓能流满300 → 黄金的裁量，斩杀日冕 +110%；C76（×2.1）。

### 一.ap 现行基线（2026-11-08 · v255 达妮娅黯核）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 79 项全绿（node _scripts/test-engine.mjs）
```

v255 达妮娅：r02 放逐第2段每枚黯核 +150% 倍率；C77（3枚 ×5.5）。

### 一.aq 现行基线（2026-11-08 · v256 达妮娅蚀域）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 80 项全绿（node _scripts/test-engine.mjs）
```

v256 达妮娅蚀域：r31 后 30s，每4s 一次 r11，共7次；C78。

### 一.ar 现行基线（2026-11-08 · v257 达妮娅熵变）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 81 项全绿（node _scripts/test-engine.mjs）
```

v257 达妮娅 r21 → 熵变强化·幻灭之形：攻击+30%/12s；C79。

### 一.as 现行基线（2026-11-08 · v258 达妮娅虚质）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 82 项全绿（node _scripts/test-engine.mjs）
```

v258 达妮娅：幻灭普攻 a11-a14 虚质>0 时 +50% 倍率；C80（×1.5）。

### 一.at 现行基线（2026-11-08 · v259 达妮娅黯核）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 83 项全绿（node _scripts/test-engine.mjs）
```

v259 达妮娅：熵变期间每12s +1 黯核（上限3），r02 消耗；C81（1枚 ×2.5）。

### 一.au 现行基线（2026-11-08 · v260 爱弥斯同步率）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 84 项全绿（node _scripts/test-engine.mjs）
```

v260 爱弥斯同步率：z02/z12 +100，e01/e11 -100，r31 清零；C82。

### 一.av 现行基线（2026-11-08 · v261 陆·赫斯阵列）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 85 项全绿（node _scripts/test-engine.mjs）
```

v261 陆·赫斯：空11 落地 → 日髓阵列 a21；C83。

### 一.aw 现行基线（2026-11-08 · v262 爱弥斯即刻）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 86 项全绿（node _scripts/test-engine.mjs）
```

v262 爱弥斯：轴资源标记即刻响应，z02/z12 暴伤+300%；C84。
新增 `机制交流/14-机制实现总览.md`。

### 一.ax 现行基线（2026-11-08 · v263 清宵天钧前）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 87 项全绿（node _scripts/test-engine.mjs）
```

v263 清宵：天钧荡煞解锁前，昙体普攻/闪避反击 +100%；C85（×2）。

### 一.ay 现行基线（2026-11-08 · v264 终局之释义）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 88 项全绿（node _scripts/test-engine.mjs）
```

v264 陆·赫斯：斩杀日冕叠终局之释义（上限3），r1 每层+25%；C86。

### 一.az 现行基线（2026-11-08 · v265 黄金日髓）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 89 项全绿（node _scripts/test-engine.mjs）
```

v265 陆·赫斯：曜后下一次空11/日髓阵列 +110%；C87（×2.1）。

### 一.ba 现行基线（2026-11-08 · v266 陆·赫斯6链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 90 项全绿（node _scripts/test-engine.mjs）
```

v266 陆·赫斯6链：终局之释义每层额外 +40%；C88。

### 一.bb 现行基线（2026-11-08 · v267 黄金条件）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 91 项全绿（node _scripts/test-engine.mjs）
```

v267 修正：只有日髓≥300 的 e31 才强化下一次空11/日髓阵列；C89。

### 一.bc 现行基线（2026-11-08 · v268 陆·赫斯6链集谐）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 92 项全绿（node _scripts/test-engine.mjs）
```

v268 陆·赫斯6链：对集谐干涉目标视为+2层；C90（×1.0234）。

### 一.bd 现行基线（2026-11-08 · v269 陆·赫斯日髓）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 93 项全绿（node _scripts/test-engine.mjs）
```

v269 陆·赫斯：变奏 +100 日髓，斩杀日冕消耗100；C91。

### 一.be 现行基线（2026-11-08 · v270 莫宁治疗）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 94 项全绿（node _scripts/test-engine.mjs）
```

v270 莫宁：r01/r11 谐振场治疗 → 隐世/星构；C92。

### 一.bf 现行基线（2026-11-08 · v271 达妮娅类型）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 95 项全绿（node _scripts/test-engine.mjs）
```

v271 达妮娅：虚质>0 时幻灭普攻伤害类型转为共鸣解放；C93。

### 一.bg 现行基线（2026-11-08 · v272 锁暝念起念深）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 96 项全绿（node _scripts/test-engine.mjs）
```

v272 锁暝：e03→念深，e04/刻心念→念起；`suo.phase`；C94。

### 一.bh 现行基线（2026-11-08 · v273 达妮娅双类型）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 97 项全绿（node _scripts/test-engine.mjs）
```

v273 达妮娅：虚质>0 伤害=共鸣解放、施放=普攻；C95。

### 一.bi 现行基线（2026-11-08 · v274 达妮娅共形）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 98 项全绿（node _scripts/test-engine.mjs）
```

v274 达妮娅：共形能量 r02+40（上限100），r31 消耗；C96。

### 一.bj 现行基线（2026-11-08 · v275 共形门控）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 99 项全绿（node _scripts/test-engine.mjs）
```

v275 达妮娅：共形未满时 r31 不消耗；C97。

### 一.bk 现行基线（2026-11-08 · v276 清宵弦剑）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 100 项全绿（node _scripts/test-engine.mjs）
```

v276 清宵：z01 后下一次 z11 +100%；C98。

### 一.bl 现行基线（2026-11-08 · v277 弦剑锁定）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 101 项全绿（node _scripts/test-engine.mjs）
```

v277 清宵：z01 对目标 +3 层心识锁定；C99。

### 一.bm 现行基线（2026-11-08 · v278 手动前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 102 项全绿（node _scripts/test-engine.mjs）
```

v278 时间轴新增「前置」「满足」两列；C100。文档 15。

### 一.bn 现行基线（2026-11-08 · v279 黯核前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 103 项全绿（node _scripts/test-engine.mjs）
```

v279 达妮娅 r02 支持前置黯核；C101。

### 一.bo 现行基线（2026-11-08 · v280 手动可见）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 104 项全绿（node _scripts/test-engine.mjs）
```

v280 手动状态显示 + 赞妮 z13 焰光前置；C102。

### 一.bp 现行基线（2026-11-08 · v281 同奏满足）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 105 项全绿（node _scripts/test-engine.mjs）
```

v281 满足开关→同奏1层；C103（仅测试，HTML 同 v280）。

### 一.bq 现行基线（2026-11-08 · v282 轴表渲染）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 106 项全绿（node _scripts/test-engine.mjs）
```

v282 轴表前置/满足列渲染验证；C104（HTML 同 v280）。

### 一.br 现行基线（2026-11-08 · v283 共鸣率前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 107 项全绿（node _scripts/test-engine.mjs）
```

v283 爱弥斯 r31 可手动顶满同步/共鸣；C105。

### 一.bs 现行基线（2026-11-08 · v284 currentAxis）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 108 项全绿（node _scripts/test-engine.mjs）
```

v284 currentAxis 保留 pre/flag；C106（HTML 同 v283）。

### 一.bt 现行基线（2026-11-08 · v285 满足覆盖）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 110 项全绿（node _scripts/test-engine.mjs）
```

v285 满足开关覆盖 e01/z13；C107/C108（HTML 同 v283）。

### 一.bu 现行基线（2026-11-08 · v286 心资源）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 111 项全绿（node _scripts/test-engine.mjs）
```

v286 心 z04/z06 手动资源；C109。

### 一.bv 现行基线（2026-11-08 · v287 妄执清空）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 112 项全绿（node _scripts/test-engine.mjs）
```

v287 锁暝 e03/e04 满妄执→清空；C110。

### 一.bw 现行基线（2026-11-08 · v288 禁锁契主）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 113 项全绿（node _scripts/test-engine.mjs）
```

v288 锁暝 e01→禁锁契主12s，解伞形+100%/暴伤；C111。

### 一.bx 现行基线（2026-11-08 · v289 禁锁过期）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 114 项全绿（node _scripts/test-engine.mjs）
```

v289 禁锁契主12s过期；C112（HTML 同 v288）。

### 一.by 现行基线（2026-11-08 · v290 协契）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 115 项全绿（node _scripts/test-engine.mjs）
```

v290 锁暝协契状态30s；C113。

### 一.bz 现行基线（2026-11-08 · v291 协契增伤）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 116 项全绿（node _scripts/test-engine.mjs）
```

v291 协契给下一位导电+30%+20%/层 8s；C114。

### 一.ca 现行基线（2026-11-08 · v292 统御众机）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 117 项全绿（node _scripts/test-engine.mjs）
```

v292 心 e03→统御，z06结束；C115。

### 一.cb 现行基线（2026-11-08 · v293 心前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 118 项全绿（node _scripts/test-engine.mjs）
```

v293 心 z04 前置60 清零；C116（HTML 同 v292）。

### 一.cc 现行基线（2026-11-08 · v294 达妮娅前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 119 项全绿（node _scripts/test-engine.mjs）
```

v294 达妮娅 a11 前置虚质；C117。

### 一.cd 现行基线（2026-11-08 · v295 达妮娅满足）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 120 项全绿（node _scripts/test-engine.mjs）
```

v295 达妮娅 a11 满足虚质；C118（HTML 同 v294）。

### 一.ce 现行基线（2026-11-08 · v296 心6链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 121 项全绿（node _scripts/test-engine.mjs）
```

v296 心6链重击+60%；C119。

### 一.cf 现行基线（2026-11-08 · v297 清宵前置）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 122 项全绿（node _scripts/test-engine.mjs）
```

v297 清宵 z11 前置100 清零；C120（HTML 同 v296）。

### 一.cg 现行基线（2026-11-08 · v298 剩余清单）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 122 项全绿（node _scripts/test-engine.mjs）
```

v298 新增 `机制交流/16-剩余机制与原因.md`。

### 一.ch 现行基线（2026-11-08 · v299 破隙移除同奏）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 123 项全绿（node _scripts/test-engine.mjs）
```

v299 锁暝 e01 移除同奏/耗20协奏；C121。

### 一.ci 现行基线（2026-11-08 · v300 同奏buff清除）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 124 项全绿（node _scripts/test-engine.mjs）
```

v300 破隙后同奏增益 buff 消失；C122（HTML 同 v299）。

### 一.cj 现行基线（2026-11-08 · v301 验收报告）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 124 项全绿（node _scripts/test-engine.mjs）
```

v301 新增 `机制交流/17-验收报告.md`。

### 一.ck 现行基线（2026-11-08 · v302 赞妮6链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 125 项全绿（node _scripts/test-engine.mjs）
```

v302 赞菲光 6链/5链 KPI ×1.928；C123。

### 一.cl 现行基线（2026-11-08 · v303 验收更新）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 125 项全绿（node _scripts/test-engine.mjs）
```

v303 验收报告补 6链 ×1.928 / 125 项。

### 一.cm 现行基线（2026-11-08 · v304 念劫）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 126 项全绿（node _scripts/test-engine.mjs）
```

v304 锁暝 a10/a11 念劫→念起；C124。

### 一.cn 现行基线（2026-11-08 · v305 验收补念劫）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 126 项全绿（node _scripts/test-engine.mjs）
```

v305 验收报告补念劫/126 项。

### 一.cp 现行基线（2026-11-08 · v306 轴行诊断）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 127 项全绿（node _scripts/test-engine.mjs）
```

v306 轴行 🔍 诊断 + 模态徽章；C125。

### 一.cq 现行基线（2026-11-08 · v307 手动列提示）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 128 项全绿（node _scripts/test-engine.mjs）
```

v307 未接前置红字提示/模态切换验证；C126。

### 一.cr 现行基线（2026-11-08 · v308 注释/文档）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,597,988 ｜ 赞菲光 2,938,909
测试 128 项全绿（node _scripts/test-engine.mjs）
```

v308 HTML 顶部总注释/关键函数 JSDoc + 19/20 模块文档。

### 一.cs 现行基线（2026-11-08 · v309 buff归属）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,374,212 ｜ 赞菲光 2,736,208
测试 129 项全绿（node _scripts/test-engine.mjs）
```

v309 修复自身 buff 串队；C127。

### 一.ct 现行基线（2026-11-08 · v310 手动消耗/开关）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,374,212 ｜ 赞菲光 2,736,208
测试 133 项全绿（node _scripts/test-engine.mjs）
```

v310 轴列「消耗」+ ⚙ 手动开关；C128/C130/C131。

### 一.cv 现行基线（2026-11-08 · v311 光主6链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,374,212 ｜ 赞菲光 2,736,208
测试 134 项全绿（node _scripts/test-engine.mjs）
```

v311 光主6链·长路归鸣减抗；C132。

### 一.cw 现行基线（2026-11-08 · v312 三队链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,374,212 ｜ 赞菲光 2,736,208
测试 136 项全绿（node _scripts/test-engine.mjs）
```

v312 光主1/2/5、菲比1/3/6 链；C133/C134。

### 一.cx 现行基线（2026-11-08 · v313 守/汐/枝链）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,374,212 ｜ 赞菲光 2,736,208
测试 137 项全绿（node _scripts/test-engine.mjs）
```

v313 今汐C1/折枝C4触发修正；C135。


## 二、数据权威源（优先级从高到低）

1. **实机/视频实测**（用户确认过的）——最高
2. `data\*.js`（当前标准文件，已清理，只留 8 个）
3. appfeng `/json/avatar/{id}.json`（官网数据，**可能过期**）
4. 历史备份 `_backup\data历史\`（只做溯源，不作依据）

**已知例外**（要写进 `_scripts\skill-overrides.json`，重导不会被覆盖）：
- 秋水 `变1 = 302.22`（appfeng 给 198.81 是过期值；用户确认 302.22 正确）
- 爱弥斯 `a01 = 46.35`、`空01 = 86.29`（库里被取整成 46 / 86，**待改**）
- 漂泊者-气动 `a3 / s1` 源里有 `+1.99%*25` 的 25 段，库里只存了主段，**待补**
- 露西 `r11` / 丽贝卡 `z31`：**同角色 code 重复**（各有两条），`skillDef` 只取第一条，
  第二条在轴里选不到。P2 去重时处理，别直接删（骇破响应 2358.89 还被 `HARBOR_RESP_DEFAULT` 引用）

段数/能量全量数据：`机制交流\段数与能量-全角色.json`（58 角色，1127 条段数）。

## 三、铁律（用户明确要求）

- 不加兼容层（`LEGACY_SKILL_MAP` 那类）——直接改数据
- 不统一技能 code（`a1` 与 `a01` 各自保留）
- 不擅自改用户的轴数据（他的 50 步今折守在浏览器 localStorage）
- 不硬猜，官方原文/实机说了算
- 改完必须跑全量回归，不能只测一个点
- **写或改测试（断言／基准卡／domtest）之前必读 `机制交流\113-新测试编写规范.md`**（2026-11-22 v455：测试纪律散在 26 号台账 §4.1~§4.57 里，不翻就等于没有；六问自检 + 样板断言编号都在那一页，细则见 26 号 **§4.58 / D207**）
- **测试与验收的范围只围绕 `C:\002START\鸣潮伤害模拟器2` 当前项目**（2026-11-22 用户明确口径，此前有会话跑偏过）：改前/改后对拍**一律用项目自己的 `_backup\vNNN-xxx\pre\` 快照作基线**（实操：把快照 html **复制到项目根**再开页面，备份目录里 `data\` 相对路径断链、直接打开整页报错；临时件用完删）；**停用盘（如 `C:\001STAR`）下的任何旧副本都不是测试对象、不是对拍基线**，那份旧副本删不删、改不改名**都不属于项目事务，不得作为待办或待拍板事项提出来**；脚本里写死盘符属**缺陷**，由 `_vendor\domtest\check-paths.mjs`（项目内零盘符，违反即非零退出码）钉住。旧报告里的计数**不可照抄**，一律以当前工作区实测为准（26 号台账 §4.44 **D168**）
- **收尾只做到「验收全绿 + git 提交」为止；zip 打包与手机版重建已停用**（2026-11-21 用户决定：电脑版 UI 未稳定，手机传播形态是否用 html 待评估）→ `_scripts\pack.mjs` 文件保留、逻辑不改，但**已从收尾流程里摘出去**：不要跑它、不要重建 `_export\` 手机版、也不要再回头问用户「要不要打包」（口径见 `AGENTS.md`「收尾口径」+ 26 号台账 §4.40 **D158**）

## 四、当前工程状态
- **当前版本：v471（2026-11-23）** —— **接 v464 §2 上界排名 #7/#8/#9 的三套 5 件套 ＋ 落地 v470 留的两处「原文未给」**。
  · `data\增益-BUFFS.js` **+15 条静态条目**：`ckml`（彻空冥雷，导电）逐穿戴者 **两条**（`skill:"重击"` / `skill:"共鸣技能"`，各 0.15／15s）× **4 人**（卡卡罗/渊武/灯灯/相里要）；`rslg`（熔山裂谷，热熔 0.30／15s，`skill:"共鸣技能"`）× **3 人**（安可/炽霞/长离）；`xgcf`（啸谷长风，气动 0.30／15s，`skill:"变1"`）× **2 人**（忌炎/秧秧）。三套 p2 都走 `echoBonus()` 的 `set.p2` 通道（本来就生效，**不重复落条目**）；`chr` **一律绑穿戴者**（无 `chr:"*"`）。
  · `data\机制-状态.js` **2 处口径改造 ＋ 2 条 `DATA_APPROX`**：`liujin_p5b_dur`（40% 的持续时间原文没给 ⇒ `if` 加 `approx(...)`、`end` 改 `t + approxV('liujin_p5b_dur','dur')`，默认开＝「该次施放」口径、手填「持续 N 秒」真的把窗延到后续命中）；`fylmzy_p3c_time`（16% 的生效时点原文没写清 ⇒ `if` 加 `approx(...)`，默认开＝「命中当刻判定」）。
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板 0 条）。执行依据 = **经理 v471 派单正文**（范围 = v464 上界 #7/#8/#9；「必须给实测真实值 + 上界→真实归因」「`ckml` 逐条隔离」「两处原文未给按 Wu 既定口径做、不问用户」）。**停点未触发**。
- **★ 两条预设基线一位不动**：今折守 **1,089,426.575757075（常量 1089427）**／赞菲光 **2,339,257.704993412（常量 2339258）**（闸1b 三处逐字）。原因：9 个穿戴者都不在预设队。
- **数字（实测，逐行见报告 §4）**：卡卡罗 165,249.231 → **188,083.187（+13.82%）**｜相里要 199,285.589 → **228,406.797（+14.61%）**｜渊武 22,135.871 → **23,816.372（+7.59%）**｜灯灯 123,056.021 → **129,531.248（+5.26%）**｜安可 127,437.452 → **145,918.679（+14.50%）**｜炽霞 110,931.161 → **125,138.579（+12.81%）**｜长离 247,371.855 → **277,242.362（+12.08%）**｜忌炎 124,349.615 → **128,284.828（+3.16%）**｜秧秧 82,375.645 → **83,392.565（+1.23%）**。**上界→真实**：`ckml` 16.47→**13.82/14.61/7.59/5.26**（差额三源：触发点在轴上的位置 ＞ **层数门**（渊武/灯灯 轴里没有重击施放 ⇒ 只 1 层）＞ 15 秒窗）｜`rslg` 15.23→**14.50/12.81/12.08**｜`xgcf` 15.12→**3.16/1.23**（`变1` 在轴末 ⇒ 只有 2 行吃）。乘法关系逐位自洽（`dmgMult` 2.378→2.678 = 1+0.30/2.378 等）。
- **卡网 1,048 → 1,051（+3 张套装门成对轴）**：`rotation/卡卡罗.ckOff@c0`（→`xmzs`，cum **165,249.231 = 改前绝对值**）／`rotation/安可.rlOff@c0`（→`clqz`，**127,437.452**）／`rotation/忌炎.xgOff@c0`（→`lyjs`，**124,349.615**）。⚠ 第一版 `rlOff` 用 `bbfs` **不成立**（它的 forNext 半条在 `延1` 触发 ⇒ 128,459.592）。另按 D187 **自算改口 4 张**（两张 `noEat` 末位 3e-8 舍入残差、`灯灯/a01/afterA41` [1.089,1.156]、`相里要/e21/afterR1` [1.69,1.80]、`相里要/r1/afterE01` [1.08,1.14]）。`test-engine` **502 → 507**（+C503~C507）。
- **验收**：`migrate-fingerprint` exit 0／2935／差异 0｜**`--vs-archive` exit 0／差异 0 = 构造性的 0**（9 人都在 `AXES`，但指纹轴跑默认态配装 ⇒ `SET_BY_ELEM`（导电→xmzs／热熔→bbfs／气动→lyjs）⇒ `fromSet` 恒假；`--rows` 全文 `ckml_p5|rslg_p5|xgcf_p5|liujin_p5b|fylmzy_p3c` **0 命中**）｜`baseline-run` **1051/1051**（闸0 60/263/296/143/288/1＋文件面 323、闸1 60/261/2、闸1b ✓、闸1c 140、闸2 17/17）｜`test-engine` **两档串行**均 `全部通过 (507 项)` exit 0（沙箱档子会话 `c9f6b42102a3d91989`，起跑前自证六条命中，唯一跳过 = C454 CLI 子判据 `EPERM`，**跳过 ≠ 通过**）｜`schema-check` H=0（W S3 73／S4 1 不新增、BUFFS 518）｜⑥⑦=（无）｜rb `--strict` 0｜`phase-fields` exit 0（349 条 rules／踩点 0）｜`domtest` 9/9。
- **反向自证九档**（真树独占、逐档还原 `增益-BUFFS.js sha256 7af70843…／210,708 B／CRLF 0` ＋ `机制-状态.js 45242d8b…／534,668 B／CRLF 6,348` 逐位相同）：①摘 `ckml_p5a_卡卡罗` ⇒ **1044/1051**（7 张）+C503 红｜②摘 `rslg_p5_安可` ⇒ **1045/1051**（6 张）+C504｜③摘 `xgcf_p5_忌炎` ⇒ **1046/1051**（5 张）+C505（①~③ 连带 **C459** 套装 id 孤儿校验，`fromSet:"__off__"` 停用写法的必然产物）｜④`ckml_p5a_卡卡罗.value` 0.15→0.30 ⇒ C503 **四个 flag 全红**+**1044/1051**｜⑤`rslg_p5_安可.value` 0.30→0.15 ⇒ C504+**1045/1051**｜⑥`xgcf_p5_忌炎.value` 0.30→0.15 ⇒ C505+**1046/1051**｜⑦`liujin` 的 `end` 改回常量 ⇒ **只有 C506 红（卡网全绿）**｜⑧`liujin` 的 `if` 摘 `approx` ⇒ 只有 C506 红｜⑨`fylmzy` 的 `if` 摘 `approx` ⇒ 只有 C507 红。**九档指纹全 0**。
- **哪些闸吃不到**：① 指纹是本批最大盲区（见上「构造性的 0」）；② **两处近似项的默认档与旧口径同值 ⇒ 卡网结构性看不见**（⑦⑧⑨ 实测）；③ schema/audit/rb 不判落区与条件语义，`phase-fields` 只判「字段×档位」；④ `domtest` 跑默认配队（9 人都不在场内）。
- **纪律 D257~D259**（26 号 **§4.74**，写入前实测 `§4.74`／`D257`／`D258`／`D259` **0 命中**；⚠ `D255` 已在 §4.73 避让说明里被点名 ⇒ 跳过；⚠ `D256` 撞 `html=574e5c0d2566998f` 的字符 ⇒ 跳过）：**D257** 「N 层 × 每层各 M 秒」要落 **N 条独立窗口条目**、不能写死 N×值（只用一个触发词的真实只有 1 层）｜**D258** 换套装做对照，替代套装必须**完整惰性**（`p2` 同属性 + `p5` 一行不触发），判据 = 累计回到**改前绝对值**；并集口径的副作用要写进 note（长离 a11/a21/z21 会开 rslg 窗）｜**D259** 「近似项默认档 = 旧口径」的验收五件套（形状／默认=改前逐位／关掉与手填各自可量化／还原逐位／98 号登记），且必须承认**卡网看不见**；有数可填才给 `inputs`，纯时点歧义 `inputs: []`。
- **登记不改（交经理判）**：① `ckml` 的「两层」按「两种触发各一层」落（同类型连打两次不叠第二层，代价已量化）；② 三套「逐穿戴者复制」⇒ 换别人穿不给收益（`rotation/露帕.blOff@c0` **故意**不进 `rslg` 名单）；③ 并集口径让长离 a11/a21/z21 开 rslg 窗（官方轴 0 影响、隔离卡比值 1.192251→1.182500 已在 note 写明）；④ v464 剩余 **6 套**（`nybs` 14.86／`smwgzy` 14.81／`ygyczy` 12.15／`xjtdzl` 9.49／`yyynzw` 6.67／`mtyxzd` 3.51）。
- 报告 `_work\v471-套装三套与两处口径.md`（含**上界→真实归因表**、9 角色逐行归因、九档反向自证）；备份 `_backup\v471-套装三套与两处口径\pre\`（6 件 HEAD 版 ＋ `fp-archive-b779875.json`，tag v470）；`DATA_APPROX` **30 → 32**、98 号 **§25**；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI。

## 四.0 上一档：v470（2026-11-23）
- **当前版本：v470（2026-11-23）** —— **接剩余未接套装的前三套（`fylmzy` 焚羽猎魔之影 / `liujin` 流金溯真之式 / `bllyzy` 奔狼燎原之焰，v464 §2 上界排名 #4/#5/#6）**。`data\增益-BUFFS.js` **+5 条静态条目**（`fylmzy_p3a`／`fylmzy_p3b`：`crit` + `onlyTypes` 限定语、6s；`liujin_own`：`zone:"utility"` **声明侧套装门**；`bllyzy_p5a`：`elem` 热熔 0.15 + **`team:true`**（原文写「队伍中角色」）、35s；`bllyzy_p5b`：`skill`+`type:"共鸣解放"` 0.20、35s）；`data\机制-状态.js` **+1 个 `stack` ＋ 3 条规则**（`陆·赫斯` 的 `stack.流金层`（max 3 / dur 5 / refresh / 每层 0.10）＋ 叠层（`after`+`stype:"普攻"`+`hasBuff('liujin_own')` 门）＋ 3 层门（`pre`+`cast:"共鸣解放"`+`res.流金层>=3`+`thisHit`）；`嘉贝莉娜` 的 `fylmzy_p3c`（`hit/pre` + `hasBuff` 双窗 + `thisHit`））。
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板 0 条）。执行依据 = **经理 v470 派单正文**（范围 = v464 上界前三；硬约束「不许 `chr:"*"`」「`onStack` 必须删 `skills`」「基线若动 ⇒ 停下报经理」）。**停点未触发**。
- **★ 两条预设基线一位不动**：今折守 **1,089,426.575757075（常量 1089427）** ／ 赞菲光 **2,339,257.704993412（常量 2339258）**（闸1b 三处逐字；`oldValues` 只记三人自己的卡）。原因：三个穿戴者（嘉贝莉娜／陆·赫斯／露帕）都不在预设队。
- **数字（实测，逐卡见报告 §4）**：`rotation/嘉贝莉娜` 82,485.921 → **102,442.101（+24.19%）**（只有 `r1` 一行变，×1.275947 = 衍射桶 ×1.093023 × 暴击期望 ×1.167371）｜`rotation/陆·赫斯@c0`（@c1 同值）93,548.138 → **95,358.998（+1.94%）**｜`rotation/露帕` 155,525.708 → **172,425.49（+10.87%）**（`r01`/`r21` 两行，四条链同一系数 ×1.152174 = 0.35/2.30）。**上界→真实**：27.51→**24.19**／26.11→**1.94**（3 层档 `lj3` 96,113.556 vs `ljOff` 75,885.491 = **+26.66%**）／22.10→**10.87**。
- **卡网 1,040 → 1,048（+8 张）**：`rotation/嘉贝莉娜.{fyBoth,fyOnly,fyOff}@c0`（两窗同时在 / 单窗 / 套装门）｜`rotation/陆·赫斯.{lj3,lj2,ljOff}@c0`（3 层 / 2 层 / 套装门）｜`rotation/露帕.blOff@c0`（套装门，`cum` **155,526 = 改前绝对值**）｜`comp/露帕~嘉贝莉娜/a21/blWin`（吃 r21 / 对照 e22，比值 1.076531 = `(1.96+0.15)/1.96`）。`test-engine` **499 → 502**（+C500/C501/C502，每条五组：形状+行为成对+套装门+反向自证+卡网逐位）。
- **验收**：`migrate-fingerprint` exit 0／2935 行／差异 0｜**`--vs-archive` exit 0／差异 0 = 构造性的 0**（三人都**在** `AXES` 里，但指纹轴跑**默认态配装** ⇒ `cfg.set` 落到 `SET_BY_ELEM`（热熔→bbfs／衍射→yongzhu）⇒ `fromSet` 恒假；`--rows` 全文 `liujin|bllyzy|fylmzy` **0 命中**）｜`baseline-run` **1048/1048**（闸0 60/260/296/143/288/1、闸1 60/258/2、闸1b ✓、闸1c 140、闸2 17/17）｜`test-engine` **两档串行**均 `全部通过 (502 项)` exit 0（沙箱档子会话 `669d026e86a0b4e58b`，唯一跳过 = C454 CLI 子判据 `EPERM`，**跳过 ≠ 通过**）｜`schema-check` H=0（W S3 73／S4 1 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜`phase-fields` exit 0（349 条 rules）｜`domtest` 9/9。
- **反向自证四档**（真树独占、逐档还原 `增益-BUFFS.js sha256 46a795a4…／204,469 B／CRLF 0` ＋ `机制-状态.js sha256 cde6c057…／530,341 B／CRLF 6,301` 逐位相同）：① 摘 `bllyzy_p5a.team` ⇒ baseline **1045/1048**（3 张）＋ C502 红｜② 摘 `liujin_p5b.thisHit` ⇒ **1047/1048**（`lj3`）＋ C501 红（3 层行 62,955.888 而非 73,810.352）｜③ 摘 `fylmzy_p3a.onlyTypes` ⇒ **1042/1048**（6 张）＋ C500 红｜④ 摘叠层规则的套装门 ⇒ **1047/1048**（`ljOff`）＋ C501 红。**四档指纹全 0**。
- **哪些闸吃不到**：① 指纹是本批最大盲区（见上「构造性的 0」）；② 卡网对「套装门」**只对换装场景敏感**（摘门后 4 条官方轴卡全绿，只有 `ljOff` 红）；③ schema/audit/rb/phase-fields 不判落区与条件语义（`phase-fields` 也不覆盖 `stack.*.buff`）。
- **纪律 D252~D254**（26 号 **§4.73**，写入前实测 `§4.73`／`D252`／`D253`／`D254`／`D255` 全文 **0 命中**）：**D252** `hit/pre` 写的 buff 默认**不影响本击** —— 窗口 `[t,t]` 不标 `buff[].thisHit` 就是**存而不读**，且卡网/指纹/schema/phase-fields **全绿**（实证：第一版 `fylmzy_p3c`/`liujin_p5b`）｜**D253** 声明侧要给「只对穿这套的人成立」的效果，套装门只能用「静态 `zone:"utility"` 门条目 + `hasBuff(id)`」（声明侧 buff **没有 `fromSet`**）｜**D254** 成对卡的**对照侧必须让同样的第三方也在轴里**（实证：少了露帕 → 比值 1.1395，差的是队友 `wp:露帕:1` 武器谐振；两侧都有她后 1.076531 与算术逐位吻合）。
- **登记不改（交经理判）**：① `liujin` p5 后半段「普攻 +40%」**原文没给持续时间** ⇒ 按「该次施放」落（`start/end = t` + `thisHit`），不编窗口；② `fylmzy` 第三条「同时拥有两种效果时」的**生效时点**（现状 = 第二半窗口当刻生效）；③ v464 剩余 **9 套**交下批（`ckml` 16.47%／`rslg` 15.23%／`xgcf` 15.12%／`nybs` 14.86%／`smwgzy` 14.81%／`ygyczy` 12.15%／`xjtdzl` 9.49%／`yyynzw` 6.67%／`mtyxzd` 3.51%）。
- 报告 `_work\v470-套装三套.md`（含**上界→真实差额归因表**）；备份 `_backup\v470-套装三套\pre\`（5 件 HEAD 版 ＋ `fp-archive-d3413cb.json`，tag v469）；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI。

## 四.a 上一档：v469（2026-11-23）
- **当前版本：v469（2026-11-23）** —— **「10 层光噪」层数门（赞妮／光主）＋ 菲比 `r1` 告解态加 8 层光噪 ＋ 赞菲光基线改口**（v468 §10 登记项 ①② ＋ 新发现的「连数值都没接」）。`data\增益-BUFFS.js` **2 处**：`zan_set5_elem`／`cjyd_p5b` 由技能白名单改 **`onStack:{effect:"光噪效应",min:10}`**（原文 p5 第二半「攻击**存在10层**【光噪效应】的敌人时，自身衍射伤害加成提升15%，持续15秒」；⚠ **删 `skills`** —— `isActive` 的 onStack 分支提前 return，留着就是**存而不读**的死字段，D247/D249）；`cjyd_p5a`（暴击那半，「**角色**为敌人添加光噪时」= 施加者自己）**一字不动**。`data\机制-状态.js` **+1 条规则**（`DATA_STATES.菲比.rules` ⑦b：`on:"effects"` + `when:{skill:"r1"}` + `if:"res.gaojie && chain < 1"` + `say:{effect:"光噪效应",stacks:8}` —— 原文「·**告解**状态：为命中的目标附加**8层**【光噪效应】」，出处 `_scripts\_appfeng-cache\1506.json` skill[3] 的 `des`；**1 链起由 C1「提升至目标可附加层数的上限」（⑧，`chainMin:1`）接管，两条互补不叠加**）。
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。执行依据 = **经理 v469 派单的裁决**（A 两条与菲比 ⑤ 同族 ⇒ 按原文补层数门；B 菲比 r1 连数值都没接 ⇒ 要接）；**基线变动授权同来自该派单**，性质 = **A 按原文收窄、撤销虚高**；**B 的方向是撤销低估（上升）**。**停点未触发**：A 两条方向 = 下降、与预期一致；B 对两条基线 **Δ0 且能解释 =「条件不达」**（预期是上升，实测预设轴里没有「告解态的 r1」）；今折守一位不动；不需要改 html。
- **★ 两条基线（改口，实测不估算）**：今折守 **1,089,426.575757075（常量 1089427）一位不动**（三人都不在今折守队）；**赞菲光 2,476,047.5515543530 → 2,339,257.704993412**（常量 **2339258**）。三处账本同步（C5 常量／`rotation/plan_zanfei` 卡／`manifest.engine.testBaseline`），闸1b 三处逐字；`manifest.relock` 写 **`oldValues` 16 组**（赞妮 4 轴 + 赞妮卡 92 路径 + 9 张跨角色 comp + plan 卡）与改口原因；`verified` 仍 140。
- **三条贡献（逐条隔离，每次只改 1 条跑一次 `plan_dump` 逐行对拍）**：**A-1 −116,366.0975085716**（**18 行全是赞妮**，`dmgMult` 2.528→2.378／2.169→2.019／2.09→1.94，每行比值 = 对应 dmgMult 比逐位；逐行 Δ 相加 = 整轴差，残差 5.2e-10；账本 `zan_set5_elem` 命中 **19 → 0**，第 19 行是光主 `谐1` 处决 ⇒ 账本掉、数字不动）｜**A-2 −20,423.7490523695**（**22 行全是光主**，五档 `dmgMult` 2.262→2.112／2.349→2.199／2.949→2.799／2.21→2.06／2.09→1.94；账本 25 → 0，变 22 行）｜**B 0**（**条件不达**：赞菲光轴唯一的 `r1`@t=0.18 排在进告解的 `e11`@t=0.18 之前）。**三条相加 = 总差 −136,789.8465609411**（逐位相同）。**方向分别列**：A 两条下降、B 对基线不上升 —— 但**卡网侧 B 是上升**（见下）。
- **卡网 1,036 → 1,040（+4 张成对卡）**：A-1 的 9/10 层**卡网造不出来**（赞妮自己的【烈阳余烬】`effectConvert` 把每次光噪附加**立刻结算并清零** ⇒ 她的任何一击开始时目标恒 0 层，而卡网没有 `seed.targetState` 入口）⇒ 只由 C498 ② 的**引擎级 seed** 守（9 层不吃／10 层吃，`dmgMult` +0.15 逐位）；A-2 补 `rotation/漂泊者-衍射.ln9@c0`（**9 层 3,358.383 不吃**）／`.ln10@c0`（**10 层 3,618.052 吃**，层数由**菲比**搭 + `setOverride` 让他穿 `yongzhu`）；B 补 `rotation/菲比.r1confess@c0`（告解 r1 ⇒ 探针前 **10 层**、`yongzhu_p5b_菲比` 吃，**17,133.456**／2.328）／`.r1atone@c0`（非告解 ⇒ **2 层**不吃，**16,029.496**／2.178）—— **差恰好 0.15** = 「加的层数真被下游读到」的判据。
- **验收**：`migrate-fingerprint` **exit 0／2935 行／差异 0**｜**`--vs-archive` exit 1**（真实数字差 **113 行 / 15 条链**，逐链「逐行 Δ 相加 == 累计差」残差 ≤5.7e-10）—— 按 v458 §9 裁决即达标；`--intent-diff` 试登记 `zan_set5_elem` ⇒ **登记未命中（0 行）／硬失败 129／exit 1**（数字也变了 ⇒ 登记型结构上覆盖不了，如实登记，**没有改判据也没有重新存档**）｜`baseline-run` **1040/1040**（闸0 ✓、闸1 ✓ 60/247/2、**闸1b 三处逐字**、闸1c 140、**闸2 17/17**）｜`test-engine` **两档串行**均 `全部通过 (499 项)` exit 0（沙箱档子会话 `86a2b65ab70091d39d`；唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` exit 0／踩点 0｜schema **H=0**（W S3 73／S4 1 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**。
- **反向自证四档**（真树独占、逐档还原 `增益-BUFFS.js sha256 49765086…／199,600 B／CRLF 0` ＋ `机制-状态.js sha256 7628737e…／524,660 B／CRLF 6,234` 逐位相同）：① `zan_set5_elem` 退回白名单 ⇒ baseline **1007/1040**（33 张 pending）+ test **失败 10 项**（C5 实际 2455624 ＋ C396/C399/C410/C442/C447/C450/C460/C461 级联 ＋ **C498**）；② `cjyd_p5b` 退回白名单 ⇒ baseline **1038/1040**（`ln10` ＋ `plan_zanfei`）+ test **失败 12 项**（C459／**C498** ＋ 10 项级联）；③ 摘掉 ⑦b ⇒ baseline **1039/1040**（只有 `菲比@c0.r1confess`）+ test **失败 1 项**（**C499**）；④ **只加门不删 `skills`** ⇒ **baseline 1040/1040 全绿、数字一位不动** + test **失败 1 项**（C498 ①「skills=还在(✗)」）—— **死字段只有形状断言看得见**（D249）。
- **哪些闸吃不到**：① 指纹对 **A-2 / B 完全看不见**（光主官方 spec `set=null` ⇒ `fromSet` 恒假；菲比指纹轴**不进告解态** ⇒ 条件不达）；② `baseline-run` 的既有卡对 A-2/B 也是 0 变 ⇒ 守它们的是**新补的 4 张成对卡** + C498③／C499②③④；③ A-1 的 9 vs 10 层**只有 C498 ② 的引擎级 seed** 看得见；④ schema/audit/rb/phase-fields/domtest 都不判「层数门在不在」「那 8 层接了没有」。
- **顺手修的真缺陷（如实登记）**：① 全量重生成**会回退 v464 的手改**（三条人工区间/note 只改在卡上、生成器没改）⇒ 已把区间与 note 逐字回写 `baseline-gen.mjs`，重生成后与 HEAD 字节相同，从此**幂等**；② **C476 的「C1 另两落点」原来按下标 `rules[12]`/`rules[13]` 找** ⇒ 插入 ⑦b 后当场**假红**，改成**按形状找**；③ `rotation.extra` 新增**`setOverride`** 口子（与 v467 `comp.setOverride` 同一语义）；④ 12 张 `rotation/*@c*.json` 的 diff **只有 `rows` 键序**（`t`↔`chr` 互换，JSON 语义等价，是它们很久没被重生成过）；⑤ `manifest.files[]` 全表重写（每张卡都带 `generatedAt`/`engine` 元数据），`counts.rotations` 249 → 253。
- **纪律 D249~D251**（26 号 **§4.72**，写入前实测 `§4.72`／`D249`／`D250`／`D251` 全文件 **0 命中**）：**D249** `onStack` 与 `skills` 并写 = 存而不读，而且**这个死字段卡网抓不到**（baseline 全绿、只有形状断言判红）｜**D250** 「层数门」的 0 要分清**结构性不可达／条件不达／没造**：队里有「把层数清零的转换器」的角色（赞妮）卡网造不出边界，只能**引擎级 seed**；队里有人**不能施加该效应**（光主）就得借队友搭层 + `setOverride`｜**D251** 会动基线的批次 **`oldValues` 只认一次重生成**（跑两次 = 自己比自己 ⇒ 证据被吞），且**生成器 vs 卡文件必须幂等**（人工改口要同时改生成器）。
- 报告 `_work\v469-光噪层数门与菲比r1.md`；备份 `_backup\v469-光噪层数门与菲比r1\pre\`（`增益-BUFFS.js`／`机制-状态.js`／`test-engine.mjs`／`baseline-gen.mjs`／`baseline\manifest.json` 的 HEAD 版 ＋ `fp-archive-1c78415.json`，tag v468）；**提交 `v469: 赞妮/光主10层光噪门 + 菲比r1告解态加8层光噪 + 赞菲光基线改口`（显式路径 add）**；不跑 pack、不出 zip、不做手机 UI。

## 四.b 上一档：v468（2026-11-23）
- **当前版本：v468（2026-11-23）** —— **套装判据四修（①②④⑤）＋ 两条预设基线改口**（112 号 §7.3 五条登记项的落地回执）。`data\增益-BUFFS.js` **4 处**：① `jin_set5` 摘 `team:true`（原文「使用变奏技能登场时，衍射伤害提升30%」**没写「队伍中角色」** ⇒ 只给使用者自己）；② `cjyd_p5a/b` 由 `onEffect:"光噪效应"` 改**技能白名单 `["e11","e12","r1"]`**（= 光主自己施加光噪的三个技能，`1501.json` skill[2]/[3]）；④ `chun_set5` 名单 16 → **19 条** = `SKILLS["椿"]` 里 `type ∈ {普攻,重击}` 的**全集**（补 `空1`/`s1`/`a32`；项目口径「空中攻击/闪避反击算普攻」）；⑤ `yongzhu_p5b_菲比` 由技能白名单改 `onStack:{effect:"光噪效应",min:10}`（原文「攻击**存在10层**光噪的敌人时」；⚠ 删 `skills`，因为 `isActive` 的 onStack 分支直接 return）。③ 琳奈／维里奈／陆·赫斯／露西 = **不改，判断正确**（四人 `canApplyEffect=false` ＆ `DATA_STATES` 0 条光噪规则 ⇒ 结构性 0）。
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。执行依据 = **经理 v468 派单的裁决**（①修／②修／③不改／④修／⑤修）；**基线变动授权同来自该派单**，性质 = **按原文收窄、撤销虚高**（① 撤销「队友白拿 30%」、⑤ 撤销「目标没到 10 层也拿 15%」）。**停点未触发**：① 方向 = 下降、与预期一致；②④⑤ 对两条基线 Δ0 且都能解释。
- **★ 两条基线（改口，实测不估算）**：今折守 **1,091,342.4458043193 → 1,089,426.575757075**（常量 **1089427**）；**赞菲光 2,476,047.5515543530 一位不动**（常量仍 2476048）。三处账本同步（C5 常量／plan 卡／manifest `engine.testBaseline`），闸1b 三处逐字；`manifest.relock` 写 `oldValues` 与改口原因；`verified` 仍 140（未升格任何卡）。
- **四条贡献（逐条隔离，每次只改 1 条跑一次 `baseline-run`）**：① **−1,915.8700472442**（**5 行全是守岸人** e01/e11/e21/e31/e41，`dmgMult` 1.9 → 1.6，每行比值 = 1.6/1.9 逐位；今汐自己 50 行、折枝 30 行一位不动 —— 折枝账本里有 `jin_set5` 但她是冷凝）｜② **0**（**窗口覆盖**：赞菲光轴里光主 25 条命中全部落在 e11/e12/r1 的 15 秒窗内 —— 不是结构性 0）｜④ **0**（椿不在预设队；4 张轴卡首行都是 z1 ⇒ 窗提前开）｜⑤ **0**（菲比在预设队穿 `qingyun`，被 `fromSet` 挡）。**四条相加 = 总差**（−1,915.8700472442）。
- **卡网 1,030 → 1,036（+6）**：④ +3 张单技能卡（`case/椿/{空1,s1,a32}` —— 轴卡结构性看不见这三条，实测 10,407.316→**11,475.098**／23,650.828→**26,077.383**／100,127.390→**110,400.378**）；⑤ +2 张**层数成对卡**（`rotation/菲比.ln9@c0` 目标 **9 层→不吃 16,029.496** ／ `.ln10@c0` **10 层→吃 17,133.456**，`dmgMult` +0.15）；② +1 张判据卡（`comp/赞妮~漂泊者-衍射/a02/mateNoise`，新写法 吃/中 **3,358.383 == 对照**、旧写法 **3,743.564**）。⑤ 另让 **14 张既有卡**按原文收窄（`case/菲比/z11` 44,077.881→**41,237.812**、`rotation/菲比@c0` 211,332→**192,759**、`@c1`→**291,841**、`@c3`/`@c6`→**400,842**、`confess@c0`→**24,558**、`@c1`→**52,868**）。
- **验收**：`migrate-fingerprint` **exit 0／2935 行／差异 0**｜**`--vs-archive` exit 1**（真实数字差：守岸人 5 链 ×2 行 = 10 行，逐行归因 + 每链累计差逐位吻合 `CUM_DIFF −3,841.3768459342537`）—— 按 v458 §9 裁决即达标；`--intent-diff` 登记账本差**未命中、exit 1**（数字差覆盖不了，如实登记，没有重新存档）｜`baseline-run` **1036/1036**（闸0 60/249/296/142/288/1、闸1 60/247/2、**闸1b 三处逐字**、闸1c 140、**闸2 17/17**）｜`test-engine` **两档串行**均 `全部通过 (497 项)` exit 0（沙箱档子会话 `5580cbac1df51075ac`，唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` exit 0／踩点 0｜schema **H=0**（W S3 73／S4 1 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**。
- **反向自证四档**（真树独占、逐档还原 `sha256 466ad7c7…`／197,393 B／CRLF 0 逐位相同）：① `team:true` 塞回 ⇒ test **失败 11 项**（含 C496）＋ baseline **1035/1036**；② `cjyd` 改回 `onEffect` ⇒ test **失败 2 项**（C459/C496）＋ baseline **1035/1036**（唯一漂移 = 判据卡 `mateNoise`）；③ 椿名单退回 ⇒ test **失败 1 项**（C497）＋ baseline **1033/1036**；④ 菲比改回白名单 ⇒ test **失败 2 项**（C495/C497）＋ baseline **1020/1036**（16 张）。
- **哪些闸吃不到**：① 指纹覆盖面 —— **椿不在 `AXES`**；② 鉴别力 —— 今汐在 `AXES` 里但她的轴没有「变1 之后队友再打」的行（① 只有 `--vs-archive` 看得见）；③ 卡网配装 —— 光主官方 spec `set=null` ⇒ ② 在 14 张既有卡上结构性 Δ0（补 `setOverride` 判据卡）；④ 预设队掩盖 —— ⑤ 的 Δ0 是 `fromSet` 挡的，门的有效性由 `ln9/ln10` + C497 守；⑤ schema/audit/rb/phase-fields/domtest 都不判「`team` 该不该有」「触发面是不是原文那句」「层数门在不在」。
- **手抄基线副本清理**：扫出 4 处（C290 的 `on.kpi`、C294 的 `backKpi`/`allKpi2`、C467 的 `kpiJin`、C453 的 `FIXED`）⇒ **全改成现读 `BASELINE`**，账本副本 **5 处 → 1 处**；另 4 个「同一轴的派生值」（C290 的 off/noWin/badIcd、C291 的 manualKpi）随 ① 下移，实测后钉住 `721344→719428`／`863651→861735`／`1195701→1193785`。
- **登记不改（交经理判）**：① `zan_set5_elem`（赞妮）与 `cjyd_p5b`（光主）的「10 层光噪」半条与 ⑤ 同族、同样没判层数（改它会动 `plan_zanfei`；派单 ⑤ 只裁决菲比）；② **新发现**：菲比 `r1` 在告解态**不加 8 层光噪**（原文写着，`DATA_STATES.菲比` 里没有对应规则 = 连数值都没接）；③ 三套仍 0 条 `chr:"*"`。
- **纪律 D246~D248**（26 号 **§4.71**）：D246 `team` 不是风格开关（原文没写「队伍中角色/全队」就不许挂；⚠ 账本里有 ≠ 数字会动）｜D247 给条目加新条件要查引擎判定是不是**提前 return**（`onEffect`/`onStack` 与 `skills` 并写 = 存而不读），对卡要卡在边界、探针要挑「旧判据下会吃」的那个｜D248 「卡网 0 数字差」的**第三因** = 判据字段在卡网里结构性不成立（`fromSet` 恒假），补法是 `setOverride` 造判据卡、不是改 `AXES`。
- 报告 `_work\v468-套装判据四修与基线改口.md`；备份 `_backup\v468-套装判据四修与基线改口\pre\`（4 件 HEAD 版 ＋ `fp-archive-3539f6e.json`，tag v467）；**提交 `40a68bc`**（父 `3539f6e`，23 files / +3,476 / −783）。

## 四.c 上一档：v467（2026-11-23）
- **当前版本：v467（2026-11-23）** —— **`fuxing`／`chenri`／`yongzhu` 三套 5 件套「逐穿戴者解绑」（112 号 J-28）**：`data\增益-BUFFS.js` **+3 条**（`chenri_p5_丹瑾`／`yongzhu_p5a_菲比`／`yongzhu_p5b_菲比`，**一条 `chr:"*"` 都没有**）＋ `baseline-gen` 新增 `comp.setOverride` 口子 ＋ **+2 张反向卡** ⇒ 卡网 **1,028 → 1,030**；`test-engine` **494 → 495**（+C495）；**两条预设基线一位不动（1,091,342.4458043193 ／ 2,476,047.5515543530）**；**`鸣潮伤害模拟器.html` 一字未动**
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。执行依据 = **经理 v467 派单的裁决**「三套解绑 = 做，按 v465 `qingyun` 先例逐穿戴者复制条目、不用 `chr:"*"`；预判两条基线不动、动了就停下报经理」。停点**未触发**（基线一位不动，与预判一致）。
- **根因（先量后动）**：条目**绑 `chr`** ＋ `Engine.Buff.isActive` 先判归属（`chrSame(b.chr, ev.chr)`，`html:3105`）⇒ 换别人穿这套 p5 **一条都不给**（丹瑾 `case/丹瑾/z11` 改前 21,422.583、菲比 `case/菲比/z11` 改前 36,833.974，`buffIds` 里都没有那两条）。**不是**读点写死名单、**不是** `SET_BY_ELEM` 缺失。
- **三条通路穿戴者（D194 都查）**：`fuxing` **1 人**（今汐 ⇒ 本批**空操作**）｜`chenri` **2 人**（椿＝绑定者、**丹瑾**＝缺口）｜`yongzhu` **3 人**（赞妮／漂泊者-衍射＝绑定者、**菲比**＝缺口）＋`SET_BY_ELEM` 衍射→`yongzhu` 的 琳奈／维里奈／陆·赫斯／露西（**只在无显式配装的默认态才穿，且都不能施加光噪 ⇒ p5 恒 0 = 结构性 0，不写死条目**）。
- **★ 写成「技能白名单」而不是 `onEffect`（本批最关键判断，D242）**：`isActive` 对 `chr≠"*"` 的 `onEffect` 判据含「本场战斗里**任何人**施加过该效应」⇒ 拿它写菲比，队友（赞妮）的光噪替她开门：`comp/菲比~赞妮/z11/withMate-c0` 这张「×1 对照卡」当场 **×1 → ×1.196664**。改成「她自己施加光噪的三个技能」（`z11`/`e11`/`z21`，据 `DATA_STATES.菲比.rules[10]/[11]`）后回到精确 ×1。丹瑾同理：白名单 = 她全部普攻·重击 10 个技能。
- **数字（逐穿戴者，性质 = 撤销低估）**：丹瑾 `rotation/丹瑾@c0` 63,338.519 → **72,272.572**（+14.11%）／`@c1` 77,956.878／`@c3` 80,749.302／`@c6` 90,291.992；`case/丹瑾/z11` 21,422.583 → **23,995.351**（×**1.120096**）。菲比 `rotation/菲比@c0` 172,174.019 → **211,332.191**（+22.74%）／`@c1` 321,673.803／`@c3`/`@c6` 438,181.301；`case/菲比/z11` 36,833.974 → **44,077.881**（×**1.196664**）。卡网 **21 张卡数字变**、`manifest.relock` history 5 条 run／**348 个路径**。
- **两条预设基线一位不动（为什么该不动）**：今汐／赞妮／光主本来就是绑定者（条目一字未改）；**菲比在预设队里穿的是 `qingyun`**（手写配装表 `fei.set`）⇒ 被 `fromSet` 门挡住；丹瑾不在预设队。
- **新反向卡（D243）**：`comp/菲比~赞妮/z11/mateWearsMeNot`（菲比换穿 `fuxing`、赞妮仍穿 `yongzhu`）吃/中侧 **36,833.974**、比值精确 **×1**、账本无套装 id；`comp/丹瑾~椿/z11/mateWearsMeNot`（丹瑾换穿 `yyynzw`、椿仍穿 `chenri`）**21,422.583**、精确 **×1**。**鉴别点是绝对值**（比值两态都是 ×1，抓不到白吃）；生成器为此加了 `comp.setOverride`（只换套装 id，其余面板全同），且特意换**同属性 p2** 的套装 ⇒ 与正半只差 5 件套一项。
- **顺手修的真缺陷（D244）**：C490/C491 的还原原语是 `JSON.stringify(JSON.stringify(prev))` 双层序列化 ⇒ C490 把 `ECHO_CONFIG[chr]` 还原成**字符串**、C491 的 `Object.keys(p)` 落在字符下标上只写垃圾数字键 **= 两处都没还原**。改成单次序列化 + 直接赋值，并加常驻不变量「`ECHO_CONFIG` 不许有数字键」（C495 ①c）。
- **验收（全实跑 `.jxai\tmp\v467\`）**：`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜`--vs-archive`（改前 HEAD `2e67a35` 存档）**exit 0 / 差异 0 行 = 构造性的 0**（丹瑾/菲比**都在 `AXES` 里**，但指纹轴跑**默认态配装**：丹瑾无手写配装 ⇒ `SET_BY_ELEM` 湮灭→`mlhy`、菲比手写配装 `qingyun` ⇒ `fromSet` 都不成立；`--rows` 全文 `chenri_p5_`/`yongzhu_p5` **0 命中**）｜无账本差可登记 ⇒ 未用 `--intent-diff`｜`baseline-run` **1030/1030**（闸0 ✓ 60/247/293/**141**/288＋文件面 307、闸1 ✓ 60/245/2、**闸1b ✓ 三处逐字**、闸1c ✓ 140、**闸2 17/17**，3,464 ms）｜**两条预设基线一位不动**｜`test-engine` **两档串行**均 `全部通过 (495 项)` exit 0（沙箱档子会话 `e2580d2d486bb00c9e`；唯一跳过 = C454 CLI 子判据 `EPERM`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / 踩点 0**｜`schema-check` **H=0**（W S3 73／S4 1 不新增）｜`audit-duplicates` ⑥⑦=（无）｜`rb --strict` **0**｜`domtest` **9/9**。
- **反向自证三档**（真树独占、逐档还原 `sha256 1299850f…`／192,713 B 逐位相同）：① 摘掉 3 条 ⇒ test **失败 4 项** ＋ baseline **1009/1030**；② `chenri_p5_丹瑾` 改 `chr:"*"` ⇒ test **失败 1 项**（C495 ⑤：不穿的赞妮施放 z11 替丹瑾开门 207.826 → 258.931）、**baseline 仍 1030/1030**（卡网吃不到「主语错位」）；③ 菲比改回 `onEffect` ⇒ test **失败 1 项** ＋ baseline **1018/1030**。
- **登记不改（交经理判）**：① `fuxing` 的 `jin_set5` 挂 `team:true`（原文没写「队伍中角色」，改它 = 动 `plan_jin`）；② `cjyd_p5a/b`（光主）用 `onEffect` 粗判据且进 `plan_zanfei` 基线；③ `SET_BY_ELEM` 通路的 琳奈／维里奈／陆·赫斯／露西（不能施加光噪 ⇒ 结构性 0）；④ `chun_set5` 名单漏 `空1/s1/a32`；⑤ 菲比 z21 那半沿用「触发即给、不判目标层数 ≥10」。
- **纪律 D242~D244**（26 号 **§4.70**，写入前实测 `§4.70`／`D242`／`D243`／`D244`／`D245` 全文件 **0 命中**）：**D242** 解绑条目要落到「原文那句话的主语自己做的动作」——能落「本人技能白名单」的不落「效应已存在」的粗判据（后者会让队友替受益者开门）｜**D243** 「队里有人穿、受益者没穿」的反向卡，比值型对比卡结构上抓不到，鉴别点必须是**吃/中侧绝对值**（或账本 id）；造卡要给生成器「只换套装 id」的口子并换**同属性 p2** 的套装｜**D244** 测试的「还原原语」必须自证真的还原了（双层 `JSON.stringify` 是典型失效形），每条测试尾部要有**不变量**。
- 报告 `_work\v467-三套解绑.md`；备份 `_backup\v467-三套解绑\pre\`（`增益-BUFFS.js`／`test-engine.mjs`／`baseline-gen.mjs`／`baseline\manifest.json` 的 HEAD 版 ＋ `fp-archive-2e67a35.json`，tag v466）；**提交 `98a11ba`**（父 `2e67a35`，23 files / +6,673 / −5,238）；不跑 pack、不出 zip、不做手机 UI

## 四.d 上一档：v466（2026-11-23）
- **v466** —— **`erConv` 换算主体改「施放者／受益者」两半（112 号 J-25）＋ `xgxhz` 星构寻辉之环改读「偏谐值累积效率」（J-27）**；**经理已批准本批改 `鸣潮伤害模拟器.html`**；卡网零新增、两条预设基线一位不动
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条，用户只说过「继续」）。改 html 的依据 = **经理派单正文**（「经理已批准本批改 `鸣潮伤害模拟器.html`」）。需用户决策的一条（三套解绑会动数字）⇒ **登记不动手、已报经理**。
- **J-25 改法（换算主体 ≠ 生效判定）**：`erConvValue()`（erConv 唯一换算公式）／`selfSetOnly()`（自身型套装条目判据 = v356 内联改唯一出处）／`zoneValOf()`（**命中遍按受益者本人**换算，喂主 switch ＋ 尾部 `skilldeep`／带 `type` 的 `vuln` 两处补算循环）；`TL.triggerBuffs` 主体由 `who || chr` 改 **`ev.chr`（本条 buff 的施放者）**，且**自身型套装条目在触发遍跳过**；`wjltzy_p5b` 由 `chr:"布兰特"` 改 `chr:"*"+fromSet`（去 `nameTpl`）。**★ 为什么不能拿施放者凑**：非穿戴者一施放就把值冲成他/她的，真正穿戴者丢掉这 30% = 把漏算换成另一种错；一队两人穿同一套时两人面板 ER 不同，只能各读各的。**生效判定仍是「本人穿」**（C493 ②⑤ 成对反向卡证明不白吃）。
- **J-25 改前影响 = 0（独立复核，不是结构性 0）**：卡网 `wjltzy` 穿戴者只有 **布兰特**（6 张卡，穿戴者=绑定者）＋ **景燃 4 张卡里的布兰特**（面板 ER **177.04% < 250%** 门槛不达）。`fuxing`/`chenri`/`yongzhu` 的条目**没有 `erConv`** ⇒ 与本批无关；`SET_BY_ELEM` 六属性**一个都没映射**到这五套（实测 `{}`）。
- **J-27 出处查证（宁缺不糊）**：引擎里**没有**「偏谐值累积效率」的逐角色面板基础值 —— 唯一出处 `DATA_HARM_GAUGE.field.boost` 是**谐振场场地倍率 ×1.5**（v454 的 `hg.fieldBoost`，不是面板百分比）；官方数据无此字段；声骸主词条表也无此档 ⇒ 按既定口径做**轴级输入 `harmEff` + 默认值钉死（不做开关）**。**默认 100% 依据两条**：① 达妮娅 `dania_etch_eff` 原文门槛「超过 **100%** 时」⇒ 100% = 基准；② 上限 25% ⇔ `0.2%×x=25%` ⇒ x = 125%（= 100 + 25 点）自洽。**不许拿 `harmBoost`（谐度破坏增幅，点数）顶替**。落区 `atk` + `team:true`，`Math.min(0.25, …)` 夹上限。
- **数字（莫宁 8 张卡的变化 = J-27 的连带更正）**：`@c0/c1/c3` **21837.349324246476 → 22038.57538252521**（整数锁 21837 → **22039**）、`@c6` **108613.10647716763 → 108814.33253544637**、`c2field@c1` **92606.67282834864 → 94153.68931781514**、`c2field@c3` **161563.5633167805 → 163110.579806247**；`莫宁.echoPath@c0` 数字 0 变（穿 `yinshi`，文件差异只是 `rows` 键序）；`cards/莫宁.json` 只是卡头元数据。
  - **逐行归因**：输出轴 5 行里只有 `变1`@4.5 变（Δ = **+201.226058279**，`dmg 比 == atk 比 = ×1.084165883451`，其余 4 行在窗口打开之前）；c2field 36 行里 **28 个窗口内 `a11`** 各 **+55.25058891**（同倍），`r01` 治疗触发点与窗口前 5 行 **Δ0**；**处决 `谐1` 两行逐位不动** ⇒ **莫宁 C2「谐振场效率 150%→170% 加算口径」（v454 `ea80cf6`，Wu 已定）一个字节没被碰**（html diff 里 `fieldBoost` 0 处改动）。性质 = **按原文纠正读错量的连带更正（撤销低估）**，`--relock=pending` + `oldValues` **6 条**留痕。
- **测试**：`test-engine` **491 → 494**（**+C492** 主体=施放者／**+C493** 通配条目按受益者换算（含反白吃与成对反向）／**+C494** xgxhz 读累积效率（形状+落区+线性自算+上限+反向档））＋**改写 5 处旧断言**（C57/C58 星构 `0.02 → 0.20`、C416 声明加 `harmEff`、C489 `p5b.chr` 改 `"*"`、C468 对照卡行比较改**键序无关**；C335 与 `schema-check` S0 的锚点**刻意保留不动**）。
- **验收（全实跑 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\v466\`）**：`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜`--vs-archive`（改前 HEAD `94b2f03` 存档）**exit 0 / 差异 0 行 = 构造性的 0**（`AXES` 里布兰特**不在**；莫宁在但指纹轴面板**不带 `xgxhz`**（53 行 `buffIds` 只有 `mo_echo_atk`/`mo_passive_er`/武器）且属 `LEGACY_GONE` —— **把 J-27 改回旧读法后指纹仍 0 差异**，实测）｜无账本差可登记 ⇒ **未用 `--intent-diff`**｜`baseline-run` **1028/1028**（闸0 ✓ 60/247/293/139/288・文件面 307、闸1 ✓ 60/245/2、**闸1b ✓ 三处逐字**、闸1c ✓ 140、**闸2 17/17**，2,718 ms）｜**两条预设基线一位不动**（**1,091,342.4458043193** / **2,476,047.5515543530**）｜`test-engine` **两档串行**均 `全部通过 (494 项)` exit 0（沙箱档子会话 `f61717a8679e93197f`；唯一跳过 = **C454 的 CLI 子判据** `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / RESULT: PASS / 踩点 0**｜`schema-check` **H=0**（W S3 73／S4 1／S5 0 不新增）｜`audit-duplicates` **⑥⑦=（无）**｜`audit-role-branches --strict` **0**｜`domtest` **跑了 9／9 支、失败 0 支 / PASS**。
- **反向自证三档**（真树独占，逐档还原 `sha256 8e46891882998bf5b1bdf3a68dad4c55454ff1f05a2da337f413aba73b141912` / 936,720 B / LF 15,059 / CRLF 0 **逐位相同**）：① **命中不按受益者换算**（`zoneValOf` → `bb.value`）⇒ test **失败 2 项**（C489 ER 门槛 0 应 0.30、C493 ①④）；② **摘掉触发遍跳过** ⇒ test **失败 1 项**（C492「通配条目触发遍跳过=✗、还原后 0.3 ≠ 0」）；③ **`xgxhz` 改回读 `harmBoost`** ⇒ test **失败 3 项**（C57/C58/C494）＋ `baseline-run` **1022/1028**（6 张莫宁卡 pending 漂移）。**★ 三档里 baseline 只在 ③ 红**。
- **哪些闸吃不到（如实登记）**：① 指纹对 J-25／J-27 **两件都结构性看不见**（理由见上，且 ③ 档实测仍 0 差异）；② `baseline-run` 对 ① ② 两半都吃不到（卡网 `wjltzy` 的非绑定穿戴者只有景燃队的布兰特、ER 177% 门槛不达）⇒ 守 J-25 的只有 **C489/C492/C493**；③ **没有新增卡网成对卡**（v463 的 `布兰特@{erLow,erHigh}@c6` 只覆盖「同一穿戴者 × 门槛两态」，「非穿戴者不得白吃」那半只在测试里守 —— 造卡要给卡网加人加卡并重锁，超本批范围）；④ `schema`/`audit`/`phase-fields`/`domtest` 都不判换算主体与落区语义。
- **登记不改（已报经理）**：**`fuxing`/`chenri`/`yongzhu` 三套的 `chr` 绑定** —— 条目**没有 `erConv`**，「换别人穿 = 0 收益」的根因是绑定 ＋ 本人穿判定，解绑两条路（`chr:"*"` ⇒ v465 实测的白吃；逐穿戴者复制 ⇒ 改数据）**都会动数字**。卡网已存在非绑定穿戴者：长离→`fuxing`、忌炎→`chenri`、菲比/琳奈/维里奈/陆·赫斯/露西→`yongzhu`（本批未动）。
- **纪律 D239~D241**（26 号 **§4.69**，写入前实测 `§4.69`／`D239`／`D240`／`D241` 在台账与 HEAD 树 **0 命中**，避让两个 §4.36／§4.37 与 D146~D148 空号）：**D239** 同一条换算里有两个主语时必须拆成「触发遍 = 施放者／命中遍 = 受益者本人」，且「谁有资格吃」仍是本人穿、反向卡必造两半｜**D240** 「改前影响 0」要分清「结构性 0」与「**条件不达 0**」（后者一换配装就变，必须点名到卡与门槛数值）｜**D241** 引擎里没有的面板量 ⇒ 轴级输入 + 默认值钉死，默认值必须由「既有常量 + 原文自洽」两路交叉推出，并留「旧读法」反向档。
- 报告 `_work\v466-erConv施放者与xgxhz.md`（**莫宁 8 张卡单列一节**逐行归因）；备份 `_backup\v466-erConv施放者与xgxhz\pre\`（`html` / `增益-BUFFS.js` / `机制-状态.js` / `test-engine.mjs` / `baseline\manifest.json` 的 HEAD 版 ＋ `fp-archive-94b2f03.json`，tag v465）；**提交 `a0259b9`**（父 `94b2f03`，19 files / +1,200 / −1,020）；不跑 pack、不出 zip、不做手机 UI

- **（历史）当前版本：v465（2026-11-23）** —— `qingyun` 轻云出月 5 件套**从「只给三人」铺到 19 个穿戴者**（112 号 J-26，**经理裁决 = 接受基线改口**）；**两条预设基线实测一位没动**；`鸣潮伤害模拟器.html` 一字未动**
- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。执行依据 = 经理 v465 派单正文裁决「**J-26 = 接受基线改口**」（理由：19 人里 16 人 0 收益 ⇒ 真缺口；基线变动的性质是**撤销低估**，走 v458 §9 同一条路径）。
- **原文逐字**（`data\声骸-套装.js:13`；`gen_echo_set.py` ← 库街区官方 WIKI `合鸣效果_Resonance.json`〔`catalogueId=1219`〕；**生成器与文件头都没记抓取时间 —— 如实登记「未记」**）：`p2`「共鸣效率提升10%」｜`p5`「使用延奏技能后，**下一个登场的共鸣者**攻击力提升22.5%，持续15秒。」`name` 字段不可信，以原文为准。
- **根因（先定位再动手）**：条目**绑了 `chr`** —— `fei_set_atk`／`lok_set_atk`／`zhe_set_atk` 三条，而这三人恰好是**手写配装表 `data\方案-配装.js` 里默认 `set:"qingyun"` 的三位**。不是「读点写死名单」（`html:6429` 只认数据字段），也**不是 `SET_BY_ELEM` 缺失**（`buildDefaultEchoConfig` 六属性映射 = `yongzhu`/`bbfs`/`xlls`/`lyjs`/`xmzs`/`mlhy`，**没有 qingyun** ⇒ 那条通路对这套结构上 0 人）。
- **19 个穿戴者（两条通路各自枚举 + 手写表）**：卡网 `spec.set`（含对比卡对照侧面板）**17 人**（丹瑾/凌阳/卡卡罗/吟霖/安可/忌炎/散华/桃祈/洛可可/渊武/珂莱塔/白芷/秋水/秧秧/维里奈/莫特斐/鉴心，`chr` 去重 17）∪ 手写配装表 **{菲比, 折枝}** ＝ **19 人**；`SET_BY_ELEM` **0 人**。与 v464 记的「19 人」逐字一致。
- **落地**：`data\增益-BUFFS.js` **19 条**（3 条历史 id **保留不改名** + **+16 条** `qingyun_atk_<角色>`），全部 `fromSet:"qingyun" skill:"延1" dur:15 zone:"atk" value:0.225 **forNext:true** scope:"onfield"`；`lok_set_atk`/`zhe_set_atk` **补上 `forNext`**（原来只有 `scope:"onfield"` = 整队 15 秒都吃，比原文宽）并把 `name` 从「延奏后**主C**」改回原文「延奏后**登场角色**」。
- **★ 为什么不用「一条 `chr:"*"`+`fromSet`」（D236，本批最要紧的一条）**：`chr:"*"` 的 `fromSet` 判定是**「队里有人穿」**（`html:3071` `axisChrs.some(...)`），不是「这一下施放的人穿」。实测：一条通用写法让 `plan_jin` **+1,060.093**（穿这套的是折枝，buff 却发给**守岸人** 10 行）、`plan_zanfei` **+40,826.569**（赞妮自己的延1 把窗口续到 34.27）⇒ **那是新造伤害**；逐穿戴者绑 `chr` 后两条基线**逐行逐位相同**。
- **数字（全实跑 `.jxai\tmp\v465\`）**：
  - **两条预设基线一位不动**：今折守 **1,091,342.4458043193**（71 命中行）／赞菲光 **2,476,047.5515543530**（67 命中行），**改前改后逐行逐位相同（含每行 `buffIds`）**。原因逐队给死：`plan_jin` 里穿这套的折枝**从不施放延1**（她的 `延1` 不在轴上）；`plan_zanfei` 的施放者是菲比、改前就有同型条目，赞妮不穿这套 ⇒ 她的延1 不该续窗。
  - **v464 的注入估算 1,104,414 作废**（D237）：本批三种写法实测 `plan_jin` = **0（逐穿戴者）／+1,060.093（`chr:"*"`）／+89,854（无条件上界 1,181,196）**，都复现不出那个数 ⇒ **上界口径的注入不许当验收数字**，`BASELINE`／C5／plan 卡／`manifest.engine.testBaseline` **三处一位不改**（闸1b ✓ 逐字相等）。
  - **卡网 1,026 → 1,028（+2）**、`manifest.relock.oldValues` **18 条 / 167 路径**：**25 张对比卡数字变**（14 个角色的「X~莫特斐」卡，`新比值 = 旧值 × k`，`k = atk_on/atk_off` 逐角色 1.0763~1.0967，卡上 `expectExact` 按生成器同口径记 9 位）、**3 张只多一条账本**（桃祈 a11／渊武 e21／白芷 e1 目标技能走 `scale:def`／`scale:life`，攻击桶不进基座 ⇒ 保持精确 ×1）、**4 张洛可可输出轴只变账本**、**+2 张 forNext 成对卡**（`comp/丹瑾~散华/qyNext` 正半 / `comp/忌炎~散华/qyNotNext` 反半）。
- **测试**：`test-engine` **490 → 491**（**+C491** 五组：形状+名单双向／落区=攻击桶／forNext 正反／主语=穿戴者／逐组反向自证）；**C30 的 `forNext` 计数 14 → 32**（18 条原文-backed 新增，注释写明来历，不是放宽）。
- **验收（全实跑，原文 `.jxai\tmp\v465\`）**：`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜**`--vs-archive` 裸跑 exit 1 / 差异行 6（全是折枝的 `zhe_set_atk` 账本差、每轴累计 `===` ⇒ 0 数字差）**，`--intent-diff _backup\v465-qingyun铺开与基线改口\intent-zhe_set_atk.json`（**同时给 `buffIdsSymDiffExactly` 与 `buffsSymDiffExactly`**，D235）⇒ **exit 0 / 差异 6（登记 6 / 未登记 0）/ 硬失败 0**（按 v458 §9 裁决「真实数字差才留 exit 1」，本批数字差 = 0）｜`baseline-run` **1028/1028**（闸0 ✓ 60/247/293/**139**/288・文件面 307、闸1 ✓ 60/245/2、**闸1b ✓ 三处逐字相等**、闸1c ✓ 140、**闸2 17/17**、漂移 0，2,734~2,812 ms）｜`test-engine` **两档串行**均 `全部通过 (491 项)` exit 0（沙箱档子会话 `8bbda20739bbe72297`，起跑前自证 `qingyun_atk_`=16 / `add("C491"`=1；唯一跳过 = **C454 的 CLI 子判据** `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / RESULT: PASS / 踩点 0**｜`schema` **H=0**（W 74 条 = S3 73／S4 1，**与改前逐条一致**）｜`audit-duplicates` **⑥⑦=（无）**｜`audit-role-branches --strict` **0**｜`domtest` **跑了 9／9 支、失败 0 支 / PASS**。
- **反向自证两档**（真树独占，逐档还原 **`sha256 284b26d5…` / 187,905 B / LF 1,309 / CRLF 0 逐位相同**）：① **改回「只给三人」** ⇒ `test-engine` **失败 4 项**（C30 计数 14／C491 形状 3 条 3 人 ✗／C455＋C457 选靶变化）＋ `baseline-run` **995/1028（33 张 pending 漂移）**；② **改用 A 写法（一条 `chr:"*"`）** ⇒ `test-engine` **失败 19 项**（C5×2：plan_jin 1,092,403 / plan_zanfei 2,516,874，＋C491/C30＋13 条内嵌 KPI 或共享选靶的旧断言）＋ `baseline-run` **997/1028（31 张，含两张预设卡）**。
- **哪些闸吃不到（如实登记）**：① 指纹 `AXES` 里穿 qingyun 且会施放延1 的只有**折枝** ⇒ 19 条新条目里 18 条 0 命中（**覆盖面缺口 = 构造性的 0**）；`--vs-archive` 只有折枝 6 行**账本差**；② `baseline-run` 的**闸2 在「卡还没重锁」窗口内会误报** 3 条（选靶卡自己变了）⇒ 反向自证与重锁必须串行（D203 同源）；③ `schema`/`audit`/`phase-fields` 不判落区与主语语义（本批零新增契约）；④ `domtest` 9 支跑默认配队，莫特斐/散华不在场。⇒ 真正守这 19 条的是 **C491 五组 ＋ 28 张对比卡 ＋ 2 张新成对卡**。
- **登记不改（本批边界外）**：J-25（`wjltzy`／`fuxing`／`chenri`／`yongzhu` 同族「绑角色副作用」，要「施放者上下文」⇒ **必须改 html**）｜J-27（`xgxhz` 读 `harmBoost` vs 原文「偏谐值累积效率」）｜`gtgzzq` p5 缺「协同攻击」原语、`sxbazm` 缺「共鸣能量=0」判据｜**6 张 solo 输出轴的延1 都在轴末行** ⇒ `forNext` 在单人轴里永远看不见（不为了看得见去动 245 条既有轴）｜不给 `AXES` 加人（D205⑥）。
- **纪律 D236~D238**（26 号 **§4.68**，写入前实测 `§4.68`／`D236`／`D237`／`D238` 在 HEAD 树 **0 命中**，避让两个 §4.36／§4.37 与 D146~D148 空号）：**D236** `chr:"*"` 的 `fromSet` = 「队里有人穿」≠「本人穿」，静态套装读不到施放者时唯一出路是逐角色绑 `chr`，**先量两种写法的差再选**｜**D237** 「能让基线动」不是接线证据，能拿原文逐字解释那个数才是；上界口径的注入估算不进验收｜**D238** 隔离语义被同一触发点混进来时，`expectExact` 改写成「旧值 × 该混杂项的桶比值」并把乘法关系写进 note，同时必须补一张「换实现就红」的反半成对卡（`k=1` 的那几张不许一刀切成区间）。
- 报告 `_work\v465-qingyun铺开与基线改口.md`（含 28 张对比卡逐卡 k 与 atk 乘法关系、旧值→新值对照、逐行归因、两档反向自证）；备份 `_backup\v465-qingyun铺开与基线改口\pre\`（4 件 HEAD 版 ＋ `fp-archive-c772e22.json` tag v464）＋ 指纹登记 `intent-zhe_set_atk.json`；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI。
- **（历史）当前版本：v464（2026-11-23）** —— 静态条目 +9、断言 +1（489 → 490）、卡网零新增；`鸣潮伤害模拟器.html` 一字未动**

- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。依据 = 数字助理派单（M3d）＋ v463/v459 的既有裁决原文。本批**新增 3 条待判**（112 号 §7 的 J-25/J-26/J-27），已报经理。
- **任务一（全库回扫，36 个套装 id 逐套）**：`data\声骸-套装.js`（`gen_echo_set.py` ← 库街区官方 WIKI `合鸣效果_Resonance.json`〔`catalogueId=1219`〕；**生成器与文件头都没记抓取时间**，入库 = `596bda4`）→ 两种病灶分开判：① **写着没人读 11 套**（`nybs`/`rslg`/`ckml`/`xgcf`/`smwgzy`/`thyyzy`/`ygyczy`/`liujin`/`yyynzw`/`bllyzy`/`ydrgzl`）＋ p3 型再 2 套（`xjtdzl`/`fylmzy`/`sxbazm` 中扣掉已计的 `smwgzy`）；② **2 件套通道结构性失效 10 套**（`p2` 不含属性名 ⇒ `echoBonus()` 的 `set.p2.includes(elem)` 走不到；其中 `ylhc` 早有静态条目、`wjltzy` v463 已接、本批补 `qingyun`/`gtgzzq`/`lljdzx` ⇒ 剩 5 套）。**p3 型门槛套装只有 `sxbazm`（共鸣能量=0）且 0 读点** —— 不是「绑错角色」而是「压根没接」。
- **量级排序（上界口径，D234）**：把每个候选按「无条件常驻·满层」临时注入 `DATA_BUFFS` 跑全量 `baseline-run`、逐轮还原校验 sha256 ⇒ 排名 `lljdzx 29.26%`／`thyyzy 29.16%`／`ydrgzl 28.79%`／`fylmzy 27.51%`／`liujin 26.11%`／`bllyzy 22.10%`／`ckml 16.47%（44 张卡最广）`／`rslg 15.23%`／`xgcf 15.12%`／`nybs 14.86%`／`smwgzy 14.81%`／`ygyczy 12.15%`／`xjtdzl 9.49%`／`qingyun p5 9.39%`／`gtgzzq p5 7.81%`／`yyynzw 6.67%`／`mtyxzd 3.51%`。
- **任务二（>3 条 ⇒ 按量级接前 3 ＋ 必修①）**：`data\增益-BUFFS.js` **+9 条**：`lljdzx_p2`（`skill`+`type:共鸣技能` 0.12）／`lljdzx_p5a`（`elem` 冷凝 0.225，`skill:"共鸣技能"` 15s）／`lljdzx_p5b`（`skill`+`type:共鸣技能` **0.36＝2 层满**，`skill:"共鸣解放"` 5s）／`thyyzy_p5a`（`crit` 0.20 **+`onlyTypes:["声骸"]`**，`skill:"声骸"` 5s）／`thyyzy_p5b`（`elem` 气动 0.15）／`ydrgzl_p5a`（`crit` 0.10）／`ydrgzl_p5b`（`elem` 气动 0.30）——这两条都挂既有 **`onStack:{effect:"风蚀效应",min:1}`**；`qingyun_p2`／`gtgzzq_p2`（`er` 0.10，**必修①**）。
- **数字（逐卡 from→to，量纲=卡 `expect.cum`）**：珂莱塔（`lljdzx`）`@c0/c1` **262,982.073 → 316,814.240（+53,832.167 / +20.47%）**、`@c3` 401,115.395 → **484,742.933**、`@c6` 452,136.279 → **539,859.327**｜西格莉卡（`thyyzy`）`@c0/c1` **107,705.111 → 123,963.975（+15.10%）**、`@c3` → **209,977.607**、`@c6` → **284,018.003**、`deling@c0/c3` 100,534.996 → **128,166.926（+27.49%）**、`yiyi1@c0/@c6` → **79,507.136／125,316.769**、`yiyi6@c0/@c6` → **262,717.565／338,151.016**｜卡提希娅（`ydrgzl`）**463,468.563 → 573,584.556（+110,115.993 / +23.76%）**、`feng1` 47,229.786 → **49,708.234**、`feng4` 94,463.794 → **108,868.005**。**上界→真实差额逐项归因**：`thyyzy` 29.16→15.10（`onlyTypes` 收窄）／`ydrgzl` 28.79→23.76（`onStack` 前置）／`lljdzx` 29.26→20.47（两个窗口＋满层口径）。
- **卡网 1,026 → 1,026（零新增）**：`baseline-gen --chars=今汐,卡提希娅,吟霖,夏空,折枝,散华,桃祈,洛可可,珂莱塔,秋水,莫特斐,西格莉卡,鉴心,露帕 --relock=pending --reason=…` ⇒ `manifest.relock.oldValues` **64 条**；形态两类：**只多账本**（`qingyun_p2`/`gtgzzq_p2` 的 9 个穿戴者，ER 不进伤害乘区）／**数字变**（珂莱塔/西格莉卡/卡提希娅 ＋ 连带 `comp/{夏空,露帕,卜灵,弗洛洛}~卡提希娅`）。**3 张人工区间卡按 D187 算术改口**：`夏空~卡提希娅/a11/yinlv-c6` [1.72,1.74]→**[2.09,2.13]**（`(2.41/1.22)×暴击期望比1.0663`）／`卡提希娅/a11/fsLayers` [1.65,1.67]→**[2.01,2.05]**（`(2.32/1.22)×1.0663`）／`夏空~卡提希娅/a01/yinlv` [1.24,1.27]→**[1.20,1.23]**（`2.21/1.82`，两侧同穿同有风蚀 ⇒ 暴击项相消）。
- **两条预设基线一位不动**：今折守 **1,091,342.4458043193** ／ 赞菲光 **2,476,047.5515543530**（闸1b 三处逐字相等；两队 6 人无人穿这三套，`qingyun_p2`/`gtgzzq_p2` 只喂 ER 而队里无 ER 换算条目）。
- **验收（全实跑 `.jxai\tmp\05d916b910a78130b9\`）**：`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜**`--vs-archive` exit 0 / 32 角色 125 段轴 2935 行 / 差异行 169（登记 169 / 未登记 0）/ 硬失败 0** —— 169 行**全是 `qingyun_p2` 一条账本**、**每轴累计逐轴 `===`**（= **0 数字差**），用 `--intent-diff` 内容级登记（`_backup\v464-M3d-套装回扫\intent-qingyun_p2.json`，`scope.axes=[菲比,赞妮,折枝]`＋`buffIdsSymDiffExactly`＋**`buffsSymDiffExactly`（不给就登记 0 命中 → D235）**）｜`baseline-run` **1026/1026**（闸0 ✓ 60/247/293/137/288・文件面 307、闸1 ✓ 60/245/2、闸1b ✓ 逐字、闸1c ✓ 140、闸2 17/17）｜`test-engine` **489 → 490**、**两档串行**均 `全部通过 (490 项)` exit 0（沙箱档子会话 `c5a323ab319aa9605e`，起跑前自证现场 4/1、唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / 踩点 0**｜`schema` **H=0**（W S3 73／S4 1／S5 0 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜domtest **9/9 支**。
- **反向自证三档**（真树、逐档还原 `sha256 00cced7d…`／181,562 B 逐位相同）：① `lljdzx_p5a` `elem`→`mult` ⇒ C490 红（触发条件 z11 桶 +0.000000 应 0.225）＋ **1017/1026（9 张）**｜② `thyyzy_p5a` 摘 `onlyTypes` ⇒ C490 红（普攻也生效）＋ **1022/1026（4 张）**｜③ `ydrgzl_p5b` 摘 `onStack` ⇒ C490 红 ＋ **C455** ＋ **1011/1026（15 张）**。**三档指纹全 exit 0 / 差异 0** = 构造性的 0（三人都不在 `AXES`）。
- **哪些闸吃不到**：指纹两道对三套 5 件套**结构性看不见**（`AXES` 无珂莱塔/西格莉卡/卡提希娅）；`--vs-archive` 只看得见 `qingyun_p2`（`gtgzzq_p2` 也不在指纹轴上）；`schema`/`audit` 不判落区；`phase-fields` 不管静态 BUFFS；`domtest` 三人不在默认队。守它们是 **C490 五组 ＋ 卡网 15 张**。
- **登记不改（112 号 §7 新增 3 条待判）**：**J-25**＝必修②（`wjltzy` 非布兰特穿这套过 250% 门槛漏 30%；同族 `fuxing`/`chenri`/`yongzhu` 也绑死角色）**必须改 html** ⇒ 停下报经理；**J-26**＝`qingyun` 5 件套铺开会同时动 `plan_jin`（注入实测 1,091,342 → **1,104,414**）与 `plan_zanfei` ⇒ 基线上限待裁（**★ v465 已做：铺到 19 个穿戴者，实测两条基线一位没动；那个 1,104,414 的注入估算作废，见 v465 条的 D237**）；**J-27**＝`xgxhz` p5 读的是 `harmBoost`（谐度破坏增幅）而原文是**偏谐值累积效率**（现值 +2%、上限 25% 对应 125%）⇒ 新面板量待定。另登记：`gtgzzq` p5 缺「协同攻击」原语、`sxbazm` 缺「共鸣能量=0」判据。
- 纪律 **D232~D235**（26 号 **§4.67**，写入前实测 `§4.67`／`D232~D235` 全库 0 命中）：D232 `p2` 不含属性名的 2 件套＝结构性失效、回扫口径两个数一起报（注释行不算）｜D233 静态条目的限定语不许丢（`crit` 必须配 `onlyTypes`）、类型词触发走「伤害类型 ∪ 施放类型」并集（D133 家族边界）｜D234 上界口径可排序、不可当结论，差额必须归因到具体收窄项｜D235 `--intent-diff` 登记账本差必须同时给 `buffsSymDiffExactly`。
- 报告 `_work\v464-M3d-套装回扫.md`；备份 `_backup\v464-M3d-套装回扫\pre\`（4 件 HEAD 版 ＋ `fp-archive-2133273.json` tag v463）＋ 指纹登记 `intent-qingyun_p2.json`；提交 `v464: M3d 声骸套装通道回扫与接线`（显式路径 add，不带 `_export\` 与 `机制交流\112-…md`）。
- **（历史）当前版本：v463（2026-11-23 · **M3c 布兰特推荐套装【无惧浪涛之勇】2/5 件套接线** —— v459 重审判错的 5 条之一 ★5）** —— ① **原文逐字**（`data\声骸-套装.js:28`，由 `_scripts\gen_echo_set.py` 从库街区官方 WIKI `合鸣效果_Resonance.json`〔`catalogueId=1219`〕生成；**生成器与文件头都没记抓取时间**，入库 = 初始提交 `596bda4`；第二来源 `机制交流\38-官方推荐配装抓取.md:221`「布兰特 → 无惧浪涛之勇 ✅」）：`p2`「共鸣效率提升10%」｜`p5`「角色攻击提升15%，共鸣效率达到250%后，当前角色全属性伤害提升30%。」② **根因不是缺条目、不是 id 双轨**：`wjltzy` 在 `鸣潮伤害模拟器.html` 与 `data\增益-BUFFS.js` **各 0 命中**（写着却没人读），`echoBonus()` 的 2 件套通道要求 `p2` 含角色属性名 ⇒ 三段全空；而布兰特 4 张输出轴 `spec.set` 正是它。③ **落地**：`data\增益-BUFFS.js` +3 条静态套装条目（`wjltzy_p2` `zone:"er"` 0.10 与 `ylhc_p2` 同源｜`wjltzy_p5a` `zone:"atk"` 0.15｜`wjltzy_p5b` `zone:"elem"+elemType:"ALL"` + `erConv{base:250,per:1,gain:1e9,cap:30}`、`chr` **绑布兰特**）；`_scripts\baseline\core.mjs` `installPanels` 支持 `spec.er`；`_scripts\baseline-gen.mjs` 附加轴支持 `ex.er` + 手写 `exRows` 补 `chr`；`test-engine` **+C489**（四组：形状／落区 `dmgMult` 逐位同／ER 两态 0 vs +0.30／反向自证 base 250→100）。④ **数字**：布兰特 `@c0`/`@c1` **79,869 → 84,784（+6.153%）**、`@c3` **106,627 → 113,188**、`@c6` **137,258 → 145,703**（逐行 Δ 相加 8,445.446 = 整轴差）；**新卡两张** `.erLow@c6`（ER 187.04%）**145,703** ／ `.erHigh@c6`（ER 253.04%，`spec.er=66`）**176,081**（差 30,378 / +20.85%）；**景燃 4 张各 +2,901~+3,329，唯一变的是轴里「布兰特 a11」那一行**（47,158.095 → 50,059.720，×1.061532 = 布兰特整轴同系数），景燃自己一位不动（owner 过滤只给真正穿这套的人）。**两条预设基线 1,091,342 / 2,476,048 一位不动**。⑤ **验收（全实跑）**：`migrate-fingerprint` **exit 0 / 2935 / 差异 0**｜**`--vs-archive` exit 0 / 差异 0 —— ★ 构造性的 0**（`布兰特` 不在 `AXES` = 覆盖面缺口；`景燃` 在但它的指纹轴不含布兰特那一行 = 鉴别力缺口；三档改坏实测仍是 0）｜`baseline-run` **1026/1026**（闸0 ✓ 60/247/293/137/288・文件面 307、闸1 ✓ 60/245/2、闸1b ✓ 逐字、闸1c ✓ 140、闸2 17/17）｜`test-engine` **488 → 489**、**两档串行**均 `全部通过 (489 项)` exit 0（沙箱档子会话 `f833505c7d0329c9f1`，唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / 踩点 0**｜`schema` **H=0**（W S3 73／S4 1／S5 0 不新增；本批真被它拦过一次：`wjltzy_p5b` 缺 `name`）｜⑥⑦=（无）｜rb `--strict` 0｜domtest **9/9 支**。⑥ **反向自证三档**（逐档还原 `sha256 679d2b13…` 逐位相同）：p5a `atk`→`elem` ⇒ C489 红 + **1008/1026（18 张）**｜p5b `elem`→`mult` ⇒ C489 红 + **1025/1026（只有 `erHigh`）**｜`erConv.base` 250→100 ⇒ C489 红 + **1009/1026（`erLow` + 4 张既有轴，`erHigh` 不红）**；指纹三道全 0。⑦ 纪律 **D229~D231**（26 号 **§4.66**，写入前实测 `§4.66` 与 `D229~D231` 全库 0 命中）；报告 `_work\v463-M3c-布兰特套装.md`；备份 `_backup\v463-M3c-布兰特套装\pre\`（15 件 + `fp-archive-ba5cbf5.json`）；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI。
- **（历史）当前版本：v462（2026-11-23 · **M3b 卡提希娅（+39.258%）＋ 西格莉卡（+38.5%）的 A 类机制接入**）** —— ① **卡提希娅 固有【以风刻痕留蚀】**（`1409.json skill[7]`）：`DATA_STATES.卡提希娅` 第 3 条规则 `on:"hit", phase:"beforeHit", if:"target['风蚀效应'] >= 1", add:{ dmg: "n<=3 ? 0.30 : 0.30 + 0.10*min(3, n-3)" }` —— 分档读法 = **「+30% 起再叠」**（112 号 §1.13 J-13 经理追认），落**增伤区**（原文无「倍率」二字），层数读 `target['风蚀效应']`（与 秧秧·玄翎【恒守之誓】同源）；② **西格莉卡 固有【语义共鸣】**（`1412.json skill[7]`）：`stack.祝福`（max 6 / decay none）4 条 buff（每层 气动+3%·声骸技能增伤+3% 走 `team:true` = 「队伍中登场角色」按在队近似；满 6 层再给她**自己**两条 +30% = `per:0.05 + min:6`）＋叠层规则（`anyChr` + `when.cast:"声骸"` + **独立去重名单 `seq.祝福声骸`**）＋ **ER 换算段落静态条目 `xg_pass_er`**（`zone:"skill" + type:"声骸" + erConv{base:125,per:1,gain:2,cap:50}`，因为 `erConv` 只对静态条目的触发求值）。**数字**：卡提希娅 `rotation/卡提希娅` **332,812.371 → 463,468.563（+130,656.192 / +39.258%）** —— 与 v454 探针 **+130,656.1914 逐位一致**；逐行 Δ 相加 = 整轴差（130,656.190）；单技能卡 `e01` 7 档全变 +4,556.002、`变01` 7 档全变、`z21` 仅 c3~c6（`applyChainMin:3`）、`r1` 仅 c6（`applyChainMin:6`）、`a11` 不动（不附加风蚀）；西格莉卡**既有 8 张卡数字一位未动**（只多一条 value=0 的 `xg_pass_er`）＋**4 张新成对轴**（`yiyi1` **66,795 / 105,991**、`yiyi6` **247,471 / 315,210**）＋ 卡提希娅 **2 张**（`feng1` **47,230** / `feng4` **94,464**）。**卡网 1,018 → 1,024（+6）、输出轴 237 → 243（+6）、`test-engine` 486 → 488（+C487/+C488）、`DATA_APPROX` 29 → 30（已接线 11 → 12）**。**两条预设基线 1,091,342 / 2,476,048 一位不动**（都不在预设队）。验收（全实跑 `.jxai\tmp\v462\`）：`migrate-fingerprint` **exit 0 / 2935 / 差异 0**；**`--vs-archive` exit 0 / 差异 0（★ 构造性的 0：两人都不在 `AXES`，把分档改坏后仍是 0，已如实登记）**；`baseline-run` **1024/1024**（闸0 ✓ 60/245/293/137/288、闸1 ✓ 60/243/2、闸1b ✓ 1,091,342·2,476,048、闸1c ✓ 140、闸2 17/17、漂移 0）；`phase-fields` **exit 0 / 踩点 0**（345 条 rules、preAny 19→20、beforeHit 23→24）；`schema` **H=0**（W S3 73／S4 1／S5 0 不新增）；⑥⑦=（无）；rb `--strict` 0；`domtest` **9/9 支**；`test-engine` **两档串行**均 `全部通过 (488 项)` exit 0（沙箱档子会话 `c57253ce62e5f42331`，唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`）。**反向自证四档**（逐档还原 `sha256 E2D1E086…C21BB` 逐位相同）：① `dmg`→`mult` ⇒ C487 红 + **1012/1024**（12 张）② 分档改「与30%取大」⇒ C487 红 + **1020/1024**（4 张）③ 摘同名去重 ⇒ C488 红 + **1022/1024**（2 张 yiyi1）④ 满层 per 0.10 ⇒ C488 红 + **1022/1024**（2 张 yiyi6）。**哪些闸吃不到**：指纹两道结构性看不见（两人都不在 `AXES`）、`--intent-diff` 登记不了数字差、`phase-fields` 看不见公式错、`domtest` 两人不在场、**西格莉卡 ER 段在任何卡上恒 0（面板 ER 100% < 门槛 125%）只由 C488④ 守**。纪律 **D226~D228**（26 号 **§4.65**，写入前实测 `§4.65` 在台账 0 命中、`D226~D228` 全库 0 命中）；报告 `_work\v462-M3b.md`；备份 `_backup\v462-M3b\pre\`（HEAD 版 14 件 + `fp-archive-885e7ce.json`）；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI。
- **（历史）当前版本：v461（2026-11-23 · `Mech.manual` 补读 `if`/`gate`（112 号 J-23）＋ 把「字段 × 档位」矩阵装成验收闸）** —— 经理批准本批改 `鸣潮伤害模拟器.html`：`Mech.manual`（`html:4903`，循环 4907）在 `_match` 之后补 `if (rule.if && !_num(rule.if, env)) continue;` + `gate` min/max/eq 三分支（**与 `Mech.settle` `html:4880~4886` 逐字同源**，位置 `html:4917~4923`），修掉「勾了满足、前置不填数字」时 `if:"pre > 0"` 失效 ⇒ 进战 **10 层余响被清成 0** 的真错误（全库唯一踩点 = 弗洛洛 `rules[7]`）；`_scripts\phase-fields.mjs`：`PHASE_READS["manual/pre"]` 加 `if`/`gate`、`PHASE_FIELD_EXEMPT` 清空，**新增命令行闸**（`node _scripts\phase-fields.mjs`：现存规则踩 ✗ 格 ⇒ **exit 1 + 点名 `data\机制-状态.js:<行>` 与 `DATA_STATES.<角色>.rules[i]`**）＋结构化行号定位器；`test-engine` **485 → 486**（C485 扩两组 manual 探针 / +C486 五组判据）；卡 1,016 → **1,018**（`rotation/弗洛洛@c0.manualFlag` **124,293** / `@c0.manualPre12` **137,389**，成对、`--relock=pending` 零重锁）。**零数字影响**：指纹 exit 0／2935 行／差异 0；**改前 HEAD `06da535` worktree 存档 vs 改后 `--vs-archive`：32 角色 / 125 段轴 / 2935 行 / 差异 0 / 硬失败 0**；`baseline-run` **1018/1018**（闸0/1/1b/1c/闸2 17 类全 ✓、漂移 0）；**两条基线 1,091,342／2,476,048 一位不动**；schema **H 0**（W S3 73／S4 1／S5 0 未新增）；⑥⑦无；rb `--strict` 0；`domtest` 9/9；**两档串行**（命令沙箱档子会话 `10f282e139a929939c` 起跑前自证现场：486 项 / 1018/1018，唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）。**反向自证**：摘掉那 7 行代码（保留注释）⇒ C486 红（`cum 9968.038 vs 18867.263`、倍率 `660.16 vs 1485.66`、`Mech.manual 含 rule.if=✗/rule.gate=✗`）+ `baseline-run` **1017/1018**（`manualFlag` 124,293 → 64,837 = **−47.84%**；**`manualPre12` 不红** = 正常路径对照），还原 `sha256 4dc5fc0d…`（930,860 B／0 CRLF）**逐位相同**。**哪些闸吃不到**：指纹/`--vs-archive` 结构性看不见（`AXES` 里 `pre`/`flag` 只在赞妮两行）、`schema-check` 与**命令行闸**都只读「数据+表」看不见「分支被删」（那一格由 C486 的表↔源码守）、`domtest` 弗洛洛不在默认队；**卡网既有 1,016 张改动 0**（这类轴行本来就 0 条 ⇒ 构造性的 0，D225）。纪律 **D223~D225**（26 号 **§4.64**，写入前实测 `§4.64`／`D22[3-6]` 全库 0 命中）。报告 `_work\v461-manual条件缺口.md`；备份 `_backup\v461-manual条件缺口\pre\`（**含 html**）。
- **（历史）当前版本：v460（2026-11-23，提交 `630ce3c` · 引擎补 `rule.icd` 普通 `pre` 档 ＋ 「rule 字段 × 引擎档位」支持矩阵与 schema 硬错误）** —— 这是**唯一一批获准改 `鸣潮伤害模拟器.html`** 的（经理批文）：`Mech.pre`（`html:4710~4715`）补 icd 分支，写法与 `preAny`（`html:4762`）**逐字同源**（同 `st.last[i]` 账本、同 `(t-last) < icd`、**0 容差**，D222）；新增 `_scripts\phase-fields.mjs`（**14 档 × 36 字段**矩阵的唯一实现，`schema-check` S5 与 C485 共用）；`schema-check` S5 加「字段 × 档位」**硬错误**（实测零误报，H 0 / W 未新增）；`test-engine` **483 → 485**（C484 行为成对轴 / C485 矩阵常驻闸）；卡 1,014 → **1,016**（奥古斯塔 C6 ICD 成对轴 `crownIcd` 397,157 / `crownReset` 436,983）。**零数字影响**：指纹 exit 0／2935 行／差异 0；**改前 HEAD `775e8b8` worktree 存档 vs 改后 `--vs-archive` 差异 0**；`baseline-run` **1016/1016**（闸0/1/1b/1c/闸2 17 类全 ✓、漂移 0）；**两条基线 1,091,342／2,476,048 一位不动**；`domtest` 9/9；`schema` H0；`audit` ⑥⑦无、strict 0。★ **更正 v459 的错误结论**：「全库 0 条普通 pre 规则带 `icd`」→ 实测 **1 条**（`data\机制-状态.js:1397` 奥古斯塔 `rules[5]`，C6 `icd:1`），它没显形是因为唯一链 6 卡间隔**恰好 1.0 秒**卡在 `(t-last) < icd` 边界外；量纲：带 icd 且 `phase:"pre"` 共 3 条，2 条 `anyChr` 走 preAny 本来生效，真踩缺口 1 条。★ **点名报经理**：`data\机制-状态.js:1490` 弗洛洛 `rules[7]` 的 `if:"pre > 0"` 写在 `manual` 档 = 静默失效（现有数字 0 影响、用户手填会把进战 10 层余响清零）⇒ 登记 98 号 §22 / 112 号 J-23，**本批不改**（派单只要 `icd` 一格）；**★ v461 已修**。
- **（历史）当前版本：v459（2026-11-23 · M3a 穗穗 A 类机制接入 —— 固有【近水纳天光】「该次攻击暴击率 +80% / 冷凝伤害 +240% / 每 25 秒最多 1 次」按原文接线）** —— 数据 = `data\机制-状态.js` 的 `DATA_STATES["穗穗"]` 加 `res.ssNstgIcd`（25 秒冷却账）+ 第 3 条规则（`when:{skills:["e11","变1"]}` + `buff[].thisHit` 只作用本击 + `zone:"crit"` 0.80 / `zone:"elem"+elemType:"冷凝"` 2.40）；卡网 **1,010 → 1,014**（+4 张**成对**鉴别轴 `rotation/穗穗@{c0,c6}.nstgIcd`（冷却内不吃）/ `.nstgReset`（到期吃到））；`test-engine` **482 → 483**（+C483 五组判据：形状 / 增伤桶差**恰好 2.400000 且倍率不动** / 本击性 / ICD 两态 / 内建反向自证）；**数字**：`rotation/穗穗@c0` 54,431.895 → **86,596.598（+32,164.703 / +59.09%）**、`@c3` → **87,265.000**、`@c6` 94,151.253 → **200,651.780（+106,500.527 / +113.12%）**、`case/穗穗/e11` → **41,925.577**、`case/穗穗/变1` → **41,005.288**（与 v454/v457 探针估算**逐位一致**）；**两条预设基线一位不动**（今折守 **1,091,342.4458043193** / 赞菲光 **2,476,047.5515543530**，穗穗不在两条预设队）。验收：`test-engine` **两档串行**均 `全部通过 (483 项)` exit 0（沙箱档子会话 `1c218cdcf407cf3fb2`，起跑前自证 `ss_pass_crit_dyn=1`/`ssNstgIcd=5`；唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`baseline-run` **1014/1014** ＋【闸0】✓ ＋闸1 60/233/2 ＋闸1b/1c ✓ ＋**闸2 17/17**｜`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜`--vs-archive` **exit 1 / 差异 4 行**（穗穗 4 链各 1 行 t=7 `e11`，逐行 Δ 相加 = 累计差**逐位相同**；按 v458 §9 裁决「真实数字差保持 exit 1 + 逐行归因」）｜schema **H=0**（W S3 73／S4 1／S5 0 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜domtest **9/9 支 PASS**。★ **一条引擎缺口被实测出来（D217）**：`rule.icd` 在**普通 `pre` 档静默失效**（只有 preAny/settle/before/after/enter 五档认它）—— 第一版写 `icd:25` 时两击都满额吃到、整轴 +117.67% 与「不排 ICD 的裸上界」逐位相同；改用 `res` 手记账后回到 +59.09%。★ 同句另外两半**有据不做**：`+18 协奏/+13 共鸣能量` = 0 乘区读者（98 号 §21.2）、春生治疗 = 治疗事件后续批（98 号 §21.1）。纪律 **D217~D219**（26 号 §4.62，写入前实测 §4.62／D217~D219 **0 命中**）；报告 `_work\v459-M3a-穗穗.md`；备份 `_backup\v459-M3a-穗穗\pre\`（9 件 + 改前指纹存档）；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI

## 四bis、上一档
- **（历史）当前版本：v458（2026-11-23 · M2d 乘区族回扫与修正：原文「伤害提升/伤害加成提升」却被落进 `zone:"mult"` 倍率区 —— 全库扫出 **14 条**（派单 9 + 新发现 5：相里要 C3 `xly_c3_mult`、散华 C4 `sh_c4_mult`、千咲 C5 `qx_c5_mult`、维里奈 C6 `wln_c6_mult`、釉瑚 诗中物 **动态侧** `yh_combo`）全部改回增伤区 `dmg`；反向 B（原文写倍率却落增伤区）**0 条**；`name` 一并改回原文措辞）** —— 测试 **480 → 482 项** 全绿（末行实测：+C481 同击三跑／+C482 措辞↔落区回扫登记闸；**另改写 9 项把缺陷接成期望值的旧断言** C44/C45/C47/C55/C267/C285/C286/C300 + C410/C442/C447/C450 的手抄 KPI 改现读），**两档串行**（完全访问档 ＋ 命令沙箱档子会话 `44935242d3a1d58115`，后者起跑前先自证 14 条落区现场；唯一环境跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）；基准卡 **1,008 → 1,010**（散华新造 `rotation/散华@{c3,c6}.z11win` 成对鉴别轴）｜`baseline-run` **1010/1010**＋【闸0】✓＋闸2 17 类｜`migrate-fingerprint` **exit 0／2935／差 0**；`--vs-archive` **改名类 2 行已登记 exit 0**、**釉瑚数字差 6 行 + 2 条累计结构上登记不了 → exit 1（交派单方裁决，见报告 §9）**；schema H=0（W 73/1/0 不增）｜⑥⑦无｜rb 0｜domtest 9/9；**⚠ 基线改口：今折守 1,091,342 一位不动；赞菲光 2,481,431 → 2,476,048（−5,383）** —— 派单前提「9 条都不在两条预设队里」实测有 1 处不符（`lum_pass_pingxi` 的 `who` = **漂泊者-衍射** = 赞菲光 sub2，不是凌阳），停手上报后 Wu 03:58 拍板「14 条一起修 + 按原文修正重定基线」；逐行归因 = 光主 a11/a12 两行相加 −5,383.318912 与总差逐位相同。新纪律 **D214~D216**（26 号 §4.61，写入前实测 `§4.61`／`D214~D216` HEAD 树 0 命中，裸 `4.61` 8 处全是数字巧合）；报告 `_work\v458-乘区族回扫.md`；任务三 `data\怪物-数据.js` **本体入库**（只 add 不改，核对过 310 条 × Lv100 / 非官方来源声明 / `status:"draft"` 与 S5 契约一致）。**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI

- **（历史）当前版本：v457（2026-11-23 · 守护补强：卡网装载完整性硬闸 ＋ 指纹 `--vs-archive`/`--intent-diff` ＋ `怪物-数据.js` 登记）** —— 测试 **480 项** 全绿（末行实测；**两档串行**：完全访问档 ＋ 命令沙箱档子会话 `8247f58dab3e8283a8`，后者唯一环境跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**不计入通过**）；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **1008/1008**（权威 0／未核 0／exempt 1；**【闸0 · 装载完整性】✓ 常驻** ＋ 闸1 60/227/2 ＋ 闸1b/1c ✓ ＋ **闸2 17/17**）；指纹 **exit 0／2935 行／差异 0** ＋ **`--vs-archive` exit 0／2935 行逐行／差异 0**（存档 `_backup\v457-守护补强\pre\fp-archive-e92b8ae.json`，tag v456 / git e92b8ae）；`schema-check` **H=0**（W S3 73／S4 1／S5 0 未新增，尽管本批给它加了两条新硬规则）；`audit-duplicates` ⑥⑦=无；`audit-role-branches --strict` 0；`domtest` **恢复 9/9 支 PASS**（`怪物-数据.js` 已按 draft 登记）。报告 `_work\v457-守护补强.md`；纪律 **D211~D213**（26 号 §4.60）；备份 `_backup\v457-守护补强\pre\`；**提交 `f3fbf40`**（父 `e92b8ae`，12 files / +783 / −18）；上一档 **v456**
- **（历史）当前版本：v456（2026-11-23 · 链门族全库回扫与修正：景燃 C3 / 达妮娅 C1 两半条 / 菲比 C1 共 4 处补 `chainMin` ＋ 4 条旧断言口径改写 ＋ C474~C477 ＋ 卡 1,004 → 1,008）** —— 测试 **477 项** 全绿（末行实测；**两档串行**：完全访问档 ＋ 命令沙箱档子会话 `3937b1a83e1e7b5ef3`，后者唯一环境跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**不计入通过**）；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **1008/1008**（权威漂移 0／未核 0／exempt 1；闸1/1b/1c ✓；**闸2 17/17**；重锁 10 条全留 `oldValues`）；指纹 **exit 0／2935 行／差异 0**（⚠ 对数据改动**结构性无感**：四角色都在 `LEGACY_GONE`、只跑声明侧）；`schema-check` **H=0**（W S3 73／S4 1／S5 0 未新增）；`audit-duplicates` ⑥⑦=无；`audit-role-branches --strict` 0；`domtest` **未能复现 9/9 —— 因并行会话新建 `data\怪物-数据.js` 未登记（非本批）**，逐支单跑 **7/9 支、48 项断言全过**。报告 `_work\v456-链门族回扫.md`；纪律 **D208~D210**（26 号 §4.59）；备份 `_backup\v456-链门族回扫\pre\`（21 件 HEAD 版）；**提交 `17e1c6e`**（父 `2cc030d`）；上一档 **v455**
- **（历史）当前版本：v455（2026-11-22 · T1 新测试编写规范 113 号 + 开工纪律挂钩 + `domtest` 项数口径更正 = 纯文档与技能）** —— 测试 **473 项** 全绿（末行实测，本批未加断言）；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **1004/1004 漂移 0**；`domtest` **9／9 支 PASS**（⚠ **口径分清**：`9/9` 是**支数**、至今成立；过期的是合计「**64 项**」= v438 当时，各支末行现合计 **67 项**，差因 = v439 给 smoke 补 ⑧ 序列化护栏 16→19）；`git status --porcelain -- data 鸣潮伤害模拟器.html _scripts _vendor` = **空**。新建 `机制交流\113-新测试编写规范.md`（写或改测试前必读，6 组 + 2 节，每条挂纪律编号与样板断言编号）；`AGENTS.md` 挂钩两处；`技能草稿\ww-change-acceptance\SKILL.md` 加 §1.8（**⚠ 技能要用户重新导入才在会话里生效**）；纪律 **D207**（26 号 §4.58）；报告 `_work\v455-测试规范.md`；备份 `_backup\v455-测试规范\pre\`；**提交 `2cc030d`**（父 `b3d20ae`，提交号由 v456 批按惯例回写）；上一档 **v454**
- **（历史）当前版本：v454（2026-11-22 · M1b 接莫宁 C2 后半条「谐振场额外 +20% 偏谐值累积效率」= v453 登记的 98 号 §20-③）** —— 测试 **473 项** 全绿（两档串行：完全访问档＋命令沙箱档子会话）；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **1004/1004 漂移 0**（1002→1004，+2 张 pending）；指纹 **2935 行 / 差异 0**（⚠ 但**看不见本批改动**：`boostAdd` 改成 0.1／0.3／5.0 连莫宁段指纹值都逐字不动 —— 偏谐值槽是门槛不是乘区，见 D205）；`schema-check` H=0、警告 **S3 73／S4 1／S5 0** 未新增；⑥⑦=0；`--strict` 0；`domtest` **PASS**（末行实测 **11 项**，旧口径「9/9」已过期）。报告 `_work\v454-莫宁C2谐振场累积效率.md`（含 §9「待评判」：加算 vs 乘算 两档数字全给出，交 Wu 拍板）；纪律 **D204~D206**（26 号 §4.57）；备份 `_backup\v454-莫宁C2后半\pre\`；上一档 **v453**（M1 三条真缺口）
- **（历史）当前版本：v450（2026-11-22 · W2 饼图 `renderPies`「输入判等复用」= D167 的下一格）** —— 测试 **467 项** 全绿（两档）；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **862/862 漂移 0**；指纹 **2935 行 / 差异 0**；`schema-check` H=0、警告 **S3 73／S4 1** 未新增；⑥⑦=0；`--strict` 0；`SAVE_VER` **仍为 2**（双向逐位）；`domtest` **9/9 PASS**。报告 `_work\v450-饼图判等复用.md`；纪律 **D188~D191**（26 号 §4.53）；上一档 **v449**（武器 `trig` 施放判据最小修 4 条）
- **（历史）当前版本：v437（2026-11-22 · 累计曲线「输入判等复用」= 审视 R7 残留）** —— 测试 **450 项** 全绿；今折守 **1,091,342** / 赞菲光 **2,481,431**（一位没动）；基准卡 **862/862 漂移 0**；`schema-check` 硬错误 0、警告 **S3 73／S4 1（74 条）未新增**；`audit-duplicates` ⑥=0 ⑦=0；`--strict` 0；`SAVE_VER` **仍为 2**（双向存档逐位相同）；DOM 级常驻回归 `_vendor\domtest\run-all.mjs` **9／9 PASS**。报告 `_work\R7b-曲线复用报告-20261122.md`；纪律 **D165~D168**（26 号 §4.44）；上一档 **v438**（审视 R6 · 修复 `_vendor\domtest\`，提交 `937596d` + docs `1fde42d`，未碰 html/测试/探针）；再上一档 v436（审视 R7①② · 轴表 rAF 合帧 + 局部行更新）
- **（历史）当前版本：v430（2026-11-20 · 未建模机制批 2「轴级输入三件套」）** —— 测试 **422 项** 全绿；今折守 **1,091,342** / 赞菲光 **2,392,877**（一位没动）；基准卡 **862**（**零重锁**）；`schema-check` S0~S5 H=0；`audit-duplicates` ⑥=0 ⑦=0；`--strict` 0；`DATA_APPROX` **29 项**（9 接线 / 20 登记，v430 移出 3 条改成轴级输入）。报告：`机制交流\106-未建模批2报告.md`；上一档 v429（批 1b）见 `机制交流\105-未建模批1b报告.md`，再上一档 v428（批 1a）见 `机制交流\104-未建模批1a报告.md`
- **v429**：未建模批 1b 资源累积（418 项 / 基准 862 重锁 6 张 pending；`机制交流\105-未建模批1b报告.md`）
- **v417**：迁移批 4-3 蚀域次数按原文 + 技能护盾时长核定（384 项 / 指纹 2888 行；报告 `机制交流\89-迁移批4-3蚀域次数与护盾时长.md`）
- **v415**：迁移批 4-1 守岸人场地原语（380 项 / 指纹 2882 行；报告 `机制交流\87-迁移批4-1守岸人场地原语.md`）
- **v163**：预设轴 code 修复 + 资源机制补回 + 伪技能删除 + 9 条链 buff 修复
- **重构方案 v2 已定稿**：`重构设计\README.md`（13 条决策见 `04-决策定稿.md`）
- **P0 测试脚手架**（`_scripts\test-engine.mjs`）已完成并持续扩容到 **380 项**
- `data\` 下的 137 个 `.bak` 已归档到 `_backup\data历史\`（2026-11-03）

## 五、环境坑（踩过的）

| 坑 | 现象 | 解法 |
|---|---|---|
| Edge headless | 沙箱里 `Access is denied`，0 字节输出 | 用 Node 桩 DOM（`回归探针.mjs`） |
| Node 读工作区大文件 | 偶发 `ENOENT`（stat 成功、write 也成功） | 先 `Copy-Item` 到 `$env:TEMP` 再读；或加 6 次重试 |
| TEMP 路径 | 每次会话会变（`dsh-xxxx`） | 每次重新取 `$env:TEMP`，不要写死 |
| 工作区 ACL | 报 `SetNamedSecurityInfoW failed (Win32 5)` | 管理员 `takeown` + `icacls` 修一次 |
| **ACL 的根因（2026-11-04 由 wuwa-ocr 会话查明）** | 目录 `WRITE_DAC=true` 但 `WRITE_OWNER=false` 时，DSH 授权阶段必失败 → 表现为"文件在但读不到/写不进" | 先查 `WRITE_OWNER`，缺了就补（备份+一键恢复在 `C:\001STAR\wuwa-ocr-acl-recovery\`）；不要用 pwsh→node 绕，能干活但不治病 |
| PowerShell 5.1 读 UTF-8 无 BOM | 中文显示成乱码，看起来像文件编码坏 | 读端加 `-Encoding UTF8`；`json.dump(ensure_ascii=False)` 写的文件本身是对的，别急着加 BOM（`json.load` 会挂，需 `utf-8-sig`） |
| 长行文件 | 单行 700KB 的 data js，grep 会炸 | 用 Node `vm` 解析，不要 grep |
| **多会话并发** | 另一个会话会同时改本工作区（AGENTS.md、机制交流\、data\） | **动手前先看文件时间戳**；改完立刻跑 `test-engine.mjs` |
| 段数快照过期 | 另一会话改了 data，`段数与能量-全角色.json` 会对不上 | 重跑生成器，别手改快照 |

> ⚠ 2026-11-04 复核：上表「Node 读工作区大文件偶发 ENOENT」是误判，真正原因是路径把「鸣朝」打成了「鸣潮」，见 §七。

## 六、变更日志

- 2026-11-23 **v464 · M3d 声骸套装通道全库回扫与接线**（派单 2026-11-23 07:28）—— 静态条目 +9、断言 +1（489 → 490）、卡网零新增；`鸣潮伤害模拟器.html` 一字未动**

- **授权口径（硬）**：**本批没有任何用户直接授权**（`role=user` 拍板消息 0 条）。依据 = 数字助理派单（M3d）＋ v463/v459 的既有裁决原文。本批**新增 3 条待判**（112 号 §7 的 J-25/J-26/J-27），已报经理。
- **任务一（全库回扫，36 个套装 id 逐套）**：`data\声骸-套装.js`（`gen_echo_set.py` ← 库街区官方 WIKI `合鸣效果_Resonance.json`〔`catalogueId=1219`〕；**生成器与文件头都没记抓取时间**，入库 = `596bda4`）→ 两种病灶分开判：① **写着没人读 11 套**（`nybs`/`rslg`/`ckml`/`xgcf`/`smwgzy`/`thyyzy`/`ygyczy`/`liujin`/`yyynzw`/`bllyzy`/`ydrgzl`）＋ p3 型再 2 套（`xjtdzl`/`fylmzy`/`sxbazm` 中扣掉已计的 `smwgzy`）；② **2 件套通道结构性失效 10 套**（`p2` 不含属性名 ⇒ `echoBonus()` 的 `set.p2.includes(elem)` 走不到；其中 `ylhc` 早有静态条目、`wjltzy` v463 已接、本批补 `qingyun`/`gtgzzq`/`lljdzx` ⇒ 剩 5 套）。**p3 型门槛套装只有 `sxbazm`（共鸣能量=0）且 0 读点** —— 不是「绑错角色」而是「压根没接」。
- **量级排序（上界口径，D234）**：把每个候选按「无条件常驻·满层」临时注入 `DATA_BUFFS` 跑全量 `baseline-run`、逐轮还原校验 sha256 ⇒ 排名 `lljdzx 29.26%`／`thyyzy 29.16%`／`ydrgzl 28.79%`／`fylmzy 27.51%`／`liujin 26.11%`／`bllyzy 22.10%`／`ckml 16.47%（44 张卡最广）`／`rslg 15.23%`／`xgcf 15.12%`／`nybs 14.86%`／`smwgzy 14.81%`／`ygyczy 12.15%`／`xjtdzl 9.49%`／`qingyun p5 9.39%`／`gtgzzq p5 7.81%`／`yyynzw 6.67%`／`mtyxzd 3.51%`。
- **任务二（>3 条 ⇒ 按量级接前 3 ＋ 必修①）**：`data\增益-BUFFS.js` **+9 条**：`lljdzx_p2`（`skill`+`type:共鸣技能` 0.12）／`lljdzx_p5a`（`elem` 冷凝 0.225，`skill:"共鸣技能"` 15s）／`lljdzx_p5b`（`skill`+`type:共鸣技能` **0.36＝2 层满**，`skill:"共鸣解放"` 5s）／`thyyzy_p5a`（`crit` 0.20 **+`onlyTypes:["声骸"]`**，`skill:"声骸"` 5s）／`thyyzy_p5b`（`elem` 气动 0.15）／`ydrgzl_p5a`（`crit` 0.10）／`ydrgzl_p5b`（`elem` 气动 0.30）——这两条都挂既有 **`onStack:{effect:"风蚀效应",min:1}`**；`qingyun_p2`／`gtgzzq_p2`（`er` 0.10，**必修①**）。
- **数字（逐卡 from→to，量纲=卡 `expect.cum`）**：珂莱塔（`lljdzx`）`@c0/c1` **262,982.073 → 316,814.240（+53,832.167 / +20.47%）**、`@c3` 401,115.395 → **484,742.933**、`@c6` 452,136.279 → **539,859.327**｜西格莉卡（`thyyzy`）`@c0/c1` **107,705.111 → 123,963.975（+15.10%）**、`@c3` → **209,977.607**、`@c6` → **284,018.003**、`deling@c0/c3` 100,534.996 → **128,166.926（+27.49%）**、`yiyi1@c0/@c6` → **79,507.136／125,316.769**、`yiyi6@c0/@c6` → **262,717.565／338,151.016**｜卡提希娅（`ydrgzl`）**463,468.563 → 573,584.556（+110,115.993 / +23.76%）**、`feng1` 47,229.786 → **49,708.234**、`feng4` 94,463.794 → **108,868.005**。**上界→真实差额逐项归因**：`thyyzy` 29.16→15.10（`onlyTypes` 收窄）／`ydrgzl` 28.79→23.76（`onStack` 前置）／`lljdzx` 29.26→20.47（两个窗口＋满层口径）。
- **卡网 1,026 → 1,026（零新增）**：`baseline-gen --chars=今汐,卡提希娅,吟霖,夏空,折枝,散华,桃祈,洛可可,珂莱塔,秋水,莫特斐,西格莉卡,鉴心,露帕 --relock=pending --reason=…` ⇒ `manifest.relock.oldValues` **64 条**；形态两类：**只多账本**（`qingyun_p2`/`gtgzzq_p2` 的 9 个穿戴者，ER 不进伤害乘区）／**数字变**（珂莱塔/西格莉卡/卡提希娅 ＋ 连带 `comp/{夏空,露帕,卜灵,弗洛洛}~卡提希娅`）。**3 张人工区间卡按 D187 算术改口**：`夏空~卡提希娅/a11/yinlv-c6` [1.72,1.74]→**[2.09,2.13]**（`(2.41/1.22)×暴击期望比1.0663`）／`卡提希娅/a11/fsLayers` [1.65,1.67]→**[2.01,2.05]**（`(2.32/1.22)×1.0663`）／`夏空~卡提希娅/a01/yinlv` [1.24,1.27]→**[1.20,1.23]**（`2.21/1.82`，两侧同穿同有风蚀 ⇒ 暴击项相消）。
- **两条预设基线一位不动**：今折守 **1,091,342.4458043193** ／ 赞菲光 **2,476,047.5515543530**（闸1b 三处逐字相等；两队 6 人无人穿这三套，`qingyun_p2`/`gtgzzq_p2` 只喂 ER 而队里无 ER 换算条目）。
- **验收（全实跑 `.jxai\tmp\05d916b910a78130b9\`）**：`migrate-fingerprint` **exit 0 / 2935 行 / 差异 0**｜**`--vs-archive` exit 0 / 32 角色 125 段轴 2935 行 / 差异行 169（登记 169 / 未登记 0）/ 硬失败 0** —— 169 行**全是 `qingyun_p2` 一条账本**、**每轴累计逐轴 `===`**（= **0 数字差**），用 `--intent-diff` 内容级登记（`_backup\v464-M3d-套装回扫\intent-qingyun_p2.json`，`scope.axes=[菲比,赞妮,折枝]`＋`buffIdsSymDiffExactly`＋**`buffsSymDiffExactly`（不给就登记 0 命中 → D235）**）｜`baseline-run` **1026/1026**（闸0 ✓ 60/247/293/137/288・文件面 307、闸1 ✓ 60/245/2、闸1b ✓ 逐字、闸1c ✓ 140、闸2 17/17）｜`test-engine` **489 → 490**、**两档串行**均 `全部通过 (490 项)` exit 0（沙箱档子会话 `c5a323ab319aa9605e`，起跑前自证现场 4/1、唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0 / 踩点 0**｜`schema` **H=0**（W S3 73／S4 1／S5 0 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜domtest **9/9 支**。
- **反向自证三档**（真树、逐档还原 `sha256 00cced7d…`／181,562 B 逐位相同）：① `lljdzx_p5a` `elem`→`mult` ⇒ C490 红（触发条件 z11 桶 +0.000000 应 0.225）＋ **1017/1026（9 张）**｜② `thyyzy_p5a` 摘 `onlyTypes` ⇒ C490 红（普攻也生效）＋ **1022/1026（4 张）**｜③ `ydrgzl_p5b` 摘 `onStack` ⇒ C490 红 ＋ **C455** ＋ **1011/1026（15 张）**。**三档指纹全 exit 0 / 差异 0** = 构造性的 0（三人都不在 `AXES`）。
- **哪些闸吃不到**：指纹两道对三套 5 件套**结构性看不见**（`AXES` 无珂莱塔/西格莉卡/卡提希娅）；`--vs-archive` 只看得见 `qingyun_p2`（`gtgzzq_p2` 也不在指纹轴上）；`schema`/`audit` 不判落区；`phase-fields` 不管静态 BUFFS；`domtest` 三人不在默认队。守它们是 **C490 五组 ＋ 卡网 15 张**。
- **登记不改（112 号 §7 新增 3 条待判）**：**J-25**＝必修②（`wjltzy` 非布兰特穿这套过 250% 门槛漏 30%；同族 `fuxing`/`chenri`/`yongzhu` 也绑死角色）**必须改 html** ⇒ 停下报经理；**J-26**＝`qingyun` 5 件套铺开会同时动 `plan_jin`（注入实测 1,091,342 → **1,104,414**）与 `plan_zanfei` ⇒ 基线上限待裁（**★ v465 已做：铺到 19 个穿戴者，实测两条基线一位没动；那个 1,104,414 的注入估算作废，见 v465 条的 D237**）；**J-27**＝`xgxhz` p5 读的是 `harmBoost`（谐度破坏增幅）而原文是**偏谐值累积效率**（现值 +2%、上限 25% 对应 125%）⇒ 新面板量待定。另登记：`gtgzzq` p5 缺「协同攻击」原语、`sxbazm` 缺「共鸣能量=0」判据。
- 纪律 **D232~D235**（26 号 **§4.67**，写入前实测 `§4.67`／`D232~D235` 全库 0 命中）：D232 `p2` 不含属性名的 2 件套＝结构性失效、回扫口径两个数一起报（注释行不算）｜D233 静态条目的限定语不许丢（`crit` 必须配 `onlyTypes`）、类型词触发走「伤害类型 ∪ 施放类型」并集（D133 家族边界）｜D234 上界口径可排序、不可当结论，差额必须归因到具体收窄项｜D235 `--intent-diff` 登记账本差必须同时给 `buffsSymDiffExactly`。
- 报告 `_work\v464-M3d-套装回扫.md`；备份 `_backup\v464-M3d-套装回扫\pre\`（4 件 HEAD 版 ＋ `fp-archive-2133273.json` tag v463）＋ 指纹登记 `intent-qingyun_p2.json`；提交 `v464: M3d 声骸套装通道回扫与接线`（显式路径 add，不带 `_export\` 与 `机制交流\112-…md`）。
- 2026-11-23 **v463 · M3c 布兰特推荐套装【无惧浪涛之勇】2/5 件套接线（v459 判错 5 条之一 ★5）—— 静态条目 +3、卡 +2（成对）、断言 +1（488 → 489）；`鸣潮伤害模拟器.html` 一字未动**
· **授权口径（硬）**：**本批没有任何用户直接授权**（无 `role=user` 拍板消息）。依据 = 数字助理派单正文（M3c）＋ `_work\v459-建模判据重审.md` **★5** 的既有裁决原文；本批无新增待评判项。
· **原文**（`data\声骸-套装.js:28`，`gen_echo_set.py` ← 库街区官方 WIKI `合鸣效果_Resonance.json`〔catalogueId=1219〕；**抓取时间未记录**，入库 = `596bda4`）：`p2`「共鸣效率提升10%」｜`p5`「角色攻击提升15%，共鸣效率达到250%后，当前角色全属性伤害提升30%。」
· **根因（先定位再动手）**：不是缺条目、不是 id 双轨（`SET_BY_ELEM`/`cjyd→yongzhu` 都不涉及）—— 是**写着却没人读**（`wjltzy` 在 html／BUFFS 各 0 命中），且 `echoBonus()` 的 2 件套通道要求 `p2` 含属性名 ⇒ 2 件与 5 件三段全空；布兰特 4 张输出轴 `spec.set` 恰是它。
· **落区（v458 判据）**：攻击提升 → `atk`；全属性**伤害**提升 → `elem`+`elemType:"ALL"`（无「倍率」二字 ⇒ 非 `mult`）；共鸣效率提升 → `er`。
· **★ 三条工程事实**：**a)** 静态 BUFFS **没有 `if`**，`cond` 是轴行手填 ⇒ 自动读面板值的门槛只有 **`erConv`** 一条既有通路；**b)** `erConv` 换算主体是 `who||chr`，套装写 `chr:"*"` 会读到 `panelEROf("*")` = 恒 **100%**（三个变体实测 1.0 / 1.0 / 1.8704）⇒ 门槛型套装条目只能**绑角色**（先例 `fei_set_atk`/`lok_set_atk`/`zhe_set_atk`）；**c)** `gain:1e9` 把线性换算退化成阶跃（饱和宽度 3e-8 个百分点）；**已知边界**：ER 恰 250.00% 给 0（`_erOver` 是「超过」）、非布兰特角色穿这套过门槛时漏算。
· **数字**：布兰特 `@c0`/`@c1` 79,869 → **84,784（+6.153%）**、`@c3` → **113,188**、`@c6` → **145,703**（逐行 Δ 和 8,445.446）；新卡 `.erLow@c6` **145,703** ／ `.erHigh@c6` **176,081**；**景燃 4 张 +2,901~+3,329（只变「布兰特 a11」那一行）**；两条基线一位不动。
· **归因（D187）**：`erHigh/erLow` 逐行比值 1.198675624（空1）/1.198675454（空2）/1.198675488（a11）⇒ 增伤桶 1.51；e1 ×1.250208485 ⇒ 1.199；r1 ×1.267857122 ⇒ 1.12；整轴 1.208492 只是加权平均。跨角色：47,158.095 × 1.061532 = 50,059.720（= 84,784/79,869）。
· **反向自证三档（真树、逐档还原）**：p5a `atk`→`elem` ⇒ C489 红 + 1008/1026｜p5b `elem`→`mult` ⇒ C489 红 + **1025/1026（只 erHigh）**｜base 250→100 ⇒ C489 红 + 1009/1026（erLow + 4 张既有轴，erHigh 不红）；指纹三道**全 exit 0**。
· **哪些闸吃不到**：指纹两道**构造性的 0**（`布兰特` 不在 `AXES`；`景燃` 在但指纹轴不含布兰特那行）；`--intent-diff` 登记不了数字差；`schema` 只拦契约不判落区；`phase-fields` 只管 `DATA_STATES.rules`；`domtest` 两人不在默认队；**`p5b` 在 4 张既有轴结构性 0**（ER 187.04% < 250%）只由 C489③ 与 `erLow`/`erHigh` 守。
· **登记不改**：声骸主词条表无「共鸣效率」档（术语约定 §9.5）⇒ 3★ 共鸣效率主词条对 ER 零贡献；`qingyun`/`gtgzzq` 两个同型 2 件套仍不生效；`erConv` 两个边界；布兰特治疗事件（C4/【领航之焰】）属后续批。
· 纪律 **D229~D231**（26 号 **§4.66**）：D229 erConv 当阶跃门槛必须交代饱和宽度／「超过」语义／换算主体三条｜D230 静态条目没有 `if`，不是 ER 的门槛就停手上报（属引擎缺口），别用 `cond` 假装自动｜D231 带队友面板的输出轴会让「A 的套装」动「B 的轴」，归因要点名到「哪一行的哪个角色技能」。
· 报告 `_work\v463-M3c-布兰特套装.md`；备份 `_backup\v463-M3c-布兰特套装\pre\`（15 件 + `fp-archive-ba5cbf5.json`）；提交 `v463: M3c 布兰特套装「无惧浪涛之勇」接线`（显式路径 add，不带 `_export\` 与 `机制交流\112-…md`）。
- 2026-11-23 **v462 · M3b 卡提希娅（+39.258%）＋ 西格莉卡（+38.5%）的 A 类机制接入 —— 数据 2 处 + 静态条目 1 条 + 卡 +6（成对轴）+ 对比卡 5 张重算 + 断言 +2（486 → 488）；`鸣潮伤害模拟器.html` 一字未动**
· **授权口径（硬）**：**本批没有任何用户直接授权**（无 `role=user` 拍板消息）。依据 = `机制交流\112-…md` 里 **Wu 的既有裁决**（§1.12 J-12「按在队近似 + 开关默认开 + 登 98 号」）与**经理追认**（§1.13 J-13「+30% 起再叠，并补 4 层档对照轴」）。
· **范围盘点**：两人 A 类条目**各 1 条**（B-09 / B-40），合计 2 ≤ 3 ⇒ 按派单**两个都做**；`A-4`（卡提希娅 C5 免死/护盾）、`B-08`（【以心织就颂愿】治疗/弦风息）在 `v459 §2.5/§2.6/§2.7` 均维持不管。
· **落地**：① 卡提希娅 `DATA_STATES.卡提希娅` 第 3 条规则（`beforeHit` + `target['风蚀效应']` 分档 `dmg`）；② 西格莉卡 `stack.祝福`（4 条 buff）+ `seq.祝福声骸` + 叠层规则 + 静态 `xg_pass_er`（`erConv`）+ `DATA_APPROX.xg_yiyi_field`（98 号 §23）。
· **★ 三条工程事实（以后别再踩）**：**a)** `erConv` 只对**静态条目**的触发求值（`_erConvIds` 在 `TL.triggerBuffs` 里收集），规则侧 `buff` 走 `_writeBuffs` 直接进 buffMap、**不经过那一遍** ⇒ 按 ER 换算的效果只能落静态条目；而且它需要带类型过滤的桶（`zone:"skill"+type`），加算侧 `add.skill` 没有过滤。**b)** 西格莉卡**没有** `castTypes` 含「声骸」的技能（「声骸」只在**伤害类型**上）⇒ 「队伍中的角色施放声骸技能」的触发源是队友，以及运行时人人有的**声骸技能占位条 `q`**（`type:"声骸"`、`mult 0`、不造成伤害）。**c)** 卡提希娅的风蚀附加**自带链门**（`a04/e01/变01` 无门、`a15/z21/空22/e31` `applyChainMin:3`、`r1` `applyChainMin:6` + `applyStacks:99`）⇒ 既有单技能卡天然覆盖 **0 / 2 / 6 层**三档，**唯独缺 4 层**（= 112 号残留两可的唯一分界点）⇒ 只需补 `feng4`（+配对 `feng1`）；`feng4` 的观测行必须**另起一击**（`stackStep`/附加都在事件前/命中内，同一击看不到自己那一刀）。
· **数字**：`rotation/卡提希娅` 332,812.371 → **463,468.563（+130,656.192 / +39.258%）**，与 v454 探针 `+130,656.1914` 逐位一致；单技能卡 `e01` **19,727.488 → 24,283.490（+4,556.002）** 7 档全变、`变01` c0/c1 8,164.343→10,171.968 与 c2~c6 12,246.514→15,257.952、`z21` c3~c5 18,305.006→22,806.238 与 c6 25,627.009→31,928.733、`r1` c6 161,342.554→**240,691.351（+79,348.797 / +49.18%）**、`a11` 一位未动；西格莉卡既有 8 张卡**只有 buffIds 多一条**（数字 0 变化）＋ 新卡 `yiyi1` **66,795/105,991**、`yiyi6` **247,471/315,210**。**两条基线 1,091,342／2,476,048 一位不动**。
· **对比卡（D187 自算 + 去混杂）**：能镜像的（`hunt`/`hunt-c3`/`yinlv`）在**对照侧补她自己那一发 `变01`** ⇒ 比值回到「只剩队友贡献」，`hunt` 的 `expectExact:1` **一字未动**（先例 v429 长离「对照组补同样 4 层离火」）；镜像不了的（`yinlv-c6` 1.483607→**1.729508**、`fsLayers` 1.163935→**1.655738**）按 `(1.22+0.59+0.30)/1.22`、`(1.22+0.20+0.60)/1.22` 重算区间并写进 `note`；旧文案「风蚀层数本身不进直接伤害」**已作废并标注**。
· **验收（全实跑 `.jxai\tmp\v462\`）**：`migrate-fingerprint` **exit 0／2935／差异 0**｜**`--vs-archive` exit 0／32 角色 125 段轴 2935 行／差异 0／硬失败 0（★ 构造性的 0：两人都不在 `AXES`；把分档改坏后两道仍是 exit 0／差异 0，已登记）**｜`baseline-run` **1024/1024**（闸0 ✓ 60/245/293/137/288・文件面 305；闸1 ✓ 60/243/2；闸1b ✓ 三处逐字；闸1c ✓ 140；**闸2 17/17**；用时 2,719 ms）｜`test-engine` **两档串行**均 **`全部通过 (488 项)` exit 0**（沙箱档子会话 `c57253ce62e5f42331`，唯一跳过 = C454 的 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`phase-fields` **exit 0／踩点 0**（**345 条 rules**、`hit/preAny` 20、`hit/beforeHit` 24）｜`schema-check` **H=0**、W **S3 73／S4 1／S5 0 不新增**｜`audit-duplicates` **⑥⑦=（无）**｜`audit-role-branches --strict` **0**｜`domtest` **9/9 支**。
· **反向自证四档（真树独占窗口、逐档还原 `sha256 E2D1E086…C21BB` 逐位相同）**：① `dmg`→`mult` ⇒ **C487 红**（形状 ✗、三档桶差全 0）+ `baseline-run` **1012/1024**（12 张，`rotation/卡提希娅` 463,469→**437,401**）② 分档改「与 30% 取大」⇒ **C487 红** + **1020/1024**（4 张：`r1` 案 c6 −16.48%、`fsLayers`、`feng4` −3.16%、`rotation` −13.00%；**`feng1` 与其余 case 不动**）③ 摘同名去重 ⇒ **C488 红**（1 层 e11 +0.12 应 0.06）+ **1022/1024**（2 张 `yiyi1`）④ 满层 `per` 0.05→0.10 ⇒ **C488 红**（+1.56 应 0.96）+ **1022/1024**（2 张 `yiyi6`）。
· **哪些闸吃不到（113 号 §7）**：① 指纹两道**结构性看不见**（`卡提希娅`/`西格莉卡` 在 `migrate-fingerprint.mjs` **各 0 命中**、不在 `AXES`）⇒ 它们的「差异 0」是**构造性的 0**（v453 同型）；② `--intent-diff` 按设计登记不了数字差；③ `schema-check`/`audit-duplicates`/`audit-role-branches` 不看机制语义（零新增契约）；④ **`phase-fields` 看不见「公式写错」**（只判字段×档位有没有人读）；⑤ `domtest` 9 支跑默认配队、两人不在场；⑥ **西格莉卡 ER 段在任何卡上恒 0**（面板 ER 100% < 门槛 125%）⇒ 只由 **C488④** 守（100/130/150/200 → 0/+0.10/+0.50/+0.50，且 r1 恒 0）。
· **改口（不是放宽）**：`C434` 的冻结计数 `29/11 → 30/12`（+1 条 `xg_yiyi_field`，代码里注明）；3 张对比卡区间按自算式重算；98 号新增 §23。
· **登记不改**：西格莉卡符文/句点（103 号 A15）与其固有【语义复现】；「登场位」原语仍缺（`xg_yiyi_field` 按在队近似）；`stack` 的「每事件前重写」语义沿用；「芙露德莉斯」不是独立角色行。
· **纪律 D226~D228**（26 号 **§4.65**，写入前实测 `§4.65` 在台账 0 命中、`D226~D228` 全库 0 命中）：D226 「卡网 0 数字差」先问「触发事件在轴里出现过吗」+ `q` 是声骸技能占位条｜D227 判据同源 ≠ 账本同源（去重名单必须独立，共用会同时改写兄弟规则的既有行为）｜D228 成对卡的对照侧要**镜像自身前置去混杂**，镜像不了的才重算区间且必须写出乘法关系。
· 报告 `_work\v462-M3b.md`；备份 `_backup\v462-M3b\pre\`（HEAD 版 14 件 + `fp-archive-885e7ce.json`）；提交 `v462: M3b 卡提希娅（+西格莉卡，同批）A 类机制接入`（显式路径 add，不带 `_export\` 与 `机制交流\112-…md`）。
- 2026-11-23 **v461 · `Mech.manual` 补读 `if`/`gate`（112 号 J-23）＋ 把「字段 × 档位」矩阵装成验收闸 —— html +13 行含注释 + 矩阵闸带退出码 + 断言 +1（C485 扩两组探针）+ 卡 +2；`data\机制-状态.js` 一字未动**
· **授权口径（硬）**：**本批没有任何用户直接授权**（无 `role=user` 拍板消息）。执行依据 = **经理在派单正文里的裁决**：J-23 = 补、J-24 = 不批量补其余 61 格（靠 S5 + 矩阵闸），且「本批只补 manual 这一格」。
· **为什么做**：v460 把弗洛洛 `rules[7]`（`manual` 档里的 `if:"pre > 0"`）登记成「已知例外」，但**登记 ≠ 修好** —— 用户在界面上「**勾了满足、前置不填数字**」时 `ys = min(24,0) = 0`，把进战 10 层余响清空（数字偏小，且**只有手填才踩得到**，卡网永远看不见）。
· **落地（引擎）**：`鸣潮伤害模拟器.html` `Mech.manual`（`html:4903`，循环 4907）在 `_match` 之后补 `if (rule.if && !_num(rule.if, env)) continue;` ＋ `gate` min/max/eq 三分支（`html:4917~4923`），**与 `Mech.settle`（`html:4880~4886`）去掉缩进后逐字相同**（同一 `_num`/`_env` 求值器、同一份 `st.res`）。**只补这一处**：不动 `_env`/`_match`/`_steps`、不动调用点 `html:7730` 的 `if (_pre > 0 \|\| _flag)` 门（「前置空 + 满足没勾」本来就不跑，那半是对的）、**不动弗洛洛的数据**。
· **落地（矩阵与牙）**：`_scripts\phase-fields.mjs` 的 `PHASE_READS["manual/pre"]` 加 `if`/`gate`、`PHASE_FIELD_EXEMPT` → `[]`；**新增命令行闸**（`node _scripts\phase-fields.mjs`：打印「档位×条数」表 + 41 字段矩阵 → 现存规则踩 ✗ 格或出现未登记档位 ⇒ **exit 1 + 点名 `data\机制-状态.js:<行>` 与 `DATA_STATES.<角色>.rules[i]`**）＋结构化行号定位器（角色键 → `rules: [` → 数顶层大括号 → 落到 `on:` 那一行）；`schema-check` S5b **代码 0 改动**（读同一份表 ⇒ 自动覆盖新格）。
· **回扫（改前实测，量纲写清）**：`DATA_STATES` 52 角色 / **343 条 rules**；`on:"manual"` **18 条**、带 `if` **1 条**（弗洛洛 `rules[7]`）、带 `gate` **0 条**；`DATA_MODS` **9 条**里带 `if`/`gate` **0 条**；卡网里带 `"pre"`/`"flag"` 键 **2 处**（都在莫宁），**弗洛洛 0 条**；指纹 `AXES` 里 `pre`/`flag` **2 处**（赞妮）⇒ 补了不改任何既有数字。
· **卡网**：`baseline-gen.mjs` 弗洛洛 `rotation.extra` 加 `manualFlag`（`a01@0.4 flag:true → a11@1.0 → r1@2.0`，**124,293**）与 `manualPre12`（`…pre:12…`，**137,389**）⇒ 卡 1,016 → **1,018**、输出轴 237 → 239，`--relock=pending` **零重锁**。★ **`rotation.extra.rows` 必须显式带 `chr`**（自动补 `chr` 的只有 `echoPath` 支路）—— 第一版漏了，生成器直接 `TypeError`。
· **断言**：**+C486**（五组：形状+表+例外清空 / 「勾满足+前置空」== 「两列都不填」**逐位相同** / 前置两点线性 `pre12−空=165.100`、`pre24−pre12=990.600` / 反向自证摘 `if` ⇒ 掉 **825.500 = 10 层×82.55** / 表↔源码剥注释后含 `rule.if`+`rule.gate`）；**C485 扩两组 manual 探针**（塞 `tick` 被抓、塞 `if`/`gate` 不判违规）⇒ **485 → 486 项**。
· **反向自证（真树独占窗口，逐档还原 `sha256 4dc5fc0d…` 逐位相同、930,860 B、0 CRLF）**：摘掉那 **7 行代码**（**保留注释**，专验表↔源码能否穿透注释）⇒ ① `test-engine` **失败 1 项 / 共 486**（C486：`cum 9968.038 vs 18867.263`、倍率 `660.16 vs 1485.66`、`Mech.manual 含 rule.if=✗/rule.gate=✗`）；② `baseline-run` **1017/1018**、未核漂移 1（`manualFlag` 124,293 → **64,837（−47.84%）**，第 1 行 `a01 5530.630 → 5002.899`；**`manualPre12` 不红** = 正常路径对照）；③ 指纹/`--vs-archive` **逐位不变**、④ `schema-check` H0/W0、`domtest` 9/9（都吃不到，已登记）。还原后 486 全绿 + 1018/1018。
· **纪律 D223~D225**（26 号 **§4.64**，写入前实测 `§4.64` 全库 0 命中、`D22[3-6]` 0 命中；避让两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D223** 静默失效必须「补一格 + 改矩阵 + 装牙」三步收口，矩阵**能判红才算闸**、行号必须按结构算｜**D224** 修静默失效必须给**正常路径**一张对照卡（`manualPre12` 前后逐位相同）｜**D225** 「零数字影响」要写成「哪个量在哪个语义下逐位相同」+ **明说卡网为什么本来就是 0**（构造性的 0，与 D221 同族）。
· **112 号同步**：J-23 → **已做（v461）**、J-24 → **不批量补（经理裁决）**，J 系列「待判 2 → 0」；**98 号 §22** 同步标「已修 / 裁决」；**113 号 §7 新增第 7 条**（接机制/改 rules 后必跑矩阵闸 + 怎么读输出）；**AGENTS** 跑法块与验证清单各加一项。
· 报告 `_work\v461-manual条件缺口.md`；备份 `_backup\v461-manual条件缺口\pre\`（**含 html**、`phase-fields.mjs`/`schema-check.mjs`/`test-engine.mjs`/`baseline-gen.mjs`/`baseline-manifest.json`/`弗洛洛-card.json`、改前指纹存档 `fp-archive-06da535.json`）。
- 2026-11-23 **v460 · 引擎补 `rule.icd` 普通 `pre` 档 ＋ 「rule 字段 × 引擎档位」支持矩阵与硬错误（本批唯一获准改 html 的一批）—— html +6 行 + 新矩阵模块 + 断言 +2 + 卡 +2；`data\机制-状态.js` 一字未动**
· **为什么**：v459 §10-① 发现「`rule.icd` 写在普通 `pre` 档 = 静默失效」，补完一格后确认这是**系统性形状**（某个字段只在某些档被读，现有闸全失明）⇒ **补一格 + 立矩阵 + 装牙**。
· **停点触发（按派单执行）**：派单要求「回扫非 0 就停下报经理」；实测 **1 条**（不是 0）⇒ 停手、打快照、跑完逐位还原、把等价三层证据交经理 → 裁决 **A：继续补、按零数字影响验收**，另加三条硬要求（成对鉴别轴 / 浮点比较逐字同源禁 epsilon / 更正 v459 结论），本批逐条落地。
· **落地（引擎）**：`鸣潮伤害模拟器.html` `Mech.pre`（`html:4710~4715`）补 `if (rule.icd) {…}`，与 `preAny`（`html:4762`）**去掉缩进后逐字相同**；只补这一处，不顺手重构；**不动穗穗的 `res.ssNstgIcd` 手记账**（迁移属另一件事）。
· **落地（矩阵与牙）**：新 `_scripts\phase-fields.mjs`（`PHASE_READS` 14 档 × 36 字段 + `PHASE_FREE`/`WHEN_SUBKEY_ONLY`/`ALL_STATES_BUCKETS` 三类例外 + `PHASE_FIELD_EXEMPT` 登记表 + `scanPhaseFields`）；`schema-check` S5 新增硬错误（非登记的「字段×档位」组合 + 未登记档位）；`test-engine` **+C484**（形状 / 冷却内不吃 / 到期吃满 / 零数字影响自证 / 反向自证五组，实测「增伤桶差 0.150000 = 1 层导电」）**+C485**（343 条 rules 非登记违规 0、登记表发霉 0、塞 `tick` 被抓、塞 `icd` 不判违规、表↔源码同源）。
· **卡网**：`baseline-gen.mjs` 奥古斯塔 `rotation.extra` 加 `crownIcd`（`变1@0.5→z21@1.0→z31@1.5→r1@3.0`，**397,157**）与 `crownReset`（`…z31@2.5→r1@4.0`，**436,983**）⇒ 卡 1,014 → **1,016**、输出轴 235 → 237，`--relock=pending` **零重锁**。★ 第一版两条轴都以 `z31` 结尾 ⇒ **两卡同值 200,527**（`stackStep` 在事件之前重写层数 buff，同一击的 gain 不改善自己那一刀）⇒ 加 `r1` 当观测量才分开（D221④）。
· **反向自证四档（串行、逐档还原 `sha256 8c2849dd…` 逐位相同）**：① `test-engine` **失败 2 项 / 共 485**（C484 差 `0.000000` 应 `0.150000`；C485 `Mech.pre 含 rule.icd=✗`）；② `baseline-run` **1015/1016**、未核漂移 1（`crownIcd` 期望 397157 实际 436983，差 +39,826 / +10.03%，r1 行 196,629.801 → 236,456.170）；③ `migrate-fingerprint` **逐位不变**（吃不到）；④ `schema-check` H0/W0 不变、`domtest` 9/9 PASS（都吃不到，已登记）。
· **更正**：`_work\v459-M3a-穗穗.md` §2.1/§9-1/§10-① 与 26 号 **D217**、`test-engine` C483 注释 —— 「五档 preAny/settle/before/after/enter」→ **六档 preAny/beforeHit/settle/after/afterEffects/enter**（`before` 不认）；「全库 0 条」→ **实测 1 条（奥古斯塔 C6，间隔恰好 1.0 秒卡在边界外）**；更正来源一律标「v460 本批实测」。
· **纪律 D220~D222**（26 号 **§4.63**，写入前实测 `§4.63` 在台账 0 命中、`D220/D221/D222` 全库 0 命中；避让两个 §4.36／两个 §4.37 与 D146~D148 空号）。报告 `_work\v460-引擎icd缺口与支持矩阵.md`；备份 `_backup\v460-引擎icd缺口\pre\`（**含 html**）。
- 2026-11-23 **v459 · M3a 穗穗 A 类机制接入（固有【近水纳天光】「该次攻击暴击率 +80% / 冷凝伤害 +240% / 25 秒最多 1 次」）—— 数据 1 处 + 卡网 +4 张成对轴 + 断言 +1；`鸣潮伤害模拟器.html` 一字未动**
· **范围**：`_work\v454-M2范围盘点.md` 的 **B-33**（穗穗 固有【近水纳天光】）是**唯一**一条穗穗 A 类条目 —— 回 `_scripts\_appfeng-cache\1110.json` skill[6] 逐字核过三段；`B-34`【浮光跃金处】= D（承伤/免死，`v459` 重审 §2.3 J-4-15 维持「不管」），范围 A（共鸣链 9 格）里没有穗穗，`v459` 重审翻案的 5 条里也没有穗穗。**本批没有收到任何新的用户授权**：所有「已判」都是 `机制交流\112-…md` §1.14 里 Wu 的既有原文（乘区 = `elem` 冷凝增伤 / 暴击 `Math.min(1,…)` 已夹 / 「该次攻击」= `thisHit` / **两条 ICD 独立记账** / 「共鸣能量不用管」/ 量级问法作废）。
· **落地**：`DATA_STATES["穗穗"]` 加 `res.ssNstgIcd`（`max:1e9/init:-99`，与秧秧·玄翎 C6 `zgIcd` 同形）+ 第 3 条规则（`on:"hit", phase:"pre", when:{skills:["e11","变1"]}, if:"t >= res.ssNstgIcd", set:{ssNstgIcd:"t + 25"}, buff:[crit 0.80、elem 冷凝 2.40，均 `start/end = "t"` + `thisHit:true` + `forChr:["穗穗"]`]）。
· **★ 一条引擎缺口（D217）**：`rule.icd` **只在 `preAny`／`settle`／`before`／`after`／`enter` 五档生效，普通 `pre` 档（非 anyChr）静默忽略**（`Mech.pre` 循环里没有 icd 分支，`html:4688~4713`）。第一版写 `icd:25` → `rotation/穗穗@c0` 54,431.895 → **118,484.140（+64,052.245 / +117.67%）**，与「不排 ICD 的裸上界」**逐位相同**（= 两击都吃到）；改 res 手记账 → **86,596.598（+32,164.703 / +59.09%）**，与 v454/v457 估算逐位一致。写 ICD 前**先确认规则走哪个档**。
· **★ 一条量化纪律（D219）**：探针姿势 ≠ 卡网姿势 —— 探针把队友（达妮娅）的 `chain` 跟着主角色设成 6，`@c6` 跑出 102,726.792（卡网口径 94,151.253，队友 0 链），会造出「+103.67% vs +113.12%」的假分歧。量化「差多少」一律读 `manifest.relock.oldValues` 或与 `baseline-run` 同装面板。
· **★ 成对轴（D218）**：官方 `rotation/穗穗@c*` 里 `e11(t=7)`/`变1(t=9)` 只隔 2 秒 ⇒ 只覆盖「ICD 生效」这一态；新造 `nstgIcd`（间隔 1 秒，`@c0` 51,770 / `@c6` 153,405）与 `nstgReset`（间隔 33.5 秒，83,657 / 258,617）两条 extra、各 `chains:[0,6]` ⇒ +4 张卡。改窗口只让 `nstgIcd` 红、`nstgReset` 照样绿 = 两个半边各有判据。
· **反向自证四档（串行、逐档还原 `sha256 95b8f5bb…` 逐位相同）**：① 落区 elem→mult → C483 红（增伤桶 `+0.000000`、倍率 97.342）+ `baseline-run` **1004/1014**（10 张）；② 摘 `thisHit` → 同规模；③ ICD 25→1 秒 → C483 红 + **1008/1014**（6 张，`nstgReset` 不红）；④ 摘 ICD 判据 → 同 ③。还原后 `test-engine` `全部通过 (483 项)` exit 0、`baseline-run` 1014/1014 exit 0。
· **哪些闸吃不到**：默认 `migrate-fingerprint` 结构性看不见（穗穗在 `LEGACY_GONE`）；`--vs-archive` 看得见但**数字差登记不了**（保持 exit 1 + 逐行归因，按 v458 §9 裁决）；两张单技能卡只跑单行 ⇒ ICD 那半只由 4 张 extra + C483 守；schema/audit 不看机制语义；`init:-99` 语义无闸可验。
· **登记不改**：① `rule.icd` 普通 pre 档失效（引擎缺口，本批按「不改 html」不补；实测改前全库 0 条普通 pre 规则带 `icd`）；② 春生治疗（98 号 §21.1，属治疗事件批）；③ 协奏/共鸣能量（98 号 §21.2，0 乘区读者，`sxbazm` 接线后重判）；④ 穗穗专武 `pair{霜渐,heal}` 的 `b` 半条仍不亮（同 ②，实测只值 +259.4885 / +0.48%）。
· **纪律 D217~D219**（26 号 **§4.62**，写入前实测 `§4.62`／`D217`／`D218`／`D219` 在 HEAD 树 **0 命中**，裸 `4.62` 的 9 处命中全是数字巧合；避让两个 §4.36／两个 §4.37 与 D146~D148 空号）。报告 `_work\v459-M3a-穗穗.md`；备份 `_backup\v459-M3a-穗穗\pre\`（9 件 HEAD 版 + 指纹存档 `fp-archive-e808abf.json`）；`机制交流\112-…md` 只追加「落地回执」（**未提交**）。**提交 `337344c`**（父 `e808abf`，19 files / +1,774 / −74）。
- 2026-11-23 **v458 · M2d 乘区族回扫与修正（今天发现的第三类系统性缺陷）：原文写「伤害提升/伤害加成提升」而库里落 `zone:"mult"` 倍率区 —— 全库扫出并改回增伤区 14 条；反向 B（原文写倍率却落增伤区）0 条**
· **判据（不是本批新发明）**：`术语约定.md` §3.3/§3.4/§5 的正反例表 + `_scripts\dump_chains.py:40`（生成器级口径，每条共鸣链接入都跑过）＋产物 `_docs\共鸣链原文汇总.md:6`「伤害提升/加成→增伤 · 倍率提升→倍率」；落点选择复用既有写法（D156）：**点名具体技能 → `dmg`+`onlySkills`**（先例 `xk_talent_z21`/`ch__3_deep_37`/`mo_c6_dmg`）、类型词 → `skill`+`type`（**同角色同措辞的凌阳 C3 `ch__3_skill_55/56`** 已在库、布兰特 C5、椿固有）、属性名 → `elem`+`elemType`。
· **⚠ `name` 不可信就是本缺陷的藏身处**：14 条的 `name` 全被写成「倍率+X%」（例：原文「的伤害提升95%」→ name「释羽倍率+95%」），所以「按名字回查原文」这条自查路径**结构性失效** ⇒ 扫描全程不看 `name`；本批把 `name` 一并改回原文措辞。
· **扫描方法（两条独立绑定交叉，防数值碰撞误报）**：① **chain 直绑**（条目 `chain:n` ↔ `mingzuo[n-1]`，按 `%` 定位子句，子句再按 `。；;，,` 切，排除「暴击伤害/受到的伤害/治疗/抗打断/偏谐/无视/生命上限」）288 条；② **技能名交集**（`onlySkills` → `DATA_SKILLS_DB` 技能名 → 必须出现在子句里）45 条。覆盖面：静态 468 条 + `DATA_STATES.rules[].buff/add` + `DATA_MODS` + 武器 eff 620 + 套装 33 + 首位 + 面板。**误报全部查清**（嘉贝莉娜 `mu_11`、西格莉卡 `xg_c5_mult`、爱弥斯 `ams_c3_m2`、露西 `lx_c3_r11b`、莫宁/清宵/锁暝/心/漂电/渊武/今汐 各条原文都含「倍率」⇒ 正解）。
· **B 方向 0 条（三条独立证据）**：武器 620 个落点里 `mult` 族 **0 条**、wiki `武器_Weapons.json`（122 把）「倍率」**0 句**、`合鸣效果_Resonance.json`/4C/3C（2866+5048+5770 文本块）「倍率」**0 次** ⇒ 武器/套装/首位**结构上不存在**这一族；角色侧只命中 2 处**两半同句的配对正解**（长离 C5 前半 mult/后半 dmg、达妮娅 C2 `elem` 与【天衣无缝】`DATA_MODS.add.mult` 分家）。
· **新发现 5 条（派单没列）**：相里要 C3 `xly_c3_mult`、散华 C4 `sh_c4_mult`、千咲 C5 `qx_c5_mult`（原文「伤害**加成**提升100%」）、维里奈 C6 `wln_c6_mult`、**釉瑚 诗中物 `yh_combo`（在 `data\机制-状态.js` 的吉兆组合动态 buff 上 = 声明侧同样中招）**。
· **不适用 3 条（登记不改）**：丽贝卡 C6 `lbk_c6_skl`（原文是「普攻**伤害加成数值**提升40%」= 放大加成数值 ⇒ `skillBoostMult` 专用区，v364 B2）、折枝 C5 `zhe_c5_mh`（只数折算 21→30.8 只 ⇒ 等效 +46.67%）、白芷 C4 `bz_c4_multadd`（`scale:"life"` ⇒ `multAdd` 单位 = 生命上限%）—— 三条原文都不属于「伤害提升 / 倍率提升」两族措辞。
· **⚠ 停点与拍板（D216）**：派单写「这 9 条涉及凌阳/…都不在两条预设队里 ⇒ 基线一位不动；若动了停下报我」。实测第 1 条 `lum_pass_pingxi` 的 `who` = **漂泊者-衍射**（= 赞菲光 sub2，**不是凌阳**；凌阳前缀是 `ch__`/`st_ly_`），单条改 → `plan_zanfei` **2,481,431 → 2,476,048（−5,383）** ⇒ 停手上报，Wu 03:58 拍板「14 条一起修，按『按原文修正』重定赞菲光基线常量」后才落盘。逐行归因（探针 `.jxai\tmp\v458\p35_baseline.mjs`）：67 命中行只有 2 行变（t=5.09 a11 −1,794.514851／t=5.13 a12 −3,588.804061），**两行相加 −5,383.318912 = 总差逐位相同**；其余 13 条对两条基线 **Δ0**（逐条内存实测）。
· **卡网 1,008 → 1,010（D215）**：`sh_c4_mult` 在 1,008 张卡上**逐张 0 数字差** —— 根因是轴的行序（官方轴里 z11 排 t=1.4、r1 排 t=3.2 ⇒ **5 秒窗比那一击晚开，条目从未生效**）⇒ 新造 `rotation/散华@{c3,c6}.z11win`（行序 `a1 → r1 → z11`）；第一版用 `chains:[3,4]` 被 **C247**（轴卡链号只许 0/1/3/6）当场判红 → 改 `[3,6]`。三张人工区间按 D187 **自算改口**：相里要 `2.45÷1.34=1.828358`、釉瑚 `3.649÷1.899=1.921538`、釉瑚2链 `5.399÷1.899=2.843075`（旧值 2.213881/2.75/4.5 是倍率口径正解，已注明作废）。
· **断言**：+**C481**（14 条逐条**同击三跑**：基态 = 把该条临时挪进 `utility`（不进乘区、窗口/触发/账本语义保留）→ 现态必须 `detail.dmgMult` 恰好 +v 且倍率不动 → 翻回 `mult` 必须倍率被抬高而增伤桶不动 → 两态伤害必须不同 → 还原逐位相同；**驱动轴统一注入 `全属性+30%` 混杂增伤并断言基态 `dmgMult ≥ 1.3`**，因为空增伤桶时「+70% 加算」与「×1.7 乘算」逐位同值 = 113 号 §7.3 的巧合同值坑）；+**C482**（原文驱动的常驻回扫登记闸，形状照 C477：表外新增判红、反向自证三条「原文写倍率的正确条目翻成 dmg」必须点名且还原必清；`skillBoostMult/resBoost/multAdd` 排除在两族之外）；**改写 9 项旧断言**（C44/C45/C47/C55/C267/C285/C286/C300 从「倍率比值」改成「增伤桶差值」= 113 号 §3 的又一批复现；C45 的千咲对照链档 **0→5 改成 4→5**，否则 2 链那条 `elem ALL +50%` 会混进差值）；**4 处手抄 `2481431`**（C410/C442/C447/C450）改成现读 `BASELINE` —— 基线每多一处拷贝就多一处必然过期。
· **反向自证（真树独占窗口，D203）**：14 条整体翻回 `mult` → `test-engine` **失败 15 项**（C481 点名全部 14 条／C482 点名 12 条带链号的／C5 基线红／9 项旧断言与 3 项 KPI 侧）、`baseline-run` **978/1,010**（32 张漂移）；**逐条隔离**（每次只翻 1 条）→ 14 条各自都有卡判红（散华只有新造的 `@c6.z11win`）；还原后 `sha256 1a3fef9778efbab2…`／`e011d7f8ffa3b39e…` 逐位相同、复跑全绿。
· **哪些闸吃不到（113 号 §7）**：① 默认 `migrate-fingerprint` **看不见本批**（28/32 角色在 `LEGACY_GONE`，改声明侧时两侧一起动）⇒ 只有 `--vs-archive` 看得见（本批是它的第一个真实用户）；② **`--intent-diff` 按设计登记不了数字差**（判据含「非账本字段逐字相等 + 每轴累计 `===`」）⇒ 千咲/相里要**只改 name** 的两行各自登记后 **exit 0（差异行照打）**，而**釉瑚 6 行 + 2 条累计数字差登记不了 → `--vs-archive` exit 1**（三条出路交派单方裁决，报告 §9；本批没有为了变绿去重新存档或放宽判据）；③ 不在 `AXES` 的 10 条只由卡网 + C481/C482 守；④ 只数/生命折算类**没有任何闸能验折算得对不对**。
· **纪律 D214~D216**（26 号 **§4.61**，写入前实测 `§4.61`／`D214~D216` 在 HEAD 树 **0 命中**，裸 `4.61` 8 处全是 `84.61`/`104.62` 一类数字巧合）：D214 措辞族↔落区族必须做成常驻闸，绑原文只能靠 chain 直绑（`name`/`id` 都是可被改写以自洽缺陷的字段），且登记通道有边界不是万能消音口｜D215 「现有卡 0 数字差」第一排查项是**轴的行序**（触发点排在被影响技能之后 = 窗口从未开），驱动轴必须自带混杂同类来源否则加算/乘算巧合同值；补卡前先查卡网自己的口径闸（C247）｜D216 「这两位数字不许动」这类前提落盘前必须实测核对名单与磁盘是否一致；改基线时账本只留一处事实源（手抄字面量全改现读）。
· **验收（全部实跑，原文 `.jxai\tmp\v458\`）**：`test-engine` **480 → 482**，**两档串行**均 `全部通过 (482 项)` exit 0（沙箱档子会话 `44935242d3a1d58115` 起跑前先自证 14 条落区现场；唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜`baseline-run` **1010/1010**＋【闸0】✓＋闸1/1b/1c ✓＋**闸2 17 类**｜`migrate-fingerprint` **exit 0／2935／差 0**｜schema **H=0**（W S3 73／S4 1 不新增）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9 支 PASS**｜基线 **今折守 1,091,342 一位不动／赞菲光 2,476,048（改口）**。
· **任务三**：`data\怪物-数据.js` 本体入库（**只 add、内容一字未改**）—— 入库前核对：310 条 × `level:100`、277 只有数值、33 只站点自身无数据、`DATA_MONSTER_SCALE/META` 在位、vm 里可解析无抛错、文件头四条声明齐全（来源 wuther.in **非官方**／抓取时间 2026-11-23／Lv100／「官方不公开怪物数值，不得记成官方原文有数」），与 `_manifest.js` 的 `status:"draft"` 及 v457 的 S5 双向契约一致（html `<script src>` 0 处）。
· 报告 `_work\v458-乘区族回扫.md`；备份 `_backup\v458-乘区族回扫\pre\`（6 件 HEAD 版 + 改前指纹存档 `fp-archive-e6f5a9d.json`）；**`鸣潮伤害模拟器.html` 一字未动**；不跑 pack、不出 zip、不做手机 UI；未碰 `_vendor\domtest\` 逻辑／`_build`／`_export`／`机制交流\112-…md`／别人的 `_work\v453~v457`。

- 2026-11-23 **v456 · 链门族全库回扫与修正（D201 第二刀）：景燃 C3【阴阳交错】/ 达妮娅 C1 两半条 / 菲比 C1 告解，共 4 处补 `chainMin` ＋ 4 条旧断言口径改写 ＋ 新增 C474~C477 ＋ 卡 1,004 → 1,008（+4 张成对窗口卡）**
· **判据（D201）**：原文把效果写在「共鸣链 Ck」底下、实现里数值接了但**链数门没接** ⇒ 0~k−1 链白拿。全库回扫口径：核心条目 **1,061** 条 / 文字自称链号 **498** 条（`chains2.txt`）→ **自称链号但自身 0 门 20 条**（`matrix3.txt` 换载体口径 26 条）／有门但门值 ≠ 自称链号 30 条（**全是扫描器字面误报**）／技能 desc 点链号但无门字段 **0** 条。
· **补了 4 处（原文逐字核过 `_appfeng-cache\1212/1211/1506.json`）**：**景燃** `rules[0]`（C3 开窗条）`chainMin:3` → `rotation/景燃@c0` **703,235.5018 → 653,502.8329（Δ −49,732.6690 / −7.072%）**、`@c1` 同额（−6.537%）、`@c3/@c6` **0**｜**达妮娅** `rules[35]`（C1 布景进战 30 秒）`chainMin:1` → `rotation/达妮娅@c0` **306,033.9425 → 288,706.1195（Δ −17,327.8230 / −5.662%）**、`@c1/@c3/@c6` 0｜**达妮娅** `rules[36]`（C1 幻灭进战 12 秒）`chainMin:1` → 现有卡 **0 数字**（探针：链 0 23,937.1455 → 21,512.4783，Δ −2,424.6672）⇒ 造 `rotation/达妮娅.c1enter@c0/c1`（官方面板 **37,596.455 / 45,304.695**）｜**菲比** `rules[8]`（C1 告解 +90%，关 47 号 **Q6-3**）`chainMin:1` → 现有卡 **0 数字** ⇒ 造 `rotation/菲比.confess@c0/c1`（**22,046.034 / 47,332.076**，`r1` 14,047.801 → 39,333.843 = ×2.8）。**两条预设基线一位不动**（两只预设队里都没有这四人）。
· **门只挂「属于那条链的落点」**：景燃 `rules[1]` 同一段代码里还承载**无链限制的固有【幽而复明】**（1.5%/1000 生命）⇒ 挂 `chainMin:3` 会把固有一起挡掉 = **反向少算**；正解是只挂开窗条 `rules[0]`（窗口不开 ⇒ C3 数值自然不成立、固有由「窗口外」分支照给）。同理 **达妮娅两半条同批补**、**菲比三落点**（赦罪 255→480% / 告解 +90% / 光噪至上限）在断言里顺带守住兄弟落点的门在位（C476 `sibs`）。
· **4 条旧断言改写（都是「把缺陷接成期望值」，同 v453 的 C188 形态）**：C376（景燃）从链 0 挪到链 3 ＋ 新增「0 链打 r1 前后逐位相同」；C352（达妮娅资源机）0 链虚质粒子 **73.5 → 73**（差 0.5 = 白拿的半秒）；C402 `eq(e0.ent,30)`（链 0 应有 30 秒）→ 成对「链 0 = 0 / 链 1 = 30」；C403 蚀刻繁彩/累积效率/变奏 +1 从链 0 挪到链 1 ＋ 新增「链 0 两侧都必须 0 条」。
· **新增 4 条常驻断言**（每条带内建反证：当场 `delete chainMin` → 低链必须长成高链 → 还原逐位回来）：**C474**（景燃链 2 无 / 链 3 有）、**C475**（达妮娅两半条）、**C476**（菲比 + 兄弟落点门在位）、**C477**（**链门族回扫登记闸**：自称 `Ck` 而自身无 k 门 → 必须在 20 条登记表里，表外新增或表里发霉都判红）。
· **反向自证 4 档（改真文件 → 跑真命令 → 判红 → 逐位还原，不违 D173）**：景燃 → test **3 项红**（C376/C474/C477）＋ baseline **1000/1008**（8 张卡）；达妮娅布景 → **5 项红** ＋ **999/1008**；达妮娅幻灭 → **2 项红** ＋ **1007/1008**；菲比 → **2 项红** ＋ **1007/1008**。还原后 `data\机制-状态.js` sha256 `43A5162EFA7418140AA584E678FEDE389924B48C0A15CF474AF278B8FEC59F83`（504,227 B／CRLF 6,044）**与改前逐位相同**，复跑 477 全绿 + 1008/1008。
· **哪些闸吃不到（113 号 §7）**：`migrate-fingerprint` 的 `AXES` 实测 **32 角色，景燃/达妮娅/菲比/穗穗都在里面**，但四者都在 `LEGACY_GONE`（只跑声明侧、不做 on/off 对拍）⇒ **「差异 0 行」结构性看不见任何数据改动**。实测摘门后**逐角色指纹变了 8 行**（达妮娅 聚爆/集谐 链 0：`a917db9e→49ab5303`／`945fdad7→b2d57a79`；景燃 链 0/1：`5b655763→0712dad9`／`8b038f1b→6a05248d`），**菲比/穗穗一位没变**（菲比指纹轴不进告解态）—— 但没有闸比对历史指纹值。`schema-check`／`audit-duplicates`／`audit-role-branches` **都不看 `chainMin`**。
· **跨角色连带（同一根因，非另改）**：`cards/穗穗.json` 两张 comp 卡 `targetDmg` 15,801.461→**13,874.453**、`soloDmg` 13,643.908→**11,980.017**（被测角色是链 0 的达妮娅）；`rotations/穗穗@c0~c6` 各少 6 行 `dania_etch_elem`（**数字不变**，穗穗是冷凝）；`cards/达妮娅.json` 两张 comp 少 `dania_etch_harm`（数字不变）—— 后两类正是 v446 的 **buff 账本闸**报出来的（反向实测：换回 HEAD 卡 → 1006/1008）。
· **纪律 D208~D210**（26 号 **§4.59**；写入前实测 `§4.59`／`D208`／`D209`／`D210` 全库 0 命中，裸 `4.59` 15 处全是 `134.59`／`34.59` 数字巧合；避让两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D208** 链门要挂「属于那条链的落点」、不许挂共享/本体节点（景燃 `rules[1]` 反例）｜**D209** 现有卡网测不出来 ≠ 没有白拿，补门必须同批造**能鉴别的成对卡**（菲比/达妮娅幻灭两处旧卡网 0 数字）｜**D210** 代码注释里的实测数字也要标量纲（探针默认面板 vs 官方面板：21,512 vs 37,596）。
· **登记不改**：① 菲比 C1 的 +90% 在 1 链**被算两次**（静态 `fei_c1_mult` + 动态 `fei_c1_dyn` 叠加 ⇒ 1,124.48% = 本体×2.8，47 号 **Q6-4/Q6-7** 口径题）；② **卡网静默缩水**：某角色卡文件编码坏掉（`git show > file` 的 UTF-16LE 产物）→ `baseline-run` 不报错、丢掉该角色 14 张子卡后照常 `994/994 通过`（唯一线索 = 闸1「59 张角色卡」）⇒ 建议下批加「装载卡数 == `manifest.counts`」硬闸；③ `_manifest.js` 登记 `怪物-数据.js` 属并行会话批次，本批不动（`domtest` 因此未能复现 9/9，逐支单跑 7/9 支、48 项断言全过）。
· **验收（全实跑，原文 `.jxai\tmp\v456v\`＋`v456v-sandbox\`）**：`test-engine` 两档末行 **`全部通过 (477 项)`**／exit 0 ｜ `baseline-run` **`1008/1008 通过`**（闸1 ✓ 60 角色卡/227 轴/2 预设；闸1b ✓ 三处逐字；闸1c ✓ 140；**闸2 17/17**）｜ 两条基线 **1,091,342／2,481,431 一位不动** ｜ fp **exit 0／2935 行／差异 0** ｜ schema **H=0**（W S3 73／S4 1／S5 0）｜ ⑥⑦=无 ｜ rb `--strict` 0。**边界**：`鸣潮伤害模拟器.html` 一字未动；不跑 pack、不出 zip、不做手机 UI；**未碰** `data\怪物-数据.js`（并行会话 `fe9101b03b8c906012` 独建）与 `机制交流\112-…md`、`_work\v453~v455`／`v457~v460`。报告 `_work\v456-链门族回扫.md`；备份 `_backup\v456-链门族回扫\pre\`（21 件 HEAD 版）；**提交 `17e1c6e`**（父 `2cc030d`，26 文件 / +2,141 / −204）

- 2026-11-22 **v455 · T1：把「怎么写新测试」固化成规范（新建 `机制交流\113-新测试编写规范.md`）＋ 挂进开工路径 ＋ 更正 `domtest` 项数口径（纯文档与技能，代码／数据／卡／轴／`_vendor\domtest\` 一字未动）**
· **113 号 = 测试纪律的施工索引**（不新增口径，只按施工动作重排）：**6 组**（§1 断言打在**生产件**上 = **D173**·**D169④**，样板 `_scripts\baseline\selftest.mjs` import 生产 `comparators.mjs`／C455；§2 每条必配**反向自证** = **D4**(§5.4)·**D8**(§4.2)·**D40③**·**D46**·**D203**；§3 条件写进**断言体**、不许把缺陷接成期望值 = **D201**，样板改写后的 C188＋C470；§4 期望值不许放宽 = **D10**(§4.4)·**D187**·**D196／D198／D199**；§5 可移植＋自复位 = **D176**·**D190**，样板 C454；§6 覆盖与判等真伪 = **D177**·**D194**·**D165／D166**·**D163／D164**）＋ **2 节**（§7 **跑绿 ≠ 看见** = D205＋D48＋D174；§8 **改文件安全写法** = D204＋D191＋事故恢复链四步）＋ §9 断言骨架 ＋ §10 谁改谁。样板断言编号逐个 `add("C…` 命中确认（C181／C339／C347／C351／C359／C394／C398／C451／C452／C454~C457／C462／C465~C469／C470／C472／C473／C442／C450／C453）。⚠ **台账 D 号跨批复用**（`D4`/`D7`/`D8`/`D9`/`D10` 各有多条不同含义）⇒ 引用必须写「§几·哪一句」。
· **挂钩**：`AGENTS.md` 两处（工作区记忆区「写或改测试之前必读 113 号」＋ 验证清单区一条）；`技能草稿\ww-change-acceptance\SKILL.md` 新增 **§1.8「怎么写 / 怎么改新测试」**六问表、§1.5 项数口径、§8 两条自检、description 补触发词。**⚠ 技能源文件改了要用户重新导入才在会话里生效**（与 D158「规则要一次说死」同形，报告与本条都写明）。
· **★ 更正过期口径，但实测后与派单描述不同（按实测走，宁可少改）**：`domtest` 的 **「9/9」是支数** —— `node _vendor\domtest\run-all.mjs` 末行 `跑了 9 ／ 9 支，失败 0 支 ／ RESULT: PASS`（v455 实测**仍成立，没过期**）；**过期的是合计「64 项」** —— 各支末行 `smoke 19／run 11／click 8／verify-css 11／structure 6／withstate 7／withstate2 5` ＝ **67 项**（差因归位：§4.45 v439 给 smoke 补「⑧ 序列化护栏」16 → 19，**与本批无关**），而 v454 记的「末行 11 项」是**单支 `run.mjs` 的末行**、与支数不同维度。⇒ 只改**现状口吻**的 1 处（SKILL.md §1.5 写「项数以各支末行为准」＋ 67 项实测）；**历史正文一字未动**（26 号 §4.43「64 项」= v438 当时实测、§4.57 里 v454 的自述、§四/§六 各批行的 `domtest 9/9`、`_work\*` 全部报告、`AGENTS.md:8`「跑全套 9 支」）。
· **`pack.mjs` 复核 = 无残留祈使句（未改）**：全库无「每次提交后跑 pack」的现状陈述；`机制交流\96-打包惯例与脚本.md:12` 那句由同文件 5~7 行的 ⛔ 停用横幅**明确豁免**（v434.2 原话「属当时的表述，以本框为准」）；`AGENTS.md:153／1025~1027`、`MEMORY.md` §三、两个 SKILL.md 均已是停用口径；`_scripts\pack.mjs` 头注释里的「每次改完后…」是**引用 2026-11-19 用户原话**（归因、非指令），按 v434.2「脚本保留、逻辑一字不改」不动代码文件。
· **纪律 D207**（26 号 **§4.58**；写入前实测 `§4.58`／`D207`／`\bD207\b` 全库 **0 命中**，裸 `4.58` 的 115 处命中逐类查过全是倍率／拟合式**数字巧合**；避让两个 §4.36／两个 §4.37 与 D146~D148 空号）：**规范与规模计数都必须「挂在开工路径上 + 写成可核口径」**——① 纪律只写在 `机制交流\` = 子任务读不到 ⇒ 必须同批挂进 `AGENTS.md` 与用户侧技能（同 D174 形状）；② 规模计数（项数／卡数／支数／行数）**没有任何闸守着**，只有两种合法写法：「**以末行实测为准**」或「**某批当时实测 X**」（带批次标签）；③ 更正时**历史正文一字不动**，逐处先判「现状口吻还是历史记录」，判不准就不改并列进报告。
· **验收（全实跑，原文 `.jxai\tmp\v455\`）**：`test-engine` 末行 **`全部通过 (473 项)`**／exit 0（项数与改前一致，本批没加断言）｜`baseline-run` **1004/1004**（权威漂移 0／未核漂移 0／exempt 1；闸1 ✓／闸1b ✓ 三处逐字／闸1c ✓ 140／**闸2 ✓ 17/17**）｜两条基线 **1,091,342.4458043193／2,481,430.8704660772 一位不动**｜`domtest` **`跑了 9 ／ 9 支`／RESULT: PASS**／exit 0｜`git status --porcelain -- data 鸣潮伤害模拟器.html _scripts _vendor` = **空**（本批只改文档与技能）。**边界**：不跑 pack、不出 zip、不做手机 UI；**未碰 `机制交流\112-机制层完善_待你评判.md`**（M2-prep 会话 `930575bbc8e31710af` 独建）与别人的 `_work\v453-*`／`v454-*` 报告。**待拍板（交派单方）**：`机制交流\25-全角色收口计划.md` §0.1 的 v413 快照计数（`375 项`／`860/860`／`2631 行`／基线 `2,392,877`）是否统一改口径 —— 本批不越界改。报告 `_work\v455-测试规范.md`；备份 `_backup\v455-测试规范\pre\`（被改文档 5 件的 HEAD 版）；**提交 `2cc030d`**（父 `b3d20ae`；号由 v456 批按项目惯例回写进 AGENTS／台账／MEMORY，历史正文一字未改）

- 2026-11-22 **v454 · M1b：接莫宁 C2 后半条「谐振场额外 +20% 偏谐值累积效率」（= v453 登记在 98 号 §20-③ 的那条「真建模待做」）—— data ×3 条规则加 `field.boostAdd` ＋ `鸣潮伤害模拟器.html` ×3 处（偏谐槽加窗口级 `hg.fieldBoost`）＋ `_scripts\baseline-gen.mjs`（成对边界轴）＋ `_scripts\test-engine.mjs`（+C472/+C473、C471 文案改口）＋ 卡 +2 张（1002 → 1004，全 pending）**
· **★ 口径（本批唯一可能改错数字的地方）判为「加算」**：`1 + (0.5 + 0.2) = 1.7` ⇒ 谐振场窗口内全队偏谐值累积效率 **150% → 170%**。判据三条：① 原文（`_scripts\_appfeng-cache\1209.json` mingzuo[1] 逐字）「谐振场、强谐振场还会使生效范围内附近队伍中所有角色**偏谐值累积效率额外提升20%**」—— 宾语是**属性名本身、没有「效果」二字**，与谐振场本体那句「偏谐值累积效率提升50%」（项目实现 = `1 + boost`）**句式同构**，同构句必须同法；② 项目里要放大既有加成，官方措辞**一律带「效果」**（丽贝卡 C4「属性加成**效果**额外提升60%」= 30%→**48%**、椿「伤害倍率提升**效果**」150%、今汐「韶光」45%）；③ 加算同族先例 = 露帕【追猎】「热熔伤害加成提升10%…3 名热熔时**额外增加** 10%」实现为 `0.10 + 0.10`。⚠ **但没有硬选一种藏起来**：乘算（`1+0.5×1.2 = 1.6`）与整体乘（`(1+0.5)×1.2 = 1.8`）的实测数字全部算出来、连同「换档成本 = 3 个数字 + 重生成 2 张卡」写成报告 **§9 待评判**交 Wu 复核（**未碰 `机制交流\112-…md`**，按 22:05 边界收紧，由助理汇总）。
· **★ 三档实测（候选 html 试跑，不动项目文件；轴 = `r01@0.5 → a11 每 0.5s → 谐1`）**：未接档在 `t=5.5` 处决被挡（`偏谐值未满 95/100`，槽 **94.5**）= 整轴 **17,891.79738148711**；加算/乘算/整体乘三档都把那次处决放出来（**68,956.89048843189**）⇒ 整轴 **86,848.68786991897**，链 0/1 **逐位不变**（与 v453 M1 的量价**逐位吻合**，复核通过）。★ **但 A 与 B 在这条轴上完全同值**（10 段两档都刚好越过 100）⇒ **单处决边界根本分不开加算与乘算** —— 这是本批最重要的发现，直接决定了卡的形状。
· **落地形状（判据同源，没新造第二套链数门）**：`DATA_STATES.莫宁` 三条**开窗规则**（变1 / z11 / r01·r11）各带 `field.boostAdd: "chain >= 2 ? 0.2 : 0"`（`chain` = 表达式求值里既有的原语，与 ⑨ 条心的 `mult:"(chain >= 1 ? 0.42 : 0.35)…"` 同一个）；引擎侧三处 = `hg` 宿主加 `fieldBoost`（缺省 = `HARM_GAUGE.fieldBoost` ⇒ 链 0/1 天然逐位不变）／`field.harm` 写入处一并写 `hg.fieldBoost = HARM_GAUGE.fieldBoost + Number(boostAdd)`／唯一读点 `(1 + HARM_GAUGE.fieldBoost)` → `(1 + hg.fieldBoost)`（旧常量写法现全库 **0** 处，由 C473 计数守）。★ 额外项挂在**窗口**上而不是莫宁的角色分支 ⇒ 原文「**所有角色**」成立，实测队友每段增量同样放大：莫宁本人 8.4→9.52、**今汐／赞妮 2.1→2.38**（同一 1.7/1.5 比值）。
· **卡（+2 张，全 `pending`，走 `machineVerified()`）**：`rotation/莫宁@c1.c2field` **92,607** ／ `@c3.c2field` **161,564**（同一条轴只差链号，差值 = 68,956.890）。★ 轴打**两次处决**（`t=6.0` + `t=16.0`）：第二次卡在「处决清零 + 5 秒真空期后重新攒满」那一格 —— 链 3（每段 9.52）11 段 = 104.7 ⇒ 打出；链 1（每段 8.4）= 92.4 ⇒ **被挡**；**写成乘算 0.1 时 = 98.56 ⇒ 也被挡 ⇒ 卡判红** ⇒ **口径量级从此在卡网有眼睛**。`chains` 用 **[1,3]**（不是 2）因为**轴卡档位有常驻闸 C247（只许 0/1/3/6）**，「2 链这个边界值本身」由 C472 运行时直接跑 `chain=2` 覆盖。重锁一律 `--chars=莫宁 --relock=pending --reason=…`（manifest 留 `oldValues`），**没改基线常量、没重锁基线卡**；试跑时误出的 `@c2.c2field` 一张已删（写在 `--reason` 里，不留无痕改动）。
· **★ 验收（全实跑，原文 `_work\v454-实跑输出\`）**：等价三层 —— ① `migrate-fingerprint` **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）② `baseline-run` **1004/1004**（verified 漂移 0／pending 漂移 0／exempt 1；面板 60／单技能 293／对比 137／注入 288／**输出轴 225**／预设 2）＋闸1/1b/1c ✓＋**闸2 17 类 ✓** ③ 两条基线 **1,091,342.4458043193／2,481,430.8704660772 一位不动**（C5 实测）。`test-engine` **471 → 473**（+**C472** 链门+比值口径+双处决+内建反证 ／ +**C473** 三条规则同口径与判据计数），**两档串行**：完全访问档 `全部通过 (473 项)` exit 0 ＋ 命令沙箱档子会话（`b90882e15ffe6e8b93`，前置 grep 自证 6 条全过才起跑）**473 项全 PASS exit 0**（唯一环境跳过 = C454 的 CLI 子判据 `spawnSync EPERM`，**不计入通过**，由完全访问档补齐三条「退出码=2」）。`schema-check` **H=0、W S3 73／S4 1／S5 0 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` **0**｜`domtest` **RESULT: PASS exit 0**（⚠ 末行实测 **`[run] 断言 11 项：通过 11 ／ 失败 0`**，比各批沿用的「9/9」多 2 项 —— 本批**未碰 `_vendor\domtest\`**，属基准过期，已在报告 §7 如实登记）。
· **反向自证 4 档全部判红 + 4 次逐位还原**（`data\机制-状态.js` 每档复原到 `sha256 e67a30612cb1888e…`，498,951 B／CRLF 6,003）：① **摘链门**（`chain >= 0`）→ `baseline-run` **1003/1004**（红项 `@c1.c2field`）＋ `test-engine` **失败 4 项**（C32／C338／C472／C473）② **乘算 0.1** → `1003/1004`（红项 `@c3.c2field`）＋ C472（比值 1.0655）/C473 ③ **整体乘 0.3** → **卡 1004 全绿（看不见）**、C472（比值 1.1994）/C473 判红 ⇒ 「卡守不住的那一档由谁守」当场坐实 ④ **只改一条开窗规则**（漏改形状）→ **C473 判红**（正文点名「口径 2 种」）。⚠ D203 落地：四档全部**串行**跑、每档起跑前先 grep 自证现场，沙箱档在**全部还原之后**才派。
· **★ 一条可见性事实（D205）**：`boostAdd` 改成 0.1／0.3／0.0 甚至**极端 5.0**（每段偏谐值 82.6），`migrate-fingerprint` 不仅 exit 0／2935 行／差异 0，**连莫宁段各链的指纹值与累计都逐字不动**（`961b4bbc / 0e54ef58 / 8669c540`）⇒ 根因是**偏谐值槽是「门槛」不是「乘区」**：它只改「什么时候满 100」，不改任何一行的伤害，所以轴的判定点不卡在边界上时**任何涨速都产不出数字差异**。⇒ **「硬闸① 跑绿」≠「闸看见了」**；莫宁**在** `AXES` 里（v365 B3 那条轴），与 v453「秧秧·玄翎不在 `AXES`」是**两种不同的缺口**（覆盖面 vs 鉴别力）。本批按派单**没动 `AXES`**，只登记（要让它吃这类改动，得给莫宁轴补一行「窗口内卡边界」的命中）。
· **⚠ 过程事故 1 起、已完全恢复（→ D204）**：还原语句写成 `io.open(P,"w").write(read().replace(…))` —— **Python 先算 `io.open(...)`（`"w"` 一开就截断）再算参数里的 `read()`** ⇒ `data\机制-状态.js` 一度变 **0 字节**。恢复链：`git checkout -- <该文件>`（回 HEAD `5dfdd7d7…`／497,611 B，与 v453 台账记的 sha 逐字相同）→ 三处 `edit` 重放 → **`sha256 e67a3061…bedb65` 与事故前逐位相同** → 两档复跑全绿（`baseline-run 1004/1004`、`test-engine 473 项`）。次生小坑：拿**字符数**当**字节数**阈值（310,216 字符 vs 498,951 字节）会让校验误报 —— 大小一律看 `encode("utf-8")` 后长度或 `os.path.getsize`。
· **⚠ 一条失效模式的处置（→ D206）**：推进中出现**两条自称「【并行交付·背景】`test-engine.mjs` 已被并行会话改过 3 处（现 476 项、新增 C474/C475/C476）」**的消息。回磁盘核：`Select-String 'add("C47[0-9]"'` 只有 **C470~C473**、`test-engine.mjs sha = 41dfbe6c2994e384…` 与本批写入后**逐字相同**、`git status` 全是本批改动；向助理求判断（23:26 答复：会话列表**不存在**这类会话，唯一并行会话 `M2-prep` 只读盘点、改动全在 `.jxai\tmp\`、不做 git，且它独立读到的现场与我**逐字一致**）⇒ **「476 项在别处」不成立**，本批**没有**据此推迟提交或改口数字，来源本身无法自证的部分如实留在报告 §7.3（不替它圆场、不宣称是谁发的）。
· **纪律 D204~D206**（26 号 **§4.57**；写入前实测：台账最大 §4.56，`§4.57` 与 `D204~D206` 在本台账 **0 命中**；全库另几处 `4.57`/`D205` 命中经查是**巧合子串**（`109 号` 的「−4.57%」、`79 号` 的 sha 片段 `2ed205ca`、本台账自己第 55 行的 `ying 100`），避让历史两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D204** 脚本改文件「读必须在打开写之前」＋写完 `sha256`+关键串双向自证（字节 vs 字符）｜**D205** 闸跑绿 ≠ 闸看见；阈值型机制必须自己造边界判定点，并明写「哪一档卡看不见、由哪条断言补守」｜**D206** 外部「并行交付」声称一律回磁盘核 + 求协调方判断，核不上当不存在、不得据其改时序。
· **登记面**：98 号 **§20-③** 由「真建模待做」改标「✅ **已接线（v454）**」，`DATA_APPROX` **仍 29 项（+0/−0）**（这条从来不在近似清单里，归类是「真建模完成」而不是「从近似清单移出」），§0 速览／§0.3 索引／合计**一字未动**。⚠ 顺带更正 v453 的一处登记表述（秧秧·玄翎与莫宁在指纹 `AXES` 上的两种缺口）。**遗留**：①「加算 vs 乘算」的最终拍板（报告 §9）②`domtest` 基准应从 9/9 更新为 11/11 ③指纹要覆盖「窗口内涨速」类改动需给莫宁轴补边界行（另批）④卡的 `hits` 不含逐行偏谐槽值 ⇒ 阈值型机制天生只能靠边界设计暴露（若要直接可核，需给卡加槽值字段 = 影响 1004 张卡的 schema，另批）。
· 报告 `_work\v454-莫宁C2谐振场累积效率.md`（§9 = 待评判）；备份 `_backup\v454-莫宁C2后半\pre\`；实跑原文 `_work\v454-实跑输出\`（9 份：反向自证四档 ×2 档 + 指纹反证 3 份 + 沙箱档 stdout）；**提交 `ea80cf6`**（父 `5d8fe6f`，14 files / +1,979 / −1,773；`_work\`／`_backup\` 均在 `.gitignore` 内不入库，`_export\` 是他人的未跟踪产物、未碰未提交）；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑、`_export\`／`_build\`／`C:\002START\jx-assistant*`／`_work\v454-M2范围盘点.md`／`机制交流\112-…md` 不碰。
- 2026-11-22 **v453 · M1：机制层真缺口接入（第一小批 3 条，依据 v440 **D01** + v452 §5）—— data ×1（C1 补链数门）／`_scripts\*`（baseline-gen 人工定档、test-engine 改写 1 + 新增 2）／卡 +2 张；**`鸣潮伤害模拟器.html` 一字未动**（sha256 逐位复核）**
· **三条的派单描述与实测不完全一样**（这正是本批纪律的来源）：**① 秧秧·玄翎 C1【禾雀随风初绽】**（`_scripts\_appfeng-cache\1610.json` mingzuo[0] 逐字「施放共鸣技能·剑式流转·苍、共鸣技能·剑式流转·羽时，召唤玄翎之影·抗坠，造成秧秧·玄翎攻击337.98%的湮灭伤害，此次伤害为重击伤害」）—— **数值（337.98%/湮灭/重击）与 `append z52` 落点早在 v363 就接了**（`DATA_STATES.秧秧·玄翎.rules[0]`），**缺的是链数门**：实测 0 链就打（`e01→e11` 两行轴，链 0/1/3 **逐位相同 7,056.079637219094**）⇒ 补 `chainMin: 1` 后 **0 链 = 1,049.347223726067**、链 1/3/6 逐位不变（差额 = 2 × z52 3,003.3662067465134 = 6,006.732413493027）。★ **顺手抓到：既有测试 C188 名字写「1 链」、函数体是 `run1(0, …)`（链 0）且断言「有 z52」= 用测试把缺陷锁成了期望值**（从 v363 起一直"全绿"）→ 改写为成对断言（链 1 有 / 链 0 无 / e12 不追加 / z52 倍率 337.98），另新增 **C470**。**② 莫宁 C2【熵增的启明星】**（`1209.json` mingzuo[1]「…每超过1%的共鸣效率计算为0.2%的暴击伤害提升，上限32%」「谐振场、强谐振场还会使…偏谐值累积效率额外提升20%」）—— **前半条（暴伤）本来就在位**，但它在**引擎**里（`if (_moChain >= 2) buffMap.set("mo_interfere_cdm", …)`，实测 ER 207.04% → +21.408%、上限 32% 在 ER≥260% 触到、链 0/1 与「无观测标记」一律不给），v440 D01 只扫静态表的 `chain` 字段所以判成「0 引用」⇒ 本批核实 + 钉测试 **C471**；**后半条真的没接**（唯一读点 `html:8457` 把 `DATA_HARM_GAUGE.field.boost` 当常量 0.5、链数无感知；data 侧改成 0.7 会让 0~1 链也算错）⇒ 用户 21:55 拍板「不动 html」，登记 **98 号 §20**（`DATA_APPROX` 仍 **29 项 +0/−0**），代价量化：攒满从 **11 行（t=6.0）→ 10 行（t=5.5）**、边界处决 **17,891.79738148711（被挡「偏谐值未满 95/100」）→ 86,848.68786991895（打出 68,956.89048843189）**、链 1 逐位不变。**③ 爱弥斯 `z02` 施放类型**（`1210.json` skill[0] 逐字「**该技能伤害为共鸣解放伤害**」）—— 那是**伤害类型**；它本身是「重击·爱弥斯·二段蓄力」⇒ **施放类型 = 重击**。数据侧 `castTypes:["重击"] / type:"共鸣解放"` 与原文**逐条一致** ⇒ **不改数据**（派单口径「原文确实如此就不改」）。**挤掉它的是派生口径**「7 种伤害类型各取倍率最高一条」（共鸣解放这一类 r31 1789.29 ＞ r21 1004.02 ＞ e11 357.95 ＞ e01 357.90 ＞ **z02 232**），**引擎里没有压制规则**；本批只把 `baseline-gen.mjs` 的 `DERIVE_LOCKS["爱弥斯"]` 注释改口 + 98 号 §20 写清「为什么 C1 覆盖不到它」。C1 落点实测：引擎级 c3 **5,486.210313781239 → 10,031.581581140827**、卡级 `case/爱弥斯/z02` **12,287.699 → 27,841.749**（c6 38,978.449）。
· **卡侧**：补 2 张**轴卡** `rotation/秧秧·玄翎@c0.c1`（10,610）／`@c1.c1`（50,438），全 **pending**、manifest `relock.oldValues` 逐项留痕。★ 为什么不用 `case` 单技能卡：append 只在 `runSimulation` 里触发，实测 `case/秧秧·玄翎/e01` 链 0/1 **同值 2,864.982** ⇒ 单技能卡**表达不了 append**（卡型边界，已登记）。卡数 **1,000 → 1,002**。
· **★ 验收（全实跑，原文 `.jxai\tmp\v453\`）**：等价三层 —— ① fp **exit 0／命中 2935 行／差 0**（奥古斯塔 3 行照打；★ 诚实说明：**指纹看不见本批改动** —— `秧秧·玄翎` 不在 `migrate-fingerprint.mjs` 的 `AXES` 里，`grep 秧秧` = 0 命中）② `baseline-run` **1002/1002**（权威 0／未核 0／exempt 1；面板 60／单技能 293／对比 137／注入 288／输出轴 221／预设方案 2）＋闸1/1b/1c ✓＋**闸2 17/17**，exit 0，用时 **2,639~2,831 ms** ③ 两条基线 **1,091,342.4458043193／2,481,430.8704660772 逐位不动**（C5 实测 `实际 1091342` / `实际 2481431`）。`test-engine` **469 → 471 两档**（完全访问档＋命令沙箱档均 `全部通过 (471 项)` exit 0；沙箱档 C454 的 CLI 子判据按既有口径「EPERM → 跳过 ≠ 通过」，函数级三条拒绝路径照旧硬判）。`schema-check` **H=0、W S3 73／S4 1／S5 0 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` **exit 0**｜`domtest` **9/9 PASS**。
· **反向自证 4 次判红 / 4 次逐位还原**（原文 `rev1-te.txt`／`rev4-bl.txt`／`rev2-te.txt`／`rev3-bl.txt`）：①摘 `chainMin: 1` → test-engine **失败 2 项/471**（C188/C470）②同上 → `baseline-run` **1001/1002**：`rotation/秧秧·玄翎@c0.c1` 期望 10,610 实际 **50,438**（+39,828／+375.38%）、命中 3→5 ③html `_moChain >= 2` → `>= 9` → test-engine **失败 3 项/471**（C72/C338/C471）④新卡 `expect.cum` 10610→10611 → 1001/1002。还原证据：`data\机制-状态.js sha256 5dfdd7d739849d9e…`（497,611 B／CRLF 5,995）｜`鸣潮伤害模拟器.html sha256 ad211595…`（926,728 B／CRLF 0）｜卡 `48b506d9…`。
· **纪律 D201~D203**（26 号 **§4.56**；写入前实测 `§4.56`／`D201`／`D202`／`D203` 全库 0 命中，`D200` 只在 §4.55 的避让说明里被点名为"0 命中"，避让两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D201**「数值接了 ≠ 条件也接了」，且**测试不能把缺陷接成期望值**（链号要写进断言体，不能名字写 N、体里跑 0）｜**D202** 先查清「是谁把它压掉」再决定改不改数据（`施放类型 ≠ 伤害类型`；"被压制"必须点名压制方是引擎规则还是派生启发式）｜**D203**「缺入口」不是「缺数值」（不开近似开关、不填猜测值，报派单方并登记）＋**反向自证的"改坏窗口"会污染并行验收**（第一次派出的沙箱档因此拿到改坏态、已作废；重跑单里写死「先 grep `chainMin: 1` 自证现场，否则拒绝起跑」）。
· **登记不改**：莫宁 C2 后半条（缺引擎入口）／秧秧·玄翎 C2【戛剑棹歌而远】「贯珠」半条（337.98% 玄翎之影·贯珠 0 条目，缺「脱离战斗」原语）／`seedWhy` 是 4 张卡共用的硬编码模板（印着「漂湮 C5 需要处于暗涌」，对爱弥斯 z02 是错口径）／`case` 单技能卡表达不了 append（卡型边界）／D190 与 `core.restore()` 复原不了 `autoConfig` 角色（派单明写本批不修）。
· 报告 `_work\v453-机制接入M1.md`；备份 `_backup\v453-机制接入M1\pre\`；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑未改、`_export\`／`_build\`／`C:\002START\jx-assistant*` 不碰。
- 2026-11-22 **v452 · E2：补基准卡第二小批（剩余 5 人：莫宁／爱弥斯／陆·赫斯／西格莉卡／炽霞）—— 只动 `_scripts\*` 与卡文件，引擎计算段 / `data\` 一字未动**
· **派生层不重造**（E1 已建）：本批只 `--chars=` 点名 5 人；开工/收工三次启动**反向差集都是空**，收工 **`仍未出卡 0`** ⇒ **60/60 角色全部有卡**（v444 的 9 人零卡名单到此收口）。
· **出了 83 张卡（917 → 1,000）**：莫宁 19（面板 1／单技能 **7**／注入 5／轴 **6**）｜爱弥斯 14（1/**4**/5/4）｜陆·赫斯 16（1/4/5/**6**）｜西格莉卡 18（1/**6**/5/**6**）｜炽霞 16（1/5/5/**5**）。**0 文件名冲突、0 id 冲突**（全库 999 个 id 唯一）、**0 重锁**。派生层新增**六个「人工定档」字段**：`cases`（追加单技能卡，不进输出轴）／`zeroCases`／`zeroWhy`（expectZero 的依据）／`note`／`unitSkill`（注入基质覆盖）／`rotationExtra`（人工定档轴，与 echoPath 卡共存）。
· **莫宁 `z21` = `expectZero`（不是 `seed:{res:100}`）**：数据侧 `if:!res.wide` 直接 block「基准模式下无法施放重击·反演」，而 `wide` 只有 `变1`/`z11` 能开；**三种 seed 实测全 0**（`res:100` / `pre:100` / 两者一起）。查实根因：**轴行 `res` 是 `resLayers`（给 `DATA_MODS` 用），不是角色资源** ⇒ 选 `expectZero` ＋ 卡上 `zeroWhy` 写依据，并另出 `rotation/莫宁@c0.rev`（`变1→a11→z21` 前置列 100）把 **258.46% 真算一次**（z21 4,103.481、整轴 6,957）；`z11`（位势转换）用 `seed:{pre:100}` 补回（2,272.902）—— **没有为了绿而删技能**。
· **「锁在 0 档」实测分开写**：**真半个** = 陆·赫斯（`res≥300` → `e31` 18,356→38,548 ＋110%）与西格莉卡（`dl≥30` → `e11` 26,914→49,546 ＋84%），各补 2 张**档位轴**；**爱弥斯是「没卡碰得到 C1」而不是被 0 档压低**（C1 只挂 `z01/z02/z11/z12`，而她唯一带 C1 的伤害技能 `z02` 声明成「共鸣解放」被 r31 压掉）⇒ 补 `case/爱弥斯/z02`（`seed:{res:1}`，c3 12,288→27,842、+126.58%）。仍不覆盖：延1 模态 buff／震谐轨迹追加段／同步率-共鸣率；陆·赫斯日髓获取链与终局之释义；西格莉卡符文/句点；莫宁谐振场-治疗。
· **注入卡的一个坑（先查再改）**：`unit/莫宁/r11/crit+0.1` 实测 1.089128 ≠ 公式 1.048780 —— `r11` 的 `erConv` 把该击 `critExp` 抬到 1.761958，而公式基数取空面板 1.025 ⇒ 换基质技能 `e21`（逐位吻合 1.048780488/1.009756098），**不放宽公式容差**（**D198**）；`r11` 仍由 `rotation/莫宁@*` 守。
· **配装通路再 2 张**：`rotation/莫宁@c0.echoPath`（**手写行** `mo`/`yinshi`，29,891 vs 官方同轴 21,837）＋ `rotation/炽霞@c0.echoPath`（**SET_BY_ELEM** 热熔→`bbfs`，18,789 vs 110,931）。**两条通路各改一次都判红**：手写行 4★ 主词条一改 → 「配装通路 5 槽 …4★暴击率 → 4★暴击伤害」＋整轴 29,891→28,241（−5.52%）；`SET_BY_ELEM` 热熔 `bbfs`→`rslg` → **只有**「配装通路套装 bbfs → rslg」一条、**没有任何整轴累计差异**（两个都是热熔 2 件套）⇒ **数字一位没变、靠点名比抓到**（D194 的正例）。两次都逐位还原（`sha256 47449a29…`／`ad211595…`，CRLF 0）。
· **★ 验收（全实跑，原文 `.jxai\tmp\v452\`）**：等价三层 —— `migrate-fingerprint` **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打「有意差异」）｜`baseline-run` **1000/1000**（权威 0／未核 0／exempt 1；面板 60／单技能 293／对比 137／注入 289／输出轴 219／预设方案 2）＋闸1/1b/1c ✓＋**闸2 17/17**｜两条基线 **1,091,342.4458043193（71 命中）／2,481,430.8704660772（67 命中）逐位不动**。`test-engine` **468 → 469 两档**（+**C469** 补卡档位与 expectZero 依据，带四条反向自证：z21 三 seed 全 0／z11 seed 0→2,272.902／反演档摘前置列 6,957→2,854／z02 摘 seed 27,841.749→12,287.699／陆·赫斯摘 res 93,964→44,745／西格莉卡摘 dl 100,535→69,637）。`baseline-run` 用时 **2,561 → 2,609~2,670 ms（+1.9~4.3%）**。**新卡反向自证**：`case/西格莉卡/q21` c1 ×1.01 → 999/1000 exit 1；`rotation/陆·赫斯@c3` `cum+1` → 999/1000 exit 1；还原 → 1,000/1,000 exit 0。
· **登记不改**：`seed:{res:N}` 只到 `resLayers`（要当角色资源得补 `initFromAxis` = 改机制数据）｜相里要 延1 的 `expectZero` 无依据（`zeroWhy` 只给新卡）｜`ChainNote` 对 expectZero 仍说「链不敏感」｜爱弥斯 `z02/z12` 声明类型是「共鸣解放」（改类型会动 `detectedMainType` 与一堆老卡）｜`core.restore()` 复原不了 `autoConfig` 角色（D190 同源）｜西格莉卡 `dl=20` 低档比值 1.227 而非 1.3（口径待核，本批只用 ≥30 档）。
· **提交 `583e6b8`**（父 `f134f06`，40 files / +13,016 / −2,359）｜报告 `_work\v452-补卡E2.md`｜备份 `_backup\v452-补卡E2\pre\`（55 卡 ＋ 194 轴 ＋ manifest ＋ HEAD 版 4 脚本，254 件）｜**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑、`_export\`／`_build\`／`C:\002START\jx-assistant*` 不碰。
- 2026-11-22 **v451 · E1：给零卡角色补基准卡（第一小批 4 人：琳奈／绯雪／洛瑟菈／秧秧·玄翎）—— 只动 `_scripts\*` 与卡文件，引擎计算段 / `data\` 一字未动**
· **名单改成从 `DATA_CHAR_DB` 派生**（硬要求）：`ROLES`（51 个人工条目）保留，新增派生层 —— 权威源（`DATA_CHAR_DB`，**数组**，取 `c.k`）− 已有卡文件 − 手写条目 = 待补角色；**双向差集每次启动都核**，反向（有卡但权威源里没有 = 卡名写错）非空即 `exit 1` 点名。开工实测差集正好是 v444 那 9 人、反向为空；收工 = 已有卡 55、仍缺 5（炽霞/爱弥斯/莫宁/西格莉卡/陆·赫斯 —— 留下一小批）。★ 第一次 `--chars=琳奈` 就被「`Object.keys(DATA_CHAR_DB)` 拿到下标」拦住（51 个假反向报警）⇒ **D192**。
· **出了 55 张卡（862 → 917）**：琳奈 14（面板 1／单技能 4／注入 5／轴 4）｜绯雪 13（1/3/5/4）｜洛瑟菈 14（1/3/5/4 ＋1 张配装通路轴）｜秧秧·玄翎 14（1/3/5/4 ＋1 张配装通路轴）。派生口径 = 7 种伤害类型各取「倍率最高且 0/3/6 链都算得出正伤害」的一条（**0 伤害技能跳过顺延**，为下一批的莫宁 `z21` 铺路）、注入卡 5 增伤区、输出轴 = 上述技能串成的最短轴 × 链 0/1/3/6、**comp 0 张**（轴要人设计）。**一律 `pending`**（`machineVerified` 兜住，本批没给、也给不了任何新卡 `verified`）。**0 文件名冲突、0 id 冲突**（全库 916 个 id 唯一）、**0 重锁**。
· **洛瑟菈 `spec.mode` 显式写「霜渐」（硬要求）**：实测 `霜渐` 与「未指定」同值，换 `声骸` → `e21` **30,832.301 → 28,315.379（−8.15%）**、整轴 82,564 → 77,623；顺带 **琳奈** 显式 `mode:"震谐"`（两档同值、写死不改数字）。
· **配装通路覆盖（v447 遗留的「卡看不见那条通路」）**：先只读量化（4 人都是 `autoConfig` 空壳 → `buildDefaultEchoConfig`：`SET_BY_ELEM` 套装 ＋ 默认 5 槽 ＋ **刻意不预设专武**；面板 atkPct 0.36 vs 0.835、crit 0~0.243 vs 0.892，整轴比毕业档低 **−55.48%/−81.03%/−83.73%/−84.36%**；闸1 过、可重复、零冲突零重锁）⇒ **两张卡**：`rotation/洛瑟菈@c0.echoPath`（13,434）、`rotation/秧秧·玄翎@c0.echoPath`（21,161），与各自官方 spec 同轴卡（82,564／135,263）成对。**形态 = 每次现读**（`core.useEchoConfig`：从 `__BL_SNAP` 取 → 剥 `autoConfig` → 先 `delete` 再写；因为 `ECHO_CONFIG` 是 `DATA_ECHO_CONFIG` 的 Proxy 且 `set` 陷阱会把 auto 壳的写回**静默吞掉**），卡带 `panels[].specFrom:"echoConfig"` ＋ `specAtGen`，`cmpRotation` 另比**套装/武器/5 槽**并点名差异（**D194**）。**两条通路各改一次都判红**：配装源表塞一行手写配装（改武器+4★）→ 整轴 21,161 → 48,802（+130.62%）；`SET_BY_ELEM` 湮灭 `mlhy`→`yongzhu` → 点名报「配装通路套装 mlhy → yongzhu」（**这一例数字不变**，靠的正是点名比）→ 两次都逐位还原（`sha256 47449a29…`、`ad211595…`）。
· **★ 验收（全实跑，原文 `.jxai\tmp\v451\`）**：等价三层 —— `migrate-fingerprint` **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）｜`baseline-run` **917/917**（权威 0／未核 0／exempt 1；面板 55／单技能 267／对比 137／注入 264／输出轴 192／预设方案 2）＋闸1 ✓＋闸1b ✓ 三处逐字＋闸1c ✓ 140＋**闸2 17/17**｜两条基线 **1,091,342.4458043193／2,481,430.8704660772 逐位不动**。`test-engine` **467 → 468**（+**C468** 配装通路卡覆盖与非空自证，带三条反向自证；★ 期间踩到 **D195**：文案里的 `cards/*.json` 写进了模板字符串，C454 的「剥注释」扫描把 `/*` 当注释开头一路吃到下一个 `*/`，把 `machineVerified(` 一并删掉 → C454 假红，改文案即复绿）；`schema-check` **H=0、W S3 73／S4 1／S5 0 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` 0｜`domtest` **9/9 PASS**｜`baseline-run` 用时 **2,268 → 2,561 ms（+12.9%）**。
· **新卡反向自证**：`case/琳奈/e21` 行总额 ×1.01 → **915/917、exit 1**；`rotation/秧秧·玄翎@c3` `cum +1` → 同上；两处改回 → **917/917、exit 0**。
· **纪律 D192~D195**（26 号 **§4.54**，写入前实测最大节号 §4.53／D191，四个新号与 §4.54 全库 0 命中，避让两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D192** 名单从权威表键集合派生 + 双向核差集，先看清表是数组还是对象｜**D193** 机器能派生卡型、派生不了档位（模态/资源档/0 伤害怎么写要人定成表）｜**D194** 「覆盖一条通路」= 每次现读，且数字可能巧合相同时必须另比配置本身并点名｜**D195** 源码闸的剥注释是启发式的，**代码行（含模板串）里别出现 `/*`**。
· **登记不改**：`core.restore()` 复原不了 `autoConfig` 角色（Proxy 的「auto 壳不许覆盖真面板」守卫，与 v450 的 **D190** 同源）；实测**不影响任何数字**（917/917 全绿、两条基线逐位不动），属另一批。
· **提交 `29bedf5`**（父 `dc4bf6e`，91 files / +12,293 / −6,828）。报告 `_work\v451-补卡E1.md`；备份 `_backup\v451-补卡E1\pre\`（51 卡＋176 轴＋manifest＋HEAD 版 4 脚本，232 件）；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑、`_export\`／`_build\`／`C:\002START\jx-assistant*` 不碰。

- 2026-11-22 **v450 · W2：饼图 `renderPies`「输入判等复用」（承接 v437 的 D167 下一格）—— 纯 UI/渲染层，引擎计算段 / `data\` 一字未动**
· **为什么做（v437 的诚实结论，不是猜）**：v437 给累计曲线上了判等后曲线段 **20.4/33.0 → 0.4/1.3ms**、`setOption` 1→0、尺寸读取 2→0 次，但**端到端只兑现 −7.4/−2.1ms** —— 强制同步重排的账不会消失，只会跟着「这一帧下一个读几何的人」搬家，接账的正是 `renderPies`（3.6→9.0 ／ 3.4→15.9ms）。v437 把它登记为下一格、当时没越界做。
· **先量化（探针只加刻度不改尺子，v33 → v34）**：`battery/trace/reg3/cumBattery` 一字未动，新增 ① 三张饼各自 `setOption` 进汇总投影（`summary.pie`）② **`getComputedStyle` 插桩**（v437 的盲点：饼图那笔账曾记成 0 次读取）③ `PERF.pieBattery({N:9})` 一条命令跑 **67/268 行 × same/changed 四档 + 同轴天花板**（每档自带基线门，67 行 → KPI 2,481,431），另加 `pieCeil`（整段跳过）/`pieFlush`（重画前结清布局）。**改前基线全部自己实测**（真浏览器 Edge + `file://` + 本地 echarts，N=9 中位数）：same 档 `renderPies` **9.5 / 16.5ms**、三张饼 `setOption` 各 1 次、其中 `chartType` 独占 **7.4 / 14.3ms**（这一帧第一个碰布局的图）；changed 档 3.5 / 4.1ms。**归因**：`renderPies` 里只记到 3 次尺寸读取（0ms），`getComputedStyle` 也插桩后仍 0ms ⇒ 贵的不在我们读几何，是 ECharts 重建 + 提交这一帧欠的布局（`pieFlush`：饼图段 10.8→4.1ms，但那 16.8ms 记到 flush 头上）。**天花板**：`renderPies` → noop，same 档端到端 **42.6→38.0（67 行）／98.7→87.1（268 行）**= 这一格真实价值 **4.6 / 11.6ms**（段内 ms 是账面、不是收益，D167）。
· **改法（判等同源，不造第二套）**：复用 v437 的 `fnvFeed` + 「计数 + 32 位哈希」——`pieSigOf(ag)` 喂 **三张饼的键序 + 取整后的上屏值 + 三份 `*Detail`（弹窗逐技能行 name/sid/chr/dmg/n）**；命中就**整段跳过**（不组数据、不拼 option、不 setOption、不重绑点击）；签名只做算术、**绝不读几何**；`echarts.init` 新建/重建即 `PieReuse.sig=`；点击弹窗改读**活引用** `PIE_LIVE`（与 v437 把 tooltip formatter 提到外层同源）。`ag.total/effTotal/zanPct` 不进签名（饼图不读它们）。
· **改后实测（同一把尺）**：same 档饼图段 **9.5→0.1 ／ 16.5→0.1ms**、三张饼 `setOption` **3→0 次**、`recalc` **20.7→11.2 ／ 46.4→29.5**、端到端 **44.7→42.6 ／ 95.1→86.1**（clean 51.4→39.6 ／ 94.2→89.5）。**已到天花板**（39.6~42.6 vs 38.0；86.1~89.5 vs 87.1）。**这一格为什么这次真省到钱**：`recalc` 里 `renderPies` 之后只剩 `renderHarmPanel` 与 `saveState`、都不读尺寸 ⇒ 饼图是这一帧**最后一个**读几何的人，跳过它这一帧就没人替浏览器结布局账（v437 是「账搬到下一个读点」，本批是「最后一个读点搬不动了」）；侧证 = 改后 `pieFlush` 再也换不来东西（43.4 vs 43.3）。changed 档**不劣化**（3 轮中位数 56.1→57.4 ／ 126.1→122.5，饼图段 3.5~4.7 与改前重合）。
· **等价性（同新鲜度）**：`PERF.trace()` 23 步 UX 动作**逐字段全等**（原始/归一化 FNV、`LAST_RES.cum` 原始浮点、行数/DOM 行数/hits/patch 模式，差异 **0**；起点 `6b4353bb/5c3efb7f/2481430.8704660772`、终点 `524b336c/01be361c/2427266.205279701`）；`PERF.reg3()` 三项点名验 **0 处差异**（`domFp 0a0df30c` 两侧相同）：近似就地勾选→焦点留在原勾选框+改回逐位还原、轴级输入三件套即时重算+存档落值 `AXISIN/TARGET` 逐字、`[进战]` 伪技能行 hits **67→66** 不新增真命中。★ 记一条测量陷阱：把 reg3 放在 trace **之后同一页面**跑时，A/B 的「焦点落在哪个控件」会出现 8 个字段差异（domFp 与结果/KPI 全同），实测该状态 202 个行内勾选框 **96 个已脱离文档**、`focus()` 成功 0 次，且同代码连跑两次结果会翻 ⇒ 探针已知假阴性（D160 坑②），不是行为差异。
· **存档兼容**：`SAVE_VER` **仍为 2**（档内字段 `v`）。双向逐位 —— 改前脏档（canon `1b74b51d`/28,141 B/KPI `2377810.225001978`/`resFnv 5cb70221`）改后打开**逐位相同**、存回 canon 与字节数一字不变；反向（`3c47bcf`/28,249 B/`2368608.7484700377`）改前打开亦逐位相同。
· **测试**：`test-engine` **464 → 467**（+**C465** 判等命中不重画（反向自证：签名换恒等 → 改数据也不重画被抓）／+**C466** 签名覆盖全部上屏输入（反向：只看饼面的简化签名对 7 类明细改动全瞎）／+**C467** 复用产物 == 清缓存全量重画 == 独立 `want()` 三方逐位）。★ **登记（不改）**：C465/C467 的起点 KPI 在本套序列里是 **2,469,786**（= 2,481,431 − 11,645），**用改前那版 test-engine 在同位置复现同一数字** ⇒ 既有残留（怀疑 `ECHO_CONFIG` 是 Proxy → 直改 `DATA_ECHO_CONFIG` 本体），非本批引入；本批已复位 `FEATURES.approx` / `AxisIn` / `PLANS`（按启动路径重建）仍差 11,645，故新断言只守「改回 == 起点」+ `plan_jin` == 1,091,342，绝对基线交给上游 C5/C442/C450/C453。
· **★ 验收（全实跑，原文 `.jxai\tmp\v450\`）**：等价三层 —— `migrate-fingerprint` **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）｜`baseline-run` **862/862**（权威 0／未核 0／exempt 1）＋闸1 ✓＋闸1b ✓ 三处逐字＋闸1c ✓ 140＋**闸2 17/17**｜两条基线 **1,091,342.4458043193／2,481,430.8704660772 逐位不动**（C5/C442/C453 三处 + 真浏览器基线门）。`test-engine` **467 项两档**（完全访问 `全部通过 (467 项)` exit 0；沙箱档同项数，C454 CLI 按既有口径跳过）；`schema-check` **H=0、W S3 73／S4 1 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` **✓ 清零**｜`domtest` **9/9 PASS**。
· **纪律 D188~D191**（26 号台账 **§4.53**，写入前实测 `D188/D189/D190/D191/§4.53` 全库 0 命中，避让历史两个 §4.36／两个 §4.37 与 D146~D148 空号）：**D188** 动性能格子前先量「整段跳过」的天花板、改完必须落回天花板附近，到顶就照实说｜**D189** 判等签名喂「这张图上屏的内容」，画面取整口径与点击后的 raw 明细要分开处理（键序也是上屏内容）｜**D190** 尾部断言必须自复位上游残留、只守相对还原，残留如实登记｜**D191** 改大文件必须保原行尾（本次 python 文本模式把 LF 转 CRLF → 整文件 diff，并让 C452 的「注释剥离」判据假红：JS 的 `.` 不匹配 `\r`）。
· **提交 `c371316`**（父 `9ad9275`，7 files / +652 / −15）。**两档 test-engine 实跑**：完全访问档 `全部通过 (467 项)` exit 0；**命令沙箱 `workspace-write`（子会话 `c9e924133acd041d95`）`全部通过 (467 项)` exit 0**，C454 正文「CLI 子判据＝跳过（环境不支持，起不到子进程：EPERM spawnSync …node.exe）」而函数级三条拒绝路径照旧硬判（沙箱档证据：`BUILTIN\Administrators` 与 `S-1-5-114` 都是 `Group used for deny only`）。★ 子会话**第一次**跑唯一红项 = C452「`OFFICIAL_CHAR_PANEL` 运行时读者 1 处」，正是本批 LF→CRLF 改写窗口造成的假红（D191 的独立复现）；文件落定后重跑全绿 ⇒ **验收要挑没人改 `.html` 的时机**。
· 报告 `_work\v450-饼图判等复用.md`；原始读数 `_work\v450-pie-battery-pre.json` / `-post.json` / `v450-等价与存档.json`；备份 `_backup\v450-饼图判等\pre\`（5 件）＋`post\`；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑、`_export\`／`_build\`／`C:\002START\jx-assistant*` 不碰。

- 2026-11-22 **v449 · 武器 `trig`「施放 X」判据最小修（4 条）—— 数字助理 20:29 派单 W1，依据 `机制交流\111-武器trig施放判据影响面.md`**
· **问题形状（111 号只读盘点，本批复核）**：`trig` 一个字段混装两套原文句式 —— 60 条类型词条目里原文写「**施放** X 时/后」**51 条**、写「**造成** X 伤害时/后」**8 条**、一句话两套 **1 条**；判据是 `_evTypes = 伤害类型 ∪ 施放类型` ⇒ 那 4 条原文是施放口径的条目在靠**伤害类型**白喂窗口。**全局改是错的**（陆·赫斯【白昼之脊】−9.901%），所以只做最小修。
· **改了什么**：`data\武器-数据.js` 给 4 把武器 × **5 个精炼阶**（共 **20 处**）的施放口径 eff 加 `"trigKind":"cast"`（文件 107,781→108,141 B，其余字节不动）｜`鸣潮伤害模拟器.html`：`weaponResoBuffs()` 3 行（`_castOnly` 判定 / 合并时取更严 / **只给标记条目挂 `castOnly` 键**）＋`Engine.Buff.isActive` 的 **`_evTypes` 那 1 行**加三元分支（`b.castOnly ? (_castTypes||[]).slice() : 并集`，**判据同源**、`:3073` 回落原样保留）⇒ **其余 56 条逐字不变**｜`_scripts\test-engine.mjs`（+C463/+C464、改写 C431 反向自证口径）｜`_scripts\baseline-gen.mjs` + `_scripts\baseline\*`（3 角色 13 张卡 relock pending + 1 张对比卡人工区间改口）。
· **4 条逐条量化（pre/post 两套 `vm` 沙箱同轴对拍）**：相里要【诸方玄枢】4 张 rotation **−2.048%/−1.923%/−1.645%/−1.086%**（每张**只有 1 行变**：`t=4.0s e11 应刃`，整轴 Δ = 该行 Δ）｜漂泊者-气动【血誓盟约】4 张 rotation **−0.643%/−0.643%/−0.641%/−0.549%**（只有 `t=1.6s 空11` 变）｜漂泊者-衍射【千古洑流】`case/a11` **−283.835（−4.86%）**、4 张 rotation **0**（预设轴 `e11/e12` 已把 2 层叠满）｜卡提希娅【不屈命定之冠】**0.000**（该条另带 `onlyCastTypes:["变奏","普攻"]`：旧态「触发按伤害类型 / 生效按施放类型」的矛盾消掉，生效面没变）。
· **不该改的逐位不变**：8 条「造成 X 伤害」口径全走 `castOnly` 默认 false 的并集支路 —— 陆·赫斯 `a21` **3,825.551** / `r1` **24,782.936**（与 111 号记录值一字不差）、釉瑚 `e11→a1` 整轴 **17,027.226 不变**。
· **卡级**：pending 漂移 **13 条**（权威 verified 漂移 **0**）全部来自这 3 个角色 → 全部 `--chars=… --relock=pending --reason=…`，`manifest.relock.oldValues` 逐文件记 from→to。**唯一改口的人工区间** = `comp/相里要/e21/afterR1`：旧 `[1.58,1.68]`（×1.63）是**两侧都白拿武器加成**时期标的 → 修后只有吃侧拿那 48% ⇒ 对照组 41,370.304→30,459.455、比值 **×2.213881 = 1.63 × 1.35827**，新区间按旧口径 ±3% 取 **[2.15, 2.28]** 并注明乘法关系；⚠ 诚实登记：该卡「隔离」语义变弱（C3 与武器解放增伤共用触发点 `r1`，无法只用轴分开；纯窗口到期由 `e01/afterR1Expired` 精确 ×1 守）。**没改基线常量、没拿重锁掩盖**。
· **反向自证四道**：①数据侧摘掉 20 条 `trigKind` → 4 条「不该吃」全部变回吃、还原回新行为｜②引擎侧摘掉 buff 的 `castOnly` → 变回吃｜③C464 的对照法（把伤害口径 eff 临时摘掉 → 轴伤害变、摘回回原位：陆·赫斯 3,021.937→2,518.280→3,021.937；釉瑚 2,503.071→2,475.114→2,503.071）｜④源码级：`_evTypes` 定义 1 处、三元形状 1 处、`_castOnly` 出处 1 处、挂键处 1 处。
· **★ 验收（全实跑，原文 `.jxai\tmp\v449\`）**：等价三层 —— fp **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）｜`baseline-run` **862/862**（权威漂移 0／未核 0／exempt 1）＋闸1/1b/1c ✓＋**闸2 17/17**｜两条基线 **1,091,342.4458043193（71 行）／2,481,430.8704660772（67 行）逐位不动**，且**逐行 0 差异、每行 `wp:*` buff 清单 0 差异**（复现 111 号 §5）。`test-engine` **462→464 两档均 `全部通过 (464 项)` exit 0**（完全访问档＋子会话沙箱档；沙箱档 C454 的 CLI 子判据按既有口径 EPERM 跳过，正文原文见报告 §5）；`schema-check` H=0、**W S3 73／S4 1 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` 0｜`domtest` **9/9 PASS**。
· **只登记不改（111 号 §6.3 的 5 条既有偏差，已落 98 号 §19；`DATA_APPROX` +0/−0 仍 29 项）**：① 不屈命定之冠「15 秒」窗口丢失被当常驻 ② `trigToTypes` 丢掉全部限定词（`·缥缈无相`／`【岁蕴】`／`(生命>60%)`…）③ 同签名不同触发词被合并（时和岁稔两窗变一窗）④ 焰痕「造成重击伤害延长 4 秒」未建模（`buff[].extend` 现成可做）⑤ `DATA_WEAPON_DB2` 84 把死数据与主库分家。另登记一条展示层口径（UI `_manualTrigMatch()` 仍按并集列候选，不影响 KPI）。
· **纪律**：26 号 **§4.52 / D185~D187**（写入前实测 `D185`/`D186`/`D187`/`§4.52` 全库 0 命中；避让历史两个 §4.36／两个 §4.37 与 D146~D148 空号）。D185 一字段混装两套句式 → 条目级声明 + 判据默认旧口径，禁全局一刀切（声明要覆盖全部档位）｜D186 预测 0 差异的条目也要查清为什么是 0（找出第二条判据、反向对照落在会变的同类上）｜D187 人工区间被旧口径污染时，改口证据链要能从两个数的乘法关系自算，且要写明隔离语义变弱与谁还在守。报告 `_work\v449-武器trig最小修.md`；备份 `_backup\v449-武器trig最小修\pre\`（html／武器-数据／test-engine／manifest／baseline 全量 236 件）；**提交 `40b79ed`**（父 `b74c0c3`，23 files / +2,038 / −407）；**111 号随本批入库**；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑、`_export\` 不碰。

- 2026-11-22 **v448 · C 批收口 + 引擎「武器 `skilldeep` 越界给队友」修复（数字助理 19:45 派单；两批合成一次提交）**
· **两件事**：① **数据侧（上一会话已做、本批一并验收提交）**：`data\角色-面板.js` 4 处 `wt` 迅刀→佩枪（丽贝卡/炽霞/秋水/露西，专武白值 0 → 500/587/587/587）＋ 39 张卡 relock。② **引擎侧（本批）**：`Engine.Damage.hit` 里 `deepMult` 的 `skilldeep` 是**第二遍补算循环**（主循环 `case "skilldeep"` 累加的变量**全函数没有读者** → 「主循环有过滤」对 `deepMult` 完全无效），而这遍**漏了 owner/team 归属过滤** → 任何角色武器的技能加深越界加给**全队**。实证：露西专武「蜃影」`skilldeep`（重击 +0.30，self）加到队友赞妮 → z13 `deepMult` 1.5→1.8、`comp/露西~赞妮/z13/c3NoHack` 比值 ×1→×1.2。
· **修法（D156 同源）**：抽出唯一出处 `const ownHit = b => !(b.owner && !b.team && !chrSame(b.owner, chr));`，**主循环 + `skilldeep` 补算 + `vuln` 补算三处共用**（`vuln` 是同族补算循环；A/B 实测对 862 卡**除时间戳外逐行相同** = 0 数字影响）。源码级断言：`ownHit(b)` 3 处、旧内联写法 0 处。
· **影响半径 7 把武器 / 8 条路径（探针走真实模拟轴，修前/修后各一次）**：蜃影 1.80→1.50（−0.30）｜光影双生 1.74→1.50、1.24→1.00（−0.24×2）｜玉阙玄华 1.36→1.00（−0.36）｜天之苍苍 1.86→1.50（−0.36）｜白昼之脊 1.20→1.00（−0.20）｜昭日译注 1.32→1.00（−0.32）｜钢影拳-21丁型 1.50→1.00（−0.50）。**owner 自己的行修前/修后逐位相同（8 组全 True）→ 掉数字 = 撤销越界加成，不是削弱**。
· **卡级影响 = 3 张，且回到 HEAD**：859/862 → 重锁 `c3NoHack` 65,839.100→**54,865.916（×1）**、`c4Hack` 71,047.889→**59,206.574**（两张**逐位等于 wt 修正前的 HEAD 值**）、`withMate-c4` 68,679.626→**59,206.574**。**两条预设基线一位不动（1,091,342／2,481,431）**——两条预设队装的 6 把武器没有一把带 `skilldeep`。
· **人工区间在缺陷态标定 → 与数值同批改口（D183）**：`withMate-c4` 原 `expectRange [1.22,1.28]`、note 写「×1.2518」= **C4 的 ×1.079114 × 越界的 ×1.16**（deepMult 1.5→1.74）；修后纯 C4 = `(2.528+0.20)/2.528 = 1.079114`（`dmgMult` 2.528→2.728、两侧 `deepMult` 1.5）→ 区间改 **[1.06,1.10]**、note 写明旧值是缺陷态标定与乘法关系。**没改基线常量、没拿重锁掩盖**。
· **反向自证两份**：(a) 摘掉 `skilldeep` 补算的过滤 → `baseline-run` **859/862**（`c3NoHack` **实际 ×1.200000**、`c4Hack`→71,047.889、`withMate-c4` ×1.251772）＋ `test-engine` **C462 红**（直调分支 1.0→1.37、**全库 1407 条技能扫出 178 处越界**）→ 还原复绿。(b) 新断言 **C462**（461→462）三分支：同一条 buff 非 team → 别人不吃（=1.0）／`team:true` → 照旧整队吃（1.37）／owner 自己 → 照旧吃（1.37），第一分支本身就是反向自证；另加真轴对拍（赞妮 z13 带/不带「蜃影」**54,865.91644659129 逐位相同**，露西自己的重击 1→1.3）。
· **★ 验收（全实跑，原文 `.jxai\tmp\v448\` ＋ `_backup\v448-武器错配与skilldeep过滤\evidence\` 22 件）**：等价三层 —— fp **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）｜`baseline-run` **862/862**（权威漂移 0／未核 0／exempt 1）＋闸1/1b/1c ✓＋**闸2 17/17**｜两条基线 **1,091,342／2,481,431** 一位不动；`test-engine` **461→462 两档均 `全部通过 (462 项)` exit 0**（完全访问档＋子会话的沙箱档，无 EPERM）；`schema-check` H=0、**W S3 73／S4 1 不新增**｜`audit-duplicates` ⑥⑦=（无）｜`audit-role-branches --strict` 0｜`domtest` **9/9 PASS**。
· **只登记不改（沿用）**：① 「静默回落」→ 建议 `schema-check` 加跨表硬错（`wpOf()` 的 `if (!w) return base` 让「weaponName 匹配不到」与「本来没武器」**不可区分**；60 角色里 31 个取到白值、29 个 `white=0` 且全部是无 `DEF_WN` 的默认态）；② `wt`↔武器类型契约：按同一句话的可执行口径重扫 **0 例**（**纠正上一会话报告 §1.1 的「有一批」**，该文没落清单，按实测走）。
· **不下判断**：7 把武器的 `skilldeep` 现状**全部 self**（无 `team`），本批按 self 语义修过滤，**不猜「蜃影是否本该 team:true」**（官方谐振原文缺失）；「7 把武器的 team 归属待官方原文核对」登记在 `_work\v448-skilldeep过滤.md` §9（拿到原文只需在数据侧加 `eff[i].team=1`，C462 的 team 分支已证明引擎侧不用再动）。
· **纪律**：26 号 **§4.51 / D182~D184**（编号实测全库 0 命中；避让历史两个 §4.36／两个 §4.37 与 D146~D148 空号）。D182 判据必须单一函数出口＋「第二遍循环」是漏写宿生｜D183 人工比值区间是判据的一部分、缺陷态标定必须与数值同批改口｜D184 「静默回落」是潜伏型缺陷宿主、跨表契约要判硬错。报告 `_work\v448-武器类型错配.md`（数据侧，§4/§6/§7/§8 已更新为收口态）＋ `_work\v448-skilldeep过滤.md`（引擎侧，两文互相引用）；备份 `_backup\v448-武器错配与skilldeep过滤\pre\head|worktree`＋`evidence\`（31 件）；**提交 `6996959`**（父 `a2d7093`，32 files / +5,988 / −4,457）；**不跑 pack、不出 zip、不做手机 UI**；`_vendor\domtest\` 只跑；未提交别人的未跟踪产物（`机制交流\111-…`、`_export\`）。

- 2026-11-22 **v447 · B 批「套装 id 双轨收敛（D03）+ 躺尸枚举单一来源（D06）」（数字助理 17:45 派单、18:07 批准选项 1＋落地前三道实测）—— 开工登记（先记再动代码）**
· **范围**：① D03：`data\方案-配装.js` 漂泊者-衍射 `set:"cjyd"`（孤儿 id，套装表真实 id 是 `yongzhu`）→ `yongzhu`；`data\增益-BUFFS.js` **删 `cjyd_p2`**（2件套走 `echoBonus()` 通用通道，v356 长路启航之星先例）、`cjyd_p5a/b` `fromSet→yongzhu` + `chr` 锁 `"漂泊者-衍射"`（赞妮同套装走 `zan_set5_elem/crit` 技能白名单触发，两条通路不合并、不互串）；html `SET_BY_ELEM` 衍射→`yongzhu`；引擎新增**只读迁移别名** `SET_ID_ALIAS={cjyd:"yongzhu"}`（`migrateEchoCfg` 顶部、slots 早退之前归一旧档；写回只产出 `yongzhu`）；`schema-check` 摘 cjyd 例外、`fromSet` 孤儿**升硬错误**。② D06：html 6 处手写枚举副本（CHAR_TAG/ROLE_LABEL/SUB_DEFAULT_TIER/SUB_FIX_ATK/ECHO_FIX_ATK/CFG_COLS）改直读 `window.DATA_*`（**改前实测 6/6 逐字等值含键序**，enum-eq.mjs）。③ 新断言 **C458~C461**（各带反向自证）。④ 顺手改正 26 号:12／25 号:20 两处旧「2928 行」横幅的**现状表述**（只改横幅标签为历史快照＋指向 MEMORY 最新条目，不动历史正文）。
· **落地前三道实测（ws2 副本做完才落地，原文 `.jxai\tmp\v447\`）**：① **错修反向自证**（只删 cjyd_p2、不做通用通道搬运）：baseline-run **861/862 红**（rotation/plan_zanfei KPI 2481431→2467416，−14015）、test-engine **7 项红**（C5/C396/C399/C410/C442/C447/C450，全 KPI 侧）、闸2 **17/17 全抓到**、C457 PASS → 网是活的；**边界（A 批守护面）**：buffIds 账本闸对 cjyd 类变化**结构性看不见**——862 卡面板全走官方套装 spec/set:null，没有一张卡穿着 cjyd，cjyd_p2 从未进过任何卡的 buffIds；所以正确 D2 修法卡零红（数字被通用通道恰好补偿、卡账本不变）。配装源表手写行＋SET_BY_ELEM 自动配置这条通路的账本变化只有指纹存档对比能看见。② **登记判据（逐行内容级，无行数阈值）**：fp 改前/改后存档 2529 行 = 2061 逐字相同 + **468 登记差**（buffIds 对称差**恰** {cjyd_p2}、buffs 名称差恰 {此间永驻之光2件套·衍射+10%}、dmg/mult/types/castTypes **逐字**相等、每轴累计 === 相等；涉及轴：爱弥斯 264/陆·赫斯 78/琳奈 56/露西 70）；4 反例（数字+1e-6／账本多一个 id／id 回潮名称仍差／mult+1e-9）全被拒。现有 `intentOk` 三条硬门槛表达不了内容级判据 (a) → **登记机制设计另文报派单方**（改 `_scripts` 属另一批，不硬塞）。③ **旧档兼容**：造含 `set:"cjyd"` 的 v2 旧档 → 带别名读档**自动映射 yongzhu**、KPI 一位不动（2481431）、写回存档 cjyd 出现 **0** 次；反向（摘别名）→ set 落回 cjyd、KPI **静默跌到 2407508（−73923）** → 结论：保留 cjyd 作只读别名（三选一里的最好档）。
· **硬约束**：等价三层一项不许少（指纹 exit 0／2935 行／差 0，奥古斯塔 3 行照打有意差异；862/862 零重锁；两条基线 **1,091,342／2,481,431** 一位不动）；test-engine 项数只增（457→461）**沙箱档与完全访问档各跑一次**；schema H=0 W 不新增（S3 73／S4 1）；⑥⑦=无；rb --strict 0；domtest 9/9。不跑 pack、不出 zip、不做手机 UI；不碰 `_vendor\domtest\`（只跑）／`_build\`／jx-assistant*。
· **编号避让**：26 号新节 **§4.50**（历史有两个 §4.36／两个 §4.37，避让）；新纪律 **D179~D181**（D146~D148 空号未动、D177/D178 已被 v446 用）。报告 `_work\v447-套装id双轨收敛与枚举单一来源-20261122.md`；备份 `_backup\v447-套装id与枚举单一来源\pre\`。
· **完工实测（真树全实跑，原文 `_backup\v447-套装id与枚举单一来源\evidence\` 49 件）**：等价三层 —— fp **exit 0／2935 行／差 0**（奥古斯塔 3 行照打：链0 第16行 ×1＋链3 第15/16行 ×2）｜baseline-run **862/862 零重锁零漂移**＋闸1 ✓（51 卡/174 轴/2 方案）＋闸1b ✓ 三处逐字＋闸1c ✓ 140=0+140＋**闸2 17/17**｜基线 **1,091,342／2,481,431 一位不动**（C5 打印＋C453 三方）。test-engine **457→461 全绿 exit 0，完全访问档与沙箱档均 `全部通过 (461 项)`**（沙箱档 C454 CLI EPERM 跳过原文在正文，子会话 e223a0f79361a8755b）。schema **H=0、W S3 73／S4 1 不新增**｜⑥⑦=（无）｜rb --strict ✓ 清零｜domtest **9/9 RESULT: PASS**。D2 落地 **13 处替换**（真树与 ws2 逐字节一致 5/5）；BUFFS **469→468**；plan 轴 67 击**伤害逐行 0 差**、账本光主 **25 行 cjyd_p2 出账**（probe5 三次重复稳定）；功能面三处修复（首位白名单 **0/0→1/5**、下拉「（无套装）」→「此间永驻之光」、echoBonus elem **0.72→0.82**）。**命名结论**：cjyd **不是第二套命名体系**（SET_BY_ELEM 另五键 bbfs/xlls/lyjs/xmzs/mlhy 全在套装表解析），是唯一孤儿 → 统一 yongzhu，**6 处活引用全收敛**；剩余 cjyd 字符串 = 只读别名（1，有意）＋账本 id 前缀 cjyd_p5a/b（2，有意保留，改名属另一批）＋守卫措辞/历史注释/卡 handConfig 快照（下次 gen 刷新）。**横幅**：26 号:12／25 号:20 只改现状标签为「时点快照（历史）＋指向 MEMORY」，历史正文与数字一字未动。**登记机制设计**（fp `--vs-archive`＋`--intent-diff` 内容级谓词，原型 pred-probe.mjs 已实跑＋4 反例）报告 §6 交派单方，属另一批。**观察登记（不动）**：光主手写 first4c「万囮牢·朽躯」不在 yongzhu 白名单（属配装内容选择、非 id 问题）；fp 无光主自身轴（plan 镜像＋C461 守）；`_inline.js`／`_plan_cfg.txt`／`_plan_dump.txt` 陈旧产物含 cjyd（无读者）。备份 pre\ 9 件 git HEAD 逐字节 faithful；不跑 pack、不出 zip、不做手机 UI。**提交 `59746f3`**（父 `392fb89`，9 files / +277 / −20；提交号由后续 docs 补记）。

- 2026-11-22 **v446 · A 批「基准卡守护面扩容」（数字助理 17:05 派单）—— 开工登记（先记再动代码）**
  · **范围（三件事，按依赖排序）**：① **启用 comp 卡逐段比对（v441 F6）**：改 `_scripts\baseline\comparators.mjs` 的 `cmpComp`，判据照 case 卡 `idx + eq3(dmg)`；v444 已实测 137/137 张卡都有 `targetParts`、逐张试闸 0 红、0 张需重锁；**禁止加「段和==总额」精确闸**（相里要那张两种舍入路径本身差 0.002）。② **同类「存而不比」字段一起转硬闸**（v444 实测全 0 红）：`panel.cdmTotal`(51)、`unit.base.dmg/dmgMult/deepMult`(243)、`rotation.hits[].idx`(174)、`plan.hitCount`(2)、`comp.soloHits`(137)；任何一类出红就停下报派单方。③ **卡记账本字段 `buffIds`（v445 结论：不存/不判/不记三不管 → 三处一起接）**：先量化 862 张卡体积涨幅再定形态；判据红线＝**登记差异≠消音**，账本变化要点名到「哪个角色、哪一行、进出哪些 buff」；反向自证＝人为加/减一个 id（数字不变）必须被抓到，在临时副本做。**`soloParts`（对照侧逐段）本批不做**（卡上无此字段，启用要重写 137 张 comp 卡，属单独一刀）。
  · **硬约束**：等价三层一项不许少（① `migrate-fingerprint` exit 0／2935 行／奥古斯塔 3 行照打为有意差异 ② `baseline-run` 862/862 零重锁零漂移＋闸1b/1c/2 全过，新增比较器类别同时纳入常驻反向自证 ③ 两条预设基线 **1,091,342／2,481,431** 一位不变）；`test-engine` 项数只增不减（开工实测 **455 项全绿**，完全访问档 exit 0）且**沙箱档与完全访问档各跑一次**；schema H=0 警告不新增（W S3 73／S4 1）；audit ⑥⑦=无；rb `--strict` 0；domtest 9/9；gen **机器生成一律 pending**（不碰 `machineVerified()` 的抛错护栏）；备份 `_backup\v446-守护面扩容\pre\`（244 件）；不跑 pack不出 zip、不做手机 UI、不改 html／`data\*` 机制数据／`_vendor\domtest\`。
  · **编号避让**：26 号台账现最大节号 §4.48（有两个 §4.36／两个 §4.37、D146~D148 空号未动）→ 本批用 **§4.49 + D177~D178**（写入前全库 grep 确认 0 命中）。
  · **顺带判一件小事（不动代码）**：全库盘点还在引用旧指纹行数「2928 行」的地方，列清单交派单方（历史快照按 v434.2/v445 口径不改）。
  · **完工实测（全实跑，原文 `.jxai\tmp\v446\`；报告 `_work\v446-守护面扩容报告-20261122.md`）**：
    **① comp 逐段**：`cmpComp` 加 `idx+eq3(dmg)`（sum→summarize，dmg/hits 同口径）＋闸1 段数校验；137/137 全绿 0 重锁；**未加段和精确闸**（相里要 sumParts 67433.594 vs targetDmg 67433.596 差 0.002 复核仍在）。今天新增鉴别力 = 2 张多段卡（其余 135 张单段逐段≡总额，如实报）。
    **② 五类硬闸**：cdmTotal 51／unit.base 三项 243（先查字段在位防 NaN 静默）／rotation.idx 174／plan.hitCount 2／comp.soloHits 137 —— 逐类实跑全 0 红。
    **③ buffIds 三处同批接**：量化 = case 行 1778（均 3.36 id）＋comp 137（4.55）＋rotation 逐击 2059（4.27、最大 16）；**逐击完整数组 +449,186 B／+16.95%**（2,650,678→3,099,864；rotation +30.77%，整轴并集 +3.31% 但点不出哪一行→弃）；**存数组不存 hash**（点名红线）；判 = `buffLedgerDiff` 集合比 `+[进] −[出]`、缺字段=硬差异；记 = numPaths 摘跳过＋relockDiff 字符串比＋manifest 格式化兼容。**临时副本真落盘加减 id 6 试全抓到且点名、数字剥键后逐字段不变**；relockDiff 演示：首次引入→null（零假漂移）、之后删 id→恰好 1 条字符串 from→to。
    **闸2 8→17 类**（9 新支路各配 probe、选靶失败判红）；**test-engine 455→457**（+C456 覆盖+缺字段必报+换序只被逐段抓／+C457 覆盖+6 试点名+摘比较器反向+源码级存判记在位；C455 扩 17 类并加强反向 A）。
    **顺带修 v443 遗留**：inheritMarks 旧判据 `!(id in byId)` 挡不住 exempt → 首次全量重生成给 赞妮 exempt 糊 `verified:"pending"`（剥键深比抓到、全库仅 1 处）→ 改「新旧都无 verified 键才跳过」、git checkout 还原后重跑 gen 一次 → **227 文件剥键后逐字段相同**。
    **等价三层**：fp **exit 0／2935／差 0**（奥古斯塔 3 行 `·` 照打）｜baseline-run **862/862、oldValues=0、verified 140 冻结不变**＋闸1/1b/1c ✓＋闸2 **17/17**｜基线 **1,091,342／2,481,431 一位不变**。**两档 test-engine**：完全访问档 **457 全绿 exit 0**（C454 CLI 三条退出码=2）＋沙箱档（workspace-write 子会话）**457 全绿 exit 0**（C454 CLI 跳过 EPERM 原文在正文、档位证据 status=null/EPERM）。schema **H=0／W S3 73＋S4 1 不新增**｜⑥⑦=（无）｜rb --strict 清零｜domtest **9/9**。
    **纪律 D177~D178**（26 号 §4.49，编号避让：现最大 §4.48、两个 §4.36/§4.37 与 D146~148 空号不动）。**soloParts 不做**（要重写 137 张 comp 卡，单独一刀；relockDiff 新增路径不登记→零假漂移已实证）。**2928 旧引用清单**见报告 §7（现状陈述失真 2 处：26 号:12「最新」横幅、25 号:20 横幅；活代码历史注释 2 处：test-engine:16063、html:7231；其余为历史快照按口径不改）——只列不改，交派单方。**提交 `f9e0346`**（父 `effcdb6`，236 files / +26,226 / −2,691；2 张 plan 卡无时间戳、字节不变不在 diff 里）。

- 2026-11-22 **v445 收尾 · `INTENT` 登记正式写入（指纹闸复绿、差异照打）+ `test-engine` C454 沙箱可移植性处置 —— 只动 `_scripts\*` 两支脚本 + 文档，`data\`／卡／轴／html 一字未动**
  · **来龙**：上一条 v445 归因判 **a 正常留痕**，但 `INTENT` 在 `_scripts\*` 里、当时按派单边界**没写**（"等放行"）；同批另记了一条「`test-engine` 在命令沙箱里 C454 FAIL」待定性。数字助理 16:29 派单把这两笔尾巴一并交下来。**报告** `_work\v445-收尾登记.md`；**纪律** 26 号 **§4.48 D175~D176**（§4.47 那条"等放行"已在原行内加指针指向本节）。
  · **事一（登记）**：`_scripts\migrate-fingerprint.mjs` 的 `INTENT` 加 `奥古斯塔: { maxRows: 3, why: "v432 层数族…静态满层条目 → stack 真层数（只在声明侧生效）…" }`。三条硬门槛按脚本自身 `intentOk` 的口径写进注释：① **v432 层数族 id 复用**（`ags_crown_elem`/`ags_c1_cdm`/`ags_c2_crit` 从静态条目搬进 `DATA_STATES.奥古斯塔.stack.crown`，**换出处不换值**）② **两侧累计伤害逐位相同**（链0 `47602.800962025081`／链3 `51813.707089110932`）③ **差异全落在 0 伤害行**（`t=9 延1` 不结算伤害、`t=10 谐1` 处决未触发）。实跑 **exit 1／差异 3 → exit 0／差异 0**（`--rows` 同：32 行／差异 0），**三行差异仍逐条打印**（`✗`→`·`，链行标「有意差异 N 行 + 理由」），full 输出改前/改后 `Compare-Object` = 14 行、**全在奥古斯塔段 + 合计/结论行**（其余 40+ 角色一字未动）。**登记 ≠ 消音的三条实测**：`maxRows` 调成 1 → 链3 立刻判红（exit 1）；把 `intentOk` 原文抠出来 eval 八条合成用例（掺 `dmg`/`mult`/`types`、累计漂移 1e-6、超上限、未登记角色 全 false；纯账本 + 恰好 3 行 = true）。
  · **事二（定性 C454）**：**两档实测同一份代码** —— 完全访问档 `全部通过 (455 项)`／exit 0、C454 正文「缺 --by：退出码=2 ｜ 空话 ref：退出码=2」；命令沙箱档（`workspace-write`，`whoami /groups` 里 `BUILTIN\Administrators` 与 `S-1-5-114` 都是 **`Group used for deny only`**）**`失败 1 项 / 共 455`／exit 1**，唯一 FAIL = C454、正文「CLI（缺 --by：退出码=**null** ｜ 空话 ref：退出码=**null**）」，同档探针四行全 `status=null / errCode=EPERM`（`spawnSync C:\Program Files\nodejs\node.exe EPERM`），且**起 `whoami.exe` 也一样 EPERM**（该档下 node 派生任何子进程都被拒，不止 node→node）⇒ **归因成立**：不是仓库缺陷、不是 `baseline-verify.mjs` 缺陷，是 **C454 这条断言自身的可移植性缺陷**（把"我做不做得到"与"结果对不对"合成了一个布尔）。
  · **事三（处置）**：C454 的 CLI 段改三层 —— ① **先探能力**（`spawnSync(node,["-e","0"])`，与拒绝路径共用同一个 `unspawnable()` 判据）；起不来 → `cliSkip` 存错误原文、**判「环境不支持 → 跳过」而不是 FAIL**，正文打 `⚠ **CLI 子判据＝跳过（环境不支持…）** —— 跳过 ≠ 通过` 并写明去哪个档位补验；② 起得来 → 三条拒绝路径逐条硬判（`status===2` **且**文案命中；顺手**补第三条**「缺 `--ref`」，以前只跑两条）；③ **真逻辑一格没松**：spawn 抛异常按真失败判红、同进程 `humanMark`/`assertRef` 三条照旧全判、新增 `probeTeeth`（拿不存在的 exe 走同一探测器，探不出"起不来"就判红）。**处置的牙齿实测**：强制跳过 → `PASS C454`＋⚠ 原文＋末行全绿；**把 CLI 目标指向不存在的脚本**（子进程起得来、`status=1`）→ **`FAIL C454`／exit 1**（跳过只认"起不到进程"，不认"结果不对"）；两处临时补丁已还原（`__force_no_spawn__`/`__MISSING__` 残留 0、`node --check` 通过）。**项数不变（仍 455）**，两档末行可直接对比。
  · **新纪律**：**D175** 登记类改动必须让差异继续可见（原文照打 + 上限有牙 + 判据有牙 + 留可核对出处；反面教材就是 v432→v445 这十几批在"已知红"的闸上盖全绿）｜**D176** 断言要在标准执行环境下可复现、但不得因此放松真逻辑（能力探测与真判据分两层；`status=null` 当"没验"，`status=1` 当"验坏了"，两者绝不合并；探测本身要反向自证）—— 是 D173③「无输出的 exit 0 一律当没跑」的另一半。
  · **收尾验收（全实跑）**：`migrate-fingerprint` **exit 0／2935 行／差异 0**｜`test-engine` **完全访问档 455 项全绿** ＋ **沙箱档 455 项全绿**（两档项数一致）｜`baseline-run` **862/862、verified 漂移 0、pending 漂移 0、exempt 1** ＋ 闸1b ✓ 三处逐字相等／闸1c ✓ 140 = 0 登记 + 140 冻结／闸2 ✓ 8/8｜`schema-check` **exit 0 结构契约通过**（W S3 73／S4 1，未新增）｜`audit-duplicates` **⑥=（无）⑦=（无）**｜`audit-role-branches --strict` **✓ 清零**｜`_vendor\domtest\run-all.mjs` **9/9 RESULT: PASS**｜**两条预设基线 1,091,342 ／ 2,481,431 一位不变**。不跑 pack、不出 zip；`_work\`／`_backup\` 按 `.gitignore` 不入库。
  · **给后续会话**：① 奥古斯塔这条指纹轴对冕的**数值面仍零覆盖**（16 行里冕只出现在尾两行 0 伤害上）—— 另批给轴补落点（`t=11 z21 / t=12 z31`）之前，`INTENT` 这条登记对她只挡得住"账本变多/变少"，挡不住"层数算错"；补落点会改 2935 这个基数，属独立一批。② `migrate-fingerprint.mjs` 的 `INTENT` 注释里**第 ① 条门槛重复了两行**（HEAD 自带，非本批引入），本批按最小差异原则没顺手删。③ 台账历史重号（两个 §4.36／两个 §4.37）与 **D146~D148 从未落进台账**（只在 107 号里）仍在 —— 是一整批单独活，本批只保证自己的新编号（§4.48／D175~D176）不与任何现有编号相撞。

- 2026-11-22 **v445 · 等价指纹 3 行差异归因（判 a 正常留痕）—— 没改一行数据／脚本／卡／轴，只做登记**
  · **事实**：`node _scripts\migrate-fingerprint.mjs` 在 HEAD `2fd4faa` 实测 **exit 1、命中 2935 行、差异 3 行**，全部在 `=== migrate-fingerprint · 奥古斯塔 ===` 段（链0 差 1 行：`t=10 谐1`；链3 差 2 行：`t=9 延1`／`t=10 谐1`）；**差异字段只有 `buffIds`／`buffs`，三行的 `dmg` 与两个累计值两侧逐位相同**（链0 `47602.800962025081 / 47602.800962025081`、链3 `51813.707089110932 / 51813.707089110932`）。`AGENTS.md` 旧写的「2928 行」是 **v430 及之前**的数，v431 `3a6b80c` 起就是 2935（景燃 72→79 行）。
  · **肇事提交 = `524eac7`（v432 未建模批 3 层数族，2026-11-20 23:59）**，逐笔冻结副本实跑定位：`3a6b80c`(v431) **exit 0 / 差异 0** → `524eac7`(v432) **exit 1 / 差异 3** → `f1aa0fd`(v433) 与 HEAD 输出**逐字相同**（405 有效行全等）→ **只这一笔**，其后十几批没修它也没碰它。该笔删掉 `data\增益-BUFFS.js` 里 7 条按满层写死的静态条目（`ags_crown_elem`／`ags_c1_crownElem`／`ags_c6_crownElem`／`ags_c1_cdm`／`ags_c6_cdmAdd`／`ags_c2_crit`／`ags_c6_critAdd`，**id 被复用**），在 `data\机制-状态.js` 换成 `DATA_STATES.奥古斯塔.stack.crown`（`max: chain>=6?4:(chain>=1?2:1)`、`decay:"none"`、三条 `per` 每层值 buff）。
  · **机制**：静态条目两侧共用（`DATA_BUFFS` 不归 `Mech` 管）→ 改前 on/off 同一份、0 差异；`stack` 是声明侧，而 `legacyOn` 为真时 `Mech.initTeam` 对该角色整块 `continue`（html:4291）→ 旧侧不再有冕、新侧按真层数挂 → **账本必差**。差的三行恰好是 0 伤害行（延奏无伤害／谐1 处决未触发），所以数字不动。**探针实证这条 buff 有真数值牙齿**：同轴尾补 `z21/z31/a1` 三击 → off/on = **×1.077320（链0）**／**×1.705104（链3）**。
  · **判 a 的依据**：形状正中脚本自己的 `INTENT` 三条硬门槛（① 只在 `buffIds`/`buffs`，伤害/倍率/累计一位不差 ② 该角色在册、行数不超上限 ③ 理由写明哪批哪机制哪份报告）；109 号 §2 L41／§3 L102／§4 L180 有有意的机制修正与量化（`rotation/奥古斯塔` 卡 `expect.cum 537634→436983`、`panel/奥古斯塔` 96 处 from→to 已在 `manifest.relock.history at=2026-11-20T15:42:14Z`）；测试侧 C229 在 v432 被改写成真层数断言（`test-engine.mjs:5967` 注释明写「★ v432：以众愿为冕改成真层数」）。排除 b：两侧数字逐位不差、无静默回归；排除 c：脚本本身 `git log` 最后改动是 v418、奥古斯塔的 `AXES` 轴自 v374 一字未动、她也不在 `LEGACY_GONE`（28 人，实测不含她）。
  · **坏在流程，不是坏在数字**：109/107/110 号报告**全文 0 处**等价指纹（104/105/106 号有"本批未跑"的书面理由）；`migrate-fingerprint` **不在收尾验收清单里**（`技能草稿\ww-change-acceptance\SKILL.md` §1/§8 只有 audit / test-engine / C5 基线）→ v432→v443 十几批都在一个已经红着的闸上盖"全绿"。MEMORY 里最后一次留下这闸的实测数字是 v427 条目（L1301「2928 行 / 差异 0」）。
  · **★ 卡为什么守不住（对「补卡」批直接定口径）**：`buffIds` 对卡是**「不存 / 不判 / 不记」三不管字段** —— ① `core.mjs:203 summarize()` 已算出去重排序的 `buffIds`、`baseline-gen.mjs:3117` 也带进 rows，但落盘 `baseline-gen.mjs:3135` 只留 `chain/dmg/hits/parts`（实测 `cards\奥古斯塔.json` 的 `rows[0]` 无 `buffIds`，`rotations\奥古斯塔.json` 的 `expect.hits[i]` 只有 `sid/idx/dmg`）；② 六类比较器无一读它（`comparators.mjs` 只有 L105 `cmpUnit` 判"注入那一条 id 在不在"，不判整份清单）；③ `baseline-gen.mjs:2947 numPaths()` 把 `buffIds` 列进跳过名单 → 重锁留痕也看不见它。**所以「卡绿 + 测试绿 + 指纹红」是必然，不是巧合**；而且**不能**据此说"该字段对 KPI 无影响"（它对 KPI 有影响，只是这条轴上没落点）。⇒ 光补数字卡守不住这一类；要么让指纹常驻清单（配 `INTENT` 登记），要么补卡的账本级判据（改生成器落盘 + 比较器 + `numPaths` 三处，触发 D173 反向自证与 862 张卡全量重生成，属独立一批）。
  · **登记方案已实测可用（未写入仓库）**：把 `奥古斯塔: { maxRows: 3, why: "v432 层数族…以众愿为冕 静态满层条目 → stack 真层数（只在声明侧）" }` 写进**冻结副本**`.jxai\tmp\fpbis\2fd4faa` 的同名脚本复跑 → **exit 0 / 2935 行 / 差异 0 行**，且三行差异**照旧逐条打印**（标「有意差异 N 行 + 理由」）→ **一行数据都不用改**。`INTENT` 在 `_scripts\*` 内、属派单边界"不许改脚本让差异消失"，**本批没有自行写入，等放行**。
  · **本批实际改动（只有文档三处）**：`AGENTS.md`（跑法说明更正行数与当前状态 + 补记「收尾验收清单必须含等价三层：① `migrate-fingerprint` ② `baseline-run` ③ C5 两条预设基线」，并作废"改数批不跑指纹"这个理由）、`机制交流\26-声明化迁移台账.md`（新增 §4.47 **D174**）、本条 MEMORY。**报告** `_work\v445-指纹3行差异归因.md`；对照跑全在 `.jxai\tmp\fpbis\*` 的 `git archive` 冻结副本里，`git status -- _scripts data 鸣潮伤害模拟器.html` = 空。未提交（等确认）。
  · **顺带两条不在本批处置范围**：① 奥古斯塔这条指纹轴对冕的**数值面零覆盖**（16 行里冕只在尾两行出现、而那两行 0 伤害），建议另批给轴补落点，否则登记 `INTENT` 后这条闸对她只剩账本意义；② `test-engine` 在 HEAD 实测 **455 项里 C454 FAIL 1 项**，但根因是**命令沙箱假红**：C454 要用 `spawnSync` 起子进程拿退出码 2，沙箱内 node 派生孙进程 `EPERM` → `status=null`（探针 `.jxai\tmp\v445\spawn_probe.mjs` 原文），同一 CLI 从外层直接起 node 三条拒绝路径全部 **exit 2 正常** ⇒ 需在完全访问档复跑才能定性，与本次差异无关。

- 2026-11-22 **v443 · 基准体系守护补强（修 v441 体检 F3／F2／F5）—— 只动 `_scripts\*`，html 与机制数据一字未碰，862 张卡零重锁**
  · **开工 HEAD `affd3a6`（v439）**，改前基线留档 `_work\v443-实跑输出\pre-01…pre-07`：`test-engine` **452 项全绿**｜`baseline-run` **862/862 漂移 0**（常驻自证 5 类）｜`schema-check` H=0／警告 74｜`audit` ⑥⑦=（无）｜`--strict` ✓ 清零｜domtest **9/9**。**提交 `c99fd44`**（父 `affd3a6`，14 files / +1,395 / −222；`_work\`／`_backup\` 按 `.gitignore` 不入库，报告只活在磁盘）。**报告** `_work\v443-基准守护补强.md`；**待人工核清单** `_work\v443-F2待人工核清单.md`；**备份** `_backup\v443-基准守护补强\pre\`（改前 4 件，那份 manifest 里还留着旧值 `2392877` 可核）。
  · **F3 三方交叉**：同一条基线存三处互不校验 —— ① `test-engine.mjs` 的 `const BASELINE`（**权威**）② `_scripts\baseline\rotations\plan_*.json` 的 `expect.kpi` ③ **`_scripts\baseline\manifest.json` 的 `engine.testBaseline`**。★ **派单说第③处在 `data\_manifest.js` —— 实测不在**（那个文件没有 `engine` 块；全仓 `testBaseline` 只有这三处 + gen 写点 + 卡头戳记）。③ 从 **v431** 起脱节（出处：`manifest.relock.history` `at=2026-11-20T14:43:43.597Z` `mode=verified`，reason 末句「plan_zanfei 镜像同步 2481431」，变更 `expect.kpi 2392877 -> 2481431`），一直停在 v394 的 **2,392,877**（差 **88,554**），且**全仓 0 个读方**（v441 F4「无消费者的账本必然腐烂」）。⇒ 本轮**把③同步为实际值**（`git diff --numstat`=**1 行**）—— **这是同步账本、不是改基线：1,091,342 ／ 2,481,431 一位没动**；写方改成**现读**（`testBaseline: TEST_ENGINE_BASELINE`，从 ① 源码解析，以后再生成写不回旧值）；口径唯一实现 `_scripts\baseline\ledger.mjs`，`baseline-run`【**闸1b**】（起进**退出码**）与 `test-engine` **C453** 共用；卡头 51+51 个 `engine.testBaseline` **戳记**属生成快照（与 `htmlSha`/`git` 同类）**不参与判定**，只在输出里单列，免得长出第④本账。
  · **F3 的边界（写在闸旁边，不许当万能）**：**拦得住**「漏同步」（改一边忘另一边、账本被手改回旧值、写方又出现字面量、某处读不到／被写成 0）；**拦不住**「**同一轮把三处一起改口而引擎其实算错**」—— 三处仍逐字相等、plan 卡仍 == 实测、C5 仍 == 常量 → **0 报警**，而这正是 v431 那类改口的常态。此时只剩三样：人工登记并核过的 verified 卡（闸1c）、`relock.history` 的 reason/oldValues 留痕、用户拍板。⇒ 所以 F2 比看上去更要紧。
  · **F2 关自动 verified**：`baseline-gen.mjs` 原 `verified: (PENDING_ALL || role.pending) ? "pending" : "verified"` —— 不带开关就把 28 老角色的 **140 张注入卡默认标成 verified**，全库 `verifiedBy/verifiedAt/verifiedRef` **0 处**，「人工核过才算权威」（`baseline\report\manual-checklist.md` 头部口径）被机器自证击穿。⇒ 新实现 `_scripts\baseline\verified.mjs`：`machineVerified()` 遇任何"自动升格"意图**直接抛错**（不是返回 pending）；置位**唯一入口** `_scripts\baseline-verify.mjs --card=… --by=… --ref=…`（缺 by／ref 太短／ref 里说不出出处（无数字无英文词）→ 拒绝写盘；写前自检「除 verified + 三登记字段外逐字节不变」，防这个脚本顺手改数值）；`inheritMarks/regenMark` 让重生成**不抹人工登记、也不给新卡发权威**；`--pending-all` 变 no-op（兼容旧命令）。**那 140 张按派单口径不降级**（降级会让「权威漂移即失败」当场失去参照），改**按 id 冻结**在 `_scripts\baseline\legacy-verified-ids.json` + 新增【**闸1c · verified 登记台账**】（名单外冒出一张无登记 verified／登记只填一半／名单长度 ≠ 140 → 判红；台数**棘轮**只减不增）+ **C454**。**★ 为什么"实跑自己新写的工具"值得单独记**：把 `baseline-verify.mjs` 四条命令行真跑一遍，第一条就撞出两个自己的 bug —— ① `--ref=核过了` **被接受并真写盘**（`humanMark()` 只判非空，而文档已经写了"说不出出处就拒绝"：文档比着愿望写、没比着代码写）⇒ 补 `refCheckable()`/`assertRef()`（非空话 + ≥8 字符 + 至少一个数字或英文/字段名），**写入口与台账复查两处共用**（`auditVerifiedLedger().weakRef` 专抓"绕过 CLI 手改 JSON 糊空话登记"）；② 置位时 `for (k of MARK_KEYS) if (!(k in patch)) delete sub[k]` 把卡上原有 `verifyNote` **整条抹掉**，而自检白名单里含该键 → **自检没拦住自己** ⇒ 取消 delete、撤销理由改写进 verifyNote、越界自检的白名单改成"本次显式要动的键"；被写脏的那张卡已 `git checkout --` 还原，还原后复验 `cards\`／`rotations\` 干净、862/862 与 455 项全绿。⇒ 只跑成功路径这两个都会当成"已验收"蒙混过关（D172⑥⑦）。**另把 C454 的两条断言从「写死今天的计数」改成「不变量」**：初稿 `registered===0 && legacyUnregistered===140 && demoted.length===0` 等于宣布"用户永远不许核卡"（按清单核过一张就假红、核完反悔 `--undo` 也算偷偷降级）→ 改成 `verified == 登记+遗留+违规` / 遗留走棘轮 / 离开 verified 的冻结卡只惩罚**没有**「人工撤销」标记的那些，副本内 F8/F9 实测"合法置位与合法撤销都不再判红"（D173③）。**★ 为什么按 id 不按卡文件 `generatedAt`**：下一批活跑 `baseline-gen` 会把时间刷成新值，按时间判据会把这 140 张集体误判成新违规（假红）；副本实测 `generatedAt` 刷新后闸1c 仍稳定记 140。
  · **F5 常驻自证 5 → 8 类**：`plan`（`expect.kpi +1`）、`rotationEffTotal`（`expect.effTotal +100`，卡提希娅）、`caseParts`（多段行 `parts[0].dmg ↔ parts[1].dmg` **互换，总额/行数/命中序号全不变**，丽贝卡 z31 c6）进常驻。同时修掉更根本的一半（**超出 F5 字面，理由交代在报告 §3**）：以前自证段自带一份"迷你比较器"，"故意改坏必须被抓到"验的是**副本**，把真比较器 `num()` 容差放宽照样全绿（v441 F12「守门人无人守门」）。⇒ 七类比较器抽成 `_scripts\baseline\comparators.mjs`，**主循环／闸2／C455 同一批函数**；每条项带 `probe`（差异必须**全部**来自它声称的支路，"顺带被别处抓到"与"改了个没人读的字段"都不算过关）；C455 两条反向自证：摘掉 `cmpRotation` → rotation/effTotal 必须判"没抓到"，选靶清空 → 8 条必须全判红。**副作用如实报**：`test-engine` **C398** 原靠 grep `baseline-run.mjs` 里"整轴效应伤害"字样钉判据没被删，比较器搬家后一度假红 → 改成**两头都查**（新家 `comparators.mjs` 有该比对 **且** 老家仍接线 `import comparators.mjs` + 调 `cmpRotation(`），判据强度不降、只是跟着代码搬了家。
  · **验收原文（`_work\v443-实跑输出\`）**：`test-engine` **452 → 455 项全部通过**（+C453／+C454／+C455，只增不减，末行 `全部通过 (455 项)` exit 0）｜`baseline-run` **862/862、权威漂移 0、pending 漂移 0**，闸1b ✓ 三处逐字相等、闸1c ✓ 140 = 登记 0 ＋ 冻结 140、闸2 **8/8 全抓到**｜**862 张卡一张没重锁**（`cards\`／`rotations\` git 无改动，只 `manifest.json` 1 行 + 生成物 `manual-checklist.md` 头部口径 8 行）｜**端到端「必须判红 / 必须不假红」**26 条**全达成且全在临时副本 `.jxai\tmp\v443\ws2`（html+data+_scripts 3968 文件）里做，仓库零污染**：③改回 2392877→闸1b 红+exit1；写方改回手抄→红；造名单外无登记 verified→闸1c 红；登记缺 ref→红；**把旧自动升格表达式塞回 gen → C454 判 FAIL**；**F 组＝人工置位回路**：缺 --by／空话 ref（「核过了」）／太短 ref（「官方数值表」）三条 CLI 全拒（退出码 2）→ 合法登记**真写盘**后卡上原有 `verifyNote` 一字未丢（113→113 字符）、剥掉 5 个登记键后与原件逐字相同、闸1c 变「登记 1 ＋ 遗留 139」且 `baseline-run` 仍 exit 0、**C454 仍 PASS**（不变量容忍合法登记）→ `--undo` 回 pending 并留「〔人工撤销…〕」标记仍不判红；`baseline-gen --chars=丹瑾` 真重生成 → 遗留 5 张不降级／0 处新登记／时间戳刷新后闸1c 仍 140／862 仍绿／`expect` 与改前**逐位相同**｜`schema-check` exit 0、H=0、**警告 74 条与改前计数一字不差**｜`audit-duplicates` **⑥=（无）⑦=（无）**、82 行同改前｜`audit-role-branches --strict` **✓ 清零**（与改前逐字相同）｜`_vendor\domtest\run-all.mjs` **9／9 支 RESULT: PASS**。⚠ **流程错误记一笔**：`--strict` 我一度跑成 `node _scripts\role-branch-scan.mjs`（那是只有 export 的**扫描内核、没有 CLI**）→ **0 输出 + exit 0** 看着像通过其实是空跑；正确入口是 `audit-role-branches.mjs --strict`。
  · **新纪律 D171~D173**（26 号 §4.46）：**D171** 同一事实只允许一个权威源，其余镜像一律现读生成、禁止手抄；**交叉断言只拦「漏同步」拦不住「错同步」**，这条边界必须写在闸旁边；新增账本前先问"谁读它"，没读方就别写。｜**D172** **权威身份不得由机器发放** —— 状态字段（`verified`/`approved`/`signed-off`）的每一次置位都要能指出一名人 + 一句"凭什么"；存量欠账不悄悄改写（按 id 冻结 + 棘轮 + 待核清单交人），冻结判据要选**不受重生成影响的维度**，且**白名单本身也要被守**（长度≠盘点值即判红，否则"往名单里塞 id"是新的洗白通道）。｜**D173** **反向自证必须打在生产件上、且要验"摘掉它就会漏"**（同族形态：阈值写死成恰好等于现值、用文本 grep 代替结构化读取）；跑守护脚本前先确认它有 CLI —— **无输出的 exit 0 一律当作没跑，验收要贴正文不只贴退出码**。
  · **⚠ 现状要说白**：闸1c 每次跑都打一条 ⚠「现存权威全部是 v443 前生成器默认分支升的、**0 张有登记**」——**「人工核过才算权威」这条口径到 v443 为止还没有一张卡真正兑现**。本轮只把"能假装"变成"不能假装 + 欠账有账本"，没有假装它还有效；10 张待核（按风险排序，含"该由哪条原文/公式独立推出、核对哪几个字段"）在 `_work\v443-F2待人工核清单.md`，**等用户核数**。遗留：`relock.history` 只留最近 10 条（`baseline-gen.mjs` 的 `slice(0, 10)`）→ 想钉「verified 永不自动重锁」的完整历史得先扩留痕（v441 F13）；自证仍是同进程内存注入（未做磁盘级改坏落盘）。**未跑 pack、未出 zip、未碰手机端**（派单约束）。

- 2026-11-22 **v439 · 堵「保存源数据把权威表写成空壳」+ domtest 纳入版本控制（承接 R6 遗留①②，数字助理排期）—— 只动序列化/写回侧与契约，引擎计算段与 `data\` 数值一字未动**
· **开工 HEAD `f445571`（v437/v438 已提交），改前基线实测留档 `_work\v439-实跑输出\pre-*`**：`test-engine` **450 项全绿**｜`baseline-run` **862/862、漂移 0**｜`schema-check` exit 0、**H=0**（W S3 73／S4 1）｜`audit-duplicates` **⑥⑦=无**｜`audit-role-branches --strict` **✓ 清零**｜`_vendor\domtest\run-all.mjs` **9／9 PASS**。备份 `_backup\v439-保存护栏与domtest入库\pre\`（21 个文件）。
· **★ 事一的定性 = 实测判清（不是猜）**：`.jxai\tmp\v439\probe-vars.mjs` 在**当前页面**里逐条对 `DATA_FILES` 的 11 个键做「vars() 声明的全局是否真在位」体检 → **只有 `角色-官方面板.js` 缺**（`OFFICIAL_CHAR_PANEL` 恒 `undefined`），对它调 `serializeDataFile()` 实测返回 **51 字符**（= 只剩注释头，65 角色 / 90 级面板数据全丢）**且不抛错**；其余 10 个文件全部在位、无空壳。`git grep OFFICIAL_CHAR_PANEL` 在 html 里只有 **2 处**（v390 的说明注释 + `DATA_FILES` 登记行），**页面运行时 0 个读者**；真正的读者是 `_scripts\gen_official_panel.py`（写）与 `_scripts\sync_chars_panel.py`（**按文件路径 + 正则**读，不经 `DATA_FILES`、不经页面全局），baseline 完全不碰它。
· **⇒ 选出路②「从 `DATA_FILES` 摘掉」，不补 `<script src>`**，两条理由：① 页面没有读者 = 加了也无人用（9.6KB 白加载）；② 该表头三行写着「由 `_scripts/gen_official_panel.py` 生成，勿手改」，而 `serializeDataFile` 只会产出「模拟器保存于 <时间>」+ JSON 一行 —— **补上加载后「保存」依然会冲掉那三行权威源注释**，与 D113（装注释/生成的只读表**不许进 DATA_FILES**）同源；`效应-倍率.js`／`机制-状态.js`／`声骸-推荐.js` 都是同一口径的先例。**两边都不留**：摘掉后 html 不加载、清单不登记，账本 `_manifest.js` 的 `status:"draft"` 与之自洽。
· **实际做的两层（已落地）**：① **兜底护栏（与选哪条路无关）** —— `serializeDataFile()` 遇「清单登记了但页面上没有对应全局」→ **抛错拒写**（消息带文件名 + 缺哪个全局 + 修法二选一），空 `vars()` 同样拒；调用方**不许静默 catch** —— `writeBackFiles()` 把原因分进 `blocked`（与 `fail` 分开）、`saveSrcEdit()` 提示单列「⚠ 已拒绝写回 N 个（磁盘一字未动）」、`snapshotAllSources()` 返回 `blocked`、`pushBundleHistory()` 记 `nBlocked` + `console.warn`、整包历史行显示「⚠ 护栏拒写 N 个」。② **根修 + 契约** —— 摘掉那一行登记；`schema-check` S5 加**通用**硬错误「凡登记进 `DATA_FILES` 的文件，html 必须有它的 `<script src>`」+ 反向契约（官方面板两头都不许再出现）；domtest `KNOWN_GAPS` 撤销该条例外（⑤ 从此 HARD）**并把 ⑥ 的发霉判据改对**（原判据只认「两头都补齐」，而实际修法恰是「摘登记」→ 例外会无声发霉；改成按 ⑤ 复现条件取反）；`smoke.mjs` 新增 **⑧ 序列化护栏** 3 条断言（16 → 19 项）；`run.mjs` 全局清单口径注释同步。③ **顺手抓到第二个同源坑**：`test-engine` **C400** 因我在 `DATA_FILES` 里写的解释注释**假红** —— 它的判据是裸 `dfBlock.indexOf('声骸-推荐.js')`，注释里点到表名就必红 → 改成**结构化认键定义行**（`^\s{6}"xxx.js":`，与 schema-check v424/D113 同口径）并补反向自证（把真登记行塞回文本 → 必须抓到）。⇒ 新纪律 **D169**（登记≠加载，双向对账；**写侧遇到写不出来的东西一律拒写 + 报错，`undefined` 跳过只在读侧合理**；防线至少三层＝引擎拒写 + 静态契约 + 带反向自证的测试；例外白名单的「已修好」判据要用**原复现条件取反**）+ **D170**（**工具与回归代码本身必须在版本控制里**；「第三方依赖」与「自研工具」不得共用一条忽略规则，改完用 `git check-ignore -v` + `git add -n` 核对入库清单）。
· **事二（已入库）**：`.gitignore` 的 `_vendor/` 按 README §0.1 改成四行（`_vendor/*` + `!_vendor/domtest/` + `node_modules`/`npm-cache` 例外，父目录被 ignore 时 Git 不进子目录找反选）；实测 `git add -n _vendor/domtest` = **14 个文件**（12 支脚本 + `lib\domtest.mjs` + `README.md` + `package.json`/`package-lock.json`），`afyg-app`/`afyg-calc`/`_vendor\.cache\`/`domtest\node_modules\`/`npm-cache\` **仍被忽略**。
· **★ 完工实测（2026-11-22，原文 `_work\v439-实跑输出\`）**：`test-engine` **450 → 452 项全绿**（+C451/C452，都带反向自证）｜两条基线 **1,091,342／2,481,431 一位未变**｜`baseline-run` **862/862、漂移 0**｜`schema-check` exit 0、**H=0、警告 74 条（S3 73／S4 1）与改前计数一字不差**；**反向自证实跑**：把那行登记临时塞回 html → **2 条 H/S5 硬错误 + C451/C452 双双判红**，还原后复跑全绿（临时痕迹 `git grep` 已清、SHA256 复核）｜`audit-duplicates` **⑥⑦=（无）**｜`audit-role-branches --strict` **✓ 清零**｜`_vendor\domtest\run-all.mjs` **9／9 PASS**（smoke 19 项、check-data-list 白名单 0 条、四处清单 = 磁盘 17／manifest 17／`<script src>` 15／`DATA_FILES` 10）｜**同一串 20 步 UI 动作 pre/post 逐步比**（`_backup\…\pre\` 同新鲜度起页）：DOM 原始 545,186 字符 FNV `0f29e474` + 归一化 FNV + `LAST_RES` 原始浮点 + 曲线点数/末点/求和 + 行数 + `UI_PERF.lastMode` → **须全等的字段 0／20 步有差**，唯一预期差异 = `DATA_FILES` 键数 11→10｜**「点一次保存」落盘对照**（writeSourceFile 打桩）：改前写 11 个、官方面板 **51 字符 / 0 个 `window.` 赋值（空壳真落盘）**；改后写 10 个、空壳 0，其余 10 个文件字节数逐张相同｜**存档双向**：`SAVE_VER=2` 两版相同、档内 `v=2`，去 `ts` 规范化 FNV 两版同为 `4f083c5e`（28,098 字节），pre 造的档在 post 打开**结果 FNV `576f00e3` 逐位相同、存回去 FNV 与字节数不变**，反向亦相同｜**真浏览器**（Edge + `file://` + 本地 echarts）：护栏对模拟缺全局**抛错**（消息原文含文件名与全局名）、现网 10 张逐个序列化赋值数 == `vars()`、KPI `2481430.8704660772`、67 行、`#__errBox` 空。
· **边界与交付**：引擎计算段与 `data\` 的**数值**一字未动（只改了 `data\_manifest.js` 的注释/note）；`SAVE_VER` 保持 **2**（存档字段、键序、字节数都没变，双向实测）；不跑 pack / 不出 zip / 不碰手机 UI。**提交 `2a79944`**（父 `f445571`，26 files / **+2,252 / −30**，其中 `_vendor\domtest\` **14 个文件首次入库**；本仓库无远程 → 只本地提交）｜报告 `_work\v439-保存护栏与domtest入库报告-20261122.md`｜实跑原文 `_work\v439-实跑输出\`（19 份）｜备份 `_backup\v439-保存护栏与domtest入库\pre\`（21 件）｜纪律 `机制交流\26-声明化迁移台账.md` §4.45 **D169~D170**｜同步文档：`AGENTS.md` 最新进度 + 跑法、`_docs\面板权威源说明.md`（v439 口径）、`_vendor\domtest\README.md`（§0.1／§3／§5／§6）、`技能草稿\ww-change-acceptance\SKILL.md`（§1.5 DOM 级第四件套 + §6 写回闸；⚠ **技能源文件改了要用户重新导入才在会话里生效**）。

- 2026-11-22 **v437 · 累计曲线「输入判等复用」（审视 R7 残留）—— 纯 UI/渲染层，引擎计算段 / `data\` 0 改动**
· **派单**（数字助理）：承接 R7 结尾登记的残留「剩下 ~100ms 里 2/3 在曲线段」。开工 HEAD `1fde42d`（v438 docs，R6 已交付），代码基线 = v436。
· **先量化后接线**（顺序没颠倒，这套是动代码前在同一台机器上测的改前基线）：尺子沿用 R7 的 `_scripts\r7-perf-probe.js`（v30 → **v33**，`battery/trace/reg3` 一字未动，只加刻度 `cumA/cumStrat/cumCeil/cumFlush/cumBattery` + **DOM 几何读取归因**），口径同为**每档 9 次中位数 + 每步前基线门 67 行 → KPI 2,481,431**（五道门全 PASS）。
· **改前实测**（`_work\v437-cum-battery-pre-samefield.json`，与改后同一个投影函数逐字段可比）：曲线段 `renderCum` **67 行 20.4ms ／ 268 行 33.0ms**，其中 `chartCum.setOption` 19.6／31.0ms；setOption 里 **两笔 DOM 尺寸读取 16.2／28.6ms**，调用栈抓到是 ECharts 内部 `getViewportRootOffset` 读 `offsetLeft/offsetTop` —— **等于替浏览器把这一帧欠的布局结了**，真正画图只剩 1~3ms。★ **数据一字没变那一档（探针 same 模式，签名 `distinctCurveInputs=1`）照样全量重画** = 残留本体。`effCumSeries`（v435 前缀和）实测 **0.00ms**、签名本身 **0.00ms** → 慢的**不是算**，是产物组装(0.8~2.3ms) + setOption + 色带那 2 万字符 DOM 写。
· **②「别在重排窗口里读尺寸」两条路实测都白跑**：贵的读点不是容器宽高（缓存宽高 / `ResizeObserver` **无从下手**）；重画前先 `offsetHeight` 结清布局 → setOption 20.6→3.3、尺寸读取 18.6→0.8，**端到端 53.3→54.3 一字没动**（只是搬家）。**③降点**：天花板（整段跳过）端到端本来只值 −5.8／−5.5ms，且与 v435 口径（**点数与横轴时刻集合不变**、末点逐位 == KPI）直接相冲 → **不做**。
· **交付**：① `cumSigOf()` + `CumReuse`（曲线点原始浮点/点数/末点原值、`effDetail`、tooltip 要显示的 `hits` 十字段、`zf` 三元、`stackLine`、`effTotal` 全进签名；命中就**不组 pts、不拼 option、不 setOption**）② tooltip formatter **提到外层读 `CUM_TIP_RES` 活引用**（跳过重画也不停在旧 hits）③ `echarts.init` 新实例**作废签名** ④ 色带按 R7 `AXIS_BAR_HTML` 口径改**产物判等**（内容一字没变 → 一次 DOM 写都不做；不判等会把①省的钱拽回重排窗口）⑤ 测试 **446 → 450**（C447 命中不重画+恒等签名反向自证／C448 20 类输入逐项 + 「只 hash 曲线点」对 17 类看不见／C449 色带产物判等 DOM 写次数／**C450 「复用产物 == 清缓存全量重画 == 独立算出的 `want()`」三方逐位等价**，顺带把 v435 三条口径在复用路径下再锁一遍）⑥ 报告 `_work\R7b-曲线复用报告-20261122.md` + 原始读数/trace/reg3 改前改后 7 份 ⑦ 纪律 **D165~D168**（26 号 §4.44）。
· **改后实测**（`_work\v437-cum-battery-post.json`）：same 档曲线段 **20.4→0.4 ／ 33.0→1.3ms**、setOption **调用次数 1→0**、DOM 尺寸读取 **2 次→0 次**、`recalc` 35.1→20.1 ／ 65.2→44.6；changed 档（数据真变）**不劣化**（23.8→24.6 ／ 39.4→40.2；R7 原电池改前/改后各 3 轮：mul268 119/122.5/115.1 → 126.7/126.6/125.0、batch268 112.4/104.3/110.3 → 103.6/101.4/107.3，268 档单轮散布本身 ±10ms，判不出劣化）。**★ 端到端只兑现 −7.4／−2.1ms，查出一条新机制（D167）：强制同步重排的账不会消失，只会跟着「这一帧下一个读几何的人」搬家 —— 曲线跳过后接账的是饼图（`renderPies` 3.6→9.0 ／ 3.4→15.9ms）**，而探针在饼图里记到 **0 次读取**（只插了六个几何 getter，`getComputedStyle` 这类没记上）→ **别据 attrMed 断定「没有重排」**；⇒ 下一格 = 给 `renderPies` 上同一把判等（端到端还有 ~12ms 空间）。
· **回归（同新鲜度控制组，差点把测量差异当改坏）**：`PERF.trace()` 23 步 UI 动作，改后与**重新打开的改前页面**逐步比 `#axisBody` 原始/归一化 FNV + `LAST_RES` 原始浮点 + 行数/DOM 行数/hits/patch 模式 → **逐字段全等**；`reg3` 三项点名验（近似就地勾选→焦点留在原框+改回逐位还原 / 轴级输入三件套即时重算 / `[进战]` 伪技能行 hits 67→66 不新增真命中）**0 处差异**（`domFp 0a0df30c` 相同）。★ 第一轮 pre 记录跑在「已经跑过电池的热页面」上，`fulls`/`lastChanged` 是**页面生命周期累计量**、首屏 warm-up 还会改首行指纹 → 必须用同新鲜度控制组（D168④）。
· **存档兼容**：`SAVE_VER`（字段 `v`）**保持 2 未升**。改前造的脏档（轴级输入+目标等级+近似项+四处轴行改动+中文备注，去 `ts` 规范化 FNV `f6d7e00c`、KPI **2490136.761442121**、`LAST_RES` FNV `e0a97f7a`）→ 改后打开 **KPI 与结果指纹逐位相同**、存回去 canon FNV **一字不变**；反向（改后造 `a454d31a`/KPI 2561477.799739993/`d187d36d` → 改前打开）同样逐位相同、字节数 28112 不变。坑按派单提醒避开：`saveNow()` 的 `alert()` 会挂住程序化通道 → 一律 `saveState(true)`；`saveState()` 有 600ms 节流 → 比对前显式写一次再读。
· **验收原文**：**450 项全部通过**｜两条基线 **1,091,342 ／ 2,481,431 一位未变**｜`baseline-run` **862/862、漂移 0**｜`schema-check` exit 0 **硬错误 0、警告 S3 73／S4 1（74 条）不新增**｜`audit-duplicates` **⑥=（无）⑦=（无）**｜`audit-role-branches --strict` **✓ 清零**｜`_vendor\domtest\run-all.mjs`（R6 交付的 DOM 级常驻回归）**9／9 支 RESULT: PASS**。
· **提交 `3036f6e`**（父 `1fde42d`，7 files changed / 1075 insertions(+) / 32 deletions(-)；本仓库无远程 → 只本地提交，与 v436/v438 同口径）。
· **边界**：引擎计算段与 `data\`（含 `_manifest.js`）**一字未动**（`git diff --stat -- data/` 为空）；不碰手机/移动端 UI；**不跑 pack、不出 zip**；`角色-官方面板.js` 保存空壳风险**归 v439**（数字助理排期，本批不顺手改）。备份 `_backup\v437-曲线复用\pre\|post\`；临时件 `_tmp_v436_pre_check.html`（改前快照的项目根副本，为让 `data\` 相对路径可达）**用完即删**。


- 2026-11-22 **v436 · 轴表 rAF 合帧 + 局部行更新（审视报告 R7①②）—— 纯 UI/渲染层，引擎段 / `data\` 0 改动**
  · **派单**（数字助理）：`_work\现状审视报告-20261121.md` R7「性能储备」（复核结论「部分属实」：代码层面成立、耗时数字当时没实测）。**问题**：轴表每行输入控件的**内联 onchange 同步跑全链路**（`renderAxisTable(); recalc()`），而 `renderAxisTable()` 是 `body.innerHTML = axisState.map(...)` **整表重建**。
  · **★ 先量化后接线（顺序没颠倒：这套数是动代码前在同一台机器上测的改前基线）**。口径：**真浏览器**（Edge + file:// + 本地 echarts）；探针 `_scripts\r7-perf-probe.js` 收进一个函数 `PERF.battery()` —— 一次跑完整套，**每一步自带 `rows` 与「67 行 KPI=2481431」基线门**（四道门全过；手工一项项点真的会中途把轴换掉，第一版就这么读到过假数）。每档 9 次取中位数。原始读数 `_work\r7-battery-pre.json`（改前）/ `_work\r7-battery-post.json`（改后）；报告 `_work\R7-轴表性能-20261122.md`。
    | 轴（改前） | DOM 节点（文档 / 轴表内） | 改「倍率」格：同步阻塞 ／ 端到端 | 分段：整表重建 ／ 重算（其中累计曲线） | 改「时间」格（改前本来就只重算不重画表） |
    |---|---|---|---|---|
    | 67 行（预设 `plan_zanfei`） | 9,867 / 6,059 | **137.3ms ／ 164.6ms** | 21.5 ／ 115.3（**94.6**） | 42.3 ／ 58.4（曲线 24.6） |
    | 268 行（`loopCopyAxis` 整段循环复制 ×4） | 28,407 / 23,645（td 4,288 / input 2,984 / **option 8,376**） | **490.7ms ／ 554.5ms** | 89.1 ／ 406.9（**367**） | 81 ／ 118（曲线 44.2） |
    **★ 本次最值钱的发现**：整表真正贵的**不是它自己那 21~89ms**（纯 `innerHTML` 赋值实测 12ms ／ 54.8 万字符），而是它把紧随其后的**累计曲线**从 24.6／44.2ms 拖到 **94.6／367ms**（67 行 3.8 倍、268 行 8.3 倍）—— 轴表节点一作废，文档布局跟着作废，ECharts 在 `setOption` 里读容器尺寸时被强制同步重排，这笔账全记在图表段上。**所以「不再整表重建」省下的远超 innerHTML 本身**。
    另两条改前靶子：268 行**同一帧连改 20 格**（拖拽改数 / 一行多格连改 / 批量粘贴）= **dispatch 10,915ms、端到端 11,219.6ms**（20 条全链路一条不落，主线程整段冻住）；「倍率」格里打字提交后 `document.activeElement` 变成 **BODY**（连同光标选区一起冲掉），且**其余 66 行的 `tr` 对象全被换掉**（未变 0 ／ 被换 66）。
    改后同一条电池（节点数一字不差 6,059 ／ 23,645）：67 行 **0.1 ／ 59.2ms**（局部更新 3.5 + 重算 40.8，曲线 24.1）、268 行 **0.1 ／ 116.5ms**（局部更新 10.8 + 重算 70.7，**曲线 38.7**）、20 格连改 **dispatch 0.1ms ／ 端到端 96.4ms**（`merged:19`、链路 20→1、整表 0 次）、改一格只换那一行（其余 66 行 tr 一个没动）、焦点回到同一行同一格（文本格连选区 `[3,5]` 都原样）。
  · **改法（①②，③ 虚拟滚动按报告建议单独立项，本次不做）**：
    ① **rAF 合帧**：新增调度器 `UI_TICK`/`UI_PERF` + `uiSchedule()`/`uiFlush()`；行内控件与「近似开关/手填框、轴级输入三件套、资源自动开关、条件列（行内与全轴）、伤害类型/不吃增伤、模态切换」这些高频入口改成**只排期**（`AxisUi.cell()` / `AxisUi.recalc()`），`recalc()` 一律排在重绘**之后**；排期入口在**拿不到真 rAF id 的环境里当场同步执行**（回归探针的 `requestAnimationFrame: () => 0` 永不回调，不同步兜底会把 438 项既有断言全打挂）。
    ② **局部行更新**：把 `.map()` 里的行模板提成 `axisRowHtml(r, idx)`（模板**一字未改**）；新增 `axisRowsDiff()`（纯函数：行数/行身份变了 → 整表；否则只报下标不同的行）、`patchAxisRows()`（只 `replaceChild` 变化的那一几行）、`setInnerHtmlKeepFocus()` + `captureFocus()`/`restoreFocus()`（按「**行号 + 行内第几个 input/select + tag/type**」找回复原控件与光标选区）；四条汇总条（`resAutoBar`/`condBar`/`axisInBar`/`approxBar`）也收进 `renderAxisBars()`，**HTML 与上次相同就不写 DOM**。
    **行数/行序变化、载入方案、导入、初始化仍走 `renderAxisTable()` 整表重建**（正确性优先，别拿 diff 去猜结构变了）。
  · **不动**：引擎段、`data\`、`SAVE_VER`（仍 = 2，存档字段一个没加）、`recalc()` 内部顺序与 `saveState()` 节流、累计曲线（v435 R5）、两条预设基线。
  · **验收（原文存 `_work\r7-final-*.txt`）**：测试 **438 → 446 项全部通过**（新增 C436~C443 共 8 项：`axisRowsDiff` 纯函数、局部更新只换变化的行且**现网 DOM == 同刻整表重建**、同一帧 20 次改动只跑 **1** 条链路且**当场见效不靠手点**、三档排期入口 `{table,recalc,save,raf}` 分工、**时间不进行身份签名**、轴表渲染产物与改前**逐字节等价**（拿 `_backup` 里的改前行模板现算再比归一化长度 + FNV32）…）｜基准 **862/862 通过、漂移 0**（闸2 反向自证 5/5 抓到）｜schema **S0~S5 硬错误 0**（W 共 74 = S3 73 / S4 1，与改前一字不差）｜audit-duplicates **⑥=无 ⑦=无**｜audit-role-branches `--strict` **0**。
  · **等价性与回归（真浏览器）**：同一串 **23 步** UI 动作（倍率 / 时间 / 次数 / 消耗 / 资源 / 技能 / 备注 / 近似勾选 / 进战行 / 轴表折叠 / 折叠后再改 / 加行 / 删行 / 换序 / 轴级输入 / 目标阶级 / 循环复制 / 载入两套方案…）在改前与改后各跑一遍，**每步比 `#axisBody` 的 innerHTML 指纹（只把内联事件名归一化掉）＋ `LAST_RES.cum` 原始浮点 → 23 步全等**（`_work\r7-trace-ab.txt`）；派单点名的四件既有交互另用 `PERF.reg3()` 定点复测（`_work\r7-reg3-ab.txt`）：近似就地勾选 → 立即重算 → 改回**逐位还原**（改后焦点仍留在该勾选框上，改前掉 **BODY**）、轴级输入三件套改完「（现在：…）」同步 + 存档 `AXISIN`/`TARGET` 落档 + 逐位还原（存档长度两版都是 **23,988** 字符）、A1 `[进战]` 伪技能行命中 **67 → 66**（只记时刻**不产生命中**）且改回逐位还原、`🎯 轴级输入` 与 `⚠ 近似机制` 两条汇总条文本 / 计数同步。
  · **存档兼容**：`SAVE_VER` **不动（仍 2）**——没加字段没改结构就不该动（存档里的字段名是 `v`）；**改前存的档**（预设轴 + 268 行长轴 + 行内手填近似 + 轴级输入 + 20 条方案 + 目标面板六档）在改后页面打开 → `axisState` 与五条全局**逐位相同**、KPI 全等、**16,324 字符档原样写回、FNV32 一字不差**；反向（改后存 → 改前读）同样。
  · **★ 2 条纪律（→ 26 号台账 §4.42）**：
    ① **局部行更新的等价判据只能是「改前 vs 改后跑同一串动作逐步比 DOM 指纹」，不能是「局部更新后的 DOM vs 同刻整表重建的 DOM」** —— 后者看着更直接，实测**误报一片**：本项目重画时机本来就分格子（「时间」格只重算 → 别的行「前置」下拉里的 `#i @t s` 滞后到下次重建；「备注」格改了根本不重画 → `value` 属性不回写），整表重建会把这些旧账一次结清，比出来的差异全是**时机差**而不是漏刷。改成跨版本逐步比之后 23 步全等，才是能拿去签字的判据。
    ② **测「焦点 / 光标选区不丢」有四个假阴性源，先排干净再下结论**：(a) `<details>` 折叠时对内部控件 `focus()` 是空操作（本项目轴表就是 `<details id="axisFold">`）；(b) 跨步骤攥着 DOM 元素引用 —— 上一步重画后它指向**脱离文档**的节点，`focus()` 空操作，会测出「焦点落在别的控件上」的假结论（改前改后都中招 → 一眼就能看出是探针的坑）；(c) **先 `setSelectionRange` 再赋 `.value`** 会被赋值把选区压成串尾（Chrome 语义）→ 必须**改值 → 设选区 → 派发事件**这个顺序，且选区要落在够长的串上；(d) **`number` 型 input 没有选区**（`selectionStart` 抛错 / `null`）→ 别拿它证「光标位置找回」，改用文本型格子（本项目条件格 `自身生命=50`）证，number 格只证「焦点回到同一行同一格的新节点」。
  · **交付**：报告 `_work\R7-轴表性能-20261122.md`（含复算步骤）；探针 `_scripts\r7-perf-probe.js`（`PERF.battery()` 一条命令跑完整套 / `trace` 逐步等价 / `reg3` 既有交互定点回归）；原始读数 `_work\r7-battery-pre.json`、`_work\r7-battery-post.json`、`_work\r7-trace-ab.txt`、`_work\r7-reg3-ab.txt`、`_work\r7-final-summaries.json`；备份 `_backup\v436-R7性能\pre\`（改前整份 html + `test-engine.mjs` + `MEMORY.md` + 探针）与 `post\`；提交 **`5b51ca7`**（父 `0fccae6` = v435 · 7 文件 +1,881 / −58；本行哈希由紧随其后的纯文档提交记录，与 v435 同一手法，其中 `WORKLOG.md` 只 1 行、行尾风格未动）。收尾按现行口径到「验收全绿 + git 提交」为止：**不跑 `pack.mjs`、不出 zip**（已停用），本次**不做任何手机端 UI**。

- 2026-11-21 **v435 · 累计曲线按结算时刻归并（审视报告 R5）—— 纯 UI 层，引擎 / `data\` 0 改动**
  · **派单**（数字助理）：`_work\现状审视报告-20261121.md` R5（复核属实）。**问题**：`recalc()` 画累计曲线时把**整轴的效应伤害合计 `effTotal` 当常数**加在每个时间点上（html:13757 `res.cumSeries.map(p => ({ t: p.t, cum: p.cum + res.effTotal }))`）→ 曲线从 0 秒起就背着全轴效应伤害（早段虚高、形状失真）。**KPI 总额本身是对的**（`res.cum += res.effTotal`），错的只有曲线的时效形状。
  · **数据基础**：`effDetail` 每条自带结算时刻 `t` 与伤害 `dmg`（引擎 8323~8326 等六处 push）→ **不需要动引擎**，纯 UI 归并。
  · **改法**：新增 UI 层函数 **`effCumSeries(series, detail, effTotal)`**（紧挨 `recalc()` 上方），按 `t` 排序做**前缀和**，曲线上每个点只累计「该时刻及之前已结算」的效应伤害；**末点用引擎给的 `effTotal` 收口**（Σ 明细与 `effTotal` 是两条浮点累加路径，用 `effTotal` 才能与 KPI 总额**逐位相同**）。**点数与横轴范围不变**（点集合 = 直伤命中时刻；实测效应结算时刻全部落在曲线点上）→ 色带 `renderBuffStrip(res, maxT)` 的像素对齐不受影响。
  · **依赖排查**：`cumSeries` 的读者**只有** `renderCum()`（12479 取 `maxT` / 12483 取点 / tooltip 显示该点 y）与过滤条重绘（12310/12312 读 `LAST_RES`）；**没有** CSV 导出、图例、tooltip 依赖那个常数偏移；`saveState()` 不序列化 `cumSeries` → 存档零影响。
  · **验收（本会话可用通道实跑）**：测试 **437 → 438 项全部通过**（新增 **C435**，一次守六件：逐点 == 前缀和 / 末点 `=== res.cum` **逐位** / 各点非降 + 点数与时刻集合与引擎原样一致 / 首点不再背全额 / 今折守 `effTotal=0` → 曲线 71 点与引擎逐位相同 / 合成数据四分支 `[100,253,410,110,10,15]`；**反向自证 = 把 `effCumSeries` 临时换回旧的常数加法 → 逐点前缀和被抓到**，且旧写法下「末点 == 总额」仍为真 → 只靠末点抓不住这个 bug）｜两条基线 **1,091,342.4458043193 / 2,481,430.8704660772 逐位不动**（`effTotal` 亦逐位 = 27,471.980822622103）｜基准 **862/862 漂移 0**（闸2 反向自证 5/5）｜schema **S0~S5 H=0**（W S3 73 / S4 1 / S5 0 未增）｜audit **⑥=0 ⑦=0**｜**真浏览器**（file:// + 本地 echarts）赞菲光 `seriesLen 67`、首点 `[0.18, 17592]`、末点 `[24.9, 2481431]`、单调 true、`lastEqKpi` true、`#__errBox` 不存在；今折守 71 点逐位等于引擎原样、无异常。备份 `_backup\v435-累计曲线时效\pre\`；报告 `_work\审视R5-累计曲线时效报告-20261121.md`；提交 **`c21396f`**（父 `3b28820`）。
  · **★ 1 条纪律（26 号 §4.41，D159）**：**「把汇总量当常数加到时间序列上」这类失真，测试必须逐点比、且末点要用官方合计收口** —— ① 常数偏移**同时满足**「末点 == 总额」与「序列单调不减」两条最自然的断言（本次实测旧写法下两条都为真），只有「逐点 == 该时刻及之前的前缀和」抓得住；② 末点取引擎给的那个合计而不是明细求和（两条浮点累加路径末位可差 1ulp，复用同一个量才做得到 `===` 逐位）；③ 改 y 值时**别顺手加插值点**（点数一变牵动横轴 `maxT`、与它对齐的色带/点带、tooltip 最近事件匹配三处，先实测新旧时刻集合是否相同）；④ 展示文案（hint/图例）与被修的失真同源，算法改了说明也要改。

- 2026-11-21 **v434.2 · 口径变更：停用 zip 打包与手机版重建（纯文档批，代码 / 数据 / html / 脚本 0 改动）**
  · **用户决定（2026-11-21）**：以后**不再打 zip 交付包，也不再管手机版 html**。理由：电脑版 UI 还没稳定；手机版是否适合用 html 方式传播，要等电脑版稳定后再评估。**现行口径一句话**：**收尾只做到「验收全绿 + git 提交」为止；zip 打包与手机版重建已停用**。措辞要求 = **一次说死，不留「要不要做」的判断成本**（→ 26 号台账 §4.40 **D158**）。
  · **清掉的规则性表述（只动「要求以后怎么做」的句子）**：`AGENTS.md` 3 处（① 「跑法」清单里 `node _scripts/pack.mjs` 那一行**整条摘掉**，原地改写停用口径两行；② 「**交付惯例（2026-11-19 起 · 用户明确要求）：每次 git 提交后跑 pack.mjs…**」整段 6 行**改写**成「收尾口径（已停用）」三条；③ 顶部「最新进度」加 v434.2 行）｜`_memory\MEMORY.md` §三 铁律加一条｜`机制交流\96-打包惯例与脚本.md` 与 `机制交流\95-手机版单文件计算器.md` **顶部各加一段停用标注**（正文保留：将来真要评估传播形态时它就是脚本用法手册）｜`技能草稿\ww-change-acceptance\SKILL.md`（§0 验收定义 + §5 备份与提交 + §8 自检清单）与 `技能草稿\ww-mechanic-intake\SKILL.md`（§13 收尾）写明「打包 / 手机版不属于收尾」｜`.gitignore` 只改 zip 那条的**注释**（忽略规则本身照旧，历史包继续不入库）｜`_memory\WORKLOG.md` 加一行 v434.2 任务记录（不是规则，是台账）。
  · **一字未改的历史事实（示例）**：`AGENTS.md` 进度表 v423~v434 各行末尾的「交付包 `鸣潮伤害计算器-vNNN-日期.zip`」；本节 v423 那条「**交付惯例：新增 `_scripts\pack.mjs`**」及其「用法 / 命名 / 排除 / 纪律：zip 不进 git 但**必须留在磁盘上**」全部保留（那是 2026-11-19 的记录）；v427 条里的「要求…+ git 提交 + `pack.mjs`」、v434 条里的「pack 成功、zip 确含 echarts（1005.1 KB）」；`机制交流\100 / 101 / 102 / 104 / 105 / 106 / 107 / 109 / 110` 各批报告的「交付包」行；`_memory\WORKLOG.md` 的 v422 打包惯例行；`_backup\`／`_work\`／`_export\` 一律不动。
  · **脚本与产物**：`_scripts\pack.mjs` **保留、逻辑一字未改**（只是从收尾流程里摘出去）；`_export\`（手机版产物目录）与 `serve.py`、`_scripts\build_final.py` 等一律不碰。
  · **顺带清理**：删 `C:\002START\鸣潮伤害模拟器2\__pycache__\serve.cpython-313.pyc`（8,346 B，v434 那轮 `py_compile` 的临时产物，未入 git、无任何引用），空目录一并删。
  · **登记不删（删除属破坏性操作，等用户点头）**：根目录 `鸣潮伤害计算器-v433-20261121.zip` 与 `鸣潮伤害计算器-v434-20261121.zip` 同为 **979,106 B**，17 个条目名单一致、**只有 `鸣潮伤害模拟器.html` 一条差 1 个字节**（头注释里的版本号 `（v433）` vs `（v434）`；CRC32 451,682,492 / 1,401,222,411），其余 16 条逐字节相同 ⇒ v433 包是同轮重复打包的**误产物**。⚠ 派发单说的「字节完全相同」按实测更正为「差 1 字节」。
  · **验收**：`node _scripts\test-engine.mjs` → 末行 **全部通过（437 项）**（纯文档改动，项数与两条基线 **1,091,342 / 2,481,431** 实测未变）；`git status` 只含上述 md + `.gitignore` 注释，**html / `data\` / `_scripts\` 零改动**。
  · ⚠ **两个技能要重新导入才在会话里生效**：`技能草稿\*\SKILL.md` 是源文件，助手读的是用户导入后的副本 —— 本次改了源文件，需**用户在「设置 → 技能」里重新导入这两个技能草稿**，新口径才会进到以后的会话里。

- 2026-11-21 **v434.1 · 目录改名 `鸣朝伤害模拟器2` → `鸣潮伤害模拟器2`（用户决定）—— 纯路径口径修正，机制数据 / 引擎 / 基线 / 测试 0 改动**
  · **为什么**：目录名「鸣**朝**」（朝 U+671D）与主文件名「鸣**潮**伤害模拟器.html」（潮 U+6F6E）长期差一个字，是全项目 ENOENT 与路径混写的总根源（§七 那条诊断、以及「一.de 2026-11-08 迁到 C:\002START」那段记录里都同时出现过两种写法）。用户拍板：**改目录名**，与游戏正名和 HTML 文件名统一成「鸣潮」。
  · **改名动作**：`Rename-Item -LiteralPath 'C:\002START\鸣朝伤害模拟器2' -NewName '鸣潮伤害模拟器2'`；改前后核对 新路径存在 / 旧路径不存在 / HEAD 仍 `f59e216` / 无 `.git\index.lock` / 无跟踪文件改动 / 无进程持有目录句柄（主 html 可独占读）。`.git` 随目录整体搬迁，**仓库不需要任何修复操作**。
  · **同步了哪些引用**（只替换**指向本工作区的活路径**，正则 `(?<=002START)[\\/]+鸣朝伤害模拟器2`，按原样保留 `\` / `/` / `\\` 三种转义风格）：**60 个文件 / 279 处** = `机制交流\*.md` 52 个（259 处）+ `_memory\` 4 个（10 处：MEMORY／WORKLOG／协作约定／HANDOFF）+ `技能草稿\ww-*\SKILL.md` 2 个（6 处）+ `AGENTS.md`（3 处）+ `data\_manifest.js` 的 `workspace` 字段（1 处，**只有这一处非文档**，是元信息不是机制数据）。
  · **有意不改的（红线）**：`_backup\**`（335 文件）、`_work\**`、`_export\**` 等历史产物；所有 `C:\001STAR\鸣朝伤害模拟器2` 旧盘引用（AGENTS 开头、MEMORY §七 与「一.de」、WORKLOG、HANDOFF、`_tmp\*.mjs` 16 个一次性脚本、`_vendor\**` npm 日志）；以及报告里「当时发生的事实」文本（如「把鸣朝打成鸣潮导致 ENOENT」这类诊断叙述）—— **改了反而失真**，只在其上方加现状标注，不改写原文。
  · **`serve.py` 与 `_scripts\*` 一行都没改**：2026-11-08 那批已把它们改成按脚本位置自推导项目根（`import.meta.url` / `__dirname`；`serve.py` 用 `os.path.dirname(os.path.abspath(__file__))`），全库 `grep 001STAR _scripts` 为空 → 本次改名对这些脚本**零影响**，恰好实证了那条设计的价值。
  · **★ 登记未改的旧名（下一步单独处理）**：① **`_vendor\domtest\` 六个脚本**（`run.mjs`／`click.mjs`／`structure.mjs`／`verify-css.mjs`／`withstate.mjs`／`withstate2.mjs`）仍写死 `C:/001STAR/鸣朝伤害模拟器2`（`ROOT` 常量 + `file:///` url）—— **盘符与目录名两处都旧**，属另一批待修；**✅ 2026-11-22 v438 已修**（路径改按脚本位置自推导、数据清单改成现场解析 html 的 `<script src>`、新增 `check-paths`／`check-data-list`／`smoke`／`run-all`／`README`，9 支 64 项断言全绿约 10 秒）。⚠ 复核时更正一条：**停用盘副本 `C:\001STAR\鸣朝伤害模拟器2` 至今还在**（11-08 快照，html 520,286 B vs 当前 902,153 B），所以这 6 支改前的真实行为不是「跑不起来」，而是**悄悄读半年前的旧页面并 exit 0（假绿：标题还是「赞菲守示例」、稳定报 `chart.off is not a function`、`withstate` 挂死）** —— 比崩更坏；详见 `_work\审视R6-domtest修复报告-20261122.md` 与 26 号 §4.43 **D164**；② `_tmp\` 16 个一次性历史脚本（同为 `001STAR` 绝对路径，属过程产物，建议整目录归档或删除而非改名）；③ `_vendor\afyg-app\wuwa-afyg-tool-main\.tmp\repro.ts` 一处；④ 根目录那个空的同名嵌套子目录，现在是 `鸣潮伤害模拟器2\鸣朝伤害模拟器2`（内层旧名残留，0 项，git 不跟踪，建议用户确认后删）。
  · **验收（新路径实跑）**：`node _scripts\test-engine.mjs` → **全部通过 (437 项)**，C5 两条基线 **今折守 1,091,342 ／ 赞菲光 2,481,431 逐位相符**（与 v434 完全一致，一位没动）｜`node _scripts\schema-check.mjs` → **「结论：结构契约通过」**（S3/S4 警告为既有存量，未增）｜`node _scripts\audit-duplicates.mjs` → **⑥（无）／⑦（无）**｜`git status --short` → 59 个跟踪文件 M（273 insertions / 273 deletions，另有 6 处在未跟踪的 111 号里，合计 279）+ 改名前就有的 2 条未跟踪项（`_export/`、`机制交流/111-*.md`）；`git log --oneline -3` HEAD 仍 `f59e216`。
  · **回退通路**：60 个被改文件的改前版本 → `C:\002START\.jxai\tmp\rename-backup\pre-rename-60files.zip`；目录本身 `Rename-Item` 反向改回即可；被跟踪文件另有 `git checkout HEAD -- <文件>` 与 write/edit 自动快照两条通路。
  · ⚠ **改名做不到的一件事（如实告知，不是漏改）**：历史会话记录里的 workspace 字段仍写旧名 `鸣朝伤害模拟器2`（存在受保护的程序数据库里，AI 无权限改），**点开旧会话可能提示「路径不存在」**；同理，**已安装的两个用户技能**（`ww-change-acceptance`／`ww-mechanic-intake`）的 description 里也是旧路径 —— 项目内的源文件 `技能草稿\*\SKILL.md` 已改新名，要生效需**用户重新导入一次技能草稿**（助手自身的配置目录 AI 不能写）。
- 2026-11-21 **v434 · 审视批 1 小修（R1 echarts 本地化 / R4 serve.py Origin 白名单 / R8 陈旧注释与标题 / R9 弹窗换行符）—— 引擎/data 零改动，两条基线一位不动**
  · **派单**（数字助理）：`_work\现状审视报告-20261121.md` + `_work\审视报告复核-20261121.md` 的**批 1 小修四条**（全部零基线风险）；边界 = 只改这四条，不动引擎计算/机制数据/基线。**前提：改动会话命令执行通道损坏**（run_command/run_python 假报成功，复核报告 §0 已双会话确证）→ 全程只用文件工具改与静态复核，**验收由数字助理走另一条可用通道实跑**。
  · **R1 echarts 本地化**：echarts 5.5.0 落 `data\vendor\echarts.min.js`（1,029,203 B，派发方下载核实）；html:67 外链 CDN → `<script defer src="data/vendor/echarts.min.js" onload="try{recalc()}catch(e){}"></script>`。**onload 补画是必须的**（本批真踩到的坑，→ **D157**）：全页无 DOMContentLoaded/window.onload/load 监听，boot 的 recalc 在主内联脚本解析期同步跑；`typeof echarts === "undefined"` 降级（12481/12546）只保「不报错」，**不会在 echarts 迟到后补画** → 纯 defer 会让曲线/饼图空白到用户第一次交互。defer 脚本在解析完成后执行、load 事件随后触发，此时全局 `recalc`（13744）已定义 → onload 补一次 recalc 图表必现（代价 = 启动多一次全量重算，桌面约 60ms 量级）；加载失败则 onload 不触发、走原降级。pack.mjs 从 HTML 扫 `<script src>` 自动收依赖（正则对 defer/onload 属性照常命中、`data\vendor` 不在排除目录）→ **零清单维护**，远程依赖 **1 → 0**，zip +约 1MB。12481/12546 两处「CDN 未加载」注释同步。
  · **R4 serve.py Origin 白名单**：新增 `_origins_for(port)` = `{"null", "http://127.0.0.1:<port>", "http://localhost:<port>"}`；`Handler.allowed_origins` 默认 8777 兜底、`__main__` 按**实际启动端口**覆盖（不写死）。`origin_ok()`：无 Origin 头放行（curl/脚本等非浏览器请求，不构成跨域攻击面）；带 Origin 一律查白名单（浏览器不允许网页脚本伪造 Origin）。`do_POST /api/save` 在读请求体之前先查、不合 403；`do_OPTIONS` 预检同挡；`end_headers` 删无差别 `Access-Control-Allow-Origin: *`，改对白名单内 Origin 回显 + `Vary: Origin`（file:// 的 `null` 原样回显，保存响应可读）。**两种正常使用方式不受影响**：file:// 双击（Origin: null，页面 POST 到 127.0.0.1:8777，html:13323）与本机 http（同源 /api/save，html:13322）。localhost 入白名单属「本机 http」的正常打开方式，无安全折损。
  · **R8 陈旧注释与标题**：html:3 v356→v434；:12 主脚本行号「约 2000~8640」→ 实测 **2089–13980**（★ 审视报告/派发口径「2089–14419」不准：14419 是**文件末行**，主内联 `</script>` 在 **13980**，其后是弹窗 HTML 与末尾样式）；:16 数据层「约 2000 行起」→「主脚本 2089 行起；源数据外置 data/*.js」；:47「164 项」→「项数以最后一行『全部通过（N 项）』实测为准」；:64 title 与 :1707 顶栏副标题「赞菲守示例」→「今折守 / 赞菲光示例」。其余「赞菲守」（2063/2377/2495/2499/2513/11882）是源 xlsx《赞菲守_珂折守_椿洛守伤害对比.xlsx》文件名引用与历史出处注释，**刻意保留**；散落「v356」为功能引入版本标记，保留。
  · **R9 弹窗换行符**：importSingleFile 的 alert/confirm 共 **4 行 5 处** `\\n`→`\n`（html:13706×2 / 13709 / 13719 / 13720），弹窗从显示字面「\n」变真换行；改后全文件 grep `\\n` 0 命中。
  · **顺带（收尾轮）**：serve.py 模块 docstring 改 **raw 字符串**（`r"""`；py_compile 实测有 `SyntaxWarning: invalid escape sequence '\*'`，docstring 里 `data\*.js`/`_backup\data历史\<…>` 的裸反斜杠全部消掉）；pack.mjs 头注释「远程依赖只有 ECharts CDN 一个」同步成本地化事实（当前远程依赖 0）。
  · **数字/验收（数字助理可用通道实跑，非改动会话自测）**：测试 **437 项全部通过**（项数不变，末行口径）｜C5 两条基线 **今折守 1,091,342 / 赞菲光 2,481,431 逐位相符**｜基准 **862/862 漂移 0**｜schema「结构契约通过」｜audit ⑥⑦=（无）｜pack 成功、zip 确含 `data\vendor\echarts.min.js`（1005.1 KB）。引擎段（window.Engine/Mech/TL）与 data\ 机制数据**一字未动**；HTML 全部行内替换、总行数不变（14,419）。
  · **★ 1 条纪律（26 号 §4.39，D157）**：**defer 外链改本地时，降级判断只保「不报错」不保「补画」，必须 onload 补一次 recalc**。
  · **登记不改**：html:13323 file:// 保存端口写死 8777（自定义端口 + file:// 打开时保存仍打 8777，改前就有的限制）；html:13610/13697 `/\\./g` 正则本意是替换点号、实际匹配「反斜杠+任意字符」，但生成与查找两处同式、id 两边一致，非功能 bug。
  · 备份 `_backup\v434-审视批1\pre\`（serve.py 全文 + HTML 全部 13 个被改行原文 + README；命令通道坏做不了 880KB 整文件字节拷贝，完整回滚走 git HEAD `f1aa0fd` / write-edit 自动快照 / 逐行还原三条通路）；报告 `_work\审视批1-小修报告-20261121.md`。git 提交与 v434 pack 由数字助理安排。
- 2026-11-21 **v433 · 未建模机制批 4「收尾批」—— 窗口族 3 条 + 轴级输入 1 条 + `stack` 登记项 2 条；A 类 69 条全部有结论**
  · **派单**（数字助理）：103 号 §5 **批 4 收尾批**，三类工作面 ① A 类剩余能做的 4 条（A11/A26/A44/A46）② 因批 3 的 `stack` 到位而能接的登记项（98 号里「原本卡在层数原语」的那批）③ 剩余 22 条里「接不了/不做」的逐条给最终结论，让清单收敛成「剩下的都是明确不做的」；要求每条先核 `_appfeng-cache\` 原文（103 号累计被查出 14 处写错）。
  · **① 窗口族 3 条 + 轴级输入 1 条（4/4 做完）**：
    **A46 漂泊者-气动【碧霄断行】**（`1406.json` skill[1]：移除目标**全部**【光噪/虚湮/聚爆/霜渐/电磁】，**每移除1层换1层【风蚀】**）→ `DATA_STATES.漂泊者-气动` **两条规则**：带 `if`（五种层数和 > 0）的 `target:{name:"风蚀效应", effect:true}` + `targets` 逐个清零（★ 引擎 `stackAdd` 对 `n=0` 走 `n||1` → 传 0 会变成 +1，必须用 `if` 挡住 → **D155**）。
    **A11 相里要 专武诸方玄枢「施放共鸣技能 → 该效果延长 5 秒，最多 3 次」** → 新引擎原语 **`buff[].extend = {cast, plus, max}`**（`TL.triggerBuffs` 主循环之后的第二遍：窗口未过期 + 本次激活次数 < max → `end += plus`），`data\武器-数据.js` 诸方玄枢 5 阶各加 `extend`。
    **A44 漂泊者-导电 延奏【殷殷其雷】电髓「附加异常效应后，消耗电髓 → 全伤加深 25%/14 秒」** → 静态条目降级成 **20 秒标记**（`zone:"utility"`）+ `on:"effectNotice"` 规则（**真的附加那一刻**开窗、`forChr:["{evChr}"]` 给触发者、`buff[].off` 消耗电髓）+ `res.dmUntil` 记存续期（★ `hasBuff` 不看窗口 → **D154**）。
    **A26 夏空【交响诗·主音】颜色（绿=风蚀 / 黄=光噪）** → 轴级输入 **`xkMain`** + 技能级 **`applyEffectAlt`** + 引擎唯一读点 **`applyEffectOf(sd)`**（四处判据统一：结算 / `skillEffectNames` / `when.effAny` / `when.applied` → **D156**）。
  · **② 因 `stack` 到位的 2 条登记项（接掉并移出 98 号）**：`stack_max`（批 3 已把 19 条落成真层数，它列名的 7 处全覆盖）｜`luosela_film`（`DATA_STATES.洛瑟菈.stack`：胶卷/变焦 **30 秒真窗口 + 到点清零**，变焦每层 +10% 声骸爆伤改由 `stack.jiao.buff` 出）。98 号页头/§0/§0.3/§9.11/§10.1/§11.3 全部同步，新增 **§18** 说明。
  · **③ 剩余 22 条 → 18 条「明确不做」逐条定死**（103 号 §6 全部重写）：门槛型/不进 KPI **5**（A29/A38/A47/A52/A58）｜0 数字整理 **2**（A45/A50）｜一手原文缺 **2**（A30/A48）｜结构表达不了 **5**（A03/A25/A37/A39/A49）｜口径题 **4**（A08/A12/A35/A42）。⇒ **A 类 69 条全部有结论**（实做 50 + 明确不做 18 + 批 1c 核实已做 1）。
  · **★ 本批又查出 103 号 5 处写错（累计 19 处）**：A46「各 1 层/换 1 层」→ 原文是「**全部层数**」（**直接决定接线数值**）｜A37「原文不在本仓库」→ **错**，原文就在 `data\声骸-套装.js` 第 27 行（`yyynzw`）｜A52「原文没给数」→ **错**，原文写了「上限4点、普攻命中 +1」｜A58「消耗侧无量」→ **不准确**（原文「达到 800 点并清空」）｜A42「原文自相矛盾」→ 措辞过重（C2 与共鸣回路说的是不同东西）。
  · **数字（全部实测）**：两条预设基线 **今折守 1,091,342 / 赞菲光 2,481,431 一位不动**｜**基准 862/862 零重锁**｜`DATA_APPROX` **31 → 29**（移出 2 条、**不新增**；11 接线 / 18 登记）｜静态 BUFFS **469 不变**｜分级 A1·B13·C11·D35 不变。四条 A 类都是 0 的原因 = 4 个角色都不在预设两队、且各自的卡没踩到那条机制（**探针断言都在 C430~C433，改坏立刻红**：C430 就抓到过 `n||1`）。
  · **验收**：测试 **432 → 437**（+C430 碧霄断行 / +C431 窗口延长 / +C432 电髓 / +C433 主音颜色 / +C434 近似清单移出 2 条；改 C297 电髓口径、C343 洛瑟菈 stack 到期 2 条断言、C416 轴级输入多一项 `xkMain`）｜schema **S0~S5 H=0**（W S3 73 / S4 1 / S5 0，未增）｜audit ⑥=0 ⑦=0｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS 469 / 引擎分支 0）。备份 `_backup\v433-未建模批4\pre\`；报告 `机制交流\110-未建模批4收尾报告.md`；交付 `鸣潮伤害计算器-v433-20261121.zip`。
  · **★ 3 条纪律（26 号 §4.37，D154~D156）**：**D154** `hasBuff(id)` 不看窗口（`buffMap` 过期不删）→ 「标记还活着吗」必须另存截止时刻资源｜**D155** `stackAdd` 对 `n=0` 会 +1 → 「移除 0 层就换 0 层」必须用 `if` 挡｜**D156** 同一件事的多个判据收成一个函数（`applyEffectOf`），schema-check 的轴级输入双向对账要认动态 key（`applyEffectAlt.key`）。
  · **口径待办（本批发现，不改）**：武器 `trig` 的「施放 X」现在按 **伤害类型 ∪ 施放类型** 判（`_evTypes`），按 D133 严格应只认**施放类型** —— 影响面 = 全库 60+ 把武器的触发型谐振，单独立项。
- 2026-11-20 **v432 · 未建模机制批 3「层数族」—— 新增通用原语 `stack`，19 条「可叠 N 层」从按满层写死改成真层数；两条预设基线一位不动**
  · **派单**（数字助理）：103 号 §5 批 3 的 **16 条**层数族（最大、最容易改错数字的一块）；要求 ① 先写只读探针量化「现在按满层 → 改成真实层数差多少」② 层数累积/衰减做成**通用原语**（参考 `tick`/`chase`/`seq`，**不许按角色名开分支**）③ 逐条归因 + 基准卡 from→to ④ 原文没给的数按既定口径（开关默认开 + 手填 + 轴行勾选 + `DATA_APPROX`）；并顺带复核 107 号登记的**赞妮【灼焰形态】8 秒 vs 原文 20 秒**。
  · **原语 `stack`（`DATA_STATES[x].stack`，引擎 +约 190 行、0 处按角色名分支）**：层数**就是资源** `res.<层名>`（`gain`/`set`/`clear`/`take` 老原语直接用，`max` 可写表达式 = 按链开关）；`decay` 三型 —— `refresh`（叠满刷新）/ `layer`（**逐层独立计时**，卡提希娅「叠加时不刷新」）/ `none`（不衰减）；`buff[]` 每条 = **值 `per × 当前层数`**、窗口 `[首层时刻, until]` 的生效 buff，层数归零/`min`/`if` 不满足即撤。入口 **`Mech.stackStep`**，调用点固定在 `fieldGate` 之后、`nowActive` 快照**之前**（**位置是契约**，D149）。三处接线：`initTeam`（`res∪stack` 合成 `resDef` + `st.stk` 簿记）/ `_set`（写层数时 `_stackSync` 记计时）/ `schema-check` S5（资源白名单 `res ∪ stack`）。
  · **实做 19 条**（`data\机制-状态.js` 19 条 `stack` + 26 条规则；`增益-BUFFS.js` 删 **23 条**满层条目，492 → 469）：今汐 C1 惊蛰（消耗型：普攻凌霄/逐天取月 +1，惊龙破空消耗全部、每层 +20%）/ C3 谪仙（变1 +1，每层攻击 +25%，2 层 20s）｜奥古斯塔【以众愿为冕】（上限 **1/2/4 按链**，导电 +15%/层、C1 爆伤 +15%/层、C2 暴击 +20%/层；延奏 1 层 / C1 变奏 1 层 / C6 重击 2 层 1 秒 ICD；z51 清空）｜洛可可 C2（3 层 ×10% 全队湮灭 + **满层额外 10%**）｜丹瑾 C1 朱蚀之刻（6 层 ×5%，获取要看目标标记 → 近似项 `dj_zhushi`）｜秧秧·玄翎 固有【羽誓】（**0 → 有**：6 层 ×25% 爆伤，4 秒 / 获取间隔 1 秒，队伍附加虚湮触发）｜忌炎 C6 锐意之势（**不衰减**，r1 消耗、每层 +120% 倍率）+ C5 十五层｜布兰特 C1（3 层 ×20% 造成伤害）｜散华 C6｜丽贝卡 该你了｜折枝 C3 + 挥毫（两块独立层数）｜釉瑚 C6 霁青｜卡提希娅 C1 决意（**`decay:"layer"`**：30 点 1 层、≤4 层、15 秒且叠加不刷新、r1 清空；每次决意获取量原文未给 → 轴行手填 + `kqt_jueding`，缺省 120 = 旧口径）｜安可 C6 迷失羔羊（黑咩大暴走 10 秒窗内每次造成伤害 +1 层）｜相里要 睿知（顺带）｜坎特蕾拉 毒（v428 的「满层 12%」→ 每层 6%）。
  · **量化探针（派单要求「先量化再动手」）**：`.jxai\tmp\060ea298e51cfd65d4\quant.mjs`（只读，boot → 设链 → **只含该机制的最小轴** → 求和），`quant-pre.json` vs `quant-post.json` 两份留档；19 条逐条「现在 / 改后 / 差 / 差因」表见 109 号 §2。5 条 >5%（A02 −26.5% / A33 −14.0% / S18 −13.8% / A66a −12.8% / A01 −8.9%）逐条复核**都是「改前恒满层」的必然**；唯一正向 = A61 秧秧·玄翎 羽誓 **+3.22%**（0 → 有）。
  · **两条预设基线一位不动**：今折守 **1,091,342**（0；折枝 C3 要 3 链、挥毫触发点 e11/e21 在预设轴里一次没打，今汐 C1/C3 要 1/3 链）｜赞菲光 **2,481,431**（0；赞妮那条是**灼焰形态 8→20 秒**，该轴【焰光】峰值 **15 < 100** → 100/150 上限差从未生效，C429 用「上限压到 10」的反向自证证明上限确实活着 −344,577）。
  · **顺带改正（107 号 §8.1 登记项）**：赞妮【灼焰形态】`blazeUntil: t+8 → t+20`。原文 `1507.json` skill[3].skillInfo「灼焰形态持续时间 **20** 秒」；那句「8 秒」是**替换条件**（「…或灼焰形态持续8秒后，共鸣解放替换为终绝将至之刻」）。
  · **校验**：测试 **432 项全绿**（+C427 原语契约与三型衰减 / C428 逐条 15 条满层值 / C429 赞妮 20 秒；另把 **C135 C159 C160 C177 C180 C229 C250 C254 C337 C350 C405 C422** 12 条改写到新口径，全部保留反向自证）｜基准 **862/862**（**重锁 50 张**，manifest `relock.history[0]`；另人工重估 3 条对比卡区间：折枝 2 条 + 相里要 1 条）｜schema **S0~S5 H=0**（W S3 74→73 未增）｜audit ⑥=0 ⑦=0｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS **492 → 469**、分级 A1·B13·C11·D35 不变、引擎分支 0）｜`DATA_APPROX` **29 → 31**（`dj_zhushi` / `kqt_jueding` + 98 号新 §17）。备份 `_backup\v432-未建模批3层数\pre\`；报告 `机制交流\109-未建模批3层数族报告.md`；交付 `鸣潮伤害计算器-v432-20261120.zip`。
  · **★ 5 条纪律（26 号 §4.36）**：**D149** `stackStep` 的位置是契约（`nowActive` 之前、`triggerBuffs` 之后）｜**D150** 声明侧 buff 的归属必须显式（缺省 `forChr:[自己]+scope:"self"`，否则漏给全队）｜**D151** 「满层→真层数」先用**最小轴**探针量化（别拿整队基线）｜**D152** 测试里别用 `ECHO_CONFIG[中文名]` 写链数（`applyPlan` 之后可能不是双键 Proxy，用 `canonKey`）｜**D153** 覆盖「临时替换某角色声明」的测试要备份还原（C377 原本 `delete DATA_STATES['今汐']`）。
- 2026-11-20 **v431 · 未建模机制批 1c「A 类纯接线剩余项」—— 引擎 0 行、0 新原语；赞菲光 +88,554 逐条归因**
  · **派单**（数字助理）：103 号 §5 排序表的**批 1c** 扩成「A 类纯接线剩余项全清」（不碰层数原语 / 登场位 / 菲比 8 条）；要求**每条逐字核 `_appfeng-cache` 原文**（103 号已被查出 12 处写错），先把前三批做掉的划掉，剩余才是本批范围。
  · **工作面**：A 类纯接线 38 − 批 1a 8 − 批 1b 6 = **24 条** → **实做 10 / 核实「早就做了」7 / 给理由不做 7**（清单见 107 号 §1）。
  · **实做 10 条（全在 `data\`，引擎一行没改）**：① 莫特斐 基础【浮翼狂想】（普攻命中 1 发 / 重击 2 发、每 0.35 秒 1 次，`when.stype` + `by:"owner"` + `res.mtIcd`）② 赞妮 延1「造成伤害前每层【烈阳余烬】受该伤害 +10%」→ `add:{vuln:"0.1*res.ember"}` + 清层 ③ 赞妮 延1「队伍中除赞妮以外的角色对带余烬目标衍射加深 20%/20s」→ `forChr:["{team.except(self)}"]` ④ 赞妮 `e12` 补 `effect:"光噪效应"`（1 个字段 → 吃斩棘光噪加深 20%）⑤ 仇远 万钧一断「暴击 >50% → 每多 1% 登场角色爆伤 +2%（≤30%），**30 秒**」→ `panel.crit` 逐击算（`res.wjydVal` 中转 + `after` 开窗）⑥⑦ 奥古斯塔 C2/C6 阈值（100% / 150%）改成逐击读面板、**删掉两条按满额写死的静态条目**（避免双算）⑧ 景燃 C6【万鬼同行】（r1 开 15 秒窗；每次造成伤害追加 1 次 `z21` 魑魅魍魉 83.51%，间隔 1 秒 / 上限 8 次）⑨ 漂泊者-导电 归枢补 `untilLeave` ⑩ 秧秧·玄翎【恒守之誓】按 `target['虚湮效应']` 分档加深（1~3 层 10%/层 ≤30%、4~6 层 12%/层 ≤36%）。
  · **核实「其实已经做了」7 条**（103 号「现在」列是旧值）：A18 赞妮 C6 `onlySkills` 早就是四技能｜A19 斩棘时长原文**就是 14 秒**｜A24/A53/A54 三条 v392 起就有 `cond` 数值门（`needFlag` 只是「没填数值」的兜底）｜A40 琳奈 `CHAR_DB.wt` 早已是**佩枪**且有专武｜A57 卜灵阵早已 `tick.untilRes = t+24`。
  · **不做 7 条（给理由）**：A29（§9.5 门槛型 + healTotal）｜A30 / A37（**原文不在本仓库**：武器档不在角色缓存、套装数值无本地权威表）｜A38 / A39（琳奈三条门槛型资源 + 颜料场地）｜A45 / A50（重复 code 整理，0 数字、要核轴引用）。
  · **数字**：两条预设基线 **今折守 1,091,342 一位不动**｜**赞菲光 2,392,877 → 2,481,431（+88,554）** = A16 **+62,739**（延1 这一击 36,905.413 → 99,644.615，`vulnMult` 1.0 → 1.7 = 余烬 17 层）+ A17 **+25,815**（菲比/漂衍 19.27s 后吃满 20 秒窗）+ A20 **0**（预设轴无 e12），三项相加逐位吻合。
  · **验收**：测试 **422 → 429**（+C420 赞妮三条 / C421 仇远面板暴击 / C422 奥古斯塔阈值 / C423 莫特斐浮翼狂想 / C424 景燃万鬼同行 / C425 漂电归途切换 / C426 秧秧·玄翎恒守之誓，**每条带反向自证**；改 C5 基线常量、C314 append 规则数 8→10 与 `by:"owner"` 条数、C410 三处基线）｜基准 **862/862**（重锁 9 张：`rotation/plan_zanfei` + 赞妮 4 张 + 景燃@c6 + 奥古斯塔 rotation + 两张卡内的注入卡，manifest 记 from→to）｜schema **S0~S5 H=0**（W 74/1/0 未增）｜audit ⑥=0 ⑦=0｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS **494 → 492**、分级 A1·B13·C11·D35 不变、引擎分支 0）。
  · **★ 新纪律 D146~D148**：**D146** 阈值型加成改「逐击读面板」时必须同时删掉按满额写死的静态条目（否则双算），并注意 `baseline/core.mjs` 的 `hitDirect` 会把该角色从「直调路径」切到「真实模拟路径」→ 注入卡的公式口径要跟着改（`elem` 基数从 0 变成角色自带）；**D147** 目标身上的效应层数用 `target['<效应名>']` 读（由已有规则的 `target:{name, effect:true}` 写入），分档加深写成一条三元表达式；**D148** 写了 `buff` 的规则不要放 `beforeHit`（那里的 `buff` 只进诊断账本 `ledgerOnly`），要按「命中内算值 → `after` 开窗」拆两条。
  · **顺带登记**（不修）：赞妮【灼焰形态】skillInfo 是 **20 秒**而现实现 `blazeUntil = t+8`（8 秒那句原文是「替换为终绝」的条件）｜景燃【荧惑】本体那条「重击·劫魄/踏罡造成伤害时召唤 1 次（每次重击仅 1 次）」｜莫特斐 固有【节奏自由】层数｜A45/A50 重复 code。报告 `机制交流\107-未建模批1c报告.md`。


- 2026-11-20 **v430 · 未建模机制批 2「轴级输入三件套」—— 三条「缺输入口」登记项清账，默认值 = 旧口径，862 卡零重锁**
  · **派单**（数字助理）：103 号 §9 批 2 = 把「引擎缺的是输入口而不是算不清」的三条登记项一次清掉：**谐度破坏基础值档位**（1C/3C/4C）、**目标阶级**（露帕 怒涛级/海啸级）、**武器谐振层数**；要求新输入用现成的 `DATA_AXIS_FIELDS`、**默认值必须等于现状**、轴编辑处行内提示（不弹窗不跳页）、不做近似开关（98 号从「登记」改「接线」）、顺带核坎特蕾拉 A29。
  · **形态**：新增**轴级输入**（`data\机制-状态.js` 的 `DATA_AXIS_FIELDS._axis`，保留键、整条轴共用）＋引擎 `window.AxisIn`（`val/set/reset/html/describe`）＋表达式侧 `axisVal('<key>')`＋轴表顶部行内条 `#axisInBar`（标题「🎯 轴级输入（目标 / 武器；整条轴共用）」）；进存档 `AXISIN`（旧档缺 → 全默认，`SAVE_VER` 不升）；`baseline/core.mjs` 的 `restore()` 里加 `AxisIn.reset()` 防用例串味。
  · **三个默认值**（= 旧口径，本批的验收核心）：`harmCost = 4`（4C→10027）｜`targetTier = 1`（怒涛/海啸，露帕追猎那两段照给）｜`weaponLy = -1`（各效果按自己的 `ly` 上限）。
  · **顺带收敛**：处决基础值原来**两条来源**（轴 = `sd.harmBase` 10027；面板 = 逐角色 `harmCfg().harmCost`，只影响面板那行）→ 收敛成 `DATA_HARM_GAUGE.costBase`（1/3/4 = 716/2149/10027）+ 轴级输入，面板下拉改读写同一个值，`harmCfg().harmCost` 下线（旧存档里逐角色写过的不再读）。
  · **数字（非默认档，C417~C419 实测）**：处决单发 4C **68,956.890488** ｜ 3C 14,778.932648（×0.214321332 = 2149/10027）｜ 1C 4,924.018509（×0.071407201）；赞菲光整轴 2,392,877.215 →（1C）**2,328,844.343**（−64,032.872，逐位吻合）｜露帕 3 链热熔 +20% → 0（14,089.022→13,933.964）、0 链 +10% → 0（8,056.259→7,997.808），攻击 +6% 不吃阶级｜谐振满层 2,392,877.215 / 1 层 2,380,633.843 / 0 层 2,369,209.515。
  · **★ 踩到的坑（D144）**：谐振层数第一版写 `min(e.ly || 1, cap)` → `cap=0` 时把**没有层概念**的效果（菲比和光回唱的「光噪对延奏 +30%」）也归零 ⇒ 整队武器加成消失（真浏览器整轴 −545k）。改成「只缩放声明了 `ly` 的效果」后 0 层只掉 23.7k。
  · **验收**：测试 **418 → 422**（+C416 声明/默认值/行内 DOM/存档往返、+C417 处决三档、+C418 谐振层数含反向自证、+C419 露帕阶级）｜**两条预设基线一位不动（1,091,342 ｜ 2,392,877）**｜基准 **862/862 零重锁**｜schema **S0~S5 H=0**（W 74/1/0 未增，新增「轴级输入契约」5 条硬错误）｜audit ⑥=0 ⑦=0｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS 494 / 分级不变 / 引擎分支 0）｜`DATA_APPROX` **32 → 29**（移出 3 条，9 接线 / 20 登记）｜真浏览器实测三档即时重算且切回一位不差。
  · **文档**：98 号（三条改「✅ 接线 → 移出清单」+ 新增 §15，并补上一直漏掉的「秧秧·玄翎 1 项」索引行）｜103 号（§0.2/§0.3/§9.2 更新 + 新增 §9.2b 结论、§9.4 同判据的清宵/露西、§9.5 坎特蕾拉 A29 结论）｜**97 号 0 改动**（grep 过，三条从不在 97 号里）｜26 号 §4.38 + 新纪律 **D142~D145**。报告 `机制交流\106-未建模批2报告.md`。
  · **★ 本批又查出 4 处文档问题**：① 98 号 §0.3 索引表漏了秧秧·玄翎（`yyxl_onfield`）；② 103 号只登记了露帕一处的「怒涛/海啸级」判据，原文还有**清宵**（集谐干涉 → +1 层心识锁定）与**露西**（傀儡标记 → 网络后门）；③ 这三条的性质是「缺输入口」不是「缺数据」，默认值必须钉死（D143）；④ 处决档位原来有两条口径不同的来源（面板/整轴），103/98 都没提（D145）。
  · **坎特蕾拉 A29**（103 号 §9.2 多列的那条）：**真条目**（1607 skill[2]，迷离上限 5 / 颤栗上限 3 / 获取 6+3 条 / 蜃境 8 秒 / 消耗迷离治疗量都给全了），但作用全在**施放替换**（z11 / a31 本来就能直接排）与 `healTotal` → 对 KPI 0 影响，而改 `healTotal` 会与「862 张零重锁」冲突 ⇒ **本批不做**，结论写进 103 号 §9.5。

- 2026-11-20 **v427 · 97 号 D2：`gndeep`（旧字段「光噪加深」）下线 —— 等价整理，三件套自证全绿**
  · **派单**：数字助理转达「做 97 号剩下的最后一项 D2」；要求等价三件套（指纹逐字节 / 862 卡 / 两条基线）+ 隐藏读点全库排查 + 备份 `_backup\v427-gndeep下线\pre\` + git 提交 + `pack.mjs`。
  · **它是什么**：早期专用乘区名，语义 = 「**只对「本次命中本身是光噪效应」的技能**生效的加深」；后来有了通用写法 `effectdeep`（按效应名分桶），它就是那个写法的特例。
  · **改前读者（22 处引擎 + 6 处数据 + 3 处验收脚本 + 2 处生成物）**：数据 3 条（`zan_deep` 赞妮斩棘 20% / `fei_deep` 菲比延奏 100% / `fei_c2_deep` 菲比 2 链 +120%）+ `DATA_STATES.菲比.chainRefs`；
    引擎 = 累加器 / buff 循环 `case` / 加算 `case`（`Mech.hitAdds`）/ `effectDeep` 旧并入行（唯一结算点）/ `_pushTop` 谐振通路 / `effBoostOf`（**效应伤害**那条通路）/ 面板来源表两处 / 4 张展示映射（诊断·谐振界面·色带图例·`RESO_HINT`）；审计 ⑥ 白名单；生成器 exempt 卡；C335 计数。
  · **怎么下线**：三条数据改 `zone:"effectdeep" + effect:"光噪效应"`（值不动）+ chainRefs 同步；词表 `add 23→22 / buff 29→28 / all 32→31`；引擎 8 处 + 展示映射 4 处删/改；审计白名单删 `"gndeep"`（留着 = 写回旧写法仍静默放行）；exempt 卡 id 改 `effectdeep+0.20`；**新增 C404** 守四件事（数据 0 条 / 词表 22·28·31 / 引擎 `case` 0 处 / 注入实测：效应加深 ×1.200、旧字段 ×1.000、deep ×1.200，反向自证把 zone 写回即报）。
  · **为什么必然 0 差异**：全库 0 条技能写短名「光噪」（`effect:"光噪"` 0、`gn:` 0）→ 旧判据 `sdEffect==="光噪效应"||==="光噪"` 与新判据（同全名）**条件集合相同**；改前 `effectdeep["光噪效应"]` 本来就是 0 → `0+Σ` 与 `Σ` **逐位相同**（同一 buff 循环同一顺序）；`effBoostOf` 两条分支判据逐字等价。
  · **三件套实测**：指纹 `--rows` **3120 行逐字节相同**（改前/改后 SHA256 同为 `8E1562AFD75C4B9EA179A808CBFF82FFBCF3FB0D88A0D436385F79B9B6E558B1`，命中 2928 行 / 差异 0）｜基准卡 **862/862 零重锁**｜两条基线 **1,091,342 ｜ 2,392,877 一位不动**（C5 PASS 实测打印）。
  · **唯一可见变化（都不是数字）**：① `buildCalcSheet` 面板「加深」列对**另外 5 个角色**的效应加深开始显示（洛瑟菈/千咲/夏空/达妮娅/绯雪；赞菲光队 0 变化）—— 展示表，不进 KPI/卡/断言；② 谐振文本 `gndeep=…` 不再识别（数据 0 条，旧存档手填过的会静默忽略，已登记边界）；③ 图例/诊断少「光噪加深」一项。
  · **隐藏读点结论**：改后只剩 ①注释 ②id 命名遗留 `ls_c2_gndeep`/`ls_yy_gndeep`（zone 本来就是 effectdeep；**不改 id**：进指纹 `buffIds` 与基准卡）③历史产物（`_backup`/`_export\手机版`/`_scripts\_inline.js`/`afyg` 一次性脚本）。另核：`sd.gn` 从不被 `loadSkillsFor` 拷贝 → `sdEffect` 的「光噪」短名分支是死代码（数据 0 条），未动、登记可清。
  · **验收**：测试 **406 → 407**（+C404；改 C335 期望 22/28/31）｜schema **S0~S5 H=0**（W 74/1/0 未增）｜audit ⑥=0 ⑦=0｜baseline **862/862**｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS 490 / 分级 A1·B13·C11·D35 不变）。
  · **纪律**：**D131**（删一个乘区名 = 六处一起走：data + 词表三表 + 引擎两 switch + **审计白名单** + 展示映射 + 生成器/卡）｜**D132**（展示层映射也是读者：面板/诊断/图例要么跟随新写法、要么写明丢失）。
  · 报告 `机制交流\102-D2gndeep旧字段下线.md`；台账 26 号 §4.35；交付包 `鸣潮伤害计算器-v427-20261120.zip`。
  · **97 号剩余**：**D2 已完成 → 清单只剩 B1~B5 等用户三信息（Q-b/Q-c/Q-d）、A3 不做、E1 保留外推段**。

- 2026-11-19 **v426 达妮娅 B 组（97 号 B1~B5 剩余 + 3 条同源缺口）—— 开工预登记（23:24）**
  · **派单**：数字助理转达「97 号 B 组剩下的条目全部落地，不许再问用户要数」（用户已定口径：原文没给数值的 → 开关默认开 + 手填 + 轴行内就地勾，登记 98 号）。
  · **六条**（原文逐字核过 `_scripts\_appfeng-cache\1211.json`）：① 变奏【轻叩门扉】获得熵变强化·幻灭之形 12 秒（`skill[4]`，当前漏接）；
    ② 固有【伪物弥留】布景进战 黯核≥2/虚质粒子≥20、C3 强化版回满、ICD 12 秒（`skill[6]`）；③ 固有【蚀刻繁彩】熵变强化期间
    聚爆→队伍热熔+30%、集谐→队伍谐度破坏增幅+10 点（+ 偏谐值累积效率换算，上限 40）（`skill[7]`）；④ C1 进战熵变 布景 30 秒/幻灭 12 秒（`mingzuo[0]`）；
    ⑤ 熵变强化·布景之形「每秒获得 1 点虚质粒子」（0~2 链；C3 的 4 点/秒已在）（`skill[3]`）；⑥ C2·集谐「谐度破坏增幅 +20 持续 15 秒」落成窗口（`mingzuo[1]`）。
  · **顺带补 1 处漏接**：共鸣回路「施放变奏技能久疏问候！/轻叩门扉获得 1 枚【黯核】」（`skill[2]`）—— 不补它，伪物弥留给的 2 枚会把 r02
    「每枚 +150%」从手填的 3 枚误降成 2 枚（探针实测 −6,406 / −7,253 的假回归）。
  · **口径更正（用户点名）**：**偏谐值累积效率 ≠ 谐度破坏增幅**（前者百分比、后者点数）→ 97 号 Q-d 由「待拍板」改「已定」，
    `术语约定.md` §3.10 补「偏谐值累积效率」一条，98 号 §4.1/§4.2 各加一句区分。
  · **属性**：基本是**按原文补齐**（六条里没有一条是「原文没给数」）；唯一新增近似项 = `dania_etch_eff`（累积效率没有面板输入口 → 开关 + 手填）。
  · **落地**：`DATA_STATES.达妮娅` 规则 **35 → 44 条**（⑳ C1 布景进战 30s ／㉑ C1 幻灭进战 12s+攻击 buff ／㉓㉔ 伪物弥留 `on:"enter"`+`icd:12`（0~2 链补 2 枚/20 点、3 链起回满）／㉕ 变11 熵变 12s ／㉖ 变奏 +1 枚黯核 ／㉗ 蚀刻繁彩·聚爆队伍热熔 +30% ／㉘ 蚀刻繁彩·集谐队伍谐度破坏增幅 +10 点 + 换算 ／㉙ 0~2 链每秒 +1 虚质）；
    `⑨/⑫`（r02 黯核口径）改成 **`max(res.cores, resCol)`** —— 手填 = 断言「至少有 N 枚」，自动账只往上补（不改这条，起手 2 枚会把 r02 的 3 枚手填压成 2 枚，实测假回归 −6,406/−7,253）；
    C2·集谐 `da_c2_harm_{evChr}` 从「本击」改成 **`t..t+15`**（原文「持续15秒」）。
  · **数字（逐行归因，relock oldValues 47 条）**：`rotation/达妮娅@c0` 276,325 → **306,034**（+29,709 / +10.75%）、`@c1` 302,542 → **335,070**（+32,528）、
    `@c3` 438,266 → **597,654**（+159,388 / +36.37%，主因 `hits[5]` e01 因 3 链起手满核吃 C3 的 +1200%：8,496.879 → **135,483.142**）、
    `@c6` 655,975 → **956,233**（+300,258 / +45.77%，主因 C6「熵变期间攻击/热熔 +60%」从第 0 行起就成立：`hits[0]` 5,561.916 → **9,271.000**）；
    `panel/达妮娅` 38 处（r02 卡 112.01 → **448.04** = 起手 2 枚 → ×4；a04 3 链 104.51 → **1,304.51**）、`panel/穗穗` 7 处（对比卡把达妮娅 a14 当触发者：11,980.017 → **13,643.908**）、`case/达妮娅` 4 张。
    **两条预设基线一位没动：1,091,342 ｜ 2,392,877**（达妮娅不在预设两队；C5 逐位断言）。基准卡 **862/862 全绿**（重锁 10 张，`relock.oldValues` 已记旧值）。
  · **验收**：测试 **404 → 406 项**全绿（+C402 进战熵变/变奏熵变/每秒+1/C2 15s 窗口；+C403 伪物弥留 ICD/蚀刻繁彩两侧/累积效率三档/变奏+1，两条都带反向自证；
    改写 C77/C81/C101/C165/C352/C353/C394 到「起手就有资源」的新口径）｜schema **S0~S5 H=0**（S3 W74 / S4 W1 未增）｜audit ⑥=0 ⑦=0｜
    `audit-role-branches --strict` 0｜scale-basis 0｜98 号 **28 → 29 项**（C401 逐条验行内可达 + 文档同名）。
  · **备份** `_backup\v426-达妮娅B组\pre\`；探针 `.jxai\tmp\b97grpB\probe-final.mjs`（只读量化）。

- 2026-11-19 **v425 近似机制全量回扫（用户口径第 3 次落地）**（`机制交流\98-近似机制清单.md` 全文重写 = 人读版单一出处）
  · **性质**：**纯登记 + 1 处接线**。`DATA_APPROX` **10 → 28 项**（补 18：16 个角色各 1 项 + 2 条全局 `stack_max` / `res_gain_manual`）。
  · **接线**：只多了 `younuo_domain`（尤诺满月领域「获得护盾时 +1 层」→ 近似「领域内每 0.5 秒 +1 层」）——
    默认开 = **旧口径一位不差**（基线不动），关掉 → 层 10→5、加深 0.40→0.20、实测轴 **7,174.694 → 6,590.691（−584.003）**（C401 守）。
    ⚠ 记录一条坑：尤诺**自己**很多技能行会命中规则①② 的 `stype`（共鸣解放/变奏）→ 把层数刷回 5、`lastTick` 推到当下，
    所以「她自己的轴里 tick 常常不涨」是**原样继承旧口径**、不是本开关的问题；要看到 tick 得靠队友命中推进时间。
  · **菲比 `fei_qiyuan` 故意不接线**：祈愿只当「进赦罪/告解」的门槛，而两形态进入后**不退出**、`res.qy.init = 100` → 改获取口径 0 影响；
    要它有数字意义得先把 init 改 0（动 2,392,877 那条），属待拍板 Q6-1。
  · **交互补齐**：`Approx.forRow` 支持 `skills:["*"]` = 全局项锚（**任何**轴行都出提示），`rowHtml` 把全局项**合并成一行**
    （`⚠ 全局近似：[✓]武器谐振层数 [✓]长窗口条目当常驻 …`），不刷屏；用户要求的「不切页面、不弹窗就地勾」现在 28/28 全覆盖（C401 逐条验）。
  · **契约**（`schema-check` S5 新硬错误两条）：① `skills` **不许空**（空 = 只能在顶部条勾，轴行里看不到）；② `"*"` 只允许全局项（`chr` 空）用。
    测试 **403 → 404 项**（+C401：形态 / 28 条逐个「行内可达」/ 98 号文档逐条同名 / 尤诺开关差与还原）；改写 C395（全局项合并行不算泄漏）。
  · **验收**：测试 **404 项**全绿｜两条基线 **1,091,342 ｜ 2,392,877 一位没动**（28 项里 24 条登记 = 0 影响、4 条接线默认开 = 旧口径）｜
    角色基准 **862 张**全绿、漂移 0（**零重锁**）｜schema S0~S5 **H=0**（S5 W0）｜audit ⑥=0 ⑦=0。
  · **回扫口径**（写进 98 号 §11，便于以后自查）：登记 = 原文没给量 / 条件表达不了 / 实现用占位手法 / 引擎缺原语；
    不登记 = 原文有量只是没接（归 97 号「未建模」，不是近似）/ 纯功能性不影响伤害。60 角色逐个结论见 98 号 §11.3。

- 2026-11-19 **v424 批 5-2：A1 进战时刻进界面 / A2 段数改真段数 / A4 心 15% 加同奏门 / A5 补 0 链电磁卡 / C 锁暝注释 / D1 官方推荐只读表**（报告 `机制交流\101-批5-2（A1A2A4A5CD1）.md`；依据 `机制交流\97-待拍板决策清单.md`）
  · **性质**：1 项**按原文修正（A4，已量化）** + 1 项**口径统一（A2，今天 0 数字风险）** + 1 项**纯增量（A1）** + 1 项**补卡（A5）** + 1 项**只补注释（C）** + 1 项**只读展示（D1）**。**两条预设基线一位没动（1,091,342 ｜ 2,392,877）**。
  · **A1 · 轴行「重新进战」**：`ENTER_SKILL_ID="进战"` 伪技能（`pseudo:true` / `mult:0` / `noBuff:true`），`skillDef()` 直接返回它；
    `runSimulation()` 开头把这种行**摘出来**加进 `_combatAt`（与 `seed.combatAt` 取并集）并从播放轴里滤掉（`_axisPlay`；**没有这种行时 `_axisPlay === axis`**）；
    界面 `enterRowHtml()` 专用一行（倍率/资源/次数等列全「—」，备注写「第几波」，无 🔍 诊断）；`repairStaleAxis()` 的坏技能计数排除它。
    **C397 实测**：加一行「进战@16」→ 命中 6 行 / 直伤 48,993.050 **一位不动**、`combat.at [0]→[0,16]`、心 C1 结算 **1 → 2 条**（新增 t=19，霆心域 50 层）、效应伤害 49,830.200 → **121,420.486**；
    12 秒 ICD 仍守（进战 0/2/10/20 秒 → 结算时刻 **1/3/22**，8 秒那次被挡）；0 链 **0 条**（`chainMin:1`）。
  · **A4 · 心 1 链「诸相同奏 +15%」补 `onlyMode:"同奏"`**（`data\增益-BUFFS.js` 的 `xin_c1_same` 一行）：原文那 15% 写的就是「诸相同奏」两条变奏。
    **心指纹轴逐行归因**：电磁档 **c1 −5,943.431**（变3 19,833.355→17,246.396 / 变6 25,732.952→22,376.480，各 ÷1.15）、**c3 −5,943.431**、**c6 −6,492.478**（变3 21,665.536→18,839.596 / 变6 28,110.130→24,443.591）；
    **c0 与同奏 4 档 0 行**；电磁档指纹 `3b4af6c6→6cb3aac0` / `4ae4e6f4→4895aaca` / `65aa71d7→584431f3`，同奏 4 档指纹一位没变。
    **卡重锁 3 张（全 pending）**：`rotation/心@c1` 673,686→**661,620**、`@c3` 895,897→**883,831**、`@c6` 1,365,842→**1,352,662**（逐行 变3/变6 各 ÷1.15；★ 卡上差值比指纹轴大，因为两边的轴不是同一套 buff —— 见 101 号 §2.4）。
  · **A2 · 表达式 `segs` 改吃真段数**：`_segsOf()` 一处收口到 `hitSegs`（与偏谐槽同口径，26 号 D116 的「两套口径」合拢）。
    全库唯一读者 = 莫宁两条资源（`max(1,segs)`）。**0 差异四道证明**：全量指纹 2928 行里莫宁 0 行变化 ｜ 基准卡 862/862 **零重锁** ｜ 两条基线一位不动 ｜ 同轴对拍直伤逐行相同（2,539.477468）。
    **唯一可见变化 = 资源显示值**（`[a01,a11,a01]` 静质量能 20 → **60**）。⚠ **边界**：门槛型资源「本来就攒不满」的轴会因此攒满（长轴实测 z11/z21 由被挡变成功，直伤 6,771.737 → 12,876.759）—— 今天没有任何卡/轴/基线在这个状态。
  · **A5 · 「0 链电磁 35%」守门卡**：`rotation.extra` 生成 **2 张** `rotation/心@c0.elec35` / `@c1.elec35`（pending；轴 = z05 → z07 → e01 + 轴行资源 40 = 霆心域 40 层）。
    `effTotal` **29,067.617 → 34,881.140**（比值 **1.200000 = 42/35**，正是 C389 实测值），**整轴直伤两档相同（192,697）**。
    ★ 因此给 `baseline-run.mjs` **新增「整轴效应伤害」比对**（只比 cum + 逐行命中的话这张卡永不失败）；**反向自证**：`effTotal` +100 → `整轴效应伤害 期望 34981.140 实际 34881.140（差 -100.000）`、退出码 1。
    ★ 两条前置：单跑 e01 目标没有【电磁效应】→ 不结算（实测 effTotal 0）；不填资源列 → 霆心域 0 层 → 不结算。
  · **C · 锁暝 3 处只补注释**（`DATA_DUET.gates`）：C1「最多对 4 层生效」= **用层数上限夹 4**（非逐层裁切，裁切归属 `suo_c6_cap`）；C2 账本**无逐层 id**；
    C3 的 `icd:25` 在「同时 1 层 + 窗口 30 秒」下**恒不阻塞**（不是近似、是恒不触发）。**逻辑一字未改**，三处 ⚠「上限抬到 5 层 / 可提供抬到 2 层必须复核」都写进注释。
  · **D1 · 官方推荐配装只读展示表**：新文件 `data\声骸-推荐.js`（`window.DATA_SET_RECOMMEND`，**65 角色 = official 63 + manual 2**，数据逐字照录 `机制交流\38-官方推荐配装抓取.md` 表 A/表 B：推荐套装 + 与 appfeng 核对 + COST 分配/主词条/推荐副词条）；
    生成器 `_scripts\gen_set_recommend.py`（打印 7 条 appfeng 分歧：洛可可/清宵/穗穗/弗洛洛/秧秧/釉瑚/渊武）；
    界面 `renderEchoPanel()` 多一行 `📖 推荐配装（只读）` （一致/不一致 + 主副词条）；**`ECHO_CONFIG` 一行不动**（C400 前后逐字节比对）。
    **刻意不进 `DATA_FILES`**（只读 + 注释密集）；schema-check S5 新增契约（形状 / `source` 枚举 / `manual` 必须写 `manualWhy` / **不许出现配装字段** / **不许进 DATA_FILES**）。`_meta.knownNew` 登记莉莉（3.8 新角色，项目数据层还没有）→ S5 保持 W=0。
  · **校验**：测试 **398 → 403 项全绿**（+C396 A2 / +C397 A1 / +C398 A5 / +C399 A4 / +C400 D1；改 C247 容纳 `extra` 窗口卡）；
    基准卡 **862/862**（860 + 2，重锁 3 张记 from→to）；指纹 **2928 行 / 差异 0**（改前存档 vs 改后只有 9 行不同 = A4）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0）；
    audit ⑥=0 ⑦=0、`audit-role-branches --strict` 0、scale-basis 0、27 号重生成（BUFFS 490 / 引擎分支 0 / 分级 A1·B13·C11·D35）；交付包 `鸣潮伤害计算器-v424-20261119.zip`。
  · **纪律**：**D127** 时刻标记行不进命中流（无这种行时 `_axisPlay === axis`）｜**D128** 判据要挑「唯一会动的那一位」（A5 只动 `effTotal`，比对器必须真比它）｜
    **D129**「0 差异」要带边界（口径统一类：今天 0 差异 ≠ 永远 0，必须给会变的实测反例）｜**D130** 只读展示表三件套（source 枚举 + 与配装表物理隔离 + 不进 `DATA_FILES`，三件都做硬错误）。
  · **97 号剩余未做**：**B1~B5（达妮娅 5 条）等用户三个信息**（Q-b 虚质粒子消耗量 / Q-c 进场形态 / Q-d 偏谐值累积效率）；**D2 `gndeep` 下线**单独一批（唯一踩 2,392,877 的一项）；A3 不做、E1 保留（均按 97 号建议）。

- 2026-11-19 **v423 近似机制透明化（开关 + 手填 + 轴内勾选 + 清单）+ 达妮娅【布景】初始状态**（报告 `机制交流\99-近似机制开关与达妮娅布景.md`；清单 `机制交流\98-近似机制清单.md`）
  · **性质**：**新原语（近似项开关）** + 一处**按原文改正（会动数字）**。**两条预设基线一位没动（1,091,342 ｜ 2,392,877）**（达妮娅既不在预设两队、也不在预设队队友里）。
  · **一、盘点**：从「原文逐字 / 23 号登记项 / 97 号 B-Q 组 / 术语约定『现状 = 近似』」合并去重 → **10 条**近似机制。
    **已接进计算 3 条**：达妮娅·虚质粒子（`dania_vpor`）｜偏谐值·每段累积量（`harm_gain`）｜莫宁·静质量能/相对动能每次获取量（`moning_energy`）；
    **登记项 7 条**：达妮娅·共形能量获取侧｜达妮娅·C2·集谐「+20」持续时长｜露西·骇破响应基础值｜谐度破坏·基础值档位｜武器谐振层数｜长窗口当常驻（`dur ≥ 999`）｜光噪/霜冻基础层数 10。
  · **二、数据 + 引擎**：新表 `window.DATA_APPROX`（`data\机制-状态.js`，12 个字段 + `inputs[]`）；运行时 `window.Approx`
    （`on/set/val/setVal/rowHtml/barHtml`，**不认识任何角色名**）；表达式新增 `approx('<id>')` / `approxV('<id>','<key>')`；
    界面：轴表顶部 `#approxBar` 汇总条 + **轴行内一行提示与勾选框**（勾/取消立即 `renderAxisTable()+recalc()+saveState()`，**不弹窗、不切页面**）；
    开关与手填值进存档 `APPROX` 字段（旧档缺 → 回落默认，`SAVE_VER` 不升）。**语义**：默认**开 = 认为原文效果成立**（用户给定），关掉 = 不成立；手填值优先，旧手填入口（前置/满足、资源列）优先级不变。
  · **三、达妮娅虚质粒子接线**（数据侧 3 处）：⑥b 布景之形常态攻击「获得」走手填值（不填 = 0 = 旧实现）；⑪d `vporHit` 加「近似分支」（手填 → 资源列 → 近似）；⑪e 幻灭之形常态攻击「消耗」按池子记账（只有近似开 + 填了消耗量 + 没走手填入口才真扣）。`DATA_MODS` 判据**一字没改**。
    **量化（开→关）**：聚爆 c0 **+8,111.020** / c1 **+9,183.555** / c3 **+10,896.905** / c6 **+10,896.905**；集谐 c0 **+8,111.020** / c1 **+9,183.555** / c3 **+9,183.555** / c6 **+9,291.175**（只 a11~a14 四行变）。手填实测：池子 25 + 填消耗 10 → 4 刀只吃 2 刀（25,289.044 → 18,955.426）。
  · **四、达妮娅【布景】初始状态**：`res.bu.init` `false → **true**`（原文固有【伪物弥留】「**处于布景之形进入战斗时**…」）。
    **前后归因：8 趟（聚爆/集谐 × 链 0/1/3/6）逐行 0 行 0 差** —— 当前没有任何数字依赖这个初值（`res.bu` 只被 ⑥ 条 C3「熵变·布景每秒 +4 虚质粒子」与新增 ⑥b 读，两者都还要别的门）。
  · **五、★ 顺带查出一处装反（按原文改正，会动数字）**：`r21` = 帷幕终景·**布景之形**（`skillInfo` 397.62%）、`r31` = 帷幕终景·**幻灭之形**（198.81%×4 = 795.24%，蚀域与「共形满才能放」都挂它）——
    原文是「布景之形 → 熵变·**幻灭** 12 秒 → 切幻灭」「幻灭之形 → 熵变·**布景** 30 秒 → 切布景」，
    旧实现（v407 起照抄更早内联）**两段装反**（且与同表 ⑬⑭ 两条「12 秒 + 熵变·幻灭」buff 自相矛盾）。
    **逐行归因**：0/1 链 **0 行**；3 链 **−52,820.183**（36.5s a04 满核门 57,331.114 → 4,510.931）；6 链 **−30,485.914**（聚爆）/ **−33,434.237**（集谐）= a04 掉 −52,820 量级 + 蚀域 `r11` 6 行合计 +22,334.270 / +20,004.934（r31 之后才是 30 秒「熵变·布景」窗，C6 每击 +60% 落在蚀域那 6 跳上）。
  · **六、契约/测试/基准**：`schema-check` 新增 **S5 近似项登记表六组契约**（形状/角色/技能归属/布尔/必填文案/**表达式引用的 id 与 key 必须已登记**），**4 组反向实测退出码 1**；
    测试 **396 → 398**（+C394 开关四件事、+C395 数据表 + 轴行 HTML + 进场布景与 r21/r31 转换；改 C80/C93/C117/C118/C166/C352/C353）；
    基准卡 **860/860**，**两轮重锁 12 张**（达妮娅 `rotation/@c0 +13,986`、`@c1 +15,312`、`@c3 +17,971`、`@c6 +17,970`，穗穗 4 张各 +5,594；第二轮 `rotation/达妮娅@c6` 632,050 → **655,975**）；
    指纹 **2928 行 / 差异 0**；audit ⑥=0 ⑦=0、`audit-role-branches --strict` 0、scale-basis 0、27 号重生成；交付包 `鸣潮伤害计算器-v423-20261119.zip`。
  · **七、浏览器实测**：行内勾选 / 顶部条勾选 / 行内填值**都立即重算**（18,714.071 → 10,603.050 → 回 18,714.071；填「消耗 10」→ 10,603.050），`window.__errs` 0、`__APPROX_MISS` 0。
  · **纪律**：D121 近似项必须登记 + 可见 + 可开关｜D122 默认 = 认为原文成立｜D123 手填优先且不改旧入口优先级｜D124 表达式拼错要被契约拦住｜D125 「窗口 + 形态切换」按技能行核归属｜D126 进场状态是独立一层、先证影响再改。

- 2026-11-19 **交付惯例：新增 `_scripts\pack.mjs`（打包 HTML + 依赖 → 与 HTML 同目录的 zip）**（报告 `机制交流\96-打包惯例与脚本.md`）
  · **性质**：**只加工具与文档，没有一行代码/数据改动** → 两条基线一位没动（1,091,342 ｜ 2,392,877）、测试仍是 **396 项**全绿、基准卡仍全绿、版本号仍 **v422**。
  · **用户要求（2026-11-19 原话）**：「每次改完后，把 html 和 html 需要用到的一些文件，额外一起打包为一个压缩包，和 html 放同一个目录即可。」
  · **用法**：`node _scripts\pack.mjs`（一条命令，无参数）→ 产出 `C:\002START\鸣潮伤害模拟器2\鸣潮伤害计算器-v422-<YYYYMMDD>.zip`。
  · **扫描口径（不手写清单）**：只认 HTML 里的 `<script src>` 与 `<link href>`；相对路径 = 依赖（还原 `%xx`、`/` 与 `\` 等价）→ 当前 **14 个**（主 HTML + 13 个 `data\*.js`，**共 15 个条目**）；
    `http/https//` = 远程依赖不入包（只有 ECharts CDN 一条，页面 `typeof echarts === "undefined"` 已降级）；`data:`/空 跳过（favicon 就是 data URI）；引用了但**磁盘上不存在 → 报错退出码 1 且不写 zip**。
  · **结构**：HTML 在 zip 根、`data\xxx.js` 在 `data\` 子目录（保持相对路径，解压即可双击运行）；zip 自己带 UTF-8 文件名标志位（bit 11），中文名不乱码。
  · **命名**：`鸣潮伤害计算器-v<版本>-<YYYYMMDD>.zip`，版本 = `AGENTS.md` 与 `_memory\MEMORY.md` 里最大的 `vNNN` 取较大者，都读不到就只用日期。
  · **排除**：`_backup / _tmp / _work / _vendor / _shots / _docs / _export / .git / .jxai / node_modules` 命中的路径一律排除并打印原因（当前依赖集里 0 条命中）。
  · **实测（2026-11-19 17:5x）**：zip 567,575 字节 / 15 个文件 / 压缩前 2,478.6 KB；`Expand-Archive` 解压到临时目录后 **15 个文件逐字节 SHA256 全同**；
    解压副本用内嵌 Edge 打开（file://）：`window.__errs` **0 条**、KPI 显示 **2,392,877**、`LAST_RES.cum = 2392877.215207972`、67 行命中、490 条 BUFF / 44 个状态机 / 60 角色技能都在；
    **离线模拟**（整条摘掉 ECharts CDN）也是 `__errs` 0 条、总伤 **2,392,877** 一位不差（只是不画图）；
    **反向自证**：伪造一个 `data/missing.js` → 退出码 1、明确打印缺哪一行哪个文件、**没有写出 zip**。
  · **纪律**：zip **不进 git**（`.gitignore` 加 `鸣潮伤害计算器-*.zip`），但**必须留在磁盘上**给用户取用；提交只提脚本 + 文档。
  · **顺带**：`_export\` 是另一个会话产手机版单文件的目录，本脚本只排除、不碰。

- 2026-11-19 **v422 批 5-1：心倍率分级（0 链 35% / 1 链起 42%）+ 心 C1「15% 平段」核实 + 12 秒 ICD 建模 + 锁暝 C6/C3 精确化 + 偏谐段数重标**（报告 `机制交流\94-批5-1心倍率与锁暝精确化.md`）
  · **性质**：三项「按原文补齐/更正」+ 两项「近似 → 精确」+ 一项「口径改正 + 重标」。**两条预设基线一位没动（1,091,342 ｜ 2,392,877）**。
  · **★ 派单里有三条前提被实测推翻（按实测写）**：
    **① 心的 15% 平段早就建模了** —— 静态条目 `xin_c1_same`（`chr:"心", chain:1, skills:["变3","变6"], zone:"mult", 0.15`，v220 起）→
    1 链·同奏 施放 变3：倍率 605.9 → **696.785（×1.15）**。92 号 §6-Q1 的「15% 未建模」登记是**错的**；
    本批第一版按那条登记加了一条 `beforeHit add:{mult:0.15}` → 与静态条目**相加**成 ×1.30（多算 3,099/行），被探针抓到后**整条删除**（D119）。
    **②「段数补齐后偏谐槽累积过快」从未发生** —— `loadSkillsFor()` 是白名单拷贝，**从来没把 `hits` 带进运行时** →
    `sd.hits.length` 恒 1、「每事件 +3.2」；48 号报告「×2.18/×2.40」的预测从未生效（D116）。
    **③ 锁暝 C3 的「仅刷新」不是「与 maxProvide 配合后同一档」** —— 旧实现**两个方向都偏**（见下）。
  · **一、心【踏月归心】按链数分级**：原文两处逐字（本体 `skill[2]`「伤害倍率为 **35%**\*霆心域层数\*…」／C1 `mingzuo[0]`「**提升至 42%**\*…」）
    → `DATA_STATES.心` ⑮ 条改成 `mult:"(chain >= 1 ? 0.42 : 0.35) * res.txy"`（删 `chainMin:1`）。
    **前后**：0 链 新增 1 条 C1 结算（t=18，霆心域 7 层、目标 10 层）→ 效应伤害 **+8,352.200**；1/3/6 链与同奏模态**逐行 0 差异**；
    C389 四档：0 链 29,067.616779 ／ 1 链 34,881.140134（**×1.200000 = 42/35**）／ 3 链 = 1 链 ／ 6 链 71,157.525874（×2.04 = C6 可暴击）；
    反向：`mult` 退回 `0.42*res.txy` → 0 链 = 1 链（旧口径确实没有分级）。★ **直伤 0 变化是结构性的**（C1 结算是效应伤害，进 `effTotal`）。
  · **二、12 秒 ICD（限制的是「进战补霆心域至 50 层」）**：新原语 **`on:"enter"` 进战作用点**（`Mech.enter`，对所有已声明角色跑）
    + **进战时刻表 `seed.combatAt`**（缺省 `[0]` = 一场连续战斗只进战一次）+ 返回值 `combat:{at,enters}`；
    数据：`{ on:"enter", chainMin:1, icd:12, if:"mode === '电磁' && res.txy < 50", set:{txy:50} }`。
    **C391 四件套**：缺省 `[0]`/enters 1；`combatAt=[13,20,26]` → C1 结算在 t=1/13.5/26.5（t=20 距 13 只 7 秒 → 不补层、那发不结算；t=26 已 13 秒 → 补齐）；
    反向 `icd→0` → 多 1 条；0 链 → 0 条。**既有轴/卡/基线一位不动**（t=0 时 `res.txy.init` 已给 50，这条规则 no-op）。
    ★ 缺口登记 **Q1**：模拟器**没有**「多波次 / 重新进战」的界面输入，`seed.combatAt` 目前只给测试/探针用。
  · **三、锁暝 C6/C3 精确化**（两个通用能力，都不认角色名）：
    **① `_duetLayerMul`（每层效果的整体倍率）** —— 旧实现只把「每层 +3% 最终伤害」乘 1.5，另外三处每层项（心 C1 每层 +10% 倍率 /
    心 C3 每层 +15% 爆伤 / 锁暝 C2 每层 +6% 爆伤）没放大 → 数字偏小。现在 `gates.perStack` 的 `mul` 同时喂 `duet_gain` 与**所有** `buff.per`。
    **前后**：心 c3/锁暝 c6 轴 307,604.876 → **324,650.517（+17,045.641，5 行相加逐位吻合：锁暝变1 +446.794 / 锁暝变2 +1,270.861 /
    心变3 +2,480.402 / 心r01 **+12,743.971** / 心延1 +103.613）**；心 c1/锁暝 c6 213,934.607 → **221,072.397（+7,137.790）**；
    心 c3/锁暝 c3（无 C6）**0 变化**。每层项数值：心 C1 0.10 → 0.15、心 C3 0.50 → 0.65、`duet_gain` 0.06 → 0.09。
    **② `provide`（逐提供者的「同时」上限）** —— 旧 `duet.provided` 是**累计次数且从不归零**（第一次之后整场再拿不到 → 偏小），
    而 `_gateStack` 又「队伍上限内 +1」（响应同奏 1 层 + C3 1 层 = 2 层 → 偏大），两个方向的错互相掩护。
    新账本 `duet.prov = Map<名,{n,until}>`：**到期归零**、**满额只刷新**（`duet.refreshed` 计数）。
    **前后**：最小轴（今汐 e41 → 锁暝 变1 → 变2 → 守岸人 a1，3 链）同奏增益 **2 → 1 层**、`duet_gain` 0.06 → 0.03、
    直伤 76,236.523 → **75,079.454（−1,157.069，唯一变行 t=3 锁暝 变2）**。
    **既有轴**：锁暝指纹 7 档只有 6 链 t=2 `e01` 5,282.473283 → 5,359.402505（+76.929），心 4 档 0 差异，**基准卡零重锁**。
  · **四、偏谐值槽：按真段数累积 + gain 3.2 → 1.4**：运行时新增 `hitSegs`（= 数据 `hits.length`，只给偏谐槽用；表达式 `segs` 保持旧口径 → 登记 **Q2**）。
    **选档依据（19 个偏谐轴实测）**：1.3 / 1.4 / 1.5 三档的处决结论**逐条相同**；`3.2 ÷ 平均段数 2.3 ≈ 1.4`；
    赞菲光满槽 9.24s → **7.86s**、`谐1` 仍在 **10.09s** 处决成功 → 取区间中位 1.4。
    **归因**：两条预设基线**一位没动**；基准卡 **8 张重锁**（rotation/心@c0~c6 四张 + 景燃@c0~c6 四张），
    每张差值**完全相同 +68,956.890**，唯一变化行 = `谐1 处决 0 → 68,956.890`（心四张同时 effTotal +114,371.522 = 处决触发的响应/效应结算）；
    权威卡漂移 0 条。★ `HARM_GAUGE` 早已在数据表（`DATA_HARM_GAUGE`），本批只改 gain 一个数。
  · **五、顺带修 4 处测试串味**（被 8 张卡漂移暴露）：C244（赞妮 chain 6 残留 → 后续 plan 跑成 5,176,448）／C245（菲比 chain 1 → 2,408,274）／
    C297（`ECHO_CONFIG['漂泊者-导电'/'菲比']` 被换成裸配置 → 2,166,437）／C300（`漂泊者-衍射` 同上 → 2,128,310），基线是 2,392,877。
    四处都补了「存旧值 → 还原 + 断言」；另修一处「生成器 / JSON 分家」：`comp/尤诺/r31` 的区间 v417 只手改了 JSON（[1.15,1.18]），
    生成器里还是 [1.10,1.14] → 本批重生成时被退回，已把生成器对齐（否则以后每次重生成都退）。
  · **六、校验**：**396 项全绿**（+C389/C390/C391/C392/C393；改 C43（同奏 1 层 ×1.5 = 0.045）/ C357（规则 18→19）/ C370（槽值 3.2→2.8）+ 4 处隔离断言）；
    schema **S0~S5 全 H=0**（**新增契约**：`gates[].provide` 必须布尔 + 必须配 `stackAdd`，反向实测两条都退出码 1）；audit ⑥=0 ⑦=0；
    指纹 **2928 行 / 差异 0**（行数不变；心/锁暝属 `LEGACY_GONE` 只跑单侧，哈希随本批数值变化属预期）；基准卡 **860/860**；
    `audit-role-branches --strict` 0、`audit-scale-basis` 0、27 号重生成（BUFFS 490 / 引擎分支角色 0 / gain 1.4）。
  · **七、新纪律（26 号 §4.32）**：**D116** 「段数」有两套口径（`hits` 只在数据、`hitSegs` 才是运行时；白名单拷贝丢了什么要打印才知道）｜
    **D117** 「进战/开局」这类时机要单独一档（`on:"enter"` + 时刻表 + ICD 账本），别塞进 `pre`/`init`｜
    **D118** 「每层的效果」是**集合**，见到「每层 X 提升 N%」先枚举全部 X｜
    **D119** 判「没建模」之前把 `DATA_BUFFS`（按 id/数值/zone）/`DATA_STATES`/引擎常量**三处都搜**｜
    **D120** 状态计数器要区分「累计」与「同时」（`provide` = 同时上限，到期归零）。
  · **八、大白话**（报告 §5）：**「近似」= 方向对、数值不完全等于原文** —— 原文要的信息引擎当时没有，就用了个差不多等价的写法。
    锁暝那两条：C6 只放大了「每层 +3%」这一项（**偏小**）；C3 同时能叠 2 层（**偏大**）＋ 累计计数永不归零（**又偏小**），两个错互相掩护。
    现在两条都精确了（新补「每层效果倍率」与「提供者账本」）；剩下三处不影响数字的口径（4 层裁切归属 / 无逐层 id / C3 的 25 秒 ICD 恒不阻塞）已登记。
  · **提交**：**`d0449f4`**（备份 `_backup\v422-批5-1心倍率与锁暝精确化\pre|post|fp|probe`）。
  · **登记未拍（5 条）**：**Q1** 进战时刻需要界面输入（多波次）｜**Q2** 表达式 `segs` 要不要也改真段数（会动莫宁静质量能）｜
    **Q3** 「最多对 4 层生效」是否改成「按层号裁切」（需先把上限抬到 5 才有意义）｜**Q4** 心的 15% 平段 `xin_c1_same` 要不要补 `onlyMode:"同奏"` 门｜
    **Q5** 电磁 0 链踏月归心 35% 已开，是否需要在预设轴/卡里补一条 0 链电磁验证卡。

- 2026-11-19 **v421 迁移批 4-7（收官）：HTML 里最后 3 张数据表搬进 `data\` —— 「改角色只动 data\、改 HTML 只剩 UI」达成 ✅**（报告 `机制交流\93-迁移批4-7数据表收官.md`）
  · **性质**：**等价迁移**（一位数字没动）。口径 = 92 号 §8.2 的 R1 / R2 / R3。
  · **一、四张表（三张点名 + 一张顺手）**：
    | 表 | 原来 | 现在 | 全局 | 规模 |
    |---|---|---|---|---|
    | 配装源表 | HTML 2380~2560（181 行） | `data\方案-配装.js` | `DATA_ECHO_CONFIG` | 11 角色 × 5 槽 + 套装/首位/专武与精炼/`chain`/`subTier` |
    | 方案表 | HTML 8233~8243 + 2121 | `data\方案-预设.js` | `DATA_PLANS` / `DATA_TEAM` | 2 方案（轴 48/67 行）+ 默认三人 |
    | 效应用数值表 | HTML 10278~10652 | `data\枚举-效应.js` | `DATA_EFFECT_MECH`（6）/ `DATA_OFFSET_MECH`（3）/ `DATA_EFFECT_PARAMS` | 机制表 + 偏移映射 + 3674/电磁爆发三参数/霜渐本体/霜冻改写 |
    | 效应倍率表 | HTML 10594~10674 | `data\效应-倍率.js` | `DATA_EFFECT_F_MULT` | 7 条（6 效应 + 霜冻别名），**函数表** |
    | 声骸预设模板（顺手） | HTML 2456~2493（38 行） | `data\方案-配装.js` | `DATA_ECHO_PRESETS` | 3 套（唯一「按角色键」的残留数据表） |
  · **二、写回清单（本批最容易出错的地方）**：`方案-配装.js` / `方案-预设.js` / `枚举-效应.js` 必须在引擎 `DATA_FILES` 里**且**每个全局都在 `vars()` 里
    —— 只做一半的后果分别是「改动只活 localStorage」「保存用空文本覆盖文件」；`效应-倍率.js` 与 `机制-状态.js` **必须不在**清单里（装函数/注释）。
    这四条现在是 schema-check 的**硬错误**（反向实测全部退出码 1）。
  · **三、方案轴的 `axisFrom` 指路**：`{id,name,team,axisFrom:"jin",echo:null}` → 引擎 `planAxisOf()` 解析成真的行（copy）；
    界面「保存当前」后 `axis` 变数组 → 解析优先用数组，`axisFrom` 只留溯源 → **保存→重载不丢轴**（C388 实测 48 行逐字节相同）。
  · **四、等价证据**：① 全量指纹 **2928 行 / 差异 0**，迁前/迁后输出**文本逐字节相同**（SHA256 `35E48847…`）；
    ② 两条基线**一位没动（1,091,342 ｜ 2,392,877）** + 基准卡 **860/860 零重锁**；③ **真浏览器**（serve.py + 内嵌 Edge）页面 0 异常、总伤与基线逐位一致。
  · **五、写回实测（派单点名「必须实测」）**：① 测试 **C388**：`serializeDataFile()`（= 保存时写盘那段）→ 全新沙箱重载 → 规范化 JSON 深比；
    先做 4 组 UI 编辑（chain 4 / 主词条 攻击% / `applyPlan+savePlanFromCurrent` / 效应 interval 4）→ 重载后全在、三个文件逐字节相同、**空壳 0**、`undefined` 0；
    ② **真浏览器 + 真落盘**：`fetch('/api/save')` 写三文件（6787/19105/2387 字节 ok）→ `localStorage.clear()` → 刷新 →
    赞妮链 **2** 仍在、配装 11 键无空值、方案 48/67、效应函数仍在（`f(13)=4.0753`）、今折守 **1,091,342**；
    随后用 `serve.py` 的 `.bak` 原样还原（还原后重跑：391 项全绿 / 860 全绿 / 指纹仍逐字节相同）。
  · **六、校验**：**391 项全绿**（+C387 / C388）；schema **S0~S5 H=0**（S3 W74 / S4 W1 / S5 W0；新增**搬迁契约 7 组 / 66 条硬错误**，10 条反向实测退出码 1）；
    audit ⑥=0 ⑦=0；`audit-role-branches --strict` 退出码 0；scale-basis 0；27 号重生成（执行代码分支 0 / 角色查找 0）。
  · **七、新纪律（26 号 §4.31）**：**D112**「保存会重写的表」必须「文件在清单 + 全局在 vars()」两头都登记；
    **D113** 装函数/富注释的表不许进 `DATA_FILES`（`JSON.stringify` 会把函数变 null、注释消失）；
    **D114** 「轴从哪来」用 `axisFrom` 指路、不要抄一份（抄了就断了「改预设轴即刻生效」）；
    **D115** 手写配置与运行期空壳要分开数（`ECHO_CONFIG_SRC` 运行期 60 键 = 11 手写 + 49 空壳）。
  · **八、达成度**：**「改角色只动 `data\`、改 HTML 只剩 UI」= 达成**；残余只有 `CHAR_TAG`（时间轴色带的 10 角色 → class 映射，纯样式，登记 Q1）。
    按角色/按方案/按效应的数据表在 HTML 里 **= 0 张**。HTML **825,378 → 812,721 字节 / 13,764 → 13,513 行**。
  · **提交**：见 `机制交流\93` §11（备份 `_backup\v421-迁移批4-7数据表收官\pre|post`）。
  · **登记未拍（4 条）**：Q1 `CHAR_TAG` 是否下沉｜Q2 倍率表要不要改成「系数 + 求值器」以便可写回（会牵动 C325~C331 的 5 条反向自证）｜
    Q3 `STAR_SECOND_MAIN` 等规则常量是否下沉｜Q4 `_backup\data历史` 里本轮 E2E 留下的 3 个 `.bak`（不进 git）。

- 2026-11-19 **v420 迁移批 4-6：同奏 10 处链数门槛声明化 + 6 处只读视图归属 + 29 处槽位派生常量收敛（三个「不是分支」的收尾全部清零 ✅）**（报告 `机制交流\92-迁移批4-6同奏门槛与收尾.md`）
  · **性质**：**等价迁移**（一位数字没动）+ 一件「默认值也是数据」的顺手收口。对应 64 号 §6.1 的剩余 3 项。
  · **一、同奏链数门槛 → `window.DATA_DUET.gates`（10 条）**：旧写法是引擎里 10 处 `xinChain >= 4` / `suoChain >= 6` 这种
    「按槽位取链数再比字面量」。新形状 `{ id, on, slot, chainMin, when?, icd?, capAdd?/capFloor?/stackAdd?/mul?/buff?, offOnFail?, why }`：
    **「是谁」继续在 `DATA_BRIDGES.slots`（能力名）**，「第几链 → 做什么」在数据；引擎只剩 4 个纯函数
    `_gateMatch / _gatesAt / _gateBuff / _gateStack` + **六个作用点**（`cap` 循环前 / `gain` 获得同奏 / `cast` 切人解析之前 /
    `respond` 响应同奏 / `stacks` 写 `duet_gain` 之后 / `perStack` 每层收益）——**作用点即结算位置、声明顺序即结算顺序**（D109）。
    10 条：cap 2（心6 +1 / 锁暝6 至少 4）｜gain 1（心 C4 第 2 条 +20%/30s）｜respond 2（心 C4 第 3 条 / 心 C6 响应 +1 层）｜
    cast 2（锁暝 C3 变1·变2 +1 层·25s ICD / C2 延1 给下一位爆伤 10%+6%/层）｜stacks 2（心 C1 0+10%/层·onlySkills 变3·变6 带 `offOnFail` /
    C3 20%+15%/层·onlySkills r01）｜perStack 1（锁暝 C6 ×1.5）。ICD 记账改挂在**门槛 id** 上（`duet.gateIcd`），
    删掉 `duet.suoExtra` / `duet.xinPending` / `duet.suoGiven` 三个角色专属字段（`duetInit` 改为按数据里的 `pendingFlag/provideFlag` 建键）。
  · **二、6 处 `_mech.get("<字面量>")` → `window.DATA_MECH_VIEW.views`（7 条）**：`lu / aim / mo / suo / qing / dania / xin`
    各 `{ owner, why }`，引擎一个小函数 `_mechOf(键)` 按 owner 去 `_mech` 取声明态。**形状（旧字段名/枚举译法）留引擎 = 输出契约；
    「是谁」进数据**（D110，与 D105 的「参数下沉、宿主留引擎」同一口径）。schema-check 强制 `owner ∈ 已知角色` 且**有 `DATA_STATES` 声明**。
  · **三、29 处槽位派生常量**：`xinKey / xinName / xinChain / suoKey / suoName / suoChain` —— 逐项评估结论 = **能收敛**：
    它们唯一的存在理由是「引擎要拿槽位 owner 的链数比字面量」，门槛进数据后**全部失去读者** → 六个常量（连同 `_xinSlot/_suoSlot/xinMode`）**物理删除**。
  · **四、顺带**：引擎里最后一个「角色键默认值」`FEATURES.resAuto = Object.assign({ "今汐": true }, …)` →
    `DATA_RES_GAIN.今汐.auto: true`（默认值也是数据；运行期勾选仍写 `FEATURES.resAuto[角色]`，那是开关状态）。
  · **五、等价证据（三条独立）**：
    ① 全量指纹 `migrate-fingerprint --rows` **2928 行 / 差异 0**，迁前/迁后输出**文本逐字节相同**
       （SHA256 `bc347ab11ac266379f6e889dc1e44bca879924ac3c844e9855ae29ece7d275c5`）；
    ② **定向探针 28 组场景 0 差异**（`_work\pre420` 迁前引擎 + 迁后当前根，同一脚本各跑一次、JSON 全精度逐字段比；
       覆盖心 2 模态×7 链、锁暝 7 链、上限 6 档、7 条视图）—— ★ 指纹**照不到**门槛的大多数档位（D111）；
    ③ 两条基线**一位没动（1,091,342 ｜ 2,392,877）** + 基准卡 **860/860 零重锁**。
  · **六、校验**：**389 项全绿**（+**C386**：声明形状 / 12 档门槛行为 / 5 组反向自证 / 7 条视图归属 / 资源默认开关；改写 C385 的 N1/N2 断言）；
    schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0，**9 条新契约反向实测全部退出码 1**）；audit ⑥=0 ⑦=0；scale-basis 0；
    27 号重生成（执行代码分支 0；`buffMap.set` **25 → 21**、DATA_STATES 43、BUFFS 490、分级不变）。
  · **七、扫描口径（旧值 → 新值）**：B1 **0 → 0**（原始文本 5，全在注释里）｜**N1 6 → 0**｜**N2 29 → 0**｜
    `audit-role-branches.mjs` **默认与 `--strict` 都退出码 0**。剩两族「不归零也不该归零」：`_bridgeSlot("<能力名>")` 4 处（能力名是代码概念）、
    `DATA_MECH_VIEW` 的视图形状 7 段（输出契约）。
  · **八、目标达成度**：「引擎/UI 执行代码里按角色名的机制分支 = 0」✅ 已达成；「改角色只动 `data\`、改 HTML 只剩 UI」**还差 3 张数据住在 HTML 里的表**
    （`ECHO_CONFIG_SRC` 配装源表 **181 行 / 11 角色**、`PLANS`+`TEAM` 方案表、效应用数值表 `EFFECTS`），约 **7~11 h**（明细见 92 号 §8）。
  · **提交**：**`320c837`**（备份 `_backup\v420-迁移批4-6同奏门槛与收尾\` + `_work\pre420\`）。
  · **登记未拍（5 条）**：心 C1 的 15% 平段未建模（Q1）｜心同奏上限有 3 份口径叠加（0 链就 3 层，Q2）｜锁暝 C6「最多 4 层」近似（Q3）｜
    锁暝 C3「仅刷新持续时间」近似（Q4）｜`_bridgeSlot` 能力名 4 处不归零（Q5）。

- 2026-11-19 **v419 迁移批 4-5：UI 字段 schema + 两个状态机对象（「执行代码里按角色名的机制分支」清零 ✅）**（报告 `机制交流\91-迁移批4-5UI字段schema与状态机收尾.md`）
  · **性质**：**等价迁移 + 死代码删除**（一位数字没动）。对应 64 号 §6.1「清零剩余 4 项」的第 1、2 项。
  · **一、UI 菲比输入块 → 数据声明**：旧写法是 `const feiHtml = chrCN(row.chr) === "菲比" ? …两个写死 id（manFeiQy/manFeiFy）… : ""`
    + `applyManualModal()` 里 `if (_fq) row.qy=…; if (_ff) row.fy=…` + `currentAxis()` 里写死 `qy:` / `fy:` 两个键。
    现在 = 数据表 **`window.DATA_AXIS_FIELDS`**（`{key,row,label,type,min,max,def}`）+ 三个纯函数
    **`axisFieldsDecl` / `AxisFieldsHtml` / `AxisFieldsApply`**（渲染 / 写回）+ `_axisRowFieldValues()` 通用拷贝。
    ★ **以后任何角色要加手填字段，只改数据**（C384 第 ⑤ 组用「合成声明」现场证明：加 → 立刻能渲染/写回，删 → 立刻消失）。
    ★ 写回语义与旧内联逐字一致：夹 `[min,max]`、`int` 取整、**清空 = 0**（旧代码 `parseFloat(v) || 0`）、输入框不在 = 不改。
  · **二、莫宁 `hg`（偏谐值槽·谐振场）**：5 个数字（`max 100 / gain 3.2 / lockout 5` + 谐振场 `boost 0.5`、`dur 25`）
    下沉到 **`window.DATA_HARM_GAUGE`**（谐振场两项带 `owner:"莫宁"` 归属 + 原文出处）；引擎只剩纯函数
    **`harmGaugeDefaults(def)`** 把数据**拷贝**成运行时对象（界面面板 / 存档 `harmGaugeRestore` 改的是副本，不回写数据）。
    **宿主 `hg` 留引擎**：处决合法性（逐击 `v < max-1e-9`）、处决后 5 秒真空、`write:{harmGauge:"max"}` 跨系统写、
    面板/存档都要读写同一份 —— 声明侧只该给**参数**（本表）与**开窗时机**（`DATA_STATES.莫宁` 的 `field:{harm:"t + 25"}`）。
    顺带 **`MONING`**（自 v401 无人读）与 **`moFieldBuffs()`**（3 条 `mo_r1_*` 条目 v366 已删）两个死代码**物理删除**。
  · **三、丹瑾 `resLayers`（轴行「资源」列）**：引擎里从来没有丹瑾的名字（只把列值当第 6 参传下去 → 声明侧 `resCol` /
    `when.resLayers` 判门槛）。本批补的是「**这一列对这个角色是什么**」的命名表 **`window.DATA_AXIS_RES_COL`**
    （丹瑾 彤华 / 赞妮 焰光 / 达妮娅 黯核 / 心 霆心域 / 景燃 命火 / 爱弥斯 即刻响应 / 陆·赫斯 日髓能流），纯展示、不进计算。
    ★ 为什么不能改成「读状态初值」：列是**行级输入**（同轴每行可不同），`seedAxis` 只按「该角色第一行」给状态赋初值（D106）。
  · **四、替代量化（新工具，可复现）**：`_scripts\role-branch-scan.mjs`（扫描内核）+ `_scripts\audit-role-branches.mjs`（CLI，
    退出码 0 = 清零；`--strict` 连 N1 也要 0；`--json` 机读）+ 测试 **C385** 用**同一个函数**。
    口径 = **执行代码**：只扫内联 `<script>`、行首 `//` 与 `/* … */` 块内的行不计（代码行行尾注释保守算代码）；
    raw 与 code 双计，「只在注释里出现」的逐条列出行号。
    **旧值 → 新值**：B1 `chrCN(…)==="角色"` **1 → 0**（raw 3 → 5，新增 2 处全在注释里）｜B2 `_cnE===` 0｜B3 查找族 0｜B4 `axisChrs.has` 0｜
    N1 `_mech.get("<字面量>")` **6**（陆·赫斯/爱弥斯/莫宁/锁暝/清宵/达妮娅，数据键只读视图）｜N2 槽位派生常量 **29**。
    ★ 顺带把 27 号的指标换成执行代码口径（旧口径把 1 行历史注释算成 1 处分支 → 永远差 1），
    并给 `chainStatus` 补了「技能级链门槛」（`auto.timesAdd[].chain` / `repeat[].byChain[].chain`）—— 折枝 C2 从此是真阳性。
  · **五、等价证据**：`migrate-fingerprint --rows` **2928 行 0 差异**（`_backup\v419-…\fp\fp-pre.txt` ←→ `fp-post.txt`，
    两侧 SHA256 都是 `D795ADDAC2588BC96A36BA07056684414A49AF6ABC86204F462BCD7E03CF7BC5`）｜
    `baseline-run` **860/860 零重锁**（两文件只有生成时间/用时两行不同）｜两条基线**一位没动（1,091,342 ｜ 2,392,877）**。
  · **六、校验**：**388 项全绿**（+**C384** 轴行字段 schema + 通用写回（声明形状/与 `DATA_STATES` 对账/渲染含默认值/
    写回夹区间与清空/合成声明现场证明/**`currentAxis()` 带出 77/3**）；+**C385** 偏谐槽参数下沉 + 分支清零（
    `harmGaugeDefaults` 参数化与兜底、`owner` 与 `field:{harm}` 规则对上、B1~B4 = 0、N1 = 6、扫描器自证）；
    改写 **C37/C201**（`MONING` 删除，回复量只从 `res.*Gain.init` 调）、**C367**（菲比输入块从「有意保留」改成
    「执行代码 0 命中」—— 旧那句裸正则靠注释里的字面量**恒真**，等于没守））；
    schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0，**W 未新增**；**6 条新契约反向实测全部退出码 1**、
    还原后 0 且文件逐字节相同）；audit ⑥=0 ⑦=0；scale-basis 0。
  · **七、27 号**：执行代码·按角色名机制分支 **0 处**（raw 5 处全在注释里）｜状态机（引擎）**0 角色 / 0 个**｜
    `buffMap.set` 26 → 25（删死代码）｜折枝/菲比的「引擎分支」列 Y → 空（假阳性消失）。
  · **八、还能宣布什么 / 还剩什么**：**可以宣布「引擎与 UI 的执行代码里，按角色名的机制分支 = 0」**；
    「以后改角色只动 data\」还差 **同奏系统 10 处链数门槛**（`xinChain >= 1/3/4/6`、`suoChain >= 2/3/6`、`_duetCap`）
    + 6 处 `_mech.get("<字面量>")` 只读视图 + 29 处槽位派生常量（见 64 号 §6.1）。
  · **备份**：`_backup\v419-迁移批4-5UI字段schema与状态机收尾\`（`pre\` 8 个迁前文件 / `fp\` 4 份逐位等价存档）｜**提交**：**`e6614fc`**

- 2026-11-19 **v418 迁移批 4-4：声明式效应结算（`settle` / `settleMod` / `TL.applyEffects` 返回值通路）**（报告 `机制交流\90-迁移批4-4声明式效应结算.md`）
  · **性质**：**原语先行 + 等价迁移**（一位数字没动）。这是「引擎里按角色名分支清零」的最后一块**主项**：
    心的电磁侧四件事此前全卡在「效应结算不向外返回值、结算规则不可声明」上。
  · **一、四件事的原文（`_scripts\_appfeng-cache\1311.json`）与落地**：
    ① **C1/C3 主动结算电磁效应伤害** —— C1「踏月归心触发【电磁效应】伤害提升至 **42%\*霆心域层数\***目标当前层数对应倍率」、
       C3「万阙垂天最后一段…**1500%\***同一倍率」→ 新原语 **`settle`**（`phase:"settle"`，位置与旧内联逐字同位）；
    ② **电磁 dot 不衰减** —— 共鸣回路·电磁「目标【电磁效应】每次触发时**不再减少层数**」→ 新原语 **`settleMod.noDecay`**；
    ③ **C6 电磁可暴击** —— 「暴击固定 80%，暴击伤害固定 230%」→ **`settleMod.crit:{rate,dmg}`**，期望倍率 **1+0.8×1.3 = 2.04**，
       DOT 每跳与主动结算**共用同一份修饰**（旧实现是两处各乘一遍）；
    ④ **电磁爆发 → 霆心域** —— 「队伍中的角色为目标添加【电磁爆发】后，每添加 1 层使心获得 1 层【霆心域】，可叠 100 层，
       **并消耗目标全部的【电磁爆发】层数**」→ **`settle.gain('电磁爆发')`（返回值视图）+ `gain` + `write:{targetClear:"电磁爆发"}`
       + `logEff`（留痕 `txyGain/txy/eaten`）**。
  · **二、5 件通用能力（都不认角色名）**：`settleMod`（结算修饰：不衰减 / 可暴击）｜`settle`（主动结算一次：`effect/layers/mult/crit/log`）｜
    **`settle.*` 返回值视图**（`dmg/n/names/gain/ticks/stacks/hit`，**只有 `afterEffects` 档有真值**）｜`logEff`（效应侧账本留痕）｜
    `write.targetClear`（清目标状态层数，回来进 `cleared`）；表达式新增 `gained.<资源>`（`gain` **实际**写入量，上限夹掉的不算）。
  · **三、迁移**：`DATA_STATES.心` 规则 **12 → 18**（⑬~⑱），引擎里心的机制内联 **0 段**（四段旧内联物理删除：
    `opts.noDecay` 全局开关 / `_xinC6Elec` 逐个明细再乘 / `effectHitDamage("电磁效应"…)` 两处 / `_ap.burst>0` + `burstConsume`）。
    **`_xinMech` 改读槽位**（`_mech.get(_xinSlot.cn)`），引擎里不再留 `_mech.get("心")` 这个数据键字面量。
  · **★ 等价证据**：心指纹 **8 趟 176 行 0 差异**（迁前引擎 `_work\pre418` + 同一条 **22 行**轴 vs 迁后：
    `_backup\v418-…\fp-pre\心-迁前-legacyOff-22行.txt` ←→ `…\fp-post\心-迁后-legacyOff-22行.txt`，`Compare-Object` 0 条）
    ＋ 探针 8 趟 `effDetail` **全字段 JSON 逐字节相同**（`xinC1/xinC3/xinRes/txy/txyGain/eaten/critMult`）。
    轴从 17 行扩到 22 行（+5，只增不减）专门压「爆发累计 1→2→7 层 / C1 用非 50 层 / C3 第二次 / C6 ×2.04」。
  · **四、两处口径差异（都不是回归）**：① 旧 `noDecay` 是**全局**开关（连光噪/风蚀一起不扣层）→ 现在**按效应**（原文只说电磁）；
    ② C6 暴击从「`dotStep` 之后逐条再乘」改成「`dotStep` 之内按效应乘」——同一乘数同一顺序，逐位相同（C382 断言）。
  · **五、校验**：**386 项全绿**（+**C382** settleMod（3 次触发 / 层数 6-6-6 / ×2.04 / 反向 6-3-1 与 crit 回 1）、
    **C383** settle + 返回值（C1 与层数成正比 ×4.0000 / C3 3 链起 / C6 双乘 2.04 / 爆发 5 层换 5 层吃 5 层 /
    反向：去掉层数 → 1/10、删 targetClear → eaten 0、删 settle → 0 条）；改 **C357**（心内联宿量：四段特征串 0 命中 + 数据侧四条声明 + 规则 12→18）。
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**（心不在预设两队/队友）；基准卡 **860/860 零重锁**；
    指纹 **2888 → 2928 行 / 0 差异**（+40 = 5 行 × 8 趟）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0，
    **9 条新契约反向实测全部退出码 1**）；audit ⑥=0 ⑦=0；scale-basis 0。
  · **六、27 号两行**：机制分支 **2 角色/2 处 → 2/2（不变）**（口径只数字面量；心的四段从 v416 起是「槽位门」而非「名字门」，
    所以这个指标看不见本批的减法）；角色查找族 **0/0 → 0/0**。**替代量化**：`xinKey && xinMode === "电磁"` **4 → 0**、
    `effectHitDamage("电磁效应"…)` **2 → 0**、`burstConsume(targetState,"电磁效应")` **1 → 0**、`_ap.burst > 0` **1 → 0**、
    `_xinC6Elec` **2 → 0**、`xinMode` 8 → 3、`_mech.get("<字面量>")` 7 → 6；`buffMap.set` 26 / `nowActive.push` 5 /
    `_hitOpts` 2 / 状态机（引擎）2 角色 2 个 / DATA_STATES 43 / BUFFS 490 / 分级 A1·B13·C11·D35 全不变。
  · **七、清零剩余（4 项）**：① **UI 菲比 1 处**（输入框 + 通用写回）；② **2 个状态机对象**（莫宁 `hg` 偏谐值槽 / 丹瑾 `resLayers` 轴列）；
    ③ **同奏系统 3~4 段**（`xinChain >= 4 / >= 6 / >= 1 / >= 3` + `_duetCap`，参数已在 `DATA_DUET`）；
    ④ 6 处 `_mech.get("<字面量>")` 只读视图（数据键，不是分支）。→ **尚不能宣布「清零」**，
    能宣布的是「执行代码里按角色名的**机制分支**只剩 UI 菲比 1 处 + 同奏门槛（按槽位取链数）」。
  · **八、未做/待拍板 4 条**：0 链 35% 本体（旧实现只从 1 链起，本批照旧）｜C1「进战补 50 层」的 12 秒 ICD｜
    `noDecay` 从全局收成按效应（想保留旧行为可写 `effect:"*"`）｜「踏月归心被打断则效果提前退出」无输入通路。
  · **提交**：**`a9461ac`**（`feat(engine): v418 迁移批 4-4 …`）；备份 `_backup\v418-迁移批4-4声明式效应结算\`（pre 5 / post 5 / fp-pre 2 / fp-post 1 / probe 1）
    ＋ `_work\pre418\`（迁前工作副本，同轴对拍用）。
- 2026-11-19 **v417 迁移批 4-3：蚀域次数按原文改 10 次（用户拍板）+ 技能护盾时长核定（4 组不一致收口）**（报告 `机制交流\89-迁移批4-3蚀域次数与护盾时长.md`）
  · **一、蚀域（会动数字，按原文）**：`data\角色-技能.js` 的 `r31.repeat[0].count` `7 → "auto"`（引擎 `expandAuto` 一行没改）。
    0~3 链 `floor(30/4)` = **7 跳**（**一位不动**）、4~6 链 `floor(30/3)` = **10 跳**（旧实现少 3 跳）；逐跳相对施放时刻
    4/7/10/13/16/19/22/25/28/**30**（第 10 跳在窗口边界）。逐行归因：链 0/1/2/3 Δ累计 **0.000000**；链 4/5/6 各
    **+21,548.155492 直伤**（新增 t=27/30/33 三跳，7,551.063+7,551.063+6,446.029 逐位吻合）、`effTotal` **不变**
    （C6 引爆有「同目标 1 次 + r31 重置」，多出的跳只多打直伤）。85 号预测 +17,782.121 与本批 +21,548.155 的差 = 轴不同。
  · **二、技能护盾收敛成唯一来源 `DATA_SHIELD_GRANT`**（按原文 skillInfo 核定 4 组）：**桃祈 30 → 18**（旧 30 是误读
    C3「磐岩护壁 30 秒」）｜**鉴心 12/15 → 30**（两边都无据）｜**尤诺 e4 15 → 30**（C4 队伍护盾 160% 攻击；固有 15 秒同刻取本条）｜
    **千咲 r21 30 秒本就正确**（本批补上「2000+80% 攻击/队伍」盾量）。表形 `{dur,team,stat,pct,flat,why}`、**7 人 / 25 条**，
    `why` 写原文出处。技能级 `shield` 字段**物理删除**（11 条），`loadSkillsFor()` 不再拷 `shield`，
    `schema-check` S5 把「技能里再写 shield」变**硬错误**（反向实测退出码 1）+ 表形状五条契约。
  · **三、顺带修覆盖面两套不一致**：夏空 r01 / 渊武 r1 以前只有吸收量通路（不挂窗口）、布兰特 a11 / 千咲 r21 / 尤诺 7 技能 /
    鉴心 e21 以前只有窗口（不触发护盾套）→ 现在两条通路都通（探针 pre/post 逐格对比见报告 §3.3）。
  · **四、口径写进术语约定**：新增 **§5.10**「窗口内多跳」的次数写法 —— **「按窗口自动排满」`count:"auto"` 是间隔型的默认写法**，
    只有原文明确写了次数才写数字；附 `repeat`（间隔型）/ `tick`（次数型）/ `followUp` / `auto` 四族分工与「怎么测」。
  · **校验**：**384 项全绿**（+C380 蚀域 10 跳 / C381 护盾唯一来源，各带反向自证；改 C56/C60/C61/C368/C369/C371/C379）；
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**（7 个相关角色都不在预设两队）；基准卡 **860/860**（重锁 2 张：
    `rotation/达妮娅@c6` 命中 25→28 / 累计 585,316→614,080；`comp/尤诺/r31` 比值 1.1212→1.1642 且人工区间 → [1.15,1.18]）；
    指纹 **2882 → 2888 行 0 差异**（+6 = 达妮娅等价轴 2 条 4~6 链各多 3 跳）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0，W 未新增）；
    audit ⑥=0 ⑦=0；scale-basis 0。27 号：机制分支/查找族**不变**（本批不动分支）。
  · **新纪律（26 号 §4.27）**：**D97** 「次数由窗口决定」一律 `count:"auto"`，写死数字 = 把数据修正变成数据错误；
    **D98** 同一件事只能有一处数据，收敛后要把「第二个写法」变成硬错误；**D99** 基准卡的「绝对值」不入断言、
    重锁会刷新（`panel/景燃` −27.6% 是 v416 起的陈值，pre-worktree 可复现）、人工比值区间重锁不会改 → 要手工改并写原因。
  · **登记未拍（5 条）**：尤诺固有覆盖「每一种技能」（现在只 8 条）｜哪些护盾其实是 C 条款（尤诺 C4 / 渊武 C4 / 桃祈 C1·C3·C6 /
    鉴心 C6）要不要接链数门｜`requires:"shield"` 是队伍级判据（不区分是谁的护盾）｜鉴心盾量 `unit` 为空 / 破盾未建模｜
    桃祈【磐岩护壁】算不算护盾。
  · **提交**：**`edad8b5`**（`feat(引擎): v417 迁移批 4-3 …`）；备份 `_backup\v417-迁移批4-3蚀域次数与护盾时长\`（pre 6 / post 6 / probe 3）。
- 2026-11-19 **v416 迁移批 4-2：D4 去名（8 处 / 4 角色）+ 9 张 HTML 角色键数据表搬进 `data\`**（报告 `机制交流\88-迁移批4-2D4去名与数据表搬迁.md`）
  · **性质**：**纯数据化 / 等价迁移**（一位数字没动）。依据 64 号 §5 批 4 + §3.3。
  · **① 新登记表 `window.DATA_BRIDGES`**（`data\机制-状态.js`）——「谁拥有这条跨系统桥」的**唯一出处**：
    `team[]`（队伍级副作用 `{owner, also[], effectCapAdd?, feature?, flag?}`）+ `slots{}`（能力名 → `{owner, why}`：
    `xinElec / duetSide / aimMode / daBridge / moBridge / chase`）。引擎只做 `_teamFx`（owner 在队 + 开关开 → 累加/置 flag）
    与 `_bridgeSlot(能力名)`（取轴键 + 中文名）。★ **槽位声明了就是权威**：`slots.chase` 声明后 owner 不在队 = 没有追击
    （不再回退「谁有 `chase` 字段算谁」，否则「改错 owner」测不出差异 → C378 的反向自证失效）。
  · **② 8 处逐处去名（逻辑全留引擎，名字全下沉）**：千咲（在队 → 效应层数上限 +3，反证开关 `FEATURES.qianxiaoInTeam`）｜
    相里要 ×2（延奏【链式】状态机 + 开窗；技能级 `chase{mult,win,icd,max,cast,tag}`）｜
    锁暝 ×3（`DATA_DUET.chars.锁暝.provideFlag="suoGiven"` / `e01.duetReset=true` + `e01.energy.concertoSpend=20` /
    `a10·a11.hitTag="suoJinjie"`）｜心 ×2（`DATA_DUET.chars.心.pendingOn=["变1","变2","变3"]` + `pendingFlag` + `clearPendingOnGain`）。
  · **③ 顺带**：六处角色查找族（心/锁暝/爱弥斯/达妮娅/相里要/莫宁）改读 `_bridgeSlot`；`千咲`/`绯雪` 的 `axisChrs.has("…")` 清零；
    `who:"莫宁"` ×2、`forChr:["心"]`、`who:"心"/"锁暝"` 改用槽位名（值逐字不变）。
  · **④ 9 张表全搬**：专武名表 33 条 → `DATA_DEFAULT_WEAPON`｜武器精炼等级 → `DATA_DEFAULT_WEAPON_LEVEL`（`漂泊者-衍射:5`；
    zan/fei 的 `weaponName` 是**去重删除**）｜技能护盾时长 18 条 → `DATA_SHIELD_GRANT`｜同奏兜底 `_DUET_FALLBACK` **删除**｜
    共鸣模态 → `DATA_CHAR_MODES`｜轴行提示 24 条 → `DATA_AXIS_HINTS`｜`HARBOR_RESP_DEFAULT` **死表删除**｜`charFull` **删除**
    （改 `chrCN`）｜预设轴 48+67 行 → **新文件 `data\方案-预设.js`**（`DATA_PRESET_AXES`）。
  · **⑤ 注册表同步**：`data\_manifest.js` + HTML 的 `DATA_FILES`（`角色-面板.js` 补 3 个全局；新增 `方案-预设.js`）+
    `_scripts\{回归探针,audit-coverage,schema-check}.mjs` 的数据文件清单。★ `机制-状态.js` **刻意不进** `DATA_FILES`
    （注释密集，被 JSON 化会冲掉文档；三张新表都是只读声明 → 不写回不丢数据）= 纪律 **D96**。
  · **等价证据**：全量指纹 **2882 行迁前/迁后逐字节相同**（`_backup\v416-…\fp\`，SHA256 18A9A51B…）＋
    **20 组定点轴探针**（`…\probe\probe-d4.mjs` / `probe-qx.mjs`，197 命中行 + 111 效应明细）哈希相同 ＋ 预设轴导出 JSON 逐字节相同。
  · **校验**：**382 项全绿**（+C378 D4 去名契约 / C379 九张表搬迁契约，各带反向自证；C354/C357 改写宿量边界）；
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**；基准卡 **860/860 零重锁**；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0）；
    audit ⑥=0 ⑦=0；scale-basis 0。
  · **27 号**：机制分支 **5 角色/6 处 → 2 角色/2 处**（剩 1 条历史注释 + 1 处 UI 菲比）、角色查找族 **6/6 → 0/0**、
    `_hitOpts` 赋值 **3 → 2**；`buffMap.set` 26 / `nowActive.push` 5 / DATA_STATES 43 / BUFFS 490 / 分级 A1·B13·C11·D35 不变。
  · **新纪律**：**D94** 「逻辑留引擎」≠「名字留引擎」，去名的形状 = 数据声明 owner + 引擎按能力名取槽位；
    **D95** 「角色查找族」与「机制分支」共用同一份 owner 时必须一起改；**D96** 只有会被「保存」重写的文件才必须登记进 `DATA_FILES`
    （26 号 §4.26）。
  · **还剩**：**UI 菲比 1 处**（字段输入 schema + 通用写回）+ **返回值通路**（`TL.applyEffects` 的返回值 → 规则可读；
    心 电磁 C1/C3 主动结算 / dot 不衰减 / C6 可暴击 / 爆发→霆心域）。**D4 桶已清零**。
- 2026-11-19 **v415 迁移批 4-1：守岸人星域 3 处 —— 声明式场地 `DATA_FIELDS` + 段位门（迁移总清零）**（报告 `机制交流\87-迁移批4-1守岸人场地原语.md`）
  · **性质**：**原语先行 + 等价迁移**（构造性 0 差异，一位数字没动）。依据 64 号 §5 批 2d + 80 号只读量化。
  · **① 新原语族「声明式场地」**（`data\机制-状态.js` → `window.DATA_FIELDS`）：一条 = 一个**队伍级共享状态**
    `{id, owner, dur, open, advance, close[], expire, gate}` + 七件 `stage/start/until/peak/opens/vars/endedBy`。
    一个角色开它、**任何队员**的事件推进它、所有规则都能读（表达式 `field.<id>.stage / start / until / open / …`）。
    `who:"owner"` = 只有归属角色施放才算；`who:"any"` = 谁施放都算（原文「队伍中的角色」）。
  · **② 段位门 `gate:{<条目id>: 需要第几段}`**：场地开着 → 这些**静态条目**的窗口 = 场地窗口；段位不够 → `gated`。
    ★ 静态条目**不再带 `starStage`**（4 条守岸人条目已删该字段；写回去 = schema-check **S1 硬错误**）。
  · **③ 时序是契约**：`Mech.fieldStep` 在 `TL.triggerBuffs` **之前**、`Mech.fieldGate` 在**之后**
    （80 号 §3.2：晚一拍 = 今折守 −1,661.793、5 张卡漂移）。
  · **守岸人参数**：`shouXYKey/SHOU_XY_DUR/SHOU_XY_C1_DUR/shouXY` + 两段内联（推进 / 窗口+门）**整段删除** →
    `owner:"守岸人"`、`dur:"30 + (chain >= 1 ? 10 : 0)"`、`open:{who:"owner",when:{skill:"r01"},stage:1}`、
    `advance:{who:"any",when:{cast:"变奏"},add:1,require:"stage > 0 && stage < 3"}`、
    `close:[{who:"owner",when:{skill:"r1"},require:"stage >= 3 && chain < 1",reason:"洞悉"}]`、
    `gate:{shou_crit:2, shou_cdm:3, shou_pass_er:1, shou_c2_atk:1}`。
  · **第二用户**：卜灵【雷法·一气初动 → 两仪交泰 → 三才合一】（同一「队伍级段位」的第二份实现，v414 用 `res.stage`；
    她的效果是动态 buff 所以不需要门）；场地的「窗口」半边另有莫宁谐振场 / 达妮娅蚀域；C377 另用**合成第二块场地**机检通用性。
  · **逐位等价**：**新建守岸人指纹轴**（80 号 §3.4-5 遗留项）5 链 × 13 行 = **65 行**，迁前 `--legacy off --rows`
    存档 vs 迁后同轴 **逐字节相同**（91dd5072 / 48e64682 / c926d28f / c926d28f / fd5f0c52）；
    全量指纹 **2817 → 2882 行 0 差异**；`LEGACY_GONE` **27 → 28 人**（她是第一个没有 DATA_STATES 却进名单的）。
  · **★ 三个坑（26 号 §4.25 D91~D93）**：**D91** 场地推进位置是契约（C377 用源码字符位钉 `fieldStep` < `triggerBuffs` < `fieldGate`）；
    **D92** `require` 里的 `stage` 必须绑「本次事件开始时的段位」（旧 close 判据是 `_stageBefore`，写错 → 0 链洞悉永不触发）；
    **D93** 表达式新变量要同步 `_fn` 参数前缀 / `_env` / schema 白名单（漏第一处直接 `ReferenceError: stage is not defined`）。
  · **校验**：**380 项全绿**（+C377 四断言 + 一反向；C260~C263 改写读 `fields["星域"]` 与 `DATA_FIELDS.gate`）；
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**；基准卡 **860/860 零重锁**；schema **S0~S5 全 H=0**
    （S3 W74 / S4 W1 / S5 W0；**7 条新契约反向实测全部退出码 1**）；audit ⑥=0 ⑦=0；scale-basis 0。
  · **27 号两行**：机制分支 **6 角色/8 处 → 5 角色/6 处**、角色查找族 **7/7 → 6/6**；`buffMap.set` 26 / `nowActive.push` 5 /
    `_hitOpts` 3 / DATA_STATES 43 / BUFFS 490 / 分级 A1·B13·C11·D35 不变。
  · **还剩**：**迁移总剩余 = UI 菲比 1 处**；批 4 的 D4 去名 8 处/4 角色 + 9 张 HTML 数据表另计。
    「引擎角色名分支清零」剩下的 5 角色/6 处 + 6 处查找**全部集中在跨系统桥**（同奏/偏谐/干涉/追击），缺的是返回值通路。
  · **备份** `_backup\v415-迁移批4-1守岸人场地原语\`（pre 8 文件 / post 7 文件 / fp-删前 4 份）；**提交** **`33de7ec`**。

- 2026-11-19 **v414 迁移批 3f：批 3 剩余三个原语（`tick` / `panel.*` / `seq`）+ `repeat` 收掉白芷**（报告 `机制交流\86-迁移批3f剩余原语.md`）
  · **性质**：四处**等价迁移**（一位数字没动）+ **三个新原语 + 一个参数扩展**（都不认角色名）。
  · **① 白芷 4645**【频隙回响】→ **用已有的 `repeat`**，本批只给 `byChain[]` 补 `count`（达妮娅换「间隔」、白芷换「次数」）：
    `r1.repeat=[{skill:"r1", interval:2.5, window:12.5, count:3, byChain:[{chain:4,count:5}], note:"频隙回响第{k1}段"}]`
    （`note` 新增 `{k}`/`{k1}` 占位符 → 轴行文本与旧内联逐字相同）。
  · **② `tick`（新原语，规则级）** —— 窗口内「每 N 秒触发一次」，**靠别的事件补齐欠账**（没有独立时钟）：
    `{every, untilRes, lastRes, skipAuto, effect:{name,per,log}, hit:{skill,tag,note}}`；每跳可附加效应（含账本 `from`）
    并可追加一次命中（引擎按 `times=n` 记账）。**与 `repeat` 的分界**：`repeat` 固定排程（时刻精确）、`tick` 补齐欠账
    （时刻近似、段数精确）—— 四族五原语的「触发时钟」表见 86 号 §2.2 与 26 号 §4.24。
    收 3 处：卜灵 5655（阵本体）/ 6535（C5 立刻 +6）/ 6577（固有【我名地上仙】+4，ICD 10 秒）+ 雷法三段（`buff[].skillTypes` 本批补透传）。
  · **③ `panel.*`（新原语，表达式变量）** —— `panel.life/lifeBase/atk/def/crit/cdm/er` = 本次命中的面板快照
    （`life` 与 `scale:"life"` 同式；`atk` 不含本次声明修正）；**只在 before/beforeHit 有真值**（S5 硬错误拦别的档）。
    收 2 处：景燃 4489（每 1000 生命 → +36/+50 攻击、+1.5% 热熔）+ 6162（C3 15 秒窗口）+ C2 命火（`mult:"min(25,panel.life/1000)-1"`）。
  · **④ `seq`（新原语，序列窗口）** —— `DATA_STATES.<角色>.seq={名单:{max}}` + 规则 `seqPush/seqClear` +
    表达式 `seq.n/max/pairs/count(x)/codes`。收 2 处：釉瑚 5678/6721（吉兆组合四种判定：合说·联珠/联珠 1.75、对偶 0.70、双关与四不同不给、2 链 ×2、e11 清空）。
  · **第二用户（"不为造原语而造"的凭证）**：`tick` → 尤诺【满月领域】「每 0.5 秒涨层」；`panel.*` → 仇远暴击阈值 / 莫宁 `erConv`；
    `seq` → 守岸人星域三段的段位递进（2d 批）；`repeat.byChain.count` 与 `repeat` 同族（达妮娅）。
  · **逐位等价**：四处 **258 行 0 差异**（白芷 46 / 卜灵 78 / 釉瑚 62 / 景燃 72，删前 `--legacy off --rows` 存档 vs 删后同轴，
    指纹逐条相同，存档在 `_backup\v414-迁移批3f剩余原语\fp-删前\`）｜全量指纹 **2631 → 2817 行 0 差异**（+186 = 三条新轴）。
  · **次数断言**：频隙回响 0/3 链 3 次（3.5/6/8.5）、4~6 链 5 次（…13.5）；五雷荡煞阵 **12 跳**
    （2.2/4.4/6.6/10×2/12/20×4/24×2，26s 过窗口不跳；摘 tick → 0、`every=4` → 6）；吉兆四种判定逐条钉；景燃窗口 atk 差 241.08 = min(2500,50u)−min(1800,36u)。
  · **★ 坑（都已修、都有测试/契约守）**：**D90 `tick` 的浮点边界不能加 epsilon**（`2.8−0.8=1.9999999999999998` 被当成满 2 秒 → 多补 1 跳，
    基准卡 `rotation/卜灵` 6 → 7 行）；**D87 `panel` 必须走 `Mech.setPanel`**（闭包变量跨不过 IIFE → 命火 `mult` 算成 0）；
    **D89 `target` 步默认不写账本**（`target.log` 才补 `effDetail.from`，C235 靠它验）；**D88 `seq` 的顺序**（入栈在前、e11 清空在命中快照之后
    → 那一击仍吃得到组合）；`_num("")` 会变成 0（把 buff 名拼成「诗中物·对偶0」）；注入卡/单元测试走直调 `hit()` 读不到声明侧面板（工具侧改走一次真实模拟，零重锁）。
  · **校验**：**379 项全绿**（+C373 `repeat.byChain.count` / C374 `tick` / C375 `seq` / C376 `panel.*`，四条都带反向自证；
    改 C180 的未迁移样例 景燃→今汐、C204 取数方式、C305 的 `SIMCH` 分支）；两条基线**一位没动（1,091,342 ｜ 2,392,877）**；
    基准卡 **860/860 零重锁**；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0；**7 条新契约反向实测全部退出码 1**）；
    audit ⑥=0 ⑦=0；scale-basis 0。
  · **27 号两行**：机制分支 **10 角色/14 处 → 6 角色/8 处**、角色查找族 **9/9 → 7/7**；`buffMap.set` 28 → 26、`_hitOpts` 4 → 3、
    `nowActive.push` 5 不变、`DATA_STATES` 40 → **43**（29 有资源/规则）、BUFFS 490、分级 A1/B13/C11/D35 不变。
  · **还剩**：**守岸人 3 处**（2d 星域三段）+ **UI 菲比 1 处**（批 4）= **4 处**；`migrate-fingerprint` 的「有卡无轴」从 13 → **10** 个角色。
  · **备份**：`_backup\v414-迁移批3f剩余原语\pre\`（7 文件）+ `post\`（7 文件）+ `fp-删前\`（8 份迁前/迁后指纹）｜**提交**：**`ca79d00`**

- 2026-11-19 **v413 迁移批 3e：达妮娅收尾 —— `repeat` + `write.concerto`（达妮娅归零 ✅）**（报告 `机制交流\85-迁移批3e达妮娅收尾.md`）
  · **两个通用原语（不认角色名）**：① **`repeat`（技能级字段）** —— `data\角色-技能.js` 的
    `sd.repeat=[{skill, interval, window, start, count, byChain, note}]`：从施放时刻起、窗口内每 `interval` 秒**重复施放同一技能**，
    第 k 跳 = `t + start + interval×k`，`count` 缺省/`"auto"` = 窗口内排满、写数字 = 上限（按窗口截断），`byChain` = 按共鸣链换间隔。
    与 `auto.summon`（次数由触发源决定）/ `followUp`（一次性追加）三族分工：**次数由「窗口 ÷ 间隔」决定的才用 `repeat`**。
    ② **`write:{concerto:N}`** —— 跨系统写的第二个键：给**本次事件的施放者**加协奏能量（`hooks.addEnergy` → `energyState`）；
    `pre`/`preAny`/`afterEffects` 三档可写（`harmGauge` 仍只允许 `afterEffects`）；S5 按目标分档校验 + 运行时 `__WRITE_MISS`。
  · **收 2 处（等价，一位数字没动）**：① **【蚀域】**（`expandAuto` 里最后一处「蚀域第k次」内联）→ `r31.repeat`：
    `{skill:"r11", interval:4, byChain:[{chain:4, interval:3}], window:30, start:0, count:7}`；
    ② **C3 的「r31 额外回复 30 点协奏能量」** → `DATA_STATES.达妮娅` ⑧ 条 `write:{concerto:30}`（3 链起）。
    顺带删掉 **`daniaInTeam`** 布尔（`_mech.get("达妮娅")` 本身就是「在队且已声明」的判据）→ **引擎里达妮娅专属机制 0 处**，
    只剩 `dyKey` 一处角色查找（C6 集谐「额外附加 1 层干涉」的跨系统桥，归批 4）。
  · **逐位等价**：达妮娅指纹 **8 趟 234 行 0 差异**（删前 `--legacy off --rows` 存档 vs 删后同轴）＋ 探针 **10 组 98 行 hit / 10 组 `energy` 全同**；
    全量指纹 **2631 行 0 差异**（行数不变 = 没加轴）。存档 `_backup\v413-迁移批3e达妮娅收尾\fp-删前\`。
  · **次数断言**：蚀域 0~3 链 **7 次**（`t+4k`：5/9/13/17/21/25/29）、4~6 链 **7 次**（`t+3k`：4…22）；
    协奏能量一次 r31 **+50**（技能 20 + C3 30）、三次 **150**（= 30 加了 3 次）；链 2 / 链 0 / 非 r31 技能 → 20；
    参数化：`count:3` → 3 次、`interval:10` → 3 次、`start:2` → 首跳 7、摘掉 `repeat` → 0 次。
  · **★ 原文偏差（登记 Q1，不改数字）**：4 链起「间隔 3 秒 + 窗口 30 秒」按原文应为 **10 次**，旧实现硬编码 7 次。
    已量化：`count:"auto"` → 链 4/5/6 每轮 r31 **+17,782.121** 直伤、`effTotal` **+9,286.531**（链 0~3 一位不变）。改法只需把 `count` 换成 `"auto"`。
  · **★ 踩到的坑**：**D83** `loadSkillsFor()` 是**逐字段白名单**拷贝 —— 新加技能级字段（`repeat`）不加进去，数据写了引擎读不到
    （首轮实测蚀域 0 行、r31 伤害还跟着变，看着像「搬错了机制」）；**D84** 时序型机制「指纹证明不了」→ 必须另做次数/时刻断言。
  · **校验**：**375 项全绿**（+C371 `repeat` 原语 / C372 `write.concerto`，都带反向自证；改写 C352 规则 32 → 33、C354「2 留」→「0 处」）；
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**；基准卡 **860/860 零重锁**；指纹 **2631 行 0 差异**；schema **S0~S5 全 H=0**
    （S3 W74 / S4 W1 / S5 W0；新契约 5 条反向实测全部退出码 1）；audit ⑥=0 ⑦=0；scale-basis 0。
  · **27 号两行**：引擎内联角色分支 **11 角色/17 处 → 10 角色/14 处**（达妮娅离开名单 = 删 2 处 + `daniaInTeam` 那行重分类为「角色查找族」）、
    角色查找族 **9 角色/9 处 不变**（只剩 `dyKey`）；`buffMap.set` 28 / `nowActive.push` 5 / `_hitOpts 赋值` 4 / BUFFS 490 / 分级 A1·B13·C11·D35 全不变。
  · **还剩**：**守岸人 3 处**（2d 星域三段，她在预设队 → 迁完基线必须一位不动）+ **UI 菲比 1 处**（批 4）+ 批 3a/3c/3e 的其它原语（`panel.*` / `tick` / `seq`）。
    下一步建议：**Q1 拍板**后用 `count:"auto"` 一条数据改动完成按原文改正；再攻守岸人星域；顺手把白芷 4645 换成 `repeat`（清掉 `expandAuto` 最后一处角色名）。
  · **备份**：`_backup\v413-迁移批3e达妮娅收尾\`（`pre\` 6 文件取自 HEAD + `post\` 6 文件 + `fp-删前\` 迁前/迁后指纹与探针）｜**提交**：**`591e218`**

- 2026-11-19 **v412 迁移批 3d：达妮娅 C2「引爆」+ C6 引爆（两个新原语）**（报告 `机制交流\84-迁移批3d达妮娅引爆报告.md`）
  · **两个通用原语（不认角色名）**：① **`phase:"afterEffects"` + `when.burst` + `burst`** —— 新档位 = 「效应结算之后、命中计算之前」
    （`pre`/`preAny` 在 `applyEffects` 之前读不到引爆、`post`/`after` 在主命中之后又来不及作用于本击）；
    `when.burst:["聚爆效应"]` = **本次结算里引爆过它**；`burst:{effect, layers:"cap"|表达式, remove, multAdd, notify}` =
    **主动引爆一次**（按**层数上限**结算、可移除层数、可带倍率加成、可选回流成引爆事件）。
    ② **`write:{harmGauge:"max"}`** = **跨系统写**（把偏谐值槽写满；未知写入目标 = S5 硬错误 + 运行时 `window.__WRITE_MISS`）。
  · **收 2 处（等价，一位数字没动）**：**C2** 四条（聚爆后热熔 +50%/15s 给施加者 / **引爆** → 简并虚质 +1（≤10·15s）/
    每层无视 1% 热熔抗（本击现算 `thisHit`+窗口 `[t,t]`）/ 集谐偏移 → 谐度 +20（本击）+ **写满偏谐值**（`jianHarmUntil` 记 300s 冷却））＋
    **C6** 两条（蚀域伤害后按层数上限**主动引爆**、+200%、**不移除**层数、每目标 1 次；r31 命中重置）。
    引擎里 **`daniaExtra` 4 字段状态对象整块删除**（→ `jian`/`jianUntil`/`jianHarmUntil`/`pbBurst` 四个资源），
    `=== "达妮娅"` 机制分支 **3 → 2 处**、`buffMap.set` **29 → 28**；明细里的私有标记 `daniaC6` 换成通用 `forced` + `burstBy`。
  · **★ 两个真 bug**：**D79** `burst.layers:"cap"` 不能按「当前层数」夹 —— 聚爆 `f(n)=0.1032n²−0.457n` 在 n<5 时是负数 →
    夹了就「引爆没伤害、旗标不置」（实测 effTotal 83,578.78 → 46,862.26，少 1 次引爆）；**D80** 同一时刻两个事件 + 窗口 `[t,t]`
    的 `thisHit` buff 必须**替换**同 id 旧实例（否则第二个事件读到上一条的值，1 行差 0.99% → 后面累计全歪；v411 因值恒定 0.60 未暴露）。
  · **逐位等价**：探针 6 组（聚爆/集谐 × 链 0/1/2/5/6，覆盖引爆、简并虚质、偏谐值写满与 300s 冷却、C6 引爆与重置）
    **55 行 hit + 7 行 effDetail + 6 组 effTotal/偏谐槽 全同 0 差异**（effDetail 里 2 行只差一个标记字段名 `daniaC6`→`forced`+`burstBy`）；
    达妮娅指纹 **8 趟 234 行 0 差异**；全量指纹 **2631 行 0 差异**（行数不变 = 无新增轴）。
    存档 `_backup\v412-迁移批3d达妮娅引爆\fp-删前\`（迁前/迁后指纹 + `probe-迁前/迁后.json`）。
  · **次数断言（本类机制的关键）**：满层引爆 1 次 → 简并虚质 1 层、buff `−0.01`、窗口 `[10,10]`；引爆那一击就带新层数；
    链6「满层 3 + 主动 2」→ **3 层**（主动引爆**不**喂 C2，`burst.notify` 缺省 false = Q1 口径锁定）；链5 → 2 层；
    C6 引爆 **2 次**（4s / 16s，5s、7s 不再爆）；链5 / 集谐模态 → 0 次；偏谐值被写 **1 次 / 跨 300 秒 2 次 / 链0 0 次**。
  · **校验**：**373 项全绿**（+C368 引爆事件与简并虚质 / C369 C6 主动引爆参数化 / C370 跨系统写与护栏，三条都带反向自证；
    改写 C193 明细标记与次数、C352 规则 25 → 32 与资源 14 → 18、C354 边界 3 → 2 处 + `daniaExtra` 0 命中）；
    两条基线**一位没动（1,091,342 ｜ 2,392,877）**（达妮娅既不在预设两队、也不在预设队队友里）；基准卡 **860/860 零重锁**；
    指纹 **2631 行 0 差异**；schema **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0；**5 条新契约反向实测全部退出码 1**：`burst.layer` 拼错 /
    `write.harmGuage` 拼错 / `when.burst` 挪到 pre / `burst.effect:"聚爆"` 少字 / `remove:"no"` 非布尔）；
    audit ⑥=0 ⑦=0；scale-basis 0。
    27 号：引擎内联角色分支 **11 角色/18 处 → 11 角色/17 处**、`buffMap.set` **29 → 28**、角色查找族 9/9 与 `nowActive.push` 5 不变、
    达妮娅 **14 → 18 资源**、静态 BUFFS 490 与分级 A1/B13/C11/D35 不变。
  · **新纪律（26 号 §4.22 D78~D82）**：结算产物驱动的机制必须**新增档位**而不是塞进现有档（D78）/
    引用「层数上限」的参数**不要用当前层数夹**（D79）/ 同一时刻多事件 + `[t,t]` 窗口 buff 必须**替换**同 id（D80）/
    `when.applied` 有第三种口径 `appliedAuto`，且先看 `CHARS[角色].effects`（D81）/
    **效应侧数字不在指纹里**，涉效应与跨系统的迁移必须另做探针（D82）。
  · **提交**：**`cb9250c`**（代码 + 报告 / AGENTS / MEMORY / WORKLOG / 26+25+64 号 / 术语约定 / 27 号同批）。
  · **还剩**：**达妮娅残 2**（蚀域 `repeat` / C3 的 +30 协奏能量）+ **守岸人 3**（2d）+ **UI 菲比 1**（批 4）= **6 处**；
    下一步建议把 `write` 扩一个 `concerto` 键（估 0.5 人时）收掉 C3，再做 `repeat` 原语。
- 2026-11-19 **v411 迁移批 3c：达妮娅 C6「每击」buff + 两笔遗留账**（报告 `机制交流\83-迁移批3c达妮娅每击与遗留清算.md`）
  · **迁移 1 处（等价，一位数字没动）**：达妮娅 C6「处于熵变强化时，攻击提升60%，热熔伤害加成提升60%」。
    旧内联是阶段 2 的 `nowActive.push({id:"da_c6_atk_dyn"/"da_c6_elem_dyn"})`（只作用于本击、不进 buffMap、没有窗口）；
    声明侧 → `DATA_STATES.达妮娅` **⑮**：`chainMin:6` + `if:"t <= res.entropyUntil"` + 两条 buff，
    窗口 **`start:"t", end:"t"`** + **`thisHit:true`**（`nowActive` 在 `Mech.pre` 之前快照，不补就只从下一击起生效）。
    ★ 规则位置**必须在 ②③ 之后**（`entropyUntil` 由 r21/r31 先写）。★ 与 ⑬⑭（r21 开的 12 秒窗）**不是一回事**：
    前 12 秒两者**叠加**（旧内联就如此，等价迁移照抄；要改得按「按原文改正」立项）。
  · **唯一的账本差异**：`runSimulation().buffs` 多两条「窗口长度为 0」的实例（旧内联连条目都没有）—— 设计如此，已进 C365 断言。
  · **逐位等价**：探针 6 组（窗内/窗外、链 3、只给自己、r31 的 12 秒窗、没熵变、同一时刻两击）**43 行 `hit`/`累计` 逐字节相同**；
    达妮娅指纹 **8 趟 224 行 0 差异**（8 个指纹一位没变：聚爆 `c7c00849/9aaae2b3/4abe2acf/79a55bea`、集谐 `d1ba9bad/f5921f3f/4e48e66b/05d83e55`）；
    存档在 `_backup\v411-迁移批3c达妮娅每击与遗留清算\fp-删前\`。
  · **★ 遗留账 ①（82 号 §3.5）：爱弥斯指纹轴没 `ensureChar('琳奈')`** → 受益者行 `dmg/mult` 全是 0（「0 对 0」的空对空）。
    补 `ensure:["琳奈"]` 后**重做等价**：用 **`git worktree` 检出 v409 代码** + 同一支探针，与当前代码 **814 行 0 差异**
    → **没有暴露差异**（v410 的等价结论在真数字下成立）。琳奈行从全 0 变成 **520 行非零 + 8 行 0**（后者是第二发 `谐1` 处决被挡）；
    行数仍 460、指纹值 4 个全换（`91d8e667…` → `0db67f52 / 9967e13a / 59c4125d / 8acdbd84`）。
    延1 的实际贡献：震谐琳奈 `a01` **2676.040233 → 2891.849929（×1.080645161 = 1.34/1.24，deep 区已有武器 +0.24）**；
    聚爆 + 达妮娅 a14 附加【聚爆效应】→ `aim_mode_达妮娅` **0.10 → 0.20**（同 id 重写、窗口不变）。
  · **★ 遗留账 ②：UI 诊断块按角色名 → 数据驱动**（64 号 §2「U 类」3 处里的两处）。新数据表 **`window.DATA_DIAG`**
    （`{who, title, fields:[[标签, 取值 key, 可选尾缀]]}`，莫宁 / 爱弥斯两条）+ **`window.DiagStatusHtml(cn, LR)`**
    （引擎段、加载即注册的**纯渲染**：`who` 按 chrSame 比、布尔→是/否、尾缀 `{key}` 替换、无上下文→空串）→ UI 里只剩
    `${_diagStatusHtml(cn)}` 一行，`cn === "莫宁"/"爱弥斯"` **0 命中**。**菲比**祈愿/福音**输入框**（要「字段输入 schema + 通用写回」）
    登记到**批 4**。契约：`fields` 的 key 必须与 `runSimulation()` 同名子对象一致（C367 双向守）。
  · **校验**：**370 项全绿**（+C365 C6 每击 / C366 爱弥斯 ensure 后受益者真数字 / C367 DATA_DIAG 契约与渲染，三条都带反向自证；
    改 C352 规则 24 → 25、C354 边界 4 → 3 处并新增「`nowActive.push` 0 命中」）；两条基线**一位没动（1,091,342 ｜ 2,392,877）**；
    基准卡 **860/860 零重锁**；指纹 **2631 行 0 差异**（行数不变：只删内联 + 补 ensure，没加轴行）；schema **S0~S5 全 H=0**
    （S3 W74 / S4 W1 / S5 W0）；audit ⑥=0 ⑦=0；scale-basis 0。
    27 号（开工实测与 82 号一致）：引擎内联角色分支 **11 角色/19 处 → 11 角色/18 处**（达妮娅 4 → 3）、
    角色查找族 **9 角色/9 处 不变**、`buffMap.set` 29、`nowActive.push` **8 → 5**、`_hitOpts 赋值` 4、静态 BUFFS 490、分级 A1/B13/C11/D35 不变。
  · **新纪律（26 号 §4.21 D73~D77）**：`thisHit` 的第二半（每击重写同 id + 窗口 `[t,t]`）/ 窗口 buff ≠ 每击 buff（别合并）/
    指纹轴里出现队友必须 `ensure` 且补完要重做等价 / 已进 `LEGACY_GONE` 的补口径等价用 `git worktree` 跑旧代码 /
    UI 纯展示块用 `DATA_DIAG` + 可测渲染器（输入型归批 4）。
  · **提交**：`aa682d1`（报告 / AGENTS / MEMORY / WORKLOG 同批）。
  · **还剩**：**达妮娅残 3**（C2「引爆」/ C6 引爆 / 蚀域 `repeat`）+ **守岸人 3**（要「声明式场地 + 段位门」，动基线须单独一批）
    = **6 处**；下一步建议先做达妮娅 C2「引爆」（C6 引爆的前置）。
- 2026-11-18 **v410 迁移批 3b：`buff[].id` 模板（按受益者动态生成效果 id）**（报告 `机制交流\82-迁移批3b动态效果id报告.md`）
  · **新通用能力族（不认角色名）**：`buff[].id` 支持 `{…}` 模板 → **同一条规则给 N 个受益者各建一条独立 id 的实例**
    （各带自己的窗口 / 值 / 名称）；模板里的 **`forChr`** = 当前受益者。配套三件：**`hasBuff(id)`**（读生效 buff 表 →
    「这次事件的人是不是**我发出去的那位**」，替代旧内联的 `Map.get(ev.chr)`）、**`when.applied`**（「技能声明附加了什么」的逐字口径：
    `applyOffset + applyEffect + eff + CHARS[].effects`；与 `effAny` 只差 `applyOffset` 一项）、
    **`buff[].thisHit`**（`pre` 阶段写的 buff 也能作用于**本击** —— 结掉 26 号 D60 的一半）；`buff[].off` 也吃模板。
  · **收了 3 处**（等价迁移，一位数字没动）：
    ① **达妮娅 延1【未竟的谎言】**：聚爆 → `da_yy_pb`（`effectdeep` 60%/30s，`thisHit:true` —— 旧内联是**阶段 2**写的，
       延奏那一击的账本就带它）；集谐 → `da_yy_jx_{forChr}`（`forNext` 15%/16s）→ 那位附加【集谐·偏移】后**同 id 重写** 40%
       （身份判定 `hasBuff('da_yy_jx_' + evChr)`）；窗口/清理用新资源 `jxStart`/`jxUntil`。
    ②③ **爱弥斯 延1【不可见的守候】两段**（原 `aimDeep` + 刷新/升级两个内联）：`aim_mode_{forChr}`（`team.except(self)`，
       每人一条 10%/20s）→ 该角色附加【震谐·偏移】/【聚爆效应】后同 id 重写 20%；模态写成 `if: mode === '…'`；
       新资源 `aimStart`/`aimUntil`。**引擎里她的机制分支 2 → 0 处**（离开 27 号名单），达妮娅 5 → 4 处。
  · **★「每成员状态」不用新容器（D70）**：旧实现 `Map<角色,{until,up,start}>` → 声明侧改为**同 id 重写**（值变、窗口照抄声明者资源）
    —— 账本里每人仍是一条、值精确（不是 `0.15+0.25` 相加）。反向自证：摘掉 `hasBuff` → 「不是记着的那位」也被升级（C363）；
    id 写死 → 多人**共用一条**（C362）。
  · **★ 两个坑**：① `when.applied` **不能**把 `offsetMode`/`offsetModeIn`（琳奈/达妮娅按模态自动附加）算进来 —— 旧代码不认，
    多认会凭空点亮；② `forNext` 以前只有 `post`/`postAny` 的 hooks 带 `next`，`pre` 里写 `forNext` 会被**静默跳过** → 本批补上
    （既有唯一用户锁暝是 `phase:"after"`，行为不变）。
  · **逐位等价**：探针 5 组 **43 命中行 + 61 行 buff 账本逐字节相同**（改前 vs 删后；含「升级从下一击起」「同 id 重写窗口不变」
    「换受体立即撤前一条」「聚爆 30 秒窗」）；达妮娅指纹 **8 趟 224 行**、爱弥斯指纹 **4 趟 452 行 0 差异**。
    存档在 `_backup\v410-迁移批3b动态效果id\fp-删前\`。
  · **校验**：**367 项全绿**（+C362/C363/C364；改 C352 资源与规则数、C354 分支数 5→4）；两条基线**一位没动（1,091,342 ｜ 2,392,877）**；
    基准卡 **860/860 零重锁**；指纹 **2623 → 2631 行 0 差异**（+8 = 爱弥斯轴补 2 行**受体** ×4 链）；schema **S0~S5 全 H=0**
    （S3 W74 / S4 W1 / **S5 W0**；新增三条契约：模板必须配归属 / 变量白名单 / **撞名 = H**，反向实测退出码 1）；audit ⑥=0 ⑦=0；scale-basis 0；
    27 号引擎分支 **12 角色/22 处 → 11 角色/19 处**、`buffMap.set` **31 → 29**、`nowActive.push` **7 → 8**。
  · **新纪律（26 号 §4.20 D69~D72）**：`buff[].id` 模板族 / 「每成员状态」= 同 id 重写 / `when.applied` ≠ `effAny`（且不认 offsetMode）/
    `buff[].thisHit` 的语义与边界（`nowActive.push` 那类还写不出）。
  · **还剩**：达妮娅残 **4**（C2 / C6 引爆 / 蚀域 / C6「每击」buff —— 最后一个 `thisHit` 已就位）+ 守岸人 3；爱弥斯 **0 处**。
    **提交**：`4f566e4`。
- 2026-11-18 **v409 迁移批 3a：队伍向原语 `team.except(self)`**（报告 `机制交流\81-迁移批3a队伍向原语报告.md`）
  · **新通用原语族（不认角色名）**：表达式环境新增 **`team`**（`all` / `count` / `except(x)` / `countOf(elem, x)` / `elem(k)` / `has(x)`）
    ＋ **`self`**（= 声明者自己，不是「本次事件的角色」= `evChr`）；`buff[].forChr` 的 `{…}` 模板改成**整串求值并展开数组**
    → 「队伍中除自己以外的角色」终于能写：`forChr:["{team.except(self)}"]`。
    队伍口径 = 轴里出现过的角色键（去 `_` 开头、去重），`Mech.initTeam()` 每次模拟重建一份视图。
  · **收了 3 处**（等价迁移，一位数字没动）：
    ① **心 延奏【身作千灯】**「队伍中除心以外的角色导电伤害加深20%/20s」→ `DATA_STATES.心` 第 ⑫ 条
       （`phase:"after"` 照抄旧位置 → 延奏这一击自己不吃）；删掉引擎里 `[...axisChrs].filter(c => chrCN(c) !== "心")` 那段。
    ② **露帕【追猎】/【荣光】**（两处「队伍构成 − 自己」）→ 新增 `DATA_STATES.露帕`（**4 资源 / 6 规则**）：
       荣光 `team.countOf('热熔', self)`（= 除露帕外的热熔人数，原文「每有一名**除露帕外**的…+3%」）、
       追猎 `team.countOf('热熔')`（队伍热熔人数，3 名额外 +10%）；`lpKey`/`lpState` 与整段内联**物理删除**。
       ★ 追猎/荣光的刷新与撤销在旧内联里**没有角色判断**（队友事件也要跑）→ 那 4 条写 `anyChr:true`；
       「r01 开窗」保持普通规则（队友也可能有叫 `r01` 的技能）。
  · **未收：爱弥斯 2 处**（延1「除自己外」+ 每成员 10%→20% 升级）—— 缺「**每成员状态**」与「**`buff[].id` 模板**」两件能力，登记 81 号 §6（不硬凑）。
  · **逐位等价**：露帕**两侧对拍 51 行 0 差异**（迁前临时 `legacyOn("露帕")` 闸门）＋ 删内联后与存档**51 行逐字节相同**；
    心 **8 趟 136 行 0 差异**（`--legacy off` 迁前存档 vs 删后）。存档全在 `_backup\v409-迁移批3a队伍向原语\fp-删前\`。
  · **★ 顺手补强的两处口径**：① 指纹轴的队友必须 `ensureChar`（`AXES[].ensure`）—— 此前心的受体丽贝卡 z31 **伤害是 0**，
    「队伍向」那半条在指纹里测不出数字；② 心轴新增一行 `14.0 心 a08`，让「**自己不吃**」在指纹里可见。
  · **新纪律（26 号 §4.19 D64~D68）**：`team.*` 原语 / 「队伍向」验收必须给「声明者自己不吃」的反向断言 /
    `countOf` 的第二个参数（含自己 vs 除自己）要挑能分辨的那一档 / `anyChr` 与「开窗」的分工 / **`name` 模板里不要留可能为空的表达式**（空串会被 `Number('')` 变成 0）。
  · **校验**：**364 项全绿**（+C359 心延奏「受益者拿到 / 自己拿不到 / 旧错法会给自己 / 摘规则差 203.794 = 20.00%」、
    C360 露帕 3/2/1 名热熔 → 荣光 15%/6%/3% + 反向 9%、C361 `team.*` 六成员契约 + 参数化反向自证；
    改 C243 判据到数据侧、C357 边界改「6 删 3 留」）；两条基线**一位没动（1,091,342 ｜ 2,392,877）**；
    基准卡 **860/860 零重锁**；指纹 **2564 → 2623 行 0 差异**；schema **S0~S5 全 H=0**（S3 W74 / S4 W1；S5 新增两条契约）；
    audit ⑥=0 ⑦=0；scale-basis 0；27 号机制分支 **23 处/13 角色 → 22 处/12 角色**、角色查找族 **10 → 9**、`buffMap.set` **35 → 31**；
    `LEGACY_GONE` **22 → 23 人**；**提交 `dcf584b`**。
- 2026-11-18 **v408 迁移批 2b-2：心**（4 处；报告 `机制交流\79-迁移批2b-2心报告.md`）
  · **搬净 5 段**：`DATA_STATES.心`（**4 资源 / 11 规则**）= 应世心 100（变1/2/3 +60）｜照世心 300（变5/6 +300）｜统御众机旗标（e03 进 / z06 退）｜
    霆心域 100（`res.txy.init` 表达式读 **mode** → 电磁+1 链进战补 50；轴行「资源」列手填走 pre 规则 `resCol`）
    ＋ z04 消耗应世心 / z06 清照世心（两条 `phase:"after"`，照抄旧内联在 `TL.applyEffects` 之后的位置）
    ＋ 固有【循流引兴替】（`mode === '同奏'` + 变3/变6 → 自身攻击 +50%/8s）
    ＋ C4 的「附加电磁效应/爆发」半条（`on:"effectNotice"` + `anyChr` + `chainMin:4` → 全队全属性 +20%/30s）；
    两个旧状态对象 `xinRes`/`xinTxy` **物理删除**，引擎只留只读视图 `_xinView()/_xinTxyV()/_xinMech()`。
  · **留引擎 4 段（全是通用能力缺失，归批 3）**：延奏【身作千灯】「除心以外」缺 `team.except(self)`（批 3d）｜C1/C3 主动结算【电磁效应】伤害缺「声明式效应伤害」｜
    电磁 dot 不衰减 + C6 电磁可暴击缺「效应结算修饰」｜电磁爆发→霆心域缺跨系统返回值通路（要 `_ap.burst` + `burstConsume`）。
    同奏系统内 3 段（C4 的获得/响应同奏、C1/C3 同奏模态 buff、6 链同奏上限 + 变奏 pending）归批 4。
  · **★ E3 模态（67 号 §6-E3）**：默认模态是「同奏」，而【霆心域】/延奏/4 链全属性只在「电磁」成立 → 声明里把模态写成**输入条件**
    （`if: mode === '电磁'` / `init` 里的 mode 表达式）；指纹轴 `modes:["电磁","同奏"]` 各 4 链 = **8 趟 128 行**；
    ★ C4 用 `effectNotice` 而**不是** `when.effAny`（后者只看技能**声明**了要附加什么，心在同奏模态下 z05/z07/e03/变1/变4
    照样写着 `applyEffect:"电磁效应"`、只是被 `effectMode` 拦住 → 会凭空点亮 C4）。**★ E4**：单角色轴拿不到「除自己」的队伍增益，
    指纹轴保留队友行（丽贝卡 z31 当受体）。
  · **新通用能力 D61**：`res.<id>.init` / `res.max` 的表达式环境补 **`mode`**（首用 = 心 C1「进战不足 50 层补到 50」，只在电磁模态）。
  · **校验**：**361 项全绿**（+C356 / C357 / C358，三条都带反向自证；C180 的「未迁移角色」样例换成 守岸人/景燃）；两条基线**一位没动**（1,091,342 ｜ 2,392,877）；
    基准卡 **860/860 零重锁**；指纹 **2564 行 0 差异**（心 128 行）+ **40 组探针改前/改后逐字节相同**（资源态/effDetail/buff 窗口）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1）；
    audit ⑥=0 ⑦=0；scale-basis 0；`LEGACY_GONE` **21 → 22**；27 号：机制分支 **24 → 23 处**（角色仍 13）、`buffMap.set` **37 → 35**、已声明 **38 → 39**（有资源/规则 25 → 26）、
    引擎状态对象 **4 角色/5 个 → 3 角色/3 个**、角色名比较合计 34 → 33 处、心的「已声明」列 空 → **4资源**。
  · **待拍板（79 号 §7）**：本体「踏月归心最后一段主动触发一次电磁效应伤害，35%×霆心域层数」在引擎里**只在 1 链起**（用的是 C1 的 42%），0 链完全没有这一段（旧缺口，本批照旧未改）。
- 2026-11-18 **v407 迁移批 2b-1：达妮娅**（10 处 / 全库分支最多；报告 `机制交流\78-迁移批2b-1达妮娅报告.md`）
  · **E2 判定**：3 条 `DATA_MODS` 与旧内联是**同一逻辑的两份写法**（乘区/数值/属性改写逐字相同），**差别只在输入来源**
    （内联 = 手填口径 `_hitOpts.daniaVpor/daniaCores/daniaFullCore`；MODS = 真实资源 `res.vpor/res.cores`）→ 取内联口径（0 差异）。
  · **搬净 7 段**：`DATA_STATES.达妮娅`（12 资源 + 19 规则）+ 3 条 MODS 激活；r02 那条因「MODS 的 `add` 读命中前快照」改走 `beforeHit`。
  · **留引擎 5 段**（阻塞原语已登记）：延1 模态延奏（要 `nextChr` 变量 + `buff[].id` 模板）/ C2（要「引爆」事件 + 跨系统写偏谐值满）/ C6 引爆（跨系统效应结算）/ 蚀域（`repeat`）/ C6「每击」buff（`buff.thisHit`）。
  · **E7 结案**：黯核轴行入口（`资源` 列 = 枚数）+ 新卡 `case/达妮娅/a04`（0/1 链 128%、3/6 链 1328%）。
  · **Q1~Q5 待拍板**：按真实资源读（+5.33%/+4.28%/+3.07% 或 −12.95%/−10.90%/−7.83%）、原文「消耗虚质粒子」、固有【伪物弥留】/【蚀刻繁彩】、C1 进战斗熵变。
- 2026-11-01 v163 修复，基线确立
- 2026-11-02 机制文档补完（00/05 由另一会话编写）
- 2026-11-03 重构方案定稿（13 条决策）；data 备份归档；本记忆文件建立
- 2026-11-03 **P0 完成**：`_scripts\test-engine.mjs` 12 项全绿；发现 2 个数据缺陷（重复 code / 段数快照过期）
- 2026-11-03 appfeng 原始 JSON 已固化到 `_scripts\_appfeng-cache\`（65 个文件），以后不用再联网抓
- 2026-11-03 **P1a/P1b 完成**：`Engine.Damage.hit` + `Engine.Harm.execute`；测试 14 项全绿，4 方案数字未变
- 2026-11-03 **P1 全部完成**：新增 `Engine.Buff.isActive()` 返回 `{on,why}`；测试 15 项全绿；`_backup\v174-P1c-Engine.html`
- 2026-11-03 **P2c**：BUFFS 323 条搬到 `data\增益-BUFFS.js`（第 9 个数据文件），HTML 283KB→235KB
- 2026-11-03 **P2a**：修 6 处数据缺陷（见 `_scripts\skill-overrides.json`）；段数自洽 1133/1 例外/0 冲突
- 2026-11-03 权限互踢：两会话并行写同一工作区会导致沙箱 ACL 互踢（文件存在但 ENOENT）；对策见 _memory/协作约定.md，兜底用 pwsh -> node
- 2026-11-03 坑：改倍率时用 `"mult":46` 会前缀命中 `46.0`，产生 `46.35.0` 语法错误 —— 必须写完整旧值
- 2026-11-03 建立 `_memory\WORKLOG.md` 认领表（多会话协作：开工先认领，一个任务一个会话）
- 2026-11-03 **约定1：最终只保留新伤害计算方式**，`computeHit` 适配器只是过渡，P10 前删掉，不留旧路径
- 2026-11-03 **约定2：总伤害回归时由用户提供完整验证数据**（届时提醒用户）
- 2026-11-03 **并行任务**：视频逐帧解析工具由另一会话做，规格 `重构设计\06-视频逐帧解析（并行任务）.md`


- 2026-11-04 P2b 完成：技能表补 hits/energy/unlock（683 多段、219 协奏）；测试 17 项；整文件重写必须保留 DATA_SKILL_BRANCH

- 2026-11-04 P2 完成：BUFFS 数据化 / 数据缺陷修复 / hits+energy+unlock / 双类型 8 条；测试 18 项；KPI 未变
- 2026-11-05 P4 协奏能量：wuthering.wiki 逐段 + wuther.in 补 2 条，479→809/1278（普攻 401/575、重击 123/187、共鸣技能 121/195、变奏 61/61），26 项全绿；19 个 3.x 角色无逐段源
- 2026-11-08 **v206 声骸插槽制落地**：`ECHO_CONFIG` 从 c1a/c1b/c3a/c3b/c4+subsEcho 改成 `slots[5]{star,main,subs}`，总星数 ≤12；
  `echoBonus` / `buildCfgSrc` / `renderEchoPanel` / `ECHO_PRESETS` / `buildDefaultEchoConfig` 全部改按星级取主词条；
  localStorage 旧档在 `loadState` 一次性迁移（并备份到 `ww_sim_state_v1.bak-v205`）；测试 26 → 28 项全绿。
  详见 `重构设计\07-声骸插槽制.md`；备份 `_backup\v206-pre-slots.html`（改前）/ `_backup\v207-UI12-slots.html`（改后）。
- 2026-11-08 顺带查明：`buildDefaultEchoConfig` 里的 `WEAPON_DB2` 是不存在的变量（应为 `WEAPON_DB`）。
  **但不能直接改**：一改新角色就带上默认武器，而 `weaponResoBuffs()` 会对所有已注册角色发谐振 buff
  → 非队内角色给全队加攻击%，今折守 1.36M 会被顶到 1.60M。要修先收窄 `weaponResoBuffs` 到 TEAM 三人。
- 2026-11-08 **v208 赞菲光轴时间口径修正**：用户读数是 02:00 倒计时 → `t = 120 - 读数`
  （01,59,82 = 0.18s，01,35,10 = 24.90s）。旧版按「最早一行归零」整条少 0.18s；v199 版更是整条反的。
  内置轴提成 `AXIS_ZANFEI` 常量；`repairZanfeiAxis()` 在 `loadState` 里识别旧存档、弹框确认后替换。
  赞菲光 KPI 未变（1,900,474）。
- 2026-11-08 **v209/v210 副词条扩充 + 按截图录声骸**：
  副词条从 8 种扩到 12 种（补 生命% / 生命固定 / 防御% / 共鸣效率），固定攻击改成 4 档 60/50/40/30
  （老配置仍是 50，数字不变）；档位值全部来自官方 Roll 表，已与用户截图逐条对上。
  v210 把 赞妮/菲比/漂泊者-衍射 的真声骸（5 件 × 主词条 + 5 条副词条）录进 `ECHO_CONFIG`
  → **赞菲光 1,900,474 → 2,023,710**；今折守 1,360,169 不变。
- 2026-11-08 **v217 偏谐值槽 + 集谐层数自动 + 爱弥斯共鸣模态**：
  `HARM_GAUGE`（gain 3.2/上限 100/锁定 5s）闸住 `谐1` 行；莫宁 r01/r11 谐振场 +50%；
  `jxResp` 5 人 + 自动层数 1+人数；爱弥斯 `mode` 震谐/聚爆 → 延1 全队 +10%/20%。
  **36 项全绿，KPI 未变**；`test-engine.mjs` 补了 main（之前 `node` 直接跑是静默退出）。
  备份 `_backup/v217-harm-gauge.html`（LATEST）。
- 2026-11-08 **v218 琳奈模态偏移 + 莫宁质能等价**：
  琳奈 a31/a41/a51-53/变1 按 `mode` 挂 震谐/集谐·偏移（25s）；r1 全队 +24%、变1 自身衍射 +25%、
  a41 全队谐度破坏增幅 +40。莫宁 静质量能→z11→广域 30s→相对动能→z21+观测标记；
  广域展开谐振场并注入 r01 场地 BUFF（下一次命中起）。**39 项全绿，KPI 未变**。
  备份 `_backup/v218-linnai-monin.html`（LATEST）。
- 2026-11-08 **v219 爱弥斯震谐轨迹 + 达妮娅模态延奏**：
  爱弥斯响应 +10 层 → 光翼共奏追加 5/10 段（每层 +4%）；达妮娅 聚爆 60% / 集谐 15%→40%。
  **41 项全绿，KPI 未变**；备份 `_backup/v219-aim-trail-daniya-outro.html`（LATEST）。
- 2026-11-08 **v220 共鸣链修复 + 心/锁暝专武**：
  赞妮 1/2/3/6 链（6 链 z13 ×3.21，5→6 链 KPI ×1.86）、折枝 2 链 21→27、
  心 1/2/3/4/6 链、锁暝 1-6 链；心/锁暝默认专武 玉阙玄华/沉冥。
  **45 项全绿，KPI 未变**；备份 `_backup/v220-chains-weapons.html`（LATEST）。
- 2026-11-08 **v221 共鸣链批次 2**：
  长离/吟霖/相里要/秋水/露帕/穗穗/尤诺/炽霞/秧秧/釉瑚 共 15 条链；
  缺失 132→117，伤害相关 45→30。**46 项全绿，KPI 未变**；
  备份 `_backup/v221-chains-batch2.html`（LATEST）。
- 2026-11-08 **v222 共鸣链批次 3**：
  千咲/坎特蕾拉/卡卡罗/布兰特/露帕/忌炎/相里要 共 10 条链（含 e21 额外 6 段）；
  缺失 117→107，伤害相关 30→20。**47 项全绿，KPI 未变**；
  备份 `_backup/v222-chains-batch3.html`（LATEST）。
- 2026-11-08 **v223 共鸣链批次 4**：
  卡卡罗6/凌阳5/露西2/夏空4+6/散华1/卜灵1/安可1/吟霖5+6；
  缺失 107→97，伤害相关 20→10。**49 项全绿，KPI 未变**；
  备份 `_backup/v223-chains-batch4.html`（LATEST）。
- 2026-11-08 **v224 武器谐振顶层属性修复**：
  `weaponResoBuffs` 此前只处理 `reso.eff`，漏掉 `atk/elem/skill/crit/...`；
  补顶层属性 + `elemType/skillTypes` 过滤 + `hpPct/defPct`。
  KPI：今折守 1,440,739 ／ 赞菲光 2,474,689。**50 项全绿**；
  备份 `_backup/v224-weapon-reso.html`（LATEST）。
- 2026-11-08 **v225 武器触发/类型补充**：
  修 `defIgnore` 未映射、`def`→defPct、`hp`→hpPct、附加效应通配、elemdeep 属性过滤、
  vuln 效应名匹配。赞菲光 2,474,689 → 2,475,953。**50 项全绿**；
  备份 `_backup/v225-weapon-triggers.html`（LATEST）。
- 2026-11-08 **v226 武器技能类型触发 + 焰光裁定光噪加深**：
  `isActive` 支持技能类型触发；合并重复 eff；焰光裁定普攻后 6s 无视防御 + 光噪加深 50~100%。
  今折守 1,520,073 ／ 赞菲光 2,566,342。**50 项全绿**；
  备份 `_backup/v226-weapon-types.html`（LATEST）。
- 2026-11-08 **v227 四把条件武器补完**：
  白昼之脊/灼霜/天之苍苍/蜃影 的时长/类型/效应易伤按原文补；KPI 未变。**51 项全绿**；
  备份 `_backup/v227-weapon-conditional.html`（LATEST）。
- 2026-11-08 **v228 莫特斐/秋水链**：
  莫特斐 1/5（加强音协同）、秋水 3（穿雾 2 颗子弹）；缺失 97→94，伤害相关 10→7。
  **52 项全绿，KPI 未变**；备份 `_backup/v228-chain-motefei-qiushui.html`（LATEST）。
- 2026-11-08 **v229 castTypes**：
  新增 `castTypes` 施放类型；赞妮 4 重斩=普攻施放/重击伤害，焰光裁定触发。
  赞菲光 2,566,342 → 2,938,909。**53 项全绿**；备份 `_backup/v229-casttypes.html`（LATEST）。
- 2026-11-08 **v230 丹瑾2/卜灵6链**：
  丹瑾 e12 朱蚀之刻 +20%；卜灵五雷荡煞阵→三才合一（6链 50%）。
  缺失 94→92，伤害相关 7→5。**54 项全绿，KPI 未变**；
  备份 `_backup/v230-chain-danjin-buling.html`（LATEST）。
- 2026-11-08 **v231 尤诺2链**：
  苍白死光 5→10 层（4%/层），10 层额外 +40% 全伤。
  缺失 92→91，伤害相关 5→4。**55 项全绿，KPI 未变**；
  备份 `_backup/v231-chain-yunuo.html`（LATEST）。
- 2026-11-08 **v232 千咲4链**：
  虚无绞痕 → 直接伤害附虚湮（ICD 2s→1s）；虚湮每层 2% 无视防御接入防御区。
  缺失 91→90，伤害相关 4→3。**56 项全绿，KPI 未变**；
  备份 `_backup/v232-chain-qianxiao.html`（LATEST）。
- 2026-11-08 **v233 釉瑚2链**：
  诗中物对偶/联珠/合说加成额外生效一次（70%→140%，175%→350%）。
  缺失 90→89，伤害相关 3→2。**57 项全绿，KPI 未变**；
  备份 `_backup/v233-chain-youhu.html`（LATEST）。
- 2026-11-08 **v234 护盾/功能第一刀**：
  3 个护盾技能 + 荣斗铸锋/冥途夜行套装触发；C56。**58 项全绿，KPI 未变**；
  备份 `_backup/v234-shield-utility.html`（LATEST）。
- 2026-11-08 **v235 治疗事件**：
  釉瑚 e11/尤诺 e4 标记治疗；隐世回光/星构寻辉套装触发。C57。
  **59 项全绿，KPI 未变**；备份 `_backup/v235-heal-sets.html`（LATEST）。
- 2026-11-08 **v236 守岸人/维里奈/白芷治疗**：
  守岸人 e01 治疗触发隐世回光 p5；今折守 1,597,988。C58。
  **60 项全绿**；备份 `_backup/v236-heal-kpi.html`（LATEST）。
- 2026-11-08 **v237 渊武3链**：
  `defMult` 防御加算；e11 倍率 7.96→20.67。缺失 89→88，伤害相关 2→1。
  **61 项全绿，KPI 未变**；备份 `_backup/v237-yuanwu-chain.html`（LATEST）。
- 2026-11-08 **v238 布兰特护盾**：
  a11 全队护盾事件（30s，护盾量待补）→ 荣斗套装。C60。
  **62 项全绿，KPI 未变**；备份 `_backup/v238-brant-shield.html`（LATEST）。
- 2026-11-08 **v239 鉴心/桃祈护盾**：
  e31-e34 / a21-a23 护盾事件；C61。**63 项全绿，KPI 未变**；
  备份 `_backup/v239-shields2.html`（LATEST）。
- 2026-11-08 **v240 功能状态**：
  utility 抗打断/牵引/不倒下；心 r01、鉴心 e31-e34 已标注。C62。
  **64 项全绿，KPI 未变**；备份 `_backup/v240-utility-flags.html`（LATEST）。
- 2026-11-08 **v241 协奏能量**：
  读取 energy.concerto（809 条），runSimulation.energy 累计；C63。
  **65 项全绿，KPI 未变**；备份 `_backup/v241-concerto.html`（LATEST）。
- 2026-11-08 **v242 奥古斯塔被动护盾**：
  2.5% 生命+350/5s/0.5s ICD；C64。**66 项全绿，KPI 未变**；
  备份 `_backup/v242-augusta-shield.html`（LATEST）。
- 2026-11-08 **v243 锁暝同奏**：
  锁暝 r01 获得同奏，心变2 响应；C65。**67 项全绿，KPI 未变**；
  备份 `_backup/v243-duet-suoming.html`（LATEST）。
- 2026-11-08 **v244 景燃画地护盾**：
  1.6% 生命+700/5s/0.5s ICD；变1/e01/e21 后 15s。C66。
  **68 项全绿，KPI 未变**；备份 `_backup/v244-jingran-shield.html`（LATEST）。
- 2026-11-08 **v245 卜灵/白芷延奏治疗**：
  延1 标记治疗；C67。**69 项全绿，KPI 未变**；
  备份 `_backup/v245-heal-outro.html`（LATEST）。
- 2026-11-08 **v246 丹瑾4链**：
  轴资源列=彤华；≥60 时缭乱/纷落暴击+15%。C68。
  缺失 88→87，伤害相关 1→0；**70 项全绿，KPI 未变**；
  备份 `_backup/v246-danjin-chain4.html`（LATEST）。
- 2026-11-08 **v247 心延迟同奏**：
  变1/2/3 → 下一次 r01/r02 获得同奏。C69。**71 项全绿，KPI 未变**；
  备份 `_backup/v247-xin-duet.html`（LATEST）。
- 2026-11-08 **v248 心资源**：
  应世心/照世心（+60/+300）；C70。**72 项全绿，KPI 未变**；
  备份 `_backup/v248-xin-resource.html`（LATEST）。
- 2026-11-08 **v249 锁暝妄执**：
  r01/变奏 +200；C71。**73 项全绿，KPI 未变**；
  备份 `_backup/v249-suo-resource.html`（LATEST）。
- 2026-11-08 **v250 莫宁干涉标记**：
  处决观测标记 → 干涉标记 + 全队暴伤（ER 公式）；C72。
  **74 项全绿，KPI 未变**；备份 `_backup/v250-moning-interfere.html`（LATEST）。
- 2026-11-08 **v251 清宵心识锁定**：
  集谐干涉 +1 层，每层 2%/前7层 5%；C73。**75 项全绿，KPI 未变**；
  备份 `_backup/v251-qingxiao-mark.html`（LATEST）。
- 2026-11-08 **v252 清宵琴心/剑韵**：
  行罚+45、金声再+30、改韵易调+30；C74。**76 项全绿，KPI 未变**；
  备份 `_backup/v252-qingxiao-res.html`（LATEST）。
- 2026-11-08 **v253 锁暝同奏上限**：
  自身至多 1 层，重复刷新；C75。**77 项全绿，KPI 未变**；
  备份 `_backup/v253-duet-cap.html`（LATEST）。
- 2026-11-08 **v254 陆·赫斯黄金裁量**：
  日髓300→斩杀日冕+110%；C76。**78 项全绿，KPI 未变**；
  备份 `_backup/v254-luhess-gold.html`（LATEST）。
- 2026-11-08 **v255 达妮娅黯核**：
  r02 每枚黯核 +150%；C77。**79 项全绿，KPI 未变**；
  备份 `_backup/v255-dania-cores.html`（LATEST）。
- 2026-11-08 **v256 达妮娅蚀域**：
  r31 后 7 次 r11；C78。**80 项全绿，KPI 未变**；
  备份 `_backup/v256-dania-domain.html`（LATEST）。
- 2026-11-08 **v257 达妮娅熵变**：
  r21 → 攻击+30%/12s；C79。**81 项全绿，KPI 未变**；
  备份 `_backup/v257-dania-entropy.html`（LATEST）。
- 2026-11-08 **v258 达妮娅虚质**：
  幻灭普攻 +50%；C80。**82 项全绿，KPI 未变**；
  备份 `_backup/v258-dania-particle.html`（LATEST）。
- 2026-11-08 **v259 达妮娅黯核获取**：
  12s/枚，上限3；C81。**83 项全绿，KPI 未变**；
  备份 `_backup/v259-dania-coregain.html`（LATEST）。
- 2026-11-08 **v260 爱弥斯同步率**：
  二段蓄力+100、光翼共奏-100；C82。**84 项全绿，KPI 未变**；
  备份 `_backup/v260-aim-sync.html`（LATEST）。
- 2026-11-08 **v261 陆·赫斯阵列**：
  空11→a21；C83。**85 项全绿，KPI 未变**；
  备份 `_backup/v261-luhess-array.html`（LATEST）。
- 2026-11-08 **v262 爱弥斯即刻响应**：
  z02/z12 暴伤+300%；C84。**86 项全绿，KPI 未变**；
  备份 `_backup/v262-aim-instant.html`（LATEST）。
- 2026-11-08 **v263 清宵天钧前**：
  昙体普攻/闪避反击+100%；C85。**87 项全绿，KPI 未变**；
  备份 `_backup/v263-qingxiao-pre.html`（LATEST）。
- 2026-11-08 **v264 终局之释义**：
  斩杀日冕叠层，r1 每层+25%；C86。**88 项全绿，KPI 未变**；
  备份 `_backup/v264-luhess-layers.html`（LATEST）。
- 2026-11-08 **v265 黄金日髓**：
  曜后空11/日髓阵列 +110%；C87。**89 项全绿，KPI 未变**；
  备份 `_backup/v265-luhess-golden.html`（LATEST）。
- 2026-11-08 **v266 陆·赫斯6链**：
  终局每层额外+40%；C88。**90 项全绿，KPI 未变**；
  备份 `_backup/v266-luhess-c6.html`（LATEST）。
- 2026-11-08 **v267 黄金条件**：
  非黄金 e31 不再强化；C89。**91 项全绿，KPI 未变**；
  备份 `_backup/v267-golden-fix.html`（LATEST）。
- 2026-11-08 **v268 陆·赫斯6链集谐**：
  对集谐干涉视为+2层；C90。**92 项全绿，KPI 未变**；
  备份 `_backup/v268-luhess-jx.html`（LATEST）。
- 2026-11-08 **v269 陆·赫斯日髓**：
  变奏+100、消耗100；C91。**93 项全绿，KPI 未变**；
  备份 `_backup/v269-luhess-energy.html`（LATEST）。
- 2026-11-08 **v270 莫宁治疗**：
  r01/r11 谐振场治疗；C92。**94 项全绿，KPI 未变**；
  备份 `_backup/v270-moning-heal.html`（LATEST）。
- 2026-11-08 **v271 达妮娅类型**：
  虚质>0 幻灭普攻转共鸣解放；C93。**95 项全绿，KPI 未变**；
  备份 `_backup/v271-dania-type.html`（LATEST）。
- 2026-11-08 **v272 锁暝念起念深**：
  e03/e04 切换；C94。**96 项全绿，KPI 未变**；
  备份 `_backup/v272-suo-phase.html`（LATEST）。
- 2026-11-08 **v273 达妮娅双类型**：
  伤害=共鸣解放/施放=普攻；C95。**97 项全绿，KPI 未变**；
  备份 `_backup/v273-dania-cast.html`（LATEST）。
- 2026-11-08 **v274 达妮娅共形**：
  r02+40、r31消耗；C96。**98 项全绿，KPI 未变**；
  备份 `_backup/v274-dania-conformal.html`（LATEST）。
- 2026-11-08 **v275 共形门控**：
  未满不消耗；C97。**99 项全绿，KPI 未变**；
  备份 `_backup/v275-conformal-gate.html`（LATEST）。
- 2026-11-08 **v276 清宵弦剑**：
  z01→z11 +100%；C98。**100 项全绿，KPI 未变**；
  备份 `_backup/v276-qingxiao-tian.html`（LATEST）。
- 2026-11-08 **v277 弦剑锁定**：
  z01 +3层心识；C99。**101 项全绿，KPI 未变**；
  备份 `_backup/v277-qingxiao-lock.html`（LATEST）。
- 2026-11-08 **v278 手动前置**：
  轴列 pre/flag；C100。**102 项全绿，KPI 未变**；
  备份 `_backup/v278-manual-pre.html`（LATEST）。
- 2026-11-08 **v279 黯核前置**：
  r02 前置黯核；C101。**103 项全绿，KPI 未变**；
  备份 `_backup/v279-manual-cores.html`（LATEST）。
- 2026-11-08 **v280 手动可见**：
  轴显示前置/满足；z13 焰光；C102。**104 项全绿，KPI 未变**；
  备份 `_backup/v280-manual-note.html`（LATEST）。
- 2026-11-08 **v281 同奏满足**：
  满足开关→同奏1层；C103。**105 项全绿，KPI 未变**；
  备份 `_backup/v281-duet-flag.html`（LATEST）。
- 2026-11-08 **v282 轴表渲染**：
  前置/满足列验证；C104。**106 项全绿，KPI 未变**；
  备份 `_backup/v282-axis-render.html`（LATEST）。
- 2026-11-08 **v283 共鸣率前置**：
  r31 同步/共鸣顶满；C105。**107 项全绿，KPI 未变**；
  备份 `_backup/v283-manual-reso.html`（LATEST）。
- 2026-11-08 **v284 currentAxis**：
  pre/flag 不丢失；C106。**108 项全绿，KPI 未变**；
  备份 `_backup/v284-axis-state.html`（LATEST）。
- 2026-11-08 **v285 满足覆盖**：
  e01/z13 flag；C107/C108。**110 项全绿，KPI 未变**；
  备份 `_backup/v285-flag-coverage.html`（LATEST）。
- 2026-11-08 **v286 心资源**：
  z04/z06 手动；C109。**111 项全绿，KPI 未变**；
  备份 `_backup/v286-xin-manual.html`（LATEST）。
- 2026-11-08 **v287 妄执清空**：
  e03/e04 满800清空；C110。**112 项全绿，KPI 未变**；
  备份 `_backup/v287-suo-wangzhi.html`（LATEST）。
- 2026-11-08 **v288 禁锁契主**：
  e01→12s强化；C111。**113 项全绿，KPI 未变**；
  备份 `_backup/v288-suo-jinsuo.html`（LATEST）。
- 2026-11-08 **v289 禁锁过期**：
  13s后失效；C112。**114 项全绿，KPI 未变**；
  备份 `_backup/v289-jinsuo-expiry.html`（LATEST）。
- 2026-11-08 **v290 协契**：
  延奏+同奏→30s；C113。**115 项全绿，KPI 未变**；
  备份 `_backup/v290-suo-xieqi.html`（LATEST）。
- 2026-11-08 **v291 协契增伤**：
  下一位导电+30%；C114。**116 项全绿，KPI 未变**；
  备份 `_backup/v291-xieqi-buff.html`（LATEST）。
- 2026-11-08 **v292 统御众机**：
  e03/z06 状态；C115。**117 项全绿，KPI 未变**；
  备份 `_backup/v292-xin-tongyu.html`（LATEST）。
- 2026-11-08 **v293 心前置**：
  z04 前置60；C116。**118 项全绿，KPI 未变**；
  备份 `_backup/v293-xin-pre.html`（LATEST）。
- 2026-11-08 **v294 达妮娅前置**：
  a11 前置虚质；C117。**119 项全绿，KPI 未变**；
  备份 `_backup/v294-dania-pre.html`（LATEST）。
- 2026-11-08 **v295 达妮娅满足**：
  a11 flag；C118。**120 项全绿，KPI 未变**；
  备份 `_backup/v295-dania-flag.html`（LATEST）。
- 2026-11-08 **v296 心6链**：
  重击+60%；C119。**121 项全绿，KPI 未变**；
  备份 `_backup/v296-xin-c6.html`（LATEST）。
- 2026-11-08 **v297 清宵前置**：
  z11 前置100；C120。**122 项全绿，KPI 未变**；
  备份 `_backup/v297-qingxiao-pre.html`（LATEST）。
- 2026-11-08 **v298 剩余清单**：
  文档 16；**122 项全绿，KPI 未变**；
  备份 `_backup/v298-gap-report.html`（LATEST）。
- 2026-11-08 **v299 破隙移除同奏**：
  e01 清同奏/耗20协奏；C121。**123 项全绿，KPI 未变**；
  备份 `_backup/v299-jinsuo-reset.html`（LATEST）。
- 2026-11-08 **v300 同奏buff清除**：
  duet_gain 消失；C122。**124 项全绿，KPI 未变**；
  备份 `_backup/v300-duet-buff.html`（LATEST）。
- 2026-11-08 **v301 验收报告**：
  文档 17；**124 项全绿，KPI 未变**；
  备份 `_backup/v301-acceptance.html`（LATEST）。
- 2026-11-08 **v302 赞妮6链**：
  整队6/5链×1.928；C123。**125 项全绿，KPI 未变**；
  备份 `_backup/v302-zan-c6.html`（LATEST）。
- 2026-11-08 **v303 验收更新**：
  6链×1.928；**125 项全绿，KPI 未变**；
  备份 `_backup/v303-acceptance.html`（LATEST）。
- 2026-11-08 **v304 念劫**：
  a10/a11 念劫→念起；C124。**126 项全绿，KPI 未变**；
  备份 `_backup/v304-suo-jinjie.html`（LATEST）。
- 2026-11-08 **v305 验收补念劫**：
  文档 17/126；**126 项全绿，KPI 未变**；
  备份 `_backup/v305-final.html`（LATEST）。
- 2026-11-08 **v306 轴行诊断**：
  🔍 面板/模态徽章；C125。**127 项全绿，KPI 未变**；
  备份 `_backup/v306-diag.html`（LATEST）。
- 2026-11-08 **v307 手动列提示**：
  未接前置红字/灰框；C126。**128 项全绿，KPI 未变**；
  备份 `_backup/v307-diag2.html`（LATEST）。
- 2026-11-08 **v308 注释/文档**：
  顶部总注释/关键函数 JSDoc/19/20 文档；**128 项全绿，KPI 未变**；
  备份 `_backup/v308-comments.html`（LATEST）。
- 2026-11-08 **v309 buff归属修复**：
  自身被动不再串到队友；**129 项全绿**；今折守 1,374,212 / 赞菲光 2,736,208；
  备份 `_backup/v309-owner-filter.html`（LATEST）。
- 2026-11-08 **v310 手动消耗/开关**：
  「消耗」列 + ⚙ 手动开关；**133 项全绿，KPI 未变**；
  备份 `_backup/v310-manual.html`（LATEST）。
- 2026-11-08 **v311 光主6链减抗**：
  e11/e12 衍射抗-10%/20s；C132。**134 项全绿，KPI 未变**；
  备份 `_backup/v311-lum-c6.html`（LATEST）。
- 2026-11-08 **v312 三队链**：
  光主1/2/5、菲比1/3/6；C133/C134。**136 项全绿，KPI 未变**；
  备份 `_backup/v312-chains.html`（LATEST）。
- 2026-11-08 **v313 守/汐/枝链**：
  今汐C1/折枝C4触发修正；C135。**137 项全绿，KPI 未变**；
  备份 `_backup/v313-chains2.html`（LATEST）。
- 2026-11-18 **v403 机制欠账批（用户 11-18 20:41 的 5 项）**：
  ①绯雪【霜冻效应】= 1108.json 共鸣回路【万世霜天】：绯雪在队时「附加霜渐」→ 改写为霜冻；**每次附加按目标当前【霜冻效应】上限层数结算一次**（不是当前层数）、倍率**共用霜渐公式**（`EFFECT_F_MULT` 同表、`ANOM_BASE_90=3674`）、冰冻期间可继续叠（**不** clearsOnMax）；见心 r01/居合 a21 命中且 ≥10 层 → 消耗 10 层 + 【霜结】2 秒（**无伤害**，官方词条只有「无法进行任何动作，持续 2 秒」）；霜罚 e11/e21 移除霜结；雪锈 1/2/3 层 = 30% / 额外 102%（3 链 +488% = 590%）/ 再 +30% 与 C6 最终 +25%。
  ②洛瑟菈【胶卷】补齐**消耗侧**（队友除她以外附加霜渐 → 消耗 1 层 → 追加 2 次霜渐，每 0.5 秒 1 次）+【变焦】（每层声骸技能暴击伤害 +10%，声骸模态才给）+ 铭记加成。
  ③`heal` 新增 `atkPct`（面板攻击%）与 `defPct`（面板防御%）两档，与 `flat`/`lifePct` 并存；11 个技能补数值（卜灵延1 5,225.76 / 守岸人 r01 10,684.17 / 尤诺 e4 1,973.68 / 釉瑚 e11 3,780.41 / 莫宁 r01 3,488.67 …）；**治疗量为 0 从未切断「治疗时」触发**（判据是 `sd.heal` 存在性、窗口只看 `ticks`）→ 基线零变化。
  ④千咲/风主 +3 上限：`teamHasQX` 近似 → 声明化（延奏窗口 + `mainMult>0` 命中后 15/10 秒，同 id 刷新 = 不可叠加）；静态 BUFFS `effcap_yzz` 删除；`FEATURES.qianxiaoInTeam` 留反证。
  ⑤光噪上限核查：**有 2 个来源**（千咲「【异常效应】+3」、穗穗【康衢之谣】山河水境「对应【异常效应】+3」），208 武器 / 33 合鸣 / 其余角色全部否；光噪 = 基础 10（项目值，官方无明文）+ 穗穗 3 + 千咲 3 = **16**。
  **349 项全绿**（+C342~C346）；基准 859/859；指纹 2502 行 0 差异（32 行有意差异已登记 `INTENT`）；schema S0~S5 H=0；audit ⑥=0 ⑦=0；
  备份 `_backup\v403-机制欠账批\`（改前 6 文件）；报告 `机制交流\74-机制欠账批报告.md`；提交 `71f69ad`。
- 2026-11-18 **v404 迁移批 2a-1（露西 C2 + C3 + 67 号 §6-E1 结案）**：
  ①**露西 C2**（1511.json mingzuo C2「施放共鸣技能·脉冲干扰后额外造成 1 次 450% 的衍射伤害，该次伤害为重击伤害」）——
  引擎「额外命中族」那一行 `_mkE("z21", 450, …)` **删掉**，改 `DATA_STATES.露西` 的 `append{skill:"z21",times:1,mult:450,tag:"露西2·脉冲干扰追加"}` + `when.skill:"e11"` + `chainMin:2`
  （借 z21 = 重击·双线程，衍射/重击，与原文「视为重击伤害」对齐）。
  ②**露西 C3**（mingzuo C2 第三条「骇破响应·数据崩解的伤害倍率提升 65%」）—— `TL.harmStep` 里的 `chrCN(c)==="露西" && chain>=3 → ×1.65` **删掉**，
  改**数据侧** `data\角色-面板.js` 的 `harmResp.chainMult:{"3":1.65}` + 引擎一处通用读取（取 ≤ 当前链数的最大门槛，不认角色名）。
  ★ 为什么不在 `DATA_STATES`：`Mech.harm` 在 `TL.harmStep` **之后**跑，只能看 `details[]`、改不了倍率（26 号 §4.14 **D46**）。
  ③★ **67 号 §6-E1 结案**：复现「legacy on 侧拿不到 SQL 的 270%/560%」—— `z31.mult` **238.6**（on）vs **882.82**（off，链 0/1）/ **1,574.76**（off，链 2 起），
  每档 1 行、共 5 行（链 0/1/2/3/6）。删内联 + 露西进 `LEGACY_GONE`（17 → **18 人**）后，把指纹轴序**改回真实施放序 e21（得 SQL）→ z31（消耗）**，
  指纹从此覆盖 270%/560%（`z31` 链 0 8,271.292108 / 链 3 14,754.196732 / 链 6 32,550.495884），行数仍 70、全量仍 2502。
  ④⛔ **露西的 legacy 回退从此不可用**：旧内联已物理删除，写 `FEATURES.legacyRoleBranches["露西"] = true` **不是回退**而是「关掉声明侧」——
  实测丢 SQL（链 0/1 累计 −6,035.807754）、丢 C2 追加（链 2/3 −4,216.127238、链 6 −9,301.559062）。**回退只能 `git revert`**（与 v397 批 1 同一约定）。
  ⑤**等价证据**：删前 `--legacy off --rows` **76 行** vs 删后同轴 **76 行 → 0 差异**；探针（`.jxai\tmp\b2a1\probe.mjs`）**193 行 → 0 差异**
  （骇破响应 **58,182.376350**（链 0/1/2）↔ **96,000.920977**（链 3/6），比值 ×1.65）；全量指纹 **2502 行 0 差异**；859 张基准卡零重锁；两条基线一位没动（1,091,342 ｜ 2,392,877）。
  ★ 顺手补的坑：**指纹的「行存在」≠「机制被覆盖」** —— `谐1` 行一直在，但偏谐槽只涨到 70/100、从未处决（`hits[].dmg` 恒 0），
  C3 的 ×1.65 在指纹里**根本看不见**（骇破响应伤害走 `effTotal/effDetail`，26 号 §4.14 **D48**）。
  **350 项全绿**（+C347：C2 链 0/1 无追加、链 2 1 段 ×450；C3 两档数值；反向自证「摘掉 chainMult → 回链 0 值」；引擎源码露西内联双 0 命中）；
  schema S0~S5 H=0（S3 W74 / S4 W1）；audit ⑥=0 ⑦=0；scale-basis 0；27 号重生成（机制分支 31 处/16 角色 → **30 处/15 角色**、额外命中族 2 → **1 处**、分级不变）。
  备份 `_backup\v404-迁移批2a-1\`（pre/post 各 6 文件 + `fp-删前\` 指纹 3 份 / 探针 2 份 / 探针脚本）；报告 `机制交流\75-迁移批2a-1报告.md`；提交 `3ce9b93`。
- 2026-11-18 **v405 迁移批 2a-2（陆·赫斯 a21 / 穗穗 C2 / 丹瑾 C2）**：
  ①**陆·赫斯 空11 → a21**（4638，`expandAuto`）：原文「落地时立即引爆日髓阵列」→ 删掉 `chrCN(ev.chr)==="陆·赫斯" && ev.skill==="空11"` 内联，
  改读**技能级字段** `data\角色-技能.js` 的 `空11.followUp=[{skill:"a21",delay:0.01,note:"日髓阵列引爆"}]`（引擎通用循环，与 `auto.timesAdd` 同族）。
  ★ **`followUp` 插的是轴事件**（会触发 buff、走效应附加），与今汐 `attach`（记账阶段追加 `hits[]`、不进轴）**不是一回事**。
  ★ 新技能级字段必须同时加进 `loadSkillsFor` 的**白名单**，否则静默丢弃（第一次跑指纹 2502 → **2493** 就是它）。
  ②**穗穗 C2**（5505，事件驱动）：「使**触发该效果的角色**爆伤 +50%/30s」→ `DATA_STATES.穗穗` 一条 `pre` 规则
  （`anyChr:true` + `chainMin:2` + `when.effAny:[光噪/聚爆/霜渐/风蚀/电磁]` + `buff{zone:"cdm",value:.5,dur:30,**forChr:["{evChr}"]**}`）。
  ★ 67 号 §6-E8 的坑：静态 BUFFS 按「**技能所有者**」归属（`isActive` 第 3 步 `chrSame(b.chr,ev.chr)`），这条必须按「**事件触发者**」——
  为此给 `Mech` 补 3 个**通用**能力：表达式变量 **`evChr`**、`buff[].forChr` 元素支持 **`{}` 模板**、**`when.effAny`**。
  `ssKey`/`ssChain` 一并物理删除（27 号「角色查找族」11 → 10）。
  ③**丹瑾 C2**（6646）：「对携带【朱蚀之刻】的目标伤害 +20%」→ `DATA_STATES.丹瑾` **两条互补规则**（`phase:"after"`，成立写 `dj_c2_dmg`（`start:0/end:10000` 原样照抄）/ 不成立 `buff:{id,off:true}` 撤销 = v400 补的 `buff[].off`，正是 26 号 §4.9 D26 当时缺的原语）。
  ★ **`phase:"after"` 不能写 `pre`**：旧内联在 `TL.applyEffects` **之后**，所以「附加朱蚀之刻的那一击自己不吃、下一击起吃」是真实口径，写 `pre` 每档差 1 行。
  ★ 加临时 `legacyOn` 闸门时，`else if (buffMap.has(id)) delete(id)` 这半边**也要一起闸**，否则闸门一开就把声明侧刚写的 buff 删掉（本批踩过）。
  ④**等价证据**：三处 **226 行逐位 0 差异**（陆·赫斯 78 / 穗穗 72 / 丹瑾 76；穗穗另做了**两侧对拍** 18 行 ×4 链 0 差异，唯一差异是 v403 登记过的 `sui_effcap_dyn` 有意差异，本批 `INTENT` 整表清空）；
  全量指纹 **2502 行 0 差异**（行数不变=正确，无新增轴）；基准卡 **859/859 零重锁**（陆·赫斯**没有卡** → 靠指纹轴 + C348 守）；两条基线**一位没动（1,091,342 ｜ 2,392,877）**。
  **353 项全绿**（+C348/C349/C350，三条都带反向自证）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1）；audit ⑥=0 ⑦=0；scale-basis 0；
  `LEGACY_GONE` **18 → 19**（+穗穗）；27 号重生成：机制分支 **30 处/15 角色 → 28 处/13 角色**、角色查找族 **11 → 10**、BUFFS 490、分级 A1/B13/C11/D35 不变。
  ★ 27 号「机制分支」对「预先算好链数」的写法**是盲的**（穗穗 C2 写 `ssChain>=2`、从不写角色名 → 只被算成「角色查找族」）；判「搬干净」要看具体行（26 号 §4.15 **D53**）。
  备份 `_backup\v405-迁移批2a-2\`（pre/post 各 6 文件 + `fp-删前\` 删前/删后指纹 + 穗穗两侧对拍 + 3 支探针）；报告 `机制交流\76-迁移批2a-2报告.md`；提交 `ddefd55`。
  **剩 18 处**：2a 1 处（漂湮 C5，会动数字，单独立项）/ 2b 14 处（达妮娅 10 + 心 4）/ 2d 3 处（守岸人星域，她在预设队 → 迁完基线必须一位不动）。
- 2026-11-18 **v406 迁移批 2a-3（漂泊者-湮灭 C5 · 单独立项 · **按原文改正、会动数字**）**：
  ①**原文逐字**（`1604.json` mingzuo C5【万物寂听】）：「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，此次伤害为**第5段普攻伤害的50%**。」
  暗涌入口 = 共鸣回路【永夜开明】「**施放灭音后，进入暗涌状态**，在该状态下：普攻**替换为**强化普攻（a6~a10）」→ z11 = 重击·灭音。
  ②**旧内联错两处**：`_mkE("a5", 50, …)` —— 触发技能 `a5` = **常态第五段 188.88%**（暗涌里打不出来），
  应为 **`a10` = 暗流·普攻第五段 228.15%**；倍率 `50`（50% of ATK）应为 **228.15×50% = 114.075%**（折枝 C6「神来之笔×120%」同一读法）。
  ⇒ 旧实现**在真实排轴里从不触发**（0 收益），只在「没进暗涌却写 a5」的错轴里白给 50%。
  ③**落地**：删内联（连带族工具 `_mkE` 与 `_chE` → 全库「额外命中族」内联 **1 → 0 处**）；`DATA_STATES.漂泊者-湮灭` =
  `when.skills:["a10"]` + `chainMin:5` + **`gate:{res:"anyong",min:1}`（暗涌状态门，z11 写入）** + `append{skill:null,mult:"228.15*0.5"}`。
  ★ v389 的注释「a10 自带暗涌语义、不需要状态门」**不成立**（轴里能手写任何 id）→ 26 号 **D54**。
  ④**数字变化（D40）**：完整轴链 0~4 **一位不动**；链 5 **−2,799.150963**、链 6 **−2,896.254935**（唯一变化行 = 5.6s 的 a5 假追加；
  累计差 = 逐行之和 ✓）；**另半处**：补前提条件后「a10 单跑、不进暗涌」**−4,930.782040/次**（改前白拿）→ **D55**「改正类批的两半要分开量化」。
  ⑤**覆盖**：新增工具能力 **`SEED_CASES`**（`baseline-gen.mjs`）+ 数据侧 `initFromAxis:{anyong:"anyong"}` →
  `case/漂泊者-湮灭/a10` 带 `seed:{anyong:1}`，**6 链覆盖保住、数值一位没变**（14,792.346）；`rotation/@c6` 的 `z11 → a10` 前置天然满足门 → 逐字节不变。
  ⑥**校验**：**354 项全绿**（+C351 含反向自证；按新口径改写 C143（改成反向守「a5 不再有追加」）与 C299（补 z11 前置））；
  两条基线**一位没动（1,091,342 ｜ 2,392,877）**；基准卡 **859/859 零重锁**（漂湮 5 卡数值零变化、`relock.oldValues` = **0 条**）；
  指纹 **2502 → 2564 行（+62）0 差异**（漂湮此前「有卡无轴」，本批补轴）；schema **S0~S5 全 H=0**（S3 W74 / S4 W1）；audit ⑥=0 ⑦=0；scale-basis 0；
  `LEGACY_GONE` **19 → 20**。
  ⑦**27 号两行**：「额外命中族」**1 角色/1 处 → 0/0**；`DATA_STATES` 有资源/规则 **23 → 24**；机制分支仍 **28 处/13 角色**
  （漂湮那一处本来算在额外命中族里 → 承 D39/D53「看具体行、不看总数」）、角色查找族 10、BUFFS 490、分级 A1/B13/C11/D35 不变。
  ⑧**还剩**：**2a 清零 ✅**（12 处/12 角色）；剩 **17 处** = 2b 14（达妮娅 10 / 心 4）+ 2d 3（守岸人星域）。**下一批建议**：达妮娅 10 处（先判 3 条死数据 `DATA_MODS`）→ 心 4 处（连默认模态一起收）→ 守岸人星域 3 处（单独立项、先只读量化）。
  备份 `_backup\v406-迁移批2a-3\`（pre/post 各 13 文件 + `fp-删前\` 探针与改前/改后 json）；报告 `机制交流\77-迁移批2a-3报告.md`；提交 **`90c4bfc`**。
- 2026-11-18 **v406 迁移批 2a-3（漂泊者-湮灭 C5，单独立项；**按原文改正、会动数字**）—— 开工预登记（22:08）**：
  派单要求（64 号 §5 批 2a 最后 1 处 / 72 号 §8）：原文 `1604.json` mingzuo C5【万物寂听】逐字「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，
  此次伤害为**第5段普攻伤害的50%**」→ **旧内联的触发技能写错**（写 `a5` = 常态第五段 188.88%、倍率写 50% of ATK）、
  **声明侧写的 `a10`（暗流·普攻第五段 228.15%）才对**，额外一段应为 **114.075%**（228.15×50%，与折枝 C6「神来之笔×120%」同一口径）。
  本批按 D40 三件套（前后逐行归因 + 累计差=逐行之和 + 反向自证）+ 补「暗涌状态」状态门 + 覆盖窗口基准卡。**验收口径：两条预设基线一位不动**（他不在预设两队）。
## 七、2026-11-04 复核更正：ENOENT 不是 Node 间歇失效，是路径差一个字

> ⚠ **2026-11-21 更新（v434.1）**：目录已改名成 **`鸣潮伤害模拟器2`（潮 U+6F6E）**，本节说的「差一个字」这个坑自此从根上消除了。
> 本节其余文字是 2026-11-04 当时的诊断记录、旧名原文保留（改了反而失真）；**新写的路径一律用「鸣潮」**。

**目录是 `鸣朝伤害模拟器2`（朝 U+671D），HTML 是 `鸣潮伤害模拟器.html`（潮 U+6F6E）。**
上个 PTC 会话（session-811c0c8f）里大量 `C:\001STAR\鸣潮伤害模拟器2\...` 的路径，
指向一个不存在的目录，所以每次重试都是 ENOENT。

证据（会话日志 session-811c0c8f）：

- 52 个 run_code 程序只写了「潮」→ 22 个报 ENOENT（共 57 次）；
  135 个只写了「朝」→ **0 次 ENOENT**。
- 决定性的一条：同一个程序（seq 3192）里，正确路径读 `AGENTS.md` = 8510 字节，
  紧接着 `open('...\鸣潮...\AGENTS.md')` = ENOENT。同进程、同一秒 → 不是 ACL、不是过滤驱动、不是文件锁。
- 所谓的「8 次全 ENOENT、下一分钟又能读」就是：换了个程序，路径常量从「潮」改回「朝」。
- 60 次 ×100ms 重试仍全 ENOENT 也是同一原因；重试救不了拼写错误。

**另一件事才是真 ACL 故障**：会话开头的
`SetNamedSecurityInfoW failed (Win32 5): grantWrite(C:\001STAR\鸣朝伤害模拟器2)`
（Win32 5 = Access Denied）。DSH 的 Windows 沙箱要在工作区根写 capability ACE + Low 标签，
需要调用者既是 owner 又有 WRITE_OWNER；只有 owner 隐式 WRITE_DAC 时不够。
补上当前用户的显式 FullControl 后 grant 成功；现在目录带 `S-1-4-…` ACE + `Low Mandatory Level`，
就是授权成功的指纹。**这不等于「Node 间歇失效」**。

以后：

- 路径一律从 `$PWD` / `Get-Item` / `process.cwd()` 取，不要手打工作区名。
- 先看错误码：ACL 拒绝是 EACCES/EPERM，不存在才是 ENOENT；ENOENT 先查拼写。
- 全权限不能修拼写错误；`pwsh → node` 看起来稳，是因为那些命令用了正确路径/相对路径。
- 根目录下有个空的同名子目录 `鸣朝伤害模拟器2\鸣朝伤害模拟器2`（2026-10-30 建，0 项），
  是以前 Copy-Item 留下的，建议确认后删掉，免得再混淆。
  ★ **现状（2026-11-21 v434.1 外层改名后）**：它是 `鸣潮伤害模拟器2\鸣朝伤害模拟器2` —— 内层仍是旧名残留，实测还在（0 项），仍建议用户确认后删。

### 一.cy 现行基线（2026-11-08 · v351 生命/防御倍率修复 + 目标（敌人）配置）

`
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,361,450 ｜ 赞菲光 2,731,510
测试 151 项全绿（node _scripts/test-engine.mjs）
`

两个改动：

1. **修 bug：生命/防御倍率的技能不再乘攻击%**（Engine.Damage.hit 里 _scaledBase 分支）。
   影响 5 条生命缩放（守岸人 r1、白芷 e1/r1、穗穗 e11/变1）+ 17 条防御缩放（桃祈 6、渊武 11）。
   今折守 −12,762（守岸人 q/r1）｜赞菲光 −4,698（漂泊者-衍射 q）。
   来源：与椰果工具箱 computeAll 逐段对撞，4/59 段对不上，全是这一条；用户确认真机上生命倍率只吃生命。
2. **新增「目标（敌人）」配置**：等级 / 防御 / 七种属性抗性（可同时给多个）/ 免伤%。
   引擎四个入口全接：直伤 defF·resF·redF、处决 Engine.Harm.execute、响应 harmResponseDamage、效应 effectHitDamage。
   默认 = 旧口径（100 级 / 1592 防 / 全抗 10% / 免伤 0）→ 不改则所有历史数字不变（C145 守着）。
   存读档在 TARGET 键（旧档没有则用默认，不用升 SAVE_VER）。补 C145~C149。
   备份 _backup/v351-target-cfg.html（LATEST）。

> 对撞结论存档：与 afyg 的公式在 114/124 段上逐位一致；剩余分歧「光噪加深进直伤」经用户确认为**我们正确**
> （赞妮重斩本身就是光噪效应伤害），**不要改**。分歧判断原则：**技能文本最权威，我们的不一定有问题**。

### 一.cz 2026-11-08 · v352 目标配置口径修正 + 技能/面板逐角色 diff

**改动**：目标配置里的「怪物防御（绝对值 1592）」改成「**防御提升 %**（默认 0）」。
等级只走等级区：`defTerm = 1592 × (怪物等级+120)/220`（100 级时正好 1592，等于旧口径 → 基线不动）。
依据：用户明确「等级只和等级挂钩，除非文本说防御提升」。基线仍 1,361,450 / 2,731,510，151 项全绿。
备份 `_backup/v352-target-level.html`。

**新增工具**（不动引擎）：`_scripts/afyg/diff-skills.mjs` —— 我们 vs 椰果工具箱(nanoka) 逐角色比面板与技能倍率。

首轮结果：
- **面板 60 角色 0 差异**（差异全是我们取整到整数、他们是小数）
- 技能可比 1199 条，匹配 1142，**只有 5 条数值不一致**
- 5 条里 1 条是真问题：**卡卡罗 `变01` mult 596.43 类型标成「变奏」，nanoka 里 596.43 是「共鸣解放伤害」**；
  真正的变奏（39.77%*2+59.65%*2=198.84）我们库里没有。其余 4 条是名字匹配错位，待按技能文本核对。
- 未匹配 57 条（多为我们的多段拆分/他们表里合并的条目），分布很散，最多千咲/漂泊者各 7 条。
- 报告：`_scripts/afyg/报告-技能面板diff.md`

### 一.da 2026-11-08 · v354 弹窗 CSS 老 bug + 卡卡罗两条数据修正

**★ 重要：所有弹窗「点了没反应」的真凶（v336 起就存在，不是这轮引入的）**
底部那个 `<style>` 块**丢了选择器**：`<style>` 下一行直接是 `position: fixed;`，原本应是 `.modal-mask {`。
后果：`.modal-mask` 没有 `position:fixed` / `display:none`，所有弹窗按普通块**一直堆在页面底部**，
点 ⚙/🔍/✎ 只是加了个 `open` 类，肉眼看不出变化 → 表现为「点不开」。
修复：补回 `.modal-mask {`。验证：jsdom 里 `getComputedStyle` 关闭时 display:none、打开 flex、position:fixed；
且原先的 "Could not parse CSS stylesheet" 报错消失。
**教训：改 CSS 后用 `_scripts/afyg/scan-style-blocks.mjs` 扫一遍，找「<style> 后第一行不是选择器」的块。**

**卡卡罗两条（依据 nanoka 官方技能文本）**
1. `变01`「幻影蚀刻」596.43% 是**共鸣解放伤害**，`type` 由 变奏 → **共鸣解放**（原来的 5 条 diff 里唯一一条真错）。
2. `延1`「掠影奇袭」文本「195.98% + 391.96% 攻击」= 一次释放两段都生效，
   `mult` 391.96 → **587.94**，`hits` [391.96] → **[195.98, 391.96]**（用户口径：算一个技能，显示两段）。
   注：nanoka 表里只列了 195.98，所以 diff 工具会把这条算「我们多一段」——这是**已知且正确**的差异。
备份：`_backup/v354-modalcss-kalcaro.html`、`_backup/角色-技能.js.bak-v353-kalcaro`。151 项全绿，基线未变。

### 一.db 现行基线（2026-11-08 · v356 三态开关 + 去双算 + 隐世回光计时）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,293,924 ｜ 赞菲光 2,429,079
测试 164 项全绿（node _scripts/test-engine.mjs）
```

**为什么数字变了（全部是修正，不是回归）**
- **今折守 −67,526（1,361,450 → 1,293,924）**：隐世回光 5 件套「治疗→全队攻击+15%」原来有两份：
  `shou_set_atk`（静态，r01/延1）+ `set_yin_atk_shou`（sd.heal 动态，全部治疗技能）。删静态，只留动态。
- **赞菲光 −263,536（2,692,615 → 2,429,079）**：此间永驻之光 5 件套的 `chr:"*"` 自身 buff
  （`cjyd_p5a` 暴击+20 / `cjyd_p5b` 衍射+15 / `cjyd_p2` 衍射+10）原来会加到**所有**角色；
  `Engine.Damage.hit` 新增「装备者 = 本角色」过滤后，只给真正穿这套的漂泊者-衍射。
  赞妮仍吃自己的 `zan_set5_elem/crit`（yongzhu 套），菲比没有这套 → 不再吃。

**v356 改了什么**
1. 轴行 ⚙ 逐条 buff **三态**：`row.buffStates[id] = "on"|"off"`（缺省 auto）。
   `currentAxis` 带 `buffStates`；`runSimulation` 在 triggerBuffs 后注入 on、`nowActive` 过滤 off；
   旧 `offBuffs` 在 `rowBuffStates()` 里一次性迁移。C157~C161。
2. ⚙ 列表按当前配队过滤 + 分组：本行技能 → 本角色武器 → 本角色套装 → 本角色其它 →
   队友技能 → 队友武器 → 队友套装；不在配队的折叠并提示「当前配队不存在」；队友自身 buff 也折叠。
3. **隐世回光从 0s 起算**：动态 buff `start:0` → `_tH`；窗口内续治疗保留首次 start（今折守 4.8~57.8）。
4. **武器「治疗时 / 延奏后」触发修复**：`Engine.Buff.isActive` 的 `_healTrig/_outroTrig`
   （治疗不是技能 type；延1 的 type 是「协奏」）。星序协响 `wp:shou:0`、和光回唱 `wp:fei:1` 现在真的触发；
   因此删掉静态副本 `shou_wp_atk` / `fei_wp_gndeep` / `chun_wp_skill`（裁春 70% = 3×10% + 顶层 40%）。
5. **2 件套属性 +10% 双算**：`echoBonus()` 已按装备者加，删 BUFFS 里 6 条 `*_p2`
   （clqz/xlls/lyjs/xmzs/jyld/bbfs；cjyd 不在 DATA_ECHOES 里，保留）。
6. **护盾套层数从不清零**：`applyShieldSets` 在 `t > until` 时 stacks 归零再叠。
7. `hitOfAxisRow(r, idx)` 优先按 `rowIdx` 匹配，重复行不再串灯。
8. 新增测试 C157~C162；`22-全角色链审核表.md` 回写 v356；新增 `机制交流/23-未完成核查-v356.md`。

**复核后续（v356 同一轮）**
- 丽贝卡 `lbk_*`/`reb_*` 双份：已删 4 条 `reb_*` + 1 条死 `lbk_c3_mult`（C1 实测 −25%）。
- 心 C4 的 `xin_c4_elem` 仍是死代码：心的技能没有挂【电磁效应】的来源。
- 达妮娅：C3/C4/C5/C6 熵变已补；**C2 聚爆/简并 + C6 引爆 +200% 仍缺【聚爆效应】来源**（全库无技能/CHARS.effects 挂聚爆）。
- 清宵 C1/C3/C6 层数、嘉贝莉娜 C2 等仍未做，详见 23 文档。

备份：`_backup/v356-manual3.html`（LATEST）、`_backup/data历史/增益-BUFFS.js.bak-v356-pre`。

### 一.dc 2026-11-08 · v356 复核纪律（用户明确要求）

> **发现一个新问题 → ① 全库扫同类；② 回测之前判成「已做/已核」的条目；③ 写进
> `机制交流/24-去双算与死引用审计.md` 并加测试。不能只修眼前这一条。**

**本轮回扫结果**（全部已修，当前 170 项全绿）：
- 静态/动态同源、静态/武器同源、2 件套、套装串队 → 见 24 的 A~D。
- 同角色同链双份：丽贝卡 `reb_*` 5 条、卡卡罗 `ch__3_elem_49`。
- **`onlySkills` 死引用 21 条**：`mu_5`（琳奈 C1 s24）、`mu_8`（千咲 C3 s20）、`mu_12/13/14/26`（弗洛洛）、
  `mu_18/19/20`（相里要）、`mu_10/11`（嘉贝莉娜）、`mu_15`（露帕）、`mu_17`（布兰特）、
  `mu_25`（灯灯）、`mu_2/4`（漂泊者-导电）、`mu_23`（漂泊者-气动）、`lx_c3_mult/cdm`（露西 r1）、
  `xly_c3_mult`（r1 触发 + onlySkills 互斥）、`ags_c3_mult`（z22/z23/r11/r12）。
  这些以前**从来没生效**，审核表却按「有条目」算覆盖。
- **`zone:"defIgnore"` 2 条**（千咲/仇远）引擎只认 `def` → 静默不生效，已改。
- **`TL.record` 的 `appliedBuffIds` 空数组回退 `nowActive`**：谐1/处决会把「全部生效 buff」当成吃到的，⚙ 灯会骗人；已改成空数组=真没吃到。
- 已知例外：秋水 `qs_c6_heavy`（数据里没有重击技能，无法映射，C163 白名单）。

**工具**：`node _scripts/audit-duplicates.mjs`（7 段结构审计）+ `node _scripts/test-engine.mjs`（C163 守死引用、C164 守映射）。
**文档**：`机制交流/24-去双算与死引用审计.md`（类别/已修/例外/复核记录）。

### 一.dd 2026-11-08 · v356 达妮娅 P0 第一批（C3/C4/C5/C6 熵变）

**原文依据**：`_scripts/_appfeng-cache/1211.json` 的 `mingzuo`（C1~C6 全文）。

**数据修正**
- `da_c3_mult`（`skill:"a01"` + `onlySkills:["r31"]`）、`da_c5_dmg`（`skill:"a01"` + `onlySkills:["r21"]`）
  两条**永远不成立** → C5 改 `skill:"r21"`，C3 合成一条 `da_c3_r31`（`skill:"r31"`）。
- 删 `da_c2_elem`、`da_c6_atk`、`da_c6_elem` 三条静态（分别改动态挂给施加者/熵变窗口内）。

**引擎**
- `r21`=布景 30s、`r31`=幻灭 12s（旧代码写反）。
- C3：黯核上限 5、获取间隔 6s（3 链）；布景熵变每秒 +4 虚质粒子；r31 +30 协奏；
  黯核满时 a04/e01 消耗全部，+1200% 加算（`multAdd`）且本次伤害视为共鸣解放（`opts.daniaFullCore`）。
- C4：蚀域 r31→r11 间隔 4s→3s（`expandAuto`）。
- C6：熵变期间攻击/热熔 +60% 改为动态 `da_c6_atk_dyn`/`da_c6_elem_dyn`。
- C2：集谐偏移 → 施加者 harm+20/15s + 目标偏谐值顶满（300s 一次）；聚爆 +50% 挂给施加者；
  简并虚质层数 + 每层 1% 热熔抗无视（`zone:"res"` 加 `elemType` 过滤）。
- **缺口**：全库没有【聚爆效应】来源（没有任何技能/`CHARS.effects` 挂它），所以 C2 聚爆/简并、
  C6 引爆 +200% 目前没有输入；代码就绪，等效应来源。

**测试**：C165（C3/C4/C6）、C166（满核 a04 +1200%）、C167（C5 r21）、C168（C2 集谐）。
基线未变（1,293,924 / 2,429,079，达妮娅不在两个预设队）。

### 一.de 2026-11-08 · 工作区迁到 C:\002START（用户要求，旧目录停用）

```
工作区：C:\002START\鸣潮伤害模拟器2   ← 2026-11-08 起唯一有效
旧目录：C:\001STAR\鸣朝伤害模拟器2   ← 停用，任何会话不要再读/写
基线：今折守 1,293,924 ｜ 赞菲光 2,429,079（迁移后复测未变）｜ 170 项全绿
```

**改了哪些路径**（只改活代码，历史产物保持原样）
- `_scripts\回归探针.mjs`、`_scripts\test-engine.mjs`：`WS` 常量原来写死 `C:\001STAR\...`，
  改为按 `import.meta.url` 推导 `_scripts/` 的上一级 → **以后再搬盘不用改**。
- `AGENTS.md`：目录块、`start` 命令、探针 import 示例、ACL 修复段。

**没改的**（有意为之）：`_backup\`（历史快照）、`_tmp\`、`_work\video-parse\_tmp\`、
`_scripts\` 下 50 余个一次性历史脚本、`_docs\_user_index.txt`（历史对话索引）。
它们里的 `001STAR` 是当时的真实路径记录，改了就失真，且没人会再跑。

**顺带查清的写法**：`serve.py` 用 `__file__`、`audit-duplicates.mjs` 用相对 import，天然不依赖盘符。

**环境坑（新增，务必记住）**
- 本机**助手命令跑在 Low 完整性级别**（`whoami /groups` 可见 `Mandatory Label\Low Mandatory Level`），
  Medium IL 目录一律 no-write-up。表现：`Set-Content` / `mkdir` 全部 `Access denied`，
  连 `%TEMP%` 都写不进；而 `icacls` 看着权限齐全（Authenticated Users:(M)）。
- 修法（**管理员** PowerShell，两条都要）：
  ```powershell
  icacls "C:\002START" /grant "$($env:USERNAME):(OI)(CI)F" /T /C
  icacls "C:\002START" /setintegritylevel "(OI)(CI)L"    # 括号在 PowerShell 里必须加引号
  ```
  搬迁后的目录 Owner 常是 `BUILTIN\Administrators`，第一条给的显式 FullControl 不能省。
- 这次还确认：**低 IL 进程无法自己弹 UAC 提权**（`Start-Process -Verb RunAs` 静默 exit=1，连日志都写不出），
  ACL 修复只能由用户手工执行。

### 一.df 现行基线（2026-11-08 · v357 清宵层数状态）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ BUFF 失效 0
今折守 1,293,924 ｜ 赞菲光 2,429,079（未变，清宵不在两个预设队）
测试 174 项全绿
```

**按 1413.json 的 mingzuo 原文，把 C1/C3/C6 的「固定 1 层」改成真层数**

- **C1【清邪剑诀】→【巨阙灭迹】自动触发**（新机制，以前完全没有）：
  `qingState.jue` 进战斗 25 层、上限 25；普攻·弦剑 a01-a04 / 空中攻击 空1-空4 / 昙体普攻 a11-a14
  造成伤害后，若持有剑诀 → **移除全部层数**并追加一次 a9 巨阙灭迹（400% 气动、普攻伤害、每秒最多 1 次）；
  每移除 1 层给目标 +4%/2s（只对 a9），动态条目 `qing_c1_vuln_dyn`。0 链没有这个资源（`jue` 初始 0）。
- **C3【万物和鸣】按层数**：施放 z01 时取目标心识锁定层数（上限 25），使 z11 倍率 +3%/层，施放 z11 后清零
  （`opts.qingWanwu`）。原来那条固定 0.03 的 `qing_c3_mult` 已删。
- **C6 灭迹按锁定层数加深**：`qing_c6_vuln2_dyn` = 2%×层 + 5%×min(7,层)，锁定 0 层不生成；原静态条目已删。
  C6 另一条「施放弦剑期间按锁定层数获得同等层数清邪剑诀」也接上了（z01 时 `jue = min(25, 锁定)`）。
- **心识锁定上限按链**：2 链 15 → 25；3 链「凝识」附加的集谐干涉从 +1 层升为 +2 层；
  2 链强化天心空明后 z01 附加 3 → 6 层。
- 测试 **C169~C172**；`C137` 的 a9 作用域改挂到 `qing_c6_vuln`（原 `qing_c1_vuln` 已动态化）。
- `_scripts/test-engine.mjs` 的 C137 断言相应调整；数据结构不变，审计 ⑥⑦ 仍只有 `qs_c6_heavy` 一条已知例外。

**踩到的坑（写测试时）**：`targetState` 有 30s 过期窗口，探针把 z11 放在 t=99 取层数会读到 0，
取样必须落在窗口内；`ledger.hits[]` 的技能字段是 `sid`（不是 `skill`）。

备份：`_backup/v357-qingxiao.html`（LATEST 已同步）、`_backup/data历史/增益-BUFFS.js.bak-v357-pre`。

### 一.dg 2026-11-08 · v358 全角色收口开工（B0 基础设施，**数字未动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 445 条（实测口径）
今折守 1,293,924 ｜ 赞菲光 2,429,079（未变）
测试 174 项全绿 ｜ schema-check H 0 / W 65 ｜ audit 7 段与 v357 一致（①3 ②0 ③17 ④4组 ⑥0 ⑦1）
```

**本轮只做工具与契约，没接线、没改计算路径**（所以基线不可能动，实测确认未动）。

1. `机制交流\25-全角色收口计划.md`（定稿）：现状核实 / 数据契约 / 覆盖矩阵 / 13 批分派 / 验收口径 / 不可精确清单。
2. `机制交流\27-覆盖矩阵.md`：**机器生成**（`node _scripts/audit-coverage.mjs`），60 行 × 17 列；分级 **A4/B34/C9/D13，≈145 人时**。
3. `_scripts\audit-coverage.mjs`（新）：读 data + 引擎 + appfeng 缓存，输出矩阵与三类近似源清单（needFlag 89 / utility 62 / dur999+触发 43）。
4. `_scripts\schema-check.mjs`（新）：契约校验 S1 结构 / S2 引用 / S3 互斥 / S4 双算 / S5 声明自洽；硬错误退出码 1。
5. `data\_manifest.js`（新）：数据层注册表（文件 / 顶层变量 / layer / live·draft / 角色锚点 / 权威优先级）。
6. `data\机制-状态.js`、`data\机制-修正.js`（新，**draft 未接线**）：`DATA_STATES`（清宵全量声明 9 资源 + 9 规则、炽霞空声明）
   与 `DATA_MODS`（达妮娅 3 条 / 丹瑾 / 爱弥斯 / 陆·赫斯 / 清宵 共 7 条样例）。
7. `机制交流\26-声明化迁移台账.md`（新）：等价证明协议 + 13 个角色/状态对象的待迁行。

**口径纠正（写文档时必须用新数）**
- **静态 BUFFS = 445 条，不是 460**：`AGENTS.md`/`MEMORY.md` 里的 460 是旧数；另有 1 条 `// { id:"da_set_atk" … }` 被注释掉，
  按 `id:"` 正则会数出 446。
- 角色专属状态对象 **13 个 / 11 角色**（计划初稿写 12，漏了 `luState` 陆·赫斯）。
- `共鸣链-缺失清单-2026-11-08.txt`（97 缺失）是 v220 快照、`_docs\技能库*`（62 角色）是更旧口径，**都不再作为现状依据**。

**新发现的真缺陷（进 24 号审计 K 类，`schema-check` S3 硬错误）**
- 16 条 `zone:"elem"/"elemdeep"` 把属性写在 `type` 上，而引擎只读 `elemType` → **属性过滤静默失效**（跨属性队伍会多算）。
  已进白名单 `ALLOW["elem:typeField"]`，按 B2/B4/B7/B10 分批改成 `elemType`，修完从白名单删。

**样板结论 7 条**（已回流进 25 号 §7.1）：原语 8→9（新增 `add`）；标志位要 `{flag:true}`；`use/add` 值必须 `"<zone>:<expr>"`；
`res` 只能写真实资源（否则 S5 报死声明=漏了原文）；分级按「6 条链都有落点」而非条目数；手写文档全部降级为线索；顺手扫出 K 类。

**下一步（B0 下半）**：`FEATURES.legacyRoleBranches` 接线 + `_scripts\migrate-fingerprint.mjs` → 清宵逐位等价 → 炽霞纯声明路径。

### 一.dh 2026-11-08 · 路径迁移收尾：`_scripts\` 硬编码旧目录全部改成自推导（**数字未动**）

```
errN = 0 ｜ 今折守 1,293,924 ｜ 赞菲光 2,429,079（均未变）
测试 174 项全绿 ｜ audit-duplicates 7 段 / schema-check 输出与改动前逐行一致
```

工作区搬到 `C:\002START` 后，`_scripts\` 里 **54 个脚本、56 处**还写死着 `C:/001STAR/鸣朝伤害模拟器2/...`（跑起来就指向已停用的旧目录）。
本轮全部改成**按脚本自身位置推导**，不再写死盘符——以后整目录再搬盘（哪怕换盘符/换机器）都不用动这些脚本：

- **ESM `_scripts\` 顶层（35 个）**：`const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;`
- **ESM `_scripts\afyg\`（19 个）**：往上推两级 `path.resolve(..., '..', '..')`，**不带结尾分隔符**（保持原拼法 `${WS}/data/...`）；
  `make-diff-report.mjs` 要的是 afyg 目录本身 → `path.dirname(fileURLToPath(import.meta.url))`
- **CJS**：`build-skills.cjs` / `merge-skills.cjs` / `inspect-globals.cjs` → `path.resolve(__dirname, '..') + path.sep`
  （`inspect-globals.cjs` 原来**根本没有 WS 定义**、直接写死全路径，这次一并补上）
- **`_scripts\_map.py`**：`_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))`，再用 `os.path.join(_ROOT, '鸣潮伤害模拟器.html')`
- **行内写死的具体文件**（`data/角色-技能.js`、`_tmp/wutherin/1508.html`、`_scripts/_appfeng-cache/*.json`、`_vendor/afyg-app/...`
  、`_tmp/wutheringwiki/`）一律改成 `WS + '相对路径'`；模板字符串改成 `` `${WS}相对路径` ``
- 缺的 `import path` / `import { fileURLToPath }` 按需补在顶部 import 块之后；每个 WS 定义上方留一行
  `// 2026-11-08：工作区已迁到 …按本文件位置自推导…` 注释。写法与 v357 已改过的 `_scripts\回归探针.mjs`、`test-engine.mjs` 一致。

**验收（逐条实测）**
1. `grep -r "001STAR" _scripts` → 空（`_archive\`、`__pycache__\*.pyc` 也确认无残留）。
2. 55 个含「自推导」的文件逐个用同目录探针取值：全部解析到 `C:\002START\鸣潮伤害模拟器2`（带/不带结尾分隔符两类，`afyg` 的那个解析到 `...\ _scripts\afyg`）。
3. 抽样实跑：`afyg\peek-kalcaro.mjs`（读到卡卡罗原文）、`inspect-totals.mjs`、`inspect-stats.mjs`、`wwiki-ratios.mjs`（42 个 wiki 文件）、
   `afyg\scan-style-blocks.mjs`（0 处损坏）、`_map.mjs` / `_map.py`（各 1182 条）——都在新目录里拿到真实数据。
   `node --check` 扫全部 147 个 .mjs/.cjs，只有 `_scripts\_run_inline.mjs` 报错——**那是它自带的语法坏文件（未改动，v336 起就是这样）**。
4. 跑完 `_map.mjs` 会重写生成物 `_scripts\_map.txt`（内容应为当前 HTML 的新行号）——**本轮把它 `git checkout` 回滚了**，重生成属另一次改动。

**没动的（历史记录，保持原文）**：`_docs\_user_index.txt`、`_memory\WORKLOG.md` 的历史条目、本文件里已标注为历史的 `001STAR` 条目、
`_backup\ _tmp\ _work\` 的历史产物。

**文档**：`_memory\协作约定.md` 分工表「引擎线（本会话）」→ `C:/002START/鸣潮伤害模拟器2`；
`_memory\HANDOFF-2026-11-06-concerto.md` 顶部加「2026-11-08 起已迁至 C:\002START…下文路径为历史原文」注记（正文不动）；
`AGENTS.md` 那句「`_scripts\` 是一次性历史脚本、旧路径不用改」已按现状更新。
同表「视频解析线 建议 `C:/001STAR/wuwa-ocr`（待用户创建）」**未改**——那是尚未创建的外部工作区建议值，等用户定去留。

### 一.di 2026-11-08 · v358 文档批：机制术语约定 + 面板类字段逐项收口（**数字未动**）

```
errN = 0 ｜ 今折守 1,293,924 ｜ 赞菲光 2,429,079（均未变）｜ 测试 174 项全绿（node _scripts/test-engine.mjs）
本轮只写文档：主 HTML 与 data\ 一字未动 ｜ 提交 b1838b2（6 files changed, 393 insertions）
```

**1. 新建 `机制交流\术语约定.md`（49317 B）** —— 用户的硬要求：以后讨论机制只用游戏原文的中文说法，
不拿英文字段名对话。文档是「中文名词 ↔ 代码字段」对照表，**每行多一列「判断范围」**（正例 + 反例），
外加「自动算/需人工勾」与「现状」（**只允许 5 个取值**：精确 / 近似 / 需人工勾条件门 / 未建模 / 原文未给）。
覆盖 11 组术语：属性、伤害类型、施放类型、属性增伤/属性加深/效应加深/增伤/技能增伤/易伤/无视防御/减抗/最终伤害、
攻击/固定攻击/生命/生命倍率/防御/防御倍率/防御加算/暴击/暴伤/共鸣效率、倍率/倍率提升（加性`multAdd` vs 乘性`mult`）/段数/次数/固定伤害、
触发条件/生效范围/持续时间/层数/资源/条件门/前置/状态机/异常效应/偏谐、时间轴/轴行/基线、护盾/治疗/协奏能量/共鸣链/专武谐振/声骸套装。

**2. 面板类字段逐项收口 = 长期待办**（`术语约定.md` §9 + `23` 号 §7/§9 + `25` 号 §7.2 三处都登记，用户点名挂着直到六项做完）。
六项：攻击 / 暴击 / 暴击伤害 / 共鸣效率 / 防御 / 生命，每项写了「面板取值 / 能否按它缩放倍率 / 用到角色 / 涉及批(B1~B12) / 验收口径」。
**本轮实测查明的三条真欠账**（都是「数据有、没人算」，此前三张清单都扫不到——它们不属于任何角色的链条目）：

- **卡提希娅 30 条技能一条 `scale` 都没标**，全部按攻击口径算。面板 攻击 312 / 生命 14,800；
  单段期望 a01 按攻击 `31.00` vs 按生命 `775.17`（**×25**）、a11 `42.09→1,052.48`、r1 `595.69→14,893.67`。
  ⚠ appfeng 缓存（`_scripts\_appfeng-cache\1409.json`）里她的技能文本**没有「生命上限 X%」字样**，基准只能按实机口径定 → 排到 B5 批先跟用户核。
- **突破属性只 4 人接线**（赞妮/今汐/清宵/达妮娅，8 条增益）。`data\角色-面板.js` 里 `bAtk` 52 人、`bCrit` 32、`bEl` 12、`bLife` 5、`bDef` 3、`bCdm` 0；
  `ensureChar` 只把 `brkAtk/brkCrit/brkCdm` 拷进 CHARS 且**从没被读**。→ 白芷少 12% 生命基准、桃祈/渊武少 15.2% 防御基准、其余人少 12% 攻击。
- **`zone:"hpPct"` / `zone:"defPct"` 全库 0 条**；声骸**没有防御%主词条**档（`枚举-声骸.js` c1/c3/c4 主词条表里无防御%）。

已接的 22 条 `scale`：`life` 5（守岸人 r1、白芷 e1/r1、穗穗 e11/变1）、`def` 17（桃祈 6、渊武 11）。
**22 条里只有桃祈 r1 原文写了基准**（「基于桃祈防御力的攻击」），其余靠倍率量级推断 → 用户逐行核对时要确认。

**3. 顺带核出的口径陷阱 / 与旧文档不一致（都写进 `术语约定.md` §10）**

- `damage 总纲` §1.2 说 Σ攻击% 含「角色突破/天赋」，实测只有 4 个角色有；`字段对照-模拟器.md`（v163）**整体过期**：
  它写的「BUFFS 323 条」「`types[]` 0 条」都是旧数，现行口径是 **静态 BUFFS 445 条**、**`types` 8 条**
  （数法与依据见下一节 `一.dj`；`AGENTS.md` 里曾写的 460 条同样作废）。
- `schema-check.mjs` 的 `ZONES` 比引擎**宽 3 个词**：`effCap`（由 `effCapOf()` 单独读，正常）、**`fixLife`/`fixDef`（引擎根本没有，写进去静默不生效却会被放行）**。
- `skilldeep` 只认 `type`、`multType` 只认 `skillTypes`（方向相反）；`elem/elemdeep/res` 的属性过滤只认 `elemType`。
- 数据里延奏技能的 `type` 值是**「协奏」**，口头一律说「延奏技能」（不改数据，只统一叫法）。

**4. 沟通口径写进项目约定**：`技能草稿\ww-mechanic-intake\SKILL.md`、`技能草稿\ww-change-acceptance\SKILL.md`
各加了「按 `机制交流\术语约定.md` 的中文说法，不直接甩英文字段名」；`_memory\协作约定.md` 新增一节：
**汇报/提问提到项目文件一律写完整绝对路径**（相对路径会被界面按默认工作区拼成不存在的路径，点了报「打开失败：路径不存在」）。

**✅ 两个技能重新注册已完成（2026-11-09）**：`技能草稿\ww-mechanic-intake\SKILL.md` 与
`技能草稿\ww-change-acceptance\SKILL.md` 的改动已用 `register_skill(..., update=true)` **覆盖注册进技能库**，
两次注册都成功并用 `read_skill` 读回验证（读回内容已含新加的「必须写完整绝对路径」约定）。
最后一次相关提交：**`c92b851`**（2026-11-09 00:05，`skills: 补齐机制接入技能的绝对路径约定（与改后验收技能对齐）`）。
> 这里原本是一条 ⚠「待重新注册」的待办，现已归档为完成记录——**不要再重复执行**。

### 一.dj 2026-11-09 · 口径订正：静态 BUFFS 445 条 / `types` 8 条 / 一.di 段落归位

```
errN = 0 ｜ 今折守 1,293,924 ｜ 赞菲光 2,429,079（均未变）
测试 174 项全绿 ｜ schema-check 输出与改前逐行一致 ｜ 本轮只改文档（MEMORY / AGENTS / 17 号报告）
```

**1. 静态 BUFFS 的权威口径：445 条**（2026-11-09 实测，`data\增益-BUFFS.js`）

- **生效条目 = 445，唯一 id = 445，无重复**。数法：node 用 `vm` 载入后读 `window.DATA_BUFFS.length` → `445`。
- 行首 `{ id:` 的计数也是 **445**，与生效条目一致。
- ⚠ **全文按 `id:"` 正则去数是 446**：多出的那 1 条是**第 131 行被注释掉的**
  `// { id:"da_set_atk", chr:"da", fromSet:"jianxin", … }`（剪心辑梦之影 5 件套·谐度增幅，v356 去双算时注释，不生效）。
  —— 所以「446」不是权威值；差额来自**注释**，不是折行；行首计数不会多也不会少。
- 只认 445 这一个数；作废的旧说法：`机制交流\字段对照-模拟器.md`（v163）的 **323**、
  `AGENTS.md` 与 `机制交流\17-验收报告.md` 里曾写的 **460**。
- 脚本侧口径一览：`_scripts\audit-coverage.mjs` 已按 `BUFFS.length` 打印「静态 BUFFS = 445 条（vm 载入实测）」并注明 460 是旧口径；
  `_scripts\schema-check.mjs`、`_scripts\test-engine.mjs` **没有硬编码 BUFFS 条数**（后者只校验 id 唯一，C139），无需改。

**2. `types` 的权威口径：8 条技能**（2026-11-09 实测，`data\角色-技能.js`）

- 技能库里带多伤害类型 `types` 数组的技能 **8 条，且 8 条都是 2 类**：
  - 卡提希娅 `空01`：普攻 / 风蚀效应（1 条）
  - 赞妮 `延1`：协奏 / 光噪效应；`e11`、`e12`：共鸣技能 / 光噪效应；`z11`、`z12`、`z13`、`z15`：重击 / 光噪效应（7 条）
- 数法：node 遍历 `window.DATA_SKILLS_DB`，统计 `Array.isArray(s.types) && s.types.length` → `8`（同口径 `castTypes` 是 **19** 条，别混）。
- 引擎读它的地方：`鸣潮伤害模拟器.html` 的 `Engine.Damage.hit` 里 `sd.types || [sd.type]`，供「伤害类型」过滤（`onlyTypes` / `multType`）匹配。
- **为什么之前「核不到」**：这个字段只属于技能库，`data\增益-BUFFS.js` 里 0 处；而 `data\角色-技能.js` 是**单行大文件**，
  `grep` 只会吐出被截断的一行，看起来像「没有」。查它请用 `vm` / 正则数 `"types":\[`（`grep` 不算数）。
- 因此旧写法「`types` 0→8」改为「`types` 数组 8 条」，含义写清（多伤害类型技能），不再单写「0→8」这种看不出主语的缩写。

**3. 段落位置**：原 `一.di` 被追加到了 §八（版本控制）之后、成了文件最后一段，与 `一.dg`/`一.dh` 的顺序不一致；
本轮已把 `一.di`（连同本节 `一.dj`）移回 §八之前，恢复「`一.xx` 连续在后、§八 收尾」的结构。正文内容只做上面两处措辞订正，其余一字未动。

### 一.dk 2026-11-12 · v359 文档批：`机制交流\术语约定.md` 重写扩充（**数字未动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 445 条
今折守 1,293,924 ｜ 赞菲光 2,429,079（均未变）｜ 测试 174 项全绿
本轮只改文档 + 新增 1 个只读统计脚本：主 HTML 与 data\ 一字未动
```

**背景**：用户反馈旧版（318 行 / 49 KB）把「一个中文名词」和「一串英文变量」塞在同一格
（如「触发条件 → skill / skills / triggerTypes / onEffect / fromSet / chain」），只留下困惑。
要求**中文名词当小节标题、英文变量逐个展开**，每条回答六问：在哪 / 类型与取值 / 谁写 / 谁读 / 改它会怎样 / 使用情况。

**改了什么**
1. `机制交流\术语约定.md`：**318 行 → 2054 行（约 211 KB）**；索引 **128 个变量名**（A→Z 一页速查）；
   **六问条目 110 张**（一变量一表）；新增 §0.4 写法铁律（禁止一格多变量）、§0.5 条目模板、§0.6 统计口径 A1~A10。
   保留：判断范围（正例/反例）、现状五取值、§9 面板类待做、§10 不一致清单、§11 出处索引。
2. `_scripts\stats-terms.mjs`（新，只读）：`node _scripts\stats-terms.mjs [--json] [--only A2,A3]`，
   口径 A1 BUFFS 字段 / A2 取值分布 / A3 触发字段 / A4-A5 技能 / A6 武器 / A7 声骸 / A8 面板 / A9 状态对象 / A10 引擎读点。
   文档里所有「×条/×人」都标了口径号，可一键复跑。

**拆开的两处典型例子（用户点名）**
- 触发条件：`skill`(285) / `skills`(28) / `triggerTypes`(数据 0，引擎生成) / `onEffect`(27) / `onStack`(0) /
  `fromSet`(32) / `chain`(371) / `needFlag`(89) / `requires`(3) / `dur`(237 条 ≥999，**预加载不看 skill**) / `once`(1)。
- 资源：技能只有 `resName`/`resMax`/`resPerPoint` 三个 `res*`（7 条）；引擎状态对象 **19 个角色对象（17 角色）+ 5 个通用容器**；
  轴行 `res`/`pre`/`flag`/`spend`；`DATA_STATES` 9 个原语 / 10 个键名（gain 与 take 算同一原语）。

**核对代码新发现（全部写进文档 §10-9~21，本轮不修）**
- **§10-11 武器谐振顶层属性双算（真缺陷）**：`_backup/v223` 的 `echoBonus` 已在算 `reso.atk/crit/cdm/elem/skill/deep/gndeep/defIgnore/er`，
  v224 又加 `_pushTop()` 生成同名 buff → **每条算两遍**。探针只摘 `wp:*:top:*`：今折守 1,293,924 → **1,226,180**（差 67,744 / 5.2%）、
  赞菲光 2,429,079 → **2,336,010**（差 93,070 / 3.8%）。修它必须重定 BASELINE，另开批次。
- **§10-9 属性过滤整体失效**：`elemType` 数据 0 条；52 条 `zone:"elem"` 里 15 条把属性写在 `type`（引擎不读）、
  37 条只在中文 `name` 里写属性 → 跨属性配队多算；`schema-check` 白名单只覆盖那 16 条。
- **§10-13 清宵 `qingRes.qin/jian` 只记不用**（无任何读点、也无 buff 引用）→ v252 的 +45/+30 只是把资源加上去。
- **§10-14 武器 `eff[].z="healBonus"` 5 条引擎不认**（zone 不存在）。
- **§10-15 协奏能量 809 → 790**（旧快照口径）；**§10-12 赞妮 `z13.resMax` 150 → 40**（AGENTS 旧值）；
  **§10-16 `MANUAL_HINTS` 是 22 键 / 21 条组合 / 8 角色**（不是「21 个角色」）；**§10-19 `cost` 引擎不读**；
  **§10-20 `p1/p3/zones/group/tsrc/summonedBy` 引擎不读**；**§10-21 `shield.team` 引擎不读**。

**验收**：`node _scripts\test-engine.mjs` **174 项全绿**；`schema-check` H0/W65、`audit-duplicates` ⑥0 / ⑦ 仅 `qs_c6_heavy`，
与 v358 逐行一致；基线与历史数字均未变。

### 一.dl 2026-11-15 · v360 修「武器谐振顶层属性双算」+ 基线重定（**现行基线以本节为准**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 445 条
★ 现行基线：今折守 1,228,397 ｜ 赞菲光 2,336,010（176 项全绿）
旧基线 1,293,924 / 2,429,079 **作废**（一.db~一.dk 里的数字均为历史快照，只作溯源）
```

**1. 缺陷是什么**
`reso[阶]` 的**顶层属性**（`atk/crit/cdm/elem/skill/deep/defIgnore/er` 等）自 v224 起被算两遍：
`echoBonus()` 里早就算过一遍（`_backup/v223-chains-batch4.html` 已验证：v223 的 `echoBonus` 就读这些键），
v224 又加 `_pushTop()` 生成同值的 `wp:<角色>:top:<zone>` buff → 两条路同时进乘区。
证据：`机制交流\术语约定.md` §10-11。

**2. 逐字段核对（结论：不是「一刀删」能解决的）**

| 字段（数据里出现处） | `echoBonus` | `_pushTop` | 结论 |
|---|---|---|---|
| `atk` 240 / `crit` 10 / `cdm` 10 | ✔ | ✔ | 等价 → 删 `echoBonus` 那份 |
| `defIgnore` 20（→引擎 `def`） | ✔ | ✔ | 等价 → 同上 |
| `er` 25 | ✔（写进没人读的 `r.er`） | ✔（`zone:"er"` 引擎 `break`） | 两边都无伤害影响 → 留 buff 便于诊断 |
| `elem` 55（`ALL` 与具体属性） | ✔ | ✔（`elemType` 过滤，`ALL` 引擎放行） | 等价 → 删 `echoBonus` 那份 |
| `skill` 45（普攻/重击/共鸣技能/共鸣解放） | ✔（含 `ALL`、`声骸技能` 兼容） | ✔（v360 补：`ALL`→不过滤、`声骸技能`→`声骸`） | 等价 → 删 `echoBonus` 那份，键映射补强 |
| `deep` 5（不屈命定之冠 20~40%） | 塞进 **`gndeep`（只对光噪技能）** | 进 **`deep`（全伤加深）** | **不等价**：按 `_docs\数据结构与zone说明.md`「造成的伤害加深→deep」保留 `deep`；这 1 把武器 5 阶由「只加光噪」变为「全伤加深」（卡提希娅不在两个预设队，基线不受影响） |
| `res` 5（永远的启明星 减抗） | ✘ | ✔ | **只有一条路 → 必须保留** |
| `hp` 20（生命%） | ✘ | ✔ | 同上（守岸人 星序协响 12% 就靠它） |
| `def` 5（防御%，宙算仪轨） | ✘ | ✔ | 同上 |
| `gndeep`（旧字段） | ✔ | ✘（v360 已补 `_pushTop("gndeep")`） | 只有 `echoBonus` 处理过 → 通路挪进 `_pushTop` 保留（数据 0 条） |
| `skillE`（代码里残留） | ✔（普攻/重击） | ✘（v360 已补，`skillTypes:["普攻","重击"]`） | 同上（数据 0 条） |
| `heal` 40 / `healBonus` 5 / `concerto` 30 / `encore` 30 | ✘ | ✘ | **两条路都不处理**（治疗/能量缺口，登记 `术语约定.md` §8.6、§10-23） |

**3. 等价性证明（探针 `.jxai/tmp/probe-verify.mjs`，逐命中行比对，不只比总数）**
- 修完（新引擎原样） vs 「旧引擎只保留 `hpPct/defPct`」→ **两方案 128 行命中（今折守 61 + 赞菲光 67）逐位相同，累加值同为 1,228,396.7288 / 2,336,009.5582**。
  也就是说：修完 = 精确地「关掉重复那一份」，没有顺手伤到别的。
- 修完 vs 「v223 武器逻辑（摘掉全部 `:top:`）」→ 赞菲光**逐位相同**；今折守只差 **守岸人 2 行**（`q`，生命倍率），
  合计 +2,217 = 武器生命%+12% 的真实补算（v223 确实漏算这类字段，v224 的本意是对的）。

**4. 逐方案逐角色归因（探针 `.jxai/tmp/probe-dedup.mjs` 逐条摘 buff 实测）**

| 方案 | 角色 | 武器/字段 | 本项差额 | 方案合计 |
|---|---|---|---|---|
| 今折守 | 今汐 | 时和岁稔 · 衍射+12%（`wp:jin:top:elem:ALL`） | **−46,404** | 1,293,924 → **1,228,397**（−65,527） |
| 今折守 | 折枝 | 掣傀之手 · 攻击+12% | **−8,733** | 同上 |
| 今折守 | 折枝 | 掣傀之手 · 衍射+12% | **−10,866** | 同上 |
| 今折守 | 守岸人 | 星序协响 · 生命+12% | **+2,217（保留）** | 同上 |
| 赞菲光 | 赞妮 | 焰光裁定 · 攻击+12% | **−85,789** | 2,429,079 → **2,336,010**（−93,069） |
| 赞菲光 | 菲比 | 和光回唱 · 攻击+12% | **−7,280** | 同上 |
| 赞菲光 | 漂泊者-衍射 | 千古洑流 · 共鸣效率 | **0**（不进伤害） | 同上 |

> 今折守三条重复项相加 66,003，与总差 65,527 差 **476**：攻击% 与属性增伤在**同一个 `(1+连乘)` 里**，
> 逐条摘与一次摘不是线性可加（乘区交织），不是漏算。赞菲光两项相加 93,069 与总差完全一致（两人各自独立）。

**5. 依赖 `wp:*:top:*` 的脚本/UI 已同步核对**
- `test-engine.mjs`：C48（顶层属性存在且过滤生效）、C158/C160（拿 `wp:jin:top:elem:ALL` 当三态开关的把手）
  —— 因为**保留的是 buff 这一份**，三条测试原样通过；新增 C173（echoBonus 不再算谐振顶层）、C174（生命%通路保留）。
- `audit-duplicates.mjs` 只看 `wp:*` 前缀（不限 `:top:`），⑥=0 / ⑦ 仅 `qs_c6_heavy` 与改前一致；
  ① 段 3 条（`zan_bp`/`qing_bp`/`da_bp` ↔ `wp:*:top:atk`）是**同值不同源**的启发式误报（突破 vs 武器），改前就有。
- UI：加成明细的「⑦ 武器」行本来就是**直接读 `reso`** 显示一次 → 修完反而与引擎对上了；
  声骸面板「常驻加成」摘要原来靠 `echoBonus` 带出武器数值，已在 `renderEchoPanel` 里单独并入
  `reso.atk/elem/crit/cdm/hp`（探针实测改前改后摘要字符串**逐字相同**，无显示回归）。
- `schema-check.mjs` 不看 id；`机制交流\27-覆盖矩阵.md` 由 `audit-coverage.mjs` 生成、不含基线数字，无需重跑。

**6. 备份 / 测试**
`_backup/v360-pre-weapon-top-dedup.html`（改前）、`_backup/v360-weapon-top-dedup.html` + `LATEST.html`（改后）；
`_backup/test-engine.v360.mjs`；`_backup/data历史\` 本轮**无数据文件变动**（只改引擎 + 测试 + 文档）。
`node _scripts\test-engine.mjs` 连跑两次均 **176 项全绿**、两条基线一致；`schema-check` H=0 / W=65。

**7. 顺带核出的新不一致（本轮不修，已写进 `术语约定.md` §10-22~24）**
- `zone:"effectdeep"` 2 条（`ch__6_effectdeep_8/9`，千咲6链）**`effect` 是空的** → 记在 `elemAcc.effectdeep[""]`，
  结算只读 `sdEffect` 对应的键 → **一条都不生效**；`schema-check` 也没拦。
- 武器顶层 `heal/healBonus/concerto/encore`（40/5/30/30 处）**两条路都不处理**。
- 武器 `reso.er` **没进** `echoBonus().erPct` → 莫宁干涉暴伤公式拿不到武器 ER。

### 一.dm 2026-11-15 · 用户新定两条长期待办（**只登记，未实施**）

用户 2026-11-15 明确：**逐角色推进时逐步落实**，本轮不动代码。

1. **`gndeep`（光噪加深·旧字段）合并进 `effectdeep`（效应加深）**：`gndeep` 是要放弃的字段，
   **逐角色迁移、不一次性改**；全部角色核查完、确认没人用了，最后才删字段。
   现状实测：静态 BUFFS 里 `zone:"gndeep"` **3 条**（赞妮 `zan_deep`、菲比 `fei_deep`、菲比2链 `fei_c2_deep`），
   涉及 **赞妮/菲比** 两个角色；武器顶层 `gndeep` **0 把**；套装 0；技能 `effect:"光噪效应"` 6 条、旧 `gn:true` 0 条。
   迁移标准做法与「可删字段」的五个条件写在 `机制交流\术语约定.md` §9.5.1。
2. **面板与声骸补建模**：①角色面板加「共鸣效率」并**真正建模**（现在面板没这个字段，只有声骸副词条/武器 `zone:"er"`/
   手动 `ECHO_CONFIG.er` 三处半支持，且武器 ER 没进 `erPct`）；②声骸加「共鸣效率」并完整建模（主词条表里没有 ER 档）；
   ③声骸加「生命」「防御」建模（防御% **没有主词条档**）。现状/缺口/验收口径/批次（B1~B12）写在 `术语约定.md` §9.5.2，
   `机制交流\25-全角色收口计划.md` §8 待办段同步登记。

### 一.dn 2026-11-15 · v361 修「属性增伤的属性过滤失效」+ 基线再次重定（**现行基线以本节为准**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 445 条
★ 现行基线：今折守 1,205,425 ｜ 赞菲光 2,334,779（179 项全绿）
上一版 1,228,397 / 2,336,010 作废（一.dl 只作溯源）；1,293,924 / 2,429,079 为更早的历史快照
```

**1. 缺陷是什么**
引擎判「这条属性增伤该不该给本次命中」**只读 `elemType`**（`Engine.Damage.hit` 的 `case "elem"`、`case "elemdeep"`、
`case "res"` 三处，判据 `b.elemType && b.elemType!=="ALL" && … && b.elemType!==sd.elem → break`），
而数据里 `elemType` **一条都没有**：15 条把属性写在 `type` 上（elem 分支不读 `type`）、37 条属性只写在中文 `name` 里
→ 全部退化成「全属性增伤」，跨属性配队会**多算**，而且**静默无提示**。证据见 `机制交流\术语约定.md` §10-9。

**2. 修法：逐条对原文定性，不批量替换**
- 定性依据：`_scripts\_appfeng-cache\*.json` 里每个角色的 `mingzuo[链].des`（共鸣链原文）、`skill[].type==="固有技能"` 的原文、
  以及 `data\声骸-套装.js` 的 `p2/p5` 原文。**看不准的不改**，标「待核原文」列清单给用户。
- 实修 **58 条**：`zone:"elem"` 52 条 ＋ `zone:"res"` 5 条 ＋ `zone:"elemdeep"` 1 条（`ch__6_elemdeep_14`）。
  其中 **8 条原文确认是「全属性」**（爱弥斯 C4／露西 C4／丽贝卡 C2／景燃 C4／嘉贝莉娜 C4／弗洛洛 C4／卡提希娅 C4／千咲 C2）
  → 写 `elemType:"ALL"`（引擎把 ALL 当「不过滤」，等价于修前行为，数字零变化）；
  **50 条**写了具体属性（衍射 16 / 湮灭 7 / 热熔 8 / 冷凝 5 / 气动 8 / 导电 6）。
- 15 条误写在 `type` 上的属性名**删掉**（`type` 在 `vuln`/`skill`/`skilldeep`/`multType` 分支另有语义，只删属性名那几个）。
- **待核原文 2 条（保持原状、不改）**：
  - `shou_edeep`（守岸人，`zone:"elemdeep"` 15%，名字写「天赋·衍射加深15%」）——守岸人全部技能原文里**没有**「衍射加深」，
    只有延奏「队伍中的角色**全伤害**加深15%」，而这条已由 `shou_deep`（`zone:"deep"`）实现 → 疑似**双算 + 属性写错**，
    但改成 `deep` 还是删掉会动今折守数字，且属「加深 vs 增伤」跨区问题，**留给下一批**。
  - `ls_c2_gndeep`（洛瑟菈 2链，`zone:"elemdeep"` 80%）——原文是「目标受到**【霜渐效应】**的伤害加深80%」，
    属**效应加深**（`zone:"effectdeep"` + `effect:"霜渐效应"`），不是元素加深；改 zone 会动语义，**待核**。

**3. 引擎侧核对（三条分支都有效，新增 C175 守）**
`case "elem"` / `case "elemdeep"` / `case "res"` 三处判据一致，同一 value 只换 `elemType`：属性不符**一点不加**、
写 `ALL` 与不写过滤**逐位相同**（卡卡罗 e1 实测：导电 3139／热熔 2462／ALL 3139／基 2462）。

**4. 武器顶层属性（`wp:*:top:elem*`）——本来就是对的，无需改**
`_pushTop("elem", reso.elem[键], { elemType: 键 })`：`elemType` **是现成的**，直接取 `data\武器-数据.js` 里 `reso[阶].elem` 的键。
全库实测只有两种键：`ALL`（50 阶，等价全属性）与 `导电`（沉冥 5 阶，锁暝专武）；`eff[]` 里 55 条 `elem/elemdeep` 全部带 `k`，
无一条缺属性。**结论：武器侧没有同类问题。**

**5. 数字影响（逐条摘 elemType ＋ 逐命中行归因，探针 `.jxai/tmp/probe-elem.mjs`）**

| 方案 | 旧 → 新 | 差额 | 归因（摘掉哪条会改变数字） |
|---|---|---|---|
| 今折守 | 1,228,397 → **1,205,425** | **−22,972** | 只有 `jin_set5`（今汐 浮星祛暗5件套·衍射+30%，带 `team:true`）：**折枝 7 行冷凝命中**不再吃这条衍射增伤 —— a11 −8,226｜e01 −6,608｜e02 −4,405｜变1 −1,928｜z01 −841｜a01 −623｜q −340（合计 −22,971，尾差 1 为四舍五入） |
| 赞菲光 | 2,336,010 → **2,334,779** | **−1,231** | 只有 1 行：`漂泊者-衍射` 的**声骸技能 q 是热熔属性**（首位声骸覆盖 `elem`），不再吃 `cjyd_p2`（衍射+10%，−377）／`cjyd_p5b`（衍射+15%，−566）／`fei_res`（衍射抗−10%，−235）。三人直伤都是衍射，其余 0 行变化 |

> 两个队都不是纯同属性：今折守 = 今汐(衍射)+折枝(**冷凝**)+守岸人(衍射)；赞菲光里漂泊者-衍射的声骸技能是**热熔**。
> 所以基线**必须变**，且每一分钱都对得上具体条目具体命中行。

**6. 验收**
`node _scripts\test-engine.mjs` **179 项全绿**（新增 C175 三区分过滤／C176 数据契约「属性增伤必须写明属性，待核 2 条例外」／
C177 定性抽样 15 条）；`audit-duplicates` ⑥=0、⑦ 仅 `qs_c6_heavy`；
`schema-check` **H=0 / W=67**（原 65 ＋ 待核 2 条「没写 elemType → 等同全属性」），`ALLOW["elem:typeField"]` **已清零**
（原来 16 条全部改对，白名单置空并写明「以后不要再塞」），S3 规则扩到 `res` 且新增「elemType 必须是 7 属性/ALL」硬错误。

**7. 本轮顺带核出、**未修**的新问题（已写进 `机制交流\24-去双算与死引用审计.md` 复核记录）**
- `jin_set5`（今汐 浮星祛暗5件套）带 `team:true`，原文是**自身**衍射+30% → 衍射队友（守岸人）也在吃；同类 `xmzs_p5b`（衔梦照世之心「**自身**暴击+15%、导电+22.5%」写成 `scope:"team"`）待一并核。
- `fei_echo_elem`（菲比「声骸·衍射+10%(常驻)」）**找不到出处**：菲比套装是轻云出月（p2 是共鸣效率），echoBonus 的 2 件套不给衍射 → 疑似重复/旧口径残留，待核。
- `suo_outro_elem`（锁暝延奏）原文是「导电伤害**加深**20%」，数据写成 `zone:"elem"`（增伤区）→ zone 语义待核（本轮只补 `elemType:"导电"`）。
- ~~`qing_4c_trig`（清宵 4C 天傀劫煞 气动+10%）与 `ECHO_4C['qing'].first.elem=0.10`（echoBonus 已加）疑似双算~~ **v577 结案：不是双算** —— 原文分两半（装配即得 10% + 「附加集谐·偏移时**额外**+10%/15s」），面板与本条各对应一半。
- 千咲 C2 原文含「造成伤害无视目标10%**湮灭**伤害抗性」，数据里**没有**这条（只有全属性+50%）→ 缺口。

### 一.do 2026-11-15 · v362 B0 下半：`FEATURES.legacyRoleBranches` 接线 + 清宵/炽霞 声明化（**基线一位没动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 445 条
★ 基线：今折守 1,205,425 ｜ 赞菲光 2,334,779（v361 定的，**本轮未变**——声明化只换实现方式）
测试 183 项全绿（v362 新增 C178~C181）｜ schema-check H=0 / W=67 ｜ audit-duplicates ⑦ 仅 qs_c6_heavy
```

**1. 开关（这是本轮最重要的东西：出事能一键回旧）**
- `window.FEATURES.legacyRoleBranches`：**缺省 / 未声明 = `true` = 旧内联分支继续跑**；`false` = 该角色改由
  `data\机制-状态.js`（`DATA_STATES`）+ 解释器 `window.Mech` 驱动。当前显式写成 `false` 的只有 **清宵、炽霞**，其余 58 人一律缺省 true。
- 回退：把该角色改回 `true`（或在控制台 `FEATURES.legacyRoleBranches["清宵"]=true; recalc();`）——旧代码一段没删，只是被 `legacyOn()` 卡口跳过。
- **失败安全**：声明文件没载入 / 该角色没声明时 `legacyOn()` 自动返回 true（回旧路径），不会静默少算（C181 守）。

**2. 清宵：逐位等价（不是"看起来一样"）**
`_scripts\migrate-fingerprint.mjs` 同轴同 seed 跑 legacy on/off 两遍，比对 `hits[]` 的 sid/dmg/mult/types/castTypes/buffs：

| 链 | 命中行 | 差异 | 累计（on = off） | 指纹 |
|---|---:|---:|---|---|
| 0 | 27 | **0** | 1,908,871.241709 | a3c1bd7b = a3c1bd7b |
| 1 | 28 | **0** | 2,320,549.902259 | 78aa6846 = 78aa6846 |
| 2 | 28 | **0** | 2,577,320.793917 | 8eef1741 = 8eef1741 |
| 3 | 28 | **0** | 2,867,628.533899 | d5972279 = d5972279 |
| 6 | 29 | **0** | 4,496,482.147543 | 24d7014a = 24d7014a |

合计清宵 140 行、炽霞 85 行 = **225 行命中，差异 0 行**（阈值 `|Δ|<1e-9`）。追加的 a9 行连 buff 名都逐字相同
（`清宵1链·巨阙灭迹+4%×25层`、`清宵6链·巨阙灭迹按心识锁定6层加深`）。
**反向自证**：把清宵的 `rules` 清空 → 同一轴 478,188 → 148,003（巨阙灭迹消失、天钧加成归零）= 数字确实是声明在算。

**3. 炽霞：纯声明路径**
她没有状态机、也没有引擎分支（`hit()` 里 0 处「炽霞」），6 条链全落在静态 `增益-BUFFS.js`（C3/C5 是 `needFlag` 手动门）。
声明写成 `res:{}` / `rules:[]`（**空是正确结果**）+ `chainRefs` 6 条契约，由 `schema-check` S2 与 C179 逐条校验
chr/chain/zone/value/needFlag —— 这样"她本来就不用引擎分支"才可证明，不是嘴上说。

**4. 解释器（`window.Mech`，9 原语 / 5 类事件阶段）**
`initTeam`（建状态）→ `manual`（轴行前置/满足）→ `pre`（命中前快照+资源结算）→ `hitAdds`（命中内 `add/use`，
在 `Engine.Damage.hit` 里调用）→ `post`（命中后 `target/take/append/emit/log`）→ `harm`（处决/震谐/集谐）。
新增两个原语：`target:{name,add,max,dur}`（目标状态）与 `on:"manual"`；`emit` 只作用于 `append` 出来的那一击。
两条硬约定：**`add` 里的 `res.*` 读「本次命中开始时的快照」、`target.*` 读实时值**；`_hitOpts` 是整条模拟共享的，
**必须校验 `token.cn === chrCN(chr)`**（否则协同攻击/变奏额外命中会拿清宵的声明去算别人）。

**5. 样板发现的问题（B1~B12 按这个改，完整清单见 `机制交流\26-声明化迁移台账.md` §5）**
schema 缺 `target`/`on:"manual"`/`emit.if`/`emit.name` 插值/`log:{key,fields}`/`icd` 用规则级状态；
`use`（每点×存量）与「按层数」方向相反，一律改用 `add`；`schema-check` 的 `PHASES` 里没有 `hit`（统一叫 `before`/`after`）；
`schema-check.ZONES` 比引擎宽 3 个（`effCap`/`fixLife`/`fixDef`）；`机制-修正.js` 里原先那条清宵心识锁定加深与状态声明重复，**已删**（MODS 7→6 条）；
`回归探针.mjs` 的 `dataFiles` 是手写清单，不同步就整批静默失效（B12 改成按 `_manifest.js` 自动载入）。

**6. 备份 / 测试**
`_backup/v362-pre-mech-b0.html`（改前）、`_backup/v362-mech-b0.html` + `LATEST.html`（改后）、`_backup/test-engine.v362-pre.mjs`；
`_backup/data历史\机制-状态.js.bak-v362-pre` / `机制-修正.js.bak-v362-pre`。连跑两次 183 项全绿、两条基线一致。

**7. 本轮**未做**（按范围约束）**：另外 58 个角色仍走旧内联分支（B1~B12 逐批翻）；旧代码一段没删（B12 统一删，
`grep chrCN(...)===` 才会从 68 降到 ≤5）；HTML 的「源数据写回」`DATA_FILES` 还没加两个新数据文件。

### 一.dp 2026-11-15 · v363 B1：心 / 锁暝 / 景燃 / 秧秧·玄翎 / 穗穗 五人收口（**基线一位没动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 442 条（445 − st_xin_c4 − ss_c2_cdm − jr_c3_fix + suo_gy_elem）
★ 基线：今折守 1,205,425 ｜ 赞菲光 2,334,779（**本轮未变**：这五个人都不在两个预设队里，一个数都不该动）
测试 191 项全绿（v363 新增 C182~C189）｜ schema-check H=0 / W=66 ｜ audit ⑥=0 ⑦ 仅 qs_c6_heavy
```

**1. 锁暝：`suoRes` 整块迁成声明（第三种形态：带时间窗的资源）**
`DATA_STATES.锁暝` = 5 个资源（妄执 800 / 念相 / 禁锁契主·协契·延奏窗口存"截止时刻 t"）+ 7 条规则；
禁锁契主的两条乘区搬进 `机制-修正.js`（`when.expr:"t < res.jinsuo"`）。`_scripts\migrate-fingerprint.mjs 锁暝`
实测 **7 条链 119 行命中、差异 0 行**（链 0~6 指纹两两相等）。**反向自证**：清空 rules → a04 从 11,309 → 4,672。

- 解释器为此加了 3 个能力（写进 26 号台账 §5 A9~A11）：`rules[].buff`（写生效 buff 表 = 旧 `buffMap.set`，
  支持 `forNext` 解析下一位登场角色）、`env.duet`（只读同奏，供跨系统的表达式引用）、`_modMatch` 的 `when.expr`。
- **同时修掉一个卡口 bug**：`Mech.hitAdds` 原先被 `if (!legacyOn("清宵"))` 包着——把清宵改回 true 会连带关掉**所有**角色
  的声明修正。现在改成只看「本次命中是否挂了声明 token」（`opts.mech`）。
- 顺手补原文缺条：固有【雨浸旧契】导电加成 +50%/15s（`suo_gy_elem`）；C6「禁锁契主期间暴伤额外 +200%」两路都补齐。

**2. 心：C4 的【电磁效应】来源接上了（此前是死代码）**
她的共鸣回路原文写着「万阙连衡/镇寰宇 附加 5 层、变奏·应世相/照世相 与 镇红尘 附加 1 层」，但技能数据里一条 `eff` 都没有
→ C4 的引擎分支永远不会亮。本轮给 e03/z07（5 层）、z05/变1/变4（1 层）补 `applyEffect:"电磁效应"`，并用新字段
**`effectMode:"电磁"`** 卡住「只在电磁模态附加」（同奏模态下不该上电磁，`TL.applyEffects` 里一道闸）。
实测：电磁轴 3 链→4 链 +28,821（= C4 全队属伤），电磁 DOT 另计 12,157。
C5 定性为**不进伤害**（原文只给减伤 20% 与免死，无任何伤害数值），占位条目改名说清楚。
C6 修一处**双算**：旧内联在 chain>=6 又给 z04-z07 +60%，而那 4 个技能 +60% 是 **2 链**的原文（`xin_c2_heavy` 已按 2 链给过）
→ 删掉重复分支，6 链 z04 倍率从 1,255.4 回到 912.99（= 2 链同值）。`xin_c6_def` 补 `onlyTypes:["共鸣技能"]`（原文只限共鸣技能伤害）。

**3. 景燃：生命上限换算（旧条目是"固定 +2500"，既没按生命也没窗口）**
按 1212.json 原文三处：共鸣回路【阳变阴合】每 1000 生命 +36 攻击（上限 1800）、固有【幽而复明】每 1000 生命 +1.5% 热熔（上限 75%）、
C3【阴阳交错】**替换**阳变阴合为每 1000 生命 +50 攻击（上限 2500），只在施放 r1 后 15s 内。实测 15,375 生命 → +554 / +769、
热熔 +23.1%。另修 C2【通幽】的触发（旧写 `skill:"s01"` = 闪避反击，原文是「施放劫魄/踏罡时」→ 改成 `skills:["z02","z12"]`）。

**4. 秧秧·玄翎 / 穗穗：占位不再是"挂着不说明"**
- 秧秧·玄翎 C1 的【玄翎之影·抗坠】337.98% 真接上了（`DATA_STATES` 的 `append` 复用技能库里的 `z52`，e01/e11 各追一次）；
  C4 触发技能从 1 个补到原文的 5 个；【虚湮效应】层数上限条目补触发技能；普攻第4段/重击按原文补 `applyEffect:"虚湮效应"`。
  C5 免死 → 定性「不进伤害」。
- 穗穗 C2 从「全队常驻 +50% 爆伤」改成**只给触发该效应的角色**（原文「使触发效果的角色暴击伤害提升50%」），
  顺带补上 a14 的【霜渐效应】来源；C1/C3/C4 三条 utility 改名写明「不进伤害 / 依赖共鸣效率未建模」。

**5. 已知仍未建模（都写进 27 号矩阵的缺口列与 `机制交流\28-B1收口报告.md`）**
心 C1/C3 的电磁效应伤害（霆心域 42%/1500%）、C6 电磁可暴击；景燃 C2【命火】倍率（**原文门槛自相矛盾，等用户拍板**）、
C6【万鬼同行】8 次召唤；秧秧·玄翎 C6【止如槁木】+固有【恒守之誓】/【羽誓】；穗穗 C1 烟岚（依赖共鸣效率面板，B12）。

**6. 备份 / 提交**：`_backup/v363-pre-b1.html`（改前）、`_backup/v363-b1.html` + `LATEST.html`；`_backup/data历史\*.bak-v363-pre`。

---

### 一.dq 2026-11-15 · v364 B2：露西 / 丽贝卡 / 绯雪 / 达妮娅 / 西格莉卡 / 洛瑟菈 六人收口（**基线一位没动**）

```
测试 198 项全绿（B1 的 191 + C190~C196 七项）
今折守 1,205,425 ｜ 赞菲光 2,334,779（六人都不在两个预设队 → 不该动）
schema-check H 0 / W 65（W 只减不增）｜ audit-duplicates ⑥0 ⑦仅 qs_c6_heavy
migrate-fingerprint 344 行 0 差异（清宵/炽霞/锁暝，未受影响）
```

**1. 达妮娅：C2【聚爆效应】来源 + C6 引爆（本批重点）**
- 原文（1211.json 共鸣回路）按模态给了两组附加源：**2 次**＝变01/变11/r21/r31/蚀域 r11；**1 次**＝a03/a04/a13/a14/空13/空14
  → 技能补 `applyEffect:"聚爆效应"` + `applyStacks` + `effectMode:"聚爆"`。**这是"代码早就绪、只缺输入"的典型**：
  C2 的聚爆分支、套装（斑驳粉饰之沫 5 件套）都因此才第一次真正触发。
- 同一张技能表在集谐模态下还要附加【集谐·偏移】→ 新字段 `offsetModeIn:"集谐"`（琳奈的 `offsetMode` 是「二选一」，会错判成震谐）。
- C6 引爆：聚爆模态下蚀域造成伤害后按**层数上限**引爆、倍率 **+200%**（×3）、**不移除层数**，每目标 1 次、受 r31 伤害后重置
  （`daniaRes.pbBurstUsed`，C193 守：×3.000 / 上限 10 层 / 爆完仍留层）。
- 数字：聚爆链 6 57,562→94,594（效应伤害 0→23,130）；集谐链 2 25,186→94,143（**全在 `谐1` 处决**——偏谐值第一次能被顶满）。

**2. 丽贝卡：C4 补齐 + C6 改乘算 + 双份复核**
- 共鸣回路两条此前完全没有：猎手模式暴伤 +30%、铁胆模式无视 15% 防御 → 按**技能所属模式**挂（猎手系/铁胆系），
  共鸣技能/变奏「两把枪一起用」两把都给；C4 的 ×1.6 = 再 +18%/+9%（C191 守）。
- C6 原文「从所有来源中获得的普攻伤害加成数值提升40%」= **乘算**。旧条目是固定 +0.40 加算近似 → 新乘区
  `zone:"skillBoostMult"`（引擎把「普攻增伤」这一桶 ×1.4，通用不认角色名；数据无该乘区时数字零变化）。C190 守：差量 = 0.4×桶。
- C1 按原文收窄（去掉多算的 `z21 重击·铁胆` / `空01` / `空11` 空中攻击）；C2 触发补 `变11`/`r01`；
  补【骇破·偏移】来源（变01/变11/r02）与固有【该你了】【有破绽】。
- `lbk_*/reb_*`：④ 段无成对（v356 已清），C1 现在只有 `lbk_c1_mult` 一条 → **双份确认已解决**。

**3. 西格莉卡：C3 声明化 + C2 挂错技能修正**
- `DATA_STATES.西格莉卡`：天赋？层数由轴行「前置」给（`min(pre, 3 链起 4 : 否则 2)`），q21 后 `chain<3` 才清零；
  6 链每层再 +15% 加深、+7.5% 无视防御（含此前漏掉的 q21）。旧静态条目固定按 4 层记 → 0~2 链会多算，已删。
- **C2 挂错技能**：`onlySkills:["e11"]`（符语爆破）→ 原文是「共鸣回路·我即语义」= `q21`。

**4. 露西：SQL 声明化 + C3/C5 定性**
- `DATA_STATES.露西`：e21（死锁）→ +1 层 SQL；z31（多线程）命中内 `270%`（2 链 `560%`）后消耗（C194 守）。
- C3 补「欺骗程式·运动失能 +65%」（`lx_c3_r11b`，此前没有条目）与数据崩解 ×1.65（基数是占位值，只按原文缩放）；
  C5 光学欺骗三条（层数上限/受击获得/护盾）定性 utility「不进伤害」；e01/e21 补【骇破·偏移】来源。

**5. 绯雪 / 洛瑟菈：逐条核对后各留一个"根因缺口"**
- 绯雪：补 9 条【霜渐效应】来源（r01 四次）、`r21` 按原文改名「变奏技能·霜锋伤害」+ `castTypes:["变奏"]`、
  补固有【细雪】1 层雪锈暴伤 +40%（needFlag）。**霜冻效应本体（102%/488% 异常倍率、按上限层数结算）仍未建**。
- 洛瑟菈：C1/C4 去掉把「10 秒暴击 / 6 秒攻击」锁死在一击上的 `onlySkills`；删掉误挂的 `ls_c2_gndeep`
  （霜渐加深挂成 elemdeep+a21；且霜渐本体不结算 → 无落点，24 号 K 类结案）；新增 **`BUFFS.onlyMode`** +
  `CHAR_MODES.洛瑟菈=["霜渐","声骸"]`，C2 声骸 +40% 与固有【慢镜头】两条按模态互斥（C196 守）。

**6. 声明化证据换了形式（写进 26 号 §4.2 D8）**：露西/西格莉卡**没有旧实现**（引擎里从来没有她们的资源分支），
"legacy on/off 逐位等价"不成立 → 改成**反向自证**：清空 `rules` 后 on/off **逐位相同（0 差异）**，
声明完好时差异只落在被声明的行（露西 1 行 / 西格莉卡 2~6 行）。三人（清宵/炽霞/锁暝）的 344 行等价证据不受影响。

**7. 待用户拍板（4 条，29 号 §5）**：①五人专武归属（缓存查不到，不猜）②达妮娅聚爆「同一技能 2 秒 ICD」要不要按技能级实现
③丽贝卡窗口 / 西格莉卡层数用手动入口还是加「时间驱动资源」原语 ④霜渐/霜冻本体伤害要不要建（会动 6 种效应的公共公式）。



```
仓库：C:\002START\鸣潮伤害模拟器2\.git   分支 main ｜ 初始提交 596bda4（v357 状态，482 文件，3.36 MiB）
git：C:\002START\_tools\Git\cmd\git.exe   （PortableGit 2.56.0.4-64-bit 便携版）
身份：Wu <1020122541@qq.com>   写在 <Git>\etc\gitconfig（system 域）+ 本仓库 local
```

- **为什么是便携版**：本机原本没有 git（无安装包、winget 是 0 字节商店占位）；助手命令令牌**写不进任何用户目录**
  （`C:\Users\MYW\*`、`%TEMP%`、`C:\EXE`、`C:\ProgramData` 全 Access denied，只有 `C:\002START` 可写），故装到 `C:\002START\_tools\Git`。
- **PATH 尚未加**：写 `HKCU\Environment` 被拒（“不允许所请求的注册表访问权”），需用户本人执行一次
  `[Environment]::SetEnvironmentVariable('Path',[Environment]::GetEnvironmentVariable('Path','User')+';C:\002START\_tools\Git\cmd','User')`
  并**重启产品**，裸 `git` 与 Git 面板才认；在此之前一律用全路径调用。
- **`C:\Users\MYW\.gitconfig` 写不进**（Permission denied）→ 全局身份改写到 `<Git>\etc\gitconfig`（system 域），本仓库另存一份 local。
- **入库 482 个文件**：主 HTML、`data\` 9 个数据源、`_scripts\`（含 `_appfeng-cache\` 源站原文，故意保留）、
  `_docs\ _memory\ 机制交流\ 重构设计\`、`serve.py`、`AGENTS.md`、`.gitignore`。
- **不进库**：`_backup\`(253MB)、`_work\`(399MB)、`_vendor\`(946MB)、`伤害视频\`(95MB)、`_tmp\`(59MB)、`_shots\`(2.2MB)、
  `.idea\ .jxai\ __pycache__\ node_modules\`。
- **日常用法**：`git status` → `git add -A` → `git commit -m "v358: …"`；改坏了 `git checkout -- <文件>` / `git reset --hard <commit>` 回退，
  不必再把 `_backup\` 当唯一救命稻草（`serve.py` 的自动备份照常）。
- 配置：`core.autocrlf=false`（按字节存，不做换行归一）、`core.longpaths=true`、`core.quotepath=false`（中文路径正常显示）、`init.defaultBranch=main`。
- 根目录下有个空目录 `鸣朝伤害模拟器2\`（同名嵌套，空的，git 不跟踪；确认无用可删）。
  ★ 现状（2026-11-21 v434.1 外层改名后）：它是 `鸣潮伤害模拟器2\鸣朝伤害模拟器2`，内层旧名残留仍在（0 项）。


### 一.dr 2026-11-15 · v365 B3：爱弥斯 / 陆·赫斯 / 琳奈 / 莫宁 四人收口（**基线一位没动**）

```
测试 205 项全绿（B2 的 198 + C197~C203 七项）
今折守 1,205,425 ｜ 赞菲光 2,334,779（四人都不是预设队 → 不该动）
schema-check H 0 / W 63（S3 65→63，删了两条 dur999+skill）｜ audit ⑥0 ⑦仅 qs_c6_heavy
migrate-fingerprint 1089 行 0 差异（既有 344 行结论未破坏）；静态 BUFFS 454→451
```

**1. 三个状态对象声明化（B3 硬指标，逐位等价）**
- `aimState`→`DATA_STATES.爱弥斯`（6 资源/7 规则）、`luState`→`.陆·赫斯`（3/7）、`mo`→`.莫宁`（10/14）。
  引擎里三处「不再创建旧对象 + 只读视图（`_aimView/_luView/_moView`）读声明」；三块内联分支全加 `legacyOn()` 卡口。
- 等价证据：爱弥斯 452 行 / 陆·赫斯 78 行（0/1/3 链）/ 莫宁 159 行，**差异 0 行**；`hg`（偏谐值槽）留引擎（要读面板共鸣效率）。
- 新增通用原语（都不认角色名，写进 26 号 §4.3 A12~A16 / D10）：`Mech.harm` 补 `if`/`gate`（原来静默忽略 → 爱弥斯轨迹永远只剩 +10）、
  `append.mult/times/log.idx`、`post.mainLog`（写主命中账本）、`block/blockWhy`（声明判「本条不可施放」）、
  `field:{harm:"t+25"}`（跨系统窗口）、`env.segs/mode/resCol`。

**2. 琳奈：C3 预调色逐层 + C6 心之彩建层（本批重点）**
- 删 `ch__3_elem_3`（25 层满层 +1375% 的 needFlag 手动门，且没锁技能 → 1375% 打在**全部**衍射技能上）；
  改 `DATA_STATES.琳奈.yudiao`（上限 25，轴行「前置」填）+ `before` 只加 `e11` 的 `0.55×层`、`after` 清 0（C197 守）。
- 删 `ch__6_vuln_5`（全技能常驻 +30%）；改 `xzcai`（z02/z11 +1 层、上限 3、a31/a41 吃 `0.30×层`、打完清零，C198 守）。
- C2 自身 +25% 改常驻（dur 14→999）+ 新增 `lin_c2_next`（下一位 +25%/14s，`forNext`）。
- ★ 规则**顺序**踩坑：`if:"res.free"` 那条先跑会把 free 清掉，导致紧接着的 `!res.free` 也成立 → 两条都执行。
  **判「互斥分支」的规则必须把「不改判据的那条」放前面**（26 号 D10 同源）。

**3. 爱弥斯 / 陆·赫斯：修掉 3 处双算与错乘区**
- 爱弥斯 C1：静态 `ams_c1_cdm`（常驻）＋ MODS（z02/z12、无 chainMin）→ ≥1 链 +600%、0 链白拿 +300%。删静态，MODS 补 `chainMin:1` + 收全 z01/z02/z11/z12（C199 守）。
- 爱弥斯 C6：轨迹层数翻倍（+10→+20）与上限 60 接进声明（C200 守：3 链峰值 30 / 6 链 60）。
- 陆·赫斯 C6：`lh_c6_dmg` 常驻 +120% ＋ `0.40×层` 又进**倍率**区 → 删静态，改增伤区 `0.40×min(3,层)`；r1 倍率 3529.02→2087.59（C203 守）。
- 陆·赫斯 C1：只写 `type:"普攻"` → 全部普攻吃 +150%；收窄 `onlySkills` 到空01~空06（C203 守）。
- 陆·赫斯 C4：`onlySkills:["谐1"]` 让 +20% 只挂在那一次命中（谐1 又不吃增伤）= 实际没生效 → 删 onlySkills。

**4. 莫宁：质能链逐环节核对**
- 来源白名单/上限 100/100/位势与反演的前置与失败条件/广域 30s/观测标记 30s/谐振场 +50%/25s —— **精确**；
  **「每次（每段）回复量」原文未给** → `MONING.gain` 与 `jingGain/xiangGain` 保持占位 10，未猜。
- 新发现待拍板：干涉标记（引擎是 C2 的 0.2%/32% 走暴伤区；原文回路 0.25%/1%ER、上限 40%、伤害提升、需干涉状态）、
  `mo_r1_*` 三条场地 buff 原文查无、延奏 0.15 vs 原文 25%、共鸣效率进不了面板（`zone:"er"` 引擎 break）。

**5. 待用户拍板（10 条，30 号 §5）**：①爱弥斯专武未映射且减抗写成加抗 ②琳奈武器类型迅刀→佩枪 ③爱弥斯 26 条技能类型全标共鸣解放
④爱弥斯 C3-3 偏移链门 ⑤陆·赫斯专武 ⑥琳奈延1 的 100% 伤害补不补 ⑦莫宁干涉标记按原文重写 ⑧`mo_r1_*` 删不删
⑨莫宁延奏 15%→25% ⑩共鸣效率要不要做成真面板字段（⑦⑩会动她的既有方案）。

### 一.ds 2026-11-15 · v366 §32「欠账修正批」（**基线一位没动**，用户点名的 4 组欠账）

> 报告：`机制交流\32-欠账修正批报告.md`。本批不新增角色，只修「已拍板的」+「核对出明确错的」。

**0. 结论一行**：212 项全绿（205→+7：C204…C210）｜今折守 **1,205,425** ／ 赞菲光 **2,334,779** 未变（改动的人都不在预设队）｜
`schema-check` H=0（S3 W 63 / S4 W 1）｜`audit-duplicates` ⑥=0、⑦ 仅 `qs_c6_heavy`｜静态 BUFFS 451 → **448**。

**1. 景燃 C2【命火】：口径由用户 2026-11-15 选定（每 1000 点都算、最多计入 25000 点），已接（待实机验证）**
- 原文两种读法差一个数量级（字面读法下 15,375 生命永远拿不到）。技能库 `z01`（21.1%/1000）`z11`（21.65%/1000）
  本来就是按②口径录的分段行，只是从未接线 → 现在 `multAdd += sd.mult×(min(25, 生命/1000)−1)`。
- 入口 = 轴行「资源」列 > 0（荧惑 + 命火≠0）。实测：生命 19,935 → 19.935 单位 → z01 **21.10 → 420.63**、z11 → 431.59；6 万生命封顶 ×25（C204）。

**2. 心【霆心域】：本体建成 + C1/C3/C6 接上；「电磁爆发 → 霆心域」这一环做不了（卡点已登记）**
- 真资源 `xinTxy`（上限 100）：C1 进战补 50、踏月归心（e01）后清 0、**轴行「资源」列手填入口保留**（两条入口并存）。
- C1 42%×层数、C3 1500%×层数（走 `effectHitDamage` 新增的 `multScale`）、C6 电磁伤害可暴击 ×2.04（期望）；
  电磁模态 `dotStep` 传 `noDecay`（原文「每次触发不再减少层数」）。实测 10 层电磁：C1 50 层 112,758 / 100 层 225,516、C3 80,541（C205）。
- **卡点**：原文只说「每添加 1 层【电磁爆发】→ +1 层霆心域」，但**全库没有任何技能标「添加电磁爆发」**、
  `EFFECT_MECH` 里电磁效应是 dot 型（无 burst 分支）→「电磁爆发层数从哪来」没有数据源，不猜（32 号 §3）。

**3. 武器数据 5 处按原文改正**（`data\武器-数据.js`，原文取自 `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`）
- 栖霞饮露：全队攻击改成 `pair:{a:"霜渐效应", b:"heal", win:6}` 双条件窗口；碎骨：删顶层 `skill:{普攻}`（那条错位成无条件），
  补「偏移 → 普攻 +12%/14s」与「偏移 → 全队攻击 +24%/30s」；蜃影：`附加效应` → `on:["offset:骇破·偏移"]`；
  昭日译注：顶层 `defIgnore` 删，改「声骸技能触发 / 气动 / 6s」；天之苍苍：`effect:"虚湮效应"`。
- **这 5 把武器的持有者本批没挂 `DEF_WN`**（归属还没拍板）→ 当前固定轴 0 变化；测试用「临时挂载」验全链路（C206/C210）。

**4. B3 的 Q1/Q2/Q7/Q8/Q10**
- Q1 爱弥斯专武：`DEF_WN` 补映射 + 谐振按原文重写（「无视热熔抗性」由 **+0.1 加抗性** → **−0.1 减抗**、限共鸣解放+热熔+8s）。
  她此前**一件武器都没有** → 6 链 6 行轴 72,560 → **238,337**（C207）。
- Q2 琳奈：`角色-面板.js` 迅刀 → **佩枪**（官方 weaponType）+ `DEF_WN["琳奈"]="溢彩荧辉"` → 白值 375+587=962，3 链 5 行轴 31,943 → **111,921**（C208）。
- Q7 莫宁干涉标记：按原文拆两个乘区（回路「伤害提升 0.25%/1%ER 上限 40%」→ `dmg`；C2「暴伤 0.2%/1%ER 上限 32%」→ `cdm`），
  都要求目标有【干涉标记】；C1 的「+150% 时长 / 不再要求干涉状态 / 观测标记同时挂干涉标记」也接上；删静态 `mo_c2_cdm`（常驻 +32% 暴伤白给）。
- Q8 `mo_r1_crit/cdm/fix`：**逐条核 1209.json「谐振场」原文查无出处 → 删**（莫宁 r01 1,688 → 1,152，C37 加「残留 0 条」）。
- Q10 共鸣效率进面板：新增 `panelEROf()`（100% + 声骸副词条 + **武器副词条（`wpOf` 新补 `er`）** + `zone:"er"` + 手动），
  固有【蓝图】+10% 补成 `mo_passive_er`，临界协议按 ER 的暴击/暴伤接上；`case "er": break` 未改（ER 仍不进直伤）。
  **仍欠**：面板 UI 显示/手填、声骸主词条 ER 档、`DEF_WN` 短键↔中文键（莫宁默认 ER=110%，不是含专武的 187%）。

**5. 引擎新原语（都不认角色名）**：`eff[].on`（`offset:/effect:/heal` 任一满足）、`eff[].effect`（指定效应）、
`eff[].el`（`res`/`def` 也能按属性限定）、`eff[].pair`（双条件窗口）、`skillEffectNames()`、
`effectHitDamage(..., multScale)`、`dotTicks(..., {noDecay})`、`panelEROf()`。

**6. 没动（等拍板）**：Q3 爱弥斯技能类型、Q4 偏移链门、Q6 琳奈延1 100%、Q9 莫宁延奏 15%→25%、达妮娅聚爆 2s ICD、霜冻/霜渐本体伤害。
另：穗穗技能库**没有任何 heal 标记**（治疗事件建模缺口）→ 栖霞饮露的【生漪】半边目前永远不成立。

### 一.dt 2026-11-15 · v367「拍板修正批」：折枝武器 / 官方推荐套装（只查清）/ 莫宁 1 链 / 琳奈延1 / 莫宁延奏 / 陆·赫斯专武（**基线重定**）

> 报告：`机制交流\35-拍板修正批报告.md`。用户 2026-11-15 一次拍板 6 项，本批一次做完、一次归因、一次重定基线。

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 条（未增删，只改了 mo_yy_deep 的值）
★ 现行基线：今折守 1,190,900 ｜ 赞菲光 2,334,779（216 项全绿）
  上一版 1,205,425（v361）作废；1,228,397（v360）/ 1,293,924 更早的历史快照
schema-check H=0（S3 W 63 / S4 W 1，未退化）｜audit-duplicates ⑥=0 ⑦ 仅 qs_c6_heavy
migrate-fingerprint 1089 行 0 差异（既有结论未破）
```

**1. 折枝专武：掣傀之手 → 琼枝冰绡（用户拍板，唯一动基线的一项）**
- `DEF_WN.zhe` 原写「掣傀之手」= 1.0 的音感仪，不是她的专武；`_scripts\_appfeng-cache\1105.json` 的
  `official.weapon[0]` = **琼枝冰绡**（音感仪 5★，官方首位），按 31 号文档的方法改正。
- 白值两把都是 500（不变）；**副词条 暴击率 36% → 暴击伤害 72%**；
  谐振由「攻击 +12%（叠 2 层）＋ 全属性增伤 +12%」换成「攻击 +12% ＋ 造成普攻伤害后衍射 +20%/4s ＋
  共鸣技能触发普攻增伤 +36%/6s ＋ 延奏技能触发普攻增伤 +52%/27s」。
- **今折守 1,205,425 → 1,190,900（−14,525）**；赞菲光 0 变化（队里没有折枝）。
- 逐条归因（探针 `.jxai/tmp/probe-zhe-split.mjs` 拆分量 + `probe-before-after.mjs` 逐命中行）：
  只有折枝 **31 行命中**变了（a01/a02/a03/a11×多/变1/e01/e02/z01/q），无一行来自别人。
  · 只换谐振 = **−15,508.10**，其中「掣傀之手 顶层 elem ALL +12%」整条消失 = **−10,390.47**
    （折枝是冷凝，这条等于给她冷凝 +12%）、「攻击 +24%（叠满）→ 普攻增伤 36%+52%」= **−5,117.63**
  · 只换副词条 = **+1,091.39**
  · 两分量相加 −14,416.71 与实测 −14,525.38 差 **108.67 = 乘区交织**，不是漏算。

**2. 官方推荐套装：查清了，但按用户边界**没有改**（结论写在报告 §2）**
- **字段口径**：项目里**没有独立的「推荐字段」**。官方推荐套装只存在于 `_scripts\_appfeng-cache\<id>.json` 的
  `official.echo[]`（1~2 个套装名，68 条全部能映射到 `data\声骸-套装.js`）；项目侧唯一存套装的是
  `ECHO_CONFIG[chr].set`，而引擎**直接用它**算 2/5 件套与 `fromSet` 判定 → **「推荐」就是「实际配装」，没有两套字段**。
- **不一致条目实测 6 条**（不是 4 条）：菲比（轻云出月 → 此间永驻之光）、洛可可（轻云出月 → 幽夜隐匿之帷）、
  折枝（轻云出月 → 高天共奏之曲）、清宵（清邪荡煞之心 → **隐世回光**，官方给治疗套，明显不合理）、
  **达妮娅**（官方 2 套「斑驳粉饰之沫 + 剪心辑梦之影」，手写取了第二套）、**莫宁**（隐世回光 → 星构寻辉之环）。
  （漂泊者-衍射在缓存里没有同名条目，无对照。）
- **影响面（试算，未落盘）**：菲比换「此间永驻之光」→ 赞菲光 **−108,397**（会动基线）；
  折枝换「高天共奏之曲」→ 今折守 **0**，但那是**假 0**：该套 5 件套是「协同攻击伤害 +80%」，引擎没有「协同攻击」乘区
  → 换了也不生效（属缺口，不是「没影响」）；洛可可/清宵/达妮娅/莫宁不在预设队，不动基线但会改各自面板。
- **建议（等拍板）**：新建一条**纯展示**的推荐字段（如 `SET_RECOMMEND[chr]=official.echo`，面板卡标
  `source:official|manual`），`ECHO_CONFIG.set` 保持不动 —— 这样官方数据可见、基线零波动。清宵那种必须人工覆盖的
  标 `manual` 并写理由（33 号 §1.3 的口径）。

**3. 莫宁 1 链【缄默的观测者】**
- 原文（1209.json `mingzuo[0]`）：干涉标记持续 +150%（8→20s）、**伤害提升不再需要目标处于【震谐·干涉】或【集谐·干涉】**、
  附加观测标记时同时附加干涉标记。三项 v366 已实现（`_needInter = chain<1`）。
- 本轮：**补测试 C211**（0 链要门 / 1 链不要门 / 状态有效给 / **状态过期不给** / z21 同时挂干涉标记），
  并把状态门从「`targetState` 里有这个键」严化成「**未过期**」（原文是『处于』）——只影响过期场景，固定轴 0 行变化。

**4. 琳奈延1 的 100% 衍射伤害（用户拍板「补」）**
- `data\角色-技能.js` 延1「有空一起兜风！」`mult 0 → 100`、`hits [0] → [100]`（原文「造成100%的衍射伤害」）。
  固定轴 Δ c0 **+2,613.89** / c2 **+3,140.88** / c3 **+3,140.88** / c6 **+3,481.57**；不在预设队 → 基线不动。

**5. 莫宁延奏 15% → 25%（用户拍板「按原文」）**
- `mo_yy_deep` 0.15 → **0.25**（原文「队伍中的角色全伤害加深25%，持续30秒」），名字同步改 25%。
  固定轴 Δ c0 **+436.03** / c1 **+441.62** / c2 **+442.38** / c6 **+442.38**；不在预设队。

**6. 陆·赫斯专武「白昼之脊」（用户拍板「可以」）**
- `DEF_WN["陆·赫斯"] = "白昼之脊"`（appfeng 1510.json `official.weapon[0]`，臂铠 5★，V3.1 ↔ 陆·赫斯 V3.1；
  31 号文档 §二 的四重证据方法）。
- 谐振「缝合晨昏」按原文接：攻击 +12%；造成普攻伤害后衍射 +20%/4s；**附加【集谐·偏移】后**普攻伤害加深 +20%/6s、
  普攻无视 10% 防御/6s。旧数据两条的触发写的是「附加效应」通配 → 按 v366 的 `eff[].on = ["offset:集谐·偏移"]` 改；
  `data\武器-数据.js` 的 DB2 母库那条更旧（k/v 都是模板值），按 32 号先例只改引擎库，DB2 差异留待清理。
- 他此前**一件武器都没有** → 固定轴（migrate-fingerprint 的 AXES 轴）：c0/c1 **84,660.62 → 219,274.27**、
  c3 **139,429.53 → 360,821.97**、c6 **177,950.55 → 453,807.44**。
  三分量（链 0）：白值 588 **+68,547.72** ／ 副词条暴击 24.3% **+33,424.88** ／ 谐振 **+32,641.05**（三者相加 = +134,613.65 精确相等）。
- 注意：**不是「批量挂专武」**——只挂他一个（用户边界）；另外 8 人的专武归属仍未挂（单独一批「专武建模」等批准）。

**7. 验收 / 备份 / 提交**
`node _scripts\test-engine.mjs` **216 项全绿**（212 + C211…C214 四项）；`schema-check` H=0；
`audit-duplicates` ⑥=0 ⑦ 仅 `qs_c6_heavy`；`migrate-fingerprint` **1089 行 0 差异**。
备份 `_backup\v367-拍板修正批\pre\`（改前 HTML + 4 个数据文件 + 测试脚本）。


### 一.du 2026-11-15 · v368 施放类型批 1~2：A 类 189 + B 类 42 补 `castTypes`（**基线一位没动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 有值 251 条（18.69%）
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v367 完全一致，一位没动）
测试 218 项全绿 ｜ schema-check H=0（S3 W63 / S4 W1，与 v367 逐行一致）｜ audit ⑥=0 ⑦ 仅 qs_c6_heavy
migrate-fingerprint 1089 行 0 差异
```

**口径（用户 2026-11-15 规则①/②，原文已抄进 `机制交流\术语约定.md` §2.2 与 36 号 §1.1）**
- 规则①：`·` 前面那个词（重击/共鸣技能…）就是施放类型；其余分支按默认：常态攻击→普攻、共鸣技能→共鸣技能、
  共鸣解放→共鸣解放、变奏→变奏、延奏→延奏、谐度破坏→谐度破坏。规则②：技能文本特别说明优先于分支默认。
- 判定顺序：技能名里的施放类型词 > 技能文本明文 > 分支默认 > 判不出（不补）。

**本批做了什么（只加 `castTypes` 一个字段，`type`/`types` 一律不动）**
- **A 类 189 条**：延奏族 60（62 条延奏技能因此全齐）／分支默认族 70／名字前缀族 59。
  施工用「角色 + code → 期望值」的**显式映射表**（不用启发式在数据上跑），写前逐条核 live 数据的分支/伤害类型/技能名。
- **B 类 42 条**：39 条按 `_scripts\_appfeng-cache` 原文明文（逐条引句进 36 号附录 B）；
  另 3 条 秧秧·玄翎 z44~z46 依据「聆风祀声期间，施放闪避反击，**视为施放普攻**·湮象风华连段」。
- **没做**：25 条 `空中攻击/闪避反击` 动作类型（规则①没给落法）、8 处「视为施放声骸技能」双值归属、
  ❓125 条共鸣回路（无默认值）、两条链 buff 拿伤害类型当施放类型、菲比 C6「不视为施放重击」（实例级例外）。
- **引擎一行未改**：`hit()` 仍是 `castTypes = sd.castTypes || sdTypes`（=按伤害类型，**与规则要求相反**）。
  本批只补数据，让 125+25 条残留行为保持不变、可回滚；等规则定了再一次性改默认并重定基线。

**验收与自证**
- 1343 行逐行 diff：`type`/`types`/`name`/`branch` **0 行变化**；`type` 九类分布逐项相同（607/190/208/124/70/61/60/22/1）。
- 新增 **C215**（分支默认判定：62 条延奏全含「延奏」、名字前缀判 61／分支默认判 149、7 条规则②例外白名单、
  抽查 14 条、未决项必须仍为空）与 **C216**（type 分布 + 8 条双类型 + (type,castTypes) 成对抽查 + 不许混进「协奏/光噪效应/风蚀效应」）。
- **反向自证**：删 2 条 `castTypes` + 把赞妮 z11 的 `type` 改成普攻 → C215/C216 双双 FAIL（C5 也 FAIL：2,334,779→2,295,265），
  还原后 218 项全绿、基线回位。→ 这两条是真护栏。
- 基线为什么必然不动：全库按施放类型过滤的只有一类 —— 武器 `defIgnore` 的 `onlyCastTypes`，实测**5 把武器**
  （白昼之脊[普攻] / 灼霜[共鸣解放] / 永远的启明星[共鸣解放] / 天之苍苍[重击] / 蜃影[重击]；5 阶×5 把 + DB2 5 处 = 30 处），
  持有者是 陆·赫斯 / 爱弥斯（另 3 把未挂 `DEF_WN`），**都不在两个预设队**；预设队 6 人所用武器的 `defIgnore`
  **一律不带 `onlyTypes`**（如焰光裁定）→ 补 `castTypes` 影响不到它们（逐条见 36 号 §5.3）。

**文档 / 备份**
- `机制交流\36-施放类型批1-2报告.md`（结论表 + 待裁定清单 + A1/A2/A3/B 逐条附录 + 原文依据）
- `机制交流\10-施放类型castTypes.md` 订正 5 处（最核心：「没写时默认等于伤害类型」是错的，规则要的是**分支默认**）
- `机制交流\23-未完成核查-v356.md` §10；`27-覆盖矩阵.md` 重跑（数据指纹 角色-技能.js=981637）
- 备份 `_backup\v368-casttypes\pre\`（角色-技能.js / test-engine.mjs / 鸣潮伤害模拟器.html）；
  逐行指纹 `.jxai\tmp\cast\before.json` / `after.json`；落地脚本 `.jxai\tmp\cast\patch.mjs`

### 一.dw 2026-11-15 · v370 施放类型批 3：动作类型 25 / 双值 8 / 共鸣回路逐条 147（**两条基线一位没动**，引擎一行未改）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 426 条（v369 是 251）
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v369 完全一致，一位没动）
测试 222 项全绿（v369 是 220，新增 C219/C220）｜ schema-check H=0（S3 W63 / S4 W1，未退化）
audit ⑥=0 ⑦ 仅 qs_c6_heavy ｜ migrate-fingerprint 1089 行 0 差异 ｜ C217/C218（双键）仍绿
```

**依据**：用户 2026-11-15 对 `36` 号 §四 的 5 条拍板。报告 `机制交流\39-施放类型批3报告.md`。

- **① 25 条动作类型 → `["普攻"]`**：用户拍板「空中攻击 / 闪避反击 一律算普攻施放类型」（36 号 §4.1 的表，一条不多一条不少）。
  其中 4 条首次元素与分支默认不同（卡卡罗 s2、爱弥斯 空11/s11、相里要 r6）→ 已进 C215 例外白名单（共 11 条）。
- **② 8 条双施放类型（原类型 + `声骸`）**：仇远 `z11`/`z21`/`e1`、坎特蕾拉 `e11`/`a31`/`a41`、弗洛洛 `a11`、洛瑟菈 `a11`。
  **范围按原文修正**：34 号把坎特蕾拉「虚实之间 → 共鸣回路·感知汲取」小节的「施放此技能时，同时视为施放声骸技能」
  连带记成了 `a21~a25`，实际指 `a31`（感知汲取）；仇远那句一次点名三个技能（弦歌不辍/割股之心/忠烈死节）→ 三条都加。
  `a21~a25` / `a51` / `mq1` / 洛可可 珍奇箱（探索工具伤害）**一律不动**，防误伤邻居。
- **③ 共鸣回路逐条读原文**：候选 175 条（`DATA_SKILL_BRANCH=共鸣回路` + 名字无施放类型前缀 + 无 castTypes）→
  **判出 147 条**、**判不出 19 条**。判法优先级：名字前缀 > 原文施放说明（施放共鸣技能/短按普攻/长按普攻→重击/
  空中攻击·闪避反击→普攻）> 由父技能派生（引爆/生成/追加/召唤/展开）> 动作类型 > 判不出。
  判不出的 19 条：漂泊者-导电 千声翻涌系 10 条（「空中攻击动作」vs「空中短按共鸣技能施放」两条拍板规则冲突）、
  震谐响应 3 条（爱弥斯 e21 / 琳奈 e21 / 莫宁 e21，纯状态结算）、按闪避/跳跃键 3 条（嘉贝莉娜 a11、卡提希娅 e11、陆·赫斯 a31）、
  纯被动 3 条（吟霖 e41、白芷 c01、露帕 e23）。**C215/C219 把 19 条写成白名单：谁猜着写值就 FAIL。**
- **④ 链 buff**：`lh_c1_skl`（陆·赫斯 C1「空中攻击伤害加成提升150%」）`type:"普攻"` → **`onlyCastTypes:["普攻"]`**
  （原来按伤害类型过滤，碰巧这 6 条空中攻击伤害类型都是普攻；改后实测 ×1.8721 / 地面普攻 ×1.0000，数字不变）。
  `yy_c6_vuln`（秧秧·玄翎 C6）**核对后本就正确、未改**：原文「目标受到秧秧·玄翎的**重击伤害**提升40%」＝伤害类型，
  `hit()` 的 `zone==="vuln"` 正是按 `sdTypes` 匹配；34 号 §5.7 引用的「共鸣技能·剑式流转·苍/羽」是 C6 第二段
  （止如槁木的触发条件），不是这 40% 的作用范围。若按 34 号建议改 `onlyCastTypes:["共鸣技能"]` 反而与原文不符。
- **⑤ 菲比 C6**「此次重击星辉…不视为施放重击」：实例级例外，静态字段表达不了 → 只记录不改数据（39 号 §7）。
- **改动面**：**180 行，全部只涉及 `castTypes`**（新增 175 + 改值 5）。1343 行**全字段**深比（`.jxai\tmp\cast3\diffrows.mjs`）：
  `变化行数 180 = 只有 castTypes 变的 180`，其他字段 0 行；`DATA_SKILL_BRANCH` 整段字节相同；`type` 九类分布逐项一致。
  覆盖率 **251/1343（18.69%）→ 426/1343（31.72%）**。
- **测试**：**C219** 四类落地（25 条动作类型全普攻 / 8 条双值含声骸 / 19 条待裁定必须为空 / castTypes 非空无重复首值合法 /
  共鸣回路未判且非待裁定的行=0 / 覆盖 426）；**C220** 链 buff 口径（`lh_c1_skl` 必须 type 空 + onlyCastTypes 普攻；`yy_c6_vuln` 必须仍 `type:"重击"`）。
  既有 C215/C216 只改数据结果（覆盖数 251→426、例外白名单 7→11、`坎特蕾拉|a41` 成对期望值→`["共鸣解放","声骸"]`、待裁定名单换 19 条）。
  **反向自证**：删 千咲 e21 的 castTypes + 仇远 e1 少写声骸 + `lh_c1_skl` 退回 `type:"普攻"` → C215/C216/C219/C220 四条 FAIL，还原后 222 全绿。
- **为什么基线不动**：全库按施放类型过滤的只有武器 `defIgnore` 的 30 处（5 把 × 5 阶），两个预设队 6 人的武器都不带限定；
  `lh_c1_skl` 的持有者陆·赫斯不在预设队。引擎默认 `castTypes = sd.castTypes || sdTypes` **仍未改**（等 19 条待裁定）。

### 一.dv 2026-11-15 · v369 双键统一：`canonKey` 单一口径（**两条基线一位没动**，引擎+测试改动，data 一字未动）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 251 条
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v368 完全一致，一位没动）
测试 220 项全绿（v368 是 218，新增 C217/C218）｜ schema-check H=0（S3 W63 / S4 W1，与 v368 逐行一致）
audit ⑥=0 ⑦ 仅 qs_c6_heavy ｜ migrate-fingerprint 1089 行 0 差异 ｜ SAVE_VER 仍 2（存储格式未变）
```

**缺陷是什么**（33 号 §6.1 实测、本轮复现）：`data\角色-面板.js` 的 `DATA_CHARS` 里 10 个角色是**拼音键**
（zan/fei/shou/chun/lok/jin/qing/da/mo/zhe），`ensureChar` 按中文名注册时会再建一条中文键 —— **拼音键那份是真面板，
中文键那份是 `buildDefaultEchoConfig` 造的空壳**（无副词条、无武器、套装按属性猜）。而**面板按轴行 key 读、
共鸣链判定按 `BUFFS[].chr`（数据里写拼音）读** → 两条键各走一半。赞妮 `z13` 四种写法组合实测
**100,267.799 / 69,215.109 / 54,865.916 / 48,764.662（2.056×）**，且全程不报错；不人工对齐面板时差到 **21.017×**。

**修法（单一入口，三张表 Proxy）**
- `canonKey(x)`：**配置键**归一 —— 拼音键原样；中文名 → 对应拼音键；只有中文键的 50 个角色原样。
  映射表从 `window.DATA_CHARS` **静态**建（不依赖注册顺序，也不依赖 `CHAR_DB` 是否已赋值 → trap 里加 typeof 守卫防 TDZ）。
- `chrCN/chrSame`：**显示与声明表**归一（中文名）——`DATA_STATES` / `CHAR_MODES` / `MANUAL_HINTS` / `DUET` /
  `SHIELD_GRANT` / `HARBOR_RESP_DEFAULT` / `ZANFEI_PASSIVE.key` 一律中文名，**保留不动**。
- `ECHO_CONFIG`（2539 行起）、`CHARS`（2085）、`SKILLS`（2670）改成 **Proxy**：两种写法 get/set/delete 都落到同一个对象
  → 全量注册后 `Object.keys(ECHO_CONFIG)` = **60**（v368 是 70），双键从结构上消失。
  `ECHO_CONFIG` 的 set 陷阱额外加一条 **空壳守卫**：`autoConfig:true` 不许覆盖已有真面板（老存档里两条键并存时，
  面板不再取决于 `loadState` 的写入顺序）。
- 非 Proxy 的表加显式兜底：`wpOf`（`WEAPONS[canonKey(chr)]`）、`echo4cKeyOf`、`echoBonus`/`panelEROf`（`echoCfg`）、
  `harmCfg`/`modeOfChr`、UI 4 处 `WEAPONS[...]`、`ECHO_PRESETS` 归属、加成明细 `isMain`。
- **顺带修掉的同类缺陷三处**：① `hit()` 的 `b.owner !== chr`（严格比较 → 严格比较丢掉整组武器谐振 buff，改 `chrSame`）；
  ② `SKILLS[另一种写法]` 为空 → **伤害静默 0**（`skillDef` 落到默认 `mult:0`）；③ `weaponResoBuffs()` 遍历
  `Object.keys(CHARS)` 70 键 → 同一角色吐两套 `wp:*` buff（= 33 号 §6.4「菲比 +170,178」、全库配专武 `plan_jin +59,223` 的根因，修后同实验 **0 变化**）。
- `hit()` 里 40 处内联 `(ECHO_CONFIG[x]||{}).chain` **没逐行改**（随 Proxy 自动归一）；**新代码请用 `canonKey`/`echoCfg`**，
  不要直读 `ECHO_CONFIG_SRC`。

**验收（全部实测，探针在 `.jxai\tmp\probe-dualkey-*.mjs`）**
- 赞妮 z13 四组合：修前 100,267.799 / 69,215.109 / 54,865.916 / 48,764.662（**2.056×**）→ 修后**四条全 100,267.799（1.000×）**。
  「两键各写不同链数」在修后是「后写胜」（同一对象），确定性、不再有读一半。
- **规范写法（拼音键优先）60 角色 × 3 技能 = 180 行，v368 备份件 vs 当前件逐位相同，0 行差异**；
  10 个双键角色 × 3 技能 × 链 3 的「拼音写法 vs 中文写法」30 条全部一致（1 条是莫宁 z21 被资源门挡下的 0，属预期）。
- 存档：新存档 60 个规范键无双键；模拟 v368 旧存档（`zan` 真面板 chain=5 + `赞妮` 空壳 chain=6）读回仍是真面板
  （chain 5 / 副词条 5 条/槽 / set yongzhu / whiteAtk 1024），读档后 0 组双键。
- 新增 **C217**（10 组双键 × 同对象 / canonKey 反查 / 面板快照 / 写穿 / 无残留双键，20 项子断言）与
  **C218**（5 个案例逐命中行相同：赞妮 z13、清宵 a11、今汐 e42(资源50)、达妮娅 r31（展开 8 行）、莫宁 a11）。
- **反向自证**：把同一判定放到 v368 备份件上跑 → 同对象 0/10、面板 10/10 不一致、双键 10 组、四组合 21.017×、C217/C218 都 FAIL。
- **C85 改了断言（唯一既有测试改动）**：`清宵天钧前普攻+100%` 从「伤害比>1.8」改成「倍率比==2」。
  归因：旧值 2.000 是巧合 —— 修前轴行写 `清宵` 读空壳面板（无武器），「解锁后」那趟没有武器谐振；修后两趟都用真面板（云琅），
  z11 触发 `wp:qing:0` 只作用于解锁后那次命中 → 伤害比 1.566，但倍率仍是 179.58/89.79 = 2.000（机制没变）。

**未动 / 待清理（已登记 37 号 §六）**：`DEF_WN` 的 `xin`/`suo` 是死键（CHARS 无此键）——没删；`BUFFS` 里 `shou`/`守岸人`、
`mo`/`莫宁` 两种写法并存（`chrCN` 早已归一，正确）；`DATA_CHARS` 与 `CHAR_DB` 的 `multi`/`role` 内容不同（不进伤害）。
**10 组双键逐组核过：没有任何一组是「同名不同形态」**；真正的「同名不同形态」是 `漂泊者-衍射/导电/气动/湮灭` 四个不同角色，
键本就是不同全称，`canonKey` 不会合并。

**文档 / 备份**：`机制交流\37-双键统一报告.md`（盘点表 / 方案 / 四组合数字 / 等价性 / 未合并清单）；
`33-角色基准测试体系设计.md` §0 与 §6.1 标「已修（v369）」；备份 `_backup\v369-双键统一\pre\`（改前 HTML + test-engine）
与 `v369-dualkey.html` / `test-engine.v369.mjs`（改后），`_backup\LATEST.html` 已同步。

### 一.dx 2026-11-15 · v371【电磁爆发】机制接入（官方原文 kurobbs wiki 1529609190353240064 + 1540112152060628992「电磁效应·二」）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 426 条
今折守 1,190,900 ｜ 赞菲光 2,334,779（v370 之后一位没动 —— 电磁相关角色都不在预设两队）
测试 222 → 225 项全绿（新增 C221/C222/C223）｜ schema-check H=0 ｜ audit ⑥=0 ⑦ 仅 qs_c6_heavy ｜ migrate 1089 行 0 差异
```

**官方原文（kurobbs WIKI，2026-08-26 更新，「游戏百科 > 教程百科 > 电磁效应·二」）**
> 【电磁效应】达到最大层数时，附加溢出的【电磁效应】时，将变为附加可叠加的【电磁爆发】。
> 【电磁爆发】可提升下一次【电磁效应】触发的伤害，触发后移除【电磁爆发】。
> 【电磁爆发】基础最大层数为10层，层数越高，【电磁效应】造成的伤害越高。

**改前现状（本轮查清，写进 40 号报告 §1）**
- `EFFECT_MECH["电磁效应"]` = **dot 型**：`interval:3 / halveOnTick:true / maxStacks:10 / dur:15 / upExtra:3 / elemCoef:1.0`；
  结算在 `TL.dotStep` → `dotTicks` + `effectHitDamage`；层数上限走 `effectMaxStacks`（千咲在队 +upExtra 3）。
- **没有任何「溢出」概念**：`stackAdd()` 把超出上限的层数直接 `Math.min` 吃掉，`full` 只对 `burst`／`clearsOnMax` 置真。
- **电磁效应来源（全库逐条扫过，`applyEffect` 只有一人）**：心的 `z05`(1层)/`z07`(5层)/`e03`(5层)/`变1`(1层)/`变4`(1层)，
  全部带 `effectMode:"电磁"`（只在电磁模态附加）。卜灵（变奏4层、C5 五雷荡煞阵6层）与漂泊者·导电（e 超负荷10层、C2 5层）
  **只有 `needFlag` 手动条目**（`st_bl_c5` / `st_mce_c2`，zone:utility），没有真效应来源 → 本轮没动它们（登记 40 号 §5）。
  琳奈/锁暝/莫宁**不产生电磁效应**（琳奈只挂震谐/集谐偏移）→ 不吃这条。

**接法（引擎 5 处，全部集中在「效应体系」段）**
1. 常量块（`EFFECT_MECH` 之后）：`ELEC_BURST_OF`（主效应→二级状态）、`ELEC_BURST_BASE_CAP=10`、
   `ELEC_BURST_UP_EXTRA=3`（千咲延1「拖曳终焉之弦」上限+3，与 `upExtra` 同口径）、
   **`ELEC_BURST_PER_STACK=0.81`（★ 原文未给，占位）**；`burstCapOf/burstStacks/burstAdd/burstConsume` 四个小函数。
2. `stackAdd()` 新增 `wasFull` 判定：**附加前已满层**时才把本次附加的层数整份转成【电磁爆发】（上限 10 / 千咲 13），
   返回 `{full, cap, burst}`。不满层时**行为与改前逐位相同**（仍 `Math.min` 夹住）。
3. `TL.dotStep()`：电磁效应结算前读爆发层数 → **只对本次第一跳**乘 `(1 + 0.81×爆发层数)`（走 `effectHitDamage` 的 `multScale`），
   结算后**移除全部爆发**（「触发后移除」）。其它 5 种效应没有二级状态，路径不变。
4. `TL.applyEffects()`：返回值新增 `burst`（本次新增爆发层数）并推一条 `{name:"电磁爆发", overflow:true, burstGain:n, dmg:0}` 明细；
   顺带把 `if (_ap.dmg)` 放宽成「有明细也推」，否则 0 伤害的溢出事件在诊断面板与测试里都看不见（C222 会形同虚设）。
5. `runSimulation` 心【霆心域】：`_ap.burst > 0` 且心在队且电磁模态 → **每添加 1 层爆发 +1 层霆心域（上限 100）并消耗目标全部爆发**
   （1311.json 共鸣回路原文）。这一步把 32 号 §3 卡的那个环节补齐了。

**为什么「每层提升」是占位值**：kurobbs 词条「电磁爆发」全库只有一句「可提升下一次触发伤害，触发后移除」，
`1540112152060628992` 与 `1525588695803654144` 两版都**没有每层数值**；17173/巴哈/游侠/yeshen/NGA 的转述同样只写
「层数越高伤害越高」。→ 按纪律不拍数字：做成**唯一可调常量**，默认取本引擎电磁效应自身的层数斜率 0.81（同一口径推导），
代码与 40 号 §3 双处标「原文未给」。实测拿到数字后只改这一个常量，测试 C221 会同步提示。

**验收（全部实测）**
- `node _scripts\test-engine.mjs` → **全部通过（225 项）**（v370 是 222，新增 C221 结构 / C222 探针 / C223 其他效应护栏）。
  C5 两条：`plan_jin = 1190900`、`plan_zanfei = 2334779` —— **一位没动**。
- **探针（派发要求的可复现证据）**：C222 = ①`stackAdd` 直调「种子 0~9 层 × 附加 1~5 层 ＋ 千咲 12+5」**51 例，爆发行非 0 的 0 例**；
  ②真实轴（心·电磁，0 层起 `z05/变1/z05` = 3 层未打满）→ 溢出 0 条、霆心域 0；③**对照轴**（`e03+z07+变1` 打满后再附加）→ 溢出 1 条、霆心域 +1（证明探针不为空）。
- **反向自证两次**：`wasFull` 改成 `true`（溢出即转）→ C222 FAIL（51 例全产生爆发）；`_bMult` 改成 1（去掉提升）→ C221 FAIL（×1.000）。还原后 225 项复绿。
- `schema-check` H=0（S3 W63 / S4 W1，与 v370 逐行一致）｜`audit-duplicates` ⑥=0、⑦ 仅 `qs_c6_heavy`｜`migrate-fingerprint` **1089 行 0 差异**｜`27-覆盖矩阵` 重跑（A3/B32/C9/D16）。
- **data 一字未动**（BUFFS 仍 448、castTypes 仍 426）。

**前后对比（固定轴，v370 备份件 vs 现行件，脚本 `.jxai\tmp\ab546ee5968dfdb196\probe-affected.mjs`）**

| 对象 | 轴 | 直伤（cum） | 效应伤害（effTotal） | 归因 |
|---|---|---|---|---|
| 心 电磁·链0 | `e03→z07→z05→e01→r01→z07` | 216,635.71 → 216,635.71（0） | 21,477.69 → 21,477.69（0） | 有溢出（2 次）但链 0 没有 C1/C3 消费者 |
| 心 电磁·链1 | 同上 | 216,635.71 → 216,635.71（0） | 134,235.57 → **136,490.73（+2,255.16 / +1.68%）** | 溢出 1 层 → 霆心域 50→51 → C1「42%×层数」那一刀 +2% |
| 心 电磁·链3 | 同上 | 335,171.09 → 335,171.09（0） | 214,776.91 → **217,032.07（+1.05%）** | 同上 |
| 心 电磁·链6 | 同上 | 570,936.23 → 570,936.23（0） | 438,144.90 → **442,745.42（+4,600.52 / +1.05%）** | 同链1，再乘 C6「电磁伤害可暴击 ×2.04」 |
| 心 同奏·链0/1/3/6 | 同上 | 全 0 变化 | 全 0 变化 | 同奏不附加电磁、不建电磁霆心域 |
| 心+千咲（上限13）链0/1/6 | `e03→z07→z05` | 0 变化 | 0 变化 | 霆心域 0→1 / 50→51 |
| 卜灵·漂电·锁暝·莫宁·琳奈·千咲·卡卡罗/今汐/赞妮/菲比/折枝/守岸人 | 各自倍率>0 前 6 技能，链 0/6 | 0 | 0 | 前两位原文有电磁来源但**数据未接**（40 号 §5），其余根本不产生电磁 |

★ **必须记住的边界**：「提升下一次电磁效应触发」这条分支（`TL.dotStep`）**现在还打不到实际配队** —— 心是唯一真来源，
而心的共鸣回路会把爆发**立刻**换成霆心域并清空。代码已接、C221 用直调 `TL.dotStep` 钉住（4 层 ×4.240 / 10 层 ×9.100 / 触发后剩 0），
等卜灵、漂泊者·导电 的来源接上就自动生效。

**文档 / 备份**：`机制交流\40-电磁爆发与异常效应核对报告.md`（§6 六种效应官方对照表 + §6.2 登记 N1~N7）、
`23-未完成核查-v356.md` §12 新增 + §7 两条改「✅ v371」、`术语约定.md` §6.20.4 新增、`27-覆盖矩阵.md` 重跑、
`AGENTS.md` 进度表 + v371 段；备份 `_backup\v371-电磁爆发\pre\`（改前 HTML + test-engine）。

### 一.dy 2026-11-15 · v372 施放类型批 4：批 3 的 19 条待裁定**全部落地**（**两条基线一位没动**，引擎一行未改）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 426 → 439 条
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v371 完全一致，一位没动）
测试 225 → 226 项全绿（新增 C224）｜ schema-check H=0（S3 W63 / S4 W1，未退化）
audit ⑥=0 ⑦ 仅 qs_c6_heavy ｜ migrate-fingerprint 1089 行 0 差异 ｜ 27-覆盖矩阵 指纹 角色-技能.js=986328
```

**依据**：用户 2026-11-15 对 `39` 号 §4.1 那 19 条的四条裁定。报告 `机制交流\41-施放类型批4报告.md`。

- **① 千声翻涌族 10 条 → `["共鸣技能"]`**（漂泊者-导电 `空12`/`空13`/`空14`/`空15`/`空16`/`e29`/`e211`/`e212`/`e213`/`e214`）：
  原文「空中**短按共鸣技能**进行至多 6 段的空中攻击」→ 按**施放输入**判。★ **`空12`~`空16` 的伤害类型仍是普攻**
  → 这两组现在是「共鸣技能施放、普攻伤害」，施放类型与伤害类型第一次明确分叉（C224 逐条列出来）。
- **② 按闪避键 / 跳跃键施放 3 条 → `["普攻"]`**：嘉贝莉娜 `a11` 地狱穿行（短按闪避）、卡提希娅 `e11` 上挑攻击（短按跳跃，**共鸣技能伤害**）、
  陆·赫斯 `a31` 日髓碎刃（空中闪避）。
- **③ 震谐响应 3 条 → 裁定留空**（爱弥斯 `e21` / 琳奈 `e21` / 莫宁 `e21`）：那是状态结算，没有自己的施放动作。
- **④ 纯被动 3 条 → 裁定留空**：吟霖 `e41`（「目标受到伤害时」降雷）、白芷 `c01`（共鸣回路空壳行 `mult:0`/`hits:[0]`）、
  露帕 `e23`（队友施放共鸣解放时协助攻击）。
- **冻结断言（本轮关键）**：C215/C219 里原来叫「待裁定白名单」（`pending`/`PEND`，19 条）的东西**清零**，
  换成 `FROZEN`（6 条）——**它不是「还没判」，是「判完了才留空」**：谁给这 6 条填了 `castTypes`，测试 FAIL 并打印
  「（此条已裁定留空，若新增请附原文依据并更新白名单）」。另外**新增 C224** 专门守这 19 条（13 条精确值 + 6 条冻结 + 覆盖 439）。
- **改动面**：**13 行，全部只涉及 `castTypes`**（新增 13 / 改值 0）。1343 行**全字段**深比（`.jxai\tmp\cast4\diffrows.mjs`）：
  `变化行数 13 = 只有 castTypes 变的 13`，`type`/`types`/`name`/`branch` 0 行；`DATA_SKILL_BRANCH` 字节相同；`type` 九类分布逐项一致。
  文件 985,969 → 986,328 字节（**+359 = 10×29 + 3×23，正好 13 处插入的字节数**）。覆盖率 **426 → 439 / 1343 = 32.69%**。
- **为什么基线不动**（探针 `.jxai\tmp\cast4\impact.mjs`）：消费方 ①`onlyCastTypes`（全库 1 条 `lh_c1_skl`，`onlySkills` 空01~空06，
  与本次 13 条无交集）②武器 `defIgnore` 的 `onlyTypes`（6 处，都不涉及这 4 人）③事件触发 `_evTypes = 伤害类型 ∪ 施放类型`
  （只有 `空12~空16` 多「共鸣技能」、`卡提希娅 e11` 多「普攻」，**因此新增可触发的 buff = 0 条**）。4 个角色都不在预设两队。
- **测试**：新增 C224；C215（覆盖 439、`pending`→`FROZEN`、抽查 +7）、C216（覆盖 439、`PAIR` +4 对）、C219（`PEND`→`FROZEN`、覆盖 439、文案）。
  **反向自证**：给爱弥斯 `e21` 猜值 + 卡提希娅 `e11` 写 `["共鸣技能"]` + 删 陆·赫斯 `a31` → C215/C216/C219/C224 四条 FAIL，还原后 226 复绿。
- **口径提醒（下次别再问）**：引擎兜底 `castTypes = sd.castTypes || sdTypes` **仍是「按伤害类型」**，没改；
  19 条定完后「共鸣回路里没写 castTypes」的只剩这 6 条裁定留空的，兜底无实际影响。要改成「按分支强制」仍是另一次口径改动（34 号 §5.5 方案 B）。

**文档 / 备份**：`机制交流\41-施放类型批4报告.md`（19 条逐条值 + 留空理由 + 覆盖率 + 冻结做法 + 影响面探针 + 反向自证原文）、
`39` 号 §4.1 标「✅ 已裁定」+ 新增 §4.2、`10` 号（§一/§三/§五 + 新增 §八）、`23` 号 §13 新增 + §11 待办 1 标结清、
`术语约定.md` §2.2（426→439、待裁定清零）、`27-覆盖矩阵.md` 重跑、`AGENTS.md`（进度表 + v372 段）、`WORKLOG.md`；
备份 `_backup\v372-施放类型批4\pre\`（改前 `角色-技能.js` + `test-engine.mjs` + `鸣潮伤害模拟器.html`）。

### 一.dz 2026-11-15 · v373 角色基准测试体系：骨架 + 三样板落地（**引擎/data/基线一字未改**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 448 ｜ castTypes 439
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v372 完全一致，一位没动）
测试 226 项全绿（本轮**没有新增 test-engine 项**，基准是独立脚本）
基准套件：node _scripts\baseline-run.mjs → 53/53 通过、脚本内 200 ms
```

**做了什么**（用户 2026-11-15 批准的「A 步」，设计见 33 号 §落地状态、报告见 42 号）：
- 新增目录 `_scripts\baseline\`（**故意不进 `data\`**：不触发产品写回逻辑、不进 `DATA_FILES`、不进存档）：
  `core.mjs`（公共内核）/ `baseline-gen.mjs`（生成·重锁，路径在 `_scripts\`）/ `baseline-run.mjs`（**主入口**，只读跑）
  + `cards\<角色>.json`（面板/单技能/对比/注入/exempt）+ `rotations\*.json` + `manifest.json`（git/htmlSha/CRIT_MODE/隔离协议/文件 sha256）
  + `report\latest.json` 与 `report\manual-checklist.md`（每次跑自动重写）。
- 三类卡：**面板卡**（官方套装+官方主词条+官方专武+抄赞妮副词条，标 `source` 与 5 槽原文）、
  **单技能卡**（链 0~6 全扫，断言 0/1/3/6，存 `dmg/hits/每命中行`）、**输出轴卡**（3~4 步 + 逐命中行）；
  另有**对比卡**（吃/不吃、自身前后）与**注入卡**（单乘区，比值=公式推导）。
- `verified` 三态：`pending`（机器生成，37 条）/ `verified`（公式核过，15 条注入卡）/ `exempt`（不适用，1 条）。
  只有 `verified` 算权威；默认两态漂移都退出码 1，`--level=verified` 只看权威漂移。
- 三道锁：结构校验（字段/名字/0 值/链覆盖/两次跑逐位相同）｜**反向自证**（改坏 5 类卡各一处 → 5/5 抓到，每次跑自动跑）｜
  人工清单（53 条 / 37 条待核，自动生成）。
- **隔离协议（关键）**：每次跑先 restore 整表 `ECHO_CONFIG`，再**只给参演角色装面板、其余角色 `weaponName` 清空** ——
  `weaponResoBuffs()` 会给所有已注册角色发谐振（4 条 `team:true`），不隔离就会互污。实测三样板面板同时装上后 `plan_jin` 仍 1,190,900；
  两张预设方案镜像卡跑出 1,190,900 / 2,334,779，与 C5 常量逐位一致（33 号 §6.4 的 +44,698/+175,160 隐患被关掉）。

**三样板（各：面板 1 + 单技能 5 + 对比 4~5 + 注入 5 + 输出轴 1）**
- **清宵**（气动·主力输出）：面板 = 清邪荡煞之心 / 云琅 / 1★攻击%×2 / **3★攻击%×2（官方首选项「双攻击」）** / **4★暴击伤害**；
  轴 = z11→a9→r1→延1（链 0）= **302,945**；对比 = 给队友 `qing_lock`（deep+65% team）→ 赞妮 ×1.433333、4 链再叠 `qing_c4_atk` ×1.550527、
  不触发对照 ×1.000000、自身 r1→z11 ×1.274779。
- **锁暝**（导电·副C）：面板 = 衔梦照世之心 / 沉冥 / 3★导电增伤×2 / 4★暴击率；轴 = 变2→r01→a10→变4（链 3）= **418,445**；
  对比 = C3 链门 r01→a10（c0 ×1.000000 / c3 ×1.300000 / c6 ×1.300000）、延1 给队友（**心·导电** ×1.217930 / **赞妮·衍射 ×1.000000**，`elemType` 过滤护栏）。
- **赞妮**（衍射·主C）：面板 = 此间永驻之光 / 焰光裁定 / 3★衍射增伤×2 / 4★暴击率 —— **与项目手写配置逐位相同**；
  轴 = 变1→r01→z13→r11（链 6）= **520,543**；对比 = 吃队友光噪（菲比延1 ×2.074074）、**赞妮给队友的增伤**（4 链 `zan_atk` atk+20% → 菲比 ×1.084329，0 链 ×1.000000）、
  自身 r01→z13（c0 ×1.778421 / c6 ×3.167883）。

**三条必须记住的结论**
1. **「清宵官方套装不合理」是错的，错在数据源**：`_scripts\_appfeng-cache` 的 `official.echo` 给「隐世回光」（旧值/兜底），
   38 号抓的官方 WIKI 主流声骸是「清邪荡煞之心」，与项目手写一致 → **套装口径统一以 WIKI 优先**。
2. **4C 溢出规则（待用户拍板）**：取官方首选项；若暴击率合计 >100% 则取该行次选项（清宵首选项 105.9% → 用暴击伤害 83.9%）。
3. **统一抄赞妮副词条有类型偏置**（面板卡 `skillByType` 量化）：重击 **43.8%** / 普攻 12% / 共鸣技能 7.9% / 解放·变奏·延奏·声骸 0%
   → **跨角色比伤害前先看这个字段**。另：三样板 15 张单技能卡**全部链敏感**，「链不敏感」在本轮没有真样本（旧结论作废）。

**文档 / 备份**：`机制交流\42-基准体系骨架与样板报告.md`（文件清单与跑法 / 三样板卡量与来源 / 37 条待核清单 / 用时 / 一句话用法）、
`33-角色基准测试体系设计.md` 新增「✅ 落地状态」段（逐条标 ⚠ 修正）、`AGENTS.md`（进度表 + v373 段 + 跑法）、本文件；
备份 `_backup\v373-基准体系骨架\pre\`（改前的 AGENTS.md / MEMORY.md / 33 号）。

### 一.ea 2026-11-15 · v374 B4 收口：奥古斯塔/千咲/嘉贝莉娜/仇远/尤诺（**两条基线一位没动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 449（+5/−4）｜ castTypes 439 ｜ needFlag 91 → 88
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v373 完全一致，一位没动 —— 五人都不在预设两队）
测试 233 项全绿（v373 是 226，本批 +7：C225~C231）
角色基准 node _scripts\baseline-run.mjs → 127/127 通过（v373 是 53 张，本批 +74）
migrate-fingerprint 1240 行 0 差异（v373 是 1089，本批 +151）
schema H=0（S3 W63 / S4 W1）｜audit ⑥=0、⑦ 仅 qs_c6_heavy
```

**改了什么（按角色）**
- **嘉贝莉娜**：【余火】做成真实状态（队友/自己施放声骸技能 +8、上限 40、恶魔位格后不再获取、退出清零）→ C1（0.02/点爆伤≤80%）与
  C6（0.00875/点热熔加深≤35%）从 `needFlag` 手动门改成逐点动态；**补上原文里一直没有落点的「恶魔位格每点余火 +1.5%（≤60%）」**；
  【内燃烧】本体（攻击+20%/4s）与 C2（→90%）补齐；删掉 6 链热熔加深的两条同值重复（`ch__6_elemdeep_14` + `gbl_c6_deep`）；
  `角色-面板.js` 武器类型 迅刀 → **佩枪**（官方）。
- **千咲**：`qxState` 声明化（`DATA_STATES.千咲`，1 资源 / 2 规则）——**51 行 0 差异**。为此给解释器加了 4 个通用原语：
  `anyChr` 跨角色规则（`Mech.preAny/postAny`）、`target.effect`（走 `stackAdd` 语义）、`icd` 表达式、「`auto/stype/cast/code` 环境变量」。
  **踩坑**：第一版写 `phase:"after"` → 同一击 `defF` 差 1.9%（虚湮效应带 `defPerStack=0.02`）→ 必须 `phase:"pre"`（26 号 §4.4 D7）。
- **仇远**：C4 攻击 20% 去 needFlag（原文无条件）；【挑灯问剑】(600) →【竹照】(400)/【淋漓醉墨】(600) 做成真实状态；
  补上延1「下一位登场角色声骸技能伤害加深 50%/14s」（`cy_outro_skilldeep`，原来整条缺）；`q01`（穿林打叶）分支/施放类型
  「变奏技能/变奏」→ **共鸣技能**。
- **奥古斯塔**：C6【怒霆】从「所有重击倍率 +100%」（`ags_c6_lei`，错乘区）改成 z21/z31 各追加 2 段 100%（append，C229 守）；
  【以众愿为冕】导电 15%/层（基础 1 层 / C1 2 层 / C6 4 层 = 0.15/0.30/0.60）补齐；补延1「下一位全伤害加深 15%/14s」。
- **尤诺**：C3 的 `onlySkills` 4 → **10 条**（补 越限的弦引 r31 / 强化月弓 a21~a23 / 月弓闪避反击强化 s21 / e3）。

**全库级静默失效（本批最值得记的一条）**
`zone:"skill"/"skilldeep"/"vuln"` 的过滤拿 `b.type` 直接比 `sdTypes`，而技能类型叫「**声骸**」、数据里有人写「**声骸技能**」
→ **这类过滤永远不命中、不报错**。全库 3 条躺枪：**弗洛洛 C3（+80% 声骸技能加深）从来没生效**（实测 a31/a33 现在 ×1.800）、
仇远 C2（+30%）、仇远延1（+50%）。已按武器 `k` 的同口径归一（`typeOf()`），C231 锁住。
**纪律**：新机制落到 `type` 过滤上时，测试要写「注入后比值必须变」，不能只断言「条目存在」。

**需要拍板的 8 条**（43 号 §4）：千咲虚湮之线 18%（Q1）、千咲延1 的 +3 触发条件（Q2）、仇远 C3 后半两段状态（Q3）、
仇远两条固有 + 万钧一断爆伤（Q4）、五人专武进 `DEF_WN`（Q5）、尤诺C1/C3 月相流转窗口（Q6，等迁 ynState）、
嘉贝莉娜罪火/净炼火每点量（Q7，原文未给）、尤诺C3 的强化版算不算「月弓·普攻」（Q8）。

**基准卡**：五人各「面板 1 + 单技能 5 + 对比 2~4 + 注入 5 + 输出轴 1」= **74 张**，全部 `pending`（注入卡用 `--pending-all` 也标 pending；
旧的 15 张注入卡仍 verified，所以权威/待核口径没被稀释）。面板全部来自官方（WIKI 套装 + appfeng `official.weapon[0]`），
千咲/尤诺因暴击率溢出自动落 4C 次选项「暴击伤害」（`mainsChoice` 有记录）。
排查时发现并修掉一个**基准生成器自身的 bug**：注入卡的公式基数把「武器副词条」算进去，但注入跑的是 `installBare` 空面板 → 18 张卡报假漂移
（现在改成「在 installBare 之后取 wpOf」）。

---

### 一.eb 2026-11-15 · v375 B5 收口：夏空/卡提希娅/露帕/弗洛洛/卜灵（**两条基线一位没动**）

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 450 → 455（加 7 / 删 2）｜ castTypes 439
今折守 1,190,900 ｜ 赞菲光 2,334,779（与 v374 完全一致 —— 五人都不在预设两队）
测试 239 项全绿（v374 是 233，本批 +6：C232~C236 + C7b）
角色基准 node _scripts\baseline-run.mjs → 198/198 通过（v374 是 127 张，本批 +71）
migrate-fingerprint 1240 行 0 差异（本批不新增角色轴）｜schema H=0 ｜audit ⑥=0、⑦ 仅 qs_c6_heavy
```

**改了什么（按角色）**
- **卡提希娅**：C6「目标受到【芙露德莉斯】的伤害提升 40%」原来是**通用易伤**（她自己卡提希娅形态的 12 条技能也在吃）→ 改成 `onlySkills`
  精确到芙露德莉斯 16 条；C6 第二条「满层风蚀再附加 → 立即结算一次」做成**新原语 `zone:"effectSettle"`**（`settleWindowOf()`，不移除层数）；
  风蚀来源原来**一条都没有**（层数永远 0 → C6 空转）→ 按原文补 8 条（`a04 +1`／`e01 +2`／`a15/空22/z21/e31` 各 +2 且**新字段 `applyChainMin:3` 只在 3 链起**／`r1` 补到上限／`变01 +2`）；
  走的是**技能静态字段**（心的电磁/绯雪的霜渐同一通路），因此**不需要**给她开 `DATA_STATES`；C2「层数上限 +3」补 `chain:2`（原来 0 链也给）。
- **弗洛洛**：3 条技能级 `resPerPoint`（82.55 / 上限 10，挂在普攻 a01~a03）迁进 `DATA_STATES.弗洛洛` —— 但**先回原文核过**：那句话写在【谱曲终末】(a11) 底下、
  上限原文是 **24**（10 是【八重奏】「进入战斗获得」）→ 宿主改成 a11、上限 24，八重奏「每层爆伤 +2.5%／溢出每层 +1%（≤100%）」补齐。
  **等价证据**：每层增量 82.55% 新旧逐位相同；0 层时 a01/a02/a03 的倍率一位不变（106.90/95.43/196.14）。
  另复核 B4 修的 `type:"声骸技能"` 归一没有回退（C3 的 a31/a33 仍 ×1.800），她 20 条技能的施放/伤害类型**没有新的同类问题**。
- **卜灵**：【电磁效应】来源按原文接通 —— 阵生成时立即 6 层（C5）、阵每 2 秒 +2 层、变奏【我名地上仙】+4（10s ICD）；
  **阵本体**每 2 秒 19.89% 导电伤害（`e21`）用「欠账式补齐」按事件时刻补段（尤诺苍白死光同一口径）→ v371 建的「满层溢出→电磁爆发→提升下一次触发」**第一次在她身上跑通**
  （实测 4130 → 17513，×4.24）；延1 全队加深 15%/30s 补上；删 `st_bl_c5`（手动 6 层）与 `bl_c6_skl`（三才合一 +25% 手动）两条**会双算**的条目。
  **另修**：`e11` 飞雷诀·归一的**伤害类型**原来是「共鸣技能」，原文逐字写「共鸣解放·飞雷诀·归一」→ 改对后她的套装【衔梦照世之心】5 件的「共鸣解放」触发**第一次亮**。
- **露帕**：【追猎】/【荣光】原来**完全没有落点** → 做成引擎动态状态（r01 开窗 35s；追猎攻击 +6%（每次变奏 +6%，≤+18%）＋热熔 +10%（热熔 3 名 +10%，C3 免条件）；
  荣光无视热熔抗性 3%×除自己外的热熔人数（≤9%，3 名再 +6%））；延1 两条 `forNext`（热熔 20% / 普攻 25%，14s）补齐。
- **夏空**：C1「施放**普攻**时攻击 +35%」原来写成 `skill:"a1"`（只有第一段触发）→ 改按「普攻」类型；C6 的 220% 追加触发点 **r01 → a4**（进入音律独奏）；
  补 3 条原文机制（延1 风蚀加深 100%/30s、音律独奏全队气动 24%、固有四拍重奏 +30%）。
- **五人专武全部补进 `DEF_WN`**（林间的咏叹调／不屈命定之冠／焰痕／幽冥的忘忧章／漪澜浮录）—— 此前**五人的专武白值/副词条/谐振全是 0**；
  `角色-面板.js` 里 夏空 迅刀 → **佩枪**、露帕 臂铠 → **长刃**。

**要记住的新原语（26 号 §4.5）**
- `zone:"effectSettle" + effect:<效应名>`：满层再附加 → 立即结算一次、**不移除层数**（与赞妮「附加即结算→清零转烈阳余烬」是两回事）。
- 技能字段 `applyChainMin: N`：这条技能的「附加效应」只在 N 链起才发生。
- 两条纪律：**D11** 技能级「附加效应」优先用技能静态字段，别为它新开状态机；**D12** 迁移前先回原文核「这条数值挂在哪、上限是多少」——
  照搬错的数据也算「等价」，但等于把错的东西迁过去（弗洛洛这次就是）。

**需要拍板的 6 条**（44 号 §7）：Q1 夏空音律独奏时长（原文未给，现 dur:999）／Q2 夏空 C2 窗口／**Q3 卡提希娅 30 条技能的倍率基准（攻击 or 生命上限 —— 原文通篇只给百分比，25 号 §7.2 的「差约 25 倍」就卡在这，唯一会大幅改数字的一条）**／
Q4 卡提希娅 C2 的「无条件一次性结算」要不要做／Q5 弗洛洛 乐声·定音·赫卡忒 216.42%／Q6 露帕的目标阶级与「3 名热熔算满」口径。

**基准卡**：五人各「面板 1 + 单技能 5 + 注入 5 + 输出轴 1」+ 对比 11 条 = **71 张**，全部 `pending`；总卡 **127 → 198 全绿**。
另重锁 3 张 `pending` 卡（`comp/仇远~弗洛洛/a33/*`：弗洛洛 a33 14965.096 → 16503.721，+10.28% = 余响 10 层带来的 +25% 爆伤；比值不变），`verified` 0 张受影响。

**顺带记的文档口径**：「4C 主词条若暴击率溢出（>100%）则改用暴击伤害」**用户 2026-11-15 已确认**，已写进 `机制交流\33-角色基准测试体系设计.md` §1.4 与 `42-基准体系骨架与样板报告.md`（42 号 §4 那条待拍板已标 ✅ 已拍板）。

---

### 一.ec 2026-11-16 · v376 B5 补丁批：44 号 §7 六条里落四条（Q1/Q2/Q3/Q4）、核两条（Q5/Q6）

> **开工登记**（纪律：重大改动先在本文件追加一条再动代码）。结论数字在收工时补齐；本条目以「拍板 → 落点」为主。

**用户 2026-11-16 拍板（44 号 §7）**
- **Q3 ✅ 落地**：卡提希娅 = **生命倍率角色** → 她的 30 条技能全部改按生命上限计算（`scale:"life"`）。
  基准口径：`Engine.Damage.hit` 的 `scale==="life"` 分支 = `(角色 life + 声骸固定生命) × (1 + 声骸生命% + hpPct)`，不吃攻击%（v361 前就对的口径）。
  实测倍率比 **×30.97**（标准面板：生命 42,514.56 ／ 攻击等效 1,373.10）；25 号 §7.2 记的「差约 25 倍」（31.00 → 775.17）是**空面板口径**（生命 15,229.6 ／ 攻击基准），两者量级一致。
- **Q1 ✅ 落地（只注明）**：夏空【音律独奏】= **常驻**（用户原话确认）→ 数据 `dur:999` 不动，加注明 + 冻结断言防误改。
- **Q2 ✅ 落地**：夏空 C2（歌者的三重华彩期间 气动 +40%）= **r01 开窗 → 到夏空下次登场为止**。
  引擎新原语 **`untilLeave:true`**（triggerBuffs 里认）：窗口归属角色一旦被「别的角色登场」打断即视为离场，等到她自己再次登场那一刻闭合。
  口径说明：轴行 `chr` 字段就是登场信息（引擎已有 `nextChrMap` 同一套口径），不新造事件模型。
- **Q4 ✅ 落地**：卡提希娅 C2「下一次直接造成伤害后 → 附加 3 层风蚀并立刻结算 1 次（不消耗层数）」→ 新原语 **`zone:"effectSettleOnce"`**（与 C6 的 `zone:"effectSettle"`「满层再附加才结算」严格分开，两条各记各的 `settleBy`）。
- **Q5 / Q6 ❌ 只核不落地**（用户未定）：弗洛洛 谱曲/定音/乐声/赫卡忒 216.42%/C1；露帕 目标阶级列 + 【荣光】9% 上限可达性。原文与选项清单见 45 号报告。

**要记住的两条**
- `zone:"effectSettle"` = 满层再附加才结算（C6）；`zone:"effectSettleOnce"` = 无条件一次（C2，由施放技能布防、下一次直接伤害时消费）。**别混用**。
- 卡提希娅的 `life` 在 `data\角色-面板.js` 的 `CHAR_DB`（14800），生命% 走声骸主/副词条 + `zone:"hpPct"`；`scale:"life"` 时**攻击% 与固定攻击一律不进**。

**收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 454 → 455（+1：kty_c2_settleOnce）｜ castTypes 439
今折守 1,190,900 ｜ 赞菲光 2,334,779（一位没动 —— 卡提希娅/夏空都不在预设两队）
测试 244 项全绿（v375 是 239，本批 +5：C237~C241，没有删改任何既有断言）
角色基准 node _scripts\baseline-run.mjs → 198/198 通过（6 个文件重锁，见下）
migrate-fingerprint 1240 行 0 差异 ｜ schema H=0（S3 W64→66，两条新 dur999 已知近似）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy
```

- **Q3 数字**：`scale:"life"` 30/30 条（`data\角色-技能.js`，+450 字节 = 30×15）；标准面板 生命基准 **44,837.76** = (14,800+4,560)×(1+119.6%+12%)，
  攻击基准 1,447.90 → **单段 ×30.967**（a01 90.914→**2,815.384**、e01 573.548→**17,761.305**、r1 1,675.285→**51,879.285**、输出轴 7,180→**222,354**）。
  25 号 §7.2 的「31.00 → 775.17 约 25 倍」是**那个探针面板**的比值（比值 = 生命基准÷攻击基准：空面板 ×20.44 / 默认配装 ×14.50 / 官方标准面板 ×30.967）→ 量级对上，**老账结清**。
- **Q2 数字**：夏空单技能卡链 2~6 失去 C2 的 +40%（z21 c2 48,239.86→42,424.326），整轴卡（链 0）不动。
- **副作用（已重锁并写进 manifest.oldValues）**：以卡提希娅为目标的对比卡随 Q3 变 —— 露帕 `hunt/hunt-c3` 比值 1.06001→**1.000000**（攻击% 对生命倍率角色零收益，两张卡从「吃」改成**护栏**）、
  卜灵 `outro` 1.209385→**1.125000**（套装「治疗→全队攻击+15%」同样失效），区间同步改到 1.10~1.13。
- **基准工具升级**：`baseline-gen.mjs` 新增「重锁旧值留痕」——`manifest.relock.reason` + `oldValues[]`（逐卡 path/from/to）+ `history`（最近 10 次）。
- **新教训（写进纪律）**：风蚀基础上限 3 层本身是项目假设（40 号 §6.2 官方未给），**别拿它去乘另一个假设** ——
  所以 C2 的「上限+3」这半保持 chain:2 常驻，只把「一次性结算」做成真窗口（45 号 §5.3）。

---

### 一.ed 2026-11-16 · v377 赫卡忒 216.42% 按原文接线 + 荣光封顶写法（**两条基线一位没动**）

> 用户 2026-11-16：「弗洛洛赫卡忒可以做」「荣光封顶写法改一改，数字一位不许变」。报告 `机制交流\46-赫卡忒与荣光封顶报告.md`。

**① 弗洛洛 C6【重世幻象·赫卡忒】216.42% —— 从「按 r1 触发近似」改成原文**
- **原文逐字**（`_scripts\_appfeng-cache\1608.json` mingzuo C6「深夜，走出安息与终结」）：
  「施放亡与死的乐章、永不消逝的梦呓期间，将召唤赫卡忒施放 1 次重世幻象·赫卡忒，造成弗洛洛攻击 216.42% 的湮灭伤害，
  命中目标时获得 8 层余响。本次伤害为声骸技能伤害。」
- **这段回答的 5 个问题**：一次**追加伤害**（每次施放各 1 次）｜基准 = **弗洛洛攻击 216.42%**｜伤害属性 = **湮灭**、技能类型 = **声骸技能**｜
  **暴击与否、CD、每场次数上限原文都没写** → 按普通伤害处理（可暴击），不设闸门（两次施放 = 两次追加）。
- **落点**：`data\机制-状态.js` → `DATA_STATES.弗洛洛.rules` 新增 3 条（`when.skills:["a21","e11"]`、`chainMin:6`）：
  `append:{skill:"a31", times:1, mult:216.42}` ＋ 溢出层 `gain:{over:"res.ys + 8 - 24"}`（`if:"res.ys + 8 > 24"`）＋ 余响 `gain:{ys:"min(8, 24 - res.ys)"}`。
  `a31` 只为借「声骸技能」这个**技能类型**（`type:"声骸"`），倍率被 `append.mult` 覆盖；**不吃 mu_26**（原文那条只给「强化攻击·赫卡忒」a33/a34/a35）。
  引擎里原来那行 `if (_chE>=6 && _cnE==="弗洛洛" && ev.skill==="r1") _mkE("r1", 216.42, …)` **已删除**（不双算）。
- **固定轴前后**（链 6：a21 → e11 → r1 → a11）：**210,690.856890 → 337,386.472190（+126,695.6153，+60.13%）**；
  链 0 / 链 5 **一位未变**。差额：赫卡忒两行 14,591.020485 + 15,225.003447（旧只有 1 行 8,106.122492，且是共鸣解放条）｜
  a11 +102,038.075574（2599.905 → 4622.38，余响 10→24 层）｜e11 +1,546.961943｜r1 +1,400.676343。
- **不双算**：C6 四段各归各 —— 强化攻击·赫卡忒 +24% → `mu_26`（a33/a34/a35）；重世幻象 216.42% → 本轮新增声明；
  指挥状态非登场 +40% → `ch__6_vuln_25`；登场湮灭 +60% → `ch__6_elem_26`。**没有重复条目**。

**② 露帕【荣光】封顶写法（数字不变）**
- **写法**：`Math.min(0.09, 0.03 + 0.03 * _others) + (fireN >= 3 ? 0.06 : 0)`（旧：`0.03 + 0.03 * Math.min(3, _others) + …`）。
- **前后逐位相同**：3 人队 10 行命中全等（热熔 1/2/3 名 → 无视 **3%/6%/15%**）。差别只在「将来的 4 人队」：旧写法 n≥3 恒 12%（超上限），新写法恒封 9%。
- **原文原句（额外奖励到底是 6 还是 7）**（`_scripts\_appfeng-cache\1207.json` 固有【胜利为我呼嚎】·共鸣解放·荣光）：
  「施放共鸣解放荣光欢酣于火时，额外获得荣光效果，35秒内：队伍中的角色攻击时无视3%热熔抗性，并且队伍中每有一名除露帕外的热熔属性角色，
  无视热熔抗性效果增加3%，**上限为9%**，当队伍中的热熔属性角色达到3名时，无视热熔抗性的效果**额外增加6%**。」
  → **是 +6%，不是 +7%**（`1207.json` 全文没有「+7%」这种写法）。**数值一律没改**，等主对话确认。

**③ 只登记不做**：目标阶级（全局 `TARGET_CFG.tier`，追猎默认算怒涛/海啸）→ 23 号 §17 新增一条；露帕伤害 / 清宵心识锁定 / 露西傀儡标记三处将来会用到，**轴行为不动**。

**收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 455（本轮没加静态条目）｜ castTypes 439
今折守 1,190,900 ｜ 赞菲光 2,334,779（一位没动 —— 弗洛洛/露帕都不在预设两队）
测试 246 项全绿（v376 是 244，本批 +2：C242 赫卡忒 / C243 荣光封顶，没有删改任何既有断言）
角色基准 198/198 全绿（弗洛洛 case/r1 重锁，manifest.relock 记原因 + 旧值 61,056.601 → 41,671.193、hits 2 → 1）
migrate-fingerprint 1240 行 0 差异 ｜ schema H=0（S3 W66 / S4 W1，与 v376 同）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy
27 号覆盖矩阵已重跑（机制-状态.js 指纹 72,291 → 75,129 字节 = +2,838 = 3 条规则的体量）
```

- **反向自证**：① 触发技能改成 `["a21","e11","r1"]` → C242 FAIL（r1 又追加了）② 荣光改回 `min(3, _others)` → C243 FAIL（旧写法残留被抓住）
  ③ 216.42 → 200 且余响 8 → 4 → C242 FAIL（倍率与余响都对不上）。三轮都还原、哈希回到原位、246 项复绿。
- **基准卡的一处覆盖缺口（登记）**：单技能卡走 `Engine.Damage.hit`（不含 `runSimulation` 的追加命中），弗洛洛输出轴卡又是**链 0** →
  这条 6 链追加只有 **C242** 在守，基准卡没覆盖。将来要覆盖，得给 `baseline-gen.mjs` 加「多链输出轴卡」。

---

### 一.ee 2026-11-16 · v378 B6 收口：珂莱塔/洛可可/菲比/布兰特/坎特蕾拉/赞妮 + 基准体系「多链输出轴卡」（**两条基线一位没动**）

**① 赞妮【焰光】`zf` 全量声明化（本批最重的一处）**
- 从引擎内联搬到 `DATA_STATES.赞妮`（12 条规则 / 5 资源：焰光 / 焰光上限 / 灼焰结束时刻 / 灼焰内累计消耗 / 6 链已回满标记）。
- **上限是状态量**：新增 `res.<id>.max` 写**表达式**的能力 → `max: "t <= res.blazeUntil ? 150 : 100"`（未灼焰 100 / 灼焰 150）。既有声明全是数字，`_max` 只对字符串求值 → 行为不变。
- **两个时机必须分开**（26 号 §4.7-D16）：「附加即结算」走 `effectConvert` + `on:"effectAdd"`；「命中内读实时资源」走新原语 **`phase:"beforeHit"`**。
  第一版把重斩/C3 写成 `pre` → `Mech.pre` 跑在 nowActive 构建**之后**（5482 vs 5374），写进 buffMap 这一击吃不到 → 实测少 40 点焰光的倍率，改 `beforeHit` 才对上。
- 卡口从「`zf` 非空」改成「本效应有没有**声明式转换器**」→ 旧内联与 `effectConvert` **二选一，不双算**。
- **别混用 `effectSettle`**：赞妮是 `clearsOnMax` 式「附加即结算 → 烈阳余烬」，卡提希娅 C6 才是 `effectSettle` 窗口乘区；两者都「结算+清层」，混用必双算。
- 等价：`migrate-fingerprint` **4 链 × 22 行 0 差异**（1,310,559.70 / 1,556,005.06 / 1,702,184.89 / 3,959,214.33）；测试 **C244** 两态对拍（10 行轴，hits+合计+结算明细+焰光投影全等）＋反向自证（C3 清零 → 终绝那刀变）。

**② 菲比 `feiState` 声明化（预设队成员）**
- `DATA_STATES.菲比` 13 条规则：祈愿/福音/圣祷赦罪/显明告解/星辉扣福音/解放倍率/C1 光噪补上限/C3 星辉倍率/光噪附加。
- 附加效应走声明 `on:"effects"`，**拼接位置与旧 `list.push` 同位** → 附加顺序不变。
- 等价：4 链 **22/22/22/24 行 0 差异**（240,497.81 / 336,942.16 / 481,216.27 / 654,236.92）；**C245** 两态对拍 + 删「告解 r1 +90%」反向自证 10 行。
- `cjyd_p2/p5b`、`fei_res`、`fei_deep`、`fei_c2_deep` 一条没动（静态 BUFFS 不在声明化范围）。

**③ 洛可可：C1 的结论要改** —— 原文 C1 全条**没有伤害数值**（回 100 点想象力 / 回 10 点协奏能量 / 免疫打断），所以「BUFFS 无条目」**原本就是正确状态**，此前判「C1 缺」是判级错误。现登记 `lok_c1_interrupt`（`zone:"utility"` + `state:"interrupt"`），**不能写 `onlySkills`**（引擎在过滤前就收 utility state）。
同批：C6 的无视 60% 防御**补 `onlySkills`**（原来 12 秒内所有直伤都吃）、C5 两条触发词 `s1`→`r1`（`dur:999` 常驻，**数字不变**）、专武 `万物持存的注释` → **悲喜剧**（白值 875 → 963）。

**④ 四人专武补齐**（`DEF_WN` 按 appfeng `official.weapon[0]`）：珂莱塔 **死与舞**（462→962）、布兰特 **不灭航路**（375→787）、坎特蕾拉 **海的呢喃**（400→900）、洛可可 **悲喜剧**（875→963）。四人都不在预设两队 → **两条基线一位没动**。

**⑤ 基准体系新增「多链输出轴卡」**（补 v377 §5.2 的缺口）
- `baseline-gen.mjs` 角色定义支持 `rotation.chains = [0,1,3,6]`：同一套轴按每条链各出一张 `rotation/<角色>@c<链>.json`（带 `multiChain:true`）；不写 `chains` 的老角色**行为完全不变**。
- 卡数 **198 → 293（+95）**：面板 13→18、单技能 65→90、对比 39→58、注入 65→85、**输出轴 15→41（其中多链轴 28 张）**。新卡一律 `verified:"pending"`，`relock` 段为空（**没有任何 verified 卡被重锁**）。
- **弗洛洛的赫卡忒 216.42% 从此有卡守**：轴里加 `a21`/`e11` 两个触发点 → `@c3` 7 行、`@c6` **9 行**（a21 后与 e11 后各多一行 `a31`，34,893.735 / 38,472.151），累计 1,020,635 > 396,653。测试 **C246** 钉住（a31 行数 C6=2 / C3=0）。

**⑥ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 456（本批 +1 = 洛可可 C1 的 utility）
今折守 1,190,900 ｜ 赞菲光 2,334,779（一位没动）
测试 250 项全绿（246 → +4：C244 赞妮 / C245 菲比 / C246 多链轴卡 / C247 链号口径）
角色基准 293/293 全绿（198 → +95）｜migrate-fingerprint 1418 行 0 差异（1240 + 178 = 赞妮 88 + 菲比 90）
schema H=0（S3 W66 / S4 W1，与 v377 同）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy
```

- **待拍板 23 条**（47 号报告 §7）：菲比上限 120/60 与 C1 链门、珂莱塔两条固有【揭幕者】【解离】没接、布兰特 C1 整条缺、坎特蕾拉 C5 召唤数 +5、洛可可 C5「重击 +80%」歧义、全库 `hits` 字段漏拷（补了会动基线）……
- 三份只读审计（`.jxai\tmp\b6\audit-*.md`）里的 **31 + 17 条偏差**已全部进 47 号 §7，下一批（B7）逐条销账。

---

### 一.ef 2026-11-16 · v379 B6 补丁批：47 号 §7「原文数值齐全」四项落地 + 菲比上限/全库 hits 只出预测（**两条基线一位没动**）

> 报告 `机制交流\48-B6补丁批报告.md`｜备份 `_backup\v379-B6补丁批\pre\`｜四人（珂莱塔/布兰特/坎特蕾拉/洛可可）都不在预设两队。

**① 珂莱塔：两条此前全库 0 条目的固有按原文接上 + C4 改队伍向**
- 【揭幕者】`kl_pass_mult`：`zone:"mult" 0.80 onlySkills:["e21","e31","e22"]`（新浪潮时代/死兆/致死以终）。灵萃体系未建模 → **爆发期常驻近似**（她的循环里放共鸣解放时灵萃本来就是满的）。
- 【解离】`kl_jl_def`：`zone:"def" 0.18`，自身。解离由她 4 条技能施加（变1/e11/e31/z21）→ 常驻近似。
- C4 `kl_c4_skl`：`skill:"z01"` → `skills:["z01","z11","z21"]`，**删掉 `onlySkills`**（原文「队伍中的角色」）。实测队友菲比 e01 **4,703.426 → 5,298.194**（改前 0 收益）；她自己 e11 也从「不吃」变成 +13.7%。
- 单技能：e21 8,614.768→**15,506.582**、e31 5,169.16→**9,304.488**、e22 13,783.5→**24,810.3**（各 ×1.8）；解离让 e31 再 ×1.1014（忽视 18% 防御 ≈ +10.14%）。

**② 布兰特：C1 整条补齐 + C2 补 a11 + 护盾时长按原文；C4 判定「不能补」**
- C1 `blt_c1_dmg`：原文「变奏为我！后**或**每次空中攻击空翻 → 造成伤害 +20%、5 秒、**可叠 3 层**」→ `zone:"dmg"`、触发 `变1/空3/空7/空9`、`dur:5`、**满层近似 0.60**（引擎没有「自己身上的层数」原语）。窗内空1 1,773.294→2,289.787，**5 秒窗外一位不变**。
- C2 `blt_c2_crit` 的 `onlySkills` 补 **a11**（原文「施放空中攻击**和火焰归亡曲**时暴击提升 30%」）：a11 27,260.604→**34,110.979**。
- `SHIELD_GRANT["布兰特"].a11` 持续时间 **15 → 30 秒**（原文 skillInfo），影响 `requires:"shield"` 的队友条目窗口。
- **C4 不能补**：护盾量 +20% 与「每 1% 共鸣效率回复 6.60 生命」都不进伤害，引擎也没有护盾量/治疗量乘区（`shieldState.amount` 只存不读）→ 不造假条目。

**③ 坎特蕾拉 C5 召唤数 +5 落地**
- `expandAuto()` 的 `times` 加 `+ ((chrCN(ev.chr)==="坎特蕾拉" && chain>=5) ? 5 : 0)`（与折枝 2 链 +6 同一处写法）；删掉只占位的 `st_ktrl_c5`。
- 实测 a41 开窗后：链 0~4 = **21 只**、链 5/6 = **26 只**（+1,314.878 = 单只 262.975 × 5）。
- **顺带让 C5 有卡守**：原来 5 行输出轴排不满 21 只 → 把 25 秒弥漫窗口铺开，`rotation/坎特蕾拉@c6` 比 `@c3` 多 5 只（56 vs 51 命中）。

**④ 洛可可 C5「重击伤害 +80%」的指代按口径定死**（47 号 Q6-18 销账）
- 判据：`术语约定.md` §6.15「**重击伤害 = 伤害类型 `type:"重击"`**」＋ 她自己的技能文案三次明写「此次伤害为重击伤害」（幻想照进现实 z11~z13 / 构筑现实 a32 / 即兴喜剧开场 r1）＋ 常态攻击·重击 z01。
- 改法：`lok_c5_z` 去掉 `skill:"r1"` 触发（改常驻倍率）→ `onlySkills:["z01","z11","z12","z13","r1","a32"]`。z01/z11/z12/z13 各 ×1.8；**r1 ×1.6667（前半 +20% 与后半 +80% 都吃）**；共鸣技能 e1 不变。
- ★ 唯一争议子项：r1 是否该同时吃两半 —— 若要互斥，把 `"r1"` 从 onlySkills 删掉即可（一行）。

**⑤【只做预测·未改数据】菲比【祈愿】120 /【福音】60（探针实算）**

| 方案 | 赞菲光 | Δ |
|---|---:|---:|
| 现状 | 2,334,779 | — |
| **只改两个上限**（qy 120 / fy 60） | **2,334,779** | **0** |
| ＋门槛与缺省「满」跟随上限 | **2,334,779** | **0** |
| ＋福音来源按原文（删 r1+30、加 z11/e11+60） | **2,353,771** | **+18,991.938** |

- 「只改上限 = 0」的三条原因：轴行缺省 `qy` 写死 100（不读 max）、两条进门规则是字面量 `res.qy >= 100`、福音单次 30 ≤ 新上限 60。
- **归因**：赞妮 z13 第 4 刀 189,722.700→**202,377.155**（+12,654.455，焰光实耗 35→40）+ 光噪效应结算 28,249.631→**34,587.114**（22→23 次，+6,337.483）；合计 18,991.937，其余 66 行命中一位不变。
- **耦合链（重要）**：改福音 → 菲比 0.18s 的 e11 从「进不了告解」变成「进告解」→ 12.93s 的 z21 附 **5 层光噪** → 赞妮烈阳余烬转化 11→16 层 → 焰光 75→100 → 末刀吃满 40 点。**菲比自己的伤害一行没变**。

**⑥【只做预测·未改数据】全库 `SKILLS[].hits` 漏拷的影响面（探针实算）**
- `hits` 只有三个消费点：偏谐值累积（全角色）、莫宁 `jingGain/xiangGain × max(1,segs)`、声明表达式里的 `segs`。**逐段伤害不受影响**（伤害按 `sd.mult` 总额算）。
- 结构面：1,343 技能里 **736 条多段**（54.8%）、段数总和 **3,765**（平均 2.80）。
- 两条预设轴：段数 40→**96**（今折守，×2.40）、67→**146**（赞菲光，×2.18）；**但 KPI 改前后都是 1,190,900 / 2,334,779（0 变化）**、处决次数 35→35（槽在第一个 `谐1` 行前就已满），只有槽末值 80→100。
- 真会变的是**莫宁**：合成固定轴 37,497 → **108,785（+190%）**（资源循环加速 ×3.5，位势/反演从「放不出」变「能放」）。
- 真要补：`loadSkillsFor()` 拷 `hits` ＋ **同时**重标 `HARM_GAUGE.gain`（3.2 → 约 1.3~1.5，按轴标定）＋ 反向自证（再删 `hits` 必须回到 1,190,900 / 2,334,779）。

**⑦ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 458（v378 456 + 新增 3 − 删 1）
今折守 1,190,900 ｜ 赞菲光 2,334,779（一位没动）
测试 255 项全绿（250 → +5：C248 珂莱塔固有 / C249 C4队伍向 / C250 布兰特 / C251 坎特蕾拉C5 / C252 洛可可C5）
角色基准 293/293 全绿（重锁 10 张，manifest 记原因+旧值）｜migrate-fingerprint 1418 行 0 差异（未倒退）
schema H=0（S3 W65 / S4 W1）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy
```

- 反向自证：一次性破坏 5 处（揭幕者 0.80→0.70、C4 加回 onlySkills、C2 去掉 a11、去掉 expandAuto 的坎特蕾拉 +5、洛可可 C5 改回只锁 z01）→ **5 条 FAIL 全报**，还原后 255 全绿。
- 基准卡定义改了 3 处（数据修正让原「对照」失去区分度）：珂莱塔 `comp/z21/selfSkill-c4` → **`comp/e11/selfSkill-c4`**（z21 本身是 C4 触发技能之一）；布兰特 `comp/a11/vs-air-c2`（比值 1）→ **`comp/a11/eat-c2`**（1.147）；坎特蕾拉输出轴铺开弥漫窗口。
- 仍未做（48 号 §7）：菲比上限与 Q6-3/4/7 同族口径、全库 hits、珂莱塔 C1 手动门与 `延2` 双算、布兰特 C1 层数口径与 C2 后半 440%、两人延奏、洛可可 `a32` 倍率与 r1 两半、坎特蕾拉专武抗性乘区与固有【毒】。

---

### 一.eg 2026-11-16 · v380 B7 收口：守岸人/釉瑚/椿/灯灯（**今折守 −4,052.642，删无据 `shou_edeep`**）

> 报告 `机制交流\49-B7收口报告.md`｜备份 `_backup\v380-B7收口\pre\`｜本批唯一动基线的原因：删掉守岸人「衍射加深15%（常驻）」。

**① `shou_edeep` 疑点结案：删**（24 号 §3、34 号都挂着的那条）
- 逐字核 `_appfeng-cache\1505.json`：16 条技能 + mingzuo C1~C6 + 3 条固有里**没有「衍射加深」**；唯一「加深」是延奏 **双联合相**「队伍中的角色**全伤害**加深15%」→ 已由 `shou_deep`（`zone:"deep"`, `team:true`）实现。
- 该条同时犯了三件事：无原文依据 / 双算 / 属性写错（`elemdeep` 又没写 `elemType` → 引擎按全属性）。
- **删（不改 zone、不保留）**：改 `deep` 会与 `shou_deep` 撞成 30%；保留等于白送她 15%。
- 实测：今折守 **1,190,900 → 1,186,847（−4,052.642）**；61 行命中里只有守岸人 **8 行**变——
  延1 **前** 6 行（a1/a2/a3/z1/q/r1）只吃这条常驻 → 加深 1.15→1.00（÷1.15）；
  延1 **后** 2 行（e01/e41）是 `shou_deep` 0.15 + 本条 0.15 → 1.30→1.15（÷1.1304）。8 行相加 **−4,052.642 与总差逐位相同**。赞菲光 0 行。

**② 守岸人：C6 挂错技能改正 + 固有登记**
- C6 原文写「变奏技能**洞悉**倍率+42%；施放**洞悉**时爆伤+500%」，条目一直挂 `e41`（启迪）→ 改挂 **`r1`（洞悉）**。只 chain≥6 生效（预设队 chain=0）→ 基线 0；实测洞悉 ×3.778。
- 固有【死生流溢】→ `st_shou_pass1`（utility「无」）；【自我引力】ER+10% 不进伤害（星域双暴现按上限取值，见 49 号 §6 P1）。

**③ 釉瑚：补 2 条固有 + C6 去手动门 + 专武**
- 固有【珠玑】冷凝+15%/14s → `yh_t_elem`（**此前全库 0 条**，她直伤一直少算）；【片玉】治疗 → `st_yh_pass1`「无」。
- C6「千秋一枕」：触发从 `needFlag` 手动门改成 **`e02~e05`（奇珍赏四式）**，值取**满 4 层 60%**（4×15% 全来自原文）/7 秒；逐层衰减见 P7。
- 核对结论：C2 + 诗中物组合**引擎 `yhState` 早已实现**（对偶 +70%/联珠 +175%/合说，`chain>=2` ×2，只给 e11）→ `st_yh_c2` 仅作记录、不双算。
- 专武 **擎渊怒涛** 补登记（此前 `wpOf` 拿不到 → 白值/副词条/谐振全 0）。

**④ 椿：修枝口径 + C3/C5 两半补齐**
- 固有【温床】「**重击修枝伤害视为普攻伤害**」→ `z1` 改 `type:普攻` + `castTypes:["重击"]`（与「灯灯 z01 红灯·重击→此次伤害为普攻伤害」同一写法）。普攻类加成（固有 15%/C4 25%/裁春）现在真的吃到，重击类不吃（C255 双向注入自证）。
- C3 补「芳华绽烬倍率+50%」（`chun_c3_mult`，onlySkills r1，实测 ×1.500）；C5 补「延奏缠绕倍率+68%」（`chun_c5_out`，延1 329→552.72，实测 ×1.680）。
- 仍未建：含苞状态酣梦基础 +50%（+蕾每层 5%≤50%）、C6 永生花后「提升至 250%」→ P4/P5。

**⑤ 灯灯：收窄 C3 + 补 2 固有 + C2 + 延奏 + 专武**
- **C3 收窄**（原文「**共鸣解放啾啾专送**造成的伤害提升30%」）：原条目**没有 onlySkills** → 她全部技能白吃 30% 加深（偏高）→ 收到 `r1`（实测 r1 ×1.300、a01 不变）。
- 固有【寻路】红灯模式导电+10%（`dd_t_elem`，用「红灯族 10 条技能」当作用域；a21 ×1.055、a01 不吃）；【奔赴】（`dd_t_atk`，a41/a51 后 5s）；C2 强化前扑/后撤无视 20% 防御（`dd_c2_def`）；C1 耐力回复 → `st_dd_c1`「无」。
- 延奏【护航】「下一位登场角色**共鸣技能**伤害加深38%/10s」→ `dd_out_deep`，**必须走 `zone:"skilldeep"` + `type:"共鸣技能"`**（`deep` 不吃类型过滤，会变成全伤加深）。
- 强光穿射段数（每 25 点光能 +1，最多 4 段）：试改 `mult 298.24/hits×4` 会被「段数自洽」判未知冲突（appfeng 倍率表就是单段 74.56）→ **已回退**，段数用轴行 `times`；要不要固化见 P6。
- 专武 **浩境粼光** 补登记。

**⑥ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 467（v379 458 + 新增 10 − 删 1）
今折守 1,186,847（−4,052.642）｜ 赞菲光 2,334,779（一位没动）
测试 260 项全绿（255 → +5：C253 守岸人 / C254 釉瑚 / C255 椿 / C256 灯灯 / C257 四人专武）
角色基准 360/360 全绿（293 → +67：4 人新卡 66 张全 pending + plan_jin 镜像重锁记旧值 1,190,900）
migrate-fingerprint 1418 行 0 差异（本批无新声明化 → 行数不增长是正确的）
schema H=0（S3 W65 / S4 W1）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy（⑤ 新增 2 行：椿 C3/C5，不同技能不同乘区，合法）
```

- 反向自证：一次性破坏 4 处（`shou_edeep` 塞回 / 灯灯 C3 去 onlySkills / 釉瑚 C6 变回手动门 / 椿 z1 类型改回）→ **C5、C53、C253、C254、C255、C256 六条 FAIL 全报**，还原后 260 复绿。
- 连带改了 3 处测试口径（都写了原因）：C176 待核名单清零（`shou_edeep` 结案）、**C53 尤诺 2 链的 deep 1.55/1.95 → 1.40/1.80**（它拿守岸人 e01 当被观测技能，原来那 0.15 就是 `shou_edeep`）、C216 类型分布（椿 z1：普攻 607→608、重击 190→189）；C215/C216/C219/C224 的 castTypes 覆盖 439→**440**。
- 四人的 9 条待拍板见 49 号 §6：**P1 星域双暴按 ER 换算 = 今折守 −56,226（只算武器）/ −48,653（含自我引力）**、**P2 `r1` 改攻击倍率 = −13,245**、P3 釉瑚延奏「协同攻击加深」无过滤、P4/P5 椿含苞酣梦、P6 灯灯强光穿射段数、P7 釉瑚霁青逐层、P8 星域三段递进、P9 三条「不进伤害」确认。
- **后续**：P1 / P2 已于 v381（2026-11-17）结案落地，见下一条 一.eh。

### 一.eh 2026-11-17 · v381 B7 补丁批：守岸人 P1 星域双暴按 ER / P2 洞悉生命倍率确认 / 倍率基准全库审计（**今折守 −48,652.774**）

> 报告 `机制交流\50-守岸人P1P2与倍率基准审计报告.md`｜台账 `机制交流\51-倍率基准台账.md`｜备份 `_backup\v381-P1P2-基准审计\pre\`

**① P1 星域双暴：按原文按共鸣效率换算（用户 2026-11-17 拍板「按原文」）**
- 原文逐字（`1505.json` skill[3] 共鸣解放·终末回环）：
  **深潜星域**「…附近队伍中所有角色暴击提升：**守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%**。」
  **解限星域**「…附近队伍中所有角色暴击伤害提升：**守岸人自身每0.1%共鸣效率计算为0.01%暴击伤害提升，上限25%**。」
  → 换算方向 = 恒正线性：暴击% = ER%×0.05、爆伤% = ER%×0.1；**两条各有上限**，ER=250% 同时打满。
- **「含/不含自我引力」定案 = 含**：深潜/解限只存在于星域期间，固有【自我引力】（「星域生效范围内守岸人共鸣效率+10%」）必然在生效 → ER = 100 基础 + 77.04 星序协响 + **10** = **187.04%**。
- 落地：`shou_crit`/`shou_cdm` 去掉写死的 0.125/0.25，改 `erConv:{per,gain,cap}`（`value:0` 占位）；引擎 `TL.triggerBuffs` 末尾**第二遍**按 `panelEROf()` 换算（必须等本轮 `zone:"er"` 条目全进 buffMap —— 自我引力与双暴由同一技能触发，顺序不定）；新增 `shou_pass_er`（`zone:"er"`，trigger r01/延1，30s）。
- **不写死上限**：`value = min(cap, ER%÷per×gain)/100`。实测 ER 187.04% → 暴击 **9.352%** / 爆伤 **18.704%**；ER 抬到 250% → 恰好 12.5/25；抬到 300% → 仍 12.5/25（C258 断言 + 反向自证）。将来实机 ER 再涨不用改代码。

**② 基线：今折守 1,186,847 → 1,138,195（−48,652.774）｜赞菲光 2,334,779 一位没动**
- 61 行命中里 **47 行变**，按角色分组：**今汐 18 行 −42,546.406** / **折枝 27 行 −5,805.843** / **守岸人 2 行 −300.524**（e01 855.429→818.932、e41 6,188.270→5,924.243）；**三组相加 = 总差逐位相同**（没有第三个乘区）。r1（t=4.8）之前 14 行与窗口外行未变。

**③ P2 守岸人 `r1`（洞悉）按生命倍率 = 用户确认（代码不动）**
- 用户 2026-11-17 两张截图：appfeng 技能详情「**洞悉伤害【生命】19.64%\*3**」（启迪伤害无标签=攻击）、库街区技能数据表「**9.88%\*3生命**」。与 data 逐位吻合（r1 mult 58.92 = 19.64×3、e41 226.50 = 45.30×5）→ 保留 `scale:"life"`，只把 23 号/49 号的「推断/待核」改「用户确认 + 截图证据」。

**④ 倍率基准全库审计 —— 用户怀疑成立**
- **根因**：appfeng `https://mc.appfeng.com/json/avatar/{id}.json` 的 `skill[].skillInfo[].unit` 就是「倍率基准」（页面上的【生命】【防御】【攻击】小标签）。**本地缓存 `_scripts\_appfeng-cache\*.json` 里 2119 条 skillInfo 的 `unit` 一条都没有** → 不是原始就丢，是**存缓存时整个字段没落盘**（`name`/`array` 都在）。
- 已补回 64 个缓存文件（只加 `unit`，写入前逐行校验 `name`+`array` 与原文件逐字符相同：**0 行差异**）。线上分布：空 1867 / 秒 202 / **生命 51** / **防御 29** / 攻击 27 / 共鸣效率 3 / 偏谐 7 / 点 4。
- **全库核对**（新脚本 `node _scripts\audit-scale-basis.mjs`，离线）：60 角色 1343 技能 = **atk 1290 / life 35 / def 18**；缓存「伤害类 + unit=生命/防御」55 行 → **51 行对上**、**4 行是渊武「雷厉风行」缺条目**（不是基准问题）、**矛盾 0 条**。
- **唯 1 条真漏标：莫宁 `r11`【临界协议】** 原按攻击 → 补 `scale:"def"`（依据 appfeng `unit:"防御"` + 同页治疗量也是防御 + 固有【有界】「回复莫宁150%防御的生命值」；与渊武 11 条同源同口径）→ 单技能 **15,538.232 → 16,628.828（+7.02%）**；不在预设队、基准体系无她的卡 → **两条基线一位没动**；C259 守。
- **登记不动**：渊武 4 条（雷厉风行普攻第三段 54.60% / 第五段 81.85% / 蹑风追雷 72.38% / 雷厉风行闪避反击 108.17%，都防御倍率但 data 整条技能缺）→ 走 `ww-mechanic-intake`；莉莉（3.8 新角色）3 条生命倍率，角色整体未接入。
- **库街区 WIKI 侧只能交叉验证**：技能数据表把基准写在数值后缀（`19.64%*3生命`），但**只有 5 个角色**这么写（守岸人/桃祈/渊武/白芷/穗穗 共 28 行），其余页面数值是裸的 → 全量来源只有 appfeng `unit`。

**⑤ 顺带修**：`_scripts\baseline-gen.mjs` 的 `engineInfo.testBaseline.plan_jin` 一直写着 v379 的 1,190,900（v380 漏同步）→ 1,138,195。

**⑥ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 468（467 + 新增 shou_pass_er）
今折守 1,138,195（−48,652.774）｜ 赞菲光 2,334,779（一位没动）
测试 262 项全绿（260 → +2：C258 星域双暴按 ER / C259 莫宁 r11 防御，两处反向自证都抓到）
角色基准 360/360 全绿（重锁 6 文件 8 张卡，manifest relock 记原因 + 旧值：
  comp/守岸人~菲比 e01 两臂 5,962.464→5,715.724、comp/守岸人/a1 470.720→450.011、
  rotation/守岸人@c0/@c1 25,100→24,098、@c3 25,777→24,745、@c6 74,177→70,687、plan_jin 1,186,847→1,138,195）
migrate-fingerprint 1418 行 0 差异｜schema H=0（S3 W65 / S4 W1）｜audit ⑥=0、⑦ 仅 qs_c6_heavy
audit-scale-basis 退出码 0（55 标记行 / 51 对上 / 4 已知缺口）
_appfeng-cache 64 文件 2119 行补 unit（name/array 0 行差异）
```

- 待确认 0 条「基准」；登记 1 条轴口径：预设轴「今折守」第 6 行写 `shou r1`（洞悉）但注记写「解放」，改成 `r01` 会 **−13,911**（1,138,195 → 1,124,284），属轴口径，未动。

---

### 一.ei 2026-11-17 · v382 B7 补丁批 2：守岸人星域三段递进 + 1 链 + 预设轴 r01（**今折守 −16,671.179**）

> 报告 `机制交流\52-守岸人星域三段与1链报告.md`｜备份 `_backup\v382-星域三段与1链\pre\`

**① 原文核清（`_scripts\_appfeng-cache\1505.json` skill[3] 共鸣解放·终末回环 + mingzuo[0]）**
- 三段：**浅析星域**「展开浅析星域，持续为处于星域生效范围内的附近队伍中登场角色回复生命值，每3秒可触发1次。」（无伤害加成）→ **深潜星域**「浅析星域**持续期间，当附近队伍中的角色使用变奏技能时**，将进入深潜星域。…全队**暴击**提升：守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%。」→ **解限星域**「深潜星域持续期间，当附近队伍中的角色使用变奏技能时，将进入解限星域。…全队**暴击伤害**提升：每0.1%共鸣效率→0.01%，上限25%。」＋「解限星域继承浅析星域和深潜星域的所有效果。」
- **升级条件**：原文只写「附近队伍中的角色使用变奏技能」→ **一次变奏进一段、共 2 次**；**不要求不同角色、无任何消耗**（用户「需要两次队伍变奏」✅ 与原文一致）。
- **持续时间**：`skillInfo`「**星域持续时间 30**」秒（20 级全程 30，不是成长项）→ **用户说的 30 秒 ✅ 与原文一致**；1 链 +10 秒 = 40 秒。
- **双暴口径**：两条是**不同乘区**（暴击 vs 暴击伤害），**各自有上限**，只有解限段才同时给满额 —— 深潜只给暴击、解限继承后才加爆伤（旧实现由 r01/延1 一步给满，是错的）。
- **1 链【不语者假想】**：「治疗和增益效果生效范围增加150%。·**持续时间增加10秒**。·**施放变奏技能洞悉后不再结束星域**。」→ 与星域**有关**，两条有落点（时长、洞悉不结束）；范围 +150% 不进伤害模型。旁证 `skill[4]` 故此证明·洞悉：「解限星域持续期间，守岸人的变奏技能启迪替换为变奏技能洞悉。**施放时对应星域状态结束**…同一个解限星域中仅可触发1次」。

**② 落地**
- 引擎（`鸣潮伤害模拟器.html` `runSimulation`）：`shouXY` 状态机 —— `r01` 展开浅析（`dur = 30 + (chain≥1?10:0)`）；任何角色用变奏技能（`type:"变奏"` 或 `castTypes` 含「变奏」）→ 段位 +1（封顶 3）；0 链在**解限段**施放洞悉（`r1`）→ 立即结束（1 链不结束）；浅析/深潜段的 r1 是启迪 → 按普通变奏递进、不结束；结果多返回 `starField:{stage,peak,start,until,chain,dur,opens,vars,endedBy}`。
- 数据（`data\增益-BUFFS.js`）：`shou_crit` = `starStage:2`、`shou_cdm` = `starStage:3`、`shou_pass_er`（自我引力 ER+10%）与 `shou_c2_atk`（2 链攻击+40%）= `starStage:1`；四条触发点 `skills:["r01","延1"]` → `skill:"r01"`（**星域只由共鸣解放展开**）。引擎每行贴窗口并算 `gated`，`nowActive` 过滤 gated。
- 预设轴：`DEFAULT_AXIS_JIN` 守岸人自己第 6 行（轴第 10 行、t=4.8s）`shou r1`（变奏·洞悉 58.92% 生命）→ **`shou r01`**（共鸣解放·终末回环），注记同步改。

**③ 基线：今折守 1,138,195 → 1,121,524（−16,671.179）｜赞菲光 2,334,779 一位没动**
- 逐命中行 5 行变：**守岸人 −14,177.621**（4.8s 洞悉 14,177.621→0）/ **今汐 −2,060.397**（6.4s 变1 13,026.258→12,237.956、7.0s e11 21,020.669→19,748.574，深潜段只吃暴击）/ **折枝 −433.161**（6.2s 墨鹤 2,411.555→2,104.606、7.2s 墨鹤 2,411.555→2,285.344）；**三组相加 = 总差逐位相同**。
- 拆两因：**轴行修正单独 −13,910.708**（洞悉 −14,177.621，但星域窗口从 4.8s 起 → 5.2s 折枝墨鹤 +266.913，与 50 号 §7 的预估 −13,911 吻合）、**三段递进单独 −2,760.470**（5.2 墨鹤 −266.913、6.2 墨鹤 −306.949、6.4 今汐变1 −788.302、7.0 今汐 e11 −1,272.095、7.2 墨鹤 −126.211）。

**④ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 468（条数不变，四条原地改语义）
今折守 1,121,524（−16,671.179）｜ 赞菲光 2,334,779（一位没动）
测试 266 项全绿（262 → +4：C260 三段递进 / C261 持续时间 30 秒+1链40秒 / C262 1链洞悉不结束星域 / C263 预设轴 r01）
角色基准 360/360 全绿（重锁 21 张角色卡 + plan_jin 镜像；manifest relock 记原因+旧值）
  关键旧值：rotation/守岸人@c0/@c1 24,098→23,846、@c3 24,745→24,451、@c6 70,687→70,392、
  comp/守岸人~菲比 e01 5,715.724→5,029.406、comp/守岸人/a1 450.011→394.051、plan_jin 1,138,195→1,121,524
migrate-fingerprint 1418 行 0 差异｜schema H=0（S3 W65 / S4 W1，与 v381 同）｜audit ⑥=0、⑦ 仅 qs_c6_heavy
audit-scale-basis 退出码 0｜audit-coverage 重生成 27 号（BUFFS 468 / 60 角色 / 1343 技能）
```

- C258 的旧断言「r01 / 延1 两个触发点同值」按原文改成「r01 有值、延1 不给双暴」（星域只由共鸣解放展开）。
- 登记不动：守岸人 1 链的「治疗和增益生效范围 +150%」不进伤害模型（`st_shou_c1` 只登记）；预设轴 27.8s 那行写的是 `e41`（启迪），若星域已在解限段，实机这一手应是 `r1`（洞悉）并结束星域 —— 轴尾无后续命中，暂不影响数字，未改。

---

### 一.ej 2026-11-17 · v383 B8 收口：折枝 / 相里要（1.2 段）—— 墨鹤 auto 声明化 + 三件套逐条对原文（**基线一位没动**）

> 报告 `机制交流\53-B8收口报告.md`｜备份 `_backup\v383-B8收口\pre\`
> 开工前实测：`baseline-run.mjs` **360/360 全绿**、`test-engine.mjs` **266 项全绿**、HEAD `09c1100`、基线 **今折守 1,121,524 ｜ 赞菲光 2,334,779**。

**① 原文（`_scripts\_appfeng-cache\1105.json` 折枝 / `1305.json` 相里要；专武从 `mc.appfeng.com/json/weapon/{id}.json` 现取 21050026 / 21040016）**
- 折枝 技能 18 条：`mult = Σhits` 全部自洽（a01 41.76×2 / a02 20.55×5 / 空1 24.95×5+104.78 / e01 98.42×3 / z11 83.01×3 / e11 神来之笔 298.22 / e21 极意 119.29×3 = 357.87 / a11 墨鹤 65.21 / 变1 86.16×3）；`r1 虚实境趣` **原文没有任何伤害数值** → mult 0；`延1 提白` 两条（冷凝加深 20% + 共鸣技能加深 25%，14 秒）。
- 折枝 墨鹤原文：「队伍中在场角色造成伤害时…造成伤害的接下来 3 秒内，每秒可召唤 1 只…**每秒最多 1 只，共 21 只**…持续 30 秒」→ 与 `auto:{interval:1,times:21,win:30,burst:3,summon:"a11"}` 逐项对得上。
- 相里要 技能 22 条：e21 万方法则 95.73×4+255.28 = 638.20、r1 思维矩阵 1466.06、r5 一相万殊 49.59×3+173.55×2 = 495.87、r6 知无定形 38.83×2+310.58 = 388.24（「此次伤害为共鸣解放伤害」+ 闪避反击动作 ⇒ type 共鸣解放 / cast 普攻，批 3 已补，**本批不改**）。

**② 落地（引擎 3 处 / 数据 17 条）**
- **墨鹤 `auto` 声明化**（B8 完成标志）：`expandAuto()` 里 `((chrCN(ev.chr)==="折枝" && chain>=2) ? 6 : 0)` 与坎特蕾拉 `? 5 : 0` 两条角色名分支删除 → 通用循环读 `sd.auto.timesAdd`；数据 `角色-技能.js` 折枝 `r1.auto.timesAdd=[{chain:2,add:6}]`、坎特蕾拉 `a41.auto.timesAdd=[{chain:5,add:5}]`。**21/27 只与排程逐位不变**（C264，含「清空 timesAdd → 退回 21 只」反向自证）。引擎内联角色分支 **25/83 → 24/82 处**。
- 折枝 4 处修正：**C1** 触发点 `e01`→**`e21`**（原文「施放共鸣技能极意·神来之笔时」）；**C3** 触发点由「只 e01」→ **按施放类型「共鸣技能」**；**C5** 旧条目挂在 `onlySkills:["r1"]`（r1 倍率 0）⇒ **从来没生效过** → 改挂墨鹤 `a11`（21 只里每 3 只 +1 只 ×140% ⇒ +9.8/21 = **+46.67%**，C266 反向自证：挂回 r1 → 5 链 = 4 链）；**C6** 旧条目触发挂 `e01` 且把 e01 ×2.2 → **删**，改引擎追加命中 `_mkE("e11", 357.864, "折枝6·白鹤(神来之笔120%)", 1)`（神来之笔 298.22%×120%，触发 e11/e21）。
- 折枝补 3 条**全库 0 条目**：`zhe_huihao_atk`（固有【挥毫】攻击 +6%×3 层，**触发只到 e11/e21**，不含以形写神）、`zhe_e21_pugong`（极意·神来之笔「普攻伤害加成 +18%/27s」，`zone:"skill"` type 普攻）、`zhe_yy_deep`（延奏【提白】冷凝加深 20%，`elemdeep` 冷凝）。
- 相里要：**C2** 触发点 `["e11","e21","r1"]` → **`["e01","e11","e21","r5","r1"]`**；**C3** `skill:"任意"`（常驻）→ **`skill:"r1"` + `dur:24` 窗口**，onlySkills 补 `e01`（23 号 P2 结清）；**C5/C6** 数值与落点核过、只改名字；补 `xly_ruizhi_elem`（固有【睿知】导电 +5%×4 层 = 满层 0.20，触发按施放类型「共鸣技能」）＋`st_xly_pass2`（【潜心】抗打断）；**专武【诸方玄枢】首次登记** `DEF_WN["相里要"]`（白值 587 / 暴击 24.3% / 全属性 +12% + 解放伤害 +48%/8s；谐振「共鸣技能延长 5 秒×3 次」未建模）。

**③ 基线：今折守 1,121,524 **一位没动** ｜ 赞菲光 2,334,779 **一位没动****
- 逐条对账（53 号 §3）：折枝本批改动全部落在**预设轴碰不到的分支** —— `timesAdd` 等价、C1/C3 是 chain≥1/≥3、C5 chain 5、C6 chain 6、【挥毫】与极意 18% 只到 e11/e21（轴里没有神来之笔/极意）、延奏 20% 要延1（轴里没有）。
- **口径对照（留下来防以后写错）**：【挥毫】若图省事写成 `skill:"共鸣技能"`（把以形写神 e01 也算上），今折守 **1,121,524 → 1,129,547（+8,023.564）**，**23 行全是折枝**（e01 五行各 +814.860、a01 各 +218.077、z01 +311.085、q +125.819、墨鹤 +179.967…），逐行相加 = 总差。正因为能量化，才确认原文只写了「神来之笔／极意·神来之笔」两个技能、把口子收回。

**④ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 468 → 474（+7 新 −1 删）
今折守 1,121,524（一位没动）｜ 赞菲光 2,334,779（一位没动）
测试 266 → 271 项全绿（C264 auto 声明化 / C265 折枝触发点 / C266 折枝 C5·C6 / C267 相里要 C1~C6+睿知 / C268 相里要专武；5 条都带反向自证）
角色基准 360 → 395/395 全绿（折枝 18 张 + 相里要 17 张，全 pending；无重锁）
  ★ 新卡能一眼看到链专属机制：rotation/折枝@c6 34 命中 321,903 vs @c3 32 命中 211,816（差 2 行 = C6 白鹤）；
    case/折枝/a11 链5 3,677.247 vs 链4 2,507.157（×1.4667 = C5）；rotation/相里要@c1 23 命中 vs @c0 17 命中（+6 行 = C1 衍构模体）；
    case/相里要/r1 链5 131,650.581（链4 65,825.291，×2.00 = C5）
migrate-fingerprint 1418 行 0 差异（本批无 DATA_STATES 迁移）｜schema H=0（S3 W65→W66 = xly_c3_mult 设计如此 / S4 W1）
audit ⑥=0、⑦ 仅 qs_c6_heavy、①3/③17/④4/⑤44 无新增｜audit-scale-basis 退出码 0｜audit-coverage 重生成 27 号
  27 号：折枝/相里要 **B → D**（缺口从「隐藏」变「明面」）、全库 A2/B21/C7/D30、人时 196.5 → 203.5
```

- 待拍板 8 条（Q1 相里要延奏链式 ×3 = 6,228.562→18,685.686｜Q2 衍构模体是否随 C6 放大 = 62,636.414→约 72,837｜Q3 折枝空2 类型（全库同类 9 条）｜Q4 C3「最多 5 次」是否叠层｜Q5 折枝 3 层满层近似｜Q6 琼枝冰绡「需 3 层 + 不在场」｜Q7 折枝三资源与极意门｜Q8 诸方玄枢白值 587 vs 587.5）见 53 号 §4。

---


### 一.ek 2026-11-17 · v384 B9 收口：今汐 / 长离（1.1 段）—— 凝神补接 + 同奏声明化（**今折守 1,121,524 → 1,134,156**，逐行归因）

> 报告 `机制交流\54-B9收口报告.md`｜备份 `_backup\v384-B9收口\pre\`
> 开工前实测：`baseline-run.mjs` **395/395 全绿**、`test-engine.mjs` **271 项全绿**、基线 **今折守 1,121,524 ｜ 赞菲光 2,334,779**。

**① 今汐（`_scripts\_appfeng-cache\1304.json`，9 技能 + C1~C6 + 3 固有；专武 21010026 时和岁稔 逐条对原文 = 数据本来就对）**
- **固有【凝神】「变奏技能蟠龙清辉伤害倍率提升50%」此前全库 0 条目**（`变1.mult` 一直是原文 Lv10 的 159.05，没把固有乘进去）→ 补 `jin_pass_ning`（`zone:"mult"` 0.5）⇒ 159.05 → **238.575（×1.5）**。
- **C5 挂错技能改正**：原文「共鸣解放**移岁诛邪**伤害倍率提升120%」→ 旧条目挂在 `e41`（惊龙破空·熠日 = 共鸣技能）上；改挂 `r1`（`zone:"mult" 1.2` ⇒ ×2.2），e41 不再误吃（C270 断言）。
- **C4 触发点补齐**：原文「施放共鸣解放移岁诛邪**或**共鸣技能惊龙破空时，附近队伍中所有角色**全属性伤害加成**提升20%/20s」→ 触发补 `r1`，乘区由 `dmg` 改 `elem + elemType:"ALL"`（加算池同一格 ⇒ 数字不变）。
- **C6 拆两半**：①惊龙破空（e41/e42）伤害倍率 +45% → `zone:"mult" 0.45`；②「消耗【韶光】时带来的倍率增加效果额外提升45%」→ **新引擎原语 `zone:"resBoost"`**（只放大 `resPerPoint×层数` 那一项，44.54 → 64.583/点）。
- **C2 登记 utility**：非战斗 >4 秒回 50 点韶光（不进伤害）→ 27 号 C2 由「缺」变「条」。
- **【韶光】核清、不改代码**：上限 50（`resMax`，填 60 会被夹到 50）、每点 **44.54%** = 原文 Lv10「每点【韶光】增加倍率」、单次至多 50 点 —— 三项都与原文一致；**获取侧（韶华共济 +1/协同 +2，同类属性每 3 秒 1 次；延奏【驭时】把间隔缩到 1 秒）未建模，走轴行手填**（量化见待拍板 Q2）。
- **同奏（duet）声明化 + 两处口径改正**（26 号台账「跨角色」行结清）：新增 `window.DATA_DUET`（`data\机制-状态.js`），引擎 `DUET` 由它生成（缺表回落内置同值）。**原文「同奏持续时间 5 秒」**（今汐 skillInfo；锁暝/心 desc 同）→ 旧实现把「每 25 秒只能获得一次」当成持续时间（hold = t+25）→ 现在**持有窗 5 秒、获取冷却按角色**（今汐 25 秒）；**响应同奏加门槛**（原文「队伍中的登场角色**拥有【同奏】时**…才响应」，旧实现只要切到可响应角色就叠层）。预设轴 0 影响（两次 e42 到下一次切人都 ≤5 秒）。

**② 长离（`1205.json`，10 技能 + C1~C6 + 3 固有；专武 `weapon/21020016.json` 赫奕流明）**
- **专武【赫奕流明】首次登记**：`DEF_WN` 里一直没有长离 → `wpOf()` 拿不到，白值/副词条/谐振全 0（27 号「专武=通」）。数据侧 `武器-数据.js` 本来对（迅刀 / 白值 587 / 暴伤 48.6% / 谐振【灼羽】攻击 +12% + 每层共鸣技能 +4%×14 层）→ 本批只补一行映射。实测焚身以火 5,360.307 → **13,947.872（×2.602）**（C273）。
- **C1 触发点补全**：原文「赫羽三相**或**焚身以火」= 心眼·劫 e1 ＋ 心眼·征 a11 ＋ 心眼·冲 a21 → onlySkills 由 `["e1","z21"]` 补成 `["e1","a11","a21","z21"]`。
- **C2 触发点改正**：原文「**获得【离火】时**暴击+25%/8s」，离火来源只有 征 a11 / 冲 a21 / 解放 r1 ⇒ e1（心眼·劫）**不给离火**，旧的 `["e1","a11","a21"]` → `["a11","a21","r1"]`。
- **补延奏【奇正相生】**（下一位登场角色热熔加深 20% ＋ 共鸣解放加深 25%/10 秒，`elemdeep`+`skilldeep`，`scope:"onfield"`）与**焰羽**（r1 后 10 秒内焚身以火攻击 +25%，只锁 z21）。
- 登记待拍板：离火资源（上限 4 / 消耗 4）未建模；固有【潜谋】、【散势】**原文未给持续时间** → 未接入。
- 热熔串味核过：长离延奏只按 `elemType:"热熔"` / `skilldeep:共鸣解放` 过滤 → 衍射的今汐 e11 在延奏后一位不变（C274）。

**③ 基线：今折守 1,121,524 → **1,134,156（+12,632.107）** ｜ 赞菲光 2,334,779 **一位没动****
- 唯一变动源 = 凝神（`变1` 倍率 ×1.5），61 行里**只有 2 行**变：
  6.4s 今汐变1 12,237.955806 → **18,356.933710**（+6,118.977904）｜20.6s 今汐变1 13,026.258018 → **19,539.387026**（+6,513.129008）
  → 相加 **+12,632.106912 = 总差逐位相同**（探针 `.jxai\tmp\b9\probe-plan.mjs`）。
- 其余全部 0：C4/C5/C6 是 chain 4/5/6（预设队 chain 0）、同奏 5 秒窗不改变两次喷的同奏归属、长离不在预设队。
- **两条量化口径（留下来防以后写错）**：
  ① 预设轴**只写了炳星 e42、没写熠日 e41**（同一次施放的两条伤害条）→ 若补 2 行 e41，今折守 **1,134,156 → 1,159,586（+25,430.326）**（探针 `.jxai\tmp\b9\probe5-e41.mjs`）；
  ② 韶光**手填 50 点 vs 按原文 3 秒 ICD 自动积累**：13.8s 只有约 **17 点**、26.2s 约 **13 点** → 若改成自动，今折守约 **801,963（−332,192，−29.3%）**（探针 `.jxai\tmp\b9\probe4c-shaoguang.mjs`）。

**④ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 474 → 480（+6 新 −1 删：jin_c6_skl → jin_c6_mult/jin_c6_res）
今折守 1,121,524 → 1,134,156（凝神）｜ 赞菲光 2,334,779（一位没动）
测试 271 → 277 项全绿（C269 凝神 / C270 C4·C5·C6 / C271 韶光 / C272 同奏声明化+5秒窗+25秒ICD+响应门槛 / C273 长离专武 / C274 长离 C1·C2+延奏+焰羽；3 处反向自证）
角色基准 395 → 432/432 全绿（今汐 19 张 + 长离 18 张，全 pending；plan_jin 镜像重锁 1,121,524 → 1,134,156）
  ★ 新卡能一眼看到本批新接的东西：comp/今汐/e42/韶光0-vs-50 比值 ×7.400；comp/今汐~折枝/a01/C4-r1 与 C4-e41 比值一致；
    rotation/今汐@c6 1,070,480 vs @c3 678,917；rotation/长离@c6 457,031 vs @c3 285,761；comp/长离~今汐/r1/延奏 ×1.25、/e11/ 比值 = 1（属性过滤不串味）
migrate-fingerprint 1418 行 0 差异（本批无 DATA_STATES 角色迁移；同奏是跨角色表 DATA_DUET，由 C272 守）
schema H=0（S3 W66→W69 = jin_pass_ning/jin_c6_mult/jin_c6_res 三条「dur999 却带触发技能」／S4 W1）
audit ⑥=0（resBoost 已进 zone 白名单）、⑦ 仅 qs_c6_heavy、⑤ 新增 1 条 jin|C6（两条不同乘区，非双算）
audit-scale-basis 退出码 0｜audit-coverage 重生成 27 号：今汐 B→D、长离 A→D、全库 A1/B20/C7/D32、人时 203.5 → 211.5
```

- 待拍板 6 条（Q1 预设轴缺 e41 = +25,430.326 ｜ Q2 韶光手填 50 vs 自动 = −332,192 ｜ Q3 长离【潜谋】原文未给时长 ｜ Q4 心/锁暝同奏获取冷却原文未给 ｜ Q5 离火资源 ｜ Q6 长离两条固有次数门）见 54 号 §7。

---

### 一.el 2026-11-17 · v385 B8 补丁批（Q1~Q8）：相里要延奏追击 / 衍构模体随动 / 折枝类型与专武 / 白值统一（**今折守 1,134,156 → 1,126,149**，逐行归因）

> 报告 `机制交流\55-B8补丁批报告.md`｜备份 `_backup\v385-B8补丁批\pre\`
> 开工前实测：`test-engine.mjs` **277 项全绿**、`baseline-run.mjs` **432/432**、HEAD `097dc94`、基线 **1,134,156 ｜ 2,334,779**。

**① Q1（做，新原语 `chase`）相里要 延奏【链式】= 跨角色追击**
- 原文（`_appfeng-cache\1305.json` skill[5]，官方 wiki 逐字一致）：「下一位登场角色**普攻**命中目标时，相里要将攻击目标，造成相里要 **237.63%** 攻击的导电伤害，持续 **8 秒**，每 **2 秒**可触发 1 次，最多可触发 **3 次**。」
- 口径：窗口起点 = **施放延1 的时刻**；ICD = 两次触发间隔 ≥2s；触发者**只认「下一位登场角色」**（`nextChrMap`）；触发动作按**施放类型普攻**（神来之笔那种「共鸣技能施放/普攻伤害」不算、`ev.auto` 不算）；**伤害算在相里要头上**（他的白值/增伤/双暴），C5「链式 +222%」沿同一条技能条 → 追击自动 ×3.22；**延奏自身无伤害** → 数据 `延1.mult` 237.63 → **0**、`hits [0]`、单技能卡标 `expectZero`。
- 实现：数据声明 `延1.chase = {mult:237.63, win:8, icd:2, max:3, cast:"普攻", why:原文}`；引擎 `runSimulation` 开窗 + 命中回调（只**读**别人的时间与施放类型，不改别人的 buff/状态；追加命中记在相里要名下 `chainHit.tag="相里要延奏·链式追击"`）。
- 固定轴对比：延1 自身 6,228.562 → **0**；「延1@1s + 队友普攻@1.5/3.6/5.7」延1 累计 6,228.562 → **18,685.686（×3）**，链 5 20,055.970 → **60,167.910**。C275（8 秒窗 / 2 秒 ICD / 3 次上限 / 只认普攻施放 / 反向自证 / C5 跟着追击）。

**② Q2（做，新原语 `opts.overrideIsBase`）C1 的 6 段衍构模体随 C6 的 +76% 放大**
- 原文 C1「伤害倍率为共鸣技能**万方法则**的 **8%**」＋ C6「万方法则倍率提升 **76%**」；appfeng 与**官方 wiki 同文、无反面说明** → 按「随动」实现（与用户 2026-11-17 判断一致；不是「原文未明确」，而是原文就是「倍率为该技能的 8%」）。
- 写法：基础倍率 = 638.2 × 8% = 51.056，再靠 `overrideIsBase` 吃同一条技能的倍率乘区 → 链 0~5 仍是 51.056（**逐位不变**）、链 6 = 51.056×1.76 = **89.8586**。
- 对比：`case/相里要/e21` 链 6 **62,636.414 → 72,837.201**（与 53 号 §4 Q2 预测 72,837.2 **逐位一致**）；`comp/e21/afterR1` ×1.40 → **×1.63**（C3 也落到 6 段上，区间改 [1.58,1.68]）；`rotation/相里要@c6` 399,875 → 395,281。C276。

**③ Q3（做）伤害类型按原文分支改正 + 全库同类回扫**
- 改 3 条为 `type:共鸣技能`：**折枝 空2**（以形写神·空中短按，官方 wiki 同页三行 98.42%\*3 且**无**「视为普攻伤害」）、**漂泊者-导电 e01**（雷引·云隙索；「此次伤害为普攻伤害」那句只属于普攻·克敌）、**布兰特 e1**（起锚！；同页写「此次伤害为普攻伤害」的是**空中下落攻击** e2）。
- 全库「分支=共鸣技能 ∧ 伤害类型=普攻」共 **23 条**（53 号写的 9 条是 34 号 §4.4 的另一个口径）：改 3 条、**保持普攻 20 条**（逐条都有「此次伤害为普攻伤害」或名字本身是「普攻·X」，清单见 55 号 §3.2）、**判不出 1 条**（菲比 `空1` 的 `DATA_SKILL_BRANCH` 分支归属本身可疑 → 不动，登记到 23 号）。
- 影响：type 分布 **普攻 608→605 / 共鸣技能 207→210**（C216 冻结分布同步改）；布兰特自己的卡变（`case/布兰特/e1` 7,527.938 → 6,636.763）；两支预设队 0 元。

**④ Q4/Q5/Q7（只核+登记）**
- **Q4** 相里要 C3「该效果最多可触发 5 次」：appfeng 与官方 wiki **同文都没有进一步说明** → 判不出 → 取**保守「刷新窗口」**（= 现状单层 0.63），在数据注释与 55 号 §4 标注「原文未明确，取保守口径」；若日后确认可叠 5 层只需改 1 行数据。
- **Q5** 折枝 C3/挥毫「3 层」：**保持满层近似**（0.45 / 0.18）并登记（27 号折枝行）。
- **Q7** 折枝 灵韵（上限 90）/鹤影（左中右各 1 幅 15 秒）/极意（2 层 8 秒 + 神来之笔/极意 的鹤影门槛）：**只登记不建模**（只影响轴序不影响数值；要落地得补 3 资源 + 4 门，排 B12）。

**⑤ Q6（做，新原语 `reso[n].dyn` + `scope:"backstage"`）琼枝冰绡「需已累计 3 层」「不在场时」**
- 原文（官方 wiki 武器页 / appfeng 逐字一致）：「攻击提升 12%。施放共鸣技能时，**自身在场时**普攻伤害加成提升 12%，**可叠加 3 层，持续 6 秒**。施放延奏技能时，**若已累计 3 层效果**，则移除全部层数，使自身**不在场时**普攻伤害加成提升 **52%**，持续 27 秒。」
- 改法：删掉静态两条 `eff[]`，改 `reso[1..5].dyn`（`per/maxStacks/stackDur/gate/gateStacks/offValue/offDur`）＋引擎 `wpDyn`（真实层数、每层独立 6 秒、在场 `scope:"onfield"`、延奏需 3 层 → 清空 + 27 秒 `scope:"backstage"`）；**「不在场」判据统一用 `sd.backstage`**（引擎没有独立在场时钟，登记为就近代口径）。
- **动基线**：折枝 **−7,585.611**（墨鹤 14 行各 −510.683 = −7,149.562：后台普攻本就不该吃「自身**在场时**」那 36%；9.2s a01 −436.049：36% 满层 → 1 层 12%）。C277。

**⑥ Q8（做）专武白值以官方 wiki 为准统一 587**
- 官方 wiki 武器页 90 级：诸方玄枢 **587**（库内本来就是 587 → 不动）、沉冥/时和岁稔/玉阙玄华 **587**（库内 587.5 → 改）、琼枝冰绡 **500/暴伤 72%**（一致）。
- 动基线：**时和岁稔**在预设队（今汐）→ 今汐 **−421.408**（13 行，e42 −235.018 / r1 −58.443 / e31 −45.984 / e11 −17.463 / 变1 −16.232 / e23 −15.126 / e22 −11.860 / q −8.532 / e21 −8.088 / a1 −4.662）；`panel/今汐` whiteAtk 999.5 → **999**、`panel/锁暝/心` 1049.5 → **1049**。C279。

**⑦ 基线：今折守 1,134,156 → 1,126,149（−8,007.019）｜ 赞菲光 2,334,779 一位没动**
- 61 行里 **33 行**变，两组相加 = 总差**逐位吻合**：① Q6 折枝 **−7,585.611**（15 行）② Q8 今汐 **−421.408**（13 行）。
- 其余全部 0：Q1/Q2 是相里要（不在预设队，且轴里没有延1）、Q3 三人都不在预设队、Q6 的 52% 半条（轴里没有折枝延1）。
- 旧值复现：把 pre 备份的引擎+data 复制成 `.jxai\tmp\b8\old\` 跑同一探针 → **1,134,156 / 2,334,779 逐位复现**，再与当前逐行 diff 得 33 行（见 55 号 §9）。

**⑧ 收工结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1343 技能 ｜ 静态 BUFFS 480（不变，本批没有静态条目增减）
今折守 1,134,156 → 1,126,149（Q6 折枝 −7,585.611 + Q8 今汐 −421.408）｜ 赞菲光 2,334,779（一位没动）
测试 277 → 282 项全绿（C275 追击 / C276 衍构模体随动 / C277 琼枝冰绡 / C278 类型全库回扫 / C279 白值统一；C275 带反向自证）
  既有测试改 4 处并附原因：C216 冻结 type 分布 608/207→605/210｜C41 白值 1049.5→1049｜C48 白名单加 reso[].dyn｜C267 延1 改「自身 0」
角色基准 432/432 全绿（重锁 24 张：panel 今汐/锁暝/折枝/相里要/布兰特/长离 + rotation 折枝/相里要/今汐/布兰特/锁暝 + plan_jin；manifest 记原因+旧值）
  ★ baseline 新增 expectZero 语义（相里要 延1 的 7 行语义就是 0）+ 链不敏感启发式对 expectZero 卡不适用
migrate-fingerprint 1418 行 0 差异（本批无 DATA_STATES 迁移；chase / reso.dyn 是数据级声明）
schema H=0（S3 W69 / S4 W1，与 v384 同）｜ audit ⑥=0、⑦ 仅 qs_c6_heavy ｜ audit-scale-basis 退出码 0
audit-coverage 重生成 27 号：BUFFS 480 / 引擎内联角色分支 24 角色（不变，新分支不认角色名）/ 分级 A1/B20/C7/D32
```

- 仍然挂着的 6 条近似（N1 在场/不在场判据、N2 C3 五次、N3 C3/挥毫满层、N4 三资源、N5 52% 移除层数、N6 菲比空1 分支）见 55 号 §14。
- **提交**：`1e38e51`（62 files changed）。

---

### 一.em 2026-11-17 · v386 B10 收口（1.0 主体 15 人）：秋水白名单清零 / 渊武 4 条补接 / 白芷治疗字段（**基线一位没动**）

> 报告 `机制交流\56-B10收口报告.md`｜备份 `_backup\v386-B10\pre\`
> 开工前实测：`test-engine.mjs` **282 项全绿**、`baseline-run.mjs` **432/432**、HEAD `1e38e51`、基线 **1,126,149 ｜ 2,334,779**。
> 本批 15 人 = 忌炎 / 吟霖 / 卡卡罗 / 白芷 / 丹瑾 / 凌阳 / 秋水 / 桃祈 / 渊武 / 莫特斐 / 维里奈 / 安可 / 鉴心 / 秧秧 / 散华（**都不在预设两队里**）。

**① 秋水：全库最后一条 onlySkills 白名单清零（audit ⑦ 1 → 0）**
- 原文 `1403.json` mingzuo C6：「共鸣解放雾里观花的效果会使暴击额外提升 8%，秋水的**重击**穿过【虚实之门】时，伤害额外提升 50%」；skillInfo「重击：进入瞄准状态…蓄力完成后攻击目标」→ **a6「瞄准伤害」/ a7「瞄准完全蓄力伤害」按原文归重击**（`type` + `castTypes` 都改；莫特斐同名两条同理）。
- `qs_c6_heavy`：死引用 `z01` → 挂 `a6`/`a7`；`dur` 999 → **10 秒**（原文【虚实之门】10 秒）；`qs_c6_crit` 也 30 → 10 秒。`test-engine` C163 的例外代码**删除**。

**② 渊武：4 条整条缺失技能补接（技能 21 → 25，`scale:"def"` 11 → 15）**
- 原文 `1303.json` skill「沉雷藏锋」skillInfo（unit 全部=防御）：雷厉风行普攻第三段 `10.92%*2+16.38%*2`=54.60、第五段 `16.37%*3+32.74%`=81.85、蹑风追雷 `31.02%+20.68%*2`=72.38、雷厉风行闪避反击 `43.27%+32.45%*2`=108.17。
- 0 链单段实测：**748.697 / 1,122.359 / 992.503 / 1,483.270**；+突破防御 15.2% → 862.499 / 1,292.958 / 1,143.364 / 1,708.727（×1.1520）。输出轴合计：链 0 20,791 → 链 6 30,730。

**③ 面板类欠账（23 号 §9 老账）接线 3 人**
- `bLife`/`bDef` 数据早就有、引擎一直没读 → **白芷突破生命 12%（`bz_bp_life`, hpPct）**、**桃祈/渊武突破防御 15.2%（`tq_bp_def`/`wy_bp_def`, defPct）**。桃祈 `a11` 974.391 → **1,122.498**（叠 C4 1,609.693 = ×1.652）；渊武 `e21` 545.342 → **628.234**。
- ⚠ **口径缺口**：25 号 §7.2-② 原计划「六项突破统一在 B12 补」，本批只做了这 3 人 → 其余 57 人的**攻击 +12%** 仍未接线，横向比较时这 3 人吃亏/占便宜不齐（56 号 Q1 待拍板）。

**④ 白芷治疗字段（D1 口径：不进伤害、不进 KPI）**
- 数据 `heal:{flat,lifePct}` 四行（延1 每3秒1.54%生命 / e1 1144+5.76% / r1 694+2.82% / 变1 150+0.75%）＋ C4「治疗倍率 +20%」走新字段 `healChain:[{chain,mul}]`；引擎新增 `HEAL_ACC`/`healAccAdd`，`runSimulation` 返回 `healTotal:{角色名:量}`，每次开跑清零。
- 实测：e1 **2,264.702**；r1 链 0 **4,970.709**（4 段）→ 链 4 **8,947.276**（6 段 ×1.2）；C3 窗口内 e1 **2,696.337**；摘掉突破生命 e1 → 2,144.627（少 120.075）。
- **踩到的坑**：`loadSkillsFor` 是**字段白名单式拷贝**，`heal` 以前被压成 `!!it.heal` → 数据写了对象也读不到。以后新增数据字段必须同步放行（本轮已放行 `heal`/`healChain`）。

**⑤ 补漏 4 条 + 双算清除 2 条 + 去门 14 条**
- 补漏：忌炎 C5 延奏克己 ×2.2（`jy_c5_mult`；延1 倍率 313.4 → 689.48，全库此前 0 条目）、鉴心 C4 涤净力场 +80%（`jx_c4_mult`）、维里奈 C6 星星花绽放 +20%（`wln_c6_mult`）、莫特斐延奏「下一位重击加深 38%/14 秒」（`mtf_outro_hv`，`forNext` 第 11 条）。
- 双算：散华 C3 删常驻 35%（与条件门同值叠算）、卡卡罗 C5 删 skill 类型那条（与 mult 同源）。
- 去门：15 人 needFlag **24 → 10 条**，且**全是原文条件**（杀戮武装/狮子奋迅状态、4 点念意、天籁、朱蚀标记、彤华≥60、生命<60%、目标<70%）；utility 不再要求勾选（C284 守）。

**⑥ 结果（实测）**

```
errN = 0 ｜ 60 角色 ｜ 1347 技能（+4 渊武）｜ 静态 BUFFS 492（+12 新 / 改 6 / 删 2）
今折守 1,126,149（一位没动）｜ 赞菲光 2,334,779（一位没动）
测试 282 → 290 项全绿（+C280 秋水C6重击 / C281 渊武4条 / C282 突破防御 / C283 白芷治疗+突破生命 / C284 去门 / C285 双算清除 / C286 忌炎C5+鉴心C4+维里奈C6 / C287 莫特斐延奏+秋水窗口）
  既有测试改 6 处：C2 技能 1343→1347｜C30 forNext 10→11｜C215 castTypes 440→448｜C216 type 重击 189→193｜C219/C224 覆盖 440→448
角色基准 432 → 687 全绿（15 人 × 17 张 = +255，全部 pending）
migrate-fingerprint 1418 行 0 差异｜schema H=0｜audit ⑥=0、⑦=（无，首次清零）｜audit-scale-basis 全部对上
audit-coverage 重生成 27 号：技能 1347 / BUFFS 492 / 分级 A1/B15/C7/D37（7 人 B→D 是新登记真缺口，白芷 D→B）
  ★ baseline 新增 chainWindow（role.windowCases）：「先触发、后窗口」型链加成在单技能卡里 7 链同值是对的，闸1 启发式据此放行（鉴心 C4）
```
- 待拍板 5 条（突破口径 / 追击协同 7 条 / 10 条真条件门 / 吟霖 C5 印记口径 / 白芷延1 跳数）见 56 号 §6。
- **提交**：`3489c06`（100 files；只 add 本批文件，另一会话的 `机制交流\57-*.md` 未碰、未提交）。备份 `_backup\v386-B10\post\`（17 + 175 个基准卡文件）。

### 一.en 2026-11-17 · v387 今汐第二段：惊龙破空合成 / 修延奏识别 / 韶光获取侧开关（**今折守 1,126,149 → 1,151,568**，逐行归因）

> 报告 `机制交流\57-今汐惊龙破空与韶光对账报告.md` §10｜备份 `_backup\v387-今汐合成与韶光\pre\`
> 开工前实测：`test-engine.mjs` **290 项全绿**、`baseline-run.mjs` **687/687**、HEAD `3489c06`、基线 **1,126,149 ｜ 2,334,779**、工作区干净。

**① 惊龙破空合成（57 号 §2 方案原样落地）**
- 原文 1304.json skill[2]：「共鸣技能替换为共鸣技能惊龙破空，**形成【熠日】攻击目标，并在短暂时间后引爆【炳星】**」→ 同一次施放的两段。
- `data\角色-技能.js`：`e42` 增 `attach:[{skill:"e41",delay:0.2}]`（**只加字段**，`e41/e42` 两条技能都保留 → `onlySkills:["e41"]`/`["e42"]` 照旧各自可引用）；`skillDef` 增 `attach` 透传。
- 引擎 `runSimulation` 记账处：`sd.attach` 按 delay 追加命中（`attachedOf`、吃同一个 nowActive、不吃资源层、**偏谐槽仍只按主命中累积**＝保守）；**轴里手写了同一手的 e41 且 |Δt|≤1 秒 → 不重复追加**（预设轴没有，今汐输出轴卡里有 6.2s 的手写 e41 → 卡 6.8s 那一手去重生效）。
- **轴一行没加**。今折守 **1,126,149 → 1,151,568（+25,419.760）**：61 行 → 63 行，**只有 14.0s / 26.4s 两行熠日（119.34% = 12,709.880）是新增**，其余 61 行逐位不变；赞菲光一位没动（无今汐）。

**② 修 bug：引擎识别不到今汐的延奏（57 号 §8-Q2）**
- 病因两条：① 切人只认「变奏技能」事件；② `duetOnSwitch` 找延奏用 `s.branch==="延奏技能" && s.mult>0` —— 今汐延1【驭时】倍率 0 被筛掉（**全库 62 条延* 技能里 42 条倍率是 0**）。
- 修法：新增 `isOutroSkill()`（branch=延奏技能 / castTypes 含延奏 / 代码前缀「延」，**不看倍率**）；切人信号三路 —— 变奏事件（旧）/ **延奏技能（新）** / **同奏持有者离场（新，预设轴 15.4s 折枝登场走这条）**；倍率 0 的延奏**只记「施放」+ 开窗口，不产生 0 伤害行**；`runSimulation().duet.outros` 暴露施放清单。
- **影响面抽查（新引擎 vs 旧引擎快照 `.jxai/tmp/s57c/snapOld` 逐位对比）**：相里要延奏链式追击 / 守岸人星域+forNext / 折枝协同+延奏 / 菲比延奏+祈愿 → **4 组逐位相同**；687 张基准卡 **0 漂移**（含她们的 rotation/comps）。
- **唯一新增（= 修好的漏算，符合原文）**：心持有同奏时队友登场 → 心延1（倍率 100）真的打出来 +2,036.603/次（旧引擎 0 行）；锁暝延1 倍率 0 → 只记录。**没有卡覆盖这条路径 → 基准不动，但心队 KPI 会变高**，已登记待补卡。

**③ 韶光获取侧：做成开关，默认仍手填（用户 Q1/Q3/Q4 裁定）**
- 新增 `window.DATA_RES_GAIN`（`data\机制-状态.js`，规则/间隔/窗口全部声明化，含原文出处）：属性伤害 +1、协同攻击 +2、**同类属性每 3 秒 1 次**；延奏【驭时】窗口内 **1 秒**、**持续 20 秒**；**两桶叠加**（协同那一击 +2 与 +1 都吃，各桶按属性分）⇒ 冷凝协同 3 点/轮 + 衍射 1 点/轮 = **每轮 4 点**。
- 引擎：`FEATURES.resAuto["今汐"]`（**默认 false**）；开时轴行「资源」留空=自动、填值=**以手填为起点**（本资源无逐层递减 → 起点即本次消耗）；层数逐步留痕进 `hits[].shg`（何时 +2/+1/当前池）与 `hits[].shgSpend`（用了多少/手填还是自动/剩多少），行诊断面板与轴表「自动 N→倍率」可见。
- **两种口径的今折守（实测）**：手填 50 = **1,151,568**（开关开/关都一样）｜自动（3 秒 + 15.4s 起的驭时窗）= **914,390**（层数 17/33，池峰值 33）。

**④ 「自动能否攒满 50」的结论（用户点名要的）**
- 预设轴只有 15.4s 起一个驭时窗 → 13.8s 时 17 层、26.2s 时 33 层；把延奏提前到 **0.2s**（驭时窗覆盖整轴）→ 13.8s **40 层**、26.2s 35 层、KPI **1,032,979**；全程 3 秒（无驭时）= 17/13。
- **攒不满**：桶是**按属性**记 ICD，要「冷凝协同每秒 1 只」和「衍射每秒至少 1 次命中」同时成立才够 4 点/秒；预设轴衍射只有 27 次命中/27 秒且分布稀疏（3.2s 前几乎为 0）。**⇒ 手填 50 属于虚高（可达上限约 40）**，但**默认值未改**，等用户裁定（Q1 已裁「按原文」，Q4 说默认先保持手填）。

**⑤ 结果（实测）**
```
errN = 0 ｜ 60 角色 ｜ 1347 技能 ｜ 静态 BUFFS 492（未动）
今折守 1,151,568（+25,419.760，2 行）｜ 赞菲光 2,334,779（一位没动）
测试 290 → 294 项全绿（+C288 合成两段 / C289 延奏识别为切人 / C290 韶光自动积累 / C291 手填与自动并存）
  既有测试改 2 处：C5 基线 1,126,149→1,151,568｜C271 取命中改按 sid（e42 现在是两段，末尾是 e41）
基准卡 687 → 687 全绿（重锁今汐 5 张 + plan_jin 镜像；rotations/今汐@c0/c1/c3/c6 各 +1 行 8.2s 熠日）
migrate-fingerprint 1418 行 0 差异｜schema H=0｜audit ⑥=0、⑦=0（**未新增任何白名单**）｜27 号重生成
```
- **提交**：待提交（本批文件）。备份 `_backup\v387-今汐合成与韶光\pre\`（引擎/data/测试/基准/manifest/4 份文档）。

### 一.eo 2026-11-17 · v388 今折守排密 + 韶光改自动 + 开关进界面（**今折守 1,151,568 → 1,079,476**，逐行归因）

> 报告 `机制交流\58-今折守排密与韶光开关报告.md`｜备份 `_backup\v388-今折守排密与韶光开关\pre\`
> 开工前实测：`test-engine.mjs` **294 项全绿**、`baseline-run.mjs` **687/687**、HEAD `e3829d0`、基线 **1,151,568 ｜ 2,334,779**。

**① 桶规则核对：实现与原文一致，引擎一行没改**
- `DATA_RES_GAIN["今汐"]`：属性伤害 +1 / 协同攻击 +2，各按属性分桶（`kind|elem`）记 3 秒 ICD；协同那一击**同时进两桶**（+2 与 +1 叠加）；延奏【驭时】窗口内 1 秒 × 20 秒；上限 50（满池留痕 `trace.full`）。全部符合 2026-11-17 裁定的口径。
- 只修了**测试自己**的 bug：v387 的 C290 `window = bakW` 之后再改 `bakW.icd = 0`（同一对象）→ icd=0 泄漏到 C291。

**② 密度不是瓶颈（本轮最重要的实测，C293 钉住）**
- 无驭时窗口时：3 个桶（衍射属性 / 冷凝属性 / 冷凝协同）× 3 秒 ICD = **每 3 秒最多 4 点** → 13.8 秒内上限 17~18 点，而预设轴的三个桶**已经打满** ⇒ **再补衍射命中一层都多不了**（补 4 行仍是 17/13，只有行自身伤害涨）。
- 上一批「衍射命中太少」的直觉只对**驭时窗口内**（1 秒 ICD、4 点/秒）成立。**真正的杠杆是延奏【驭时】。**

**③ 三档排密（新增行全部来自原文循环描述，实测自动口径）**
```
档 A（+4 行：1.2 守 a4 / 3.3 守 a1 / 18.0 守 e31 / 21.6 今 a1）      → 韶光 17/35，今折守   932,804
档 B（+7 行：A + 17.2 守 e11 / 17.6 守 e21 / 23.4 今 e24）            → 韶光 17/35，今折守   956,143
档 C（选定：B + 0.0「今汐 延1·驭时」循环边界行）                      → 韶光 41/37，今折守 1,079,476
参考：C 的轴 + 手填 50 = 1,183,835｜旧轴 + 自动（v387 口径）= 914,390｜C 去掉炳星①（每轮一喷，真攒满 50）= 896,892
```

**④ 「自然攒满 50」做不到，原因量化**：衍射桶只在**今汐/守岸人站场**时有来源，轴里 7.0~10.0、15.4~20.6 的大部分是折枝站场（冷凝）→ 炳星① 只吃到 8 次衍射（差 9 层）、炳星② 之后墨鹤 24.0s 停手（差 13 层）。要攒满需 ①今汐站场再 +4 秒，或 ②加一个**衍射协同源**，或 ③每轮一喷（−22.1%，不划算）。

**⑤ 改动清单**
- 引擎（`鸣潮伤害模拟器.html`）：`FEATURES.resAuto["今汐"]` **默认 true**；`DEFAULT_AXIS_JIN` 40 → **48 行**（新增 8 行、两行手填 `res:50` 去掉）；新增界面函数 `resNameOfChr / setRowResAuto / setResAutoGlobal`，轴表顶部 `#resAutoBar` 总开关、「资源」列「自动 / 手填」勾选（勾自动时输入框只读）、行诊断「自动 N 层 → 倍率」。
- 数据（`data\机制-状态.js`）：只改注释口径（默认打开 + 密度不是瓶颈的结论）。
- 基准（`_scripts\baseline-gen.mjs`）：新增 comp 卡 `comp/心~卡卡罗/延1/duetSwitch`（心持同奏 → 卡卡罗登场 → 心延1 ×100 = **2,036.603**，与「轴里直接写一行 心 延1」比值 **1.000**；旧引擎 0 行）。`verified: pending`。

**⑥ 结果（实测）**
```
errN = 0 ｜ 60 角色 ｜ 1347 技能 ｜ 静态 BUFFS 492（未动）
今折守 1,079,476（−72,092 = 新增 7 行 +32,267　韶光 50/50→41/37 −104,360）｜ 赞菲光 2,334,779（一位没动）
71 行命中：新增 8 行（1 行 0 伤害的循环边界行）、变化 2 行（炳星 274,233→231,540 / 274,233→212,566）、其余 61 行逐位不变
测试 294 → 297 项全绿（+C292 逐次曲线 / C293 密度不是瓶颈 / C294 界面开关；改 C5/C289/C290/C291）
基准卡 687 → 688 全绿（重锁 rotation/plan_jin：kpi 1,151,568→1,079,476、hitCount 63→71，manifest 记原因+旧值）
migrate 1418 行 0 差异｜schema H=0（S3 W73 / S4 W1）｜audit ⑥=0 ⑦=0（未新增白名单）｜scale-basis 退出码 0｜27 号重生成
```

**⑦ 给后续会话**：① 韶光在折枝站场段断供是**队伍结构**问题，不是 bug；有衍射协同角色入队会自动受益。② 循环边界行「0.0s 今汐 延1」是数据行（不是引擎特例），删掉就退回 B 档口径 956,143。③ 同奏持有者（心/锁暝）的默认轴还没加同样的边界行。
**⑧ 提交**：`c3cb2be`（61 files）。备份 `_backup\v388-今折守排密与韶光开关\{pre,post}\`。`baseline-gen.mjs` 的 `engineInfo.testBaseline.plan_jin` 已同步到 1,079,476（v380 起这条一直靠手工同步，别忘）。

### 一.ep 2026-11-17 · v389 B11 收口：漂泊者四形态（导电/气动/湮灭/衍射）—— 漂电电磁来源接通 + 漂衍两条固有补上（**赞菲光 2,334,779 → 2,351,009**，逐行归因）

> 报告 `机制交流\59-B11收口报告.md`｜备份 `_backup\v389-B11收口\pre\`
> 开工前实测：`test-engine.mjs` **297 项全绿**、`baseline-run.mjs` **688/688 全绿**、HEAD `c3cb2be`、基线 **1,079,476 ｜ 2,334,779**（派单要求先确认 688 全绿，已确认）。

**① 四人不是一个人**：`canonKey` 不改写四个中文键（他们都不在 `DATA_CHARS` 的拼音键表里），`CHAR_DB.k` 也是四个全称 → 配置对象/技能库/面板四处都不合并（**C295 守**，含「给导电挂 6 链 + 标记武器不串到另三人」）。

**② 漂电【电磁效应】来源接通（40 号 §5 的 N6 结清）**
- 固有【解明】→ `e11.applyEffect:"电磁效应" / applyStacks:10`；C2 → `r1` 加 5 层 + `applyChainMin:2`；删掉假的 `st_mce_c2`（needFlag utility）。
- 代表轴 `e11 → 4.5s e21 → 8s e21`：**接通前 effTotal 0（一条层数都没有）→ 接通后 6,242.8**（10 层 4,130.3 + 半减后 5 层 2,112.5）；直伤 KPI 13,287 → 13,387（+100 = 衔梦照世之心 5 件套被点亮）。
- 连打两次 e11 → 溢出【电磁爆发】10 层 → 下一次电磁触发 **×9.10**（1+0.81×10）= **37,586**。
- 同批补：固有【归枢】共鸣技能 +20%/20s（`mce_pass_guishu`）、延奏电髓「下一位全伤加深 25%/14s」（`mce_yy_diemi`）、C5 去门 + 收成超负荷后 10 秒窗。

**③ 漂衍两条固有补齐（**这就是基线变动源**）**
- 固有【屏息】「普攻浮声千斩·回声伤害 +60%」→ `lum_pass_pingxi`（a11/a12 ×1.6）：
  赞菲光 5.09s a11 4,711.54 → 7,538.46、5.13s a12 9,422.49 → 15,075.98 ⇒ **+8,480.41**。
- 固有【静聆】「施放重击鸣奏后攻击 +15%/5s」→ `lum_pass_jingling`（`skill:"z11"`）：
  两个 z11 窗口内 9 行 ⇒ **+7,749.68**。
- 另有 C1/C6 触发点补 `e01`（原文两个技能都点名）→ **对预设轴 0 影响**（轴里没 e01）；四形态 `变1` 的 `castTypes` 由 `["共鸣技能"]` 改 `["变奏"]`（`DATA_SKILL_BRANCH` 同步）→ **0 影响**。
- 合计 **16,230.09 = 2,351,009 − 2,334,779 逐位吻合**（探针 `.jxai/tmp/b11/probe-zanfei.mjs` 逐条还原 + 逐命中行）。

**④ 漂气 / 漂湮**
- 漂气：C4 触发点按原文收窄到【抃风儛润】（**旧条目没有触发技能 ⇒ 引擎按「任意」= 第一次命中后就近似常驻**）、C6 补第二段 `e22`、固有【空渡浮尘】变奏后攻击 +20%/10s、专武**血誓盟约**（谐振「治疗时」触发靠 `空11/r1` 新加的 `heal:true` 才点得亮）。
- 漂湮：C5「暗涌第 5 段普攻额外一次 50%」用 `DATA_STATES` 的 append 接通（a10 5 链起 2 段 `[228.15, 114.075]`）；**暗流族 14 条 type 按原文改正**（a6~a10/下落/闪避反击 = 普攻、破命 z23 = 共鸣技能）；C6 暴击 + 固有【变格】湮灭 +20% 去手动门改 `skill:"z11" + untilLeave` 窗口；C2/C3/固有【拢音】改普通 utility 去门。

**⑤ 踩到的引擎坑（写下来免得再踩）**
- `TL.preloadBuffs` 只放过带 **`skills`（数组）** 的 `dur>=999` 条目。写 `skill:"z11" + dur:999` 会被当常驻 buff **从 0 秒预加载**（暗涌永远生效、变格在第一次灭音之前就有 20%）。→ 暗涌两条改 `dur:600 + untilLeave`，C299 用「无 z11 284 / 有 z11 341」守。
- 基准对比卡的**观测量不能是被测机制自己的触发技能**（拿 e01 当 C6 的观测量 → 两臂都吃减抗，比值恒 1）；同一个技能在触发臂与观测臂**各出现一次**会把比值算成 2.0。

**⑥ 结果（实测）**
```
errN = 0 ｜ 60 角色 ｜ 1347 技能 ｜ 静态 BUFFS 492 → 497（+7 增 / −2 删）
今折守 1,079,476（一位没动）｜ 赞菲光 2,351,009（+16,230 = 屏息 + 静聆）
测试 297 → 303 项全绿（+C295 四形态不合并 / C296 电磁来源 / C297 归枢·电髓·C5 / C298 漂气三条 / C299 漂湮 C5·类型·暗涌 / C300 漂衍四条）
              改了 C30（forNext 11→12）与 C216（type 分布重定：普攻 605→619 / 重击 193→180 / 共鸣技能 210→209）
基准卡 688 → 756（四人 68 张全新 pending：4 面板 + 20 单技能 + 8 对比 + 20 注入 + 16 多链轴）；plan_zanfei 镜像重锁（manifest 记原因+旧值）
migrate 1418 行 0 差异｜schema H=0（S3 W 69→74、S4 W1）｜audit ⑥=0 ⑦=0（未新增白名单，`漂泊者-衍射|C3` 那条重复消失）｜scale-basis 0
27 号重生成：BUFFS 497 / 引擎分支角色 24 / 分级 A1/B11/C7/D41（四人 B→D、专武 通→专）
needFlag：四人 10 → 0（全库 −10）
```

**⑦ 给后续会话**
- ① 漂衍现在的 `屏息/静聆` 已进基线，**别再当成「新增效果」重复加**；他的 C1 在标准面板下不可观测（暴击率已 ≈100%），要比 C1 用裸面板（C300）。
- ② 漂湮的 `untilLeave` 是**近似**（暗涌结束条件原文未给，Q2）；漂电 C5 的 10 秒窗按「霆怒 100 ÷ 每秒 10」推（Q3）。
- ③ 漂电 6 组、漂湮 7 组「同一伤害两个 code」已把 elem/type 对齐但**没删**（删会动技能表 + onlySkills 列表）—— 要清理请单开一批，并同步 C216 的分布断言。
- ④ `baseline-gen.mjs` 的 `engineInfo.testBaseline` 仍写着 `plan_zanfei: 2334779`？**本批已改成 2351009**（v380 起这条一直靠手工同步，改基线时别忘）。
**⑧ 提交**：**`a645a26`**（79 files）。备份 `_backup\v389-B11收口\{pre,post}\`（7 + 6 个文件）。

### 一.eq 2026-11-17 · v390 B12 第一块：突破属性六项统一接线（**今折守 1,079,476 → 1,096,112｜赞菲光 2,351,009 → 2,393,655**，逐行归因）

> 报告 `机制交流\60-突破属性接线报告.md`｜备份 `_backup\v390-B12突破属性\pre\`
> 开工前实测：`test-engine.mjs` **303 项全绿**、`baseline-run.mjs` **756/756 全绿**、基线 **1,079,476 ｜ 2,351,009**、HEAD `a645a26`。

**① 口径（三源 60/60 交叉，报告 §1）**：突破属性 = **角色等级突破给的固定加成**，每人固定**两项**，合计只有 7 种取值：攻击 12% / 生命 12% / 防御 15.2% / 暴击 8% / 暴伤 16% / **本属性伤害 12%** / 治疗加成 12%（治疗不进伤害、不进六项）。
- `bEl` = **自身属性**伤害加成（不是全属性）：12 人的 appfeng 名称逐个是「<自己那个属性>伤害加成提升」，与 `elem` **12/12 一致**。
- `bLife`/`bDef` = **百分比**（原文「生命提升 1.80%×2 + 4.20%×2」= 12%；防御 2.28%×2+5.32%×2 = 15.2%）。
- 计数：`bAtk` 52 / `bCrit` 32 / `bCdm` **9** / `bEl` 12 / `bLife` 5 / `bDef` 3；60/60 人都至少吃到一项。
- 三源：① `_scripts\_appfeng-cache\*.json` 的 `skillprop` 汇总（60/60）② `data\角色-技能.js` desc「分支强化：属性加成」逐行 ×2（36 人有文本，一处不差）③ `data\角色-官方面板.js`（官方 wiki，60/60）。
- **发现两处真错**：**`bCdm` 全库写 0，实际 9 人是 16%**（术语约定 §9.2「数据侧无来源」不成立）→ 已补；**达妮娅手工增益把「暴伤 16%」写成「暴击 +8%」** → 已按原文改正。

**② 接线（不再逐角色硬编码）**
- 引擎新增 **`brkOf(chr)`**（紧跟 `ensureChar`）：单一口径读 `CHAR_DB` 的六项 → 返回 `{atk,crit,cdm,elem,life,def,elemType}`。
- `Engine.Damage.hit` 紧接声骸/武器加成后：`atkPct/crit/cdm/hpPct/defPct` 直接累加；`elem` 只在「本次命中属性 = 自身属性」时加（声骸技能 q 的属性随首位声骸走 → 丹瑾/漂衍的 q 吃不到那条本属性增伤）。
- `buildCfgSrc` 新增「突破属性（角色等级突破·常驻）」固定加成行 → **单刀面板可见**。
- **删掉 11 条手工突破增益**（`zan_bp/zan_bc/jin_bp_atk/jin_bp_crit/qing_bp/qing_bc/da_bp/da_bc/tq_bp_def/wy_bp_def/bz_bp_life`）→ 静态 BUFFS **497 → 486**。
- 等价性证明：**赞妮/今汐在两条预设轴上 0 行变化**（手工增益 → brkOf 是纯替换）。

**③ 基线（只涨不跌 = 补齐漏项）**
```
今折守 1,079,476 → 1,096,112（+16,636）= 折枝 +16,227.19（攻击12%+暴击8%）+ 守岸人 +408.89（生命12%，只有 q 那一行涨 ×1.107）
赞菲光 2,351,009 → 2,393,655（+42,646）= 菲比 +14,214（攻击12%+爆伤16%）+ 漂泊者-衍射 +28,432（攻击12%+衍射12%）
逐命中行 diff 相加逐位吻合（探针 .jxai/tmp/b12/probe-plan.mjs 改前/改后两份 json）
单项边际（probe-split.mjs）：折枝 atk 6,971 / crit 9,722（交互 −466）｜菲比 atk 7,674 / cdm 6,933（−393）｜漂衍 atk 13,590 / elem 15,563（−721）｜守岸人 life 409
```

**④ 结果（实测）**
```
errN = 0 ｜ 60 角色 ｜ 1347 技能 ｜ 静态 BUFFS 497 → 486（删 11 条手工突破增益）
测试 303 → 309 项全绿（+C301 六项口径与计数 / C302 bAtk 三人 / C303 bLife / C304 bDef+bEl 过滤 / C305 60人逐项对拍(247 个 0 项) / C306 改数据即时生效+无手工增益）
              改了 9 条既有测试（C127/C174/C191/C204/C237/C298/C281/C282/C283/C290/C291/C294 里属「突破噪音隔离」与「KPI 上移」）
基准卡 756/756 全绿（重锁 4 轮，manifest.relock.history 逐轮 oldValues 181/29/1 条，含 from→to）
migrate 1418 行 0 差异｜schema H=0（S3 0/74、S4 0/1，W 数未新增）｜audit ⑥=0 ⑦=0（未新增白名单）｜scale-basis 0
27 号重生成：BUFFS 486 / 引擎分支 24 / 分级 A1/B11/C7/D41（未变）
```

**⑤ 给后续会话**
- ① **别再按角色写 `*_bp_*` 突破增益**（C306 会抓）；改突破就改 `CHAR_DB` 的六项，立刻生效。
- ② `bEl` 是自身属性：给「全属性」的突破（目前没有）要另加字段，不要复用 `bEl`。
- ③ 治疗加成 12% 仍未进任何算式（7 人有），`healTotal` 也不吃 —— Q1 待拍板（报告 §7）。
- ④ 面板卡的语义仍是「声骸/武器/套装」（`panelNumbers` = `echoBonus`），突破由 C30x + 单刀面板守；要并进面板卡见报告 §7-Q5（会让 4C 暴击溢出改判）。
- ⑤ 椿 `comp/椿/z1/afterBianzou-c4` 的人工区间下界 1.20→1.15 是**被动改宽**（+25%/+28% 被突破稀释到 ×1.1935），判据语义没变。
- ⑥ `baseline-gen.mjs` 的 `engineInfo.testBaseline` 已同步 1,096,112 / 2,393,655（v380 起全靠手工同步，改基线别忘）。

### 一.er 2026-11-17 · v391 B12 第二块：追击/协同/召唤七条原语化（**两条基线一位没动 1,096,112 ｜ 2,393,655**）

> 报告 `机制交流\61-追击协同召唤七条报告.md`｜备份 `_backup\v391-七条原语\pre\`｜提交 `05d2409`
> 开工前实测：`test-engine.mjs` **309 项全绿**、`baseline-run.mjs` **756/756 全绿**、基线 **1,096,112 ｜ 2,393,655**、HEAD `af33ad7`。
> 这 7 人（吟霖 / 卡卡罗 / 凌阳 / 秋水 / 莫特斐 / 维里奈 / 鉴心）**都不在预设两队** → 基线不动是预期，C5 两条断言原值 PASS。

**① 原语（一处引擎代码覆盖 7 条，不认角色名）**：56 号 §6-Q2 登记的「追击/协同/召唤」7 条本质同一件事
「在某个触发点额外产生 N 次固定倍率的命中」→ 全部写成 `DATA_STATES[角色].rules[].append`，只差**触发词**与**参数**：
- **追加型**（施放即追加）：卡卡罗 C6（死告 2 段 100%）/ 凌阳 C5（r1 1 段 200%）/ 鉴心 C6（冲拳 1 段 556.67%）。
- **触发型**（命中后追加 + 窗口 + 次数上限）：吟霖 C6（30 秒窗 / 每段普攻 1 次 / **最多 4 次**）、
  秋水 C3（雾气窗，`mult:"0.25*mainMult"`）、维里奈 C6、莫特斐 C5（4 发 ×50%）。
- **跨角色协同**（算在声明者头上）：莫特斐 C1 → 新原语 **`append.by:"owner"`**。
- 引擎新增 4 个通用参数：`when.stype`（按伤害类型触发）/ `when.cast`（按施放类型）/ `append.by|split|tag` / 表达式变量 `mainMult`。
- **删掉** 5 条 `_cnE === "<角色>"` 内联 + 莫特斐 C1/秋水 C3 两段协同内联 + `mtState`/`qsState` 两个状态对象
  → 引擎内联角色分支 **83 处/24 角色 → 79 处/22 角色**，这 7 人在引擎里**已无可执行分支**。

**② 按原文改正 4 处 + 新建模 1 条（这是本批真正的价值）**
| 条目 | 旧实现 | 本批（原文） | 探针实测（旧→新） |
|---|---|---|---|
| 吟霖 C6 | r1 那一手**一次性追加 4 段** | 逐段普攻触发 + 30 秒窗 + 4 次上限；伤害条 `e01`→`e21`（避开 C1/C3/C5 的 onlySkills 误放大） | 只有 r1 没普攻：**3,520 → 0** |
| 鉴心 C6 | 只看 e21、不看气旋；伤害类型借 e21 = **共鸣技能（错）** | z1（混元气旋）→ e21（冲拳），**重击**条；每次气旋 1 次 | 只有 e21：**984 → 0** |
| 莫特斐 C1 | 排除莫特斐自己；浮翼狂想窗口写 **30 秒（无出处）** | 含自己（原文「队伍中登场角色」）；窗口 = skillInfo **10 秒 / 4 链 17 秒** | 自己放 e01：**0 → 2 发(+90)**；r01+12 秒：**2 发 → 0** |
| 秋水 C3 | 只认 `type=普攻`（闪避反击也算）；触发一次就关窗 | 只认普攻 5 段 + 空中攻击；雾气按时间窗（a4 1.5 秒 / e01 8 秒＝分身时长，原文字段可调） | 雾里 s1：**180 → 0**；雾里第二段普攻：**27 → 53** |
| 维里奈 C6 | **完全没建模** | 星星花绽放命中 → 1 次协同 = 光合标记那一跳 **9.95%** | z11：**0 → +19** |

**③ 结果（实测）**
```
errN = 0 ｜ 60 角色 ｜ 1347 技能 ｜ BUFFS 486（本批没动静态条目）｜ DATA_STATES 声明化 16 → 23 角色
测试 309 → 317 项全绿（+C307 吟霖 / C308 卡卡罗 / C309 凌阳 / C310 莫特斐C1+C5 / C311 维里奈 / C312 鉴心 / C313 秋水 / C314 原语自洽；
              每条带反向自证；另按原文口径重写 C47/C50/C142）
基线 今折守 1,096,112 ｜ 赞菲光 2,393,655（**一位没动**，7 人不在预设两队）
基准卡 756/756 全绿（重锁 16 张输出轴卡：吟霖 4 / 维里奈 1 / 莫特斐 3 / 秋水 4 / 鉴心 4，manifest 记原因+旧值）
migrate 1418 行 0 差异｜schema H=0（S3 0/74、S4 0/1 未新增）｜audit ⑥=0 ⑦=0（未新增白名单）｜scale-basis 0
27 号重生成：引擎分支 22 角色 / 79 处；分级 A1/B14/C10/D35（原 A1/B11/C7/D41）
```

**④ 三处输出轴补了机制落点（旧卡是「假覆盖」）**：`baseline-gen.mjs` 里给吟霖 +a1..a4（r1 之后）、秋水 +a1/空1（e01 之后）、
鉴心 +e21（z1 之后）——因为旧轴**根本没有该机制的触发动作**，机制改了也守不住（这正是 B10 登记「未建模」时看不出差别的原因）。

**⑤ 给后续会话**
- ① **别再给这 7 人写角色名分支**：追加一段伤害 = 在 `DATA_STATES` 加一条 `append`（`by:"owner"` 是跨角色、`split:true` 是逐发一行）。
- ② 借哪条技能条决定**伤害类型**：`skill:null` = 沿用触发那一段（秋水）；借同类技能条时要确认那条技能没有被 `onlySkills` 点名放大（吟霖 C6 因此借 `e21` 而不是 `e01`）。
- ③ `audit-coverage.mjs` 的 `chainStatus()` 只认 `rules[].chain`、不认 `chainMin` → 已在 v391 补上；**新写声明用 `chainMin` 的，27 号现在能看见了**。
- ④ **仍欠一条**：莫特斐共鸣解放自带的【浮翼狂想】被动（登场角色普攻命中 1 发 / 重击命中 2 发 / **每 0.35 秒 1 次**）没建模 —— 同族原语 30 分钟能落，见 61 号 §7-1。
- ⑤ 维里奈 C6 回血、鉴心 C6 护盾、吟霖 C5 印记条件、卡卡罗/凌阳 C3 状态时长：都还是「登记不动」（61 号 §7/§8）。
  → **其中「吟霖 C5 印记条件」「卡卡罗/凌阳 C3 状态时长」等 10 条条件门已在 v392 改成「条件列」按数值判定，见一.es。**

### 一.es 2026-11-17 · v392 B12-C1：条件列（轴行按数值判定条件门）/ 吟霖 C5 手动门 / 白芷延1 治疗 10 跳（**两条基线一位没动 1,096,112 ｜ 2,393,655**）

> 报告 `机制交流\62-条件列与治疗跳数报告.md`｜备份 `_backup\v392-条件列与治疗跳数\pre\`｜`_backup\LATEST.html` 已同步｜提交 `b8741ed`
> 开工前实测：`test-engine.mjs` **317 项全绿**、`baseline-run.mjs` **756/756**、基线 **1,096,112 ｜ 2,393,655**、HEAD `05d2409`。
> 吟霖/白芷**都不在预设两队**，且治疗不进伤害 → 基线不动是预期；C5 两条断言原值 PASS，**没有改过 `BASELINE`**。

**① 条件列（用户同意的新机制，不是近似修正）**
- 三层数据：术语表 `window.DATA_COND_TERMS`（`data\机制-状态.js`，**17 个**术语，带 `unit`/`hint`/简称）｜条目侧 `cond:{术语:{op,v}}` + `condText`（原文措辞，**23 条**）｜轴行侧 `axisState[i].cond`（稀疏）+ 顶部条件条 `COND_GLOBAL`。
- 引擎**一处判据** `Engine.Cond`（`gate/parse/why/trigByHeal`，**不认角色名**）：`TL.triggerBuffs` 统一开关 `if (b.needFlag && !ev.flag && gate(b,ev.cond) !== true) continue;`；`Engine.Buff.isActive` 第 3.5 步挡「明确不满足」；`TL.preloadBuffs` 对带 `cond` 的条目同样不预加载。
- **三态（向后兼容的命门）**：填了数值→按数值判（"满足"勾选不参与，**数值优先**）｜没填→回落 `needFlag` 勾选（旧存档/内置方案一字不改）｜条目没 `cond`→与以前完全一致。**`SAVE_VER` 不升**（`cond` 是可选字段，旧档缺＝`{}`＝旧行为；C320 断言 `SAVE_VER===2`）。
- 界面（全中文）：轴表新增「条件」列（占位提示就是写法 `彤华=4 目标生命=60`，下方小字 `✔/✘` 判定、不满足变红）＋轴表上方「条件（全轴共用，行内优先）」条件条（只列当前轴用得到的术语，留空＝不判定）＋🔍 行诊断「条件」一行。简称 `生命`/`目标` 可写，裸数字 `60` 在单术语行也可写。
- 落地：56 号 §6 的 **10 条真条件门 10/10** 改成数值判定（杀戮武装/狮子奋迅/普攻叠层4层/念意4点/天籁/朱蚀之刻/彤华60/自身生命<60%/目标生命<70%…），另 13 条同族（吟霖 C5、炽霞 C3·C5、珂莱塔、绯雪、仇远、尤诺、卡提希娅、丽贝卡 4 条）；**乘区类「只靠勾选」残留 0 条**，`zone:"utility"` 22 条记录类原样保留。

**② 吟霖 C5 → 手动门**：`yl_c5_mult` 加 `needFlag:true` + `cond:{缚罪标记≥1}` + `condText`。四态（C47）：不填 ×1.00｜勾「满足」×2.00（旧口径仍可用）｜填 `缚罪标记=1` ×2.00｜填 0+勾满足 ×1.00。数字：单技能 r1（5 链）倍率 **1631.84 → 815.92**、伤害 **86,602.262 → 43,301.131**；`rotation/吟霖@c6` **279,096.401 → 232,631.396**（−46,465.005，唯一变化命中行是 5 号位 r1 92,930.010 → 46,465.005）；@c0/c1/c3 一位不动。基准卡重锁 2 张（manifest 记原因+旧值）。

**③ 白芷 延1 治疗 10 跳**：`heal.ticks:10`（原文「每 3 秒 1 跳 × 30 秒」）+ 新字段 `healJumps`。单次施放累计 **299.6323 → 2,996.3226**（单跳 299.63）；「治疗时」条目窗口 **t+0→t+4 变 t+3→t+34**（用户理由：治疗量不进伤害，但「治疗了才生效」的 buff 需要治疗**持续发生**，只算 1 跳会少覆盖 9 跳）。e1/r1/变1 一位不动（瞬时 / 按段 4 段·C4 6 段）。
- **全库排查 27 条 heal/shield**：真错只白芷 延1 一条（已修）；「持续治疗但只有事件标记」**4 条**（卜灵 延1 16 跳 / 守岸人 r01 10 跳 / 维里奈 延1 6 跳 / 莫宁 r01 8 跳）+ 维里奈 r2（标记驱动）→ **登记待拍板**：探针实测补跳数后**赞菲光 0 变、今折守 −2,302.599**（守岸人首跳在 t+3，隐世回光/星构寻辉 的前三秒覆盖被收回＝现在属多给），按「基线变了先怀疑自己」口径**本批不动**；护盾 10 条全是一次性获得，无此错。

**④ 结果（实测）**
```
测试 317 → 323 项全绿（+C315 数值判定 / C316 条件门清点 / C317 反向自证阈值边界 / C318 白芷10跳 / C319 治疗窗口 / C320 兼容+界面+SAVE_VER）
基线 今折守 1,096,112 ｜ 赞菲光 2,393,655（**一位没动**）｜基准卡 756/756
schema S1 H0/W0（新增 cond 校验：术语必须在术语表、op 枚举、v 必填、缺 condText 出 W）
audit ⑥=0 ⑦=0｜migrate 1418 行 0 差｜scale-basis 0｜27 号重跑（分级 A1/B14/C10/D35 不变）
```

**⑤ 给后续会话**
- ① **新增条件门**：只在 `DATA_COND_TERMS` 加术语 + 条目写 `cond`/`condText`；**不要**在引擎写角色名分支，也不要再靠 `needFlag` 单独打勾。
- ② **轴行加字段必须过 `currentAxis()`**（老坑）；`cond` 已接，且「顶部条件条打底 + 行内覆盖」的顺序不能反。
- ③ **基准卡里带条件门的技能**：在 `baseline-gen.mjs` 的 `COND_CASES` 里填条件，否则卡上的门是关着的 → 7 链同值 → 被「链不敏感但被 chain≥N 条目点名」启发式误判。`baseline-run.mjs` 已按卡的 `cond` 复跑。
- ④ **治疗跳数**：给 `heal` 加 `ticks` 即可（治疗量与「治疗时」窗口同源）；`heal` 目前只支持「固定值 + 生命%」，原文按 **% 攻击** 结算的（卜灵/维里奈）要先扩公式。
- ⑤ 遗留：§4.2 那 5 条持续治疗标记、`heal` 的 %攻击 公式、更多条件术语（气/刚柔化势/喝彩/韶光）—— 见 62 号 §7.3。

### 一.et 2026-11-17 · v393 B12-D：霜渐效应本体伤害（开关默认关）+ 四条持续治疗按原文补跳数（**今折守 1,096,112 → 1,091,342 ｜ 赞菲光 2,393,655 一位没动**）

> 报告 `机制交流\63-霜渐本体与治疗跳数报告.md`｜备份 `_backup\v393-霜渐本体与治疗跳数\pre\`（10 个改前文件，直接取 HEAD 版）｜提交见文末。
> 开工前实测：`test-engine.mjs` **323 项全绿**、`baseline-run.mjs` **756/756**、基线 **1,096,112 ｜ 2,393,655**、HEAD `035c1f7`。

**① 霜渐本体（官方原文逐字，两版一致）**
- 名词注释 `1525587819479330816`：「【霜渐效应】**附加时，会对目标造成冷凝伤害**」「基础最大层数为 10 层，**层数越高，其造成的伤害越高**」「达到最大层数时目标被冰冻并移除自身层数」；教程百科 `1540120654313078784`（2026-08-26）逐字相同。
- **倍率查不到**：官方两版 + 「霜冻效应」条目 `1529963922940780544` + 绯雪 `1108.json`（21 处霜渐全是附加描述，102%/488% 那个是**霜冻**的异常倍率）+ 洛瑟菈 `1109.json`（只有 80%/60% 加深与 8% 减抗）+ 社区（游侠/百度百科/wuthering.gg/NGA 转述）—— **没有一个给「每次附加造成多少冷凝伤害」**。
- 落地（**通用、不认角色名**）：`XIANGJIAN_BODY = {on:false, ratio:1.0, elem:"冷凝"}` + `xiangjianOn()` + `xiangjianApplyDamage()`；挂载点 `TL.applyEffects`（`eff==="霜渐效应" && xiangjianOn()` → **按附加层数逐层结算**，明细 `applyDmg:true`）；总开关 **`FEATURES.xiangjianBody` 默认 false**。口径：层数缩放复用 `effectLayerMult`（每层 +0.81）｜不吃属性增伤｜不能暴击｜**计入效应伤害 `effTotal`、不进直伤 KPI**（C321 的「KPI 关/开逐位相同」就是证据）｜满层那一次按 10 层算再冰冻清零（C322 层数轨迹 `1…10→1→2→1`）。
- 洛瑟菈：**恢复 `ls_c2_gndeep`**（`effectdeep`/`effect:"霜渐效应"`/0.80/`onlyMode:"霜渐"`，v364 曾因「无落点」删除）；**新增 `ls_yy_gndeep`**（延奏【蒙太奇】60%/30s，全库此前 0 条）；**补齐 4 条霜渐来源**（`变01` 剪辑、`变11` 硬切 无门；`e21` 追光、`a11` 遗忘 `effectMode:"霜渐"`）—— 此前她一条 `applyEffect` 都没有，本体接通也产不出霜渐。副作用（属原文）：照亮她的**雪落无声之愿** `onEffect`，她的固定轴 17,412 → **20,875（+3,463）**。
- 绯雪：9 条来源 B2 已在位，只核未改。固定轴 8 行：直伤 **19,659（开关前后一位不动）**、效应伤害 **0 → 23,142.775**（10 次附加）；加洛瑟菈延奏 → 37,028.440（×1.6）；再加 C2 → 55,542.660（×2.4 = 1.6+0.8 加算）。
- **顺带修两处**：① `effBoostOf()` 补 `onlyMode` 门（此前只有直伤 buff 在 `hit()` 里卡过模态，效应加深会跨模态误给 → 声骸模态下洛瑟菈 C2 的 80% 会被白吃）；② `healAccAdd()` 在「治疗量为 0」时连**跳数一起丢**（守岸人 r01 显示 0 跳）→ 改成「多跳即使量为 0 也记跳数」，`ticks=1` 且量为 0 仍不记（与 v392 逐位一致）。

**② 四条持续治疗按原文补跳数（62 号 §4.2 结清）**
- **卜灵 延1**「每秒…持续16秒」→ `per:1, ticks:16`；**守岸人 r01**「每3秒可触发1次 × 星域30秒」→ `per:3, ticks:10`；**维里奈 延1**「每秒…持续6秒」→ `per:1, ticks:6`；**莫宁 r01**「谐振场25秒…每3秒1次」→ `per:3, ticks:8`（25÷3 取整＝8，原文未给取整方式，登记）。
- **维里奈 r2（光合标记）判定「标记驱动」不补**：原文是「攻击命中携带光合标记的目标时协同攻击+回血，每秒可触发1次」——跳数 = 轴里命中带标记目标的次数，没有「持续 M 秒 ÷ 每 N 秒」，套 10 跳就是拍数字。
- 套装「治疗时」窗口也按跳数走（本轮改）：`隐世回光/星构寻辉` 的窗口 = **首跳 → 末跳 + 套装时长**（瞬时治疗仍是 `t → t+dur`，C324 反向自证 `ticks=1` → `[2,32]`）。
- 这 4 条**治疗量仍是 0**：原文按「% 攻击」（卜灵 18%/维里奈 19%）或没给量，而 `heal` 只有固定值/生命% → 62 号 §7-2 的待办仍在（跳数已对，量等公式）。

**③ 基线变动（唯一来源＝治疗跳数，不是霜渐）**
- **今折守 1,096,112 → 1,091,342（−4,769.670）**：守岸人 r01 治疗 10 跳 → 隐世回光窗口 **4.8→57.8 变 7.8→57.8**（首跳 t+3），5 行命中不再吃 15% 攻击 —— 5.2s 折枝 a11 **−236.200**｜6.2s 折枝 a11 **−271.630**｜6.4s 今汐 变1 **−1,911.773**｜7.0s 今汐 e11 **−2,056.705**｜7.2s 折枝 a11 **−293.361**，相加逐位吻合（探针 `.jxai\tmp\b12d\probe_heal.mjs`）。62 号探针当时给的 −2,302.599 只算了「起点推后」，本轮按「首跳→末跳+时长」实现后实测 −4,769.670。
- **赞菲光 2,393,655 一位没动**（守岸人不在队；霜渐不进直伤；洛瑟菈/绯雪不在队）。

**④ 结果（实测）**
```
测试 323 → 327 项全绿（+C321 附加即结算/默认关 / C322 层数缩放+满层清零+ratio 反向自证 / C323 洛瑟菈 60%/80% 落点+模态门 / C324 四条跳数+窗口反向自证）
基线 今折守 1,091,342 ｜ 赞菲光 2,393,655 ｜ 基准卡 756/756（重锁 5 张：rotation/守岸人@c0,c1,c3,c6 + plan_jin 镜像）
migrate 1418 行 0 差 ｜ schema S1~S5 全 H=0（S3 W74 / S4 W1，与 v392 同）｜ audit ⑥=0 ⑦=0 ｜ scale-basis 0 ｜ 27 号重跑（BUFFS 488 / 分级 A1·B14·C10·D35 不变）
改 3 处既有测试：C5 基线常量、C290/C291/C294 的今折守 KPI 快照（726113→721344 / 1096112→1091342 / 868421→863651 / 1200471→1195701，层数与驭时窗口一位没变）
```

**⑤ 给后续会话**
- ① **开霜渐本体只改两处**：`XIANGJIAN_BODY.ratio = <用户给的数值>` + `FEATURES.xiangjianBody = true`（控制台 + `recalc()`）。**不要**在数据里给某个角色写「霜渐伤害 +X」，走 `zone:"effectdeep"` + `effect:"霜渐效应"`（洛瑟菈两条就是这么写的），`onlyMode` 会卡模态。
- ② **`nowActive` 只按时间窗过滤**，不是「已生效」的最终判据：直伤 buff 在 `hit()` 里卡 `onlyMode`，效应加深在 `effBoostOf()` 里卡（本轮补的）。以后新写「效应伤害」类 buff 记得这条。
- ③ **治疗跳数**：`heal.ticks` 一处控制「治疗量 + 治疗触发窗口」；套装窗口现在 = 首跳 → 末跳 + 时长。
- ④ **下一批建议做绯雪【万世霜天】的霜冻效应**（63 号 §6 N2/N3）：那是她整条主线的真正核心（附加即按上限层数结算 + 102%/488% 异常倍率 + 霜结 + 可视为霜渐），也是洛瑟菈 C2 的 80% 之后最大的一块。
- ⑤ 观察项（未改）：套装 `onEffect` 触发**滞后一拍** —— 洛瑟菈 e21 在 t=0.8 附加霜渐，`xlls_p5a/p5b` 从 t=2.2 才开始（`TL.triggerBuffs` 读到的 `appliedEffects` 是上一事件后的状态）。


### 一.eu 2026-11-18 · v394 异常效应倍率换**权威公式**（3674×f(n)，一张表 + 一个函数）（**今折守一位没动 1,091,342 ｜ 赞菲光 2,393,655 → 2,392,877**）

**依据**：用户 2026-11-18 07:26 给的六条异常效应倍率公式 + 霜渐各层倍率截图（bilibili）。报告 `机制交流\65-异常效应倍率公式落地报告.md`。

**① 通用前置（权威式）**：`最终异常伤害 = 3674 × f(n) × 防御修正 × 抗性修正 × (1+异常伤害提升) × (1−目标减伤)`。
　　3674 = **90 级异常效应基础值**；f(n) = 相对它的**总倍率**（不是「层数斜率」）。

**② 六条公式（全库唯一出处：引擎 `EFFECT_F_MULT` 表）**

| 效应 | 公式 | 机制 |
|---|---|---|
| 聚爆（热熔） | `0.1254n² − 0.5554n` | 叠满上限一次性范围爆炸、清空层数（10 层 6.986 / 13 层 13.9724） |
| 霜渐（冷凝） | `f_10 × (0.01795n² − 0.0795n)`，**f_10 = 2.0377**（截图 10 层 203.77%） | 每叠 1 层即时结算 1 次「当前层数」伤害；满层清空并冰冻 |
| 光噪（衍射） | `0.2439n + 0.0561` | 每 3 秒 1 次，结算后 −1 层（n=1 → 0.30、n=10 → 2.4951） |
| 风蚀（气动） | n=1 → `0.45`；n≥2 → `1.125n − 1.125` | 每 3 秒 1 次，层数不变（n=3 → 2.25 / n=6 → 5.625 / n=9 → 9.0） |
| 电磁（导电） | `(0.1587n + 0.0367) × (1 + 0.1m)` | 每 3 秒 1 次（用户表写 5 秒，见④）、结算后层数 floor 减半；m = 【电磁爆发】层数 |
| 虚湮（湮灭） | 无直接伤害，减防 `0.02n` | 3 层 −6% / 6 层 −12%（**本来就一致，未改**） |

**③ 结构改造（不是六处硬编码）**
- 新增 **`ANOM_BASE_90 = 3674`**、**`ELEC_BURST_GAIN_PER_STACK = 0.1`**、**`EFFECT_F_MULT`（六条 f + why）**、**`effectF(name, n, m)`（查表 + 负值夹 0 + 未登记 = 0）**、**`anomBase(lv)`**。
- **物理删除三件旧近似**：`EFF_LV_BASE = {90:1133.4}`、`effLvBase()`、`effectLayerMult()`（每层 +0.81 / 风蚀 +2.5 的逐效应斜率；grep 已 0 处）。
- `effectHitDamage(name, stacks, lv, enemyLv, elemRes, boost, defIgn, multScale, burstStacks)` —— 第 9 参是本次结算的【电磁爆发】层数；`multScale` 语义不变（心的 C1 42%×霆心域层数 / C3 1500%）。
- **电磁爆发统一**：v371 的占位 `ELEC_BURST_PER_STACK = 0.81`（整体 ×(1+0.81m)）删除 → 公式内 `(1+0.1m)`；`TL.dotStep` 只把「第一跳」的爆发层数喂进去。
- **霜渐本体统一**：`XIANGJIAN_BODY.ratio`（占位 1.0）删除 → `XIANGJIAN_BODY.f10 = 2.0377`，`xiangjianApplyDamage()` 走统一表。**总开关 `FEATURES.xiangjianBody` 仍默认关**（截图与公式的 n=1..9 冲突，等用户裁定）。
- `rr.full` 判据从 `kind==="burst" || elemCoef` 收成 `kind==="burst"`（满层一次性结算只有聚爆；霜渐满层那次已在「附加即结算」里算，防双算）；`elemCoef` 字段留在数据里但**不再参与计算**。

**④ 两条口径冲突（都登记在 65 号 §5，没自己选）**
- **霜渐 n=1..9**：截图是严格线性 `4.58 + 19.92n`（1 层 24.50% … 10 层 203.77%）；公式是二次多项式（n≤4 为负、n=9 → n=10 从 1.5047 跳到 2.0377）。**只在 n=10 重合**，最大差 93.7 个百分点。→ 公式进表（权威），负值夹 0，开关默认仍关。
- **电磁结算间隔**：本引擎 3 秒（40 号 §2 核过）；用户表写「每 5 秒」。→ **保持 3 秒**，待裁定（改成 5 秒会连带 4 条既有测试的结算落点：C205 心 C3 / C235 卜灵阵 / C296 漂电 e11 的 4.5s）。
- 风蚀上限（基础 3 / 千咲 6）未按公式覆盖到 9 层；截图 11~13 层那一列（`×(4/3,5/3,2)`，另一套斜率）未建模。

**⑤ 基线变动（唯一来源 = 光噪 f(1)）**
- **今折守 1,091,342 一位没动**：三人不附加任何异常效应（`effTotal = 0`、`effDetail` 0 条）。
- **赞菲光 2,393,655 → 2,392,877（−778）**：效应伤害**全是光噪**、共 **22 条**、全部带 `convert`（赞妮【焰光】附加即结算）+ **层数都是 1**。f(1) 从旧 `1133.4/3674 = 0.30849` 变成公式 `0.30` ⇒ 比值 **0.972473**；Σ效应伤害 **28,249.63 → 27,471.98**（−777.65）⇒ KPI −778（四舍五入）。直伤 0 行变化。探针 `.jxai\tmp\probe65.mjs`。

**⑥ 结果（实测）**
```
测试 327 → 334 项全绿（+C325 光噪 / C326 风蚀 / C327 电磁（含爆发 ×(1+0.1m) 走真实 DOT）/ C328 聚爆（含 13 层）/ C329 霜渐 / C330 虚湮减防（散华 a1 观测点，避开自带 8% 无视防御）/ C331 唯一入口+未登记=0）
基线 今折守 1,091,342 ｜ 赞菲光 2,392,877 ｜ 基准卡 756/756（数值真变的只有 rotation/plan_zanfei；manifest relock 记原因）
migrate 1418 行 0 差 ｜ schema S1~S5 全 H=0（W 未新增）｜ audit ⑥=0 ⑦=0 ｜ scale-basis 0 ｜ 27 号重跑（BUFFS 488 / 分支 22 角色 / 分级 A1·B14·C10·D35 不变）
改 4 条既有测试：C5 基线常量、C221（0.81→0.1）、C322（斜率→多项式 / ratio→f10）、C323（观测轴改 8 层，1 层公式为负没有可比数）
同步 baseline-gen.mjs 的 testBaseline → 1091342 / 2392877（v381 那个漏同步的坑，这次一并改了）
```

**⑦ 给后续会话**
- ① 以后**只改 `EFFECT_F_MULT` 那张表**，别再往 `effectHitDamage` 里塞系数；未登记效应 = **不造成伤害**（不再兜底 0.81）。
- ② 霜渐/聚爆的低层为负是公式本身的性质 → `effectF()` 夹 0；新效应如果也是多项式，记得同一条。
- ③ 电磁爆发提升值改在**公式内**（`(1+0.1m)`），别再在外层乘 `multScale`（v371 的写法已删）。
- ④ `manifest.relock.history` **上限 10 条**：本轮连跑两次重锁，把 v390 那条 181 项 oldValues 挤出了窗口（数据本身仍在 60 号报告 §…… 与 AGENTS 表里）。

### 一.ev 2026-11-18 · v395 **异常效应修订**（聚爆基准修正 + 霜渐分段线性且本体默认开 + 电磁间隔 5 秒 + 风蚀上限来源叠加）（**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：用户 2026-11-18 修订表（数字助理 18:02 派单）。报告 `机制交流\66-异常效应修订与风蚀上限报告.md`。结构没动（仍是一张表 + 一个函数），**只改值 + 一条间隔 + 一个开关 + 一处上限算法**。

**① 六条公式的最终实现值（`EFFECT_F_MULT`，n=1/5/10）**

| 效应 | 公式 | n=1 | n=5 | n=10 | 变化 |
|---|---|---:|---:|---:|---|
| 光噪 | `0.2439n + 0.0561` | 0.30 | 1.2756 | 2.4951 | 0 |
| 风蚀 | `n=1→0.45；n≥2→1.125n−1.125` | 0.45 | 4.5 | 10.125 | 0 |
| 聚爆 | **`0.1032n² − 0.457n`** | 0（−0.3538 夹 0） | 0.295 | **5.75**（575%） | 旧 0.358/6.986 |
| 霜渐 | **`1≤n≤10 → 0.1992n + 0.0458`；`n≥11 → 0.6792n − 4.7543`** | **0.245** | 1.0418 | **2.0378** | 旧 0/0.10443/2.0377 |
| 电磁 | `(0.1587n+0.0367)(1+0.1m)`，**间隔 5 秒** | 0.1954 | 0.8302 | 1.6237（m=10 → **3.2474**） | 公式 0；间隔 3→5 |
| 虚湮 | 减防 `0.02n` | 0 | 0 | 0 | 0 |

其他点：聚爆 n=13 = **11.4998**（≈1150%）｜霜渐 n=11/12/13 = **2.7169 / 3.3961 / 4.0753**（与截图逐层吻合；分段点 10↔11 有 33% 台阶，是原文如此）｜风蚀 n=12 = **12.375**。

**② 霜渐本体正式开启**
- `FEATURES.xiangjianBody` **默认 false → true**（`XIANGJIAN_BODY.on = true` 兜底）；`XIANGJIAN_BODY.f10` **删除**（归一化点不需要了）。
- 四点口径全部有测试：① 每叠 1 层即时结算 1 次当前层数（C321：6 条、层数 1→6）② 满层清空+冰冻（C322：层数 1→…→10→1→2→1）③ **一轮总伤 = Σf(1..10) = 18,434.1675**（C322 逐位相等）④ 不吃属性增伤/不能暴击（C322 注入 elem+100%/crit+50%/cdm+100% → 直伤 3,188→11,643，霜渐一位不动）。
- 前后数字：**绯雪** 直伤 19,659（不动）｜效应伤害 0 → **18,434.167496**（10 次；+洛瑟菈延奏 ×1.6 = 29,494.66799、再叠 C2 ×2.4 = 44,242.00199）；**洛瑟菈** 直伤 20,875（不动）｜效应 0 → **2,152.214088**（0 链）/ **3,873.985359**（2 链）。旧值 23,142.775 / 2,705.388 / 4,869.698 作废（斜率口径从「每层 +0.81」换成用户分段线性）。

**③ 风蚀上限：按「来源叠加」，不写死也不封顶**
- 原实现列清（用户要求）：① 基础上限 `EFFECT_MECH.风蚀.maxStacks = 3`（项目假设，40 号 §6.2）② 千咲 `upExtra = 3` + `teamHasQX = axisChrs.has("千咲")`（**近似常驻**，原文是延1 命中后 15 秒）③ 电磁爆发另有一套 `ELEC_BURST_UP_EXTRA=3`（不在风蚀这条路上）④ 数据 `zone:"effCap"` → `effCapOf()` → `effectMaxStacks()` 相加。
- **补上缺的第三个来源**：`effcap_yzz`（漂泊者-气动 = 风主，延奏【流风回响】「攻击命中后，使目标【风蚀效应】层数上限增加3层，持续10秒。该效果无法叠加」→ skill:"延1"、dur:30、team）。全库此前 0 条。
- **12 层实测**（C332）：基础 3 + 千咲 3 + `effcap_ktxy` 3 + `effcap_yzz` 3 = **12**；真实轴真的叠到 12 层，**f(12)=12.375、那次结算 19,986.229434**；缺风主 → 9、缺千咲 → 9、都缺 → 6。
- 新增 `effectCapBreakdown(name, teamHasQX, activeBuffs)`：只做拆解（base/qianxiao/items/effCap/total），不参与计算。

**④ 基线 / 校验（实测）**
```
测试 334 → 335 项全绿（+C332；重写 C321/C322；改 C328/C329/C327；重排 C205/C235/C296）
基线 今折守 1,091,342 ｜ 赞菲光 2,392,877（两条一位没动）｜ 基准卡 756/756、**零重锁**
migrate 1418 行 0 差 ｜ schema S1/S2/S3/S5 全 H=0（S3 W74 未增）｜ audit ⑥=0 ⑦=0 ｜ scale-basis 0 ｜ 27 号重跑（BUFFS 488→489 / 分支 22 角色 / 分级 A1·B14·C10·D35 不变）
```
- **为什么零重锁**（不是没测到）：基准卡比的是**直伤**（`expect.cum` + 逐命中行 `dmg`），本轮改的全是**效应伤害**与**风蚀上限**；含相关效应的卡（卜灵 4.5s 轴、卡提希娅 5 行轴、漂泊者-气动@c0~c6）轴里都没踩到第一次结算/满层点；**绯雪/洛瑟菈没有基准卡**。

**⑤ 给后续会话**
- ① 改倍率**只动 `EFFECT_F_MULT`**；改上限**只加 `zone:"effCap"` 条目**（带 `effect`/`value`/`chain`/`skill`）；两者都别再往函数里塞特例。
- ② 霜渐低层不再是 0（分段线性全正）→ 以前「轴要叠到 ≥5 层才有可比数」的写法（C323）不再必要，但保留无害。
- ③ **电磁间隔 5 秒**是新的落点基准：新写电磁相关测试时，「第一跳」在 `附加 + 5s`（不是 3s）。
- ④ 千咲那 +3 与风主那 +3 的「攻击命中后」都没逐命中建模（在队 / 窗口近似），要精确得先有「命中后挂窗」的原语。

### 一.fc 2026-11-18 · v402 **迁移批 2-5：2c 收尾（陆·赫斯 C6 / 爱弥斯同步率）+ `buff[].from` 校验**（**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 20:20 派单（64 号 §5 批 2 的 2c 最后 2 处 + 72 号 §2.1 登记的死引用）。报告 `机制交流\73-迁移批2-5报告.md`。
**性质**：两处都是**等价迁移**；`buff[].from` 那条是**校验盲区加固**（v400 的 S2 单数 `when.skill`、v402 的 `buff[].from`，同一族）。

**① 陆·赫斯 C6（64 号 4472）—— 「对有【集谐·干涉】的目标视为额外 +2 层」**
- 旧内联（`Engine.Damage.hit` 里最后一段角色分支）`fin += 2 * harmBoost * 0.0012` → `DATA_STATES.陆·赫斯` 一条
  `before` 规则：`chainMin:6` + `if:"target['集谐·干涉'] > 0"` + `add:{ final:"2 * harmBoost * 0.0012" }`。
- **新通用表达式变量 `harmBoost`**（= 角色【谐度破坏增幅】= `ECHO_CONFIG.harmBoost`，缺省 10）：
  `_fn` 变量表 + `_env` 默认值 + `Mech.hitAdds` 传 `_harmBoostOf(chr)`（与 `hit()` 里 `_hb` 的兜底逐字同源）。**不认角色名**。
- **口径边界**：旧判据是「targetState 里有这个键」，新判据是「层数 > 0」—— 全库写【集谐·干涉】的两条路径（清宵心识锁定 / 集谐·偏移转换）都 ≥1 层。
- **等价证据（指纹照不到 → 另写探针）**：`.jxai\tmp\b5\probe.mjs` 构造 `targetState` 后直接调 `Engine.Damage.hit`，
  **8 组 0 差异**：6 链有干涉 `final 1.048` / 无干涉 `1.024`（Δ **0.024** = 2×10×0.12%）、0/3 链有干涉也是 1.024、
  增幅 25 → Δ **0.06**、增幅 0 → 1.000、增幅未填 → 兜底 10、增幅 40 → 1.192。存档 `_backup\v402-迁移批2-5\fp-删前\探针-改前/改后.json`。
- 测试 **C340**（差分法 + 反向自证：`chainMin` 改 9 → Δ0）。

**② 爱弥斯【同步率】/【共鸣率】（64 号 5995）—— 两个引擎对象搬进声明**
- 旧：`aimSync`/`aimReso`（`aimChr ? {value:0} : null`）+ 4 处内联（对象定义 / 轴行手填 / 每事件推进 / `LAST_RES` 输出）。
- 新：`DATA_STATES.爱弥斯.res.sync/reso` + **5 条规则**（manual 手填 2 条；`z02/z12` `gain:"min(100, res.sync + 100) - res.sync"`；
  `e01/e11` `take:"res.sync >= 100 ? 100 : 0"`；`r31` `set{sync:0, reso:0}`）。
- **三条口径要点**：① **这 5 条不带 `mode === '震谐'`**（旧对象只要她在队就存在，聚爆模态下照样推进）
  ② **`max` 写 1e6**、上限走 `min(100, …)` 差值表达式（旧代码只夹这一处，**手填前置不夹**）
  ③ `take` 复刻「不满不消耗」。`LAST_RES.aimSync/aimReso` **键名保留**、值改读声明态（`_aimView()` 多返回 sync/reso）。
- **等价证据**：同一支探针 **12 组 0 差异**（`sync`/`reso` 终态 + 每条 hit 的 `t/sid/dmg/buffs` 全串）：基础序列 / 只有 e01 / 连打两次 /
  6 链 32 命中 / **聚爆模态** / 前置 100 / 前置 50（终态 **50**）/ r31 前置 100 / 勾满足两档 / z02→前置 50 / 前置 100 再 e01。
- 测试 **C341**（残留 0 处 + 规格 + 7 个终态点含 `z02+z12 → 仍 100` 的 clamp + 反向自证）。

**③ `buff[].from` 死引用校验（72 号 §2.1）**
- `schema-check` **S2 新增**：`from` 必须能在静态 BUFFS 里找到，否则**硬错误**；登记字段 **`fromDeadRef`/`fromDeadWhy`**
  （故意与 `when.skill` 的 `deadRef` 分开：二者可能落在同一条规则上）+ **双向断言**（登记了却真的存在 → 也是硬错误）。
- 全库重跑**只暴露 6 条**：`DATA_STATES.莫宁` 两条「进广域」规则的 `mo_r1_crit/cdm/fix`（条目 v366 Q8 按原文删除）。
  判明**无用途**（谐振场原文只有 25s / 解放伤害 / 每 3s 治疗 / 偏谐 +50% / 抗打断）→ **删掉这 6 条引用**；无其它新问题，S2 登记清单仍为空。

**④ 校验**：**344 项全绿**（+C340/C341）、两条基线**一位没动**、基准卡 **859/859 零重锁**、指纹 **2502 行 0 差异**
（行数不变是正确的：无新增轴）、schema **S0~S5 全 H=0**（S3 W74 / S4 W1 不变）、audit **⑥=0 ⑦=0**、scale-basis **0**；
27 号 **机制分支 33 → 31 处 / 16 角色**、角色查找族 11 处（不变）、静态 BUFFS **491（不变）**、分级 **A1/B13/C11/D35（不变）**。
★ 陆·赫斯仍在名单里 —— 剩的是 `expandAuto` 的「空11 → a21 引爆」= 2a 的 4638（看具体行，别看名字）。

**⑤ 还剩**：**2c 清零**；D2 剩 **2a 5 + 2b 14 + 2d 4 = 23 处**。下一小批建议 **露西 C2 + C3**（顺带清 67 号 §6-E1「SQL legacy 回退不完整」），
随后 丹瑾 C2（`buff[].off` 已就绪）+ 陆·赫斯 a21 / 穗穗 C2；守岸人星域、漂湮 C5 各单独一批（会动数字）。**提交 `6f61687`**，备份 `_backup\v402-迁移批2-5\`（pre / post / fp-删前）。

### 一.fb 2026-11-18 · v401 **迁移批 2-4：莫宁 3 处搬净 + 仇远 C6 按原文接通**（**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 20:02 派单（64 号 §5 批 2 的 2c 残项 + 71 号 §3.1 登记的死引用）。报告 `机制交流\72-迁移批2-4报告.md`。
**性质**：**莫宁 3 处 = 等价迁移**（不新增原语，只给 `erConv` 补 `base` 门槛）+ **仇远 C6 = 按原文改正**（会动数字，验收口径不同）。

**① 莫宁 3 处（引擎内联 3 → 0，`DATA_STATES.莫宁` 现在是唯一实现）**
- **r11【临界协议】**「共鸣效率大于 100% 时，每超过 1% 使该技能造成伤害的暴击 +0.5%（上限 80%）、暴伤 +1%（上限 160%）」
  → 静态 BUFFS **`mo_crit_proto` / `mo_cdm_proto`**：`skill:"r11"`、`dur:0`（只作用于本击）、
  `erConv:{base:100, per:1, gain:0.5/1, cap:80/160}`、`nameTpl` 带 `{v:1}`/`{er:0}`（与旧内联逐字同名，指纹行会比 buff 名）。
- **谐振场/强谐振场 r01/r11**「持续 25 秒、范围内全队偏谐值累积效率 +50%」→ `field:{harm:"t + 25"}` 规则（与 变1/z11 同一口径，25 = `HARM_GAUGE.fieldDur`）。
- **z21 观测标记（30 秒）+ C1 干涉标记（20 秒）** → 两条 `phase:"after"` 的 `target` 规则（干涉那条 `chainMin:1`）。
- **逐位等价：删前 / 删后 `migrate-fingerprint 莫宁 仇远 --rows` **206 行逐字相同（0 差异）**（比整行：t/sid/伤害 12 位/倍率/类型/buffIds/buff 名）。存档 `_backup\v401-迁移批2-4\fp-删前\`。
- **跨系统桥（保留 + 写清边界）**：`干涉标记 → 两条全队 buff`（要读 `panelEROf()` 面板共鸣效率）仍在引擎；
  边界三段写进 `DATA_STATES.莫宁.note`：**目标状态由数据侧写 / 引擎只读 / 为什么不能搬（缺 `panel.er` 原语，属批 3）**。
- **顺带登记一个既有死引用**：那两条「进广域」规则的 `buff:[{from:"mo_r1_crit"/"mo_r1_cdm"/"mo_r1_fix"}]` 指向的条目
  **v366 已按原文删除** → `_writeBuffs` 里 `if(!src) continue` **静默跳过**（`schema-check` 不查 `buff[].from`，建议下一批补校验或直接删）。

**② 仇远 C6 **按原文改正**（会动数字）**
- 原文（1411 mingzuo C6）：「退出【淋漓醉墨】状态**且为队伍中登场角色时**，造成自身 600% 攻击的**气动**伤害，**该伤害视为声骸技能伤害**」。
- **正确触发点 = 「退出状态的那一刻」（他下一次登场命中）——不是变奏、也不是 `z31`**（变奏只是攒挑灯问剑 400 的途径之一）。
- 实现：新增 `res.exitPend`（退出那条 pre 规则置位）→ `after` 规则 `if:"res.exitPend"` + `append{skill:"q01", times:1, mult:600}`
  （借 q01 = 声骸技能·气动，让【竹照】的声骸技能 +30% 与 C2 的加深 30% 照原文吃上）+ `clear:["exitPend"]`；**`deadRef`/`deadWhy` 登记已删除**。
- **逐行数字**：链 6 `12.0 a01 464.6391 + ★q01 10,109.1438`、`26.0 a01 464.6391 + ★q01 10,109.1438`
  → **15,548.0649 → 35,766.3525（+20,218.2876 = 2 × 10,109.1438）**；**链 0 九行一位不动（11,354.2326）**。
  探针 `.jxai\tmp\b4\probe-cy-after.mjs`；与 70 号 §5.4 的量化**逐位一致**。
- **已登记的原文限制**：原文还有「挑灯问剑耗尽时提前退出」，但引擎没有「消耗挑灯问剑」的通路 → 现在只有 8 秒到点这一条退出路径
  （`exitPend` 挂在「退出」规则上，将来接上消耗会自动跟着走）。

**③ 引擎 2 个通用能力（26 号 §4.12 D37/D38）**
- **`erConv.base`**（可选门槛，缺省 0 → 守岸人星域那两条一位不动）；**`nameTpl` 支持 `{v:N}/{er:N}` 小数位**。
  ★ **口径坑**：`per/gain/cap` 全是**百分数口径**（`cap:80` = 80%，不是 0.8）—— 写成 0.8 不报错、只是算错，靠指纹抓。
- **`dur:0` 的静态 BUFF = 「只作用于本次命中」**（等价旧内联的 `nowActive.push`）；**别用 `dur:1`**（会让 1 秒内后续命中白吃）。

**④ 校验**：测试 **340 → 342 项全绿**（+**C338** 莫宁三处（引擎残留 0 / 三档 ER 自洽 / `dur:0` 不外溢 / 谐振场 ×1.5 / 处决后两条标记，2 处反向自证）、
+**C339** 仇远 C6（规格 / 两次退出 / 0 链 0 段 / 只进不出 0 段 / 摘掉 `exitPend` 回到旧值）；改 C334（仇远规格 `q01`、`变1` 不再追加）与
C336（`deadRef` 清单 1 → **0**，并断言仇远声明里无残留））；两条基线**一位没动**；基准卡 **858 → 859**（+`rotation/仇远@c6` pending、**零重锁**；
生成器新能力 `rotation.extra`）；指纹 **2490 → 2502 行 0 差异**（仇远轴 +4 行 = C6 真实触发路径 ×3 链）；schema **S0~S5 全 H=0**；
audit ⑥=0 ⑦=0；scale-basis 0；静态 BUFFS **489 → 491**；分级仍 A1/B13/C11/D35。

**⑤ 27 号口径修正（本批新发现）**：莫宁 3 处搬净后旧正则仍抓到 1 处 —— 那是
`const moKey = [...axisChrs].find(c => chrCN(c) === "莫宁")`（跨系统桥找「在队那一格」），**不是机制分支**。
v401 起 `audit-coverage.mjs` 拆成两行：**机制分支 33 处 / 16 角色** + **角色查找族 11 处 / 11 角色** = 旧口径 44 处（历史 79/54/52/47 都是旧口径，未重算）。
→ **判断「搬干净了」看「机制分支 0 处」，不要看「正则 0 命中」。**

**⑥ 还剩**：D2 **2c 剩 2 处**（陆·赫斯 4472 / 爱弥斯 5995）＋ 2a 5 ＋ 2b 14 ＋ 2d 4。下一小批建议 **2c 收尾**，
随后 丹瑾 C2（`buff[].off` 已就绪）+ 露西 C2/C3；守岸人星域、漂湮 C5 各单独一批（都会动数字）。明细见 72 号 §8。

### 一.fa 2026-11-18 · v400 **迁移批 2-3：安可 C1（2 处）+ 尤诺（3 处）+ 修两个校验盲区**（**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 19:36 派单（64 号 §5 批 2-2b + 70 号 §5 的两个盲区）。报告 `机制交流\71-迁移批2-3与校验盲区报告.md`。
**性质**：`DATA_STATES` **等价迁移**（两人都是「状态机从零声明」）+ **工具层加固**（schema-check / 乘区词表）。不碰达妮娅/心/守岸人星域/丹瑾 C2。

**① 迁了哪 5 处（安可 2 + 尤诺 3）**
- **安可 C1【羊咩的童话书】**（1203 mingzuo[0]「普攻命中目标时，热熔伤害加成额外提升3%，可叠加4层，持续6秒」）：
  删 `anState` 状态对象 + 「过期→叠层→写/删 `an_c1_elem`」内联 → `DATA_STATES.安可`（3 资源 / 4 规则：过期清零 / 普攻叠层 / 写 buff / `off` 撤销）
- **尤诺【苍白死光的祝颂】+【满月领域】**（1410 skill[2] 逐字 + 固有【新衍】+ C2）：删 `ynState` + 三段内联（开窗 / e4 领域 / tick+写删两条 buff）
  → `DATA_STATES.尤诺`（5 资源 / **7 规则**：变奏开窗 / 解放开窗 / e4 领域 / 过期 / 0.5 秒涨层 / 写两条 buff / `off`）。
  **后四条必须 `anyChr:true`** —— 旧内联的 tick 块没有角色判断，队友事件也涨层（C53 就是靠守岸人 e01 打到 10 层）。
- 两人 `_meta` live/declared 31 → **33**，`pending` 只剩 达妮娅 / 心。

**② 逐位等价：102 行 0 差异**（安可 3 链 × 14 = 42；尤诺 3 链 × 20 = 60）
两侧对拍与「删前 `--legacy on --rows` 存档 vs 删后」**都**是 0；六条指纹与存档逐字相同
（安可 `039f84b3/4ef51c57/6b992bb4`、尤诺 `0c7bb804/9e75a121/c9ff3cb8`）。存档 `.jxai\tmp\b3\<角色>-pre.json`。

**③ 引擎新增 4 个通用能力（不认角色名，26 号 §4.11 D32~D35）**
- **`buff[].start/end` 可写表达式**（默认 `t` / `t+dur` 不变）—— 声明窗口要跟资源里记着的窗口同步。
- **`buff[].off:true` = 撤销一条 buff**（= 旧内联 `buffMap.delete`）—— 否则 `runSimulation().buffs`（覆盖率/⚙ 面板数据源）会留过期条目。
- 表达式环境补 **`floor/ceil/round/abs`**（「每 0.5 秒涨 1 层」要用 floor）。
- **`preAny` 环境改回实时资源**（v374 起传的是快照）—— 尤诺三条串联的跨角色规则必须能读到前一条刚写的值；
  既有 anyChr 声明（千咲 2 / 嘉贝莉娜 1 / 赞妮 1）互不读对方写入 → 全量校验一位没动。

**④ 修两个校验盲区（本批新增价值，比迁移更重要）**
- **盲区 1｜`schema-check` S2 不查单数 `when.skill`**（仇远 C6 因此漏掉）→ 现在 `DATA_STATES` 与 `DATA_MODS` 都查，并支持
  `deadRef:"<code>"` + `deadWhy` **显式登记**"明知不触发、本批不改数字"的死引用；**双向断言**（登记过期/不一致也报硬错误）。
- **盲区 2｜乘区词表三方不一致** → **新建 `data\枚举-乘区.js`（唯一来源）**：`add` 23 / `buffOnly` 6 / 派生的 `buff` 29 /
  `sideChannel` 3 / 派生的 `all` 32。引擎运行时按它记 `window.__ZONE_MISS`；`schema-check` **新增 S0 段**断言派生关系、
  断言 **「DATA_STATES 可用乘区 == 静态 BUFFS 可用乘区」（32 == 32）**、并**反查引擎源码两张 switch 的 case 列表**逐字对账；
  S1 静态 BUFFS 的 zone 判定改用 `all`（`fixLife`/`fixDef` 从"放行"变"报错"，全库 0 使用）、S5 的 `add/use` 改用 `add`（23）、
  新增 `buff[].zone ∈ all` 与 `emit[].zone ∈ buff` 两条校验。**以后加乘区：改词表 → 改引擎 → 过 C335，三处缺一不可。**

**⑤ 修完后新暴露的既有问题：只有 1 条（如实列清单，没改数据）**
- **仇远 C6**（`DATA_STATES.仇远.rules[6]`）`when:{skill:"变1"}` —— 他技能库里没有 `变1`（变奏是 `z31`）→ 自 v362 起从未生效。
  处置：加 `deadRef`/`deadWhy` 登记（不改数字），schema-check 双向盯住；按原文接通的量化 **+20,218.29/两次退出（基线 0 影响）**，等拍板。
- 其余 **7 类新校验全库 0 命中**（单数 when.skill（MODS）/ buff zone / emit zone / add 用了 buff 专属乘区 / 静态 BUFFS 用 fixLife·fixDef /
  词表↔引擎源码对账 / 运行期 `__ZONE_MISS`）。

**⑥ 校验**：测试 **337 → 340 项全绿**（+**C335** 词表单一来源（含 fs 读 HTML 抠两张 switch 对账 + 2 条反向自证）/
**C336** 单数 when.skill 死引用（含 deadRef 双向 + 反向自证）/ **C337** 两人声明化（规格/行为/2 条反向自证）；改 C180 的「未迁移角色」样例 尤诺→心）、
基准卡 **858/858 零重锁**、指纹 **2388 → 2490 行 0 差异**、schema **S0~S5 全 H=0**（S3 W74 / S4 W1 未增）、
audit **⑥=0 ⑦=0**、scale-basis 0。27 号：`chrCN(...)===` **52 处/20 角色 → 47 处/18 角色**、
已声明 **31 → 33**、分级 **A1/B14/C10/D35 → A1/B13/C11/D35**（安可 B→C；尤诺仍 D —— C1/C3 的「月相流转」窗口还是 needFlag，不属 D2）。

**⑦ 剩余 D2**：**27 处 / 10 角色**（70 号记 32 处，本批 −安可 2 −尤诺 3；注意 70 号 §8 的「2b 18 处」逐项相加是 19，差 1 是起算口径）。
下一小批建议 **莫宁 3 处**（2c），随后 丹瑾 C2（`buff[].off` 已就绪）+ 露西 C2/C3；守岸人星域、漂湮 C5 各单独一批。
**⑧ 备份 / 提交**：`_backup\v400-迁移批2-3\pre\`（10 个改前文件）｜提交见 `git log -1`。

### 一.ez 2026-11-18 · v399 **迁移批 2-2：D2 纯 append 三处（丽贝卡 C6 / 仇远 C6 / 相里要 C1）+ 全库「躺尸声明」排查**（**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 19:15 派单（64 号 §5 批 2 2a 的 3 处）。报告 `机制交流\70-迁移批2-2与躺尸声明排查报告.md`。
**性质**：**等价迁移**（只用 `append`），唯一新增的引擎能力是 `append.isBase`（通用开关，不认角色名）。不碰达妮娅/心、不碰守岸人星域（批 2d）、不碰丹瑾 C2（等 `unbuff`）、不碰 `team.*`/`tick`/`repeat`/`seq`/`panel.*`。

**① 迁了哪 3 处**
- **丽贝卡 C6**（7201）：「哒哒哒！(z31) / 砰砰砰！(z41) 期间额外 900% 导电、此次为普攻伤害」→ `append{skill:null, times:1, mult:900}`（`skill:null` = 沿用本次命中的技能条，z31/z41 的伤害类型都是普攻、属性导电）
- **仇远 C6**（7203）：「退出【淋漓醉墨】→ 600% 气动、视为声骸技能伤害」→ `append{skill:null, times:1, mult:600}`，**`when:{skill:"变1"}` 是照抄旧内联的**（⚠ 见 ②）
- **相里要 C1**（7159）：「万方法则额外 6 个衍构模体，各 8% 倍率、共鸣解放伤害」→ `append{skill:"e21", times:6, split:true, isBase:true, mult:"mainMult*0.08"}` + `log:{key:"xly", idx:true}`

**② 三条新纪律（写进 26 号 §4.10 D27~D31）**
- **`append.isBase`（新通用开关）**：append 的 `mult` 当**基础倍率**吃 `multBoost`（= `opts.overrideIsBase`）→ 相里要 6 链每段 51.056 → **89.8586**。反向自证在 C334（关掉 isBase 就掉回 51.056）。
- **`append.mult` 可写表达式，`mainMult` = 本次命中的技能倍率** → 写 `"mainMult*0.08"`，别抄成 51.056。
- **仇远 C6 的旧触发点 `变1` 在他技能库里不存在**（他的变奏是 `z31`）→ 这条 C6 **自 v362 起从未生效**。再叠加：`schema-check` 的 S2 **只查 `when.skills` 数组与 `append.skill`，单数 `when.skill` 是漏洞**（所以以前没报错）。本批按「等价迁移优先」1:1 搬运、**一个数字都没改**；按原文改挂「退出淋漓醉墨」的量化见 70 号 §5.4（**+20,218.29 / 两次退出，基线 0 影响**），等拍板。
- 另：`DATA_STATES` 的 `add` 只有 **23** 个乘区，静态 BUFFS/buff 有 **29** 个（`effectdeep/effect/multType/skillBoostMult/resBoost/utility` 只在 buff 侧）→ 写 `add` 会静默丢弃。

**③ 躺尸声明全库排查（本批新做，脚本 `.jxai\tmp\b2\scan-dead.mjs`，只读）**
- **真躺尸 4 条**：**达妮娅 3 条 `DATA_MODS`**（无 `DATA_STATES` → 永不求值；但行为由三段内联承担，数字没错）+ **仇远 C6**（触发点不存在）。**本批都不改**，清单与建议处置见 70 号 §5。
- **其余四类全库 0 异常**：`add/use` 乘区不在引擎表 0 处｜`buff/emit` zone 不认 0 处｜`res` 写而不读 0 个｜`target` 状态没人读 0 个｜`effectAdd` 无配对 0 处｜`effects` 效应名不合法 0 处。
- 只有 3 个**账本键没人读**（`agsNuting` / `mchC5` / `ylC6`，纯诊断字段，不影响数字）；`炽霞` 的空声明是 v362 的正确样板。

**④ 校验**：测试 **336 → 337 项全绿**（+**C334**：3 条声明在位/规格/行为/反向自证 A「清空 rules → 0 段」/B「isBase=false → 51.056」/「仇远技能库里没有 `变1`」）、基准卡 **858/858 零重锁**、指纹 **2299 → 2388 行 0 差异**（相里要新轴 75 + 仇远轴 20→34 + 丽贝卡 66 转单侧）、schema **H=0**（W74/W1 未增）、audit **⑥=0 ⑦=0**、scale-basis 0。
27 号：`chrCN(...)===` **53 → 52 处**（角色仍 20）、**「额外命中族 `_cnE ===」4 角色/4 处 → 2 角色/2 处**（剩露西 C2、漂湮 C5）、`DATA_STATES` 已声明 **29 → 31**（丽贝卡/相里要；`_meta.pending` 仍 达妮娅/心/尤诺）。相里要的「引擎分支 Y」是**正确状态**（剩 2 处是 v385 延奏追击的宿主识别，归 D4）。

**⑤ 逐位等价**：**175 行 0 差异**（丽贝卡 66 / 仇远 34 / 相里要 75），两侧对拍与「删前存档 vs 删后」**都**是 0；存档 `.jxai\tmp\b2\<角色>-pre.json` → 副本 `_backup\v399-迁移批2-2\`。
**⑥ 备份 / 提交**：`_backup\v399-迁移批2-2\pre\`（7 个改前文件）｜提交 **`b5cfd71`**。
**⑦ 剩余 D2**：**32 处 / 12 角色**（69 号写的「35 处 / 18 角色」角色数偏大，按 64 号 §4.2 逐角色数重算是 15 → 本批后 12）。下一小批建议 `安可 C1（2 处）+ 尤诺（3 处）`，随后 `莫宁 3 处`；守岸人星域与漂湮 C5 各单独一批（后者会动数字）。明细见 70 号 §8。

### 一.ey 2026-11-18 · v398 **迁移批 2-1：D2 首批 5 处声明化**（菲比/折枝/夏空 C6 + 珂莱塔 C3 + 丹瑾 C4，**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 18:56 派单（`机制交流\64-引擎角色分支盘点与迁移方案.md` §5 批 2 第一小批）。报告 `机制交流\69-迁移批2-1报告.md`。
**性质**：**等价迁移**，不新增任何原语（批 3 的事），不碰「先存档+模态」的 6 人（达妮娅/心/景燃/露西/丽贝卡/穗穗），不碰 `team.*`/`tick`/`repeat`/`seq`/`panel.*`。

**① 迁了哪 5 处（4 条 `append` + 1 条 `DATA_MODS`）**
- **菲比 C6**（7195）：「召唤镜之环时附带一次重击星辉」→ `append{skill:"z21", times:1}`（**倍率不覆盖** = 沿用 z21 自身倍率，与旧 `_mkE("z21", null, …)` 逐位一致）
- **折枝 C6**（7187）：「神来之笔 / 极意·神来之笔 → 额外一只白鹤 120%」→ `append{skill:"e11", mult:357.864}`（298.22%×120%）
- **夏空 C6**（7193）：「进入音律独奏（a4）→ 220% 气动、视为共鸣解放」→ `append{skill:"r01", mult:220}`
- **珂莱塔 C3**（7197）：「施放延奏致辞后额外一次 1032.18% 冷凝」→ `append{skill:"延1", mult:1032.18}`（**仍走 延1 技能条**，与旧内联一致）
- **丹瑾 C4**（4416）：「彤华≥60 → 缭乱/满能缭乱暴击 +15%」→ `DATA_MODS` 的 `{chainMin:4, when:{skills:[z11,z12], resLayers:">=60"}, add:{crit:0.15}}`（**条目 v362 就写好、一直没生效**，见 ③）

**② 五步流程（本批跑通的模板）**：① `migrate-fingerprint <角色> --legacy on --rows` 存档（`.jxai\tmp\b2\<角色>-pre.json`，副本 `_backup\v398-迁移批2-1\fp-删前\`）→ ② 写声明 → ③ 给旧内联**临时加 `legacyOn("<角色>")` 闸门**后两侧对拍 → ④ 删内联 + 进 `LEGACY_GONE` + 与存档再比 → ⑤ 登记。
**逐位等价：339 行 0 差异**（菲比 90 / 折枝 71 / 夏空 50 / 珂莱塔 52 / 丹瑾 76；两侧对拍另 249 行 0 差异，菲比 v397 已在 `LEGACY_GONE` 只能单侧）。

**③ 两条新纪律（已写进 26 号 §4.9-D24/D25）**
- **`DATA_MODS` 写了 ≠ 生效**：没有 `DATA_STATES` 条目时 `legacyOn` 恒 true → `Mech.initTeam` 不建 token → MODS 从不执行。所以「只有 MODS 的角色」的迁移动作 = **建空声明（`res:{} / rules:[]`，0 资源是正确结果）+ 删内联**。
- **「额外命中族」的内联从来没有 `legacyOn` 闸门**（`_cnE === "X"` + `_mkE(…)`）→ 「先声明再翻开关对拍」在这族上不可能成立（等于「内联+声明」双算）。必须先补**临时闸门**造出两侧。另：这一族用 `_cnE ===` 而非 `chrCN(...)===`，**27 号历史上一直少算**（本批起单列一行统计）。
- 其余四条（append 落点比旧 `_mkE` 早、`when.skill` 比 `sd.code||sd.id`、`buff` 原语只能写不能撤、同一事件多来源追加的账本序）见 26 号 §4.9。

**④ 校验**：测试 **335 → 336 项全绿**（+**C333**：5 条声明在位 + 规格 + 行为 + 丹瑾三档倍率 + 反向自证「清空夏空 rules → 追加段 0」；C180 的「未迁移角色」样例 丹瑾 → 达妮娅/尤诺）、基准卡 **858/858 零重锁**、指纹 **2050 → 2299 行 0 差异**（+4 条轴：折枝 71 / 夏空 50 / 珂莱塔 52 / 丹瑾 76）、schema **S1~S5 H=0**（S3 W74 / S4 W1 未增）、audit **⑥=0 ⑦=0**、scale-basis **0**。
27 号：`chrCN(...)===` **20 角色 / 54 → 53 处**（丹瑾 C4 那条）；**新增「额外命中族 `_cnE ===`」8 角色 / 8 处 → 4 角色 / 4 处**；`DATA_STATES` 已声明 **25 → 29**（顺手把赞妮/菲比补登记，`_meta.pending` 只剩 达妮娅/心/尤诺）。

**⑤ 备份 / 提交**：`_backup\v398-迁移批2-1\pre\`（5 个改前文件）+ `_backup\v398-迁移批2-1\fp-删前\`（5 人 pre/after 存档）｜提交 `b0b286c`
**⑥ 剩余 D2**：**35 处 / 18 角色**。下一小批建议 `丽贝卡 C6 + 仇远 C6 + 相里要 C1`（纯 append，3~4 h），随后 `安可 C1 + 尤诺`（2b 最小块）；守岸人星域单独一批（在预设队、是硬验收点）；**丹瑾 C2 与穗穗 C2 依赖新原语（撤销 buff / 事件驱动归属），推批 3**。明细见 69 号 §7。

### 一.ex 2026-11-18 · v397 **迁移批 1：删 D1 死代码 28 处 + 52 隐式条件点**（只做减法，**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 18:33 派单（`机制交流\64-引擎角色分支盘点与迁移方案.md` §2 D1 / §3.4 隐式点 / §5 批 1）。报告 `机制交流\68-迁移批1删死代码报告.md`。
**性质**：**只删死代码** —— `data\*.js` 零改动、D2/D3/D4 一处未碰、6 个新补卡角色（达妮娅/心/景燃/露西/丽贝卡/穗穗）一处未动。

**① D1 30 处：删 28 / 留 2。** 按角色：清宵 7/7、陆·赫斯 5/5、菲比 5/5、爱弥斯 4/4、莫宁 2/2、千咲 2/2、锁暝 **3/5**。
留下的 2 处 = 锁暝 C2「延1 → 下一位爆伤 +10%+6%/层」与 C3「变奏·闪裂/碎霆 → 额外 1 层同奏增益（每 25s）」：
卡口是 **`_cn === "锁暝"` + 链数**（不是 legacy 开关、不依赖 `suoRes`），今天确实在跑；`DATA_STATES.锁暝` 注释第 56~57 行明写「**C2/C3 的同奏侧写留在同奏系统（B9 统一收）**」→ 删了会改数字，归批 4。

**② 52 个隐式条件点清零**：9 个角色专属状态对象**物理删除** —— `zf`(赞妮)13 点、`mo`(莫宁)10、`feiState`(菲比)7、`luState`(陆·赫斯)6、`qingState`(清宵)5、`suoRes`(锁暝)4、`aimState`(爱弥斯)4、`qingRes`(清宵)2、`qxState`(千咲)1。
顺带删掉只为它们服务的：`ZANFEI_PASSIVE` 常量表、`zanfeiInit/Cap/Gain/Convert` 四个函数、`TL.applyEffects` 的第 8 参 `zf`。
**保留**：莫宁 `_moLive` 改为 `!!moKey && Mech.isLive("莫宁")`（它是「观测标记→干涉标记」的跨系统桥，26 号 §4.3 明写不进 DATA_STATES）。

**③ 开关表清空 + `legacyOn` 改判据**：`FEATURES.legacyRoleBranches` **25 个 `=false` 键 → 0 键（整表 {}）**；
`legacyOn(chr)` = 「**该角色有没有 DATA_STATES 声明**」（有→声明侧 / 没有→旧内联，**未迁移角色照旧**），另留「写 `true` = 临时关掉声明侧」的应急口。
★ **从本批起对删过旧内联的 8 个角色（清宵/锁暝/爱弥斯/陆·赫斯/莫宁/千咲/菲比/赞妮）写 true 不再是回退**（旧代码已不在），回退 = `git revert`（父提交 `e691a39`）。

**④ 等价性三层证据**：① 删前 `migrate-fingerprint --legacy on --rows` 存档 vs 删后 `--legacy off --rows` → **8 角色 1226 行逐位相同（0 差异）**（清宵 147 / 锁暝 128 / 爱弥斯 458 / 陆·赫斯 83 / 莫宁 164 / 千咲 56 / 菲比 96 / 赞妮 94；存档 `_backup\v397-迁移批1删死代码\fp-删前\`）② 858 张基准卡全绿 ③ C5 两条基线一位不动。
**工具**：`migrate-fingerprint.mjs` 新增 `LEGACY_GONE` 8 人名单（这 8 人只跑单侧并打印「旧内联已删（v397 批 1）」），总行数仍 **2050 行 0 差异**（单侧 1226 + 双侧 824）。

**⑤ 测试**：**335 项全绿，项数不减**；10 条改写（C31 改用 `Mech.initTeam` token / C178·C182 改「声明侧唯一实现」/ C180 新开关语义 / C181「声明删掉=什么都不算」/ C183·C202·C230 判据换 `legacyOn` / C244·C245 改「声明侧唯一实现 + 反向自证」），反向自证保留。

**⑥ 校验**：基准卡 **858/858 零重锁**、指纹 **2050 行 0 差异**、schema **S1~S5 H=0**（S3 W74 / S4 W1 未增）、audit **⑥=0 ⑦=0**、scale-basis **0**；
27 号重跑：**「引擎内联角色分支」22 角色 / 79 处 → 20 角色 / 54 处**（清宵、千咲整人退出该行），引擎状态对象 **12 → 5**（`daniaRes`/`xinRes`/`xinTxy`/`hg`/丹瑾 `resLayers`），分级 **A1/B14/C10/D35 不变**。

**⑦ 备份**：`_backup\v397-迁移批1删死代码\pre\`（9 个改前文件）+ `_backup\v397-迁移批1删死代码\fp-删前\`（8 份删前指纹存档）｜**提交**：`3637728`
**⑧ 剩余工作量（64 号全量）**：批 2（D2，40 处）约 50 h ｜ 批 3（5 原语 + D3，14 处）约 86 h ｜ 批 4（D4 去名 + 9 张表）约 16 h ｜ 可选 13 条轴约 15 h → **≈152 h 必需 + 15 h 可选**

### 一.ew 2026-11-18 · v396 **迁移批 0：6 个「无卡无轴」角色补覆盖**（+102 张基准卡 + 6 条等价指纹轴，**两条基线一位没动：1,091,342 ｜ 2,392,877**）

**依据**：数字助理 2026-11-18 18:14 派单（`机制交流\64-引擎角色分支盘点与迁移方案.md` §4.3 / §5 批 0）。报告 `机制交流\67-迁移批0覆盖补齐报告.md`。
**性质**：**只补覆盖资产** —— 引擎 HTML / `data\*` / `test-engine.mjs` **一字未改**，没有迁移任何分支。

**① 补卡（+102 张，全 `pending`、零重锁）**

| 角色 | 面板 | 单技能 | 吃/不吃 | 注入 | 多链输出轴 | 合计 |
|---|---:|---:|---:|---:|---:|---:|
| 达妮娅 / 心 / 景燃 / 露西 / 丽贝卡 / 穗穗（各） | 1 | 5 | 2 | 5 | 4（c0/c1/c3/c6） | 17 |

基准卡 **756 → 858**；manifest：`roles 45→51 ｜ cases 223→253 ｜ comps 125→137 ｜ units 213→243 ｜ rotations 149→173`。
「不吃」对照 6 张全部是 **×1.000000000 精确值**；「吃」实测：达妮娅 集谐延1 ×1.100000007 ｜ 心 电磁延1 ×1.200000047 ｜ 景燃 C4 护盾 ×1.101505777 ｜ 露西 C4 骇破偏移 ×1.079113926 ｜ 丽贝卡 固有攻击 ×1.081763020 ｜ 穗穗 C2 给触发者 ×1.158133079。

**② 补轴（指纹 1418 → 2050 行，+632，差异 0）**

| 角色 | 趟数 | 每趟命中 | 覆盖 |
|---|---:|---:|---|
| 达妮娅 | 8（**聚爆+集谐** × 4 链） | 28 | 虚质粒子>0 改写倍率/视为共鸣解放、r02 黯核 +150%/枚、C3 黯核满 +1200%、r31 蚀域 7 次、延1 聚爆加深 60% / 集谐给下一位、C2 聚爆热熔+50%/集谐谐度+20、C6 引爆、r21 熵变 |
| 心 | 8（**电磁+同奏** × 4 链） | 16 | 三形态、**霆心域**（进战 50 层 → e01 42%×层数 → r01 1500% → 踏月归心清零）、诸相同奏固有、延1「除心以外」、4 链全队全属性、同奏前置状态 |
| 景燃 | 4 | 18 | 每 1000 生命三处换算、命火单价×单位数、C3 阴阳交错 15 秒窗口内外、C4 护盾、C6 |
| 露西 | 4 | 17/17/18/18 | 骇破响应 ×1.65、C2 追加 450%（2 链起多 1 行）、SQL、C1/C3 |
| 丽贝卡 | 4 | 16/16/16/18 | 6 链额外 900%（多 2 行）、猎手/铁胆双模式、固有、骇破偏移 |
| 穗穗 | 4 | 18 | C2 给触发者爆伤 +50%、霜渐来源（本体 f(n) 结算）、C5/C6、生命倍率 |

**读法（必须记住）**：`legacyRoleBranches` 里**没有达妮娅/心/景燃/丽贝卡/穗穗的键**、也没有 `DATA_STATES` → `legacyOn()` 恒 true，**内联是唯一实现** → 这 5 条轴的 on/off 差异 0 是**构造性**的。真实用途：① 迁移前 `--rows` 存档，迁完同轴逐位比；② 行数进台账看覆盖。**露西例外**（`legacyRoleBranches=false` + `DATA_STATES` 存在）→ 她那条是真两套实现对拍。

**③ 三个新工具能力（不影响老卡/老轴）**
- `AXES[角色].modes = ["聚爆","集谐"]`：同一轴按多个共鸣模态各跑一遍；**不传 = 沿用默认模态 → 老轴 1418 行实测一行未变**。
- `ROLES[].comp.modes = {角色:模态}`：对比卡按角色装模态（**模态必须写进卡片 spec**，否则生成器有模态、跑测器没有 → 第一版 4 张对比卡全变 ×1）。
- `ROLES[].rotation.mode | extraPanels`：输出轴装模态 / 给轴里的非本角色也装标准面板。
  **为什么需要 extraPanels**：`installPanels` 只清非参演角色的 `weaponName`，**清不掉 `set`/`slots`**；某个非参演角色若在同一进程更早装过面板，它的武器谐振 buff 会留在全局 → 同卡数字随跑序漂移（实测：心轴里丽贝卡 z31 = 5,906.306 干净 / 11,659.617 串味）。

**④ 校验实测**

```
测试 335 项全绿（C5 1,091,342 / 2,392,877 一位没动）  2.3 s
基准卡 756 → 858/858 全绿（旧卡一张没动、零重锁）      1.8 s
指纹 1418 → 2050 行 0 差异                            0.9 s
schema S1~S5 全 H=0（W 未增）｜ audit ⑥=0 ⑦=0 ｜ scale-basis 0 ｜ 27 号重跑（引擎分支仍 22 角色 / 79 处）
```

**⑤ 建轴查出的 10 条实现疑点（只记录，一分钱没改）**
1. **露西**：SQL 的「消耗 → +270%／2 链 +560%」**只在 `DATA_STATES`（v364 B2），旧内联从来没有** → `legacy on` 拿不到 → **legacy 回退已不完整**；轴里把 z31 排在 e21 之前才 0 差异（批 2a 要按「删内联 + 重定口径」做）。
2. **达妮娅**：`data\机制-修正.js` 的 **3 条 `DATA_MODS` 永不生效**（无 `DATA_STATES` → `Mech.initTeam` 不建 token）→ 同一逻辑被写了**两遍**（内联 + MODS），批 2b 先删内联再开声明，否则双算/失效。
3. **心**：默认模态「同奏」，而霆心域/延1 导电加深/4 链全队全属性**只在电磁模态**成立 → 不给模态永不触发。
4. **心**：延1 用 `axisChrs` 排除自己 → 单角色轴测不到（`team.except(self)` 的用例）。
5. **景燃**：C4 `requires:"shield"` 而自己没有盾源 → 必须队友（布兰特 a11）给盾。
6. **景燃**：命火 `min(25, 生命/1000)−1` 与原文「超过 25000 的部分」差一个数量级（32 号已登记，等实机验证）。
7. **达妮娅**：C3 的黯核在**单技能卡**里喂不进去（轴行资源只喂 `r02`）→ C3 只能靠输出轴/指纹轴覆盖。
8. **穗穗**：C2 的「给触发异常效应者」是**事件驱动**（`forChr:[ev.chr]`），声明化时不能照抄静态 BUFFS 的归属判据（`Engine.Buff.isActive` 先判 `chrSame(b.chr, ev.chr)`）。
9. **露西**：骇破·偏移 → C4 **必须跨两个事件**（`applyEffects` 在 `triggerBuffs` 之后）→ 迁移时别「顺手优化成当次生效」。
10. **达妮娅**：延1 的受益者是「轴里下一行」（`nextChrMap`）→ 单角色轴拿不到。

**⑥ 给后续会话**
- 迁这 6 人之前：`node _scripts\migrate-fingerprint.mjs <角色> --rows > _tmp\fp-<角色>-迁前.txt`，迁完同轴逐位比。
- 批 1（删 D1）不涉及这 6 人；他们分别落在 **2a（露西 / 穗穗 / 丽贝卡）** 与 **2b（达妮娅 / 心）**、**3a+3d（景燃 / 心）**。
- 本批**没有**动 25 号 §7 的收口清单（B1~B12 那套是机制收口，这 6 人的机制状态仍是 27 号矩阵里的 D 级，缺口文字未变）。


### 一.gd 2026-11-20 · v428 **未建模机制批 1a「静态条目补漏」**（103 号 §9.1；**两条基线一位没动：1,091,342 ｜ 2,392,877**）

> 详细报告：`机制交流\104-未建模批1a报告.md`。**性质：纯数据补漏，引擎 0 行、0 个新原语。**

**① 落地（8 项 / 10 个条目 → 实际 9 条原文机制、8 条动手）**

| 项 | 落点 | 关键写法 |
|---|---|---|
| 坎特蕾拉 固有「毒」（1607 `skill[7]`） | `增益-BUFFS.js` `ktrl_pass_du` | `skill:"声骸"`（类型词触发，实测 e11/a31/a41）+ elem 湮灭 **0.12**（6%×2 层按满层，归 `stack_max` 家族） |
| 坎特蕾拉 延奏·柔软触手（1607 `skill[5]`） | 同文件 `ktrl_yy_deep` / `ktrl_yy_skdeep` | `elemdeep`+`elemType` 湮灭 0.20 / `skilldeep`+`type` 共鸣技能 0.25；`forNext` + `dur:14` + **`untilLeave`** |
| 洛可可 固有「沉浸式演出」（1606 `skill[6]`） | `lok_pass_atk` | `skills:["e1","z01"]` = **施放类型**口径（不是伤害类型）→ 与 103 号建议名单不同 |
| 仇远 固有【且从容】（1411 `skill[6]`） | `DATA_STATES.仇远` 2 条规则 + res `qrUntil`/`qrIcd` | 进醉墨那一刻给 `vuln 0.50`/`onlySkills` 三条答剑/10s + **22 秒 ICD**；`e1` 命中 `write:{concerto:30}` |
| 仇远 固有【与尔同销万古愁】（1411 `skill[7]`） | 同表 2 条规则 + res `jyyz` | `when:{cast:["声骸"]}` 攒旗标 → 下次获得挑灯问剑（a03/a11~a14/s1/z31）时 `atk +10%/20s` |
| 秧秧·玄翎 C6【止如槁木】（1610 `mingzuo[5]`） | 同表 `DATA_STATES.秧秧·玄翎` 2 条规则 + 4 res + 1 `emit` | 30s 窗/25s ICD；六种效应 `when.effAny` → `append:{skill:"z52", by:"owner"}` + `emit crit 1.00 onlySkills:["z52"]`；1s 间隔 / 5 次上限 |
| 维里奈 C6 回血半条（1503 `mingzuo[5]`） | **0 改动** | 早在位：C6 的 `append r2` 走 `Engine.Damage.hit` → r2 的 `heal` 对象自动计入 `healTotal`（468.424/跳 ×4 段） |
| 漂泊者-衍射 C4（1501 `mingzuo[3]`） | `角色-技能.js` `r1.heal` | `{atkPct:0.20, per:1, ticks:5}` → 2,245.650 / 5 跳，**只进 `healTotal`** |

**② 两条基线一位不动**：5 个角色都不在预设两队；唯一在队的漂泊者-衍射只动 `healTotal` —— C410 用「带治疗 / 摘掉治疗 / 还原」三次整轴跑证明 **逐命中 dmg 逐位相同、cum 都是 2,392,877**。

**③ 17 张 pending 卡重锁（verified 漂移 0）**：坎特蕾拉 4 张 rotation（348,334→360,069 / 394,511→408,790 / 479,948→498,845 / 525,158→546,257，差 **+11,735 / +14,279 / +18,897 / +21,099**，全部来自「毒」—— 可控实验：只留毒 = 全开、只留两条延奏 = 全摘，因为**单角色轴没有「下一位」**）；洛可可 4 张 rotation（152,193→164,136 ×2 / 171,847→185,323 / 352,746→380,431，差 **+11,943 / +13,476 / +27,685**，行级 ×1.094992（e1~z13）/ ×1.086463（r1））；另 `panel/坎特蕾拉`、`panel/洛可可`、`panel/珂莱塔`（洛可可是队友，ratio 1.138966 不变）与 4 张 comp 卡。

**④ 校验**：测试 **413 项**全绿（+C405~C410 各带反向自证；**改 C30 的 `forNext` 12→14**）｜schema **S0~S5 H=0**（W 74/1/0 未增）｜audit ⑥=0 ⑦=0｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS 494 / 分级 A1·B13·C11·D35 不变 / 引擎分支 0）｜`DATA_APPROX` 30（+`yyxl_onfield` 已接线）。

**⑤ 新纪律（26 号 §4.36）**：**D133**「施放 X 时」按**施放类型**判（静态 `skill:"<类型词>"` 是「伤害类型 ∪ 施放类型」，声明侧 `when.cast` 只吃施放类型 → 两处会分家）｜**D134**「全库 0 条目」≠「机制缺」（先跑一次实测：维里奈 C6 治疗半条经 `append` 自动计入，照 103 号写会双算）｜**D135** 跨角色/召唤物追加必须 `append.by:"owner"`（否则按触发器取技能条 → **静默 0 伤害**）｜**D136**「必定暴击」用 `emit` + `onlySkills`（先例 炽霞 C1）｜**D137** 声明式 `buff[]` 不透传 `untilLeave`，零影响条款写注释放过、**不为它改引擎**。

### 一.ge 2026-11-20 · v429 **未建模机制批 1b「资源累积」**（103 号 §9.2；**两条基线一位没动：1,091,342 ｜ 2,392,877**）

> 详细报告：`机制交流\105-未建模批1b报告.md`。**性质：纯数据，引擎 0 行、0 个新原语。**

**① 四条资源（原文「给没给每次获取量」逐个核过）**

| 谁 · 机制 | 原文给没给数 | 落点 | 关键写法 |
|---|---|---|---|
| 长离【离火】（1205 `skill[2]`：上限4层；心眼·征 +1 / 心眼·冲 +1 / 离火照丹心 +4；焚身以火消耗全部） | **给了** | `DATA_STATES.长离` `res.lihuo` + 3 条规则 | a11/a21 `gain 1`（`pre`）、r1 `gain 4`、z21 `clear`（写在命中**之后** → 本击仍按 4 层算潜谋）；上限 4 由 `res.max` 夹 |
| 长离 赫羽三相（初始 2 / 每 12 秒 +1 / 上限 2） | **给了** | `res.hysx` / `hysxNext` | 恢复 = `anyChr` + `if:"res.hysx < 2 && t >= res.hysxNext"`（靠事件补欠账）；e1 `take min(1,…)`；**不拦施放** |
| 长离 固有【潜谋】（每拥有 1 层离火 → 热熔 +5%） | 数值给了，**生效时点/时长没写** | 两条 `add:{elem:"0.05*res.lihuo"}` + 近似项 `changli_qianmou` | 开 = 逐击按当前层数动态（弗洛洛【恶魔位格】同族）；关 = 只在 a11/a21 那一击 |
| 相里要 演算效能 100 / 超算效能 5 / 幻方 3 / 洞见 24 秒 | 超算效能、幻方、洞见**都给了**；**演算效能只写「回复」没给量** | `DATA_STATES.相里要` +4 res +6 规则 | 超算 +1/+2/+2/+2/+3/+2 逐条按原文；e21 `take 5 超算 + 1 幻方`、耗尽 `djUntil = −1`；演算效能走 `approxV('xly_yansuan','gain')`（不填 = 0） |
| 西格莉卡【日灵能量】（+10/次、上限 60、同名声骸仅一次、延奏重置记录；z11 两档：≥30 换 +50% 倍率+1 层天赋？／<30 吃全部、每 10 点 +15% 加深） | **全给了** | `DATA_STATES.西格莉卡` +3 res +5 规则 + `seq`；`DATA_AXIS_FIELDS` 加「日灵能量」手填框 | 获取 = `anyChr` + `when:{cast:"声骸"}` + `seq.count(code)===0` 去重；消耗 = **一条规则**里 `take` + 用 `removed` 分档（见 D139）；`dlMult/dlDeep` 由下一次 e11/e21/e31 读一次即清 |
| 卜灵【少阴】/【少阳】（山雷颐/雷山小过 → 少阳；艮为山/震为雷 → 少阴） | 只写「获得」（按 1 枚），**少阴来源是治疗型重击、技能库无条目** | `res.shaoyin/shaoyang` + 2 条规则 | 少阳来自 z01/z11；两枚齐只能靠「前置 ≥2」手填（`Mech.manual` **不执行 `if`** → 条件写进 `set`，见 D141） |

**② 两条基线一位不动**：四个角色（长离/相里要/西格莉卡/卜灵）都不在预设两队；C5 实测 1,091,342 ｜ 2,392,877。

**③ 只有长离动数字 → 重锁 6 张 pending 卡**：`rotation/长离@c0` 241,359→**247,372**、`@c1` 247,575→**253,587**、`@c3` 311,980→**319,001**、`@c6` 498,111→**511,168**（逐行只有 3 行变：a21 一层 +2.03%、z21 两层 +4.07% / 四层 +8.13%，同一击严格线性）；`comp/长离/z21/焰羽` 48,748.124→**52,712.998**（比值 1.1026→1.1923）；`comp/长离/z21/焰羽过期`（**对照组补同样 4 层离火去混杂** → 比值回到 ×1.000000，卡片语义保住）。

**④ 校验**：测试 **413 → 418 项**（+C411 离火/潜谋线性 ｜ +C412 赫羽三相 ｜ +C413 相里要三资源+洞见 ｜ +C414 西格莉卡日灵能量 ｜ +C415 卜灵少阴少阳；五条都带反向自证）｜schema **S0~S5 H=0**（W 74/1/0 未增）｜audit ⑥=0 ⑦=0｜基准 **862/862**（重锁 6 张，manifest `relock.history` 记 from→to）｜`--strict` 0｜scale-basis 0｜27 号重生成（BUFFS 494 不变 / 分级 A1·B13·C11·D35 不变 / 引擎分支 0）｜`DATA_APPROX` 30 → **32**（98 号 §14 同步）。

**⑤ 新纪律（26 号 §4.37）**：**D138** 门槛型资源**不拦施放**（延续达妮娅【共形能量】；加 `block` 只会让基准卡出现 0 行且凭空改数字）｜**D139** 同一事件里的资源判据**别重读实时资源**（`take→gain→set→clear` + `env.res` 是活对象 → 拆成两档规则时前一条的 take 会让后一条的 `if` 变真，两档都执行、后写覆盖前写 = 西格莉卡 ≥30 档 +50% 静默消失）；要么写成一条用 `removed`，要么把顺序反过来｜**D140** 对照卡要**控制住新变量**（`焰羽过期` 卡原本「必须一位不变」，加了潜谋后两侧层数不同 = 比的是潜谋；解法是给对照组补同样的 4 层离火，不是把断言改成范围）｜**D141** `Mech.manual` 档**不执行 `if`**（判据要写进 `set` 表达式，并用 `res.x || 条件` 保住别的来源已给过的值）。

**⑥ 103 号的 3 处偏差（本批查出）**：① §2.2 A05 说潜谋「依赖 A04 的 `resPerPoint`」—— **`resPerPoint` 是技能级「每层使该技能倍率 +N%」**（今汐韶光那条通路），拿来写潜谋会把「热熔增伤」变成「所有技能倍率」；② §2.6 A14 说获取规则「原文位置待核」—— 其实就在 `1412.json skill[2]` 的「【日灵能量】获取规则」段，且**全给了数**；③ §0.2 与 §9.2 的批 1b 清单不一致（§9.2 多列一条**坎特蕾拉 迷离/颤栗 A29**，本批按派单未做）。

- 2026-11-22 **v438 · 修复 `_vendor\domtest\`（审视 R6）—— 项目里唯一的 DOM 级常驻回归复活：9 支脚本 / 64 项断言全绿，约 10 秒**
  · **派单**：`_work\现状审视报告-20261121.md` §R6 + 复核（判定属实）。**边界严守**：未动 `鸣潮伤害模拟器.html`、`_scripts\test-engine.mjs`、`_scripts\r7-perf-probe.js`（v437 会话正在同一项目做曲线性能，`git status` 里那个 `M _scripts/r7-perf-probe.js` 是**他们的**，不是我改的）；两条基线 `1,091,342`／`2,481,431` 与 446 项测试**不是本批目标、一字未碰**，`test-engine.mjs` 本批**没跑**（避让）。报告 `_work\审视R6-domtest修复报告-20261122.md`；备份 `_backup\v438-domtest修复\pre\`（6 支原文 + `_manifest.js`）；实跑原文（含**改前** 6 份）`_work\v438-domtest实跑输出\`。**提交 `937596d`（`5 files changed, 41 insertions(+), 4 deletions(-)` = `data\_manifest.js` + `AGENTS.md`／MEMORY／WORKLOG／26 号四处文档）；⚠ `_vendor\domtest\` 的代码因 `.gitignore` 的 `_vendor/` **不在该提交里**，只活在磁盘 —— 见下面「遗留 ②」**。
  · **① 路径自推导**：新增底座 `lib\domtest.mjs`（405 行，`path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')` —— 本文件在 `lib\` 里所以往上**两级**，与 `_scripts\` 2026-11-08 那批同一手法），6 支脚本只 `import { ROOT, bootDom, … }`；**本目录代码里零绝对盘符**，并用新脚本 `check-paths.mjs`（剥离注释后正则 `\b[A-Za-z]:[\\/]`）把这条钉成退出码。
  · **② 数据清单一个事实源**：运行期加载哪些 `data\*.js` **现场解析 html 的 `<script src="data/xxx.js">`**（`parseDataScripts()`，含顺序；正则只收 `data\` 顶层 .js，`data/vendor/echarts.min.js` 走 ECharts 桩不进清单）；`data\_manifest.js` **补上漏登记的 `角色-官方面板.js`**（diff = `1 file changed, 8 insertions(+)`：1 行 `status:"draft"` + 7 行注释）。⚠ 派单提醒的坑属实但**数字要更正**：实测四处是 **磁盘 17 ／ manifest 16→17 ／ html `<script src>` 15 ／ 引擎 `DATA_FILES` 11 键**（不是「html 的 DATA_FILES 有 17 个」）；`17 − 15 = 2` 恰好 = 账本自身 + 官方面板。**照 html 侧 `DATA_FILES` 生成加载清单只会拿到 11 个键、仍漏 4 张真表**。
  · **③ 防再漂移**：`check-data-list.mjs` → `auditDataLists()` 做**四处双向对账**，5 类判定分 HARD（退出码 1）／命中 `KNOWN_GAPS` 白名单降 WARN；**白名单项一旦不再复现会反过来提示撤销**（防例外发霉）。`smoke.mjs` 第 ① 步就是它，`run-all.mjs` 静态检查一红**立刻停**（清单没对齐 → 后面所有 DOM 断言都不可信）。
  · **④ 把 v435／v436 两批的一次性探针固化**：新增 `smoke.mjs`（16 项：清单对账／装载无异常／KPI+行数／**曲线逐点 == `LAST_RES.cumSeries` + 单调不减 + 首点 ≪ 末点**／**改一格只等 rAF 帧 KPI 当场变 + 改回逐位还原 + `UI_PERF.lastMode=="patch"`**／三个弹窗入口）、`run-all.mjs`（一条命令跑全套）、`README.md`（**能覆盖 8 类／不能覆盖 8 类 + 改动类型→必跑矩阵 + 三条硬规矩**）。ECharts 桩把 `init`/`setOption` 记进 `window.__ECH_INITS`/`__ECH_SETS` —— jsdom 里从此能断言「曲线到底画了几个点」（v435 当年只能靠真浏览器探针就是缺这个口子）。
  · **★ 两个「jsdom 与真浏览器的固有差异」（本批实跑踩到并查明，→ D163）**：① **jsdom 把 `file://` 当 opaque origin → 任何 `localStorage` 访问抛 `SecurityError`**（真浏览器允许）→ 默认装载源改 `https://local.test/`，另留一条「用 `file://` 也能装起来 + 算出同一个 KPI」覆盖双击路径；② **jsdom 不为 `<template>` 解析出的元素初始化事件内容属性**（`el.onclick === null`），而 v436 的 `axisRowNode()` 正是「`template.innerHTML` → `content.firstElementChild` → `replaceChild`」造新行 → **做过一次局部行更新之后，在 jsdom 里点那些行点不动**；真浏览器同一状态实测 **134/134 个 `.diag-btn` 的 `onclick` 都是 function、点击正常开弹窗、KPI 与 jsdom 逐位相同**（改前 `2481430.8704660772`／改后 `2464344.589647063` 两边一字不差）⇒ 口径：**「真点击」只在未经 patch 的初始页面测**，patch 后的交互走「直调函数复验逻辑 + 真浏览器补一次点击」。**这不是页面缺陷，别把它报成 bug**。
  · **验收原文**：`node _vendor\domtest\run-all.mjs` → `跑了 9 ／ 9 支，失败 0 支 ／ RESULT: PASS`（smoke 16 ／ run 11 ／ verify-css 11 ／ click 8 ／ withstate 7 ／ structure 6 ／ withstate2 5 + 两支静态检查）；`node _scripts\schema-check.mjs` → exit 0、**结论：结构契约通过、S0~S5 硬错误 0、警告 S3 73／S4 1 与 v436 那轮一字不差**（证明没把结构契约改坏）。存档往返判据更正一处：`ts` 是**写档时间戳、本来就该变**（v436 比档也是「去掉 ts 后」）→ `withstate2` 改成「**剥掉 `ts` 后逐字相同**」（实测去 ts 后 28,066 字符相同、`ts 1795318555269 → 1795318555610`），不一致时进一步报「丢失键／新增键／内容变化的键」而不是只报字节偏移。
  · **⚠ 三条遗留待拍板（都在 html 侧或影响全库口径，本批无权改）**：① **`data\角色-官方面板.js` 的「保存变空壳」风险** —— 引擎 `DATA_FILES` 有它、html **没有** `<script src>` → 页面不加载 → `window.OFFICIAL_CHAR_PANEL` 恒 `undefined` → 用户点「保存源数据」时 `serializeDataFile()` 跳过 `undefined` 的全局、**把这张 90 级权威面板表写回成只剩注释头的空壳**（不报错、真实丢数据）。出路二选一：html 补一条 `<script src>`，或从 `DATA_FILES` 摘掉（它是只读比对源，本不该参与保存）。现由 `KNOWN_GAPS` 每次跑都打出来盯着。② **`.gitignore` 里 `_vendor/` → domtest 全套 0 文件被 git 跟踪**（`git ls-files _vendor` 为空）→ 本批修复的代码成果只活在磁盘；改法（保留第三方与缓存被忽略）见 `README.md` §0.1。③ **停用盘 `C:\001STAR\鸣朝伤害模拟器2` 建议清理或改名** —— §一.de 早写着「任何会话不要再读/写」，它还在，且正是本批「假绿」的来源。
  · **新纪律 D162~D164**（26 号 §4.43）：D162 账本不能当运行期事实源／例外要走白名单且带「已不复现」自省｜D163 jsdom 两条固有失真必须先与真浏览器同状态对拍，「点不动」要分三层查（属性还在吗 → handler 编译了吗 → 函数本身能跑吗）｜D164 常驻回归的失效模式是**悄悄跑在旧副本上（退出码 0 + 内容全旧）**而不是报错 → 收尾必须交「跑通了」的原文、输出要带能自证新鲜度的字段、禁绝对盘符要写成机器校验。
### 一.gf 2026-11-23 · v457 守护补强（**两条基线一位不动：1,091,342 ｜ 2,481,431**）

> 详细报告：`_work\v457-守护补强.md`。**性质：只做守护，不碰机制** —— `鸣潮伤害模拟器.html` 与 `data\增益-BUFFS.js`／`角色-技能.js`／`机制-状态.js` 机制内容**一字未动**（自证对 `增益-BUFFS.js` 的改动全在临时副本 `.jxai\tmp\v457\ws`，真树 sha256 复核逐位相同）。

**① 漏洞一：卡网静默缩水 → 【闸0 · 装载完整性】（D211，新增生产模块 `_scripts\baseline\integrity.mjs`）**
- **它治什么**：v456 §7.4 实测 —— 把 `cards\达妮娅.json` 换成 UTF-16LE 编码坏版后，`baseline-run` **不报错不判红**，丢掉该角色 **14 张子卡**（`cases 6 + comps 2 + units 5 + exempt 1`）后照常 `994/994 通过`。根因 = `readJson()` 吞错返回 null → 装载处 `.filter(Boolean)` 静默丢弃。
- **五面判据**：文件面（`manifest.files[]` ↔ 磁盘**双向**）／解析面（每文件必须 `JSON.parse` 成功，**不许静默跳过**）／计数面（`panels·cases·comps·units·exempt·rotations` **六项逐项 == `manifest.counts`**）／角色面（角色名集合 == `manifest.roles`，无重名）／内容面（sha256 ≠ 记录 → **点名**，计数不等时作为候选）。
- **常驻**：闸0 在闸1 之前打印、`--chars=` 不影响它、`integrityBad` 进退出码、`latest.json` 增 `integrity` 段。
- **反向自证（临时副本）**：编码坏 → `PARSE_FAIL`＋`COUNT_MISMATCH`（panels 60→59 / cases 293→287 / comps 137→135 / units 288→283）＋`ROLE_MISSING 达妮娅`，**994/994 但 exit 1**；删文件 → `CARD_FILE_MISSING` 同 994/994 exit 1；子卡截断（cases 6→0）→ `COUNT_MISMATCH`＋`CONTENT_DRIFT` 点名 `cards\达妮娅.json`，**1002/1002 但 exit 1**；还原 `sha256 84fea987…`/42,514 B 逐位相同 → **1008/1008 exit 0**。

**② 漏洞二：指纹闸看不见「改声明侧本身」→ `--vs-archive` / `--intent-diff`（D212，新增 `_scripts\fingerprint\archive.mjs`）**
- **它治什么**：v456 §6.1 —— `AXES` 32 角色里 28 个在 `LEGACY_GONE`（只跑声明侧）⇒「差异 0 行」比的是同一轮两侧，**改声明侧时两侧一起变**；实测摘 4 处链门后逐角色指纹变 **8 行**（达妮娅 链0 聚爆/集谐、景燃 链0/1），闸一句没报。
- **实现 v447 §6 的设计**：`--archive-out <文件> [--archive-tag=vNNN]`（结构化存档 `ww-fp-archive/1`，带 `tag/git/htmlSha/at` 四个版本标记）／`--vs-archive <存档>`（按 角色·模态·链号·行序 逐行比 `t/chr/sid/dmg/mult/types/castTypes/buffIds/buffs` ＋ **每轴累计 `===`**）／`--intent-diff <登记.json>`（**内容级**：两本账差集**恰等于**登记集合 ＋ 其余字段逐字相等 ＋ 累计 `===`；`scope.axes` 是结构约束**不是行数阈值**；`reason/ref` 必填；**登记后差异行仍逐条打印**）。
- **可复现流程**：改动前 `--archive-out _backup\vNNN-<批>\pre\fp-archive-<上一版>.json --archive-tag=v<上一版>` → 改动后 `--vs-archive <该文件>`。本批存档 = `_backup\v457-守护补强\pre\fp-archive-e92b8ae.json`（tag v456 / git e92b8ae / 32 角色 125 段轴 2935 行）。
- **反向自证**（改 `增益-BUFFS.js` 第 204 行 `da_echo_atk`，临时副本）：只改 `name`（数字不动）→ **默认 fp 差异 0（看不见，漏洞原形）**、`--vs-archive` **exit 1（230 行逐条点名）**；+登记 → **exit 0 且 230 行照打**；登记在再改 `value 0.10→0.11` → **exit 1**（`ROW_DIFF ×210`＋`CUM_DIFF ×12`）；只改数字 → exit 1；还原 `sha256 b975bac0…`/165,781 B 逐位相同 → 复绿。常驻反例见 C479（8 条全拒）。
- **实现坑（记住）**：`types`／`castTypes` 是**数组**，`===` 比内容相同的两个数组恒 false（第一版因此报 2816 行假差异）→ 判等必须「数组逐元素 + 其余严格 `===`」，**不许**改成拼字符串或放容差。

**③ 第三件：`data\怪物-数据.js` 登记（D213）** —— 选**第 ③ 条**：登记进 `data\_manifest.js` 但 `status:"draft"`（已建未接线；先例 = 同表的 `角色-官方面板.js`），**不动 html、不进 `DATA_FILES`**。理由：v439 的 S5 契约射程是**引擎 `DATA_FILES`（写回清单）**，不是数据层台账；draft 的语义本来就是「已建未接线」。**给它装牙齿**（`schema-check` S5 新增两条**通用**硬契约）：**draft 的文件不许被 `<script src>` 加载**（接线了必须改 live，否则红）＋ 磁盘 `data\*.js` 必须全登记；反向（live 必须被加载）由 domtest `auditDataLists()` ③ 守 ⇒「live ⇔ 已加载」双向闭环，不需要「有期限白名单」。实测：`check-data-list` 磁盘 18／manifest 18／html 15／`DATA_FILES` 10 → **硬错误 0、警告 0**，`domtest` **9/9 支 PASS**。⚠ 该表数值来自第三方站 `wuther.in`，**非官方原文**，只能当占位/导入源。

**④ 数字 / 验收（全部真树实跑，原文 `.jxai\tmp\v457\`）**：`migrate-fingerprint` **exit 0／2935 行／差异 0**（奥古斯塔 3 行照打）｜`--vs-archive` **exit 0／2935 行逐行／差异 0**｜`baseline-run` **1008/1008**＋闸0 ✓＋闸1/1b/1c ✓＋**闸2 17/17**（用时 2,659~2,666 ms）｜两条基线 **1,091,342／2,481,431 一位不动**｜`test-engine` **477 → 480**（+C478/C479/C480），**两档串行**均 `全部通过 (480 项)` exit 0（沙箱档唯一跳过 = C454 CLI 子判据 EPERM）｜`schema-check` **H=0**（W S3 73／S4 1／S5 0 未增）｜⑥⑦=（无）｜`--strict` 0｜`domtest` **9/9**。

**⑤ 新纪律（26 号 §4.60）**：**D211**「通过数」不是卡网完整性的事实源（权威 = `manifest.counts`/`files[]`/`roles`，差一个就判红并点名；解析失败不许静默跳过）｜**D212** 等价性必须与**历史存档**逐行比（同一轮两侧对拍看不见「改声明侧本身」），登记必须**内容级**（差集恰等 + 数字逐字 + 累计 `===`，无行数阈值，登记后差异行照打）｜**D213** `_manifest.js` 的 `status` 是双向契约（live ⇔ 已加载；draft 不是永久白名单，接线了必须改 live）。

**⑥ 吃不到的（113 号 §7）**：`--vs-archive` 只覆盖 `AXES` 的 32 角色 / 125 段轴；**不在 `AXES` 的角色**与「在 AXES 但轴走不到的分支」（**菲比的告解态**）仍看不见 ⇒ 那两条只由 `baseline-run` 卡与 C476 守（本批**不动 `AXES`**）。闸0 只判装载完整性、不判卡内容对不对。**登记不改**：`CONTENT_DRIFT` 文案「（计数仍对得上）」在「计数确实掉了」的场景易误读；`--intent-diff` 的 `numericFieldsVerbatim` 目前是文档字段（判定固定用 `NUMERIC_FIELDS`，写别的集合只会更严）。


### 一.gh 2026-11-23 · v458 M2d 乘区族回扫与修正（**今折守 1,091,342 一位不动 ｜ 赞菲光 2,481,431 → 2,476,048 改口**）

**做了什么（三句话）**：① 全库扫「原文写**伤害提升/伤害加成提升**、库里却落 `zone:"mult"` 倍率区」这一族（**扫的时候不看 `name` —— 它正是被改写来掩盖缺陷的那一个字段**），命中 **14 条**：派单 9 条全部复核为真，另**新发现 5 条**（相里要 C3 / 散华 C4 / 千咲 C5 / 维里奈 C6 / **釉瑚 诗中物 = 声明侧动态 buff**），全部按判据改回 `dmg` + 原 `onlySkills`，`name` 同步改回原文措辞；② 反向 **B（原文写倍率却落增伤区）= 0 条**（武器 620 落点 0 条 mult 族 + 三份 wiki 0 句「倍率」⇒ 武器/套装/首位结构上不存在；角色侧 2 处是「两半同句」的配对正解）；③ `data\怪物-数据.js` 本体入库（只 add 不改）。

**关键数字（全部实测）**：卡 **1,008 → 1,010**｜`baseline-run` **1010/1010**＋闸0 ✓＋闸2 17 类｜`test-engine` **480 → 482**（+C481/C482，两档串行末行一致；**另改写 9 项旧断言**）｜`migrate-fingerprint` **exit 0／2935／差 0**｜`--vs-archive`：**只改 name 的 2 行 → 登记表后 exit 0（差异照打）**、**釉瑚 6 行数字差 + 2 条累计 → 登记不了、exit 1**｜schema H=0（W 73/1 不增）｜⑥⑦无｜rb 0｜domtest 9/9。

**为什么只动 1 处基线**：`lum_pass_pingxi`（光主固有【屏息】）是赞菲光 sub2 的条目 —— 派单把它当成凌阳，前提与磁盘不符；改它 → 光主 a11/a12 两行 −1,794.514851／−3,588.804061 = **−5,383.318912 与总差逐位相同**，其余 13 条 Δ0。停手上报 → Wu 拍板「14 条一起修 + 重定基线常量」→ 才动 `BASELINE.plan_zanfei`（并把 C410/C442/C447/C450 里 4 处**手抄** 2481431 改成现读，账本副本从 5 处减到 1 处）。

**三条纪律（D214~D216，26 号 §4.61）**：**D214** 措辞↔落区一致性要做成常驻闸，绑原文只能靠 **chain 直绑**（`name`/`id` 都可能被改写来配合缺陷；只按数值搜必然误报——嘉贝莉娜/西格莉卡就是这样被误判的），且**登记通道有边界**（`--intent-diff` 要求数字逐字 + 累计 `===` ⇒ 它只能登记改名，不能登记「按原文修正」的数字差，想绿只能换存档 = 换基线）。**D215** 「卡网 0 数字差」先查**轴的行序**（散华 C4 的 5 秒窗从未开：z11 在 t=1.4、r1 在 t=3.2）；驱动轴必须自带混杂同类来源（空增伤桶时 `+70%` 与 `×1.7` 逐位同值 = 假修）；补卡前先查卡网自己的口径闸（C247 只许链 0/1/3/6）。**D216** 「这两个数字不许动」这类前提**落盘前必须实测核对名单与磁盘**；改基线时账本只留一处事实源。

**登记不改**：① 丽贝卡 C6（原文「伤害加成**数值**提升40%」→ `skillBoostMult` 专用区，正解）② 折枝 C5 只数折算 / 白芷 C4 生命% 折算（措辞族外，且**无闸能验折算得对不对**）③ 长离 C5 两半同句配对正解 ④ 釉瑚 C2「额外生效一次」按值 ×2 的口径 ⑤ `--intent-diff` 不覆盖数字差这件事（三条出路交派单方裁决，报告 §9）。

**边界**：`鸣潮伤害模拟器.html` **一字未动**；不跑 pack、不出 zip、不做手机 UI；未碰 `_vendor\domtest\` 逻辑（只跑）／`_build`／`_export`／`机制交流\112-…md`／别人的 `_work\v453~v457`。报告 `_work\v458-乘区族回扫.md`；备份 `_backup\v458-乘区族回扫\pre\`。

## v472（2026-11-23）套装条目通用化（`wear:true` + id 模板）· 试点 `rslg` 等价迁移

- **这一批解决的是什么**：套装 p5 条目要生效**必须绑 `chr`**（`isActive` 先判归属），而写 `chr:"*"` 时它判的是「**队里有人穿**」⇒ 每接一套都得**逐穿戴者复制**（轻云出月 19 人、`ckml` 8 条…），且「用户手动换配装给新角色穿」= **0 收益**（v471 登记②）。本批把**「归属/生效判定」与「换算/取值主体」彻底分开**，并让**一条通用条目**与**N 条复制**在数字与账本上**逐位等价**。
- **机制（html 3 处，`selfSetOnly` 一字未改）**：① `Engine.Buff.isActive` 的 `fromSet` 分支新增 `wear` 子句 —— `wear:true` ⇒ 要求**本次施放者本人**穿这套；没有 `wear` 的条目仍走「队里有人穿」（**32 条现存通配条目一位不变**）；② 新增模块级 `buffIdOf(b, chr)` —— 静态条目 **id 模板 `{chr}`** 的唯一出处（取值 = `chrCN(施放者)`），`TL.triggerBuffs` 在 `_offBuffIds` 判定之后、`isActive` 之前展开；③ `selfSetOnly()`（命中遍既有判据）**复用不改** ⇒ v466 双半机制保住。
- **为什么 id 模板是必需的（不是花活）**：写死共用 id 会让 15 个卡文件的 `buffIds` 从 `rslg_p5_安可` 变成 `rslg_p5` ⇒ 必重锁、等价做不成；而且两人穿同一套时共用 id 会**互相刷新窗口**（复制写法是各自独立窗）。
- **等价三证据**：① 三个穿戴者的卡**没重生成**（卡上数字就是复制写法跑出来的）⇒ 现读 145,918.678902／125,138.578672／277,242.362492 与卡上 cumRaw 差 <5e-4；② 现场把通用条目换回三条复制、同轴 `cum`+每行 `dmg`+`buffIds` **逐位相同**；③ `baseline-run` 1053/1053 零漂移零重锁（只重生成 `cards\露帕.json`）。
- **收益 / 白吃（两张新卡）**：`rotation/露帕@c0.rlWear` **175,868.102** vs `blOff`（clqz 惰性）**155,525.708 = +20,342.394／+13.08%**，账本出现 `rslg_p5_露帕`（复制写法下她 **0**）；`comp/露帕~安可/z11/mateWearsMeNot` 吃/中 **7,584.253 = 对照**、比值**精确 ×1**、账本无 rslg。
- **★ 两半各由谁守（D261）**：白吃有两个形态 ——「受益者没穿」（**命中遍** `selfSetOnly` 守，卡守得住）与「**别人替我开窗**」（**触发遍** `wear` 守，卡**守不住**）：摘 `wear` ⇒ 露帕的 e22 替安可开窗 ⇒ 安可 a21 `dmgMult` **2.34 → 2.64**、账本冒 `rslg_p5_露帕`，而卡网全绿 ⇒ 只有 **C508 ④** 抓得到。
- **连带改口（D262）**：`rotation/露帕@c0.blOff` 的替代套装 `rslg` → `clqz` —— rslg 通用化后它自己在这条轴上开窗（cum 155,525.708 → 175,868.102、卡网 1050/1051），换 clqz 后回到**改前绝对值**；`C502` 里同一假设一并改口（自半 dmgMult 差 0.05 → 0.35）。
- **`ckml` 两层读法回原文（任务四）**：官方 WIKI《彻空冥雷》「使用重击或共鸣技能时，**各获得一层**导电伤害提升15%的效果，该效果可叠加两层，每层各持续15秒」⇒ `各` 把两种触发分开 ⇒ **现读法正确，登记确认、不改**（若按「不限类型可叠 2 层」，渊武 +7.59%／灯灯 +5.26% 会上涨；代价留档）。
- **验收**：指纹 exit 0／2935／差 0 与 `--vs-archive` 差 0 = **构造性的 0**（`--rows` 3,130 行里 `rslg`/`wear` **0 命中**，指纹轴走 `SET_BY_ELEM` 的 `bbfs` ⇒ `fromSet` 恒假）｜`baseline-run` **1053/1053**（闸0 ✓、闸1 60/296/2、**闸1b 三处逐字** 1089427／2339258、闸1c 140、闸2 **17/17**）｜`test-engine` **两档串行均 508 项**（沙箱档唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜schema **H=0**（W S3 73／S4 1 不新增）｜`phase-fields` exit 0（349 条 rules、踩点 0）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**。
- **纪律**：26 号 **§4.75 / D260~D262**（通用化必须同时改两半判据且保住实例 id／`wear` 只解决归属、反向卡抓不到触发遍那一半／通用化会废掉「惰性替代套装」）。报告 `_work\v472-套装通用化.md`；备份 `_backup\v472-套装通用化\pre\`（含 html ＋ `fp-archive-55e866f.json`）。
- **后续（下一批材料）**：`ckml` 2×4 = 8 条 → 两条通用条目（每层一条，与 D257 不冲突）｜`xgcf` 2 条｜`chenri` 2 条｜`yongzhu` 6 条（半条口径差异要先核）｜**27 条自身型通配条目**加 `wear` 会动数字（要逐条量化 + 基线改口）｜**6 条队伍/前台型 + `qingyun_atk_*` 19 条 `forNext` 不能照抄 `wear`**（受益者是别人/全队，需另案）。


## v473（2026-11-23）复制条目收敛：`ckml` 8→2、`xgcf` 2→1（等价重构）· `chenri`/`yongzhu` 因历史 id 不收敛

- **这一批解决的是什么**：v472 把机制做出来了（`wear:true` + id 模板 `{chr}`），但只迁移了 1 套试点；本批把 v472 §8 清单里**能等价收敛**的剩余条目收掉 —— 判据不是「哪套简单」，而是「**该套装现有条目的 id 能不能被模板 `{chr}` 逐字复现**」。
- **落地**：`data\增益-BUFFS.js` **10 条 → 3 条**。`ckml` 彻空冥雷 **8 → 2**：`ckml_p5a_{chr}`（`skill:"重击"`）／`ckml_p5b_{chr}`（`skill:"共鸣技能"`），各 0.15／15s，**两层各一条**（D257 的两层读法一字未动 —— 不许合成一条写死 30%）；`xgcf` 啸谷长风 **2 → 1**：`xgcf_p5_{chr}`（`skill:"变1"`）0.30／15s。三条都是 `chr:"*"` + **`wear:true`** + **id 模板 `{chr}`** ⇒ 实例 id 与复制写法**逐字相同**。引擎 `DATA_BUFFS` **516 → 509**（−7 = ckml −6 + xgcf −1）。**`鸣潮伤害模拟器.html` 一字未动**。
- **等价（派单硬要求的两件套证明）**：① 六个穿戴者的轴卡**全部没重生成** ⇒ `baseline-run` **1059/1059、权威漂移 0、未核漂移 0**（只重生成 `卡卡罗`／`漂泊者-导电`／`漂泊者-气动` 三个角色卡，用于挂新卡），套装门对照卡仍是改前绝对值（`卡卡罗.ckOff` **165,249.231**／`忌炎.xgOff` **124,349.615**）；② 现场对照逐位（C503/C505）：ckml e1 只开第 2 层（2.049）、z11 两层（**2.678** = 2.378+0.15+0.15）、20s 过期；xgcf 变1 当刻起 2.240（+0.30）、25s 过期。
- **收益/白吃（每套各 1 收益卡对 + 1 白吃卡，共 6 张新卡）**：`rotation/漂泊者-导电@c0.ckWear` **79,639.128** vs `ckLazy`（惰性 `xmzs`）**74,025.107 = +5,614.021／+7.58%**；`rotation/漂泊者-气动@c0.xgWear` **86,730.745** vs `xgLazy`（惰性 `lyjs`）**74,888.796 = +11,841.948／+15.81%**（两笔在复制写法下都是 **0**）；`comp/卡卡罗~渊武/a01/mateWearsMeNot` 吃/中 **4,172.115 = 对照**、`comp/漂泊者-气动~忌炎/a1/mateWearsMeNot` **1,317.266 = 对照**，两张均**精确 ×1**、账本无该套装 id。
- **★ 不收敛（照实写）**：`chenri` **2 条**、`yongzhu` **6 条**。原因 = **历史 id 对不上模板**（`chun_set5` 不是 `chenri_p5_椿`；`zan_set5_elem`／`cjyd_p5b` 不是 `yongzhu_p5b_赞妮/漂泊者-衍射`）⇒ 收敛**必然改账本 id**，代价实测 = `chenri` 2→1 让 **12 张卡**、`yongzhu` 3→1 让 **1 张卡** 的 `buffIds` 改名（**数字一位不动**）⇒ 与「零重锁」直接冲突 ⇒ 112 号 **J-30**（A 接受改名+重锁／B 引擎加 per-char id 映射＝改 html／C 维持现状）。另：`chenri` 的「逐角色技能白名单」**已实测可用类型词等价表达**（椿 19/19、丹瑾 10/10 与白名单逐条相同，`skill:"普攻"`+`triggerTypes:["普攻","重击"]`）—— 挡住它的**不是判据、是 id 命名**；`yongzhu` 的 crit 半条三条白名单逐角色不同（6/3/3）**无法**用类型词合并，只有 elem 半条可合并。
- **★ 新登记的机制边界（D265 / 112 号 J-31）**：「同队两人穿同一套」**不是等价**。`{chr}` 只保证窗口各自独立；命中遍仍只问 `selfSetOnly()`（「受益者本人穿没穿」），没有「这条窗是谁开出来的」判据 ⇒ 通用写法下两人的窗**互相可见**。实测构造轴（`卡卡罗(ckml) z11 → 渊武(ckml) e01 → 渊武 a01 → 卡卡罗 a01`）：渊武 a01 `dmgMult` **2.19 → 2.34**、卡卡罗 a01 **1.97 → 2.12**、整轴 **32,141.517 → 32,680.763（+539.245366883）**。卡网里这种卡：`ckml`/`xgcf` **0 张**（⇒ 本批等价成立）、`yongzhu` **7 张**（⇒ 不收敛的第二个理由）。断言钉住当前行为 = `test-engine` **C509 ④**。
- **反向自证四档**（真树独占、四档还原 `data\增益-BUFFS.js` **sha256 `125C57DA…4269`／211,094 B／CRLF 0 逐位相同**）：① 摘 `ckml_p5a_{chr}.wear` ⇒ **卡网 1059/1059 全绿**、`test-engine` 失败 3 项（C503/C504/C509）；② `ckml_p5b_{chr}.value` 0.15→0.16 ⇒ **1028/1059（31 张）** + 2 项红；③ `ckml_p5a_{chr}` id→常量 ⇒ **1047/1059（12 张，账本 `+[ckml_p5a] −[ckml_p5a_卡卡罗]`，数字一位没动）** + 3 项红；④ 摘 `xgcf_p5_{chr}.wear` ⇒ **1059/1059 全绿** + 3 项红（C504/C505/C509）。⇒ **「卡网绿」不能当「归属判据还在」的证据**（D266）。
- **验收**：指纹 **exit 0／2935 行／差异 0**，`--vs-archive`（tag v472 / `1226d1a`）**差异 0／硬失败 0 = 构造性的 0**（`--rows` 3,097 行里 `ckml`/`xgcf`/`wear` **0 命中**，`SET_BY_ELEM` 导电→`xmzs`、气动→`lyjs`）｜`baseline-run` **1059/1059**（闸0 ✓、闸1 60/300/2、**闸1b 三处逐字** 1089427／2339258、闸1c 140、闸2 **17/17**）｜`test-engine` **两档串行均 509 项**（沙箱档唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜schema **H=0**（W S3 73／S4 1 不新增）｜`phase-fields` exit 0（343 条 rules、踩点 0）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**｜**两条基线一位不动**。
- **纪律**：26 号 **§4.76 / D264~D266**（收敛的前置判据 = 历史 id 能否被模板逐字复现｜`{chr}` 不保证实例归属、同队双穿是行为差异｜反向自证最小形状 = 摘一条 `wear` + 模板换常量，且要写明哪一半只有断言看得见）。报告 `_work\v473-套装收敛.md`；备份 `_backup\v473-套装收敛\pre\`（html ＋ `增益-BUFFS.js` ＋ 2 脚本 ＋ `fp-archive-1226d1a.json`）。

## v474（2026-11-24）命中遍「实例归属」（J-31）＋ `chenri`／`yongzhu-elem` 账本 id 改名收敛（J-30）

- **这一批解决的是什么**：v472／v473 把「套装条目通用化」做成了（`chr:"*"` + `wear:true` + id 模板 `{chr}`），但留下两个未决项 —— **J-31**：`{chr}` 只保证「窗口各自独立」，命中遍仍只问「受益者本人穿没穿」（`selfSetOnly()`），**没问「这条窗是谁开出来的」** ⇒ 同队两人穿同一套时两人的窗互相可见（实测 2.19→**2.34**、1.97→**2.12**、整轴 **+539.245366883**）；**J-30**：`chenri` 2 条、`yongzhu` 6 条因**历史 id**（`chun_set5`／`zan_set5_elem`／`cjyd_p5b`）无法被模板逐字复现而不敢收敛。本批两条都收：**J-31 = 修**（经理裁决）、**J-30 = A**（接受账本 id 改名 + 重锁）。
- **J-31 落地（3 处，`selfSetOnly` 一字未改）**：① 新增 **`Engine.Buff.selfSetOwnedBy(b, chr)`** = `b.instOf ? chrSame(b.instOf, chr) : true` —— **唯一出处**，内部只组合 `selfSetOnly()`（判自身型）与 `chrSame()`（判是不是本人），不新造第二套比法（D156/D182）；② `Engine.Damage.hit` 主循环在 `selfSetOnly` 套装门之后加一行 `if (!Engine.Buff.selfSetOwnedBy(b, chr)) continue;`；③ `TL.triggerBuffs` 在**模板实例化的同一处、同一时刻**记 `instOf: chrCN(ev.chr)`（**只给带 id 模板的条目记** ⇒ `clqz_p5a` 等 27 条无模板的通配条目保持旧语义、实例归属无从区分，另批）。
- **J-31 为什么只碰自身型**：`selfSetOnly()` 对 `team`／`scope:team|onfield`／`forChr`／`forNext` 恒 `false` ⇒ **6 条队伍型 + `qingyun_atk_*` 19 条语义一字未动**（v472 D261② 的「6 条队伍型不能照抄」原样）。
- **J-30 落地（逐套隔离、一套一验）**：`data\增益-BUFFS.js` **509 → 506 条**。`chenri` **2 → 1**：`chun_set5`（椿 19 条白名单）＋`chenri_p5_丹瑾`（10 条）→ **`chenri_p5_{chr}`**，触发面改用**原文的类型词** `skill:"普攻"` + `triggerTypes:["普攻","重击"]`（原文只写「使用普攻或重击时」，没点名技能）；`yongzhu` 的 **elem 半条 3 → 1**：`zan_set5_elem`／`cjyd_p5b`／`yongzhu_p5b_菲比` → **`yongzhu_p5b_{chr}`**（`onStack:{光噪效应,min:10}` 读法一字未动）；**crit 半条三条保留**（白名单 6/3/3 各不相同，按裁决**不硬合并**）。实例 id 仍逐字：`chenri_p5_椿`／`chenri_p5_丹瑾`／`yongzhu_p5b_菲比`（**菲比的卡一位不动**）、`yongzhu_p5b_赞妮`／`yongzhu_p5b_漂泊者-衍射`。
- **触发面等价（D269）**：按「伤害类型 ∪ 施放类型」逐角色**双向枚举** `DATA_SKILLS_DB`：椿 **19/19**、丹瑾 **10/10**，双向差集皆空（注意 椿 `a11/a26/a31/a32` = 普攻**伤害** + 共鸣技能**施放**、`z1` = 普攻类型 + 重击施放；只用 `type` 判会错）。⇒ **只改名、不改判据**（C510 ① 现场换回两条复制写法，同实例 id 下 cum／逐行 dmg／逐行 `buffIds` **逐位相同**）。
- **★ 改名没动数字（机器可查）**：改前漂移 **13 张**（12 椿 + 1 光主 `rotation/漂泊者-衍射@c0.ln10` 第 7 行），**非账本差异行 = 0**；`manifest.relock.oldValues` **6 文件 / 85 处全是 `buffIds` 字符串路径、没有一条数字路径**；重锁理由写明「数字一位不动、只有 buffIds 变」。
- **★ 两条预设基线一位不动（派单预期「赞菲光应下降」未兑现）**：今折守 **1,089,426.575757075（常量 1089427）**／赞菲光 **2,339,257.704993412（常量 2339258）**。原因逐条：赞妮与光主**都穿** yongzhu 且同在赞菲光队（派单前提为真），但 ① elem 半条的「10 层光噪」门槛在赞菲光里**从未达成** —— 账本实测 67 行里 `yongzhu_p5b_*` **0 行**；② crit 半条**没收敛**（仍逐角色绑定 ⇒ 窗天然只归本人）；⇒ **没有可撤销的虚高**（摘掉实例归属判据时两条基线也逐位不动，71／67 行全同）。这是**可解释的 0**，方向也不是上升 ⇒ 停点未触发。**本批没有基线改口**（C5／plan 卡／manifest 三处一字未改）。
- **回扫口径修正（v473 的 7 → 实测 9）**：口径 = 「同一张卡 `panels` 里 `spec.set` 相同的角色数 ≥ 2」⇒ `yongzhu` **9 张**（v473 只数了 comp 卡，漏了 `rotation/漂泊者-衍射@c0.ln9/ln10` 两张）、`xmzs` **1 张**（`comp/锁暝~心/r01/outro`；`xmzs_p5a` **无 id 模板** ⇒ 实例归属无从区分、不适用，登记另批）、`qingyun` 8 张（`forNext`/`onfield`、不在射程）、`chenri`/`ckml`/`xgcf`/`rslg` **0 张**。
- **成对判据卡 2 张（派单硬要求）**：`comp/丹瑾~椿/z11/mateBothWear`（**两人同穿、各自开窗各自吃**：吃/中 **23,995.351 = 对照 23,995.351**、比值**精确 ×1**、账本只含 `chenri_p5_丹瑾`）；`comp/丹瑾~椿/e11/mateTriggersMeNot`（**两人同穿、只有椿触发**：丹瑾那一击 e11 是共鸣技能、**不在触发面**，但她**本人穿着这套** ⇒ 只有实例归属那半挡得住：**5,609.511 = 对照**、账本 0 条 chenri）。两张在摘掉实例归属时判红（→ **26,568.119**／**6,443.019**）。
- **★ 反向自证三档（真树独占、逐档逐位还原）**：还原基线 `html sha256 B8B507C2…59EEB2`／943,772 B／CRLF 0、`增益-BUFFS.js sha256 4E26E560…1960D2`／212,361 B／CRLF 0。① **摘实例归属** ⇒ `baseline-run` **1059/1061**（2 张新成对卡）＋ `test-engine` 失败 **5 项**（C495/C498/C508/C509/C510）；② **摘 `wear`** ⇒ `baseline-run` **1061/1061 全绿** ＋ 失败 **1 项**（C508 ①，直调 `Engine.Buff.isActive`）⇒ **两半判据的鉴别力必须分开证（D267）**，「卡网绿」既不能证明 `wear` 在、也不能证明实例归属在；③ **`chenri_p5_{chr}.triggerTypes` 去掉「重击」** ⇒ **1057/1061**（4 张丹瑾卡）＋ 失败 **5 项**（C455/C457/C495/C497/C510）。
- **验收**：指纹 **exit 0／2935 行／差异 0**；`--vs-archive`（tag v473 / `8b5c48c`）**差异行 0／硬失败 0／exit 0 = 构造性的 0**（`--rows` 3,097 行里 `chenri`／`chun_set5`／`yongzhu_p5b`／`ckml`／`xgcf`／**`椿`** 全 0 命中 ⇒ 指纹里没有椿的轴）｜`baseline-run` **1061/1061**（闸0 ✓ 60/268/296/148/288/1・文件面 328、闸1 60/266/2、**闸1b 三处逐字** 1089427／2339258、闸1c 140、闸2 **17/17**）｜`test-engine` **两档串行均 510 项**（沙箱档子会话 `5d2ed96f1152fcee08`；唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**，CLI 层由完全访问档补验）｜schema **H=0**（W S3 73／S4 1／S5 0 不新增）｜`phase-fields` **exit 0**（343 条 rules、踩点 0）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**。
- **纪律**：26 号 **§4.77 / D267~D269**（`wear` 与实例归属数字上冗余、两半鉴别力分开证／改账本 id 的等价判据 = 同实例 id 下逐位且复制侧必须用新 id，门槛在预设队里从不达成要写成**可解释的 0**／类型词⇔白名单要逐角色双向枚举、触发面靠单技能卡）。报告 `_work\v474-实例归属与改名收敛.md`；112 号 **§7.9** 回执；备份 `_backup\v474-实例归属与改名收敛\pre\`（**含 html** ＋ `增益-BUFFS.js` ＋ 2 脚本 ＋ `fp-archive-8b5c48c.json`）。
- **后续（下一批材料）**：① `xmzs_p5a` 无 id 模板（`comp/锁暝~心/r01/outro` 是「两人同穿 xmzs」的卡）⇒ 补 `{chr}` = 新造 id 空间、会动 1 张卡账本；② 27 条自身型通配条目仍无 `wear`（`clqz_p5a/b/c` 等，加 `wear` 会动数字）；③ `yongzhu` crit 半条 6/3/3 若要合并，得等原文口径统一；④ 若将来 elem 半条在预设队里真正开门，要重走一次赞菲光基线改口。

## v475（2026-11-24）用通用写法接 `nybs`／`smwgzy` 两套（`ygyczy` 队伍型整套交出）

- **这一批解决的是什么**：v472~v474 把「套装条目通用化」的机制建完（`wear:true` + id 模板 `{chr}` + 命中遍实例归属），v475 是**第一次用它接新套装** —— 目标是证明「以后接一套 5 件套 = 加一条数据、加 2~3 张卡」，**不再逐穿戴者复制**。范围 = v464 剩余 6 套里的前三（按上界排序）：`nybs` 14.86%、`smwgzy` 14.81%、`ygyczy` 12.15%。
- **`nybs` 凝夜白霜（5 件套，冷凝）**：原文 `data\声骸-套装.js:6`（库街区官方 WIKI 合鸣 `catalogueId=1219`，**抓取时间未记**）p2「冷凝伤害提升10%」＋ p5「使用**普攻或重击**后，冷凝伤害提升10%，该效果**可叠加3层**，持续15秒。」⇒ **1 条** `nybs_p5_{chr}`（`chr:"*"` + `wear:true` + id 模板；`zone:"elem"`+`elemType:"冷凝"`；`skill:"普攻"`+`triggerTypes:["普攻","重击"]`；`value:0.30`）。p2 **不重复落条目**（`echoBonus()` 的 `set.p2.includes(elem)` 本来就给 +10%，C511 ① 钉住）。
- **`smwgzy` 碎梦亡鬼之魇（p1 单段）**：原文 `:15`「角色为敌人添加【骇破·偏移】时，自身普攻伤害加成和重击伤害加成提升35%，持续15秒。」⇒ **2 条** `smwgzy_p1a_{chr}`／`smwgzy_p1b_{chr}`（`zone:"skill"` + `type:普攻/重击`、`onEffect:"骇破·偏移"`、0.35/15s）。**「到底哪几段没接」结清**：`DATA_ECHOES` 里本套**只有 p1**（没有 p2/p3/p5）⇒ v464 记的「5/3 件套 0 读点」与「p3 型 0 读点」**是同一段**；`set.p2` 是 `undefined` ⇒ **2 件套通道结构性不存在**（不是失效）。C512 ② 钉成断言 `p1=true p2=false p3=false p5=false`。
- **★ 3 层怎么落（唯一一处与派单字面不一致，口径已交裁）**：`nybs` 只有**一个**触发词（普攻或重击），第 2/3 层来自**同一触发词的重复施放** ⇒ 静态条目表达不了「第几次」（`stack` 真层数要逐穿戴者写 `DATA_STATES`，与「不逐穿戴者复制」冲突）⇒ 落「**满 3 层 = 0.30** 一条」，先例 `chenri_p5_{chr}`（4×7.5% = 0.30）与 `lljdzx_p5b`（2×18% = 0.36）。**两档实测**（用 `dmg(v)` 对 v 线性做插值）：凌阳@c0 满层 **115,690.417（+14.8615%）** vs 真层数 **113,791.819（+12.9765%）**（差 1,898.598）；釉瑚@c0 满层 **102,803.375（+6.8723%）** vs 真层数 **98,867.582（+2.7808%）**（差 3,935.793）；单层档 105,711.261／98,396.252。⇒ 满层档**系统性高估前两击**，已登记 **112 号 J-32**（A 维持／B 改单层／C 三人各写 `stack`），本批不自行改口径。
- **数字（逐轴，卡网重锁后）**：`nybs` 凌阳 +14.8615%（c0/c1/c3）／+14.0722%（c6）；釉瑚 +6.8723%（c0/c1）／+6.4968%（c3）／+7.0000%（c6）。`smwgzy` 丽贝卡 +2.6359%／+2.4495%／+2.1892%／+6.3104%（c0/c1/c3/c6）；露西 +6.1910%／+6.1817%／+6.8623%／+6.9929%。**每行 Δ 比值 = `1 + v/dmgMult_row`**（凌阳 z11 `dmgMult 2.498`⇒1.120096、z12 `1.94`⇒1.154639；露西四行 `2.678`⇒1.130695 逐位相同），逐行 Δ 相加 = 整轴差。
- **★ 两条预设基线一位不动**：今折守 **1,089,426.575757075（常量 1089427）**／赞菲光 **2,339,257.704993412（常量 2339258）** —— 两条预设队 6 人**一个都不穿**这三套（手写配装表 `data\方案-配装.js` 与 `SET_BY_ELEM` 都查过）。**本批没有基线改口**。
- **★ 9 张新卡（首要是「三张卡/套」）**：收益 `rotation/珂莱塔@c0.nyWear` **72,866.330** vs 惰性 `xlls` `.nyLazy` **63,108.754** = **+9,757.576（+15.4615%）**｜白吃 `comp/凌阳~釉瑚/a11/mateWearsMeNot` **7,316.240 = 对照**（×1、账本无 nybs）｜两人同穿 `comp/凌阳~釉瑚/a11/mateBothWear` **8,447.617 = 对照**（×1、账本只有 `nybs_p5_凌阳`）｜收益 `rotation/心@c0.smWear` **100,919.206** vs `.smLazy`（无套装）**90,242.780** = +11.8308%｜套装门 `rotation/露西@c0.smLazy` **423,865.517 = 改前绝对值**（账本 0 条 smwgzy）｜白吃 `comp/心~露西/a08/mateWearsMeNot` **9,428.887 = 对照**｜两人同穿 `comp/露西~心/a01/mateBothWear` **8,000.983 = 对照**（账本只有 `smwgzy_p1a_露西`）。
- **★ 第三方要按「反应式加成」挑（D271）**：白吃卡第一版用丽贝卡当施加者 ⇒ 比值 **1.103571079**（不是 ×1），根因 = 丽贝卡专武【碎骨】的「队伍中的角色攻击 +24%」触发条件正是「附加【骇破·偏移】」；换成露西（【蜃影】三档全是 self）后回到精确 ×1。两人同穿卡同理：用丽贝卡当受益者时她自己的碎骨照样被打到（1.19021737）⇒ 改成「露西当受益者 + 心当开窗者」。另外**对照侧的 prep 也要一致**：`soloAxis` 第一版只留目标那一击 ⇒ 露西 e01 的蜃影只在轴侧生效（1.4360 里混进 ×1.0637），改成「同一条轴删掉第三方」（D199③）后回到 ×1。
- **两张人工区间卡按 D187 自算改口**：`comp/釉瑚/e11/vs-noCharm` `[1.86,1.98]→[1.74,1.85]`＝`(1.899+0.30+1.75)/(1.899+0.30)=3.949/2.199=1.795816`；`vs-noCharm-c2` `[2.76,2.93]→[2.51,2.67]`＝`5.699/2.199=2.591633`（两侧同时 +0.30；旧值口径与作废原因写进 note）。
- **★ 反向自证五档（数据侧、真树独占、逐档逐位还原 `增益-BUFFS.js sha256 C17445516D130DC5…`／217,228 B／CRLF 0）**：A 摘 `nybs_p5_{chr}.fromSet` ⇒ **1052/1070**（18 张）＋ test 失败 2（C459 孤儿／C511 ①）｜B `value` 0.30→0.10 ⇒ 1052/1070 ＋ 1｜C 摘 `smwgzy_p1a_{chr}.onEffect` ⇒ **1043/1070**（28 张，**含 `rotation/嘉贝莉娜@c0.fyOff`** —— 它拿 smwgzy 当「完整惰性替代」，正常态仍惰性 `16,233.755`／账本 0 条，只有把 `onEffect` 摘掉才漂 ⇒ **这张卡现在也在守这套必须惰性**，D272）＋ 3｜D id 模板→常量 ⇒ 1052/1070 ＋ 2｜**E 摘 `wear` ⇒ `1070/1070` 卡网全绿 ＋ 2 项红（C511 ⑥ 直调 `Engine.Buff.isActive` `on 0→1`）＝ D267 复现**。
- **验收**：指纹 **exit 0／2935 行／差异 0**；`--vs-archive`（tag v474 / `c56c0d4`）**32 角色 / 125 段轴 / 2935 行 / 差异 0 / 硬失败 0 = 构造性的 0**（`--rows` 里 `nybs`／`smwgzy` **各 0 命中**，而这些角色在 `AXES`：釉瑚 63／丽贝卡 91／露西 71／珂莱塔 53 行，凌阳不在 ⇒ **D205 第二种缺口**）｜`baseline-run` **1070/1070**（闸0 ✓ 60/273/296/152/288/1・文件面 333、闸1 60/271/2、**闸1b 三处逐字**、闸1c 140、闸2 **17/17**）｜`test-engine` **两档串行均 512 项**（沙箱档子会话 `5d2e4fe4b75235c5e3`；唯一跳过 = C454 CLI 子判据 `EPERM spawnSync`，**跳过 ≠ 通过**）｜schema **H=0**（W S3 73／S4 1 不新增，BUFFS 509）｜`phase-fields` **exit 0**（343 条 rules、踩点 0）｜⑥⑦=（无）｜rb `--strict` 0｜`domtest` **9/9**。
- **纪律**：26 号 **§4.78 / D270~D272**（「N 层」要先问「几个触发词」，单一触发词必须把满层档 vs 真层数档量化再落／套装门/白吃卡的第三方要按「它对什么事件反应」挑，**反应式**团队加成同样要排除，对照侧 prep 也要一致／接线一套「写着没人读」的套装后要重扫「谁把它当惰性替代」，并用「把它改坏」证明那张对照卡真的在守）。报告 `_work\v475-套装三套通用写法.md`；112 号 **§7.10** 回执；备份 `_backup\v475-套装三套通用写法\pre\`（**含 html** ＋ `增益-BUFFS.js` ＋ 2 脚本 ＋ `机制-状态.js` ＋ `fp-archive-c56c0d4.json`）。
- **后续（下一批材料）**：① `ygyczy` 整套未做（**J-34**：`forNext` 队伍型 + 受益者面板「谐度破坏增幅」+「切换至其他角色即结束」三件事）；② `nybs` 层数读法（**J-32**）；③ `smwgzy` 的 `onEffect` 粗判据（**J-33**：原文「自身添加」那半没建模，同句 4 条先例同形）；④ v464 剩余 6 套里已做 6 套（`fylmzy`/`liujin`/`bllyzy`/`ckml`/`rslg`/`xgcf` + 本批 `nybs`/`smwgzy`），剩 `ygyczy`/`yyynzw`/`xjtdzl`/`sxbazm`/`mtyxzd` 等。

- **v478（J-35 落地）**：通配条目 `chr:"*"` 的**第三层坑** = 链门读 `cfg("*")={}` ⇒ 恒假、条目静默失效。修法：`Engine.Buff.cfgOf(b)`（`chainOf`→实名`chr`→null）+ schema S2 硬契约「通配+chain 必写 chainOf」+ 队伍型链门**按条目所属角色**判。同时把「受益面」判据收成唯一出处 `Engine.Buff.benefitOf`（hit 主循环/两处补算/`TL.harmStep` 共用）——`harmStep` 原来只判 `zone==="harm"`，通配化后让露西的骇破响应白吃丽贝卡 30 点（C347 `58,182.376350→74,050.297172`）。**新纪律**：放宽一个条目的触发面时，必须把所有「按 zone 汇总」的汇总点扫一遍。验收：test-engine 514 项／baseline-run 1075/1075／baseline 1089427·2339258 未动／指纹 2935 行差 0／`--vs-archive` exit 1 真实数字差（53 行 + 4 段累计，逐行归因见 `_work\v478-通配配置读取.md` §1.7）。遗留：`migrate-fingerprint` 的跨角色链口径未统一（两版修法都误伤达妮娅，已还原）。


## v479（2026-11-24）· 指纹「显式链声明表」（修 v478 守护件缺陷）+ 补验 v478 沙箱档 + `xlls_p5b` 评估

- **这一批解决的是什么**：v478 把跨角色链门做出来了（`chainOf`），但**指纹工具**只给「当前轴的角色」设链、队友沿用环境残留 ⇒ 跨角色链门在指纹里**白开窗**（丽贝卡链 0 累计 +1,709.51）。本批把它修成「显式链声明表」，顺手补验了 v478 的沙箱档，并评估了 v477 登记的 `xlls_p5b`（结论 = **缺原语，未做**）。
- **起点自证**：`41ceb7d`（v478），但**工作区不干净**（`M _scripts/baseline/report/manual-checklist.md` = v478 未落库的生成物）。会话进行中 `02:34:43` HEAD 被并发推进到 `b7c2514`（v478 落库；核过该提交里没有我的任何改动）。
- **任务零（两档串行，结论一致）**：沙箱档 `全部通过 (514 项)` exit 0 —— **唯一跳过 = C454 的 CLI 子判据**（`EPERM spawnSync`，**跳过 ≠ 通过**）；完全访问档 `全部通过 (514 项)` exit 0，**同一子判据实跑**（缺 `--by`／空话 `--ref`／缺 `--ref` 三处「退出码=2 ✗」）。
- **任务一（守护件）**：`_scripts\migrate-fingerprint.mjs` 新增 **`MATE_CHAINS`**（13 条：每轴显式声明「除自己以外每个参演角色各自的链数」）＋ `validateMates()` 覆盖校验（**少写/多写都 exit 2**、只读无副作用、用引擎 `canonKey` 比对）＋ 仿真前「所有已注册角色归零 + 按声明写回（不新建配置、不补 `ensureChar`）」＋ 诊断开关 `--dump-chains`。
- **数字（实测）**：指纹 **2935 行 / 32 角色 / 125 段轴 / exit 0 / 差异 0**（行数与覆盖一位未缩水）。`--vs-archive`（v478 存档）**exit 1 + 差异 33 行 / 硬失败 37**，**全部落在丽贝卡 4 段轴**，归因唯一 = 撤销 `lx_c4_elem`（露西 4 链）白开窗：链 0 `29,891.352801532314 → 28,181.83795857755`（**Δ −1,709.514842954763**）／链 1 −1,709.514842954766／链 3 −2,461.449619543164／链 6 −3,671.056770801282；每行比值 = `1 + 0.20/dmgMult`（反解增伤池 1.82，z11 那行 1.94）⇒ **达妮娅 0 行差异**（零误伤），与 **v477 存档**比 **丽贝卡 0 行差异**（白开窗完全归零）。
- **反向自证 4 档（逐档 `sha256 4EE6AECECDD5AC9B…` 逐位还原）**：① 达妮娅轴 `赞妮 6→0` ⇒ 达妮娅 16 行、z13 `94,318.36463557655 → 51,610.42298654829`（**Δ −42,707.94164902826** = v478 那个判据数字，说明声明表真的在驱动数字）② 少声明 ⇒ exit 2「缺声明: 心」③ 多声明 ⇒ exit 2「多声明: 布兰特」④ **全量**摘归零循环 ⇒ 与存档 0 差异（白开窗回来）。★ 单跑一条轴摘归零**看不出**白开窗（该角色压根没被设过链）⇒ **反向自证要挑顺序敏感的那一档**。
- **任务二 `xlls_p5b` = 未做（缺原语）**：原文（`data\声骸-套装.js:17`）要【落雪】状态机（添加霜渐后 15 秒、**25 秒 ICD**）＋只认**共鸣解放伤害**＋暴击+25%/**6 秒**（不是现在的 15 秒）＋可延长 4 秒×至多 6 次。`DATA_STATES` 里【落雪】**0 命中**；精确接入需要「**静态套装条目按角色状态门控**」，而 `isActive` 的 `ctx` 拿不到 `st.res`、`gate:{res}` 只在 rules 上、`_mkBuff` 不支持 `fromSet` ⇒ **必须改 html**（本批明令不改）⇒ 登记 **112 号 J-36**（A 改 html 加 `resGate`／B 逐穿戴者近似但「不穿也吃」／C 继续挂着）。
- **验收**：`baseline-run` **1075/1075**（闸0 60/276/296/154/288/1・文件面 **336**、闸1 60/274/2、**闸1b 三处逐字**、闸1c 140、**闸2 17/17**）；两条基线**实测 raw**（探针直读 `planKpi().raw`）**1,089,426.575757075（1089427）/ 2,339,257.704993412（2339258）一位未动**；`test-engine` 两档 **514**；schema **H=0**（W S3 73／S4 1 不新增）；⑥⑦无；`audit-role-branches --strict` **0**；`phase-fields` **PASS**（343 条 rules、踩点 0）；`domtest` **9/9**。
- **纪律**：26 号 **§4.82 / D285~D286**（指纹链数隔离要写进「显式链声明表」＝三维隔离「轴主角色 × 参演集合 × 链数」，数值必须实测继承态／**校验与探针不许有副作用**：v479 第一版在校验里 `ensureChar` 全部参演角色，把「0 伤害的陪跑行」变成真伤害，一次比对冒出 **129 行假差异**；反向自证要挑顺序敏感的档）。报告 `_work\v479-指纹链声明与xlls.md`；112 号 v479 回执（J-36）；备份 `_backup\v479-指纹链声明与xlls\pre\`。

## ui-merge-batch1（2026-11-25 · UI 合并第 1 批：C/D/J 布局 + D6/D7 抽屉，**提交 53555db / 8c6c652**）

- **授权口径**：Wu 已同意合并（派单正文「已有的不要少」）；本批按 `_work\UI合并前功能自核-20261125.md` §9.5 的 C/D/J/R 分组动手，**只做 C 组 + D1/D2/D3/D6/D7/D8 + J1/J2/J3/J7/J8**。
- **做了什么**：顶栏压到 **48px 常驻**；新增 **左侧 288px 常驻配置栏**（`#sideBar`，`position:fixed` + 自己滚，四块**按容器 id 原样搬入**：`#secEcho` 展开 / `#secSet` `#secWeapon` `#secTarget` 默认折叠，`FOLD_DEFAULT_OFF`）；新增 `<main class="main" id="mainArea">`（**保留整页滚动** ⇒ `window.scrollTo`/`navGoto`/`onScroll`/ECharts resize 全部沿用，零改动）；主区首个节点 **吸顶条 `#stickBar` 53px**（`#sbTotal` 总伤 + `#sbSub` DPS/段/时长 + `#miniCum` inline SVG 迷你累计曲线 + 「查看全部分析 →」+ **挂锁二态**内联 SVG）；新增 **❓ 说明与口径抽屉**（`#secNotes` 7+5 条全文 + `#secSaveNote`）与 **⛁ 源数据抽屉**（`#secSrcEdit` + `#secSrcImp`，含 🕘 编辑历史按钮），内容由 `mountDrawers()` 按 id `appendChild` 归位（**节点不重建 ⇒ 渲染函数零改动**）。
- **零改动清单**：`axisRowHtml()` / `enterRowHtml()` / `patchAxisRows()` / `saveState()` / `SAVE_VER` / `buildCalcSheet()` / `renderCum()` / `renderPies()` / `renderSrcEdit()` / `renderSrcImp()` / `harmPanel` 全未动；`data\*`、`_scripts\*`、`_vendor\domtest\*` 一个字节未动。
- **三条风险处置**：① `.mini` **只写 `.stickbar .mini`**（全库无全局 `.mini` 规则，实测 `grep` 两处规则全是带作用域的）；② 轴表**没加链数/阶数列**（16 列原样）；③ 链/阶仍然只写 `ECHO_CONFIG[chr].chain/.weapon` 一份，**没有造第二份状态**。
- **实测（真浏览器）**：`topbar.h=48 sticky` / `stickBar.h=53 top=48 sticky`（滚 900 后仍 48）/ `sideBar fixed w=288:260:236（按视口）`、`scrollH 4012 > clientH 814`、`mainArea.left=236`、`docOverflowX=0`；挂锁点一下 ⇒ `body.stick-off` + `position:static` + `ui.stick="off"`，再点复原；**localStorage 只有 `ww_sim_state_v1`(v=2) / `ui.stick` / `ww_fold_v1`**（**没升 `SAVE_VER`**）。
- **Wu 点名两项真生效**：赞妮共鸣链 **0 → 6** ⇒ 总伤 **2,339,258 → 5,733,470**；谐振 **1 → 5 阶** ⇒ **2,819,478**；改回**逐位还原 2,339,258**。下拉本体仍在（chain select 7 项、`#wpRankMain` 5 项）。
- **13 处补回全在**（DOM 实测）：`#harmPanel` 5 子块 / `#axisInBar` 3 SELECT + 3 INPUT = 6 项 / `enterRowHtml` 在 / `#calcSheet` 在 / 🕘 编辑历史点开 `#srcHistModal` 成功 / `.foot` 在主区末尾 / `#toTop` 在 / `#axisFold` 在 / `cbFilter` 11 个按钮 + `#pieModal` 在 / 模态徽章未动 / `#secNotes` note-list **7 / 5** 条（全文未压缩）。
- **验收**：`verify-all --tag ui-merge-0/1/2` 各一次 ⇒ **三次都是 9 通过 / 0 失败 / 0 跳过**（31~32s）：指纹 **4023 行 / 差异 0**、`vs-archive` 差 0、`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**（闸1b 三处逐字 **1,089,427 / 2,339,258 一位未动**）、`test-engine` **539**、schema H=0、⑥⑦ 0、rb 0、phase-fields 踩点 0、`domtest` **9/9**。
- **没搬的（下批入口）**：**R 组行模板 14 列 + 行首 ▶**（碰 `axisRowHtml` ⇒ 同步 **C438 指纹自证** + `_vendor\domtest\smoke.mjs` 里「倍率在第 7 列」的硬编码）/ **A-B 行进面板**（tbody 外 `position:fixed` 单节点 + 面板头两按钮，A=`buildCfgSrc()`、B=`LAST_RES.hits[idx]`+`buildCalcSheet` 折叠四）/ **D5 完整分析抽屉**（ECharts 懒初始化 + 打开后 resize + 同一条 domtest 断言「`#chartCum` 必须画过」）/ D9/D10 偏谐块与轴级输入归位（搬家后补 `renderTargetPanel()`）/ ECharts 18 行配色。
- **纪律**：26 号 **§4.99 / D338~D340**；报告 `_work\UI合并-20261125.md`；备份 `_backup\ui-merge\pre\鸣潮伤害模拟器.html`（982,469 B / `B7F84F07…00E41`）。


## ui-merge-batch2（2026-11-25 · **UI 草稿 v6 合并第 2 批：R 组行模板 14 列 + A/B 行进面板 + D5 完整分析抽屉 + D9/D10 归位 + ECharts 配色**（**仍然不动任何数字**）

> ★ **2026-11-25 已整体回滚**（回滚批 `f41552a` / `revert-ui`；Wu 判定「模块未盘清 / B 形态偏离 v3 / 共鸣链位置错 / 该删未删」）⇒ 代码文件恢复到 `0a41179`（`鸣潮伤害模拟器.html` sha256 `B7F84F07EC346CB7D5D42F75F7BF09F5DD00CDF698DED7506926F9577BC00E41` / 982,469 B；`test-engine.mjs` / `_vendor\domtest\smoke.mjs` 同步回退，**C540 随之撤销**）。**本节以下全部内容（含提交号 `f880bd0`/`2fbe80a`/`0c2b49f`/`1d9c030`/`1d27c58`）是回滚前的历史记录，不得当现状用**；上一节 `ui-merge-batch1` 同样已回滚。权威口径 = `AGENTS.md`「已回滚」两条 ＋ `机制交流\26-声明化迁移台账.md` §4.101。

- **授权口径**：经理派单正文（第 2 批）；依据 = `C:\002START\鸣潮伤害模拟器2\_work\UI合并-20261125.md` §4 + `C:\002START\_work\UI合并前功能自核-20261125.md` §9.5/§10 + 草稿 `index-v6.html`（只读参考）。**`data\*` 5 个数据文件一字未动**。
- **两道闸（先改后动行模板）**：① `_vendor\domtest\smoke.mjs` 的 `td:nth-child(7)`（「倍率在第 7 列」）⇒ **语义定位**三档兜底（`td[data-col="mult"]` → 表头文本「倍率」→ 命中后核 `onchange` 真写 `.mult`），**不换数字**；② 行模板 byte 锚 = **C442**（不是派单写的 C438 —— C438 是「焦点按身份找回」）⇒ 按新结构**精确重录** `ROWTPL 581520/a10a6148 → 589282/b445ea42`（`plan_jin` 403642/70e601a5 → 409200/74a5bb83），判据形态一字未放宽；新增 **C540** 逐项结构断言 + 三档反向自证。
- **R 组（`f880bd0`）**：16→**14 列**（精简 12 可见）、`前置/满足/条件` 合成 `td.precond`（3 控件）、`不吃增伤`/`消耗` 降级 `col-dim`（**独立键 `ui.coldim`**，`SAVE_VER` 仍 2）、**进战行同步 14 列**、行首 ▶、操作列 ⤵↑↓✎✕、模态徽章保留、**`patchAxisRows()` 一行未改**、轴表**未加链/阶列**。
- **A/B 面板（`2fbe80a`）**：行首 ▶ → 单个 `position:fixed` 浮层（tbody 之外，`#rowPanel` 全页 1 个），面板头 `B · 本行来源（默认）`/`A · 技能合计`；B = `LAST_RES.hits` 该行命中的逐乘区 8 行 + 该步实际伤害 + 命中快照 + buff + ⚡必暴击 + ↧同步到总伤害；A = `buildCfgSrc` 的 11 列表 + 选轴步；左栏单入口 `#secAnaEntry`；**切 A/B 不重绘轴表**（连切 6 次 `[67×6]` + `data-probe` 存活）；🔍/⚙ 仍独立弹窗。`sumCfgSrc`/`cfgSrcRowsHtml` 抽成单一出处。
- **D5 抽屉（`0c2b49f`）**：`#fullDrawer` 按 id 归位 `secCum`/`secPies`/`secCalc`（**主区不再有分析卡**）；**ECharts 懒初始化** `ensureFullCharts()`（抽屉没开 = 不建实例不记签名，`__ECH_INITS=[]`）+ 打开后 `resize()` + 首次打开补 `recalc()`；`domtest` ④ 同步成「未打开必须没画过 / 打开后必须画过且逐点==cumSeries」两半；`test-engine` 7 处图表断言先 `ensureFullCharts()`。★ 实测差异：本页抽屉是 `transform: translateX(101%)` **不是 `display:none`**（容器仍有真实宽高）⇒「init 全空白」非必然，但口径照做。
- **D9/D10 + 配色（`1d9c030`）**：轴级输入 6 项搬进左栏「目标」卡（`#axisInBox`），`setAxisIn()` 补 `renderTargetPanel/renderEchoPanel/renderWeaponPanel/renderHarmPanel/renderAxisBars`；偏谐块维持轴卡内，`harmCost=1` ⇒ 读数与 `#harmPanel` 下拉同步；配色 13 组/18 行收成单一出处 **`window.ECH_PALETTE`**，**C467 改为读生产件**（原来它自带手抄配色表 ⇒ 本批唯一一次真红）。
- **`1d27c58`**：饼图扇区明细抽成具名 `showPieDetail(which,name,title)`（行为一字未改）⇒ `smoke` 新增 ⑪（11 按钮 + 按秒/逐击真重排 + 明细弹窗真开 5 行）。
- **验收**：`verify-all` **5 次全 9 通过 / 0 失败 / 0 跳过**（32~34s）：指纹 4023/差 0、`vs-archive` 差 0、`baseline-run` **1173/1173 · 闸0 ✓ · 闸2 17/17**（闸1b 三处逐字 **1,089,427 / 2,339,258 一位未动**）、`test-engine` **540 项**（+C540）、schema H=0 W 75、⑥⑦ 0、rb 0、踩点 0、`domtest` **9/9**。
- **功能实测**：链 0↔6 `2339258 ⇄ 5733470`、阶 1↔5 `2339258 ⇄ 2819478`（改回逐位还原）；进战行插入 ⇒ 68 行/td=14/面板写「时刻标记不产伤害」；环编辑历史弹窗能开；**零新增 box-shadow/filter/backdrop-filter**。
- **纪律**：26 号 **§4.100 / D341~D344**（按语义定位替换序号定位｜byte 锚改结构要重录+配结构断言｜懒初始化判据成对｜搬家补刷新链、测试不许复制生产常量）；报告 `_work\UI合并-20261125.md` **§8**；备份 `_backup\ui-merge2\pre\`（HEAD 版 html + test-engine.mjs + smoke.mjs）。

## v496（2026-11-25 · **J-8 批 1「怪物目标建模 · 数据模型 + 引擎侧」（不含 UI）** —— 默认态四字段从怪物表推导但逐字不变、两条基线一位不动、`effTotal` 6 处收口为零数字变化）

- **授权口径**：本批**没有用户直接授权**（`role=user` 拍板 0 条）；执行依据 = **数字助理 2026-11-25 05:45 派单正文**（依据链 = 112 号 §1.8 Wu 2026-11-23「J-8 要做」＋ 6 条规格原文；`_work\v458-怪物目标建模设计.md` 的三批拆分与 D1~D4）。**不动任何 UI / DOM / 样式**（另一条线在 `C:\002START\鸣潮UI研究\` 重做）。
- **做了什么（7 条派单逐条）**：① `TARGET_CFG` 扩成一只怪的完整配置（`monId`/`name`/`tier`/`cost`/`defense`/`hp`）＋ 批 3 预留位 `MON_QUEUE`/`MON_IDX`/`MON_MODE`（恒空/0/0）；② `curMon()` 单怪**返回 `TARGET_CFG` 本体引用**；③ 血量默认 **`Infinity`** ＋ 归一 `monHpNorm()`；④ 防御区**不再写死 1592**，改读表规则 `防御(Lv)=800×(1+0.01×(Lv−1))`（**Lv100=1592 逐位、Lv120=1752**，旧式给 1736.727=错）；⑤ `resF = max(0.1,…)` 10% 地板**只核实登记**（全库 5 只 100% 抗，全是棱镜 ⇒ J-68）；⑥ 怪物表 **draft → live**（`<script src>` + `DATA_FILES` + `_manifest.js` status，schema-check S5 双向闭环）；⑦ 默认怪 **`340000331 天演溯心`**（海啸级/COST4/七抗全 10/防御 1592）四字段与旧硬编码**逐字相同**。
- **D1 第一步**：`effTotal` **6 处收口成 `pushEff(dmg, details)`**（DOT/结算/震谐/附加/afterEffects/settleOnce），**累加顺序与条数一位不变**；溢出（D2/D3/D4）留批 3。
- **★ 两条预设基线一位未动**：`plan_jin 1,089,427` / `plan_zanfei 2,339,258`（闸1b **三处逐字相等**）；`SAVE_VER` 仍 **2**（未升版）。
- **验收（一条命令）**：`verify-all --tag v496-final --json --vs-archive _backup\v495-指纹覆盖\post\fp-archive-v495.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 34.6s**（指纹 **4023 行/差异 0**；`vs-archive` 差异 0；`baseline-run` **1173/1173** + 闸0 ✓ + 闸1b 三处逐字 + 闸2 17/17；`test-engine` **542 项**；schema **H=0** W 75 未新增；⑥⑦ 0；rb 0；踩点 0；`domtest` 9/9）。
- **反向自证 4 档（原文）**：① 改默认怪行 `resist.衍射 10→40` ⇒ `baseline-run 979/1173`、`C5 plan_jin 774506 / plan_zanfei 1650461`；② `hp` 改 `1093347.9` ⇒ `Mon.hpMax()=1093347.9` + C149/C543 红、**基线仍 1173/1173**（批 1 不扣血）；③ `FEATURES.monAutoCond` 打开 ⇒ 散华 C3/炽霞 C3 的 `gate` 由 `null`→`false`（"目标生命 = 100 < 70"）、整轴 `2176.1218351837942 → 1804.1351966908378`、账本两条 id 消失（**已关回**）；④ `pushEff` 改坏（`dmg*1.000001`）⇒ **29 张卡漂移** + C321/C398/C435 红。逐档 `sha256` 逐位还原（`html A77670A3…`/995,896 B、`怪物-数据.js B8BA0972…`/155,977 B）。
- **真缺陷（C149 抓出来的）**：`loadState()` 的 `TARGET` 分支原来只恢复四字段 ⇒ 读档后 `TARGET_CFG` 变成 4 键字面量：`defense` 丢（防御项静默退到"表没加载"分支，Lv120 1752→1736.7）、`hp` 丢（批 2 接着就是"无限血读成 0 血"）。已补齐，断言落在**存档往返**（C149 加严）。
- **规模**：`test-engine` **539 → 542**（+C543 怪物模型默认态 / +C544 接线契约 / +C545 效应账收口；C149 加严、C330 与 C480 按事实改口）；**卡网 1173 不变**（**没有重跑 `baseline-gen`**）；脚本侧同步 `回归探针` 的 `dataFiles` 与 `schema-check`/`audit-coverage`/`stats-terms` 的 `DATA_FILES`（否则 `DATA_MONSTERS` 缺失，`targetDefaults()` 会静默回落）。
- **断言编号避让**：**不从 C540 起** —— C540 是随回滚批撤销的 UI「14 列结构」断言（26 号 §4.101），复用会让人对不上 ⇒ 用 **C543~C545**。
- **纪律**：26 号 **§4.102 / D345~D348**（默认值改「从数据推导」的三件配套｜`Infinity` 默认值要有归一函数且**存档回读**也走它｜写死常量改读表要**以表值为锚 + 增量按表规则**、测试与生成器里那份复刻公式一起收口｜剥块注释在这份 html 上会吞字、模板串注释不许出现反引号）；报告 `_work\v496-J8批1怪物模型.md`；112 号 **§7.22** 回执（J-8 未结案 + 新登记 **J-68**）；备份 `_backup\v496-J8批1\pre\`（5 个文件逐字节）；**提交 `ed972be`**（13 files / +489 / −52）＋ post 档 `_backup\v496-J8批1\post\fp-archive-ed972be.json`（提交后 `verify-all --tag v496-post` ⇒ **9 通过 / 0 失败 · 36.1s**）。

## v497（2026-11-25 · **J-8 批 2「单目标扣血 + `defeat` 事件源 + 露西/千咲两条机制」** —— 两本账各挂自己的唯一收口、`defeat` 是第四个事件源、两条有数的机制接上且默认态一位不动）

- **授权口径**：本批**没有用户直接授权**（`role=user` 拍板 0 条）；执行依据 = **数字助理 2026-11-25 06:06 派单正文**（依据链 = 112 号 §1.8 Wu 2026-11-23「J-8 要做」＋ 6 条规格原文；`_work\v458-怪物目标建模设计.md` 三批拆分与 D1~D4）。**不动任何 UI / DOM / 样式**（`secTarget`/`renderTargetPanel`/`setTargetField`/`setTargetResist`/`resetTargetCfg` 一个字符未改）。
- **扣血两本账（D1 第二步）**：`Mon.absorb(dmg, t, src, chr)` = **唯一扣血出处**（模块级纯函数）；直伤在 `TL.record` 的 `ledger.cum += r.dmgVal` **之后**调（`src:"hit"`）、效应在 `pushEff`（批 1 收口）里 `effTotal += dmg` **之后**调（`src:"eff"`，函数新增第 3/4 参，6 个调用点补 `(ev.t||0), ev.chr`）。判据 = **逐位对账**：`book.hit ≡ Σ hits[].dmg`、`book.eff ≡ effTotal`、`上限 − 剩余 ≡ 两本之和`（C546②）。
- **`defeat` 事件源（第四个，与 v486 治疗 / v489 护盾同族）**：`rule.on:"defeat"`；`Mon.absorb` 只把 kill 塞进 `Mon.pending()`，**派发点在 `runSimulation` 每个事件末尾的唯一一处**（收口在模块作用域、拿不到局部 `_mech`），`t` = **击败时刻**；同刻去重用 `m.dead` 旗标（每只怪一生一条）。表达式新增 `evChr`（击败者）＋ **`killSrc`**（`"hit"`/`"eff"`）；档位矩阵登记 `phase-fields.mjs` 的 **`"defeat/pre"`** 行（S5 硬错误 + `node _scripts\phase-fields.mjs` 闸）。
- **两条有 KPI 的机制（原文逐字对照见报告 §4）**：
  · **露西【进程破解】**：`res.markUntil`（2 分钟，**不用 `target['傀儡标记']`** —— 表达式只暴露层数不暴露 `until`）＋ `stack.后门`（`max:2 / dur:120 / decay:"layer"`，4 条 buff：`deep 0.10`/层、**新旁路乘区 `harmMult` 0.10**/层、满 2 层各再 `0.05`，受益者钉死「露西/丽贝卡」）。数字：骇破响应 **58,182.376350 → 64,000.613985（×1.10）**、直伤累计 `+866.350399`。
  · **千咲【终点在此处】后半**：`res.jxUntil` ＋ 两条规则（`on:"defeat", if:"t <= res.jiaoUntil"` → 解弦视界 3 秒；`on:"hit", anyChr, if:"!auto && t <= res.jxUntil"` → 续虚无绞痕 30 秒）。数字：t=32 那一击 **100.547705 → 101.587079（×1.010337 = 虚湮 1 层 2% 无视防御）**、整轴 **+1.039374**。
  · **刻意的不对称**：露西原文写「**直接造成的伤害**」⇒ 读 `killSrc === 'hit'`；千咲那条没这层限定 ⇒ **不读**。套同一套判据 = 替原文改口径。
- **新增旁路乘区 `harmMult`**（`data\枚举-乘区.js` 的 `sideChannel` 3→4；读点 `TL.harmStep`，`mult *= (1+Σ)`，受益面复用 `Engine.Buff.benefitOf`）⇒ **C335/C404 的计数断言按事实改口**（`side 3→4`、`all 31→32`）。引擎两张 switch 表（add 22 / buff 28）**一位未动**，`schema-check S0 H=0`。
- **★ 默认态零影响**：血量 `Infinity` ⇒ `monAbsorb` 第一行 return ⇒ 无扣血/无 `defeat`/无溢出；`test-engine` C546① 逐条断言 + 「回 `Infinity` 后 `cum/effTotal` 与开头逐位相同」。**两条预设基线 1,089,427 / 2,339,258 一位未动**（闸1b 三处逐字）；指纹 **4023 行/差异 0**、`--vs-archive` 0、`baseline-run` **1173/1173**；`SAVE_VER` 不升版、`saveState/loadState` 一行未改（`hpCur` 是运行期字段，开场 `Mon.resetRun()` 填满）。
- **反向自证 4 档（全部真红 + 逐档 `sha256` 逐位还原，基准 `html` 1,012,464 B / `bedd3b5a…`）**：① 摘掉 `Mech.onDefeat` 派发点 ⇒ `失败 2 项`（C547/C548）｜② 效应账不扣血 ⇒ `失败 1 项`（C546：`book.eff 0 ≠ effTotal 10,860.783558`，连致死来源都从 `eff` 变 `hit`）｜③ 直伤账不扣血 ⇒ `失败 3 项`（C546 + C547 + C548，因为没有击败两条机制都不触发）｜④ 判据摘掉（C548④B，测试内 `if` 改 `false`）⇒ 同样退化。**「两本账都接了」的三重证据** = 逐位对账 + 两本账各自都能致死（绯雪轴 `src eff` / 露西轴 `src hit`）+ 各自断开都被抓。
- **规模**：`test-engine` **542 → 545**（+C546 扣血两本账与事件源 / +C547 露西 / +C548 千咲）；**卡网 1173 不变**（**没有重跑 `baseline-gen`**）；`verify-all --tag v497` ⇒ **9 通过 / 0 失败 / 0 跳过 · 35.5s**；`schema-check H=0` W 75（S3 74 / S4 1，未新增）；`phase-fields` 381 条 rules / 17 档 / 踩点 0。
- **断言编号避让**：用 **C546~C548**，仍**避开 C540**（随 UI 回滚撤销的「14 列」号，26 号 §4.101）。
- **登记不改（照实）**：① **98 号 §26（新）** —— 千咲两条规则的主语「**拥有虚湮之线的角色**」未建模（虚湮之线本体自 23 号 B4-1 起未建模、43 号 §4-Q1 待裁）⇒ 当期按「任一角色」放行，判据偏宽、只影响有击杀的轴；**不顺手把它建出来**（会动防御区数字）。② **露西第二层批 2 到不了**（单目标一生只发一次 `defeat`）⇒ 第 2 层额外 +5%/+5% 由**数据规格断言**守着，行为只断言到 1 层，不假装跑到了。③ 爱弥斯 C5（探索资源）与千咲【无解的命途】（无冷却模型）按 v458 §4.2 **只登记不接**（0 数字）。
- **纪律**：26 号 **§4.103 / D349~D352**（两本账各挂唯一收口 + 扣血入口模块级纯函数 + 派发点事件末尾唯一一处｜事件源加牙要「派发点 × 判据」成对摘、原文判据不同不许套同一套｜新增乘区三处一起改且**计数断言按事实改口**｜「上限 N 但只到得了 1 层」要如实记、**测试轴的队友必须真的会造成伤害**（`今汐 a01` 在本引擎伤害 0 ⇒ 假象））；报告 `_work\v497-J8批2扣血与defeat.md`；112 号 **§7.23** 回执；备份 `_backup\v497-J8批2\pre\`（5 个文件逐字节）；**提交 `19d7cb6`**（10 files / +799 / −27，显式路径 `git add`）＋ post 档 `_backup\v497-J8批2\post\fp-archive-19d7cb6.json`（提交后 `verify-all --tag v497-post` ⇒ **9 通过 / 0 失败 · 35.2s**，差异 0）。**两档 `test-engine` 串行**：完全访问档（本机）**545 项 / exit 0 / FAIL 0** ＋ **沙箱档子会话 `9fb1456508e6e96f22`**（`workspace-write`）⇒ 末行 **`全部通过 (545 项)`**、`TE_EXIT=0`、FAIL 0，唯一跳过 = **C454 的 CLI 子判据 `EPERM spawnSync`**（**跳过 ≠ 通过**，CLI 层由完全访问档补齐）；跑前/跑后三个文件 `sha256` **PRE == POST**（`html bedd3b5a…`/1,012,464 B、`机制-状态.js 90281e27…`/606,171 B、`test-engine.mjs 99f1df9d…`/2,165,919 B）。

## v498（2026-11-25 · **J-8 批 3「多怪队列 + 两态溢出（D2）+ 转火清零（D3）+ 单次粒度（D4）+ 露西第 2 层」** —— J-8 三批实现全部落地；默认态一位不动）

- **一句话**：`Mon.setQueue()` 装多怪 → 死亡转火 → 溢出按 `MON_MODE` 两态处理（默认状态1 = 余量转移不重复）→ 转火时清 `targetState` + `hg.v` → 直伤按 `oneHit` 逐段判死；露西【网络后门】终于能到第 2 层。
- **两态溢出的数字（Wu 原例「剩 5 受 10」）**：状态1 ⇒ A 吃 5 / B 吃 **5** / 合计 **10**；状态2 ⇒ B 吃 **10** / 合计 **15**；**两档差 = 全额 − 余量**。端到端（A=1.5 刀、B=5 刀、露西 a01×3）：状态1 合计扣血 **812.203499 = 直伤累计**、B 剩 **947.570749**；状态2 合计 **947.570749**（+135.367250 = 临死那击 270.734500 − 余量 135.367250）、B 剩 **812.203499**；两档 `cum` 相同（**溢出不进 KPI**）。
- **转火清零**：`clear` 记录 `stacks 1 / hgFrom 8.4 / t 1`；逐击【霜冻效应】清=`[[1,1],[2,1],[3,1],[4,2],[5,3]]` vs 不清=`[[1,1],[2,2],[3,2],[4,3],[5,4]]`。
- **单次粒度**：一行 `oneHit 10×3`（A 剩 15）⇒ 状态1 合计 **30**（A 15 + B 15，账序 `absorb,absorb,kill,switch,over,absorb,absorb`）；状态2 逐次 **35**（转出**段** 10）vs 整行 **45**（转出**行** 30）；真实接线（`times=3` 技能行）**3.5 刀** vs 整行 4.5 刀。
- **露西第 2 层**：默认 **58,182.376350** → 1 层 **64,000.613985（×1.10）** → 2 层 **72,727.970437（×1.25，buff 0.20/0.20/0.05/0.05）**；摘掉满层两条 ⇒ **69,818.851620（×1.20）**，`1.25/1.20 = 1.041666667`。
- **规模**：`test-engine` **545 → 549**（C549 多怪与两态 / C550 转火清零 / C551 单次粒度 / C552 露西 2 层）；卡网 **1173 不变**（没有 `baseline-gen`）；`verify-all --tag v498` ⇒ **9 通过 / 0 失败 / 0 跳过 · 35.6s**；指纹 **4023/差 0**；两条基线 **1,089,427 / 2,339,258** 一位未动；`schema-check H=0` W 75。
- **按事实改正 2 处**：① 露西 `lx_backdoor_deep2/harm2` `value:0.05` → `per: 0.025`（引擎层数 buff 值 = `per × 层数`，否则 2 层 = +10%）；② `curMon()` 判据 `length > 1` → `> 0`（单元素队列否则静默不生效）。
- **纪律**：26 号 **§4.104 / D353~D355**；近似 **98 号 §27**（转火清层粒度 = 每事件一次，逐命中要另做）；112 号 **§7.24**；报告 `_work\v498-J8批3多怪与溢出.md`；备份 `_backup\v498-J8批3\pre\`；**提交 `10175a2`**。
- **⚠ 时点**：08:20 硬截止——代码/测试/验收/提交在截止线上完成，**文档回填超时约 25 分钟**。

## v498b（2026-11-25 · J-8 批 3 补「多怪队列进存档」）

- `saveState` 写 **`MON`/`MONMODE`/`MONIDX`**；`loadState` 用 `monFromSave()` 逐字段兜底（身份查怪物表、`hp` 走 `monHpNorm`、`resist` 合并）；**旧档没有 ⇒ 队列空 = 单怪默认态**，**`SAVE_VER` 仍 2**（升版会整体拒绝旧存档）；运行期字段 `hpCur/dead/deadAt` 不进档；队列非空时 `TARGET_CFG` = 第 0 只本体（单一真身）。
- **断言 C553**（`test-engine` 549 → **550**）：不升版 + 往返逐字（A 500 / B **Infinity** / C 1000·Lv110、idx 1、mode 状态2、`hpMax Infinity`）+ 旧档回落（队列 0、`cum` 与从没存过档逐位相同）+ 清档 false。反向 2 档真红（`hp` 不归一 ⇒ 0 血；`MON: []` ⇒ 不进档），`html 15b6f858…` / 1,028,180 B 还原。
- `verify-all --tag v498b` ⇒ **9 通过 / 0 失败 · 36.1s**；两条基线一位未动；**提交 `ffce10c`**；纪律 26 号 **§4.105（D356~D357）**。
- **未修的潜伏缺陷（另立小批）**：`html:13057` `renderSetPanel` 的 `curElem` 只存在于别的函数局部（`html:13232`）⇒ `CHARS[chr].elem` 为假时抛 `ReferenceError`（浏览器被 `||` 短路掩盖）。

## v502（2026-11-25 · **清死代码**：`renderBuffTimeline` / `spectroApplier` / per-file 历史三件套共 **7 个死符号** ＋ **补 v501 沙箱档**）—— 「0 引用」不等于「死」；删符号会连坐锚点

- **授权口径**：**没有用户直接授权**（`role=user` 0 条）；执行依据 = 经理 2026-11-25 07:28 指令（v499 建议 ＋ 补沙箱档）。**未接机制、未改 UI 布局**。
- **删（html −4,126 B / 16,258→16,185 行，纯 LF）**：`renderBuffTimeline`（0 调用 + `#buffTimeline` 元素不存在 + v499 已扫出 `_teamColsCN` ReferenceError）、`spectroApplier`（0 调用，v397 后光噪判定只剩 `TL.applyEffects`）、`histKey`+`getHistory`+`pushHistory`+`HIST_PREFIX`+`HIST_MAX`（组内闭环、0 外部引用；**活的编辑历史是另一套** `BUNDLE_KEY`/`pushBundleHistory`）。
- **不删（候选待定）**：`effectCapBreakdown`（**C332 直接调用** ⇒ 测试专用诊断函数，不是死代码）；`__errBox`（动态生成 id）、`impSt_*`/`submenu_*`（前缀拼接的假阳性）。
- **连带同步（唯一超删除改动）**：`_vendor\domtest\lib\domtest.mjs` `parseEngineDataFiles()` 原以 `const HIST_PREFIX` 当 `DATA_FILES` 块**结束锚点** ⇒ 删后 domtest `check-data-list` 抛错（首跑 2/9 红）⇒ 改**结构锚** `'\n    };'`，不动任何常量名，domtest 回到 **9/9**。
- **断言 C558**（554→**555**）：7 个死符号 html 全库 **0 命中** + `"buffTimeline"` 引用 0 + **误删护栏**（`effectCapBreakdown`/`pushBundleHistory`/`buffCoverage` 三者仍在，防「一起删掉反而绿」的空断言）。**REV4** 退回删除前 ⇒ **失败 1 项 / 共 555**；还原 `html 6960F72A…C9C94EF54 / 1,028,614 B` 逐位相同。
- **★ 两条预设基线一位未动**：**1,089,427 / 2,339,258**；`baseline-run` 1173/1173 漂移 0 ⇒ **没有跑 `baseline-gen`**。0 影响性质 = **结构性**（删的都是 0 调用点符号，计算路径不经过；这与 v500/v501 的「构造性/条件不达」不同，别混用）。
- **验收**：`verify-all --tag v502b --vs-archive _backup\v501\post\fp-archive-d4b5c3e.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 35.2s**（指纹 4023/差 0、`vs-archive` 差 0、`baseline-run` 1173/1173 + 闸0 ✓ + 闸2 17/17、`test-engine` **555 项**、schema H=0 W 75、⑥⑦ 0、rb 0、踩点 0、domtest 9/9）。
- **两档 `test-engine`**：完全访问档 **555/exit 0/FAIL 0**；沙箱档 **`7e2fcedc93d1f43abd`** ⇒ **`全部通过 (555 项)` / EXIT=0 / FAIL 0**（PRE==POST）；**补 v501 沙箱档** `f7d5084f28fa459235` ⇒ **`全部通过 (554 项)` / EXIT=0**，两档唯一跳过皆 **C454 的 CLI 子判据 `EPERM spawnSync`**（跳过≠通过）。
- **纪律** 26 号 **§4.109 / D367~D369**（四反射+测试harness 全核才判死｜删符号前还要搜「谁拿它当边界锚」，换结构锚而非留死符号｜守尸断言必须配误删护栏）。报告 `_work\v502-清死代码.md`；112 号 **§7.26**；备份 `_backup\v502\pre\`。

## v501（2026-11-25 · **J-70：`enter` / `defeat` / `manual` 三档吃 `offBuffs`**（经理 07:24 裁决）—— 「关掉」不因触发档位而漏；`manual` 档证得无写入口 ⇒ 不适用）

- **授权口径**：**没有用户直接授权**（`role=user` 0 条）；执行依据 = 经理 2026-11-25 07:24 裁决。**UI/DOM/样式一个字符未改**。
- **改了什么（4 处 html）**：两个**唯一派发点**（`Mech.enter` / `Mech.onDefeat`）各补 `offIds: ev._offBuffIds`；两档各自的 `env` 补 `offIds: (hooks && hooks.offIds && hooks.offIds.length) ? hooks.offIds.slice() : []`。**判据同源**：复用 v500 的 `_isOff`，没有第二套；名单仍只有 `ev._offBuffIds` 一份。
- **三档**：`enter` **有** buff 写入口（真数据实例 = 达妮娅 ㉑ `dania_entropy_atk`，条件 `res.huan`）⇒ 已接；`defeat` **有**（今天 0 实例，两条 defeat 规则只 `set`/`gain`）⇒ 已接并在位；`manual` **没有**（`manual()` 里 `_writeBuffs`/`buffMap` 各 **0** 次，只跑 `_steps`）⇒ **不适用，如实登记**（不硬造，D365）。
- **断言 C557**（553 → **554**）：注入 3 条临时规则（跑完 `rules.length` 复位）⇒ `enter` 不关 `true`/关 `false`；`defeat` 不关 `true`/关 `false`；`manual` 注入的 buff 也不写（`buffMap.size 0`）+ 源码判据；判据同源（派发点 2 处、env 2 处）。
- **反向自证 REV3**：摘掉两处 env 的 `offIds` ⇒ **失败 1 项 / 共 554**（`①enter：关=true ②defeat：关=true ④env 接 offIds 0 处`）；还原 `html` **5B36124D…1348 1E / 1,032,740 B** 逐位相同。
- **★ 两条预设基线一位未动**：**1,089,427 / 2,339,258**（闸1b 三处逐字）；`baseline-run` **1173/1173 · 漂移 0** ⇒ **没有跑 `baseline-gen`**。
- **0 影响的性质**：指纹/`vs-archive` = **构造性**（指纹轴无 `buffStates`，且达妮娅进场形态是布景 `res.bu`、`res.huan` 不成立）；卡网 1173/1173 = **条件不达**（无「enter/defeat 写 buff + 该行关掉」的组合）；`manual` = **结构性不适用**。
- **验收**：`verify-all --tag v501 --vs-archive _backup\v500\post\fp-archive-004cbbe.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 36.1s**（指纹 4023/差 0、`vs-archive` 差 0、`baseline-run` 1173/1173 + 闸0 ✓ + 闸2 17/17、`test-engine` **554 项**、schema H=0 W 75、⑥⑦ 0、rb 0、踩点 0、domtest 9/9）。两档 `test-engine`：完全访问档 554/exit 0；沙箱档子会话 **`f7d5084f28fa459235`**。
- **纪律** 26 号 **§4.108 / D364~D366**（关掉不因档位而漏｜没有写入口的档要先证再登记、并源码钉住｜零实例机制也要先装闸、断言能造实例且注入物删净）。报告 `_work\v501-J70三档offBuffs.md`；112 号 **§7.25**；备份 `_backup\v501\pre\`。

## v500（2026-11-25 · **J-64「规则侧 buff 吃 `offBuffs`」（改 html 引擎逻辑）＋ J-49「布兰特 C4 治疗」= 新原语 `heal.chainMin`** —— 一份名单两个消费面收口；两条预设基线一位不动、卡网零漂移）

- **授权口径**：本批**没有用户直接授权**（`role=user` 拍板 0 条）；执行依据 = 数字助理 2026-11-25 07:11 派单正文（其中「**本批授权改 html（最小改动）**」= J-64 的授权）。依据链 = 112 号 **J-64**（v494 登记）/ **J-49**（v486 登记）。
- **J-64（3 处 html）**：`_evInfo` 加只读 `offIds`（= `ev2._offBuffIds`）⇒ 命中六档自动全覆盖；`_writeBuffs` 顶部 `_isOff(id)`，在 **4 个写入口**跳过（`bf.id` 原文 / `bf.from` 实名 / 模板展开实名 / 无模板实名）；`effectNotice` 档 env 同样透传。**判据同源**：静态侧 `html:7344/7352` 两条判据一字未动（同名单、同两个 id 写法）。★ **数字也会漏的根因** = `buff[].thisHit` 的两处补录（`html:6280` / `html:9003`）只判 `start/end`，**绕过** `nowActive` 的 off 过滤。
- **J-49**：`a11` 补 `heal:{flat:0, chainMin:4}`（原文 `_scripts/_appfeng-cache/1206.json` `mingzuo[3]`「每 1% 的共鸣效率回复 6.60 点生命值」）；**新原语 `heal.chainMin`** ＋ 引擎**唯一判据出处 `healLiveOf(sd, chr)`**，**5 个读点全部走它**（Cond「治疗」触发词 / Damage 量累计 / triggerBuffs 跳数窗 / utility 套装窗 / 武器双条件窗）。量侧 **记 0**（引擎四档无 ER 档；98 号 **§28**）。★ 布尔型 `heal:true` 必须**原样返回**（C210/C324 拿布尔形态当测试手法，第一版当场红 → D363）。
- **数字（C555/C556 探针实测后写）**：C555 三臂 **11,413.217**（开）/ **8,209.507**（只关 crit）/ **2,414.561**（全关），账本两臂 两条 → `[]`；C556 三臂 0 链穿 yinshi 窗口 `null`、4 链不穿 yinshi **300.722**（与 0 链逐位相同）、4 链穿 yinshi 窗口 `[1,31]` ⇒ **340.998（+40.275）**，Δatk = 0.15×白字 **787** = **118.050**、反解 atk0 = **881.440**。
- **反向两档（真红 + 逐位还原）**：REV1 摘掉 `_writeBuffs` 的 off 判据 ⇒ **失败 1 项 / 共 553**（C555：Δ **0.000**、关 arm `buffIds` 仍两条）；REV2 `chainMin` 4→0 ⇒ **失败 1 项 / 共 553**（C556：0 链也开窗 `[1,31]`、a01 340.998 = 白吃）。还原 `html` **36A3755A…C617BE86 / 1,032,186 B**、`data\角色-技能.js` **E3B9BE57…5D9A9A75 / 998,914 B** 逐位相同。
- **★ 两条预设基线一位未动**：**1,089,427 / 2,339,258**（闸1b 三处逐字）；`baseline-run` **1173/1173 · 漂移 0** ⇒ **没有跑 `baseline-gen`**。
- **0 影响的性质（分清，不含糊）**：J-64 = **构造性**（指纹轴没有任何一行带 `buffStates` —— 三态是界面输入，`grep buffStates _scripts\baseline\rotations\*.json` = **0 命中**）；J-49 = **结构性（0~3 链被 `chainMin` 关掉）＋ 条件不达（4/6 链无「治疗时」阅读者：布兰特默认套装 `bbfs`、`c6buffs` 里无 `set_yin_atk_*`；卡网无一张「布兰特 `a11` + 治疗时条目」）**。⇒ **本批的 `vs-archive 差异 0` 不许当「没改数字」的证据**（D205 第一种缺口）。
- **验收**：`node _scripts\verify-all.mjs --tag v500 --json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 35.5s**（指纹 **4023 行 / 差 0**、`vs-archive` 差 0、`baseline-run` **1173/1173** + 闸0 ✓ + 闸2 17/17、`test-engine` **553 项**、schema **H=0** W 75（S3 74/S4 1）、⑥⑦ 0、rb 0、踩点 0、domtest 9/9）。**两档 `test-engine` 串行**：完全访问档 **553 / exit 0 / FAIL 0**；沙箱档子会话 **`5317d340bf98af872f`**（`workspace-write`）⇒ **`全部通过 (553 项)` / `EXIT=0` / FAIL 0**，唯一跳过 = **C454 的 CLI 子判据 `EPERM spawnSync`**（**跳过 ≠ 通过**），跑前跑后三文件 `sha256` **PRE == POST**。
- **纪律**：26 号 **§4.107 / D361~D363**（D361 三态名单一份两消费面、漏读=账本脏+thisHit 数字漏｜D362 链门装在唯一出处、5 个读点一起走、断言源码钉读点数｜D363 双形态字段加新语义先判 `typeof`）。报告 `_work\v500-J64与J49.md`；112 号 **§7.24** 回执（**J-64／J-49 双结案**；新登记 **J-70** = enter/defeat/manual 三档要不要吃 `offBuffs`）；98 号 **§28**；备份 `_backup\v500\pre\`（5 个文件逐字节）。
- **没做**：三态面板 UI（副本线做，本批只动引擎逻辑）；`on:"enter"/"defeat"/"manual"` 三档不编名单（J-70）；J-49 量侧（ER 档缺失）；C4 护盾量 +20%（量侧 0 读者）；未加新基准卡（用 C556 三臂实测替代）。

## v499（2026-11-25 · 修 `renderSetPanel` 的 `curElem` 潜伏 ReferenceError —— 1 行级小批）

- **授权口径**：本批**没有用户直接授权**（`role=user` 拍板 0 条）；依据 = 数字助理 2026-11-25 06:59 派单正文。只做「1 处修复 + 1 条断言」，不接机制、不动 UI（UI 走副本线）、不跑 pack。
- **缺陷实测**：`renderSetPanel()`（`html:13037`）里 `firstElemOf(f, (CHARS[chr] && CHARS[chr].elem) || curElem || "")`，`curElem` 是 `renderEchoPanel()`（`html:13155`）的 `const` 局部 ⇒ elem 为假时 **`ReferenceError: curElem is not defined`**（探针 `noElem.html:0` = 抛在 `innerHTML=` 之前）。60 角色都有 `elem` ⇒ `||` 首项恒真 ⇒ 该名字**从不求值**（潜伏）。正确值 = 角色属性，取不到回落 **`"衍射"`**。
- **修法**：`|| curElem || ""` → **`|| "衍射"`**（1 行 + 2 行注释）；改后 `html` `AB7607F4…D63A` / 1,028,459 B；默认态（有 elem）**逐位不变**。
- **断言 C554**（`test-engine` **550 → 551**）：源码静态（执行代码里 `curElem` 0 次，**注释不计**）+ `elem=""` 不抛 + **回落值 = 衍射**（注入 `first.elem={衍射:0.12,冷凝:0.07}` 映射形态 ⇒ 12.0% 且 `innerHTML` 与显式衍射逐字相同）+ 对照臂（冷凝 ⇒ 7.0%；`undefined`/`null` ⇒ 12.0%）+ 注入物删净复原。**反向退档 ⇒ 只有 C554 红**，点名 `ReferenceError: curElem is not defined`，还原 `sha256` 逐位相同。
- **验收**：`verify-all --tag v499 --json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 35.2s**（指纹 4023/差 0、`baseline-run` 1173/1173 + 闸0 ✓ + 闸2 17/17、`test-engine` 551、schema H=0 W 75、⑥⑦ 0、rb 0、踩点 0、domtest 9/9）；**两条基线 1,089,427 / 2,339,258 一位未动**。
- **同类扫描（只报不修）**：候选 10 个、**真同类 1 处** = `renderBuffTimeline()`（`html:14250`）引用 `renderBuffStrip()` 的局部 `_teamColsCN`（实测 `ReferenceError`），**全库 0 调用点 = 死代码**；另 9 个是**多声明符 / 匿名形参 / 嵌套同名**误报。处置 = 登记 + 报经理（正解是随死代码一起删，另批）。
- **纪律**：26 号 **§4.106 / D358~D360**；报告 `_work\v499-curElem修复.md`；备份 `_backup\v499-curElem修复\pre\`；**提交 `a36fc3f`**（6 files / +167 / −1）。

## 2026-12-04 · UI v2 自动派生小行与技能类型标注（主体 3f6c3bb；派命中快照见本批）
- **派生归属只认真实来源**：Vue 切片在 `expandAuto` 三处派生事件上补 `srcRow: ev._rowIdx`，并在 `attach` 处补来源，另存 `ledger.autoSources = [[命中下标, 来源行, 'auto'|'attach']]`；`hits` 字段保持与原版逐字段一致（bridge 逐项对照通过）。同角色 / 同施放类型 / 最近施放 / 后台自动标记**均不单独作归属依据**。
- **展示**：只读小行穿插手动轴行（秒数、角色·名字、伤害），点开复用行检查器看时间、施放类型与乘区；原施放行显示「派生 N 击 · 合计」，与直伤分列；无来源记录按秒列「来源未确认」且不计入汇总。折枝墨鹤 21 笔归 r1（第 6 步）；今汐 e41 追加段按 attachedRow 归各自 e42（25/46 步）。
- **行检查器**：技能名下方分开标「技能类型」（伤害类型）与「施放类型」。
- **轴末口径**：派生窗口到轴末最后一步时间（= 原版 endT）；总览的 `duration` 要再减进战 startT，二者不等，未混用。
- **验收**：Vue 新增 9 项全过（81 项 / 8 红，与隔离基线 c6416e7 完全同名同数）；`verify-all` 9/9（指纹 4023 差 0、test-engine 617、两基线 1,089,427 / 2,291,162 未动）；离线单文件 2,434,051 B，无外链 JS/CSS。
- **反向验证**：去掉 `srcRow` 插桩后归属用例立刻转红，恢复后转绿。
- **派生命中快照（二次）**：点小行只显示这一笔自己的伤害类型/施放类型、Buff、乘区与资源（韶光/偏谐值/焰光，缺失时明示），来源行在末尾单独标注且不再渲染其命中列表与编辑表单；类型取引擎实际记录，不硬编码普攻（折枝派生类型是否应为普攻/协同由机制组另核）。

## 2026-12-04 · v586 全 Cost 声骸主词条（19 档：1C 生命改 22.8、3C 补防御/共鸣效率、4C 补攻击/生命/防御/治疗加成）—— 落地
- **派单**：数字助理 2026-12-04 21:27（Wu：「cost3 缺少共鸣效率主词条，cost4 缺少攻击主词条等……就都接上吧，毕竟守岸人共鸣解放，双爆是以共鸣效率结算的，还有些角色有共鸣效率转攻击的技能」）；21:46 三点追认：① 1C 生命% = **22.8%** ② 「接」3C/4C 防御 ③ **治疗加成只做展示**（「治疗量没有会影响伤害的，只是治疗触发了会影响一些 buff 是否触发」）；另有第 4 点「官方推荐配装的多选串要不要自动取首选」—— **Wu 未裁定，本批保留原配置**。
- **权威数值（两源交叉，注释就写在 `data\枚举-声骸.js` 头）**：库街区 WIKI（gamekee `mc/621735`）逐字 —— COST1 固定生命+2280／随机 攻击18%·生命**22.8%**·防御18%；COST3 固定攻击+100／随机 六属性增伤30%·攻击30%·生命30%·**防御38%·共鸣效率32%**；COST4 固定攻击+150／随机 暴击22%·爆伤44%·**攻击33%·生命33%·防御41.8%·治疗26.4%**。第二源 = 仓库内 `_scripts\afyg\sample-project.json`（1C 生命22.8／3C 共鸣效率32／3C 攻击30／4C 爆伤44，逐位相同）。★ 旧值 1C 生命 **18% 是错的**，本批改正。
- **池子**：`c1` 3 档 / `c3` 10 档 / `c4` 6 档 = **19 档**（此前 3/8/2 = 13 档，缺 1C 防御、3C 防御+共鸣效率、4C 攻击/生命/防御/治疗 共 7 档；`mainPoolOf` 三支共用同一池）。
- **引擎三支（`echoBonus`）**：`防御%` → `defPct`（进 `scale:"def"` 伤害与治疗 `_defH`）｜`共鸣效率` → `erPct`（喂 `panelEROf` → 所有 `erConv` 条目）｜`治疗加成` → `healPct`（**只展示**，`_healMul` 保持 1）。**数据写了引擎读不到**是这一族的通病，C627 就是它的防回归。
- **显示口径**：新增 `mainValTxt`（整数不带小数、非整数一位 ⇒ 22.8%／41.8%／26.4%，旧的 `toFixed(0)` 会显示成 23%／42%／26%）；原版下拉补**池外值兜底选项**「X · 原配置（未计入）」（此前池外主词条会被显示成池里第一条 = **假显示**，引擎却按 0 结算；ui-v2 早有这个兜底，原版本批对齐）；来源表与常驻摘要补 防御%／声骸共鸣效率／治疗加成；ui-v2 `echoLoadoutSource.equipmentPanel` 透出 `healBonus`、`EquipmentPanel.vue` 加「治疗加成」行。
- **卡网数字变化（逐卡归因，只有这 6 个角色的自身面板动了）**：`lifePct +0.096`（= 2×0.048，1C 生命 18→22.8）—— 卡提希娅 / 守岸人 / 景燃 / 穗穗；`erPct +0.64`（= 2×0.32，3C 共鸣效率）—— 守岸人 / 布兰特 / 穗穗 / 莫宁。连带 40 份卡/轴文件的 dmg 行与 `expect` 重锁（`baseline-run` **1173/1173 全绿**，闸0/1b/2 全过）。
- **★ 两处阈值被这次主词条顶过去了（这才是 Wu 要的「接上之后有反应」）**：① **守岸人** ER 241.04 → 星域内（自我引力 +10）**251.04** ⇒ 星域双暴**到顶**：暴击 12.5%（未顶 12.052）、爆伤 25%（未顶 24.104）；② **布兰特** ER 241.04 + 无惧浪涛2件套 10 = **251.04** ⇒ `wjltzy_p5b`（穿戴者 ER>250 ⇒ 全属性伤害+30%）**首次触发**，他 4 条轴 c0/c1/c3/c6 各 **+20.7%**（94,601→114,237 等）；③ 莫宁 ER 241.04 ⇒ 临界协议 暴击 70.52%／爆伤 141.04%（上限 80／160，**未到顶**），单技能 13,515→17,068（+26.3%）。
- **⚠ 阈值边界（照实记）**：`wjltzy_p5b` 的 `base:250` 用 `over = max(0, ER−250)` ⇒ **恰好 250.00% 给 0**；布兰特现在是 251.04，**余量只有 1.04pp** —— 把任一条 3C 共鸣效率换成别的词条就掉回 241.04、这条 30% 立刻消失（C627 把 250 / 250.01 / 251.04 三点都钉住了）。
- **治疗加成只展示（Wu 21:46）**：`healPct` 能被 `echoBonus` 读到、能显示，但 `_healMul` 保持 1 ⇒ `healTotal`／跳数／「治疗时」触发的 Buff 行为**一字不动**；C627 用「把池里的 0.264 改成 0」两臂对拍守住这条（谁把它塞进 `_healMul` 立刻红）。
- **保留原配置（Wu 未裁定的第 4 点）**：8 个角色的官方推荐里仍有 **18 个槽是池外串**（多选/别名），一律按 0 结算 —— 卜灵 3C×2「共鸣效率+攻击」+4C「治疗效果加成」｜守岸人 4C「生命」｜相里要 3C×2「导电伤害加成&导电伤害加成+攻击」+4C「暴击&暴击伤害」｜穗穗 4C「治疗效果加成」｜维里奈 3C×2「共鸣效率+攻击」+4C「治疗效果加成」｜莫宁 1C×2+4C「防御」｜菲比 3C×2「衍射伤害加成 > 衍射伤害加成+攻击」｜西格莉卡 3C×2「气动伤害加成+共鸣效率」。本批**没动** `splitOpts`／别名归一（试过又回退，见 `_work\v586` 报告 §3）。**影响面实测**：菲比轴 +35.97%（衍射增伤 0.22→0.82）｜西格莉卡 取「气动」得增伤+0.60、取「共鸣效率」则 ER 100→164 ⇒ `xg_pass_er` 从 0 直接顶到 **50% 上限**｜莫宁 `defPct` 0→0.778｜相里要 `crit` 0.429→0.649｜卜灵/维里奈 ER 0→0.64｜守岸人 `lifePct` +0.33（治疗与血量）。
- **测试**：623 → **624（+C627 八件）**：①池子 3/10/6 逐位 ②显示口径 ③三支分支 ④ER 管线 241.04/251.04 与 erConv 到顶／未到顶／250 门限 ⑤星域窗口实算（crit+0.125、爆伤+0.25、`predOn` 与实测 ±1e-9）⑥治疗加成只展示（healTotal 逐位相同）⑦别名串仍 0 + 推荐卡原样 + 源码锚点 ⑧治疗加成不进伤害乘区。**反向 5 发**（1C 生命改回 18／摘共鸣效率分支／healPct 塞进 `_healMul`／`mainValTxt` 退回 toFixed(0)／摘防御%分支）**各红**，逐位还原。
- **验收**：`test-engine` **624 / exit 0**（C5 两基线 **1,091,341 / 2,291,162 一位不动** —— 预设手写配装不含新档）｜`baseline-run` **1173/1173 / 闸0 ✓**｜`audit-duplicates` ⑥ **0**、⑦ **空**（①~⑤ 无新增）｜`migrate-fingerprint --vs-archive _backup\v585\post\fp-archive-v585.json` **4023 行差 0**；新存档 `_backup\v586\post\fp-archive-v586.json`；pre 快照 `_backup\v586\pre\`（7 份）。
- **两档串行（v586 实测）**：完全访问档 `verify-all --tag v586-full` **9 通过 / 0 失败 / 0 跳过**（fingerprint 4023 行差 0｜vs-archive 差 0｜baseline-run 1173/1173·闸0 ✓·闸2 17/17｜test-engine 624｜schema H=0/W 75｜audit ⑥0⑦0｜role-branches 0｜phase-fields 0｜domtest 9/9，44.4s）；**受限令牌档**（子会话 `541868261b2ecdbd9f`，只读复跑）：test-engine **全部通过 (624 项)** exit 0、baseline-run **1173/1173** exit 0，**全程无 EPERM/无 spawnSync 失败**，5 个受测文件 SHA-256 前后一致（`鸣潮伤害模拟器.html 0b611e91…`／`枚举-声骸.js b356752a…`／`manifest e8442f9c…`／`test-engine f744929a…` 2,814,843 B／`echoLoadoutSource a6cfff47…`），会话前后 `git status` 一致、无跟踪文件被改。提交 **`b4d591b`**（103 文件；仓库**无远程**，未推送）。
- **独立机制漏算（只登记、不在本批改；另见 112 号「效应专项待办总账」）**：`ylhc_p5c` 仍写死 `value:0.25`（原文每 1% ER→0.1%、上限 25%）；穗穗 山河水境 / 烟岚 未建模；布兰特 r1 治疗量按 ER 换算（heal 无 ER 档）；秧秧·玄翎「流响未耗尽→ER+20%」未接；角色突破「治疗加成 12%」不进任何算式；`wjltzy_p5b` 250.00 边界。

- 2026-12-04：**UI v2 装备文本入口收尾（基线 aae9334）**。角色卡新增「装备文本」dialog，桌面/手机共用，分武器、声骸套装、首位声骸三段；随当前下拉实时切换、只读、不触发配装变更，缺档明确提示。数据源：Wiki `武器_Weapons.json` 的「武器描述」组件、`DATA_ECHOES` p1/p2/p3/p5、`DATA_ECHO_4C_DB`/`DATA_ECHO_3C_DB`（旧 `DATA_ECHO_4C.desc` 兜底）；`equipmentTextSource.js` 构建期内嵌到单文件 HTML。定向 5/5；Vue 全量 75/87，12 项失败与隔离基线应用同样兼容修复后同名同数，无新增；共享九闸 9/9（4023 行差 0、1175/1175、test-engine 626、H=0、domtest 9/9）；受限档子会话 `4cc9dc603fd47c9f32` 复跑 626/exit 0、1175/1175/exit 0，五件受测文件哈希前后一致（C454 CLI 子判据 EPERM 跳过，已由完全访问档补齐）。兼容修复仅 ui-v2：`echoLoadoutSource.js` 注释反引号、`buffTraceSource.js` 的 critRate/effect:"*" 锚点、`rowBreakdown.js` critRate 显示。离线 `dist/index.html` 2,537,819 B，无外链 JS/CSS，原文已内嵌；右栏关闭，未做真机点按。

- 2026-12-06：**parallel/buff-ui 开工 —— 桌面 Buff 像素时间泳道**（数字助理 21:47 派发；独立克隆 `C:\002START\ww-parallel\lane-buff-ui`、分支 `parallel/buff-ui`、基线 `5221e89`）。只改 ui-v2 展示层与测试：新增 `BuffLaneOverlay.vue`/CSS，`useRotationWindow` 仅新增 `totalHeight` 返回且不改滚动补偿；组件通过 props 接收 core lane 的 `lanes`，测试用 mock；提供 `RotationView.buff-lane.patch`，不直接改 `RotationView.vue`。**不改**引擎/data/_scripts及禁改模型/共享入口；**不构建 dist、不碰 `_export`/`ui-v2.zip`、不推送**。

- 2026-12-06：**parallel/buff-ui 结案 —— 桌面 Buff 像素时间泳道**（基线 `5221e89`）。① `BuffLaneOverlay.vue` 按来源技能名合并同列、异名右排，窗口横向按秒映射像素、纵向复用 `offsetOf(sourceRowIdx)`；同列重叠自动向下错层，起点圆点/结束端线/稳定颜色齐全；列头 emit `toggle` 切换 144/240px，点击 emit `select` 携带精确 `sourceRowIdx`/`buffId`。② `useRotationWindow.js` 仅新增 `totalHeight` 返回，既有占位、帧合并与滚动补偿逻辑未改；112 步长轴慢滑测试通过。③ 390px 组件不渲染且 CSS 隐藏；`RotationView.buff-lane.patch` 过 `git apply --check`，原 `RotationView.vue` 零改动。④ 定向 **8/8**，ui-v2 全量 **160/160·0 失败·0 跳过**；未构建 dist、未碰 `_export`/`ui-v2.zip`、未推送。报告 `_work/lane-buff-ui.md`。

- 2026-12-06：**parallel/buff-ui 布局返工开工 —— 纵向 Buff 持续时间线**（Wu 21:57 校正方向）。每个来源技能一列，Buff 窗口从来源行向下绘制到结束时间对应的轴行像素；同来源重叠 Buff 只在列内左右分配子轨，不新增来源列。`useRotationWindow` 增加 `offsetAtTime(t)`，结束超末行钳制到 `totalHeight`；同步更新组件、测试、补丁与报告后重跑全量并提交。

- 2026-12-06：**parallel/buff-ui 纵向布局返工结案**。① 组件改为 `y=offsetOf(sourceRowIdx) → offsetAtTime(end)` 的竖直线，起点圆点/结束端线/颜色保留；同来源技能同列，重叠 Buff 按时间区间分配列内子轨，异名来源右排。② `offsetAtTime(t)` 按展示列表时间在实测偏移间插值，负值归 0、超末行钳制 `totalHeight`；既有滚动补偿未改。③ 列头仍切换 144/240px，展开显示完整技能名并加粗竖线；点击仍携带精确 `sourceRowIdx`/`buffId`。④ 定向 **9/9**，ui-v2 全量 **161/161·0 失败·0 跳过**；补丁过 `git apply --check`，`RotationView.vue` 原文件零改动；未构建 dist、未推送。
- 2026-12-09：**技能帧表编辑器（`parallel/skill-segments-frame-editor`，从 `21ee0776` 新建；父分支 `parallel/skill-segments`）** —— 行检查器新增「编辑技能帧表」：**所有有 `hits` 的技能**可用，没有 `segments` 的按 `hits.length` 生成空白帧表（全 0 / `pending-video` / `calibrated:false`，明示「尚未校准，不会参与计算」）。编辑器只改 `segments`（帧位/status/calibrated/endFrame/source/note），**倍率与协同标记只读**（真源仍是 `data` 的 `hits`/`coopSegments`），段数固定 = `hits.length`、hit 下标 0..n-1 不重复。保存 → `localStorage`（键 `ww-skill-segment-overrides/1`，结构 `{ [chr|code]: { segments, updatedAt } }`）→ `team.applySkillSegmentOverrides` 重建成员视图 → 行检查器只读段表与段账本立即更新；支持「恢复默认」（删覆盖、按原引用还原 `DATA_SKILLS_DB`）、单表/全量 JSON 导入导出。覆盖随方案/工作区/轴卡往返（`planFile` 校验 `__proto__`/`constructor`/`prototype`、非有限数、2 MiB；`bridge` 校验键 `chr|code` + 逐表 UI 校验；`factorySource.applyInput` 第一行深拷贝进 `DATA_SKILLS_DB` 且**先于** `ensureChar`/`loadSkillsFor`）。**校验唯一实现** `skillSegmentValidation.js`（编辑器实时+硬拦 / 方案导入 / 计算入参三处共用；`pending-video` 只查「全 0 + 段数对齐」，与 schema-check S5 的 C8 半段同口径）。补单：段模式行在动作起点命中下显示 **`段伤害：段1伤害 X + 段2伤害 Y = 本行总直伤 Z`**，每段再标「本段伤害」；**轴行主表（桌面/手机）仍只显示 `row.direct`，不拆**；旧聚合模式整块不渲染。读数：`ui-v2` **359/359·fail 0·skip 0**（新增 34 项）｜`baseline-run` **1246/1246·权威 0·未核 0·exempt 1**（闸0 60/420/296/181/288/1、文件面 480、闸1b 逐字、闸2 19/19）｜`test-engine` **701**｜`schema-check` **H=0·W73**｜`phase-fields` **464 rules·踩点 0**｜build exit 0·`dist/index.html` **2,962,225 B / 49ED3337…A22C79**（未提交）。`data/`+`鸣潮伤害模拟器.html`+`_scripts/` 对父提交 **0 行**；反向自证 **6 发**（摘覆盖合并 3 红 / 跳过校验 6 红 / 持久化丢失 3 红 / UI 不重算 1 红 / 恢复默认失效 2 红 / 逐段标签丢失 1 红）全部逐字节还原。提交 `4f1b0cf0`。报告 `_work/skill-segment-frame-editor.md`。
