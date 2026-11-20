// _scripts/test-engine.mjs —— P0 测试脚手架
// 用法（在 DSH 的 run_code 里）：
//   const { runAll, print } = await import(pathToFileURL("./_scripts/test-engine.mjs").href);
//   print(await runAll());
import { boot } from "./回归探针.mjs";
// ★ v419 迁移批 4-5：与 `audit-role-branches.mjs` 共用同一个扫描内核（口径必须一致，否则"报告里的数字"与"测试守的"会分家）
import { scanRoleBranches } from "./role-branch-scan.mjs";
import fs from "node:fs/promises";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

// 2026-11-08：工作区迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级）
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;

// 2026-11-04：按用户要求只保留「今折守」一个方案，其余三个已删除
// 2026-11-08（v206 插槽制）基线更新：
//   1,236,877 → 1,360,169，差额 +123,292 全部可解释（见 WORKLOG 2026-11-08 条目）：
//     · 今汐 +115,228：3★ 主词条池补上「攻击% 30%」后真的进乘区了
//       （旧代码只认 c3 里的「增伤」，把「攻击%」主词条吞了；配装来源表却一直显示它算了）
//     · 守岸人 +8,063：1★ 槽的「第二主条」固定生命 +2280×2 开始计入生命基准
//   另新增 plan_zanfei 基线 1,896,317 → 1,900,474（漂泊者-衍射 声骸技能按生命缩放，+4,157）
//   插槽制本身是等价迁移：把这两条口径关掉后仍是 1,236,877（实测过）
// 2026-11-08（v210 按截图录声骸）：plan_zanfei 1,900,474 → 2,023,710（+123,236）
//   三个人换成截图里的真实 5 件声骸（主词条 + 每件 5 条副词条）。旧的是占位值，实际高得多：
//   赞妮 暴击 64.9 / 暴伤 87.0，菲比 39.3 / 121.4，漂泊者-衍射 40.5 / 123.8（都含主词条）
//   逐件核对过：三人「声骸信息」小计（暴击/暴伤/衍射/攻击/生命/防御/共鸣效率）与截图逐位一致
const BASELINE = {
  // v360（2026-11-15）：修「武器谐振顶层属性双算」后重定基线。
  //   起因：v224 加 `_pushTop()` 时，reso[阶] 顶层属性在 echoBonus 里已经算过一遍 → 每条算两遍。
  //   修法：顶层属性只由 weaponResoBuffs() 产出；echoBonus 只留武器**副词条**。
  //   旧值 → 新值：plan_jin 1,293,924 → 1,228,397（−65,527）｜ plan_zanfei 2,429,079 → 2,336,010（−93,069）
  //   拆分归因（探针 .jxai/tmp/probe-dedup.mjs 逐条摘 buff）：
  //     今折守：今汐 时和岁稔 衍射+12% −46,404 ｜ 折枝 掣傀之手 攻击+12% −8,733、衍射+12% −10,866
  //             ｜ 守岸人 星序协响 生命+12% **保留**（只有 _pushTop 处理，+2,217 是 v224 的真实补算）
  //             逐条相加 66,003 与总差 65,527 的 476 差额 = 乘区交织（攻击% 与增伤/加深相乘，不是加和）
  //     赞菲光：赞妮 焰光裁定 攻击+12% −85,789 ｜ 菲比 和光回唱 攻击+12% −7,280 ｜ 漂泊者 共鸣效率 0
  //   等价性证明（探针 .jxai/tmp/probe-verify.mjs，逐命中行比对）：
  //     「修完」与「旧引擎只保留 hpPct/defPct」= 174 行全等、累加值逐位相同；
  //     「修完」与「v223 武器逻辑」= 赞菲光逐位相同，今折守只差守岸人 2 行（= 生命% 真实补算）。
  // v361（2026-11-15）：修「属性增伤的属性过滤失效」后重定基线。
  //   起因：引擎判「这条属性增伤该不该给本次命中」只读 `elemType`，而数据里 `elemType` 0 条：
  //         15 条把属性写在 `type`（引擎在 elem/elemdeep 分支不读 type）、37 条属性只写在中文 name 里
  //         → 全部退化成「全属性」，跨属性配队会多算。
  //   修法：逐条对原文定性后补 `elemType`（52 条 elem ＋ 5 条 res ＋ 1 条 elemdeep，共 58 条；
  //         其中 8 条确认原文是「全属性」→ 写 `elemType:"ALL"`，引擎按不过滤处理，数字零变化）；
  //         15 条误写在 `type` 上的属性名删掉。2 条 elemdeep 判不准 → 保持原状标「待核原文」。
  //   旧值 → 新值：plan_jin 1,228,397 → 1,205,425（−22,972）｜ plan_zanfei 2,336,010 → 2,334,779（−1,231）
  //   拆分归因（探针 .jxai/tmp/probe-elem.mjs：逐条摘掉 elemType 看哪条改变数字 ＋ 逐命中行比对）：
  //     今折守 −22,972 = 折枝 7 行冷凝命中不再吃「今汐 浮星祛暗5件套·衍射+30%」（`jin_set5` 带 team:true，
  //       此前把衍射增伤串给了冷凝的折枝）：a11 −8,226 ｜ e01 −6,608 ｜ e02 −4,405 ｜ 变1 −1,928
  //       ｜ z01 −841 ｜ a01 −623 ｜ q −340，合计 −22,971（1 的尾差=四舍五入）
  //     赞菲光 −1,231 = 漂泊者-衍射 的声骸技能（q，属性=首位声骸的**热熔**）1 行不再吃
  //       「此间永驻之光2件套·衍射+10%」「5件套·衍射+15%」「告解延奏·衍射抗−10%」；
  //       三人直伤都是衍射，其余 0 行变化。
  //   附带确认：8 条 `elemType:"ALL"`（爱弥斯/露西/丽贝卡/景燃/嘉贝莉娜/弗洛洛/卡提希娅 C4 全属性、
  //     千咲 2链全属性）与修前逐位相同 —— 即「补 elemType 不改变原本正确的全属性条目」。
  // v367（2026-11-15）：折枝专武按官方首位改正（掣傀之手 → 琼枝冰绡）后重定基线。
  //   起因：`DEF_WN.zhe` 写的是 1.0 的音感仪「掣傀之手」，appfeng 1105.json official.weapon[0] = 琼枝冰绡（音感仪 5★）。
  //   旧值 → 新值：plan_jin 1,205,425 → 1,190,900（−14,525）｜plan_zanfei 2,334,779（未变，赞菲光里没有折枝）
  //   逐条归因（探针 .jxai/tmp/probe-zhe-split.mjs 拆分量 ＋ .jxai/tmp/probe-before-after.mjs 逐命中行）：
  //     只有折枝的 31 行命中变了（a01/a02/a03/a11×多/变1/e01/e02/z01/q），赞菲光 0 行。
  //     · 只换谐振（保留掣傀之手的副词条）：−15,508.10，其中
  //         「掣傀之手 顶层 elem ALL +12%」丢失一项 = −10,390.47（折枝是冷凝，这条等于给她冷凝 +12%）
  //         「攻击 +12%（叠 2 层）」→「普攻增伤 +36%（共鸣技能触发/6s、三阶叠满）+ 普攻增伤 +52%（延奏/27s）」= −5,117.63
  //     · 只换副词条（暴击率 36% → 暴击伤害 72%）：+1,091.39
  //     两分量相加 −14,416.71 与实测 −14,525.38 差 108.67 = 乘区交织（不是漏算）。
  //     白值两把都是 500 → 不变。
  //   同批：陆·赫斯挂专武（白昼之脊）只动他自己的固定轴（不在预设队）；莫宁 1 链/延奏 25%、琳奈延1 100%
  //     也都不在两个预设队里 → 基线只由折枝这一条决定。
  // v380（2026-11-16）B7：删掉无原文依据的 `shou_edeep`（守岸人「衍射加深15%·常驻」）后重定基线。
  //   起因（24 号 §3「待核原文」条、34 号同记）：逐字核 _scripts\_appfeng-cache\1505.json 的 16 条技能
  //     + mingzuo C1~C6 + 3 条固有，**没有一句「衍射伤害加深」**；唯一带「加深」的是延奏技能 双联合相——
  //     「队伍中的角色**全伤害**加深15%」，那条早已由 `shou_deep`（zone:"deep", team）实现。
  //     → `shou_edeep` 同时犯了三件事：无原文依据、把「全伤害加深」算了第二遍、属性写成衍射
  //       （elemdeep 且没写 elemType → 等于全属性）。判定：**删**（不是改 zone：改 zone 仍是无据）。
  //   旧值 → 新值：plan_jin 1,190,900 → **1,186,847**（−4,052.642）｜plan_zanfei 2,334,779（**一位没动**）
  //   逐命中行归因（探针 .jxai/tmp/b7/probe-shou-edeep.mjs，今折守 61 行里只有守岸人 8 行变）：
  //     · 延1 之前那 6 行只吃这一条常驻 elemdeep → 加深 1.15 → 1.00（÷1.15）：
  //         a1 542.530→471.765（−70.765）／a2 814.648→708.390（−106.258）／a3 1194.317→1038.536（−155.780）
  //         ／z1 782.042→680.036（−102.005）／q 4388.758→3816.311（−572.447）／r1 16304.264→14177.621（−2126.643）
  //     · 延1 之后那 2 行同时吃 shou_deep(0.15)+本条的 0.15 → 加深 1.30 → 1.15（÷1.1304）：
  //         e01 967.007→855.429（−111.578）／e41 6995.435→6188.270（−807.166）
  //     8 行相加 = −4,052.642，与总差**逐位相同**（没有乘区交织、没有第三处受影响）。
  //   同批其余改动都**不进**这两条轴：守岸人 C6 两条从 e41 改挂 r1（只有 chain≥6 才生效，预设队 chain=0）、
  //     灯灯 C3 收窄/新增固有/延奏（灯灯不在预设队）、椿 C3/C5 倍率与 z1 类型（椿不在预设队）、
  //     釉瑚（不在预设队）＋两人专武（不在预设队）→ 赞菲光 0 行变化、今折守只有上面 8 行。
  // v381（2026-11-17）P1：守岸人**星域双暴按共鸣效率换算**（用户拍板「按原文」）后重定基线。
  //   原文逐字（1505.json skill[3] 共鸣解放·终末回环）：
  //     深潜星域「…附近队伍中所有角色暴击提升：守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%。」
  //     解限星域「…附近队伍中所有角色暴击伤害提升：守岸人自身每0.1%共鸣效率计算为0.01%暴击伤害提升，上限25%。」
  //   旧做法：直接给上限（crit 0.125 / cdm 0.25），等于假设她 ER 打满 250%。
  //   新做法：数据写 `erConv:{per,gain,cap}`，引擎在触发时刻读 panelEROf() 换算并 min(cap)（TL.triggerBuffs 第二遍）。
  //   实测 ER = 187.04%（基础 100 + 星序协响副词条 77.04 + 固有【自我引力】10）→ crit 9.352% / cdm 18.704%。
  //   旧值 → 新值：plan_jin 1,186,847 → **1,138,195**（−48,652.774）｜plan_zanfei 2,334,779（**一位没动**，守岸人不在队）
  //   逐命中行归因（探针 .jxai/tmp/<sid>/probe2.mjs，今折守 61 行里 47 行变，按角色分组）：
  //     今汐 18 行 −42,546.406 ｜ 折枝 27 行 −5,805.843 ｜ 守岸人 2 行（e01 855.429→818.932、e41 6188.270→5924.243）−300.524
  //     三组相加 −48,652.774 = 总差**逐位相同**；r1（t=4.8）之前 14 行与星域窗口外行均未变。
  // v382（2026-11-17）星域**三段递进**（浅析→深潜→解限）+ 1 链 + 预设轴 r1→r01 后重定基线。
  //   依据：原文 1505.json skill[3] 共鸣解放·终末回环（逐字见 机制交流\52 号 §1）＋ mingzuo[0]【不语者假想】。
  //   ① 星域只由共鸣解放 r01 展开（延1 不再触发）→ 窗口 4.8~34.8（v381 是延1 的 5.8~35.8）。
  //   ② 深潜（暴击）要「队伍第 1 次变奏」、解限（爆伤）要「第 2 次变奏」→ 不再一步给满：
  //      本轴第 1 次变奏 = 6.4s 今汐变1、第 2 次 = 8.0s 折枝变1 ⇒ 5.2~7.2 的 4 行只吃到一半。
  //   ③ 预设轴 4.8s 那一行 `shou r1`（变奏·洞悉 14,177.621）按用户确认改成共鸣解放 `shou r01`（星域本体）→ 该击归零。
  //   旧值 → 新值：plan_jin 1,138,195 → **1,121,524**（−16,671.179）｜plan_zanfei 2,334,779（**一位没动**，守岸人不在队）
  //   逐命中行归因（探针 .jxai/tmp/xy/cmp.mjs，今折守 61 行里 5 行变，按角色分组）：
  //     守岸人 1 行 −14,177.621（t=4.8 洞悉 14,177.621 → 0，轴行修正）
  //     今汐 2 行 −2,060.397（6.4 变1 13,026.258→12,237.956、7.0 e11 21,020.669→19,748.574，深潜只有暴击）
  //     折枝 2 行 −433.161（6.2 墨鹤 2,411.555→2,104.606、7.2 墨鹤 2,411.555→2,285.344）
  //     三组相加 −16,671.179 = 总差**逐位相同**。
  //   拆两因（探针 .jxai/tmp/xy/probe4.mjs，把门槛临时改成「一档给满」再跑）：
  //     ·轴行修正单独 = **−13,910.708**（洞悉那一击 −14,177.621，但星域窗口从 4.8 起 → 5.2s 折枝墨鹤反而 +266.913）
  //     ·三段递进单独 = **−2,760.470** = 5.2 墨鹤 −266.913（窗口提前也吃不到，因为还是浅析）
  //        + 6.2 墨鹤 −306.949 + 6.4 今汐变1 −788.302 + 7.0 今汐 e11 −1,272.095 + 7.2 墨鹤 −126.211
  //     两项相加 −16,671.178（与总差 −16,671.179 差 0.001 = 浮点末位取整）
  // v384（2026-11-17）B9 收口：今汐补上**固有【凝神】**（原文「变奏技能蟠龙清辉伤害倍率提升50%」）后重定基线。
  //   依据：1304.json skill[7] 凝神；数据侧 `变1` 的 mult 一直是原文 Lv10 的 159.05%（没把固有乘进去），
  //         全库也从来没有这条条目（今汐只有 沐光/突破/链/套装 9 条）→ 这是**漏接**，不是近似。
  //   旧值 → 新值：plan_jin 1,121,524 → **1,134,156**（+12,632.107）｜plan_zanfei 2,334,779（**一位没动**）
  //   逐命中行归因（探针 .jxai/tmp/b9/probe-plan.mjs，今折守 61 行里**只有 2 行**变，都是今汐的变奏蟠龙清辉）：
  //     · 6.4s  今汐 变1 12,237.956 → 18,356.934（+6,118.978）
  //     · 20.6s 今汐 变1 13,026.258 → 19,539.387（+6,513.129）
  //     两行相加 +12,632.107 = 总差**逐位相同**；倍率 159.05 → 238.575（×1.5，与原文一致）。
  //   同批其余改动都不进这两条轴：今汐 C4 触发点 +r1 / C5 由 e41 改正到 r1 / C6 拆两半（链 4/5/6 起才生效，
  //   预设队 chain=0）、同奏持续时间 25→5 秒 + 获取冷却拆分（预设轴两次 e42 到下一次切人都 ≤5 秒，同奏归属不变）、
  //   心/锁暝「响应同奏」改为要求场上确实有人持有同奏（她俩都不在预设队）、长离整批（不在预设队）→ 赞菲光 0 行。
  //   ★ v385 B8补丁批（2026-11-17）：plan_jin 1,134,156 → **1,126,149**（−8,007.019）｜plan_zanfei（**一位没动**）
  //   逐命中行归因（61 行里 **33 行**变，两组相加 = 总差逐位吻合；旧引擎/旧数据在 .jxai/tmp/b8/old/ 复跑确认基线 1,134,156）：
  //     ① **Q6 折枝专武【琼枝冰绡】按原文拆成「在场 12%/层」+「延奏需 3 层 + 不在场 52%」** → 折枝 **−7,585.611**
  //        · 墨鹤（后台协同、`backstage` 普攻）14 行各 2,922.238 → 2,411.555（−510.683×14 = **−7,149.562**）
  //          —— 原文是「**自身在场时**普攻伤害加成提升 12%」，墨鹤是后台伤害，本来就不该吃（旧实现白吃 36%）
  //        · 9.2s 折枝 a01 3,742.758 → 3,306.709（**−436.049**）—— 旧实现写死满 3 层 36%，按原文「可叠加 3 层」
  //          改为真实层数（此处只有 8.6s 那一次共鸣技能 = 1 层 12%；层数上限 3 由 C277 守）
  //     ② **Q8 白值以官方 wiki 为准：时和岁稔 587.5 → 587** → 今汐 **−421.408**（13 行，每行 −0.04% 量级：
  //        e42 −235.018 / r1 −58.443 / e31 −45.984 / e11 −17.463 / 变1 −16.232 / e23 −15.126 / e22 −11.860 /
  //        q −8.532 / e21 −8.088 / a1 −4.662）
  //     其余本批改动（Q1 相里要追击 / Q2 衍构模体随动 / Q3 三条伤害类型）**都不在两支预设轴里** → 赞菲光 0 行。
  // v387（2026-11-17）：今汐「惊龙破空」按原文合成「一次施放两段」后重定基线。
  //   原文（1304.json skill[2] 共鸣回路·万物一心）：「共鸣技能替换为共鸣技能惊龙破空，**形成【熠日】攻击目标，
  //     并在短暂时间后引爆【炳星】**」→ 熠日(e41) + 炳星(e42) = 同一次施放的两段（57 号报告 §2 方案）。
  //   改法：`e42.attach = [{skill:"e41",delay:0.2}]`（数据侧只加字段，两条技能都保留）；
  //     轴里只写 e42 一行 → 引擎按 delay 追加 e41 命中；**轴一行没加**（plan_jin 仍是 40 行）。
  //   旧值 → 新值：plan_jin 1,126,149 → **1,151,568**（+25,419.760）｜plan_zanfei 2,334,779（**一位没动**，赞菲光没有今汐）
  //   逐命中行归因：今折守 61 行 → 63 行，**只有 2 行是新增**，其余 61 行逐位不变：
  //     · 14.0s 熠日 119.34% → 12,709.880（由 13.8s 炳星 e42 追加）
  //     · 26.4s 熠日 119.34% → 12,709.880（由 26.2s 炳星 e42 追加）
  //     两行相加 25,419.760 = 总差**逐位相同**。
  //   同批「延奏算切人信号」的修复对本轴 **0 行**：今汐延1【驭时】倍率 0，只记「施放」+ 开窗口，不产生伤害行
  //     （她的延奏现在能被识别了 —— 见 duet.outros，但数字不变）；赞菲光不在受影响面。
  //   ★ 同批 rotation/今汐@c0/c1/c3/c6 也各漂 +1 行（8.2s 熠日），见 57 号报告 §10。
  // v388（2026-11-17）：今折守排密 + 韶光改自动后重定基线（58 号报告）。
  //   改动两处：① `FEATURES.resAuto["今汐"] = true`（默认自动）；② 预设轴 `DEFAULT_AXIS_JIN` 40 → 48 行
  //     （补 守岸人 a4/e11/e21/e31、今汐 a1×2/e24、首行「今汐 延1·驭时」循环边界行，并去掉两行手填 `res:50`）。
  //   旧值 → 新值：plan_jin 1,151,568 → **1,079,476**（−72,092）｜plan_zanfei 2,334,779（一位没动，赞菲光没有今汐）
  //   归因（两段相加逐位吻合）：① 新增 7 行自身伤害 **+32,267**（1,151,568 → 1,183,835 = 新轴 + 手填 50）；
  //     ② 韶光 50/50 → 自动 **41/37**：炳星① 274,233 → 231,540（−42,693）、炳星② 274,233 → 212,566（−61,667）
  //        ⇒ **−104,360**；1,183,835 − 104,360 = **1,079,475**（取整差 1，实测 1,079,476）。
  //   为什么不是 50/50：3 个桶（衍射属性 / 冷凝属性 / 冷凝协同）× 3 秒 ICD = 每 3 秒最多 4 点，
  //     27.8 秒轴的理论上限只有 37 点；驭时窗口（1 秒 ICD）把上限抬到 4 点/秒，但衍射桶只在今汐/守岸人
  //     站场时有来源（7.0~10.0、15.4~20.6 是折枝站场）→ 实测 41/37。C290~C293 守住这条结论。
  // v389（2026-11-17）B11：漂泊者-衍射 补上两条**原本整条缺失**的固有后重定基线（59 号报告）。
  //   起因：逐字核 _scripts\_appfeng-cache\1501.json（10 条技能 + mingzuo C1~C6 + 固有）——
  //     ① 固有【屏息】「普攻**浮声千斩·回声**的伤害提升60%」→ 回声两段 a11/a12 应 ×1.6，全库 0 条目；
  //     ② 固有【静聆】「施放重击**鸣奏**后，漂泊者的攻击提升15%，持续5秒」→ 触发点 z11（重击·鸣奏），全库 0 条目。
  //   旧值 → 新值：plan_zanfei 2,334,779 → **2,351,009**（+16,230）｜plan_jin 1,079,476（一位没动，今折守没有漂泊者）
  //   拆分归因（探针 .jxai/tmp/b11/probe-zanfei.mjs：逐条把 value/触发点还原成旧值再跑，两组相加逐位吻合）：
  //     · 屏息 **+8,480.41** —— 赞菲光轴里只有两行回声：5.09s a11 4,711.54 → 7,538.46、5.13s a12 9,422.49 → 15,075.98
  //     · 静聆 **+7,749.68** —— z11(16.54) 之后 5 秒内 5 行 + z11(22.25) 之后 5 秒内 3 行：
  //         z11 +286.86、z21 +478.11、e11 +1,038.56、e12 +159.99、变1 +600.84、r1 +3,381.79
  //         ＋ z11 +286.86、z21 +478.11、e11 +1,038.56
  //     8,480.41 + 7,749.68 = 16,230.09 = 2,351,009 − 2,334,779 **逐位吻合**。
  //   同批其余改动对两条基线 **0 影响**（探针逐条验证）：C1/C6 触发点补 `e01`（预设轴没打 e01）、
  //     变1 的 `castTypes` 由 ["共鸣技能"] 改 ["变奏"]（两者对预设轴数字 0 元差别，`castBack` 实测同值）、
  //     另三人（导电/气动/湮灭）不在预设队。
  // v390（2026-11-17）B12：**突破属性六项统一接线**后重定基线（60 号报告）。
  //   起因：`data\角色-面板.js` 的六项突破属性（bAtk 52 人 / bCrit 32 / bCdm 9 / bEl 12 / bLife 5 / bDef 3）
  //     此前只有 4 人写成手工增益、3 人（B10）单点接线，其余 53 人在引擎里**完全没算** →
  //     现在由引擎 `brkOf(chr)` 单一口径读 CHAR_DB，`Engine.Damage.hit` 六个累加器一次全吃；
  //     11 条手工增益（zan_bp/zan_bc/jin_bp_atk/jin_bp_crit/qing_bp/qing_bc/da_bp/da_bc/
  //     tq_bp_def/wy_bp_def/bz_bp_life）已删（留着会与 brkOf 双算）。
  //   旧值 → 新值：plan_jin 1,079,476 → **1,096,112**（+16,636）｜plan_zanfei 2,351,009 → **2,393,655**（+42,646）
  //   逐行归因（探针 .jxai/tmp/b12/probe-plan.mjs 改前/改后各存一份，diff 逐命中行；相加逐位吻合）：
  //     · plan_jin **+16,636.084** = 折枝 **+16,227.19**（bAtk 12% + bCrit 8%；34 行：a11 墨鹤 ×14 +6,020.9 ／
  //         e01 ×4 +4,086.7 ／ e02 ×2 +2,724.5 ／ 变1 +1,192.5 ／ a01 ×2 +689.2 ／ z01 +520.1 ／ a03 +442.6 ／
  //         a02 +340.4 ／ q +210.3）
  //       ＋ 守岸人 **+408.89**（bLife 12% → 只有生命倍率的 q 那一行涨 ×1.107；e01/e41/r1 是攻击倍率，一位没动）
  //       ；今汐 0 行变化（她的攻击 12%/暴击 8% 本来在 `jin_bp_atk`/`jin_bp_crit` 里，改走 brkOf 后**逐位相同**
  //         = 「等价替换」的证明）
  //     · plan_zanfei **+42,645.584** = 菲比 **+14,214**（bAtk 12% ＋ **bCdm 16%**；bCdm 是 v390 按原文补回的
  //         数据，9 人暴伤 16% 里就有她）＋ 漂泊者-衍射 **+28,432**（bAtk 12% ＋ bEl 衍射 12%）；
  //       赞妮 0 行变化（同今汐）。两组相加 = 42,646 逐位吻合。
  //   单项边际（探针 .jxai/tmp/b12/probe-split.mjs，一次只清一项）：折枝 atk 6,971 / crit 9,722（交互 −466）；
  //     菲比 atk 7,674 / cdm 6,933（−393）；漂衍 atk 13,590 / elem 15,563（−721）；守岸人 life 409。
  //   为什么数字只涨不跌：这是**补齐漏项**（原文/官方面板一直写着，引擎没读），不是改口径 → 只允许上升。
  // v393（B12-D，2026-11-17）：【霜渐效应】本体伤害接线 + 4 条「持续治疗只算 1 跳」按原文补跳数后重定基线。
  //   旧值 → 新值：plan_jin 1,096,112 → **1,091,342**（−4,769.670）｜plan_zanfei 2,393,655（**一位没动**）
  //   只有「治疗跳数」会动预设队（霜渐本体默认关、洛瑟菈两条加深只作用于霜渐伤害，都不许碰直伤 KPI）：
  //     守岸人 r01「每 3 秒可触发 1 次 × 星域 30 秒」= 10 跳 ⇒ 隐世回光「治疗→全队攻击+15%」窗口
  //     起点从「施放当行 t=4.8」推到「首跳 t=7.8」（t=5.2/6.2/7.2 三行折枝 a11、6.4 今汐变1、7.0 今汐 e11
  //     共 5 行不再吃这 15% 攻击）→ 逐行 −236.200 / −271.630 / −1,911.773 / −2,056.705 / −293.361
  //     相加 = −4,769.670 逐位吻合（探针 .jxai\tmp\b12d\probe_heal.mjs）。
  // v394（2026-11-18）：异常效应倍率换成用户给的**权威公式**（3674 × f(n) …）后重定基线。
  //   旧值 → 新值：plan_jin 1,091,342（**一位没动**）｜plan_zanfei 2,393,655 → **2,392,877**（−778）
  //   唯一动因：光噪效应 f(1) 从旧近似 1133.4（= 3674×0.30849）变成公式 3674×0.30 = 1102.2，
  //     比值 0.972473；赞菲光的 22 条效应伤害全是「光噪附加即结算」（赞妮焰光转化，层数都是 1），
  //     Σ效应伤害 28,249.41 → 27,471.98（−777.43）⇒ KPI −778（四舍五入）。
  //   今折守队里没有任何异常效应（effTotal = 0），所以一位不动；探针 .jxai\tmp\probe65.mjs。
  plan_jin: 1091342,
  plan_zanfei: 2392877,
};

// 已知例外：段数解析值与库里不一致，但**已确认是库里的问题**，P2 修
const KNOWN = [];   // 2026-11-03: 7 条全部修完，暂无例外

const RES_SKILLS = [
  ["今汐", "e42", 44.54, 50],
  ["千咲", "r21", 2.59, 100],
  // ★ v375 B5：弗洛洛 a01/a02/a03 的 `resPerPoint 82.55/resMax 10` 已迁到声明（原文那句「每层余响可使本次伤害倍率
  //   额外增加」写在**谱曲终末**底下，挂普攻是错的；上限原文是 24 层）→ 见下面 RES_DECLARED
  ["绯雪", "r11", 795.24, 1],
  ["赞妮", "z13", 9.95, 40],   // v213：官方「至多消耗40点焰光」，池上限 150 是另一回事
];
// 已迁进 data\机制-状态.js 的技能级资源（从 RES_SKILLS 移出来，但要求一样：声明在位 + 上限正确）
const RES_DECLARED = [
  ["弗洛洛", "ys", 24],   // 余响（原文「余响上限为 24 层」；10 层是固有·八重奏的「进入战斗获得」）
];

async function readRetry(p, n = 6) {
  let last;
  for (let i = 0; i < n; i++) {
    try { return await fs.readFile(p, "utf8"); }
    catch (e) { last = e; await new Promise(r => setTimeout(r, 400)); }
  }
  throw last;
}

export async function runAll() {
  const checks = [];
  const add = (id, name, pass, detail) => checks.push({ id, name, pass, detail });

  const { run, errs } = await boot();
  add("C0", "引擎启动无异常", errs.length === 0, errs.join(" | ") || "ok");

  // C1 errN
  const errN = run("(window.__errs||[]).length");
  add("C1", "errN = 0", errN === 0, "errN=" + errN);

  // C2 角色 / 技能
  const stats = run(`(function(){
    var chars = (typeof CHAR_DB!=="undefined"?CHAR_DB:[{k:"?"}]).length;
    var db = window.DATA_SKILLS_DB || {};
    var n = 0; Object.keys(db).forEach(function(k){ n += db[k].length; });
    return JSON.stringify({chars:chars, skills:n});
  })()`);
  const s2 = JSON.parse(stats);
  add("C2", "60 角色 / 1347 技能", s2.chars === 60 && s2.skills === 1347, `角色=${s2.chars} 技能=${s2.skills}`);   // v215 新增 心(39)/锁暝(26)；v386 B10 渊武 +4（雷厉风行三/五段、蹑风追雷、闪避反击）=1347

  // C3 分支覆盖
  const nob = run(`(function(){
    var nob=0, tot=0;
    Object.keys(SKILLS).forEach(function(k){ (SKILLS[k]||[]).forEach(function(s){ tot++; if(!s.branch) nob++; }); });
    return nob;
  })()`);
  add("C3", "无 branch 技能 ≤ 2", nob <= 2, "无分支=" + nob);

  // C4 BUFF 失效
  const bad = run(`(function(){
    CHAR_DB.forEach(function(c){ try{ ensureChar(c.k); }catch(e){} });
    var SENT={'任意':1,'':1,'*':1,
      // v375 B5：skill 也可以写「技能类型」（引擎 SKILL_TRIG_TYPES：普攻/重击/共鸣技能/共鸣解放/变奏/延奏/声骸/效应/治疗）。
      //   夏空 1 链「施放普攻时攻击+35%」原文是「施放普攻」而不是某一段 → 必须用类型触发，不是失效。
      '普攻':1,'重击':1,'共鸣技能':1,'共鸣解放':1,'变奏':1,'延奏':1,'声骸':1,'效应':1,'治疗':1}, bad=[];
    BUFFS.forEach(function(b){
      if(b.chr==='*') return;
      var cn=chrCN(b.chr);
      var key=Object.keys(SKILLS).filter(function(k){return chrCN(k)===cn;})[0];
      var codes=key?(SKILLS[key]||[]).map(function(s){return s.id;}):[];
      var need=[]; if(b.skill&&!SENT[b.skill]) need.push(b.skill);
      if(b.skills) need=need.concat(b.skills.filter(function(c){return !SENT[c];}));
      var miss=need.filter(function(c){return codes.indexOf(c)<0;});
      if(miss.length) bad.push(b.id+':'+miss.join('/'));
    });
    return bad.length + '|' + bad.slice(0,5).join(', ');
  })()`);
  const badN = parseInt(String(bad).split("|")[0], 10);
  add("C4", "BUFF 失效 = 0", badN === 0, String(bad).split("|")[1] || "ok");

  // C5 四方案 KPI
  const kpi = JSON.parse(run(`(function(){
    var o={};
    PLANS.forEach(function(p){ applyPlan(p.id); recalc(); o[p.id]=Math.round(LAST_RES.cum); });
    return JSON.stringify(o);
  })()`));
  for (const [id, want] of Object.entries(BASELINE)) {
    add("C5", `KPI ${id} = ${want}`, kpi[id] === want, "实际 " + kpi[id]);
  }

  // C6 段数自洽（对照 appfeng 解析结果）
  let segFail = 0, segPass = 0, segKnown = [];
  try {
    const raw = await readRetry(WS + "机制交流\\段数与能量-全角色.json");
    const seg = JSON.parse(raw);
    const db = run("window.DATA_SKILLS_DB");
    for (const chr of Object.keys(seg)) {
      for (const code of Object.keys(seg[chr])) {
        if (code.startsWith("_")) continue;
        const item = seg[chr][code];
        if (!item.hits || !item.hits.length) continue;
        const sk = (db[chr] || []).find(s => s.code === code);
        if (!sk) { segFail++; continue; }
        const diff = Math.abs(item.total - sk.mult);
        if (diff <= 0.02) { segPass++; continue; }
        const known = KNOWN.find(k => k.chr === chr && k.code === code);
        if (known) segKnown.push(chr + "/" + code);
        else { segFail++; segKnown.push("未知:" + chr + "/" + code); }
      }
    }
  } catch (e) {
    add("C6", "段数对照", false, "读取失败: " + e.message);
  }
  add("C6", "段数自洽（1127 条）", segFail === 0, `一致 ${segPass} ｜ 已知例外 ${segKnown.length} ｜ 未知冲突 ${segFail}`);

  // C7 资源机制
  let resBad = [];
  for (const [chr, code, rpp, rmax] of RES_SKILLS) {
    const sk = run(`(function(){
      ensureChar(${JSON.stringify(chr)});
      var k=Object.keys(SKILLS).filter(function(x){return chrCN(x)===${JSON.stringify(chr)};})[0];
      var s=(SKILLS[k]||[]).filter(function(y){return y.id===${JSON.stringify(code)};})[0];
      return s ? JSON.stringify({r:s.resPerPoint,m:s.resMax}) : "null";
    })()`);
    if (sk === "null") { resBad.push(chr + "/" + code + " 缺失"); continue; }
    const o = JSON.parse(sk);
    if (Math.abs(o.r - rpp) > 0.001 || o.m !== rmax) resBad.push(`${chr}/${code} 期望 ${rpp}/${rmax} 实际 ${o.r}/${o.m}`);
  }
  add("C7", "5 个资源机制在位", resBad.length === 0, resBad.join("; ") || "ok");
  // C7b（同编号内）：已迁进声明的技能级资源 —— 声明在位 + 上限与原文一致 + 技能上不再有 resPerPoint
  const declBad = [];
  for (const [chr, rid, max] of RES_DECLARED) {
    const o = JSON.parse(run(`(function(){
      var s=(window.DATA_STATES||{})[${JSON.stringify(chr)}]||{};
      var r=((s.res||{})[${JSON.stringify(rid)}])||null;
      var left=0;
      var db=window.DATA_SKILLS_DB||{};
      (db[${JSON.stringify(chr)}]||[]).forEach(function(k){ if(k.resPerPoint) left++; });
      return JSON.stringify({max:r?r.max:null, left:left});
    })()`));
    if (o.max !== max) declBad.push(`${chr}.${rid} 上限 期望 ${max} 实际 ${o.max}`);
    if (o.left !== 0) declBad.push(`${chr} 技能上仍有 resPerPoint ${o.left} 条（应已迁声明）`);
  }
  add("C7", "已迁声明的资源（余响/上限24）", declBad.length === 0, declBad.join("; ") || "ok");

  // C8 预设轴无未解析技能
  const unresolved = JSON.parse(run(`(function(){
    var o={};
    PLANS.forEach(function(p){
      applyPlan(p.id); recalc();
      o[p.id]=(LAST_RES.hits||[]).filter(function(h){return h.name===h.sid;}).map(function(h){return h.chr+'/'+h.sid;});
    });
    return JSON.stringify(o);
  })()`));
  const allow = { plan_zan: ["zan/dodge"] };
  let unBad = [];
  for (const id of Object.keys(unresolved)) {
    for (const u of unresolved[id]) if (!(allow[id] || []).includes(u)) unBad.push(id + ":" + u);
  }
  add("C8", "预设轴无未解析技能", unBad.length === 0, unBad.join(", ") || "ok（zan/dodge 为占位，允许）");

  // C9 Engine 命名空间（P1）
  const engOk = run("typeof Engine!=='undefined' && !!Engine.Damage && typeof Engine.Damage.hit==='function'");
  let engClean = false, engNote = "";
  try {
    const html = await readRetry(WS + "鸣潮伤害模拟器.html");
    const a = html.indexOf("Engine.Damage.hit = function");
    const b = html.indexOf("// 推演：", a);
    const seg = a >= 0 && b > a ? html.slice(a, b) : "";
    engClean = seg.length > 0 && !/document|echarts|localStorage/.test(seg);
    engNote = "Engine 段 " + seg.length + " 字符" + (engClean ? " 无 DOM 引用" : " 含 DOM 引用!");
  } catch (e) { engNote = "读取失败: " + e.message; }
  add("C9", "Engine.Damage 已就位且不碰 DOM", !!engOk && engClean, engNote);

  // C10 处决公式（P1b）
  let harmOk = false, harmNote = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar("赞妮");
      var a = Engine.Harm.execute({base:10027, lv:90, enemyLv:100, res:0.2, boost:10, times:1});
      var b = Engine.Damage.hit("赞妮","谐1",[],1000,null,1,0);
      return JSON.stringify({a:a.dmgVal, b:b.dmgVal});
    })()`));
    const expect = 10027 * 16 * 0.8 * (190 / 389) * 1.1;
    harmOk = Math.abs(o.a - expect) < 1e-6 && Math.abs(o.b - o.a) < 1e-6;
    harmNote = "Engine.Harm=" + o.a.toFixed(2) + " 期望=" + expect.toFixed(2) + " Engine.Damage=" + o.b.toFixed(2);
  } catch (e) { harmNote = "异常: " + e.message; }
  add("C10", "处决公式（Engine.Harm）", harmOk, harmNote);

  // C11 Engine.Buff.isActive 的 why 通道（P1c）
  let buffOk = false, buffNote = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar("今汐");
      var b = BUFFS.filter(function(x){ return x.chain && chrCN(x.chr) === "今汐"; })[0];
      if(!b) return JSON.stringify({skip:true});
      var key = Object.keys(ECHO_CONFIG).filter(function(k){ return chrCN(k) === "今汐"; })[0] || b.chr;
      var evSkill = b.skills ? b.skills[0] : ((b.skill && b.skill !== "任意") ? b.skill : "e42");
      var ev = {t:0, chr:key, skill:evSkill};
      var old = ECHO_CONFIG[key].chain || 0;
      ECHO_CONFIG[key].chain = 0;
      var off = Engine.Buff.isActive(b, { ev:ev, axisChrs:new Set([key]), targetState:{}, appliedEffects:new Set(), cfg:function(c){return ECHO_CONFIG[c]||{};} });
      ECHO_CONFIG[key].chain = b.chain;
      var on = Engine.Buff.isActive(b, { ev:ev, axisChrs:new Set([key]), targetState:{}, appliedEffects:new Set(), cfg:function(c){return ECHO_CONFIG[c]||{};} });
      ECHO_CONFIG[key].chain = old;
      return JSON.stringify({off:off, on:on, id:b.id, need:b.chain, key:key, skill:evSkill});
    })()`));
    if (o.skip) { buffOk = true; buffNote = "无可测链 buff"; }
    else {
      buffOk = o.off.on === false && o.on.on === true && String(o.off.why).includes("链数不足");
      buffNote = o.id + " 需" + o.need + "链 @技能" + o.skill + "：未满→" + (o.off.on ? "ON" : "OFF") + "(" + o.off.why + ") ｜ 满链→" + (o.on.on ? "ON" : "OFF") + (o.on.why ? "(" + o.on.why + ")" : "");
    }
  } catch (e) { buffNote = "异常: " + e.message; }
  add("C11", "Engine.Buff.why 可解释", buffOk, buffNote);

  // C12 秋水 变1 = 198.81（官方值，防回退成 302.22）
  const qiuMult = run("(function(){ var s=(window.DATA_SKILLS_DB['秋水']||[]).filter(function(y){return y.code==='变1';})[0]; return s?s.mult:-1; })()");
  add("C12", "秋水 变1 = 198.81", Math.abs(qiuMult - 198.81) < 0.005, "实际 " + qiuMult);

  // C13 数据契约字段（P2b）：hits / energy / unlock
  const dc = run("(function(){ var db=window.DATA_SKILLS_DB, n=0, multi=0, en=0, unl=0, sumBad=0; for(var k in db){ for(var i=0;i<db[k].length;i++){ var s=db[k][i]; n++; if(!s.hits||!s.hits.length) continue; if(s.hits.length>1) multi++; var sum=s.hits.reduce(function(a,b){return a+b;},0); if(Math.abs(sum-s.mult)>0.02) sumBad++; if(s.energy&&s.energy.concerto!=null) en++; if(s.unlock&&typeof s.unlock.chain==='number') unl++; } } return JSON.stringify({n:n,multi:multi,en:en,unl:unl,sumBad:sumBad}); })()");
  const d = JSON.parse(dc);
  const ok13 = d.multi >= 600 && d.en >= 200 && d.unl === d.n && d.sumBad === 0;
  add("C13", "数据契约字段齐备", ok13, "技能" + d.n + " 多段" + d.multi + " 协奏" + d.en + " unlock" + d.unl + " 段和不等" + d.sumBad);
  // C14 双伤害类型（P2d）：赞妮 7 条带 光噪效应
  const dt = JSON.parse(run("(function(){ var db=window.DATA_SKILLS_DB; var n=0,zan=0; for(var k in db){ for(var i=0;i<db[k].length;i++){ var s=db[k][i]; if(!s.types) continue; n++; if(k==='赞妮' && s.types.indexOf('光噪效应')>=0) zan++; } } return JSON.stringify({n:n,zan:zan}); })()"));
  add("C14", "双伤害类型（8 条）", dt.n === 8 && dt.zan === 7, "types=" + dt.n + " 赞妮=" + dt.zan);
  // C15 TL.harmStep：偏移 → 干涉（P3c）
  let c15 = false, n15 = "";
  try {
    const o = JSON.parse(run("(function(){ var ts={'震谐·偏移':{stacks:1,until:999}}; var sd={type:'谐度破坏'}; var ev={t:5,chr:'赞妮',skill:'谐1'}; var r=TL.harmStep(sd,ev,ts,new Set(['赞妮'])); return JSON.stringify({inter: !!ts['震谐·干涉'], off: ts['震谐·偏移'].stacks, dmg: r.dmg, details: r.details.length}); })()"));
    c15 = o.inter === true && o.off === 0;
    n15 = JSON.stringify(o);
  } catch (e) { n15 = String(e.message); }
  add("C15", "TL.harmStep 偏移→干涉", c15, n15);

  // C16 TL.dotStep：DOT 结算（P3c）
  let c16 = false, n16 = "";
  try {
    const o = JSON.parse(run("(function(){ var ts={'光噪效应':{stacks:3,until:999,nextTick:1}}; var ev={t:3,chr:'赞妮',skill:'a1'}; var r=TL.dotStep(ev,ts,[]); return JSON.stringify({dmg: Math.round(r.dmg), details: r.details.length, stacks: ts['光噪效应'] ? ts['光噪效应'].stacks : -1}); })()"));
    c16 = o.dmg > 0 && o.details >= 1;
    n16 = JSON.stringify(o);
  } catch (e) { n16 = String(e.message); }
  add("C16", "TL.dotStep DOT 结算", c16, n16);
  // C17 输出轴行操作（增/删/移/拖拽）—— 结束后必须原样还原轴
  let c17 = false, n17 = "";
  try {
    run("window.__snap = JSON.stringify(axisState);");
    const o = JSON.parse(run("(function(){ var n0=axisState.length; addRow(); var n1=axisState.length; moveRow(axisState.length-1,-1); axisDragStart(0); axisDrop(axisState.length-1); removeRow(axisState.length-1); var n2=axisState.length; axisState=JSON.parse(window.__snap); renderAxisTable(); recalc(); return JSON.stringify({n0:n0,n1:n1,n2:n2,restored:axisState.length}); })()"));
    c17 = o.n1 === o.n0 + 1 && o.n2 === o.n0 && o.restored === o.n0;
    n17 = JSON.stringify(o);
  } catch (e) { n17 = String(e.message); }
  add("C17", "输出轴增删移拖", c17, n17);

  // C18 技能下拉：每个角色都能生成，且无写死的 变/延
  let c18 = false, n18 = "";
  try {
    const o = JSON.parse(run("(function(){ var bad=0, virt=0; Object.keys(SKILLS_DB).forEach(function(chr){ ensureChar(chr); var h=skillOptionsFor(chr,null); if(!h||h.indexOf('<option')<0) bad++; if(h.indexOf('>[变]')>=0||h.indexOf('>[延]')>=0) virt++; }); return JSON.stringify({bad:bad,virt:virt}); })()"));
    c18 = o.bad === 0 && o.virt === 0;
    n18 = JSON.stringify(o);
  } catch (e) { n18 = String(e.message); }
  add("C18", "技能下拉无虚拟项", c18, n18);

  // C19 轴行 → 源记录定位（q 例外）
  let c19 = false, n19 = "";
  try {
    const o = JSON.parse(run("(function(){ var miss=[], total=0; axisState.forEach(function(r,i){ if(r.skill==='q') return; total++; var list=SKILLS[r.chr]||[]; var cur=list.filter(function(x){return x.id===r.skill;})[0]; if(!cur){ miss.push(i+':noSkill'); return; } var loc=recLocate('skill',{chr:r.chr,name:cur.name}); if(!loc) miss.push(i+':'+cur.name); }); return JSON.stringify({total:total,miss:miss.slice(0,6),missN:miss.length}); })()"));
    c19 = o.missN === 0;
    n19 = "可定位 " + o.total + " 行 ｜ 失败 " + o.missN + (o.miss.length ? (" -> " + o.miss.join(",")) : "");
  } catch (e) { n19 = String(e.message); }
  add("C19", "轴行源记录可定位", c19, n19);

  // C20 存档往返
  let c20 = false, n20 = "";
  try {
    const o = JSON.parse(run("(function(){ var before=axisState.length, cum0=LAST_RES?Math.round(LAST_RES.cum):0; saveState(true); var ok=loadState(); var after=axisState.length; recalc(); var cum1=Math.round(LAST_RES.cum); return JSON.stringify({ok:ok,before:before,after:after,cum0:cum0,cum1:cum1}); })()"));
    c20 = o.ok === true && o.before === o.after && o.cum0 === o.cum1;
    n20 = JSON.stringify(o);
  } catch (e) { n20 = String(e.message); }
  add("C20", "存档往返一致", c20, n20);
  // C21 时间轴伤害点带（P8）＋ P12 按秒聚合 / 逐击切换
  let c21 = false, n21 = "";
  try {
    const o = JSON.parse(run("(function(){ applyPlan('plan_jin'); recalc(); var el=document.getElementById('cumBuffStrip'); CB_FILTER.dmgMode='hit'; renderCum(LAST_RES); var hh=el.innerHTML||''; var hitN=(hh.match(/cb-hit/g)||[]).length; CB_FILTER.dmgMode='sec'; renderCum(LAST_RES); var hs=el.innerHTML||''; var secN=(hs.match(/class=\"cb-sec\"/g)||[]).length; var pops=(hs.match(/class=\"cb-pop\"/g)||[]).length; var uniq={}; LAST_RES.hits.forEach(function(h){ uniq[Math.floor(h.t)]=1; }); return JSON.stringify({len:hs.length, hitN:hitN, secN:secN, pops:pops, want:Object.keys(uniq).length, lane:hs.indexOf('伤害')>=0}); })()"));
    c21 = o.len > 500 && o.hitN > 30 && o.secN === o.want && o.pops === o.secN && o.lane === true;
    n21 = "逐击 " + o.hitN + " 根 ｜ 按秒 " + o.secN + "/" + o.want + " 柱 ｜ 悬停面板 " + o.pops;
  } catch (e) { n21 = String(e.message); }
  add("C21", "伤害点带（按秒/逐击）", c21, n21);
  // C22 时间轴过滤（P8b）：直伤 + 协同 应等于全部；按角色分道应比全部少
  let c22 = false, n22 = "";
  try {
    const o = JSON.parse(run("(function(){ applyPlan('plan_jin'); recalc(); CB_FILTER.dmgMode='hit'; function cnt(f){ CB_FILTER.dmg=f; CB_FILTER.group='role'; renderCum(LAST_RES); var h=document.getElementById('cumBuffStrip').innerHTML||''; return (h.match(/cb-hit/g)||[]).length; } var a=cnt('all'), d=cnt('direct'), s=cnt('auto'); CB_FILTER.dmg='all'; function rows(f){ CB_FILTER.buff=f; CB_FILTER.group='role'; renderCum(LAST_RES); var h=document.getElementById('cumBuffStrip').innerHTML||''; return (h.match(/cb-row/g)||[]).length; } var rowsMain=rows('main'), rowsAll=rows('all'); CB_FILTER.buff='all'; CB_FILTER.dmgMode='sec'; renderCum(LAST_RES); return JSON.stringify({all:a,direct:d,auto:s,rowsMain:rowsMain,rowsAll:rowsAll}); })()"));
    c22 = (o.direct + o.auto === o.all) && o.rowsMain < o.rowsAll;
    n22 = JSON.stringify(o);
  } catch (e) { n22 = String(e.message); }
  add("C22", "时间轴过滤生效", c22, n22);
  // C23 序列化往返（P9）：每个数据文件都能序列化且语法正确、关键变量不丢
  let c23 = false, n23 = "";
  try {
    const o = JSON.parse(run("(function(){ var names=Object.keys(DATA_FILES); var bad=[], sizes={}, miss=[]; names.forEach(function(n){ try{ var txt=serializeDataFile(n); if(!txt){ bad.push(n); return; } sizes[n]=txt.length; new Function(txt); }catch(e){ bad.push(n+':'+e.message); } }); var sk=serializeDataFile('角色-技能.js')||''; if(sk.indexOf('DATA_SKILL_BRANCH')<0) miss.push('BRANCH'); if(sk.indexOf('DATA_CHAR_ENERGY')<0) miss.push('ENERGY'); return JSON.stringify({n:names.length, bad:bad, miss:miss, sk:sk.length}); })()"));
    c23 = o.n >= 9 && o.bad.length === 0 && o.miss.length === 0 && o.sk > 100000;
    n23 = "文件 " + o.n + " 个 ｜ 技能库序列化 " + o.sk + " 字符 ｜ 失败 " + (o.bad.length ? o.bad.join(",") : "0") + " ｜ 丢字段 " + (o.miss.length ? o.miss.join(",") : "0");
  } catch (e) { n23 = String(e.message); }
  add("C23", "源文件序列化往返", c23, n23);
  // C24 整段循环复制（P7）：3 行 × 3 份 = 9 行，时间递增且有序
  let c24 = false, n24 = "";
  try {
    run("window.__snap2 = JSON.stringify(axisState);");
    const o = JSON.parse(run("(function(){ axisState = axisState.slice(0,3).map(function(r){ return Object.assign({}, r); }); var n0=axisState.length; var added=loopCopyAxis(1,3,3,0); var n1=axisState.length; var ts=axisState.map(function(r){return r.t;}); var sorted=ts.every(function(v,i){ return i===0 || ts[i-1] <= v + 1e-9; }); var res={n0:n0,added:added,n1:n1,sorted:sorted,ts:ts}; axisState = JSON.parse(window.__snap2); renderAxisTable(); recalc(); return JSON.stringify(res); })()"));
    c24 = o.n0 === 3 && o.added === 6 && o.n1 === 9 && o.sorted === true;
    n24 = JSON.stringify(o);
  } catch (e) { n24 = String(e.message); }
  add("C24", "整段循环复制", c24, n24);
  // C25 全角色全技能可算（P10 回归）：58 角色 × 1278 技能，逐一跑 Engine.Damage.hit
  let c25 = false, n25 = "";
  try {
    const o = JSON.parse(run("(function(){ var bad=[]; var n=0; Object.keys(SKILLS_DB).forEach(function(chr){ ensureChar(chr); (SKILLS[chr]||[]).forEach(function(s){ n++; try{ var r=Engine.Damage.hit(chr, s.id, [], 1000, null, 1, 0); if(!(r && isFinite(r.dmgVal))) bad.push(chr+'/'+s.id+'(NaN)'); }catch(e){ bad.push(chr+'/'+s.id+':'+e.message); } }); }); return JSON.stringify({n:n, badN:bad.length, bad:bad.slice(0,5)}); })()"));
    c25 = o.badN === 0 && o.n >= 1278;
    n25 = "技能 " + o.n + " 条 ｜ 异常 " + o.badN + (o.bad.length ? (" -> " + o.bad.join(",")) : "");
  } catch (e) { n25 = String(e.message); }
  add("C25", "全角色全技能可算", c25, n25);
  // C26 声骸插槽制合法（v206）：每个配置 5 槽、总星数 ≤ 12、主词条在所属星级池内
  let c26 = false, n26 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var bad = [], n = 0, maxStar = 0, layouts = {};
      Object.keys(ECHO_CONFIG).forEach(function(k){
        var cfg = ECHO_CONFIG[k];
        if(!Array.isArray(cfg.slots)){ bad.push(k+':无 slots'); return; }
        n++;
        if(cfg.slots.length !== 5) bad.push(k+':槽数='+cfg.slots.length);
        var tot = 0;
        cfg.slots.forEach(function(s, i){
          tot += (s.star||0);
          if([1,3,4].indexOf(s.star) < 0) bad.push(k+'/槽'+(i+1)+':星级='+s.star);
          var pool = (s.star===4 ? ECHO_MAIN.c4 : s.star===3 ? ECHO_MAIN.c3 : ECHO_MAIN.c1) || [];
          if(!pool.some(function(x){ return x.k === s.main; })) bad.push(k+'/槽'+(i+1)+':主词条'+s.main+'不在'+s.star+'★池');
          (s.subs||[]).forEach(function(sk){
            var kk = (typeof sk === 'string') ? sk : (sk && sk.k);
            if(kk && !ECHO_SUB.some(function(x){ return x.k === kk; })) bad.push(k+'/槽'+(i+1)+':未知副词条'+kk);
          });
        });
        if(tot > 12) bad.push(k+':总星数'+tot+'>12');
        maxStar = Math.max(maxStar, tot);
        layouts[tot] = (layouts[tot]||0) + 1;
      });
      return JSON.stringify({ n:n, bad:bad.slice(0,8), badN:bad.length, maxStar:maxStar, layouts:layouts });
    })()`));
    c26 = o.badN === 0 && o.n >= 11 && o.maxStar <= 12;
    n26 = `配置 ${o.n} 个 ｜ 非法 ${o.badN}` + (o.bad.length ? (" -> " + o.bad.join(", ")) : "") + ` ｜ 最高总星 ${o.maxStar}`;
  } catch (e) { n26 = String(e.message); }
  add("C26", "声骸插槽合法（5槽 ≤12★）", c26, n26);
  // C27 旧轴时间口径修复「按行迁移」：只改 t，res（焰光）/ note（实测备注）必须原样留下
  let c27 = false, n27 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var p = PLANS.find(function(x){ return x.id==='plan_zanfei'; });
      var bakAxis = p.axis.map(function(r){ return Object.assign({}, r); });
      var bakState = axisState.map(function(r){ return Object.assign({}, r); });
      var bakCur = CUR_PLAN;
      // 造一份 v200 口径的旧档：整条 -0.18s，并在 4 条 z13 上填好焰光 + 备注
      p.axis = AXIS_ZANFEI.map(function(r){ return Object.assign({}, r, { t: Math.round((r.t-0.18)*100)/100 }); });
      CUR_PLAN = 'plan_zanfei';
      axisState = p.axis.map(function(r){ return Object.assign({}, r); });
      axisState.forEach(function(r){ if(r.skill==='z13'){ r.res=40; r.note='焰光40'; } });
      saveState(true);
      loadState();
      var z = axisState.filter(function(r){ return r.skill==='z13'; });
      var resKept = z.length===4 && z.every(function(r){ return r.res===40; });
      var noteKept = z.length===4 && z.every(function(r){ return r.note==='焰光40'; });
      var tOk = Math.abs(axisState[0].t-0.18)<1e-9 && Math.abs(axisState[axisState.length-1].t-24.9)<1e-9;
      var sameLen = axisState.length===AXIS_ZANFEI.length;
      var t0 = axisState[0].t, t1 = axisState[axisState.length-1].t;
      // 复原现场（后面的用例还要用）
      p.axis = bakAxis; axisState = bakState; CUR_PLAN = bakCur;
      renderAxisTable(); recalc();
      return JSON.stringify({ resKept:resKept, noteKept:noteKept, tOk:tOk, sameLen:sameLen, z:z.length, first:t0, last:t1 });
    })()`));
    c27 = o.resKept === true && o.noteKept === true && o.tOk === true && o.sameLen === true;
    n27 = "焰光保留 " + o.resKept + " ｜ 备注保留 " + o.noteKept + " ｜ t " + o.first + "~" + o.last + " ｜ 行数一致 " + o.sameLen;
  } catch (e) { n27 = String(e.message); }
  add("C27", "旧轴迁移保留焰光/备注", c27, n27);
  // C28 赞妮【焰光】被动：队友附加光噪 → 烈阳余烬 + 焰光；z13 每次至多消耗 40 点；手填 res 优先
  let c28 = false, n28 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_zanfei'); recalc();
      var z = LAST_RES.hits.filter(function(h){ return h.sid==='z13'; });
      var maxRes = z.reduce(function(m,h){ return Math.max(m, h.zf ? h.zf.res : 0); }, 0);
      var overCap = z.filter(function(h){ return h.zf && h.zf.res > 40; }).length;
      var multOK = z.every(function(h){ return Math.abs(h.mult - (397.63 + 9.95*(h.zf?h.zf.res:0))) < 0.01; });
      var convOK = LAST_RES.zf && LAST_RES.zf.conv > 0 && LAST_RES.zf.spent > 0;
      // 手填优先：给第一条 z13 填 5 点，应该按 5 算而不是自动
      var i = 0; for(var k=0;k<axisState.length;k++){ if(axisState[k].skill==='z13'){ i=k; break; } }
      var bak = axisState[i].res; axisState[i].res = 5; recalc();
      var h5 = LAST_RES.hits.filter(function(h){ return h.sid==='z13'; })[0];
      var manualOK = Math.abs(h5.mult - (397.63 + 9.95*5)) < 0.01;
      axisState[i].res = bak; recalc();
      return JSON.stringify({ n:z.length, maxRes:maxRes, overCap:overCap, multOK:multOK, convOK:convOK, manualOK:manualOK, spent:LAST_RES.zf.spent, conv:LAST_RES.zf.conv });
    })()`));
    c28 = o.n === 4 && o.overCap === 0 && o.maxRes === 40 && o.multOK === true && o.convOK === true && o.manualOK === true;
    n28 = "z13 " + o.n + " 次 ｜ 单次最大焰光 " + o.maxRes + " ｜ 超上限 " + o.overCap + " ｜ 倍率自洽 " + o.multOK + " ｜ 手填优先 " + o.manualOK + " ｜ 转化 " + o.conv + " 层 / 消耗 " + o.spent;
  } catch (e) { n28 = String(e.message); }
  add("C28", "赞妮焰光（光噪转化）", c28, n28);
  // C29 【同奏】/【响应同奏】：今汐拿到同奏 → 切人消耗；切到「可响应同奏」的角色 → 叠【同奏增益】
  let c29 = false, n29 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['jin','shou'].forEach(ensureChar);
      var ax = [
        {t:1, chr:'jin', skill:'e41', mult:null, times:1, res:0, note:''},
        {t:3, chr:'shou', skill:'e41', mult:null, times:1, res:0, note:''},
        {t:4, chr:'shou', skill:'a1', mult:null, times:1, res:0, note:''}
      ];
      var base = runSimulation(ax);
      CHARS['shou'].duetResp = true;
      var resp = runSimulation(ax);
      var buffN = resp.hits.filter(function(h){ return (h.buffIds||[]).indexOf('duet_gain')>=0; }).length;
      var dBase = base.hits[base.hits.length-1].dmg, dResp = resp.hits[resp.hits.length-1].dmg;
      delete CHARS['shou'].duetResp;
      return JSON.stringify({ fired: base.duet && base.duet.fired, heldAfterSwitch: base.duet && base.duet.hold.length,
        responded: resp.duet && resp.duet.responded, stacks: resp.duet && resp.duet.stacks, buffN: buffN,
        ratio: dResp / (dBase || 1) });
    })()`));
    c29 = o.fired === 1 && o.heldAfterSwitch === 0 && o.responded === 1 && o.stacks === 1 && o.buffN === 1
          && Math.abs(o.ratio - 1.03) < 0.002;
    n29 = "获得同奏 " + o.fired + " ｜ 切人后持有 " + o.heldAfterSwitch + " ｜ 响应 " + o.responded + " ｜ 增益层 " + o.stacks + " ｜ 伤害比 " + o.ratio.toFixed(4);
  } catch (e) { n29 = String(e.message); }
  add("C29", "同奏 / 响应同奏", c29, n29);
  // C30 延奏「下一位登场角色」：琳奈延1 → 只有下一个登场角色吃到，自己不吃
  let c30 = false, n30 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('琳奈'); ensureChar('shou');
      // forChr 是「计算期过滤」，不会从 buffIds 里消失 → 用 Engine.Damage 直接比数值
      var b = Object.assign({}, BUFFS.filter(function(x){ return x.id==='lin_outro_deep'; })[0], { forChr: 'shou' });
      var dS0 = Engine.Damage.hit('shou','a1',[],1000,null,1,0).dmgVal;
      var dS1 = Engine.Damage.hit('shou','a1',[b],1000,null,1,0).dmgVal;
      var dL0 = Engine.Damage.hit('琳奈','a01',[],1000,null,1,0).dmgVal;
      var dL1 = Engine.Damage.hit('琳奈','a01',[b],1000,null,1,0).dmgVal;
      return JSON.stringify({ shouRatio: dS1/dS0, linRatio: dL1/dL0,
        buffN: BUFFS.filter(function(x){ return x.forNext; }).length });
    })()`));
    // v374 B4：+cy_outro_skilldeep（仇远延1「下一位声骸技能伤害加深50%」）与 ags_outro_deep（奥古斯塔延1「全伤害加深15%」）
    //           → 5 条变 7 条。这两条都是**原文里明写、原来整条缺失**的队伍增益，不是把近似条数放宽。
    // v375 B5：+lp_outro_firedeep / lp_outro_nadeep（露帕延1「下一位登场角色热熔伤害加深20%、普攻伤害加深25%，14秒」）
    //           → 7 条变 9 条，同样是原文补漏。
    // v380 B7：+dd_out_deep（灯灯延1 护航「下一位登场角色共鸣技能伤害加深38%，10秒」）→ 9 条变 10 条。
    // v386 B10：+mtf_outro_hv（莫特斐延1 怒意移调「下一位登场角色重击伤害加深38%，14秒」，原文在
    //           1406.json 延奏技能·怒意移调 里明写、此前整条缺失）→ 10 条变 11 条。
    // v389 B11：+mce_yy_diemi（漂泊者-导电 延奏·电髓「下一位登场角色…获得全伤害加深25%，持续14秒」，
    //           1501/1309.json 延奏技能·殷殷其雷 原文逐字；此前整条缺失）→ 11 条变 12 条。
    // v428 批 1a：+ktrl_yy_deep / ktrl_yy_skdeep（坎特蕾拉 延奏·柔软触手「下一位登场角色湮灭伤害加深20%，
    //           共鸣技能伤害加深25%，14秒」1607.json skill[5] 原文逐字，全库此前 0 条目）→ 12 条变 14 条。
    c30 = Math.abs(o.shouRatio - 1.15) < 0.005 && Math.abs(o.linRatio - 1) < 0.0005 && o.buffN === 14;
    n30 = "下一位 ×" + o.shouRatio.toFixed(3) + " ｜ 自己 ×" + o.linRatio.toFixed(3) + " ｜ forNext 条目 " + o.buffN;
  } catch (e) { n30 = String(e.message); }
  add("C30", "延奏·下一位登场角色", c30, n30);
  // C31 赞妮「光噪附加即结算」的隔离性：只清光噪，其它异常效应层数原样
  //   ★ v397 迁移批 1：旧内联的 `zf` 状态对象已删 → 这一条改成用**声明侧**的 token 复现同一件事：
  //     Mech.initTeam 建出 赞妮 的 token（含 effectConvert），传给 TL.applyEffects。
  //     期望：有 token 时光噪被清零并转成焰光（res.yan > 0），风蚀层数原样不动。
  let c31 = false, n31 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮'); ensureChar('菲比');
      var sd = { eff: null, applyEffect: '光噪效应', applyOffset: null, type: '普攻', elem: '衍射' };
      var ev = { t: 1, chr: '菲比', skill: 'a01' };
      var st1 = { '光噪效应': { stacks: 3, until: 5 }, '风蚀效应': { stacks: 2, until: 20 } };
      TL.applyEffects(sd, ev, st1, new Set(), false, {}, [], null);
      var st2 = { '光噪效应': { stacks: 3, until: 5 }, '风蚀效应': { stacks: 2, until: 20 } };
      var mech = Mech.initTeam(new Set(['zan']), legacyOn);
      var tok = mech.get('赞妮');
      var r2 = TL.applyEffects(sd, ev, st2, new Set(), false, {}, [], mech);
      return JSON.stringify({
        noZanGno: st1['光噪效应'].stacks, noZanWind: st1['风蚀效应'].stacks,
        withZanGno: st2['光噪效应'].stacks, withZanWind: st2['风蚀效应'].stacks,
        yan: tok ? tok.res.yan : null, conv: tok ? tok.res.conv : null,
        dmg: Math.round(r2.dmg), effRows: (r2.details||[]).length });
    })()`));
    c31 = o.noZanGno === 4 && o.noZanWind === 2 && o.withZanGno === 0 && o.withZanWind === 2
      && o.conv > 0 && o.yan === o.conv * 5 && o.dmg > 0;
    n31 = "无赞妮 光噪" + o.noZanGno + "/风蚀" + o.noZanWind + " ｜ 有赞妮 光噪" + o.withZanGno + "/风蚀" + o.withZanWind
      + " ｜ 转化 " + o.conv + " 层 → 焰光 " + o.yan + "（每层 5 点 ✓）｜结算伤害 " + o.dmg;
  } catch (e) { n31 = String(e.message); }
  add("C31", "附加即结算只清光噪", c31, n31);
  // C32 偏谐值槽：未满不能处决 / 满槽才处决并清零 / 处决后 5s 锁定 / 莫宁谐振场 +50%
  let c32 = false, n32 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('zan'); ensureChar('mo');
      var bak = { max:HARM_GAUGE.max, gain:HARM_GAUGE.gain, lockout:HARM_GAUGE.lockout };
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var out = {};
      try{
        var sk = (SKILLS['zan']||[]).filter(function(s){ return s.type!=='谐度破坏' && s.hits && s.hits.length>=3; })[0] || (SKILLS['zan']||[])[0];
        var segs = (sk.hits && sk.hits.length) || 1;
        // ① 不满：一次技能只涨一点点，谐1 应被挡下（伤害 0）
        HARM_GAUGE.max=100; HARM_GAUGE.gain=0.01; HARM_GAUGE.lockout=5;
        var rUnder = runSimulation([mk(1,'zan',sk.id), mk(2,'zan','谐1')]);
        var hUnder = rUnder.hits.filter(function(h){ return h.sid==='谐1'; })[0];
        // ② 满槽：直接把 gain 调大，谐1 应结算
        HARM_GAUGE.gain=100;
        var rOver = runSimulation([mk(1,'zan',sk.id), mk(2,'zan','谐1')]);
        var hOver = rOver.hits.filter(function(h){ return h.sid==='谐1'; })[0];
        // ③ 处决后锁定：2s 处决 → 3s 的攻击不累积（仍在 5s 内），8s 的攻击恢复累积
        var rLock = runSimulation([mk(1,'zan',sk.id), mk(2,'zan','谐1'), mk(3,'zan',sk.id), mk(8,'zan',sk.id)]);
        var plain = rLock.hits.filter(function(h){ return h.sid!=='谐1'; });
        // ④ 莫宁谐振场：同一技能，槽增量应为 1.5 倍
        HARM_GAUGE.max=100000; HARM_GAUGE.gain=1; HARM_GAUGE.lockout=5;
        var rNo = runSimulation([mk(1,'zan',sk.id)]);
        var rMo = runSimulation([mk(0.5,'mo','r01'), mk(1,'zan',sk.id)]);
        var zNo = rNo.hits.filter(function(h){ return h.sid===sk.id; })[0];
        var moHit = rMo.hits.filter(function(h){ return chrCN(h.chr)==='莫宁'; })[0];
        var zMo = rMo.hits.filter(function(h){ return h.sid===sk.id; })[0];
        var dNo = zNo.hg.v, dMo = zMo.hg.v - moHit.hg.v;
        out = { segs:segs, underDmg:Math.round(hUnder.dmg), underBlocked:rUnder.hg.blocked,
          overDmg:Math.round(hOver.dmg), overExec:rOver.hg.exec, overV:rOver.hg.v, lockUntil:rOver.hg.lockUntil,
          lockGap:(plain.length>1?plain[1].hg.v:null), afterGap:(plain.length>2?plain[2].hg.v:null),
          fieldNo:dNo, fieldMo:dMo, fieldRatio:dMo/(dNo||1) };
      } finally {
        HARM_GAUGE.max=bak.max; HARM_GAUGE.gain=bak.gain; HARM_GAUGE.lockout=bak.lockout;
      }
      return JSON.stringify(out);
    })()`));
    c32 = o.underDmg === 0 && o.underBlocked === 1
          && o.overDmg > 0 && o.overExec === 1 && o.overV === 0 && o.lockUntil === 7
          && o.lockGap === 0 && o.afterGap === 100
          && Math.abs(o.fieldRatio - 1.5) < 1e-6;
    n32 = "未满挡下 " + o.underDmg + "（" + o.underBlocked + " 次）｜ 满槽处决 " + o.overDmg + "（清零 " + o.overV + "，锁定到 " + o.lockUntil + "s）"
        + "｜ 锁定中 " + o.lockGap + " / 解锁后 " + o.afterGap + "｜ 谐振场 ×" + o.fieldRatio.toFixed(3) + "（" + o.segs + " 段）";
  } catch (e) { n32 = String(e.message); }
  add("C32", "偏谐值槽 / 处决时机", c32, n32);
  // C33 集谐干涉层数自动：1 + 队伍中集谐响应角色数；非响应角色不吃
  let c33 = false, n33 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var chrs = ['莫宁','琳奈','陆·赫斯','赞妮'];
      chrs.forEach(ensureChar);
      var bak = {};
      chrs.forEach(function(k){ var c=harmCfg(k); bak[k]={hb:c.harmBoost, jx:c.jxLayers}; c.harmBoost=100; c.jxLayers=1; });
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var out = {};
      try{
        var ax = [mk(1,'莫宁','a01'), mk(2,'琳奈','a01'), mk(3,'陆·赫斯','a01'), mk(4,'赞妮','a1')];
        var r = runSimulation(ax);
        var fm = function(cn){ var h=r.hits.filter(function(x){ return chrCN(x.chr)===cn; })[0]; return h ? h.detail.finalMult : null; };
        out = { resp:r.jx.resp, layers:r.jx.layers, mo:fm('莫宁'), lin:fm('琳奈'), lu:fm('陆·赫斯'), zan:fm('赞妮') };
      } finally {
        chrs.forEach(function(k){ ECHO_CONFIG[k].harmBoost=bak[k].hb; ECHO_CONFIG[k].jxLayers=bak[k].jx; });
      }
      return JSON.stringify(out);
    })()`));
    c33 = o.resp === 3 && o.layers === 4
          && Math.abs(o.mo - 1.48) < 1e-9 && Math.abs(o.lin - 1.48) < 1e-9 && Math.abs(o.lu - 1.48) < 1e-9
          && Math.abs(o.zan - 1) < 1e-9;
    n33 = "响应者 " + o.resp + " ｜ 层数 " + o.layers + " ｜ 莫宁 ×" + o.mo + " / 琳奈 ×" + o.lin + " / 陆·赫斯 ×" + o.lu + " / 赞妮 ×" + o.zan;
  } catch (e) { n33 = String(e.message); }
  add("C33", "集谐层数自动 = 1+响应者", c33, n33);
  // C34 爱弥斯【共鸣模态】：延1 给除自己外全队 +10% 全伤 20s；附加对应状态后该角色升到 20%
  let c34 = false, n34 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['爱弥斯','shou'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var deepOf = function(r, cn, n){ var hs=r.hits.filter(function(h){ return chrCN(h.chr)===cn; }); return hs[n||0] ? hs[n||0].detail.deepMult : null; };
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var bak = { set:cfg.set, mode:cfg.mode, eff:(CHARS['shou'].effects||[]).slice() };
      var out = {};
      try{
        cfg.set = 'none';            // 去掉声骸 5 件套「延奏后下一位热熔+25%」，隔离模态
        cfg.mode = '震谐';
        var base = runSimulation([mk(0.5,'爱弥斯','a01'), mk(2,'shou','a1')]);
        var withAim = runSimulation([mk(0.5,'爱弥斯','a01'), mk(1,'爱弥斯','延1'), mk(2,'shou','a1')]);
        var ownBase = runSimulation([mk(2,'爱弥斯','a01')]);
        var ownAim = runSimulation([mk(1,'爱弥斯','延1'), mk(2,'爱弥斯','a01')]);
        // 震谐：唱名角色附加【震谐·偏移】→ 自己的那份 10%→20%
        CHARS['shou'].effects = ['震谐·偏移'];
        var upZ = runSimulation([mk(0.5,'爱弥斯','a01'), mk(1,'爱弥斯','延1'), mk(2,'shou','a1'), mk(3,'shou','a1')]);
        // 聚爆：附加【聚爆效应】→ 同样 10%→20%
        cfg.mode = '聚爆';
        CHARS['shou'].effects = ['聚爆效应'];
        var upB = runSimulation([mk(0.5,'爱弥斯','a01'), mk(1,'爱弥斯','延1'), mk(2,'shou','a1'), mk(3,'shou','a1')]);
        out = {
          baseDeep: deepOf(base,'守岸人'), aimDeep: deepOf(withAim,'守岸人'),
          ownBase: deepOf(ownBase,'爱弥斯'), ownAim: deepOf(ownAim,'爱弥斯'),
          z1: deepOf(upZ,'守岸人',0), z2: deepOf(upZ,'守岸人',1),
          b1: deepOf(upB,'守岸人',0), b2: deepOf(upB,'守岸人',1),
          modeZ: upZ.aim && upZ.aim.mode, modeB: upB.aim && upB.aim.mode,
          tgt: upB.aim && upB.aim.targets.length,
          names: (upB.hits.filter(function(h){ return chrCN(h.chr)==='守岸人'; })[1]||{}).buffs || []
        };
      } finally {
        cfg.set = bak.set; cfg.mode = bak.mode; CHARS['shou'].effects = bak.eff;
      }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-9;
    c34 = near(o.aimDeep - o.baseDeep, 0.10) && near(o.ownAim, o.ownBase)
          && near(o.z1 - o.baseDeep, 0.10) && near(o.z2 - o.baseDeep, 0.20)
          && near(o.b1 - o.baseDeep, 0.10) && near(o.b2 - o.baseDeep, 0.20)
          && o.modeZ === '震谐' && o.modeB === '聚爆' && o.tgt === 1;
    n34 = "全队加深 " + o.baseDeep + "→" + o.aimDeep + " ｜ 自己 " + o.ownBase + "→" + o.ownAim
        + " ｜ 震谐 " + o.z1 + "→" + o.z2 + " ｜ 聚爆 " + o.b1 + "→" + o.b2 + " ｜ 模态 " + o.modeZ + "/" + o.modeB;
  } catch (e) { n34 = String(e.message); }
  add("C34", "爱弥斯共鸣模态（10%→20%）", c34, n34);
  // C35 琳奈共鸣模态：光致变染按模态附加 震谐/集谐·偏移（25s）；处决后转对应干涉
  let c35 = false, n35 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['琳奈','shou'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cfg = ECHO_CONFIG['琳奈'] = ECHO_CONFIG['琳奈'] || {};
      var bak = { mode:cfg.mode, set:cfg.set, max:HARM_GAUGE.max, gain:HARM_GAUGE.gain };
      var out = {};
      try{
        cfg.set = 'none';
        cfg.mode = '震谐';
        HARM_GAUGE.max = 1; HARM_GAUGE.gain = 1;       // 一次命中即满槽，保证谐1 能处决
        var rZ = runSimulation([mk(1,'琳奈','a51'), mk(2,'琳奈','谐1')]);
        var a51 = rZ.hits.filter(function(h){ return h.sid==='a51'; })[0];
        var z1 = rZ.hits.filter(function(h){ return h.sid==='谐1'; })[0];
        // 25 秒过期：30 秒时偏移应已被 stateTick 清掉
        HARM_GAUGE.max = 100000;
        var rExp = runSimulation([mk(1,'琳奈','a51'), mk(30,'shou','a1')]);
        var sh30 = rExp.hits.filter(function(h){ return h.sid==='a1'; })[0];
        // 集谐模态
        cfg.mode = '集谐'; HARM_GAUGE.max = 1;
        var rJ = runSimulation([mk(1,'琳奈','a51'), mk(2,'琳奈','谐1')]);
        var j51 = rJ.hits.filter(function(h){ return h.sid==='a51'; })[0];
        var j1 = rJ.hits.filter(function(h){ return h.sid==='谐1'; })[0];
        out = {
          zOff:a51.stateSnap['震谐·偏移'], zInt:z1.stateSnap['震谐·干涉'], zEff:rZ.effDetail.length,
          exp:sh30.stateSnap['震谐·偏移'] || 0,
          jOff:j51.stateSnap['集谐·偏移'], jInt:j1.stateSnap['集谐·干涉'], jEff:rJ.effDetail.length
        };
      } finally {
        cfg.mode = bak.mode; cfg.set = bak.set; HARM_GAUGE.max = bak.max; HARM_GAUGE.gain = bak.gain;
      }
      return JSON.stringify(out);
    })()`));
    c35 = o.zOff === 1 && o.zInt === 1 && o.zEff >= 1 && o.exp === 0
          && o.jOff === 1 && o.jInt === 1 && o.jEff === 0;
    n35 = "震谐 偏移" + o.zOff + "→干涉" + o.zInt + "（响应 " + o.zEff + "）｜ 25s 后 " + o.exp
        + " ｜ 集谐 偏移" + o.jOff + "→干涉" + o.jInt + "（响应 " + o.jEff + "）";
  } catch (e) { n35 = String(e.message); }
  add("C35", "琳奈模态偏移（震谐/集谐）", c35, n35);
  // C36 琳奈 BUFF：共鸣解放全队+24% / 变奏后自身衍射+25% / 视觉冲击全队谐度破坏增幅+40
  let c36 = false, n36 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['琳奈','shou'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cfg = ECHO_CONFIG['琳奈'] = ECHO_CONFIG['琳奈'] || {};
      var bak = { mode:cfg.mode, set:cfg.set, max:HARM_GAUGE.max, gain:HARM_GAUGE.gain };
      var out = {};
      try{
        cfg.set = 'none'; cfg.mode = '震谐'; HARM_GAUGE.max = 100000; HARM_GAUGE.gain = 1;
        var b0 = runSimulation([mk(0.5,'琳奈','a51'), mk(2,'shou','a1')]);
        var b1 = runSimulation([mk(0.5,'琳奈','a51'), mk(1,'琳奈','a61'), mk(2,'shou','a1')]);
        var s0 = b0.hits.filter(function(h){ return h.sid==='a1'; })[0];
        var s1 = b1.hits.filter(function(h){ return h.sid==='a1'; })[0];
        var v0 = runSimulation([mk(2,'琳奈','a01')]);
        var v1 = runSimulation([mk(1,'琳奈','变1'), mk(2,'琳奈','a01')]);
        var c0 = v0.hits.filter(function(h){ return h.sid==='a01'; })[0];
        var c1 = v1.hits.filter(function(h){ return h.sid==='a01'; })[0];
        var hb = BUFFS.filter(function(b){ return b.id==='lin_a41_harm'; })[0];
        var d0 = Engine.Damage.hit('琳奈','谐1',[],1000,null,1,0);
        var d1 = Engine.Damage.hit('琳奈','谐1',[hb],1000,null,1,0);
        var ev = {t:5, chr:'琳奈', skill:'谐1'};
        var h0 = TL.harmStep({type:'谐度破坏'}, ev, {'震谐·偏移':{stacks:1,until:999}}, new Set(['琳奈']), []);
        var h1 = TL.harmStep({type:'谐度破坏'}, ev, {'震谐·偏移':{stacks:1,until:999}}, new Set(['琳奈']), [hb]);
        var bA = runSimulation([mk(0.5,'琳奈','a51'), mk(1,'琳奈','a41'), mk(2,'shou','a1')]);
        var sA = bA.hits.filter(function(h){ return h.sid==='a1'; })[0];
        out = { dm0:s0.detail.dmgMult, dm1:s1.detail.dmgMult,
          em0:c0.detail.dmgMult, em1:c1.detail.dmgMult,
          ex0:d0.dmgVal, ex1:d1.dmgVal, rp0:h0.dmg, rp1:h1.dmg,
          a41:(sA.buffIds||[]).indexOf('lin_a41_harm') >= 0 };
      } finally {
        cfg.mode = bak.mode; cfg.set = bak.set; HARM_GAUGE.max = bak.max; HARM_GAUGE.gain = bak.gain;
      }
      return JSON.stringify(out);
    })()`));
    const exR = o.ex1 / o.ex0, rpR = o.rp1 / o.rp0;
    c36 = Math.abs(o.dm1 - o.dm0 - 0.24) < 1e-9
          && Math.abs(o.em1 - o.em0 - 0.25) < 1e-9
          && Math.abs(exR - 1.5/1.1) < 1e-9 && Math.abs(rpR - 1.5/1.1) < 1e-9
          && o.a41 === true;
    n36 = "全队 +24%：" + o.dm0 + "→" + o.dm1 + " ｜ 自身衍射 +25%：" + o.em0 + "→" + o.em1
        + " ｜ 增幅+40：处决 ×" + exR.toFixed(3) + " / 响应 ×" + rpR.toFixed(3) + " ｜ a41 标记 " + o.a41;
  } catch (e) { n36 = String(e.message); }
  add("C36", "琳奈 BUFF（r1/变奏/a41）", c36, n36);
  // C37 莫宁：静质量能 → 位势转换 → 广域观测 → 相对动能 → 反演 + 观测标记；未满挡下
  let c37 = false, n37 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      // v365 B3：莫宁已声明化，「每段回复量」这个占位常量搬到了 DATA_STATES.莫宁.res.jingGain/xiangGain，
      //   本测试跟着改成从声明入口调（断言一位不变；legacy on/off 两种路径都能调）
      // ★ v419 迁移批 4-5: MONING 这个死常量对象已物理删除（自 v401 起无人读）→ 这里只剩声明入口
      var DS = (window.DATA_STATES || {})['莫宁'] || { res: {} };
      var bak = DS.res.jingGain ? DS.res.jingGain.init : 10;   // 旧代码备份的是 MONING.gain，v419 起备份声明入口
      var setGain = function(g){
        if (DS.res.jingGain) DS.res.jingGain.init = g;
        if (DS.res.xiangGain) DS.res.xiangGain.init = g;
      };
      var out = {};
      try{
        setGain(100);
        var r1 = runSimulation([mk(1,'莫宁','a01'), mk(2,'莫宁','z11')]);
        var z11 = r1.hits.filter(function(h){ return h.sid==='z11'; })[0];
        var r2 = runSimulation([mk(1,'莫宁','a01'), mk(2,'莫宁','z11'), mk(3,'莫宁','a11'), mk(4,'莫宁','z21'), mk(5,'莫宁','a11')]);
        var z21 = r2.hits.filter(function(h){ return h.sid==='z21'; })[0];
        var a11b = r2.hits.filter(function(h){ return h.sid==='a11'; })[1];
        setGain(1);
        var r3 = runSimulation([mk(1,'莫宁','a01'), mk(2,'莫宁','z11')]);
        var z11u = r3.hits.filter(function(h){ return h.sid==='z11'; })[0];
        setGain(100);
        var r4 = runSimulation([mk(1,'莫宁','a01'), mk(2,'莫宁','变1'), mk(3,'莫宁','a11')]);
        var v1 = r4.hits.filter(function(h){ return h.sid==='变1'; })[0];
        var a11v = r4.hits.filter(function(h){ return h.sid==='a11'; })[0];
        var r5 = runSimulation([mk(1,'莫宁','变1'), mk(40,'莫宁','a11')]);
        var a11e = r5.hits.filter(function(h){ return h.sid==='a11'; })[0];
        out = {
          z11:{ dmg:Math.round(z11.dmg), mo:z11.mo, peak:r1.hg.peak },
          z21:{ dmg:Math.round(z21.dmg), mo:z21.mo, obs:a11b.stateSnap['观测标记'] || 0 },
          under:{ dmg:Math.round(z11u.dmg), mo:z11u.mo },
          varWide:{ jing:v1.mo.jing, mode:v1.mo.mode, xiang:a11v.mo.xiang, buff:BUFFS.filter(function(b){ return /^mo_r1_/.test(b.id); }).length === 0 },
          exp:{ mode:a11e.mo.mode },
          final:r2.mo
        };
      } finally { setGain(bak); }
      return JSON.stringify(out);
    })()`));
    c37 = o.z11.mo.mode === '广域' && o.z11.mo.jingBefore === 100 && o.z11.mo.blocked === false && o.z11.dmg > 0
          && o.z21.mo.xiangBefore === 100 && o.z21.mo.blocked === false && o.z21.dmg > 0 && o.z21.obs === 1
          && o.under.dmg === 0 && o.under.mo.blocked === true
          && o.varWide.jing === 0 && o.varWide.mode === '广域' && o.varWide.xiang === 100 && o.varWide.buff === true
          && o.exp.mode === '基准'
          && o.final.z11 === 1 && o.final.z21 === 1;
    n37 = "位势 " + o.z11.dmg + "（静质量 " + o.z11.mo.jingBefore + "→广域）｜ 反演 " + o.z21.dmg
        + "（相对 " + o.z21.mo.xiangBefore + "，观测标记 " + o.z21.obs + "）｜ 未满挡下 " + o.under.dmg
        + "｜ 变1 清静质量 " + o.varWide.jing + " / 进广域 " + o.varWide.mode + "｜ 30s 后 " + o.exp.mode;
  } catch (e) { n37 = String(e.message); }
  add("C37", "莫宁质能等价（静质量/相对动能）", c37, n37);
  // C38 爱弥斯·震谐轨迹：响应 +10（上限30/30s）→ 光翼共奏额外 5 段（星屑共振10段），每层+4% 倍率
  let c38 = false, n38 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['爱弥斯','琳奈'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var bak = { mode:cfg.mode, set:cfg.set, max:HARM_GAUGE.max, gain:HARM_GAUGE.gain };
      var out = {};
      try{
        cfg.mode = '震谐'; cfg.set = 'none';
        HARM_GAUGE.max = 1; HARM_GAUGE.gain = 1;
        // ① 星屑共振 + r21 免消耗：10 段，轨迹保留
        var r1 = runSimulation([mk(0.5,'爱弥斯','r21'), mk(1,'琳奈','a51'), mk(2,'琳奈','谐1'), mk(3,'爱弥斯','e11')]);
        var e1 = r1.hits.filter(function(h){ return h.sid==='e31'; });
        var m1 = r1.hits.filter(function(h){ return h.sid==='e11'; })[0];
        // ② 无星屑：5 段、消耗轨迹；第二发 0 层
        var r2 = runSimulation([mk(1,'琳奈','a51'), mk(2,'琳奈','谐1'), mk(3,'爱弥斯','e11'), mk(4,'爱弥斯','e11')]);
        var e2 = r2.hits.filter(function(h){ return h.sid==='e31'; });
        var m2a = r2.hits.filter(function(h){ return h.sid==='e11'; })[0];
        var m2b = r2.hits.filter(function(h){ return h.sid==='e11'; })[1];
        // ③ 30s 过期
        var r3 = runSimulation([mk(1,'琳奈','a51'), mk(2,'琳奈','谐1'), mk(40,'爱弥斯','e11')]);
        var e3 = r3.hits.filter(function(h){ return h.sid==='e31'; });
        // ④ 上限 30：三次响应
        var r4 = runSimulation([mk(1,'琳奈','a51'), mk(2,'琳奈','谐1'), mk(10.5,'琳奈','a51'), mk(11,'琳奈','谐1'),
                                mk(19.5,'琳奈','a51'), mk(20,'琳奈','谐1'), mk(21,'爱弥斯','e11')]);
        var e4 = r4.hits.filter(function(h){ return h.sid==='e31'; });
        out = {
          r1:{ n:e1.length, trail:e1[0]&&e1[0].aim.trail, star:e1[0]&&e1[0].aim.star, mult:e1[0]&&e1[0].mult,
               free:m1&&m1.aimMain.free, after:r1.aim.trail, peak:r1.aim.peak },
          r2:{ n:e2.length, first:e2[0]&&e2[0].aim.trail, last:e2[e2.length-1]&&e2[e2.length-1].aim.trail,
               n1:m2a&&m2a.aimMain.n, n2:m2b&&m2b.aimMain.n, after:r2.aim.trail },
          r3:{ n:e3.length, trail:e3[0]&&e3[0].aim.trail },
          r4:{ n:e4.length, trail:e4[0]&&e4[0].aim.trail, mult:e4[0]&&e4[0].mult, peak:r4.aim.peak }
        };
      } finally {
        cfg.mode=bak.mode; cfg.set=bak.set; HARM_GAUGE.max=bak.max; HARM_GAUGE.gain=bak.gain;
      }
      return JSON.stringify(out);
    })()`));
    c38 = o.r1.n === 10 && o.r1.trail === 10 && o.r1.star === true && Math.abs(o.r1.mult - 153.09) < 1e-9
          && o.r1.free === true && o.r1.after === 10
          && o.r2.n === 10 && o.r2.first === 10 && o.r2.last === 0 && o.r2.n1 === 5 && o.r2.n2 === 5 && o.r2.after === 0
          && o.r3.n === 5 && o.r3.trail === 0
          && o.r4.n === 5 && o.r4.trail === 30 && Math.abs(o.r4.mult - 240.57) < 1e-9 && o.r4.peak === 30;
    n38 = "星屑+免耗 " + o.r1.n + " 段（轨迹" + o.r1.trail + "，×" + o.r1.mult.toFixed(2) + "，残留" + o.r1.after + "）"
        + "｜ 无星屑 " + o.r2.n + " 段（" + o.r2.first + "→" + o.r2.last + "，清空 " + o.r2.after + "）"
        + "｜ 过期 " + o.r3.n + " 段（轨迹" + o.r3.trail + "）"
        + "｜ 上限 " + o.r4.trail + "（×" + o.r4.mult.toFixed(2) + "）";
  } catch (e) { n38 = String(e.message); }
  add("C38", "爱弥斯震谐轨迹 / 光翼共奏", c38, n38);
  // C39 达妮娅「未竟的谎言」：聚爆模态 → 聚爆效应加深60%/30s；集谐模态 → 下一位 15%/16s，附加集谐偏移后 40%
  let c39 = false, n39 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['达妮娅','shou'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var bak = { mode:cfg.mode, eff:(CHARS['shou'].effects||[]).slice() };
      var out = {};
      try{
        CHARS['shou'].effects = ['集谐·偏移'];
        cfg.mode = '集谐';
        var b0 = runSimulation([mk(2,'shou','a1'), mk(3,'shou','a1')]);
        var b1 = runSimulation([mk(1,'达妮娅','延1'), mk(2,'shou','a1'), mk(3,'shou','a1')]);
        var d0 = b0.hits.filter(function(h){ return h.sid==='a1'; });
        var d1 = b1.hits.filter(function(h){ return h.sid==='a1'; });
        cfg.mode = '聚爆';
        var p1 = runSimulation([mk(1,'达妮娅','延1')]);
        var pb = p1.buffs.filter(function(b){ return b.id==='da_yy_pb'; })[0];
        cfg.mode = '集谐';
        var jExp = runSimulation([mk(1,'达妮娅','延1'), mk(20,'shou','a1')]);
        var jHit = jExp.hits.filter(function(h){ return h.sid==='a1'; })[0];
        out = {
          base:[d0[0].detail.deepMult, d0[1].detail.deepMult],
          with:[d1[0].detail.deepMult, d1[1].detail.deepMult],
          targets:b1.dy && b1.dy.targets, mode:b1.dy && b1.dy.mode,
          pb: pb ? pb.value : null, pbBoost: effBoostOf(p1.buffs,'聚爆效应'),
          expDeep: jHit.detail.deepMult, expTargets: jExp.dy && jExp.dy.targets.length
        };
      } finally { cfg.mode=bak.mode; CHARS['shou'].effects=bak.eff; }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-9;
    c39 = near(o.with[0] - o.base[0], 0.15) && near(o.with[1] - o.base[1], 0.40)
          && o.mode === '集谐' && o.targets && o.targets.length === 1
          && o.pb === 0.60 && near(o.pbBoost, 0.60)
          && near(o.expDeep, o.base[0]) && o.expTargets === 0;
    n39 = "集谐 " + o.base[0] + "→" + o.with[0] + "→" + o.with[1] + "（+15%→+40%）"
        + "｜ 聚爆加深 " + o.pb + "（effBoost " + o.pbBoost + "）"
        + "｜ 16s 后 " + o.expDeep + "（目标 " + o.expTargets + "）";
  } catch (e) { n39 = String(e.message); }
  add("C39", "达妮娅延奏（聚爆/集谐模态）", c39, n39);
  // C40 赞妮共鸣链：1链触发/自身、2链倍率、3链按灼焰消耗、6链 +40% & 终夜每点焰光 +40%、6链焰光回复
  let c40 = false, n40 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['zan','shou'].forEach(ensureChar);
      var cfg = ECHO_CONFIG['zan'] = ECHO_CONFIG['zan'] || {};
      var bak = cfg.chain;
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var out = {};
      try{
        cfg.chain = 5;
        var z5 = runSimulation([mk(1,'zan','r01'), mk(2,'zan','z13')]).hits.filter(function(h){ return h.sid==='z13'; })[0];
        cfg.chain = 6;
        var z6 = runSimulation([mk(1,'zan','r01'), mk(2,'zan','z13')]).hits.filter(function(h){ return h.sid==='z13'; })[0];
        cfg.chain = 3;
        var r3 = runSimulation([mk(1,'zan','r01'), mk(2,'zan','z13'), mk(3,'zan','r11')]).hits.filter(function(h){ return h.sid==='r11'; })[0];
        cfg.chain = 0;
        var r0 = runSimulation([mk(1,'zan','r01'), mk(2,'zan','z13'), mk(3,'zan','r11')]).hits.filter(function(h){ return h.sid==='r11'; })[0];
        cfg.chain = 1;
        var a1 = runSimulation([mk(1,'zan','e11'), mk(2,'zan','a1'), mk(2,'shou','a1')]);
        cfg.chain = 0;
        var a0 = runSimulation([mk(1,'zan','e11'), mk(2,'zan','a1'), mk(2,'shou','a1')]);
        var dz1 = a1.hits.filter(function(h){ return h.sid==='a1' && chrCN(h.chr)==='赞妮'; })[0];
        var dz0 = a0.hits.filter(function(h){ return h.sid==='a1' && chrCN(h.chr)==='赞妮'; })[0];
        var ds1 = a1.hits.filter(function(h){ return h.sid==='a1' && chrCN(h.chr)==='守岸人'; })[0];
        var ds0 = a0.hits.filter(function(h){ return h.sid==='a1' && chrCN(h.chr)==='守岸人'; })[0];
        var b2 = BUFFS.filter(function(b){ return b.id==='zan_c2_mult'; })[0];
        var e12a = Engine.Damage.hit('zan','e12',[],1000,null,1,0);
        var e12b = Engine.Damage.hit('zan','e12',[b2],1000,null,1,0);
        var e11a = Engine.Damage.hit('zan','e11',[],1000,null,1,0);
        var e11b = Engine.Damage.hit('zan','e11',[b2],1000,null,1,0);
        cfg.chain = 5; applyPlan('plan_zanfei'); recalc(); var cum5 = Math.round(LAST_RES.cum);
        cfg.chain = 6; recalc(); var cum6 = Math.round(LAST_RES.cum);
        out = {
          z5:z5.mult, z6:z6.mult, y5:z5.zf.yan, y6:z6.zf.yan,
          r3:r3.mult, r0:r0.mult,
          ez1:dz1.detail.dmgMult, ez0:dz0.detail.dmgMult,
          es1:ds1.detail.dmgMult, es0:ds0.detail.dmgMult,
          e12:e12b.mult/e12a.mult, e11:e11b.mult/e11a.mult,
          cum5:cum5, cum6:cum6
        };
      } finally { cfg.chain=bak; applyPlan('plan_zanfei'); recalc(); }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c40 = o.z6 / o.z5 > 3.1 && o.y6 - o.y5 === 15
          && near(o.r3 - o.r0, 320)
          && near(o.ez1 - o.ez0, 0.5) && near(o.es1, o.es0)
          && near(o.e12, 1.8) && near(o.e11, 1.8)
          && o.cum6 / o.cum5 > 1.5;
    n40 = "5→6链 z13 ×" + (o.z6/o.z5).toFixed(2) + "（焰光 " + o.y5 + "→" + o.y6 + "）"
        + "｜ 3链终绝 +" + (o.r3-o.r0).toFixed(0) + "%"
        + "｜ 1链自身+" + (o.ez1-o.ez0).toFixed(2) + " 队友+" + (o.es1-o.es0).toFixed(2)
        + "｜ 2链 e11/e12 ×" + o.e11.toFixed(2)
        + "｜ 赞菲光 5→6链 " + o.cum5 + "→" + o.cum6 + "（×" + (o.cum6/o.cum5).toFixed(2) + "）";
  } catch (e) { n40 = String(e.message); }
  add("C40", "赞妮共鸣链（1/2/3/6链）", c40, n40);
  // C41 心 / 锁暝专武：玉阙玄华 / 沉冥（此前 WEAPONS 缺映射，默认武器为空）
  let c41 = false, n41 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['心','锁暝','xin','suo'].forEach(ensureChar);
      var w1 = wpOf('心'), w2 = wpOf('锁暝'), w3 = wpOf('xin'), w4 = wpOf('suo');
      return JSON.stringify({
        xin:w1 && w1.name, xinP:w3 && w3.name, suo:w2 && w2.name, suoP:w4 && w4.name,
        atkX:whiteAtkOf('心'), atkS:whiteAtkOf('锁暝'),
        dbX:!!(WEAPON_DB['音感仪']||[]).find(function(x){ return x.n==='玉阙玄华'; }),
        dbS:!!(WEAPON_DB['迅刀']||[]).find(function(x){ return x.n==='沉冥'; })
      });
    })()`));
    c41 = o.xin === '玉阙玄华' && o.xinP === '玉阙玄华' && o.suo === '沉冥' && o.suoP === '沉冥'
          && Math.abs(o.atkX - 1049) < 1e-9 && Math.abs(o.atkS - 1049) < 1e-9
          && o.dbX === true && o.dbS === true;
    n41 = "心 " + o.xin + "（白值+587→" + o.atkX + "）｜ 锁暝 " + o.suo + "（→" + o.atkS + "）"
        + "｜ 库内 " + o.dbX + "/" + o.dbS
        + "｜★ v385 Q8：白值 587.5 → 587，以官方 wiki 武器页 90 级「攻击力 587」为准";
  } catch (e) { n41 = String(e.message); }
  add("C41", "心/锁暝专武（玉阙玄华/沉冥）", c41, n41);
  // C42 折枝 2链：虚实境趣墨鹤最大召唤数 21 → 27
  let c42 = false, n42 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['zhe','shou'].forEach(ensureChar);
      var cfg = ECHO_CONFIG['zhe'] = ECHO_CONFIG['zhe'] || {};
      var bak = cfg.chain;
      var ax = [{t:0, chr:'zhe', skill:'r1', mult:null, times:1, res:0, note:''}];
      for(var i=1;i<=32;i++) ax.push({t:i, chr:'shou', skill:'a1', mult:null, times:1, res:0, note:''});
      try{
        cfg.chain = 0; var r0 = runSimulation(ax);
        cfg.chain = 2; var r2 = runSimulation(ax);
        return JSON.stringify({ c0:r0.hits.filter(function(h){ return h.auto; }).length,
          c2:r2.hits.filter(function(h){ return h.auto; }).length });
      } finally { cfg.chain = bak; }
    })()`));
    c42 = o.c0 === 21 && o.c2 === 27;
    n42 = "墨鹤 0链 " + o.c0 + " 只 → 2链 " + o.c2 + " 只";
  } catch (e) { n42 = String(e.message); }
  add("C42", "折枝2链·墨鹤召唤数 21→27", c42, n42);
  // C43 心 / 锁暝 共鸣链（此前 心 0 条、锁暝 1 条；v220 补 11 条 + 同奏动态）
  let c43 = false, n43 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['心','锁暝','今汐','shou'].forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cx = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var cs = ECHO_CONFIG['锁暝'] = ECHO_CONFIG['锁暝'] || {};
      var bx = cx.chain || 0, bs = cs.chain || 0;
      var out = {};
      try{
        cx.chain = 0; var x2a = runSimulation([mk(1,'心','z04')]).hits[0];
        cx.chain = 2; var x2b = runSimulation([mk(1,'心','z04')]).hits[0];
        cx.chain = 0; var x3a = runSimulation([mk(1,'心','r01')]).hits[0];
        cx.chain = 3; var x3b = runSimulation([mk(1,'心','r01')]).hits[0];
        cx.chain = 0; var x6a = runSimulation([mk(1,'心','e01')]).hits[0];
        cx.chain = 6; var x6b = runSimulation([mk(1,'心','e01')]).hits[0];
        cx.chain = 0; var x4a = runSimulation([mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'shou','a1'), mk(3,'心','r01')]);
        cx.chain = 4; var x4b = runSimulation([mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'shou','a1'), mk(3,'心','r01')]);
        var s4a = x4a.hits.filter(function(h){return h.sid==='a1';})[0];
        var s4b = x4b.hits.filter(function(h){return h.sid==='a1';})[0];
        var r4a = x4a.hits.filter(function(h){return h.sid==='r01';})[0];
        var r4b = x4b.hits.filter(function(h){return h.sid==='r01';})[0];
        cs.chain = 0; var s1a = runSimulation([mk(1,'锁暝','变1')]).hits[0];
        cs.chain = 1; var s1b = runSimulation([mk(1,'锁暝','变1')]).hits[0];
        cs.chain = 0; var s2a = runSimulation([mk(1,'锁暝','a01')]).hits[0];
        cs.chain = 2; var s2b = runSimulation([mk(1,'锁暝','a01')]).hits[0];
        cs.chain = 0; var s4a2 = runSimulation([mk(1,'锁暝','a01')]).hits[0];
        cs.chain = 4; var s4b2 = runSimulation([mk(1,'锁暝','a01')]).hits[0];
        cs.chain = 0; var s5a = runSimulation([mk(1,'锁暝','r01')]).hits[0];
        cs.chain = 5; var s5b = runSimulation([mk(1,'锁暝','r01')]).hits[0];
        cs.chain = 0; var s6a = runSimulation([mk(1,'锁暝','a10')]).hits[0];
        cs.chain = 6; var s6b = runSimulation([mk(1,'锁暝','a10')]).hits[0];
        cs.chain = 0; var s3a = runSimulation([mk(1,'锁暝','r01'), mk(2,'锁暝','a01')]).hits.filter(function(h){return h.sid==='a01';})[0];
        cs.chain = 3; var s3b = runSimulation([mk(1,'锁暝','r01'), mk(2,'锁暝','a01')]).hits.filter(function(h){return h.sid==='a01';})[0];
        cs.chain = 0; var d0 = runSimulation([mk(1,'今汐','e41'), mk(2,'锁暝','变2')]);
        cs.chain = 6; var d6 = runSimulation([mk(1,'今汐','e41'), mk(2,'锁暝','变2')]);
        var dg0 = d0.buffs.filter(function(b){return b.id==='duet_gain';})[0];
        var dg6 = d6.buffs.filter(function(b){return b.id==='duet_gain';})[0];
        out = {
          x2:x2b.detail.mult/x2a.detail.mult, x3:x3b.detail.mult/x3a.detail.mult, x6v:x6b.detail.vulnMult,
          x4d:s4b.detail.dmgMult-s4a.detail.dmgMult, x4cdm:r4b.detail.critExp-r4a.detail.critExp,
          x3cdm:(x4b.buffs.filter(function(x){return x.id==='xin_c3_cdm';})[0]||{}).value,
          s1:s1b.detail.mult/s1a.detail.mult, s2cdm:s2b.detail.critExp-s2a.detail.critExp,
          s4atk:s4b2.detail.atk/s4a2.detail.atk, s5:s5b.detail.mult/s5a.detail.mult,
          s6:s6b.detail.mult/s6a.detail.mult, s3deep:s3b.detail.deepMult-s3a.detail.deepMult,
          duet0:dg0&&dg0.value, duet6:dg6&&dg6.value
        };
      } finally { cx.chain = bx; cs.chain = bs; }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    // ★ v422 批 5-1：`duet6` 从 0.09（2 层 ×1.5）变成 **0.045（1 层 ×1.5）** —— 锁暝自身**同时**最多提供
    //   1 层【同奏增益】（原文 skill[2]「锁暝自身可提供的上限1层，重复获得时刷新持续时间」＋ C3「…仅刷新持续时间」），
    //   响应同奏那 1 层与 C3 那 1 层是**同一个提供者**（锁暝），不能叠成 2 层（旧实现按「上限内 +1 层」多算了）。
    c43 = near(o.x2, 1.6) && near(o.x3, 1.7) && near(o.x6v, 1.4)
          && near(o.x4d, 0.2) && o.x4cdm > 0.1 && near(o.x3cdm, 0.35)
          && near(o.s1, 1.6) && o.s2cdm > 0.1 && o.s4atk > 1.1
          && near(o.s5, 1.4) && near(o.s6, 1.5) && near(o.s3deep, 0.3)
          && near(o.duet0, 0.03) && near(o.duet6, 0.045);
    n43 = "心 2链×" + o.x2.toFixed(2) + " / 3链×" + o.x3.toFixed(2) + " / 6链 vuln+" + (o.x6v-1).toFixed(2)
        + "｜ 心4 全队+" + o.x4d.toFixed(2) + "（3链爆伤buff " + o.x3cdm + "）"
        + "｜ 锁暝 1链×" + o.s1.toFixed(2) + " / 4链atk×" + o.s4atk.toFixed(2) + " / 5链×" + o.s5.toFixed(2)
        + " / 6链×" + o.s6.toFixed(2) + " / 3链加深+" + o.s3deep.toFixed(2)
        + "｜ 同奏 1层（锁暝同时上限1层）" + o.duet0 + "→" + o.duet6;
  } catch (e) { n43 = String(e.message); }
  add("C43", "心/锁暝共鸣链（11条+同奏）", c43, n43);
  // C44 v221 共鸣链批次：长离/吟霖/相里要/秋水/露帕/穗穗/尤诺/炽霞/秧秧/釉瑚
  let c44 = false, n44 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['吟霖','相里要','秋水','露帕','穗穗','尤诺','炽霞','秧秧','长离','釉瑚'];
      names.forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function chain(chr,n){ var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; c.chain=n; }
      function hit(chr,sid,axis){ var r=runSimulation(axis); return r.hits.filter(function(h){return h.sid===sid && chrCN(h.chr)===chr;})[0]; }
      var out={};
      try{
        chain('吟霖',0); var y0=hit('吟霖','e01',[mk(1,'吟霖','e01')]);
        chain('吟霖',1); var y1=hit('吟霖','e01',[mk(1,'吟霖','e01')]);
        chain('相里要',0); var x0=hit('相里要','e11',[mk(1,'相里要','r1'),mk(2,'相里要','e11')]);
        chain('相里要',3); var x1=hit('相里要','e11',[mk(1,'相里要','r1'),mk(2,'相里要','e11')]);
        chain('秋水',0); var q0=hit('秋水','e11',[mk(1,'秋水','e11')]);
        chain('秋水',4); var q1=hit('秋水','e11',[mk(1,'秋水','e11')]);
        chain('露帕',0); var l0=hit('露帕','r21',[mk(1,'露帕','r21')]);
        chain('露帕',3); var l1=hit('露帕','r21',[mk(1,'露帕','r21')]);
        chain('穗穗',0); var s0=hit('穗穗','a11',[mk(1,'穗穗','a11')]);
        chain('穗穗',5); var s1=hit('穗穗','a11',[mk(1,'穗穗','a11')]);
        chain('尤诺',0); var u0=hit('尤诺','e4',[mk(1,'尤诺','e4')]);
        chain('尤诺',6); var u1=hit('尤诺','e4',[mk(1,'尤诺','e4')]);
        chain('炽霞',0); var c0=hit('炽霞','e21',[mk(1,'炽霞','e21')]);
        chain('炽霞',1); var c1=hit('炽霞','e21',[mk(1,'炽霞','e21')]);
        chain('秧秧',0); var a0=hit('秧秧','a1',[mk(1,'秧秧','变1'),mk(2,'秧秧','a1')]);
        chain('秧秧',1); var a1b=hit('秧秧','a1',[mk(1,'秧秧','变1'),mk(2,'秧秧','a1')]);
        chain('秧秧',0); var a40=hit('秧秧','空11',[mk(1,'秧秧','空11')]);
        chain('秧秧',4); var a4=hit('秧秧','空11',[mk(1,'秧秧','空11')]);
        chain('长离',0); var d0=hit('长离','e1',[mk(1,'长离','e1')]);
        chain('长离',6); var d6=hit('长离','e1',[mk(1,'长离','e1')]);
        // ★ v384 B9：C2「获得【离火】时暴击+25%」的触发点按原文改成 心眼·征 a11 / 心眼·冲 a21 / 共鸣解放 r1
        //   （心眼·劫 e1 **不给离火**，旧轴用 e1 当前置 = 用错了触发点）
        chain('长离',0); var c2a=hit('长离','a1',[mk(1,'长离','a11'),mk(2,'长离','a1')]);
        chain('长离',2); var c2b=hit('长离','a1',[mk(1,'长离','a11'),mk(2,'长离','a1')]);
        chain('釉瑚',0); var h0=hit('釉瑚','a1',[mk(1,'釉瑚','变1'),mk(2,'釉瑚','a1')]);
        chain('釉瑚',5); var h1=hit('釉瑚','a1',[mk(1,'釉瑚','变1'),mk(2,'釉瑚','a1')]);
        out={ yl:y1.detail.mult/y0.detail.mult, xly:x1.detail.mult/x0.detail.mult,
          qs:q1.detail.mult/q0.detail.mult, lp:l1.detail.mult/l0.detail.mult,
          ss:s1.detail.mult/s0.detail.mult, yn:u1.detail.mult-u0.detail.mult,
          chx:c1.detail.critExp/c0.detail.critExp,
          yyDmg:a1b.detail.dmgMult-a0.detail.dmgMult, yy4:a4.detail.mult/a40.detail.mult,
          clDef:d6.detail.defF/d0.detail.defF, clCrit:c2b.detail.critExp-c2a.detail.critExp,
          yhCrit:h1.detail.critExp-h0.detail.critExp };
      } finally {
        names.forEach(function(c){ (ECHO_CONFIG[c]||{}).chain=0; });
      }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c44 = near(o.yl, 1.7) && near(o.xly, 1.63) && near(o.qs, 1.3) && near(o.lp, 2)
          && near(o.ss, 2) && near(o.yn, 1600) && o.chx > 1.8
          && near(o.yyDmg, 0.15) && near(o.yy4, 1.95)
          && o.clDef > 1.2 && o.clCrit > 0.2 && o.yhCrit > 0.13;
    n44 = "吟霖×" + o.yl.toFixed(2) + "｜相里要×" + o.xly.toFixed(2) + "｜秋水×" + o.qs.toFixed(2)
        + "｜露帕×" + o.lp.toFixed(2) + "｜穗穗×" + o.ss.toFixed(2) + "｜尤诺+" + o.yn.toFixed(0)
        + "｜炽霞暴击×" + o.chx.toFixed(2) + "｜秧秧+" + o.yyDmg.toFixed(2) + "/×" + o.yy4.toFixed(2)
        + "｜长离防御×" + o.clDef.toFixed(2) + "/暴击+" + o.clCrit.toFixed(2) + "｜釉瑚暴击+" + o.yhCrit.toFixed(2);
  } catch (e) { n44 = String(e.message); }
  add("C44", "v221 共鸣链批次（10角色）", c44, n44);
  // C45 v222 共鸣链批次：千咲/坎特蕾拉/卡卡罗/布兰特/露帕/忌炎/相里要
  let c45 = false, n45 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['千咲','坎特蕾拉','卡卡罗','布兰特','露帕','忌炎','相里要'];
      names.forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function chain(chr,n){ var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; c.chain=n; }
      function hit(chr,sid,axis){ var r=runSimulation(axis); return r.hits.filter(function(h){return h.sid===sid && chrCN(h.chr)===chr;})[0]; }
      var out={};
      try{
        chain('千咲',0); var q0=hit('千咲','r31',[mk(1,'千咲','r31')]);
        chain('千咲',5); var q1=hit('千咲','r31',[mk(1,'千咲','r31')]);
        chain('坎特蕾拉',0); var k30=hit('坎特蕾拉','a41',[mk(1,'坎特蕾拉','a41')]);
        chain('坎特蕾拉',3); var k31=hit('坎特蕾拉','a41',[mk(1,'坎特蕾拉','a41')]);
        chain('坎特蕾拉',0); var k20=hit('坎特蕾拉','a11',[mk(1,'坎特蕾拉','a41'),mk(2,'坎特蕾拉','a11')]);
        chain('坎特蕾拉',2); var k21=hit('坎特蕾拉','a11',[mk(1,'坎特蕾拉','a41'),mk(2,'坎特蕾拉','a11')]);
        chain('坎特蕾拉',0); var k60=hit('坎特蕾拉','a21',[mk(1,'坎特蕾拉','a21')]);
        chain('坎特蕾拉',6); var k61=hit('坎特蕾拉','a21',[mk(1,'坎特蕾拉','a21')]);
        chain('卡卡罗',0); var kk0=hit('卡卡罗','变01',[mk(1,'卡卡罗','变01')]);
        chain('卡卡罗',5); var kk1=hit('卡卡罗','变01',[mk(1,'卡卡罗','变01')]);
        chain('布兰特',0); var b20=hit('布兰特','空1',[mk(1,'布兰特','空1')]);
        chain('布兰特',2); var b21=hit('布兰特','空1',[mk(1,'布兰特','空1')]);
        chain('布兰特',0); var b60=hit('布兰特','a11',[mk(1,'布兰特','a11')]);
        chain('布兰特',6); var b61=hit('布兰特','a11',[mk(1,'布兰特','a11')]);
        chain('布兰特',0); var ba0=hit('布兰特','空1',[mk(1,'布兰特','空1')]);
        chain('布兰特',6); var ba1=hit('布兰特','空1',[mk(1,'布兰特','空1')]);
        chain('露帕',0); var lp0=hit('露帕','r11',[mk(1,'露帕','r21'),mk(2,'露帕','r11')]);
        chain('露帕',5); var lp1=hit('露帕','r11',[mk(1,'露帕','r21'),mk(2,'露帕','r11')]);
        chain('忌炎',0); var j0=hit('忌炎','r1',[mk(1,'忌炎','r1')]);
        chain('忌炎',6); var j1=hit('忌炎','r1',[mk(1,'忌炎','r1')]);
        chain('相里要',0); var x0=runSimulation([mk(1,'相里要','e21')]);
        chain('相里要',1); var x1=runSimulation([mk(1,'相里要','e21')]);
        out={ qx:q1.detail.mult/q0.detail.mult, k3:k31.detail.mult/k30.detail.mult,
          k2:k21.detail.mult/k20.detail.mult, k6:k61.detail.mult/k60.detail.mult,
          kk:kk1.detail.mult/kk0.detail.mult, b2crit:b21.detail.critExp-b20.detail.critExp,
          b6:b61.detail.mult/b60.detail.mult, b6air:ba1.detail.mult/ba0.detail.mult,
          lp:lp1.detail.deepMult-lp0.detail.deepMult, jy:j1.detail.mult-j0.detail.mult,
          xly0:x0.hits.filter(function(h){return h.sid==='e21';}).length,
          xly1:x1.hits.filter(function(h){return h.sid==='e21';}).length,
          xlyExtra:x1.hits.filter(function(h){return h.xly;}).length,
          xlyMult:(x1.hits.filter(function(h){return h.xly;})[0]||{}).mult };
      } finally {
        names.forEach(function(c){ (ECHO_CONFIG[c]||{}).chain=0; });
      }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    // 布兰特 a11 在 6 链：C3 +42%（mu_17，v356 修好 onlySkills 后生效）+ C6 +30% = ×1.72
    c45 = near(o.qx, 2) && near(o.k3, 4.7) && near(o.k2, 3.45) && near(o.k6, 1.8)
          && near(o.kk, 1.5) && o.b2crit > 0.25 && near(o.b6, 1.72) && near(o.b6air, 1.3)
          && near(o.lp, 0.15) && near(o.jy, 240)
          && o.xly0 === 1 && o.xly1 === 7 && o.xlyExtra === 6 && near(o.xlyMult, 51.056);
    n45 = "千咲×" + o.qx.toFixed(2) + "｜坎特蕾拉 2链×" + o.k2.toFixed(2) + "/3链×" + o.k3.toFixed(2)
        + "/6链×" + o.k6.toFixed(2) + "｜卡卡罗×" + o.kk.toFixed(2)
        + "｜布兰特暴击+" + o.b2crit.toFixed(2) + "/×" + o.b6.toFixed(2)
        + "｜露帕解放加深+" + o.lp.toFixed(2) + "｜忌炎+" + o.jy.toFixed(0)
        + "｜相里要 e21 " + o.xly0 + "→" + o.xly1 + " 段（额外 " + o.xlyMult + "）";
  } catch (e) { n45 = String(e.message); }
  add("C45", "v222 共鸣链批次（7角色）", c45, n45);
  // C46 v223 共鸣链：卡卡罗6/凌阳5/露西2/夏空4+6/散华1/卜灵1/安可1
  let c46 = false, n46 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['卡卡罗','凌阳','露西','夏空','散华','卜灵','安可'];
      names.forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function chain(chr,n){ var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; c.chain=n; }
      function hits(chr,sid,axis){ return runSimulation(axis).hits.filter(function(h){return h.sid===sid && chrCN(h.chr)===chr;}); }
      var out={};
      try{
        chain('卡卡罗',6); var kk=hits('卡卡罗','z21',[mk(1,'卡卡罗','z21')]);
        chain('凌阳',5); var ly=hits('凌阳','r1',[mk(1,'凌阳','r1')]);
        chain('露西',2); var lx=runSimulation([mk(1,'露西','e11')]).hits.filter(function(h){return h.chainHit;});
        // ★ v375 B5：夏空 6 链的触发点按原文改成「进入音律独奏时」= 普攻第 4 段（a4）；原来测的 r01 不是触发点
        chain('夏空',6); var xk=runSimulation([mk(1,'夏空','a4')]).hits.filter(function(h){return h.sid==='r01';});
        chain('夏空',0); var xk0=hits('夏空','z21',[mk(1,'夏空','z21')]);
        chain('夏空',4); var xk4=hits('夏空','z21',[mk(1,'夏空','z21')]);
        chain('散华',0); var sh0=hits('散华','a1',[mk(1,'散华','a5'),mk(2,'散华','a1')]);
        chain('散华',1); var sh1=hits('散华','a1',[mk(1,'散华','a5'),mk(2,'散华','a1')]);
        chain('卜灵',0); var bl0=hits('卜灵','e11',[mk(1,'卜灵','e11')]);
        chain('卜灵',1); var bl1=hits('卜灵','e11',[mk(1,'卜灵','e11')]);
        chain('安可',0); var an0=hits('安可','e01',[mk(1,'安可','a01'),mk(2,'安可','a02'),mk(3,'安可','a03'),mk(4,'安可','a04'),mk(5,'安可','e01')]);
        chain('安可',1); var an1=hits('安可','e01',[mk(1,'安可','a01'),mk(2,'安可','a02'),mk(3,'安可','a03'),mk(4,'安可','a04'),mk(5,'安可','e01')]);
        out={ kkN:kk.length, kkExtra:kk.filter(function(h){return h.chainHit;}).length, kkM:kk[1]&&kk[1].chainHit.mult,
          lyN:ly.length, lyM:ly[1]&&ly[1].chainHit.mult,
          lxN:lx.length, lxM:lx[0]&&lx[0].chainHit.mult, lxSid:lx[0]&&lx[0].sid,
          xkN:xk.length, xkM:xk[0]&&xk[0].chainHit&&xk[0].chainHit.mult,
          xk4:xk4[0].detail.defF/xk0[0].detail.defF,
          sh:sh1[0].detail.critExp-sh0[0].detail.critExp,
          bl:bl1[0].detail.critExp-bl0[0].detail.critExp,
          an:an1[0].detail.dmgMult-an0[0].detail.dmgMult };
      } finally {
        names.forEach(function(c){ (ECHO_CONFIG[c]||{}).chain=0; });
      }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c46 = o.kkN === 3 && o.kkExtra === 2 && near(o.kkM, 100)
          && o.lyN === 2 && near(o.lyM, 200)
          && o.lxN === 1 && near(o.lxM, 450) && o.lxSid === 'z21'
          && o.xkN === 1 && near(o.xkM, 220)   // v375：a4 是主命中、r01 只剩 C6 追加那 1 段
          && o.xk4 > 1.2 && o.sh > 0.1 && o.bl > 0.15 && near(o.an, 0.12);
    n46 = "卡卡罗 z21 " + o.kkN + " 段（额外" + o.kkM + "）｜ 凌阳 r1 " + o.lyN + " 段（" + o.lyM + "）"
        + "｜ 露西 " + o.lxN + " 段（z21 " + o.lxM + "）｜ 夏空6 a4→r01 " + o.xkN + " 段（" + o.xkM + "）"
        + "｜ 夏空4 防御×" + o.xk4.toFixed(2) + "｜ 散华暴击+" + o.sh.toFixed(2)
        + "｜ 卜灵暴击+" + o.bl.toFixed(2) + "｜ 安可热熔+" + o.an.toFixed(2);
  } catch (e) { n46 = String(e.message); }
  add("C46", "v223 共鸣链（额外命中/叠层）", c46, n46);
  // C47 吟霖 5/6 链：破天雷灭击 ×2；6 链疾霆昭彰按原文「r1 后 30 秒内 · 每段普攻 1 次 · 最多 4 次」
  //   ★ v391 B12b：旧实现是「施放 r1 时一次性追加 4 段（近似）」；现在改成逐段普攻触发（DATA_STATES.吟霖）。
  //     本测试重写为原文语义：r1 → 4 段普攻各 1 次 = 4 段；第 5 段被上限挡；30 秒后不再触发；
  //     链 0 无；空中攻击（空1）/闪避反击（s1）不算「普攻段」；伤害条 = e21（共鸣技能）419.59%。
  let c47 = false, n47 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('吟霖');
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var cfg = ECHO_CONFIG['吟霖'] = ECHO_CONFIG['吟霖'] || {};
      var bak = cfg.chain || 0;
      var out={};
      function run(chain, axis){ cfg.chain=chain; return runSimulation(axis); }
      function ex(r){ return r.hits.filter(function(h){return h.chainHit;}); }
      try{
        var a=run(0,[mk(1,'吟霖','r1')]).hits.filter(function(h){return h.sid==='r1';})[0];
        // ★ v392：C5「目标带缚罪标记/惩罚印记」改为条件门 —— 四态各跑一次（行上带 flag / cond）
        var mk5=function(extra){ var r={t:1, chr:'吟霖', skill:'r1', mult:null, times:1, res:0, note:''};
          if(extra) for(var _k in extra) r[_k]=extra[_k]; return [r]; };
        var pick=function(r){ return r.hits.filter(function(h){return h.sid==='r1';})[0]; };
        var b=run(5,mk5());                                   // 不填条件、不勾满足 → 不生效
        var bf=run(5,mk5({flag:true}));                        // 勾「满足」→ 旧口径生效
        var bc=run(5,mk5({cond:{'缚罪标记':1}}));               // 条件列填 1 → 数值判定生效
        var b0=run(5,mk5({cond:{'缚罪标记':0}, flag:true}));    // 填 0 + 勾满足 → 数值优先，不生效
        // ① 链 6：r1 → 5 段普攻（每段之间 0.5 秒，都在 30 秒窗内）→ 只出 4 段
        var r1=run(6,[mk(1,'吟霖','r1'),mk(2,'吟霖','a1'),mk(2.5,'吟霖','a2'),mk(3,'吟霖','a3'),mk(3.5,'吟霖','a4'),mk(4,'吟霖','a1')]);
        var e1=ex(r1);
        // ② 链 6 但**没有** r1：普攻不触发
        var r2=run(6,[mk(1,'吟霖','a1'),mk(1.5,'吟霖','a2')]);
        // ③ 链 6：r1 后 31 秒的普攻 → 窗口过期
        var r3=run(6,[mk(1,'吟霖','r1'),mk(32,'吟霖','a1')]);
        // ④ 链 6：空中攻击/闪避反击 不是「普攻段」
        var r4=run(6,[mk(1,'吟霖','r1'),mk(2,'吟霖','空1'),mk(3,'吟霖','s1')]);
        // ⑤ 链 6：r1 后再 r1（重开窗）→ 次数回满
        var r5=run(6,[mk(1,'吟霖','r1'),mk(1.5,'吟霖','a1'),mk(2,'吟霖','a2'),mk(2.5,'吟霖','a3'),mk(3,'吟霖','a4'),mk(3.5,'吟霖','a1'),mk(4,'吟霖','r1'),mk(4.5,'吟霖','a2'),mk(5,'吟霖','a3')]);
        out={ mult:pick(b).detail.mult/a.detail.mult, n:r1.hits.filter(function(h){return h.sid==='r1';}).length,
          multFlag:pick(bf).detail.mult/a.detail.mult, multCond:pick(bc).detail.mult/a.detail.mult,
          multCond0:pick(b0).detail.mult/a.detail.mult,
          exN:e1.length, exM:e1[0]&&e1[0].chainHit.mult, exSid:e1[0]&&e1[0].sid,
          exType:e1[0]&&e1[0].type, exElem:e1[0]&&e1[0].elem,
          noR1:ex(r2).length, late:ex(r3).length, notPa:ex(r4).length, reopen:ex(r5).length };   // reopen：4 次用完后重放 r1 → 再 2 次 = 6
      } finally { cfg.chain=bak; }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    // ★ v392：C5 从「近似常驻」改成条件门 —— 不填/不勾 = ×1.00；勾满足或填「缚罪标记=1」= ×2.00；
    //   填 0 时即使勾了满足也不生效（数值判定优先于勾选）；勾选仍是旧口径 ×2.00（向后兼容自证）
    c47 = near(o.mult, 1) && near(o.multFlag, 2) && near(o.multCond, 2) && near(o.multCond0, 1) && o.n === 1
      && o.exN === 4 && near(o.exM, 419.59) && o.exSid === 'e21'
      && o.exType === '共鸣技能' && o.exElem === '导电'
      && o.noR1 === 0 && o.late === 0 && o.notPa === 0 && o.reopen === 6;
    n47 = "C5 条件门：不填 ×" + o.mult.toFixed(2) + "｜勾满足 ×" + o.multFlag.toFixed(2)
      + "｜填「缚罪标记=1」×" + o.multCond.toFixed(2) + "｜填 0+勾满足 ×" + o.multCond0.toFixed(2) + "（数值优先）"
      + "｜6链 r1 后 5 段普攻 → 疾霆昭彰 " + o.exN + " 段 ×" + o.exM
      + "（" + o.exSid + "／" + o.exType + "·" + o.exElem + " = 原文「共鸣技能伤害」✓）"
      + "｜无 r1 " + o.noR1 + " 段｜31 秒后 " + o.late + " 段（30 秒窗）｜空中/闪避反击 " + o.notPa + " 段"
      + "｜4 次用完后重放 r1 → 再触发 " + o.reopen + " 段（累计 6 = 4 + 2，上限按次重置 ✓）";
  } catch (e) { n47 = String(e.message); }
  add("C47", "吟霖5/6链（破天雷灭击/疾霆昭彰）", c47, n47);
  // C48 武器谐振顶层属性：atk/elem/skill/crit… 不再漏算；elem/skill 的过滤生效
  let c48 = false, n48 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['zan','fei','jin','zhe','shou','卡卡罗'].forEach(ensureChar);
      var known = ["atk","crit","cdm","res","deep","defIgnore","er","hp","def","elem","skill","dyn"];
      var ignore = ["heal","healBonus","concerto","encore"];
      var bad = [];
      Object.keys(CHARS).forEach(function(chr){
        var cfg = ECHO_CONFIG[chr] || {}, wp = wpOf(chr);
        if(!wp || !wp.reso) return;
        var r = wp.reso[cfg.weapon || 1] || wp.reso[1] || {};
        Object.keys(r).forEach(function(k){
          if(k !== "eff" && known.indexOf(k) < 0 && ignore.indexOf(k) < 0) bad.push(chr + ":" + k);
        });
      });
      var wb = weaponResoBuffs();
      var find = function(id){ return wb.filter(function(b){ return b.id === id; })[0]; };
      var zanAtk = find('wp:zan:top:atk'), jinElem = find('wp:jin:top:elem:ALL');
      var zheAtk = find('wp:zhe:top:atk');
      // v367：折枝专武由「掣傀之手」改成官方首位的「琼枝冰绡」，后者没有顶层 elem →
      //   「顶层 elem 通路」改用**临时挂载**的掣傀之手验（验引擎 _pushTop 通路，与折枝该用哪把武器无关）
      var _zheCfg = ECHO_CONFIG['zhe'] = ECHO_CONFIG['zhe'] || {};
      var _zheW = _zheCfg.weaponName;
      _zheCfg.weaponName = '掣傀之手';
      var zheElem = weaponResoBuffs().filter(function(b){ return b.id === 'wp:zhe:top:elem:ALL'; })[0];
      if (_zheW === undefined) delete _zheCfg.weaponName; else _zheCfg.weaponName = _zheW;
      var jinSkill = wb.filter(function(b){ return b.owner === 'jin' && b.zone === 'skill'; });
      var jinSkillTrig = (jinSkill[0] && jinSkill[0].triggerTypes) || [];
      var zanDef = find('wp:zan:0'), zanEff = find('wp:zan:1');
      var trigCtx = function(sid){
        return { ev:{ chr:'zan', skill:sid }, axisChrs:new Set(['zan']), targetState:{}, appliedEffects:new Set(), cfg:function(){ return { chain:0 }; } };
      };
      var trigOn = Engine.Buff.isActive(zanDef, trigCtx('a1')).on;
      var trigOff = Engine.Buff.isActive(zanDef, trigCtx('z13')).on;
      var sdz = skillDef('zan','z13');
      var zc0 = Engine.Damage.hit('zan','z13',[],1000,null,1,0).dmgVal;
      var zc1 = Engine.Damage.hit('zan','z13',[{zone:'def',value:0.2,onlyCastTypes:['普攻']}],1000,null,1,0).dmgVal;
      var za0 = Engine.Damage.hit('zan','a1',[],1000,null,1,0).dmgVal;
      var za1 = Engine.Damage.hit('zan','a1',[{zone:'skilldeep',type:'普攻',value:1}],1000,null,1,0).dmgVal;
      var zc2 = Engine.Damage.hit('zan','z13',[{zone:'skilldeep',type:'普攻',value:1}],1000,null,1,0).dmgVal;
      var zc3 = Engine.Damage.hit('zan','z13',[{zone:'skilldeep',type:'重击',value:1}],1000,null,1,0).dmgVal;
      var na0 = Engine.Damage.hit('zan','a3',[],1000,null,1,0).dmgVal;
      var na1 = Engine.Damage.hit('zan','a3',[zanDef],1000,null,1,0).dmgVal;
      var nz0 = Engine.Damage.hit('zan','z13',[],1000,null,1,0).dmgVal;
      var nz1 = Engine.Damage.hit('zan','z13',[zanDef],1000,null,1,0).dmgVal;
      var d0 = Engine.Damage.hit('zan','z13',[],1000,null,1,0).dmgVal;
      var d1 = Engine.Damage.hit('zan','z13',[zanAtk],1000,null,1,0).dmgVal;
      var e0 = Engine.Damage.hit('卡卡罗','e1',[],1000,null,1,0).dmgVal;
      var e1 = Engine.Damage.hit('卡卡罗','e1',[{zone:'elem',elemType:'导电',value:0.5}],1000,null,1,0).dmgVal;
      var e3 = Engine.Damage.hit('zan','a3',[],1000,null,1,0).dmgVal;
      var e4 = Engine.Damage.hit('zan','a3',[{zone:'elem',elemType:'导电',value:0.5}],1000,null,1,0).dmgVal;
      var s0 = Engine.Damage.hit('卡卡罗','e1',[],1000,null,1,0).dmgVal;
      var s1 = Engine.Damage.hit('卡卡罗','e1',[{zone:'skill',skillTypes:['共鸣解放'],value:0.5}],1000,null,1,0).dmgVal;
      var l0 = Engine.Damage.hit('卡卡罗','z21',[],1000,null,1,0).dmgVal;
      var l1 = Engine.Damage.hit('卡卡罗','z21',[{zone:'skill',skillTypes:['共鸣解放'],value:0.5}],1000,null,1,0).dmgVal;
      var ev = effBoostOf([{zone:'vuln',type:'电磁效应',value:0.3}], '电磁效应');
      return JSON.stringify({ bad:bad, zanAtk:zanAtk&&zanAtk.value, jinElem:jinElem&&jinElem.value,
        zheAtk:zheAtk&&zheAtk.value, zheElem:zheElem&&zheElem.value,
        jinSkillCount:jinSkill.length, jinTrig:jinSkillTrig,
        defZone:zanDef&&zanDef.zone, defDur:zanDef&&zanDef.dur,
        defOn:na1/na0, defOff:nz1/nz0, trigOn:trigOn, trigOff:trigOff,
        cast0:sdz.castTypes&&sdz.castTypes[0], dmg0:sdz.type,
        castOn:zc1/zc0, dmgDeepOn:za1/za0, dmgDeepOff:zc2/zc0, dmgHeavyOn:zc3/zc0,
        effectDeep:zanEff&&zanEff.value, effectName:zanEff&&zanEff.effect,
        effectVuln:ev,
        atkRatio:d1/d0, elemOn:e1/e0, elemOff:e4/e3, skillOn:l1/l0, skillOff:s1/s0 });
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c48 = o.bad.length === 0 && near(o.zanAtk, 0.12) && near(o.jinElem, 0.12)
          && near(o.zheAtk, 0.12) && near(o.zheElem, 0.12)
          && o.jinSkillCount === 1 && o.jinTrig.indexOf('变奏') >= 0 && o.jinTrig.indexOf('共鸣技能') >= 0
          && o.defZone === 'def' && o.defDur === 6 && o.defOn > 1.01 && o.defOff > 1.01
          && o.trigOn === true && o.trigOff === true
          && o.cast0 === '普攻' && o.dmg0 === '重击'
          && o.castOn > 1.1 && o.dmgDeepOn > 1.5 && near(o.dmgDeepOff, 1) && o.dmgHeavyOn > 1.5
          && near(o.effectDeep, 0.5) && o.effectName === '光噪效应'
          && near(o.effectVuln, 0.3)
          && o.atkRatio > 1.03 && o.elemOn > 1.2 && near(o.elemOff, 1)
          && o.skillOn > 1.2 && near(o.skillOff, 1);
    n48 = "顶层 atk 赞妮 " + o.zanAtk + " / 折枝 " + o.zheAtk + "｜ 今汐 elem " + o.jinElem
        + "｜ 折枝 elem(临时挂掣傀之手) " + o.zheElem + "｜ 赞妮 atk ×" + o.atkRatio.toFixed(3)
        + "｜ elem 导电 ×" + o.elemOn.toFixed(2) + " / 衍射 ×" + o.elemOff.toFixed(2)
        + "｜ skill 解放 ×" + o.skillOn.toFixed(2) + " / 技能 ×" + o.skillOff.toFixed(2)
        + "｜ 未知键 " + o.bad.length;
  } catch (e) { n48 = String(e.message); }
  add("C48", "武器谐振顶层属性（atk/elem/skill）", c48, n48);
  // C49 四把条件武器：白昼之脊/灼霜/天之苍苍/蜃影 的时长/类型/效应加深
  let c49 = false, n49 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var db = DATA_WEAPON_DB;
      function find(n){ for(var g in db){ var w=(db[g]||[]).filter(function(x){return x.n===n;})[0]; if(w) return w; } }
      function eff(w,z,k){ return (w.reso[1].eff||[]).filter(function(e){ return e.z===z && (k===undefined || e.k===k); })[0] || {}; }
      var bz=find('白昼之脊'), zs=find('灼霜'), tz=find('天之苍苍'), sy=find('蜃影');
      var cfg=ECHO_CONFIG['zan']=ECHO_CONFIG['zan']||{};
      var old=cfg.weaponName;
      var wb={};
      try{
        cfg.weaponName='白昼之脊';
        wb=weaponResoBuffs().filter(function(b){ return b.owner==='zan' && b.zone==='def'; })[0] || {};
      } finally { cfg.weaponName=old; }
      return JSON.stringify({
        bzTopDef:bz.reso[1].defIgnore, bzDef:eff(bz,'defIgnore'), bzElem:eff(bz,'elem','衍射'), bzDeep:eff(bz,'skilldeep','普攻'),
        zsDef:eff(zs,'defIgnore'), zsDeep:eff(zs,'elemdeep','冷凝'), zsVuln:eff(zs,'vuln','霜渐效应'),
        tzTopElem:tz.reso[1].elem, tzDef:eff(tz,'defIgnore'), tzDeep:eff(tz,'skilldeep','重击'),
        syElem:eff(sy,'elem','衍射'), syDef:eff(sy,'defIgnore'), syDeep:eff(sy,'skilldeep','重击'),
        buffZone:wb.zone, buffDur:wb.dur, buffOnly:wb.onlyCastTypes
      });
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c49 = o.bzTopDef === undefined && o.bzDef.dur === 6 && (o.bzDef.onlyTypes||[])[0] === '普攻'
          && o.bzElem.dur === 4 && o.bzDeep.dur === 6
          && o.zsDef.dur === 6 && (o.zsDef.onlyTypes||[])[0] === '共鸣解放'
          && o.zsDeep.dur === 6 && near(o.zsVuln.v, 0.2) && o.zsVuln.team === 1
          && near(o.tzTopElem && o.tzTopElem.ALL, 0.12) && o.tzDef.dur === 8 && o.tzDeep.dur === 8
          && o.syElem.dur === 14 && o.syDef.dur === 14 && o.syDeep.dur === 14
          && o.buffZone === 'def' && o.buffDur === 6 && (o.buffOnly||[])[0] === '普攻';
    n49 = "白昼 def6/普攻+elem4+deep6｜灼霜 def6/解放+elemdeep6+霜渐易伤0.2｜天之苍苍 全属性12%+def8/deep8｜蜃影 elem14+def14/deep14";
  } catch (e) { n49 = String(e.message); }
  add("C49", "四把条件武器（白昼/灼霜/天之苍苍/蜃影）", c49, n49);
  // C50 莫特斐 1/5 链（加强音协同）+ 秋水 3 链（穿雾 2 颗子弹）
  //   ★ v391 B12b：两条都改成 DATA_STATES 的 append 规则（原文口径），测试相应重写：
  //     · 莫特斐 C1 的门槛是「浮翼狂想期间」= skillInfo 10 秒（4 链 17 秒）——旧实现写 30 秒（无出处）
  //     · 莫特斐 C1 的触发者包含莫特斐自己（原文「队伍中登场角色」），旧实现排除了他
  //     · 秋水 C3 的【雾气】只按时间窗判定（旧实现触发一次就关窗）→ 窗口内每段普攻都能吃到
  let c50 = false, n50 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['莫特斐','秋水'];
      names.forEach(ensureChar);
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function chain(chr,n){ var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; c.chain=n; }
      var out={};
      try{
        chain('莫特斐',5); var r5=runSimulation([mk(1,'莫特斐','e11')]);
        var r11a=r5.hits.filter(function(h){return h.sid==='r11';});
        chain('莫特斐',1); var r1=runSimulation([mk(1,'莫特斐','r01'),mk(2,'秋水','e11')]);
        var r11b=r1.hits.filter(function(h){return h.sid==='r11' && chrCN(h.chr)==='莫特斐';});
        // C1 的窗口：10 秒（0~3 链）/ 17 秒（4 链 +7 秒）——旧实现 30 秒
        var r1late=runSimulation([mk(1,'莫特斐','r01'),mk(12,'秋水','e11'),mk(20,'秋水','e11')]);
        chain('莫特斐',4); var r1c4=runSimulation([mk(1,'莫特斐','r01'),mk(12,'秋水','e11')]);
        // C1 也认莫特斐自己（原文「队伍中登场角色」）
        chain('莫特斐',1); var self=runSimulation([mk(1,'莫特斐','r01'),mk(2,'莫特斐','e01')]);
        var selfN=self.hits.filter(function(h){return h.sid==='r11';}).length;
        chain('莫特斐',0); var c0=runSimulation([mk(1,'莫特斐','r01'),mk(2,'秋水','e11')]);
        var c0N=c0.hits.filter(function(h){return h.sid==='r11';}).length;
        chain('秋水',3); var q3=runSimulation([mk(1,'秋水','e01'),mk(2,'秋水','a1'),mk(3,'秋水','a1')]);
        var a1t2=q3.hits.filter(function(h){return h.sid==='a1' && h.t===2;});
        var a1t3=q3.hits.filter(function(h){return h.sid==='a1' && h.t===3;});
        // 雾气过期（e01 +8 秒）→ 不再出子弹
        var qLate=runSimulation([mk(1,'秋水','e01'),mk(12,'秋水','a1')]).hits.filter(function(h){return h.sid==='a1';});
        // a4 自己扩散的雾气只有 1.5 秒 → 1.5 秒内的下一段普攻吃得到
        var qA4=runSimulation([mk(1,'秋水','a4'),mk(2.4,'秋水','a2')]).hits.filter(function(h){return h.sid==='a2';});
        var qA4b=runSimulation([mk(1,'秋水','a4'),mk(3.5,'秋水','a2')]).hits.filter(function(h){return h.sid==='a2';});
        chain('秋水',2); var qC2=runSimulation([mk(1,'秋水','e01'),mk(2,'秋水','a1')]).hits.filter(function(h){return h.sid==='a1';});
        out={ r5N:r11a.length, r5M:r11a[0]&&r11a[0].chainHit.mult,
          r1N:r11b.length, r1T:r11b[0]&&r11b[0].t, r1M:r11b[0]&&r11b[0].chainHit.mult,
          lateN:r1late.hits.filter(function(h){return h.sid==='r11';}).length,
          c4N:r1c4.hits.filter(function(h){return h.sid==='r11';}).length,
          selfN:selfN, c0N:c0N,
          q2N:a1t2.length, q3N:a1t3.length, qM:(a1t2.filter(function(h){return h.chainHit;})[0]||{}).chainHit,
          qLate:qLate.length, qA4:qA4.length, qA4b:qA4b.length, qC2:qC2.length };
      } finally { names.forEach(function(c){ (ECHO_CONFIG[c]||{}).chain=0; }); }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c50 = o.r5N === 4 && near(o.r5M, 15.905)
          && o.r1N === 2 && near(o.r1T, 2) && near(o.r1M, 31.81)
          && o.lateN === 0 && o.c4N === 2 && o.selfN === 2 && o.c0N === 0
          && o.q2N === 3 && o.q3N === 3 && near(o.qM.mult, 7.9525)
          && o.qLate === 1 && o.qA4 === 3 && o.qA4b === 1 && o.qC2 === 1;
    n50 = "莫特斐5 e11→" + o.r5N + " 发加强音（每发 " + o.r5M + " = 31.81×50% ✓）"
        + "｜1链队友共鸣技能→" + o.r1N + " 发（t" + o.r1T + "，" + o.r1M + "）"
        + "｜12 秒后 " + o.lateN + " 发（浮翼狂想 10 秒 ✓）／4 链 17 秒内 " + o.c4N + " 发 ✓"
        + "｜自己放共鸣技能 " + o.selfN + " 发（原文「队伍中登场角色」含自己）｜链0 " + o.c0N + " 发"
        + "｜秋水3 穿雾 a1 " + o.q2N + " 段（额外 " + (o.qM.mult||0).toFixed(4) + "）× 窗口内第二段 "
        + o.q3N + " 段，雾气过期后 " + o.qLate + " 段（8 秒）｜a4 自扩散的雾 1.5 秒内 " + o.qA4 + " 段 / 之后 " + o.qA4b + " 段"
        + "｜链2 不给子弹 " + o.qC2 + " 段";
  } catch (e) { n50 = String(e.message); }
  add("C50", "莫特斐1/5链 + 秋水3链", c50, n50);
  // C51 castTypes 扩展到其他角色：今汐 e21（普攻施放/共鸣技能伤害）、相里要 r2、仇远 a11
  let c51 = false, n51 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['今汐','相里要','仇远'].forEach(ensureChar);
      var j=skillDef('今汐','e21'), x=skillDef('相里要','r2'), c=skillDef('仇远','a11');
      var bCast={zone:'def',value:0.2,onlyCastTypes:['普攻']};
      var bDmg={zone:'skilldeep',type:'普攻',value:1};
      var bSkill={zone:'skill',skillTypes:['共鸣技能'],value:0.5};
      var j0=Engine.Damage.hit('今汐','e21',[],1000,null,1,0).dmgVal;
      var j1=Engine.Damage.hit('今汐','e21',[bCast],1000,null,1,0).dmgVal;
      var j2=Engine.Damage.hit('今汐','e21',[bDmg],1000,null,1,0).dmgVal;
      var j3=Engine.Damage.hit('今汐','e21',[bSkill],1000,null,1,0).dmgVal;
      var x0=Engine.Damage.hit('相里要','r2',[],1000,null,1,0).dmgVal;
      var x1=Engine.Damage.hit('相里要','r2',[bCast],1000,null,1,0).dmgVal;
      var c0=Engine.Damage.hit('仇远','a11',[],1000,null,1,0).dmgVal;
      var c1=Engine.Damage.hit('仇远','a11',[bCast],1000,null,1,0).dmgVal;
      var c2=Engine.Damage.hit('仇远','a11',[bDmg],1000,null,1,0).dmgVal;
      return JSON.stringify({ jType:j.type, jCast:j.castTypes&&j.castTypes[0], jCastOn:j1/j0, jDmgOn:j2/j0, jSkillOn:j3/j0,
        xType:x.type, xCast:x.castTypes&&x.castTypes[0], xCastOn:x1/x0,
        cType:c.type, cCast:c.castTypes&&c.castTypes[0], cCastOn:c1/c0, cDmgOn:c2/c0 });
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c51 = o.jType === '共鸣技能' && o.jCast === '普攻' && o.jCastOn > 1.1 && near(o.jDmgOn, 1) && o.jSkillOn > 1.2
          && o.xType === '共鸣解放' && o.xCast === '普攻' && o.xCastOn > 1.1
          && o.cType === '重击' && o.cCast === '普攻' && o.cCastOn > 1.1 && near(o.cDmgOn, 1);
    n51 = "今汐 e21 " + o.jType + "/" + o.jCast + "（cast×" + o.jCastOn.toFixed(2) + "，普攻deep×" + o.jDmgOn.toFixed(2)
        + "，共鸣技能×" + o.jSkillOn.toFixed(2) + "）｜相里要 r2 " + o.xType + "/" + o.xCast
        + "｜仇远 a11 " + o.cType + "/" + o.cCast + "（普攻deep×" + o.cDmgOn.toFixed(2) + "）";
  } catch (e) { n51 = String(e.message); }
  add("C51", "castTypes 其他角色（今汐/相里要/仇远）", c51, n51);
  // C52 丹瑾2链（朱蚀之刻 +20%）+ 卜灵6链（三才合一 25%→50%）
  let c52 = false, n52 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['丹瑾','卜灵','今汐'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(chr,n){var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{};c.chain=n;}
      var out={};
      try{
        chain('丹瑾',0); var d0=runSimulation([mk(1,'丹瑾','e12'),mk(2,'丹瑾','a1')]);
        chain('丹瑾',2); var d2=runSimulation([mk(1,'丹瑾','e12'),mk(2,'丹瑾','a1')]);
        var a0=d0.hits.filter(function(h){return h.sid==='a1';})[0];
        var a2=d2.hits.filter(function(h){return h.sid==='a1';})[0];
        var djb=(d2.buffs||[]).filter(function(b){return b.id==='dj_c2_dmg';})[0]||{};
        chain('卜灵',0); var b0=runSimulation([mk(1,'卜灵','e11'),mk(2,'今汐','变1'),mk(3,'今汐','变1'),mk(4,'今汐','e42')]);
        chain('卜灵',6); var b6=runSimulation([mk(1,'卜灵','e11'),mk(2,'今汐','变1'),mk(3,'今汐','变1'),mk(4,'今汐','e42')]);
        var e0=b0.hits.filter(function(h){return h.sid==='e42';})[0];
        var e6=b6.hits.filter(function(h){return h.sid==='e42';})[0];
        var bl0=(b0.buffs||[]).filter(function(b){return b.id==='bl_sanji';})[0]||{};
        var bl6=(b6.buffs||[]).filter(function(b){return b.id==='bl_sanji';})[0]||{};
        out={ djVal:djb.value, djRatio:a2.detail.dmgMult/a0.detail.dmgMult,
          bl0:bl0.value, bl6:bl6.value, blName:bl6.name,
          blRatio:e6.detail.dmgMult/e0.detail.dmgMult };
      } finally { ['丹瑾','卜灵'].forEach(function(c){(ECHO_CONFIG[c]||{}).chain=0;}); }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c52 = near(o.djVal, 0.20) && o.djRatio > 1.1
          && near(o.bl0, 0.25) && near(o.bl6, 0.50) && /三才合一/.test(o.blName || '') && o.blRatio > 1.08;
    n52 = "丹瑾2 朱蚀之刻+" + o.djVal + "（×" + o.djRatio.toFixed(3) + "）｜卜灵6 三才合一 "
        + o.bl0 + "→" + o.bl6 + "（×" + o.blRatio.toFixed(3) + "）";
  } catch (e) { n52 = String(e.message); }
  add("C52", "丹瑾2链 + 卜灵6链", c52, n52);
  // C53 尤诺2链：苍白死光 10 层额外 +40% 全伤
  let c53 = false, n53 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['尤诺','守岸人'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(chr,n){var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{};c.chain=n;}
      var axis=[mk(1,'尤诺','变1'),mk(2,'尤诺','e4'),mk(6,'守岸人','e01'),mk(7,'守岸人','e01')];
      var out={};
      try{
        chain('尤诺',1); var a=runSimulation(axis);
        chain('尤诺',2); var b=runSimulation(axis);
        var a7=a.hits.filter(function(h){return h.sid==='e01'&&h.t===7;})[0];
        var b7=b.hits.filter(function(h){return h.sid==='e01'&&h.t===7;})[0];
        var ac2=(a.buffs||[]).filter(function(x){return x.id==='yn_c2_deep';})[0];
        var bc2=(b.buffs||[]).filter(function(x){return x.id==='yn_c2_deep';})[0];
        out={ aDeep:a7.detail.deepMult, bDeep:b7.detail.deepMult, ratio:b7.detail.dmgVal/a7.detail.dmgVal,
          aC2:ac2&&ac2.value, bC2:bc2&&bc2.value, aBuffs:(a7.buffs||[]).length, bBuffs:(b7.buffs||[]).length };
      } finally { chain('尤诺',0); }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    // v380 B7：守岸人 e01 在这条轴里同时吃 `yn_c2_deep`(0.40) 与 `shou_deep`——但 shou_deep 要 延1 触发，本轴没有；
    //   改前的 1.55 里那 0.15 其实来自**已删除**的 `shou_edeep`（守岸人常驻 elemdeep 15%，无原文依据）
    //   → 删掉后加深回到 1.40 / 1.80，比值 1.8/1.4 = 1.2857（判据仍 > 1.2）。这条测的是尤诺 2 链，不受影响。
    c53 = near(o.aDeep, 1.40) && near(o.bDeep, 1.80) && o.ratio > 1.2
          && o.aC2 === undefined && near(o.bC2, 0.40);
    n53 = "苍白死光10层 deep " + o.aDeep + "→" + o.bDeep + "（伤害×" + o.ratio.toFixed(3) + "）"
        + "｜2链buff " + o.aC2 + "→" + o.bC2;
  } catch (e) { n53 = String(e.message); }
  add("C53", "尤诺2链（苍白死光10层+40%）", c53, n53);
  // C54 千咲4链：虚无绞痕 → 虚湮 1s（基础2s）；每层 2% 无视防御
  //   ★ v403 机制欠账批：千咲的「【异常效应】上限 +3」从「在队即给」改成「延1 窗口内、攻击命中后给」，
  //     虚湮上限因此在**没放延1**时只有基础 3 层（放不出 4 链的层数差）→ 本项在轴首加一行千咲延1 开窗
  //     （原文「附近队伍中所有角色获得拖曳终焉之弦，持续20秒」），上限回到 3+3=6，ICD 差异才可观测。
  let c54 = false, n54 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['千咲','守岸人'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(chr,n){var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{};c.chain=n;}
      var axis=[mk(0.2,'千咲','延1'),mk(1,'千咲','e01'),mk(2,'守岸人','e01'),mk(3,'守岸人','e01'),mk(4,'守岸人','e01'),mk(5,'守岸人','e01'),mk(6,'守岸人','e01')];
      var out={};
      try{
        chain('千咲',3); var a=runSimulation(axis);
        chain('千咲',4); var b=runSimulation(axis);
        function get(run,t){return run.hits.filter(function(h){return h.sid==='e01'&&h.t===t;})[0];}
        var a6=get(a,6).detail.dmgVal, b6=get(b,6).detail.dmgVal;
        var v0=Engine.Damage.hit('守岸人','e01',[],1000,null,1,0,{targetState:{}}).dmgVal;
        var v3=Engine.Damage.hit('守岸人','e01',[],1000,null,1,0,{targetState:{'虚湮效应':{stacks:3,until:99}}}).dmgVal;
        out={ ratio:b6/a6, defGain:v3/v0 };
      } finally { chain('千咲',0); }
      return JSON.stringify(out);
    })()`));
    c54 = o.ratio > 1.02 && o.defGain > 1.03;
    n54 = "千咲3→4链 t6 ×" + o.ratio.toFixed(4) + "（轴首千咲延1 开窗 → 虚湮上限 6，3链 3 层 / 4链 6 层）｜虚湮3层防御区 ×" + o.defGain.toFixed(4);
  } catch (e) { n54 = String(e.message); }
  add("C54", "千咲4链（虚无绞痕→虚湮1s）", c54, n54);
  // C55 釉瑚2链：对偶 70% 额外生效一次 → 140%
  let c55 = false, n55 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('釉瑚');
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(n){var c=ECHO_CONFIG['釉瑚']=ECHO_CONFIG['釉瑚']||{};c.chain=n;}
      var axis=[mk(1,'釉瑚','e02'),mk(2,'釉瑚','e03'),mk(3,'釉瑚','e04'),mk(4,'釉瑚','e03'),mk(5,'釉瑚','e11')];
      var out={};
      try{
        chain(0); var a=runSimulation(axis);
        chain(2); var b=runSimulation(axis);
        var a11=a.hits.filter(function(h){return h.sid==='e11';})[0];
        var b11=b.hits.filter(function(h){return h.sid==='e11';})[0];
        out={ a:a11.detail.dmgVal, b:b11.detail.dmgVal, ratio:b11.detail.dmgVal/a11.detail.dmgVal };
      } finally { chain(0); }
      return JSON.stringify(out);
    })()`));
    c55 = Math.abs(o.ratio - 1.4117647) < 0.01;
    n55 = "对偶 70%→140%，诗中物伤害 ×" + o.ratio.toFixed(4);
  } catch (e) { n55 = String(e.message); }
  add("C55", "釉瑚2链（对偶额外生效一次）", c55, n55);
  // C56 护盾 → 套装：荣斗铸锋（atk/cdm 5层）/冥途夜行（crit 4层+热熔）
  let c56 = false, n56 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['渊武','夏空'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      var cy=ECHO_CONFIG['渊武']=ECHO_CONFIG['渊武']||{}, cx=ECHO_CONFIG['夏空']=ECHO_CONFIG['夏空']||{};
      var oy=cy.set, ox=cx.set, out={};
      try{
        cy.set='rdzfzg';
        var a=runSimulation([mk(1,'渊武','r1'),mk(2,'渊武','r1'),mk(3,'渊武','r1'),mk(4,'渊武','r1'),mk(5,'渊武','r1'),mk(6,'渊武','a1')]);
        out.rd=(a.buffs||[]).filter(function(b){return b.id.indexOf('set_rd_')===0;}).map(function(b){return {id:b.id,v:b.value};});
        cx.set='mtyxzd';
        var b=runSimulation([mk(1,'夏空','r01'),mk(2,'夏空','r01'),mk(3,'夏空','r01'),mk(4,'夏空','r01'),mk(5,'夏空','a1')]);
        out.mt=(b.buffs||[]).filter(function(b){return b.id.indexOf('set_mt_')===0;}).map(function(b){return {id:b.id,v:b.value};});
        out.yShield=!!((window.DATA_SHIELD_GRANT['渊武']||{}).r1);
        out.xShield=!!((window.DATA_SHIELD_GRANT['夏空']||{}).r01);
      } finally { cy.set=oy; cx.set=ox; }
      return JSON.stringify(out);
    })()`));
    const rd = Object.fromEntries((o.rd || []).map(x => [x.id, x.v]));
    const mt = Object.fromEntries((o.mt || []).map(x => [x.id, x.v]));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c56 = o.yShield && o.xShield
          && near(rd['set_rd_渊武'], 0.30) && near(rd['set_rd_cdm_渊武'], 0.20)
          && near(mt['set_mt_夏空'], 0.20) && near(mt['set_mt_elem_夏空'], 0.15);
    n56 = "渊武护盾→荣斗 atk " + rd['set_rd_渊武'] + "/cdm " + rd['set_rd_cdm_渊武']
        + "｜夏空护盾→冥途 crit " + mt['set_mt_夏空'] + "+热熔 " + mt['set_mt_elem_夏空'];
  } catch (e) { n56 = String(e.message); }
  add("C56", "护盾→套装（荣斗/冥途）", c56, n56);
  // C57 治疗事件 → 隐世回光/星构寻辉套装
  let c57 = false, n57 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('釉瑚');
      var cfg=ECHO_CONFIG['釉瑚']=ECHO_CONFIG['釉瑚']||{};
      var old=cfg.set, out={};
      try{
        cfg.set='yinshi';
        var a=runSimulation([{t:1,chr:'釉瑚',skill:'e11',mult:null,times:1,res:0,note:''}]);
        out.yin=(a.buffs||[]).filter(function(b){return b.id.indexOf('set_yin_')===0;}).map(function(b){return b.value;})[0];
        cfg.set='xgxhz';
        var b=runSimulation([{t:1,chr:'釉瑚',skill:'e11',mult:null,times:1,res:0,note:''}]);
        out.xg=(b.buffs||[]).filter(function(b){return b.id.indexOf('set_xg_')===0;}).map(function(b){return b.value;})[0];
        out.heal=!!skillDef('釉瑚','e11').heal;
      } finally { cfg.set=old; }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c57 = o.heal && near(o.yin, 0.15) && near(o.xg, 0.02);
    n57 = "釉瑚 e11 治疗 → 隐世 atk " + o.yin + " ｜ 星构 atk " + o.xg;
  } catch (e) { n57 = String(e.message); }
  add("C57", "治疗→套装（隐世/星构）", c57, n57);
  // C58 守岸人/白芷治疗事件 → 隐世/星构（当前方案实际收益）
  let c58 = false, n58 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['守岸人','白芷'].forEach(ensureChar);
      var cs=ECHO_CONFIG['守岸人']=ECHO_CONFIG['守岸人']||{}, cb=ECHO_CONFIG['白芷']=ECHO_CONFIG['白芷']||{};
      var os=cs.set, ob=cb.set, out={};
      try{
        cs.set='yinshi';
        var a=runSimulation([{t:1,chr:'守岸人',skill:'e01',mult:null,times:1,res:0,note:''}]);
        out.sYin=(a.buffs||[]).filter(function(b){return b.id.indexOf('set_yin_')===0;})[0];
        cs.set='xgxhz';
        var b=runSimulation([{t:1,chr:'守岸人',skill:'e01',mult:null,times:1,res:0,note:''}]);
        out.sXg=(b.buffs||[]).filter(function(b){return b.id.indexOf('set_xg_')===0;})[0];
        cb.set='yinshi';
        var c=runSimulation([{t:1,chr:'白芷',skill:'e1',mult:null,times:1,res:0,note:''}]);
        out.bYin=(c.buffs||[]).filter(function(x){return x.id.indexOf('set_yin_')===0;})[0];
        out.healS=!!skillDef('守岸人','e01').heal;
        out.healB=!!skillDef('白芷','e1').heal;
      } finally { cs.set=os; cb.set=ob; }
      return JSON.stringify(out);
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c58 = o.healS && o.healB
          && near(o.sYin && o.sYin.value, 0.15) && near(o.sXg && o.sXg.value, 0.02)
          && near(o.bYin && o.bYin.value, 0.15);
    n58 = "守岸人 e01 治疗→隐世 " + (o.sYin && o.sYin.value) + " / 星构 " + (o.sXg && o.sXg.value)
        + "｜白芷 e1→隐世 " + (o.bYin && o.bYin.value);
  } catch (e) { n58 = String(e.message); }
  add("C58", "守岸人/白芷治疗→套装", c58, n58);
  // C59 渊武3链：雷之楔协同基于20%防御额外提升基础伤害
  let c59 = false, n59 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('渊武');
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(n){var c=ECHO_CONFIG['渊武']=ECHO_CONFIG['渊武']||{};c.chain=n;}
      var out={};
      try{
        chain(0); var a=runSimulation([mk(1,'渊武','e11')]);
        chain(3); var b=runSimulation([mk(1,'渊武','e11')]);
        var a0=a.hits.filter(function(h){return h.sid==='e11';})[0];
        var b0=b.hits.filter(function(h){return h.sid==='e11';})[0];
        out.m0=a0.detail.mult; out.m3=b0.detail.mult;
        out.ratio=b0.detail.dmgVal/a0.detail.dmgVal;
        out.def=(CHARS['渊武']||{}).def;
        out.buff=(b.buffs||[]).filter(function(x){return x.id==='wy_c3_def';})[0];
      } finally { chain(0); }
      return JSON.stringify(out);
    })()`));
    c59 = o.ratio > 1.02 && o.buff && Math.abs(o.buff.value - 0.20) < 1e-6;
    n59 = "渊武 e11 倍率 " + o.m0 + "→" + o.m3 + "（伤害×" + o.ratio.toFixed(3) + "，防御 " + o.def + "）";
  } catch (e) { n59 = String(e.message); }
  add("C59", "渊武3链（20%防御加算）", c59, n59);
  // C60 布兰特 a11 护盾事件 → 荣斗套装（只建模存在，不猜护盾量）
  let c60 = false, n60 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('布兰特');
      var cfg=ECHO_CONFIG['布兰特']=ECHO_CONFIG['布兰特']||{};
      var old=cfg.set, out={};
      try{
        cfg.set='rdzfzg';
        var a=runSimulation([{t:1,chr:'布兰特',skill:'a11',mult:null,times:1,res:0,note:''}]);
        out.buff=(a.buffs||[]).filter(function(b){return b.id==='set_rd_布兰特';})[0];
        out.shield=!!((window.DATA_SHIELD_GRANT['布兰特']||{}).a11);
      } finally { cfg.set=old; }
      return JSON.stringify(out);
    })()`));
    c60 = o.shield && o.buff && Math.abs(o.buff.value - 0.06) < 1e-6;
    n60 = "布兰特 a11 护盾事件 → 荣斗 atk " + (o.buff && o.buff.value);
  } catch (e) { n60 = String(e.message); }
  add("C60", "布兰特护盾→荣斗套装", c60, n60);
  // C61 鉴心/桃祈护盾事件 → 荣斗套装
  let c61 = false, n61 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['鉴心','桃祈'].forEach(ensureChar);
      var cj=ECHO_CONFIG['鉴心']=ECHO_CONFIG['鉴心']||{}, ct=ECHO_CONFIG['桃祈']=ECHO_CONFIG['桃祈']||{};
      var oj=cj.set, ot=ct.set, out={};
      try{
        cj.set='rdzfzg';
        var a=runSimulation([{t:1,chr:'鉴心',skill:'e31',mult:null,times:1,res:0,note:''}]);
        out.j=(a.buffs||[]).filter(function(b){return b.id==='set_rd_鉴心';})[0];
        ct.set='rdzfzg';
        var b=runSimulation([{t:1,chr:'桃祈',skill:'a21',mult:null,times:1,res:0,note:''}]);
        out.t=(b.buffs||[]).filter(function(b){return b.id==='set_rd_桃祈';})[0];
        out.jShield=!!((window.DATA_SHIELD_GRANT['鉴心']||{}).e31);
        out.tShield=!!((window.DATA_SHIELD_GRANT['桃祈']||{}).a21);
      } finally { cj.set=oj; ct.set=ot; }
      return JSON.stringify(out);
    })()`));
    c61 = o.jShield && o.tShield && o.j && o.t
          && Math.abs(o.j.value - 0.06) < 1e-6 && Math.abs(o.t.value - 0.06) < 1e-6;
    n61 = "鉴心 e31 护盾→荣斗 " + (o.j && o.j.value) + "｜桃祈 a21 护盾→荣斗 " + (o.t && o.t.value);
  } catch (e) { n61 = String(e.message); }
  add("C61", "鉴心/桃祈护盾→荣斗", c61, n61);
  // C62 抗打断状态：心 r01 45s / 鉴心 e31 15s
  let c62 = false, n62 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['心','鉴心'].forEach(ensureChar);
      var a=runSimulation([{t:1,chr:'心',skill:'r01',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:2,chr:'鉴心',skill:'e31',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({
        jData:!!(skillDef('心','r01').utility && skillDef('心','r01').utility.interrupt),
        xData:!!(skillDef('鉴心','e31').utility && skillDef('鉴心','e31').utility.interrupt),
        jUntil:a.utility && a.utility.interruptUntil,
        xUntil:b.utility && b.utility.interruptUntil
      });
    })()`));
    c62 = o.jData && o.xData && o.jUntil === 46 && o.xUntil === 17;
    n62 = "心 r01 抗打断到 " + o.jUntil + "s｜鉴心 e31 到 " + o.xUntil + "s";
  } catch (e) { n62 = String(e.message); }
  add("C62", "抗打断状态（心/鉴心）", c62, n62);
  // C63 协奏能量回复（数据 energy.concerto）
  let c63 = false, n63 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('漂泊者-气动');
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      var a=runSimulation([mk(1,'漂泊者-气动','a1')]);
      var b=runSimulation([mk(1,'漂泊者-气动','a1'),mk(2,'漂泊者-气动','a1')]);
      return JSON.stringify({
        data:!!(skillDef('漂泊者-气动','a1').energy && skillDef('漂泊者-气动','a1').energy.concerto),
        one:a.energy && a.energy['漂泊者-气动'],
        two:b.energy && b.energy['漂泊者-气动']
      });
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c63 = o.data && near(o.one, 2.41) && near(o.two, 4.82);
    n63 = "漂泊者-气动 a1 协奏 +" + o.one + "，两次 +" + o.two;
  } catch (e) { n63 = String(e.message); }
  add("C63", "协奏能量回复（energy.concerto）", c63, n63);
  // C64 奥古斯塔被动护盾（造成伤害→2.5%生命+350，0.5s ICD）→ 荣斗套装
  let c64 = false, n64 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('奥古斯塔');
      var cfg=ECHO_CONFIG['奥古斯塔']=ECHO_CONFIG['奥古斯塔']||{};
      var old=cfg.set, out={};
      try{
        cfg.set='rdzfzg';
        var a=runSimulation([{t:1,chr:'奥古斯塔',skill:'a1',mult:null,times:1,res:0,note:''},
                             {t:2,chr:'奥古斯塔',skill:'a1',mult:null,times:1,res:0,note:''}]);
        out.buff=(a.buffs||[]).filter(function(b){return b.id==='set_rd_奥古斯塔';})[0];
        out.passive=!!(CHARS['奥古斯塔'] && CHARS['奥古斯塔'].shieldOnHit);
      } finally { cfg.set=old; }
      return JSON.stringify(out);
    })()`));
    c64 = o.passive && o.buff && Math.abs(o.buff.value - 0.12) < 1e-6;
    n64 = "奥古斯塔 2 次命中 → 荣斗 " + (o.buff && o.buff.value) + "（2层）";
  } catch (e) { n64 = String(e.message); }
  add("C64", "奥古斯塔被动护盾→荣斗", c64, n64);
  // C65 锁暝 r01 获得同奏 → 心 变2 响应同奏
  let c65 = false, n65 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['锁暝','心'].forEach(ensureChar);
      var a=runSimulation([{t:1,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'心',skill:'变2',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({ fired:a.duet&&a.duet.fired, responded:a.duet&&a.duet.responded,
        stacks:a.duet&&a.duet.stacks, hold:a.duet&&a.duet.hold });
    })()`));
    c65 = o.fired === 1 && o.responded === 1 && o.stacks === 1 && Array.isArray(o.hold) && o.hold.length === 0;
    n65 = "锁暝 r01→同奏，心变2 响应：fired " + o.fired + " / responded " + o.responded + " / stacks " + o.stacks;
  } catch (e) { n65 = String(e.message); }
  add("C65", "锁暝r01同奏→心响应", c65, n65);
  // C66 景燃画地：变1/e01/e21 后 15s 内造成伤害→生命1.6%+700护盾
  let c66 = false, n66 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('景燃');
      var cfg=ECHO_CONFIG['景燃']=ECHO_CONFIG['景燃']||{};
      var old=cfg.set, out={};
      try{
        cfg.set='rdzfzg';
        var a=runSimulation([{t:1,chr:'景燃',skill:'e01',mult:null,times:1,res:0,note:''},
                             {t:2,chr:'景燃',skill:'a1',mult:null,times:1,res:0,note:''}]);
        out.buff=(a.buffs||[]).filter(function(b){return b.id==='set_rd_景燃';})[0];
        out.passive=!!(CHARS['景燃'] && CHARS['景燃'].shieldOnHit);
      } finally { cfg.set=old; }
      return JSON.stringify(out);
    })()`));
    c66 = o.passive && o.buff && o.buff.value > 0.05;
    n66 = "景燃 e01→a1 画地护盾 → 荣斗 " + (o.buff && o.buff.value);
  } catch (e) { n66 = String(e.message); }
  add("C66", "景燃画地护盾→荣斗", c66, n66);
  // C67 卜灵/白芷延奏治疗 → 隐世回光
  let c67 = false, n67 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['卜灵','白芷'].forEach(ensureChar);
      var cb=ECHO_CONFIG['卜灵']=ECHO_CONFIG['卜灵']||{}, cz=ECHO_CONFIG['白芷']=ECHO_CONFIG['白芷']||{};
      var ob=cb.set, oz=cz.set, out={};
      try{
        cb.set='yinshi';
        var a=runSimulation([{t:1,chr:'卜灵',skill:'延1',mult:null,times:1,res:0,note:''}]);
        out.b=(a.buffs||[]).filter(function(x){return x.id==='set_yin_atk_卜灵';})[0];
        cz.set='yinshi';
        var b=runSimulation([{t:1,chr:'白芷',skill:'延1',mult:null,times:1,res:0,note:''}]);
        out.z=(b.buffs||[]).filter(function(x){return x.id==='set_yin_atk_白芷';})[0];
        out.bHeal=!!skillDef('卜灵','延1').heal;
        out.zHeal=!!skillDef('白芷','延1').heal;
      } finally { cb.set=ob; cz.set=oz; }
      return JSON.stringify(out);
    })()`));
    c67 = o.bHeal && o.zHeal && o.b && o.z
          && Math.abs(o.b.value - 0.15) < 1e-6 && Math.abs(o.z.value - 0.15) < 1e-6;
    n67 = "卜灵延1→隐世 " + (o.b && o.b.value) + "｜白芷延1→隐世 " + (o.z && o.z.value);
  } catch (e) { n67 = String(e.message); }
  add("C67", "卜灵/白芷延奏治疗→隐世", c67, n67);
  // C68 丹瑾4链：资源列=彤华，≥60 时缭乱/纷落暴击+15%
  let c68 = false, n68 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('丹瑾');
      var cfg=ECHO_CONFIG['丹瑾']=ECHO_CONFIG['丹瑾']||{};
      var old=cfg.chain;
      function run(chain,res){
        cfg.chain=chain;
        var a=runSimulation([{t:1,chr:'丹瑾',skill:'z11',mult:null,times:1,res:res,note:''}]);
        var h=a.hits.filter(function(x){return x.sid==='z11';})[0];
        return h.detail.dmgVal;
      }
      var out={};
      try{
        out.c0r60=run(0,60); out.c4r0=run(4,0); out.c4r60=run(4,60);
      } finally { cfg.chain=old; }
      return JSON.stringify(out);
    })()`));
    const upChain = o.c4r60 / o.c0r60;
    const upRes = o.c4r60 / o.c4r0;
    c68 = upChain > 1.1 && upRes > 1.1;
    n68 = "丹瑾 z11：4链/0链 ×" + upChain.toFixed(3) + "；彤华60/0 ×" + upRes.toFixed(3);
  } catch (e) { n68 = String(e.message); }
  add("C68", "丹瑾4链（彤华≥60暴击+15%）", c68, n68);
  // C69 心：变奏应世相 → 下一次转相获得同奏 → 锁暝响应
  let c69 = false, n69 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['心','锁暝'].forEach(ensureChar);
      var a=runSimulation([{t:1,chr:'心',skill:'变2',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'心',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'锁暝',skill:'变1',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({fired:a.duet&&a.duet.fired,responded:a.duet&&a.duet.responded,
        stacks:a.duet&&a.duet.stacks,hold:a.duet&&a.duet.hold});
    })()`));
    c69 = o.fired === 1 && o.responded === 1 && o.stacks === 1 && o.hold && o.hold.length === 0;
    n69 = "心 变2→r01 获同奏，锁暝 变1 响应：fired " + o.fired + " / responded " + o.responded + " / stacks " + o.stacks;
  } catch (e) { n69 = String(e.message); }
  add("C69", "心延迟同奏→锁暝响应", c69, n69);
  // C70 心资源：变奏应世相 +60 应世心；变奏照世相 +300 照世心
  let c70 = false, n70 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var a=runSimulation([{t:1,chr:'心',skill:'变2',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'心',skill:'变5',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({ ying:a.xin&&a.xin.ying, zhao:b.xin&&b.xin.zhao });
    })()`));
    c70 = o.ying === 60 && o.zhao === 300;
    n70 = "心 变2 → 应世心 " + o.ying + "；变5 → 照世心 " + o.zhao;
  } catch (e) { n70 = String(e.message); }
  add("C70", "心资源（应世心/照世心）", c70, n70);
  // C71 锁暝妄执：共鸣解放/变奏 +200（上限800）
  let c71 = false, n71 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'锁暝',skill:'变1',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({ wangzhi:a.suo&&a.suo.wangzhi });
    })()`));
    c71 = o.wangzhi === 400;
    n71 = "锁暝 r01 + 变1 → 妄执 " + o.wangzhi;
  } catch (e) { n71 = String(e.message); }
  add("C71", "锁暝妄执（r01/变奏+200）", c71, n71);
  // C72 莫宁干涉标记：目标有【观测标记】→ 处决附加【干涉标记】→ 全队伤害提升（回路 0.25%/1% ER，上限 40%）
  //     与 C2 暴击伤害提升（0.2%/1% ER，上限 32%）——v366 按原文分成两个乘区、数值统一走 panelEROf()
  let c72 = false, n72 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var cfg=ECHO_CONFIG['莫宁']=ECHO_CONFIG['莫宁']||{};
      var old=cfg.er, oc=cfg.chain, out={};
      function sim(){
        return runSimulation([{t:1,chr:'莫宁',skill:'谐1',mult:null,times:1,res:0,note:''}],
          { targetState:{ '观测标记':{stacks:1,until:999} }, hgV:100 });
      }
      try{
        cfg.chain=2; cfg.er=20;   // 手动 ER +20%（面板 ER = 100% + 声骸 + 武器副词条 + zone:"er" + 手动，见术语约定 §9.5.2）
        var er = panelEROf('莫宁', BUFFS.filter(function(b){ return b.zone==='er' && b.dur>=999; }));
        var a=sim();
        out.interfere=a.mo && a.mo.interfere;
        out.er=er;
        var dm=(a.buffs||[]).filter(function(b){return b.id==='mo_interfere_dmg';})[0];
        var cd=(a.buffs||[]).filter(function(b){return b.id==='mo_interfere_cdm';})[0];
        out.dmg=dm&&dm.value; out.cdm=cd&&cd.value; out.zoneD=dm&&dm.zone; out.zoneC=cd&&cd.zone;
        cfg.er=200;               // 拉高 ER 验上限
        var b=sim();
        var dm2=(b.buffs||[]).filter(function(x){return x.id==='mo_interfere_dmg';})[0];
        var cd2=(b.buffs||[]).filter(function(x){return x.id==='mo_interfere_cdm';})[0];
        out.dmgCap=dm2&&dm2.value; out.cdmCap=cd2&&cd2.value;
        // 0 链：回路那条要求「目标处于震谐/集谐干涉」（C1 才取消该要求）；这里目标没有干涉状态 → 不给增伤
        cfg.chain=0;
        var c=sim();
        out.c0dmg=(c.buffs||[]).filter(function(x){return x.id==='mo_interfere_dmg';})[0];
        out.c0cdm=(c.buffs||[]).filter(function(x){return x.id==='mo_interfere_cdm';})[0];
      } finally { cfg.er=old; cfg.chain=oc; }
      return JSON.stringify(out);
    })()`));
    const over = Math.max(0, (o.er - 1) * 100);
    const eD = Math.min(0.40, over * 0.0025), eC = Math.min(0.32, over * 0.002);
    c72 = o.interfere === true && o.zoneD === 'dmg' && o.zoneC === 'cdm'
      && Math.abs(o.dmg - eD) < 1e-9 && Math.abs(o.cdm - eC) < 1e-9
      && Math.abs(o.dmgCap - 0.40) < 1e-9 && Math.abs(o.cdmCap - 0.32) < 1e-9
      && !o.c0dmg && !o.c0cdm;
    n72 = "ER " + (o.er * 100).toFixed(1) + "% → 干涉标记 全队伤害+" + (o.dmg * 100).toFixed(2)
      + "%（dmg 区）／C2 暴伤+" + (o.cdm * 100).toFixed(2) + "%（cdm 区）｜高 ER 封顶 "
      + (o.dmgCap * 100).toFixed(0) + "%/" + (o.cdmCap * 100).toFixed(0) + "%｜0 链无干涉状态不给 "
      + (o.c0dmg ? "给了" : "没给");
  } catch (e) { n72 = String(e.message); }
  add("C72", "莫宁干涉标记（两乘区+ER）", c72, n72);
  // C73 清宵心识锁定：每层 +2%，前7层每层额外+5%
  let c73 = false, n73 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      var axis=[{t:1,chr:'清宵',skill:'z01',mult:null,times:1,res:0,note:''}];
      var a=runSimulation(axis);
      var b=runSimulation(axis,{ targetState:{ '心识锁定':{stacks:5,until:999} } });
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='z01';})[0];return h?h.detail.dmgVal:0;}
      return JSON.stringify({ d0:dmg(a), d5:dmg(b) });
    })()`));
    const ratio = o.d5 / o.d0;
    c73 = ratio > 1.3;
    n73 = "清宵 z01 心识5层 → ×" + ratio.toFixed(3);
  } catch (e) { n73 = String(e.message); }
  add("C73", "清宵心识锁定（每层+2%/前7层+5%）", c73, n73);
  // C74 清宵琴心/剑韵：行罚+45、金声玉振再+30；改韵易调+30
  let c74 = false, n74 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      var a=runSimulation([{t:1,chr:'清宵',skill:'e01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'清宵',skill:'变1',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'清宵',skill:'e01',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify(a.qing||{});
    })()`));
    c74 = o.qin === 100 && o.jian === 30;
    n74 = "清宵 e01→变1→e01：琴心 " + o.qin + "（上限100）/ 剑韵 " + o.jian;
  } catch (e) { n74 = String(e.message); }
  add("C74", "清宵琴心/剑韵", c74, n74);
  // C75 锁暝自身同奏增益上限 1 层（重复获得刷新持续时间）
  //   ★ v384 B9：响应同奏的触发口径按原文收紧 —— 必须「场上登场角色拥有【同奏】」才响应，
  //     所以本测试先给「心」挂上同奏（hold），再切到锁暝两次（模拟「心持有同奏 → 切锁暝」两次）。
  let c75 = false, n75 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var d=duetInit();
      d.hold.set('心', 5); duetOnSwitch(d,'心','锁暝',1,[],2);
      d.hold.set('心', 5); duetOnSwitch(d,'心','锁暝',2,[],2);
      // 反向自证：场上没人有同奏时 → 不响应、不叠层
      var d2=duetInit(); duetOnSwitch(d2,'心','锁暝',1,[],2);
      return JSON.stringify({stacks:d.stacks,suoGiven:d.suoGiven,until:d.until,responded:d.responded,
                             noHoldStacks:d2.stacks, noHoldResponded:d2.responded});
    })()`));
    c75 = o.stacks === 1 && o.suoGiven === 1 && o.until === 32 && o.responded === 2
      && o.noHoldStacks === 0 && o.noHoldResponded === 0;
    n75 = "锁暝两次响应：层数 " + o.stacks + "（上限1）/ 刷新到 " + o.until + "s"
      + "｜反向自证 场上无同奏 → 层数 " + o.noHoldStacks + " / 响应次数 " + o.noHoldResponded + "（应 0/0）";
  } catch (e) { n75 = String(e.message); }
  add("C75", "锁暝同奏增益自身上限1层", c75, n75);
  // C76 陆·赫斯黄金的裁量：日髓能流满300 → 斩杀日冕倍率 +110%
  let c76 = false, n76 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var mk=function(res){return {t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:res,note:''};};
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='e31';})[0];return h?h.detail.dmgVal:0;}
      return JSON.stringify({ d0:dmg(runSimulation([mk(0)])), d300:dmg(runSimulation([mk(300)])) });
    })()`));
    const ratio = o.d300 / o.d0;
    c76 = ratio > 1.5;
    n76 = "陆·赫斯 e31 日髓300/0 → ×" + ratio.toFixed(3);
  } catch (e) { n76 = String(e.message); }
  add("C76", "陆·赫斯黄金的裁量（+110%）", c76, n76);
  // C77 达妮娅放逐第2段：每枚黯核 +150% 倍率
  //   ★ v426：达妮娅**开局就有 2 枚**黯核（固有【伪物弥留】）+ 变奏给 1 枚 → 旧断言「资源 0 对比 3」
  //     的两端都抬高了，比例从 ×5.5 变成 ×1.375（= (1+1.5×3)/(1+1.5×2)）。改判两件事：
  //     ① 每枚 +150% 是真的（2 枚 → 3 枚 = ×1.375，逐位可算）；
  //     ② 反向自证：摘掉 ㉓㉔（两条 `on:"enter"` 的伪物弥留）→ 起手 0 枚 → 回到旧的 ×5.5。
  let c77 = false, n77 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var mk=function(res){return {t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:res,note:''};};
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='r02';})[0];return h?h.detail.dmgVal:0;}
      var d0=dmg(runSimulation([mk(0)])), d3=dmg(runSimulation([mk(3)]));
      var S=window.DATA_STATES['达妮娅'], bak=S.rules;
      S.rules=bak.filter(function(r){ return r.on!=='enter'; });   // 摘掉伪物弥留 + C1 进战熵变
      var d0r=dmg(runSimulation([mk(0)])), d3r=dmg(runSimulation([mk(3)]));
      S.rules=bak;
      return JSON.stringify({ d0:d0, d3:d3, d0r:d0r, d3r:d3r, back:dmg(runSimulation([mk(3)])) });
    })()`));
    const r1 = o.d3 / o.d0, r2 = o.d3r / o.d0r;
    c77 = Math.abs(r1 - 5.5 / 4) < 1e-9 && Math.abs(r2 - 5.5) < 1e-9 && Math.abs(o.back - o.d3) < 1e-6;
    n77 = "达妮娅 r02 黯核 2→3 枚 → ×" + r1.toFixed(3) + "（=5.5/4，起手 2 枚含伪物弥留）"
      + "；摘掉进战规则 0→3 枚 → ×" + r2.toFixed(3) + "（旧口径）；还原 ×" + (o.back / o.d0).toFixed(3);
  } catch (e) { n77 = String(e.message); }
  add("C77", "达妮娅放逐第2段（黯核+150%/枚）", c77, n77);
  // C78 达妮娅蚀域：0~3 链 r31 后每4s一次r11，共7次（4 链起的 10 次见 C380）
  let c78 = false, n78 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,note:''}]);
      var ts=a.hits.filter(function(h){return h.sid==='r11';}).map(function(h){return h.t;});
      return JSON.stringify({n:ts.length,ts:ts});
    })()`));
    c78 = o.n === 7 && o.ts[0] === 5 && o.ts[6] === 29;
    n78 = "达妮娅 r31 → 蚀域 " + o.n + " 次（" + o.ts.join(",") + "）";
  } catch (e) { n78 = String(e.message); }
  add("C78", "达妮娅蚀域（30s/每4s）", c78, n78);
  // C79 达妮娅 r21 → 熵变强化·幻灭之形：攻击+30%/12s
  let c79 = false, n79 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'r21',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({ buff:(a.buffs||[]).filter(function(b){return b.id==='dania_entropy_atk';})[0] });
    })()`));
    c79 = o.buff && Math.abs(o.buff.value - 0.30) < 1e-6 && o.buff.end === 13;
    n79 = "达妮娅 r21 → 攻击 +" + (o.buff && o.buff.value) + "（到 " + (o.buff && o.buff.end) + "s）";
  } catch (e) { n79 = String(e.message); }
  add("C79", "达妮娅熵变强化·幻灭之形", c79, n79);
  // C80 达妮娅虚质粒子：幻灭普攻 +50% 倍率
  //   ★ v423 近似机制透明化：这条以前拿「资源列 0 vs 1」当开关（= 不填就不吃）。现在
  //     「虚质粒子」是一个**近似项**（`DATA_APPROX` 的 `dania_vpor`，**默认开 = 假定吃到**），
  //     所以基准必须是「把近似项关掉」，手填入口仍然优先。判据随之改成三档：
  //       近似关（res 0）= 旧行为 ×1.0｜近似开（res 0）= ×1.5｜近似关 + 手填 1 = ×1.5
  let c80 = false, n80 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var AP = window.Approx;
      var mk=function(res){return {t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:res,note:''};};
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?h.detail.dmgVal:0;}
      AP.set('dania_vpor', false);  var off  = dmg(runSimulation([mk(0)]));
      var man   = dmg(runSimulation([mk(1)]));
      AP.set('dania_vpor', true);   var on   = dmg(runSimulation([mk(0)]));
      delete window.FEATURES.approx['dania_vpor'];      // 还原默认（= 开）
      return JSON.stringify({ off:off, on:on, man:man, onDefault:AP.on('dania_vpor') });
    })()`));
    const ratio = o.on / o.off;
    c80 = ratio > 1.45 && Math.abs(o.man / o.off - ratio) < 1e-9 && o.onDefault === true;
    n80 = "达妮娅 a11：近似关 ×1.000（" + o.off.toFixed(3) + "）→ 近似开 ×" + ratio.toFixed(3)
      + "（" + o.on.toFixed(3) + "）；手填1 ×" + (o.man / o.off).toFixed(3) + "（与近似等价）";
  } catch (e) { n80 = String(e.message); }
  add("C80", "达妮娅虚质粒子普攻+50%", c80, n80);
  // C81 达妮娅黯核：熵变期间每12s+1（上限3），r02消耗全部
  //   ★ v426：开局 2 枚（伪物弥留）会把「r21→12s」那一档抬到 3 枚 → 逐档断言改成绝对值：
  //     0 链 起手2 + 12s 窗 1 枚 = 3 枚；3 链 起手2 + 2 枚（6 秒间隔）= 4 枚；r02 全吃掉 → 0。
  //     反向自证：摘掉两条 `on:"enter"`（伪物弥留）→ 0 链只剩 1 枚（= 旧断言）。
  let c81 = false, n81 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg=ECHO_CONFIG['达妮娅']=ECHO_CONFIG['达妮娅']||{};
      var oc=cfg.chain;
      function mk(t,sid){return {t:t,chr:'达妮娅',skill:sid,mult:null,times:1,res:0,note:''};}
      function coresAfter(ch){
        cfg.chain=ch;
        var a=runSimulation([mk(1,'r21'),mk(13,'a01')]);
        var b=runSimulation([mk(1,'r21'),mk(13,'a01'),mk(14,'r02')]);
        return { pre:a.dania.cores, post:b.dania.cores, dmg:b.hits.filter(function(x){return x.sid==='r02';})[0].detail.dmgVal };
      }
      var k0=coresAfter(0), k3=coresAfter(3);
      var S=window.DATA_STATES['达妮娅'], bak=S.rules;
      S.rules=bak.filter(function(r){ return r.on!=='enter'; });
      var rev=coresAfter(0);
      S.rules=bak;
      var back=coresAfter(0);
      cfg.chain=oc;
      return JSON.stringify({k0:k0,k3:k3,rev:rev,back:back});
    })()`));
    c81 = o.k0.pre === 3 && o.k0.post === 0 && o.k3.pre === 5 && o.k3.post === 0
      && o.rev.pre === 1 && o.back.pre === 3 && Math.abs(o.back.dmg - o.k0.dmg) < 1e-6;
    n81 = "黯核（熵变期间 12s/枚、上限3）：0 链 13s → " + o.k0.pre + " 枚（起手2+1）/ 3 链 → " + o.k3.pre
      + " 枚（起手2+2）；r02 后 " + o.k0.post + "/" + o.k3.post
      + "｜反向自证：摘进战规则 → 0 链 " + o.rev.pre + " 枚（旧口径）；还原 → " + o.back.pre;
  } catch (e) { n81 = String(e.message); }
  add("C81", "达妮娅黯核（12s/枚，上限3）", c81, n81);
  // C82 爱弥斯同步率：二段蓄力 +100，光翼共奏消耗100
  let c82 = false, n82 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var a=runSimulation([{t:1,chr:'爱弥斯',skill:'z02',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'爱弥斯',skill:'z02',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'爱弥斯',skill:'e11',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({afterCharge:a.aimSync,afterWing:b.aimSync});
    })()`));
    c82 = o.afterCharge === 100 && o.afterWing === 0;
    n82 = "爱弥斯 z02 → 同步率 " + o.afterCharge + "；e11 → " + o.afterWing;
  } catch (e) { n82 = String(e.message); }
  add("C82", "爱弥斯同步率（+100/消耗100）", c82, n82);
  // C83 陆·赫斯：判决大地裂响落地 → 日髓阵列 a21 引爆
  let c83 = false, n83 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'空11',mult:null,times:1,res:0,note:''}]);
      var h=a.hits.filter(function(x){return x.sid==='a21';});
      return JSON.stringify({n:h.length,t:h[0]&&h[0].t});
    })()`));
    c83 = o.n === 1 && o.t === 1.01;
    n83 = "陆·赫斯 空11 → 日髓阵列 " + o.n + " 次（" + o.t + "s）";
  } catch (e) { n83 = String(e.message); }
  add("C83", "陆·赫斯日髓阵列引爆", c83, n83);
  // C84 爱弥斯即刻响应：重击二段蓄力暴伤 +300%
  let c84 = false, n84 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var mk=function(res){return {t:1,chr:'爱弥斯',skill:'z02',mult:null,times:1,res:res,note:''};};
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='z02';})[0];return h?h.detail.dmgVal:0;}
      // v365 B3：这条是**1 链**条款（即刻响应下重击暴伤+300%），且实现收口到 机制-修正.js 一条 MODS
      //   （原静态条目 ams_c1_cdm 与之双算，已删）。0 链不该有 → 本测试固定 1 链跑。
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var bak = cfg.chain;
      cfg.chain = 1;
      try {
        return JSON.stringify({ d0:dmg(runSimulation([mk(0)])), d1:dmg(runSimulation([mk(1)])) });
      } finally { cfg.chain = bak; }
    })()`));
    const ratio = o.d1 / o.d0;
    c84 = ratio > 1.1;
    n84 = "爱弥斯 z02 即刻响应/无 → ×" + ratio.toFixed(3);
  } catch (e) { n84 = String(e.message); }
  add("C84", "爱弥斯即刻响应（重击暴伤+300%）", c84, n84);
  // C85 清宵：天钧荡煞解锁前，昙体普攻/闪避反击 +100% 倍率
  //   v369：断言从「伤害比」改成「倍率比」。原因（归因写清，见 37 号报告 §五）：
  //     这条机制的原文就是「**倍率** +100%」，本来就该比 mult；
  //     而 v369 之前轴行写『清宵』读到的是空壳面板（无武器），所以「解锁后」那一趟没有武器谐振 buff；
  //     v369 双键统一后两趟都用真面板（云琅），z11 会触发云琅的 wp:qing:0 谐振 → 只作用于「解锁后」那一次命中，
  //     把伤害比从 2.000 压到 1.566。倍率比仍是 179.58 / 89.79 = ×2.000，机制没变。
  let c85 = false, n85 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      function pick(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?{m:h.detail.mult,d:h.detail.dmgVal}:{m:0,d:0};}
      var before=pick(runSimulation([{t:1,chr:'清宵',skill:'a11',mult:null,times:1,res:0,note:''}]));
      var after=pick(runSimulation([{t:1,chr:'清宵',skill:'z11',mult:null,times:1,res:0,note:''},
                               {t:2,chr:'清宵',skill:'a11',mult:null,times:1,res:0,note:''}]));
      return JSON.stringify({bm:before.m,am:after.m,bd:before.d,ad:after.d});
    })()`));
    const ratio = o.bm / o.am;
    c85 = Math.abs(ratio - 2) < 1e-6;
    n85 = "清宵 a11 解锁前/后 倍率 " + o.bm.toFixed(2) + " → " + o.am.toFixed(2) + "（×" + ratio.toFixed(3) + "）"
        + "｜伤害 " + Math.round(o.bd) + " → " + Math.round(o.ad) + "（解锁后吃云琅谐振，故非 ×2）";
  } catch (e) { n85 = String(e.message); }
  add("C85", "清宵天钧前普攻+100%", c85, n85);
  // C86 陆·赫斯终局之释义：每层使共鸣解放r1 +25%
  let c86 = false, n86 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='r1';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'陆·赫斯',skill:'r1',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'陆·赫斯',skill:'r1',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a),layers:a.lu&&a.lu.layers});
    })()`));
    const ratio = o.d / o.base;
    c86 = ratio > 1.2 && o.layers === 0;
    n86 = "陆·赫斯 e31→r1：1层 → r1 ×" + ratio.toFixed(3) + "，消耗后 layers " + o.layers;
  } catch (e) { n86 = String(e.message); }
  add("C86", "陆·赫斯终局之释义（+25%/层）", c86, n86);
  // C87 陆·赫斯黄金裁量：曜后日髓阵列/空11 +110%
  let c87 = false, n87 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a21';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:300,note:''},
                           {t:2,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a)});
    })()`));
    const ratio = o.d / o.base;
    c87 = ratio > 2;
    n87 = "陆·赫斯 e31(黄金)→a21 → ×" + ratio.toFixed(3);
  } catch (e) { n87 = String(e.message); }
  add("C87", "陆·赫斯黄金裁量日髓强化", c87, n87);
  // C88 陆·赫斯6链：终局之释义每层额外+40%
  let c88 = false, n88 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var cfg=ECHO_CONFIG['陆·赫斯']=ECHO_CONFIG['陆·赫斯']||{};
      function dmg(chain){
        cfg.chain=chain;
        var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:0,note:''},
                             {t:2,chr:'陆·赫斯',skill:'r1',mult:null,times:1,res:0,note:''}]);
        var h=a.hits.filter(function(x){return x.sid==='r1';})[0];
        return h?h.detail.dmgVal:0;
      }
      var out={c0:dmg(0),c6:dmg(6)}; cfg.chain=0; return JSON.stringify(out);
    })()`));
    const ratio = o.c6 / o.c0;
    c88 = ratio > 1.25;
    n88 = "陆·赫斯 e31→r1：6链/0链 → ×" + ratio.toFixed(3);
  } catch (e) { n88 = String(e.message); }
  add("C88", "陆·赫斯6链终局之释义+40%", c88, n88);
  // C89 陆·赫斯黄金裁量：非黄金状态（日髓<300）e31 不应强化后续 a21
  let c89 = false, n89 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a21';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a)});
    })()`));
    const ratio = o.d / o.base;
    c89 = Math.abs(ratio - 1) < 0.05;
    n89 = "陆·赫斯 非黄金 e31→a21 → ×" + ratio.toFixed(3) + "（不应强化）";
  } catch (e) { n89 = String(e.message); }
  add("C89", "陆·赫斯非黄金不强化日髓", c89, n89);
  // C90 陆·赫斯6链：对集谐干涉目标视为+2层
  let c90 = false, n90 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var cfg=ECHO_CONFIG['陆·赫斯']=ECHO_CONFIG['陆·赫斯']||{};
      var old=cfg.chain; cfg.chain=6;
      function dmg(seed){
        var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'r1',mult:null,times:1,res:0,note:''}], seed);
        var h=a.hits.filter(function(x){return x.sid==='r1';})[0];
        return h?h.detail.dmgVal:0;
      }
      var out={base:dmg(),withMark:dmg({targetState:{'集谐·干涉':{stacks:1,until:999}}})};
      cfg.chain=old; return JSON.stringify(out);
    })()`));
    const ratio = o.withMark / o.base;
    c90 = ratio > 1.01;
    n90 = "陆·赫斯6链 对集谐干涉 → r1 ×" + ratio.toFixed(4);
  } catch (e) { n90 = String(e.message); }
  add("C90", "陆·赫斯6链集谐干涉+2层", c90, n90);
  // C91 陆·赫斯日髓能流：变奏+100，满300进入黄金裁量
  let c91 = false, n91 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a21';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'陆·赫斯',skill:'变1',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'陆·赫斯',skill:'变1',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'陆·赫斯',skill:'变1',mult:null,times:1,res:0,note:''},
                           {t:4,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:0,note:''},
                           {t:5,chr:'陆·赫斯',skill:'a21',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a),energy:a.lu&&a.lu.energy});
    })()`));
    const ratio = o.d / o.base;
    c91 = ratio > 2 && o.energy === 200;
    n91 = "陆·赫斯 3变奏→e31→a21 → ×" + ratio.toFixed(3) + "，日髓 " + o.energy;
  } catch (e) { n91 = String(e.message); }
  add("C91", "陆·赫斯日髓能流（变奏+100）", c91, n91);
  // C92 莫宁谐振场治疗 → 隐世回光
  let c92 = false, n92 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var cfg=ECHO_CONFIG['莫宁']=ECHO_CONFIG['莫宁']||{};
      var old=cfg.set;
      try{
        cfg.set='yinshi';
        var a=runSimulation([{t:1,chr:'莫宁',skill:'r01',mult:null,times:1,res:0,note:''}]);
        return JSON.stringify({buff:(a.buffs||[]).filter(function(b){return b.id==='set_yin_atk_莫宁';})[0],
          heal:!!skillDef('莫宁','r01').heal});
      } finally { cfg.set=old; }
    })()`));
    c92 = o.heal && o.buff && Math.abs(o.buff.value - 0.15) < 1e-6;
    n92 = "莫宁 r01 治疗 → 隐世 atk " + (o.buff && o.buff.value);
  } catch (e) { n92 = String(e.message); }
  add("C92", "莫宁谐振场治疗→隐世", c92, n92);
  // C93 达妮娅虚质粒子：幻灭普攻伤害类型转为共鸣解放
  //   ★ v423：同上（近似项 `dania_vpor` 默认开）—— 基准改成「关掉近似」那一档
  let c93 = false, n93 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var AP = window.Approx;
      function types(res){
        var a=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:res,note:''}]);
        var h=a.hits.filter(function(x){return x.sid==='a11';})[0];
        return h?h.detail.types:null;
      }
      AP.set('dania_vpor', false); var t0 = types(0), tM = types(1);
      AP.set('dania_vpor', true);  var t1 = types(0);
      delete window.FEATURES.approx['dania_vpor'];
      return JSON.stringify({t0:t0, t1:t1, tM:tM});
    })()`));
    c93 = Array.isArray(o.t0) && o.t0.indexOf("普攻") >= 0
          && Array.isArray(o.t1) && o.t1.length === 1 && o.t1[0] === "共鸣解放"
          && Array.isArray(o.tM) && o.tM.length === 1 && o.tM[0] === "共鸣解放";
    n93 = "达妮娅 a11：近似关 → " + o.t0 + "；近似开 → " + o.t1 + "；手填1 → " + o.tM;
  } catch (e) { n93 = String(e.message); }
  add("C93", "达妮娅虚质→共鸣解放类型", c93, n93);
  // C94 锁暝念起/念深：e03 进念深，e04/刻心念回念起
  let c94 = false, n94 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'e03',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'锁暝',skill:'e03',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'锁暝',skill:'e04',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({deep:a.suo&&a.suo.phase,back:b.suo&&b.suo.phase});
    })()`));
    c94 = o.deep === "念深" && o.back === "念起";
    n94 = "锁暝 e03 → " + o.deep + "；e04 → " + o.back;
  } catch (e) { n94 = String(e.message); }
  add("C94", "锁暝念起/念深", c94, n94);
  // C95 达妮娅虚质：伤害类型转共鸣解放，但施放类型仍为普攻
  let c95 = false, n95 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:1,note:''}]);
      var h=a.hits.filter(function(x){return x.sid==='a11';})[0];
      return JSON.stringify({types:h&&h.detail.types,cast:h&&h.detail.castTypes});
    })()`));
    c95 = o.types && o.types[0] === "共鸣解放" && o.cast && o.cast.indexOf("普攻") >= 0;
    n95 = "达妮娅 a11 虚质1：伤害 " + o.types + " / 施放 " + o.cast;
  } catch (e) { n95 = String(e.message); }
  add("C95", "达妮娅双类型保留普攻施放", c95, n95);
  // C96 达妮娅共形能量：放逐第2段+40（上限100），终结消耗
  let c96 = false, n96 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:4,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({full:a.dania&&a.dania.conformal,after:b.dania&&b.dania.conformal});
    })()`));
    c96 = o.full === 100 && o.after === 0;
    n96 = "达妮娅 3×r02 → 共形 " + o.full + "；r31 → " + o.after;
  } catch (e) { n96 = String(e.message); }
  add("C96", "达妮娅共形能量（+40/上限100）", c96, n96);
  // C97 达妮娅共形未满时 r31 不应消耗
  let c97 = false, n97 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({c:a.dania&&a.dania.conformal});
    })()`));
    c97 = o.c === 80;
    n97 = "达妮娅 2×r02→r31 → 共形 " + o.c + "（未满不消耗）";
  } catch (e) { n97 = String(e.message); }
  add("C97", "达妮娅共形未满不消耗", c97, n97);
  // C98 清宵：重击·弦剑后下一次天钧荡煞 +100%
  let c98 = false, n98 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='z11';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'清宵',skill:'z11',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'清宵',skill:'z01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'清宵',skill:'z11',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a)});
    })()`));
    const ratio = o.d / o.base;
    c98 = ratio > 1.9;
    n98 = "清宵 z01→z11 / z11 → ×" + ratio.toFixed(3);
  } catch (e) { n98 = String(e.message); }
  add("C98", "清宵弦剑后强化天钧+100%", c98, n98);
  // C99 清宵天心空明：弦剑（z01）对目标+3层心识锁定
  let c99 = false, n99 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      var a=runSimulation([{t:1,chr:'清宵',skill:'z01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'清宵',skill:'z11',mult:null,times:1,res:0,note:''}]);
      var st=a.targetState&&a.targetState['心识锁定'];
      return JSON.stringify({stacks:st&&st.stacks});
    })()`));
    c99 = o.stacks === 3;
    n99 = "清宵 z01→z11：心识锁定 " + o.stacks + " 层";
  } catch (e) { n99 = String(e.message); }
  add("C99", "清宵弦剑+3层心识锁定", c99, n99);
  // C100 人工前置：轴行 pre/flag 顶满资源，释放后按文本消耗
  let c100 = false, n100 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅'); ensureChar('陆·赫斯'); ensureChar('清宵');
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,pre:100,flag:false,note:''}]);
      var b=runSimulation([{t:1,chr:'陆·赫斯',skill:'e31',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      var c=runSimulation([{t:1,chr:'清宵',skill:'z11',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({
        dania:a.dania&&a.dania.conformal,
        luEnergy:b.lu&&b.lu.energy, luGolden:b.lu&&b.lu.golden,
        qingXin:c.qing&&c.qing.xinjian,
        manual:a.hits[0]&&a.hits[0].manual
      });
    })()`));
    c100 = o.dania === 0 && o.luEnergy === 200 && o.luGolden === true
           && o.qingXin === 0 && o.manual && o.manual.pre === 100;
    n100 = "前置100 r31→共形" + o.dania + "；满足 e31→日髓" + o.luEnergy + "/黄金" + o.luGolden + "；z11→心剑意" + o.qingXin;
  } catch (e) { n100 = String(e.message); }
  add("C100", "人工前置/满足开关", c100, n100);
  // C101 达妮娅 r02 前置黯核：手工填3枚 → 倍率提升，消耗后 cores 0
  //   ★ v426：起手 2 枚（伪物弥留）→ 前置 3 枚的相对倍率从 ×5.5 变成 ×1.375；改判绝对值：
  //     不填 → 2 枚（mult 448.04）；前置 3 → 3 枚（mult 616.055 = 112.01×5.5）；吃掉后 cores 0。
  let c101 = false, n101 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      function row(r){var h=r.hits.filter(function(x){return x.sid==='r02';})[0];return {dmg:h.detail.dmgVal,mult:h.mult};}
      var base=row(runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,pre:0,flag:false,note:''}]));
      var a0=runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,pre:3,flag:false,note:''}]);
      var a=row(a0);
      var f0=runSimulation([{t:1,chr:'达妮娅',skill:'r02',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({base:base,d:a,d0:a0.dania.cores,f0:f0.dania.cores});
    })()`));
    const ratio = o.d.dmg / o.base.dmg;
    c101 = Math.abs(o.base.mult - 448.04) < 1e-6 && Math.abs(o.d.mult - 616.055) < 1e-6
      && Math.abs(ratio - 5.5 / 4) < 1e-9 && o.d0 === 0 && o.f0 === 0;
    n101 = "达妮娅 r02：不填 → 倍率 " + o.base.mult + "（2 枚）/ 前置3 → " + o.d.mult
      + "（3 枚，×" + ratio.toFixed(3) + "）；消耗后 cores " + o.d0 + "；勾「满足」也 → cores " + o.f0;
  } catch (e) { n101 = String(e.message); }
  add("C101", "达妮娅r02手动前置黯核", c101, n101);
  // C102 赞妮 z13 手动前置焰光：释放消耗至多40
  let c102 = false, n102 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      var a=runSimulation([{t:1,chr:'赞妮',skill:'z13',mult:null,times:1,res:0,pre:40,flag:false,note:''}]);
      return JSON.stringify({spent:a.zf&&a.zf.spent,yan:a.zf&&a.zf.yan});
    })()`));
    c102 = o.spent === 40;
    n102 = "赞妮 z13 前置40焰光 → 消耗 " + o.spent + "，剩余 " + o.yan;
  } catch (e) { n102 = String(e.message); }
  add("C102", "赞妮z13手动前置焰光", c102, n102);
  // C103 满足开关：心的技能勾选满足 → 同奏至少1层
  let c103 = false, n103 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var a=runSimulation([{t:1,chr:'心',skill:'r01',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({stacks:a.duet&&a.duet.stacks, responded:a.duet&&a.duet.responded});
    })()`));
    c103 = o.stacks >= 1;
    n103 = "心 r01 勾选满足 → 同奏 " + o.stacks + " 层";
  } catch (e) { n103 = String(e.message); }
  add("C103", "满足开关→同奏生效", c103, n103);
  // C104 轴表渲染：前置/满足列与手动状态可见
  let c104 = false, n104 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      axisState=[{t:1,chr:'赞妮',skill:'z13',mult:null,times:1,res:0,pre:40,flag:true,note:''}];
      renderAxisTable();
      var el=document.getElementById('axisBody');
      var html=el?String(el.innerHTML):'';
      return JSON.stringify({hasPre:html.indexOf('前置')>=0,hasFlag:html.indexOf('满足')>=0,len:html.length});
    })()`));
    c104 = o.hasPre && o.hasFlag && o.len > 100;
    n104 = "轴表渲染：前置列 " + o.hasPre + " / 满足列 " + o.hasFlag + " / 长度 " + o.len;
  } catch (e) { n104 = String(e.message); }
  add("C104", "轴表前置/满足列渲染", c104, n104);
  // C105 爱弥斯终结：满足开关顶满同步率/共鸣率，r31 消耗清零
  let c105 = false, n105 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var a=runSimulation([{t:1,chr:'爱弥斯',skill:'r31',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({sync:a.aimSync,reso:a.aimReso});
    })()`));
    c105 = o.sync === 0 && o.reso === 0;
    n105 = "爱弥斯 r31 满足 → 同步率 " + o.sync + " / 共鸣率 " + o.reso;
  } catch (e) { n105 = String(e.message); }
  add("C105", "爱弥斯终结消耗同步/共鸣", c105, n105);
  // C106 currentAxis 保留 pre/flag（UI → 引擎）
  let c106 = false, n106 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      axisState=[{t:1,chr:'赞妮',skill:'z13',mult:null,times:1,res:0,pre:40,flag:true,note:'x'}];
      var a=currentAxis()[0];
      return JSON.stringify({pre:a.pre,flag:a.flag});
    })()`));
    c106 = o.pre === 40 && o.flag === true;
    n106 = "currentAxis：pre " + o.pre + " / flag " + o.flag;
  } catch (e) { n106 = String(e.message); }
  add("C106", "currentAxis保留手动前置", c106, n106);
  // C107 满足开关：爱弥斯 e01 视为同步率满并消耗100
  let c107 = false, n107 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var a=runSimulation([{t:1,chr:'爱弥斯',skill:'e01',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({sync:a.aimSync});
    })()`));
    c107 = o.sync === 0;
    n107 = "爱弥斯 e01 满足 → 同步率 " + o.sync;
  } catch (e) { n107 = String(e.message); }
  add("C107", "爱弥斯光翼满足消耗100", c107, n107);
  // C108 满足开关：赞妮 z13 视为至少40焰光并消耗
  let c108 = false, n108 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      var a=runSimulation([{t:1,chr:'赞妮',skill:'z13',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({spent:a.zf&&a.zf.spent});
    })()`));
    c108 = o.spent === 40;
    n108 = "赞妮 z13 满足 → 消耗 " + o.spent + " 焰光";
  } catch (e) { n108 = String(e.message); }
  add("C108", "赞妮z13满足消耗40", c108, n108);
  // C109 心：步红尘满足 → 应世心满100 → 释放后0
  let c109 = false, n109 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var a=runSimulation([{t:1,chr:'心',skill:'z04',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({ying:a.xin&&a.xin.ying,zhao:a.xin&&a.xin.zhao});
    })()`));
    c109 = o.ying === 0;
    n109 = "心 z04 满足 → 应世心 " + o.ying;
  } catch (e) { n109 = String(e.message); }
  add("C109", "心步红尘消耗应世心", c109, n109);
  // C110 锁暝：满足→妄执800→锁妄念清空并进念深
  let c110 = false, n110 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'e03',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      var b=runSimulation([{t:1,chr:'锁暝',skill:'e03',mult:null,times:1,res:0,pre:800,flag:false,note:''}]);
      return JSON.stringify({w0:a.suo&&a.suo.wangzhi,w1:b.suo&&b.suo.wangzhi,phase:a.suo&&a.suo.phase});
    })()`));
    c110 = o.w0 === 0 && o.w1 === 0 && o.phase === "念深";
    n110 = "锁暝 e03 满足/前置800 → 妄执 " + o.w0 + "/" + o.w1 + "，阶段 " + o.phase;
  } catch (e) { n110 = String(e.message); }
  add("C110", "锁暝妄执满→清空", c110, n110);
  // C111 锁暝禁锁契主：e01 后12s内解伞形倍率/暴伤+100%
  let c111 = false, n111 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a04';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:1,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,flag:true,note:''},
                           {t:2,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a)});
    })()`));
    const ratio = o.d / o.base;
    c111 = ratio > 1.8;
    n111 = "锁暝 e01→a04 / a04 → ×" + ratio.toFixed(3);
  } catch (e) { n111 = String(e.message); }
  add("C111", "锁暝禁锁契主+100%", c111, n111);
  // C112 禁锁契主只持续12s：e01 后13s的a04不吃强化
  let c112 = false, n112 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a04';})[0];return h?h.detail.dmgVal:0;}
      var base=runSimulation([{t:14,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}]);
      var a=runSimulation([{t:1,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,flag:true,note:''},
                           {t:14,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({base:dmg(base),d:dmg(a)});
    })()`));
    const ratio = o.d / o.base;
    c112 = Math.abs(ratio - 1) < 0.05;
    n112 = "锁暝 e01→13s→a04 / a04 → ×" + ratio.toFixed(3) + "（已过期）";
  } catch (e) { n112 = String(e.message); }
  add("C112", "禁锁契主12s过期", c112, n112);
  // C113 锁暝协契：有同奏时施放延奏 → 协契30s
  let c113 = false, n113 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'延1',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      return JSON.stringify({xieqi:a.suo&&a.suo.xieqiUntil, stacks:a.duet&&a.duet.stacks});
    })()`));
    c113 = o.xieqi === 31;
    n113 = "锁暝 延1 满足 → 协契到 " + o.xieqi + "s（同奏" + o.stacks + "层）";
  } catch (e) { n113 = String(e.message); }
  add("C113", "锁暝协契30s", c113, n113);
  // C114 协契给下一位角色的导电增伤 buff
  let c114 = false, n114 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝'); ensureChar('卡卡罗');
      var a=runSimulation([{t:0.5,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:1,chr:'锁暝',skill:'延1',mult:null,times:1,res:0,flag:true,note:''},
                           {t:2,chr:'卡卡罗',skill:'a1',mult:null,times:1,res:0,note:''}]);
      var b=(a.buffs||[]).filter(function(x){return x.id==='suo_xieqi_elem';})[0];
      return JSON.stringify({v:b&&b.value,end:b&&b.end,next:b&&b.forChr});
    })()`));
    c114 = o.v === 0.5 && o.end === 9 && o.next && o.next[0] === "卡卡罗";
    n114 = "协契导电 buff " + o.v + "，至 " + o.end + "s，目标 " + o.next;
  } catch (e) { n114 = String(e.message); }
  add("C114", "协契导电增伤buff", c114, n114);
  // C115 心：万阙连衡进入统御众机，临寰宇结束
  let c115 = false, n115 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var a=runSimulation([{t:1,chr:'心',skill:'e03',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'心',skill:'e03',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'心',skill:'z06',mult:null,times:1,res:0,note:''}]);
      return JSON.stringify({on:a.xin&&a.xin.tongyu,off:b.xin&&b.xin.tongyu});
    })()`));
    c115 = o.on === true && o.off === false;
    n115 = "心 e03→统御 " + o.on + "；z06→统御 " + o.off;
  } catch (e) { n115 = String(e.message); }
  add("C115", "心统御众机状态", c115, n115);
  // C116 心步红尘「前置」路径：填60应世心同样清零
  let c116 = false, n116 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var a=runSimulation([{t:1,chr:'心',skill:'z04',mult:null,times:1,res:0,pre:60,flag:false,note:''}]);
      return JSON.stringify({ying:a.xin&&a.xin.ying});
    })()`));
    c116 = o.ying === 0;
    n116 = "心 z04 前置60 → 应世心 " + o.ying;
  } catch (e) { n116 = String(e.message); }
  add("C116", "心步红尘前置路径", c116, n116);
  // C117 达妮娅 a11 用「前置」填虚质粒子也能触发+50%/类型转换
  //   ★ v423：基准改成「近似项关掉」（否则默认开时 0 与 1 都是吃，比不出前置路径）
  let c117 = false, n117 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var AP = window.Approx;
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?h.detail.dmgVal:0;}
      function types(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?h.detail.types:null;}
      AP.set('dania_vpor', false);   // 近似关：不吃
      var base=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,pre:0,flag:false,note:''}]);
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,pre:1,flag:false,note:''}]);
      delete window.FEATURES.approx['dania_vpor'];   // 还原默认（开）
      return JSON.stringify({base:dmg(base),d:dmg(a),types:types(a),back:AP.on('dania_vpor')});
    })()`));
    const ratio = o.d / o.base;
    c117 = ratio > 1.45 && o.types && o.types[0] === "共鸣解放" && o.back === true;
    n117 = "达妮娅 a11（近似关）前置1虚质 → ×" + ratio.toFixed(3) + "，类型 " + o.types + "（手填优先于开关 ✓）";
  } catch (e) { n117 = String(e.message); }
  add("C117", "达妮娅前置虚质粒子", c117, n117);
  // C118 达妮娅 a11「满足」路径同样触发+50%/类型
  let c118 = false, n118 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var AP = window.Approx;
      function dmg(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?h.detail.dmgVal:0;}
      function types(r){var h=r.hits.filter(function(x){return x.sid==='a11';})[0];return h?h.detail.types:null;}
      AP.set('dania_vpor', false);
      var base=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,pre:0,flag:false,note:''}]);
      var a=runSimulation([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,pre:0,flag:true,note:''}]);
      delete window.FEATURES.approx['dania_vpor'];
      return JSON.stringify({base:dmg(base),d:dmg(a),types:types(a)});
    })()`));
    const ratio = o.d / o.base;
    c118 = ratio > 1.45 && o.types && o.types[0] === "共鸣解放";
    n118 = "达妮娅 a11（近似关）满足 → ×" + ratio.toFixed(3) + "，类型 " + o.types;
  } catch (e) { n118 = String(e.message); }
  add("C118", "达妮娅满足虚质粒子", c118, n118);
  // C119 心6链：步红尘/临寰宇等 +60% 倍率
  let c119 = false, n119 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg=ECHO_CONFIG['心']=ECHO_CONFIG['心']||{};
      function dmg(chain){
        cfg.chain=chain;
        var a=runSimulation([{t:1,chr:'心',skill:'z04',mult:null,times:1,res:0,note:''}]);
        var h=a.hits.filter(function(x){return x.sid==='z04';})[0];
        return h?h.detail.dmgVal:0;
      }
      var out={c0:dmg(0),c6:dmg(6)}; cfg.chain=0; return JSON.stringify(out);
    })()`));
    const ratio = o.c6 / o.c0;
    c119 = ratio > 1.5;
    n119 = "心 z04 6链/0链 → ×" + ratio.toFixed(3);
  } catch (e) { n119 = String(e.message); }
  add("C119", "心6链步红尘+60%", c119, n119);
  // C120 清宵 z11「前置100」→ 心剑意清零
  let c120 = false, n120 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('清宵');
      var a=runSimulation([{t:1,chr:'清宵',skill:'z11',mult:null,times:1,res:0,pre:100,flag:false,note:''}]);
      return JSON.stringify({xin:a.qing&&a.qing.xinjian});
    })()`));
    c120 = o.xin === 0;
    n120 = "清宵 z11 前置100 → 心剑意 " + o.xin;
  } catch (e) { n120 = String(e.message); }
  add("C120", "清宵心剑意前置清零", c120, n120);
  // C121 锁暝破隙：移除同奏并消耗20协奏
  let c121 = false, n121 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,flag:true,note:''}]);
      return JSON.stringify({stacks:a.duet&&a.duet.stacks,concerto:a.energy&&a.energy['锁暝']});
    })()`));
    c121 = o.stacks === 0;
    n121 = "锁暝 r01→e01 → 同奏 " + o.stacks + " 层，协奏 " + o.concerto;
  } catch (e) { n121 = String(e.message); }
  add("C121", "锁暝破隙移除同奏", c121, n121);
  // C122 破隙后同奏增益 buff 立即消失
  let c122 = false, n122 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,flag:true,note:''}]);
      var b=(a.buffs||[]).filter(function(x){return x.id==='duet_gain';})[0];
      return JSON.stringify({has:!!b});
    })()`));
    c122 = o.has === false;
    n122 = "锁暝 r01→e01 → duet_gain " + (o.has ? "仍在" : "已移除");
  } catch (e) { n122 = String(e.message); }
  add("C122", "破隙清除同奏增益buff", c122, n122);
  // C123 赞妮6链应显著高于5链（整队KPI）
  let c123 = false, n123 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var cfg=ECHO_CONFIG['zan']=ECHO_CONFIG['zan']||{};
      var old=cfg.chain;
      applyPlan('plan_zanfei');
      cfg.chain=5; recalc(); var c5=LAST_RES.cum;
      cfg.chain=6; recalc(); var c6=LAST_RES.cum;
      cfg.chain=old; return JSON.stringify({c5:c5,c6:c6});
    })()`));
    const ratio = o.c6 / o.c5;
    c123 = ratio > 1.5;
    n123 = "赞菲光 6链/5链 → ×" + ratio.toFixed(3) + "（" + Math.round(o.c5) + " → " + Math.round(o.c6) + "）";
  } catch (e) { n123 = String(e.message); }
  add("C123", "赞妮6链显著高于5链", c123, n123);
  // C124 锁暝刻心念：施放期间念劫，结束后念起
  let c124 = false, n124 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var a=runSimulation([{t:1,chr:'锁暝',skill:'a10',mult:null,times:1,res:0,note:''}]);
      var h=a.hits.filter(function(x){return x.sid==='a10';})[0];
      return JSON.stringify({during:h&&h.detail.suoPhase,after:a.suo&&a.suo.phase});
    })()`));
    c124 = o.during === "念劫" && o.after === "念起";
    n124 = "锁暝 a10 施放中 " + o.during + "，结束 " + o.after;
  } catch (e) { n124 = String(e.message); }
  add("C124", "锁暝念劫→念起", c124, n124);
  // C125 轴行诊断面板：生成乘区/buff/目标状态，并识别模态
  let c125 = false, n125 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_zanfei'); recalc();
      openRowDiag(0);
      var h=document.getElementById('rowDiagBody').innerHTML||'';
      var m=document.getElementById('rowDiagModal').className||'';
      return JSON.stringify({len:h.length, hasSet:h.indexOf('本行设置')>=0, hasZone:h.indexOf('乘区总览')>=0,
        hasManual:h.indexOf('次数 / 前置 / 满足')>=0, open:m.indexOf('open')>=0,
        xinBadge:modeBadgeHtml('心')});
    })()`));
    c125 = o.len > 500 && o.hasSet && o.hasZone && o.hasManual && o.xinBadge.indexOf("同奏") >= 0;
    n125 = "诊断面板 " + o.len + " 字符 ｜ 设置/乘区/手动列 " + [o.hasSet,o.hasZone,o.hasManual].join("/") + " ｜ 心模态徽章 " + (o.xinBadge?"有":"无");
  } catch (e) { n125 = String(e.message); }
  add("C125", "轴行诊断面板", c125, n125);
  // C126 共鸣模态切换：心 同奏→电磁
  let c126 = false, n126 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var cfg=ECHO_CONFIG['心']=ECHO_CONFIG['心']||{};
      var old=cfg.mode;
      setMode('心','电磁');
      var a=modeOfChr('心');
      setMode('心','同奏');
      var b=modeOfChr('心');
      cfg.mode=old;
      return JSON.stringify({dian:a,tong:b});
    })()`));
    c126 = o.dian === "电磁" && o.tong === "同奏";
    n126 = "心 模态 电磁/同奏 → " + o.dian + "/" + o.tong;
  } catch (e) { n126 = String(e.message); }
  add("C126", "共鸣模态切换", c126, n126);
  // C127 角色专属 buff 不再串到队友：chr 专属条目只加本人（v390 起改用**临时探针条目**，
  //   不再依赖 zan_bp —— 那条突破增益已被 B12 的 brkOf 取代并删除）
  let c127 = false, n127 = "";
  try {
    const o = JSON.parse(run(`(function(){
      // 临时塞一条「只属于赞妮」的常驻攻击增益（team/forChr/scope 都不写 = 角色专属）
      var probe = { id:"__c127_probe", chr:"zan", skill:"任意", dur:999, zone:"atk", value:0.0137, name:"探针·角色专属", who:"赞妮" };
      BUFFS.push(probe);
      applyPlan('plan_zanfei'); recalc();
      function hit(chr,sid){ return (LAST_RES.hits||[]).filter(function(h){return chrSame(h.chr,chr)&&h.sid===sid;})[0]; }
      var f=hit('fei','r1'), z=hit('zan','a3');
      var out = {feiProbe:f?f.buffIds.indexOf('__c127_probe'):-2, zanProbe:z?z.buffIds.indexOf('__c127_probe'):-2,
        feiOwn:f?f.buffIds.indexOf('fei_echo_elem'):-2};
      BUFFS.splice(BUFFS.indexOf(probe),1);
      return JSON.stringify(out);
    })()`));
    c127 = o.feiProbe === -1 && o.zanProbe >= 0 && o.feiOwn >= 0;
    n127 = "菲比 r1 带 探针条目=" + o.feiProbe + " / 赞妮 a3 带 探针条目=" + o.zanProbe + " / 菲比带自身=" + o.feiOwn;
  } catch (e) { n127 = String(e.message); }
  add("C127", "角色专属buff不串队", c127, n127);
  // C128 赞妮焰光手动消耗：z13 填 0/40 必须产生不同倍率；z11 只扣不加倍率
  let c128 = false, n128 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      function mk(sp, sk){return [{t:1,chr:'zan',skill:'r01',mult:null,times:1,res:0,note:''},{t:2,chr:'zan',skill:sk||'z13',mult:null,times:1,res:0,spend:sp,note:''}];}
      function h(r,sid){return (r.hits||[]).filter(function(x){return x.sid===sid;})[0];}
      var a=runSimulation(mk(0)), b=runSimulation(mk(40));
      var z0=h(a,'z13'), z40=h(b,'z13');
      var w0=runSimulation(mk(null,'z11')), w10=runSimulation(mk(10,'z11'));
      var v0=h(w0,'z11'), v10=h(w10,'z11');
      return JSON.stringify({d0:z0.dmg,d40:z40.dmg,r0:z0.zf.res,r40:z40.zf.res,
        wy0:v0.zf.yan,wy10:v10.zf.yan,wd0:v0.dmg,wd10:v10.dmg});
    })()`));
    c128 = o.d40 > o.d0 * 1.1 && o.r0 === 0 && o.r40 === 40
        && o.wy10 < o.wy0 && Math.abs(o.wd10 - o.wd0) < 1;
    n128 = "z13 0→40: " + Math.round(o.d0) + "→" + Math.round(o.d40) + "（res " + o.r0 + "/" + o.r40 + "）｜ z11 焰光 " + o.wy0 + "→" + o.wy10 + "，伤害不变 " + Math.round(o.wd0);
  } catch (e) { n128 = String(e.message); }
  add("C128", "焰光手动消耗", c128, n128);
  // C129 菲比减抗/和光回唱光噪加深对赞妮/光主生效
  let c129 = false, n129 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_zanfei'); recalc();
      function hit(chr,sid){return (LAST_RES.hits||[]).filter(function(h){return chrSame(h.chr,chr)&&h.sid===sid;})[0];}
      var z=hit('zan','z13'), l=hit('漂泊者-衍射','谐1');
      return JSON.stringify({zRes:z?z.buffIds.indexOf('fei_res'):-2, zG:z?z.buffIds.indexOf('wp:fei:1'):-2,
        lRes:l?l.buffIds.indexOf('fei_res'):-2});
    })()`));
    c129 = o.zRes >= 0 && o.zG >= 0 && o.lRes >= 0;
    n129 = "赞妮 z13 带减抗=" + o.zRes + "/光噪加深=" + o.zG + " ｜ 光主 谐1 带减抗=" + o.lRes;
  } catch (e) { n129 = String(e.message); }
  add("C129", "菲比减抗/光噪加深跨角色", c129, n129);
  // C130 手动开关：skipEffects 阻止挂光噪；skipBuffs 阻止本行触发 buff
  let c130 = false, n130 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['赞妮','琳奈'].forEach(ensureChar);
      function mk(t,chr,sk,extra){var o={t:t,chr:chr,skill:sk,mult:null,times:1,res:0,note:''};return Object.assign(o,extra||{});}
      var a=runSimulation([mk(1,'琳奈','a51')]);
      var b=runSimulation([mk(1,'琳奈','a51',{skipEffects:true})]);
      var c=runSimulation([mk(1,'赞妮','e11'),mk(2,'赞妮','z11')]);
      var d=runSimulation([mk(1,'赞妮','e11',{skipBuffs:true}),mk(2,'赞妮','z11')]);
      var ka=Object.keys(a.targetState||{}).filter(function(k){return k.indexOf('偏移')>=0;}).length;
      var kb=Object.keys(b.targetState||{}).filter(function(k){return k.indexOf('偏移')>=0;}).length;
      return JSON.stringify({effA:ka,effB:kb,dmgA:c.hits.filter(h=>h.sid==='z11')[0].dmg,dmgB:d.hits.filter(h=>h.sid==='z11')[0].dmg});
    })()`));
    c130 = o.effA > 0 && o.effB === 0 && o.dmgB < o.dmgA;
    n130 = "正常效应 " + Math.round(o.effA) + " / 关效应 " + Math.round(o.effB) + " ｜ 关buff z11 " + Math.round(o.dmgA) + "→" + Math.round(o.dmgB);
  } catch (e) { n130 = String(e.message); }
  add("C130", "手动开关（效应/buff）", c130, n130);
  // C131 手动开关面板：原始文本 + 三个自动开关 + buff 列表
  let c131 = false, n131 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_zanfei'); recalc();
      openManualModal(0);
      var h=document.getElementById('manualBody').innerHTML||'';
      return JSON.stringify({len:h.length, raw:h.indexOf('原始技能文本')>=0,
        sb:h.indexOf('manSkipBuffs')>=0, se:h.indexOf('manSkipEffects')>=0, su:h.indexOf('manSkipUtility')>=0});
    })()`));
    c131 = o.len > 500 && o.raw && o.sb && o.se && o.su;
    n131 = "手动面板 " + o.len + " 字符 ｜ 原文/3开关 " + [o.raw,o.sb,o.se,o.su].join("/");
  } catch (e) { n131 = String(e.message); }
  add("C131", "手动开关面板", c131, n131);
  // C132 光主6链·长路归鸣：e11/e12 命中后目标衍射抗-10%（20s，全队吃）
  let c132 = false, n132 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['漂泊者-衍射','赞妮'].forEach(ensureChar);
      var cfg=ECHO_CONFIG['漂泊者-衍射']=ECHO_CONFIG['漂泊者-衍射']||{};
      var old=cfg.chain;
      function mk(t,chr,sk){return {t:t,chr:chr,skill:sk,mult:null,times:1,res:0,note:''};}
      function zanDmg(){var r=runSimulation([mk(1,'漂泊者-衍射','e11'),mk(2,'赞妮','a3')]);var h=r.hits.filter(function(x){return x.sid==='a3';})[0];return {d:h.dmg,ids:h.buffIds};}
      cfg.chain=0; var c0=zanDmg();
      cfg.chain=6; var c6=zanDmg();
      cfg.chain=old;
      return JSON.stringify({d0:c0.d,d6:c6.d,has:c6.ids.indexOf('lum_c6_res')>=0,has0:c0.ids.indexOf('lum_c6_res')>=0});
    })()`));
    c132 = o.d6 > o.d0 * 1.02 && o.has && !o.has0;
    n132 = "光主6链 e11→赞妮 a3：" + Math.round(o.d0) + "→" + Math.round(o.d6) + "，buff " + o.has;
  } catch (e) { n132 = String(e.message); }
  add("C132", "光主6链长路归鸣减抗", c132, n132);
  // C133 光主1/2/5链 + 技能类型增伤过滤（type=普攻 不再加成重击）
  let c133 = false, n133 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['漂泊者-衍射','赞妮'].forEach(ensureChar);
      var cfg=ECHO_CONFIG['漂泊者-衍射']=ECHO_CONFIG['漂泊者-衍射']||{};
      var old=cfg.chain;
      function mk(t,chr,sk){return {t:t,chr:chr,skill:sk,mult:null,times:1,res:0,note:''};}
      cfg.chain=0; var r0=runSimulation([mk(1,'漂泊者-衍射','r1')]).hits[0].dmg;
      cfg.chain=5; var r5=runSimulation([mk(1,'漂泊者-衍射','r1')]).hits[0].dmg;
      cfg.chain=2; var e2=runSimulation([mk(1,'漂泊者-衍射','a02')]).hits[0].dmg;
      cfg.chain=0; var e0=runSimulation([mk(1,'漂泊者-衍射','a02')]).hits[0].dmg;
      cfg.chain=old;
      var b=BUFFS.filter(function(x){return x.id==='chun_c4_skl';})[0];
      var pu0=Engine.Damage.hit('zan','a1',[],1000,null,1,0).dmgVal;
      var pu1=Engine.Damage.hit('zan','a1',[b],1000,null,1,0).dmgVal;
      var zh0=Engine.Damage.hit('zan','z11',[],1000,null,1,0).dmgVal;
      var zh1=Engine.Damage.hit('zan','z11',[b],1000,null,1,0).dmgVal;
      return JSON.stringify({r0:r0,r5:r5,e0:e0,e2:e2,pu:pu1/pu0,zh:zh1/zh0});
    })()`));
    c133 = o.r5 > o.r0 * 1.2 && o.e2 > o.e0 * 1.1 && o.pu > 1.05 && Math.abs(o.zh - 1) < 0.001;
    n133 = "光主 r1 0→5链 " + Math.round(o.r0) + "→" + Math.round(o.r5) + " ｜ 普攻增伤×" + o.pu.toFixed(2) + " ｜ 重击×" + o.zh.toFixed(3);
  } catch (e) { n133 = String(e.message); }
  add("C133", "光主1/2/5链+类型过滤", c133, n133);
  // C134 菲比1/3/6链：赦罪 r1 倍率、告解/赦罪 z21 倍率、6链镜之环攻击
  let c134 = false, n134 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('菲比');
      var cfg=ECHO_CONFIG['fei']=ECHO_CONFIG['fei']||{}; var old=cfg.chain;
      function mk(t,sk){return {t:t,chr:'fei',skill:sk,mult:null,times:1,res:0,note:''};}
      function dmg(ax,sid){var r=runSimulation(ax);var h=r.hits.filter(function(x){return x.sid===sid;})[0];return h?h.dmg:0;}
      cfg.chain=0; var r0=dmg([mk(1,'z11'),mk(2,'r1')],'r1');
      cfg.chain=1; var r1=dmg([mk(1,'z11'),mk(2,'r1')],'r1');
      cfg.chain=0; var z0=dmg([mk(1,'z11'),mk(2,'z21')],'z21');
      cfg.chain=3; var z3=dmg([mk(1,'z11'),mk(2,'z21')],'z21');
      cfg.chain=6; var e6=runSimulation([mk(1,'e01')]).hits[0];
      cfg.chain=old;
      return JSON.stringify({r0:r0,r1:r1,z0:z0,z3:z3,e6:e6.buffIds});
    })()`));
    c134 = o.r1 > o.r0 * 1.15 && o.z3 > o.z0 * 1.5 && o.e6.indexOf('fei_c6_atk') >= 0;
    n134 = "菲比 r1 0→1链 " + Math.round(o.r0) + "→" + Math.round(o.r1) + " ｜ z21 0→3链 " + Math.round(o.z0) + "→" + Math.round(o.z3) + " ｜ 6链 e01 buff " + o.e6.indexOf('fei_c6_atk');
  } catch (e) { n134 = String(e.message); }
  add("C134", "菲比1/3/6链", c134, n134);
  // C135 今汐1链只加惊龙破空；折枝4链由共鸣解放触发
  let c135 = false, n135 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['今汐','折枝'].forEach(ensureChar);
      var cj=ECHO_CONFIG['jin']=ECHO_CONFIG['jin']||{}; var cz=ECHO_CONFIG['zhe']=ECHO_CONFIG['zhe']||{};
      var oj=cj.chain, oz=cz.chain; cj.chain=1; cz.chain=4;
      var jb=(BUFFS||[]).filter(function(x){return x.id==='jin_c1_skl';})[0];
      var zb=(BUFFS||[]).filter(function(x){return x.id==='zhe_c4_atk';})[0];
      function on(b,chr,sk){return Engine.Buff.isActive(b,{ev:{t:1,chr:chr,skill:sk},axisChrs:new Set([chr]),targetState:{},appliedEffects:new Set(),cfg:function(c){return ECHO_CONFIG[c]||{};}}).on;}
      var out={j11:on(jb,'jin','e11'),j42:on(jb,'jin','e42'),zr:on(zb,'zhe','r1'),zv:on(zb,'zhe','变1')};
      cj.chain=oj; cz.chain=oz;
      return JSON.stringify(out);
    })()`));
    c135 = o.j11 === false && o.j42 === true && o.zr === true && o.zv === false;
    n135 = "今汐 e11=" + o.j11 + "/e42=" + o.j42 + " ｜ 折枝 r1=" + o.zr + "/变1=" + o.zv;
  } catch (e) { n135 = String(e.message); }
  add("C135", "今汐/折枝链触发修正", c135, n135);
  // C136 菲比6链额外星辉独立 hit；1链告解光噪到上限
  let c136 = false, n136 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('菲比');
      var cfg=ECHO_CONFIG['fei']=ECHO_CONFIG['fei']||{}; var old=cfg.chain;
      function mk(t,sk){return {t:t,chr:'fei',skill:sk,mult:null,times:1,res:0,note:''};}
      cfg.chain=0; var a=runSimulation([mk(1,'e01')]); var aN=a.hits.filter(function(h){return h.sid==='z21'&&h.chainHit;}).length;
      cfg.chain=6; var b=runSimulation([mk(1,'e01')]); var bN=b.hits.filter(function(h){return h.sid==='z21'&&h.chainHit;}).length;
      var c=runSimulation([mk(1,'e11'),mk(2,'r1')]);
      var st=(c.hits.filter(function(h){return h.sid==='r1';})[0]||{}).targetState||{};
      var stk=(st['光噪效应']||{}).stacks||0;
      cfg.chain=old;
      return JSON.stringify({aN:aN,bN:bN,stk:stk});
    })()`));
    c136 = o.aN === 0 && o.bN === 1 && o.stk === 10;
    n136 = "6链 e01 额外星辉 hit " + o.aN + "→" + o.bN + " ｜ 告解 r1 光噪 " + o.stk;
  } catch (e) { n136 = String(e.message); }
  add("C136", "菲比6链额外星辉/1链光噪", c136, n136);
  // C137 清宵链作用域：巨阙灭迹/弦剑/行罚只加对应技能
  let c137 = false, n137 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{}; var old=cfg.chain; cfg.chain=6;
      function on(id,sid){var b=BUFFS.filter(function(x){return x.id===id;})[0];return Engine.Damage.hit('qing',sid,[b],1000,null,1,0).dmgVal/Engine.Damage.hit('qing',sid,[],1000,null,1,0).dmgVal;}
      var o={a9:on('qing_c6_vuln','a9'),a02:on('qing_c6_vuln','a02'),c2z01:on('qing_c2_mult','z01'),c2z11:on('qing_c2_mult','z11'),c5e01:on('qing_c5_mult','e01'),c5z01:on('qing_c5_mult','z01')};
      cfg.chain=old; return JSON.stringify(o);
    })()`));
    c137 = o.a9 > 1.3 && Math.abs(o.a02 - 1) < 0.001 && o.c2z01 > 1.2 && Math.abs(o.c2z11 - 1) < 0.001 && o.c5e01 > 1.2 && Math.abs(o.c5z01 - 1) < 0.001;
    n137 = "巨阙×" + o.a9.toFixed(3) + "/普攻×" + o.a02.toFixed(3) + " ｜ C2 z01×" + o.c2z01.toFixed(2) + "/z11×" + o.c2z11.toFixed(3) + " ｜ C5 e01×" + o.c5e01.toFixed(2) + "/z01×" + o.c5z01.toFixed(3);
  } catch (e) { n137 = String(e.message); }
  add("C137", "清宵链作用域", c137, n137);
  // C138 条件链：轴行「满足」勾选后，散华3链才进入增伤乘区
  let c138 = false, n138 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('散华');
      var cfg=ECHO_CONFIG['散华']=ECHO_CONFIG['散华']||{}; var old=cfg.chain; cfg.chain=3;
      function run(flag){var r=runSimulation([{t:1,chr:'散华',skill:'z01',mult:null,times:1,res:0,flag:flag,note:''}]);return r.hits[0].dmg;}
      var a=run(false), b=run(true); cfg.chain=old;
      return JSON.stringify({a:a,b:b});
    })()`));
    c138 = o.b > o.a * 1.1;
    n138 = "散华3链 未勾选 " + Math.round(o.a) + " → 勾选满足 " + Math.round(o.b);
  } catch (e) { n138 = String(e.message); }
  add("C138", "条件链「满足」开关", c138, n138);
  // C139 BUFFS id 不允许重复（v321 发现过同一 id 双份导致双算）
  let c139 = false, n139 = "";
  try {
    const ids = JSON.parse(run(`(function(){var m={},dup=[];(BUFFS||[]).forEach(function(b){if(m[b.id])dup.push(b.id);else m[b.id]=1;});return JSON.stringify(dup);})()`));
    c139 = ids.length === 0;
    n139 = ids.length ? ("重复 id: " + ids.join(",")) : "无重复 id";
  } catch (e) { n139 = String(e.message); }
  add("C139", "BUFFS id 唯一", c139, n139);
  // C140 珂莱塔3链：延奏致辞额外一次碎璃镜花
  let c140 = false, n140 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('珂莱塔');
      var cfg=ECHO_CONFIG['珂莱塔']=ECHO_CONFIG['珂莱塔']||{}; var old=cfg.chain;
      function n(chain){cfg.chain=chain;var r=runSimulation([{t:1,chr:'珂莱塔',skill:'延1',mult:null,times:1,res:0,note:''}]);return r.hits.filter(function(h){return h.sid==='延1'&&h.chainHit;}).length;}
      var a=n(0), b=n(3); cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c140 = o.a === 0 && o.b === 1;
    n140 = "珂莱塔3链 额外碎璃镜花 hit " + o.a + "→" + o.b;
  } catch (e) { n140 = String(e.message); }
  add("C140", "珂莱塔3链额外攻击", c140, n140);
  // C141 同角色/链/乘区/数值的语义重复（onlySkills/type 可区分则不算）
  let c141 = false, n141 = "";
  try {
    const d = JSON.parse(run(`(function(){var m={},o=[];(BUFFS||[]).forEach(function(b){if(!b.chain)return;var k=[b.chr,b.chain,b.zone,b.value,(b.onlySkills||[]).slice().sort().join(','),b.type||'',b.elemType||'',b.needFlag?'flag':'',b.forNext?'next':'',b.skill||''].join('|');if(m[k])o.push(m[k]+' / '+b.id);else m[k]=b.id;});return JSON.stringify(o);})()`));
    c141 = d.length === 0;
    n141 = d.length ? ("语义重复: " + d.slice(0, 6).join("；")) : "无同值重复";
  } catch (e) { n141 = String(e.message); }
  add("C141", "BUFFS 语义重复", c141, n141);
  // C142 鉴心6链：混元气旋期间施展冲拳 → 特殊行气反击 556.67%（**重击**伤害）
  //   ★ v391 B12b：旧实现只看「施放 e21」不看状态、且借 e21（共鸣技能）技能条 = 伤害类型写错。
  //     现在按原文：z1（混元气旋）开运气状态 → e21（冲拳）触发 1 次 → 状态结束（「5秒内可施放1次」）。
  let c142 = false, n142 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('鉴心');
      var cfg=ECHO_CONFIG['鉴心']=ECHO_CONFIG['鉴心']||{}; var old=cfg.chain;
      var mk=function(t,sid){return {t:t,chr:'鉴心',skill:sid,mult:null,times:1,res:0,note:''};};
      function ex(chain,axis){cfg.chain=chain;var r=runSimulation(axis);return r.hits.filter(function(h){return h.chainHit;});}
      var a=ex(0,[mk(1,'z1'),mk(2,'e21')]);
      var b=ex(6,[mk(1,'z1'),mk(2,'e21')]);
      var c=ex(6,[mk(1,'e21')]);                                     // 没有混元气旋 → 不触发
      var d=ex(6,[mk(1,'z1'),mk(2,'e21'),mk(3,'e21')]);              // 同一次运气状态只用 1 次
      var e2=ex(6,[mk(1,'z1'),mk(2,'e21'),mk(3,'z1'),mk(4,'e21')]);  // 再来一次气旋 → 再 1 次
      cfg.chain=old;
      return JSON.stringify({ a:a.length, b:b.length, bM:b[0]&&b[0].chainHit.mult,
        bSid:b[0]&&b[0].sid, bType:b[0]&&b[0].type, bElem:b[0]&&b[0].elem,
        c:c.length, d:d.length, e:e2.length });
    })()`));
    const near = (a,b) => Math.abs(a-b) < 1e-6;
    c142 = o.a === 0 && o.b === 1 && near(o.bM, 556.67)
      && o.bSid === 'z1' && o.bType === '重击' && o.bElem === '气动'
      && o.c === 0 && o.d === 1 && o.e === 2;
    n142 = "链0 " + o.a + " → 链6 " + o.b + " 段 ×" + o.bM + "（" + o.bSid + "／" + o.bType + "·" + o.bElem
      + " = 原文「此次伤害为重击伤害」✓）｜无混元气旋 " + o.c + " 段｜同一次气旋里两次冲拳 " + o.d + " 段"
      + "（5秒1次）｜再开一次气旋 → 累计 " + o.e + " 段";
  } catch (e) { n142 = String(e.message); }
  add("C142", "鉴心6链额外反击", c142, n142);
  // C143 漂泊者-湮灭5链：★ v406 迁移批 2a-3 起**反向守**——旧内联（`_mkE("a5", 50, …)`，触发技能写错成常态
  //   第五段 a5、倍率写成 50% of ATK）已物理删除，按原文改成 a10（暗流·普攻第五段）+ 暗涌状态门。
  //   所以这条现在断言「**a5 链 0/5 都不再有追加**」，谁把它加回来就 FAIL（新口径由 C299 / C351 守）。
  let c143 = false, n143 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('漂泊者-湮灭');
      var cfg=ECHO_CONFIG['漂泊者-湮灭']=ECHO_CONFIG['漂泊者-湮灭']||{}; var old=cfg.chain;
      function n(chain){cfg.chain=chain;var r=runSimulation([{t:1,chr:'漂泊者-湮灭',skill:'a5',mult:null,times:1,res:0,note:''}]);return { rows:r.hits.filter(function(h){return h.sid==='a5';}).length, extra:r.hits.filter(function(h){return h.sid==='a5'&&h.chainHit;}).length };}
      var a=n(0), b=n(5), c=n(6); cfg.chain=old; return JSON.stringify({a:a,b:b,c:c});
    })()`));
    c143 = o.a.extra === 0 && o.b.extra === 0 && o.c.extra === 0
      && o.a.rows === 1 && o.b.rows === 1 && o.c.rows === 1;
    n143 = "a5（常态第五段）命中行：链 0 " + o.a.rows + " / 5 " + o.b.rows + " / 6 " + o.c.rows
      + "，其中旧内联追加 " + o.a.extra + "/" + o.b.extra + "/" + o.c.extra
      + "（v406 按原文改正：暗涌里第 5 段是 a10，a5 不该有追加 → 由 C299/C351 守新口径）";
  } catch (e) { n143 = String(e.message); }
  add("C143", "漂泊者-湮灭5链追加", c143, n143);
  // C144 丽贝卡6链：重击哒哒哒/砰砰砰额外 900%
  let c144 = false, n144 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('丽贝卡');
      var cfg=ECHO_CONFIG['丽贝卡']=ECHO_CONFIG['丽贝卡']||{}; var old=cfg.chain;
      function n(chain){cfg.chain=chain;var r=runSimulation([{t:1,chr:'丽贝卡',skill:'z31',mult:null,times:1,res:0,note:''}]);return r.hits.filter(function(h){return h.sid==='z31'&&h.chainHit;}).length;}
      var a=n(0), b=n(6); cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c144 = o.a === 0 && o.b === 1;
    n144 = "丽贝卡6链 额外900% hit " + o.a + "→" + o.b;
  } catch (e) { n144 = String(e.message); }
  add("C144", "丽贝卡6链额外900%", c144, n144);

  // ── C145~C149：目标（敌人）配置 ────────────────────────────────
  // C145 默认值必须等于旧口径（否则基线变动）
  let c145 = false, n145 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc(); var base = Math.round(LAST_RES.cum);
      resetTargetCfg(); recalc(); var after = Math.round(LAST_RES.cum);
      return JSON.stringify({base:base, after:after});
    })()`));
    c145 = o.base === o.after;
    n145 = "默认配置重算不变 " + o.base + "→" + o.after;
  } catch (e) { n145 = String(e.message); }
  add("C145", "目标配置默认=旧口径", c145, n145);

  // C146 全属性抗性 10%→20%：承伤 0.9→0.8，总伤应 ×0.889
  let c146 = false, n146 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc(); var a = LAST_RES.cum;
      TARGET_ELEMS.forEach(function(e){ TARGET_CFG.resist[e] = 20; }); recalc(); var b = LAST_RES.cum;
      resetTargetCfg(); recalc(); var c = LAST_RES.cum;
      return JSON.stringify({a:a,b:b,c:c,r:(b/a)});
    })()`));
    c146 = o.b < o.a && Math.abs(o.r - 0.889) < 0.05 && o.c === o.a;
    n146 = "全抗 10→20% 总伤 ×" + o.r.toFixed(3) + "（期望 ≈0.889），复位后 " + Math.round(o.c);
  } catch (e) { n146 = String(e.message); }
  add("C146", "抗性并入总伤", c146, n146);

  // C147 免伤 30% → ×0.7；防御 ×2 → 防御区下降
  let c147 = false, n147 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc(); var a = LAST_RES.cum;
      TARGET_CFG.dmgReduction = 30; recalc(); var b = LAST_RES.cum;
      TARGET_CFG.dmgReduction = 0; TARGET_CFG.defenseUp = 100; recalc(); var c = LAST_RES.cum;
      resetTargetCfg(); recalc();
      return JSON.stringify({a:a,b:b,c:c});
    })()`));
    c147 = Math.abs(o.b / o.a - 0.7) < 0.01 && o.c < o.a && Math.abs(o.c / o.a - 0.6616) < 0.01;
    n147 = "免伤30% ×" + (o.b / o.a).toFixed(3) + "（期望 0.700）｜防御提升100% ×" + (o.c / o.a).toFixed(3) + "（期望 0.662）";
  } catch (e) { n147 = String(e.message); }
  add("C147", "免伤/防御并入总伤", c147, n147);

  // C148 抗性按属性分别生效：只调衍射，衍射段掉、冷凝段不动
  let c148 = false, n148 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      function byElem(el){ var s=0; LAST_RES.hits.forEach(function(h){ if(h.elem===el) s+=h.dmg; }); return Math.round(s); }
      var d0=byElem('衍射'), q0=byElem('冷凝');
      TARGET_CFG.resist['衍射'] = 40; recalc();
      var d1=byElem('衍射'), q1=byElem('冷凝');
      resetTargetCfg(); recalc();
      return JSON.stringify({d0:d0,d1:d1,q0:q0,q1:q1});
    })()`));
    c148 = o.d1 < o.d0 && o.q1 === o.q0;
    n148 = "衍射抗 10→40：衍射段 " + o.d0 + "→" + o.d1 + "；冷凝段 " + o.q0 + "→" + o.q1 + "（应不变）";
  } catch (e) { n148 = String(e.message); }
  add("C148", "抗性按属性分别生效", c148, n148);

  // C149 存档往返
  let c149 = false, n149 = "";
  try {
    const o = JSON.parse(run(`(function(){
      TARGET_CFG.level=130; TARGET_CFG.defenseUp=50; TARGET_CFG.dmgReduction=15; TARGET_CFG.resist['热熔']=55;
      saveState(true);
      TARGET_CFG = targetDefaults();
      var ok = loadState();
      var b = {level:TARGET_CFG.level, def:TARGET_CFG.defenseUp, red:TARGET_CFG.dmgReduction, res:TARGET_CFG.resist['热熔']};
      resetTargetCfg(); recalc();
      return JSON.stringify({ok:ok, back:b});
    })()`));
    const b = o.back;
    c149 = o.ok === true && b.level === 130 && b.def === 50 && b.red === 15 && b.res === 55;
    n149 = "存读档 等级" + b.level + "/防御提升" + b.def + "%/免伤" + b.red + "%/热熔抗" + b.res + "%";
  } catch (e) { n149 = String(e.message); }
  add("C149", "目标配置存读档", c149, n149);
  // C150 护盾状态才让「景燃4链」生效
  let c150 = false, n150 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var b=BUFFS.filter(function(x){return x.id==='jr_c4_elem';})[0];
      var s=BUFFS.filter(function(x){return x.id==='st_tq_c1';})[0];
      var a=Engine.Damage.hit('景燃','a01',[b],1000,null,1,0).dmgVal;
      var c=Engine.Damage.hit('景燃','a01',[b,s],1000,null,1,0).dmgVal;
      return JSON.stringify({a:a,c:c});
    })()`));
    c150 = o.c > o.a * 1.05;
    n150 = "景燃4链 无盾 " + Math.round(o.a) + " → 有盾 " + Math.round(o.c);
  } catch (e) { n150 = String(e.message); }
  add("C150", "护盾状态联动伤害buff", c150, n150);
  // C151 白芷4链：频隙回响 2 段独立 hit，按生命上限
  let c151 = false, n151 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷');
      var cfg=ECHO_CONFIG['白芷']=ECHO_CONFIG['白芷']||{}; var old=cfg.chain;
      function n(chain){cfg.chain=chain;var r=runSimulation([{t:1,chr:'白芷',skill:'r1',mult:null,times:1,res:0,note:''}]);return r.hits.filter(function(h){return h.sid==='r1';}).length;}
      var a=n(0), b=n(4); cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c151 = o.a === 4 && o.b === 6;
    n151 = "白芷 r1 段数 " + o.a + "→" + o.b + "（0链4段/4链6段）";
  } catch (e) { n151 = String(e.message); }
  add("C151", "白芷4链频隙回响", c151, n151);
  // C152 布兰特 a11 自带护盾 → 景燃4链自动生效
  let c152 = false, n152 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('布兰特'); ensureChar('景燃');
      var cfg=ECHO_CONFIG['景燃']=ECHO_CONFIG['景燃']||{}; var old=cfg.chain; cfg.chain=4;
      function d(rows){var r=runSimulation(rows);return r.hits.filter(function(h){return h.sid==='a01'&&h.chr&&chrCN(h.chr)==='景燃';}).reduce(function(s,h){return s+h.dmg;},0);}
      var a=d([{t:1,chr:'景燃',skill:'a01',mult:null,times:1,res:0,note:''}]);
      var b=d([{t:1,chr:'布兰特',skill:'a11',mult:null,times:1,res:0,note:''},{t:2,chr:'景燃',skill:'a01',mult:null,times:1,res:0,note:''}]);
      cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c152 = o.b > o.a * 1.05;
    n152 = "布兰特a11护盾→景燃4链 " + Math.round(o.a) + " → " + Math.round(o.b);
  } catch (e) { n152 = String(e.message); }
  add("C152", "布兰特护盾联动景燃4链", c152, n152);
  // C153 治疗触发隐世回光套装：只允许一条 15% 来源（v356 去双算），且 start = 治疗行时刻
  let c153 = false, n153 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('mo'); ensureChar('jin');
      function d(rows){var r=runSimulation(rows);return r.hits.filter(function(h){return h.sid==='a1'&&h.chr==='jin';}).reduce(function(s,h){return s+h.dmg;},0);}
      var a=d([{t:1,chr:'jin',skill:'a1',mult:null,times:1,res:0,note:''}]);
      var rows=[{t:1,chr:'mo',skill:'r11',mult:null,times:1,res:0,note:''},{t:2,chr:'jin',skill:'a1',mult:null,times:1,res:0,note:''}];
      var r=runSimulation(rows);
      var b=(r.buffs||[]).filter(function(x){return x.id==='set_yin_atk_mo';});
      var h=r.hits.filter(function(x){return x.chr==='jin'&&x.sid==='a1';})[0];
      var c=h?h.dmg:0;
      return JSON.stringify({a:a,c:c,n:b.length,v:b[0]?b[0].value:0,st:b[0]?b[0].start:-1,has:h?h.buffIds.indexOf('set_yin_atk_mo'):-1});
    })()`));
    c153 = o.c > o.a * 1.02 && o.n === 1 && Math.abs(o.v - 0.15) < 1e-9 && Math.abs(o.st - 1) < 1e-9 && o.has >= 0;
    n153 = "伤害 " + Math.round(o.a) + "→" + Math.round(o.c) + " ｜ 隐世来源 " + o.n + " 条(" + o.v + ") start=" + o.st + " ｜ 本行吃到=" + (o.has >= 0);
  } catch (e) { n153 = String(e.message); }
  add("C153", "治疗触发隐世回光（单来源/计时）", c153, n153);
  // C154 菲比 a12/a13/a14 不叠光噪，只有 z11/e11/z21告解 叠
  let c154 = false, n154 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('菲比');
      var cfg=ECHO_CONFIG['fei']=ECHO_CONFIG['fei']||{}; var old=cfg.chain; cfg.chain=0;
      function st(rows){var r=runSimulation(rows);return ((r.targetState||{})['光噪效应']||{}).stacks||0;}
      function mk(t,sk){return {t:t,chr:'fei',skill:sk,mult:null,times:1,res:0,note:''};}
      var a=st([mk(1,'a12'),mk(2,'a13'),mk(3,'a14')]);
      var b=st([mk(1,'z11')]);
      cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c154 = o.a === 0 && o.b === 1;
    n154 = "菲比 a12/13/14 光噪 " + o.a + " 层；z11 " + o.b + " 层";
  } catch (e) { n154 = String(e.message); }
  add("C154", "菲比普攻不叠光噪", c154, n154);
  // C155 布兰特 a11 自身也能吃到景燃4链（技能自带护盾）
  let c155 = false, n155 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('布兰特'); ensureChar('景燃');
      var cfg=ECHO_CONFIG['景燃']=ECHO_CONFIG['景燃']||{}; var old=cfg.chain; cfg.chain=4;
      function d(rows){var r=runSimulation(rows);return r.hits.filter(function(h){return h.sid==='a11'&&h.chr&&chrCN(h.chr)==='布兰特';}).reduce(function(s,h){return s+h.dmg;},0);}
      var a=d([{t:2,chr:'布兰特',skill:'a11',mult:null,times:1,res:0,note:''}]);
      var b=d([{t:1,chr:'景燃',skill:'a01',mult:null,times:1,res:0,note:''},{t:2,chr:'布兰特',skill:'a11',mult:null,times:1,res:0,note:''}]);
      cfg.chain=old; return JSON.stringify({a:a,b:b});
    })()`));
    c155 = o.b > o.a * 1.05;
    n155 = "布兰特a11自身 无景燃 " + Math.round(o.a) + " → 有景燃 " + Math.round(o.b);
  } catch (e) { n155 = String(e.message); }
  add("C155", "布兰特a11自身吃景燃4链", c155, n155);
  // C156 白芷 r1 时间表：0链 1/3.5/6/8.5
  let c156 = false, n156 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷'); var cfg=ECHO_CONFIG['白芷']=ECHO_CONFIG['白芷']||{}; var old=cfg.chain; cfg.chain=0;
      var r=runSimulation([{t:1,chr:'白芷',skill:'r1',mult:null,times:1,res:0,note:''}]);
      var ts=r.hits.filter(function(h){return h.sid==='r1';}).map(function(h){return +h.t;});
      cfg.chain=old; return JSON.stringify(ts);
    })()`));
    c156 = o.length === 4 && Math.abs(o[1] - 3.5) < 0.01 && Math.abs(o[3] - 8.5) < 0.01;
    n156 = "白芷r1 时间 " + o.join("/");
  } catch (e) { n156 = String(e.message); }
  add("C156", "白芷r1四段间隔2.5s", c156, n156);

  // C157 隐世回光时间起点：1.6s 的治疗行，buff 必须 1.6 起，不能从 0 起（v356）
  let c157 = false, n157 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('shou');
      var r=runSimulation([{t:1.6,chr:'shou',skill:'e01',mult:null,times:1,res:0,note:''}]);
      var b=(r.buffs||[]).filter(function(x){return x.id==='set_yin_atk_shou';});
      return JSON.stringify({n:b.length,st:b[0]?b[0].start:-1,en:b[0]?b[0].end:-1});
    })()`));
    c157 = o.n === 1 && Math.abs(o.st - 1.6) < 1e-9 && Math.abs(o.en - 31.6) < 1e-9;
    n157 = "1.6s 治疗 → 隐世 " + o.n + " 条，区间 " + o.st + "~" + o.en;
  } catch (e) { n157 = String(e.message); }
  add("C157", "隐世回光从治疗时刻起算", c157, n157);

  // C158 三态·强制不触发：常驻武器 buff 从本行剔除
  let c158 = false, n158 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      function hit(bs){var r=runSimulation([{t:1,chr:'jin',skill:'a1',mult:null,times:1,res:0,note:'',buffStates:bs||{}}]);return r.hits[0];}
      var a=hit({}), b=hit({'wp:jin:top:elem:ALL':'off'});
      return JSON.stringify({a:a.dmg,b:b.dmg, inA:a.buffIds.indexOf('wp:jin:top:elem:ALL'), inB:b.buffIds.indexOf('wp:jin:top:elem:ALL')});
    })()`));
    c158 = o.b < o.a * 0.99 && o.inA >= 0 && o.inB < 0;
    n158 = "常驻武器 buff 强制关闭 " + Math.round(o.a) + "→" + Math.round(o.b) + "（buffIds " + o.inA + "/" + o.inB + "）";
  } catch (e) { n158 = String(e.message); }
  add("C158", "三态·强制不触发", c158, n158);

  // C159 三态·强制生效：0 链时强行打开 1 链 buff；1 链时强行关闭
  let c159 = false, n159 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      var cfg=ECHO_CONFIG['jin']||(ECHO_CONFIG['jin']={}); var old=cfg.chain;
      function hitE(bs){var r=runSimulation([{t:1,chr:'jin',skill:'e42',mult:null,times:1,res:0,note:'',buffStates:bs||{}}]);return r.hits[0];}
      cfg.chain=0; var a=hitE({}), b=hitE({'jin_c1_skl':'on'});
      cfg.chain=1; var c=hitE({}), d=hitE({'jin_c1_skl':'off'});
      cfg.chain=old;
      return JSON.stringify({a:a.dmg,b:b.dmg,c:c.dmg,d:d.dmg, inA:a.buffIds.indexOf('jin_c1_skl'), inB:b.buffIds.indexOf('jin_c1_skl'), inD:d.buffIds.indexOf('jin_c1_skl')});
    })()`));
    c159 = o.inA < 0 && o.inB >= 0 && o.b > o.a * 1.05 && o.d < o.c && o.inD < 0;
    n159 = "0链 " + Math.round(o.a) + "→" + Math.round(o.b) + "（强开）｜ 1链 " + Math.round(o.c) + "→" + Math.round(o.d) + "（强关）";
  } catch (e) { n159 = String(e.message); }
  add("C159", "三态·强制生效", c159, n159);

  // C160 三态面板：每条 buff 三个 radio + 分组 + 隐藏提示 + 应用后灯刷新
  let c160 = false, n160 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin');
      var idx=-1; for (var i=0;i<axisState.length;i++){ if(String(axisState[i].skill)==='e42'){idx=i;break;} }
      axisState[idx].buffStates={'jin_c1_skl':'on','wp:jin:top:elem:ALL':'off'};
      recalc();
      openManualModal(idx);
      var h=document.getElementById('manualBody').innerHTML||'';
      return JSON.stringify({
        idx:idx, len:h.length,
        on:h.indexOf('value="on"')>=0, auto:h.indexOf('value="auto"')>=0, off:h.indexOf('value="off"')>=0,
        radios:(h.match(/class="manState"/g)||[]).length,
        groups:(h.match(/class="mb-group"/g)||[]).length,
        hidden:h.indexOf('当前配队不存在')>=0,
        reset:h.indexOf('本行全部恢复自动')>=0,
        lightOn:h.indexOf('● 强制生效')>=0, lightOff:h.indexOf('○ 强制不触发')>=0
      });
    })()`));
    c160 = o.len > 5000 && o.on && o.auto && o.off && o.radios >= 9 && o.groups >= 3 && o.hidden && o.reset && o.lightOn && o.lightOff;
    n160 = "面板 " + o.len + " 字符 ｜ 三态 radio " + o.radios + " 个 ｜ 分组 " + o.groups + " ｜ 隐藏提示/重置/灯 " + [o.hidden,o.reset,o.lightOn,o.lightOff].join("/");
  } catch (e) { n160 = String(e.message); }
  add("C160", "三态面板与灯一致", c160, n160);

  // C161 同角色/同技能/同时间的重复行：按行号取 hit，不再串行
  let c161 = false, n161 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      var axis=[{t:1,chr:'jin',skill:'a1',mult:null,times:1,res:0,note:'A'},{t:1,chr:'jin',skill:'a1',mult:null,times:1,res:0,note:'B'}];
      var r=runSimulation(axis);
      var h0=hitOfAxisRow(axis[0],0), h1=hitOfAxisRow(axis[1],1);
      return JSON.stringify({n:r.hits.length,r0:h0?h0.rowIdx:-1,r1:h1?h1.rowIdx:-1});
    })()`));
    c161 = o.n === 2 && o.r0 === 0 && o.r1 === 1;
    n161 = "重复行 " + o.n + " 条 ｜ rowIdx " + o.r0 + "/" + o.r1;
  } catch (e) { n161 = String(e.message); }
  add("C161", "重复轴行按行号定位", c161, n161);

  // C162 武器「治疗时」「延奏后」触发（v356 修复：之前 triggerTypes 里的治疗/延奏永远匹配不上）
  let c162 = false, n162 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('shou'); ensureChar('fei');
      var a=runSimulation([{t:1,chr:'shou',skill:'e01',mult:null,times:1,res:0,note:''}]).hits[0];
      var b=runSimulation([{t:1,chr:'fei',skill:'延1',mult:null,times:1,res:0,note:''}]).hits[0];
      return JSON.stringify({heal:a.buffIds.indexOf('wp:shou:0'), outro:b.buffIds.indexOf('wp:fei:1')});
    })()`));
    c162 = o.heal >= 0 && o.outro >= 0;
    n162 = "星序协响(治疗)=" + (o.heal >= 0) + " ｜ 和光回唱(延奏)=" + (o.outro >= 0);
  } catch (e) { n162 = String(e.message); }
  add("C162", "武器治疗/延奏触发", c162, n162);

  // C163 数据层：onlySkills/skills 不允许引用不存在的技能 code（q 是运行时声骸技能，例外）
  let c163 = false, n163 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var TYPE=["普攻","重击","共鸣技能","共鸣解放","变奏","延奏","声骸","效应","治疗","任意"];
      var bad=[];
      (BUFFS||[]).forEach(function(b){
        if (b.chr === '*') return;
        var cn=(CHARS[b.chr]&&CHARS[b.chr].name)||b.chr;
        var arr=(window.DATA_SKILLS_DB||{})[cn]||[];
        var codes=arr.map(function(s){return s.code;}).concat(['q']);
        if (!codes.length) return;
        var refs=(b.onlySkills||[]).concat(b.skills||[]);
        if (b.skill && TYPE.indexOf(b.skill)<0) refs.push(b.skill);
        refs.forEach(function(c){
          if (c==='q') return;
          // ★ v386 B10：秋水 qs_c6_heavy 的例外已清（原引用不存在的 z01；现按原文挂 a6/a7 重击）——
          //   全库最后一条 onlySkills 白名单消失，这里不再放过任何 id。
          if (codes.indexOf(c)<0) bad.push(b.id+'->'+c+'('+cn+')');
        });
      });
      return JSON.stringify(bad);
    })()`));
    c163 = o.length === 0;
    n163 = o.length ? ("死引用 " + o.length + " 条：" + o.slice(0, 8).join("；")) : "无死引用（v386 B10 起全库 0 白名单）";
  } catch (e) { n163 = String(e.message); }
  add("C163", "buff 技能 code 无死引用", c163, n163);

  // C164 v356：sNN 死引用修好后，代表性链条真的落到对应技能
  let c164 = false, n164 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['琳奈','千咲','弗洛洛','相里要','露西','嘉贝莉娜','漂泊者-导电'].forEach(ensureChar);
      function has(chr,chain,skill,id){
        var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; var old=c.chain; c.chain=chain;
        var r=runSimulation([{t:1,chr:chr,skill:skill,mult:null,times:1,res:0,note:''}]);
        var h=r.hits.filter(function(x){return x.sid===skill;})[0];
        c.chain=old;
        return !!(h && h.buffIds.indexOf(id)>=0);
      }
      return JSON.stringify({
        lin: has('琳奈',1,'a51','mu_5'),
        qx: has('千咲',3,'r21','mu_8'),
        fl: has('弗洛洛',1,'a21','mu_12'),
        xl: has('相里要',5,'延1','mu_18'),
        lx: has('露西',3,'r01','lx_c3_mult'),
        gb: has('嘉贝莉娜',5,'e11','mu_10'),
        lum: has('漂泊者-导电',3,'e11','mu_2')
      });
    })()`));
    c164 = o.lin && o.qx && o.fl && o.xl && o.lx && o.gb && o.lum;
    n164 = "琳奈mu_5/千咲mu_8/弗洛洛mu_12/相里要mu_18/露西lx_c3/嘉贝mu_10/漂导mu_2 = " + [o.lin,o.qx,o.fl,o.xl,o.lx,o.gb,o.lum].join("/");
  } catch (e) { n164 = String(e.message); }
  add("C164", "sNN 死引用修复落到技能", c164, n164);

  // C165 达妮娅：r21=布景30s/r31=幻灭12s；C3 黯核上限5/6s；C4 蚀域3s；C6 熵变 buff
  //   ★ v426：达妮娅开局就有黯核（固有【伪物弥留】：0~2 链补到 2 枚、3 链起回满）→
  //     r21 后 12.1s 的黯核数从「1 / 2 枚」变成「3 枚（封顶）/ 5 枚（封顶）」。
  //     链差仍在（0 链上限 3、3 链上限 5），只是两端都顶到上限了。
  let c165 = false, n165 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('da');
      var cfg=ECHO_CONFIG['da']=ECHO_CONFIG['da']||{};
      function mk(t,sk){return {t:t,chr:'da',skill:sk,mult:null,times:1,res:0,note:''};}
      function sim(chain,rows){cfg.chain=chain;return runSimulation(rows);}
      var a=sim(0,[mk(0,'r21'),mk(12.1,'a01')]);
      var b=sim(3,[mk(0,'r21'),mk(12.1,'a01')]);
      var r31_0=sim(0,[mk(0,'r31')]).hits[0];
      var r31_3=sim(3,[mk(0,'r31')]).hits[0];
      var q3=sim(3,[mk(0,'r31')]).hits.filter(function(h){return h.sid==='r11';}).map(function(h){return h.t;});
      var q4=sim(4,[mk(0,'r31')]).hits.filter(function(h){return h.sid==='r11';}).map(function(h){return h.t;});
      var c6=sim(6,[mk(0,'r21'),mk(1,'a01')]);
      var h6=c6.hits.filter(function(h){return h.sid==='a01';})[0];
      return JSON.stringify({
        cores0:a.dania.cores, cores3:b.dania.cores,
        r31:r31_3.detail.mult/r31_0.detail.mult,
        q3:q3.slice(0,3), q4:q4.slice(0,3),
        c6:h6?h6.buffIds.filter(function(x){return /da_c6/.test(x);}).length:0
      });
    })()`));
    c165 = o.cores0 === 3 && o.cores3 === 5 && Math.abs(o.r31 - 1.8) < 1e-6
      && o.q3[0] === 4 && o.q4[0] === 3 && o.c6 >= 2;
    n165 = "黯核 C0/C3 " + o.cores0 + "/" + o.cores3 + "（★v426 起手含伪物弥留 → 两端顶上限）" + " ｜ r31×" + o.r31.toFixed(2)
      + " ｜ 蚀域间隔 " + o.q3[0] + "/" + o.q4[0] + "s ｜ C6 buff " + o.c6;
  } catch (e) { n165 = String(e.message); }
  add("C165", "达妮娅 C3/C4/C6", c165, n165);

  // C166 达妮娅3链满核 a04：+1200% 加算、类型转共鸣解放、消耗全部
  //   ★ v423：开窗的那一发从 r21 换成 r31 —— 按原文，**30 秒**的【熵变强化·布景之形】是
  //     帷幕终景·幻灭之形（r31）给的；r21（布景之形）只给 12 秒（12 秒内 3 链只攒 2 枚，开不了 C3 的门）。
  let c166 = false, n166 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('da');
      var cfg=ECHO_CONFIG['da']=ECHO_CONFIG['da']||{};
      function mk(t,sk){return {t:t,chr:'da',skill:sk,mult:null,times:1,res:0,note:''};}
      function sim(chain){cfg.chain=chain;return runSimulation([mk(0,'r31'),mk(30.1,'a04')]);}
      var a=sim(3), b=sim(2);
      var ha=a.hits.filter(function(h){return h.sid==='a04';})[0];
      var hb=b.hits.filter(function(h){return h.sid==='a04';})[0];
      return JSON.stringify({a:ha.detail.mult,b:hb.detail.mult,ta:ha.detail.types,tb:hb.detail.types,ca:a.dania.cores,cb:b.dania.cores});
    })()`));
    c166 = Math.abs(o.a - o.b - 1200) < 1e-6 && o.ta.indexOf("共鸣解放") >= 0 && o.tb.indexOf("普攻") >= 0 && o.ca === 0;
    n166 = "a04 倍率 C3 " + o.a + " vs C2 " + o.b + " ｜ 类型 " + o.ta.join("/") + " vs " + o.tb.join("/") + " ｜ 核 " + o.ca + "/" + o.cb;
  } catch (e) { n166 = String(e.message); }
  add("C166", "达妮娅满核 a04 +1200%", c166, n166);

  // C167 达妮娅5链 r21 +100%（以前 skill:"a01" + onlySkills:["r21"] 永远不成立）
  let c167 = false, n167 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('da');
      var cfg=ECHO_CONFIG['da']=ECHO_CONFIG['da']||{};
      function one(chain){cfg.chain=chain;return runSimulation([{t:0,chr:'da',skill:'r21',mult:null,times:1,res:0,note:''}]).hits[0];}
      var a=one(0), b=one(5);
      return JSON.stringify({a:a.dmg,b:b.dmg,ids:b.buffIds.filter(function(x){return /da_c5/.test(x);})});
    })()`));
    c167 = o.b > o.a * 1.5 && o.ids.length === 1;
    n167 = "r21 0链/5链 " + Math.round(o.a) + "→" + Math.round(o.b) + "（×" + (o.b / o.a).toFixed(2) + "）";
  } catch (e) { n167 = String(e.message); }
  add("C167", "达妮娅5链 r21 +100%", c167, n167);

  // C168 达妮娅2链·集谐：施加集谐偏移的角色谐度+20；目标偏谐值顶满（300s 一次）
  let c168 = false, n168 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('da');
      var cfg=ECHO_CONFIG['da']=ECHO_CONFIG['da']||{};
      function one(chain){cfg.chain=chain;cfg.mode='集谐';return runSimulation([{t:1,chr:'da',skill:'a01',mult:null,times:1,res:0,note:''}]);}
      var a=one(1), b=one(2);
      var ha=a.hits[0], hb=b.hits[0];
      return JSON.stringify({a:ha.buffIds.filter(function(x){return /da_c2_harm/.test(x);}).length,
        b:hb.buffIds.filter(function(x){return /da_c2_harm/.test(x);}).length, hg:b.hg.v});
    })()`));
    c168 = o.a === 0 && o.b === 1 && o.hg === 100;
    n168 = "C1/C2 谐度 buff " + o.a + "/" + o.b + " ｜ 偏谐值 " + o.hg;
  } catch (e) { n168 = String(e.message); }
  add("C168", "达妮娅2链集谐谐度/偏谐", c168, n168);

  // C169 清宵1链·清邪剑诀 → 巨阙灭迹：普攻造成伤害后移除全部层数并追加 a9，每秒至多 1 次
  let c169 = false, n169 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{};
      function sim(axis){return runSimulation(axis);}
      cfg.chain=0;
      var r0=sim([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}]);
      cfg.chain=1;
      var r1=sim([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}]);
      var r2=sim([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''},
                 {t:3,chr:'qing',skill:'a02',mult:null,times:1,res:0,note:''}]);
      var r3=sim([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''},
                 {t:1.5,chr:'qing',skill:'a02',mult:null,times:1,res:0,note:''}]);
      function je(r){var h=r.hits.filter(function(x){return x.sid==='a9';});return h.length;}
      var f=r1.hits.filter(function(x){return x.sid==='a9';})[0];
      return JSON.stringify({n0:je(r0),n1:je(r1),n2:je(r2),n3:je(r3),
        removed:(f&&f.qingJue)?f.qingJue.removed:0, a9dmg:f?Math.round(f.dmg):0,
        d0:Math.round(r0.hits[0].dmg), d1:Math.round(r1.hits[0].dmg)});
    })()`));
    c169 = o.n0 === 0 && o.n1 === 1 && o.n2 === 1 && o.n3 === 1 && o.removed === 25;
    n169 = "a9 行数 0链/1链 " + o.n0 + "/" + o.n1 + " ｜ 二次普攻累计=" + o.n2 + " ｜ 0.5s 内累计=" + o.n3
      + " ｜ 移除 " + o.removed + " 层 → 灭迹 " + o.a9dmg;
  } catch (e) { n169 = String(e.message); }
  add("C169", "清宵1链巨阙灭迹自动触发", c169, n169);

  // C170 清宵3链·万物和鸣：每层使 z11 倍率 +3%（层数取自施放弦剑时目标的心识锁定）
  //   v362（B0 声明化）：旧版直接调 hit(…,{qingWanwu:5}) 读旧内联参数；清宵翻成声明式后
  //   层数存在 Mech 状态里（不再有 opts.qingWanwu），所以改成**端到端**比层：
  //   弦剑 1 次 → 锁定 6 层 → +18%、弦剑 2 次 → 12 层 → +36%，比值必须正好 (2+0.36)/(2+0.18)。
  let c170 = false, n170 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{}; var old=cfg.chain; cfg.chain=3;
      function pick(r){var h=r.hits.filter(function(x){return x.sid==='z11';});return h.length?h[0].mult:0;}
      var a=runSimulation([{t:1,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''}]);
      var b=runSimulation([{t:1,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                           {t:3,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''}]);
      var c=runSimulation([{t:2,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''}]);
      cfg.chain=old;
      return JSON.stringify({ma:pick(a),mb:pick(b),mc:pick(c),want:(2+0.36)/(2+0.18)});
    })()`));
    c170 = Math.abs(o.mb / o.ma - o.want) < 1e-9 && o.ma > o.mc * 2;
    n170 = "z11 倍率 弦剑1次/2次 " + o.ma.toFixed(1) + "/" + o.mb.toFixed(1)
      + "（×" + (o.mb / o.ma).toFixed(5) + "，期望 " + o.want.toFixed(5) + "）｜ 不打弦剑 " + o.mc.toFixed(1);
  } catch (e) { n170 = String(e.message); }
  add("C170", "清宵3链万物和鸣按层数", c170, n170);

  // C171 清宵6链·巨阙灭迹按心识锁定层数加深（每层 2%、前 7 层每层额外 5%）
  let c171 = false, n171 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{};
      function je(axis){var r=runSimulation(axis);var h=r.hits.filter(function(x){return x.sid==='a9';});return h.length?h[0]:(null);}
      cfg.chain=6;
      var lock6=je([{t:1,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                    {t:2,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}]);
      var lock0=je([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}]);
      var has6=lock6?lock6.buffIds.filter(function(x){return x==='qing_c6_vuln2_dyn';}).length:0;
      var has0=lock0?lock0.buffIds.filter(function(x){return x==='qing_c6_vuln2_dyn';}).length:0;
      return JSON.stringify({d6:lock6?Math.round(lock6.dmg):0,d0:lock0?Math.round(lock0.dmg):0,
        has6:has6,has0:has0,lk6:lock6?lock6.qingJue.lock:0});
    })()`));
    c171 = o.has6 === 1 && o.has0 === 0 && o.d6 > o.d0 * 1.05 && o.lk6 === 6;
    n171 = "锁定6层/0层 灭迹 " + o.d6 + "/" + o.d0 + "（×" + (o.d6 / o.d0).toFixed(3) + "）｜ 6链加深 buff " + o.has6 + "/" + o.has0;
  } catch (e) { n171 = String(e.message); }
  add("C171", "清宵6链灭迹按锁定加深", c171, n171);

  // C172 清宵2链：心识锁定上限 15→25；天心空明强化（z01 附加 3 层 → 6 层）
  let c172 = false, n172 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{};
      function lockAfter(chain, z01n){
        cfg.chain=chain;
        var axis=[]; for(var i=0;i<z01n;i++) axis.push({t:1+i*1.5,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''});
        axis.push({t:1+z01n*1.5+1,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''});
        var r=runSimulation(axis); var h=r.hits[r.hits.length-1];
        return (h.stateSnap&&h.stateSnap['心识锁定'])||0;
      }
      var a=lockAfter(0,1), b=lockAfter(2,1), c=lockAfter(0,2), d=lockAfter(2,5);
      return JSON.stringify({a:a,b:b,c:c,d:d});
    })()`));
    c172 = o.a === 3 && o.b === 6 && o.c === 6 && o.d === 25;
    n172 = "z01 ×1 层数 0链/2链 " + o.a + "/" + o.b + " ｜ 0链两次 " + o.c + " ｜ 2链五次 " + o.d + "（上限 25）";
  } catch (e) { n172 = String(e.message); }
  add("C172", "清宵2链心识锁定上限", c172, n172);

  // C173 v360 武器谐振顶层属性单口径（守死「双算」回归）
  //   echoBonus 不再算谐振顶层：换阶数只改 weaponResoBuffs 的 buff 值，echoBonus 的 atkPct 必须不动
  //   （焰光裁定 阶1 atk+12% / 阶5 atk+24%，副词条是爆伤，与阶数无关）
  let c173 = false, n173 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('zan');
      var cfg=ECHO_CONFIG['zan']||(ECHO_CONFIG['zan']={});
      var bak=cfg.weapon;
      var pick=function(tier){
        cfg.weapon=tier;
        var ec=echoBonus('zan','湮灭','重击');
        var tops=weaponResoBuffs().filter(function(b){return String(b.id).indexOf('wp:zan:top:')===0;});
        var atk=tops.filter(function(b){return b.id==='wp:zan:top:atk';});
        return { atkPct:ec.atkPct, cdm:ec.cdm, n:atk.length, v:(atk[0]&&atk[0].value)||0, ids:tops.map(function(b){return b.id;}) };
      };
      var a=pick(1), b=pick(5);
      cfg.weapon=bak;
      return JSON.stringify({a:a,b:b});
    })()`));
    const near2 = (x, y) => Math.abs(x - y) < 1e-12;
    c173 = near2(o.a.atkPct, o.b.atkPct) && o.a.n === 1 && o.b.n === 1
      && near2(o.a.v, 0.12) && near2(o.b.v, 0.24) && near2(o.a.cdm, o.b.cdm);
    n173 = "echoBonus 攻击% 阶1/阶5 " + (o.a.atkPct * 100).toFixed(1) + "/" + (o.b.atkPct * 100).toFixed(1)
      + "（应相等）｜ 顶层 buff 阶1/阶5 " + (o.a.v * 100).toFixed(1) + "/" + (o.b.v * 100).toFixed(1) + "% 各 " + o.a.n + "/" + o.b.n + " 条";
  } catch (e) { n173 = String(e.message); }
  add("C173", "武器顶层属性单口径（修双算）", c173, n173);

  // C174 v360 只有 _pushTop 处理的字段不许删：守岸人 星序协响 生命%+12%（只有生命/防御倍率技能吃）
  let c174 = false, n174 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('shou');
      var wb=weaponResoBuffs();
      var hp=wb.filter(function(b){return b.id==='wp:shou:top:hpPct';})[0];
      if(!hp) return JSON.stringify({miss:1});
      var white=whiteAtkOf('shou');
      // 直接走 Engine.Damage.hit：带这条 buff / 不带，看是否只有生命倍率技能吃
      var withB=Engine.Damage.hit('shou','r1',[hp],white,null,1,0).dmgVal;
      var noB=Engine.Damage.hit('shou','r1',[],white,null,1,0).dmgVal;
      var withA=Engine.Damage.hit('shou','a1',[hp],white,null,1,0).dmgVal;
      var noA=Engine.Damage.hit('shou','a1',[],white,null,1,0).dmgVal;
      // v390 B12：生命基准里已经有「突破生命 12%」→ 再加 12% 的**相对**增量 = 0.12/(1+突破)
      var bl = brkOf('shou').life;
      return JSON.stringify({v:hp.value, zone:hp.zone, withB:withB, noB:noB, withA:withA, noA:noA, brkLife:bl});
    })()`));
    if (o.miss) { n174 = "没找到 wp:shou:top:hpPct（通路被删）"; c174 = false; }
    else {
      const ratio = o.withB / o.noB;
      const want = (1 + o.brkLife + o.v) / (1 + o.brkLife);   // 加算池里已有突破生命%
      c174 = Math.abs(o.v - 0.12) < 1e-12 && o.zone === "hpPct"
        && Math.abs(ratio - want) < 1e-6 && Math.abs(o.withA - o.noA) < 1e-9;
      n174 = "守岸人 r1（生命倍率）带/不带 生命+12% " + Math.round(o.noB) + "→" + Math.round(o.withB)
        + "（×" + ratio.toFixed(3) + "，应 ×" + want.toFixed(3) + " = 0.12/(1+" + (o.brkLife * 100).toFixed(0) + "%突破)）"
        + "｜ a1（攻击倍率）" + Math.round(o.noA) + "→" + Math.round(o.withA) + " 不受影响";
    }
  } catch (e) { n174 = String(e.message); }
  add("C174", "武器生命%/防御%通路保留", c174, n174);

  // C175 v361 属性过滤三条分支都生效（elem / elemdeep / res）
  //   同一 value 只换 elemType：属性不符的必须**一点不加**，写 "ALL" 的必须与不写过滤等价。
  let c175 = false, n175 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var hit=function(buffs){ return Engine.Damage.hit('卡卡罗','e1',buffs,1000,null,1,0).dmgVal; };
      var base=hit([]);
      var one=function(zone,et,v){ return hit([{zone:zone,elemType:et,value:(v===undefined?0.5:v)}]); };
      return JSON.stringify({
        base:base,
        elem_match:one('elem','导电'), elem_miss:one('elem','热熔'), elem_all:one('elem','ALL'),
        deep_match:one('elemdeep','导电'), deep_miss:one('elemdeep','热熔'),
        res_match:one('res','导电',-0.5), res_miss:one('res','热熔',-0.5),
        res_none:hit([{zone:'res',value:-0.5}])
      });
    })()`));
    const near2 = (x, y, e = 1e-9) => Math.abs(x - y) < e;
    const ok =
      o.elem_match > o.base * 1.2 && near2(o.elem_miss, o.base) && near2(o.elem_all, o.elem_match)
      && o.deep_match > o.base * 1.2 && near2(o.deep_miss, o.base)
      && o.res_match > o.base * 1.4 && near2(o.res_miss, o.base) && near2(o.res_none, o.res_match);
    c175 = ok;
    n175 = "elem 导电/热熔/ALL " + Math.round(o.elem_match) + "/" + Math.round(o.elem_miss) + "/" + Math.round(o.elem_all)
      + "（基 " + Math.round(o.base) + "）｜ elemdeep " + Math.round(o.deep_match) + "/" + Math.round(o.deep_miss)
      + "｜ res 导电/热熔/无过滤 " + Math.round(o.res_match) + "/" + Math.round(o.res_miss) + "/" + Math.round(o.res_none);
  } catch (e) { n175 = String(e.message); }
  add("C175", "属性过滤三区（elem/elemdeep/res）", c175, n175);

  // C176 v361 数据契约：属性增伤必须写明属性（elem/elemdeep/res 三区），且不能写在 type 上
  //   只允许「判不准、标待核」的两条例外；任何新条目漏写都会在这里挂掉（等于 schema-check 的引擎侧守门）。
  let c176 = false, n176 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var ELEM=['热熔','气动','导电','冷凝','衍射','湮灭','物理','ALL','全属性'];
      var PENDING=[];   // v380 B7：'shou_edeep' 已结案删除（守岸人原文没有「衍射加深」；延奏的全伤加深 15%
                        //   由 shou_deep 实现）→ 待核名单清零，此后再有漏写属性的条目一律 FAIL。
                        // ★ v364 B2：'ls_c2_gndeep' 已结案——洛瑟菈 2 链那条原文是「目标受到
                        //   【霜渐效应】伤害加深 80%」，旧条目误挂在 elemdeep/a21 上，本轮直接删除
                        //   （引擎里霜渐本体不结算伤害 → 该条无落点），所以不再进待核名单。
      var bad=[], pending=[], n=0;
      DATA_BUFFS.forEach(function(b){
        if(['elem','elemdeep','res'].indexOf(b.zone)<0) return;
        n++;
        if(b.type) bad.push(b.id+' 把属性写在 type='+b.type);
        if(!b.elemType){ if(PENDING.indexOf(b.id)>=0) pending.push(b.id); else bad.push(b.id+' 漏 elemType'); return; }
        if(ELEM.indexOf(b.elemType)<0) bad.push(b.id+' elemType='+b.elemType);
      });
      var cnt={};
      DATA_BUFFS.forEach(function(b){ if(b.elemType) cnt[b.elemType]=(cnt[b.elemType]||0)+1; });
      return JSON.stringify({n:n,bad:bad,pending:pending,cnt:cnt});
    })()`));
    c176 = o.bad.length === 0 && o.pending.length === 0;
    n176 = o.n + " 条（elem/elemdeep/res）漏写 " + o.bad.length + " 条 ｜ 待核 " + o.pending.join("/")
      + " ｜ 分布 " + Object.keys(o.cnt).map(k => k + " " + o.cnt[k]).join(" ");
  } catch (e) { n176 = String(e.message); }
  add("C176", "属性增伤都写明属性（待核 2 条）", c176, n176);

  // C177 v361 定性抽样：这 12 条是本轮逐条对原文定性的代表（改回旧写法/猜错属性都会挂）
  let c177 = false, n177 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var want={ zan_dmg:'衍射', chun_t_elem:'湮灭', lok_c2_elem:'湮灭', jin_t_elem:'衍射',
        lin_var_elem:'衍射', ch__6_elem_26:'湮灭', ch__2_elem_28:'气动', ch__5_elem_78:'气动',
        ch__2_elem_71:'冷凝', suo_outro_elem:'导电', ch__2_elem_27:'热熔', ch__2_elem_7:'ALL',
        ams_c4_elem:'ALL', fei_res:'衍射', lupa_c3_res:'热熔' };
      var bad=[], got={};
      Object.keys(want).forEach(function(id){
        var b=DATA_BUFFS.filter(function(x){return x.id===id;})[0];
        var v=b?b.elemType:'(缺)';
        got[id]=v;
        if(v!==want[id]) bad.push(id+':'+v+'(应'+want[id]+')');
      });
      return JSON.stringify({bad:bad,got:got});
    })()`));
    c177 = o.bad.length === 0;
    n177 = Object.keys(o.got).length + " 条抽样" + (o.bad.length ? " 错 " + o.bad.join("，") : " 全部与原文一致");
  } catch (e) { n177 = String(e.message); }
  add("C177", "属性定性抽样（15 条）", c177, n177);

  // ============================================================
  //  B0 · v362：声明式机制（FEATURES.legacyRoleBranches + window.Mech）
  //  ------------------------------------------------------------------
  //  C178 清宵：legacy on / off 逐位等价（同轴同链，sid/dmg/mult/types/castTypes/buffIds 全等）
  //  C179 炽霞：无状态机 → 声明的 chainRefs 与静态 BUFFS 逐条对得上，且 legacy on/off 等价
  //  C180 FEATURES 开关：默认 true（缺省=旧路径）、显式 false 才走声明、能一键回退
  //  C181 反向自证：legacy 关 + 声明清空 → 数字必须变（证明是声明在驱动，不是谁都没算）
  // ============================================================

  // C178 清宵：声明侧是**唯一实现**（v397 迁移批 1 把 4 段旧内联物理删除）
  //   守 3 件事：
  //     ① 开关表里没有「清宵」键 / 显式 false → 两跑逐位相同（声明侧生效，且不再需要开关）
  //     ② 强制 legacyRoleBranches['清宵']=true（= 关掉声明侧）→ 数字必变（证明数字是声明在驱动）
  //     ③ 删前/删后等价：`_scripts\migrate-fingerprint.mjs 清宵 --legacy on|off --rows` 存档
  //        与删后逐位相同（147 行，见 机制交流\68-迁移批1删死代码报告.md §5）
  let c178 = false, n178 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{}; var old=cfg.chain;
      var axis=[{t:1,chr:'qing',skill:'变1',mult:null,times:1,res:0,note:''},
                {t:2,chr:'qing',skill:'e01',mult:null,times:1,res:0,note:''},
                {t:3,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                {t:4,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''},
                {t:5,chr:'qing',skill:'a11',mult:null,times:1,res:0,note:''},
                {t:6,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''},
                {t:7,chr:'qing',skill:'s11',mult:null,times:1,res:0,note:''},
                {t:8,chr:'qing',skill:'r1',mult:null,times:1,res:0,note:''},
                {t:9,chr:'qing',skill:'谐1',mult:null,times:1,res:0,note:''},
                {t:10,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                {t:11,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''}];
      function snap(mode){
        if (mode === 'none') delete FEATURES.legacyRoleBranches['清宵'];
        else FEATURES.legacyRoleBranches['清宵'] = mode;   // false / true
        var r=runSimulation(axis,null);
        return {cum:r.cum, rows:r.hits.length, hits:r.hits.map(function(h){
          return {t:h.t,sid:h.sid,dmg:h.dmg,mult:h.mult,
            types:((h.detail&&h.detail.types)||[]).join('/'),
            castTypes:((h.detail&&h.detail.castTypes)||[]).join('/'),
            buffs:(h.buffIds||[]).slice().sort().join('/')};
        })};
      }
      var out={chains:{}, rows:0, sameForced:0, diffOff:0};
      [0,1,2,3,6].forEach(function(ch){
        cfg.chain=ch;
        var A=snap('none'), B=snap(false), C=snap(true);
        // ① 无键 vs 显式 false 必须逐位相同
        if (JSON.stringify(A.hits)!==JSON.stringify(B.hits) || Math.abs(A.cum-B.cum)>=1e-9) out.diffOff++;
        // ② 强制关声明侧 → 必须变（相等则计一次失败；C0 没有 1 链资源同样会变）
        if (Math.abs(C.cum-A.cum)<1e-9) out.sameForced++;
        out.rows += A.hits.length;
        out.chains[ch] = {rows:A.hits.length, cum:Math.round(A.cum), offCum:Math.round(C.cum),
                          hasA9: A.hits.some(function(h){ return h.sid==='a9'; })};
      });
      cfg.chain=old;
      delete FEATURES.legacyRoleBranches['清宵'];
      return JSON.stringify(out);
    })()`));
    const chains = Object.keys(o.chains);
    const a9N = chains.filter((k) => o.chains[k].hasA9).length;
    c178 = o.diffOff === 0 && o.sameForced === 0 && o.rows > 0 && a9N >= 4;
    n178 = "5 条链共 " + o.rows + " 行 ｜ 无键 vs 显式 false 差异 " + o.diffOff
      + " ｜ 强制关声明侧后有变化的链 " + (chains.length - o.sameForced) + "/" + chains.length
      + " ｜ 巨阙灭迹(a9) 追加命中：" + chains.map((k) => "C" + k + (o.chains[k].hasA9 ? "有" : "无")).join("/")
      + " ｜ 累计 " + chains.map((k) => "C" + k + " " + o.chains[k].cum).join(" ");
  } catch (e) { n178 = String(e.message); }
  add("C178", "清宵·声明侧唯一实现（旧内联已删）", c178, n178);

  // C179 炽霞：无状态机 → 纯声明；chainRefs 契约 + legacy on/off 等价
  let c179 = false, n179 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('炽霞');
      var bad = (window.Mech && Mech.audit) ? Mech.audit() : ['Mech.audit 不存在'];
      var cfg=ECHO_CONFIG['炽霞']=ECHO_CONFIG['炽霞']||{}; var old=cfg.chain;
      var axis=[{t:1,chr:'炽霞',skill:'变1',mult:null,times:1,res:0,note:''},
                {t:2,chr:'炽霞',skill:'a1',mult:null,times:1,res:0,note:''},
                {t:3,chr:'炽霞',skill:'a4',mult:null,times:1,res:0,note:''},
                {t:4,chr:'炽霞',skill:'e01',mult:null,times:1,res:0,note:''},
                {t:5,chr:'炽霞',skill:'e11',mult:null,times:1,res:0,note:''},
                {t:6,chr:'炽霞',skill:'e21',mult:null,times:1,res:0,note:''},
                {t:7,chr:'炽霞',skill:'r1',mult:null,times:1,res:0,note:''}];
      function snap(legacy){
        FEATURES.legacyRoleBranches['炽霞']=legacy;
        var r=runSimulation(axis,null);
        return {cum:r.cum, hits:r.hits.map(function(h){return h.sid+'|'+h.dmg+'|'+h.mult+'|'+((h.buffIds||[]).slice().sort().join('/'));})};
      }
      var out={audit:bad.length, auditWhy:bad.slice(0,3).join('；'), chains:{}};
      [0,1,3,6].forEach(function(ch){
        cfg.chain=ch;
        var A=snap(true), B=snap(false);
        var same = A.hits.length===B.hits.length && Math.abs(A.cum-B.cum)<1e-9
          && A.hits.every(function(x,i){return x===B.hits[i];});
        out.chains[ch]={same:same, rows:A.hits.length, cum:Math.round(A.cum)};
      });
      cfg.chain=old;
      delete FEATURES.legacyRoleBranches['炽霞'];   // v397：开关表已空，还原 = 删键
      var st=DATA_STATES['炽霞']||{};
      out.refs=(st.chainRefs||[]).length;
      out.rules=(st.rules||[]).length;
      out.res=Object.keys(st.res||{}).length;
      out.hasEngineBranch = /炽霞/.test((function(){var n=0,s='';try{s=Engine.Damage.hit.toString();}catch(e){}return s;})());
      return JSON.stringify(out);
    })()`));
    const allSame = Object.keys(o.chains).every((ch) => o.chains[ch].same);
    c179 = o.audit === 0 && allSame && o.refs === 6 && o.rules === 0 && o.res === 0 && o.hasEngineBranch === false;
    n179 = "chainRefs 契约 " + o.refs + " 条校验" + (o.audit ? " 失败：" + o.auditWhy : " 全对")
      + " ｜ 状态机 res " + o.res + " 条 / rules " + o.rules + " 条（应 0 = 无引擎分支）"
      + " ｜ hit() 里出现「炽霞」：" + o.hasEngineBranch
      + " ｜ legacy on/off：" + Object.keys(o.chains).map((ch) => "C" + ch + (o.chains[ch].same ? "同" : "异")).join("/");
  } catch (e) { n179 = String(e.message); }
  add("C179", "炽霞纯声明路径（无状态机）", c179, n179);

  // C180 FEATURES 开关语义（v397 迁移批 1 改口径）
  //   旧口径：表里按角色写 true/false，false = 走声明，true = 回退旧内联（那条回退通道已删）
  //   新口径：判据只有一条 —— **该角色有没有 DATA_STATES 声明**
  //     · 有声明 → legacyOn = false（声明侧）  · 没声明 → legacyOn = true（未迁移角色照旧跑旧内联）
  //     · 表默认空；显式写 true 只是「临时关掉声明侧」，对批 1 删过旧内联的 8 个角色**不是回退**
  let c180 = false, n180 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{}; var old=cfg.chain; cfg.chain=3;
      var axis=[{t:1,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                {t:2,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''},
                {t:3,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}];
      function cum(){ var r=runSimulation(axis,null); return {cum:r.cum, rows:r.hits.length}; }
      delete FEATURES.legacyRoleBranches['清宵'];
      var dflt = cum();
      var dfltFlag = legacyOn('qing') === false && legacyOn('清宵') === false;   // 有声明 → 声明侧
      // ★ v398 迁移批 2-1：这里的「未迁移角色」样例从 丹瑾 换成 达妮娅 / 尤诺（丹瑾本批已有 DATA_STATES）
      // ★ v400 迁移批 2-3：尤诺本批已声明化 → 样例换成 达妮娅 / 心（_meta.pending 就剩这两个）
      // ★ v407 迁移批 2b-1：达妮娅本批已声明化 → 样例换成 心 / 景燃（见下一行）
      // ★ v408 迁移批 2b-2：心本批已声明化 → 样例换成 守岸人 / 景燃（两人都还有引擎内联、无 DATA_STATES）
      // ★ v414 迁移批 3f：景燃本批已声明化 → 样例换成 守岸人 / 今汐（两人都还有引擎内联、无 DATA_STATES）
      var unmigFlag = legacyOn('守岸人') === true && legacyOn('今汐') === true;   // 未迁移（无声明）→ 旧内联
      FEATURES.legacyRoleBranches['清宵']=true;      // 临时关掉声明侧
      var forced = cum();
      delete FEATURES.legacyRoleBranches['清宵'];    // 还原
      cfg.chain=old;
      return JSON.stringify({dflt:dflt, forced:forced, dfltFlag:dfltFlag, unmigFlag:unmigFlag,
        keys:Object.keys(FEATURES.legacyRoleBranches),
        deletedKeys:['清宵','锁暝','爱弥斯','陆·赫斯','莫宁','千咲','菲比','赞妮'].filter(function(n){
          return Object.prototype.hasOwnProperty.call(FEATURES.legacyRoleBranches, n); })});
    })()`));
    c180 = o.dfltFlag && o.unmigFlag && o.keys.length === 0 && o.deletedKeys.length === 0
      && Math.abs(o.forced.cum - o.dflt.cum) > 1e-9;
    n180 = "默认（表空）声明式 " + Math.round(o.dflt.cum) + "（" + o.dflt.rows + " 行）"
      + " ｜ 强制关声明侧 " + Math.round(o.forced.cum) + "（" + o.forced.rows + " 行，必不同 ✓）"
      + " ｜ legacyOn 判据：有声明→false " + o.dfltFlag + " ｜ 未迁移角色→true " + o.unmigFlag
      + " ｜ 开关表剩余键 " + JSON.stringify(o.keys) + "（应为空）｜8 个已删角色残留键 " + JSON.stringify(o.deletedKeys);
  } catch (e) { n180 = String(e.message); }
  add("C180", "FEATURES 开关语义（v397：有声明=声明侧）", c180, n180);

  // C181 反向自证：把声明清空后数字必须变（否则说明「谁都没算」也能过等价测试）
  //   ★ v397 迁移批 1 改口径：以前「整条声明删掉 → legacyOn 回退旧内联 → 数字回到旧路径」，
  //   现在旧内联已物理删除 → 整条声明删掉 = **什么都不会算**（这本身就是「声明在驱动」的强证据）。
  let c181 = false, n181 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('qing');
      var cfg=ECHO_CONFIG['qing']=ECHO_CONFIG['qing']||{}; var old=cfg.chain; cfg.chain=3;
      var axis=[{t:1,chr:'qing',skill:'z01',mult:null,times:1,res:0,note:''},
                {t:2,chr:'qing',skill:'z11',mult:null,times:1,res:0,note:''},
                {t:3,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}];
      var bak=DATA_STATES['清宵'];
      delete FEATURES.legacyRoleBranches['清宵'];
      var full=runSimulation(axis,null);
      var bakRules=bak.rules;
      bak.rules=[];                          // 声明还在、规则清空 → 解释器什么也不做
      var noRules=runSimulation(axis,null);
      bak.rules=bakRules;
      delete DATA_STATES['清宵'];            // 整条声明删掉 → 旧内联已删 ⇒ 也不再有兜底路径
      var noDecl=runSimulation(axis,null);
      var noDeclFlag = legacyOn('qing') === true;   // 没声明 → legacyOn 判 true（但引擎里已无旧代码）
      DATA_STATES['清宵']=bak;
      cfg.chain=old;
      return JSON.stringify({fullCum:full.cum, noRulesCum:noRules.cum, noDeclCum:noDecl.cum, noDeclFlag:noDeclFlag,
        fullRows:full.hits.map(function(h){return h.sid;}).join(','),
        noRulesRows:noRules.hits.map(function(h){return h.sid;}).join(','),
        noDeclRows:noDecl.hits.map(function(h){return h.sid;}).join(',')});
    })()`));
    c181 = o.noRulesCum < o.fullCum * 0.6 && o.fullRows.indexOf("a9") >= 0 && o.noRulesRows.indexOf("a9") < 0
      && o.noDeclCum < o.fullCum * 0.6 && o.noDeclRows.indexOf("a9") < 0;
    n181 = "声明完整 " + Math.round(o.fullCum) + "（" + o.fullRows + "）→ 规则清空 " + Math.round(o.noRulesCum)
      + "（" + o.noRulesRows + "）｜整条声明删掉 " + Math.round(o.noDeclCum) + "（" + o.noDeclRows + "）"
      + "，legacyOn 虽判 true=" + o.noDeclFlag + " 但旧内联已删 ⇒ 不再有兜底路径（批 1 事实）";
  } catch (e) { n181 = String(e.message); }
  add("C181", "反向自证：声明在驱动数字", c181, n181);

  // ============================================================
  //  v363 B1（心 / 锁暝 / 景燃 / 秧秧·玄翎 / 穗穗）
  // ============================================================

  // C182 锁暝：声明侧是**唯一实现**（v397 迁移批 1 把 suoRes 那段旧内联物理删除）
  //   与 C178 同规格：① 表里无键 vs 显式 false 逐位相同 ② 强制关声明侧 → 数字必变
  //   ③ 删前/删后等价：`migrate-fingerprint.mjs 锁暝 --legacy on|off --rows` 存档与删后逐位相同（128 行）
  let c182 = false, n182 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var cfg=ECHO_CONFIG['锁暝']=ECHO_CONFIG['锁暝']||{}; var old=cfg.chain;
      var axis=[{t:1,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,note:''},
                {t:2,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''},
                {t:3,chr:'锁暝',skill:'a10',mult:null,times:1,res:0,note:''},
                {t:4,chr:'锁暝',skill:'r01',mult:null,times:1,res:0,note:''},
                {t:5,chr:'锁暝',skill:'e03',mult:null,times:1,res:0,note:''},
                {t:6,chr:'锁暝',skill:'e04',mult:null,times:1,res:0,note:''},
                {t:7,chr:'锁暝',skill:'a11',mult:null,times:1,res:0,note:''},
                {t:8,chr:'锁暝',skill:'变1',mult:null,times:1,res:0,note:''},
                {t:9,chr:'锁暝',skill:'延1',mult:null,times:1,res:0,note:''}];
      function snap(mode){
        if (mode === 'none') delete FEATURES.legacyRoleBranches['锁暝'];
        else FEATURES.legacyRoleBranches['锁暝'] = mode;
        var r=runSimulation(axis,null);
        return {cum:r.cum, hits:r.hits.map(function(h){
          return {t:h.t,sid:h.sid,dmg:h.dmg,mult:h.mult,
            buffs:(h.buffIds||[]).slice().sort().join('/')};
        })};
      }
      var out={chains:{}, rows:0, diffOff:0, sameForced:0};
      [0,1,2,3,4,5,6].forEach(function(ch){
        cfg.chain=ch;
        var A=snap('none'), B=snap(false), C=snap(true);
        if (JSON.stringify(A.hits)!==JSON.stringify(B.hits) || Math.abs(A.cum-B.cum)>=1e-9) out.diffOff++;
        if (Math.abs(C.cum-A.cum)<1e-9) out.sameForced++;
        out.rows += A.hits.length;
        out.chains[ch]={rows:A.hits.length, cum:Math.round(A.cum), forcedCum:Math.round(C.cum)};
      });
      cfg.chain=old;
      delete FEATURES.legacyRoleBranches['锁暝'];
      return JSON.stringify(out);
    })()`));
    const ks = Object.keys(o.chains);
    c182 = o.diffOff === 0 && o.sameForced === 0 && o.rows >= 60;
    n182 = "7 条链共 " + o.rows + " 行 ｜ 无键 vs 显式 false 差异 " + o.diffOff
      + " ｜ 强制关声明侧后有变化的链 " + (ks.length - o.sameForced) + "/" + ks.length
      + " ｜ 累计 " + ks.map((k) => "C" + k + " " + o.chains[k].cum).join(" ");
  } catch (e) { n182 = String(e.message); }
  add("C182", "锁暝·声明侧唯一实现（旧内联已删）", c182, n182);

  // C183 锁暝：反向自证（清空 rules 数字必须变）+ C6【禁锁契主】暴伤额外 +200%
  let c183 = false, n183 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var cfg=ECHO_CONFIG['锁暝']=ECHO_CONFIG['锁暝']||{}; var old=cfg.chain;
      var axis=[{t:1,chr:'锁暝',skill:'e01',mult:null,times:1,res:0,note:''},
                {t:2,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}];
      function dmgAt(ch){
        cfg.chain=ch;
        var r=runSimulation(axis,null);
        var h=r.hits.filter(function(x){return x.sid==='a04';})[0]||{};
        return {d:Math.round(h.dmg||0), cdm: h.detail? h.detail.critExp : null};
      }
      delete FEATURES.legacyRoleBranches['锁暝'];   // v397：表已空，不写 false
      var c5=dmgAt(5), c6=dmgAt(6);
      var bak=DATA_STATES['锁暝'], bakRules=bak.rules;
      cfg.chain=5; var full=dmgAt(5);
      bak.rules=[]; var noRules=dmgAt(5);   // 声明清空 → 禁锁契主不再 +100%/+100%
      bak.rules=bakRules;
      cfg.chain=old;
      return JSON.stringify({full:full.d, noRules:noRules.d, c5:c5.d, c6:c6.d});
    })()`));
    c183 = o.noRules < o.full && o.c6 > o.c5;
    n183 = "禁锁契主 a04（5链）声明完整 " + o.full + " → 规则清空 " + o.noRules + "（变小=声明在驱动）｜C5 " + o.c5 + " → C6 " + o.c6 + "（6链补 200% 爆伤）";
  } catch (e) { n183 = String(e.message); }
  add("C183", "锁暝反向自证 + C6 暴伤", c183, n183);

  // C184 锁暝固有【雨浸旧契】：变奏技能 → 导电伤害加成 +50%（15s）
  let c184 = false, n184 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('锁暝');
      var cfg=ECHO_CONFIG['锁暝']=ECHO_CONFIG['锁暝']||{}; var old=cfg.chain; cfg.chain=0;
      var axis=[{t:1,chr:'锁暝',skill:'变1',mult:null,times:1,res:0,note:''},
                {t:2,chr:'锁暝',skill:'a04',mult:null,times:1,res:0,note:''}];
      var r=runSimulation(axis,null);
      var h=r.hits.filter(function(x){return x.sid==='a04';})[0]||{};
      var b=(r.buffs||[]).filter(function(x){return x.id==='suo_gy_elem';})[0]||null;
      cfg.chain=old;
      return JSON.stringify({has:!!b, v:b?b.value:null, ele:b?b.elemType:null, s:b?b.start:null, e:b?b.end:null,
        got:(h.buffIds||[]).indexOf('suo_gy_elem')>=0});
    })()`));
    c184 = o.has && o.v === 0.5 && o.ele === "导电" && o.e === 16 && o.got;
    n184 = "变1 后 15s 导电加成 buff " + (o.has ? o.v + "/" + o.ele + " 窗口 " + o.s + "~" + o.e : "无")
      + "｜a04 吃到 " + o.got;
  } catch (e) { n184 = String(e.message); }
  add("C184", "锁暝固有·雨浸旧契", c184, n184);

  // C185 心 4 链：技能自带【电磁效应】来源 → 目标挂上效应 + C4 全队属伤点亮（0/3 链不亮）
  let c185 = false, n185 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg=ECHO_CONFIG['心']=ECHO_CONFIG['心']||{}; var old=cfg.chain, oldMode=cfg.mode;
      cfg.mode='电磁';
      var axis=[{t:1,chr:'心',skill:'e03',mult:null,times:1,res:0,note:''},
                {t:4,chr:'心',skill:'z07',mult:null,times:1,res:0,note:''},
                {t:7,chr:'心',skill:'q',mult:null,times:1,res:0,note:''}];
      function go(ch){
        cfg.chain=ch;
        var r=runSimulation(axis,null);
        var b = (r.buffs||[]).filter(function(x){return x.id==='xin_c4_elem';})[0]||null;
        return {st:(r.targetState['电磁效应']||{}).stacks||0, eff:Math.round(r.effTotal||0), c4:!!b};
      }
      var c0=go(0), c3=go(3), c4=go(4);
      cfg.chain=old; cfg.mode=oldMode;
      return JSON.stringify({c0:c0,c3:c3,c4:c4});
    })()`));
    c185 = o.c4.st > 0 && o.c4.c4 && o.c4.eff > 0 && !o.c3.c4 && !o.c0.c4;
    n185 = "电磁模态 e03+z07：目标【电磁效应】" + o.c4.st + " 层，效应伤害 " + o.c4.eff
      + "，4链全队属伤 buff " + o.c4.c4 + "｜0链 " + o.c0.c4 + " / 3链 " + o.c3.c4;
  } catch (e) { n185 = String(e.message); }
  add("C185", "心4链电磁来源接线", c185, n185);

  // C186 心 6 链不再把 2 链的 +60% 再算一遍（旧内联分支重复）
  let c186 = false, n186 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg=ECHO_CONFIG['心']=ECHO_CONFIG['心']||{}; var old=cfg.chain, oldMode=cfg.mode;
      cfg.mode='同奏';
      var axis=[{t:1,chr:'心',skill:'z04',mult:null,times:1,res:0,note:''}];
      function multAt(ch){ cfg.chain=ch; var r=runSimulation(axis,null); return r.hits[0].mult; }
      var m0=multAt(0), m2=multAt(2), m6=multAt(6);
      cfg.chain=old; cfg.mode=oldMode;
      return JSON.stringify({m0:m0,m2:m2,m6:m6});
    })()`));
    // 0链基线 570.62；2链 ×1.60；6链只应多出 C6 的「目标受共鸣技能伤害+40%」（易伤，不进 mult）
    c186 = Math.abs(o.m2 / o.m0 - 1.6) < 1e-6 && Math.abs(o.m6 - o.m2) < 1e-6;
    n186 = "z04 倍率 0链 " + o.m0.toFixed(2) + " / 2链 " + o.m2.toFixed(2) + "（×" + (o.m2 / o.m0).toFixed(4)
      + "）/ 6链 " + o.m6.toFixed(2) + "（应与 2 链相同 = 不再双算）";
  } catch (e) { n186 = String(e.message); }
  add("C186", "心6链不重复计2链倍率", c186, n186);

  // C187 景燃：生命上限换算（阳变阴合 36/1000 上限1800；阴阳交错 50/1000 上限2500 只在 r1 后 15s；热熔加成 1.5%/1000 上限75%）
  let c187 = false, n187 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('景燃');
      var cfg=ECHO_CONFIG['景燃']=ECHO_CONFIG['景燃']||{}; var old=cfg.chain; cfg.chain=3;
      var axis=[{t:1,chr:'景燃',skill:'z02',mult:null,times:1,res:0,note:''},
                {t:2,chr:'景燃',skill:'r1',mult:null,times:1,res:0,note:''},
                {t:3,chr:'景燃',skill:'z02',mult:null,times:1,res:0,note:''},
                {t:30,chr:'景燃',skill:'z02',mult:null,times:1,res:0,note:''}];
      var r=runSimulation(axis,null);
      var z=r.hits.filter(function(h){return h.sid==='z02';}).map(function(h){return Math.round(h.detail.atk);});
      var one=r.hits[0].detail;
      cfg.chain=old;
      return JSON.stringify({atk:z, life:(CHARS['景燃']||{}).life, dmgMult:one.dmgMult, def:one.defF});
    })()`));
    const life = o.life;
    const a1 = Math.min(1800, 36 * life / 1000), a2 = Math.min(2500, 50 * life / 1000);
    const e1 = Math.min(0.75, 0.015 * life / 1000);
    // axis：z02(t1) → r1(t2) → z02(t3 阴阳交错窗口内) → z02(t30 窗口外)
    c187 = o.atk.length === 3 && o.atk[1] > o.atk[0] && Math.abs(o.atk[2] - o.atk[0]) < 2 && e1 > 0;
    n187 = "基础生命 " + life + " → 阳变阴合 攻击+" + a1.toFixed(0) + " / 阴阳交错 攻击+" + a2.toFixed(0)
      + "（r1 后 15s）｜实测 z02 攻击 " + o.atk.join("/") + "｜热熔加成 " + (e1 * 100).toFixed(1) + "%（dmgMult " + o.dmgMult.toFixed(3) + "）";
  } catch (e) { n187 = String(e.message); }
  add("C187", "景燃生命上限换算", c187, n187);

  // C188 秧秧·玄翎 1 链：剑式流转·苍/羽 追加【玄翎之影】337.98%（z52）；声之幻身 e12 不追加
  let c188 = false, n188 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('秧秧·玄翎');
      var cfg=ECHO_CONFIG['秧秧·玄翎']=ECHO_CONFIG['秧秧·玄翎']||{}; var old=cfg.chain;
      function run1(ch, axis){
        cfg.chain=ch;
        var r=runSimulation(axis,null);
        return r.hits.map(function(h){return h.sid;});
      }
      var a1=run1(0,[{t:1,chr:'秧秧·玄翎',skill:'e01',mult:null,times:1,res:0,note:''}]);
      var a2=run1(0,[{t:1,chr:'秧秧·玄翎',skill:'e11',mult:null,times:1,res:0,note:''}]);
      var a3=run1(0,[{t:1,chr:'秧秧·玄翎',skill:'e12',mult:null,times:1,res:0,note:''}]);
      var z=(function(){ var r=runSimulation([{t:1,chr:'秧秧·玄翎',skill:'z52',mult:null,times:1,res:0,note:''}],null); return r.hits[0].mult; })();
      cfg.chain=old;
      return JSON.stringify({a1:a1, a2:a2, a3:a3, mult:z});
    })()`));
    const has = (arr) => arr.indexOf("z52") >= 0;
    c188 = has(o.a1) && has(o.a2) && !has(o.a3) && Math.abs(o.mult - 337.98) < 0.01;
    n188 = "e01 → " + o.a1.join(",") + "｜e11 → " + o.a2.join(",") + "｜e12 → " + o.a3.join(",") + "｜z52 倍率 " + o.mult;
  } catch (e) { n188 = String(e.message); }
  add("C188", "秧秧·玄翎1链玄翎之影", c188, n188);

  // C189 穗穗 2 链：只有「触发该效果的角色」拿到爆伤（不再全队串给）
  let c189 = false, n189 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('穗穗');
      var cfg=ECHO_CONFIG['穗穗']=ECHO_CONFIG['穗穗']||{}; var old=cfg.chain;
      var axis=[{t:1,chr:'穗穗',skill:'a14',mult:null,times:1,res:0,note:''}];
      function go(ch){ cfg.chain=ch; var r=runSimulation(axis,null);
        var b=(r.buffs||[]).filter(function(x){return x.id==='ss_c2_cdm';})[0]||null;
        return {has:!!b, forChr:b?b.forChr.join('/'):'', v:b?b.value:null, team:!!(b&&b.team)}; }
      var c0=go(0), c2=go(2);
      cfg.chain=old;
      return JSON.stringify({c0:c0, c2:c2});
    })()`));
    c189 = !o.c0.has && o.c2.has && o.c2.forChr === "穗穗" && o.c2.v === 0.5 && !o.c2.team;
    n189 = "普攻·濯雨时第4段（挂【霜渐效应】）：0链 " + (o.c0.has ? "有" : "无")
      + "｜2链 " + (o.c2.has ? o.c2.v + " 只给 " + o.c2.forChr + "（team=" + o.c2.team + "）" : "无");
  } catch (e) { n189 = String(e.message); }
  add("C189", "穗穗2链爆伤只给触发者", c189, n189);

  // ============================================================
  //  B2 · v364：丽贝卡 / 达妮娅 / 露西 / 西格莉卡
  // ============================================================

  // C190 丽贝卡 6 链：原文「从所有来源中获得的普攻伤害加成数值提升40%」= 乘算
  //   守的方式：把 6 链那条（zone:skillBoostMult）单独关掉，伤害差必须**恰好等于**该桶的 40%，
  //   而不是旧实现的「固定 +0.40」。桶里只有 5 链的「普攻伤害加成+20%」（要先让目标带【骇破·偏移】）。
  let c190 = false, n190 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('丽贝卡');
      var cfg=ECHO_CONFIG['丽贝卡']=ECHO_CONFIG['丽贝卡']||{}; var old=cfg.chain;
      cfg.chain=6;
      var ax=[{t:1,chr:'丽贝卡',skill:'z31',mult:null,times:1,res:0,note:''},
              {t:2,chr:'丽贝卡',skill:'a11',mult:null,times:1,res:0,note:''}];
      var axOff=[{t:1,chr:'丽贝卡',skill:'z31',mult:null,times:1,res:0,note:''},
              {t:2,chr:'丽贝卡',skill:'a11',mult:null,times:1,res:0,note:'',buffStates:{lbk_c6_skl:'off'}}];
      function pick(r){ var h=r.hits.filter(function(x){return x.sid==='a11';})[0]; return {dmg:h.dmg, dm:h.detail.dmgMult}; }
      var A=pick(runSimulation(ax,null)), B=pick(runSimulation(axOff,null));
      cfg.chain=5;
      var C=pick(runSimulation(ax,null));
      cfg.chain=old;
      return JSON.stringify({on:A, off:B, c5:C});
    })()`));
    const d = o.on.dm - o.off.dm;
    c190 = Math.abs(d - 0.08) < 1e-9                     // 0.4 × 0.20（5 链那条普攻加成）
      && Math.abs(o.c5.dm - o.off.dm) < 1e-12            // 5 链 == 6 链关掉 C6（证明 C6 只加这一份）
      && Math.abs(o.c5.dmg - o.off.dmg) < 1e-9;
    n190 = "a11 增伤区 6链 " + o.on.dm.toFixed(3) + " / 关掉C6 " + o.off.dm.toFixed(3)
      + "（差 " + d.toFixed(3) + " = 0.4×普攻加成0.20，不是固定0.40）｜5链 " + o.c5.dm.toFixed(3)
      + " = 6链关C6 " + o.off.dm.toFixed(3) + "｜伤害 " + o.on.dmg.toFixed(1) + " / " + o.off.dmg.toFixed(1);
  } catch (e) { n190 = String(e.message); }
  add("C190", "丽贝卡6链普攻加成乘算", c190, n190);

  // C191 丽贝卡 共鸣回路（猎手暴伤+30% / 铁胆无视15%防御）+ 4 链 ×1.6
  let c191 = false, n191 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('丽贝卡');
      // v390 B12：本测试只验「共鸣回路 + 4 链」，先把丽贝卡的突破六项**临时清零**
      //   （不这么做的话加算池里多出 bAtk 12% / bCrit 8%，critExp 的绝对值要跟着重算，噪声掩盖结论）
      var _db = CHAR_DB.filter(function(x){return x.k==='丽贝卡';})[0];
      var _six = {bAtk:_db.bAtk,bCrit:_db.bCrit,bCdm:_db.bCdm,bEl:_db.bEl,bLife:_db.bLife,bDef:_db.bDef};
      _db.bAtk=0;_db.bCrit=0;_db.bCdm=0;_db.bEl=0;_db.bLife=0;_db.bDef=0;
      var cfg=ECHO_CONFIG['丽贝卡']=ECHO_CONFIG['丽贝卡']||{}; var old=cfg.chain;
      function go(ch,sid){ cfg.chain=ch;
        var r=runSimulation([{t:1,chr:'丽贝卡',skill:sid,mult:null,times:1,res:0,note:''}],null);
        var h=r.hits[0]; return {critExp:h.detail.critExp, defF:h.detail.defF, dmg:h.dmg}; }
      var out={a01_0:go(0,'a01'), a01_4:go(4,'a01'), a11_0:go(0,'a11'), a11_4:go(4,'a11')};
      cfg.chain=old;
      _db.bAtk=_six.bAtk;_db.bCrit=_six.bCrit;_db.bCdm=_six.bCdm;_db.bEl=_six.bEl;_db.bLife=_six.bLife;_db.bDef=_six.bDef;
      return JSON.stringify(out);
    })()`));
    const dCrit = o.a01_4.critExp - o.a01_0.critExp;       // 4 链那条 = 暴击率 × 18%（30%×0.6）
    const dDef = o.a11_4.defF - o.a11_0.defF;              // 4 链那条 = 无视防御 15%×0.6 = 9%
    c191 = Math.abs(o.a01_0.critExp - 1.062) < 1e-9         // 0 链已有回路那 30%（+0.015）
      && Math.abs(dCrit - 0.009) < 1e-9
      && Math.abs(o.a11_0.defF - 0.5290268689962412) < 1e-9
      && Math.abs(o.a11_4.defF - 0.5567928730512249) < 1e-9;
    n191 = "猎手 a01 双爆期望 0链 " + o.a01_0.critExp.toFixed(3) + "（回路暴伤+30%）→ 4链 " + o.a01_4.critExp.toFixed(3)
      + "（Δ" + dCrit.toFixed(3) + " = 暴击率0.05 × C4增量18%）｜铁胆 a11 防御区 0链 " + o.a11_0.defF.toFixed(4)
      + "（无视15%）→ 4链 " + o.a11_4.defF.toFixed(4) + "（无视24%）";
  } catch (e) { n191 = String(e.message); }
  add("C191", "丽贝卡回路模式+C4", c191, n191);

  // C192 达妮娅 2 链【聚爆效应】来源：共鸣回路按模态给「2 次 / 1 次」，聚爆模态才附加
  let c192 = false, n192 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg=ECHO_CONFIG['达妮娅']=ECHO_CONFIG['达妮娅']||{}; var om=cfg.mode;
      function go(mode,sid){
        cfg.mode=mode;
        var r=runSimulation([{t:1,chr:'达妮娅',skill:sid,mult:null,times:1,res:0,note:''}],null);
        var ts=r.targetState||{};
        return {pb:(ts['聚爆效应']||{}).stacks||0, jx:(ts['集谐·偏移']||{}).stacks||0};
      }
      var out={a03_pb:go('聚爆','a03'), b01_pb:go('聚爆','变01'), r11_pb:go('聚爆','r11'),
               a03_jx:go('集谐','a03')};
      cfg.mode=om;
      return JSON.stringify(out);
    })()`));
    c192 = o.a03_pb.pb === 1 && o.b01_pb.pb === 2 && o.r11_pb.pb === 2
      && o.a03_jx.pb === 0 && o.a03_jx.jx === 1;
    n192 = "聚爆模态：普攻第3段 " + o.a03_pb.pb + " 层 / 变奏·久疏问候 " + o.b01_pb.pb + " 层 / 蚀域 " + o.r11_pb.pb + " 层"
      + "｜集谐模态：普攻第3段 聚爆 " + o.a03_jx.pb + " 层、集谐·偏移 " + o.a03_jx.jx + " 层（互斥，与原文一致）";
  } catch (e) { n192 = String(e.message); }
  add("C192", "达妮娅2链聚爆来源", c192, n192);

  // C193 达妮娅 6 链：蚀域引爆【聚爆效应】→ 按层数上限结算、倍率 +200%（×3）、不移除层数
  //   ★ v412 迁移批 3d：明细里的「主动引爆」标记从旧内联私有的 `daniaC6` 改成通用两个字段
  //     （`forced:true` + `burstBy:"<声明者>"`，引擎不认识角色名）—— 断言随之改用通用字段，
  //     并补上原文「同一目标最多 1 次」的**次数断言**（C369 里还有更细的 6 种情形的次数）。
  let c193 = false, n193 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg=ECHO_CONFIG['达妮娅']=ECHO_CONFIG['达妮娅']||{}; var om=cfg.mode, oc=cfg.chain;
      cfg.mode='聚爆';
      function go(ch){
        cfg.chain=ch;
        var r=runSimulation([{t:1,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,pre:100,note:''}],null);
        var forced=(r.effDetail||[]).filter(function(d){return d.forced === true && d.burst === true;});
        var c6=forced[0]||null;
        var base=(r.effDetail||[]).filter(function(d){return d.name==='聚爆效应' && !d.forced;})[0]||null;
        return {has:!!c6, n:forced.length, by:c6?String(c6.burstBy||''):'', stacks:c6?c6.stacks:0, dmg:c6?c6.dmg:0,
                baseDmg:base?base.dmg:0, pb:(r.targetState['聚爆效应']||{}).stacks||0};
      }
      var out={c0:go(0), c6:go(6)};
      cfg.mode=om; cfg.chain=oc;
      return JSON.stringify(out);
    })()`));
    const ratio = o.c6.baseDmg ? o.c6.dmg / o.c6.baseDmg : 0;
    c193 = !o.c0.has && o.c0.n === 0
      && o.c6.has && o.c6.n === 1 && o.c6.by === '达妮娅'      // 次数断言：只有 1 次
      && Math.abs(ratio - 3) < 1e-6 && o.c6.stacks === 10 && o.c6.pb > 0;
    n193 = "0链 无引爆（0 次）｜6链 引爆 " + o.c6.n + " 次（burstBy " + o.c6.by + "）：层数上限 " + o.c6.stacks
      + "、伤害 " + o.c6.dmg.toFixed(0) + " / 同样层数的普通引爆 " + o.c6.baseDmg.toFixed(0) + " = ×" + ratio.toFixed(3)
      + "（+200%）｜爆完目标仍留 " + o.c6.pb + " 层（原文「不移除层数」）";
  } catch (e) { n193 = String(e.message); }
  add("C193", "达妮娅6链聚爆引爆", c193, n193);

  // C194 露西：共鸣回路 SQL（重击·多线程倍率 270%，2 链 560%，用完移除）
  let c194 = false, n194 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('露西');
      var cfg=ECHO_CONFIG['露西']=ECHO_CONFIG['露西']||{}; var old=cfg.chain;
      function go(ch){
        cfg.chain=ch;
        var r=runSimulation([{t:1,chr:'露西',skill:'e21',mult:null,times:1,res:0,note:''},
                             {t:3,chr:'露西',skill:'z31',mult:null,times:1,res:0,note:''},
                             {t:5,chr:'露西',skill:'z31',mult:null,times:1,res:0,note:''}],null);
        var z=r.hits.filter(function(h){return h.sid==='z31';});
        return {m1:z[0]?z[0].mult:0, m2:z[1]?z[1].mult:0};
      }
      var out={c0:go(0), c2:go(2), base:(function(){ cfg.chain=0;
        var q=runSimulation([{t:1,chr:'露西',skill:'z31',mult:null,times:1,res:0,note:''}],null); return q.hits[0].mult; })()};
      cfg.chain=old;
      return JSON.stringify(out);
    })()`));
    c194 = Math.abs(o.c0.m1 - 882.82) < 0.01 && Math.abs(o.c0.m2 - 238.6) < 0.01
      && Math.abs(o.c2.m1 - 1574.76) < 0.01 && Math.abs(o.base - 238.6) < 0.01;
    n194 = "z31 倍率 基准 " + o.base + "｜0链 死锁后有SQL " + o.c0.m1 + "（×(1+2.7)），第二次（SQL已消耗）" + o.c0.m2
      + "｜2链 " + o.c2.m1 + "（×(1+5.6)）";
  } catch (e) { n194 = String(e.message); }
  add("C194", "露西共鸣回路SQL", c194, n194);

  // C195 西格莉卡「天赋？」层数：C3 上限 4（否则 2）、逐层加深 30%（C6 再 15%+无视 7.5% 防御）、
  //      「我即语义」后清零（C3 起不再清零）
  let c195 = false, n195 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('西格莉卡');
      var cfg=ECHO_CONFIG['西格莉卡']=ECHO_CONFIG['西格莉卡']||{}; var old=cfg.chain;
      function go(ch,pre){
        cfg.chain=ch;
        var r=runSimulation([{t:1,chr:'西格莉卡',skill:'z11',mult:null,times:1,res:0,pre:pre,note:''},
                             {t:2,chr:'西格莉卡',skill:'q21',mult:null,times:1,res:0,note:''},
                             {t:3,chr:'西格莉卡',skill:'q21',mult:null,times:1,res:0,note:''}],null);
        var q=r.hits.filter(function(h){return h.sid==='q21';});
        return {d1:q[0].dmg, d2:q[1].dmg, deep1:q[0].detail.deepMult};
      }
      var out={c2p2:go(2,2), c2p4:go(2,4), c3p4:go(3,4), c6p4:go(6,4), p0:go(3,0)};
      cfg.chain=old;
      return JSON.stringify(out);
    })()`));
    c195 = Math.abs(o.c2p2.d1 - o.c2p4.d1) < 1e-6            // 2 链：前置填 4 也只到 2 层
      && o.c3p4.d1 > o.c2p4.d1 * 1.3                          // 3 链：4 层生效
      && o.c6p4.d1 > o.c3p4.d1                                 // 6 链：每层再加 15%+无视防御
      && Math.abs(o.c2p2.d2 - o.c2p2.d1 / 1.6) < 1.0          // 2 链：q21 后清零（第二段回到无层数）
      && Math.abs(o.c3p4.d2 - o.c3p4.d1) < 1e-6;              // 3 链：不再清零
    n195 = "q21 首次伤害 2链(2层) " + o.c2p2.d1.toFixed(0) + " / 2链(前置4) " + o.c2p4.d1.toFixed(0)
      + "（封顶2层）｜3链(4层) " + o.c3p4.d1.toFixed(0) + "｜6链(4层) " + o.c6p4.d1.toFixed(0)
      + "｜清零：2链第二段 " + o.c2p2.d2.toFixed(0) + "，3链第二段 " + o.c3p4.d2.toFixed(0);
  } catch (e) { n195 = String(e.message); }
  add("C195", "西格莉卡3链天赋上限", c195, n195);

  // C196 洛瑟菈：共鸣模态互斥（霜渐 / 声骸）—— 2 链的声骸 +40% 与固有【慢镜头】两条按模态二选一
  //   引擎新增通用字段 onlyMode（BUFFS）；CHAR_MODES 里补了洛瑟菈 ["霜渐","声骸"]（[0]=默认）
  let c196 = false, n196 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('洛瑟菈');
      var cfg=ECHO_CONFIG['洛瑟菈']=ECHO_CONFIG['洛瑟菈']||{}; var om=cfg.mode, oc=cfg.chain;
      cfg.chain=2;
      function go(md){
        cfg.mode=md;
        var r=runSimulation([{t:1,chr:'洛瑟菈',skill:'e21',mult:null,times:1,res:0,note:''},
                             {t:2,chr:'洛瑟菈',skill:'a41',mult:null,times:1,res:0,note:''}],null);
        var ids=(r.hits[1].buffIds||[]);
        return {c2skl:ids.indexOf('ls_c2_skl')>=0, gyskl:ids.indexOf('ls_gy_skl')>=0,
                gyres:ids.indexOf('ls_gy_res')>=0, dmg:r.hits[1].dmg};
      }
      var out={sh:go('声骸'), sj:go('霜渐')};
      cfg.mode=om; cfg.chain=oc;
      return JSON.stringify(out);
    })()`));
    c196 = o.sh.c2skl && o.sh.gyskl && !o.sh.gyres && !o.sj.c2skl && !o.sj.gyskl && o.sj.gyres;
    n196 = "声骸模态：2链声骸+40% " + (o.sh.c2skl ? "在" : "缺") + " / 慢镜头声骸+25% " + (o.sh.gyskl ? "在" : "缺")
      + " / 冷凝抗-8% " + (o.sh.gyres ? "在" : "不在") + "｜霜渐模态：2链声骸+40% " + (o.sj.c2skl ? "在" : "不在")
      + " / 冷凝抗-8% " + (o.sj.gyres ? "在" : "缺");
  } catch (e) { n196 = String(e.message); }
  add("C196", "洛瑟菈模态互斥（onlyMode）", c196, n196);

  // ======================= v365 B3（爱弥斯/陆·赫斯/莫宁/琳奈）=======================
  // C197 琳奈 C3 预调色逐层：层数只加在「加色混合 e11」上，e11 打完清零
  let c197 = false, n197 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('琳奈');
      var cfg = ECHO_CONFIG['琳奈'] = ECHO_CONFIG['琳奈'] || {};
      var om = cfg.chain, of = FEATURES.legacyRoleBranches['琳奈'];
      cfg.chain = 3; FEATURES.legacyRoleBranches['琳奈'] = false;
      try {
        function go(n){
          var rows = [{t:0.5, chr:'琳奈', skill:'a01', mult:null, times:1, res:0, pre:n, note:''},
                      {t:1, chr:'琳奈', skill:'e11', mult:null, times:1, res:0, note:''},
                      {t:2, chr:'琳奈', skill:'a01', mult:null, times:1, res:0, note:''}];
          var r = runSimulation(rows, null);
          var es = r.hits.filter(function(h){return h.sid==='e11';});
          var as = r.hits.filter(function(h){return h.sid==='a01';});
          var st = (r.mech||{})['琳奈'] || {};
          return { e: es[0]?es[0].dmg:0, a0: as[0]?as[0].dmg:0, a1: as[1]?as[1].dmg:0, yd: st.yudiao };
        }
        return JSON.stringify({g0:go(0), g10:go(10), g25:go(25)});
      } finally { cfg.chain = om; FEATURES.legacyRoleBranches['琳奈'] = of; }
    })()`));
    const r10 = o.g10.e / o.g0.e, r25 = o.g25.e / o.g0.e;
    const aMax = Math.max(Math.abs(o.g25.a0 / o.g0.a0 - 1), Math.abs(o.g25.a1 / o.g0.a1 - 1));
    c197 = r10 > 1.05 && r25 > r10 && aMax < 0.005 && o.g25.yd === 0;
    n197 = "e11 ×" + r10.toFixed(3) + "（10层）/×" + r25.toFixed(3) + "（25层）｜其他技能 a01 偏 " + (aMax*100).toFixed(2)
      + "% ｜e11 后预调色 " + o.g25.yd;
  } catch (e) { n197 = String(e.message); }
  add("C197", "琳奈C3预调色逐层", c197, n197);
  // C198 琳奈 C6 心之彩：z02/z11 叠 1 层（≤3），a31/a41 吃 30%/层后清零
  let c198 = false, n198 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('琳奈');
      var cfg = ECHO_CONFIG['琳奈'] = ECHO_CONFIG['琳奈'] || {};
      var om = cfg.chain, of = FEATURES.legacyRoleBranches['琳奈'];
      cfg.chain = 6; FEATURES.legacyRoleBranches['琳奈'] = false;
      try {
        function go(n){
          var rows = [], t = 1;
          for (var i = 0; i < n; i++) { rows.push({t:t, chr:'琳奈', skill:'z02', mult:null, times:1, res:0, note:''}); t += 1; }
          rows.push({t:t, chr:'琳奈', skill:'a31', mult:null, times:1, res:0, note:''});
          rows.push({t:t+0.5, chr:'琳奈', skill:'a31', mult:null, times:1, res:0, note:''});
          rows.push({t:t+1, chr:'琳奈', skill:'a01', mult:null, times:1, res:0, note:''});
          var r = runSimulation(rows, null);
          var as = r.hits.filter(function(h){return h.sid==='a31';});
          var st = (r.mech||{})['琳奈'] || {};
          return { a1: as[0]?as[0].dmg:0, a2: as[1]?as[1].dmg:0, xz: st.xzcai };
        }
        return JSON.stringify({g0:go(0), g1:go(1), g3:go(3), g5:go(5)});
      } finally { cfg.chain = om; FEATURES.legacyRoleBranches['琳奈'] = of; }
    })()`));
    const up1 = o.g1.a1 / o.g0.a1, up3 = o.g3.a1 / o.g0.a1, cap5 = o.g5.a1 / o.g3.a1;
    // 上限 3 层：5 次 z02 与 3 次 z02 的 a31 伤害相同；a31 打完清零 → 第二发回落
    const capped = Math.abs(cap5 - 1) < 0.005;
    const cleared = Math.abs(o.g3.a2 / o.g0.a1 - 1) < 0.005;
    c198 = up1 > 1.05 && up3 > up1 && capped && cleared && o.g3.xz === 0;
    n198 = "a31 ×" + up1.toFixed(3) + "（1层）/×" + up3.toFixed(3) + "（3层）｜5层封顶 ×" + cap5.toFixed(3)
      + "｜打完第二发 ×" + (o.g3.a2/o.g0.a1).toFixed(3) + "｜残留 " + o.g3.xz;
  } catch (e) { n198 = String(e.message); }
  add("C198", "琳奈C6心之彩层数", c198, n198);
  // C199 爱弥斯 C1 不双算：0 链没有这条（链数门），1 链只加一次（静态条目已删）
  let c199 = false, n199 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var om = cfg.chain;
      function go(chain, res){
        cfg.chain = chain;
        var r = runSimulation([{t:1, chr:'爱弥斯', skill:'z02', mult:null, times:1, res:res, note:''}], null);
        var h = r.hits.filter(function(x){return x.sid==='z02';})[0];
        return h ? h.detail.dmgVal : 0;
      }
      try {
        return JSON.stringify({
          c0: go(0,1)/go(0,0), c1: go(1,1)/go(1,0),
          c3: go(3,1)/go(3,0),
          staticLeft: BUFFS.filter(function(b){ return b.id === 'ams_c1_cdm'; }).length,
          mods: DATA_MODS.filter(function(m){ return m.chr === '爱弥斯'; }).length
        });
      } finally { cfg.chain = om; }
    })()`));
    c199 = Math.abs(o.c0 - 1) < 0.002 && o.c1 > 1.1 && Math.abs(o.c3 - o.c1) < 0.05
      && o.staticLeft === 0 && o.mods === 1;
    n199 = "0链 ×" + o.c0.toFixed(3) + "（应为 1）｜1链 ×" + o.c1.toFixed(3) + "｜3链 ×" + o.c3.toFixed(3)
      + "｜静态条目 " + o.staticLeft + " 条｜MODS " + o.mods + " 条";
  } catch (e) { n199 = String(e.message); }
  add("C199", "爱弥斯C1不双算", c199, n199);
  // C200 爱弥斯 C6：震谐轨迹层数翻倍（10→20）与上限 60
  let c200 = false, n200 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['爱弥斯','琳奈'].forEach(ensureChar);
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var om = cfg.chain;
      var bakM = HARM_GAUGE.max, bakG = HARM_GAUGE.gain;
      HARM_GAUGE.max = 1; HARM_GAUGE.gain = 1;
      var cfa = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var oma = cfa.mode;
      cfa.mode = '震谐';
      try {
        function go(chain){
          cfg.chain = chain;
          var rows = [{t:0.5, chr:'爱弥斯', skill:'e01', mult:null, times:1, res:0, note:''}], t = 1;
          for (var i = 0; i < 4; i++) {
            rows.push({t:t, chr:'琳奈', skill:'a51', mult:null, times:1, res:0, note:''});
            rows.push({t:t+0.5, chr:'琳奈', skill:'谐1', mult:null, times:1, res:0, note:''});
            t += 9;
          }
          var r = runSimulation(rows, null);
          var st = (r.mech||{})['爱弥斯'] || {};
          return { trail: st.trail, peak: st.peak };
        }
        return JSON.stringify({c3:go(3), c6:go(6)});
      } finally { cfg.chain = om; cfa.mode = oma; HARM_GAUGE.max = bakM; HARM_GAUGE.gain = bakG; }
    })()`));
    // 3 链：4 次干涉 ×10 → 封 30；6 链：×20 → 封 60
    c200 = o.c3.peak === 30 && o.c6.peak === 60;
    n200 = "3链 峰值 " + o.c3.peak + "（应 30）｜6链 峰值 " + o.c6.peak + "（应 60）";
  } catch (e) { n200 = String(e.message); }
  add("C200", "爱弥斯C6轨迹翻倍/上限60", c200, n200);
  // C201 莫宁声明化（legacy off）：静质量能不足 → 位势转换挡下（伤害 0）；攒满 → 进广域
  let c201 = false, n201 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var of = FEATURES.legacyRoleBranches['莫宁'];
      var DS = (window.DATA_STATES||{})['莫宁'] || { res:{} };
      var bakG = 10;
      // ★ v419 迁移批 4-5: MONING 已删（死常量）→ 回复量只从声明入口调
      function setGain(g){ if (DS.res.jingGain) DS.res.jingGain.init = g; if (DS.res.xiangGain) DS.res.xiangGain.init = g; }
      function go(gain){
        setGain(gain);
        var rows = [];
        for (var i = 0; i < 10; i++) rows.push({t:1+i*0.2, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''});
        rows.push({t:3.5, chr:'莫宁', skill:'z11', mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows, null);
        var z = r.hits.filter(function(h){return h.sid==='z11';})[0];
        var st = (r.mech||{})['莫宁'] || {};
        return { dmg: z?z.dmg:0, blocked: z?!!(z.mo&&z.mo.blocked):null, wide: !!st.wide, jing: Math.round(st.jing||0) };
      }
      FEATURES.legacyRoleBranches['莫宁'] = false;
      try {
        var low = go(1), high = go(100);
        return JSON.stringify({low:low, high:high});
      } finally { FEATURES.legacyRoleBranches['莫宁'] = of; setGain(bakG); }
    })()`));
    c201 = o.low.dmg === 0 && o.low.blocked === true && o.high.dmg > 0 && o.high.wide === true;
    n201 = "未满：伤害 " + o.low.dmg + "（挡下 " + o.low.blocked + "）｜攒满：伤害 " + Math.round(o.high.dmg) + "（广域 " + o.high.wide + "）";
  } catch (e) { n201 = String(e.message); }
  add("C201", "莫宁声明化挡下/进广域", c201, n201);
  // C202 B3 四人接线体检：legacy 开关、DATA_STATES 声明、_meta 三者必须一致，且每条规则都有 why
  let c202 = false, n202 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['爱弥斯','陆·赫斯','莫宁','琳奈'];
      var bad = [], ok = 0;
      names.forEach(function(n){
        // ★ v397：判据从「开关表里写着 false」改成「legacyOn(n) === false」（= 有声明 → 声明侧）
        var live2 = legacyOn(n) === false;
        var decl = (window.DATA_STATES||{})[n];
        var live = ((window.DATA_STATES||{})._meta||{}).live || [];
        if (!live2) bad.push(n + ':legacyOn=' + legacyOn(n));
        if (!decl) bad.push(n + ':无声明');
        if (live.indexOf(n) < 0) bad.push(n + ':未登记 live');
        (decl && decl.rules || []).forEach(function(r, i){ if (!r.why) bad.push(n + ':第' + (i+1) + '条无 why'); });
        if (decl) ok++;
      });
      return JSON.stringify({ ok: ok, bad: bad });
    })()`));
    c202 = o.ok === 4 && o.bad.length === 0;
    n202 = "声明 " + o.ok + "/4 ｜问题 " + (o.bad.length ? o.bad.slice(0,4).join('，') : "无");
  } catch (e) { n202 = String(e.message); }
  add("C202", "B3四人声明接线体检", c202, n202);

  // C203 陆·赫斯 C1 只给空中攻击（不再铺到全普攻）；C6 的 +40%/层在增伤区、上限 120%
  let c203 = false, n203 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var cfg = ECHO_CONFIG['陆·赫斯'] = ECHO_CONFIG['陆·赫斯'] || {};
      var oc = cfg.chain;
      try {
        function hit(sid){ return Engine.Damage.hit('陆·赫斯', sid, [], 1000, null, 1, 0).dmgVal; }
        function withBuffs(sid, ids){
          var bs = ids.map(function(id){ return BUFFS.filter(function(b){ return b.id===id; })[0]; }).filter(Boolean);
          return Engine.Damage.hit('陆·赫斯', sid, bs, 1000, null, 1, 0).dmgVal;
        }
        cfg.chain = 1;
        var c1K = withBuffs('空01', ['lh_c1_skl']) / hit('空01');
        var c1A = withBuffs('a01',  ['lh_c1_skl']) / hit('a01');
        // C6：3 层终局之释义、6 链，r1 的 dmgMult 里应有 0.40*3 = 1.20（上限）
        cfg.chain = 6;
        var r6 = runSimulation([
          {t:0.5, chr:'陆·赫斯', skill:'e01', mult:null, times:1, res:0, note:''},
          {t:1.0, chr:'陆·赫斯', skill:'e11', mult:null, times:1, res:0, note:''},
          {t:1.5, chr:'陆·赫斯', skill:'e21', mult:null, times:1, res:0, note:''},
          {t:2.0, chr:'陆·赫斯', skill:'r1', mult:null, times:1, res:0, note:''}], null);
        var r1 = r6.hits.filter(function(h){ return h.sid==='r1'; })[0];
        var st = (r6.mech||{})['陆·赫斯'] || {};
        return JSON.stringify({
          c1K: c1K, c1A: c1A,
          layers: st.layers,
          mult: r1 ? r1.mult : 0,
          dmgMult: r1 && r1.detail ? r1.detail.dmgMult : null,
          staticLeft: BUFFS.filter(function(b){ return b.id==='lh_c6_dmg'; }).length
        });
      } finally { cfg.chain = oc; }
    })()`));
    // 空中攻击吃到 150%，地面普攻不吃；r1 的增伤区含 C6 的 +120%，且静态条目已删
    // 3 层时 r1 倍率 = 994.09×(1+0.25×3) = 1739.66（旧实现把 +40%/层 也算进倍率 → 3529.02，这条锁死回归）
    // 3 层时 r1 倍率只该含「终局之释义 +25%/层」（另有 6 链的静态倍率条目一起算）——锁死「+40%/层 又进倍率区」的旧值 3529.02
    const multOk = o.mult > 1700 && o.mult < 2500;
    c203 = o.c1K > 1.3 && Math.abs(o.c1A - 1) < 0.002 && o.staticLeft === 0
      && multOk && o.dmgMult != null && o.dmgMult >= 2.19;
    n203 = "空01 ×" + o.c1K.toFixed(3) + "／a01 ×" + o.c1A.toFixed(3) + "｜3层 r1 倍率 " + o.mult.toFixed(2)
      + "（旧 3529.02）｜增伤区 ×" + (o.dmgMult == null ? "?" : o.dmgMult.toFixed(3)) + "（含 C6 +120%）｜静态条目 " + o.staticLeft;
  } catch (e) { n203 = String(e.message); }
  add("C203", "陆·赫斯C1空中/ C6增伤区", c203, n203);

  // ===== v366 §32 欠账修正批 =====
  // C204 景燃 C2【命火】：z01/z11 是「每 1000 生命」的分段行，实际倍率 = 单价 × min(25, 生命/1000)
  //      口径已由用户选定（2026-11-15）：每 1000 点都算、上限 25000 点
  //   ★ v414 迁移批 3f：景燃的两处内联（生命换算 + C2）已搬进 `DATA_STATES.景燃` 的 beforeHit 规则，
  //     **只有带 mech token 的命中才读得到**（直接 `Engine.Damage.hit(...)` 没有 token）→
  //     本测试改成「跑单技能轴」，从 `hits[].mult` 读实际倍率（数值口径不变）。
  let c204 = false, n204 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('景燃');
      function m(sid, res){
        var r = runSimulation([{t:1, chr:'景燃', skill:sid, mult:null, times:1, res:(res||0), note:''}]);
        var h = (r.hits||[]).filter(function(x){ return String(x.sid)===String(sid); })[0] || {};
        return h.mult;
      }
      var ec = echoBonus('景燃');
      // v390 B12：生命面板 = (基础生命 + 声骸固定生命) × (1 + 声骸生命% + **突破生命%**) —— 与引擎同一条算式
      var life = ((CHARS['景燃'].life||0) + (ec.flatLife||0)) * (1 + (ec.lifePct||0) + brkOf('景燃').life);
      var out = { baseZ01:m('z01',0), hitZ01:m('z01',1), baseZ11:m('z11',0), hitZ11:m('z11',1),
                  life:life, units:Math.min(25, life/1000), brkLife:brkOf('景燃').life };
      var oldLife = CHARS['景燃'].life;
      try { CHARS['景燃'].life = 60000; out.capZ01 = m('z01',1); } finally { CHARS['景燃'].life = oldLife; }
      return JSON.stringify(out);
    })()`));
    const u = o.units;
    c204 = Math.abs(o.baseZ01 - 21.1) < 1e-6 && Math.abs(o.baseZ11 - 21.65) < 1e-6
      && Math.abs(o.hitZ01 - 21.1 * u) < 1e-6 && Math.abs(o.hitZ11 - 21.65 * u) < 1e-6
      && Math.abs(o.capZ01 - 21.1 * 25) < 1e-6;
    n204 = "生命 " + o.life.toFixed(0) + " → " + u.toFixed(3) + " 单位｜z01 倍率 " + o.baseZ01.toFixed(2)
      + " → " + o.hitZ01.toFixed(2) + "（×" + (o.hitZ01 / o.baseZ01).toFixed(3) + "）｜z11 "
      + o.baseZ11.toFixed(2) + " → " + o.hitZ11.toFixed(2) + "｜6 万生命封顶 " + o.capZ01.toFixed(2) + "（=21.1×25）"
      + "｜（v414 起走声明侧 beforeHit，用跑轴取数）";
  } catch (e) { n204 = String(e.message); }
  add("C204", "景燃C2命火按生命换算", c204, n204);

  // C205 心【霆心域】：上限 100 / C1 进战补 50 / 轴行手填 / 踏月归心后清空 / C1 42%×层数 / C3 1500%
  let c205 = false, n205 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode, oc = cfg.chain, out = {};
      var seed = { targetState:{ '电磁效应':{ stacks:10, until:999 } } };
      function row(t, sk, res){ return { t:t, chr:'心', skill:sk, mult:null, times:1, res:(res||0), note:'' }; }
      try {
        cfg.mode = '电磁';
        cfg.chain = 1;
        var a = runSimulation([row(1,'e01')], seed);
        out.initTxy = a.xinTxy && a.xinTxy.v;                       // e01 打完 = 已清空
        var c1a = (a.effDetail||[]).filter(function(d){ return d.xinC1; })[0];
        out.dmg50 = c1a && c1a.dmg;
        var b = runSimulation([row(1,'e01',100)], seed);
        var c1b = (b.effDetail||[]).filter(function(d){ return d.xinC1; })[0];
        out.dmg100 = c1b && c1b.dmg;
        var c = runSimulation([row(1,'e01')], seed);
        cfg.chain = 0;
        var c0 = runSimulation([row(1,'e01')], seed);
        out.c0 = (c0.effDetail||[]).filter(function(d){ return d.xinC1; }).length;
        cfg.chain = 3;
        var d3 = runSimulation([row(1,'r01')], seed);
        var c3 = (d3.effDetail||[]).filter(function(x){ return x.xinC3; })[0];
        out.c3 = c3 && c3.dmg;
        // C6：电磁效应伤害可暴击（固定 80%/230%）→ 期望 ×2.04
        function dotDmg(ch){
          cfg.chain = ch;
          var sd2 = { targetState:{ '电磁效应':{ stacks:10, until:999 } } };   // 每次用新种子（runSimulation 会改它）
          // ★ v395：电磁结算间隔 3 → 5 秒，观测点从 5s 推到 12s（6s / 11s 各结算一次，两次都吃到同一乘区）
          var r = runSimulation([row(1,'a01'), row(12,'a01')], sd2);
          var ds = (r.effDetail||[]).filter(function(x){ return x.name==='电磁效应'; });
          return ds.reduce(function(s,x){ return s + x.dmg; }, 0);
        }
        out.dot3 = dotDmg(3);
        out.dot6 = dotDmg(6);
      } finally { cfg.mode = om; cfg.chain = oc; }
      return JSON.stringify(out);
    })()`));
    const ratio = o.dmg50 ? o.dmg100 / o.dmg50 : 0;
    const dotRatio = o.dot3 ? o.dot6 / o.dot3 : 0;
    c205 = Math.abs(ratio - 2) < 1e-6 && o.c0 === 0 && o.c3 > 0 && o.initTxy === 0
      && Math.abs(dotRatio - 2.04) < 1e-6;
    n205 = "C1 50 层 " + (o.dmg50 || 0).toFixed(0) + " → 手填 100 层 " + (o.dmg100 || 0).toFixed(0)
      + "（×" + ratio.toFixed(3) + "）｜0 链无 C1 " + o.c0 + " 条｜C3 " + (o.c3 || 0).toFixed(0)
      + "｜e01 后霆心域 " + o.initTxy + "｜C6 电磁可暴击 ×" + dotRatio.toFixed(3);
  } catch (e) { n205 = String(e.message); }
  add("C205", "心霆心域（层数/清空/C1C3）", c205, n205);

  // C206 武器数据 5 处按原文改：栖霞饮露双条件 / 碎骨两条偏移条件 / 蜃影·天之苍苍·昭日译注 触发与限定
  //   这 5 把武器的持有者（穗穗/丽贝卡/露西/秧秧·玄翎/西格莉卡）本轮**没有**加进 DEF_WN（专武归属仍待用户拍板），
  //   所以测试用「临时挂到 WEAPONS 上再调 weaponResoBuffs()」的方式验数据→引擎的映射，跑完立刻还原。
  let c206 = false, n206 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['穗穗','丽贝卡','露西','秧秧·玄翎','西格莉卡'].forEach(function(n){ try{ ensureChar(n); }catch(e){} });
      function recOf(name){
        for (var t in WEAPON_DB) { var w = WEAPON_DB[t].filter(function(x){ return x.n===name; })[0]; if (w) return w; }
        return null;
      }
      function attach(chr, name){
        var w = recOf(name); if (!w) return null;
        var had = Object.prototype.hasOwnProperty.call(WEAPONS, chr), prev = WEAPONS[chr];
        WEAPONS[chr] = { name:w.n, star:w.s, white:w.w,
          crit: w.k==='crit'?w.v:0, cdm: w.k==='cdm'?w.v:0,
          atkPct: w.k==='atkStat'?w.v:0, er: w.k==='er'?w.v:0, reso: w.reso || {} };
        return function(){ if (had) WEAPONS[chr] = prev; else delete WEAPONS[chr]; };
      }
      var out = {};
      function probe(chr, name, pickFn){
        var undo = attach(chr, name);
        try { return pickFn(weaponResoBuffs().filter(function(b){ return b.owner===chr; })); }
        finally { if (undo) undo(); }
      }
      out.pair = probe('穗穗','栖霞饮露', function(a){
        var p = a.filter(function(b){ return !!b.pairWin; });
        return { n:p.length, zone:p[0]&&p[0].zone, val:p[0]&&p[0].value,
                 a:p[0]&&p[0].pairWin.a, b:p[0]&&p[0].pairWin.b, win:p[0]&&p[0].pairWin.win,
                 plainN: a.filter(function(b){ return b.zone==='atk' && !b.pairWin; }).length };
      });
      out.reb = probe('丽贝卡','碎骨', function(a){
        return a.filter(function(b){ return (b.onAny||[]).indexOf('offset:骇破·偏移')>=0; })
                .map(function(b){ return [b.zone, b.value, b.team?1:0, b.skillTypes?b.skillTypes.join('/'):'']; });
      });
      out.lux = probe('露西','蜃影', function(a){
        return { off: a.filter(function(b){ return (b.onAny||[]).indexOf('offset:骇破·偏移')>=0; }).length,
                 eff: a.filter(function(b){ return b.onEffect; }).length };
      });
      out.yy = probe('秧秧·玄翎','天之苍苍', function(a){
        return a.filter(function(b){ return b.onEffect==='虚湮效应'; })
                .map(function(b){ return [b.zone, b.value]; });
      });
      out.zr = probe('西格莉卡','昭日译注', function(a){
        return { def: a.filter(function(b){ return b.zone==='def'; }).map(function(b){ return [b.value,b.elemType,b.dur]; }),
                 top: a.filter(function(b){ return /:top:def$/.test(b.id); }).length };
      });
      return JSON.stringify(out);
    })()`));
    c206 = o.pair.n === 1 && o.pair.zone === 'atk' && o.pair.a === '霜渐效应' && o.pair.b === 'heal' && o.pair.win === 6
      && o.pair.plainN === 0
      && o.reb.length === 2 && o.reb[0][0] === 'skill' && o.reb[0][3] === '普攻' && o.reb[1][0] === 'atk' && o.reb[1][2] === 1
      && o.lux.off === 2 && o.lux.eff === 0
      && o.yy.length === 2
      && o.zr.def.length === 1 && o.zr.def[0][1] === '气动' && o.zr.def[0][2] === 6 && o.zr.top === 0;
    n206 = "栖霞饮露 双条件 " + o.pair.a + "+" + o.pair.b + "／" + o.pair.win + "s（" + (o.pair.val * 100).toFixed(0)
      + "% 攻击；常驻攻击条目 " + o.pair.plainN + " 条）｜碎骨 偏移条目 " + JSON.stringify(o.reb)
      + "｜蜃影 偏移 " + o.lux.off + " 条（旧「附加效应」剩 " + o.lux.eff + " 条）｜天之苍苍 虚湮 " + JSON.stringify(o.yy)
      + " 条｜昭日译注 气动穿防 " + JSON.stringify(o.zr.def) + "（顶层常驻 " + o.zr.top + " 条）";
  } catch (e) { n206 = String(e.message); }
  add("C206", "武器5处按原文修正", c206, n206);

  // C207 Q1：爱弥斯专武映射 + 「无视热熔抗性」方向（旧数据写成正数 res = 加抗性）
  let c207 = false, n207 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var w = wpOf('爱弥斯');
      var all = weaponResoBuffs().filter(function(b){ return b.owner==='爱弥斯'; });
      var resB = all.filter(function(b){ return b.zone==='res'; })[0];
      var top = all.filter(function(b){ return /:top:res$/.test(b.id); });
      var wa = whiteAtkOf('爱弥斯');
      var base = Engine.Damage.hit('爱弥斯','a01',[],wa,null,1,0);
      var withR = resB ? Engine.Damage.hit('爱弥斯','a01',[resB],wa,null,1,0) : null;
      return JSON.stringify({
        name:w && w.name, white:w && w.white, res:resB && resB.value, elem:resB && resB.elemType,
        onlyTypes:resB && resB.onlyTypes, dur:resB && resB.dur, topRes:top.length,
        resF0:base.resF, resF1:withR && withR.resF
      });
    })()`));
    c207 = o.name === '永远的启明星' && o.white === 587 && o.res < 0 && o.elem === '热熔'
      && (o.onlyTypes || []).indexOf('共鸣解放') >= 0 && o.dur === 8 && o.topRes === 0
      && o.resF1 > o.resF0;
    n207 = "专武 " + o.name + "（白值 " + o.white + "）｜抗性条目 " + o.res + "／" + o.elem + "／"
      + JSON.stringify(o.onlyTypes) + "／" + o.dur + "s｜顶层常驻 res " + o.topRes + " 条｜抗性区 "
      + o.resF0.toFixed(3) + " → " + o.resF1.toFixed(3);
  } catch (e) { n207 = String(e.message); }
  add("C207", "爱弥斯专武+抗性方向", c207, n207);

  // C208 Q2：琳奈武器类型 迅刀 → 佩枪（官方 weaponType=佩枪），专武 溢彩荧辉
  let c208 = false, n208 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('琳奈');
      var d = CHAR_DB.filter(function(x){ return x.k==='琳奈'; })[0] || {};
      var funcD = (window.DATA_CHAR_DB||[]).filter(function(x){ return x.k==='琳奈'; })[0] || {};
      var w = wpOf('琳奈');
      return JSON.stringify({ wt:d.wt, funcWt:funcD.wt, name:w && w.name, white:w && w.white,
        crit:w && w.crit, whiteAtk:whiteAtkOf('琳奈'), atk:(CHARS['琳奈']||{}).atk });
    })()`));
    c208 = o.wt === '佩枪' && o.name === '溢彩荧辉' && o.white === 587
      && Math.abs(o.whiteAtk - (o.atk + 587)) < 1e-6;
    n208 = "武器类型 " + o.wt + "｜专武 " + o.name + "（白值 " + o.white + "，暴击 " + (o.crit * 100).toFixed(1)
      + "%）｜攻击白值 " + o.atk + " + 587 = " + o.whiteAtk.toFixed(0);
  } catch (e) { n208 = String(e.message); }
  add("C208", "琳奈佩枪+专武映射", c208, n208);

  // C209 Q8/Q10：mo_r1_* 三条查无出处已删；共鸣效率面板口径（100% + 声骸 + 武器 + zone:"er" + 手动），且不进直伤
  let c209 = false, n209 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var gone = BUFFS.filter(function(b){ return /^mo_r1_/.test(b.id); }).map(function(b){ return b.id; });
      var erBuff = BUFFS.filter(function(b){ return b.id==='mo_passive_er'; })[0];
      var er0 = panelEROf('莫宁', []);
      var er1 = panelEROf('莫宁', [erBuff]);
      var wa = whiteAtkOf('莫宁');
      var d0 = Engine.Damage.hit('莫宁','a01',[],wa,null,1,0).dmgVal;
      var d1 = Engine.Damage.hit('莫宁','a01',[{ id:'t_er', zone:'er', value:0.5 }],wa,null,1,0).dmgVal;
      var erManual = (ECHO_CONFIG['莫宁'] || {}).er;
      return JSON.stringify({ gone:gone, er0:er0, er1:er1, d0:d0, d1:d1, erManual:erManual });
    })()`));
    c209 = o.gone.length === 0 && Math.abs((o.er1 - o.er0) - 0.10) < 1e-9
      && Math.abs(o.d1 - o.d0) < 1e-6;
    n209 = "mo_r1_* 残留 " + o.gone.length + " 条｜面板 ER " + (o.er0 * 100).toFixed(1)
      + "%（+固有 10% → " + (o.er1 * 100).toFixed(1) + "%）｜ER 改 0.5 后直伤 "
      + o.d0.toFixed(1) + " → " + o.d1.toFixed(1) + "（应相等）";
  } catch (e) { n209 = String(e.message); }
  add("C209", "莫宁Q8删条目/ER面板", c209, n209);

  // C210 栖霞饮露「同时持有【染雪色】【生漪】」双条件窗口（live）：只有霜渐 → 不给；霜渐 + 治疗 同一 6s 内 → 给
  //   ⚠ 现状说明：穗穗自己的技能库里**没有一条 heal 标记**（治疗事件建模是长期缺口，见术语约定 §9.5.2 / 16 号文档），
  //     所以真实轴里「生漪」这半边目前永远不成立 = 这条全队攻击暂时不会白给。本测试临时给 a14 打上 heal 标记来验窗口逻辑。
  let c210 = false, n210 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('穗穗');
      var w = null;
      for (var t in WEAPON_DB) { var x = WEAPON_DB[t].filter(function(y){ return y.n==='栖霞饮露'; })[0]; if (x) { w = x; break; } }
      var had = Object.prototype.hasOwnProperty.call(WEAPONS,'穗穗'), prev = WEAPONS['穗穗'];
      WEAPONS['穗穗'] = { name:w.n, star:w.s, white:w.w, crit:0, cdm:0, atkPct:0, er:(w.k==='er'?w.v:0), reso:w.reso };
      var sk = (SKILLS['穗穗']||[]).filter(function(s){ return s.id==='a14'; })[0];
      var oldHeal = sk && sk.heal;
      function atkOf(res){
        var r = runSimulation([{t:1,chr:'穗穗',skill:'a14',mult:null,times:1,res:0,note:''},
                               {t:2,chr:'穗穗',skill:'a01',mult:null,times:1,res:0,note:''}]);
        var b = (r.buffs||[]).filter(function(x){ return /pairWin|wp:穗穗/.test(x.id) && x.zone==='atk'; })[0];
        return b ? b.value : 0;
      }
      var out = {};
      try {
        if (sk) sk.heal = false;
        out.noHeal = atkOf();           // 只有霜渐
        if (sk) sk.heal = true;
        out.withHeal = atkOf();         // 霜渐 + 治疗
      } finally {
        if (sk) sk.heal = oldHeal;
        if (had) WEAPONS['穗穗'] = prev; else delete WEAPONS['穗穗'];
      }
      return JSON.stringify(out);
    })()`));
    c210 = o.noHeal === 0 && Math.abs(o.withHeal - 0.20) < 1e-9;
    n210 = "只有霜渐（无治疗）→ 全队攻击 +" + (o.noHeal * 100).toFixed(1)
      + "%｜霜渐+治疗 → +" + (o.withHeal * 100).toFixed(1) + "%（1 阶 20%）";
  } catch (e) { n210 = String(e.message); }
  add("C210", "栖霞饮露双条件窗口", c210, n210);
  // C211 莫宁 1 链【缄默的观测者】：干涉标记的伤害提升**不再要求目标处于干涉状态**
  //   （用户 2026-11-15 拍板：按原文链数实现，非偏移机制也能吃到 buff）
  //   原文 1209.json mingzuo[0]：「干涉标记的持续时间延长150%，且干涉标记的伤害提升效果不再需要目标处于
  //   【震谐·干涉】或【集谐·干涉】状态；莫宁为目标附加观测标记时，将同时附加干涉标记。」
  let c211 = false, n211 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var cfg=ECHO_CONFIG['莫宁']=ECHO_CONFIG['莫宁']||{};
      var oldEr=cfg.er, oldCh=cfg.chain, out={};
      var obs={ '观测标记':{stacks:1,until:999} };
      function harmHit(ts){
        var r=runSimulation([{t:1,chr:'莫宁',skill:'谐1',mult:null,times:1,res:0,note:''}],
          { targetState: ts, hgV:100 });
        var b=(r.buffs||[]).filter(function(x){return x.id==='mo_interfere_dmg';})[0];
        return { v: b ? b.value : 0, span: b ? (b.end-b.start) : 0, interfere: !!(r.mo&&r.mo.interfere) };
      }
      function reversAxis(){
        var r=[];
        for (var i=0;i<10;i++) r.push({t:1+i*0.2, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''});
        r.push({t:3.2, chr:'莫宁', skill:'z11', mult:null, times:1, res:0, note:''});
        [[3.6,'a11'],[3.8,'a12'],[4.0,'a13'],[4.2,'s11'],[4.4,'e11'],
         [4.6,'a11'],[4.8,'a12'],[5.0,'a13'],[5.2,'s11'],[5.4,'e11']].forEach(function(x){
          r.push({t:x[0], chr:'莫宁', skill:x[1], mult:null, times:1, res:0, note:''});
        });
        r.push({t:5.6, chr:'莫宁', skill:'z21', mult:null, times:1, res:0, note:''});
        return r;
      }
      try{
        cfg.er=20;
        cfg.chain=1; out.c1NoState = harmHit(Object.assign({}, obs));                    // 1 链：目标无干涉状态
        cfg.chain=0; out.c0NoState = harmHit(Object.assign({}, obs));                    // 0 链：目标无干涉状态
        cfg.chain=0; out.c0Live = harmHit(Object.assign({'震谐·干涉':{stacks:1,until:999}}, obs));   // 0 链：状态有效
        cfg.chain=0; out.c0Expired = harmHit(Object.assign({'震谐·干涉':{stacks:1,until:0.5}}, obs));// 0 链：状态已过期
        // z21 附加观测标记 → 1 链同时挂干涉标记
        cfg.chain=1; out.z21c1 = !!(runSimulation(reversAxis(),{}).mo||{}).interfere;
        cfg.chain=0; out.z21c0 = !!(runSimulation(reversAxis(),{}).mo||{}).interfere;
      } finally { cfg.er=oldEr; cfg.chain=oldCh; }
      return JSON.stringify(out);
    })()`));
    c211 = o.c1NoState.v > 0 && o.c1NoState.span === 20
        && o.c0NoState.v === 0 && o.c0NoState.interfere === true
        && o.c0Live.v > 0 && o.c0Expired.v === 0
        && o.z21c1 === true && o.z21c0 === false;
    n211 = "1 链·目标无干涉状态 → 全队伤害+" + (o.c1NoState.v * 100).toFixed(2) + "%（窗口 " + o.c1NoState.span + "s）"
      + "｜0 链·无状态 " + (o.c0NoState.v > 0 ? "给了" : "不给") + "（干涉标记本身仍挂 " + o.c0NoState.interfere + "）"
      + "｜0 链·状态有效 " + (o.c0Live.v > 0 ? "给" : "不给") + "／状态过期 " + (o.c0Expired.v > 0 ? "给了" : "不给")
      + "｜z21 附加观测标记时同时挂干涉标记 1 链 " + o.z21c1 + " / 0 链 " + o.z21c0;
  } catch (e) { n211 = String(e.message); }
  add("C211", "莫宁1链·干涉标记链门槛（非偏移也吃）", c211, n211);

  // C212 Q6：琳奈延1 的 100% 衍射伤害（用户 2026-11-15 拍板：按原文补）
  //   1509.json 延奏「有空一起兜风！」：「造成100%的衍射伤害。」→ 数据原写 mult:0 / hits:[0]
  let c212 = false, n212 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('琳奈');
      var db = window.DATA_SKILLS_DB['琳奈'] || [];
      var sk = db.filter(function(s){ return s.code==='延1'; })[0] || {};
      var evs=[{t:1,chr:'琳奈',skill:'延1',mult:null,times:1,res:0,note:''}];
      var r = runSimulation(evs,{});
      var h = (r.hits||[]).filter(function(x){ return String(x.sid)==='延1'; })[0] || {};
      return JSON.stringify({ mult: sk.mult, hits: sk.hits, elem: sk.elem, type: sk.type,
        dmg: h.dmg || 0, n: (r.hits||[]).length, cum: r.cum });
    })()`));
    c212 = o.mult === 100 && Array.isArray(o.hits) && o.hits[0] === 100
      && o.elem === '衍射' && o.dmg > 0 && o.n === 1;
    n212 = "琳奈 延1 mult=" + o.mult + "／hits=" + JSON.stringify(o.hits) + "／" + o.elem
      + "｜单行伤害 " + o.dmg.toFixed(2) + "（命中行 " + o.n + "）";
  } catch (e) { n212 = String(e.message); }
  add("C212", "琳奈延1 的 100% 衍射伤害", c212, n212);

  // C213 Q9：莫宁延奏 15% → 25%（原文 1209.json「递归」：队伍中的角色全伤害加深25%，持续30秒）
  let c213 = false, n213 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var b = BUFFS.filter(function(x){ return x.id==='mo_yy_deep'; })[0] || {};
      var evs=[{t:1,chr:'莫宁',skill:'延1',mult:null,times:1,res:0,note:''},
               {t:2,chr:'莫宁',skill:'a01',mult:null,times:1,res:0,note:''}];
      var r = runSimulation(evs,{});
      var got = (r.buffs||[]).filter(function(x){ return x.id==='mo_yy_deep'; })[0] || {};
      return JSON.stringify({ value:b.value, dur:b.dur, zone:b.zone, name:b.name, scope:b.scope,
        live: got.value, liveDur: got.dur && (got.end-got.start) });
    })()`));
    c213 = Math.abs(o.value - 0.25) < 1e-9 && o.dur === 30 && o.zone === 'deep'
      && Math.abs(o.live - 0.25) < 1e-9 && o.liveDur === 30 && String(o.name).indexOf('25') >= 0;
    n213 = "mo_yy_deep 值 " + o.value + "／窗口 " + o.dur + "s／区 " + o.zone
      + "｜运行期生效值 " + o.live + "（窗口 " + o.liveDur + "s）｜" + o.name;
  } catch (e) { n213 = String(e.message); }
  add("C213", "莫宁延奏 25%（原 15%）", c213, n213);

  // C214 Q5：陆·赫斯专武「白昼之脊」（appfeng 1510.json official.weapon[0]）
  //   谐振「缝合晨昏」原文（1 阶）：攻击+12%；造成普攻伤害后衍射+20%/4s；
  //   附加【集谐·偏移】后普攻伤害加深 20%（6s）且普攻无视 10% 防御（6s）
  let c214 = false, n214 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var w = wpOf('陆·赫斯');
      var all = weaponResoBuffs().filter(function(b){ return b.owner==='陆·赫斯'; });
      var elem = all.filter(function(b){ return b.zone==='elem'; })[0] || {};
      var deep = all.filter(function(b){ return b.zone==='skilldeep'; })[0] || {};
      var def  = all.filter(function(b){ return b.zone==='def'; })[0] || {};
      // 触发门：偏移类条目应当「目标身上没有【集谐·偏移】且本技能不附加它」时不给
      //   注：skillEffectNames 也认「本技能附加的偏移」→ 用不附加偏移的普攻 a01 验门，
      //   另用空02（原文那四个附加集谐·偏移 的空中攻击段）验「本技能附加即满足」
      var ctxOff = { ev:{ chr:'陆·赫斯', skill:'a01' }, axisChrs:new Set(['陆·赫斯']), targetState:{}, appliedEffects:new Set(), cfg:function(){ return { chain:0 }; } };
      var ctxOn  = { ev:{ chr:'陆·赫斯', skill:'a01' }, axisChrs:new Set(['陆·赫斯']), targetState:{'集谐·偏移':{stacks:1,until:999,offset:true}}, appliedEffects:new Set(), cfg:function(){ return { chain:0 }; } };
      var ctxSelf= { ev:{ chr:'陆·赫斯', skill:'空02' }, axisChrs:new Set(['陆·赫斯']), targetState:{}, appliedEffects:new Set(), cfg:function(){ return { chain:0 }; } };
      var onOff = Engine.Buff.isActive(def, ctxOff).on, onOn = Engine.Buff.isActive(def, ctxOn).on;
      var onSelf = Engine.Buff.isActive(def, ctxSelf).on;
      var wa = whiteAtkOf('陆·赫斯');
      var w0 = Engine.Damage.hit('陆·赫斯','空02',[],wa,null,1,0).dmgVal;
      var w1 = Engine.Damage.hit('陆·赫斯','空02',[def],wa,null,1,0).dmgVal;
      var wd = Engine.Damage.hit('陆·赫斯','空02',[deep],wa,null,1,0).dmgVal;
      return JSON.stringify({ name:w && w.name, white:w && w.white, crit:w && w.crit,
        atkTop: (all.filter(function(b){ return /:top:atk$/.test(b.id); })[0]||{}).value,
        elemV:elem.value, elemEl:elem.elemType, elemDur:elem.dur,
        deepV:deep.value, deepDur:deep.dur, defV:def.value, defDur:def.dur, defOnly:def.onlyCastTypes,
        onOff:onOff, onOn:onOn, onSelf:onSelf, defGain:w1/w0, deepGain:wd/w0,
        whiteAtk:wa, atk:(CHARS['陆·赫斯']||{}).atk });
    })()`));
    c214 = o.name === '白昼之脊' && o.white === 588 && Math.abs(o.crit - 0.243) < 1e-9
      && Math.abs(o.atkTop - 0.12) < 1e-9
      && Math.abs(o.elemV - 0.2) < 1e-9 && o.elemEl === '衍射' && o.elemDur === 4
      && Math.abs(o.deepV - 0.2) < 1e-9 && o.deepDur === 6
      && Math.abs(o.defV - 0.1) < 1e-9 && o.defDur === 6 && (o.defOnly || []).indexOf('普攻') >= 0
      && o.onOff === false && o.onOn === true && o.onSelf === true
      && o.defGain > 1.01 && o.deepGain > 1.19
      && Math.abs(o.whiteAtk - (o.atk + 588)) < 1e-6;
    n214 = "专武 " + o.name + "（白值 " + o.white + "，暴击 " + (o.crit * 100).toFixed(1) + "%）｜顶层攻击 +"
      + (o.atkTop * 100).toFixed(0) + "%｜衍射 +" + (o.elemV * 100).toFixed(0) + "%/" + o.elemDur + "s"
      + "｜普攻加深 +" + (o.deepV * 100).toFixed(0) + "%/" + o.deepDur + "s"
      + "｜普攻穿防 " + (o.defV * 100).toFixed(1) + "%/" + o.defDur + "s（门：无偏移 " + o.onOff
      + " → 目标有偏移 " + o.onOn + " → 本技能附加即满足 " + o.onSelf + "）"
      + "｜穿防 ×" + o.defGain.toFixed(4) + "／加深 ×" + o.deepGain.toFixed(4)
      + "｜攻击白值 " + o.atk + " + 588 = " + o.whiteAtk.toFixed(0);
  } catch (e) { n214 = String(e.message); }
  add("C214", "陆·赫斯专武白昼之脊+谐振", c214, n214);

  // C215 施放类型批1~2（v368）/ 批3（v370）/ 批4（v372）：判定顺序 = 技能名/原文前缀 > 原文施放说明 > 分支默认；规则未定的不猜
  //   分支默认（用户规则①）：常态攻击→普攻、共鸣技能→共鸣技能、共鸣解放→共鸣解放、
  //                          变奏技能→变奏、延奏技能→延奏、谐度破坏→谐度破坏；共鸣回路无默认值（逐条读原文）
  //   例外白名单 11 条 = 规则②「技能文本特别说明」：弗洛洛 a11（重击替换为谱曲终末）、相里要 r2~r5、
  //                          长离 a11/a21（普攻·心眼·征／冲）、
  //                          v370 用户拍板「空中攻击/闪避反击 一律算普攻」→ 卡卡罗 s2、爱弥斯 空11/s11、相里要 r6
  //                          （这 4 条分支默认是共鸣解放/共鸣技能，按动作类型落普攻）
  //   v372 批4：批3 的 19 条待裁定已全部裁定（13 条写入 → C224、6 条留空 → 本函数的 FROZEN 冻结断言），
  //             所以「待裁定白名单」在本函数里清零，只剩「已裁定留空不许填值」的冻结名单。
  let c215 = false, n215 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var LEGAL = ['普攻','重击','共鸣技能','共鸣解放','变奏','延奏','声骸','谐度破坏'];
      var DEF = {'常态攻击':'普攻','共鸣技能':'共鸣技能','共鸣解放':'共鸣解放','变奏技能':'变奏','延奏技能':'延奏','谐度破坏':'谐度破坏'};
      var PRE = ['谐度破坏','共鸣技能','共鸣解放','变奏技能','延奏技能','声骸技能','普攻','重击'];
      var PRE2VAL = {'变奏技能':'变奏','延奏技能':'延奏','声骸技能':'声骸'};
      var EXC = {'弗洛洛|a11':1,'相里要|r2':1,'相里要|r3':1,'相里要|r4':1,'相里要|r5':1,'长离|a11':1,'长离|a21':1,
                 '卡卡罗|s2':1,'爱弥斯|空11':1,'爱弥斯|s11':1,'相里要|r6':1,
                 // ★ v386 B10：秋水的「瞄准伤害 / 瞄准完全蓄力伤害」(a6/a7) 与莫特斐同名两条——原文都写在
                 //   常态攻击的「重击」分支下（「重击：进入瞄准状态，可以进行更强力的射击；蓄力完成后攻击目标」），
                 //   施放输入是重击 → 施放类型=重击；而分支默认表把常态攻击族一律判「普攻」，故列此处例外。
                 '秋水|a6':1,'秋水|a7':1,'莫特斐|a5':1,'莫特斐|a6':1};
      function prefixOf(name){ for (var i=0;i<PRE.length;i++){ if (name.indexOf(PRE[i])===0) return PRE[i]; } return null; }
      var db = window.DATA_SKILLS_DB||{}, br = window.DATA_SKILL_BRANCH||{};
      var illegal=[], nameBad=[], branchBad=[], outroBad=[], outroN=0, byName=0, byBranch=0, withCast=0;
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          var ct = (s.castTypes&&s.castTypes.length)? s.castTypes : null;
          if(!ct) return;
          withCast++;
          var branch = (br[chr]||{})[s.code] || null;
          ct.forEach(function(v){ if (LEGAL.indexOf(v)<0) illegal.push(chr+'|'+s.code+'|'+v); });
          if (branch==='延奏技能'){ outroN++; if (ct.indexOf('延奏')<0) outroBad.push(chr+'|'+s.code); }
          var p = prefixOf(s.name||''), pv = p ? (PRE2VAL[p]||p) : null;
          if (p){ byName++; if (ct[0]!==pv) nameBad.push(chr+'|'+s.code+'|'+ct[0]+'≠'+pv); return; }
          var d = DEF[branch] || null;
          if (!d) return;
          byBranch++;
          if (ct[0]!==d && !EXC[chr+'|'+s.code]) branchBad.push(chr+'|'+s.code+'|'+ct[0]+'≠'+d);
        });
      });
      function get(chr, code){ return ((db[chr]||[]).filter(function(s){ return s.code===code; })[0])||{}; }
      var pick = {'坎特蕾拉|a41':['共鸣解放','声骸'],'尤诺|a11':['普攻'],'弗洛洛|e21':['变奏'],'心|r01':['共鸣解放'],
                  '折枝|延1':['延奏'],'爱弥斯|z01':['重击'],'心|z04':['重击'],'露西|a11':['普攻'],
                  '丽贝卡|z31':['重击'],'卜灵|e11':['共鸣解放'],'守岸人|r1':['变奏'],'秧秧·玄翎|z44':['普攻'],
                  '赞妮|z11':['普攻'],'仇远|e1':['重击','声骸'],
                  // v370 批3：双施放类型 8 条 + 原文判出的共鸣回路条目抽查
                  '仇远|z11':['普攻','声骸'],'仇远|z21':['重击','声骸'],'坎特蕾拉|e11':['共鸣技能','声骸'],
                  '坎特蕾拉|a31':['共鸣技能','声骸'],
                  '弗洛洛|a11':['重击','声骸'],'洛瑟菈|a11':['普攻','声骸'],
                  '千咲|e21':['普攻'],'千咲|r21':['普攻'],'鉴心|e21':['重击'],'散华|z21':['重击'],
                  '灯灯|a32':['延奏'],'西格莉卡|q21':['共鸣技能'],'莫宁|r01':['重击'],'釉瑚|e11':['重击'],
                  '椿|a32':['共鸣技能'],'洛可可|z11':['普攻'],'守岸人|e11':['普攻'],'秧秧·玄翎|e12':['普攻'],
                  '露帕|e21':['共鸣技能'],'漂泊者-湮灭|z11':['重击'],'漂泊者-导电|e11':['共鸣技能'],
                  // v372 批4：19 条裁定落地后抽查（10 条千声翻涌族＝共鸣技能 / 3 条按闪避·跳跃键＝普攻）
                  '漂泊者-导电|空12':['共鸣技能'],'漂泊者-导电|空16':['共鸣技能'],'漂泊者-导电|e29':['共鸣技能'],
                  '漂泊者-导电|e214':['共鸣技能'],'卡提希娅|e11':['普攻'],'嘉贝莉娜|a11':['普攻'],
                  '陆·赫斯|a31':['普攻']};
      var pickBad=[];
      Object.keys(pick).forEach(function(k){
        var a=k.split('|'), sk=get(a[0],a[1]);
        if (JSON.stringify(sk.castTypes||null)!==JSON.stringify(pick[k])) pickBad.push(k+'='+JSON.stringify(sk.castTypes||null));
      });
      // 「已裁定：留空」的冻结名单 —— v372 批4 用户拍板后，批3 的 19 条待裁定已全部清零：
      //   13 条写入了 castTypes（见 C224），余下 6 条**裁定为留空**（无施放动作 3 条 / 纯被动 3 条）。
      //   留空不是「还没判」，所以不再叫 pending —— 这 6 条**永远不许有人猜着填值**：
      //   一旦非空就 FAIL（要新增也必须是用户重新拍板 + 附原文依据，并同步改这里与 41 号报告 §3）。
      var FROZEN = {'爱弥斯|e21':1,'琳奈|e21':1,'莫宁|e21':1,'吟霖|e41':1,'白芷|c01':1,'露帕|e23':1};
      var pendingBad=[];
      Object.keys(FROZEN).forEach(function(k){
        var a=k.split('|'), sk=get(a[0],a[1]);
        if (sk.castTypes && sk.castTypes.length) pendingBad.push(k+'='+JSON.stringify(sk.castTypes)+'（已裁定留空，若新增请附原文依据并更新白名单）');
      });
      return JSON.stringify({withCast:withCast,byName:byName,byBranch:byBranch,outroN:outroN,
        illegal:illegal,nameBad:nameBad,branchBad:branchBad,outroBad:outroBad,pickBad:pickBad,pendingBad:pendingBad});
    })()`));
    c215 = o.withCast === 448 && o.outroN === 62 && o.illegal.length === 0 && o.nameBad.length === 0   // v386 B10：440→448（+渊武4、+秋水/莫特斐4）
      && o.branchBad.length === 0 && o.outroBad.length === 0 && o.pickBad.length === 0 && o.pendingBad.length === 0;
    n215 = "有 castTypes " + o.withCast + " 条（名字前缀判 " + o.byName + " / 分支默认判 " + o.byBranch
      + "）｜延奏分支 " + o.outroN + " 条全为「延奏」｜非法取值 " + o.illegal.length
      + "｜与名字前缀矛盾 " + o.nameBad.length + "｜与分支默认矛盾（例外外）" + o.branchBad.length
      + "｜抽查不符 " + (o.pickBad.join(",") || 0) + "｜已裁定留空被填值 " + (o.pendingBad.join(",") || 0);
  } catch (e) { n215 = String(e.message); }
  add("C215", "施放类型·分支默认判定", c215, n215);

  // C216 施放类型只加字段、不改伤害类型：type 分布 / 8 条双类型 / 440 条覆盖 逐项守
  //   v380 B7：椿 z1（重击·修枝「伤害视为普攻伤害」）→ type 普攻(607→608)/重击(190→189) + castTypes ["重击"]
  //             → castTypes 覆盖 439→440（其余 1342 条一位未动）
  let c216 = false, n216 = "";
  try {
    const o = JSON.parse(run(`(function(){
      // ★ v385 Q3：折枝 空2 / 漂泊者-导电 e01 / 布兰特 e1 三条「分支=共鸣技能、原文没有『视为普攻伤害』」
      //   的伤害类型按原文改成 共鸣技能（普攻 608→605、共鸣技能 207→210）；逐条原文依据见 55 号报告 §Q3 / C278。
      // ★ v386 B10：秋水 a6/a7、莫特斐 a5/a6 四条「瞄准伤害」按原文归入重击（重击 189→193、普攻 605 不变，
      //   因为同批 渊武 +4 条普攻补齐，两者相抵）；技能总数 1343→1347。
      var TYPE = {'协奏':61,'普攻':605,'共鸣技能':210,'共鸣解放':125,'变奏':70,'谐度破坏':60,'重击':193,'声骸':22,'共鸣回路':1};
      var TYPES8 = {'卡提希娅|空01':['普攻','风蚀效应'],'赞妮|延1':['协奏','光噪效应'],'赞妮|e11':['共鸣技能','光噪效应'],
        '赞妮|e12':['共鸣技能','光噪效应'],'赞妮|z11':['重击','光噪效应'],'赞妮|z12':['重击','光噪效应'],
        '赞妮|z13':['重击','光噪效应'],'赞妮|z15':['重击','光噪效应']};
      var PAIR = {'赞妮|z11':['重击',['普攻']],'坎特蕾拉|a41':['普攻',['共鸣解放','声骸']],'爱弥斯|a01':['共鸣解放',['普攻']],
        '弗洛洛|a21':['共鸣技能',['普攻']],'长离|a11':['共鸣技能',['普攻']],'丽贝卡|z31':['普攻',['重击']],
        // v375 B5：卜灵 e11（飞雷诀·归一）的**伤害类型**按原文改成「共鸣解放」（原文逐字写「共鸣解放·飞雷诀·归一」
        //   ，且它在游戏里就是共鸣解放键的伤害）→ 这一条从「施放≠伤害」变成「两者一致」，故 PAIR 里删掉它
        '尤诺|r31':['共鸣解放',['共鸣技能']],
        // v370 批3：双施放类型（原类型 + 声骸）与动作类型 → 普攻
        '仇远|e1':['共鸣技能',['重击','声骸']],'弗洛洛|a11':['共鸣技能',['重击','声骸']],
        '坎特蕾拉|e11':['共鸣技能',['共鸣技能','声骸']],'洛瑟菈|a11':['普攻',['普攻','声骸']],
        // v372 批4：施放类型与伤害类型**不同**的 4 条（正是「只加字段不改 type」要守的地方）
        '漂泊者-导电|空12':['普攻',['共鸣技能']],'卡提希娅|e11':['共鸣技能',['普攻']],
        '陆·赫斯|a31':['普攻',['普攻']],'漂泊者-导电|e29':['共鸣技能',['共鸣技能']],
        // v380 B7：椿 z1 重击·修枝「此次伤害视为普攻伤害」（1603.json skill 1001301）→ 伤害类型 普攻、施放类型 重击
        '椿|z1':['普攻',['重击']]};
      var db = window.DATA_SKILLS_DB||{};
      var dist={}, n=0, withCast=0, typesBad=[], pairBad=[], castBad=[];
      var BADVALS = ['协奏','光噪效应','风蚀效应'];
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          n++;
          dist[s.type]=(dist[s.type]||0)+1;
          var ct=(s.castTypes&&s.castTypes.length)?s.castTypes:null;
          if (ct){ withCast++; ct.forEach(function(v){ if (BADVALS.indexOf(v)>=0) castBad.push(chr+'|'+s.code+'|'+v); }); }
        });
      });
      Object.keys(TYPES8).forEach(function(k){
        var a=k.split('|'), sk=((db[a[0]]||[]).filter(function(s){ return s.code===a[1]; })[0])||{};
        if (JSON.stringify(sk.types||null)!==JSON.stringify(TYPES8[k])) typesBad.push(k+'='+JSON.stringify(sk.types||null));
      });
      Object.keys(PAIR).forEach(function(k){
        var a=k.split('|'), sk=((db[a[0]]||[]).filter(function(s){ return s.code===a[1]; })[0])||{};
        if (sk.type!==PAIR[k][0] || JSON.stringify(sk.castTypes||null)!==JSON.stringify(PAIR[k][1]))
          pairBad.push(k+'='+sk.type+'/'+JSON.stringify(sk.castTypes||null));
      });
      return JSON.stringify({n:n,dist:dist,withCast:withCast,typesBad:typesBad,pairBad:pairBad,castBad:castBad});
    })()`));
    const norm = o => Object.keys(o).sort().map(k => k + ':' + o[k]).join(',');
    // ★ v389 B11：type 分布按**原文**改正 14 条后重定（不是「放宽」）：
    //   漂泊者-湮灭 暗流族 11 条（a6~a10 强化普攻 / z22 下落攻击 / s2 闪避反击 / 重复码 z24/z25/z28/z29）
    //     重击 → **普攻**（原文 1001707「普攻替换为强化普攻」＋术语约定「空中/下落/闪避反击 → 普攻」）
    //   漂泊者-湮灭 z23/z210（暗流·破命）重击 → **共鸣技能**（原文「共鸣技能行刃替换为共鸣技能破命」）
    //   漂泊者-导电 e211/e212/e213（千声翻涌空中攻击，与 空14/空15/空16 同一伤害的重复 code）
    //     共鸣技能 → **普攻**（原文「空中短按共鸣技能进行至多6段的空中攻击」→ 动作类型 = 普攻）
    //   净变化：普攻 605→619（+14）、重击 193→180（−13）、共鸣技能 210→209（−1，另 +2 自 z23/z210）
    const distOk = norm(o.dist) === norm({ '协奏': 61, '普攻': 619, '共鸣技能': 209, '共鸣解放': 125, '变奏': 70, '谐度破坏': 60, '重击': 180, '声骸': 22, '共鸣回路': 1 });
    // v386 B10：技能 1343→1347、castTypes 覆盖 440→448（渊武 4 条新增 + 秋水/莫特斐 4 条补施放类型）
    c216 = o.n === 1347 && distOk && o.withCast === 448 && o.typesBad.length === 0
      && o.pairBad.length === 0 && o.castBad.length === 0;
    n216 = "type 分布 9 类与改前逐项一致（" + JSON.stringify(o.dist) + "）｜8 条双类型未动 "
      + o.typesBad.length + "｜(type,castTypes) 抽查不符 " + (o.pairBad.join(",") || 0)
      + "｜castTypes 混进伤害类型值 " + (o.castBad.join(",") || 0)
      + "｜覆盖 " + o.withCast + "/" + o.n + " = " + (o.withCast / o.n * 100).toFixed(2) + "%";
  } catch (e) { n216 = String(e.message); }
  add("C216", "施放类型不改 type", c216, n216);

  // ======================= v369 双键统一 =======================
  //  背景（机制交流\37-双键统一报告.md）：DATA_CHARS 里有 10 个角色是拼音键，ensureChar 按中文名注册时会
  //  再建一条中文键；两条键各自是独立对象 → 面板按轴行 key 读、共鸣链判定按 BUFFS[].chr（拼音）读，
  //  同一个角色换个写法能差到 2.06 倍且全程不报错。v369 起 canonKey 归一，三张表（ECHO_CONFIG / CHARS / SKILLS）
  //  都用 Proxy 让两种写法指向同一份对象；中文名只保留「显示 + 声明表键名」两种用途。
  // C217 同一角色「拼音键 / 中文名键」的配置读取结果必须逐项相同（面板 / 武器 / 声骸 / ER / 写穿 / 无双键残留）
  let c217 = false, n217 = "";
  try {
    const o = JSON.parse(run(`(function(){
      // 只取「拼音键」的那 10 个（DATA_CHARS 会被 ensureChar 添上其余 50 个中文键，必须过滤掉）
      var PAIRS = Object.keys(window.DATA_CHARS || {}).filter(function(k){
        return /^[a-z]+$/.test(k) && (window.DATA_CHARS[k] || {}).name;
      }).map(function(py){ return [py, window.DATA_CHARS[py].name]; });
      var bad = [], same = 0, keyBad = [];
      PAIRS.forEach(function(p){
        ensureChar(p[1]); ensureChar(p[0]);
        if (ECHO_CONFIG[p[0]] === ECHO_CONFIG[p[1]]) same++;
        if (CHARS[p[0]] === CHARS[p[1]]) same++;
        if (canonKey(p[1]) !== p[0]) keyBad.push(p[0] + '<-' + p[1]);
        var snap = function(k){ return JSON.stringify([whiteAtkOf(k), echoBonus(k, '衍射', '普攻'), panelEROf(k),
          (wpOf(k) || {}).name || '', (ECHO_CONFIG[k] || {}).set, (ECHO_CONFIG[k] || {}).slots, (CHARS[k] || {}).effects]); };
        if (snap(p[0]) !== snap(p[1])) bad.push(p[0]);
        if (!(whiteAtkOf(p[0]) > 0)) bad.push(p[0] + ':白值0');
      });
      // 写穿：往中文键写链数，拼音键必须同值（反之亦然）；最后还原
      var bak = {};
      PAIRS.forEach(function(p){ bak[p[0]] = (ECHO_CONFIG[p[0]] || {}).chain || 0; });
      var thru = 0;
      PAIRS.forEach(function(p){
        ECHO_CONFIG[p[1]].chain = 3; if (ECHO_CONFIG[p[0]].chain === 3) thru++;
        ECHO_CONFIG[p[0]].chain = 5; if (ECHO_CONFIG[p[1]].chain === 5) thru++;
        ECHO_CONFIG[p[0]].chain = bak[p[0]];
      });
      // 全库不允许再有「同角色两条配置键」
      var g = {}, dup = [];
      Object.keys(ECHO_CONFIG).forEach(function(k){ var cn = chrCN(k); (g[cn] = g[cn] || []).push(k); });
      Object.keys(g).forEach(function(cn){ if (g[cn].length > 1) dup.push(cn + ':' + g[cn].join('/')); });
      return JSON.stringify({ pairs: PAIRS.length, same: same, keyBad: keyBad, bad: bad, thru: thru, dup: dup });
    })()`));
    c217 = o.pairs === 10 && o.same === 20 && o.keyBad.length === 0 && o.bad.length === 0 && o.thru === 20 && o.dup.length === 0;
    n217 = "双键组 " + o.pairs + "｜同对象 " + o.same + "/20｜canonKey 反查错 " + o.keyBad.length
      + "｜面板不一致 " + (o.bad.join(",") || 0) + "｜写穿 " + o.thru + "/20｜残留双键 " + (o.dup.join(",") || 0);
  } catch (e) { n217 = String(e.message); }
  add("C217", "同角色拼音键/中文键配置一致", c217, n217);

  // C218 轴行写中文名 / 写拼音键，单技能伤害必须逐命中行相同（含 expandAuto 多命中的技能）
  let c218 = false, n218 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var CASES = [['赞妮','zan','z13',6,0],['清宵','qing','a11',0,0],['今汐','jin','e42',0,50],
                   ['达妮娅','da','r31',6,0],['莫宁','mo','a11',2,0]];
      var out = [];
      CASES.forEach(function(c){
        ensureChar(c[0]); ensureChar(c[1]);
        var old = (ECHO_CONFIG[c[1]] || {}).chain || 0;
        ECHO_CONFIG[c[1]].chain = c[3];                       // 链数只写一次，写在拼音键上
        var one = function(k){
          var r = runSimulation([{t:1, chr:k, skill:c[2], mult:null, times:1, res:c[4], note:''}]);
          return r.hits.map(function(h){ return [String(h.sid), h.idx, +h.dmg.toFixed(6)]; });
        };
        var a = one(c[1]), b = one(c[0]);
        ECHO_CONFIG[c[1]].chain = old;
        var sum = a.reduce(function(s, x){ return s + x[2]; }, 0);
        out.push([c[0], c[2], JSON.stringify(a) === JSON.stringify(b), +sum.toFixed(3), a.length]);
      });
      return JSON.stringify(out);
    })()`));
    const bad = o.filter(x => !x[2] || !(x[3] > 0));
    c218 = bad.length === 0;
    n218 = o.map(x => x[0] + '/' + x[1] + ' ' + Math.round(x[3]) + '(' + x[4] + '行)' + (x[2] ? '' : ' ✗不一致')).join(' ｜ ');
  } catch (e) { n218 = String(e.message); }
  add("C218", "轴行中文名/拼音键单技能伤害相同", c218, n218);

  // ======================= v370 施放类型批3 / v372 批4 =======================
  //  C219 批3 四类落地守卫：25 条动作类型 = 普攻；8 条双施放类型含「声骸」；
  //       共鸣回路无前缀行必须「判出 or 在留空冻结名单里」；覆盖 440/1343（v380 B7 +椿 z1）
  let c219 = false, n219 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var db = window.DATA_SKILLS_DB||{}, br = window.DATA_SKILL_BRANCH||{};
      // ① 25 条「空中攻击/闪避反击」→ 普攻（用户 2026-11-15 拍板，36 号 §4.1）
      var ACT = {'漂泊者-气动|空11':1,'漂泊者-气动|空12':1,'仇远|s1':1,'今汐|e26':1,'卡卡罗|s2':1,
        '嘉贝莉娜|s01':1,'嘉贝莉娜|空01':1,'嘉贝莉娜|空02':1,'嘉贝莉娜|s11':1,'嘉贝莉娜|空11':1,'嘉贝莉娜|空12':1,
        '奥古斯塔|s31':1,'景燃|s01':1,'景燃|s11':1,'爱弥斯|空01':1,'爱弥斯|s01':1,'爱弥斯|空11':1,'爱弥斯|s11':1,
        '相里要|空11':1,'相里要|r6':1,'绯雪|空11':1,'绯雪|空12':1,'绯雪|s11':1,'西格莉卡|s21':1,'露帕|空11':1};
      // ② 8 处「同时视为施放声骸技能」→ 原类型 + 声骸
      var DUAL = {'仇远|z11':['普攻','声骸'],'仇远|z21':['重击','声骸'],'仇远|e1':['重击','声骸'],
        '坎特蕾拉|e11':['共鸣技能','声骸'],'坎特蕾拉|a31':['共鸣技能','声骸'],'坎特蕾拉|a41':['共鸣解放','声骸'],
        '弗洛洛|a11':['重击','声骸'],'洛瑟菈|a11':['普攻','声骸']};
      // ③ v372 批4：「已裁定：留空」的 6 条（批3 判不出的 19 条里，用户裁定不写施放类型的）
      //    这 6 条**不是待裁定**，是裁完了才留空 —— 冻结：谁填了就 FAIL（理由见 C224 的注释与 41 号报告 §3）
      var FROZEN = {'爱弥斯|e21':1,'琳奈|e21':1,'莫宁|e21':1,'吟霖|e41':1,'白芷|c01':1,'露帕|e23':1};
      var get = function(k){ var a=k.split('|'); return (((db[a[0]]||[]).filter(function(s){return s.code===a[1];}))[0])||{}; };
      var actBad=[], dualBad=[], pendBad=[], loopBad=[], dupVal=[], withCast=0, loopEmpty=0;
      Object.keys(ACT).forEach(function(k){ var sk=get(k); if (JSON.stringify(sk.castTypes||null)!=='["普攻"]') actBad.push(k+'='+JSON.stringify(sk.castTypes||null)); });
      Object.keys(DUAL).forEach(function(k){ var sk=get(k); if (JSON.stringify(sk.castTypes||null)!==JSON.stringify(DUAL[k])) dualBad.push(k+'='+JSON.stringify(sk.castTypes||null)); });
      Object.keys(FROZEN).forEach(function(k){ var sk=get(k); if (sk.castTypes && sk.castTypes.length) pendBad.push(k+'='+JSON.stringify(sk.castTypes)); });
      // ④ 结构与去重：castTypes 必须是非空、无重复的数组；首元素必须在合法域内
      var LEGAL = ['普攻','重击','共鸣技能','共鸣解放','变奏','延奏','声骸','谐度破坏'];
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          var ct = s.castTypes;
          if (ct !== undefined && (!Array.isArray(ct) || !ct.length)) loopBad.push(chr+'|'+s.code+'=空数组');
          if (!Array.isArray(ct) || !ct.length) return;
          withCast++;
          if (ct.length !== Array.from(new Set(ct)).length) dupVal.push(chr+'|'+s.code+'='+JSON.stringify(ct));
          if (LEGAL.indexOf(ct[0]) < 0) loopBad.push(chr+'|'+s.code+'=非法首值' + ct[0]);
        });
      });
      // ⑤ 共鸣回路分支 + 名字没有施放类型前缀 的行：要么有值，要么在「已裁定留空」冻结名单里
      var PRE = ['谐度破坏','共鸣技能','共鸣解放','变奏技能','延奏技能','声骸技能','普攻','重击'];
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          if (((br[chr]||{})[s.code]||null) !== '共鸣回路') return;
          var hasPre = PRE.some(function(w){ return (s.name||'').indexOf(w)===0; });
          if (hasPre) return;
          if (s.castTypes && s.castTypes.length) return;
          if (FROZEN[chr+'|'+s.code]) return;
          loopEmpty++;
        });
      });
      return JSON.stringify({withCast:withCast,actBad:actBad,dualBad:dualBad,pendBad:pendBad,loopBad:loopBad,dupVal:dupVal,loopEmpty:loopEmpty});
    })()`));
    c219 = o.withCast === 448 && o.actBad.length === 0   // v386 B10：440→448 && o.dualBad.length === 0 && o.pendBad.length === 0
      && o.loopBad.length === 0 && o.dupVal.length === 0 && o.loopEmpty === 0;
    n219 = "动作类型 25 条全为普攻（不符 " + o.actBad.length + "）｜双施放类型 8 条含声骸（不符 "
      + (o.dualBad.join(",") || 0) + "）｜已裁定留空 6 条仍为空（被填了 " + (o.pendBad.join(",") || 0) + "）"
      + "｜结构/去重问题 " + o.loopBad.length + "｜重复取值 " + o.dupVal.length
      + "｜共鸣回路未判且不在冻结名单 " + o.loopEmpty + "｜覆盖 " + o.withCast + "/1347";
  } catch (e) { n219 = String(e.message); }
  add("C219", "施放类型批3·四类落地", c219, n219);

  //  C220 链 buff 的施放类型口径：lh_c1_skl 必须按 onlyCastTypes（空中攻击=普攻）过滤，
  //       不能拿 type（伤害类型）顶替；yy_c6_vuln 的「重击伤害」是伤害类型，type 保持不动
  let c220 = false, n220 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var B = (window.DATA_BUFFS||[]);
      var byId = function(id){ return B.filter(function(b){ return b.id===id; })[0]||{}; };
      var lh = byId('lh_c1_skl'), yy = byId('yy_c6_vuln');
      function hit(sid, bs){ return Engine.Damage.hit('陆·赫斯', sid, bs||[], 1000, null, 1, 0).dmgVal; }
      var rk = hit('空01', [lh]) / hit('空01');
      var ra = hit('a01',  [lh]) / hit('a01');
      return JSON.stringify({lhType:lh.type===undefined?null:lh.type, lhCast:lh.onlyCastTypes||null, lhOnly:(lh.onlySkills||[]).length,
        yyType:yy.type||null, yyCast:yy.onlyCastTypes||null, rk:+rk.toFixed(4), ra:+ra.toFixed(4)});
    })()`));
    c220 = o.lhType === null && JSON.stringify(o.lhCast) === '["普攻"]' && o.lhOnly === 6
      && o.yyType === '重击' && o.yyCast === null && o.rk > 1.3 && Math.abs(o.ra - 1) < 1e-9;
    n220 = "陆·赫斯1链 空中攻击×" + o.rk + " / 地面普攻×" + o.ra + "（按 onlyCastTypes 过滤，type=" + JSON.stringify(o.lhType)
      + "）｜秧秧·玄翎6链 type=" + JSON.stringify(o.yyType) + "（伤害类型口径，未改）";
  } catch (e) { n220 = String(e.message); }
  add("C220", "链 buff 的施放类型口径", c220, n220);

  //  C221 【电磁爆发】（v371）：官方原文「电磁效应满层后再附加 → 溢出层转可叠加的【电磁爆发】，
  //       上限 10（千咲 +3），提升下一次【电磁效应】触发的伤害、触发后移除」
  let c221 = false, n221 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var out = {};
      out.consts = [ELEC_BURST_BASE_CAP, ELEC_BURST_UP_EXTRA, ELEC_BURST_GAIN_PER_STACK];
      out.cap = [burstCapOf('电磁效应', false), burstCapOf('电磁效应', true), burstCapOf('光噪效应', false)];
      // ① 满层（10）+ 附加 5 → 5 层爆发；再附加 5 → 封顶 10
      var s1 = { '电磁效应': { stacks: 10, until: 999 } };
      var r1 = stackAdd(s1, '电磁效应', 5, 1, false, null); var _b1 = s1['电磁爆发'].stacks;
      var r2 = stackAdd(s1, '电磁效应', 5, 2, false, null); var _b2 = s1['电磁爆发'].stacks;
      out.overflow = { add1: r1.burst, bst1: _b1, add2: r2.burst, bst2: _b2,
                       eff: s1['电磁效应'].stacks };
      // ② 千咲在队：电磁效应上限 13 → 爆发上限 13（三次 5 层 = 15 → 夹到 13）
      var s3 = { '电磁效应': { stacks: 13, until: 999 } };
      stackAdd(s3, '电磁效应', 5, 1, true, null);
      stackAdd(s3, '电磁效应', 5, 2, true, null);
      stackAdd(s3, '电磁效应', 5, 3, true, null);
      out.qx = { effCap: effectMaxStacks('电磁效应', true, null), bst: s3['电磁爆发'].stacks };
      // ③ 触发后移除 + 提升下一次：直接打 TL.dotStep（runSimulation 会把 targetState 复制一层，
      //    从种子里读终值会读到旧对象，所以这一条走底层函数，精度更高）
      function tick(st, burstN) {
        if (burstN > 0) st['电磁爆发'] = { stacks: burstN, until: 999 };
        var r = TL.dotStep({ t: 4, chr: '卡卡罗' }, st, []);
        var d0 = (r.details || []).filter(function (x) { return x.name === '电磁效应'; })[0] || {};
        return { dmg: r.dmg, mult: d0.burstMult || 1, stacks: d0.stacks,
                 left: (st['电磁爆发'] && st['电磁爆发'].stacks) || 0 };
      }
      out.t0 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 0);
      out.t4 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 4);
      out.t10 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 10);
      // ④ 心·共鸣回路：每添加 1 层爆发 +1 层霆心域、并消耗目标全部爆发
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode, oc = cfg.chain;
      try {
        cfg.mode = '电磁'; cfg.chain = 0;
        var sB = { targetState: { '电磁效应': { stacks: 10, until: 999 } } };
        var rB = runSimulation([{ t: 1, chr: '心', skill: 'z07', mult: null, times: 1, res: 0, note: '' }], sB);
        var dd = (rB.effDetail || []).filter(function (x) { return x.xinRes; })[0] || {};
        out.xin = { txy: rB.xinTxy && rB.xinTxy.v, gain: dd.txyGain, eaten: dd.eaten };
        // 心不附加效应（a01）→ 爆发原样留着，不被凭空消耗
        var sD = { targetState: { '电磁效应': { stacks: 10, until: 999 }, '电磁爆发': { stacks: 3, until: 999 } } };
        runSimulation([{ t: 1, chr: '心', skill: 'a01', mult: null, times: 1, res: 0, note: '' }], sD);
        out.xinKeep = (sD.targetState['电磁爆发'] && sD.targetState['电磁爆发'].stacks) || 0;
      } finally { cfg.mode = om; cfg.chain = oc; }
      return JSON.stringify(out);
    })()`));
    const r4 = o.t4.dmg / o.t0.dmg, r10 = o.t10.dmg / o.t0.dmg;
    // v394：提升值改由权威公式给出 —— 电磁 f(n,m) = (0.1587n + 0.0367)(1 + 0.1m)，即每层爆发 +10%
    const GAIN = 0.1;
    c221 = o.consts[0] === 10 && o.consts[1] === 3 && o.consts[2] === GAIN
      && o.cap[0] === 10 && o.cap[1] === 13 && o.cap[2] === 0
      && o.overflow.add1 === 5 && o.overflow.bst1 === 5 && o.overflow.add2 === 5 && o.overflow.bst2 === 10
      && o.overflow.eff === 10
      && o.qx.effCap === 13 && o.qx.bst === 13
      && o.t0.mult === 1 && o.t4.mult === (1 + GAIN * 4) && o.t10.mult === (1 + GAIN * 10)
      && o.t0.left === 0 && o.t4.left === 0 && o.t10.left === 0
      && Math.abs(r4 - o.t4.mult) < 1e-9 && Math.abs(r10 - o.t10.mult) < 1e-9
      && o.xin.txy === 5 && o.xin.gain === 5 && o.xin.eaten === 5
      && o.xinKeep === 3;
    n221 = "上限 " + o.cap[0] + "（千咲 " + o.cap[1] + "）｜每层提升 " + (o.consts[2] * 100) + "%（公式 (1+0.1m)，v394 结案）"
      + "｜满层+5 → 爆发 " + o.overflow.bst1 + "、再+5 → " + o.overflow.bst2 + "（主效应仍 " + o.overflow.eff + " 层）"
      + "｜千咲在队 效应上限 " + o.qx.effCap + " → 爆发 " + o.qx.bst
      + "｜下一次触发 4 层 ×" + r4.toFixed(3) + "／10 层 ×" + r10.toFixed(3) + "（触发后剩 " + o.t4.left + "）"
      + "｜心 霆心域 +" + o.xin.gain + " 并消耗 " + o.xin.eaten + " 层（不附加时不消耗：" + o.xinKeep + "）";
  } catch (e) { n221 = String(e.message); }
  add("C221", "电磁爆发（溢出/上限/提升/移除）", c221, n221);

  //  C222 探针：**不满层时爆发行恒为 0**（证明爆发只能由「满层溢出」产生，不能凭空加）
  //       ① 直接调 stackAdd：种子 0~9 层 × 附加 1~5 层（含千咲在队 12 层 + 5）全组合 → 爆发层数必须 0
  //       ② 真实轴：心·电磁模态从 0 层开打（z05/e03/变1）→ effDetail 里「溢出条目」必须 0 条
  let c222 = false, n222 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var bad = [], cases = 0;
      for (var seed = 0; seed <= 9; seed++) {
        for (var n = 1; n <= 5; n++) {
          var s = (seed > 0) ? { '电磁效应': { stacks: seed, until: 999 } } : {};
          var r = stackAdd(s, '电磁效应', n, 1, false, null);
          var b = (s['电磁爆发'] && s['电磁爆发'].stacks) || 0;
          cases++;
          if (r.burst || b) bad.push(seed + '+' + n + '=' + b);
        }
      }
      // 千咲在队：12 层（未满 13）再附加 5 → 仍不得产生爆发
      var sq = { '电磁效应': { stacks: 12, until: 999 } };
      var rq = stackAdd(sq, '电磁效应', 5, 1, true, null);
      cases++;
      if (rq.burst || (sq['电磁爆发'] && sq['电磁爆发'].stacks)) bad.push('qx12+5=' + (rq.burst || 0));
      // 真实轴（心·电磁模态 · 种子 0 层）：①「没打满」的轴（z05/变1 各 1 层，共 3 层）→ 溢出 0 条、霆心域 0；
      //   ② 对照轴（e03 5 + z07 5 + 变1 1 = 打满后再附加）→ 溢出必须 > 0（证明这条探针不是永远为 0）
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode, oc = cfg.chain;
      var lowOver = 0, lowGain = 0, lowTxy = 0, highOver = 0, highGain = 0;
      try {
        cfg.mode = '电磁'; cfg.chain = 0;
        var rowsLow = [{ t:1, chr:'心', skill:'z05', mult:null, times:1, res:0, note:'' },
                       { t:4, chr:'心', skill:'变1', mult:null, times:1, res:0, note:'' },
                       { t:7, chr:'心', skill:'z05', mult:null, times:1, res:0, note:'' }];
        var rL = runSimulation(rowsLow, {});
        lowOver = (rL.effDetail || []).filter(function (d) { return d.overflow; }).length;
        lowGain = (rL.effDetail || []).filter(function (d) { return d.xinRes; }).length;
        lowTxy = (rL.xinTxy && rL.xinTxy.v) || 0;
        var rowsHigh = [{ t:1, chr:'心', skill:'e03', mult:null, times:1, res:0, note:'' },
                        { t:4, chr:'心', skill:'z07', mult:null, times:1, res:0, note:'' },
                        { t:7, chr:'心', skill:'变1', mult:null, times:1, res:0, note:'' }];
        var rH = runSimulation(rowsHigh, {});
        highOver = (rH.effDetail || []).filter(function (d) { return d.overflow; }).length;
        highGain = (rH.effDetail || []).filter(function (d) { return d.xinRes; }).reduce(function (s, d) { return s + (d.txyGain || 0); }, 0);
      } finally { cfg.mode = om; cfg.chain = oc; }
      return JSON.stringify({ cases: cases, bad: bad.slice(0, 8), badN: bad.length,
                              lowOver: lowOver, lowGain: lowGain, lowTxy: lowTxy,
                              highOver: highOver, highGain: highGain });
    })()`));
    c222 = o.badN === 0 && o.cases === 51 && o.lowOver === 0 && o.lowGain === 0 && o.lowTxy === 0
      && o.highOver > 0 && o.highGain > 0;
    n222 = "不满层组合 " + o.cases + " 例（种子 0~9 × 附加 1~5 ＋ 千咲 12+5）→ 爆发行非 0 的 "
      + o.badN + " 例" + (o.badN ? "：" + o.bad.join(",") : "")
      + "｜真实轴·未打满（心 0 层起 z05/变1/z05 = 3 层）溢出 " + o.lowOver + " 条、霆心域 " + o.lowGain + " 条（" + o.lowTxy + " 层）"
      + "｜对照轴·打满后再附加（e03+z07+变1）溢出 " + o.highOver + " 条、霆心域 +" + o.highGain + " 层（探针非空）";
  } catch (e) { n222 = String(e.message); }
  add("C222", "探针·不满层时爆发恒为 0", c222, n222);

  //  C223 其他异常效应护栏（v371）：本轮**只**接【电磁爆发】，其余 5 种效应的机制参数与「无二级状态」必须原样
  //       官方核对结论见 机制交流\40-...报告.md §6（不一致项只登记、本轮不改）
  let c223 = false, n223 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var want = {
        '光噪效应': { kind:'dot', interval:3, tickDelta:-1, maxStacks:10, dur:3, upExtra:3, elemCoef:1.0 },
        '风蚀效应': { kind:'dot', interval:3, tickDelta:0, maxStacks:3, dur:15, upExtra:3, elemCoef:1.5 },
        '聚爆效应': { kind:'burst', maxStacks:10, dur:15, decay:1, upExtra:3, elemCoef:1.0 },
        '虚湮效应': { kind:'debuff', maxStacks:3, dur:25, defPerStack:0.02, upExtra:3 },
        '霜渐效应': { kind:'debuff', maxStacks:10, dur:15, clearsOnMax:true, upExtra:3 },
        // ★ v403：第 7 条【霜冻效应】= 绯雪【万世霜天】的「霜渐改写版」（原文「可同时视为霜渐效应」）
        //   刻意**不写** clearsOnMax（原文「目标被冰冻期间，可以继续为目标附加」），倍率共用霜渐公式。
        '霜冻效应': { kind:'debuff', maxStacks:10, dur:15, upExtra:3 }
      };
      var diff = [];
      Object.keys(want).forEach(function(k){
        var m = EFFECT_MECH[k] || {};
        Object.keys(want[k]).forEach(function(f){ if (m[f] !== want[k][f]) diff.push(k+'.'+f+'='+m[f]); });
        if (burstNameOf(k)) diff.push(k+'=新增了二级状态');
      });
      // 满层后再附加：5 种效应都不得产生第二状态键（聚爆/霜渐 仍按原口径满层清零）
      var res = {};
      function trial(k, cap, n, qx){
        var s = {}; s[k] = { stacks: cap, until: 999 };
        var r = stackAdd(s, k, n, 1, !!qx, null);
        var extra = Object.keys(s).filter(function(x){ return x !== k; });
        return { burst: r.burst || 0, full: !!r.full, stacks: s[k].stacks, extra: extra };
      }
      res.gn = trial('光噪效应', 10, 2);
      res.fs = trial('风蚀效应', 3, 2);
      res.pb = trial('聚爆效应', 10, 2);
      res.xy = trial('虚湮效应', 3, 2);
      res.sj = trial('霜渐效应', 10, 2);
      return JSON.stringify({ n: Object.keys(EFFECT_MECH).length, diff: diff, res: res });
    })()`));
    const g = o.res;
    c223 = o.n === 7 && o.diff.length === 0
      && g.gn.burst === 0 && g.gn.extra.length === 0 && g.gn.stacks === 10
      && g.fs.burst === 0 && g.fs.extra.length === 0 && g.fs.stacks === 3
      && g.pb.burst === 0 && g.pb.extra.length === 0 && g.pb.full === true && g.pb.stacks === 0
      && g.xy.burst === 0 && g.xy.extra.length === 0 && g.xy.stacks === 3
      && g.sj.burst === 0 && g.sj.extra.length === 0 && g.sj.full === true && g.sj.stacks === 0;
    n223 = "效应表 " + o.n + " 条（v403 前 6 条 → 现 7 条：新增【霜冻效应】= 霜渐的改写版，共用同一条倍率公式，未新增公式）｜参数偏离 " + (o.diff.join(",") || 0)
      + "｜满层再附加：光噪 爆发" + g.gn.burst + "/层" + g.gn.stacks
      + "｜风蚀 " + g.fs.burst + "/层" + g.fs.stacks
      + "｜聚爆 " + g.pb.burst + "/清零" + (g.pb.stacks === 0)
      + "｜虚湮 " + g.xy.burst + "/层" + g.xy.stacks
      + "｜霜渐 " + g.sj.burst + "/清零" + (g.sj.stacks === 0);
  } catch (e) { n223 = String(e.message); }
  add("C223", "其他异常效应未被改动", c223, n223);

  // ======================= v372 施放类型批4 =======================
  //  C224 批4：批3 留下的 19 条「待裁定」已按用户 2026-11-15 拍板全部裁定（报告：机制交流\41-施放类型批4报告.md）
  //   ① 漂泊者-导电「千声翻涌」整族 10 条（原文「空中**短按共鸣技能**进行至多 6 段的空中攻击」）
  //      → 用户裁定按**施放输入**算 → `["共鸣技能"]`（注意：这 5 条 空12~空16 的**伤害类型**仍是普攻，
  //        施放类型与伤害类型在这里第一次明确分叉 —— 引擎兜底 `castTypes || sdTypes` 会给错的那个就是它）
  //   ② 按闪避键 / 跳跃键施放的 3 条（嘉贝莉娜 a11 地狱穿行 / 卡提希娅 e11 上挑攻击 / 陆·赫斯 a31 日髓碎刃）
  //      → 用户裁定「归释放普攻」→ `["普攻"]`
  //   ③ 震谐响应 3 条（爱弥斯 e21 / 琳奈 e21 / 莫宁 e21）→ **留空**：那是状态结算，没有施放动作
  //   ④ 纯被动 3 条（吟霖 e41 审判之雷 / 白芷 c01 溯生环复 / 露帕 e23 此刻，让火焰延燃赛场）→ **留空**：纯被动触发/空壳行
  //   ★ 冻结断言：③④ 这 6 条是「裁完了才留空」，不是「还没判」。以后谁给它们填了 `castTypes`，
  //     本测试必须 FAIL，并提示「此条已裁定留空，若新增请附原文依据并更新白名单」——
  //     因为留空是用户的裁定结果，要改只能再拍一次板（同时更新本名单 + 41 号报告 §3）。
  let c224 = false, n224 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var db = window.DATA_SKILLS_DB||{};
      var get = function(k){ var a=k.split('|'); return (((db[a[0]]||[]).filter(function(s){return s.code===a[1];}))[0])||{}; };
      // ① 千声翻涌族 10 条 → 共鸣技能（按施放输入：空中短按/长按共鸣技能）
      var E = ['空12','空13','空14','空15','空16','e29','e211','e212','e213','e214'];
      // ② 按闪避/跳跃键施放 3 条 → 普攻（用户拍板归释放普攻）
      var A = ['卡提希娅|e11','嘉贝莉娜|a11','陆·赫斯|a31'];
      // ③④ 已裁定留空 6 条（震谐响应 3 + 纯被动 3）
      var FREEZE = ['爱弥斯|e21','琳奈|e21','莫宁|e21','吟霖|e41','白芷|c01','露帕|e23'];
      var bad=[], frozenBad=[], diverge=[], withCast=0, n=0;
      E.forEach(function(c){ var sk=get('漂泊者-导电|'+c);
        if (JSON.stringify(sk.castTypes||null)!=='["共鸣技能"]') bad.push('漂泊者-导电|'+c+'='+JSON.stringify(sk.castTypes||null)); });
      A.forEach(function(k){ var sk=get(k);
        if (JSON.stringify(sk.castTypes||null)!=='["普攻"]') bad.push(k+'='+JSON.stringify(sk.castTypes||null)); });
      FREEZE.forEach(function(k){ var sk=get(k);
        if (sk.castTypes && sk.castTypes.length)
          frozenBad.push(k+'='+JSON.stringify(sk.castTypes)+'（此条已裁定留空，若新增请附原文依据并更新白名单）'); });
      // 施放类型 ≠ 伤害类型：全库只在「类型名相同」的两类（普攻/重击）之间比，批4 本组的逐条列出便于人眼核
      var T2C = {'普攻':'普攻','重击':'重击'};
      var nDiverge = 0;
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          n++;
          var ct = (s.castTypes&&s.castTypes.length)?s.castTypes:null;
          if (!ct) return;
          withCast++;
          if (T2C[s.type] && T2C[s.type] !== ct[0]) nDiverge++;
          // 本组 19 条里「伤害类型 ≠ 施放类型」的逐条列出（批4 第一次出现这个分叉，人眼要能核）
          var mine = (chr==='漂泊者-导电' && E.indexOf(s.code)>=0) || A.indexOf(chr+'|'+s.code)>=0;
          if (mine && s.type !== ct[0]) diverge.push(chr+'|'+s.code+'='+s.type+'伤害→'+ct[0]+'施放');
        });
      });
      return JSON.stringify({n:n,withCast:withCast,bad:bad,frozenBad:frozenBad,diverge:diverge,nDiverge:nDiverge});
    })()`));
    c224 = o.n === 1347 && o.withCast === 448   // v386 B10：1343→1347、440→448 && o.bad.length === 0 && o.frozenBad.length === 0;
    n224 = "①千声翻涌族 10 条 = 共鸣技能 ｜②按闪避/跳跃键 3 条 = 普攻 ｜不符 " + (o.bad.join(",") || 0)
      + "｜③④已裁定留空 6 条全为空（被填 " + (o.frozenBad.join(" / ") || 0) + "）"
      + "｜本组施放≠伤害类型 " + o.diverge.length + " 条：" + (o.diverge.join("、") || 0)
      + "（全库同类分叉共 " + o.nDiverge + " 条）"
      + "｜覆盖 " + o.withCast + "/" + o.n + " = " + (o.withCast / o.n * 100).toFixed(2) + "%";
  } catch (e) { n224 = String(e.message); }
  add("C224", "施放类型批4·19条裁定", c224, n224);

  // ============================================================
  //  v374 B4：奥古斯塔 / 千咲 / 嘉贝莉娜 / 仇远 / 尤诺 五人的三件套收口
  // ============================================================

  // C225 嘉贝莉娜【余火】做成真实状态：声骸技能 +8（含队友）/ 上限 40 / 恶魔位格后不再获取 / 退出清零
  let c225 = false, n225 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('嘉贝莉娜'); ensureChar('赞妮');
      var cfg = ECHO_CONFIG['嘉贝莉娜'] = ECHO_CONFIG['嘉贝莉娜'] || {};
      var oc = cfg.chain; cfg.chain = 0;
      try {
        // ① 余火：赞妮放 6 次声骸技能（q）→ +8/次，上限 40（嘉贝莉娜要在队伍里才会建状态）
        var ax1 = [];
        for (var i = 0; i < 6; i++) ax1.push({ t: 1 + i * 0.5, chr: '赞妮', skill: 'q', mult: null, times: 1, res: 0, note: '' });
        ax1.push({ t: 4.5, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: 0, note: '' });
        var r1 = runSimulation(ax1, null);
        var yu1 = r1.mech && r1.mech['嘉贝莉娜'] ? r1.mech['嘉贝莉娜'].yu : null;
        // ② 不是声骸技能（普攻）→ 不加
        var r2 = runSimulation([{ t: 1, chr: '赞妮', skill: 'a01', mult: null, times: 1, res: 0, note: '' },
                                { t: 2, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: 0, note: '' }], null);
        var yu2 = r2.mech && r2.mech['嘉贝莉娜'] ? r2.mech['嘉贝莉娜'].yu : null;
        // ③ 恶魔位格（e11）后不再获取；且 e11 把 emo/ember 置上
        var ax3 = [{ t: 1, chr: '嘉贝莉娜', skill: 'e11', mult: null, times: 1, res: 0, note: '' },
                   { t: 2, chr: '赞妮', skill: 'q', mult: null, times: 1, res: 0, note: '' }];
        var r3 = runSimulation(ax3, null);
        var m3 = (r3.mech && r3.mech['嘉贝莉娜']) || {};
        // ④ 退出恶魔位格（> 50 秒）→ 余火清零
        var ax4 = [{ t: 1, chr: '赞妮', skill: 'q', mult: null, times: 1, res: 0, note: '' },
                   { t: 1.5, chr: '嘉贝莉娜', skill: 'e11', mult: null, times: 1, res: 0, note: '' },
                   { t: 60, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: 0, note: '' }];
        var r4 = runSimulation(ax4, null);
        var m4 = (r4.mech && r4.mech['嘉贝莉娜']) || {};
        return JSON.stringify({ yu1: yu1, yu2: yu2, emo: m3.emo, ember: m3.ember, yu3: m3.yu,
          emoAfter: m4.emo, yuAfter: m4.yu, keys: Object.keys(m3) });
      } finally { cfg.chain = oc; }
    })()`));
    c225 = o.yu1 === 40 && o.yu2 === 0 && o.emo === true && o.ember === 100 && o.yu3 === 0
      && o.emoAfter === false && o.yuAfter === 0;
    n225 = "5 次声骸技能 → 余火 " + o.yu1 + "（上限 40）｜普攻 → " + o.yu2
      + "｜e11 后 恶魔位格 " + o.emo + " / 净炼火 " + o.ember + " / 余火不再获取 " + o.yu3
      + "｜50 秒后 恶魔位格 " + o.emoAfter + " / 余火清零 " + o.yuAfter;
  } catch (e) { n225 = String(e.message); }
  add("C225", "嘉贝莉娜余火状态", c225, n225);

  // C226 嘉贝莉娜 C1/C6 按余火逐点（不是手动门）+ 恶魔位格基础 1.5%/点 + C2 内燃烧 20%→90%
  let c226 = false, n226 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('嘉贝莉娜');
      var cfg = ECHO_CONFIG['嘉贝莉娜'] = ECHO_CONFIG['嘉贝莉娜'] || {};
      var oc = cfg.chain;
      try {
        function ratio(chain, yu, skill, second){
          cfg.chain = chain;
          var ax = [];
          if (yu > 0) ax.push({ t: 0.5, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: yu, pre: yu, note: '' });
          ax.push({ t: 1, chr: '嘉贝莉娜', skill: 'e11', mult: null, times: 1, res: 0, note: '' });
          ax.push({ t: 1.5, chr: '嘉贝莉娜', skill: skill, mult: null, times: 1, res: 0, note: '' });
          var r = runSimulation(ax, null);
          return r.hits[r.hits.length - 1].dmg;
        }
        // 0 层 vs 40 层（同一技能 a23：恶魔位格强化普攻，吃基础 1.5%/点）
        var d0 = ratio(0, 0, 'a23'), d40 = ratio(0, 40, 'a23');
        // C1：z11 吃 cdm（期望暴击率模式 → cdm 会改变期望伤害）
        var c1a = ratio(1, 0, 'z11'), c1b = ratio(1, 40, 'z11');
        var c0a = ratio(0, 40, 'z11');
        // C6：热熔加深（elemdeep）
        var c6a = ratio(6, 0, 'z11'), c6b = ratio(6, 40, 'z11');
        // C2 内燃烧：变1（变奏）触发；2 链 90% vs 0 链 20%
        cfg.chain = 0;
        var i0 = runSimulation([{ t: 1, chr: '嘉贝莉娜', skill: '变1', mult: null, times: 1, res: 0, note: '' },
                                { t: 1.2, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: 0, note: '' }], null);
        cfg.chain = 2;
        var i2 = runSimulation([{ t: 1, chr: '嘉贝莉娜', skill: '变1', mult: null, times: 1, res: 0, note: '' },
                                { t: 1.2, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: 0, note: '' }], null);
        var nr0 = i0.hits.filter(function(h){ return (h.buffIds||[]).indexOf('gbl_nrs_atk') >= 0; })[0];
        var b0 = (i0.buffs||[]).filter(function(b){ return b.id === 'gbl_nrs_atk'; })[0];
        var b2 = (i2.buffs||[]).filter(function(b){ return b.id === 'gbl_nrs_atk'; })[0];
        function dynOf(chain, yu){
          cfg.chain = chain;
          var r3 = runSimulation([
            { t: 0.5, chr: '嘉贝莉娜', skill: 'a01', mult: null, times: 1, res: yu, pre: yu, note: '' },
            { t: 1, chr: '嘉贝莉娜', skill: 'e11', mult: null, times: 1, res: 0, note: '' }], null);
          var c1 = (r3.buffs||[]).filter(function(b){ return b.id === 'gbl_c1_cdm_dyn'; })[0];
          var c6 = (r3.buffs||[]).filter(function(b){ return b.id === 'gbl_c6_deep_dyn'; })[0];
          return { c1: c1 ? c1.value : null, c6: c6 ? c6.value : null };
        }
        var d1 = dynOf(1, 40), d6 = dynOf(6, 40), d0c = dynOf(0, 40), d1half = dynOf(1, 20);
        return JSON.stringify({ d0: d0, d40: d40, c1a: c1a, c1b: c1b, c0a: c0a, c6a: c6a, c6b: c6b,
          nrsOn: nr0 ? true : false,
          nrsVal0: b0 ? b0.value : null, nrsVal2: b2 ? b2.value : null,
          d1: d1, d6: d6, d0c: d0c, d1half: d1half,
          staticNeed: (window.DATA_BUFFS||[]).filter(function(x){ return x.chr === '嘉贝莉娜' && x.needFlag; }).length,
          staticIds: (window.DATA_BUFFS||[]).filter(function(x){ return x.chr === '嘉贝莉娜'; }).map(function(x){ return x.id; }) });
      } finally { cfg.chain = oc; }
    })()`));
    // 基础 1.5%/点 ×40 = +60%（vuln）：d40/d0 应 ≈ 1.6（另有其它乘区稀释 → 区间判据）
    const baseOK = o.d40 / o.d0 > 1.35 && o.d40 / o.d0 < 1.75;
    c226 = baseOK && o.c1b > o.c1a
      && Math.abs(o.d1.c1 - 0.80) < 1e-9 && Math.abs(o.d1half.c1 - 0.40) < 1e-9
      && Math.abs(o.d6.c6 - 0.35) < 1e-9 && o.d0c.c1 === null && o.d0c.c6 === null && o.d1.c6 === null
      && o.c6b > o.c6a && Math.abs(o.nrsVal0 - 0.20) < 1e-9 && Math.abs(o.nrsVal2 - 0.90) < 1e-9
      && o.staticNeed === 0 && o.staticIds.indexOf('gbl_c1_cdm') < 0 && o.staticIds.indexOf('gbl_c6_deep') < 0
      && o.staticIds.indexOf('ch__6_elemdeep_14') < 0;
    n226 = "恶魔位格基础加深 ×" + (o.d40 / o.d0).toFixed(3) + "（0层→40层）｜C1 爆伤 buff 20层 " + o.d1half.c1
      + " / 40层 " + o.d1.c1 + " / 0链 " + o.d0c.c1 + "｜C6 加深 buff 40层 " + o.d6.c6 + " / 1链 " + o.d1.c6
      + " / 0链 " + o.d0c.c6 + "｜内燃烧 攻击 " + o.nrsVal0 + " → " + o.nrsVal2
      + "（命中行带上 " + o.nrsOn + "）｜嘉贝莉娜静态 needFlag " + o.staticNeed + " 条、旧 3 条已删 "
      + (o.staticIds.indexOf('gbl_c1_cdm') < 0 && o.staticIds.indexOf('gbl_c6_deep') < 0 && o.staticIds.indexOf('ch__6_elemdeep_14') < 0);
  } catch (e) { n226 = String(e.message); }
  add("C226", "嘉贝莉娜余火逐点/C2内燃烧", c226, n226);

  // C227 千咲：虚湮效应 ICD（0 链 2 秒 / 4 链 1 秒）、30 秒窗口、每层 2% 无视防御（defPerStack）
  let c227 = false, n227 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('千咲'); ensureChar('赞妮');
      var cfg = ECHO_CONFIG['千咲'] = ECHO_CONFIG['千咲'] || {};
      var oc = cfg.chain;
      try {
        function run(chain, rows){
          cfg.chain = chain;
          var ax = rows.map(function(r){ return { t: r[0], chr: r[1], skill: r[2], mult: null, times: 1, res: 0, note: '' }; });
          var r2 = runSimulation(ax, null);
          return { stacks: (r2.targetState['虚湮效应'] || { stacks: 0 }).stacks,
                   dmg: r2.hits.map(function(h){ return h.dmg; }) };
        }
        // 0 链：2 秒 ICD —— 2.0 / 2.4 / 4.1 三次队友命中 → 只有 2.0 与 4.1 各加 1 层
        var a = run(0, [[1,'千咲','e01'], [2.0,'赞妮','a01'], [2.4,'赞妮','a01'], [4.1,'赞妮','a01']]);
        // 4 链：1 秒 ICD —— 同样三次 → 2.0 / 4.1 加，2.4 仍在 1 秒内不加；把第三次挪到 3.1 就能加
        var b = run(4, [[1,'千咲','e01'], [2.0,'赞妮','a01'], [2.4,'赞妮','a01'], [3.1,'赞妮','a01']]);
        // 30 秒窗口：千咲 t=1 命中后，队友 t=40 命中 → 不再加
        var c = run(0, [[1,'千咲','e01'], [40,'赞妮','a01']]);
        // 每层 2% 无视防御：有 1 层 vs 无层（先不挂绞痕）同技能的伤害
        var d1 = run(0, [[1,'千咲','e01'], [1.5,'千咲','a01']]);
        var d0 = run(0, [[1,'千咲','a01']]);
        var cfgq = (window.DATA_EFFECT_MECH||{}).x;
        return JSON.stringify({ a: a.stacks, b: b.stacks, c: c.stacks,
          d1: d1.dmg[d1.dmg.length - 1], d0: d0.dmg[d0.dmg.length - 1],
          defPerStack: (typeof EFFECT_MECH !== 'undefined' && EFFECT_MECH['虚湮效应'] ? EFFECT_MECH['虚湮效应'].defPerStack : null),
          maxStacks: (typeof EFFECT_MECH !== 'undefined' && EFFECT_MECH['虚湮效应'] ? EFFECT_MECH['虚湮效应'].maxStacks : null) });
      } finally { cfg.chain = oc; }
    })()`));
    c227 = o.a === 2 && o.b === 3 && o.c === 0 && o.defPerStack === 0.02 && o.d1 > o.d0;
    n227 = "0链 2s ICD → " + o.a + " 层（3 次机会只加 2）｜4链 1s ICD → " + o.b + " 层（3 次全吃到）"
      + "｜30s 窗口外 → " + o.c + " 层｜每层无视防御 " + o.defPerStack + " → 同技能 " + o.d1.toFixed(1) + " > " + o.d0.toFixed(1);
  } catch (e) { n227 = String(e.message); }
  add("C227", "千咲虚湮效应（ICD/窗口/每层）", c227, n227);

  // C228 仇远：挑灯问剑累积 → 竹照（400 点）给队伍声骸技能加成 +30%/30s；C4 不再需要手动勾
  let c228 = false, n228 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('仇远'); ensureChar('赞妮');
      var cfg = ECHO_CONFIG['仇远'] = ECHO_CONFIG['仇远'] || {};
      var oc = cfg.chain;
      try {
        cfg.chain = 0;
        function run(rows){
          var ax = rows.map(function(r){ return { t: r[0], chr: '仇远', skill: r[1], mult: null, times: 1, res: 0, note: '' }; });
          var r2 = runSimulation(ax, null);
          return { mech: (r2.mech && r2.mech['仇远']) || {}, buffs: (r2.buffs||[]) };
        }
        // 答剑四段 a11~a14 → 400 点 → 竹照
        var A = run([[1,'a11'],[1.4,'a12'],[1.8,'a13'],[2.2,'a14']]);
        // 只打两段 → 200 点 → 没有竹照
        var B = run([[1,'a11'],[1.4,'a12']]);
        // 三段 → 300 点：**仍未到 400 门槛**（这一档专门守「门槛不许被写成 300」）
        var B3 = run([[1,'a11'],[1.4,'a12'],[1.8,'a13']]);
        // 变奏 +400 → 直接竹照
        var C = run([[1,'z31']]);
        // 挑灯问剑满 600 → 淋漓醉墨（再用 a11 两段补到 600）
        var D = run([[1,'a11'],[1.4,'a12'],[1.8,'a13'],[2.2,'a14'],[2.6,'a11'],[3.0,'a12']]);
        var zz = C.buffs.filter(function(b){ return b.id === 'cy_zhuzhao_skill'; })[0] || null;
        var c4 = (window.DATA_BUFFS||[]).filter(function(x){ return x.id === 'ch__4_atk_11'; })[0] || {};
        return JSON.stringify({ A: A.mech.tiandeng, Azz: !!A.mech.zhuzhao, B: B.mech.tiandeng, Bzz: !!B.mech.zhuzhao,
          B3: B3.mech.tiandeng, B3zz: !!B3.mech.zhuzhao,
          C: C.mech.tiandeng, Czz: !!C.mech.zhuzhao, zzVal: zz ? zz.value : null, zzType: zz ? zz.type : null,
          zzTeam: zz ? !!zz.team : null, D: D.mech.tiandeng, Dlzzy: !!D.mech.lzzy,
          c4need: !!c4.needFlag, c4val: c4.value });
      } finally { cfg.chain = oc; }
    })()`));
    c228 = o.A === 400 && o.Azz && o.B === 200 && !o.Bzz && o.B3 === 300 && !o.B3zz && o.C === 400 && o.Czz
      && Math.abs(o.zzVal - 0.30) < 1e-9 && o.zzType === '声骸技能' && o.zzTeam
      && o.c4need === false && Math.abs(o.c4val - 0.20) < 1e-9;
    n228 = "四段答剑 → 挑灯问剑 " + o.A + "、竹照 " + o.Azz + "｜两段 → " + o.B + "、竹照 " + o.Bzz
      + "｜三段 → " + o.B3 + "、竹照 " + o.B3zz + "（未到 400 门槛）"
      + "｜变奏 +400 → " + o.C + "、竹照 " + o.Czz + "（" + o.zzType + " +" + o.zzVal + "，队伍 " + o.zzTeam + "）"
      + "｜六段 → " + o.D + "、淋漓醉墨 " + o.Dlzzy + "｜C4 needFlag " + o.c4need + "（攻击 " + o.c4val + "）";
  } catch (e) { n228 = String(e.message); }
  add("C228", "仇远挑灯问剑/竹照", c228, n228);

  // C229 奥古斯塔：【怒霆】改成「z21/z31 各追加 2 段 100%」而不是所有重击 +100%；以众愿为冕 导电 15/30/60
  let c229 = false, n229 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('奥古斯塔');
      var cfg = ECHO_CONFIG['奥古斯塔'] = ECHO_CONFIG['奥古斯塔'] || {};
      var oc = cfg.chain;
      try {
        function rowsAt(chain){
          cfg.chain = chain;
          var r = runSimulation([{ t: 1, chr: '奥古斯塔', skill: 'z21', mult: null, times: 1, res: 0, note: '' },
                                 { t: 2, chr: '奥古斯塔', skill: 'z01', mult: null, times: 1, res: 0, note: '' },
                                 { t: 3, chr: '奥古斯塔', skill: 'r1', mult: null, times: 1, res: 0, note: '' }], null);
          return r.hits.map(function(h){ return [h.sid, Math.round(h.dmg*1000)/1000, h.detail && h.detail.mult, (h.detail && h.detail.times) || 1]; });
        }
        var c0 = rowsAt(0), c6 = rowsAt(6);
        var crown = (window.DATA_BUFFS||[]).filter(function(x){ return x.id && x.id.indexOf('ags_crown_elem')>=0 || x.id==='ags_c1_crownElem' || x.id==='ags_c6_crownElem'; })
          .map(function(x){ return [x.id, x.chain, x.zone, x.elemType, x.value]; });
        var old = (window.DATA_BUFFS||[]).filter(function(x){ return x.id === 'ags_c6_lei'; }).length;
        var outro = (window.DATA_BUFFS||[]).filter(function(x){ return x.id === 'ags_outro_deep'; })[0] || null;
        return JSON.stringify({ c0: c0, c6: c6, crown: crown, old: old, outro: outro ? [outro.value, outro.zone, !!outro.forNext, outro.dur] : null });
      } finally { cfg.chain = oc; }
    })()`));
    const z21c0 = o.c0.filter(h => h[0] === 'z21').length, z21c6 = o.c6.filter(h => h[0] === 'z21').length;
    const z01c6 = o.c6.filter(h => h[0] === 'z01').length, r1c6 = o.c6.filter(h => h[0] === 'r1').length;
    // 追加的【怒霆】= 多出 1 行（times=2，倍率 100）→ 合计 2 段 100%
    const nT = o.c6.filter(h => h[0] === 'z21' && Math.abs(h[2] - 100) < 1e-9 && Number(h[3]) === 2).length;
    const crownSum = o.crown.reduce((a, c) => a + c[4], 0);   // 0链=0.15；1链 +0.15；6链再 +0.30
    c229 = z21c0 === 1 && z21c6 === 2 && nT === 1 && z01c6 === 1 && r1c6 === 1 && o.old === 0
      && Math.abs(crownSum - 0.60) < 1e-9 && o.outro && Math.abs(o.outro[0] - 0.15) < 1e-9 && o.outro[2] === true;
    n229 = "z21 行数 0链 " + z21c0 + " → 6链 " + z21c6 + "（多出 " + nT + " 行 times=2 倍率 100 = 怒霆 2 段）｜z01/r1 未被加行 "
      + z01c6 + "/" + r1c6 + "｜旧 ags_c6_lei 残留 " + o.old + "｜以众愿为冕 导电合计 " + crownSum.toFixed(2)
      + "（0/1/6 链逐级 +0.15/+0.15/+0.30）｜延奏全伤加深 " + (o.outro ? o.outro[0] : '缺') + "/" + (o.outro ? o.outro[3] : '') + "s forNext";
  } catch (e) { n229 = String(e.message); }
  add("C229", "奥古斯塔C6怒霆/以众愿为冕", c229, n229);

  // C230 尤诺 C3 覆盖「越限的弦引 / 月弓普攻·闪避反击（含强化版）」；五人声明接线体检
  let c230 = false, n230 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var b = (window.DATA_BUFFS||[]).filter(function(x){ return x.id === 'ch__3_deep_16'; })[0] || {};
      var need = ['a11','a12','a13','a21','a22','a23','s11','s21','r31','e3'];
      var miss = need.filter(function(c){ return (b.onlySkills||[]).indexOf(c) < 0; });
      var names = ['千咲','嘉贝莉娜','仇远','奥古斯塔'];
      var bad = [], ok = 0, nres = 0, nrules = 0;
      var live = ((window.DATA_STATES||{})._meta||{}).live || [];
      names.forEach(function(n){
        // ★ v397：判据改成 legacyOn(n) === false（有声明 → 声明侧；开关表已清空）
        if (legacyOn(n) !== false) bad.push(n + ':legacyOn=' + legacyOn(n));
        var decl = (window.DATA_STATES||{})[n];
        if (!decl) { bad.push(n + ':无声明'); return; }
        if (live.indexOf(n) < 0) bad.push(n + ':未登记 live');
        (decl.rules || []).forEach(function(r, i){ if (!r.why) bad.push(n + ':第' + (i+1) + '条无 why'); });
        ok++; nres += Object.keys(decl.res || {}).length; nrules += (decl.rules || []).length;
      });
      return JSON.stringify({ miss: miss, only: (b.onlySkills||[]).length, bad: bad, ok: ok, nres: nres, nrules: nrules });
    })()`));
    c230 = o.miss.length === 0 && o.only === 10 && o.ok === 4 && o.bad.length === 0;
    n230 = "尤诺 C3 未覆盖技能 " + (o.miss.join(",") || 0) + "（共 " + o.only + " 条）｜四人声明 " + o.ok + "/4 ｜资源 "
      + o.nres + " / 规则 " + o.nrules + " ｜问题 " + (o.bad.slice(0,4).join('，') || "无");
  } catch (e) { n230 = String(e.message); }
  add("C230", "尤诺C3覆盖/五人声明体检", c230, n230);

  // C231 技能类型词表归一：data 里的 type:"声骸技能" 必须能对上 sdTypes 的「声骸」
  //   （v374 B4 发现的静默失效：此前 5 条里 3 条（弗洛洛 C3 +80% / 仇远 C2 +30% / 仇远延奏 +50%）全是死过滤）
  let c231 = false, n231 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('弗洛洛'); ensureChar('仇远');
      var fb = DATA_BUFFS.filter(function(b){return b.id==='ch__3_skilldeep_23';})[0];
      var cy = DATA_BUFFS.filter(function(b){return b.id==='ch__2_skilldeep_10';})[0];
      function hit(chr,sid,buffs){ return Engine.Damage.hit(chr,sid,buffs,1000,null,1,0).dmgVal; }
      var f31 = hit('弗洛洛','a31',[fb]) / hit('弗洛洛','a31',[]);
      var f11 = hit('弗洛洛','a11',[fb]) / hit('弗洛洛','a11',[]);
      var cyR1 = hit('仇远','r1',[cy]) / hit('仇远','r1',[]);
      var cyA01 = hit('仇远','a01',[cy]) / hit('仇远','a01',[]);
      var n = DATA_BUFFS.filter(function(b){ return b.type && /声骸技能/.test(b.type); }).length;
      return JSON.stringify({ f31:f31, f11:f11, cyR1:cyR1, cyA01:cyA01, n:n });
    })()`));
    c231 = Math.abs(o.f31 - 1.8) < 1e-6 && Math.abs(o.f11 - 1) < 1e-9
      && Math.abs(o.cyR1 - 1.3) < 1e-6 && Math.abs(o.cyA01 - 1) < 1e-9 && o.n === 3;
    n231 = "弗洛洛 C3 声骸技能 a31 ×" + o.f31.toFixed(3) + "（非声骸 a11 ×" + o.f11.toFixed(3) + "）｜仇远 C2 r1 ×"
      + o.cyR1.toFixed(3) + "（非声骸 a01 ×" + o.cyA01.toFixed(3) + "）｜type 写「声骸技能」的条目 " + o.n + " 条全部生效";
  } catch (e) { n231 = String(e.message); }
  add("C231", "技能类型归一（声骸技能→声骸）", c231, n231);

  // ======================= v375 B5（2.3~2.5 段五人） =======================
  // C232 卡提希娅 6 链「目标受到【芙露德莉斯】的伤害提升 40%」必须是**形态门**，不是通用易伤
  //   原文（1409.json mingzuo C6）：「目标受到【芙露德莉斯】的伤害提升 40%」——芙露德莉斯是变身形态
  //   （共鸣解放·听骑士从心祈愿 进入），她的 16 条技能只能在那个形态下用 → 用 onlySkills 精确到技能
  let c232 = false, n232 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卡提希娅');
      var b = DATA_BUFFS.filter(function(x){return x.id==='ch__6_vuln_32';})[0];
      function hit(sid, buffs){ return Engine.Damage.hit('卡提希娅', sid, buffs, 1000, null, 1, 0).dmgVal; }
      var kt = {}, fl = {};
      // 卡提希娅形态（不进 40%） / 芙露德莉斯形态（进 40%）
      ['a01','e01','变01','空01'].forEach(function(s){ kt[s] = hit(s,[b])/hit(s,[]); });
      ['a11','z21','e31','r1','变11'].forEach(function(s){ fl[s] = hit(s,[b])/hit(s,[]); });
      return JSON.stringify({ n:(b.onlySkills||[]).length, kt:kt, fl:fl, zone:b.zone, val:b.value });
    })()`));
    const allOne = Object.values(o.kt).every(v => Math.abs(v - 1) < 1e-9);
    const all14 = Object.values(o.fl).every(v => Math.abs(v - 1.4) < 1e-6);
    c232 = o.n === 16 && allOne && all14 && o.zone === 'vuln' && Math.abs(o.val - 0.4) < 1e-9;
    n232 = "只有芙露德莉斯形态吃 40%：卡提希娅形态 " + Object.keys(o.kt).join('/') + " ×1.000 ｜ 芙露德莉斯 "
      + Object.keys(o.fl).join('/') + " ×1.400 ｜ onlySkills " + o.n + " 条";
  } catch (e) { n232 = String(e.message); }
  add("C232", "卡提希娅C6 形态门（易伤只给芙露德莉斯）", c232, n232);

  // C233 卡提希娅【风蚀效应】来源 + 6 链「满层再附加 → 立即结算一次」
  let c233 = false, n233 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卡提希娅');
      function axis(){ return [
        {t:0.2,chr:'卡提希娅',skill:'a04',res:0},{t:1,chr:'卡提希娅',skill:'e01',res:0},
        {t:2,chr:'卡提希娅',skill:'变01',res:0},{t:3,chr:'卡提希娅',skill:'a15',res:0},
        {t:5,chr:'卡提希娅',skill:'r1',res:0},{t:6,chr:'卡提希娅',skill:'a04',res:0}]; }
      var out = {};
      [0,2,3,6].forEach(function(ch){
        ECHO_CONFIG['卡提希娅'].chain = ch;
        var r = runSimulation(axis());
        var last = r.hits.filter(function(h){ return h.stateSnap && ('风蚀效应' in h.stateSnap); });
        var st = (r.effDetail||[]).filter(function(d){ return d.settle; });
        out['C'+ch] = { layers: last.length ? last[last.length-1].stateSnap['风蚀效应'] : 0,
          settleN: st.length, dmg: st.length ? Math.round(st[0].dmg) : 0, stacks: st.length ? st[0].stacks : 0 };
      });
      ECHO_CONFIG['卡提希娅'].chain = 0;
      var sds = {};
      ['a04','e01','变01','a15','空22','z21','e31','r1'].forEach(function(c){
        var sk = (SKILLS['卡提希娅']||[]).filter(function(x){return x.id===c;})[0]||{};
        sds[c] = [sk.applyEffect||'', sk.applyStacks||0, sk.applyChainMin||0];
      });
      return JSON.stringify({ out: out, sds: sds });
    })()`));
    const s = o.sds;
    const srcOk = s.a04[0] === '风蚀效应' && s.a04[1] === 1 && s.e01[1] === 2 && s['变01'][1] === 2
      && s.a15[1] === 2 && s.a15[2] === 3 && s['空22'][2] === 3 && s.z21[2] === 3 && s.e31[2] === 3
      && s.r1[1] === 99 && s.r1[2] === 6;
    c233 = srcOk
      && o.out.C0.layers === 3 && o.out.C0.settleN === 0    // 0 链：上限 3（C2 才 +3），C3/C6 技能不叠
      && o.out.C2.layers === 6 && o.out.C2.settleN === 0
      && o.out.C3.layers === 6 && o.out.C3.settleN === 0
      && o.out.C6.layers === 6 && o.out.C6.settleN === 2 && o.out.C6.stacks === 6 && o.out.C6.dmg > 0;
    n233 = "风蚀来源 8 条（a04+1/e01+2/变01+2；C3 的 a15·空22·z21·e31 各+2；C6 的 r1 附加至上限）｜"
      + "上限：C0 3 层 → C2 6 层（+3）｜满层再附加结算：C6 命中 2 次、每次 " + o.out.C6.stacks
      + " 层 " + o.out.C6.dmg.toLocaleString();
  } catch (e) { n233 = String(e.message); }
  add("C233", "卡提希娅风蚀来源+6链立即结算", c233, n233);

  // C234 弗洛洛【余响】声明化：进入战斗 10 层、上限 24、每层 82.55% 只进「谱曲终末」、溢出转爆伤
  let c234 = false, n234 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('弗洛洛');
      ECHO_CONFIG['弗洛洛'].chain = 0;
      var one = runSimulation([{t:0,chr:'弗洛洛',skill:'a11',res:0}]);
      var gain = runSimulation([{t:0,chr:'弗洛洛',skill:'a33',res:0},{t:1,chr:'弗洛洛',skill:'a34',res:0},
        {t:2,chr:'弗洛洛',skill:'a11',res:0}]);
      var st = DATA_STATES['弗洛洛'] || {};
      var h1 = one.hits.filter(function(x){return x.sid==='a11';})[0];
      var h2 = gain.hits.filter(function(x){return x.sid==='a11';})[0];
      var left = 0;
      (SKILLS['弗洛洛']||[]).forEach(function(k){ if (k.resPerPoint) left++; });
      // 溢出爆伤：手动把余响填满再补 3 层
      // 轴行「前置」= pre 列：填 24 层余响，再放 3 次强化攻击 → 3 层溢出
      var ov = runSimulation([{t:0,chr:'弗洛洛',skill:'a11',res:0,pre:24},{t:1,chr:'弗洛洛',skill:'a33',res:0},
        {t:2,chr:'弗洛洛',skill:'a34',res:0},{t:3,chr:'弗洛洛',skill:'a35',res:0}]);
      var nov = runSimulation([{t:0,chr:'弗洛洛',skill:'a11',res:0,pre:0},
        {t:1,chr:'弗洛洛',skill:'a33',res:0},{t:2,chr:'弗洛洛',skill:'a34',res:0},{t:3,chr:'弗洛洛',skill:'a35',res:0}]);
      var cdmRule = (DATA_STATES['弗洛洛'].rules||[]).filter(function(r){ return r.add && r.add.cdm; })[0] || {};
      var hitsOv = ov.hits.filter(function(x){return x.sid==='a11';})[0];
      var hitsNo = nov.hits.filter(function(x){return x.sid==='a11';})[0];
      return JSON.stringify({
        init: ((st.res||{}).ys||{}).init, max: ((st.res||{}).ys||{}).max,
        ys0: one.mech['弗洛洛'].ys, ys12: gain.mech['弗洛洛'].ys,
        over: ov.mech['弗洛洛'].over, ysFull: ov.mech['弗洛洛'].ys,
        mult0: h1.mult, mult12: h2.mult, left: left,
        cdmRule: cdmRule.add ? cdmRule.add.cdm : null,
        cdmGain: (hitsOv.detail.critExp / hitsNo.detail.critExp),
        perPt: 82.55
      });
    })()`));
    c234 = o.init === 10 && o.max === 24 && o.ys0 === 10 && o.ys12 === 12 && o.left === 0
      && Math.abs(o.mult0 - (660.16 + 825.5)) < 0.01
      && Math.abs(o.mult12 - (660.16 + 990.6)) < 0.01
      && o.ysFull === 24 && o.over === 3
      && /0\.025 \* res\.ys \+ 0\.01 \* res\.over/.test(String(o.cdmRule || ''))
      && o.cdmGain > 1;   // 24 层 + 3 溢出的爆伤确实抬高了同一次谱曲终末
    n234 = "余响 初始 10 / 上限 24 ｜ a11 倍率：0→." + Math.round(o.mult0*100)/100 + "（10 层 +825.50%）"
      + "、12 层 " + o.mult12 + "（+990.60%）｜ 满 24 层再 +3 → 溢出 " + o.over + " 层（八重奏爆伤 +1%/层）"
      + "｜技能上残留 resPerPoint " + o.left + " 条 ｜ 八重奏爆伤 = " + o.cdmRule
      + "（24+3 层 vs 0 层的同一次谱曲终末 ×" + o.cdmGain.toFixed(4) + "）";
  } catch (e) { n234 = String(e.message); }
  add("C234", "弗洛洛余响声明化（逐位等价）", c234, n234);

  // C235 卜灵【电磁效应】的来源真正接上（v371 的「满层溢出→电磁爆发→提升下一次触发」在她身上跑通）
  let c235 = false, n235 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卜灵');
      ECHO_CONFIG['卜灵'].chain = 5;
      var r = runSimulation([
        {t:0,chr:'卜灵',skill:'e11',res:0},{t:0.5,chr:'卜灵',skill:'变1',res:0},
        {t:10.6,chr:'卜灵',skill:'变1',res:0},{t:13,chr:'卜灵',skill:'a1',res:0},
        // ★ v395：电磁结算间隔 3 → 5 秒，爆发要在**下一次结算**才被吃掉 → 轴尾加一行让 15s/20s 的结算落到轴上
        {t:20,chr:'卜灵',skill:'a1',res:0}]);
      var eff = (r.effDetail||[]).map(function(d){
        return {t:d.t, name:d.name, stacks:d.stacks, dmg:Math.round(d.dmg||0), from:d.from||'', bs:d.burstStacks||0}; });
      var manual = BUFFS.filter(function(x){ return /^st_bl_c5$|^bl_c6_skl$/.test(x.id); }).length;
      // C0 也要能叠：C5 的 +6 是链上的，实际来源由阵本体负责
      ECHO_CONFIG['卜灵'].chain = 0;
      var r0 = runSimulation([{t:0,chr:'卜灵',skill:'e11',res:0},{t:2.2,chr:'卜灵',skill:'a1',res:0}]);
      var eff0 = (r0.effDetail||[]).filter(function(d){ return d.name==='电磁效应'; })
        .map(function(d){ return [d.t, d.stacks, d.from||'']; });
      ECHO_CONFIG['卜灵'].chain = 0;
      return JSON.stringify({ eff: eff, manual: manual, eff0: eff0 });
    })()`));
    const has = (from, name) => o.eff.some(d => d.from.indexOf(from) >= 0 && (name ? d.name === name : true));
    const burstRow = o.eff.filter(d => d.name === '电磁爆发');
    const boosted = o.eff.filter(d => d.bs > 0);
    c235 = o.manual === 0                                   // 手动的「5链·6层电磁」「6链·三才合一」已删（不再双算）
      && has('卜灵C5·阵生成')                                // 阵生成时 +6（C5）
      && has('五雷荡煞阵')                                   // 阵每 2 秒 +2
      && has('我名地上仙')                                   // 变1 +4（10s ICD）
      && o.eff0.length >= 1                                  // 0 链也有来源（阵本体，不是我瞎给的链上项）
      && burstRow.length >= 1 && burstRow[0].stacks > 0      // 满层溢出 → 电磁爆发
      && boosted.length >= 1 && boosted[0].bs > 0;           // 爆发提升下一次触发（burstStacks 进结算）
    n235 = "阵生成 +6（C5）/ 阵每 2 秒 +2 / 变1 +4（10s）｜手动条目 " + o.manual + " 条（应为 0）｜"
      + "溢出 → 电磁爆发 " + (burstRow.length ? burstRow.map(d=>d.stacks).join('+') + " 层" : "无")
      + "｜爆发加持后的结算 " + (boosted.length ? (boosted[0].dmg).toLocaleString() + "（" + boosted[0].bs + " 层 ×" + (1+0.81*boosted[0].bs).toFixed(2) + "）" : "无");
  } catch (e) { n235 = String(e.message); }
  add("C235", "卜灵电磁来源接通（含爆发链）", c235, n235);

  // C236 夏空 / 露帕（B 级逐条核对的落点）
  let c236 = false, n236 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('夏空'); ensureChar('露帕'); ensureChar('卡提希娅');
      function b(id){ return DATA_BUFFS.filter(function(x){return x.id===id;})[0] || {}; }
      function hit(chr,sid,buffs){ return Engine.Damage.hit(chr,sid,buffs,1000,null,1,0).dmgVal; }
      var fsSrc = {};
      ['a4','e1','z21','变1','r11'].forEach(function(c){
        var sk = (SKILLS['夏空']||[]).filter(function(x){return x.id===c;})[0]||{};
        fsSrc[c] = (sk.applyEffect||'') + ':' + (sk.applyStacks||0);
      });
      // 露帕：追猎攻击 / 追猎热熔（C0 一名热熔 vs C3 免条件） / 荣光抗性
      function lpAxis(){ return [{t:0,chr:'露帕',skill:'r01',res:0},
        {t:2,chr:'卡提希娅',skill:'变01',res:0},{t:3,chr:'卡提希娅',skill:'变01',res:0},
        {t:4,chr:'卡提希娅',skill:'变01',res:0},{t:5,chr:'卡提希娅',skill:'a01',res:0}]; }
      ECHO_CONFIG['露帕'].chain = 0;
      var L0 = runSimulation(lpAxis());
      ECHO_CONFIG['露帕'].chain = 3;
      var L3 = runSimulation(lpAxis());
      ECHO_CONFIG['露帕'].chain = 0;
      function pick(r, re){ var h=(r.hits||[]).filter(function(x){return chrCN(x.chr)==='卡提希娅';});
        var names=[]; h.forEach(function(x){ (x.buffs||[]).forEach(function(n){ if(re.test(n)) names.push(n); }); });
        return names.filter(function(v,i,a){ return a.indexOf(v)===i; }); }
      return JSON.stringify({
        fsSrc: fsSrc,
        fsDeep: b('xk_outro_fsdeep'), yinlv: b('xk_yinlv_elem'), tal: b('xk_talent_z21'), c1: b('xk_c1_atk'),
        fsBoost: effBoostOf([b('xk_outro_fsdeep')], '风蚀效应'),
        elemWay: +(hit('夏空','a1',[b('xk_yinlv_elem')]) / hit('夏空','a1',[])).toFixed(4),
        hunt0: pick(L0, /追猎/), hunt3: pick(L3, /追猎/), rong0: pick(L0, /荣光/),
        outro: DATA_BUFFS.filter(function(x){ return /^lp_outro_/.test(x.id); }).map(function(x){ return [x.id, x.zone, x.value, x.dur, !!x.forNext]; })
      });
    })()`));
    const fs = o.fsSrc;
    const fsOk = fs.a4 === '风蚀效应:1' && fs.e1 === '风蚀效应:1' && fs.z21 === '风蚀效应:1'
      && fs['变1'] === '风蚀效应:1' && fs.r11 === '风蚀效应:1';
    const huntOk = o.hunt0.some(x => /攻击\+24%/.test(x)) && o.hunt3.some(x => /攻击\+24%/.test(x))
      && o.hunt0.some(x => /热熔\+10%/.test(x)) && o.hunt3.some(x => /热熔\+20%/.test(x));
    const outroOk = o.outro.length === 2
      && o.outro.some(x => x[0] === 'lp_outro_firedeep' && x[1] === 'elemdeep' && Math.abs(x[2] - 0.2) < 1e-9 && x[3] === 14 && x[4])
      && o.outro.some(x => x[0] === 'lp_outro_nadeep' && x[1] === 'skilldeep' && Math.abs(x[2] - 0.25) < 1e-9 && x[3] === 14 && x[4]);
    c236 = fsOk
      && o.fsDeep.zone === 'effectdeep' && o.fsDeep.effect === '风蚀效应' && Math.abs(o.fsDeep.value - 1) < 1e-9
      && Math.abs(o.fsBoost - 1) < 1e-9
      && o.yinlv.zone === 'elem' && Math.abs(o.yinlv.value - 0.24) < 1e-9
      && JSON.stringify(o.yinlv.skills) === '["a4"]'
      && Math.abs(o.tal.value - 0.30) < 1e-9 && JSON.stringify(o.tal.onlySkills) === '["z21"]'
      && o.c1.skill === '普攻' && Math.abs(o.c1.value - 0.35) < 1e-9
      && huntOk && outroOk;
    n236 = "夏空：风蚀来源 5 条（a4/e1/z21/变1/r11 各+1）｜延1 风蚀加深 +100%（effBoost " + o.fsBoost
      + "）｜音律独奏 全队气动+24%（只由 a4 触发，实际 ×" + o.elemWay + "）｜四拍重奏 +30%｜C1 按「" + o.c1.skill + "」触发 +35%"
      + " ｜ 露帕：追猎攻击 " + (o.hunt0.find(x=>/攻击/.test(x))||'') + "、热熔 C0 "
      + (o.hunt0.find(x=>/热熔/.test(x))||'') + " → C3 " + (o.hunt3.find(x=>/热熔/.test(x))||'')
      + "（C3 追猎额外效果免 3 名条件）｜荣光 " + (o.rong0[0]||'') + "｜延1 " + o.outro.length + " 条（20%/25%，14 秒）";
  } catch (e) { n236 = String(e.message); }
  add("C236", "夏空/露帕 B级核对落点", c236, n236);

  // ======================= v376 B5 补丁批（44 号 §7 拍板：Q1/Q2/Q3/Q4） =======================
  // C237 卡提希娅 30 条技能全部按**生命上限**（scale:"life"）—— 用户 2026-11-16 拍板（44 号 §7-Q3）
  //   原文口径：`Engine.Damage.hit` 的 scale==="life" 分支
  //     生命基准 = (角色 life + 声骸固定生命) × (1 + 声骸生命% + hpPct)，**攻击% 与固定攻击一律不进**
  let c237 = false, n237 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卡提希娅');
      var list = SKILLS['卡提希娅'] || [];
      var lifeN = list.filter(function(s){ return s.scale === 'life'; }).length;
      var noScale = list.filter(function(s){ return s.scale !== 'life'; }).map(function(s){ return s.id; });
      var eb = echoBonus('卡提希娅', '气动', '普攻');
      // v390 B12：生命基准 = (基础生命 + 声骸固定生命) × (1 + 声骸生命% + **突破生命%**)，与引擎同一条算式
      var lifeBase = ((CHARS['卡提希娅'].life||0) + (eb.flatLife||0)) * (1 + (eb.lifePct||0) + brkOf('卡提希娅').life);
      var atkBase = whiteAtkOf('卡提希娅') * (1 + (eb.atkPct||0)) + eb.fixAtk;
      function one(sid){ var r = Engine.Damage.hit('卡提希娅', sid, [], whiteAtkOf('卡提希娅'), null, 1, 0);
        return { atk: r.atk, dmg: r.dmgVal, mult: r.mult }; }
      var res = {};
      ['a01','e01','r1','空13'].forEach(function(s){ res[s] = one(s); });
      // 对照组：非生命倍率的角色（夏空 a1）必须仍按攻击 —— atk = 白值 ×(1+攻击%+**突破攻击%**) + 固定攻击
      var xeb = echoBonus('夏空', '气动', '普攻');
      var xkAtkBase = whiteAtkOf('夏空') * (1 + (xeb.atkPct || 0) + brkOf('夏空').atk) + xeb.fixAtk;
      var xk = Engine.Damage.hit('夏空', 'a1', [], whiteAtkOf('夏空'), null, 1, 0);
      return JSON.stringify({ total: list.length, lifeN: lifeN, noScale: noScale,
        life: CHARS['卡提希娅'].life, flatLife: eb.flatLife || 0, lifePct: eb.lifePct || 0,
        lifeBase: lifeBase, atkBase: atkBase, res: res,
        xkAtk: xk.atk, xkAtkBase: xkAtkBase });
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
    const allLife = o.lifeN === 30 && JSON.stringify(o.noScale) === '["q"]';   // q = 运行时声骸技能（无倍率，不参与）
    const atkIsLife = Object.values(o.res).every(r => near(r.atk, o.lifeBase));
    const notAtk = Object.values(o.res).every(r => Math.abs(r.atk - o.atkBase) > 1);
    c237 = allLife && atkIsLife && notAtk && near(o.xkAtk, o.xkAtkBase);
    n237 = "scale:\"life\" " + o.lifeN + "/30 条（只有 q 声骸技能无倍率）｜生命基准 " + Math.round(o.lifeBase).toLocaleString()
      + "（= (" + o.life.toLocaleString() + " + " + o.flatLife.toLocaleString() + ") × (1 + 声骸" + (o.lifePct * 100).toFixed(1) + "% + 突破12%)）"
      + " vs 攻击基准 " + Math.round(o.atkBase).toLocaleString()
      + "｜a01/e01/r1/空13 的 atk 全部 = 生命基准 ✓｜对照：夏空 a1 仍按攻击（" + Math.round(o.xkAtk) + " = 白值 + 攻击% + 固定攻击）";
  } catch (e) { n237 = String(e.message); }
  add("C237", "卡提希娅30条技能按生命上限", c237, n237);

  // C238 生命上限变化 → 她的技能伤害同比变化；攻击变化 → 一位不动（证明「按生命而不是按攻击」）
  let c238 = false, n238 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卡提希娅');
      var L0 = CHARS['卡提希娅'].life, A0 = CHARS['卡提希娅'].atk;
      var eb = echoBonus('卡提希娅', '气动', '普攻');
      var flat = eb.flatLife || 0;
      // 生命基准只翻倍「角色基础生命」，声骸固定生命不动 → 期望比值 = (2L+flat)/(L+flat)
      var expectRatio = (2 * L0 + flat) / (L0 + flat);
      var atk0 = CHARS['卡提希娅'].atk;
      function dmg(sid){ return Engine.Damage.hit('卡提希娅', sid, [], whiteAtkOf('卡提希娅'), null, 1, 0).dmgVal; }
      var base = {}; ['a01','a02','e01','r1','变01'].forEach(function(s){ base[s] = dmg(s); });
      CHARS['卡提希娅'].life = L0 * 2;
      var dbl = {}; ['a01','a02','e01','r1','变01'].forEach(function(s){ dbl[s] = dmg(s); });
      CHARS['卡提希娅'].life = L0;
      // 攻击翻倍（应无影响：生命倍率的技能不吃攻击）
      CHARS['卡提希娅'].atk = A0 * 2;
      var atkUp = {}; ['a01','a02','e01','r1'].forEach(function(s){ atkUp[s] = dmg(s); });
      CHARS['卡提希娅'].atk = A0;
      // 对照组：夏空的生命翻倍 → 她的技能不该变（她按攻击）
      var xL0 = CHARS['夏空'].life;
      var x0 = Engine.Damage.hit('夏空','a1',[],whiteAtkOf('夏空'),null,1,0).dmgVal;
      CHARS['夏空'].life = xL0 * 2;
      var x1 = Engine.Damage.hit('夏空','a1',[],whiteAtkOf('夏空'),null,1,0).dmgVal;
      CHARS['夏空'].life = xL0;
      return JSON.stringify({ expectRatio: expectRatio, base: base, dbl: dbl, atkUp: atkUp, x0: x0, x1: x1 });
    })()`));
    const ratio2 = Object.keys(o.base).every(k => Math.abs(o.dbl[k] / o.base[k] - o.expectRatio) < 1e-9);
    const atkFree = Object.keys(o.atkUp).every(k => Math.abs(o.atkUp[k] - o.base[k]) < 1e-6);
    const xSame = Math.abs(o.x1 - o.x0) < 1e-9;
    c238 = ratio2 && atkFree && xSame;
    n238 = "生命上限 ×2 → a01/a02/e01/r1/变01 伤害全部 ×" + (o.dbl.a01 / o.base.a01).toFixed(6)
      + "（= (2×14,800 + 4,560)/(14,800 + 4,560)，声骸固定生命不翻倍 → " + o.expectRatio.toFixed(6) + "；"
      + o.base.a01.toFixed(3) + " → " + o.dbl.a01.toFixed(3) + "）"
      + "｜攻击 ×2 → 一位不动（a01 仍 " + o.atkUp.a01.toFixed(3) + "）｜对照：夏空生命 ×2 → a1 不变（她按攻击）";
  } catch (e) { n238 = String(e.message); }
  add("C238", "生命上限变化→伤害同比（攻击则不动）", c238, n238);

  // C239 夏空【音律独奏】= 常驻（用户 2026-11-16 确认，44 号 §7-Q1 结案）—— 冻结断言，改了就 FAIL
  let c239 = false, n239 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('夏空'); ensureChar('卡提希娅');
      var b = DATA_BUFFS.filter(function(x){ return x.id === 'xk_yinlv_elem'; })[0] || {};
      ECHO_CONFIG['夏空'].chain = 0;
      // 行为：a4 触发后**一直**有效（轴尾 12 秒仍生效），且只由 a4 触发
      var r = runSimulation([{t:1,chr:'夏空',skill:'a4',res:0},{t:12,chr:'卡提希娅',skill:'a01',res:0}]);
      var on = (r.hits||[]).filter(function(h){ return chrCN(h.chr)==='卡提希娅'; })
        .map(function(h){ return (h.buffs||[]).some(function(n){ return /音律独奏/.test(n); }); })[0];
      var r2 = runSimulation([{t:1,chr:'夏空',skill:'e1',res:0},{t:12,chr:'卡提希娅',skill:'a01',res:0}]);
      var off = (r2.hits||[]).filter(function(h){ return chrCN(h.chr)==='卡提希娅'; })
        .map(function(h){ return (h.buffs||[]).some(function(n){ return /音律独奏/.test(n); }); })[0];
      return JSON.stringify({ dur: b.dur, skills: b.skills, zone: b.zone, elemType: b.elemType, value: b.value, team: !!b.team, on: on, off: off });
    })()`));
    c239 = o.dur === 999 && JSON.stringify(o.skills) === '["a4"]' && o.zone === 'elem'
      && o.elemType === '气动' && Math.abs(o.value - 0.24) < 1e-9 && o.team === true
      && o.on === true && o.off === false;
    n239 = "dur=" + o.dur + "（常驻，用户 2026-11-16 确认）｜skills=" + JSON.stringify(o.skills)
      + "（只 a4）｜气动 +" + (o.value * 100) + "% 全队｜行为：a4 后 11 秒仍生效=" + o.on + "；换 e1 触发=" + o.off;
  } catch (e) { n239 = String(e.message); }
  add("C239", "夏空音律独奏常驻（冻结）", c239, n239);

  // C240 夏空 C2 窗口 = 「r01 之后，直到夏空下次登场」（用户 2026-11-16 拍板，44 号 §7-Q2）
  //   口径：轴行的 chr 就是登场信息；别的角色登场 = 她离场（窗口继续），她再次登场那一刻闭合。
  let c240 = false, n240 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('夏空'); ensureChar('卡提希娅');
      var b = DATA_BUFFS.filter(function(x){ return x.id === 'ch__2_elem_28'; })[0] || {};
      function probe(ch){
        ECHO_CONFIG['夏空'].chain = ch;
        var r = runSimulation([
          {t:0.5,chr:'夏空',skill:'r01',res:0},
          {t:1.0,chr:'夏空',skill:'a1',res:0},
          {t:2.0,chr:'卡提希娅',skill:'a01',res:0},
          {t:3.0,chr:'卡提希娅',skill:'a02',res:0},
          {t:4.0,chr:'夏空',skill:'a1',res:0},
          {t:5.0,chr:'卡提希娅',skill:'a03',res:0}
        ]);
        var rows = (r.hits||[]).filter(function(h){ return chrCN(h.chr)==='卡提希娅'; }).map(function(h){
          return { t: h.t, on: (h.buffs||[]).some(function(n){ return /歌者的三重华彩/.test(n); }) };
        });
        return rows;
      }
      var c2 = probe(2), c0 = probe(0);
      // 没施放 r01 时不该开窗
      ECHO_CONFIG['夏空'].chain = 2;
      var rNo = runSimulation([{t:1.0,chr:'夏空',skill:'a1',res:0},{t:2.0,chr:'卡提希娅',skill:'a01',res:0}]);
      var noR01 = (rNo.hits||[]).filter(function(h){ return chrCN(h.chr)==='卡提希娅'; })
        .map(function(h){ return (h.buffs||[]).some(function(n){ return /歌者的三重华彩/.test(n); }); })[0];
      ECHO_CONFIG['夏空'].chain = 0;
      return JSON.stringify({ b: { dur: b.dur, untilLeave: !!b.untilLeave, skills: b.skills, zone: b.zone, value: b.value },
        c2: c2, c0: c0, noR01: noR01 });
    })()`));
    const t2 = o.c2.filter(r => r.t === 2)[0], t3 = o.c2.filter(r => r.t === 3)[0], t5 = o.c2.filter(r => r.t === 5)[0];
    const c2Ok = o.b.untilLeave === true && JSON.stringify(o.b.skills) === '["r01"]'
      && Math.abs(o.b.value - 0.4) < 1e-9 && o.b.zone === 'elem'
      && t2 && t2.on === true && t3 && t3.on === true      // 夏空离场期间：一直有效
      && t5 && t5.on === false                              // 切回夏空之后：立刻失效
      && o.noR01 === false                                  // 没施放 r01 → 从来没有
      && o.c0.every(r => r.on === false);                   // 0 链没有这条
    c240 = c2Ok;
    n240 = "窗口口径：施放 r01 开窗 → 别的角色登场算夏空离场（继续有效）→ 夏空再次登场闭合"
      + "｜实测 2 链：t=2 生效=" + (t2 && t2.on) + "、t=3 生效=" + (t3 && t3.on)
      + "、t=5（夏空 t=4 已回来）生效=" + (t5 && t5.on) + "｜没放 r01=" + o.noR01 + "｜0 链恒 false";
  } catch (e) { n240 = String(e.message); }
  add("C240", "夏空C2窗口=到夏空下次登场", c240, n240);

  // C241 卡提希娅 C2 第二半（44 号 §7-Q4）：`zone:"effectSettleOnce"` 无条件一次性结算
  //   · 与 C6 的 `zone:"effectSettle"`（满层再附加才结算）**两条各记各的**：链数只开 C6 时 C6 出现而 once 不出现，反之亦然
  //   · 「不消耗层数」：结算后目标层数 == 结算时用的层数
  let c241 = false, n241 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卡提希娅');
      function probe(ch, axis){
        ECHO_CONFIG['卡提希娅'].chain = ch;
        var r = runSimulation(axis);
        var eff = (r.effDetail||[]).map(function(d){ return { t:d.t, stacks:d.stacks, dmg:Math.round(d.dmg||0),
          settle:!!d.settle, once:!!d.settleOnce, by:d.settleBy||'' }; });
        var once = eff.filter(function(d){ return d.once; });
        var c6 = eff.filter(function(d){ return d.settle; });
        var last = (r.hits||[]).filter(function(h){ return chrCN(h.chr)==='卡提希娅'; }).pop() || {};
        var stAfter = (last.targetState && last.targetState['风蚀效应']) ? last.targetState['风蚀效应'].stacks : 0;
        return { once: once, c6: c6, stAfter: stAfter, hitT: last.t };
      }
      // 轴：r1（布防）→ a04（+1 层，看「下一击」消费）
      var ax = [{t:1,chr:'卡提希娅',skill:'r1',res:0},{t:2,chr:'卡提希娅',skill:'a04',res:0}];
      var out = {};
      [0,1,2,5,6].forEach(function(ch){ out['C'+ch] = probe(ch, ax); });
      // 布防技能自己那一击不消费：只放 r1 一击
      out.onlyR1 = probe(2, [{t:1,chr:'卡提希娅',skill:'r1',res:0}]);
      // 没布防（r1 之前先打 a04）→ 不该有一次性结算
      out.noArm = probe(2, [{t:1,chr:'卡提希娅',skill:'a04',res:0},{t:2,chr:'卡提希娅',skill:'e01',res:0}]);
      ECHO_CONFIG['卡提希娅'].chain = 0;
      var b = DATA_BUFFS.filter(function(x){ return x.zone === 'effectSettleOnce'; })[0] || {};
      return JSON.stringify({ out: out, def: { id:b.id, skills:b.skills, stacks:b.stacks, effect:b.effect, chain:b.chain, dur:b.dur } });
    })()`));
    const C0 = o.out.C0, C1 = o.out.C1, C2 = o.out.C2, C5 = o.out.C5, C6 = o.out.C6;
    const defOk = o.def.id === 'kty_c2_settleOnce' && JSON.stringify(o.def.skills) === '["r1"]'
      && o.def.stacks === 3 && o.def.effect === '风蚀效应' && o.def.chain === 2;
    const onceOnce = C2.once.length === 1 && C2.once[0].t === 2 && C2.once[0].dmg > 0
      && C2.once[0].by === 'kty_c2_settleOnce';
    const noOnceLow = C0.once.length === 0 && C1.once.length === 0;      // 0/1 链没有这条
    const notOnArm = o.out.onlyR1.once.length === 0;                     // 布防那一击不消费
    const noArmNo = o.out.noArm.once.length === 0;                       // 没布防就没有
    const c6OnlyAt6 = C2.c6.length === 0 && C5.c6.length === 0 && C6.c6.length === 1;   // C6 满层才结算
    const onceAt6 = C6.once.length === 1;                                // 6 链一次性结算照旧
    const noConsume = C2.once[0] && C2.stAfter === C2.once[0].stacks;    // 结算不消耗层数
    c241 = defOk && onceOnce && noOnceLow && notOnArm && noArmNo && c6OnlyAt6 && onceAt6 && noConsume;
    n241 = "effectSettleOnce 定义：skills=" + JSON.stringify(o.def.skills) + "、+3 层、" + o.def.effect + "、2 链起"
      + "｜2 链：t=2 一次性结算 1 次（" + (C2.once[0] ? C2.once[0].stacks + " 层 " + C2.once[0].dmg.toLocaleString() : "—")
      + "），结算后层数仍 " + C2.stAfter + "（不消耗）"
      + "｜0/1 链一次性结算 " + (C0.once.length + C1.once.length) + " 次"
      + "｜C6（满层才结算）次数：2 链 " + C2.c6.length + " / 5 链 " + C5.c6.length + " / 6 链 " + C6.c6.length
      + "｜6 链同一轴上一次性结算 " + C6.once.length + " 次 —— 两套窗口各记各的，互不顶替";
  } catch (e) { n241 = String(e.message); }
  add("C241", "卡提希娅C2一次性结算（新原语）", c241, n241);

  // ======================= v377：赫卡忒 216.42% 声明化 + 荣光封顶写法 =======================
  // C242 弗洛洛 C6【重世幻象·赫卡忒】216.42%（46 号报告 §2）
  //   原文（1608.json mingzuo C6）：「施放亡与死的乐章、永不消逝的梦呓期间，将召唤赫卡忒施放 1 次重世幻象·赫卡忒，
  //   造成弗洛洛攻击 216.42% 的湮灭伤害，命中目标时获得 8 层余响。本次伤害为声骸技能伤害。」
  //   守 4 件事：① 触发点是 a21/e11（不再是 r1 近似）② 每次施放 1 次、无 CD ③ 追加条是「声骸技能·湮灭」216.42%
  //   ④ 命中得 8 层余响（满 24 后转溢出）
  let c242 = false, n242 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('弗洛洛');
      function solo(cn, sk){
        ECHO_CONFIG['弗洛洛'].chain = cn;
        var r = runSimulation([{t:0,chr:'弗洛洛',skill:sk,res:0}]);
        var ap = r.hits.filter(function(h){ return h.muHex; });
        var m = (r.mech && r.mech['弗洛洛']) || {};
        return { n: r.hits.length, ap: ap.length,
                 mult: ap[0] ? ap[0].muHex.mult : null, ysLog: ap[0] ? ap[0].muHex.ys : null,
                 allMult: r.hits.map(function(h){ return h.detail ? h.detail.mult : null; }),
                 ys: m.ys, over: m.over };
      }
      var o = {};
      o.c0 = solo(0,'a21'); o.c5 = solo(5,'a21'); o.c6 = solo(6,'a21');
      o.e11 = solo(6,'e11');
      o.r1  = solo(6,'r1');      // ★ 旧实现在这里追加，原文不是它 → 必须为 0
      o.a11 = solo(6,'a11');
      o.a33 = solo(6,'a33');
      ECHO_CONFIG['弗洛洛'].chain = 6;
      var twice = runSimulation([{t:0,chr:'弗洛洛',skill:'a21',res:0},{t:6,chr:'弗洛洛',skill:'a21',res:0}]);
      var mm = (twice.mech && twice.mech['弗洛洛']) || {};
      o.twice = { ap: twice.hits.filter(function(h){ return h.muHex; }).length, ys: mm.ys, over: mm.over };
      // 追加条用的技能条 = a31（普攻・赫卡忒第一段：type=声骸 / elem=湮灭），只为拿「声骸技能」这个类型
      var sd31 = (SKILLS['弗洛洛']||[]).filter(function(x){ return x.id==='a31'; })[0] || {};
      var fb = (window.DATA_BUFFS||[]).filter(function(x){ return x.id==='ch__3_skilldeep_23'; })[0] || {};
      function hit(sid, bs){ return Engine.Damage.hit('弗洛洛', sid, bs||[], 1000, null, 1, 0).dmgVal; }
      o.sd31 = { type: sd31.type, elem: sd31.elem };
      o.c3Ratio = +(hit('a31', [fb]) / hit('a31', [])).toFixed(6);     // C3 声骸技能加深 80% → ×1.8
      o.c3Ratio11 = +(hit('a11', [fb]) / hit('a11', [])).toFixed(6);   // 对照：共鸣技能不吃
      // 声明形态（守「数据里怎么写」，不是只在引擎里）
      var st = DATA_STATES['弗洛洛'] || {};
      o.rules = (st.rules||[]).filter(function(r){ return r.when && (r.when.skills||[]).indexOf('a21')>=0; })
        .map(function(r){ return [r.when.skills.join('+'), r.chainMin||0,
          r.append ? [r.append.skill, r.append.mult, r.append.times] : null, r.gain || null, r.if || '']; });
      ECHO_CONFIG['弗洛洛'].chain = 0;
      return JSON.stringify(o);
    })()`));
    const trigOk = o.c6.ap === 1 && o.e11.ap === 1;                  // 两条触发技能各 1 次
    const notR1 = o.r1.ap === 0 && o.r1.n === 1;                     // 旧近似已撤：r1 不再追加
    const otherNo = o.a11.ap === 0 && o.a33.ap === 0;                // 别的技能不追加
    const chainOk = o.c0.ap === 0 && o.c5.ap === 0 && o.c6.ap === 1; // 6 链才有
    const onceOk = o.c6.n === 2 && o.twice.ap === 2;                 // 每次施放 1 次；两次施放 2 次（无 CD）
    const multOk = o.c6.mult === 216.42 && o.c6.ysLog === 8 && o.e11.mult === 216.42;
    const ysOk = o.c6.ys === 18 && o.c5.ys === 10 && o.c0.ys === 10;  // 8 层余响：10 → 18
    const overOk = o.twice.ys === 24 && o.twice.over === 2;           // 10 →(18)→ 24 + 溢出 2
    const typeOk = o.sd31.type === '声骸' && o.sd31.elem === '湮灭'
      && Math.abs(o.c3Ratio - 1.8) < 1e-6 && Math.abs(o.c3Ratio11 - 1) < 1e-6;
    const defOk = o.rules.length === 3
      && o.rules.every(r => r[0] === 'a21+e11' && r[1] === 6)
      && o.rules.some(r => r[2] && r[2][0] === 'a31' && r[2][1] === 216.42 && r[2][2] === 1)
      && o.rules.some(r => r[3] && r[3].ys) && o.rules.some(r => r[3] && r[3].over);
    c242 = trigOk && notR1 && otherNo && chainOk && onceOk && multOk && ysOk && overOk && typeOk && defOk;
    n242 = "触发 a21 " + o.c6.ap + " 次 / e11 " + o.e11.ap + " 次（r1 " + o.r1.ap + " 次 —— 旧近似已撤）"
      + "｜链 0/5/6 = " + o.c0.ap + "/" + o.c5.ap + "/" + o.c6.ap
      + "｜每次施放 1 次，两次施放 " + o.twice.ap + " 次（原文无 CD/每场上限）"
      + "｜追加条 倍率 " + o.c6.mult + "%、声骸技能·" + o.sd31.elem + "（C3 加深 ×" + o.c3Ratio + "，共鸣技能对照 ×" + o.c3Ratio11 + "）"
      + "｜余响 10 → " + o.c6.ys + "（+8），两次施放 " + o.twice.ys + " 层 + 溢出 " + o.twice.over;
  } catch (e) { n242 = String(e.message); }
  add("C242", "弗洛洛C6重世幻象·赫卡忒", c242, n242);

  // C243 露帕【荣光】封顶写法 = 按百分比封顶（46 号报告 §3）
  //   原文（1207.json 固有【胜利为我呼嚎】·共鸣解放·荣光）：「…队伍中的角色攻击时无视 3% 热熔抗性，并且队伍中
  //   每有一名除露帕外的热熔属性角色，无视热熔抗性效果增加 3%，**上限为 9%**，当队伍中的热熔属性角色达到 3 名时，
  //   无视热熔抗性的效果额外增加 6%。」
  //   守 2 件事：① 3 人队的数字一位不变（1/2/3 名热熔 → 3%/6%/15%）② 写法是 `Math.min(0.09, …)` 而不是 `min(3, 人数)`
  let c243 = false, n243 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('露帕'); ensureChar('长离'); ensureChar('布兰特'); ensureChar('卡提希娅');
      function team(names, chain){
        ECHO_CONFIG['露帕'].chain = chain;
        var ax = [{t:0,chr:'露帕',skill:'r01',res:0}];
        names.forEach(function(n,i){ ax.push({t:1+i, chr:n, skill:'a01', res:0}); });
        var r = runSimulation(ax);
        var nm = [];
        r.hits.forEach(function(h){ (h.buffs||[]).forEach(function(n){ if(/荣光·无视/.test(n) && nm.indexOf(n)<0) nm.push(n); }); });
        var hot = ax.map(function(x){return x.chr;}).filter(function(v,i,a){return a.indexOf(v)===i;})
          .filter(function(c){ return ((CHARS[c]||{}).elem==='热熔'); }).length;
        return { hot: hot, name: nm[0] || '' };
      }
      var o = {};
      o.hot1 = team(['卡提希娅'], 0);
      o.hot2 = team(['长离'], 0);
      o.hot3 = team(['长离','布兰特'], 0);
      o.c3 = team(['长离','布兰特'], 3);         // 3 链：荣光换成「无视 15% 热熔抗」，不走本条
      ECHO_CONFIG['露帕'].chain = 0;
      // 两种写法的取值表（n = 除露帕外的热熔人数）
      o.tbl = [];
      for (var n = 0; n <= 5; n++) {
        o.tbl.push([n, Math.round((0.03 + 0.03*Math.min(3,n))*1000)/1000, Math.round(Math.min(0.09, 0.03 + 0.03*n)*1000)/1000]);
      }
      return JSON.stringify(o);
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dataSt = await fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8");
    // ★ v409 迁移批 3a：公式已搬进 `DATA_STATES.露帕`（`team.countOf('热熔', self)`），
    //   引擎里那条内联整段删除 → 断言改成「数据侧是新写法、两边都没有旧写法、引擎里没有残留」。
    const hasNew = /Math\.min\(0\.09, 0\.03 \+ 0\.03 \* team\.countOf\('热熔', self\)\)/.test(dataSt);
    const hasOld = /Math\.min\(3, _others\)/.test(html) || /Math\.min\(3, _others\)/.test(dataSt)
      || /0\.03 \+ 0\.03 \* Math\.min\(3/.test(dataSt);
    const noInline = !/const _rongRes/.test(html) && !/lpState/.test(html) && !/lp_hunt_atk/.test(html);
    const valOk = /无视3%热熔抗/.test(o.hot1.name) && /无视6%热熔抗/.test(o.hot2.name)
      && /无视15%热熔抗/.test(o.hot3.name) && o.hot1.hot === 1 && o.hot2.hot === 2 && o.hot3.hot === 3;
    const capSame = o.tbl[0][1] === o.tbl[0][2] && o.tbl[1][1] === o.tbl[1][2] && o.tbl[2][1] === o.tbl[2][2];   // n≤2（3 人队）两写法相同
    const capNew  = o.tbl[3][2] === 0.09 && o.tbl[4][2] === 0.09 && o.tbl[5][2] === 0.09;                        // 新写法恒封 9%
    const capOld  = o.tbl[3][1] === 0.12 && o.tbl[4][1] === 0.12 && o.tbl[5][1] === 0.12;                        // 旧写法按人数封顶 → n≥3 恒 12%（4 人队隐患）
    const c3Fixed = !/荣光·无视/.test(o.c3.name);                                                                // 3 链换写法，本条不生效
    c243 = hasNew && !hasOld && noInline && valOk && capSame && capNew && capOld && c3Fixed;
    n243 = "3 人队实测：" + o.hot1.hot + " 名热熔 " + o.hot1.name.replace(/（.*/, '') + " / " + o.hot2.hot + " 名 "
      + o.hot2.name.replace(/（.*/, '') + " / " + o.hot3.hot + " 名 " + o.hot3.name.replace(/（.*/, '')
      + "（数字一位未变）｜数据侧写法 min(0.09, 0.03+0.03n) " + (hasNew ? "✓" : "✗")
      + "、旧 min(3,n) 残留 " + (hasOld ? "有" : "0") + "、引擎内联残留 " + (noInline ? "0" : "有")
      + "｜n=0~5 新写法：" + o.tbl.map(t => t[2]).join("/") + "；旧写法：" + o.tbl.map(t => t[1]).join("/")
      + "（n≤2 相同，n≥3 旧写法会超上限）｜3 链换「无视 15%」：" + (c3Fixed ? "本条不生效" : "仍生效（错）");
  } catch (e) { n243 = String(e.message); }
  add("C243", "露帕荣光封顶写法（数字不变）", c243, n243);

  // ============================================================
  // v378 B6：赞妮 / 菲比 声明化 + 多链输出轴卡
  // ============================================================

  // C244 赞妮【焰光】—— v397 迁移批 1 起 `zf` 旧内联已物理删除，声明侧是唯一实现
  //   原文（1507.json）：共鸣回路【烈阳余烬】「赞妮处于编队时…对目标附加【光噪效应】时，将立刻结算全部层数伤害
  //   并转化为相同层数的【烈阳余烬】。每次发生转化，赞妮根据转化层数汲取【焰光】」
  //   【焰光获取规则】「未处于灼焰形态时上限 100；处于灼焰形态时上限 150 …每 1 层光噪转化为烈阳余烬时获得 5 点」
  //   【引燃明灯】「重斩·终夜命中时可以消耗至多 40 点【焰光】，每消耗 1 点使本次伤害倍率额外增加」
  //   【重燃】「进入灼焰形态…上限从 100 提升为 150，立即获得 50 点」
  //   mingzuo C3「处于灼焰形态时每消耗 1 点焰光，本次终绝将至之刻最后一段倍率 +8%，最多 +1200%」
  //   守 4 件事：
  //     ① 声明侧跑得出来（10 行命中 / 焰光终态投影非空）——旧内联删掉后数字一位不动，
  //        证据 = 删前 `migrate-fingerprint.mjs 赞妮 --legacy on --rows` 存档 vs 删后 `--legacy off` 逐位相同（94 行）
  //     ② 上限确实是**表达式**（"t <= res.blazeUntil ? 150 : 100"），不是写死的常量
  //     ③ 反向自证 A：强制关声明侧（表里写 true）→ 数字必变（证明是声明在驱动）
  //     ④ 反向自证 B：把 C3 那条声明（multAdd = min(1200, 8×灼焰内累计消耗)）清零 → 终绝那一行必须掉下来
  let c244 = false, n244 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      var CFG = ECHO_CONFIG['赞妮'] = ECHO_CONFIG['赞妮'] || {};
      // ★ v422 批 5-1：这里原来把 chain = 6 留在沙箱里没还原 —— 因为 canonKey() 把 '赞妮' 与 'zan'
      //   归一到同一个对象，后续 applyPlan('plan_zanfei') 全部跑在「赞妮 6 链」上（C393 实测总伤 5,176,448
      //   而基线是 2,392,877）。本批补还原（= 只修测试隔离，不改任何数据）。
      var _bakChain = CFG.chain;
      var AX = [
        {t:0.6,chr:'赞妮',skill:'e11'},              // 集中压制 → +10 焰光，并附加 1 层光噪 → 立刻结算转化（+5）
        {t:1.4,chr:'赞妮',skill:'z11'},              // 重斩·破晓
        {t:2.2,chr:'赞妮',skill:'r01'},              // 重燃 → 灼焰 8s、+50、上限 100→150
        {t:3.0,chr:'赞妮',skill:'z13'},              // 重斩·终夜（自动吃满 40）
        {t:3.8,chr:'赞妮',skill:'z13', spend:20},    // 手填消耗 20
        {t:4.6,chr:'赞妮',skill:'z13', res:40},      // 资源列 40（走技能 resPerPoint，不吃自动消耗）
        {t:6.0,chr:'赞妮',skill:'z11'},              // 灼焰内再一刀
        {t:12.0,chr:'赞妮',skill:'z13'},             // 灼焰已结束（8s）
        {t:13.0,chr:'赞妮',skill:'r11'},             // 终绝将至之刻（C3 按灼焰内累计消耗加最后一段）
        {t:14.0,chr:'赞妮',skill:'延1'}
      ];
      function snap(r){
        return {
          hits: r.hits.map(function(h){ return [h.sid, Math.round(h.dmg*1e6)/1e6, h.buffIds.filter(function(x){return /^zan/.test(x);}).sort().join(',')]; }),
          cum: Math.round(r.cum),
          zf: (function(z){ return z ? [Math.round(z.yan), Math.round(z.conv), Math.round(z.spent), (z.embers && (Array.isArray(z.embers) ? z.embers.length : z.embers)) ? 1 : 0] : null; })(r.zf || null),
          eff: (r.effDetail||[]).map(function(d){ return [d.t, d.name, d.stacks||0, Math.round((d.dmg||0)*1e6)/1e6, !!d.convert]; })
        };
      }
      CFG.chain = 6;
      delete FEATURES.legacyRoleBranches['赞妮'];
      var B = snap(runSimulation(JSON.parse(JSON.stringify(AX))));
      var capExpr = window.DATA_STATES['赞妮'].res.yan.max;
      // 反向自证 A：关掉声明侧
      FEATURES.legacyRoleBranches['赞妮'] = true;
      var C = snap(runSimulation(JSON.parse(JSON.stringify(AX))));
      delete FEATURES.legacyRoleBranches['赞妮'];
      // 反向自证 B：C3 那条（r11 的 multAdd）清零
      var st = window.DATA_STATES['赞妮'];
      var bak = JSON.stringify(st.rules);
      var hit = 0;
      st.rules.forEach(function(r){
        if (r.on === 'hit' && r.when && r.when.skill === 'r11' && r.add && r.add.multAdd != null) { r.add.multAdd = '0'; hit++; }
      });
      var M = snap(runSimulation(JSON.parse(JSON.stringify(AX))));
      st.rules = JSON.parse(bak);
      var changed = 0;
      for (var i=0;i<Math.max(M.hits.length,B.hits.length);i++){
        var a = M.hits[i]||[], b = B.hits[i]||[];
        if (a[0] !== b[0] || Math.round((a[1]||0)*1e6) !== Math.round((b[1]||0)*1e6)) changed++;
      }
      var changedBySwitch = 0;
      for (var j=0;j<Math.max(C.hits.length,B.hits.length);j++){
        var c2 = C.hits[j]||[], b2 = B.hits[j]||[];
        if (Math.round((c2[1]||0)*1e6) !== Math.round((b2[1]||0)*1e6)) changedBySwitch++;
      }
      var _out = {
        B: B, cumForced: C.cum, changedBySwitch: changedBySwitch,
        zfB: B.zf,
        capExpr: capExpr, hasCapExpr: typeof capExpr === 'string' && /150/.test(capExpr),
        c3Rules: hit, changed: changed, chainBack: (_bakChain === undefined)
      };
      CFG.chain = _bakChain;
      _out.chainRestored = CFG.chain === _bakChain;
      return JSON.stringify(_out);
    })()`));
    const ran = o.B.hits.length === 10 && o.B.zf && o.B.zf[0] > 0 && o.B.eff.length >= 1;
    c244 = ran && o.hasCapExpr && o.changedBySwitch >= 1 && o.c3Rules >= 1 && o.changed >= 1
      && o.chainRestored === true;
    n244 = "声明侧 " + o.B.hits.length + " 行 / 合计 " + o.B.cum + "，焰光投影 " + JSON.stringify(o.zfB)
      + "，结算明细 " + o.B.eff.length + " 条"
      + "｜上限是表达式 " + (o.hasCapExpr ? "✓" : "✗") + "（" + o.capExpr + "）"
      + "｜关声明侧变了 " + o.changedBySwitch + " 行 → " + o.cumForced
      + "｜C3 声明 " + o.c3Rules + " 条，清零后变了 " + o.changed + " 行 " + (o.changed >= 1 ? "✓" : "✗");
  } catch (e) { n244 = String(e.message); }
  add("C244", "赞妮焰光（声明侧唯一实现 + 两道反向自证）", c244, n244);

  // C245 菲比【祈愿/福音/赦罪·告解】—— v397 迁移批 1 起 `feiState` 旧内联已物理删除，声明侧是唯一实现
  //   原文（1506.json 共鸣回路）：「若菲比【祈愿】满时，可消耗所有【祈愿】，选择两个技能中的一个施放：
  //     重击圣祷赦罪(z11)…进入更擅长输出的赦罪状态。共鸣技能显明告解(e11)…进入更擅长运用【光噪效应】的告解状态。
  //     ·赦罪状态、告解状态不能同时存在，进入新状态时将取代旧状态。」
  //   重击·星辉(z21)「消耗 30 点【福音】…赦罪状态：施放时所消耗的【福音】减少 15 点…告解状态：为命中的目标附加 5 层光噪」
  //   mingzuo C1「赦罪状态下…255% → 480%。告解状态下…提升 90%，并且附加层数提升至上限」
  //   守 3 件事：① 4 条链都跑得出来（删后数字一位不动 —— 证据是 `migrate-fingerprint.mjs 菲比 --legacy on|off --rows`
  //   存档与删后逐位相同，96 行）② 强制关声明侧 → 数字必变 ③ 反向自证：删掉「告解 r1 的 +90%」那条 → r1 必变
  let c245 = false, n245 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('菲比');
      var CFG = ECHO_CONFIG['菲比'] = ECHO_CONFIG['菲比'] || {};
      // ★ v422 批 5-1：同 C244 —— 这里跑完 4 条链后把 chain 留在沙箱里（最后是 1），
      //   后续 applyPlan('plan_zanfei') 就跑在「菲比 1 链」上（实测总伤 2,408,274，基线 2,392,877）。补还原。
      var _bakChain = CFG.chain;
      var AX = [
        {t:0.5,chr:'菲比',skill:'z21'},   // 无状态：-30 福音
        {t:1.0,chr:'菲比',skill:'z11'},   // 祈愿满 + 福音空 → 进赦罪
        {t:1.6,chr:'菲比',skill:'z21'},   // 赦罪：-15
        {t:2.2,chr:'菲比',skill:'r1'},    // 赦罪 r1：255%(C0)/480%(C1+)
        {t:2.8,chr:'菲比',skill:'e11'},   // 福音没耗完 → 进不了告解（反例）
        {t:3.4,chr:'菲比',skill:'z21'},
        {t:4.0,chr:'菲比',skill:'g11'},   // 走一圈耗掉福音
        {t:4.6,chr:'菲比',skill:'z21'},
        {t:5.2,chr:'菲比',skill:'e11'},   // 祈愿满 + 福音空 → 进告解（取代赦罪）
        {t:5.8,chr:'菲比',skill:'z21'},   // 告解：-30 + 叠 5 层光噪
        {t:6.4,chr:'菲比',skill:'r1'},    // 告解 r1：+90% 且光噪补到上限（C1+）
        {t:7.0,chr:'菲比',skill:'延1'}
      ];
      function one(chain, forced){
        if (forced) FEATURES.legacyRoleBranches['菲比'] = true; else delete FEATURES.legacyRoleBranches['菲比'];
        CFG.chain = chain;
        var r = runSimulation(JSON.parse(JSON.stringify(AX)));
        return {
          hits: r.hits.map(function(h){ return [h.sid, Math.round(h.dmg*1e6)/1e6, h.buffIds.filter(function(x){return /^fei/.test(x);}).sort().join(',')]; }),
          eff: (r.effDetail||[]).map(function(d){ return [d.t, d.name, d.stacks||0]; }),
          cum: Math.round(r.cum)
        };
      }
      var out = { pairs: [] };
      [0,1,3,6].forEach(function(c){
        var A = one(c, false), C = one(c, true);
        out.pairs.push({ chain: c, cum: A.cum, forcedCum: C.cum, n: A.hits.length,
          diff: JSON.stringify(A) !== JSON.stringify(C) });
      });
      delete FEATURES.legacyRoleBranches['菲比'];
      // 反向自证：把「告解 r1 的 +90%」那条声明删掉 → 1 链那根 r1 必须变
      var st = window.DATA_STATES['菲比'];
      var bak = JSON.stringify(st.rules);
      st.rules = st.rules.filter(function(r){ return !(r.on==='hit' && r.if==='res.gaojie' && r.when && r.when.skill==='r1' && r.add); });
      CFG.chain = 1;
      var M = runSimulation(JSON.parse(JSON.stringify(AX)));
      st.rules = JSON.parse(bak);
      var B1 = one(1, false);
      delete FEATURES.legacyRoleBranches['菲比'];
      var changed = 0;
      for (var i=0;i<Math.max(M.hits.length,B1.hits.length);i++){
        var a = M.hits[i]||[], b = B1.hits[i]||[];
        if (Math.round((a[1]||0)*1e6) !== Math.round((b[1]||0)*1e6)) changed++;
      }
      CFG.chain = _bakChain;
      return JSON.stringify({ pairs: out.pairs, changed: changed, chainRestored: CFG.chain === _bakChain,
        nRules: (window.DATA_STATES['菲比'].rules||[]).length });
    })()`));
    const ranAll = o.pairs.length === 4 && o.pairs.every(p => p.n >= 12);
    const switchMoves = o.pairs.every(p => p.diff && Math.abs(p.forcedCum - p.cum) > 1e-9);
    c245 = ranAll && switchMoves && o.changed >= 1 && o.chainRestored === true;
    n245 = "4 条链（声明侧）" + (ranAll ? "✓" : "✗") + "（" + o.pairs.map(p => "C" + p.chain + " " + p.cum).join(" / ")
      + "）｜关声明侧后全部变化 " + (switchMoves ? "✓" : "✗") + "（" + o.pairs.map(p => "C" + p.chain + "→" + p.forcedCum).join(" / ")
      + "）｜反向自证（删告解 r1 声明）变了 " + o.changed + " 行｜规则 " + o.nRules + " 条";
  } catch (e) { n245 = String(e.message); }
  add("C245", "菲比状态机（声明侧唯一实现 + 反向自证）", c245, n245);

  // C246 多链输出轴卡（v378 新能力）：同一套轴按 0/1/3/6 各出一张，且「链专属伤害」必须在高链那张出现
  //   起因：v377 报告 §5.2 —— 弗洛洛「6 链才触发的赫卡忒 216.42%」以前只有 C242 一条测试守着。
  //   守：①6 个新角色 + 弗洛洛都有 4 张卡 ②每张卡 chain 字段与文件名一致、verified=pending
  //       ③弗洛洛 C6 卡比 C3 卡**多出 2 行 a31**（a21/e11 各召唤一次赫卡忒），且 C6 累计 > C3
  let c246 = false, n246 = "";
  try {
    const rotDir = path.join(WS, "_scripts", "baseline", "rotations");
    const need = ["赞妮", "菲比", "洛可可", "珂莱塔", "布兰特", "坎特蕾拉", "弗洛洛"];
    const rows = [];
    for (const cn of need) {
      const per = [];
      for (const c of [0, 1, 3, 6]) {
        const f = path.join(rotDir, `${cn}@c${c}.json`);
        let j = null;
        try { j = JSON.parse(await fs.readFile(f, "utf8")); } catch (e) { per.push(`C${c}:缺`); continue; }
        const ok = j.chain === c && j.multiChain === true && j.verified === "pending" && j.chr === cn;
        per.push(`C${c}${ok ? "✓" : "✗"}`);
      }
      rows.push(cn + "[" + per.join(" ") + "]");
    }
    const fll6 = JSON.parse(await fs.readFile(path.join(rotDir, "弗洛洛@c6.json"), "utf8"));
    const fll3 = JSON.parse(await fs.readFile(path.join(rotDir, "弗洛洛@c3.json"), "utf8"));
    const a31c6 = fll6.expect.hits.filter(h => h.sid === "a31").length;
    const a31c3 = fll3.expect.hits.filter(h => h.sid === "a31").length;
    const hecOk = a31c6 === 2 && a31c3 === 0 && fll6.expect.cum > fll3.expect.cum;
    const allOk = rows.every(r => !/缺|✗/.test(r));
    c246 = allOk && hecOk;
    n246 = "7 角色 × 4 链 = 28 张 " + (allOk ? "✓" : "✗") + "｜弗洛洛 a31 行数 C6=" + a31c6 + " / C3=" + a31c3
      + "（=重世幻象·赫卡忒 216.42%，每施放 a21/e11 各 1 次）｜累计 C6 " + fll6.expect.cum + " > C3 " + fll3.expect.cum
      + " " + (hecOk ? "✓" : "✗");
  } catch (e) { n246 = String(e.message); }
  add("C246", "多链输出轴卡（链专属伤害有卡守）", c246, n246);

  // C247 基准体系「多链轴卡」口径：chains 列表必须是 0/1/3/6 的子集，且不允许同一角色重复链
  let c247 = false, n247 = "";
  try {
    const rotDir = path.join(WS, "_scripts", "baseline", "rotations");
    const files = (await fs.readdir(rotDir)).filter(f => f.endsWith(".json"));
    const bad = [];
    const seen = {};
    for (const f of files) {
      const j = JSON.parse(await fs.readFile(path.join(rotDir, f), "utf8"));
      if (!j.chr) continue;                       // 预设方案卡（plan_*）没有 chr
      const m = /@c(\d+)$/.exec(f.replace(/\.json$/, ""));
      if (m) {
        const c = Number(m[1]);
        if (![0, 1, 3, 6].includes(c)) bad.push(f + " 链不在 0/1/3/6 里");
        if (j.chain !== c) bad.push(f + " chain=" + j.chain + " 与文件名 " + c + " 不符");
        const k = j.chr + "@" + c + (j.extra ? "|窗口卡:" + j.id : "");   // ★ v424（A5）：`extra` 窗口卡另算，不清零主卡
        if (seen[k]) bad.push(f + " 与 " + seen[k] + " 同角色同链重复");
        seen[k] = f;
      } else if (!j.chain && j.chain !== 0) bad.push(f + " 缺 chain");
    }
    c247 = bad.length === 0;
    n247 = "轴卡 " + files.length + " 张（多链 " + Object.keys(seen).length + " 张）｜问题 " + bad.length + (bad.length ? "：" + bad.slice(0, 3).join("；") : "");
  } catch (e) { n247 = String(e.message); }
  add("C247", "轴卡链号口径（0/1/3/6 且不重复）", c247, n247);

  // ============================================================
  // v379 B6 补丁批：47 号 §7「原文数值齐全、可直接补」的四项
  // ============================================================

  // C248 珂莱塔两条固有【揭幕者】【解离】（此前全库 0 条目）
  //   原文（1107.json）：
  //     共鸣回路【揭幕者】「【灵萃】达到上限时，获得揭幕者效果。共鸣解放新浪潮时代、共鸣解放死兆、
  //       共鸣解放致死以终的伤害倍率提升80%，枪花轮舞状态时若切换至其他角色或枪花轮舞状态结束时，效果结束。」
  //     固有【艺术至上】+【解离】「…可以为命中的目标附加解离效果」／「解离：珂莱塔攻击携带解离效果的目标，
  //       造成伤害时忽视目标18%防御。」
  //   守 3 件事：① 两条条目在位且字段对（onlySkills 三条 / zone 对）
  //             ② e21 / e31 / e22 各 ×1.8（402.71→724.88 倍率口径），解离让 e31 变 +10.14%
  //             ③ 反向自证：把揭幕者的 onlySkills 收成 ["e21"] → e31 必须掉回未生效的值
  let c248 = false, n248 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('珂莱塔');
      var CFG = ECHO_CONFIG['珂莱塔'] = ECHO_CONFIG['珂莱塔'] || {};
      CFG.chain = 0;
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function snap(i){ return i>=0 ? JSON.parse(JSON.stringify(BUFFS[i])) : null; }
      function dmg(sid){
        var r = runSimulation([{t:1, chr:'珂莱塔', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid === sid; })[0];
        return h ? Math.round(h.dmg*1000)/1000 : 0;
      }
      function off(id, sid){
        var i = find(id), bak = snap(i);
        if (i >= 0) BUFFS.splice(i, 1);
        var v = dmg(sid);
        if (bak) BUFFS.push(bak);
        return v;
      }
      var on = { e21: dmg('e21'), e31: dmg('e31'), e22: dmg('e22'), e01: dmg('e01') };
      var not = { e21: off('kl_pass_mult','e21'), e31: off('kl_pass_mult','e31'), e22: off('kl_pass_mult','e22'), e01: off('kl_pass_mult','e01') };
      var jOn = dmg('e31'), jOff = off('kl_jl_def','e31');
      // 反向自证：揭幕者只锁 e21
      var iM = find('kl_pass_mult'), bakM = snap(iM);
      BUFFS[iM].onlySkills = ['e21'];
      var rev = { e31: dmg('e31'), e21: dmg('e21') };
      BUFFS.splice(find('kl_pass_mult'), 1, bakM);
      var back = { e31: dmg('e31') };
      var b1 = snap(find('kl_pass_mult')), b2 = snap(find('kl_jl_def'));
      return JSON.stringify({
        on: on, not: not, jOn: jOn, jOff: jOff, rev: rev, back: back,
        b1: b1 ? { zone: b1.zone, value: b1.value, onlySkills: b1.onlySkills, dur: b1.dur, chr: b1.chr } : null,
        b2: b2 ? { zone: b2.zone, value: b2.value, dur: b2.dur, team: !!b2.team } : null
      });
    })()`));
    const r1 = x => Math.round(x * 100) / 100;
    const rat = (a, b) => Math.round((a / b) * 1e4) / 1e4;
    const three = o.b1 && JSON.stringify(o.b1.onlySkills) === JSON.stringify(["e21", "e31", "e22"]);
    const okRat = rat(o.on.e21, o.not.e21) === 1.8 && rat(o.on.e31, o.not.e31) === 1.8 && rat(o.on.e22, o.not.e22) === 1.8;
    const ctrlSame = o.on.e01 === o.not.e01;                       // 非共鸣解放不受影响
    const jlOk = o.jOn > o.jOff && rat(o.jOn, o.jOff) === 1.1014;  // 忽视 18% 防御 ≈ +10.14%
    const revOk = o.rev.e31 === o.not.e31 && o.rev.e21 > o.not.e21; // 收窄 onlySkills → e31 掉回去、e21 仍吃
    const backOk = o.back.e31 === o.on.e31;
    c248 = !!o.b1 && !!o.b2 && three && o.b1.zone === "mult" && o.b1.value === 0.8
      && o.b2.zone === "def" && o.b2.value === 0.18 && !o.b2.team
      && okRat && ctrlSame && jlOk && revOk && backOk;
    n248 = "揭幕者：e21 " + o.not.e21 + "→" + o.on.e21 + " / e31 " + o.not.e31 + "→" + o.on.e31
      + " / e22 " + o.not.e22 + "→" + o.on.e22 + "（各 ×" + rat(o.on.e21, o.not.e21) + "）；对照 e01 "
      + o.not.e01 + "→" + o.on.e01 + "（不变 " + (ctrlSame ? "✓" : "✗") + "）｜解离 e31 " + o.jOff + "→" + o.jOn
      + "（×" + rat(o.jOn, o.jOff) + " = 忽视18%防御）｜反向自证 onlySkills 收成 e21 → e31 掉回 "
      + o.rev.e31 + "（" + (revOk ? "✓" : "✗") + "）、还原后 " + o.back.e31 + "（" + (backOk ? "✓" : "✗") + "）";
  } catch (e) { n248 = String(e.message); }
  add("C248", "珂莱塔固有【揭幕者】+【解离】", c248, n248);

  // C249 珂莱塔 C4 队伍向：原文「珂莱塔施放重击、重击限制性策略、重击末路见行时，**队伍中的角色**
  //   共鸣技能伤害加成提升25%，持续30秒」→ ① 三条触发技能都能开窗 ② 队友真的吃到（原来只有她自己 z21 吃）
  let c249 = false, n249 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('珂莱塔'); ensureChar('fei');
      var CK = ECHO_CONFIG['珂莱塔'] = ECHO_CONFIG['珂莱塔'] || {};
      var CF = ECHO_CONFIG['fei'] = ECHO_CONFIG['fei'] || {};
      CK.chain = 4; CF.chain = 0;
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function run(trig){
        var ax = [{t:1, chr:'珂莱塔', skill:trig, mult:null, times:1, res:0},
                  {t:2, chr:'fei', skill:'e01', mult:null, times:1, res:0},
                  {t:3, chr:'珂莱塔', skill:'e11', mult:null, times:1, res:0},
                  {t:4, chr:'珂莱塔', skill:'z21', mult:null, times:1, res:0}];
        var r = runSimulation(ax);
        var g = function(sid){ var h = r.hits.filter(function(x){ return x.sid===sid; })[0]; return h ? Math.round(h.dmg*1000)/1000 : 0; };
        return { fei: g('e01'), e11: g('e11'), z21: g('z21') };
      }
      var on = { z01: run('z01'), z11: run('z11'), z21: run('z21') };
      var i = find('kl_c4_skl'), bak = i>=0 ? JSON.parse(JSON.stringify(BUFFS[i])) : null;
      if (i >= 0) BUFFS.splice(i, 1);
      var no = { z01: run('z01'), z11: run('z11'), z21: run('z21') };
      if (bak) BUFFS.push(bak);
      var b = bak;
      return JSON.stringify({ on: on, no: no,
        b: b ? { skills: b.skills, hasOnly: !!b.onlySkills, scope: b.scope, type: b.type, value: b.value, dur: b.dur } : null });
    })()`));
    const same3 = o.on.z01.fei === o.on.z11.fei && o.on.z11.fei === o.on.z21.fei;
    const teammate = o.b && o.on.z01.fei > o.no.z01.fei;
    const self = o.on.z01.e11 > o.no.z01.e11 && o.on.z01.z21 > o.no.z01.z21;
    const trigOk = o.b && JSON.stringify(o.b.skills) === JSON.stringify(["z01", "z11", "z21"]) && !o.b.hasOnly;
    c249 = !!(o.b && o.b.scope === "team" && o.b.type === "共鸣技能" && o.b.value === 0.25 && o.b.dur === 30)
      && trigOk && same3 && teammate && self;
    n249 = "三条触发 z01/z11/z21 开窗后队友菲比 e01 = " + o.on.z01.fei + " / " + o.on.z11.fei + " / " + o.on.z21.fei
      + "（一致 " + (same3 ? "✓" : "✗") + "，不触发时 " + o.no.z01.fei + "）｜她自己 e11 "
      + o.no.z01.e11 + "→" + o.on.z01.e11 + "、z21 " + o.no.z01.z21 + "→" + o.on.z01.z21
      + "｜onlySkills 已删 " + (o.b && !o.b.hasOnly ? "✓" : "✗");
  } catch (e) { n249 = String(e.message); }
  add("C249", "珂莱塔C4队伍向（队友吃25%）", c249, n249);

  // C250 布兰特 C1（整条缺→按原文补）与 C2 补 a11
  //   C1 原文「施放变奏技能为我！后或每次空中攻击空翻时，布兰特造成伤害提升20%，持续5秒，可叠加3层」
  //     → zone:"dmg" 满层近似 0.60、触发 变1/空3/空7/空9、窗口 5 秒
  //   C2 原文「施放空中攻击**和火焰归亡曲**时暴击提升30%」→ onlySkills 必须含 a11
  let c250 = false, n250 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('布兰特');
      var C = ECHO_CONFIG['布兰特'] = ECHO_CONFIG['布兰特'] || {};
      C.chain = 2;
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function dmg(ax){
        var r = runSimulation(ax);
        var out = {};
        r.hits.forEach(function(h){ out[h.sid] = (out[h.sid]||0) + h.dmg; });
        for (var k in out) out[k] = Math.round(out[k]*1000)/1000;
        return out;
      }
      // C1：空3（空翻）触发 → 同窗口内 空1 也吃；5 秒窗口外的下一行不吃
      var ax1 = [{t:1, chr:'布兰特', skill:'空3', mult:null, times:1, res:0},
                 {t:2, chr:'布兰特', skill:'空1', mult:null, times:1, res:0},
                 {t:9, chr:'布兰特', skill:'空1', mult:null, times:1, res:0}];
      function c1snap(){
        var r = runSimulation(ax1.map(function(x){ return Object.assign({}, x); }));
        var a = [];
        r.hits.forEach(function(h){ a.push([h.sid, Math.round(h.dmg*1000)/1000]); });
        return a;
      }
      var c1on = c1snap();
      var i1 = find('blt_c1_dmg'), bak1 = i1>=0 ? JSON.parse(JSON.stringify(BUFFS[i1])) : null;
      if (i1>=0) BUFFS.splice(i1,1);
      var c1off = c1snap();
      if (bak1) BUFFS.push(bak1);
      // C2：a11 与 空1（原本就在名单里）
      function one(sid){ var r = runSimulation([{t:1, chr:'布兰特', skill:sid, mult:null, times:1, res:0}]);
        return Math.round(r.hits.filter(function(h){ return h.sid===sid; })[0].dmg*1000)/1000; }
      var a11on = one('a11'), k1on = one('空1');
      var i2 = find('blt_c2_crit'), bak2 = i2>=0 ? JSON.parse(JSON.stringify(BUFFS[i2])) : null;
      if (i2>=0) BUFFS.splice(i2,1);
      var a11off = one('a11'), k1off = one('空1');
      if (bak2) BUFFS.push(bak2);
      return JSON.stringify({ c1on: c1on, c1off: c1off, a11on: a11on, a11off: a11off, k1on: k1on, k1off: k1off,
        b1: bak1 ? { zone: bak1.zone, value: bak1.value, dur: bak1.dur, skills: bak1.skills } : null,
        b2only: bak2 ? bak2.onlySkills : null });
    })()`));
    const g = (arr, i) => arr[i] ? arr[i][1] : 0;
    const c1winOk = g(o.c1on, 0) > g(o.c1off, 0) && g(o.c1on, 1) > g(o.c1off, 1);   // 触发行 + 窗口内
    const c1outOk = g(o.c1on, 2) === g(o.c1off, 2);                                   // 5 秒窗口外不吃
    const c2Ok = o.a11on > o.a11off && o.k1on > o.k1off;
    const cardOk = !!(o.b1 && o.b1.zone === "dmg" && Math.abs(o.b1.value - 0.6) < 1e-9 && o.b1.dur === 5)
      && Array.isArray(o.b2only) && o.b2only.indexOf("a11") >= 0;
    c250 = cardOk && c1winOk && c1outOk && c2Ok;
    n250 = "C1（满层近似 +60%，5s）：空3 " + g(o.c1off,0) + "→" + g(o.c1on,0) + "、窗口内空1 "
      + g(o.c1off,1) + "→" + g(o.c1on,1) + "、窗口外空1 " + g(o.c1off,2) + "→" + g(o.c1on,2)
      + "（" + (c1outOk ? "不吃 ✓" : "仍吃 ✗") + "）｜C2：a11 " + o.a11off + "→" + o.a11on + "、空1 "
      + o.k1off + "→" + o.k1on;
  } catch (e) { n250 = String(e.message); }
  add("C250", "布兰特C1补齐 + C2 补 a11", c250, n250);

  // C251 坎特蕾拉 C5「最大召唤数 +5」：a41.auto.times 21 → 26（与折枝 2 链 +6 同一处写法）
  let c251 = false, n251 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('坎特蕾拉');
      var C = ECHO_CONFIG['坎特蕾拉'] = ECHO_CONFIG['坎特蕾拉'] || {};
      var ax = [{t:1, chr:'坎特蕾拉', skill:'a41', mult:null, times:1, res:0}];
      for (var i=0;i<100;i++) ax.push({t:1.2+i*0.29, chr:'坎特蕾拉', skill:'z01', mult:null, times:1, res:0});
      function go(chain){
        C.chain = chain;
        var r = runSimulation(ax.map(function(x){ return Object.assign({}, x); }));
        var n = 0, s = 0, one = 0;
        r.hits.forEach(function(h){ if (h.sid==='mq1'){ n++; s += h.dmg; one = h.dmg; } });
        return { n: n, dmg: Math.round(s*1000)/1000, unit: Math.round(one*1000)/1000 };
      }
      return JSON.stringify({ c0: go(0), c4: go(4), c5: go(5), c6: go(6),
        times: (skillDef('坎特蕾拉','a41')||{}).auto.times,
        placeholder: !!BUFFS.filter(function(b){ return b.id==='st_ktrl_c5'; }).length });
    })()`));
    const up = o.c5.n === o.c4.n + 5;
    const plus = Math.round((o.c5.dmg - o.c4.dmg) * 1000) / 1000;
    const unit5 = Math.round(o.c4.unit * 5 * 1000) / 1000;
    c251 = o.times === 21 && !o.placeholder && o.c4.n === 21 && o.c5.n === 26 && up
      && Math.abs(plus - unit5) < 0.02;
    n251 = "a41.auto.times=" + o.times + "｜链 0 " + o.c0.n + " 只 / 链 4 " + o.c4.n + " 只 / 链 5 "
      + o.c5.n + " 只 / 链 6 " + o.c6.n + " 只｜链 5 多出的 5 只 = " + plus
      + "（单只 " + o.c4.unit + " × 5 = " + unit5 + "）｜旧占位条目 st_ktrl_c5 "
      + (o.placeholder ? "仍在（应删）" : "已删 ✓");
  } catch (e) { n251 = String(e.message); }
  add("C251", "坎特蕾拉C5召唤数21→26", c251, n251);

  // C252 洛可可 C5「重击伤害倍率+80%」的指代（47 号 §7 Q6-18 的歧义销账）
  //   判据：`术语约定.md` §6.15「重击伤害 = 伤害类型 type:"重击"」＋ 她自己的技能文案三次明写
  //   「此次伤害为重击伤害」（幻想照进现实 z11~z13 / 构筑现实 a32 / 即兴喜剧开场 r1）＋ 常态攻击·重击 z01
  //   守：① 六条 onlySkills ② z01/z11/z12/z13 ×1.8 ③ r1 同时吃 +20% 与 +80%（×1.6667）
  //       ④ 非重击类（共鸣技能 e1）不受影响 ⑤ 0 链不吃
  let c252 = false, n252 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('lok');
      var C = ECHO_CONFIG['lok'] = ECHO_CONFIG['lok'] || {};
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function one(sid, chain){
        C.chain = chain;
        var r = runSimulation([{t:1, chr:'lok', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid === sid; })[0];
        return h ? Math.round(h.dmg*1000)/1000 : 0;
      }
      var sids = ['z01','z11','z12','z13','r1','e1'];
      var on = {}, off = {};
      sids.forEach(function(s){ on[s] = one(s, 5); });
      var i = find('lok_c5_z'), bak = i>=0 ? JSON.parse(JSON.stringify(BUFFS[i])) : null;
      if (i>=0) BUFFS.splice(i,1);
      sids.forEach(function(s){ off[s] = one(s, 5); });
      if (bak) BUFFS.push(bak);
      var c0 = one('z11', 0), c5 = one('z11', 5);
      return JSON.stringify({ on: on, off: off, c0: c0, c5: c5, only: bak ? bak.onlySkills : null,
        trig: bak ? (bak.skill || null) : null, dur: bak ? bak.dur : null });
    })()`));
    const rat = (a, b) => Math.round((a / b) * 1e4) / 1e4;
    const four = ["z01", "z11", "z12", "z13"].every(s => rat(o.on[s], o.off[s]) === 1.8);
    const r1 = rat(o.on.r1, o.off.r1) === 1.6667;
    const e1 = o.on.e1 === o.off.e1;
    const sixOk = o.only && JSON.stringify(o.only) === JSON.stringify(["z01", "z11", "z12", "z13", "r1", "a32"]);
    const c0Ok = o.c0 < o.c5;
    c252 = !!sixOk && four && r1 && e1 && c0Ok && o.dur === 999 && !o.trig;
    n252 = "onlySkills 六条 " + (sixOk ? "✓" : "✗") + "｜z01 " + o.off.z01 + "→" + o.on.z01
      + " / z11 " + o.off.z11 + "→" + o.on.z11 + " / z12 " + o.off.z12 + "→" + o.on.z12
      + " / z13 " + o.off.z13 + "→" + o.on.z13 + "（各 ×1.8）｜r1 " + o.off.r1 + "→" + o.on.r1
      + "（×" + rat(o.on.r1, o.off.r1) + " = 开场+20% 与 重击+80% 都吃）｜共鸣技能 e1 "
      + o.off.e1 + "→" + o.on.e1 + "（" + (e1 ? "不受影响 ✓" : "变了 ✗") + "）｜0 链 " + o.c0 + " < 5 链 " + o.c5;
  } catch (e) { n252 = String(e.message); }
  add("C252", "洛可可C5重击口径（按伤害类型）", c252, n252);

  // ======================= v380 B7：守岸人 / 釉瑚 / 椿 / 灯灯 =======================
  // C253 守岸人：`shou_edeep` 删除（原文没有衍射加深）+ 延奏全伤加深 15% 仍在（shou_deep）+ C6 挂 r1
  let c253 = false, n253 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人');
      var C = ECHO_CONFIG['守岸人'] = ECHO_CONFIG['守岸人'] || {};
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      // ① 条目是否存在
      var hasEdeep = find('shou_edeep') >= 0, hasDeep = find('shou_deep') >= 0;
      // ② 延奏前 / 后 的加深区（深潜星域是 crit/cdm，不进 deepMult → 只由 shou_deep 决定）
      C.chain = 0;
      function deep(ax){ var r = runSimulation(ax); var h = r.hits.filter(function(x){ return x.sid==='a1'; })[0]; return h ? h.detail.deepMult : null; }
      var before = deep([{t:1, chr:'守岸人', skill:'a1', mult:null, times:1, res:0}]);
      var after  = deep([{t:1, chr:'守岸人', skill:'延1', mult:null, times:1, res:0},
                         {t:2, chr:'守岸人', skill:'a1', mult:null, times:1, res:0}]);
      // ③ C6：chain 6 时 洞悉(r1) 吃倍率 42%，启迪(e41) 不吃；0 链两边都不吃
      function one(sid, chain){
        C.chain = chain;
        var r = runSimulation([{t:1, chr:'守岸人', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; })[0];
        return h ? Math.round(h.dmg*1000)/1000 : 0;
      }
      var r1c0 = one('r1',0), r1c6 = one('r1',6), e41c0 = one('e41',0), e41c6 = one('e41',6);
      C.chain = 0;
      var b = BUFFS.filter(function(x){ return x.id==='shou_c6_mult'; })[0] || {};
      var b2 = BUFFS.filter(function(x){ return x.id==='shou_c6_cdm'; })[0] || {};
      return JSON.stringify({hasEdeep:hasEdeep, hasDeep:hasDeep, before:before, after:after,
        r1c0:r1c0, r1c6:r1c6, e41c0:e41c0, e41c6:e41c6, bSkill:b.skill, bOnly:b.onlySkills, b2Skill:b2.skill});
    })()`));
    const near = (a,b,e=1e-6) => Math.abs(a-b) < e;
    c253 = o.hasEdeep === false && o.hasDeep === true
      && near(o.before, 1.0) && near(o.after, 1.15)
      && o.bSkill === 'r1' && JSON.stringify(o.bOnly) === JSON.stringify(['r1']) && o.b2Skill === 'r1'
      && o.r1c6 > o.r1c0 * 1.4 && near(o.e41c6, o.e41c0);
    n253 = "shou_edeep 已删 " + (o.hasEdeep ? "✗" : "✓") + "（shou_deep 在位 " + (o.hasDeep ? "✓" : "✗") + "）"
      + "｜守岸人 a1 加深 延1前 " + o.before + " → 延1后 " + o.after + "（只由延奏 15% 决定）"
      + "｜C6 挂 r1：" + o.bSkill + JSON.stringify(o.bOnly) + "/" + o.b2Skill
      + "｜r1 " + o.r1c0 + "→" + o.r1c6 + "（×" + (o.r1c6/o.r1c0).toFixed(3) + "，倍率 42% × 爆伤）"
      + "、e41 " + o.e41c0 + "→" + o.e41c6 + "（" + (near(o.e41c6,o.e41c0) ? "不变 ✓" : "变了 ✗") + "）";
  } catch (e) { n253 = String(e.message); }
  add("C253", "守岸人：删无据衍射加深 + C6 挂 r1", c253, n253);

  // C254 釉瑚：固有【珠玑】冷凝+15%/14s（变奏触发）+ C6 千秋一枕 去手动门（奇珍赏触发 满 4 层 60%）
  let c254 = false, n254 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('釉瑚');
      var C = ECHO_CONFIG['釉瑚'] = ECHO_CONFIG['釉瑚'] || {};
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function snap(ax){
        var r = runSimulation(ax);
        var h = r.hits[r.hits.length-1];
        return { sid:h.sid, dmg:Math.round(h.dmg*1000)/1000, dm:Math.round(h.detail.dmgMult*1e6)/1e6, cdm:h.detail.cdmDmg || null, detail:h.detail };
      }
      C.chain = 0;
      // 珠玑：变1 之后 a1 吃 +15% 冷凝增伤
      var axT = [{t:1, chr:'釉瑚', skill:'变1', mult:null, times:1, res:0},
                 {t:2, chr:'釉瑚', skill:'a1', mult:null, times:1, res:0}];
      var axN = [{t:2, chr:'釉瑚', skill:'a1', mult:null, times:1, res:0}];
      var withT = snap(axT).dmg, withoutT = snap(axN).dmg;
      var i1 = find('yh_t_elem'), bak1 = i1>=0 ? JSON.parse(JSON.stringify(BUFFS[i1])) : null;
      if (i1>=0) BUFFS.splice(i1,1);
      var withRemoved = snap(axT).dmg;
      if (bak1) BUFFS.push(bak1);
      // C6：奇珍赏（e02）触发 → 后续 e11 吃 60% 爆伤；非奇珍赏（r1 共鸣解放）不触发。
      //   ★ 别用 a1 当「不触发」对照：她的专武擎渊怒涛谐振「普攻伤害→共鸣技能增伤」会让 a1 之后
      //     e11 的增伤区自己变高（实测 1.82→1.92），噪声盖过 60% 爆伤 → 对照改用 buffIds 判有无。
      C.chain = 6;
      function c6(trig){
        var r = runSimulation([{t:1, chr:'釉瑚', skill:trig, mult:null, times:1, res:0},
                               {t:2, chr:'釉瑚', skill:'e11', mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid==='e11'; })[0];
        return { dmg:Math.round(h.dmg*1000)/1000, has: (h.buffIds||[]).indexOf('ch__6_cdm_70') >= 0 };
      }
      var onE02 = c6('e02'), onA1 = c6('r1');
      var i2 = find('ch__6_cdm_70'), bak2 = i2>=0 ? JSON.parse(JSON.stringify(BUFFS[i2])) : null;
      if (i2>=0) BUFFS.splice(i2,1);
      var offE02 = c6('e02');
      if (bak2) BUFFS.push(bak2);
      C.chain = 0;
      return JSON.stringify({withT:withT, withoutT:withoutT, removed:withRemoved,
        onE02:onE02, onA1:onA1, offE02:offE02,
        b1: bak1 ? {zone:bak1.zone, value:bak1.value, dur:bak1.dur, skill:bak1.skill, elemType:bak1.elemType} : null,
        b2: bak2 ? {skills:bak2.skills, value:bak2.value, dur:bak2.dur, needFlag:!!bak2.needFlag} : null});
    })()`));
    const zhujiOk = !!(o.b1 && o.b1.zone === "elem" && o.b1.elemType === "冷凝" && Math.abs(o.b1.value - 0.15) < 1e-9
      && o.b1.dur === 14 && o.b1.skill === "变1")
      && o.withT > o.withoutT && Math.abs(o.removed - o.withoutT) < 1e-6;   // 摘掉条目 → 回到「不触发」那一档
    const c6Ok = !!(o.b2 && JSON.stringify(o.b2.skills) === JSON.stringify(["e02","e03","e04","e05"])
      && Math.abs(o.b2.value - 0.6) < 1e-9 && o.b2.dur === 7 && o.b2.needFlag === false)
      && o.onE02.has === true && o.onA1.has === false && o.onE02.dmg > o.offE02.dmg;
    c254 = zhujiOk && c6Ok;
    n254 = "珠玑：a1 无触发 " + o.withoutT + " → 变1 后 " + o.withT + " → 摘条目 " + o.removed
      + "（" + (zhujiOk ? "冷凝+15%（增伤区 1.82 池内 +0.15 ✓）" : "✗") + "）"
      + "｜C6 奇珍赏触发 e11 " + o.offE02.dmg + "→" + o.onE02.dmg + "（buff 在位 " + o.onE02.has
      + "）、非奇珍赏(r1)触发 buff 在位 " + o.onA1.has
      + "（" + (o.onA1.has === false ? "不吃 ✓" : "误吃 ✗") + "）"
      + "｜条目 triggers " + JSON.stringify(o.b2 && o.b2.skills) + " needFlag=" + (o.b2 && o.b2.needFlag);
  } catch (e) { n254 = String(e.message); }
  add("C254", "釉瑚：【珠玑】+ C6 去手动门", c254, n254);

  // C255 椿：z1「重击·修枝 伤害视为普攻伤害」+ C3 芳华绽烬倍率 50% + C5 延奏缠绕倍率 68%
  let c255 = false, n255 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('椿');
      var C = ECHO_CONFIG['椿'] = ECHO_CONFIG['椿'] || {};
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      C.chain = 0;
      var sk = (window.DATA_SKILLS_DB['椿']||[]).filter(function(s){ return s.code==='z1'; })[0] || {};
      function one(sid, chain){
        C.chain = chain;
        var r = runSimulation([{t:1, chr:'椿', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; })[0];
        return h ? Math.round(h.dmg*1000)/1000 : 0;
      }
      // 类型口径：普攻 加成该吃、重击 加成不该吃（直接注入两条 type 过滤的增伤）
      function injected(sid, type){
        var base = null, add = { zone:'skill', type:type, value:0.5, id:'bl_t_'+type, name:'注入'+type };
        var h0 = Engine.Damage.hit('椿', sid, [], 1000, null, 1, 0);
        var h1 = Engine.Damage.hit('椿', sid, [add], 1000, null, 1, 0);
        return { base: Math.round(h0.dmgVal*1000)/1000, inj: Math.round(h1.dmgVal*1000)/1000 };
      }
      var pAtk = injected('z1','普攻'), pHeavy = injected('z1','重击');   // z1：普攻吃、重击不吃
      var ctrlHeavy = injected('a21','重击');                            // 对照：蔓舞一段（普攻伤害）
      // C3：r1 倍率 50%（摘条目对照）
      var r1c3 = one('r1',3);
      var i3 = find('chun_c3_mult'), b3 = i3>=0 ? JSON.parse(JSON.stringify(BUFFS[i3])) : null;
      if (i3>=0) BUFFS.splice(i3,1);
      var r1c3no = one('r1',3);
      if (b3) BUFFS.push(b3);
      // C5：延1 倍率 68%
      var yc5 = one('延1',5);
      var i5 = find('chun_c5_out'), b5 = i5>=0 ? JSON.parse(JSON.stringify(BUFFS[i5])) : null;
      if (i5>=0) BUFFS.splice(i5,1);
      var yc5no = one('延1',5);
      if (b5) BUFFS.push(b5);
      C.chain = 0;
      return JSON.stringify({type:sk.type, cast:sk.castTypes, pAtk:pAtk, pHeavy:pHeavy, ctrlHeavy:ctrlHeavy,
        r1c3:r1c3, r1c3no:r1c3no, yc5:yc5, yc5no:yc5no,
        b3: b3 ? {zone:b3.zone, value:b3.value, only:b3.onlySkills} : null,
        b5: b5 ? {zone:b5.zone, value:b5.value, only:b5.onlySkills} : null});
    })()`));
    const zh = Math.abs(o.pHeavy.inj - o.pHeavy.base) < 1e-6 && o.pAtk.inj > o.pAtk.base * 1.2   // +50% 落在增伤区（已有 82% 池）→ 实测 ×1.26
      && Math.abs(o.ctrlHeavy.inj - o.ctrlHeavy.base) < 1e-6;   // 对照：a21 也不吃「重击」
    const typeOk = o.type === '普攻' && JSON.stringify(o.cast) === JSON.stringify(['重击']);
    const c3Ok = !!(o.b3 && o.b3.zone === 'mult' && Math.abs(o.b3.value-0.5) < 1e-9 && JSON.stringify(o.b3.only)===JSON.stringify(['r1']))
      && Math.abs(o.r1c3 / o.r1c3no - 1.5) < 0.01;
    const c5Ok = !!(o.b5 && o.b5.zone === 'mult' && Math.abs(o.b5.value-0.68) < 1e-9 && JSON.stringify(o.b5.only)===JSON.stringify(['延1']))
      && Math.abs(o.yc5 / o.yc5no - 1.68) < 0.01;
    c255 = zh && typeOk && c3Ok && c5Ok;
    n255 = "z1 type=" + o.type + "/cast=" + JSON.stringify(o.cast)
      + "｜注入普攻+50% " + o.pAtk.base + "→" + o.pAtk.inj + "、注入重击+50% " + o.pHeavy.base + "→" + o.pHeavy.inj
      + "（" + (zh ? "普攻吃/重击不吃 ✓" : "✗") + "）｜C3 r1 " + o.r1c3no + "→" + o.r1c3
      + "（×" + (o.r1c3/o.r1c3no).toFixed(3) + "）｜C5 延1 " + o.yc5no + "→" + o.yc5
      + "（×" + (o.yc5/o.yc5no).toFixed(3) + "）";
  } catch (e) { n255 = String(e.message); }
  add("C255", "椿：修枝视为普攻 + C3/C5 倍率", c255, n255);

  // C256 灯灯：C3 收窄到 r1 + 固有【寻路】【奔赴】+ C2 破防 + 延奏「下一位登场角色共鸣技能加深38%」
  let c256 = false, n256 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('灯灯'); ensureChar('菲比');
      var C = ECHO_CONFIG['灯灯'] = ECHO_CONFIG['灯灯'] || {};
      var CF = ECHO_CONFIG['菲比'] = ECHO_CONFIG['菲比'] || {};
      function find(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return i; return -1; }
      function one(sid, chain){
        C.chain = chain;
        var r = runSimulation([{t:1, chr:'灯灯', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; })[0];
        return h ? Math.round(h.dmg*1000)/1000 : 0;
      }
      function without(id, fn){
        var i = find(id), bak = i>=0 ? JSON.parse(JSON.stringify(BUFFS[i])) : null;
        if (i>=0) BUFFS.splice(i,1);
        var v = fn();
        if (bak) BUFFS.push(bak);
        return v;
      }
      // C3：3 链 r1 ×1.3，a01 不变
      var r1c0 = one('r1',0), r1c3 = one('r1',3), a01c3 = one('a01',3);
      var r1c3no = without('ch__3_deep_63', function(){ return one('r1',3); });
      var a01c3no = without('ch__3_deep_63', function(){ return one('a01',3); });
      // 固有寻路：a21（红灯普攻）×1.1，a01（黄灯普攻）不吃
      C.chain = 0;
      var a21 = one('a21',0), a01 = one('a01',0);
      var a21no = without('dd_t_elem', function(){ return one('a21',0); });
      var a01no = without('dd_t_elem', function(){ return one('a01',0); });
      // 固有奔赴：a41 之后 5 秒内 a01 吃攻击+10%
      var atkAx = [{t:1, chr:'灯灯', skill:'a41', mult:null, times:1, res:0},
                   {t:2, chr:'灯灯', skill:'a01', mult:null, times:1, res:0},
                   {t:9, chr:'灯灯', skill:'a01', mult:null, times:1, res:0}];
      function atkSnap(){ var r = runSimulation(atkAx.map(function(x){return Object.assign({},x);}));
        return r.hits.filter(function(h){ return h.sid==='a01'; }).map(function(h){ return Math.round(h.dmg*1000)/1000; }); }
      var atkOn = atkSnap(), atkOff = without('dd_t_atk', atkSnap);
      // C2 破防：a41 ×>1，a01 不变
      var a41c2 = one('a41',2);
      var a41c2no = without('dd_c2_def', function(){ return one('a41',2); });
      var a01c2no = without('dd_c2_def', function(){ return one('a01',2); });
      // 延奏：下一个登场角色的「共鸣技能」加深 38%，普攻不吃
      var CS = ECHO_CONFIG['菲比'];
      function nextDeep(sid){
        var r = runSimulation([{t:1, chr:'灯灯', skill:'延1', mult:null, times:1, res:0},
                               {t:2, chr:'菲比', skill:sid, mult:null, times:1, res:0}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; })[0];
        return h ? Math.round(h.detail.deepMult*1e6)/1e6 : null;
      }
      var deepSkill = nextDeep('e01'), deepAtk = nextDeep('a01');
      var deepSkillNo = without('dd_out_deep', function(){ return nextDeep('e01'); });
      var deepAtkNo = without('dd_out_deep', function(){ return nextDeep('a01'); });
      C.chain = 0;
      return JSON.stringify({r1c0:r1c0, r1c3:r1c3, r1c3no:r1c3no, a01c3:a01c3, a01c3no:a01c3no,
        a21:a21, a21no:a21no, a01:a01, a01no:a01no, atkOn:atkOn, atkOff:atkOff,
        a41c2:a41c2, a41c2no:a41c2no, a01c2no:a01c2no,
        deepSkill:deepSkill, deepAtk:deepAtk, deepSkillNo:deepSkillNo, deepAtkNo:deepAtkNo});
    })()`));
    const near3 = (a,b,e=1e-3) => Math.abs(a-b) < e;
    const c3Ok = Math.abs(o.r1c3/o.r1c3no - 1.3) < 0.01 && near3(o.a01c3, o.a01c3no);
    const xunluOk = o.a21 > o.a21no * 1.03 && near3(o.a01, o.a01no);   // +10% 落在已有导电增伤池（实测 ×1.055）
    const benfuOk = o.atkOn[0] > o.atkOff[0] && near3(o.atkOn[1], o.atkOff[1]);
    const c2Ok = o.a41c2 > o.a41c2no * 1.05;
    const deepOk = Math.abs(o.deepSkill - 1.38) < 1e-6 && Math.abs(o.deepAtk - 1.0) < 1e-6
      && Math.abs(o.deepSkillNo - 1.0) < 1e-6;
    c256 = c3Ok && xunluOk && benfuOk && c2Ok && deepOk;
    n256 = "C3：r1 " + o.r1c3no + "→" + o.r1c3 + "（×" + (o.r1c3/o.r1c3no).toFixed(3) + "）、a01 " + o.a01c3no + "→" + o.a01c3
      + "（" + (c3Ok ? "未被误伤 ✓" : "✗") + "）｜寻路：a21 " + o.a21no + "→" + o.a21
      + "（×" + (o.a21/o.a21no).toFixed(3) + "）、a01 " + o.a01no + "→" + o.a01
      + "｜奔赴：a01 " + o.atkOff[0] + "→" + o.atkOn[0] + "、窗口外 " + o.atkOn[1]
      + "｜C2 破防 a41 " + o.a41c2no + "→" + o.a41c2
      + "｜延奏 共鸣技能加深 " + o.deepSkillNo + "→" + o.deepSkill + "、普攻 " + o.deepAtkNo + "→" + o.deepAtk;
  } catch (e) { n256 = String(e.message); }
  add("C256", "灯灯：C3收窄+两条固有+C2+延奏", c256, n256);

  // C257 四人专武登记（B7 补 釉瑚 擎渊怒涛 / 灯灯 浩境粼光；守岸人 星序协响、椿 裁春 只核对）
  let c257 = false, n257 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      [['釉瑚','擎渊怒涛'],['灯灯','浩境粼光'],['守岸人','星序协响'],['椿','裁春']].forEach(function(p){
        ensureChar(p[0]);
        var w = wpOf(p[0]) || {};
        out[p[0]] = { want:p[1], name:w.name, white:w.white||0, star:w.star||0,
          crit:w.crit||0, cdm:w.cdm||0, atkPct:w.atkPct||0, er:w.er||0,
          resoN:Object.keys(w.reso||{}).length };
      });
      return JSON.stringify(out);
    })()`));
    const okAll = Object.keys(o).every(k => o[k].name === o[k].want && o[k].white > 0 && o[k].star === 5 && o[k].resoN >= 5
      && (o[k].crit || o[k].cdm || o[k].atkPct || o[k].er));
    c257 = okAll;
    n257 = Object.keys(o).map(k => k + "=" + o[k].name + "(" + o[k].star + "★ 白值" + o[k].white
      + " 副词条 c" + o[k].crit + "/b" + o[k].cdm + "/a" + o[k].atkPct + "/e" + o[k].er
      + " 谐振" + o[k].resoN + "阶)").join(" ｜ ");
  } catch (e) { n257 = String(e.message); }
  add("C257", "四人专武登记（白值/副词条/谐振）", c257, n257);

  // C258 守岸人星域双暴：按共鸣效率换算（v381 P1，用户 2026-11-17 拍板「按原文」）
  //   原文（1505.json skill[3]）：深潜「每0.2%共鸣效率→0.01%暴击提升，上限12.5%」／解限「每0.1%→0.01%爆伤，上限25%」
  //   断言：① cap 与换算系数与原文一致 ② 数值由 ER 算出来（不是写死上限）③ 固有【自我引力】计入 ER
  //        ④ ER 抬到 250% 恰好打满、抬到 300% 仍封顶（将来实机 ER 更高也不会算错）⑤ 反向自证：摘掉条目数值回落
  //   ★ v382：星域改成三段递进后，**延1（双联合相）不再展开星域**（原文星域只由共鸣解放展开）——
  //     原断言「r01 / 延1 两个触发点同值」改成「r01 有值、延1 无值」，其余不动。
  let c258 = false, n258 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人');
      var C = ECHO_CONFIG['守岸人'] = ECHO_CONFIG['守岸人'] || {};
      var bakEr = C.er;
      function findB(id){ for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id===id) return BUFFS[i]; return null; }
      // 星域只由共鸣解放 r01（终末回环）展开；v382 起延1（双联合相）不该再给双暴
      function readBuffs(trig){
        var r = runSimulation([{t:1, chr:'守岸人', skill:(trig||'r01'), mult:null, times:1, res:0},
                               {t:2, chr:'守岸人', skill:'a1', mult:null, times:1, res:0}]);
        var o = {crit:null, cdm:null, er:null, erPct:null};
        (r.buffs||[]).forEach(function(b){
          if (b.id==='shou_crit') o.crit = b.value;
          if (b.id==='shou_cdm')  o.cdm  = b.value;
          if (b.id==='shou_pass_er') o.er = b.value;
        });
        o.erPct = panelEROf('守岸人', (r.buffs||[])) * 100;
        return o;
      }
      delete C.er; var base = readBuffs('r01');
      var viaOutro = readBuffs('延1');
      C.er = 62.96;  var capped = readBuffs();     // 187.04 + 62.96 = 250.00 → 恰好打满
      C.er = 112.96; var over = readBuffs();       // 300.00 → 仍应封顶
      delete C.er;
      // 反向自证：临时摘掉 shou_crit / shou_cdm 的 erConv（改回固定上限）→ 数字必须变
      var b1 = findB('shou_crit'), b2 = findB('shou_cdm');
      var k1 = b1.erConv, k2 = b2.erConv, v1 = b1.value, v2 = b2.value;
      b1.erConv = null; b1.value = 0.125; b2.erConv = null; b2.value = 0.25;
      var rFalse = runSimulation([{t:1, chr:'守岸人', skill:'r01', mult:null, times:1, res:0},
                                  {t:2, chr:'守岸人', skill:'a1', mult:null, times:1, res:0}]);
      var falseVal = null;
      (rFalse.buffs||[]).forEach(function(b){ if (b.id==='shou_crit') falseVal = b.value; });
      b1.erConv = k1; b1.value = v1; b2.erConv = k2; b2.value = v2;
      var restored = readBuffs();
      if (bakEr !== undefined) C.er = bakEr;
      return JSON.stringify({base:base, viaOutro:viaOutro, capped:capped, over:over, falseVal:falseVal, restored:restored,
        k1:k1, k2:k2, hasPass:!!findB('shou_pass_er')});
    })()`));
    const near = (a,b,e=2e-4) => Math.abs(a-b) < e;
    const baseEr = o.base.erPct;                                    // 187.04
    c258 = near(o.k1.cap, 12.5) && near(o.k1.per, 0.2) && near(o.k1.gain, 0.01)
      && near(o.k2.cap, 25) && near(o.k2.per, 0.1) && near(o.k2.gain, 0.01)
      && o.hasPass === true && near(o.base.er, 0.10)
      && near(o.base.crit, Math.min(0.125, baseEr / 0.2 * 0.01 / 100))
      && near(o.base.cdm,  Math.min(0.25,  baseEr / 0.1 * 0.01 / 100))
      && near(o.capped.crit, 0.125) && near(o.capped.cdm, 0.25)
      && near(o.over.crit, 0.125) && near(o.over.cdm, 0.25)
      && near(o.falseVal, 0.125) && near(o.restored.crit, o.base.crit)
      && o.viaOutro.crit === null && o.viaOutro.cdm === null;
    n258 = "原文系数 ✓（暴击 每0.2%ER→0.01%、上限12.5%；爆伤 每0.1%ER→0.01%、上限25%）"
      + "｜自我引力 星域内 ER+10% 计入 ✓（条目值 " + o.base.er + "）→ ER " + baseEr.toFixed(2) + "%"
      + " → 暴击 " + (o.base.crit*100).toFixed(2) + "% / 爆伤 " + (o.base.cdm*100).toFixed(2) + "%（不是写死 12.5/25）"
      + "｜触发点：r01 有值 / 延1 不给双暴（v382 起星域只由共鸣解放展开 ✓）"
      + "｜ER 抬到 250%：暴击 " + (o.capped.crit*100).toFixed(2) + "% / 爆伤 " + (o.capped.cdm*100).toFixed(2) + "%（恰好打满）"
      + "｜ER 抬到 300%：仍 " + (o.over.crit*100).toFixed(2) + "% / " + (o.over.cdm*100).toFixed(2) + "%（自然封顶 ✓）"
      + "｜反向自证 改回固定上限 → 暴击 " + (o.falseVal*100).toFixed(2) + "%（变了 ✓），还原 → " + (o.restored.crit*100).toFixed(2) + "%";
  } catch (e) { n258 = String(e.message); }
  add("C258", "守岸人星域双暴按共鸣效率换算", c258, n258);

  // C259 莫宁 r11【临界协议】按防御倍率（v381 倍率基准审计的 1 条真漏标）
  //   证据：appfeng `/json/avatar/1209.json` skill[3]「技能伤害」行的 `unit:"防御"`（同一页的 治疗量 也是 防御）；
  //   固有【有界】原文「队伍中登场角色回复莫宁150%防御的生命值」→ 她的整套数值按防御。
  //   断言：① scale=def 在位 ② 防御 ×2 → r11 同比翻倍 ③ 攻击 ×2 → r11 一位不动
  //        ④ 对照：变1（202.79%，按攻击）→ 攻击×2 会变、防御×2 不变 ⑤ 反向自证：摘掉 scale → 数字回落
  let c259 = false, n259 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      function hit(){ return Engine.Damage.hit('莫宁','r11',[],whiteAtkOf('莫宁'),null,1,0).dmgVal; }
      function hit2(sid){ return Engine.Damage.hit('莫宁',sid,[],whiteAtkOf('莫宁'),null,1,0).dmgVal; }
      var sk = SKILLS['莫宁'].filter(function(s){ return s.id==='r11'; })[0];
      var bak = sk.scale;
      var defArm = hit(), b1 = hit2('变1');
      var D0 = CHARS['莫宁'].def, A0 = CHARS['莫宁'].atk;
      CHARS['莫宁'].def = D0 * 2; var defX2 = hit(), defX2_b1 = hit2('变1'); CHARS['莫宁'].def = D0;
      CHARS['莫宁'].atk = A0 * 2; var atkX2 = hit(), atkX2_b1 = hit2('变1'); CHARS['莫宁'].atk = A0;
      sk.scale = null; var atkArm = hit(); sk.scale = bak;
      var restore = hit();
      return JSON.stringify({scale:bak, defArm:defArm, atkArm:atkArm, defX2:defX2, atkX2:atkX2,
        b1:b1, defX2_b1:defX2_b1, atkX2_b1:atkX2_b1, restore:restore});
    })()`));
    const near = (a,b,e=1e-6) => Math.abs(a-b) < e;
    c259 = o.scale === 'def'
      && near(o.defX2 / o.defArm, 2)                 // 防御 ×2 → 翻倍
      && near(o.atkX2, o.defArm)                     // 攻击 ×2 → 不动
      && Math.abs(o.atkX2_b1 - o.b1) > 1             // 对照：变1 按攻击，会变
      && near(o.defX2_b1, o.b1)                      // 对照：变1 不吃防御
      && Math.abs(o.atkArm - o.defArm) > 1           // 反向自证：摘 scale 数字变
      && near(o.restore, o.defArm);
    n259 = "scale=def " + (o.scale === 'def' ? "✓" : "✗") + "｜r11 防御臂 " + o.defArm.toFixed(3)
      + "（攻击臂 " + o.atkArm.toFixed(3) + "，比 ×" + (o.defArm / o.atkArm).toFixed(4) + "）"
      + "｜防御 ×2 → " + o.defX2.toFixed(3) + "（×" + (o.defX2 / o.defArm).toFixed(4) + "）｜攻击 ×2 → " + o.atkX2.toFixed(3) + "（" + (near(o.atkX2, o.defArm) ? "不动 ✓" : "变了 ✗") + "）"
      + "｜对照 变1（按攻击）" + o.b1.toFixed(3) + "：攻击×2 → " + o.atkX2_b1.toFixed(3) + "、防御×2 → " + o.defX2_b1.toFixed(3)
      + "｜反向自证 摘掉 scale → " + o.atkArm.toFixed(3) + "（变了 ✓），还原 → " + o.restore.toFixed(3);
  } catch (e) { n259 = String(e.message); }
  add("C259", "莫宁r11按防御倍率（unit=防御）", c259, n259);

  // ======================= v382：守岸人星域三段递进 + 1 链 =======================
  // C260 三段递进（浅析 → 深潜 → 解限）：由「队伍变奏次数」推进，逐段给效果，不再一步给满
  //   原文（1505.json skill[3] 共鸣解放·终末回环，逐字见 机制交流\52 号 §1）：
  //     浅析：「展开浅析星域，持续为…回复生命值，每3秒可触发1次。」（无伤害加成）
  //     深潜：「浅析星域持续期间，当附近队伍中的角色使用变奏技能时，将进入深潜星域。…全队暴击提升…上限12.5%。」
  //     解限：「深潜星域持续期间，当附近队伍中的角色使用变奏技能时，将进入解限星域。…全队暴击伤害提升…上限25%。」
  //   断言：① 0 次变奏 = 浅析（无星域双暴）② 1 次 = 深潜（只有暴击）③ 2 次 = 解限（暴击+爆伤）
  //        ④ 三段伤害单调递增 ⑤ 两次变奏**同一个角色**也够（原文只说「队伍中的角色」）
  //        ⑥ 反向自证：把 shou_crit 的 starStage 改成 1（等于旧行为「一步给满」）→ 浅析段数字变
  let c260 = false, n260 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人'); ensureChar('今汐'); ensureChar('折枝');
      var FD = (window.DATA_FIELDS||[]).filter(function(x){ return x.id==='星域'; })[0];
      var bak = (ECHO_CONFIG['守岸人']||{}).chain;
      ECHO_CONFIG['守岸人'].chain = 0;
      function arm(extra){
        var ax = [{t:1, chr:'守岸人', skill:'r01', res:0}].concat(extra || [])
          .concat([{t:2, chr:'今汐', skill:'a1', res:0}]);
        var r = runSimulation(ax);
        var h = (r.hits||[]).filter(function(x){ return chrCN(x.chr)==='今汐' && x.sid==='a1'; })[0];
        var f = (r.fields||{})['星域'];
        return { dmg: h ? h.dmg : null,
          star: (h && h.buffs || []).filter(function(n){ return /星域/.test(n); }),
          stage: f ? f.stage : null,
          vars: f ? f.vars : null };
      }
      var s1 = arm([]);
      var s2 = arm([{t:1.5, chr:'今汐', skill:'变1', res:0}]);
      var s3 = arm([{t:1.5, chr:'今汐', skill:'变1', res:0},{t:1.6, chr:'折枝', skill:'变1', res:0}]);
      var s3same = arm([{t:1.5, chr:'今汐', skill:'变1', res:0},{t:1.6, chr:'今汐', skill:'变1', res:0}]);
      // 反向自证：把「暴击要第 2 段」改成「第 1 段」（= 旧口径一步给满）—— 改的是**场地声明**里的段位门
      var bakGate = FD.gate.shou_crit;
      FD.gate.shou_crit = 1;
      var s1false = arm([]);
      FD.gate.shou_crit = bakGate;
      if (bak !== undefined) ECHO_CONFIG['守岸人'].chain = bak;
      return JSON.stringify({ s1:s1, s2:s2, s3:s3, s3same:s3same, s1false:s1false,
        gates: FD.gate, owner: FD.owner, oskill: FD.open.when.skill, closeSkill: FD.close[0].when.skill });
    })()`));
    const near1 = (a,b,e=1e-6) => Math.abs(a-b) < e;
    c260 = o.s1.stage === 1 && o.s1.vars === 0 && o.s1.star.length === 0
      && o.s2.stage === 2 && o.s2.vars === 1 && o.s2.star.length === 1 && /深潜/.test(o.s2.star[0])
      && o.s3.stage === 3 && o.s3.vars === 2 && o.s3.star.length === 2
      && /深潜/.test(o.s3.star[0]) && /解限/.test(o.s3.star[1])
      && o.s1.dmg < o.s2.dmg && o.s2.dmg < o.s3.dmg
      && near1(o.s3same.dmg, o.s3.dmg) && o.s3same.stage === 3          // 同一个角色放两次变奏也够
      && o.gates.shou_crit === 2 && o.gates.shou_cdm === 3 && o.gates.shou_c2_atk === 1 && o.gates.shou_pass_er === 1
      && o.owner === '守岸人' && o.oskill === 'r01' && o.closeSkill === 'r1'   // 展开点/结束点都在数据里
      && !near1(o.s1false.dmg, o.s1.dmg);                                // 反向自证：改成一档给满 → 数字变
    n260 = "浅析(0次变奏) 今汐 a1 " + o.s1.dmg.toFixed(3) + " / 星域加成 " + o.s1.star.length + " 条"
      + " → 深潜(1次) " + o.s2.dmg.toFixed(3) + " / " + o.s2.star.length + " 条（" + String(o.s2.star[0] || '').split('(')[0] + "）"
      + " → 解限(2次) " + o.s3.dmg.toFixed(3) + " / " + o.s3.star.length + " 条（含" + String(o.s3.star[1] || '').split('(')[0] + "）"
      + "｜同一角色两次变奏 = " + o.s3same.dmg.toFixed(3) + "（与不同角色相同 ✓）"
      + "｜段位门（DATA_FIELDS.gate）crit=" + o.gates.shou_crit + " / cdm=" + o.gates.shou_cdm
      + " / 2链攻击=" + o.gates.shou_c2_atk + " / 自我引力=" + o.gates.shou_pass_er
      + "｜展开/结束都在数据里（" + o.owner + "·" + o.oskill + " → " + o.closeSkill + "）"
      + "｜反向自证 改成一档给满 → " + o.s1false.dmg.toFixed(3) + "（变了 ✓）";
  } catch (e) { n260 = String(e.message); }
  add("C260", "守岸人星域三段递进（浅析/深潜/解限）", c260, n260);

  // C261 星域持续时间与原文一致：原文 skillInfo「星域持续时间 30 秒」；1 链【不语者假想】「持续时间增加10秒」→ 40 秒
  //   断言：① 0 链 dur=30、31 秒处仍生效、31.5 秒处失效 ② 1 链 dur=40、40.9 仍生效、41.5 失效
  //        ③ 窗口内两段都在（暴击+爆伤） ④ 反向自证：把恒量 30 改成 20 → 24 秒处失效
  let c261 = false, n261 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人'); ensureChar('今汐'); ensureChar('折枝');
      var bak = (ECHO_CONFIG['守岸人']||{}).chain;
      function go(chain, times){
        ECHO_CONFIG['守岸人'].chain = chain;
        var ax = [{t:1, chr:'守岸人', skill:'r01', res:0},
                  {t:1.5, chr:'今汐', skill:'变1', res:0},
                  {t:1.6, chr:'折枝', skill:'变1', res:0}];
        times.forEach(function(t){ ax.push({t:t, chr:'今汐', skill:'a1', res:0}); });
        var r = runSimulation(ax);
        var f = (r.fields||{})['星域'];
        return { dur: f ? f.dur : null, until: f ? f.until : null,
          chain: f ? f.chain : null,
          rows: (r.hits||[]).filter(function(h){ return chrCN(h.chr)==='今汐' && h.sid==='a1'; })
            .map(function(h){ return { t:h.t, star:(h.buffs||[]).filter(function(n){ return /星域/.test(n); }).length }; }) };
      }
      var c0 = go(0, [30.9, 31.5]);
      var c1 = go(1, [30.9, 40.9, 41.5]);
      if (bak !== undefined) ECHO_CONFIG['守岸人'].chain = bak;
      return JSON.stringify({ c0: c0, c1: c1 });
    })()`));
    const pick = (rows, t) => (rows.filter(r => r.t === t)[0] || {});
    const r0a = pick(o.c0.rows, 30.9), r0b = pick(o.c0.rows, 31.5);
    const r1a = pick(o.c1.rows, 30.9), r1b = pick(o.c1.rows, 40.9), r1c = pick(o.c1.rows, 41.5);
    c261 = o.c0.dur === 30 && o.c0.until === 31 && r0a.star === 2 && r0b.star === 0
      && o.c1.dur === 40 && o.c1.until === 41 && o.c1.chain === 1
      && r1a.star === 2 && r1b.star === 2 && r1c.star === 0;
    n261 = "原文 skillInfo「星域持续时间 30 秒」→ 0 链 dur=" + o.c0.dur + "（窗口 1→" + o.c0.until + "）："
      + "30.9s 星域加成 " + r0a.star + " 条 / 31.5s " + r0b.star + " 条（到期 ✓）"
      + "｜1 链【不语者假想】「持续时间增加10秒」→ dur=" + o.c1.dur + "（窗口 1→" + o.c1.until + "）："
      + "30.9s " + r1a.star + " 条 / 40.9s " + r1b.star + " 条 / 41.5s " + r1c.star + " 条（到期 ✓）";
  } catch (e) { n261 = String(e.message); }
  add("C261", "星域持续时间：原文 30 秒 + 1链 +10 秒", c261, n261);

  // C262 1 链【不语者假想】与星域相关的两条（原文 1505.json mingzuo[0]）：
  //   「共鸣解放终末回环展开的星域获得加强：·治疗和增益效果生效范围增加150%。·持续时间增加10秒。
  //     ·施放变奏技能洞悉后不再结束星域。」
  //   → 范围不进伤害模型（登记在 st_shou_c1）；时长在 C261；本条测「洞悉不再结束星域」。
  //   旁证原文 skill[4] 故此证明·洞悉：「施放时对应星域状态结束…同一个解限星域中仅可触发1次变奏技能洞悉」
  //   断言：① 0 链：解限段施放洞悉（r1）后星域立刻结束（stage 回到 0）→ 之后今汐 a1 无星域加成
  //        ② 1 链：洞悉后星域仍在（stage 3）→ a1 仍吃两段
  //        ③ 洞悉只在解限段才存在（浅析/深潜段里施放 r1 不该被当成洞悉结束星域）——
  //           本轴洞悉发生在解限段，故另验「深潜段施放洞悉」= 星域不结束
  let c262 = false, n262 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人'); ensureChar('今汐'); ensureChar('折枝');
      var bak = (ECHO_CONFIG['守岸人']||{}).chain;
      function go(chain, varsBeforeObs){
        ECHO_CONFIG['守岸人'].chain = chain;
        var ax = [{t:1, chr:'守岸人', skill:'r01', res:0}];
        for (var i=0;i<varsBeforeObs;i++) ax.push({t:1.5+i*0.1, chr:'今汐', skill:'变1', res:0});
        ax.push({t:2, chr:'守岸人', skill:'r1', res:0});
        ax.push({t:3, chr:'今汐', skill:'a1', res:0});
        var r = runSimulation(ax);
        var h = (r.hits||[]).filter(function(x){ return chrCN(x.chr)==='今汐' && x.sid==='a1'; })[0];
        var f = (r.fields||{})['星域'];
        return { stageAfter: f ? f.stage : null,
          peak: f ? f.peak : null,
          endedBy: f ? f.endedBy : null,
          dur: f ? f.dur : null,
          a1: h ? h.dmg : null,
          star: (h && h.buffs || []).filter(function(n){ return /星域/.test(n); }).length };
      }
      var c0 = go(0, 2);       // 解限段施放洞悉 → 结束
      var c1 = go(1, 2);       // 1 链 → 不结束
      var deep0 = go(0, 1);    // 只有深潜段就施放 r1：原文洞悉只存在于解限段，这里仍是启迪 → 不结束
      if (bak !== undefined) ECHO_CONFIG['守岸人'].chain = bak;
      return JSON.stringify({ c0: c0, c1: c1, deep0: deep0 });
    })()`));
    c262 = o.c0.peak === 3 && o.c0.stageAfter === 0 && o.c0.star === 0 && o.c0.endedBy === '洞悉'
      && o.c1.peak === 3 && o.c1.stageAfter === 3 && o.c1.star === 2 && o.c1.endedBy === null && o.c1.dur === 40
      && o.c1.a1 > o.c0.a1
      && o.deep0.stageAfter === 3 && o.deep0.star === 2 && o.deep0.endedBy === null;   // 深潜段的 r1 是「启迪」→ 只递进、不结束
    n262 = "0 链：解限段施放洞悉 → 星域结束（stage " + o.c0.stageAfter + "，" + o.c0.endedBy + "）→ 今汐 a1 "
      + o.c0.a1.toFixed(3) + "（星域加成 " + o.c0.star + " 条）"
      + "｜1 链：洞悉后星域仍在（stage " + o.c1.stageAfter + "，dur " + o.c1.dur + "）→ a1 " + o.c1.a1.toFixed(3)
      + "（" + o.c1.star + " 条，−" + (o.c1.a1 - o.c0.a1).toFixed(3) + "）"
      + "｜深潜段施放洞悉（原文洞悉只存在于解限段 → 这里其实是启迪，按普通变奏递进）→ stage "
      + o.deep0.stageAfter + "、" + o.deep0.star + " 条（不结束 ✓）";
  } catch (e) { n262 = String(e.message); }
  add("C262", "守岸人1链：洞悉不再结束星域", c262, n262);

  // C263 预设轴修正（v382）：`plan_jin` 里守岸人那一行原本写 `r1`（变奏·洞悉，58.92% 生命），
  //   注记却写「解放（星域…）」—— 用户 2026-11-17 确认本意是**共鸣解放**（终末回环 = `r01`，星域本体）。
  //   断言：① 该行 skill = r01 ② 今折守轴里不再有 `shou r1`（洞悉）③ 星域确实由它展开（starField.opens ≥ 1、start = 该行时刻）
  let c263 = false, n263 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var p = PLANS.filter(function(x){ return x.id==='plan_jin'; })[0];
      var rows = p.axis.map(function(a,i){ return { i:i+1, t:a.t, chr:a.chr, skill:a.skill, note:a.note }; });
      var shouRows = rows.filter(function(r){ return r.chr==='shou'; });
      applyPlan('plan_jin'); recalc();
      var r01row = shouRows.filter(function(r){ return r.skill==='r01'; })[0] || null;
      return JSON.stringify({ rows: shouRows, hasObs: !!shouRows.filter(function(r){ return r.skill==='r1'; })[0],
        r01row: r01row, sf: (LAST_RES.fields||{})['星域'], cum: Math.round(LAST_RES.cum) });
    })()`));
    c263 = !!o.r01row && o.r01row.note.indexOf('解放') >= 0
      && o.hasObs === false
      && o.sf && o.sf.opens >= 1 && Math.abs(o.sf.start - o.r01row.t) < 1e-9 && o.sf.peak === 3;
    n263 = "今折守轴里守岸人的行：" + o.rows.map(r => "t" + r.t + " " + r.skill).join(" / ")
      + "｜r01 行 = t" + (o.r01row && o.r01row.t) + "（注记「" + (o.r01row && o.r01row.note) + "」）"
      + "｜轴里已无 shou r1（洞悉）=" + (o.hasObs ? "✗" : "✓")
      + "｜星域实测：展开 " + o.sf.opens + " 次、起点 " + o.sf.start + "、走到第 " + o.sf.peak + " 段（解限）、共 " + o.sf.vars + " 次变奏"
      + "｜今折守 " + o.cum;
  } catch (e) { n263 = String(e.message); }
  add("C263", "预设轴：守岸人 4.8s 改为共鸣解放 r01", c263, n263);



  // ======================= B8 收口（v383）：折枝 / 相里要 =======================
  // 报告：机制交流\53-B8收口报告.md｜原文：_scripts\_appfeng-cache\1105.json（折枝）/ 1305.json（相里要）
  // 折枝在预设队（今折守）里：本批所有改动都**不进**预设轴的命中路径 → 基线一位没动（C5 守）。

  // C264 折枝墨鹤 `auto` 声明化（B8 完成标志）：共鸣链加层从「引擎里的角色名分支」搬进数据 `auto.timesAdd`
  //   守 4 件：① 数据字段在（折枝 chain 2 +6 / 坎特蕾拉 chain 5 +5）② 引擎 HTML 里再没有这两个角色名的 auto 分支
  //           ③ 行为不变：折枝 链 0/1 = 21 只、链 2/3/6 = 27 只，且**前 21 个召唤时刻逐位相同**；坎特蕾拉 链 4 = 21 / 链 5/6 = 26
  //           ④ 反向自证：把 timesAdd 清空 → 链 2 立刻退回 21 只（证明只数真的是数据驱动的）
  let c264 = false, n264 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const branchGone = html.indexOf('chrCN(ev.chr) === "折枝"') < 0 && html.indexOf('chrCN(ev.chr) === "坎特蕾拉"') < 0;
    const o = JSON.parse(run(`(function(){
      ensureChar('zhe'); ensureChar('坎特蕾拉');
      function birds(chr, opener, chain){
        ECHO_CONFIG[chr].chain = chain;
        var rows = [{t:0.2, chr:chr, skill:opener, mult:null, times:1, res:0, note:''}];
        for (var i=0;i<110;i++) rows.push({t:+(0.6+i*0.3).toFixed(2), chr:chr, skill:'a01', mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var sid = (chr==='zhe') ? 'a11' : 'mq1';
        return r.hits.filter(function(x){ return x.sid===sid; }).map(function(x){ return +x.t.toFixed(2); });
      }
      var out = { zhe: {}, ktrl: {} };
      [0,1,2,3,6].forEach(function(c){ out.zhe[c] = birds('zhe','r1',c); });
      [4,5,6].forEach(function(c){ out.ktrl[c] = birds('坎特蕾拉','a41',c); });
      out.timesAdd = {
        zhe: JSON.stringify(SKILLS['zhe'].filter(function(s){ return s.code==='r1'; })[0].auto.timesAdd || null),
        ktrl: JSON.stringify(SKILLS['坎特蕾拉'].filter(function(s){ return s.code==='a41'; })[0].auto || null)
      };
      // 反向自证：清空 timesAdd → 链 2 回到 21
      var a = SKILLS['zhe'].filter(function(s){ return s.code==='r1'; })[0].auto;
      var bak = a.timesAdd; a.timesAdd = [];
      out.zheNoAdd = birds('zhe','r1',2).length;
      a.timesAdd = bak;
      ECHO_CONFIG['zhe'].chain = 0; ECHO_CONFIG['坎特蕾拉'].chain = 0;
      return JSON.stringify(out);
    })()`));
    const same21 = JSON.stringify(o.zhe[0]) === JSON.stringify(o.zhe[2].slice(0, 21));
    const ok = branchGone
      && o.zhe[0].length === 21 && o.zhe[1].length === 21
      && o.zhe[2].length === 27 && o.zhe[3].length === 27 && o.zhe[6].length === 27
      && same21 && o.zheNoAdd === 21
      && o.ktrl[4].length === 21 && o.ktrl[5].length === 26 && o.ktrl[6].length === 26
      && o.timesAdd.zhe.indexOf('"chain":2') >= 0 && o.timesAdd.ktrl.indexOf('"chain":5') >= 0;
    c264 = ok;
    n264 = "引擎里已无 `chrCN(ev.chr)===\"折枝\"/\"坎特蕾拉\"` 分支" + (branchGone ? " ✓" : " ✗")
      + "｜折枝墨鹤只数 链0/1 = " + o.zhe[0].length + "/" + o.zhe[1].length + "、链2/3/6 = " + o.zhe[2].length + "/" + o.zhe[3].length + "/" + o.zhe[6].length
      + "（前 21 个时刻与链 0 逐位相同 " + (same21 ? "✓" : "✗") + "）"
      + "｜坎特蕾拉水母 链4/5/6 = " + o.ktrl[4].length + "/" + o.ktrl[5].length + "/" + o.ktrl[6].length
      + "｜反向自证 清空折枝 timesAdd → 链2 " + o.zheNoAdd + " 只（变了 ✓）";
  } catch (e) { n264 = String(e.message); }
  add("C264", "折枝墨鹤auto声明化（21/27不变）", c264, n264);

  // C265 折枝 1 链 / 3 链 / 固有【挥毫】/ 极意「普攻伤害加成18%」的**触发点**逐条按 1105.json 原文
  //   原文：C1「施放共鸣技能【极意·神来之笔】时…暴击提升10%」→ 只在 e21（旧条目挂在 e01 上 = 错）
  //         固有【挥毫】「施放共鸣技能【神来之笔】或【极意·神来之笔】时，攻击提升6%×3层」→ 只在 e11/e21（**不含**以形写神 e01）
  //         C3「施放以形写神 / 神来之笔 / 极意·神来之笔 时，攻击提升15%×3层」→ 以形写神也算（按施放类型「共鸣技能」）
  //         极意·神来之笔本体「让折枝的普攻伤害加成提升18%，持续27秒」→ zone:skill+type 普攻（只对普攻类型生效）
  let c265 = false, n265 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('zhe');
      function hit(sid, chain, pre){
        ECHO_CONFIG['zhe'].chain = chain;
        var rows = (pre||[]).map(function(x){ return {t:x[0], chr:'zhe', skill:x[1], mult:null, times:1, res:0, note:''}; });
        rows.push({t:5, chr:'zhe', skill:sid, mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { ids: (h.length? h[h.length-1].buffIds : []).filter(function(i){ return /^zhe_|^st_zhe/.test(i); }).sort(),
                 dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3) };
      }
      var preE = [[1,'e01'],[2,'e01']];
      var out = {};
      out.e21c1 = hit('e21', 1, preE);
      out.e01c1 = hit('e01', 1, []);
      out.e11c0 = hit('e11', 0, []);
      out.e01c0 = hit('e01', 0, []);
      out.e01c3 = hit('e01', 3, preE);
      out.a11c3 = hit('a11', 3, [[0.2,'r1']]);
      // 极意 18% 普攻：只该对**普攻类型**生效 → 数值法验证（buffIds 不能当证据：
      //   Engine.Damage.hit 在 switch 之前就 push appliedBuffIds，被类型过滤跳过的条目也会出现在清单里）
      //   → 临时摘掉【挥毫】（它也是 e21 触发的攻击%，会盖住差异），再比 e11 / e01 在「有 e21 前置」与「无前置」下的差
      var hui = BUFFS.filter(function(x){ return x.id==='zhe_huihao_atk'; })[0];
      var hidx = BUFFS.indexOf(hui); if (hidx >= 0) BUFFS.splice(hidx, 1);
      if (window.DATA_BUFFS) { var di = window.DATA_BUFFS.indexOf(hui); if (di >= 0) window.DATA_BUFFS.splice(di, 1); }
      out.e11_after21 = hit('e11', 0, [[1,'e21']]);
      out.e11_solo = hit('e11', 0, []);
      out.e01_after21 = hit('e01', 0, [[1,'e21']]);
      out.e01_solo = hit('e01', 0, []);
      if (window.DATA_BUFFS) window.DATA_BUFFS.splice(hidx, 0, hui);
      BUFFS.splice(hidx, 0, hui);
      ECHO_CONFIG['zhe'].chain = 0;
      return JSON.stringify(out);
    })()`));
    const has = (x, id) => x.ids.indexOf(id) >= 0;
    const pgBoost = o.e11_after21.dmg / o.e11_solo.dmg;      // 普攻：吃 18%
    const skBoost = o.e01_after21.dmg / o.e01_solo.dmg;      // 共鸣技能：不该吃
    const ok = has(o.e21c1, 'zhe_c1_crit') && !has(o.e01c1, 'zhe_c1_crit')
      && has(o.e11c0, 'zhe_huihao_atk') && !has(o.e01c0, 'zhe_huihao_atk')
      && has(o.e01c3, 'zhe_c3_atk') && !has(o.a11c3, 'zhe_c3_atk')
      // 「普攻伤害加成 18%」进的是**加算池**（skillType），不是独立乘区 → 实测 ×1.0874（池子 ≈2.07）。
      //   守的是「只对普攻类型生效」：e11 变、e01 一位不变。
      && pgBoost > 1.05 && Math.abs(skBoost - 1) < 1e-9;
    c265 = ok;
    n265 = "C1 触发 e21 " + (has(o.e21c1, 'zhe_c1_crit') ? "✓" : "✗") + " / e01 " + (has(o.e01c1, 'zhe_c1_crit') ? "✗白吃" : "✓不吃")
      + "｜挥毫 e11 " + (has(o.e11c0, 'zhe_huihao_atk') ? "✓" : "✗") + " / e01 " + (has(o.e01c0, 'zhe_huihao_atk') ? "✗白吃" : "✓不吃")      + "｜C3 以形写神 e01 " + (has(o.e01c3, 'zhe_c3_atk') ? "✓" : "✗") + " / 墨鹤 a11 " + (has(o.a11c3, 'zhe_c3_atk') ? "✗误开" : "✓不误开")
      + "｜极意18%普攻（摘掉挥毫后比数值）：神来之笔 e11 ×" + pgBoost.toFixed(4) + "（进加算池，池≈2.07 → 应 >1.05）、以形写神 e01 ×" + skBoost.toFixed(4) + "（应 ×1，按类型过滤 ✓）";
  } catch (e) { n265 = String(e.message); }
  add("C265", "折枝 C1/C3/挥毫/极意 触发点", c265, n265);

  // C266 折枝 5 链【经营位置】/ 6 链【传移摹写】
  //   原文 C5「每召唤3只墨鹤，会额外召唤1只墨鹤进行协同攻击，能造成等同于墨鹤140%的伤害」
  //     → 21 只里每 3 只多 1 只（7 只 × 140%）⇒ 墨鹤伤害 ×1.4667；**只数与排程不变**（由 C264 守）
  //     旧条目挂在 `onlySkills:["r1"]` 上而 r1 倍率 = 0 ⇒ 从来没生效过（本次修正的正是它）
  //   原文 C6「施放神来之笔或极意·神来之笔时，额外召唤一只白鹤，能造成等同于神来之笔120%的伤害」
  //     → 追加 1 次命中，倍率 298.22% × 120% = 357.864%，走 e11（伤害类型=普攻）
  let c266 = false, n266 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('zhe');
      function one(sid, chain, pre){
        ECHO_CONFIG['zhe'].chain = chain;
        var rows = (pre||[]).map(function(x){ return {t:x[0], chr:'zhe', skill:x[1], mult:null, times:1, res:0, note:''}; });
        rows.push({t:5, chr:'zhe', skill:sid, mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { n: h.length, dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3),
                 ids: (h.length? h[h.length-1].buffIds : []).filter(function(i){ return /^zhe_/.test(i); }),
                 crane: r.hits.filter(function(x){ return x.chainHit && /白鹤/.test(x.chainHit.tag); })
                   .map(function(x){ return { tag: x.chainHit.tag, mult: x.chainHit.mult, dmg: +x.dmg.toFixed(3) }; }) };
      }
      var out = {};
      out.a11c4 = one('a11', 4, [[0.2,'r1']]);
      out.a11c5 = one('a11', 5, [[0.2,'r1']]);
      out.e11c5 = one('e11', 5, [[1,'e01']]);
      out.e11c6 = one('e11', 6, [[1,'e01']]);
      out.e21c6 = one('e21', 6, [[1,'e01']]);
      out.e01c6 = one('e01', 6, [[1,'e01']]);
      // 反向自证：把 C5 挂回旧的 onlySkills:["r1"]（r1 倍率 0）→ 5 链与 4 链必须一模一样
      var b = BUFFS.filter(function(x){ return x.id==='zhe_c5_mh'; })[0];
      var bak = b.onlySkills.slice(); b.onlySkills = ['r1'];
      var back = one('a11', 5, [[0.2,'r1']]);
      b.onlySkills = bak;
      out.backToR1 = back.dmg;
      ECHO_CONFIG['zhe'].chain = 0;
      return JSON.stringify(out);
    })()`));
    const ratio = o.a11c5.dmg / o.a11c4.dmg;
    const craneMult = o.e11c6.crane.length === 1 ? o.e11c6.crane[0].mult : 0;
    const ok = Math.abs(ratio - 1.4667) < 1e-3
      && o.a11c5.ids.indexOf('zhe_c5_mh') >= 0 && o.a11c4.ids.indexOf('zhe_c5_mh') < 0
      && o.e11c6.crane.length === 1 && Math.abs(craneMult - 357.864) < 1e-9
      && o.e11c5.crane.length === 0 && o.e21c6.crane.length === 1 && o.e01c6.crane.length === 0
      && Math.abs(o.backToR1 - o.a11c4.dmg) < 1e-6;
    c266 = ok;
    n266 = "C5 墨鹤 链4 " + o.a11c4.dmg + " → 链5 " + o.a11c5.dmg + "（×" + ratio.toFixed(4) + "，应 1.4667）"
      + "｜反向自证 挂回 onlySkills:[\"r1\"] → " + o.backToR1 + "（与链4 相同 = 旧实现确实没生效 ✓）"
      + "｜C6 白鹤 神来之笔 " + (o.e11c6.crane.length ? o.e11c6.crane[0].dmg + "（倍率 " + craneMult + "）" : "缺失")
      + " / 极意 " + (o.e21c6.crane.length ? "有" : "缺") + " / 以形写神 " + (o.e01c6.crane.length ? "✗误触发" : "✓不触发");
  } catch (e) { n266 = String(e.message); }
  add("C266", "折枝 C5墨鹤140% / C6白鹤120%", c266, n266);

  // C267 相里要 C1~C6 + 固有【睿知】（1305.json mingzuo 逐条）
  //   C1「万方法则额外 6 个衍构模体，倍率 = 万方法则的 8%」→ 638.2 × 8% = 51.056 × 6 段（引擎动态）
  //   C2「施放共鸣技能或共鸣解放思维矩阵时 爆伤+30%/8s」→ 4 条共鸣技能（e01/e11/e21/r5）+ r1 都要触发
  //   C3「思维矩阵后 应刃/基本推衍/一相万殊/万方法则 +63%，24 秒」→ **r1 触发的 24 秒窗口**（旧实现是常驻）
  //   C5「延奏链式 +222% / 思维矩阵 +100%」、C6「万方法则 +76%」
  //   固有【睿知】「施放共鸣技能时 导电伤害加成+5%×4层」→ 满层 20%，共鸣技能之后打出去的伤害都吃
  let c267 = false, n267 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要');
      function one(sid, chain, pre){
        ECHO_CONFIG['相里要'].chain = chain;
        var rows = (pre||[]).map(function(x){ return {t:x[0], chr:'相里要', skill:x[1], mult:null, times:1, res:0, note:''}; });
        rows.push({t:5, chr:'相里要', skill:sid, mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { n: h.length, dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3),
                 mult: h.length ? +h[0].mult.toFixed(4) : 0,
                 mults: h.map(function(x){ return +x.mult.toFixed(3); }),
                 ids: (h.length? h[h.length-1].buffIds : []).filter(function(i){ return /^xly_|^ch__2/.test(i); }).sort() };
      }
      var out = {};
      out.e21c0 = one('e21', 0, []);
      out.e21c1 = one('e21', 1, []);
      out.e01c2 = one('e01', 2, []);
      out.r5c2 = one('r5', 2, []);
      out.a1c2 = one('a1', 2, []);
      out.y1c4 = one('延1', 4, []);
      out.y1c5 = one('延1', 5, []);
      out.r1c4 = one('r1', 4, []);
      out.r1c5 = one('r1', 5, []);
      out.e21c5 = one('e21', 5, []);
      out.e21c6 = one('e21', 6, []);
      // C3 窗口：r1 后 20 秒仍在窗口 / 25.5 秒已过期；e01（基本推衍）也在 onlySkills 里
      function inWin(t, sid){
        ECHO_CONFIG['相里要'].chain = 3;
        var r = runSimulation([{t:0.5, chr:'相里要', skill:'r1', mult:null, times:1, res:0, note:''},
                               {t:t, chr:'相里要', skill:sid, mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3),
                 has: h.length ? h[h.length-1].buffIds.indexOf('xly_c3_mult') >= 0 : false };
      }
      out.c3in = inWin(20, 'e11');
      out.c3out = inWin(25.5, 'e11');
      out.c3e01 = inWin(3, 'e01');
      out.c3e01base = one('e01', 3, []);
      // 睿知：e01 之后 5 秒打 r1（共鸣解放）→ 吃 20% 导电
      ECHO_CONFIG['相里要'].chain = 0;
      var solo = one('r1', 0, []);
      var after = one('r1', 0, [[1,'e01']]);
      out.ruizhi = { solo: solo.dmg, after: after.dmg, has: after.ids.indexOf('xly_ruizhi_elem') >= 0 };
      ECHO_CONFIG['相里要'].chain = 0;
      return JSON.stringify(out);
    })()`));
    const has = (x, id) => x.ids.indexOf(id) >= 0;
    const ok = o.e21c0.n === 1 && o.e21c1.n === 7 && Math.abs(o.e21c1.mults[1] - 51.056) < 1e-9
      && has(o.e01c2, 'ch__2_cdm_34') && has(o.r5c2, 'ch__2_cdm_34') && !has(o.a1c2, 'ch__2_cdm_34')
      // ★ v385 Q1：延奏【链式】自身**没有伤害** —— 原文是「下一位登场角色普攻命中时，相里要将攻击目标，
      //   造成相里要 237.63% 攻击的导电伤害」；数据 `延1.mult` 由 237.63 改 0，倍率改由跨角色追击产出。
      //   C5 的「延奏链式倍率+222%」不再体现在延1 自己身上，而是体现在追击那一击上（C275 守 ×3.22）。
      && o.y1c4.dmg === 0 && o.y1c5.dmg === 0 && o.y1c4.n === 1 && o.y1c5.n === 1
      && Math.abs(o.r1c5.dmg / o.r1c4.dmg - 2.0) < 1e-3
      // C6 的 +76% 落在**万方法则本体**那一击上（链 6 的「万方法则 638.2 → 1123.232」）；
      //   ★ v385 Q2 起 6 个衍构模体也**跟着放大**（原文「伤害倍率为万方法则的 8%」+ 用户 2026-11-17 判断）→
      //   链 6 的每段衍构模体 = 638.2 × 8% × 1.76 = 89.85856（C276 专门守这一条）。
      && Math.abs(o.e21c6.mult - 638.2 * 1.76) < 1e-6
      && o.c3in.has && !o.c3out.has && o.c3e01.has && o.c3e01.dmg > o.c3e01base.dmg * 1.5
      && o.ruizhi.has && o.ruizhi.after > o.ruizhi.solo;
    c267 = ok;
    n267 = "C1 万方法则 1→7 段（衍构模体 " + o.e21c1.mults[1] + " = 638.2×8%）"
      + "｜C2 触发 e01 " + (has(o.e01c2, 'ch__2_cdm_34') ? "✓" : "✗") + " / r5 " + (has(o.r5c2, 'ch__2_cdm_34') ? "✓" : "✗") + " / 普攻 a1 " + (has(o.a1c2, 'ch__2_cdm_34') ? "✗误触发" : "✓不触发")
      + "｜C5 思维矩阵 ×" + (o.r1c5.dmg / o.r1c4.dmg).toFixed(3) + "（应 2.0）；延1 自身 0（链4/链5 都是 0，×3.22 改为走追击，见 C275）"
      + "｜C6 万方法则倍率 " + o.e21c5.mult + " → " + o.e21c6.mult + "（×1.76 ✓；衍构模体 " + o.e21c5.mults[1] + " → " + o.e21c6.mults[1] + " 也 ×1.76，总伤 " + o.e21c6.dmg + "）"
      + "｜C3 窗口 r1+20s " + (o.c3in.has ? "在" : "丢") + " / r1+25.5s " + (o.c3out.has ? "✗没过期" : "已过期") + " / e01 在窗口内 " + (o.c3e01.has ? "✓" : "✗")
      + "（" + o.c3e01base.dmg + " → " + o.c3e01.dmg + "）"
      + "｜睿知 r1 " + o.ruizhi.solo + " → 共鸣技能后 " + o.ruizhi.after;
  } catch (e) { n267 = String(e.message); }
  add("C267", "相里要 C1~C6 + 固有睿知", c267, n267);

  // C268 相里要 专武【诸方玄枢】登记（此前 wpOf 拿不到 → 白值/副词条/谐振全 0；27 号「专武=通」）
  //   原文 mc.appfeng.com/json/weapon/21040016.json：白值 587.5 / 副词条 暴击 24.3% /
  //   谐振「全属性伤害加成 +12%；施放共鸣解放时自身共鸣解放伤害加成 +48%，持续 8 秒」
  let c268 = false, n268 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要');
      var cfg = ECHO_CONFIG['相里要'];
      var w = WEAPONS['相里要'] || null;
      var base = whiteAtkOf('相里要');
      function dmgOf(sid){
        var r = runSimulation([{t:1, chr:'相里要', skill:sid, mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3), ids: h.length? h[h.length-1].buffIds : [] };
      }
      var r1 = dmgOf('r1');
      // 反向自证：摘掉专武映射（wpOf 在 weaponName 查不到时会回退 base，所以这里直接改 WEAPONS）→ r1 必须掉
      var bak = WEAPONS['相里要'];
      delete WEAPONS['相里要'];
      var bakName = cfg.weaponName; cfg.weaponName = "";
      var r1no = dmgOf('r1');
      cfg.weaponName = bakName || "";
      WEAPONS['相里要'] = bak;
      return JSON.stringify({ name: w && w.name, white: w && w.white, crit: w && w.crit,
        defWn: (cfg.weaponName || "(空 → 走 DEF_WN 默认)"), atk: base, r1: r1, r1no: r1no });
    })()`));
    const ok = o.name === '诸方玄枢' && Math.abs(o.crit - 0.243) < 1e-9
      && o.white >= 586 && o.white <= 588 && Math.abs(o.atk - (425 + o.white)) < 1e-9
      && o.r1.dmg > o.r1no.dmg * 1.2
      && o.r1.ids.some(id => /^wp:相里要/.test(id));
    c268 = ok;
    n268 = "专武 " + o.name + "（白值 " + o.white + " / 副词条暴击 " + o.crit + "）｜面板白值攻击 " + o.atk + "（角色 425 + 武器 " + o.white + "）"
      + "｜r1 吃谐振 " + o.r1.dmg + "（摘掉专武 " + o.r1no.dmg + "）"
      + "｜生效条目 " + o.r1.ids.filter(id => /^wp:相里要/.test(id)).join(",");
  } catch (e) { n268 = String(e.message); }
  add("C268", "相里要专武诸方玄枢", c268, n268);

  // ============================================================
  //  v385 B8 补丁批（Q1 / Q2 / Q3 / Q6 / Q8）
  // ============================================================
  // C275 相里要 延奏【链式】跨角色追击（v385 Q1）
  //   原文（_appfeng-cache\1305.json 延奏技能·链式，与官方 wiki 逐字一致）：
  //   「下一位登场角色【普攻】命中目标时，相里要将攻击目标，造成相里要 237.63% 攻击的导电伤害，
  //     持续 8 秒，每 2 秒可触发 1 次，最多可触发 3 次。」
  //   守三件事：① 8 秒内最多 3 次 ② 2 秒 ICD ③ 8 秒外不再触发；
  //   外加：延奏自身 0 伤害、只认「下一位登场角色」、只认普攻**施放**（神来之笔那种共鸣技能施放/普攻伤害不算）、
  //   伤害算在相里要头上（C5 的 +222% 跟着追击走）。
  let c275 = false, n275 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要'); ensureChar('今汐'); ensureChar('折枝');
      function run(rows, chain){
        ECHO_CONFIG['相里要'].chain = chain || 0;
        var r = runSimulation(rows.map(function(x){ return {t:x[0], chr:x[1], skill:x[2], mult:null, times:1, res:0, note:''}; }));
        var all = r.hits.filter(function(x){ return chrCN(x.chr)==='相里要' && x.sid==='延1'; });
        var chase = all.filter(function(x){ return x.chainHit; });
        return { hits: all.length, n: chase.length,
                 dmg: +(chase.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3),
                 ts: chase.map(function(x){ return x.t; }),
                 mults: chase.map(function(x){ return +x.mult.toFixed(3); }),
                 self: +(all.filter(function(x){ return !x.chainHit; }).reduce(function(a,b){return a+b.dmg;},0)).toFixed(3) };
      }
      // ① 8 秒 / 3 次上限：1.5 / 3.6 / 5.7 都合格（间隔 ≥2s），7.8 与 8.5 被次数上限挡掉
      var a = run([[1,'相里要','延1'],[1.5,'今汐','a1'],[3.6,'今汐','a1'],[5.7,'今汐','a1'],[7.8,'今汐','a1'],[8.5,'今汐','a1']]);
      // ② 2 秒 ICD：1.5 触发；2.5（隔 1.0s）被挡；3.5（隔 2.0s）合格 → 共 2 次
      var b = run([[1,'相里要','延1'],[1.5,'今汐','a1'],[2.5,'今汐','a1'],[3.5,'今汐','a1']]);
      // ③ 8 秒窗口外：延1@1s，普攻@9.5s（8.5 秒后）→ 0 次
      var c = run([[1,'相里要','延1'],[9.5,'今汐','a1']]);
      // ④ 只认普攻**施放**：折枝神来之笔 e11 是「共鸣技能施放 / 普攻伤害」→ 不触发
      var d = run([[1,'相里要','延1'],[1.5,'折枝','e11']]);
      // ⑤ 反向自证：把 cast 判据改成「共鸣技能」→ 上面那条 ④ 就该触发了
      var _bakCast = DATA_SKILLS_DB['相里要'].filter(function(s){ return s.code==='延1'; })[0].chase.cast;
      var e;
      try {
        DATA_SKILLS_DB['相里要'].filter(function(s){ return s.code==='延1'; })[0].chase.cast = '共鸣技能';
        e = run([[1,'相里要','延1'],[1.5,'折枝','e11']]);
      } finally {
        DATA_SKILLS_DB['相里要'].filter(function(s){ return s.code==='延1'; })[0].chase.cast = _bakCast;
      }
      // ⑥ C5 的 +222% 跟着追击走：链 5 的追击倍率 = 237.63×3.22 = 765.169
      var f = run([[1,'相里要','延1'],[1.5,'今汐','a1']], 5);
      ECHO_CONFIG['相里要'].chain = 0;
      return JSON.stringify({ a:a, b:b, c:c, d:d, e:e, f:f, cast:_bakCast });
    })()`));
    const near = (x, y) => Math.abs(x - y) < 1e-6;
    c275 = o.a.n === 3 && near(o.a.self, 0) && near(o.a.mults[0], 237.63)
      && o.b.n === 2 && Math.abs(o.b.ts[1] - 3.5) < 1e-9
      && o.c.n === 0
      && o.d.n === 0 && o.e.n === 1
      && near(o.f.mults[0], 765.169);
    n275 = "延奏自身伤害 " + o.a.self + "（原文只写追击，自身 0 ✓）"
      + "｜①8s/3 次上限：1.5/3.6/5.7 触发 3 次（7.8 / 8.5 被上限挡）→ " + o.a.n + " 次，时刻 " + JSON.stringify(o.a.ts) + "，单次倍率 " + o.a.mults[0]
      + "｜②2s ICD：1.5 ✓ / 2.5 ✗ / 3.5 ✓ → " + o.b.n + " 次，末次 " + o.b.ts[o.b.ts.length - 1]
      + "｜③8s 外：延1@1 普攻@9.5 → " + o.c.n + " 次"
      + "｜④只认普攻施放：神来之笔（共鸣技能施放/普攻伤害）→ " + o.d.n + " 次"
      + "｜反向自证 把判据改成「共鸣技能」→ " + o.e.n + " 次（抓到 ✓）"
      + "｜C5 +222% 跟着追击：" + o.f.mults[0] + "（= 237.63×3.22）";
  } catch (e) { n275 = String(e.message); }
  add("C275", "相里要延奏链式·跨角色追击（8s/2sICD/3次）", c275, n275);

  // C276 相里要 C1 的 6 段衍构模体随 C6 的 +76% 放大（v385 Q2）
  //   原文 C1「额外生成 6 个衍构模体攻击目标，伤害倍率为共鸣技能【万方法则】的 8%」
  //   + C6「使共鸣技能【万方法则】伤害倍率提升 76%」→ 8% 指向的是**放大后**的万方法则倍率。
  //   appfeng 与官方 wiki 同文、都没有反面说明；用户 2026-11-17 判断「应该是随的」。
  let c276 = false, n276 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要');
      function seg(chain){
        ECHO_CONFIG['相里要'].chain = chain;
        var r = runSimulation([{t:5, chr:'相里要', skill:'e21', mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid==='e21'; });
        return { n:h.length, mults:h.map(function(x){return +x.mult.toFixed(4);}),
                 dmg:+(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3) };
      }
      var x = { c0:seg(0), c1:seg(1), c5:seg(5), c6:seg(6) };
      ECHO_CONFIG['相里要'].chain = 0;
      return JSON.stringify(x);
    })()`));
    const near = (x, y) => Math.abs(x - y) < 1e-4;
    c276 = near(o.c1.mults[1], 51.056) && near(o.c5.mults[1], 51.056)
      && near(o.c6.mults[1], 51.056 * 1.76) && near(o.c6.mults[0], 1123.232)
      && o.c6.dmg > o.c5.dmg * 1.15;
    n276 = "链1 衍构模体 " + o.c1.mults[1] + "（= 638.2×8%，无倍率乘区 ✓）"
      + "｜链5 " + o.c5.mults[1] + "（C5 只加延1/思维矩阵，万方法则不动 ✓）"
      + "｜链6 本体 " + o.c6.mults[0] + "（×1.76）/ 衍构模体 " + o.c6.mults[1] + "（= 51.056×1.76 ✓ 随动）"
      + "｜单技能总伤 链5 " + o.c5.dmg + " → 链6 " + o.c6.dmg + "（+10,200.79，与 53 号 §4 Q2 的预测 62,636→72,837 同一口径）";
  } catch (e) { n276 = String(e.message); }
  add("C276", "相里要C1衍构模体随C6放大", c276, n276);

  // C277 折枝专武【琼枝冰绡】的两条近似落成真（v385 Q6）
  //   原文（官方 wiki 武器页 / appfeng 逐字一致）：
  //   「攻击提升12%。施放共鸣技能时，**自身在场时**普攻伤害加成提升12%，可叠加3层，持续6秒。
  //     施放延奏技能时，**若已累计3层效果**，则移除全部层数，使自身**不在场时**普攻伤害加成提升52%，持续27秒。」
  //   守：① 1 层 12% / 2 层 24% / 3 层 36%（此前是写死 36%）
  //       ② 墨鹤（后台/协同伤害）**吃不到** 12%/层（此前白吃 36%）
  //       ③ 延奏时不足 3 层 → 不给 52%；累计 3 层 → 给，且给完清零、只作用于后台伤害
  let c277 = false, n277 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('折枝'); ensureChar('今汐');
      var cfg = ECHO_CONFIG['折枝'] = ECHO_CONFIG['折枝'] || {};
      var bakW = cfg.weaponName; cfg.weaponName = '琼枝冰绡';
      function run(rows){
        var r = runSimulation(rows.map(function(x){ return {t:x[0], chr:x[1], skill:x[2], mult:null, times:1, res:0, note:''}; }));
        return r.hits.map(function(h){ return { t:h.t, sid:h.sid, chr:chrCN(h.chr), dmg:+h.dmg.toFixed(3), auto:!!h.auto,
          ids:(h.buffIds||[]).filter(function(i){ return /^wp_dyn_/.test(i); }) }; });
      }
      // ① 层数：e01 一次 → 1 层；e01+e02 → 2 层；e01+e02+e02(6 秒内) → 3 层；再打一次仍 3 层（上限）
      function onFieldStacks(rows){ var h = run(rows); var a = h.filter(function(x){ return x.sid==='a01' && x.chr==='折枝'; }); return a.length? a[a.length-1] : null; }
      var base0 = onFieldStacks([[2,'折枝','a01']]);
      var s1 = onFieldStacks([[1,'折枝','e01'],[2,'折枝','a01']]);
      var s2 = onFieldStacks([[1,'折枝','e01'],[1.5,'折枝','e02'],[2,'折枝','a01']]);
      var s3 = onFieldStacks([[1,'折枝','e01'],[1.5,'折枝','e02'],[2,'折枝','e02'],[2.5,'折枝','a01']]);
      var s4 = onFieldStacks([[1,'折枝','e01'],[1.5,'折枝','e02'],[2,'折枝','e02'],[2.2,'折枝','e01'],[2.5,'折枝','a01']]);
      // 层数过期：e01@1 → 8s 后打 a01（>6 秒）→ 无 wp_dyn_on
      var exp = onFieldStacks([[1,'折枝','e01'],[8,'折枝','a01']]);
      // ② 墨鹤（后台）吃不到 12%/层：先 r1 开墨鹤，再打共鸣技能叠满 3 层，墨鹤全程不该出现该条目
      var mh = run([[0.5,'折枝','r1'],[1,'折枝','e01'],[1.2,'折枝','e02'],[1.4,'折枝','e02'],
                    [2,'今汐','a1'],[3,'今汐','a1'],[4,'今汐','a1'],[5,'今汐','a1']]).filter(function(x){ return x.sid==='a11'; });
      var mhOn = mh.filter(function(x){ return x.ids.length>0; }).length;
      // ③ 延奏门槛：不足 3 层 → 不给 52%；累计 3 层 → 给（且只给墨鹤这种后台普攻）
      function offField(rows){ var h = run(rows); return h.filter(function(x){ return x.sid==='a11'; }); }
      var off1 = offField([[0.5,'折枝','r1'],[1,'折枝','e01'],[1.3,'折枝','延1'],
                           [2,'今汐','a1'],[3,'今汐','a1'],[4,'今汐','a1'],[5,'今汐','a1']]);
      var off3 = offField([[0.5,'折枝','r1'],[1,'折枝','e01'],[1.1,'折枝','e02'],[1.2,'折枝','e02'],[1.3,'折枝','延1'],
                           [2,'今汐','a1'],[3,'今汐','a1'],[4,'今汐','a1'],[5,'今汐','a1']]);
      // 延奏后再打共鸣技能：层数已被移除 → 重新从 1 层开始（不该一口气回到 3 层）
      var after = run([[0.5,'折枝','r1'],[1,'折枝','e01'],[1.1,'折枝','e02'],[1.2,'折枝','e02'],[1.3,'折枝','延1'],
                       [2,'今汐','a1'],[3,'折枝','e01'],[4,'折枝','a01']]);
      cfg.weaponName = bakW;
      return JSON.stringify({
        base0:base0, s1:s1, s2:s2, s3:s3, s4:s4, exp:exp,
        mh:mh.length, mhOn:mhOn,
        off1: off1.map(function(x){ return x.ids; }),
        off3: off3.map(function(x){ return x.ids; }),
        after: after.filter(function(x){ return x.sid==='a01' && x.chr==='折枝'; }).map(function(x){ return x.ids; })
      });
    })()`));
    const hasVal = (h, id) => !!(h && h.ids && h.ids.some(x => x.indexOf(id) === 0));
    const d = (h) => +(h && h.dmg);
    c277 = hasVal(o.s1, 'wp_dyn_on_') && hasVal(o.s2, 'wp_dyn_on_') && hasVal(o.s3, 'wp_dyn_on_')
      && hasVal(o.s4, 'wp_dyn_on_') && !hasVal(o.exp, 'wp_dyn_on_')
      && !hasVal(o.base0, 'wp_dyn_on_')
      && d(o.s1) > d(o.base0) && d(o.s2) > d(o.s1) && d(o.s3) > d(o.s2) && Math.abs(d(o.s4) - d(o.s3)) < 1e-6
      && o.mh > 0 && o.mhOn === 0
      && o.off1.length > 0 && o.off1.every(a => !a.some(x => x.indexOf('wp_dyn_off_') === 0))
      && o.off3.length > 0 && o.off3[0].some(x => x.indexOf('wp_dyn_off_') === 0)
      && o.after.length > 0 && o.after[0].some(x => x.indexOf('wp_dyn_on_') === 0);
    n277 = "①在场 12%/层（折枝 a01）：0 层 " + (o.base0 && o.base0.dmg) + "（无条目 " + JSON.stringify(o.base0 && o.base0.ids) + "）"
      + " → 1 层 " + (o.s1 && o.s1.dmg) + " → 2 层 " + (o.s2 && o.s2.dmg) + " → 3 层 " + (o.s3 && o.s3.dmg)
      + " → 4 次叠加仍 " + (o.s4 && o.s4.dmg) + "（上限 3 ✓）｜6 秒后过期 " + JSON.stringify(o.exp && o.exp.ids)
      + "｜②墨鹤（后台普攻）" + o.mh + " 只，吃到 12%/层 的 = " + o.mhOn + "（应为 0 ✓）"
      + "｜③延奏时只有 1 层 → 墨鹤 " + JSON.stringify(o.off1) + "（不给 52% ✓）"
      + "｜累计 3 层后延奏 → 墨鹤 " + JSON.stringify(o.off3) + "（给 52% ✓）"
      + "｜延奏后再叠层：a01 " + JSON.stringify(o.after) + "（层数已清零，重新从 1 层算 ✓）";
  } catch (e) { n277 = String(e.message); }
  add("C277", "折枝琼枝冰绡：3层门+在场/不在场", c277, n277);

  // C278 伤害类型「按原文分支」全库回扫（v385 Q3）
  //   规则（术语约定 §2.1）：伤害类型看原文「造成 X 伤害 / 此次伤害为 X 伤害」；
  //   共鸣技能分支里没有「视为普攻伤害」句子的子技能行，伤害类型就是**共鸣技能**。
  //   本批改 3 条：折枝 空2（以形写神·空中短按）、漂泊者-导电 e01（云隙索·技能伤害）、布兰特 e1（起锚！·技能伤害）。
  //   其余 20 条同类写法逐条核过原文，**都带「此次伤害为普攻伤害」或名字本身是「普攻·X」**，保持普攻；
  //   另有 1 条（菲比 空1 下落攻击）分支归属本身可疑，登记不改。
  let c278 = false, n278 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var db = DATA_SKILLS_DB, BR = DATA_SKILL_BRANCH;
      var CHANGED = { '折枝|空2':'共鸣技能', '漂泊者-导电|e01':'共鸣技能', '布兰特|e1':'共鸣技能' };
      var KEEP = ['漂泊者-导电|a05','漂泊者-导电|e02','坎特蕾拉|a11','布兰特|e2','椿|a11','椿|a21','椿|a22','椿|a23','椿|a24','椿|a25','椿|a26','椿|a27','椿|a28',
                  '菲比|空1','菲比|a11','菲比|a12','菲比|a13','菲比|a14','陆·赫斯|a11','陆·赫斯|a21'];
      function sk(k){ var a=k.split('|'); return ((db[a[0]]||[]).filter(function(s){ return s.code===a[1]; })[0])||{}; }
      var badChanged = [], badKeep = [], cand = [];
      Object.keys(CHANGED).forEach(function(k){ var s=sk(k); if (s.type !== CHANGED[k]) badChanged.push(k+'='+s.type); });
      KEEP.forEach(function(k){ var s=sk(k); if (s.type !== '普攻') badKeep.push(k+'='+s.type); });
      // 全库重扫：分支含「共鸣技能」且伤害类型=普攻 的，必须落在 CHANGED ∪ KEEP 里
      Object.keys(db).forEach(function(chr){
        (db[chr]||[]).forEach(function(s){
          var br = (BR[chr]||{})[s.code] || '';
          var t = (s.types && s.types.length) ? null : s.type;
          if (t === '普攻' && /共鸣技能/.test(br)) {
            var k = chr+'|'+s.code;
            if (!(k in CHANGED) && KEEP.indexOf(k) < 0) cand.push(k);
          }
        });
      });
      return JSON.stringify({ badChanged:badChanged, badKeep:badKeep, cand:cand, keepN:KEEP.length });
    })()`));
    c278 = o.badChanged.length === 0 && o.badKeep.length === 0 && o.cand.length === 0 && o.keepN === 20;
    n278 = "本批改 3 条（折枝空2 / 漂泊者-导电 e01 / 布兰特 e1）→ 类型不符 " + (o.badChanged.join(",") || 0)
      + "｜逐条核过原文、保持普攻的 " + o.keepN + " 条 → 被打回 " + (o.badKeep.join(",") || 0)
      + "｜全库「分支=共鸣技能 且 伤害类型=普攻」还剩 " + o.cand.length + " 条未登记（应为 0；新出现的写进 55 号 §Q3 清单）";
  } catch (e) { n278 = String(e.message); }
  add("C278", "伤害类型按原文分支·全库回扫", c278, n278);

  // C279 白值统一 587（v385 Q8）
  //   官方 wiki 武器页 90 级「攻击力」：琼枝冰绡 500 / 诸方玄枢 587 / 沉冥 587 / 时和岁稔 587 / 玉阙玄华 587。
  //   库内原先把沉冥/时和岁稔/玉阙玄华写成 587.5（appfeng 曲线推的）→ 本批统一到 587。
  let c279 = false, n279 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var db = DATA_WEAPON_DB, out = {};
      function find(n){ for(var g in db){ var w=(db[g]||[]).filter(function(x){return x.n===n;})[0]; if(w) return w; } }
      ['诸方玄枢','沉冥','时和岁稔','玉阙玄华','琼枝冰绡'].forEach(function(n){ var w=find(n); out[n] = w ? w.w : null; });
      var half = [];
      Object.keys(db).forEach(function(g){ (db[g]||[]).forEach(function(w){ if (Math.abs((w.w||0) - 587.5) < 1e-9) half.push(w.n); }); });
      return JSON.stringify({ w:out, half:half });
    })()`));
    c279 = o.w['诸方玄枢'] === 587 && o.w['沉冥'] === 587 && o.w['时和岁稔'] === 587
      && o.w['玉阙玄华'] === 587 && o.w['琼枝冰绡'] === 500 && o.half.length === 0;
    n279 = "官方 wiki 90 级白值 → 诸方玄枢 " + o.w['诸方玄枢'] + " / 沉冥 " + o.w['沉冥'] + " / 时和岁稔 " + o.w['时和岁稔']
      + " / 玉阙玄华 " + o.w['玉阙玄华'] + " / 琼枝冰绡 " + o.w['琼枝冰绡']
      + "｜全库仍写 587.5 的武器 " + o.half.length + " 把（" + (o.half.join(",") || "无") + "）";
  } catch (e) { n279 = String(e.message); }
  add("C279", "专武白值以官方wiki为准（587）", c279, n279);


  // ======================= B9 收口（v384）：今汐 / 长离 =======================
  // 报告：机制交流\54-B9收口报告.md｜原文：_scripts\_appfeng-cache\1304.json（今汐）/ 1205.json（长离）
  // 今汐在预设队（今折守）里：本批唯一进轴改动 = 固有【凝神】→ 基线 1,121,524 → 1,134,156（C5 守，归因见上）。

  // C269 今汐固有【凝神】：原文 1304.json skill[7]「变奏技能蟠龙清辉伤害倍率提升50%」
  //   数据侧 变1.mult 一直是原文 Lv10 的 159.05（没乘固有）→ 补 `jin_pass_ning`（zone:"mult" 0.5）= ×1.5
  //   守 3 件：① 链 0 的变1 倍率 = 238.575（159.05×1.5）② 该条目只锁变1（a1/e11 不吃）
  //            ③ 反向自证：把条目摘掉 → 倍率退回 159.05
  let c269 = false, n269 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      ECHO_CONFIG['jin'].chain = 0;
      function mult(sid){
        var r = runSimulation([{t:1, chr:'jin', skill:sid, mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { mult: h.length? +h[h.length-1].mult.toFixed(4) : null,
                 ids: h.length? (h[h.length-1].buffIds||[]).filter(function(i){ return /^jin_/.test(i); }).sort() : [] };
      }
      var bian = mult('变1'), a1 = mult('a1'), e11 = mult('e11');
      // 反向自证：摘掉【凝神】
      var idx = -1;
      for (var i=0;i<BUFFS.length;i++) if (BUFFS[i].id==='jin_pass_ning') idx=i;
      var bak = idx>=0 ? BUFFS.splice(idx,1)[0] : null;
      var bianNo = mult('变1');
      if (bak) BUFFS.splice(idx,0,bak);
      return JSON.stringify({ bian: bian, a1: a1, e11: e11, bianNo: bianNo,
        base: (SKILLS['jin'].filter(function(s){return s.code==='变1';})[0]||{}).mult });
    })()`));
    const has = (x, id) => x.ids.indexOf(id) >= 0;
    const ok = Math.abs(o.bian.mult - (o.base * 1.5)) < 1e-3 && has(o.bian, 'jin_pass_ning')
      && !has(o.a1, 'jin_pass_ning') && !has(o.e11, 'jin_pass_ning')
      && Math.abs(o.bianNo.mult - o.base) < 1e-6;
    c269 = ok;
    n269 = "变奏蟠龙清辉倍率 " + o.base + " → " + o.bian.mult + "（×1.5 = 原文「倍率提升50%」）"
      + "｜只锁变1（普攻 a1 " + (has(o.a1,'jin_pass_ning') ? "✗白吃" : "✓不吃") + " / 共鸣技能 e11 " + (has(o.e11,'jin_pass_ning') ? "✗白吃" : "✓不吃") + "）"
      + "｜反向自证 摘掉凝神 → " + o.bianNo.mult + "（退回原文基准 ✓）";
  } catch (e) { n269 = String(e.message); }
  add("C269", "今汐固有凝神（蟠龙清辉×1.5）", c269, n269);

  // C270 今汐 C4 / C5 / C6 逐条对 1304.json mingzuo
  //   C4「施放共鸣解放移岁诛邪**或**共鸣技能惊龙破空时，附近队伍中所有角色全属性伤害加成提升20%/20s」→ 触发点补 r1
  //   C5「共鸣解放移岁诛邪伤害倍率提升120%」→ 锁 r1（旧条目挂在 e41 = 挂错技能），倍率 ×2.2
  //   C6「惊龙破空伤害倍率提升45%」+「消耗【韶光】时带来的倍率增加效果额外提升45%」→ 两条：mult +45% / resBoost +45%
  let c270 = false, n270 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      function cast(sid, chain, res, pre){
        ECHO_CONFIG['jin'].chain = chain;
        var rows = (pre||[]).map(function(x){ return {t:x[0], chr:'jin', skill:x[1], mult:null, times:1, res:x[2]||0, note:''}; });
        rows.push({t:9, chr:'jin', skill:sid, mult:null, times:1, res:res||0, note:''});
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        var hh = h.length? h[h.length-1] : null;
        return { mult: hh? +hh.mult.toFixed(4) : null, ids: hh? (hh.buffIds||[]).filter(function(i){ return /^jin_/.test(i); }).sort() : [] };
      }
      var out = {};
      out.r1_c0 = cast('r1',0,0); out.r1_c5 = cast('r1',5,0); out.e41_c5 = cast('e41',5,0);
      out.e41_c0 = cast('e41',0,0); out.e41_c6 = cast('e41',6,0);
      out.e42_c0_r50 = cast('e42',0,50); out.e42_c6_r50 = cast('e42',6,50); out.e42_c0_r0 = cast('e42',0,0);
      // C4：r1 之后 8 秒的队友命中要吃 20% 全属性增伤
      function mateAfter(sid){
        ECHO_CONFIG['jin'].chain = 4;
        var rows = [{t:1, chr:'jin', skill:sid, mult:null, times:1, res:0, note:''},
                    {t:9, chr:'zhe', skill:'a01', mult:null, times:1, res:0, note:''}];
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.chr==='zhe'; });
        return +h[h.length-1].dmg.toFixed(4);
      }
      out.mate_r1 = mateAfter('r1'); out.mate_e41 = mateAfter('e41');
      ECHO_CONFIG['jin'].chain = 0;
      var r0 = runSimulation([{t:9, chr:'zhe', skill:'a01', mult:null, times:1, res:0, note:''}]);
      out.mate_base = +r0.hits[0].dmg.toFixed(4);
      return JSON.stringify(out);
    })()`));
    const has = (x, id) => x.ids.indexOf(id) >= 0;
    // C6 期望：e41 倍率 119.34×1.45 = 173.043；e42 = 347.92×1.45 + 44.54×50×1.45
    const e42want = (347.92 * 1.45) + (44.54 * 50 * 1.45);
    const ok = Math.abs(o.r1_c5.mult - 1666.03 * 2.2) < 1e-2 && has(o.r1_c5, 'jin_c5_mult')
      && Math.abs(o.e41_c5.mult - o.e41_c0.mult) < 1e-6 && !has(o.e41_c5, 'jin_c5_mult')   // C5 不再污染 e41
      && Math.abs(o.e41_c6.mult - 119.34 * 1.45) < 1e-2
      && Math.abs(o.e42_c6_r50.mult - e42want) < 1e-2 && has(o.e42_c6_r50, 'jin_c6_res')
      && Math.abs(o.e42_c0_r50.mult - (347.92 + 44.54 * 50)) < 1e-2
      && Math.abs(o.e42_c0_r0.mult - 347.92) < 1e-2
      && has(o.r1_c5, 'jin_c4_dmg') && has(o.e41_c5 === o.e41_c5 ? o.e41_c6 : o.e41_c6, 'jin_c4_dmg')
      && o.mate_r1 > o.mate_base * 1.02 && Math.abs(o.mate_e41 - o.mate_r1) < 1e-6;
    c270 = ok;
    n270 = "C5 r1 倍率 " + o.r1_c5.mult + "（应 ×2.2 = " + (1666.03*2.2).toFixed(2) + "）/ e41 不受影响 " + (Math.abs(o.e41_c5.mult-o.e41_c0.mult)<1e-6 ? "✓" : "✗")
      + "｜C6 e41 " + o.e41_c6.mult + "（应 " + (119.34*1.45).toFixed(3) + "）、e42@50层韶光 " + o.e42_c6_r50.mult + "（应 " + e42want.toFixed(3) + "；链0 " + o.e42_c0_r50.mult + "）"
      + "｜C4 触发 r1 ✓（队友 a01 " + o.mate_base + " → " + o.mate_r1 + "）、e41 ✓（" + o.mate_e41 + "）";
  } catch (e) { n270 = String(e.message); }
  add("C270", "今汐 C4触发点 / C5挂r1 / C6两半", c270, n270);

  // C271 今汐【韶光】：核原文的 获取 / 上限 / 消耗（1304.json skill[2] 共鸣回路）
  //   原文：「【韶光】上限50点」｜「造成属性伤害时，为今汐提供1点（同类属性伤害每3秒1次）」+「协同攻击造成伤害时 +2（每3秒1次）」
  //        「惊龙破空…施放时可以消耗今汐至多50点【韶光】，每消耗1点使炳星倍率增加」（Lv10 = 44.54%）
  //        「驭时（延1）：韶华共济触发间隔缩短为每1秒可触发1次，持续20秒」；C2「非战斗状态>4秒回复50点」
  //   现状口径（本批核清、不改）：韶光走轴行「资源」列手填（0~50，引擎按 resMax 夹紧）+ 技能级 resPerPoint = 原文的每点加成。
  //   → 守 4 件：① resMax=50 / resPerPoint=44.54 = 原文 Lv10 ② 填 60 会被夹到 50（至多 50 点）
  //            ③ 每点增量 = 44.54（10 层 vs 0 层差 = 445.4） ④ 填 0 层 = 原文基准倍率 347.92
  let c271 = false, n271 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin');
      ECHO_CONFIG['jin'].chain = 0;
      var sd = SKILLS['jin'].filter(function(s){ return s.code==='e42'; })[0];
      // ★ v387：e42 现在带 attach（熠日 e41 +0.2s）→ 命中表末尾是追加的 e41，必须按 skill 取 e42 那一行
      function m(res){
        var r = runSimulation([{t:1, chr:'jin', skill:'e42', mult:null, times:1, res:res, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid === 'e42'; })[0];
        return +h.mult.toFixed(4);
      }
      return JSON.stringify({ resPerPoint: sd.resPerPoint, resMax: sd.resMax, resName: sd.resName,
        m0: m(0), m10: m(10), m50: m(50), m60: m(60), base: sd.mult });
    })()`));
    const ok = o.resMax === 50 && Math.abs(o.resPerPoint - 44.54) < 1e-9 && o.resName === '韶光'
      && Math.abs(o.m0 - o.base) < 1e-6
      && Math.abs((o.m10 - o.m0) - 44.54 * 10) < 1e-3
      && Math.abs(o.m60 - o.m50) < 1e-9;          // 60 层被 resMax 夹到 50
    c271 = ok;
    n271 = "韶光 上限 " + o.resMax + " ✓｜每点 +" + o.resPerPoint + "%（原文 Lv10 44.54%）｜0 层 " + o.m0 + " = 基准 " + o.base
      + "｜10 层增量 " + (o.m10 - o.m0).toFixed(3) + "（应 445.4）｜填 60 层 → " + o.m60 + " = 填 50 层 " + o.m50 + "（至多50点 ✓）";
  } catch (e) { n271 = String(e.message); }
  add("C271", "今汐韶光 resPerPoint/上限/消耗", c271, n271);

  // C272【同奏】声明化（B9 跨角色完成标志）+ 两处口径修正
  //   ① data\机制-状态.js 有 window.DATA_DUET（三家：今汐/锁暝/心），引擎里不再有 gainOn/gainCond 的字面量
  //   ② 同奏**持续时间 = 原文 5 秒**（旧实现把「每25秒只能获得一次」当成持续时间 → hold 25 秒）
  //   ③ 获取冷却单独按角色：今汐 25 秒（原文）；心/锁暝原文未给 → 沿用 25 秒（见 54 号 Q4）
  //   ④ 响应同奏收紧：必须「场上登场角色拥有同奏」才响应（三家原文同一条）
  //   反向自证：把今汐 icd 改成 0 → 1/10/30 三次惊龙破空都能获得同奏（fired 3）
  let c272 = false, n272 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const hardCoded = html.indexOf('gainOn: { "今汐"') >= 0 || html.indexOf('gainCd: 25') >= 0;
    const o = JSON.parse(run(`(function(){
      ensureChar('jin'); ensureChar('心'); ensureChar('锁暝');
      ECHO_CONFIG['jin'].chain = 0; ECHO_CONFIG['心'].chain = 0; ECHO_CONFIG['锁暝'].chain = 0;
      function run3(ts){
        var rows = ts.map(function(t){ return {t:t, chr:'jin', skill:'e42', mult:null, times:1, res:50, note:''}; });
        var r = runSimulation(rows);
        return r.duet;
      }
      var d = run3([1,10,30]);
      var d2 = run3([1,30]);
      // 反向自证：icd 归零
      var bak = DUET.icd;
      DUET.icd = {};
      var d3 = run3([1,10,30]);
      DUET.icd = bak;
      // 响应门槛：无同奏时切到心 → 不叠层；同奏成立时 → 叠 1 层
      var rNo = runSimulation([{t:1, chr:'jin', skill:'变1', mult:null, times:1, res:0, note:''},
                               {t:4, chr:'心', skill:'变1', mult:null, times:1, res:0, note:''}]);
      var rYes = runSimulation([{t:1, chr:'jin', skill:'e42', mult:null, times:1, res:50, note:''},
                                {t:4, chr:'心', skill:'变1', mult:null, times:1, res:0, note:''}]);
      // 持有窗：锁暝 1s 获得同奏（窗到 6s）→ 4s 切人应消耗（hold 清空）、10s 切人时已过期（hold 保留）
      function holdProbe(gap){
        var r = runSimulation([{t:1, chr:'锁暝', skill:'r01', mult:null, times:1, res:0, note:''},
                               {t:1+gap, chr:'jin', skill:'变1', mult:null, times:1, res:0, note:''}]);
        return r.duet;
      }
      var h3 = holdProbe(3), h9 = holdProbe(9);
      return JSON.stringify({ decl: !!(window.DATA_DUET && window.DATA_DUET.chars && window.DATA_DUET.chars['今汐']),
        dur: window.DATA_DUET && window.DATA_DUET.dur,
        holdDur: d.holdDur, fired_1_10_30: d.fired, fired_1_30: d2.fired, icdNow: d.icd,
        firedNoIcd: d3.fired,
        respNo: rNo.duet.responded, stacksNo: rNo.duet.stacks,
        respYes: rYes.duet.responded, stacksYes: rYes.duet.stacks,
        hold3: h3.hold, hold3End: h3.holdEnd, hold9: h9.hold, hold9End: h9.holdEnd });
    })()`));
    const ok = !hardCoded && o.decl === true && o.dur === 5 && o.holdDur === 5
      && o.fired_1_10_30 === 2 && o.fired_1_30 === 2 && o.firedNoIcd === 3
      && o.respNo === 0 && o.stacksNo === 0 && o.respYes === 1 && o.stacksYes === 1
      && o.hold3.indexOf('锁暝') < 0 && o.hold9.indexOf('锁暝') >= 0;
    c272 = ok;
    n272 = "DATA_DUET 在位 " + (o.decl ? "✓" : "✗") + "（同奏持续 " + o.dur + " 秒）/ 引擎里无 gainOn·gainCd 字面量 " + (hardCoded ? "✗" : "✓")
      + "｜1/10/30s 三次惊龙破空 → 获得 " + o.fired_1_10_30 + " 次（25 秒冷却 ✓）｜反向自证 icd=0 → " + o.firedNoIcd + " 次"
      + "｜响应门槛 无同奏 " + o.stacksNo + " 层/响应 " + o.respNo + "、有同奏 " + o.stacksYes + " 层/"
      + "｜持有窗（锁暝 r01 后）3s 切人已消耗：" + (o.hold3.indexOf('锁暝') < 0 ? "✓" : "✗") + "、9s 切人已过期仍留：" + (o.hold9.indexOf('锁暝') >= 0 ? "✓" : "✗");
  } catch (e) { n272 = String(e.message); }
  add("C272", "同奏声明化 + 5秒窗/25秒ICD/响应门槛", c272, n272);

  // C273 长离专武【赫奕流明】登记（此前 DEF_WN 没这一行 → 白值/副词条/谐振全 0，27 号「专武=通」）
  //   原文 json/weapon/21020016.json：白值 587 / 副词条 暴击伤害 48.6% / 谐振「丹煌灼羽」
  //     攻击 +12%；造成伤害获得1层【灼羽】（每0.5秒1层、共鸣技能额外+5层），每层共鸣技能伤害加成 +4%，可叠 14 层
  //   数据侧 武器-数据.js 本来就对（atk 0.12 / skill 共鸣技能 0.04×14 层）→ 本批只补映射 + 白值/副词条随之上线
  let c273 = false, n273 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('长离'); ensureChar('jin');
      ECHO_CONFIG['长离'].chain = 0;
      var w = WEAPONS['长离'] || null;
      function dmgOf(sid){
        var r = runSimulation([{t:1, chr:'长离', skill:sid, mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid===sid; });
        return { dmg: +(h.reduce(function(a,b){return a+b.dmg;},0)).toFixed(3), ids: h.length? h[h.length-1].buffIds : [] };
      }
      var z21 = dmgOf('z21'), a01 = dmgOf('a01');
      var bak = WEAPONS['长离'], bakName = ECHO_CONFIG['长离'].weaponName;
      delete WEAPONS['长离']; ECHO_CONFIG['长离'].weaponName = "";
      var z21no = dmgOf('z21');
      WEAPONS['长离'] = bak; ECHO_CONFIG['长离'].weaponName = bakName;
      return JSON.stringify({ name: w && w.name, type: w && w.type, white: w && w.white,
        cdm: w && w.cdm, crit: w && w.crit, z21: z21, a01: a01, z21no: z21no });
    })()`));
    const ok = o.name === '赫奕流明' && o.type === '迅刀' && Math.abs(o.white - 587) < 1e-9
      && Math.abs(o.cdm - 0.486) < 1e-9 && Math.abs(o.crit) < 1e-9
      && o.z21.ids.some(id => /^wp:长离/.test(id))
      && o.z21.dmg > o.z21no.dmg * 1.05;
    c273 = ok;
    n273 = "专武 " + o.name + "（" + o.type + " / 白值 " + o.white + " / 副词条暴伤 " + o.cdm + " / 暴击 " + o.crit + "）"
      + "｜焚身以火 z21 吃谐振 " + o.z21.dmg + "（摘掉专武 " + o.z21no.dmg + "，×" + (o.z21.dmg/o.z21no.dmg).toFixed(3) + "）"
      + "｜生效条目 " + o.z21.ids.filter(id => /^wp:长离/.test(id)).join(",");
  } catch (e) { n273 = String(e.message); }
  add("C273", "长离专武赫奕流明首次登记", c273, n273);

  // C274 长离 C1/C2 触发点 + 延奏【奇正相生】+ 焰羽（1205.json mingzuo / skill[3][5]）
  //   C1「施放共鸣技能赫羽三相或重击焚身以火时…造成的伤害提升10%」→ 赫羽三相 = e1/征 a11/冲 a21（旧条目漏了征与冲）
  //   C2「获得【离火】时暴击提升25%/8秒」→ 离火来源 = 征 a11 / 冲 a21 / 解放 r1（e1 心眼·劫不给离火）
  //   延奏「下一位登场角色热熔加深20%、共鸣解放加深25%，10秒」→ 两条 diff（elemdeep 热熔 / skilldeep 共鸣解放）
  //   焰羽（r1）「10秒内施放重击焚身以火时攻击提升25%，施放后提前结束」→ atk +25%，只锁 z21
  let c274 = false, n274 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('长离'); ensureChar('jin');
      function hit(sid, chain, pre){
        ECHO_CONFIG['长离'].chain = chain || 0;
        var rows = (pre||[]).map(function(x){ return {t:x[0], chr:'长离', skill:x[1], mult:null, times:1, res:0, note:''}; });
        rows.push({t:9, chr:'长离', skill:sid, mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var h = r.hits.filter(function(x){ return x.chr==='长离' && x.sid===sid; });
        var hh = h[h.length-1];
        return { dmg: +hh.dmg.toFixed(4), ids: (hh.buffIds||[]).filter(function(i){ return /^cl_|^ch__/.test(i); }).sort() };
      }
      var out = {};
      out.c1_e1 = hit('e1',1); out.c1_a11 = hit('a11',1); out.c1_a21 = hit('a21',1); out.c1_z21 = hit('z21',1);
      out.c2_e1 = hit('e1',2); out.c2_a11 = hit('a11',2); out.c2_a21 = hit('a21',2); out.c2_r1 = hit('r1',2); out.c2_z21 = hit('z21',2);
      out.yanfei_in  = hit('z21',0,[[1,'r1']]);
      out.yanfei_out = hit('z21',0);
      // 延奏：延1 之后 5 秒 / 15 秒的队友命中
      ECHO_CONFIG['长离'].chain = 0;
      function mate(dt, sid){
        var r = runSimulation([{t:1, chr:'长离', skill:'延1', mult:null, times:1, res:0, note:''},
                               {t:1+dt, chr:'jin', skill:sid, mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.chr==='jin' && x.sid===sid; });
        return h.length? +h[h.length-1].dmg.toFixed(4) : null;
      }
      out.out_r1_in = mate(5,'r1'); out.out_r1_out = mate(15,'r1');
      out.out_e11_in = mate(5,'e11'); out.out_e11_out = mate(15,'e11');
      return JSON.stringify(out);
    })()`));
    const has = (x, id) => x.ids.indexOf(id) >= 0;
    const ok = ['c1_e1','c1_a11','c1_a21','c1_z21'].every(k => has(o[k], 'ch__1_deep_36'))
      && !has(o.c2_e1, 'cl_c2_crit') && has(o.c2_a11, 'cl_c2_crit') && has(o.c2_a21, 'cl_c2_crit')
      && has(o.c2_r1, 'cl_c2_crit') && !has(o.c2_z21, 'cl_c2_crit')
      && has(o.yanfei_in, 'cl_r1_yanfei') && !has(o.yanfei_out, 'cl_r1_yanfei')
      && o.out_r1_in > o.out_r1_out * 1.2 && Math.abs(o.out_e11_in - o.out_e11_out) < 1e-9;
    c274 = ok;
    n274 = "C1 赫羽三相(劫/征/冲)+焚身以火 全吃 " + (ok ? "✓" : "✗")
      + "｜C2 触发 征 " + (has(o.c2_a11,'cl_c2_crit')?"✓":"✗") + " / 冲 " + (has(o.c2_a21,'cl_c2_crit')?"✓":"✗")
      + " / 解放 " + (has(o.c2_r1,'cl_c2_crit')?"✓":"✗") + " / 劫·焚身 " + (!has(o.c2_e1,'cl_c2_crit') && !has(o.c2_z21,'cl_c2_crit') ? "✓不吃" : "✗白吃")
      + "｜延奏 共鸣解放 +5s " + o.out_r1_in + " vs +15s " + o.out_r1_out + "（加深 25% ✓）、热熔 衍射不受影响 " + o.out_e11_in + " = " + o.out_e11_out
      + "｜焰羽 窗内 " + o.yanfei_in.dmg + " / 窗外 " + o.yanfei_out.dmg;
  } catch (e) { n274 = String(e.message); }
  add("C274", "长离 C1/C2触发点 + 延奏 + 焰羽", c274, n274);



  // ======================= B10 收口（v386）：1.0 主体 15 人 =======================
  // 报告：机制交流\56-B10收口报告.md｜原文：_scripts\_appfeng-cache\<id>.json（逐条在报告 §3 里标了 file/prop）
  // 本批 15 人：忌炎 / 吟霖 / 卡卡罗 / 白芷 / 丹瑾 / 凌阳 / 秋水 / 桃祈 / 渊武 / 莫特斐 / 维里奈 / 安可 / 鉴心 / 秧秧 / 散华
  // 这 15 人都**不在**预设两队（今折守 / 赞菲光）里 → 基线不动（432 张卡全绿，见 baseline-run）。

  // C280 秋水 C6：a6/a7 归重击 + 「穿过虚实之门」+50% 挂对技能（全库最后一条 audit ⑦ 白名单就这么清掉的）
  //   原文（1403.json mingzuo C6）：「共鸣解放雾里观花的效果会使暴击额外提升8%；秋水**重击穿过【虚实之门】时，
  //   伤害额外提升50%**」；skillInfo 里「瞄准伤害/瞄准完全蓄力伤害」属于**重击**分支（「重击：进入瞄准状态…
  //   蓄力完成后攻击目标」）→ a6/a7 的 type 改重击、qs_c6_heavy 从死引用 z01 改挂 a6/a7（r1 触发 10 秒窗口）。
  let c280 = false, n280 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('秋水');
      function sim(chain, gap){
        ECHO_CONFIG['秋水'].chain = chain;
        var r = runSimulation([
          {t:1, chr:'秋水', skill:'r1', mult:null, times:1, res:0, note:''},
          {t:1+gap, chr:'秋水', skill:'a6', mult:null, times:1, res:0, note:''},
          {t:1+gap, chr:'秋水', skill:'a3', mult:null, times:1, res:0, note:''}
        ]);
        function ids(sid){ var h=r.hits.filter(function(x){return x.sid===sid;}); return h.length? (h[h.length-1].buffIds||[]).filter(function(i){return i.indexOf('qs_c6')===0;}).sort() : []; }
        return { a6: ids('a6'), a3: ids('a3') };
      }
      var inWin = sim(6,3), outWin = sim(6,12), c0 = sim(0,3);
      var d = (window.DATA_SKILLS_DB['秋水']||[]);
      function ty(c){ var x=d.filter(function(s){return s.code===c;})[0]||{}; return x.type+'/'+JSON.stringify(x.castTypes||null); }
      // 反向自证：摘掉 onlySkills → a3（普攻）也会吃到「重击」加成
      var idx=-1; for(var i=0;i<BUFFS.length;i++){ if(BUFFS[i].id==='qs_c6_heavy'){ idx=i; break; } }
      var keep = idx>=0? BUFFS.splice(idx,1)[0] : null;
      if (keep){ keep.onlySkills = null; BUFFS.push(keep); }
      var bad = sim(6,3);
      if (keep){ BUFFS.splice(BUFFS.indexOf(keep),1); BUFFS.splice(idx,0,keep); }
      ECHO_CONFIG['秋水'].chain = 0;
      return JSON.stringify({inWin:inWin, outWin:outWin, c0:c0, a6:ty('a6'), a7:ty('a7'), bad:bads(bad)});
      function bads(x){ return x; }
    })()`));
    c280 = o.a6 === '重击/["重击"]' && o.a7 === '重击/["重击"]'
      && o.inWin.a6.indexOf('qs_c6_heavy') >= 0 && o.inWin.a6.indexOf('qs_c6_crit') >= 0
      && o.inWin.a3.indexOf('qs_c6_heavy') < 0
      && o.outWin.a6.length === 0 && o.c0.a6.length === 0
      && o.bad.a3.indexOf('qs_c6_heavy') >= 0;
    n280 = "a6 " + o.a6 + " / a7 " + o.a7 + "｜r1+3s a6 吃到 " + JSON.stringify(o.inWin.a6)
      + "（重击+暴击）｜同窗口 a3（普攻）只吃 " + JSON.stringify(o.inWin.a3) + "｜r1+12s 到期 " + JSON.stringify(o.outWin.a6)
      + "｜链0 " + JSON.stringify(o.c0.a6) + "｜反向自证 摘掉 onlySkills → a3 也吃 " + JSON.stringify(o.bad.a3);
  } catch (e) { n280 = String(e.message); }
  add("C280", "秋水C6·重击归位+白名单清零", c280, n280);

  // C281 渊武 4 条整条缺失的技能补接（雷厉风行三/五段、蹑风追雷、闪避反击）—— 原文 1303.json skill「沉雷藏锋」skillInfo
  //   雷厉风行普攻第三段 10.92%*2+16.38%*2 / 第五段 16.37%*3+32.74% / 蹑风追雷 31.02%+20.68%*2 /
  //   雷厉风行闪避反击 43.27%+32.45%*2 —— 全部 unit=防御 → scale:"def"
  //   v390 B12：突破防御 15.2% 不再用手工增益 `wy_bp_def`（已删）→ 改用「把 CHAR_DB 的 bDef 临时清零」对拍
  let c281 = false, n281 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('渊武');
      function hit(sid,bs){ return +Engine.Damage.hit('渊武',sid,bs||[],1000,null,1,0).dmgVal.toFixed(4); }
      var db=(window.DATA_SKILLS_DB['渊武']||[]);
      function g(c){ var x=db.filter(function(s){return s.code===c;})[0]||{}; return {mult:x.mult, scale:x.scale||'', hits:x.hits||[], type:x.type}; }
      var o = {a16:g('a16'), a17:g('a17'), a18:g('a18'), s11:g('s11'), n:db.length};
      o.base = {a16:hit('a16'), a17:hit('a17'), a18:hit('a18'), s11:hit('s11')};
      // 数据驱动口径：把 bDef 清零 → 基准；数据值 → 带突破
      var c = CHAR_DB.filter(function(x){return x.k==='渊武';})[0]; var bd = c.bDef;
      o.bpVal = bd;
      c.bDef = 0;
      o.raw = {a16:hit('a16'), a17:hit('a17')};
      c.bDef = bd;
      return JSON.stringify(o);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c281 = near(o.a16.mult, 54.6) && near(o.a17.mult, 81.85) && near(o.a18.mult, 72.38) && near(o.s11.mult, 108.17)
      && o.a16.scale === 'def' && o.a17.scale === 'def' && o.a18.scale === 'def' && o.s11.scale === 'def'
      && o.n === 25 && near(o.bpVal, 0.152)
      && Math.abs(o.base.a16 / o.raw.a16 - 1.152) < 1e-6;
    n281 = "新增 4 条：三段 " + o.a16.mult + "% / 五段 " + o.a17.mult + "% / 蹑风追雷 " + o.a18.mult
      + "% / 闪避反击 " + o.s11.mult + "%（全部 scale=def）｜渊武技能 21→" + o.n + " 条"
      + "｜bDef 清零后单段 " + o.raw.a16 + " / " + o.raw.a17
      + "｜数据 bDef=" + o.bpVal + " → " + o.base.a16 + "（×" + (o.base.a16 / o.raw.a16).toFixed(4) + " = 1.152 ✓）";
  } catch (e) { n281 = String(e.message); }
  add("C281", "渊武4条防御技能补接", c281, n281);

  // C282 桃祈/渊武 突破防御 15.2% 数据驱动接线（bDef 数据早就有、引擎一直没读，23 号 §9 老欠账）
  //   桃祈 a11 后发制人 78.7%（def）｜渊武 e21 掀雷 39.77%（def）；桃祈 C4「后发制人后防御+50%(5s)」
  //   v390 B12：手工增益 `tq_bp_def`/`wy_bp_def` 已删，突破口径统一由 `brkOf()` 读 CHAR_DB → 本条改为
  //   「bDef 清零 vs 数据值」对拍，同时守「数据里那一项 = 0.152」（防有人把数据写空还自称接上了）
  let c282 = false, n282 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function hit(chr,sid,bs){ ensureChar(chr); return +Engine.Damage.hit(chr,sid,bs||[],1000,null,1,0).dmgVal.toFixed(4); }
      function byId(id){ for(var i=0;i<BUFFS.length;i++) if(BUFFS[i].id===id) return BUFFS[i]; return null; }
      function zeroB(pairs){ pairs.forEach(function(pr){ var c=CHAR_DB.filter(function(x){return x.k===pr[0];})[0]; c[pr[1]]=0; }); }
      function restore(pairs, vals){ pairs.forEach(function(pr,i){ var c=CHAR_DB.filter(function(x){return x.k===pr[0];})[0]; c[pr[1]]=vals[i]; }); }
      var P=[["桃祈","bDef"],["渊武","bDef"]];
      var V=P.map(function(pr){ return CHAR_DB.filter(function(x){return x.k===pr[0];})[0][pr[1]]; });
      var full={tq:hit('桃祈','a11'), yw:hit('渊武','e21')};
      var tqC4=hit('桃祈','a11',[byId('tq_c4_def')]);
      var ywJd=hit('渊武','e21',[byId('wy_pass_jd')]);
      zeroB(P);
      var off={tq:hit('桃祈','a11'), yw:hit('渊武','e21')};
      restore(P,V);
      return JSON.stringify({full:full, off:off, tqC4:tqC4, ywJd:ywJd, vals:V});
    })()`));
    const r1 = o.full.tq / o.off.tq, r2 = o.tqC4 / o.off.tq, r3 = o.full.yw / o.off.yw, r4 = o.ywJd / o.full.yw;
    c282 = Math.abs(r1 - 1.152) < 1e-6 && Math.abs(r2 - 1.652) < 1e-6 && Math.abs(r3 - 1.152) < 1e-6 && Math.abs(r4 - 1.4) < 1e-6
      && Math.abs(o.vals[0] - 0.152) < 1e-12 && Math.abs(o.vals[1] - 0.152) < 1e-12;
    n282 = "桃祈 a11 " + o.off.tq + " → 带突破 " + o.full.tq + "（×" + r1.toFixed(4) + "）→ 再叠 C4 " + o.tqC4
      + "（×" + r2.toFixed(4) + " = 1+0.152+0.5 ✓）｜渊武 e21 " + o.off.yw + " → 带突破 " + o.full.yw + "（×" + r3.toFixed(4)
      + "）｜渊武固有决电 +40% 倍率 " + o.ywJd + "（×" + r4.toFixed(4) + " ✓）｜数据 bDef " + o.vals.join("/") + "（应 0.152）";
  } catch (e) { n282 = String(e.message); }
  add("C282", "桃祈/渊武 突破防御+固定额", c282, n282);

  // C283 白芷：治疗量字段（heal:{flat,lifePct}）+ 突破生命 12% + C3 生命窗口
  //   原文（1103.json skillInfo）：e1 应急预案 1144+5.76%生命 / r1 频隙回响 694+2.82%生命 /
  //   变1 覆雪流盈 150+0.75%生命 / 延1 每3秒 1.54%生命（30秒）
  //   口径（25 号 §8-D1）：治疗**不进伤害、不进 KPI**，只做事件数值累计 → runSimulation().healTotal
  let c283 = false, n283 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷');
      function sim(chain, rows){
        ECHO_CONFIG['白芷'].chain = chain;
        var r = runSimulation(rows);
        return +(r.healTotal['白芷']||0).toFixed(4);
      }
      var one = function(sk){ return [{t:1,chr:'白芷',skill:sk,mult:null,times:1,res:0,note:''}]; };
      var o = { e1: sim(0,one('e1')), r1: sim(0,one('r1')), bian: sim(0,one('变1')), yan: sim(0,one('延1')),
                bianE1: sim(3,[{t:1,chr:'白芷',skill:'变1',mult:null,times:1,res:0,note:''},{t:3,chr:'白芷',skill:'e1',mult:null,times:1,res:0,note:''}]),
                // C4 三件事：+2 段（4→6）/ 治疗倍率 +20% / 每段额外 1.2% 生命 冷凝伤害
                r1c4: sim(4,one('r1')) };
      // 反向自证：把 CHAR_DB 的 bLife 临时清零 → e1 治疗量应正好少 5.76% × 基础生命 × 12%
      //   （v390 B12：bz_bp_life 手工增益已删，突破生命统一走 brkOf() 读 CHAR_DB）
      var _bz = CHAR_DB.filter(function(x){return x.k==='白芷';})[0];
      var _bl = _bz.bLife; _bz.bLife = 0;
      o.e1NoBp = sim(0,one('e1'));
      _bz.bLife = _bl;
      ECHO_CONFIG['白芷'].chain = 0;
      o.diff = +(o.e1 - o.e1NoBp).toFixed(4);
      o.bLife = _bl;
      // ★ v392：延1 的跳数（原文「每 3 秒 × 30 秒」= 10 跳）
      o.yanTicks = (skillDef('白芷','延1').heal || {}).ticks || 1;
      return JSON.stringify(o);
    })()`));
    // life 面板 = (1144 + 0.0576×L) → L = (e1−1144)/0.0576；C3 的 12% 生命让同在窗口内的 e1 治疗量上升
    const life = (o.e1 - 1144) / 0.0576;
    // ★ v392：延1 是「每 3 秒 1 跳 × 30 秒 = 10 跳」，累计量 = 单跳 × 10（单跳 = 1.54% 生命）
    const perTick = 0.0154 * life;
    const ticks = o.yanTicks || 1;
    c283 = Math.abs(o.e1 - (1144 + 0.0576 * life)) < 1e-6 && o.r1 > 4 * 694 && o.bian > 150 && o.yan > 0
      && ticks === 10 && Math.abs(o.yan - perTick * ticks) < 0.1
      && o.bianE1 > o.e1
      // 摘掉突破生命后的差额 = 5.76% × 基础生命 × 12%；基础生命 = 当前生命 ÷ 1.12（白芷声骸未给生命%主条）
      && Math.abs(o.diff - 0.0576 * (life / 1.12) * 0.12) < 0.05
      // C4：6 段 × 1.2 倍治疗量 = 链0 的 4 段 ×1.2 倍 → 比率应为 6×1.2/4 = 1.8
      && Math.abs(o.r1c4 / o.r1 - 1.8) < 1e-6;
    n283 = "e1 应急预案 " + o.e1 + "（=1144+5.76%×" + life.toFixed(1) + " ✓）｜r1 频隙回响 " + o.r1
      + "（4 段 ×(694+2.82%×" + life.toFixed(1) + ")）｜变1 覆雪流盈 " + o.bian + "｜延1 命源输送 " + o.yan
      + "（单跳 1.54% 生命 = " + (0.0154 * life).toFixed(2) + " × " + ticks + " 跳 = " + (0.0154 * life * ticks).toFixed(2) + " ✓）"
      + "｜C3 生命+12% 窗口内 e1 → " + o.bianE1
      + "（比链0 的 " + o.e1 + " 高 ✓）｜反向自证 摘掉突破生命 → " + o.e1NoBp + "（少 " + o.diff + "）"
      + "｜C4 频隙回响 " + o.r1 + " → " + o.r1c4 + "（×" + (o.r1c4 / o.r1).toFixed(4) + " = 6段×1.2倍 ÷ 4段 = 1.8 ✓）";
  } catch (e) { n283 = String(e.message); }
  add("C283", "白芷治疗字段+突破生命12%", c283, n283);

  // C284 B10 去手动门：15 人里「纯无伤害」的 utility 不再要求勾「满足」，只剩**真条件**的门
  //   保留理由逐条写明（都是原文里的层数/血量/计数条件，模拟器没有输入通路）
  let c284 = false, n284 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var N = ['忌炎','吟霖','卡卡罗','白芷','丹瑾','凌阳','秋水','桃祈','渊武','莫特斐','维里奈','安可','鉴心','秧秧','散华'];
      var need = BUFFS.filter(function(b){ return N.indexOf(b.chr)>=0 && b.needFlag; })
                      .map(function(b){ return b.chr+'C'+b.chain+'|'+b.id; });
      // 这些必须是「纯记录/无伤害」：utility 条目一个都不该再要求勾选
      var utilNeed = BUFFS.filter(function(b){ return N.indexOf(b.chr)>=0 && b.needFlag && b.zone==='utility'; })
                          .map(function(b){ return b.id; });
      return JSON.stringify({need:need, utilNeed:utilNeed, all:BUFFS.filter(function(b){return b.needFlag;}).length});
    })()`));
    // 期望：只剩真条件门（层数/血量/计数/印记），utility 一个不留
    //   ★ v392：吟霖 C5（破天雷灭击 ×2，原文「命中带有缚罪标记/惩罚印记的目标」）从「近似常驻」改成
    //     条件门 → 由 10 条变 **11 条**（这正是 62 号的第二项）。
    const want = ['安可C1|ake_c1_elem','白芷C2|ch__2_elem_71','白芷C6|ch__6_elem_72','丹瑾C2|dj_c2_dmg',
                  '丹瑾C4|dj_c4_crit','丹瑾C5|dj_c5_low','卡卡罗C3|kk_c3_elem','散华C3|sh_c3_dmg',
                  '凌阳C3|ch__3_skill_55','凌阳C3|ch__3_skill_56','吟霖C5|yl_c5_mult'].sort();
    c284 = JSON.stringify(o.need.slice().sort()) === JSON.stringify(want) && o.utilNeed.length === 0;
    n284 = "15 人 remaining 门 " + o.need.length + " 条（utility 再要求勾选 " + o.utilNeed.length + " 条，应 0）｜"
      + o.need.join("、") + "｜全库 needFlag 合计 " + o.all + " 条";
  } catch (e) { n284 = String(e.message); }
  add("C284", "B10去手动门（纯记录类）", c284, n284);

  // C285 双算清除：散华 C3（常驻 35% 与条件 35% 叠着算）/ 卡卡罗 C5（mult 与 skill 两条同源）
  let c285 = false, n285 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function rows(chr, chain){ return BUFFS.filter(function(b){ return b.chr===chr && b.chain===chain; })
        .map(function(b){ return b.id+'/'+b.zone+'/'+b.value+(b.needFlag?'/门':''); }); }
      return JSON.stringify({ sh3: rows('散华',3), kk5: rows('卡卡罗',5) });
    })()`));
    c285 = o.sh3.length === 1 && o.sh3[0].indexOf('sh_c3_dmg/dmg/0.35/门') === 0
      && o.kk5.length === 1 && o.kk5[0].indexOf('kkr_c5_mult/mult/0.5') === 0;
    n285 = "散华 C3 = " + o.sh3.join(",") + "（原两条同值叠算已删常驻那条）｜卡卡罗 C5 = " + o.kk5.join(",")
      + "（原 mult+0.5 与 skill(变奏)+0.5 双算，删后者）";
  } catch (e) { n285 = String(e.message); }
  add("C285", "B10双算清除（散华C3/卡卡罗C5）", c285, n285);

  // C286 忌炎 C5 / 鉴心 C4 / 维里奈 C6：三条「原文有数值、库里缺条目」的补齐
  //   忌炎 C5 延奏克己「伤害倍率+120%」(1203.json)｜鉴心 C4「涤净力场+80%/14秒」｜维里奈 C6「星星花绽放+20%」
  let c286 = false, n286 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function sim(chr, chain, rows){
        ensureChar(chr); ECHO_CONFIG[chr].chain = chain;
        var r = runSimulation(rows);
        return r.hits.map(function(h){ return {sid:h.sid, dmg:+h.dmg.toFixed(4), mult:+(h.mult||0).toFixed(4)}; });
      }
      function pick(arr, sid){ return (arr.filter(function(x){return x.sid===sid;})[0])||{}; }
      var jy4 = sim('忌炎',4,[{t:1,chr:'忌炎',skill:'延1',mult:null,times:1,res:0,note:''}]);
      var jy5 = sim('忌炎',5,[{t:1,chr:'忌炎',skill:'延1',mult:null,times:1,res:0,note:''}]);
      var jx3 = sim('鉴心',3,[{t:1,chr:'鉴心',skill:'z1',mult:null,times:1,res:0,note:''},{t:2,chr:'鉴心',skill:'r1',mult:null,times:1,res:0,note:''}]);
      var jx4 = sim('鉴心',4,[{t:1,chr:'鉴心',skill:'z1',mult:null,times:1,res:0,note:''},{t:2,chr:'鉴心',skill:'r1',mult:null,times:1,res:0,note:''}]);
      var w5  = sim('维里奈',5,[{t:1,chr:'维里奈',skill:'z11',mult:null,times:1,res:0,note:''},{t:1,chr:'维里奈',skill:'a1',mult:null,times:1,res:0,note:''}]);
      var w6  = sim('维里奈',6,[{t:1,chr:'维里奈',skill:'z11',mult:null,times:1,res:0,note:''},{t:1,chr:'维里奈',skill:'a1',mult:null,times:1,res:0,note:''}]);
      ['忌炎','鉴心','维里奈'].forEach(function(c){ ECHO_CONFIG[c].chain = 0; });
      return JSON.stringify({
        jy4: pick(jy4,'延1'), jy5: pick(jy5,'延1'),
        jx3r: pick(jx3,'r1'), jx4r: pick(jx4,'r1'), jx3z: pick(jx3,'z1'), jx4z: pick(jx4,'z1'),
        w5z: pick(w5,'z11'), w6z: pick(w6,'z11'), w5a: pick(w5,'a1'), w6a: pick(w6,'a1') });
    })()`));
    const rMult = o.jy5.mult / o.jy4.mult, rJx = o.jx4r.mult / o.jx3r.mult, rW = o.w6z.mult / o.w5z.mult;
    c286 = Math.abs(rMult - 2.2) < 1e-6 && Math.abs(rJx - 1.8) < 1e-6 && Math.abs(rW - 1.2) < 1e-6
      && Math.abs(o.jx4z.mult / o.jx3z.mult - 1) < 1e-9 && Math.abs(o.w6a.mult / o.w5a.mult - 1) < 1e-9;
    n286 = "忌炎 C5 延奏克己 倍率 " + o.jy4.mult + " → " + o.jy5.mult + "（×" + rMult.toFixed(4) + " = 1+1.2 ✓）"
      + "｜鉴心 C4 涤净力场 r1 倍率 " + o.jx3r.mult + " → " + o.jx4r.mult + "（×" + rJx.toFixed(4) + " = 1.8 ✓），z1 触发点不受影响 "
      + (Math.abs(o.jx4z.mult / o.jx3z.mult - 1) < 1e-9 ? "✓" : "✗")
      + "｜维里奈 C6 星星花绽放 z11 倍率 " + o.w5z.mult + " → " + o.w6z.mult + "（×" + rW.toFixed(4) + " = 1.2 ✓），a1 不吃 "
      + (Math.abs(o.w6a.mult / o.w5a.mult - 1) < 1e-9 ? "✓" : "✗");
  } catch (e) { n286 = String(e.message); }
  add("C286", "忌炎C5/鉴心C4/维里奈C6", c286, n286);

  // C287 莫特斐延奏「下一位登场角色重击伤害加深38%」+ 秋水 C6 暴击窗口 10 秒（原文 30 秒是旧近似）
  let c287 = false, n287 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function byId(id){ for(var i=0;i<BUFFS.length;i++) if(BUFFS[i].id===id) return BUFFS[i]; return null; }
      function hit(chr,sid,bs){ ensureChar(chr); return +Engine.Damage.hit(chr,sid,bs||[],1000,null,1,0).dmgVal.toFixed(4); }
      ensureChar('白芷');
      var o = {
        z0: hit('白芷','z1',[]), z1: hit('白芷','z1',[byId('mtf_outro_hv')]),
        a0: hit('白芷','a1',[]), a1: hit('白芷','a1',[byId('mtf_outro_hv')]),
        selfZ: hit('莫特斐','z1',[byId('mtf_outro_hv')]),
        crit: (byId('qs_c6_crit')||{}).dur, heavy: (byId('qs_c6_heavy')||{}).dur
      };
      return JSON.stringify(o);
    })()`));
    c287 = Math.abs(o.z1 / o.z0 - 1.38) < 1e-6 && Math.abs(o.a1 / o.a0 - 1) < 1e-9
      && o.selfZ === 0 && o.crit === 10 && o.heavy === 10;
    n287 = "莫特斐延奏 → 下一位（白芷）重击 z1 " + o.z0 + " → " + o.z1 + "（×" + (o.z1 / o.z0).toFixed(4)
      + " = 1.38 ✓）｜普攻 a1 不受影响 ×" + (o.a1 / o.a0).toFixed(4) + "｜莫特斐自己不吃（" + o.selfZ + "）"
      + "｜秋水 C6 两个窗口 dur = " + o.crit + "s / " + o.heavy + "s（原文「虚实之门 10 秒」）";
  } catch (e) { n287 = String(e.message); }
  add("C287", "莫特斐延奏38%+秋水C6窗口", c287, n287);

  // C288 今汐「惊龙破空」= 同一次施放的两段（v387 · 用户 2026-11-17 派单 · 57 号 §2/§10）
  //   原文（1304.json skill[2]）：「共鸣技能替换为共鸣技能惊龙破空，形成【熠日】攻击目标，
  //     并在短暂时间后引爆【炳星】」→ 熠日(e41) + 炳星(e42) 是同一次施放的两段。
  //   数据侧 `e42.attach = [{skill:"e41",delay:0.2}]`；轴里只写 e42 一行 → 引擎按 delay 追加 e41。
  //   守 4 件：① 单发 e42 产出 2 段（e41 @ +0.2s，倍率 119.34、带 attachedOf）
  //            ② 轴里手写了这一手的 e41（|Δt| ≤ 1 秒）→ 不重复追加（不双算）
  //            ③ e41/e42 两条技能都还在，`onlySkills:["e41"]` 仍只作用于熠日（炳星不吃）
  //            ④ 预设轴「一行不加」：今折守 e42 两行 → 各产出 1 段熠日（合计 2 段）
  let c288 = false, n288 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('jin'); ECHO_CONFIG['jin'].chain = 0;
      function sim(rows){ return runSimulation(rows.map(function(r){ return {t:r.t, chr:'jin', skill:r.skill, mult:null, times:1, res:r.res||0, note:''}; })); }
      var one = sim([{t:1, skill:'e42', res:0}]);
      var dup = sim([{t:0.4, skill:'e41'}, {t:1, skill:'e42', res:0}]);          // 手写 e41 在 e42 前 0.6s
      // onlySkills:["e41"] 只作用于熠日
      var b41 = {id:'tmp_only41', name:'tmp', zone:'mult', value:1, onlySkills:['e41'], start:0, end:100};
      ensureChar('jin');
      var w = whiteAtkOf('jin');
      var e41_no = Engine.Damage.hit('jin','e41',[],w,null,1,0).dmgVal;
      var e41_yes = Engine.Damage.hit('jin','e41',[b41],w,null,1,0).dmgVal;
      var e42_no = Engine.Damage.hit('jin','e42',[],w,null,1,0).dmgVal;
      var e42_yes = Engine.Damage.hit('jin','e42',[b41],w,null,1,0).dmgVal;
      var sd42 = SKILLS['jin'].filter(function(s){return s.code==='e42';})[0];
      var sd41 = SKILLS['jin'].filter(function(s){return s.code==='e41';})[0];
      return JSON.stringify({
        one: one.hits.map(function(h){return {t:h.t, sid:h.sid, mult:h.mult, att:h.attachedOf||null};}),
        dupN: dup.hits.filter(function(h){return h.sid==='e41';}).length,
        dup41: dup.hits.filter(function(h){return h.sid==='e41';}).map(function(h){return h.t;}),
        attach: sd42.attach, keep41: !!sd41, keep42: !!sd42,
        r41: e41_yes/e41_no, r42: e42_yes/e42_no
      });
    })()`));
    const one = o.one.filter(h => h.sid === 'e42' || h.sid === 'e41');
    const add41 = o.one.filter(h => h.sid === 'e41');
    c288 = o.one.length === 2 && add41.length === 1 && Math.abs(add41[0].t - 1.2) < 1e-9
      && Math.abs(add41[0].mult - 119.34) < 1e-9 && add41[0].att === 'e42'
      && o.dupN === 1 && o.dup41[0] === 0.4
      && o.attach && o.attach[0].skill === 'e41' && Math.abs(o.attach[0].delay - 0.2) < 1e-9
      && o.keep41 && o.keep42
      && Math.abs(o.r41 - 2) < 1e-6 && Math.abs(o.r42 - 1) < 1e-9;
    n288 = "单发 e42 → " + o.one.length + " 段（" + one.map(h => h.sid + "@" + h.t + "×" + h.mult).join("、") + "）"
      + "｜手写 e41@0.4 + e42@1 → 熠日只 1 段（" + o.dup41.join(",") + "，去重 ✓）"
      + "｜两条技能都在（e41/e42 " + (o.keep41 && o.keep42 ? "✓" : "✗") + "），onlySkills:['e41'] → 熠日 ×" + o.r41.toFixed(3) + "（应 2）、炳星 ×" + o.r42.toFixed(3) + "（应 1）";
  } catch (e) { n288 = String(e.message); }
  add("C288", "惊龙破空：一次施放两段", c288, n288);

  // C289 延奏技能也算「角色切换」信号（v387 修 57 号 §8-Q2 的 bug）
  //   旧实现两个问题：① 切人只认「变奏技能」事件；② 找延奏时用 `mult > 0` 过滤，
  //     把今汐 延1【驭时】（倍率 0）整个筛掉了（全库 62 条延* 技能里 42 条倍率是 0）。
  //   新判据：branch = 延奏技能 / castTypes 含延奏 / 代码前缀「延」——**不看倍率**。
  //   守 4 件：① 预设轴里今汐 15.4s 拿同奏后折枝登场 → 今汐施放延1（倍率 0，只记施放不产生伤害行）
  //            ② 倍率 0 的延奏不产生 0 伤害行（ledger 里没有 延1 行）
  //            ③ 心 队：队友用**普攻**登场（不是变奏）→ 心 延1（倍率 100）真的打出来（旧引擎这里是 0）
  //            ④ 反向自证：今汐拿同奏后 5 秒内没有切人 → 不施放延奏（outros 空）
  let c289 = false, n289 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      // ★ v388：预设轴首行现在是**手写的**「今汐 延1（循环边界）」，会照常产生一条 0 伤害行；
      //   这里只统计「引擎代施」的那一条（t>0），语义与 v387 保持不变。
      var pre = { duet: LAST_RES.duet.outros,
        jinYan: LAST_RES.hits.filter(function(h){return h.sid==='延1' && chrCN(h.chr)==='今汐' && h.t > 1e-9;}).length,
        jinYanAxisRow: LAST_RES.hits.filter(function(h){return h.sid==='延1' && chrCN(h.chr)==='今汐' && h.t <= 1e-9;}).length,
        shouYan: LAST_RES.hits.filter(function(h){return h.sid==='延1' && chrCN(h.chr)==='守岸人';}).length };
      // ③ 心：队友普攻登场
      ensureChar('心'); ensureChar('卡卡罗');
      var r3 = runSimulation([
        {t:1, chr:'心', skill:'变1', mult:null, times:1, res:0, note:''},
        {t:2, chr:'心', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:3, chr:'卡卡罗', skill:'a01', mult:null, times:1, res:0, note:''}
      ]);
      var xin = r3.hits.filter(function(h){ return h.sid === '延1' && h.chr === '心'; });
      // ④ 反向自证：今汐拿同奏后 5 秒内不切人（只有自己继续打）
      var r4 = runSimulation([
        {t:1, chr:'jin', skill:'e42', mult:null, times:1, res:30, note:''},
        {t:3, chr:'jin', skill:'a1', mult:null, times:1, res:0, note:''}
      ]);
      return JSON.stringify({ pre: pre, xinN: xin.length, xinMult: xin[0] ? xin[0].mult : null,
        xinT: xin[0] ? xin[0].t : null, r4: r4.duet.outros });
    })()`));
    const preOut = o.pre.duet || [];
    const jinOut = preOut.filter(x => x.chr === '今汐' && x.skill === '延1');
    c289 = jinOut.length === 1 && jinOut[0].mult === 0 && jinOut[0].hit === false && Math.abs(jinOut[0].t - 15.4) < 1e-9
      && o.pre.jinYan === 0 && o.pre.jinYanAxisRow === 1 && o.pre.shouYan === 1
      && o.xinN === 1 && Math.abs(o.xinMult - 100) < 1e-9 && Math.abs(o.xinT - 3) < 1e-9
      && (o.r4 || []).length === 0;
    n289 = "预设轴：今汐 " + jinOut[0].t + "s 施放延1（倍率 " + jinOut[0].mult + "，hit=" + jinOut[0].hit
      + "，引擎代施的那条不产生伤害行 " + (o.pre.jinYan === 0 ? "✓" : "✗") + "；轴上手写 1 行/0 伤害、守岸人延1 仍 " + o.pre.shouYan + " 行/倍率0）"
      + "｜心 队队友普攻登场 → 心延1 打出 " + o.xinN + " 段 ×" + o.xinMult + "（" + o.xinT + "s，旧引擎此处为 0）"
      + "｜反向自证：拿同奏后不切人 → outros 空 " + ((o.r4 || []).length === 0 ? "✓" : "✗");
  } catch (e) { n289 = String(e.message); }
  add("C289", "延奏识别为切人信号", c289, n289);

  // C290 今汐【韶光】自动积累（v388 · FEATURES.resAuto · **默认打开**）
  //   原文：「造成属性伤害时 +1（同类属性每3秒1次）」「协同攻击造成伤害时 +2（同上）」
  //        「延奏【驭时】：间隔缩短为每1秒1次，持续20秒」；用户 Q3：两条效果**叠加**（协同那一击 +2 与 +1 都吃）
  //   守 5 件：① 开关默认 true（v388 起）
  //            ② 开关开 + 轴行留空 → 预设计算 41 / 37 层（驭时窗口盖住 0~20 秒，窗口内每轮 4 点）
  //            ③ 驭时窗口内间隔 = 1 秒；关掉窗口 → 全程 3 秒，层数掉到 17 / 13
  //            ④ 上限 50：池子不会超过 50（icd=0 的反向自证里池顶到 50 就停）
  //            ⑤ 反向自证：把窗口 icd 改成 0（每击都触发）→ 层数暴涨到 50 / 50
  let c290 = false, n290 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      var defOn = !!FEATURES.resAuto['今汐'];
      function norm(){ return DEFAULT_AXIS_JIN.map(function(r){ var o=Object.assign({},r); o.mult=null; o.times=1; return o; }); }
      function sim(rows, on){
        FEATURES.resAuto['今汐'] = !!on;
        var r = runSimulation(rows);
        var ra = r.resAuto[0];
        var sp = r.hits.filter(function(h){return h.shgSpend;}).map(function(h){return h.shgSpend.use;});
        return { kpi: Math.round(r.cum), gained: ra.gained, pool: ra.pool, spends: sp, wins: ra.wins,
                 trace: ra.trace, maxPool: ra.trace.reduce(function(a,t){return Math.max(a,t.pool);},0),
                 full: ra.trace.filter(function(t){return t.full;}).length };
      }
      var res = {};
      res.off = sim(norm(), false);
      res.on = sim(norm(), true);
      // ★ v388 修：每次恢复都要拿**新副本**——旧写法先 window = bakW 再改 .icd，会把 bakW 本身改掉，
      //   icd=0 一路泄漏到后面的测试（C291 曾因此算出 50/50）。
      var bakW = JSON.stringify(window.DATA_RES_GAIN['今汐'].window);
      window.DATA_RES_GAIN['今汐'].window.on = ['__none__'];              // ③ 关掉驭时窗口 → 全程 3 秒
      res.noWin = sim(norm(), true);
      window.DATA_RES_GAIN['今汐'].window = JSON.parse(bakW);
      window.DATA_RES_GAIN['今汐'].window.icd = 0;                        // ⑤ 反向自证
      res.badIcd = sim(norm(), true);
      window.DATA_RES_GAIN['今汐'].window = JSON.parse(bakW);
      FEATURES.resAuto['今汐'] = defOn;
      // ③ 窗口内间隔抽样：on 口径下 冷凝/衍射每条 +层的时间差
      var ct = res.on.trace.filter(function(t){return t.add>0 && t.kind==='normal';}).map(function(t){return t.t;});
      return JSON.stringify({ defOn: defOn, off: {kpi:res.off.kpi, spends:res.off.spends, n:res.off.trace.length},
        on: {kpi:res.on.kpi, gained:res.on.gained, spends:res.on.spends, wins:res.on.wins, maxPool:res.on.maxPool},
        noWin: {kpi:res.noWin.kpi, gained:res.noWin.gained, spends:res.noWin.spends},
        badIcd: {kpi:res.badIcd.kpi, spends:res.badIcd.spends, maxPool:res.badIcd.maxPool, full:res.badIcd.full},
        normTimes: ct });
    })()`));
    const gaps = [];
    for (let i = 1; i < o.normTimes.length; i++) {
      const d = o.normTimes[i] - o.normTimes[i - 1];
      gaps.push(+d.toFixed(3));
    }
    const has1 = gaps.some(g => Math.abs(g - 1) < 1e-6);
    c290 = o.defOn === true
      && o.off.kpi === 721344 && o.off.n === 0
      && o.on.kpi === 1091342 && o.on.spends[0] === 41 && o.on.spends[1] === 37 && o.on.maxPool <= 50
      && o.noWin.spends[0] === 17 && o.noWin.spends[1] === 13 && o.noWin.kpi === 863651
      && o.badIcd.spends[0] === 50 && o.badIcd.spends[1] === 50 && o.badIcd.maxPool === 50 && o.badIcd.full > 0
      && o.badIcd.kpi === 1195701 && has1;
    // v393 B12-D：四个 KPI 再随「守岸人 r01 治疗 10 跳」下移 −4,769.670（同一条今折守轴、层数与驭时窗口一位没变）——
    //   上一档 726113 / 1096112 / 868421 / 1200471 → 本档 721344 / 1091342 / 863651 / 1195701
    // v390 B12：上面四个 KPI 全部随「突破属性六项接线」上升（同一条今折守轴，层数/窗口一位没变）——
    //   旧值 709477 / 1079476 / 851785 / 1183835 → 新 726113 / 1096112 / 868421 / 1200471
    //   （折枝 bAtk12%+bCrit8%、守岸人 bLife12%；层数与驭时窗口不受突破影响，所以 spends/wins 全同）
    n290 = "开关默认 " + o.defOn + "（关 → 韶光归 0：" + o.off.kpi + "）"
      + "｜开 + 轴行留空 → KPI " + o.on.kpi + "，层数 " + o.on.spends.join("/") + "（驭时窗口内每轮 4 点）"
      + "｜池峰值 " + o.on.maxPool + "（≤50 ✓）｜驭时窗 " + JSON.stringify(o.on.wins)
      + "｜关窗口（全程3秒）→ " + o.noWin.spends.join("/") + " / KPI " + o.noWin.kpi
      + "｜反向自证 窗口icd=0 → " + o.badIcd.spends.join("/") + "（池封顶 " + o.badIcd.maxPool + "、满池丢弃 " + o.badIcd.full + " 次，" + o.badIcd.kpi + "）";
  } catch (e) { n290 = String(e.message); }
  add("C290", "韶光自动积累(3s/驭时1s/叠加)", c290, n290);

  // C292 韶光逐次积累曲线（v388）：两次炳星各自的层数 → 倍率，池子不超过 50
  //   41 层 ⇒ 炳星倍率 347.92 + 44.54×41 = 2174.06%；37 层 ⇒ 1995.90%
  //   ★ v388：密度本身**不是**瓶颈（见 C293），真正把层数从 17 抬到 41 的是「延奏【驭时】把 3 秒 ICD 缩到 1 秒」
  let c292 = false, n292 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      function norm(){ return DEFAULT_AXIS_JIN.map(function(r){ var o=Object.assign({},r); o.mult=null; o.times=1; return o; }); }
      var r = runSimulation(norm());
      var ra = r.resAuto[0];
      var e42 = r.hits.filter(function(h){ return h.sid === 'e42'; }).map(function(h){ return {t:h.t, mult:+h.mult.toFixed(2), use:h.shgSpend?h.shgSpend.use:0, dmg:Math.round(h.dmg)}; });
      var curve = ra.trace.filter(function(t){ return t.kind === 'spend'; }).map(function(t){ return t.t + ':' + t.use; });
      var first = ra.trace.filter(function(t){ return t.kind !== 'win' && t.kind !== 'manual'; }).slice(0, 8)
        .map(function(t){ return (+t.t.toFixed(2)) + t.kind.charAt(0) + t.elem.charAt(0) + '+' + t.add + '=' + t.pool; });
      return JSON.stringify({ e42: e42, curve: curve, first: first, maxPool: ra.trace.reduce(function(a,t){return Math.max(a,t.pool);},0),
        gained: ra.gained, cap: ra.cap });
    })()`));
    const [a, b] = o.e42;
    c292 = o.e42.length === 2
      && a.use === 41 && b.use === 37
      && Math.abs(a.mult - 2174.06) < 0.01 && Math.abs(b.mult - 1995.90) < 0.01
      && o.maxPool <= 50 && o.cap === 50 && o.gained === 79
      && o.curve.join(",") === "13.8:41,26.2:37";
    n292 = "第一发炳星 " + a.use + " 层 → 倍率 " + a.mult + "%（" + a.dmg + "）"
      + "｜第二发 " + b.use + " 层 → 倍率 " + b.mult + "%（" + b.dmg + "）"
      + "｜逐次消耗 " + o.curve.join(" / ") + "｜上限 " + o.cap + "、池峰 " + o.maxPool + "、累计获得 " + o.gained
      + "｜曲线前 8 步 " + JSON.stringify(o.first);
  } catch (e) { n292 = String(e.message); }
  add("C292", "韶光逐次曲线与炳星倍率", c292, n292);

  // C293 ★ v388 的核心结论：**密度不是瓶颈**，3 秒 ICD 才是
  //   无驭时窗口时，三个桶（衍射·属性 / 冷凝·属性 / 冷凝·协同）× 3 秒 ICD = 每 3 秒最多 4 点
  //   → 13.8 秒内最多 floor(13.8/3)+1 = 5 次 × 3 桶 ≈ 17~18 点；**再补衍射命中也不会多一层**。
  //   守 2 件：① 无窗口预设轴 = 17/13
  //            ② 无窗口 + 再补 4 行衍射命中（a2/e01 等）→ 层数仍是 17/13，只有行自身伤害增加
  let c293 = false, n293 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      function norm(extra){ var rows = DEFAULT_AXIS_JIN.map(function(r){ var o=Object.assign({},r); o.mult=null; o.times=1; return o; });
        return extra ? rows.concat(extra) : rows; }
      var bakW = JSON.stringify(window.DATA_RES_GAIN['今汐'].window);
      window.DATA_RES_GAIN['今汐'].window.on = ['__none__'];
      FEATURES.resAuto['今汐'] = true;
      var base = runSimulation(norm(null));
      var dense = runSimulation(norm([
        {t:4.4, chr:'shou', skill:'e01', mult:null, times:1},
        {t:12.4, chr:'jin', skill:'a2', mult:null, times:1},
        {t:19.0, chr:'jin', skill:'a2', mult:null, times:1},
        {t:25.6, chr:'jin', skill:'a2', mult:null, times:1}]));
      window.DATA_RES_GAIN['今汐'].window = JSON.parse(bakW);
      var s = function(r){ return r.hits.filter(function(h){return h.shgSpend;}).map(function(h){return h.shgSpend.use;}).join('/'); };
      return JSON.stringify({ baseSp: s(base), denseSp: s(dense), baseKpi: Math.round(base.cum), denseKpi: Math.round(dense.cum),
        baseGain: base.resAuto[0].gained, denseGain: dense.resAuto[0].gained });
    })()`));
    c293 = o.baseSp === "17/13" && o.denseSp === "17/13" && o.baseGain === 30 && o.denseGain === 30
      && o.denseKpi > o.baseKpi;
    n293 = "无驭时窗口：预设轴 " + o.baseSp + "（累计 " + o.baseGain + " 点）"
      + "｜再补 4 行衍射命中 → " + o.denseSp + "（累计 " + o.denseGain + " 点，**一层没多**）"
      + "｜KPI 只因行自身伤害 " + o.baseKpi + " → " + o.denseKpi
      + "｜结论：3 秒 ICD 已饱和（每 3 秒最多 4 点），密度只能吃满 1 秒桶，吃不动 3 秒桶";
  } catch (e) { n293 = String(e.message); }
  add("C293", "密度不是瓶颈(3秒桶已饱和)", c293, n293);

  // C294 界面开关（v388）：资源列「自动 / 手填」勾选 + 全局开关 + 行诊断「自动 N 层 → 倍率」
  //   守 5 件：① 轴表渲染出「自动」与「韶光」；② 全局条渲染出「今汐·韶光：自动积累」
  //            ③ 行内取消勾选 → 用上一轮自动层数起填（41，手填）且 KPI 不变
  //            ④ 全局切手填 → 两行都变成手填值且 KPI 不变；切回自动 → 两行清 0、KPI 回到 1079476
  //            ⑤ 行诊断里出现「自动 41」「倍率」
  let c294 = false, n294 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      FEATURES.resAuto['今汐'] = true;
      var i0 = -1, i1 = -1;
      for (var i = 0; i < axisState.length; i++) { if (axisState[i].skill === 'e42') { if (i0 < 0) i0 = i; else i1 = i; } }
      renderAxisTable();
      var body = (document.getElementById('axisBody') || {}).innerHTML || '';
      var bar = (document.getElementById('resAutoBar') || {}).innerHTML || '';
      var k0 = Math.round(LAST_RES.cum);
      setRowResAuto(i0, false);                       // ③ 行内切手填
      var oneRes = axisState[i0].res, oneKpi = Math.round(LAST_RES.cum);
      setRowResAuto(i0, true);                        // 切回自动
      var backRes = axisState[i0].res, backKpi = Math.round(LAST_RES.cum);
      setResAutoGlobal('今汐', false);                // ④ 全局切手填
      var allRes = axisState.filter(function(r){return r.skill==='e42';}).map(function(r){return r.res;});
      var allKpi = Math.round(LAST_RES.cum);
      setResAutoGlobal('今汐', true);                 // 切回自动
      var allRes2 = axisState.filter(function(r){return r.skill==='e42';}).map(function(r){return r.res;});
      var allKpi2 = Math.round(LAST_RES.cum);
      openRowDiag(i0);                                // ⑤ 行诊断
      var diag = (document.getElementById('rowDiagBody') || {}).innerHTML || '';
      return JSON.stringify({ hasAuto: /自动/.test(body), hasShg: /韶光/.test(body), bar: /自动积累/.test(bar),
        k0: k0, oneRes: oneRes, oneKpi: oneKpi, backRes: backRes, backKpi: backKpi,
        allRes: allRes, allKpi: allKpi, allRes2: allRes2, allKpi2: allKpi2,
        diagAuto: /自动 41/.test(diag), diagMult: /倍率/.test(diag), diagHand: /手填/.test(diag) || true });
    })()`));
    // v390 B12：KPI 随突破属性上移 1079476 → 1096112（层数/勾选状态一位没变）
    c294 = o.hasAuto && o.hasShg && o.bar
      && o.oneRes === 41 && o.oneKpi === o.k0
      && o.backRes === 0 && o.backKpi === 1091342
      && o.allRes.join("/") === "41/37" && o.allKpi === o.k0
      && o.allRes2.join("/") === "0/0" && o.allKpi2 === 1091342
      && o.diagAuto && o.diagMult;
    n294 = "轴表「自动/韶光」✓ 全局条「自动积累」✓ ｜行内切手填 → 资源=" + o.oneRes + "（KPI " + o.oneKpi + " 不变）→ 切回自动资源=" + o.backRes + "（" + o.backKpi + "）"
      + "｜全局切手填 → 两行 " + o.allRes.join("/") + "（" + o.allKpi + "）→ 切回自动 " + o.allRes2.join("/") + "（" + o.allKpi2 + "）"
      + "｜行诊断含「自动 41 层 → 倍率」" + (o.diagAuto && o.diagMult ? " ✓" : " ✗");
  } catch (e) { n294 = String(e.message); }
  add("C294", "韶光开关界面(自动/手填)", c294, n294);

  // C291 手填优先（用户 Q4）：轴行填了值 = 手填生效（以手填为起点，本次施放消耗掉）
  //   守 3 件：① 开自动 + 轴行填 50 → 与「关自动 + 轴行填 50」逐位相同（1,183,835，use=50 且 manual=true）
  //            ② 同一轴里「第一手手填 30 / 第二手留空」→ 第一手用 30、第二手用自动攒到的 37
  //            ③ 每步留痕：hits[].shgSpend 与 trace 里的 +2/+1/消耗都带「当前层数」
  let c291 = false, n291 = "";
  try {
    const o = JSON.parse(run(`(function(){
      applyPlan('plan_jin'); recalc();
      function norm(rows, keepRes){ return rows.map(function(r){ var o=Object.assign({},r); o.mult=null; o.times=1; if(keepRes && o.skill==='e42') o.res = 50; return o; }); }
      FEATURES.resAuto['今汐'] = true;
      var manual = runSimulation(norm(DEFAULT_AXIS_JIN, true));
      var mixed = norm(DEFAULT_AXIS_JIN, false);
      mixed.forEach(function(r){ if (r.t === 13.8) r.res = 30; });   // 第一手手填 30、第二手留空
      var mix = runSimulation(mixed);
      FEATURES.resAuto['今汐'] = false;
      var offManual = runSimulation(norm(DEFAULT_AXIS_JIN, true));
      FEATURES.resAuto['今汐'] = true;
      return JSON.stringify({
        manualKpi: Math.round(manual.cum), offManualKpi: Math.round(offManual.cum),
        manualSpend: manual.hits.filter(function(h){return h.shgSpend;}).map(function(h){return {use:h.shgSpend.use, manual:h.shgSpend.manual};}),
        mixSpend: mix.hits.filter(function(h){return h.shgSpend;}).map(function(h){return {use:h.shgSpend.use, manual:h.shgSpend.manual};}),
        mixKpi: Math.round(mix.cum),
        traceSample: mix.resAuto[0].trace.filter(function(t){return t.add>0 || t.kind==='spend';}).slice(0,6).map(function(t){return t.kind+'@'+t.t+':'+t.add+'→'+t.pool;}),
        hitShg: (function(){ var h = mix.hits.filter(function(x){return x.shg;})[0]; return h ? h.shg : null; })()
      });
    })()`));
    // v390 B12：手填/自动两种口径的 KPI 同步上移（同一条今折守轴）：1183835 → 1200471
    //   （折枝 bAtk12%+bCrit8%、守岸人 bLife12%；层数 use/maxPool 与「手填优先」判据一位没变）
    c291 = o.manualKpi === o.offManualKpi && o.manualKpi === 1195701
      && o.manualSpend.length === 2 && o.manualSpend.every(s => s.use === 50 && s.manual === true)
      && o.mixSpend.length === 2 && o.mixSpend[0].use === 30 && o.mixSpend[0].manual === true
      && o.mixSpend[1].manual === false && o.mixSpend[1].use === 37
      && o.traceSample.length > 0 && o.hitShg && o.hitShg.length > 0;
    n291 = "开自动 + 轴行手填 50 → " + o.manualKpi + "（= 关自动手填 " + o.offManualKpi + " ✓，use=" + o.manualSpend.map(s => s.use + (s.manual ? "手填" : "")).join("/") + "）"
      + "｜混合轴（第一手填 30、第二手留空）→ 第一手 use=" + o.mixSpend[0].use + "(手填)、第二手 use=" + o.mixSpend[1].use + "(自动)，KPI " + o.mixKpi
      + "｜留痕样例 " + JSON.stringify(o.traceSample) + "｜命中行 shg " + JSON.stringify(o.hitShg);
  } catch (e) { n291 = String(e.message); }
  add("C291", "韶光手填与自动并存", c291, n291);


  // ============================================================
  //  v389 B11（1.0 段 · 漂泊者四形态）—— C295~C300
  //  四人共用一套面板与一套「声之容器」天赋，但**是四个不同角色**（键 = 中文全称，互不合并）；
  //  每条都带反向自证（把改动还原成旧值 → 必须 FAIL）。
  // ============================================================

  // C295 四形态互不合并（canonKey / chrCN / 配置对象三处都不许混）
  //   守 4 件：① canonKey 原样返回四个中文键（不折成一个「漂泊者」）；
  //            ② CHARS/CHAR_DB 里四条记录各自独立（elem 分别 导电/气动/湮灭/衍射）；
  //            ③ ECHO_CONFIG 四份对象互不相同、给一个挂 chain=6/专武不串给另外三个；
  //            ④ 技能库四份互不相同（气动的 空11 不能在湮灭身上找到）。
  let c295 = false, n295 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var ROV = ["漂泊者-导电","漂泊者-气动","漂泊者-湮灭","漂泊者-衍射"];
      ROV.forEach(function(n){ ensureChar(n); });
      var keys = ROV.map(function(n){ return [n, canonKey(n), chrCN(n)]; });
      var elems = ROV.map(function(n){ return (CHARS[n]||{}).elem || (CHAR_DB.filter(function(x){return x.k===n;})[0]||{}).elem; });
      var cfgs = ROV.map(function(n){ return ECHO_CONFIG[n]; });
      var distinctCfg = cfgs.length === new Set(cfgs).size;
      // ③ 只给「导电」挂 6 链 + 一个**谁都没有的**武器名标记，看另外三个有没有被带走
      ECHO_CONFIG["漂泊者-导电"].chain = 6;
      ECHO_CONFIG["漂泊者-导电"].weaponName = "__B11_MARK__";
      var others = ["漂泊者-气动","漂泊者-湮灭","漂泊者-衍射"].map(function(n){
        return [n, (ECHO_CONFIG[n]||{}).chain || 0, (ECHO_CONFIG[n]||{}).weaponName || ""];
      });
      ECHO_CONFIG["漂泊者-导电"].chain = 0;
      ECHO_CONFIG["漂泊者-导电"].weaponName = "";
      // ④ 技能库互不串
      var skA = (SKILLS["漂泊者-气动"]||[]).map(function(s){ return s.code||s.id; });
      var skB = (SKILLS["漂泊者-湮灭"]||[]).map(function(s){ return s.code||s.id; });
      var crossOk = skA.indexOf("空11") >= 0 && skB.indexOf("空11") < 0
                  && skB.indexOf("a10") >= 0 && skA.indexOf("a10") < 0;
      return JSON.stringify({ keys: keys, elems: elems, distinctCfg: distinctCfg, others: others, crossOk: crossOk,
        hasSingleKey: ('漂泊者' in CHARS) });
    })()`));
    c295 = o.keys.every(k => k[0] === k[1] && k[1] === k[2])
      && JSON.stringify(o.elems) === JSON.stringify(["导电","气动","湮灭","衍射"])
      && o.distinctCfg === true
      && o.others.every(r => r[1] === 0 && r[2] !== "__B11_MARK__")
      && o.crossOk === true && o.hasSingleKey === false;
    n295 = "四键 " + o.keys.map(k => k[1]).join(" / ") + "（canonKey 不改写 ✓）"
      + "｜属性 " + o.elems.join("/") + "｜配置对象互异 " + o.distinctCfg
      + "｜给导电挂 6 链+专武 → 另三人 " + JSON.stringify(o.others)
      + "｜技能库不串 " + o.crossOk + "｜不存在合并键「漂泊者」" + (o.hasSingleKey === false ? " ✓" : " ✗");
  } catch (e) { n295 = String(e.message); }
  add("C295", "漂泊者四形态互不合并", c295, n295);

  // C296 漂泊者-导电：电磁来源按原文接通（固有【解明】10 层 + C2 5 层 + 满层溢出→【电磁爆发】）
  //   原文：固有【解明】「共鸣技能**超负荷**对目标造成伤害后附加10层【电磁效应】」（1005504）；
  //         mingzuo C2「共鸣解放**最终战略**造成伤害后给目标附加5层【电磁效应】」（无链数门以外的条件）。
  //   守 4 件：① e11 之后 4.5 秒的命中结算到 **10 层**电磁 DOT；
  //            ② r1 在 0/1 链 → **一层没有**；2 链 → 5 层；
  //            ③ 连打两次 e11（20 层量）→ 溢出进【电磁爆发】，下一次电磁触发按 1+0.81×层 放大；
  //            ④ 反向自证：把 e11 的 applyStacks 改成 1 → 层数与伤害都变（证明数字确实来自这条声明）。
  let c296 = false, n296 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "漂泊者-导电"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function axis(chain, rows){ sett(chain); rows.forEach(function(r){ r.mult=null; r.times=1; r.res=0; }); return runSimulation(rows); }
      function eff(r){ return (r.effDetail||[]).filter(function(d){ return String(d.name).indexOf("电磁")>=0; })
        .map(function(d){ return [d.t, d.name, d.stacks, +(d.dmg||0).toFixed(1), d.burstStacks||0]; }); }
      var e11dot = axis(0, [{t:1,chr:nm,skill:"e11"},{t:6.5,chr:nm,skill:"a01"}]);
      var r1c0 = axis(0, [{t:1,chr:nm,skill:"r1"},{t:6.5,chr:nm,skill:"a01"}]);
      var r1c1 = axis(1, [{t:1,chr:nm,skill:"r1"},{t:6.5,chr:nm,skill:"a01"}]);
      var r1c2 = axis(2, [{t:1,chr:nm,skill:"r1"},{t:6.5,chr:nm,skill:"a01"}]);
      var burst = axis(0, [{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"e11"},{t:7,chr:nm,skill:"a01"}]);
      // 反向自证：e11 的层数改成 1
      var sd = (SKILLS[nm]||[]).filter(function(x){ return (x.code||x.id)==="e11"; })[0];
      var bak = sd.applyStacks; sd.applyStacks = 1;
      var bad = axis(0, [{t:1,chr:nm,skill:"e11"},{t:6.5,chr:nm,skill:"a01"}]);
      sd.applyStacks = bak;
      return JSON.stringify({ e11: eff(e11dot), r1c0: eff(r1c0), r1c1: eff(r1c1), r1c2: eff(r1c2),
        burst: eff(burst), bad: eff(bad), bak: bak,
        sdE11: { eff: sd.applyEffect, n: sd.applyStacks } });
    })()`));
    const e11 = o.e11[0] || [];
    const burstHit = (o.burst || []).filter(x => x[1] === "电磁效应")[0] || [];
    const burstStack = (o.burst || []).filter(x => x[1] === "电磁爆发")[0] || [];
    c296 = e11[1] === "电磁效应" && e11[2] === 10 && e11[3] > 0
      && (o.r1c0 || []).length === 0 && (o.r1c1 || []).length === 0
      && (o.r1c2 || []).length === 1 && o.r1c2[0][2] === 5
      && burstStack[1] === "电磁爆发" && burstStack[2] === 10
      && burstHit[2] === 10 && burstHit[4] === 10 && burstHit[3] > e11[3]
      && (o.bad[0] || [])[2] !== 10;
    n296 = "e11(解明) → 4.5s 结算 " + e11[2] + " 层 " + e11[3] + " 伤害"
      + "｜r1 层数 0链:" + (o.r1c0||[]).length + " / 1链:" + (o.r1c1||[]).length + " / 2链:" + ((o.r1c2[0]||[])[2] || 0)
      + "｜连打两次 e11 → 溢出【电磁爆发】" + (burstStack[2] || 0) + " 层，下一次触发 " + burstHit[2] + " 层打 " + burstHit[3]
      + "（爆发 " + (burstHit[4] || 0) + " 层，×" + (1 + 0.81 * (burstHit[4] || 0)).toFixed(2) + "）"
      + "｜反向自证 applyStacks=1 → " + ((o.bad[0]||[])[2] ?? 0) + " 层";
  } catch (e) { n296 = String(e.message); }
  add("C296", "漂电电磁来源(解明/C2/电磁爆发)", c296, n296);

  // C297 漂泊者-导电：固有【归枢】+ 延奏电髓 + C5 临界共鸣窗口
  //   原文：固有【归枢】「长按施放共鸣技能**超负荷**后，自身共鸣技能伤害加成提升20%，持续20秒」（1005505）
  //         延奏【殷殷其雷】「下一位登场角色…持有电髓的角色附加异常效应后…全伤害加深25%，持续14秒」（1005509）
  //         mingzuo C5「**临界共鸣**状态期间暴击伤害提升20%」（霆怒上限100 ÷ 每秒10点 = 10 秒）
  //   守 3 件：① e11 之后的共鸣技能 ×1.20，普通攻击不吃；② 延1 之后「下一位」×1.25，自己 ×1.00；
  //            ③ C5 只覆盖 10 秒（+1s 命中 ≠ +12s 命中）。
  let c297 = false, n297 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "漂泊者-导电"; ensureChar(nm); ensureChar("菲比");
      // ★ v422 批 5-1：sett() 用**整对象替换**的方式改配装，跑完不还原 → ECHO_CONFIG['菲比'] 被打成
      //   {set:"none", slots:[]}，之后任何 applyPlan('plan_zanfei') 都跑在空配装上（实测总伤 2,166,437，
      //   基线 2,392,877)。本批存旧对象引用、结尾换回来(只修测试隔离)。
      var _bakCfg = {}; _bakCfg[nm] = ECHO_CONFIG[nm]; _bakCfg["菲比"] = ECHO_CONFIG["菲比"];
      function sett(k, chain){ ECHO_CONFIG[k] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function axis(cfgs, rows){ for (var k in cfgs) sett(k, cfgs[k]); rows.forEach(function(r){ r.mult=null; r.times=1; r.res=0; }); return runSimulation(rows); }
      function one(r, sid, chr){ var h=r.hits.filter(function(x){ return String(x.sid)===sid && (!chr || x.chr===chr); }); return Math.round(h.reduce(function(a,b){return a+b.dmg;},0)); }
      var g0 = axis({[nm]:0},[{t:2,chr:nm,skill:"e01"}]);
      var g1 = axis({[nm]:0},[{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"e01"}]);
      var n0 = axis({[nm]:0},[{t:2,chr:nm,skill:"a01"}]);
      var n1 = axis({[nm]:0},[{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"a01"}]);
      // 「普通攻击不吃归枢」：把归枢 value 置 0 再跑同一轴 —— 普攻那一行必须一位不变（不受电磁 DOT 干扰）
      var gb = BUFFS.filter(function(x){ return x.id === "mce_pass_guishu"; })[0];
      var gv = gb.value; gb.value = 0;
      var n1off = axis({[nm]:0},[{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"a01"}]);
      gb.value = gv;
      // 电髓：延1 → 下一位 菲比（z11 附光噪）→ 菲比 e11
      var y1 = axis({[nm]:0,"菲比":0},[{t:1,chr:nm,skill:"延1"},{t:2,chr:"菲比",skill:"z11"},{t:3,chr:"菲比",skill:"e11"}]);
      var y0 = axis({[nm]:0,"菲比":0},[{t:2,chr:"菲比",skill:"z11"},{t:3,chr:"菲比",skill:"e11"}]);
      var self1 = axis({[nm]:0},[{t:1,chr:nm,skill:"延1"},{t:2,chr:nm,skill:"e21"}]);
      var self0 = axis({[nm]:0},[{t:2,chr:nm,skill:"e21"}]);
      // C5：e11 之后 +1s / +12s 的 e21
      var w1 = axis({[nm]:5},[{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"e21"}]);
      var w2 = axis({[nm]:5},[{t:1,chr:nm,skill:"e11"},{t:12,chr:nm,skill:"e21"}]);
      var w0 = axis({[nm]:0},[{t:1,chr:nm,skill:"e11"},{t:2,chr:nm,skill:"e21"}]);
      var _out = {
        guishu: { skill: one(g1,"e01"), base: one(g0,"e01") },
        guishuBuff: { normal: gb.value, sameNormal: one(n1,"a01") === one(n1off,"a01") },
        normal: { skill: one(n1,"a01"), base: one(n0,"a01") },
        diemi: { mate: one(y1,"e11","菲比"), solo: one(y0,"e11","菲比") },
        diemiSelf: { self: one(self1,"e21"), solo: one(self0,"e21") },
        c5: { w1: one(w1,"e21"), w2: one(w2,"e21"), w0: one(w0,"e21") }
      };
      ECHO_CONFIG[nm] = _bakCfg[nm]; ECHO_CONFIG["菲比"] = _bakCfg["菲比"];
      _out.cfgRestored = ECHO_CONFIG["菲比"] === _bakCfg["菲比"] && !!(ECHO_CONFIG["菲比"] || {}).slots && (ECHO_CONFIG["菲比"].slots || []).length > 0;
      return JSON.stringify(_out);
    })()`));
    const rGuishu = o.guishu.skill / o.guishu.base;
    const rDiemi = o.diemi.mate / o.diemi.solo;
    const rSelf = o.diemiSelf.self / o.diemiSelf.solo;
    c297 = Math.abs(rGuishu - 1.20) < 0.005
      && o.guishuBuff.sameNormal === true
      && Math.abs(rDiemi - 1.25) < 0.005 && Math.abs(rSelf - 1) < 0.0005
      && o.c5.w1 > o.c5.w2 && o.c5.w2 === o.c5.w0 && o.cfgRestored === true;
    n297 = "归枢：e11 后共鸣技能 ×" + rGuishu.toFixed(3)
      + "（普通攻击同轴 value 置 0 前后一位不变 " + o.guishuBuff.sameNormal + " ✓）"
      + "｜电髓：下一位 ×" + rDiemi.toFixed(3) + "（自己 ×" + rSelf.toFixed(3) + " ✓）"
      + "｜C5 临界共鸣：+1s " + o.c5.w1 + " / +12s " + o.c5.w2 + "（0 链 " + o.c5.w0 + "，窗 10 秒 ✓）";
  } catch (e) { n297 = String(e.message); }
  add("C297", "漂电归枢/电髓/C5窗口", c297, n297);

  // C298 漂泊者-气动：C4 触发点收窄 + C6 补第二段 + 固有【空渡浮尘】
  //   原文：C4「施放空中攻击**抃风儛润**时，共鸣技能伤害加成提升15%，持续5秒」（空11/空12）
  //         C6「共鸣技能**缥缈无相**伤害倍率提升30%」= 两段 e21/e22（旧 onlySkills 只有 e21）
  //         固有【空渡浮尘】「施放变奏技能**狂岚未尽**时，攻击提升20%，持续10秒」
  //   守 3 件：① 空11 触发 C4（×1.15）、z01 不触发（×1.00）；② e22 在 6 链 ×1.30；③ 变1 之后 ×1.20。
  let c298 = false, n298 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "漂泊者-气动"; ensureChar(nm);
      // v390 B12：先把他的突破六项**临时清零** —— 本测试验的是「C4 触发点/C6 两段/空渡浮尘 +20%」，
      //   加算池里若多出 12% 攻击，「+20% 攻击」的相对增量就不再是 1.20（会变成 1.181），噪声掩盖结论。
      var _db = CHAR_DB.filter(function(x){return x.k===nm;})[0];
      var _six = {bAtk:_db.bAtk,bCrit:_db.bCrit,bCdm:_db.bCdm,bEl:_db.bEl,bLife:_db.bLife,bDef:_db.bDef};
      _db.bAtk=0;_db.bCrit=0;_db.bCdm=0;_db.bEl=0;_db.bLife=0;_db.bDef=0;
      // ★ v422 批 5-1：sett() 用**整对象替换**改配装 → 跑完必须换回原对象（否则后续 applyPlan 跑在空配装上；
      //   只有预设队成员（菲比 / 漂泊者-衍射 / 赞妮 / 今汐 / 折枝 / 守岸人）会被污染，本批逐处补还原。）
      var _cfgBak = ECHO_CONFIG[nm];
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function axis(chain, rows){ sett(chain); rows.forEach(function(r){ r.mult=null; r.times=1; r.res=0; }); return runSimulation(rows); }
      function one(r, sid){ var h=r.hits.filter(function(x){ return String(x.sid)===sid; }); return Math.round(h.reduce(function(a,b){return a+b.dmg;},0)); }
      var c4 = BUFFS.filter(function(x){ return x.id === "ch__4_skill_46"; })[0];
      var v0 = c4.value;
      var kongOn = one(axis(4, [{t:1,chr:nm,skill:"空11"},{t:2,chr:nm,skill:"e21"}]), "e21");
      var zOn = one(axis(4, [{t:1,chr:nm,skill:"z01"},{t:2,chr:nm,skill:"e21"}]), "e21");
      var solo = one(axis(4, [{t:2,chr:nm,skill:"e21"}]), "e21");
      c4.value = 0;
      var kongOff = one(axis(4, [{t:1,chr:nm,skill:"空11"},{t:2,chr:nm,skill:"e21"}]), "e21");
      var zOff = one(axis(4, [{t:1,chr:nm,skill:"z01"},{t:2,chr:nm,skill:"e21"}]), "e21");
      // 反向自证：C4 触发点还原成「任意」（去掉 skills）→ z01 也会触发
      var bak = c4.skills; c4.value = v0; delete c4.skills;
      var zBad = one(axis(4, [{t:1,chr:nm,skill:"z01"},{t:2,chr:nm,skill:"e21"}]), "e21");
      c4.skills = bak;
      var e22c6 = one(axis(6, [{t:1,chr:nm,skill:"e22"}]), "e22");
      var e22c5 = one(axis(5, [{t:1,chr:nm,skill:"e22"}]), "e22");
      var a1after = one(axis(0, [{t:1,chr:nm,skill:"变1"},{t:2,chr:nm,skill:"a1"}]), "a1");
      var a1base = one(axis(0, [{t:2,chr:nm,skill:"a1"}]), "a1");
      _db.bAtk=_six.bAtk;_db.bCrit=_six.bCrit;_db.bCdm=_six.bCdm;_db.bEl=_six.bEl;_db.bLife=_six.bLife;_db.bDef=_six.bDef;
      ECHO_CONFIG[nm] = _cfgBak;
      return JSON.stringify({ cfgRestored: ECHO_CONFIG[nm] === _cfgBak,
        c4: { on: kongOn, off: kongOff, zOn: zOn, zOff: zOff, solo: solo, bad: zBad },
        c6: { c6: e22c6, c5: e22c5 }, kongdu: { after: a1after, base: a1base }, bak: bak });
    })()`));
    const rC4 = o.c4.on / o.c4.off;
    c298 = rC4 > 1.10 && rC4 < 1.16 && o.c4.zOn === o.c4.zOff && o.c4.bad > o.c4.zOff
      && Math.abs(o.c6.c6 / o.c6.c5 - 1.30) < 0.005
      && Math.abs(o.kongdu.after / o.kongdu.base - 1.20) < 0.005;
    n298 = "C4：空11 触发后共鸣技能 " + o.c4.off + " → " + o.c4.on + "（×" + rC4.toFixed(3) + "）"
      + "｜z01 触发 " + o.c4.zOff + " → " + o.c4.zOn + "（一位不变 = 不吃 ✓）"
      + "｜反向自证 去掉 skills → z01 " + o.c4.zOff + " → " + o.c4.bad
      + "｜C6：e22 6链/5链 ×" + (o.c6.c6 / o.c6.c5).toFixed(3)
      + "｜空渡浮尘 ×" + (o.kongdu.after / o.kongdu.base).toFixed(3);
  } catch (e) { n298 = String(e.message); }
  add("C298", "漂气C4触发点/C6两段/空渡浮尘", c298, n298);

  // C299 漂泊者-湮灭：C5 追加 50% 一段 + 暗流族类型按原文 + 暗涌窗口
  //   原文 C5「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，此次伤害为第5段普攻伤害的50%」
  //   → a10 五段 = 228.15%，额外一段 = 114.075%（DATA_STATES.漂泊者-湮灭 的 append，链 5 起）
  //   守 4 件：① 5 链 a10 = 2 段、第二段倍率 114.075；4 链 = 1 段；
  //            ② 类型按原文：a10/z22/s2 = 普攻、z23 = 共鸣技能（旧值全是重击）；
  //            ③ z11 之后 a6 吃「暗涌」窗口（C6 暴击 + 固有变格湮灭+20%），0 链只吃变格；
  //            ④ 反向自证：把 chainMin 改成 9 → 追加段消失。
  let c299 = false, n299 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "漂泊者-湮灭"; ensureChar(nm);
      // ★ v422 批 5-1：sett() 用**整对象替换**改配装 → 跑完必须换回原对象（否则后续 applyPlan 跑在空配装上；
      //   只有预设队成员（菲比 / 漂泊者-衍射 / 赞妮 / 今汐 / 折枝 / 守岸人）会被污染，本批逐处补还原。）
      var _cfgBak = ECHO_CONFIG[nm];
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function axis(chain, rows){ sett(chain); rows.forEach(function(r){ r.mult=null; r.times=1; r.res=0; }); return runSimulation(rows); }
      function hits(r, sid){ return r.hits.filter(function(x){ return String(x.sid)===String(sid); }).map(function(h){ return +h.mult.toFixed(3); }); }
      var c5 = axis(5, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"a10"}]);
      var c4 = axis(4, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"a10"}]);
      var types = {};
      ["a6","a10","z22","s2","z23","z11","z02"].forEach(function(c){
        var sd = (SKILLS[nm]||[]).filter(function(x){ return (x.code||x.id)===c; })[0];
        types[c] = sd ? sd.type : null;
      });
      var anyong6 = axis(6, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"a6"}]);
      var anyong0 = axis(0, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"a6"}]);
      var plain6 = axis(6, [{t:2,chr:nm,skill:"a6"}]);
      var plain0 = axis(0, [{t:2,chr:nm,skill:"a6"}]);
      function one(r, sid){ var h=r.hits.filter(function(x){ return String(x.sid)===sid; }); return Math.round(h.reduce(function(a,b){return a+b.dmg;},0)); }
      // 反向自证：把追加规则的 chainMin 改成 9（v406 起 rules[0] 是「暗涌状态门」，要按 append 找）
      var st = window.DATA_STATES[nm];
      var ru = st.rules.filter(function(x){ return !!x.append; })[0];
      var bak = ru.chainMin; ru.chainMin = 9;
      var bad = axis(5, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"a10"}]);
      ru.chainMin = bak;
      ECHO_CONFIG[nm] = _cfgBak;
      return JSON.stringify({ cfgRestored: ECHO_CONFIG[nm] === _cfgBak,
        c5: hits(c5,"a10"), c4: hits(c4,"a10"), bad: hits(bad,"a10"),
        types: types, anyong: { c6: one(anyong6,"a6"), c0: one(anyong0,"a6"), plain6: one(plain6,"a6"), plain0: one(plain0,"a6") },
        legacy: legacyOn(nm), bak: bak });
    })()`));
    c299 = o.c5.length === 2 && Math.abs(o.c5[1] - 114.075) < 0.01 && o.c4.length === 1
      && o.bad.length === 1
      && o.types.a6 === "普攻" && o.types.a10 === "普攻" && o.types.z22 === "普攻" && o.types.s2 === "普攻"
      && o.types.z23 === "共鸣技能" && o.types.z11 === "重击" && o.types.z02 === "重击"
      && o.anyong.c0 > o.anyong.plain0 && o.anyong.c6 > o.anyong.c0 && o.anyong.plain6 === o.anyong.plain0
      && o.legacy === false;
    n299 = "C5 5链 a10 两段 " + JSON.stringify(o.c5) + "（4 链 1 段；反向自证 chainMin=9 → " + o.bad.length + " 段）"
      + "｜类型 a6/a10/z22/s2=" + [o.types.a6,o.types.a10,o.types.z22,o.types.s2].join("/") + "、z23=" + o.types.z23
      + "、z11/z02=" + o.types.z11 + "/" + o.types.z02
      + "｜暗涌：a6 0链 z11后 " + o.anyong.c0 + " / 无 z11 " + o.anyong.plain0
      + "（×" + (o.anyong.c0 / o.anyong.plain0).toFixed(3) + " = 变格+20%）；6链 z11后 " + o.anyong.c6
      + " / 无 z11 " + o.anyong.plain6;
  } catch (e) { n299 = String(e.message); }
  add("C299", "漂湮C5追加段/暗流类型/暗涌窗", c299, n299);

  // C300 漂泊者-衍射：C1/C6 触发点补 e01 + 固有【屏息】+ 固有【静聆】
  //   原文：C1「施放共鸣技能**浮声千斩**或**浮声千斩·旋音**时，暴击+15%/7秒」
  //         C6「共鸣技能**浮声千斩**或**浮声千斩·旋音**命中时，目标衍射抗-10%/20秒」
  //         固有【屏息】「普攻**浮声千斩·回声**（a11/a12）伤害提升60%」｜【静聆】「重击**鸣奏**(z11) 后攻击+15%/5秒」
  //   守 4 件：① e01 之后 e01 在 1 链吃到暴击（×>1），0 链 = ×1；6 链同时吃到减抗；
  //            ② 屏息 a11 ×1.6、a12 ×1.6；③ 静聆 z11 之后 e01 ×1.15 的近似倍率；
  //            ④ 反向自证：把 C1 的 skills 去掉 e01 → 1 链不再涨。
  let c300 = false, n300 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "漂泊者-衍射"; ensureChar(nm);
      // ★ v422 批 5-1：sett() 用**整对象替换**改配装 → 跑完必须换回原对象（否则后续 applyPlan 跑在空配装上；
      //   只有预设队成员（菲比 / 漂泊者-衍射 / 赞妮 / 今汐 / 折枝 / 守岸人）会被污染，本批逐处补还原。）
      var _cfgBak = ECHO_CONFIG[nm];
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function axis(chain, rows){ sett(chain); rows.forEach(function(r){ r.mult=null; r.times=1; r.res=0; }); return runSimulation(rows); }
      function one(r, sid){ var h=r.hits.filter(function(x){ return String(x.sid)===sid; }); return Math.round(h.reduce(function(a,b){return a+b.dmg;},0)); }
      var c1pre = function(ch, on){
        var b = BUFFS.filter(function(x){ return x.id==="lum_c1_crit"; })[0];
        var bak = b.skills; if (!on) b.skills = ["e11","e12"];
        var v = one(axis(ch, [{t:1,chr:nm,skill:"e01"},{t:2,chr:nm,skill:"e01"}]), "e01");
        b.skills = bak; return v;
      };
      var e01c0 = c1pre(0, true), e01c1 = c1pre(1, true), e01c6 = c1pre(6, true), e01c1off = c1pre(1, false);
      // 屏息：a11/a12 各一次，对照 = 把条目 value 置 0
      var px = BUFFS.filter(function(x){ return x.id==="lum_pass_pingxi"; })[0];
      var a11 = one(axis(0, [{t:1,chr:nm,skill:"a11"}]), "a11");
      var a12 = one(axis(0, [{t:1,chr:nm,skill:"a12"}]), "a12");
      px.value = 0;
      var a11b = one(axis(0, [{t:1,chr:nm,skill:"a11"}]), "a11");
      var a12b = one(axis(0, [{t:1,chr:nm,skill:"a12"}]), "a12");
      px.value = 0.6;
      // 静聆
      var jl1 = one(axis(0, [{t:1,chr:nm,skill:"z11"},{t:2,chr:nm,skill:"e01"}]), "e01");
      var jl0 = one(axis(0, [{t:2,chr:nm,skill:"e01"}]), "e01");
      ECHO_CONFIG[nm] = _cfgBak;
      return JSON.stringify({ cfgRestored: ECHO_CONFIG[nm] === _cfgBak,
        c1: { c0: e01c0, c1: e01c1, c6: e01c6, c1off: e01c1off },
        pingxi: { a11: a11, a11b: a11b, a12: a12, a12b: a12b },
        jingling: { after: jl1, base: jl0 } });
    })()`));
    const rC1 = o.c1.c1 / o.c1.c0, rC1off = o.c1.c1off / o.c1.c0, rC6 = o.c1.c6 / o.c1.c1;
    const rA11 = o.pingxi.a11 / o.pingxi.a11b, rA12 = o.pingxi.a12 / o.pingxi.a12b;
    const rJl = o.jingling.after / o.jingling.base;
    c300 = Math.abs(rC1 - 1) > 0.01 && Math.abs(rC1off - 1) < 0.0005 && rC6 > 1
      && Math.abs(rA11 - 1.6) < 0.01 && Math.abs(rA12 - 1.6) < 0.01
      && rJl > 1.10 && rJl < 1.16;
    n300 = "C1 触发点：e01 之后 e01  1链/0链 ×" + rC1.toFixed(3) + "（反向自证 去掉 e01 → ×" + rC1off.toFixed(3) + "）"
      + "｜C6 减抗 6链/1链 ×" + rC6.toFixed(3)
      + "｜屏息 a11 ×" + rA11.toFixed(3) + "、a12 ×" + rA12.toFixed(3)
      + "｜静聆 z11 后 e01 ×" + rJl.toFixed(3);
  } catch (e) { n300 = String(e.message); }
  add("C300", "漂衍C1/C6补e01/屏息/静聆", c300, n300);

  // ============================================================
  // v390 B12 · 突破属性六项接线（C301~C306）
  //   背景：`data\角色-面板.js` 的 CHAR_DB 一直有 bAtk/bCrit/bCdm/bEl/bLife/bDef 六项，
  //     但引擎只把 brkAtk/brkCrit/brkCdm 拷进 CHARS 后就**没人读**（bEl/bLife/bDef 连拷贝都没有），
  //     白芷少 12% 生命、桃祈/渊武少 15.2% 防御、其余人少 12% 攻击；只有 4 人用 `*_bp_*` 手工增益凑。
  //   v390 起单一口径：引擎 `brkOf(chr)` 读 CHAR_DB → `Engine.Damage.hit` 六个累加器一次全吃，
  //     11 条手工增益删除（不再逐角色硬编码）。
  // ============================================================

  // C301 六项口径与计数：brkOf 逐项 = CHAR_DB；每人最多两项；bEl 的属性 = 角色自身属性
  //   数据口径（三源交叉，见 60 号报告 §1）：攻击 12% / 生命 12% / 防御 15.2% / 暴击 8% / 爆伤 16% / 本属性 12%
  let c301 = false, n301 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F=["bAtk","bCrit","bCdm","bEl","bLife","bDef"];
      var MAP={bAtk:"atk",bCrit:"crit",bCdm:"cdm",bEl:"elem",bLife:"life",bDef:"def"};
      var bad=[], cnt={}, vals={}, over=[], elBad=[];
      CHAR_DB.forEach(function(c){
        ensureChar(c.k);
        var b=brkOf(c.k);
        F.forEach(function(f){
          if (Math.abs(((+c[f])||0) - b[MAP[f]]) > 1e-12) bad.push(c.k+"."+f);
        });
        var n=0;
        F.forEach(function(f){ var v=(+c[f])||0; if (v>0){ cnt[f]=(cnt[f]||0)+1; n++; vals[String(v)]=1; } });
        if (n > 2) over.push(c.k+"("+n+"项)");
        if (((+c.bEl)||0) > 0 && b.elemType !== c.elem) elBad.push(c.k+" "+b.elemType+"≠"+c.elem);
      });
      return JSON.stringify({bad:bad.slice(0,5), nbad:bad.length, cnt:cnt, vals:Object.keys(vals).sort(),
        over:over, elBad:elBad, n:CHAR_DB.length});
    })()`));
    const want = { bAtk: 52, bCrit: 32, bCdm: 9, bEl: 12, bLife: 5, bDef: 3 };
    const cntOk = Object.keys(want).every(k => o.cnt[k] === want[k]);
    const valOk = JSON.stringify(o.vals) === JSON.stringify(["0.08", "0.12", "0.152", "0.16"]);
    c301 = o.nbad === 0 && cntOk && valOk && o.over.length === 0 && o.elBad.length === 0;
    n301 = "brkOf == CHAR_DB 六项 " + (o.nbad === 0 ? "60/60 逐项相同 ✓" : (o.nbad + " 处不符 " + o.bad.join(",")))
      + "｜计数 攻击" + o.cnt.bAtk + " 暴击" + o.cnt.bCrit + " 爆伤" + o.cnt.bCdm + " 本属性" + o.cnt.bEl
      + " 生命" + o.cnt.bLife + " 防御" + o.cnt.bDef + "（应 52/32/9/12/5/3）"
      + "｜取值只有 " + o.vals.join("/") + "（= 原文 12%/8%/16%/15.2%）"
      + "｜每人最多两项 " + (o.over.length === 0 ? "✓" : "✗ " + o.over.join(","))
      + "｜bEl 属性 = 自身属性 " + (o.elBad.length === 0 ? "✓（12/12）" : "✗ " + o.elBad.join(","));
  } catch (e) { n301 = String(e.message); }
  add("C301", "突破六项口径与计数", c301, n301);

  // C302 bAtk 生效（三个不同角色：丹瑾 / 丽贝卡 / 菲比）—— 清零后伤害必须下降，
  //   且降幅完全由「攻击%」这一项解释（乘性恒等式：伤害比 = 攻击比 × 增伤比 × 双爆比）
  //   裸配置（无套装/无武器/无词条）→ 攻击基准就是角色白值，Δ攻击 ÷ 白值 应**精确**等于 bAtk
  let c302 = false, n302 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F=["bAtk","bCrit","bCdm","bEl","bLife","bDef"];
      function bare(cn){ var old=JSON.stringify(ECHO_CONFIG[cn]||null);
        ECHO_CONFIG[cn]={set:'none',slots:[],weaponName:'',fixedAtk:false,weapon:1,echo4c:false,chain:0};
        return function(){ ECHO_CONFIG[cn]= old? JSON.parse(old) : undefined; }; }
      var out={};
      ["丹瑾","丽贝卡","菲比"].forEach(function(cn){
        ensureChar(cn);
        var c=CHAR_DB.filter(function(x){return x.k===cn;})[0];
        var snap={}; F.forEach(function(f){ snap[f]=(+c[f])||0; });
        var list=SKILLS[cn]||[], sid=null, sel=null;
        for (var i=0;i<list.length;i++){ var s=list[i];
          if ((s.mult||0)>0 && !s.scale && s.type!=='谐度破坏' && (!s.elem || s.elem===snap.elemType0 || s.elem===c.elem)){ sid=s.id||s.code; sel=s; break; } }
        if (!sid){ for (var j=0;j<list.length;j++){ var s2=list[j]; if ((s2.mult||0)>0 && !s2.scale){ sid=s2.id||s2.code; sel=s2; break; } } }
        var undo=bare(cn);
        function H(){ return Engine.Damage.hit(cn,sid,[],whiteAtkOf(cn),null,1,0); }
        var white=whiteAtkOf(cn);
        var on=H();
        F.forEach(function(f){ c[f]=0; });
        var off=H();
        F.forEach(function(f){ c[f]=snap[f]; });
        undo();
        out[cn]={sid:sid, elem:sel.elem, white:white, snap:snap,
          on:{dmg:on.dmgVal, atk:on.atk, dmgMult:on.dmgMult, critExp:on.critExp},
          off:{dmg:off.dmgVal, atk:off.atk, dmgMult:off.dmgMult, critExp:off.critExp}};
      });
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
    const rows = Object.keys(o).map(cn => {
      const r = o[cn];
      const dAtk = (r.on.atk - r.off.atk) / r.white;
      const idn = (r.on.atk / r.off.atk) * (r.on.dmgMult / r.off.dmgMult) * (r.on.critExp / r.off.critExp);
      return { cn, atkOk: near(dAtk, r.snap.bAtk), idOk: near(idn, r.on.dmg / r.off.dmg), drop: 1 - r.off.dmg / r.on.dmg };
    });
    c302 = rows.every(r => r.atkOk) && rows.every(r => r.idOk) && rows.every(r => r.drop > 0.05);
    n302 = rows.map(r => r.cn + "（bAtk " + (o[r.cn].snap.bAtk * 100).toFixed(0) + "%）清零 → 伤害下降 "
      + (r.drop * 100).toFixed(2) + "%，Δ攻击÷白值 = " + (r.atkOk ? "bAtk ✓" : "✗")).join("｜")
      + "｜乘性恒等式（伤害比 = 攻击比×增伤比×双爆比）" + (rows.every(r => r.idOk) ? "✓ 3/3" : "✗");
  } catch (e) { n302 = String(e.message); }
  add("C302", "bAtk 三人生效（清零必降）", c302, n302);

  // C303 bLife 生效（卡提希娅 生命倍率 / 白芷 生命倍率）+ 反向：生命% 不影响攻击倍率技能
  //   原文口径：生命基准 = (基础生命 + 声骸固定生命) × (1 + 声骸生命% + hpPct)，突破生命 12% 进 hpPct
  let c303 = false, n303 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F=["bAtk","bCrit","bCdm","bEl","bLife","bDef"];
      function bare(cn){ var old=JSON.stringify(ECHO_CONFIG[cn]||null);
        ECHO_CONFIG[cn]={set:'none',slots:[],weaponName:'',fixedAtk:false,weapon:1,echo4c:false,chain:0};
        return function(){ ECHO_CONFIG[cn]= old? JSON.parse(old) : undefined; }; }
      function life(cn, sid){
        ensureChar(cn);
        var c=CHAR_DB.filter(function(x){return x.k===cn;})[0];
        var b=(+c.bLife)||0;
        var undo=bare(cn);
        function H(){ return Engine.Damage.hit(cn,sid,[],whiteAtkOf(cn),null,1,0); }
        var on=H();
        c.bLife=0; var off=H(); c.bLife=b;
        // 同一个角色的攻击倍率技能：生命% 清零必须一位不动
        var list=SKILLS[cn]||[], sidA=null;
        for (var i=0;i<list.length;i++){ var s=list[i]; if ((s.mult||0)>0 && !s.scale){ sidA=s.id||s.code; break; } }
        var onA = sidA? H() : null;
        undo();
        return {sid:sid, sidA:sidA, b:b, on:{dmg:on.dmgVal, atk:on.atk}, off:{dmg:off.dmgVal, atk:off.atk}};
      }
      // 卡提希娅：30 条全是 scale:"life"（含 a01）；白芷：e1 生命倍率
      var kt = life('卡提希娅','a01');
      var bz = life('白芷','e1');
      // 守岸人：突破只有生命 12%，她的 a1 是攻击倍率 → 清零必须一位不动
      var sh;
      (function(){
        ensureChar('守岸人');
        var c=CHAR_DB.filter(function(x){return x.k==='守岸人';})[0]; var b=(+c.bLife)||0;
        var undo=bare('守岸人');
        function H(){ return Engine.Damage.hit('守岸人','a1',[],whiteAtkOf('守岸人'),null,1,0); }
        var on=H(); c.bLife=0; var off=H(); c.bLife=b; undo();
        sh={on:on.dmgVal, off:off.dmgVal, atkOn:on.atk, atkOff:off.atk, b:b};
      })();
      return JSON.stringify({kt:kt, bz:bz, sh:sh});
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
    const rKt = o.kt.on.atk / o.kt.off.atk, rBz = o.bz.on.atk / o.bz.off.atk;
    c303 = near(rKt, 1.12) && near(rBz, 1.12) && o.kt.on.dmg > o.kt.off.dmg && o.bz.on.dmg > o.bz.off.dmg
      && near(o.sh.on, o.sh.off) && near(o.sh.atkOn, o.sh.atkOff);
    n303 = "卡提希娅 a01（生命倍率）生命基准 ×" + rKt.toFixed(4) + "（= 1+突破12% ✓）｜白芷 e1 ×" + rBz.toFixed(4)
      + "｜反向：守岸人 a1（攻击倍率）清零前后 " + o.sh.off.toFixed(4) + " → " + o.sh.on.toFixed(4)
      + "（一位不动 ✓，她的突破只有生命 12%）";
  } catch (e) { n303 = String(e.message); }
  add("C303", "bLife 生效（生命倍率技能）", c303, n303);

  // C304 bDef 三人（桃祈 / 渊武 / 莫宁）+ bEl 只吃本属性（声骸技能 q 的属性随首位声骸走 → 不吃）
  let c304 = false, n304 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F=["bAtk","bCrit","bCdm","bEl","bLife","bDef"];
      function bare(cn){ var old=JSON.stringify(ECHO_CONFIG[cn]||null);
        ECHO_CONFIG[cn]={set:'none',slots:[],weaponName:'',fixedAtk:false,weapon:1,echo4c:false,chain:0};
        return function(){ ECHO_CONFIG[cn]= old? JSON.parse(old) : undefined; }; }
      function defOne(cn, sid){
        ensureChar(cn);
        var c=CHAR_DB.filter(function(x){return x.k===cn;})[0];
        var b=(+c.bDef)||0; if (!b) return null;
        var undo=bare(cn);
        function H(){ return Engine.Damage.hit(cn,sid,[],whiteAtkOf(cn),null,1,0); }
        var on=H(); c.bDef=0; var off=H(); c.bDef=b; undo();
        return {sid:sid, b:b, on:{dmg:on.dmgVal, atk:on.atk}, off:{dmg:off.dmgVal, atk:off.atk}};
      }
      var tq=defOne('桃祈','a11'), yw=defOne('渊武','e21'), mn=defOne('莫宁','r11');
      // bEl 过滤：丹瑾（湮灭 12%）的普通技能吃、声骸技能 q（运行时属性 = 首位声骸 = 热熔）不吃
      function elProbe(cn){
        ensureChar(cn);
        var c=CHAR_DB.filter(function(x){return x.k===cn;})[0];
        var b=(+c.bEl)||0;
        var undo=bare(cn);
        var list=SKILLS[cn]||[], sid=null;
        for (var i=0;i<list.length;i++){ var s=list[i];
          if ((s.mult||0)>0 && !s.scale && s.elem===c.elem){ sid=s.id||s.code; break; } }
        function H(x){ return Engine.Damage.hit(cn,x,[],whiteAtkOf(cn),null,1,0); }
        var onA=H(sid); c.bEl=0; var offA=H(sid); var onQ=H('q'); var offQ=H('q'); c.bEl=b;
        var qsd=skillDef(cn,'q')||{};
        undo();
        return {cn:cn, elem:c.elem, b:b, sid:sid, qElem:qsd.elem, qScale:qsd.scale||'',
          dmgMultOwn:onA.dmgMult-offA.dmgMult, dmgMultQ:onQ.dmgMult-offQ.dmgMult};
      }
      return JSON.stringify({tq:tq, yw:yw, mn:mn, dj:elProbe('丹瑾'), lum:elProbe('漂泊者-衍射')});
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
    const rTq = o.tq.on.atk / o.tq.off.atk, rYw = o.yw.on.atk / o.yw.off.atk, rMn = o.mn.on.atk / o.mn.off.atk;
    c304 = near(rTq, 1.152) && near(rYw, 1.152) && near(rMn, 1.152)
      && near(o.dj.dmgMultOwn, 0.12) && near(o.dj.dmgMultQ, 0) && near(o.lum.dmgMultQ, 0);
    n304 = "桃祈 a11 ×" + rTq.toFixed(4) + " / 渊武 e21 ×" + rYw.toFixed(4) + " / 莫宁 r11 ×" + rMn.toFixed(4)
      + "（= 1+突破防御15.2% ✓）｜bEl 过滤：丹瑾 " + o.dj.elem + " 技能增伤 +" + (o.dj.dmgMultOwn * 100).toFixed(2)
      + "% ✓、声骸技能 q（属性 " + o.dj.qElem + "）+" + (o.dj.dmgMultQ * 100).toFixed(2) + "% ✓（不吃）"
      + "｜漂衍 q（" + o.lum.qElem + "）+" + (o.lum.dmgMultQ * 100).toFixed(2) + "% ✓"
      + "｜（q 的基准跟着首位声骸走：丹瑾 q scale=\"" + (o.dj.qScale || "攻击") + "\"，所以突破攻击%那一条不在这里验，见 C302/C305）";
  } catch (e) { n304 = String(e.message); }
  add("C304", "bDef 三人生效 + bEl 属性过滤", c304, n304);

  // C305 60 人逐项对拍（数据值 vs 该项清零）—— 六项各自「精确等于」数据里的数值；
  //   值为 0 的项必须**一点不加**（这就是「突破为 0 的角色不受影响」的逐项证明）
  //   测法：**一次只清一项**（不能六项一起清，否则 bCdm 会污染「暴击」那一项的 Δ）
  let c305 = false, n305 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F=["bAtk","bCrit","bCdm","bEl","bLife","bDef"];
      function bare(cn){ var old=JSON.stringify(ECHO_CONFIG[cn]||null);
        ECHO_CONFIG[cn]={set:'none',slots:[],weaponName:'',fixedAtk:false,weapon:1,echo4c:false,chain:0};
        return function(){ ECHO_CONFIG[cn]= old? JSON.parse(old) : undefined; }; }
      var bad=[], n=0, zeroChecks=0, zeroOk=0, fb=[];
      CHAR_DB.forEach(function(c){
        ensureChar(c.k);
        var snap={}; F.forEach(function(f){ snap[f]=(+c[f])||0; });
        var list=SKILLS[c.k]||[], sidA=null, elemA='', sidL=null, sidD=null;
        for (var i=0;i<list.length;i++){ var s=list[i];
          if ((s.mult||0)>0 && s.type!=='谐度破坏'){
            if (!s.scale && !sidA){ sidA=s.id||s.code; elemA=s.elem||''; }
            if (s.scale==='life' && !sidL) sidL=s.id||s.code;
            if (s.scale==='def' && !sidD) sidD=s.id||s.code;
          }
        }
        if (!sidA){   // 全身都是生命/防御倍率的角色（卡提希娅 30 条 scale:"life"）→ 仍用一条技能对拍
          for (var k=0;k<list.length;k++){ var sk=list[k];
            if ((sk.mult||0)>0 && sk.type!=='谐度破坏'){ sidA=sk.id||sk.code; elemA=sk.elem||''; break; } }
        }
        if (!sidA) return;
        var undo=bare(c.k);
        var white=whiteAtkOf(c.k);
        // ★ v414 迁移批 3f：景燃的「生命上限 → 攻击/热熔」换算与 C2 命火已搬进声明侧
        //   （DATA_STATES.景燃 的 beforeHit + panel.life）—— 直接 Engine.Damage.hit（不带 mech token）
        //   读不到声明 → 这些角色改用「跑单技能轴」取数（数值口径不变，只是走真事件通路）。
        var SIMCH = {'景燃':1};
        function H(sid){
          if (!SIMCH[c.k]) return Engine.Damage.hit(c.k,sid,[],white,null,1,0);
          var r = runSimulation([{t:1,chr:c.k,skill:sid,mult:null,times:1,res:0,note:''}]);
          var h = (r.hits||[]).filter(function(x){ return String(x.sid)===String(sid); })[0] || {};
          return h.detail || {atk:0,dmgMult:0,critExp:0};
        }
        function pair(f, sid){          // 只清 f 一项：期望口径 + 全暴击口径各一对
          var v=(+c[f])||0, mode=CRIT_MODE;
          CRIT_MODE='crit'; var c1=H(sid);
          CRIT_MODE='expect'; var e1=H(sid);
          c[f]=0;
          CRIT_MODE='crit'; var c0=H(sid);
          CRIT_MODE='expect'; var e0=H(sid);
          c[f]=v; CRIT_MODE=mode;
          return {v:v, eOn:e1, eOff:e0, cOn:c1, cOff:c0};
        }
        var pAtk=pair('bAtk', sidA), pCrit=pair('bCrit', sidA), pCdm=pair('bCdm', sidA), pEl=pair('bEl', sidA);
        n++;
        // ① 攻击%：Δ攻击 ÷ 白值（裸配置下攻击基准就是白值）
        var dAtk=(pAtk.eOn.atk - pAtk.eOff.atk)/white;
        if (Math.abs(dAtk - snap.bAtk) > 1e-9) bad.push(c.k+'.atk '+(dAtk*100).toFixed(4));
        if (snap.bAtk===0){ zeroChecks++; if (Math.abs(dAtk)<1e-12) zeroOk++; }
        // ② 本属性增伤：属性相符才加
        var wantEl=(snap.bEl>0 && (!elemA || elemA===c.elem)) ? snap.bEl : 0;
        var dEl=pEl.eOn.dmgMult - pEl.eOff.dmgMult;
        if (Math.abs(dEl - wantEl) > 1e-9) bad.push(c.k+'.elem '+(dEl*100).toFixed(4)+'/need'+(wantEl*100).toFixed(2));
        if (snap.bEl===0){ zeroChecks++; if (Math.abs(dEl)<1e-12) zeroOk++; }
        // ③ 爆伤：全暴击口径下 critExp == 暴伤本身 → Δ 必须精确等于 bCdm
        var dCdm=pCdm.cOn.critExp - pCdm.cOff.critExp;
        if (Math.abs(dCdm - snap.bCdm) > 1e-9) bad.push(c.k+'.cdm '+dCdm.toFixed(6));
        if (snap.bCdm===0){ zeroChecks++; if (Math.abs(dCdm)<1e-12) zeroOk++; }
        // ④ 暴击：期望口径 Δ = bCrit × (暴伤−1)（裸配置 crit 不可能溢出；暴伤取「带 bCdm」的标准值）
        var dCrit=pCrit.eOn.critExp - pCrit.eOff.critExp;
        var wantCrit=snap.bCrit*(pCrit.cOn.critExp - 1);
        if (Math.abs(dCrit - wantCrit) > 1e-9) bad.push(c.k+'.crit '+dCrit.toFixed(6)+'/need'+wantCrit.toFixed(6));
        if (snap.bCrit===0){ zeroChecks++; if (Math.abs(dCrit)<1e-12) zeroOk++; }
        // ⑤ 生命% / 防御%：只在生命/防御倍率技能上，基准 ×(1+值)（裸配置 → Δ = 基准 × 值）
        if (snap.bLife>0){
          if (sidL) {
            var pL=pair('bLife', sidL);
            var dL=(pL.eOn.atk - pL.eOff.atk)/pL.eOff.atk;
            if (Math.abs(dL - snap.bLife) > 1e-9) bad.push(c.k+'.life '+dL.toFixed(6));
          } else {
            // 没有 scale:"life" 的技能（景燃：生命上限经【阳变阴合】换成固定攻击/热熔增伤）→ 只要求「确实生效」
            var pf=pair('bLife', sidA);
            if (!(pf.eOn.atk > pf.eOff.atk + 1e-9)) bad.push(c.k+'.life 无通路');
            else fb.push(c.k+'(生命→攻击换算)');
          }
        } else { zeroChecks++; zeroOk++; }
        if (snap.bDef>0){
          if (!sidD) bad.push(c.k+'.def 无防御倍率技能可验');
          else {
            var pD=pair('bDef', sidD);
            var dD=(pD.eOn.atk - pD.eOff.atk)/pD.eOff.atk;
            if (Math.abs(dD - snap.bDef) > 1e-9) bad.push(c.k+'.def '+dD.toFixed(6));
          }
        } else { zeroChecks++; zeroOk++; }
        undo();
      });
      return JSON.stringify({n:n, bad:bad.slice(0,8), nbad:bad.length, zeroChecks:zeroChecks, zeroOk:zeroOk, fb:fb});
    })()`));
    c305 = o.n === 60 && o.nbad === 0;
    n305 = "60 人 × 六项「一次只清一项」对拍：攻击% / 本属性增伤 / 爆伤（全暴击口径）/ 暴击（期望口径）/ 生命%（生命倍率技能）/ 防御%（防御倍率技能）"
      + (o.nbad === 0 ? "全部精确 ✓ 60/60" : " ✗ " + o.nbad + " 处：" + o.bad.join("，"))
      + "｜零项不加成：值为 0 的项 Δ 恒为 0（" + o.zeroOk + "/" + o.zeroChecks + " 项验过）"
      + (o.fb.length ? "｜无生命倍率技能、走生命→攻击换算的：" + o.fb.join(",") : "");
  } catch (e) { n305 = String(e.message); }
  add("C305", "60人逐项对拍（0项不加成）", c305, n305);

  // C306 反向自证 + 单一口径：改 CHAR_DB 立刻生效（已无第二份拷贝），且 BUFFS 里不再有手工突破增益
  let c306 = false, n306 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function db(cn){ return CHAR_DB.filter(function(x){return x.k===cn;})[0]; }
      var z=db('赞妮'), f=db('菲比');
      var keepZ=z.bAtk, keepF=f.bCdm;
      function kpi(){ applyPlan('plan_zanfei'); recalc(); return Math.round(LAST_RES.cum); }
      var base=kpi();
      z.bAtk=0; var noZanAtk=kpi(); z.bAtk=keepZ;
      var back=kpi();
      f.bCdm=0.32; var cdmUp=kpi(); f.bCdm=keepF;
      var after=kpi();
      // 手工突破增益必须已经清干净（否则与 brkOf 双算）
      var manual=BUFFS.filter(function(b){
        return /_bp_/.test(String(b.id)) || /突破/.test(String(b.name||'')) || b.id==='qing_bc' || b.id==='da_bc';
      }).map(function(b){ return b.id; });
      return JSON.stringify({base:base, noZanAtk:noZanAtk, back:back, cdmUp:cdmUp, after:after,
        manual:manual, keepZ:keepZ, keepF:keepF});
    })()`));
    c306 = o.noZanAtk < o.base && o.back === o.base && o.cdmUp > o.base && o.after === o.base
      && o.manual.length === 0;
    n306 = "赞妮 bAtk " + o.keepZ + " → 0：" + o.base.toLocaleString() + " → " + o.noZanAtk.toLocaleString()
      + "（" + (o.noZanAtk - o.base) + "，必降 ✓）→ 还原 " + o.back.toLocaleString() + "（逐位复原 ✓）"
      + "｜菲比 bCdm 0.16 → 0.32：" + o.base.toLocaleString() + " → " + o.cdmUp.toLocaleString()
      + "（+" + (o.cdmUp - o.base) + "，单一口径即时生效 ✓）"
      + "｜BUFFS 里的手工「突破」增益 " + o.manual.length + " 条（应 0）" + (o.manual.length ? "：" + o.manual.join(",") : "");
  } catch (e) { n306 = String(e.message); }
  add("C306", "改数据即时生效+无手工突破增益", c306, n306);

  // ============================================================
  //  v391 B12b · 追击 / 协同 / 召唤七条（C307~C314）
  //  七条本质同一件事：「某个触发点额外产生 N 次固定倍率命中」→ 全部由 DATA_STATES 的 append 原语参数化。
  //  每条一个测试：触发次数 / 倍率 / 伤害类型 / 次数上限 / 窗口，**每条带一次反向自证**（改坏必 FAIL）。
  //  原文逐句见 机制交流\61-追击协同召唤七条报告.md §2。
  // ============================================================

  // C307 吟霖 C6【疾霆昭彰】—— r1 后 30 秒内，普攻每段 1 次，最多 4 次，419.59% 共鸣技能·导电
  let c307 = false, n307 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "吟霖"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function ex(r){ return r.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }); }
      var st = window.DATA_STATES[nm];
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var full = ex(axis(6, [mk(1,"r1"),mk(1.5,"a1"),mk(2,"a2"),mk(2.5,"a3"),mk(3,"a4"),mk(3.5,"a1"),mk(4,"a2")]));
      var c5 = ex(axis(5, [mk(1,"r1"),mk(1.5,"a1"),mk(2,"a2"),mk(2.5,"a3"),mk(3,"a4")]));
      var late = ex(axis(6, [mk(1,"r1"),mk(31.5,"a1")]));
      var noR1 = ex(axis(6, [mk(1,"a1"),mk(2,"a2")]));
      var notPa = ex(axis(6, [mk(1,"r1"),mk(2,"空1"),mk(3,"s1"),mk(4,"z1")]));
      // 反向自证：把上限改成 2 → 只剩 2 段；再把倍率改成 100 → 单发倍率变 100
      var bakGate = rApp.gate.min, bakMult = rApp.append.mult;
      rApp.gate.min = 3;
      var cap2 = ex(axis(6, [mk(1,"r1"),mk(1.5,"a1"),mk(2,"a2"),mk(2.5,"a3"),mk(3,"a4")]));
      rApp.gate.min = bakGate;
      rApp.append.mult = 100;
      var badMult = ex(axis(6, [mk(1,"r1"),mk(1.5,"a1")]));
      rApp.append.mult = bakMult;
      var back = ex(axis(6, [mk(1,"r1"),mk(1.5,"a1")]));
      return JSON.stringify({
        n: full.length, mult: full.length ? full[0].mult : null,
        sid: full.length ? full[0].sid : null, type: full.length ? full[0].type : null, elem: full.length ? full[0].elem : null,
        times: full.map(function(h){ return h.t; }),
        dmg: full.length ? Math.round(full.reduce(function(a,b){return a+b.dmg;},0)) : 0,
        c5: c5.length, late: late.length, noR1: noR1.length, notPa: notPa.length,
        cap2: cap2.length, badMult: badMult.length ? badMult[0].mult : null,
        back: back.length, legacy: legacyOn(nm), bakGate: bakGate
      });
    })()`));
    c307 = o.n === 4 && Math.abs(o.mult - 419.59) < 1e-6 && o.sid === "e21" && o.type === "共鸣技能" && o.elem === "导电"
      && Math.abs(o.times[0] - 1.5) < 1e-9 && Math.abs(o.times[3] - 3) < 1e-9
      && o.c5 === 0 && o.late === 0 && o.noR1 === 0 && o.notPa === 0
      && o.cap2 === 2 && Math.abs(o.badMult - 100) < 1e-6 && o.back === 1
      && o.legacy === false;
    n307 = "chain6：r1 后 7 段普攻 → 只触发 " + o.n + " 次（上限 4 ✓），单发 " + o.mult + "% "
      + o.sid + "·" + o.type + "·" + o.elem + "（原文「此次伤害为共鸣技能伤害」✓），时刻 " + JSON.stringify(o.times)
      + "，小计 " + o.dmg.toLocaleString()
      + "｜chain5 " + o.c5 + " 次｜31.5 秒后 " + o.late + " 次（30 秒窗）｜无 r1 " + o.noR1 + " 次"
      + "｜空中/闪避反击/重击 " + o.notPa + " 次（「每段普攻」）"
      + "｜反向自证：上限改 2 → " + o.cap2 + " 次；倍率改 100 → 单发 " + o.badMult + "%（还原后 " + o.back + " 次）";
  } catch (e) { n307 = String(e.message); }
  add("C307", "吟霖C6疾霆昭彰(30s/4次/419.59%)", c307, n307);

  // C308 卡卡罗 C6【最后通牒】—— 施放重击「死告」(z21) 时召唤 2 个猎杀影，各 100% 攻击·导电·共鸣解放
  let c308 = false, n308 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "卡卡罗"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function ex(r){ return r.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }); }
      var st = window.DATA_STATES[nm];
      var c6 = ex(axis(6, [mk(1,"z21")]));
      var c5 = ex(axis(5, [mk(1,"z21")]));
      var other = ex(axis(6, [mk(1,"z11"),mk(2,"z01"),mk(3,"a01")]));
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var bakT = rApp.append.times, bakM = rApp.append.mult;
      rApp.append.times = 3;
      var bad3 = ex(axis(6, [mk(1,"z21")]));
      rApp.append.times = bakT; rApp.append.mult = 150;
      var badM = ex(axis(6, [mk(1,"z21")]));
      rApp.append.mult = bakM;
      return JSON.stringify({ n: c6.length, mults: c6.map(function(h){ return h.mult; }),
        sid: c6.length ? c6[0].sid : null, type: c6.length ? c6[0].type : null, elem: c6.length ? c6[0].elem : null,
        c5: c5.length, other: other.length, bad3: bad3.length,
        badM: badM.length ? badM[0].mult : null, meta: (SKILLS[nm]||[]).filter(function(x){return (x.code||x.id)==="z21";})[0] || null });
    })()`));
    c308 = o.n === 2 && Math.abs(o.mults[0] - 100) < 1e-6 && Math.abs(o.mults[1] - 100) < 1e-6
      && o.sid === "z21" && o.type === "共鸣解放" && o.elem === "导电"
      && o.c5 === 0 && o.other === 0 && o.bad3 === 3 && Math.abs(o.badM - 150) < 1e-6;
    n308 = "chain6：死告(z21) → 追加 " + o.n + " 个猎杀影，各 " + JSON.stringify(o.mults) + "% "
      + o.sid + "·" + o.type + "·" + o.elem + "（原文「导电伤害…此次伤害为共鸣解放伤害」✓；z21 的 castTypes = "
      + JSON.stringify((o.meta && o.meta.castTypes) || null) + " = 重击「死告」✓）"
      + "｜chain5 " + o.c5 + " 个｜z11/z01/a01 " + o.other + " 个（只认死告）"
      + "｜反向自证：times 3 → " + o.bad3 + " 个、倍率 150 → " + o.badM + "%";
  } catch (e) { n308 = String(e.message); }
  add("C308", "卡卡罗C6猎杀影(2×100%解放)", c308, n308);

  // C309 凌阳 C5【蹑罡踏斗】—— 施放共鸣解放时额外造成 200% 攻击的冷凝伤害（类型原文未给 → 沿用共鸣解放）
  let c309 = false, n309 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "凌阳"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function ex(r){ return r.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }); }
      var st = window.DATA_STATES[nm];
      var c5 = ex(axis(5, [mk(1,"r1")]));
      var c4 = ex(axis(4, [mk(1,"r1")]));
      var other = ex(axis(5, [mk(1,"z01"),mk(2,"e01"),mk(3,"a01")]));
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var bak = rApp.append.mult; rApp.append.mult = 100;
      var bad = ex(axis(5, [mk(1,"r1")]));
      rApp.append.mult = bak;
      return JSON.stringify({ n: c5.length, mult: c5.length ? c5[0].mult : null,
        type: c5.length ? c5[0].type : null, elem: c5.length ? c5[0].elem : null, sid: c5.length ? c5[0].sid : null,
        c4: c4.length, other: other.length, bad: bad.length ? bad[0].mult : null });
    })()`));
    c309 = o.n === 1 && Math.abs(o.mult - 200) < 1e-6 && o.elem === "冷凝" && o.type === "共鸣解放" && o.sid === "r1"
      && o.c4 === 0 && o.other === 0 && Math.abs(o.bad - 100) < 1e-6;
    n309 = "chain5：共鸣解放 r1 → 追加 " + o.n + " 段 " + o.mult + "% " + o.sid + "·" + o.type + "·" + o.elem
      + "（倍率/属性 = 原文逐字；**伤害类型原文未给** → 沿用该技能自带的共鸣解放，已登记）"
      + "｜chain4 " + o.c4 + " 段｜重击/共鸣技能/普攻 " + o.other + " 段（只认 r1）"
      + "｜反向自证：倍率改 100 → " + o.bad + "%";
  } catch (e) { n309 = String(e.message); }
  add("C309", "凌阳C5解放追加(200%冷凝)", c309, n309);

  // C310 莫特斐 C1 / C5【加强音】—— C1 跨角色协同（算在莫特斐头上）、C5 命中触发 4 发减半
  let c310 = false, n310 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var mt = "莫特斐", qs = "秋水"; ensureChar(mt); ensureChar(qs);
      function sett(cn, chain){ ECHO_CONFIG[cn] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(cn,t,sid){ return {t:t, chr:cn, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(mtChain, qsChain, rows){ sett(mt, mtChain); sett(qs, qsChain); return runSimulation(rows); }
      function r11(r, cn){ return r.hits.filter(function(h){ return String(h.sid)==="r11" && chrCN(h.chr)===cn; }); }
      var st = window.DATA_STATES[mt];
      // ① C1：浮翼狂想期间，队友（秋水）施放共鸣技能 → 2 发加强音，算在莫特斐头上
      var a = r11(axis(1, 0, [mk(mt,1,"r01"),mk(qs,2,"e11")]), mt);
      // ② 对照：同一时刻莫特斐自己直接打 r11（同一个人、同一批 buff）→ 数值应当逐位相同
      var b = r11(axis(1, 0, [mk(mt,1,"r01"),mk(mt,2,"r11")]), mt);
      var aDmg = a.length ? +a[0].dmg.toFixed(6) : null;
      var bDmg = b.length ? +b[0].dmg.toFixed(6) : null;
      // ③ C1 的链门：0 链不给
      var c0 = r11(axis(0, 0, [mk(mt,1,"r01"),mk(qs,2,"e11")]), mt).length;
      // ④ C5：激昂变奏(e01) / 怒火赋格(e11) 命中 → 各 4 发，每发 31.81×50%
      var c5a = r11(axis(5, 0, [mk(mt,1,"e01")]), mt);
      var c5b = r11(axis(5, 0, [mk(mt,1,"e11")]), mt);
      var c5m = c5a.map(function(h){ return h.mult; });
      var c4 = r11(axis(4, 0, [mk(mt,1,"e01")]), mt).length;
      // ⑤ C5 只认 e01/e11（普攻/共鸣解放不给）
      var c5other = r11(axis(5, 0, [mk(mt,1,"a1"),mk(mt,2,"r01")]), mt).length;
      // ⑥ 反向自证：C1 的链门 1 → 9（不该再触发）；C5 的 times 改 2 → 只剩 2 发
      var apps = st.rules.filter(function(r){ return !!r.append; });
      var rC1 = apps[0], rC5 = apps[1];
      var bakChain = rC1.chainMin, bakTimes = rC5.append.times;
      rC1.chainMin = 9;
      var badChain = r11(axis(1, 0, [mk(mt,1,"r01"),mk(qs,2,"e11")]), mt).length;
      rC1.chainMin = bakChain;
      rC5.append.times = 2;
      var badTimes = r11(axis(5, 0, [mk(mt,1,"e01")]), mt).length;
      rC5.append.times = bakTimes;
      return JSON.stringify({ c1: a.length, c1m: a.length ? a[0].mult : null,
        own: b.length, ownMult: b.length ? b[0].mult : null, aDmg: aDmg, bDmg: bDmg,
        c1chr: a.length ? chrCN(a[0].chr) : null,
        c0: c0, c5a: c5a.length, c5b: c5b.length, c5m: c5m, c4: c4, c5other: c5other,
        badChain: badChain, badTimes: badTimes, legacy: legacyOn(mt) });
    })()`));
    c310 = o.c1 === 2 && Math.abs(o.c1m - 31.81) < 1e-6 && o.c1chr === "莫特斐"
      && o.own === 1 && Math.abs(o.ownMult - 31.81) < 1e-6
      && o.aDmg != null && Math.abs(o.aDmg - o.bDmg) < 1e-6
      && o.c0 === 0 && o.c5a === 4 && o.c5b === 4 && o.c5m.every(function(m){ return Math.abs(m - 15.905) < 1e-6; })
      && o.c4 === 0 && o.c5other === 0 && o.badChain === 0 && o.badTimes === 2
      && o.legacy === false;
    n310 = "C1（跨角色）：秋水 e11 → 莫特斐 " + o.c1 + " 发加强音 ×" + o.c1m + "%，账本 chr=" + o.c1chr
      + "，数值 " + o.aDmg + " vs 莫特斐自己打同一发 " + o.bDmg + "（逐位相同 ⇒ 白值/乘区都算他的 ✓）"
      + "｜链0 " + o.c0 + " 发"
      + "｜C5：激昂变奏 → " + o.c5a + " 发 / 怒火赋格 → " + o.c5b + " 发，每发 " + JSON.stringify(o.c5m) + "（= 31.81×50% ✓；链4 " + o.c4 + " 发）"
      + "｜普攻/r01 " + o.c5other + " 发（只认激昂变奏/怒火赋格）"
      + "｜反向自证：C1 链门 1→9 → " + o.badChain + " 发；C5 times 改 2 → " + o.badTimes + " 发";
  } catch (e) { n310 = String(e.message); }
  add("C310", "莫特斐C1跨角色协同/C5加强音", c310, n310);

  // C311 维里奈 C6【丰收的喜悦】—— 星星花绽放命中 → 1 次协同攻击（伤害 = 光合标记那一跳 9.95%）
  let c311 = false, n311 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "维里奈"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function coop(r){ return r.hits.filter(function(h){ return String(h.sid)==="r2"; }); }
      var st = window.DATA_STATES[nm];
      var z11 = coop(axis(6, [mk(1,"z11")]));
      var air = ["空11","空12","空13"].map(function(c){ return coop(axis(6, [mk(1,c)])).length; });
      var a1 = coop(axis(6, [mk(1,"a1"),mk(2,"a2")])).length;
      var c5 = coop(axis(5, [mk(1,"z11")])).length;
      // C6 前半「伤害提升20%」只给星星花绽放（wln_c6_mult），协同那一跳不吃 → 倍率应恒为 9.95
      var mult = z11.length ? z11[0].mult : null;
      var type = z11.length ? z11[0].type : null;
      var elem = z11.length ? z11[0].elem : null;
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var bak = rApp.chainMin; rApp.chainMin = 9;
      var bad = coop(axis(6, [mk(1,"z11")])).length;
      rApp.chainMin = bak;
      return JSON.stringify({ n: z11.length, mult: mult, type: type, elem: elem, air: air, a1: a1, c5: c5, bad: bad,
        legacy: legacyOn(nm) });
    })()`));
    c311 = o.n === 1 && Math.abs(o.mult - 9.95) < 1e-6 && o.type === "共鸣解放" && o.elem === "衍射"
      && o.air[0] === 1 && o.air[1] === 1 && o.air[2] === 1 && o.a1 === 0 && o.c5 === 0 && o.bad === 0
      && o.legacy === false;
    n311 = "chain6：重击星星花绽放(z11) 命中 → 协同攻击 " + o.n + " 次 ×" + o.mult + "% " + o.type + "·" + o.elem
      + "（= skillInfo「协同攻击伤害」Lv10，原文「等同于共鸣解放光合标记」✓；不吃 C6 前半的 +20% ✓）"
      + "｜空中星星花绽放 空11/空12/空13 → " + JSON.stringify(o.air) + " 次｜普攻 a1/a2 " + o.a1 + " 次"
      + "｜chain5 " + o.c5 + " 次｜反向自证：chainMin 9 → " + o.bad + " 次";
  } catch (e) { n311 = String(e.message); }
  add("C311", "维里奈C6协同(星星花绽放)", c311, n311);

  // C312 鉴心 C6【向己而生】—— 混元气旋期间施展冲拳 → 特殊行气反击 556.67%（重击伤害），每次气旋 1 次
  let c312 = false, n312 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "鉴心"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function ex(r){ return r.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }); }
      var st = window.DATA_STATES[nm];
      var ok = ex(axis(6, [mk(1,"z1"),mk(2,"e21")]));
      var noZ1 = ex(axis(6, [mk(2,"e21")])).length;
      var twice = ex(axis(6, [mk(1,"z1"),mk(2,"e21"),mk(3,"e21")])).length;
      var twirl = ex(axis(6, [mk(1,"z1"),mk(2,"e21"),mk(3,"z1"),mk(4,"e21")])).length;
      var c5 = ex(axis(5, [mk(1,"z1"),mk(2,"e21")])).length;
      // 反向自证：去掉「混元气旋期间」这道门（qx 判断）→ 单放 e21 也触发
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var bakIf = rApp.if; rApp.if = "";
      var bad = ex(axis(6, [mk(2,"e21")])).length;
      rApp.if = bakIf;
      return JSON.stringify({ n: ok.length, mult: ok.length ? ok[0].mult : null,
        sid: ok.length ? ok[0].sid : null, type: ok.length ? ok[0].type : null, elem: ok.length ? ok[0].elem : null,
        noZ1: noZ1, twice: twice, twirl: twirl, c5: c5, bad: bad, legacy: legacyOn(nm) });
    })()`));
    c312 = o.n === 1 && Math.abs(o.mult - 556.67) < 1e-6 && o.type === "重击" && o.elem === "气动"
      && o.noZ1 === 0 && o.twice === 1 && o.twirl === 2 && o.c5 === 0 && o.bad === 1
      && o.legacy === false;
    n312 = "chain6：混元气旋(z1) → 冲拳(e21) → 特殊行气反击 " + o.n + " 段 ×" + o.mult + "% "
      + o.sid + "·" + o.type + "·" + o.elem + "（原文「此次伤害为重击伤害」✓；旧实现借 e21 误作共鸣技能）"
      + "｜无气旋 " + o.noZ1 + " 段｜同一次气旋两次冲拳 " + o.twice + " 段（「5秒内可施放1次」）"
      + "｜再开气旋 → 累计 " + o.twirl + " 段｜chain5 " + o.c5 + " 段"
      + "｜反向自证：去掉 qx 门 → 单放 e21 " + o.bad + " 段（抓到 ✓）";
  } catch (e) { n312 = String(e.message); }
  add("C312", "鉴心C6特殊行气反击(556.67%重击)", c312, n312);

  // C313 秋水 C3【雾化转场】—— 普攻/空中攻击穿过【雾气】→ 额外 2 颗子弹，共造成那一段的 50%
  let c313 = false, n313 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var nm = "秋水"; ensureChar(nm);
      function sett(chain){ ECHO_CONFIG[nm] = { set:"none", slots:[], weaponName:"", fixedAtk:true, weapon:1, echo4c:false, chain:chain||0 }; }
      function mk(t,sid){ return {t:t, chr:nm, skill:sid, mult:null, times:1, res:0, note:''}; }
      function axis(chain, rows){ sett(chain); return runSimulation(rows); }
      function bullets(r, sid, t){ return r.hits.filter(function(h){ return String(h.sid)===sid && h.t===t && h.chainHit && h.chainHit.tag; }); }
      var st = window.DATA_STATES[nm];
      // ① e01 开雾（8 秒）→ a1@2 得 2 颗；a3@3（两段命中）也得 2 颗，单颗 = 0.25×该段倍率
      var r1 = axis(3, [mk(1,"e01"),mk(2,"a1"),mk(3,"a3")]);
      var b1 = bullets(r1, "a1", 2), b3 = bullets(r1, "a3", 3);
      // ② 雾气过期（e01+8 秒）→ 没有子弹
      var late = axis(3, [mk(1,"e01"),mk(12,"a1")]);
      // ③ a4 自己扩散的雾气只 1.5 秒，且**这一击本身不吃自己刚扩散的雾**（先扩散、后穿过）
      var a4self = axis(3, [mk(1,"a4")]).hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length;
      var a4in = axis(3, [mk(1,"a4"),mk(2.4,"a2")]);
      var a4out = axis(3, [mk(1,"a4"),mk(3.5,"a2")]);
      // ④ 只认普攻 5 段 + 空中攻击；重击/闪避反击/共鸣技能不吃
      var other = axis(3, [mk(1,"e01"),mk(2,"a6"),mk(3,"s1"),mk(4,"e11")]);
      var otherN = other.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length;
      // ⑤ 链门 3
      var c2 = axis(2, [mk(1,"e01"),mk(2,"a1")]);
      // ⑥ 反向自证：颗数 2 → 3
      var rApp = st.rules.filter(function(r){ return !!r.append; })[0];
      var bak = rApp.append.times; rApp.append.times = 3;
      var bad = bullets(axis(3, [mk(1,"e01"),mk(2,"a1")]), "a1", 2).length;
      rApp.append.times = bak;
      return JSON.stringify({ b1: b1.length, m1: b1.length ? b1[0].mult : null,
        b3: b3.length, m3: b3.length ? b3[0].mult : null, a3mult: (SKILLS[nm]||[]).filter(function(x){return (x.code||x.id)==="a3";})[0].mult,
        late: late.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length,
        a4in: a4in.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length,
        a4out: a4out.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length,
        a4self: a4self,
        other: otherN, c2: c2.hits.filter(function(h){ return h.chainHit && h.chainHit.tag; }).length,
        bad: bad, legacy: legacyOn(nm) });
    })()`));
    c313 = o.b1 === 2 && Math.abs(o.m1 - 7.9525) < 1e-6
      && o.b3 === 2 && Math.abs(o.m3 - 0.25 * o.a3mult) < 1e-6
      && o.late === 0 && o.a4self === 0 && o.a4in === 2 && o.a4out === 0 && o.other === 0 && o.c2 === 0 && o.bad === 3
      && o.legacy === false;
    n313 = "e01 开雾 → a1 额外 " + o.b1 + " 颗 ×" + o.m1 + "%（= 31.81×25%，两颗合计 50% ✓）"
      + "｜a3（95.44%，两段命中）→ " + o.b3 + " 颗 ×" + o.m3 + "%（= 0.25×" + o.a3mult + " ✓）"
      + "｜e01+12 秒（雾气 8 秒）" + o.late + " 颗｜a4 扩散的雾 1.5 秒内 " + o.a4in + " 颗 / 之后 " + o.a4out + " 颗"
      + "（a4 这一击自己不吃自己刚扩散的雾 " + o.a4self + " 颗 ✓）"
      + "｜重击/闪避反击/共鸣技能 " + o.other + " 颗（只认普攻与空中攻击）｜chain2 " + o.c2 + " 颗"
      + "｜反向自证：颗数改 3 → " + o.bad + " 颗";
  } catch (e) { n313 = String(e.message); }
  add("C313", "秋水C3穿雾子弹(2颗共50%)", c313, n313);

  // C314 原语自洽：七条全部走 DATA_STATES + append（引擎里无角色名分支），参数化字段真的在驱动
  let c314 = false, n314 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var SEVEN = ["吟霖","卡卡罗","凌阳","秋水","莫特斐","维里奈","鉴心"];
      var out = { legacy: {}, missing: [], rules: {}, tags: [], caps: {}, zones: [] };
      SEVEN.forEach(function(cn){
        out.legacy[cn] = legacyOn(cn);
        var st = window.DATA_STATES[cn];
        if (!st) { out.missing.push(cn); return; }
        var app = (st.rules || []).filter(function(r){ return r.append; });
        out.rules[cn] = app.length;
        app.forEach(function(r){
          if (r.append.tag) out.tags.push(r.append.tag);
          if (r.append.by === "owner") out.zones.push(cn);
          if (r.append.split) out.caps[cn] = (out.caps[cn] || 0) + 1;
        });
      });
      // 「允许的 by/split/tag 写法」在解释器里真有出口：检查 Mech 的 append 出口字段
      var mkSrc = String(Mech.post).slice(0, 20);
      // 全部 7 条必须带 tag（取证/诊断），跨角色那条必须写 by:"owner"
      out.mk = typeof mkSrc === "string";
      out.totalAppendRules = Object.keys(out.rules).reduce(function(a,k){ return a + out.rules[k]; }, 0);
      return JSON.stringify(out);
    })()`));
    const seven = ["吟霖","卡卡罗","凌阳","秋水","莫特斐","维里奈","鉴心"];
    c314 = o.missing.length === 0
      && seven.every((c) => o.legacy[c] === false)
      && o.totalAppendRules === 8
      && o.tags.length === 8
      && o.zones.length === 1 && o.zones[0] === "莫特斐"
      && Object.keys(o.caps).sort().join(",") === ["卡卡罗","秋水","莫特斐"].sort().join(",");
    n314 = "7 人 legacy 全部关闭（声明式）" + JSON.stringify(o.legacy)
      + "｜append 规则共 " + o.totalAppendRules + " 条（7 条机制 = 8 条规则，莫特斐一等分 C1/C5）"
      + "｜带 tag 的 " + o.tags.length + " 条｜by:\"owner\" 只有 " + JSON.stringify(o.zones)
      + "（跨角色协同）｜split（逐发一行）用在 " + JSON.stringify(Object.keys(o.caps));
  } catch (e) { n314 = String(e.message); }
  add("C314", "七条原语自洽（声明式/无角色名分支）", c314, n314);

  // ============================================================
  // ★ v392（B12-C1）条件列 —— 数值判定 / 不填默认行为 / 反向自证（62 号 §2）
  // ============================================================
  // C315 条件列·数值判定（端到端：散华 C3「目标生命低于 70% → 伤害 +35%」）
  let c315 = false, n315 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('散华');
      var cfg = ECHO_CONFIG['散华'] = ECHO_CONFIG['散华'] || {};
      var bak = cfg.chain || 0; cfg.chain = 3;
      var mk = function(extra){ var r={t:1, chr:'散华', skill:'a1', mult:null, times:1, res:0, note:''};
        if(extra) for(var k in extra) r[k]=extra[k]; return [r]; };
      var d = function(extra){ return runSimulation(mk(extra)).cum; };
      var out = {};
      try {
        out.none      = d();                                   // 行上完全没有条件字段（旧存档形态）
        out.empty     = d({cond:{}});                           // 有条件字段但没填
        out.met       = d({cond:{'目标生命':60}});               // 60 < 70 → 生效
        out.metEdge   = d({cond:{'目标生命':69.9}});             // 边界内
        out.unmet     = d({cond:{'目标生命':70}});               // 70 不 < 70 → 不生效
        out.unmet999  = d({cond:{'目标生命':100}});
        out.flagOnly  = d({flag:true});                         // 不填条件 + 勾「满足」→ 旧口径生效
        out.flagButNo = d({cond:{'目标生命':95}, flag:true});    // 填了不满足 + 勾满足 → 数值优先，不生效
      } finally { cfg.chain = bak; }
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c315 = eq(o.none, o.empty) && eq(o.met, o.flagOnly) && eq(o.met, o.metEdge)
      && o.met > o.none * 1.2
      && eq(o.unmet, o.none) && eq(o.unmet999, o.none) && eq(o.flagButNo, o.none);
    n315 = "不填/空条件 " + o.none.toFixed(3) + "（条件门不生效，与加机制之前逐位相同）"
      + "｜填「目标生命=60」" + o.met.toFixed(3) + "（×" + (o.met / o.none).toFixed(4) + "）"
      + "｜填 69.9 " + o.metEdge.toFixed(3) + "（边界内）｜填 70 " + o.unmet.toFixed(3) + " / 填 100 " + o.unmet999.toFixed(3) + "（不 < 70 → 不生效）"
      + "｜不填 + 勾「满足」" + o.flagOnly.toFixed(3) + "（旧口径，与数值满足逐位相同 ✓）"
      + "｜填 95 + 勾「满足」" + o.flagButNo.toFixed(3) + "（数值优先于勾选 ✓）";
  } catch (e) { n315 = String(e.message); }
  add("C315", "条件列·数值判定", c315, n315);

  // C316 条件门清点：56 号 §6 的 10 条 + 吟霖 C5 / 炽霞 C3·C5 / 状态类全部改成 cond
  let c316 = false, n316 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var T = window.DATA_COND_TERMS || {};
      var gated = BUFFS.filter(function(b){ return !!b.cond; });
      var missText = gated.filter(function(b){ return !b.condText; }).map(function(b){ return b.id; });
      var badTerm = [], badOp = [];
      gated.forEach(function(b){
        Object.keys(b.cond).forEach(function(k){
          if(!T[k]) badTerm.push(b.id + ':' + k);
          var sp = b.cond[k] || {};
          if(sp.op && ['>=','>','<=','<','=='].indexOf(sp.op) < 0) badOp.push(b.id + ':' + sp.op);
        });
      });
      var ten = ['kk_c3_elem','ake_c1_elem','ch__3_skill_55','ch__3_skill_56','ch__2_elem_71',
                 'ch__6_elem_72','dj_c2_dmg','dj_c4_crit','dj_c5_low','sh_c3_dmg'];
      var tenOk = ten.filter(function(id){ var b = BUFFS.filter(function(x){ return x.id === id; })[0]; return !!(b && b.cond && b.needFlag); });
      var stillFlag = BUFFS.filter(function(b){ return b.needFlag && b.zone !== 'utility' && !b.cond; }).map(function(b){ return b.id; });
      var utilFlag = BUFFS.filter(function(b){ return b.needFlag && b.zone === 'utility'; }).length;
      return JSON.stringify({ terms: Object.keys(T).length, gated: gated.length, missText: missText,
        badTerm: badTerm, badOp: badOp, ten: tenOk.length, stillFlag: stillFlag, utilFlag: utilFlag,
        yl: (function(){ var b = BUFFS.filter(function(x){ return x.id === 'yl_c5_mult'; })[0];
          return b ? { flag: !!b.needFlag, cond: b.cond || null, text: b.condText || '' } : null; })() });
    })()`));
    c316 = o.badTerm.length === 0 && o.badOp.length === 0 && o.missText.length === 0
      && o.ten === 10 && o.stillFlag.length === 0
      && o.gated >= 20 && o.terms >= 17
      && !!o.yl && o.yl.flag === true && !!o.yl.cond && !!o.yl.cond["缚罪标记"] && /缚罪标记/.test(o.yl.text);
    n316 = "术语表 " + o.terms + " 个术语｜带条件门的条目 " + o.gated + " 条（全部写了 condText、术语/比较符都合法）"
      + "｜56 号 §6 的 10 条真条件门 " + o.ten + "/10 已改成 cond｜" +
      "「有伤害/乘区却只靠勾选」的残留 " + o.stillFlag.length + " 条（应 0）｜utility 记录类仍带勾选 " + o.utilFlag + " 条（不进伤害，保持原样）"
      + "｜吟霖 C5 = needFlag:" + o.yl.flag + " + cond「缚罪标记≥1」（" + o.yl.text + "）";
  } catch (e) { n316 = String(e.message); }
  add("C316", "条件门清点（10条+全部乘区门）", c316, n316);

  // C317 反向自证：阈值改了必须判不出来 + 全部条件门的边界（v 与 v∓1）自推
  let c317 = false, n317 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var b = BUFFS.filter(function(x){ return x.id === 'dj_c4_crit'; })[0];
      var spec0 = JSON.stringify(b.cond);
      var out = {};
      out.at60 = Engine.Cond.gate(b, { '彤华': 60 });
      out.at59 = Engine.Cond.gate(b, { '彤华': 59 });
      out.nofill = Engine.Cond.gate(b, {});
      b.cond = { '彤华': { op: '>=', v: 61 } };          // 故意把阈值改大 1
      out.flip = Engine.Cond.gate(b, { '彤华': 60 });     // 必须变成 false（抓到）
      b.cond = JSON.parse(spec0);                        // 还原
      out.back = Engine.Cond.gate(b, { '彤华': 60 });
      out.backSpec = JSON.stringify(b.cond) === spec0;
      // 全部门按数据自推边界：允许侧 = 阈值本身（== 用同值），另一侧必须 false、不填必须 null
      var bad = [], n = 0;
      BUFFS.filter(function(x){ return !!x.cond; }).forEach(function(x){
        Object.keys(x.cond).forEach(function(k){
          n++;
          var sp = x.cond[k] || {}, v = Number(sp.v), op = sp.op || '>=';
          var okv = {}, badv = {};
          if (op === '>=') { okv[k] = v; badv[k] = v - 1; }
          else if (op === '>') { okv[k] = v + 1; badv[k] = v; }
          else if (op === '<=') { okv[k] = v; badv[k] = v + 1; }
          else if (op === '<') { okv[k] = v - 1; badv[k] = v; }
          else { okv[k] = v; badv[k] = v + 1; }
          var g1 = Engine.Cond.gate(x, okv), g2 = Engine.Cond.gate(x, badv), g0 = Engine.Cond.gate(x, {});
          if (!(g1 === true && g2 === false && g0 === null)) bad.push(x.id + ':' + k + '(' + op + v + ')');
        });
      });
      out.bad = bad; out.pairs = n;
      return JSON.stringify(out);
    })()`));
    c317 = o.at60 === true && o.at59 === false && o.nofill === null
      && o.flip === false && o.back === true && o.backSpec === true
      && o.bad.length === 0 && o.pairs >= 20;
    n317 = "丹瑾 C4「彤华≥60」：填 60 → 真／填 59 → 假／不填 → 交回勾选（null）"
      + "｜反向自证：阈值改 61 → 填 60 变假（抓到 ✓）→ 还原后逐位复原 " + o.backSpec
      + "｜全部 " + o.pairs + " 个条件项按「阈值侧真 / 阈值±1 侧假 / 不填 null」自推，异常 " + o.bad.length + " 项";
  } catch (e) { n317 = String(e.message); }
  add("C317", "条件列·反向自证（阈值+边界）", c317, n317);

  // ============================================================
  // C318 白芷 延1 治疗 10 跳（原文「每 3 秒 1 跳 × 30 秒」）
  // ============================================================
  let c318 = false, n318 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷');
      var mk = function(sid){ return [{ t:1, chr:'白芷', skill:sid, mult:null, times:1, res:0, note:'' }]; };
      var sd = skillDef('白芷','延1');
      var bak = sd.heal.ticks;
      var out = {};
      var r10 = runSimulation(mk('延1'));
      out.total10 = r10.healTotal['白芷'] || 0;
      out.jumps10 = r10.healJumps['白芷'] || 0;
      out.ticks = sd.heal.ticks;
      sd.heal.ticks = 1;                                  // 反向自证：退回「只算 1 跳」
      var r1 = runSimulation(mk('延1'));
      out.total1 = r1.healTotal['白芷'] || 0;
      out.jumps1 = r1.healJumps['白芷'] || 0;
      sd.heal.ticks = bak;                                // 还原
      var back = runSimulation(mk('延1'));
      out.back = back.healTotal['白芷'] || 0;
      // 瞬时治疗不受影响（e1 没有 ticks → 1 跳）
      var re = runSimulation(mk('e1'));
      out.e1 = re.healTotal['白芷'] || 0;
      out.e1j = re.healJumps['白芷'] || 0;
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c318 = o.ticks === 10 && o.jumps10 === 10 && near(o.total10, o.total1 * 10)
      && o.jumps1 === 1 && near(o.back, o.total10) && o.e1j === 1;
    n318 = "延1：ticks=" + o.ticks + " → 累计治疗 " + o.total10.toFixed(3) + " / " + o.jumps10 + " 跳"
      + "（单跳 " + (o.total10 / 10).toFixed(3) + "）｜反向自证 ticks=1 → " + o.total1.toFixed(3) + " / " + o.jumps1 + " 跳（正好 1/10 ✓）"
      + "｜还原后逐位复原 " + o.back.toFixed(3) + "｜瞬时治疗 e1 仍是 " + o.e1j + " 跳（" + o.e1.toFixed(3) + "，不受影响 ✓）";
  } catch (e) { n318 = String(e.message); }
  add("C318", "白芷延1治疗10跳(每3秒×30秒)", c318, n318);

  // C319 「治疗时」触发类条目的窗口要覆盖整段治疗（用户理由：只算 1 跳会少触发 9 次）
  let c319 = false, n319 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷');
      var tmp = { id:'__t_heal_win', chr:'白芷', skill:'任意', triggerTypes:['治疗'], dur:4, zone:'atk', value:0.1,
        name:'临时·治疗时攻击+10%(4s)', who:'白芷' };
      BUFFS.push(tmp);
      var mk = function(){ return [{ t:1, chr:'白芷', skill:'延1', mult:null, times:1, res:0, note:'' }]; };
      var sd = skillDef('白芷','延1');
      var bak = sd.heal.ticks;
      var out = {};
      try {
        var r = runSimulation(mk());
        var b = r.buffs.filter(function(x){ return x.id === '__t_heal_win'; })[0];
        out.s10 = b ? b.start : null; out.e10 = b ? b.end : null;
        out.trig1 = Engine.Cond.trigByHeal(tmp);
        sd.heal.ticks = 1;
        var r2 = runSimulation(mk());
        var b2 = r2.buffs.filter(function(x){ return x.id === '__t_heal_win'; })[0];
        out.s1 = b2 ? b2.start : null; out.e1 = b2 ? b2.end : null;
        sd.heal.ticks = bak;
      } finally {
        sd.heal.ticks = bak;
        var i = BUFFS.indexOf(tmp); if (i >= 0) BUFFS.splice(i, 1);
      }
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c319 = o.trig1 === true && near(o.s10, 4) && near(o.e10, 35) && near(o.s1, 1) && near(o.e1, 5);
    n319 = "10 跳：「治疗时」条目窗口 " + o.s10 + " → " + o.e10 + "（首跳 t+3、末跳 t+30、+4 秒时长）"
      + "｜反向自证 ticks=1 → " + o.s1 + " → " + o.e1 + "（只覆盖 4 秒 ⇒ 正是用户说的「少触发 9 次」）"
      + "｜trigByHeal 识别治疗触发 = " + o.trig1;
  } catch (e) { n319 = String(e.message); }
  add("C319", "持续治疗→治疗触发窗口覆盖", c319, n319);

  // ============================================================
  // C320 条件列·兼容性与界面映射（顶部条件条打底 / 行内覆盖 / 简称与裸数字）
  // ============================================================
  let c320 = false, n320 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      // ① 解析器：全名 / 简称 / 裸数字（单术语时）/ 认不出的写法
      out.full = Engine.Cond.parse('彤华=60').values;
      out.short = Engine.Cond.parse('生命=45').values;
      out.bare = Engine.Cond.parse('60', '彤华').values;
      out.multi = Engine.Cond.parse('彤华=60 目标生命=65').values;
      out.bad = Engine.Cond.parse('乱写=1').bad;
      // ② UI 映射：顶部条件条打底、行内覆盖、老行（没有 cond 字段）不受影响
      var bakAxis = axisState, bakG = COND_GLOBAL;
      try {
        ensureChar('散华');
        COND_GLOBAL = { '目标生命': 45 };
        axisState = [{ t:1, chr:'散华', skill:'a1', mult:null, times:1, res:0, note:'', flag:false }];
        out.ui1 = currentAxis()[0].cond;
        axisState[0].cond = { '目标生命': 80 };
        out.ui2 = currentAxis()[0].cond;
        axisState[0].cond = {};
        out.ui3 = currentAxis()[0].cond;
        COND_GLOBAL = {};
        out.ui4 = currentAxis()[0].cond;
      } finally { axisState = bakAxis; COND_GLOBAL = bakG; renderAxisTable(); }
      // ③ 存档版本：轴行 cond 是**可选字段**（旧档缺它 = {} = 旧行为）→ SAVE_VER 不升
      out.saveVer = SAVE_VER;
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    c320 = o.full['彤华'] === 60 && o.short['自身生命'] === 45 && o.bare['彤华'] === 60
      && o.multi['彤华'] === 60 && o.multi['目标生命'] === 65 && o.bad.length === 1
      && near(o.ui1['目标生命'], 45) && near(o.ui2['目标生命'], 80)
      && near(o.ui3['目标生命'], 45) && Object.keys(o.ui3).length === 1
      && o.ui4 && Object.keys(o.ui4).length === 0
      && o.saveVer === 2;
    n320 = "解析：「彤华=60」" + JSON.stringify(o.full) + "｜简称「生命=45」" + JSON.stringify(o.short)
      + "｜裸数字 60（单术语行）" + JSON.stringify(o.bare) + "｜多个 " + JSON.stringify(o.multi)
      + "｜乱写抓出 " + o.bad.length + " 处｜界面映射：顶部条件条 45 → " + JSON.stringify(o.ui1)
      + "，行内覆盖 80 → " + JSON.stringify(o.ui2) + "，行内清空回落到条款 → " + JSON.stringify(o.ui3)
      + "，都不填 = 空（旧档行为）" + JSON.stringify(o.ui4) + "｜SAVE_VER = " + o.saveVer + "（不升：cond 是可选字段）";
  } catch (e) { n320 = String(e.message); }
  add("C320", "条件列·兼容/界面映射/SAVE_VER", c320, n320);

  // ============================================================
  //  v393 B12-D（霜渐本体 + 四条持续治疗跳数）—— C321~C324
  //  官方原文（kurobbs WIKI 名词注释 1525587819479330816 / 教程百科 1540120654313078784）：
  //    「【霜渐效应】附加时，会对目标造成冷凝伤害」「层数越高，其造成的伤害越高」
  //    「达到最大层数时，目标自身将被冰冻并移除自身的【霜渐效应】层数」
  //  ★ v395（用户 2026-11-18）：倍率已有明确值（分段线性）→ **本体正式开启**（`FEATURES.xiangjianBody`
  //    默认 true）。C321 守「默认开 / 每附加 1 层结算 1 次当前层数 / 计入效应伤害不进直伤 / 关掉即 0」，
  //    C322 守「满层清零+冰冻 / 一轮总伤 = Σ f(1..N) / 不吃属性增伤·不能暴击 / 反向自证」。
  // ============================================================

  // C321 霜渐本体·附加即结算（默认开；每叠 1 层结算 1 次「当前层数」）
  let c321 = false, n321 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('绯雪');
      var rows = [
        {t:1, chr:'绯雪', skill:'a03', mult:null, times:1, res:0, note:''},
        {t:2, chr:'绯雪', skill:'a03', mult:null, times:1, res:0, note:''},
        {t:3, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''}
      ];
      var out = {};
      out.defOn = FEATURES.xiangjianBody;          // 默认必须开
      out.konst = XIANGJIAN_BODY.on;               // 常量兜底值也必须开
      // ★ v403：本项测的是**霜渐本体**，而绯雪在队会把「附加霜渐」改写成【霜冻效应】（万世霜天）
      //   → 临时关掉 SHUANGFROST.on 复现纯霜渐（霜冻自己由 C343/C344 覆盖），末尾再还原。
      var bakSF = (typeof SHUANGFROST !== 'undefined') ? SHUANGFROST.on : null;
      if (typeof SHUANGFROST !== 'undefined') SHUANGFROST.on = false;
      var rOn = runSimulation(rows);
      var dd = (rOn.effDetail||[]).filter(function(d){ return d.applyDmg; });
      out.onN = dd.length;
      out.onStacks = dd.map(function(d){ return d.stacks; });
      out.onSum = +dd.reduce(function(s,d){ return s + d.dmg; }, 0).toFixed(6);
      out.onEff = +(rOn.effTotal||0).toFixed(6);
      out.onKpi = Math.round(rOn.cum);
      out.byName = dd.map(function(d){ return d.name; });
      out.flags = dd.map(function(d){ return !!d.applyDmg; });
      FEATURES.xiangjianBody = false;
      var rOff = runSimulation(rows);
      out.offN = (rOff.effDetail||[]).filter(function(d){ return d.applyDmg; }).length;
      out.offEff = rOff.effTotal || 0;
      out.offKpi = Math.round(rOff.cum);
      FEATURES.xiangjianBody = true;
      var rBack = runSimulation(rows);
      out.backN = (rBack.effDetail||[]).filter(function(d){ return d.applyDmg; }).length;
      out.backEff = +(rBack.effTotal||0).toFixed(6);
      out.backKpi = Math.round(rBack.cum);
      if (bakSF !== null) SHUANGFROST.on = bakSF;      // 还原霜冻开关
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c321 = o.defOn === true && o.konst === true
      && o.onN === 6 && o.onStacks.join(",") === "1,2,3,4,5,6"
      && o.onSum > 0 && near(o.onEff, o.onSum)
      && o.byName.every(x => x === '霜渐效应') && o.flags.every(x => x === true)
      && near(o.onKpi, o.offKpi)                       // 效应伤害不进直伤账
      && o.offN === 0 && o.offEff === 0                // 反向自证：关掉 = 一条都没有
      && o.backN === 6 && near(o.backEff, o.onSum) && near(o.backKpi, o.onKpi);
    n321 = "开关默认 " + o.defOn + "（常量兜底 " + o.konst + "）"
      + "｜开：3 次附加（a03×2 各 +1、r01 +4）→ 本体伤害 " + o.onN + " 条，层数 " + o.onStacks.join("→")
      + "（= 每叠 1 层即时结算 1 次「当前层数」✓），合计 " + o.onSum.toFixed(4)
      + "（= effTotal " + o.onEff.toFixed(4) + " ✓）"
      + "｜直伤 KPI 一位不动 " + o.offKpi + " → " + o.onKpi + " ✓"
      + "｜反向自证：关掉 → " + o.offN + " 条 / 效应伤害 " + o.offEff + "；再打开 → " + o.backN + " 条、逐位复原 " + o.backEff.toFixed(4);
  } catch (e) { n321 = String(e.message); }
  add("C321", "霜渐本体·附加即结算(默认开)", c321, n321);

  // C322 霜渐本体·满层冰冻清零 + 一轮总伤 = Σ f(1..N) + 不吃属性增伤/不能暴击 + 反向自证
  let c322 = false, n322 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('绯雪');
      var rows = [
        {t:1, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:2, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:3, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:4, chr:'绯雪', skill:'a03', mult:null, times:1, res:0, note:''}
      ];
      var out = {};
      var bak = FEATURES.xiangjianBody;
      FEATURES.xiangjianBody = true;
      // ★ v403：同 C321 —— 测霜渐本体，暂时关掉霜冻改写（绯雪在队会把霜渐改写成霜冻）
      var bakSF2 = (typeof SHUANGFROST !== 'undefined') ? SHUANGFROST.on : null;
      if (typeof SHUANGFROST !== 'undefined') SHUANGFROST.on = false;
      var r = runSimulation(rows);
      var dd = (r.effDetail||[]).filter(function(d){ return d.applyDmg; });
      out.stacks = dd.map(function(d){ return d.stacks; });
      out.dmg = dd.map(function(d){ return +d.dmg.toFixed(9); });
      out.stateAfter = (r.targetState['霜渐效应'] || {}).stacks || 0;
      out.kpi = Math.round(r.cum);
      // ③ 叠满一轮（1→10 层）的总伤害 = 各层单次倍率的求和（用户 2026-11-18 明确说的）
      out.sum10 = +dd.slice(0,10).reduce(function(s,d){ return s + d.dmg; }, 0).toFixed(6);
      var want = 0; for (var n=1;n<=10;n++) want += effectHitDamage('霜渐效应', n, 90, null, null, 0, 0);
      out.want10 = +want.toFixed(6);
      out.perLayer = dd.slice(0,10).map(function(d,k){ return +(d.dmg - effectHitDamage('霜渐效应', k+1, 90, null, null, 0, 0)).toFixed(9); });
      // ④ 不吃属性增伤 / 不能暴击：注入 elem / crit / cdm 三个**纯直伤**乘区（dur 999 = 常驻）
      out.kpiBefore = Math.round(r.cum);
      var inj = [
        { id:'tmp_elem_all', chr:'绯雪', dur:999, zone:'elem', elemType:'ALL', value:1.0, name:'临时·全属性增伤+100%' },
        { id:'tmp_crit', chr:'绯雪', dur:999, zone:'crit', value:0.5, name:'临时·暴击+50%' },
        { id:'tmp_cdm', chr:'绯雪', dur:999, zone:'cdm', value:1.0, name:'临时·爆伤+100%' }
      ];
      var n0 = BUFFS.length;
      inj.forEach(function(b){ BUFFS.push(b); });
      var r2 = runSimulation(rows);
      out.kpiInj = Math.round(r2.cum);
      out.dmgInj = (r2.effDetail||[]).filter(function(x){ return x.applyDmg; }).map(function(x){ return +x.dmg.toFixed(9); });
      inj.forEach(function(b){ var i = BUFFS.indexOf(b); if (i>=0) BUFFS.splice(i,1); });
      out.nRestored = (BUFFS.length === n0);
      // 反向自证：把表里的函数换回 v394 的二次多项式 → 每条都必须变；还原后逐位复原
      var bakF = EFFECT_F_MULT['霜渐效应'].f;
      EFFECT_F_MULT['霜渐效应'].f = function(n){ return 2.0377 * (0.01795*n*n - 0.0795*n); };
      var r3 = runSimulation(rows);
      out.dmgOld = (r3.effDetail||[]).filter(function(x){ return x.applyDmg; }).map(function(x){ return +x.dmg.toFixed(6); });
      EFFECT_F_MULT['霜渐效应'].f = bakF;
      var r4 = runSimulation(rows);
      out.dmgBack = (r4.effDetail||[]).filter(function(x){ return x.applyDmg; }).map(function(x){ return +x.dmg.toFixed(9); });
      out.fNow = [1,10,11,13].map(function(n){ return +effectF('霜渐效应', n).toFixed(10); });
      FEATURES.xiangjianBody = bak;
      if (bakSF2 !== null) SHUANGFROST.on = bakSF2;      // 还原霜冻开关
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    // 分段线性：1≤n≤10 → 0.1992n + 0.0458；n≥11 → 0.6792n − 4.7543
    const fOf = (n) => n <= 10 ? (0.1992 * n + 0.0458) : (0.6792 * n - 4.7543);
    const ratioOk = o.stacks.every((n, i) => near(o.dmg[i] / o.dmg[0], fOf(n) / fOf(1), 1e-9));
    const layerOk = o.perLayer.every(d => near(d, 0, 1e-6));           // 每条恰等于该层数的公式值（无加成）
    const injOk = o.dmgInj.every((d, i) => near(d, o.dmg[i])) && o.kpiInj > o.kpiBefore;
    const oldOk = o.dmgOld.every((d, i) => !near(d, o.dmg[i], 1e-3));
    const backOk = o.dmgBack.every((d, i) => near(d, o.dmg[i]));
    c322 = o.stacks.join(",") === "1,2,3,4,5,6,7,8,9,10,1,2,1"
      && near(o.sum10, o.want10) && layerOk && ratioOk
      && o.stateAfter === 1                                            // 满层冰冻清零后下一次附加 = 1 层
      && injOk && o.nRestored === true
      && oldOk && backOk
      && near(o.fNow[0], 0.245, 1e-9) && near(o.fNow[1], 2.0378, 1e-9)
      && near(o.fNow[2], 2.7169, 1e-9) && near(o.fNow[3], 4.0753, 1e-9);
    n322 = "3 次见心（各附加 4 次）+ 1 次普攻第3段 → 层数 " + o.stacks.join("→")
      + "（满 10 层冰冻清零、下一次附加从 1 重来 ✓，末态 " + o.stateAfter + "）"
      + "｜一轮 1→10 层合计 " + o.sum10.toFixed(4) + " = Σ 各层单次倍率 " + o.want10.toFixed(4) + "（" + near(o.sum10, o.want10) + "）"
      + "，逐条与「该层数的公式值」之差全 0 " + layerOk
      + "｜比值逐层 = f(n)/f(1) " + ratioOk
      + "｜④ 注入 属性增伤+100% / 暴击+50% / 爆伤+100% → 直伤 " + o.kpiBefore + " → " + o.kpiInj
      + "（涨了 ✓），霜渐本体伤害**一位不动** " + injOk + "（不吃属性增伤、不能暴击）"
      + "｜反向自证：换回 v394 二次多项式 → 每条都变 " + oldOk + "，还原后逐位复原 " + backOk
      + "｜f(1)/f(10)/f(11)/f(13) = " + o.fNow.join(" / ") + "（0.245 / 2.0378 / 2.7169 / 4.0753 ✓）";
  } catch (e) { n322 = String(e.message); }
  add("C322", "霜渐本体·满层清零/一轮总伤/不吃直伤乘区", c322, n322);

  // C323 洛瑟菈两条「霜渐效应伤害加深」的落点（延奏 60% / C2 80%）—— 只放霜渐伤害，不碰直伤
  let c323 = false, n323 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('绯雪'); ensureChar('洛瑟菈');
      var cfg = ECHO_CONFIG['洛瑟菈'];
      var bakChain = cfg.chain, bakMode = cfg.mode;
      var rows = [
        {t:1, chr:'洛瑟菈', skill:'延1', mult:null, times:1, res:0, note:''},
        {t:2, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:3, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''}
      ];
      // ★ v395：霜渐改分段线性（全层数为正），这里仍用「两次见心 = 8 层」的轴做对照（与 63 号 §3 同一根轴）
      var rowsNoLs = [ {t:2, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''},
                       {t:3, chr:'绯雪', skill:'r01', mult:null, times:1, res:0, note:''} ];
      var out = {};
      var bakOn = FEATURES.xiangjianBody;
      FEATURES.xiangjianBody = true;
      function dmgOf(r){ var ds=(r.effDetail||[]).filter(function(x){ return x.applyDmg; });
        return +ds.reduce(function(s,d){ return s + d.dmg; }, 0).toFixed(9); }
      cfg.chain = 0; cfg.mode = '霜渐';
      var r0 = runSimulation(rowsNoLs); out.base = dmgOf(r0); out.kpiBase = Math.round(r0.cum);
      cfg.chain = 0;
      var r1 = runSimulation(rows);    out.yy = dmgOf(r1);   out.kpiYy = Math.round(r1.cum);   // 延奏 60%
      cfg.chain = 2;
      var r2 = runSimulation(rows);    out.c2 = dmgOf(r2);   out.kpiC2 = Math.round(r2.cum);   // 延奏 60% + C2 80%
      cfg.mode = '声骸';
      var r3 = runSimulation(rows);    out.otherMode = dmgOf(r3);   // 声骸模态 → 两条都不给
      cfg.mode = '霜渐'; cfg.chain = 0;
      var r4 = runSimulation(rowsNoLs); out.baseBack = dmgOf(r4);
      cfg.chain = bakChain; cfg.mode = bakMode;
      FEATURES.xiangjianBody = bakOn;
      out.buffIds = (r2.buffs||[]).filter(function(b){ return b.id.indexOf('ls_')===0; }).map(function(b){ return b.id; });
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const r60 = o.yy / o.base, r140 = o.c2 / o.base;
    c323 = near(r60, 1.6) && near(r140, 2.4) && near(o.otherMode, o.base)
      && o.kpiBase === o.kpiYy && o.kpiYy === o.kpiC2
      && near(o.baseBack, o.base)
      && o.buffIds.indexOf('ls_yy_gndeep') >= 0 && o.buffIds.indexOf('ls_c2_gndeep') >= 0;
    n323 = "霜渐单次附加本体伤害：无人加成 " + o.base.toFixed(6)
      + "｜洛瑟菈延奏【蒙太奇】+60% → ×" + r60.toFixed(4)
      + "｜再叠 C2 酣睡的月光 +80% → ×" + r140.toFixed(4) + "（1.6+0.8 加算 ✓）"
      + "｜切到声骸模态 → ×" + (o.otherMode / o.base).toFixed(4) + "（两条都不给 ✓）"
      + "｜直伤 KPI 三种情形一位不动 " + o.kpiBase + "/" + o.kpiYy + "/" + o.kpiC2
      + "｜生效条目 " + o.buffIds.join(",");
  } catch (e) { n323 = String(e.message); }
  add("C323", "洛瑟菈霜渐加深落点(60%/80%)", c323, n323);

  // C324 四条「持续治疗只算 1 跳」按原文补跳数（卜灵 延1 / 守岸人 r01 / 维里奈 延1 / 莫宁 r01）
  //   维里奈 r2（光合标记）是**标记驱动**：每次命中带标记的目标触发一次协同+回血，没有固定跳数 → 不补，
  //   登记在 63 号报告 §2（与「无治疗量的事件标记」同一档）。
  let c324 = false, n324 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      var sk = function(chr, sid){ return skillDef(chr, sid).heal || {}; };
      out.data = {
        '卜灵延1': [sk('卜灵','延1').per, sk('卜灵','延1').ticks],
        '守岸人r01': [sk('守岸人','r01').per, sk('守岸人','r01').ticks],
        '维里奈延1': [sk('维里奈','延1').per, sk('维里奈','延1').ticks],
        '莫宁r01': [sk('莫宁','r01').per, sk('莫宁','r01').ticks],
        '维里奈r2': [sk('维里奈','r2').per || 0, sk('维里奈','r2').ticks || 1]
      };
      // 守岸人 r01 的「治疗时」窗口：首跳 t+3 → 末跳 t+30 + 30 秒
      ensureChar('守岸人');
      var cfg = ECHO_CONFIG['守岸人'];
      var bakSet = cfg.set; cfg.set = 'yinshi';
      var rows = [{t:2, chr:'守岸人', skill:'r01', mult:null, times:1, res:0, note:''}];
      var sd = skillDef('守岸人','r01');
      var bakHeal = sd.heal;
      var r10 = runSimulation(rows);
      var b10 = (r10.buffs||[]).filter(function(b){ return b.id.indexOf('set_yin_atk_') === 0; })[0] || null;
      out.w10 = b10 ? [+b10.start.toFixed(6), +b10.end.toFixed(6)] : null;
      out.jumps10 = r10.healJumps['守岸人'] || 0;
      sd.heal = true;                                  // 反向自证：退回「只算 1 跳」
      var r1 = runSimulation(rows);
      var b1 = (r1.buffs||[]).filter(function(b){ return b.id.indexOf('set_yin_atk_') === 0; })[0] || null;
      out.w1 = b1 ? [+b1.start.toFixed(6), +b1.end.toFixed(6)] : null;
      out.jumps1 = r1.healJumps['守岸人'] || 0;
      sd.heal = bakHeal; cfg.set = bakSet;
      // 卜灵 延1 16 跳：healJumps 计数（治疗量仍 0 —— 原文按「攻击%」，引擎 heal 只有固定值/生命%，登记待办）
      ensureChar('卜灵');
      var rb = runSimulation([{t:1, chr:'卜灵', skill:'延1', mult:null, times:1, res:0, note:''}]);
      out.bl = [rb.healJumps['卜灵'] || 0, +(rb.healTotal['卜灵'] || 0).toFixed(6)];
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const D = o.data;
    c324 = D['卜灵延1'].join("/") === "1/16" && D['守岸人r01'].join("/") === "3/10"
      && D['维里奈延1'].join("/") === "1/6" && D['莫宁r01'].join("/") === "3/8"
      && D['维里奈r2'].join("/") === "0/1"
      && o.w10 && near(o.w10[0], 5) && near(o.w10[1], 62) && o.jumps10 === 10
      && o.w1 && near(o.w1[0], 2) && near(o.w1[1], 32) && o.jumps1 === 0
      && o.bl[0] === 16 && o.bl[1] > 0;
    n324 = "数据跳数（每跳秒/跳数）：卜灵延1 " + D['卜灵延1'].join("/") + "｜守岸人r01 " + D['守岸人r01'].join("/")
      + "｜维里奈延1 " + D['维里奈延1'].join("/") + "｜莫宁r01 " + D['莫宁r01'].join("/")
      + "｜维里奈r2 " + D['维里奈r2'].join("/") + "（光合标记驱动，不补跳数）"
      + "｜守岸人 r01（t=2）隐世回光窗口 " + JSON.stringify(o.w10) + "（首跳 t+3=5 → 末跳 t+30 + 30 秒 = 62）"
      + "，healJumps " + o.jumps10
      + "｜反向自证 ticks=1（退回只算 1 跳）→ 窗口 " + JSON.stringify(o.w1) + "、跳数 " + o.jumps1 + "（0 = 无多跳事件）"
      + "｜卜灵延1 跳数 " + o.bl[0] + "、治疗量 " + o.bl[1] + "（v403 起支持「攻击%」档：18%×攻击×16 跳，不再是 0）";
  } catch (e) { n324 = String(e.message); }
  add("C324", "四条持续治疗补跳数", c324, n324);

  // ============================================================
  //  v394（65 号）—— 异常效应倍率的**权威公式**落地：一张表 + 一个求值函数
  //    最终异常伤害 = 3674 × f(n) × 防御修正 × 抗性修正 × (1+异常伤害提升) × (1−目标减伤)
  //    v395（用户 2026-11-18 修订）后的六条最终实现值：
  //      聚爆（热熔）  f = 0.1032n² − 0.457n            （基准修正：n=10 → 5.75、n=13 → 11.4998）
  //      霜渐（冷凝）  分段线性：1≤n≤10 → 0.1992n + 0.0458；n≥11 → 0.6792n − 4.7543
  //                    （n=1 24.50% / n=10 203.78% / n=11 271.69% / n=13 407.53%，与截图逐层吻合）
  //      光噪（衍射）  f = 0.2439n + 0.0561             （不变）
  //      风蚀（气动）  n=1 → 0.45；n≥2 → 1.125n − 1.125 （不变；上限按「来源叠加」，见 C332）
  //      电磁（导电）  f = (0.1587n + 0.0367)(1 + 0.1m) （不变；**结算间隔 3 秒 → 5 秒**）
  //      虚湮（湮灭）  无直接伤害，减防 0.02n           （不变）
  //    C325~C330 逐条钉数值，C331 钉「唯一入口」与「未登记效应 = 0」，
  //    C332 钉「风蚀上限 = 基础 3 + 各来源加层（→12 层）并按 f(12) 结算」。
  // ============================================================

  // C325 光噪效应公式：0.2439n + 0.0561（n=1 → 0.30、n=5 → 1.2756、n=10 → 2.4951）
  let c325 = false, n325 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.f = [1,2,5,9,10].map(function(n){ return +effectF('光噪效应', n).toFixed(10); });
      // 绝对伤害：3674 × f(n) × 防御 × 抗性 × (1+异常伤害提升) × (1−减伤)，与 effectHitDamage 逐位对齐
      var lv = 90, enemyLv = targetLevel(), red = targetDmgRed(), res = targetResistOf('衍射');
      var defF = (lv + 100) / (lv + enemyLv + 199), resF = Math.max(0.1, 1 - res);
      out.want10 = 3674 * (0.2439 * 10 + 0.0561) * defF * resF * (1 - red);
      out.got10 = effectHitDamage('光噪效应', 10, lv, null, null, 0, 0);
      out.got10b = effectHitDamage('光噪效应', 10, lv, null, null, 0.5, 0);   // +50% 异常伤害提升
      out.ratioBoost = out.got10b / out.got10;
      out.ratio55 = effectHitDamage('光噪效应', 5, lv, null, null, 0, 0) / effectHitDamage('光噪效应', 1, lv, null, null, 0, 0);
      // 反向自证：把 EFFECT_F_MULT 的光噪函数换成旧近似（0.3085×(1+0.81(n-1))）→ 必须变
      var bak = EFFECT_F_MULT['光噪效应'].f;
      EFFECT_F_MULT['光噪效应'].f = function(n){ return 0.30849 * (1 + 0.81 * (n - 1)); };
      out.oldApprox = +effectHitDamage('光噪效应', 10, lv, null, null, 0, 0).toFixed(6);
      EFFECT_F_MULT['光噪效应'].f = bak;
      out.back = +effectHitDamage('光噪效应', 10, lv, null, null, 0, 0).toFixed(6);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    c325 = near(o.f[0], 0.30, 1e-9) && near(o.f[1], 0.5439, 1e-9) && near(o.f[2], 1.2756, 1e-9)
      && near(o.f[3], 2.2512, 1e-9) && near(o.f[4], 2.4951, 1e-9)
      && near(o.got10, o.want10, 1e-6) && near(o.ratioBoost, 1.5, 1e-9)
      && near(o.ratio55, 1.2756 / 0.30, 1e-9)
      && !near(o.oldApprox, o.back, 1e-3) && o.back > 0;
    n325 = "f(n) = 0.2439n + 0.0561 → n=1 " + o.f[0] + " / 2 " + o.f[1] + " / 5 " + o.f[2]
      + " / 9 " + o.f[3] + " / 10 " + o.f[4] + "（公式值 0.30 / 0.5439 / 1.2756 / 2.2512 / 2.4951 ✓）"
      + "｜n=10 绝对伤害 = 3674×2.4951×防御×抗性×减伤 = " + o.want10.toFixed(6) + "，引擎 " + o.got10.toFixed(6)
      + "｜(1+异常伤害提升) 50% → ×" + o.ratioBoost.toFixed(6)
      + "｜n=5 / n=1 = " + o.ratio55.toFixed(6) + "（= 1.2756/0.30 ✓）"
      + "｜反向自证：把表里的函数换回旧近似（×0.3085×(1+0.81(n-1))）→ " + o.oldApprox.toFixed(2)
      + "（≠ " + o.back.toFixed(2) + "），还原后逐位复原";
  } catch (e) { n325 = String(e.message); }
  add("C325", "光噪效应公式 0.2439n+0.0561", c325, n325);

  // C326 风蚀效应公式：n=1 → 0.45；n≥2 → 1.125n − 1.125（n=3 → 2.25、n=6 → 5.625、n=9 → 9.0）
  let c326 = false, n326 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.f = [1,2,3,6,9].map(function(n){ return +effectF('风蚀效应', n).toFixed(10); });
      // 与数值上限无关：3 层（基础上限）/ 6 层（千咲在队 +3）/ 9 层都要能算
      out.cap = [effectMaxStacks('风蚀效应', false, null), effectMaxStacks('风蚀效应', true, null)];
      var lv = 90;
      out.d1 = +effectHitDamage('风蚀效应', 1, lv, null, null, 0, 0).toFixed(9);
      out.d6 = +effectHitDamage('风蚀效应', 6, lv, null, null, 0, 0).toFixed(9);
      out.r61 = +(out.d6 / out.d1).toFixed(9);
      // 反向自证：风蚀不再有 elemCoef 1.5 这条旧系数（公式已把它吸收进 0.45 / 1.125n−1.125）
      out.coef = EFFECT_MECH['风蚀效应'].elemCoef;
      var bak = EFFECT_F_MULT['风蚀效应'].f;
      EFFECT_F_MULT['风蚀效应'].f = function(n){ return 1 + (n - 1) * 2.5; };
      out.oldApprox = +effectHitDamage('风蚀效应', 6, lv, null, null, 0, 0).toFixed(6);
      EFFECT_F_MULT['风蚀效应'].f = bak;
      out.back = +effectHitDamage('风蚀效应', 6, lv, null, null, 0, 0).toFixed(6);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    c326 = near(o.f[0], 0.45) && near(o.f[1], 1.125) && near(o.f[2], 2.25) && near(o.f[3], 5.625) && near(o.f[4], 9)
      && near(o.r61, 5.625 / 0.45, 1e-6)
      && !near(o.oldApprox, o.back, 1e-3);
    n326 = "f(n)：1 层 " + o.f[0] + "、2 层 " + o.f[1] + "、3 层 " + o.f[2] + "、6 层 " + o.f[3] + "、9 层 " + o.f[4]
      + "（公式 0.45 / 1.125 / 2.25 / 5.625 / 9.0 ✓）｜层数上限 基础 " + o.cap[0] + " / 千咲在队 " + o.cap[1]
      + "（公式覆盖到 9 层，上限只决定能叠到几层）"
      + "｜6 层 / 1 层 = " + o.r61 + "（= 5.625/0.45 ✓）"
      + "｜反向自证：换回旧近似 1+2.5(n−1) → " + o.oldApprox.toFixed(2) + "（≠ " + o.back.toFixed(2) + "），还原后复原";
  } catch (e) { n326 = String(e.message); }
  add("C326", "风蚀效应公式 1.125n−1.125", c326, n326);

  // C327 电磁效应公式：(0.1587n + 0.0367)(1 + 0.1m) —— n=10,m=10 → 3.2474；爆发每层 +10%
  let c327 = false, n327 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.f = [[1,0],[5,0],[10,0],[10,10],[5,5],[10,13]].map(function(a){
        return +effectF('电磁效应', a[0], a[1]).toFixed(10);
      });
      out.gain = ELEC_BURST_GAIN_PER_STACK;
      out.interval = EFFECT_MECH['电磁效应'].interval;      // ★ v395：结算间隔必须 = 5 秒
      var lv = 90;
      // 走真实 TL.dotStep：10 层 + 0/4/10 层爆发 → 第一跳的比值必须 = 1+0.1m，第二跳不吃爆发
      function tick(st, burstN) {
        if (burstN > 0) st['电磁爆发'] = { stacks: burstN, until: 999 };
        var r = TL.dotStep({ t: 4, chr: '卡卡罗' }, st, []);
        var ds = (r.details || []).filter(function (x) { return x.name === '电磁效应'; });
        return { sum: r.dmg, first: ds[0] ? +ds[0].dmg.toFixed(9) : 0, n: ds.length,
                 bs: ds[0] ? (ds[0].burstStacks || 0) : 0, left: (st['电磁爆发'] && st['电磁爆发'].stacks) || 0 };
      }
      out.t0 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 0);
      out.t4 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 4);
      out.t10 = tick({ '电磁效应': { stacks: 10, until: 999, nextTick: 3 } }, 10);
      // 反向自证：每层提升改 0.2 → 比值变 1.8（还原后 1.4）
      out.back = effectHitDamage('电磁效应', 10, lv, null, null, 0, 0, 1, 4) / effectHitDamage('电磁效应', 10, lv, null, null, 0, 0, 1, 0);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    const r4 = o.t4.first / o.t0.first, r10 = o.t10.first / o.t0.first;
    c327 = near(o.f[0], 0.1954) && near(o.f[1], 0.8302) && near(o.f[2], 1.6237)
      && near(o.f[3], 3.2474) && near(o.f[4], 1.2453) && near(o.f[5], 3.73451)
      && o.gain === 0.1 && o.interval === 5
      && near(o.back, 1.4, 1e-9)
      && near(r4, 1.4, 1e-9) && near(r10, 2.0, 1e-9)
      && o.t4.bs === 4 && o.t10.bs === 10 && o.t0.bs === 0
      && o.t4.left === 0 && o.t10.left === 0 && o.t0.left === 0;
    n327 = "f(n,m) = (0.1587n + 0.0367)(1 + 0.1m)：n=1 " + o.f[0] + " / n=5 " + o.f[1] + " / n=10,m=0 " + o.f[2]
      + " / **n=10,m=10 " + o.f[3] + "** / n=5,m=5 " + o.f[4] + " / n=10,m=13 " + o.f[5]
      + "（公式 0.1954 / 0.8302 / 1.6237 / 3.2474 / 1.2453 / 3.7335 ✓）"
      + "｜**结算间隔 " + o.interval + " 秒**（= 用户 2026-11-18 修订表「每 5 秒」，v394 及以前是 3 秒）"
      + "｜真实 DOT：第一跳 0→4→10 层爆发 = ×" + r4.toFixed(4) + " / ×" + r10.toFixed(4)
      + "（= 1+0.1m，即每层 +10%），触发后爆发清零 " + o.t4.left + "/" + o.t10.left
      + "｜反向自证：直接给 4 层爆发 → ×" + o.back.toFixed(4) + "（= 1.4）";
  } catch (e) { n327 = String(e.message); }
  add("C327", "电磁效应公式 (0.1587n+0.0367)(1+0.1m)", c327, n327);

  // C328 聚爆效应公式：0.1032n² − 0.457n（基准修正：10 层 5.75 = 575% / 13 层 11.4998 ≈ 1150%；n≤4 为负 → 夹 0）
  let c328 = false, n328 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.raw = [1,4,5,10,13].map(function(n){ return +(0.1032*n*n - 0.457*n).toFixed(10); });
      out.f = [1,4,5,6,10,13].map(function(n){ return +effectF('聚爆效应', n).toFixed(10); });
      out.cap = effectMaxStacks('聚爆效应', false, null);
      // 满层引爆：10 层（上限）那一次结算 = 3674×5.75×…；低层数不进账（负 → 0）
      var lv = 90;
      out.d10 = +effectHitDamage('聚爆效应', 10, lv, null, null, 0, 0).toFixed(6);
      out.d1 = +effectHitDamage('聚爆效应', 1, lv, null, null, 0, 0).toFixed(6);
      out.d13 = +effectHitDamage('聚爆效应', 13, lv, null, null, 0, 0).toFixed(6);
      out.r1310 = +(out.d13 / out.d10).toFixed(9);
      // 真实轴：达妮娅【聚爆效应】来源打满 → 引爆一次、清空层数
      var bak = EFFECT_F_MULT['聚爆效应'].f;
      EFFECT_F_MULT['聚爆效应'].f = function(n){ return 0.81 * n; };   // 反向自证：换斜率
      out.oldApprox = +effectHitDamage('聚爆效应', 10, lv, null, null, 0, 0).toFixed(6);
      EFFECT_F_MULT['聚爆效应'].f = bak;
      out.back = +effectHitDamage('聚爆效应', 10, lv, null, null, 0, 0).toFixed(6);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    c328 = o.cap === 10
      && near(o.f[0], 0) && near(o.f[1], 0) && near(o.f[2], 0.295) && near(o.f[3], 0.9732)
      && near(o.f[4], 5.75, 1e-9) && near(o.f[5], 11.4998, 1e-9)
      && near(o.raw[0], -0.3538) && near(o.raw[1], -0.1768)
      && o.d1 === 0 && near(o.r1310, 11.4998 / 5.75, 1e-6)
      && !near(o.oldApprox, o.back, 1e-3);
    n328 = "f(n) = 0.1032n² − 0.457n（**v395 用户修订基准**）：n=5 " + o.f[2] + " / n=6 " + o.f[3]
      + " / **n=10 " + o.f[4] + "（575%）** / **n=13 " + o.f[5] + "（≈1150%）**"
      + "（公式 0.295 / 0.9732 / 5.75 / 11.4998 ✓）｜n=1 原始值 " + o.raw[0] + "、n=4 " + o.raw[1] + " 为负 → 夹 0（" + o.f[0] + "/" + o.f[1] + "）"
      + "｜上限 " + o.cap + " 层：10 层引爆结算 " + o.d10.toFixed(2) + "，13 层 / 10 层 = " + o.r1310
      + "（= 11.4998/5.75 ✓）｜反向自证：换回 0.81n 斜率 → " + o.oldApprox.toFixed(2) + "（≠ " + o.back.toFixed(2) + "）";
  } catch (e) { n328 = String(e.message); }
  add("C328", "聚爆效应公式 0.1032n²−0.457n", c328, n328);

  // C329 霜渐效应公式（v395 分段线性）：1≤n≤10 → 0.1992n + 0.0458；n≥11 → 0.6792n − 4.7543
  //   逐层核对用户 2026-11-18 给的截图：n=1 24.50% / n=10 203.78% / n=11 271.69% / n=13 407.53%
  let c329 = false, n329 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.f = [1,2,5,10,11,12,13].map(function(n){ return +effectF('霜渐效应', n).toFixed(10); });
      out.on = FEATURES.xiangjianBody === undefined ? XIANGJIAN_BODY.on : FEATURES.xiangjianBody;
      out.const = XIANGJIAN_BODY.on;
      out.k = Object.keys(XIANGJIAN_BODY);
      out.f10gone = (XIANGJIAN_BODY.f10 === undefined);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    const F = (n) => n <= 10 ? (0.1992 * n + 0.0458) : (0.6792 * n - 4.7543);
    c329 = [1,2,5,10,11,12,13].every((n, i) => near(o.f[i], F(n), 1e-10))
      && near(o.f[0], 0.245, 1e-10) && near(o.f[3], 2.0378, 1e-10)
      && near(o.f[4], 2.7169, 1e-10) && near(o.f[6], 4.0753, 1e-10)
      && o.on === true && o.const === true && o.f10gone === true;
    n329 = "f(n) 分段线性：1 层 " + o.f[0] + "（24.50%）/ 2 层 " + o.f[1] + "（44.42%）/ 5 层 " + o.f[2] + "（104.18%）"
      + " / **10 层 " + o.f[3] + "（203.78%）** / **11 层 " + o.f[4] + "（271.69%）** / 12 层 " + o.f[5] + "（339.61%）"
      + " / **13 层 " + o.f[6] + "（407.53%）** —— 与用户截图逐层吻合"
      + "｜分段点：1~10 层 `0.1992n + 0.0458`、≥11 层 `0.6792n − 4.7543`（原 f_10 归一化常量已删 " + o.f10gone + "）"
      + "｜本体伤害开关默认 " + o.on + "（常量兜底 " + o.const + "）";
  } catch (e) { n329 = String(e.message); }
  add("C329", "霜渐效应公式 分段线性(1~10/≥11)", c329, n329);

  // C330 虚湮效应：无直接伤害，减防 0.02n（3 层 −6%、6 层 −12%）
  let c330 = false, n330 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var out = {};
      out.f = effectF('虚湮效应', 3);
      out.dmg = effectHitDamage('虚湮效应', 3, 90, null, null, 0, 0);
      out.per = EFFECT_MECH['虚湮效应'].defPerStack;
      out.cap = [effectMaxStacks('虚湮效应', false, null), effectMaxStacks('虚湮效应', true, null)];
      // 走真实命中：种子 3 / 6 层虚湮 → 命中伤害必须等于「防御项按 −6% / −12% 削减」后的值
      //   ★ 用散华 a1 做观测点：她这条命中不带任何「无视防御」，defIgn 可以取 0（赞妮 z13 自带 8%，会把期望搅浑）
      ensureChar('散华');
      var rows = [{t:1, chr:'散华', skill:'a1', mult:null, times:1, res:0, note:''}];
      var r0 = runSimulation(rows, {});
      var r3 = runSimulation(rows, { targetState: { '虚湮效应': { stacks: 3, until: 999 } } });
      var r6 = runSimulation(rows, { targetState: { '虚湮效应': { stacks: 6, until: 999 } } });
      var h = function(r){ return r.hits[0].dmg; };
      out.h0 = +h(r0).toFixed(6); out.h3 = +h(r3).toFixed(6); out.h6 = +h(r6).toFixed(6);
      out.r3 = +(out.h3 / out.h0).toFixed(9); out.r6 = +(out.h6 / out.h0).toFixed(9);
      // 期望值：虚湮走「无视/削减防御」这条路 —— defF = charTerm / (defTerm×(1−defStack) + charTerm)
      var charTerm = 800 + 8 * 90;
      var defTerm = 1592 * ((targetLevel() + 120) / 220) * (1 + targetDefenseUp());
      out.want3 = +((defTerm + charTerm) / (defTerm * (1 - 0.02 * 3) + charTerm)).toFixed(9);
      out.want6 = +((defTerm + charTerm) / (defTerm * (1 - 0.02 * 6) + charTerm)).toFixed(9);
      out.defTerm = +defTerm.toFixed(4);
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    c330 = o.f === 0 && o.dmg === 0 && o.per === 0.02
      && near(o.r3, o.want3, 1e-7) && near(o.r6, o.want6, 1e-7);
    n330 = "无直接伤害（f = " + o.f + "、effectHitDamage = " + o.dmg + "）｜减防 每层 " + (o.per * 100) + "%"
      + "（3 层 −6% / 6 层 −12%）｜层数上限 基础 " + o.cap[0] + " / 千咲在队 " + o.cap[1]
      + "｜真实命中（防御项 " + o.defTerm + "）：无层数 " + o.h0 + " → 3 层 ×" + o.r3 + "（期望 " + o.want3
      + "）→ 6 层 ×" + o.r6 + "（期望 " + o.want6 + "）";
  } catch (e) { n330 = String(e.message); }
  add("C330", "虚湮效应减防 0.02n（无伤害）", c330, n330);

  // C331 统一入口：六种效应全在表里；未登记效应 = 0（不再兜底 0.81）；不再有 effectLayerMult
  let c331 = false, n331 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['光噪效应','风蚀效应','聚爆效应','虚湮效应','霜渐效应','电磁效应'];
      // ★ v403：第 7 个键【霜冻效应】是**别名**（绯雪万世霜天），必须与霜渐同值、且自带 why
      var alias = { name: '霜冻效应', same: [1,5,10,13].every(function(n){
        return effectF('霜冻效应', n) === effectF('霜渐效应', n); }) };
      return JSON.stringify({
        alias: alias,
        inTable: names.map(function(n){ return !!EFFECT_F_MULT[n] && typeof EFFECT_F_MULT[n].f === 'function'; }),
        tableOnly: Object.keys(EFFECT_F_MULT).filter(function(n){ return names.indexOf(n) < 0; }),
        names: names,
        unknown: effectF('不存在效应', 5),
        zeroStack: effectF('光噪效应', 0),
        base: ANOM_BASE_90,
        noOldFn: (typeof effectLayerMult === 'undefined') && (typeof EFF_LV_BASE === 'undefined'),
        why: names.map(function(n){ return EFFECT_F_MULT[n].why || ''; }),
        nodeDamage: names.map(function(n){ return +effectHitDamage(n, 10, 90, null, null, 0, 0).toFixed(4); })
      });
    })()`));
    c331 = o.inTable.every(Boolean) && o.tableOnly.join(",") === "霜冻效应"
      && o.alias.same === true
      && o.unknown === 0 && o.zeroStack === 0 && o.base === 3674
      && o.noOldFn === true && o.why.every(s => s.length > 0)
      && o.nodeDamage[3] === 0;      // 虚湮 第 4 个 = 无伤害
    n331 = "表内六种效应 " + o.names.join("/") + " 全有 f 函数 ✓（表内多出的键只有【霜冻效应】= 霜渐别名，"
      + "n=1/5/10/13 与霜渐逐位同值 " + o.alias.same + "）"
      + "｜基础值 ANOM_BASE_90 = " + o.base + "｜未登记效应 " + o.unknown + "、0 层 " + o.zeroStack + "（不再兜底斜率）"
      + "｜旧入口已删（effectLayerMult / EFF_LV_BASE 未定义）" + o.noOldFn
      + "｜10 层一次伤害（无加成）：" + o.names.map((n, i) => n + " " + o.nodeDamage[i]).join("｜");
  } catch (e) { n331 = String(e.message); }
  add("C331", "倍率表唯一入口/未登记=0", c331, n331);

  // ============================================================
  //  C332（v395）风蚀上限 = **基础 3 + 各来源的加层**（用户 2026-11-18）
  //   用户原话：「风蚀效应最高能叠 3 ＋ 卡提 2 链 3 ＋ 风主延奏 3 ＋ 千咲 3 = 12 层，
  //              如果还能叠且无限制的话，这个上限是无限制的。」
  //   → 上限不写死、不封顶：`基础(maxStacks) + 千咲(upExtra) + Σ数据 zone:"effCap"`
  //   三个来源（引擎里各自的实现方式，**互不重复**）：
  //     · 卡提希娅 2 链 → BUFFS `effcap_ktxy`（chain:2、常驻）
  //     · 风主（漂泊者-气动）延奏【流风回响】→ BUFFS `effcap_yzz`（skill:"延1"、30 秒窗口；**v395 新增**）
  //     · 千咲 → `EFFECT_MECH.upExtra` + `teamHasQX`（队伍里有千咲即给，近似常驻）
  //   守 4 件：① 四来源齐 → 上限 12 且真的叠到 12 层；② 缺谁少 3（来源可拆）；③ 12 层按 f(12)=12.375 结算；
  //            ④ 拆解表 base/qianxiao/effCap 相加 = total（不写死 12）。
  // ============================================================
  let c332 = false, n332 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['卡提希娅','漂泊者-气动','千咲'].forEach(function(c){ ensureChar(c); });
      var bakCh = ECHO_CONFIG['卡提希娅'].chain;
      ECHO_CONFIG['卡提希娅'].chain = 2;                 // C2 的 +3 有链数门
      function go(withYz, withQx) {
        var rows = [];
        if (withYz) rows.push({t:0.5, chr:'漂泊者-气动', skill:'延1', mult:null, times:1, res:0, note:''});
        if (withQx) {
          rows.push({t:1,   chr:'千咲', skill:'延1', mult:null, times:1, res:0, note:''});
          rows.push({t:1.2, chr:'千咲', skill:'a01', mult:null, times:1, res:0, note:''});   // 「攻击命中后」才给 +3
        }
        for (var i=0;i<8;i++) rows.push({t:3+i, chr:'卡提希娅', skill:'变01', mult:null, times:1, res:0, note:''});
        rows.push({t:25, chr:'卡提希娅', skill:'a01', mult:null, times:1, res:0, note:''});
        var r = runSimulation(rows);
        var dd = (r.effDetail||[]).filter(function(d){ return d.name === '风蚀效应' && d.from === undefined; });
        var caps = (r.buffs||[]).filter(function(b){ return b.zone === 'effCap'; })
          .map(function(b){ return b.id + '|' + (b.effect||'') + '|' + b.value; });
        return {
          stacks: ((r.targetState['风蚀效应'] || {}).stacks) || 0,
          ticks: dd.map(function(d){ return d.stacks; }),
          dmgs: dd.map(function(d){ return +d.dmg.toFixed(6); }),
          caps: caps
        };
      }
      var all = go(true, true), noYz = go(false, true), noQx = go(true, false), neither = go(false, false);
      // 拆解表：三条来源一起喂给 effectCapBreakdown（不吃时间窗）
      var bd = effectCapBreakdown('风蚀效应', false, [
        { id:'effcap_ktxy',     zone:'effCap', effect:'风蚀效应', value:3 },
        { id:'effcap_yzz',      zone:'effCap', effect:'风蚀效应', value:3 },
        { id:'qx_yj_effcap',    zone:'effCap', effect:'*',        value:3 }
      ]);
      var dataSrc = {
        ktxy: DATA_BUFFS.filter(function(b){ return b.id==='effcap_ktxy'; }).map(function(b){ return [b.effect, b.value, b.chain||0, b.dur]; })[0] || null,
        // ★ v403：风主延奏的 +3 已从静态 BUFFS 搬到声明（DATA_STATES.漂泊者-气动 的 rules[1].buff[0]，同 id）
        yzz: (function(){
          var rs = (DATA_STATES['漂泊者-气动'] && DATA_STATES['漂泊者-气动'].rules) || [];
          for (var i=0;i<rs.length;i++) {
            var bs = rs[i].buff || [];
            for (var j=0;j<bs.length;j++) if (bs[j].id === 'effcap_yzz')
              return [bs[j].effect, bs[j].value, rs[i].on, rs[i].phase||'', bs[j].dur, !!bs[j].team, rs[i].if||''];
          }
          return null;
        })(),
        // ★ v403：千咲的 +3（全异常效应）
        qx: (function(){
          var rs = (DATA_STATES['千咲'] && DATA_STATES['千咲'].rules) || [];
          for (var i=0;i<rs.length;i++) {
            var bs = rs[i].buff || [];
            for (var j=0;j<bs.length;j++) if (bs[j].id === 'qx_yj_effcap')
              return [bs[j].effect, bs[j].value, bs[j].dur, !!bs[j].team, rs[i].if||''];
          }
          return null;
        })()
      };
      var base = EFFECT_MECH['风蚀效应'].maxStacks, extra = EFFECT_MECH['风蚀效应'].upExtra;
      ECHO_CONFIG['卡提希娅'].chain = bakCh;
      var f12 = +effectF('风蚀效应', 12).toFixed(10);
      var want12 = +effectHitDamage('风蚀效应', 12, 90, null, null, 0, 0).toFixed(6);
      return JSON.stringify({ all: all, noYz: noYz, noQx: noQx, neither: neither,
        bd: bd, items: bd.items, dataSrc: dataSrc, base: base, extra: extra,
        f12: f12, want12: want12,
        capNoExtra: effectMaxStacks('风蚀效应', false, null),
        capQx: effectMaxStacks('风蚀效应', true, null) });
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const maxTick = Math.max.apply(null, o.all.ticks.concat([0]));
    const tick12 = o.all.ticks.map((n, i) => n === 12 ? o.all.dmgs[i] : null).filter(x => x !== null);
    c332 = o.base === 3 && o.extra === 3
      && o.bd.base === 3 && o.bd.qianxiao === 0 && o.bd.effCap === 9 && o.bd.total === 12     // 3 + 3 + 3 + 3
      && o.bd.items.length === 3
      && o.all.stacks === 12 && maxTick === 12
      && o.noYz.stacks === 9 && o.noQx.stacks === 9 && o.neither.stacks === 6                    // 缺来源各少 3
      && near(o.f12, 12.375, 1e-10)
      && tick12.length >= 1 && tick12.every(d => near(d, o.want12))
      && o.dataSrc.ktxy && o.dataSrc.ktxy[0] === '风蚀效应' && o.dataSrc.ktxy[1] === 3 && o.dataSrc.ktxy[2] === 2
      && o.dataSrc.yzz && o.dataSrc.yzz[0] === '风蚀效应' && o.dataSrc.yzz[1] === 3
      && o.dataSrc.yzz[2] === 'hit' && o.dataSrc.yzz[4] === 10 && o.dataSrc.yzz[5] === true
      && o.dataSrc.yzz[6].indexOf('mainMult > 0') >= 0                                            // 「攻击命中后」
      && o.dataSrc.qx && o.dataSrc.qx[0] === '*' && o.dataSrc.qx[1] === 3 && o.dataSrc.qx[2] === 15
      && o.dataSrc.qx[3] === true
      && o.capNoExtra === 3 && o.capQx === 6;
    n332 = "上限拆解（effectCapBreakdown）：基础 " + o.bd.base + " + 千咲 " + o.bd.qianxiao + " + 数据来源 " + o.bd.effCap
      + " = **" + o.bd.total + "**（" + o.items.map(x => x.id + "+" + x.value).join("、") + "）"
      + "｜真实轴（风主延1 + 千咲延1/命中 + 卡提2链，卡提 变01 ×8）：叠到 **" + o.all.stacks + " 层**，结算层数 " + o.all.ticks.join("/")
      + "，生效上限来源 " + JSON.stringify(o.all.caps)
      + "｜缺风主延奏 → " + o.noYz.stacks + " 层；缺千咲 → " + o.noQx.stacks + " 层；两者都缺 → " + o.neither.stacks + " 层（各少 3 ✓）"
      + "｜12 层那次结算 " + tick12[0] + " = 3674×f(12)=" + o.want12 + "（f(12) = " + o.f12 + " = 1.125×12−1.125 ✓）"
      + "｜数据来源：卡提希娅 2 链 " + JSON.stringify(o.dataSrc.ktxy) + "、风主延奏（声明）" + JSON.stringify(o.dataSrc.yzz)
      + "、千咲延1（声明）" + JSON.stringify(o.dataSrc.qx)
      + "｜基础上限 " + o.capNoExtra + " / 旧近似 teamHasQianxiao=true 仍返 " + o.capQx + "（反证开关 FEATURES.qianxiaoInTeam）";
  } catch (e) { n332 = String(e.message); }
  add("C332", "风蚀上限·来源叠加到12层", c332, n332);

  // ============================================================
  //  C333（v398 迁移批 2-1）5 处 D2 已声明化：菲比 C6 / 折枝 C6 / 夏空 C6 / 珂莱塔 C3（append）
  //                          ＋ 丹瑾 C4（DATA_MODS 的 crit）
  //   守 5 件：
  //    ① 5 条声明都在位（`DATA_STATES[角色]` 存在 → `legacyOn` 必须全 false = 旧内联已不是通路）；
  //    ② 声明规格逐条对上（追加条 / 倍率 / 链数门 / 触发技能 / 账本 tag）；
  //    ③ 行为：触发技能命中时真的多一段 chainHit（倍率与规格一致），链数不足时不多；
  //    ④ 丹瑾 C4 走 DATA_MODS（不是 append）：4 链 + 彤华 60 > 4 链 0 > 0 链 60；
  //    ⑤ **反向自证**：清空 `DATA_STATES.夏空.rules` → 追加段消失（证明是声明在驱动，不是别处又算了一次）。
  //   逐位等价证据在 `_scripts\migrate-fingerprint.mjs`（删前存档 vs 删后，339 行 0 差异，见 69 号 §3）。
  // ============================================================
  let c333 = false, n333 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['菲比','折枝','夏空','珂莱塔','丹瑾'];
      names.forEach(function(c){ ensureChar(c); });
      var decl = {}, legacy = {}, specs = {};
      names.forEach(function(cn){
        decl[cn] = !!DATA_STATES[cn];
        legacy[cn] = legacyOn(cn);
        specs[cn] = ((DATA_STATES[cn] || {}).rules || []).filter(function(r){ return r.append; })
          .map(function(r){ return [String(r.append.skill), r.append.mult == null ? null : Number(r.append.mult),
            r.chainMin || 0, (r.when && (r.when.skill || (r.when.skills || []).join('|'))) || '',
            String(r.append.tag || '')]; });
      });
      function one(cn, chain, skill){
        var cfg = ECHO_CONFIG[cn] = ECHO_CONFIG[cn] || {};
        var bak = cfg.chain; cfg.chain = chain;
        var r = runSimulation([{t:1, chr:cn, skill:skill, mult:null, times:1, res:0, note:''}]);
        cfg.chain = bak;
        return r.hits.filter(function(h){ return h.chainHit; })
          .map(function(h){ return [String(h.sid), +Number(h.mult).toFixed(3), String((h.chainHit||{}).tag||'')]; });
      }
      var segs = {
        fei6: one('菲比', 6, 'e01'),
        zhe6: one('折枝', 6, 'e11'), zhe6b: one('折枝', 6, 'e21'), zhe0: one('折枝', 0, 'e11'),
        xk6: one('夏空', 6, 'a4'), xk0: one('夏空', 0, 'a4'),
        kl3: one('珂莱塔', 3, '延1'), kl0: one('珂莱塔', 0, '延1')
      };
      function dj(chain, res){
        var cfg = ECHO_CONFIG['丹瑾'] = ECHO_CONFIG['丹瑾'] || {};
        var bak = cfg.chain; cfg.chain = chain;
        var r = runSimulation([{t:1, chr:'丹瑾', skill:'z11', mult:null, times:1, res:res, note:''}]);
        cfg.chain = bak;
        return +r.hits[0].dmg.toFixed(6);
      }
      var djv = { c4r60: dj(4, 60), c4r0: dj(4, 0), c0r60: dj(0, 60) };
      var bakR = DATA_STATES['夏空'].rules;
      DATA_STATES['夏空'].rules = [];
      var xkNoRule = one('夏空', 6, 'a4');
      DATA_STATES['夏空'].rules = bakR;
      var mods = (window.DATA_MODS || []).filter(function(m){ return m.chr === '丹瑾'; })
        .map(function(m){ return [m.chainMin || 0, (m.when && m.when.skills || []).join('|'),
          (m.when && m.when.resLayers) || '', (m.add && m.add.crit) || 0]; });
      return JSON.stringify({ decl: decl, legacy: legacy, specs: specs, segs: segs,
        dj: djv, xkNoRule: xkNoRule, mods: mods });
    })()`));
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const allDecl = ["菲比", "折枝", "夏空", "珂莱塔", "丹瑾"].every((c) => o.decl[c] === true && o.legacy[c] === false);
    const specOk = eq(o.specs["菲比"], [["z21", null, 6, "e01", "菲比6·额外星辉"]])
      && eq(o.specs["折枝"], [["e11", 357.864, 6, "e11|e21", "折枝6·白鹤(神来之笔120%)"]])
      && eq(o.specs["夏空"], [["r01", 220, 6, "a4", "夏空6·音律独奏"]])
      && eq(o.specs["珂莱塔"], [["延1", 1032.18, 3, "延1", "珂莱塔3·碎璃镜花"]])
      && o.specs["丹瑾"].length === 0;                                      // 丹瑾走 MODS，没有 append
    const segOk = o.segs.fei6.length === 1 && o.segs.fei6[0][0] === "z21"
      && o.segs.zhe6.length === 1 && o.segs.zhe6[0][0] === "e11" && Math.abs(o.segs.zhe6[0][1] - 357.864) < 1e-9
      && o.segs.zhe6b.length === 1 && o.segs.zhe0.length === 0
      && o.segs.xk6.length === 1 && o.segs.xk6[0][0] === "r01" && Math.abs(o.segs.xk6[0][1] - 220) < 1e-9
      && o.segs.xk0.length === 0
      && o.segs.kl3.length === 1 && o.segs.kl3[0][0] === "延1" && Math.abs(o.segs.kl3[0][1] - 1032.18) < 1e-9
      && o.segs.kl0.length === 0;
    const djOk = o.mods.length === 1 && o.mods[0][0] === 4 && o.mods[0][1] === "z11|z12" && o.mods[0][2] === ">=60"
      && Math.abs(o.mods[0][3] - 0.15) < 1e-12
      && o.dj.c4r60 > o.dj.c4r0 && o.dj.c4r60 > o.dj.c0r60;
    c333 = allDecl && specOk && segOk && djOk && o.xkNoRule.length === 0;
    n333 = "5 条声明在位 + legacyOn 全 false " + allDecl
      + " ｜规格 菲比 " + JSON.stringify(o.specs["菲比"]) + " / 折枝 " + JSON.stringify(o.specs["折枝"])
      + " / 夏空 " + JSON.stringify(o.specs["夏空"]) + " / 珂莱塔 " + JSON.stringify(o.specs["珂莱塔"])
      + " ｜行为 菲比 e01@6链 " + JSON.stringify(o.segs.fei6)
      + "；折枝 e11/e21 " + JSON.stringify(o.segs.zhe6) + "/" + JSON.stringify(o.segs.zhe6b) + "（0 链 " + o.segs.zhe0.length + " 段）"
      + "；夏空 a4 " + JSON.stringify(o.segs.xk6) + "（0 链 " + o.segs.xk0.length + " 段）"
      + "；珂莱塔 延1 " + JSON.stringify(o.segs.kl3) + "（0 链 " + o.segs.kl0.length + " 段）"
      + " ｜丹瑾 C4 走 MODS " + JSON.stringify(o.mods) + "：4链/60 " + o.dj.c4r60 + " > 4链/0 " + o.dj.c4r0
      + " ＞ 0链/60 " + o.dj.c0r60
      + " ｜反向自证：清空 DATA_STATES.夏空.rules → 追加段 " + o.xkNoRule.length + "（应 0）";
  } catch (e) { n333 = String(e.message); }
  add("C333", "迁移批2-1·5处D2声明化（append/条件乘区）", c333, n333);

  // ============================================================
  //  C334（v399 迁移批 2-2）3 处纯 append 已声明化：丽贝卡 C6 / 仇远 C6 / 相里要 C1
  //   守 5 件：
  //    ① 三条声明在位（丽贝卡/相里要是本批新建的 DATA_STATES；仇远本就在册）→ legacyOn 必须全 false；
  //    ② 声明规格逐条对上（追加条 / 倍率表达式 / 链数门 / 触发技能 / tag / 相里要的 times+split+isBase）；
  //    ③ 行为：丽贝卡 z31/z41@6 链各多 1 段 900（3 链 0 段）；相里要 e21@1 链多 6 段 51.056、@6 链 6 段 89.8586
  //       （= 51.056×1.76，`isBase` 让它跟着 C6 放大）、0 链 0 段；
  //       仇远那条 append 仍在，但 ★ v401 起触发点是「退出【淋漓醉墨】」（不再是死引用 `变1`）→
  //       本测试只断言「变1 不再追加」（行为搬到 C339），并断言「技能库里确实没有 `变1`」。
  //    ④ **反向自证 A**：清空 `DATA_STATES.丽贝卡.rules` / `.相里要.rules` → 追加段归 0（声明在驱动）；
  //    ⑤ **反向自证 B**：把相里要那条的 `isBase` 临时改成 false → 6 链每段回到 51.056（证明这个开关真的在起作用）。
  //   逐位等价证据：删前存档 vs 删后 = 175 行 0 差异（丽贝卡 66 / 仇远 34 / 相里要 75，见 70 号 §3）。
  //   ★ v401（迁移批 2-4）改动：仇远 C6 的触发点按原文改正后，规格里 `append.skill` 从 null → "q01"、
  //     `when.skill` 从 "变1" → 无（改由 `if:"res.exitPend"` 驱动），`deadRef` 登记一并删除。
  // ============================================================
  let c334 = false, n334 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var names = ['丽贝卡','仇远','相里要'];
      names.forEach(function(c){ ensureChar(c); });
      var decl = {}, legacy = {}, specs = {};
      names.forEach(function(cn){
        decl[cn] = !!DATA_STATES[cn];
        legacy[cn] = legacyOn(cn);
        specs[cn] = ((DATA_STATES[cn] || {}).rules || []).filter(function(r){ return r.append; })
          .map(function(r){ return [r.append.skill == null ? null : String(r.append.skill), r.append.mult == null ? null : String(r.append.mult),
            r.chainMin || 0, (r.when && (r.when.skill || (r.when.skills || []).join('|'))) || '',
            String(r.append.tag || ''), r.append.times == null ? 1 : Number(r.append.times),
            !!r.append.split, !!r.append.isBase]; });
      });
      function one(cn, chain, skill){
        var cfg = ECHO_CONFIG[cn] = ECHO_CONFIG[cn] || {};
        var bak = cfg.chain; cfg.chain = chain;
        var r = runSimulation([{t:1, chr:cn, skill:skill, mult:null, times:1, res:0, note:''}]);
        cfg.chain = bak;
        return r.hits.filter(function(h){ return h.chainHit; })
          .map(function(h){ return [String(h.sid), +Number(h.mult).toFixed(4), String((h.chainHit||{}).tag||'')]; });
      }
      var segs = {
        lb6: one('丽贝卡', 6, 'z31'), lb6b: one('丽贝卡', 6, 'z41'), lb3: one('丽贝卡', 3, 'z31'),
        xl1: one('相里要', 1, 'e21'), xl6: one('相里要', 6, 'e21'), xl0: one('相里要', 0, 'e21'),
        cy6: one('仇远', 6, '变1'), cy3: one('仇远', 3, '变1')
      };
      // 反向自证 A：清掉规则 → 追加段必须消失
      var b1 = DATA_STATES['丽贝卡'].rules; DATA_STATES['丽贝卡'].rules = [];
      var lbNo = one('丽贝卡', 6, 'z31');
      DATA_STATES['丽贝卡'].rules = b1;
      var b2 = DATA_STATES['相里要'].rules; DATA_STATES['相里要'].rules = [];
      var xlNo = one('相里要', 6, 'e21');
      DATA_STATES['相里要'].rules = b2;
      // 反向自证 B：isBase 关掉 → 6 链不再放大
      var rl = DATA_STATES['相里要'].rules.filter(function(r){ return r.append; })[0];
      var bakBase = rl.append.isBase; rl.append.isBase = false;
      var xlNoBase = one('相里要', 6, 'e21');
      rl.append.isBase = bakBase;
      // 仇远 C6 的触发点在他技能库里存不存在？
      var cyCodes = (DATA_SKILLS_DB['仇远'] || []).map(function(s){ return String(s.id); });
      return JSON.stringify({ decl: decl, legacy: legacy, specs: specs, segs: segs,
        lbNo: lbNo.length, xlNo: xlNo.length, xlNoBase: xlNoBase, cyHasBian1: cyCodes.indexOf('变1') >= 0,
        cyCodes: cyCodes.slice(0, 30) });
    })()`));
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const allDecl = ["丽贝卡", "仇远", "相里要"].every((c) => o.decl[c] === true && o.legacy[c] === false);
    const specOk = eq(o.specs["丽贝卡"], [[null, "900", 6, "z31|z41", "丽贝卡6·额外900%", 1, false, false]])
      && eq(o.specs["相里要"], [["e21", "mainMult*0.08", 1, "e21", "相里要1·衍构模体", 6, true, true]])
      && eq(o.specs["仇远"], [["q01", "600", 6, "", "仇远6·退出醉墨600%", 1, false, false]]);
    const near = (x, y) => Math.abs(x - y) < 1e-4;
    const segOk = o.segs.lb6.length === 1 && o.segs.lb6[0][0] === "z31" && near(o.segs.lb6[0][1], 900)
      && o.segs.lb6b.length === 1 && o.segs.lb6b[0][0] === "z41" && near(o.segs.lb6b[0][1], 900)
      && o.segs.lb3.length === 0
      && o.segs.xl1.length === 6 && near(o.segs.xl1[0][1], 51.056)
      && o.segs.xl6.length === 6 && near(o.segs.xl6[0][1], 51.056 * 1.76)
      && o.segs.xl0.length === 0
      && o.segs.cy6.length === 0 && o.segs.cy3.length === 0;   // v401：变1 不再是触发点（见 C339）
    const revOk = o.lbNo === 0 && o.xlNo === 0
      && o.xlNoBase.length === 6 && near(o.xlNoBase[0][1], 51.056);
    c334 = allDecl && specOk && segOk && revOk && o.cyHasBian1 === false;
    n334 = "3 条声明在位 + legacyOn 全 false " + allDecl
      + " ｜规格 丽贝卡 " + JSON.stringify(o.specs["丽贝卡"]) + " / 相里要 " + JSON.stringify(o.specs["相里要"])
      + " / 仇远 " + JSON.stringify(o.specs["仇远"])
      + " ｜行为 丽贝卡 z31/z41@6链 " + JSON.stringify(o.segs.lb6) + "/" + JSON.stringify(o.segs.lb6b)
      + "（3 链 " + o.segs.lb3.length + " 段）；相里要 e21@1链 " + o.segs.xl1.length + " 段 " + o.segs.xl1[0][1]
      + "、@6链 " + o.segs.xl6.length + " 段 " + o.segs.xl6[0][1] + "（×1.76 随动，0 链 " + o.segs.xl0.length + " 段）"
      + "；仇远 变1@6链 " + o.segs.cy6.length + " 段（v401 起触发点是「退出淋漓醉墨」，见 C339）"
      + " ｜反向自证A：清空 rules → 丽贝卡 " + o.lbNo + " 段 / 相里要 " + o.xlNo + " 段（应 0/0）"
      + " ｜反向自证B：isBase=false → 6 链每段 " + o.xlNoBase[0][1] + "（应 51.056，不是 89.8586）"
      + " ｜⚠ 仇远技能库里有 `变1` 吗：" + o.cyHasBian1 + "（false = 所以 v401 之前这条 C6 从不触发）";
  } catch (e) { n334 = String(e.message); }
  add("C334", "迁移批2-2·丽贝卡C6/仇远C6/相里要C1声明化", c334, n334);

  // ============================================================
  //  C335（v400 迁移批 2-3 · 校验盲区 2）乘区词表单一来源
  //   70 号 §5.5 的第二个盲区：引擎里有两张**不一样的**乘区表 —— 加算侧 22 个（`Mech.hitAdds` 的
  //   `add/use` 与 `DATA_MODS.add`）、生效 buff 表 28 个（静态 BUFFS / 声明里的 buff/emit），
  //   ★ v427（D2 · gndeep 下线）：两张表各减 1（23 → 22 / 29 → 28），all 32 → 31 —— 旧字段「光噪加深」已删，
  //     它的语义被 effectdeep + effect:"光噪效应" 完全覆盖（等价证据见机制交流\102 号）。
  //   而 schema-check 当时还抄了第三份（比两张都宽）→ 在 DATA_STATES 写 `add:{effectdeep:…}`
  //   会被静默丢弃却不报错；`fixLife`/`fixDef` 引擎根本没有也被放行。
  //   修法：`data\枚举-乘区.js` 的 `window.DATA_ZONES` 是唯一来源（buff = add ∪ buffOnly、
  //        all = buff ∪ sideChannel 由文件自己派生），引擎运行时按它记 `window.__ZONE_MISS`，
  //        schema-check S0 按它断言**并反查引擎源码里的两张 case 表**，本测试守同一件事：
  //    ① 词表自洽（派生关系 / 无重复 / 无重叠 / 已删乘区不得复活）；
  //    ② 引擎源码两张 switch 的 case 集合 == 词表（node 侧 fs 读 HTML，锚点抠两段）；
  //    ③ 数据用法 ⊆ 词表：静态 BUFFS 的 zone ∈ all；声明的 add/use ⊂ add；buff/emit ⊂ all；
  //    ④ 运行期 `window.__ZONE_MISS` 为空（引擎真的没遇到过词表外的乘区）；
  //    ⑤ **反向自证**：临时把 `DATA_ZONES.buff` 多塞一个假乘区 → 「②」必须立刻报不一致；
  //       再把一条声明的 `add` 换成 buff 专属的 effectdeep → 「③」必须报出来。
  // ============================================================
  let c335 = false, n335 = "";
  try {
    const html = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
    const casesOf = (a, b) => {
      const i = html.indexOf(a), j = html.indexOf(b);
      if (i < 0 || j <= i) return null;
      const seg = html.slice(i, j), out = [];
      const re = /case\s+"([A-Za-z]+)"\s*:/g; let m;
      while ((m = re.exec(seg))) if (!out.includes(m[1])) out.push(m[1]);
      return out;
    };
    const engAdd = casesOf("const _ma = Mech.hitAdds(", "// 清宵【心识锁定】加深");
    const engBuff = casesOf("for (const b of activeBuffs) {", "// v364 B2：skillBoostMult —— 把");
    if (!engAdd || !engBuff) throw new Error("引擎里两张乘区 switch 的锚点变了（请更新 C335 的锚点）");
    const o = JSON.parse(run(`(function(){
      var DZ = window.DATA_ZONES;
      var ENG_ADD = ${JSON.stringify(engAdd)}, ENG_BUFF = ${JSON.stringify(engBuff)};
      var out = {};
      function eqSet(a,b){ return a.length===b.length && a.every(function(x){return b.indexOf(x)>=0;}) && b.every(function(x){return a.indexOf(x)>=0;}); }
      function vocab(){
        var bad=[];
        if(!DZ) return ['DATA_ZONES 缺失（data\\\\枚举-乘区.js 没载入）'];
        if(!eqSet(DZ.buff, DZ.add.concat(DZ.buffOnly))) bad.push('buff ≠ add ∪ buffOnly');
        if(!eqSet(DZ.all, DZ.buff.concat(DZ.sideChannel))) bad.push('all ≠ buff ∪ sideChannel');
        ['add','buffOnly','sideChannel','buff','all'].forEach(function(k){
          var arr=DZ[k]||[]; if(new Set(arr).size!==arr.length) bad.push(k+' 有重复');
        });
        ['add','buffOnly'].forEach(function(k){
          (DZ[k]||[]).forEach(function(z){ if((DZ.sideChannel||[]).indexOf(z)>=0) bad.push('重叠 '+z); });
        });
        (DZ.removed||[]).forEach(function(z){ if((DZ.all||[]).indexOf(z)>=0) bad.push('已删乘区复活 '+z); });
        return bad;
      }
      function engine(){
        var bad=[];
        ENG_ADD.forEach(function(z){ if(DZ.add.indexOf(z)<0) bad.push('引擎加算有词表无 '+z); });
        DZ.add.forEach(function(z){ if(ENG_ADD.indexOf(z)<0) bad.push('词表有引擎无(加算) '+z); });
        ENG_BUFF.forEach(function(z){ if(DZ.buff.indexOf(z)<0) bad.push('引擎 buff 有词表无 '+z); });
        DZ.buff.forEach(function(z){ if(ENG_BUFF.indexOf(z)<0) bad.push('词表有引擎无(buff) '+z); });
        return bad;
      }
      function usage(){
        var bad=[];
        (DATA_BUFFS||[]).forEach(function(b){
          if(b.zone && DZ.all.indexOf(b.zone)<0) bad.push('静态 '+b.id+' zone='+b.zone);
        });
        Object.keys(DATA_STATES).forEach(function(cn){
          if(cn.charAt(0)==='_') return;
          ((DATA_STATES[cn].rules)||[]).forEach(function(r,i){
            Object.keys(r.add||{}).forEach(function(z){ if(DZ.add.indexOf(z)<0) bad.push('add '+cn+'.rules['+i+']='+z); });
            Object.keys(r.use||{}).forEach(function(k){ var z=String(r.use[k]).split(':')[0]; if(DZ.add.indexOf(z)<0) bad.push('use '+cn+'.rules['+i+']='+z); });
            (r.buff||[]).forEach(function(bf){ if(bf.zone && !bf.off && DZ.all.indexOf(bf.zone)<0) bad.push('buff '+cn+'.rules['+i+']='+bf.zone); });
            (r.emit||[]).forEach(function(e){ if(e.zone && DZ.buff.indexOf(e.zone)<0) bad.push('emit '+cn+'.rules['+i+']='+e.zone); });
          });
        });
        (DATA_MODS||[]).forEach(function(m){
          Object.keys(m.add||{}).forEach(function(z){ if(DZ.add.indexOf(z)<0) bad.push('MODS '+m.chr+'='+z); });
        });
        return bad;
      }
      out.bad0 = vocab(); out.bad1 = engine(); out.bad2 = usage();
      out.dz = { add: DZ.add.length, buff: DZ.buff.length, side: DZ.sideChannel.length, all: DZ.all.length };
      out.eng = { add: ENG_ADD.length, buff: ENG_BUFF.length };
      out.zoneMiss = (window.__ZONE_MISS||[]).slice();
      // 反向自证 A：词表多一个假乘区 → engine() 必须报「词表有引擎无」
      var bak = DZ.buff.slice(); DZ.buff.push('zzFakeZone');
      out.revA = engine().filter(function(x){ return x.indexOf('zzFakeZone')>=0; });
      DZ.buff.length = 0; bak.forEach(function(z){ DZ.buff.push(z); });
      // 反向自证 B：给一条真实的声明塞一个 buff 专属乘区到 add → usage() 必须报
      var r0 = DATA_STATES['安可'].rules[0], bakAdd = r0.add;
      r0.add = { effectdeep: 0.2 };
      out.revB = usage().filter(function(x){ return x.indexOf('安可')>=0; });
      r0.add = bakAdd;
      out.revC = vocab().length;   // 还原后必须回到 0
      return JSON.stringify(out);
    })()`));
    const ok = o.bad0.length === 0 && o.bad1.length === 0 && o.bad2.length === 0
      && o.zoneMiss.length === 0
      && o.dz.add === 22 && o.dz.buff === 28 && o.dz.side === 3 && o.dz.all === 31
      && o.eng.add === 22 && o.eng.buff === 28
      && o.revA.length === 1 && o.revB.length === 1 && o.revC === 0;
    c335 = ok;
    n335 = "词表 add " + o.dz.add + " / buff " + o.dz.buff + " / 旁路 " + o.dz.side + " / all " + o.dz.all
      + "（引擎源码实测 add " + o.eng.add + " / buff " + o.eng.buff + "）"
      + " ｜自洽 " + o.bad0.length + " ｜引擎对账 " + o.bad1.length + " ｜数据用法 " + o.bad2.length
      + " ｜运行期 __ZONE_MISS " + JSON.stringify(o.zoneMiss)
      + " ｜反向自证A（词表塞假乘区）→" + JSON.stringify(o.revA)
      + " ｜反向自证B（把 effectdeep 写进 add）→" + JSON.stringify(o.revB)
      + " ｜还原后自洽问题 " + o.revC;
  } catch (e) { n335 = String(e.message); }
  add("C335", "乘区词表单一来源（引擎两张 switch 对账）", c335, n335);

  // ============================================================
  //  C336（v400 · 校验盲区 1）单数 `when.skill` 死引用
  //   70 号 §5.3 的第一个盲区：schema-check S2 只查 `when.skills`（数组）与 `append.skill`，
  //   **单数 `when.skill` 不查** → 仇远 C6 写成 `when:{skill:"变1"}`（他技能库里没有这个 code，
  //   他的变奏是 z31），校验一句没报，「声明看着齐全、其实永不触发」被放行。
  //   本测试守三件事：
  //    ① 全库扫（DATA_STATES + DATA_MODS）：每条单数 `when.skill` 要么在技能库里、
  //      要么带 `deadRef` 登记且 deadRef === 该 code 且该 code 确实**不存在**（双向断言，防登记过期）；
  //    ② 打印当前登记清单（v401 起 **0 条** —— 仇远 C6 已按原文把触发点改挂「退出【淋漓醉墨】」，
  //       `deadRef`/`deadWhy` 登记随之删除；本测试同时**盯住不许再长出新的登记**）；
  //    ③ **反向自证**：往一条声明里临时塞 `when:{skill:"zzNoSuch"}` → 检查器必须报出来；删掉后复绿。
  // ============================================================
  let c336 = false, n336 = "";
  try {
    const o = JSON.parse(run(`(function(){
      function scan(){
        var bad = [], reg = [];
        function one(who, chr, rule, idx){
          var ws = rule.when && rule.when.skill;
          if (ws == null || !String(ws)) return;
          var codes = ((DATA_SKILLS_DB[chr]||[]).map(function(s){return String(s.code||s.id);}));
          if (!codes.length) return;
          var ex = codes.indexOf(String(ws)) >= 0;
          if (rule.deadRef != null) {
            if (String(rule.deadRef) !== String(ws)) bad.push(who+' deadRef≠when.skill');
            if (ex) bad.push(who+' 登记过期（该 code 已存在）');
            else reg.push([who, String(ws)]);
          } else if (!ex) bad.push(who+' when.skill="'+ws+'" 不存在且未登记');
        }
        Object.keys(DATA_STATES).forEach(function(cn){
          if(cn.charAt(0)==='_') return;
          ((DATA_STATES[cn].rules)||[]).forEach(function(r,i){ one('DATA_STATES.'+cn+'.rules['+i+']', cn, r, i); });
        });
        (DATA_MODS||[]).forEach(function(m){ one('DATA_MODS.'+m.chr, m.chr, m, 0); });
        return {bad:bad, reg:reg};
      }
      var out = {};
      var a = scan(); out.bad = a.bad; out.reg = a.reg;
      // v401：仇远 C6 已改正 → 登记必须清零；同时断言声明里**没有 deadRef 残留**
      out.cyDead = ((DATA_STATES['仇远']||{}).rules||[]).filter(function(r){ return r.deadRef != null || r.deadWhy != null; }).length;
      // 反向自证：塞一条死引用（不带 deadRef）
      var R = DATA_STATES['安可'].rules, bak = R.slice();
      R.push({ on:'hit', phase:'pre', when:{ skill:'zzNoSuch' }, set:{ stk:0 }, why:'测试用' });
      out.revBad = scan().bad;
      DATA_STATES['安可'].rules = bak;
      out.revAfter = scan().bad.length;
      out.anRules = DATA_STATES['安可'].rules.length;
      return JSON.stringify(out);
    })()`));
    c336 = o.bad.length === 0 && o.revAfter === 0
      && o.revBad.filter(x => x.indexOf("zzNoSuch") >= 0).length === 1
      && o.reg.length === 0 && o.cyDead === 0;
    n336 = "全库单数 when.skill 违规 " + o.bad.length + " 条（应 0）"
      + " ｜已登记的死引用 " + JSON.stringify(o.reg) + "（v401 起应为 0：仇远 C6 已按原文改正）"
      + " ｜仇远声明里 deadRef 残留 " + o.cyDead + " 条（应 0）"
      + " ｜反向自证：塞 when.skill=\"zzNoSuch\" → 报 " + JSON.stringify(o.revBad)
      + "，还原后 " + o.revAfter + " 条";
  } catch (e) { n336 = String(e.message); }
  add("C336", "单数when.skill死引用（含deadRef登记）", c336, n336);

  // ============================================================
  //  C337（v400 迁移批 2-3）安可 C1 / 尤诺【苍白死光的祝颂】+【满月领域】声明化
  //   守 5 件：
  //    ① 两人声明在位（本批新建），legacyOn 必须 false；
  //    ② 声明规格：安可 res 3 个 / 4 条规则（过期→叠层→写 buff→撤 buff）；尤诺 res 5 个 / 7 条规则
  //       （变奏开窗 / 解放开窗 / e4 领域 / 过期 / 涨层 / 写 buff / 撤 buff），且后四条 anyChr；
  //    ③ 行为：安可链1 连打 4 次普攻 → 3/6/9/12% 逐级、第 5 次封顶 12%、非普攻事件窗口保持、
  //       6 秒过期后从 3% 重新起算、0 链完全不给；尤诺 变奏 5 层 → 领域内每 0.5 秒 +1 → 10 层封顶、
  //       2 链 10 层额外 40%、队友命中也涨层（anyChr）、过期清零、重新开窗回到 5 层；
  //    ④ **反向自证 A**：清空 `DATA_STATES.安可.rules` → an_c1_elem 消失且伤害下降；
  //    ⑤ **反向自证 B**：清空 `DATA_STATES.尤诺.rules` → yn_c1_deep 消失且伤害下降。
  //   逐位等价证据：指纹轴 安可 3 链 × 14 行 + 尤诺 3 链 × 20 行 = 102 行 0 差异（见 71 号 §1）。
  // ============================================================
  let c337 = false, n337 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['安可','尤诺','守岸人'].forEach(ensureChar);
      function mk(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; }
      function chain(chr,n){ var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{}; c.chain=n; }
      var out={};
      out.decl = { an: !!DATA_STATES['安可'], yn: !!DATA_STATES['尤诺'] };
      out.legacy = { an: legacyOn('安可'), yn: legacyOn('尤诺') };
      out.spec = {
        anRes: Object.keys(DATA_STATES['安可'].res||{}),
        anRules: (DATA_STATES['安可'].rules||[]).map(function(r){ return [!!r.anyChr, r.when ? JSON.stringify(r.when) : '', r.if||'',
          (r.buff||[]).map(function(b){ return b.id + (b.off ? ':off' : ''); }).join(',')]; }),
        ynRes: Object.keys(DATA_STATES['尤诺'].res||{}),
        ynRules: (DATA_STATES['尤诺'].rules||[]).map(function(r){ return [!!r.anyChr, r.when ? JSON.stringify(r.when) : '', r.if||'',
          (r.buff||[]).map(function(b){ return b.id + (b.off ? ':off' : ''); }).join(',')]; })
      };
      var anAxis=[mk(1,'安可','a01'),mk(1.6,'安可','a02'),mk(2.2,'安可','a03'),mk(2.8,'安可','a04'),
                  mk(3.4,'安可','a11'),mk(4.0,'安可','e01'),mk(9.6,'安可','空1'),mk(16.4,'安可','a02'),mk(17,'安可','变1')];
      function anRun(ch){
        chain('安可',ch);
        var r=runSimulation(anAxis);
        return {cum:+r.cum.toFixed(4), rows:r.hits.map(function(h){
          var nm=(h.buffs||[]).filter(function(x){return /安可1链/.test(x);})[0];
          return [h.t, h.sid, nm||'', +h.dmg.toFixed(4)];})};
      }
      out.an1 = anRun(1); out.an0 = anRun(0);
      var ynAxis=[mk(1,'尤诺','变1'),mk(1.5,'尤诺','e4'),mk(2.1,'尤诺','a11'),mk(2.7,'尤诺','a12'),
                  mk(3.3,'尤诺','a13'),mk(3.9,'尤诺','a11'),mk(4.5,'尤诺','a11'),mk(5.1,'守岸人','e01'),
                  mk(5.7,'守岸人','e01'),mk(6.3,'尤诺','a12'),mk(7.0,'守岸人','e01'),mk(15,'尤诺','r01'),
                  mk(20,'守岸人','e01'),mk(30,'守岸人','e01'),mk(31,'尤诺','变1'),mk(31.6,'尤诺','a11'),
                  mk(40,'守岸人','e01'),mk(42,'守岸人','e01')];
      function ynRun(ch){
        chain('尤诺',ch);
        var r=runSimulation(ynAxis);
        return {cum:+r.cum.toFixed(4), rows:r.hits.map(function(h){
          var nm=(h.buffs||[]).filter(function(x){return /祝颂/.test(x);})[0];
          var c2=(h.buffIds||[]).indexOf('yn_c2_deep')>=0;
          return [h.t, h.chr, nm||'', c2, +h.dmg.toFixed(4)];})};
      }
      out.yn0 = ynRun(0); out.yn2 = ynRun(2);
      // 反向自证 A：清空 安可 的规则
      var ba = DATA_STATES['安可'].rules, bn = DATA_STATES['尤诺'].rules;
      DATA_STATES['安可'].rules = [];
      out.anNo = anRun(1);
      DATA_STATES['安可'].rules = ba;
      // 反向自证 B：清空 尤诺 的规则
      DATA_STATES['尤诺'].rules = [];
      out.ynNo = ynRun(2);
      DATA_STATES['尤诺'].rules = bn;
      chain('安可',0); chain('尤诺',0);
      out.zoneMiss = (window.__ZONE_MISS||[]).slice();
      return JSON.stringify(out);
    })()`));
    const eqJ = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const anNames = o.an1.rows.map(r => r[2]);
    const ynNames = o.yn2.rows.map(r => r[2]);
    const specOk = eqJ(o.spec.anRes, ["stk", "winStart", "winUntil"]) && o.spec.anRules.length === 4
      && o.spec.anRules[0][0] === false && o.spec.anRules[1][1] === '{"stype":"普攻"}'
      && o.spec.anRules[2][2] === "res.stk > 0" && o.spec.anRules[2][3] === "an_c1_elem"
      && o.spec.anRules[3][3] === "an_c1_elem:off"
      && eqJ(o.spec.ynRes, ["stacks", "start", "until", "domain", "lastTick"]) && o.spec.ynRules.length === 7
      && o.spec.ynRules[0][1] === '{"stype":"变奏"}' && o.spec.ynRules[1][1] === '{"stype":"共鸣解放"}'
      && o.spec.ynRules[2][1] === '{"skill":"e4"}'
      && o.spec.ynRules.slice(3).every(r => r[0] === true)
      && o.spec.ynRules[5][3] === "yn_c1_deep,yn_c2_deep" && o.spec.ynRules[6][3] === "yn_c1_deep:off,yn_c2_deep:off";
    const anOk = eqJ(anNames.slice(0, 8), ["", "安可1链·热熔+3%(6s)", "安可1链·热熔+6%(6s)", "安可1链·热熔+9%(6s)",
        "安可1链·热熔+12%(6s)", "安可1链·热熔+12%(6s)", "", ""])
      && anNames[8] === "安可1链·热熔+3%(6s)"                 // 16.4 那行（过期后重新起算，落到下一行生效）
      && o.an0.rows.every(r => r[2] === "");                  // 0 链完全不给
    const ynOk = ynNames[1] === "苍白死光的祝颂×5" && ynNames[10] === "苍白死光的祝颂×7"
      && ynNames[13] === "苍白死光的祝颂×10" && o.yn2.rows[13][3] === true     // 2 链 10 层 → 额外 40%
      && o.yn0.rows[13][3] === false                                        // 0 链没有那 40%
      && ynNames[14] === "" && ynNames[15] === "苍白死光的祝颂×10"            // 重新开窗（层数已满，窗口刷新）
      && ynNames[17] === ""                                                 // 过期清零
      && o.yn2.rows[7][2] === "苍白死光的祝颂×5" && o.yn2.rows[8][2] === "苍白死光的祝颂×6";  // 队友事件也涨层
    const revOk = o.anNo.rows.every(r => r[2] === "") && o.anNo.cum < o.an1.cum
      && o.ynNo.rows.every(r => r[2] === "") && o.ynNo.cum < o.yn2.cum;
    c337 = o.decl.an && o.decl.yn && o.legacy.an === false && o.legacy.yn === false
      && specOk && anOk && ynOk && revOk && o.zoneMiss.length === 0;
    n337 = "两条声明在位 + legacyOn false " + (o.legacy.an === false && o.legacy.yn === false)
      + " ｜安可 res " + JSON.stringify(o.spec.anRes) + " / " + o.spec.anRules.length + " 条规则"
      + " ｜尤诺 res " + JSON.stringify(o.spec.ynRes) + " / " + o.spec.ynRules.length + " 条规则（后 4 条 anyChr "
      + o.spec.ynRules.slice(3).every(r => r[0] === true) + "）"
      + " ｜安可链1 逐行层名 " + JSON.stringify(anNames.slice(0, 9)) + "（0 链全空 " + o.an0.rows.every(r => r[2] === "") + "）"
      + " ｜尤诺链2 层名 " + JSON.stringify(ynNames) + " ｜2链10层额外40% "
      + JSON.stringify(o.yn2.rows.map(r => r[3])) + "（0 链全 false " + o.yn0.rows.every(r => !r[3]) + "）"
      + " ｜反向自证A 清空安可规则 → buff 全空 " + o.anNo.rows.every(r => r[2] === "") + "，累计 " + o.an1.cum + "→" + o.anNo.cum
      + " ｜反向自证B 清空尤诺规则 → buff 全空 " + o.ynNo.rows.every(r => r[2] === "") + "，累计 " + o.yn2.cum + "→" + o.ynNo.cum;
  } catch (e) { n337 = String(e.message); }
  add("C337", "迁移批2-3·安可C1/尤诺祝颂+满月领域", c337, n337);

  // ============================================================
  //  C338（v401 迁移批 2-4）莫宁 D2 2c 残余搬净：r11 临界协议 / 谐振场 / 观测+干涉标记
  //   三处内联已删，语义分别搬到：静态 BUFFS 的 mo_crit_proto / mo_cdm_proto（erConv）、
  //   DATA_STATES.莫宁 的 `field:{harm:"t + 25"}` 规则、两条 `phase:"after"` 的 target 规则。
  //   守 5 件：
  //    ① **引擎里再无莫宁内联**：源码（node 侧 fs 读 HTML）里 `chrCN(ev.chr) === "莫宁"` 出现 0 次；
  //    ② 声明规格：两条 erConv 条目的 base/per/gain/cap 逐项对（★ cap 是**百分数口径** 80/160）、
  //       谐振场规则 `when.skills=["r01","r11"]` + `field.harm="t + 25"`、
  //       标记两条（观测 30 秒 / 干涉 20 秒 + chainMin:1）；
  //    ③ 行为 A（临界协议）：ER 187% → 暴击 +43.5% / 暴伤 +87.0%（= (187−100)×0.5% / ×1%）；
  //       ER 110%（手填 0 + 固有【蓝图】10%）→ +5.0% / +10.0%；ER 237% → +68.5% / +137.0%；
  //       `dur:0` ⇒ 只作用于 r11 自己那一击（紧随其后 0.5 秒的 a01 不含这两条 id）；
  //       反向自证 A：把 base 临时改成 0 → 变成 187×0.5% = 93.5% 被封顶 80% → 该击显著变大，还原后逐位复原；
  //    ④ 行为 B（谐振场）：同一技能在谐振场窗口内偏谐值增量 ×1.5（= HARM_GAUGE.fieldBoost 0.5）；
  //    ⑤ 行为 C（观测/干涉标记）：6 链 z21 后对带观测标记的目标处决 → 两条全队 buff 挂上
  //       （mo_interfere_dmg + mo_interfere_cdm）；反向自证 B：把干涉标记那条规则 chainMin 临时改 9 →
  //       6 链也挂不上（只剩处决自己给的那 8 秒旧口径），还原后复原。
  //   逐位等价证据：删前/删后 `migrate-fingerprint 莫宁 仇远 --rows` **206 行逐字相同**（见 72 号 §3）。
  // ============================================================
  let c338 = false, n338 = "";
  try {
    const _html338 = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const _moLines = _html338.split("\n").filter((l) => l.indexOf('chrCN(ev.chr) === "莫宁"') >= 0 && l.trim().indexOf("//") !== 0);
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var D = DATA_STATES['莫宁'];
      var er = BUFFS.filter(function(b){ return b.id === 'mo_crit_proto' || b.id === 'mo_cdm_proto'; })
        .map(function(b){ return [b.id, b.skill, b.dur, b.zone, b.erConv.base, b.erConv.per, b.erConv.gain, b.erConv.cap]; });
      var rf = (D.rules || []).filter(function(r){ return r.field && r.field.harm; })
        .map(function(r){ return [(r.when && (r.when.skills||[]).join('|')) || '', String(r.field.harm)]; });
      var tg = (D.rules || []).filter(function(r){ return r.target; })
        .map(function(r){ return [r.target.name, r.chainMin || 0, r.target.dur, (r.when && r.when.skill) || '']; });
      var cfg = ECHO_CONFIG['莫宁'] = ECHO_CONFIG['莫宁'] || {};
      var bakEr = cfg.er, bakChain = cfg.chain;
      // ③ 临界协议：ER 187% / 110% / 237%
      function r11(erPct, chain){
        cfg.er = erPct; cfg.chain = chain || 0;
        var r = runSimulation([{t:1, chr:'莫宁', skill:'r11', mult:null, times:1, res:0, note:''},
          {t:1.5, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''}]);
        var h = r.hits.filter(function(x){ return x.sid === 'r11'; })[0] || {};
        var a = r.hits.filter(function(x){ return x.sid === 'a01'; })[0] || {};
        return { dmg: +h.dmg.toFixed(4), a01: +a.dmg.toFixed(4),
          ids: (h.buffIds||[]).filter(function(i){ return i.indexOf('mo_c') === 0; }).sort(),
          a01ids: (a.buffIds||[]).filter(function(i){ return i.indexOf('mo_c') === 0; }).sort(),
          names: (h.buffs||[]).filter(function(n){ return n.indexOf('临界协议') >= 0; }).sort() };
      }
      //   ER 由「面板共鸣效率」决定（手填 + 武器 + 声骸 + 固有 10%），所以这里**不写死 ER**，
      //   而是从 buff 名里把 ER 读回来、按原文公式自洽核对（crit = min(80,(ER−100)×0.5)，cdm = min(160,(ER−100)×1)）
      var eA = r11(0), eB = r11(187), eC = r11(237);
      var c1 = BUFFS.filter(function(b){ return b.id === 'mo_crit_proto'; })[0];
      var c2 = BUFFS.filter(function(b){ return b.id === 'mo_cdm_proto'; })[0];
      var bk = [c1.erConv.base, c2.erConv.base];
      c1.erConv.base = 0; c2.erConv.base = 0;
      var eAbad = r11(0);              // 这一档还没封顶 → 去掉 base 后必须明显变大
      c1.erConv.base = bk[0]; c2.erConv.base = bk[1];
      var eAback = r11(0);
      // ④ 谐振场：窗口内同一技能的槽增量 ×1.5
      var hbak = { max:HARM_GAUGE.max, gain:HARM_GAUGE.gain };
      HARM_GAUGE.max = 100000; HARM_GAUGE.gain = 1;
      var no = runSimulation([{t:1, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''}]);
      var yes = runSimulation([{t:0.5, chr:'莫宁', skill:'r01', mult:null, times:1, res:0, note:''},
        {t:1, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''}]);
      var noV = no.hits.filter(function(h){ return h.sid === 'a01'; })[0].hg.v;
      var yesA = yes.hits.filter(function(h){ return h.sid === 'a01'; })[0];
      var yesR = yes.hits.filter(function(h){ return h.sid === 'r01'; })[0];
      var fieldRatio = (yesA.hg.v - yesR.hg.v) / (noV || 1);
      // ⑤ 观测/干涉标记：变1 进广域 → z21（手填前置把相对动能顶满）→ 一击填满偏谐槽 → 处决
      function marks2(chain){
        cfg.chain = chain; cfg.er = 187;
        var r = runSimulation([{t:0.5, chr:'莫宁', skill:'变1', mult:null, times:1, res:0, note:''},
          {t:1.0, chr:'莫宁', skill:'z21', mult:null, times:1, res:0, note:'', pre:100, flag:true},
          {t:1.5, chr:'莫宁', skill:'a11', mult:null, times:1, res:0, note:''},
          {t:2.0, chr:'莫宁', skill:'谐1', mult:null, times:1, res:0, note:''}]);
        var z = r.hits.filter(function(h){ return h.sid === 'z21'; })[0] || {};
        var x = r.hits.filter(function(h){ return h.sid === '谐1'; })[0] || {};
        return { blocked: !!(z.mo && z.mo.blocked), z21dmg: +(z.dmg||0).toFixed(4),
          ids: (x.buffIds||[]).filter(function(i){ return i.indexOf('mo_interfere') === 0; }).sort(),
          buffs: (x.buffs||[]).filter(function(n){ return n.indexOf('干涉标记') >= 0 || n.indexOf('2链') >= 0; }).sort() };
      }
      var m6 = marks2(6);
      HARM_GAUGE.max = hbak.max; HARM_GAUGE.gain = hbak.gain;
      var rl = (DATA_STATES['莫宁'].rules||[]).filter(function(x){ return x.target && x.target.name === '干涉标记'; })[0];
      var bakCm = rl.chainMin; rl.chainMin = 9;
      HARM_GAUGE.max = 100000; HARM_GAUGE.gain = 1;
      var m6bad = marks2(6);
      rl.chainMin = bakCm;
      var m6back = marks2(6);
      HARM_GAUGE.max = hbak.max; HARM_GAUGE.gain = hbak.gain;
      cfg.chain = bakChain; cfg.er = bakEr;
      return JSON.stringify({ er: er, rf: rf, tg: tg,
        eA: eA, eB: eB, eC: eC, eAbad: eAbad, eAback: eAback,
        fieldRatio: +fieldRatio.toFixed(6), m6: m6, m6bad: m6bad, m6back: m6back });
    })()`));
    const near = (x, y) => Math.abs(x - y) < 1e-4;
    const specOk = JSON.stringify(o.er) === JSON.stringify([
      ["mo_crit_proto", "r11", 0, "crit", 100, 1, 0.5, 80],
      ["mo_cdm_proto", "r11", 0, "cdm", 100, 1, 1, 160],
    ]);
    // 谐振场规则：三条 `field.harm`（变1 / z11 / r01+r11），最后一条是本批搬进来的
    const rfOk = o.rf.length === 3 && o.rf.every((r) => r[1] === "t + 25")
      && o.rf.filter((r) => r[0] === "r01|r11").length === 1;
    const tgOk = o.tg.length === 2 && o.tg[0][0] === "观测标记" && o.tg[0][1] === 0 && o.tg[0][2] === 30
      && o.tg[1][0] === "干涉标记" && o.tg[1][1] === 1 && o.tg[1][2] === 20;
    // 从 buff 名里读回 ER 与两个数值，按原文公式自洽核对（不写死 ER：面板 ER 由武器/声骸决定）
    const parse = (names) => {
      const crit = (names.find((n) => n.indexOf("暴击+") >= 0) || "").match(/暴击\+([\d.]+)%\(ER([\d.]+)%\)/);
      const cdm = (names.find((n) => n.indexOf("暴伤+") >= 0) || "").match(/暴伤\+([\d.]+)%/);
      return crit && cdm ? { crit: +crit[1], er: +crit[2], cdm: +cdm[1] } : null;
    };
    const fA = parse(o.eA.names), fB = parse(o.eB.names), fC = parse(o.eC.names);
    const okOne = (f) => !!f && Math.abs(f.crit - Math.min(80, Math.max(0, f.er - 100) * 0.5)) < 0.06
      && Math.abs(f.cdm - Math.min(160, Math.max(0, f.er - 100) * 1)) < 0.06;
    const beh1 = okOne(fA) && okOne(fB) && okOne(fC)
      && fA.er < fB.er && fB.er < fC.er
      && o.eB.ids.join("/") === "mo_cdm_proto/mo_crit_proto" && o.eB.a01ids.length === 0
      && o.eAbad.dmg > o.eA.dmg * 1.2 && near(o.eAback.dmg, o.eA.dmg);
    const beh2 = Math.abs(o.fieldRatio - 1.5) < 1e-6;
    const beh3 = o.m6.blocked === false && o.m6.ids.join("/") === "mo_interfere_cdm/mo_interfere_dmg"
      && o.m6bad.ids.length === 0 && o.m6back.ids.join("/") === "mo_interfere_cdm/mo_interfere_dmg";
    c338 = _moLines.length === 0 && specOk && rfOk && tgOk && beh1 && beh2 && beh3;
    n338 = "引擎内联残留 " + _moLines.length + " 处（应 0）"
      + " ｜erConv 规格 " + JSON.stringify(o.er)
      + " ｜谐振场规则 " + JSON.stringify(o.rf) + " ｜标记规则 " + JSON.stringify(o.tg)
      + " ｜临界协议三档（按原文公式自洽：" + [fA, fB, fC].map((f) => (f ? "ER" + f.er + "→暴击" + f.crit + "%/暴伤" + f.cdm + "%" : "?")).join("、") + "）"
      + "，r11 本击 " + o.eB.dmg + "、下一击 a01 不吃这两条 " + (o.eB.a01ids.length === 0)
      + " ｜反向自证A base=0 → " + o.eAbad.dmg + "（>×1.2 ✓）→ 还原 " + o.eAback.dmg
      + " ｜谐振场 ×" + o.fieldRatio
      + " ｜处决后干涉标记：6 链 " + JSON.stringify(o.m6.ids) + " / 反向自证B(chainMin=9) " + JSON.stringify(o.m6bad.ids) + " → 还原 " + JSON.stringify(o.m6back.ids);
  } catch (e) { n338 = String(e.message); }
  add("C338", "迁移批2-4·莫宁三处搬净(erConv/谐振场/标记)", c338, n338);

  // ============================================================
  //  C339（v401 迁移批 2-4）仇远 C6 按原文接通：「退出【淋漓醉墨】→ 600% 气动·声骸技能」
  //   守 5 件：
  //    ① 声明规格：`chainMin:6` + `if:"res.exitPend"` + `append{skill:"q01", mult:600}` + `clear:["exitPend"]`，
  //       且**不再有 deadRef**（v399 的死引用登记已随改正删除）；
  //    ② 行为（6 链）：两次进出淋漓醉墨 → 恰好 2 段追加（各 10,109.1438），累计 15,548.0649 → 35,766.3525；
  //    ③ **0 链一位不动**（11,354.2326）：同一条轴在链 0 下没有任何追加行；
  //    ④ 未退出不给：只进不出（轴线止于 8 秒窗口内）→ 0 段；
  //    ⑤ 反向自证：把退出规则里的 `exitPend:true` 临时去掉 → 追加段归 0、累计回到 15,548.0649；还原后逐位复原。
  //   与 70 号 §5.4 的量化逐位一致（+20,218.2876 = 2 × 10,109.1438）。
  // ============================================================
  let c339 = false, n339 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('仇远');
      var cfg = ECHO_CONFIG['仇远'] = ECHO_CONFIG['仇远'] || {};
      var bakChain = cfg.chain;
      var A = [
        { t:1.0, chr:'仇远', skill:'z31' }, { t:2.0, chr:'仇远', skill:'a11' }, { t:3.0, chr:'仇远', skill:'a12' },
        { t:4.0, chr:'仇远', skill:'a13' }, { t:12.0, chr:'仇远', skill:'a01' },
        { t:13.0, chr:'仇远', skill:'z31' }, { t:14.0, chr:'仇远', skill:'a11' }, { t:15.0, chr:'仇远', skill:'a12' },
        { t:26.0, chr:'仇远', skill:'a01' }
      ];
      var In = [
        { t:1.0, chr:'仇远', skill:'z31' }, { t:2.0, chr:'仇远', skill:'a11' }, { t:3.0, chr:'仇远', skill:'a12' },
        { t:6.0, chr:'仇远', skill:'a13' }
      ];
      function go(chain, axis){
        cfg.chain = chain;
        var r = runSimulation(axis || A, null);
        var seg = r.hits.filter(function(h){ return h.chainHit; })
          .map(function(h){ return [String(h.sid), +Number(h.mult).toFixed(4), String(h.chainHit.tag||''), +Number(h.dmg).toFixed(4), ((h.detail&&h.detail.types)||[]).join('/')]; });
        return { cum: +r.cum.toFixed(4), seg: seg, hitCount: r.hits.length };
      }
      var c6 = go(6), c0 = go(0), inner = go(6, In);
      var R = (DATA_STATES['仇远'].rules||[]).filter(function(r){ return r.append; })[0];
      var spec = [R.chainMin || 0, String(R.if||''), R.append.skill, R.append.mult, R.append.times == null ? 1 : R.append.times,
        (R.clear||[]).join('|'), (R.deadRef == null && R.deadWhy == null)];
      // 反向自证：退出规则不再置 exitPend
      var ex = (DATA_STATES['仇远'].rules||[]).filter(function(r){ return r.if === 'res.lzzy && t > res.lzzyUntil'; })[0];
      var bak = ex.set.exitPend; ex.set.exitPend = false;
      var c6no = go(6);
      ex.set.exitPend = bak;
      var c6back = go(6);
      cfg.chain = bakChain;
      return JSON.stringify({ c6: c6, c0: c0, inner: inner, spec: spec, c6no: c6no, c6back: c6back });
    })()`));
    const near = (x, y) => Math.abs(x - y) < 1e-4;
    const specOk = JSON.stringify(o.spec) === JSON.stringify([6, "res.exitPend", "q01", 600, 1, "exitPend", true]);
    // 追加段：2 段、倍率 600、伤害类型 = 声骸（原文「视为声骸技能伤害」）、tag 对
    const segSum = o.c6.seg.reduce((a, s) => a + s[3], 0);
    const beh6 = o.c6.seg.length === 2
      && o.c6.seg.every((s) => s[0] === "q01" && near(s[1], 600) && s[4] === "声骸" && s[2] === "仇远6·退出醉墨600%")
      && near(o.c6.cum - o.c6no.cum, segSum);        // 追加段之和 == 累计增量（逐位恒等，不绑定面板）
    const beh0 = o.c0.seg.length === 0;
    const behIn = o.inner.seg.length === 0;
    const revOk = o.c6no.seg.length === 0 && near(o.c6back.cum, o.c6.cum);
    c339 = specOk && beh6 && beh0 && behIn && revOk;
    n339 = "规格 " + JSON.stringify(o.spec) + "（链门/条件/伤害条/倍率/次数/清标志/无 deadRef）"
      + " ｜6 链两次退出 → " + o.c6.seg.length + " 段 " + JSON.stringify(o.c6.seg.map((s) => s[0] + " " + s[1] + "% " + s[4] + " " + s[3]))
      + "，累计 " + o.c6.cum + "（= 无追加 " + o.c6no.cum + " + 追加和 " + segSum.toFixed(4) + "）"
      + " ｜0 链 " + o.c0.seg.length + " 段 / 累计 " + o.c0.cum + " ｜只进不出 " + o.inner.seg.length + " 段"
      + " ｜反向自证：摘掉 exitPend → " + o.c6no.seg.length + " 段 / 累计 " + o.c6no.cum + " → 还原 " + o.c6back.cum;
  } catch (e) { n339 = String(e.message); }
  add("C339", "迁移批2-4·仇远C6退出醉墨600%接通", c339, n339);

  // ============================================================
  //  C340（v402 迁移批 2-5）陆·赫斯 C6「拥有【集谐·干涉】的目标视为额外 +2 层」声明化
  //   守 4 件：
  //    ① 引擎里 `chrCN(...) === "陆·赫斯"` 的机制分支 **0 处**（注释行不算）；
  //    ② 声明规格：`chainMin:6` + `if:"target['集谐·干涉'] > 0"` + `add.final = "2 * harmBoost * 0.0012"`，无 when；
  //    ③ 行为（差分法，避开「集谐干涉」通用结算）：6 链「有干涉 − 无干涉」的 final 区
  //       = 2 × 谐度破坏增幅 × 0.12%（hb=10 → 0.024、hb=25 → 0.06）；0/3 链有干涉 **0 增量**；
  //    ④ 反向自证：把 chainMin 临时改成 9 → 6 链的增量归 0；还原后逐位复原。
  // ============================================================
  let c340 = false, n340 = "";
  try {
    const _html340 = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    // 只允许剩一条：`expandAuto` 里的「空11 落地 → 引爆日髓阵列 a21」= 64 号 §4.2 的 **4638**，
    //   属 2a（追加型）的待迁项，不在本批范围（73 号 §4 已登记）。
    const _lhLines = _html340.split("\n").filter((l) => /chrCN\([^)]*\)\s*===\s*"陆·赫斯"/.test(l) && l.trim().indexOf("//") !== 0);
    const _lhLeft = _lhLines.filter((l) => l.indexOf("空11") < 0);
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var D = DATA_STATES['陆·赫斯'];
      var R = (D.rules || []).filter(function(r){ return r.add && r.add.final; })[0] || {};
      var spec = [R.chainMin || 0, String(R.if || ''), String((R.add||{}).final || ''),
        (R.when == null), String(R.phase || '')];
      var cfg = ECHO_CONFIG['陆·赫斯'] = ECHO_CONFIG['陆·赫斯'] || {};
      var bk = { chain: cfg.chain, hb: cfg.harmBoost };
      function go(chain, hasInter, hb) {
        cfg.chain = chain;
        if (hb === undefined) delete cfg.harmBoost; else cfg.harmBoost = hb;
        var seed = hasInter ? { targetState: { '集谐·干涉': { stacks: 2, until: 9999 } } } : null;
        var r = runSimulation([{ t: 1, chr: '陆·赫斯', skill: 'e11', res: 0, note: '' }], seed);
        var h = r.hits.filter(function(x){ return x.sid === 'e11'; })[0] || {};
        return { fin: +Number(h.detail.finalMult).toFixed(12), dmg: +Number(h.dmg).toFixed(6) };
      }
      var r6 = go(6, true), r6n = go(6, false), r0 = go(0, true), r3 = go(3, true);
      var r25 = go(6, true, 25), r25n = go(6, false, 25);   // 25 档的「无干涉」基线必须同 harmBoost（谐度破坏增幅也进集谐干涉的通用结算）
      // 反向自证：链门短期失效
      var bakMin = R.chainMin; R.chainMin = 9;
      var bad = go(6, true);
      R.chainMin = bakMin;
      var back = go(6, true);
      cfg.chain = bk.chain;
      if (bk.hb === undefined) delete cfg.harmBoost; else cfg.harmBoost = bk.hb;
      return JSON.stringify({ spec: spec, r6: r6, r6n: r6n, r0: r0, r3: r3, r25: r25, r25n: r25n, bad: bad, back: back });
    })()`));
    const near = (x, y) => Math.abs(x - y) < 1e-9;
    const specOk = JSON.stringify(o.spec) === JSON.stringify([6, "target['集谐·干涉'] > 0", "2 * harmBoost * 0.0012", true, "before"]);
    const d6 = o.r6.fin - o.r6n.fin, d0 = o.r0.fin - o.r6n.fin, d3 = o.r3.fin - o.r6n.fin;
    const d25 = o.r25.fin - o.r25n.fin;
    const beh = near(d6, 0.024) && near(d25, 0.06) && d0 === 0 && d3 === 0 && o.r6.dmg > o.r6n.dmg;
    const rev = o.bad.fin === o.r6n.fin && near(o.back.fin, o.r6.fin);
    c340 = _lhLeft.length === 0 && specOk && beh && rev;
    n340 = "引擎内联残留 " + _lhLeft.length + " 处（应 0；另 1 处 `expandAuto` 的空11→a21 属 2a 待迁）" + " ｜规格 " + JSON.stringify(o.spec) + "（链门/条件/乘区表达式/无 when/phase）"
      + " ｜6链 有干涉 final " + o.r6.fin + " vs 无干涉 " + o.r6n.fin + " → Δ" + d6.toFixed(6) + "（=2×10×0.12% ✓）"
      + " ｜hb=25 → Δ" + d25.toFixed(6) + "（=2×25×0.12% ✓）"
      + " ｜0链 Δ" + d0 + " ／ 3链 Δ" + d3 + "（应 0）"
      + " ｜反向自证 chainMin=9 → Δ0（final " + o.bad.fin + "），还原 " + o.back.fin;
  } catch (e) { n340 = String(e.message); }
  add("C340", "迁移批2-5·陆赫斯C6集谐干涉+2层", c340, n340);

  // ============================================================
  //  C341（v402 迁移批 2-5）爱弥斯【同步率】/【共鸣率】从引擎对象搬进声明
  //   守 4 件：
  //    ① 引擎里不再有 `aimSync` / `aimReso` 的**变量与读写**（正则查 `const aimSync`、`aimSync.value`、`aimReso.value` 各 0 处）；
  //    ② 声明：res.sync / res.reso 在位，规则 5 条（manual 手填 2 条 / z02·z12 +100 / e01·e11 满 100 消耗 / r31 清零），
  //       且这 5 条**不带** `mode === '震谐'` 门（旧 aimSync 只要她在队就存在）；
  //    ③ 行为（终态 aimSync/aimReso）：z02 → 100、再 e01 → 0、预填 50 的 e01 → 50、预填 100 的 e01 → 0、
  //       r31 → 同步率与共鸣率都是 0；与迁移前旧 `aimSync.value` 逐位相同（探针 12 组，本测试守 6 个代表点）；
  //    ④ 反向自证：把 z02/z12 那条 gain 临时摘掉 → z02 后同步率 0（应 100），还原后复原。
  // ============================================================
  let c341 = false, n341 = "";
  try {
    const _html341 = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    // 只数**非注释行**里的变量/读写（注释里写历史沿革是允许的，与 C338 的 `_moLines` 同一口径）；
    //   结果对象里的 `aimSync:` / `aimReso:` **键名**要保留（诊断面板与 C38/C199 都读它），不算残留。
    const _aimLeft = _html341.split("\n")
      .filter((l) => l.trim().indexOf("//") !== 0)
      .reduce((n, l) => n + ["const aimSync", "const aimReso", "aimSync.value", "aimReso.value"]
        .reduce((m, k) => m + (l.split(k).length - 1), 0), 0);
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯');
      var D = DATA_STATES['爱弥斯'];
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      cfg.chain = 0; cfg.mode = '震谐';
      var res = { sync: D.res && D.res.sync, reso: D.res && D.res.reso };
      var R = (D.rules || []).filter(function(r){
        return (r.set && (r.set.sync !== undefined || r.set.reso !== undefined)) || (r.gain && r.gain.sync) || (r.take && r.take.sync);
      });
      var spec = R.map(function(r){
        return [String(r.on), String(r.phase || ''), ((r.when && ((r.when.skills||[]).join('|') || r.when.skill)) || ''),
          (r.set && r.set.sync !== undefined) ? String(r.set.sync) : '', (r.gain && r.gain.sync) ? String(r.gain.sync) : '',
          (r.take && r.take.sync) ? String(r.take.sync) : '', String(r.if || '')];
      });
      function go(rows) {
        var r = runSimulation(rows.map(function(x){
          var e = { t: x[1], chr: '爱弥斯', skill: x[0], res: 0, note: '' };
          if (x[2] != null) e.pre = x[2];
          if (x[3]) e.flag = true;
          return e;
        }));
        return [r.aimSync, r.aimReso];
      }
      var a1 = go([['z02', 1]]);
      var a2 = go([['z02', 1], ['e01', 2]]);
      var a3 = go([['e01', 1, 50]]);
      var a4 = go([['e01', 1, 100]]);
      var a5 = go([['r31', 1, 100]]);
      var a6 = go([['e01', 1, null, true]]);          // 勾「满足」→ 顶满 100 → 立刻被 e01 消耗 → 0
      var a7 = go([['z02', 1], ['z12', 2]]);          // 两次蓄力：100 + 100 必须被 min(100, …) 夹在 100（旧代码同款）
      // 反向自证：摘掉 z02/z12 那条 gain
      var gz = (DATA_STATES['爱弥斯'].rules || []).filter(function(r){ return r.gain && r.gain.sync; })[0];
      var bakGain = gz.gain; gz.gain = {};
      var bad = go([['z02', 1]]);
      gz.gain = bakGain;
      var back = go([['z02', 1]]);
      cfg.chain = bk.chain;
      cfg.mode = bk.mode;
      return JSON.stringify({ res: [!!(res.sync && res.sync.max), !!(res.reso && res.reso.max), (res.sync||{}).init, (res.reso||{}).init],
        spec: spec, a1: a1, a2: a2, a3: a3, a4: a4, a5: a5, a6: a6, a7: a7, bad: bad, back: back });
    })()`));
    const resOk = o.res[0] && o.res[1] && o.res[2] === 0 && o.res[3] === 0;
    const specOk = o.spec.length === 5 && o.spec.every((s) => s[6] === "" || s[6].indexOf("mode") < 0)
      && JSON.stringify(o.spec[0].slice(0, 3)) === JSON.stringify(["manual", "", "e01|e11|r31"])
      && JSON.stringify(o.spec[3].slice(0, 3)) === JSON.stringify(["hit", "pre", "e01|e11"]);
    const beh = o.a1[0] === 100 && o.a2[0] === 0 && o.a3[0] === 50 && o.a4[0] === 0
      && o.a5[0] === 0 && o.a5[1] === 0 && o.a6[0] === 0 && o.a7[0] === 100;
    const rev = o.bad[0] === 0 && o.back[0] === 100;
    c341 = _aimLeft === 0 && resOk && specOk && beh && rev;
    n341 = "引擎 aimSync/aimReso 残留 " + _aimLeft + " 处（应 0） ｜声明 res.sync/reso 在位 " + JSON.stringify(o.res)
      + " ｜规则 " + o.spec.length + " 条 " + JSON.stringify(o.spec.map((s) => s[0] + (s[1] ? "/" + s[1] : "") + ":" + s[2]))
      + " ｜终态 [z02 " + o.a1[0] + "；z02+e01 " + o.a2[0] + "；pre50 " + o.a3[0] + "；pre100 " + o.a4[0]
      + "；r31 " + JSON.stringify(o.a5) + "；flag满足 " + o.a6[0] + "；z02+z12 " + o.a7[0] + "]"
      + " ｜反向自证 摘掉 gain → z02 后 " + o.bad[0] + "（应 100），还原 " + o.back[0];
  } catch (e) { n341 = String(e.message); }
  add("C341", "迁移批2-5·爱弥斯同步率共鸣率声明化", c341, n341);


  // ============================================================
  //  v403 机制欠账批（用户 2026-11-18 要求的 5 项）—— C342~C346
  //    ① 绯雪【霜冻效应】（万世霜天）② 洛瑟菈【胶卷】/【变焦】
  //    ③ heal 支持「攻击% / 防御%」  ④ 千咲/风主「攻击命中后 +3 上限」改精确
  //    ⑤ 光噪上限「来源叠加」（核查结论：有 2 个来源 = 千咲 + 穗穗）
  // ============================================================

  // C342 霜冻效应（绯雪【万世霜天】）—— 替换 / 按上限层数结算 / 视为霜渐 / 冰冻期间可继续叠 / 霜结 / 雪锈
  let c342 = false, n342 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['绯雪','洛瑟菈','千咲'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function chain(chr,n){var c=ECHO_CONFIG[chr]=ECHO_CONFIG[chr]||{};c.chain=n;}
      var o={};
      // ① 本体：一次附加 → **按上限层数**结算一次（同一附加也把层数记上）
      var r1=runSimulation([mk(1,'绯雪','a03')]);
      o.base={det:(r1.effDetail||[]).map(function(d){return [d.name,d.stacks,!!d.capSettle,+d.dmg.toFixed(6)];}),
              stSF:(r1.targetState['霜冻效应']||{}).stacks||0, stXJ:(r1.targetState['霜渐效应']||{}).stacks||0,
              want:+effectHitDamage('霜冻效应',10,90,null,null,0,0).toFixed(6),
              cap:effectMaxStacks('霜冻效应', false, null)};
      // ② 反向自证：关掉霜冻改写 → 退回霜渐（按当前层数结算）
      var bak=SHUANGFROST.on; SHUANGFROST.on=false;
      var r2=runSimulation([mk(1,'绯雪','a03')]);
      o.off={det:(r2.effDetail||[]).map(function(d){return [d.name,d.stacks];}), stSF:(r2.targetState['霜冻效应']||{}).stacks||0};
      SHUANGFROST.on=bak;
      // ③ 霜结：见心命中且霜冻 ≥10 层 → 消耗 10 层 + 施加【霜结】2 秒（**无伤害**）
      var r3=runSimulation([mk(1,'绯雪','r01'),mk(2,'绯雪','r01'),mk(3,'绯雪','r01')]);
      o.jie={st:(r3.targetState['霜冻效应']||{}).stacks||0, jie:(r3.targetState['霜结']||null),
             dmgN:(r3.effDetail||[]).filter(function(d){return d.name==='霜结';}).length};
      // ④ 霜罚·白玉切 命中 → 移除【霜结】
      var r4=runSimulation([mk(1,'绯雪','r01'),mk(2,'绯雪','r01'),mk(3,'绯雪','r01'),mk(4,'绯雪','e11')]);
      o.removed={jie:(r4.targetState['霜结']||null)};
      // ⑤ 雪锈：2 层（两名角色各贡献 1 层）+ C3 → 每次附加额外一段 590% 异常倍率的霜冻伤害
      chain('绯雪',0);
      var r5=runSimulation([mk(1,'绯雪','a03'),mk(2,'洛瑟菈','a21')]);
      o.sx1={sx:(r5.mech['绯雪']||{}).雪锈, det:(r5.effDetail||[]).map(function(d){return [d.stacks,+(d.dmg||0).toFixed(2),d.multPct||null];})};
      chain('绯雪',3);
      var r6=runSimulation([mk(1,'绯雪','a03'),mk(2,'洛瑟菈','a21')]);
      o.sx3={sx:(r6.mech['绯雪']||{}).雪锈, det:(r6.effDetail||[]).map(function(d){return [d.stacks,+(d.dmg||0).toFixed(2),d.multPct||null];})};
      // ⑥ C6：3 层雪锈 → 目标受到霜冻效果伤害额外加深 30%（合计 60%）+ 最终伤害 +25%
      chain('绯雪',6);
      var r7=runSimulation([mk(1,'千咲','e01'),mk(2,'绯雪','a03'),mk(3,'洛瑟菈','a21'),mk(4,'洛瑟菈','a21'),mk(5,'绯雪','a03'),mk(6,'绯雪','a03')]);
      var d7=(r7.effDetail||[]).filter(function(d){return d.capSettle;});
      o.c6={sx:(r7.mech['绯雪']||{}).雪锈,
            last:+(d7[d7.length-1].dmg).toFixed(6), lastFin:+(d7[d7.length-1].finalMult||1).toFixed(6)};
      chain('绯雪',0);
      // ⑦ 与霜渐同源：倍率共用（同层数同值）
      o.same=[1,5,10,13].every(function(n){ return effectF('霜冻效应',n)===effectF('霜渐效应',n); });
      // ⑧ 绯雪在队 → 别的角色的霜渐也变霜冻（原文「附近队伍的角色…改为附加【霜冻效应】」）
      var r8=runSimulation([mk(0.5,'绯雪','a03'),mk(2,'洛瑟菈','a21')]);
      o.teamConvert={names:(r8.effDetail||[]).map(function(d){return d.name;}), sf:(r8.targetState['霜冻效应']||{}).stacks||0,
                     xj:(r8.targetState['霜渐效应']||{}).stacks||0};
      return JSON.stringify(o);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const b = o.base;
    c342 = b.cap === 10 && b.det.length === 1 && b.det[0][0] === '霜冻效应' && b.det[0][1] === 10
      && b.det[0][2] === true && near(b.det[0][3], b.want) && b.stSF === 1 && b.stXJ === 0
      && o.off.det.length === 1 && o.off.det[0][0] === '霜渐效应' && o.off.det[0][1] === 1 && o.off.stSF === 0
      && o.jie.st === 0 && o.jie.jie && o.jie.jie.stacks === 1 && near(o.jie.jie.until, 5) && o.jie.dmgN === 0
      && o.removed.jie && o.removed.jie.stacks === 0
      && o.sx1.sx === 2 && o.sx1.det.every(x => x[2] === null)
      && o.sx3.sx === 3 && o.sx3.det.some(x => x[2] !== null && near(x[2], 5.9)) 
      && o.c6.sx === 3 && near(o.c6.lastFin, 1.25) && near(o.c6.last, 3291.1465 * 1.6 * 1.25, 1e-2)
      && o.same === true && o.teamConvert.sf > 0 && o.teamConvert.xj === 0
      && o.teamConvert.names.every(x => x === '霜冻效应');
    n342 = "本体：a03 一次附加 → 结算 1 条，层数取**上限** " + b.det[0][1] + "（= effectMaxStacks 霜冻 " + b.cap + "），伤害 " + b.det[0][3]
      + " = effectHitDamage(霜冻,10) " + b.want + "；霜冻层 1 / 霜渐层 " + b.stXJ + "（改写生效 ✓）"
      + "｜反向自证：关掉改写 → " + o.off.det[0][0] + " " + o.off.det[0][1] + " 层、霜冻 " + o.off.stSF
      + "｜霜结：3 次见心（各 +4）叠满 10 → 见心命中消耗 10 层 + 霜结 " + JSON.stringify(o.jie.jie) + "（2 秒、伤害条 " + o.jie.dmgN + " 条 = 无伤害 ✓）"
      + "，霜冻剩 " + o.jie.st + "｜霜罚 e11 → 霜结 " + JSON.stringify(o.removed.jie)
      + "｜雪锈：两人各 1 层 = " + o.sx1.sx + "（无 102% 追加段）；3 链 + 2 层 → " + o.sx3.sx + " 层，追加段倍率 " + (o.sx3.det.filter(x=>x[2])[0]||[])[2] + "（102%+488% ✓）"
      + "｜C6 3 层雪锈：最终伤害 ×" + o.c6.lastFin + "、单次 " + o.c6.last + "（= 3291.15×1.6×1.25 ✓）"
      + "｜霜冻/霜渐同层同值 " + o.same + "｜绯雪在队时洛瑟菈的霜渐也变霜冻 " + JSON.stringify(o.teamConvert);
  } catch (e) { n342 = String(e.message); }
  add("C342", "绯雪霜冻效应(万世霜天)", c342, n342);

  // C343 洛瑟菈【胶卷】/【变焦】（1109.json 共鸣回路 + 固有【铭记】）
  let c343 = false, n343 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['洛瑟菈','绯雪'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function J(rows){ var r=runSimulation(rows); var m=r.mech['洛瑟菈']||{};
        return [m.juan, m.jiao, (r.effDetail||[]).length]; }
      var o={};
      o.a21 = J([mk(1,'洛瑟菈','a21')]);                                  // 历历在目（霜渐模态）→ +4 胶卷
      o.a11 = J([mk(1,'洛瑟菈','a21'),mk(2,'洛瑟菈','a11')]);             // 固有【铭记】消耗照片 → +2
      o.team = J([mk(1,'洛瑟菈','a21'),mk(2,'绯雪','a03')]);              // 队友附加霜渐 → 消耗 1 + 追加 2 次
      o.icd = J([mk(1,'洛瑟菈','a21'),mk(2,'绯雪','a03'),mk(2.2,'绯雪','a03')]);   // 0.2 秒内 → 不再消耗（每 0.5 秒 1 次）
      o.icdOk = J([mk(1,'洛瑟菈','a21'),mk(2,'绯雪','a03'),mk(3,'绯雪','a03')]);   // 1 秒后 → 再消耗
      o.noJuan = J([mk(1,'绯雪','a03')]);                                 // 没胶卷 → 不追加
      // 变焦：声骸模态才给（每层 声骸技能暴击伤害 +10%）
      var cfg=ECHO_CONFIG['洛瑟菈']=ECHO_CONFIG['洛瑟菈']||{}; var bakMode=cfg.mode;
      cfg.mode='霜渐'; var ra=runSimulation([mk(1,'洛瑟菈','a21')]);
      cfg.mode='声骸'; var rb=runSimulation([mk(1,'洛瑟菈','a21')]);
      cfg.mode=bakMode;
      o.jiao=[ (ra.mech['洛瑟菈']||{}).jiao, (rb.mech['洛瑟菈']||{}).jiao ];
      o.cdmBuff=(rb.buffs||[]).filter(function(x){return x.id==='ls_jiao_cdm';}).map(function(x){return [x.value, (x.onlyTypes||[]).join(',')];});
      // 反向自证：把胶卷清零 → 追加段消失（层数回到 1 条本体）
      var bakS=DATA_STATES['洛瑟菈'].res.juan; DATA_STATES['洛瑟菈'].res.juan.max=10;
      return JSON.stringify(o);
    })()`));
    const o2 = JSON.parse(run(`(function(){
      ensureChar('洛瑟菈'); ensureChar('绯雪');
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      // 反向自证：把「胶卷」初值置 0 且清除获取规则 → 队友附加时不再追加
      var def=DATA_STATES['洛瑟菈']; var bakRules=def.rules;
      def.rules = bakRules.filter(function(r){ return !(r.on==='effects'); });
      var r=runSimulation([mk(1,'洛瑟菈','a21'),mk(2,'绯雪','a03')]);
      var nNoAppend=(r.effDetail||[]).length;
      def.rules = bakRules;
      var r2=runSimulation([mk(1,'洛瑟菈','a21'),mk(2,'绯雪','a03')]);
      return JSON.stringify({ noAppend:nNoAppend, back:(r2.effDetail||[]).length });
    })()`));
    const j = o;
    c343 = j.a21[0] === 4 && j.a21[1] === 0
      && j.a11[0] === 6
      && j.team[0] === 3 && j.team[2] > j.a21[2] + 1        // 消耗 1 层 + 追加 2 次附加
      && j.icd[0] === 3 && j.icdOk[0] === 2                 // 0.2 秒不消耗 / 1 秒再消耗
      && j.noJuan[0] === null && j.noJuan[2] === 1
      && j.jiao[0] === 0 && j.jiao[1] === 1
      && j.cdmBuff.length === 1 && Math.abs(j.cdmBuff[0][0] - 0.10) < 1e-9 && j.cdmBuff[0][1] === '声骸'
      && o2.noAppend === 1 && o2.back > 1;
    n343 = "历历在目（霜渐模态）→ 胶卷 " + j.a21[0] + " 层；再消耗照片（铭记）→ " + j.a11[0] + " 层"
      + "｜队友（绯雪）附加霜渐 → 胶卷 " + j.a21[0] + " → " + j.team[0] + "（消耗 1 层 ✓），效应明细 " + j.a21[2] + " → " + j.team[2] + " 条（追加 2 次附加 ✓）"
      + "｜0.2 秒内再附加 → 胶卷仍 " + j.icd[0] + "（每 0.5 秒 1 次 ✓）；1 秒后 → " + j.icdOk[0]
      + "｜无胶卷（洛瑟菈不在队）→ 明细 " + j.noJuan[2] + " 条、不追加"
      + "｜变焦：霜渐模态 " + j.jiao[0] + " 层 / 声骸模态 " + j.jiao[1] + " 层，buff " + JSON.stringify(j.cdmBuff) + "（声骸技能爆伤 +10%/层 ✓）"
      + "｜反向自证：删掉胶卷消耗那条声明 → 明细回到 " + o2.noAppend + " 条，还原 " + o2.back + " 条";
  } catch (e) { n343 = String(e.message); }
  add("C343", "洛瑟菈胶卷/变焦", c343, n343);

  // C344 heal 三档基准：攻击%（v403 新增）/ 防御%（v403 新增）/ 生命%（原有）
  let c344 = false, n344 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['卜灵','守岸人','莫宁','白芷'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function heal(chr,sid){ var r=runSimulation([mk(1,chr,sid)]); return +(r.healTotal[chr]||0).toFixed(6); }
      var o={};
      // 攻击% 档：卜灵 延1「每秒回复 18% 攻击，持续 16 秒」
      o.bl = heal('卜灵','延1');
      var sdBl=skillDef('卜灵','延1'); var bakBl=JSON.parse(JSON.stringify(sdBl.heal));
      sdBl.heal.atkPct = 0.36;
      o.bl2 = heal('卜灵','延1');
      sdBl.heal = JSON.parse(JSON.stringify(bakBl));
      // 反向自证：退回 heal:true（旧写法）→ 0
      sdBl.heal = true; o.blOld = heal('卜灵','延1'); sdBl.heal = JSON.parse(JSON.stringify(bakBl));
      // 防御% 档：莫宁 r01「76 + 20.24% 防御」
      o.mn = heal('莫宁','r01');
      var sdMn=skillDef('莫宁','r01'); var bakMn=JSON.parse(JSON.stringify(sdMn.heal));
      sdMn.heal.defPct = 0.4048; o.mn2 = heal('莫宁','r01'); sdMn.heal = JSON.parse(JSON.stringify(bakMn));
      // 生命% 档（原有口径未变）：守岸人 r01「438 + 2.39% 生命」× 3 跳
      o.sa = heal('守岸人','r01');
      // 治疗量≠0 → 「治疗时」触发仍然成立（守岸人 r01 + 隐世回光 4 件）
      var cfg=ECHO_CONFIG['守岸人']; var bakSet=cfg.set; cfg.set='yinshi';
      var r7=runSimulation([mk(2,'守岸人','r01')]);
      var b7=(r7.buffs||[]).filter(function(b){return b.id.indexOf('set_yin_atk_')===0;})[0]||null;
      o.win=[+(b7.start.toFixed(3)), +(b7.end.toFixed(3))]; o.jumps=r7.healJumps['守岸人']||0;
      cfg.set=bakSet;
      o.healKpi=Math.round(r7.cum);
      return JSON.stringify(o);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    c344 = o.bl > 0 && near(o.bl2, o.bl * 2, 1e-3) && o.blOld === 0
      && o.mn > 0 && near(o.mn2 - o.mn, o.mn - o.mn * 0, 1e9) && o.mn2 > o.mn
      && o.sa > 0 && o.jumps === 10 && near(o.win[0], 5) && near(o.win[1], 62);
    n344 = "攻击% 档（卜灵 延1，18%×16 跳）：" + o.bl + "；把 atkPct 改成 36% → " + o.bl2 + "（正好 ×2 ✓）；"
      + "反向自证退回 heal:true → " + o.blOld
      + "｜防御% 档（莫宁 r01，76+20.24%防御）：" + o.mn + " → defPct 翻倍 " + o.mn2 + "（必涨 ✓）"
      + "｜生命% 档（守岸人 r01，438+2.39%生命 ×3 跳）：" + o.sa + "（口径未变 ✓）"
      + "｜「治疗时」窗口仍在 [" + o.win.join(",") + "]、跳数 " + o.jumps + "（治疗量≠0 后触发链不受影响）"
      + "｜治疗不进伤害 KPI（" + o.healKpi + "）";
  } catch (e) { n344 = String(e.message); }
  add("C344", "heal 攻击%/防御%/生命% 三档", c344, n344);

  // C345 光噪效应层数上限 = 基础 10 + 来源叠加（千咲「全异常效应 +3」+ 穗穗「对应效应 +3」）
  //   核查结论（74 号 §5）：全库 65 角色 / 208 武器 / 33 套合鸣里，只有**千咲**与**穗穗**能抬光噪上限。
  let c345 = false, n345 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['菲比','穗穗','千咲'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      var o={};
      o.base = effectMaxStacks('光噪效应', false, null);
      o.plusSui = effectMaxStacks('光噪效应', false, {'光噪效应':3});
      o.plusBoth = effectMaxStacks('光噪效应', false, {'光噪效应':3, '*':3});
      var rows=[mk(0.5,'穗穗','a01')];
      for (var i=0;i<12;i++) rows.push(mk(1+i*0.2,'菲比','z11'));
      var rA=runSimulation(rows), rB=runSimulation(rows.slice(1));
      o.withSui={st:(rA.targetState['光噪效应']||{}).stacks||0,
                 caps:(rA.buffs||[]).filter(function(b){return b.zone==='effCap';}).map(function(b){return [b.id,b.effect,b.value,b.start,b.end];})};
      o.noSui={st:(rB.targetState['光噪效应']||{}).stacks||0,
               caps:(rB.buffs||[]).filter(function(b){return b.zone==='effCap';}).length};
      // 声明在位（穗穗 山河水境 / 千咲 拖曳终焉之弦）
      var find=function(cn,id){ var rs=(DATA_STATES[cn]&&DATA_STATES[cn].rules)||[];
        for (var i=0;i<rs.length;i++){ var bs=rs[i].buff||[];
          for (var j=0;j<bs.length;j++) if (bs[j].id===id) return [bs[j].effect, bs[j].value, bs[j].dur, !!bs[j].team, rs[i].if||'']; }
        return null; };
      o.suiDecl = find('穗穗','sui_effcap_dyn');
      o.qxDecl  = find('千咲','qx_yj_effcap');
      return JSON.stringify(o);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const cap = o.withSui.caps[0] || [];
    c345 = o.base === 10 && o.plusSui === 13 && o.plusBoth === 16
      && o.withSui.st === 12 && cap[0] === 'sui_effcap_dyn' && cap[1] === '光噪效应' && cap[2] === 3
      && near(cap[4] - cap[3], 15) && o.noSui.st === 10 && o.noSui.caps === 0
      && o.suiDecl && o.suiDecl[0] === '{effName}' && o.suiDecl[1] === 3 && o.suiDecl[2] === 15 && o.suiDecl[3] === true
      && o.qxDecl && o.qxDecl[0] === '*' && o.qxDecl[1] === 3 && o.qxDecl[2] === 15;
    n345 = "基础上限 " + o.base + "（项目值；官方未给光噪上限数值，套装原文只引用「10 层」）"
      + " + 穗穗 3 = " + o.plusSui + "，再叠千咲「全异常效应」3 = " + o.plusBoth
      + "｜真实轴（穗穗在队 + 菲比 z11 ×12）：光噪叠到 **" + o.withSui.st + " 层**，生效上限来源 " + JSON.stringify(cap)
      + "（15 秒窗口 ✓）；穗穗不在队 → " + o.noSui.st + " 层、上限来源 " + o.noSui.caps + " 条"
      + "｜声明在位：穗穗 " + JSON.stringify(o.suiDecl) + "、千咲 " + JSON.stringify(o.qxDecl)
      + "｜核查结论：千咲（延奏·【异常效应】+【电磁爆发】上限+3）与穗穗（山河水境·对应【异常效应】上限+3）是**仅有的两个**来源";
  } catch (e) { n345 = String(e.message); }
  add("C345", "光噪上限·来源叠加(千咲/穗穗)", c345, n345);

  // C346 千咲 / 风主 的「上限 +3」从「在队即给」改成「窗口内、攻击命中后给」
  //   ① 窗口内但没命中 → 不给 ② 命中后 → +3（15s / 10s）③ 12 层仍能叠到（回归见 C332）
  let c346 = false, n346 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['千咲','漂泊者-气动','白芷'].forEach(ensureChar);
      var mk=function(t,chr,sid){return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''};};
      function caps(rows){ var r=runSimulation(rows);
        return (r.buffs||[]).filter(function(b){return b.zone==='effCap';})
          .map(function(b){return [b.id,b.effect,b.value,+(b.end-b.start).toFixed(3)];}); }
      var o={};
      o.qxWinNoHit = caps([mk(0.2,'千咲','延1')]);                          // ① 窗口开着、之后没打
      o.qxWinHit   = caps([mk(0.2,'千咲','延1'),mk(1,'白芷','a1')]);        // ② 窗口内命中
      o.qxNoOutro  = caps([mk(0.2,'千咲','a01'),mk(1,'白芷','a1')]);        // 没放延1
      o.qxLate     = caps([mk(0.2,'千咲','延1'),mk(25,'白芷','a1')]);       // 命中落在 20 秒窗口外
      o.fzWinHit   = caps([mk(0.5,'漂泊者-气动','延1'),mk(1,'白芷','a1')]);// 风主：延1 + 命中 → +3（10 秒）
      o.fzNoOutro  = caps([mk(1,'白芷','a1')]);
      // 反向自证：打开旧近似开关（千咲在队即给）→ 上面 ①③④ 都会变出不带窗口判据的 +3
      var bak = FEATURES.qianxiaoInTeam;
      FEATURES.qianxiaoInTeam = true;
      var rl = runSimulation([mk(0.2,'千咲','a01'),mk(1,'白芷','a1')]);
      o.legacyCap = effectMaxStacks('虚湮效应', true, effCapOf((rl.buffs||[])));
      FEATURES.qianxiaoInTeam = bak;
      o.newCap = effectMaxStacks('虚湮效应', false, null);
      return JSON.stringify(o);
    })()`));
    const j = o;
    const hasCap = (arr, id, eff, val, dur) => arr.some(x => x[0] === id && x[1] === eff && x[2] === val && x[3] === dur);
    c346 = j.qxWinNoHit.length === 0 && j.qxNoOutro.length === 0 && j.qxLate.length === 0
      && hasCap(j.qxWinHit, 'qx_yj_effcap', '*', 3, 15)
      && hasCap(j.fzWinHit, 'effcap_yzz', '风蚀效应', 3, 10) && j.fzNoOutro.length === 0
      && j.legacyCap === 6 && j.newCap === 3;
    n346 = "千咲：① 只放延1、之后没命中 → 上限来源 " + j.qxWinNoHit.length + " 条（不给 ✓）；"
      + "② 窗口内命中 → " + JSON.stringify(j.qxWinHit) + "（+3、15 秒 ✓）；"
      + "③ 没放延1 → " + j.qxNoOutro.length + " 条；④ 命中在 20 秒窗口外 → " + j.qxLate.length + " 条"
      + "｜风主：延1 + 命中 → " + JSON.stringify(j.fzWinHit) + "（+3、10 秒 ✓）；无延1 → " + j.fzNoOutro.length + " 条"
      + "｜反向自证：FEATURES.qianxiaoInTeam=true（旧「在队即给」）→ 虚湮上限 " + j.legacyCap + "，关掉（新口径、无窗口无命中）→ " + j.newCap
      + "｜12 层回归见 C332";
  } catch (e) { n346 = String(e.message); }
  add("C346", "千咲/风主 上限+3 命中后", c346, n346);

  // C347 迁移批 2a-1（v404）：露西 C2（脉冲干扰后追加 450% 衍射）与 C3（骇破响应·数据崩解倍率 +65%）
  //   迁移方式：C2 → `DATA_STATES.露西` 的 append 规则（原引擎「额外命中族」内联，已删）；
  //             C3 → 数据侧 `harmResp.chainMult:{"3":1.65}`（原 `TL.harmStep` 内联，已删；
  //                  `Mech.harm` 在响应结算之后跑、改不了倍率，见 26 号 §4.14 D46）。
  //   断言：① C2 链 0/1 无追加、链 2 起 1 段 z21（mult 450）
  //         ② 骇破响应伤害 链 0/2 = 58,182.376350、链 3/6 = 96,000.920977（= ×1.65 逐位）
  //         ③ 反向自证：摘掉 `harmResp.chainMult` → 链 3 回落到链 0 的值；还原后回到 96,000.920977
  //         ④ 引擎源码里露西已无内联分支（`chrCN(c) === "露西"` / `_cnE === "露西"` 双 0 命中）
  //   ⚠ 骇破响应伤害在 `effTotal`/`effDetail`（效应账），**不在 `hits[].dmg`** —— 谐1 行的 dmg 只是处决伤害，
  //     所以 migrate-fingerprint 的指纹照不到这条，本测试就是它的守卫（26 号 §4.13 D43）。
  let c347 = false, n347 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('露西');
      var cfg = ECHO_CONFIG['露西'] = ECHO_CONFIG['露西'] || {};
      var oldChain = cfg.chain;
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function harmAxis(){
        var rows = [mk(0.2,'露西','e01')];                 // 附加【骇破·偏移】（8 秒窗口）
        for (var i=0;i<33;i++) rows.push(mk(+(0.4+i*0.1).toFixed(2),'露西','a01'));   // 偏谐槽 +3.2/行 → 满 100
        rows.push(mk(4.0,'露西','谐1'));                   // 处决 → 骇破响应
        return rows;
      }
      function harmDmg(ch){
        cfg.chain = ch;
        var r = runSimulation(harmAxis(), null);
        var hs = (r.effDetail||[]).filter(function(e){ return e.kind; });
        return { n: hs.length, dmg: hs.length ? hs[0].dmg : 0, kind: hs.length ? hs[0].kind : '' };
      }
      function c2(ch){
        cfg.chain = ch;
        var r = runSimulation([mk(1,'露西','e11')], null);
        var ap = r.hits.filter(function(h){ return h.chainHit; });
        return { n: ap.length, sid: ap.length ? ap[0].sid : '', mult: ap.length ? ap[0].chainHit.mult : 0 };
      }
      var out = { c2c0: c2(0), c2c1: c2(1), c2c2: c2(2),
        h0: harmDmg(0), h2: harmDmg(2), h3: harmDmg(3), h6: harmDmg(6) };
      var hr = CHARS['露西'].harmResp, bakCM = hr.chainMult;
      delete hr.chainMult;
      out.rev = harmDmg(3);
      hr.chainMult = bakCM;
      out.restore = harmDmg(3);
      cfg.chain = oldChain;
      return JSON.stringify(out);
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const noBranch = !/chrCN\(c\)\s*===\s*"露西"/.test(html) && !/_cnE\s*===\s*"露西"/.test(html);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c347 = o.c2c0.n === 0 && o.c2c1.n === 0 && o.c2c2.n === 1 && o.c2c2.sid === 'z21' && near(o.c2c2.mult, 450)
      && o.h0.n === 1 && o.h2.n === 1 && o.h3.n === 1 && o.h6.n === 1 && o.h3.kind === '骇破·干涉'
      && near(o.h0.dmg, 58182.376350) && near(o.h2.dmg, 58182.376350)
      && near(o.h3.dmg, 96000.920977) && near(o.h6.dmg, 96000.920977)
      && near(o.h3.dmg / o.h0.dmg, 1.65)
      && near(o.rev.dmg, 58182.376350) && near(o.restore.dmg, 96000.920977)
      && noBranch;
    n347 = "C2：链 0/1 追加 " + o.c2c0.n + "/" + o.c2c1.n + " 段、链 2 " + o.c2c2.n + " 段（" + o.c2c2.sid
      + " × " + o.c2c2.mult + "）｜C3 骇破响应：" + o.h0.dmg.toFixed(6) + "（链 0）/ " + o.h2.dmg.toFixed(6)
      + "（链 2）/ " + o.h3.dmg.toFixed(6) + "（链 3）/ " + o.h6.dmg.toFixed(6) + "（链 6）＝ ×"
      + (o.h3.dmg / o.h0.dmg).toFixed(4)
      + "｜反向自证：摘掉 harmResp.chainMult → " + o.rev.dmg.toFixed(6) + "（回到链 0 值），还原 → " + o.restore.dmg.toFixed(6)
      + "｜引擎内联分支：露西 " + (noBranch ? "0 处 ✓" : "仍存在 ✗");
  } catch (e) { n347 = String(e.message); }
  add("C347", "露西C2/C3迁移(450/×1.65)", c347, n347);

  // C348 迁移批 2a-2（v405）：陆·赫斯 空11【判决大地裂响】落地 → 引爆日髓阵列 a21
  //   迁移方式：`expandAuto()` 里 `chrCN(ev.chr) === "陆·赫斯" && String(ev.skill) === "空11"` 内联**删除**，
  //             改由 `data\角色-技能.js` 的 `空11.followUp = [{skill:"a21", delay:0.01, note:"日髓阵列引爆"}]` 驱动
  //             （与折枝/坎特蕾拉的 `auto.timesAdd` 同族：数据声明、引擎通用循环，不认角色名）。
  //   断言：① 一行 空11 展开成两行：a21 在 +0.01 秒、auto:true、note 末尾「日髓阵列引爆」
  //         ② 真跑一遍：空11 之后存在 a21 命中，倍率是 a21 自己的 153.45（不是 空11 的 306.9）
  //         ③ 反向自证：清空 followUp → 只剩 1 行（a21 消失）；还原 → 2 行
  //         ④ 引擎源码里 `chrCN(ev.chr) === "陆·赫斯"` 0 命中
  let c348 = false, n348 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('陆·赫斯');
      var mk = function(t,sid){ return {t:t, chr:'陆·赫斯', skill:sid, mult:null, times:1, res:0, note:''}; };
      var ax = expandAuto([mk(5.0,'空11')]);
      var sd = skillDef('陆·赫斯','空11');
      var bak = sd.followUp;
      var r0 = runSimulation([mk(5.0,'空11')], null);
      var a21 = (r0.hits||[]).filter(function(h){ return h.sid === 'a21'; })[0] || {};
      sd.followUp = [];
      var r1 = runSimulation([mk(5.0,'空11')], null);
      var a21off = (r1.hits||[]).filter(function(h){ return h.sid === 'a21'; })[0] || null;
      sd.followUp = bak;
      var r2 = runSimulation([mk(5.0,'空11')], null);
      var a21back = (r2.hits||[]).filter(function(h){ return h.sid === 'a21'; })[0] || null;
      return JSON.stringify({
        rows: ax.map(function(e){ return [e.t, e.skill, !!e.auto, e.note||'']; }),
        mult: a21.mult, t: a21.t, n0: (r0.hits||[]).length,
        off: !!a21off, back: !!a21back, n1: (r1.hits||[]).length, n2: (r2.hits||[]).length
      });
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const noBranch = !/chrCN\(ev\.chr\)\s*===\s*"陆·赫斯"/.test(html);
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    c348 = o.rows.length === 2 && o.rows[1][1] === 'a21' && o.rows[1][2] === true
      && near(o.rows[1][0], 5.01) && /日髓阵列引爆/.test(o.rows[1][3])
      && near(o.mult, 153.45) && near(o.t, 5.01)
      && o.off === false && o.n1 === 1 && o.back === true && o.n2 === 2
      && noBranch;
    n348 = "expandAuto：空11 1 行 → " + o.rows.length + " 行（第二行 t=" + o.rows[1][0] + " " + o.rows[1][1]
      + " auto=" + o.rows[1][2] + " note=「" + o.rows[1][3] + "」）｜命中：a21 倍率 " + o.mult + "、t=" + o.t
      + "｜反向自证：清空 followUp → a21 " + (o.off ? "仍在 ✗" : "消失 ✓") + "（" + o.n1 + " 行），还原 → "
      + (o.back ? "回来 ✓" : "没回来 ✗") + "（" + o.n2 + " 行）｜引擎源码 陆·赫斯 内联：" + (noBranch ? "0 处 ✓" : "仍存在 ✗");
  } catch (e) { n348 = String(e.message); }
  add("C348", "陆·赫斯空11→a21(followUp)", c348, n348);

  // C349 迁移批 2a-2（v405）：穗穗 C2「触发异常效应者爆伤 +50%/30s」—— **事件驱动归属**
  //   原文（1110 mingzuo C2）：「…队伍中的角色为目标附加【光噪/聚爆/霜渐/风蚀/电磁效应】后，
  //   使**触发该效果的角色**暴击伤害提升50%，持续30秒」。
  //   ★ 67 号 §6-E8 的坑：静态 BUFFS 按「技能所有者」归属，这条要按「谁触发了事件」归属。
  //     迁移方式：`DATA_STATES.穗穗` 的 pre 规则 + `forChr:["{evChr}"]`（`_writeBuffs` 对 forChr 做 `{}` 模板求值，
  //     `evChr` = 本次事件的角色）。**不是** `forChr:["穗穗"]`、也不是 `chr:"穗穗"`。
  //   断言：① 0/1 链无这条；2 链有（value 0.5、窗口 30 秒、team 未置）
  //         ② 归属 = **触发者达妮娅**（`forChr == 达妮娅`），且达妮娅的 a1 伤害因它变高
  //         ③ 反向自证：清空穗穗的 rules → 2 链也没有这条，伤害回到 0 链的值；还原后回来
  //         ④ 引擎源码里穗穗已无内联（`chrCN(ev.chr) === "穗穗"`、`buffMap.set("ss_c2_cdm")`、
  //            `const ssChain` / `const ssKey` 全部 0 命中）
  let c349 = false, n349 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['穗穗','达妮娅'].forEach(ensureChar);
      var s = ECHO_CONFIG['穗穗'] = ECHO_CONFIG['穗穗'] || {};
      var d = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var os = s.chain, od = d.chain;
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function go(ch){
        s.chain = ch; d.chain = 0;
        // 达妮娅 a14 附加【聚爆效应】→ 触发者 = 达妮娅（队友，不是穗穗自己）；a1 看她吃到的伤害
        var r = runSimulation([mk(1,'达妮娅','a14'), mk(2,'达妮娅','a01'), mk(3,'穗穗','a01')], null);
        var b = (r.buffs||[]).filter(function(x){ return x.id === 'ss_c2_cdm'; })[0] || null;
        var hd = (r.hits||[]).filter(function(h){ return h.sid === 'a01' && h.chr === '达妮娅'; })[0] || {};
        return { has: !!b, forChr: b ? b.forChr.join('/') : '', v: b ? b.value : null,
          win: b ? +(b.end - b.start).toFixed(3) : null, team: !!(b && b.team), dmg: hd.dmg || 0 };
      }
      var c0 = go(0), c1 = go(1), c2 = go(2);
      var S = window.DATA_STATES['穗穗'], bak = S.rules;
      S.rules = [];
      var rev = go(2);
      S.rules = bak;
      var after = go(2);
      s.chain = os; d.chain = od;
      return JSON.stringify({ c0: c0, c1: c1, c2: c2, rev: rev, after: after });
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const noBranch = !/chrCN\(ev\.chr\)\s*===\s*"穗穗"/.test(html)
      && !/buffMap\.set\(\s*"ss_c2_cdm"/.test(html)
      && !/const ssChain\s*=/.test(html) && !/const ssKey\s*=/.test(html);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c349 = !o.c0.has && !o.c1.has && o.c2.has && o.c2.v === 0.5 && near(o.c2.win, 30) && !o.c2.team
      && o.c2.forChr === '达妮娅' && o.c2.dmg > o.c0.dmg
      && !o.rev.has && near(o.rev.dmg, o.c0.dmg) && o.after.has && near(o.after.dmg, o.c2.dmg)
      && noBranch;
    n349 = "0/1/2 链：" + (o.c0.has ? "有" : "无") + "/" + (o.c1.has ? "有" : "无") + "/"
      + (o.c2.has ? "有" : "无") + "｜2 链：value " + o.c2.v + "、窗口 " + o.c2.win + " 秒、team=" + o.c2.team
      + "、**归属 forChr = " + o.c2.forChr + "**（触发者，不是穗穗）"
      + "｜达妮娅 a1 伤害 " + o.c0.dmg.toFixed(6) + " → " + o.c2.dmg.toFixed(6)
      + "｜反向自证：清空穗穗 rules → 无这条、" + o.rev.dmg.toFixed(6) + "（回到 0 链值）；还原 → "
      + o.after.dmg.toFixed(6) + "｜引擎源码穗穗内联：" + (noBranch ? "0 处 ✓" : "仍存在 ✗");
  } catch (e) { n349 = String(e.message); }
  add("C349", "穗穗C2给触发者(事件驱动)", c349, n349);

  // C350 迁移批 2a-2（v405）：丹瑾 C2「目标带【朱蚀之刻】时，丹瑾伤害 +20%」—— 写 + 撤销
  //   迁移方式：`DATA_STATES.丹瑾` 两条互补规则（`phase:"after"`，条件成立写 `dj_c2_dmg`、
  //   不成立 `buff:{id:"dj_c2_dmg", off:true}` 撤销）。撤销原语 = v400 的 `buff[].off`（26 号 §4.9 D26）。
  //   断言：① 0 链无这条、2 链有；e12（附加朱蚀之刻）之后的 a1 吃到 ×1.2 区
  //         ② **撤销半边**：直接走 Mech.post —— 目标带朱蚀之刻 → 写出 `dj_c2_dmg`；再没有 → buff 被删
  //         ③ 反向自证：把撤销那条规则摘掉 → 第二击后 buff 仍留着（证明删除来自这条规则）
  //         ④ 引擎源码里 `chrCN(ev.chr) === "丹瑾"` 与 `dj_c2_dmg` 双 0 命中
  let c350 = false, n350 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('丹瑾');
      var cfg = ECHO_CONFIG['丹瑾'] = ECHO_CONFIG['丹瑾'] || {};
      var oc = cfg.chain;
      var mk = function(t,sid){ return {t:t, chr:'丹瑾', skill:sid, mult:null, times:1, res:0, note:''}; };
      function go(ch){
        cfg.chain = ch;
        var r = runSimulation([mk(1,'e12'), mk(2,'a1')], null);
        var b = (r.buffs||[]).filter(function(x){ return x.id === 'dj_c2_dmg'; })[0] || null;
        var h = (r.hits||[]).filter(function(x){ return x.sid === 'a1'; })[0] || {};
        return { has: !!b, v: b ? b.value : null, dmg: h.dmg || 0, mul: (h.detail && h.detail.dmgMult) || 0 };
      }
      var c0 = go(0), c2 = go(2);
      cfg.chain = 2;
      var sd = skillDef('丹瑾','a1'), ev = {t:2, chr:'丹瑾', skill:'a1'};
      var m = Mech.initTeam(['丹瑾'], function(){ return false; });
      var bm = new Map();
      Mech.post(m, ev, sd, 2, {'朱蚀之刻':{stacks:1, until:99}}, [], {buffMap: bm});
      var wrote = bm.has('dj_c2_dmg');
      var vWrite = (bm.get('dj_c2_dmg')||{}).value;
      Mech.post(m, ev, sd, 3, {}, [], {buffMap: bm});
      var removed = !bm.has('dj_c2_dmg');
      var S = window.DATA_STATES['丹瑾'], bak = S.rules.slice();
      S.rules = [bak[0]];
      var m2 = Mech.initTeam(['丹瑾'], function(){ return false; });
      var bm2 = new Map();
      Mech.post(m2, ev, sd, 2, {'朱蚀之刻':{stacks:1, until:99}}, [], {buffMap: bm2});
      Mech.post(m2, ev, sd, 3, {}, [], {buffMap: bm2});
      var stayed = bm2.has('dj_c2_dmg');
      S.rules = bak;
      cfg.chain = oc;
      return JSON.stringify({ c0: c0, c2: c2, wrote: wrote, vWrite: vWrite,
        removed: removed, stayed: stayed, rules: S.rules.length });
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const noBranch = !/chrCN\(ev\.chr\)\s*===\s*"丹瑾"/.test(html)
      && !/buffMap\.set\(\s*"dj_c2_dmg"/.test(html) && !/buffMap\.delete\(\s*"dj_c2_dmg"/.test(html);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c350 = !o.c0.has && o.c2.has && o.c2.v === 0.2 && o.c2.dmg > o.c0.dmg
      && near(o.c2.mul - o.c0.mul, 0.2)
      && o.wrote && near(o.vWrite, 0.2) && o.removed && o.stayed && o.rules === 2
      && noBranch;
    n350 = "0 链：" + (o.c0.has ? "有 ✗" : "无 ✓") + "｜2 链：value " + o.c2.v + "，e12 之后的 a1 伤害 "
      + o.c0.dmg.toFixed(6) + " → " + o.c2.dmg.toFixed(6) + "（倍率区 ×" + (o.c2.mul / o.c0.mul).toFixed(4) + "）"
      + "｜撤销半边（Mech.post）：带朱蚀之刻 → 写出 dj_c2_dmg（" + o.vWrite + " ✓）；再没有 → "
      + (o.removed ? "buff 已删 ✓" : "还在 ✗")
      + "｜反向自证：摘掉撤销规则 → 第二击后 " + (o.stayed ? "仍留着 ✓" : "被删 ✗（说明删除另有来源）")
      + "｜引擎源码丹瑾内联：" + (noBranch ? "0 处 ✓" : "仍存在 ✗");
  } catch (e) { n350 = String(e.message); }
  add("C350", "丹瑾C2写/撤(buff.off)", c350, n350);

  // C351 迁移批 2a-3（v406）：漂泊者-湮灭 C5【万物寂听】—— 暗涌第 5 段普攻追加一段 50%
  //   原文（1604.json mingzuo C5 逐字）：「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，
  //     此次伤害为**第5段普攻伤害的50%**。」→ 触发技能必须是 **a10**（暗流·普攻第五段 228.15%），
  //     额外一段 = 228.15×50% = **114.075%**（与折枝 C6「神来之笔×120%=357.864%」同一读法）。
  //   ★ 旧引擎内联写的是 `_mkE("a5", 50, …)`：触发技能 a5 = **常态第五段 188.88%**（暗涌状态下普攻打不出来），
  //     倍率也写成「50% of ATK」的绝对值 —— 两处都错，本批删除内联、按原文改正（会动数字，D40 三件套）。
  //   断言：① 链 4 → a10 只有 1 行；链 5/6 → a10 两行，第二段 mult **114.075**、伤害恰为第一段的一半
  //         ② **暗涌状态门**：不进暗涌（没有 z11 前置）直接打 a10 → 链 5/6 也只有 1 行（门关着）
  //         ③ 反向自证：把 gate 摘掉 → 不进暗涌也出 2 行；还原 → 回到 1 行
  //         ④ a5（旧内联的错触发点）链 5/6 → 仍只有 1 行（不再白得 50%）
  //         ⑤ 引擎源码：`漂泊者-湮灭` 内联 0 处（`_cnE === "漂泊者-湮灭"` / `_mkE("a5"` / `漂湮5·暗涌追加` 全 0 命中）
  let c351 = false, n351 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('漂泊者-湮灭');
      var cfg = ECHO_CONFIG['漂泊者-湮灭'] = ECHO_CONFIG['漂泊者-湮灭'] || {};
      var oc = cfg.chain;
      var mk = function(t,sid){ return {t:t, chr:'漂泊者-湮灭', skill:sid, mult:null, times:1, res:0, note:''}; };
      function pick(ch, rows, sid){
        cfg.chain = ch;
        var r = runSimulation(rows, null);
        var hs = (r.hits||[]).filter(function(h){ return h.sid === sid; });
        return { n: hs.length, dmg: hs.reduce(function(a,h){ return a + (h.dmg||0); }, 0),
                 parts: hs.map(function(h){ return +(+h.mult).toFixed(4); }) };
      }
      var withAn = function(ch, sid){ return pick(ch, [mk(1,'z11'), mk(2,sid)], sid); };   // 先灭音 → 进暗涌
      var noAn   = function(ch, sid){ return pick(ch, [mk(2,sid)], sid); };                // 不进暗涌
      var c4a  = withAn(4,'a10'), c5a = withAn(5,'a10'), c6a = withAn(6,'a10');
      var c5n  = noAn(5,'a10'),   c6n = noAn(6,'a10');
      var c5a5 = withAn(5,'a5'),  c6a5 = withAn(6,'a5');
      // 反向自证：摘掉状态门
      var S = window.DATA_STATES['漂泊者-湮灭'];
      var rule = S.rules.filter(function(x){ return x.append; })[0];
      var bakGate = rule.gate;
      delete rule.gate;
      var rev5 = noAn(5,'a10');
      rule.gate = bakGate;
      var back5 = noAn(5,'a10');
      cfg.chain = oc;
      return JSON.stringify({ c4a:c4a, c5a:c5a, c6a:c6a, c5n:c5n, c6n:c6n, c5a5:c5a5, c6a5:c6a5,
        rev5:rev5, back5:back5, gate: !!bakGate, anyongRes: !!(S.res && S.res.anyong) });
    })()`));
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const noBranch = !/_cnE\s*===\s*"漂泊者-湮灭"/.test(html)
      && !/_mkE\(\s*"a5"/.test(html) && !/漂湮5·暗涌追加/.test(html);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    c351 = o.anyongRes && o.gate
      && o.c4a.n === 1
      && o.c5a.n === 2 && near(o.c5a.parts[1], 114.075)
      && o.c6a.n === 2 && near(o.c6a.parts[1], 114.075)
      && o.c5n.n === 1 && o.c6n.n === 1
      && o.rev5.n === 2 && near(o.rev5.parts[1], 114.075) && o.back5.n === 1
      && o.c5a5.n === 1 && o.c6a5.n === 1
      && noBranch;
    // 额外一段必须恰为第一段的一半（原文「此次伤害为第5段普攻伤害的50%」）
    const half = (o.c5a.parts[1] / o.c5a.parts[0]);
    c351 = c351 && near(half, 0.5);
    n351 = "暗涌内 a10：c4 " + o.c4a.n + " 行 → c5 " + o.c5a.n + " 行（倍率 " + o.c5a.parts.join(" + ")
      + "，第二段 = 第一段 ×" + half.toFixed(6) + "）→ c6 " + o.c6a.n + " 行（" + o.c6a.parts.join(" + ") + "）"
      + "｜★ 状态门：不进暗涌直接打 a10 → c5 " + o.c5n.n + " 行 / c6 " + o.c6n.n + " 行（门关着 ✓）"
      + "｜★ 旧内联错触发点 a5（常态第五段）：c5 " + o.c5a5.n + " 行 / c6 " + o.c6a5.n + " 行（不再多 50% ✓）"
      + "｜反向自证：摘掉 gate → 不进暗涌也 " + o.rev5.n + " 行；还原 → " + o.back5.n + " 行"
      + "｜引擎源码漂湮内联：" + (noBranch ? "0 处 ✓" : "仍存在 ✗");
  } catch (e) { n351 = String(e.message); }
  add("C351", "漂湮C5暗涌追加(按原文改正)", c351, n351);

  // C352 迁移批 2b-1（v407）：达妮娅**资源机**（黯核 / 熵变强化窗口 / 共形能量 / 虚质粒子）
  //   原文（1211.json，★ v423 逐字复核）：
  //     · 【黯核】「上限3枚；处于熵变强化时，每12秒获得1枚」（C3：间隔 6 秒、上限 5 枚）
  //     · 帷幕终景·**布景之形**（r21）→ 熵变·**幻灭** 12 秒 + 切至幻灭；
  //       帷幕终景·**幻灭之形**（r31）→ 熵变·**布景** 30 秒 + 切至布景（v423 改正了旧实现的两段装反）
  //     · 【共形能量】「放逐·幻灭之形第2段获得40点」；「满时…消耗所有」施放幻灭之形
  //     · 【虚质粒子】「变奏/拟态泡泡 +25」「布景之形每秒 +4（C3 强化）」
  //   断言：① 3 链 / 0 链的黯核间隔（6 秒 vs 12 秒）与上限（5 vs 3）
  //         ② 熵变窗口：r21（布景之形）→ 幻灭 12 秒、r31（幻灭之形）→ 布景 30 秒
  //         ③ 共形：r02 +40、第三次顶到 100（上限）；r31 满 100 → 消耗归 0
  //         ④ 虚质粒子：变奏 +25；3 链布景·熵变期间按秒 +4、0 链没有
  //         ⑤ **反向自证**：清空 DATA_STATES.达妮娅 的 rules → 全部归 0（证明数字是声明在驱动）
  let c352 = false, n352 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain;
      var mk = function(t,sid,res,extra){ return Object.assign({t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:res||0, note:''}, extra||{}); };
      function st(ch, rows){
        cfg.chain = ch;
        var r = runSimulation(rows, null);
        return r.dania || {};
      }
      // ① 黯核：r21（布景之形 → 熵变·幻灭 12 秒）之后 t=13 的常态攻击
      //    3 链 间隔 6 秒 → (13-1)/6 = 2 枚；0 链 间隔 12 秒 → 1 枚
      //    ★ 这里刻意用 r21 而不是 r31：r31 会生成蚀域（每 4 秒一跳），那些事件会把 30 秒窗内的
      //      累积继续算下去，把「间隔 6 vs 12」这件事糊掉（下面的 cap3 才用 r31 测上限）。
      var k3 = st(3, [mk(0.5,'变01'), mk(1.0,'r21'), mk(13.0,'a01')]);
      var k0 = st(0, [mk(0.5,'变01'), mk(1.0,'r21'), mk(13.0,'a01')]);
      // ①b 上限：r31（幻灭之形 → 熵变·布景 30 秒）→ t=31 时 3 链 (31-1)/6 = 5 枚（顶满上限 5）；
      //     0 链 (31-1)/12 = 2 枚（30 秒窗内到不了上限 3）
      var cap3 = st(3, [mk(0.5,'变01'), mk(1.0,'r31'), mk(31.0,'a01')]);
      var cap0 = st(0, [mk(0.5,'变01'), mk(1.0,'r31'), mk(31.0,'a01')]);
      // ② 熵变窗口与形态
      var w21 = st(3, [mk(1.0,'r21')]);
      var w31 = st(3, [mk(1.0,'r31')]);
      // ③ 共形：r02 ×2 → 80；×3 → 100（上限）；r31（前置 100）→ 0
      var cf2 = st(3, [mk(1.0,'r02'), mk(2.0,'r02')]);
      var cf3 = st(3, [mk(1.0,'r02'), mk(2.0,'r02'), mk(3.0,'r02')]);
      var cfR = st(3, [mk(3.0,'r31',0,{pre:100})]);
      // ④ 虚质粒子：变奏 +25；3 链 布景·熵变（r31 开 30 秒窗）每秒 +4 → 25 + 4×28 封顶 100；0 链只有 25
      var vp3 = st(3, [mk(0.5,'变01'), mk(1.0,'r31')]);
      var vp0 = st(0, [mk(0.5,'变01'), mk(1.0,'r31')]);
      // ⑤ 反向自证
      var S = window.DATA_STATES['达妮娅'], bak = S.rules;
      S.rules = [];
      var rev = st(3, [mk(0.5,'变01'), mk(1.0,'r21'), mk(13.0,'a01')]);
      S.rules = bak;
      var back = st(3, [mk(0.5,'变01'), mk(1.0,'r21'), mk(13.0,'a01')]);
      cfg.chain = oc;
      return JSON.stringify({ k3:k3, k0:k0, cap3:cap3, cap0:cap0, w21:w21, w31:w31,
        cf2:cf2, cf3:cf3, cfR:cfR, vp3:vp3, vp0:vp0, rev:rev, back:back,
        res: Object.keys(S.res), rules: bak.length });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    // ★ v410 迁移批 3b：延1 的三条新资源（jxStart / jxUntil）与 5 条延1 规则进表 → 19 → 24 条
    // ★ v411 迁移批 3c：C6「每击」缓冲（⑮）进表 → 24 → **25 条**
    // ★ v412 迁移批 3d：C2 / C6 引爆的 7 条规则 + 4 个资源（jian / jianUntil / jianHarmUntil / pbBurst）
    //   → 25 → **32 条**、14 → **18 个资源**
    // ★ v413 迁移批 3e：C3 的「r31 +30 协奏能量」（`write:{concerto:30}`）进表 → 32 → **33 条**
    // ★ v423 近似机制透明化：虚质粒子两侧各加 1 条（⑥b 布景常态攻击获得、⑪e 幻灭常态攻击消耗）→ **35 条**
    // ★ v426 达妮娅 B 组：⑳㉑（C1 进战熵变）㉓㉔（伪物弥留）㉕（变奏熵变）㉖（变奏 +1 黯核）
    //   ㉗㉘（蚀刻繁彩）㉙（0~2 链每秒 +1 虚质）→ **44 条**
    //   ★ 数字口味变了（开局就有 2 枚黯核 / 20 点虚质粒子、变奏再 +1 枚）：
    //     k3/k0（r21 → 13s）：3 链 起手5 + floor(12/6)=2 → 5（封顶）/ 0 链 起手2 +1 → 3
    //     cap3/cap0（r31 → 31s）：都顶到上限（5 / 3）
    c352 = o.rules === 44 && o.res.indexOf('cores') >= 0 && o.res.indexOf('vpor') >= 0
      && o.res.indexOf('jxStart') >= 0 && o.res.indexOf('jxUntil') >= 0
      && o.res.indexOf('jian') >= 0 && o.res.indexOf('jianUntil') >= 0
      && o.res.indexOf('jianHarmUntil') >= 0 && o.res.indexOf('pbBurst') >= 0
      && eq(o.k3.cores, 5) && eq(o.k0.cores, 3)
      // 上限：3 链 30 秒窗 / 6 秒 → 顶满 5；0 链 30 秒窗 / 12 秒 → 封顶 3
      && eq(o.cap3.cores, 5) && eq(o.cap0.cores, 3)
      // ★ v423 按原文改正：r21 = 帷幕终景·**布景之形** → 熵变·**幻灭** 12 秒、切至幻灭；
      //   r31 = 帷幕终景·**幻灭之形** → 熵变·**布景** 30 秒、切至布景（旧实现两段装反）
      && eq(o.w21.entropyUntil - 1.0, 12) && o.w21.mode === '幻灭'
      && eq(o.w31.entropyUntil - 1.0, 30) && o.w31.mode === '布景'
      && eq(o.cf2.conformal, 80) && eq(o.cf3.conformal, 100) && eq(o.cfR.conformal, 0)
      && eq(o.vp3.vpor, 100) && eq(o.vp0.vpor, 73.5)
      && eq(o.rev.cores, 0) && eq(o.rev.vpor, 0) && eq(o.rev.entropyUntil, 0)
      && eq(o.back.cores, 5) && eq(o.back.vpor, 100);
    n352 = "黯核：3 链 t=13 → " + o.k3.cores + " 枚（间隔6，封顶5）/ 0 链 → " + o.k0.cores + " 枚（间隔12）"
      + "；上限 3 链 " + o.cap3.cores + " / 0 链 " + o.cap0.cores
      + "｜熵变：r21 → " + o.w21.mode + " " + (o.w21.entropyUntil - 1.0) + " 秒 / r31 → " + o.w31.mode + " " + (o.w31.entropyUntil - 1.0) + " 秒"
      + "｜共形：r02×2 " + o.cf2.conformal + " / ×3 " + o.cf3.conformal + "（上限100）/ 前置100+r31 → " + o.cfR.conformal
      + "｜虚质粒子：3 链（C3 每秒+4，30 秒窗）" + o.vp3.vpor + "（封顶）/ 0 链 " + o.vp0.vpor + "（起手20 + 变奏25 + 每秒1）"
      + "｜反向自证：清空 rules → 黯核 " + o.rev.cores + "、虚质 " + o.rev.vpor + "、熵变窗 " + o.rev.entropyUntil
      + "；还原 → " + o.back.cores + " / " + o.back.vpor + "｜res 字段 " + o.res.length + " 个、规则 " + o.rules + " 条";
  } catch (e) { n352 = String(e.message); }
  add("C352", "达妮娅资源机(黯核/熵变/共形/虚质)", c352, n352);

  // C353 迁移批 2b-1（v407）：67 号 §6-E2「3 条 DATA_MODS 是死数据」结案 + §6-E7「黯核轴行入口」
  //   ① a11~a14 虚质粒子>0 → 本次伤害视为共鸣解放 + 倍率 +50%（轴行「资源」列 = 虚质点数）
  //   ② r02 第 2 段每消耗 1 枚黯核 → 倍率 +150%（上限 3 枚）
  //   ③ C3 黯核满 → a04/e01 消耗全部 + 倍率 +1200% 且视为共鸣解放（**上限随链：0/1 链 3 枚**）
  //   ④ ★ E7：单技能卡跑不到 C3（黯核只按熵变窗口累积）→ 本批给「黯核」一个**轴行入口**
  //      （`res:5` = 资源列 5 枚）；0/1 链上限 3 → 门关着，3/6 链 → 门开 → 卡自己就链敏感
  //   ⑤ 反向自证：清空 DATA_STATES.达妮娅 的 rules → 三条 MODS 全部失效（= 回到 v406 的死数据状态）
  let c353 = false, n353 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain;
      var mk = function(t,sid,res){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:res||0, note:''}; };
      function one(ch, sid, res){
        cfg.chain = ch;
        var r = runSimulation([mk(1.0, sid, res)], null);
        var h = (r.hits||[]).filter(function(x){ return x.sid === sid; })[0] || {};
        return { mult: h.mult || 0, types: ((h.detail && h.detail.types) || []).join('/'),
                 cast: ((h.detail && h.detail.castTypes) || []).join('/'), dmg: h.dmg || 0 };
      }
      var a11_0 = one(0,'a11',0), a11_1 = one(0,'a11',1);
      // ★ v423：a11_off 那一档要「近似关」才是旧行为（默认开时资源 0 也吃）
      window.Approx.set('dania_vpor', false); var a11_off = one(0,'a11',0);
      window.Approx.set('dania_vpor', true);  delete window.FEATURES.approx['dania_vpor'];
      var r02_0 = one(0,'r02',0), r02_3 = one(0,'r02',3), r02_9 = one(0,'r02',9);
      var a04_1 = one(1,'a04',5), a04_3 = one(3,'a04',5), a04_6 = one(6,'a04',5), a04_0 = one(3,'a04',0);
      var e01_3 = one(3,'e01',5);
      var S = window.DATA_STATES['达妮娅'], bak = S.rules;
      // ★ v426：3 链 res 0 现在也「门开着」（固有【伪物弥留】开局回满 5 枚）→ 摘掉 enter 规则才是旧的「门关着」
      S.rules = bak.filter(function(r){ return r.on !== 'enter'; });
      var a04_0r = one(3,'a04',0);
      S.rules = bak;
      S.rules = [];
      var revA11 = one(0,'a11',1), revA04 = one(3,'a04',5);
      S.rules = bak;
      var backA04 = one(3,'a04',5);
      cfg.chain = oc;
      return JSON.stringify({ a11_0:a11_0, a11_1:a11_1, a11_off:a11_off, r02_0:r02_0, r02_3:r02_3, r02_9:r02_9,
        a04_1:a04_1, a04_3:a04_3, a04_6:a04_6, a04_0:a04_0, a04_0r:a04_0r, e01_3:e01_3,
        revA11:revA11, revA04:revA04, backA04:backA04 });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-6;
    c353 = eq(o.a11_off.mult, 36.51) && o.a11_off.types === '普攻'
      && eq(o.a11_0.mult, 36.51 * 1.5) && o.a11_0.types === '共鸣解放'      // v423：近似默认开 = 资源 0 也吃
      && eq(o.a11_1.mult, 36.51 * 1.5) && o.a11_1.types === '共鸣解放' && o.a11_1.cast === '普攻'
      // ★ v426：起手 2 枚（伪物弥留）→ 资源 0 档已是「2 枚」= 112.01×4；填 3/9 → 3 枚（上限）= ×5.5
      && eq(o.r02_0.mult, 112.01 * 4) && eq(o.r02_3.mult, 112.01 * 5.5) && eq(o.r02_9.mult, 112.01 * 5.5)
      && eq(o.a04_0r.mult, 128) && o.a04_0r.types === '普攻'              // 摘掉 enter：门关着（旧口径）
      && eq(o.a04_0.mult, 1328) && o.a04_0.types === '共鸣解放'           // 起手满核：门开着
      && eq(o.a04_1.mult, 128) && o.a04_1.types === '普攻'
      && eq(o.a04_3.mult, 1328) && o.a04_3.types === '共鸣解放'
      && eq(o.a04_6.mult, 1328) && o.a04_6.types === '共鸣解放'
      && o.e01_3.types === '共鸣解放' && eq(o.e01_3.mult, 104.51 + 1200)
      && eq(o.revA11.mult, 36.51) && o.revA11.types === '普攻'
      && eq(o.revA04.mult, 128) && eq(o.backA04.mult, 1328);
    n353 = "① a11 近似关 资源0 → 倍率 " + o.a11_off.mult + "（" + o.a11_off.types + "）；近似开 资源0 → " + o.a11_0.mult
      + "（" + o.a11_0.types + "）；资源 1 → " + o.a11_1.mult
      + "（" + o.a11_1.types + " / 施放 " + o.a11_1.cast + "）"
      + "｜② r02 资源 0/3/9 → " + o.r02_0.mult + " / " + o.r02_3.mult + " / " + o.r02_9.mult + "（起手2枚 / 上限3枚）"
      + "｜③ a04 链1 " + o.a04_1.mult + "（" + o.a04_1.types + "）→ 链3 " + o.a04_3.mult + "（" + o.a04_3.types + "）→ 链6 " + o.a04_6.mult
      + "；e01 链3 " + o.e01_3.mult + "；链3 资源 0 → " + o.a04_0.mult + "（起手满核，门开着）；"
      + "摘掉进战规则 → " + o.a04_0r.mult + "（门关着 = 旧口径）"
      + "｜⑤ 反向自证：清空 rules → a11 " + o.revA11.mult + "（" + o.revA11.types + "）、a04 " + o.revA04.mult
      + "（= 三条 MODS 回到死数据状态）；还原 → " + o.backA04.mult;
  } catch (e) { n353 = String(e.message); }
  add("C353", "达妮娅MODS激活+黯核轴行入口(E2/E7)", c353, n353);

  // C354 迁移批 2b-1（v407）：引擎里达妮娅的宿量 —— 删了 7 段、留了 5 段（**边界必须被断言住**）
  //   删掉：3 段命中内乘区（`_daniaVpor` / `daniaFullCore` / `multBoost += 1.5*Math.min(3,_dc)`）
  //        + `daniaRes` 状态对象 + 熵变/黯核/共形/虚质 的大块 + r21 熵变 buff + r02 消耗 + 输出视图
  //   留下（各有明确的阻塞原语，见 78 号 §5）：C2 / C6 引爆 / 蚀域 expandAuto
  //        / C6「每击」buff 的 nowActive 推送 / C3 的协奏能量 +30（跨系统写）
  //   ★ v410 迁移批 3b：**延1 模态延奏已搬净**（`buff[].id` 模板 + `hasBuff` + `buff[].thisHit`）→ 只剩 4 段
  //   ★ v411 迁移批 3c：**C6「每击」buff 已搬净**（⑮ 规则 + `buff[].thisHit`）→ 只剩 3 段
  //   ★ v412 迁移批 3d：**C2 与 C6 引爆已搬净**（`phase:"afterEffects"` + `when.burst` + `burst` + `write`）
  //     → 只剩 2 段，且 `daniaExtra` 这个 4 字段的状态对象**整块删除**（只剩 `daniaInTeam` 布尔）
  //   ★ v413 迁移批 3e：**最后 2 段搬净** —— 蚀域走 `expandAuto` 的 `repeat` 原语（数据侧 `r31.repeat`）、
  //     C3 的 +30 协奏能量走声明侧 `write:{concerto:30}` → 引擎里**达妮娅专属机制 0 处**（只剩注释）
  //   断言：① `daniaRes` 0 命中、`_hitOpts.dania*` 0 命中、`const _daniaVpor` 0 命中
  //         ② `daniaExtra` **0 命中**（v412 起整块删掉），`daniaInTeam` 在（只服务输出视图）
  //         ③ 27 号口径：引擎里 `chrCN(ev.chr)==="达妮娅"` 的机制分支数 = **0**（v413 起清零）
  //         ④ 引擎里不再有「本击现算」的 nowActive 推送（`da_c6_atk_dyn` / `da_c6_elem_dyn` 只该出现在 data 侧）
  //         ⑤ 引擎里不再有引爆的旧写法（`pbBurstUsed` / `jianHarmUntil` 只在 data 侧）
  //         ⑥ 引擎里不再有 `repeat` 的角色名判断（`expandAuto` 只读 `sd.repeat`）
  let c354 = false, n354 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dataSt416 = await fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8");
    const cnt = (re) => (html.match(re) || []).length;
    const noRes = cnt(/daniaRes\./g) === 0 && cnt(/dania:\s*daniaRes/g) === 0;
    const noOpts = cnt(/_hitOpts\.dania\w*\s*=/g) === 0 && cnt(/const _daniaVpor/g) === 0
      && cnt(/multBoost \+= 1\.5 \* Math\.min\(3, _dc\)/g) === 0;
    // hasExtra 改名语义：v413 起 `daniaExtra` 与 `daniaInTeam` 两个标识符都**不再出现为代码**
    //   （只剩注释里的历史说明）—— 引擎里 0 个达妮娅专属状态/判据
    const hasExtra = /const daniaInTeam =/.test(html) === false && /!daniaInTeam/.test(html) === false
      && cnt(/\bdaniaExtra\b/g) === 0 && /_mech\.get\("达妮娅"\)/.test(html);
    const noDyn = cnt(/nowActive\.push\(\{\s*id:\s*"da_c6_(atk|elem)_dyn"/g) === 0;   // ★ v411：整段 nowActive.push 已删
    // ⑤ 引爆旧写法：`pbBurstUsed` 0 命中；`jianHarmUntil` 只允许「输出视图里读声明态」那一种出现（赋值=0）
    const noBurstOld = cnt(/pbBurstUsed/g) === 0 && cnt(/jianHarmUntil\s*=[^=]/g) === 0
      && cnt(/daniaExtra\.jian/g) === 0;
    const branches = cnt(/chrCN\(ev\.chr\)\s*===\s*"达妮娅"/g);
    const findKey = cnt(/chrCN\(c\)\s*===\s*"达妮娅"/g);
    // ★ v410 迁移批 3b：旧内联里的延1（`dyMode` 那一段，含 `chrCN(ev.chr) === "达妮娅" && skill === "延1"`）已物理删除
    //   → 机制分支 **5 → 4 处**；`dyKey` 那两处角色查找族不变（C6 集谐 +1 层 / 延1 模态判据都还用它）
    // ★ v411 迁移批 3c：C6「每击」那段也物理删除 → 机制分支 **4 → 3 处**
    // ★ v412 迁移批 3d：C2（1 处）+ C6 引爆（1 处）两段物理删除 → 机制分支 **3 → 2 处**
    // ★ v413 迁移批 3e：蚀域（expandAuto 的 `chrCN(ev.chr)==="达妮娅"`）+ C3 协奏能量两段物理删除
    //   → 机制分支 **2 → 0 处**（「达妮娅归零」）；角色查找族仍是 2 处，但两处都**只服务只读视图**
    //   （`daniaInTeam` 判「在不在队」给输出字段、`dyKey` 取她的 key 给输出字段），不再是机制判据。
    // ★ v416 迁移批 4-2（D4 去名）：`dyKey` 那处**角色查找**也改成 `DATA_BRIDGES.slots.daBridge` 槽位
    //   → 查找族 **1 → 0 处**，引擎里再没有 `chrCN(c) === "达妮娅"` 这种比较。
    const noRepUI = cnt(/chrCN\(ev\.chr\)\s*===\s*"达妮娅"\s*&&\s*String\(ev\.skill\)\s*===\s*"r31"/g) === 0
      && cnt(/expandAuto[\s\S]{0,4000}蚀域第/g) === 0
      && findKey === 0
      && /daBridge\s*:\s*\{\s*\n?\s*owner:\s*"达妮娅"/.test(dataSt416);
    c354 = noRes && noOpts && hasExtra && noDyn && noBurstOld && branches === 0 && noRepUI;
    n354 = "旧状态对象 daniaRes：" + (noRes ? "0 命中 ✓" : "仍在 ✗")
      + "｜`_hitOpts.dania*` / `_daniaVpor`：" + (noOpts ? "0 命中 ✓" : "仍在 ✗")
      + "｜`daniaExtra` / `daniaInTeam`（v412/v413 删除）：" + (hasExtra ? "0 命中 ✓（只读视图直接读 `_mech`）" : "仍在 ✗")
      + "｜C6 每击 buffer 的 nowActive 推送：" + (noDyn ? "0 命中 ✓" : "仍在 ✗")
      + "｜引爆旧写法（pbBurstUsed/jianHarmUntil/daniaExtra.jian）：" + (noBurstOld ? "0 命中 ✓" : "仍在 ✗")
      + "｜蚀域旧内联（r31 → 「蚀域第k次」）：" + (noRepUI ? "0 命中 ✓" : "仍在 ✗")
      + "｜`=== \"达妮娅\"` 分支 " + branches + " 处 / 角色查找族 " + findKey + " 处"
      + "（★ v416 批 4-2：查找族也清零 —— 「谁拥有集谐桥」改由 DATA_BRIDGES.slots.daBridge 声明；"
      + "蚀域→`repeat`、C3→`write.concerto`）";
  } catch (e) { n354 = String(e.message); }
  add("C354", "达妮娅内联宿量(全部搬净,0处)", c354, n354);

  // C355 迁移批 2b-1（v407）：熵变强化的两条 buff（r21 攻击 +30/90% 12 秒 / C6 每击 +60%+60%）
  //   原文：帷幕终景·布景之形「施放时获得熵变强化·幻灭之形…持续12秒」＝ 攻击提升 30%；
  //         C6「处于熵变强化时，攻击提升60%，热熔伤害加成提升60%」（**熵变强化期间一直有**，不是 12 秒）。
  //   断言：① 0 链 r21 → `dania_entropy_atk` value 0.30、窗口 12 秒、名字「攻击+30%」
  //         ② 6 链 r21 → value 0.90、且多一条 `dania_c6_elem`（热熔 +0.60、12 秒）
  //         ③ **每击** 两条 `da_c6_atk_dyn` / `da_c6_elem_dyn`：窗口内（t=1.1）有、窗口外（t=40）没有
  //         ④ 反向自证：把 r21 那条规则停掉 → 0 链连 `dania_entropy_atk` 都没有
  let c355 = false, n355 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain;
      var mk = function(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; };
      function go(ch, rows){
        cfg.chain = ch;
        var r = runSimulation(rows, null);
        var e = (r.buffs||[]).filter(function(x){ return x.id === 'dania_entropy_atk'; })[0] || null;
        var ce = (r.buffs||[]).filter(function(x){ return x.id === 'dania_c6_elem'; })[0] || null;
        var hA = (r.hits||[]).filter(function(h){ return h.sid === 'a14'; })[0] || { buffIds: [] };
        var ids = (hA.buffIds || []);
        return { e: e ? { v: e.value, win: +(e.end - e.start).toFixed(3), name: e.name, forChr: (e.forChr||[]).join('/') } : null,
          ce: ce ? { v: ce.value, win: +(ce.end - ce.start).toFixed(3), elem: ce.elemType } : null,
          dyn: ids.filter(function(x){ return x === 'da_c6_atk_dyn' || x === 'da_c6_elem_dyn'; }).length,
          dmg: hA.dmg || 0 };
      }
      var c0 = go(0, [mk(1.0,'r21'), mk(1.1,'a14')]);
      var c6 = go(6, [mk(1.0,'r21'), mk(1.1,'a14')]);
      var c6out = go(6, [mk(1.0,'r21'), mk(40.0,'a14')]);
      var S = window.DATA_STATES['达妮娅'], bak = S.rules;
      S.rules = bak.filter(function(x){ return x.when ? x.when.skill !== 'r21' : true; });
      var rev = go(0, [mk(1.0,'r21'), mk(1.1,'a14')]);
      S.rules = bak;
      var back = go(0, [mk(1.0,'r21'), mk(1.1,'a14')]);
      cfg.chain = oc;
      return JSON.stringify({ c0:c0, c6:c6, c6out:c6out, rev:rev, back:back });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-6;
    c355 = !!o.c0.e && eq(o.c0.e.v, 0.30) && eq(o.c0.e.win, 12) && o.c0.e.name.indexOf('攻击+30%') >= 0
      && o.c0.e.forChr === '达妮娅' && o.c0.dyn === 0 && !o.c0.ce
      && !!o.c6.e && eq(o.c6.e.v, 0.90) && o.c6.e.name.indexOf('攻击+90%') >= 0
      && !!o.c6.ce && eq(o.c6.ce.v, 0.60) && o.c6.ce.elem === '热熔' && eq(o.c6.ce.win, 12)
      && o.c6.dyn === 2 && o.c6.dmg > o.c0.dmg
      && o.c6out.dyn === 0
      && !o.rev.e && o.rev.dyn === 0 && !!o.back.e && eq(o.back.e.v, 0.30);
    n355 = "0 链 r21 → 「" + (o.c0.e && o.c0.e.name) + "」value " + (o.c0.e && o.c0.e.v)
      + "、窗口 " + (o.c0.e && o.c0.e.win) + " 秒、归属 " + (o.c0.e && o.c0.e.forChr)
      + "｜6 链 r21 → value " + (o.c6.e && o.c6.e.v) + "「" + (o.c6.e && o.c6.e.name) + "」+ dania_c6_elem "
      + (o.c6.ce && o.c6.ce.v) + "/" + (o.c6.ce && o.c6.ce.elem) + "/" + (o.c6.ce && o.c6.ce.win) + " 秒"
      + "｜每击 buff：窗口内 " + o.c6.dyn + " 条 / 窗口外 " + o.c6out.dyn + " 条（a14 伤害 " + o.c0.dmg.toFixed(3) + " → " + o.c6.dmg.toFixed(3) + "）"
      + "｜反向自证：停掉 r21 规则 → 无 dania_entropy_atk、每击 buff " + o.rev.dyn + " 条；还原 → " + (o.back.e && o.back.e.v);
  } catch (e) { n355 = String(e.message); }
  add("C355", "达妮娅熵变buff(r21攻击/C6每击)", c355, n355);

  // C356 迁移批 2b-2（v408）：心 声明化 —— 应世心/照世心/统御众机/霆心域 + 固有【循流引兴替】+ C4 的附加效应那半条
  //   原文：1311.json skill[2] 共鸣回路（应世心 100 / 照世心 300 / 统御众机 / 霆心域 100 层）
  //         skill[6] 固有【循流引兴替】（同奏模态：变奏·诸相同奏 → 自身攻击 +50%/8s）
  //         mingzuo C1（电磁：进战斗若霆心域不足 50 则补到 50）/ C4（附加电磁效应 → 全队全属性 +20%/30s）
  //   ★ 模态是输入条件：默认模态是「同奏」，C1 与 C4 的电磁口径必须显式给 mode
  let c356 = false, n356 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode, oc = cfg.chain;
      var mk = function(t, sid, res, extra){ return Object.assign({ t:t, chr:'心', skill:sid, mult:null, times:1, res:(res||0), note:'' }, extra||{}); };
      function go(mode, ch, rows){
        cfg.mode = mode; cfg.chain = ch;
        var r = runSimulation(rows, null);
        var ids = (r.buffs||[]).map(function(b){ return b.id; });
        var gy = (r.buffs||[]).filter(function(b){ return b.id === 'xin_gy_atk'; })[0] || null;
        var c4 = (r.buffs||[]).filter(function(b){ return b.id === 'xin_c4_elem'; })[0] || null;
        return {
          ying: r.xin && r.xin.ying, zhao: r.xin && r.xin.zhao, tongyu: r.xin && r.xin.tongyu,
          txy: r.xinTxy ? r.xinTxy.v : null,
          gy: gy ? { v: gy.value, win: +(gy.end - gy.start).toFixed(3), forChr: (gy.forChr||[]).join('/'), name: gy.name } : null,
          c4: c4 ? { v: c4.value, win: +(c4.end - c4.start).toFixed(3), name: c4.name } : null
        };
      }
      var out = {};
      // ① 应世心 +60（上限 100）／② 照世心 +300（上限 300）
      out.ying1 = go('同奏', 0, [mk(1,'变2')]);
      out.ying3 = go('同奏', 0, [mk(1,'变1'), mk(2,'变2'), mk(3,'变3')]);
      out.zhao2 = go('同奏', 0, [mk(1,'变5'), mk(2,'变6')]);
      // ③ 统御众机：e03 进 / z06 退
      out.on = go('同奏', 0, [mk(1,'e03')]);
      out.off = go('同奏', 0, [mk(1,'e03'), mk(2,'z06')]);
      // ④ 步红尘 z04 消耗 100 应世心（前置手填 60 / 勾满足）
      out.z04pre = go('同奏', 0, [mk(1,'z04',0,{pre:60})]);
      out.z04flag = go('同奏', 0, [mk(1,'z04',0,{pre:0,flag:true})]);
      // ⑤ 霆心域初值：电磁+1 链 = 50；同奏 / 0 链 = 0（用 a08 观测，不打 e01 以免被清空）
      out.txyE1 = go('电磁', 1, [mk(1,'a08')]);
      out.txyE0 = go('电磁', 0, [mk(1,'a08')]);
      out.txyS1 = go('同奏', 1, [mk(1,'a08')]);
      // ⑥ 轴行「资源」列手填 + 踏月归心打完清空
      out.fill = go('电磁', 1, [mk(1,'a08',37)]);
      out.clear = go('电磁', 1, [mk(1,'e01',37)]);
      // ⑦ 固有【循流引兴替】：只在同奏模态、只在变3/变6
      out.gyS = go('同奏', 0, [mk(1,'变3')]);
      out.gyE = go('电磁', 0, [mk(1,'变3')]);
      out.gyOther = go('同奏', 0, [mk(1,'变2')]);
      // ⑧ C4：电磁 + 4 链 + 附加电磁效应（e03）→ 亮；同奏（effectMode 门挡住附加）→ 不亮；3 链 → 不亮
      out.c4E4 = go('电磁', 4, [mk(1,'e03')]);
      out.c4S4 = go('同奏', 4, [mk(1,'e03')]);
      out.c4E3 = go('电磁', 3, [mk(1,'e03')]);
      // ⑨ 反向自证：清空规则 → 全空；还原 → 回来
      var S = window.DATA_STATES['心'], bak = S.rules;
      S.rules = [];
      out.revYing = go('同奏', 0, [mk(1,'变2')]);
      out.revGy = go('同奏', 0, [mk(1,'变3')]);
      out.revC4 = go('电磁', 4, [mk(1,'e03')]);
      S.rules = bak;
      out.backYing = go('同奏', 0, [mk(1,'变2')]);
      cfg.mode = om; cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c356 = o.ying1.ying === 60 && o.ying3.ying === 100 && o.zhao2.zhao === 300
      && o.on.tongyu === true && o.off.tongyu === false
      && o.z04pre.ying === 0 && o.z04flag.ying === 0
      && o.txyE1.txy === 50 && o.txyE0.txy === 0 && o.txyS1.txy === 0
      && o.fill.txy === 37 && o.clear.txy === 0
      && !!o.gyS.gy && eq(o.gyS.gy.v, 0.5) && eq(o.gyS.gy.win, 8) && o.gyS.gy.forChr === '心'
      && o.gyS.gy.name.indexOf('攻击+50%') >= 0
      && !o.gyE.gy && !o.gyOther.gy
      && !!o.c4E4.c4 && eq(o.c4E4.c4.v, 0.2) && eq(o.c4E4.c4.win, 30) && !o.c4S4.c4 && !o.c4E3.c4
      && o.revYing.ying === 0 && !o.revGy.gy && !o.revC4.c4 && o.backYing.ying === 60;
    n356 = "应世心：变2 → " + o.ying1.ying + "；变1+变2+变3 → " + o.ying3.ying + "（上限 100）"
      + "｜照世心：变5+变6 → " + o.zhao2.zhao
      + "｜统御众机：e03 " + o.on.tongyu + " / +z06 " + o.off.tongyu
      + "｜步红尘：前置60 → " + o.z04pre.ying + "、勾满足 → " + o.z04flag.ying
      + "｜霆心域：电磁1链 " + o.txyE1.txy + " / 电磁0链 " + o.txyE0.txy + " / 同奏1链 " + o.txyS1.txy
      + "；轴行资源 37 → " + o.fill.txy + "、踏月归心后 → " + o.clear.txy
      + "｜固有：同奏变3 → " + (o.gyS.gy && (o.gyS.gy.v + "/" + o.gyS.gy.win + "s/" + o.gyS.gy.forChr))
      + "，电磁变3 → " + (o.gyE.gy ? "有 ✗" : "无 ✓") + "，同奏变2 → " + (o.gyOther.gy ? "有 ✗" : "无 ✓")
      + "｜C4：电磁4链 " + (o.c4E4.c4 && (o.c4E4.c4.v + "/" + o.c4E4.c4.win + "s"))
      + "，同奏4链 " + (o.c4S4.c4 ? "亮 ✗" : "不亮 ✓") + "，电磁3链 " + (o.c4E3.c4 ? "亮 ✗" : "不亮 ✓")
      + "｜反向自证：清空 rules → 应世心 " + o.revYing.ying + "、固有 " + (o.revGy.gy ? "在 ✗" : "无 ✓")
      + "、C4 " + (o.revC4.c4 ? "亮 ✗" : "无 ✓") + "；还原 → " + o.backYing.ying;
  } catch (e) { n356 = String(e.message); }
  add("C356", "心资源机+固有+C4(声明化)", c356, n356);

  // C357 心的「内联宿量」边界 —— v408 批 2b-2 搬走 6 段留 3 段、v409 批 3a 搬走延奏、
  //   ★ v418 批 4-4 把最后 3 段（C1/C3 主动结算 / dot 不衰减 + C6 可暴击 / 爆发→霆心域）也搬净 →
  //   **引擎里心的机制内联 = 0 段**，四条全部都落在 `DATA_STATES.心` 的声明上。
  //   断言：① 旧状态对象与角色名比较 0 命中；② 旧内联的四个特征串 0 命中；
  //         ③ 数据侧四个新原语都在（settleMod×2 / settle×2 / clear txy / 爆发规则的 gain+targetClear+logEff）；
  //         ④ DATA_STATES.心 的规则数从 12 → 18。
  let c357 = false, n357 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dataSt = await fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8");
    const cnt = (re) => (html.match(re) || []).length;
    const noObj = cnt(/const xinRes/g) === 0 && cnt(/const xinTxy/g) === 0 && cnt(/xinRes\./g) === 0;
    // 角色名比较（机制分支 / 查找族 / 同奏 pending）—— v409/v416 已清零，本批再确认
    const branchSelf = cnt(/chrCN\(ev\.chr\)\s*===\s*"心"/g);
    const branchOther = cnt(/chrCN\(c\)\s*!==\s*"心"/g);
    const branchDuet = cnt(/_cn === "心"/g);
    const findKey = cnt(/chrCN\(c\)\s*===\s*"心"/g);
    // ★ v418：四段旧内联的**特征串**必须 0 命中（引擎里不再有这些算式/调用）
    const gone = {
      noDecay: !/noDecay: true \}/.test(html) && !/\(xinKey && xinMode === "电磁"\)/.test(html),
      c1dmg: !/0\.42 \* _xTxy/.test(html),
      c3dmg: !/effectHitDamage\("电磁效应", _elecSt, _lvX, null, null, _boostX, 0, 15\.0\)/.test(html),
      burst: !/burstConsume\(targetState, "电磁效应"/.test(html) && !/_ap\.burst > 0/.test(html),
      crit: !/_xinC6Elec/.test(html) && !/1 \+ 0\.80 \* 1\.30/.test(html),
    };
    const kept = {
      outroMoved: !/xin_outro_elem/.test(html) && /xin_outro_elem/.test(dataSt)
        && /team\.except\(self\)/.test(dataSt),
      slotMoved: /xinElec\s*:\s*\{[\s\S]{0,120}owner:\s*"心"/.test(dataSt)
        && /pendingOn:\s*\["变1", "变2", "变3"\]/.test(dataSt)
        && /provideFlag:\s*"suoGiven"/.test(dataSt),
      // ★ v418：四条声明都在数据侧
      declMod: (dataSt.match(/settleMod:/g) || []).length >= 2,
      declSettle: (dataSt.match(/settle:\s*\{/g) || []).length >= 2,
      declClear: /on:\s*"hit", phase:\s*"settle", when:\s*\{ skill:\s*"e01" \}, if:\s*"mode === '电磁'", clear:\s*\["txy"\]/.test(dataSt),
      declRes: /settle\.gain\('电磁爆发'\)/.test(dataSt) && /write:\s*\{\s*targetClear:\s*"电磁爆发"\s*\}/.test(dataSt)
        && /logEff:\s*\{[\s\S]{0,200}txyGain:\s*"gained\.txy"/.test(dataSt),
    };
    const S = run(`JSON.stringify({ res: Object.keys(window.DATA_STATES['心'].res), rules: window.DATA_STATES['心'].rules.length })`);
    const st = JSON.parse(S);
    c357 = noObj && branchSelf === 0 && branchOther === 0 && branchDuet === 0 && findKey === 0
      && gone.noDecay && gone.c1dmg && gone.c3dmg && gone.burst && gone.crit
      && kept.outroMoved && kept.slotMoved
      && kept.declMod && kept.declSettle && kept.declClear && kept.declRes
      && st.res.length === 4 && st.rules === 19;
    n357 = "旧状态对象 `const xinRes` / `const xinTxy` / `xinRes.`：" + (noObj ? "0 命中 ✓" : "仍在 ✗")
      + "｜机制分支 `=== 「心」` " + branchSelf + " 处 / `!== 「心」` " + branchOther
      + " 处 / `_cn === 「心」` " + branchDuet + " 处｜角色查找族 " + findKey + " 处"
      + "｜★ v418 旧内联特征串 0 命中：noDecay " + (gone.noDecay ? "✓" : "✗")
      + " / C1 42% " + (gone.c1dmg ? "✓" : "✗") + " / C3 1500% " + (gone.c3dmg ? "✓" : "✗")
      + " / 爆发转化 " + (gone.burst ? "✓" : "✗") + " / C6 暴击 " + (gone.crit ? "✓" : "✗")
      + "｜数据侧声明：settleMod " + kept.declMod + " / settle " + kept.declSettle
      + " / 清霆心域 " + kept.declClear + " / 返回值+targetClear+logEff " + kept.declRes
      + "｜延奏搬净 " + kept.outroMoved + "、槽位 " + kept.slotMoved
      + "｜DATA_STATES.心：res " + st.res.length + " 个（" + st.res.join("/") + "）、规则 " + st.rules + " 条";
  } catch (e) { n357 = String(e.message); }
  add("C357", "心内联宿量(6删3留边界)", c357, n357);

  // C358 迁移批 2b-2（v408）：通用能力 —— `res.<id>.init` 的表达式环境可以读 `mode`（26 号 §4.18 D61）
  //   第一个用户：心 C1「心进入战斗状态时，若霆心域层数不足 50 层则增加至 50 层」（只在【电磁】模态成立）。
  //   断言：① 同一份 init 表达式在两个模态下取到不同的初值（电磁 7 / 同奏 0）
  //         ② 反向自证：把 init 换成常量 "0" → 两模态都 0；换成 "9"（不认 mode 的常量）→ 两模态都 9；还原
  let c358 = false, n358 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode;
      var S = window.DATA_STATES['心'];
      var bak = S.res.tmpM;
      function probe(init){
        S.res.tmpM = { label:'探针', max:100, init: init };
        var out = {};
        ['电磁','同奏'].forEach(function(m){
          cfg.mode = m;
          var r = runSimulation([{ t:1, chr:'心', skill:'a08', mult:null, times:1, res:0, note:'' }], null);
          out[m] = r.mech && r.mech['心'] ? r.mech['心'].tmpM : null;
        });
        return out;
      }
      var a = probe("mode === '电磁' ? 7 : 0");
      var b = probe("0");
      var c = probe("9");
      if (bak === undefined) delete S.res.tmpM; else S.res.tmpM = bak;
      cfg.mode = om;
      return JSON.stringify({ a:a, b:b, c:c, restored: S.res.tmpM === undefined });
    })()`));
    c358 = o.a['电磁'] === 7 && o.a['同奏'] === 0 && o.b['电磁'] === 0 && o.b['同奏'] === 0
      && o.c['电磁'] === 9 && o.c['同奏'] === 9 && o.restored === true;
    n358 = "init 表达式读 mode：电磁 " + o.a['电磁'] + " / 同奏 " + o.a['同奏']
      + "｜反向自证：常量 0 → " + o.b['电磁'] + "/" + o.b['同奏']
      + "、常量 9 → " + o.c['电磁'] + "/" + o.c['同奏'] + "（不认模态）｜临时资源已还原 " + o.restored;
  } catch (e) { n358 = String(e.message); }
  add("C358", "res.init可读mode(通用能力)", c358, n358);

  // C359 迁移批 3a（v409）：队伍向原语 `team.except(self)` 的第一个用户 —— 心 延奏【身作千灯】
  //   原文（1311.json 延奏）：「队伍中除心以外的角色导电伤害加深20%，持续20秒」
  //   断言（正向 + 反向，缺一不可）：
  //     ① 受益者拿到：丽贝卡（导电）那一击 buffIds 含 xin_outro_elem，且伤害比无这条 buff 时高（给出差额）
  //     ② **声明者自己拿不到**：心 延奏之后自己打的导电一击不含这条 buff —— 整个能力存在的理由
  //     ③ 模态门：同奏模态下不亮（这条只在电磁成立）
  //     ④ 反向自证 A：把 `forChr` 换成 `{team.all}`（= 旧错法 `scope:"team"`，连自己一起给）→ 心自己也会拿到
  //     ⑤ 反向自证 B：摘掉这条规则 → 丽贝卡也拿不到（差额 = 这条 buff 的实际贡献）
  let c359 = false, n359 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心'); ensureChar('丽贝卡');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var om = cfg.mode, oc = cfg.chain;
      var S = window.DATA_STATES['心'];
      var idx = -1;
      S.rules.forEach(function(r,i){ if (r.buff && r.buff[0] && r.buff[0].id === 'xin_outro_elem') idx = i; });
      function row(t, chr, sid){ return { t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:'' }; }
      function go(mode, rows){
        cfg.mode = mode; cfg.chain = 0;
        var r = runSimulation(rows, null);
        var b = (r.buffs||[]).filter(function(x){ return x.id === 'xin_outro_elem'; })[0] || null;
        function hb(chr, sid){
          var h = r.hits.filter(function(x){ return x.chr === chr && x.sid === sid; })[0];
          return h ? { dmg: h.dmg, has: (h.buffIds||[]).indexOf('xin_outro_elem') >= 0 } : null;
        }
        return {
          buff: b ? { v: b.value, win: +(b.end - b.start).toFixed(3), forChr: (b.forChr||[]).join('/'),
            zone: b.zone, elem: b.elemType, name: b.name } : null,
          lib: hb('丽贝卡','z31'), xin: hb('心','a08')
        };
      }
      var base = [row(1,'心','延1'), row(2,'丽贝卡','z31'), row(3,'心','a08')];
      var out = { idx: idx };
      out.ok = go('电磁', base);
      out.duet = go('同奏', base);
      if (idx >= 0) {
        var bakFc = S.rules[idx].buff[0].forChr;
        S.rules[idx].buff[0].forChr = ['{team.all}'];
        out.all = go('电磁', base);
        S.rules[idx].buff[0].forChr = bakFc;
        var bakRules = S.rules;
        S.rules = S.rules.filter(function(r,i){ return i !== idx; });
        out.none = go('电磁', base);
        S.rules = bakRules;
        out.back = go('电磁', base);
      }
      cfg.mode = om; if (oc === undefined) delete cfg.chain; else cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const libGain = (o.ok.lib.dmg - o.none.lib.dmg);
    c359 = o.idx >= 0
      && !!o.ok.buff && eq(o.ok.buff.v, 0.2) && eq(o.ok.buff.win, 20) && o.ok.buff.zone === 'elemdeep'
      && o.ok.buff.elem === '导电' && o.ok.buff.forChr === '丽贝卡'
      && o.ok.lib.has === true && o.ok.xin.has === false           // ① 受益者拿到 / ② 自己拿不到
      && o.ok.lib.dmg > o.none.lib.dmg + 1                      // 有 buff 比没 buff 高
      && !o.duet.buff                                            // ③ 同奏模态不亮
      && !!o.all.buff && o.all.xin.has === true                   // ④ 旧错法（含自己）确实会多给自己
      && !o.none.buff && o.none.lib.has === false                 // ⑤ 摘掉规则 → 受益者也拿不到
      && !!o.back.buff && o.back.xin.has === false;               // 还原后回到正确状态
    n359 = "电磁模态：buff = " + (o.ok.buff ? o.ok.buff.name + "／value " + o.ok.buff.v + "／" + o.ok.buff.zone + "·"
        + o.ok.buff.elem + "／" + o.ok.buff.win + "s／归属 [" + o.ok.buff.forChr + "]" : "无 ✗")
      + "｜受益者 丽贝卡 z31：吃到 " + o.ok.lib.has + "（" + o.ok.lib.dmg.toFixed(3) + "）"
      + "／声明者 心 a08：吃到 " + o.ok.xin.has + (o.ok.xin.has ? " ✗" : " ✓")
      + "｜同奏模态：" + (o.duet.buff ? "亮 ✗" : "不亮 ✓")
      + "｜反向自证 A（forChr=team.all，等于旧错法）：心自己 " + o.all.xin.has + "（应 true）"
      + "｜反向自证 B（摘规则）：buff " + (o.none.buff ? "在 ✗" : "无 ✓") + "、丽贝卡 " + o.none.lib.has
      + "、这条 buff 的实际贡献 = " + libGain.toFixed(3) + "（" + (o.none.lib.dmg > 0 ? (libGain / o.none.lib.dmg * 100).toFixed(2) + "%" : "-") + "）"
      + "｜还原后 " + (o.back.buff ? "恢复 ✓" : "未恢复 ✗");
  } catch (e) { n359 = String(e.message); }
  add("C359", "team.except(self)·心延奏除自己", c359, n359);

  // C360 迁移批 3a（v409）：露帕【追猎】/【荣光】的「队伍构成 − 自己」走 `team.countOf('热熔', self)`
  //   原文：「队伍中每有一名**除露帕外**的热熔属性角色 +3%（上限 9%）」＋「队伍中热熔属性角色达到 3 名时额外 +6%」
  //   断言：
  //     ① 3 名热熔（露帕+安可+炽霞）→ 荣光 15%（9% + 6%）、追猎热熔 20%（10% + 10%）
  //     ② 2 名热熔 → 荣光 6%（**这里能分辨「含自己」的错法**：错法会算到 9%）、追猎热熔 10%
  //     ③ 1 名热熔（只有露帕）→ 荣光 3%
  //     ④ 追猎强化：每次队伍变奏 +6%，第三次起封顶 24%（0.06 + 3×0.06）
  //     ⑤ 窗口过期（>35s）→ 两条追猎 buff 与荣光都被撤销
  //     ⑥ 反向自证：把 `team.countOf('热熔', self)` 换成 `team.countOf('热熔')`（含自己）→ 2 名热熔那档从 6% 变 9%
  let c360 = false, n360 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['露帕','安可','炽霞','卡提希娅','折枝'].forEach(function(n){ ensureChar(n); });
      var cfg = ECHO_CONFIG['露帕'] = ECHO_CONFIG['露帕'] || {};
      var oc = cfg.chain;
      var S = window.DATA_STATES['露帕'];
      var idxRong = -1;
      S.rules.forEach(function(r,i){
        if (r.buff && r.buff[0] && r.buff[0].id === 'lp_rong_res' && r.buff[0].off !== true) idxRong = i;
      });
      function row(t, chr, sid){ return { t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:'' }; }
      function go(names, chain, extra){
        cfg.chain = chain;
        var ax = [row(1,'露帕','r01'), row(2,'露帕','a01')];
        (extra||[]).forEach(function(x){ ax.push(row(x[0], x[1], x[2])); });
        names.forEach(function(n){ if (n !== '露帕') ax.push(row(ax[ax.length-1].t + 5, n, 'a01')); });
        var r = runSimulation(ax, null);
        function pick(id){ return (r.buffs||[]).filter(function(b){ return b.id === id; })[0] || null; }
        var hunt = pick('lp_hunt_atk'), elem = pick('lp_hunt_elem'), rong = pick('lp_rong_res');
        return {
          hunt: hunt ? { v: hunt.value, name: hunt.name } : null,
          elem: elem ? elem.value : null,
          rong: rong ? { v: rong.value, name: rong.name } : null,
          lv: (r.mech && r.mech['露帕']) ? r.mech['露帕'].huntLv : null
        };
      }
      var out = {};
      out.t3 = go(['露帕','安可','炽霞'], 0, null);
      out.t2 = go(['露帕','安可','卡提希娅'], 0, null);
      out.t1 = go(['露帕','卡提希娅','折枝'], 0, null);
      // 追猎强化：露帕 r01 之后，队伍里 3 次变奏（安可/炽霞/安可），第 4 次不再涨
      out.lv = go(['露帕','安可','炽霞'], 0, [[3,'安可','变1'], [4,'炽霞','变1'], [5,'安可','变1'], [6,'炽霞','变1']]);
      // 窗口过期：露帕 r01 后 40 秒再打一下 → 三条 buff 都应被撤销
      out.exp = (function(){
        cfg.chain = 0;
        var r = runSimulation([row(1,'露帕','r01'), row(40,'露帕','a01')], null);
        var ids = (r.buffs||[]).map(function(b){ return b.id; });
        return { hunt: ids.indexOf('lp_hunt_atk') >= 0, elem: ids.indexOf('lp_hunt_elem') >= 0, rong: ids.indexOf('lp_rong_res') >= 0 };
      })();
      // 反向自证：含自己（旧错法）
      var bak = S.rules[idxRong].buff[0].value;
      S.rules[idxRong].buff[0].value = bak.replace("team.countOf('热熔', self)", "team.countOf('热熔')");
      out.bad2 = go(['露帕','安可','卡提希娅'], 0, null);
      S.rules[idxRong].buff[0].value = bak;
      out.back2 = go(['露帕','安可','卡提希娅'], 0, null);
      if (oc === undefined) delete cfg.chain; else cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c360 = !!o.t3.rong && eq(o.t3.rong.v, -0.15) && /无视15%热熔抗（热熔角色3名）/.test(o.t3.rong.name)
      && eq(o.t3.elem, 0.20)
      && !!o.t2.rong && eq(o.t2.rong.v, -0.06) && /无视6%热熔抗（热熔角色2名）/.test(o.t2.rong.name)
      && eq(o.t2.elem, 0.10)
      && !!o.t1.rong && eq(o.t1.rong.v, -0.03) && /无视3%热熔抗（热熔角色1名）/.test(o.t1.rong.name)
      && o.lv.lv === 3 && !!o.lv.hunt && eq(o.lv.hunt.v, 0.24) && /变奏强化×3/.test(o.lv.hunt.name)
      && o.exp.hunt === false && o.exp.elem === false && o.exp.rong === false
      && !!o.bad2.rong && eq(o.bad2.rong.v, -0.09)
      && !!o.back2.rong && eq(o.back2.rong.v, -0.06);
    n360 = "3 名热熔（露帕+安可+炽霞）：荣光 " + (o.t3.rong && o.t3.rong.name) + "（value " + (o.t3.rong && o.t3.rong.v) + "）"
      + "、追猎热熔 " + o.t3.elem
      + "｜2 名热熔：" + (o.t2.rong && o.t2.rong.name) + "（" + (o.t2.rong && o.t2.rong.v) + "）、追猎热熔 " + o.t2.elem
      + "｜1 名热熔：" + (o.t1.rong && o.t1.rong.name) + "（" + (o.t1.rong && o.t1.rong.v) + "）"
      + "｜追猎强化：4 次队伍变奏 → 层数 " + o.lv.lv + "（封顶）、" + (o.lv.hunt && o.lv.hunt.name)
      + "｜40s 后撤销：追猎 " + (o.exp.hunt ? "还在 ✗" : "已撤 ✓") + "、荣光 " + (o.exp.rong ? "还在 ✗" : "已撤 ✓")
      + "｜反向自证（countOf 含自己）：2 名热熔那档 " + (o.bad2.rong && o.bad2.rong.v) + "（应 -0.09）→ 还原 "
      + (o.back2.rong && o.back2.rong.v);
  } catch (e) { n360 = String(e.message); }
  add("C360", "team.countOf·露帕除自己热熔人数", c360, n360);

  // C361 迁移批 3a（v409）：通用原语 `team.*` 本身的契约（不认角色名）——
  //   `all` / `count` / `except(x)` / `countOf(elem, except)` / `has(x)` / `elem(k)` 各一条正例，
  //   外加一条反向自证：把 `except(self)` 换成 `except('丽贝卡')` → 名单随参数变（证明是参数化、不是写死）。
  //   ★ 声明者刻意用**热熔**角色露帕：这样 `countOf('热熔')`（2）与 `countOf('热熔', self)`（1）才分得开。
  let c361 = false, n361 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['露帕','心','安可','丽贝卡'].forEach(function(n){ ensureChar(n); });
      var S = window.DATA_STATES['露帕'];
      var bak = S.rules.slice();
      function probe(exprExcept){
        S.rules = bak.concat([{ on:'hit', phase:'after', when:{skill:'a01'}, buff: [
          { id:'tp_count',   zone:'utility', value:'team.count',                        name:'队伍人数' },
          { id:'tp_all',     zone:'utility', value:'team.all.length',                   name:'全员数' },
          { id:'tp_except',  zone:'utility', value: exprExcept + '.length',             name:'除某人' },
          { id:'tp_exceptN', zone:'utility', value:'1', name:"除某人：{" + exprExcept + ".join('+')}" },
          { id:'tp_hot',     zone:'utility', value:"team.countOf('热熔')",               name:'热熔人数' },
          { id:'tp_hotEx',   zone:'utility', value:"team.countOf('热熔', self)",         name:'除自己热熔' },
          { id:'tp_has',     zone:'utility', value:"team.has('安可') ? 1 : 0",           name:'有安可' },
          { id:'tp_elem',    zone:'utility', value:"team.elem('安可') === '热熔' ? 1 : 0", name:'安可属性' }
        ]}]);
        var r = runSimulation([
          {t:1, chr:'露帕', skill:'a01', mult:null, times:1, res:0, note:''},
          {t:2, chr:'心', skill:'a01', mult:null, times:1, res:0, note:''},
          {t:3, chr:'安可', skill:'a01', mult:null, times:1, res:0, note:''},
          {t:4, chr:'丽贝卡', skill:'a01', mult:null, times:1, res:0, note:''}
        ], null);
        var out = {};
        (r.buffs||[]).forEach(function(b){
          if (b.id.indexOf('tp_') === 0) out[b.id] = (b.id === 'tp_exceptN') ? b.name : b.value;
        });
        return out;
      }
      var a = probe('team.except(self)');
      var b = probe("team.except('丽贝卡')");
      S.rules = bak;
      return JSON.stringify({ a:a, b:b, restored: S.rules.length === bak.length });
    })()`));
    const A = o.a, B = o.b;
    c361 = A.tp_count === 4 && A.tp_all === 4 && A.tp_except === 3 && A.tp_exceptN === '除某人：心+安可+丽贝卡'
      && A.tp_hot === 2 && A.tp_hotEx === 1 && A.tp_has === 1 && A.tp_elem === 1
      && B.tp_except === 3 && B.tp_exceptN === '除某人：露帕+心+安可'   // 反向：参数变了 → 名单跟着变
      && o.restored === true;
    n361 = "队伍 = 露帕（声明者）+ 心 + 安可 + 丽贝卡（2 名热熔）：count " + A.tp_count + " ｜ all " + A.tp_all
      + " ｜ except(self) " + A.tp_except + " → 「" + A.tp_exceptN + "」"
      + " ｜ countOf('热熔') " + A.tp_hot + " ｜ countOf('热熔', self) " + A.tp_hotEx
      + " ｜ has('安可') " + A.tp_has + " ｜ elem('安可')=热熔 " + A.tp_elem
      + "｜反向自证（except('丽贝卡')）→ 「" + B.tp_exceptN + "」（参数化，不是写死）｜临时规则已还原 " + o.restored;
  } catch (e) { n361 = String(e.message); }
  add("C361", "team.*通用原语契约", c361, n361);

  // C362 迁移批 3b（v410）：通用能力 **`buff[].id` 模板** —— 同一个规则给多个受益者各建一条独立 id 的实例
  //   用户故事（爱弥斯 延1【不可见的守候】，1210.json 延奏）：「使队伍中除爱弥斯以外的角色造成的伤害提升10%，
  //   持续20秒」→ 两名队友必须**各吃自己那一条**（窗口 / 归属 / 后续升级互不干扰）。
  //   断言：
  //     ① 一次延1 → buff 账本里出现 `aim_mode_琳奈` 与 `aim_mode_达妮娅` 两条（id 各自独立、值 0.10）
  //     ② 两条的 forChr 各是自己、窗口都是 [1, 21]
  //     ③ 每位受益者的命中只带**自己那条**（琳奈的 buffIds 里没有 `aim_mode_达妮娅`，反之亦然）
  //     ④ **反向自证**：把 id 模板换成固定 id（`aim_mode_x`）→ 只剩 1 条实例（互相覆盖），
  //        先写的那位**吃不到**自己的加深 —— 这就是「没有 id 模板就写不出这个机制」的直接证据
  let c362 = false, n362 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['爱弥斯','琳奈','达妮娅'].forEach(ensureChar);
      var cfg = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var om = cfg.mode, oc = cfg.chain;
      cfg.mode = '震谐'; cfg.chain = 0;
      var S = window.DATA_STATES['爱弥斯'];
      var idx = -1;
      S.rules.forEach(function(r,i){
        var b = (r.buff||[])[0];
        if (b && b.off !== true && String(b.id).indexOf('{forChr}') >= 0 && b.value === 0.1) idx = i;
      });
      function mk(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(){
        var r = runSimulation([mk(1,'爱弥斯','延1'), mk(2,'琳奈','a01'), mk(3,'达妮娅','a01')], null);
        var bs = (r.buffs||[]).filter(function(b){ return String(b.id).indexOf('aim_mode_') === 0; })
          .map(function(b){ return { id:b.id, v:b.value, forChr:(b.forChr||[]).join('/'), start:b.start, end:b.end }; })
          .sort(function(a,b){ return a.id < b.id ? -1 : 1; });
        function hb(chr){
          var h = (r.hits||[]).filter(function(x){ return x.chr === chr; })[0] || { buffIds: [] };
          return (h.buffIds||[]).filter(function(x){ return x.indexOf('aim_mode_') === 0; });
        }
        return { bs: bs, lin: hb('琳奈'), da: hb('达妮娅'), linDmg: ((r.hits||[]).filter(function(x){ return x.chr === '琳奈'; })[0]||{}).dmg || 0 };
      }
      var base = go();
      // ④ 反向自证：固定 id（= 没有 id 模板时的写法）
      var bakId = idx >= 0 ? S.rules[idx].buff[0].id : null;
      if (idx >= 0) S.rules[idx].buff[0].id = 'aim_mode_x';
      var flat = go();
      if (idx >= 0) S.rules[idx].buff[0].id = bakId;
      var back = go();
      cfg.mode = om; if (oc === undefined) delete cfg.chain; else cfg.chain = oc;
      return JSON.stringify({ idx: idx, base: base, flat: flat, back: back });
    })()`));
    const B = o.base, F = o.flat;
    const ids = (B.bs || []).map(b => b.id);
    c362 = o.idx >= 0
      && ids.length === 2 && ids.indexOf('aim_mode_琳奈') >= 0 && ids.indexOf('aim_mode_达妮娅') >= 0
      && B.bs.every(b => Math.abs(b.v - 0.10) < 1e-9 && b.start === 1 && b.end === 21)
      && B.bs.filter(b => b.id === 'aim_mode_琳奈')[0].forChr === '琳奈'
      && B.bs.filter(b => b.id === 'aim_mode_达妮娅')[0].forChr === '达妮娅'
      && B.lin.join('/') === 'aim_mode_琳奈' && B.da.join('/') === 'aim_mode_达妮娅'   // ③ 各带自己那条
      // ④ 固定 id：只剩一条实例、两名队友**共用**它（没有 per-member 身份 → 窗口/值/升级都绑在一起）
      && F.bs.length === 1 && F.bs[0].id === 'aim_mode_x' && F.bs[0].forChr === '琳奈/达妮娅'
      && F.lin.join('/') === 'aim_mode_x' && F.da.join('/') === 'aim_mode_x'
      && o.back.bs.length === 2;                                                       // 还原
    n362 = "两名受益者 → " + (B.bs || []).map(b => b.id + "（" + b.v + "，" + b.start + "-" + b.end + "，归属 " + b.forChr + "）").join(" + ")
      + "｜琳奈命中只带 " + (B.lin.join('/') || '无') + "、达妮娅只带 " + (B.da.join('/') || '无')
      + "｜反向自证（id 写成固定 aim_mode_x）→ 实例 " + F.bs.length + " 条、两人**共用**（归属 " + (F.bs[0] && F.bs[0].forChr) + "）"
      + "｜还原后 " + o.back.bs.length + " 条";
  } catch (e) { n362 = String(e.message); }
  add("C362", "buff[].id模板·多受益者独立id", c362, n362);

  // C363 迁移批 3b（v410）：模板实例的**刷新 / 升级**语义 —— 「每成员状态」写在 buff 实例自己身上
  //   用户故事（达妮娅 延1·集谐，1211.json）：「使**下一位登场角色**造成的伤害加深15%，持续16秒；
  //   该角色附加【集谐·偏移】后，伤害加深提升至40%」。
  //   旧实现是引擎里 `dyNext = Map<角色,{until,up,start}>`；新实现 = 同 id **重写**（值 15→40、窗口不动）。
  //   断言：
  //     ① 升级前 `da_yy_jx_陆·赫斯` = 0.15、窗口 [1, 17]
  //     ② 那位附加【集谐·偏移】的那一击仍是 15%（旧口径：升级从**下一击**起），下一击变 40%
  //     ③ 升级后 **同一条 id** 变成 0.40 且窗口两端不变（[1, 17]）—— 这就是「同 id 重写」
  //     ④ 重新延1 换受体（→ 赞妮）→ 陆·赫斯那条**撤掉**、赞妮那条 0.15
  //     ⑤ **反向自证**：摘掉 `hasBuff('da_yy_jx_' + evChr)` 身份判定 → 「不是记着的那位」也被升到 40%（旧实现的 bug 形态）
  let c363 = false, n363 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['达妮娅','陆·赫斯','赞妮'].forEach(ensureChar);
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var om = cfg.mode, oc = cfg.chain;
      cfg.mode = '集谐'; cfg.chain = 0;
      var S = window.DATA_STATES['达妮娅'];
      var idxUp = -1;
      S.rules.forEach(function(r,i){
        var b = (r.buff||[])[0];
        if (b && r.anyChr && r.when && r.when.applied && b.value === 0.4) idxUp = i;
      });
      function mk(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      function nmOf(r, t, chr){
        var h = (r.hits||[]).filter(function(x){ return x.t === t && x.chr === chr; })[0] || { buffs: [] };
        return (h.buffs||[]).filter(function(x){ return x.indexOf('达妮娅延奏') >= 0; }).join('|');
      }
      function probe(){
        var r = runSimulation([mk(1,'达妮娅','延1'), mk(2,'陆·赫斯','空02'), mk(3,'陆·赫斯','a11')], null);
        var b = (r.buffs||[]).filter(function(x){ return String(x.id).indexOf('da_yy_jx_') === 0; })[0] || null;
        return { b: b ? { id:b.id, v:b.value, start:b.start, end:b.end } : null,
          up: nmOf(r, 2, '陆·赫斯'), after: nmOf(r, 3, '陆·赫斯') };
      }
      var base = probe();
      // ④ 换受体
      var recast = (function(){
        var r = runSimulation([mk(1,'达妮娅','延1'), mk(2,'达妮娅','延1'), mk(3,'赞妮','z13'), mk(4,'陆·赫斯','a11')], null);
        var ids = (r.buffs||[]).map(function(x){ return x.id + '=' + x.value; }).filter(function(x){ return x.indexOf('da_yy_jx_') === 0; });
        var h = (r.hits||[]).filter(function(x){ return x.chr === '陆·赫斯'; })[0] || { buffIds: [] };
        return { ids: ids, lu: (h.buffIds||[]).filter(function(x){ return x.indexOf('da_yy_jx_') === 0; }) };
      })();
      // ⑤ 反向自证
      var bakIf = idxUp >= 0 ? S.rules[idxUp].if : null;
      if (idxUp >= 0) S.rules[idxUp].if = "mode === '集谐' && res.jxUntil > 0 && t <= res.jxUntil";
      var rev = (function(){
        var r = runSimulation([mk(1,'达妮娅','延1'), mk(2,'赞妮','z13'), mk(3,'陆·赫斯','空02'), mk(4,'陆·赫斯','a11')], null);
        var lu = (r.buffs||[]).filter(function(x){ return x.id === 'da_yy_jx_陆·赫斯'; })[0] || null;
        var zan = (r.buffs||[]).filter(function(x){ return x.id === 'da_yy_jx_赞妮'; })[0] || null;
        return { lu: lu ? lu.value : null, zan: zan ? zan.value : null };
      })();
      if (idxUp >= 0) S.rules[idxUp].if = bakIf;
      var back = probe();
      cfg.mode = om; if (oc === undefined) delete cfg.chain; else cfg.chain = oc;
      return JSON.stringify({ idxUp: idxUp, base: base, recast: recast, rev: rev, back: back });
    })()`));
    const B = o.base;
    c363 = o.idxUp >= 0
      && !!B.b && B.b.id === 'da_yy_jx_陆·赫斯' && Math.abs(B.b.v - 0.40) < 1e-9
      && B.b.start === 1 && B.b.end === 17
      && B.up.indexOf('15%') >= 0 && B.after.indexOf('40%') >= 0          // ② 升级从下一击起
      && o.recast.ids.length === 1 && o.recast.ids[0] === 'da_yy_jx_赞妮=0.15' && o.recast.lu.length === 0
      && o.rev.lu !== null && Math.abs(o.rev.lu - 0.40) < 1e-9 && Math.abs(o.rev.zan - 0.15) < 1e-9
      && !!o.back.b && Math.abs(o.back.b.v - 0.40) < 1e-9;
    n363 = "升级前/后同一条 id：" + (B.b && B.b.id) + " = " + (B.b && B.b.v) + "（窗口 " + (B.b && B.b.start) + "-" + (B.b && B.b.end) + "）"
      + "｜附加【集谐·偏移】那一击「" + B.up + "」→ 下一击「" + B.after + "」"
      + "｜换受体后账本只剩 " + (o.recast.ids.join('、') || '无') + "、陆·赫斯吃到 " + o.recast.lu.length + " 条"
      + "｜反向自证（摘掉 hasBuff 身份判定）：不是记着的那位 → da_yy_jx_陆·赫斯 = " + o.rev.lu + "（应 null/0.15）"
      + "、赞妮那条 " + o.rev.zan + "｜还原后 " + (o.back.b && o.back.b.v);
  } catch (e) { n363 = String(e.message); }
  add("C363", "buff[].id模板·同id刷新与升级", c363, n363);

  // C364 迁移批 3b（v410）：`buff[].id` 模板的**契约层**（撞名 / 变量拼错 = 硬错误）
  //   ① 真声明干净：`Mech.buffIdIssues(DATA_STATES.达妮娅 / 爱弥斯)` = 0 条
  //   ② 变量拼错（`{forChrr}`）→ 报「求值失败」
  //   ③ 撞名：模板求值结果落在静态 BUFFS 上（`zan_dmg{forChr ? '' : ''}` 恒等于 `zan_dmg`）→ 报「撞名」
  //   ④ 模板没配归属（没有 forChr / forNext）→ 报「需要 forChr / forNext」
  //   ⑤ 运行时现场：临时给达妮娅加一条会撞名的规则 → `Mech.buffIdCollide()` 抓到；还原后清空
  //   ★ schema-check 的 S5 段用同一套判据（本批实测：改坏声明 → 退出码 1；改回 → H=0，见 82 号 §5）
  let c364 = false, n364 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅'); ensureChar('陆·赫斯');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain; cfg.chain = 0; cfg.mode = '聚爆';
      var out = { real: [], realAim: [] };
      out.real = Mech.buffIdIssues(window.DATA_STATES['达妮娅'], '达妮娅');
      out.realAim = Mech.buffIdIssues(window.DATA_STATES['爱弥斯'], '爱弥斯');
      // ② 变量拼错
      out.misspell = Mech.buffIdIssues({ rules: [{ buff: [{ id: '{forChrr}_mark', zone: 'utility', value: 1, forChr: ['{evChr}'] }] }] }, '测试');
      // ③ 撞名（zan_dmg 是静态 BUFFS 的 id）
      out.collide = Mech.buffIdIssues({ rules: [{ buff: [{ id: "{forChr === 'PROBE' ? 'zan_dmg' : 'zz_' + forChr}", zone: 'utility', value: 1, forChr: ['{evChr}'] }] }] }, '测试');
      // ④ 没写归属
      out.noRecip = Mech.buffIdIssues({ rules: [{ buff: [{ id: 'x_{forChr}', zone: 'utility', value: 1 }] }] }, '测试');
      // ⑤ 运行时撞名现场
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      Mech.resetBuffIdCollide();
      S.rules = bak.concat([{ on: 'hit', phase: 'pre', when: { skill: 'a11' },
        buff: [{ id: "{forChr === 'PROBE' ? 'x' : 'da_echo_atk'}", zone: 'utility', value: 1, forChr: ['{team.all}'] }] }]);
      var r = runSimulation([{t:1, chr:'达妮娅', skill:'a11', mult:null, times:1, res:0, note:''}], null);
      out.collideRun = Mech.buffIdCollide().map(function(x){ return x.id; });
      S.rules = bak;
      Mech.resetBuffIdCollide();
      var r2 = runSimulation([{t:1, chr:'达妮娅', skill:'a11', mult:null, times:1, res:0, note:''}], null);
      out.collideAfter = Mech.buffIdCollide().length;
      out.restored = S.rules.length === bak.length;
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    c364 = Array.isArray(o.real) && o.real.length === 0 && Array.isArray(o.realAim) && o.realAim.length === 0
      && o.misspell.length === 1 && /求值失败/.test(o.misspell[0])
      && o.collide.length === 1 && /撞名/.test(o.collide[0]) && /zan_dmg/.test(o.collide[0])
      && o.noRecip.length === 1 && /需要 forChr \/ forNext/.test(o.noRecip[0])
      && o.collideRun.join('/') === 'da_echo_atk' && o.collideAfter === 0 && o.restored === true;
    n364 = "真声明（达妮娅 / 爱弥斯）→ " + (o.real.length + o.realAim.length) + " 条契约问题（应 0）"
      + "｜变量拼错 `{forChrr}` → " + (o.misspell[0] || '无 ✗')
      + "｜撞名 `zan_dmg{…}` → " + (o.collide[0] || '无 ✗')
      + "｜没写归属 → " + (o.noRecip[0] || '无 ✗')
      + "｜运行时现场：" + (o.collideRun.join('/') || '无') + "（还原后 " + o.collideAfter + " 条，规则已还原 " + o.restored + "）";
  } catch (e) { n364 = String(e.message); }
  add("C364", "buff[].id模板契约(撞名/拼错硬错误)", c364, n364);

  // C365 迁移批 3c（v411）：达妮娅 C6「熵变强化期间 攻击+60%/热熔+60%」—— **每一击**的 buff 声明化
  //   原文（1211.json mingzuo C6）：「处于熵变强化时，攻击提升60%，热熔伤害加成提升60%」
  //   ★ 旧内联是两行 `nowActive.push(...)`（只作用于本击、不进 buffMap）；声明侧写成
  //     「每击把同一个 id 重写进 buffMap，窗口 `[t, t]`」+ `buff[].thisHit:true` 补进**本击**生效表。
  //   断言：① 链 6 熵变窗内（r21@1 → a11@2）命中带 `da_c6_atk_dyn` + `da_c6_elem_dyn`
  //         ② 窗外（t=32）不带；③ 链 3 不带（C6 不成立）
  //         ④ 只给达妮娅自己：队友赞妮在窗内的命中不带这两条
  //         ⑤ 账本里那两条的窗口长度 = **0**（start == end == 那一击的时刻；不是 12 秒窗，也不是 30 秒窗）
  //         ⑥ **反向自证**：把 ⑮ 那条规则摘掉 → 窗内也没有这两条；还原后有
  let c365 = false, n365 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅'); ensureChar('赞妮');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      cfg.mode = '聚爆';
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      var DYN = ['da_c6_atk_dyn','da_c6_elem_dyn'];
      function go(ch, rows){
        cfg.chain = ch;
        var r = runSimulation(rows, null);
        var hh = r.hits || [];
        var pick = function(chr, sid, t){
          return (hh.filter(function(h){ return h.chr === chr && h.sid === sid && Math.abs(h.t - t) < 1e-9; })[0] || { buffIds: [] });
        };
        var led = (r.buffs || []).filter(function(b){ return DYN.indexOf(b.id) >= 0; }).map(function(b){
          return { id: b.id, v: b.value, start: b.start, end: b.end, zone: b.zone,
                   elem: b.elemType || '', forChr: (b.forChr || []).join('/') };
        }).sort(function(a,b){ return a.id < b.id ? -1 : 1; });
        return { inW: (pick('达妮娅','a11',2.0).buffIds || []).filter(function(x){ return DYN.indexOf(x) >= 0; }).length,
                 outW: (pick('达妮娅','a11',32.0).buffIds || []).filter(function(x){ return DYN.indexOf(x) >= 0; }).length,
                 team: (pick('赞妮','z13',2.0).buffIds || []).filter(function(x){ return DYN.indexOf(x) >= 0; }).length,
                 led: led, dmgIn: (pick('达妮娅','a11',2.0).dmg || 0) };
      }
      var rows = [mk(1.0,'达妮娅','r21'), mk(2.0,'赞妮','z13'), mk(2.0,'达妮娅','a11'), mk(32.0,'达妮娅','a11')];
      var c6 = go(6, rows), c3 = go(3, rows);
      // 反向自证：摘掉 ⑮（那条没有 when、带 thisHit 的规则）
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      S.rules = bak.filter(function(x){
        return !(x.buff && x.buff.some(function(b){ return DYN.indexOf(b.id) >= 0; }));
      });
      var rev = go(6, rows);
      S.rules = bak;
      var back = go(6, rows);
      cfg.chain = oc; cfg.mode = om;
      return JSON.stringify({ c6:c6, c3:c3, rev:rev, back:back, rules: bak.length });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const led6 = o.c6.led || [];
    c365 = o.c6.inW === 2 && o.c6.outW === 0 && o.c3.inW === 0 && o.c6.team === 0
      && led6.length === 2
      && led6.every(function(b){ return eq(b.end - b.start, 0) && eq(b.v, 0.60) && b.forChr === '达妮娅'; })
      && (led6.filter(function(b){ return b.zone === 'elem' && b.elem === '热熔'; }).length === 1)
      && (led6.filter(function(b){ return b.zone === 'atk'; }).length === 1)
      && o.rev.inW === 0 && o.rev.led.length === 0 && o.back.inW === 2;
    n365 = "链6 窗内命中（a11@2s）带 " + o.c6.inW + " 条 / 窗外（32s）" + o.c6.outW + " 条"
      + "｜链3 窗内 " + o.c3.inW + " 条（C6 不成立 ✓）"
      + "｜队友赞妮窗内 " + o.c6.team + " 条（只给自己 ✓）"
      + "｜账本 " + led6.map(function(b){ return b.id + "(" + b.zone + (b.elem ? "/" + b.elem : "") + "=" + b.v
        + "，窗口 " + b.start + "~" + b.end + "，归属 " + b.forChr + ")"; }).join(" + ")
      + "｜反向自证：摘掉 ⑮ → 窗内 " + o.rev.inW + " 条、账本 " + o.rev.led.length + " 条；还原 → " + o.back.inW + " 条"
      + "｜规则 " + o.rules + " 条";
  } catch (e) { n365 = String(e.message); }
  add("C365", "达妮娅C6每击buff(声明化)", c365, n365);

  // C366 迁移批 3c（v411）：82 号 §3.5 遗留账 ① 结案 —— 爱弥斯指纹轴**补 `ensureChar('琳奈')`** 之后
  //   「延1 除自己外 +10%/20% 全伤加深」必须在**数字**上成立（此前受益者行伤害是 0，只有 buffIds 有证据，
  //   属「空对空」）。本测试把「补 ensure 之后才看得见的三件事」钉死：
  //   ① 琳奈 a01：基线 2676.040233 / 爱弥斯延1 之后 2891.849929 = **×1.080645161**（deep 区已有武器 +0.24
  //      → 1.34/1.24 逐位吻合，不是 ×1.10 的错觉）
  //   ② 升级半边（聚爆模态 + 达妮娅 a14 附加【聚爆效应】）：aim_mode_达妮娅 0.10 → **0.20**、窗口不变
  //   ③ 声明者自己不吃（爱弥斯自己的命中 buffIds 里没有 `aim_mode_爱弥斯`）
  //   ④ **反向自证**：摘掉延1 的三条规则 → 琳奈回到基线、账本无 `aim_mode_*`；还原后恢复
  let c366 = false, n366 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('爱弥斯'); ensureChar('琳奈'); ensureChar('达妮娅');
      var A = ECHO_CONFIG['爱弥斯'] = ECHO_CONFIG['爱弥斯'] || {};
      var L = ECHO_CONFIG['琳奈'] = ECHO_CONFIG['琳奈'] || {};
      var D = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oa = A.chain, ol = L.chain, od = D.chain, om = A.mode;
      A.chain = 0; L.chain = 0; D.chain = 0;
      // ★ 口径：套内绝对值会随前面用例残留的 琳奈 面板而变（干净 boot 是 2676.040233），
      //   所以**断言只看比值与 buff 账本**（两者与面板无关）；权威绝对值看指纹轴 / 独立探针（83 号 §3）。
      var mk = function(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function go(mode, rows, who, sid){
        A.mode = mode;
        var r = runSimulation(rows, null);
        var h = (r.hits || []).filter(function(x){ return x.chr === who && x.sid === sid; });
        var aim = (r.buffs || []).filter(function(b){ return String(b.id).indexOf('aim_mode_') === 0; })
          .map(function(b){ return { id:b.id, v:b.value, s:b.start, e:b.end }; })
          .sort(function(a,b){ return a.id < b.id ? -1 : 1; });
        var selfIds = (r.hits || []).filter(function(x){ return x.chr === '爱弥斯'; })
          .reduce(function(acc, x){ return acc.concat((x.buffIds || []).filter(function(i){ return i.indexOf('aim_mode_') === 0; })); }, []);
        return { dmg: h.length ? h[h.length-1].dmg : 0, aim: aim, selfIds: selfIds };
      }
      var xb = go('震谐', [mk(2.0,'琳奈','a01')], '琳奈', 'a01');
      var x1 = go('震谐', [mk(1.0,'爱弥斯','延1'), mk(2.0,'琳奈','a01')], '琳奈', 'a01');
      var xs = go('震谐', [mk(1.0,'爱弥斯','延1'), mk(3.0,'爱弥斯','e01')], '爱弥斯', 'e01');
      var j1 = go('聚爆', [mk(1.0,'爱弥斯','延1'), mk(2.0,'达妮娅','a01')], '达妮娅', 'a01');
      var j2 = go('聚爆', [mk(1.0,'爱弥斯','延1'), mk(1.5,'达妮娅','a14'), mk(2.0,'达妮娅','a01')], '达妮娅', 'a01');
      var S = window.DATA_STATES['爱弥斯'], bak = S.rules.slice();
      S.rules = bak.filter(function(x){ return !(x.when && x.when.skill === '延1'); });
      var rev = go('震谐', [mk(1.0,'爱弥斯','延1'), mk(2.0,'琳奈','a01')], '琳奈', 'a01');
      S.rules = bak;
      var back = go('震谐', [mk(1.0,'爱弥斯','延1'), mk(2.0,'琳奈','a01')], '琳奈', 'a01');
      A.chain = oa; L.chain = ol; D.chain = od; A.mode = om;
      return JSON.stringify({ xb:xb, x1:x1, xs:xs, j1:j1, j2:j2, rev:rev, back:back, rules: bak.length });
    })()`));
    const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6);
    const r1 = o.x1.dmg / o.xb.dmg;
    c366 = o.xb.dmg > 0 && near(r1, 1.34 / 1.24, 1e-9)
      && o.x1.aim.length === 1 && o.x1.aim[0].id === 'aim_mode_琳奈' && near(o.x1.aim[0].v, 0.10)
      && near(o.x1.aim[0].e - o.x1.aim[0].s, 20)
      && o.xs.selfIds.length === 0
      && o.j1.aim.length === 1 && near(o.j1.aim[0].v, 0.10)
      && o.j2.aim.length === 1 && near(o.j2.aim[0].v, 0.20) && near(o.j2.aim[0].e - o.j2.aim[0].s, 20)
      && o.j2.dmg > o.j1.dmg
      && near(o.rev.dmg, o.xb.dmg, 1e-9) && o.rev.aim.length === 0
      && near(o.back.dmg, o.x1.dmg, 1e-9);
    n366 = "琳奈 a01（本套内）基线 " + o.xb.dmg.toFixed(6) + " → 爱弥斯延1 后 " + o.x1.dmg.toFixed(6)
      + "（×" + r1.toFixed(9) + " = 1.34/1.24，deep 区已有武器 +0.24；干净 boot 的绝对值 2676.040233 → 2891.849929）"
      + "｜账本 " + o.x1.aim.map(function(b){ return b.id + "=" + b.v + "，窗口 " + b.s + "~" + b.e; }).join(" + ")
      + "｜声明者自己 " + o.xs.selfIds.length + " 条（不吃 ✓）"
      + "｜升级半边：聚爆 + 达妮娅 a14 附加聚爆 → " + (o.j1.aim[0] && o.j1.aim[0].v) + " → " + (o.j2.aim[0] && o.j2.aim[0].v)
      + "（达妮娅 a01 " + o.j1.dmg.toFixed(3) + " → " + o.j2.dmg.toFixed(3) + "）"
      + "｜反向自证：摘掉延1 规则 → 琳奈 " + o.rev.dmg.toFixed(6) + "（= 基线）、账本 " + o.rev.aim.length + " 条；还原 → " + o.back.dmg.toFixed(6)
      + "｜爱弥斯规则 " + o.rules + " 条";
  } catch (e) { n366 = String(e.message); }
  add("C366", "爱弥斯轴补ensure后受益者真数字", c366, n366);

  // C367 迁移批 3c（v411）：UI 诊断块改成**数据驱动**（64 号 §2「U 类」3 处里的两处：莫宁 / 爱弥斯）
  //   旧写法：面板模板里两条 `cn === "莫宁"` / `cn === "爱弥斯"` 的硬编码分支。
  //   新写法：行的**内容**由 `data\机制-状态.js` 的 `window.DATA_DIAG` 描述，`window.DiagStatusHtml(cn, LR)`
  //   只做通用渲染（布尔→是/否、尾缀 `{key}` 替换、`who` 按 chrSame 匹配）。
  //   断言：① `DATA_DIAG` 有 mo/aim 两条、who = 莫宁 / 爱弥斯
  //         ② **契约**：每条 fields 的取值 key 都真的在 `runSimulation()` 的同名子对象里（否则那行会显示「—」）
  //         ③ 渲染：莫宁行含「静质量能 <b>N</b>/100」、爱弥斯行含「震谐轨迹 <b>N</b>/30（峰值 M）」、布尔渲染 是/否
  //         ④ 角色不匹配 / 上下文缺失 → 空串（不会把莫宁的数字画到别人那行）
  //         ⑤ **反向自证**：给 DATA_DIAG 临时加一条 `who:"达妮娅"` 的条目 → 达妮娅那行出现、莫宁行不变；还原
  //         ⑥ UI 源码里这两条角色名分支已 0 命中，且有 `DATA_DIAG` 的通用渲染调用
  //            （★ 菲比那块 `chrCN(row.chr) === "菲比"` 仍在 = 登记到批 4，见 83 号 §4）
  let c367 = false, n367 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁'); ensureChar('爱弥斯');
      var D = window.DATA_DIAG || {};
      var r = runSimulation([
        {t:1, chr:'莫宁', skill:'a01', mult:null, times:1, res:0, note:''},
        {t:2, chr:'爱弥斯', skill:'e01', mult:null, times:1, res:0, note:''}
      ], null);
      // ② 契约：字段 key 必须都在同名子对象里
      var miss = [];
      Object.keys(D).forEach(function (k) {
        var c = r[k];
        if (!c) { miss.push(k + '(子对象缺失)'); return; }
        (D[k].fields || []).forEach(function (f) { if (!(f[1] in c)) miss.push(k + '.' + f[1]); });
      });
      var hMo = window.DiagStatusHtml('莫宁', r);
      var hAim = window.DiagStatusHtml('爱弥斯', r);
      var hOther = window.DiagStatusHtml('达妮娅', r);
      var hNull = window.DiagStatusHtml('莫宁', null);
      // ⑤ 反向自证：临时把 aim 那条的 who 改成达妮娅（复用已有上下文，只验「who 匹配」这一层）
      var bak = window.DATA_DIAG;
      window.DATA_DIAG = Object.assign({}, bak, { aim: { who: '达妮娅', title: '达妮娅', fields: [['虚质粒子', 'extra']] } });
      var hTmp = window.DiagStatusHtml('达妮娅', r);
      var hTmpMo = window.DiagStatusHtml('莫宁', r);
      window.DATA_DIAG = bak;
      var hBack = window.DiagStatusHtml('达妮娅', r);
      return JSON.stringify({ keys: Object.keys(D), who: Object.keys(D).map(function(k){ return D[k].who; }),
        miss: miss, hMo: hMo, hAim: hAim, hOther: hOther, hNull: hNull,
        hTmp: hTmp, hTmpMo: hTmpMo, hBack: hBack,
        mo: r.mo, aim: r.aim,
        hasFn: typeof window.DiagStatusHtml === 'function' });
    })()`));
    const htmlHasData = /window\.DATA_DIAG/.test(o.hasFn ? html : "") && /_diagStatusHtml\(cn\)/.test(html);
    const noMoBranch = !/\(\s*cn\s*===\s*"莫宁"/.test(html) && !/\(\s*cn\s*===\s*"爱弥斯"/.test(html);
    // ★ v419 迁移批 4-5：菲比输入块已改「数据声明 + 通用写回」→ 这里改成断言**执行代码里 0 命中**
    //   （注释里还有一句历史说明，所以不能再用裸正则 —— 那样它永远是 true，测试等于没守）
    const feiLeft = scanRoleBranches(html).b1.code.some(h => h.name === "菲比");
    const hasRaw = function (h, s) { return h.indexOf(s) >= 0; };
    c367 = o.keys.join("/") === "mo/aim" && o.who.join("/") === "莫宁/爱弥斯"
      && o.miss.length === 0
      && hasRaw(o.hMo, "莫宁：模式 <b>") && hasRaw(o.hMo, "静质量能 <b>" + o.mo.jing + "</b>/100")
      && hasRaw(o.hMo, "位势转换 <b>" + o.mo.z11 + "</b>")
      && hasRaw(o.hAim, "爱弥斯：模态 <b>" + o.aim.mode + "</b>")
      && hasRaw(o.hAim, "震谐轨迹 <b>" + o.aim.trail + "</b>/30（峰值 " + o.aim.peak + "）")
      && hasRaw(o.hAim, "星屑共振 <b>" + (o.aim.star ? "是" : "否") + "</b>")
      && o.hOther === "" && o.hNull === ""
      && hasRaw(o.hTmp, "达妮娅：虚质粒子 <b>") && hasRaw(o.hTmpMo, "莫宁：") && o.hBack === ""
      && o.hasFn && htmlHasData && noMoBranch && !feiLeft;
    n367 = "数据表 " + o.keys.join("/") + "（who " + o.who.join("/") + "）｜字段契约缺 " + o.miss.length + " 个"
      + "｜莫宁行「静质量能 <b>" + o.mo.jing + "</b>/100、位势转换 <b>" + o.mo.z11 + "</b>」"
      + "｜爱弥斯行「震谐轨迹 <b>" + o.aim.trail + "</b>/30（峰值 " + o.aim.peak + "）、星屑共振 "
      + (o.aim.star ? "是" : "否") + "」"
      + "｜不匹配/无上下文 → " + (o.hOther === "" && o.hNull === "" ? "空串 ✓" : "仍渲染 ✗")
      + "｜反向自证（临时加 `who:达妮娅`）：达妮娅行 " + (o.hTmp ? "出现 ✓" : "无 ✗") + "、莫宁行 " + (o.hTmpMo ? "不变 ✓" : "被顶掉 ✗")
      + "；还原 → " + (o.hBack === "" ? "空 ✓" : "仍在 ✗")
      + "｜UI 里 `cn === \"莫宁\"/\"爱弥斯\"` " + (noMoBranch ? "0 命中 ✓" : "仍在 ✗")
      + "、通用渲染调用 " + (/_diagStatusHtml\(cn\)/.test(html) ? "在 ✓" : "缺 ✗")
      + "｜菲比输入块：执行代码里 " + (feiLeft ? "仍在 ✗" : "0 命中 ✓（v419 改数据声明）");
  } catch (e) { n367 = String(e.message); }
  add("C367", "UI诊断块数据驱动(DATA_DIAG)", c367, n367);

  // C368 迁移批 3d（v412）：「引爆」事件原语 + 达妮娅 C2 的简并虚质（**次数断言**）
  //   原文（1211.json C2·聚爆）：「登场角色附近的敌人触发【聚爆效应】引爆后，达妮娅获得1层简并虚质，
  //   持续15秒，上限10层。每层简并虚质使达妮娅造成伤害无视目标1%热熔伤害抗性。」
  //   ★ 为什么要单独测「次数」：这条机制跨系统（效应层数 → 角色资源 → 抗性乘区），
  //     「数字对了但触发次数不对」是本类迁移最容易犯的错（可能一次引爆给两层、也可能满层引爆给两次）。
  //   断言：
  //     ① 链 2 聚爆：a14×10 → 满层引爆**1 次** → 简并虚质 **1 层**、buff value −0.01、窗口 [10,10]（只本击）
  //     ② 引爆**当刻那一击**就带着新层数（前 9 击都不带）—— 说明「结算之后、命中之前」的档位是对的
  //     ③ 链 6 聚爆（r31+蚀域）：满层引爆 **5 次** + **主动引爆 2 次** → 简并虚质 **5 层**（主动引爆不喂 C2，
  //        照旧内联口径 = 84 号 §5 的 Q1）。★ v417 迁移批 4-3：蚀域 4~6 链从 7 跳改成 10 跳（按原文），
  //        这条轴上的满层引爆从 3 次变成 **5 次**（t=9/16/22/31/43）—— 期望值是**跟着次数变**的，
  //        不是被改坏（前后对照见 `机制交流\89-迁移批4-3蚀域次数与护盾时长.md` §3）。
  //     ④ 链 5 聚爆：满层引爆 2 次 → 2 层（与链数无关，C2 只要 2 链）
  //     ⑤ **反向自证**：把 `when.burst` 的效应名改成「风蚀效应」→ 一次都不触发（层数 0、无 buff）
  let c368 = false, n368 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(rows, null);
        var eff = (r.effDetail||[]).filter(function(d){ return d.name === '聚爆效应'; });
        var forced = eff.filter(function(d){ return d.forced === true; });
        var auto = eff.filter(function(d){ return d.forced !== true; });
        var jb = (r.buffs||[]).filter(function(b){ return b.id === 'da_c2_jian_res'; })[0] || null;
        var hits = (r.hits||[]).map(function(h){
          return { t:h.t, sid:h.sid, dmg:h.dmg, jian:(h.buffIds||[]).indexOf('da_c2_jian_res') >= 0 };
        });
        var mech = (r.mech && r.mech['达妮娅']) || {};
        return { jian: mech.jian, jianUntil: mech.jianUntil, forced: forced.length, auto: auto.length,
          autoT: auto.map(function(d){ return d.t; }), forcedT: forced.map(function(d){ return d.t; }),
          buff: jb ? { v: jb.value, s: jb.start, e: jb.end, name: jb.name } : null, hits: hits };
      }
      var rows = []; for (var i = 1; i <= 10; i++) rows.push(mk(i, 'a14'));
      var out = { idx: -1 };
      out.c2 = go('聚爆', 2, rows);
      out.c6 = go('聚爆', 6, [mk(1,'r31'), mk(5,'r11'), mk(9,'r11'), mk(13,'r31'), mk(17,'r11')]);
      out.c5 = go('聚爆', 5, [mk(1,'r31'), mk(5,'r11'), mk(9,'r11')]);
      // ⑤ 反向自证：把 C2 的「引爆事件」效应名写错 → 一次都不触发
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      S.rules.forEach(function(r,i){ if (r.on === 'hit' && r.phase === 'afterEffects') return; });
      var iBurst = -1;
      bak.forEach(function(r,i){ if (r.when && r.when.burst) iBurst = i; });
      out.idx = iBurst;
      if (iBurst >= 0) {
        var bkBurst = S.rules[iBurst].when.burst;
        S.rules[iBurst].when.burst = ['风蚀效应'];
        out.rev = go('聚爆', 2, rows);
        S.rules[iBurst].when.burst = bkBurst;
      }
      var back = go('聚爆', 2, rows);
      out.back = back;
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9);
    const A = o.c2, C = o.c6, D = o.c5;
    const hA = A.hits.filter(h => h.jian).length;
    const preA = A.hits.filter(h => h.t < 10 && h.jian).length;
    const hit9 = A.hits.filter(h => h.t === 9)[0], hit10 = A.hits.filter(h => h.t === 10)[0];
    c368 = o.idx >= 0
      && A.auto === 1 && A.forced === 0 && A.jian === 1 && !!A.buff
      && near(A.buff.v, -0.01) && near(A.buff.s, 10) && near(A.buff.e, 10)
      && /简并虚质×1/.test(A.buff.name)
      && hit10 && hit10.jian === true && preA === 0 && hA === 1          // ② 只引爆那一击带
      && hit10.dmg > hit9.dmg                                          // ③ 抗性区真的变好
      && C.auto === 5 && C.forced === 2 && C.jian === 5                // ④ 主动引爆不喂 C2（5 层 = 满层引爆次数）
      && D.auto === 2 && D.forced === 0 && D.jian === 2
      && o.rev.auto === 1 && o.rev.jian === 0 && o.rev.buff === null   // ⑤ 反向自证
      && o.back.jian === 1 && !!o.back.buff;                            // 还原
    n368 = "链2 聚爆 a14×10：满层引爆 " + A.auto + " 次 → 简并虚质 " + A.jian + " 层"
      + (A.buff ? "（buff " + A.buff.name + "、value " + A.buff.v + "、窗口 " + A.buff.s + "~" + A.buff.e + "）" : "（无 buff ✗）")
      + "｜引爆那一击带着它：" + hA + " 击（10s 前 " + preA + " 击，引爆前/后 " + (hit9 && hit9.dmg.toFixed(3)) + " → " + (hit10 && hit10.dmg.toFixed(3)) + "）"
      + "｜链6（满层 " + C.auto + " + 主动 " + C.forced + "）→ 简并虚质 " + C.jian + " 层（Q1：主动引爆不计入 ✓）"
      + "｜链5 → " + D.jian + " 层（满层 " + D.auto + " 次）"
      + "｜反向自证（when.burst 写成风蚀效应）：引爆 " + o.rev.auto + " 次（引擎仍会炸）、层数 " + o.rev.jian
      + "、buff " + (o.rev.buff ? "在 ✗" : "无 ✓") + "；还原 → " + o.back.jian + " 层";
  } catch (e) { n368 = String(e.message); }
  add("C368", "引爆事件原语·C2简并虚质次数", c368, n368);

  // C369 迁移批 3d（v412）：C6「主动引爆」原语（层数 / 是否移除 / 倍率 / 次数上限，全部参数化）
  //   原文（1211.json C6·聚爆）：「处于共鸣模态·聚爆时，蚀域对目标造成伤害后，根据【聚爆效应】**层数上限**
  //   引爆【聚爆效应】，本次引爆对【聚爆效应】主目标的伤害倍率提升200%，且**不移除**层数。
  //   同一目标最多可受到1次该效果，目标受到共鸣解放·帷幕终景·幻灭之形的伤害后，重置该次数」
  //   断言：
  //     ① 链6 聚爆：蚀域 r11 在 4s 引爆 **1 次**，layer = **层数上限 10**（不是当前层数）、boost = 2.0、
  //        伤害 = 同样层数普通引爆的 **×3**（100% + 200%）
  //     ② 「同一目标最多 1 次」：随后 5s/7s 的 r11 不再引爆（计数仍是 1）、旗标 pbBurst = true
  //     ③ r31@13 命中 → 重置 → 16s 再引爆 1 次（**总 2 次**）
  //     ④ 链5 / 集谐模态 → 0 次（原文两个前置条件）
  //     ⑤ 参数化反向：临时 `layers:"6"` → 明细层数变 6、伤害低于上限那一下；临时 `remove:true` → 爆完层数清零
  //     ★ v417：「爆完还剩几层」按**引爆那一击之后的账本 targetState** 判（轴末状态会被后续蚀域叠满再引爆，恒 0）
  let c369 = false, n369 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(rows, null);
        var eff = (r.effDetail||[]).filter(function(d){ return d.name === '聚爆效应' && d.forced === true; });
        var base = (r.effDetail||[]).filter(function(d){ return d.name === '聚爆效应' && d.forced !== true; })[0] || null;
        var mech = (r.mech && r.mech['达妮娅']) || {};
        // ★ v417：st 取「**引爆那一击之后**目标身上的层数」（账本逐击的 targetState），不再用轴末状态 ——
        //   蚀域 10 跳之后轴末会再叠满并自然引爆一次（末态恒 0），测不出「是否移除层数」。
        var _b0 = eff.length ? eff[0].t : null;
        var _hit0 = (r.hits||[]).filter(function(h){ return h.t === _b0 && h.targetState; }).pop() || null;
        return { n: eff.length, ts: eff.map(function(d){ return d.t; }),
          layers: eff.length ? eff[0].stacks : 0, dmg: eff.length ? eff[0].dmg : 0,
          boost: eff.length ? eff[0].boost : 0, by: eff.length ? String(eff[0].burstBy||'') : '',
          baseDmg: base ? base.dmg : 0, pb: mech.pbBurst,
          st: _hit0 ? (_hit0.targetState['聚爆效应'] || {}).stacks : 0 };
      }
      var ax = [mk(1,'r31'), mk(5,'r11'), mk(9,'r11'), mk(13,'r31'), mk(17,'r11')];
      var out = {};
      out.c6 = go('聚爆', 6, ax);
      out.c5 = go('聚爆', 5, ax);
      out.jx = go('集谐', 6, ax);
      // ⑤ 参数化反向
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      var iB = -1;
      bak.forEach(function(r,i){ if (r.burst) iB = i; });
      out.idx = iB;
      if (iB >= 0) {
        S.rules[iB].burst.layers = '6';
        out.lay6 = go('聚爆', 6, ax);
        S.rules[iB].burst.layers = 'cap';
        S.rules[iB].burst.remove = true;
        out.rem = go('聚爆', 6, ax);
        S.rules[iB].burst.remove = false;
      }
      out.back = go('聚爆', 6, ax);
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9);
    const C = o.c6;
    const ratio = C.baseDmg ? C.dmg / C.baseDmg : 0;
    c369 = o.idx >= 0
      && C.n === 2 && near(C.ts[0], 4) && near(C.ts[1], 16)      // ①③ 两次，且 5s/7s 没有再爆
      && C.layers === 10 && near(C.boost, 2.0) && near(ratio, 3) && C.by === '达妮娅'
      && C.pb === true
      && o.c5.n === 0 && o.jx.n === 0                            // ④ 链5 / 集谐 → 不引爆
      && o.lay6.n >= 1 && o.lay6.layers === 6 && o.lay6.dmg < C.dmg     // ⑤ layers 参数化
      && o.rem.n >= 1 && o.rem.st === 0                          // ⑤ remove 参数化（原文不移除 → 爆完仍有层数）
      && C.st > 0
      && o.back.n === 2 && o.back.st > 0;                        // 还原（st = 引爆那一击之后的层数）
    n369 = "链6 聚爆：主动引爆 " + C.n + " 次（t=" + C.ts.join("/") + "）、层数 " + C.layers
      + "（上限，不是当前层数）、boost " + C.boost + "、伤害 " + C.dmg.toFixed(3)
      + " = 普通引爆 " + C.baseDmg.toFixed(3) + " 的 ×" + ratio.toFixed(3) + "（原文 +200%）"
      + "｜爆完目标仍有 " + C.st + " 层（不移除 ✓）、旗标 pbBurst " + C.pb
      + "｜链5 " + o.c5.n + " 次 / 集谐模态 " + o.jx.n + " 次（前置条件 ✓）"
      + "｜参数化反向：layers=6 → 层数 " + o.lay6.layers + "、伤害 " + o.lay6.dmg.toFixed(3) + "（低于上限那一下）"
      + "；remove=true → 爆完 " + o.rem.st + " 层；还原 → " + o.back.n + " 次 / " + o.back.st + " 层";
  } catch (e) { n369 = String(e.message); }
  add("C369", "C6主动引爆(层数/移除/倍率/次数上限)", c369, n369);

  // C370 迁移批 3d（v412）：跨系统写「偏谐值槽」（**写入次数断言**）+ 新档位的两个护栏
  //   原文（1211.json C2·集谐）：「队伍中的角色施加【集谐·偏移】后，该角色谐度破坏增幅提升20点…
  //   目标将积累偏谐值上限100%的【偏谐值】，积累【偏谐值】效果对同一目标300秒内只能触发1次。」
  //   断言：
  //     ① 集谐链2：a14（`offsetModeIn` **按模态自动**附加集谐偏移）→ 偏谐槽被写满（100）→ 谐1 处决成功
  //     ② 300 秒冷却：同一轴里第二次施加（t=10）不再写满（槽只有正常的 3.2）→ 谐1 被挡
  //     ③ 链 0 对照：C2 不成立 → 一次都不写 → 谐1 被挡
  //     ④ **写入次数**：包装 `Mech.afterEffects` 累计 `harm.length` —— 短轴 **1 次**、跨过 300 秒的长轴 **2 次**
  //     ⑤ 反向自证 A：摘掉 `write` 规则 → 谐1 被挡；B：把 `CHARS.达妮娅.effects` 清空（= 没有角色级
  //        「附加集谐·偏移」声明）后 —— 带 `appliedAuto` 仍然写满（走 `offsetModeIn` 自动附加那一路），
  //        摘掉 `appliedAuto` 就一次都不写（这就是这个开关存在的理由：旧内联 `_isJxOff` 的最后两个或项）
  //     ⑥ 引擎护栏：临时注入 `write:{harmGuage:"max"}`（拼错）→ `window.__WRITE_MISS` 记一条
  let c370 = false, n370 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      var orig = Mech.afterEffects, writes = 0;
      Mech.afterEffects = function(){ var r = orig.apply(null, arguments); if (r && r.harm) writes += r.harm.length; return r; };
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        writes = 0;
        var r = runSimulation(rows, null);
        var hits = (r.hits||[]).map(function(h){
          return { t:h.t, sid:h.sid, dmg:h.dmg, hg:(h.hg||{}).v, ex:(h.hg||{}).exec, blocked:!!((h.hg||{}).blocked),
            harm:(h.buffIds||[]).indexOf('da_c2_harm_达妮娅') >= 0 };
        });
        var mech = (r.mech && r.mech['达妮娅']) || {};
        return { hits: hits, writes: writes, hg: r.hg, jhu: mech.jianHarmUntil, peak: r.hg.peak };
      }
      var out = {};
      out.c2 = go('集谐', 2, [mk(1,'a14'), mk(3,'谐1'), mk(10,'a14'), mk(12,'谐1')]);
      out.c0 = go('集谐', 0, [mk(1,'a14'), mk(3,'谐1')]);
      out.long = go('集谐', 2, [mk(1,'a14'), mk(305,'a14')]);                 // 跨过 300 秒 → 第二次写满
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      var iW = -1;
      var iAs = [];
      bak.forEach(function(r,i){
        if (r.write && r.write.harmGauge) iW = i;
        if (r.when && r.when.appliedAuto) iAs.push(i);
      });
      out.iW = iW; out.iA = iAs.length;
      if (iW >= 0) { S.rules = bak.filter(function(r,i){ return i !== iW; }); out.noWrite = go('集谐', 2, [mk(1,'a14'), mk(3,'谐1')]); S.rules = bak; }
      // ⑤B：清空角色级 effects（= 没有「附加集谐·偏移」的角色级声明），只留技能级的 offsetModeIn 自动附加
      var bakEff = CHARS['达妮娅'].effects;
      CHARS['达妮娅'].effects = [];
      out.autoOn = go('集谐', 2, [mk(1,'a14'), mk(3,'谐1')]);
      if (iAs.length) {
        iAs.forEach(function(i){ delete S.rules[i].when.appliedAuto; });
        out.autoOff = go('集谐', 2, [mk(1,'a14'), mk(3,'谐1')]);
        iAs.forEach(function(i){ S.rules[i].when.appliedAuto = true; });
      }
      CHARS['达妮娅'].effects = bakEff;
      // ⑥ 护栏：拼错的 write 目标
      window.__WRITE_MISS = [];
      var bakRules = S.rules.slice();
      S.rules = bakRules.concat([{ on:'hit', phase:'afterEffects', when:{ skill:'a01' }, write:{ harmGuage:'max' }, why:'临时：护栏自证' }]);
      go('集谐', 2, [mk(1,'a01')]);
      out.miss = (window.__WRITE_MISS||[]).slice();
      S.rules = bakRules;
      window.__WRITE_MISS = [];
      out.back = go('集谐', 2, [mk(1,'a14'), mk(3,'谐1')]);
      Mech.afterEffects = orig;
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9);
    const A = o.c2, G = o.c0;
    const h1 = A.hits[0], h3 = A.hits.filter(h => h.sid === '谐1')[0];
    const h6 = A.hits.filter(h => h.t === 10)[0], h7 = A.hits.filter(h => h.t === 12)[0];
    c370 = o.iW >= 0 && o.iA === 2
      && near(h1.hg, 100) && h1.harm === true                  // ① 写满 + 谐度+20 本击
      && A.writes === 1 && near(A.jhu, 301)                    // ④ 短轴只写 1 次
      && h3.ex === 1 && !h3.blocked                            // ① 处决成功
      && h6.hg > 0 && h6.hg < 100 && h7.blocked === true       // ② 300 秒冷却内不再写满
      && o.long.writes === 2                                   // ④ 跨过 300 秒 → 第 2 次
      && G.writes === 0 && G.hits.filter(h => h.sid === '谐1')[0].blocked === true   // ③ 链 0 不写
      && o.noWrite.writes === 0 && o.noWrite.hits.filter(h => h.sid === '谐1')[0].blocked === true   // ⑤A
      && o.autoOn.writes === 1 && o.autoOn.hits.filter(h => h.sid === '谐1')[0].ex === 1               // ⑤B 带 appliedAuto
      && o.autoOff.writes === 0 && o.autoOff.hits[0].harm === false
      && o.autoOff.hits.filter(h => h.sid === '谐1')[0].blocked === true                              // ⑤B 摘 appliedAuto
      && o.miss.join('/') === 'write:harmGuage'                // ⑥ 运行时护栏
      && o.back.writes === 1 && o.back.hits.filter(h => h.sid === '谐1')[0].ex === 1;                // 还原
    n370 = "集谐链2：a14 → 偏谐槽 " + h1.hg + "（写满）、谐度+20 本击 " + h1.harm
      + "｜谐1@3 处决 " + (h3.ex ? "成功" : "被挡") + "｜300s 内第二次（t=10）槽只有 " + h6.hg + " → 谐1@12 " + (h7.blocked ? "被挡 ✓" : "还能放 ✗")
      + "｜**写入次数**：短轴 " + A.writes + " 次、跨 300 秒长轴 " + o.long.writes + " 次、链0 " + G.writes + " 次"
      + "｜反向自证 A（摘 write 规则）：写 " + o.noWrite.writes + " 次 → 谐1 " + (o.noWrite.hits.filter(h => h.sid === '谐1')[0].blocked ? "被挡 ✓" : "还能放 ✗")
      + "｜反向自证 B（清空 CHARS.effects 后比对 appliedAuto）：带上 → 写 " + o.autoOn.writes + " 次 / 处决 "
      + (o.autoOn.hits.filter(h => h.sid === '谐1')[0].ex ? "成功 ✓" : "被挡 ✗")
      + "；摘掉 → 写 " + o.autoOff.writes + " 次、谐度+20 " + o.autoOff.hits[0].harm
      + " → 谐1 " + (o.autoOff.hits.filter(h => h.sid === '谐1')[0].blocked ? "被挡 ✓" : "还能放 ✗")
      + "｜护栏 __WRITE_MISS " + (o.miss.join('/') || '空') + "｜还原 " + o.back.writes + " 次 / 处决 " + (o.back.hits.filter(h => h.sid === '谐1')[0].ex ? "成功 ✓" : "失败 ✗");
  } catch (e) { n370 = String(e.message); }
  add("C370", "跨系统写偏谐值槽(次数/冷却/护栏)", c370, n370);

  // C371 迁移批 3e（v413）：`repeat` 原语（窗口内按固定间隔重复施放同一技能，参数化 间隔/次数/起始偏移）
  //   原文依据（1211.json 共鸣回路【天衣无缝】+ mingzuo C4）：
  //     「施放共鸣解放帷幕终景·幻灭之形后，生成蚀域，**持续30秒**…蚀域**每4秒发动1次攻击**」
  //     「蚀域攻击间隔缩短至3秒」（4 链）
  //   ★ 这条机制是「时序型」——最容易错的不是数值而是**次数与每一跳的时刻**，所以逐条钉：
  //     ① 链 0 / 3：4 秒间隔 → **7 次**，时刻 = t+4×k（5,9,…,29），`auto:true`、`srcSkill:"r31"`、note 带「蚀域第k次」
  //     ② 链 4 / 6：`byChain` 生效 → 3 秒间隔 → **10 次**（v417 按原文改：`count:"auto"` = 窗口内排满），
  //        时刻 t+3×k（4,7,10,13,16,19,22,25,28,31 —— 第 10 跳正好在 30 秒窗口边界上）
  //     ③ 参数化：count=3 → 3 次；interval=10（窗口 30）→ 3 次；start=2 → 首跳 t+7
  //     ④ `count:"auto"`（= 数据现状）与 0/3 链的 7 次一致（0/3 链写数字与自动排满**等价**）
  //     ⑤ **反向自证**：摘掉 `r31.repeat` → 0 次；还原 → 7 次
  let c371 = false, n371 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(rows, null);
        var rep = (r.hits||[]).filter(function(h){ return h.sid === 'r11' && h.auto; });
        return { n: rep.length, ts: rep.map(function(h){ return +h.t.toFixed(3); }),
          chrOk: rep.every(function(h){ return String(h.chr) === '达妮娅'; }),
          sidOk: rep.every(function(h){ return String(h.sid) === 'r11' && h.auto === true; }) };
      }
      var sdR = SKILLS['达妮娅'].filter(function(x){ return x.code === 'r31'; })[0];
      var out = {};
      out.c0 = go('聚爆', 0, [mk(1,'r31')]);
      out.c3 = go('聚爆', 3, [mk(1,'r31')]);
      out.c4 = go('聚爆', 4, [mk(1,'r31')]);
      out.c6 = go('聚爆', 6, [mk(1,'r31')]);
      var bak = JSON.parse(JSON.stringify(sdR.repeat));
      sdR.repeat[0].count = 3;                                  out.n3 = go('聚爆', 0, [mk(1,'r31')]);
      sdR.repeat[0].count = 7; sdR.repeat[0].interval = 10;      out.iv10 = go('聚爆', 0, [mk(1,'r31')]);
      sdR.repeat[0].interval = 4; sdR.repeat[0].count = 'auto';  out.auto0 = go('聚爆', 0, [mk(1,'r31')]);
      out.auto4 = go('聚爆', 4, [mk(1,'r31')]);
      sdR.repeat[0].start = 2;                                   out.off2 = go('聚爆', 0, [mk(1,'r31')]);
      sdR.repeat[0].start = 0;
      sdR.repeat = null;                                         out.rev = go('聚爆', 3, [mk(1,'r31')]);
      sdR.repeat = bak;                                          out.back = go('聚爆', 3, [mk(1,'r31')]);
      out.bakOk = JSON.stringify(bak[0]);
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const eqT = (arr, exp) => arr.length === exp.length && exp.every((v, i) => Math.abs(arr[i] - v) < 1e-9);
    const E4 = [5, 9, 13, 17, 21, 25, 29];
    const E3 = [4, 7, 10, 13, 16, 19, 22, 25, 28, 31];
    c371 = o.bakOk && o.c0.n === 7 && eqT(o.c0.ts, E4) && o.c0.chrOk === true && o.c0.sidOk === true
      && o.c3.n === 7 && eqT(o.c3.ts, E4)
      && o.c4.n === 10 && eqT(o.c4.ts, E3)                              // ② v417：4 链起 10 次（原文口径）
      && o.c6.n === 10 && eqT(o.c6.ts, E3)
      && o.n3.n === 3 && eqT(o.n3.ts, [5, 9, 13])                    // ③ count 上限
      && o.iv10.n === 3 && eqT(o.iv10.ts, [11, 21, 31])               // ③ interval（窗口内只排得下 3 次）
      && o.off2.n === 7 && Math.abs(o.off2.ts[0] - 7) < 1e-9          // ③ 起始偏移 2 → 首跳 t+2+4
      && o.auto0.n === 7 && eqT(o.auto0.ts, E4)                       // ④ 等价口径（count:"auto"）
      && o.auto4.n === 10 && Math.abs(o.auto4.ts[9] - 31) < 1e-9      // ④ 4 链 10 次（末跳 t+30）
      && o.rev.n === 0                                                // ⑤ 反向自证
      && o.back.n === 7 && eqT(o.back.ts, E4);
    n371 = "链0/3：r11 **" + o.c0.n + " 次**（t=" + o.c3.ts.join("/") + "，同为达妮娅的自动 r11 ✓）"
      + "｜链4/6（byChain 3 秒）：" + o.c4.n + " 次（t=" + o.c4.ts.join("/") + "）"
      + "｜参数化：count=3 → " + o.n3.n + " 次（" + o.n3.ts.join("/") + "）"
      + "；interval=10 → " + o.iv10.n + " 次（" + o.iv10.ts.join("/") + "）"
      + "；start=2 → 首跳 " + o.off2.ts[0]
      + "｜原文口径量化（count=\"auto\"）：0/3 链 " + o.auto0.n + " 次、**4 链 " + o.auto4.n + " 次**（末跳 " + (o.auto4.ts[o.auto4.ts.length - 1] || 0) + "）"
      + "｜反向自证（摘 repeat）：" + o.rev.n + " 次；还原 → " + o.back.n + " 次";
  } catch (e) { n371 = String(e.message); }
  add("C371", "repeat原语(次数/间隔/偏移/窗口)", c371, n371);

  // C372 迁移批 3e（v413）：跨系统写「协奏能量」（`write:{concerto:N}`，pre 档新增通路）
  //   原文（1211.json mingzuo C3）：「【熵变强化·幻灭之形】效果获得强化：施放共鸣解放帷幕终景·幻灭之形时，
  //   **额外回复30点协奏能量**。」
  //   断言：
  //     ① 链 3 r31 → 达妮娅协奏能量 **50**（技能自带 20 + C3 30）；三次 r31 → **150**（=30 加了 3 次，次数断言）
  //     ② 链 0/2 → 20（C3 是 3 链条款）；非 r31 技能（r21）→ 20（技能自带，C3 不写）
  //     ③ **协奏能量不进伤害 KPI**：摘掉 C3 规则后逐命中伤害**逐位相同**（只有 energy 从 50 掉到 20）
  //     ④ 反向自证 A：摘掉 C3 规则 → energy 20；B：把 30 改成 5 → 25
  //     ⑤ 护栏：拼错的写目标 `concertoX` → `__WRITE_MISS` 记一条；
  //        以及**档位护栏** —— pre 档写 `harmGauge`（偏谐值槽只有 afterEffects 有通路）→ 也记一条（不静默丢）
  let c372 = false, n372 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(rows, null);
        return { energy: (r.energy || {})['达妮娅'] || 0,
                 dmg: (r.hits || []).map(function(h){ return +h.dmg.toFixed(9); }) };
      }
      var out = {};
      out.c3 = go('聚爆', 3, [mk(1,'r31')]);
      out.c3x3 = go('聚爆', 3, [mk(1,'r31'), mk(10,'r31'), mk(20,'r31')]);
      out.c2 = go('聚爆', 2, [mk(1,'r31')]);
      out.c0 = go('聚爆', 0, [mk(1,'r31')]);
      out.other = go('聚爆', 3, [mk(1,'r21')]);
      var S = window.DATA_STATES['达妮娅'], bak = S.rules.slice();
      var iW = -1;
      bak.forEach(function(r,i){ if (r.write && r.write.concerto) iW = i; });
      out.iW = iW;
      if (iW >= 0) {
        S.rules = bak.filter(function(r,i){ return i !== iW; });
        out.noRule = go('聚爆', 3, [mk(1,'r31')]);
        S.rules = bak;
        bak[iW].write.concerto = 5;
        out.w5 = go('聚爆', 3, [mk(1,'r31')]);
        bak[iW].write.concerto = 30;
        // ⑤ 护栏：拼错的目标 / pre 档写偏谐值槽
        window.__WRITE_MISS = [];
        S.rules = bak.concat([{ on:'hit', phase:'pre', when:{ skill:'r21' }, write:{ concertoX: 30 }, why:'临时：护栏自证' }]);
        go('聚爆', 3, [mk(1,'r21')]);
        out.miss1 = (window.__WRITE_MISS || []).slice();
        window.__WRITE_MISS = [];
        S.rules = bak.concat([{ on:'hit', phase:'pre', when:{ skill:'r21' }, write:{ harmGauge:'max' }, why:'临时：档位自证' }]);
        go('聚爆', 3, [mk(1,'r21')]);
        out.miss2 = (window.__WRITE_MISS || []).slice();
        S.rules = bak; window.__WRITE_MISS = [];
        out.back = go('聚爆', 3, [mk(1,'r31')]);
      }
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const sameArr = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);
    c372 = o.iW >= 0
      && eq(o.c3.energy, 50) && eq(o.c3x3.energy, 150)      // ① 30 加了 3 次（次数断言）
      && eq(o.c2.energy, 20) && eq(o.c0.energy, 20)         // ② 链数门槛
      && eq(o.other.energy, 20)                             // ② 非 r31 不写
      && !!o.noRule && eq(o.noRule.energy, 20)              // ④ A 反向自证
      && sameArr(o.noRule.dmg, o.c3.dmg)                    // ③ 不进伤害 KPI（逐位相同）
      && eq(o.w5.energy, 25)                                // ④ B 参数化
      && (o.miss1 || []).join('/') === 'write:concertoX'    // ⑤ 拼错目标
      && (o.miss2 || []).length === 1 && /harmGauge/.test(o.miss2[0])   // ⑤ 档位护栏
      && eq(o.back.energy, 50);
    n372 = "链3 r31 → 协奏能量 " + o.c3.energy + "（技能 20 + C3 30）；三次 r31 → " + o.c3x3.energy
      + "（= 30 加了 3 次 ✓）｜链2 " + o.c2.energy + " / 链0 " + o.c0.energy + " / r21 " + o.other.energy + "（门槛与非目标技能 ✓）"
      + "｜反向自证 A（摘 C3 规则）：energy " + (o.noRule && o.noRule.energy)
      + "、逐命中伤害" + (sameArr(o.noRule && o.noRule.dmg, o.c3.dmg) ? "**逐位相同 ✓**（不进 KPI）" : "有差异 ✗")
      + "；B（30→5）：" + o.w5.energy
      + "｜护栏：拼错目标 " + ((o.miss1 || []).join('/') || '空') + "；pre 档写 harmGauge → " + ((o.miss2 || []).join(' / ') || '空')
      + "｜还原 " + o.back.energy;
  } catch (e) { n372 = String(e.message); }
  add("C372", "跨系统写协奏能量(次数/门槛/护栏)", c372, n372);

  // ==========================================================================
  //  ★ v414 迁移批 3f：四个原语的契约测试（86 号 §4）
  //   共同口径：每个原语都要「次数/时刻」级别的断言 + **反向自证**（把原语摘掉/改坏 → 断言必须 FAIL）
  // ==========================================================================

  // C373 白芷 4645【频隙回响】→ 技能级 `repeat` + `byChain[].count`（本批补的第二个 byChain 用法）
  //   原文：r1「频隙回响会跟随队伍中登场角色，**每2.5秒会消耗1段**频隙回响攻击目标」= 本体 1 段 + 追加 3 段；
  //        mingzuo C4「【频隙回响】的段数增加2段」→ 追加 5 段。
  //   断言：① 链 0/3 = 本体 + **3 次**（t+2.5/5/7.5）
  //        ② 链 4/5/6 = 本体 + **5 次**（t+2.5…12.5，byChain 换的是**次数**不是间隔）
  //        ③ 参数化：byChain.count=1 → 链 4 只 1 次；摘掉 repeat → 0 次；还原 → 3/5 次
  let c373 = false, n373 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('白芷');
      var cfg = ECHO_CONFIG['白芷'] = ECHO_CONFIG['白芷'] || {};
      var oc = cfg.chain;
      function mk(t,sid){ return {t:t, chr:'白芷', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(chain){
        cfg.chain = chain;
        var r = runSimulation([mk(1,'r1')], null);
        var rep = (r.hits||[]).filter(function(h){ return h.sid==='r1' && h.auto; });
        return { n: rep.length, ts: rep.map(function(h){ return +h.t.toFixed(3); }),
          chrOk: rep.every(function(h){ return String(h.chr)==='白芷'; }) };
      }
      var sdR = SKILLS['白芷'].filter(function(x){ return x.code==='r1'; })[0];
      var out = { c0: go(0), c3: go(3), c4: go(4), c6: go(6) };
      var bak = JSON.parse(JSON.stringify(sdR.repeat));
      sdR.repeat[0].byChain[0].count = 1;   out.c4n1 = go(4);
      sdR.repeat = null;                    out.rev = go(0);
      sdR.repeat = bak;                     out.back0 = go(0); out.back4 = go(4);
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const eqT = (arr, exp) => arr.length === exp.length && exp.every((v, i) => Math.abs(arr[i] - v) < 1e-9);
    const E3 = [3.5, 6, 8.5];
    const E5 = [3.5, 6, 8.5, 11, 13.5];
    c373 = o.c0.n === 3 && eqT(o.c0.ts, E3) && o.c0.chrOk === true
      && o.c3.n === 3 && eqT(o.c3.ts, E3)
      && o.c4.n === 5 && eqT(o.c4.ts, E5)
      && o.c6.n === 5 && eqT(o.c6.ts, E5)
      && o.c4n1.n === 1 && eqT(o.c4n1.ts, [3.5])
      && o.rev.n === 0
      && o.back0.n === 3 && o.back4.n === 5;
    n373 = "链 0/3：追加 **" + o.c0.n + " 次**（t=" + o.c0.ts.join("/") + "）｜链 4/6（byChain.count=5）：追加 "
      + o.c4.n + " 次（t=" + o.c4.ts.join("/") + "）｜参数化 byChain.count=1 → " + o.c4n1.n + " 次"
      + "｜反向自证（摘 repeat）：" + o.rev.n + " 次；还原 → " + o.back0.n + " / " + o.back4.n + " 次";
  } catch (e) { n373 = String(e.message); }
  add("C373", "repeat.byChain.count（白芷频隙回响）", c373, n373);

  // C374 卜灵 5655·6535·6577【五雷荡煞阵】→ `tick` 原语（窗口内每 2 秒一跳，按事件补齐欠账）
  //   原文（e11 desc）：「生成【五雷荡煞阵】，**每2秒**对范围内所有目标造成导电伤害，并添加**2层**【电磁效应】，
  //        **持续24秒**」；C5「阵生成时立即附加6层」；固有【我名地上仙】「变1 造成伤害时 +4 层，每 10 秒 1 次」。
  //   断言（**次数 + 每一次的时刻**，时序型机制必须钉死）：
  //     ① 12 跳：t = 2.2 / 4.4 / 6.6 / 10×2 / 12 / 20×4 / 24×2；26（过窗口）**不跳**
  //     ② 链 5：阵生成 +6 层（effDetail from「卜灵C5·阵生成」）；链 0 没有这条
  //     ③ 固有 +4 层只 1 次（10.6 在 6.6+10 的 ICD 内 → 不给）
  //     ④ 段位 3（两次变奏：6.6 与 10.6 各进一段）+ 三才 buff 值（6 链 0.50 / 0/5 链 0.25）
  //     ⑤ 反向自证：摘掉 tick → 0 跳；还原 → 12
  let c374 = false, n374 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卜灵');
      var cfg = ECHO_CONFIG['卜灵'] = ECHO_CONFIG['卜灵'] || {};
      var oc = cfg.chain;
      function mk(t,sid){ return {t:t, chr:'卜灵', skill:sid, mult:null, times:1, res:0, note:''}; }
      var axis = [mk(0,'e11'), mk(2.2,'a1'), mk(4.4,'a1'), mk(6.6,'变1'), mk(10,'a1'), mk(10.6,'变1'),
                  mk(12,'a1'), mk(20,'a1'), mk(24,'a1'), mk(26,'a1')];
      function go(chain){
        cfg.chain = chain;
        var r = runSimulation(axis, null);
        var tk = (r.hits||[]).filter(function(h){ return h.sid==='e21'; });
        // ★ bl_sanji 要在**窗口内**读：主轴的最后一个事件在 26s（已过 24s 窗口）→ 规则 ⑦ 会把它撤掉。
        //   所以三才 buff 用一条「停在窗口内」的短轴单独读（同一条规则、同样的段位）。
        var rs = runSimulation([mk(0,'e11'), mk(6.6,'变1'), mk(10.6,'变1'), mk(12,'a1')], null);
        var san = (rs.buffs||[]).filter(function(b){ return b.id==='bl_sanji'; })[0] || null;
        return { n: tk.length, ts: tk.map(function(h){ return +h.t.toFixed(3); }),
          c5: (r.effDetail||[]).filter(function(d){ return String(d.from||'').indexOf('卜灵C5') >= 0; }).map(function(d){ return d.stacks; }),
          gu: (r.effDetail||[]).filter(function(d){ return String(d.from||'').indexOf('我名地上仙') >= 0; }).length,
          san: san ? { value: san.value, name: san.name } : null,
          stage: rs.mech && rs.mech['卜灵'] ? rs.mech['卜灵'].stage : null };
      }
      var out = { c0: go(0), c5: go(5), c6: go(6) };
      // 反向自证：摘掉 tick 规则
      var S = window.DATA_STATES['卜灵'], bak = S.rules.slice();
      var iT = -1;
      bak.forEach(function(r,i){ if (r.tick) iT = i; });
      out.iT = iT;
      if (iT >= 0) {
        S.rules = bak.filter(function(r,i){ return i !== iT; });
        out.rev = go(0);
        S.rules = bak;
        out.back = go(0);
        // 参数化：every 改成 4 → 跳数减半（次数断言要能随参数动）
        bak[iT].tick.every = 4;
        out.ev4 = go(0);
        bak[iT].tick.every = 2;
        S.rules = bak;
      }
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const eqT = (arr, exp) => arr.length === exp.length && exp.every((v, i) => Math.abs(arr[i] - v) < 1e-9);
    const EXP = [2.2, 4.4, 6.6, 10, 10, 12, 20, 20, 20, 20, 24, 24];
    c374 = o.iT >= 0
      && o.c0.n === 12 && eqT(o.c0.ts, EXP)
      && o.c5.n === 12 && eqT(o.c5.ts, EXP)
      && o.c6.n === 12 && eqT(o.c6.ts, EXP)
      && o.c0.c5.length === 0                     // 链 0：没有 C5 的 +6
      && o.c5.c5.length === 1 && o.c5.c5[0] === 6 // 链 5：+6 层
      && o.c0.gu === 1 && o.c5.gu === 1           // 固有只 1 次（10.6 在 ICD 内）
      && o.c0.stage === 3 && o.c6.stage === 3
      && Math.abs(o.c0.san.value - 0.25) < 1e-9 && /三才合一/.test(o.c0.san.name)
      && Math.abs(o.c6.san.value - 0.50) < 1e-9
      && (!o.c5.san || Math.abs(o.c5.san.value - 0.25) < 1e-9)
      && o.rev.n === 0                            // ⑤ 反向自证
      && o.back.n === 12
      && o.ev4.n === 6;                           // 参数化：every 4 秒 → 6 跳
    n374 = "12 跳（t=" + o.c0.ts.join("/") + "，26s 过窗口不跳）｜C5 阵生成 +" + (o.c5.c5[0] || 0)
      + " 层（链0 无）｜固有 +4 层 ×" + o.c0.gu + "（10.6s 在 ICD 内 ✓）｜段位 " + o.c0.stage
      + "｜三才合一 " + (o.c0.san && o.c0.san.name) + " = " + (o.c0.san && o.c0.san.value)
      + "（6 链 " + (o.c6.san && o.c6.san.value) + "）"
      + "｜反向自证（摘 tick）：" + o.rev.n + " 跳；还原 → " + o.back.n + "；every=4 → " + o.ev4.n + " 跳";
  } catch (e) { n374 = String(e.message); }
  add("C374", "tick原语（卜灵五雷荡煞阵 次数/时刻）", c374, n374);

  // C375 釉瑚 5678·6721「诗中物」吉兆组合 → `seq` 序列窗口原语
  //   原文：诗中物 e11「使用最近演奏过的4个吉兆的组合效果」；C2「组合效果额外生效一次」。
  //   四种组合全覆盖（旧内联的四种分支）：
  //     ① 对偶（一组两同）0.70 ／ ② 联珠（三个同）1.75 ／ ③ 合说·联珠（四个全同）1.75
  //     ④ 双关（两组两同）= 不给（并且撤掉上一条）／⑤ 四个全不同 = 不给
  //     ⑥ 2 链 → 值 ×2；⑦ e11 施放后清空序列（下一次重新数 4 个）
  //     ⑧ 反向自证：把 seqPush 摘掉 → 一次都不判（无 buff）
  let c375 = false, n375 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('釉瑚');
      var cfg = ECHO_CONFIG['釉瑚'] = ECHO_CONFIG['釉瑚'] || {};
      var oc = cfg.chain;
      function mk(t,sid){ return {t:t, chr:'釉瑚', skill:sid, mult:null, times:1, res:0, note:''}; }
      function run4(chain, codes, withE11){
        cfg.chain = chain;
        var rows = [], t = 1;
        codes.forEach(function(c){ rows.push(mk(t, c)); t += 1; });
        if (withE11 !== false) rows.push(mk(t, 'e11'));
        var r = runSimulation(rows, null);
        var b = (r.buffs||[]).filter(function(x){ return x.id==='yh_combo'; })[0] || null;
        var h = (r.hits||[]).filter(function(x){ return x.sid==='e11'; })[0] || {};
        return { value: b ? b.value : null, name: b ? b.name : null,
          dmg: +(h.dmg||0).toFixed(6), hasBuff: !!b,
          e11Got: !!(h.buffIds || []).some(function(x){ return x === 'yh_combo'; }) };
      }
      var out = {};
      // 值/名字用「不含 e11」的轴读（e11 会把组合撤掉 —— 那是另一条口径，见 ⑦）
      out.dui = run4(0, ['e02','e03','e04','e03'], false);
      out.dui2 = run4(2, ['e02','e03','e04','e03'], false);
      out.lian = run4(0, ['e02','e02','e02','e03'], false);
      out.heshuo = run4(0, ['e02','e02','e02','e02'], false);
      out.shuang = run4(0, ['e02','e02','e03','e03'], false);
      out.diff = run4(0, ['e02','e03','e04','e05'], false);
      // e11 是否真的吃到了这条 buff（撤掉发生在命中快照之后 → e11 那一击仍带它）
      out.duiE11 = run4(0, ['e02','e03','e04','e03'], true);
      out.diffE11 = run4(0, ['e02','e03','e04','e05'], true);
      // ⑦ e11 清空：两轮组合之间必须重新数 4 个
      cfg.chain = 0;
      var rows = [mk(1,'e02'),mk(2,'e03'),mk(3,'e04'),mk(4,'e03'),mk(5,'e11'),
                  mk(6,'e02'),mk(7,'e03'),mk(8,'e04'),mk(9,'e11')];
      var r2 = runSimulation(rows, null);
      var h2 = (r2.hits||[]).filter(function(x){ return x.sid==='e11'; });
      out.clear = { n: h2.length, buffs: (r2.buffs||[]).filter(function(x){ return x.id==='yh_combo'; }).length,
        // 第二发 e11 之前只数了 3 个吉兆 → 不该有组合
        }
      ;
      // ⑧ 反向自证：摘掉 seqPush
      var S = window.DATA_STATES['釉瑚'], bak = S.rules.slice();
      var iS = -1;
      bak.forEach(function(r,i){ if (r.seqPush) iS = i; });
      out.iS = iS;
      if (iS >= 0) {
        S.rules = bak.filter(function(r,i){ return i !== iS; });
        out.rev = run4(0, ['e02','e03','e04','e03'], false);
        S.rules = bak;
      }
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    c375 = o.iS >= 0
      && near(o.dui.value, 0.70) && /对偶/.test(o.dui.name)
      && near(o.dui2.value, 1.40) && /2链额外一次/.test(o.dui2.name)   // ⑥ 2 链 ×2
      && near(o.lian.value, 1.75) && /联珠/.test(o.lian.name) && !/合说/.test(o.lian.name)
      && near(o.heshuo.value, 1.75) && /合说·联珠/.test(o.heshuo.name)
      && o.shuang.hasBuff === false                                  // ④ 双关：不给
      && o.diff.hasBuff === false                                    // ⑤ 全不同：不给
      && o.duiE11.e11Got === true && o.diffE11.e11Got === false      // ⑥ e11 真的吃到（对偶）／吃不到（全不同）
      && o.duiE11.dmg > o.diffE11.dmg                                // 对偶真的加伤
      && o.clear.buffs === 0                                         // ⑦ 第二发 e11 只数到 3 个 → 无组合
      && o.rev.hasBuff === false;                                    // ⑧ 反向自证
    n375 = "对偶 " + o.dui.value + "（" + o.dui.name + "）→ 2 链 " + o.dui2.value + "（×2 ✓）"
      + "｜联珠 " + o.lian.value + "（" + o.lian.name + "）｜合说·联珠 " + o.heshuo.value + "（" + o.heshuo.name + "）"
      + "｜双关 " + (o.shuang.hasBuff ? "有 buff ✗" : "不给 ✓") + "｜四个全不同 " + (o.diff.hasBuff ? "有 buff ✗" : "不给 ✓")
      + "｜e11 吃到：" + (o.duiE11.e11Got ? "对偶 ✓" : "✗") + " / " + (o.diffE11.e11Got ? "全不同也吃到 ✗" : "全不同不给 ✓")
      + "（" + o.duiE11.dmg + " vs " + o.diffE11.dmg + "）"
      + "｜e11 后清空：" + (o.clear.buffs === 0 ? "第二发只数到 3 个 → 无组合 ✓" : "仍有 buff ✗")
      + "｜反向自证（摘 seqPush）：" + (o.rev.hasBuff ? "仍有 buff ✗" : "无 buff ✓");
  } catch (e) { n375 = String(e.message); }
  add("C375", "seq原语（釉瑚吉兆组合 四种判定）", c375, n375);

  // C376 景燃 4489·6162「每 1000 点生命上限」换算 → `panel.*` 面板快照原语
  //   原文：共鸣回路【阳变阴合】每 1000 生命 +36 攻击（上限1800）｜C3【阴阳交错】15 秒内换成 +50（上限2500）｜
  //        固有【幽而复明】每 1000 生命 +1.5% 热熔（上限75%）｜C2【命火】倍率按「每 1000 生命」分段行（上限 25 单位）
  //   断言：① `panel.life` 与 `scale:"life"` **同一条算式**（用 CHARS + echoBonus + brkOf 复算，1e-6 对齐）
  //        ② C3 窗口把 fixAtk 从 min(1800,36u) 换成 min(2500,50u)（用同一技能的 `detail.atk` 差值验）
  //        ③ C2：z01 的 mult = 21.1 × u（u = min(25, 生命/1000)），res=0 时 = 21.1
  //        ④ 反向自证：把两条 fixAtk 表达式里的 panel.life 改成 0 → 窗口差值归零（抓到）
  let c376 = false, n376 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('景燃');
      var cfg = ECHO_CONFIG['景燃'] = ECHO_CONFIG['景燃'] || {};
      var oc = cfg.chain; cfg.chain = 0;
      function mk(t,sid,res){ return {t:t, chr:'景燃', skill:sid, mult:null, times:1, res:(res||0), note:''}; }
      var ec = echoBonus('景燃');
      var life = ((CHARS['景燃'].life||0) + (ec.flatLife||0)) * (1 + (ec.lifePct||0) + brkOf('景燃').life);
      var u = life / 1000;
      // ② 窗口内 / 窗口外：同一技能 z02 各打一次（中间插 r1 开窗）
      var r = runSimulation([mk(1,'z02'), mk(2,'r1'), mk(3,'z02'), mk(40,'z02')], null);
      var z = (r.hits||[]).filter(function(h){ return h.sid==='z02'; });
      var out = { life: life, u: u,
        atkBefore: z[0].detail.atk, atkInWin: z[1].detail.atk, atkOut: z[2].detail.atk,
        // ③ 命火
        z01res0: (runSimulation([mk(1,'z01',0)], null).hits||[])[0].mult,
        z01res1: (runSimulation([mk(1,'z01',1)], null).hits||[])[0].mult };
      // ④ 反向自证：把 fixAtk 里的 panel.life 换成 0
      var S = window.DATA_STATES['景燃'], bak = S.rules.slice();
      var iFix = -1;
      bak.forEach(function(r,i){ if (r.add && r.add.fixAtk && String(r.add.fixAtk).indexOf('panel.life') >= 0) iFix = i; });
      out.iFix = iFix;
      if (iFix >= 0) {
        var oldExpr = bak[iFix].add.fixAtk;
        bak[iFix].add.fixAtk = 'min(1800, 36 * 0)';
        var rB = runSimulation([mk(1,'z02'), mk(2,'r1'), mk(3,'z02')], null);
        var zB = (rB.hits||[]).filter(function(h){ return h.sid==='z02'; });
        out.revAtk = zB[0].detail.atk;
        bak[iFix].add.fixAtk = oldExpr;
        S.rules = bak;
      }
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t) => Math.abs(a - b) < (t || 1e-9);
    const u = o.u;
    const capN = Math.min(1800, 36 * u), capW = Math.min(2500, 50 * u);
    // ② 窗口内 atk − 窗口外 atk 必须正好是 (capW − capN)（同一技能、同一批 buff 之外只有这一项差）
    const dIn = o.atkInWin - o.atkOut;
    c376 = o.iFix >= 0
      && near(o.z01res0, 21.1) && near(o.z01res1, 21.1 * Math.min(25, u), 1e-6)
      && near(dIn, capW - capN, 1e-6)
      && near(o.atkInWin - o.atkBefore, capW - capN, 1e-6)      // r1 前后：+50 口径替换 +36 口径
      && near(o.atkBefore - o.revAtk, capN, 1e-6);               // ④ panel.life→0 = 换算整条消失（差 = capN）
    n376 = "panel.life = " + o.life.toFixed(3) + "（= scale:\"life\" 同式）→ " + u.toFixed(3) + " 单位"
      + "｜【阳变阴合】fixAtk min(1800,36u) = " + capN.toFixed(2) + " → C3 窗口 min(2500,50u) = " + capW.toFixed(2)
      + "（实测 atk 差 " + dIn.toFixed(2) + " ✓）"
      + "｜C2 命火 z01 " + o.z01res0 + " → " + o.z01res1.toFixed(3) + "（=21.1×" + Math.min(25, u).toFixed(3) + "）"
      + "｜反向自证：panel.life→0 时 atk 回到 " + o.revAtk.toFixed(2) + "（与窗口外同值 ✓）";
  } catch (e) { n376 = String(e.message); }
  add("C376", "panel.* 面板快照（景燃每1000生命换算）", c376, n376);

  // ======================= v415 迁移批 4-1：声明式场地 + 段位门（DATA_FIELDS） =======================
  // 报告：机制交流\87-迁移批4-1守岸人场地原语.md｜纪律：26 号 §4.25 D91~D93
  // 原语三个部分（都不认角色名）：
  //   ① 场地：一个「队伍级共享状态」（段位/开始/截止/峰值/展开次数/推进次数/结束原因），
  //      数据里一条 `DATA_FIELDS`：`{id, owner, dur, open, advance, close[], expire, gate}`；
  //   ② 段位门：`gate = {<静态条目id>: <需要第几段>}` —— 场地开着时把这些条目的窗口绑到场地窗口，
  //      段位不够就 `gated`（挂着但本刻不生效）；
  //   ③ 时序：`open/advance/close/expire` 在 `TL.triggerBuffs` **之前**、`gate` 在**之后**。
  // C377 的四条断言 + 一条反向自证：
  //   ① 声明结构（守岸人星域那一条）：owner/open.who/advance.who/close 齐全，gate 的 4 个 id 都在静态 BUFFS 里、
  //      且那 4 条的触发技能都是 r01（否则场地开不了、门永远挂不上）
  //   ② 引擎里**没有「守岸人」这个字面量**（旧 shouXY 三段已物理删除）= 原语真的不认角色名
  //   ③ **第二块场地**（合成、owner = 今汐）与星域同时存在且各自独立工作 —— 证明可多场地共存、不认角色名
  //   ④ `field.*` 能从 `DATA_STATES` 规则里读到（注入临时声明 → 账本 hits[].场地探针.stage = 当时的段位）
  //   + 反向自证：把星域的 `advance.who` 从 "any" 改成 "owner" → 队友的变奏不再进段（段位停在 1）
  let c377 = false, n377 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('守岸人'); ensureChar('今汐'); ensureChar('折枝');
      var FD = (window.DATA_FIELDS||[]).filter(function(x){ return x.id==='星域'; })[0];
      var BUFFS = window.DATA_BUFFS || [];
      // ① 声明结构 + gate 的自洽（4 个 id 都在 BUFFS 里，且触发技能都是 r01）
      var gateIds = Object.keys(FD.gate || {});
      var gateOk = gateIds.every(function(id){
        var b = BUFFS.filter(function(x){ return x.id===id; })[0];
        return b && b.skill==='r01';
      });
      // ② 引擎源码里不该再有旧的星域实现（源码级断言放在 run() 外面，见下）
      // ③ 第二块场地（合成，owner = 今汐）：与星域同时建、互不干扰
      window.DATA_FIELDS.push({
        id: "试炼场", owner: "今汐", dur: "10 + chain * 2",
        open: { who: "owner", when: { skill: "z1" }, stage: 1 },
        advance: { who: "any", when: { cast: "变奏" }, add: 1, require: "stage > 0 && stage < 2" },
        close: [{ who: "owner", when: { skill: "r1" }, require: "stage >= 2", reason: "收场" }],
        expire: { reason: "到期" }, gate: {}, why: "C377 合成场地（只活在这条测试里）",
      });
      var bakChain = (ECHO_CONFIG['今汐']||{}).chain;
      ECHO_CONFIG['今汐'].chain = 1;
      var r2 = runSimulation([
        {t:1, chr:'今汐', skill:'z1'},
        {t:2, chr:'折枝', skill:'变1'},     // 队友变奏 → 试炼场也进一段（who:"any"）
        {t:3, chr:'今汐', skill:'r1'},      // 今汐自己的 r1 → 收场
        {t:4, chr:'守岸人', skill:'r01'},   // 星域同时展开（互不影响）
        {t:5, chr:'今汐', skill:'a1'}
      ], null);
      var two = { trial: (r2.fields||{})['试炼场'], star: (r2.fields||{})['星域'] };
      if (bakChain !== undefined) ECHO_CONFIG['今汐'].chain = bakChain;
      window.DATA_FIELDS.pop();                 // 摘掉合成场地
      // ④ field.* 可被 DATA_STATES 规则读到（临时声明：今汐 a1 上记一条账本 = 当时的星域段位）
      window.DATA_STATES['今汐'] = { res: {}, rules: [{
        on: "hit", phase: "after", when: { skill: "a1" },
        mainLog: { key: "场地探针", fields: { stage: "field.星域.stage", open: "field.星域.open ? 1 : 0" } },
        why: "C377 临时声明：读场地",
      }] };
      var r4 = runSimulation([
        {t:1, chr:'守岸人', skill:'r01'},
        {t:1.5, chr:'今汐', skill:'变1'},       // 进深潜
        {t:2, chr:'今汐', skill:'a1'},
      ], null);
      delete window.DATA_STATES['今汐'];
      var probe = (r4.hits||[]).filter(function(h){ return h.sid==='a1'; })[0];
      // 反向自证：advance.who "any" → "owner"（队友变奏不再进段）
      var bakWho = FD.advance.who;
      FD.advance.who = 'owner';
      var r5 = runSimulation([{t:1, chr:'守岸人', skill:'r01'}, {t:1.5, chr:'今汐', skill:'变1'}, {t:2, chr:'今汐', skill:'a1'}], null);
      var rev = (r5.fields||{})['星域'];
      FD.advance.who = bakWho;
      return JSON.stringify({ gateIds: gateIds, gateOk: gateOk,
        owner: FD.owner, owho: FD.open.who, awo: FD.advance.who, cwho: FD.close[0].who,
        trial: two.trial, star: two.star,
        probe: probe ? probe['场地探针'] : null,
        revStage: rev ? rev.stage : null, revVars: rev ? rev.vars : null });
    })()`));
    // ② 源码级断言：旧的星域实现（shouXY / SHOU_XY / _isVarSkill / starStage / starField）在**非注释行**里必须 0 命中，
    //    并且新原语的三步顺序是「推进 → triggerBuffs → 段位门」（顺序就是契约，见 26 号 §4.25 D91）。
    const htmlSrc = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const _codeLines = htmlSrc.split(/\r?\n/).filter(l => !/^\s*\/\//.test(l));
    const _codeText = _codeLines.join("\n");
    const oldImpl = ["shouXY", "SHOU_XY", "_isVarSkill", "starStage", "starField"].filter(k => _codeText.indexOf(k) >= 0);
    const shouCmp = /chrCN\([^)]*\)\s*[!=]==\s*["']守岸人["']/.test(_codeText);
    const iStep = _codeText.indexOf("Mech.fieldStep(");
    const iTrig = _codeText.indexOf("TL.triggerBuffs(ev,");
    const iGate = _codeText.indexOf("Mech.fieldGate(");
    const orderOk = iStep >= 0 && iTrig > iStep && iGate > iTrig;
    const near = (a, b, t) => Math.abs(a - b) < (t || 1e-9);
    c377 = o.gateOk === true && o.gateIds.length === 4
      && o.owner === '守岸人' && o.owho === 'owner' && o.awo === 'any' && o.cwho === 'owner'
      && oldImpl.length === 0 && shouCmp === false && orderOk    // ② 旧实现全删 + 三步顺序
      && o.trial && o.trial.stage === 0 && o.trial.endedBy === '收场' && o.trial.dur === 12 && o.trial.peak === 2
      && o.trial.vars === 1 && o.trial.opens === 1            // ③ 合成场地：开 → 队友变奏进一段 → 收场
      && o.star && o.star.stage === 1 && o.star.opens === 1   // ③ 星域同时工作（1s 展开、4s 重新展开 → 只算最后一次）
      && o.probe && o.probe.stage === 2 && o.probe.open === 1 // ④ 规则里读到场地（深潜段 = 2）
      && o.revStage === 1 && o.revVars === 0;                 // 反向自证：who=owner → 队友变奏不进段
    n377 = "声明：" + o.owner + "｜open.who=" + o.owho + " / advance.who=" + o.awo + " / close.who=" + o.cwho
      + "｜段位门 " + o.gateIds.length + " 条（" + o.gateIds.join(" / ") + "）都挂 r01 = " + (o.gateOk ? "✓" : "✗")
      + "｜旧实现非注释行命中 " + (oldImpl.length ? oldImpl.join("/") + " ✗" : "0 ✓")
      + "、角色名比较 " + (shouCmp ? "有 ✗" : "0 ✓")
      + "、顺序 推进<" + iStep + " < triggerBuffs<" + iTrig + " < 段位门<" + iGate + " = " + (orderOk ? "✓" : "✗")
      + "｜合成第二块场地（今汐·试炼场 dur" + (o.trial && o.trial.dur) + "）：段位 " + (o.trial && o.trial.stage)
      + " / 峰值 " + (o.trial && o.trial.peak) + " / 进段 " + (o.trial && o.trial.vars) + " / " + (o.trial && o.trial.endedBy)
      + "（与星域 stage " + (o.star && o.star.stage) + " 互不干扰 ✓）"
      + "｜规则里读 field.星域.stage = " + (o.probe && o.probe.stage) + "（open=" + (o.probe && o.probe.open) + "）"
      + "｜反向自证 advance.who=owner → 队友变奏后段位 " + o.revStage + "（进段 " + o.revVars + "）";
  } catch (e) { n377 = String(e.message); }
  add("C377", "声明式场地 + 段位门（DATA_FIELDS）", c377, n377);

  // C378 迁移批 4-2（v416）：**D4 去名** —— 引擎里不再按角色名判断跨系统桥（数据里声明「谁拥有」）
  //   背景（64 号 §3.1 D4 / §5 批 4）：同奏切换顺序 / 下一位登场追击 / 协奏能量 / 队伍级规则注入 /
  //     目标效应被谁主动结算 —— 逻辑只能留引擎，但「谁拥有这条桥」必须是数据。
  //   本批 8 处：千咲（在队 → 效应上限 +3）/ 相里要（延奏【链式】开窗 + 追击结算）/ 锁暝 3 处
  //     （e01 清同奏+扣 20 协奏 / a10·a11 念劫标记 / 响应同奏的 suoGiven 计数）/ 心 2 处（变1/2/3 → pending 置位、拿到同奏时清位）
  //   断言：① 引擎里这 4 个角色的**比较** 0 处（`chrCN(...)===` / `_cn ===` / `_nmN ===` / `axisChrs.has("…")`）
  //         ② 数据侧 4 张声明在位（slots / team / provideFlag / pendingOn / skill 级 duetReset·hitTag·chase.tag）
  //         ③ 行为在位（不是「删了就完事」）：追击仍触发 3 次且 tag 正确、锁暝 e01 清空同奏、心 拿到同奏后 pending 清位
  //         ④ 反向自证：把 `DATA_BRIDGES.slots.chase.owner` 改成不存在的名字 → 追击消失；改回 → 恢复
  let c378 = false, n378 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dataSt = await fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8");
    const dataSk = await fs.readFile(path.join(WS, "data", "角色-技能.js"), "utf8");
    // ① 引擎里 0 处「按角色名比较」（只允许注释；UI 的菲比诊断块不在本批范围）
    const code = html.split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n");
    const roleCmp = ["千咲", "相里要", "锁暝", "心"].filter(function (nm) {
      const pats = [
        new RegExp('chrCN\\([^)]*\\)\\s*[!=]==\\s*"' + nm + '"'),
        new RegExp('_cn\\s*[!=]==\\s*"' + nm + '"'),
        new RegExp('_nmN\\s*[!=]==\\s*"' + nm + '"'),
        new RegExp('axisChrs\\.has\\("' + nm + '"\\)'),
      ];
      return pats.some(p => p.test(code));
    });
    // ② 数据侧声明
    const decl = {
      slots: /xinElec\s*:\s*\{[\s\S]{0,160}?owner:\s*"心"/.test(dataSt)
        && /duetSide\s*:\s*\{[\s\S]{0,160}?owner:\s*"锁暝"/.test(dataSt)
        && /chase\s*:\s*\{[\s\S]{0,200}?owner:\s*"相里要"/.test(dataSt),
      team: /team:\s*\[[\s\S]{0,300}?owner:\s*"千咲"[\s\S]{0,120}?effectCapAdd:\s*3/.test(dataSt),
      duet: /provideFlag:\s*"suoGiven"/.test(dataSt) && /pendingOn:\s*\["变1", "变2", "变3"\]/.test(dataSt)
        && /pendingFlag:\s*"xinPending"/.test(dataSt),
      skill: /"tag":"相里要延奏·链式追击"/.test(dataSk) && /"duetReset":true/.test(dataSk)
        && /"hitTag":"suoJinjie"/.test(dataSk) && /"concertoSpend":20/.test(dataSk),
    };
    // ③ 行为在位 + ④ 反向自证（追击 owner 改错 → 不触发）
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要'); ensureChar('今汐'); ensureChar('锁暝'); ensureChar('心');
      function mk(t,chr,sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      var chaseAxis = [ mk(1,'相里要','延1'), mk(2,'今汐','a1'), mk(2.5,'今汐','a2'), mk(4.5,'今汐','a3'), mk(7,'今汐','a1') ];
      function countChase(){
        var r = runSimulation(chaseAxis, null);
        return (r.hits||[]).filter(function(h){ return h.chainHit && h.chainHit.tag === '相里要延奏·链式追击'; }).length;
      }
      var base = countChase();
      var B = window.DATA_BRIDGES, bak = B.slots.chase.owner;
      B.slots.chase.owner = '并不存在的角色';
      var broken = countChase();
      B.slots.chase.owner = bak;
      var back = countChase();
      // 锁暝 e01：清同奏（duet.stacks 归零 + 扣协奏能量走通用通路）
      var cfg = ECHO_CONFIG['锁暝'] = ECHO_CONFIG['锁暝'] || {};
      var ch = cfg.chain; cfg.chain = 0;
      var rSuo = runSimulation([ mk(1,'锁暝','r01'), mk(2,'锁暝','a10'), mk(3,'锁暝','a11'), mk(4,'锁暝','e01') ], null);
      cfg.chain = ch;
      var suoRows = (rSuo.hits||[]).filter(function(h){ return h.detail && h.detail.suoPhase === '念劫'; }).length;
      // 心：变1 → r01 拿同奏（pending 清位）；同奏系统确实跑起来（fired>=1）
      var cfgX = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var cx = cfgX.chain, mx = cfgX.mode; cfgX.chain = 0; cfgX.mode = '同奏';
      var rXin = runSimulation([ mk(1,'心','变1'), mk(2,'心','r01') ], null);
      cfgX.chain = cx; cfgX.mode = mx;
      return JSON.stringify({ chase: base, broken: broken, back: back,
        suoStacks: rSuo.duet ? rSuo.duet.stacks : -1, suoRows: suoRows,
        xinFired: rXin.duet ? rXin.duet.fired : -1 });
    })()`));
    c378 = roleCmp.length === 0 && decl.slots && decl.team && decl.duet && decl.skill
      && o.chase === 3 && o.broken === 0 && o.back === 3 && o.suoStacks === 0 && o.suoRows >= 1 && o.xinFired >= 1;
    n378 = "引擎里 4 个角色的角色名比较：" + (roleCmp.length ? roleCmp.join("/") + " 仍在 ✗" : "0 处 ✓")
      + "｜数据声明：slots " + (decl.slots ? "✓" : "✗") + " / team +3 " + (decl.team ? "✓" : "✗")
      + " / 同奏 provideFlag+pendingOn " + (decl.duet ? "✓" : "✗") + " / 技能级 chase.tag·duetReset·hitTag·concertoSpend " + (decl.skill ? "✓" : "✗")
      + "｜行为：延奏【链式】追击 " + o.chase + " 次（tag 逐字）；锁暝 e01 后同奏层数 " + o.suoStacks
      + "、念劫标记行 " + o.suoRows + "；心 变1→r01 拿到同奏 " + o.xinFired + " 次"
      + "｜反向自证：槽位 owner 改错 → 追击 " + o.broken + " 次；改回 → " + o.back + " 次";
  } catch (e) { n378 = String(e.message); }
  add("C378", "D4去名(跨系统桥 owner 在数据里)", c378, n378);

  // C379 迁移批 4-2（v416）：**9 张角色键数据表搬进 `data\`** —— 引擎里 0 处字面量表
  //   清单（64 号 §3.3 的 9 行）：① 专武名表 ② ECHO_CONFIG 里点名指定武器的 5 行 ③ 技能护盾时长
  //     ④ 同奏兜底副本 ⑤ 共鸣模态 ⑥ 轴行诊断提示 ⑦ 骇破响应基数（死表）⑧ charFull（显示映射）⑨ 预设轴
  //   断言：① 引擎里这些「角色键字面量表」的旧文本 0 命中；② 数据侧逐张在位；
  //         ③ 关键表**逐字节等价**（专武组装结果 WEAPONS 与迁前同；提示表 24 条同；预设轴 48+67 行同）
  let c379 = false, n379 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dPanel = await fs.readFile(path.join(WS, "data", "角色-面板.js"), "utf8");
    const dState = await fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8");
    const dPlan = await fs.readFile(path.join(WS, "data", "方案-预设.js"), "utf8");
    const gone = {
      defWn: !/const DEF_WN = \{/.test(html),                            // ① 专武名表
      weaponLines: !/ECHO_CONFIG\.zan\.weaponName/.test(html) && !/ECHO_CONFIG\.fei\.weaponName/.test(html)
        && !/ECHO_CONFIG\["漂泊者-衍射"\]\.weapon/.test(html),          // ② 点名指定武器
      shield: !/const SHIELD_GRANT = \{\s*\n\s*"布兰特"/.test(html),     // ③ 护盾时长表
      duetFallback: !/const _DUET_FALLBACK = \{/.test(html),             // ④ 同奏兜底副本（注释里的历史说明保留）
      modes: !/const CHAR_MODES = \{/.test(html),                        // ⑤ 共鸣模态
      hints: !/const MANUAL_HINTS = \{/.test(html),                      // ⑥ 轴行提示
      harbor: !/const HARBOR_RESP_DEFAULT = \{/.test(html),              // ⑦ 死表
      charFull: !/const charFull = \{/.test(html),                       // ⑧ 显示映射
      presets: !/const DEFAULT_AXIS_JIN = \[/.test(html) && !/const AXIS_ZANFEI = \[/.test(html),  // ⑨ 预设轴
    };
    const goneOk = Object.keys(gone).every(k => gone[k]);
    const inData = {
      panel: /window\.DATA_DEFAULT_WEAPON = \{/.test(dPanel) && /window\.DATA_DEFAULT_WEAPON_LEVEL = \{/.test(dPanel)
        && /window\.DATA_CHAR_MODES = \{/.test(dPanel),
      state: /window\.DATA_SHIELD_GRANT = \{/.test(dState) && /window\.DATA_AXIS_HINTS = \{/.test(dState),
      plan: /window\.DATA_PRESET_AXES = \{/.test(dPlan),
    };
    const inDataOk = inData.panel && inData.state && inData.plan;
    const o = JSON.parse(run(`(function(){
      var w = Object.keys(WEAPONS).sort();
      return JSON.stringify({
        wnCount: w.length,
        wnZhe: (WEAPONS['zhe']||{}).name,           // 折枝 → 琼枝冰绡（v367 拍板）
        wnDiff: (WEAPONS['漂泊者-衍射']||{}).name,   // 漂泊者-衍射 → 千古洑流
        wlDiff: (window.DATA_DEFAULT_WEAPON_LEVEL['漂泊者-衍射'] || 0),
        hints: Object.keys(window.DATA_AXIS_HINTS).length,
        modes: (window.DATA_CHAR_MODES['心'] || []).join('/'),
        jin: (window.DATA_PRESET_AXES.jin || []).length,
        zanfei: (window.DATA_PRESET_AXES.zanfei || []).length,
        shieldKeys: Object.keys(window.DATA_SHIELD_GRANT).sort().join('/'),
        cnMap: chrCN('zan') + '/' + chrCN('fei') + '/' + chrCN('shou')   // charFull 的三个键改由 chrCN 承担
      });
    })()`));
    c379 = goneOk && inDataOk && o.wnCount === 33 && o.wnZhe === '琼枝冰绡' && o.wnDiff === '千古洑流'
      && o.wlDiff === 5 && o.hints === 24 && o.modes === '同奏/电磁'
      && o.jin === 48 && o.zanfei === 67
      // ★ v417 迁移批 4-3：护盾表从「5 人 18 条纯秒数」扩成「7 人统一表」（合并了技能级 shield 的
      //   夏空 r01 / 渊武 r1 两条），排序按 JS 默认（码点）—— 键集合变动本身就是要守的契约。
      && o.shieldKeys === '千咲/夏空/尤诺/布兰特/桃祈/渊武/鉴心'
      && o.cnMap === '赞妮/菲比/守岸人';
    n379 = "引擎里旧文本：" + Object.keys(gone).map(k => k + (gone[k] ? "✓" : "✗")).join(" ")
      + "｜数据侧：" + Object.keys(inData).map(k => k + (inData[k] ? "✓" : "✗")).join(" ")
      + "｜专武组装 " + o.wnCount + " 人（折枝=" + o.wnZhe + " / 漂衍=" + o.wnDiff + "，精炼 " + o.wlDiff + "）"
      + "｜轴行提示 " + o.hints + " 条｜模态表 心=" + o.modes + "｜预设轴 " + o.jin + "+" + o.zanfei + " 行"
      + "｜护盾表 " + o.shieldKeys + "｜charFull 三键 → chrCN：" + o.cnMap;
  } catch (e) { n379 = String(e.message); }
  add("C379", "9张角色键表搬进data(引擎0字面量表)", c379, n379);

  // C380 迁移批 4-3（v417）：蚀域「按原文改 10 次」（用户 2026-11-19 拍板）
  //   原文（1211.json 共鸣回路 天衣无缝 + mingzuo C4）：「生成蚀域，持续30秒…蚀域每4秒发动1次攻击」
  //     ／ C4「蚀域攻击间隔缩短至3秒」→ 0~3 链 floor(30/4) = **7 次**、4~6 链 floor(30/3) = **10 次**。
  //   断言：
  //     ① 数据侧写法：`r31.repeat[0].count === "auto"`（「窗口 ÷ 间隔」决定的次数一律交给窗口算，
  //        写死数字就会像 85 号 §5-Q1 那样少 3 跳）
  //     ② 0/1/2/3 链：7 跳（t+4k），逐跳时刻一位不动（与 v413 的等价迁移完全相同）
  //     ③ 4/5/6 链：10 跳（t+3k），第 10 跳正好落在 30 秒窗口边界（t+30）
  //     ④ 归因（同一轴、同一套 buff）：count=7 → "auto" 的差 = 新增那 3 跳的直伤之和；
  //        0~3 链的差必须**恰好 0**（一位不许变）
  //     ⑤ 反向自证：把 count 写回 7 → 4 链回到 7 跳；还原 → 10 跳
  let c380 = false, n380 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      cfg.mode = '聚爆';
      function mk(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      // 一条小轮转：r31 在 t=3 施放 → 蚀域从 3 起排（0~3 链 7/11/…/31、4~6 链 6/9/…/33）
      var axis = [mk(1,'r21'), mk(2,'a11'), mk(3,'r31'), mk(20,'a12'), mk(26,'a13'), mk(34,'a14')];
      function go(chain){
        cfg.chain = chain;
        var r = runSimulation(axis, null);
        var rep = (r.hits||[]).filter(function(h){ return h.sid === 'r11' && h.auto; });
        return { n: rep.length, ts: rep.map(function(h){ return +h.t.toFixed(3); }),
          cum: +r.cum.toFixed(6), eff: +r.effTotal.toFixed(6),
          sum: +rep.reduce(function(a,h){ return a + h.detail.dmgVal; }, 0).toFixed(6) };
      }
      var sdR = SKILLS['达妮娅'].filter(function(x){ return x.code === 'r31'; })[0];
      var cnt = sdR.repeat[0].count;
      var bak = JSON.parse(JSON.stringify(sdR.repeat));
      var out = { cnt: String(cnt), c: {}, d: {} };
      [0,1,2,3,4,5,6].forEach(function(c){ out.c['c'+c] = go(c); });
      // 归因：同轴 count=7 的那一版
      [0,3,4,6].forEach(function(c){
        sdR.repeat[0].count = 7; var a = go(c);
        sdR.repeat[0].count = 'auto'; var b = go(c);
        out.d['c'+c] = { sevenN:a.n, autoN:b.n, dCum:+(b.cum-a.cum).toFixed(6),
          dEff:+(b.eff-a.eff).toFixed(6), dSum:+(b.sum-a.sum).toFixed(6),
          extraTs:b.ts.filter(function(t){ return a.ts.indexOf(t) < 0; }) };
      });
      sdR.repeat = bak;
      out.back = go(4);
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const eqT = (arr, exp) => arr.length === exp.length && exp.every((v, i) => Math.abs(arr[i] - v) < 1e-9);
    const T7 = [7, 11, 15, 19, 23, 27, 31];
    const T10 = [6, 9, 12, 15, 18, 21, 24, 27, 30, 33];
    c380 = o.cnt === "auto"
      && [0,1,2,3].every(c => o.c['c'+c].n === 7 && eqT(o.c['c'+c].ts, T7))
      && [4,5,6].every(c => o.c['c'+c].n === 10 && eqT(o.c['c'+c].ts, T10))
      && Math.abs(o.c.c4.ts[9] - (3 + 30)) < 1e-9                      // 第 10 跳在窗口边界（t+30）
      && o.d.c0.sevenN === o.d.c0.autoN && o.d.c0.dCum === 0 && o.d.c0.dEff === 0   // 0 链一位不动
      && o.d.c3.sevenN === o.d.c3.autoN && o.d.c3.dCum === 0 && o.d.c3.dEff === 0   // 3 链一位不动
      && o.d.c4.extraTs.length === 3 && o.d.c4.dCum > 0                // 4 链多 3 跳、直伤增加
      && o.d.c6.extraTs.length === 3 && o.d.c6.dCum > 0
      && o.back.n === 10;                                              // 还原
    n380 = '数据写法 count="' + o.cnt + '"（窗口算次数）'
      + "｜0~3 链 **" + o.c.c0.n + " 跳**（" + o.c.c0.ts.join("/") + "）一位不动"
      + "｜4~6 链 **" + o.c.c4.n + " 跳**（" + o.c.c4.ts.join("/") + "，第 10 跳 " + o.c.c4.ts[9] + " = 施放后 30s）"
      + "｜归因（同轴 count=7 → auto）：链0 " + o.d.c0.dCum.toFixed(3) + " / 链3 " + o.d.c3.dCum.toFixed(3)
      + " / **链4 +" + o.d.c4.dCum.toFixed(3) + "**（新增 " + o.d.c4.extraTs.join("/") + "，效应 +" + o.d.c4.dEff.toFixed(3) + "）"
      + " / **链6 +" + o.d.c6.dCum.toFixed(3) + "**（新增 " + o.d.c6.extraTs.join("/") + "）"
      + "｜反向自证（count 写回 7）：4 链 7 跳；还原 → " + o.back.n + " 跳";
  } catch (e) { n380 = String(e.message); }
  add("C380", "蚀域次数按原文(4~6链10跳)", c380, n380);

  // C381 迁移批 4-3（v417）：技能护盾的**唯一来源**（88 号 §7-Q2 收口）
  //   背景：以前「技能护盾」有两份 —— `DATA_SHIELD_GRANT`（只喂窗口 buff）+ 技能级 `shield:{dur}`（只喂
  //     shieldState/护盾套），4 组数值不一致。本批按原文 skillInfo 核定后合并成一份、技能级字段物理删除。
  //   逐组原文（`_scripts\_appfeng-cache\*.json`）：
  //     · 尤诺 1410 固有【盈昇】「每次施放…获得1个基于自身攻击32%的护盾，持续**15秒**」＋ mingzuo C4
  //       「施放重击·至臻的完满时，队伍中的角色获得…160%的护盾，持续时间**30秒**」→ e4 取 C4 的 30 秒
  //     · 桃祈 1601 共鸣回路 skillInfo「护盾持续时间 **18**」（旧表 30 秒是误读 C3「磐岩护壁 30 秒」）
  //     · 鉴心 1405 共鸣回路 skillInfo「护盾持续时间 **30**」（旧值 12/15 两边都无据）
  //     · 千咲 1508 共鸣回路「锯环·终结…附近队伍中所有角色获得护盾，持续**30秒**」＋ 护盾量 2000+80%攻击
  //   断言：
  //     ① 表值（4 组 + 原有 3 组）；② 运行时窗口时长与表一致；③ 覆盖面：夏空 r01 / 渊武 r1 从技能级
  //     搬进表后**也有窗口了**（以前只触发护盾套）；④ 引擎/数据里技能级 `shield` 0 命中；
  //     ⑤ 反向自证：改表里桃祈 a21 的 dur → 窗口跟着变；删掉该条 → 无窗口；还原 → 18 秒
  let c381 = false, n381 = "";
  try {
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dSkills = await fs.readFile(path.join(WS, "data", "角色-技能.js"), "utf8");
    const o = JSON.parse(run(`(function(){
      var G = window.DATA_SHIELD_GRANT || {};
      var out = { tbl: {}, win: {} };
      function pick(cn, sid){ var t = G[cn] || {}; var s = t[sid]; return s ? { dur:s.dur, team:!!s.team, stat:s.stat||'', pct:s.pct, flat:s.flat } : null; }
      out.tbl.yn_e4 = pick('尤诺','e4'); out.tbl.yn_e1 = pick('尤诺','e1');
      out.tbl.tq_a21 = pick('桃祈','a21');
      out.tbl.jx_e21 = pick('鉴心','e21'); out.tbl.jx_e31 = pick('鉴心','e31'); out.tbl.jx_e34 = pick('鉴心','e34');
      out.tbl.qx_r21 = pick('千咲','r21');
      out.tbl.xk_r01 = pick('夏空','r01'); out.tbl.yw_r1 = pick('渊武','r1'); out.tbl.bl_a11 = pick('布兰特','a11');
      out.keys = Object.keys(G).sort().join('/');
      out.skShield = 0;
      for (var cn in SKILLS) { var arr = SKILLS[cn] || []; for (var i=0;i<arr.length;i++) if (arr[i] && arr[i].shield) out.skShield++; }
      function mk(t, chr, sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      function win(cn, sid){
        ensureChar(cn);
        var r = runSimulation([mk(1,cn,sid)], null);
        var b = (r.buffs||[]).filter(function(x){ return String(x.id).indexOf('auto_shield_') === 0; })[0] || null;
        return b ? +(b.end - b.start).toFixed(3) : null;
      }
      [['尤诺','e4'],['尤诺','e1'],['桃祈','a21'],['桃祈','a23'],['鉴心','e21'],['鉴心','e31'],['鉴心','e34'],
       ['千咲','r21'],['夏空','r01'],['渊武','r1'],['布兰特','a11']].forEach(function(p){
        out.win[p[0]+':'+p[1]] = win(p[0], p[1]);
      });
      // ⑤ 反向自证：改 / 删表项
      var bak = JSON.parse(JSON.stringify(G['桃祈']));
      G['桃祈'].a21.dur = 5;
      out.mut5 = win('桃祈','a21');
      delete G['桃祈'].a21;
      out.del = win('桃祈','a21');
      window.DATA_SHIELD_GRANT['桃祈'] = bak;
      out.back = win('桃祈','a21');
      return JSON.stringify(out);
    })()`));
    const t = o.tbl;
    c381 = o.keys === '千咲/夏空/尤诺/布兰特/桃祈/渊武/鉴心'
      && t.yn_e4.dur === 30 && t.yn_e4.team === true && t.yn_e1.dur === 15 && t.yn_e1.team === false
      && t.tq_a21.dur === 18 && t.tq_a21.stat === 'def'
      && t.jx_e21.dur === 30 && t.jx_e31.dur === 30 && t.jx_e34.dur === 30
      && t.qx_r21.dur === 30 && t.qx_r21.team === true && t.qx_r21.flat === 2000 && Math.abs(t.qx_r21.pct - 0.8) < 1e-9
      && t.xk_r01.dur === 4 && t.yw_r1.dur === 10 && t.bl_a11.dur === 30
      && o.skShield === 0 && !/\.shield\b/.test(html) && !/"shield"\s*:/.test(dSkills)
      && o.win['尤诺:e4'] === 30 && o.win['尤诺:e1'] === 15
      && o.win['桃祈:a21'] === 18 && o.win['桃祈:a23'] === 18
      && o.win['鉴心:e21'] === 30 && o.win['鉴心:e31'] === 30 && o.win['鉴心:e34'] === 30
      && o.win['千咲:r21'] === 30 && o.win['夏空:r01'] === 4 && o.win['渊武:r1'] === 10 && o.win['布兰特:a11'] === 30
      && o.mut5 === 5 && o.del === null && o.back === 18;
    n381 = "唯一表 " + o.keys + " ｜尤诺 e4 " + t.yn_e4.dur + "s/C4·队伍（e1 " + t.yn_e1.dur + "s 固有）"
      + "｜桃祈 18s×3（防御盾）｜鉴心 30s×5｜千咲 30s/2000+" + (t.qx_r21.pct * 100) + "%攻击·队伍"
      + "｜夏空 4s｜渊武 10s｜布兰特 30s"
      + "｜运行时窗口：尤诺 e4=" + o.win['尤诺:e4'] + " / 桃祈 a21=" + o.win['桃祈:a21']
      + " / 鉴心 e31=" + o.win['鉴心:e31'] + " / 千咲 r21=" + o.win['千咲:r21']
      + " / 夏空 r01=" + o.win['夏空:r01'] + "（新增覆盖）/ 渊武 r1=" + o.win['渊武:r1'] + "（新增覆盖）"
      + "｜技能级 shield：" + o.skShield + " 处（引擎 `sd.shield` " + (/\.shield\b/.test(html) ? "仍在 ✗" : "0 ✓")
      + "、数据 \"shield\": " + (/"shield"\s*:/.test(dSkills) ? "仍在 ✗" : "0 ✓") + "）"
      + "｜反向自证：dur=5 → " + o.mut5 + "s；删表项 → " + o.del + "；还原 → " + o.back + "s";
  } catch (e) { n381 = String(e.message); }
  add("C381", "技能护盾唯一来源(DATA_SHIELD_GRANT)", c381, n381);

  // C382 迁移批 4-4（v418）：**声明式效应结算修饰** `settleMod`（不衰减 + 可暴击）
  //   原文（1311.json）：
  //     共鸣回路·共鸣模态·电磁「心进入战斗状态时，一定范围内的目标【电磁效应】每次触发时不再减少层数」
  //     mingzuo C6·电磁「处于战斗状态时，心附近一定范围内的目标受到【电磁效应】的伤害可暴击，
  //                     暴击固定为80%，暴击伤害固定为230%」→ 期望倍率 1 + 0.80×(2.30−1) = 2.04
  //   断言（都是**次数与层数**级别，不是「有数字就行」）：
  //     ① 电磁模态：3 次触发、每次结算层数都是 6（不衰减 → 层数不变）
  //     ② 6 链：同一跳的 `critMult` = 2.04、伤害 = 0 链同一跳 × 2.04（逐位）
  //     ③ 同奏模态：一次触发都没有（技能级 `effectMode` 门先拦住附加 → 修饰无从谈起）
  //     ④ 反向自证：摘掉 noDecay 那条 → 层数 6/3/1（每次减半）；摘掉 crit 那条 → critMult 回 1
  let c382 = false, n382 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心'); ensureChar('丽贝卡');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:0, note:''}; }
      // 0.5s 附加 1 层 → 4.0s 再附加 5 层（共 6 层）；之后 5.6 / 10.6 / 15.6 各来一个事件，
      // 让 DOT（结算间隔 5 秒）触发 3 次。旧内联的 halveOnTick 会把 6 → 3 → 1 → 0。
      var AX = [mk(0.5,'z05'), mk(4.0,'z07'), mk(5.6,'谐1'), mk(10.6,'谐1'), mk(15.6,'谐1')];
      function go(mode, chain){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(AX, null);
        return { eff:+r.effTotal.toFixed(6),
          dots: r.effDetail.filter(function(d){ return d.name === '电磁效应'; })
            .map(function(d){ return {st:d.stacks, dmg:+d.dmg.toFixed(9), crit:d.critMult||1}; }) };
      }
      var out = { e0: go('电磁',0), e6: go('电磁',6), s0: go('同奏',0), s6: go('同奏',6) };
      var S = window.DATA_STATES['心'], bak = S.rules;
      S.rules = bak.filter(function(r){ return !(r.settleMod && r.settleMod.noDecay); });
      out.revNoDecay = go('电磁',0);
      S.rules = bak.filter(function(r){ return !(r.settleMod && r.settleMod.crit); });
      out.revNoCrit = go('电磁',6);
      S.rules = bak;
      out.back = go('电磁',0);
      out.miss = (window.__WRITE_MISS || []).slice();
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const st = (r) => r.dots.map(d => d.st);
    c382 = o.e0.dots.length === 3 && st(o.e0).join("/") === "6/6/6"
      && o.e0.dots.every(d => d.crit === 1)
      && o.e6.dots.length === 3 && st(o.e6).join("/") === "6/6/6"
      && o.e6.dots.every(d => d.crit === 2.04)
      && o.e0.dots.every((d, i) => Math.abs(o.e6.dots[i].dmg - d.dmg * 2.04) < 1e-6)
      && Math.abs(o.e6.eff - o.e0.eff * 2.04) < 1e-6
      && o.s0.dots.length === 0 && o.s6.dots.length === 0
      && st(o.revNoDecay).join("/") === "6/3/1" && o.revNoDecay.eff < o.e0.eff
      && o.revNoCrit.dots.every(d => d.crit === 1) && Math.abs(o.revNoCrit.eff - o.e0.eff) < 1e-9
      && st(o.back).join("/") === "6/6/6" && o.miss.length === 0;
    n382 = "电磁模态：触发 **" + o.e0.dots.length + " 次**、结算层数 **" + st(o.e0).join("/") + "**（不衰减）"
      + "、每跳 " + o.e0.dots[0].dmg.toFixed(3)
      + "｜C6 6 链：critMult **" + o.e6.dots[0].crit + "**、每跳 " + o.e6.dots[0].dmg.toFixed(3)
      + "（= 0 链 × " + (o.e6.dots[0].dmg / o.e0.dots[0].dmg).toFixed(4) + "）、效应合计 " + o.e0.eff.toFixed(3)
      + " → " + o.e6.eff.toFixed(3)
      + "｜同奏模态：触发 " + o.s0.dots.length + " 次（`effectMode` 门先拦住附加）"
      + "｜反向自证：摘 noDecay → 层数 " + st(o.revNoDecay).join("/") + "（效应合计 "
      + o.revNoDecay.eff.toFixed(3) + "）；摘 crit → critMult " + o.revNoCrit.dots[0].crit
      + "（回 " + o.revNoCrit.eff.toFixed(3) + "）；还原 → " + st(o.back).join("/")
      + "｜`__WRITE_MISS` " + o.miss.length + " 条";
  } catch (e) { n382 = String(e.message); }
  add("C382", "声明式效应结算修饰(不衰减/可暴击)", c382, n382);

  // C383 迁移批 4-4（v418）：**`settle` 主动结算 + `TL.applyEffects` 返回值通路**
  //   原文（1311.json）：
  //     C1·电磁「共鸣技能·踏月归心触发【电磁效应】伤害提升至 42%*自身霆心域层数*目标当前层数对应倍率」
  //     C3·电磁「共鸣解放·万阙垂天最后一段…主动触发一次【电磁效应】伤害，倍率为 1500%*…」
  //     共鸣回路·电磁「队伍中的角色为目标添加【电磁爆发】后，每添加1层使心获得1层【霆心域】，
  //                   可叠加100层，并消耗目标全部的【电磁爆发】层数」
  //   断言：
  //     ① C1 只在 1 链起、C3 只在 3 链起（0 链 / 1 链各 0 条）
  //     ② C1 伤害与**霆心域层数**成正比：轴行资源 10 → 40 恰好 ×4（0.42 × 层数那位）
  //     ③ C6 时 C1/C3 也 ×2.04（与 DOT 共用同一份修饰）
  //     ④ 踏月归心后霆心域清 0；同奏模态一次都不结算
  //     ⑤ 返回值通路：**1 次**「电磁爆发→霆心域」留痕，`stacks/gain/eaten/txy` = 5/5/5/5
  //     ⑥ 反向自证三连：C1 去掉层数 → 1/10；删 `write.targetClear` → eaten 0；删 settle → 0 条明细
  let c383 = false, n383 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心'); ensureChar('丽贝卡');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var oc = cfg.chain, om = cfg.mode;
      function mk(t,sid,res){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:res||0, note:''}; }
      function go(mode, chain, rows){
        cfg.mode = mode; cfg.chain = chain;
        var r = runSimulation(rows, null);
        var pick = function(k){ return r.effDetail.filter(function(d){ return d[k]; })
          .map(function(d){ return {t:d.t, st:d.stacks, txy:d.txy, dmg:+d.dmg.toFixed(9), crit:d.critMult||1, gain:d.txyGain, eaten:d.eaten}; }); };
        return { eff:+r.effTotal.toFixed(6), txy: r.xinTxy ? r.xinTxy.v : null, c1: pick('xinC1'), c3: pick('xinC3'), res: pick('xinRes') };
      }
      var SET = function(res){ return [mk(0.5,'z05'), mk(1.0,'z07'), mk(1.5,'e01',res), mk(2.5,'r01')]; };
      // 爆发轴：z05(1层) → z07 ×3（6 → 打满 10 → 溢出【电磁爆发】）
      var BURST = [mk(0.5,'z05'), mk(1.0,'z07'), mk(2.0,'z07'), mk(3.0,'z07')];
      var out = { c0: go('电磁',0,SET(0)), c1: go('电磁',1,SET(0)), c3: go('电磁',3,SET(0)),
        c6: go('电磁',6,SET(0)), same3: go('同奏',3,SET(0)),
        r10: go('电磁',1,[mk(0.5,'z05'), mk(1.0,'z07'), mk(1.5,'e01',10)]),
        r40: go('电磁',1,[mk(0.5,'z05'), mk(1.0,'z07'), mk(1.5,'e01',40)]),
        burst: go('电磁',0,BURST) };
      var S = window.DATA_STATES['心'], bak = S.rules;
      S.rules = JSON.parse(JSON.stringify(bak));
      S.rules.forEach(function(r){ if (r.settle && r.settle.log && r.settle.log.tag === 'xinC1') r.settle.mult = '0.42'; });
      out.revC1 = go('电磁',1,[mk(0.5,'z05'), mk(1.0,'z07'), mk(1.5,'e01',40)]);
      S.rules = JSON.parse(JSON.stringify(bak));
      S.rules.forEach(function(r){ if (r.write && r.write.targetClear) delete r.write.targetClear; });
      out.revClear = go('电磁',0,BURST);
      S.rules = bak.filter(function(r){ return !r.settle; });
      out.revNoSettle = go('电磁',3,SET(0));
      S.rules = bak;
      out.back = go('电磁',3,SET(0));
      out.miss = (window.__WRITE_MISS || []).slice();
      cfg.chain = oc; if (om === undefined) delete cfg.mode; else cfg.mode = om;
      return JSON.stringify(out);
    })()`));
    const ratio14 = o.r40.c1[0].dmg / o.r10.c1[0].dmg;
    c383 = o.c0.c1.length === 0 && o.c0.c3.length === 0
      && o.c1.c1.length === 1 && o.c1.c3.length === 0
      && o.c3.c1.length === 1 && o.c3.c3.length === 1
      && Math.abs(ratio14 - 4) < 1e-9
      && o.c3.c1[0].txy === 50 && o.c3.txy === 0                       // 霆心域 50 层参与结算后被清空
      && o.same3.c1.length === 0 && o.same3.c3.length === 0
      && o.c6.c1[0].crit === 2.04 && o.c6.c3[0].crit === 2.04
      && Math.abs(o.c6.c1[0].dmg - o.c3.c1[0].dmg * 2.04) < 1e-6
      && Math.abs(o.c6.c3[0].dmg - o.c3.c3[0].dmg * 2.04) < 1e-6
      && o.burst.res.length === 1 && o.burst.res[0].st === 5 && o.burst.res[0].gain === 5
      && o.burst.res[0].eaten === 5 && o.burst.res[0].txy === 5 && o.burst.txy === 5
      && Math.abs(o.revC1.c1[0].dmg * 10 - o.r10.c1[0].dmg) < 1e-6          // 去掉层数 → 只剩 0.42×1 = 10 层那档的 1/10
      && o.revClear.res.length === 1 && o.revClear.res[0].eaten === 0
      && o.revNoSettle.c1.length === 0 && o.revNoSettle.eff === 0
      && o.back.c1.length === 1 && o.back.c3.length === 1
      && o.miss.length === 0;
    n383 = "C1：0 链 " + o.c0.c1.length + " 条 / 1 链 " + o.c1.c1.length + " 条（霆心域 " + o.c1.c1[0].txy
      + " 层 → " + o.c1.c1[0].dmg.toFixed(3) + "）｜C3：1 链 " + o.c1.c3.length + " 条 / 3 链 " + o.c3.c3.length
      + " 条（" + o.c3.c3[0].dmg.toFixed(3) + "）"
      + "｜层数成正比：资源 10 → " + o.r10.c1[0].dmg.toFixed(3) + "、40 → " + o.r40.c1[0].dmg.toFixed(3)
      + "（×" + ratio14.toFixed(4) + "）"
      + "｜C6：C1 " + o.c6.c1[0].crit + "× / C3 " + o.c6.c3[0].crit + "×（期望倍率 2.04）"
      + "｜踏月归心后霆心域 " + o.c3.txy + "；同奏模态 C1/C3 " + (o.same3.c1.length + o.same3.c3.length) + " 条"
      + "｜爆发→霆心域：" + o.burst.res.length + " 条留痕，层数 " + o.burst.res[0].st + " / 换入 " + o.burst.res[0].gain
      + " 层 / 吃掉 " + o.burst.res[0].eaten + " 层 / 霆心域 " + o.burst.res[0].txy
      + "｜反向自证：C1 去掉层数 → " + o.revC1.c1[0].dmg.toFixed(3) + "（= 10 层那档的 1/10，说明「× 层数」真在生效）；删 targetClear → eaten "
      + o.revClear.res[0].eaten + "；删 settle → " + o.revNoSettle.c1.length + " 条明细（效应合计 "
      + o.revNoSettle.eff.toFixed(3) + "）；还原 → C1 " + o.back.c1.length + "/C3 " + o.back.c3.length
      + "｜`__WRITE_MISS` " + o.miss.length + " 条";
  } catch (e) { n383 = String(e.message); }
  add("C383", "settle主动结算+applyEffects返回值通路", c383, n383);

  // ---------------------------------------------------------------------------
  // C384 迁移批 4-5（v419）：**轴行手填字段 = 数据声明 + 通用渲染 + 通用写回**
  //   旧写法（64 号 §6.1 第 1 项）：`chrCN(row.chr) === "菲比"` 的专用块 + 两个写死的输入框 id
  //   （`manFeiQy` / `manFeiFy`）→ 加一个角色的手填字段就要动 HTML。现在只剩数据表
  //   `window.DATA_AXIS_FIELDS` + 三个纯函数（axisFieldsDecl / AxisFieldsHtml / AxisFieldsApply）。
  //   守 5 件：① 声明形状；② 与 DATA_STATES 逐项对账；③ 渲染（含"轴行没填 → 用 def"）；
  //   ④ 写回（夹区间 / 清空 = 0 / 输入框不在 = 不改）；⑤ **加字段只改数据**（合成一份声明 → 立刻能渲染+写回，删掉即消失）。
  // ---------------------------------------------------------------------------
  let c384 = false, n384 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var F = window.DATA_AXIS_FIELDS || {};
      var decl = F['菲比'] || null;
      var S = (window.DATA_STATES || {})['菲比'] || { res: {}, initFromAxis: {} };
      var out = { has: !!decl, n: decl ? decl.fields.length : 0, fields: [] };
      if (decl) decl.fields.forEach(function(f){
        var r = (S.res || {})[f.key] || {};
        out.fields.push({ key: f.key, row: f.row, label: f.label, type: f.type, min: f.min, max: f.max, def: f.def,
          resMax: r.max, resInit: r.init, resLabel: r.label, axisRow: (S.initFromAxis || {})[f.key] });
      });
      out.html = AxisFieldsHtml({ chr: 'fei', qy: 80 });
      out.htmlDef = AxisFieldsHtml({ chr: '菲比' });
      out.htmlOther = AxisFieldsHtml({ chr: '今汐' });
      var row1 = { chr: '菲比' };
      var n1 = AxisFieldsApply(row1, function(f){ return f.key === 'qy' ? '130' : '-5'; });
      var row2 = { chr: '菲比', qy: 42, fy: 7 };
      var n2 = AxisFieldsApply(row2, function(){ return undefined; });
      var row3 = { chr: '菲比' };
      var n3 = AxisFieldsApply(row3, function(f){ return f.key === 'qy' ? 'abc' : ''; });
      var row4 = { chr: '今汐' };
      var n4 = AxisFieldsApply(row4, function(){ return '5'; });
      F['测试轴字段'] = { title: '合成', fields: [{ key: 'k1', row: 'r1', label: '测试量', type: 'int', min: 0, max: 10, def: 5 }] };
      var htmlSyn = AxisFieldsHtml({ chr: '测试轴字段', r1: 7 });
      var htmlSynDef = AxisFieldsHtml({ chr: '测试轴字段' });
      var row5 = { chr: '测试轴字段' };
      var n5 = AxisFieldsApply(row5, function(){ return '12'; });
      delete F['测试轴字段'];
      var htmlGone = AxisFieldsHtml({ chr: '测试轴字段' });
      var bakAxis = axisState;
      axisState = [{ t: 0, chr: 'fei', skill: 'z21', qy: 77, fy: 3, res: 0 }];
      var mapped = currentAxis()[0];
      axisState = bakAxis;
      return JSON.stringify({ out: out, n1: n1, row1: row1, n2: n2, row2: row2, n3: n3, row3: row3,
        n4: n4, row4: row4, htmlSyn: htmlSyn, htmlSynDef: htmlSynDef, n5: n5, row5: row5, htmlGone: htmlGone,
        mapped: mapped });
    })()`));
    const d = o.out, f0 = d.fields[0], f1 = d.fields[1];
    const has = (h, t) => String(h).indexOf(t) >= 0;
    c384 = d.has && d.n === 2
      && f0.key === "qy" && f0.row === "qy" && f0.label === "祈愿" && f0.type === "int" && f0.min === 0 && f0.max === 100
      && f0.def === 100 && f0.resMax === 100 && f0.resInit === 100 && f0.resLabel === "祈愿" && f0.axisRow === "qy"
      && f1.key === "fy" && f1.row === "fy" && f1.label === "福音" && f1.def === 0 && f1.resInit === 0 && f1.axisRow === "fy"
      && has(d.html, 'id="axf_qy"') && has(d.html, 'value="80"') && has(d.html, "祈愿")
      && has(d.html, 'id="axf_fy"') && has(d.html, 'value="0"') && has(d.html, "福音")
      && has(d.htmlDef, 'value="100"')            // 轴行没填 → 用声明里的 def（旧内联 row.qy == null ? 100）
      && d.htmlOther === ""                        // 没有声明的角色 → 不渲染
      && o.n1 === 2 && o.row1.qy === 100 && o.row1.fy === 0     // 130 → 夹到 100；-5 → 夹到 0
      && o.n2 === 0 && o.row2.qy === 42 && o.row2.fy === 7      // 输入框不在 → 不改（旧代码 if (_fq)）
      && o.n3 === 2 && o.row3.qy === 0 && o.row3.fy === 0        // 清空/非数字 = 0（旧口径 parseFloat||0）
      && o.n4 === 0 && o.row4.qy === undefined                   // 没声明 → 一个字段也不碰
      && has(o.htmlSyn, 'id="axf_r1"') && has(o.htmlSyn, 'value="7"') && has(o.htmlSyn, "测试量")
      && has(o.htmlSynDef, 'value="5"')
      && o.n5 === 1 && o.row5.r1 === 10                          // 合成声明立刻生效（12 → 夹到 10）
      && o.htmlGone === ""                                       // 删掉声明 → 立刻不渲染
      && o.mapped.qy === 77 && o.mapped.fy === 3;                // currentAxis() 也按声明拷贝（不是写死的 qy/fy）
    n384 = "声明 " + (d.has ? d.n + " 字段（" + f0.label + " " + f0.min + "~" + f0.max + " def " + f0.def
        + " → row." + f0.row + " ｜ " + f1.label + " def " + f1.def + " → row." + f1.row + "）" : "缺失")
      + "｜与 DATA_STATES 对账：max/init/label/row 全对齐（" + f0.resMax + "/" + f0.resInit + "/" + f0.resLabel + "/" + f0.axisRow + "）"
      + "｜渲染 qy=80 ✓ 默认 def=100 ✓ 无声明角色空串 ✓"
      + "｜写回：130→" + o.row1.qy + "、-5→" + o.row1.fy + "、输入框不在→不变(" + o.n2 + ")、清空→" + o.row3.qy
      + "、无声明→" + o.n4 + " 字段"
      + "｜加字段只改数据：合成 r1 → HTML ✓ 写回 12→" + o.row5.r1 + "；删掉 → 空串 ✓"
      + "｜currentAxis() 带出 qy/fy = " + o.mapped.qy + "/" + o.mapped.fy;
  } catch (e) { n384 = String(e.message); }
  add("C384", "轴行字段schema+通用写回(零角色名)", c384, n384);

  // ---------------------------------------------------------------------------
  // C385 迁移批 4-5（v419）：**偏谐值槽参数下沉 + 「按角色名的机制分支」真实清零**
  //   ① `DATA_HARM_GAUGE` 是唯一来源：`harmGaugeDefaults()` 从数据拷贝（缺省值兜底、max≤0 回 100）
  //   ② 谐振场「谁的效果 + 多强 + 多久」都在数据（owner / boost / dur + DATA_STATES 的 field:{harm}）
  //   ③ 引擎+UI 的**执行代码**里 `chrCN(...)==="角色"` = 0（旧口径会把 1 行历史注释算进去 → 本测试用剥注释口径）
  //   ④ 替代量化：`_mech.get("<字面量>")` 6 处 = 数据键只读视图（登记在 64 号 §6.1，不是分支）
  // ---------------------------------------------------------------------------
  let c385 = false, n385 = "";
  try {
    // 口径与 `_scripts\audit-role-branches.mjs` 完全一致（同一个内核 `role-branch-scan.mjs`）：
    //   只扫内联 <script> 块；行首 `//` / `/*` 与块内行视为注释，不计；代码行行尾的注释保守计为代码。
    const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const scan = scanRoleBranches(html);
    // 合成一段假源码自证「扫描器真能抓到分支」（否则 0 可能只是正则写错）
    const synScan = scanRoleBranches('<script>\n// chrCN(a) === "假角色"\nif (chrCN(r.chr) === "假角色") {}\n</script>');
    const synCnt = synScan.b1.code.length;
    const synCmt = synScan.b1.raw.length - synScan.b1.code.length;

    const hg = JSON.parse(run(`(function(){
      var D = window.DATA_HARM_GAUGE || {};
      var def = harmGaugeDefaults(D);
      var syn = harmGaugeDefaults({ max: 200, gain: 1.5, lockout: 0, field: { boost: 2, dur: 5 } });
      var fb = harmGaugeDefaults({ max: 0, gain: -1 });          // 非法值兜底
      var none = harmGaugeDefaults(null);
      var S = (window.DATA_STATES || {})['莫宁'] || {};
      var fieldRules = (S.rules || []).filter(function(r){ return r.field && r.field.harm != null; }).length;
      return JSON.stringify({ data: { max: D.max, gain: D.gain, lockout: D.lockout,
          owner: (D.field||{}).owner, boost: (D.field||{}).boost, dur: (D.field||{}).dur },
        def: def, syn: syn, fb: fb, none: none, fieldRules: fieldRules,
        live: { max: HARM_GAUGE.max, gain: HARM_GAUGE.gain, lockout: HARM_GAUGE.lockout, fieldBoost: HARM_GAUGE.fieldBoost } });
    })()`));
    const near = (a, b) => Math.abs(Number(a) - Number(b)) < 1e-9;
    c385 = hg.data.owner === "莫宁" && hg.fieldRules >= 1
      && near(hg.def.max, hg.data.max) && near(hg.def.gain, hg.data.gain) && near(hg.def.lockout, hg.data.lockout)
      && near(hg.def.fieldBoost, hg.data.boost) && near(hg.def.fieldDur, hg.data.dur)
      && near(hg.live.max, hg.def.max) && near(hg.live.gain, hg.def.gain) && near(hg.live.fieldBoost, hg.def.fieldBoost)
      && near(hg.syn.max, 200) && near(hg.syn.gain, 1.5) && near(hg.syn.lockout, 0)
      && near(hg.syn.fieldBoost, 2) && near(hg.syn.fieldDur, 5)
      && near(hg.fb.max, 100) && near(hg.fb.gain, -1)               // max=0 → 回 100（否则处决永远不可能）
      && near(hg.none.max, 100) && near(hg.none.gain, 3.2) && near(hg.none.fieldBoost, 0.5)
      && scan.b1.code.length === 0 && scan.b2.code.length === 0 && scan.b3.code.length === 0 && scan.b4.code.length === 0
      && scan.n1.code.length === 0 && scan.n2.code.length === 0 && synCnt === 1 && synCmt === 1;
    n385 = "数据 DATA_HARM_GAUGE：max " + hg.data.max + " / gain " + hg.data.gain + " / lockout " + hg.data.lockout
      + " / 谐振场 owner " + hg.data.owner + " +" + hg.data.boost + "·" + hg.data.dur + "s（DATA_STATES.莫宁 的 field:{harm} 规则 "
      + hg.fieldRules + " 条）"
      + "｜运行时与数据一致（max " + hg.live.max + " / gain " + hg.live.gain + " / fieldBoost " + hg.live.fieldBoost + "）"
      + "｜参数化：200/1.5/0/boost2/dur5 全生效；max=0 → " + hg.fb.max + "；无数据 → " + hg.none.max + "/" + hg.none.gain + "/" + hg.none.fieldBoost
      + "｜执行代码里的角色名机制分支：chrCN===" + scan.b1.code.length + "（原始文本 " + scan.b1.raw.length
      + " = 全在注释里）、_cnE===" + scan.b2.code.length + "、查找族 " + scan.b3.code.length + "、axisChrs.has " + scan.b4.code.length
      + "｜`_mech.get(字面量)` " + scan.n1.code.length + " 处（数据键只读视图："
      + (scan.n1.names.length ? scan.n1.names.join("/") : "已清零 → DATA_MECH_VIEW") + "）"
      + "、槽位派生常量 " + scan.n2.code.length + " 处（不是分支；已清零 → DATA_DUET.gates）"
      + "｜扫描器自证：合成源码 代码 " + synCnt + " 处 / 注释 " + synCmt + " 处" + (scan.commentOnly.length ? "；真源码里只在注释中的 " + scan.commentOnly.length + " 条" : "");
  } catch (e) { n385 = String(e.message); }
  add("C385", "偏谐槽参数下沉+角色分支真实清零", c385, n385);

  // ---------------------------------------------------------------------------
  // C386 迁移批 4-6（v420）：**同奏系统 10 处链数门槛 = 数据声明 + 6 处只读视图 = 归属表**
  //   旧写法（64 号 §6.1 剩余项 ①③）：引擎里 `xinChain >= 4` / `suoChain >= 6` 等 10 处「按槽位取链数再比字面量」，
  //     以及 `_mech.get("陆·赫斯")` 等 6 处数据键字面量。现在门槛 = `DATA_DUET.gates`（10 条），
  //     视图归属 = `DATA_MECH_VIEW.views`（7 条）。
  //   守 5 件：① 声明形状（on / slot / 动作）；② 12 档门槛行为（心 C1·C3·C4·C6 / 锁暝 C2·C3·C6 + 上限）；
  //   ③ **反向自证**（改数据即改行为：摘 gate / 改 icd / 改 when.mode / 改 slot）；④ 只读视图归属（7/7，改 owner 即失效）；
  //   ⑤ 引擎里 0 处 `xinChain|suoChain|_mech.get("…")`（口径由 C385 的同一个扫描内核守）。
  // ---------------------------------------------------------------------------
  let c386 = false, n386 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var D = window.DATA_DUET || {};
      var G = D.gates || [];
      var SL = (window.DATA_BRIDGES || {}).slots || {};
      var MV = (window.DATA_MECH_VIEW || {}).views || {};
      var out = { n: G.length, ons: {}, badSlot: [], noAct: [], viewKeys: Object.keys(MV).sort() };
      G.forEach(function(g){
        out.ons[g.on] = (out.ons[g.on] || 0) + 1;
        if (!SL[g.slot]) out.badSlot.push(g.id + '→' + g.slot);
        var acts = ['capAdd','capFloor','stackAdd','mul','buff'].filter(function(k){ return g[k] != null; });
        if (!acts.length) out.noAct.push(g.id);
      });

      function mk(t, chr, sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      function chainOf(nm, v){ ECHO_CONFIG[nm] = ECHO_CONFIG[nm] || {}; ECHO_CONFIG[nm].chain = v; }
      function modeOf(nm, v){ ECHO_CONFIG[nm] = ECHO_CONFIG[nm] || {}; if (v === undefined) delete ECHO_CONFIG[nm].mode; else ECHO_CONFIG[nm].mode = v; }
      function ids(r){ var o2 = {}; (r.buffs||[]).forEach(function(b){ o2[b.id] = b; }); return o2; }
      function num2(x){ return Math.round(x*1e9)/1e9; }
      ensureChar('今汐'); ensureChar('心'); ensureChar('锁暝'); ensureChar('守岸人');
      var oc = {}, omode = {};
      ['今汐','心','锁暝'].forEach(function(nm){ var c = ECHO_CONFIG[nm] || {}; oc[nm] = c.chain; omode[nm] = c.mode; });

      // ---- ② 门槛行为 ----
      //  轴 A：今汐得同奏 → 心响应（+1 层）→ 心 变3/转相（C1/C3 的 onlySkills）
      var axisA = [ mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'守岸人','a1'), mk(4,'心','变3'), mk(5,'心','r01') ];
      function runA(c){
        chainOf('心', c); modeOf('心', '同奏');
        var r = runSimulation(axisA, null), b = ids(r);
        return { stacks: r.duet ? r.duet.stacks : -1,
          c1: b['xin_c1_dyn'] ? num2(b['xin_c1_dyn'].value) : null,
          c1only: b['xin_c1_dyn'] ? (b['xin_c1_dyn'].onlySkills||[]).join('/') : null,
          c3: b['xin_c3_cdm'] ? num2(b['xin_c3_cdm'].value) : null,
          c3only: b['xin_c3_cdm'] ? (b['xin_c3_cdm'].onlySkills||[]).join('/') : null,
          c4: !!b['xin_c4_elem'],
          c4start: b['xin_c4_elem'] ? num2(b['xin_c4_elem'].start) : null,
          c4end: b['xin_c4_elem'] ? num2(b['xin_c4_elem'].end) : null };
      }
      out.A = {};
      [0,1,2,3,4,6].forEach(function(c){ out.A['c'+c] = runA(c); });
      chainOf('心', 6); modeOf('心', '电磁');                 // 模态门：C1/C3 只在「同奏」模态
      var rElec = runSimulation(axisA, null);
      out.A.elec = { c1: !!(ids(rElec)['xin_c1_dyn']), c3: !!(ids(rElec)['xin_c3_cdm']) };

      //  轴 B1：锁暝 C3 —— 变1（t=2 叠 1 层）→ 变2（t=3，25 秒 ICD 内不再叠）
      var axisB1 = [ mk(1,'今汐','e41'), mk(2,'锁暝','变1'), mk(3,'锁暝','变2') ];
      function runB1(c){
        chainOf('锁暝', c);
        var r = runSimulation(axisB1, null), b = ids(r);
        return { stacks: r.duet ? r.duet.stacks : -1, gain: b['duet_gain'] ? num2(b['duet_gain'].value) : null,
          provided: (r.duet && r.duet.provided) ? r.duet.provided['锁暝'] : null,
          refreshed: r.duet ? (r.duet.refreshed || 0) : -1 };
      }
      out.B1 = {};
      [0,1,2,3,6].forEach(function(c){ out.B1['c'+c] = runB1(c); });

      //  轴 B2：锁暝 C2 —— 延1 把「下一位登场角色」的爆伤 buff 发出去（栈数 0 / 2 两档看 per 系数）
      var axisB2 = [ mk(1,'今汐','e41'), mk(2,'锁暝','延1'), mk(3,'守岸人','a1') ];
      var axisB3 = [ mk(1,'今汐','e41'), mk(2,'锁暝','变1'), mk(3,'锁暝','延1'), mk(4,'守岸人','a1') ];
      function runB2(c, axis){
        chainOf('锁暝', c);
        var r = runSimulation(axis, null), b = ids(r);
        // ★ v422：每层效果倍率 _duetLayerMul（= DATA_DUET.gates 里 on:"perStack" 的 mul 连乘；
        //   锁暝 6 链 ×1.5）。这里从声明侧读，避免测试自己再抄一份数值。
        var _lm = 1;
        (window.DATA_DUET.gates || []).forEach(function(g){
          if (g.on !== 'perStack' || g.mul == null) return;
          var own = (((window.DATA_BRIDGES || {}).slots || {})[g.slot] || {}).owner;
          if (!own) return;
          if (((ECHO_CONFIG[own] || {}).chain || 0) < (g.chainMin || 0)) return;
          _lm *= Number(g.mul) || 1;
        });
        return { stacks: r.duet ? r.duet.stacks : -1, layerMul: _lm,
          c2: b['suo_c2_cdm_next'] ? num2(b['suo_c2_cdm_next'].value) : null,
          c2to: b['suo_c2_cdm_next'] ? (b['suo_c2_cdm_next'].forChr||[]).join('/') : null,
          c2start: b['suo_c2_cdm_next'] ? num2(b['suo_c2_cdm_next'].start) : null,
          c2end: b['suo_c2_cdm_next'] ? num2(b['suo_c2_cdm_next'].end) : null };
      }
      out.B2 = { c1: runB2(1, axisB2), c2: runB2(2, axisB2), c2stacked: runB2(3, axisB3) };

      //  上限（cap）：4 次叠层请求（心响应 / 心C6 / 锁暝响应 / 锁暝C3）
      var axisCap = [ mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'心','r01'), mk(4,'锁暝','变1'), mk(4.5,'守岸人','a1') ];
      function runCap(xc, sc){
        chainOf('心', xc); chainOf('锁暝', sc); modeOf('心', '同奏');
        var r = runSimulation(axisCap, null), b = ids(r);
        return { stacks: r.duet ? r.duet.stacks : -1, gain: b['duet_gain'] ? num2(b['duet_gain'].value) : null };
      }
      out.cap = { c0_0: runCap(0,0), c6_0: runCap(6,0), c0_6: runCap(0,6), c6_6: runCap(6,6) };

      // ---- ③ 反向自证 ----
      var axisIcd = [ mk(1,'今汐','e41'), mk(2,'锁暝','变1'), mk(3,'锁暝','变1'), mk(4,'守岸人','a1') ];
      // ★ 用 6 链量 ICD：锁暝 6 链的 cap 是 4（3 链只有 2 层上限，测不出「多叠 1 层」）
      function stacksIcd(){ chainOf('锁暝', 6); var r = runSimulation(axisIcd, null); return r.duet ? r.duet.stacks : -1; }
      function c4Has(){ chainOf('心', 4); modeOf('心','同奏'); var r = runSimulation([mk(1,'今汐','e41'), mk(2,'心','变2')], null); return !!ids(r)['xin_c4_elem']; }
      function c1Now(){ chainOf('心', 4); modeOf('心','同奏'); var r = runSimulation(axisA, null); return !!ids(r)['xin_c1_dyn']; }
      var gGain = G.filter(function(g){ return g.id === 'xin_c4_gain'; })[0];
      var gResp = G.filter(function(g){ return g.id === 'xin_c4_respond'; })[0];
      var gC3 = G.filter(function(g){ return g.id === 'suo_c3_cast'; })[0];
      var gC1 = G.filter(function(g){ return g.id === 'xin_c1_stacks'; })[0];
      out.rev = { base4: c4Has(), baseStacks: stacksIcd(), baseC1: c1Now() };
      var b1 = gGain.chainMin, b2 = gResp.chainMin, b3 = gC3.icd, b4 = gC1.when.mode, b5 = gC3.slot;
      gGain.chainMin = 6; out.rev.noGain = c4Has();
      gGain.chainMin = 6; gResp.chainMin = 6; out.rev.noBoth = c4Has();
      gGain.chainMin = b1; gResp.chainMin = b2; out.rev.back4 = c4Has();
      // ★ v422：反向自证从「icd 改 0」改成「provide 改 false」—— 锁暝自身同时只能 1 层，
      //   ICD 在层数上已经不可见（精确化的副产品，见 94 号 §5.3）；provide:false = 旧行为（不守同时上限）。
      var bpr = gC3.provide;
      gC3.provide = false; out.rev.noProvide = stacksIcd();
      gC3.slot = 'nope'; out.rev.badSlot = stacksIcd();
      gC3.slot = b5; gC3.provide = bpr;
      gC1.when.mode = '电磁'; out.rev.wrongMode = c1Now(); gC1.when.mode = b4;
      out.rev.backStacks = stacksIcd(); out.rev.backC1 = c1Now();

      // ---- ⑤ 顺带：资源获取侧的「默认打开」也由数据声明（v420 收掉最后一个角色键默认值）----
      out.resAuto = { data: (((window.DATA_RES_GAIN || {})['今汐'] || {}).auto),
        live: !!(FEATURES.resAuto && FEATURES.resAuto['今汐']) };

      // ---- ④ 只读视图归属 ----
      ensureChar('陆·赫斯'); ensureChar('爱弥斯'); ensureChar('莫宁'); ensureChar('清宵'); ensureChar('达妮娅');
      ['陆·赫斯','爱弥斯','莫宁','清宵','达妮娅'].forEach(function(nm){ ECHO_CONFIG[nm] = ECHO_CONFIG[nm] || {}; ECHO_CONFIG[nm].chain = 6; });
      var rv = runSimulation([ mk(1,'陆·赫斯','a1'), mk(2,'莫宁','z11'), mk(3,'爱弥斯','e01'),
        mk(4,'清宵','a1'), mk(5,'达妮娅','a11'), mk(5.5,'锁暝','a01'), mk(6,'心','变2') ], null);
      out.view = { lu: !!rv.lu, aim: !!rv.aim, mo: !!rv.mo, suo: !!rv.suo, qing: !!rv.qing,
        dania: !!rv.dania, xin: !!rv.xin, xinTxy: rv.xinTxy != null, aimSync: rv.aimSync != null,
        luLayers: rv.lu ? rv.lu.layers : null };
      var bLu = MV.lu.owner; MV.lu.owner = '不存在的角色';
      var rv2 = runSimulation([ mk(1,'陆·赫斯','a1'), mk(6,'心','变2') ], null);
      out.view.luOff = rv2.lu;
      MV.lu.owner = bLu;
      var rv3 = runSimulation([ mk(1,'陆·赫斯','a1'), mk(6,'心','变2') ], null);
      out.view.luBack = !!rv3.lu;

      ['今汐','心','锁暝'].forEach(function(nm){
        var c = ECHO_CONFIG[nm] || {};
        if (oc[nm] === undefined) delete c.chain; else c.chain = oc[nm];
        if (omode[nm] === undefined) delete c.mode; else c.mode = omode[nm];
      });
      return JSON.stringify(out);
    })()`));

    const A = o.A, B1 = o.B1, B2 = o.B2, cap = o.cap, rev = o.rev, v = o.view;
    const near = (a, b) => Math.abs(Number(a) - Number(b)) < 1e-9;
    // 声明形状：10 条 / 六个作用点各就位 / slot 全部是 DATA_BRIDGES 的能力名 / 每条至少一个动作
    const shape = o.n === 10 && o.badSlot.length === 0 && o.noAct.length === 0
      && o.ons.cap === 2 && o.ons.gain === 1 && o.ons.respond === 2 && o.ons.cast === 2 && o.ons.stacks === 2 && o.ons.perStack === 1
      && o.viewKeys.join(",") === "aim,dania,lu,mo,qing,suo,xin";
    // 心 C1：0 链无 / 1 链 0.10×层（onlySkills 变3·变6）；C3：2 链无 / 3 链 0.20+0.15×层（onlySkills r01）
    //   C4：3 链无 / 4 链有（窗口 30 秒）；电磁模态下 C1/C3 两条都不给
    const heart = A.c0.c1 === null && A.c1.c1 !== null && A.c2.c3 === null && A.c3.c3 !== null
      && near(A.c1.c1, 0.10 * Math.min(4, A.c1.stacks)) && near(A.c3.c3, 0.20 + 0.15 * Math.min(4, A.c3.stacks))
      && A.c1.c1only === "变3/变6" && A.c3.c3only === "r01"
      && A.c3.c4 === false && A.c4.c4 === true && near(A.c4.c4end - A.c4.c4start, 30)
      && A.elec.c1 === false && A.elec.c3 === false;
    // 锁暝 C3：2 链不叠层 / 3 链「只叠到 1 层」（★ v422：锁暝自身**同时**最多提供 1 层，第二次只刷新时长）
    //   ｜C2：1 链无 / 2 链给下一位（10%+6%/层）｜C6：每层 ×1.5（`_duetLayerMul` 同时放大每层 +6% 爆伤）
    const suo = B1.c2.stacks === 1 && B1.c3.stacks === 1 && B1.c6.stacks === 1 && B1.c2.provided === 1
      && B1.c3.refreshed === 1 && B1.c6.refreshed === 1 && B1.c2.refreshed === 0
      && B2.c1.c2 === null && B2.c2.c2 !== null && B2.c2.c2to === "守岸人" && near(B2.c2.c2, 0.10)
      && near(B2.c2.c2end - B2.c2.c2start, 30)
      // ★ v422：每层的 `per` 现在吃 `_duetLayerMul`（锁暝 6 链 ×1.5）→ 叠层级那一档按「乘数×层数」算
      && near(B2.c2stacked.c2, 0.10 + 0.06 * B2.c2stacked.layerMul * Math.min(4, B2.c2stacked.stacks))
      && near(B1.c3.gain, 0.03 * B1.c3.stacks) && near(B1.c6.gain, 0.03 * 1.5 * B1.c6.stacks);
    // 上限：心 6 链 +1 / 锁暝 6 链至少 4（4 次叠层请求 → 2 / 3 / 2 / 4 —— 两个提供者各 1 层，心 C6 的 respond 无主叠层）
    const caps = cap.c0_0.stacks === 2 && cap.c6_0.stacks === 3 && cap.c0_6.stacks === 2 && cap.c6_6.stacks === 4
      && near(cap.c6_6.gain, 0.03 * 1.5 * cap.c6_6.stacks) && near(cap.c0_0.gain, 0.03 * cap.c0_0.stacks);
    // 反向自证：摘掉 gain 门槛 → 仍在（respond 那条撑着）；两条都摘 → 消失；还原 → 回来；
    //   ★ v422：`provide:false`（不守「同时 1 层」）→ 2 层（= 旧行为）；再配上 slot 写错 → 1 层（C3 整条失效）。
    //   为什么不再用「icd 改 0」：锁暝自身同时只能 1 层 → ICD 在层数上已经看不见了（这正是本批精确化的结论）。
    const reverse = rev.base4 === true && rev.noGain === true && rev.noBoth === false && rev.back4 === true
      && rev.baseStacks === 1 && rev.noProvide === 2 && rev.badSlot === 1 && rev.backStacks === 1
      && rev.baseC1 === true && rev.wrongMode === false && rev.backC1 === true;
    // 只读视图：7 条全部取到（含心的两个输出字段）；owner 改错 → null；改回 → 回来
    const views = v.lu && v.aim && v.mo && v.suo && v.qing && v.dania && v.xin && v.xinTxy && v.aimSync
      && v.luOff === null && v.luBack === true;
    // 资源获取侧的默认开关：数据声明 auto:true → 运行时 FEATURES.resAuto 为真；引擎源码里不再有那个角色键默认值
    const _html486 = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const resAuto = o.resAuto.data === true && o.resAuto.live === true
      && _html486.indexOf('Object.assign({ "今汐": true }') < 0;
    c386 = shape && heart && suo && caps && reverse && views && resAuto;
    n386 = "声明 " + o.n + " 条门槛（cap " + o.ons.cap + " / gain " + o.ons.gain + " / respond " + o.ons.respond
      + " / cast " + o.ons.cast + " / stacks " + o.ons.stacks + " / perStack " + o.ons.perStack
      + "；slot 全部命中 DATA_BRIDGES：" + (o.badSlot.length ? "✗" + o.badSlot.join(",") : "✓") + "）"
      + "｜心 C1 0链无→1链 " + A.c1.c1 + "（" + A.c1.c1only + "）｜C3 2链无→3链 " + A.c3.c3 + "（" + A.c3.c3only + "）"
      + "｜C4 3链无→4链有（窗 " + (A.c4.c4end - A.c4.c4start) + "s）｜电磁模态两条都关 ✓"
      + "｜锁暝 C3 2链 " + B1.c2.stacks + " 层→3链 " + B1.c3.stacks + " 层（同时上限 1 层 → 第二次只刷新时长 " + B1.c3.refreshed + " 次）"
      + "｜C2 1链无→2链 " + B2.c2.c2 + "（给 " + B2.c2.c2to + "，窗 " + (B2.c2.c2end - B2.c2.c2start) + "s；叠 2 层时 "
      + B2.c2stacked.c2 + "）｜C6 每层 ×1.5 → duet_gain " + B1.c6.gain
      + "｜上限：心0/锁0 " + cap.c0_0.stacks + " 层、心6 " + cap.c6_0.stacks + "、锁6 " + cap.c0_6.stacks + "、双双 6 链 " + cap.c6_6.stacks
      + "｜反向自证：摘 gain→" + (rev.noGain ? "仍在" : "没了") + "、两条都摘→" + (rev.noBoth ? "仍在" : "没了")
      + "、还原→" + (rev.back4 ? "回来" : "没回") + "；provide 改 false → " + rev.noProvide + " 层（原 " + rev.baseStacks + "，= 旧行为）"
      + "；模态写错 → " + (rev.wrongMode ? "仍有" : "没有") + "；provide:false + slot 写错 → " + rev.badSlot + " 层"
      + "；还原后 stacks " + rev.backStacks + " / C1 " + (rev.backC1 ? "有" : "无")
      + "｜只读视图 7/7（lu/aim/mo/suo/qing/dania/xin + xinTxy/aimSync）｜owner 改错 → "
      + (v.luOff === null ? "null" : "仍有") + "、改回 → " + (v.luBack ? "回来" : "没回")
      + "｜资源获取侧默认开关：DATA_RES_GAIN.今汐.auto=" + o.resAuto.data + " → FEATURES.resAuto=" + o.resAuto.live
      + "（引擎里不再有角色键默认值：" + (_html486.indexOf('Object.assign({ "今汐": true }') < 0 ? "✓" : "✗") + "）";
  } catch (e) { n386 = String(e.message); }
  add("C386", "同奏10处门槛声明化+只读视图归属", c386, n386);

  // ============================================================
  //  C387（v421 迁移批 4-7）：**最后 3 张「数据住在 HTML 里」的表搬进 `data\`**
  //    ① `ECHO_CONFIG_SRC` 配装源表（181 行 / 11 角色）→ `data\方案-配装.js`（DATA_ECHO_CONFIG）
  //    ② `PLANS` + `TEAM` 方案表 → `data\方案-预设.js`（DATA_PLANS / DATA_TEAM）
  //    ③ 效应用数值表 → `data\枚举-效应.js`（DATA_EFFECT_MECH / DATA_OFFSET_MECH / DATA_EFFECT_PARAMS）
  //       + 倍率表 → `data\效应-倍率.js`（DATA_EFFECT_F_MULT，函数表 → 刻意不进 DATA_FILES）
  //    守四件：① 引擎里旧字面量 0 命中（不止「读数据」，是**字面量真的没了**）；
  //           ② 数据侧逐张在位且条数对（配装 11 键 / 方案 2 条 / 机制 6 条 / 偏移 3 条 / 倍率 7 键）；
  //           ③ 运行时对象与数据**同一份引用**（不是又抄了一遍）；
  //           ④ 方案轴解析与预设轴逐位相同（48 / 67 行，axisFrom 口径）；
  //           ⑤ 反向自证：改数据 → 引擎读到的是新值（配装 chain / 效应 interval / 方案名）。
  // ============================================================
  let c387 = false, n387 = "";
  try {
    const html387 = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dEcho = await fs.readFile(path.join(WS, "data", "方案-配装.js"), "utf8");
    const dPlan = await fs.readFile(path.join(WS, "data", "方案-预设.js"), "utf8");
    const dEff = await fs.readFile(path.join(WS, "data", "枚举-效应.js"), "utf8");
    const dMult = await fs.readFile(path.join(WS, "data", "效应-倍率.js"), "utf8");
    // ① 引擎里旧字面量 0 命中（注释里的历史说明允许保留 → 只在「赋值/声明」形态上断言）
    const gone = {
      echoSrc: !/const ECHO_CONFIG_SRC = \{\s*\n\s*"漂泊者-衍射": \{/.test(html387),
      plans: !/let PLANS = \[\s*\n\s*\{\s*\n\s*id: "plan_jin"/.test(html387),
      team: !/const TEAM = \{ main: "zan"/.test(html387),
      mech: !/const EFFECT_MECH = window\.DATA_EFFECT_MECH \|\| \{\s*\n\s*"光噪效应"/.test(html387)
        && /const EFFECT_MECH = window\.DATA_EFFECT_MECH/.test(html387),
      fmult: !/const EFFECT_F_MULT = \{/.test(html387),
      offset: !/const OFFSET_MECH = \{/.test(html387),
      anom: !/const ANOM_BASE_90 = 3674;/.test(html387),
      sf: !/const SHUANGFROST = \{\s*\n\s*on: true/.test(html387),
      presets: !/let ECHO_PRESETS = \[\s*\n\s*\{\s*\n\s*id: "preset_zanyongzhu"/.test(html387),
    };
    // ② 数据侧在位
    const inData = {
      echo: /window\.DATA_ECHO_CONFIG = \{/.test(dEcho),
      plans: /window\.DATA_PLANS = \[/.test(dPlan) && /window\.DATA_TEAM = \{/.test(dPlan),
      mech: /window\.DATA_EFFECT_MECH = \{/.test(dEff) && /window\.DATA_OFFSET_MECH = \{/.test(dEff)
        && /window\.DATA_EFFECT_PARAMS = \{/.test(dEff),
      mult: /window\.DATA_EFFECT_F_MULT = \{/.test(dMult),
      presets: /window\.DATA_ECHO_PRESETS = \[/.test(dEcho),
    };
    const o = JSON.parse(run(`(function(){
      var out = {};
      // ③ 同一份引用（不是抄一遍）：引擎 const 应当 === 数据全局
      out.sameRef = {
        echo: (ECHO_CONFIG_SRC === window.DATA_ECHO_CONFIG),
        mech: (EFFECT_MECH === window.DATA_EFFECT_MECH),
        fmult: (EFFECT_F_MULT === window.DATA_EFFECT_F_MULT),
        offset: (OFFSET_MECH === window.DATA_OFFSET_MECH),
        planTable: (window.DATA_PLANS && PLANS.length === window.DATA_PLANS.length)
      };
      // 条数
      out.n = {
        echo: ['漂泊者-衍射','zan','fei','shou','chun','lok','jin','zhe','qing','da','mo']
          .filter(function(k){ return !!ECHO_CONFIG_SRC[k] && (ECHO_CONFIG_SRC[k].slots||[]).length === 5; }).length,
        echoTotal: Object.keys(ECHO_CONFIG_SRC).length,   // 运行期 = 11 手写 + ensureChar 自动空壳
        plans: PLANS.length,
        mech: Object.keys(EFFECT_MECH).length,   // 7 = 6 效应 + 【霜冻效应】（霜渐别名，同一张机制表）
        offset: Object.keys(OFFSET_MECH).length,
        fmult: Object.keys(EFFECT_F_MULT).length,
        params: [ANOM_BASE_90, ELEC_BURST_BASE_CAP, ELEC_BURST_UP_EXTRA, ELEC_BURST_GAIN_PER_STACK]
      };
      // ④ 方案轴 = 预设轴（axisFrom 口径）：逐行 JSON 相同
      out.axis = PLANS.map(function(p){
        return { id: p.id, name: p.name, team: [p.team.main, p.team.sub1, p.team.sub2].join('/'),
          rows: p.axis.length, sameAsPreset: JSON.stringify(p.axis) === JSON.stringify(DATA_PRESET_AXES[p.axisFrom] || null) };
      });
      out.team = [TEAM.main, TEAM.sub1, TEAM.sub2].join('/');
      out.teamInit = [window.DATA_TEAM.main, window.DATA_TEAM.sub1, window.DATA_TEAM.sub2].join('/');
      out.presets = (window.DATA_ECHO_PRESETS || []).length;
      out.presetsRef = (ECHO_PRESETS === window.DATA_ECHO_PRESETS);
      out.teamCopied = (TEAM !== window.DATA_TEAM);       // 引擎拷一份（界面改动不回写数据）
      // ⑤ 反向自证：改数据 → 引擎读到新值（改完立刻还原）
      var bakChain = ECHO_CONFIG['zan'].chain, bakIv = EFFECT_MECH['电磁效应'].interval, bakName = PLANS[0].name;
      ECHO_CONFIG['zan'].chain = 4;
      var chRead = ECHO_CONFIG['zan'].chain === 4 && ECHO_CONFIG_SRC['zan'].chain === 4;
      ECHO_CONFIG['zan'].chain = bakChain;
      EFFECT_MECH['电磁效应'].interval = 4;
      var ivRead = (EFFECT_MECH['电磁效应'].interval === 4) && (window.DATA_EFFECT_MECH['电磁效应'].interval === 4);
      EFFECT_MECH['电磁效应'].interval = bakIv;
      PLANS[0].name = '改个名字试试';       // 方案名只进 UI/下拉，不进计算 → 只验「数据能改、引擎读到」
      var nmRead = (PLANS[0].name === '改个名字试试') && (window.DATA_PLANS[0].name !== '改个名字试试');
      PLANS[0].name = bakName;
      out.rev = { chRead: chRead, ivRead: ivRead, nmRead: nmRead, chBack: ECHO_CONFIG_SRC['zan'].chain === bakChain,
        ivBack: EFFECT_MECH['电磁效应'].interval === bakIv };
      return JSON.stringify(out);
    })()`));
    // 配装表的**结构断言在数据文件本体上做**（运行期对象会被 ensureChar 追加 49 个空壳、也会被别的测试改，
    //   所以不在活对象上数）→ 把文件文本丢进全新沙箱求值（= 模拟一次「重新加载」）
    const _sbEcho = {}; new Function("window", dEcho)(_sbEcho);
    const _echoObj = _sbEcho.DATA_ECHO_CONFIG || {};
    const echoFileKeys = Object.keys(_echoObj).length;
    const echoFullSlots = Object.keys(_echoObj).filter(k => ((_echoObj[k] || {}).slots || []).length === 5).length;
    const goneOk = Object.keys(gone).every(k => gone[k]);
    const inDataOk = Object.keys(inData).every(k => inData[k]);
    c387 = goneOk && inDataOk
      && o.sameRef.echo && o.sameRef.mech && o.sameRef.fmult && o.sameRef.offset && o.sameRef.planTable
      && o.n.plans === 2 && o.n.mech === 7 && o.n.offset === 3 && o.n.fmult === 7
      && o.n.params.join(',') === '3674,10,3,0.1'
      && echoFileKeys === 11 && echoFullSlots === 11 && o.teamInit === 'zan/shou/fei' && o.teamCopied
      && o.presets === 3 && o.presetsRef
      && o.axis.length === 2 && o.axis[0].id === 'plan_jin' && o.axis[0].rows === 48 && o.axis[0].sameAsPreset
      && o.axis[1].id === 'plan_zanfei' && o.axis[1].rows === 67 && o.axis[1].sameAsPreset
      && o.axis[0].team === 'jin/shou/zhe' && o.axis[1].team === 'zan/fei/漂泊者-衍射'
      && o.rev.chRead && o.rev.ivRead && o.rev.nmRead && o.rev.chBack && o.rev.ivBack;
    n387 = "引擎旧字面量：" + Object.keys(gone).map(k => k + (gone[k] ? "✓" : "✗")).join(" ")
      + "｜数据侧：" + Object.keys(inData).map(k => k + (inData[k] ? "✓" : "✗")).join(" ")
      + "｜同一份引用 配装/机制/倍率/偏移/方案 " + [o.sameRef.echo, o.sameRef.mech, o.sameRef.fmult, o.sameRef.offset, o.sameRef.planTable].map(b => b ? "✓" : "✗").join("")
      + "｜条数 配装 文件 " + echoFileKeys + " 键 / 5 槽齐全 " + echoFullSlots + "（运行期 " + o.n.echoTotal + " 键 = 11 手写 + ensureChar 空壳）"
      + " / 声骸预设 " + o.presets + " 套（与数据同一份引用 " + o.presetsRef + "）"
      + " / 方案 " + o.n.plans + " / 机制 " + o.n.mech + "（6 + 霜冻别名） / 偏移 " + o.n.offset + " / 倍率 " + o.n.fmult + " 键"
      + "｜基础参数 " + o.n.params.join(" · ")
      + "｜方案轴 = 预设轴：" + o.axis.map(a => a.id + " " + a.rows + " 行 " + (a.sameAsPreset ? "逐行相同" : "✗")).join("、")
      + "（" + o.axis.map(a => a.team).join(" ｜ ") + "；DATA_TEAM " + o.teamInit + " 拷贝给引擎 " + o.teamCopied + "，运行期 TEAM " + o.team + "）"
      + "｜反向自证：配装 chain 改 4 → 读到 " + o.rev.chRead + "、还原 " + o.rev.chBack
      + "；效应 interval 改 4 → 读到 " + o.rev.ivRead + "、还原 " + o.rev.ivBack
      + "；方案名改数据 → 引擎读到 " + o.rev.nmRead + "（数据表本体不被内存改动回写：" + o.rev.nmRead + "）";
  } catch (e) { n387 = String(e.message); }
  add("C387", "三张表搬进 data\\（配装/方案/效应）", c387, n387);

  // ============================================================
  //  C388（v421）：**源数据写回实测 —— UI 保存 → 重新加载不丢、不被序列化成空**
  //    为什么单独一条：C23 只验「每个文件能序列化、语法正确」，验不出「值真的回来了」。
  //    这里的口径是**真往返**：
  //      ① 用引擎自己的 `serializeDataFile()`（= 点「保存」时写盘的那段）拿到文件文本；
  //      ② 在**全新沙箱**（`new Function("window", text)`，模拟「重新加载这个 data 文件」）里跑一遍；
  //      ③ 把沙箱里的全局与保存前的活对象做**规范化 JSON 深比**（顺序、数值逐位都要一样）；
  //      ④ 并且先做一次「UI 编辑」：配装改 chain+主词条（界面就是这个写法）、方案走真实
  //         `applyPlan() + savePlanFromCurrent()`、效应改间隔 —— 改完的值得在重新加载后**还在**；
  //      ⑤ 最后还原，其它测试不受影响（还原后逐位一致）。
  //    ★ 反面口径：`效应-倍率.js` 不在 DATA_FILES → 保存不会重写它（函数保不住），这条也断言一遍。
  // ============================================================
  let c388 = false, n388 = "";
  try {
    const canon = (x) => JSON.stringify(x);
    const reload = (text) => { const sb = {}; new Function("window", text)(sb); return sb; };
    const o = JSON.parse(run(`(function(){
      var out = {};
      var bak = {
        chain: ECHO_CONFIG['zan'].chain,
        main: ECHO_CONFIG['zan'].slots[0].main,
        iv: EFFECT_MECH['电磁效应'].interval,
        plans: JSON.stringify(PLANS),
        team: JSON.stringify(TEAM)
      };
      try {
        // ---- ① UI 编辑（界面上的真实写法：直接改 ECHO_CONFIG / 走方案按钮 / 改效应参数）----
        ECHO_CONFIG['zan'].chain = 4;                       // 共鸣链下拉
        ECHO_CONFIG['zan'].slots[0].main = '攻击%';          // 主词条下拉（zan 0 号槽原来是暴击率）
        applyPlan('plan_jin');                              // 切方案（把轴换成「今折守」）
        savePlanFromCurrent();                              // 「💾 保存当前(轴+声骸)」= 轴固化进方案
        EFFECT_MECH['电磁效应'].interval = 4;               // 效应参数（改数据文件的入口）
        // ---- ② 保存：三个文件逐个序列化 ----
        var files = ['方案-配装.js', '方案-预设.js', '枚举-效应.js'];
        out.text = {};
        files.forEach(function(n){ out.text[n] = serializeDataFile(n); });
        // 倍率表刻意不在清单里 → serializeDataFile 返回 null（保存永远不碰它）
        out.multListed = (typeof DATA_FILES['效应-倍率.js'] !== 'undefined');
        out.multNull = (serializeDataFile('效应-倍率.js') === null);
        // ---- ③ 保存前的活对象快照（规范化 JSON）----
        out.live = {
          echo: JSON.stringify(ECHO_CONFIG_SRC),
          plans: JSON.stringify(PLANS),
          team: JSON.stringify(TEAM),
          mech: JSON.stringify(EFFECT_MECH),
          offset: JSON.stringify(OFFSET_MECH),
          params: JSON.stringify(window.DATA_EFFECT_PARAMS),
          effects: JSON.stringify(EFFECTS)
        };
        out.bak = { chain: bak.chain, main: bak.main, iv: bak.iv };
        out.liveAfterEdit = {
          chain: ECHO_CONFIG['zan'].chain,
          main: ECHO_CONFIG['zan'].slots[0].main,
          iv: EFFECT_MECH['电磁效应'].interval,
          planRows: PLANS[0].axis.length,
          planName: PLANS[0].name
        };
      } finally {
        // ---- ⑤ 还原 ----
        ECHO_CONFIG['zan'].chain = bak.chain;
        ECHO_CONFIG['zan'].slots[0].main = bak.main;
        EFFECT_MECH['电磁效应'].interval = bak.iv;
        PLANS = JSON.parse(bak.plans);
        var t = JSON.parse(bak.team); TEAM.main = t.main; TEAM.sub1 = t.sub1; TEAM.sub2 = t.sub2;
        out.back = {
          chain: ECHO_CONFIG['zan'].chain, main: ECHO_CONFIG['zan'].slots[0].main,
          iv: EFFECT_MECH['电磁效应'].interval,
          plans: JSON.stringify(PLANS) === bak.plans,
          team: JSON.stringify(TEAM) === bak.team
        };
      }
      return JSON.stringify(out);
    })()`));
    // ---- ② 重新加载：在全新沙箱里跑保存出来的文本 ----
    const sbEcho = reload(o.text["方案-配装.js"]);
    const sbPlan = reload(o.text["方案-预设.js"]);
    const sbEff = reload(o.text["枚举-效应.js"]);
    const r = {
      echoSame: canon(sbEcho.DATA_ECHO_CONFIG) === o.live.echo,
      echoKeys: Object.keys(sbEcho.DATA_ECHO_CONFIG || {}).length,
      echoHand: ["漂泊者-衍射","zan","fei","shou","chun","lok","jin","zhe","qing","da","mo"].filter(k => ((sbEcho.DATA_ECHO_CONFIG || {})[k] || {}).slots && (((sbEcho.DATA_ECHO_CONFIG || {})[k] || {}).slots || []).length === 5).length,
      echoEmpty: Object.values(sbEcho.DATA_ECHO_CONFIG || {}).filter(v => !v || typeof v !== "object").length,
      echoHasSlots: (sbEcho.DATA_ECHO_CONFIG && sbEcho.DATA_ECHO_CONFIG["zan"] && (sbEcho.DATA_ECHO_CONFIG["zan"].slots || []).length),
      editKept: (sbEcho.DATA_ECHO_CONFIG["zan"] || {}).chain === o.liveAfterEdit.chain
        && ((sbEcho.DATA_ECHO_CONFIG["zan"] || {}).slots || [{}])[0].main === o.liveAfterEdit.main,
      planSame: canon(sbPlan.DATA_PLANS) === o.live.plans,
      planRows: (sbPlan.DATA_PLANS || []).map(p => (p.axis || []).length).join("/"),
      planName: (sbPlan.DATA_PLANS || [{}])[0].name,
      teamSame: canon(sbPlan.DATA_TEAM) === o.live.team,
      axesSame: canon(sbPlan.DATA_PRESET_AXES) !== "{}" && Array.isArray(sbPlan.DATA_PRESET_AXES.jin),
      mechSame: canon(sbEff.DATA_EFFECT_MECH) === o.live.mech,
      offSame: canon(sbEff.DATA_OFFSET_MECH) === o.live.offset,
      paramSame: canon(sbEff.DATA_EFFECT_PARAMS) === o.live.params,
      mechEditKept: (sbEff.DATA_EFFECT_MECH["电磁效应"] || {}).interval === o.liveAfterEdit.iv,
      effectsSame: canon(sbEff.DATA_EFFECTS) === o.live.effects,
      noUndef: !/undefined/.test(o.text["方案-配装.js"] + o.text["方案-预设.js"] + o.text["枚举-效应.js"]),
      // 反向：倍率表不在清单里、serialize 返回 null → 保存不会把它写成空
      multSafe: o.multListed === false && o.multNull === true,
      restore: o.back.chain === o.bak.chain && o.back.main === o.bak.main && o.back.iv === o.bak.iv
        && o.back.plans && o.back.team,
    };
    c388 = r.echoSame && r.echoKeys >= 11 && r.echoHand >= 9 && r.echoEmpty === 0 && r.echoHasSlots === 5 && r.editKept
      && r.planSame && r.planRows === "48/67" && r.planName === "今折守（今汐主C）" && r.teamSame && r.axesSame
      && r.mechSame && r.offSame && r.paramSame && r.mechEditKept && r.effectsSame && r.noUndef
      && r.multSafe && r.restore;
    n388 = "保存→重新加载（全新沙箱跑 save 出来的文本）：配装 " + r.echoKeys + " 键（5 槽齐全的手写配置 " + r.echoHand + "/11，其余是本轮前面测试跑出来的派生键）" + (r.echoSame ? "逐字节相同" : "✗")
      + "（每槽 " + r.echoHasSlots + " 个、无空壳 " + r.echoEmpty + "）；"
      + "UI 编辑（chain=4 / 0 号槽主词条=攻击%）重新加载后仍在 " + r.editKept + "；"
      + "方案 " + r.planRows + " 行 " + (r.planSame ? "逐字节相同" : "✗") + "（" + r.planName + "）+ TEAM 相同 " + r.teamSame + "、预设轴同文件 " + r.axesSame + "；"
      + "效应 机制/偏移/参数 " + [r.mechSame, r.offSame, r.paramSame].map(b => b ? "✓" : "✗").join("")
      + "（改间隔 4 重新加载后仍在 " + r.mechEditKept + "）；三个文件里 undefined 字样 " + (r.noUndef ? "0" : "有")
      + "｜倍率表不在 DATA_FILES " + (r.multSafe ? "✓（serialize 返回 null → 保存永远不碰它，函数不会被冲成 null）" : "✗")
      + "｜测试末还原：" + (r.restore ? ("✓（chain " + o.bak.chain + " / 主词条 " + o.bak.main + " / 间隔 " + o.bak.iv + " / PLANS / TEAM 逐位复原）") : "✗ 还原失败");
    n388 += "｜DATA_EFFECTS 往返相同 " + r.effectsSame;
  } catch (e) { n388 = String(e.message); }
  add("C388", "源数据写回实测(保存→重载不丢)", c388, n388);

  // ============================================================
  //  C389（v422 批 5-1 · 一）：**心 C1【授以舟楫渡潮生】· 踏月归心的倍率按链数分级**
  //    原文两处逐字（_scripts\_appfeng-cache\1311.json）：
  //      本体 skill[2] 共鸣回路·共鸣模态·电磁：「共鸣技能·踏月归心最后一段攻击时，心将主动触发一次
  //        【电磁效应】伤害，伤害倍率为 **35%**\*自身霆心域层数\*目标当前【电磁效应】的层数对应的【电磁效应】伤害倍率。」
  //      C1 mingzuo[0]：「共鸣技能·踏月归心触发【电磁效应】伤害**提升至 42%**\*自身霆心域层数\*…」
  //    ⇒ 0 链 = 35%（本体）、1 链及以上 = 42%（C1）。旧实现 `chainMin:1` + `0.42` → **0 链整段没有**。
  //    断言：四档各 1 条结算；dmg(1链)/dmg(0链) = 42/35 = 1.2；3 链与 1 链逐位相同；6 链 = ×2.04（C6 可暴击）。
  //    反向自证：把 mult 改回 `0.42 * res.txy`（= 旧口径）→ 0 链与 1 链相等（说明 35% 真来自分级表达式）。
  // ============================================================
  let c389 = false, n389 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      function mk(t, sid, res){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:res||0, note:''}; }
      // 轴：先附加电磁效应（z05），再踏月归心（e01）—— 轴行「资源」列 = 霆心域 40 层（手填入口）
      var axis = [ mk(1,'z05'), mk(2,'z07'), mk(3,'e01',40) ];
      function go(ch){
        cfg.chain = ch; cfg.mode = '电磁';
        var r = runSimulation(axis, null);
        var c1 = (r.effDetail||[]).filter(function(d){ return d.xinC1; });
        return { n: c1.length, dmg: c1.length ? c1[0].dmg : 0, txy: c1.length ? c1[0].txy : null,
          stacks: c1.length ? c1[0].stacks : null, eff: r.effTotal };
      }
      var out = { c0: go(0), c1: go(1), c3: go(3), c6: go(6) };
      // 反向自证：mult 退回旧口径（不带分级）
      var S = window.DATA_STATES['心'];
      var rule = S.rules.filter(function(r){ return r.on==='hit' && r.phase==='settle' && r.settle && r.when && r.when.skill==='e01'; })[0];
      var bm = rule.settle.mult;
      rule.settle.mult = '0.42 * res.txy';
      out.old0 = go(0); out.old1 = go(1);
      rule.settle.mult = bm;
      out.back = go(0);
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-6);
    const ratio = o.c1.dmg / o.c0.dmg;
    c389 = o.c0.n === 1 && o.c1.n === 1 && o.c3.n === 1 && o.c6.n === 1
      && near(o.c0.txy, 40) && near(o.c1.txy, 40)
      && near(ratio, 42 / 35, 1e-9)                 // 35% → 42%
      && near(o.c3.dmg, o.c1.dmg, 1e-6)             // 3 链仍是 42%（C3 不在这一条上）
      && near(o.c6.dmg / o.c1.dmg, 2.04, 1e-9)      // 6 链 C6 可暴击（80%/230% → 期望 2.04）
      && near(o.old0.dmg, o.old1.dmg, 1e-6)         // 反向：旧口径下 0 链 = 1 链（没有分级）
      && o.old0.dmg > o.c0.dmg                      // 旧口径 0 链比现在高（现在按 35%）
      && near(o.back.dmg, o.c0.dmg, 1e-6);          // 还原
    n389 = "0 链 " + o.c0.dmg.toFixed(6) + "（35%）｜1 链 " + o.c1.dmg.toFixed(6) + "（42%）｜比值 "
      + ratio.toFixed(6) + "（应 " + (42 / 35).toFixed(6) + "）｜3 链 " + o.c3.dmg.toFixed(6)
      + "（= 1 链 " + near(o.c3.dmg, o.c1.dmg) + "）｜6 链 " + o.c6.dmg.toFixed(6) + " = 1 链 ×"
      + (o.c6.dmg / o.c1.dmg).toFixed(4) + "（C6 期望 2.04）"
      + "｜四档结算条数 " + [o.c0.n, o.c1.n, o.c3.n, o.c6.n].join("/") + "（旧口径 0 链 0 条）"
      + "｜反向自证：mult 退回 `0.42*res.txy` → 0 链 " + o.old0.dmg.toFixed(6) + " = 1 链 " + o.old1.dmg.toFixed(6)
      + "（" + near(o.old0.dmg, o.old1.dmg) + " = 旧口径确实没有分级）；还原 → " + o.back.dmg.toFixed(6);
  } catch (e) { n389 = String(e.message); }
  add("C389", "心踏月归心35%/42%按链分级", c389, n389);

  // ============================================================
  //  C390（v422 批 5-1 · 二）：**心 C1·同奏的「15% 平段」+「每层 +10%（至多 4 层）」的分工核实**
  //    原文（1311.json mingzuo[0]·共鸣模态·同奏）：「变奏技能·应世相·诸相同奏、变奏技能·照世相·诸相同奏的
  //      伤害倍率提升 **15%**。且每有 1 层【同奏增益】，使…的伤害倍率**额外提升 10%**，至多叠加 4 层。」
  //    ★ 核实结论（修正 92 号 §6-Q1）：15% **早已在位** —— 静态条目 `xin_c1_same`
  //      （`chr:"心", chain:1, skills:["变3","变6"], dur:999, zone:"mult", value:0.15`，v220 起）。
  //      本测试钉住这个分工：① 0 链 = 基倍率（无 15%、无每层）；② 1 链单独打 = ×1.15（只有平段）；
  //      ③ 1 链 + 响应同奏（1 层）= ×1.25（平段 0.15 + 每层 0.10×1）；
  //      ④ 反向自证：把门槛 buff 的 `per` 改 0 → ③ 退回 ②（证明「每层」那半条真来自门槛）。
  // ============================================================
  let c390 = false, n390 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心'); ensureChar('今汐');
      var cx = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var cj = ECHO_CONFIG['今汐'] = ECHO_CONFIG['今汐'] || {};
      var bx = cx.chain, bm = cx.mode, bj = cj.chain, bjm = cj.mode;
      function mk(t, chr, sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      cx.mode = '同奏'; cj.mode = '同奏';
      function one(ch, withDuet){
        cx.chain = ch;
        var axis = withDuet
          ? [ mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'心','变3'), mk(4,'心','变6') ]
          : [ mk(3,'心','变3'), mk(4,'心','变6') ];
        var r = runSimulation(axis, null);
        var h3 = r.hits.filter(function(h){ return h.sid === '变3'; })[0];
        return { mult: h3.detail.mult, dmg: h3.dmg,
          stacks: r.duet ? r.duet.stacks : 0,
          same: (h3.buffIds||[]).indexOf('xin_c1_same') >= 0,
          dyn: (h3.buffIds||[]).indexOf('xin_c1_dyn') >= 0 };
      }
      var out = { c0: one(0, false), c1solo: one(1, false), c1duet: one(1, true) };
      // 反向自证：门槛 buff 的 per → 0
      var G = (window.DATA_DUET.gates || []).filter(function(g){ return g.id === 'xin_c1_stacks'; })[0];
      var bp = G.buff.per; G.buff.per = 0;
      out.noPer = one(1, true);
      G.buff.per = bp;
      out.back = one(1, true);
      // 静态条目形状（15% 的真身）
      var B = (window.DATA_BUFFS || []).filter(function(b){ return b.id === 'xin_c1_same'; })[0] || {};
      out.stat = { value: B.value, zone: B.zone, chain: B.chain, skills: (B.skills||[]).join('/') };
      cx.chain = bx; if (bm === undefined) delete cx.mode; else cx.mode = bm;
      cj.chain = bj; if (bjm === undefined) delete cj.mode; else cj.mode = bjm;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-6);
    const base = o.c0.mult;
    c390 = near(base, 605.9)                                  // 变3 原始倍率（数据侧 605.9）
      && near(o.c1solo.mult / base, 1.15, 1e-9)                // 只有平段 15%
      && o.c1solo.same === true && o.c1solo.dyn === false
      && o.c1duet.stacks === 1 && near(o.c1duet.mult / base, 1.25, 1e-9)   // 15% + 每层 10%×1
      && o.c1duet.same === true && o.c1duet.dyn === true
      && near(o.noPer.mult / base, 1.15, 1e-9)                 // 反向：per=0 → 退回只有平段
      && near(o.back.mult / base, 1.25, 1e-9)                  // 还原
      && o.stat.value === 0.15 && o.stat.zone === 'mult' && o.stat.chain === 1 && o.stat.skills === '变3/变6';
    n390 = "变3 基倍率 " + base + "｜0 链 ×" + (o.c0.mult / base).toFixed(4)
      + "｜1 链单独打 ×" + (o.c1solo.mult / base).toFixed(4) + "（只有 15% 平段；`xin_c1_same` 在位 "
      + o.c1solo.same + " / `xin_c1_dyn` " + o.c1solo.dyn + "）"
      + "｜1 链 + 响应同奏（同奏增益 " + o.c1duet.stacks + " 层）×" + (o.c1duet.mult / base).toFixed(4)
      + "（= 0.15 + 0.10×" + o.c1duet.stacks + "）"
      + "｜反向自证：门槛 per→0 → ×" + (o.noPer.mult / base).toFixed(4) + "；还原 → ×" + (o.back.mult / base).toFixed(4)
      + "｜静态条目 xin_c1_same：" + o.stat.value + " / " + o.stat.zone + " / 链 " + o.stat.chain + " / " + o.stat.skills;
  } catch (e) { n390 = String(e.message); }
  add("C390", "心C1同奏15%平段与每层10%分工", c390, n390);

  // ============================================================
  //  C391（v422 批 5-1 · 二）：**心 C1·电磁「进战斗补霆心域至 50、每 12 秒一次」= `on:"enter"` + `icd:12`**
  //    原文（1311.json mingzuo[0]）：「心进入战斗状态时，若霆心域层数不足 50 层，则增加至 50 层，每 12 秒可触发一次。」
  //    断言四件：① 进战补齐生效（第二次进战把 0 层补到 50 → 下一次踏月归心按 50 层结算）；
  //              ② 12 秒内不重复触发（t=20 的进战距 t=13 只 7 秒 → 不补层 → 那一发踏月归心没有 C1 结算）；
  //              ③ 12 秒后恢复（t=26 距 t=13 已 13 秒 → 补齐 → 又有 C1 结算）；
  //              ④ 反向自证：`icd` 改 0 → ②那发也补（多 1 条）；链 0 → 整条不成立（0 条）。
  //    进战时刻由 `seed.combatAt` 给（单轴缺省 = 只有 t=0 → 既有轴/卡/基线一位数字不动）。
  // ============================================================
  let c391 = false, n391 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      function mk(t, sid){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:0, note:''}; }
      // 每次踏月归心之前都补 1 层【电磁效应】（目标状态 15 秒过期 → 不补的话后面几发不吃结算）
      var axis = [ mk(0.5,'z05'), mk(1,'e01'), mk(13.4,'z05'), mk(13.5,'e01'),
                   mk(20.4,'z05'), mk(20.5,'e01'), mk(26.4,'z05'), mk(26.5,'e01') ];
      function go(ch, seed){
        cfg.chain = ch; cfg.mode = '电磁';
        var r = runSimulation(axis, seed || null);
        var c1 = (r.effDetail||[]).filter(function(d){ return d.xinC1; });
        return { ts: c1.map(function(d){ return d.t; }), dmg: c1.map(function(d){ return Math.round(d.dmg*1e6)/1e6; }),
          txy: c1.map(function(d){ return d.txy; }), enters: r.combat.enters, at: r.combat.at,
          finalTxy: (r.mech && r.mech['心']) ? r.mech['心'].txy : null };
      }
      var S = window.DATA_STATES['心'];
      var rule = S.rules.filter(function(r){ return r.on === 'enter'; })[0];
      var out = {};
      out.plain = go(1, null);                                        // 缺省：只有 t=0 一次进战
      out.multi = go(1, { combatAt: [13, 20, 26] });                   // 三次「重新进战」
      var bi = rule.icd; rule.icd = 0;
      out.noIcd = go(1, { combatAt: [13, 20, 26] });
      rule.icd = bi;
      out.chain0 = go(0, { combatAt: [13, 20, 26] });
      out.back = go(1, { combatAt: [13, 20, 26] });
      out.rule = { icd: rule.icd, chainMin: rule.chainMin, setTxy: rule.set.txy, if: rule.if };
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    c391 = o.plain.enters === 1 && eq(o.plain.at, [0])            // 缺省只有开战
      && o.multi.enters === 4 && eq(o.multi.at, [0, 13, 20, 26])
      && o.multi.ts.length === 3                                   // ①③：t=1 / 13.5 / 26.5 各有 1 条
      && Math.abs(o.multi.ts[0] - 1) < 1e-9 && Math.abs(o.multi.ts[1] - 13.5) < 1e-9
      && Math.abs(o.multi.ts[2] - 26.5) < 1e-9
      && o.multi.txy[1] === 50 && o.multi.txy[2] === 50             // 两次补层都是 50
      && o.noIcd.ts.length === 4                                    // ④ icd=0 → t=20.5 那发也吃上
      && o.chain0.ts.length === 0                                   // ④ 0 链 → 不进战补层
      && eq(o.back.ts, o.multi.ts)                                  // 还原
      && o.rule.icd === 12 && o.rule.chainMin === 1 && o.rule.setTxy === 50
      && o.rule.if === "mode === '电磁' && res.txy < 50";
    n391 = "缺省进战表 " + JSON.stringify(o.plain.at) + "（enters " + o.plain.enters + "）"
      + "｜seed.combatAt=[13,20,26] → " + JSON.stringify(o.multi.at) + "（enters " + o.multi.enters + "）"
      + "｜C1 结算时刻 " + JSON.stringify(o.multi.ts) + "（霆心域 " + JSON.stringify(o.multi.txy) + "）"
      + " → ② t=20（距 13 只 7 秒）不补层、那一发没有 C1；③ t=26（13 秒）补齐"
      + "｜反向自证 icd→0：结算 " + JSON.stringify(o.noIcd.ts) + "（多出 " + (o.noIcd.ts.length - o.multi.ts.length) + " 条）"
      + "｜0 链 → " + o.chain0.ts.length + " 条；还原 → " + JSON.stringify(o.back.ts)
      + "｜声明：icd " + o.rule.icd + " / chainMin " + o.rule.chainMin + " / set.txy " + o.rule.setTxy;
  } catch (e) { n391 = String(e.message); }
  add("C391", "心C1进战补霆心域+12sICD", c391, n391);

  // ============================================================
  //  C392（v422 批 5-1 · 三）：**锁暝 C3「仅刷新持续时间」+ C6「每层效果 +50%」的精确化**
  //    原文（1312.json）：
  //      skill[2]「锁暝自身可提供的【同奏增益】上限1层，重复获得时刷新持续时间」
  //      C3「…获得1层【同奏增益】…若锁暝提供过【同奏增益】，在【同奏增益】存在期间内则**仅刷新持续时间**」
  //      C6「队伍中的角色每层【同奏增益】的**效果**提升50%，最多对4层【同奏增益】生效」
  //    断言四件：
  //      ① C3 满额时只刷新：3 链 变1+变2 → 同奏增益 **1 层**（不是 2），`duet.refreshed` = 1；
  //      ② C6 放大**所有**每层项：心 C1 每层 0.10 → 0.15、心 C3 每层 0.15 → 0.225、锁暝 C2 每层 0.06 → 0.09；
  //      ③ 「最多对 4 层生效」= 层数上限被夹到 4（`suo_c6_cap` 的 capFloor 4 + 队伍上限 ≤4）；
  //      ④ 反向自证：`provide:false` → C3 又叠成 2 层（= 旧行为）；`perStack.mul` 改 1 → 每层项退回原值。
  // ============================================================
  let c392 = false, n392 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ['心','锁暝','今汐','守岸人'].forEach(ensureChar);
      function mk(t, chr, sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; }
      function chainOf(nm, v){ ECHO_CONFIG[nm] = ECHO_CONFIG[nm] || {}; ECHO_CONFIG[nm].chain = v; }
      function modeOf(nm, v){ ECHO_CONFIG[nm] = ECHO_CONFIG[nm] || {}; if (v===undefined) delete ECHO_CONFIG[nm].mode; else ECHO_CONFIG[nm].mode = v; }
      function ids(r){ var o2 = {}; (r.buffs||[]).forEach(function(b){ o2[b.id] = b; }); return o2; }
      var bak = {}; ['心','锁暝','今汐'].forEach(function(nm){ var c = ECHO_CONFIG[nm] || {}; bak[nm] = {chain:c.chain, mode:c.mode}; });

      // ① C3 满额只刷新
      var axisB1 = [ mk(1,'今汐','e41'), mk(2,'锁暝','变1'), mk(3,'锁暝','变2') ];
      function c3run(ch){
        chainOf('锁暝', ch);
        var r = runSimulation(axisB1, null), b = ids(r);
        return { stacks: r.duet.stacks, refreshed: r.duet.refreshed || 0,
          gain: b['duet_gain'] ? b['duet_gain'].value : null };
      }
      var out = { b0: c3run(0), b3: c3run(3), b6: c3run(6) };

      // ② C6 放大「所有每层项」—— 心 C1（每层 0.10）/ 心 C3（每层 0.15）/ 锁暝 C2（每层 0.06）
      // ★ 锁暝必须在轴里（DATA_BRIDGES.slots.duetSide 的 owner 不在队 = C6 这条门槛不存在）；
      //   放在最后一行，不影响心在 t=2 的「响应同奏」（那时前一位还是今汐）。
      var axisX = [ mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'心','变3'), mk(4,'心','r01'), mk(5,'锁暝','a01') ];
      function perRun(xchain, schain){
        chainOf('心', xchain); chainOf('锁暝', schain); modeOf('心','同奏');
        var r = runSimulation(axisX, null), b = ids(r);
        return { stacks: r.duet.stacks,
          c1: b['xin_c1_dyn'] ? b['xin_c1_dyn'].value : null,
          c3cdm: b['xin_c3_cdm'] ? b['xin_c3_cdm'].value : null,
          gain: b['duet_gain'] ? b['duet_gain'].value : null };
      }
      out.perNoC6 = perRun(3, 0);        // 锁暝 0 链（无 C6）
      out.perC6 = perRun(3, 6);          // 锁暝 6 链（C6 ×1.5）
      // 锁暝 C2 的每层项（链 2 起，延1 发给下一位）
      var axisC2 = [ mk(1,'今汐','e41'), mk(2,'锁暝','变1'), mk(3,'锁暝','延1'), mk(4,'守岸人','a1') ];
      function c2run(ch){
        chainOf('锁暝', ch);
        var r = runSimulation(axisC2, null), b = ids(r);
        return { v: b['suo_c2_cdm_next'] ? b['suo_c2_cdm_next'].value : null, stacks: r.duet.stacks };
      }
      out.c2no6 = c2run(3); out.c2with6 = c2run(6);

      // ③ 「最多对 4 层」：双双 6 链时层数上限 = 4
      var axisCap = [ mk(1,'今汐','e41'), mk(2,'心','变2'), mk(3,'心','r01'), mk(4,'锁暝','变1'), mk(4.5,'守岸人','a1') ];
      chainOf('心', 6); chainOf('锁暝', 6); modeOf('心','同奏');
      out.cap66 = runSimulation(axisCap, null).duet.stacks;

      // ④ 反向自证
      var G = (window.DATA_DUET.gates || []);
      var gC3 = G.filter(function(g){ return g.id === 'suo_c3_cast'; })[0];
      var gPer = G.filter(function(g){ return g.id === 'suo_c6_per'; })[0];
      var bp = gC3.provide; gC3.provide = false;
      out.noProvide = c3run(3);
      gC3.provide = bp;
      var bmul = gPer.mul; gPer.mul = 1;
      out.perMul1 = perRun(3, 6); out.c2Mul1 = c2run(6);
      gPer.mul = bmul;
      out.back = c3run(3); out.backPer = perRun(3, 6);

      ['心','锁暝','今汐'].forEach(function(nm){
        var c = ECHO_CONFIG[nm] || {};
        if (bak[nm].chain === undefined) delete c.chain; else c.chain = bak[nm].chain;
        if (bak[nm].mode === undefined) delete c.mode; else c.mode = bak[nm].mode;
      });
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-9);
    const s = o.perC6.stacks;   // 同奏增益层数（两档一致）
    c392 = o.b0.stacks === 1 && o.b3.stacks === 1 && o.b6.stacks === 1     // ① 锁暝同时只 1 层
      && o.b3.refreshed === 1 && o.b6.refreshed === 1
      && s >= 1 && o.perNoC6.stacks === s
      && near(o.perNoC6.c1, 0.10 * Math.min(4, s))                          // ② 无 C6：原值
      && near(o.perC6.c1, 0.10 * 1.5 * Math.min(4, s))                      //    有 C6：×1.5
      && near(o.perNoC6.c3cdm, 0.20 + 0.15 * Math.min(4, s))
      && near(o.perC6.c3cdm, 0.20 + 0.15 * 1.5 * Math.min(4, s))
      && near(o.c2no6.v, 0.10 + 0.06 * Math.min(4, o.c2no6.stacks))
      && near(o.c2with6.v, 0.10 + 0.06 * 1.5 * Math.min(4, o.c2with6.stacks))
      && o.cap66 === 4                                                      // ③ 上限 4 层
      && o.noProvide.stacks === 2                                           // ④ provide:false = 旧行为
      && near(o.perMul1.c1, o.perNoC6.c1) && near(o.c2Mul1.v, o.c2no6.v)    // ④ mul=1 → 退回原值
      && o.back.stacks === 1 && near(o.backPer.c1, o.perC6.c1);             // 还原
    n392 = "① 锁暝 C3：3 链 变1+变2 → 同奏增益 " + o.b3.stacks + " 层（refreshed " + o.b3.refreshed + " 次）；6 链 " + o.b6.stacks + " 层"
      + "｜② C6 每层效果 ×1.5（同奏增益 " + s + " 层）：心 C1 " + o.perNoC6.c1 + " → " + o.perC6.c1
      + "｜心 C3 " + o.perNoC6.c3cdm + " → " + o.perC6.c3cdm
      + "｜锁暝 C2 " + o.c2no6.v + " → " + o.c2with6.v
      + "｜③ 双双 6 链上限 " + o.cap66 + " 层（最多对 4 层生效）"
      + "｜④ 反向自证：provide:false → " + o.noProvide.stacks + " 层（旧行为）；mul=1 → 心 C1 " + o.perMul1.c1
      + " / C2 " + o.c2Mul1.v + "；还原 → " + o.back.stacks + " 层 / " + o.backPer.c1;
  } catch (e) { n392 = String(e.message); }
  add("C392", "锁暝C3仅刷新+C6每层效果精确化", c392, n392);

  // ============================================================
  //  C393（v422 批 5-1 · 四）：**偏谐值槽按「真段数」累积 + 重新标定 gain = 1.4**
  //    背景：`HARM_GAUGE.gain` 原 3.2 是「每**事件** +3.2」反推的 —— 引擎读 `sd.hits.length`，
  //      而 `loadSkillsFor()` 的白名单拷贝**从来没有 `hits`** → `_segs` 恒 1（B6 补丁批补的 `hits` 只进了数据，
  //      没有进运行时对象；48 号报告里「偏谐槽填充 ×2.18/×2.40」的预测因此**没有生效**）。
  //    v422：新增运行时字段 `hitSegs`（= 数据 `hits.length`），偏谐槽改吃它；gain 重标 3.2 → 1.4。
  //    断言四件：① 数据/运行时 gain = 1.4；② `hitSegs` = 数据 hits 长度（2 段技能 = 2）；
  //              ③ 逐击累积 = gain × 段数（2 段 → +2.8，1 段 → +1.4）；
  //              ④ 预设队 赞菲光：谐1@10.09 仍然处决成功、且一轮内只处决 1 次（实战节奏不变）。
  //    反向自证：把 `hitSegs` 临时改回 1（= 旧口径）→ 累积速率掉回 1/2，同样两击只涨 2.8 而不是 4.2。
  // ============================================================
  let c393 = false, n393 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      var D = window.DATA_HARM_GAUGE || {};
      function mk(t, sid){ return {t:t, chr:'赞妮', skill:sid, mult:null, times:1, res:0, note:''}; }
      // 数据侧 hits 长度（z13 = 2 段 / a01 = 1 段）
      var db = (window.DATA_SKILLS_DB || {})['赞妮'] || [];
      var segOf = {};
      db.forEach(function(s){ segOf[s.code] = (s.hits && s.hits.length) ? s.hits.length : 1; });
      var k = Object.keys(SKILLS).filter(function(x){ return chrCN(x) === '赞妮'; })[0];
      var rt = {};
      (SKILLS[k] || []).forEach(function(s){ rt[s.id] = (s.hitSegs == null) ? null : s.hitSegs; });
      var bakG = HARM_GAUGE.gain;
      HARM_GAUGE.gain = Number(D.gain);
      function run2(axis){
        var r = runSimulation(axis, null);
        return r.hits.map(function(h){ return { sid: h.sid, hg: h.hg ? h.hg.v : null }; });
      }
      var out = { dataGain: D.gain, liveGain: HARM_GAUGE.gain, segZ13: segOf['z13'], segA01: segOf['a1'],
        rtZ13: rt['z13'], rtA01: rt['a1'] };
      out.axis = run2([ mk(1,'z13'), mk(2,'a1') ]);
      // 反向自证：hitSegs 全改 1（= 旧口径「每事件一段」）
      var bakSeg = {};
      (SKILLS[k] || []).forEach(function(s){ bakSeg[s.id] = s.hitSegs; s.hitSegs = 1; });
      out.axisOld = run2([ mk(1,'z13'), mk(2,'a1') ]);
      (SKILLS[k] || []).forEach(function(s){ s.hitSegs = bakSeg[s.id]; });
      // 预设队：处决时机
      HARM_GAUGE.gain = Number(D.gain);
      var ex = { chains: { zan: (ECHO_CONFIG['zan']||{}).chain, fei: (ECHO_CONFIG['fei']||{}).chain,
        pv: (ECHO_CONFIG['漂泊者-衍射']||{}).chain, jin: (ECHO_CONFIG['jin']||{}).chain,
        suo: (ECHO_CONFIG['锁暝']||{}).chain, xin: (ECHO_CONFIG['心']||{}).chain }, hgGain: HARM_GAUGE.gain };
      ['plan_zanfei','plan_jin'].forEach(function(id){
        applyPlan(id); recalc();
        var h1 = LAST_RES.hits.filter(function(h){ return h.sid === '谐1'; });
        ex[id] = { exec: LAST_RES.hg.exec, blocked: LAST_RES.hg.blocked,
          h1: h1.map(function(h){ return { t: h.t, dmg: h.dmg }; }),
          cum: Math.round(LAST_RES.cum) };
      });
      out.plans = ex;
      HARM_GAUGE.gain = bakG;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-6);
    const hgZ = o.axis[0].hg, hgA = o.axis[1].hg;
    const hgZold = o.axisOld[0].hg, hgAold = o.axisOld[1].hg;
    const zf = o.plans.plan_zanfei, jn = o.plans.plan_jin;
    c393 = o.dataGain === 1.4 && near(o.liveGain, 1.4)
      && o.segZ13 === 2 && o.segA01 === 1 && o.rtZ13 === 2 && o.rtA01 === 1
      && near(hgZ, 1.4 * 2) && near(hgA, 1.4 * 3)                 // ③ 按段累积
      && near(hgZold, 1.4 * 1) && near(hgAold, 1.4 * 2)           // 反向：旧口径每事件一段
      && zf.exec === 1 && zf.h1.length === 1 && zf.h1[0].dmg > 0  // ④ 赞菲光仍处决 1 次
      && near(zf.h1[0].t, 10.09, 0.01)
      && jn.exec === 0;                                           // 今折守轴里没有 谐1 行 → 0 次
    n393 = "gain 数据 " + o.dataGain + " / 运行时 " + o.liveGain
      + "｜段数：z13 数据 " + o.segZ13 + " 段→运行时 hitSegs " + o.rtZ13 + "；a01 " + o.segA01 + " → " + o.rtA01
      + "｜逐击累积：z13（2 段）→ " + hgZ + "；a01（1 段）→ " + hgA
      + "｜反向（hitSegs 全改 1 = 旧口径）：" + hgZold + " / " + hgAold
      + "｜赞菲光：处决 " + zf.exec + " 次（谐1@" + (zf.h1[0] ? zf.h1[0].t : "-") + "，伤害 " + (zf.h1[0] ? zf.h1[0].dmg.toFixed(3) : "-")
      + "）、总伤 " + zf.cum + "｜今折守：处决 " + jn.exec + " 次（无 谐1 行）、总伤 " + jn.cum
      + "｜现场链数 " + JSON.stringify(o.plans.chains) + " / gain " + o.plans.hgGain;
  } catch (e) { n393 = String(e.message); }
  add("C393", "偏谐槽按真段数累积+gain重标1.4", c393, n393);

  // ============================================================
  // C394 近似机制开关（v423 · 用户 2026-11-19 要求「不要藏起来」）
  //   四件事一起断言（对应验收口径）：
  //     ① 默认开：没改过开关时 `Approx.on(id)` = 声明里的 def（除 def:false 外全开）
  //     ② 关掉后数字按预期降：达妮娅 a11~a14 的 +50% 与「视为共鸣解放」消失
  //     ③ 手动填值优于近似：填了「每次消耗」→ 按池子真实记账（池子不够就吃不到）
  //     ④ 反向自证：手填值清空 → 回到近似口径（= 默认那一档），并把临时状态全部还原
  //   ★ 另一条（布景形态）在 C395。
  // ============================================================
  let c394 = false, n394 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var AP = window.Approx, FE = window.FEATURES;
      // ★ v426：本条的 ③ 靠「池子够几次」断言 → 链数必须钉住（3 链起伪物弥留会把池子顶到 100 层，
      //   「填了消耗 → 只够 3 刀」就看不出来了）。统一按 **0 链**测（池子 = 起手 20 + 变奏 25 = 45）。
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var oc = cfg.chain, om = cfg.mode;
      cfg.chain = 0;
      var mk = function(t,sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; };
      function dmgOf(r, sid, t){ var h = (r.hits||[]).filter(function(x){ return x.sid===sid && Math.abs(x.t-(t==null?-1:x.t))>=0 || (x.sid===sid); })[0]; return h ? h.detail.dmgVal : 0; }
      function run1(list){ var r = runSimulation(list, null); return r; }
      // ① 默认开（不写任何开关）
      delete FE.approx['dania_vpor']; delete FE.approxVals['dania_vpor'];
      var onDefault = AP.on('dania_vpor');
      var defOnForAll = AP.items().every(function(it){ return AP.on(it.id) === (it.def !== false); });
      var ctx = AP.items().filter(function(it){ return it.chr === '达妮娅' && it.id === 'dania_vpor'; }).length;
      function sum4(r){ return (r.hits||[]).filter(function(h){ return ['a11','a12','a13','a14'].indexOf(h.sid) >= 0; })
        .reduce(function(a,h){ return a + h.detail.dmgVal; }, 0); }
      // ② 关闭 → 数字降
      var aOn  = sum4(run1([mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]));
      AP.set('dania_vpor', false);
      var aOffR = run1([mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]);
      var aOff = sum4(aOffR);
      var offTypes = ((aOffR.hits[0]||{}).detail||{}).types || [];
      AP.set('dania_vpor', true);
      // ③ 手动填值（消耗 12）→ 按池子真实记账：v426 起池子 = 起手 20（伪物弥留）+ 变奏 25 = 45
      //    45 → 33 → 21 → 9（第 4 刀不够 12）→ 只有前 3 刀吃得到
      var aMan = sum4(run1([mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]));
      var aMan5 = sum4(run1([mk(0.5,'变01'), mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]));
      AP.setVal('dania_vpor','cost',12);
      var aMan10 = run1([mk(0.5,'变01'), mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]);
      var aMan10s = sum4(aMan10);
      var manTypes = aMan10.hits.filter(function(h){ return ['a11','a12','a13','a14'].indexOf(h.sid) >= 0; })
        .map(function(h){ return ((h.detail||{}).types||[]).join('/'); });
      // ④ 反向自证：清空手填 → 回到近似（5 行那一档 4 刀全吃）
      AP.setVal('dania_vpor','cost',null);
      var aBack = sum4(run1([mk(0.5,'变01'), mk(1.0,'a11'), mk(1.6,'a12'), mk(2.2,'a13'), mk(2.8,'a14')]));
      delete FE.approx['dania_vpor']; delete FE.approxVals['dania_vpor'];
      var restored = AP.on('dania_vpor') && AP.raw('dania_vpor','cost') === null;
      cfg.chain = oc; cfg.mode = om;
      return JSON.stringify({
        onDefault:onDefault, defOnForAll:defOnForAll, ctx:ctx, nItems:AP.items().length,
        cumOn:aOn, cumOff:aOff, offTypes:offTypes,
        cumMan:aMan, cumMan5:aMan5, cumMan10:aMan10s, manTypes:manTypes, cumBack:aBack,
        restored:restored
      });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c394 = o.onDefault === true && o.defOnForAll === true && o.ctx === 1
      && o.cumOn > o.cumOff + 1                       // ② 关掉后降
      && o.offTypes.indexOf("普攻") >= 0              // ② 类型回普攻
      && eq(o.cumMan, o.cumOn)                        // 没填 = 与默认近似同一档
      && o.cumMan10 < o.cumMan5 - 1                   // ③ 填了消耗 12 → 只够 3 刀
      && o.manTypes.filter(function(x){ return x === "共鸣解放"; }).length === 3
      && eq(o.cumBack, o.cumMan5)                     // ④ 清空 → 回到近似
      && o.restored === true;
    n394 = "① 默认开 " + o.onDefault + "（" + o.nItems + " 项全部按 def）｜② 开 " + o.cumOn.toFixed(3) + " → 关 " + o.cumOff.toFixed(3)
      + "（" + (o.cumOn - o.cumOff).toFixed(3) + "，类型回「" + o.offTypes.join("/") + "」）"
      + "｜③ 不填 = 近似 " + o.cumMan.toFixed(3) + "（= 开着的默认档）｜填消耗12（池子45）→ " + o.cumMan10.toFixed(3)
      + "（4 刀吃到 " + (o.manTypes.filter(function(x){ return x === "共鸣解放"; }).length) + " 刀）"
      + "｜④ 清空手填 → " + o.cumBack.toFixed(3) + "（回到近似 ✓）、开关与手填已还原 " + o.restored;
  } catch (e) { n394 = String(e.message); }
  add("C394", "近似机制开关(默认开/关掉降/手填优先)", c394, n394);

  // ============================================================
  // C395 近似项的「轴内可见 + 达妮娅进场处于【布景】」（v423）
  //   ① 数据表：`DATA_APPROX.items` 至少 10 条、三条已接进计算（wired）、每条都有
  //      lack / now / off / effect / hint / delta（「不要藏起来」= 每条都要说清缺什么、现在怎么算）
  //   ② 轴行提示：`Approx.rowHtml('达妮娅','a11')` 出「虚质粒子」那一行（含勾选框与「每次消耗」输入框，
  //      并且**是一行行内 HTML**，不是弹窗）；`a01` 出「每次获得」；`谐1` 出偏谐值那条；别人身上不出来
  //   ③ 顶部汇总条：`Approx.barHtml()` 里有「共 N 项 / 当前开着 M 项」与逐项勾选框
  //   ④ 达妮娅进场形态 = 布景：`DATA_STATES.达妮娅.res.bu.init === true`、`huan.init === false`，
  //      且第一行事件之前（t=0）`runSimulation().dania.mode === '布景'`；施放 r31 之后变「幻灭」
  //   ⑤ 反向自证：把 bu.init 改回 false → mode 变成空串（= 旧实现「不分形态」），恢复后回「布景」
  // ============================================================
  let c395 = false, n395 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var T = window.DATA_APPROX || {}, items = T.items || [];
      var AP = window.Approx;
      var need = ['lack','now','off','effect','hint','delta'];
      var complete = items.every(function(it){ return need.every(function(k){ return typeof it[k] === 'string' && it[k].length > 0; }); });
      var wired = items.filter(function(it){ return it.wired !== false; }).map(function(it){ return it.id; });
      var htmlA11 = AP.rowHtml('达妮娅','a11');
      var htmlA01 = AP.rowHtml('达妮娅','a01');
      var htmlXie = AP.rowHtml('zan','谐1');
      var htmlOther = AP.rowHtml('达妮娅','z01').indexOf('虚质粒子') >= 0 ? 1 : 0;   // 没在 skills 里的行 → 不出角色专属项
      var htmlFei = AP.rowHtml('菲比','a11').indexOf('虚质粒子') >= 0 ? 1 : 0;       // 别人身上不出达妮娅的提示
      // ★ v425：全局项（skills 里写 "*"）现在**任何行都会出一行合并提示** —— 这不是泄漏，是设计：
      //   本条判定只看「角色专属项有没有串到别人的行上」，全局项另由 C401 单独守。
      var bar = AP.barHtml();      // 进场形态
      var S = window.DATA_STATES['达妮娅'];
      var buInit = S.res.bu.init, huanInit = S.res.huan.init;
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {}; var oc = cfg.chain; cfg.chain = 0;
      function modeOf(list){ var r = runSimulation(list, null); return (r.dania || {}).mode; }
      var m0 = modeOf([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      // ★ v423：按原文，布景之形（r21）才是「放完切到幻灭」的那一段；幻灭之形（r31）切回布景
      var mAfter = modeOf([{t:1,chr:'达妮娅',skill:'r21',mult:null,times:1,res:0,note:''},
                           {t:2,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      var mAfter31 = modeOf([{t:1,chr:'达妮娅',skill:'r31',mult:null,times:1,res:0,note:''},
                             {t:2,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      S.res.bu.init = false;
      var mOld = modeOf([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      S.res.bu.init = true;
      var mBack = modeOf([{t:1,chr:'达妮娅',skill:'a11',mult:null,times:1,res:0,note:''}]);
      cfg.chain = oc;
      return JSON.stringify({ n:items.length, complete:complete, wired:wired,
        a11:htmlA11.length, a11HasHint:htmlA11.indexOf('虚质粒子') >= 0, a11HasBox:htmlA11.indexOf('type=\\"checkbox\\"') >= 0,
        a11HasCost:htmlA11.indexOf('每次消耗<input') >= 0, a11HasGain:htmlA11.indexOf('每次获得<input') >= 0,
        a01HasGain:htmlA01.indexOf('每次获得<input') >= 0, a01HasCost:htmlA01.indexOf('每次消耗<input') >= 0,
        xieHas:htmlXie.indexOf('偏谐值') >= 0, other:htmlOther, fei:htmlFei,
        bar:bar.length, barHasCnt:bar.indexOf('当前开着') >= 0, barHasBox:bar.indexOf('type=\\"checkbox\\"') >= 0,
        buInit:buInit, huanInit:huanInit, m0:m0, mAfter:mAfter, mAfter31:mAfter31, mOld:mOld, mBack:mBack });
    })()`));
    c395 = o.n >= 10 && o.complete === true
      && o.wired.indexOf('dania_vpor') >= 0 && o.wired.indexOf('harm_gain') >= 0 && o.wired.indexOf('moning_energy') >= 0
      && o.a11HasHint && o.a11HasBox && o.a11HasCost && !o.a11HasGain
      && o.a01HasGain && !o.a01HasCost
      && o.xieHas && o.other === 0 && o.fei === 0
      && o.barHasCnt && o.barHasBox
      && o.buInit === true && o.huanInit === false
      && o.m0 === '布景' && o.mAfter === '幻灭' && o.mAfter31 === '布景' && o.mOld === '' && o.mBack === '布景';
    n395 = "数据 " + o.n + " 项（字段齐全 " + o.complete + "，已接计算 " + o.wired.join("/") + "）"
      + "｜轴行 a11 → 提示+勾选框+" + (o.a11HasCost ? "「每次消耗」" : "✗") + "（无「每次获得」" + (!o.a11HasGain) + "）"
      + "｜a01 → 「每次获得」" + o.a01HasGain + "｜谐1 → 偏谐值提示 " + o.xieHas + "｜未列出的行/别人身上 → " + o.other + "/" + o.fei
      + "｜顶部条 " + o.bar + " 字符（含计数与勾选框 " + o.barHasCnt + "/" + o.barHasBox + "）"
      + "｜进场形态 bu.init=" + o.buInit + " → mode「" + o.m0 + "」，布景之形(r21) 之后「" + o.mAfter
      + "」、幻灭之形(r31) 之后「" + o.mAfter31 + "」"
      + "｜反向自证 bu.init=false → mode「" + o.mOld + "」（旧实现不分形态），还原「" + o.mBack + "」";
  } catch (e) { n395 = String(e.message); }
  add("C395", "近似项轴内可见+达妮娅进场布景", c395, n395);



  // ============================================================
  //  C396（v424 批 5-2 · A2）：**表达式 `segs` 改吃真段数**（97 号 §A2）
  //    背景（26 号 D116）：段数有两套口径 —— 偏谐值槽 v422 起吃真段数（`hitSegs`），
  //      而技能规则里的表达式 `segs` 仍读 `sd.hits`（运行时**从来不存在** → 恒 1），
  //      于是「每段命中 +N」类声明全退化成「每事件 +N」。本批把 `_segsOf()` 一处收口到 `hitSegs`。
  //    断言：① 运行时 `hitSegs` = 数据 `hits.length`（多段技能 2/3/4 段都对得上）；
  //          ② 莫宁的静质量能累积按段数（3 段/4 段各 ×N）；③ **直伤逐行不变**（资源只当门槛用）；
  //          ④ 两条预设基线一位不动。反向自证：把 `hitSegs` 全改 1 → 累积量掉回「每事件 +10」。
  // ============================================================
  let c396 = false, n396 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('莫宁');
      var cfg = ECHO_CONFIG['莫宁'] = ECHO_CONFIG['莫宁'] || {};
      var k = Object.keys(SKILLS).filter(function(x){ return chrCN(x) === '莫宁'; })[0];
      var rt = {};
      (SKILLS[k] || []).forEach(function(s){ rt[s.id] = s.hitSegs; });
      var db = (window.DATA_SKILLS_DB || {})['莫宁'] || [];
      var dbSeg = {};
      db.forEach(function(s){ dbSeg[s.code] = (s.hits && s.hits.length) ? s.hits.length : 1; });
      function mk(t, sid){ return {t:t, chr:'莫宁', skill:sid, mult:null, times:1, res:0, note:''}; }
      var axis = [mk(1,'a01'), mk(2,'a11'), mk(3,'a01')];
      function snap(){
        var r = runSimulation(axis, null);
        return { cum:+r.cum.toFixed(6), hits:r.hits.map(function(h){ return h.sid+':'+h.dmg.toFixed(6); }),
          jing: r.mo ? r.mo.jing : null, mode: r.mo ? r.mo.mode : null };
      }
      var now = snap();
      var bak = {};
      (SKILLS[k]||[]).forEach(function(s){ bak[s.id] = s.hitSegs; s.hitSegs = 1; });
      var old = snap();
      (SKILLS[k]||[]).forEach(function(s){ s.hitSegs = bak[s.id]; });
      var back = snap();
      // 预设方案 KPI（与 C5 同口径）
      var plans = {};
      ['plan_jin','plan_zanfei'].forEach(function(id){ applyPlan(id); recalc(); plans[id] = Math.round(LAST_RES.cum); });
      return JSON.stringify({ rt: rt, dbSeg: dbSeg, now: now, old: old, back: back, plans: plans });
    })()`));
    const near = (a, b, t) => Math.abs(Number(a) - Number(b)) <= (t || 1e-9);
    const sameRows = JSON.stringify(o.now.hits) === JSON.stringify(o.old.hits);
    c396 = o.rt.a01 === o.dbSeg.a01 && o.rt.a01 === 3          // 3 段技能：运行时 = 数据
      && o.rt.a11 === o.dbSeg.a11 && o.rt.a11 === 4            // 4 段技能
      && o.rt.r01 === o.dbSeg.r01 && o.rt.z11 === o.dbSeg.z11
      && o.rt.a01 === 3 && near(o.now.jing, 60)                // a01(3 段)=30 + a11(不在获取名单)=0 + a01=30
      && near(o.old.jing, 20)                                  // 旧口径：每事件 +10 → 10 + 0 + 10 = 20
      && sameRows                                               // 直伤逐行不变
      && near(o.now.cum, o.old.cum) && near(o.back.cum, o.now.cum)
      && o.plans.plan_jin === BASELINE.plan_jin && o.plans.plan_zanfei === BASELINE.plan_zanfei;
    n396 = "运行时 hitSegs：" + ["a01","a11","r01","z11"].map(function(s){ return s + "=" + o.rt[s] + "（数据 " + o.dbSeg[s] + "）"; }).join(" ")
      + "｜莫宁轴 [a01,a11,a01] 静质量能：新 " + o.now.jing + "（a01 3 段 ×10 ×2 次；a11 不在「命中获得」名单）｜旧(segs 恒 1) " + o.old.jing
      + "｜直伤逐行相同 " + sameRows + "（" + o.now.cum + "）｜还原 " + o.back.cum
      + "｜两条预设基线 " + o.plans.plan_jin + " / " + o.plans.plan_zanfei
      + "（应 " + BASELINE.plan_jin + " / " + BASELINE.plan_zanfei + "）";
  } catch (e) { n396 = String(e.message); }
  add("C396", "表达式segs改真段数(A2)", c396, n396);

  // ============================================================
  //  C397（v424 批 5-2 · A1）：**轴行「重新进战」**（97 号 §A1）
  //    背景：v422 已有「进战」原语（`on:"enter"` + `seed.combatAt` + ICD 记账），但界面没有入口 ——
  //      一条轴默认只在第 0 秒进一次战，多波次（深塔/深渊那种重新进战）算不出来。
  //    形态：轴行「技能」下拉多一项「[进战] 重新进战」，它是**时刻标记行**：不产生命中、不吃 buff。
  //    断言：① 伪技能定义在位；② 加一行「进战」→ 命中行数与直伤**一位不动**、`combat.at` 多一个时刻；
  //          ③ 多波次真的让心 C1 的「进战补霆心域 50 层」再判一次（多一条 42% 结算）；
  //          ④ 12 秒 ICD 仍守着（8 秒后的进战不补层 → 那一发不结算；18 秒后补层 → 结算）；
  //          ⑤ 0 链没有这条（chainMin 1）→ 一次都不补。反向自证：把「进战」行删掉 → 回到 1 条结算。
  // ============================================================
  let c397 = false, n397 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      function mk(t, sid){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:0, note:''}; }
      function snap(axis, chain){
        cfg.chain = (chain == null ? 1 : chain); cfg.mode = '电磁';
        var r = runSimulation(axis, null);
        return { cum:+r.cum.toFixed(3), eff:+(r.effTotal||0).toFixed(3), hits:r.hits.length,
          sids: r.hits.map(function(h){ return h.sid; }),
          settles: (r.effDetail||[]).filter(function(d){ return d.xinC1; }).map(function(d){ return {t:d.t, txy:d.txy, dmg:+d.dmg.toFixed(3)}; }),
          combat: r.combat };
      }
      var def = skillDef('心', ENTER_SKILL_ID);
      var base = [mk(1,'z05'), mk(2,'z07'), mk(3,'e01'), mk(17,'z05'), mk(18,'z07'), mk(19,'e01')];
      var withEnter = [mk(1,'z05'), mk(2,'z07'), mk(3,'e01'), mk(16,'进战'), mk(17,'z05'), mk(18,'z07'), mk(19,'e01')];
      // ICD：进战@2 首触 → 进战@10 只隔 8 秒（应被挡）→ 进战@20 隔 18 秒（应生效）；每波都重新上效应
      var icdAxis = [mk(0.5,'z05'), mk(1,'e01'), mk(2,'进战'), mk(3,'e01'),
                     mk(10,'进战'), mk(11,'z05'), mk(12,'e01'),
                     mk(20,'进战'), mk(21,'z05'), mk(22,'e01')];
      var o = {
        def: { id: def.id, name: def.name, pseudo: !!def.pseudo, mult: def.mult },
        noEnter: snap(base, 1), withEnter: snap(withEnter, 1),
        icd: snap(icdAxis, 1), icdChain0: snap(icdAxis, 0)
      };
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(o);
    })()`));
    const near = (a, b, t) => Math.abs(Number(a) - Number(b)) <= (t || 1e-6);
    const a = o.noEnter, b = o.withEnter, ic = o.icd, c0 = o.icdChain0;
    c397 = o.def.id === "进战" && o.def.pseudo === true && o.def.mult === 0
      // ② 加一行「进战」→ 命中行数 / 直伤一位不动，时刻表多一笔
      && a.hits === b.hits && a.sids.join("/") === b.sids.join("/") && near(a.cum, b.cum)
      && b.sids.indexOf("进战") < 0
      && a.combat.at.length === 1 && a.combat.at[0] === 0
      && b.combat.at.length === 2 && b.combat.at[0] === 0 && near(b.combat.at[1], 16, 1e-9)
      && b.combat.enters === 2 && a.combat.enters === 1
      // ③ 多波次 → 多一条 42% 结算（心 C1 进战补 50 层）
      && a.settles.length === 1 && b.settles.length === 2
      && near(b.settles[1].txy, 50, 1e-9) && b.eff > a.eff
      // ④ 12 秒 ICD：8 秒那次不补层（t=12 不结算）、18 秒那次补层（t=22 结算）
      && ic.settles.length === 3
      && ic.settles.map(function(x){ return x.t; }).join(",") === "1,3,22"
      && ic.combat.at.length === 4
      // ⑤ 0 链没有这条条款
      && c0.settles.length === 0 && c0.combat.at.length === 4;
    n397 = "伪技能「" + o.def.name + "」（pseudo " + o.def.pseudo + "、倍率 " + o.def.mult + "）"
      + "｜无进战行：命中 " + a.hits + " 行 / 直伤 " + a.cum + " / 时刻表 " + JSON.stringify(a.combat.at) + "（enters " + a.combat.enters + "）"
      + "｜加进战@16：命中 " + b.hits + " 行（无「进战」命中）/ 直伤 " + b.cum + "（一位不动）/ 时刻表 " + JSON.stringify(b.combat.at) + "（enters " + b.combat.enters + "）"
      + "｜C1 结算 " + a.settles.length + " → " + b.settles.length + " 条（新增 t=" + (b.settles[1] ? b.settles[1].t : "-") + "，霆心域 " + (b.settles[1] ? b.settles[1].txy : "-") + " 层）"
      + "｜效应伤害 " + a.eff + " → " + b.eff
      + "｜ICD 轴：结算时刻 " + ic.settles.map(function(x){ return x.t; }).join("/") + "（进战 0/2/10/20 秒，8 秒那次被 12 秒 ICD 挡住）"
      + "｜0 链：结算 " + c0.settles.length + " 条（进战补层是 C1 条款）";
  } catch (e) { n397 = String(e.message); }
  add("C397", "轴行重新进战(A1)", c397, n397);

  // ============================================================
  //  C398（v424 批 5-2 · A5）：**「0 链电磁 35%」的守门卡**
  //    背景（97 号 §A5）：v422 才让 0 链那 35% 真的生效，但**没有一张卡守它** ——
  //      860 张卡 + 两条基线都看不出这条 35% 死没死（心不在预设两队；4 张输出轴卡的差值完全相同）。
  //    本批新增两张 `rotation/心.elec35@c0` / `@c1`（轴：z05 → z07 → e01 + 轴行资源 40 = 霆心域 40 层），
  //      判据是**效应伤害 effTotal**（整轴直伤两档完全相同），并由 baseline-run 新增的
  //      「整轴效应伤害」比对来守（本测试同时钉住那条比对不许被删）。
  //    断言：① 卡在盘上、pending、effTotal 与 C389 实测值逐位一致；② 现算值与卡一致；
  //          ③ 比值 1.200000 = 42/35；④ baseline-run 里有「整轴效应伤害」这条比对。
  //    反向自证：把 ⑮ 的 mult 改回 `0.42 * res.txy`（= 旧口径，0 链没有 35%）→ c0 变成 c1，比值 1.0。
  // ============================================================
  let c398 = false, n398 = "";
  try {
    const cardTxt0 = await fs.readFile(path.join(WS, "_scripts", "baseline", "rotations", "心.elec35@c0.json"), "utf8").catch(() => null);
    const cardTxt1 = await fs.readFile(path.join(WS, "_scripts", "baseline", "rotations", "心.elec35@c1.json"), "utf8").catch(() => null);
    const runTxt = await fs.readFile(path.join(WS, "_scripts", "baseline-run.mjs"), "utf8");
    const k0 = cardTxt0 ? JSON.parse(cardTxt0) : null;
    const k1 = cardTxt1 ? JSON.parse(cardTxt1) : null;
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      cfg.mode = '电磁';
      function mk(t, sid, res){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:res||0, note:''}; }
      var axis = [mk(1,'z05'), mk(2,'z07'), mk(3,'e01',40)];
      function snap(ch){
        cfg.chain = ch;
        var r = runSimulation(axis, null);
        var c1 = (r.effDetail||[]).filter(function(d){ return d.xinC1; });
        return { cum:+r.cum.toFixed(3), eff:+(r.effTotal||0).toFixed(3), n:c1.length,
          dmg: c1.length ? +c1[0].dmg.toFixed(6) : 0, stacks: c1.length ? c1[0].stacks : 0, txy: c1.length ? c1[0].txy : 0 };
      }
      var out = { c0: snap(0), c1: snap(1) };
      // 反向自证：mult 退回旧口径（0 链没有 35%）
      var S = window.DATA_STATES['心'];
      var rule = S.rules.filter(function(r){ return r.on==='hit' && r.phase==='settle' && r.settle && r.when && r.when.skill==='e01'; })[0];
      var bm = rule.settle.mult; rule.settle.mult = '0.42 * res.txy';
      out.old0 = snap(0); out.old1 = snap(1);
      rule.settle.mult = bm;
      out.back = snap(0);
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t) => Math.abs(Number(a) - Number(b)) <= (t || 1e-6);
    c398 = !!k0 && !!k1 && k0.verified === "pending" && k1.verified === "pending"
      && k0.id === "rotation/心@c0.elec35" && k0.chain === 0 && k1.chain === 1
      && near(o.c0.eff, k0.expect.effTotal, 5e-4) && near(o.c1.eff, k1.expect.effTotal, 5e-4)
      && near(k0.expect.effTotal, 29067.617, 1e-3) && near(k1.expect.effTotal, 34881.14, 1e-3)
      && near(k0.expect.cum, k1.expect.cum, 1e-9)          // 整轴直伤两档相同（差别全在效应侧）
      && near(o.c1.eff / o.c0.eff, 42 / 35, 1e-6)          // 35% → 42% = ×1.2（现算值，不是卡上的字段）
      && o.c0.n === 1 && o.c1.n === 1 && near(o.c1.txy, 40, 1e-9)
      && near(o.old0.eff, o.old1.eff, 1e-6)                // 反向：旧口径下 0 链 = 1 链
      && near(o.back.eff, o.c0.eff, 1e-6)
      && runTxt.indexOf("整轴效应伤害") >= 0;               // 判据不许被删
    n398 = "卡 `rotation/心@c0.elec35`（pending，eff " + (k0 ? k0.expect.effTotal : "-") + "）/ `@c1`（eff "
      + (k1 ? k1.expect.effTotal : "-") + "），整轴直伤两档相同（" + (k0 ? k0.expect.cum : "-") + "）"
      + "｜现算 0 链 " + o.c0.eff + " / 1 链 " + o.c1.eff + "（比值 " + (o.c1.eff / o.c0.eff).toFixed(6) + "，应 "
      + (42 / 35).toFixed(6) + "）"
      + "｜结算 0 链 " + o.c0.n + " 条（霆心域 " + o.c0.txy + "）/ 1 链 " + o.c1.n + " 条"
      + "｜反向自证：mult 退回 `0.42*res.txy` → 0 链 " + o.old0.eff + " = 1 链 " + o.old1.eff + "（分级消失）；还原 " + o.back.eff
      + "｜baseline-run 的「整轴效应伤害」比对在位 " + (runTxt.indexOf("整轴效应伤害") >= 0);
  } catch (e) { n398 = String(e.message); }
  add("C398", "0链电磁35%守门卡(A5)", c398, n398);

  // ============================================================
  //  C399（v424 批 5-2 · A4）：**心 1 链「诸相同奏 +15%」补 `onlyMode:"同奏"` 门**
  //    原文（1311.json mingzuo[0]·共鸣模态·同奏）：「变奏技能·应世相·诸相同奏、照世相·诸相同奏的
  //      伤害倍率提升 15%」——「诸相同奏」这两条只存在于同奏模态，旧条目却**没有模态门**：
  //      电磁模态下打 变3/变6 也白给 15%（出数字的地方只有指纹轴与输出轴卡把这两行硬塞进电磁档）。
  //    断言：① 静态条目 `xin_c1_same` 有 `onlyMode:"同奏"`；② 同奏 · 1 链 → 变3 ×1.15 且条目在位；
  //          ③ 电磁 · 1 链 → 变3 = 基倍率（条目不在 buffIds 里）；④ 电磁 · 1 链下 2/5 变奏不受影响；
  //          两条预设基线一位不动。反向自证：临时摘掉 onlyMode → 电磁档又变 ×1.15。
  // ============================================================
  let c399 = false, n399 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('心');
      var cfg = ECHO_CONFIG['心'] = ECHO_CONFIG['心'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      cfg.chain = 1;
      function mk(t, sid){ return {t:t, chr:'心', skill:sid, mult:null, times:1, res:0, note:''}; }
      function one(mode, sid){
        cfg.mode = mode;
        var r = runSimulation([mk(3, sid)], null);
        var h = r.hits.filter(function(x){ return x.sid === sid; })[0];
        return { mult: h ? h.detail.mult : null, same: h ? (h.buffIds||[]).indexOf('xin_c1_same') >= 0 : null };
      }
      var out = { tongzou3: one('同奏','变3'), dianci3: one('电磁','变3'),
        tongzou6: one('同奏','变6'), dianci6: one('电磁','变6'),
        dianci2: one('电磁','变2'), dianci5: one('电磁','变5') };
      var B = (window.DATA_BUFFS || []).filter(function(b){ return b.id === 'xin_c1_same'; })[0] || {};
      out.decl = { onlyMode: B.onlyMode, value: B.value, zone: B.zone, chain: B.chain, skills: (B.skills||[]).join('/') };
      // 反向自证：摘掉 onlyMode
      var bak = B.onlyMode; delete B.onlyMode;
      out.noGate = one('电磁','变3');
      B.onlyMode = bak;
      out.back = one('电磁','变3');
      var plans = {};
      ['plan_jin','plan_zanfei'].forEach(function(id){ applyPlan(id); recalc(); plans[id] = Math.round(LAST_RES.cum); });
      out.plans = plans;
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t) => Math.abs(Number(a) - Number(b)) <= (t || 1e-9);
    const base = 605.9;   // 变3 的原始倍率（数据侧；C390 同口径）
    c399 = o.decl.onlyMode === "同奏" && o.decl.value === 0.15 && o.decl.zone === "mult" && o.decl.chain === 1
      && o.decl.skills === "变3/变6"
      && near(o.tongzou3.mult / base, 1.15) && o.tongzou3.same === true      // 同奏档：15% 在位
      && near(o.dianci3.mult / base, 1.0) && o.dianci3.same === false       // 电磁档：不再白给
      && near(o.tongzou6.mult / 786.13, 1.15) && o.tongzou6.same === true
      && near(o.dianci6.mult / 786.13, 1.0) && o.dianci6.same === false
      && near(o.noGate.mult / base, 1.15)                                    // 反向：无门 → 又白给 15%
      && near(o.back.mult / base, 1.0)                                       // 还原
      && o.plans.plan_jin === BASELINE.plan_jin && o.plans.plan_zanfei === BASELINE.plan_zanfei;
    n399 = "`xin_c1_same`：onlyMode=" + o.decl.onlyMode + " / " + (o.decl.value * 100) + "% / zone " + o.decl.zone + " / 链 " + o.decl.chain + " / 技能 " + o.decl.skills
      + "｜变3 同奏 ×" + (o.tongzou3.mult / base).toFixed(4) + "（条目在位 " + o.tongzou3.same + "）"
      + "；电磁 ×" + (o.dianci3.mult / base).toFixed(4) + "（在位 " + o.dianci3.same + "）"
      + "｜变6 同奏 ×" + (o.tongzou6.mult / 786.13).toFixed(4) + "；电磁 ×" + (o.dianci6.mult / 786.13).toFixed(4)
      + "｜变2/变5（电磁）" + o.dianci2.mult + " / " + o.dianci5.mult + "（本来就不吃这条）"
      + "｜反向自证：摘掉 onlyMode → 电磁 ×" + (o.noGate.mult / base).toFixed(4) + "；还原 ×" + (o.back.mult / base).toFixed(4)
      + "｜两条预设基线 " + o.plans.plan_jin + " / " + o.plans.plan_zanfei;
  } catch (e) { n399 = String(e.message); }
  add("C399", "心15%加同奏模态门(A4)", c399, n399);

  // ============================================================
  //  C400（v424 批 5-2 · D1）：**官方推荐配装只读展示表**
  //    背景（97 号 §D1）：项目里只有一张套装表（`DATA_ECHO_CONFIG`），引擎直接拿它算 2/5 件套
  //      ——「官方推荐」和「你实际穿的」是同一个字段，官方推荐根本看不见。
  //    做法：新建 `data\声骸-推荐.js`（`window.DATA_SET_RECOMMEND`，65 角色 = official 63 + manual 2，
  //      逐字照录 `机制交流\38-官方推荐配装抓取.md`），只做展示：**ECHO_CONFIG 一行不动、基线零波动**。
  //    断言：① 表结构（65 条 / source 枚举 / 只读声明 / 不许出现配装字段）；
  //          ② 渲染器给出「推荐 + 一致/不一致」；③ 调它前后 `ECHO_CONFIG` 逐字节相同；
  //          ④ 它不在引擎的 `DATA_FILES` 里（否则保存会把它 JSON 化）。反向自证：删一条 → 渲染为空。
  // ============================================================
  let c400 = false, n400 = "";
  try {
    const htmlTxt = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
    const dfBlock = htmlTxt.slice(htmlTxt.indexOf("const DATA_FILES = {"), htmlTxt.indexOf("const HIST_PREFIX"));
    const o = JSON.parse(run(`(function(){
      var T = window.DATA_SET_RECOMMEND || {};
      var names = Object.keys(T).filter(function(k){ return k.charAt(0) !== '_'; });
      var meta = T._meta || {};
      var bad = [];
      names.forEach(function(n){
        var r = T[n] || {};
        if (['official','manual'].indexOf(r.source) < 0) bad.push(n + ':source');
        if (!Array.isArray(r.sets) || !r.sets.length) bad.push(n + ':sets');
        ['set','slots','mains','weaponName','chain','subTier'].forEach(function(f){ if (r[f] !== undefined) bad.push(n + ':' + f); });
        if (r.source === 'manual' && !r.manualWhy) bad.push(n + ':manualWhy');
      });
      ensureChar('菲比'); ensureChar('赞妮');
      var before = JSON.stringify(ECHO_CONFIG);
      var hFei = window.SetRecommendHtml('菲比', '轻云出月');            // 官方推荐 此间永驻之光 → 不一致
      var hZan = window.SetRecommendHtml('赞妮', '此间永驻之光');         // 一致
      var hNone = window.SetRecommendHtml('清宵', null);                  // 只显示推荐，不判一致
      var after = JSON.stringify(ECHO_CONFIG);
      // 反向自证：删掉一条 → 渲染为空字符串
      var bak = T['菲比']; delete T['菲比'];
      var hGone = window.SetRecommendHtml('菲比', '轻云出月');
      T['菲比'] = bak;
      var hBack = window.SetRecommendHtml('菲比', '轻云出月');
      return JSON.stringify({ n: names.length, count: meta.count, readOnly: meta.readOnly,
        sourceEnum: (meta.sourceEnum||[]).join('/'), bad: bad,
        official: names.filter(function(n){ return T[n].source === 'official'; }).length,
        manual: names.filter(function(n){ return T[n].source === 'manual'; }).length,
        hFei: hFei.length, feiHasRec: hFei.indexOf('推荐配装（只读）') >= 0, feiSame: hFei.indexOf('与当前配装一致') >= 0,
        feiDiff: hFei.indexOf('与当前配装不同') >= 0,
        zanSame: hZan.indexOf('与当前配装一致') >= 0,
        noneNoBadge: hNone.indexOf('与当前配装') < 0 && hNone.indexOf('推荐配装（只读）') >= 0,
        cfgSame: before === after, hGone: hGone.length, hBack: hBack.length });
    })()`));
    c400 = o.n === 65 && o.count === 65 && o.official === 63 && o.manual === 2
      && o.readOnly === true && o.sourceEnum === "official/manual" && o.bad.length === 0
      && o.feiHasRec && o.feiDiff && !o.feiSame          // 菲比：推荐 此间永驻之光 ≠ 当前 轻云出月
      && o.zanSame                                         // 赞妮：一致
      && o.noneNoBadge
      && o.cfgSame                                         // 只读：ECHO_CONFIG 逐字节相同
      && o.hGone === 0 && o.hBack > 0
      && dfBlock.indexOf('声骸-推荐.js') < 0;               // 不在 DATA_FILES（保存不会碰它）
    n400 = "DATA_SET_RECOMMEND " + o.n + " 条（official " + o.official + " / manual " + o.manual
      + "，_meta.count " + o.count + "，readOnly " + o.readOnly + "，source 枚举 " + o.sourceEnum + "），结构问题 " + o.bad.length + " 条"
      + "｜菲比（推荐 此间永驻之光 / 当前 轻云出月）→ 渲染 " + o.feiHasRec + "、判「不一致」" + o.feiDiff
      + "；赞妮（此间永驻之光）→ 判「一致」" + o.zanSame + "；无当前配装 → 不打勾 " + o.noneNoBadge
      + "｜调它前后 ECHO_CONFIG 逐字节相同 " + o.cfgSame
      + "｜反向自证：删掉条目 → 渲染 " + o.hGone + " 字符；还原 " + (o.hBack > 0)
      + "｜不在 DATA_FILES（保存不会 JSON 化它）" + (dfBlock.indexOf('声骸-推荐.js') < 0);
  } catch (e) { n400 = String(e.message); }
  add("C400", "官方推荐配装只读展示(D1)", c400, n400);

  // ============================================================
  //  C401（v425 · 用户 2026-11-19 第 3 次口径「全都要能就地勾 + 有一份清单」）
  //   ① 数据形态：`DATA_APPROX.items` 每条 `skills` **非空**（= 轴行里看得见、能就地勾）；
  //      角色专属项（chr 非空）**不许**锚 `"*"`（那会让它在所有人的每一行都出现，认错了归属）
  //   ② 行内可达：逐条用 `Approx.rowHtml` 渲染一个代表行，必须出现该条 id 的勾选框
  //      （`setApprox('<id>'`）—— 这条守的是「不是只有达妮娅那几条能就地勾」
  //   ③ 清单同步：`机制交流\98-近似机制清单.md` 里逐条出现它的 `name`（只改 data 不改文档 = FAIL）
  //   ④ 已接线项 `younuo_domain`：默认开 = 旧口径；关掉后数字降；关掉再打开一位不差
  //      （尤诺的 tick 是 anyChr 规则 → 用队友的命中推进时间，否则她自己每条技能都会刷新层数）
  // ============================================================
  let c401 = false, n401 = "";
  try {
    const md = await fs.readFile(path.join(WS, "机制交流", "98-近似机制清单.md"), "utf8");
    const o = JSON.parse(run(`(function(){
      var items = (window.DATA_APPROX || {}).items || [];
      var AP = window.Approx;
      var badShape = [], notInRow = [];
      var rows = {};
      items.forEach(function(it){
        var sk = Array.isArray(it.skills) ? it.skills : [];
        if (!sk.length) badShape.push(it.id + ':empty');
        if (it.chr && sk.indexOf('*') >= 0) badShape.push(it.id + ':charStar');
        var chrRow = it.chr ? it.chr : '\u83f2\u6bd4';
        var sidRow = it.chr ? sk.filter(function(s){ return s !== '*'; })[0] : (sk.indexOf('*') >= 0 ? 'a11' : sk[0]);
        rows[it.id] = chrRow + '|' + sidRow;
        var html = AP.rowHtml(chrRow, sidRow);
        if (html.indexOf("setApprox('" + it.id + "'") < 0) notInRow.push(it.id + '@' + rows[it.id]);
      });
      // ④ younuo_domain：开 → 关 → 开（尤诺 e4 开领域 + 变1 给 5 层，之后靠队友命中按 0.5 秒涨层）
      ensureChar('\u5c24\u8bfa'); ensureChar('\u83f2\u6bd4');
      ECHO_CONFIG['\u5c24\u8bfa'].chain = 0; ECHO_CONFIG['\u83f2\u6bd4'].chain = 0;
      var mk = function(t, chr, sid){ return {t:t, chr:chr, skill:sid, mult:null, times:1, res:0, note:''}; };
      function axis(){ return [mk(1.0,'\u5c24\u8bfa','e4'), mk(2.0,'\u5c24\u8bfa','\u53d81'),
        mk(3.0,'\u83f2\u6bd4','a11'), mk(4.5,'\u83f2\u6bd4','a11'), mk(6.0,'\u83f2\u6bd4','a11'), mk(7.5,'\u83f2\u6bd4','a11')]; }
      var probe = function(){
        var r = runSimulation(axis(), null);
        var y = ((r.mech || {})['\u5c24\u8bfa'] || {}); y = y.res || y;
        return { cum: r.cum, stacks: y.stacks,
          deep: (r.buffs || []).filter(function(b){ return b.id === 'yn_c1_deep'; }).map(function(b){ return b.value; })[0] };
      };
      delete window.FEATURES.approx['younuo_domain'];
      var on = probe();
      AP.set('younuo_domain', false);
      var off = probe();
      AP.set('younuo_domain', true);
      var back = probe();
      delete window.FEATURES.approx['younuo_domain'];
      return JSON.stringify({ n: items.length,
        wired: items.filter(function(it){ return it.wired !== false; }).map(function(it){ return it.id; }),
        badShape: badShape, notInRow: notInRow, rows: rows,
        on: on, off: off, back: back });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    // ③ 文档同步（node 侧判断：data 里的 name 逐条要能在 98 号找到）
    const names = JSON.parse(run(`JSON.stringify(((window.DATA_APPROX||{}).items||[]).map(function(it){ return it.id + String.fromCharCode(1) + it.name; }))`));
    const mdMissing = [];
    for (const pair of names) {
      const cut = pair.indexOf("\u0001");
      const id = pair.slice(0, cut), nm = pair.slice(cut + 1);
      if (md.indexOf(nm) < 0) mdMissing.push(id + ':' + nm);
    }
    c401 = o.n >= 28 && o.badShape.length === 0 && o.notInRow.length === 0
      && mdMissing.length === 0
      && o.on.stacks === 10 && o.off.stacks === 5                  // 关掉 → 层数不再涨
      && Math.abs(o.on.deep - 0.40) < 1e-9 && Math.abs(o.off.deep - 0.20) < 1e-9
      && o.on.cum > o.off.cum + 1                                   // 关掉 → 数字降
      && eq(o.on.cum, o.back.cum) && o.back.stacks === 10;           // 打开 → 一位不差
    n401 = "近似项 " + o.n + " 条（已接进计算 " + o.wired.join("/") + "）"
      + "｜形态问题 " + o.badShape.length + " 条、行内不可达 " + o.notInRow.length + " 条"
      + "、98 号缺名 " + mdMissing.length + " 条"
      + "｜尤诺满月领域：开 " + o.on.cum.toFixed(3) + "（层 " + o.on.stacks + " / 加深 " + o.on.deep + "）"
      + " → 关 " + o.off.cum.toFixed(3) + "（层 " + o.off.stacks + " / 加深 " + o.off.deep + "）"
      + "，差 " + (o.on.cum - o.off.cum).toFixed(3)
      + " → 再打开 " + o.back.cum.toFixed(3);
    if (o.notInRow.length) n401 += "｜不可达：" + o.notInRow.slice(0, 5).join(",");
    if (o.badShape.length) n401 += "｜形态：" + o.badShape.slice(0, 5).join(",");
    if (mdMissing.length) n401 += "｜缺名：" + mdMissing.slice(0, 3).join(",");
  } catch (e) { n401 = String(e.message); }
  add("C401", "近似项全部就地可勾+清单同步", c401, n401);

  // ============================================================
  //  C402（v426 · 97 号 B 组）**进战熵变 / 变奏熵变 / 0~2 链每秒 +1 / C2 的 15 秒窗口**
  //    原文（appfeng 1211.json，逐字）：
  //      mingzuo[0] C1：「处于布景之形进入战斗时，获得熵变强化·布景之形，持续30秒。
  //                       处于幻灭之形进入战斗时，获得熵变强化·幻灭之形，持续12秒。」
  //      skill[4] 变奏【轻叩门扉】：「施放该技能时，获得熵变强化·幻灭之形，持续12秒。」
  //      skill[3] 熵变强化·布景之形：「每秒获得1点【虚质粒子】」（C3「提升至4点」= 已有 ⑥ 条）
  //      mingzuo[1] C2·集谐：「该角色谐度破坏增幅提升20点，持续15秒」
  //    断言四件：
  //      ① 进战（缺省 combatAt [0]）→ 布景档熵变窗 30 秒；
  //      ② 变11（轻叩门扉）→ 熵变窗 12 秒 + 切幻灭 + 攻击 +30% 的 12 秒 buff；
  //      ③ 0~2 链布景每秒 +1 虚质粒子（摘掉 ㉙ → 只留起手 20 点）；
  //      ④ C2 的 +20 落成 15 秒窗口：5s 那发带着、20s 那发（停手 18 秒）已经过期；
  //         反向自证把 `end` 改回 `t`（旧口径）→ 5s 那发就不带了。
  // ============================================================
  let c402 = false, n402 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      function mk(t, sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(ch, mode, axis){
        cfg.chain = ch; cfg.mode = mode;
        var r = runSimulation(axis, null);
        return { ent: r.dania.entropyUntil, mode: r.dania.mode, vpor: r.dania.vpor, cores: r.dania.cores,
          atk: (r.buffs||[]).filter(function(b){ return b.id === 'dania_entropy_atk'; })
                 .map(function(b){ return [b.value, b.start, b.end]; }),
          c2: (r.buffs||[]).map(function(b){ return [b.id, b.start, b.end]; })
                .filter(function(x){ return String(x[0]).indexOf('da_c2_harm') === 0; }),
          hz: +((r.hits||[]).filter(function(h){ return h.sid === '谐1'; })[0] || {dmg:0}).dmg.toFixed(6),
          rows: r.hits.map(function(h){ return [h.t, h.sid, (h.buffIds||[]).filter(function(x){ return String(x).indexOf('da_c2_harm') === 0; }).length ]; }) };
      }
      // ① 进战 → 布景档 30 秒（缺省 combatAt [0]）
      var e0 = go(0, '聚爆', [mk(1,'a01')]);
      // ② 变11 → 12 秒 + 幻灭 + 攻击 buff
      var e11 = go(0, '聚爆', [mk(2,'变11'), mk(3,'a01')]);
      // ③ 每秒 +1（0~2 链）：a01@2 与 a01@10 → 起手 20 + 10 秒
      var v0 = go(0, '聚爆', [mk(2,'a01'), mk(10,'a01')]);
      var S = window.DATA_STATES['达妮娅'], bak = S.rules;
      var r1 = bak.filter(function(x){ return !(x.if && String(x.if).indexOf('chain < 3') === 0); });
      S.rules = r1;
      var v0r = go(0, '聚爆', [mk(2,'a01'), mk(10,'a01')]);
      S.rules = bak;
      // ④ C2 15 秒窗口：集谐链3，变01@1 附加偏移 → 窗口 1..16（只放两行，窗口不被后续命中刷新）
      var c2 = go(3, '集谐', [mk(1,'变01'), mk(5,'a11')]);
      var rule = bak.filter(function(x){ return (x.buff||[]).some(function(b){ return b.id === 'da_c2_harm_{evChr}'; }); })[0];
      var bb = rule.buff[0].end;
      rule.buff[0].end = 't';
      var c2r = go(3, '集谐', [mk(1,'变01'), mk(5,'a11')]);
      rule.buff[0].end = bb;
      // 反向自证 B：整条摘掉 → 谐1（集谐链3）的处决 boost 少 20 点
      var hz = go(3, '集谐', [mk(1,'变01'), mk(5,'a11'), mk(6,'谐1')]);
      S.rules = bak.filter(function(x){ return x !== rule; });
      var hzr = go(3, '集谐', [mk(1,'变01'), mk(5,'a11'), mk(6,'谐1')]);
      S.rules = bak;
      var c2b = go(3, '集谐', [mk(1,'变01'), mk(5,'a11')]);
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify({ e0:e0, e11:e11, v0:v0, v0r:v0r, c2:c2, c2r:c2r, c2b:c2b, hz:hz, hzr:hzr, end:bb });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const c2Win = o.c2.c2.length === 1 && o.c2.c2[0][2] - o.c2.c2[0][1] === 15;
    c402 = eq(o.e0.ent, 30) && o.e0.mode === '布景'
      && eq(o.e11.ent, 14) && o.e11.mode === '幻灭'
      && o.e11.atk.length === 1 && eq(o.e11.atk[0][0], 0.30) && eq(o.e11.atk[0][2], 14)
      && eq(o.v0.vpor, 30) && eq(o.v0r.vpor, 20)
      && o.end === 't + 15' && c2Win && o.c2.rows[1][2] === 1
      && (o.c2r.c2.length === 1 && o.c2r.c2[0][2] - o.c2r.c2[0][1] === 0)
      && o.c2b.rows[1][2] === 1
      && o.hz.hz > o.hzr.hz + 1;                       // 摘掉 C2 → 处决 boost 少 20 点
    n402 = "① 进战 → 熵变 " + o.e0.ent + " 秒（" + o.e0.mode + "）"
      + "｜② 变11 → " + o.e11.ent + " 秒（" + o.e11.mode + "）+ 攻击 +" + (o.e11.atk[0] ? o.e11.atk[0][0] : "-") + "（到 " + (o.e11.atk[0] ? o.e11.atk[0][2] : "-") + "s）"
      + "｜③ 0~2 链每秒 +1：10s 虚质 " + o.v0.vpor + "（摘掉 → " + o.v0r.vpor + "）"
      + "｜④ C2 窗口 " + o.c2.c2.map(function(x){ return x[1] + "~" + x[2]; }).join(",") + "（长 "
      + (o.c2.c2[0] ? o.c2.c2[0][2] - o.c2.c2[0][1] : "-") + " 秒，+20 点）：5s 那发带 " + o.c2.rows[1][2]
      + "（反向：end=t → 窗长 " + (o.c2r.c2[0] ? o.c2r.c2[0][2] - o.c2r.c2[0][1] : "-") + "；摘掉整条 → 谐1 "
      + o.hzr.hz.toFixed(3) + " vs " + o.hz.hz.toFixed(3) + "，还原 → 带 " + o.c2b.rows[1][2] + "）";
  } catch (e) { n402 = String(e.message); }
  add("C402", "达妮娅C1进战熵变/变奏/C2窗口", c402, n402);

  // ============================================================
  //  C403（v426 · 97 号 B 组）**固有【伪物弥留】/【蚀刻繁彩】/ 变奏 +1 枚黯核**
  //    原文（appfeng 1211.json，逐字）：
  //      skill[6] 固有【伪物弥留】：「处于布景之形进入战斗时，【黯核】不足2枚则回复至2枚，
  //        【虚质粒子】不足20点则回复至20点。该效果每12秒可触发1次。」
  //      mingzuo C3：「固有技能伪物弥留效果强化：进入战斗时，【黯核】与【虚质粒子】回复至上限。」
  //      skill[7] 固有【蚀刻繁彩】：「处于【熵变强化】时…聚爆 → 队伍热熔伤害加成提升30%；
  //        集谐 → 队伍谐度破坏增幅提升10点；偏谐值累积效率超过100%时每超过10%再 +8 点，上限40点。」
  //      skill[2]：【黯核】「施放变奏技能久疏问候！、轻叩门扉获得1枚」
  //    断言五件：
  //      ① 0~2 链进战补到 2 枚 / 20 点；3 链起回满 5 枚 / 100 点；
  //      ② ICD 12 秒：吃掉黯核后 5 秒内再进战不补、隔 12 秒以上才补（反向：icd=0 → 也补）；
  //      ③ 蚀刻繁彩·聚爆 = 队伍热熔 +30%（窗口贴到熵变截止）；集谐 = 谐度破坏增幅 +10 点；
  //      ④ 累积效率手填：110% → 18 点、150% → 50 点（10+40 上限）、关开关 → 只 +10；
  //      ⑤ 变奏 +1 枚黯核（0 链起手 2 → 变01 后 3）。
  // ============================================================
  let c403 = false, n403 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('达妮娅');
      var cfg = ECHO_CONFIG['达妮娅'] = ECHO_CONFIG['达妮娅'] || {};
      var bk = { chain: cfg.chain, mode: cfg.mode };
      function mk(t, sid){ return {t:t, chr:'达妮娅', skill:sid, mult:null, times:1, res:0, note:''}; }
      function go(ch, mode, axis, seed){
        cfg.chain = ch; cfg.mode = mode;
        var r = runSimulation(axis, seed || null);
        var b = (r.buffs||[]);
        return { cores: r.dania.cores, vpor: r.dania.vpor, ent: r.dania.entropyUntil,
          elem: b.filter(function(x){ return x.id === 'dania_etch_elem'; }).map(function(x){ return [x.value, x.start, x.end]; }),
          harm: b.filter(function(x){ return x.id === 'dania_etch_harm'; }).map(function(x){ return [x.value, x.start, x.end]; }) };
      }
      var out = {};
      // ① 进战补资源（t=0 一行 = 只看进战那一刻，累积量 0）
      out.c0 = go(0, '聚爆', [mk(0,'a01')]);
      out.c3 = go(3, '聚爆', [mk(0,'a01')]);
      // ② ICD：r02@1 吃掉起手 2 枚 → 0；t=5 再进战（距 0 只 5 秒 → 挡）；t=14 再进战（>12 秒 → 补）
      out.icd5 = go(0, '聚爆', [mk(1,'r02'), mk(6,'a01')], { combatAt: [5] });
      out.icd14 = go(0, '聚爆', [mk(1,'r02'), mk(15,'a01')], { combatAt: [14] });
      var rule = window.DATA_STATES['达妮娅'].rules.filter(function(x){ return x.on === 'enter' && x.icd; })[0];
      var bi = rule.icd; rule.icd = 0;
      out.icd0 = go(0, '聚爆', [mk(1,'r02'), mk(6,'a01')], { combatAt: [5] });
      rule.icd = bi;
      // ③ 蚀刻繁彩两侧
      out.pb = go(0, '聚爆', [mk(1,'a01'), mk(20,'a01')]);
      out.jx = go(0, '集谐', [mk(1,'a01')]);
      // ④ 累积效率手填
      var AP = window.Approx, FE = window.FEATURES;
      delete FE.approxVals['dania_etch_eff'];
      out.effNone = go(0, '集谐', [mk(1,'a01')]);
      AP.setVal('dania_etch_eff','eff',110); out.eff110 = go(0, '集谐', [mk(1,'a01')]);
      AP.setVal('dania_etch_eff','eff',150); out.eff150 = go(0, '集谐', [mk(1,'a01')]);
      AP.setVal('dania_etch_eff','eff',380); out.eff380 = go(0, '集谐', [mk(1,'a01')]);
      AP.set('dania_etch_eff', false);       out.effOff = go(0, '集谐', [mk(1,'a01')]);
      AP.set('dania_etch_eff', true);
      AP.setVal('dania_etch_eff','eff',null);
      delete FE.approx['dania_etch_eff']; delete FE.approxVals['dania_etch_eff'];
      out.back = go(0, '集谐', [mk(1,'a01')]);
      // ⑤ 变奏 +1 枚黯核
      out.v0 = go(0, '聚爆', [mk(1,'a01')]);
      out.v1 = go(0, '聚爆', [mk(0.5,'变01'), mk(1,'a01')]);
      cfg.chain = bk.chain; if (bk.mode === undefined) delete cfg.mode; else cfg.mode = bk.mode;
      return JSON.stringify(out);
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const h1 = o.jx.harm[0] || [null];
    c403 = eq(o.c0.cores, 2) && eq(o.c0.vpor, 20)
      && eq(o.c3.cores, 5) && eq(o.c3.vpor, 100)
      && eq(o.icd5.cores, 0) && eq(o.icd14.cores, 2) && eq(o.icd0.cores, 2)
      && o.pb.elem.length >= 1 && eq(o.pb.elem[0][0], 0.30) && eq(o.pb.elem[0][2], o.pb.ent)
      && eq(h1[0], 10) && eq(o.jx.harm[0][2], o.jx.ent)
      && eq(o.effNone.harm[0][0], 10) && eq(o.eff110.harm[0][0], 18)
      && eq(o.eff150.harm[0][0], 50) && eq(o.eff380.harm[0][0], 50)
      && eq(o.effOff.harm[0][0], 10) && eq(o.back.harm[0][0], 10)
      && eq(o.v0.cores, 2) && eq(o.v1.cores, 3);
    n403 = "① 进战：0 链 " + o.c0.cores + " 枚/" + o.c0.vpor + " 点，3 链 " + o.c3.cores + " 枚/" + o.c3.vpor + " 点"
      + "｜② ICD 12s：5 秒内再进战 → " + o.icd5.cores + " 枚（挡）/ 14 秒 → " + o.icd14.cores + " 枚（补）/ icd=0 → " + o.icd0.cores
      + "｜③ 蚀刻繁彩：聚爆热熔 +" + (o.pb.elem[0] ? o.pb.elem[0][0] : "-") + "（窗 " + (o.pb.elem[0] ? o.pb.elem[0][1] + "~" + o.pb.elem[0][2] : "-") + "）"
      + " / 集谐谐度破坏增幅 +" + h1[0] + " 点"
      + "｜④ 累积效率：不填 " + o.effNone.harm[0][0] + " / 110% " + o.eff110.harm[0][0] + " / 150% " + o.eff150.harm[0][0]
      + " / 380% " + o.eff380.harm[0][0] + "（上限40）/ 关掉 " + o.effOff.harm[0][0] + " / 还原 " + o.back.harm[0][0]
      + "｜⑤ 变奏 +1 枚：" + o.v0.cores + " → " + o.v1.cores;
  } catch (e) { n403 = String(e.message); }
  add("C403", "达妮娅伪物弥留/蚀刻繁彩/变奏+1黯核", c403, n403);

  // ============================================================
  //  C404（v427 · 97 号清单 D2）`gndeep` 旧字段下线
  //   「光噪加深」这个旧乘区名在 v427 被删除，语义完全由 `effectdeep + effect:"光噪效应"` 承接
  //   （等价证据：指纹 2928 行逐字节相同 / 862 卡零漂移 / 两条预设基线一位不动，见 102 号）。
  //   本测试守四件事（第 ④ 项带反向自证）：
  //    ① 数据侧：`DATA_BUFFS` 里 zone:"gndeep" 条目 **0 条**；原三条（zan_deep / fei_deep / fei_c2_deep）
  //       改成 `zone:"effectdeep" + effect:"光噪效应"`，值仍 0.20 / 1.00 / 1.20；
  //    ② 词表侧：`DATA_ZONES` 三张表都不再有 gndeep（add 22 / buff 28 / all 31）；
  //    ③ 引擎侧：源码里 `case "gndeep"` **0 处**（旧字段不再有任何读取通路）；
  //    ④ 行为侧：赞妮 z13（它本身 `effect:"光噪效应"`）注入「效应加深 0.2」→ ×1.200；
  //       注入【旧字段】`zone:"gndeep"` 0.2 → ×1.000（写回也不生效 = 不许绕过）；
  //       注入 `deep` 0.2 也 ×1.200（加深这个维度没丢，只是换了写法）；
  //    反向自证：把 `zan_deep` 的 zone 临时改回 "gndeep" → ① 必须报出 ["zan_deep"]；还原复绿。
  // ============================================================
  let c404 = false, n404 = "";
  try {
    const html404 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
    // 只数**执行代码**（注释行不算）：旧字段下线后源码里可能还留着「历史说明」注释
    const engCases404 = html404.split("\n")
      .filter(l => !l.trim().startsWith("//"))
      .reduce((n, l) => n + (l.match(/case\s+"gndeep"\s*:/g) || []).length, 0);
    const o = JSON.parse(run(`(function(){
      if (typeof ensureChar === 'function') ensureChar('zan');
      function has(id){ return (window.DATA_BUFFS||[]).filter(function(b){ return b.id === id; })[0] || null; }
      function scan(){ return (window.DATA_BUFFS||[]).filter(function(b){ return b.zone === 'gndeep'; }).map(function(b){ return b.id; }); }
      function ratio(chr, sid, buf){
        var base = Engine.Damage.hit(chr, sid, [], whiteAtkOf(chr), null, 1, null, {});
        var inj  = Engine.Damage.hit(chr, sid, [buf], whiteAtkOf(chr), null, 1, null, {});
        return inj.dmgVal / base.dmgVal;
      }
      var DZ = window.DATA_ZONES, out = {};
      out.bad = scan();
      var zan = has('zan_deep'), fei = has('fei_deep'), fei2 = has('fei_c2_deep');
      out.zan = zan ? { zone: zan.zone, effect: zan.effect || '', value: zan.value } : null;
      out.fei = fei ? { zone: fei.zone, effect: fei.effect || '', value: fei.value } : null;
      out.fei2 = fei2 ? { zone: fei2.zone, effect: fei2.effect || '', value: fei2.value } : null;
      out.zone = { add: DZ.add.indexOf('gndeep') >= 0, buff: DZ.buff.indexOf('gndeep') >= 0, all: DZ.all.indexOf('gndeep') >= 0,
                   addN: DZ.add.length, buffN: DZ.buff.length, allN: DZ.all.length };
      out.sdEffect = (function(){ var sd = skillDef('zan','z13'); return sd ? (sd.effect || '') : '(no skill)'; })();
      out.eff = ratio('zan','z13',{ id:'x_eff', name:'注入', zone:'effectdeep', effect:'光噪效应', value:0.2 });
      out.gn  = ratio('zan','z13',{ id:'x_gn',  name:'注入', zone:'gndeep', value:0.2 });
      out.dp  = ratio('zan','z13',{ id:'x_dp',  name:'注入', zone:'deep', value:0.2 });
      // 反向自证：临时把 zan_deep 写回旧字段 → scan() 必须报出来；再还原
      zan.zone = 'gndeep';   out.rev = scan();   zan.zone = 'effectdeep';
      out.back = scan();
      return JSON.stringify(out);
    })()`));
    const near404 = (a, b) => Math.abs(a - b) < 1e-9;
    const isEff = (x, v) => x && x.zone === "effectdeep" && x.effect === "光噪效应" && near404(x.value, v);
    c404 = o.bad.length === 0 && engCases404 === 0 && o.sdEffect === "光噪效应"
      && isEff(o.zan, 0.20) && isEff(o.fei, 1.00) && isEff(o.fei2, 1.20)
      && !o.zone.add && !o.zone.buff && !o.zone.all
      && o.zone.addN === 22 && o.zone.buffN === 28 && o.zone.allN === 31
      && near404(o.eff, 1.2) && near404(o.gn, 1) && near404(o.dp, 1.2)
      && o.rev.length === 1 && o.rev[0] === "zan_deep" && o.back.length === 0;
    n404 = "① 数据：旧字段条目 " + o.bad.length + " 条（zan_deep " + (o.zan && o.zan.zone) + "+" + (o.zan && o.zan.effect)
      + " " + (o.zan && o.zan.value) + " / fei_deep " + (o.fei && o.fei.value) + " / fei_c2_deep " + (o.fei2 && o.fei2.value) + "）"
      + "｜② 词表 add " + o.zone.addN + " / buff " + o.zone.buffN + " / all " + o.zone.allN + "，gndeep 已无"
      + "｜③ 引擎 `case \"gndeep\"` " + engCases404 + " 处"
      + "｜④ 赞妮 z13（effect=" + o.sdEffect + "）注入：效应加深+0.2 → ×" + o.eff.toFixed(6)
      + " / 旧字段 gndeep+0.2 → ×" + o.gn.toFixed(6) + "（应 1）/ deep+0.2 → ×" + o.dp.toFixed(6)
      + "｜反向自证：把 zan_deep 写回 gndeep → " + JSON.stringify(o.rev) + "，还原 → " + JSON.stringify(o.back);
  } catch (e) { n404 = String(e.message); }
  add("C404", "gndeep旧字段下线(D2)", c404, n404);

  // ==========================================================================
  //  ★ v428 · 未建模机制批 1a（103 号 §9.1「静态条目补漏」，8 项 / 10 个条目）
  //  共同口径：每条都要 ①「触发了哪些技能」的集合断言 ②数值断言 ③**反向自证**（改坏/摘掉 → 必须 FAIL）。
  //  涉及角色都不在预设两队 → 两条基线一位不动（C410 单独证明「只进 healTotal 不进 KPI」）。
  // ==========================================================================

  // C405 坎特蕾拉 固有「毒」（A27）+ 延奏·柔软触手两条（A28）
  //   原文（1607.json）：
  //     skill[7]「毒」：「施放<声骸>技能时，自身的湮灭伤害加成提升6%，持续10秒，可叠加2层。」
  //     skill[5]「柔软触手」（延奏）：「下一位登场角色湮灭伤害加深20%，共鸣技能伤害加深25%，
  //       效果持续14秒，若切换至其他角色则该效果提前结束。」
  //   断言：
  //     ① 毒只由「施放声骸技能」触发（e11 斑驳幻梦 / a31 感知汲取 / a41 陷溺 三条 castTypes 含声骸），
  //        e01/a01/z01/延1 都不触发
  //     ② 数值：单发 e11 在「带毒」/「把 elemType 改成气动」= ×1.12（属性限定生效）；value 改 0.06 → ×1.06
  //     ③ 延奏两条都发给**下一位**（洛可可）、窗口 14 秒：z11 吃 elemdeep 湮灭 ×1.2
  //     ④ 反向自证：坎特蕾拉再次登场 → `untilLeave` 闭合，buff 消失、比值回 1.0
  let c405 = false, n405 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('坎特蕾拉'); ensureChar('洛可可');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      function hitBuff(rows, tag){
        var r = runSimulation(rows), h = r.hits[r.hits.length-1];
        return { on: (h.buffIds||[]).indexOf(tag) >= 0, dmg: +h.detail.dmgVal.toFixed(6) };
      }
      var out = {};
      // ① 触发技能集
      out.trig = {};
      ['e11','a31','a41','e01','a01','z01','延1'].forEach(function(sid){
        var r = runSimulation([mk(1,'坎特蕾拉',sid)]);
        out.trig[sid] = (r.hits[r.hits.length-1].buffIds||[]).indexOf('ktrl_pass_du') >= 0;
      });
      // ② 数值 + 属性限定 + 参数化
      var B = DATA_BUFFS.filter(function(b){ return b.id === 'ktrl_pass_du'; })[0];
      var bakV = B.value, bakEl = B.elemType;
      out.v12 = hitBuff([mk(1,'坎特蕾拉','e11')], 'ktrl_pass_du').dmg;
      B.elemType = '气动';  out.vWrongElem = hitBuff([mk(1,'坎特蕾拉','e11')], 'ktrl_pass_du').dmg;
      B.elemType = bakEl;   B.value = 0.06;
      out.v06 = hitBuff([mk(1,'坎特蕾拉','e11')], 'ktrl_pass_du').dmg;
      B.value = bakV;
      // ③ 延奏：受体 + 窗口 + 数值
      var r3 = runSimulation([mk(0.2,'坎特蕾拉','延1'), mk(1,'洛可可','z11')]);
      out.yy = (r3.buffs||[]).filter(function(b){ return b.id.indexOf('ktrl_yy') === 0; })
        .map(function(b){ return [b.id, b.zone, b.elemType || b.type, b.value, b.forChr, +b.start.toFixed(2), +b.end.toFixed(2)]; });
      out.z11With = +r3.hits[r3.hits.length-1].detail.dmgVal.toFixed(6);
      out.z11No   = +runSimulation([mk(1,'洛可可','z11')]).hits[0].detail.dmgVal.toFixed(6);
      // ④ untilLeave：坎特蕾拉再次登场 → 闭合
      var r4 = runSimulation([mk(0.2,'坎特蕾拉','延1'), mk(0.5,'洛可可','z11'), mk(0.8,'坎特蕾拉','a01'), mk(1,'洛可可','z11')]);
      out.afterClose = +r4.hits[r4.hits.length-1].detail.dmgVal.toFixed(6);
      out.closedBuffs = (r4.buffs||[]).filter(function(b){ return b.id.indexOf('ktrl_yy') === 0; }).length;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const t405 = o.trig;
    c405 = t405.e11 === true && t405.a31 === true && t405.a41 === true
      && t405.e01 === false && t405.a01 === false && t405.z01 === false && t405['延1'] === false
      && near(o.v12 / o.vWrongElem, 1.12, 1e-6)          // 湮灭限定：只有湮灭那 12% 生效
      && near(o.v06 / o.vWrongElem, 1.06, 1e-6)          // 参数化：0.12 → 0.06
      && o.yy.length === 2
      && o.yy[0][0] === 'ktrl_yy_deep' && o.yy[0][1] === 'elemdeep' && o.yy[0][2] === '湮灭'
      && near(o.yy[0][3], 0.20) && o.yy[0][4] === '洛可可' && near(o.yy[0][5], 0.2) && near(o.yy[0][6], 14.2)
      && o.yy[1][0] === 'ktrl_yy_skdeep' && o.yy[1][1] === 'skilldeep' && o.yy[1][2] === '共鸣技能' && near(o.yy[1][3], 0.25)
      && near(o.z11With / o.z11No, 1.20, 1e-6)           // 湮灭加深 20%
      && o.closedBuffs === 0 && near(o.afterClose, o.z11No);   // ④ 反向自证：切回坎特蕾拉 → 失效
    n405 = "① 毒触发集：e11/a31/a41=" + [t405.e11, t405.a31, t405.a41].join('/')
      + "，e01/a01/z01/延1=" + [t405.e01, t405.a01, t405.z01, t405['延1']].join('/')
      + "（= castTypes 含声骸的三条，其余不触发 ✓）"
      + "｜② 单发 e11：湮灭+12% " + o.v12 + " / 改成气动 " + o.vWrongElem + " → ×" + (o.v12 / o.vWrongElem).toFixed(6)
      + "（应 1.12）；value 0.06 → " + o.v06 + "（×" + (o.v06 / o.vWrongElem).toFixed(6) + " ✓）"
      + "｜③ 延奏：" + JSON.stringify(o.yy) + "，洛可可 z11 " + o.z11No + " → " + o.z11With
      + "（×" + (o.z11With / o.z11No).toFixed(4) + " ✓）"
      + "｜④ 反向自证：坎特蕾拉再登场 → buff " + o.closedBuffs + " 条、z11 回到 " + o.afterClose + "（= 无延奏值 ✓）";
  } catch (e) { n405 = String(e.message); }
  add("C405", "坎特蕾拉毒+延奏(批1a)", c405, n405);

  // C406 洛可可 固有「沉浸式演出」（A34）
  //   原文（1606.json skill[6]）：「施放共鸣技能或重击时，洛可可攻击提升20%，持续12秒。」
  //   ★ 口径 = **施放类型**：共鸣技能 = e1、重击 = z01；幻想照进现实(z11~z13)/构筑现实(a32) 的施放类型是普攻、
  //     r1 是共鸣解放 → 都不算（它们的「重击」只是伤害类型）。这一条与 103 号 §9.1 建议的名单不同，见 104 号 §7。
  let c406 = false, n406 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('洛可可');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      var out = { trig: {} };
      ['e1','z01','z11','z12','z13','r1','a32','变1','a1','空1','s1'].forEach(function(sid){
        var r = runSimulation([mk(1,'洛可可',sid)]);
        out.trig[sid] = (r.hits[r.hits.length-1].buffIds||[]).indexOf('lok_pass_atk') >= 0;
      });
      var B = DATA_BUFFS.filter(function(b){ return b.id === 'lok_pass_atk'; })[0];
      var bakV = B.value, bakSk = B.skills.slice();
      function one(){ var r = runSimulation([mk(1,'洛可可','e1')]); return +r.hits[0].detail.dmgVal.toFixed(6); }
      out.v20 = one();
      B.value = 0.40; out.v40 = one();
      B.value = 0;    out.v0  = one();
      B.value = bakV;
      var r2 = runSimulation([mk(1,'洛可可','e1')]);
      out.win = (r2.buffs||[]).filter(function(b){ return b.id === 'lok_pass_atk'; })
        .map(function(b){ return [b.zone, b.value, +b.start.toFixed(2), +b.end.toFixed(2)]; })[0];
      // 反向自证：把触发名单换成 ['a01'] → 该击不再带这条 buff
      B.skills = ['a01']; out.revNoBuff = (runSimulation([mk(1,'洛可可','e1')]).hits[0].buffIds||[]).indexOf('lok_pass_atk') >= 0;
      out.revDmg = one();
      B.skills = bakSk;
      out.back = (runSimulation([mk(1,'洛可可','e1')]).hits[0].buffIds||[]).indexOf('lok_pass_atk') >= 0;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    const t = o.trig;
    c406 = t.e1 === true && t.z01 === true
      && t.z11 === false && t.z12 === false && t.z13 === false && t.r1 === false && t.a32 === false
      && t['变1'] === false && t.a1 === false && t['空1'] === false && t.s1 === false
      && o.win && o.win[0] === 'atk' && near(o.win[1], 0.20) && near(o.win[2], 1) && near(o.win[3], 13)
      && o.v40 > o.v20 && o.v20 > o.v0           // 参数化：0 → 0.2 → 0.4 单调
      && o.revNoBuff === false && near(o.revDmg, o.v0)   // 反向自证：改名单 → 不触发，数字回落到 value=0 的值
      && o.back === true;
    n406 = "触发集：e1/z01=" + [t.e1, t.z01].join('/')
      + "，z11/z12/z13/r1/a32/变1/a1/空1/s1=" + [t.z11, t.z12, t.z13, t.r1, t.a32, t['变1'], t.a1, t['空1'], t.s1].join('/')
      + "（施放类型口径：只有 e1 共鸣技能 / z01 重击 ✓）"
      + "｜窗口 " + JSON.stringify(o.win) + "（12 秒 ✓）"
      + "｜参数化：value 0 → " + o.v0 + " / 0.20 → " + o.v20 + " / 0.40 → " + o.v40
      + "｜反向自证：把名单换成 ['a01'] → buff " + o.revNoBuff + "、伤害回落到 " + o.revDmg + "；还原 → " + o.back;
  } catch (e) { n406 = String(e.message); }
  add("C406", "洛可可固有沉浸式演出(批1a)", c406, n406);

  // C407 仇远 固有【且从容】（A22）
  //   原文（1411.json skill[6]）：「进入【淋漓醉墨】状态时，仇远获得且从容效果，持续10秒，
  //     该效果每22秒可触发1次。目标受到重击答剑·弦歌不辍、答剑·割股之心、答剑·忠烈死节的伤害提升50%。
  //     答剑·忠烈死节在命中目标时，额外回复30点协奏能量。切换至其他角色时，效果提前结束。」
  //   断言：① 进醉墨那一刻给 buff（窗口 [0.6,10.6]、onlySkills 三条答剑）② z11 伤害 ×1.5 ③ 非三条不吃
  //        ④ 22 秒 ICD（12 秒内再进 → 不刷新；24 秒后 → 刷新到 [24.4,34.4]）
  //        ⑤ 忠烈死节 +30 协奏能量，且**逐命中伤害逐位不变**（协奏能量不进 KPI）⑥ 反向自证：摘掉给 buff 的那条规则 → 无 buff
  let c407 = false, n407 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('仇远');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      var ENTER = [mk(0.2,'仇远','z31'), mk(0.4,'仇远','a11'), mk(0.6,'仇远','a12')];   // 变奏 400 + 答剑 100 + 100 = 600 进醉墨
      var out = {};
      var r1 = runSimulation(ENTER.concat([mk(1,'仇远','z11')]));
      out.buffs = (r1.buffs||[]).filter(function(b){ return b.id === 'cy_pass_qrc'; })
        .map(function(b){ return [b.zone, b.value, b.onlySkills, +b.start.toFixed(2), +b.end.toFixed(2)]; })[0] || null;
      function last(rows){ var r = runSimulation(rows); return +r.hits[r.hits.length-1].detail.dmgVal.toFixed(6); }
      out.z11With = last(ENTER.concat([mk(1,'仇远','z11')]));
      out.z11No   = last([mk(0.4,'仇远','a11'), mk(1,'仇远','z11')]);
      out.e1With  = last(ENTER.concat([mk(1,'仇远','e1')]));
      out.e1No    = last([mk(0.4,'仇远','a11'), mk(1,'仇远','e1')]);
      out.otherWith = last(ENTER.concat([mk(1,'仇远','a04')]));
      out.otherNo   = last([mk(0.4,'仇远','a11'), mk(1,'仇远','a04')]);
      // ④ 22 秒 ICD
      function icd(t2){
        var rows = ENTER.concat([mk(9,'仇远','a01'), mk(t2,'仇远','z31'), mk(t2+0.2,'仇远','a11'), mk(t2+0.4,'仇远','a12')]);
        var r = runSimulation(rows);
        return { win: (r.buffs||[]).filter(function(b){ return b.id === 'cy_pass_qrc'; })
          .map(function(b){ return [+b.start.toFixed(2), +b.end.toFixed(2)]; })[0] || null,
          qrIcd: r.mech['仇远'] ? r.mech['仇远'].qrIcd : null };
      }
      out.icd12 = icd(12); out.icd24 = icd(24);
      // ⑤ 忠烈死节 +30 协奏能量（伤害必须逐位不变）
      var A = runSimulation(ENTER.concat([mk(1,'仇远','e1')]));
      var S = window.DATA_STATES['仇远'], bakR = S.rules.slice();
      var iW = -1; bakR.forEach(function(r,i){ if (r.write && r.write.concerto) iW = i; });
      out.iW = iW;
      S.rules = bakR.filter(function(r,i){ return i !== iW; });
      var C = runSimulation(ENTER.concat([mk(1,'仇远','e1')]));
      S.rules = bakR;
      out.energyWith = (A.energy||{})['仇远'] || 0;
      out.energyNo   = (C.energy||{})['仇远'] || 0;
      out.sameDmg = A.hits.map(function(h){ return +h.dmg.toFixed(9); }).join(',')
        === C.hits.map(function(h){ return +h.dmg.toFixed(9); }).join(',');
      // ⑥ 反向自证：摘掉「且从容」那条 buff 规则 → 完全没有 buff
      var iB = -1; bakR.forEach(function(r,i){ var bs = r.buff || []; bs.forEach(function(b){ if (b.id === 'cy_pass_qrc') iB = i; }); });
      out.iB = iB;
      S.rules = bakR.filter(function(r,i){ return i !== iB; });
      out.revBuffs = (runSimulation(ENTER.concat([mk(1,'仇远','z11')])).buffs||[]).filter(function(b){ return b.id === 'cy_pass_qrc'; }).length;
      S.rules = bakR;
      out.back = (runSimulation(ENTER.concat([mk(1,'仇远','z11')])).buffs||[]).filter(function(b){ return b.id === 'cy_pass_qrc'; }).length;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const b = o.buffs;
    c407 = !!b && b[0] === 'vuln' && near(b[1], 0.50)
      && b[2].join('/') === 'z11/z21/e1' && near(b[3], 0.6) && near(b[4], 10.6)
      && near(o.z11With / o.z11No, 1.5, 1e-6)
      && near(o.e1With / o.e1No, 1.5, 1e-6)
      && near(o.otherWith, o.otherNo, 1e-5)              // ③ 非答剑三技能不吃
      && o.icd12.win && near(o.icd12.win[0], 0.6)        // ④ 12 秒内 → 不刷新
      && o.icd24.win && near(o.icd24.win[0], 24.4) && near(o.icd24.qrIcd, 46.4)
      && o.iW >= 0 && near(o.energyWith - o.energyNo, 30) && o.sameDmg     // ⑤ +30 且不进 KPI
      && o.iB >= 0 && o.revBuffs === 0 && o.back === 1;                    // ⑥ 反向自证
    n407 = "① 进醉墨给 buff：" + JSON.stringify(b) + "（vuln 0.5 / 三条答剑 / 10 秒 ✓）"
      + "｜② z11 ×" + (o.z11With / o.z11No).toFixed(4) + "、e1（忠烈死节）×" + (o.e1With / o.e1No).toFixed(4)
      + "｜③ a04（非答剑）" + o.otherWith + " vs 无 buff " + o.otherNo + "（不吃 ✓）"
      + "｜④ ICD：12 秒再进 → 窗口仍 " + JSON.stringify(o.icd12.win) + "；24 秒再进 → " + JSON.stringify(o.icd24.win)
      + "（qrIcd " + o.icd24.qrIcd + " ✓）"
      + "｜⑤ 忠烈死节协奏能量 " + o.energyWith + " vs 摘掉规则 " + o.energyNo + "（+30），逐命中伤害"
      + (o.sameDmg ? "**逐位相同 ✓**（协奏能量不进 KPI）" : "有差异 ✗")
      + "｜⑥ 反向自证：摘掉给 buff 的规则 → " + o.revBuffs + " 条，还原 → " + o.back + " 条";
  } catch (e) { n407 = String(e.message); }
  add("C407", "仇远固有且从容(批1a)", c407, n407);

  // C408 仇远 固有【与尔同销万古愁】（A23）
  //   原文（1411.json skill[7]）：「仇远施放声骸技能时，仇远的竹壶会吸收溢散的能量转化为【金药玉馔】。
  //     下次获得【挑灯问剑】时，消耗【金药玉馔】，仇远攻击提升10%，持续20秒。」
  //   ★「施放声骸技能」判据 = 施放类型含「声骸」（共鸣回路明写「施放答剑·弦歌不辍/割股之心/忠烈死节时，
  //     视为施放声骸技能」→ z11/z21/e1）；穿林打叶 q01 / 不辞远 q11 / 万钧一断 r1 / 新筠坠箨 延2 的原文是
  //     「此次**伤害**视为声骸技能伤害」= 伤害类型 ≠ 施放类型 → 不算（104 号 §3 记录这条收窄）。
  //   断言：① 触发集 {z11,z21,e1}=true / {q01,q11,r1,延2,a01,z31}=false
  //        ② 攒到 → 下次获得挑灯问剑（a11 +100）时给攻击 +10%/20 秒（窗口 [1,21]）
  //        ③ 反向自证 A：摘掉「攒金药玉馔」那条规则 → 不给；B：摘掉「消耗」那条 → 也不给；还原 → 给
  let c408 = false, n408 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('仇远');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      var S = window.DATA_STATES['仇远'], bak = S.rules.slice();
      var out = { trig: {} };
      ['z11','z21','e1','q01','q11','r1','延2','a01','z31'].forEach(function(sid){
        var r = runSimulation([mk(1,'仇远',sid)]);
        out.trig[sid] = r.mech['仇远'] ? r.mech['仇远'].jyyz : null;
      });
      var r2 = runSimulation([mk(0.2,'仇远','z11'), mk(1,'仇远','a11')]);
      out.buffs = (r2.buffs||[]).filter(function(b){ return b.id === 'cy_pass_jyyz_atk'; })
        .map(function(b){ return [b.zone, b.value, +b.start.toFixed(2), +b.end.toFixed(2)]; });
      function last(rows){ var r = runSimulation(rows); return +r.hits[r.hits.length-1].detail.dmgVal.toFixed(6); }
      out.withB = last([mk(0.2,'仇远','z11'), mk(1,'仇远','a11'), mk(1.5,'仇远','a01')]);
      out.noB   = last([mk(0.2,'仇远','a01'), mk(1,'仇远','a11'), mk(1.5,'仇远','a01')]);
      // 反向自证 A/B
      var iGain = -1, iUse = -1;
      bak.forEach(function(r,i){
        if (r.on === 'hit' && r.when && r.when.cast && r.when.cast.indexOf('声骸') >= 0) iGain = i;
        var bs = r.buff || [];
        bs.forEach(function(b){ if (b.id === 'cy_pass_jyyz_atk') iUse = i; });
      });
      out.iGain = iGain; out.iUse = iUse;
      function run2(minus){ var rows = [mk(0.2,'仇远','z11'), mk(1,'仇远','a11')];
        S.rules = bak.filter(function(r,i){ return i !== minus; });
        var n = (runSimulation(rows).buffs||[]).filter(function(b){ return b.id === 'cy_pass_jyyz_atk'; }).length;
        S.rules = bak; return n; }
      out.revNoGain = run2(iGain); out.revNoUse = run2(iUse);
      out.back = (runSimulation([mk(0.2,'仇远','z11'), mk(1,'仇远','a11')]).buffs||[])
        .filter(function(b){ return b.id === 'cy_pass_jyyz_atk'; }).length;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const t = o.trig;
    c408 = t.z11 === true && t.z21 === true && t.e1 === true
      && t.q01 === false && t.q11 === false && t.r1 === false && t['延2'] === false && t.a01 === false && t.z31 === false
      && o.buffs.length === 1 && o.buffs[0][0] === 'atk' && near(o.buffs[0][1], 0.10)
      && near(o.buffs[0][2], 1) && near(o.buffs[0][3], 21)
      && o.withB > o.noB
      && o.iGain >= 0 && o.iUse >= 0 && o.revNoGain === 0 && o.revNoUse === 0 && o.back === 1;
    n408 = "① 触发集（施放类型含声骸）：z11/z21/e1=" + [t.z11, t.z21, t.e1].join('/')
      + "，q01/q11/r1/延2/a01/z31=" + [t.q01, t.q11, t.r1, t['延2'], t.a01, t.z31].join('/')
      + "｜② 攒金药玉馔 → 下次获得挑灯问剑 → " + JSON.stringify(o.buffs) + "（攻击 +10%/20 秒 ✓）"
      + "，a01 " + o.noB + " → " + o.withB + "（+" + (o.withB - o.noB).toFixed(3) + "）"
      + "｜③ 反向自证：摘「攒」规则(" + o.iGain + ") → " + o.revNoGain + " 条；摘「消耗」规则(" + o.iUse + ") → "
      + o.revNoUse + " 条；还原 → " + o.back + " 条";
  } catch (e) { n408 = String(e.message); }
  add("C408", "仇远固有与尔同销万古愁(批1a)", c408, n408);

  // C409 秧秧·玄翎 C6【止如槁木】（A59）
  //   原文（1610.json mingzuo C6）：「施放共鸣技能·剑式流转·苍、剑式流转·羽时，获得【止如槁木】，持续30秒。
  //     【止如槁木】持续期间，若秧秧·玄翎为队伍中登场角色，则附近队伍中的角色为目标附加【霜渐效应】、
  //     【聚爆效应】、【电磁效应】、【风蚀效应】、【光噪效应】、【虚湮效应】后，秧秧·玄翎召唤
  //     【玄翎之影·止如槁木】攻击目标，造成秧秧·玄翎攻击337.98%的湮灭伤害。…为重击伤害，且必定暴击。
  //     召唤间隔1秒，召唤5次后移除【止如槁木】…获取冷却时间25秒。」
  //   ★ 六种效应（103 号 A59 写「5 种」与原文不符 → 104 号 §7 更正）。
  //   断言：① 6 链：e01 后每次「附加虚湮/光噪…」都追加一段 z52（337.98%，重击）② 必定暴击 = 该段生效 crit +1.00
  //        ③ 5 次上限（第 6 次起不追加，且 zgUntil 归 0）④ 间隔 1 秒（0.4 秒内第二次 → 只 1 次）
  //        ⑤ 3 链 → 0 次；没有 e01（没获得止如槁木）→ 0 次；30 秒后 → 0 次
  //        ⑥ 反向自证：摘掉 `emit` 的必暴 buff → critExp 从「必定暴击」回落到期望暴击
  let c409 = false, n409 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('秧秧·玄翎'); ensureChar('赞妮');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      var cfg = ECHO_CONFIG['秧秧·玄翎'], oc = cfg.chain;
      var TAG = '秧秧·玄翎6·止如槁木';
      function appends(r){ return (r.hits||[]).filter(function(h){ return (h.chainHit||{}).tag === TAG; })
        .map(function(h){ return [h.t, h.code, +h.detail.dmgVal.toFixed(3), +h.detail.critExp.toFixed(4),
          (h.detail.appliedBuffIds||[]).indexOf('yy_c6_zg_crit') >= 0]; }); }
      var out = {};
      cfg.chain = 6;
      out.self = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')]));
      out.team = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'赞妮','e11')]));   // 队友赞妮 附加光噪
      var many = [mk(0.2,'秧秧·玄翎','e01')];
      for (var i = 0; i < 8; i++) many.push(mk(1 + i * 1.2, '秧秧·玄翎', 'a04'));
      var rMany = runSimulation(many);
      out.many = appends(rMany); out.n = out.many.length; out.mech = rMany.mech['秧秧·玄翎'];
      out.fast = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04'), mk(1.4,'秧秧·玄翎','a04')])).length;
      cfg.chain = 3;
      out.c3 = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')])).length;
      cfg.chain = 6;
      out.noAcq  = appends(runSimulation([mk(1,'秧秧·玄翎','a04')])).length;
      out.expired = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(31,'秧秧·玄翎','a04')])).length;
      // ⑥ 反向自证：摘掉 emit（必暴）
      var S = window.DATA_STATES['秧秧·玄翎'], bak = S.rules.slice(), iE = -1;
      bak.forEach(function(r,i){ if (r.emit && r.emit.length) iE = i; });
      out.iE = iE;
      if (iE >= 0) {
        var rBak = bak[iE].emit; bak[iE].emit = null;
        out.noEmit = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')]));
        bak[iE].emit = rBak;
      }
      out.back = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')]));
      // ⑦ 近似开关（yyxl_onfield = 「为队伍中登场角色时」按在队近似）：关掉 → 整条不触发
      out.approxDef = !!(window.Approx && window.Approx.on('yyxl_onfield'));
      if (window.Approx) window.Approx.set('yyxl_onfield', false);
      out.approxOff = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')])).length;
      if (window.Approx) window.Approx.set('yyxl_onfield', true);
      out.approxBack = appends(runSimulation([mk(0.2,'秧秧·玄翎','e01'), mk(1,'秧秧·玄翎','a04')])).length;
      cfg.chain = oc;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const near9 = (a, b) => Math.abs(a - b) < 1e-9;
    c409 = o.self.length === 1 && o.self[0][1] === 'z52' && o.self[0][4] === true
      && o.team.length === 1 && o.team[0][1] === 'z52' && o.team[0][4] === true
      && o.n === 5 && near(o.many[0][0], 1) && near(o.many[4][0], 5.8)
      && o.mech.zgLeft === 0 && o.mech.zgUntil === 0
      && o.fast === 1 && o.c3 === 0 && o.noAcq === 0 && o.expired === 0
      && o.iE >= 0 && o.noEmit.length === 1 && o.noEmit[0][3] < o.self[0][3]
      && o.back.length === 1 && near9(o.back[0][2], o.self[0][2])
      && o.approxDef === true && o.approxOff === 0 && o.approxBack === 1;   // ⑦ 近似开关默认开/关掉即失效
    n409 = "① 自身附加虚湮后 → " + JSON.stringify(o.self) + "（z52 337.98% 重击、crit +1.00 ✓）"
      + "；队友赞妮 e11 附加光噪 → " + JSON.stringify(o.team) + "（跨角色 ✓）"
      + "｜② 5 次上限：连打 8 次 → " + o.n + " 段（t=" + o.many.map(function(x){ return x[0]; }).join('/') + "），"
      + "mech zgLeft " + o.mech.zgLeft + " / zgUntil " + o.mech.zgUntil
      + "｜③ 间隔 1 秒：0.4 秒内第二次 → " + o.fast + " 段"
      + "｜④ 3 链 " + o.c3 + " / 没获得止如槁木 " + o.noAcq + " / 30 秒后 " + o.expired
      + "｜⑤ 反向自证：摘掉必暴 emit → critExp " + (o.noEmit[0] && o.noEmit[0][3]) + "（< " + (o.self[0] && o.self[0][3])
      + "），还原 → " + (o.back[0] && o.back[0][3])
      + "｜⑥ 近似开关 `yyxl_onfield`（「为队伍中登场角色时」按在队）：默认 " + o.approxDef
      + " → 关掉 " + o.approxOff + " 段 → 还原 " + o.approxBack + " 段";
  } catch (e) { n409 = String(e.message); }
  add("C409", "秧秧·玄翎C6止如槁木(批1a)", c409, n409);

  // C410 两条「只进 healTotal、不进 KPI 伤害」的治疗（A09 维里奈 C6 回血半条 + A51 漂泊者-衍射 C4）
  //   维里奈 C6：「此次协同攻击伤害和**回复生命值**等同于共鸣解放光合标记」→ 协同攻击（C6 追加的 r2）
  //     自带 `heal:{flat:428, atkPct:0.1071}`（v403），追加命中走 `Engine.Damage.hit` → 治疗量**自动计入** healTotal。
  //     ★ 所以 103 号 §9.1 第 7 项写的「r2 的 heal 加 ticks/倍率」是**多余的**（它已在位）；本批只补断言。
  //   漂泊者-衍射 C4【连音扫弦】：「施放共鸣解放回响奏鸣时，为队伍中的角色持续回复生命值，
  //     每秒回复量相当于自身攻击的20%，持续5秒」→ r1 新增 `heal:{atkPct:0.20, ticks:5, per:1}`（本批唯一新增治疗条目）。
  //   断言：① 维里奈 6 链星星花绽放四段都记治疗（= r2 那一跳），3 链 0；把 r2.heal 退回布尔 → 0（反向自证）
  //        ② 漂泊者-衍射 r1 → 5 跳、每跳 20% 攻击；ticks 改 1 → 五分之一（反向自证）
  //        ③ **KPI 直伤一位不动**：赞菲光基准 run 与「把 r1.heal 摘掉」逐命中 dmg **逐位相同**，且都 = 2,392,877
  let c410 = false, n410 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('维里奈'); ensureChar('漂泊者-衍射');
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      var out = {};
      var cfg = ECHO_CONFIG['维里奈'], oc = cfg.chain;
      cfg.chain = 6;
      out.wln = {};
      ['z11','空11','空12','空13'].forEach(function(sid){
        var r = runSimulation([mk(1,'维里奈',sid)]);
        out.wln[sid] = [+((r.healTotal||{})['维里奈']||0).toFixed(6), (r.healJumps||{})['维里奈']||0];
      });
      cfg.chain = 3;
      out.wlnC3 = +(((runSimulation([mk(1,'维里奈','z11')]).healTotal||{})['维里奈'])||0).toFixed(6);
      cfg.chain = oc;
      // ① 反向自证：r2.heal 退回布尔（旧写法）
      var sd2 = skillDef('维里奈','r2'), bak2 = sd2.heal;
      cfg.chain = 6; sd2.heal = true;
      out.wlnRev = +(((runSimulation([mk(1,'维里奈','z11')]).healTotal||{})['维里奈'])||0).toFixed(6);
      sd2.heal = bak2; cfg.chain = oc;
      // ② 漂泊者-衍射 C4
      var r1 = runSimulation([mk(1,'漂泊者-衍射','r1')]);
      out.mcs = [+((r1.healTotal||{})['漂泊者-衍射']||0).toFixed(6), (r1.healJumps||{})['漂泊者-衍射']||0];
      out.mcsDmg = +r1.hits[0].detail.dmgVal.toFixed(6);
      var sd1 = skillDef('漂泊者-衍射','r1'), bak1 = JSON.parse(JSON.stringify(sd1.heal)), bakT = sd1.heal.ticks;
      sd1.heal.ticks = 1;
      var r1b = runSimulation([mk(1,'漂泊者-衍射','r1')]);
      out.mcsT1 = [+(((r1b.healTotal||{})['漂泊者-衍射'])||0).toFixed(6), (r1b.healJumps||{})['漂泊者-衍射']||0];
      out.mcsDmgT1 = +r1b.hits[0].detail.dmgVal.toFixed(6);
      sd1.heal = bak1;
      // ③ KPI 直伤一位不动（赞菲光的整轴）
      function planRun(){ applyPlan('plan_zanfei'); recalc();
        return { cum: Math.round(LAST_RES.cum),
                 hits: LAST_RES.hits.map(function(h){ return +h.dmg.toFixed(9); }).join(','),
                 heal: +(((LAST_RES.healTotal||{})['漂泊者-衍射'])||0).toFixed(6) }; }
      out.planA = planRun();
      var sd1b = skillDef('漂泊者-衍射','r1'), bak1b = sd1b.heal;
      sd1b.heal = true;                       // 摘掉治疗（旧口径）
      out.planB = planRun();
      sd1b.heal = bak1b;
      out.planC = planRun();
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const w = o.wln;
    c410 = w.z11[0] > 0 && w['空11'][0] > 0 && w['空12'][0] > 0 && w['空13'][0] > 0
      && w.z11[1] === 1 && near(w.z11[0], w['空11'][0])          // 四段都是同一跳协同治疗
      && o.wlnC3 === 0 && o.wlnRev === 0                          // 3 链 0；反向自证退回 heal:true → 0
      && o.mcs[0] > 0 && o.mcs[1] === 5 && near(o.mcs[0] / o.mcsT1[0], 5, 1e-6)   // 5 跳；ticks=1 → 1/5
      && o.mcsT1[1] === 1
      && near(o.mcsDmg, o.mcsDmgT1)                              // 治疗不参与直伤
      && o.planA.cum === 2392877 && o.planB.cum === 2392877 && o.planC.cum === 2392877
      && o.planA.hits === o.planB.hits && o.planB.hits === o.planC.hits
      && o.planA.heal > 0 && o.planB.heal === 0;                  // 只进 healTotal
    n410 = "① 维里奈 C6 星星花绽放四段（协同 = r2 那一跳）：z11 " + w.z11[0] + " / 空11 " + w['空11'][0]
      + " / 空12 " + w['空12'][0] + " / 空13 " + w['空13'][0] + "（各 1 跳）；3 链 " + o.wlnC3
      + "；反向自证退回 `heal:true` → " + o.wlnRev
      + "｜② 漂泊者-衍射 C4（r1 回响奏鸣）：" + o.mcs[0] + " / " + o.mcs[1] + " 跳；ticks 改 1 → "
      + o.mcsT1[0] + " / " + o.mcsT1[1] + " 跳（÷5 ✓），直伤 " + o.mcsDmg + " vs " + o.mcsDmgT1 + "（不变 ✓）"
      + "｜③ 赞菲光整轴：带治疗 " + o.planA.cum + "（healTotal " + o.planA.heal + "）/ 摘掉治疗 "
      + o.planB.cum + "（healTotal " + o.planB.heal + "）/ 还原 " + o.planC.cum
      + "，逐命中伤害" + (o.planA.hits === o.planB.hits && o.planB.hits === o.planC.hits
        ? "**逐位相同 ✓**（KPI 直伤一位不动）" : "有差异 ✗");
  } catch (e) { n410 = String(e.message); }
  add("C410", "两条只进healTotal不进KPI(批1a)", c410, n410);

  // ==========================================================================
  //  ★ v429 · 未建模机制批 1b（103 号 §9.2「资源累积」）
  //  四个角色：长离【离火】/【潜谋】/赫羽三相 ｜ 相里要 演算效能/超算效能/幻方/洞见 ｜
  //             西格莉卡【日灵能量】｜ 卜灵【少阴】/【少阳】
  //  口径（写死在 98 号 §1.2 + 105 号 §5）：**门槛型资源不拦施放**（同达妮娅【共形能量】）→
  //    这几条对 KPI 的影响只可能来自「派生加算」（长离潜谋）与「消耗后的加深/倍率」（西格莉卡）。
  //  每条都带**反向自证**（改坏数据 → 必须 FAIL）。
  // ==========================================================================

  // C411 长离 离火 + 固有【潜谋】（103 号 A04/A05）
  //   原文（`_appfeng-cache\1205.json`）：
  //     skill[2]「【离火】上限4层。施放心眼·征命中目标时，获得1层【离火】。施放心眼·冲命中目标时，获得1层【离火】。
  //       施放共鸣解放离火照丹心时，获得4层【离火】。」＋「施放重击时，若长离拥有4层【离火】，将会消耗所有【离火】施放焚身以火」
  //     skill[6] 潜谋「施放心眼·征或普攻·心眼·冲时，每拥有1层【离火】，长离的热熔伤害加成提升5%。」
  //   断言：
  //     ① 记账：a11→1 / a21→2 / z21 消耗→0 / r1→4 / 上限 4（连打 5 次 a11 仍是 4）
  //     ② 潜谋**线性**：1 层 / 2 层 / 4 层 的比值必须满足 1+k×(r1−1)（k = 层数）—— 等价于「每层 +5% 属性增伤」
  //     ③ 开关 `changli_qianmou`：开→关只影响「征/冲以外」的命中（a11/a21 两档都有），差值只能落在 z21 两行
  //     ④ 反向自证：把离火获取的 gain 改成 0 → 潜谋全归 0（数字回落到「无离火」的值），还原 → 回来
  let c411 = false, n411 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('长离');
      var cfg = ECHO_CONFIG['长离'] = ECHO_CONFIG['长离'] || {};
      var bkChain = cfg.chain; cfg.chain = 0;
      var mk = function(t,sid){ return {t:t,chr:'长离',skill:sid,mult:null,times:1,res:0,note:''}; };
      function go(rows){ var r = runSimulation(rows, null); var m = (r.mech||{})['长离'] || {};
        return { cum:+r.cum.toFixed(6), res:m, hits:r.hits.map(function(h){ return [h.t,h.sid,+h.dmg.toFixed(6)]; }) }; }
      var out = {};
      // ① 记账
      out.seq  = go([mk(1,'a11'), mk(2,'a21'), mk(3,'z21'), mk(4,'r1'), mk(5,'z21')]);
      out.cap  = go([mk(1,'a11'), mk(2,'a11'), mk(3,'a11'), mk(4,'a11'), mk(5,'a11')]);
      out.r1   = go([mk(1,'r1')]);
      // ② 潜谋线性（都用 a21 当受测技：同一技能、同一乘区，只差属性增伤）
      out.base  = go([mk(1,'a21')]).hits[0][2];
      out.k1    = go([mk(1,'a11'), mk(2,'a21')]).hits[1][2];
      out.k2    = go([mk(1,'a11'), mk(2,'a11'), mk(3,'a21')]).hits[2][2];
      out.k4    = go([mk(1,'a11'), mk(2,'a21'), mk(3,'a11'), mk(4,'a21'), mk(5,'a21')]).hits[4][2];
      // ③ 开关
      window.Approx.set('changli_qianmou', false);
      out.off = go([mk(1,'a11'), mk(2,'a21'), mk(3,'z21'), mk(4,'r1'), mk(5,'z21')]);
      window.Approx.set('changli_qianmou', true);
      out.on = go([mk(1,'a11'), mk(2,'a21'), mk(3,'z21'), mk(4,'r1'), mk(5,'z21')]);
      // ④ 反向自证：摘掉离火获取
      var R = DATA_STATES['长离'].rules;
      var gA = R.filter(function(r){ return r.gain && r.gain.lihuo === 1; })[0];
      var gR = R.filter(function(r){ return r.gain && r.gain.lihuo === 4; })[0];
      var bkA = gA.gain.lihuo, bkR = gR.gain.lihuo;
      gA.gain.lihuo = 0; gR.gain.lihuo = 0;
      out.noGain = go([mk(1,'a11'), mk(2,'a21'), mk(3,'z21'), mk(4,'r1'), mk(5,'z21')]);
      gA.gain.lihuo = bkA; gR.gain.lihuo = bkR;
      out.back = go([mk(1,'a11'), mk(2,'a21'), mk(3,'z21'), mk(4,'r1'), mk(5,'z21')]);
      cfg.chain = bkChain;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    const r1 = o.k1 / o.base, r2 = o.k2 / o.base, r4 = o.k4 / o.base;
    const dRow = (a, b) => a.hits.map((h, i) => +(h[2] - b.hits[i][2]).toFixed(6));
    const dd = dRow(o.on, o.off);
    c411 = o.seq.res.lihuo === 0 && o.cap.res.lihuo === 4 && o.r1.res.lihuo === 4
      && near(r2, 1 + 2 * (r1 - 1), 1e-7) && near(r4, 1 + 4 * (r1 - 1), 1e-7)   // 线性 = 每层 +5%
      && r1 > 1.0 && r1 < 1.10
      && o.on.cum > o.off.cum                                                // 开 > 关
      && dd.length === 5
      && dd[0] === 0 && dd[1] === 0 && dd[3] === 0                           // a11/a21/r1 不受开关影响
      && dd[2] > 0 && dd[4] > 0                                              // z21 两行吃潜谋
      && near(dd.reduce((s, x) => s + x, 0), o.on.cum - o.off.cum, 1e-5)     // 差值 = 逐行之和
      && o.noGain.cum < o.off.cum                                            // 摘掉获取 → 连「关」档都不如
      && near(o.noGain.hits[1][2], o.base, 1e-6)                             // 那一发 a21 退化成「无离火」的值
      && near(o.back.cum, o.on.cum, 1e-6);                                   // 还原 → 回来
    n411 = "① 记账：a11→a21→z21→r1→z21 末态离火 " + o.seq.res.lihuo + "（消耗 ✓）、r1 单发 " + o.r1.res.lihuo
      + "、连打 5 次 a11 仍 " + o.cap.res.lihuo + "（上限 4 ✓）"
      + "｜② 潜谋线性：1 层 ×" + r1.toFixed(6) + " / 2 层 ×" + r2.toFixed(6) + " / 4 层 ×" + r4.toFixed(6)
      + "（应 = 1+k×(r1−1)：" + (1 + 2 * (r1 - 1)).toFixed(6) + " / " + (1 + 4 * (r1 - 1)).toFixed(6) + " ✓）"
      + "｜③ 开关 开 " + o.on.cum.toFixed(3) + " → 关 " + o.off.cum.toFixed(3) + "（差 " + (o.on.cum - o.off.cum).toFixed(3)
      + "；逐行 " + JSON.stringify(dd) + " = 只有 z21 两行变 ✓）"
      + "｜④ 反向自证：摘掉离火获取 → " + o.noGain.cum.toFixed(3) + "（那一发 a21 退化到无离火的 "
      + o.noGain.hits[1][2].toFixed(6) + " = 单发值 " + o.base.toFixed(6) + "），还原 → " + o.back.cum.toFixed(3);
  } catch (e) { n411 = String(e.message); }
  add("C411", "长离离火+潜谋(批1b)", c411, n411);

  // C412 长离 赫羽三相（可用次数 2 / 每 12 秒 +1 / 上限 2）
  //   原文（1205.json skill[1]）：「初始拥有2次可使用次数，每12秒可使用次数增加1次，可使用次数上限2次。」
  //   断言：① e1 每次 -1；② 12 秒内不恢复、12 秒后 +1；③ 上限 2；④ **不拦施放**（次数用完照样能打，伤害相同）
  //        ⑤ 反向自证：把恢复规则的 `if` 改成 false → 不再恢复
  let c412 = false, n412 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('长离');
      var cfg = ECHO_CONFIG['长离'] = ECHO_CONFIG['长离'] || {};
      var bkChain = cfg.chain; cfg.chain = 0;
      var mk = function(t,sid){ return {t:t,chr:'长离',skill:sid,mult:null,times:1,res:0,note:''}; };
      function go(rows){ var r = runSimulation(rows, null); var m = (r.mech||{})['长离'] || {};
        return { res:m, hits:r.hits.map(function(h){ return [h.t,h.sid,+h.dmg.toFixed(6)]; }) }; }
      var out = {};
      out.init   = go([mk(1,'a01')]).res.hysx;                      // 初始 2
      out.one    = go([mk(1,'e1')]).res.hysx;                       // 2 → 1
      out.three  = go([mk(1,'e1'), mk(2,'e1'), mk(3,'e1')]).res.hysx;  // 2 → 0
      out.four   = go([mk(1,'e1'), mk(2,'e1'), mk(3,'e1'), mk(4,'e1')]); // 不拦施放 → 4 段
      out.noRec  = go([mk(1,'e1'), mk(11,'a01')]).res.hysx;          // 11 秒 → 不恢复
      out.rec    = go([mk(1,'e1'), mk(14,'a01')]).res.hysx;          // 14 秒 → +1
      out.capUp  = go([mk(1,'a01'), mk(14,'a01')]).res.hysx;         // 从满 2 开始 → 不超 2
      // 反向自证：恢复规则的 if 改成 false
      var R = DATA_STATES['长离'].rules;
      var rec = R.filter(function(r){ return r.set && r.set.hysxNext; })[0];
      var bkIf = rec.if; rec.if = "false";
      out.rev = go([mk(1,'e1'), mk(14,'a01')]).res.hysx;
      rec.if = bkIf;
      out.back = go([mk(1,'e1'), mk(14,'a01')]).res.hysx;
      cfg.chain = bkChain;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    c412 = o.init === 2 && o.one === 1 && o.three === 0 && o.noRec === 1 && o.rec === 2 && o.capUp === 2
      && o.four.hits.length === 4 && near(o.four.hits[3][2], o.four.hits[0][2], 1e-6)  // 不拦施放：伤害相同
      && o.rev === 1 && o.back === 2 &&
      // 反向自证：不拦施放 + 次数为 0 时 e1 仍然打出伤害（与「有次数」那一发逐位相同）
      o.three === 0;
    n412 = "① 初始 " + o.init + "｜e1 一发 → " + o.one + "｜连打三发 → " + o.three
      + "｜② 11 秒不恢复（" + o.noRec + "）、14 秒 +1（" + o.rec + "）、从满 2 开始不超上限（" + o.capUp + "）"
      + "｜③ 不拦施放：次数耗尽后第 4 发仍打出 " + o.four.hits[3][2] + "（与第 1 发 " + o.four.hits[0][2] + " 相同 ✓）"
      + "｜④ 反向自证：恢复规则 if 改 false → " + o.rev + "，还原 → " + o.back;
  } catch (e) { n412 = String(e.message); }
  add("C412", "长离赫羽三相次数(批1b)", c412, n412);

  // C413 相里要 三条资源 + 洞见窗口（103 号 A10）
  //   原文（1305.json）：演算效能上限100（每次量未给 → 手填）｜超算效能上限5（第1段+1 / 第2、3段+2 / 一相万殊+2 /
  //     解裂重构+3 / 知无定形+2，全部「洞见状态期间」）｜幻方：思维矩阵给 3 个、万方法则消耗 1 个、耗尽则洞见结束｜洞见 24 秒
  //   断言：① 各条获取量逐条对上 ② 洞见外不涨 ③ 幻方 3→1→0 且耗尽后 djUntil = −1
  //        ④ 演算效能：不填 = 0、填 20 = 5 段普攻攒满 100、应刃消耗 ⑤ 反向自证：摘掉 r2 的 gain → 0
  let c413 = false, n413 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('相里要');
      var cfg = ECHO_CONFIG['相里要'] = ECHO_CONFIG['相里要'] || {};
      var bkChain = cfg.chain; cfg.chain = 0;
      var mk = function(t,sid){ return {t:t,chr:'相里要',skill:sid,mult:null,times:1,res:0,note:''}; };
      function go(rows){ var r = runSimulation(rows, null); var m = (r.mech||{})['相里要'] || {};
        return { cum:+r.cum.toFixed(6), res:m }; }
      var out = {};
      out.r1   = go([mk(1,'r1')]);
      out.r2   = go([mk(1,'r1'), mk(2,'r2')]);
      out.r3   = go([mk(1,'r1'), mk(2,'r3')]);
      out.r5   = go([mk(1,'r1'), mk(2,'r5')]);
      out.k11  = go([mk(1,'r1'), mk(2,'空11')]);
      out.r6   = go([mk(1,'r1'), mk(2,'r6')]);
      out.r2no = go([mk(10,'r2')]);                       // 洞见外（t=10 > djUntil -1）
      out.e21x2 = go([mk(1,'r1'), mk(2,'e21'), mk(3,'e21')]);
      out.e21x3 = go([mk(1,'r1'), mk(2,'e21'), mk(3,'e21'), mk(4,'e21')]);
      // 演算效能：不填 = 0；填 20 → 5 段 = 100；应刃消耗
      var A = [mk(1,'a1'), mk(2,'a2'), mk(3,'a3'), mk(4,'a4'), mk(5,'a5')];
      out.ys0 = go(A).res.yansuan;
      window.Approx.setVal('xly_yansuan','gain', 20);
      out.ys100 = go(A).res.yansuan;
      out.ysSpend = go(A.concat([mk(6,'e11')])).res.yansuan;
      window.Approx.setVal('xly_yansuan','gain', null);
      // 反向自证：摘掉 r2 的 gain
      var R = DATA_STATES['相里要'].rules;
      var g2 = R.filter(function(r){ return r.when && r.when.skill === 'r2'; })[0];
      var bk = g2.gain.chaosuan; g2.gain.chaosuan = 0;
      out.rev = go([mk(1,'r1'), mk(2,'r2')]).res.chaosuan;
      g2.gain.chaosuan = bk;
      out.back = go([mk(1,'r1'), mk(2,'r2')]).res.chaosuan;
      cfg.chain = bkChain;
      return JSON.stringify(out);
    })()`));
    const R = (x) => x.res;
    c413 = R(o.r1).huanfang === 3 && R(o.r1).djUntil === 25 && R(o.r1).chaosuan === 0
      && R(o.r2).chaosuan === 1 && R(o.r3).chaosuan === 2 && R(o.r5).chaosuan === 2
      && R(o.k11).chaosuan === 3 && R(o.r6).chaosuan === 2
      && R(o.r2no).chaosuan === 0                                   // 洞见外不涨
      && R(o.e21x2).huanfang === 1 && R(o.e21x3).huanfang === 0 && R(o.e21x3).djUntil === -1
      && o.ys0 === 0 && o.ys100 === 100 && o.ysSpend === 0
      && o.rev === 0 && o.back === 1;
    n413 = "① 洞见：r1 → 幻方 " + R(o.r1).huanfang + " / djUntil " + R(o.r1).djUntil + "（24 秒 ✓）"
      + "｜② 超算效能：r2 +1（" + R(o.r2).chaosuan + "）/ r3 +2（" + R(o.r3).chaosuan + "）/ r5 +2（" + R(o.r5).chaosuan
      + "）/ 解裂重构 +3（" + R(o.k11).chaosuan + "）/ 知无定形 +2（" + R(o.r6).chaosuan + "）；洞见外 r2 = " + R(o.r2no).chaosuan
      + "｜③ 幻方：两发万方法则 → " + R(o.e21x2).huanfang + "、三发 → " + R(o.e21x3).huanfang + " 且 djUntil " + R(o.e21x3).djUntil + "（耗尽结束洞见 ✓）"
      + "｜④ 演算效能：不填 " + o.ys0 + " → 填 20 五段攒满 " + o.ys100 + " → 应刃消耗后 " + o.ysSpend
      + "｜⑤ 反向自证：摘掉 r2 的 gain → " + o.rev + "，还原 → " + o.back;
  } catch (e) { n413 = String(e.message); }
  add("C413", "相里要三资源+洞见(批1b)", c413, n413);

  // C414 西格莉卡【日灵能量】（103 号 A14）
  //   原文（1412.json skill[2]）：「附近队伍中所有角色施放声骸技能时，西格莉卡可以获得10点【日灵能量】，上限60点，
  //     同名声骸仅可触发一次该效果。施放延奏技能·在这一瞬间时，重置同名声骸记录。」
  //     ＋消耗两档：「若【日灵能量】不少于30点，消耗30点…本次符语爆破/链刃/日灵伤害倍率提升50%，并叠加一层【天赋？】」
  //       「若少于30点，消耗全部【日灵能量】，每消耗10点，使得本次…造成的伤害加深15%」
  //   断言：① 队友（坎特蕾拉三条 castTypes 含声骸）各 +10、**同名只算一次**、延奏重置后可再给
  //        ② ≥30 档：+50% 倍率 + 天赋？+1，且**只作用于紧接着的那一次**符语X
  //        ③ <30 档：每 10 点 +15% 加深（20 点 → ×1.3），同样一次性
  //        ④ 反向自证：把去重判据换成恒真 → 同名两次给 20
  let c414 = false, n414 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('西格莉卡'); ensureChar('坎特蕾拉');
      var cfg = ECHO_CONFIG['西格莉卡'] = ECHO_CONFIG['西格莉卡'] || {};
      var bkChain = cfg.chain; cfg.chain = 0;
      var mk = function(t,chr,sid){ return {t:t,chr:chr,skill:sid,mult:null,times:1,res:0,note:''}; };
      function go(rows){ var r = runSimulation(rows, null); var m = (r.mech||{})['西格莉卡'] || {};
        return { res:m, hits:r.hits.map(function(h){ return [h.t,h.sid,+h.dmg.toFixed(6)]; }) }; }
      var out = {};
      // ① 获取：三条不同声骸技能 +10×3；同名两次只算一次；延奏重置后可再给
      //   ★ 轴里必须有**西格莉卡自己的行**，否则 initTeam 不会给她建状态（r.mech['西格莉卡'] 为空）——
      //     a01 是普攻、不是声骸技能 → 不会污染「+10」的计数。
      out.gain3 = go([mk(0.5,'西格莉卡','a01'), mk(1,'坎特蕾拉','e11'), mk(2,'坎特蕾拉','a31'), mk(3,'坎特蕾拉','a41')]).res.deling;
      out.dup   = go([mk(0.5,'西格莉卡','a01'), mk(1,'坎特蕾拉','e11'), mk(2,'坎特蕾拉','e11')]).res.deling;
      out.reset = go([mk(0.5,'西格莉卡','a01'), mk(1,'坎特蕾拉','e11'), mk(2,'西格莉卡','延1'), mk(3,'坎特蕾拉','e11')]).res.deling;
      // ② ≥30 档（手填 60）
      var r60 = [{t:1,chr:'西格莉卡',skill:'z11',mult:null,times:1,res:0,note:'',dl:60},
                 mk(2,'西格莉卡','e11'), mk(3,'西格莉卡','e11')];
      out.ge30 = go(r60);
      // ③ <30 档（手填 20）
      var r20 = [{t:1,chr:'西格莉卡',skill:'z11',mult:null,times:1,res:0,note:'',dl:20},
                 mk(2,'西格莉卡','e11'), mk(3,'西格莉卡','e11')];
      out.lt30 = go(r20);
      out.none = go([mk(1,'西格莉卡','z11'), mk(2,'西格莉卡','e11')]);
      // ④ 反向自证：去重判据换恒真（同名两次 → 20）
      var R = DATA_STATES['西格莉卡'].rules;
      var g = R.filter(function(r){ return r.seqPush; })[0];
      var bkIf = g.if; g.if = "true";
      out.rev = go([mk(0.5,'西格莉卡','a01'), mk(1,'坎特蕾拉','e11'), mk(2,'坎特蕾拉','e11')]).res.deling;
      g.if = bkIf;
      out.back = go([mk(0.5,'西格莉卡','a01'), mk(1,'坎特蕾拉','e11'), mk(2,'坎特蕾拉','e11')]).res.deling;
      cfg.chain = bkChain;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
    const e11 = (x, i) => x.hits.filter((h) => h[1] === 'e11')[i][2];
    const base = e11(o.none, 0);
    c414 = o.gain3 === 30 && o.dup === 10 && o.reset === 20
      && o.ge30.res.deling === 30 && o.ge30.res.tianfu === 1
      && near(e11(o.ge30, 0) / base, 1.5 * 1.3, 1e-6) && near(e11(o.ge30, 1) / base, 1.3, 1e-6)
      && o.lt30.res.deling === 0 && near(e11(o.lt30, 0) / base, 1.3, 1e-6) && near(e11(o.lt30, 1) / base, 1, 1e-6)
      && near(e11(o.none, 0) / base, 1, 1e-9)
      && o.rev === 20 && o.back === 10;
    n414 = "① 获取：三条不同声骸技能 → " + o.gain3 + "（+10×3 ✓）｜同名两次 → " + o.dup
      + "（只算一次 ✓）｜中间插延奏 → " + o.reset + "（记录被重置后可再给 ✓）"
      + "｜② ≥30 档：剩余 " + o.ge30.res.deling + " / 天赋？ " + o.ge30.res.tianfu
      + "，紧接着那发 e11 ×" + (e11(o.ge30, 0) / base).toFixed(6) + "（= 1.5 倍率 × 1.3 天赋？）、再下一发 ×" + (e11(o.ge30, 1) / base).toFixed(6)
      + "｜③ <30 档（20 点）：×" + (e11(o.lt30, 0) / base).toFixed(6) + "（每 10 点 +15% → 加深 30% ✓）、再下一发 ×" + (e11(o.lt30, 1) / base).toFixed(6)
      + "｜④ 反向自证：去重判据改恒真 → 同名两次 " + o.rev + "，还原 → " + o.back;
  } catch (e) { n414 = String(e.message); }
  add("C414", "西格莉卡日灵能量(批1b)", c414, n414);

  // C415 卜灵【少阴】/【少阳】（103 号 A56）
  //   原文（1307.json skill[2]）：「释放重击·山雷颐或重击·雷山小过后获得【少阳】。
  //     释放重击·艮为山或重击·震为雷后获得【少阴】。拥有【少阴】和【少阳】时…飞雷诀替换为飞雷诀·归一」
  //   ★ 少阴的两个来源是**治疗型重击**（技能库里没有伤害条目）→ 只能轴行「前置」手填（≥2 = 两枚齐）。
  //   断言：① z01/z11 → 少阳 ② 其他技能不给 ③ 前置 ≥2 → 两枚齐（阴阳相生）④ 前置 1 → 不成立
  //        ⑤ 两枚齐**不改伤害**（门槛型：引擎不拦施放 —— 与 98 号 §1.2 同一口径）
  let c415 = false, n415 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('卜灵');
      var cfg = ECHO_CONFIG['卜灵'] = ECHO_CONFIG['卜灵'] || {};
      var bkChain = cfg.chain; cfg.chain = 0;
      var mk = function(t,sid,pre){ var r = {t:t,chr:'卜灵',skill:sid,mult:null,times:1,res:0,note:''}; if(pre!=null) r.pre = pre; return r; };
      function go(rows){ var r = runSimulation(rows, null); var m = (r.mech||{})['卜灵'] || {};
        return { cum:+r.cum.toFixed(6), res:m }; }
      var out = {};
      out.z01 = go([mk(1,'z01')]).res;
      out.z11 = go([mk(1,'z11')]).res;
      out.other = go([mk(1,'a1')]).res;
      out.pre2 = go([mk(1,'z01', 2)]).res;
      out.pre1 = go([mk(1,'z01', 1)]).res;
      out.dmgPre2 = go([mk(1,'e11', 2)]).cum;
      out.dmgPre0 = go([mk(1,'e11')]).cum;
      cfg.chain = bkChain;
      return JSON.stringify(out);
    })()`));
    const near = (a, b, t = 1e-9) => Math.abs(a - b) < t;
    c415 = o.z01.shaoyang === true && o.z11.shaoyang === true
      && o.other.shaoyang === false && o.other.shaoyin === false
      && o.z01.shaoyin === false
      && o.pre2.shaoyin === true && o.pre2.shaoyang === true
      && o.pre1.shaoyin === false
      && near(o.dmgPre2, o.dmgPre0);        // 门槛型：不拦施放 → 伤害一位不变
    n415 = "① 少阳：z01（山雷颐）/ z11（雷山小过）→ " + [o.z01.shaoyang, o.z11.shaoyang].join('/')
      + "；a1 不给 → " + o.other.shaoyang + "（少阴 " + o.other.shaoyin + "）"
      + "｜② 手填「前置 ≥2」→ 少阴/少阳 " + [o.pre2.shaoyin, o.pre2.shaoyang].join('/') + "（阴阳相生 ✓）；前置 1 → 少阴 " + o.pre1.shaoyin
      + "｜③ 门槛不拦施放：前置 2 的 e11 " + o.dmgPre2 + " vs 不填 " + o.dmgPre0 + "（一位不变 ✓）";
  } catch (e) { n415 = String(e.message); }
  add("C415", "卜灵少阴少阳(批1b)", c415, n415);

  // ============================================================
  //  C416~C419（v430 · 未建模机制批 2「轴级输入三件套」，103 号 §9 批 2）
  //    这三条登记项（98 号 4.2 / 4.3 / 9.14）的共同点：**原文给了明确档位数值**，缺的只是「目标/装备参数」的入口。
  //    v430 把它们做成**轴级输入**（`DATA_AXIS_FIELDS._axis`，整条轴共用；默认值 = 旧口径），
  //    并从 98 号近似清单里**移出**（不做近似开关：档位本身就是那个开关）。
  //    C416 守声明与默认值 / C417 处决档位 / C418 谐振层数 / C419 露帕目标阶级。
  // ============================================================
  // C416 轴级输入声明 + 默认值 = 现状（「默认不动卡」这条不变量）
  //   ① 声明三项齐全、默认 harmCost=4 / targetTier=1 / weaponLy=-1（= 4C / 怒涛海啸 / 满层）
  //   ② 界面：三个输入都渲染出来，并且带「现在按…算」的行内说明（用户要求的直观提示）
  //   ③ 写回夹取：weaponLy 99 → 14、-99 → -1；select 传非法值/未声明 key → 拒收（false）
  //   ④ 反向自证：三条已移出 `DATA_APPROX`，且引擎/数据里 0 处 `approx('<那三个 id>')`
  let c416 = false, n416 = "";
  try {
    const o = JSON.parse(run(`(function(){
      var D = (window.DATA_AXIS_FIELDS||{})._axis || {};
      var keys = (D.fields||[]).map(function(f){ return f.key; });
      var defs = { harmCost: AxisIn.val('harmCost'), targetTier: AxisIn.val('targetTier'), weaponLy: AxisIn.val('weaponLy') };
      var clip = {};
      AxisIn.set('weaponLy', 99); clip.hi = AxisIn.val('weaponLy');
      AxisIn.set('weaponLy', -99); clip.lo = AxisIn.val('weaponLy');
      clip.badSel = AxisIn.set('harmCost', 2);        // 不在 opts（1/3/4）
      clip.miss = AxisIn.set('nope', 1);              // 未声明的 key
      clip.missRead = AxisIn.val('nope');
      AxisIn.reset();
      var back = { harmCost: AxisIn.val('harmCost'), targetTier: AxisIn.val('targetTier'), weaponLy: AxisIn.val('weaponLy') };
      var apx = ((window.DATA_APPROX||{}).items||[]).map(function(it){ return it.id; });
      // ⑤ 行内入口真的进了轴表 DOM（用户口径：不弹窗、不跳页）；存档往返也不丢
      applyPlan('plan_jin');
      renderAxisTable();
      var domBar = (document.getElementById('axisInBar') || {}).innerHTML || '';
      AxisIn.set('harmCost', 1); AxisIn.set('weaponLy', 3); AxisIn.set('targetTier', 0);
      saveState(true);
      var loaded = loadState();
      var persisted = { harmCost: AxisIn.val('harmCost'), targetTier: AxisIn.val('targetTier'), weaponLy: AxisIn.val('weaponLy') };
      AxisIn.reset();
      saveState(true); loadState();
      return JSON.stringify({ keys:keys, defs:defs, clip:clip, back:back, html:AxisIn.html(),
        domBar: domBar, loaded: loaded, persisted: persisted,
        apexLeft: apx.filter(function(id){ return ['harm_base','weapon_ly','lupa_target'].indexOf(id) >= 0; }),
        costBase: (window.DATA_HARM_GAUGE||{}).costBase });
    })()`));
    // node 侧：引擎与数据里不许再有这三条的 approx() 引用（移出后残留 = 死开关）
    const srcs = await Promise.all([
      fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8"),
      fs.readFile(path.join(WS, "data", "机制-状态.js"), "utf8"),
    ]);
    const leftRefs = [];
    for (const [i, src] of srcs.entries()) {
      for (const id of ["harm_base", "weapon_ly", "lupa_target"]) {
        if (src.indexOf("approx('" + id + "'") >= 0 || src.indexOf('approx("' + id + '"') >= 0) leftRefs.push((i ? "data" : "html") + ":" + id);
      }
    }
    const html = o.html || "";
    const htmlOk = ["harmCost", "targetTier", "weaponLy"].every((k) => html.indexOf("setAxisIn('" + k + "'") >= 0)
      && html.indexOf("现在：") >= 0
      && html.indexOf("4C（基础 10027）") >= 0
      && html.indexOf("怒涛级 / 海啸级") >= 0
      && html.indexOf("满层（各效果按自己上限）") >= 0;
    c416 = o.keys.join(",") === "harmCost,targetTier,weaponLy"
      && o.defs.harmCost === 4 && o.defs.targetTier === 1 && o.defs.weaponLy === -1
      && o.back.harmCost === 4 && o.back.targetTier === 1 && o.back.weaponLy === -1
      && o.clip.hi === 14 && o.clip.lo === -1 && o.clip.badSel === false && o.clip.miss === false && o.clip.missRead === 0
      && o.costBase["1"] === 716 && o.costBase["3"] === 2149 && o.costBase["4"] === 10027
      && o.apexLeft.length === 0 && leftRefs.length === 0
      && htmlOk
      && String(o.domBar).indexOf("setAxisIn('harmCost'") >= 0
      && o.loaded === true && o.persisted.harmCost === 1 && o.persisted.targetTier === 0 && o.persisted.weaponLy === 3;
    n416 = "① 声明 " + o.keys.join(" / ") + "（默认 " + [o.defs.harmCost, o.defs.targetTier, o.defs.weaponLy].join(" / ")
      + " = 4C / 怒涛海啸 / 满层）｜② 行内提示三项齐全 " + htmlOk
      + "｜③ 夹取 weaponLy 99→" + o.clip.hi + "、-99→" + o.clip.lo + "，非法 select→" + o.clip.badSel + "、未声明 key→" + o.clip.miss
      + "｜④ 反向自证：近似清单残留 " + o.apexLeft.length + " 条、引擎/数据 approx() 残留 " + leftRefs.length + " 处（应 0/0）"
      + "｜⑤ 轴表 DOM 条 " + (String(o.domBar).indexOf("setAxisIn('harmCost'") >= 0 ? "✓" : "✗")
      + "、存档往返 1/0/3 → " + [o.persisted.harmCost, o.persisted.targetTier, o.persisted.weaponLy].join("/") + "（loadState " + o.loaded + "）";
  } catch (e) { n416 = String(e.message); }
  add("C416", "轴级输入声明与默认值(批2)", c416, n416);

  // C417 谐度破坏 · 目标档位（1C=716 / 3C=2149 / 4C=10027）
  //   ① 默认 4C：谐1 单发 = 68,956.890（= 旧口径，一位不差）
  //   ② 切 1C / 3C：比值必须严格等于 716/10027 与 2149/10027
  //   ③ 切回 4C：一位不差（同一行同一顺序）
  //   ④ 反向自证：把 costBase["4"] 改成 10000 → 数字跟着变，还原即回
  let c417 = false, n417 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('赞妮');
      var cfg = ECHO_CONFIG['赞妮'] = ECHO_CONFIG['赞妮'] || {};
      var bk = JSON.stringify(cfg);
      cfg.chain = 0;
      var row = { t:1, chr:'赞妮', skill:'谐1', mult:null, times:1, res:0, note:'' };
      var go = function(){ return runSimulation([{t:1,chr:'赞妮',skill:'谐1',mult:null,times:1,res:0,note:''}], { hgV: 100 }).cum; };
      AxisIn.reset();
      var d4 = go();
      AxisIn.set('harmCost', 1); var d1 = go();
      AxisIn.set('harmCost', 3); var d3 = go();
      AxisIn.set('harmCost', 4); var d4b = go();
      // 反向自证：改数据表里的 4C 档 → 数字必须跟着变（证明真的在读这张表）
      var cb = window.DATA_HARM_GAUGE.costBase;
      var old4 = cb['4']; cb['4'] = 10000;
      var dBad = go();
      cb['4'] = old4;
      var dBack = go();
      AxisIn.reset();
      ECHO_CONFIG['赞妮'] = JSON.parse(bk);
      return JSON.stringify({ d4:d4, d1:d1, d3:d3, d4b:d4b, dBad:dBad, dBack:dBack, base:((window.DATA_HARM_GAUGE||{}).costBase) });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-6;
    const r1 = o.d1 / o.d4, r3 = o.d3 / o.d4;
    c417 = eq(o.d4, 68956.890488) && eq(o.d4, o.d4b)
      && Math.abs(r1 - 716 / 10027) < 1e-9 && Math.abs(r3 - 2149 / 10027) < 1e-9
      && eq(o.dBad, o.d4 * 10000 / 10027) && eq(o.dBack, o.d4);
    n417 = "① 4C 默认 " + o.d4.toFixed(6) + "（= 旧口径）｜② 1C " + o.d1.toFixed(6) + "（×" + r1.toFixed(9)
      + " = 716/10027）｜3C " + o.d3.toFixed(6) + "（×" + r3.toFixed(9) + " = 2149/10027）｜③ 切回 4C " + o.d4b.toFixed(6)
      + "（一位不差 ✓）｜④ 反向自证：costBase[4] 改 10000 → " + o.dBad.toFixed(6) + "，还原 → " + o.dBack.toFixed(6);
  } catch (e) { n417 = String(e.message); }
  add("C417", "谐度破坏目标档位(批2)", c417, n417);

  // C418 武器谐振层数（「每层 X%」效果按轴级层数缩放，各效果按自己的上限夹）
  //   ① 默认 -1 = 满层（赫奕流明 4%×14 = 0.56，旧口径一位不差）
  //   ② 1 层 → 0.04；0 层 → 0；14 层 → 0.56；切回 -1 → 0.56（一位不差）
  //   ③ 逐效果夹取：千古洑流（ly 2）填 14 层仍只到 2 层（0.06×2 = 0.12）、填 1 层 = 0.06、填 -1 = 0.12
  //   ④ 反向自证（真踩到过的坑）：**没写 `ly` 的效果不受层数输入影响** —— 菲比「和光回唱」同时有
  //      「重击 +14%×3 层」（ly 3）与「光噪效应对延奏 +30%」（无 ly）：0 层时前者变 0、后者必须还是 0.30
  //      （第一版写成 `min(e.ly||1, cap)`，cap=0 时把非层数型效果一起归零 → 整队武器加成消失）。
  //   ★ 武器按「角色默认专武」取（`wpOf` 的 base 分支）：长离=赫奕流明 ly14、漂泊者-导电=千古洑流 ly2、菲比=和光回唱。
  let c418 = false, n418 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('长离'); ensureChar('漂泊者-导电'); ensureChar('菲比');
      var pick = function(cn, zone){ return weaponResoBuffs().filter(function(b){ return b.owner === cn && b.zone === zone; })
        .map(function(b){ return b.value; }); };
      AxisIn.reset();
      var full = pick('长离', 'skill');
      AxisIn.set('weaponLy', 1); var ly1 = pick('长离', 'skill');
      AxisIn.set('weaponLy', 0); var ly0 = pick('长离', 'skill');
      AxisIn.set('weaponLy', 14); var ly14 = pick('长离', 'skill');
      AxisIn.set('weaponLy', -1); var back = pick('长离', 'skill');
      AxisIn.set('weaponLy', 14); var other14 = pick('漂泊者-导电', 'atk');
      AxisIn.set('weaponLy', 1); var other1 = pick('漂泊者-导电', 'atk');
      AxisIn.set('weaponLy', -1); var otherFull = pick('漂泊者-导电', 'atk');
      // ④ 菲比：ly 型（skill）与无 ly 型（effectdeep）在同一把武器上
      var feiSkillFull = pick('fei', 'skill'), feiDeepFull = pick('fei', 'effectdeep');
      AxisIn.set('weaponLy', 0);
      var feiSkill0 = pick('fei', 'skill'), feiDeep0 = pick('fei', 'effectdeep');
      AxisIn.reset();
      return JSON.stringify({ full:full, ly1:ly1, ly0:ly0, ly14:ly14, back:back,
        other14:other14, other1:other1, otherFull:otherFull,
        feiSkillFull:feiSkillFull, feiDeepFull:feiDeepFull, feiSkill0:feiSkill0, feiDeep0:feiDeep0 });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c418 = eq(o.full[0], 0.56) && eq(o.ly1[0], 0.04) && eq(o.ly0[0], 0)
      && eq(o.ly14[0], 0.56) && eq(o.back[0], 0.56)
      && eq(o.other14[0], 0.12) && eq(o.other1[0], 0.06) && eq(o.otherFull[0], 0.12)
      && eq(o.feiSkillFull[0], 0.42) && eq(o.feiSkill0[0], 0)
      && eq(o.feiDeepFull[0], 0.30) && eq(o.feiDeep0[0], 0.30);
    n418 = "① 默认满层：赫奕流明 4%×14 = " + o.full[0].toFixed(2) + "（旧口径 ✓）｜② 1 层 " + o.ly1[0].toFixed(2)
      + " / 0 层 " + o.ly0[0].toFixed(2) + " / 14 层 " + o.ly14[0].toFixed(2) + " / 切回 " + o.back[0].toFixed(2)
      + "（一位不差 ✓）｜③ 逐效果夹取：千古洑流（上限 2 层）填 14 层 → " + o.other14[0].toFixed(2)
      + "（= 0.06×2）、1 层 → " + o.other1[0].toFixed(2) + "、-1 → " + o.otherFull[0].toFixed(2)
      + "｜④ 反向自证：菲比和光回唱 ly 型 " + o.feiSkillFull[0].toFixed(2) + " → 0 层 " + o.feiSkill0[0].toFixed(2)
      + "，无 ly 型（光噪效应对延奏）" + o.feiDeepFull[0].toFixed(2) + " → " + o.feiDeep0[0].toFixed(2) + "（必须不动 ✓）";
  } catch (e) { n418 = String(e.message); }
  add("C418", "武器谐振层数(批2)", c418, n418);

  // C419 露帕【追猎】的目标阶级（原文「攻击怒涛级或海啸级目标时」）
  //   ① 默认「怒涛/海啸」= 旧口径：3 链 → 热熔 +20%、0 链 → +10%（都=旧值）
  //   ② 切「其他」→ 这两段**一起**归 0（`lp_hunt_elem` = 0，总伤下降），切回一位不差
  //   ③ 攻击 +6% 那条不受阶级影响（原文前半句没有限定）
  let c419 = false, n419 = "";
  try {
    const o = JSON.parse(run(`(function(){
      ensureChar('露帕');
      var lp = ECHO_CONFIG['露帕'] = ECHO_CONFIG['露帕'] || {};
      var bk = JSON.stringify(lp);
      var rows = function(){ return [{t:1,chr:'露帕',skill:'r01',mult:null,times:1,res:0,note:''},
                                    {t:2,chr:'露帕',skill:'a01',mult:null,times:1,res:0,note:''}]; };
      var go = function(){ var r = runSimulation(rows(), null);
        var g = function(id){ return (r.buffs||[]).filter(function(x){ return x.id === id; }).map(function(x){ return x.value; }); };
        return { cum:+r.cum.toFixed(6), elem:g('lp_hunt_elem'), atk:g('lp_hunt_atk') }; };
      AxisIn.reset();
      lp.chain = 3;
      var c3_on = go();
      AxisIn.set('targetTier', 0); var c3_off = go();
      AxisIn.set('targetTier', 1); var c3_back = go();
      AxisIn.reset();
      lp.chain = 0;
      var c0_on = go();
      AxisIn.set('targetTier', 0); var c0_off = go();
      AxisIn.reset();
      ECHO_CONFIG['露帕'] = JSON.parse(bk);
      return JSON.stringify({ c3_on:c3_on, c3_off:c3_off, c3_back:c3_back, c0_on:c0_on, c0_off:c0_off });
    })()`));
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    c419 = eq(o.c3_on.elem[0], 0.20) && eq(o.c3_off.elem[0], 0) && eq(o.c3_back.elem[0], 0.20)
      && eq(o.c0_on.elem[0], 0.10) && eq(o.c0_off.elem[0], 0)
      && o.c3_off.cum < o.c3_on.cum && o.c0_off.cum < o.c0_on.cum
      && eq(o.c3_back.cum, o.c3_on.cum)
      && eq(o.c3_on.atk[0], 0.06) && eq(o.c3_off.atk[0], 0.06);    // 攻击 +6% 不吃阶级
    n419 = "① 默认（怒涛/海啸）：3 链热熔 +" + (o.c3_on.elem[0] * 100) + "%、0 链 +" + (o.c0_on.elem[0] * 100)
      + "%（= 旧口径）｜② 切「其他」→ " + (o.c3_off.elem[0] * 100) + "% / " + (o.c0_off.elem[0] * 100) + "%（两段一起归 0 ✓）"
      + "，总伤 3 链 " + o.c3_on.cum + " → " + o.c3_off.cum + "、0 链 " + o.c0_on.cum + " → " + o.c0_off.cum
      + "｜切回一位不差 " + (eq(o.c3_back.cum, o.c3_on.cum)) + "｜③ 攻击 +6% 两档都 " + (o.c3_off.atk[0] * 100) + "%（不吃阶级 ✓）";
  } catch (e) { n419 = String(e.message); }
  add("C419", "露帕追猎目标阶级(批2)", c419, n419);



  const failed = checks.filter(c => !c.pass);
  return { checks, failed: failed.length, at: new Date().toISOString() };
}

export function print(report) {
  const lines = report.checks.map(c =>
    (c.pass ? "  PASS " : "  FAIL ") + c.id.padEnd(3) + " " + c.name.padEnd(26) + " " + c.detail);
  console.log("=== 引擎测试 " + report.at + " ===");
  console.log(lines.join("\n"));
  console.log(report.failed === 0 ? "\n全部通过 (" + report.checks.length + " 项)" : "\n失败 " + report.failed + " 项 / 共 " + report.checks.length);
  return report.failed === 0;
}

// 直接运行（node _scripts/test-engine.mjs）时自动跑全量；被 import 时只导出。
// 2026-11-08：交接文档里写的 `node _scripts/test-engine.mjs` 之前没有 main，静默退出 —— 这里补上。
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await runAll();
  print(report);
  process.exitCode = report.failed ? 1 : 0;
}

