// _scripts\migrate-fingerprint.mjs —— 声明化迁移的「逐位等价」指纹工具（B0 · v362）
// ---------------------------------------------------------------------------
// 干什么：对指定角色，在同一轴、同一 seed 下分别用
//   legacy on （FEATURES.legacyRoleBranches[角色] = true  → 旧内联分支）
//   legacy off（                                          → data\机制-状态.js + window.Mech 解释器）
// 各跑一遍，取 hits[] 的 sid / dmg / mult / types / castTypes / buffs（含 buffIds）逐行比对，
// 判定阈值 |Δ| < 1e-9。差异 0 行 = 迁移是等价迁移，不是「顺手改了公式」。
//
// 用法（在项目根目录）：
//   node _scripts\migrate-fingerprint.mjs                  # 跑内置的全部样板角色（清宵/炽霞），有差异退出码 1
//   node _scripts\migrate-fingerprint.mjs 清宵              # 只跑一个角色
//   node _scripts\migrate-fingerprint.mjs 清宵 --legacy on  # 只打印 legacy on 的指纹（不比对）
//   node _scripts\migrate-fingerprint.mjs 清宵 --legacy off --json
//   node _scripts\migrate-fingerprint.mjs 清宵 --rows       # 差异为 0 也把每行指纹打出来（贴台账用）
//
// 指纹行格式（| 分隔，dmg/mult 保留 12 位小数）：
//   t|chr|sid|dmg|mult|types|castTypes|buffIds
// 角色汇总还给一个 8 位 FNV-1a 指纹，方便在 机制交流/26-声明化迁移台账.md 里留「迁移前后指纹」。
// ---------------------------------------------------------------------------
import { boot } from "./回归探针.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOL = 1e-9;   // 逐位判定阈值（26 号台账 §1 协议）

