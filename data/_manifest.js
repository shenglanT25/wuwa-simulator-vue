// data\_manifest.js —— 数据层注册表（B0 · v358）
//
// 为什么要有它：`重构设计\05 §C` 定了「加数据不改代码：data\_manifest.js 注册：文件名 / 顶层变量 /
// schema 版本 / 是否可编辑」，但从未实现（v358 grep 命中 0）。现在补上，作为「最终版源数据」的目录。
//
// 谁读它：
//   _scripts/audit-coverage.mjs（覆盖矩阵）、_scripts/schema-check.mjs（契约校验）
//   —— 以后引擎的「源数据编辑/写回」面板也应按它列文件，而不是像现在这样在 HTML 里硬写 DATA_FILES。
//
// ⚠️ 引擎（鸣潮伤害模拟器.html）**还没读这个文件**；HTML 里的 `DATA_FILES`（第 8304 行）仍是写回功能的实际依据。
//    接线方式见 机制交流/25-全角色收口计划.md §2.1（B0 下半 / B12）。
window.DATA_MANIFEST = {
  schemaVer: 1,
  build: "v362",
  updated: "2026-11-15",
  workspace: "C:\\002START\\鸣朝伤害模拟器2",
  // status: live = 引擎已 <script> 载入；draft = 已建但未接线（改它不影响计算）
  files: [
    { file: "角色-面板.js", vars: ["DATA_CHARS", "DATA_CHAR_DB", "DATA_CHAR_TAG"], layer: "char", status: "live", note: "60 角色静态面板 + 标签（elem/wt/role/jxResp/harmResp/duetResp/shieldOnHit）" },
    { file: "角色-技能.js", vars: ["DATA_SKILLS_DB", "DATA_SKILL_BRANCH", "DATA_CHAR_ENERGY"], layer: "skill", status: "live", note: "1343 技能（含官方 desc 原文、hits 段数、能量、资源、效应、护盾/治疗/utility）" },
    { file: "增益-BUFFS.js", vars: ["DATA_BUFFS"], layer: "buff", status: "live", note: "445 条静态增伤/触发条目（field 名沿用历史写法，不改名）" },
    { file: "武器-数据.js", vars: ["DATA_WEAPON_DB", "DATA_WEAPON_DB2", "DATA_WEAPONS"], layer: "weapon", status: "live", note: "124 把武器 + 5 阶谐振（eff.trig/dur/ly 多层）" },
    { file: "声骸-套装.js", vars: ["DATA_ECHOES"], layer: "echo", status: "live", note: "36 套 + 无套装" },
    { file: "声骸-首位.js", vars: ["DATA_ECHO_4C", "DATA_ECHO_4C_DB", "DATA_ECHO_3C_DB", "DATA_SET_4C", "DATA_SET_3C"], layer: "echo", status: "live", note: "首位声骸（4C/3C）" },
    { file: "枚举-声骸.js", vars: ["DATA_ECHO_MAIN", "DATA_ECHO_SUB", "DATA_SUB_TIERS", "DATA_SUB_ATK_FLAT", "DATA_SUB_DEFAULT_TIER", "DATA_SUB_FIX_ATK", "DATA_ECHO_FIX_ATK", "DATA_CFG_COLS", "DATA_ROLE_LABEL", "DATA_CHAR_TAG"], layer: "enum", status: "live", note: "主副词条池与档位" },
    { file: "枚举-效应.js", vars: ["DATA_EFFECTS"], layer: "enum", status: "live", note: "8 个异常效应的属性/套装/武器映射（机制本体 EFFECT_MECH 仍硬编码在 HTML，待搬入）" },
    { file: "枚举-乘区.js", vars: ["DATA_ZONES"], layer: "enum", status: "live", note: "★ v400：**乘区词表的唯一来源**（add 23 / buff 29 / 旁路 3 / all 32）。引擎运行时按它记 `window.__ZONE_MISS`；`_scripts\\schema-check.mjs` 的 S0 段按它断言并反查引擎源码里的两张 switch；测试 C335 守。改乘区必须从这个文件开始。" },
    { file: "机制-状态.js", vars: ["DATA_STATES", "DATA_DUET", "DATA_RES_GAIN", "DATA_COND_TERMS", "DATA_DIAG", "DATA_BRIDGES", "DATA_SHIELD_GRANT", "DATA_AXIS_HINTS", "DATA_FIELDS"], layer: "mech", status: "live", note: "声明式角色状态机（v362 接线：FEATURES.legacyRoleBranches=false 的角色由 window.Mech 解释执行）；★ v416 新增三张角色键表：DATA_BRIDGES（跨系统桥「谁拥有」）/ DATA_SHIELD_GRANT（技能护盾时长）/ DATA_AXIS_HINTS（轴行诊断文案）" },
    { file: "机制-修正.js", vars: ["DATA_MODS"], layer: "mech", status: "live", note: "条件乘区修正声明（v362 接线；把 Engine.Damage.hit 里的内联角色分支搬走，同样只对 legacy 已关的角色生效）" },
    // ★ v416 迁移批 4-2：两张新登记 / 新搬入的表
    { file: "方案-预设.js", vars: ["DATA_PRESET_AXES"], layer: "meta", status: "live", note: "预设轴：今折守 48 行 / 赞菲光 67 行（v416 从 HTML 搬出，行键与存档口径一致）" },
    { file: "_manifest.js", vars: ["DATA_MANIFEST"], layer: "meta", status: "live", note: "本文件" },
  ],
  // 角色在各文件里的定位锚点（认领粒度 = 一个角色的一个块，避免多会话改整文件）
  anchors: {
    skills: "data\\角色-技能.js → DATA_SKILLS_DB[\"<中文名>\"]",
    buffs: "data\\增益-BUFFS.js → `// —— <中文名> ——` 注释块",
    panel: "data\\角色-面板.js → DATA_CHAR_DB[] 里 k === \"<中文名>\" 的那一项",
    states: "data\\机制-状态.js → DATA_STATES[\"<中文名>\"]",
    mods: "data\\机制-修正.js → DATA_MODS[] 里 chr === \"<中文名>\" 的条目",
  },
  // 权威优先级（与 _memory\MEMORY.md §二 一致，改数据前按这个判冲突）
  authority: ["实机/帧轴实测（用户确认）", "data\\*.js 当前值", "appfeng /json/avatar/{id}.json（可能过期）", "_backup\\data历史\\（只溯源）"],
};
