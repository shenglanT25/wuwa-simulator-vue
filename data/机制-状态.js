// data\机制-状态.js —— 声明式角色状态机（B0 · v362 · **已接线**）
//
// 目的：把「资源/层数/形态/窗口」从引擎代码搬到数据里，引擎只做解释（window.Mech）。
//   现状：鸣潮伤害模拟器.html 的 runSimulation 里有 13 个状态对象、约 280 行角色专属代码；
//        本文件是它们的声明化目标形态（重构设计\05 §C「加机制不改调度器」）。
//
// ✅ 当前状态（v362）：引擎已 <script> 载入本文件，`window.Mech` 解释器逐条执行下面的声明。
//   生效条件 = `FEATURES.legacyRoleBranches["<角色>"] === false`（缺省 true = 旧内联分支继续跑）。
//   本版声明并接线的是 **清宵**（逐位等价，见 机制交流/26-声明化迁移台账.md）与 **炽霞**（无状态机样板）。
//   其他 58 个角色仍是 true（旧内联分支），等 B1~B12 逐批翻转。
//   一键回退：把 FEATURES.legacyRoleBranches["清宵"] 改回 true（一行，不动其他代码）。
//
// 原语（9 个，比 25 号计划的 8 个多一个 add：用于「目标状态 → 加深」这类无资源消耗的修正）：
//   res                      资源声明 {label,max,init,chainMin,flag,note}（flag:true = 布尔状态，不写 max）
//   rules[].gain/take        事件改变资源（take:"all" 表示清空；被移除的量在表达式里叫 removed）
//   rules[].gate             门槛（资源不足则本条不触发）
//   rules[].set              赋值（值可写表达式，变量：res.<id> / target.<状态名> / chain / removed / pre / flag / t / duet.stacks）
//   rules[].use              把资源换成乘区：{<res>:"<zone>:<每点值表达式>"}（值 × 该资源存量）
//   rules[].add              乘区修正（键 = 引擎 zone 词表；乘算用 mult、加算用 multAdd）
//   rules[].target           目标状态：{name,add,max,dur}（= 旧的 targetState["X"] = {stacks,until}）
//   rules[].append           追加一次 hit（额外段/召唤物/联动技能），配 emit 挂只作用于这一击的 buff
//   rules[].emit             挂动态 buff（{id,zone,value,onlySkills,name}；name 里的 {} 按表达式插值）
//   rules[].buff             （v363 新增）写「生效 buff 表」= 旧代码的 buffMap.set；支持 forNext（下一位登场角色）
//   rules[].log              写账本 hits[].<key>（给测试和 🔍 诊断面板取证）
//
// 事件与阶段（phase 取值只能用引擎词表 pre/max/switch/trigger/effects/dot/harm/before/after/post）：
//   on:"hit"    + phase:"pre"      命中前：快照资源 → 施加 gain/set/clear（顺序同旧内联分支）
//   on:"hit"    + phase:"before"   命中内：由 Engine.Damage.hit 调 Mech 求 add/use（读快照资源 + 实时目标状态）
//   on:"hit"    + phase:"after"    命中后：target / take / append / emit / log
//   on:"harm"                      处决/震谐/集谐结算时（rule.whenDetail 匹配 details[].kind）
//   on:"manual"                    轴行「前置/满足」把资源顶满时（env 里 pre=填的数值、flag=是否勾了满足）
//
// 书写纪律：
//   1. 每条 rule 必须带 `why`，且能指出原文出处（appfeng `_scripts\_appfeng-cache\<id>.json` 的 mingzuo/skillInfo）；
//   2. 与 `增益-BUFFS.js` 的关系：**带触发条件+时长的静态效果写 BUFFS**；**依赖存量/形态的写这里**；
//      两边都写 = 双算（v356 踩过：隐世回光静态 + 动态各算一次）；
//   3. 数值一律按原文，不按"看起来合理"；原文没给的点数就不写，走轴行「前置/满足」手动入口；
//   4. `emit` 造出的 buff 只作用于本次 `append` 出的那一击（等价于旧代码的 `nowActive.slice()` 局部数组），
//      不进 buffMap、不会在后续命中里继续生效。
window.DATA_STATES = {
  _meta: {
    schemaVer: 2,
    build: "v364",
    status: "live（已接线：FEATURES.legacyRoleBranches 为 false 的角色由本文件驱动）",
    updated: "2026-11-15",
    // 已声明（且已接线）/ 待声明（对应 _scripts/audit-coverage.mjs 的 STATES 表）
    live: ["清宵", "炽霞", "锁暝", "秧秧·玄翎", "露西", "西格莉卡"],
    declared: ["清宵", "炽霞", "锁暝", "秧秧·玄翎", "露西", "西格莉卡"],
    pending: ["赞妮", "达妮娅", "爱弥斯", "莫宁", "心", "菲比", "千咲", "陆·赫斯", "丹瑾"],
    source: "_scripts/_appfeng-cache/{id}.json → mingzuo（C1~C6 原文）+ skillInfo（Lv10 倍率）",
    interpreter: "鸣潮伤害模拟器.html → window.Mech（9 原语 / 5 事件阶段；schema 校验见 _scripts/schema-check.mjs S5）",
  },

  // ============================================================
  //  清宵（appfeng 1413）—— 按 v357 引擎行为逐条对应（逐位等价，证据见 26 号台账）
  //  原文依据：1413.json 的 mingzuo C1/C2/C3/C6 + 技能 desc
  //  ★ 与旧内联代码的对应关系（读代码时按这个表找）：
  //    · 琴心/剑韵/金声玉振  → 原 runSimulation「阶段 2/3」4180-4199 行
  //    · 心识锁定（集谐干涉） → 原 TL.harmStep 之后的 4299-4305 行
  //    · 心识锁定加深 / 万物和鸣 / 天钧解锁前 / 弦剑强化 → 原 Engine.Damage.hit 3177-3232 行
  //    · 弦剑挂锁定 + 巨阙灭迹追加 + 天钧收尾 → 原 runSimulation「阶段 7」4731-4759 行
  // ============================================================
  "清宵": {
    appfengId: 1413,
    status: "live（v362 接线，逐位等价；legacy 开关 = FEATURES.legacyRoleBranches[\"清宵\"]）",
    res: {
      jue: { label: "清邪剑诀", max: 25, init: 25, chainMin: 1, note: "1 链进战斗 25 层（上限 25）；0 链没有这个资源" },
      wanwu: { label: "万物和鸣", max: 25, init: 0, note: "3 链：施放弦剑时取心识锁定层数，施放天钧后移除" },
      qin: { label: "琴心", max: 100, init: 0, note: "e01 行罚 +45（金声玉振下再 +30）" },
      jian: { label: "剑韵", max: 100, init: 0, note: "变1 改韵易调 +30 并获得金声玉振" },
      xinjian: { label: "心剑意", max: 100, init: 0, note: "旧实现写而不读（不进任何乘区），保留声明供轴行「前置」与将来接线" },
      jinsheng: { label: "金声玉振", flag: true, init: false },
      z01Boost: { label: "弦剑→下一次天钧 +100%", flag: true, init: false },
      tianUsed: { label: "天钧已解锁", flag: true, init: false },
      tianxin: { label: "天心空明", flag: true, init: true, note: "旧实现写而不读（第 2 链强化由心识锁定层数直接体现）" },
    },
    rules: [
      // ---------- 阶段 pre：命中前的资源结算（对应旧代码 4180-4199）----------
      {
        on: "hit", phase: "pre", when: { skill: "e01" },
        gain: { qin: "45 + (res.jinsheng ? 30 : 0)" },
        set: { jinsheng: false },
        why: "技能 desc —— 浮声一刹·行罚：获得琴心 45；处于金声玉振状态时额外 30，并结束金声玉振",
      },
      {
        on: "hit", phase: "pre", when: { skill: "变1" },
        gain: { jian: "30" }, set: { jinsheng: true },
        why: "技能 desc —— 改韵易调：获得剑韵 30 点并获得金声玉振",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z01" }, clear: ["qin", "jian"],
        why: "技能 desc —— 施放重击·弦剑时消耗全部琴心与剑韵",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z01" }, set: { z01Boost: true },
        why: "技能 desc —— 施放重击·弦剑后，下一次天钧荡煞伤害倍率提升 100%",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z11" },
        set: { tianUsed: true, z01Boost: false, tianxin: false }, clear: ["xinjian"],
        why: "技能 desc —— 施放天钧荡煞后解锁常态天钧、天心空明结束；心剑意用完清空",
      },
      // ---------- 阶段 before：命中内乘区修正（对应旧代码 hit() 3177-3232）----------
      {
        on: "hit", phase: "before",
        when: { skills: ["z01", "a11", "a12", "a13", "a14", "s11", "z11", "r1"] },
        if: "target.心识锁定 > 0",
        add: { deep: "0.02*target.心识锁定 + 0.05*min(7,target.心识锁定)" },
        why: "mingzuo C1/C6 —— 每层【心识锁定】使清宵造成的伤害加深 2%，前 7 层每层额外 5%",
      },
      {
        on: "hit", phase: "before", when: { skill: "z11" }, chainMin: 3,
        if: "res.wanwu > 0",
        add: { mult: "0.03*min(25,res.wanwu)" },
        why: "mingzuo C3【万物和鸣】—— 施放弦剑期间按锁定层数获得，每层使天钧荡煞倍率提升 3%（上限 25 层）",
      },
      {
        on: "hit", phase: "before", when: { skills: ["a11", "a12", "a13", "a14", "s11"] },
        if: "!res.tianUsed",
        add: { mult: "1.0" },
        why: "技能 desc —— 施放天钧荡煞前，昙体仙身普攻/闪避反击伤害倍率提升 100%",
      },
      {
        on: "hit", phase: "before", when: { skill: "z11" },
        if: "res.z01Boost",
        add: { mult: "1.0" },
        why: "技能 desc —— 施放重击·弦剑后，下一次天钧荡煞伤害倍率提升 100%",
      },
      // ---------- 阶段 after：命中后状态推进（对应旧代码 4731-4759）----------
      {
        // 【天心空明】强化：弦剑给目标挂心识锁定（默认 3 层；2 链强化为 6 层，上限 15 / 2 链 25）
        on: "hit", phase: "after", when: { skill: "z01" },
        target: { name: "心识锁定", add: "chain >= 2 ? 6 : 3", max: "chain >= 2 ? 25 : 15", dur: 30 },
        why: "mingzuo C2 —— 天心空明：施放重击·弦剑后目标附加心识锁定 3 层；2 链强化为 6 层、上限 15→25",
      },
      {
        on: "hit", phase: "after", when: { skill: "z01" }, chainMin: 3,
        set: { wanwu: "min(25,target.心识锁定)" },
        why: "mingzuo C3 —— 【万物和鸣】层数 = 施放弦剑期间目标心识锁定层数（上限 25）",
      },
      {
        on: "hit", phase: "after", when: { skill: "z01" }, chainMin: 6,
        set: { jue: "min(25,target.心识锁定)" },
        why: "mingzuo C6 —— 施放弦剑期间按心识锁定层数获得同等层数【清邪剑诀】（上限 25）",
      },
      {
        // 1 链【巨阙灭迹】：普攻·弦剑 / 空中攻击·弦剑 / 普攻·昙体仙身 造成伤害后，
        //   若持有【清邪剑诀】，移除全部层数并追加一次巨阙灭迹（a9：400% 气动、普攻伤害），每秒至多 1 次；
        //   每移除 1 层使目标受巨阙灭迹伤害 +4%/2s；6 链再按心识锁定层数加深。
        on: "hit", phase: "after",
        when: { skills: ["a01", "a02", "a03", "a04", "空1", "空2", "空3", "空4", "a11", "a12", "a13", "a14"] },
        chainMin: 1, gate: { res: "jue", min: 1 }, icd: 1,
        take: { jue: "all" },
        append: { skill: "a9", times: 1 },
        emit: [
          {
            id: "qing_c1_vuln_dyn", zone: "vuln", value: "0.04*removed", onlySkills: ["a9"],
            name: "清宵1链·巨阙灭迹+4%×{removed}层",
            why: "mingzuo C1 —— 每移除 1 层使目标受到巨阙灭迹的伤害提升 4%，持续 2s（只作用于这一击）",
          },
          {
            id: "qing_c6_vuln2_dyn", zone: "vuln",
            value: "0.02*target.心识锁定 + 0.05*min(7,target.心识锁定)", onlySkills: ["a9"],
            if: "chain >= 6 && target.心识锁定 > 0",
            name: "清宵6链·巨阙灭迹按心识锁定{target.心识锁定}层加深",
            why: "mingzuo C6 —— 巨阙灭迹按心识锁定层数加深：每层 2%，前 7 层每层额外 5%",
          },
        ],
        log: { key: "qingJue", fields: { removed: "removed", lock: "target.心识锁定", left: "res.jue" } },
        why: "mingzuo C1 —— 造成伤害后移除全部【清邪剑诀】并追加巨阙灭迹，每秒至多 1 次",
      },
      {
        on: "hit", phase: "after", when: { skill: "z11" }, set: { wanwu: 0 },
        why: "mingzuo C3 —— 施放天钧荡煞后移除全部【万物和鸣】",
      },
      // ---------- 阶段 harm：队伍每次附加【集谐·干涉】→ 目标 +1 层（3 链 +2 层，上限 15 / 2 链 25）----------
      {
        on: "harm", whenDetail: "集谐·干涉",
        target: { name: "心识锁定", add: "chain >= 3 ? 2 : 1", max: "chain >= 2 ? 25 : 15", dur: 30 },
        why: "mingzuo C2/C3 —— 队伍附加集谐·干涉时目标 +1 层心识锁定；3 链【凝识】升为 +2 层",
      },
      // ---------- 轴行「前置/满足」：z11 顶满心剑意（对应旧代码 4027 行）----------
      {
        on: "manual", when: { skill: "z11" }, set: { xinjian: "pre > 0 ? pre : 100" },
        why: "旧实现：轴行「前置」填点数、或勾「满足」时把心剑意顶满（原文未给每次获得量，只能手动）",
      },
    ],
  },

  // ============================================================
  //  炽霞（appfeng 1202）—— B0 的「最老角色」样板
  //  结论：她**没有状态机，也没有引擎分支**（全文 68 处角色名比较里没有她）。
  //   6 条共鸣链全部落在 `data\增益-BUFFS.js` 的静态条目上 → 声明为空 res/rules 是**正确结果**，
  //   不是「没做」。这里用 chainRefs 把「链 → 条目」的落点写成契约：C179 / schema-check S2 会逐条
  //   校验条目仍存在、岗位（chr/chain/zone/value/needFlag）与声明一致（改了数据没同步声明 = 直接挂）。
  // ============================================================
  "炽霞": {
    appfengId: 1202,
    status: "live（v362；无状态机 → 纯声明 + 静态 BUFFS，legacy 开关对她零影响）",
    res: {},
    rules: [],
    chainRefs: [
      { chain: 1, buff: "chx_c1_crit", zone: "crit", value: 1.00, needFlag: false, why: "C1 —— 施放【轰轰】时必定暴击（e21）" },
      { chain: 2, buff: "st_chx_c2", zone: "utility", needFlag: true, why: "C2 —— 【热压弹】回能（原文未给具体数值 → utility + 手动门）" },
      { chain: 3, buff: "chx_c3_dmg", zone: "dmg", value: 0.40, needFlag: true, why: "C3 —— 目标生命低于 50% 时伤害 +40%（手动勾「满足」）" },
      { chain: 4, buff: "st_chx_c4", zone: "utility", needFlag: true, why: "C4 —— 【热压弹】相关功能性（原文未给数值 → utility + 手动门）" },
      { chain: 5, buff: "chx_c5_atk", zone: "atk", value: 0.30, needFlag: true, why: "C5 —— 【加麻加辣】满层攻击 +30%（手动勾「满足」）" },
      { chain: 6, buff: "ch__6_skill_73", zone: "skill", value: 0.25, needFlag: false, why: "C6 —— 施放【轰轰】后 15s 全队普攻伤害 +25%" },
    ],
    note: "1.0 角色，无资源/形态状态机；链条目 C3/C5 是 needFlag 手动门。声明为空 + chainRefs 契约 = 全量覆盖。",
  },

  // ============================================================
  //  锁暝（appfeng 1312）—— B1 声明化（v363）
  //  原文依据：1312.json 的 mingzuo C1~C6 + 共鸣回路【囚执化念】+ 固有技能【雨浸旧契】【沉契凝锁】
  //  迁移范围 = 原 `suoRes` 五项（妄执/念相/禁锁契主/协契/延奏窗口）+ 禁锁契主的两条乘区（搬去 机制-修正.js）。
  //  ★ 留在引擎里的两块（不是 suoRes，属于别的系统，26 号台账 §4 记录）：
  //    · 破隙（e01）的「移除同奏 + 消耗 20 协奏」→ 同奏系统 / 协奏能量，与 legacy 开关无关；
  //    * C3 的「获得 1 层同奏增益（25s 一次）」、C2 的「下一位登场角色爆伤」→ 同奏系统（B9 统一收）。
  //  ★ 旧内联分支的对应位置（读代码时按这个表找）：
  //    · 妄执/禁锁契主窗口/协契/延奏窗口/念相 → 原 runSimulation「阶段 2/3」4620-4650 行
  //    · 禁锁契主倍率+100%/爆伤+100% → 原 Engine.Damage.hit 3624 行（现为 机制-修正.js 的 MODS 条目）
  // ============================================================
  "锁暝": {
    appfengId: 1312,
    status: "live（v363 接线，逐位等价；legacy 开关 = FEATURES.legacyRoleBranches[\"锁暝\"]）",
    res: {
      wangzhi: { label: "妄执", max: 800, init: 0, note: "共鸣解放/变奏技能 +200；e03/e04 清空（上限 800）" },
      phase: { label: "念相（0=念起 1=念深 2=念劫）", max: 2, init: 0, note: "只做状态展示，不进乘区（旧实现同）" },
      jinsuo: { label: "禁锁契主截止时刻", max: 1e9, init: 0, note: "存的是时间戳 t；e01 破隙 → t+12" },
      xieqi: { label: "协契截止时刻", max: 1e9, init: 0, note: "存时间戳；延1 且有同奏 → t+30" },
      outroWin: { label: "延奏窗口截止时刻", max: 1e9, init: 0, note: "存时间戳；r01/a10 后 8s 内延奏才给协契增伤" },
    },
    rules: [
      // ---------- 妄执获取（共鸣回路【妄执】获取规则）----------
      {
        on: "hit", phase: "pre", when: { skills: ["r01", "变1", "变2", "变3", "变4"] },
        gain: { wangzhi: 200 },
        why: "共鸣回路【妄执】获取规则 —— 施放共鸣解放获得 200 点；施放变奏技能（碎霆/旋雷破同奏）获得 200 点",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e01" },
        set: { jinsuo: "t + 12", wangzhi: 0 },
        why: "固有【沉契凝锁】 —— 施放共鸣技能·拢伞形·破隙：清空妄执、获得禁锁契主（12s）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e03" }, set: { phase: 1, wangzhi: 0 },
        why: "共鸣回路 —— 锁妄念：进入念深，并清空【妄执】",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e04" }, set: { phase: 0, wangzhi: 0 },
        why: "共鸣回路 —— 无舍念：清空【妄执】，施放后回到念起",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["a10", "a11"] }, set: { phase: 2 },
        why: "共鸣回路 —— 刻心念：施放期间进入念劫",
      },
      {
        on: "hit", phase: "after", when: { skills: ["a10", "a11"] }, set: { phase: 0 },
        why: "共鸣回路 —— 刻心念技能结束后进入念起",
      },
      // ---------- 延奏窗口 + 协契（沉契凝锁）----------
      {
        on: "hit", phase: "pre", when: { skills: ["r01", "a10"] }, set: { outroWin: "t + 8" },
        why: "固有【沉契凝锁】 —— 施放共鸣解放或刻心念后 8 秒内，施放延奏技能才触发协契增伤",
      },
      {
        on: "hit", phase: "after", when: { skill: "延1" }, if: "duet && duet.stacks > 0",
        set: { xieqi: "t + 30" },
        buff: [{
          id: "suo_xieqi_elem", name: "锁暝协契·导电增伤", zone: "elem", elemType: "导电",
          value: "0.30 + 0.20*min(2,duet.stacks)", dur: 8, forNext: true, scope: "team", who: "锁暝协契",
          if: "t < res.outroWin",
          why: "固有【沉契凝锁】 —— 拥有同奏并施放延奏技能 → 获得协契 30s；协契期间延奏使下一位登场角色导电伤害加成+30%，每层同奏增益额外+20%（最多+40%），8s",
        }],
        why: "固有【沉契凝锁】 —— 延奏技能 + 同奏 → 协契 30 秒",
      },
    ],
    note: "C1/C4/C5 是静态 BUFFS（suo_c1_mult / suo_c4_atk / suo_c5_mult）；C2/C3 的同奏侧写留在同奏系统（B9 统一收）；" +
      "C6 的「每层同奏增益效果+50%（最多 4 层）」由引擎 _duetCap/`_per` 实现（最多 4 层已建模）。",
  },

  // ============================================================
  //  秧秧·玄翎（appfeng 1610）—— B1（v363）
  //  她**没有引擎分支**（68 处角色名比较里没有她），6 条链中 C2/C3/C4/C6 全在静态 BUFFS；
  //  只有 C1 的「召唤玄翎之影·抗坠」需要额外一段伤害 → 用 append 原语（复用技能库里的 z52，337.98%）。
  //  ★ 未建模（已在 23 号文档登记，不在这条规则里）：
  //    · 固有【恒守之誓】虚湮层数 → 对其加深 10%/层（1-3 层）· 12%/层（4-6 层）
  //    · 共鸣回路【羽誓】虚湮附加 → 重击类暴伤 +25%/层（最多 6 层）
  //    · C6【止如槁木】响应 5 种效应召唤玄翎之影（1s 间隔 / 5 次 / 必定暴击 / 25s 冷却）
  // ============================================================
  "秧秧·玄翎": {
    appfengId: 1610,
    status: "live（v363；无资源状态机，只有 C1 一条追加规则）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", when: { skills: ["e01", "e11"] },
        append: { skill: "z52", times: 1 },
        why: "mingzuo C1 —— 施放共鸣技能·剑式流转·苍/羽时召唤【玄翎之影·抗坠】，造成秧秧·玄翎攻击 337.98% 的湮灭伤害（重击伤害）",
      },
    ],
    note: "C2/C3/C4/C6 全落静态 BUFFS（yy_c2_dmg / yy_c3_deep / yy_c4_atk / yy_c6_vuln + effcap_yyxl）；" +
      "C5 是致死免伤 → 不进伤害。",
  },

  // ============================================================
  //  露西（appfeng 1511）—— B2（v364）
  //  原文依据：1511.json 的 mingzuo C2/C3/C5/C6 + 共鸣回路【黑墙深度】+ 固有【幽灵义体】【进程破解】
  //  这里只声明**依赖存量**的那一条：SQL（算法压缩的 1 层，重击·多线程消耗）。
  //  ★ 静态 BUFFS 承担：C1 攻击 / C3 覆写篡改（倍率+爆伤）/ C3 运动失能倍率 / C4 全队属伤 / C5 utility / C6 易伤。
  //  ★ 引擎承担的：C2 的 450% 追加（「额外命中类共鸣链」）/ C3 数据崩解倍率 ×1.65（harmStep）/ 骇破体系本体。
  // ============================================================
  "露西": {
    appfengId: 1511,
    status: "live（v364 B2：SQL 状态机；其余链条目在静态 BUFFS / 引擎额外命中）",
    res: {
      sql: { label: "SQL", max: 1, init: 0, note: "共鸣回路：施放共鸣技能·死锁(e21) 进入算法压缩并获得 1 层；重击·多线程(z31) 消耗 1 层。原文没给可叠层数 → 按 1 层" },
    },
    rules: [
      {
        on: "hit", phase: "after", when: { skill: "e21" }, if: "res.sql < 1",
        gain: { sql: 1 },
        why: "共鸣回路【算法压缩】—— 施放共鸣技能·死锁后露西进入算法压缩状态，并获得 1 层 SQL（算法压缩状态下再次施放不重复获得）",
      },
      {
        on: "hit", phase: "before", when: { skill: "z31" }, gate: { res: "sql", min: 1 },
        add: { mult: "chain>=2 ? 5.60 : 2.70" },
        why: "共鸣回路 —— 施放重击·多线程时若自身持有 SQL，则使本次伤害倍率提升 270% 并移除 SQL；" +
          "mingzuo C2 —— 共鸣回路·黑墙深度效果中：施放重击·多线程时，若自身持有 SQL，伤害倍率提升效果由 270% 提升至 560%",
      },
      {
        on: "hit", phase: "after", when: { skill: "z31" }, take: { sql: "1" },
        why: "共鸣回路 —— 重击·多线程消耗并移除 SQL（无论是否 2 链消费者一致）",
      },
    ],
    note: "C2 的另外两条：①共鸣解放初始 Ram 24→32（纯资源，不进伤害）②脉冲干扰后 450% 衍射追加（引擎「额外命中类共鸣链」已实现）。" +
      "C5 光学欺骗 = 层数上限 + 受击获得 + 护盾，三条都不产生伤害 → utility（lx_c5_util）。" +
      "未建模：算法压缩状态本身（衍射伤害加成65%/根权限/双线程→多线程的施放链），轴行按技能序列直接排。",
  },

  // ============================================================
  //  西格莉卡（appfeng 1412）—— B2（v364）
  //  原文依据：1412.json 的 mingzuo C1/C2/C3/C6 + 共鸣回路【天赋？】/【符文】/【句点】/【日灵能量】
  //  本轮只声明**天赋？层数**（C3 改上限、C6 逐层加深），因为它是唯一「同一乘区随层数线性变化」的那块。
  //  ★ 静态 BUFFS 承担：C1 倍率 / C2 我即语义倍率 / C4 全队攻击 / C5 解放倍率 / C6 目标受到伤害+30%。
  //  ★ 未建模（写进 29 号报告与 23 号文档）：符文/句点/日灵能量的获取与消耗链、凝语（延奏）、专注/回声、
  //    以及「日灵能量≥30 → 叠 1 层天赋？」这一步（日灵能量来自全队声骸技能，每同名一次 +10、上限 60）。
  // ============================================================
  "西格莉卡": {
    appfengId: 1412,
    status: "live（v364 B2：天赋？层数由轴行「前置」给出；C3 上限 4、C6 逐层修正）",
    res: {
      tianfu: { label: "天赋？", max: 4, init: 0, note: "共鸣回路：重击·符语本源消耗符文、且【日灵能量】≥30 时叠 1 层；基础上限 2 层，3 链起 4 层" },
    },
    rules: [
      {
        on: "manual", set: { tianfu: "min(pre, chain>=3 ? 4 : 2)" },
        why: "mingzuo C3 ——「「天赋？」层数上限改为 4 层」；未改之前上限 2 层（层数由轴行「前置」填，拿不到日灵能量）",
      },
      {
        on: "hit", phase: "before", when: { skills: ["e11", "e21", "e31", "q21"] }, if: "res.tianfu > 0",
        add: {
          deep: "0.30*res.tianfu + (chain>=6 ? 0.15*res.tianfu : 0)",
          def: "chain>=6 ? 0.075*res.tianfu : 0",
        },
        why: "共鸣回路【天赋？】—— 每层使符语爆破/符语链刃/符语日灵/共鸣回路·我即语义伤害加深 30%；" +
          "mingzuo C6 —— 每层再使这四种伤害加深 15%、无视目标 7.5% 防御（至多 60% / 30%）",
      },
      {
        on: "hit", phase: "after", when: { skill: "q21" }, if: "chain < 3",
        clear: ["tianfu"],
        why: "共鸣回路【天赋？】—— 西格莉卡施放共鸣回路·我即语义后该效果结束；mingzuo C3 —— 3 链起「不再结束该效果」",
      },
    ],
    note: "C3 的两条都落在上面（上限 2→4、q21 后不再清零）；「非战斗 30 秒清除全部层数」是脱战行为，不进模拟。" +
      "C6 的「符语系 + 我即语义」四种技能 = e11/e21/e31/q21（旧静态条目漏了 q21，已并入本条）。",
  },
};