// ---------------------------------------------------------------- 轴定义
// 每个角色一条「能覆盖全部声明规则」的轴 + 要跑的链数。chain 会写进 ECHO_CONFIG。
const AXES = {
  清宵: {
    key: "qing",
    chains: [0, 1, 2, 3, 6],
    build: () => [
      ["1.0", "变1"], ["2.0", "e01"], ["3.0", "e11"], ["4.0", "z01"],
      ["5.0", "a01"], ["5.6", "a02"], ["6.4", "a03"], ["7.2", "a04"],
      ["8.0", "a11"], ["8.8", "a12"], ["9.6", "a13"], ["10.4", "a14"],
      ["11.2", "空1"], ["11.9", "空2"], ["12.6", "空3"], ["13.3", "空4"],
      ["14.0", "s01"], ["14.7", "s11"], ["16.0", "z01"], ["17.0", "z11"],
      ["18.0", "r1"], ["19.5", "谐1"], ["21.0", "a01"], ["22.0", "延1"],
      ["23.0", "z01"], ["24.0", "z11"], ["25.0", "q"],
    ],
  },
  炽霞: {
    key: "炽霞",          // ★ 她不在 CHARS 预设里（预设只有 11 个），ensureChar 按中文名注册
    chains: [0, 1, 3, 5, 6],
    build: () => [
      ["1.0", "变1"], ["2.0", "a1"], ["2.6", "a2"], ["3.2", "a3"], ["3.8", "a4"],
      ["4.6", "z1"], ["5.4", "z2"], ["6.2", "e01"], ["7.0", "e11"], ["7.8", "e21"],
      ["9.0", "空1"], ["10.0", "s1"], ["11.0", "e21"], ["12.0", "r1"],
      ["13.0", "谐1"], ["14.0", "q"], ["15.0", "延1"],
    ],
  },
  // ★ 锁暝（v363 B1）：协契那条要给「下一位登场角色」加 buff，单角色轴里没有「下一位」，
  //   所以轴里放一个 心（可响应同奏）当同伴：r01 拿同奏 → 心 变1 响应 → 同奏增益 1 层 → 延1 的协契生效。
  //   两侧（legacy on/off）跑的是同一条轴，心 没有声明 → 她那几行两边必然相同。
  锁暝: {
    key: "锁暝",
    chains: [0, 1, 2, 3, 4, 5, 6],
    rows: () => [
      [1.0, "锁暝", "变1"], [2.0, "锁暝", "e01"], [3.0, "锁暝", "a04"], [3.6, "锁暝", "a05"],
      [4.4, "锁暝", "a08"], [5.2, "锁暝", "e03"], [6.0, "锁暝", "e04"], [7.0, "锁暝", "a10"],
      [7.8, "锁暝", "a11"], [9.0, "锁暝", "r01"],
      [10.0, "心", "变1"],
      [11.0, "锁暝", "延1"], [12.0, "心", "a01"],
      [13.0, "锁暝", "a06"], [14.0, "锁暝", "变2"], [15.0, "锁暝", "r02"], [16.0, "锁暝", "a09"],
    ],
  },
  // ★ 爱弥斯（v365 B3）：要覆盖「震谐轨迹 +10（伙伴处决产生震谐·干涉）」「星屑共振 10 段 + 免消耗」
  //   「轨迹消耗」「即刻响应（轴行资源>0）」。处决要偏谐槽满 → 前面塞 30 段填充。
  爱弥斯: {
    key: "爱弥斯",
    chains: [0, 1, 3, 6],
    // ★ chain 参数：C1「即刻响应下重击暴伤 +300%」是**1 链条款**，所以只在 chain>=1 的轴上把
    //   z02/z12 的「资源」列置 1（= 处于即刻响应）。0 链那趟 res=0，两侧才不会因为
    //   「旧实现 0 链也白拿 +300%」这件事产生差异（那正是 B3 修掉的回归，见 C199）。
    rows: (chain) => {
      const R = (Number(chain) || 0) >= 1 ? 1 : 0;
      const r = [
        [1.0, "爱弥斯", "e01"],                    // 0 层轨迹的基线
        [2.0, "琳奈", "a51"],                      // 附加震谐·偏移（处决才出震谐·干涉）
      ];
      for (let i = 0; i < 30; i++) r.push([2.4 + i * 0.1, "琳奈", "a01"]);   // 填偏谐槽
      r.push(
        [5.6, "琳奈", "谐1"],                      // 处决 → 震谐·干涉 → 爱弥斯轨迹 +10
        [6.4, "爱弥斯", "e11"],                    // 5 段，消耗轨迹
        [7.0, "琳奈", "a51"],
      );
      for (let i = 0; i < 30; i++) r.push([7.2 + i * 0.1, "琳奈", "a01"]);
      r.push(
        [10.4, "琳奈", "谐1"],                     // 再一次 → 轨迹 10
        [11.0, "爱弥斯", "r21"],                   // 星屑共振窗口 + 下次免消耗
        [12.0, "爱弥斯", "e11"],                   // 10 段，轨迹保留
        [13.0, "爱弥斯", "e11"],                   // 5 段，消耗
        [14.0, "爱弥斯", "z02", R],                // 即刻响应（轴行资源 > 0 → 暴伤 +300%；1 链才成立，见 C199）
        [15.0, "爱弥斯", "z12", R],
        [16.0, "爱弥斯", "e21"],
        [17.0, "爱弥斯", "r31"],                   // 终结：同步率/共鸣率清零
        [18.0, "爱弥斯", "变01"],
        [19.0, "爱弥斯", "变11"],
        [20.0, "爱弥斯", "延1"],
        [21.0, "爱弥斯", "q"],
        [45.0, "爱弥斯", "e11"],                   // 跨过 30s 窗口（轨迹/星屑都已过期）
      );
      return r;
    },
  },
  // ★ 陆·赫斯（v365 B3）：终局之释义 1/2/3 层 → r1；黄金裁量（日髓 300）→ 空11/a21；轴行资源 300 那条
  陆·赫斯: {
    key: "陆·赫斯",
    // ★ v365 B3：**6 链不列入等价比对**。C6 的「每层终局之释义使于永冻中释义伤害加成 +40%、上限 120%」
    //   旧实现是「静态 lh_c6_dmg 常驻 +120%」＋「0.40×层 加进倍率区」，与原文（增伤区、按层、上限 120%）两处不符，
    //   B3 已按原文改正（删静态条目、改放增伤区）→ 6 链的 r1 有意不等价（实测 20 行差异、
    //   累计 172120.31(旧) / 177950.55(新)，差异来自 r1 与 r1 之后的 buff 列表），属「修正」不是「迁移」。
    //   0/1/3 链仍要求逐位等价（下表三行差异 0）。6 链的行为由 26 号台账 §5 与 C203 守。
    chains: [0, 1, 3],
    rows: () => [
      [1.0, "陆·赫斯", "变1"], [2.0, "陆·赫斯", "e11"], [3.0, "陆·赫斯", "e21"], [4.0, "陆·赫斯", "e31"],
      [5.0, "陆·赫斯", "空11"], [6.0, "陆·赫斯", "a21"], [7.0, "陆·赫斯", "r1"],
      [8.0, "陆·赫斯", "a11"], [9.0, "陆·赫斯", "变1"], [10.0, "陆·赫斯", "变1"],
      [11.0, "陆·赫斯", "变1"], [12.0, "陆·赫斯", "e31"], [13.0, "陆·赫斯", "空11"],
      [14.0, "陆·赫斯", "a21"], [15.0, "陆·赫斯", "e11"], [16.0, "陆·赫斯", "e21"],
      [17.0, "陆·赫斯", "e31", 300], [18.0, "陆·赫斯", "空11"], [19.0, "陆·赫斯", "a21"],
      [20.0, "陆·赫斯", "r1"], [21.0, "陆·赫斯", "谐1"], [22.0, "陆·赫斯", "q"], [23.0, "陆·赫斯", "延1"],
    ],
  },
  // ★ 莫宁（v365 B3）：静质量能累积 → 位势转换 → 广域观测 → 相对动能 → 反演 → 观测标记 → 处决出干涉标记；
  //   再覆盖「广域里放位势转换被挡」「到点回基准」「基准里放反演被挡」「变1 直接进广域」。
  莫宁: {
    key: "莫宁",
    chains: [0, 2, 6],
    rows: () => {
      const r = [];
      for (let i = 0; i < 10; i++) r.push([1.0 + i * 0.2, "莫宁", "a01"]);      // 静质量能累积（每段 +10）
      r.push([3.2, "莫宁", "z11"]);                                            // 位势转换 → 广域
      r.push([3.6, "莫宁", "a11"], [3.8, "莫宁", "a12"], [4.0, "莫宁", "a13"],
        [4.2, "莫宁", "s11"], [4.4, "莫宁", "e11"]);                            // 相对动能 50
      r.push([4.6, "莫宁", "a11"], [4.8, "莫宁", "a12"], [5.0, "莫宁", "a13"],
        [5.2, "莫宁", "s11"], [5.4, "莫宁", "e11"]);                            // 相对动能 100
      r.push([5.6, "莫宁", "z21"]);                                            // 反演 → 观测标记
      for (let i = 0; i < 20; i++) r.push([6.0 + i * 0.15, "莫宁", "a11"]);     // 填偏谐槽（谐振场 +50%）
      r.push([9.2, "莫宁", "谐1"]);                                            // 处决（带观测标记 → 干涉标记）
      r.push([9.6, "莫宁", "z11"],                                             // 广域里放位势转换 → 挡
        [10.0, "莫宁", "r01"], [10.4, "莫宁", "r11"],
        [11.0, "莫宁", "延1"],
        [40.0, "莫宁", "a11"],                                                // 30s 窗口已过 → 回基准
        [41.0, "莫宁", "z21"],                                                // 基准里放反演 → 挡
        [42.0, "莫宁", "z11"],                                                // 基准 + 静质量能不足 → 挡
        [43.0, "莫宁", "变1"],                                                // 变1 直接进广域
        [44.0, "莫宁", "e11"],
        [45.0, "莫宁", "q"]);
      return r;
    },
  },
  // ★ 琳奈（v365 B3）：她**没有引擎内联分支**（legacy on = 什么都不做，legacy off = 声明驱动），
  //   所以这条轴证明的是「默认 0 层时声明不改变任何数字」= 声明只在她有层数时才起作用（反向自证口径）。
  //   层数要靠轴行「前置」才进来，本轴不填 pre → 两侧必须逐位相同。
  琳奈: {
    key: "琳奈",
    chains: [0, 2, 3, 6],
    rows: () => [
      [1.0, "琳奈", "a01"], [1.6, "琳奈", "a02"], [2.2, "琳奈", "a03"],
      [3.0, "琳奈", "e01"], [4.0, "琳奈", "e11"], [5.0, "琳奈", "a31"], [6.0, "琳奈", "a41"],
      [7.0, "琳奈", "z02"], [8.0, "琳奈", "z11"], [9.0, "琳奈", "a51"], [10.0, "琳奈", "a61"],
      [11.0, "琳奈", "变1"], [12.0, "琳奈", "延1"], [13.0, "琳奈", "q"],
    ],
  },
  // ★ 千咲（v374 B4）：qxState 的**真迁移**。必须带一个队友（赞妮）才能覆盖 anyChr 那条
  //   「队友直接造成伤害 → 附加虚湮效应」；ICD 2 秒（0 链）/ 1 秒（4 链）都要打到，
  //   还要覆盖「30 秒窗口过期后不再附加」「千咲再命中刷新窗口」。
  千咲: {
    key: "千咲",
    chains: [0, 4, 6],
    rows: () => [
      [1.0, "千咲", "变1"],
      [2.0, "千咲", "e01"],          // 共鸣技能命中 → 挂虚无绞痕（窗口 t+30）
      [2.2, "赞妮", "z13"],          // 队友直接伤害 → 虚湮效应 +1（同时是 ICD 起点）
      [2.4, "赞妮", "z13"],          // ICD 内 → 不加
      [4.0, "赞妮", "z13"],          // > 2s（4 链 > 1s）→ 加
      [4.3, "千咲", "a01"],          // 千咲自己命中：既刷新窗口也参与附加
      [6.5, "赞妮", "z13"],
      [31.5, "赞妮", "z13"],         // 30 秒窗口已过 → 不加（正例在下面的刷新之后）
      [32.0, "千咲", "a01"],         // 刷新窗口
      [32.3, "赞妮", "z13"],         // → 加
      [33.0, "千咲", "s01"], [33.4, "千咲", "r01"], [34.0, "千咲", "e21"], [35.0, "千咲", "延1"],
      [35.4, "千咲", "q"], [36.0, "千咲", "z01"], [36.6, "千咲", "谐1"],
    ],
  },
  // ★ 嘉贝莉娜 / 仇远 / 奥古斯塔（v374 B4）：三人原来**都没有引擎内联分支**（legacy on = 什么都不做），
  //   所以这里证明的是「声明在条件不满足时一位不改」。轴故意避开本批新接的触发点：
  //   · 嘉贝莉娜：不施放声骸技能（不放 q、不放 castTypes 含「声骸」的条）、不施放 e11（恶魔位格）、
  //     不施放内燃烧的 6 个触发技能（变1/a11/a24/e01/e11/e21）
  //   · 仇远：只放不加【挑灯问剑】的技能（a01/a02/z01/空1/q01/q11/e11/延1），拿不到 400/600 两层门槛
  //   · 奥古斯塔：只跑到 3 链（C6【怒霆】的 append 要 6 链）
  //   三人「条件满足后真的生效」由 C225~C229 单独守（不靠等价性证明）。
  嘉贝莉娜: {
    key: "嘉贝莉娜",
    chains: [0, 1, 6],
    rows: () => [
      [1.0, "嘉贝莉娜", "a01"], [1.6, "嘉贝莉娜", "a02"], [2.2, "嘉贝莉娜", "a03"], [2.8, "嘉贝莉娜", "a04"],
      [3.4, "嘉贝莉娜", "z01"], [4.0, "嘉贝莉娜", "z02"], [4.6, "嘉贝莉娜", "z03"],
      [5.2, "嘉贝莉娜", "空01"], [5.8, "嘉贝莉娜", "空02"], [6.4, "嘉贝莉娜", "s01"],
      [7.0, "嘉贝莉娜", "a21"], [7.6, "嘉贝莉娜", "a25"], [8.2, "嘉贝莉娜", "z13"],
      [9.0, "嘉贝莉娜", "r1"], [10.0, "嘉贝莉娜", "延1"], [11.0, "嘉贝莉娜", "谐1"],
    ],
  },
  仇远: {
    key: "仇远",
    chains: [0, 3],
    rows: () => [
      [1.0, "仇远", "a01"], [1.6, "仇远", "a02"], [2.2, "仇远", "z01"], [2.8, "仇远", "空1"],
      [3.4, "仇远", "q01"], [4.0, "仇远", "q11"], [4.6, "仇远", "e11"], [5.4, "仇远", "r1"],
      [6.2, "仇远", "延1"], [7.0, "仇远", "谐1"],
    ],
  },
  奥古斯塔: {
    key: "奥古斯塔",
    chains: [0, 3],
    rows: () => [
      [1.0, "奥古斯塔", "a1"], [1.5, "奥古斯塔", "a2"], [2.0, "奥古斯塔", "a3"], [2.5, "奥古斯塔", "a4"],
      [3.0, "奥古斯塔", "z01"], [3.5, "奥古斯塔", "z11"], [4.0, "奥古斯塔", "z21"], [4.5, "奥古斯塔", "z31"],
      [5.0, "奥古斯塔", "e01"], [5.5, "奥古斯塔", "e11"], [6.0, "奥古斯塔", "e21"], [6.5, "奥古斯塔", "e31"],
      [7.0, "奥古斯塔", "r1"], [8.0, "奥古斯塔", "变1"], [9.0, "奥古斯塔", "延1"], [10.0, "奥古斯塔", "谐1"],
    ],
  },
  // ★ 赞妮（v378 B6）：zf（焰光/烈阳余烬/灼焰）+ 3/6 链焰光加成 的**真迁移**。
  //   这条轴必须覆盖：
  //   ① 附加即结算 → 焰光（赞妮自己带 effects=光噪，所以她自己每一击都在转化；另放一个队友菲比打一次跨角色）
  //   ② 重燃 → 进灼焰（上限 100→150）+50；6 链「焰光<70 回 70（每次灼焰 1 次）」
  //   ③ 重斩三式：自动吃满 40 / 手填「消耗」列 / 手填「资源」列（走 resPerPoint，不吃自动消耗）
  //   ④ C3：灼焰内累计消耗 ×8%（上限 1200）→ 终绝将至之刻；退出灼焰后不再累计
  //   ⑤ 灼焰结束后焰光上限回到 100（上限回收）
  //   ⑥ 轴行「前置」把焰光顶到 40
  赞妮: {
    key: "赞妮",
    chains: [0, 1, 3, 6],
    rows: () => [
      [1.0, "赞妮", "e11"],
      [1.6, "菲比", "z11"],                       // 队友附加光噪 → 跨角色转化
      [2.2, "赞妮", "a3"],
      [2.8, "赞妮", "r01"],                       // 进灼焰 8s（至 10.8）+50
      [3.4, "赞妮", "z11"],
      [4.0, "赞妮", "z12"],
      [4.6, "赞妮", "z13"],                       // 自动吃满 40
      [5.2, "赞妮", "z13", 0, { spend: 20 }],     // 手填消耗 20
      [6.0, "赞妮", "z13", 40],                   // 资源列 40（走技能 resPerPoint）
      [7.0, "赞妮", "z11", 0, { spend: 10 }],     // 破晓手填消耗（只扣焰光）
      [8.0, "赞妮", "z15"],
      [9.0, "赞妮", "延1"],
      [9.6, "赞妮", "变1"],
      [10.4, "赞妮", "z13"],                      // 灼焰末段（10.8 之前）
      [11.2, "赞妮", "r11"],                      // 终绝：C3 加成 + 退出灼焰
      [12.0, "赞妮", "z13"],                      // 灼焰外 → 上限回到 100，spentBlaze 不再累加
      [13.0, "赞妮", "r01"],                      // 再进灼焰（spentBlaze 清零 / 6 链回焰光开关重置）
      [13.6, "赞妮", "z13"],
      [14.2, "赞妮", "r11"],
      [15.0, "赞妮", "z13", 0, { pre: 40 }],      // 轴行「前置」顶到 40
      [15.6, "赞妮", "z13", 0, { flag: true }],   // 勾「满足」= 至少 40
      [16.4, "赞妮", "谐1"],
    ],
  },
  // ★ 菲比（v378 B6）：feiState（祈愿/福音/赦罪·告解 + 1·3 链倍率 + 光噪附加）的**真迁移**。
  //   覆盖：祈愿积累 → 圣祷赦罪(z11) 进赦罪 → 星辉(z21) 消耗福音 -15 → 启明之誓愿(r1) 倍率 255%/480%；
  //   再切显明告解(e11) 进告解 → 星辉 -30 且叠 5 层光噪 → r1 的 90% 与「光噪补到上限」（1 链起）；
  //   还有「福音没耗完进不了状态」「无状态时星辉按 30 扣」两条反例。
  菲比: {
    key: "菲比",
    chains: [0, 1, 3, 6],
    // 0 链那条轴把「进入战斗的祈愿」压到 80 → 全程进不了赦罪/告解（反例：证明「祈愿不满不给状态」
    // 与「无状态时星辉按 30 扣福音」两条路径，两侧必须逐位相同）
    rows: (chain) => {
      const q0 = Number(chain) === 0 ? { qy: 80 } : {};
      return [
        [0.5, "菲比", "a01", 0, q0],
        [1.0, "菲比", "a02"],
        [1.5, "菲比", "a03"],
        [2.0, "菲比", "e01"],
        [2.5, "菲比", "s1"],
        [3.0, "菲比", "z21"],            // 无状态：-30 福音（0 → 仍是 0）
        [3.5, "菲比", "z11"],            // 祈愿满 + 福音 0 → 进赦罪
        [4.0, "菲比", "z21"],            // 赦罪：-15
        [4.5, "菲比", "r1"],             // 赦罪倍率 255%(0链) / 480%(1链起)
        [5.0, "菲比", "a01"],
        [5.5, "菲比", "a02"],
        [6.0, "菲比", "a03"],
        [6.5, "菲比", "s1"],
        [7.0, "菲比", "e11"],
        [7.5, "菲比", "z21"],            // 仍在赦罪 → -15
        [8.0, "菲比", "e11"],            // 祈愿满 + 福音空 → 进告解（取代赦罪）
        [8.5, "菲比", "z21"],            // 告解：-30 + 叠 5 层光噪
        [9.0, "菲比", "r1"],             // 告解：+90% ＋ 光噪补到上限
        [9.5, "菲比", "e01"],
        [10.0, "菲比", "变1"],
        [10.5, "菲比", "延1"],
        [11.0, "菲比", "谐1"],
      ];
    },
  },
};
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const arg = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const AS_JSON = flag("--json");
const SHOW_ROWS = flag("--rows");
const ONLY_LEGACY = arg("--legacy", null);   // "on" / "off" / null
const named = argv.filter((a) => !a.startsWith("--") && a !== ONLY_LEGACY);
const targets = named.length ? named : Object.keys(AXES);

