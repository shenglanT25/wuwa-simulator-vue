// data/枚举-效应.js  —— 效应体系（P1 自动抽取 DATA_EFFECTS；v421 迁移批 4-7 追加「机制表 / 偏移映射 / 全局参数」）
//
// 本文件 = 异常效应的**全部纯数据**（JSON 可往返 → 登记在 `DATA_FILES`，界面「保存」会按 JSON 重写）：
//   ① DATA_EFFECTS        效应 → 属性 / 套装 / 武器映射（P1 起就在这）
//   ② DATA_EFFECT_MECH    异常效应机制表：kind / interval / maxStacks / dur / decay / defPerStack / upExtra
//   ③ DATA_OFFSET_MECH    偏谐「偏移 → 干涉」映射（震谐 / 集谐 / 骇破）
//   ④ DATA_EFFECT_PARAMS  全局基础参数：90 级基础值 3674、电磁爆发三参数、霜渐本体开关、霜冻改写参数
//
// ⚠ **不**在这里的只有「效应倍率表 `EFFECT_F_MULT`」—— 它是**函数表**（每效应一条 `f(n[,m])`），
//   `JSON.stringify` 会把函数整个丢掉（保存一次 = 所有效应伤害归 0），所以单独放 `data\效应-倍率.js`，
//   并且**刻意不进** `DATA_FILES`（与 `机制-状态.js` 同一处理；理由见 88 号 §6 与 D96 / 26 号 §4.31）。
//
// ⚠ 保存走 JSON.stringify → **本文件的注释会丢**（与 `角色-面板.js` / `角色-技能.js` 同一性质）。
//   原文依据与变更史请以 `机制交流\93-迁移批4-7数据表收官.md` 为准。

window.DATA_EFFECTS = {
  "虚湮效应": { elem:"湮灭", sets:["命理崩毁之弦","羽落空尘之歌"], weapons:["天之苍苍"] },
  "电磁效应": { elem:"导电", sets:["衔梦照世之心","镜影流电之瞬"], weapons:[] },
  "聚爆效应": { elem:"热熔", sets:["斑驳粉饰之沫","长路启航之星"], weapons:["永远的启明星","赝作的矮星"] },
  "霜渐效应": { elem:"冷凝", sets:["雪落无声之愿","羽落空尘之歌"], weapons:["存帧","栖霞饮露","灼霜"] },
  "风蚀效应": { elem:"气动", sets:["流云逝尽之空"], weapons:["林间的咏叹调"] },
  "光噪效应": { elem:"衍射", sets:["此间永驻之光"], weapons:["和光回唱"] },
  "震谐·偏移": { elem:"-", sets:["长路启航之星"], weapons:["永远的启明星","赝作的矮星"] },
  "集谐·偏移": { elem:"-", sets:["清邪荡煞之心"], weapons:["云琅","赝作的矮星"] },
  "恒谐·偏移": { elem:"-", sets:["血棘权欲之路"], weapons:["魇欲"] }
};

