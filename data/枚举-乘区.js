// data\枚举-乘区.js —— 【乘区】词表的**唯一来源**（v400 · 2026-11-18）
//
// 为什么有这个文件（70 号报告 §5.5 的第二个校验盲区）：
//   引擎里有两张**不一样的**乘区表，而 `schema-check.mjs` 里还抄了第三份（比两张都宽）：
//     ① 加算侧 `Engine.Damage.hit` 的 `_ma` 循环（`Mech.hitAdds` 的产出）→ **22 个**
//        （`DATA_STATES.rules[].add/use`、`DATA_MODS[].add` 都走这里）
//     ② 生效 buff 表 `Engine.Damage.hit` 的 buff 循环（静态 BUFFS / 声明里的 `buff`/`emit`）→ **28 个**
//        比 ① 多 6 个：effectdeep / effect / multType / skillBoostMult / resBoost / utility
//     ③ 旁路乘区（不进 buff 循环，由专用函数读）：effCap / effectSettle / effectSettleOnce
//   结果：在 `DATA_STATES` 里写 `add:{effectdeep:0.2}` 会被**静默丢弃**（schema-check 当时却放行），
//   而 `fixLife`/`fixDef` 引擎**根本没有**，写在静态 BUFFS 里也会静默不生效却同样被放行。
//
// 做法：词表只在这里写一次；引擎运行时按它**断言**（查不到就记进 `window.__ZONE_MISS`），
//       `_scripts\schema-check.mjs` 的 S0 段按它断言「数据侧用法 ⊆ 词表」**并反查引擎源码里的 case 列表**，
//       两边永远对得上（对不上就报硬错误 / 测试 FAIL）。改乘区只能从这个文件开始改。
//
// ★ 铁律：**新增一个乘区 = 先在这里登记 + 在引擎实现 + 过了 C335**，三处缺一不可。
window.DATA_ZONES = {
  schemaVer: 1,
  build: "v427",
  updated: "2026-11-20",
  source: "鸣潮伤害模拟器.html → Engine.Damage.hit（两张 switch 表）+ effCapOf / settleWindowOf / _settleOnce",

  // ① 加算侧：`DATA_STATES.rules[].add` / `rules[].use` 与 `DATA_MODS[].add` 能写的乘区（22）
  //    引擎位置：`Engine.Damage.hit` 里 `const _ma = Mech.hitAdds(…)` 之后的 switch（每个 case 都 `+= _mv`）
  //    ★ v427（D2 · gndeep 旧字段下线）：`gndeep` 已从三张表里删除（最后一次读者是赞妮 `zan_deep`、
  //      菲比 `fei_deep`/`fei_c2_deep` 三条数据，v427 改成 `zone:"effectdeep" + effect:"光噪效应"`）。
  //      「光噪加深」这类语义现在只有一条写法：`effectdeep` 按效应名分桶（`add` 侧表达不了 → 属于 ②）。
  add: ["atk", "dmg", "elem", "skill", "hpPct", "defPct", "defMult", "deep", "elemdeep",
    "skilldeep", "def", "fixAtk", "vuln", "crit", "cdm", "res", "fixDmg", "mult", "multAdd",
    "final", "harm", "er"],

  // ② 只能走「生效 buff 表」的 6 个：它们带 **按类型/按属性分桶、或只作用于账本** 的附加语义，
  //    加算侧（一个 `zone:数值` 的扁平对象）表达不了，所以没有 `add` 通路 —— 要写就写 `buff` / `emit`。
  buffOnly: [
    "effectdeep",      // 按效应名分桶的加深（elemAcc.effectdeep[effect]）
    "effect",          // 按效应名分桶的加成（elemAcc.effect[effect]）
    "multType",        // 带 skillTypes 过滤的倍率提升（"共鸣解放倍率+130%"）
    "skillBoostMult",  // 把「某类型的增伤」这一桶整体 ×(1+value)（丽贝卡 C6）
    "resBoost",        // 资源层数带来的倍率加成整体放大（今汐 C6）
    "utility",         // 只登记状态/开关，不进伤害（requires 门槛用 state 字段）
  ],

  // ③ 旁路乘区：写在 buff 表里，但**不进** buff 那个大 switch，由专用函数读（4）
  //    effCap → effCapOf()/effectMaxStacks()；effectSettle → settleWindowOf()；effectSettleOnce → _settleOnce 布防表
  //    ★ v497（J-8 批2）：`harmMult` → `TL.harmStep`（骇破/震谐响应的**倍率提升**，
  //      `mult *= (1 + Σ value)`；原文依据 = 露西【进程破解】【网络后门】「骇破伤害倍率提升10%/+5%」）。
  //      为什么不进 ②：② 的六个乘区都读 `Engine.Damage.hit` 的 buff 循环，而响应倍率的唯一消费点
  //      在 `TL.harmStep`（与 C3 `harmResp.chainMult` 同一位置）—— 写进 ② 会被 hit 循环静默忽略。
  sideChannel: ["effCap", "effectSettle", "effectSettleOnce", "harmMult"],

  // ④ 两个表都有 case 但**不进伤害**的乘区（共鸣效率只影响循环手感）
  nonDamage: ["er"],

  // ⑤ 曾经被 schema-check 放行、但引擎**从来没有实现**的两个乘区 —— 现在写它们会直接报硬错误，
  //    保留这条只为「将来真要实现时，从这里查到历史结论」。
  //  ★ v427（D2）：`gndeep`（「光噪加深」旧字段）不在这张名单里 —— 它**实现过**、也跑过很久，
  //    只是语义被 `effectdeep`（效应加深 + 写死效应名）完全覆盖，v427 按等价证明下线（见 102 号）。
  removed: ["fixLife", "fixDef"],
};

// 派生集合（不手写，避免同一份名单抄两遍）：
//   buff = 加算侧 22 + 只能走 buff 的 6 = 28（= 引擎 buff 循环的 case 数）
//   all  = buff 28 + 旁路 3 = 31（= 静态 BUFFS 允许出现的全部 zone）
window.DATA_ZONES.buff = window.DATA_ZONES.add.concat(window.DATA_ZONES.buffOnly);
window.DATA_ZONES.all = window.DATA_ZONES.buff.concat(window.DATA_ZONES.sideChannel);
