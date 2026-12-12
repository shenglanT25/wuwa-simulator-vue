// _scripts/audit-coverage.mjs —— 全角色 × 机制 × 精确度 覆盖矩阵（B0 · v358）
//
// 目的：把「哪个角色的 技能 / 共鸣链 / 专武 精确到什么程度」变成**机器可重跑**的矩阵，
//       替代手写台账（三份旧文档口径互相矛盾，见 机制交流/25 号文档 §0）。
//
// 用法：
//   node _scripts/audit-coverage.mjs            # 生成 机制交流/27-覆盖矩阵.md 并打印摘要
//   node _scripts/audit-coverage.mjs --stdout    # 只打印，不写文件
//
// 设计原则：
//   1. **只读**：不跑引擎、不改任何数据文件（跑引擎的风险留给 test-engine.mjs）。
//   2. 机械事实（技能数/条目数/字段有无/引擎分支计数）全部由脚本算；
//      人工判断（缺口、分级）集中在下面的 GAPS / STATES / DATA_SOURCE 三张表里，可审计。
//   3. 输出带数据指纹（文件字节数），便于判断是否过期。
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
// ★ v419 迁移批 4-5：引擎/UI 角色名的计数口径搬到这里（与 audit-role-branches.mjs / 测试 C385 共用同一内核）
import { scanRoleBranches } from "./role-branch-scan.mjs";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const OUT_MD = WS + "机制交流\\27-覆盖矩阵.md";
const stdoutOnly = process.argv.includes("--stdout");

