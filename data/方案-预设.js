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
//
// ★ 参考轴批（2026-12-05 · Wu 新校验的两条轴）：本文件除两条预设之外，另存**两条参考轴**与对应**隐藏方案**
//   —— 以后机制批回归拿它们当「长轴对照」，不替换预设、不改预设 KPI。
//   · `zanfei50_ref`（139 行 / 末行 **54.49 秒**）＝ 存档「01赞菲光-冒烟轴-粗校」（`presetId: plan_zanfei`）；
//   · `jin60_ref`（112 行 / 末行 **61.3 秒**）＝ 存档「01今折守-双喷轴」（`presetId: plan_jin`）。
//   来源 = `ui-v2\.workspace\workspace.json`（version **417**，2026-12-04T17:27:51Z）里的 `input.rows`，
//   按磁盘内容**逐行逐字段原样提取**（含赞菲光那 19 行的 `spend`；行序 = 存档行序），不是手抄。
//   ★ 隐藏方案（`hidden:true`）的三条口径：
//     ① 界面「配队方案」下拉与 `ui-v2` 的 `catalog().presets` 都过滤 `hidden` ⇒ 用户可见方案列表**一位不变**；
//     ② 引擎 `applyPlan(id)` / `_scripts\baseline-gen.mjs` 的 `PLANS` / `baseline-run` 的 plan 卡**照常可调用**；
//     ③ 它们**不是** C5 双基线 —— 卡上的 `authoritative` / `verifyNote` 由生成器逐条给，不写「必须与 C5 一致」。
//     ④ `echo` 应用语义（lane-z / C661）：`null` 或缺省 = 当前队三人回到仓库启动默认；对象 = 先复位当前队，
//        再覆盖快照。角色值含 `slots` 或旧 `c1a/subsEcho` 字段视为完整快照；只有少数字段时合并到默认。
//   面板/配装按存档 `input.loadout` 冻成 `echo` 快照（赞菲光只有「漂泊者-衍射 chain 6」一处覆盖，其余取当时的
//   引擎默认配置；今折守三人整槽按存档）⇒ 参考轴只跟**机制**漂，不跟默认配装漂。
//   存档里的 `critMode: "expect"` / `axisInputs`（4/1/-1/0/100/0）/ `target`（异相·炉芯机骸 · 怒涛级 · 4C · 无血条）
//   全部等于引擎默认口径（`CRIT_MODE` 默认 expect、`DATA_AXIS_FIELDS._axis` 的 def、`targetDefaults()` 同四字段），
//   所以不需要在方案里再存一份；C641 逐项守着这条前提。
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

  // ============================================================
  // ★ 参考轴（2026-12-05）：Wu 新校验的两条长轴 —— 行序 / 字段 / 时间全部照存档
  //   来源 `ui-v2\.workspace\workspace.json` v417 的 `input.rows`（提法见文件头）
  //   ① zanfei50_ref = 139 行，首行 0.18 秒、末行 54.49 秒（「01赞菲光-冒烟轴-粗校」）
  //   ② jin60_ref    = 112 行，首行 0 秒、末行 61.3 秒（「01今折守-双喷轴」）
  //   ⚠ 不替换 `jin` / `zanfei`：预设轴那两条是 C5 双基线的口径来源，本块只是**增量参考**。
  // ============================================================
  zanfei50_ref: [
    {"t":0.18,"chr":"fei","skill":"e11","mult":null,"times":1,"res":0,"note":"实测 25636"},
    {"t":0.18,"chr":"fei","skill":"r1","mult":null,"times":1,"res":0,"note":"实测 15900b"},
    {"t":0.21,"chr":"fei","skill":"q","mult":null,"times":1,"res":0,"note":"实测 15419"},
    {"t":0.88,"chr":"fei","skill":"a12","mult":null,"times":1,"res":0,"note":"实测 3942"},
    {"t":0.88,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":"实测 2436"},
    {"t":0.96,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":0.96,"chr":"漂泊者-衍射","skill":"r1","mult":null,"times":1,"res":0,"note":"实测 52424+9404b"},
    {"t":1.01,"chr":"漂泊者-衍射","skill":"q","mult":null,"times":1,"res":0,"note":"实测 523b"},
    {"t":1.42,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":""},
    {"t":1.83,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":1.83,"chr":"zan","skill":"e01","mult":null,"times":1,"res":0,"note":""},
    {"t":2.25,"chr":"漂泊者-衍射","skill":"a02","mult":null,"times":1,"res":0,"note":""},
    {"t":2.57,"chr":"zan","skill":"a3","mult":null,"times":1,"res":0,"note":""},
    {"t":2.99,"chr":"漂泊者-衍射","skill":"a03","mult":null,"times":1,"res":0,"note":""},
    {"t":3.09,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":""},
    {"t":3.73,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":4.26,"chr":"zan","skill":"a4","mult":null,"times":1,"res":0,"note":""},
    {"t":4.44,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0,"note":""},
    {"t":4.83,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0,"note":""},
    {"t":5.09,"chr":"漂泊者-衍射","skill":"a11","mult":null,"times":1,"res":0,"note":""},
    {"t":5.13,"chr":"漂泊者-衍射","skill":"a12","mult":null,"times":1,"res":0,"note":""},
    {"t":5.4,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":""},
    {"t":5.76,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":6.28,"chr":"zan","skill":"e11","mult":null,"times":1,"res":0,"note":""},
    {"t":6.57,"chr":"漂泊者-衍射","skill":"a02","mult":null,"times":1,"res":0,"note":""},
    {"t":6.82,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":""},
    {"t":7.5,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":7.86,"chr":"fei","skill":"延1","mult":null,"times":1,"res":0,"note":""},
    {"t":7.86,"chr":"zan","skill":"变1","mult":null,"times":1,"res":0,"note":""},
    {"t":9.13,"chr":"zan","skill":"q","mult":null,"times":1,"res":0,"note":""},
    {"t":9.13,"chr":"zan","skill":"r01","mult":null,"times":1,"res":0,"note":"实测 40043"},
    {"t":9.24,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"note":"","spend":10},
    {"t":10.09,"chr":"漂泊者-衍射","skill":"谐1","mult":null,"times":1,"res":0,"note":""},
    {"t":10.12,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"note":"","spend":20},
    {"t":11.23,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0,"note":""},
    {"t":11.5,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0,"note":""},
    {"t":12.93,"chr":"fei","skill":"z21","mult":null,"times":1,"res":0,"note":""},
    {"t":13.25,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0,"note":""},
    {"t":13.76,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"note":"","spend":10},
    {"t":14.31,"chr":"漂泊者-衍射","skill":"a02","mult":null,"times":1,"res":0,"note":""},
    {"t":14.54,"chr":"fei","skill":"变1","mult":null,"times":1,"res":0,"note":""},
    {"t":16.05,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"note":"","spend":20},
    {"t":16.19,"chr":"漂泊者-衍射","skill":"a03","mult":null,"times":1,"res":0,"note":""},
    {"t":16.54,"chr":"漂泊者-衍射","skill":"z11","mult":null,"times":1,"res":0,"note":""},
    {"t":16.85,"chr":"漂泊者-衍射","skill":"z21","mult":null,"times":1,"res":0,"note":""},
    {"t":17.16,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0,"note":""},
    {"t":17.25,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0,"note":""},
    {"t":17.65,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0,"note":""},
    {"t":18.24,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0,"note":""},
    {"t":18.46,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0,"note":""},
    {"t":18.74,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"note":"","spend":10},
    {"t":19.27,"chr":"zan","skill":"延1","mult":null,"times":1,"res":0,"note":""},
    {"t":19.27,"chr":"漂泊者-衍射","skill":"变1","mult":null,"times":1,"res":0,"note":""},
    {"t":20.51,"chr":"fei","skill":"z21","mult":null,"times":1,"res":0,"note":""},
    {"t":21.16,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"note":"","spend":20},
    {"t":21.5,"chr":"漂泊者-衍射","skill":"q","mult":null,"times":1,"res":0,"note":""},
    {"t":21.5,"chr":"漂泊者-衍射","skill":"r1","mult":null,"times":1,"res":0,"note":"实测 51309"},
    {"t":21.69,"chr":"漂泊者-衍射","skill":"z01","mult":null,"times":1,"res":0,"note":""},
    {"t":22.25,"chr":"漂泊者-衍射","skill":"z11","mult":null,"times":1,"res":0,"note":""},
    {"t":22.99,"chr":"漂泊者-衍射","skill":"z21","mult":null,"times":1,"res":0,"note":""},
    {"t":23.19,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0,"note":""},
    {"t":23.26,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0,"note":"实测 164114"},
    {"t":23.37,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"note":"","spend":10},
    {"t":23.93,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"note":"实测 63689+14559","spend":20},
    {"t":24.9,"chr":"zan","skill":"r11","mult":null,"times":1,"res":0,"note":"实测 113153"},
    {"t":25,"chr":"zan","skill":"e01","mult":null,"times":1,"res":0},
    {"t":25.5,"chr":"fei","skill":"e11","mult":null,"times":1,"res":0},
    {"t":25.6,"chr":"fei","skill":"r1","mult":null,"times":1,"res":0},
    {"t":25.8,"chr":"zan","skill":"a3","mult":null,"times":1,"res":0},
    {"t":25.9,"chr":"zan","skill":"a4","mult":null,"times":1,"res":0},
    {"t":26.2,"chr":"zan","skill":"a5","mult":null,"times":1,"res":0},
    {"t":26.5,"chr":"zan","skill":"e11","mult":null,"times":1,"res":0},
    {"t":27,"chr":"漂泊者-衍射","skill":"z11","mult":null,"times":1,"res":0},
    {"t":28.3,"chr":"漂泊者-衍射","skill":"z21","mult":null,"times":1,"res":0},
    {"t":28.4,"chr":"漂泊者-衍射","skill":"延1","mult":null,"times":1,"res":0},
    {"t":28.41,"chr":"zan","skill":"变1","mult":null,"times":1,"res":0},
    {"t":29.91,"chr":"zan","skill":"e01","mult":null,"times":1,"res":0},
    {"t":30.2,"chr":"漂泊者-衍射","skill":"谐1","mult":null,"times":1,"res":0},
    {"t":30.3,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0},
    {"t":30.7,"chr":"zan","skill":"a3","mult":null,"times":1,"res":0},
    {"t":31.4,"chr":"zan","skill":"e11","mult":null,"times":1,"res":0},
    {"t":31.5,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0},
    {"t":31.6,"chr":"漂泊者-衍射","skill":"a11","mult":null,"times":1,"res":0},
    {"t":31.7,"chr":"漂泊者-衍射","skill":"a12","mult":null,"times":1,"res":0},
    {"t":32.2,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0},
    {"t":32.9,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0},
    {"t":33,"chr":"fei","skill":"延1","mult":null,"times":1,"res":0},
    {"t":33.1,"chr":"zan","skill":"变1","mult":null,"times":1,"res":0},
    {"t":33.6,"chr":"zan","skill":"q","mult":null,"times":1,"res":0},
    {"t":34.3,"chr":"zan","skill":"r01","mult":null,"times":1,"res":0},
    {"t":34.5,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":35,"chr":"zan","skill":"延1","mult":null,"times":1,"res":0},
    {"t":35.1,"chr":"漂泊者-衍射","skill":"变1","mult":null,"times":1,"res":0},
    {"t":36.3,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0},
    {"t":36.36,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"spend":20},
    {"t":36.86,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0},
    {"t":37.36,"chr":"漂泊者-衍射","skill":"a11","mult":null,"times":1,"res":0},
    {"t":37.86,"chr":"漂泊者-衍射","skill":"a12","mult":null,"times":1,"res":0},
    {"t":38.36,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"spend":20},
    {"t":38.86,"chr":"漂泊者-衍射","skill":"z01","mult":null,"times":1,"res":0},
    {"t":38.9,"chr":"漂泊者-衍射","skill":"z11","mult":null,"times":1,"res":0},
    {"t":38.99,"chr":"漂泊者-衍射","skill":"z21","mult":null,"times":1,"res":0},
    {"t":39.5,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0},
    {"t":39.74,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":40.24,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"spend":20},
    {"t":40.74,"chr":"fei","skill":"z21","mult":null,"times":1,"res":0},
    {"t":41.24,"chr":"漂泊者-衍射","skill":"a02","mult":null,"times":1,"res":0},
    {"t":41.74,"chr":"漂泊者-衍射","skill":"q","mult":null,"times":1,"res":0},
    {"t":41.8,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0},
    {"t":42.3,"chr":"fei","skill":"a13","mult":null,"times":1,"res":0},
    {"t":42.8,"chr":"fei","skill":"a14","mult":null,"times":1,"res":0},
    {"t":42.9,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0},
    {"t":42.99,"chr":"漂泊者-衍射","skill":"延1","mult":null,"times":1,"res":0},
    {"t":43.1,"chr":"fei","skill":"变1","mult":null,"times":1,"res":0},
    {"t":44.3,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0},
    {"t":45.3,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":45.7,"chr":"漂泊者-衍射","skill":"r1","mult":null,"times":1,"res":0},
    {"t":45.8,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"spend":20},
    {"t":45.9,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0},
    {"t":46.4,"chr":"fei","skill":"z21","mult":null,"times":1,"res":0},
    {"t":46.5,"chr":"漂泊者-衍射","skill":"z01","mult":null,"times":1,"res":0},
    {"t":47,"chr":"漂泊者-衍射","skill":"z11","mult":null,"times":1,"res":0},
    {"t":47.5,"chr":"漂泊者-衍射","skill":"z21","mult":null,"times":1,"res":0},
    {"t":47.67,"chr":"漂泊者-衍射","skill":"谐1","mult":null,"times":1,"res":0},
    {"t":47.74,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":48.24,"chr":"zan","skill":"z12","mult":null,"times":1,"res":0,"spend":20},
    {"t":48.74,"chr":"漂泊者-衍射","skill":"e11","mult":null,"times":1,"res":0},
    {"t":49.24,"chr":"漂泊者-衍射","skill":"e12","mult":null,"times":1,"res":0},
    {"t":49.74,"chr":"zan","skill":"z13","mult":null,"times":1,"res":0},
    {"t":50.8,"chr":"fei","skill":"e01","mult":null,"times":1,"res":0},
    {"t":51.3,"chr":"漂泊者-衍射","skill":"a02","mult":null,"times":1,"res":0},
    {"t":51.8,"chr":"fei","skill":"e11","mult":null,"times":1,"res":0},
    {"t":52.3,"chr":"fei","skill":"r1","mult":null,"times":1,"res":0},
    {"t":52.8,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":53.3,"chr":"zan","skill":"z11","mult":null,"times":1,"res":0,"spend":10},
    {"t":53.8,"chr":"zan","skill":"r01","mult":null,"times":1,"res":0},
    {"t":53.81,"chr":"zan","skill":"e01","mult":null,"times":1,"res":0},
    {"t":53.99,"chr":"zan","skill":"延1","mult":null,"times":1,"res":0},
    {"t":54.49,"chr":"漂泊者-衍射","skill":"变1","mult":null,"times":1,"res":0},
  ],
  jin60_ref: [
    {"t":0,"chr":"shou","skill":"e01","mult":null,"times":1,"res":0},
    {"t":0.5,"chr":"jin","skill":"a2","mult":null,"times":1,"res":0},
    {"t":1,"chr":"jin","skill":"a3","mult":null,"times":1,"res":0},
    {"t":1.5,"chr":"jin","skill":"a4","mult":null,"times":1,"res":0},
    {"t":2,"chr":"jin","skill":"e11","mult":null,"times":1,"res":0},
    {"t":3.3,"chr":"jin","skill":"r1","mult":null,"times":1,"res":0},
    {"t":3.3,"chr":"jin","skill":"e21","mult":null,"times":1,"res":0},
    {"t":3,"chr":"jin","skill":"e21","mult":null,"times":1,"res":0},
    {"t":3.5,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":4,"chr":"jin","skill":"e23","mult":null,"times":1,"res":0},
    {"t":4.5,"chr":"jin","skill":"e31","mult":null,"times":1,"res":0},
    {"t":5,"chr":"zhe","skill":"a01","mult":null,"times":1,"res":0},
    {"t":5.5,"chr":"zhe","skill":"a02","mult":null,"times":1,"res":0},
    {"t":6,"chr":"zhe","skill":"a03","mult":null,"times":1,"res":0},
    {"t":6.5,"chr":"shou","skill":"a2","mult":null,"times":1,"res":0},
    {"t":7,"chr":"jin","skill":"e24","mult":null,"times":1,"res":0},
    {"t":7.5,"chr":"jin","skill":"e41","mult":null,"times":1,"res":0},
    {"t":8,"chr":"jin","skill":"e42","mult":null,"times":1,"res":0},
    {"t":8.5,"chr":"jin","skill":"z1","mult":null,"times":1,"res":0},
    {"t":8.51,"chr":"jin","skill":"延1","mult":null,"times":1,"res":0},
    {"t":9.01,"chr":"shou","skill":"e41","mult":null,"times":1,"res":0},
    {"t":9.51,"chr":"shou","skill":"a1","mult":null,"times":1,"res":0},
    {"t":10.01,"chr":"shou","skill":"a2","mult":null,"times":1,"res":0},
    {"t":10.51,"chr":"shou","skill":"a3","mult":null,"times":1,"res":0},
    {"t":11.01,"chr":"jin","skill":"z1","mult":null,"times":1,"res":0},
    {"t":11.51,"chr":"shou","skill":"a2","mult":null,"times":1,"res":0},
    {"t":12.01,"chr":"shou","skill":"z1","mult":null,"times":1,"res":0},
    {"t":13,"chr":"shou","skill":"r01","mult":null,"times":1,"res":0},
    {"t":13.5,"chr":"shou","skill":"延1","mult":null,"times":1,"res":0},
    {"t":14,"chr":"jin","skill":"变1","mult":null,"times":1,"res":0},
    {"t":14.5,"chr":"jin","skill":"e11","mult":null,"times":1,"res":0},
    {"t":15,"chr":"jin","skill":"延1","mult":null,"times":1,"res":0},
    {"t":15.5,"chr":"zhe","skill":"变1","mult":null,"times":1,"res":0},
    {"t":16,"chr":"zhe","skill":"r1","mult":null,"times":1,"res":0},
    {"t":16.5,"chr":"zhe","skill":"e01","mult":null,"times":1,"res":0},
    {"t":17,"chr":"zhe","skill":"z11","mult":null,"times":1,"res":0},
    {"t":17.5,"chr":"shou","skill":"e01","mult":null,"times":1,"res":0},
    {"t":18,"chr":"shou","skill":"q","mult":null,"times":1,"res":0},
    {"t":18.5,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":19,"chr":"jin","skill":"e23","mult":null,"times":1,"res":0},
    {"t":20,"chr":"jin","skill":"e31","mult":null,"times":1,"res":0},
    {"t":20.5,"chr":"zhe","skill":"e11","mult":null,"times":1,"res":0},
    {"t":21,"chr":"zhe","skill":"e11","mult":null,"times":1,"res":0},
    {"t":21.5,"chr":"zhe","skill":"e21","mult":null,"times":1,"res":0},
    {"t":22,"chr":"zhe","skill":"q","mult":null,"times":1,"res":0},
    {"t":22.01,"chr":"zhe","skill":"延1","mult":null,"times":1,"res":0},
    {"t":22.51,"chr":"jin","skill":"变1","mult":null,"times":1,"res":0},
    {"t":23.01,"chr":"jin","skill":"q","mult":null,"times":1,"res":0},
    {"t":23.51,"chr":"jin","skill":"谐1","mult":null,"times":1,"res":0},
    {"t":23.55,"chr":"jin","skill":"e41","mult":null,"times":1,"res":0},
    {"t":23.61,"chr":"jin","skill":"e42","mult":null,"times":1,"res":0},
    {"t":24.11,"chr":"jin","skill":"a1","mult":null,"times":1,"res":0},
    {"t":24.61,"chr":"jin","skill":"a2","mult":null,"times":1,"res":0},
    {"t":25.11,"chr":"jin","skill":"a3","mult":null,"times":1,"res":0},
    {"t":25.61,"chr":"jin","skill":"a4","mult":null,"times":1,"res":0},
    {"t":26.51,"chr":"jin","skill":"e11","mult":null,"times":1,"res":0},
    {"t":27.41,"chr":"jin","skill":"e21","mult":null,"times":1,"res":0},
    {"t":28.11,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":28.91,"chr":"jin","skill":"r1","mult":null,"times":1,"res":0},
    {"t":29.8,"chr":"jin","skill":"e21","mult":null,"times":1,"res":0},
    {"t":30.7,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":31.6,"chr":"jin","skill":"e31","mult":null,"times":1,"res":0},
    {"t":32.5,"chr":"jin","skill":"e23","mult":null,"times":1,"res":0},
    {"t":33.4,"chr":"jin","skill":"e24","mult":null,"times":1,"res":0},
    {"t":33.9,"chr":"jin","skill":"e41","mult":null,"times":1,"res":0},
    {"t":33.9,"chr":"jin","skill":"e42","mult":null,"times":1,"res":0},
    {"t":34.8,"chr":"jin","skill":"变1","mult":null,"times":1,"res":0},
    {"t":35.7,"chr":"shou","skill":"延1","mult":null,"times":1,"res":0},
    {"t":36.2,"chr":"shou","skill":"a1","mult":null,"times":1,"res":0},
    {"t":36.7,"chr":"shou","skill":"a2","mult":null,"times":1,"res":0},
    {"t":37.2,"chr":"shou","skill":"a3","mult":null,"times":1,"res":0},
    {"t":37.7,"chr":"zhe","skill":"a01","mult":null,"times":1,"res":0},
    {"t":38.2,"chr":"zhe","skill":"a02","mult":null,"times":1,"res":0},
    {"t":38.7,"chr":"zhe","skill":"a03","mult":null,"times":1,"res":0},
    {"t":39.2,"chr":"shou","skill":"z1","mult":null,"times":1,"res":0},
    {"t":39.7,"chr":"shou","skill":"r01","mult":null,"times":1,"res":0},
    {"t":40.2,"chr":"zhe","skill":"延1","mult":null,"times":1,"res":0},
    {"t":40.7,"chr":"jin","skill":"变1","mult":null,"times":1,"res":0},
    {"t":41.2,"chr":"jin","skill":"e11","mult":null,"times":1,"res":0},
    {"t":41.7,"chr":"jin","skill":"延1","mult":null,"times":1,"res":0},
    {"t":42.2,"chr":"zhe","skill":"变1","mult":null,"times":1,"res":0},
    {"t":42.7,"chr":"zhe","skill":"r1","mult":null,"times":1,"res":0},
    {"t":43.2,"chr":"zhe","skill":"e01","mult":null,"times":1,"res":0},
    {"t":43.7,"chr":"zhe","skill":"z11","mult":null,"times":1,"res":0},
    {"t":44.5,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":45.2,"chr":"jin","skill":"e23","mult":null,"times":1,"res":0},
    {"t":45.7,"chr":"jin","skill":"e31","mult":null,"times":1,"res":0},
    {"t":46.2,"chr":"jin","skill":"e24","mult":null,"times":1,"res":0},
    {"t":46.7,"chr":"zhe","skill":"e11","mult":null,"times":1,"res":0},
    {"t":47.2,"chr":"zhe","skill":"e11","mult":null,"times":1,"res":0},
    {"t":48.1,"chr":"zhe","skill":"e21","mult":null,"times":1,"res":0},
    {"t":49.05,"chr":"zhe","skill":"q","mult":null,"times":1,"res":0},
    {"t":49.05,"chr":"zhe","skill":"延1","mult":null,"times":1,"res":0},
    {"t":49.55,"chr":"jin","skill":"变1","mult":null,"times":1,"res":0},
    {"t":49.56,"chr":"jin","skill":"q","mult":null,"times":1,"res":0},
    {"t":50.01,"chr":"jin","skill":"e41","mult":null,"times":1,"res":0},
    {"t":50.51,"chr":"jin","skill":"e42","mult":null,"times":1,"res":0},
    {"t":51.01,"chr":"jin","skill":"a1","mult":null,"times":1,"res":0},
    {"t":51.51,"chr":"jin","skill":"a2","mult":null,"times":1,"res":0},
    {"t":52.01,"chr":"jin","skill":"a3","mult":null,"times":1,"res":0},
    {"t":52.51,"chr":"jin","skill":"a4","mult":null,"times":1,"res":0},
    {"t":53.01,"chr":"jin","skill":"谐1","mult":null,"times":1,"res":0},
    {"t":53.91,"chr":"jin","skill":"e11","mult":null,"times":1,"res":0},
    {"t":54.91,"chr":"jin","skill":"e21","mult":null,"times":1,"res":0},
    {"t":55.41,"chr":"jin","skill":"e22","mult":null,"times":1,"res":0},
    {"t":56.91,"chr":"jin","skill":"e23","mult":null,"times":1,"res":0},
    {"t":58.41,"chr":"jin","skill":"e24","mult":null,"times":1,"res":0},
    {"t":59.99,"chr":"jin","skill":"r1","mult":null,"times":1,"res":0},
    {"t":60.05,"chr":"jin","skill":"e41","mult":null,"times":1,"res":0},
    {"t":60.3,"chr":"jin","skill":"e42","mult":null,"times":1,"res":0},
    {"t":60.8,"chr":"jin","skill":"延1","mult":null,"times":1,"res":0},
    {"t":61.3,"chr":"shou","skill":"r1","mult":null,"times":1,"res":0},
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
  },
  // ★ 参考轴批（2026-12-05）：**隐藏**参考方案 —— `hidden:true` 只挡界面下拉（原版 `renderPlanBar` 与
  //   `ui-v2` 的 `catalog().presets` 各自过滤），引擎与基准体系照常按 id 调用；
  //   `echo` = 存档 `input.loadout` 冻成的面板快照（见文件头「隐藏方案」三条口径）。
  {
    id: "plan_zanfei_50s_ref", name: "参考·赞菲光 54.49s 轴", team: { main: "zan", sub1: "fei", sub2: "漂泊者-衍射" },
    axisFrom: "zanfei50_ref",
    hidden: true,
    echo: {"漂泊者-衍射":{"set":"yongzhu","slots":[{"star":4,"main":"暴击伤害","subs":[{"k":"暴击率","t":3},{"k":"攻击%","t":4},{"k":"共鸣解放增伤","t":5},{"k":"防御%","t":3},{"k":"暴击伤害","t":6}]},{"star":3,"main":"衍射增伤","subs":[{"k":"攻击%","t":6},{"k":"共鸣技能增伤","t":4},{"k":"暴击率","t":8},{"k":"暴击伤害","t":5},{"k":"攻击固定","t":3}]},{"star":3,"main":"衍射增伤","subs":[{"k":"共鸣技能增伤","t":5},{"k":"暴击率","t":3},{"k":"防御%","t":5},{"k":"暴击伤害","t":5},{"k":"共鸣解放增伤","t":5}]},{"star":1,"main":"攻击%","subs":[{"k":"攻击固定","t":3},{"k":"攻击%","t":5},{"k":"暴击率","t":8},{"k":"暴击伤害","t":3},{"k":"共鸣技能增伤","t":6}]},{"star":1,"main":"攻击%","subs":[{"k":"攻击%","t":5},{"k":"生命固定","t":4},{"k":"暴击率","t":3},{"k":"暴击伤害","t":7},{"k":"攻击固定","t":1}]}],"fixedAtk":true,"weaponName":"千古洑流","weapon":5,"echo4c":true,"chain":6,"harmBoost":10,"jxLayers":0,"harmCount":0}}
  },
  {
    id: "plan_jin_60s_ref", name: "参考·今折守 61.30s 轴", team: { main: "jin", sub1: "shou", sub2: "zhe" },
    axisFrom: "jin60_ref",
    hidden: true,
    echo: {"jin":{"set":"fuxing","slots":[{"star":1,"main":"攻击%","subs":["暴击率","暴击伤害","攻击%","共鸣技能增伤","攻击固定"]},{"star":1,"main":"攻击%","subs":["暴击率","暴击伤害","攻击%","共鸣技能增伤"]},{"star":3,"main":"攻击%","subs":["暴击率","暴击伤害","共鸣技能增伤","攻击%"]},{"star":3,"main":"衍射增伤","subs":["暴击率","暴击伤害","共鸣技能增伤","攻击%"]},{"star":4,"main":"暴击伤害","subs":["暴击率","暴击伤害","共鸣技能增伤","攻击%"]}],"fixedAtk":true,"weapon":1,"echo4c":true,"chain":0,"subTier":5},"shou":{"set":"yinshi","slots":[{"star":1,"main":"生命%","subs":["共鸣效率","生命%","生命固定","暴击伤害"]},{"star":1,"main":"生命%","subs":["共鸣效率","生命%","生命固定","暴击伤害"]},{"star":3,"main":"共鸣效率","subs":["生命%","共鸣效率","暴击伤害"]},{"star":3,"main":"共鸣效率","subs":["生命%","共鸣效率","暴击伤害"]},{"star":4,"main":"生命%","subs":["共鸣效率","生命%","暴击伤害"]}],"fixedAtk":true,"weapon":1,"echo4c":true,"chain":0,"subTier":4},"zhe":{"set":"gtgzzq","slots":[{"star":1,"main":"攻击%","subs":["暴击率","暴击伤害","普攻增伤"]},{"star":1,"main":"攻击%","subs":["暴击率","攻击%","普攻增伤","暴击伤害"]},{"star":3,"main":"攻击%","subs":["暴击伤害","攻击%","普攻增伤","暴击率"]},{"star":3,"main":"冷凝增伤","subs":["暴击率","普攻增伤","暴击伤害"]},{"star":4,"main":"暴击率","subs":["暴击伤害","普攻增伤","暴击率"]}],"fixedAtk":true,"weapon":1,"echo4c":true,"chain":0,"subTier":4,"first4c":"梦魇·辉萤军势"}}
  },
];

// ============================================================
// ★ UI 轴库分类与备注（2026-12-15）：Vue 端下拉只展示三类 —— 已核验轴 / 待核验轴 / 自建轴。
//   · 旧预设 plan_jin / plan_zanfei 仍保留在 DATA_PLANS，供机制基线 / 旧存档回溯使用，但不再进入 UI 下拉；
//   · 已核验轴（verified）沿用 DATA_PLANS 的隐藏参考方案（引擎 applyPlan 带出轴 + echo 配装快照）；
//   · 待核验轴（pending）直接带完整 input 快照（轴行 + 配装 + 技能帧表覆盖），不改 PLANS 基准体系；
//   · note 为展示用说明，可写可不写；自建方案的 note 存在 workspace/导出 JSON，不写进 DATA_PLANS。
// ============================================================
window.DATA_UI_AXES = {
  "default": "plan_jin_60s_ref",
  "presets": [
    {
      "id": "plan_zanfei_50s_ref",
      "name": "01赞菲光-冒烟轴-粗校",
      "category": "verified",
      "note": "已核验轴 · 139 行 · 末行 54.49 秒 · 来源存档「01赞菲光-冒烟轴-粗校」逐行提取。"
    },
    {
      "id": "plan_jin_60s_ref",
      "name": "01今折守-双喷轴",
      "category": "verified",
      "note": "已核验轴 · 112 行 · 末行 61.30 秒 · 来源存档「01今折守-双喷轴」逐行提取。"
    },
    {
      "id": "plan_feiluosui_pending",
      "name": "01绯洛穗-冒烟",
      "category": "pending",
      "note": "待核验轴 · 69 行 · 末行 35.17 秒 · 来源本地存档「01绯洛穗-冒烟」，配装与技能帧表覆盖一并固化。",
      "input": {
        "version": 1,
        "presetId": "plan_jin",
        "rows": [
          {
            "t": 0.47999999999998977,
            "chr": "穗穗",
            "skill": "a01",
            "mult": null,
            "note": ""
          },
          {
            "t": 0.7999999999999972,
            "chr": "穗穗",
            "skill": "a02",
            "mult": null,
            "note": ""
          },
          {
            "t": 0.7999999999999972,
            "chr": "绯雪",
            "skill": "a02",
            "mult": null,
            "times": 1,
            "res": 0,
            "segPlan": {
              "at": "last"
            },
            "switchPolicy": {
              "mode": "none"
            }
          },
          {
            "t": 1.4799999999999898,
            "chr": "绯雪",
            "skill": "a03",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 1.5999999999999943,
            "chr": "洛瑟菈",
            "skill": "a02",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 1.7999999999999972,
            "chr": "穗穗",
            "skill": "a03",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 2.740000000000009,
            "chr": "穗穗",
            "skill": "e11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 2.799999999999997,
            "chr": "绯雪",
            "skill": "e01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 3.710000000000008,
            "chr": "绯雪",
            "skill": "a03",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 4.599999999999994,
            "chr": "穗穗",
            "skill": "e21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 5.25,
            "chr": "穗穗",
            "skill": "z1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 5.409999999999997,
            "chr": "绯雪",
            "skill": "z01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.109999999999999,
            "chr": "绯雪",
            "skill": "r01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.25,
            "chr": "绯雪",
            "skill": "e11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.310000000000002,
            "chr": "穗穗",
            "skill": "z1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.469999999999999,
            "chr": "穗穗",
            "skill": "q",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.5,
            "chr": "穗穗",
            "skill": "r1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 7.579999999999998,
            "chr": "穗穗",
            "skill": "延1",
            "mult": null,
            "times": 1,
            "res": 0,
            "flag": false
          },
          {
            "t": 7.599999999999994,
            "chr": "洛瑟菈",
            "skill": "变01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 8.329999999999998,
            "chr": "洛瑟菈",
            "skill": "e01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 9.090000000000003,
            "chr": "洛瑟菈",
            "skill": "e21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 9.59,
            "chr": "洛瑟菈",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 10.180000000000007,
            "chr": "洛瑟菈",
            "skill": "a31",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 10.590000000000003,
            "chr": "洛瑟菈",
            "skill": "a32",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 10.689999999999998,
            "chr": "绯雪",
            "skill": "a12",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 11.25,
            "chr": "绯雪",
            "skill": "a13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 11.509999999999991,
            "chr": "绯雪",
            "skill": "e21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 11.689999999999998,
            "chr": "洛瑟菈",
            "skill": "a33",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 13.689999999999998,
            "chr": "洛瑟菈",
            "skill": "a41",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 15.200000000000003,
            "chr": "洛瑟菈",
            "skill": "延1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 15.200000000000003,
            "chr": "绯雪",
            "skill": "r21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 16.36,
            "chr": "绯雪",
            "skill": "a12",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 16.97999999999999,
            "chr": "绯雪",
            "skill": "a13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 17.680000000000007,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 17.75999999999999,
            "chr": "绯雪",
            "skill": "谐1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 18.810000000000002,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 19.31,
            "chr": "绯雪",
            "skill": "空13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 20.189999999999998,
            "chr": "绯雪",
            "skill": "空13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 20.819999999999993,
            "chr": "绯雪",
            "skill": "a11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 20.819999999999993,
            "chr": "绯雪",
            "skill": "a12",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 21.379999999999995,
            "chr": "绯雪",
            "skill": "a13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 22.28,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 22.409999999999997,
            "chr": "绯雪",
            "skill": "e21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 22.409999999999997,
            "chr": "绯雪",
            "skill": "q",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 22.960000000000008,
            "chr": "绯雪",
            "skill": "z21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 22.97999999999999,
            "chr": "绯雪",
            "skill": "a11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 23.28,
            "chr": "绯雪",
            "skill": "a12",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 23.960000000000008,
            "chr": "绯雪",
            "skill": "a13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 24.629999999999995,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 25.22,
            "chr": "绯雪",
            "skill": "空13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 25.460000000000008,
            "chr": "绯雪",
            "skill": "a11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 25.819999999999993,
            "chr": "绯雪",
            "skill": "a12",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 26.42,
            "chr": "绯雪",
            "skill": "a13",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 27.120000000000005,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 27.840000000000003,
            "chr": "绯雪",
            "skill": "a21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 27.939999999999998,
            "chr": "绯雪",
            "skill": "r11",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 28.069999999999993,
            "chr": "绯雪",
            "skill": "延1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 28.069999999999993,
            "chr": "穗穗",
            "skill": "变1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 29.590000000000003,
            "chr": "穗穗",
            "skill": "z1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 29.64,
            "chr": "绯雪",
            "skill": "a02",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 30.260000000000005,
            "chr": "绯雪",
            "skill": "a03",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 30.379999999999995,
            "chr": "绯雪",
            "skill": "e01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 31.289999999999992,
            "chr": "绯雪",
            "skill": "a03",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 31.840000000000003,
            "chr": "穗穗",
            "skill": "z1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 32.09,
            "chr": "穗穗",
            "skill": "e21",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 32.81,
            "chr": "穗穗",
            "skill": "z1",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 32.91,
            "chr": "绯雪",
            "skill": "z01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 34.67,
            "chr": "绯雪",
            "skill": "r01",
            "mult": null,
            "times": 1,
            "res": 0
          },
          {
            "t": 35.17,
            "chr": "绯雪",
            "skill": "a01",
            "mult": null,
            "times": 1,
            "res": 0
          }
        ],
        "team": {
          "main": "绯雪",
          "sub1": "洛瑟菈",
          "sub2": "穗穗"
        },
        "loadout": {
          "绯雪": {
            "first4c": "共鸣回响·鸣式·虚造神型",
            "slots": [
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 3,
                "main": "冷凝增伤",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "暴击伤害"
                ]
              },
              {
                "star": 3,
                "main": "冷凝增伤",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              },
              {
                "star": 4,
                "main": "暴击伤害",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              }
            ],
            "subTier": 5,
            "fixedAtk": true,
            "echo4c": true,
            "chain": 0
          },
          "洛瑟菈": {
            "first4c": "格洛犸图",
            "mode": "霜渐",
            "slots": [
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              },
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "暴击伤害"
                ]
              },
              {
                "star": 3,
                "main": "冷凝增伤",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              },
              {
                "star": 3,
                "main": "冷凝增伤",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              },
              {
                "star": 4,
                "main": "暴击伤害",
                "subs": [
                  "暴击率",
                  "暴击伤害",
                  "攻击%"
                ]
              }
            ],
            "subTier": 5,
            "fixedAtk": true,
            "echo4c": true
          },
          "穗穗": {
            "set": "ylhc",
            "first4c": "封庭械囿",
            "slots": [
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 1,
                "main": "攻击%",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 3,
                "main": "共鸣效率",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 3,
                "main": "共鸣效率",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "共鸣效率"
                ]
              },
              {
                "star": 4,
                "main": "暴击伤害",
                "subs": [
                  "暴击率",
                  "攻击%",
                  "共鸣效率"
                ]
              }
            ],
            "subTier": 7,
            "fixedAtk": true,
            "echo4c": true
          }
        },
        "skillSegmentOverrides": {
          "绯雪|a02": {
            "segments": {
              "fps": 60,
              "status": "video",
              "calibrated": false,
              "steps": [
                {
                  "id": "s1",
                  "name": "第1段",
                  "hit": 0,
                  "startFrame": 0,
                  "damageFrame": 24,
                  "endFrame": 42,
                  "cancelFromFrame": 24,
                  "cancelToFrame": 42
                }
              ],
              "endFrame": 42,
              "source": "local:frame-editor",
              "note": "新建空白帧表：尚未校准，不会参与计算"
            },
            "updatedAt": 1796834068009
          }
        }
      }
    }
  ]
};
