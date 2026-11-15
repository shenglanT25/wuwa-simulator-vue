// data\机制-修正.js —— 条件乘区修正声明（B0 · v362 · **已接线**）
//
// 目的：`Engine.Damage.hit` 里有 ~25 个 `if (chrCN(chr) === "X" && ...)` 的**内联数值分支**
//       （v358 实测：19 个角色、68 处角色名比较）。本文件是它们的声明化目标形态：
//       引擎（window.Mech）按条目求值，不再认识角色名。
//
// ✅ 当前状态（v362）：引擎已载入本文件，**但只有 `FEATURES.legacyRoleBranches[角色] === false`
//   的角色才会被解释器执行**。目前翻成 false 的只有 清宵 / 炽霞（炽霞 0 条 MODS）。
//   其余角色的条目仍处于「已写、未接管」状态：旧内联分支还在跑，读到这里不会重复生效。
//
// ⚠️ 迁移纪律（26 号台账 §4）：一条分支从 hit() 搬到本文件后，**必须同时删掉旧内联那一行**，
//   否则 legacy 一关就是双算。清宵的心识锁定加深已按此规则只留在 `机制-状态.js`（本文件里那条已删）。
//
// 字段：
//   chr         角色中文名（必须是 DATA_CHAR_DB 里的名字）
//   when        条件：{ skills/skill 技能白名单, chainMin 链数下限, res:{资源:比较式}, target:{状态名:比较式}, flag }
//   set         改写本次命中属性：types（伤害类型）/ castTypes（施放类型）
//   add         乘区修正：键 = 引擎 zone 词表（乘算用 mult、加算用 multAdd；不要写引擎内部变量名 multBoost），
//               值可写表达式（变量：res.<资源>、target.<状态>、chain、resLayers）
//   why         原文依据（必填；没有依据就不许写）
//
// 与 BUFFS 的分界：**带触发技能 + 时长的静态效果写 BUFFS**；**依赖本次命中上下文（层数/资源/形态）的写这里**。
window.DATA_MODS = [
  {
    chr: "达妮娅", chainMin: 0,
    when: { skills: ["a11", "a12", "a13", "a14"], res: { vpor: ">0" } },
    set: { types: ["共鸣解放"], castTypes: ["普攻"] },
    add: { mult: 0.5 },
    why: "技能 desc —— 幻灭之形普攻在虚质粒子>0 时倍率 +50%，且此次伤害视为共鸣解放伤害（施放类型仍为普攻）",
  },
  {
    chr: "达妮娅",
    when: { skill: "r02" },
    add: { mult: "1.5*min(3,res.cores)" },
    why: "共鸣链 C1/技能 desc —— 放逐·幻灭之形第 2 段每消耗 1 枚黯核，伤害倍率 +150%（上限 3 枚）",
  },
  {
    chr: "达妮娅", chainMin: 3,
    when: { skills: ["a04", "e01"], res: { cores: ">=5" } },
    set: { types: ["共鸣解放"], castTypes: ["共鸣解放"] },
    add: { multAdd: 1200 },
    why: "共鸣链 C3 —— 黯核满（上限 5）时施放 a04/e01 消耗全部，本次倍率 +1200%（加算）且伤害视为共鸣解放",
    note: "v356 已按 1211.json 的 mingzuo 实现（C166 守）；这里是同一逻辑的声明化写法",
  },
  {
    chr: "丹瑾", chainMin: 4,
    when: { skills: ["z11", "z12"], resLayers: ">=60" },
    add: { crit: 0.15 },
    why: "共鸣链 C4 —— 【彤华】积攒 60 点以上时暴击提升 15%（轴「资源」列填彤华层数）",
  },
  {
    chr: "爱弥斯",
    when: { skills: ["z02", "z12"], resLayers: ">0" },
    add: { cdm: 3.0 },
    why: "共鸣链 C1 —— 即刻响应下重击·爱弥斯/机兵暴击伤害 +300%（轴「资源」列 >0 表示处于即刻响应）",
  },
  {
    chr: "陆·赫斯",
    when: { skills: ["e11", "e21", "e31"], resLayers: ">=300" },
    add: { mult: 1.1 },
    why: "技能 desc —— 【日髓能流】满 300 进入黄金的裁量：斩杀日冕伤害倍率 +110%",
  },
];