// ---------------------------------------------------------------- 工具
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i) & 0xff;
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    h ^= (str.charCodeAt(i) >> 8) & 0xff;
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
const r12 = (v) => (typeof v === "number" ? v.toFixed(12) : String(v));
const j = (a) => (Array.isArray(a) ? a.join("/") : String(a == null ? "" : a));

// ---------------------------------------------------------------- 跑一遍
// 返回 { lines: [指纹行], rows: [{t,chr,sid,dmg,mult,types,castTypes,buffIds,buffs}], cum, err }
function runOnce(run, cn, key, chain, legacy) {
  const def = AXES[cn];
  const rawRows = def.rows
    ? def.rows(chain)                              // 多角色轴：[[t, chrKey, skill, res?], ...]（chain 可供轴内条件用）
    : def.build().map(([t, skill]) => [t, key, skill]);
  const axisJson = JSON.stringify(
    // v378：第 5 元素可选 = 额外轴行字段（spend 消耗列 / pre 前置 / flag 满足 / buffStates …）
    rawRows.map(([t, chr, skill, res, extra]) => Object.assign(
      { t: Number(t), chr, skill, mult: null, times: 1, res: Number(res) || 0, note: "" }, extra || {}))
  );
  const out = run(`(function(){
    ensureChar(${JSON.stringify(key)});
    var cfg = ECHO_CONFIG[${JSON.stringify(key)}] = ECHO_CONFIG[${JSON.stringify(key)}] || {};
    cfg.chain = ${chain};
    FEATURES.legacyRoleBranches[${JSON.stringify(cn)}] = ${legacy ? "true" : "false"};
    var r = runSimulation(${axisJson}, null);
    return JSON.stringify({
      hits: r.hits.map(function(h){
        return {
          t: h.t, chr: h.chr, sid: h.sid, dmg: h.dmg, cum: h.cum, mult: h.mult,
          types: (h.detail && h.detail.types) || null,
          castTypes: (h.detail && h.detail.castTypes) || null,
          buffIds: (h.buffIds || []).slice().sort(),
          buffs: (h.buffs || []).slice().sort()
        };
      }),
      cum: r.cum,
      mech: r.mech ? Object.keys(r.mech) : []
    });
  })()`);
  const o = JSON.parse(out);
  o.rows = o.hits;
  o.lines = o.hits.map((h) => [r12(h.t), h.chr, h.sid, r12(h.dmg), r12(h.mult), j(h.types), j(h.castTypes), j(h.buffIds)].join("|")
    + "|" + j(h.buffs));
  return o;
}