// ============================================================
// ② 异常效应机制表（v421 迁移批 4-7：从 HTML 搬入；EFFECT_MECH）
// ------------------------------------------------------------
//  kind: dot=周期伤害 | burst=叠满引爆 | debuff=纯减益 / 减防 / 冰冻
//  interval: 结算间隔(秒) | tickDelta: 每次结算层数变化 | halveOnTick: 结算后层数减半
//  maxStacks: 基础上限 | dur: 持续时间(秒) | decay: 超时衰减 | defPerStack: 每层减防
//  upExtra: 千咲延1「异常效应上限 +3」的近似口径（v403 起默认关，只在反证测试里开）
//  依据：机制交流\65（权威公式）/ 66（聚爆基准修正、电磁间隔 5 秒、风蚀上限来源叠加）/
//        74（霜冻效应 = 霜渐改写版，不 clearsOnMax）。
window.DATA_EFFECT_MECH = {
  "光噪效应": { kind: "dot", elem: "衍射", interval: 3, tickDelta: -1, maxStacks: 10, dur: 3, base: 1.0, upExtra: 3, elemCoef: 1.0 },
  "风蚀效应": { kind: "dot", elem: "气动", interval: 3, tickDelta: 0, maxStacks: 3, dur: 15, base: 1.0, upExtra: 3, elemCoef: 1.5 },
  "聚爆效应": { kind: "burst", elem: "热熔", maxStacks: 10, dur: 15, decay: 1, base: 1.0, upExtra: 3, elemCoef: 1.0 },
  "虚湮效应": { kind: "debuff", elem: "湮灭", maxStacks: 3, dur: 25, defPerStack: 0.02, base: 1.0, upExtra: 3 },
  "霜渐效应": { kind: "debuff", elem: "冷凝", maxStacks: 10, dur: 15, clearsOnMax: true, base: 1.0, upExtra: 3 },   // 满层冰冻并清零
  // ★ v403 机制欠账批：【霜冻效应】（术语 110809）= 绯雪【万世霜天】把「附加霜渐」改成「附加霜冻」。
  //   与霜渐的三处差别（全部按 1108.json 共鸣回路原文）：
  //     ① **不** clearsOnMax —— 原文「目标被冰冻期间，可以继续为目标附加【霜冻效应】」；
  //     ② 结算时机 = **每次附加**，但层数固定取「目标当前上限层数」（不是当前层数）；
  //     ③ 可同时视为【霜渐效应】（连伤害也视为霜渐伤害）→ 倍率共用霜渐那条公式，不另起一套。
  //   ★ 基础最大层数：原文只写「按照目标当前【霜冻效应】上限层数结算」，**没给基础层数** →
  //     按与霜渐同源取 10（项目值，登记在 74 号 §1）；唯一基础读点在 `effectMaxStacks()`，
  //     由 `eff_base_layer` 在 10/1 间切换，不再另设 `shuangfrost.baseCap`。
  "霜冻效应": { kind: "debuff", elem: "冷凝", maxStacks: 10, dur: 15, base: 1.0, upExtra: 3 },
  // ★ v395：结算间隔按用户 2026-11-18 修订表改成 **5 秒**（v394 及以前是 3 秒 = 40 号报告 §2 的旧口径）。
  //   同一张表里的公式与间隔现在**同源**（用户的权威表），65 号 §5-Q2 的冲突登记随之结案。
  "电磁效应": { kind: "dot", elem: "导电", interval: 5, halveOnTick: true, maxStacks: 10, dur: 15, base: 1.0, upExtra: 3, elemCoef: 1.0 },
};

// ============================================================
// ③ 偏谐体系「偏移 → 干涉」映射（v421 搬入；OFFSET_MECH）
//    震谐 / 集谐 / 骇破三套独立体系：偏移挂上 → 处决 → 干涉 → 响应
//    dur = 干涉持续秒数；offsetDur = 偏移持续秒数（缺省 25）；resp = 有响应伤害
// ============================================================
window.DATA_OFFSET_MECH = {
  "震谐·偏移": { toInterfere: "震谐·干涉", dur: 8, offsetDur: 25 },   // 干涉持续 / 偏移持续
  "集谐·偏移": { toInterfere: "集谐·干涉", dur: 30, offsetDur: 25 },
  "骇破·偏移": { toInterfere: "骇破·干涉", dur: 8, resp: true },   // 骇破体系（露西/丽贝卡）
  "恒谐·偏移": { toInterfere: "恒谐·干涉", dur: 30, offsetDur: 25, resp: true },   // 恒谐体系（安娜/露希尔）：干涉上限5层（引擎固定）、持续30秒；偏移持续25秒
};

// ============================================================
// ④ 效应全局基础参数（v421 搬入；EFFECT_PARAMS）
// ------------------------------------------------------------
//  anomBase90        90 级异常效应基础值（权威公式 `最终异常伤害 = 3674 × f(n) × …`；其他等级按等级线性外推）
//  elecBurst         【电磁爆发】三参数：谁溢出到谁、基础上限 10、千咲延1 +3、每层 +10%（公式 (1+0.1m)）
//  xiangjianBody     【霜渐效应】本体伤害总开关（v395 按用户裁定默认开）
//  shuangfrost       【霜冻效应】= 绯雪【万世霜天】把「附加霜渐」改写成「附加霜冻」的参数：
//                      name/alias（视为霜渐，倍率共用）；基础层数唯一读点 = `effectMaxStacks()`，
//                      extraMult 1.02（固有【细雪】2 层【雪锈】额外一段 102% 异常倍率）、
//                      extraMultC3 4.88（3 链「异常倍率提升 488%」按加算 → 102%+488% = 590%，74 号 §1 登记）
// ============================================================
window.DATA_EFFECT_PARAMS = {
  anomBase90: 3674,
  elecBurst: {
    of: { "电磁效应": "电磁爆发" },
    baseCap: 10,
    upExtra: 3,
    gainPerStack: 0.1,
  },
  xiangjianBody: { on: true, elem: "冷凝" },
  shuangfrost: { on: true, name: "霜冻效应", alias: "霜渐效应", extraMult: 1.02, extraMultC3: 4.88 },
};