// ---------------------------------------------------------------- 人工判断表
// STATES：引擎里已有的角色专属状态对象（来源：鸣潮伤害模拟器.html，v357 实测）
//   ★ v397（迁移批 1）：`zf`/`mo`/`feiState`/`luState`/`qingState`/`qingRes`/`suoRes`/`aimState`/`qxState`
//     这 9 个对象已**物理删除**（迁移批 1 只做减法，未改任何数字）→ 下面只留仍在引擎里的。
//     空数组 = 「这个角色在引擎里没有专属状态对象了」（保留键名是为了让分级口径不变）。
const STATES = {
  赞妮: [],   // v397：zf 已删（焰光/烈阳余烬/灼焰全在 DATA_STATES.赞妮）
  清宵: [],   // v397：qingState/qingRes 已删（全部在 DATA_STATES.清宵）
  达妮娅: [],   // v413 迁移批 3e：daniaExtra 与 dyNext 两个旧对象早已删除（v412 / v410）→ 引擎里已无达妮娅状态对象
  爱弥斯: [],   // v365 B3：aimState 已迁进 DATA_STATES.爱弥斯（同步率/共鸣率仍在内联 aimSync/aimReso，属引擎常量）
  // v419 迁移批 4-5：hg 的**参数**已下沉到 `DATA_HARM_GAUGE`（max/gain/lockout + 谐振场 +50%·25s，
  //   owner=莫宁），宿主对象 hg 属于「目标级共享状态」（处决/锁定/窗口），不是角色专属 → 本表清零。
  莫宁: [],
  锁暝: [],   // v397：suoRes 已删（妄执/念相/禁锁契主/协契全在 DATA_STATES.锁暝；剩 C2/C3 同奏侧写在同奏系统里）
  心: [],   // v408 迁移批 2b-2：xinRes/xinTxy 两个旧对象已删（应世心/照世心/统御众机/霆心域全在 DATA_STATES.心）
  露西: [],   // v364 已迁 DATA_STATES：SQL 一层；v404 批 2a-1：C2 追加 450% 也进 DATA_STATES、C3 落数据侧 harmResp.chainMult → 引擎机制分支 0 处
  西格莉卡: [],   // v364 已迁 DATA_STATES：天赋？层数；无引擎分支
  菲比: [],   // v397：feiState 已删（祈愿/福音/赦罪·告解全在 DATA_STATES.菲比）
  千咲: [],   // v397：qxState 已删（窗口/ICD 在 DATA_STATES.千咲；teamHasQX 等跨系统仍在引擎）
  // v419 迁移批 4-5：resLayers 一直是**行级输入**（→ 声明侧 resCol / DATA_MODS 的 when.resLayers），
  //   引擎里从来没有丹瑾的名字；「这一列填的是什么」改由 `DATA_AXIS_RES_COL` 命名（丹瑾=彤华）。
  丹瑾: [],
  陆·赫斯: [],   // v365 B3：luState 已迁进 DATA_STATES.陆·赫斯（v397 已物理删除）
};
// GAPS：已知未精确项（来源：机制交流/23-未完成核查-v356.md + 22 审核表，v357 复核）
const GAPS = {
  // 「（…）」开头的条目 = 已定性为不做/已收口，不算缺口（不影响分级）
  丽贝卡: "v364 B2：C4 已接（回路 猎手暴伤+30%/铁胆无视15%防御，C4 再 +18%/+9%）；C6 已改「其它来源 ×1.4」乘算（skillBoostMult）；" +
    "缺：延奏【好搭档】机枪塔（2.5%×14s）与「超限」重击加深（0.5%/0.2s，上限35%）未建模；「小孩子才做选择」12s 窗口是 needFlag 手动门",
  达妮娅: "v364 B2：C2【聚爆效应】来源已接（effectMode:聚爆 + applyStacks 1/2 + 集谐·偏移 用 offsetModeIn）；C6 引爆 +200% 与集谐额外干涉已接（引擎）。" +
    "★ v407 迁移批 2b-1（78 号）：**资源机 + 3 条死 MODS 全部声明化** —— 黯核（间隔 12/6 秒、上限 3/5）/ 熵变窗口与形态 / 共形能量 / 虚质粒子 / " +
    "r21 熵变攻击 buff / r02 消耗全部 由 `DATA_STATES.达妮娅` 的规则驱动；67 号 §6-E2 的三条 `DATA_MODS`（a11~a14 +50%、r02 每枚 +150%、C3 +1200%）" +
    "从此真正生效（其中 r02 那条改走 `beforeHit`：MODS 的 add 读命中前快照、读不到本次资源列）；§6-E7 的「黯核没有轴行入口」由 ⑧a 条规则 + " +
    "`SEED_CASES[\"达妮娅|a04\"]={res:5}` 结案（新增 `case/达妮娅/a04`，0/1 链门关、3/6 链门开 → 卡自己链敏感）。" +
    "★ v410 迁移批 3b：**延1 模态延奏已搬净**（`buff[].id` 模板 + `hasBuff` + `when.applied`）。★ v411 迁移批 3c：**C6『每击』buff 已搬净**（每击重写同 id、窗口 `[t,t]` + `buff[].thisHit`）。" +
    "★ v412 迁移批 3d：**C2 与 C6 引爆已搬净**（`phase:\"afterEffects\"` + `when.burst` + `burst` + `write.harmGauge`）。" +
    "★ v413 迁移批 3e：**最后 2 段搬净** —— 【蚀域】走技能级 `r31.repeat`（通用原语 `repeat`：窗口/间隔/次数/起始偏移 + `byChain`）、" +
    "C3 的 +30 协奏能量走 `write:{concerto:30}`（跨系统写，pre 档新通路）→ **引擎里 0 处达妮娅专属机制**。 " +
    "缺（等价迁移未改数字）：虚质粒子按**真实累积**读（现按手填入口）、原文「消耗【虚质粒子】」未建模、" +
    "固有【伪物弥留】（进战斗补 2 枚黯核 / 20 点虚质粒子）与【蚀刻繁彩】（熵变期间队伍热熔 +30% 或谐度破坏增幅 +10/+40）未建模；" +
    "★ 蚀域 4 链次数仍是旧实现的 7 次（原文「3 秒间隔 + 30 秒窗口」应为 10 次）→ 85 号 §5-Q1 待拍板（改 `count:\"auto\"` 即原文口径）",
  露西: "v364 B2：C2 已补（SQL 声明化 270%/560%）★ v404 迁移批 2a-1：C2 的 450% 追加搬进 DATA_STATES、C3「数据崩解倍率+65%」落数据侧 `harmResp.chainMult`（引擎内联清零，进 LEGACY_GONE）；C3 运动失能倍率已接；C5 定性 utility（光学欺骗=护盾，不进伤害）；" +
    "缺：算法压缩状态本体（衍射+65%/根权限/双线程→多线程 施放链）未建模，轴行按技能序列直接排；欺骗程式五种状态的附加与消费未建模",
  西格莉卡: "v364 B2：C3 已接（天赋？上限 2→4 + 我即语义后不再清零），C6 改为逐层（30%+15% 加深 / 7.5% 无视防御，含 q21）；" +
    "缺：天赋？层数靠轴行「前置」（日灵能量＝全队声骸技能 +10/次、上限 60，未建模）；符文/句点/凝语/专注/回声 未建模" +
"｜**v429 未建模批 1b 已接**：【日灵能量】按原文接通（获取 +10/次、上限 60、同名声骸只算一次 + 延奏重置记录；消耗按符语本源 z11 的「≥30 / <30」两档 → +50% 倍率＋1 层天赋？／每 10 点 +15% 加深，作用点是紧接着的那一次符语X）；" +
"她自己的声骸技能不在技能库里 → 自己的那一次用轴行「日灵能量」手填框（`DATA_AXIS_FIELDS` + `initFromAxis.dl`）；**仍未接**：符文（4 枚、成对消耗与三种组合）/ 句点 / 凝语 / 专注 / 回声",
  清宵: "无（v357 已按 mingzuo 收口；v362 已声明化）",
  嘉贝莉娜: "v374 B4：【余火】已做成真实状态（声骸技能 +8/上限 40/恶魔位格后不获取/退出清零），C1/C6 改成按余火逐点动态（0.02/点 cdm、0.00875/点 elemdeep）；C2 内燃烧已建（20% → 2 链 90%）；恶魔位格基础 1.5%/点 vuln 已补；缺：罪火/净炼火每次消耗量（原文未给 → 按 50 秒上限建窗）、【誓猎】死运既定 5%/层×4（5.5s）未建模",
  仇远: "v374 B4：C4 攻击 20% 去掉手动门（原文无条件）；【挑灯问剑】→【竹照】做成真实状态（400 点 → 队伍声骸技能加成 30%/30s）；延1 的「下一位声骸技能伤害加深 50%/14s」补上（cy_outro_skilldeep）；缺：C3「荷蓑出林后下次淋漓醉墨 +600%」仍是 needFlag、万钧一断「暴击>50% 每多 1% → 登场角色爆伤 +2%（≤30%）」要读面板暴击（无桥）、固有【且从容】/【与尔同销万古愁】未建模",
  奥古斯塔: "v374 B4：C6【怒霆】由「所有重击 +100% 倍率」改成 z21/z31 各追加 2 段 100%（append）；【以众愿为冕】导电 15%/层（基础 1 / C1 2 / C6 4 层）补齐；延1「下一位全伤害加深 15%/14s」补上；缺：C2「暴击>100% 每多 1% → 爆伤 +2%（≤100%）」与 C6「暴击>150% 同理（≤50%）」按满额固定值近似（要读面板暴击）",
  尤诺: "v374 B4：C3 的 onlySkills 补齐（越限的弦引 r31 / 强化月弓 a21~a23 / 月弓闪避反击 s21 / e3，原来只有 a11~a13+s11）；**dmg-g5-readers（2026-12-12）已接**：C1/C3 从静态条目改**月相流转真窗**（`res.moonUntil`/`res.moonForm`；进入 r11/r01/r41、流变 e1/e2、C6 e4 再入新月；`yn_moon_atk` / `yn_moon_deep` 窗内写·窗外撤，静态 `ch__1_atk_15`/`ch__3_deep_16` 已删、术语「月相流转」标 `_deprecated`）；仍未接：满月领域时长口径（t+25 vs skillInfo 30s）",
  景燃: "v363：C3【阴阳交错】/固有【阳变阴合】【幽而复明】已按生命换算；C2【命火】倍率门槛原文自相矛盾（待拍板）、C6【万鬼同行】8 次召唤未建模；C5 致死护盾与 C3 鬼护 不进伤害",
  卡提希娅: "v375 B5：C6 拆成两条并做成形态门 —— ①目标受到【芙露德莉斯】的伤害 +40%（onlySkills 精确到芙露德莉斯形态的 16 条，" +
    "卡提希娅形态的 a01~a04/e01/变01/空01 一分不吃）②满层【风蚀效应】再附加 → 立即结算一次（新 zone effectSettle）；" +
    "风蚀来源按原文补齐 8 条（a04+1/e01+2/变01+2 + C3 四条各+2 + C6 的 r1 附加至上限）；C2 的「层数上限+3」补 chain:2 门（原来 0 链也给）。" +
    "v376（44 号 §7-Q3/Q4 拍板落地）：**30 条技能全部改按生命上限**（scale:\"life\"，用户确认她是生命倍率角色）→ 单段伤害 ×30.97（标准面板）；" +
    "C2 第二半「下一次直接造成伤害后 附加3层+立刻结算1次（不消耗层数）」做成新原语 zone:\"effectSettleOnce\"（与 C6 的 effectSettle 分开）。" +
    "缺：C2 的触发点「听骑士从心祈愿」没有伤害条（data 无 r01）→ 用 r1（它的替换形态）布防、C2 的「上限+3」仍是 2 链常驻近似；" +
    "「显化」形态本体（体力/芙露德莉斯技能公共冷却）未建模；突破生命 12% 已由 brkOf 接线（v390 B12）",
  白芷: "C4 治疗次数/治疗量未统计（无 healTotal 字段）",
  琳奈: "v365 B3：C3 预调色逐层（dmg-linna-c3-mofei-card 起按原文战斗/非战斗 × 流光高/低时间门生成，只加 e11）、C6 心之彩已建（z02/z11 叠层≤3 → a31/a41 吃 30%/层）；dmg-res-g4/linna-patrol 已接溢彩/流光/本色与巡游状态位；仍缺：颜料本体、C6 另外 5 条功能项",
  心: "v363：C4 已接电磁来源（技能带 effectMode/applyEffect，仅电磁模态）；C5 免死/减伤不进伤害；C1/C3 的电磁效应伤害（霆心域倍率 42%/1500%）与 C6 电磁可暴击 未建模；" +
    "C2 尘愿/承天则 与【应世心】回复 未建模（资源，无伤害）。" +
    "v408（79 号）：**应世心/照世心/统御众机/霆心域 四资源 + 固有【循流引兴替】+ C4 的「附加电磁效应」半条已声明化**" +
    "（`DATA_STATES.心` 4 资源 / 11 规则；两个旧状态对象 xinRes/xinTxy 物理删除）；" +
    "仍留引擎 4 段（都是通用能力缺失）：延奏【身作千灯】「除心以外」缺 `team.except(self)`、" +
    "C1/C3 主动结算电磁效应伤害缺「声明式效应伤害」、电磁 dot 不衰减 + C6 可暴击缺「效应结算修饰」、" +
    "电磁爆发→霆心域缺跨系统返回值通路；同奏系统内 3 段（C4 的获得/响应同奏、C1/C3 同奏模态 buff、6 链同奏上限）归批 4。" +
    "★ v420（92 号）：**同奏那 3 段也已清零** —— C4 的「未拥有并获得/响应同奏」= `DATA_DUET.gates` 的 gain/respond 两条、" +
    "C1/C3 的同奏模态 buff = stacks 两条（含 `offOnFail` 撤销）、6 链上限 +1 = cap 一条；再叠加 v418 的四段，" +
    "**引擎里心的机制内联 0 段、门槛 0 处字面量**",
  穗穗: "v363：C2 已按「触发该效果的角色」给爆伤（山河水境场地未建模）；C1 烟岚攻击提升依赖共鸣效率（面板未建模，B12）；C3 点翠/C4 治疗量 不进伤害。" +
    "v405（76 号）：**C2 事件驱动声明化** —— 「使**触发该效果的角色**暴击伤害提升50%，持续30秒」由 `DATA_STATES.穗穗` 的 pre 规则承担" +
    "（`anyChr` + `when.effAny` 五个效应 + `forChr:[\"{evChr}\"]`），引擎里那条 `buffMap.set(\"ss_c2_cdm\")` 内联已删（机制分支 1 → 0）。" +
    "v403（74 号）：**山河水境的上限加成接通** —— 「为目标附加【光噪效应】/聚爆/霜渐/风蚀…后，使目标对应的【异常效应】层数上限 +3（15 秒，不可叠加）」" +
    "＋「附加【电磁效应】后【电磁效应】和【电磁爆发】上限 +3」→ `DATA_STATES.穗穗` 一条 effectNotice 规则（`effect:\"{effName}\"` 模板）。" +
    "缺/近似：山河水境按「穗穗在队」近似（她的技能库没有【康衢之谣】伤害条目）、C3 的「消耗虚湮 → 湮灭伤害无视防御/抗性」与第三条的两种伤害加成未建模",
  "秧秧·玄翎": "v363：C1 已接【玄翎之影】337.98%（append z52）；C6【止如槁木】与固有【恒守之誓】/【羽誓】未建模；C5 免死不进伤害",
  绯雪: "v364 B2：【霜渐效应】来源已补（a03/a13/a14/a15/空12/空13/z21/r21/r01×4）＋固有【细雪】1 层雪锈爆伤+40%（手动门）。" +
    "v403（74 号）：**【霜冻效应】全部接通** —— 在队时「附加霜渐」改写为霜冻（`SHUANGFROST`）、每次附加按**上限层数**结算一次、" +
    "倍率共用霜渐公式（`EFFECT_F_MULT` 同表 + `ANOM_BASE_90=3674`）、冰冻期间不清零；【霜结】（见心/居合 ≥10 层 → 消耗 10 层 + 2 秒控制、霜罚 e11/e21 移除）；" +
    "【雪锈】1/2/3 层（30% 加深 / 额外 102% 异常倍率，3 链 +488% = 590% / 再 +30% 与 C6 最终 +25%）全部由 `DATA_STATES.绯雪` 7 条声明驱动。" +
    "缺/近似：霜结只建目标状态（官方词条无伤害无数值）、「自身为登场角色」按在队近似、3 链「编入队伍 +1」按进场 init 近似、" +
    "C1 强化霜渐/C2 固有替换 仍属资源未建模",
  菲比: "v378 B6：`feiState`（祈愿/福音/赦罪·告解 + 1·3 链倍率 + 光噪附加）**声明化**到 DATA_STATES.菲比（migrate-fingerprint 4 链 22~24 行逐位等价、测试 C245 两态对拍 + 反向自证）；旧内联分支由 FEATURES.legacyRoleBranches[\"菲比\"]=false 关闭，附加效应走声明 on:\"effects\"（追加顺序与旧 list.push 同位）。缺（全部登记 47 号 §7，本批为等价迁移未改数字，因她在预设队赞菲光里）：【祈愿】上限原文 120（旧口径 100）、【福音】上限原文 60（旧口径 100）、告解 r1 的 +90% 原文挂 C1 但 0 链也给、C3 星辉 +249% 静态条目与声明叠算、C4 目标减抗缺 team、C6「附带一次重击星辉」未建模、延1 原文 528.41% 技能库为 0、静态 fei_c1_mult（延1 触发 +90%）与动态 90% 叠加",
  洛瑟菈: "v364 B2：C2 的霜渐 80% 加深**无落点**（引擎里霜渐本体不结算伤害，旧条目误挂 elemdeep/a21 已删）；C1/C4 的 onlySkills 误锁已修。" +
    "v403（74 号）：**【胶卷】补上缺的消耗侧** —— 历历在目 +4 / 铭记消耗照片 +2 / 队友（除她以外）附加霜渐 → 消耗 1 层 → 追加 2 次霜渐（每 0.5 秒 1 次）；" +
    "**【变焦】**每层使队伍声骸技能暴击伤害 +10%（声骸模态）；两条都是 `DATA_STATES.洛瑟菈` 声明（新原语 on:\"effects\" + excludeSelf + iec + say.times）。" +
    "缺/近似：胶卷「30 秒结束清除全部层数」未建独立窗口（轴内 ≤30 秒）、铭记的「每次消耗照片」只建 a11 一处、共鸣模态未接 CHAR_MODES（C2 两条仍同时生效）",
  夏空: "v375 B5：风蚀来源补齐 5 条（a4/e1/z21/变1/r11 各+1）；延1【和声引风】风蚀效应加深 100%/30s 补上（effectdeep）；" +
    "固有【黎那汐塔之风】四拍重奏 +30% 补上；【音律独奏】全队气动 +24%（只由 a4 触发 —— 原文「共鸣技能生成合奏音影不进入音律独奏」）；" +
    "C1 从「只有 a1 段」改成按「普攻」类型触发；C6 的 220% 追加从 r01 改到 a4（原文是进入音律独奏时）。" +
    "v376（44 号 §7-Q1/Q2 拍板落地）：【音律独奏】**用户 2026-11-16 确认常驻**（dur:999 保留、C239 冻结）；" +
    "C2「歌者的三重华彩持续期间气动+40%」从 dur:999 常驻改成**真实窗口**（引擎原语 untilLeave：r01 开窗 → 夏空离场后继续 → 她再次登场闭合）。" +
    "缺：合奏音影本体（最多 2 个、替身完成攻击）未建模；r11 主音只取绿（风蚀）一种颜色",
  露帕: "v375 B5：【追猎】/【荣光】做成引擎动态状态（r01 开窗 35 秒）—— 追猎攻击 +6%（每层变奏强化再 +6%，额外上限 18%）/" +
    "攻击怒涛·海啸级目标时热熔 +10%（3 名热熔或 C3 起再 +10%）/ 荣光无视 3% 热熔抗 + 每名其他热熔角色 +3%（上限 9%）+ 3 名热熔再 +6%，C3 换成固定 15%；" +
    "v377：荣光封顶改写成「按百分比封顶」`Math.min(0.09, 0.03 + 0.03 × 除露帕外热熔人数)`（3 人队数字一位未变）；" +
    "延1「下一位登场角色热熔加深 20%、普攻加深 25%，14 秒」补上（forNext 两条）。" +
    "缺：追杀状态与变奏替换【你无法逃离！】的自动改写、狼焰/狼魂资源、赛点沸腾窗口未建模（轴行按技能序列排）；目标阶级（`TARGET_CFG.tier`）未建模，追猎按「是怒涛/海啸级」计入",
  弗洛洛: "v375 B5：【余响】做成声明式资源（进入战斗 10 层 / 上限 24 / 强化攻击 +1 / 溢出转爆伤），" +
    "3 条技能级 resPerPoint 迁声明（82.55% 从 a01~a03 挪到原文真正挂的【谱曲终末】a11，上限 10→24），八重奏「每层爆伤 +2.5%、溢出每层 +1%」补上；" +
    "C4 的触发行核对为 `q`（声骸技能本体，合规 code、不是死条目）。" +
    "v377：C6【重世幻象·赫卡忒】216.42% 按原文接线（施放 a21/e11 各追加 1 次、伤害条走「声骸技能·湮灭」、命中得 8 层余响），引擎里「按 r1 触发近似」的内联已删。" +
    "缺：乐声 6 枚的移动/彩乐转化、谱曲 25 秒激活与定音状态未建模；C6 的「不为登场角色 +40% / 为登场角色湮灭 +60%」仍是无条件常驻（原文没给判定字段）；" +
    "「弗洛洛不为队伍中登场角色」这条获取条件在单角色轴里表达不了",
  卜灵: "v375 B5：【电磁效应】来源按原文接通 —— 五雷荡煞阵生成 +6（C5）/ 阵每 2 秒 +2 / 变奏 +4（10 秒一次），" +
    "阵本体每 2 秒的 19.89% 导电伤害按「欠账式补齐」结算；满层溢出→【电磁爆发】→提升下一次触发这条 v371 链条在她身上首次跑通；" +
    "延1「全队伤害加深 15%/30s」补上；删掉两条会双算的手动条目（5 链 6 层电磁、6 链三才合一）。" +
    "缺：少阳/少阴获取（重击四种）与阴阳相生状态未建模（e11 直接可放）；阵的 24 秒结束只在下次 e11/超时时体现，段内时刻按补齐时刻近似；治疗量不进模型" +
"｜**v429 未建模批 1b 已接**：【少阳】来源按原文接上（山雷颐 z01 / 雷山小过 z11 各 1 枚）、【少阴】的两个来源是**治疗型重击**（艮为山/震为雷，技能库无伤害条目）→ 只能轴行「前置 ≥2」手填；两枚齐 = 【阴阳相生】，" +
"★ 门槛**不拦施放**（e11 飞雷诀·归一 排了就打）→ 对 KPI 0 影响",
  // ★ v391：这里是重复的旧「秋水」键（同一对象里后键生效 → 这条从来没被读到），已删除以免误读。
  珂莱塔: "v379 B6 补丁批：两条此前**全库 0 条目**的固有按原文接上 —— 【揭幕者】「共鸣解放新浪潮时代/死兆/致死以终伤害倍率 +80%」" +
    "（`kl_pass_mult`，onlySkills e21/e31/e22，灵萃资源未建模 → 按爆发期常驻近似）、【解离】「攻击携带解离的目标时忽视 18% 防御」" +
    "（`kl_jl_def`，zone:def，她自己 4 条技能施加解离 → 常驻近似）；C4 由「只给她自己那 3 条技能」改成**队伍向**（删 onlySkills，触发 z01/z11/z21 三条都在）。" +
    "缺：灵萃/可塑晶质/镜向箔三条资源未建模（只影响技能序列）；C1 前半 12.5% 暴击仍是 needFlag 手动门（解离现在有落点，可改常驻，待拍板）；" +
    "C6「晶体数量翻倍」未改段数（e31 仍 5 段，只影响偏谐值累积）；C3 碎璃镜花两条落点并存（引擎内联 + 技能库 延2）待二选一",
  布兰特: "v379 B6 补丁批：C1 整条补齐（`blt_c1_dmg`：变奏/空翻 → 造成伤害 +20%×3 层，引擎无「自己身上的层数」原语 → **满层近似 0.60**、窗口 5 秒）；" +
    "C2 的 onlySkills 补上 a11（原文「施放空中攻击**和火焰归亡曲**时暴击提升 30%」）；火焰归亡曲护盾**持续时间**按 skillInfo 15→30 秒。" +
    "C4 判定「不能补」：护盾量 +20% 与「每 1% 共鸣效率回复 6.60 生命」两条都不进伤害乘区，引擎也没有护盾量/治疗量（与固有【领航之焰】治疗 +20% 同一条欠账）。" +
    "缺：C2 后半「440% 热熔爆炸、每秒 1 次最多 2 次」无落点（需目标侧状态 + 队友共鸣技能命中事件）；【喝彩】/燃焰资源未建模；" +
    "C6「再燃 30%」按加算写进 a11 倍率（乘算口径待拍板）；e1 起锚的伤害类型原文未写「此次伤害为普攻伤害」",
  坎特蕾拉: "v379 B6 补丁批：C5「弥漫的织梦水母最大召唤数 +5」落地 —— `expandAuto()` 里按 chain>=5 给 a41.auto.times 21→26" +
    "（v383 B8 起改由 `a41.auto.timesAdd` 数据驱动，引擎不再认角色名），只占位的 `st_ktrl_c5` 已删；输出轴铺开 25 秒弥漫窗口后 @c6 比 @c3 多 5 只（有卡守）。" +
    "缺：迷梦/惊醒目标状态、蜃境 8 秒、【迷离】/【颤栗】资源未建模；固有【毒】「施放声骸技能时湮灭伤害 +6%/10s 可叠 2 层」无条目；" +
    "延奏「下一位登场角色湮灭加深 20%、共鸣技能加深 25%/14s」无条目；专武海的呢喃第 2 层「无视湮灭抗性」被写成无视防御且属性限定丢失（待单独立项）",
  洛可可: "v379 B6 补丁批：C5「重击伤害倍率 +80%」的指代**按项目口径定死** —— `术语约定.md` §6.15「重击伤害 = 伤害类型 type:重击」，" +
    "覆盖 z01/z11/z12/z13/r1/a32 六条（她自己的技能文案三次明写「此次伤害为重击伤害」），r1 同时吃前半 +20% 与后半 +80%（合计 +100%）；" +
    "v378 的两条保留：C1 不是缺口（原文全条无伤害数值，登记 utility·state:\"interrupt\"）、C6 的无视 60% 防御补 onlySkills、专武挂**悲喜剧**。" +
    "缺：`a32` 构筑现实倍率 0（应为 z13 的 100% = 357.86，属推导值不是原文数字）、固有「施放共鸣技能或重击时攻击 +20%/12s」全库无条目、" +
    "C2 按满层 0.40 近似、q_atkfix 按上限 200、套装官方首选【幽夜隐匿之帷】5 件套全库 0 条目",
  赞妮: "v378 B6：`zf`（焰光/烈阳余烬/灼焰形态/3·6 链焰光加成）与 castTypes 全部**声明化**到 DATA_STATES.赞妮（migrate-fingerprint 4 链 × 22 行逐位等价、测试 C244 两态对拍）；【焰光】上限 100/150 走 `res.yan.max` 表达式；「光噪附加即结算」的卡口从「zf 非空」改成「转换器存在」（旧内联与 effectConvert 二选一，不双算）。缺：延1 的「每层烈阳余烬该伤害 +10%」与「清空烈阳余烬」、延1 给队伍的「衍射 +20%/20s」、6 链重斩四技能 +40% 的触发词仍是 z11（只锁一条）、斩棘状态时长（静态条目按 14s 近似）、破袭反击 e12 的「视为光噪效应伤害」；C6 致死护盾按用户要求不做",
  折枝: "v383 B8：**墨鹤 `auto` 声明化** —— 链加层从引擎的 `chrCN(ev.chr)===\"折枝\" && chain>=2` 分支搬进 `data\\角色-技能.js` 的 `r1.auto.timesAdd`（C264：链 0/1 = 21 只、链 2/3/6 = 27 只、前 21 个召唤时刻逐位相同）。" +
    "同批按 1105.json 原文修 4 处：C1 触发点 e01→**e21**（极意·神来之笔）、C3 触发点从「只 e01」改成**按施放类型「共鸣技能」**、C5 从挂在 r1（倍率 0 ⇒ 静默失效）改挂**墨鹤 a11**（7 只 ×140% ⇒ 等效 +46.67%）、C6 白鹤改成引擎追加命中 **357.864%**（神来之笔 298.22%×120%，触发 e11/e21）。" +
    "补齐此前全库 0 条目的三条：固有【挥毫】攻击 6%×3 层、极意·神来之笔「普攻伤害加成 18%/27s」、延奏【提白】冷凝加深 20%。" +
    "缺：灵韵（上限 90）/鹤影·左中右/极意层数三条资源未建模（只影响能否施放，不改数值）、神来之笔的「极意 2 层」门槛未做门、专武琼枝冰绡「延奏时若已累计 3 层则移除全部层数、使自身不在场时普攻 +52%」的层数条件与「不在场」口径未建模（现按常驻窗口近似）、" +
    "**空2（空中短按）伤害类型 data=普攻 而原文分支=共鸣技能**（全库同类 9 条，见 53 号 Q3，未改）",
  相里要: "v383 B8：C1 六段衍构模体（638.2×8% = 51.056）核过在位（引擎内联）；C2 触发点补 e01/r5（原文「施放共鸣技能或思维矩阵」）；" +
    "C3 从「常驻（skill:任意）」改成 **r1 触发的 24 秒窗口** 并把【基本推衍】e01 补进 onlySkills（23 号 P2 的欠账）；C5/C6 核过数值与落点；" +
    "补固有【睿知】导电伤害加成 +5%×4 层（此前全库 0 条目）、【潜心】登记 utility（抗打断，不进伤害）；**专武诸方玄枢首次登记**（白值 587 / 副词条暴击 24.3% / 谐振 全属性 +12% ＋ 解放伤害 +48%/8s）。" +
    "缺：延奏【链式】「下一位登场角色普攻命中时相里要追击 237.63%，持续 8 秒、每 2 秒 1 次、最多 3 次」目前只按「施放延1 打一次 237.63%」近似（需跨角色触发型命中，见 53 号 Q1）；" +
    "演算效能/超算效能/幻方三条资源未建模（应刃 e11、万法则 e21 的门槛）、洞见状态 24 秒与「普攻/重击/共鸣技能替换」未做门；" +
    "C1 的 6 段是否随 C6 的 +76% 一起放大待拍板（现固定 51.056）、C3「该效果最多可触发 5 次」是否 = 可叠 5 层待拍板、专武谐振「施放共鸣技能时延长 5 秒、最多延长 3 次」未建模（现按 8 秒窗口）" +
    "｜**v429 未建模批 1b 已接**：演算效能 / 超算效能 / 幻方 / 洞见 24 秒四条资源进 `DATA_STATES.相里要`（超算效能逐条按原文 +1/+2/+2/+2/+3/+2、幻方 3 个、万方法则消耗 5+1 且耗尽结束洞见）；" +
    "★ 演算效能的**每次获取量原文未给** → 近似项 `xly_yansuan`（手填「每次获取」才算，不填 = 0）；★ 门槛（应刃 / 万方法则）**不拦施放** → 对 KPI 0 影响；" +
    "**仍未接**：「普攻/重击/共鸣技能替换」的界面级替换（轴里直接点技能）、专武谐振「延长 5 秒 ×3」",
  今汐: "v388：今折守**排密 + 韶光改自动**——预设轴 40 → 48 行（守岸人 a4/e11/e21/e31、今汐 a1×2 与凌霄普攻4、首行「今汐 延1·驭时」循环边界行），两行手填 `res:50` 去掉，`FEATURES.resAuto['今汐']` **默认 true** ⇒ 今折守 1,151,568 → **1,079,476（−72,092）**：新增 7 行自身 **+32,267**、韶光 50/50 → 自动 **41/37** **−104,360**（炳星 274,233 → 231,540 / 212,566）。" +
    "**桶规则核对通过**：属性伤害 +1、协同攻击 +2（各按属性分别记 3 秒 ICD，两条**独立效果叠加**），延奏【驭时】窗口内缩到 1 秒、持续 20 秒；" +
    "**密度不是瓶颈**（C293）：无驭时窗口时 3 个桶已饱和（每 3 秒最多 4 点），再补衍射命中一层都多不了 —— 真正的杠杆是驭时窗口；" +
    "**界面开关**：轴编辑器「资源」列有「自动 / 手填」勾选 + 顶部总开关，行诊断显示「自动 N 层 → 倍率」；手填优先（轴行填了值就以手填为起点）。" +
    "v387：**惊龙破空按原文合成「一次施放两段」**（`e42.attach=[{skill:'e41',delay:0.2}]`），只新增两行熠日；**修「引擎识别不到今汐延奏」**（延奏计入切人信号）；" +
    "v384 B9：**固有【凝神】补上**（→ `jin_pass_ning` zone:mult 0.5）；**C5 挂错技能改正**（旧条目挂在 e41 惊龙破空上）；**C4 触发点补 r1**；**C6 拆两半**（e41/e42 ×1.45 ＋ `resBoost`）；**同奏按原文拆开「持续 5 秒」与「每 25 秒只能获得一次」**并声明化到 `window.DATA_DUET`。" +
    "缺：C1 惊蛰层数按满 4 层近似（获得点 e21~e24/e31、消耗点 e41/e42 未做门）；C2「非战斗 4 秒回 50 点韶光」不进伤害；同奏「协奏能量满时只消耗同奏」引擎无能量系统；" +
    "**韶光在轴内攒不到 50**（结构性：衍射桶只在今汐/守岸人站场时有来源，折枝站场段 7.0~10.0 / 15.4~20.6 衍射桶空转）→ 实测 41/37；要真攒满需今汐站场再 +4 秒或第二个协同源（58 号 §4.3 已量化）",
  长离: "v384 B9：**专武【赫奕流明】首次登记**（此前 `DEF_WN` 没这一行 → wpOf 拿不到，白值/副词条/谐振全 0，27 号写「通」；原文 weapon/21020016.json：白值 587 / 暴伤 48.6% / 谐振【灼羽】攻击 +12%、每层共鸣技能伤害 +4% 可叠 14 层）；" +
    "**C1 触发点补全**（原文「赫羽三相或焚身以火」—— 赫羽三相 = 心眼·劫 e1 ＋ 心眼·征 a11 ＋ 心眼·冲 a21，旧条目只有 e1/z21）；" +
    "**C2 触发点改正**（原文「获得【离火】时」→ 离火来源只有 征 a11 / 冲 a21 / 解放 r1，心眼·劫 e1 不给离火）；" +
    "**补延奏【奇正相生】**（下一位热熔加深 20% ＋ 共鸣解放加深 25%/10 秒）与**焰羽**（r1 后 10 秒内焚身以火攻击 +25%）。" +
    "缺：**【离火】资源未建模**（上限 4、征/冲各 +1、解放 +4、焚身以火消耗 4 层 —— 只影响能否施放，不改数值）；" +
    "**固有【潜谋】**（「施放心眼·征/冲时，每有 1 层离火热熔伤害加成 +5%」，满 4 层 = 20%）与 **【散势】**（「施放焚身以火/离火照丹心时热熔 +20% 且攻击造成伤害时忽视 15% 防御」）**原文未给持续时间 → 未接入**（54 号 Q2/Q3）；" +
    "赫羽三相「初始 2 次、每 12 秒 +1、上限 2 次」与心眼 12 秒状态未做门；专武【灼羽】的「每 0.5 秒 +1 层 / 满 14 层 12 秒后清空」按**满层常驻**近似" +
    "｜**v429 未建模批 1b 已接**：【离火】/ 赫羽三相 / 固有【潜谋】三条按原文进 `DATA_STATES.长离`（潜谋 = 每层 +5% 热熔、逐击按层数读，开关 `changli_qianmou`）；" +
    "★ 门槛（焚身以火要 4 层、心眼·劫要次数）**不拦施放**（同达妮娅共形能量：轴里排了什么就打什么）→ KPI 只被潜谋影响；" +
    "**仍未接**：**【散势】**（原文没给持续时间，与潜谋不同 —— 它的 20% 是个没有起止的独立加成）、心眼 12 秒状态未做门、专武【灼羽】仍按满层常驻",
  忌炎: "无（v386 B10 已收口：C5 延奏克己×2.2 补上（jy_c5_mult）；C1 去手动门。近似：C5 攻击 3%×15 层按满层 45% 一处（ch__5_atk_44）、C6 锐意之势 2 层按 +240% 近似）",
  吟霖: "无（v391 B12b 收口 C6【疾霆昭彰】；**v392 收口 C5**：原文「破天雷灭击命中带有缚罪标记/惩罚印记的目标时伤害提升100%」从「近似默认带印记」改成条件门（`needFlag` + `cond:{缚罪标记>=1}`），不填条件/不勾「满足」= 不生效，卡上填「缚罪标记=1」= ×2（C47 四态断言）。C2 去门；C1/C3 倍率条目复核无误）",
  卡卡罗: "无（v391 B12b：C6【最后通牒】按原文接通（死告 z21 → 2 个猎杀影各 100%·导电·共鸣解放 → DATA_STATES.卡卡罗，C308 守）；C5 删掉与 mult 双算的 skill 类型条目（kk_c5_skill）；C1 去门。parallel/dmg-cardo-c3：C3 杀戮武装期间导电+25% 已从手动 cond 门搬到 res.kkSAUntil 真窗口读者，C750/C751 守）",
  白芷: "无（v386 B10 收口治疗量四行 + healTotal；**v392 收口治疗跳数**：延1 按原文「每 3 秒 1 跳 × 30 秒」= `heal.ticks:10`（此前只算 1 跳，累计治疗量与「治疗时」类效果覆盖窗口都少 9 跳；C318/C319 守）；突破生命 12% 接线（v390 B12 起 brkOf 统一读 CHAR_DB.bLife，手工 bz_bp_life 已删）；C3 生命窗口做成 hpPct；C4 三件全接（+2 段由 expandAuto 链判、治疗 ×1.2 走 healChain、每段 +1.2% 生命走 multAdd）；C1/C5 去门。保留的门：C2 需 4 点【念意】）",
  丹瑾: "无（v386 B10 已收口：C6 按原文补触发点 z11/z12 并去门。v405 迁移批 2a-2：C2「对携带【朱蚀之刻】的目标伤害 +20%」"
    + "已声明化（两条互补规则：写 + `buff[].off` 撤销），引擎机制分支 2 → 0。保留的门：C4 彤华≥60 暴击（`机制-修正.js` 的 DATA_MODS）、"
    + "C5 生命<60% 湮灭 —— 都是原文条件，模拟器无输入通路）",
  凌阳: "无（v391 B12b 已收口：C5【蹑罡踏斗】按原文接通（施放 r1 → 额外 200% 攻击·冷凝 → DATA_STATES.凌阳，C309 守；**伤害类型原文未给**，沿用共鸣解放，已登记）；C1/C2 去门；C6 是 z14 后 3 秒窗口。保留：C3 狮子奋迅状态时长原文未给）",
  秋水: "无（v391 B12b 已收口：C3【雾化转场】按原文接通（普攻 5 段 / 空中攻击穿过【雾气】→ 额外 2 颗子弹、单颗 = 那一段倍率的 25%（合计 50%）→ DATA_STATES.秋水 + 雾气窗口：e01/e11 取 skillInfo 分身 8 秒、a4 扩散 1.5 秒，C313 守）；v386 B10 收口项保留（a6/a7 归重击、qs_c6_heavy 改挂 a6/a7 + r1 10 秒窗、C6 暴击窗口 10 秒、C1 去门）。保留近似：C2 攻击 +15% 的「被分身嘲讽的目标」条件按常驻）",
  桃祈: "无（v386 B10 已收口：突破防御 15.2% 接线（v390 B12 起由引擎 brkOf 统一读 CHAR_DB.bDef，手工 tq_bp_def 已删）、C4 防御 +50%/5 秒做成 defPct 窗口、C1/C3/C4 回血护盾改普通 utility 去门。保留：C5 攻防转换 +50% 与 C6 护盾期普攻/重击 +40% 均按条目在位）",
  渊武: "无（v386 B10 已收口：4 条整条缺失的技能补接（a16 三段/a17 五段/a18 蹑风追雷/s11 雷厉风行闪避反击，全 scale:def）、突破防御 15.2% 接线（v390 B12 起 brkOf 统一读 CHAR_DB）、C5 改成 e01 触发 12 秒窗口、C6 全队防御 +32% 做成 defPct、固有【决电】+40% 补上、C1/C2/C4 去门）",
  莫特斐: "v391 B12b：C1【孤独的练习曲】与 C5【葬送的四重奏】已按原文接通（加强音 31.81% / C5 每发 ×50% = 15.905%；C1 是**跨角色协同**，用 append.by=owner 算在莫特斐头上；触发者按原文含莫特斐自己；浮翼狂想窗口按 skillInfo 10 秒、4 链 17 秒 —— 旧实现写 30 秒无出处 → DATA_STATES.莫特斐，C310 守）；延奏重击加深 38%/14 秒、瞄准两条归重击、C2/C4 去门。**仍缺**：共鸣解放自带的【浮翼狂想】被动（登场角色普攻命中 → 1 发 / 重击命中 → 2 发，每 0.35 秒 1 次）未建模（不在本批 7 条内，见 61 号 §7 待办）",
  维里奈: "无（v391 B12b 已收口：C6 后半「星星花绽放命中时触发 1 次协同攻击、伤害等同共鸣解放光合标记」已接通（= r2 协同那一跳 9.95% → DATA_STATES.维里奈，C311 守）；C6 前半 +20% 由 wln_c6_mult 承担；C1~C5 去门。**仍缺**：C6 的回血那半条（等同光合标记治疗量）未接治疗量通路（只有白芷有 heal 字段）；「命中目标时」按每条轴行 1 次的口径）",
  安可: "无（v386 B10：C2 去门。近似：C1 热熔 3%×4 层按满层 12%（ake_c1_elem）、C6 迷失羔羊 5%×5 层按满层 25%（ch__6_atk_53））",
  鉴心: "无（v391 B12b 已收口：C6【向己而生】按原文接通（混元气旋 z1 期间施展冲拳 e21 → 556.67%·气动·**重击**（旧实现借 e21 误作共鸣技能，已改正）；每次气旋 1 次 → DATA_STATES.鉴心，C312 守）；C4「涤净力场 +80%/14 秒」由 jx_c4_mult 承担；C1~C3/C5 去门。保留：运气状态时长取决于【气】消耗（原文未给秒数））",
  秧秧: "无（v386 B10：C2 去门；C1/C3/C4/C5/C6 条目原位复核无误）",
  散华: "无（v386 B10：C3 删掉与条件门叠算的常驻 35%（双算清除），C6 按原文补触发点 z21/z22 并改 20 秒窗口，C2 去门。保留：C3 目标<70% 生命为原文条件门）",
  // ---- v389 B11（1.0 段 · 漂泊者四形态）----
  "漂泊者-导电": "v389 B11：**电磁来源按原文接通**（固有【解明】e11 附加 10 层、C2 r1 附加 5 层 applyChainMin 2），"
    + "满层溢出→【电磁爆发】首次在漂电身上跑通（40 号 §5 N6 结清）；固有【归枢】共鸣技能 +20%/20s 补上；"
    + "延奏【殷殷其雷】电髓「下一位全伤加深 25%/14s」补上；C5 去手动门 + 收成超负荷后 10 秒窗（霆怒 100÷10/秒）。"
    + "保留近似：① 归枢「切换角色提前结束」无原语（无离场即关窗），用 20 秒窗近似；"
    + "② 电髓「附加异常效应后才开始」未建模（forNext 只能在施放者事件触发）→ 取延奏时刻起 14 秒；"
    + "③ 千声翻涌族 5 组重复 code（空14/e211、空15/e212、空16/e213、e29/e214、e210/e215、a05/e02）已把 elem/type 对齐，未删",
  "漂泊者-气动": "v389 B11：C4 触发点按原文收窄到【抃风儛润】（空11/空12，原来无触发技能 = 近似常驻）；"
    + "C6 补第二段 e22（缥缈无相两段）；固有【空渡浮尘】变奏后攻击 +20%/10s 补上；专武血誓盟约首次登记"
    + "（治疗触发 → 空11/r1 加 `heal:true` 事件）。缺/近似：① a5「飞刃伤害」原文（1406.json 全 10 技能）**无此条**，"
    + "疑为旧版残留 → 保留待拍板；② 治疗量按**攻击**结算，引擎 heal 只支持生命% → 只登记事件不写数值；"
    + "③ C2「低血立即回复 10% 已损失」不进伤害；④ 碧霄断行「移除 5 种异常效应各 1 层 → 换 1 层风蚀」未建模",
  "漂泊者-湮灭": "★ v406 迁移批 2a-3（按原文改正、**会动数字**）：C5【万物寂听】的引擎内联（`_mkE(\"a5\", 50, …)`，"
    + "触发技能写成常态第五段 a5、倍率写成 50% of ATK）**已物理删除** → `DATA_STATES` 唯一实现："
    + "`when.skills:[\"a10\"]`（暗流·普攻第五段 228.15%）+ `chainMin:5` + **`gate:{res:\"anyong\",min:1}`（暗涌状态门）**"
    + "+ `append{skill:null, mult:\"228.15*0.5\"}` = 追加一段 114.075%；暗涌由 z11（重击·灭音）写入。"
    + "v389 B11 打底：暗流族 14 条类型按原文改正（a6~a10/下落/闪避反击 = 普攻、破命 z23 = 共鸣技能）；"
    + "C6 暴击 +25% 与固有【变格】湮灭 +20% 去手动门、改 `skill:z11 + untilLeave` 窗口；"
    + "C2（重置 CD）/C3（第 5 段回血）/固有【拢音】（回能）改普通 utility 去门。"
    + "保留近似：暗涌的**结束条件原文未给** → 状态门近似为「进过就一直算」（与 untilLeave 同口径，待拍板）；"
    + "7 组重复 code（z24~z29、z210 与本体 a9/a10/z02/z21/z22/s2/z23）已对齐 type，未删",
  "漂泊者-衍射": "v389 B11：C1/C6 触发点补 e01（原文「浮声千斩**或**其旋音」两个都点名）；"
    + "固有【屏息】回声 a11/a12 ×1.6、固有【静聆】z11 后攻击 +15%/5s 补上（**这两条动了赞菲光基线 +16,230**，"
    + "逐行归因见 59 号 §4）；C4 去门 + 收成 r1 触发 5 秒窗；C3 的 `st_mcs_c3` 与 `ch__3_er_60` 重复 → 删；"
    + "变1 施放类型由 ['共鸣技能'] 改 ['变奏']（四形态同批）。缺：C4 治疗量按攻击结算未建模；"
    + "声骸技能 q 的属性随首位声骸（热熔）→ C2 衍射增伤/C6 衍射减抗都不作用于 q（属性过滤已核）",
};
// 专武：引擎 WEAPONS.DEF_WN 里点名映射的（其余角色用 124 把武器库里的通用武器）
const SIGNATURE_W = new Set(["赞妮", "菲比", "椿", "洛可可", "清宵", "达妮娅", "莫宁", "今汐", "折枝", "守岸人", "心", "锁暝",
  // v375 B5：2.3~2.5 段五人专武补登记（DEF_WN）；同期改正夏空 迅刀→佩枪、露帕 臂铠→长刃
  "夏空", "卡提希娅", "露帕", "弗洛洛", "卜灵",
  // v383 B8：相里要专武【诸方玄枢】首次登记（此前 wpOf 拿不到 → 白值/副词条/谐振全 0，27 号写「通」）
  "相里要",
  // v384 B9：长离专武【赫奕流明】首次登记（同上，27 号写「通」）
  "长离",
  // v389 B11：1.0 段漂泊者四形态的专武首次登记（此前只有衍射显式指定、另外三个 wpOf 拿空）
  "漂泊者-导电", "漂泊者-气动", "漂泊者-湮灭", "漂泊者-衍射"]);