// ---------------------------------------------------------------- 比对
function diffRows(a, b) {
  const diffs = [];
  if (a.rows.length !== b.rows.length) diffs.push({ what: "行数", on: a.rows.length, off: b.rows.length });
  const n = Math.min(a.rows.length, b.rows.length);
  for (let i = 0; i < n; i++) {
    const x = a.rows[i], y = b.rows[i];
    const bad = [];
    for (const k of ["t", "sid"]) if (String(x[k]) !== String(y[k])) bad.push(k + " " + x[k] + "→" + y[k]);
    for (const k of ["dmg", "cum", "mult"]) {
      const d = Number(y[k]) - Number(x[k]);
      if (!(Math.abs(d) < TOL)) bad.push(k + " Δ" + d + "（" + x[k] + "→" + y[k] + "）");
    }
    for (const k of ["types", "castTypes", "buffIds", "buffs"]) {
      if (j(x[k]) !== j(y[k])) bad.push(k + " [" + j(x[k]) + "]→[" + j(y[k]) + "]");
    }
    if (bad.length) diffs.push({ row: i + 1, t: x.t, sid: x.sid, bad });
  }
  if (Math.abs(Number(b.cum) - Number(a.cum)) >= TOL) diffs.push({ what: "累计", on: a.cum, off: b.cum });
  return diffs;
}

