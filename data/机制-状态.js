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
//
// ★ v415 迁移批 4-1：本文件除 `DATA_STATES` 外还有一张**平级的 `window.DATA_FIELDS`**（文件末尾附近）——
//   「队伍级场地 + 段位门」的声明（一个角色开它、任何队员的事件推进它、静态条目的窗口与段位门绑在它身上）。
//   第一个用户 = 守岸人【星域】（浅析/深潜/解限三段）；它是**唯一**持有 `erConv` 换算与名字模板的一族，
//   所以那四条效果仍留在 `data\增益-BUFFS.js`，本表只声明「什么时候算生效」。见 `机制交流\87`。
window.DATA_STATES = {
  _meta: {
    schemaVer: 2,
    build: "v415",
    status: "live（已接线：FEATURES.legacyRoleBranches 为 false 的角色由本文件驱动）",
    updated: "2026-11-19",
    // 已声明（且已接线）/ 待声明（对应 _scripts/audit-coverage.mjs 的 STATES 表）
    live: ["清宵", "炽霞", "锁暝", "秧秧·玄翎", "露西", "西格莉卡", "爱弥斯", "陆·赫斯", "莫宁", "琳奈", "千咲", "嘉贝莉娜", "仇远", "奥古斯塔", "弗洛洛", "漂泊者-湮灭",
      // v391 B12b：追击/协同/召唤七条
      "吟霖", "卡卡罗", "凌阳", "秋水", "莫特斐", "维里奈", "鉴心",
      // v378 B6（此处补登记）：赞妮 / 菲比
      "赞妮", "菲比",
      // v398 迁移批 2-1：折枝 C6 / 夏空 C6 / 珂莱塔 C3 / 丹瑾 C4（前者三条 append，后者走 DATA_MODS）
      "折枝", "夏空", "珂莱塔", "丹瑾",
      // v399 迁移批 2-2：丽贝卡 C6 / 相里要 C1（纯 append；仇远本就在册，本批 +1 条 append）
      "丽贝卡", "相里要",
      // v400 迁移批 2-3：安可 C1（层数驱动热熔增伤）/ 尤诺【苍白死光的祝颂】+【满月领域】
      "安可", "尤诺",
      // v407 迁移批 2b-1：达妮娅（资源机 + 3 条死 MODS 激活；延1/C2/C6引爆/蚀域 4 段仍留引擎）
      "达妮娅",
      // v414 迁移批 3f：景燃（panel.* + C2 命火）/ 卜灵（tick + C5 + 固有 + 雷法三段）/ 釉瑚（seq 吉兆组合）
      // v429 未建模批 1b：长离（离火 / 赫羽三相 记账 + 固有【潜谋】动态加算）
      "景燃", "卜灵", "釉瑚", "长离"],
    declared: ["清宵", "炽霞", "锁暝", "秧秧·玄翎", "露西", "西格莉卡", "爱弥斯", "陆·赫斯", "莫宁", "琳奈", "千咲", "嘉贝莉娜", "仇远", "奥古斯塔", "弗洛洛", "漂泊者-湮灭",
      "吟霖", "卡卡罗", "凌阳", "秋水", "莫特斐", "维里奈", "鉴心", "赞妮", "菲比",
      "折枝", "夏空", "珂莱塔", "丹瑾", "丽贝卡", "相里要", "安可", "尤诺", "达妮娅",
      "景燃", "卜灵", "釉瑚", "长离"],
    pending: ["心"],
    source: "_scripts/_appfeng-cache/{id}.json → mingzuo（C1~C6 原文）+ skillInfo（Lv10 倍率）",
    interpreter: "鸣潮伤害模拟器.html → window.Mech（9 原语 / 5 事件阶段；v391 起 append 支持 by:\"owner\" 跨角色协同；schema 校验见 _scripts/schema-check.mjs S5）",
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
    status: "live（v363；v428 批 1a 补 C6【止如槁木】：资源 + 追加玄翎之影 + 必定暴击）",
    res: {
      // ★ v428 未建模批 1a（103 号 §9.1 第 6 项）—— C6【止如槁木】的四个状态量（全部现有 res 原语）
      zgUntil: { label: "止如槁木截止时刻", max: 1e9, init: -99, note: "施放共鸣技能·剑式流转·苍/羽(e01/e11) 时获得，持续 30 秒；召唤满 5 次后移除" },
      zgLeft: { label: "止如槁木剩余召唤次数", max: 5, init: 0, note: "原文「召唤间隔1秒，召唤5次后移除」" },
      zgNext: { label: "下次可召唤时刻", max: 1e9, init: -99, note: "召唤间隔 1 秒（原文「召唤间隔1秒」）" },
      zgIcd: { label: "止如槁木获取冷却截止", max: 1e9, init: -99, note: "原文「止如槁木的获取冷却时间25秒」" },
    },
    // ★ v432 未建模批 3（103 号 A61 · 层数族）：固有【羽誓】
    //   原文（1610.json skill[2] 共鸣回路·万声浮道 的【羽誓】段，逐字）：
    //     「附近队伍中的角色对目标附加【虚湮效应】时，秧秧·玄翎获得1层羽誓，持续4秒，羽誓获得间隔1秒，
    //       最多叠加6层，秧秧·玄翎为队伍中登场角色时，每层使重击·苍剑式、重击·羽剑式、空中攻击·释羽风落、
    //       普攻·湮象风华、闪避反击·湮象风华的暴击伤害提升25%，至多提升150%。」
    //   ★ 改前：**全库 0 条目**（103 号 A61 的「现在 = 0」这一条是准的）。
    //   ★ 改后：一层 = 25% 爆伤，6 层（至多 150%），4 秒刷新、获取间隔 1 秒（`icd:1`）；
    //     只作用于原文点名的五类技能（`onlySkills` 逐条列出）。
    //     「为队伍中登场角色时」按**在队**近似（引擎没有登场位原语，同 74 号 §1 登记）。
    stack: {
      羽誓: {
        label: "固有·羽誓层数", max: 6, dur: 4, decay: "refresh",
        buff: [{
          id: "yy_gy_yushi", zone: "cdm", per: 0.25,
          onlySkills: ["z21", "z31", "空21", "z41", "z42", "z43", "z44", "z45", "z46"],
          name: "秧秧·玄翎固有·羽誓{res.羽誓}层 重击系爆伤+{25*res.羽誓}%",
        }],
        note: "固有【羽誓】：队伍附加【虚湮效应】→ +1 层（间隔 1 秒、至多 6 层、4 秒），每层使点名五类技能爆伤 +25%",
      },
    },
    rules: [
      // ★★★ v453（M1·机制真缺口 ①）：补上**链数门** `chainMin: 1`。
      //   原文（`_scripts\_appfeng-cache\1610.json` mingzuo[0]【禾雀随风初绽】）逐字：
      //     「施放共鸣技能·剑式流转·苍、共鸣技能·剑式流转·羽时，召唤玄翎之影·抗坠，
      //       造成秧秧·玄翎攻击337.98%的湮灭伤害，此次伤害为重击伤害。」
      //   改前实测（v453 探针 `.jxai\tmp\v453\p1-c1.mjs`）：**0 链就打** —— e01/e11 各追加一条 z52
      //     （各 3,003.3662067465134，两行合计 6,006.732413493027），链 0/1/3 逐位相同 ⇒ 这一格
      //     原先只在「数值」上接了，**没有链数门**（v440 D01 的「该链 0 条引用」讲的就是这个：
      //     全库找不到任何 chain:1 / chainMin:1 的引用点）。原文这条整段属 C1 → 0 链不该有。
      {
        on: "hit", phase: "after", chainMin: 1, when: { skills: ["e01", "e11"] },
        append: { skill: "z52", times: 1 },
        why: "mingzuo C1【禾雀随风初绽】—— 施放共鸣技能·剑式流转·苍/羽时召唤【玄翎之影·抗坠】，" +
          "造成秧秧·玄翎攻击 337.98% 的湮灭伤害（重击伤害）；C1 条款 → 1 链起才有（v453 补链数门）",
      },
      // ★★★ v428 未建模批 1a（103 号 §9.1 第 6 项）—— mingzuo C6【止如槁木】逐字：
      //   「施放共鸣技能·剑式流转·苍、共鸣技能·剑式流转·羽时，获得【止如槁木】，持续30秒。【止如槁木】持续期间，
      //     若秧秧·玄翎为队伍中登场角色，则附近队伍中的角色为目标附加【霜渐效应】、【聚爆效应】、【电磁效应】、
      //     【风蚀效应】、【光噪效应】、【虚湮效应】后，秧秧·玄翎召唤【玄翎之影·止如槁木】攻击目标，造成秧秧·玄翎
      //     攻击337.98%的湮灭伤害。【玄翎之影·止如槁木】的伤害为重击伤害，且必定暴击。
      //     【玄翎之影·止如槁木】召唤间隔1秒，召唤5次后移除【止如槁木】…【止如槁木】的获取冷却时间25秒。」
      //   ★ 六种效应（不是 5 种 —— 103 号 §2.17 A59 写的「5 种」与原文不符，见 104 号 §7 更正）。
      //   ★ 「附加后」的口径与穗穗 C2 同源：`when.effAny` 读**技能声明的附加**（不看层数是否顶到上限/是否被替换）。
      //   ★ 「秧秧·玄翎为队伍中登场角色」= 登场位原语未做（103 号 G3）→ 按「在队」近似，并挂进
      //     `DATA_APPROX.items` 的 `yyxl_onfield`（默认开 = 认为成立；轴行可就地取消，关掉即整条不触发）。
      //   ★ 「必定暴击」用**追加命中专属的 crit +100%**（`emit` = 只给这一击的 buff；先例 = 炽霞 C1 的
      //     `zone:"crit" value:1.00`），`onlySkills:["z52"]` 保证只作用于这一条玄翎之影、不污染该行的其它命中。
      {
        on: "hit", phase: "pre", chainMin: 6, when: { skills: ["e01", "e11"] }, if: "t >= res.zgIcd",
        set: { zgUntil: "t + 30", zgLeft: 5, zgIcd: "t + 25" },
        why: "mingzuo C6 ——「施放共鸣技能·剑式流转·苍/羽时，获得【止如槁木】，持续30秒」＋「获取冷却时间25秒」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, anyChr: true,
        when: { effAny: ["霜渐效应", "聚爆效应", "电磁效应", "风蚀效应", "光噪效应", "虚湮效应"] },
        if: "approx('yyxl_onfield') && res.zgLeft > 0 && t <= res.zgUntil && t >= res.zgNext",
        set: { zgLeft: "res.zgLeft - 1", zgNext: "t + 1", zgUntil: "res.zgLeft > 0 ? res.zgUntil : 0" },
        append: { skill: "z52", times: 1, by: "owner", tag: "秧秧·玄翎6·止如槁木" },
        emit: [{ id: "yy_c6_zg_crit", zone: "crit", value: 1.00, onlySkills: ["z52"],
          why: "mingzuo C6 ——「【玄翎之影·止如槁木】的伤害为…且必定暴击」（+100% 暴击率 → 必暴；先例 = 炽霞 C1）" }],
        why: "mingzuo C6 ——「附近队伍中的角色为目标附加（六种效应）后，召唤【玄翎之影·止如槁木】…337.98% 湮灭伤害，" +
          "为重击伤害且必定暴击；召唤间隔1秒，召唤5次后移除」",
        note: "`anyChr:true` = 队友附加也算（原文「附近队伍中的角色」）；`append.by:\"owner\"` = 这一击算**秧秧·玄翎**头上" +
          "（原文「造成秧秧·玄翎攻击337.98%」，队友触发时不能用队友的技能条/白值）；" +
          "`set` 的第 3 项在次数用尽时把窗口一并关掉（原文「召唤5次后移除【止如槁木】」）",
      },
      // ---------- v432 未建模批 3（103 号 A61）：固有【羽誓】的获取 ----------
      //   `anyChr:true` = 「附近队伍中的角色」都算（原文点名队伍）；`icd:1` = 原文「羽誓获得间隔1秒」。
      //   触发判据用 `when.effAny`（技能**声明附加**了【虚湮效应】），与穗穗 C2 / 止如槁木同源口径。
      {
        on: "hit", phase: "pre", anyChr: true, when: { effAny: ["虚湮效应"] }, icd: 1,
        gain: { 羽誓: 1 },
        why: "固有【羽誓】——「附近队伍中的角色对目标附加【虚湮效应】时，秧秧·玄翎获得1层羽誓，持续4秒，" +
          "羽誓获得间隔1秒，最多叠加6层」（1610.json skill[2]）",
      },
      // ---------- v431 未建模批 1c（103 号 A60）：固有【恒守之誓】----------
      //   原文（`_scripts\_appfeng-cache\1610.json` skill[6]）逐字 ——
      //   「当目标拥有1到3层【虚湮效应】后，每层【虚湮效应】使秧秧·玄翎对其造成的伤害加深10%，最多30%。
      //     当目标拥有4到6层【虚湮效应】后，4到6层【虚湮效应】每层【虚湮效应】使秧秧·玄翎对其造成的伤害加深12%，最多36%。」
      //   ★ 读点：`target['虚湮效应']`（该目标状态由千咲的跨角色规则 `target:{name:"虚湮效应", effect:true}` 写入，
      //     读法与 `target.<状态名>` 同源、不认角色名）。
      //   ★ 分档：≤3 层走 10%/层（封顶 30%），4 层起整条换成 12%/层（封顶 36%）—— 原文是「1到3层」/「4到6层」两段，
      //     不是叠加；写成一次 `min(上限, 每层 × 层数)` 的三元表达式。
      {
        on: "hit", phase: "beforeHit",
        if: "target['虚湮效应'] > 0",
        add: { deep: "target['虚湮效应'] > 3 ? min(0.36, 0.12 * min(6, target['虚湮效应'])) : min(0.30, 0.10 * target['虚湮效应'])" },
        why: "固有【恒守之誓】——「目标拥有1到3层【虚湮效应】后，每层使秧秧·玄翎对其造成的伤害加深10%，最多30%；" +
          "拥有4到6层后，每层加深12%，最多36%」（1610.json skill[6]）",
      },
    ],
    note: "C2/C3/C4 全落静态 BUFFS（yy_c2_dmg / yy_c3_deep / yy_c4_atk + effcap_yyxl）＋ C5 是致死免伤 → 不进伤害。" +
      "**C6【止如槁木】→ 本表 v428 两条规则（获取 30 秒窗/25 秒 ICD + 六效应触发 337.98% 追加、必暴、1 秒间隔、5 次上限）**；" +
      "C6 的另一半「目标受到秧秧·玄翎的重击伤害提升40%（万声皆流）」→ yy_c6_vuln（静态 BUFFS，v363 已在）。" +
      "★ v431 未建模批 1c（103 号 A60）：固有【恒守之誓】已接线（本表最后一条 —— 按目标【虚湮效应】层数分档加深，" +
      "1~3 层 10%/层、4~6 层 12%/层，上限 30%/36%；层数读 `target['虚湮效应']`，该目标状态由千咲的规则写入）。" +
      "★ v432 未建模批 3（103 号 A61）：固有【羽誓】已接线（`stack` 真层数；严格说这是「补 0→有」，不是「满层→真层数」）。" +
      "未建模：【一生一器】风我同频。",
  },

  // ============================================================
  //  露西（appfeng 1511）—— B2（v364）
  //  原文依据：1511.json 的 mingzuo C2/C3/C5/C6 + 共鸣回路【黑墙深度】+ 固有【幽灵义体】【进程破解】
  //  这里声明：SQL（算法压缩的 1 层，重击·多线程消耗）+ C2 的 450% 追加（v404 迁入）。
  //  ★ 静态 BUFFS 承担：C1 攻击 / C3 覆写篡改（倍率+爆伤）/ C3 运动失能倍率 / C4 全队属伤 / C5 utility / C6 易伤。
  //  ★ 数据侧承担：C3「骇破响应·数据崩解倍率 +65%」→ `角色-面板.js` 的 `harmResp.chainMult:{"3":1.65}`
  //    （引擎 `TL.harmStep` 读它；`Mech.harm` 在结算之后跑、改不了倍率，见 26 号 §4.14 D46）。
  //  ★ 引擎承担的：骇破体系本体（偏移 → 干涉 → 响应伤害公式）。
  // ============================================================
  "露西": {
    appfengId: 1511,
    status: "live（v364 B2：SQL 状态机；v404 迁移批 2a-1：C2 的 450% 追加也进声明侧；其余链条目在静态 BUFFS）",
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
      {
        on: "hit", phase: "after", when: { skill: "e11" }, chainMin: 2, append: {
          skill: "z21", times: 1, mult: 450, tag: "露西2·脉冲干扰追加",
        },
        why: "mingzuo C2 —— 施放共鸣技能·脉冲干扰后额外造成 1 次 450% 的衍射伤害，该次伤害为重击伤害" +
          "（借 z21 = 重击·双线程，衍射/重击；原文另有「该次伤害命中目标时额外附加 5 种欺骗程式」，" +
          "欺骗程式体系未建模，只登记）。v404 迁移批 2a-1：从引擎「额外命中族」内联搬来（7177 行）。",
      },
    ],
    note: "C2 三条：①共鸣解放初始 Ram 24→32（纯资源，不进伤害）②脉冲干扰后 450% 衍射追加（上面第三条 append 规则）" +
      "③黑墙深度把 SQL 的 270% 提到 560%（见上面第二条 `add.mult`）。" +
      "C3 三条：①覆写篡改倍率 +50%/爆伤 +100%（静态 BUFFS lx_c3_*）②欺骗程式·运动失能倍率 +65%（静态 BUFFS）" +
      "③骇破响应·数据崩解倍率 +65% —— **在数据侧 `data\\角色-面板.js` 的 `harmResp.chainMult`**" +
      "（`Mech.harm` 只在结算之后跑、改不了倍率，26 号 §4.14 D46）。" +
      "C5 光学欺骗 = 层数上限 + 受击获得 + 护盾，三条都不产生伤害 → utility（lx_c5_util）。" +
      "未建模：算法压缩状态本身（衍射伤害加成65%/根权限/双线程→多线程的施放链），轴行按技能序列直接排；" +
      "欺骗程式五种状态的附加与消费。",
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
    status: "live（v364 B2：天赋？层数由轴行「前置」给出；C3 上限 4、C6 逐层修正；"
      + "v429 未建模批 1b：【日灵能量】获取/两档消耗 + 天赋？联动）",
    res: {
      tianfu: { label: "天赋？", max: 4, init: 0, note: "共鸣回路：重击·符语本源消耗符文、且【日灵能量】≥30 时叠 1 层；基础上限 2 层，3 链起 4 层" },
      // ★ v429 未建模批 1b（103 号 A14）：【日灵能量】—— 原文**给了数**（10/次、上限 60）→ 按数接
      deling: { label: "日灵能量", max: 60, init: 0, note: "上限 60；附近队伍中角色施放声骸技能时 +10（同名声骸仅一次、延奏重置记录）；符语本源 z11 消耗符文时按 30/不足 30 两档结算" },
      dlMult: { label: "本次符语X倍率加成", max: 1, init: 0, note: "日灵能量≥30 那一档：符语爆破/链刃/日灵 倍率 +50%（只作用于紧接着的那一次）" },
      dlDeep: { label: "本次符语X加深", max: 1, init: 0, note: "日灵能量<30 那一档：每消耗 10 点 → 加深 15%（只作用于紧接着的那一次）" },
    },
    initFromAxis: { deling: "dl" },
    seq: { 声骸: { max: 40 } },
    rules: [
      {
        on: "manual", set: { tianfu: "min(pre, chain>=3 ? 4 : 2)" },
        why: "mingzuo C3 ——「「天赋？」层数上限改为 4 层」；未改之前上限 2 层（层数由轴行「前置」填，拿不到日灵能量）",
      },
      // ---------- v429 ①【日灵能量】获取（原文给了数：10 点/次、上限 60）----------
      //   「附近队伍中所有角色施放声骸技能时，西格莉卡可以获得10点【日灵能量】，上限60点，
      //     同名声骸仅可触发一次该效果。」→ 判据是**施放类型**含「声骸」（D133），去重用 `seq`
      //     （同一 code 只算一次；`seqPush` 的默认值就是本次命中 code）。
      {
        on: "hit", phase: "after", anyChr: true, when: { cast: "声骸" },
        if: "seq.count(code) === 0", gain: { deling: 10 }, seqPush: { list: "声骸" },
        why: "【日灵能量】获取规则 ——「附近队伍中所有角色施放声骸技能时，西格莉卡可以获得10点【日灵能量】，"
          + "上限60点，同名声骸仅可触发一次该效果」（★ 施放类型判据：她自己技能库里没有 castTypes 含「声骸」的条目，"
          + "所以这条实际由**队友**的声骸技能驱动，她自己的声骸技能不在技能库里 → 手填走轴行「日灵能量」框）",
      },
      {
        on: "hit", phase: "after", when: { skill: "延1" }, seqClear: ["声骸"],
        why: "【日灵能量】获取规则 ——「施放延奏技能·在这一瞬间时，重置同名声骸记录」",
      },
      // ---------- v429 ② 符语本源 z11：消耗符文时按月灵能量两档结算 ----------
      //   原文：「消耗【符文】时，若【日灵能量】不少于30点，消耗30点【日灵能量】，本次符语爆破、符语链刃和
      //     符语日灵伤害倍率提升50%，并为自身叠加一层【天赋？】。
      //     若【日灵能量】少于30点，消耗全部【日灵能量】，每消耗10点，使得本次…造成的伤害加深15%。」
      //   ★「本次」= 紧接着的那一次符语X（e11/e21/e31）→ 写成「设置 dlMult/dlDeep → 下一次符语X 读取并清空」，
      //     不发明时间窗（原语 `emit` 只作用于 append 出来的那一击，这里用等价的「下一次读取即清空」表达）。
      //   ★★ 两档必须写在**同一条规则**里：`if` 读的是**实时**资源（env.res = st.res），若拆成两条，
      //     第一条 `take` 把 deling 扣到 0 之后，第二条的 `if:"res.deling < 30"` 会变成真 → 两档都执行、
      //     `dlMult` 被后一条覆盖成 0（本批第一版踩过：≥30 档的 +50% 静默消失，探针实测）。
      //     → 合并后判据用 `removed`（= 本次**实际**消耗量，`take` → `set` 的固定顺序保证它已就绪）。
      {
        on: "hit", phase: "after", when: { skill: "z11" },
        take: { deling: "res.deling >= 30 ? min(30, res.deling) : res.deling" },
        set: {
          dlMult: "removed >= 30 ? 0.5 : 0",
          dlDeep: "removed >= 30 ? 0 : 0.15*floor(removed/10)",
          tianfu: "removed >= 30 ? min(chain >= 3 ? 4 : 2, res.tianfu + 1) : res.tianfu",
        },
        why: "共鸣回路·重击【符语本源】——「消耗【符文】时，若【日灵能量】不少于30点，消耗30点【日灵能量】，"
          + "本次符语爆破、符语链刃和符语日灵伤害倍率提升50%，并为自身叠加一层【天赋？】。"
          + "…若【日灵能量】少于30点，消耗全部【日灵能量】，每消耗10点，使得本次…造成的伤害加深15%」"
          + "（`removed` = 实际消耗量：≥30 → 换成 +50% 倍率 + 1 层天赋？；<30 → 每 10 点 +15% 加深）",
      },
      // ---------- v429 ③ 符语X（e11 爆破 / e21 链刃 / e31 日灵）：读一次上面的结算结果，用完即清 ----------
      {
        on: "hit", when: { skills: ["e11", "e21", "e31"] },
        add: { mult: "res.dlMult", deep: "res.dlDeep" },
        why: "同上两条的**作用点**：『本次符语爆破/链刃/日灵』= 紧接着 z11 的那一次（`add` 读命中前快照，"
          + "所以 z11 自己在同一次事件里写进去的值，下一次符语X 才读到）",
      },
      {
        on: "hit", phase: "after", when: { skills: ["e11", "e21", "e31"] },
        clear: ["dlMult", "dlDeep"],
        why: "「本次」用完即清（不清的话后面每一发符语X 都会白吃 +50% / +15%/10点）",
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
      "C6 的「符语系 + 我即语义」四种技能 = e11/e21/e31/q21（旧静态条目漏了 q21，已并入本条）。" +
      "★ v429 未建模批 1b（103 号 A14）：**【日灵能量】按原文接通** —— 获取 +10/次（上限 60、同名声骸只算一次、延奏重置记录）、" +
      "消耗按 z11「≥30 / <30」两档结算（30 点换 +50% 倍率并叠 1 层天赋？／不足 30 则吃全部、每 10 点 +15% 加深），" +
      "作用点是紧接着的那一次符语X（e11/e21/e31）。★ 她自己的**声骸技能不在技能库**（技能条里没有 castTypes 含「声骸」的），" +
      "所以获取侧主要靠队友；自己的那一次用轴行「日灵能量」手填框（`DATA_AXIS_FIELDS` + `initFromAxis.dl`）。" +
      "★ 仍未建模：符文（4 枚上限、成对消耗与三种组合）／句点（100 点）—— 103 号 A15 要「层数原语」→ 批 3。",
  },

  // ============================================================
  //  爱弥斯（appfeng 1210）—— B3（v365）
  //  原文依据：1210.json 共鸣回路【震谐轨迹】/ 技能 desc（光翼共奏·登台/降临、星辉破界而来）/ mingzuo C6
  //  迁移范围 = 原 `aimState`（trail / until / starUntil / freeNext / extra / peak）+ e01/e11 的光翼共奏追加段。
  //  ★ 只在【震谐】模态下存在（旧代码 aimState 为 null）→ 每条规则都带 `if:"mode === '震谐'"`。
  //  ★ 留在引擎里的：aimSync / aimReso（同步率 / 共鸣率，不属于 aimState）、
  //    即刻响应的重击暴伤 +300%（= 机制-修正.js 的一条 MODS，旧内联分支已按 legacyOn("爱弥斯") 关掉）。
  //  ★ 新用到的原语（v365 加，通用不认角色名）：append.mult / append.times 表达式 / append.log.idx / mainLog
  // ============================================================
  "爱弥斯": {
    appfengId: 1210,
    status: "live（v365 B3 接线，逐位等价；legacy 开关 = FEATURES.legacyRoleBranches[\"爱弥斯\"]）",
    res: {
      trail: { label: "震谐轨迹", max: 60, init: 0, note: "响应【震谐·干涉】+10 层（6 链 +20、上限 60）；30 秒内没有新增就归零" },
      trailUntil: { label: "震谐轨迹截止时刻", max: 1e9, init: -1, note: "存时间戳；每次 +10 时刷新为 t+30" },
      starUntil: { label: "星屑共振窗口截止时刻", max: 1e9, init: -1, note: "r21（星辉破界而来）后 30 秒内光翼共奏追加 10 段" },
      free: { label: "下一次光翼共奏免消耗轨迹", flag: true, init: false, note: "r21 给的，用一次就消" },
      extra: { label: "光翼共奏追加段累计", max: 99999, init: 0, note: "只做诊断统计（旧 aim.extra）" },
      peak: { label: "震谐轨迹峰值", max: 60, init: 0, note: "只做诊断统计（旧 aim.peak；6 链上限 60）" },
      // ★ v402 迁移批 2-5：同步率/共鸣率从引擎对象 aimSync/aimReso 搬进来。
      //   ★ max 写 1e6（**不是** 100）：上限由 z02/z12 那条规则自己 `min(100, …)` 夹，与旧代码
      //     `Math.min(100, aimSync.value + 100)` 逐字同源；写成 100 会让「轴行前置手填 >100」被静默夹掉。
      sync: { label: "同步率", max: 1e6, init: 0, note: "上限 100 由 z02/z12 的 min(100, …) 自己夹；e01/e11 满 100 消耗 100；r31 清零" },
      reso: { label: "共鸣率", max: 1e6, init: 0, note: "原文未给获取侧；只有 r31 终结会清零，轴行前置可手填" },
      // ★ v410 迁移批 3b：延1【不可见的守候】的 20 秒窗口（旧内联 `aimDeep` 里那份 until/start）
      aimStart: { label: "延1窗口·开始", max: 1e6, init: 0, note: "延1 写入 t；`aim_mode_{forChr}` 的 start 读它" },
      aimUntil: { label: "延1窗口·截止", max: 1e6, init: 0, note: "延1 写入 t + 20；升级与过期清理都按 `t <= / > aimUntil` 判" },
    },
    rules: [
      // ---------- 轨迹过期（旧代码在每次事件开头做，这里挂在自己的事件前） ----------
      {
        on: "hit", phase: "pre", if: "mode === '震谐' && t > res.trailUntil", set: { trail: 0 },
        why: "共鸣回路【震谐轨迹】—— 30 秒内未再次响应【震谐·干涉】则轨迹清空",
      },
      // ---------- 响应【震谐·干涉】→ +10 层（上限 30，窗口 30s） ----------
      //   处决/震谐结算可能发生在**队友**的事件里（琳奈·谐1 等），所以 harm 侧也要先做过期判定
      {
        on: "harm", whenDetail: "震谐·干涉", if: "mode === '震谐' && t > res.trailUntil", set: { trail: 0 },
        why: "同上（过期判定在 harm 侧再判一次：响应来自队友事件）",
      },
      {
        on: "harm", whenDetail: "震谐·干涉", if: "mode === '震谐'",
        // v365 B3：C6 两条按原文接上 ——「层数翻倍」（6 链）与「层数上限提升至 60 层」（6 链；否则 30）
        set: { trail: "min(chain >= 6 ? 60 : 30, res.trail + (chain >= 6 ? 20 : 10))", trailUntil: "t + 30", peak: "max(res.peak, res.trail)" },
        why: "共鸣回路【震谐轨迹】—— 队伍中角色响应【震谐·干涉】时，爱弥斯获得 10 层【震谐轨迹】（上限 30，持续 30 秒）；" +
          "mingzuo C6 —— 共鸣回路为寂静赋形使震谐轨迹层数翻倍（10→20）、层数上限提升至 60 层",
      },
      // ---------- r21 星屑共振：30s 内追加段 5→10，并给下一次免消耗 ----------
      {
        on: "hit", phase: "after", when: { skill: "r21" }, if: "mode === '震谐'",
        set: { starUntil: "t + 30", free: true },
        why: "技能 desc / mingzuo C6 —— 施放共鸣解放·星辉破界而来后 30 秒内，光翼共奏追加段数提升至 10 段，并使下一次光翼共奏不消耗轨迹",
      },
      // ---------- 光翼共奏：追加 n 段（每层轨迹 +4% 倍率） ----------
      {
        on: "hit", phase: "after", when: { skills: ["e01", "e11"] }, if: "mode === '震谐'",
        mainLog: { key: "aimMain", fields: { trail: "res.trail", n: "t < res.starUntil ? 10 : 5", star: "t < res.starUntil", free: "res.free" } },
        append: {
          skill: "e31", times: "t < res.starUntil ? 10 : 5", mult: "109.35*(1+0.04*res.trail)",
          log: { key: "aim", idx: true, fields: { trail: "res.trail", n: "t < res.starUntil ? 10 : 5", star: "t < res.starUntil", free: "res.free" } },
        },
        gain: { extra: "t < res.starUntil ? 10 : 5" },
        why: "技能 desc —— 光翼共奏·登台/降临造成伤害时追加 5 段【光翼共奏追加伤害】（每段 109.35%）；星屑共振期间追加 10 段；每层【震谐轨迹】使追加伤害倍率 +4%",
      },
      // ---------- 消耗轨迹（顺序：先判「不是免消耗」再清 free，否则同一轮里会把轨迹也清掉） ----------
      {
        on: "hit", phase: "after", when: { skills: ["e01", "e11"] }, if: "mode === '震谐' && !res.free",
        set: { trail: 0, trailUntil: -1 },
        why: "技能 desc —— 光翼共奏消耗全部【震谐轨迹】",
      },
      {
        on: "hit", phase: "after", when: { skills: ["e01", "e11"] }, if: "mode === '震谐' && res.free",
        set: { free: false },
        why: "技能 desc —— 星屑共振使「下一次光翼共奏不消耗轨迹」，用掉即失效",
      },
      // ---------- 【同步率】/【共鸣率】（v402 迁移批 2-5：从引擎对象 aimSync/aimReso 搬进来） ----------
      //   ★ 这五条**都不带模态门**：旧代码里 aimSync/aimReso 的存在条件是「爱弥斯在队」（`aimChr ? {value:0} : null`），
      //     与 aimState（只在震谐模态存在）无关 —— 照旧内联写，不带 `mode === '震谐'` 才等价。
      //   ★ 轴行「前置/满足」手填（旧 5752~5754）：e01/e11/r31 顶同步率、r31 也顶共鸣率，
      //     语义是「填了就置成该值，不填（只勾满足）就置满 100」。
      {
        on: "manual", when: { skills: ["e01", "e11", "r31"] }, set: { sync: "pre > 0 ? pre : 100" },
        why: "轴行「前置/满足」顶【同步率】（同步率的获取量原文未给，与旧实现一样走手填入口）",
      },
      {
        on: "manual", when: { skill: "r31" }, set: { reso: "pre > 0 ? pre : 100" },
        why: "轴行「前置/满足」顶【共鸣率】（同上；终结·星辉破界而来会同时清空两条）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["z02", "z12"] }, gain: { sync: "min(100, res.sync + 100) - res.sync" },
        why: "技能 desc —— 二段蓄力（重击·爱弥斯 z02 / 机兵 z12）获得 100 点【同步率】，上限 100" +
          "（写法刻意用「差值」而不是 `gain:100`：`_set` 会按 res.max 夹，而这里要的是旧代码 `Math.min(100, v+100)` 的口径）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["e01", "e11"] }, take: { sync: "res.sync >= 100 ? 100 : 0" },
        why: "技能 desc —— 光翼共奏·登台/降临：同步率满 100 时消耗 100（不满则不消耗，与旧代码 `value >= 100 → -=100` 一致）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "r31" }, set: { sync: 0, reso: 0 },
        why: "技能 desc —— 共鸣解放·星辉破界而来（终结）同时清空【同步率】与【共鸣率】",
      },
      // ==========================================================
      //  ★ v410 迁移批 3b（26 号 §4.20 D69）：延1【不可见的守候】全队加深 ——
      //    旧内联是引擎里 `aimDeep = new Map()`（`Map<角色,{until,up,start}>`）+ 两段代码，
      //    它卡在两件事上：① 「除自己以外」= `team.except(self)`（v409 已落地）；
      //    ② **每人一条独立 id 的 buff**（`aim_mode_` + 角色名）→ 本批的 `buff[].id` 模板。
      //    原文（`_scripts\_appfeng-cache\1210.json` 延奏）：共鸣模态·震谐 →「使队伍中
      //    **除爱弥斯以外**的角色造成的伤害提升10%，持续20秒，该角色附加【震谐·偏移】后提升至20%」；
      //    共鸣模态·聚爆 → 同句式，判定改为【聚爆效应】。
      //    ★ 「每成员状态」（谁已经升过级）不再需要 Map：**同 id 重写**（值 10%→20%/30%…、窗口不变），
      //      状态就是 buff 表里那条实例自己的值（C363 用两条受益者互不干扰守着）。
      // ==========================================================
      {
        on: "hit", phase: "pre", when: { skill: "延1" },
        set: { aimStart: "t", aimUntil: "t + 20" },
        buff: [{ id: "aim_mode_{forChr}", off: true, forChr: ["{team.all}"] }],
        why: "延1 开窗（20 秒）+ 清掉上一轮每人那条（旧内联 `aimDeep.clear()` + 按前缀删 buffMap）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "延1" },
        buff: [{ id: "aim_mode_{forChr}", zone: "deep", value: 0.10, start: "res.aimStart", end: "res.aimUntil",
          forChr: ["{team.except(self)}"], scope: "team", who: "爱弥斯",
          name: "爱弥斯·共鸣模态({mode})·全伤加深10%" }],
        why: "「使队伍中除爱弥斯以外的角色造成的伤害提升10%，持续20秒」—— 每人一条独立 id（`aim_mode_<角色>`）",
      },
      {
        on: "hit", phase: "pre", anyChr: true, when: { applied: ["震谐·偏移"] },
        if: "mode === '震谐' && res.aimUntil > 0 && t <= res.aimUntil && hasBuff('aim_mode_' + evChr)",
        buff: [{ id: "aim_mode_{forChr}", zone: "deep", value: 0.20, start: "res.aimStart", end: "res.aimUntil",
          forChr: ["{evChr}"], scope: "team", who: "爱弥斯",
          name: "爱弥斯·共鸣模态({mode})·全伤加深20%" }],
        why: "震谐模态 ——「该角色附加【震谐·偏移】后提升至20%」；`when.applied` 只认 `applyOffset`"
          + "（旧代码的收集口径 —— 琳奈那种 `offsetMode` 自动附加的不算，实测不升级）",
      },
      {
        on: "hit", phase: "pre", anyChr: true, when: { applied: ["聚爆效应"] },
        if: "mode === '聚爆' && res.aimUntil > 0 && t <= res.aimUntil && hasBuff('aim_mode_' + evChr)",
        buff: [{ id: "aim_mode_{forChr}", zone: "deep", value: 0.20, start: "res.aimStart", end: "res.aimUntil",
          forChr: ["{evChr}"], scope: "team", who: "爱弥斯",
          name: "爱弥斯·共鸣模态({mode})·全伤加深20%" }],
        why: "聚爆模态 ——「该角色附加【聚爆效应】后提升至20%」",
      },
      {
        on: "hit", phase: "pre", anyChr: true, if: "res.aimUntil > 0 && t > res.aimUntil",
        buff: [{ id: "aim_mode_{forChr}", off: true, forChr: ["{team.all}"] }],
        why: "旧内联每事件都跑一遍过期清理（`if (t > _st.until) { aimDeep.delete; buffMap.delete }`）",
      },
    ],
    note: "震谐轨迹（trail）只在本角色是【震谐】模态时存在；【聚爆】模态下旧代码 aimState 为 null，本声明也一律不触发（C38 覆盖）。" +
      "★ v402 迁移批 2-5：【同步率】/【共鸣率】（旧 aimSync/aimReso 两个引擎对象）也搬进本条目（res.sync / res.reso），" +
      "五条规则**不带模态门**（旧对象只要她在队就存在）。★ v410 迁移批 3b：**延1【不可见的守候】也搬净了** ——" +
      "每人一条独立 id 的 buff（`buff[].id` 模板）+ 同 id 重写的 10%→20% 升级；引擎里 爱弥斯 的机制分支 **0 处**" +
      "（`aimDeep` 那个 Map 与两段内联已物理删除）。",
  },

  // ============================================================
  //  陆·赫斯（appfeng 1510）—— B3（v365）
  //  原文依据：1510.json 技能 desc（斩杀日冕·环/破/曜、共鸣解放·于永冻中释义）+ mingzuo C1/C6
  //  迁移范围 = 原 `luState`（layers / golden / energy）。
  //  三条命中内乘区（r1 每层 +25%/6链 +40%、空11·a21 黄金裁量 +110%/6链 +136%、
  //  斩杀日冕 e11/e21/e31 日髓满 300 的 +110%）→ 机制-修正.js 的 DATA_MODS；引擎里那 3 段内联
  //  已按 legacyOn("陆·赫斯") 卡口关掉（否则 legacy 一关就双算）。
  // ============================================================
  "陆·赫斯": {
    appfengId: 1510,
    status: "live（v365 B3 接线，逐位等价；legacy 开关 = FEATURES.legacyRoleBranches[\"陆·赫斯\"]）",
    res: {
      layers: { label: "终局之释义", max: 3, init: 0, note: "施放斩杀日冕·环/破/曜各 +1 层（上限 3）；共鸣解放·于永冻中释义消耗全部" },
      golden: { label: "黄金的裁量", flag: true, init: false, note: "日髓能流满 300 时进入；只强化下一次判决大地裂响 / 日髓阵列" },
      energy: { label: "日髓能流", max: 300, init: 0, note: "变奏技能 +100；施放斩杀日冕·环/破/曜 消耗 100" },
    },
    rules: [
      {
        on: "manual", when: { skills: ["e11", "e21", "e31"] }, set: { energy: "pre > 0 ? pre : 300" },
        why: "轴行「前置/满足」顶【日髓能流】（原文未给单次获得量 → 手动入口，与旧实现一致）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "变1" }, gain: { energy: 100 },
        why: "技能 desc —— 施放变奏技能使【日髓能流】+100（上限 300）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["e11", "e21", "e31"] }, gain: { layers: 1 },
        why: "技能 desc —— 施放斩杀日冕·环/破/曜 时获得 1 层【终局之释义】（上限 3 层）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e31" },
        set: { golden: "resCol >= 300 || res.energy >= 300" },
        why: "技能 desc —— 斩杀日冕·曜：若【日髓能流】已满 300，则进入【黄金的裁量】状态（强化下一次判决大地裂响 / 日髓阵列）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["e11", "e21", "e31"] },
        take: { energy: "res.energy >= 100 ? 100 : 0" },
        why: "技能 desc —— 施放斩杀日冕·环/破/曜 消耗 100 点【日髓能流】",
      },
      {
        on: "hit", phase: "after", when: { skill: "r1" }, clear: ["layers"],
        why: "技能 desc —— 共鸣解放·于永冻中释义消耗全部【终局之释义】",
      },
      {
        on: "hit", phase: "after", when: { skills: ["空11", "a21"] }, set: { golden: false },
        why: "技能 desc —— 【黄金的裁量】只强化「下一次」判决大地裂响 / 日髓阵列",
      },
      // ---------- 6 链：对拥有【集谐·干涉】的目标视为额外 +2 层（v402 迁移批 2-5） ----------
      {
        on: "hit", phase: "before", chainMin: 6, if: "target['集谐·干涉'] > 0",
        add: { final: "2 * harmBoost * 0.0012" },
        why: "mingzuo C6 —— 队伍中的角色攻击拥有【集谐·干涉】的目标时，陆·赫斯对其造成的伤害视为额外附加 2 层【集谐·干涉】；" +
          "每层【集谐·干涉】= 谐度破坏增幅 × 0.12% 最终伤害（谐度破坏增幅走通用表达式变量 `harmBoost`，缺省 10）。" +
          "★ 口径：旧内联的判据是「targetState 里有这个键」，这里写「层数 > 0」—— 全库写【集谐·干涉】的路径都至少 +1 层。",
      },
    ],
    note: "【日髓能流】的每次获得量原文未给（只有「变奏 +100」这一条有数），轴行「前置」是兜底入口。" +
      "★ v402 迁移批 2-5：6 链「集谐·干涉目标视为 +2 层」已从引擎内联搬进来（`add.final` + 通用变量 `harmBoost`）——" +
      "本条是 DATA_STATES.陆·赫斯 里**唯一**的命中乘区规则，其余三条乘区（r1 每层 +25%、黄金裁量 +110%、日髓 300 斩杀 +110%）在 机制-修正.js 的 MODS 里。",
  },

  // ============================================================
  //  莫宁（appfeng 1209）—— B3（v365）
  //  原文依据：1209.json 共鸣回路【质能等价】+ 技能 desc（重击·位势转换 / 重击·反演 / 谐振场）+ mingzuo
  //  迁移范围 = 原 `mo`（mode / jing / xiang / wideUntil / z11 / z21 / blocked）+ 观测标记。
  //  ★ 本文档新用到的两个通用原语（v365）：
  //    rules[].block / blockWhy —— 本条命中不可施放（旧代码的「静质量能未满」「广域下不能位势转换」），
  //                                引擎据此把伤害置 0，并把原因写进账本（hits[].mo.blocked/why）
  //    rules[].field:{harm:"t+25"} —— 写跨系统窗口（这里是偏谐值槽的累积效率窗口 = 谐振场）
  //    rules[].buff:[{from:"<静态条目 id>"}] —— 把静态 BUFFS 的定义补上 start/end 写进生效表（旧 moFieldBuffs）
  //  ★ 留在引擎里的（跨系统桥，26 号台账 §4.3）：干涉标记 → 队伍增益（读面板共鸣效率换算）。
  //    ★ v401 迁移批 2-4 把边界写清（见本条目 note 的三段）：目标状态由本表写、引擎只读；
  //    r11 临界协议的两条 erConv 条目搬到了静态 BUFFS（mo_crit_proto / mo_cdm_proto），
  //    谐振场窗口搬成 `field:{harm:"t + 25"}`，z21 的观测/干涉标记搬成两条 after 规则。
  //  ★ jingGain / xiangGain 是**占位常量**：原文没给「每次命中回复多少点」（旧 MONING.gain=10），
  //    它们做成资源就是为了能在面板/测试里调，不是官方数值。
  // ============================================================
  "莫宁": {
    appfengId: 1209,
    status: "live（v365 B3 接线；v401 迁移批 2-4：r11 临界协议 erConv / 谐振场窗口 / 观测+干涉标记 全部搬进声明，引擎内联清零）",
    res: {
      wide: { label: "广域观测模式", flag: true, init: false, note: "变1 或 位势转换成功 → 打开 30 秒；到点回基准并清空相对动能" },
      wideUntil: { label: "广域观测截止时刻", max: 1e9, init: -1, note: "存时间戳" },
      jing: { label: "静质量能", max: 100, init: 0 },
      xiang: { label: "相对动能", max: 100, init: 0 },
      jingGain: { label: "静质量能每段获取（原文未给·占位）", max: 1000, init: 10, note: "旧 MONING.gain = 10，非官方数值" },
      xiangGain: { label: "相对动能每段获取（原文未给·占位）", max: 1000, init: 10, note: "旧 MONING.gain = 10，非官方数值" },
      z11: { label: "位势转换次数", max: 999, init: 0 },
      z21: { label: "反演次数", max: 999, init: 0 },
      blocked: { label: "未满被挡次数", max: 999, init: 0 },
      z21ok: { label: "本次反演成功", flag: true, init: false },
    },
    rules: [
      // ---------- 轴行「前置/满足」----------
      {
        on: "manual", when: { skill: "z11" }, set: { jing: "pre > 0 ? pre : 100" },
        why: "轴行「前置/满足」顶【静质量能】（原文未给每次回复量 → 手动入口）",
      },
      {
        on: "manual", when: { skill: "z21" }, set: { xiang: "pre > 0 ? pre : 100" },
        why: "轴行「前置/满足」顶【相对动能】（同上）",
      },
      // ---------- 广域观测到点回基准 ----------
      {
        on: "hit", phase: "pre", if: "res.wide && t > res.wideUntil", set: { wide: false, xiang: 0 },
        why: "共鸣回路【质能等价】—— 广域观测模式持续 30 秒，结束后回到基准模式（相对动能清空）",
      },
      // ---------- 变奏技能 → 直接进入广域观测（顺带开谐振场） ----------
      {
        on: "hit", phase: "pre", when: { skill: "变1" },
        set: { wide: true, wideUntil: "t + 30", jing: 0, xiang: 0 },
        field: { harm: "t + 25", boostAdd: "chain >= 2 ? 0.2 : 0" },
        // ★ v402 迁移批 2-5：原来这里还挂着 `buff:[{from:"mo_r1_crit/cdm/fix"}]` 三条 ——
        //   那三条静态条目 **v366（32 号 Q8）已按原文删除**（1209.json【谐振场】只有
        //   持续 25s / 共鸣解放伤害 / 每 3s 治疗 / 偏谐值累积 +50% / 抗打断，**没有**暴击/爆伤/固定攻击），
        //   于是 `_writeBuffs` 里 `if (!src) continue` 一直在**静默跳过**（72 号 §2.1 登记）。
        //   处置：直接删掉这三条引用（本来就没有效果、原文也没有出处），v402 起 schema-check S2 会查 `buff[].from`。
        why: "共鸣回路【质能等价】—— 变奏技能直接进入【广域观测】模式（30 秒），并展开【谐振场】（全队偏谐值累积效率 +50%/25 秒）",
      },
      // ---------- 基准模式：静质量能累积 ----------
      {
        on: "hit", phase: "pre", when: { skills: ["a01", "a02", "a03", "a04", "z01", "s01", "e01"] }, if: "!res.wide",
        gain: { jing: "(approx('moning_energy') ? res.jingGain : 0) * max(1,segs)" },
        why: "共鸣回路【质能等价】—— 基准模式下，普攻/重击/闪避反击/最优求解命中获得【静质量能】（每次回复量原文未给）"
          + "；★ v423 近似项「莫宁·每次回能」默认开 = 按占位值 10 计，关掉 = 不涨（位势转换会被挡）",
      },
      // ---------- 位势转换（z11）：满 100 才能放，放完进广域 ----------
      //   ★ 顺序必须「先判挡、再判成功」：规则是按数组顺序跑的，success 那条会把 wide/jing 改掉，
      //     排在它后面的挡规则就会误判（B3 踩过：同一事件里先成功再被挡，dmg 被清 0）。
      {
        on: "hit", phase: "pre", when: { skill: "z11" }, if: "res.wide",
        block: true, blockWhy: "广域观测模式下无法施放位势转换", gain: { blocked: 1 },
        why: "共鸣回路【质能等价】—— 广域观测模式下不能施放重击·位势转换",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z11" }, if: "!res.wide && res.jing < 100",
        block: true, blockWhy: "静质量能未满 {Math.round(res.jing)}/100", gain: { blocked: 1 },
        why: "共鸣回路【质能等价】—— 【静质量能】未满时无法施放重击·位势转换",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z11" }, if: "!res.wide && res.jing >= 100",
        set: { jing: 0, wide: true, wideUntil: "t + 30", xiang: 0 }, gain: { z11: 1 },
        field: { harm: "t + 25", boostAdd: "chain >= 2 ? 0.2 : 0" },
        // ★ v402：同上 —— `buff:[{from:"mo_r1_crit/cdm/fix"}]` 已删（条目 v366 按原文删除，引用一直没有效果）
        why: "共鸣回路【质能等价】—— 【静质量能】满 100 时施放重击·位势转换，进入【广域观测】并展开【谐振场】",
      },
      // ---------- 广域观测：相对动能累积 ----------
      {
        on: "hit", phase: "pre", when: { skills: ["a11", "a12", "a13", "s11", "e11"] }, if: "res.wide",
        gain: { xiang: "(approx('moning_energy') ? res.xiangGain : 0) * max(1,segs)" },
        why: "共鸣回路【质能等价】—— 广域观测模式下，普攻·广域/闪避反击·广域/分布式阵列命中获得【相对动能】（每次回复量原文未给）"
          + "；★ v423 近似项「莫宁·每次回能」默认开 = 按占位值 10 计，关掉 = 不涨（反演会被挡）",
      },
      // ---------- 反演（z21）：满 100 才能放，成功给观测标记 ----------
      {
        on: "hit", phase: "pre", when: { skill: "z21" }, set: { z21ok: false },
        why: "每次反演先重置「本次是否成功」标记（下面三条按模态/满槽判定）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z21" }, if: "!res.wide",
        block: true, blockWhy: "基准模式下无法施放重击·反演", gain: { blocked: 1 },
        why: "共鸣回路【质能等价】—— 基准模式下不能施放重击·反演",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z21" }, if: "res.wide && res.xiang < 100",
        block: true, blockWhy: "相对动能未满 {Math.round(res.xiang)}/100", gain: { blocked: 1 },
        why: "共鸣回路【质能等价】—— 【相对动能】未满时无法施放重击·反演",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z21" }, if: "res.wide && res.xiang >= 100",
        set: { xiang: 0, z21ok: true }, gain: { z21: 1 },
        why: "共鸣回路【质能等价】—— 【相对动能】满 100 时施放重击·反演",
      },
      {
        on: "hit", phase: "after", when: { skill: "z21" }, if: "res.z21ok",
        target: { name: "观测标记", add: 1, max: 1, dur: 30 },
        why: "共鸣回路【质能等价】—— 反演命中后对目标施加【观测标记】，持续 30 秒（后续对带标记目标处决 → 干涉标记）",
      },
      // ★ v401 迁移批 2-4：下面两条 = 引擎内联 1:1 搬运（原 `if (_moLive && chrCN(ev.chr)==="莫宁" && ev.skill==="z21" && _moOK)`）
      {
        on: "hit", phase: "after", chainMin: 1, when: { skill: "z21" }, if: "res.z21ok",
        target: { name: "干涉标记", add: 1, max: 1, dur: 20 },
        why: "C1【缄默的观测者】——「莫宁为目标附加观测标记时，将同时附加干涉标记」" +
          "（时长按 C1「干涉标记持续时间提升150%」= 8 秒 ×2.5 = 20 秒）",
      },
      // 谐振场（r01 / r11）：范围内全队偏谐值累积效率 +50%/25 秒 —— 写跨系统窗口（偏谐值槽的 fieldUntil）
      //   ★ v401 迁移批 4-2：原内联 `if (chrCN(ev.chr)==="莫宁" && (r01||r11)) hg.fieldUntil = t + HARM_GAUGE.fieldDur` 已删。
      //   25 = HARM_GAUGE.fieldDur（与上面 变1 / z11 两条同一口径；跨系统窗口只能按「秒」写常量，表达式环境读不到引擎常量表）。
      //   ★ v454（M1b）莫宁 C2 后半条：`boostAdd` = 这块场地**额外**给的累积效率加成（按开窗者链数取）。
      //     原文（1209.json mingzuo[1] 第二句）「谐振场、强谐振场**还会**使生效范围内附近队伍中所有角色
      //     **偏谐值累积效率额外提升20%**」⇒ 2 链起 +0.2（与基础 0.5 同一个量**加算** → 效率 150%→170%）。
      //     ★ 口径依据（详见 _work\v454-莫宁C2谐振场累积效率.md §1）：宾语是「偏谐值累积效率」这个属性本身，
      //       不是「提升**效果**」→ 与露帕【追猎】「热熔伤害加成提升10%…3 名热熔时额外增加 10%」= `0.10 + 0.10`
      //       同族加算；「效果额外提升N%」那一族（丽贝卡 C4 30%→48%／椿 酣梦／今汐 韶光）才做放大。
      //     ⚠ 三条开窗规则（变1 / z11 / r01·r11）的 `boostAdd` 必须同口径 —— C473 常驻断言钉住（漏改一条 = 判红）。
      {
        on: "hit", phase: "pre", when: { skills: ["r01", "r11"] },
        field: { harm: "t + 25", boostAdd: "chain >= 2 ? 0.2 : 0" },
        why: "共鸣回路【谐振场】/【强谐振场】——「展开持续 25 秒」「范围内所有角色【偏谐值】累积效率提升 50%」（HARM_GAUGE.fieldBoost）"
          + "；★ v454 C2 后半条：2 链起「还会使…偏谐值累积效率额外提升 20%」→ `boostAdd`（强谐振场原文「继承谐振场的…偏谐值累积效率提升效果」，同一口径）",
      },
    ],
    note: "【干涉标记】→ 队伍增益那段仍在引擎里（跨系统桥，26 号 §4.3 登记）；**边界（v401 写清）**：" +
      "① **目标状态由本表写**：观测标记（z21 命中后 30 秒）/ 干涉标记（C1 起 z21 同时挂 20 秒、或对带观测标记的目标【谐度破坏】处决后挂 8/20 秒）；" +
      "② **引擎只读不写目标状态**：`runSimulation` 的莫宁段读 targetState 的 观测标记/干涉标记 + `panelEROf()`（面板共鸣效率）" +
      "→ 写两条全队 buff（mo_interfere_dmg = 回路 0.25%/1% 上限 40%；mo_interfere_cdm = C2 0.2%/1% 上限 32%）；" +
      "③ 之所以不进本表：那两条要读**面板共鸣效率**（声骸副词条 / 武器 / 套装），声明表达式环境没有「面板」这条通路；" +
      "要搬就得先有 `panel.er` 原语（属批 3），本批按派单「判不准就保留并登记」。谐振场对偏谐值槽的 +50% 走 `field:{harm:\"t + 25\"}`。",
  },
  // ============================================================
  //  琳奈（appfeng 1509）—— B3（v365）
  //  原文依据：1509.json 的 mingzuo C3（预调色）/ C6（心之彩）+ 共鸣回路·色光混合律
  //  ★ 只声明两条「按层数线性变化」的：
  //    · C3【预调色】：战斗状态下【流光】≥120 时每秒 +1 层（上限 25），每层使**加色混合(e11)** 的衍射伤害加成 +55%，
  //      e11 结束移除全部。层数由轴行「前置」给（【流光】存量与 1 秒节拍原文给了，但引擎没有「时间驱动资源」原语），
  //      这也是替换旧 `ch__3_elem_3`（25 层满层 +1375% 的 needFlag 手动门、且没锁技能）的地方。
  //    · C6【心之彩】：施放 z02（跃动集束）/ z11（空中重击）+1 层（上限 3），每层使目标受到 a31/a41 的伤害 +30%，
  //      施放 a31/a41 后移除全部。替换旧 `ch__6_vuln_5`（全技能常驻 +30%）。
  //  ★ 她**没有引擎内联分支**（翻转 legacy 零风险）；静态 BUFFS 仍承担 C1/C2/C4/C5 与延奏/回路那几条。
  // ============================================================
  "琳奈": {
    appfengId: 1509,
    status: "live（v365 B3：预调色逐层 + 心之彩层数；无引擎分支）",
    res: {
      yudiao: { label: "预调色", max: 25, init: 0, note: "C3：上限 25 层；轴行「前置」填 0~25（原文的战斗态每秒 +1 需要【流光】存量，引擎无时间驱动原语）" },
      xzcai: { label: "心之彩", max: 3, init: 0, note: "C6：z02/z11 各 +1 层（上限 3）；a31/a41 施放后移除全部" },
    },
    rules: [
      {
        on: "manual", set: { yudiao: "chain >= 3 ? min(pre, 25) : 0" },
        why: "mingzuo C3 —— 预调色上限 25 层；战斗状态【流光】≥120 时每 1 秒获得一层（原文给了节拍，缺【流光】存量 → 轴行手填层数）",
      },
      {
        on: "hit", phase: "before", when: { skill: "e11" }, if: "res.yudiao > 0",
        add: { elem: "0.55*res.yudiao" },
        why: "mingzuo C3 —— 每层预调色使加色混合(e11)的衍射伤害加成提升 55%（只作用于加色混合）",
      },
      {
        on: "hit", phase: "after", when: { skill: "e11" }, chainMin: 3, clear: ["yudiao"],
        why: "mingzuo C3 —— 加色混合结束时移除所有预调色",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["z02", "z11"] }, chainMin: 6, gain: { xzcai: 1 },
        why: "mingzuo C6 —— 每次施放绮彩巡游·跃动集束(z02) 或 绮彩巡游·空中重击(z11) 时，为自身叠加 1 层心之彩（最多 3 层）",
      },
      {
        on: "hit", phase: "before", when: { skills: ["a31", "a41"] }, chainMin: 6, if: "res.xzcai > 0",
        add: { vuln: "0.30*res.xzcai" },
        why: "mingzuo C6 —— 每层心之彩使目标受到普攻·虹彩飞溅(a31) 与普攻·视觉冲击(a41) 的伤害提升 30%",
      },
      {
        on: "hit", phase: "after", when: { skills: ["a31", "a41"] }, chainMin: 6, clear: ["xzcai"],
        why: "mingzuo C6 —— 施放普攻·虹彩飞溅或普攻·视觉冲击后，移除所有心之彩",
      },
    ],
    note: "C1（幻光折跃 +120% / 颜料+牵引+免打断 / 回溢彩）、C2（全伤 +25% 与「下一位 +25%/14s」）、C4（攻击 +20%）、" +
      "C5（爆炸喷涂 +70%）都在静态 BUFFS；未建模：颜料本体、【溢彩】/【流光】/【本色】三条资源、" +
      "C6 的另外 5 条（刷新次数/免打断减伤/延奏不退巡游/流光上限 360/变奏回 120 流光）——都不进伤害。",
  },

  // ============================================================
  //  千咲（appfeng 1508）—— B4（v374）· qxState 声明化（**逐位等价**，证据见 26 号台账 §2）
  //  原文依据：1508.json 共鸣回路【解弦视界·万理尘】的「虚无绞痕」段 + mingzuo C4【斩断循环的劫章】
  //  ★ 迁移范围 = 原引擎 `qxState`(until / lastVoid / chain) 三项 + 那一整块 stackAdd：
  //    · 「虚无绞痕持续 30 秒」= res.jiaoUntil 时间戳（千咲命中即刷新 t+30）
  //    · 「拥有虚无绞痕的目标受到角色直接造成的伤害时附加 1 层虚湮效应」= **anyChr 跨角色规则**
  //      （v374 新增原语：队友的命中也要驱动千咲的资源，旧代码就是写在每个事件里、不看施放者）
  //    · 「每 2 秒最多 1 次」= 规则级 icd（4 链改 1 秒 → icd 写成表达式）
  //    · 「附加效应要走效应表上限（千咲在队 +3 / effCap）」= target.effect:true（等价旧 stackAdd 全参数）
  //  ★ 未建模（23 号登记，不进伤害）：虚湮之线「无视 18% 防御」、锯环残响/命弦本流/电锯热力三条资源、
  //    锯环·终结按消耗层数的倍率（resPerPoint 已挂 r21 但残响存量没建）。
  // ============================================================
  "千咲": {
    appfengId: 1508,
    status: "live（v374 B4 接线，qxState 逐位等价；legacy 开关 = FEATURES.legacyRoleBranches[\"千咲\"]）",
    res: {
      jiaoUntil: { label: "虚无绞痕截止时刻", max: 1e9, init: -99, note: "千咲命中即刷新为 t+30（原文「虚无绞痕持续 30 秒」）" },
      // ★ v403：延1【解弦式第零定律】的【拖曳终焉之弦】窗口 —— 她的「上限 +3」只在窗口内、「攻击命中后」才给
      xianUntil: { label: "拖曳终焉之弦截止时刻", max: 1e9, init: -99, note: "延1 施放 → t+20（原文「附近队伍中所有角色获得拖曳终焉之弦，持续20秒」）" },
    },
    rules: [
      {
        // ① 千咲命中 → 刷新虚无绞痕窗口（原文四种附加方式，旧实现按「千咲任意命中」近似 = 锁定目标那条）
        //    ★ phase:"pre"：旧内联那段写在「命中算伤害之前」，虚湮效应带 defPerStack（每层 2% 无视防御），
        //      落层时机不同会让同一击的防御区不同 → 必须与旧代码同一个位置（见 26 号台账 §4.4 D7）
        on: "hit", phase: "pre", if: "!auto",
        set: { jiaoUntil: "t + 30" },
        why: "共鸣回路【解弦视界·万理归尘】——「共鸣技能命中目标 / 齿轨轮回命中 / 收弦命中 / 锁定目标」可为目标附加虚无绞痕，持续 30 秒；" +
          "旧实现按「千咲任意命中」刷新（锁定目标那条的自然近似），本声明与之逐位一致",
      },
      {
        // ② 跨角色：任何角色直接造成伤害 → 窗口内 + ICD 内附加 1 层虚湮效应（同样必须在命中前）
        on: "hit", phase: "pre", anyChr: true,
        if: "!auto && t <= res.jiaoUntil", icd: "chain >= 4 ? 1 : 2",
        target: { name: "虚湮效应", add: 1, effect: true },
        why: "共鸣回路 ——「拥有虚无绞痕的目标受到角色直接造成的伤害时，千咲为目标附加 1 层【虚湮效应】，该效果每 2 秒最多触发 1 次」；" +
          "mingzuo C4【斩断循环的劫章】—— 虚无绞痕效果替换为「每 1 秒最多触发 1 次」",
      },
      {
        // ③ ★ v403：延1 → 开【拖曳终焉之弦】窗口（20 秒，全队）
        on: "hit", phase: "pre", when: { skill: "延1" },
        set: { xianUntil: "t + 20" },
        why: "延奏技能【解弦式第零定律】（1508.json skill）——「附近队伍中所有角色获得【拖曳终焉之弦】，持续20秒」",
      },
      {
        // ④ ★ v403：窗口内、**真的攻击命中之后** → 目标【异常效应】/【电磁爆发】层数上限 +3，持续 15 秒、无法叠加
        //    改写前：只要千咲在队就 +3（`EFFECT_MECH.upExtra` + `teamHasQX`，v395 口径）。
        //    「无法叠加」= 同一条 buff id 被刷新（buffMap 里同 id 只留一条，起点重设 → 等价刷新）。
        //    「攻击命中后」= **真的造成伤害的那一击**（`mainMult > 0`）—— 倍率 0 的延奏行不算命中
        //    （否则「只放延1、之后一击没打」也会白拿 +3；破坏性验证见 74 号 §4）。
        on: "hit", phase: "pre", anyChr: true, if: "t <= res.xianUntil && mainMult > 0",
        buff: [{
          id: "qx_yj_effcap", zone: "effCap", effect: "*", value: 3, dur: 15, team: true,
          name: "千咲·拖曳终焉之弦：目标【异常效应】/【电磁爆发】层数上限+3(15s)",
        }],
        why: "延奏技能【解弦式第零定律】——「拖曳终焉之弦状态下：·攻击命中后，使目标【异常效应】、【电磁爆发】层数上限增加3层，" +
          "持续15秒。该效果无法叠加。」→ `effect:\"*\"`（全体异常效应；【电磁爆发】的上限在 burstCapOf 里同口径读取）",
      },
    ],
    note: "C1（攻击+30%/15s + 61803 固定湮灭伤害）→ 静态 qx_c1_fix；C2（无视 10% 湮灭抗性 + 队伍虚湮之线全属伤+50%）→ ch__2_defIgnore_6 / ch__2_elem_7；" +
      "C3（倍率+120%）→ mu_8；C5（即刻·归无伤害加成+100%）→ qx_c5_mult；C6（虚无绞痕·终焉：异常效应伤害+30% / 千咲伤害+40%）→ ch__6_effectdeep_8/9。" +
      "★ v403 结案（原 43 号 §4 N1 登记的口径差异）：延1【拖曳终焉之弦】的「【异常效应】【电磁爆发】上限 +3」已从" +
      "「千咲在队即给」改成「延奏 20 秒窗口内、攻击命中后给 15 秒」（规则 ③④，`FEATURES.qianxiaoInTeam` 可回退旧近似）。",
  },

  // ============================================================
  //  嘉贝莉娜（appfeng 1208）—— B4（v374）· 【余火】层数做成真实状态
  //  原文依据：1208.json 共鸣回路【超阈限】的三段「获取规则」+ mingzuo C1/C2/C6 + 技能 desc【内燃烧】
  //  ★ 本批要解决的欠账（27 号矩阵「C2 缺；C1/C6 仍是 needFlag 手动门」）：
  //    · 【余火】上限 40，阈限状态下「附近队伍中所有角色施放声骸技能时 +8」（→ anyChr 跨角色规则）
  //    · 恶魔位格期间「每点余火使目标受到那 5 类强化攻击的伤害 +1.5%，至多 60%」（→ 逐点 vuln，本来**没建**）
  //    · C1「施放恶翼扬升时每点余火额外 +2% 暴击伤害，至多 80%」→ 动态 buff（原 gbl_c1_cdm 手动门已删）
  //    · C6「永恒位格期间每点余火额外 +0.875% 热熔加深，至多 35%」→ 动态 buff（原 gbl_c6_deep / ch__6_elemdeep_14 双份已删）
  //    · C2「内燃烧提供的攻击加成提升 350%」→ 内燃烧本体（攻击+20%/4s）+ 2 链 90%（原**完全没有内燃烧条目**）
  //  ★ 原文未给：罪火每次回复量、净炼火每次消耗量 → 进/出恶魔位格只能靠「施放恶翼扬升(e11)」与 50 秒上限驱动；
  //    余火的「同名声骸只可触发 1 次」按上限 40（=5 次 ×8）近似。
  // ============================================================
  "嘉贝莉娜": {
    appfengId: 1208,
    status: "live（v374 B4：余火/恶魔位格/内燃烧；她原地没有引擎分支，翻转 legacy 零风险）",
    res: {
      yu: { label: "余火", max: 40, init: 0, note: "上限 40；阈限状态下队友（含自己）施放声骸技能 +8；退出恶魔位格时清零" },
      ember: { label: "净炼火", max: 100, init: 0, note: "进入恶魔位格时 = 100（罪火满 100 转化）；每次消耗量原文未给 → 只做展示与退出清零" },
      emo: { label: "恶魔位格", flag: true, init: false, note: "施放共鸣技能·恶翼扬升(e11) 进入；原文两条退出条件：净炼火耗尽 / 50 秒" },
      emoUntil: { label: "恶魔位格截止时刻", max: 1e9, init: -99, note: "按原文 50 秒上限建窗口（净炼火耗尽那条缺每次消耗量）" },
    },
    rules: [
      // ---------- 余火获取（跨角色：附近队伍中所有角色施放声骸技能 +8）----------
      {
        on: "hit", phase: "after", anyChr: true,
        if: "!auto && !res.emo && (code === 'q' || cast.indexOf('声骸') >= 0)",
        gain: { yu: 8 },
        why: "共鸣回路【余火】获取规则 ——「【阈限状态】期间，附近队伍中所有角色施放声骸技能时，嘉贝莉娜回复 8 点【余火】」（上限 40）；" +
          "「同名声骸只可触发 1 次」按上限 40（5×8）近似；阈限状态是她的基础状态，进恶魔位格后不再获取",
      },
      // ---------- 进入恶魔位格（罪火 100 → 恶翼扬升 → 净炼火 100）----------
      {
        on: "hit", phase: "pre", when: { skill: "e11" },
        set: { emo: true, emoUntil: "t + 50", ember: 100 },
        why: "技能 desc【共鸣技能·恶翼扬升】—— 罪火达 100 点时共鸣技能替换为恶翼扬升：进入【恶魔位格】、罪火转化为等值【净炼火】（上限 100）；" +
          "共鸣回路 ——「消耗完【净炼火】时，或处于【恶魔位格】50 秒后，将退出【恶魔位格】」（前者缺每次消耗量，按 50 秒建窗）",
      },
      // ---------- 恶魔位格 基础增伤：每点余火 +1.5%（至多 60% = 40 点）----------
      {
        on: "hit", phase: "before",
        when: { skills: ["a21", "a22", "a23", "a24", "a25", "z11", "z12", "z13", "空11", "空12", "e21", "s11"] },
        if: "res.emo",
        add: { vuln: "0.015*min(40,res.yu)" },
        why: "共鸣回路【恶魔位格】——「每点【余火】会使目标受到嘉贝莉娜的普攻·炽天猎杀、重击·炼羽裁决、空中攻击·火狱暴雨、共鸣技能·掠袭、" +
          "闪避反击·罪业当涤伤害提升 1.5%，至多提升至 60%，退出恶魔位格时移除」",
      },
      // ---------- C1：施放恶翼扬升时按余火给暴击伤害（2%/点，至多 80%）----------
      {
        on: "hit", phase: "pre", when: { skill: "e11" }, chainMin: 1,
        buff: [{
          id: "gbl_c1_cdm_dyn", zone: "cdm", value: "0.02*min(40,res.yu)", dur: 50,
          forChr: ["嘉贝莉娜"], name: "嘉贝莉娜1链·余火{min(40,res.yu)}层爆伤+{0.02*min(40,res.yu)}",
          why: "mingzuo C1 ——「施放共鸣技能·恶翼扬升时，每点【余火】额外为…提升 2% 暴击伤害，至多提升 80% 暴击伤害，退出【恶魔位格】时移除」",
        }],
        why: "mingzuo C1 —— 余火满 40 点 = +80% 暴击伤害（替代旧 gbl_c1_cdm 的 needFlag 手动门）",
      },
      // ---------- C6：永恒位格期间 同类余火 → 热熔伤害加深（0.875%/点，至多 35%）----------
      {
        on: "hit", phase: "pre", when: { skill: "e11" }, chainMin: 6,
        buff: [{
          id: "gbl_c6_deep_dyn", zone: "elemdeep", elemType: "热熔", value: "0.00875*min(40,res.yu)", dur: 50,
          forChr: ["嘉贝莉娜"], name: "嘉贝莉娜6链·余火{min(40,res.yu)}层热熔加深+{0.00875*min(40,res.yu)}",
          why: "mingzuo C6 ——「施放共鸣技能·恶翼扬升时，每点【余火】额外为…提升 0.875% 热熔伤害加深，至多提升 35% 热熔伤害加深，退出【永恒位格】时移除」",
        }],
        why: "mingzuo C6 —— 余火满 40 点 = +35% 热熔加深（替代旧 gbl_c6_deep 手动门 + ch__6_elemdeep_14 常驻双份）",
      },
      // ---------- 【内燃烧】：攻击 +20%/4s（C2 → 90%）----------
      {
        on: "hit", phase: "pre", when: { skills: ["变1", "a11", "a24", "e01", "e11", "e21"] },
        buff: [{
          id: "gbl_nrs_atk", zone: "atk", value: "chain >= 2 ? 0.90 : 0.20", dur: 4,
          forChr: ["嘉贝莉娜"], name: "内燃烧·攻击+{chain >= 2 ? 90 : 20}%(4s)",
          why: "技能 desc【内燃烧】——「施放变奏技能、地狱穿行、普攻·炽天猎杀第 4 段、共鸣技能·迫近、共鸣技能·恶翼扬升、共鸣技能·掠袭时，" +
            "嘉贝莉娜的攻击提升 20%，持续 4 秒」",
        }],
        why: "mingzuo C2 ——「【内燃烧】提供的攻击加成提升 350%」→ 20%×(1+350%)=90%（原数据里连内燃烧本体都没有）",
      },
      // ---------- 退出恶魔位格：清除全部余火 ----------
      {
        on: "hit", phase: "pre", if: "res.emo && t > res.emoUntil",
        set: { emo: false, yu: 0, ember: 0 },
        why: "共鸣回路【余火】获取规则 ——「退出【恶魔位格】时，清除所有【余火】」（同名声骸的触发次数也在此重置）",
      },
      // ---------- 轴行「前置」手动顶余火（队里没有声骸技能时的兜底入口）----------
      {
        on: "manual", set: { yu: "min(40, pre)" },
        why: "轴行「前置」填余火层数（原文只给了「每个声骸技能 +8」，队伍里排不到 5 次声骸技能时用它兜底）",
      },
    ],
    note: "C3（共鸣解放倍率+130%）→ mu_9；C4（队伍施放声骸技能 → 全队全属性+20%/20s）→ ch__4_elem_13；C5（迫近/恶翼扬升/掠袭 倍率+150%）→ mu_10；" +
      "C6 的「普攻/重击/空攻/闪避反击 倍率+60%」→ mu_11（静态，无需层数）。" +
      "未建模：罪火每次回复量、净炼火每次消耗量（原文未给）、【誓猎】死运既定 5%/层×4 层（5.5s）、地狱穿行 666 固定伤害不吃加成（数据 noBuff 已表达）。",
  },

  // ============================================================
  //  仇远（appfeng 1411）—— B4（v374）· 【挑灯问剑】→【竹照】/【淋漓醉墨】
  //  原文依据：1411.json 共鸣回路【裁竹为锋】的获取规则 + 竹照/淋漓醉墨 + mingzuo C2
  //  ★ 只有【挑灯问剑】这一条链的资源量原文全给了（100/100/400，上限 600），所以能做真实状态：
  //    · 普攻第三段(a03) / 答剑·质黑相青四段(a11~a14) / 闪避反击(s1) 各 +100；变奏技能(z31) +400
  //    · ≥400 → 【竹照】：附近队伍中登场角色 声骸技能伤害加成 +30%（30 秒）
  //    · =600 → 【淋漓醉墨】（8 秒）；期间无法获得挑灯问剑，结束时清空
  //  ★ C2（竹照「获得时增加额外效果」：队伍声骸技能伤害**加深** 30%）仍是静态 ch__2_skilldeep_10（dur999 近似）。
  // ============================================================
  "仇远": {
    appfengId: 1411,
    status: "live（v374 B4：挑灯问剑/竹照/淋漓醉墨；v399 批 2-2：C6 的 600% 追加搬进本表，触发点照抄旧内联的 `变1`）",
    res: {
      tiandeng: { label: "挑灯问剑", max: 600, init: 0, note: "上限 600；普攻第三段/答剑四段/闪避反击 各 +100，变奏技能 +400；淋漓醉墨期间不获得" },
      lzzy: { label: "淋漓醉墨", flag: true, init: false, note: "挑灯问剑满 600 进入，持续 8 秒；期间重击替换（状态本身只做门槛）" },
      lzzyUntil: { label: "淋漓醉墨截止时刻", max: 1e9, init: -99, note: "进入时 t+8" },
      zhuzhao: { label: "竹照", flag: true, init: false, note: "挑灯问剑 ≥400 获得，30 秒" },
      // ★ v401 迁移批 2-4：「刚退出【淋漓醉墨】」的一次性标志（C6 的 600% 在退出那一击的「命中后」结算）
      exitPend: { label: "刚退出淋漓醉墨（待结算 C6）", flag: true, init: false, note: "退出淋漓醉墨那条 pre 规则置位，C6 的 after 规则读它并清零" },
      // ★ v428 未建模批 1a：固有【且从容】的两个时间戳（效果窗口 / 22 秒触发冷却）
      qrUntil: { label: "且从容截止时刻", max: 1e9, init: -99, note: "进入【淋漓醉墨】时给 t+10（原文「持续10秒，该效果每22秒可触发1次」）" },
      qrIcd: { label: "且从容下次可触发时刻", max: 1e9, init: -99, note: "触发时写 t+22；这 22 秒内再进入淋漓醉墨也**不再给**且从容（原文 ICD）" },
      // ★ v428：固有【与尔同销万古愁】的「金药玉馔」一次性标志
      jyyz: { label: "金药玉馔", flag: true, init: false, note: "施放声骸技能时获得；下次获得【挑灯问剑】时消耗 → 攻击 +10%/20 秒" },
      // ★ v431 批 1c（103 号 A21）：万钧一断按面板暴击算出的爆伤加成（命中内 beforeHit 写、after 档开窗）
      wjydVal: { label: "万钧一断·本次爆伤加成", max: 0.30, init: 0, note: "= min(0.30, 0.02×(面板暴击%−50))；面板暴击 ≤50% 时为 0" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skills: ["a03", "a11", "a12", "a13", "a14", "s1"] },
        if: "!res.lzzy", gain: { tiandeng: 100 },
        why: "共鸣回路【挑灯问剑】获取规则 ——「施放普攻第三段时 +100；施放普攻答剑·质黑相青每段 +100；施放闪避反击时 +100；" +
          "【淋漓醉墨】状态期间无法获得」",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z31" }, if: "!res.lzzy", gain: { tiandeng: 400 },
        why: "共鸣回路【挑灯问剑】获取规则 ——「施放变奏技能时，获得【挑灯问剑】400 点」",
      },
      {
        on: "hit", phase: "pre", gate: { res: "tiandeng", min: 400 },
        set: { zhuzhao: true }, buff: [{
          id: "cy_zhuzhao_skill", zone: "skill", type: "声骸技能", value: 0.30, dur: 30, team: 1, scope: "onfield",
          name: "仇远·竹照：队伍声骸技能伤害加成+30%(30s)",
          why: "共鸣回路【竹照】——「【挑灯问剑】达到 400 点时，获得【竹照】效果，附近队伍中的登场角色声骸技能伤害加成提升 30%，持续 30 秒」",
        }],
        why: "共鸣回路【竹照】—— 400 点门槛 + 30 秒窗口（原来这条整体缺失，只有 C2 的「加深」那条）",
      },
      // ★★★ v428 未建模批 1a（103 号 §9.1 第 4 项）—— 固有【且从容】（1411.json skill[6] 逐字）：
      //   「进入【淋漓醉墨】状态时，仇远获得【且从容】效果，持续10秒，该效果每22秒可触发1次。
      //     目标受到重击【答剑·弦歌不辍】、【答剑·割股之心】、【答剑·忠烈死节】的伤害提升50%。
      //     【答剑·忠烈死节】在命中目标时，额外回复30点协奏能量。·切换至其他角色时，效果提前结束。」
      //   ★ 触发点 = **进入**淋漓醉墨那一击（原文「进入…时」），所以必须排在下面那条「置 lzzy」之前 ——
      //     写在后面时 `!res.lzzy` 已经为 false（同一事件里 lzzy 刚被置位）。
      //   ★ 22 秒 ICD 用 `res.qrIcd` 记账（现有 res 原语，不新增引擎分支）：ICD 内再进入 → 只进状态、不给且从容。
      //   ★ 「目标受到…伤害提升50%」= 易伤（zone:"vuln"）+ onlySkills 三条答剑（z11 弦歌不辍 / z21 割股之心 /
      //     e1 忠烈死节，依据 `data\角色-技能.js` 的 name 逐字对应）。
      //   ★ 「切换至其他角色时，效果提前结束」**本批不单独建模**：这条易伤只作用于仇远自己的三条答剑
      //     （onlySkills），他离场时不可能产生这些命中 → 对任何数字无影响；10 秒窗已经把它包住。
      //     （静态 BUFFS 那边有 `untilLeave` 可用，声明侧 `buff[]` 没有透传该字段 —— 不为 1 条零影响机制改引擎）
      {
        on: "hit", phase: "pre", gate: { res: "tiandeng", min: 600 }, if: "!res.lzzy && t >= res.qrIcd",
        set: { qrUntil: "t + 10", qrIcd: "t + 22" },
        buff: [{
          id: "cy_pass_qrc", zone: "vuln", onlySkills: ["z11", "z21", "e1"], value: 0.50, dur: 10,
          name: "仇远固有·且从容·答剑三技能伤害提升50%(10s)",
          why: "固有【且从容】——「目标受到重击答剑·弦歌不辍/割股之心/忠烈死节的伤害提升50%」",
        }],
        why: "固有【且从容】—— 进入【淋漓醉墨】时获得，10 秒 / 每 22 秒 1 次（原文逐字见上）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e1" }, if: "t <= res.qrUntil",
        write: { concerto: 30 },
        why: "固有【且从容】后半条 ——「【答剑·忠烈死节】在命中目标时，额外回复30点协奏能量」（e1 = 忠烈死节）",
        note: "协奏能量只进 energyState（引擎既有通路），不进任何伤害乘区",
      },
      // ★★★ v428 未建模批 1a（103 号 §9.1 第 5 项）—— 固有【与尔同销万古愁】（1411.json skill[7] 逐字）：
      //   「仇远施放声骸技能时，仇远的竹壶会吸收溢散的能量转化为【金药玉馔】。
      //     下次获得【挑灯问剑】时，消耗【金药玉馔】，仇远攻击提升10%，持续20秒。」
      //   ★ 「施放声骸技能」判据 = **施放类型**（`castTypes`）含 `声骸`，**不**把「伤害类型=声骸」算进来：
      //     他的共鸣回路明写「施放答剑·弦歌不辍/割股之心/忠烈死节时，**视为施放声骸技能**」（z11/z21/e1 三条
      //     castTypes 里都有「声骸」），而 穿林打叶(q01)/不辞远(q11)/万钧一断(r1)/新筠坠箨(延2) 的原文是
      //     「此次**伤害**视为声骸技能伤害」= 伤害类型，不是施放类型 → 不算。
      //     （引擎里静态条目的 `skill:"声骸"` 是「伤害类型 ∪ 施放类型」，两者在这里会分家；本批按原文收窄。）
      {
        on: "hit", phase: "pre", when: { cast: ["声骸"] },
        set: { jyyz: true },
        why: "固有【与尔同销万古愁】前半 ——「仇远施放声骸技能时…转化为【金药玉馔】」",
      },
      {
        on: "hit", phase: "after",
        when: { skills: ["a03", "a11", "a12", "a13", "a14", "s1", "z31"] }, if: "res.jyyz && !res.lzzy",
        clear: ["jyyz"],
        buff: [{
          id: "cy_pass_jyyz_atk", zone: "atk", value: 0.10, dur: 20,
          name: "仇远固有·与尔同销万古愁·攻击+10%(20s)",
          why: "固有【与尔同销万古愁】——「下次获得【挑灯问剑】时，消耗【金药玉馔】，仇远攻击提升10%，持续20秒」",
        }],
        why: "固有【与尔同销万古愁】后半 ——「下次获得【挑灯问剑】时」；获得来源与上面两条 gain 规则同源" +
          "（普攻第三段 / 答剑·质黑相青四段 / 闪避反击 / 变奏），【淋漓醉墨】期间不获得 → `!res.lzzy`",
        note: "位置 = 同一击的 after（gain 在 pre 已发生）；`clear` 与 `buff` 同规则 = 消耗并立即给 20 秒攻击",
      },
      {
        on: "hit", phase: "pre", gate: { res: "tiandeng", min: 600 }, if: "!res.lzzy",
        set: { lzzy: true, lzzyUntil: "t + 8" },
        why: "共鸣回路【淋漓醉墨】——「【挑灯问剑】满时，仇远进入【淋漓醉墨】状态…持续 8 秒」",
      },
      {
        on: "hit", phase: "pre", if: "res.lzzy && t > res.lzzyUntil",
        set: { lzzy: false, tiandeng: 0, exitPend: true },
        why: "共鸣回路 ——「【挑灯问剑】耗尽时，仇远提前退出【淋漓醉墨】状态」/「【淋漓醉墨】状态结束时，清空【挑灯问剑】」" +
          "（v401：同时置 exitPend，供 C6 的 600% 在同一击的「命中后」结算）",
      },
      {
        on: "manual", set: { tiandeng: "min(600, pre)" },
        why: "轴行「前置」直接填挑灯问剑点数（跳过逐段累积时的兜底入口）",
      },
      // ★★★ v399 迁移批 2-2：旧引擎内联（`_cnE === "仇远" && ev.skill === "变1"`）曾 1:1 搬到这里，
      //    但它的触发点 `变1` 在仇远技能库里**不存在**（他的变奏技能是 `z31`）→ 这条 C6 自 v362 起从未生效
      //    （v399 用 `deadRef`/`deadWhy` 显式登记，等拍板）。
      // ★★★ v401 迁移批 2-4：**按原文改正触发点**（原来挂的 `变1` 在他技能库里不存在 → 自 v362 起从未生效）
      //   原文（1411.json mingzuo C6）：「退出【淋漓醉墨】状态且为队伍中登场角色时，对范围内敌人造成
      //   自身 600% 攻击的**气动**伤害，**该伤害视为声骸技能伤害**」
      //   → 触发点 = 上面那条「退出淋漓醉墨」pre 规则置的 exitPend（与「变奏」无关）；
      //   → 伤害条借 q01（声骸技能·气动，倍率被 mult:600 覆盖）—— 这样【竹照】的「声骸技能伤害加成 30%」
      //     和 C2 的「声骸技能伤害加深 30%」都照原文吃上（旧写法 skill:null 会落到触发技能自己的伤害类型上）；
      //   → 位置 = 同一击的 phase:"after"（旧内联/追加命中的位置），结算完立刻清标志；
      //   → 「且为队伍中登场角色」由「这条规则只在仇远自己的事件里跑」保证（post() 只跑本人的规则）。
      {
        on: "hit", phase: "after", chainMin: 6, if: "res.exitPend",
        append: { skill: "q01", times: 1, mult: 600, tag: "仇远6·退出醉墨600%" },
        clear: ["exitPend"],
        why: "mingzuo C6 —— 「退出【淋漓醉墨】状态且为队伍中登场角色时，对范围内敌人造成自身 600% 攻击的气动伤害，"
          + "该伤害视为声骸技能伤害」",
        note: "v401 按原文接通（会动数字）：链 6 每次退出 +10,109.1438，0 链不受影响（chainMin:6）。见 72 号 §4",
      },
      // ---------- v431 未建模批 1c（103 号 A21）：万钧一断（r1）按面板暴击给登场角色爆伤 ----------
      //   原文（`_scripts\_appfeng-cache\1411.json` skill[3]「万钧一断」）逐字 ——
      //   「对范围内的目标造成气动伤害，此次伤害视为声骸技能伤害。**仇远暴击高于50%时，每多出1%暴击，
      //     施放该技能时，附近队伍中的登场角色提升2%暴击伤害，持续30秒。最高可提升30%暴击伤害。**」
      //   ★ 103 号把持续写成「8 秒窗」，原文是 **30 秒**（第 8 处偏差，见报告 §7）。
      //   ★ 判据用 v414 的 `panel.crit`（命中内 before/beforeHit 有真值）：加算量 = min(0.30, 0.02×(面板暴击%−50))。
      //   ★ 「附近队伍中的登场角色」= **在队近似**（引擎还没有登场位原语，98 号 ㉑ 绯雪那条登记同族）——
      //     单角色轴里只敢给全队，故 forChr 用 `team.all`（含仇远自己；原文「附近队伍中」本来也不排除他自己）。
      //   ★ 写在 `after` 档（命中后开窗），窗口 30 秒，值一次算定；面板读不到真值的档会得到 0 → 不会凭空给。
      {
        on: "hit", phase: "beforeHit", when: { skill: "r1" },
        set: { wjydVal: "panel.crit > 0.5 ? min(0.30, 0.02 * (panel.crit * 100 - 50)) : 0" },
        why: "1411.json skill[3]「万钧一断」——「仇远暴击高于50%时，每多出1%暴击，施放该技能时，附近队伍中的登场角色"
          + "提升2%暴击伤害，持续30秒。最高可提升30%暴击伤害」；面板暴击只在命中内两档有真值 → 先在这里算成 `wjydVal`",
      },
      {
        on: "hit", phase: "after", when: { skill: "r1" }, if: "res.wjydVal > 0",
        buff: [{
          id: "qr_wjyd_cdm", zone: "cdm", value: "res.wjydVal", dur: 30,
          forChr: ["{team.all}"], scope: "team", who: "仇远",
          name: "仇远万钧一断·登场角色爆伤+{res.wjydVal*100}%(30s)",
        }],
        why: "同上（buff 窗口在命中后开，与原文「施放该技能时…持续30秒」同刻）",
      },
    ],
    note: "C1（暴击+20%）→ cy_c1_crit；C2（竹照：队伍声骸技能伤害加深 30%）→ ch__2_skilldeep_10；C3（万钧一断 +500%）→ cy_c3_r1、" +
      "「荷蓑出林后下次淋漓醉墨：答剑三技能 +600%」→ cy_c3_an（仍是 needFlag，要做成自动门需要「荷蓑出林(e11) → 下一次进入淋漓醉墨」的两段状态，本轮登记未做）；" +
      "C4（攻击 +20%，**原文无条件**）→ ch__4_atk_11（v374 去 needFlag）；C5（无视 15% 防御）→ ch__5_defIgnore_12；C6（荷蓑出林暴伤+100%/6s）→ cy_c6_cdm、" +
      "**C6（退出淋漓醉墨 600%）→ 本表 rules 最后一条（v399 从引擎内联搬入；v401 按原文把触发点从死引用 `变1` 改挂「退出淋漓醉墨」并由 q01 承载声骸伤害类型）**。" +
      "未建模：万钧一断「暴击 >50% 每多 1% → 登场角色爆伤 +2%（至多 30%）」—— 要读面板暴击，目前没有面板→声明的桥（★ v414 `panel.crit` 已有，批 2/3 再收）；" +
      "**固有【且从容】→ 本表 rules（v428 批 1a：进入淋漓醉墨时给 10 秒易伤 + 22 秒 ICD + 忠烈死节 +30 协奏）**、" +
      "**固有【与尔同销万古愁】→ 本表 rules（v428 批 1a：声骸技能攒【金药玉馔】→ 下次获得【挑灯问剑】时攻击 +10%/20s）**、" +
      "延1「下一位声骸技能伤害加深 50%/14s」→ cy_outro_skilldeep（已在静态 BUFFS）。",
  },

  // ============================================================
  //  奥古斯塔（appfeng 1306）—— B4（v374）· C6【怒霆】改「额外 2 段」而不是「所有重击 +100% 倍率」
  //  原文依据：mingzuo C6「施放重击·烁雷·旋切、重击·烁雷·升拳过程中，会在原地额外引发【怒霆】，
  //            造成两次奥古斯塔攻击 100% 的导电伤害，此次伤害为重击伤害。」
  //  ★ 旧数据 ags_c6_lei 写的是 zone:"multType" +100%（重击全类），等于**所有重击技能倍率都 +100%** →
  //    多算了别的重击技能；本批改成 append 2 段 100%（伤害类型沿用原技能 = 重击、属性导电）。
  //  ★ 其余链条目全在静态 BUFFS（C1/C2/C3/C4/C5/C6 的以众愿为冕层数部分），本声明只承担这一条。
  // ============================================================
  "奥古斯塔": {
    appfengId: 1306,
    status: "live（v374 B4：C6 怒霆追加段；v431 批 1c：C2/C6 的暴击阈值改读真实面板；v432 批 3：以众愿为冕按真实层数）",
    res: {},
    // ★ v432 未建模批 3（103 号 A33 · 层数族）：**【以众愿为冕】按真实层数**
    //   原文（`_scripts\_appfeng-cache\1306.json`，逐字）：
    //     skill[5] 延奏·不屈的战歌：「…·施放延奏技能时，让队伍中的奥古斯塔获得1层【威慑】与1层【以众愿为冕】。」
    //       ＋「【以众愿为冕】：每层使导电伤害加成提升15%，**上限为1层**。共鸣解放·赫日威临·不朽者之肃结束时，
    //         清除自身全部的【以众愿为冕】。」
    //     C1：「·【以众愿为冕】每层使暴击伤害额外提升15%。·【以众愿为冕】上限提高至2层。
    //          ·奥古斯塔施放变奏技能·灼金的巡行时，也可以获得1层【以众愿为冕】。」
    //     C2：「·【以众愿为冕】获得额外效果：每层使暴击提升20%。」
    //     C6：「·【以众愿为冕】的上限提升至4层。…·奥古斯塔施放重击·烁雷·旋切、重击·烁雷·升拳时，
    //          可以获得2层【以众愿为冕】，每1秒仅可通过于耀光中刻名的效果获得2层【以众愿为冕】。」
    //   ★ 改前：7 条静态条目按「链数上限层数」写死（`ags_crown_elem` +15% / `ags_c1_crownElem` +15% /
    //     `ags_c6_crownElem` +30% / `ags_c1_cdm` +30% / `ags_c6_cdmAdd` +30% / `ags_c2_crit` +40% /
    //     `ags_c6_critAdd` +40%）—— 1 层也没有的时候也在给满层，属系统性偏大。
    //   ★ 改后：一条 `stack` 声明（上限随链数：0 链 1 层 / 1~5 链 2 层 / 6 链 4 层）+ 三条「每层值」buff。
    //     清层只有一处：不朽者之肃（z51）。「非战斗 4 秒补至上限」（固有·炽盛决意）在战斗轴里没有落点，不建模。
    stack: {
      crown: {
        label: "以众愿为冕", max: "chain >= 6 ? 4 : (chain >= 1 ? 2 : 1)", dur: 999, decay: "none",
        buff: [
          { id: "ags_crown_elem", zone: "elem", elemType: "导电", per: 0.15,
            name: "奥古斯塔·【以众愿为冕】{res.crown}层 导电+{15*res.crown}%" },
          { id: "ags_c1_cdm", zone: "cdm", per: 0.15, if: "chain >= 1",
            name: "奥古斯塔1链·【以众愿为冕】{res.crown}层 爆伤+{15*res.crown}%" },
          { id: "ags_c2_crit", zone: "crit", per: 0.20, if: "chain >= 2",
            name: "奥古斯塔2链·【以众愿为冕】{res.crown}层 暴击+{20*res.crown}%" },
        ],
        note: "【以众愿为冕】：每层 导电+15%（基础上限 1 层）；C1 +爆伤15%/层、上限 2 层；C2 +暴击20%/层；C6 上限 4 层。"
          + "不衰减（原文没给时长，只由「不朽者之肃结束时清空」清除）",
      },
    },
    rules: [
      // ---------- v431 未建模批 1c（103 号 A31/A32）：C2/C6 的「暴击超过阈值 → 每多 1% 爆伤 +2%」----------
      //   原文（`_scripts\_appfeng-cache\1306.json`）：
      //     C2「奥古斯塔暴击高于100%时，每多出1%暴击，奥古斯塔暴击伤害提升2%，最高可提升100%暴击伤害」
      //     C6「奥古斯塔暴击高于150%时，每多出1%暴击，奥古斯塔暴击伤害提升2%，最高可提升50%暴击伤害」
      //   ★ 改前是两条静态条目（`ags_c2_cdm2` +100% / `ags_c6_cdm3` +50%）按**满额**写死 —— 属系统性偏大。
      //     现在用 v414 的 `panel.crit`（命中内两档 before/beforeHit 有真值）逐击读真实面板暴击：
      //     加算量 = min(上限, 0.02 × (面板暴击% − 阈值%))，阈值 100 / 150。
      //   ★ 必须写在 `beforeHit`（面板有真值 + 只作用于本击），两条各自独立（C6 的 150% 档不含 C2 的 100% 档）。
      {
        on: "hit", phase: "beforeHit", chainMin: 2, if: "panel.crit > 1",
        add: { cdm: "min(1.00, 0.02 * (panel.crit * 100 - 100))" },
        why: "mingzuo C2「奥古斯塔暴击高于100%时，每多出1%暴击，奥古斯塔暴击伤害提升2%，最高可提升100%暴击伤害」"
          + "（面板暴击 = panel.crit，含【以众愿为冕】给的暴击；`if` 保证不到阈值时一点都不给）",
      },
      {
        on: "hit", phase: "beforeHit", chainMin: 6, if: "panel.crit > 1.5",
        add: { cdm: "min(0.50, 0.02 * (panel.crit * 100 - 150))" },
        why: "mingzuo C6「奥古斯塔暴击高于150%时，每多出1%暴击，奥古斯塔暴击伤害提升2%，最高可提升50%暴击伤害」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, when: { skills: ["z21", "z31"] },
        append: { skill: null, times: 2, mult: 100, log: { key: "agsNuting", fields: { n: "2", mult: "100" } } },
        why: "mingzuo C6 ——「施放重击·烁雷·旋切(z21)、重击·烁雷·升拳(z31) 过程中，会在原地额外引发【怒霆】，造成两次奥古斯塔攻击 100% 的导电伤害，此次伤害为重击伤害」",
      },
      // ---------- v432 未建模批 3：以众愿为冕的获取与清除（四条） ----------
      {
        on: "hit", phase: "pre", when: { skill: "延1" }, gain: { crown: 1 },
        why: "延奏·不屈的战歌 ——「施放延奏技能时，让队伍中的奥古斯塔获得1层【威慑】与1层【以众愿为冕】」",
      },
      {
        on: "hit", phase: "pre", chainMin: 1, when: { skill: "变1" }, gain: { crown: 1 },
        why: "mingzuo C1 ——「奥古斯塔施放变奏技能·灼金的巡行时，也可以获得1层【以众愿为冕】」",
      },
      {
        on: "hit", phase: "pre", chainMin: 6, when: { skills: ["z21", "z31"] }, gain: { crown: 2 }, icd: 1,
        why: "mingzuo C6 ——「奥古斯塔施放重击·烁雷·旋切、重击·烁雷·升拳时，可以获得2层【以众愿为冕】，"
          + "每1秒仅可通过于耀光中刻名的效果获得2层【以众愿为冕】」（`icd:1` = 原文那 1 秒）",
      },
      {
        on: "hit", phase: "after", when: { skill: "z51" }, clear: ["crown"],
        why: "共鸣解放·赫日威临·不朽者之肃 ——「技能结束时消耗全部的【以众愿为冕】」",
      },
    ],
    note: "append.skill 写 null = **沿用本次命中的技能条**（z21/z31 都是重击·导电，正好等于原文「此次伤害为重击伤害」）——" +
      "引擎侧 `skillDef(ev.chr, _ap2.skill)` 遇到 null 会拿不到定义，所以这里由 postAny/post 的调用方代入 ev.skill。" +
      "★ v431：C2/C6 的暴击阈值改成逐击读 `panel.crit`（删掉两条按满额写死的静态条目，避免双算）。" +
      "★ v432：【以众愿为冕】从 7 条「按链数上限层数写死」的静态条目改成 `stack` 真层数（上限 1/2/4 随链数），" +
      "获取 = 延奏 1 层（本体）/ C1 变奏 1 层 / C6 重击 z21·z31 各 2 层（1 秒 ICD），清空 = 不朽者之肃（z51）。",
  },

  // ============================================================
  //  弗洛洛（appfeng 1608）—— B5（v375）· 【余响】做成真实状态，技能级 resPerPoint 迁声明
  //  原文依据：1608.json skill[1003707]（共鸣回路 新世界狂想曲 的余响获取规则）+ skill[1003701] 谱曲终末
  //            + 固有技能【八重奏】(1003705) + mingzuo C2
  //  ★ 本批解决的问题（25 号分批表 B5 行「弗洛洛 3 条 resPerPoint 走声明」）：
  //    · 旧数据把 `resPerPoint 82.55 / resMax 10 / 余响` 挂在 **a01/a02/a03（普攻三段）** 上，
  //      而原文那句「每层余响可使本次伤害倍率额外增加」写在**谱曲终末**（a11）底下，
  //      skillInfo 也有独立的「每层余响增加倍率 = 82.55%（Lv10）」一行 → 挂错了技能，**谱曲终末反而不吃**
  //    · 上限原文是 **24 层**（不是 10）；10 层是固有【八重奏】的「进入战斗状态获得 10 层」
  //    · 固有【八重奏】「每拥有 1 层余响，暴击伤害提升 2.5%；满层后每溢出 1 层再 +1%（至多 100%）」此前**完全没建**
  //  迁移纪律（26 号台账）：resPerPoint 从技能字段搬进声明 → 「轴行资源列不再生效」，改为声明里的 res.ys；
  //    等价证据见 44 号报告 §2（等价轴 0 差异 + 反向自证）。
  // ============================================================
  "弗洛洛": {
    appfengId: 1608,
    status: "live（v375 B5：余响/八重奏/溢出；v377：C6 重世幻象·赫卡忒 216.42% 声明化）",
    res: {
      ys: { label: "余响", max: 24, init: 10, note: "上限 24（原文「余响上限为 24 层」）；进入战斗即 10 层（固有·八重奏）" },
      over: { label: "余响溢出", max: 100, init: 0, note: "满层后再获得余响 → 每溢出 1 层暴击伤害 +1%（至多 100%，原文八重奏）" },
    },
    rules: [
      {
        // 余响获取：施放强化攻击·弦乐/管乐/彩乐·赫卡忒 → +1 层（上限 24）
        on: "hit", phase: "after", when: { skills: ["a33", "a34", "a35"] }, if: "res.ys < 24",
        gain: { ys: 1 },
        why: "共鸣回路【余响获取规则】——「弗洛洛不为队伍中登场角色，施放强化攻击·弦乐·赫卡忒、强化攻击·管乐·赫卡忒、" +
          "强化攻击·彩乐·赫卡忒时，可获得 1 层余响」（★「不为登场角色」这个条件在单角色轴里表达不了 → 按「施放即获得」近似，登记 44 号 §4）",
      },
      {
        // 已满层再获得 → 溢出层（暴击伤害 +1%/层，至多 100%）
        on: "hit", phase: "after", when: { skills: ["a33", "a34", "a35"] }, if: "res.ys >= 24",
        gain: { over: 1 },
        why: "固有技能【八重奏】——「余响层数达上限时，再次获得余响，每溢出 1 层余响，弗洛洛暴击伤害提升 1%，最多提升 100%」",
      },
      {
        // 谱曲终末：每层余响 → 本次伤害倍率额外增加 82.55%（C2 使这个「每层」效果 +75% → 144.4625%）
        on: "hit", phase: "before", when: { skill: "a11" },
        add: { multAdd: "(chain >= 2 ? 82.55 * 1.75 : 82.55) * res.ys" },
        why: "技能 desc【谱曲终末】——「每层余响可使本次伤害倍率额外增加」；skillInfo「每层余响增加倍率」Lv10 = 82.55%；" +
          "mingzuo C2 ——「谱曲终末伤害倍率提升 75%，余响对谱曲终末的倍率增加效果提升 75%」（后者 = 82.55% × 1.75）",
      },
      {
        // 固有【八重奏】：每层余响 → 暴击伤害 +2.5%；溢出层 → 每层 +1%
        on: "hit", phase: "before",
        add: { cdm: "0.025 * res.ys + 0.01 * res.over" },
        why: "固有技能【八重奏】——「每拥有 1 层余响，暴击伤害提升 2.5%」+「每溢出 1 层余响，暴击伤害提升 1%（至多 100%）」",
      },
      {
        // ★ v377：C6【重世幻象·赫卡忒】—— 施放亡与死的乐章(a21) / 永不消逝的梦呓(e11) 时**额外召唤 1 次**
        //   原文（1608.json mingzuo C6，逐字）：「施放亡与死的乐章、永不消逝的梦呓期间，将召唤赫卡忒施放 1 次
        //   重世幻象·赫卡忒，造成弗洛洛攻击 216.42% 的湮灭伤害，命中目标时获得 8 层余响。本次伤害为声骸技能伤害。」
        //   追加条借 a31（普攻・赫卡忒第一段：type=声骸、elem=湮灭）—— 只为拿到「声骸技能」这个技能类型
        //   （C3 的「声骸技能伤害加深 80%」必须作用在它身上，原文明确「本次伤害为声骸技能伤害」）；
        //   倍率由 append.mult 覆盖成 216.42，**不吃** mu_26（那条原文只给「强化攻击·赫卡忒」a33/a34/a35）。
        //   ★ 旧实现在引擎里按 `r1` 触发（近似）—— 触发点与伤害条都不对，v377 换成这条声明（46 号报告 §2）。
        on: "hit", phase: "after", when: { skills: ["a21", "e11"] }, chainMin: 6,
        append: { skill: "a31", times: 1, mult: 216.42, log: { key: "muHex", fields: { mult: "216.42", ys: "8" } } },
        why: "mingzuo C6 ——「施放亡与死的乐章、永不消逝的梦呓期间，将召唤赫卡忒施放 1 次重世幻象·赫卡忒，" +
          "造成弗洛洛攻击 216.42% 的湮灭伤害，命中目标时获得 8 层余响。本次伤害为声骸技能伤害。」" +
          "（每次施放各 1 次；原文未给 CD/每场次数上限，且这两条技能本身要「重世状态」才可施放，故不另设闸门）",
      },
      {
        // 同一条 C6 的后半句：「命中目标时获得 8 层余响」——满 24 层后的部分转溢出层（八重奏爆伤 +1%/层）
        //   ★ 顺序敏感：这条必须先算 overflow（读原始 res.ys），下一条才把 ys 顶到 24
        on: "hit", phase: "after", when: { skills: ["a21", "e11"] }, chainMin: 6, if: "res.ys + 8 > 24",
        gain: { over: "res.ys + 8 - 24" },
        why: "mingzuo C6「命中目标时获得 8 层余响」＋ 固有【八重奏】「余响层数达上限时，再次获得余响，" +
          "每溢出 1 层余响，弗洛洛暴击伤害提升 1%，最多提升 100%」",
      },
      {
        on: "hit", phase: "after", when: { skills: ["a21", "e11"] }, chainMin: 6,
        gain: { ys: "min(8, 24 - res.ys)" },
        why: "mingzuo C6「命中目标时获得 8 层余响」（上限 24 = 共鸣回路【余响获取规则】「余响上限为 24 层」）",
      },
      {
        // 轴行「前置」列填余响层数（缺省不填 = 保留 10 层「进入战斗」的口径；填 0 想走「无余响」时填 0 也判 0）
        //   ★ 用 `pre > 0` 当门：全库声明里的 manual 规则是「每行都触发」，不设门会把用户没填的 0 当指令写进去
        on: "manual", if: "pre > 0", set: { ys: "min(24, pre)", over: 0 },
        why: "轴行「前置」直接填余响层数（不填 = 保留进入战斗的 10 层；同时把 over 清零 = 重新开始计溢出）",
      },
    ],
    note: "C1（亡与死的乐章/永不消逝的梦呓 倍率 +80%）→ mu_12(a21) / mu_13(e11)；C2（谱曲终末 +75% 倍率）→ mu_14(a11) + 本声明第 4 条；" +
      "C3（声骸技能伤害加深 80%）→ ch__3_skilldeep_23（v374 修好 typeOf 词表后**才真正生效**，本批核对无遗留）；" +
      "C4（施放声骸技能 → 全队全属性 +20%/30s）→ ch__4_elem_24；C5 → st_mu_c5（仅 utility）；" +
      "C6（强化攻击·赫卡忒 倍率 +24%）→ mu_26；C6 的「指挥状态下目标受到赫卡忒与弗洛洛的伤害 +40% / 弗洛洛登场时湮灭 +60%」" +
      "→ ch__6_vuln_25 / ch__6_elem_26（**仍是无条件常驻**：两条互斥形态原文没给判定字段，登记 44 号 §4 待拍板）；" +
      "C6【重世幻象·赫卡忒】216.42% 已在 v377 声明化（上面 3 条规则：追加 1 次 a31 声骸技能 + 命中得 8 层余响），" +
      "引擎里那条「按 r1 触发」的内联已删除；" +
      "未建模：谱曲 25 秒激活/定音状态、乐声 6 枚的移动。",
  },

  // ============================================================
  //  赞妮（v378 B6）—— 【焰光】/【烈阳余烬】/【灼焰形态】/ 3·6 链焰光加成
  // ------------------------------------------------------------
  //  原文（_scripts\_appfeng-cache\1507.json）：
  //   共鸣回路·烈阳余烬：「赞妮处于编队时，附近队伍中的角色对目标附加【光噪效应】时，将立刻结算全部层数伤害
  //     并转化为相同层数的【烈阳余烬】。每次发生转化，赞妮根据转化层数汲取【焰光】。【烈阳余烬】层数上限为 60 层，
  //     每层持续 6 秒。该层数可触发「此间永驻之光」合鸣效果。」
  //   焰光获取规则：「赞妮未处于灼焰形态时，【焰光】上限为 100 点。赞妮处于灼焰形态时，【焰光】上限为 150 点。
  //     施放集中压制或破袭反击后，获得 10 点【焰光】。每 1 层【光噪效应】转化为【烈阳余烬】时，获得 5 点【焰光】。
  //     施放共鸣解放重燃时，获得 50 点【焰光】。」
  //   共鸣回路·引燃明灯：「重斩·终夜命中时可以消耗赞妮至多 40 点【焰光】，每消耗 1 点【焰光】，
  //     使本次重斩·终夜的伤害倍率额外增加。」
  //   共鸣解放·重燃：「…并进入灼焰形态，【焰光】上限从 100 点提升为 150 点，立即获得 50 点【焰光】。」
  //     「灼焰形态持续 8 秒」／「施放共鸣解放终绝将至之刻…退出灼焰形态」
  //   mingzuo：C3「处于灼焰形态时每消耗 1 点【焰光】，本次共鸣解放终绝将至之刻最后一段伤害倍率增加 8%，
  //     最多增加 1200%。」／C6「重斩·破晓、重斩·将明、重斩·终夜、重斩·闪裂倍率提升 40%。重斩·终夜命中时
  //     消耗的每点【焰光】额外增加倍率提升 40%。处于灼焰形态时获得以下效果：·【焰光】低于 70 点时立即回复 70 点，
  //     灼焰形态期间可触发 1 次。·进入灼焰形态后 8 秒内受到致死伤害时不会倒下，最少保留 1 点生命值。」
  //     （最后那条免死**按用户要求不做**，27 号矩阵已有登记）
  // ------------------------------------------------------------
  //  迁移纪律（26 号台账）：
  //    · D7「phase 要跟旧代码对齐」—— 旧实现在**每一条事件**的命中前做两件事：灼焰超时回收、焰光上限回收
  //      （anyChr:"pre" 那条）；而「重斩·终夜扣焰光 + 3/6 链加成」发生在 `TL.applyEffects` **之后**
  //      （同一击刚附加的光噪已经结算成焰光）→ 用新原语 `phase:"beforeHit"`，不能用 `before`（那是命中前快照）。
  //    · D12「先回原文核数值挂在哪」—— 「每消耗 1 点焰光使本次倍率额外增加」的**每点值 9.95%** 挂在技能数据
  //      `z13.resPerPoint`（skillInfo Lv10 = 9.95，`resMax` 40 = 原文「至多 40 点」），不是链条目；C3 的 8%/点、
  //      C6 的 40%/点才是 mingzuo 给的。三条都写在本声明里，与技能上的 resPerPoint 不重叠：
  //      · 轴行「资源」列填了 → 走引擎的 resPerPoint（= 旧代码 `_resUse = ev.res`），本声明不重复加 9.95；
  //      · 轴行「消耗」列填了 / 都没填（自动吃满） → 走本声明的 lastUse。
  // ============================================================
  "赞妮": {
    appfengId: 1507,
    status: "live（v378 B6：焰光/烈阳余烬/灼焰 + 3/6 链焰光加成 + 斩棘来源；逐位等价见 47 号报告）",
    res: {
      yan: { label: "焰光", max: "t <= res.blazeUntil ? 150 : 100", init: 0,
        note: "上限随【灼焰形态】变化（100 / 150）——v378 起 res.max 支持表达式；150 是「处于灼焰形态时」" },
      blazeUntil: { label: "灼焰形态结束时刻", max: 99999, init: -1,
        note: "-1 = 未处于灼焰形态（与旧代码 zf.blaze 同一套哨兵语义）；重燃 → t+8；终绝将至之刻 → -1" },
      spentBlaze: { label: "灼焰内累计消耗焰光", max: 9999, init: 0, note: "C3 用；每次重燃清零" },
      spent: { label: "累计消耗焰光", max: 99999, init: 0, note: "只进账本/诊断（C28 读）" },
      conv: { label: "累计转化层数", max: 99999, init: 0, note: "光噪 → 烈阳余烬 的累计层数" },
      ember: { label: "烈阳余烬层数", max: 60, init: 0, note: "上限 60 层 / 每层 6 秒（原文）" },
      emberT: { label: "余烬最后一批时刻", max: 99999, init: -99, note: "只用于「整批过期」近似，见 note" },
      c6used: { label: "6链·灼焰内已回焰光", flag: true, init: false, note: "原文「灼焰形态期间可触发 1 次」，每次重燃重置" },
      lastUse: { label: "本次重斩消耗焰光", max: 40, init: 0, note: "命中内计算（beforeHit），同时进账本 zf.res" },
    },
    effectConvert: [
      { effect: "光噪效应",
        why: "共鸣回路·烈阳余烬「附近队伍中的角色对目标附加【光噪效应】时，将立刻结算全部层数伤害并转化为相同层数的【烈阳余烬】」" },
    ],
    logView: {
      key: "zf",
      fields: {
        yan: "res.yan", embers: "res.ember", conv: "res.conv", spent: "res.spent",
        // 账本里的 res =「本次命中的资源列实际值」：重斩·终夜填了资源列就按 min(40, 填值)（= 旧代码 _resUse 上限），
        // 否则 = 自动/手填消耗量；其余技能原样回填（旧代码对其他技能不改 _resUse）
        res: "code === 'z13' ? (resCol > 0 ? min(40, resCol) : res.lastUse) : resCol",
      },
    },
    rules: [
      // ① 每条事件命中前：灼焰超时回收 + 焰光上限回收（旧代码对**任何角色**的事件都做，所以是 anyChr）
      {
        on: "hit", phase: "pre", anyChr: true,
        set: { blazeUntil: "t > res.blazeUntil ? -1 : res.blazeUntil", yan: "min(res.yan, t <= res.blazeUntil ? 150 : 100)" },
        why: "【焰光获取规则】「未处于灼焰形态时，【焰光】上限为 100 点；处于灼焰形态时，上限为 150 点」＋" +
          "【重燃】「灼焰形态持续 8 秒」（旧代码 `zanfeiCap` 在上限回收时按「此刻是否还在灼焰形态」取 100/150）",
      },
      // ② 附加即结算：光噪层数 → 烈阳余烬（同层数）+ 焰光（每层 5 点）
      //    伤害与清层仍在引擎里（TL.applyEffects 的 effectConvert 分支），这里只做资源账。
      {
        on: "effectAdd", when: { effect: "光噪效应" },
        gain: { conv: "effStacks", yan: "5 * effStacks" },
        set: { ember: "min(60, (t - res.emberT > 6 ? 0 : res.ember) + effStacks)", emberT: "t" },
        why: "【烈阳余烬】「转化为相同层数的【烈阳余烬】…每次发生转化，赞妮根据转化层数汲取【焰光】」＋" +
          "【焰光获取规则】「每 1 层【光噪效应】转化为【烈阳余烬】时，获得 5 点【焰光】」＋" +
          "「【烈阳余烬】层数上限为 60 层，每层持续 6 秒」",
      },
      // ③ 集中压制 / 破袭反击 后 +10 焰光
      {
        on: "hit", phase: "after", when: { skills: ["e11", "e12"] }, gain: { yan: 10 },
        why: "【焰光获取规则】「施放集中压制或破袭反击后，获得 10 点【焰光】」",
      },
      // ④ 共鸣解放·重燃：进入灼焰形态（8 秒）→ 立即获得 50 点焰光 → 6 链回焰光
      {
        on: "hit", phase: "after", when: { skill: "r01" },
        set: { blazeUntil: "t + 20", spentBlaze: 0, c6used: false },
        why: "【重燃】「…并进入灼焰形态，【焰光】上限从 100 点提升为 150 点」＋"
          + "「灼焰形态持续时间 **20 秒**」（1507.json skill[3].skillInfo 第 9 项）；"
          + "★ v432 未建模批 3 顺带改正：原文里那句「8 秒」是**替换条件**"
          + "（「灼焰形态持续期间…或**灼焰形态持续8秒后**，共鸣解放替换为共鸣解放终绝将至之刻」），"
          + "不是形态时长 —— 旧实现按 8 秒开窗，实测让 8~20 秒之间的焰光上限回落到 100（偏小）；"
          + "「每次重燃」重置 6 链那条「灼焰形态期间可触发 1 次」的开关",
      },
      {
        on: "hit", phase: "after", when: { skill: "r01" }, gain: { yan: 50 },
        why: "【重燃】「立即获得 50 点【焰光】」＋【焰光获取规则】「施放共鸣解放重燃时，获得 50 点【焰光】」",
      },
      {
        on: "hit", phase: "after", when: { skill: "r01" }, chainMin: 6, if: "!res.c6used && res.yan < 70",
        set: { yan: 70, c6used: true },
        why: "C6「处于灼焰形态时获得以下效果：·【焰光】低于 70 点时立即回复 70 点，灼焰形态期间可触发 1 次」",
      },
      // ⑤ C3：终绝将至之刻按「灼焰形态内累计消耗的焰光」加最后一段倍率（8%/点，上限 1200%）
      //    · 命中内计算（beforeHit）：数值走 add，账本走 buff（id/name 与旧代码逐字相同 → buffIds 对得上）。
      //    · 为什么不用 pre：`Mech.pre` 在「本次生效表 nowActive」构建**之后**才跑（5482 vs 5374），
      //      写进 buffMap 的条目这一击吃不到；beforeHit 是唯一「能改这一击、又读得到实时资源」的位置。
      {
        on: "hit", phase: "beforeHit", when: { skill: "r11" }, chainMin: 3, if: "res.spentBlaze > 0",
        add: { multAdd: "min(1200, 8 * res.spentBlaze)" },
        buff: [{ id: "zan_c3_dyn", zone: "multAdd", value: "min(1200, 8 * res.spentBlaze)", dur: 0,
          onlySkills: ["r11"], name: "赞妮3链·终绝焰光加成" }],
        why: "mingzuo C3「处于灼焰形态时每消耗 1 点【焰光】，本次共鸣解放终绝将至之刻最后一段伤害倍率增加 8%，" +
          "最多增加 1200%」",
      },
      {
        on: "hit", phase: "after", when: { skill: "r11" }, set: { blazeUntil: -1 },
        why: "【终绝将至之刻】「施放共鸣解放终绝将至之刻造成衍射伤害并退出灼焰形态」",
      },
      // ⑥ 重斩三式：每次事件先把「本次消耗焰光」归零（旧代码每击重算）
      {
        on: "hit", phase: "pre", when: { skills: ["z11", "z12", "z13"] }, set: { lastUse: 0 },
        why: "旧代码 `_use` 在每条事件里从 0 起算（这里先归零，下面命中内再赋值）",
      },
      // ⑦ 命中内（applyEffects 之后）：算「本次消耗焰光」
      {
        on: "hit", phase: "beforeHit", when: { skills: ["z11", "z12", "z13"] }, if: "spend != null",
        set: { lastUse: "min(40, max(0, spend), res.yan)" },
        why: "轴行「消耗」列手填 → 消耗量 = min(40, 填值, 当前焰光)（旧代码：`_spendManual` 分支；" +
          "40 = 原文「重斩·终夜命中时可以消耗赞妮至多 40 点【焰光】」）",
      },
      {
        on: "hit", phase: "beforeHit", when: { skill: "z13" }, if: "spend == null && resCol <= 0",
        set: { lastUse: "min(40, res.yan)" },
        why: "没填消耗、也没填资源列 → 终夜自动吃满（旧代码：`min(spendCap, zf.yan)`）",
      },
      {
        on: "hit", phase: "beforeHit", when: { skills: ["z11", "z12", "z13"] }, if: "res.lastUse > 0 || spend != null",
        take: { yan: "res.lastUse" },
        gain: { spent: "res.lastUse", spentBlaze: "(res.blazeUntil >= 0 && t <= res.blazeUntil) ? res.lastUse : 0" },
        why: "【引燃明灯】「重斩·破晓 / 将明 / 终夜 / 闪裂…消耗【焰光】」；C3 只累计「处于灼焰形态时」消耗的点数",
      },
      // ⑧ C6：终夜每点焰光额外 +40%（加算，作用于本次终夜）；以及「每消耗 1 点 → 倍率额外增加 9.95%」
      //    后者在旧代码里走技能字段 resPerPoint（`_resUse`），声明化后**只在没填资源列时**由这里补。
      {
        on: "hit", phase: "beforeHit", when: { skill: "z13" }, chainMin: 6, if: "res.lastUse > 0 && (spend != null || resCol <= 0)",
        add: { multAdd: "40 * res.lastUse" },
        buff: [{ id: "zan_c6_dyn", zone: "multAdd", value: "40 * res.lastUse", dur: 0,
          onlySkills: ["z13"], name: "赞妮6链·终夜焰光加成" }],
        why: "mingzuo C6「重斩·终夜命中时消耗的每点【焰光】额外增加倍率提升 40%」",
      },
      {
        on: "hit", phase: "beforeHit", when: { skill: "z13" }, if: "resCol <= 0 || spend != null",
        add: { multAdd: "9.95 * res.lastUse" },
        why: "技能【重斩·终夜】「每消耗 1 点【焰光】，使本次重斩·终夜的伤害倍率额外增加」（skillInfo Lv10 = 9.95%；" +
          "旧代码走 `z13.resPerPoint`，声明版在这里补 —— 与引擎那一路二选一，见本文件开头 D12 说明）",
      },
      {
        on: "hit", phase: "beforeHit", when: { skill: "z13" }, chainMin: 6, if: "(res.lastUse > 0 || spend != null) && !res.c6used && res.yan < 70",
        set: { yan: 70, c6used: true },
        why: "C6「【焰光】低于 70 点时立即回复 70 点，灼焰形态期间可触发 1 次」（终夜这条与重燃那条共用同一个开关）",
      },
      // ⑨ 轴行「前置 / 满足」：终夜手动顶焰光（旧代码：`_pre > 0 ? _pre : Math.max(zf.yan, 40)`）
      {
        on: "manual", when: { skill: "z13" }, set: { yan: "pre > 0 ? pre : max(res.yan, 40)" },
        why: "轴行「前置」填数值 = 直接把焰光顶到该值；勾「满足」= 至少 40 点（旧代码同一句）",
      },
      // ---------- ⑩ 延1【来日道标】（v431 未建模批 1c · 103 号 A16/A17）----------
      //   原文（`_scripts\_appfeng-cache\1507.json` skill[5]「来日道标」）逐字 ——
      //   「攻击目标，造成赞妮150%攻击的衍射伤害并清空其拥有的【烈阳余烬】。**造成伤害前目标每拥有1层
      //     【烈阳余烬】受到该伤害提升10%，此次伤害同时视为【光噪效应】伤害。**队伍中除赞妮以外的角色对
      //     拥有【烈阳余烬】的目标造成的衍射伤害加深20%，持续20秒。」
      //   ★ res.ember = 目标身上的【烈阳余烬】层数（上限 60，由 ② 光噪转化累积）→ 这一击的「受到伤害提升」
      //     就是 `vuln` 加算 0.10×层数（写在 beforeHit：要读**本击命中前**的层数）。
      //   ★ 「同时视为【光噪效应】伤害」= 技能条 `延1.effect:"光噪效应"`（早已在数据里）→ 光噪加深照吃。
      //   ★ 清层写在 after（本击结算完再清，与原文「造成伤害前…并清空」的次序一致）。
      {
        on: "hit", phase: "beforeHit", when: { skill: "延1" }, if: "res.ember > 0",
        add: { vuln: "0.1 * res.ember" },
        why: "延1「造成伤害前目标每拥有1层【烈阳余烬】受到该伤害提升10%」——层数取 ② 累积的 res.ember（上限 60 层）",
      },
      {
        on: "hit", phase: "after", when: { skill: "延1" },
        set: { ember: 0, emberT: -99 },
        why: "延1「…并清空其拥有的【烈阳余烬】」",
      },
      {
        on: "hit", phase: "after", when: { skill: "延1" }, if: "team.count > 1",
        buff: [{
          id: "zan_yy_deep", zone: "elemdeep", elemType: "衍射", value: 0.20, dur: 20,
          forChr: ["{team.except(self)}"], scope: "team", who: "赞妮",
          name: "赞妮延奏·队伍衍射加深20%(20s)",
        }],
        why: "延1「队伍中除赞妮以外的角色对拥有【烈阳余烬】的目标造成的衍射伤害加深20%，持续20秒」——"
          + "`forChr:\"{team.except(self)}\"` = 队伍减去声明者（与心延奏【身作千灯】同一原语）；"
          + "★「对拥有烈阳余烬的目标」按「施放延1时目标身上确实有余烬」近似（本条不再逐击判目标状态，登记报告 §7）",
      },
    ],
    chainRefs: [
      { chain: 1, buff: "zan_dmg", zone: "elem" },
      { chain: 2, buff: "zan_aa", zone: "crit" },
      { chain: 4, buff: "zan_atk", zone: "atk" },
      { chain: 5, buff: "zan_c5_mult", zone: "mult" },
    ],
    note: "C1（集中压制/破袭反击 → 衍射 +50%/14s）→ zan_dmg；C2（暴击 +20% 常驻 + 集中压制/破袭反击倍率 +80%）→ zan_aa / zan_c2_mult；" +
      "C4（变奏后全队攻击 +20%/30s）→ zan_atk；C5（重燃倍率 +120%）→ zan_c5_mult；" +
      "C6 的「重斩四技能 +40%」→ zan_c6（静态条目，触发词仍是 z11——**v378 未改**，见 47 号报告 §7 待拍板）；" +
      "C3 / C6 的焰光加成 → 本声明的 ⑤⑧；6 链免死于**用户要求不做**。" +
      "★ v431 未建模批 1c（103 号 A16/A17/A18/A19/A20）逐条 —" +
      "A16 延1「每层【烈阳余烬】受该伤害 +10% + 清空余烬」→ 本声明 ⑩（vuln 加算 0.10×res.ember）；" +
      "A17 延1「队伍中除赞妮以外的角色对带余烬目标衍射加深 20%/20s」→ 本声明 ⑩ 第三条（`team.except(self)`）；" +
      "A18「C6 重斩四技能 +40%」→ **已核，`zan_c6.onlySkills` 从 v378 起就是 [z11,z12,z13,z15]**（103 号「只锁 z11」是旧值）；" +
      "A19 斩棘状态时长 → **已核，原文 1507.json skill[1].skillInfo「斩棘状态持续时间 14 秒」= 静态条目现值 14，0 改动**；" +
      "A20 破袭反击(e12)「此次伤害同时视为【光噪效应】伤害」→ **`e12.effect:\"光噪效应\"` 已补**（`data\\角色-技能.js`，与 e11/z11/z13 同一写法）。" +
      "仍未建模（原文未给/待拍板）：灼焰形态时长（skillInfo 写 **20 秒**，现实现按 8 秒——8 秒那句原文是「灼焰形态持续8秒后共鸣解放替换为终绝」，不是形态时长，登记报告 §7 待拍板）。",
  },

  // ============================================================
  //  菲比（v378 B6）—— 【祈愿】/【福音】+ 赦罪·告解 + 1/3 链倍率 + 光噪层数
  // ------------------------------------------------------------
  //  原文（_scripts\_appfeng-cache\1506.json）：
  //   共鸣回路「若菲比【祈愿】满时，可消耗所有【祈愿】，选择两个技能中的一个施放：
  //     重击圣祷赦罪(z11)：造成衍射伤害，为命中的目标附加 1 层【光噪效应】，进入更擅长输出的赦罪状态。
  //     共鸣技能显明告解(e11)：造成衍射伤害，为命中的目标附加 1 层【光噪效应】，进入更擅长运用【光噪效应】的告解状态。
  //     ·赦罪状态、告解状态不能同时存在，进入新状态时将取代旧状态。
  //     ·未消耗完所有【福音】时，无法施放重击圣祷赦罪、共鸣技能显明告解。
  //     ·消耗完所有【福音】时，不会退出赦罪或告解状态。」
  //   重击·星辉(z21)「消耗 30 点【福音】…·赦罪状态：施放时所消耗的【福音】减少 15 点，命中的目标拥有【光噪效应】时，
  //     伤害加深 256%。·告解状态：为命中的目标附加 5 层【光噪效应】。」
  //   【祈愿】上限 120 点（每秒获得 5 点）／【福音】上限 60 点（施放圣祷赦罪、显明告解时回复 60 点）
  //   共鸣解放·启明之誓愿(r1)「·赦罪状态：伤害倍率提升 255%。·告解状态：为命中的目标附加 8 层【光噪效应】。」
  //   mingzuo：C1「赦罪状态下…伤害倍率提升效果从 255% 变为 480%。告解状态下…伤害倍率提升 90%，
  //     并且附加【光噪效应】层数提升至目标可附加层数的上限。」C3「赦罪状态下，重击星辉伤害倍率提升 91%。
  //     告解状态下，重击星辉伤害倍率提升 249%。」
  // ------------------------------------------------------------
  //  ★ 本声明**按旧引擎代码逐位迁移**（等价优先），与原文不一致的 4 处已逐条标「★待拍板 Q6-x」，
  //    清单与影响面见 机制交流\47-B6收口报告.md §7（菲比在预设队赞菲光里，改口径会动基线，故本批不改数字）。
  // ============================================================
  "菲比": {
    appfengId: 1506,
    status: "live（v378 B6：祈愿/福音/赦罪·告解/1·3 链倍率/光噪附加；逐位等价见 47 号报告）",
    res: {
      qy: { label: "祈愿", max: 100, init: 100,
        note: "★待拍板 Q6-1：原文【祈愿】上限 120 点、每秒 +5；旧口径 100（轴行 qy 缺省 100 = 「满」）" },
      fy: { label: "福音", max: 100, init: 0,
        note: "★待拍板 Q6-2：原文【福音】上限 60 点、施放 z11/e11 时 +60；旧口径 100，且是 r1 +30" },
      shuzui: { label: "赦罪状态", flag: true, init: false },
      gaojie: { label: "告解状态", flag: true, init: false },
    },
    initFromAxis: { qy: "qy", fy: "fy" },
    rules: [
      // ① 祈愿获取（旧口径：a01~a03 / s1 / s2 各 +10，e01 +20）
      //   ★ v425：这条口径本身就是近似（原文是「随时间每秒 +5」，引擎没有逐秒时钟）→ 归近似项 `fei_qiyuan`。
      //     **保持原样不动**（登记项）：见该近似项 `delta` —— 祈愿只当「进赦罪/告解」的门槛，
      //     而两个状态进入后不退出、`qy` 初值就是满 → 改获取口径对伤害 **0 影响**，不值得加门。
      {
        on: "hit", phase: "after", when: { skills: ["a01", "a02", "a03", "s1", "s2"] }, gain: { qy: 10 },
        why: "共鸣回路【祈愿获取规则】「随时间持续获得，每秒获得 5 点」（引擎没有逐秒跳点 → 旧口径按技能命中给 10/20 点近似；" +
          "「每秒 +5」未建模，★待拍板 Q6-1）；★ v425 登记为近似项 `fei_qiyuan`（登记项，见 98 号 §3.2）",
      },
      {
        on: "hit", phase: "after", when: { skill: "e01" }, gain: { qy: 20 },
        why: "同上（共鸣技能命中给 20 点 = 旧口径）；★ v425 同属近似项 `fei_qiyuan`",
      },
      // ② 福音（旧口径：r1 +30）★待拍板 Q6-2
      {
        on: "hit", phase: "after", when: { skill: "r1" }, gain: { fy: 30 },
        why: "★待拍板 Q6-2：原文「施放重击圣祷赦罪、共鸣技能显明告解时，回复 60 点」——旧口径写成 r1 +30，" +
          "本批为等价迁移**原样保留**（换算见 47 号 §7）",
      },
      // ③ 进入赦罪 / 告解：祈愿满 + 福音已空（原文「未消耗完所有【福音】时，无法施放…」）
      {
        on: "hit", phase: "after", when: { skill: "z11" }, if: "res.qy >= 100 && res.fy <= 0",
        set: { qy: 0, shuzui: true, gaojie: false },
        why: "共鸣回路「若菲比【祈愿】满时，可消耗所有【祈愿】…重击圣祷赦罪…进入赦罪状态」＋" +
          "「未消耗完所有【福音】时，无法施放」＋「赦罪状态、告解状态不能同时存在」",
      },
      {
        on: "hit", phase: "after", when: { skill: "e11" }, if: "res.qy >= 100 && res.fy <= 0",
        set: { qy: 0, gaojie: true, shuzui: false },
        why: "同上（共鸣技能显明告解 → 告解状态）",
      },
      // ④ 重击·星辉消耗福音：赦罪 -15 / 其他 -30（旧口径：状态为空也按 30 扣）
      {
        on: "hit", phase: "after", when: { skill: "z21" }, if: "res.shuzui", take: { fy: "min(15, res.fy)" },
        why: "重击·星辉「消耗 30 点【福音】…·赦罪状态：施放时所消耗的【福音】减少 15 点」",
      },
      {
        on: "hit", phase: "after", when: { skill: "z21" }, if: "!res.shuzui", take: { fy: "min(30, res.fy)" },
        why: "重击·星辉「消耗 30 点【福音】」（告解态 / 无状态都是 30）",
      },
      // ⑤ 共鸣解放启明之誓愿的倍率（旧口径：赦罪 255%（C1→480%）、告解 +90%）
      //    · 数值走 add，账本走 buff（id/name 与旧代码逐字相同）—— 与 赞妮 C3/C6 同一套写法（见 26 号 §4.7）
      {
        on: "hit", phase: "beforeHit", when: { skill: "r1" }, if: "res.shuzui",
        add: { mult: "chain >= 1 ? 4.80 : 2.55" },
        buff: [{ id: "fei_c1_dyn", zone: "mult", value: "chain >= 1 ? 4.80 : 2.55", dur: 0,
          onlySkills: ["r1"], name: "菲比·启明之誓愿状态倍率" }],
        why: "共鸣解放「·赦罪状态：伤害倍率提升 255%」＋ C1「赦罪状态下…从 255% 变为 480%」",
      },
      {
        // ★★★ v456（M2a 链门族回扫）：补上 **`chainMin: 1`** —— 关掉 47 号 B6 收口报告的 **Q6-3**
        //   （原话「建议加 chainMin:1，另批做」，本批就是那个「另批」）。
        //   原文（`_scripts\_appfeng-cache\1506.json` mingzuo[0] = C1【神启之赐】）逐字：
        //     「赦罪状态下共鸣解放启明之誓愿伤害倍率提升效果从255%变为480%。」  ← 前半条：rules[7] 早就用
        //       `chain >= 1 ? 4.80 : 2.55` 挂了门（同一个 C1 的两半，一半有门一半没门 = 漏的强证据）
        //     「告解状态下共鸣解放启明之誓愿伤害倍率提升90%，并且附加【光噪效应】层数提升至目标可附加层数的上限。」
        //       ← 后半条的**另一半**（光噪层数至上限）= rules[12]，它也挂着 `chainMin: 1`
        //   ⇒ 同一句 C1 原文的三个落点里，只有本条（+90% 倍率）在 0 链也照给 = 白拿。
        //   实测（`.jxai\tmp\v456\decomp.mjs`，轴 = 攒满祈愿 → e11 显明告解 → r1 启明之誓愿）：
        //     改前 链0 r1 mult 763.04（= 本体 401.6 ×1.9，白拿 +90%）→ 改后 链0 mult **401.6**（本体），
        //     整轴累计 7,222.594624 → 4,711.281985；链 1 逐位不变（1124.48）；两条预设基线一位不动
        //     （赞菲光轴里 菲比 全程不进告解态 —— 与 M2 盘点 B-39 的取证一致）。
        //   ⚠ 注意：链 1 的 1124.48 = 本体 ×(1+0.9+0.9)，静态条目 `fei_c1_mult`(+0.9, chain=1) 与本条动态
        //     `fei_c1_dyn`(+0.9) 在 1 链**叠加** = 47 号 Q6-4 / Q6-7 的另一件事，本批不碰（登记在报告 §7）。
        on: "hit", phase: "beforeHit", when: { skill: "r1" }, chainMin: 1, if: "res.gaojie",
        add: { mult: "0.90" },
        buff: [{ id: "fei_c1_dyn", zone: "mult", value: "0.90", dur: 0,
          onlySkills: ["r1"], name: "菲比·启明之誓愿状态倍率" }],
        why: "C1「告解状态下共鸣解放启明之誓愿伤害倍率提升 90%」——原话挂在 C1 底下 ⇒ 只在 1 链起给" +
          "（v456 补 `chainMin: 1`，关 47 号 Q6-3；同一句的前半条 rules[7] 与光噪半条 rules[12] 早就挂门）",
      },
      // ⑥ C3：重击星辉倍率（赦罪 +91% / 告解 +249%）
      {
        on: "hit", phase: "beforeHit", when: { skill: "z21" }, chainMin: 3, if: "res.shuzui || res.gaojie",
        add: { mult: "res.shuzui ? 0.91 : 2.49" },
        buff: [{ id: "fei_c3_dyn", zone: "mult", value: "res.shuzui ? 0.91 : 2.49", dur: 0,
          onlySkills: ["z21"], name: "菲比3链·星辉倍率" }],
        why: "C3「赦罪状态下，重击星辉伤害倍率提升 91%。告解状态下，重击星辉伤害倍率提升 249%」——" +
          "★已知口径差：静态 fei_c3_mult 另有一条无条件 +249%，两条会叠加（旧实现就这样，本批为等价保留，见 47 号 §7 Q6-4）",
      },
      // ⑦ 光噪附加：圣祷赦罪 / 显明告解 各 +1 层；告解态的星辉 +5 层
      {
        on: "effects", when: { skills: ["z11", "e11"] }, say: { effect: "光噪效应", stacks: 1 },
        why: "共鸣回路「重击圣祷赦罪…为命中的目标附加 1 层【光噪效应】」／「共鸣技能显明告解…附加 1 层【光噪效应】」",
      },
      {
        on: "effects", when: { skill: "z21" }, if: "res.gaojie", say: { effect: "光噪效应", stacks: 5 },
        why: "重击·星辉「·告解状态：为命中的目标附加 5 层【光噪效应】」",
      },
      // ⑧ C1·告解：启明之誓愿把光噪补到「目标可附加层数的上限」（上限 10 层，原文未给具体数 → 沿用旧口径 10）
      //    · 位置：命中内（beforeHit）= 旧代码「applyEffects 之后、命中之前」那一行；
      //      写成 after 会让账本 stateSnap（TL.record 在 Mech.post 之前）看不到这次附加，C136 会掉。
      {
        on: "hit", phase: "beforeHit", when: { skill: "r1" }, chainMin: 1, if: "res.gaojie",
        target: { name: "光噪效应", add: "10 - target.光噪效应", max: 10, dur: 30 },
        why: "C1「告解状态下…附加【光噪效应】层数提升至目标可附加层数的上限」＋" +
          "共鸣解放「·告解状态：为命中的目标附加 8 层【光噪效应】」（上限 10 层 = EFFECT_MECH 光噪 maxStacks）",
      },
      // ⑨ ★ v398 迁移批 2-1：C6「召唤镜之环时附带一次重击星辉」—— 原引擎内联 `_mkE("z21", null, …)`
      //   · 倍率不覆盖（mult 不写）= 沿用 z21 自己的倍率（与旧内联传 null 逐位一致）
      //   · 独立一次命中：不消耗福音、不改状态（旧内联也只有一次 Engine.Damage.hit）
      {
        on: "hit", phase: "after", chainMin: 6, when: { skill: "e01" },
        append: { skill: "z21", times: 1, tag: "菲比6·额外星辉" },
        why: "mingzuo C6 —— 召唤镜之环时，额外附带一次重击星辉（视为召唤镜之环的一部分，独立一次命中）",
      },
    ],
    chainRefs: [
      { chain: 2, buff: "fei_c2_deep", zone: "effectdeep" },
      { chain: 4, buff: "fei_c4_res", zone: "res" },
      { chain: 5, buff: "fei_elem", zone: "elem" },
      { chain: 6, buff: "fei_c6_atk", zone: "atk" },
    ],
    note: "延1（倾听之心·默祷）→ 静态 fei_res（衍射抗 -10%/30s）+ fei_deep（光噪加深 100%/30s），" +
      "C2 → fei_c2_deep（+120%）；C4 → fei_c4_res；C5 → fei_elem；C6 → fei_c6_atk；声骸 → fei_echo_elem；" +
      "套装 → fei_set_atk（轻云出月 5 件套·延奏后登场角色攻击 +22.5%/15s）。" +
      "★待拍板 Q6-3～Q6-6（47 号报告 §7）：①C1 的 90% 应当 1 链起才给；②延1 的「默祷」两条是**告解态专属**、" +
      "且在菲比进入赦罪时提前结束（静态条目没有状态门）；③C4 的「目标衍射抗 -10%」是**目标减抗**、应全队吃（现条目缺 team）；" +
      "④C6 的「附带一次重击星辉」未建模、延1 的 528.41% 倍率在技能库里是 0。" +
      "另有一条与声明 ⑤ 重复的口子**未改、已登记**：静态 fei_c1_mult（延1 触发、onlySkills r1、+90%）——" +
      "原文 C1 与延1 无关，且与 ⑤ 的动态 90% 叠加（1 链起、施放过延1 之后的 r1 会吃 +180%）；" +
      "本批为等价迁移保留，见 47 号 §7 Q6-7。",
  },

  // ============================================================
  //  漂泊者-湮灭（appfeng 1604）—— B11（v389）· C5 追加一段；★ v406 迁移批 2a-3 补「暗涌状态门」
  //  原文（1604.json mingzuo C5【万物寂听】逐字）：
  //    「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，此次伤害为**第5段普攻**伤害的50%。」
  //  落点：a10 = 暗流·普攻第五段（228.15%），额外一段 = 228.15×50% = 114.075%，伤害类型沿用 a10
  //    （a10 的 type 已按原文改成「普攻」，elem 湮灭）→ `append.skill = null` = 「沿用本次命中的技能条」。
  //  ★★ v406 之前这里**没有状态门**，唯一的额外条件是链 5 —— 当时理由是「a10 本身是暗涌专属技能」。
  //    按 26 号 §4.15 D49 / 77 号 §5 复核，这个理由不成立：轴里可以**手写任何技能 id**（UI 轴表也是），
  //    「不在暗涌却打了 a10」是能构造出来的 → 那一段照样白给。本批补上真正的状态门：
  //      `res.anyong`（暗涌状态）由 **z11 重击·灭音** 写入（原文《永夜开明》共鸣回路「施放灭音后进入暗涌状态」），
  //      C5 规则加 `gate:{res:"anyong",min:1}` → **没进过暗涌就不触发**（C352 的三档断言）。
  //  ★ `initFromAxis`：轴行可以手填「暗涌」列（`{anyong:1}`）把门打开 —— 单技能基准卡靠它，
  //    否则 `case/漂泊者-湮灭/a10` 这张卡（单跑 a10、没有 z11 前置）会 7 链同值、把覆盖丢掉。
  //  ★ 暗涌的**两个窗口类效果**不在这里：C6 暴击+25%（`mch_c6_crit`）与固有【变格】湮灭+20%
  //    （`mch_pass_biange`）都写成 `skill:"z11" + untilLeave` 的 BUFFS 条目（原文未给暗涌结束条件，近似）。
  // ============================================================
  "漂泊者-湮灭": {
    appfengId: 1604,
    status: "live（v389 B11：C5 追加一段；v406 迁移批 2a-3：补暗涌状态门，引擎内联已删）",
    res: {
      anyong: {
        label: "暗涌状态", max: 1, init: 0,
        note: "1 = 已进入【暗涌】。写入点只有一个：施放重击·灭音 z11（原文《永夜开明》「施放灭音后，进入暗涌状态」）。"
          + "原文没给暗涌的结束条件 → 近似为「进过就一直算」，与 C6 暴击 / 固有【变格】的 untilLeave 窗口同一近似口径。"
          + "轴行可用「暗涌」列手填（见 initFromAxis），用来把只跑单个技能的单技能卡的门打开。",
      },
    },
    initFromAxis: { anyong: "anyong" },
    rules: [
      {
        on: "hit", phase: "pre", when: { skill: "z11" },
        set: { anyong: "1" },
        why: "《永夜开明》共鸣回路「灭音……施放灭音后，进入暗涌状态，在该状态下：普攻替换为强化普攻…」"
          + "→ z11（重击·灭音）是暗涌的唯一入口，本条只负责把状态位置 1（不产生任何数字）。",
      },
      {
        on: "hit", phase: "after", chainMin: 5, when: { skills: ["a10"] },
        gate: { res: "anyong", min: 1 },
        append: { skill: null, times: 1, mult: "228.15*0.5", log: { key: "mchC5", fields: { mult: "228.15*0.5" } } },
        why: "mingzuo C5【万物寂听】——「处于【暗涌】状态时第5段普攻可额外造成一次湮灭伤害，此次伤害为第5段普攻伤害的50%。」"
          + "★ 触发技能必须是 **a10**（暗流·普攻第五段 228.15%），不是 a5（常态第五段 188.88%）："
          + "暗涌状态下普攻整体被替换为强化普攻，a5 在暗涌里打不出来（旧引擎内联写错的就是这一点）。",
      },
    ],
    note: "暗涌状态的窗口类效果（C6 暴击 / 固有变格湮灭+20%）走 BUFFS 的 untilLeave 窗口；"
      + "C2（灭音重置共鸣技能CD）/C3（第5段普攻回血）/固有【拢音】（普攻回能）都是 utility，不进伤害。"
      + "★ v406：旧引擎内联（`_mkE(\"a5\", 50, …)`，触发技能与倍率都错）已物理删除，本文件是唯一实现。",
  },

  // ============================================================
  //  v391 B12b —— 追击 / 协同 / 召唤类 **7 条**（56 号 §6-Q2 登记的真缺口，用户拍板「单开一批」）
  // ------------------------------------------------------------
  //  这 7 条本质是**同一件事**：「在某个触发点额外产生 N 次固定倍率的命中」。所以全部用
  //  Mech 的 `append` 原语参数化表达，一处不写角色名的引擎代码就能覆盖：
  //
  //   ① 追加型（施放即追加 → when.skill 命中即 append）
  //        卡卡罗 C6（死告 → 2 段 100% 共鸣解放）
  //        凌阳   C5（共鸣解放 → 1 段 200%）
  //        鉴心   C6（混元气旋期间冲拳 → 1 段 556.67% 重击）
  //   ② 触发型（命中后追加，带窗口/次数上限 → when + if(窗口) + gate(上限) + take(扣次数)）
  //        吟霖   C6（r1 后 30 秒 · 每段普攻 1 次 · 最多 4 次）
  //        秋水   C3（穿【雾气】的普攻/空中攻击 → 2 颗子弹共 50% of 触发那一段）
  //        维里奈 C6（星星花绽放命中 → 1 次协同 = 光合标记伤害）
  //        莫特斐 C5（激昂变奏/怒火赋格命中 → 4 发加强音，每发 −50%）
  //   ③ 跨角色协同（算在声明者头上 → append.by:"owner"）
  //        莫特斐 C1（浮翼狂想期间 · 队伍中登场角色施放共鸣技能 → 2 发加强音）
  //
  //  三个通用参数（引擎侧都不认角色名，见 window.Mech 的 _match / _afterRules）：
  //    when.stype / when.cast  按「伤害类型 / 施放类型」触发
  //    append.by:"owner"       追加命中算声明者头上（用他的白值、乘区、技能条；账本 chr 也是他）
  //    append.tag              账本 hits[].chainHit.tag（诊断面板 🔍 与测试取证用）
  //    env.mainMult            触发那一击的技能倍率（「额外伤害 = 那一段的 N%」用）
  //  ★ 原文出处：`_scripts\_appfeng-cache\{1302,1301,1104,1403,1204,1503,1405}.json`
  //    （mingzuo C1~C6 + 技能 desc + skillInfo 的 Lv10 倍率）。
  // ============================================================
  "吟霖": {
    appfengId: 1302,
    status: "live（v391 B12b：C6 疾霆昭彰）",
    res: {
      c6win: { label: "疾霆昭彰·窗口截止时刻", max: 9999, init: 0, note: "这一格存的是**时刻**（秒），max 只是 schema 契约占位；语义见 rules 里的 set:\"t + 30\"" },
      c6n: { label: "疾霆昭彰·剩余触发次数", max: 4, init: 0, note: "原文「最多触发4次」" },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 6, when: { skill: "r1" },
        set: { c6win: "t + 30", c6n: "4" },
        why: "mingzuo C6「施放共鸣解放破天雷灭击后的30秒内…每段普攻可触发1次，最多触发4次」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, when: { skills: ["a1", "a2", "a3", "a4"] },
        if: "t <= res.c6win", gate: { res: "c6n", min: 1 },
        take: { c6n: "1" },
        append: { skill: "e21", times: 1, mult: 419.59, tag: "吟霖6·疾霆昭彰" },
        log: { key: "ylC6", fields: { left: "res.c6n" } },
        why: "mingzuo C6「吟霖的普攻命中目标时额外触发疾霆昭彰，造成吟霖攻击力419.59%的导电伤害，"
          + "每段普攻可触发1次，最多触发4次，此次伤害为共鸣技能伤害」",
      },
    ],
    note: "① 触发只认**普攻 4 段**（a1~a4）——原文「每段普攻可触发1次」正好对上 4 段；空中攻击（空1）/"
      + "闪避反击（s1）虽然伤害类型也是「普攻」，但不是「普攻段」，按术语约定 §6 不计。"
      + "② 伤害条借 e21（磁殛爆发 = 共鸣技能·导电）：原文「此次伤害为共鸣技能伤害」→ 伤害类型必须是共鸣技能；"
      + "不借 e01/e11（C1 +70%）、e41（C3 +55%）、r1（C5 +100%）——那些 onlySkills 会把这 419.59% 一起放大。"
      + "③ 旧实现是「施放 r1 时一次性追加 4 段（近似）」，公式上没超出上限但吃不到「接下来 4 段普攻」的时间语义；"
      + "本条按原文改成逐段触发 + 30 秒窗 + 最多 4 次，数值差异见 61 号报告 §4。",
  },
  "卡卡罗": {
    appfengId: 1301,
    status: "live（v391 B12b：C6 猎杀影）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", chainMin: 6, when: { skill: "z21" },
        append: { skill: "z21", times: 2, mult: 100, split: true, tag: "卡卡罗6·猎杀影" },
        why: "mingzuo C6「施放重击「死告」时，卡卡罗将会召唤2个猎杀影进行协同攻击，"
          + "每个猎杀影可造成卡卡罗100.00%攻击的导电伤害，此次伤害为共鸣解放伤害」",
      },
    ],
    note: "z21 = 重击「死告」（数据 type 已是「共鸣解放」、castTypes 已是「重击」）→ 追加 2 段直接沿用该技能条，"
      + "原文的三件事（导电 / 100% / 共鸣解放伤害）全部自动对上。C6 只给「施放时」，无时长与次数上限。",
  },
  "凌阳": {
    appfengId: 1104,
    status: "live（v391 B12b：C5 解放追加 200%）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", chainMin: 5, when: { skill: "r1" },
        append: { skill: "r1", times: 1, mult: 200, tag: "凌阳5·解放追加" },
        why: "mingzuo C5「施放共鸣解放奋进·狮子奋迅，俱足万行时，将额外造成凌阳200%攻击的冷凝伤害」",
      },
    ],
    note: "★ 原文**未给**这一段的伤害类型（只写「冷凝伤害」）→ 沿用 r1 自身技能条 = 共鸣解放，属「原文未给、按该技能的"
      + "伤害类型取」的口径，已在 61 号报告标出；冷凝属性与 200% 倍率都是原文逐字。",
  },
  "秋水": {
    appfengId: 1403,
    status: "live（v391 B12b：C3 穿雾 2 颗子弹）",
    res: {
      mist: { label: "【雾气】窗口截止时刻", max: 9999, init: 0, note: "存的是**时刻**（秒）；a4 扩散的雾气 1.5 秒（原文），e01/e11 取分身持续时间 8 秒（原文未给雾气本身时长 → 可调常量）" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skills: ["e01", "e11"] },
        set: { mist: "t + 8" },   // 8 = skillInfo「雾化幻影持续时间」；雾气本身时长原文未给（可调）
        why: "共鸣技能 desc「施放【雾气】和1个【雾化分身】嘲讽周围的目标…」＋skillInfo「雾化幻影持续时间 8」秒",
      },
      {
        on: "hit", phase: "after", chainMin: 3,
        when: { skills: ["a1", "a2", "a3", "a4", "a5", "空1"] },
        if: "t <= res.mist",
        append: { skill: null, times: 2, mult: "0.25*mainMult", split: true, tag: "秋水3·穿雾子弹" },
        why: "mingzuo C3「秋水的普攻或空中攻击穿过【雾气】时，会额外生成2颗子弹，共造成普攻或空中攻击的50%伤害」",
      },
      {
        // ★ 必须排在 append 规则**之后**（after 阶段按数组顺序执行）：
        //   原文「普攻第4段会向前方扩散出【雾气】」= 先扩散、之后的普攻/空中攻击才「穿过」它，
        //   所以 a4 这一击本身不吃自己刚扩散的雾；但若之前已有雾（e01 开的或上一次 a4 的），
        //   它这一击仍然吃得到 —— 把写窗口排在读窗口之后正好表达这个先后。
        on: "hit", phase: "after", when: { skill: "a4" },
        set: { mist: "t + 1.5" },   // 原文「【雾气】持续1.5秒」
        why: "常态攻击 desc「普攻第4段会向前方扩散出【雾气】，【雾气】持续1.5秒」",
      },
    ],
    note: "① 触发点按原文取「普攻 5 段 + 空中攻击」；闪避反击（s1）不算「普攻/空中攻击」。"
      + "② 「共造成…50%」= 2 颗合计 50% → 每颗 25% × 触发那一段的倍率（`0.25*mainMult`），伤害类型沿用触发技能条。"
      + "③ e01/e11 的【雾气】时长原文只给了「雾化幻影持续时间 8 秒」，雾气本身未给 → 规则里写死 8（可调常量，改这一处即可）。"
      + "④ 旧实现「触发后立刻关窗」（mistUntil=0），本条按原文只按时间窗判定（1.5 秒窗内每段普攻都能吃到）。",
  },
  "莫特斐": {
    appfengId: 1204,
    status: "live（v391 B12b：C1 / C5 加强音）",
    res: {
      mtWin: { label: "【浮翼狂想】窗口截止时刻", max: 9999, init: 0,
        note: "存的是**时刻**（秒）；skillInfo 持续时间 10 秒，4 链 +7 秒 = 17 秒" },
      // ★ v431 批 1c（103 号 A13）：基础【浮翼狂想】的「每 0.35 秒可进行 1 次协同攻击」= 一条 ICD
      mtIcd: { label: "基础协同攻击下次可触发时刻", max: 1e9, init: -99,
        note: "原文 skill[3]「每0.35秒可进行1次协同攻击」→ 触发时写 t+0.35" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skill: "r01" },
        set: { mtWin: "t + (chain >= 4 ? 17 : 10)" },
        why: "共鸣解放 skillInfo「持续时间 10」秒；mingzuo C4「共鸣解放浮翼狂想的持续时间延长7秒」",
      },
      {
        on: "hit", phase: "after", chainMin: 1, anyChr: true, when: { stype: "共鸣技能" },
        if: "t <= res.mtWin",
        append: { skill: "r11", times: 2, mult: 31.81, split: true, by: "owner", tag: "莫特斐1·加强音" },
        why: "mingzuo C1「共鸣解放浮翼狂想持续期间，队伍中登场角色施放共鸣技能时，莫特斐会进行协同攻击，"
          + "打出2发共鸣解放加强音，造成热熔伤害」",
      },
      {
        on: "hit", phase: "after", chainMin: 5, when: { skills: ["e01", "e11"] },
        append: { skill: "r11", times: 4, mult: 15.905, split: true, tag: "莫特斐5·加强音×4(减半)" },
        why: "mingzuo C5「共鸣技能激昂变奏和共鸣技能怒火赋格命中目标时，进行协同攻击，打出4发共鸣解放加强音，"
          + "造成热熔伤害，此次共鸣解放加强音伤害降低50%」",
      },
      // ---------- v431 未建模批 1c（103 号 A13）：基础【浮翼狂想】的普攻 1 发 / 重击 2 发 ----------
      //   原文（`_scripts\_appfeng-cache\1204.json` skill[3]「暴烈终曲」的【浮翼狂想】段）逐字 ——
      //   「·队伍中登场角色的**普攻命中目标**时，进行协同攻击，打出1发加强音；
      //     ·队伍中登场角色的**重击命中目标**时，进行协同攻击，打出2发加强音；
      //     ·**每0.35秒可进行1次**协同攻击。」（加强音倍率 = skillInfo Lv10 31.81% = 数据 r11）
      //   ★ 与 C1（2 发 / 共鸣技能施放）刻意分开：本条是**共鸣解放自带的被动**，不要求任何链数。
      //   ★ 计数口径：`when.stype` 取**伤害类型**（普攻 / 重击）而不是施放类型 —— 原文写的是「命中」，
      //     而协同攻击算在莫特斐头上（`by:"owner"`）→ 与 C1 同形，不新增按角色名的分支。
      //   ★ 0.35 秒 ICD 用 res.mtIcd 记账（引擎没有内置 icd 字段，仇远【且从容】的 22 秒也是这么记的）。
      {
        on: "hit", phase: "after", anyChr: true, when: { stype: "普攻" },
        if: "t <= res.mtWin && t >= res.mtIcd",
        append: { skill: "r11", times: 1, mult: 31.81, split: true, by: "owner", tag: "莫特斐·加强音(普攻1发)" },
        set: { mtIcd: "t + 0.35" },
        why: "1204.json skill[3]「队伍中登场角色的普攻命中目标时，进行协同攻击，打出1发加强音」＋「每0.35秒可进行1次协同攻击」",
      },
      {
        on: "hit", phase: "after", anyChr: true, when: { stype: "重击" },
        if: "t <= res.mtWin && t >= res.mtIcd",
        append: { skill: "r11", times: 2, mult: 31.81, split: true, by: "owner", tag: "莫特斐·加强音(重击2发)" },
        set: { mtIcd: "t + 0.35" },
        why: "1204.json skill[3]「队伍中登场角色的重击命中目标时，进行协同攻击，打出2发加强音」＋「每0.35秒可进行1次协同攻击」",
      },
    ],
    note: "① 加强音倍率 = skillInfo「加强音伤害」Lv10 = 31.81%（数据 r11 就是这条，伤害类型共鸣解放 / 热熔）；"
      + "C5 每发 ×50% = 15.905%（原文「伤害降低50%」）。"
      + "② C1 的触发者是「队伍中登场角色」——原文没有排除莫特斐自己，旧内联写了 `!== 莫特斐`（少算），本条按原文放开。"
      + "③ C1 原文没有冷却；基础【浮翼狂想】的「每0.35秒可进行1次协同攻击」是共鸣解放自带被动（不在本批 7 条内，"
      + "仍未建模：普攻 1 发 / 重击 2 发，见 61 号报告 §7 待办）。"
      + "④ 浮翼狂想时长旧实现写 30 秒（无出处）→ 按 skillInfo 10 秒（4 链 17 秒）。"
      + "★ v431 未建模批 1c（103 号 A13）：基础【浮翼狂想】的「普攻命中 1 发 / 重击命中 2 发、每 0.35 秒 1 次」"
      + "已接线（本表后两条规则；ICD 记在 res.mtIcd）—— 103 号 §2.5 把这条记成「0（只有 3 链爆伤 / 4 链时长两条 utility）」，"
      + "实际 C1/C5 自 v391 就在，缺的只是这条**共鸣解放自带被动**。",
  },
  "维里奈": {
    appfengId: 1503,
    status: "live（v391 B12b：C6 协同攻击）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", chainMin: 6, when: { skills: ["z11", "空11", "空12", "空13"] },
        append: { skill: "r2", times: 1, tag: "维里奈6·协同攻击" },
        why: "mingzuo C6「重击星星花绽放及空中攻击星星花绽放的伤害提升20%，命中目标时触发1次协同攻击，"
          + "并为附近队伍中所有角色回复生命值，此次协同攻击伤害和回复生命值等同于共鸣解放光合标记」"
          + "＋skillInfo「协同攻击伤害」Lv10 = 9.95%（= 数据 r2，故 append.mult 留空、直接跟技能条走）",
      },
    ],
    note: "① 「等同于共鸣解放光合标记」= 光合标记的协同攻击那一跳（r2，9.95%），不是 r1 的 198.81% —— "
      + "skillInfo 里「协同攻击伤害 9.95%」与「协同攻击治疗量 428+10.71%攻击」是成对的，原文说的是这一对。"
      + "② 「命中目标时触发1次」按「每次施放（每条轴行）1 次」建模（空13 的三段命中在模拟器里是同一行）→ 已登记口径。"
      + "③ 回血那半条（等同光合标记治疗量）引擎不回进伤害；治疗量通路只有白芷的 heal 字段，维里奈未接 → 登记未做。",
  },
  "鉴心": {
    appfengId: 1405,
    status: "live（v391 B12b：C6 特殊行气反击）",
    res: {
      qx: { label: "混元气旋·运气状态中", flag: true, init: false, note: "z1 进入；冲拳(e21) 中断运气状态时结束" },
      qxUsed: { label: "本次运气状态已用掉强化反击", flag: true, init: false, note: "原文「5秒内可施放1次」" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skill: "z1" },
        set: { qx: true, qxUsed: false },
        why: "共鸣回路 desc「当【气】达到上限时，按住普攻，将会施放混元气旋，进入运气状态」"
          + "「中断运气状态时，施放冲拳攻击目标，造成气动伤害」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, when: { skill: "e21" },
        if: "res.qx && !res.qxUsed",
        set: { qx: false, qxUsed: true },
        append: { skill: "z1", times: 1, mult: 556.67, tag: "鉴心6·特殊行气反击" },
        why: "mingzuo C6「共鸣回路重击·混元气旋期间施展冲拳，获得强化共鸣技能特殊行气反击，5秒内可施放1次。"
          + "特殊行气反击：造成鉴心556.67%攻击的气动伤害，此次伤害为重击伤害」",
      },
    ],
    note: "① 触发条件是原文的「共鸣回路重击·混元气旋**期间**施展冲拳」→ 用 z1（施放混元气旋）开的运气状态位当闸门；"
      + "旧内联只看「施放 e21」不看状态，本批按原文收紧（单行 e21 卡会因此变链不敏感，见 61 号 §5）。"
      + "② 「此次伤害为重击伤害」→ 借 z1（重击·气动）技能条；旧内联借的是 e21（共鸣技能）→ **伤害类型写错了**，本批改正。"
      + "③ 「5秒内可施放1次」= 每次运气状态 1 次（qxUsed）；运气状态的时长取决于【气】的消耗（原文未给秒数，不拍数字）。",
  },

  // ============================================================
  //  ★ v398 迁移批 2-1（64 号 §5 批 2 第一小批 · D2「额外命中/条件乘区」）
  //  这 4 条的共同点：**只有一条引擎内联分支**（都是「某技能命中后追加一次独立命中」），
  //  用现有 `append` 原语就能表达，不涉及跨角色时序、不涉及 tick/repeat/seq、不需要新原语。
  //  等价性证据：`_scripts\migrate-fingerprint.mjs`（删前 --rows 存档 vs 删后逐位比对），
  //  行数与存档路径见 `机制交流\69-迁移批2-1报告.md` §3。
  // ============================================================

  // 折枝（appfeng 1105）—— C6【传移摹写】：神来之笔 / 极意·神来之笔 → 额外一只白鹤
  "折枝": {
    appfengId: 1105,
    status: "live（v398 迁移批 2-1：C6 追加白鹤 357.864%；v432 批 3：C3/挥毫 按真实层数）",
    res: {},
    // ★ v432 未建模批 3（103 号 A66 · 层数族）：C3【应物象形】+ 固有【挥毫】两条「叠 3 层」的攻击加成
    //   原文（`_scripts\_appfeng-cache\1105.json`，逐字）：
    //     mingzuo C3：「折枝施放共鸣技能以形写神、共鸣技能神来之笔或共鸣技能极意·神来之笔时，
    //       攻击提升15%，可叠加3层，持续27秒。」
    //     skill[6]【挥毫】：「施放共鸣技能神来之笔或共鸣技能极意·神来之笔时，攻击提升6%，可叠加3层，持续27秒。」
    //   ★ 改前：`zhe_c3_atk` 0.45（= 15%×3）/ `zhe_huihao_atk` 0.18（= 6%×3），触发即按满层 —— 第一次施放就吃满。
    //   ★ 改后：两块独立 `stack`（两条效果的获取点不同：C3 含「以形写神」，挥毫只认神来之笔/极意），
    //     每层 15% / 6%，7 层上限按各自 3 层、27 秒刷新。
    stack: {
      xing: {
        label: "C3·应物象形层数", max: "chain >= 3 ? 3 : 0", dur: 27, decay: "refresh",
        buff: [{ id: "zhe_c3_atk", zone: "atk", per: 0.15,
          name: "折枝3链·以形写神/神来之笔/极意后 攻击+{15*res.xing}%（{res.xing}层）" }],
        note: "C3：施放 以形写神/神来之笔/极意·神来之笔 → 攻击 +15%/层，3 层，27 秒（触发点沿用旧条目的施放类型口径「共鸣技能」）",
      },
      huihao: {
        label: "固有·挥毫层数", max: 3, dur: 27, decay: "refresh",
        buff: [{ id: "zhe_huihao_atk", zone: "atk", per: 0.06,
          name: "折枝固有·挥毫 攻击+{6*res.huihao}%（{res.huihao}层）" }],
        note: "固有【挥毫】：施放 神来之笔/极意·神来之笔 → 攻击 +6%/层，3 层，27 秒",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 3, when: { cast: ["共鸣技能"] }, gain: { xing: 1 },
        why: "mingzuo C3 ——「折枝施放共鸣技能以形写神、共鸣技能神来之笔或共鸣技能极意·神来之笔时，攻击提升15%，"
          + "可叠加3层，持续27秒」（触发点沿用旧静态条目的 `skill:\"共鸣技能\"` 施放类型口径，未收窄到三个 code）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["e11", "e21"] }, gain: { huihao: 1 },
        why: "skill[6] 固有【挥毫】——「施放共鸣技能神来之笔或共鸣技能极意·神来之笔时，攻击提升6%，可叠加3层，持续27秒」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, when: { skills: ["e11", "e21"] },
        append: { skill: "e11", times: 1, mult: 357.864, tag: "折枝6·白鹤(神来之笔120%)" },
        why: "mingzuo C6 —— 「施放共鸣技能神来之笔或极意·神来之笔时，会额外召唤一只白鹤，"
          + "能造成等同于共鸣技能神来之笔 120% 的伤害，此次伤害为普攻伤害」"
          + "（神来之笔 Lv10 298.22% × 120% = 357.864%；走 e11 技能条 = 普攻伤害）",
      },
    ],
    note: "★ 批 2-1 只迁 C6 这一条。她另外的机制（2 链墨鹤召唤数、C1/C5、延奏冷凝加深）"
      + "早在 v383 B8 就落在 `增益-BUFFS.js` 与 `角色-技能.js` 的 `auto.timesAdd` 上，不在引擎内联里；"
      + "★ v432：C3【应物象形】与固有【挥毫】两条「叠 3 层攻击」改成 `stack` 真层数（每层 15% / 6%，27 秒刷新）。",
  },

  // 夏空（appfeng 1407）—— C6【音律独奏】：进入音律独奏（普攻第 4 段 a4）→ 220% 气动
  "夏空": {
    appfengId: 1407,
    status: "live（v398 迁移批 2-1：C6 音律独奏追加 220%，原引擎内联 `_mkE(\"r01\", 220, …)`）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", chainMin: 6, when: { skill: "a4" },
        append: { skill: "r01", times: 1, mult: 220, tag: "夏空6·音律独奏" },
        why: "mingzuo C6 —— 「夏空或合奏音影在进入音律独奏状态时可以对周围目标造成 220% 的气动伤害，"
          + "该伤害视为共鸣解放伤害」；触发点 = 普攻第 4 段 a4（v375 B5 已按原文改正），"
          + "伤害条沿用 r01（共鸣解放·气动）",
      },
    ],
    note: "★ 批 2-1 只迁 C6。她其余机制（风蚀来源 5 条、延1 风蚀加深、C1 按「施放普攻」触发、C2 窗口、"
      + "C4 音律独奏全队气动）都在静态 BUFFS / 数据字段上（v375 B5 + v376 Q2 的 `untilLeave`）。",
  },

  // 珂莱塔（appfeng 1107）—— C3【暴力美学】：施放延奏致辞后额外一次 1032.18% 冷凝
  "珂莱塔": {
    appfengId: 1107,
    status: "live（v398 迁移批 2-1：C3 追加 1032.18%，原引擎内联 `_mkE(\"延1\", 1032.18, …)`）",
    res: {},
    rules: [
      {
        on: "hit", phase: "after", chainMin: 3, when: { skill: "延1" },
        append: { skill: "延1", times: 1, mult: 1032.18, tag: "珂莱塔3·碎璃镜花" },
        why: "mingzuo C3 —— 「施放延奏技能致辞后，额外造成一次 1032.18% 的冷凝伤害」（碎璃镜花，"
          + "技能库里 延2 = 碎璃镜花 1032.18%；旧内联沿用 延1 条 + 倍率覆盖，本批逐位保留同一写法）",
      },
    ],
    note: "★ 批 2-1 只迁 C3。她其余机制（C1/C2/C4/C5 倍率、固有【揭幕者】【解离】）都是静态 BUFFS 条目。",
  },

  // 丹瑾（appfeng 1602）—— C4：彤华 ≥60 → z11/z12 暴击 +15%（走 机制-修正.js 的 DATA_MODS）
  //   ★ v405 迁移批 2a-2（64 号 §5 批 2d 的 6646）：C2「目标带【朱蚀之刻】→ 丹瑾伤害 +20%」也搬进来了。
  //     它是 `buff` 写的**可撤销**条款（旧内联 `buffMap.set` + 条件不成立时 `buffMap.delete`），
  //     v400 补的通用原语 `buff[].off:true` 正好对上（26 号 §4.9 D26 当时正是因为它不迁的）。
  "丹瑾": {
    appfengId: 1602,
    status: "live（v398：C4 由 DATA_MODS 求值；v405：C2 两条规则 · 写/撤；v432 批 3：C1 朱蚀之刻按真实层数）",
    res: {},
    // ★ v432 未建模批 3（103 号 A55 · 层数族）：C1【丹心本如鉴】
    //   原文（1602.json mingzuo C1，逐字）：「丹瑾攻击携带共鸣技能【朱蚀之刻】的目标时，自身的攻击提升5%，
    //     持续6秒，可叠加6层，每次受到伤害时减少1层。」
    //   ★ 改前：`ch__1_atk_79` 静态 +30%（= 5%×6 满层）**无任何触发条件**（chain 1 起全程生效）——
    //     既按满层、又完全不看「目标是否携带【朱蚀之刻】」，双重偏大。
    //   ★ 改后：一层 = 5%，6 层，6 秒刷新；获取条件 = 目标携带【朱蚀之刻】。
    //     · 「每次受到伤害时减少1层」**不建模**：轴里没有「我方受击」事件（与控制台其它「受击」类条款同口径）。
    //     · 目标标记：【朱蚀之刻】由她的 e11/e12 附加（`数据\角色-技能.js` 里 e11/e12 的 `applyEffect`），
    //       但全库**没有**它的持续时长（原文其它行也没给）→ 按既定口径登记近似项 `dj_zhushi`
    //       （默认开 = 视为目标始终携带；关掉 = 只有 `target['朱蚀之刻'] > 0` 才算）。
    stack: {
      朱蚀: {
        label: "C1·攻击朱蚀之刻目标的层数", max: "chain >= 1 ? 6 : 0", dur: 6, decay: "refresh",
        buff: [{ id: "ch__1_atk_79", zone: "atk", per: 0.05,
          name: "丹瑾1链·朱蚀之刻{res.朱蚀}层 攻击+{5*res.朱蚀}%" }],
        note: "C1：攻击携带【朱蚀之刻】的目标 → 攻击 +5%/层，6 层，6 秒（受击掉层不建模）",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 1, if: "approx('dj_zhushi') || target['朱蚀之刻'] > 0",
        gain: { 朱蚀: 1 },
        why: "mingzuo C1 ——「丹瑾攻击携带共鸣技能【朱蚀之刻】的目标时，自身的攻击提升5%，持续6秒，可叠加6层，"
          + "每次受到伤害时减少1层」（受击掉层＝轴里没有受击事件，不建模；目标标记按近似项 dj_zhushi 默认视为携带）",
      },
      // ★ v405 迁移批 2a-2：C2（原文 1602.json mingzuo C2 逐字）
      //   「丹瑾对**携带【朱蚀之刻】**的目标造成的伤害提升20%。」
      //   朱蚀之刻由她的 e11/e12（朱蚀）命中时附加（`applyEffect:"朱蚀之刻"` → targetState）。
      //   两条规则互补：条件成立 → 写 `dj_c2_dmg`；条件不成立 → `off:true` 撤销它。
      //   与旧内联逐位等价（旧写法就是 if 成立 set / else delete）；`start:0, end:1e4` 是旧写法
      //   「只要成立就全程生效」的原样照抄 —— 不要改成 `dur:30`（那会凭空加一个窗口）。
      //   ★★ `phase:"after"` 不能改成 `"pre"`（v405 实测踩过）：旧内联的位置在 `TL.applyEffects` **之后**，
      //     而 `nowActive`（本次命中的生效 buff 快照）在事件开头就取好了 —— 所以「e12 附加【朱蚀之刻】
      //     的那一击自己不吃 +20%，**下一击**起才吃」是旧实现的真实口径。写成 `pre` 会让「写 buff」
      //     比旧内联早起一个阶段，看起来更「对」，实测在丹瑾轴上每档差 1 行（t=4.0 的 z11 少 20%）。
      {
        on: "hit", phase: "after", chainMin: 2, if: "target['朱蚀之刻'] > 0",
        buff: [
          {
            id: "dj_c2_dmg", zone: "dmg", value: 0.20, forChr: ["丹瑾"], start: 0, end: 10000,
            scope: "self", who: "丹瑾", name: "丹瑾2链·对朱蚀之刻目标伤害+20%",
          },
        ],
        why: "mingzuo C2 —— 「对携带【朱蚀之刻】的目标造成的伤害提升20%」",
      },
      {
        on: "hit", phase: "after", chainMin: 2, if: "target['朱蚀之刻'] <= 0",
        buff: [{ id: "dj_c2_dmg", off: true }],
        why: "C2 的**撤销半边** —— 目标身上没有【朱蚀之刻】（或已被清空）时把加成撤掉，等价旧内联的 `buffMap.delete`",
      },
    ],
    note: "丹瑾的引擎内联两条都已搬净："
      + "① **C4**（「【彤华】积攒 60 点以上时，缭乱/纷落暴击提升 15%」）—— v362 就把声明写进了 "
      + "`data\\机制-修正.js` 的 DATA_MODS（`when:{skills:[z11,z12], resLayers:>=60}, add:{crit:0.15}`），"
      + "但因为没有 DATA_STATES 条目 → `legacyOn` 恒 true → MODS 从来没被执行过。"
      + "v398 把 DATA_STATES.丹瑾 建出来，MODS 开始接管（等价性：69 号 §3.5）。"
      + "② **C2**（「目标带【朱蚀之刻】时，丹瑾造成的伤害提升 20%」）—— v398 时因为「写 buff 后还要能撤销」"
      + "而留在引擎（26 号 §4.9 D26）；v400 补了通用原语 `buff[].off`（= `buffMap.delete`）后，"
      + "v405 迁移批 2a-2 搬成上面两条互补规则，引擎里丹瑾的机制分支 **2 → 0 处**。"
      + "等价证据：`migrate-fingerprint` 丹瑾轴 0/2/4/6 链，两侧对拍 + 删前存档对拍均 0 差异（76 号 §2.3）。"
      + "★ v432：C1 从「静态 +30% 无触发」改成 `stack` 真层数（每层 5%、6 层、6 秒，获取要看【朱蚀之刻】）。",
  },

  // ============================================================
  //  ★ v399 迁移批 2-2（64 号 §5 批 2-2 · D2 纯 append 三处）：丽贝卡 / 仇远 / 相里要
  //  流程与证据见 `机制交流\70-迁移批2-2与躺尸声明排查报告.md` §2/§3；
  //  三条轴在 `_scripts\migrate-fingerprint.mjs`（相里要那条是新建的），删前存档
  //  `.jxai\tmp\b2\<角色>-pre.json`。
  // ============================================================

  // 丽贝卡（appfeng 1308）—— C6【也许……】后半：哒哒哒 / 砰砰砰 期间额外 900% 导电（普攻伤害）
  "丽贝卡": {
    appfengId: 1308,
    status: "live（v399 迁移批 2-2：C6 追加 900%；v432 批 3：固有【该你了！】按真实层数）",
    res: {},
    // ★ v432 未建模批 3（103 号 A65 · 层数族）：固有【该你了！】
    //   原文（1308.json skill[6]，逐字）：「每次获得小孩子才做选择！效果或者施放重击·哒哒哒！·猎手( z31 )和
    //     重击·砰砰砰！·铁胆( z41 )时，攻击提升10%，持续12秒，可叠加2层。」
    //   ★ 改前：`lbk_gy_atk` 静态 +20%（= 10%×2 满层），触发即满层。
    //   ★ 改后：一层 = 10%，2 层，12 秒刷新；获取点 = z31/z41（与旧条目一致）。
    //     「获得【小孩子才做选择！】效果」那一路没有可判的事件来源（她在本项目里是 `cond` 手填旗标
    //     `lbk_xhzx_*` 那套），本批不动它 —— 只按技能触发获取层数。
    stack: {
      该你了: {
        label: "固有·该你了！层数", max: 2, dur: 12, decay: "refresh",
        buff: [{ id: "lbk_gy_atk", zone: "atk", per: 0.10,
          name: "丽贝卡固有·该你了！攻击+{10*res.该你了}%（{res.该你了}层）" }],
        note: "固有【该你了！】：哒哒哒！·猎手 / 砰砰砰！·铁胆 → 攻击 +10%/层，2 层，12 秒",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skills: ["z31", "z41"] }, gain: { 该你了: 1 },
        why: "skill[6] 固有【该你了！】——「每次获得小孩子才做选择！效果或者施放重击·哒哒哒！·猎手和"
          + "重击·砰砰砰！·铁胆时，攻击提升10%，持续12秒，可叠加2层」",
      },
      {
        on: "hit", phase: "after", chainMin: 6, when: { skills: ["z31", "z41"] },
        // append.skill 写 null = 沿用本次命中的技能条（z31 哒哒哒 / z41 砰砰砰 两条都是「普攻伤害·导电」，
        // 与原文「此次伤害为普攻伤害」一致；旧内联传的也是 String(ev.skill)，逐位相同）
        append: { skill: null, times: 1, mult: 900, tag: "丽贝卡6·额外900%" },
        why: "mingzuo C6 —— 「施放重击·哒哒哒！·猎手、重击·砰砰砰！·铁胆期间，额外造成一次 900% 的导电伤害，"
          + "此次伤害为普攻伤害」（z31 = 哒哒哒！·猎手，z41 = 砰砰砰！·铁胆；两条技能条的伤害类型都是普攻、属性导电）",
      },
    ],
    note: "★ 批 2-2 只迁 C6 这一条。她的其余机制都在静态 BUFFS / 数据字段上："
      + "C1（获【小孩子才做选择】时 +3 层街头直觉 / 战术闪避消耗 1 层回 20 耐力）、C2（变奏/解放 → 全队全属性 +20%/30s、"
      + "附加【骇破·偏移】→ 全伤加深 15%/30s）、C3（狂欢时间/大烟花倍率 +60%、变奏回 120 手感火热）、"
      + "C4（属性加成 +60%）、C5（附加偏移 → 自身普攻增伤 20%/8s）、固有【有破绽！】、专武；"
      + "「从所有来源获得的普攻伤害加成 +40%」走 zone:\"skillBoostMult\"（v364 B2）。"
      + "★ v432：固有【该你了！】改成 `stack` 真层数（每层 10%、2 层、12 秒）。",
  },

  // ============================================================
  //  长离（appfeng 1205）—— v429 未建模批 1b「资源累积」
  //  原文依据（`_scripts\_appfeng-cache\1205.json`，逐字）：
  //    skill[2]【焚身以火】：「施放重击时，若长离拥有4层【离火】，将会消耗所有【离火】施放焚身以火…」
  //      ＋【离火】获取规则：「【离火】上限4层。施放心眼·征命中目标时，获得1层【离火】。
  //        施放心眼·冲命中目标时，获得1层【离火】。施放共鸣解放离火照丹心时，获得4层【离火】。」
  //    skill[6]【潜谋】：「施放心眼·征或普攻·心眼·冲时，每拥有1层【离火】，长离的热熔伤害加成提升5%。」
  //    skill[1]【赫羽三相】：「初始拥有2次可使用次数，每12秒可使用次数增加1次，可使用次数上限2次。」
  //  技能 code 对照（`data\角色-技能.js`）：心眼·征 = **a11**（施放类型 普攻 / 伤害类型 共鸣技能）｜
  //    心眼·冲 = **a21**｜离火照丹心 = **r1**（共鸣解放）｜焚身以火 = **z21**（施放类型 重击）｜心眼·劫 = **e1**
  //  ★ 门槛口径（与达妮娅【共形能量】同一套，见 98 号 §1.2）：**引擎不拦施放** —— 轴里排了 z21 就打 z21、
  //    排了 e1 就打 e1（「能不能放」是轴作者的输入）。本表只做**资源记账** + 潜谋的加算。
  //    理由：① 「替换型技能」的施放本来就是排轴内容（同相里要 e11 应刃 / 卜灵 e11 飞雷诀·归一）；
  //          ② 加了 `block` 会让基准卡出现 0 行（卡的意义是守倍率），且长离不在任何预设队 —— 收益为负。
  //  ★ 潜谋 = 「与资源绑定的派生加算」：原文那个 5% 是**跟着【离火】层数走**的（满 4 层 = +20%），
  //    本身没有独立窗口 → 不写 `buff`/`dur`（避免 `dur:999` 那类近似），走 `add` 的命中前快照
  //    （= 「本击开始时的层数」）。同族写法：弗洛洛【恶魔位格】「每点余火 +1.5%」。
  //    ★ 「生效时点/时长原文没给」→ 近似项 `changli_qianmou`（默认开 = 逐击动态；关掉 = 只在征/冲那一击）。
  // ============================================================
  "长离": {
    appfengId: 1205,
    status: "live（v429 未建模批 1b：离火 / 赫羽三相 记账 + 固有【潜谋】动态加算）",
    res: {
      lihuo: { label: "离火", max: 4, init: 0, note: "上限 4 层：心眼·征 a11 +1 / 心眼·冲 a21 +1 / 离火照丹心 r1 +4；焚身以火 z21 消耗全部" },
      hysx: { label: "赫羽三相可用次数", max: 2, init: 2, note: "原文「初始 2 次、每 12 秒 +1、上限 2 次」；心眼·劫 e1 每次 -1" },
      hysxNext: { label: "赫羽三相下次恢复时刻", max: 1e9, init: 12, note: "12 秒一次；靠事件推进（引擎没有独立时钟）" },
    },
    rules: [
      // ---------- ① 离火获取（原文给了每一次的量）----------
      {
        on: "hit", phase: "pre", when: { skills: ["a11", "a21"] }, gain: { lihuo: 1 },
        why: "【离火】获取规则 ——「施放心眼·征命中目标时，获得1层【离火】。」"
          + "「施放心眼·冲命中目标时，获得1层【离火】。」（a11 = 心眼·征 / a21 = 心眼·冲）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "r1" }, gain: { lihuo: 4 },
        why: "【离火】获取规则 ——「施放共鸣解放离火照丹心时，获得4层【离火】」（上限 4 由 res.max 夹）",
      },
      // ---------- ② 焚身以火：消耗所有离火 ----------
      //   ★ 写在命中**之后**：本击读到的仍是消耗前的层数（潜谋按 4 层算 = 原文「拥有 4 层才放得出」那一发）
      {
        on: "hit", phase: "after", when: { skill: "z21" }, clear: ["lihuo"],
        why: "共鸣回路·焚身以火 ——「施放重击时，若长离拥有4层【离火】，将会消耗所有【离火】施放焚身以火」",
      },
      // ---------- ③ 赫羽三相可用次数（初始 2 / 每 12 秒 +1 / 上限 2）----------
      {
        on: "hit", phase: "pre", anyChr: true, if: "res.hysx < 2 && t >= res.hysxNext",
        gain: { hysx: 1 }, set: { hysxNext: "t + 12" },
        why: "赫羽三相 ——「初始拥有2次可使用次数，每12秒可使用次数增加1次，可使用次数上限2次。」"
          + "（★ 没有独立时钟：靠队伍事件把欠账补一次；上限 2 且只有 e1 会扣，不会欠账累积）",
      },
      {
        on: "hit", phase: "after", when: { skill: "e1" }, take: { hysx: "min(1, res.hysx)" },
        why: "赫羽三相 —— 心眼·劫（e1）每次施放消耗 1 次可使用次数",
      },
      // ---------- ④ 固有【潜谋】：每拥有 1 层离火 → 热熔伤害加成 +5%（开关：`changli_qianmou`）----------
      //   开（默认）= 逐击按当前层数读取；关 = 只在「施放心眼·征/冲」那一击按当时层数生效（更保守）。
      {
        on: "hit", add: { elem: "0.05*res.lihuo" }, if: "approx('changli_qianmou')",
        why: "固有【潜谋】——「施放心眼·征或普攻·心眼·冲时，每拥有1层【离火】，长离的热熔伤害加成提升5%。」"
          + "（满 4 层 = +20%；开 = 按当前层数**逐击**动态读取，与弗洛洛【恶魔位格】「每点余火 +1.5%」同族写法）",
      },
      {
        on: "hit", when: { skills: ["a11", "a21"] }, add: { elem: "0.05*res.lihuo" },
        if: "!approx('changli_qianmou')",
        why: "同上（开关**关**时的保守口径）：只在施放心眼·征/冲的那一击按当时层数生效",
      },
    ],
    note: "★ 本批做的三件（原文全部给了数）：① 离火（上限 4 / +1+1+4 / 焚身以火消耗全部）② 赫羽三相次数"
      + "（2 次 / 每 12 秒 +1 / 上限 2）③ 固有【潜谋】（+5%/层）。三条都是**门槛/派生**型："
      + "前两条只影响「能不能放」，引擎按 98 号 §1.2 的口径**不拦施放** → 对 KPI 0 影响；"
      + "真正动数字的只有潜谋（长离自己的热熔增伤区）。"
      + "★ 没做的（原文没给持续时间，按用户口径**不许再问**）：固有【散势】「施放焚身以火/离火照丹心时热熔 +20% "
      + "且忽视 15% 防御」——103 号 A08 判「接不了」，本批不动（与潜谋不同：潜谋的 5% 是跟着层数走的派生值，"
      + "散势的 20% 是一个没有起点也没有终点的独立加成）。"
      + "★ 回退：长离此前没有 DATA_STATES（走的是「无声明 = 旧内联」）；她的引擎内联分支早已为 0（27 号实测），"
      + "所以本表只加状态、不改任何既有结算顺序。",
  },

  // 相里要（appfeng 1305）—— C1【卓异的门生】：万方法则 → 额外 6 个衍构模体（各 8% 倍率、共鸣解放伤害）
  "相里要": {
    appfengId: 1305,
    status: "live（v399 迁移批 2-2：C1 追加 6 段 8%，原引擎内联「6 次 Engine.Damage.hit + overrideIsBase」；"
      + "v429 未建模批 1b：演算效能 / 超算效能 / 幻方 / 洞见 记账）",
    // ★ v429 未建模批 1b「资源累积」（103 号 A10）：三条资源 + 洞见窗口 —— **只记账、不拦施放**
    //   原文（`_scripts\_appfeng-cache\1305.json`，逐字）：
    //     skill[2]「演算效能获取规则」：「上限100点。常态攻击问难命中目标时，回复【演算效能】。
    //       共鸣技能基本推衍命中目标时，回复【演算效能】。」→ **每次多少点没给** → 近似项 `xly_yansuan`（手填）
    //     skill[2]「超算效能获取规则」：「上限5点。洞见状态期间：普攻枢机·勘破第1段命中目标时，回复1点；
    //       第2、3段命中目标时，回复2点；施放共鸣技能一相万殊时，回复2点；空中攻击解裂重构命中目标时，回复3点；
    //       闪避反击知无定形命中目标时，回复2点。」→ **全给了数**，按数接
    //     skill[3]【思维矩阵】：「获得3个幻方，施放共鸣技能万方法则时消耗1个幻方，消耗完所有幻方时结束洞见状态」
    //       ＋ skillInfo「洞见状态持续时间 24 秒」
    //   code 对照：问难 = a1~a5｜基本推衍 = e01｜应刃 = e11（消耗 100 演算效能）｜万方法则 = e21（消耗 5 超算 + 1 幻方）
    //      ｜思维矩阵 = r1（进洞见、给 3 幻方）｜枢机·勘破 1/2/3 段 = r2/r3/r4｜一相万殊 = r5｜知无定形 = r6
    //      ｜解裂重构 = 空11
    //  ★ 为什么**不做门**（`block`）：应刃 / 万方法则都是「替换型技能」，轴上排了就打 —— 与相里要 e11 现状、
    //    达妮娅【共形能量】（98 号 §1.2）同一口径；且演算效能的每次获取量原文没给，用占位值去挡施放 =
    //    凭空改数字。因此本表这三条资源对 KPI **0 影响**，只让轴行诊断能看见值。
    res: {
      yansuan: { label: "演算效能", max: 100, init: 0, note: "上限 100；常态攻击问难 / 基本推衍命中回复（每次量原文未给 → 近似项 xly_yansuan 手填）；应刃 e11 消耗 100" },
      chaosuan: { label: "超算效能", max: 5, init: 0, note: "上限 5；洞见期间 枢机·勘破1段+1 / 2·3段+2 / 一相万殊+2 / 解裂重构+3 / 知无定形+2；万方法则 e21 消耗 5" },
      huanfang: { label: "幻方", max: 3, init: 0, note: "思维矩阵 r1 进洞见给 3 个；万方法则 e21 消耗 1 个；耗尽 → 洞见结束" },
      djUntil: { label: "洞见截止时刻", max: 1e9, init: -1, note: "r1 写 t + 24（原文「洞见状态持续时间 24 秒」）；幻方耗尽或超时即结束" },
    },
    // ★ v432 未建模批 3（顺带 · 层数族同族）：固有【睿知】
    //   原文（1305.json skill[6]【睿知】，逐字）：「施放共鸣技能时，导电伤害加成提升5%，持续8秒，可叠加4层。」
    //   ★ 改前：`xly_ruizhi_elem` 静态 +20%（= 5%×4 满层），第一次施放共鸣技能就吃满。
    //   ★ 改后：一层 = 5%，4 层，8 秒刷新。触发点沿用旧条目的施放类型口径（`skill:"共鸣技能"`）。
    stack: {
      ruizhi: {
        label: "固有·睿知层数", max: 4, dur: 8, decay: "refresh",
        buff: [{ id: "xly_ruizhi_elem", zone: "elem", elemType: "导电", per: 0.05,
          name: "相里要固有·睿知 导电+{5*res.ruizhi}%（{res.ruizhi}层）" }],
        note: "固有【睿知】：施放共鸣技能 → 导电伤害加成 +5%/层，4 层，8 秒",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { cast: ["共鸣技能"] }, gain: { ruizhi: 1 },
        why: "skill[6] 固有【睿知】——「施放共鸣技能时，导电伤害加成提升5%，持续8秒，可叠加4层」",
      },
      {
        on: "hit", phase: "after", chainMin: 1, when: { skill: "e21" },
        // 四个参数必须同时对上才逐位等价（旧内联的写法见 70 号 §3.4）：
        //   ① `mult:"mainMult*0.08"` —— mainMult = **本次命中的技能倍率**（e21 = 638.2 → 51.056），
        //      等价于旧内联的 `Number(skillDef(ev.chr,"e21").mult) * 0.08`；
        //   ② `times:6` + `split:true` —— 6 个衍构模体、每个一条账本行（旧内联是 `for(_i<6)` 里逐段 record）；
        //   ③ `isBase:true` —— 把 51.056 当**基础倍率**，跟着 e21 吃倍率乘区（C6 的 +76% → 89.8586）。
        //      `Engine.Damage.hit` 里这个开关叫 `opts.overrideIsBase`（v385 B8补丁批为相里要 C1 加的）；
        //      v399 把它接到 `append` 上做成通用开关（不认角色名），见 26 号 §4.10 D27。
        //   ④ `log:{key:"xly", idx:true}` —— 每段往账本写 `hits[].xly = {idx:1..6}`
        //      （旧内联写的是 `{idx, mult}`；`mult` 就是命中行自己的 `hits[].mult`，测试读的也是那个）。
        append: { skill: "e21", times: 6, split: true, isBase: true, mult: "mainMult*0.08", tag: "相里要1·衍构模体" },
        log: { key: "xly", idx: true },
        why: "mingzuo C1 —— 「施放共鸣技能万方法则时，额外生成 6 个衍构模体攻击目标，"
          + "伤害倍率为共鸣技能万方法则的 8%，此次伤害为共鸣解放伤害」"
          + "（e21 万方法则 Lv10 = 638.2% → 每段 51.056%；走 e21 条 = 共鸣解放伤害 ✓）",
      },
      // ---------- ① 洞见窗口：思维矩阵 r1 → 24 秒 + 3 个幻方 ----------
      {
        on: "hit", phase: "after", when: { skill: "r1" },
        set: { djUntil: "t + 24", huanfang: 3 },
        why: "共鸣解放【思维矩阵】——「造成导电伤害，并进入【洞见】状态…获得3个幻方」"
          + "＋ skillInfo「洞见状态持续时间 24 秒」",
      },
      // ---------- ② 演算效能获取（常态攻击问难 a1~a5 / 基本推衍 e01；每次量原文未给）----------
      {
        on: "hit", phase: "after", when: { skills: ["a1", "a2", "a3", "a4", "a5", "e01"] },
        if: "approx('xly_yansuan') && approxV('xly_yansuan','gain') > 0",
        gain: { yansuan: "approxV('xly_yansuan','gain')" },
        why: "【演算效能】获取规则 ——「常态攻击问难命中目标时，回复【演算效能】。"
          + "共鸣技能基本推衍命中目标时，回复【演算效能】。」（★ 每次多少点原文没给 → 近似项 `xly_yansuan` 手填）",
      },
      // ---------- ③ 应刃 e11：消耗 100 点演算效能 ----------
      {
        on: "hit", phase: "after", when: { skill: "e11" }, take: { yansuan: "min(100, res.yansuan)" },
        why: "共鸣回路·应刃 ——「施放共鸣技能应刃时，消耗100点【演算效能】」",
      },
      // ---------- ④ 超算效能获取（洞见期间；原文逐条给了量）----------
      {
        on: "hit", phase: "after", when: { skill: "r2" }, if: "t <= res.djUntil",
        gain: { chaosuan: 1 },
        why: "【超算效能】获取规则 ——「普攻枢机·勘破第1段命中目标时，回复1点【超算效能】」",
      },
      {
        on: "hit", phase: "after", when: { skills: ["r3", "r4", "r5", "r6"] }, if: "t <= res.djUntil",
        gain: { chaosuan: 2 },
        why: "【超算效能】获取规则 ——「枢机·勘破第2、3段命中目标时，回复2点」（r3/r4）"
          + "＋「施放共鸣技能一相万殊时，回复2点」（r5）＋「闪避反击知无定形命中目标时，回复2点」（r6）",
      },
      {
        on: "hit", phase: "after", when: { skill: "空11" }, if: "t <= res.djUntil",
        gain: { chaosuan: 3 },
        why: "【超算效能】获取规则 ——「空中攻击解裂重构命中目标时，回复3点【超算效能】」",
      },
      // ---------- ⑤ 万方法则 e21：消耗 5 点超算效能 + 1 个幻方；幻方耗尽 → 洞见结束 ----------
      {
        on: "hit", phase: "after", when: { skill: "e21" },
        take: { chaosuan: "min(5, res.chaosuan)", huanfang: "min(1, res.huanfang)" },
        set: { djUntil: "res.huanfang <= 0 ? -1 : res.djUntil" },
        why: "共鸣回路·万方法则 ——「施放共鸣技能万方法则时，消耗5点【超算效能】」"
          + "＋「施放共鸣技能万方法则时消耗1个幻方，消耗完所有幻方时结束【洞见】状态」"
          + "（★ `take` 先执行、`set` 读到的是扣减后的层数 → 与原文顺序一致）",
      },
    ],
    note: "★ 逐位等价靠这四个参数：mainMult 表达式（51.056）/ times:6 + split（6 段各一行账本）/ isBase（吃 C6 的 +76% → 89.8586）/ log.xly。"
      + "他其余机制都在静态 BUFFS（C2 暴伤、C3 万方法则 +63%/24s、C4 全队共鸣解放 +25%、C6 幻方 +76%）"
      + "与数据字段（延1.chase = 跨角色追击，`延1.mult=0`）上，不在引擎内联里。",
  },

  // ============================================================
  //  ★ v400 迁移批 2-3（64 号 §5 批 2-2b · D2 状态机两块）：安可 / 尤诺
  //  流程与逐位证据见 `机制交流\71-迁移批2-3与校验盲区报告.md` §1/§2；
  //  两条轴在 `_scripts\migrate-fingerprint.mjs`（两人此前都是「有卡无轴」→ 本批新建），
  //  删前存档 `.jxai\tmp\b3\<角色>-pre.json`。
  //  本批同时给引擎补了两个**通用**能力（都不认角色名，见 26 号 §4.11）：
  //    · `buff[].start / end` 可写表达式（窗口要跟资源里记着的窗口同步）；
  //    · `buff[].off:true` = 撤销一条 buff（= 旧内联的 `buffMap.delete`）。
  // ============================================================

  // 安可（appfeng 1203）—— C1【羊咩的童话书】：普攻命中 → 热熔伤害 +3%/层（≤4 层，6 秒）
  //   原文（1203.json mingzuo[0]）：「普攻命中目标时，热熔伤害加成额外提升3%，可叠加4层，持续6秒。」
  //   ★ 三件事必须一起搬才算等价：① 普攻命中叠 1 层（封顶 4）；② 非普攻事件里窗口**保持**
  //     （旧内联每次安可的事件都重写一遍这条 buff，end 一直是「最近一次普攻 + 6」）；
  //     ③ 窗口过期后层数清零、再普攻从 1 层重新起算。
  "安可": {
    appfengId: 1203,
    status: "live（v400 迁移批 2-3：C1 层数驱动的热熔增伤；v432 批 3：C6 迷失羔羊按真实层数）",
    res: {
      stk: { label: "羊咩的童话书·层数", max: 4, init: 0, chainMin: 1, note: "普攻命中 +1 层（上限 4）；1 链才有这个资源" },
      winStart: { label: "层数窗口起点", max: 1e9, init: 0, note: "第一层命中的时刻（这条 buff 的 start 用它，与旧内联 anState.start 同源）" },
      winUntil: { label: "层数窗口结束", max: 1e9, init: 0, note: "最近一次普攻命中 + 6 秒（= 旧内联 anState.until）" },
      xmUntil: { label: "黑咩大暴走截止时刻", max: 1e9, init: -1, note: "共鸣解放 r11（黑咩·暴走之炎）施放 + 10 秒（skillInfo「黑咩大暴走持续时间 10 秒」）" },
    },
    // ★ v432 未建模批 3（103 号 A69 · 层数族）：C6【羊咩，拯救世界！】的【迷失羔羊】
    //   原文（1203.json mingzuo C6，逐字）：「共鸣解放黑咩大暴走期间，每次造成伤害为自身叠加1层【迷失羔羊】，
    //     每层使攻击提升5%，效果持续10秒，最多可以叠加5层。」
    //   ＋ skill[3].skillInfo「黑咩大暴走持续时间 = 10 秒」
    //   ★ 改前：`ch__6_atk_53` 静态 +25%（= 5%×5 满层）**且无任何触发条件**（6 链起从 t=0 全程生效）。
    //   ★ 改后：一层 = 5%，5 层，10 秒刷新；获取 = 「黑咩大暴走期间每次造成伤害」→ 以 r11 开 10 秒窗
    //     （`res.xmUntil`），窗内安可的每次命中 +1 层（伤害类型不限，与原文「每次造成伤害」一致）。
    stack: {
      羔羊: {
        label: "C6·迷失羔羊层数", max: "chain >= 6 ? 5 : 0", dur: 10, decay: "refresh",
        buff: [{ id: "ch__6_atk_53", zone: "atk", per: 0.05,
          name: "安可6链·迷失羔羊{res.羔羊}层 攻击+{5*res.羔羊}%" }],
        note: "C6【迷失羔羊】：黑咩大暴走期间每次造成伤害 +1 层，攻击 +5%/层，5 层，10 秒",
      },
    },
    rules: [
      // ★ v432：黑咩大暴走的 10 秒窗（r11 施放时开）
      {
        on: "hit", phase: "pre", when: { skill: "r11" }, chainMin: 6, set: { xmUntil: "t + 10" },
        why: "共鸣解放·黑咩大暴走 —— skillInfo「黑咩大暴走持续时间 10 秒」；窗内才有【迷失羔羊】的获取与效果",
      },
      {
        on: "hit", phase: "pre", chainMin: 6, if: "t <= res.xmUntil", gain: { 羔羊: 1 },
        why: "mingzuo C6 ——「共鸣解放黑咩大暴走期间，每次造成伤害为自身叠加1层【迷失羔羊】」（含 r11 自己那一击）",
      },
      {
        // ① 过期清零 —— 必须在叠层之前（旧内联的顺序就是「先判过期，再看是不是普攻」）
        on: "hit", phase: "pre", chainMin: 1, if: "t > res.winUntil",
        set: { stk: 0 },
        why: "mingzuo C1「持续 6 秒」—— 窗口过期后层数清零；旧内联 `if (_tA > anState.until) anState.stacks = 0`"
          + "（对安可的任何事件都判，不只看普攻）",
      },
      {
        // ② 普攻命中叠层（顺序：start 先算（读旧层数）→ 层数 → 窗口终点）
        on: "hit", phase: "pre", chainMin: 1, when: { stype: "普攻" },
        set: {
          winStart: "res.stk > 0 ? res.winStart : t",
          stk: "min(4, res.stk + 1)",
          winUntil: "t + 6",
        },
        why: "mingzuo C1 ——「普攻命中目标时，热熔伤害加成额外提升3%，可叠加4层，持续6秒」；"
          + "旧内联 `if (anState.stacks === 0) anState.start = _tA; anState.stacks = Math.min(4, …+1); anState.until = _tA + 6`",
      },
      {
        // ③ 写生效 buff（窗口两端都写成资源里的值 → 非普攻事件重写时 end 仍是「上次普攻 + 6」）
        on: "hit", phase: "pre", chainMin: 1, if: "res.stk > 0",
        buff: [{
          id: "an_c1_elem", name: "安可1链·热熔+{3*res.stk}%(6s)", zone: "elem", value: "0.03*res.stk",
          start: "res.winStart", end: "res.winUntil", forChr: ["安可"], scope: "self", who: "安可",
        }],
        why: "buff 本体（= 旧内联 `buffMap.set(\"an_c1_elem\", {… value: 0.03*stacks, start: anState.start, end: anState.until,"
          + " forChr:[\"安可\"], scope:\"self\" })`）；原文是「热熔伤害加成」，安可本体只有热熔伤害，故 elem 不写 elemType",
      },
      {
        // ④ 层数归零 → 撤掉 buff（= 旧内联的 else buffMap.delete）
        on: "hit", phase: "pre", chainMin: 1, if: "res.stk <= 0",
        buff: [{ id: "an_c1_elem", off: true }],
        why: "旧内联 `else if (buffMap.has(\"an_c1_elem\")) buffMap.delete(\"an_c1_elem\")` —— 撤销这条 buff，"
          + "让 `runSimulation().buffs`（覆盖率/⚙ 面板的数据源）与旧实现逐条相同",
      },
    ],
    note: "★ 只迁 C1 这一段（引擎里她唯一的状态机）。C2「咩咩/热情欢迎式 → 回 10 点共鸣能量」是能量，不进伤害（登记）；"
      + "C3（白咩/黑咩重击倍率 +40%）、C4（暴走之炎 → 全队热熔 +20%/30s）、C5（共鸣技能增伤 +35%）"
      + "在静态 BUFFS 上；★ v432：C6【迷失羔羊】从「静态 +25% 无触发」改成 `stack` 真层数"
      + "（每层 5%、5 层、10 秒，只在黑咩大暴走的 10 秒窗内叠）。",
  },

  // 尤诺（appfeng 1410）—— 【苍白死光的祝颂】+【满月领域】
  //   原文（1410.json skill[2] 共鸣回路·月相流转，逐字）：
  //     ·「苍白死光的祝颂：角色全伤害加深4%，持续10秒，可叠加10层，重复添加时刷新持续时间。」
  //     ·「满月领域：处于领域中的登场角色获得护盾时，可获得一层苍白死光的祝颂，该效果每0.5秒可触发一次。」
  //     ·「重击·至臻的完满：…以自身为中心展开满月领域，该效果25秒最多可触发一次。」
  //   固有【新衍】（skill[7]）：「尤诺施放变奏技能或共鸣解放时，自身可直接获得5层苍白死光的祝颂。」
  //   C2（mingzuo[1]）：「队伍中的角色的苍白死光的祝颂叠加至10层时，其额外获得40%全伤害加深。」
  //   ★ 本项目口径（v231 起，23 号/27 号已登记）：涨层的触发源原文是「获得护盾时」，引擎没有护盾事件流
  //     → 近似成「满月领域内每 0.5 秒 +1 层」。本批**只做等价迁移**，这个近似一字未改。
  //   ★ 为什么规则是 anyChr：旧内联的 tick 块 `if (ynState) {…}` **没有角色判断** —— 队友的事件也会涨层、
  //     也会让 4%/层 的深伤在队友身上生效（C53 就是靠守岸人 e01 打到 10 层）。
  "尤诺": {
    appfengId: 1410,
    status: "live（v400 迁移批 2-3：苍白死光的祝颂 + 满月领域，原引擎内联 ynState + buffMap.set/delete）",
    res: {
      stacks: { label: "苍白死光的祝颂·层数", max: 10, init: 0, note: "上限 10 层（原文），重复添加刷新持续时间" },
      start: { label: "祝颂窗口起点", max: 1e9, init: 0, note: "第一层获得的时刻（buff 的 start 用它）" },
      until: { label: "祝颂窗口结束", max: 1e9, init: 0, note: "最近一次刷新 + 10 秒" },
      domain: { label: "满月领域窗口", max: 1e9, init: 0, note: "重击·至臻的完满（e4）施放 + 25 秒；只有领域内才涨层" },
      lastTick: { label: "上次涨层时刻", max: 1e9, init: 0, note: "按 0.5 秒补齐涨层（= 旧内联 ynState.lastTick）" },
    },
    rules: [
      {
        // ① 变奏技能 → 直接 5 层（固有【新衍】）
        on: "hit", phase: "pre", when: { stype: "变奏" },
        set: { start: "res.stacks > 0 ? res.start : t", stacks: "max(res.stacks, 5)", until: "t + 10", lastTick: "t" },
        why: "固有【新衍】——「尤诺施放变奏技能或共鸣解放时，自身可直接获得5层苍白死光的祝颂」；"
          + "旧内联 `if (stacks === 0) start = t; stacks = Math.max(stacks, 5); until = t + 10; lastTick = t`",
      },
      {
        // ② 共鸣解放 → 同样 5 层（原文写在一起，但引擎的触发判定分两条 type）
        on: "hit", phase: "pre", when: { stype: "共鸣解放" },
        set: { start: "res.stacks > 0 ? res.start : t", stacks: "max(res.stacks, 5)", until: "t + 10", lastTick: "t" },
        why: "同 ①（原文「施放变奏技能或共鸣解放时」；旧内联 `sd.type === \"变奏\" || sd.type === \"共鸣解放\"`）",
      },
      {
        // ③ e4 重击·至臻的完满 → 满月领域 25 秒（同时把 lastTick 推到当下，避免立刻补涨）
        on: "hit", phase: "pre", when: { skill: "e4" },
        set: { domain: "t + 25", lastTick: "t" },
        why: "共鸣回路「重击·至臻的完满…以自身为中心展开满月领域，该效果25秒最多可触发一次」；"
          + "旧内联 `if (String(ev.skill) === \"e4\") { domainUntil = t + 25; lastTick = t; }`",
      },
      {
        // ④ 窗口过期 → 层数清零（旧内联对任何事件都判）
        on: "hit", phase: "pre", anyChr: true, if: "t > res.until",
        set: { stacks: 0 },
        why: "原文「持续10秒…重复添加时刷新持续时间」—— 到点清零；旧内联 `if (_tY > ynState.until) ynState.stacks = 0`",
      },
      {
        // ⑤ 满月领域内按 0.5 秒补齐涨层（近似：原文是「获得护盾时」，见文件头 ★ 口径说明）
        //    ★ v425：这条近似归近似项 `younuo_domain`（默认开 = 旧口径，数字一位不动；
        //      关掉 = 领域内不再按时间涨层，只留固有【新衍】给的 5 层）。
        on: "hit", phase: "pre", anyChr: true,
        if: "approx('younuo_domain') && res.stacks > 0 && t <= res.domain && t - res.lastTick >= 0.5",
        set: {
          stacks: "min(10, res.stacks + floor((t - res.lastTick) / 0.5))",
          lastTick: "res.lastTick + floor((t - res.lastTick) / 0.5) * 0.5",
          until: "t + 10",
        },
        why: "满月领域 ——「处于领域中的登场角色获得护盾时，可获得一层苍白死光的祝颂，该效果每0.5秒可触发一次」"
          + "（本项目近似：领域内每 0.5 秒 +1 层，上限 10；旧内联 `_gY = Math.floor((_tY - lastTick)/0.5)`）",
      },
      {
        // ⑥ 写生效 buff：4%/层（全队登伤）+ 2 链「10 层再 +40%」
        on: "hit", phase: "pre", anyChr: true, if: "res.stacks > 0",
        buff: [
          {
            id: "yn_c1_deep", name: "苍白死光的祝颂×{res.stacks}", zone: "deep", value: "0.04*res.stacks",
            start: "res.start", end: "res.until", team: true, scope: "onfield", who: "尤诺",
          },
          {
            id: "yn_c2_deep", if: "chain >= 2 && res.stacks >= 10",
            name: "尤诺2链·苍白死光10层额外+40%", zone: "deep", value: 0.40,
            start: "res.start", end: "res.until", team: true, scope: "onfield", who: "尤诺",
          },
        ],
        why: "buff 本体（= 旧内联 `buffMap.set(\"yn_c1_deep\", {… value: 0.04*stacks, team:true, scope:\"onfield\"})`"
          + " 与 2 链那条 `if (chain >= 2 && stacks >= 10)` 的 `yn_c2_deep` 0.40）；"
          + "原文「角色全伤害加深4%」→ zone:\"deep\"；mingzuo C2「叠加至10层时，其额外获得40%全伤害加深」",
      },
      {
        // ⑦ 层数归零 → 两条 buff 一起撤（= 旧内联的 else 两个 delete）
        on: "hit", phase: "pre", anyChr: true, if: "res.stacks <= 0",
        buff: [{ id: "yn_c1_deep", off: true }, { id: "yn_c2_deep", off: true }],
        why: "旧内联 `else { if (buffMap.has(\"yn_c1_deep\")) buffMap.delete(…); if (buffMap.has(\"yn_c2_deep\")) buffMap.delete(…); }`",
      },
    ],
    note: "★ 只迁「苍白死光的祝颂 + 满月领域」这一段（引擎里她唯一的状态机，3 处内联：开窗 / e4 / tick+写 buff）。"
      + "C1（月相流转攻击 +40%）→ ch__1_atk_15（cond 条件列）、C3（65% 加深）→ ch__3_deep_16、"
      + "C4（至臻的完满给全队护盾 160% 攻击/30s）→ 技能 shield 字段、C5（共鸣解放增伤 +20%）→ ch__5_skill_17、"
      + "C6（至臻的完满倍率 +1600%）→ yn_c6_mult，都在静态 BUFFS / 数据字段上。"
      + "未建模（登记）：月相流转/弦月/新月的形态切换、灵性 100 点、满月领域 25 秒 ICD —— 与 v231 的口径一致，本批不改。",
  },

  // ============================================================
  //  达妮娅（appfeng 1211）—— v407 迁移批 2b-1：资源机 + 3 条死 MODS 激活
  // ------------------------------------------------------------
  //  原文依据（`_scripts\_appfeng-cache\1211.json`，全部逐字）：
  //    · 共鸣回路【天衣无缝】四节获取规则（黯核 / 虚质粒子 / 共形能量 / 熵变强化）
  //    · 共鸣回路【虚质粒子】一节：「处于幻灭之形且【虚质粒子】大于 0 时，常态攻击命中目标，
  //      使本次技能获得：伤害为共鸣解放伤害、伤害倍率提升 50%」
  //    · 共鸣技能【放逐·幻灭之形】：「第 2 段将消耗所有【黯核】…每消耗 1 枚伤害倍率提升 150%」
  //    · mingzuo C3：「【黯核】数量达到上限时，施放普攻·布景之形第 4 段 / 共鸣技能·拟态泡泡·布景之形
  //      消耗所有【黯核】，使本次技能伤害倍率增加 1200%，本次伤害为共鸣解放伤害」
  //    · mingzuo C6：「处于熵变强化时，攻击提升 60%，热熔伤害加成提升 60%」
  //    · 共鸣解放【帷幕终景】：「施放时获得熵变强化·幻灭之形（攻击提升 30%），持续 12 秒」
  //  ★ 与旧内联的对应（本批搬净的 7 段，行号为迁移前）：
  //    5748 daniaRes 对象 → 本表 res；6001-6005 前置入口 → manual 规则；
  //    6191-6236 熵变/黯核/共形/虚质/C6 动态 → 下表 ①~⑨；6220-6226 C3 fullCore → ⑧+ DATA_MODS；
  //    6822-6836 r21 熵变攻击 → ⑪⑫；6925 r02 消耗黯核 → ⑩。
  //  ★ 留在引擎的 4 段（本批不动，理由见 78 号 §5）：5913 延1 模态延奏（要「下一位登场角色」与
  //    逐角色 buff id）、6421 C2（要「引爆」事件与跨系统写偏谐值满）、6487 C6 引爆（跨系统效应结算）、
  //    4827 蚀域（expandAuto，等 `repeat` 原语 = 64 号批 3b）。它们连带独占的 4 个字段
  //    （简并虚质三层 / 引爆已用）仍由引擎的 `daniaExtra` 保管，不进本表。
  //  ★ 口径（= 旧内联，不按原文改写，见 78 号 §2）：虚质粒子 / 黯核的「本次命中口径」由轴行
  //    「资源」列与「前置/满足」手填进入（vporHit / coresNow）；**按真实累积资源**读会改数字，
  //    列为待拍板（78 号 §7-Q1）。
  //  ★ v426 更新：黯核的「真实资源」这条**已经接通**（⑨/⑫ 一直是「真实资源优先、回落手填」）——
  //    ㉓㉔（伪物弥留）+ ㉖（变奏 +1 枚）补上之后，真实资源与手填口径在正常轴里一致；
  //    虚质粒子因为**原文没给每次消耗量**，仍走近似项 `dania_vpor`（用户 2026-11-19 口径）。
  // ============================================================
  "达妮娅": {
    appfengId: 1211,
    status: "live（v413 迁移批 3e 收官：引擎里已**无达妮娅专属机制** —— 蚀域走 `repeat`、C3 协奏能量走 `write.concerto`）",
    res: {
      cores: { label: "黯核", max: "chain >= 3 ? 5 : 3", init: 0,
        note: "共鸣回路「上限3枚」；C3「上限提升至5枚、获取间隔缩短至6秒」" },
      coresNow: { label: "本次命中黯核口径", max: 5, init: 0,
        note: "= 旧 _hitOpts.daniaCores：优先真实资源，回落到轴行「资源」列（r02 每枚 +150%）" },
      vpor: { label: "虚质粒子", max: 100, init: 0,
        note: "获取侧：变奏/拟态泡泡 +25；熵变强化·布景之形每秒 +1（v426 起 0~2 链也接上了）、C3 提升至每秒 +4；"
          + "固有【伪物弥留】进战补至 20 / C3 补至上限" },
      vporHit: { label: "本次命中虚质粒子口径", max: 100, init: 0,
        note: "= 旧 _hitOpts.daniaVpor：前置/满足（粘性）优先，回落轴行「资源」列" },
      manV: { label: "手填虚质粒子（粘性）", max: 100, init: 0,
        note: "旧代码把「前置/满足」写进共享对象 _hitOpts.daniaVpor 后就一直留着（跨行泄漏）——此处照抄" },
      conformal: { label: "共形能量", max: 100, init: 0,
        note: "放逐·幻灭之形第 2 段 +40；施放帷幕终景·幻灭之形（r31）时满 100 → 消耗全部" },
      entropyUntil: { label: "熵变强化截止时刻", max: 1e6, init: 0,
        note: "★ v423 按原文对调后：r21（布景之形）→ t+12（熵变强化·幻灭之形）；r31（幻灭之形）→ t+30（熵变强化·布景之形）；"
          + "v426 起另有三处入口：变11（轻叩门扉）→ t+12、进战·布景 → t+30、进战·幻灭 → t+12（都取 max，不缩短既有窗口）" },
      lastCore: { label: "黯核计时基准", max: 1e6, init: 0 },
      lastVpor: { label: "虚质粒子计时基准", max: 1e6, init: 0 },
      // ★ v423 近似机制透明化批：**进场默认处于【布景之形】**（用户 2026-11-19 明确口径）
      //   原文依据（appfeng 1211.json skill[6] 固有【伪物弥留】）：「**处于布景之形进入战斗时**，
      //   【黯核】不足 2 枚则回复至 2 枚，【虚质粒子】不足 20 点则回复至 20 点」——
      //   进战那一刻的形态是【布景之形】，所以轴的第 0 秒必须是布景，不是「不分形态」。
      //   形态怎么换（同一份原文 skill[3] 共鸣解放两段）：
      //     · 帷幕终景·**布景之形**（r21）：施放时获得【熵变强化·幻灭之形】12 秒 → **随后切换至幻灭之形**
      //     · 帷幕终景·**幻灭之形**（r31，要【共形能量】满）：施放后获得【熵变强化·布景之形】30 秒
      //       → **随后切换至布景之形**
      //   ⇒ 旧实现 `bu:false / huan:false`（= 两个形态都不成立）与原文不符；本批把 `bu` 初值改成 true。
      //   实测影响见 99 号 §3：当前**没有任何数字依赖初值**（`res.bu` 只被 ⑥ 条 C3 的每秒涨虚质粒子用，
      //   而那条还要求 `t <= entropyUntil`，熵变窗口要等 r21 才开）→ 逐行归因 = 0 行。
      bu: { label: "布景之形（进场默认）", flag: true, init: true },
      huan: { label: "幻灭之形", flag: true, init: false },
      full: { label: "黯核满·本次消耗", flag: true, init: false,
        note: "= 旧 _hitOpts.daniaFullCore：只服务 DATA_MODS 的 C3 条目（+1200% 且视为共鸣解放）" },
      // ★ v410 迁移批 3b：集谐模态延奏的 16 秒窗口（旧内联的 `dyNext` 里那条 until/start）
      jxStart: { label: "延奏窗口·开始（集谐）", max: 1e6, init: 0,
        note: "延1·集谐 写入 t；集谐延奏那条 `da_yy_jx_{forChr}` 的 start 读它" },
      jxUntil: { label: "延奏窗口·截止（集谐）", max: 1e6, init: 0,
        note: "延1·集谐 写入 t + 16；升级与过期清理都按 `t <= / > jxUntil` 判" },
      // ★ v412 迁移批 3d：C2 / C6 引爆所需的 4 个资源（原先是引擎 `daniaExtra` 对象的 4 个字段）
      jian: { label: "简并虚质", max: 10, init: 0,
        note: "C2·聚爆 ——「登场角色附近的敌人触发【聚爆效应】引爆后，达妮娅获得1层简并虚质，持续15秒，上限10层。"
          + "每层简并虚质使达妮娅造成伤害无视目标1%热熔伤害抗性」" },
      jianUntil: { label: "简并虚质截止时刻", max: 1e6, init: 0,
        note: "每次获得时写 t + 15（原文「持续15秒」）；过期后层数保留但不再计入抗性无视（照抄旧实现）" },
      jianHarmUntil: { label: "偏谐值写满·下次可用时刻", max: 1e6, init: -1,
        note: "C2·集谐 ——「积累【偏谐值】效果对同一目标300秒内只能触发1次」" },
      pbBurst: { label: "C6 引爆已用", flag: true, init: false,
        note: "C6 ——「同一目标最多可受到1次该效果；目标受到共鸣解放·帷幕终景·幻灭之形的伤害后重置」" },
    },
    rules: [
      // ---------- ① 黯核：熵变强化期间按间隔累积 ----------
      {
        on: "hit", phase: "pre",
        set: {
          cores: "res.cores + max(0, floor((min(t, res.entropyUntil) - res.lastCore) / (chain >= 3 ? 6 : 12)))",
          lastCore: "res.lastCore + max(0, floor((min(t, res.entropyUntil) - res.lastCore) / (chain >= 3 ? 6 : 12))) * (chain >= 3 ? 6 : 12)",
        },
        why: "共鸣回路【黯核】获取规则 ——「处于熵变强化时，每12秒获得1枚【黯核】」；C3「获取间隔缩短至6秒、上限提升至5枚」",
      },
      // ---------- ②③ 熵变强化窗口与形态（★ v423：按原文逐字改正 —— 两段的**装反了**）----------
      //   ★ v423 近似机制透明化批（用户 2026-11-19 要求「先逐字核 1211.json：布景与幻灭分别是什么、
      //     如何转换（旗帜终景·布景之形施放后进入什么状态）」）—— 逐字核对结果：
      //       appfeng 1211.json skill[3]【帷幕终景】（原文逐字）：
      //         ·「帷幕终景·**布景之形**」：造成热熔伤害。「施放该技能时，获得【熵变强化·**幻灭之形**】，
      //           持续 **12 秒**。随后切换至【**幻灭之形**】。」
      //         ·「帷幕终景·**幻灭之形**」：【共形能量】满时，可消耗所有【共形能量】与【虚质粒子】施放。
      //           造成热熔伤害。「施放该技能后，获得【熵变强化·**布景之形**】，持续 **30 秒**。
      //           随后切换至【**布景之形**】。」
      //       技能行归属（同文件 skillInfo，逐字）：`帷幕终景·布景之形伤害` 397.62% = r21（**布景**）、
      //         `帷幕终景·幻灭之形伤害` 198.81%×4 = 795.24% = r31（**幻灭**，且蚀域挂它 ——
      //         原文「施放共鸣解放·帷幕终景·幻灭之形后，生成蚀域」；⑤ 条的「共形能量满」也在 r31）。
      //       ⇒ 旧实现（v407 迁移起，直接照抄更早的内联）把两段**装反了**：
      //         r21（布景之形）拿的是「30 秒 + 切到布景」，r31（幻灭之形）拿的是「12 秒 + 切到幻灭」。
      //         后果：① 轴第 0 秒处于布景时，放完**第一段**共鸣解放（布景之形）**形态不变**（用户明确要求要变）；
      //               ② 熵变强化窗口挂在错的技能上（布景之形给 30 秒、幻灭之形给 12 秒）；
      //               ③ 与同批的 ⑬⑭（都挂在 r21、都是 **12 秒**的【熵变强化·幻灭之形】buff）自相矛盾。
      //       本批按原文对调两段（会动数字，逐行归因见 99 号 §3）。
      {
        on: "hit", phase: "pre", when: { skill: "r21" },
        set: { entropyUntil: "t + 12", lastCore: "t", lastVpor: "t", bu: false, huan: true },
        why: "共鸣解放【帷幕终景·布景之形】——「施放该技能时，获得熵变强化·幻灭之形，持续12秒。随后切换至幻灭之形」"
          + "（★ v423：旧实现误写成「30 秒 + 切到布景」= 幻灭之形那一段，已按原文对调）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "r31" },
        set: { entropyUntil: "t + 30", lastCore: "t", lastVpor: "t", bu: true, huan: false },
        why: "共鸣解放【帷幕终景·幻灭之形】——「施放该技能后，获得熵变强化·布景之形，持续30秒。随后切换至布景之形」"
          + "（★ v423：旧实现误写成「12 秒 + 切到幻灭」= 布景之形那一段，已按原文对调）",
      },
      // ---------- ④ 共形能量获取（放逐第 2 段 +40）----------
      {
        on: "hit", phase: "pre", when: { skill: "r02" }, gain: { conformal: "40" },
        why: "共鸣回路【共形能量】获取规则 ——「施放共鸣技能·放逐·幻灭之形第2段获得40点【共形能量】」（上限100）",
      },
      // ---------- ⑤ 帷幕终景·幻灭之形：共形满 100 → 消耗全部 ----------
      {
        on: "hit", phase: "pre", when: { skill: "r31" }, if: "res.conformal >= 100", clear: ["conformal"],
        why: "共鸣解放【帷幕终景·幻灭之形】——「【共形能量】满时，可消耗所有【共形能量】…施放该技能」",
      },
      // ---------- ⑥ 布景之形：C3 每秒 +4 虚质粒子（仅 3 链起）----------
      {
        on: "hit", phase: "pre", if: "chain >= 3 && res.bu && t <= res.entropyUntil",
        gain: { vpor: "4 * max(0, t - res.lastVpor)" }, set: { lastVpor: "t" },
        why: "C3 ——「熵变强化·布景之形效果获得强化：每秒获得【虚质粒子】提升至4点」（0/1 链无此被动）",
      },
      // ---------- ⑥b 布景之形：常态攻击造成伤害 → 获得虚质粒子（**每段获得量原文未给**） ----------
      //   ★ v423 近似机制透明化批：原文（appfeng 1211.json skill[2]）「处于布景之形，常态攻击造成伤害时，
      //     获得【虚质粒子】」——**没写获得多少点**。这里的数值来自轴上的「近似项：虚质粒子 · 每次获得」，
      //     没填（= 0）= 保持旧实现（不建模获取侧，一条数字都不动）。
      //     开关关掉（`approx('dania_vpor')` = 0）时连这条获取也不算 —— 用户口径「关掉 = 吃不到」。
      {
        on: "hit", phase: "pre", when: { skills: ["a01", "a02", "a03", "a04"] },
        if: "res.bu && approx('dania_vpor') && approxV('dania_vpor','gain') > 0",
        gain: { vpor: "approxV('dania_vpor','gain')" },
        why: "共鸣回路【虚质粒子】获取规则 ——「处于布景之形，常态攻击造成伤害时，获得【虚质粒子】」"
          + "（每段获得量原文未给 → `DATA_APPROX` 的手填入口；没填 = 0 = 旧实现）",
      },
      // ---------- ⑦ 变奏技能 / 拟态泡泡 +25 虚质粒子 ----------
      {
        on: "hit", phase: "pre", when: { skills: ["变01", "变11", "e01"] }, gain: { vpor: "25" },
        why: "共鸣回路【虚质粒子】获取规则 ——「施放变奏技能久疏问候！/轻叩门扉、共鸣技能拟态泡泡·布景之形获得25点【虚质粒子】」（上限100）",
      },
      // ---------- ⑧a 手填入口 ①：黯核（轴行「资源」列 = 枚数；a04/e01 用它开 C3 的门）----------
      {
        on: "hit", phase: "pre", when: { skills: ["a04", "e01"] }, if: "resCol > 0", set: { cores: "resCol" },
        why: "轴行「资源」列 = 黯核枚数（UI 提示表「达妮娅|a04」；与 r02 同一口径）——67 号 §6-E7 的「黯核轴行入口」",
      },
      // ---------- ⑧b C3：黯核满时 a04/e01 消耗全部（旗标给 DATA_MODS）----------
      { on: "hit", phase: "pre", when: { skills: ["a04", "e01"] }, set: { full: false },
        why: "旧内联的 else 半边（本次不做满核消耗 → 旗标复位）" },
      {
        on: "hit", phase: "pre", when: { skills: ["a04", "e01"] }, if: "chain >= 3 && res.cores >= 5",
        set: { cores: 0, lastCore: "t", full: true },
        why: "C3 ——「【黯核】数量达到上限时，施放普攻·布景之形第4段、共鸣技能·拟态泡泡·布景之形消耗所有【黯核】，"
          + "使本次技能伤害倍率增加1200%，本次伤害为共鸣解放伤害」（倍率与属性改写走 DATA_MODS）",
      },
      // ---------- ⑨ r02：黯核口径（真实资源与轴行「资源」列取大者）+ 命中后消耗全部 ----------
      //   ★ v426：改为 `max(res.cores, resCol)` —— v426 起达妮娅**开局就有 2 枚**（固有【伪物弥留】），
      //     若仍按「真实资源优先、手填只作兜底」，轴行「资源」列填的 3 枚会被起手的 2 枚盖掉
      //     （实测 r02 的「每枚 +150%」会凭空少一枚）。取大者的语义：**手填 = 断言「这时至少有 N 枚」**，
      //     自动账（伪物弥留 / 熵变累积 / 变奏 +1）只负责往上补，不会把用户手填的值往下压。
      {
        on: "hit", phase: "pre", when: { skill: "r02" }, set: { coresNow: "max(res.cores, resCol)" },
        why: "旧内联 _hitOpts.daniaCores = daniaRes.cores；倍率侧 `_dc = daniaCores > 0 ? daniaCores : resLayers`"
          + "（★ v426：改成取大者，见本条注释）",
      },
      {
        on: "hit", phase: "after", when: { skill: "r02" }, clear: ["cores"],
        why: "共鸣技能【放逐·幻灭之形】——「第2段将消耗所有【黯核】」",
      },
      // ---------- ⑪ 手填入口 ②：虚质粒子（前置/满足 = 粘性；资源列 = 本次命中）----------
      {
        on: "manual", when: { skills: ["a11", "a12", "a13", "a14"] }, set: { manV: "pre > 0 ? pre : 1" },
        why: "旧内联「前置/满足」写 _hitOpts.daniaVpor（pre>0 取值、勾「满足」取 1），且**跨行保留**（粘性）",
      },
      {
        on: "manual", when: { skill: "r31" }, set: { conformal: "pre > 0 ? pre : 100" },
        why: "旧内联「前置/满足」入口：r31 行填前置/勾满足 → 共形能量顶满（不填则是 100）",
      },
      {
        on: "manual", when: { skill: "r02" }, set: { cores: "pre > 0 ? pre : max(res.cores, 3)" },
        why: "旧内联「前置/满足」入口：r02 行填前置/勾满足 → 黯核至少 3 枚（「按3枚」，见 UI 提示表 达妮娅|r02）",
      },
      {
        on: "hit", phase: "pre", when: { skills: ["a11", "a12", "a13", "a14"] },
        set: { vporHit: "res.manV > 0 ? res.manV : (resCol > 0 ? resCol : ((approx('dania_vpor') ? (approxV('dania_vpor','cost') > 0 ? (res.vpor >= approxV('dania_vpor','cost') ? approxV('dania_vpor','cost') : 0) : 1) : 0)))" },
        why: "旧内联 `_daniaVpor = opts.daniaVpor || resLayers` —— 手填优先、资源列次之（轴行「资源」列 = 虚质点数）。"
          + "★ v423：两处手填都没有时按**近似项「虚质粒子」**（`DATA_APPROX.items[dania_vpor]`）："
          + "开关开 = 假定吃到（填了「每次消耗」就改成按池子 `res.vpor` 真实判定），开关关 = 吃不到（= 0）",
      },
      // ---------- ⑪e 幻灭之形：常态攻击消耗虚质粒子（**每次消耗量原文未给**） ----------
      //   ★ v423：只有在「近似项开着 + 填了『每次消耗』 + 没有走手填入口」时才真的扣池子，
      //     这样既复现了原文的「消耗」，又不会改动既有手填轴（前置/满足 / 资源列）的旧口径。
      {
        on: "hit", phase: "pre", when: { skills: ["a11", "a12", "a13", "a14"] },
        if: "res.manV <= 0 && resCol <= 0 && approx('dania_vpor') && approxV('dania_vpor','cost') > 0 && res.vpor >= approxV('dania_vpor','cost')",
        set: { vpor: "max(0, res.vpor - approxV('dania_vpor','cost'))" },
        why: "共鸣回路【虚质粒子】——「处于幻灭之形且【虚质粒子】大于0时，常态攻击命中目标，**消耗【虚质粒子】**」"
          + "（每次消耗多少点原文未给 → 手填入口；没填就不扣池子，等同旧实现）",
      },
      // ---------- ⑫ r02：黯核 → 倍率 +150%/枚（走 beforeHit：要读**本次命中**的资源列）----------
      //   ★ 为什么不写在 DATA_MODS：MODS 的 `add` 表达式读的是**命中前快照**（token.snap），
      //     而「轴行资源列 = 黯核枚数」是本次才写进去的口径 → 快照里恒为 0（实测差异 1 行/档）。
      //     `beforeHit` 用**实时资源** + `resCol`（= 轴行「资源」列）→ 与旧内联 `_dc` 逐位相同。
      {
        on: "hit", phase: "beforeHit", when: { skill: "r02" },
        add: { mult: "1.5*min(3, max(res.cores, resCol))" },
        why: "共鸣技能【放逐·幻灭之形】第2段 ——「将消耗所有【黯核】…本次攻击每消耗1枚【黯核】，伤害倍率提升150%」"
          + "（上限 3 枚）；旧内联 `_dc = daniaCores > 0 ? daniaCores : resLayers`"
          + "（★ v426：与 ⑨ 同步改成「真实资源与资源列取大者」）",
      },
      // ---------- ⑬ r21：熵变强化·幻灭之形（攻击 +30%，6 链 +90%）12 秒 ----------
      {
        on: "hit", phase: "pre", when: { skill: "r21" },
        buff: [{
          id: "dania_entropy_atk", zone: "atk", value: "chain >= 6 ? 0.90 : 0.30",
          name: "达妮娅·熵变强化·幻灭之形 攻击+{chain >= 6 ? 90 : 30}%(12s)",
          start: "t", end: "t + 12", forChr: ["达妮娅"], scope: "self",
        }],
        why: "共鸣解放【帷幕终景·布景之形】——「施放该技能时，获得熵变强化·幻灭之形，持续12秒」；该状态「攻击提升30%」",
      },
      // ---------- ⑭ C6：熵变强化期间热熔 +60%（12 秒窗口，r21 触发；旧内联是 buffMap 条目）----------
      {
        on: "hit", phase: "pre", when: { skill: "r21" }, chainMin: 6,
        buff: [{
          id: "dania_c6_elem", zone: "elem", elemType: "热熔", value: 0.60,
          name: "达妮娅6链·熵变强化热熔+60%(12s)", start: "t", end: "t + 12", forChr: ["达妮娅"], scope: "self",
        }],
        why: "旧内联 r21 段落的 `buffMap.set(\"dania_c6_elem\", …12s)`（C6 的熵变强化热熔 +60%）",
      },
      // ---------- ⑮ C6：熵变强化期间「每一击」攻击 +60% / 热熔 +60%（本击生效，不落窗口）----------
      //   ★ v411 迁移批 3c：旧内联是引擎里那两行 `nowActive.push({id:"da_c6_atk_dyn"…})` /
      //     `da_c6_elem_dyn`（`if (_d6ch >= 6 && _d6t <= entropyUntil)`）—— 它**只作用于本击**：
      //     既不进 buffMap、也不留窗口。声明侧的等价写法 = 每击把同一个 id **重写**进 buffMap，
      //     窗口写成 `[t, t]`（= 本击），再标 `thisHit:true` 让引擎把它补进**本击**生效表
      //     （`nowActive` 在 Mech.pre 之前就快照好了，不补就只从下一击起生效）。
      //   ★ 与 ⑬⑭ 的区别（别合并）：⑬⑭ 是 r21 那一下开的 **12 秒窗口** buff；本条是「熵变强化
      //     **期间**（r21 → +30 秒 / r31 → +12 秒）的**每一击**」—— 原文 C6「处于熵变强化时，攻击提升60%，
      //     热熔伤害加成提升60%」。两者在 r21 后的前 12 秒**同时成立**（旧内联就如此，本批照抄不改）。
      //   ★ 规则位置必须在 ② 之后（`entropyUntil` 由 ②③ 先写，本条再读），与旧内联「阶段 2 之后」一致。
      {
        on: "hit", phase: "pre", chainMin: 6, if: "t <= res.entropyUntil",
        buff: [
          {
            id: "da_c6_atk_dyn", zone: "atk", value: 0.60,
            name: "达妮娅6链·熵变攻击+60%", start: "t", end: "t", thisHit: true,
            forChr: ["达妮娅"], scope: "self",
          },
          {
            id: "da_c6_elem_dyn", zone: "elem", elemType: "热熔", value: 0.60,
            name: "达妮娅6链·熵变热熔+60%", start: "t", end: "t", thisHit: true,
            forChr: ["达妮娅"], scope: "self",
          },
        ],
        why: "mingzuo C6 ——「处于熵变强化时，攻击提升60%，热熔伤害加成提升60%」（**每一击**都算，不写窗口）",
      },
      // ==========================================================
      //  ★ v410 迁移批 3b（26 号 §4.20 D69/D70）：延1【未竟的谎言】的模态延奏 ——
      //    旧内联是引擎里 `if (dyMode) {…}` 那两段（阶段 2 写 buffMap / 事件里翻 up 标记），
      //    它要两件事：① 「下一位登场角色」= 轴里下一行（`forNext` 早就可写）；
      //    ② **按受益者各建一条独立 id 的 buff**（旧代码 `da_yy_jx_` + 角色名）→ 本批新增 `buff[].id` 模板。
      //    原文（`_scripts\_appfeng-cache\1211.json` 延奏 + mingzuo）：
      //      聚爆：「使队伍中的角色对目标造成的【聚爆效应】伤害加深60%，持续30秒」
      //      集谐：「使下一位登场角色造成的伤害加深15%，持续16秒；该角色附加【集谐·偏移】后，加深提升至40%」
      //    ★ 「升级」在声明侧怎么写：**同 id 重写**（值 15→40、窗口不变），不新增 Map 资源 ——
      //      受「每成员状态」约束的那点状态（谁已经升过级）就存在 buff 表自己身上（C363 守着）。
      // ==========================================================
      {
        on: "hit", phase: "pre", when: { skill: "延1" }, if: "mode === '聚爆'",
        buff: [
          // 旧内联的 `for (k of buffMap.keys()) if (k.startsWith("da_yy_jx_")) delete`（切模态/重放清场）
          { id: "da_yy_jx_{forChr}", off: true, forChr: ["{team.all}"] },
          // ★ `thisHit:true`：旧代码在**阶段 2**（nowActive 快照之前）写这条，所以延奏那一击的账本就带着它
          //   （`daniaExtra` 里的 C6「每击」buff 还欠同一个原语，本批只补了声明侧这一半）
          { id: "da_yy_pb", zone: "effectdeep", effect: "聚爆效应", value: 0.60, start: "t", end: "t + 30",
            scope: "team", who: "达妮娅", name: "达妮娅延奏·聚爆效应伤害加深60%(30s)", thisHit: true },
        ],
        why: "延奏【未竟的谎言】·聚爆模态 ——「使队伍中的角色对目标造成的【聚爆效应】伤害加深60%，持续30秒」",
      },
      {
        on: "hit", phase: "pre", when: { skill: "延1" }, if: "mode === '集谐'",
        set: { jxStart: "t", jxUntil: "t + 16" },
        buff: [
          { id: "da_yy_pb", off: true },
          { id: "da_yy_jx_{forChr}", off: true, forChr: ["{team.all}"] },
        ],
        why: "延奏·集谐模态的两个前置：另一模态的那条 buff 要撤掉；本模态的窗口重开（旧内联 `dyNext.clear()`）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "延1" }, if: "mode === '集谐'",
        buff: [{ id: "da_yy_jx_{forChr}", zone: "deep", value: 0.15, start: "res.jxStart", end: "res.jxUntil",
          forNext: true, scope: "team", who: "达妮娅", name: "达妮娅延奏·下一位全伤加深15%(16s)" }],
        why: "延奏·集谐模态 ——「使**下一位登场角色**造成的伤害加深15%，持续16秒」（`forNext` = 轴里下一行）",
      },
      {
        on: "hit", phase: "pre", anyChr: true, when: { applied: ["集谐·偏移"] },
        if: "mode === '集谐' && res.jxUntil > 0 && t <= res.jxUntil && hasBuff('da_yy_jx_' + evChr)",
        buff: [{ id: "da_yy_jx_{forChr}", zone: "deep", value: 0.40, start: "res.jxStart", end: "res.jxUntil",
          forChr: ["{evChr}"], scope: "team", who: "达妮娅", name: "达妮娅延奏·下一位全伤加深40%(16s)" }],
        why: "同一句原文的后半 ——「该角色附加【集谐·偏移】后，伤害加深提升至40%」。"
          + "★ `hasBuff('da_yy_jx_' + evChr)` = 「这次附加偏移的人是不是我发出去的那位」"
          + "（旧内联是 `dyNext.get(ev.chr)`，身份只认轴里记着的那一个）；`when.applied` 只认 `applyOffset`"
          + "（旧代码的收集口径，琳奈那种按模态自动附加的不算）",
      },
      {
        on: "hit", phase: "pre", anyChr: true, if: "mode === '集谐' && res.jxUntil > 0 && t > res.jxUntil",
        buff: [{ id: "da_yy_jx_{forChr}", off: true, forChr: ["{team.all}"] }],
        why: "旧内联每事件都跑一遍过期清理（`if (_tD > _st.until) { dyNext.delete; buffMap.delete }`）",
      },
      // ==========================================================
      //  ★ v412 迁移批 3d（26 号 §4.21 D78）：C2【坠入此世一片潮水】+ C6 的「聚爆引爆」——
      //    原文（`_scripts\_appfeng-cache\1211.json` mingzuo[1] C2 / mingzuo[5] C6，逐字）：
      //      C2·聚爆：「处于共鸣模态·聚爆，队伍中的角色施加【聚爆效应】后，该角色热熔伤害加成提升50%，持续15秒。
      //                 登场角色附近的敌人触发【聚爆效应】**引爆**后，达妮娅获得1层简并虚质，持续15秒，上限10层。
      //                 每层简并虚质使达妮娅造成伤害无视目标1%热熔伤害抗性。」
      //      C2·集谐：「处于共鸣模态·集谐，共鸣回路效果提升：队伍中的角色施加【集谐·偏移】后，该角色谐度破坏增幅提升20点，
      //                 持续15秒，目标将积累**偏谐值上限100%**的【偏谐值】，积累【偏谐值】效果对同一目标300秒内只能触发1次。」
      //      C2 末句：「共鸣技能放逐·幻灭之形伤害倍率提升40%」（早已由静态条目 da_c2_r01 承担）
      //      C6·聚爆：「处于共鸣模态·聚爆时，蚀域对目标造成伤害后，根据【聚爆效应】**层数上限引爆**【聚爆效应】，
      //                 本次引爆对【聚爆效应】主目标的伤害倍率提升200%，且**不移除**【聚爆效应】层数。
      //                 同一目标最多可受到1次该效果，目标受到共鸣解放·帷幕终景·幻灭之形的伤害后重置该次数…」
      //    ★ 六条规则全部挂在 `phase:"afterEffects"`（= 效应结算之后、命中计算之前，与旧内联同一位置）：
      //      「引爆」是效应结算的产物、简并虚质要「引爆当刻 +1 层且**本击**就吃」——
      //      只有这一档能同时办到（pre 在结算前、post 在命中后）。26 号 D78。
      //    ★ 顺序：③（引爆 → +1 层）必须在 ④（本击的简并虚质 buff）**之前**，否则那一击读到的是旧层数。
      // ==========================================================
      // ---------- ① C2·聚爆：施加【聚爆效应】后，施加者热熔 +50%/15s ----------
      {
        on: "hit", phase: "pre", anyChr: true, chainMin: 2, if: "mode === '聚爆'",
        when: { effAny: ["聚爆效应"] },
        buff: [{ id: "da_c2_elem_{evChr}", zone: "elem", elemType: "热熔", value: 0.50,
          forChr: ["{evChr}"], dur: 15, scope: "team", who: "达妮娅", name: "达妮娅2链·聚爆后热熔+50%(15s)" }],
        why: "C2·聚爆前半 ——「队伍中的角色施加【聚爆效应】后，该角色热熔伤害加成提升50%，持续15秒」"
          + "（`when.effAny` = 与旧内联 `_apD2` 同一份「技能声明附加了什么」清单；缺省不含按模态自动附加的偏移）",
      },
      // ---------- ② C2·聚爆：**引爆**后达妮娅获得 1 层简并虚质（上限 10 / 15 秒）----------
      {
        on: "hit", phase: "afterEffects", anyChr: true, chainMin: 2, if: "mode === '聚爆'",
        when: { burst: ["聚爆效应"] },
        gain: { jian: "1" }, set: { jianUntil: "t + 15" },
        why: "C2·聚爆后半 ——「登场角色附近的**敌人触发**【聚爆效应】引爆后，达妮娅获得1层简并虚质，持续15秒，上限10层」"
          + "（`when.burst` = 本次效应结算里发生过该效应的引爆 = 26 号 D78 的「引爆事件」原语）",
      },
      // ---------- ③ C2·聚爆：简并虚质 → 本击无视 1% 热熔抗/层（窗口内每击现算）----------
      {
        on: "hit", phase: "afterEffects", anyChr: true,
        if: "res.jian > 0 && t <= res.jianUntil",
        buff: [{ id: "da_c2_jian_res", zone: "res", value: "-0.01 * res.jian", elemType: "热熔",
          forChr: ["达妮娅"], start: "t", end: "t", thisHit: true, name: "达妮娅2链·简并虚质×{res.jian}" }],
        why: "C2 ——「每层简并虚质使达妮娅造成伤害无视目标1%热熔伤害抗性」"
          + "（`start/end` 都写 t = 窗口只有本击；`thisHit:true` 让引擎把它补进**本击**生效表，"
          + "与旧内联 `nowActive.push` 逐位等价）+ 窗口 `t <= jianUntil` 照抄旧实现（过期后层数保留但不计）",
      },
      // ---------- ④ C2·集谐：施加【集谐·偏移】后，施加者谐度破坏增幅 +20（**15 秒窗口**）----------
      {
        on: "hit", phase: "afterEffects", anyChr: true, chainMin: 2, if: "mode === '集谐'",
        when: { applied: ["集谐·偏移"], appliedAuto: true },
        buff: [{ id: "da_c2_harm_{evChr}", zone: "harm", value: 20, forChr: ["{evChr}"],
          start: "t", end: "t + 15", thisHit: true, name: "达妮娅2链·集谐偏移后谐度+20(15s)" }],
        why: "C2·集谐前半 ——「队伍中的角色施加【集谐·偏移】后，该角色谐度破坏增幅提升20点，**持续15秒**」"
          + "★ v426（97 号 B 组第 6 条）：旧实现只算**本击**（`start=end=t` + `thisHit`），原文写的是 15 秒 →"
          + "本批落成 15 秒窗口（`end:\"t + 15\"`），`thisHit` 保留（「持续15秒」包含施加当刻）。"
          + "数字不变的原因：达妮娅本人 `CHARS.effects` 含「集谐·偏移」→ 她每次命中都会重新写这条 buff，"
          + "窗口被不断刷新 ≈ 常驻（只有停手 >15 秒才看得出来）。"
          + "★ `appliedAuto:true` 必须带上：达妮娅的 a03/a04/a13/a14/空13/空14/r11/r21/r31/变01/变11 是"
          + "`offsetModeIn:\"集谐\"` **按模态自动**附加偏移（旧内联 `_isJxOff` 最后两个或项），"
          + "而 v410 的 `when.applied` 刻意不认这种（爱弥斯那边多认会凭空点亮）→ 两种口径并存，开关控制。",
      },
      // ---------- ⑤ C2·集谐：目标积累「偏谐值上限 100%」（同一目标 300 秒 1 次）----------
      {
        on: "hit", phase: "afterEffects", anyChr: true, chainMin: 2,
        if: "mode === '集谐' && t >= res.jianHarmUntil",
        when: { applied: ["集谐·偏移"], appliedAuto: true },
        set: { jianHarmUntil: "t + 300" },
        write: { harmGauge: "max" },
        why: "C2·集谐后半 ——「目标将积累偏谐值上限100%的【偏谐值】，积累【偏谐值】效果对同一目标300秒内只能触发1次」"
          + "（跨系统写：`write.harmGauge:\"max\"` = 把引擎的偏谐值槽写满、300 秒冷却用 `jianHarmUntil` 记）",
      },
      // ---------- ⑥ C6·聚爆：蚀域造成伤害后，按【聚爆效应】**层数上限**主动引爆一次（+200%、不移除层数）----------
      {
        on: "hit", phase: "afterEffects", chainMin: 6, when: { skill: "r11" },
        if: "mode === '聚爆' && !res.pbBurst",
        burst: { effect: "聚爆效应", layers: "cap", remove: false, multAdd: 2.0 },
        set: { pbBurst: true },
        why: "C6·聚爆 ——「处于共鸣模态·聚爆时，蚀域对目标造成伤害后，根据【聚爆效应】层数上限引爆【聚爆效应】，"
          + "本次引爆对【聚爆效应】主目标的伤害倍率提升200%，且不移除【聚爆效应】层数」"
          + "（`burst.layers:\"cap\"` = 原文「根据层数上限引爆」；`remove:false` = 「不移除层数」；"
          + "`multAdd:2.0` = 「伤害倍率提升200%」；`set.pbBurst` = 原文「同一目标最多可受到1次该效果」）",
      },
      // ---------- ⑦ C6：r31（帷幕终景·幻灭之形）命中后重置「引爆已用」----------
      {
        on: "hit", phase: "after", when: { skill: "r31" }, clear: ["pbBurst"],
        why: "C6 ——「目标受到共鸣解放·帷幕终景·幻灭之形的伤害后，重置该次数」"
          + "（原文后半「重置效果对同一目标2秒内只能触发1次」未建模：单目标轴里重置只发生在 r31 命中那一行，"
          + "旧内联同样未建模，登记在 84 号 §5）",
      },
      // ---------- ⑧ C3：r31 施放时额外回复 30 点协奏能量（跨系统写：write.concerto）----------
      //   ★ v413 迁移批 3e（26 号 §4.23 D83）：旧内联是引擎事件循环里那 4 行
      //     `if (daniaInTeam && chrCN(ev.chr)==="达妮娅" && ev.skill==="r31" && chain>=3) energyState.set(ev.chr, … + 30)`，
      //     现由本表的 `write:{concerto:30}` 承担（引擎 `Mech.pre` 的跨系统写通路 + `hooks.addEnergy`）。
      //   原文（`_scripts\_appfeng-cache\1211.json` mingzuo C3【雾夜与风中奔驰着赤杨】逐字）：
      //     「【熵变强化·幻灭之形】效果获得强化：施放共鸣解放帷幕终景·幻灭之形时，额外回复30点协奏能量。」
      //   ★ 协奏能量**不进伤害 KPI**（引擎只把它累计到 `runSimulation().energy`，当前没有任何机制读它）；
      //     同奏系统在 `duet` 对象里、与 energyState 无关 —— 逐位等价（指纹 + 探针 energy 全同）即为「影响面没变」。
      {
        on: "hit", phase: "pre", when: { skill: "r31" }, chainMin: 3,
        write: { concerto: 30 },
        why: "C3 ——「【熵变强化·幻灭之形】效果获得强化：施放共鸣解放·帷幕终景·幻灭之形时，额外回复30点协奏能量」"
          + "（跨系统写 `write.concerto` = 给**本次事件的施放者**加协奏能量，与角色名无关）",
      },
      // ==========================================================
      //  ★ v426 达妮娅 B 组（97 号 B1~B5 的剩余 + 3 条同源缺口）：把原文里**已经给了数值**、
      //    但数据里一直没接的六件事一次接上。原文逐字（`_scripts\_appfeng-cache\1211.json`）：
      //      skill[4] 变奏【轻叩门扉】：「施放该技能时，获得【熵变强化·幻灭之形】，持续12秒。」
      //      skill[6] 固有【伪物弥留】：「处于布景之形进入战斗时，【黯核】不足2枚则回复至2枚，
      //        【虚质粒子】不足20点则回复至20点。该效果每12秒可触发1次。」
      //      skill[7] 固有【蚀刻繁彩】：「处于【熵变强化】时，根据【共鸣模态】获得以下效果：
      //        ·聚爆 → 队伍中的角色热熔伤害加成提升30%。
      //        ·集谐 → 队伍中的角色谐度破坏增幅提升10点。队伍中的角色偏谐值累积效率超过100%时，
      //          每超过10%的偏谐值累积效率使对应角色谐度破坏增幅提升8点，上限40点。」
      //      mingzuo[0] C1【薄明梦中的寂静光辉】：「处于布景之形进入战斗时，获得熵变强化·布景之形，
      //        持续30秒。处于幻灭之形进入战斗时，获得熵变强化·幻灭之形，持续12秒。」
      //      skill[3] 熵变强化·布景之形：「每秒获得1点【虚质粒子】」（C3「提升至4点」= 已有 ⑥ 条）
      //      skill[2] 【黯核】获取规则：「施放变奏技能久疏问候！、轻叩门扉获得1枚【黯核】」
      //      mingzuo[1] C2·集谐：「…该角色谐度破坏增幅提升20点，**持续15秒**…」
      //   ★ 原语：①②④ 用 v422 的 `on:"enter"`（进战作用点 + `icd` 记账 + `seed.combatAt` /
      //     轴行「进战」），不新增任何引擎能力；⑥ 的换算走 `DATA_APPROX.dania_etch_eff` 的
      //     开关 + 手填（用户口径：原文没给「面板值」的 → 开关默认开 + 手填 + 轴行就地勾）。
      //   ★ 顺序：本组**必须排在 ⑥（每秒虚质粒子）与 ⑮（C6 每一击）之后** —— 它们读 `entropyUntil`
      //     与 `res.bu`；进战那两条（`on:"enter"`）不受顺序影响（`Mech.enter` 与命中规则分开跑）。
      // ----------------------------------------------------------
      // ---------- ⑳ C1·进战熵变 —— 布景之形 30 秒 ----------
      //   原文「处于布景之形进入战斗时，获得熵变强化·布景之形，持续30秒」；该状态本身只有
      //   「每秒获得1点虚质粒子」一条效果（由 ⑥c 在 0~2 链、⑥ 在 3 链起承担）。
      //   `max(…)` 的理由：多波次「进战」可能落在既有熵变窗口里，不该把窗口改短。
      //   ★★★ v456（M2a 链门族回扫）：补上 **`chainMin: 1`** —— 这两句「进战给熵变强化」逐字写在
      //   `1211.json` mingzuo[0]【薄明梦中的寂静光辉】= **C1** 底下（本文件 3155~3162 行的引文自己就这么标的），
      //   而 0 链进场默认就是布景之形（`res.bu.init = true`，v423 按固有【伪物弥留】定的）⇒ 改前**每个 0 链轴的第一波
      //   进战都白拿 30 秒熵变强化**（连带 ⑥c 每秒 1 点虚质粒子、⑧ 黯核获取计时、MODS 的 r02 每枚 +150% 一路开火）。
      //   实测（`.jxai\tmp\v456\probe-impact.mjs`）：`rotation/达妮娅@c0` 306,033.9425 → 288,706.1195
      //   （**Δ −17,327.8230 / −5.662%**）、@c1/@c3/@c6 逐位不变；两条预设基线一位不动（她不在两队）。
      //   ★ 与 ㉑ 是**同一句原文的两半**，必须同批补（D182②「补一个洞必须扫同族的洞」）。
      {
        on: "enter", chainMin: 1, if: "res.bu",
        set: { entropyUntil: "max(res.entropyUntil, t + 30)", lastCore: "t", lastVpor: "t" },
        why: "C1 ——「处于布景之形进入战斗时，获得熵变强化·布景之形，持续30秒」（进战作用点 `on:\"enter\"`；" +
          "C1 条款 → 1 链起才有，v456 补链数门）",
      },
      // ---------- ㉑ C1·进战熵变 —— 幻灭之形 12 秒（该状态 = 攻击提升 30%，6 链 +90%）----------
      //   ★★★ v456：同一句原文的另一半 → 同样补 `chainMin: 1`。这条在现有卡上是**0 数字**
      //   （六张达妮娅卡的进场形态都是布景 `res.bu=true`，`if: res.huan` 不成立），
      //   但「攻击 +30%/12 秒」这一档在 0 链是实打实的白拿（探针：r21 切幻灭 → 进战 → a13/a14，
      //   链 0 整轴 23,937.1455 → 21,512.4783，Δ −2,424.6672；★ 口径 = 探针**默认面板**，
      //   官方面板下的成对卡是 `rotation/达妮娅.c1enter@c0` = 37,596.455 vs `@c1` = 45,304.695）⇒ 不能因为「卡看不见」就不补，
      //   也不能因为「摘掉它卡不判红」就认为它没被算（113 号 §7 跑绿 ≠ 看见）。断言 **C475** 两半都成对守。
      {
        on: "enter", chainMin: 1, if: "res.huan",
        set: { entropyUntil: "max(res.entropyUntil, t + 12)", lastCore: "t", lastVpor: "t" },
        buff: [{
          id: "dania_entropy_atk", zone: "atk", value: "chain >= 6 ? 0.90 : 0.30",
          name: "达妮娅·熵变强化·幻灭之形 攻击+{chain >= 6 ? 90 : 30}%(12s)",
          start: "t", end: "t + 12", forChr: ["达妮娅"], scope: "self",
        }],
        why: "C1 ——「处于幻灭之形进入战斗时，获得熵变强化·幻灭之形，持续12秒」；"
          + "该状态「攻击提升30%」（`skill[3]`），6 链那档沿用 ⑬ 条的 +90% 口径"
          + "；C1 条款 → 1 链起才有（v456 补链数门）",
      },
      // ---------- ㉒ C1·进战熵变 —— 幻灭档的 buff 在「进战后另一波」也要撤干净 ----------
      //   不需要额外规则：`entropyUntil` 一旦过期，⑮ 的「熵变期间每一击」自然停；
      //   ㉑ 的窗口 buff 自带 `end = t + 12`，引擎按窗口过滤 —— 不做手工清理（与 ⑬ 同一写法）。
      // ---------- ㉓ 固有【伪物弥留】· 0~2 链：黯核不足 2 → 2、虚质粒子不足 20 → 20（每 12 秒 1 次）----------
      {
        on: "enter", if: "res.bu && chain < 3", icd: 12,
        set: { cores: "max(res.cores, 2)", vpor: "max(res.vpor, 20)" },
        why: "固有【伪物弥留】——「处于布景之形进入战斗时，【黯核】不足2枚则回复至2枚，"
          + "【虚质粒子】不足20点则回复至20点。该效果每12秒可触发1次」（`icd:12` = 原文那句「每12秒」）",
      },
      // ---------- ㉔ 固有【伪物弥留】· C3 强化：回复至上限（同一条 ICD）----------
      {
        on: "enter", if: "res.bu && chain >= 3", icd: 12,
        set: { cores: "chain >= 3 ? 5 : 3", vpor: "100" },
        why: "C3【黑夜与风中奔驰着赤杨】——「固有技能伪物弥留效果强化：进入战斗时，【黯核】与【虚质粒子】"
          + "回复至上限。该效果每12秒可触发1次」",
      },
      // ---------- ㉕ 变奏【轻叩门扉】→ 熵变强化·幻灭之形 12 秒 ----------
      //   ★ 与 ② 的 r21 是**同一句话**（skill[3] 与 skill[4] 都写「施放该技能时，获得熵变强化·幻灭之形，
      //     持续12秒」）—— 旧实现只接了 r21 那一半，变11 一直漏接。
      //   ★ 形态：原文只写「获得该效果」，没写「切换形态」；但轻叩门扉本身只在【幻灭之形】可施放
      //     （「处于幻灭之形时可施放该技能」）→ 写 `huan:true` 是幂等的，不引入新语义。
      {
        on: "hit", phase: "pre", when: { skill: "变11" },
        set: { entropyUntil: "t + 12", lastCore: "t", lastVpor: "t", bu: false, huan: true },
        buff: [{
          id: "dania_entropy_atk", zone: "atk", value: "chain >= 6 ? 0.90 : 0.30",
          name: "达妮娅·熵变强化·幻灭之形 攻击+{chain >= 6 ? 90 : 30}%(12s)",
          start: "t", end: "t + 12", forChr: ["达妮娅"], scope: "self",
        }],
        why: "变奏【轻叩门扉】——「施放该技能时，获得熵变强化·幻灭之形，持续12秒」"
          + "（该状态 = 攻击提升30%；与 r21 的 ②⑬ 同一句原文，本条补上变奏那一半）",
      },
      // ---------- ㉖ 黯核获取：变奏技能 +1 枚（原文逐字，v426 补漏）----------
      //   ★ 为什么本批必须补：㉓ 让达妮娅开局就有 2 枚黯核，而 ⑨/⑫ 读的是**真实资源优先**
      //     （`res.cores > 0 ? res.cores : resCol`）→ 不补这条，轴行「资源」列填的 3 枚会被
      //     起手的 2 枚盖掉，r02 的「每枚 +150%」凭空少一枚（探针实测 −6,406 / −7,253 的假回归）。
      //     补上之后「变01 在 0.5s 给 1 枚」→ 真实资源 = 3 枚 = 与手填口径一致。
      {
        on: "hit", phase: "pre", when: { skills: ["变01", "变11"] }, gain: { cores: "1" },
        why: "共鸣回路【黯核】获取规则 ——「施放变奏技能久疏问候！、轻叩门扉获得1枚【黯核】」"
          + "（上限 3 枚 / C3 后 5 枚由 `res.cores.max` 夹）",
      },
      // ---------- ㉗ 固有【蚀刻繁彩】· 聚爆半边：熵变强化期间队伍热熔 +30% ----------
      //   ★ 队伍向：`forChr:[\"{team.all}\"]` + `scope:\"team\"`（含达妮娅自己 —— 原文「队伍中的角色」）。
      //   ★ 窗口 = `t .. res.entropyUntil`：熵变强化一结束就撤（原文「处于【熵变强化】时」）。
      //   ★ 每次她出手都重写一次（`_writeBuffs` 同 id 刷新窗口），所以窗口始终贴着最新的熵变截止时刻。
      {
        on: "hit", phase: "pre", if: "mode === '聚爆' && t <= res.entropyUntil",
        buff: [{
          id: "dania_etch_elem", zone: "elem", elemType: "热熔", value: 0.30,
          forChr: ["{team.all}"], start: "t", end: "res.entropyUntil", scope: "team", who: "达妮娅",
          name: "达妮娅固有·蚀刻繁彩 队伍热熔+30%(熵变期间)",
        }],
        why: "固有【蚀刻繁彩】·聚爆 ——「处于【熵变强化】时…若处于共鸣模态·聚爆，"
          + "队伍中的角色热熔伤害加成提升30%」",
      },
      // ---------- ㉘ 固有【蚀刻繁彩】· 集谐半边：队伍谐度破坏增幅 +10（+ 累积效率换算，上限 40）----------
      //   ★ 「偏谐值累积效率」≠「谐度破坏增幅」（用户 2026-11-19 点名，见 术语约定 §3.10）：
      //     前者是百分比面板值（引擎里只有 `DATA_HARM_GAUGE.field.boost` 这个**场地倍率**，
      //     没有逐角色输入口），后者是点数（本条的 `zone:\"harm\"`）。
      //     → 换算那段走近似项 `dania_etch_eff`：开关默认开、手填「累积效率%」才算；
      //       不填 = 只给原文写死的 +10 点（不做无依据的猜测）。
      {
        on: "hit", phase: "pre", if: "mode === '集谐' && t <= res.entropyUntil",
        buff: [{
          id: "dania_etch_harm", zone: "harm",
          value: "10 + (approx('dania_etch_eff') && approxV('dania_etch_eff','eff') > 100"
            + " ? min(40, floor((approxV('dania_etch_eff','eff') - 100) / 10) * 8) : 0)",
          forChr: ["{team.all}"], start: "t", end: "res.entropyUntil", scope: "team", who: "达妮娅",
          name: "达妮娅固有·蚀刻繁彩 队伍谐度破坏增幅(熵变·集谐)",
        }],
        why: "固有【蚀刻繁彩】·集谐 ——「队伍中的角色谐度破坏增幅提升10点。队伍中的角色偏谐值累积效率"
          + "超过100%时，每超过10%的偏谐值累积效率使对应角色谐度破坏增幅提升8点，上限40点」"
          + "（后半段要「累积效率」这个面板值 → `DATA_APPROX.dania_etch_eff` 手填入口）",
      },
      // ---------- ㉙ 熵变强化·布景之形：每秒获得 1 点虚质粒子（0~2 链）----------
      //   ★ 现有 ⑥ 条只写了 C3 的「提升至4点」（`chain >= 3`）—— 0~2 链的**基础档 1 点/秒**
      //     一直没接（85 号 §3 记的「B 组剩下的 0~2 链那一半」）。本条按原文补齐，两条互补不重叠。
      {
        on: "hit", phase: "pre", if: "chain < 3 && res.bu && t <= res.entropyUntil",
        gain: { vpor: "1 * max(0, t - res.lastVpor)" }, set: { lastVpor: "t" },
        why: "熵变强化·布景之形 ——「每秒获得1点【虚质粒子】」（0~2 链；3 链起由 C3 的 ⑥ 条按每秒 4 点算）",
      },
    ],
    note: "★ 本表搬「资源机 + 2 条 MODS + r02 倍率 + 熵变 buff + 延1 模态延奏（⑮~⑲）+ C2/C6 引爆（v412）"
      + " + C3 的 r31「+30 协奏能量」（v413 ⑧ 条，`write.concerto`）」。"
      + "★ v413 批 3e：**【蚀域】不在本表** —— 它是「窗口内按固定间隔重复施放同一技能」，属于技能级时序，"
      + "写在 `data\\角色-技能.js` 的 `r31.repeat` 上（引擎 `expandAuto` 的通用循环，与 `auto.summon` / `followUp` 同族）。"
      + "★ v410 批 3b：延1 的两条模态分支照**旧内联**的分工搬 —— 聚爆 = 一条静态 id（`da_yy_pb`，`thisHit:true`）；"
      + "集谐 = 下一位登场角色每人一条 `da_yy_jx_{forChr}`（15% → 附加【集谐·偏移】后同 id 重写成 40%）。"
      + "★ v412 批 3d：C2/C6 六条全部挂 `phase:\"afterEffects\"`（26 号 D78）——「引爆」是效应结算的产物，"
      + "只有「效应结算之后、命中计算之前」这一档拿得到；原先的 4 个引擎字段（jian / jianUntil / jianHarmUntil /"
      + " pbBurstUsed）改成这里的 4 个资源，引擎里的 `daniaExtra` 状态对象**已物理删除**。"
      + "★ v426 达妮娅 B 组（97 号）：⑳~㉙ 把「原文已给数值但一直没接」的六件事一次接上 ——"
      + "C1 进战熵变（布景 30s / 幻灭 12s）、固有【伪物弥留】（0~2 链补至 2 枚 / 20 点、C3 回满、ICD 12s）、"
      + "变奏【轻叩门扉】的熵变强化·幻灭之形 12s、黯核「变奏 +1 枚」、固有【蚀刻繁彩】（聚爆队伍热熔 +30% / "
      + "集谐队伍谐度破坏增幅 +10 点 + 累积效率换算）、熵变强化·布景之形「每秒 +1 点」（0~2 链）；"
      + "并把 C2·集谐的「谐度破坏增幅 +20」按原文落成 **15 秒窗口**（原先是本击）。"
      + "★ 仍待拍板（84 号 §5）：Q1 C6 的主动引爆**要不要**也算 C2 的「引爆」（现按旧口径不算，`burst.notify` 缺省 false）；"
      + "Q3 C6·集谐的「额外附加1层【集谐·干涉】」仍是「常驻 +1 层」的近似（跨系统，归批 4）。"
      + "★ 近似登记（98 号 §1.4）：`dania_etch_eff` —— 原文后半段要「偏谐值累积效率」这个**逐角色面板值**，"
      + "引擎没有输入口 → 开关 + 手填（不填只给写死的 +10 点）。",
  },

  // ============================================================
  //  心（appfeng 1311）—— v408 迁移批 2b-2：应世心/照世心/统御众机/霆心域 + 固有 + C4 的「附加效应」那半条
  // ------------------------------------------------------------
  //  原文依据（`_scripts\_appfeng-cache\1311.json`）：
  //    · skill[2] 共鸣回路【万相流转，此心自明】：
  //        「处于【应世相】时，心可获得和消耗【应世心】」「处于【照世相】时，…【照世心】」
  //        「重击·应世相·步红尘…消耗…100点【应世心】施放」
  //        「【照世心】被消耗至0时…（临寰宇）」「施放【临寰宇】或【镇寰宇】时，退出【统御众机】状态」
  //        「共鸣技能·照世相·万阙连衡…施放时，心将进入【统御众机】状态」（统御 13 秒）
  //        「共鸣模态·电磁：…每添加1层【电磁爆发】使心获得1层【霆心域】，可叠加100层…」
  //        「共鸣技能·踏月归心…施放一定时间后，消耗全部【霆心域】」
  //    · skill[6] 固有【循流引兴替】：同奏模态下「施放变奏技能·应世相/照世相·诸相同奏…攻击提升50%，持续8秒」
  //    · mingzuo C1【授以舟楫渡潮生】·电磁：「心进入战斗状态时，若霆心域层数不足50层，则增加至50层，每12秒可触发一次」
  //    · mingzuo C4【浮灯照水藏微愿】：队伍角色「①为目标附加【电磁效应】/【电磁爆发】后 ②未拥有并获得同奏时
  //      ③响应同奏时」→ 队伍中所有角色全属性伤害加成 +20%/30 秒
  //  ★ 留引擎（4 段，全部是「通用能力缺失」而不是角色特例，清单见 79 号 §6）：
  //    ① 延奏【身作千灯】·电磁「队伍中**除心以外**的角色导电伤害加深20%/20s」→ **★ v409 批 3a 已搬净**（见本条目第 ⑫ 条规则，`team.except(self)`）；
  //    ② C1/C3 主动结算一次【电磁效应】伤害（自定义倍率 42%×层数 / 1500%）→ 缺「声明式效应伤害」；
  //    ③ 电磁效应「每次触发不再减少层数」+ C6「电磁伤害可暴击（80%/230%）」→ 缺「效应结算修饰」；
  //    ④ 电磁爆发 → 霆心域 的转化（读 `TL.applyEffects` 的 `_ap.burst` + 清目标爆发）→ 缺跨系统返回值通路。
  //    ★ v418 迁移批 4-4 结案：②③④ 的缺口**已全部补齐**（通用原语 `settle` / `settleMod` / `settle.*` 返回值 +
  //      `write.targetClear` + `logEff`），四条全部变成下面第 ⑬~⑱ 条声明 —— 引擎里心的机制内联 **0 段**。
  //    另有同奏系统内的三段（C4 的②③、C1/C3 的同奏模态 buff、6 链同奏上限 +1、变奏后的 pending）归批 4 剩余。
  //  ★ 模态是**输入条件、不是省略项**：默认模态是「同奏」（CHAR_MODES["心"][0]），
  //    本表里带「电磁」语义的条目全部靠 `mode === '电磁'` / `res.txy.init` 的 mode 表达式把门关上
  //    （67 号 §6-E3）。指纹轴按「电磁 + 同奏」两模态各跑一遍（`AXES.心.modes`）。
  // ============================================================
  "心": {
    appfengId: 1311,
    status: "live（v408 迁移批 2b-2 + v409 批 3a + ★ v418 批 4-4：**9 段全部搬净** —— 应世/照世/统御/霆心域 + 固有 + C4 + 延奏「除自己」+ C1·C3 主动结算 + 效应结算修饰 + 爆发→霆心域；引擎里她的机制内联 0 段）",
    res: {
      ying: { label: "应世心", max: 100, init: 0,
        note: "共鸣回路「应世相期间可获得和消耗【应世心】」；上限 100（步红尘消耗 100 点施放）" },
      zhao: { label: "照世心", max: 300, init: 0,
        note: "上限 300（万阙连衡要 300 点才替换；临寰宇时被消耗至 0）" },
      tongyu: { label: "统御众机", flag: true, init: false,
        note: "e03 万阙连衡 → 进入；z06 临寰宇 → 退出（原文「施放…时退出统御众机状态」，13 秒时长未建模）" },
      txy: { label: "霆心域", max: 100, init: "(mode === '电磁' && chain >= 1) ? 50 : 0",
        note: "上限 100；C1「进战斗时不足 50 层则增加至 50」（只在电磁模态、1 链起）。"
          + "★ v422：这条现在**两处都有**——`init` 给开场值（无 ICD），第 ⑲ 条 `on:\"enter\"` 带 12 秒 ICD 记账；"
          + "单轴只有 t=0 一次进战 → 两者结果相同（既有轴数字不动）。"
          + "轴行「资源」列手填 = 下面第 ⑨ 条 pre 规则" },
    },
    rules: [
      // ---------- ① 应世心：变奏技能·应世相（变1/变2/变3）+60（上限 100）----------
      {
        on: "hit", phase: "pre", when: { skills: ["变1", "变2", "变3"] }, gain: { ying: 60 },
        why: "共鸣回路【诸相心生】+ 旧内联 `Math.min(100, ying + 60)` —— 变奏技能·应世相/诸相同奏施放后获得 60 点【应世心】"
          + "（上限 100，声明侧 `res.ying.max` 负责夹）",
      },
      // ---------- ② 照世心：变奏技能·照世相（变5/变6）+300（上限 300）----------
      {
        on: "hit", phase: "pre", when: { skills: ["变5", "变6"] }, gain: { zhao: 300 },
        why: "旧内联 `Math.min(300, zhao + 300)` —— 变奏技能·照世相/诸相同奏施放后获得 300 点【照世心】（上限 300）",
      },
      // ---------- ③④ 统御众机：e03 进入 / z06 退出 ----------
      {
        on: "hit", phase: "pre", when: { skill: "e03" }, set: { tongyu: true },
        why: "共鸣回路「施放共鸣技能·照世相·万阙连衡时，心将进入【统御众机】状态」",
      },
      {
        on: "hit", phase: "pre", when: { skill: "z06" }, set: { tongyu: false },
        why: "共鸣回路「施放重击·照世相·临寰宇或镇寰宇时，退出【统御众机】状态」",
      },
      // ---------- ⑤ 步红尘 z04：消耗 100 应世心（命中后清空）----------
      {
        on: "hit", phase: "after", when: { skill: "z04" }, clear: ["ying"],
        why: "共鸣回路「按住普攻…消耗…100点【应世心】施放（重击·应世相·步红尘）」；"
          + "位置照抄旧内联（在 `TL.applyEffects`/记账之后）",
      },
      // ---------- ⑥ 临寰宇 z06：照世心被消耗至 0 ----------
      {
        on: "hit", phase: "after", when: { skill: "z06" }, clear: ["zhao"],
        why: "共鸣回路「【照世心】被消耗至0时…替换为重击·照世相·临寰宇」＋「退出统御众机时清除【照世心】」；"
          + "位置照抄旧内联（命中后）",
      },
      // ---------- ⑦⑧ 轴行「前置/满足」手填（z04 顶应世心 / z06 清照世心）----------
      {
        on: "manual", when: { skill: "z04" }, set: { ying: "pre > 0 ? pre : 100" },
        why: "旧内联「前置/满足」入口：z04 行填前置值则取该值（上限 100），勾「满足」不填 = 100（步红尘的施放门槛）",
      },
      {
        on: "manual", when: { skill: "z06" }, clear: ["zhao"],
        why: "旧内联「前置/满足」入口的另一半（z06 行手填时同样清空照世心），照抄旧行为",
      },
      // ---------- ⑨ 霆心域：轴行「资源」列 = 手填入口（用户强调的轴编辑自由度）----------
      {
        on: "hit", phase: "pre", if: "resCol > 0", set: { txy: "resCol" },
        why: "旧内联 `if (Number(ev.res) > 0) xinTxy.v = Math.min(100, Number(ev.res))` —— "
          + "轴行「资源」列 = 霆心域层数（v366 用户要求保留的手动入口；声明侧 `res.txy.max` 负责夹 100）",
      },
      // ---------- ⑩ 固有【循流引兴替】·同奏模态：变3/变6 → 自身攻击 +50%/8s ----------
      {
        on: "hit", phase: "pre", if: "mode === '同奏'", when: { skills: ["变3", "变6"] },
        buff: [{
          id: "xin_gy_atk", zone: "atk", value: 0.50, dur: 8, forChr: ["心"], scope: "self", who: "心",
          name: "心固有·诸相同奏后自身攻击+50%(8s)",
        }],
        why: "固有【循流引兴替】·共鸣模态·同奏 ——「施放变奏技能·应世相·诸相同奏/照世相·诸相同奏时，"
          + "自身攻击提升50%，持续8秒」；`phase:\"pre\"` 照抄旧内联位置（写在 nowActive 之后 → 本击不吃，下一击起吃）",
      },
      // ---------- ⑪ C4：附加【电磁效应】/【电磁爆发】→ 全队全属性 +20%/30s ----------
      //   为什么走 `on:"effectNotice"`（v403 原语）而不是 `when.effAny`：原文这条要「真的附加到目标」才算，
      //   而 `when.effAny` 只看技能**声明**了要附加什么 —— 心在「同奏」模态下 z05/z07/e03/变1/变4 同样写着
      //   `applyEffect:"电磁效应"`，但被技能级 `effectMode:"电磁"` 拦住、并没有附加（67 号 §6-E3 的坑）。
      //   `effectNotice` 挂在「实际附加之后」，模态门天然成立。
      {
        on: "effectNotice", anyChr: true, chainMin: 4,
        when: { effect: ["电磁效应", "电磁爆发"] },
        buff: [{
          id: "xin_c4_elem", zone: "elem", value: 0.20, dur: 30, scope: "team", who: "心",
          name: "心4链·全队全属性+20%(30s)",
        }],
        why: "C4【浮灯照水藏微愿】——「队伍中的角色…为目标附加【电磁效应】、【电磁爆发】后，"
          + "使队伍中所有角色全属性伤害加成提升20%，持续30秒」（另两条触发＝获得/响应同奏，在同奏系统里，归批 4）",
      },
      // ---------- ⑫ 延奏【身作千灯】·电磁模态：队伍中**除心以外**的角色导电伤害加深 20%/20s ----------
      //   原文（`_scripts\_appfeng-cache\1311.json` → `skill` 延奏：「队伍中除心以外的角色导电伤害加深20%，持续20秒」）
      //   ★ 声明侧此前写不出「队伍 − 自己」：`scope:"team"` 会把心自己也算上，而受益者明确不含她
      //     → v409 批 3a 新增通用原语 **`team.except(self)`**（26 号 §4.19 D64），本条是第一个用户。
      //   ★ `phase:"after"` 照抄旧内联的位置：旧代码在 `nowActive` 快照之后写 buff → 延奏这一击自己不吃，
      //     下一个事件起生效。等价证据：指纹 8 趟 136 行 0 差异（含「心自己不吃 / 丽贝卡吃到」两行数字）。
      {
        on: "hit", phase: "after", when: { skill: "延1" }, if: "mode === '电磁' && team.count > 1",
        buff: [{
          id: "xin_outro_elem", zone: "elemdeep", elemType: "导电", value: 0.20, dur: 20,
          forChr: ["{team.except(self)}"], scope: "team", who: "心",
          name: "心延奏·队伍导电伤害加深20%(20s)",
        }],
        why: "延奏【身作千灯】——「队伍中除心以外的角色导电伤害加深20%，持续20秒」；"
          + "`forChr:\"{team.except(self)}\"` = 队伍构成本身减去声明者，不写死任何角色名；"
          + "`team.count > 1` 对应旧内联「队伍里没有别人就不写这条 buff」",
      },
      // ============================================================
      //  ★ v418 迁移批 4-4（26 号 §4.28 D100~D103）：**声明式效应结算** ——
      //    电磁侧的四件事全部从引擎内联搬到这里（原文逐字见每条 why）
      // ------------------------------------------------------------
      // ---------- ⑬ 共鸣回路·电磁：「目标【电磁效应】每次触发时不再减少层数」----------
      //   `settleMod.noDecay` = 「这一次事件里的效应结算不扣层」（`TL.dotStep` 的 halveOnTick 被跳过）。
      //   ★ 旧内联是**全局** `opts.noDecay`（连光噪/风蚀一起不扣层）；现在按效应各管各的 —— 只有这里
      //     声明的「电磁效应」不衰减。心轴里只有电磁效应，逐位等价；其它效应回到按自身规则衰减（报告 §4）。
      {
        on: "hit", phase: "pre", anyChr: true, if: "mode === '电磁'",
        settleMod: { effect: "电磁效应", noDecay: true },
        why: "共鸣回路【万相流转，此心自明】·共鸣模态·电磁 ——「心进入战斗状态时，一定范围内的目标"
          + "【电磁效应】每次触发时不再减少层数」（1311.json skill[2]）；`anyChr:true` = 队友的事件也算"
          + "（原文是「一定范围内的目标」，不限于心自己打的；旧内联同样不判施放者）",
      },
      // ---------- ⑭ C6·电磁：电磁效应伤害可暴击（固定 80% / 230%）----------
      //   期望倍率 = 1 + 0.80 × (2.30 − 1) = **2.04**（与全局 `CRIT_MODE=expect` 同一口径）。
      //   ★ 与 ⑬ 共用一份修饰：DOT 每跳与 C1/C3 的主动结算都吃（旧内联也是两处各乘一次同一个 2.04）。
      {
        on: "hit", phase: "pre", anyChr: true, chainMin: 6, if: "mode === '电磁'",
        settleMod: { effect: "电磁效应", crit: { rate: 0.80, dmg: 2.30 } },
        why: "C6【不教朝月负今人】·共鸣模态·电磁 ——「处于战斗状态时，心附近一定范围内的目标受到"
          + "【电磁效应】的伤害可暴击，暴击固定为80%，暴击伤害固定为230%」（1311.json mingzuo[5]）",
      },
      // ---------- ⑮ 踏月归心最后一段主动结算一次【电磁效应】伤害（本体 35% / C1 起 42%）----------
      //   倍率 = 35%（本体）或 42%（C1 提升后）× 自身霆心域层数 × 目标当前层数对应的效应倍率
      //   （`settle.mult` 就是「× 层数」那位）。
      //   ★ v422 批 5-1（26 号 §4.31 D117）：**按链数分级** —— 原文两处逐字：
      //     本体（1311.json skill[2] 共鸣回路·共鸣模态·电磁）：
      //       「共鸣技能·踏月归心最后一段攻击时，心将主动触发一次【电磁效应】伤害，伤害倍率为
      //         **35%**\*自身霆心域层数\*目标当前【电磁效应】的层数对应的【电磁效应】伤害倍率。」
      //     C1（mingzuo[0]【授以舟楫渡潮生】·共鸣模态·电磁）：
      //       「共鸣技能·踏月归心触发【电磁效应】伤害**提升至 42%**\*自身霆心域层数\*…」
      //   ⇒ **0 链 = 35%（本体）、1 链及以上 = 42%（C1 把它「提升至」42%）**。
      //   旧实现写成 `chainMin: 1` + `0.42`：0 链**整段没有**（本体那 35% 从未实现，79 号 §7-Q1 登记），
      //   1 链起数值正确 → 本批按原文补齐 0 链，用一个参数化分级（不是两段重复规则）。
      //   ★ 0 链的霆心域从哪来：本体另一条「每添加 1 层【电磁爆发】→ +1 层霆心域」（第 ⑱ 条，无链数门），
      //     所以 35% 在 0 链真能打出伤害；C1 的「进战补 50 层」才是 1 链专属（见第 ⑲ 条）。
      {
        on: "hit", phase: "settle", when: { skill: "e01" },
        if: "mode === '电磁' && res.txy > 0 && target['电磁效应'] > 0",
        settle: {
          effect: "电磁效应", mult: "(chain >= 1 ? 0.42 : 0.35) * res.txy", crit: true,
          log: { tag: "xinC1", fields: { txy: "res.txy" } },
        },
        why: "本体（共鸣回路·共鸣模态·电磁）「踏月归心最后一段…伤害倍率为 35%*霆心域层数*…」"
          + "＋ C1【授以舟楫渡潮生】·电磁「…伤害提升至 42%*霆心域层数*…」→ 链数分级：0 链 35% / 1 链起 42%",
      },
      // ---------- ⑯ C3·电磁：万阙垂天最后一段命中带电磁效应的目标 → 1500% ----------
      {
        on: "hit", phase: "settle", chainMin: 3, when: { skill: "r01" },
        if: "mode === '电磁' && target['电磁效应'] > 0",
        settle: { effect: "电磁效应", mult: 15, crit: true, log: { tag: "xinC3" } },
        why: "C3【溪山深处留归梦】·共鸣模态·电磁 ——「共鸣解放·万阙垂天最后一段命中具有【电磁效应】的目标时，"
          + "主动触发一次【电磁效应】伤害，伤害倍率为1500%*目标当前【电磁效应】的层数对应的【电磁效应】伤害倍率」",
      },
      // ---------- ⑰ 踏月归心一定时间后，消耗全部霆心域 ----------
      //   位置必须与 ⑮ 同档且排在其后：先按「本次踏月归心时的层数」结算，再清零。
      {
        on: "hit", phase: "settle", when: { skill: "e01" }, if: "mode === '电磁'", clear: ["txy"],
        why: "共鸣回路·电磁 ——「施放共鸣技能·踏月归心一定时间后，消耗全部【霆心域】」（1311.json skill[2]）；"
          + "旧内联同样是「先结算 C1、再清零」，且只在电磁模态下清",
      },
      // ---------- ⑱ 电磁爆发 → 霆心域（跨系统：读结算返回值 + 清目标爆发）----------
      //   原文：「队伍中的角色为目标添加【电磁爆发】后，每添加1层【电磁爆发】使心获得1层霆心域，
      //          可叠加100层，并消耗目标全部的【电磁爆发】层数。心切换模态时移除霆心域。」
      //   ★ 四件对应四个原语：读 `settle.gain('电磁爆发')`（本次结算的返回值）→ `gain:{txy}`（上限 100 由
      //     `res.txy.max` 夹）→ `write:{targetClear:"电磁爆发"}`（清目标该状态，回来进 `cleared`）→
      //     `logEff`（账本留痕：这一笔换了几层 / 现在几层 / 吃掉几层）。
      //   ★ `anyChr:true` 是**原文要求**（「队伍中的角色」），旧内联同样不判施放者。
      {
        on: "hit", phase: "afterEffects", anyChr: true,
        if: "mode === '电磁' && settle.gain('电磁爆发') > 0",
        gain: { txy: "settle.gain('电磁爆发')" },
        write: { targetClear: "电磁爆发" },
        logEff: {
          tag: "xinRes", name: "电磁爆发→霆心域", stacks: "settle.gain('电磁爆发')",
          fields: { txyGain: "gained.txy", txy: "res.txy", eaten: "cleared" },
        },
        why: "共鸣回路·共鸣模态·电磁 ——「队伍中的角色为目标添加【电磁爆发】后，每添加1层【电磁爆发】"
          + "使心获得1层【霆心域】，可叠加100层，并消耗目标全部的【电磁爆发】层数」",
      },
      // ---------- ⑲ C1·电磁：进战斗状态补霆心域至 50 层（12 秒 ICD）----------
      //   ★ v422 批 5-1（26 号 §4.31 D117）：**`on:"enter"` 进战作用点**的第一个用户。
      //   原文（1311.json mingzuo[0]【授以舟楫渡潮生】·共鸣模态·电磁）：
      //     「心进入战斗状态时，若霆心域层数不足 50 层，则增加至 50 层，**每 12 秒可触发一次**。」
      //   旧实现只有 `res.txy.init`（开场给一次 50），**没有任何 ICD 记账** —— 本条把「时机 + 条件 + 冷却」
      //   三件都声明出来；`icd` 的账本在引擎里（`st.last["en"+i]`），`combat.at` 是进战时刻表
      //   （单轴缺省 = 只有 0，所以既有轴的数字一位不动；测试用 `seed.combatAt` 造「第二次进战」）。
      //   `chainMin: 1` = 这条是 C1（1 链）的条款；0 链没有进战补层（霆心域只来自电磁爆发）。
      {
        on: "enter", chainMin: 1, icd: 12,
        if: "mode === '电磁' && res.txy < 50",
        set: { txy: 50 },
        why: "C1【授以舟楫渡潮生】·共鸣模态·电磁 ——「心进入战斗状态时，若霆心域层数不足50层，则增加至50层，"
          + "每12秒可触发一次」（`on:\"enter\"` = 进战作用点；`icd:12` = 原文「每12秒可触发一次」）",
      },
      // ---------- ⑳ C1·同奏的「15% 平段」—— ★ 已由**静态条目** `xin_c1_same` 承担（不需要新规则）----------
      //   ★ v422 批 5-1 核实结论（**修正 92 号 §6-Q1 的登记**）：92 号把这条记成「15% 平段未建模」，
      //   实测**不成立** —— `data\增益-BUFFS.js` 里 `xin_c1_same`（`chr:"心", chain:1, skills:["变3","变6"],
      //   dur:999, zone:"mult", value:0.15`）从 v220 起就在位，`zone:"mult"` 正是「伤害倍率 ×(1+值)」，
      //   与原文「伤害倍率提升 15%」逐字同义。证据（本批探针 .jxai\tmp\b51\probe-15.mjs）：
      //   心 1 链 · 同奏 施放 变3 → 倍率 605.9 → **696.785 = ×1.15**，`buffIds` 里 `xin_c1_same` 在位。
      //   ⇒ 所以**不要**在这里再加一条 `add:{mult:0.15}`：那会变成 ×1.30（本批第一版踩过，实测 +3,099 一行）。
      //   每层 +10% 那半边仍是 `DATA_DUET.gates.xin_c1_stacks`（`base:0, per:0.10, perCap:4`），与这条平段相加不重叠。
      //   ★ v424 批 5-2（A4 · 97 号 §A4）：上面那条「已知口径差（没有 onlyMode 门）」**已收口** ——
      //     `xin_c1_same` 补上 `onlyMode:"同奏"`（原文那 15% 写的就是「诸相同奏」两条变奏）。实测：
      //     心指纹轴电磁档 c1 −5,943.432 / c3 −5,943.431 / c6 −6,492.478（变3、变6 各一行 ÷1.15），c0 与同奏 4 档全 0；
      //     重锁 `rotation/心@c1`、`@c3`、`@c6` 三张卡（原因与旧值见 101 号 §2）；两条预设基线 0（心不在预设两队）。
    ],
    note: "★ 与旧内联的**输入口径**（26 号 D57）：应世心/照世心/统御/霆心域都是「本角色自己的资源」→ 无口径分歧；"
      + "C4 那条按「实际附加」判（effectNotice），旧内联是「声明 + 电磁模态门」，两者在 5 个技能上都等价（见 79 号 §3）。"
      + "★ v418 批 4-4：电磁侧四条（dot 不衰减 / C6 可暴击 / C1·C3 主动结算 / 爆发→霆心域）已按原文搬成 ⑬~⑱ 条声明，"
      + "逐位等价（迁前引擎 + 同一 22 行轴 vs 迁后：8 趟 176 行 0 差异，见 90 号 §3）。"
      + "★ v422 批 5-1（26 号 §4.31 D117）把 79 号 §7 的 Q1 与 92 号 §6 的 Q1 结案："
      + "① 第 ⑮ 条改**链数分级**（0 链 = 本体 35%、1 链起 = C1 的 42%）—— 旧的「0 链整段没有」是缺，不是近似；"
      + "② 第 ⑳ 条补上 C1·同奏的 **15% 平段**（旧实现只有每层 +10% 那半边）；"
      + "③ 第 ⑲ 条把 C1·电磁的「进战补 50 层 + 每 12 秒一次」做成 `on:\"enter\"` + `icd:12` 的声明"
      + "（旧的 `res.txy.init` 只给开场值、没有 ICD 记账）；✦ 单轴只有 t=0 一次进战 → 既有轴/卡/基线一位数字不动。"
      + "★ 仍缺（**不改数字**，登记待拍板）："
      + "① 照世相/统御 13 秒时长、敛华障（C1 前半条，非伤害）未建模；"
      + "② 「施放共鸣技能·踏月归心期间切换角色/提前结束则上述效果提前退出」未建模（模拟器无「技能被打断」输入通路）；"
      + "③ 15% 平段只对「诸相同奏」两条（变3/变6）生效 —— 原文没点名变2/变5，若实战判定它们也吃，改 `skills` 一行即可。",
  },

  // ============================================================
  //  绯雪（appfeng 1108）—— v403 机制欠账批：【霜冻效应】改写 + 【雪锈】
  // ------------------------------------------------------------
  //  原文依据（`_scripts\_appfeng-cache\1108.json`）：
  //    · 共鸣回路【万世霜天】第 1/2/3 条（霜冻改写 / 见心·居合消耗 10 层 → 霜结 / 入队离队清层）
  //    · 固有【细雪】（雪锈获取 + 1/2/3 层三档收益）
  //    · mingzuo C3（2 层雪锈时额外倍率 +488%）/ C6（2 层改「队伍中的角色」、2 层爆伤 +40%、3 层霜冻最终伤害 +25%）
  //  ★ 三处**不进本表**、在引擎里（见 HTML 的 SHUANGFROST 块）：
  //    ① 绯雪在队 → 「附加霜渐」改写为「附加霜冻」；② 每次附加按**上限层数**结算一次霜冻伤害；
  //    ③ 霜冻倍率共用 `EFFECT_F_MULT["霜渐效应"]`（原文「伤害可同时视为霜渐效应伤害」）。
  //  ★ 近似（登记 74 号 §1）：原文两处「自身为队伍中登场角色时」按「绯雪在队」近似（引擎没有登场位追踪）；
  //    3 链「角色编入队伍…2 秒后获得 1 层雪锈」按进场 `init` 近似（模拟期间雪锈不重置）；
  //    霜结只建「目标状态 + 2 秒 + 可被霜罚移除」，其控制效果不进伤害模型（无伤害、无乘区，官方原文只有一句）。
  // ============================================================
  "绯雪": {
    appfengId: 1108,
    status: "live（v403 新增：霜冻改写 + 雪锈 + 霜结；此前她在引擎里没有任何状态对象）",
    res: {
      雪锈: { label: "雪锈", max: 3, init: "chain >= 3 ? 1 : 0", note: "上限3层；每名角色只能贡献1层；3链「编入队伍+1」按 init 近似" },
    },
    rules: [
      // ---------- ① 雪锈获取：队伍中的角色附加【霜渐】/【虚湮】时 +1（每名角色仅 1 层）----------
      {
        on: "effectNotice", anyChr: true, when: { effect: ["霜渐效应", "霜冻效应", "虚湮效应"] },
        oncePerChr: true, gain: { 雪锈: 1 },
        why: "固有【细雪】——「队伍中的角色附加【霜渐效应】或【虚湮效应】时，绯雪获得1层【雪锈】。【雪锈】最多可叠加3层，" +
          "每名角色仅可通过上述方式使绯雪获得1层【雪锈】。」→ `oncePerChr`（按施放者去重）；" +
          "霜冻「可同时视为霜渐」→ 改写后的附加同样计数（when 里两个名字都列）",
      },
      // ---------- ② 雪锈 1 层 / 3 层的「目标受到霜冻效应伤害加深」----------
      {
        on: "hit", phase: "pre", if: "res.雪锈 > 0",
        buff: [{
          id: "bx_sf_deep", zone: "effectdeep", effect: "霜冻效应",
          value: "res.雪锈 >= 3 ? 0.60 : 0.30", dur: 999,
          name: "绯雪·细雪：目标受到【霜冻效应】伤害加深{res.雪锈 >= 3 ? 60 : 30}%",
        }],
        why: "固有【细雪】1层「自身为队伍中登场角色时，一定范围内的目标受到【霜冻效应】伤害加深30%」＋" +
          "3层「一定范围内的目标受到【霜冻效应】伤害额外加深30%」→ 一条 buff 按层数取 30% / 60%（加算）。" +
          "「自身为队伍中登场角色时」按「绯雪在队」近似（引擎无登场位追踪，同 74 号 §1 登记）",
      },
      // ---------- ③ 2 层雪锈：每次「自身」附加霜渐 → 额外一段 102%（C3 → +488%）异常倍率的霜冻伤害 ----------
      {
        on: "effectNotice", when: { effect: ["霜渐效应", "霜冻效应"] },
        if: "res.雪锈 >= 2 && chain < 6",
        dmgMult: { effect: "霜冻效应", f: "1.02 + (chain >= 3 ? 4.88 : 0)" },
        why: "固有【细雪】2层 ——「自身为队伍中登场角色时，每次自身附加【霜渐效应】时，额外附加一段**102%异常倍率**的" +
          "【霜冻效应】伤害」；mingzuo C3 ——「持有2层【雪锈】时…额外附加的异常倍率**提升488%**」" +
          "（按加算读作 102% + 488% = 590%，常量见引擎 SHUANGFROST.extraMult / extraMultC3）",
      },
      // ---------- ④ C6：2 层雪锈时改成「队伍中的角色附加」也计数 ----------
      {
        on: "effectNotice", anyChr: true, when: { effect: ["霜渐效应", "霜冻效应"] },
        if: "res.雪锈 >= 2 && chain >= 6",
        dmgMult: { effect: "霜冻效应", f: "1.02 + (chain >= 3 ? 4.88 : 0)" },
        why: "mingzuo C6 ——「持有2层【雪锈】时，「自身为队伍中登场角色时，每次自身附加【霜渐效应】时，额外附加异常倍率」" +
          "改为「自身为队伍中登场角色时，每次队伍中的角色附加【霜渐效应】时，额外附加异常倍率」」",
      },
      // ---------- ⑤ C6：3 层雪锈 → 目标受到霜冻的**最终伤害** +25% ----------
      {
        on: "hit", phase: "pre", chainMin: 6, if: "res.雪锈 >= 3",
        buff: [{
          id: "bx_c6_sf_final", zone: "final", effect: "霜冻效应", value: 0.25, dur: 999,
          name: "绯雪6链·3层雪锈：目标受到【霜冻效应】最终伤害+25%",
        }],
        why: "mingzuo C6 ——「持有3层【雪锈】时，队伍中登场角色一定范围内的目标受到【霜冻效应】的**最终伤害**提升25%」" +
          "（走 `zone:\"final\"`，只乘在霜冻伤害上，不进任何直伤乘区）",
      },
      // ---------- ⑥ 见心 / 居合 命中且霜冻 ≥10 层 → 消耗 10 层 + 施加【霜结】 ----------
      {
        on: "hit", phase: "beforeHit", when: { skills: ["r01", "a21"] },
        if: "target['霜冻效应'] >= 10",
        targets: [
          { name: "霜冻效应", add: -10 },
          { name: "霜结", add: 1, dur: 2 },
        ],
        why: "共鸣回路【万世霜天】第 2 条 ——「预求我身·见心（r01）和普攻·居合（a21）命中目标时，若目标【霜冻效应】层数" +
          "不低于10层，会消耗目标10层【霜冻效应】，并造成一次【霜结】」；" +
          "【霜结】原文（库街区 WIKI 名词注释 1529963409920851968）：「效果持续期间内无法进行任何动作，效果持续2秒」" +
          "—— 控制状态、**无伤害**，所以只建目标状态与 2 秒窗口，不进任何乘区",
      },
      // ---------- ⑦ 霜罚·白玉切 / 落华 命中 → 移除【霜结】----------
      {
        on: "hit", phase: "beforeHit", when: { skills: ["e11", "e21"] },
        targets: [{ name: "霜结", add: -99 }],
        why: "共鸣技能【霜罚·白玉切 / 霜罚·落华】——「并移除命中目标的【霜结】状态」",
      },
    ],
    note: "技能倍率/共鸣链 → 静态 BUFFS（bx_c1_mult ~ bx_c6_cdm2，B2 已有）；" +
      "9 条【霜渐】来源在 data\\角色-技能.js（a03/a13/a14/a15/z21/空12/空13/r01/r21 的 applyEffect）。" +
      "★ 霜冻本体与替换在引擎（SHUANGFROST 块）；雪锈 1 层的「绯雪暴击伤害+40%」= 静态 bx_gy_cdm1（B2 已有）。",
  },

  // ============================================================
  //  洛瑟菈（appfeng 1109）—— v403 机制欠账批：【胶卷】/【变焦】/【铭记】
  // ------------------------------------------------------------
  //  原文依据（1109.json 共鸣回路【记忆宫殿】）：
  //    · 【既视感】「施放共鸣解放·历历在目时…处于共鸣模态·霜渐时，获得4层【胶卷】，持续30秒，可叠加4层，
  //       持续时间结束清除全部层数。…处于共鸣模态·声骸时，获得1层【变焦】…洛瑟菈切换模态时，上述效果提前结束。」
  //    · 【胶卷】「队伍中除洛瑟菈以外的登场角色为目标附加【霜渐效应】时，洛瑟菈将消耗1层【胶卷】，
  //       为周围的目标附加2次【霜渐效应】，每0.5秒可触发1次。」
  //    · 【变焦】「每层【变焦】使队伍中登场角色造成声骸技能伤害的暴击伤害提升10%。」
  //    · 固有【铭记】「【胶卷】的可叠加层数上限增加至10层，【变焦】的可叠加层数上限增加至4层。
  //       洛瑟菈每次消耗【照片】时，若处于共鸣模态·霜渐/声骸，获得2层【胶卷】/1层【变焦】。」
  //  ★ 缺的那一半（本批补的）：**消耗侧**（队友附加霜渐 → 消耗胶卷 → 追加 2 次霜渐）与**获取侧**
  //    （历历在目 4 层 / 铭记 +2 层）此前全库 0 条实现，只有 30 秒的静态加深（ls_yy_gndeep / ls_c2_gndeep）。
  //  ★ 近似：① 胶卷的 30 秒「持续时间结束清除全部层数」未建独立窗口（层数只增不减，轴内最多 30 秒）；
  //    ② 「每次消耗【照片】」只建了【遗忘】（a11）这一处消耗点（历历在目需要 3 张照片才解锁，原文没写「消耗」）；
  //    ③ 模态互斥走 `mode`（CHAR_MODES 默认「霜渐」）。
  // ============================================================
  "洛瑟菈": {
    appfengId: 1109,
    status: "live（v403 新增：胶卷 / 变焦 / 铭记；v433：胶卷·变焦改成 `stack` 层数原语 —— 30 秒到点清层）",
    res: {
      juan: { label: "胶卷", max: 10, init: 0, note: "上限：基础4层，固有【铭记】提升至10层；历历在目 +4，每次消耗照片 +2" },
      jiao: { label: "变焦", max: 4, init: 0, note: "上限：基础1层，固有【铭记】提升至4层；历历在目 +1，每次消耗照片 +1" },
    },
    // ★ v433 未建模批 4（98 号登记项 `luosela_film` 接线）：批 3 的 `stack` 原语到位后，「层数到点清空」
    //   这件事已经能表达了 → 胶卷/变焦从「只增不减」改成**真层数**（每层 30 秒、拿层刷新整窗、到点清零）。
    //   原文（`_scripts\_appfeng-cache\1109.json` skill[2]【记忆宫殿】·既视感，逐字）：
    //     「处于共鸣模态·霜渐时，获得4层【胶卷】，**持续30秒**，可叠加4层，**持续时间结束清除全部层数**。
    //      ·处于共鸣模态·声骸时，获得1层【变焦】，**持续30秒**，可叠加1层，持续时间结束清除全部层数。
    //      洛瑟菈切换模态时，上述效果提前结束。」
    //   ★ 仍未建：「切换模态时上述效果提前结束」（切模态不是事件；`decay` 只管时间）。
    stack: {
      juan: {
        label: "胶卷", max: 10, dur: 30, decay: "refresh",
        note: "0~4 层（固有【铭记】上限 10）；历历在目 +4 / 每次消耗照片 +2 / 队友附加霜渐 -1；30 秒到点整窗清零",
      },
      jiao: {
        label: "变焦", max: 4, dur: 30, decay: "refresh",
        buff: [{
          id: "ls_jiao_cdm", zone: "cdm", per: 0.10, onlyTypes: ["声骸"], team: true,
          name: "变焦×{res.jiao}：声骸技能暴击伤害+{res.jiao*10}%",
        }],
        note: "0~1 层（固有【铭记】上限 4）；每层使队伍中登场角色的声骸技能暴击伤害 +10%",
      },
    },
    rules: [
      // ---------- ① 共鸣解放·历历在目（a21）：按模态给胶卷 4 / 变焦 1 ----------
      {
        on: "hit", phase: "pre", when: { skill: "a21" },
        gain: { juan: "mode === '霜渐' ? 4 : 0", jiao: "mode === '声骸' ? 1 : 0" },
        why: "共鸣回路【既视感】——「·处于共鸣模态·霜渐时，获得4层【胶卷】，持续30秒，可叠加4层（固有【铭记】上限 10）…" +
          "·处于共鸣模态·声骸时，获得1层【变焦】，持续30秒，可叠加1层（固有【铭记】上限 4）」",
      },
      // ---------- ② 固有【铭记】：每次消耗【照片】 → 霜渐模态 +2 胶卷 / 声骸模态 +1 变焦 ----------
      {
        on: "hit", phase: "pre", when: { skill: "a11" },
        gain: { juan: "mode === '霜渐' ? 2 : 0", jiao: "mode === '声骸' ? 1 : 0" },
        why: "固有【铭记】——「洛瑟菈每次消耗【照片】时，若处于共鸣模态·霜渐/共鸣模态·声骸，获得2层【胶卷】/1层【变焦】」；" +
          "照片消耗点 = 【遗忘】（a11：「施放普攻·溯念留形第3段期间，洛瑟菈每隔一段时间将消耗1张【照片】施放【遗忘】」）",
      },
      // ---------- ③ 胶卷消耗侧：队友（除洛瑟菈）附加霜渐 → 消耗 1 层 → 追加 2 次霜渐（0.5 秒 1 次）----------
      {
        on: "effects", anyChr: true, excludeSelf: true, when: { effect: "霜渐效应" }, iec: 0.5,
        if: "res.juan >= 1", take: { juan: 1 }, say: { effect: "霜渐效应", stacks: 1, times: 2 },
        why: "共鸣回路【胶卷】——「队伍中除洛瑟菈以外的登场角色为目标附加【霜渐效应】时，洛瑟菈将消耗1层【胶卷】，" +
          "为周围的目标附加2次【霜渐效应】，每0.5秒可触发1次。」" +
          "（`excludeSelf:true` = 「除洛瑟菈以外」；`iec:0.5` = 每 0.5 秒最多 1 次；" +
          "追加的 2 次走同一条附加通路 → 绯雪在队时会变成霜冻并按上限层数各结算一次）",
      },
      // ---------- ④ 变焦：每层使队伍中登场角色声骸技能暴击伤害 +10% ----------
      //   ★ v433：这一条**搬进 `stack.jiao.buff`**（层数 × 每层值、窗口 = 首层 → 30 秒后）——
      //    旧写法是「每击重写一条 dur:999 的 buff」，层数掉了也不会消失、永远不会到期（= 98 号 `luosela_film`
      //    登记的「层数只增不减」）。改用 `stack` 后「30 秒到点清除全部层数」自动成立。
    ],
    note: "模态相关：`CHAR_MODES.洛瑟菈 = [\"霜渐\",\"声骸\"]`（[0]=默认）；2 链/延奏/固有【慢镜头】的霜渐加深与声骸加成走静态 BUFFS 的 `onlyMode`。" +
      "★ v433：胶卷/变焦的 30 秒窗口与到点清层已由 `stack` 原语表达（98 号 `luosela_film` 已接并移出）；" +
      "仍未建的是「切换模态时上述效果提前结束」（切模态不是事件）。",
  },

  // ============================================================
  //  漂泊者-气动（风主，appfeng 1406/1408）—— v403：延1【流风回响】的蚀境象窗口
  // ------------------------------------------------------------
  //  原文（1406.json 延奏技能【流风回响】）：
  //    「附近队伍中所有角色获得蚀境象，持续30秒。蚀境象状态下：
  //      ·攻击命中后，使目标【风蚀效应】层数上限增加3层，持续10秒。该效果无法叠加。」
  //  ★ 改写前（v395）：静态 BUFFS `effcap_yzz` = `skill:"延1", dur:30` —— 30 秒窗口内**无条件** +3。
  //    现在拆成两段：施放延1 开 30 秒蚀境象窗 → 窗口内**真的攻击命中**后才给 +3（持续 10 秒、同 id 刷新即「无法叠加」）。
  // ============================================================
  "漂泊者-气动": {
    appfengId: 1406,
    status: "live（v403 新增：只建延时窗口 + 命中后的 effCap，不涉及其它任何机制）",
    res: {
      shiUntil: { label: "蚀境象截止时刻", max: 1e9, init: -99, note: "延1 施放 → t+30（原文「获得蚀境象，持续30秒」）" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skill: "延1" },
        set: { shiUntil: "t + 30" },
        why: "延奏技能【流风回响】——「附近队伍中所有角色获得蚀境象，持续30秒」",
      },
      {
        // ★ 「攻击命中后」= 真的造成伤害的那一击（mainMult > 0）；倍率 0 的延奏行本身不算
        on: "hit", phase: "pre", anyChr: true, if: "t <= res.shiUntil && mainMult > 0",
        buff: [{
          id: "effcap_yzz", zone: "effCap", effect: "风蚀效应", value: 3, dur: 10, team: true,
          name: "漂泊者-气动·蚀境象：攻击命中后 目标【风蚀效应】层数上限+3(10s)",
        }],
        why: "延奏技能【流风回响】——「蚀境象状态下：·攻击命中后，使目标【风蚀效应】层数上限增加3层，持续10秒。" +
          "该效果无法叠加。」（沿用 v395 的静态条目 id `effcap_yzz`，但改成**命中后**由声明写入，10 秒窗口/同 id 刷新）",
      },
      // ★ v433 未建模批 4（103 号 A46「按种类减层」窗口族）：共鸣技能·**碧霄断行**（e11）
      {
        // 原文（`_scripts\_appfeng-cache\1406.json` skill[1]【裂象】· 碧霄断行段，逐字）：
        //   「处于空中时，短按共鸣技能，造成气动伤害。命中目标后，**移除目标全部**【光噪效应】、【虚湮效应】、
        //     【聚爆效应】、【霜渐效应】、【电磁效应】，**每移除1层对应状态，便为目标附加1层【风蚀效应】**。」
        // ★ 103 号原来写的是「移除目标 5 种异常效应**各 1 层** → 换 1 层风蚀」—— **原文是「全部」**（把每种
        //   状态的**所有层**都移除），再按**移除的总层数**换成等量【风蚀效应】。本批按原文改正（103 号 §11 记）。
        // ★ 为什么拆成两条规则（同一条 e11、顺序固定）：
        //   ① 引擎 `stackAdd` 对 `n = 0` 走的是 `n || 1`（**加 0 层会变成加 1 层**）→ 「目标身上一个都没有」
        //      时必须**根本不调用**，所以风蚀那一步要有自己的 `if`（= 原文里「每移除1层」的自然前提）；
        //   ② 清零那 5 步不用 `effect:true`（只是「移除」，不该触发附加账本、也不该被上限夹取）。
        //   `target[...]` 是**规则开始时**的快照 → 两条规则里读到的都是「移除前」的层数，顺序不影响结果
        //   （风蚀不在被清的那 5 种之列）。
        // ★ 风蚀这一步写 `effect:true` = 走引擎的 `stackAdd` 全参数通路（吃层数上限 / 千咲 +3 / 穗穗 +3 /
        //   附加账本 / `onEffect:"风蚀效应"` 的门槛）—— 与「技能自带 applyEffect」同一套附加口径。
        //   为此本批把 `Mech.pre` 的 hooks 补上 `applied` / `teff`（原来只有 preAny 有）。
        on: "hit", phase: "pre", when: { skill: "e11" },
        if: "target['光噪效应'] + target['虚湮效应'] + target['聚爆效应'] + target['霜渐效应'] + target['电磁效应'] > 0",
        target: {
          name: "风蚀效应", effect: true,
          add: "target['光噪效应'] + target['虚湮效应'] + target['聚爆效应'] + target['霜渐效应'] + target['电磁效应']",
        },
        why: "共鸣技能【碧霄断行】——「命中目标后，移除目标全部【光噪/虚湮/聚爆/霜渐/电磁效应】，" +
          "每移除1层对应状态，便为目标附加1层【风蚀效应】」的前半句（等量附加；`if` 保证「一层都没移除」时" +
          "不会白白 +1）" +
          "（★ 103 号原文误记为「各 1 层 / 换 1 层」，本批按 appfeng 1406 skill[1] 逐字改正：全部层数 → 等量风蚀）",
      },
      {
        on: "hit", phase: "pre", when: { skill: "e11" },
        targets: [
          { name: "光噪效应", add: "-target['光噪效应']" },
          { name: "虚湮效应", add: "-target['虚湮效应']" },
          { name: "聚爆效应", add: "-target['聚爆效应']" },
          { name: "霜渐效应", add: "-target['霜渐效应']" },
          { name: "电磁效应", add: "-target['电磁效应']" },
        ],
        why: "共鸣技能【碧霄断行】的后半句：把上述 5 种异常效应**全部移除**（`targets` 一条规则里按序执行 5 次，" +
          "`-target['X']` = 扣回当前层数 → 归零；不走 `effect:true`，因为「移除」不该记附加账本、也不吃上限）",
      },
    ],
    note: "C4/C6/固有【空渡浮尘】等其余条款仍在静态 BUFFS 与 DATA_MODS（v389 B11 已接线），本表只放蚀境象窗口 + 碧霄断行的效应转换（v433）。",
  },

  // ============================================================
  //  漂泊者-导电（appfeng 1309/1310）—— v433 未建模批 4（103 号 A44「窗口族」）
  // ------------------------------------------------------------
  //  原文（`_scripts\_appfeng-cache\1309.json` skill[5] 延奏技能【殷殷其雷】，逐字）：
  //    「下一位登场角色获得【电髓】，持续20秒，切换至其他角色时，移除【电髓】；
  //      持有【电髓】的角色**附加异常效应后**，消耗【电髓】并获得**全伤害加深25%**，持续14秒，
  //      切换至其他角色时，该效果提前结束。」
  //  ★ 改前（v431 及以前）：静态条目 `mce_yy_diemi` = 「从**延奏时刻**起 14 秒 +25% 全伤加深（forNext）」——
  //    两层都没建：① 【电髓】本身的 20 秒存续期；② 「**附加异常效应之后**才开始」这个起点（起点偏早 → 偏大）。
  //  ★ 改后：静态条目降级成 20 秒的【电髓】**标记**（`zone:"utility"` 不进伤害），
  //    本条规则在「有人附加异常效应」的那一刻把标记换成 14 秒的 +25%（给**事件触发者**），并用 `buff[].off` 撤标记
  //    = 「消耗【电髓】」。「持有者」的判定：标记是 `forNext` 发的（归属 = 延奏时的下一位登场角色），
  //    而声明侧读不到 buff 的 `forChr` → 用「非自己 + 标记还在」近似（同一把轴上延奏后第一个附加异常效应的
  //    就是那位持有者；且标记**用一次就撤**，不会漏给后面的角色）。
  //  ★ 仍未建：①「切换至其他角色时移除【电髓】/该效果提前结束」—— 与坎特蕾拉延1 两条同一条登记口径
  //    （104 号 §3）；②「异常效应」按原文取六种（光噪/聚爆/霜渐/风蚀/电磁/虚湮，不含偏移类）。
  // ============================================================
  "漂泊者-导电": {
    appfengId: 1309,
    status: "live（v433 新增：电髓的 20 秒存续期 + 「附加异常效应后」才起算的 14 秒加深）",
    res: {
      // ★ 为什么还要一个数：`hasBuff('mce_yy_diemi')` 只看「这条 id 在不在账本里」——
      //   `buffMap` 的条目**过期后不会被删除**（只有 `untilLeave` 会删），所以它读不到「20 秒到了没有」。
      //   存续期用资源记，判据写成 `t <= res.dmUntil`（与今汐/安可等「窗口截止时刻」同一套写法）。
      dmUntil: { label: "电髓截止时刻", max: 1e9, init: -1, note: "延1 施放 → t+20（原文「持续20秒」）" },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { skill: "延1" },
        set: { dmUntil: "t + 20" },
        why: "延奏技能【殷殷其雷】——「下一位登场角色获得【电髓】，**持续20秒**」（存续期；" +
          "「切换至其他角色时移除」仍未建，与坎特蕾拉延1 同一条登记口径）",
      },
      {
        // ★ v433：走 `on:"effectNotice"`（「**真的**附加到目标之后」）而不是 `when.effAny`
        //   （后者只看技能**声明**附加了什么）—— 菲比的【光噪效应】本身是 `DATA_STATES.菲比` 的
        //   `on:"effects"` 声明写出来的，技能字段里没有 `applyEffect`，用 effAny 读不到（本批实测踩到）。
        on: "effectNotice", anyChr: true,
        when: { effect: ["光噪效应", "聚爆效应", "霜渐效应", "风蚀效应", "电磁效应", "虚湮效应"] },
        if: "t <= res.dmUntil && hasBuff('mce_yy_diemi') && evChr !== self",
        buff: [
          {
            id: "mce_yy_diemi_deep", zone: "deep", value: 0.25, dur: 14, scope: "onfield",
            forChr: ["{evChr}"],
            name: "漂电延奏·电髓·全伤加深+25%(14s·附加异常效应后)",
          },
          { id: "mce_yy_diemi", off: true },
        ],
        why: "延奏技能【殷殷其雷】——「持有【电髓】的角色**附加异常效应后**，消耗【电髓】并获得全伤害加深25%，持续14秒」" +
          "（`on:\"effectNotice\"` = 真的附加之后；`buff[].off` = 消耗电髓；" +
          "`forChr:[\"{evChr}\"]` = 加深给**事件触发者**，不是漂泊者-导电自己）",
      },
    ],
    note: "本表只放【电髓】的转化规则（v433）。C5 临界共鸣爆伤 / 固有【归枢】等仍在静态 BUFFS（`untilLeave` 窗口）。",
  },

  // ============================================================
  //  穗穗（appfeng 1110）—— v403：共鸣解放【康衢之谣】的山河水境「异常效应层数上限 +3」
  // ------------------------------------------------------------
  //  原文（1110.json 共鸣解放【康衢之谣】）：
  //    「施放时，在场上展开山河水境，持续30秒。山河水境内附近队伍中所有角色获得以下效果：
  //      ·为目标附加【光噪效应】、【聚爆效应】、【霜渐效应】、【风蚀效应】，或造成对应异常效应伤害后，
  //        使目标对应的【异常效应】层数上限增加3层，持续15秒，该效果无法叠加。
  //      ·为目标附加【电磁效应】，或造成对应异常效应伤害后，使目标【电磁效应】和【电磁爆发】的层数上限
  //        增加3层，持续15秒，该效果无法叠加。」
  //  ★ 这是【光噪效应】层数上限的**第二个来源**（74 号 §5 核查：全库 208 武器 / 33 套合鸣 / 65 个角色缓存里，
  //    只有千咲的「【异常效应】+3」与穗穗这一条能抬光噪上限）。
  //  ★ 近似：① 山河水境 30 秒场地窗口未建（穗穗的技能库里**没有【康衢之谣】的伤害条目** → 拿不到可用 code，
  //    强行写 `skill:"r1"` 会成为死引用）→ 按「穗穗在队即视为山河水境存在」近似，与既有 ss_c2_cdm 内联同一口径；
  //    ② 「或造成对应异常效应伤害后」这个触发源只认「附加」（与 ss_c2_cdm 同一条登记）；③ 第三条（消耗虚湮层数 →
  //    湮灭伤害无视防御/抗性）不属上限机制，仍留在 23 号登记。
  // ============================================================
  "穗穗": {
    appfengId: 1110,
    status: "live（v405 迁移批 2a-2：C2「触发异常效应者爆伤+50%」事件驱动声明化 + v403 山河水境上限加成）",
    // ★ v459 M3a：新增 res —— **只为**「固有【近水纳天光】第二段的 25 秒 ICD」记账。
    //   为什么用 res 手记账而不是 `rule.icd`：引擎的 `Mech.pre`（普通 pre 档、非 anyChr）
    //   循环里**没有 icd 分支** —— 只有 preAny / before / after / settle / enter 五档认 `rule.icd`，
    //   写在普通 pre 档上会被静默忽略（v459 实测：`icd:25` 在 e11(t=7)/变1(t=9) 间隔 2 秒时
    //   两击都满额吃到 ⇒ 探针 Δ 与「不排 ICD 的裸上界」逐位相同）。声明侧改用 res 手记账，
    //   与仇远【且从容】`qrIcd`、莫特斐 `mtIcd` 同一套写法（D156 判据同源，不改引擎）。
    //   山河水境仍按「穗穗在队」近似（那两条规则本来就只在她在队时求值），不建标志位。
    res: {
      ssNstgIcd: { label: "近水纳天光·暴击/冷凝 下次可触发时刻", max: 1e9, init: -99,
        note: "原文「每25秒最多触发1次」（1110.json skill[6]）→ 触发时写 t+25；缺省 -99 = 第一击起就能触发" },
    },
    rules: [
      // ★ v405 迁移批 2a-2（64 号 §5 批 2a 的 5505，引擎里最后一条「穗穗」内联）
      //   原文（`_scripts\_appfeng-cache\1110.json` mingzuo C2，逐字）：
      //     「山河水境持续期间，队伍中的角色为目标附加【光噪效应】、【聚爆效应】、【霜渐效应】、
      //       【风蚀效应】或【电磁效应】后，使**触发该效果的角色**暴击伤害提升50%，持续30秒。」
      //   ★★ 为什么不能用静态 BUFFS 的归属判据（67 号 §6-E8 的坑）：
      //     静态条目按「**技能所有者**」归属（`Engine.Buff.isActive` 第 3 步 `chrSame(b.chr, ev.chr)`），
      //     而这条是**事件驱动**：给谁取决于「这一次是谁触发的」（`forChr:[ev.chr]`）。
      //     所以声明侧必须写 `forChr:["{evChr}"]`（`evChr` = 本次事件的角色，v405 新增的通用表达式变量），
      //     引擎 `_writeBuffs` 对 `forChr` 元素做 `{}` 模板求值 —— 归属仍然落在**触发者**身上。
      //   ★ 阶段：`phase:"pre"`。旧内联虽然写在引擎事件循环的中段，但同样在 `Engine.Damage.hit`
      //     **之前**执行（buff 的 start = 触发那一刻）→ 触发者**本次**这一击就吃到 +50%（逐位等价靠这一条）。
      //     若写成 `phase:"after"` 就会晚一次命中，等价性立刻破（C348 的反向自证守着）。
      {
        on: "hit", phase: "pre", anyChr: true, chainMin: 2,
        when: { effAny: ["光噪效应", "聚爆效应", "霜渐效应", "风蚀效应", "电磁效应"] },
        buff: [
          {
            id: "ss_c2_cdm", zone: "cdm", value: 0.50, dur: 30, scope: "team", who: "穗穗",
            forChr: ["{evChr}"],
            name: "穗穗2链·触发异常效应者爆伤+50%(30s)",
          },
        ],
        why: "mingzuo C2 —— 「为目标附加【光噪/聚爆/霜渐/风蚀/电磁效应】后，使触发该效果的角色暴击伤害提升50%，" +
          "持续30秒」。归属 = **事件触发者**（`forChr:[\"{evChr}\"]`），不是穗穗自己、也不是技能所有者。",
      },
      {
        on: "effectNotice", anyChr: true,
        when: { effect: ["光噪效应", "聚爆效应", "霜渐效应", "霜冻效应", "风蚀效应", "电磁效应"] },
        buff: [
          {
            id: "sui_effcap_dyn", zone: "effCap", effect: "{effName}", value: 3, dur: 15, team: true,
            name: "穗穗·山河水境：目标【{effName}】层数上限+3(15s)",
          },
          {
            id: "sui_effcap_burst", if: "effName === '电磁效应'", zone: "effCap", effect: "电磁爆发",
            value: 3, dur: 15, team: true,
            name: "穗穗·山河水境：目标【电磁爆发】层数上限+3(15s)",
          },
        ],
        why: "共鸣解放【康衢之谣】—— 山河水境内「为目标附加【光噪/聚爆/霜渐/风蚀效应】…后，使目标对应的【异常效应】层数上限" +
          "增加3层，持续15秒，该效果无法叠加」＋「为目标附加【电磁效应】…后，使目标【电磁效应】和【电磁爆发】的层数上限" +
          "增加3层」。同一 id 反复刷新 = 「无法叠加」",
      },
      // ------------------------------------------------------------------
      //  ㉞ 固有【近水纳天光】第二段（v459 M3a · 1110.json skill[6] 逐字）
      //     「共鸣技能·醒春潮和变奏技能·泠泠漱玉声**命中目标时**，额外回复18点协奏和13点共鸣能量，
      //       并使**该次攻击**的暴击率提升80%，造成的**冷凝伤害提升240%**。**每25秒最多触发1次**。」
      //  ① 落区（判据同源，不是新口径）：
      //     · 「暴击率提升80%」= `zone:"crit"` **加算**（引擎 `critRate = Math.min(1, 基础 + crit)`，
      //       自然截到 100%，不需要额外的 cap）—— 与秧秧·玄翎 C6「必定暴击」的 `zone:"crit"` 同族。
      //     · 「造成的冷凝伤害提升240%」= 属性名 → `zone:"elem"` + `elemType:"冷凝"`（术语约定 §3.3
      //       「属性伤害加成」族 + v454 B-32 同型先例：秧秧【怀悯】「气动伤害加成提升8%」→ elem/气动）。
      //       ⚠ **不是 `mult`**：原文没有「倍率」二字（v458 M2d 的 A/B 两向判据）。
      //  ② 「该次攻击」= 窗口只有本击：`start:"t" / end:"t"` + `buff[].thisHit:true`
      //     （`nowActive` 在 Mech.pre 之前就快照好了，不标 thisHit 就只从下一击起生效 —— 达妮娅 C6 同形）。
      //  ③ 25 秒 ICD 见上方 `res.ssNstgIcd` 的注释（普通 pre 档不认 `rule.icd`）。
      //  ④ 同一条原文里另外两半**不进本批**（判据与登记见 _work\v459-M3a-穗穗.md §4）：
      //     · 「额外回复18点协奏和13点共鸣能量」= 协奏/共鸣能量在引擎里都没有乘区读者（v459 §1.2 反扫），
      //       按 Wu 判据「不影响任何乘区 buff 就不管」⇒ 不建模；且 +13 共鸣能量唯一的读者
      //       `sxbazm`（「共鸣能量为 0 → 暴击+20%」）方向是**打破**该条件、且它本身尚未接线。
      //     · 前一段「润物被消耗 → 10 层春生 → 每 2 秒消耗 1 层并治疗」= **治疗事件**，属后续批
      //       （派单明写「治疗事件属后续批」；它需要「角色登场」「润物 25 秒 ICD」「当前生命 < 上限」
      //        三个原语，缺一不可 ⇒ 登记 98 号 §21，本批不做）。
      {
        on: "hit", phase: "pre", when: { skills: ["e11", "变1"] }, if: "t >= res.ssNstgIcd",
        set: { ssNstgIcd: "t + 25" },
        buff: [
          {
            id: "ss_pass_crit_dyn", zone: "crit", value: 0.80, start: "t", end: "t", thisHit: true,
            forChr: ["穗穗"], name: "穗穗固有·近水纳天光 该次攻击暴击率+80%",
          },
          {
            id: "ss_pass_ice_dyn", zone: "elem", elemType: "冷凝", value: 2.40, start: "t", end: "t", thisHit: true,
            forChr: ["穗穗"], name: "穗穗固有·近水纳天光 该次攻击冷凝伤害+240%",
          },
        ],
        why: "1110.json skill[6] 固有【近水纳天光】——「共鸣技能·醒春潮和变奏技能·泠泠漱玉声命中目标时，"
          + "…使该次攻击的暴击率提升80%，造成的冷凝伤害提升240%。每25秒最多触发1次」。"
          + "`thisHit` = 只作用于本击；`res.ssNstgIcd` = 原文那 25 秒（普通 pre 档不认 `rule.icd`）。"
          + "★ 只挂 e11（醒春潮）/ 变1（泠泠漱玉声）两条技能 —— 原文点名的就是这两条。",
      },
    ],
    note: "★ 这条是 74 号 §5「光噪上限来源核查」的落地：光噪上限 = 基础 10 + 千咲 3（全异常效应）+ 穗穗 3（对应效应）。" +
      "山河水境窗口按「在队近似」（技能库无该技能 code，写死会成死亡引用）。" +
      "★ v405 迁移批 2a-2：C2（触发异常效应者爆伤 +50%/30s）已从引擎内联搬进本表（第 1 条规则），" +
      "穗穗进 `migrate-fingerprint` 的 `LEGACY_GONE`（回退只能 git revert）。" +
      "★ v459 M3a（M2 范围盘点 B-33）：固有【近水纳天光】第二段接线（第 3 条规则 = ㉞）——" +
      "「该次攻击暴击率 +80% / 冷凝伤害 +240%，每 25 秒最多触发 1 次」；" +
      "同一条原文的另外两半（+18 协奏 / +13 共鸣能量、春生治疗）分别因「0 乘区读者」与「属治疗事件后续批」未接，" +
      "见 `_work\\v459-M3a-穗穗.md` §4 与 98 号 §21。",
  },

  // ============================================================
  //  露帕（appfeng 1207）—— v409 迁移批 3a：【追猎】/【荣光】的「队伍向」两处
  // ------------------------------------------------------------
  //  原文依据（`_scripts\_appfeng-cache\1207.json` → 共鸣解放·荣光欢酣于火 的 `skillInfo` + 固有【胜利为我呼嚎】）：
  //    · 追猎：持有【追猎】的角色攻击提升 6%；攻击怒涛级或海啸级目标时热熔伤害加成提升 10%；
  //            **队伍中热熔属性角色达到 3 名时，该热熔伤害加成额外增加 10%**；
  //            队伍中登场角色施放变奏技能时强化追猎（攻击提升额外 +6%，上限 18%）
  //    · 荣光：队伍中的角色攻击时无视 3% 热熔抗性，**队伍中每有一名除露帕外的热熔属性角色 +3%（上限 9%）**，
  //            队伍中热熔属性角色达到 3 名时额外 +6%；mingzuo C3 —— 荣光替换为「无视 15% 热熔抗性」
  //  ★ 本批收的就是这两处「队伍构成 − 自己」：
  //      `fireN`（队伍热熔人数，含露帕）→ `team.countOf('热熔')`
  //      `fireN - 1`（**除露帕外**的热熔人数）→ `team.countOf('热熔', self)`
  //    统一走 v409 新增的通用原语 `team.*`（26 号 §4.19 D64），引擎里不再出现露帕的机制分支。
  //  ★ 阶段/顺序：`phase:"after"` + 除「r01 开窗」外全部 `anyChr:true` ——
  //     旧内联那段写在 `nowActive` 快照之后、`Engine.Damage.hit` 之前，且**没有角色判断**
  //     （队友的事件也要刷新/撤销这两条队伍 buff）→ 声明侧必须跨角色跑，否则队友事件时 buff 不刷新。
  //     「r01 开窗」保留非跨角色（只有露帕施放 r01 才开窗）。
  //  等价证据：指纹 3 链 × 17 行 = 51 行 0 差异（`--legacy on` 迁前存档 vs 删后声明侧，见 81 号 §3）。
  // ============================================================
  "露帕": {
    appfengId: 1207,
    status: "live（v409 迁移批 3a：追猎/荣光整段声明化，「队伍里除露帕外的热熔角色人数」走 team.countOf）",
    res: {
      huntStart: { label: "追猎起点", max: 1e9, init: 0,
        note: "施放共鸣解放·荣光欢酣于火（r01）的时刻（两条追猎 buff 的 start）；时间戳，max 只是契约占位" },
      huntUntil: { label: "追猎截止", max: 1e9, init: -1, note: "= r01 时刻 + 35；-1 = 窗口未开（旧内联的初值）" },
      huntLv: { label: "追猎强化", max: 3, init: 0,
        note: "队伍中登场角色每次施放变奏技能 +1（上限 3）→ 攻击 +6%/+12%/+18%/+24%" },
      rongUntil: { label: "荣光截止", max: 1e9, init: -1, note: "= r01 时刻 + 35；3 链起荣光被 C3 替换 → 整条不生效" },
    },
    rules: [
      // ---------- ① r01：开 35 秒窗（追猎 + 荣光）----------
      {
        on: "hit", phase: "after", when: { skill: "r01" },
        set: { huntStart: "t", huntUntil: "t + 35", rongUntil: "t + 35", huntLv: 0 },
        why: "共鸣解放·荣光欢酣于火「施放后获得【追猎】与【荣光】，持续35秒」；"
          + "非 anyChr = 只有露帕自己施放 r01 才开窗（队友的 r01 是别人的技能，不能开她的窗）",
      },
      // ---------- ② 变奏强化追猎：任何角色施放变奏技能 +1（上限 3）----------
      {
        on: "hit", phase: "after", anyChr: true, when: { stype: "变奏" },
        if: "t <= res.huntUntil && res.huntLv < 3", gain: { huntLv: 1 },
        why: "「队伍中登场角色施放变奏技能时强化追猎，攻击提升额外 +6%，上限 18%」——"
          + "旧内联没有角色判断（队友的变奏也算），故本规则跨角色",
      },
      // ---------- ③④ 两条追猎 buff（窗口内写、窗口外撤销）----------
      {
        on: "hit", phase: "after", anyChr: true, if: "t <= res.huntUntil",
        buff: [
          {
            id: "lp_hunt_atk", zone: "atk", value: "0.06 + 0.06 * res.huntLv",
            start: "res.huntStart", end: "res.huntUntil", team: true, scope: "team", who: "露帕",
            name: "{'追猎·攻击+' + (6 + 6 * res.huntLv) + '%' + (res.huntLv ? '（变奏强化×' + res.huntLv + '）' : '')}",
          },
          {
            id: "lp_hunt_elem", zone: "elem", elemType: "热熔",
            // ★ v430 未建模批 2：原文那两段热熔加成都挂在「攻击**怒涛级或海啸级**目标时」——
            //   旧实现没有目标字段，按「目标就是怒涛/海啸级」常驻（= 只算 `0.10 + 额外 0.10`）。
            //   现在由轴级输入 `targetTier` 判（`DATA_AXIS_FIELDS._axis`，默认 1 = 怒涛/海啸 = 旧口径一位不动）；
            //   选「其他」时这两段**一起**归 0（原文「无法叠加」是同一句里的限定）。
            value: "axisVal('targetTier') ? (0.10 + ((team.countOf('热熔') >= 3 || chain >= 3) ? 0.10 : 0)) : 0",
            start: "res.huntStart", end: "res.huntUntil", team: true, scope: "team", who: "露帕",
            name: "追猎·热熔+{axisVal('targetTier') ? (10 + ((team.countOf('热熔') >= 3 || chain >= 3) ? 10 : 0)) : 0}%（怒涛/海啸级目标）",
          },
        ],
        why: "原文「持有【追猎】的角色攻击提升6%；…热熔伤害加成提升10%，队伍中热熔属性角色达到 3 名时额外增加 10%」；"
          + "C3「追猎额外效果不再需要 3 名热熔」→ 表达式里的 `chain >= 3`；"
          + "★ v430：原文那两段都挂在「攻击**怒涛级或海啸级**目标时」→ 现在由轴级输入 `targetTier` 判"
          + "（`DATA_AXIS_FIELDS._axis`，默认「是」= 旧口径一位不动；选「其他」→ 两段一起归 0）",
      },
      {
        on: "hit", phase: "after", anyChr: true, if: "!(t <= res.huntUntil)",
        buff: [{ id: "lp_hunt_atk", off: true }, { id: "lp_hunt_elem", off: true }],
        why: "窗口外撤销两条追猎 buff（= 旧内联的 `else buffMap.delete(...)`；`off` 是 v400 的撤销原语）",
      },
      // ---------- ⑤⑥ 荣光（3 链起整条被 C3 替换 → 只走撤销）----------
      {
        on: "hit", phase: "after", anyChr: true, if: "chain < 3 && t <= res.rongUntil",
        buff: [{
          id: "lp_rong_res", zone: "res", elemType: "热熔",
          value: "-(Math.min(0.09, 0.03 + 0.03 * team.countOf('热熔', self)) + (team.countOf('热熔') >= 3 ? 0.06 : 0))",
          start: "res.huntStart", end: "res.rongUntil", team: true, scope: "team", who: "露帕",
          name: "荣光·无视{Math.round((Math.min(0.09, 0.03 + 0.03 * team.countOf('热熔', self)) + (team.countOf('热熔') >= 3 ? 0.06 : 0)) * 1000) / 10}%热熔抗（热熔角色{team.countOf('热熔')}名）",
        }],
        why: "原文「队伍中的角色攻击时无视3%热熔抗性，队伍中每有一名**除露帕外**的热熔属性角色 +3%（上限 9%），"
          + "队伍中热熔属性角色达到 3 名时额外 +6%」→ `team.countOf('热熔', self)` = 除声明者外的热熔人数；"
          + "封顶写在百分比上（原文「上限为9%」），不按人数封顶（v377 已改正）",
      },
      {
        on: "hit", phase: "after", anyChr: true, if: "chain >= 3 || t > res.rongUntil",
        buff: [{ id: "lp_rong_res", off: true }],
        why: "3 链（C3「荣光替换为无视15%热熔抗性」）或窗口外 → 撤销荣光（= 旧内联的 else 分支）",
      },
    ],
    note: "★ 留下不迁的两件事（都是跨系统，不是角色特例）：" +
      "① ~~「怒涛级/海啸级目标」判据引擎没有字段~~ → **v430 已由轴级输入 `targetTier` 接上**（`DATA_AXIS_FIELDS._axis`；" +
      "同一条原文判据在**清宵**（对怒涛/海啸级附加【集谐·干涉】时额外 +1 层【心识锁定】）与**露西**（对怒涛/海啸级造成伤害附加【傀儡标记】）" +
      "身上也出现，但那两条**本批没接**：接上会让它们默认多一层/多一层标记 → 与「默认值等于现状」冲突，已登记 103 号 §9.4 待办）；" +
      "② 荣光「队伍中的角色攻击时无视3%热熔抗性」中的 3% 基线已含在上面的公式里（v377 口径），无独立通路。" +
      "★ 回退：露帕已进 `migrate-fingerprint` 的 `LEGACY_GONE`，`FEATURES.legacyRoleBranches` 里写 true 只是关掉声明侧，不会回到旧内联 → 回退只能 git revert。",
  },

  // ============================================================
  //  景燃（appfeng 1312 → `_scripts\_appfeng-cache\1212.json`）—— v414 迁移批 3f
  //  原语：**`panel.*`**（表达式里的面板快照；见引擎 `_PANEL_CTX` 的注释与 26 号 §4.24 D87）
  //  ★ 迁的是什么：`Engine.Damage.hit` 里那段 `if (chrCN(chr) === "景燃")`（旧内联 4489 行区）
  //    · 共鸣回路【阳变阴合】「每 1000 点生命上限 +36 攻击（上限 1800）」= 阳变阴合的常态口径
  //    · mingzuo C3【阴阳交错】「施放共鸣解放【万鬼同葬】后的 15 秒内，【阳变阴合】替换为【阴阳交错】：
    //      每 1000 点生命上限 +50 攻击（上限 2500）」= 同一条换算的**窗口版**
    //    · 固有【幽而复明】「每 1000 点生命上限 +1.5% 热熔伤害加成（上限 75%）」
    //    · mingzuo C2【命火】「施放重击·劫魄/踏罡时，每 1000 点生命上限增加伤害倍率（最多计入 25000 点）」
  //      —— 用户 2026-11-15 选定的口径：**每 1000 点都算、最多 25 个单位**（z01/z11 的 mult 就是「每 1000」
  //      的单价，实际倍率 = 单价 × 单位数）；门槛 = 轴行「资源」列 > 0（= 处于荧惑且【命火】≠0）
  //  ★ 为什么用 `beforeHit` 而不是 `before` + `res`：`before` 读的是**命中前快照**（token.snap），
  //    而 C3 的窗口是**本事件**（r1 自己那一击就要吃 +50 口径）写进去的 → 快照读不到（会差 1 行）。
  //  ★ 与 `DATA_MODS` 的分工：MODS 只吃 `when`/`add`，读不到 panel（它是 hit 内联的老形态）；
  //    这里要「面板值 + 实时资源窗口」两件，所以写进 DATA_STATES 的 beforeHit 档。
  // ============================================================
  "景燃": {
    appfengId: 1312,
    status: "live（v414 迁移批 3f，旧内联已物理删除；`panel.*` 原语的首个用户）",
    res: {
      yinYangUntil: { label: "阴阳交错截止时刻", max: 1e9, init: -1, note: "C3：施放 r1 后 t+15（未施放时 -1 → 走阳变阴合口径）" },
      // ★ v431 批 1c（103 号 A41）：C6【万鬼同行】的两本账
      whUntil: { label: "万鬼同行截止时刻", max: 1e9, init: -1,
        note: "进荧惑（施放万鬼同葬 r1）→ t+15；施放万鬼同葬 / 荧惑结束 → 移除并重置召唤次数（原文 C6）" },
      whN: { label: "万鬼同行已召唤次数", max: 8, init: 0, note: "原文「最多以此方式召唤8次」" },
      whLast: { label: "上次召唤时刻", max: 1e9, init: -99, note: "原文「间隔为1秒」" },
    },
    rules: [
      {
        // ① C3 开窗：施放共鸣解放·万鬼同葬（r1）→ 15 秒内【阳变阴合】替换为【阴阳交错】
        //   ★★★ v456（M2a 链门族回扫）：这条**必须挂 `chainMin: 3`**（「数值接了 ≠ 条件也接了」，26 号 D201）。
        //   原文（`_scripts\_appfeng-cache\1212.json` mingzuo[2]【乾道变化，各正性命】= C3）三段逐字：
        //     「景燃施放重击·劫魄或重击·踏罡时，获得5点【鬼护】。」
        //     「景燃施放共鸣解放·万鬼同葬后，阳变阴合替换为阴阳交错，持续15秒。」
        //     「阴阳交错 景燃基于生命上限获得额外攻击：景燃每1000点生命上限获得50点攻击，上限2500。」
        //   整段都挂在 C3 底下 ⇒ 2 链及以下**不该**进【阴阳交错】窗口。改前实测（`.jxai\tmp\v456\probe-impact.mjs`）：
        //   链 0/1/2 照进窗口、照吃 `min(2500, 50 * 生命/1000)`（固定攻击 50/1000 而不是本体的 36/1000）
        //   ⇒ `rotation/景燃@c0` 703,235.5018 → 653,502.8329（**Δ −49,732.6690 / −7.072%**）、@c1 同额、@c3/@c6 逐位不变。
        //   ★ 只补这一条就够，**不要**把链门挂到 ②：② 靠 `if: t < res.yinYangUntil` 判窗口，窗口打不开 ⇒ ② 自动不成立；
        //     而 ② 的 `add.elem` 是**固有【幽而复明】**（每 1000 生命 +1.5% 热熔，原文无链限制），
        //     它在 ③ 的「窗口外」分支里同样给 —— 挂到 ② 上会把固有一起挡掉 = 反向少算（D182② 同族一起扫的理由）。
        //   常驻断言 **C474** 成对守（链 2 无 50/1000、链 3 有 50/1000，链号写在断言体里）。
        on: "hit", phase: "pre", chainMin: 3, when: { skill: "r1" },
        set: { yinYangUntil: "t + 15" },
        why: "mingzuo C3【阴阳交错】——「施放共鸣解放【万鬼同葬】后的 15 秒内，【阳变阴合】替换为【阴阳交错】」" +
          "；C3 条款 → 3 链起才有（v456 补链数门）",
      },
      {
        // ② 窗口内：每 1000 生命上限 +50 攻击（上限 2500）+ 固有【幽而复明】每 1000 生命 +1.5% 热熔（上限 75%）
        on: "hit", phase: "beforeHit", if: "t < res.yinYangUntil",
        add: { fixAtk: "min(2500, 50 * (panel.life / 1000))", elem: "min(0.75, 0.015 * (panel.life / 1000))" },
        why: "mingzuo C3【阴阳交错】「每1000点生命上限增加50点攻击，上限2500点」＋ 固有【幽而复明】" +
          "「每1000点生命上限增加1.5%热熔伤害加成，上限75%」（两条在旧内联里是同一段代码，窗口只切第一项）",
      },
      {
        // ③ 窗口外（含从未施放）：【阳变阴合】每 1000 生命上限 +36 攻击（上限 1800）+ 同一条固有
        on: "hit", phase: "beforeHit", if: "!(t < res.yinYangUntil)",
        add: { fixAtk: "min(1800, 36 * (panel.life / 1000))", elem: "min(0.75, 0.015 * (panel.life / 1000))" },
        why: "共鸣回路【阳变阴合】——「每1000点生命上限增加36点攻击，上限1800点」＋ 固有【幽而复明】（同 ②）",
      },
      {
        // ④ C2【命火】：z01（重击·劫魄）/ z11（重击·踏罡）的 mult 是「每 1000 生命」的单价，
        //    实际倍率 = 单价 × min(25, 生命/1000) → 用 `mult`（整体 ×(1+x)）写成「×单位数」，与旧的
        //    `multAdd += sd.mult * (单位数 − 1)` 逐位等价（mult = sd.mult×(1 + 单位数−1) = sd.mult×单位数）。
        on: "hit", phase: "beforeHit", when: { skills: ["z01", "z11"] }, if: "resCol > 0",
        add: { mult: "min(25, panel.life / 1000) - 1" },
        why: "mingzuo C2【命火】——「若景燃处于荧惑状态且【命火】不为0时，施放重击·劫魄或踏罡消耗25点【命火】，" +
          "并使本次伤害倍率基于生命上限增加：景燃自身生命上限大于25000点时，每超过1000点生命上限增加伤害倍率，" +
          "最多计入25000点生命上限」→ 用户 2026-11-15 选定口径「每 1000 点生命都算、最多 25 个单位」；" +
          "门槛用轴行「资源」列 > 0（= 处于荧惑且【命火】≠0，与爱弥斯 C1 同款入口）",
      },
      // ---------- v431 未建模批 1c（103 号 A41）：C6【万鬼同行】----------
      //   原文（`_scripts\_appfeng-cache\1212.json` mingzuo C6 逐字）——
      //   「进入荧惑状态后，景燃获得万鬼同行，持续15秒。万鬼同行持续期间，若景燃为队伍中登场角色，
      //     景燃造成伤害时，召唤魑魅魍魉攻击目标，对目标造成热熔伤害，本次伤害为重击伤害。
      //     此方式召唤魑魅魍魉**间隔为1秒，最多以此方式召唤8次**，满足任一下述条件时，移除万鬼同行并
      //     重置魑魅魍魉的召唤次数。·施放共鸣解放·万鬼同葬时。·荧惑持续时间结束或被移除时。」
      //   ★ 荧惑状态 = 施放共鸣解放·万鬼同葬（r1）后 15 秒（1212.json skill[3]「进入荧惑状态，持续15秒」）
      //     → res.whUntil = t+15；r1 同时「移除万鬼同行并重置次数」，所以开窗与重置是同一刻。
      //   ★ 伤害条借 `z21`（魑魅魍魉伤害，83.51%，伤害类型 = 重击、属性 = 热熔 —— 与原文「本次伤害为重击伤害」一致）；
      //     C6 的「魑魅魍魉伤害倍率 +80%」仍是静态条目 jr_c6_mult（mult 加算，会照吃到这一击上）。
      //   ★ 「若景燃为队伍中登场角色」= **在队近似**（登场位原语未做，98 号 ㉑ 同族；登记报告 §7）。
      {
        on: "hit", phase: "after", when: { skill: "r1" },
        set: { whUntil: "t + 15", whN: 0, whLast: -99 },
        why: "1212.json skill[3]「进入荧惑状态，持续15秒」＋ C6「施放共鸣解放·万鬼同葬时移除万鬼同行并重置召唤次数」",
      },
      {
        on: "hit", phase: "after", chainMin: 6,
        if: "t <= res.whUntil && res.whN < 8 && (t - res.whLast) >= 1 && mainMult > 0",
        append: { skill: "z21", times: 1, tag: "景燃6·魑魅魍魉(万鬼同行)" },
        set: { whN: "res.whN + 1", whLast: "t" },
        why: "mingzuo C6「万鬼同行持续期间…景燃造成伤害时，召唤魑魅魍魉攻击目标…间隔为1秒，最多以此方式召唤8次」",
      },
    ],
    note: "★ 留在引擎的：无（本批把两处内联全部搬净）。四链【踏焰而行】的护盾门 / 画地护盾走静态 BUFFS 与 CHARS.shieldOnHit。" +
      "★ v431 未建模批 1c（103 号 A41）：C6【万鬼同行】已接线（本表后两条规则：r1 开 15 秒窗 + 每次造成伤害召唤 1 次，"
      + "间隔 1 秒 / 上限 8 次，伤害条 = z21 魑魅魍魉 83.51%）。" +
      "★ 仍未建模：【荧惑】本体那条「重击·劫魄/踏罡造成伤害时召唤魑魅魍魉，每次重击仅 1 次」（1212.json skill[3] 荧惑段）—— "
      + "它和 C6 的万鬼同行是两条不同来源，本批只做 C6（103 号 A41 的范围）；本体那条要「按技能去重」的记账，登记报告 §7。" +
      "★ 回退：景燃已进 `migrate-fingerprint` 的 `LEGACY_GONE`，`FEATURES.legacyRoleBranches` 写 true 只是关掉声明侧 → 回退只能 git revert。",
  },

  // ============================================================
  //  卜灵（appfeng 1307）—— v414 迁移批 3f
  //  原语：**`tick`**（规则级：窗口内「每 N 秒触发一次」，靠**别的事件**把欠账补齐；见 26 号 §4.24 D90）
  //  ★ 迁的是什么（旧内联 3 段，全部在事件循环里、`TL.applyEffects` 之后）：
  //    ① e11 → 生成【五雷荡煞阵】：窗口 24 秒、每 2 秒一跳
  //    ② C5「阵生成时立即附加 6 层【电磁效应】」
  //    ③ 变1 固有【我名地上仙】「+4 层【电磁效应】，每 10 秒 1 次」
  //    ④ 雷法·一气初动 → 两仪交泰 → 三才合一（队伍变奏技能进一段，6 链 25%→50%）
  //  ★ 与 `repeat` 的分界（这是本批最该写清的一条）：
  //    · `repeat` = 按**施放时刻**固定排程（第 k 跳 = t + start + interval×k）→ 蚀域 / 白芷频隙回响；
  //    · `tick` = 没有独立时钟，**靠别的事件补齐欠账**：一次事件可能补 0~N 跳，跳的时刻 = 补齐时刻（近似），
  //      段数精确。旧实现就是「按事件时刻补齐欠账」，换不成绩 `repeat` 的固定排程（换了会改指纹的每一行时刻）。
  //  ★ 原文（1307.json，逐字）：e11 desc「攻击目标，造成导电伤害，并在目标位置生成【五雷荡煞阵】，
  //    每2秒对范围内所有目标造成导电伤害，并添加2层【电磁效应】，持续24秒。【五雷荡煞阵】持续期间，
  //    队伍中的角色获得【雷法·一气初动】状态。·【雷法·一气初动】状态持续期间，队伍中的角色施放变奏技能后，
  //    【雷法·一气初动】替换为【雷法·两仪交泰】。·【雷法·两仪交泰】状态持续期间，使队伍中登场的角色共鸣技能
  //    伤害加成提升10%。队伍中的角色施放变奏技能后，【雷法·两仪交泰】替换为【雷法·三才合一】。
  //    ·【雷法·三才合一】状态持续期间，使队伍中登场的角色共鸣技能伤害加成提升25%。」
  //    mingzuo C5「【五雷荡煞阵】生成时，立即对范围内所有目标附加6层【电磁效应】」
  //    mingzuo C6「【雷法·三才合一】的共鸣技能伤害加成提升至50%」
  //    固有【我名地上仙】「变奏技能·召劾鬼神造成伤害时为目标附加4层【电磁效应】，该效果每10秒可生效1次」
  //  ★ 顺序纪律（与旧内联逐行同序，写在同一个 rules 数组里 ⇒ 按序执行）：
  //    ① e11 开窗 → ② C5 立刻 +6 → ③ tick 补齐 → ④ 变1 固有 +4（10 秒 ICD）→ ⑤ 变奏进段 → ⑥ 写三才 buff → ⑦ 撤销
  // ============================================================
  "卜灵": {
    appfengId: 1307,
    status: "live（v414 迁移批 3f，旧内联 3 段已物理删除；`tick` 原语的首个用户）",
    res: {
      stage: { label: "雷法段位", max: 3, init: 0, note: "0 = 没阵；1 = 一气初动；2 = 两仪交泰；3 = 三才合一（原文三段递进）" },
      zhenStart: { label: "五雷荡煞阵生成时刻", max: 1e9, init: -1 },
      zhenUntil: { label: "五雷荡煞阵截止时刻", max: 1e9, init: -1, note: "e11 施放 → t+24（原文「持续24秒」）" },
      zhenLast: { label: "上次补齐时刻", max: 1e9, init: -1, note: "`tick` 原语写回：每补齐 n 跳后 = t − (t−last) % every" },
      // ★ v429 未建模批 1b（103 号 A56）：【少阴】/【少阳】两枚卦象（阴阳相生 = 两枚齐 → 飞雷诀·归一）
      shaoyang: { label: "少阳", flag: true, init: false, note: "重击·山雷颐 z01 / 重击·雷山小过 z11 后获得" },
      shaoyin: { label: "少阴", flag: true, init: false, note: "重击·艮为山 / 重击·震为雷 后获得 —— ★ 这两条是**治疗型重击**，技能库里没有伤害条目 → 只能轴行「前置」手填" },
    },
    rules: [
      // ---------- v429 ① 少阳获取（原文逐字：山雷颐 / 雷山小过 后获得）----------
      {
        on: "hit", phase: "after", when: { skills: ["z01", "z11"] }, set: { shaoyang: true },
        why: "【少阳】/【少阴】获取规则 ——「释放重击·山雷颐或重击·雷山小过后获得【少阳】」"
          + "（z01 = 山雷颐 / z11 = 雷山小过，各 1 枚；原文没写数量，按 1 枚 —— 门槛只判「有没有」）",
      },
      // ---------- v429 ② 阴阳相生的手填入口（少阴的来源技能不在技能库里）----------
      //   轴行「前置」填 ≥2 = 认为两枚都在（两枚齐 → 飞雷诀·归一 可放）；与 `res_gain_manual` 同一口径。
      //   ★ 引擎的 `manual` 档**不执行 `if`**（`Mech.manual` 只跑 `_match` + `_steps`）→ 条件写在 `set` 表达式里，
      //     并且用 `|| res.x` 保留 z01/z11 已经给过的少阳（否则填 0 会把已有的少阳清掉）。
      //   ★ 引擎**不拦施放**：轴里排了 e11（飞雷诀·归一）就打它，本表只做「两枚齐」的记账/展示。
      {
        on: "manual",
        set: { shaoyin: "res.shaoyin || pre >= 2", shaoyang: "res.shaoyang || pre >= 2" },
        why: "【少阴】/【少阳】——「拥有【少阴】和【少阳】时，卜灵进入【阴阳相生】状态，"
          + "共鸣解放·飞雷诀替换为共鸣解放·飞雷诀·归一」；★ 少阴的两个来源（重击·艮为山 / 重击·震为雷）"
          + "都是**治疗型重击**、技能库里没有伤害条目 → 只能在「前置」里手填（不给原文没有的数）",
      },
      {
        // ① e11 生成阵：段位 1 / 窗口 24 秒 / 补齐起点 = 施放时刻
        on: "hit", phase: "afterEffects", when: { skill: "e11" },
        set: { stage: 1, zhenStart: "t", zhenUntil: "t + 24", zhenLast: "t" },
        why: "共鸣解放·飞雷诀·归一（e11 desc）——「在目标位置生成【五雷荡煞阵】…持续24秒」；段位回到【雷法·一气初动】",
      },
      {
        // ② C5：阵生成时立即 +6 层【电磁效应】（与阵本体每 2 秒 +2 是两条来源，别合并）
        on: "hit", phase: "afterEffects", when: { skill: "e11" }, chainMin: 5,
        target: { name: "电磁效应", add: 6, effect: true, log: { from: "卜灵C5·阵生成" } },
        why: "mingzuo C5【五雷荡煞阵】——「【五雷荡煞阵】生成时，立即对范围内所有目标附加6层【电磁效应】」",
      },
      {
        // ③ 阵本体：每 2 秒一跳（伤害 + 2 层电磁效应），窗口 24 秒；自动派生命中不推进
        //    ★ anyChr:true —— 旧内联的 tick 块**没有角色判断**（队友的事件也推动阵），必须保留这一口径
        //      （C52 的「今汐 变1 ×2 → 两仪交泰/三才合一」就是这条路）。
        on: "hit", phase: "afterEffects", anyChr: true, if: "res.zhenUntil > 0",
        tick: {
          every: 2, untilRes: "zhenUntil", lastRes: "zhenLast", skipAuto: true,
          effect: { name: "电磁效应", per: 2, log: { from: "五雷荡煞阵" } },
          hit: { skill: "e21", tag: "blZhen", note: "五雷荡煞阵" },
        },
        why: "e11 desc ——「每2秒对范围内所有目标造成导电伤害，并添加2层【电磁效应】，持续24秒」；" +
          "每跳的伤害用 e21「五雷荡煞阵持续伤害」（skillInfo Lv10 19.89%），记在**补齐时刻**（时刻近似、段数精确）",
      },
      {
        // ④ 固有【我名地上仙】：变1 造成伤害时 +4 层【电磁效应】，每 10 秒 1 次
        on: "hit", phase: "afterEffects", when: { skill: "变1" }, icd: 10,
        target: { name: "电磁效应", add: 4, effect: true, log: { from: "卜灵固有·我名地上仙" } },
        why: "固有【我名地上仙】（1307.json skill）——「变奏技能·召劾鬼神造成伤害时为目标附加4层【电磁效应】，该效果每10秒可生效1次」",
      },
      {
        // ⑤ 队伍施放变奏技能 → 阵内进一段（一气初动 → 两仪交泰 → 三才合一），最多 3 段
        on: "hit", phase: "afterEffects", anyChr: true, when: { stype: "变奏" },
        if: "res.stage > 0 && res.stage < 3 && t <= res.zhenUntil",
        gain: { stage: 1 },
        why: "e11 desc ——「队伍中的角色施放变奏技能后，【雷法·一气初动】替换为【雷法·两仪交泰】…" +
          "【雷法·两仪交泰】替换为【雷法·三才合一】」（不要求不同角色、不消耗资源，一次变奏进一段）",
      },
      {
        // ⑥ 段位 ≥2 → 队伍登场角色「共鸣技能伤害加成」+10%（两仪交泰）/ +25%（三才合一，6 链 50%）
        on: "hit", phase: "afterEffects", anyChr: true, if: "res.stage >= 2 && t <= res.zhenUntil",
        buff: [{
          id: "bl_sanji", zone: "skill", skillTypes: ["共鸣技能"],
          value: "res.stage >= 3 ? (chain >= 6 ? 0.50 : 0.25) : 0.10",
          start: "res.zhenStart", end: "res.zhenUntil", team: true, scope: "onfield",
          name: "雷法·{res.stage >= 3 ? '三才合一' : '两仪交泰'} 共鸣技能+{((res.stage >= 3 ? (chain >= 6 ? 0.50 : 0.25) : 0.10) * 100)}%",
        }],
        why: "e11 desc ——「【雷法·两仪交泰】…使队伍中登场的角色共鸣技能伤害加成提升10%」＋" +
          "「【雷法·三才合一】…提升25%」＋ mingzuo C6「【雷法·三才合一】的共鸣技能伤害加成提升至50%」",
      },
      {
        // ⑦ 条件不成立 → 撤销（= 旧内联的 `else if (buffMap.has("bl_sanji")) buffMap.delete(...)`）
        on: "hit", phase: "afterEffects", anyChr: true, if: "!(res.stage >= 2 && t <= res.zhenUntil)",
        buff: [{ id: "bl_sanji", off: true }],
        why: "段位掉出 2 段或窗口过期 → 撤销「雷法」那条队伍 buff（旧内联的 else 分支）",
      },
    ],
    note: "★ 未建模（23 号登记）：【少阴】/【少阳】两个资源（r1 飞雷诀 → e11 飞雷诀·归一 的前置），" +
      "旧实现也没有建模（轴里直接点 e11），本批照旧。" +
      "★ 6 链「三才合一 50%」走的是 `chain >= 6 ? 0.50 : 0.25`（C52 守）。" +
      "★ 回退：卜灵已进 `migrate-fingerprint` 的 `LEGACY_GONE`，`FEATURES.legacyRoleBranches` 写 true 只是关掉声明侧 → 回退只能 git revert。",
  },

  // ============================================================
  //  釉瑚（appfeng 1106）—— v414 迁移批 3f
  //  原语：**`seq`**（序列窗口：`DATA_STATES.<角色>.seq = { 名单: { max: N } }` + 规则里的
  //        `seqPush` / `seqClear`，表达式里读 `seq.n / seq.max / seq.pairs / seq.count(x)`；见 26 号 §4.24 D88）
  //  ★ 迁的是什么（旧内联 6721 行区）：吉兆组合 —— 最近 4 次 e02~e05 的**序列判定**：
  //      max=4 → 合说·联珠 1.75 ｜ max=3 → 联珠 1.75 ｜ 只有一组两同 → 对偶 0.70 ｜
  //      两组两同（双关）或四个全不同 → **不给**（并把上一条撤掉）；2 链「额外生效一次」= 值 ×2；
  //      诗中物 e11 施放后清空序列。buff 只对 e11 生效（onlySkills）。
  //  ★ 原文：e11「诗中物」为「使用最近演奏过的4个吉兆的组合效果」；C2「组合效果额外生效一次」。
  //  ★ 为什么必须新开一个原语：`res` 只能存数字，存不了「最近 N 次技能的序列」（64 号 §3.5）。
  //    第二个潜在用户：守岸人【星域】三段的段位递进（「浅析星域持续期间，当队伍中的角色使用变奏技能时
  //    进入深潜星域」——本质也是「窗口内的事件序列」，用 `seq.n` 直接读段位），本批不做（2d 批）。
  // ============================================================
  "釉瑚": {
    appfengId: 1106,
    status: "live（v414 迁移批 3f，旧内联 `yhState` 已物理删除；`seq` 原语的首个用户）",
    res: {},
    seq: { charms: { max: 4, note: "最近 4 次吉兆（e02 编钟 / e03 如意 / e04 鼎 / e05 面具）" } },
    // ★ v432 未建模批 3（103 号 A67 · 层数族）：C6【霁青】
    //   原文（1106.json mingzuo C6，逐字）：「施放共鸣技能奇珍赏时，获得1层霁青效果，最多可叠加4层，持续7秒，
    //     每层霁青使釉瑚的暴击伤害提升15%。」（奇珍赏 = 编钟/如意/鼎/面具 四条 e02~e05）
    //   ★ 改前：`ch__6_cdm_70` 静态 +60%（= 15%×4 满层）—— 第一次奇珍赏就吃满 4 层。
    stack: {
      霁青: {
        label: "C6·霁青层数", max: "chain >= 6 ? 4 : 0", dur: 7, decay: "refresh",
        buff: [{ id: "ch__6_cdm_70", zone: "cdm", per: 0.15,
          name: "釉瑚6链·霁青{res.霁青}层 爆伤+{15*res.霁青}%（7s）" }],
        note: "C6：施放共鸣技能·奇珍赏（e02/e03/e04/e05）→ +1 层（≤4），每层爆伤 +15%，7 秒",
      },
    },
    rules: [
      {
        // ★ v432：C6 霁青的获取（放在最前面，与「入栈」互不影响）
        on: "hit", phase: "pre", chainMin: 6, when: { skills: ["e02", "e03", "e04", "e05"] }, gain: { 霁青: 1 },
        why: "mingzuo C6 ——「施放共鸣技能奇珍赏时，获得1层霁青效果，最多可叠加4层，持续7秒，"
          + "每层霁青使釉瑚的暴击伤害提升15%」（奇珍赏 = 编钟/如意/鼎/面具 四条 e02~e05）",
      },
      {
        // ① 入栈：施放任一吉兆技能 → 推进序列（超过 4 条挤掉最旧的）
        on: "hit", phase: "afterEffects", when: { skills: ["e02", "e03", "e04", "e05"] },
        seqPush: { list: "charms", value: "code" },
        why: "诗中物 e11 ——「使用最近演奏过的4个吉兆的组合效果」（序列是最近 4 条、先进先出）",
      },
      {
        // ② 满 4 条 → 判定组合，给诗中物 e11 写倍率 buff（窗口 10 秒，与旧内联一致）
        on: "hit", phase: "afterEffects", when: { skills: ["e02", "e03", "e04", "e05"] },
        if: "seq.n >= 4 && (seq.max >= 3 || (seq.max === 2 && seq.pairs < 2))",
        buff: [{
          // ★ v458 M2d A-14｜原文逐字（1106.json skill[2]【诗中物】）「…·对偶：拥有一对相同的【吉兆】时。诗中物造成的**伤害提升**70%。」
          //   「·联珠：拥有三个相同的【吉兆】时。诗中物造成的**伤害提升**175%。」→ 原文无「倍率」二字、点名具体技能 e11 ⇒ `zone:"dmg"`；
          //   C2【堂侧酣睡】「伤害提升效果**额外生效一次**」⇒ 值 ×2 的语义不变。⚠ 釉瑚在 AXES 里 ⇒ --vs-archive 必报。
          id: "yh_combo", zone: "dmg", onlySkills: ["e11"],
          value: "(seq.max >= 3 ? 1.75 : 0.70) * (chain >= 2 ? 2 : 1)",
          start: "t", end: "t + 10", forChr: ["{self}"], scope: "self",
          name: "诗中物·{seq.max >= 4 ? '合说·联珠' : (seq.max >= 3 ? '联珠' : '对偶')}{chain >= 2 ? '（2链额外一次）' : ''}",
        }],
        why: "吉兆组合：三个以上相同 = 联珠（四个全同 = 合说·联珠）伤害提升 175%；只有一组两个相同 = 对偶 +70%；" +
          "mingzuo C2【巧夺天工】——「组合效果额外生效一次」（本实现按值 ×2）",
      },
      {
        // ③ 不成立（双关 = 两组两同 / 四个全不同）→ 撤销上一条（= 旧内联的 else 分支）
        on: "hit", phase: "afterEffects", when: { skills: ["e02", "e03", "e04", "e05"] },
        if: "seq.n >= 4 && !(seq.max >= 3 || (seq.max === 2 && seq.pairs < 2))",
        buff: [{ id: "yh_combo", off: true }],
        why: "双关（两组两同）与「四个吉兆全不同」都不给效果（旧内联 `_combo = 0` → 撤销）",
      },
      {
        // ④ 诗中物 e11 施放 → 清空序列 + 撤销组合 buff
        on: "hit", phase: "afterEffects", when: { skill: "e11" },
        seqClear: ["charms"], buff: [{ id: "yh_combo", off: true }],
        why: "诗中物 e11 —— 组合效果用掉即清空（旧内联 `yhState.charms = []; buffMap.delete(\"yh_combo\")`）",
      },
    ],
    note: "★ 4 链【金玉满堂】/ C6【千秋一枕】等走静态 BUFFS（v380 B7 已接），不在本声明里。" +
      "★ 回退：釉瑚已进 `migrate-fingerprint` 的 `LEGACY_GONE`，`FEATURES.legacyRoleBranches` 写 true 只是关掉声明侧 → 回退只能 git revert。",
  },

// ============================================================
//  v432 未建模批 3（103 号 §5 批 3「层数族」）新增的六张 DATA_STATES
// ------------------------------------------------------------
//  共同点：都只有「层数 + 每层 buff」这一件事，全部走 v432 的新通用原语 `stack`（见 109 号报告 §2）：
//    `stack.<层名> = { label, max(可写表达式，按链数改上限), dur, decay, buff[], note }`
//    · 层数 = 资源 `res.<层名>`（`gain`/`set`/`clear`/`take` 老原语直接可用）
//    · `buff[]` 每条 = 值 `per × 当前层数`、窗口 `[首层时刻, until]` 的生效 buff（层数归零即撤销）
//    · 引擎在 `nowActive` 快照**之前**跑 `Mech.stackStep`（衰减 + 重写 buff），位置是契约（D149）
//  这六张表此前**一行 DATA_STATES 都没有**（机制全在静态条目里按「满 N 层」写死）。
// ============================================================

  // 今汐（appfeng 1304）—— C1【惊蛰】消耗型层数（不是常驻 buff，见下面的写法说明）
  "今汐": {
    appfengId: 1304,
    status: "live（v432 未建模批 3：C1 惊蛰 / C3 谪仙 按真实层数；此前只有静态「满层」条目）",
    res: {
      jzKeep: { label: "C1·本次惊龙破空的惊蛰加成", max: 1, init: 0,
        note: "「消耗若干层 → 本次惊龙破空 +20%/层」的落地值（0.2 × 消耗层数）；只在那一手的两段命中里有效" },
      jzUntil: { label: "C1·本次加成的失效时刻", max: 1e9, init: -99,
        note: "施放惊龙破空的那一手 + 0.7 秒（熠日→炳星「短暂时间后」，引擎 attach 延迟 0.2 秒）；超过就作废" },
    },
    stack: {
      惊蛰: {
        label: "惊蛰", max: "chain >= 1 ? 4 : 0", dur: 6, decay: "refresh",
        buff: [],
        note: "C1：施放普攻·凌霄（e21~e24）或共鸣技能·逐天取月（e31）→ +1 层（≤4），6 秒；"
          + "施放共鸣技能·惊龙破空（e41 熠日 / e42 炳星）时**消耗全部层数**，每层使该技能伤害 +20%。"
          + "★ 这里是「消耗型层数」，所以层数本身不挂 buff —— 加成只在被消耗的那一手生效（下面第 3 条规则）。",
      },
      谪仙: {
        label: "谪仙", max: "chain >= 3 ? 2 : 0", dur: 20, decay: "refresh",
        buff: [{ id: "jin_c3_atk", zone: "atk", per: 0.25,
          name: "今汐3链·谪仙{res.谪仙}层 攻击+{25*res.谪仙}%（20s）" }],
        note: "C3：施放变奏技能·蟠龙清辉（变1）→ +1 层（≤2），每层攻击 +25%，20 秒",
      },
    },
    rules: [
      // ---------- ① 惊蛰获取（原文「施放…时，获得一层惊蛰效果」）----------
      {
        on: "hit", phase: "pre", chainMin: 1, when: { skills: ["e21", "e22", "e23", "e24"] },
        gain: { 惊蛰: 1 },
        why: "mingzuo C1 ——「今汐施放普攻凌霄·普攻、共鸣技能逐天取月时，获得一层惊蛰效果，可叠加4层，持续6秒」"
          + "（凌霄·普攻 = e21~e24；e25/e26 是凌霄·重击 / 凌霄·闪避反击，原文没点名 → 不给）",
      },
      {
        on: "hit", phase: "pre", chainMin: 1, when: { skill: "e31" }, gain: { 惊蛰: 1 },
        why: "mingzuo C1 —— 同上（逐天取月 = e31）",
      },
      // ---------- ② 惊蛰消耗：那一手的两段命中都按「消耗掉的层数」加成 ----------
      //   ★ 为什么不写成 `stack.buff`：原文是「**消耗**惊蛰的所有层数，每消耗一层，惊龙破空造成的伤害提升20%」——
      //     加成属于「那一次施放」，不是「身上还有几层」。写法：命中前先把 `0.2 × 当前层数` 落到 `res.jzKeep`、
      //     并把层数清零；同时用 `buff[].thisHit` 把这条写成窗口只有本手的 buff（**附加段 e41 也吃得到**，
      //     它和主命中共用同一份 nowActive）。
      {
        on: "hit", phase: "pre", chainMin: 1, when: { skills: ["e41", "e42"] },
        buff: [{
          id: "jin_c1_skl", zone: "skill", onlySkills: ["e41", "e42"],
          value: "res.惊蛰 > 0 ? 0.2 * res.惊蛰 : (t <= res.jzUntil ? res.jzKeep : 0)",
          start: "t", end: "t + 1", thisHit: true,
          name: "今汐1链·惊蛰消耗 惊龙破空+{20*(res.惊蛰 > 0 ? res.惊蛰 : res.jzKeep)}%（本手）",
        }],
        set: { jzKeep: "0.2 * res.惊蛰", jzUntil: "t + 0.7", 惊蛰: 0 },
        why: "mingzuo C1 ——「施放共鸣技能惊龙破空时，消耗惊蛰效果的所有层数，每消耗一层，"
          + "共鸣技能惊龙破空造成的伤害提升20%」（`max(res.惊蛰, res.jzKeep)`：同一手的第二段（炳星/熠日）+0.2~0.6 秒"
          + "是**另一个事件**，那一刻层数已经清零，靠 `jzKeep` 把本次施放的加成带过去）",
      },
      {
        on: "hit", phase: "pre", if: "code !== 'e41' && code !== 'e42'", clear: ["jzKeep"],
        why: "「本次施放的加成只属于惊龙破空」——别的技能一出就把 `jzKeep` 清掉（避免下一手白吃）",
      },
      // ---------- ③ 谪仙获取 ----------
      {
        on: "hit", phase: "pre", chainMin: 3, when: { skill: "变1" }, gain: { 谪仙: 1 },
        why: "mingzuo C3 ——「今汐施放变奏技能蟠龙清辉后，获得一层谪仙效果，每层使攻击提升25%，可叠加2层，效果持续20秒」",
      },
    ],
    note: "★ 本批只动 C1/C3 两条层数族（103 号 A01/A02）。其余（C4 全队全属性 +20%、C5 移岁诛邪 +120%、"
      + "C6 惊龙破空 +45% 与韶光倍率 +45%、固有【凝神】）都是静态条目，未动。",
  },

  // 洛可可（appfeng 1606）—— C2 幻滅伤害加成的 3 层（满层再额外 +10%）
  "洛可可": {
    appfengId: 1606,
    status: "live（v432 未建模批 3：C2 湮灭伤害加成按真实层数；此前只有静态「满层 +40%」条目）",
    res: {},
    stack: {
      湮灭: {
        label: "C2·幻想照进现实层数", max: "chain >= 2 ? 3 : 0", dur: 30, decay: "refresh",
        buff: [
          { id: "lok_c2_elem", zone: "elem", elemType: "湮灭", per: 0.10, team: true,
            name: "洛可可2链·全队湮灭+{10*res.湮灭}%（{res.湮灭}层/30s）" },
          { id: "lok_c2_elem_full", zone: "elem", elemType: "湮灭", per: 0.10, min: 3, team: true,
            name: "洛可可2链·满层额外 全队湮灭+10%（30s）" },
        ],
        note: "C2：施放普攻·幻想照进现实（z11/z12/z13）→ 全队湮灭 +10%/层（≤3 层，30 秒）；满 3 层时**额外** +10%",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 2, when: { skills: ["z11", "z12", "z13"] }, gain: { 湮灭: 1 },
        why: "mingzuo C2 ——「施放普攻幻想照进现实时，队伍中的角色湮灭伤害加成提升10%，可叠加3层，持续30秒。"
          + "满层时，队伍中的角色湮灭伤害加成额外提升10%，持续30秒」（z11/z12/z13 = 幻想照进现实三段）",
      },
    ],
    note: "★ 本批只动 C2（103 号 A36）。其余（C3 变奏双暴、C4/C5/C6 倍率与无视防御、延奏、固有【沉浸式演出】）"
      + "都是静态条目；C1 的「免疫打断」是 utility。",
  },

  // 忌炎（appfeng 1404）—— C6【锐意之势】消耗型层数 + C5 的 15 层攻击
  "忌炎": {
    appfengId: 1404,
    status: "live（v432 未建模批 3：C6 锐意之势 / C5 十五层攻击 按真实层数；此前只有静态「满层」条目）",
    res: {},
    stack: {
      锐意: {
        label: "C6·锐意之势", max: "chain >= 6 ? 2 : 0", dur: 999, decay: "none", buff: [],
        note: "C6：每次使用重击 / 变奏·攻其不备 / 共鸣技能·枪扫风定 → +1 层（≤2）；"
          + "施放共鸣解放·苍躣八荒·后动（r1）时消耗全部层数，每层使该技能倍率 +120%。不衰减。",
      },
      破阵: {
        label: "C5·攻击叠层", max: "chain >= 5 ? 15 : 0", dur: 8, decay: "refresh",
        buff: [{ id: "ch__5_atk_44", zone: "atk", per: 0.03,
          name: "忌炎5链·攻击命中{res.破阵}层 攻击+{3*res.破阵}%" }],
        note: "C5：攻击命中目标 → 攻击 +3%/层（≤15 层，8 秒）；施放变奏·攻其不备后**叠加至满层**",
      },
    },
    rules: [
      { on: "hit", phase: "pre", chainMin: 6, when: { cast: ["重击"] }, gain: { 锐意: 1 },
        why: "mingzuo C6 ——「每次使用重击、变奏技能攻其不备或共鸣技能枪扫风定时，获得1层【锐意之势】，最多可叠加2层」"
          + "（`when.cast:\"重击\"` = 施放类型；r1 自己的施放类型是共鸣解放 → 不给层）" },
      { on: "hit", phase: "pre", chainMin: 6, when: { skill: "变1" }, gain: { 锐意: 1 },
        why: "mingzuo C6 —— 同上（变奏技能·攻其不备 = 变1）" },
      { on: "hit", phase: "pre", chainMin: 6, when: { skill: "e1" }, gain: { 锐意: 1 },
        why: "mingzuo C6 —— 同上（共鸣技能·枪扫风定 = e1）" },
      {
        on: "hit", phase: "beforeHit", chainMin: 6, when: { skill: "r1" }, if: "res.锐意 > 0",
        add: { multAdd: "120 * res.锐意" },
        why: "mingzuo C6 ——「施放共鸣解放苍躣八荒·后动会消耗所有【锐意之势】，每层【锐意之势】使共鸣解放"
          + "苍躣八荒·后动的伤害倍率提升120%」（`beforeHit` 读实时层数 = 本击就吃；消耗在下面那条 `after`）",
      },
      { on: "hit", phase: "after", chainMin: 6, when: { skill: "r1" }, clear: ["锐意"],
        why: "mingzuo C6 ——「…会消耗所有【锐意之势】」" },
      { on: "hit", phase: "pre", chainMin: 5, gain: { 破阵: 1 },
        why: "mingzuo C5 ——「攻击命中目标时，忌炎的攻击提升3%，效果持续8秒，可叠加15层」" },
      { on: "hit", phase: "pre", chainMin: 5, when: { skill: "变1" }, set: { 破阵: 15 },
        why: "mingzuo C5 ——「施放变奏技能攻其不备后叠加至满层」" },
    ],
    note: "★ 本批只动 C6/C5（103 号 A62 + 同族 C5）。C2/C3/C4 是静态条目；C1「枪扫风定次数+1 / 破阵值 -15」是 utility。",
  },

  // 布兰特（appfeng 1206）—— C1「变奏 / 每次空翻 → 造成伤害 +20%×3 层（5 秒）」
  "布兰特": {
    appfengId: 1206,
    status: "live（v432 未建模批 3：C1 造成伤害加成按真实层数；此前只有静态「满层 +60%」条目）",
    res: {},
    stack: {
      信风: {
        label: "C1·追风层数", max: "chain >= 1 ? 3 : 0", dur: 5, decay: "refresh",
        buff: [{ id: "blt_c1_dmg", zone: "dmg", per: 0.20,
          name: "布兰特1链·造成伤害+{20*res.信风}%（{res.信风}层/5s）" }],
        note: "C1：施放变奏·为我！或每次空中攻击空翻（空3/空7/空9）→ 造成伤害 +20%/层（≤3 层，5 秒）",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 1, when: { skills: ["变1", "空3", "空7", "空9"] }, gain: { 信风: 1 },
        why: "mingzuo C1 ——「施放变奏技能为我！后或每次空中攻击空翻时，布兰特造成伤害提升20%，持续5秒，可叠加3层」"
          + "（空翻 = 空3/空7/空9 三段空翻伤害，与旧静态条目的触发点一致）",
      },
    ],
    note: "★ 本批只动 C1（103 号 A63）。C2/C3/C5/C6 都是静态条目，C4 是护盾/治疗（不进 KPI）。",
  },

  // 散华（appfeng 1102）—— C6「引爆冰棱/冰川 → 全队攻击 +10%×2 层（20 秒）」
  "散华": {
    appfengId: 1102,
    status: "live（v432 未建模批 3：C6 全队攻击加成按真实层数；此前只有静态「满 2 层 +20%」条目）",
    res: {},
    stack: {
      曙色: {
        label: "C6·曙色天光层数", max: "chain >= 6 ? 2 : 0", dur: 20, decay: "refresh",
        buff: [{ id: "ch__6_atk_76", zone: "atk", per: 0.10, team: true,
          name: "散华6链·全队攻击+{10*res.曙色}%（{res.曙色}层/20s）" }],
        note: "C6：引爆【冰棱】(z22) 或【冰川】(z21) 后 → 全队攻击 +10%/层（≤2 层，20 秒）",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 6, when: { skills: ["z21", "z22"] }, gain: { 曙色: 1 },
        why: "mingzuo C6 ——「引爆【冰棱】或【冰川】后，队伍中的角色攻击提升10%，持续20秒，可叠加2层」",
      },
    ],
    note: "★ 本批只动 C6（103 号 A64）。C1/C2/C3/C4/C5 都是静态条目或 utility。",
  },

  // 卡提希娅（appfeng 1409）—— C1 的【决意】→ 爆伤 4 层（每层独立 15 秒、不刷新）
  "卡提希娅": {
    appfengId: 1409,
    status: "live（v432 未建模批 3：C1 决意层数；此前只有「决意≥120 时满 4 层」的静态条件条目）",
    res: {
      决意: { label: "决意（本次积攒量）", max: 120, init: 120,
        note: "★ 原文只写「【芙露德莉斯】每积攒【决意】达到30、60、90、120 时…」，**每次命中获得多少点没给** → "
          + "按既定口径做成轴行手填（`DATA_AXIS_FIELDS` 的「决意」框，缺省 120 = 旧口径的满值）。"
          + "转化规则：命中时把「已积攒的决意」一次性折成层数（30 点 = 1 层）并清零" },
    },
    stack: {
      决意层: {
        label: "C1·决意爆伤层数", max: "chain >= 1 ? 4 : 0", dur: 15, decay: "layer",
        buff: [{ id: "ch__1_cdm_30", zone: "cdm", per: 0.25,
          name: "卡提希娅1链·决意{res.决意层}层 爆伤+{25*res.决意层}%（15s）" }],
        note: "C1：每 30 点决意 → 爆伤 +25%/层（≤4 层）；★「每次叠加时不刷新持续时间」→ `decay:\"layer\"`"
          + "（逐层独立计时）；施放共鸣解放·看潮怒风哮之刃（r1）后清除",
      },
    },
    initFromAxis: { 决意: "jd" },
    rules: [
      {
        on: "hit", phase: "pre", chainMin: 1, if: "floor(res.决意 / 30) > 0",
        set: { 决意层: "min(4, floor(res.决意 / 30))", 决意: 0 },
        why: "mingzuo C1 ——「【芙露德莉斯】每积攒【决意】达到30、60、90、120时，【芙露德莉斯】的暴击伤害提升25%，"
          + "持续15秒，最多可叠加4层，每次叠加时不刷新持续时间」",
      },
      {
        on: "hit", phase: "after", when: { skill: "r1" }, clear: ["决意层"],
        why: "mingzuo C1 ——「施放共鸣解放·看潮怒风哮之刃后会清除该暴击伤害提升效果」",
      },
    ],
    note: "★ 本批只动 C1（103 号 A68）。C2/C3/C4/C6 与 effcap 两条都是静态条目；"
      + "「决意每次获得多少点」原文未给 → 近似项 `kqt_jueding`（手填，缺省 120 = 旧口径）。",
  },

  // 坎特蕾拉（appfeng 1607）—— 固有【毒】2 层湮灭加成（v428 曾按满层 12% 接线，本批改真层数）
  "坎特蕾拉": {
    appfengId: 1607,
    status: "live（v432 未建模批 3：固有【毒】按真实层数；v428 批 1a 曾按满层 12% 接线）",
    res: {},
    stack: {
      毒: {
        label: "固有·毒层数", max: 2, dur: 10, decay: "refresh",
        buff: [{ id: "ktrl_pass_du", zone: "elem", elemType: "湮灭", per: 0.06,
          name: "坎特蕾拉固有「毒」·湮灭+{6*res.毒}%（{res.毒}层/10s）" }],
        note: "固有【毒】：施放声骸技能 → 自身湮灭伤害加成 +6%/层（≤2 层，10 秒）",
      },
    },
    rules: [
      {
        on: "hit", phase: "pre", when: { cast: ["声骸"] }, gain: { 毒: 1 },
        why: "skill[7] 固有【毒】——「施放声骸技能时，自身的湮灭伤害加成提升6%，持续10秒，可叠加2层」"
          + "（`when.cast:\"声骸\"` = 施放类型，她的 e11/a31/a41 都带这个施放类型）",
      },
    ],
    note: "★ 本批只动固有【毒】（v428 是「按满层 2 层 = 12%」接线，本批换成真层数）。"
      + "A29【迷离】/【颤栗】+ 蜃境按 103 号 §9.5 的口径仍不做（门槛型资源 + 治疗只进 healTotal）。",
  },
};

// ============================================================
//  window.DATA_FIELDS —— 声明式**队伍场地**（v415 迁移批 4-1 · 2026-11-19）
// ------------------------------------------------------------
//  为什么单独一张表：场地是**队伍级共享状态**（不是某个角色身上的资源）——
//    一个角色开它，任何队员的事件都能推进它，全队的效果都读它。
//    放进 `DATA_STATES[某角色]` 会退化成「角色资源」（旧实现就是这么写的，80 号 §4 的 D66）。
//
//  一条场地 = `{ id, owner, dur, open, advance, close[], expire, gate, why, note }`：
//    id        场地名（同一份数据里唯一；表达式里用 `field.<id>.stage` 读它）
//    owner     归属角色（只有「施放者 = 归属角色」的触发才走 `who:"owner"`；只影响「谁的数据」与账本）
//    dur       一次展开持续多少秒（可写表达式，变量 `chain` = 归属角色的共鸣链）
//    open      `{who, when, stage}`：重新展开 —— 段位设成 `stage`、`start = t`、`until = t + dur`、展开次数 +1
//    advance   `{who, when, add, require}`：递进 —— 段位 +`add`（缺省 1）、变奏次数 +1；`require` 不成立就不进
//    close[]   `{who, when, require, reason}`：结束 —— 段位归 0、结束原因写 `reason`（可多条）
//    expire    `{reason}`：`t > until` 时自动结束（旧的「窗口到期」）
//    gate      `{ <静态条目id>: <需要第几段> }`：段位门 + 窗口改写（见下）
//    `who` 取 `"owner"` = 只有归属角色施放才算；`"any"` = 队伍里谁施放都算（原文「队伍中的角色」）。
//    `require` 表达式里能用的变量：`stage`/`stageBefore`（**本次事件开始时**的段位）、`chain`、`dur`、
//      `t`、`start`、`until`、`peak`、`opens`、`vars`、`skill`、`chr`、`stype`、`cast`。
//    ★ 时序是契约：`open/advance/close` 在 `TL.triggerBuffs` **之前**判定（所以「推进段位的那一手
//      变奏自己就吃到新段位」），`gate` 在 **之后**（这一轮才把静态条目写进生效表）。
//      80 号 §3.2 量化过晚一拍的代价：今折守 −1,661.793、5 张基准卡漂移。
//
//  与 `DATA_STATES` 的关系：**静态条目（`增益-BUFFS.js`）的段位门写这里**（`gate`），
//    条目的窗口 = 场地窗口；条目自己不再带 `starStage`（v415 起改由本表声明，schema-check S1 拦回去）。
//    场地位里没有「数值」——数值仍在 BUFFS / DATA_STATES，本表只负责「什么时候算生效」。
// ============================================================
window.DATA_FIELDS = [
  // ------------------------------------------------------------
  //  ★ 第一个用户（也是 80 号 §5 的 0 差异路线）：守岸人【星域】三段递进
  //  原文（`_scripts\_appfeng-cache\1505.json` → skill[3] 共鸣解放·终末回环，逐字见 机制交流\52 号 §1）：
  //    ① 浅析星域：「展开浅析星域，持续为处于星域生效范围内的附近队伍中登场角色回复生命值，每3秒可触发1次。」
  //    ② 深潜星域：「浅析星域**持续期间，当附近队伍中的角色使用变奏技能时**，将进入深潜星域。
  //                  …附近队伍中所有角色暴击提升：守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%。」
  //    ③ 解限星域：「深潜星域持续期间，当附近队伍中的角色使用变奏技能时，将进入解限星域。
  //                  …附近队伍中所有角色暴击伤害提升：守岸人自身每0.1%共鸣效率计算为0.01%暴击伤害提升，上限25%。」
  //    · 一次队伍变奏 = 进一段（原文只说「队伍中的角色」，**不要求不同角色、不消耗任何资源**）→ `who:"any"`
  //    · 三段是继承关系 ⇒ 效果逐段累加，不是一步给满 → 暴击要第 2 段、爆伤要第 3 段（见 gate）
  //    · 持续时间：skillInfo「星域持续时间 30 秒」；1 链【不语者假想】「持续时间增加10秒」→ 40 秒
  //    · 结束：窗口到期；**0 链**时守岸人施放变奏技能「洞悉（r1）」会立刻结束星域
  //      （skill[4] 故此证明·洞悉「施放时对应星域状态结束」）；1 链「施放变奏技能洞悉后不再结束星域」
  //    · 深潜/浅析段的 r1 是「启迪」（原文洞悉只存在于解限段）→ 按普通变奏递进，不结束星域（故 require 带 stage>=3）
  //  gate 四条 = `增益-BUFFS.js` 里那 4 条「由 r01 展开、按段位才生效」的条目：
  //    shou_pass_er  固有【自我引力】星域内 ER+10%           → 第 1 段（浅析）
  //    shou_c2_atk   2 链·浅析星域内全队攻击+40%              → 第 1 段（浅析）
  //    shou_crit     深潜·全队暴击（按共鸣效率换算，上限 12.5%）→ 第 2 段
  //    shou_cdm      解限·全队爆伤（按共鸣效率换算，上限 25%）  → 第 3 段
  //  ★ 一条 chain 之外的细节：4 条条目的 `dur` 都是 30，而 1 链星域是 40 秒 ——
  //    靠这里的窗口改写（`gate` 生效时 start/end = 场地窗口）才不漏最后 10 秒（80 号 §3.3 的 −493.392/次）。
  // ------------------------------------------------------------
  {
    id: "星域",
    owner: "守岸人",
    dur: "30 + (chain >= 1 ? 10 : 0)",
    open: { who: "owner", when: { skill: "r01" }, stage: 1 },
    advance: { who: "any", when: { cast: "变奏" }, add: 1, require: "stage > 0 && stage < 3" },
    close: [{ who: "owner", when: { skill: "r1" }, require: "stage >= 3 && chain < 1", reason: "洞悉" }],
    expire: { reason: "窗口到期" },
    gate: { shou_crit: 2, shou_cdm: 3, shou_pass_er: 1, shou_c2_atk: 1 },
    why: "1505.json skill[3] 共鸣解放·终末回环「展开放【星域】」＋ skill[4] 故此证明·洞悉「施放时对应星域状态结束」＋" +
      "mingzuo C1【不语者假想】「持续时间增加10秒…施放变奏技能洞悉后不再结束星域」",
    note: "★ 第二个用户（不为造原语而造的凭证）：卜灵【雷法·一气初动 → 两仪交泰 → 三才合一】是**同一件事**的" +
      "第二份实现 —— 队伍变奏进一段、段位决定队伍 buff（v414 已用 `DATA_STATES.卜灵` 的 `res.stage` 落地）。" +
      "差别只在「效果住在哪」：卜灵的段位效果是**声明侧动态 buff**（`rules[].buff`，自己就能带窗口和撤销），" +
      "守岸人的四条住在**静态 BUFFS**（要 `erConv` 按共鸣效率换算＋名字模板，26 号 §4.25 D67）→ 需要段位门与窗口改写。" +
      "这也正是本批只新加「场地 + 门」、不去动卜灵那半边的原因（她的写法本身就是自洽的）。" +
      "★ 场地的「窗口」部分另有第二、第三用户：莫宁谐振场（`field:{harm}` 25 秒）、达妮娅蚀域（30 秒、每 4 秒一跳）——" +
      "它们今天用更轻的 `field`/`repeat` 表达，等哪天需要「段位」或「静态条目跟窗口走」再搬过来。",
  },
];

// ============================================================
//  window.DATA_DUET —— 【同奏】/【响应同奏】/【同奏增益】的声明（v384 B9 · 2026-11-17）
// ------------------------------------------------------------
//  为什么单独一张表：同奏是**跨角色**系统（今汐 / 心 / 锁暝 三家共用一套规则），
//   放进 DATA_STATES[某角色] 会被「该角色 legacy 开关」误绑，所以按 26 号台账 §2「跨角色」行单列一张。
//  引擎侧只做解释（DUET 常量由本表生成；表缺失时回落到内置同值，失败安全）。
//
//  原文（`_scripts\_appfeng-cache\`）：
//    · 今汐 1304.json skill[2] 万物一心：
//        「施放共鸣技能惊龙破空后，今汐可获得【同奏】，**每25秒内只能获得一次**。」
//        「今汐拥有【同奏】时，今汐切换其他角色时，登场角色将施放自身变奏技能，今汐则施放自身延奏技能，
//          并移除今汐身上的【同奏】效果。今汐协奏能量达到最大值，并且拥有【同奏】效果时，只消耗【同奏】效果。」
//        skillInfo：「**同奏持续时间 5**」（秒）
//    · 锁暝 1312.json skill[3] 暝伞形·重锁狱瘴：「施放共鸣解放时，锁暝获得【同奏】，**持续5秒**」
//      另有「锁暝自身可提供的【同奏增益】上限1层，重复获得时刷新持续时间」（skill[2]）
//    · 心 1311.json skill[2] 万相流转，此心自明：
//        「施放变奏技能·应世相…时，使下一次施放共鸣解放·转相时，心获得【同奏】，**持续5秒**」
//        「心至多以此方式提供1层【同奏增益】」；6 链「【同奏增益】层数上限额外增加1层」
//    · 同奏增益：仅可响应同奏的角色可获得；每层 +3% 最终伤害（60 级数据，三家原文一致），可叠 2 层、每层 30 秒
//    ★ B9 修正（v384）：引擎此前把「获得同奏的 25 秒冷却」当成「同奏持续时间」用（hold = t+25）
//      → 原文是 **持续 5 秒**；本批把「持续时间」与「获取冷却」拆开，两者都按角色声明。
// ============================================================
window.DATA_DUET = {
  _meta: {
    build: "v420",
    updated: "2026-11-19",
    source: "_scripts/_appfeng-cache/1304.json（今汐 skill[2] + skillInfo）／1311.json（心）／1312.json（锁暝）",
    note: "同奏持续时间 5 秒 = 三家原文一致；获取冷却 25 秒只有今汐原文给了（「每25秒内只能获得一次」），" +
      "心/锁暝沿用现行 25 秒（原文未给，见 54 号报告 §6-Q4）。" +
      "★ v420：`gates`（链数门槛 10 条）也进了本表 —— 引擎里不再有 `xinChain >= 4` 这种字面量。",
  },
  dur: 5,            // 【同奏】持续时间（秒）——原文「同奏持续时间 5」
  stacksMax: 2,      // 【同奏增益】基础层数上限（每层 30 秒、每层 +3% 最终伤害）
  stackDur: 30,
  perStack: 0.03,
  chars: {
    "今汐": {
      gainOn: ["e41", "e42"],   // 惊龙破空 = 熠日 e41 + 炳星 e42（同一次施放，两个伤害条）
      icd: 25,                  // 原文「每25秒内只能获得一次」
      why: "1304.json skill[2]：「施放共鸣技能惊龙破空后，今汐可获得【同奏】，每25秒内只能获得一次」",
    },
    "锁暝": {
      gainOn: ["r01"],
      icd: 25,
      maxProvide: 1,            // 原文「锁暝自身可提供的【同奏增益】上限1层」
      // ★ v416 迁移批 4-2：响应同奏时打哪条计数标记 —— 引擎不认识角色名，只认这个字段
      provideFlag: "suoGiven",  // duet.provideFlag++（旧内联是 `if (chrCN(next)==="锁暝") duet.suoGiven++`）
      why: "1312.json skill[3]：「施放共鸣解放时，锁暝获得【同奏】，持续5秒」；skill[2]：「自身可提供的上限1层」",
    },
    "心": {
      gainCond: ["r01", "r02"], // 变奏（应世相）之后的下一次转相
      via: "变奏技能·应世相/照世相 后的下一次共鸣解放·转相",
      icd: 25,
      maxProvide: 1,            // 原文「心至多以此方式提供1层【同奏增益】」
      selfCapBoost: true,       // 6 链「【同奏增益】层数上限额外增加1层」
      // ★ v416 迁移批 4-2：**同奏前置状态** —— 「施放变奏·应世相/照世相后，下一次转相才获得同奏」
      //   引擎不认识角色名：pendingOn 里的技能施放后置 pendingFlag，真正拿到同奏时清掉（clearPendingOnGain）。
      //   原文（1311.json skill[2]）：「施放变奏技能·应世相…时，使下一次施放共鸣解放·转相时，心获得【同奏】，持续5秒」
      pendingOn: ["变1", "变2", "变3"],
      pendingFlag: "xinPending",     // duet.pendingFlag = true/false（旧内联 duet.xinPending）
      clearPendingOnGain: true,      // 拿到同奏的那一刻清 flag（旧内联 `if (_cn==="心") duet.xinPending=false`）
      why: "1311.json skill[2]：「使下一次施放共鸣解放·转相时，心获得【同奏】，持续5秒」",
    },
  },

  // ============================================================
  //  ★ v420 迁移批 4-6：**同奏链数门槛**（gates）—— 「哪个角色的同奏在第几链解锁什么」
  // ------------------------------------------------------------
  //  为什么要有这一段：v419 之后引擎里已经没有按角色名的分支，但同奏系统还留着 10 处
  //    「按槽位取链数再比字面量」（`xinChain >= 4` / `suoChain >= 6` …）——那是**数值**没进数据。
  //    本表把它们全部收成一族声明：**threshold（第几链）+ 效果**；引擎只解释（`_gatesAt / _gateBuff / _gateStack`）。
  //
  //  一条 = {
  //    id       唯一名（ICD 记账用，别和别的门槛重名）
  //    on       作用点：cap（循环前算层数上限）/ gain（获得同奏）/ respond（响应同奏）
  //                     / cast（拥有者施放技能、切人解析之前）/ stacks（同奏增益生效处）/ perStack（每层收益）
  //    slot     = `DATA_BRIDGES.slots` 的**能力名**：「谁的共鸣链」决定这条门槛（换角色只改 DATA_BRIDGES）
  //    chainMin 需要第几共鸣链（0~6）
  //    when     可选过滤器：{ skills:[技能 code], mode:"同奏", stacksActive:true（层数>0 且有可响应者） }
  //    icd      可选：同一个 id 的冷却秒数（跨事件，`duet.gateIcd` 记账）
  //    capAdd   层数上限 +N ｜ capFloor 层数上限至少 N ｜ stackAdd 同奏增益 +N 层
  //    mul      每层收益倍率（多条连乘）
  //    buff     写一条生效 buff：{ id, name, zone, base, per?, perCap?, dur?, window:"duet"?, scope?,
  //              forNext?（给下一位登场角色）, forSelf?（给 owner 自己）, onlySkills? }
  //              value = base + per × min(perCap, 同奏层数)；`window:"duet"` = 窗口跟着【同奏增益】
  //    offOnFail 可选：条件不成立时撤销 buff（= 旧内联的 `else if (buffMap.has(id)) delete`）
  //    why      原文出处
  //  ★ 顺序即结算顺序（同一作用点内按本表声明顺序执行）—— 别乱调。
  // ============================================================
  gates: [
    // ---------- ① 同奏增益层数上限（循环前算一次）----------
    {
      id: "xin_c6_cap", on: "cap", slot: "xinElec", chainMin: 6, capAdd: 1,
      why: "1311.json mingzuo C6【不教朝月负今人】·同奏：「队伍中的角色【同奏增益】效果的层数上限额外增加1层」",
    },
    {
      id: "suo_c6_cap", on: "cap", slot: "duetSide", chainMin: 6, capFloor: 4,
      why: "1312.json mingzuo C6·同奏：「队伍中的角色每层【同奏增益】的效果提升50%，最多对4层【同奏增益】生效」" +
        "→ 上限至少 4 层（旧内联 `_duetCap = Math.max(_duetCap, 4)`）",
    },
    // ---------- ② 心 C4：未拥有并获得同奏 / 响应同奏 → 全队全属性 +20%/30s ----------
    {
      id: "xin_c4_gain", on: "gain", slot: "xinElec", chainMin: 4,
      buff: { id: "xin_c4_elem", name: "心4链·全队全属性+20%(30s)", zone: "elem", base: 0.20, dur: 30, scope: "team" },
      why: "1311.json mingzuo C4【浮灯照水藏微愿】第 2 条：「未拥有并获得同奏时」" +
        "→ 队伍中所有角色全属性伤害加成提升20%，持续30秒（第 1 条「附加电磁效应/爆发」在 DATA_STATES.心 ⑪ 条）",
    },
    {
      id: "xin_c4_respond", on: "respond", slot: "xinElec", chainMin: 4,
      buff: { id: "xin_c4_elem", name: "心4链·全队全属性+20%(30s)", zone: "elem", base: 0.20, dur: 30, scope: "team" },
      why: "1311.json mingzuo C4 第 3 条：「响应同奏时」→ 同上（与第 2 条同 id，重复触发即刷新窗口）",
    },
    // ---------- ③ 心 C6：响应同奏额外 +1 层 ----------
    {
      id: "xin_c6_respond", on: "respond", slot: "xinElec", chainMin: 6, stackAdd: 1,
      why: "1311.json mingzuo C6·同奏：「队伍中的角色响应同奏时，队伍中的角色额外获得1层【同奏增益】，持续30秒，" +
        "该效果无法叠加」（引擎按「上限内 +1 层」建模）",
    },
    // ---------- ④ 锁暝 C3：施放变1/变2 → 额外 1 层（25 秒一次；满额时仅刷新时长）----------
    {
      id: "suo_c3_cast", on: "cast", slot: "duetSide", chainMin: 3, when: { skills: ["变1", "变2"] },
      icd: 25, stackAdd: 1, provide: true,
      why: "1312.json mingzuo C3：「施放变奏技能·拢伞形·闪裂或变奏技能·解伞形·碎霆时，获得1层【同奏增益】，" +
        "持续30秒，该效果每25秒生效一次」＋「若锁暝提供过【同奏增益】，在【同奏增益】存在期间内则**仅刷新持续时间**」" +
        "＋ skill[2]「锁暝自身可提供的【同奏增益】上限1层，重复获得时刷新持续时间」。"
        + "★ v422 批 5-1：`provide:true` = 这一层由 owner（锁暝）提供 → 守 `maxProvide`（同时 1 层）、"
        + "满额时只刷新时长不叠层（旧写法是「队伍上限内 +1 层」，与原文有两处偏差，见 94 号 §5）。"
        // ★ v424 批 5-2（C3 · 97 号 §C3）：这条 `icd:25` 在当前上限下**恒不阻塞**，不是近似、是「恒不触发」。
        //   推导：锁暝自身同时只能提供 1 层（`maxProvide:1` ⇒ `provide:true` 每次都是「满额 → 只刷新时长」），
        //   而同奏增益窗口 30 秒 > 冷却 25 秒 ⇒ 冷却到点时窗口早已被刷新，`duet.gateIcd` 从未真正挡住一次。
        //   所以它**不影响任何数字**（本批实测三条都是 0 差异）；留着的价值是「原文写了就记着」。
        //   ⚠ 若将来把「锁暝可提供的层数上限」抬到 2 层（`maxProvide:2`），这条 25 秒冷却会立刻变成真约束 → 必须复核。
        + "★ v424 批 5-2（C3）：`icd:25` 在「锁暝同时只能提供 1 层」+「窗口 30 秒 > 25 秒」下**恒不阻塞**"
        + "（每次都是满额 → 只刷新时长），所以它 0 数字影响；若将来把可提供上限抬到 2 层，这条会变成真约束，必须复核。",
    },
    // ---------- ⑤ 锁暝 C2：延奏 → 下一位登场角色爆伤 ----------
    {
      id: "suo_c2_cast", on: "cast", slot: "duetSide", chainMin: 2, when: { skills: ["延1"] },
      buff: { id: "suo_c2_cdm_next", name: "锁暝2链·下一位爆伤+10%+6%/层(30s)", zone: "cdm",
        base: 0.10, per: 0.06, perCap: 4, dur: 30, forNext: true, scope: "team" },
      why: "1312.json mingzuo C2：「施放延奏技能时，下一位登场的角色暴击伤害提升10%，每拥有一层【同奏增益】，" +
        "暴击伤害额外提升6%，最多额外提升24%，持续30秒」（24% = 4 层 × 6% → `perCap:4`）",
    },
    // ---------- ⑥ 锁暝 C6：每层同奏增益的**效果** +50%（心 C1/C2/C3 的每层项一起吃）----------
    {
      id: "suo_c6_per", on: "perStack", slot: "duetSide", chainMin: 6, mul: 1.5,
      why: "1312.json mingzuo C6·同奏：「队伍中的角色每层【同奏增益】的**效果**提升50%，最多对4层【同奏增益】生效」"
        + "★ v422 批 5-1：`mul` 现在是「**每层效果的倍率**」（引擎 `_duetLayerMul`）—— 同时放大"
        + "① 每层 +3% 最终伤害（`duet_gain`）② 心的每层 +10% 倍率（C1）③ 心的每层 +15% 爆伤（C3）"
        + "④ 锁暝 C2 的每层 +6% 爆伤。旧写法只放大 ①（近似，见 94 号 §5.2）。"
        + "「最多对4层生效」由上面的 `suo_c6_cap`（`capFloor:4`）+ 队伍层数上限 ≤4 自动成立（同一段原文的两半）。"
        // ★ v424 批 5-2（C1/C2 · 97 号 §C1/§C2）：原文那半句「最多对 4 层生效」在当前实现里是**用层数上限夹 4** 表达的，
        //   而不是「按层号裁切第 5 层及以后」——两者在「上限本来就 ≤4」时结果完全一样（实测 0 差异），所以不改逻辑。
        //   归属讲清楚：裁切发生在 `suo_c6_cap`（`capFloor:4`，把上限抬到至少 4 层）与队伍层数上限的夹取处；
        //   本表的 `mul:1.5` **只管「每层效果放大多少」**，不参与「裁到第几层」。
        //   另一个已知口径差（C2）：同奏账本只记「提供者 + 同时几层」，**没有逐层 id**（谁在第几秒给了第几层）。
        //   同样因为上限 ≤4、从没有第 5 层被裁 → 0 差异；要做逐层 id 得重做整个同奏账本（6~8 小时、收益 0），不做。
        //   ⚠ 若哪天把同奏增益上限抬到 5 层，这两处必须同时改（数据注释见 `suo_c6_cap`）。
        + "★ v424 批 5-2（C1/C2）：原文「最多对4层生效」用**层数上限夹 4** 表达（非逐层裁切），"
        + "裁切归属 `suo_c6_cap` + 队伍上限夹取处；账本无逐层 id 亦 0 差异（上限恒 ≤4 时两者等价）。"
        + "若把上限抬到 5 层，本处与 `suo_c6_cap` 必须同时改。",
    },
    // ---------- ⑦ 心 C1 / C3（同奏模态的自身 buff，挂在「同奏增益生效」处）----------
    {
      id: "xin_c1_stacks", on: "stacks", slot: "xinElec", chainMin: 1, when: { mode: "同奏" },
      offOnFail: true,
      buff: { id: "xin_c1_dyn", name: "心1链·诸相同奏+10%/层", zone: "mult",
        base: 0, per: 0.10, perCap: 4, window: "duet", onlySkills: ["变3", "变6"], forSelf: true, scope: "self" },
      why: "1311.json mingzuo C1【授以舟楫渡潮生】·同奏：「变奏技能·应世相·诸相同奏、变奏技能·照世相·诸相同奏的" +
        "伤害倍率提升15%。且每有1层【同奏增益】…额外提升10%，至多叠加4层」" +
        "★ 本条只管「每层 +10%」那半边；15% 平段由静态条目 `xin_c1_same` 承担（v422 批 5-1 核实早就在位，"
        + "v424 批 5-2 · A4 给它补上 `onlyMode:\"同奏\"` 门），两者相加不重叠。",
    },
    {
      id: "xin_c3_stacks", on: "stacks", slot: "xinElec", chainMin: 3, when: { mode: "同奏" },
      buff: { id: "xin_c3_cdm", name: "心3链·万阙垂天爆伤+20%+15%/层", zone: "cdm",
        base: 0.20, per: 0.15, perCap: 4, window: "duet", onlySkills: ["r01"], forSelf: true, scope: "self" },
      why: "1311.json mingzuo C3【溪山深处留归梦】·同奏：「共鸣解放·万阙垂天的暴击伤害提升20%。" +
        "且每有1层【同奏增益】额外使其暴击伤害提升15%，至多叠加4层」",
    },
  ],
};

// ============================================================
//  window.DATA_BRIDGES —— 【跨系统桥】登记表（v416 · 迁移批 4-2 D4 去名）
// ------------------------------------------------------------
//  为什么要有它：有一族机制的**输入本身依赖轴拓扑与队伍构成**（同奏切换顺序 / 下一位登场角色 /
//    协奏能量 / 队伍级规则注入 / 目标效应被谁主动结算）——**逻辑**只能留在引擎里跑（D4 桶），
//    但「**谁**拥有这条桥」是数据，不该以角色名的形式写进引擎（64 号 §3.1 / §5 批 4）。
//  本表就是那句「谁拥有这条桥」的唯一出处：引擎按**能力名**取槽位、按 owner 判「在队与否」，
//    取到谁由本表决定 → 以后换角色只改这张表，不改引擎。
//
//  两块：
//    · team[]  队伍级副作用（谁在队 → 哪个系统改口径）
//        { owner, also?[], effectCapAdd?, feature?, flag?, why }
//          owner        中文名（唯一出处）
//          also         轴行里可能出现的别名键（历史上的拼音写法）
//          effectCapAdd 队伍级「效应层数上限 +N」（0 表示不带这条副作用）
//          feature      反证开关名：`FEATURES.<feature>` 打开才生效（默认关 = 数据侧的正规实现接管）
//          flag         通用布尔标签（引擎里 `teamFx.flags[flag]`）
//    · slots{} 跨系统桥槽位（能力名 → { owner, why }）
//        xinElec   电磁效应侧：dot 不衰减 / C6 可暴击 / C1·C3 主动结算 / 电磁爆发 → 霆心域
//        duetSide  同奏侧：6 链层数上限 / 每层收益 ×1.5 / 3 链额外层 / 2 链下一位爆伤
//        aimMode   共鸣模态侧：爱弥斯 震谐轨迹 / 延奏目标
//        daBridge  达妮娅 集谐「对失谐目标额外附加 1 层干涉」
//        moBridge  莫宁谐振场（偏谐值槽累积效率窗口）
//        chase     跨角色追击：延奏【链式】（谁追击 / 追多久 / 间隔 / 次数 / 账本 tag 都在技能级 `chase` 里）
//  ★ 其余参数仍留在原来的表里（同奏在 DATA_DUET、追击在技能级 chase、千咲 +3 在 DATA_STATES.千咲 的
//    `zone:"effCap"` 规则）—— 本表只回答「是谁」。
// ============================================================
window.DATA_BRIDGES = {
  _meta: {
    build: "v416",
    updated: "2026-11-19",
    source: "机制交流/88-迁移批4-2D4去名与数据表搬迁.md（64 号 §5 批 4 的 D4 8 处 / 4 角色）",
    note: "引擎里不再出现这 4 个角色名的**比较**；「谁拥有这条桥」全部从本表读。逻辑（跨角色时序 / 全局能量 / " +
      "目标效应结算）仍在引擎，等价性由「迁前 vs 迁后全量指纹 2882 行 0 差异 + 两条基线一位不动」证明。",
  },
  team: [
    {
      owner: "千咲", also: ["qianxiao"], effectCapAdd: 3, feature: "qianxiaoInTeam",
      why: "v403 起「异常效应层数上限 +3」的正规实现是 DATA_STATES.千咲 的 `zone:\"effCap\"` 规则" +
        "（延奏窗口内、攻击命中后才给）。本条只在反证开关 FEATURES.qianxiaoInTeam 打开时回到 v395~v402" +
        "「在队即给 +3」的近似口径（测试用它做反向自证）。",
    },
    {
      owner: "绯雪", also: ["feixue"], flag: "shuangfrost",
      why: "绯雪在队 → 所有「附加霜渐」改写为「附加霜冻」（原文与实现见引擎 SHUANGFROST 注释块 / 74 号 §2①）。",
    },
  ],
  slots: {
    xinElec: {
      owner: "心",
      why: "电磁效应侧的四件事 —— ① 电磁 dot 不衰减 ② C6「电磁伤害可暴击」（80%/230%）" +
        "③ C1 踏月归心 / C3 万阙垂天 主动结算一次【电磁效应】伤害（自定义倍率）" +
        "④ 共鸣回路「每添加 1 层【电磁爆发】→ +1 层霆心域并消耗全部爆发」。" +
        "★ v418 迁移批 4-4：这四件的**逻辑与参数**已全部下沉到 `DATA_STATES.心`（`settleMod` / `settle` / " +
        "`write.targetClear` + `settle.*` 结算返回值），引擎里 0 处内联；本槽位只剩两件事：" +
        "① 「谁是电磁侧」的声明者（引擎的 `_xinView / _xinTxyV` 只读视图从它取数据键，不再写字面量）；" +
        "② 同奏侧那 3 段（C4 响应同奏 / C1·C3 同奏 buff / 6 链同奏上限）仍按本槽位的链数取门槛 —— 归批 4 剩余。",
    },
    duetSide: {
      owner: "锁暝",
      why: "同奏侧的 6 链层数上限（duet cap 4）/ 每层收益 ×1.5 / 3 链「变1·变2 额外 1 层」/ 2 链「延1 给下一位爆伤」" +
        "都是跨角色时序 + 队伍 buff，逻辑留引擎；这里只声明「哪一格的共鸣链决定这些门槛」。",
    },
    aimMode: {
      owner: "爱弥斯",
      why: "震谐轨迹 / 星屑窗口 / 延奏目标全部由 DATA_STATES.爱弥斯 驱动；引擎只需知道「谁的模态决定轨迹」" +
        "（`aimMode = modeOfChr(owner)`，震谐/聚爆两模态）。",
    },
    daBridge: {
      owner: "达妮娅",
      why: "C6（集谐）「队伍中的角色对拥有【集谐·偏移】的【失谐】目标造成谐度破坏伤害时额外附加 1 层【集谐·干涉】」" +
        "—— 读的是跨角色谐度破坏事件，逻辑留引擎（按常驻 +1 层近似，见 29 号报告）；这里只声明「谁的链数决定它」。",
    },
    moBridge: {
      owner: "莫宁",
      why: "谐振场（偏谐值槽累积效率窗口）+ r11【临界协议】按面板共鸣效率换算 —— 跨系统窗口留引擎；" +
        "这里只声明「谁的链数/ER 决定窗口与换算」。",
    },
    chase: {
      owner: "相里要",
      why: "延奏【链式】的跨角色追击：触发者是「下一位登场角色的普攻命中」（轴拓扑），只能由引擎持有；" +
        "倍率/窗口/间隔/次数/账本 tag 全部在技能级 `chase`（data\\角色-技能.js 相里要 延1），本槽位只登记「是谁」。",
    },
  },
};

// ============================================================
//  window.DATA_MECH_VIEW —— 【诊断只读视图】的归属登记（v420 · 迁移批 4-6）
// ------------------------------------------------------------
//  为什么要有它：引擎末尾要给诊断面板/测试一份**旧字段名**的只读视图（`res.lu` / `res.aim` / `res.mo` /
//    `res.suo` / `res.qing` / `res.dania` / `res.xin`），这些视图的「形状」是输出契约（旧字段名兼容层），
//    但「**是谁**」不该以角色名字面量的形式留在引擎里（那是批 4 剩下 6 处 `_mech.get("<字面量>")`）。
//    本表就是那 6 个视图的 owner 登记：引擎按 `views.<键>.owner` 去 `_mech` 取声明态 token。
//
//  ★ 边界（D110）：**视图形状仍住引擎**，因为它是「输出字段名」的契约（改它等于改 UI/测试读法）；
//    本表只负责「谁的状态」。（对比：`hg` 的**参数**进了 DATA_HARM_GAUGE、**宿主**留引擎，同一个口径。）
//  ★ 加一个角色的诊断视图 = 在这里加一行（引擎那边若字段形状正好一样，连代码都不用加）。
// ============================================================
window.DATA_MECH_VIEW = {
  _meta: {
    build: "v420",
    updated: "2026-11-19",
    source: "机制交流/92-迁移批4-6同奏门槛与收尾.md（64 号 §6.1 剩余项 ②：6 处 `_mech.get(\"<字面量>\")`）",
    note: "键 = runSimulation 返回值里的输出字段名；owner = 哪个角色的 DATA_STATES 声明态。"
      + "视图只读、不参与任何计算（都在事件循环之后构造），所以改它不会动数字。",
  },
  views: {
    lu: { owner: "陆·赫斯", why: "日髓 / 终局之释义 / 黄金裁量（DATA_STATES.陆·赫斯 的 res）" },
    aim: { owner: "爱弥斯", why: "震谐轨迹 / 星屑窗口 / 同步率 / 共鸣率（DATA_STATES.爱弥斯 的 res）" },
    mo: { owner: "莫宁", why: "质能等价链：静质量能 / 相对动能 / 广域观测（DATA_STATES.莫宁 的 res）" },
    suo: { owner: "锁暝", why: "妄执 / 念相 / 禁锁契主 / 协契 / 延奏窗口（DATA_STATES.锁暝 的 res）" },
    qing: { owner: "清宵", why: "琴心 / 剑韵 / 心剑意 / 天钧 / 万物和鸣（DATA_STATES.清宵 的 res）" },
    dania: { owner: "达妮娅", why: "黯核 / 熵变 / 共形 / 虚质粒子 / 简并虚质（DATA_STATES.达妮娅 的 res）" },
    xin: { owner: "心", why: "应世心 / 照世心 / 统御众机 / 霆心域（DATA_STATES.心 的 res —— `res.xin` / `res.xinTxy` 两个输出字段）" },
  },
};

// ============================================================
//  window.DATA_SHIELD_GRANT —— 技能护盾的**唯一来源**（v417 · 88 号 §7-Q2 的收口）
// ------------------------------------------------------------
//  这是「谁施放哪个技能会给谁一个多长的护盾」的**唯一出处**：同一张表同时喂引擎的两条通路 ——
//    ① 施放当刻写 `shieldState`（吸收量/到期时刻）+ `applyShieldSets()`（荣斗/冥途等「获得护盾」类套装）；
//    ② 挂一条持续窗口 buff `auto_shield_<角色>`（utility/shield），供景燃 4 链等「有护盾时」判据读；
//       另外本技能那一击自己也推一条 `auto_shield_now`（「本技能也视为获得护盾」）。
//  ★ v417 之前是**两套**：这张表只管 ②、`data\角色-技能.js` 的技能级 `shield:{dur}` 只管 ① ——
//    两边有 4 组数值不一致（尤诺 / 桃祈 / 鉴心 / 千咲），已按原文 skillInfo 核定并合并成一份；
//    技能级 `shield` 字段**已物理删除**，`schema-check` S5 把「技能里再写 shield」当硬错误拦下。
//
//  形如：{ "<中文名>": { "<技能 code>": { dur, team?, stat?, pct?, flat?, why } } }
//    dur    护盾持续秒数（必填，原文 skillInfo「护盾持续时间」或技能描述里的「持续N秒」）
//    team   true = 原文写「队伍中的角色 / 附近队伍中所有角色获得护盾」（缺省 false = 只给自己）
//    stat / pct / flat   护盾量：<stat> × pct + flat（stat ∈ atk/def/life；原文没给就不写）
//    why    原文出处（哪个技能/C 条款），以后复核只看这一行
// ============================================================
window.DATA_SHIELD_GRANT = {
  // 夏空 1407.json 固有【幕间伴奏】：「夏空施放共鸣解放歌者的三重华彩时，获得一个自身生命上限100%的
  //   护盾，持续4秒，该护盾在切换至其他角色时不会继承。」
  "夏空": { r01: { dur: 4, stat: "life", pct: 1, team: false, why: "固有【幕间伴奏】生命上限100%/4秒（只给自己）" } },
  // 布兰特 1206.json 共鸣回路 海中戏剧：「施放火焰归亡曲时…附近队伍中所有角色获得护盾…切换至其他角色
  //   不会继承该护盾」＋ skillInfo「护盾持续时间 30」。
  "布兰特": { a11: { dur: 30, team: true, why: "共鸣回路·海中戏剧＋skillInfo 护盾持续时间 30（队伍）" } },
  // 千咲 1508.json 共鸣回路 锯环·终结：「锯环·终结攻击目标，造成湮灭伤害，附近队伍中所有角色获得护盾，
  //   持续30秒」＋ skillInfo「锯环·终结护盾量 2000+80.00%攻击」。
  "千咲": { r21: { dur: 30, stat: "atk", flat: 2000, pct: 0.8, team: true, why: "共鸣回路·锯环·终结（2000+80%攻击／30秒／队伍）" } },
  // 尤诺 1410.json 固有【盈昇】（skill[6]）：「每次施放普攻、重击、闪避反击、共鸣技能、共鸣解放、变奏技能时，
  //   可获得1个基于自身攻击32%的护盾，持续15秒。该护盾在切换至其他角色时不会继承。」
  //   ★ e4【至臻的完满】另有 mingzuo C4：「施放重击·至臻的完满时，队伍中的角色获得一个基于尤诺攻击160%的
  //     护盾，持续时间30秒」——同刻两条都成立，引擎只存一份护盾状态，取 C4 那条（更强且含队伍）。
  "尤诺": {
    e1: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    e2: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    a21: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    a22: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    a23: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    s21: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    e3: { dur: 15, stat: "atk", pct: 0.32, team: false, why: "固有【盈昇】32%攻击/15秒" },
    e4: { dur: 30, stat: "atk", pct: 1.6, team: true, why: "C4 至臻的完满 160%攻击/30秒（队伍；固有 15 秒同刻，取本条）" },
  },
  // 桃祈 1601.json 共鸣回路 攻防转换：skillInfo「御反之隙第 N 段护盾 570/855/1425 + 23.62/35.43/59.06%
  //   防御」＋「护盾持续时间 18」；描述「御反之隙命中目标时消耗1点【刚柔化势】，同时获得护盾」。
  //   ★ 旧表写 30 秒 = 误读了 C3「共鸣技能磐岩护壁的持续时间延长至30秒」——磐岩护壁是减伤层、不是本条护盾。
  "桃祈": {
    a21: { dur: 18, stat: "def", flat: 570, pct: 0.2362, team: false, why: "御反之隙第一段（570+23.62%防御／18秒）" },
    a22: { dur: 18, stat: "def", flat: 855, pct: 0.3543, team: false, why: "御反之隙第二段（855+35.43%防御／18秒）" },
    a23: { dur: 18, stat: "def", flat: 1425, pct: 0.5906, team: false, why: "御反之隙第三段（1425+59.06%防御／18秒）" },
  },
  // 鉴心 1405.json 共鸣回路 混元气旋：skillInfo「护盾持续时间 30」；描述「未达到小周天：获得运气1层的护盾…
  //   小周天：获得运气2层的护盾…大周天·内/外 各多一层」，结束运气状态时按周天再获得一次。
  //   ★ 盾量 skillInfo 有行但 `unit` 为空（基准未标）→ 本表只登记时长，量不写。
  //   ★ e21（冲拳）=「中断运气状态」那一手，同样在护盾链里；旧表 12 秒 / 技能级 15 秒都是无据估计。
  "鉴心": {
    e21: { dur: 30, team: false, why: "混元气旋·中断时冲拳（护盾持续时间 30 秒）" },
    e31: { dur: 30, team: false, why: "运气1层护盾（skillInfo 护盾持续时间 30 秒）" },
    e32: { dur: 30, team: false, why: "运气2层护盾·小周天（30 秒）" },
    e33: { dur: 30, team: false, why: "运气3层护盾·大周天·内（30 秒）" },
    e34: { dur: 30, team: false, why: "运气4层护盾·大周天·外（30 秒）" },
  },
  // 渊武 1303.json mingzuo C4：「施放共鸣解放寂土重明时，队伍中在场角色获得渊武自身200%防御的护盾，
  //   持续10秒。」
  "渊武": { r1: { dur: 10, stat: "def", pct: 2, team: true, why: "C4 寂土重明 200%防御/10秒（队伍）" } },
};

// ============================================================
//  window.DATA_AXIS_HINTS —— 轴行 🔍 诊断的「手动前置」提示表（v416 · 从 HTML 搬出）
// ------------------------------------------------------------
//  键 = `"<中文名>|<技能 code>"`，值 = { what, pre, flag, note }（界面逐字显示，不进任何计算）。
//  `"*|*"` = 兜底条目（任意技能都能当「同奏前置」用）。
//  ★ 这张表是纯文案，搬家的验收标准是「界面逐字相同」（搬完用脚本逐条比对旧表 == 新表）。
// ============================================================
window.DATA_AXIS_HINTS = {
  "赞妮|z13": { what: "焰光", pre: "焰光点数", flag: "按上限40", note: "释放时消耗40焰光，超出转烈阳" },
  "陆·赫斯|e11": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "释放消耗100；300以上e31才触发黄金裁量" },
  "陆·赫斯|e21": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "释放消耗100" },
  "陆·赫斯|e31": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "消耗100；满足300→黄金裁量" },
  "达妮娅|r02": { what: "黯核", pre: "黯核枚数", flag: "按3枚", note: "第2段消耗全部黯核，每枚+150%倍率" },
  // ★ v407 迁移批 2b-1（67 号 §6-E7 结案）：a04/e01 的「资源」列 = **黯核枚数**（上限满核时才开门）
  "达妮娅|a04": { what: "黯核", pre: "黯核枚数", flag: "按上限", note: "黯核满（3 链起 5 枚 / 0-1 链 3 枚）时消耗全部 → 本次 +1200% 且视为共鸣解放" },
  "达妮娅|e01": { what: "黯核", pre: "黯核枚数", flag: "按上限", note: "同上（拟态泡泡也吃 C3 的满核 +1200%）" },
  "达妮娅|r31": { what: "共形能量", pre: "共形点数", flag: "按100", note: "释放清空共形" },
  "达妮娅|a11": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
  "达妮娅|a12": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
  "达妮娅|a13": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
  "达妮娅|a14": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
  "爱弥斯|e01": { what: "同步率", pre: "同步率点数", flag: "按100", note: "释放清空同步率" },
  "爱弥斯|e11": { what: "同步率", pre: "同步率点数", flag: "按100", note: "释放清空同步率" },
  "爱弥斯|r31": { what: "同步率+共鸣率", pre: "同步率点数", flag: "按100", note: "释放同时清空同步率/共鸣率" },
  "清宵|z11": { what: "心剑意", pre: "心剑意点数", flag: "按100", note: "释放清空心剑意" },
  "心|z04": { what: "应世心", pre: "应世心点数", flag: "按100", note: "释放消耗100应世心" },
  "心|z06": { what: "照世心", pre: "照世心点数", flag: "按耗尽", note: "照世心耗尽才可放；释放后清零" },
  "锁暝|e03": { what: "妄执", pre: "妄执点数", flag: "按800", note: "满800替换；释放清空并进念深" },
  "锁暝|e04": { what: "妄执", pre: "妄执点数", flag: "按800", note: "满800替换；释放清空并回念起" },
  "锁暝|e01": { what: "同奏", pre: "—", flag: "视为有同奏", note: "破隙移除同奏、清空妄执、耗20协奏" },
  "莫宁|z11": { what: "静质量能", pre: "质能点数", flag: "按100", note: "满100才可放；释放清空" },
  "莫宁|z21": { what: "相对动能", pre: "动能点数", flag: "按100", note: "满100才可放；释放清空" },
  "*|*": { what: "同奏", pre: "—", flag: "获得1层同奏", note: "任意技能都可用来模拟同奏前置" },
};

// ============================================================
//  window.DATA_RES_GAIN —— 资源「获取侧」的声明（v387 · 2026-11-17）
// ------------------------------------------------------------
//  为什么单列一张：获取是**跨角色**的（「附近队伍中所有角色造成伤害时，为今汐提供…」），
//    放进 DATA_STATES[今汐] 会被「今汐的 legacy 开关」误绑。
//  引擎侧只做解释：`FEATURES.resAuto[角色]` 打开后，按本表的规则把「每一次有伤害的命中」
//    折算成资源层数；**v388 起默认打开**（v387 时默认关闭 = 保持轴行手填的旧口径）。
//
//  原文（`_scripts\_appfeng-cache\1304.json`）：
//    · skill[2] 共鸣回路·万物一心【韶光】的获取规则：
//        「【韶光】上限50点。
//          当今汐处于队伍中时，附近队伍中所有角色获得效果【韶华共济】。
//          【韶华共济】**包含两个独立效果**：
//           · 造成属性伤害时，为今汐提供1点【韶光】，同类属性伤害每3秒可触发1次。
//           · 协同攻击造成伤害时，为今汐提供2点【韶光】，同类属性伤害每3秒可触发1次。」
//    · skill[5] 延奏技能·驭时（延1，倍率 0）：
//        「韶华共济提供【韶光】的触发间隔缩短为同类属性伤害**每1秒**可触发1次，**该效果持续20秒**。」
//    · skill[2] 消耗：「施放时可以消耗今汐**至多50点**【韶光】，每消耗1点【韶光】，
//        使本次共鸣技能惊龙破空的**炳星**的伤害倍率增加」（Lv10 = 每点 44.54%）
//
//  口径（用户 2026-11-17 裁定）：
//    ① 间隔按原文：平时「同类属性每 3 秒 1 次」；延奏【驭时】窗口内「每 1 秒 1 次」，窗口 20 秒。
//    ② 两条独立效果**叠加**：协同那一击同时拿「协同桶 +2」与「属性桶 +1」（各桶按属性分别记 ICD）
//       ⇒ 冷凝（折枝协同）每轮 3 点、衍射（今汐+守岸人非协同）每轮 1 点，合计**每轮 4 点**。
//    ③ 手填与自动并存：轴行「资源」填了值 = 手填生效（以手填层数为起点，本资源无逐层递减机制）；
//       留空 = 用自动累积的层数。**v388 起默认按自动**（界面「资源」列的勾选可逐行/整体切换）。
//    ④ v388 实测（58 号报告）：密度**不是**瓶颈 —— 没有驭时窗口时 3 个桶已饱和（每 3 秒最多 4 点），
//       再补衍射命中也不涨层；真正的杠杆是【驭时】把间隔从 3 秒缩到 1 秒。
// ============================================================
window.DATA_RES_GAIN = {
  _meta: {
    build: "v420",
    updated: "2026-11-19",
    source: "_scripts/_appfeng-cache/1304.json（今汐 skill[2] 共鸣回路·万物一心 / skill[5] 延奏技能·驭时）",
    note: "两条效果叠加（用户 2026-11-17 Q3 确认）；间隔 3 秒、驭时窗口 1 秒×20 秒 = 原文逐字。" +
      "★ v420：「获取侧默认打开/关闭」也在这里声明（`auto:true`），引擎里不再写 `FEATURES.resAuto = {\"今汐\": true}` 这种角色键默认值。",
  },
  "今汐": {
    resName: "韶光",     // 技能条上的 resName（每条 e42 自带，本表只做核对/说明）
    cap: 50,             // 原文「【韶光】上限50点」
    // ★ v420 迁移批 4-6：**获取侧的总开关默认值**（= 旧内联 `FEATURES.resAuto = {"今汐": true}` 的那个 true）
    //   语义：本资源的获取侧「默认打开」→ 轴行「资源」列留空时按自动积累；填了值仍以手填为起点。
    //   运行期仍可用界面勾选 / `setResAutoGlobal(角色, false)` 覆盖（那只是运行时开关，不是数据）。
    auto: true,
    // 两条独立效果：属性桶（所有有伤害的命中）+ 协同桶（协同/后台命中，ev.auto）
    rules: [
      { kind: "normal", gain: 1, icd: 3,
        why: "「造成属性伤害时，为今汐提供1点【韶光】，同类属性伤害每3秒可触发1次」" },
      { kind: "coop", gain: 2, icd: 3,
        why: "「协同攻击造成伤害时，为今汐提供2点【韶光】，同类属性伤害每3秒可触发1次」" },
    ],
    // 延奏【驭时】：施放本角色延奏技能 → 开一个 20 秒窗口，窗口内间隔缩到 1 秒
    window: { on: ["延1"], icd: 1, dur: 20,
      why: "「韶华共济提供【韶光】的触发间隔缩短为同类属性伤害每1秒可触发1次，该效果持续20秒」" },
  },
};

// ============================================================
//  window.DATA_COND_TERMS —— 轴行「条件」列的术语表（v392 · B12-C1）
// ------------------------------------------------------------
//  用途：把「真条件门」（杀戮武装期间 / 彤华≥60 / 生命<60% / 目标<70% …）从「打勾」升级成
//    **按数值判定**。条目侧在 `data\增益-BUFFS.js` 写：
//        cond: { "彤华": { op: ">=", v: 60 } }        ← 判定规则（术语 + 比较 + 阈值）
//        condText: "【彤华】积攒60点以上"              ← 原文措辞，界面/报告都用它
//    轴行侧在「条件」列填 `彤华=60`（或顶部条件条统一填），引擎 `Engine.Cond` 统一判定。
//
//  判定三态（向后兼容的关键，见 61 号 §7-3 与 62 号 §2）：
//    ① 填了数值 → 按数值判定（满足即生效、不满足即不生效，「满足」勾选此时不参与）
//    ② 没填     → 回落旧口径：勾了「满足」才生效（旧存档 / 内置方案一字不改照样能用）
//    ③ 条目没有 cond → 与以前完全一致
//
//  字段：unit 单位（界面后缀）、hint 人话说明（界面 title）、short 简称（条件列里可当别名写）
//  ★ 新增术语：只在这里加一行 + 在条目的 cond 里引用；不要在引擎里写角色名分支。
// ============================================================
window.DATA_COND_TERMS = {
  "自身生命": { unit: "%", hint: "自身当前生命占生命上限的百分比（100 = 满血）", short: "生命" },
  "目标生命": { unit: "%", hint: "目标当前生命占生命上限的百分比（100 = 满血）", short: "目标" },
  "彤华": { unit: "点", hint: "丹瑾【彤华】当前积攒点数（上限见共鸣回路）" },
  "念意": { unit: "点", hint: "白芷【念意】当前点数（施放共鸣技能应急预案时按点数转化）" },
  "普攻叠层": { unit: "层", hint: "安可 1 链：普攻命中叠层（每层热熔 +3%，最多 4 层）" },
  "加麻加辣": { unit: "层", hint: "炽霞固有【加麻加辣】叠层（每发【热压弹】+1 层，最多 30 层）" },
  "杀戮武装": { unit: "层", hint: "卡卡罗共鸣解放【杀戮武装】是否生效中（1 = 生效中）" },
  "狮子奋迅": { unit: "层", hint: "凌阳共鸣解放【狮子奋迅】是否生效中（1 = 生效中）" },
  "天籁": { unit: "层", hint: "白芷固有【天籁】是否已拾取（1 = 已拾取）" },
  "朱蚀之刻": { unit: "层", hint: "目标是否携带丹瑾【朱蚀之刻】标记（1 = 携带）" },
  "缚罪标记": { unit: "层", hint: "目标是否带吟霖【缚罪标记】或【惩罚印记】（1 = 带）" },
  "解离": { unit: "层", hint: "目标是否拥有珂莱塔【解离】效果（1 = 有）" },
  "雪锈": { unit: "层", hint: "绯雪【雪锈】层数（最多 3 层）" },
  "决意": { unit: "点", hint: "卡提希娅（芙露德莉斯）【决意】当前点数（每 30 点一层，最多 120）" },
  "月相流转": { unit: "层", hint: "尤诺是否处于【月相流转】状态（1 = 处于）" },
  "小孩子才做选择": { unit: "层", hint: "丽贝卡是否获得【小孩子才做选择】效果（1 = 有）" },
  "荷蓑出林": { unit: "层", hint: "仇远是否已施放共鸣技能【荷蓑出林】（1 = 已施放，之后答剑倍率 +600%）" },
};

// ============================================================
//  UI 诊断块（v411 迁移批 3c）：偏谐/谐度面板里「按角色」的机制状态行 —— **数据驱动**
//
//  背景：64 号 §2 的「U 类」3 处 = 轴行/面板诊断里的角色名硬编码。v411 把其中**纯展示**的两处
//  （莫宁 / 爱弥斯）搬到这里：UI 只按本表逐条渲染，不再出现 `cn === "角色名"`。
//
//  字段：who    谁的机制（与当前行角色按 chrSame 比较，不匹配就不渲染）
//        title  行首标题
//        fields 字段清单：[标签, 取值 key（= `runSimulation()` 返回对象里那些子对象 mo/aim 的字段）,
//                可选尾缀]；布尔值渲染「是 / 否」；尾缀里可写 `{其它key}`（如 `/30（峰值 {peak}）`）
//
//  ★ 与 `LAST_RES` 的契约：key 必须与 `runSimulation()` 返回的**同名子对象**一致
//    （`las.mo` / `las.aim` 由引擎的 `mo:` / `aim:` 输出视图提供）；C367 守着这条契约。
//  ★ 菲比那块（周行诊断里的祈愿/福音**输入框** + 写回 `row.qy/fy`）**不在本表**：
//    它是「可编辑的轴行输入」，不是只读状态行 —— v419 迁移批 4-5 起由下面那张
//    `window.DATA_AXIS_FIELDS` 声明（渲染 `AxisFieldsHtml` / 写回 `AxisFieldsApply`）。
//
//  新增一条诊断行：只在这里加一行 + 保证 `runSimulation()` 有同名子对象；不要在 UI 里写角色名。
// ============================================================
window.DATA_DIAG = {
  mo: {
    who: "莫宁", title: "莫宁",
    fields: [
      ["模式", "mode"], ["静质量能", "jing", "/100"], ["相对动能", "xiang", "/100"],
      ["位势转换", "z11", " 次"], ["反演", "z21", " 次"], ["未满被挡", "blocked", " 次"],
    ],
  },
  aim: {
    who: "爱弥斯", title: "爱弥斯",
    fields: [
      ["模态", "mode"], ["震谐轨迹", "trail", "/30（峰值 {peak}）"], ["追加", "extra", " 段"],
      ["星屑共振", "star"],
    ],
  },
};

// ============================================================
//  window.DATA_AXIS_FIELDS —— 轴行「可手填字段」的声明（v419 · 迁移批 4-5）
// ------------------------------------------------------------
//  背景：v378 B6 起菲比有两个手填框（【祈愿】/【福音】），但它是 UI 里的
//    `chrCN(row.chr) === "菲比"` 分支 + 两个写死的输入框 id（`manFeiQy` / `manFeiFy`）
//    —— 64 号 §6.1「清零剩余 4 项」的第 1 项。本表把它变成「数据声明 → 通用渲染 + 通用写回」：
//    UI 只有三个纯函数（`axisFieldsDecl` / `axisFieldsHtml` / `axisFieldsApply`），**运行时零角色名**。
//
//  ★ 用法：以后任何角色要加手填字段，**只改这里**（HTML 一行不动）：
//      "<中文名>": { title, hint, fields: [ { key, row, label, type, min, max, def, note } ] }
//    · key    字段名（= `DATA_STATES[角色].res` 里的资源键）
//    · row    写回哪个**轴行属性**（= `DATA_STATES[角色].initFromAxis[key]`；引擎 `Mech.seedAxis` 按它取初值）
//    · label  中文标签（界面用的游戏术语，绝不暴露英文键）
//    · type   "int"（整数，步进 1）｜"number"（可小数）
//    · min/max 取值范围（写回时夹在这个区间）
//    · def    默认值（轴行没填时输入框显示的初值）
//  ★ 与 DATA_STATES 的对账**由 schema-check S5 机检**（label/max/def/row 逐项比对 res / initFromAxis）：
//    改了 res.max 却忘了改这里 = 硬错误（两处必须同步；反向自证见 S5 的「改坏即退出码 1」实测）。
//  ★ 写回语义与旧内联逐字一致：夹在 [min,max]、**输入框清空 = 0**（旧代码 `parseFloat(v) || 0`）。
// ============================================================
window.DATA_AXIS_FIELDS = {
  // ★ v430 未建模批 2（103 号 §9 批 2 · B7/B8/B9）：**轴级全局输入**（保留键 `_axis`）
  //   与角色行字段同一张表、同一套语义（声明 → 通用渲染 → 通用写回），但它是**整条轴共用**的
  //   「目标 / 装备」参数，不落到任何轴行上，所以没有 `row` 字段、也不参与 DATA_STATES 对账
  //   （schema-check 的 S5「轴行字段契约」按 `_` 前缀跳过角色校验，另有一段 `_axis` 专用契约）。
  //   三个字段的默认值**刻意等于旧口径**（旧实现就是「一律 4C / 一律满层 / 目标就是怒涛海啸级」）：
  //     ① harmCost  目标 Cost 档 —— 处决（谐度破坏）基础值取 `DATA_HARM_GAUGE.costBase[档]`，默认 4 → 10027
  //     ② targetTier 目标阶级 —— 是/不是「怒涛级或海啸级」；默认「是」= 露帕【追猎】那 10% 照给
  //     ③ weaponLy  武器谐振层数 —— -1 = 按各效果自己的最大层（旧口径）；0~n = 全部「每层」效果按 min(上限, n)
  //   ★ 为什么不做成近似开关（98 号 v430 记录）：这三条**原文都给了明确档位数值**，缺的只是一个输入口；
  //     做成开关反而会与「你填的档位」互相打架 —— 现在档位本身可由用户指定，勾选框就没有意义了。
  //   ★ 读取侧（引擎表达式）：`axisVal('<key>')`（与 `approxV('<id>','<key>')` 同一形状，未声明 = 0）。
  _axis: {
    title: "轴级输入（目标 / 武器；整条轴共用）",
    hint: "这三项是「目标与装备」的参数，不随轴行变化。默认值 = 旧口径（4C / 怒涛海啸 / 满层），改了立即重算。",
    fields: [
      {
        key: "harmCost", label: "谐度破坏·目标档位", type: "select", def: 4,
        opts: [
          { v: 4, label: "4C（基础 10027）" },
          { v: 3, label: "3C（基础 2149）" },
          { v: 1, label: "1C（基础 716）" },
        ],
        note: "处决（谐度破坏）的基础值按目标的 Cost 档取（1C=716 / 3C=2149 / 4C=10027，见 DATA_HARM_GAUGE.costBase）；默认 4C = 旧口径",
      },
      {
        key: "targetTier", label: "目标阶级", type: "select", def: 1,
        opts: [
          { v: 1, label: "怒涛级 / 海啸级" },
          { v: 0, label: "其他（普通 / 精英）" },
        ],
        note: "原文里若干机制只在「怒涛级或海啸级」目标上成立（露帕【追猎】的热熔 +10% 与满 3 名热熔的额外 +10%）；默认「是」= 旧口径（按目标就是怒涛/海啸级常驻）",
      },
      {
        key: "weaponLy", label: "武器谐振层数", type: "int", min: -1, max: 14, def: -1,
        unit: "层",
        note: "武器谐振里「每层 X%」的效果按这一层数缩放（每个效果再按自己的上限夹取）；-1 = 按各自最大层（旧口径），0 = 完全不给，n = 按 n 层",
      },
      // ★ v433 未建模批 4（103 号 A26）：**技能级的「二选一」输入** —— 夏空 共鸣解放·歌者的三重华彩的
      //   【交响诗·主音】颜色（原文 1407.json skill[3]：「主音为绿色时：…添加一层【风蚀效应】。
      //   主音为黄色时：…添加一层【光噪效应】。」）。数据侧写 `applyEffectAlt:{key:"xkMain", v:1, effect:"光噪效应"}`
      //   的技能（今天只有夏空 r11）会按这里的选择改附加的效应；默认 0 = 绿色 = **旧口径**（一位不动）。
      //   ★ 为什么不做成近似开关：原文两种颜色都把「附加哪个效应」写死了，缺的只是「玩家选了哪个」这个入口。
      {
        key: "xkMain", label: "交响诗·主音颜色", type: "select", def: 0,
        opts: [
          { v: 0, label: "绿色（附加【风蚀效应】）" },
          { v: 1, label: "黄色（附加【光噪效应】）" },
        ],
        note: "夏空·共鸣解放【歌者的三重华彩】的【交响诗·主音】：绿 = 风蚀效应、黄 = 光噪效应（原文两种颜色各给一种）；默认绿色 = 旧口径",
      },
    ],
  },
  "菲比": {
    title: "菲比资源（本行起始值；进入赦罪/告解会消耗祈愿）",
    hint: "祈愿：普攻/闪避反击/共鸣技能命中获取；福音：共鸣解放回复；z21 消耗 30（赦罪 15）。",
    fields: [
      { key: "qy", row: "qy", label: "祈愿", type: "int", min: 0, max: 100, def: 100,
        note: "v378 旧口径上限 100（原文 120 点、每秒 +5）→ ★待拍板 Q6-1，见 47 号 §7" },
      { key: "fy", row: "fy", label: "福音", type: "int", min: 0, max: 100, def: 0,
        note: "v378 旧口径上限 100（原文 60 点，施放圣祷赦罪/显明告解时回复 60）→ ★待拍板 Q6-2" },
    ],
  },
  // ★ v429 未建模批 1b（103 号 A14）：【日灵能量】的手填框 —— 她**自己的声骸技能不在技能库**，
  //   原文「附近队伍中所有角色施放声骸技能时 +10」在轴里只能由队友的技能驱动；
  //   自己的那一次（玩家的声骸技能）用这个框填「本行起始值」，语义与「前置」同一档（行级输入）。
  "西格莉卡": {
    title: "西格莉卡资源（本行起始值）",
    hint: "日灵能量：队友施放声骸技能时每同名 +10（上限 60）；自己的声骸技能不在技能库里 → 在这里手填。",
    fields: [
      { key: "deling", row: "dl", label: "日灵能量", type: "int", min: 0, max: 60, def: 0,
        note: "原文「上限60点、附近队伍中所有角色施放声骸技能时 +10」；≥30 时符语本源消耗 30 换 +50% 倍率，<30 时每 10 点 +15% 加深" },
    ],
  },
  // ★ v432 未建模批 3（103 号 A68）：卡提希娅【决意】——「每积攒 30 点 → 爆伤 +25%/层（≤4 层）」，
  //   但原文**没给每次命中获得多少点**（1409.json skill[2]「…命中目标时获得【决意】」后面没有数）→ 按既定口径
  //   做成行级手填；缺省 120 = 旧口径（v378 那条静态条目就是 `cond{决意>=120}` 才给满 4 层）。
  "卡提希娅": {
    title: "卡提希娅资源（本行起始值）",
    hint: "决意：芙露德莉斯形态命中获得（每次多少点原文未给）→ 在这里填本次积攒量；30 点折 1 层爆伤，随后清零。",
    fields: [
      { key: "决意", row: "jd", label: "决意（本次积攒量）", type: "int", min: 0, max: 120, def: 120,
        note: "缺省 120 = 旧口径（满 4 层）；填 0 = 这一行不叠 C1 的爆伤层数；转化后清零（原文「进入显化时清空【决意】」）" },
    ],
  },
};

// ============================================================
//  window.DATA_AXIS_RES_COL —— 轴行「资源」列**对这个角色是什么**（v419 · 迁移批 4-5）
// ------------------------------------------------------------
//  背景：「资源」列是**行级输入**（`row.res` → `Engine.Damage.hit` 的第 6 参 `resLayers`
//    → 声明侧表达式变量 `resCol`），丹瑾的 C4 用的就是它（`when:{skills:[z11,z12], resLayers:">=60"}`
//    = 原文「【彤华】积攒 60 点以上」）。引擎里**没有任何角色名**，但「这一列填的是什么」这件事
//    以前只有今汐写进过数据（`DATA_RES_GAIN.今汐.resName = 韶光`），其余角色在界面上统统叫「资源」。
//  本表补齐这层命名（纯展示，不进任何计算）：
//      { label 界面名（游戏术语）｜ unit 单位 ｜ hint 一句话说明 ｜ why 原文出处 }
//  ★ 优先级：`技能自带的 resName` > `DATA_RES_GAIN[角色].resName`（获取侧，今汐）> 本表 > 「资源」。
//  ★ 为什么不能改成「从 DATA_STATES 的资源取初值」：`res` 列是**逐行**的（同一条轴里每行可以填不同层数），
//    而 `Mech.seedAxis` 只按「该角色的第一行」给**状态**赋初值 —— 两者语义不同，不能互相替代
//    （26 号 §4.22 D86 的同类坑）。所以这一列只能留引擎当输入，命名放数据。
// ============================================================
window.DATA_AXIS_RES_COL = {
  "丹瑾": {
    label: "彤华", unit: "点",
    hint: "丹瑾【彤华】当前积攒点数（C4「积攒 60 点以上」→ 缭乱/纷落暴击 +15%）",
    why: "appfeng 1602 mingzuo C4 ——「【彤华】积攒60点以上时，缭乱、纷落的暴击提升15%」",
  },
  "赞妮": {
    label: "焰光", unit: "点",
    hint: "赞妮【焰光】当前点数（重斩·终夜 z13 至多消耗 40 点，每点 +9.95% 倍率）",
    why: "appfeng 1507 共鸣回路·黯夜将明 ——「未处于灼焰形态时上限100，处于灼焰形态时上限150」",
  },
  "达妮娅": {
    label: "黯核", unit: "枚",
    hint: "达妮娅【黯核】枚数（C3「拥有 3 枚黯核时 +1200%」/ r02 每枚 +150%）",
    why: "appfeng 1512 mingzuo C3 与 r02（原文「消耗全部【黯核】」；层数口径见 78 号 §5-E7）",
  },
  "心": {
    label: "霆心域", unit: "层",
    hint: "心【霆心域】层数（上限 100；C1 每层 42%，电磁模态专属）",
    why: "appfeng 1311 共鸣回路·电磁 ——「每添加1层【电磁爆发】使心获得1层霆心域，可叠加100层」",
  },
  "景燃": {
    label: "命火", unit: "点",
    hint: "景燃【命火】（C2 门槛：填 > 0 = 处于荧惑且【命火】≠0，最多计入 25 个「每 1000 生命」单位）",
    why: "appfeng 1306 mingzuo C2【命火】——「施放重击·劫魄或踏罡消耗25点【命火】…最多计入25000点生命上限」",
  },
  "爱弥斯": {
    label: "即刻响应", unit: "状态",
    hint: "填 > 0 = 处于【即刻响应】状态（C1：重击·爱弥斯/机兵爆伤 +300%）",
    why: "appfeng 1310 mingzuo C1 ——「即刻响应状态下，重击·爱弥斯、重击·机兵的暴击伤害提升300%」" +
      "（`data\\机制-修正.js` 的 DATA_MODS 用 `resLayers:\">0\"` 判）",
  },
  "陆·赫斯": {
    label: "日髓能流", unit: "点",
    hint: "陆·赫斯【日髓能流】（上限 300；填 ≥300 = 已满 → 斩杀日冕·曜进入【黄金的裁量】，e11/e21/e31 倍率 +110%）",
    why: "appfeng 1510 技能 desc ——「施放变奏技能使【日髓能流】+100」「施放斩杀日冕·环/破/曜消耗100点」" +
      "「若【日髓能流】已满300则进入【黄金的裁量】」（DATA_MODS 用 `resLayers:\">=300\"` 判）",
  },
};

// ============================================================
//  window.DATA_HARM_GAUGE —— 偏谐值槽的参数 + 谐振场加成（v419 · 迁移批 4-5）
// ------------------------------------------------------------
//  背景：偏谐值槽在引擎里是一个**跨系统宿主对象** `hg`（处决合法性 / 处决后锁定 / 谐振场窗口），
//    它不属于任何角色 —— 谐度破坏、`write:{harmGauge:"max"}`、莫宁谐振场、界面面板都读写同一份。
//    v419 之前的形状是「宿主留引擎 + 5 个数字写死在 `const HARM_GAUGE = {...}`」，
//    其中 `fieldBoost 0.5` / `fieldDur 25` 是**莫宁【谐振场】的数字**（原文「范围内全队偏谐值累积效率
//    提升50%，持续25秒」）→ 数字留在引擎 = 「改莫宁要动 HTML」。本表把它们下沉：
//      · max / gain / lockout   归一化槽的三个旋钮（界面面板可调、存档可还原；`SAVE_VER` 不升）
//      · field.boost            谐振场窗口内的累积效率加成（**只有莫宁的声明会开这个窗口**：
//                               `DATA_STATES.莫宁` 的 `field:{harm:"t + 25"}` → 引擎写 `hg.fieldUntil`）
//      · field.dur              窗口时长兜底值（仅当某条声明只写 `field:{harm:true}` 时用；
//                               莫宁自己把 25 写进表达式 → 改她的时长改的是 `DATA_STATES.莫宁`）
//  为什么宿主必须留引擎：槽是**目标级单值** —— 处决合法性与锁定要在事件里逐击判定、
//    `write:{harmGauge:"max"}` 要跨系统写、面板/存档要能改回来。声明侧只该给**参数**（本表）
//    与**开窗时机**（DATA_STATES），不该给「谁在读这一格」。
//  ★ 唯一来源：引擎 `harmGaugeDefaults()` 从本表**拷贝**一份给运行时对象（界面/存档改的是副本，
//    不回写数据）。schema-check S5 校验形状；C385 守「改数据 → 运行时生效 + 缺省值兜底」。
// ============================================================
window.DATA_HARM_GAUGE = {
  max: 100,
  gain: 1.4,
  lockout: 5,
  // ★ v430 未建模批 2（103 号 §9 批 2 · B8 `harm_base`）：**谐度破坏的「基础值 × 档位」表**
  //   原文（`机制交流\伤害机制总纲.md` §457 / 术语约定 §8.8，处决公式）
  //     「造成一次固定伤害：基础值（1C=716 / 3C=2149 / 4C=10027）× 等级倍率(90级=1600%) × 抗性区 × 防御区 × (1+谐度破坏增幅/100)」
  //   旧状态：引擎里散落两份（`Engine.Harm.execute` 的 `base: sd.harmBase || 10027` 与谐振面板
  //     `harmSingleDmg()` 里的 `const BASE = {1:716,3:2149,4:10027}`），轴上没有「目标几 C」入口 → 一律 4C。
  //   现行：**唯一来源 = 本表**；档位由轴级输入 `DATA_AXIS_FIELDS._axis` 的 `harmCost` 决定（默认 4 = 旧口径）。
  costBase: {
    "1": 716,
    "3": 2149,
    "4": 10027,
  },
  costBaseWhy: "1C / 3C / 4C 三档＝目标的 Cost 档（越大的目标基础值越高）；处决伤害 = 本表档位值 × 1600% × 抗性 × 防御 × (1+增幅/100)",
  field: {
    owner: "莫宁",
    boost: 0.5,
    dur: 25,
    why: "莫宁【谐振场】/【强谐振场】——「范围内队伍中所有角色的偏谐值累积效率提升50%，持续25秒」" +
      "（开窗时机由 `DATA_STATES.莫宁` 的两条 `field:{harm:\"t + 25\"}` 规则承担）",
  },
  why: "槽是归一化近似：appfeng 的 skill/avatar JSON 里没有「削韧值 / 偏谐值」字段（数据缺口）→ " +
    "gain 由赞菲光实测轴反推（解：v217 起是「每事件 3.2」，但当时口径读的 `sd.hits` 在运行时**恒为空** → 实际每事件 1 段）。" +
    "★ v422 批 5-1：段数口径改正（引擎新增 `hitSegs` = 数据侧 `hits.length`，偏谐槽按**真段数**累积）后重新标定 ——" +
    "gain 3.2 → **1.4**（= 3.2 ÷ 平均段数 ≈2.3）；判据与三档实测见 94 号 §4：赞菲光满槽 9.24s → 7.86s、处决仍在 10.09s，" +
    "两条预设基线一位没动；1.3 / 1.4 / 1.5 三档在 19 个偏谐轴上的处决结论完全一致，取中位留两侧余量。",
};

// ============================================================
//  window.DATA_APPROX —— 「近似机制」登记表 + 开关 / 手填入口（v423 · 用户 2026-11-19 明确要求）
// ------------------------------------------------------------
//  背景（用户原话的意思）：有些机制**原文只写了效果、没给数值**（或者根本没法统计），
//    我们只能按近似算。最典型的是达妮娅的【虚质粒子】——原文没写每次给多少 / 消耗多少，
//    逐帧看也找不出规律。要求是：**不要藏起来**，让它
//      ① 在轴上行看得见（该角色相关的行上直接一行小提示 + 一个勾选框）；
//      ② 当场能勾（不弹窗、不切页面、不进单独界面），勾/取消立即重算；
//      ③ 有一份清单一查就知道哪些角色有这种缺陷（`机制交流\98-近似机制清单.md`，本表是它的源头）。
//
//  字段（一条 = 一个近似项）：
//    id      开关 id（表达式里写 `approx('<id>')`；手填值写 `approxV('<id>','<key>')`）
//    chr     归属角色（中文名；轴行按 `chrCN(行角色)` 匹配 → 只在该角色的行上出提示）
//    name    游戏术语里的名字（出现在轴行提示与顶部汇总条上）
//    lack    缺什么（原文没给的是数值？来源？触发条件？）—— 写清「为什么会有近似」
//    now     现在按什么近似算（= 开关**开**时的口径）
//    off     关掉这个开关时怎么算（= 开关**关**时的口径）
//    effect  影响哪个乘区 / 哪条效果（能说清就说到乘区与倍率）
//    def     默认开关状态（**true = 默认认为它成立**；数据里除 `def:false` 外一律默认开）
//    wired   true = 这个开关**真的接进了计算**；false = 登记项（看得见、能勾，但当前还不影响数字）
//    hint    轴行上那行短提示（中文、一眼能懂；前缀 ⚠ 与括号里的「当前按…计算」由引擎拼）
//    skills  在**哪些技能行**上出提示（该角色自己的技能 code；空数组 = 只出现在顶部汇总条）
//    inputs  手填入口（可选）：{key,label,unit,min,max,defNull,skills,note}
//              key      `approxV('<id>','<key>')` 的键
//              skills   这个输入框出现在哪些技能行上（空 = 出现在本项所有提示行上）
//              defNull  true = 默认「不填」（不填 = 走近似，不做数值记账）
//    delta   开关「开 vs 关」的影响（量化，写进 98 号清单；登记项写 0 与原因）
//
//  ★ 引擎侧唯一实现：`window.Approx`（`on/set/val/setVal/items`）+ 表达式变量 `approx()/approxV()`。
//    UI 只有两处：轴表顶部汇总条（`#approxBar`，能看能勾）与轴行小提示（勾选框在行内，立即重算）。
//  ★ 开关状态存进存档（`APPROX` 字段；旧档没有该字段 → 全部回落默认值，`SAVE_VER` 不用升）。
//  ★ 新增一条近似项时**必须同时**改：本表 + `机制交流\98-近似机制清单.md`（用户要求的清单文档）。
//  ★ schema-check S5 校验形状（id 唯一 / 角色存在 / 技能属于该角色 / 表达式里引用的 id 必须在本表）。
// ============================================================
window.DATA_APPROX = {
  note: "近似机制登记表（开关默认开 = 默认认为它成立）。清单文档：机制交流\\98-近似机制清单.md",
  items: [
    // ---------------------------------------------------------------- ① 达妮娅 · 虚质粒子
    {
      id: "dania_vpor",
      chr: "达妮娅",
      name: "虚质粒子",
      lack: "原文（appfeng 1211.json skill[2] 共鸣回路）只写「处于幻灭之形且【虚质粒子】大于0时，常态攻击命中目标，"
        + "**消耗【虚质粒子】**，使本次技能获得：伤害为共鸣解放伤害、伤害倍率提升50%、【共形能量】获取效率提升100%」——"
        + "**没写每次消耗多少点**；获取侧「处于布景之形，常态攻击造成伤害时，获得【虚质粒子】」也**没写每段获得多少点**。"
        + "（有数值的那两条原文给了：变奏/拟态泡泡 +25 点、熵变强化·布景之形每秒 1 点、C3 提升至每秒 4 点。）",
      now: "默认**按「吃到」计算** —— 幻灭之形的常态攻击（a11~a14）一律视为消耗成功：伤害类型改为共鸣解放、倍率 +50%。"
        + "填了「每次消耗」就改成按池子真实记账（`res.vpor` 不足则本次吃不到，吃到了就扣掉）；"
        + "填了「每次获得」则布景之形的常态攻击（a01~a04）按该值累积虚质粒子（上限 100）。"
        + "轴行「前置 / 满足」「资源」列这两条**旧手填入口优先级最高**，行为一字未改。",
      off: "关掉 = 本次吃不到（倍率不加 50%、伤害类型仍为普攻），获取侧也不再按手填值累积。",
      effect: "倍率区 ×1.5（a11~a14 各自）+ 伤害类型改写为共鸣解放（连带共鸣解放增伤/加深、以及「视为共鸣解放」类条目）",
      def: true,
      wired: true,
      hint: "原文没写每次消耗多少，当前按「吃到」计算",
      skills: ["a01", "a02", "a03", "a04", "a11", "a12", "a13", "a14"],
      inputs: [
        { key: "gain", label: "每次获得", unit: "点", min: 0, max: 100, defNull: true,
          skills: ["a01", "a02", "a03", "a04"],
          note: "布景之形·常态攻击每段获得多少点（原文未给；不填 = 不建模获取侧）" },
        { key: "cost", label: "每次消耗", unit: "点", min: 0, max: 100, defNull: true,
          skills: ["a11", "a12", "a13", "a14"],
          note: "幻灭之形·常态攻击每段消耗多少点（原文未给；不填 = 按「吃到」近似，填了 = 按池子记账）" },
      ],
      delta: "开→关：每次 a11/a12/a13/a14 的倍率 ×1.5 消失且伤害类型回「普攻」（实测见 99 号 §2；达妮娅 6 链输出轴卡整条降约 1/3）",
    },
    // ---------------------------------------------------------------- ② 达妮娅 · 共形能量获取
    {
      id: "dania_conformal",
      chr: "达妮娅",
      name: "共形能量（获取侧）",
      lack: "原文「处于幻灭之形，常态攻击 / 共鸣技能·轻唤·幻灭之形造成伤害时，获得【共形能量】」——"
        + "**没写每次获得多少点**（有数值的那条给了：放逐·幻灭之形第 2 段 +40 点、上限 100）。",
      now: "只建模了「放逐·幻灭之形第2段 +40」这一条来源，常态攻击/轻唤·幻灭之形的获取侧**不计**（= 0 点）。",
      off: "关掉 = 连 +40 那条也不算（会让 r31 更难满足「共形能量满」）。",
      effect: "只影响【帷幕终景·幻灭之形】（r31）能否施放；引擎**不拦**施放，所以对伤害数字当前是 0 影响。",
      def: true,
      wired: false,
      hint: "每次获得多少原文没写，当前只算「放逐·幻灭之形第2段 +40」",
      skills: ["r31"],
      inputs: [],
      delta: "0（登记项：引擎不拦 r31 的施放，共形能量只当「够不够」的门槛，没有数字落点）",
    },
    // ---------------------------------------------------------------- ③ 达妮娅 · C2 集谐的持续时长
    {
      id: "dania_c2_harm",
      chr: "达妮娅",
      name: "C2·集谐「谐度破坏增幅 +20」的持续时长",
      lack: "原文写「…该角色谐度破坏增幅提升20点，**持续15秒**」；旧实现只算**本击**（不落窗口）。"
        + "缺的不是数值，是「窗口怎么落」这一层统计口径。",
      now: "**已按原文落成 15 秒窗口**（v426）：`start=t / end=t+15`，并保留 `thisHit`（「持续15秒」包含施加当刻）。",
      off: "关掉 = 这条 +20 完全不生效（引擎只认 `zone:\"harm\"` 的 buff；本条是它唯一的来源之一）。",
      effect: "谐度破坏增幅（`zone:\"harm\"`，点数）→ ①处决（谐度破坏）的 `boost`；②集谐干涉的最终伤害区",
      def: true,
      wired: true,
      hint: "原文写持续15秒，已按原文落窗口",
      // ★ v425：锚到「会附加【集谐·偏移】」的那几行（`offsetModeIn:"集谐"` 的技能），
      //   让这条**在轴行里能直接勾**，而不是只挂在顶部汇总条上（用户 2026-11-19 第 3 次点名「全都要能就地勾」）。
      skills: ["a03", "a04", "a13", "a14", "r11", "r21", "变01", "变11"],
      inputs: [],
      delta: "0（实测：达妮娅 `CHARS.effects` 含「集谐·偏移」→ 她每次命中都会重写这条 buff，窗口被不断刷新 ≈ 常驻；"
        + "集谐档 42s 的 `谐1` 处决在两种口径下都是 +20 生效，8 档指纹轴 ΣΔ=0。只有她停手 >15 秒才看得出窗口，"
        + "已有 C402 用「16 秒空窗」反向证明窗口真的会过期）",
    },
    // ---------------------------------------------------------------- ③b 达妮娅 · 蚀刻繁彩的累积效率换算
    {
      id: "dania_etch_eff",
      chr: "达妮娅",
      name: "蚀刻繁彩「偏谐值累积效率 → 谐度破坏增幅」的换算量",
      lack: "原文（appfeng 1211.json skill[7] 固有【蚀刻繁彩】·集谐）「队伍中的角色偏谐值累积效率超过100%时，"
        + "每超过10%的偏谐值累积效率使对应角色谐度破坏增幅提升8点，上限40点」——"
        + "**「偏谐值累积效率」是逐角色的百分比面板值**（声骸/武器/队友给的那种），引擎里没有这个输入口："
        + "`DATA_HARM_GAUGE.field.boost` 只是莫宁【谐振场】的**场地倍率**，不是角色面板，也没有逐角色字段。"
        + "（★ 注意：「偏谐值累积效率」= 百分比，管偏谐值槽涨得快不快；「谐度破坏增幅」= 点数，进处决倍率与集谐干涉。"
        + "两者不是同一个东西，用户 2026-11-19 点名过，见 术语约定 §3.10。）",
      now: "同一句原文里的**前半段 +10 点是写死的**，那部分一律算（`zone:\"harm\"`，与开关无关）；"
        + "后半段的换算**要你填一个数**才生效：填「累积效率 x%」→ 换算量 = `min(40, floor((x − 100)/10) × 8)`。"
        + "不填 = 只给 +10 点（不做无依据的猜测）。",
      off: "关掉 = 换算部分恒为 0（只剩原文写死的 +10 点），手里填的数也不再用（但不清空，重新勾上就恢复）。",
      effect: "谐度破坏增幅（点数）→ ①处决伤害 `boost`；②集谐干涉最终伤害区（每点 × 0.12% × 层数）",
      def: true,
      wired: true,
      hint: "「偏谐值累积效率」超过100%的那半段要填数才算（不填=只给原文写死的+10点）",
      skills: ["变01", "变11", "r21", "r31", "谐1"],
      inputs: [
        { key: "eff", label: "累积效率", unit: "%", min: 0, max: 300, defNull: true,
          note: "队伍角色的【偏谐值累积效率】面板值（不含【谐振场】那类场地倍率）；不填 = 换算部分按 0" },
      ],
      delta: "实测（集谐 c3 轴，42s 那一发【谐度破坏】87,763.315）：填 110% → 92,778.362（+5,015.047 / +5.71%）；"
        + "填 120% → 97,793.408（+11.43%）；填 ≥150% → 触上限 112,838.548（+24,785.233 / +28.24%）；不填 → 一位不动。"
        + "（处决倍率 =(1+boost/100)，boost = 本条 + C2 的 +20 + `ECHO_CONFIG.harmBoost` 的 10）实测见 C403",
    },
    // ---------------------------------------------------------------- ④ 偏谐值 · 每段累积量
    {
      id: "harm_gain",
      chr: "",
      name: "偏谐值 · 每段累积量",
      lack: "官方数据里**没有「削韧值 / 偏谐值」字段**（appfeng 的 skill/avatar JSON 都没有）→ 每段累积多少是反推值。",
      now: "按 `DATA_HARM_GAUGE.gain` 累积：v422 起 = **1.4**（= 旧值 3.2 ÷ 平均段数 ≈2.3，由赞菲光实测轴反推）。"
        + "叠加【谐振场】（莫宁）时 ×1.5。",
      off: "关掉 = 每段累积量归 0（偏谐值槽永远不满 → 【谐度破坏】永远打不出来）。",
      effect: "偏谐值槽的填充速度 → 处决（谐度破坏）能否发生、什么时候发生",
      def: true,
      wired: true,
      hint: "每段累积量官方未给（现按反推 1.4），取消勾选 = 不累积",
      skills: ["谐1"],
      inputs: [],
      delta: "开→关：偏谐值槽一层都不涨 → 处决 0 次（赞菲光轴 10.09s 那一次处决消失，实测见 99 号 §2）",
    },
    // ---------------------------------------------------------------- ⑤ 谐度破坏 · 基础值档位
    //   ★ v430 未建模批 2：**本条已移出近似清单**（103 号 §9 批 2 · B8）—— 原文分档
    //     「1C=716 / 3C=2149 / 4C=10027」是明确数值，缺的只是一个输入口 → 现由轴级输入
    //     `DATA_AXIS_FIELDS._axis.harmCost` 指定（默认 4 = 旧口径），档位表 `DATA_HARM_GAUGE.costBase`。
    //     做成近似开关会与「你填的档位」打架，故整条删除；说明见 98 号 §15。
    // ---------------------------------------------------------------- ⑥ 莫宁 · 每次回能
    {
      id: "moning_energy",
      chr: "莫宁",
      name: "静质量能 / 相对动能 · 每次获取量",
      lack: "原文只写「命中获得【静质量能】 / 【相对动能】」，**没写每次（每段）给多少点**；"
        + "数据侧是占位常量 `jingGain` / `xiangGain` = 10。",
      now: "每段 +10 点（占位值，非官方数值）；100 点满才能放位势转换 / 反演。",
      off: "关掉 = 每段 +0（能量永远不满 → 位势转换、反演都会被挡下）。",
      effect: "【质能等价】三段链：静质量能 → 位势转换（广域观测 + 谐振场）→ 相对动能 → 反演",
      def: true,
      wired: true,
      hint: "每次获得多少原文没写（现按占位 10），取消勾选 = 不涨",
      skills: ["z11", "z21"],
      inputs: [],
      delta: "开→关：莫宁轴里 z11/z21 全部被挡（伤害归 0），实测见 99 号 §2",
    },
    // ---------------------------------------------------------------- ⑦ 露西 · 骇破响应基础值
    {
      id: "luc_harm",
      chr: "露西",
      name: "骇破响应 · 基础值",
      lack: "官方表未公开露西【骇破响应】的基础值 → 数据里写 12.0 是占位（见 `术语约定.md` §6.21 的 A8 清单）。",
      now: "按 12.0 占位（其余 4 人的骇破响应基础值有官方来源）。",
      off: "关掉 = 按 0 算（骇破响应伤害归 0）。",
      effect: "骇破响应伤害（与谐度破坏同一套固定值口径）",
      def: true,
      wired: false,
      hint: "基础值官方表未公开，现按占位 12.0",
      skills: ["谐1"],
      inputs: [],
      delta: "0（登记项：占位值本身是数字，只是缺出处；改它要等官方表）",
    },
    // ---------------------------------------------------------------- ⑧ 武器 · 谐振层数
    //   ★ v430 未建模批 2：**本条已移出近似清单**（103 号 §9 批 2 · B9）—— 「每层 X%」的效果原来
    //     没有「现在几层」输入、一律按各自最大层；现在由轴级输入 `DATA_AXIS_FIELDS._axis.weaponLy` 指定
    //     （默认 -1 = 各效果按自己的上限 = 旧口径，0 = 完全不给，n = 按 min(上限, n) 层）。
    //     同理不做近似开关（层数本身就是那个开关），说明见 98 号 §15。
    // ---------------------------------------------------------------- ⑨ 常驻窗口
    {
      id: "dur999",
      chr: "",
      name: "长窗口条目当常驻（dur ≥ 999）",
      lack: "一批增益条目的持续时间写成 999（= 当整场常驻），其中 35 条其实原文有明确窗口，只是触发点没接。",
      now: "`dur ≥ 999` 的条目按「整场常驻、忽略触发条件」计算（覆盖率面板里能看到这批条目）。",
      off: "关掉 = 这批条目只在触发那一击生效（近似「瞬时」）。",
      effect: "增伤 / 加深 / 属性增伤等窗口型增益的覆盖率 → 直接改伤害",
      def: true,
      wired: false,
      hint: "当整场常驻（不改原文窗口）",
      skills: ["*"],
      inputs: [],
      delta: "0（登记项：改它要逐条核原文窗口，属 25 号 §3.1 的第三类近似源）",
    },
    // ---------------------------------------------------------------- ⑩ 效应基础层数
    {
      id: "eff_base_layer",
      chr: "",
      name: "光噪 / 霜冻 基础层数 10",
      lack: "官方没有明文给【光噪效应】的基础层数上限（10 是项目沿用值）；【霜冻效应】只写「按目标当前上限层数结算」，"
        + "**没给基础层数** → 与霜渐同源取 10。",
      now: "光噪上限 = 10（+ 各来源加层）；霜冻基础层数 = 10。",
      off: "关掉 = 基础层数按 1 算（效应伤害大幅下降）。",
      effect: "异常效应伤害 `3674 × f(层数)` 的层数上限 / 结算层数",
      def: true,
      wired: false,
      hint: "官方无明文，取 10",
      skills: ["*"],
      inputs: [],
      delta: "0（登记项：改它要动 `data\\枚举-效应.js` 的 maxStacks，属待拍板）",
    },

    // ============================================================
    //  ★ v425 · 全角色回扫补登（用户 2026-11-19 第 3 次明确口径：
    //    「像虚质粒子这种原文没给数值 / 没人能统计出规律的机制，就做成开关（默认开＝认为它成立）」）
    // ------------------------------------------------------------
    //  这一批是**回扫 60 个角色**（appfeng 缓存原文 × `data\` 实现 × 本文档已有注释）之后补的遗漏项。
    //  判定边界（写进 98 号 §0 与 102 号 §2）：
    //    · 登记 = ① 原文只写「获得/积攒/可以回复」而**没给量**；② 原文的触发条件实现里**表达不了**
    //      （登场位 / 目标等级 / 护盾刷新 / 切换模态）；③ 实现里已经在用「满层 / 常驻 / 写死秒数」
    //      这类占位手法；④ 引擎**没有对应原语**（逐秒时钟 / 层数衰减 / 逐秒跳点）。
    //    · 不登记 = 原文给了数值、只是还没接（那属「未建模 / 待拍板」，不是「近似」）；
    //      纯功能性（免疫打断 / 牵引）不影响伤害的，只在 102 号 §5 表里列名。
    //  ★ 锚（`skills`）约定：角色专属项写该角色**真正读这个机制的那几行**；全局项的锚写 `"*"`
    //    （= 任意轴行都出提示，但 7 条全局项会合并成轴行里的一行，见 HTML `Approx.rowHtml`）。
    // ============================================================

    // ---------------------------------------------------------------- ⑪ 全局 · 叠层类条目按满层
    //   ★ v433 未建模批 4：**本条已移出近似清单**（批 3 的 `stack` 原语到位后，#11 列名的 7 处全部改成真层数）——
    //     釉瑚 C6 / 布兰特 C1 / 忌炎 C6+C5 / 散华 C6 / 丽贝卡固有 / 折枝 C3+挥毫 / 相里要睿知 / 坎特蕾拉毒 /
    //     今汐惊蛰·谪仙 / 奥古斯塔以众愿为冕 / 洛可可 C2 / 丹瑾 C1 / 秧秧·玄翎羽誓 / 卡提希娅决意 / 安可 C6
    //     共 **19 条**在 v432 落成 `DATA_STATES[x].stack`（层数资源 + 三型衰减 + 每层值 × 当前层数），
    //     静态满层条目已删除（BUFFS 492 → 469）。⇒ 这一条不再是「近似」，整条删除；人读版见 98 号 §18。
    //   ★ 层数族里**还没做**的几条（洛瑟菈 C4/C6、露帕 2 链、清宵心识锁定、炽霞加麻加辣、绯雪雪锈条件门、
    //     套装此间永驻之光）不是「近似」而是「未建模 / 卡在别的判据」，归 103 号 §6.2，不在这里登记。
    // ---------------------------------------------------------------- ⑫ 全局 · 资源积攒量只能手填
    {
      id: "res_gain_manual",
      chr: "",
      name: "资源积攒量原文未给（只靠「前置」手填）",
      lack: "一批角色资源原文只写「积攒 / 可以回复」，**没给每次多少点**，也没有能反推的官方字段 → "
        + "实现里只能给轴行「前置 / 满足」用手填兜底。涉及：**白芷** 念意（施放共鸣技能按点数转化）｜"
        + "**丹瑾** 彤华（C4 要 ≥60）｜**卜灵** 【少阴】/【少阳】（r1 → e11 的前置）｜**秧秧·玄翎** 玄翎之影｜"
        + "**锁暝** 妄执的消耗侧（获得侧原文给了 200/次）｜**达妮娅** 共形能量的常态攻击获取侧（见 ② 那条）。",
      now: "每一处都靠轴行「前置 / 满足」手填（不填 = 0 = 不成立）；**默认开 = 认为「手填写了就算成立」**。",
      off: "关掉 = 这些手填值一概不当作「资源已满足」，相关条款全部按「资源不足」处理。",
      effect: "各角色资源门槛型条款（丹瑾 C4 的暴击门、白芷的念意转化、卜灵的飞雷诀前置…）",
      def: true,
      wired: false,
      hint: "每次积攒多少原文没给（只靠「前置」手填）",
      skills: ["*"],
      inputs: [],
      delta: "0（登记项：这些资源**本来就没有自动获取路径**，开关只能表达「认可手填」，"
        + "要真正接线必须先有「每次积攒多少点」的实机数据）",
    },

    // ---------------------------------------------------------------- ⑬ 清宵 · 心剑意
    {
      id: "qing_xinjian",
      chr: "清宵",
      name: "心剑意 · 每次积攒量",
      lack: "原文（`1413.json` 共鸣回路）：「处于【昙体仙身】状态，**攻击积攒**【心剑意】，充满时可施放强化重击·天钧荡煞」"
        + "—— 只写「攻击积攒」，**没写每次多少点**、也没给上限点数（实现里按 100 当满）。",
      now: "心剑意**没有自动积攒路径**：只能靠轴行「前置」填点数 / 勾「满足」= 顶满 100（`z11` 那条 manual 规则）。",
      off: "关掉 = 手填值不当作「心剑意已足」，z11 当作「没充满」处理（更保守）。",
      effect: "只影响 `z11`【天钧荡煞】能不能按「心剑意充满」施放；进伤害的是 z11 自身倍率与 C1/C6 的加深条件",
      def: true,
      wired: false,
      hint: "每次积攒多少原文没写（现靠「前置」手填）",
      skills: ["z11"],
      inputs: [],
      delta: "0（登记项：没有自动积攒路径 → 开关目前只表达「认可手填」；接线点 = 加一条 `gain:{xinjian:…}` 规则）",
    },
    // ---------------------------------------------------------------- ⑭ 爱弥斯 · 共鸣率
    {
      id: "aim_reso",
      chr: "爱弥斯",
      name: "共鸣率 · 获取侧",
      lack: "原文给了上限 100 与「终结时清零」，但**整个技能库里没有一条给【共鸣率】的来源**（同步率有「二段蓄力 +100」）。",
      now: "只能轴行「前置」手填（`r31` 行）；`r31` 施放后清零。",
      off: "关掉 = 手填值不当作「共鸣率已满」。",
      effect: "共鸣率本身不进乘区（旧实现同）：只做 r31 的门槛 / 展示",
      def: true,
      wired: false,
      hint: "获取侧原文未给（只能「前置」手填）",
      skills: ["r31"],
      inputs: [],
      delta: "0（登记项：共鸣率没有乘区读点 → 接不接都不改伤害；缺的是原文的获取规则）",
    },
    // ---------------------------------------------------------------- ⑮ 陆·赫斯 · 日髓能流
    {
      id: "lu_risui",
      chr: "陆·赫斯",
      name: "日髓能流 · 每次回复量",
      lack: "原文（`1510.json` 共鸣回路）：「**常态攻击、共鸣技能命中时或施放变奏技能时，可以回复**【日髓能流】」"
        + "—— 三处都只写「可以回复」，**没给每次多少点**（skillInfo 只给了变奏那一档 = 100）。",
      now: "只建模「变奏 +100」这一条来源；常态攻击 / 共鸣技能命中的回复侧 **= 0**；`e11/e21/e31` 的「前置」手填 300 兜底。",
      off: "关掉 = 连「变奏 +100」也不算（日髓更难满 → 【黄金的裁量】进不去）。",
      effect: "日髓能流 → 【黄金的裁量】（e31 满 300 才进）→ 斩杀日冕 / 日髓阵列 **+110% 倍率**（6 链再 +136%）",
      def: true,
      wired: false,
      hint: "每次回复多少原文没写（只算变奏 +100）",
      skills: ["e11", "e21", "e31", "变1"],
      inputs: [],
      delta: "0（登记项：接线 = 给两条「回复」规则加 `gain:{energy:…}` + `approx()` 门；缺的是官方每次回复量）",
    },
    // ---------------------------------------------------------------- ⑯ 炽霞 · 热压弹
    {
      id: "chx_heat",
      chr: "炽霞",
      name: "【热压弹】积攒量",
      lack: "原文（`1202.json`）：「【热压弹】容量上限 60 发（固有【灼热弹匣】+10）；**常态攻击砰砰命中目标时，可积攒**；"
        + "**施放变奏技能堂堂登场时，可积攒**」—— 两处都没写每次多少发。",
      now: "**完全未建模**（C2/C4 只有 `utility` 记录 + 手动门，没有弹量状态）。",
      off: "关掉 = C2/C4 的 `utility` 记录也不算（它们本就不进伤害）。",
      effect: "不进伤害（回能 / 功能性）；对 KPI **0 影响**",
      def: true,
      wired: false,
      hint: "每次积攒多少原文没写（当前不建模弹量）",
      skills: ["e11", "e21"],
      inputs: [],
      delta: "0（登记项：C2/C4 是 `utility`，不进伤害 → 接线与否都 0 影响）",
    },
    // ---------------------------------------------------------------- ⑰ 菲比 · 祈愿（★ 已接线）
    {
      id: "fei_qiyuan",
      chr: "菲比",
      name: "祈愿 · 「每秒 +5」没有逐秒时钟",
      lack: "原文：「【祈愿】上限 120 点。**随时间持续获得，每秒获得 5 点**。」"
        + "—— 引擎**没有逐秒时钟**（`tick` 只能靠别的事件补齐欠账），「每秒 5 点」没法逐秒累加 → "
        + "旧口径换成「按技能命中给点」（a01~a03 / s1 / s2 各 +10、e01 +20）。",
      now: "开 = 按命中给点（+10 / +20），上限沿用旧口径 100（原文 120 属待拍板 Q6-1，不在本条范围）。",
      off: "关掉 = 一次都不给 → 祈愿攒不起来 → `z11` 进不了【赦罪】、`e11` 进不了【告解】。",
      effect: "祈愿满 = 进入赦罪/告解的门槛 → 倍率区（`zone:\"mult\"`）+ 光噪附加 + 星辉福音消耗",
      def: true,
      wired: false,
      hint: "原文「每秒 +5」没有逐秒时钟，当前按技能命中给点",
      skills: ["a01", "a02", "a03", "s1", "s2", "e01"],
      inputs: [],
      delta: "0（登记项·**故意不接线**：祈愿只当「能不能进赦罪/告解」的门槛，而这两个状态**进入后不退出**、"
        + "且 `res.qy.init = 100` → 第一刀必然能进。要让它有数字意义，得先把 init 改成 0（会动 2,392,877 那条基线），"
        + "属待拍板 Q6-1，本批不碰）",
    },
    // ---------------------------------------------------------------- ⑱ 秋水 · 雾气时长
    {
      id: "qiu_mist",
      chr: "秋水",
      name: "【雾气】时长（e01 / e11）",
      lack: "原文只给了两处时长：普攻第 4 段扩散的【雾气】「持续 1.5 秒」、雾化幻影「持续时间 8 秒」；"
        + "**共鸣技能 e01 / e11 生成的雾气本身持续多久没写**。",
      now: "规则里**写死 8 秒**（= 雾化幻影持续时间，可调常量，`set:{mist:\"t + 8\"}`）。",
      off: "关掉 = 雾气窗口按 0 秒处理（C3 的「穿雾后下一次普攻 / 空中攻击额外 2 颗子弹」只能在同一行触发）。",
      effect: "3 链【雾气】追加子弹的窗口 → 影响额外命中段数",
      def: true,
      wired: false,
      hint: "雾气时长原文未给（现写死 8 秒）",
      skills: ["e01", "e11"],
      inputs: [],
      delta: "0（登记项：接线点 = `DATA_STATES.秋水` 的 `set:{mist:\"t + 8\"}`，关掉改成 `t + 0`；本批不动）",
    },
    // ---------------------------------------------------------------- ⑲ 嘉贝莉娜 · 罪火 / 净炼火
    {
      id: "jia_ember",
      chr: "嘉贝莉娜",
      name: "罪火积攒量 / 净炼火消耗量",
      lack: "原文（`1208.json`）：「【阈限状态】下，嘉贝莉娜**攻击命中目标后，可以积攒**【罪火】，当【罪火】达到 100 点时…进入恶魔位格」"
        + "＋「消耗完【净炼火】时…退出【恶魔位格】」—— **两个「每次多少点」都没给**。",
      now: "罪火积攒侧 **未建模**（进恶魔位格直接靠「施放 e11」这一行，净炼火给 100）；"
        + "净炼火的逐次消耗也未建模 → **退出只按 50 秒上限**这条规则。",
      off: "关掉 = 不认为「罪火满就能进恶魔位格」，即恶魔位格只在轴里显式排 e11 时成立（等价于纯手动）。",
      effect: "恶魔位格窗口长短 → 「每点余火 +1.5% 受伤」（`vuln`）+ C1 爆伤（2%/点）+ C6 热熔加深（0.875%/点）",
      def: true,
      wired: false,
      hint: "罪火/净炼火每次多少原文未给（进/退位格只靠 e11 与 50 秒）",
      skills: ["e11"],
      inputs: [],
      delta: "0（登记项：缺「每次积攒 / 消耗多少点」→ 无法把 50 秒上限换成真实消耗账本）",
    },
    // ---------------------------------------------------------------- ⑳ 尤诺 · 满月领域（★ 已接线）
    {
      id: "younuo_domain",
      chr: "尤诺",
      name: "满月领域 · 「获得护盾时 +1 层」没有护盾刷新输入",
      lack: "原文：「处于领域中的登场角色**获得护盾时**，可获得一层【苍白死光的祝颂】，该效果**每 0.5 秒可触发一次**」"
        + "—— 模拟器只记「有没有护盾 + 时长」，**没有「护盾被刷新了几次」的输入**，触发次数无法统计。",
      now: "开 = 近似成「**满月领域内每 0.5 秒 +1 层**」（上限 10；等同旧内联 `floor((t-lastTick)/0.5)`）。",
      off: "关掉 = 只保留固有【新衍】给的 5 层（变奏 / 共鸣解放），领域内不再按时间涨层。",
      effect: "苍白死光层数 → 全队全伤加深 **4%/层**（`zone:\"deep\"`）+ 2 链满 10 层额外 **+40%**",
      def: true,
      wired: true,
      hint: "原文是「获得护盾时」，当前按领域内每 0.5 秒 +1 层",
      skills: ["e4", "r01"],
      inputs: [],
      delta: "开→关：领域内不再涨层（只剩 5 层）→ 尤诺轴量化见 98 号 §3.2 与 C401",
    },
    // ---------------------------------------------------------------- ㉑ 绯雪 · 登场位
    {
      id: "feixue_onfield",
      chr: "绯雪",
      name: "「自身为队伍中登场角色时」按在队近似",
      lack: "原文两处「**自身为队伍中登场角色时**」（`1509?` 存于 `1108.json` 一代口径见 74 号 §1）＋"
        + "3 链「角色**编入队伍**后 2 秒获得 1 层【雪锈】」—— 引擎**没有登场位追踪**，也没有「编队」事件。",
      now: "开 = 按「绯雪在队」成立；3 链那 1 层雪锈按**进场初值**给（`res.雪锈.init`）。",
      off: "关掉 = 这两条都不成立（相关加成不吃）。",
      effect: "霜渐 / 霜冻相关加成（见 98 号 §6 的逐条清单）",
      def: true,
      wired: false,
      hint: "原文「登场角色时」按在队近似",
      skills: ["r01", "r11"],
      inputs: [],
      delta: "0（登记项：接线点分散在 4 条规则 + 1 个 init，需先做「登场位」原语）",
    },
    // ---------------------------------------------------------------- ㉒ 穗穗 · 山河水境
    {
      id: "suisui_field",
      chr: "穗穗",
      name: "【山河水境】30 秒窗口按在队近似",
      lack: "原文：「施放时，在场上展开【山河水境】，**持续 30 秒**」—— 但她的技能库里**没有【康衢之谣】的伤害条目**"
        + "（拿不到可用 code，写死 `skill:\"r1\"` 会成死引用），引擎也没有场地窗口可用。",
      now: "开 = 按「**穗穗在队**即视为山河水境存在」（规则只在她在队时求值）。",
      off: "关掉 = 视作山河水境不存在（队伍加成不吃）。",
      effect: "山河水境内的队伍加成（对应异常效应上限 +3 等）",
      def: true,
      wired: false,
      hint: "30 秒窗口按「在队」近似",
      skills: ["延1"],
      inputs: [],
      delta: "0（登记项：要接真实窗口得先补【康衢之谣】的技能 code，或改用 `DATA_FIELDS` 场地原语）",
    },
    // ---------------------------------------------------------------- ㉓ 洛瑟菈 · 胶卷 / 变焦
    //   ★ v433 未建模批 4：**本条已移出近似清单**（批 3 的 `stack` 原语到位）—— 「层数到点清空」现在能表达了：
    //     `DATA_STATES.洛瑟菈.stack` 声明 胶卷/变焦 各 30 秒窗口（`decay:"refresh"`，拿层刷新整窗、到点清零），
    //     变焦的「每层 +10% 声骸暴伤」也从「每击重写 dur:999」改成 `stack.jiao.buff`（值 = 每层值 × 当前层数）。
    //     ⇒ 整条删除；人读说明见 98 号 §18。仍未建的是「切换模态时上述效果提前结束」（切模态不是事件）。
    // ---------------------------------------------------------------- ㉔ 弗洛洛 · 余响
    {
      id: "fuluoluo_reso",
      chr: "弗洛洛",
      name: "余响 · 「不为登场角色时」条件表达不了",
      lack: "原文：「弗洛洛**不为队伍中登场角色**，施放强化攻击·弦乐/管乐/彩乐·赫卡忒时，可获得 1 层【余响】」"
        + "—— 单角色轴里她要么在场要么不在，「不为登场角色」这个条件**表达不了**。",
      now: "开 = 按「**施放即获得**」近似（无条件 +1 层，上限 24、满层转溢出层）。",
      off: "关掉 = 这三次强化攻击不给余响（余响只剩进场初值 10 层 + 别的来源）。",
      effect: "余响层数 → 谱曲终末每层 **+82.55% 倍率**（2 链 ×1.75）、固有【八重奏】每层 **+2.5% 爆伤**",
      def: true,
      wired: false,
      hint: "原文「不为登场角色时」表达不了，现按「施放即获得」",
      skills: ["a33", "a34", "a35"],
      inputs: [],
      delta: "0（登记项：接线 = 给那两条 `gain:{ys:1}` / `gain:{over:1}` 加 `approx()` 门）",
    },
    // ---------------------------------------------------------------- ㉕ 千咲 · 虚无绞痕
    {
      id: "qianxiao_void",
      chr: "千咲",
      name: "虚无绞痕 · 第四种附加方式（锁定目标）表达不了",
      lack: "原文给 4 种附加方式：「共鸣技能命中 / 齿轨轮回命中 / 闪避反击·收弦命中 / **锁定目标**」"
        + "—— 「锁定目标」不是伤害事件，模拟器没有锁定动作。",
      now: "开 = 按「**千咲任意命中**」刷新（= 锁定那条的自然近似，口径偏宽）。",
      off: "关掉 = 不再按任意命中刷新（只有轴里显式打那 3 类技能才刷新）。",
      effect: "虚无绞痕窗口 → 队伍每次直接伤害附加 1 层【虚湮效应】（每 2 / 4 链 1 秒）→ 效应伤害 + 无视防御（每层 2%）",
      def: true,
      wired: false,
      hint: "原文 4 种附加方式，现按「任意命中」近似",
      skills: ["e01", "z11"],
      inputs: [],
      delta: "0（登记项：接线 = 把 `if:\"!auto\"` 换成按技能白名单判；会改数字，需单独拍板）",
    },
    // ---------------------------------------------------------------- ㉖ 露帕 · 目标等级
    //   ★ v430 未建模批 2：**本条已移出近似清单**（103 号 §9 批 2 · B7）—— 原文判据「攻击怒涛级或海啸级目标时」
    //     现在由轴级输入 `DATA_AXIS_FIELDS._axis.targetTier` 判（默认「是」= 旧口径一位不动），
    //     `DATA_STATES.露帕` 的 `lp_hunt_elem` 表达式已改为读它。说明见 98 号 §15。
    // ---------------------------------------------------------------- ㉗ 卡提希娅 · C2 的上限 +3
    {
      id: "kqt_c2_field",
      chr: "卡提希娅",
      name: "C2 · 【风蚀效应】上限 +3 的窗口按常驻",
      lack: "原文 C2：「施放共鸣解放·**听骑士从心祈愿**后，使自身一定范围内的目标【风蚀效应】层数上限提升 3 层…」"
        + "—— 触发技能【听骑士从心祈愿】在她的技能库里**没有伤害条目**（拿不到 code），窗口无法按事件开。",
      now: "开 = 按「**2 链常驻 +3**」（`effcap_ktxy`，`dur:999`）。",
      off: "关掉 = 不给这 +3（风蚀层数上限回落 → 效应伤害下降）。",
      effect: "风蚀层数上限 → 异常效应伤害 `3674 × f(层数)`",
      def: true,
      wired: false,
      hint: "触发技能无伤害条目，+3 按常驻",
      skills: ["r1"],
      inputs: [],
      delta: "0（登记项：接线 = 把 `effcap_ktxy` 从 `dur:999` 改成真窗口，需先给【听骑士从心祈愿】一个可用 code）",
    },
    // ---------------------------------------------------------------- ㉘ 珂莱塔 · 灵萃体系
    {
      id: "keleta_lingcui",
      chr: "珂莱塔",
      name: "【灵萃】体系未建模 → 固有【揭幕者】按爆发期常驻",
      lack: "原文：灵萃上限 120、获取规则 5 条（变奏 / 共鸣技能 / 重击得【可塑晶质】；变奏 / 闪避反击 / 消耗可塑晶质得【灵萃】）"
        + "—— **每条都没给每次多少点**，且资源与「重击替换 / 镀色晶 22 秒激活」绑在一起，无法统计。",
      now: "开 = 固有【揭幕者】（三条共鸣解放 **+80% 倍率**）按「**爆发期常驻**」记；固有【解离】（忽视 18% 防御）也按常驻。",
      off: "关掉 = 这两条都不给（-80% 倍率 / -18% 无视防御）。",
      effect: "倍率区（`zone:\"mult\"`，e21/e31/e22）+ 防御区（`zone:\"def\"`）",
      def: true,
      wired: false,
      hint: "灵萃体系未建模，揭幕者按「爆发期常驻」",
      skills: ["e21", "e31", "e22"],
      inputs: [],
      delta: "0（登记项：接线 = 给 `kl_pass_mult` / `kl_jl_def` 加 `approx()` 门；缺的是灵萃每次获取量）",
    },
    // ---------------------------------------------------------------- ㉙ 秧秧·玄翎 · C6 止如槁木的登场位（v428 批 1a）
    {
      id: "yyxl_onfield",
      chr: "秧秧·玄翎",
      name: "C6·止如槁木「为队伍中登场角色时」按在队近似",
      lack: "原文（`1610.json` mingzuo C6）：「【止如槁木】持续期间，**若秧秧·玄翎为队伍中登场角色**，则附近队伍中的角色" +
        "为目标附加（六种效应）后，秧秧·玄翎召唤【玄翎之影·止如槁木】…」—— 引擎**没有登场位追踪**，" +
        "「她现在在不在场上」无法从轴里读出来。",
      now: "开 = 按「**秧秧·玄翎在队**」成立（不管当刻是谁在打，队友附加效应都会触发召唤）。",
      off: "关掉 = C6 的召唤整条不成立（止如槁木的 30 秒窗口仍会给，但不追加任何玄翎之影）。",
      effect: "追加命中：每段 = 秧秧·玄翎攻击 337.98% 的湮灭伤害（重击、必定暴击），1 秒 1 次、最多 5 次",
      def: true,
      wired: true,
      hint: "原文「为队伍中登场角色时」按在队近似",
      skills: ["e01", "e11"],
      inputs: [],
      delta: "开→关：C6 的 5 段玄翎之影全部消失（单段约 8,000 量级，见 104 号 §4 / C409）",
    },
    // ---------------------------------------------------------------- ㉚ 长离 · 潜谋的生效时点（v429 批 1b）
    {
      id: "changli_qianmou",
      chr: "长离",
      name: "固有【潜谋】的生效时点（逐击动态 / 只在征·冲当击）",
      lack: "原文（`1205.json` skill[6]）：「施放心眼·征或普攻·心眼·冲**时**，每拥有1层【离火】，长离的热熔伤害加成提升5%。」"
        + "—— **生效多久没给**（既没写持续秒数、也没写「直到离火变化」）。数值本身是给了的（5%/层、上限 4 层 = 20%）。",
      now: "开 = 按**当前【离火】层数逐击动态读取**（离火一涨就跟着涨、焚身以火消耗后归 0）——"
        + "与弗洛洛【恶魔位格】「每点余火 +1.5%」同族写法（资源绑定的派生值，本身没有独立窗口）。",
      off: "关掉 = 更保守的读法：只在「施放心眼·征(a11) / 心眼·冲(a21)」的那一击按当时层数生效，其余命中不给。",
      effect: "长离自己的属性增伤区（`add:{elem}` = 热熔伤害加成，0~20%）",
      def: true,
      wired: true,
      hint: "原文没写这个 5%/层 的生效时长，当前按「跟着离火层数走」",
      skills: ["a11", "a21", "z21"],
      inputs: [],
      delta: "开→关：`rotation/长离@c0` 里 4 行命中少掉潜谋（征/冲以外的那几行），见 105 号 §4 逐行归因",
    },
    // ---------------------------------------------------------------- ㉛ 相里要 · 演算效能的每次获取量（v429 批 1b）
    {
      id: "xly_yansuan",
      chr: "相里要",
      name: "演算效能 · 每次获取量",
      lack: "原文（`1305.json` skill[2]「演算效能获取规则」）：「上限100点。常态攻击问难命中目标时，回复【演算效能】。"
        + "共鸣技能基本推衍命中目标时，回复【演算效能】。」—— **两处都只写「回复」、没给每次多少点**。"
        + "（有数值的那几条原文都给了：超算效能 1/2/2/2/3/2 点、上限 5；幻方 3 个；洞见 24 秒。）",
      now: "开关本身只决定「**认不认手填值**」：填了「每次获取」就按该值累积（上限 100），不填 = 0（不建模获取侧）。"
        + "轴行「前置 / 满足」仍是最高的手填入口（旧口径一字未改）。",
      off: "关掉 = 手填的「每次获取」也不算（演算效能只靠「前置 / 满足」）。",
      effect: "演算效能 → 应刃（e11）的施放门；★ 引擎**不拦施放**（同达妮娅共形能量）→ 对 KPI 0 影响",
      def: true,
      wired: true,
      hint: "每次回复多少原文没写（填了才累积；不拦施放）",
      skills: ["a1", "a2", "a3", "a4", "a5", "e01", "e11"],
      inputs: [
        { key: "gain", label: "每次获取", unit: "点", min: 0, max: 100, defNull: true,
          note: "常态攻击问难 / 基本推衍每段回复多少点（原文未给；不填 = 不建模获取侧）" },
      ],
      delta: "0（登记项性质：演算效能只当应刃的施放门，而引擎不拦施放 → 填与不填都不改 KPI；"
        + "填「20」时 5 段普攻即可攒满 100，仅是诊断可见）",
    },
    // ---------------------------------------------------------------- ㉜ 丹瑾 · 【朱蚀之刻】的持续时长（v432 批 3）
    {
      id: "dj_zhushi",
      chr: "丹瑾",
      name: "【朱蚀之刻】目标标记（C1 的获取条件）",
      lack: "C1 原文（`1602.json` mingzuo C1）：「丹瑾攻击**携带共鸣技能【朱蚀之刻】的目标**时，自身的攻击提升5%，"
        + "持续6秒，可叠加6层，每次受到伤害时减少1层。」—— 全库**没有**【朱蚀之刻】这个目标状态的持续时长"
        + "（她的 e11/e12 是「朱蚀一段/二段」，但原文没写标记存续多久）。",
      now: "默认**视为目标始终携带**【朱蚀之刻】：丹瑾每次命中 +1 层（≤6 层、6 秒刷新），即攻击 +5%/层。"
        + "关掉 = 只有 `target['朱蚀之刻'] > 0` 时才叠层（当前全库没有人写这个目标状态 → 关掉后一层都拿不到）。",
      off: "关掉 = C1 的 6 层攻击加成完全不给（退回旧静态条目的反面：旧条目是「无条件 +30% 满层」，更偏大）。",
      effect: "丹瑾自身的攻击区（0~30%）",
      def: true,
      wired: true,
      hint: "目标标记的持续时长原文没给（默认视为一直携带）",
      skills: ["e11", "e12"],
      inputs: [],
      delta: "开→关：丹瑾 rotation 轴掉掉攻击区（`ch__1_atk_79` 值 0 → 6 层 → 0），实测见 109 号 §2 的量化表",
    },
    // ---------------------------------------------------------------- ㉝ 卡提希娅 · 【决意】的每次获取量（v432 批 3）
    {
      id: "kqt_jueding",
      chr: "卡提希娅",
      name: "【决意】· 每次获取量",
      lack: "原文（`1409.json` skill[2] 共鸣回路·暴风雨）：「普攻·芙露德莉斯…**命中目标时获得【决意】**」"
        + "／「空中攻击·芙露德莉斯…命中目标时获得【决意】」／「芙露德莉斯·此剑，为自由的未来…并获得【决意】」"
        + "—— **三处都只写「获得」，没给每次多少点**（有数值的只有「达到 30/60/90/120 时爆伤 +25%」与「满 120 才能放 r1」）。",
      now: "按既定口径做成**轴行手填**（`DATA_AXIS_FIELDS` 的「决意」框，`initFromAxis` 走 `res.决意`）："
        + "命中时把填的量一次性折成层数（30 点 1 层、≤4 层），然后清零。缺省 **120** = 旧口径（满 4 层）。",
      off: "关掉 = 手填值不算（C1 的爆伤层数一直是 0）。",
      effect: "卡提希娅 1 链的爆伤区（0~100%）",
      def: true,
      wired: true,
      hint: "每次获得多少点原文没写（用轴行「决意」栏手填；缺省 120 = 满层）",
      skills: ["a11", "a12", "a13", "a14", "a15", "空21", "空22", "变11"],
      inputs: [
        { key: "决意", label: "决意", unit: "点", min: 0, max: 120, defNull: false,
          note: "本行起始决意（30 点折 1 层；缺省 120 = 满 4 层）" },
      ],
      delta: "手填 120 = 4 层（与旧口径一致）；手填 30/60/90 → 1/2/3 层，爆伤 +25%/+50%/+75%",
    },
  ],
};

