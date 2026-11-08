// data\机制-状态.js —— 声明式角色状态机（B0 · v358 · **尚未接线**）
//
// 目的：把「资源/层数/形态/窗口」从引擎代码搬到数据里，引擎只做解释。
//   现状：鸣潮伤害模拟器.html 的 runSimulation 里有 13 个状态对象、约 280 行角色专属代码；
//        本文件是它们的声明化目标形态（重构设计\05 §C「加机制不改调度器」）。
//
// ⚠️ 当前状态：**引擎还没读这个文件**（HTML 里没有 <script src>，data\_manifest.js 里登记为 draft）。
//   所以本文件里写什么都不影响计算结果；接线（解释器 + FEATURES.legacyRoleBranches 等价证明）放在 B0 下半。
//
// 原语（9 个，比 25 号计划的 8 个多一个 add：用于「目标状态 → 加深」这类无资源消耗的修正）：
//   res                      资源声明 {label,max,init,chainMin,note}
//   rules[].gain/take        事件改变资源（take:"all" 表示清空）
//   rules[].gate             门槛（资源不足则本条不触发）
//   rules[].set              赋值（可引用 target/chain）
//   rules[].use              把资源换成乘区（"multBoost:0.03" = 每点 0.03）
//   rules[].add              无条件乘区修正（值可写表达式，变量：res/*.存量为 res.<id>、target.<状态>、chain）
//   rules[].append           追加一次 hit（额外段/召唤物）
//   rules[].emit             挂动态 buff（dur/onlySkills/zone/value，等价于现在 nowActive.push 的那些）
//   rules[].log              写进账本 hits[].<key>，供测试与 🔍 诊断面板取证
//   phase                    7 阶段锚点：pre/max/switch/trigger/effects/dot/harm/before/after/post
//                            （= runSimulation 现有阶段顺序，见机制交流/19-代码模块说明.md）
//
// 书写纪律：
//   1. 每条 rule 必须带 `why`，且能指出原文出处（appfeng `_scripts\_appfeng-cache\<id>.json` 的 mingzuo/skillInfo）；
//   2. 与 `增益-BUFFS.js` 的关系：**带触发条件+时长的静态效果写 BUFFS**；**依赖存量/形态的写这里**；
//      两边都写 = 双算（v356 踩过：隐世回光静态 + 动态各算一次）；
//   3. 数值一律按原文，不按"看起来合理"；原文没给的点数就不写，走轴行「前置/满足」手动入口。
window.DATA_STATES = {
  _meta: {
    schemaVer: 1,
    build: "v358",
    status: "draft（未接线）",
    updated: "2026-11-08",
    // 已声明 / 待声明（对应 _scripts/audit-coverage.mjs 的 STATES 表）
    declared: ["清宵"],
    pending: ["赞妮", "达妮娅", "爱弥斯", "莫宁", "锁暝", "心", "菲比", "千咲", "陆·赫斯", "丹瑾"],
    source: "_scripts/_appfeng-cache/{id}.json → mingzuo（C1~C6 原文）+ skillInfo（Lv10 倍率）",
  },

  // ============================================================
  //  清宵（appfeng 1413）—— 按 v357 已实现的行为逐条书写，用于验证 schema 表达力
  //  原文依据：1413.json 的 mingzuo C1/C2/C3/C6 + 技能 desc
  // ============================================================
  "清宵": {
    appfengId: 1413,
    status: "draft-未接线（语义与 v357 引擎一致）",
    res: {
      jue: { label: "清邪剑诀", max: 25, init: 25, chainMin: 1, note: "1 链进战斗 25 层；0 链没有这个资源" },
      wanwu: { label: "万物和鸣", max: 25, init: 0, chainMin: 3, note: "施放弦剑时取心识锁定层数，施放天钧后移除" },
      xinjian: { label: "心剑意", max: 100, init: 0, note: "原文未给每次获得点数 → 走轴行「前置/满足」" },
      qin: { label: "琴心", max: 100, init: 0, note: "e01 行罚 +45（金声玉振下再 +30）" },
      jian: { label: "剑韵", max: 100, init: 0, note: "变1 改韵易调 +30 并获得金声玉振" },
      jinsheng: { label: "金声玉振", flag: true, init: false },
      z01Boost: { label: "弦剑→天钧强化", flag: true, init: false },
      tianUsed: { label: "天钧已解锁", flag: true, init: false },
      tianxin: { label: "天心空明", flag: true, init: true },
    },
    rules: [
      {
        // C1【清邪剑诀】→【巨阙灭迹】自动触发（v357 新建）
        on: "hit", phase: "after",
        when: { skills: ["a01", "a02", "a03", "a04", "空1", "空2", "空3", "空4", "a11", "a12", "a13", "a14"] },
        gate: { res: "jue", min: 1 }, icd: 1, chainMin: 1,
        take: { jue: "all" },
        append: { skill: "a9", times: 1, castType: "普攻" },
        emit: [{ id: "qing_c1_vuln_dyn", zone: "vuln", value: "0.04*removed", dur: 2, onlySkills: ["a9"], why: "C1：每移除 1 层使目标受巨阙灭迹伤害 +4%，持续 2s" }],
        log: "qingJue",
        why: "mingzuo C1 —— 造成的伤害后移除全部层数并追加巨阙灭迹，每秒至多 1 次；每移除 1 层 +4%/2s",
      },
      {
        // 琴心：e01 行罚 +45；金声玉振状态下再 +30，随后清掉金声玉振
        on: "hit", when: { skill: "e01" },
        gain: { qin: "45 + (res.jinsheng ? 30 : 0)" },
        set: { jinsheng: false },
        why: "技能 desc —— 浮声一刹·行罚：获得琴心 45；处于金声玉振状态时额外 30，并结束金声玉振",
      },
      {
        // 剑韵：变1 改韵易调 +30，并获得金声玉振
        on: "hit", when: { skill: "变1" },
        gain: { jian: 30 }, set: { jinsheng: true },
        why: "技能 desc —— 改韵易调：获得剑韵 30 点并获得金声玉振",
      },
      {
        // 弦剑：消耗全部琴心/剑韵
        on: "hit", when: { skill: "z01" }, clear: ["qin", "jian"],
        why: "技能 desc —— 施放重击·弦剑时消耗全部琴心与剑韵",
      },
      {
        // C2【天心空明】强化：z01 施放弦剑后给目标挂心识锁定（默认 3 层，2 链 6 层，上限 15/25）
        on: "hit", when: { skill: "z01" },
        targetEffect: { name: "心识锁定", stacks: "chain>=2?6:3", max: "chain>=2?25:15", dur: 30 },
        set: { wanwu: "=target.心识锁定", jue: "chain>=6?target.心识锁定:res.jue", z01Boost: true },
        why: "C2 —— 天心空明强化后弦剑附加 3 层（2 链 6 层、上限 25）；C3/C6 在施放弦剑期间按锁定层数取层；弦剑→下一次天钧 +100%",
      },
      {
        // C3【万物和鸣】：每层使 z11 倍率 +3%，施放后移除
        on: "hit", phase: "before", when: { skill: "z11" }, chainMin: 3,
        use: { wanwu: "mult:0.03*min(25,res.wanwu)" }, clear: ["wanwu"],
        why: "mingzuo C3 —— 施放重击·弦剑期间按锁定层数获得，每层使天钧荡煞倍率提升 3%，施放后移除",
      },
      {
        // 心识锁定：目标每层使指定技能加深 2%，前 7 层每层额外 +5%
        on: "hit", phase: "before",
        when: { skills: ["z01", "a11", "a12", "a13", "a14", "s11", "z11", "r1"] },
        add: { deep: "0.02*target.心识锁定 + 0.05*min(7,target.心识锁定)" },
        why: "mingzuo C1/C6 —— 每层心识锁定使清宵造成的伤害加深 2%，前 7 层每层额外 5%",
      },
      {
        // 天钧荡煞解锁前：昙体普攻 / 闪避反击倍率 +100%
        on: "hit", when: { skills: ["a11", "a12", "a13", "a14", "s11"] }, if: { flagAbsent: "tianUsed" },
        add: { mult: 1.0 },
        why: "技能 desc —— 施放天钧荡煞（z11）前，昙体仙身普攻/闪避反击倍率提升 100%",
      },
      {
        // 弦剑 → 下一次天钧荡煞 +100%
        on: "hit", when: { skill: "z11" }, if: { flag: "z01Boost" },
        add: { mult: 1.0 }, set: { z01Boost: false },
        why: "技能 desc —— 施放重击·弦剑后，下一次天钧荡煞伤害倍率提升 100%",
      },
      {
        // z11 结算后：天钧解锁、清空弦剑强化与心剑意
        on: "hit", phase: "post", when: { skill: "z11" },
        set: { tianUsed: true, z01Boost: false, tianxin: false }, clear: ["xinjian"],
        why: "技能 desc —— 施放天钧荡煞后解锁常态天钧、天心空明结束；心剑意由轴行「前置/满足」填入后消耗",
      },
    ],
  },

  // ============================================================
  //  炽霞（appfeng 1202）—— B0 的「最老角色」样板：无状态机，声明为空并写明理由
  // ============================================================
  "炽霞": {
    appfengId: 1202,
    status: "draft-未接线（确认无状态机）",
    res: {},
    rules: [],
    note: "1.0 角色，链条目 C1/C3/C5/C6 中 C3/C5 为 needFlag 手动门；无资源/形态状态机，声明为空是**正确结果**而不是没做。逐条精确度见 机制交流/27-覆盖矩阵.md。",
  },
};