// ---------------------------------------------------------------- 主流程
const { run, errs } = await boot();
if (errs.length) {
  console.error("引擎启动失败：\n" + errs.join("\n"));
  process.exit(2);
}
const report = [];
let totalRows = 0, totalDiff = 0;

for (const cn of targets) {
  const def = AXES[cn];
  if (!def) { console.error("没有内置轴：" + cn + "（可选：" + Object.keys(AXES).join(" / ") + "）"); process.exit(2); }
  const per = [];
  for (const chain of def.chains) {
    let a = null, b = null;
    if (ONLY_LEGACY !== "on") b = runOnce(run, cn, def.key, chain, false);
    if (ONLY_LEGACY !== "off") a = runOnce(run, cn, def.key, chain, true);
    if (ONLY_LEGACY === "on") { per.push({ chain, rows: a.rows.length, fpOn: fnv1a(a.lines.join("\n")), rowsOn: a.rows, lines: a.lines }); continue; }
    if (ONLY_LEGACY === "off") { per.push({ chain, rows: b.rows.length, fpOff: fnv1a(b.lines.join("\n")), rowsOff: b.rows, lines: b.lines }); continue; }
    const diffs = diffRows(a, b);
    totalRows += Math.min(a.rows.length, b.rows.length);
    totalDiff += diffs.length;
    per.push({
      chain, rows: a.rows.length, diff: diffs.length, diffs,
      fpOn: fnv1a(a.lines.join("\n")), fpOff: fnv1a(b.lines.join("\n")),
      cumOn: a.cum, cumOff: b.cum, rowsOn: a.rows, rowsOff: b.rows, lines: a.lines,
    });
  }
  report.push({ chr: cn, per });
}