// ---------------------------------------------------------------- 载入数据
const DATA_FILES = ["角色-面板.js", "角色-技能.js", "增益-BUFFS.js", "武器-数据.js", "声骸-套装.js", "声骸-首位.js", "枚举-声骸.js", "枚举-效应.js", "效应-倍率.js", "机制-状态.js", "机制-修正.js", "方案-预设.js", "方案-配装.js", "声骸-推荐.js", "怪物-数据.js", "_manifest.js"];
const ctx = { window: {}, console };
vm.createContext(ctx);
const fingerprints = [];
const missing = [];
for (const f of DATA_FILES) {
  try {
    const src = await fs.readFile(WS + "data\\" + f, "utf8");
    vm.runInContext(src, ctx, { filename: f });
    fingerprints.push([f, Buffer.byteLength(src)]);
  } catch (e) {
    missing.push(f + "（" + String(e.message).split("\n")[0] + "）");
  }
}
const W = ctx.window;
const SKILLS_DB = W.DATA_SKILLS_DB || {};
const CHAR_DB = W.DATA_CHAR_DB || [];
const BUFFS = W.DATA_BUFFS || [];
const BRANCH = W.DATA_SKILL_BRANCH || {};
const STATES_DATA = W.DATA_STATES || {};
const MODS_DATA = W.DATA_MODS || [];
const ECHOES = W.DATA_ECHOES || [];
// v419 迁移批 4-5 的三张新表（只读声明）
const AXIS_FIELDS_DATA = W.DATA_AXIS_FIELDS || {};
const AF_ROWS = Object.keys(AXIS_FIELDS_DATA).filter(k => !k.startsWith("_") && Array.isArray((AXIS_FIELDS_DATA[k] || {}).fields) && AXIS_FIELDS_DATA[k].fields.length);
const AF_FIELDS = AF_ROWS.reduce((a, k) => a + AXIS_FIELDS_DATA[k].fields.length, 0);
const RES_COL_ROWS = Object.keys(W.DATA_AXIS_RES_COL || {}).filter(k => !k.startsWith("_"));
const HG = W.DATA_HARM_GAUGE || {};
const WEAPON_DB = W.DATA_WEAPON_DB || {};
const CHAR_NAMES = CHAR_DB.map(c => c.k);

