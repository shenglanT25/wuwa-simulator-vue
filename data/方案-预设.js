// data/方案-预设.js —— 【预设轴】的两条内置方案（v416 迁移批 4-2 · 从 HTML 搬出）
//
// 为什么单独一个文件：这两张表是**以角色为键的静态配置**（轴行 = {t, chr, skill, mult, times, res, note}），
//   原来写在 鸣潮伤害模拟器.html 里 → 「改方案/加角色」必须动 HTML。搬出后 HTML 只读
//   `window.DATA_PRESET_AXES`，与「改角色只改 data」的目标一致（64 号 §3.3 第 9 行）。
//
// 两张表：
//   · jin     今折守（今汐主C）—— 48 行。★ 首行是**循环边界行**（不产生伤害）：上一轮末尾今汐换下场时
//             施放的延奏【驭时】把「韶华共济」的触发间隔从 3 秒缩到 1 秒、持续 20 秒 → 盖住本轮 0~20 秒。
//             不写这一行，韶光在轴前半段只能按 3 秒 ICD 攒（实测 13.8 秒内最多 17~18 点，见 58 号报告）。
//   · zanfei  赞菲光（帧轴实测）—— 67 行。用户给的读数是【02:00 倒计时】：t = 120 − 读数
//             （01,59,82 → 0.18s ｜ 01,35,10 → 24.90s；2026-11-08 修正：旧版按「最早一行归零」整体差 0.18s）。
//
// ⚠ 本文件是**只读常量**：界面上的「保存当前方案」写的是 localStorage 的 PLANS 快照，
//   不会回写这里（所以 `DATA_FILES` 里给的是同一个全局，保存时按 JSON 重写也仍可用）。
// ⚠ 行的键必须与存档口径一致（SAVE_VER 不升）：t/chr/skill/mult/times/res/note。
//
// ★ v421 迁移批 4-7：本文件新增**方案表** `window.DATA_PLANS`（2 个方案）+ `window.DATA_TEAM`（默认队伍）——
//   原来写在 HTML 里，「加一个配队方案要改 HTML」；现在加方案 = 在本文件追加一条（`axisFrom` 指向上面的轴）。
window.DATA_PRESET_AXES = {
  // ===== 今折守（今汐主C）48 行 =====
  jin: [
    {"t": 0, "chr": "jin", "skill": "延1", "note": "今汐·延奏·驭时（循环边界：上一轮末尾换下场，韶光间隔 3 秒→1 秒·20 秒）"},
    {"t": 0, "chr": "shou", "skill": "a1", "note": "守岸人·普攻1"},
    {"t": 0.4, "chr": "shou", "skill": "a2", "note": "守岸人·普攻2"},
    {"t": 0.8, "chr": "shou", "skill": "a3", "note": "守岸人·普攻3"},
    {"t": 1.2, "chr": "shou", "skill": "a4", "note": "守岸人·普攻4（守AAA 连段收尾）"},
    {"t": 1.4, "chr": "zhe", "skill": "r1", "note": "折枝·共鸣解放·墨鹤(协同叠韶光)"},
    {"t": 2.2, "chr": "zhe", "skill": "a01", "note": "折枝·普攻1"},
    {"t": 2.6, "chr": "zhe", "skill": "a02", "note": "折枝·普攻2"},
    {"t": 3, "chr": "zhe", "skill": "a03", "note": "折枝·普攻3"},
    {"t": 3.3, "chr": "shou", "skill": "a1", "note": "守岸人·普攻1（守AZQR 的 A）"},
    {"t": 3.6, "chr": "shou", "skill": "z1", "note": "守岸人·重击"},
    {"t": 4.2, "chr": "shou", "skill": "q", "note": "守岸人·声骸技能"},
    {"t": 4.8, "chr": "shou", "skill": "r01", "note": "守岸人·解放·终末回环(展开浅析星域;深潜/解限随队伍变奏逐段递进)"},
    {"t": 5.8, "chr": "shou", "skill": "延1", "note": "守岸人·协奏延奏(全伤加深15%·触发隐世回光+星序)"},
    {"t": 6.4, "chr": "jin", "skill": "变1", "note": "今汐·变奏·蟠龙清辉"},
    {"t": 7, "chr": "jin", "skill": "e11", "note": "今汐·E2 神霓飞芒(进乘岁凌霄)"},
    {"t": 8, "chr": "zhe", "skill": "变1", "note": "折枝·变奏"},
    {"t": 8.6, "chr": "zhe", "skill": "e01", "note": "折枝·共鸣技能"},
    {"t": 9.2, "chr": "zhe", "skill": "a01", "note": "折枝·普攻"},
    {"t": 10, "chr": "jin", "skill": "e21", "note": "今汐·凌霄普攻1"},
    {"t": 10.4, "chr": "jin", "skill": "e22", "note": "今汐·凌霄普攻2"},
    {"t": 10.8, "chr": "jin", "skill": "e23", "note": "今汐·凌霄普攻3"},
    {"t": 11.4, "chr": "jin", "skill": "q", "note": "今汐·声骸技能"},
    {"t": 12.2, "chr": "jin", "skill": "e31", "note": "今汐·E3 逐天取月"},
    {"t": 13.2, "chr": "jin", "skill": "a1", "note": "今汐·普攻"},
    {"t": 13.8, "chr": "jin", "skill": "e42", "note": "今汐·E4 惊龙破空·喷①（韶光按原文自动积累，轴行留空=自动）"},
    {"t": 15.4, "chr": "zhe", "skill": "e01", "note": "折枝·共鸣技能"},
    {"t": 16, "chr": "zhe", "skill": "e02", "note": "折枝·共鸣技能·进阶"},
    {"t": 16.8, "chr": "shou", "skill": "e01", "note": "守岸人·共鸣技能(治疗·触发隐世回光+星序)"},
    {"t": 17.2, "chr": "shou", "skill": "e11", "note": "守岸人·耀星·蝶（守E 派生1）"},
    {"t": 17.6, "chr": "zhe", "skill": "e02", "note": "折枝·E3"},
    {"t": 17.6, "chr": "shou", "skill": "e21", "note": "守岸人·演绎（守E 派生2）"},
    {"t": 18, "chr": "shou", "skill": "e31", "note": "守岸人·衍变（守E 派生3）"},
    {"t": 18.4, "chr": "zhe", "skill": "q", "note": "折枝·声骸技能"},
    {"t": 19.2, "chr": "zhe", "skill": "e01", "note": "折枝·E"},
    {"t": 19.8, "chr": "zhe", "skill": "z01", "note": "折枝·重击"},
    {"t": 20.6, "chr": "jin", "skill": "变1", "note": "今汐·变奏"},
    {"t": 21.2, "chr": "jin", "skill": "e11", "note": "今汐·E2 神霓飞芒"},
    {"t": 21.6, "chr": "jin", "skill": "a1", "note": "今汐·普攻1（变奏E2 之后）"},
    {"t": 22.2, "chr": "jin", "skill": "e21", "note": "今汐·凌霄普攻1"},
    {"t": 22.6, "chr": "jin", "skill": "e22", "note": "今汐·凌霄普攻2"},
    {"t": 23, "chr": "jin", "skill": "e23", "note": "今汐·凌霄普攻3"},
    {"t": 23.4, "chr": "jin", "skill": "e24", "note": "今汐·凌霄普攻4"},
    {"t": 23.6, "chr": "jin", "skill": "e31", "note": "今汐·E3 逐天取月"},
    {"t": 24.6, "chr": "jin", "skill": "a1", "note": "今汐·普攻"},
    {"t": 25.2, "chr": "jin", "skill": "r1", "note": "今汐·共鸣解放"},
    {"t": 26.2, "chr": "jin", "skill": "e42", "note": "今汐·E4 惊龙破空·喷②（韶光自动）"},
    {"t": 27.8, "chr": "shou", "skill": "e41", "note": "守岸人·变奏(回循环)"},
  ],
  // ===== 赞菲光（帧轴实测）67 行 =====
  zanfei: [
    {"t": 0.18, "chr": "fei", "skill": "r1", "mult": null, "times": 1, "res": 0, "note": "实测 15900b"},
    {"t": 0.18, "chr": "fei", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": "实测 25636"},
    {"t": 0.21, "chr": "fei", "skill": "q", "mult": null, "times": 1, "res": 0, "note": "实测 15419"},
    {"t": 0.88, "chr": "fei", "skill": "a12", "mult": null, "times": 1, "res": 0, "note": "实测 3942"},
    {"t": 0.88, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": "实测 2436"},
    {"t": 0.96, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 0.96, "chr": "漂泊者-衍射", "skill": "r1", "mult": null, "times": 1, "res": 0, "note": "实测 52424+9404b"},
    {"t": 1.01, "chr": "漂泊者-衍射", "skill": "q", "mult": null, "times": 1, "res": 0, "note": "实测 523b"},
    {"t": 1.42, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 1.83, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 1.83, "chr": "zan", "skill": "e01", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 2.25, "chr": "漂泊者-衍射", "skill": "a02", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 2.57, "chr": "zan", "skill": "a3", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 2.99, "chr": "漂泊者-衍射", "skill": "a03", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 3.09, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 3.73, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 4.26, "chr": "zan", "skill": "a4", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 4.44, "chr": "漂泊者-衍射", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 4.83, "chr": "漂泊者-衍射", "skill": "e12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 5.09, "chr": "漂泊者-衍射", "skill": "a11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 5.13, "chr": "漂泊者-衍射", "skill": "a12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 5.4, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 5.76, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 6.28, "chr": "zan", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 6.57, "chr": "漂泊者-衍射", "skill": "a02", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 6.82, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 7.5, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 7.86, "chr": "fei", "skill": "延1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 7.86, "chr": "zan", "skill": "变1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 9.13, "chr": "zan", "skill": "q", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 9.13, "chr": "zan", "skill": "r01", "mult": null, "times": 1, "res": 0, "note": "实测 40043"},
    {"t": 9.24, "chr": "zan", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 10.09, "chr": "漂泊者-衍射", "skill": "谐1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 10.12, "chr": "zan", "skill": "z12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 11.12, "chr": "zan", "skill": "z13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 11.23, "chr": "漂泊者-衍射", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 11.5, "chr": "漂泊者-衍射", "skill": "e12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 12.93, "chr": "fei", "skill": "z21", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 13.25, "chr": "zan", "skill": "z13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 13.76, "chr": "zan", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 14.31, "chr": "漂泊者-衍射", "skill": "a02", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 14.54, "chr": "fei", "skill": "变1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 16.05, "chr": "zan", "skill": "z12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 16.19, "chr": "漂泊者-衍射", "skill": "a03", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 16.54, "chr": "漂泊者-衍射", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 16.85, "chr": "漂泊者-衍射", "skill": "z21", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 17.16, "chr": "漂泊者-衍射", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 17.25, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 17.65, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 18.24, "chr": "漂泊者-衍射", "skill": "e12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 18.46, "chr": "zan", "skill": "z13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 18.74, "chr": "zan", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 19.27, "chr": "zan", "skill": "延1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 19.27, "chr": "漂泊者-衍射", "skill": "变1", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 20.04, "chr": "fei", "skill": "a14", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 20.51, "chr": "fei", "skill": "a13", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 21.16, "chr": "zan", "skill": "z12", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 21.5, "chr": "漂泊者-衍射", "skill": "q", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 21.5, "chr": "漂泊者-衍射", "skill": "r1", "mult": null, "times": 1, "res": 0, "note": "实测 51309"},
    {"t": 21.69, "chr": "漂泊者-衍射", "skill": "z01", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 22.25, "chr": "漂泊者-衍射", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 22.99, "chr": "漂泊者-衍射", "skill": "z21", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 23.19, "chr": "漂泊者-衍射", "skill": "e11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 23.26, "chr": "zan", "skill": "z13", "mult": null, "times": 1, "res": 0, "note": "实测 164114"},
    {"t": 23.37, "chr": "zan", "skill": "z11", "mult": null, "times": 1, "res": 0, "note": ""},
    {"t": 23.93, "chr": "zan", "skill": "z12", "mult": null, "times": 1, "res": 0, "note": "实测 63689+14559"},
    {"t": 24.9, "chr": "zan", "skill": "r11", "mult": null, "times": 1, "res": 0, "note": "实测 113153"},
  ],
};

// ============================================================
// ★ v421 迁移批 4-7：**方案表 `PLANS` + 默认队伍 `TEAM`**（原来写在 `鸣潮伤害模拟器.html` 8233/2121 行）
// ------------------------------------------------------------
// 一张方案 = 元数据（id / 显示名 / 三人队伍）+ **轴从哪来**（`axisFrom` = 指向上面的预设轴键）
//   + 各自的声骸快照（`echo`，老存档里通常为 null）。
//
// `axisFrom` 的口径 = 「默认轴跟着预设轴走」：
//   · 引擎读档/启动时 `PLANS[i].axis = DATA_PRESET_AXES[axisFrom].map(r => ({...r}))`
//     —— 与迁前 `DEFAULT_AXIS_JIN.map(...)` / `AXIS_ZANFEI.map(...)` **同一件事、同一份行**；
//     所以改 `DATA_PRESET_AXES.jin` 立刻反映到「今折守」方案（改数据即生效，不用再动本文件）。
//   · 用户在界面上「💾 保存当前(轴+声骸)」之后，这一条方案的 `axis` 变成**数组**（轴被固化进方案）；
//     此时引擎优先用 `axis`，`axisFrom` 留作溯源 —— 两写法都支持，所以「保存 → 重新加载」不丢轴。
//
// ⚠ `DATA_TEAM` 只是**启动默认值**：引擎 `const TEAM = Object.assign({}, window.DATA_TEAM || {})`
//   拷贝一份再用，界面切槽/切方案改的是引擎里的那份，不会回写本表（要改默认队伍就改这里）。
// ⚠ 方案顺序 = 界面下拉顺序（第一个是**默认打开**的方案由引擎的 `CUR_PLAN` 决定，不在数据里）。
window.DATA_TEAM = { main: "zan", sub1: "shou", sub2: "fei" };

window.DATA_PLANS = [
  {
    id: "plan_jin", name: "今折守（今汐主C）", team: { main: "jin", sub1: "shou", sub2: "zhe" },
    axisFrom: "jin", echo: null
  },
  {
    id: "plan_zanfei", name: "赞菲光（帧轴实测）", team: { main: "zan", sub1: "fei", sub2: "漂泊者-衍射" },
    axisFrom: "zanfei", echo: null
  }
];