// ---------------------------------------------------------------- 输出
if (AS_JSON) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const r of report) {
    console.log("");
    console.log("=== migrate-fingerprint · " + r.chr + " ===");
    for (const p of r.per) {
      if (ONLY_LEGACY) {
        console.log("  链 " + p.chain + "：hit " + p.rows + " 行 ｜ 指纹 " + (p.fpOff || p.fpOn));
        if (SHOW_ROWS) for (const l of p.lines) console.log("    " + l);
        continue;
      }
      console.log("  链 " + p.chain + "：hit " + p.rows + " 行 ｜ 差异 " + p.diff + " 行 ｜ 累计 "
        + r12(p.cumOn) + " / " + r12(p.cumOff) + " ｜ 指纹 " + p.fpOn + (p.fpOn === p.fpOff ? " = " : " ≠ ") + p.fpOff);
      for (const d of p.diffs) {
        if (d.what) console.log("    ✗ " + d.what + "：" + d.on + " → " + d.off);
        else console.log("    ✗ 第 " + d.row + " 行 t=" + d.t + " " + d.sid + "：" + d.bad.join("；"));
      }
      if (SHOW_ROWS) for (const l of p.lines) console.log("    " + l);
    }
  }
  if (!ONLY_LEGACY) {
    console.log("");
    console.log("合计：命中 " + totalRows + " 行（阈值 |Δ| < " + TOL + "）｜差异 " + totalDiff + " 行");
    console.log(totalDiff === 0 ? "结论：逐位等价 ✅（legacy on = legacy off）" : "结论：不等价 ❌（按上面差异逐条查）");
  }
}
process.exit(!ONLY_LEGACY && totalDiff > 0 ? 1 : 0);