// 缓存（原文）里的共鸣链：名字归一（漂泊者在缓存里写作「漂泊者·导电」）
const cacheDir = WS + "_scripts\\_appfeng-cache\\";
let mzMap = {};      // 中文名 -> mingzuo 条数
let cacheErr = "";
try {
  const list = JSON.parse(await fs.readFile(cacheDir + "_list.json", "utf8"));
  for (const it of list) {
    try {
      const d = JSON.parse(await fs.readFile(cacheDir + it.id + ".json", "utf8"));
      // 缓存里漂泊者写作「漂泊者·导电」，data 里是「漂泊者-导电」；
      // 而「秧秧·玄翎」「陆·赫斯」本身就带中点 —— 两种写法都登记，别一律替换
      const raw = String(d.name || it.name || "");
      const n = (d.mingzuo || []).length;
      for (const nm of [raw, raw.replace(/·/g, "-")]) {
        if (nm && (!mzMap[nm] || n > mzMap[nm])) mzMap[nm] = n;
      }
    } catch (e) { /* 空壳 json（同名角色第二份）忽略 */ }
  }
} catch (e) { cacheErr = String(e.message); }

// 引擎（HTML）里的角色硬编码盘点
//   ★ v419 迁移批 4-5：**口径换成「执行代码」**（只扫内联 <script>、注释行不计），并统一到
//   `_scripts\role-branch-scan.mjs`（`audit-role-branches.mjs` 与测试 C385 用的是同一个函数）。
//   为什么换：旧口径按字面量全文匹配，会把 1 行**历史注释**（`原来这里两行 chrCN(...)==="折枝"…`）
//   算成 1 处分支 → 「清零」永远差 1；同时它看不见「槽位门后面的内联」（90 号 §2）。
const html = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
const htmlLines = html.split("\n");
const SCAN = scanRoleBranches(html);
const engineChars = [...new Set(SCAN.b1.code.map(h => h.name))];
const ENGINE_COUNT = SCAN.b1.code.length;
// ★ v401 迁移批 2-4：把「角色**查找**」从「机制**分支**」里拆出来单独计数。
//   起因：莫宁的三处机制分支搬净后，正则仍抓到她 —— 剩下的那一处是
//   `const moKey = [...axisChrs].find(function (c) { return chrCN(c) === "莫宁"; })`（跨系统桥要知道「本队在队的那一格」），
//   它不是「只在她是某角色时才生效的机制分支」，混在一起会让「引擎分支」这个指标失准。
// 角色查找族（`.find(function… chrCN(…) === "X" )`，跨系统桥用）：v419 起由扫描器的 B3 单列
const ENGINE_FIND_COUNT = SCAN.b3.code.length;
const engineFindChars = [...new Set(SCAN.b3.code.map(h => h.name))];
const ENGINE_BRANCH_COUNT = ENGINE_COUNT - ENGINE_FIND_COUNT;
const engineBranchChars = engineChars.filter((c) => !engineFindChars.includes(c));
// ★ v398 迁移批 2-1：第二类角色硬编码 —— 「额外命中」那一族用的是 `_cnE === "角色"`
//   （`const _cnE = chrCN(ev.chr)` 的简写），原正则抓不到它，所以 27 号一直少算这一类。
//   单独统计、单独成行，不改上面那两行的历史口径（v391 的 79→54 处是同一个正则算的）。
const engineChars2 = [...new Set(SCAN.b2.code.map(h => h.name))];
const ENGINE_COUNT2 = SCAN.b2.code.length;
const dynBuffSets = (html.match(/buffMap\.set\(/g) || []).length;
const dynPush = (html.match(/nowActive\.push/g) || []).length;
const hitOptsAssign = (html.match(/_hitOpts\.[A-Za-z]+\s*=/g) || []).length;

// ---------------------------------------------------------------- 逐角色统计
const byWho = {};
for (const b of BUFFS) {
  const who = String(b.who || b.chr || "?");
  const d = byWho[who] || (byWho[who] = { chain: 0, utility: 0, all: 0, needFlag: 0, dur999: 0, fixed: 0 });
  d.all++;
  if (b.chain) d.chain++;
  if (b.zone === "utility") d.utility++;
  if (b.needFlag) d.needFlag++;
  if (Number(b.dur) >= 999) d.dur999++;
  // 「固定值」近似：常驻 + 没有触发技能 + 没有 onEffect（半永久静态块）
  if (Number(b.dur) >= 999 && !b.onEffect && (!b.skill || b.skill === "任意") && !b.skills) d.fixed++;
}

function chainStatus(chr, cnum, engHas) {
  const list = BUFFS.filter(b => (b.who === chr || b.chr === chr) && Number(b.chain) === cnum);
  if (list.length) {
    const manual = list.some(b => b.needFlag);
    return manual ? "门" : "条";
  }
  if (engHas) return "擎";
  const st = STATES_DATA[chr];
  if (st && Array.isArray(st.rules)) {
    if (st.rules.some(r => String(r.chain || "") === String(cnum))) return "擎";
    // ★ v391 B12b：声明里的链门槛是 `chainMin`（不是 `chain`）—— 之前只认后者，
    //   导致「链条目全在 DATA_STATES 里」的链被误判成「缺」（如吟霖 C6 / 卡卡罗 C6）。
    if (st.rules.some(r => Number(r.chainMin) === Number(cnum))) return "擎";
    // v363：声明里「没有链数门槛」的规则对每条链都生效（如秧秧·玄翎 C1 的召唤）→ 也算有落点
    if (st.rules.some(r => !r.chain && !r.chainMin)) return "擎";
  }
  if (MODS_DATA.some(m => (m.chr === chr) && String(m.chain || "") === String(cnum))) return "擎";
  // ★ v419 迁移批 4-5：**技能级链门槛**也算落点 —— 折枝 C2「墨鹤 +6 只」v383 起就在
  //   `data\角色-技能.js` 的 `r1.auto.timesAdd[{chain:2,add:6}]`（不是 BUFFS / DATA_STATES / MODS）。
  //   以前它显示成「擎」是因为「引擎分支」的假阳性（一行注释提到了折枝），v419 换成执行代码口径后
  //   会掉成「缺」—— 那才是真错。这条补上，技能级声明也能被矩阵看见。
  const _sk = SKILLS_DB[chr] || [];
  const _skChain = _sk.some(s2 => {
    const ta = Array.isArray(s2.timesAdd) ? s2.timesAdd : (s2.auto && Array.isArray(s2.auto.timesAdd) ? s2.auto.timesAdd : []);
    if (ta.some(x => Number(x.chain) === Number(cnum))) return true;
    const rp = Array.isArray(s2.repeat) ? s2.repeat : [];
    if (rp.some(x => (x.byChain || []).some(b => Number(b.chain) === Number(cnum)))) return true;
    return false;
  });
  if (_skChain) return "擎";
  return "缺";
}

function grade(chr, row) {
  // 分级只看"离精确还差什么"，不看条目数：
  //   D 有明确未实现机制（23 号文档口径，GAPS 里以「（…）」开头的视为已定性不做）
  //   C 有状态机（引擎内或已声明）→ 迁移必须做等价证明
  //   A 链条目齐、无手动门、无 utility、无引擎分支 → 纯声明核对
  //   B 其余（多为"有条目但要精确化"或引擎只有少量额外 hit）
  const gap = GAPS[chr] || "";
  if (gap && !/^（/.test(gap) && !/^无/.test(gap)) return "D";
  if (STATES[chr] || row.declStates) return "C";
  if (row.missingChain === 0 && row.needFlag === 0 && row.utility === 0 && !row.engBranch) return "A";
  return "B";
}

const rows = [];
for (const chr of CHAR_NAMES) {
  const sk = SKILLS_DB[chr] || [];
  const b = byWho[chr] || { chain: 0, utility: 0, all: 0, needFlag: 0, dur999: 0, fixed: 0 };
  const engBranch = engineBranchChars.includes(chr) || engineChars2.includes(chr);   // v401：角色查找族不算分支
  const st = STATES_DATA[chr];
  const mods = MODS_DATA.filter(m => m.chr === chr).length;
  const chains = [1, 2, 3, 4, 5, 6].map(n => chainStatus(chr, n, engBranch));
  const row = {
    chr,
    skills: sk.length,
    chainSkills: sk.filter(s => ((s.unlock || {}).chain || 0) > 0).length,
    res: sk.filter(s => s.resPerPoint).length,
    eff: sk.filter(s => s.applyEffect || s.applyOffset || s.offsetMode).length,
    fn: sk.filter(s => s.heal || s.shield || s.utility).length,
    chain: b.chain, utility: b.utility, all: b.all,
    needFlag: b.needFlag, dur999: b.dur999, fixed: b.fixed,
    engBranch, states: (STATES[chr] || []), declared: !!st, declStates: st ? Object.keys(st.res || {}).length : 0, mods,
    chains,
    missingChain: chains.filter(x => x === "缺").length,
    sig: SIGNATURE_W.has(chr) ? "专" : "通",
    mz: mzMap[chr] || 0,
    gap: GAPS[chr] || "",
  };
  row.grade = grade(chr, row);
  rows.push(row);
}

const HOURS = { A: 0.5, B: 1.5, C: 3, D: 5 };
const sumHours = rows.reduce((a, r) => a + HOURS[r.grade], 0);
const num = k => rows.reduce((a, r) => a + r[k], 0);

// ---------------------------------------------------------------- 输出
const L = [];
const push = (...a) => L.push(...a);
push(`# 全角色覆盖矩阵（自动生成 · 请勿手改）`, "");
push(`> 生成器：\`node _scripts/audit-coverage.mjs\`　｜　输出：本文件 + 控制台摘要`);
push(`> 数据指纹（字节）：${fingerprints.map(([f, n]) => `${f}=${n}`).join("　")}`, "");
push(`> 状态码：**条**=有 BUFFS 条目 ｜ **门**=有条目但带 needFlag 手动门 ｜ **擎**=引擎/声明分支 ｜ **缺**=没找到落点`);
push(`> 分级：A≈0.5h（纯声明核对）｜B≈1.5h（精确化/少量手动门）｜C≈3h（状态机声明化+等价证明）｜D≈5h（缺机制/缺数据来源）`, "");
if (missing.length) push(`> ⚠️ 未载入：${missing.join("；")}`, "");
if (cacheErr) push(`> ⚠️ 原文缓存读取失败：${cacheErr}`, "");
push(`## 0. 汇总`, "");
push(`| 项 | 值 |`, `|---|---|`);
push(`| 角色 | ${rows.length} |`);
push(`| 技能 | ${num("skills")} |`);
push(`| BUFFS（静态） | ${BUFFS.length} |`);
push(`| 链条目 | ${num("chain")} |`);
push(`| utility 条目 | ${num("utility")} |`);
push(`| needFlag 手动门 | ${num("needFlag")} |`);
push(`| dur>=999 常驻 | ${num("dur999")} |`);
push(`| 引擎内联角色分支的角色数 | ${engineBranchChars.length}（共 ${ENGINE_BRANCH_COUNT} 处 chrCN(...)===） |`);
push(`| 引擎内联·角色查找族（跨系统桥用，**不算机制分支**） | ${engineFindChars.length} 角色 / ${ENGINE_FIND_COUNT} 处（v401 起单列：${engineFindChars.join("、") || "无"}） |`);
push(`| 引擎内联角色分支·额外命中族 | ${engineChars2.length} 角色（共 ${ENGINE_COUNT2} 处 \`_cnE ===\`，v398 起单列：${engineChars2.join("、") || "无"}） |`);
push(`| 引擎动态注入 buff | buffMap.set ${dynBuffSets} ｜ nowActive.push ${dynPush} ｜ _hitOpts 赋值 ${hitOptsAssign} |`);
// ★ v419 迁移批 4-5：替代量化（口径 = 执行代码；内核 `_scripts\role-branch-scan.mjs`，与 audit-role-branches / 测试 C385 同一份）
push(`| **执行代码·按角色名机制分支**（B1 机制分支 + B2 额外命中族 + B3 查找族 + B4 axisChrs.has） | **${SCAN.branchTotal} 处**（B1 ${SCAN.b1.code.length} / B2 ${SCAN.b2.code.length} / B3 ${SCAN.b3.code.length} / B4 ${SCAN.b4.code.length}）｜原始文本口径 ${SCAN.b1.raw.length + SCAN.b2.raw.length + SCAN.b3.raw.length + SCAN.b4.raw.length} 处 = 全在注释里 |`);
push(`| 其中「数据键只读视图」\`_mech.get("<字面量>")\`（N1，不是分支） | ${SCAN.n1.code.length} 处：${SCAN.n1.names.join("、") || "无"} |`);
push(`| 槽位派生常量（N2：xinKey/xinName/xinChain/suoKey/suoName/suoChain，owner 在 DATA_BRIDGES） | ${SCAN.n2.code.length} 处 |`);
push(`| 轴行手填字段声明（DATA_AXIS_FIELDS） | ${AF_ROWS.length} 角色 / ${AF_FIELDS} 个字段（${AF_ROWS.join("、") || "无"}） |`);
push(`| 资源列命名（DATA_AXIS_RES_COL） | ${RES_COL_ROWS.length} 角色：${RES_COL_ROWS.join("、") || "无"} |`);
push(`| 偏谐值槽参数（DATA_HARM_GAUGE） | max ${HG.max} ／ gain ${HG.gain} ／ lockout ${HG.lockout} ／ 谐振场 +${(HG.field || {}).boost}·${(HG.field || {}).dur}s（owner ${(HG.field || {}).owner}） |`);
push(`| 状态机（引擎） | ${Object.values(STATES).filter(v => v.length).length} 角色 / ${Object.values(STATES).reduce((a, v) => a + v.length, 0)} 个状态对象（v397 删掉 9 个已声明化旧对象；另有跨角色 \`duet\` 同奏 1 个，今汐/心/锁暝共用） |`);
push(`| 状态机（已声明 DATA_STATES） | ${rows.filter(r => r.declared).length} 角色已声明（其中 ${rows.filter(r => r.declStates).length} 个有资源/规则，其余为「声明为空=确认无状态机」）｜ DATA_MODS ${MODS_DATA.length} 条 |`);
push(`| 原文（mingzuo）可核 | ${rows.filter(r => r.mz >= 6).length}/${rows.length} 角色 |`);
push(`| 分级分布 | A ${rows.filter(r => r.grade === "A").length} ｜ B ${rows.filter(r => r.grade === "B").length} ｜ C ${rows.filter(r => r.grade === "C").length} ｜ D ${rows.filter(r => r.grade === "D").length} |`);
push(`| 角色工作量合计 | ≈ ${sumHours} 人时（不含工具与批验收） |`, "");
push(`> 口径说明：**静态 BUFFS = ${BUFFS.length} 条**（vm 载入实测）。文档里写的「460 条」是旧口径；`, "");
push(`> 另有一条 \`// { id:"da_set_atk", … }\` 被注释掉（谐度破坏增幅不计伤害），所以按 \`id:"\` 正则会多数出 1 条。`, "");

push(`## 1. 主矩阵`, "");
push(`| 角色 | 技能 | 链技 | 资源技 | 效应技 | 功能技 | 链条目 | utility | needFlag | dur999 | C1..C6 | 引擎分支 | 已声明 | 专武 | 原文 | 分级 | 已知缺口 |`);
push(`|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|---|`);
for (const r of rows) {
  push(`| ${r.chr} | ${r.skills} | ${r.chainSkills} | ${r.res} | ${r.eff} | ${r.fn} | ${r.chain} | ${r.utility} | ${r.needFlag} | ${r.dur999} | ${r.chains.join("")} | ${r.engBranch ? "Y" : ""} | ${r.declared ? (r.declStates ? r.declStates + "资源" : "0资源") + (r.mods ? "+" + r.mods + "修正" : "") : ""} | ${r.sig} | ${r.mz >= 6 ? "6" : r.mz || "—"} | **${r.grade}** | ${r.gap || ""} |`);
}

push("", `## 2. 近似源清单（本轮要收敛的三类）`, "");
push(`### 2.1 needFlag 手动门（${num("needFlag")} 条）`, "");
const manual = BUFFS.filter(b => b.needFlag);
push(`| 角色 | id | 名称 | zone | value |`, `|---|---|---|---|---|`);
for (const b of manual) push(`| ${b.who || b.chr} | \`${b.id}\` | ${b.name || ""} | ${b.zone} | ${b.value} |`);
push("", `### 2.2 utility 未数值化（${num("utility")} 条）`, "");
push(`| 角色 | id | 名称 | 占位 dur |`, `|---|---|---|---|`);
for (const b of BUFFS.filter(x => x.zone === "utility")) push(`| ${b.who || b.chr} | \`${b.id}\` | ${b.name || ""} | ${b.dur} |`);

push("", `## 3. 引擎硬编码盘点`, "");
push(`角色名比较出现在这些角色上（${ENGINE_COUNT} 处执行代码：机制分支 ${ENGINE_BRANCH_COUNT} + 角色查找 ${ENGINE_FIND_COUNT}）：${engineChars.join("、") || "无"}`, "");
push(`> 口径（v419 起）：**只算执行代码** —— 只扫内联 \`<script>\`、行首 \`//\` 与 \`/* … */\` 块内的行不计；`, "");
push(`> 原始文本口径还有 ${SCAN.b1.raw.length + SCAN.b2.raw.length + SCAN.b3.raw.length + SCAN.b4.raw.length} 处，全部落在注释里（历史说明），逐条见 \`node _scripts\\audit-role-branches.mjs\`。`, "");
push(`额外命中族 \`_cnE === "角色"\`（共 ${ENGINE_COUNT2} 处）：${engineChars2.join("、") || "无"}`, "");
push(`状态对象（人工表，见脚本 STATES）：`, "");
push(`| 角色 | 状态对象 |`, `|---|---|`);
for (const [k, v] of Object.entries(STATES)) push(`| ${k} | ${v.join(" ／ ")} |`);

push("", `## 4. 用法规约`, "");
push(`- 本文件**只能由脚本生成**，手工修改会在下次运行被覆盖；要改结论请改 \`_scripts/audit-coverage.mjs\` 里的 GAPS / STATES / SIGNATURE_W 表，并写明依据。`);
push(`- 判据是「落点存在」而不是「效果好」：**有条目 ≠ 精确**。逐条精确度要看 23 号文档与 22 号审核表的备注列。`);
push("");

const md = L.join("\n");
if (!stdoutOnly) await fs.writeFile(OUT_MD, md, "utf8");
console.log(md.split("\n").slice(0, 40).join("\n"));
console.log(`\n…（共 ${L.length} 行）${stdoutOnly ? "" : "已写入 " + OUT_MD}`);
console.log(`\n汇总：角色 ${rows.length} ｜ 技能 ${num("skills")} ｜ BUFFS ${BUFFS.length} ｜ 引擎分支角色 ${engineBranchChars.length}（角色查找另 ${ENGINE_FIND_COUNT} 处） ｜ 分级 A${rows.filter(r => r.grade === "A").length}/B${rows.filter(r => r.grade === "B").length}/C${rows.filter(r => r.grade === "C").length}/D${rows.filter(r => r.grade === "D").length} ｜ ≈${sumHours} 人时`);
