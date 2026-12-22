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
  build: "v424",
  updated: "2026-11-23",
  workspace: "C:\\002START\\鸣潮伤害模拟器2",
  // status: live = 引擎已 <script> 载入；draft = 已建但未接线（改它不影响计算）
  files: [
    { file: "角色-面板.js", vars: ["DATA_CHARS", "DATA_CHAR_DB", "DATA_CHAR_TAG"], layer: "char", status: "live", note: "61 角色静态面板 + 标签（elem/wt/role/jxResp/harmResp/duetResp/shieldOnHit）" },
    { file: "角色-技能.js", vars: ["DATA_SKILLS_DB", "DATA_SKILL_BRANCH", "DATA_CHAR_ENERGY"], layer: "skill", status: "live", note: "1343 技能（含官方 desc 原文、hits 段数、能量、资源、效应、护盾/治疗/utility）" },
    // ★ v438 补登记：这个文件自 v416（迁移批 4-2）起就在引擎的 `DATA_FILES` 里，却一直**没进这本账**
    //   —— 谁照「清单读 manifest」加载数据就会静默漏掉它（`_vendor\domtest\` 六脚本原来各自的
    //   「8 个数据文件」硬清单同理）。v438 当时如实写 status **draft** 并登记成待拍项：html **没有**
    //   `<script src="data/角色-官方面板.js">` → 页面不加载它，可它还在 `DATA_FILES` 里 →
    //   「保存源数据」会因 `window.OFFICIAL_CHAR_PANEL` 是 undefined 而把这个文件写成只剩注释头的空壳。
    // ★ v439 收口（数字助理排期，R6 遗留①）：那条风险已按**出路②「从 `DATA_FILES` 摘掉」**修掉，
    //   依据是实测「页面 0 个运行时读者」—— 官方 90 级值进页面的通路是 `_scripts\gen_official_panel.py`
    //   把它同步进 `DATA_CHAR_DB`，页面读 CHAR_DB；真读者（本表的生成器与 `sync_chars_panel.py`）都在
    //   `_scripts\` 侧**按磁盘路径 + 正则**读这个文件，不经 `DATA_FILES`、不经页面全局。
    //   ⇒ 现状 = **两头都不留**：不 `<script src>` 加载、不登记进写回清单（所以 status 仍是 draft，
    //     「改它不影响计算」继续成立），要更新数值请跑生成脚本而不是用界面「保存源数据」。
    //   ⚠ 别再把它塞回 `DATA_FILES`：引擎的 `serializeDataFile()` 会当场拒绝并报错（v439 护栏），
    //     `_scripts\schema-check.mjs` S5 也有一条通用硬错误「登记进清单的文件必须被页面 `<script src>` 加载」，
    //     `_vendor\domtest\check-data-list.mjs` 的 ⑤ 同样盯这一条（v439 起本目录 KNOWN_GAPS 已清空）。
    { file: "角色-官方面板.js", vars: ["OFFICIAL_CHAR_PANEL"], layer: "char", status: "draft", note: "官方角色面板（库街区 wiki 90 级 tab 权威值，实测 58 个角色 / 11 字段）。**只读比对源，两头都不留**：页面不加载它（0 个运行时读者）、v439 起也不再登记进引擎 `DATA_FILES` → 「保存源数据」永不写它，更新数值走 `_scripts\\gen_official_panel.py`（它同时把官方值同步进 `DATA_CHAR_DB`，那才是页面读的那份）" },
    { file: "增益-BUFFS.js", vars: ["DATA_BUFFS"], layer: "buff", status: "live", note: "445 条静态增伤/触发条目（field 名沿用历史写法，不改名）" },
    { file: "武器-数据.js", vars: ["DATA_WEAPON_DB", "DATA_WEAPON_DB2", "DATA_WEAPONS"], layer: "weapon", status: "live", note: "124 把武器 + 5 阶谐振（eff.trig/dur/ly 多层）；DATA_WEAPON_DB2 已归档清空（84 把死数据→_docs/archive，2026-12-06 datagen）" },
    { file: "声骸-套装.js", vars: ["DATA_ECHOES"], layer: "echo", status: "live", note: "36 套 + 无套装" },
    { file: "声骸-首位.js", vars: ["DATA_ECHO_4C", "DATA_ECHO_4C_DB", "DATA_ECHO_3C_DB", "DATA_SET_4C", "DATA_SET_3C"], layer: "echo", status: "live", note: "首位声骸（4C/3C）" },
    { file: "枚举-声骸.js", vars: ["DATA_ECHO_MAIN", "DATA_ECHO_SUB", "DATA_SUB_TIERS", "DATA_SUB_ATK_FLAT", "DATA_SUB_DEFAULT_TIER", "DATA_SUB_FIX_ATK", "DATA_ECHO_FIX_ATK", "DATA_CFG_COLS", "DATA_ROLE_LABEL", "DATA_CHAR_TAG"], layer: "enum", status: "live", note: "主副词条池与档位" },
    { file: "枚举-效应.js", vars: ["DATA_EFFECTS", "DATA_EFFECT_MECH", "DATA_OFFSET_MECH", "DATA_EFFECT_PARAMS"], layer: "enum", status: "live", note: "8 个异常效应的属性/套装/武器映射 + ★ v421 起：机制表 DATA_EFFECT_MECH（kind/interval/maxStacks/dur/decay/defPerStack/upExtra）、偏移↔干涉映射 DATA_OFFSET_MECH、全局基础参数 DATA_EFFECT_PARAMS（3674 / 电磁爆发三参数 / 霜渐本体开关 / 霜冻改写参数）" },
    { file: "枚举-乘区.js", vars: ["DATA_ZONES"], layer: "enum", status: "live", note: "★ v400：**乘区词表的唯一来源**（add 23 / buff 29 / 旁路 3 / all 32）。引擎运行时按它记 `window.__ZONE_MISS`；`_scripts\\schema-check.mjs` 的 S0 段按它断言并反查引擎源码里的两张 switch；测试 C335 守。改乘区必须从这个文件开始。" },
    { file: "机制-状态.js", vars: ["DATA_STATES", "DATA_STATES_GENERIC", "DATA_DUET", "DATA_RES_GAIN", "DATA_COND_TERMS", "DATA_DIAG", "DATA_BRIDGES", "DATA_SHIELD_GRANT", "DATA_AXIS_HINTS", "DATA_FIELDS"], layer: "mech", status: "live", note: "声明式角色状态机（v362 接线：FEATURES.legacyRoleBranches=false 的角色由 window.Mech 解释执行）；★ v416 新增三张角色键表：DATA_BRIDGES（跨系统桥「谁拥有」）/ DATA_SHIELD_GRANT（技能护盾时长）/ DATA_AXIS_HINTS（轴行诊断文案）；★ v481 新增 DATA_STATES_GENERIC（**通用声明块**：按受益者实例化的 stack/rules，`whenSet` 指定「本人穿这套」；由 Mech.initTeam 合并进每个匹配队员——D276/D288）" },
    { file: "机制-修正.js", vars: ["DATA_MODS"], layer: "mech", status: "live", note: "条件乘区修正声明（v362 接线；把 Engine.Damage.hit 里的内联角色分支搬走，同样只对 legacy 已关的角色生效）" },
    // ★ v416 迁移批 4-2：两张新登记 / 新搬入的表
    { file: "方案-预设.js", vars: ["DATA_PRESET_AXES", "DATA_PLANS", "DATA_TEAM", "DATA_UI_AXES"], layer: "meta", status: "live", note: "预设轴：今折守 48 行 / 赞菲光 67 行（v416 从 HTML 搬出，行键与存档口径一致）；★ v421 起还含**方案表** DATA_PLANS（2 个方案，axisFrom 指向预设轴键）+ DATA_TEAM（启动默认队伍）；★ v593 起再含**两条参考轴** `zanfei50_ref`（139 行 / 末行 54.49 秒）/ `jin60_ref`（112 行 / 末行 61.3 秒，来源 `ui-v2\\.workspace\\workspace.json` v417 的 input.rows，逐行原样）与两条 `hidden:true` 的参考方案（`plan_zanfei_50s_ref` / `plan_jin_60s_ref`，echo=存档配装快照）；★ 2026-12-15 起新增 `DATA_UI_AXES`：Vue 轴库只展示 已核验轴（01赞菲光-冒烟轴-粗校 / 01今折守-双喷轴）/ 待核验轴（01绯洛穗-冒烟，完整 input 快照：69 行 + 配装 + 帧表覆盖）/ 自建轴，旧预设不再进 UI 下拉，引擎/基准体系照常按 id 调用" },
    { file: "方案-配装.js", vars: ["DATA_ECHO_CONFIG", "DATA_ECHO_PRESETS"], layer: "char", status: "live", note: "★ v421：配装源表（61 角色 = 11 手写 + 49 物化默认〔2026-12-06 datagen〕+ 3.8 莉莉） × 声骸 5 槽 / 套装 / 首位 / 专武与精炼 / 默认共鸣链 / subTier）+ 声骸预设模板 DATA_ECHO_PRESETS（3 套）。**P9 源数据写回的目标** → 必须登记在引擎 DATA_FILES 且每个全局都进 vars()，否则保存丢数据；已登记（含预设）" },
    { file: "效应-倍率.js", vars: ["DATA_EFFECT_F_MULT"], layer: "enum", status: "live", note: "★ v421：异常效应倍率表（6 条 f(n[,m]) + 霜冻别名）。**刻意不进 DATA_FILES**：表里是函数，JSON 化会丢（保存一次 = 效应伤害全 0），按 88 号 §6 先例当只读声明文件" },
    { file: "声骸-推荐.js", vars: ["DATA_SET_RECOMMEND"], layer: "echo", status: "live", note: "★ v424 批 5-2（D1）：**官方推荐配装只读展示表**（65 角色 = official 63 + manual 2；含 COST 分配/主词条/推荐副词条原文，来源 机制交流\\38 号）。只做展示：不参与计算、不改 `DATA_ECHO_CONFIG`、**刻意不进 DATA_FILES**（只读 + 注释密集，JSON 化会冲掉注释；schema-check S5 拦「出现在 DATA_FILES 里」）。重新生成：`_scripts\\gen_set_recommend.py`" },
    // ★ v457（第三件）：`怪物-数据.js` 登记为 **draft**（并行会话 2026-11-23 新建，310 只怪 / Lv100）。
    //   为什么是 draft 而不是 live：**live 的语义是「引擎已 <script> 载入」**（见本文件第 12 行注释），
    //   而它现在**没有** `<script src>`（接线排在 J-8 批1），也**不在**引擎 `DATA_FILES`。
    // ★ v496（J-8 批1）：**接线了 ⇒ status 改 live**（html 已加 `<script src="data/怪物-数据.js">`、
    //   引擎 `DATA_FILES` 也已登记）。改 live 是**契约要求**，不是「提高完成度」：
    //   schema-check S5 判「draft 不许被加载」（接线不改成 live 就红），
    //   `_vendor\domtest\auditDataLists()` ③ 判「live 必须被加载」⇒ 两边合起来 = live ⇔ 已加载。
    //   本批读它的只有四处（默认怪四字段 + 防御 1592 的出处），其余字段仍不进计算（批 2 起）。
    //   ⇒ 卡片式三选一里选的是「登记 + status:draft」这条（先例 = 同表里的 `角色-官方面板.js`）：
    //   ① 台账（磁盘 ↔ manifest）当场对齐 → `_vendor\domtest\check-data-list` / `smoke` 复绿；
    //   ② **不动 html**：v439 立的硬契约 S5「登记进 `DATA_FILES` 的文件必须被页面 `<script src>` 加载」
    //      说的是**写回清单**，本文件既不在 `DATA_FILES` 也不该现在加载 → 契约零冲突；
    //   ③ 「draft 有牙齿」：schema-check S5 新增一条**通用**硬错误 —— manifest 里 status:"draft" 的文件
    //      **不许**被 html 加载（接线了就把 status 改成 live，否则红）；反向（live 必须被加载）由
    //      `_vendor\domtest\auditDataLists()` ③ 守着。两边合起来 = 「live ⇔ 已加载」双向闭环。
    //   ⚠ 数据等级：**非官方来源**（wuther.in 第三方站点，官方渠道不公开怪物数值），只能当占位/导入源，
    //     不得记成「官方原文有数」；本表自述见文件头。
    { file: "怪物-数据.js", vars: ["DATA_MONSTERS", "DATA_MONSTER_SCALE", "DATA_MONSTER_META"], layer: "monster", status: "live", note: "★ v457 登记 / **v496 转 live（J-8 批1 接线）**：敌对生物数值表（310 只 × Lv100 生命/攻击/防御/韧性 + 等级换算系数 DATA_MONSTER_SCALE）。引擎读法：**默认怪 `340000331 天演溯心` 的四字段**（level 100 / 七抗全 10 / defenseUp 0 / dmgReduction 0）由 `TARGET_CFG` 的 `targetDefaults()` 从本表推导（值与旧硬编码逐字相同 ⇒ 零数字影响），**防御项**改读本表的 `DATA_MONSTER_SCALE`（Lv100 = 1592 = 旧常量）。血量/攻击/韧性/质量仍不进计算（批 2 起）。数据来源=第三方站 wuther.in，**非官方原文**，只能当占位/导入源。" },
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
