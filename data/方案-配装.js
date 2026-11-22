// data\方案-配装.js —— 【配装源表】ECHO_CONFIG_SRC（v421 迁移批 4-7 · 从 HTML 搬出）
//
// 这张表是什么：**11 个已接入角色的默认配装** —— 声骸 5 槽（星级/主词条/副词条或档位）、套装 `set`、
//   首位 `first4c`、专武选择 `weaponName`/`weapon`（= 精炼等级）、是否吃掉 4C 的 `echo4c`、
//   **默认共鸣链 `chain`**、副词条档位 `subTier`、偏谐槽人工字段 `harmBoost` 等。
// 谁读它：引擎 `const ECHO_CONFIG_SRC = window.DATA_ECHO_CONFIG || {}`，外面再由
//   `new Proxy(ECHO_CONFIG_SRC, …)` 包成 `ECHO_CONFIG`（v369 双键统一：所有写法经 canonKey 归一）。
//
// ★★ 这是 **P9 源数据写回**的目标表（界面上改声骸/套装/首位/精炼后，保存会把本文件重写）：
//   所以它**必须**登记在引擎的 `DATA_FILES` 清单里（`鸣潮伤害模拟器.html` 的 DATA_FILES +
//   `data\_manifest.js`）—— 否则「保存」时本文件不在清单里 = 界面上的配装改动只在 localStorage，
//   一旦换浏览器/清缓存就没了；反过来，若文件在清单里而全局不在 `vars()` 里，保存会用**空**文本覆盖它。
//   ★ 当前登记：`"方案-配装.js": { vars: () => [["DATA_ECHO_CONFIG", ECHO_CONFIG_SRC]] }`
//   ★ 保存时会走 `JSON.stringify` → **注释会丢**（与 `角色-面板.js` / `角色-技能.js` 同一性质，D96）。
//     注释里的「按用户截图逐件录入」这类溯源信息，权威副本在 `机制交流\93-迁移批4-7数据表收官.md`。
//
// ⚠ 键的写法：`漂泊者-衍射` 是中文键，`zan/fei/shou/chun/lok/jin/zhe/qing/da/mo` 是拼音键；
//   两种写法都由 `canonKey()` 归一（v369），新增角色时写哪个都能被 `ECHO_CONFIG[任意写法]` 读到。
// ⚠ 槽数必须 = 5、总星数 ≤ 12、主词条必须在所属星级池里（`_scripts\test-engine.mjs` 的 C26 守）。

window.DATA_ECHO_CONFIG = {
  "漂泊者-衍射": {
    set: "yongzhu",   // v447（D03）：原 "cjyd" 是孤儿 id（套装表里不存在）→ 收敛为真实 id；旧存档由引擎 SET_ID_ALIAS 读档归一
    // 2026-11-08 按用户截图逐件录入：无归的谬误(4★) / 磐石守卫(3★) / 坚岩斗士(3★) / 呼咻咻(1★) / 鸣咻咻(1★)
    slots: [
      {
        star: 4, main: "暴击伤害", subs: [
          { k: "暴击率", t: 3 }, { k: "攻击%", t: 4 }, { k: "共鸣解放增伤", t: 5 }, { k: "防御%", t: 3 }, { k: "暴击伤害", t: 6 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "攻击%", t: 6 }, { k: "共鸣技能增伤", t: 4 }, { k: "暴击率", t: 8 }, { k: "暴击伤害", t: 5 }, { k: "攻击固定", t: 3 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "共鸣技能增伤", t: 5 }, { k: "暴击率", t: 3 }, { k: "防御%", t: 5 }, { k: "暴击伤害", t: 5 }, { k: "共鸣解放增伤", t: 5 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "攻击固定", t: 3 }, { k: "攻击%", t: 5 }, { k: "暴击率", t: 8 }, { k: "暴击伤害", t: 3 }, { k: "共鸣技能增伤", t: 6 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "攻击%", t: 5 }, { k: "生命固定", t: 4 }, { k: "暴击率", t: 3 }, { k: "暴击伤害", t: 7 }, { k: "攻击固定", t: 1 }]
      }
    ],
    fixedAtk: true, weaponName: "千古洑流", weapon: 5, echo4c: true, chain: 0
  },
  zan: {
    set: "yongzhu",
    // 2026-11-08 按用户截图逐件录入：荣光节使(3★) / 凝水贵胄(3★) / 梦魇·哀声鸷(4★) / 雷鬃狼(1★) / 幽翎火(1★)
    slots: [
      {
        star: 4, main: "暴击率", subs: [
          { k: "生命%", t: 3 }, { k: "重击增伤", t: 5 }, { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 2 }, { k: "攻击%", t: 5 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "攻击%", t: 5 }, { k: "暴击伤害", t: 1 }, { k: "暴击率", t: 3 }, { k: "生命%", t: 7 }, { k: "重击增伤", t: 4 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 1 }, { k: "生命%", t: 8 }, { k: "重击增伤", t: 3 }, { k: "攻击%", t: 3 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "重击增伤", t: 7 }, { k: "暴击率", t: 8 }, { k: "攻击%", t: 3 }, { k: "暴击伤害", t: 1 }, { k: "共鸣技能增伤", t: 6 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "攻击%", t: 3 }, { k: "攻击固定", t: 4 }, { k: "暴击伤害", t: 8 }, { k: "重击增伤", t: 5 }, { k: "暴击率", t: 7 }]
      }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  fei: {
    set: "qingyun",
    // 2026-11-08 按用户截图逐件录入：无常凶鹭(4★) / 雪鬃狼(3★) / 车刃镰(3★) / 冷凝棱镜(1★) / 呼咻咻(1★)
    slots: [
      {
        star: 4, main: "暴击伤害", subs: [
          { k: "共鸣技能增伤", t: 5 }, { k: "暴击率", t: 5 }, { k: "生命%", t: 6 }, { k: "共鸣解放增伤", t: 3 }, { k: "暴击伤害", t: 8 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "生命%", t: 7 }, { k: "暴击伤害", t: 1 }, { k: "暴击率", t: 2 }, { k: "共鸣技能增伤", t: 7 }, { k: "共鸣解放增伤", t: 5 }]
      },
      {
        star: 3, main: "衍射增伤", subs: [
          { k: "暴击伤害", t: 8 }, { k: "生命%", t: 5 }, { k: "共鸣效率", t: 4 }, { k: "攻击固定", t: 3 }, { k: "暴击率", t: 7 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "重击增伤", t: 4 }, { k: "暴击伤害", t: 6 }, { k: "暴击率", t: 6 }, { k: "攻击%", t: 5 }, { k: "生命固定", t: 8 }]
      },
      {
        star: 1, main: "攻击%", subs: [
          { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 7 }, { k: "生命固定", t: 4 }, { k: "普攻增伤", t: 3 }, { k: "重击增伤", t: 6 }]
      }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  shou: {
    set: "yinshi",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  // 椿：按说明书 v3.2 规则（0链1阶·普攻主C）推得——沉日劫明 / 首位梦魇·无冠者 / 4★暴击 + 3★一攻一湮灭 + 1★双攻
  //     副词条 暴6 爆6 攻3 普攻4 固攻1（⑦档 → 暴41.4/爆82.8/攻21.3/普攻28.4/固攻50）
  chun: {
    set: "chenri",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
      { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "普攻增伤", "普攻增伤"] },
      { star: 3, main: "湮灭增伤", subs: ["暴击率", "暴击伤害", "普攻增伤", "普攻增伤"] },
      { star: 4, main: "暴击率", subs: ["攻击%", "攻击%", "攻击%", "攻击固定"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
  },
  // 洛可可：轻云出月（延奏给主C攻击+22.5%）/ 首位梦魇·无常凶鹭
  lok: {
    set: "qingyun",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "湮灭增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "湮灭增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  // 今汐：按 v3.2 规则（0链1阶·共鸣技能主C）—— 浮星祛暗 / 首位无归的谬误 / 4★爆伤 + 3★一攻一衍射 + 1★双攻
  //     副词条 暴6 爆6 攻3 技能4 固攻1（⑦档）
  jin: {
    set: "fuxing",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
      { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "共鸣技能增伤", "共鸣技能增伤"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "共鸣技能增伤", "共鸣技能增伤"] },
      { star: 4, main: "暴击伤害", subs: ["攻击%", "攻击%", "攻击%", "攻击固定"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
  },
  // 折枝（副C2·协同/共鸣技能辅助）：轻云出月 + 首位鸣钟之龟
  zhe: {
    set: "qingyun",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "冷凝增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "冷凝增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  // 清宵（气动·集谐主C）：清邪荡煞之心 / 首位天傀劫煞 / 4★爆伤 + 3★一属一攻 + 1★双攻
  // 毕业面板配比（⑦档 暴击6.9%/爆伤13.8%/攻击7.1%）：暴击×6 + 爆伤×6 + 攻击%×12 + 攻击固定×1
  qing: {
    set: "qingxie",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
      { star: 3, main: "气动增伤", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
      { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
      { star: 4, main: "暴击伤害", subs: ["暴击率", "暴击率", "暴击伤害", "攻击%", "攻击固定"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
  },
  // 达妮娅（集谐核心副C）：剪心辑梦之影 / 首位共鸣回响·达妮娅（原写「迷胧幻蛾」，3C、无首位效果，已更正）
  da: {
    set: "jianxin",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "热熔增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "热熔增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
  },
  // 莫宁（偏谐加速奶妈）：隐世回光
  mo: {
    set: "yinshi",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "热熔增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "热熔增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
  }
};

// ============================================================
// ★ v421：**声骸预设模板**（原来写在 HTML 里 `let ECHO_PRESETS = [...]`，v421 搬出）
// ------------------------------------------------------------
// 界面上「预设」下拉用它一键填 5 槽（选完还能手动改）；用户可以新建/删除模板（走界面，
// 保存时连同本文件一起写回 → 新建的模板不再「刷新就没」）。
//   { id, name, forChr（拼音键 / 中文名 / "all"）, set, slots[5], fixedAtk, weapon, echo4c, chain }
// ⚠ 归属比较走 `chrSame`（canonKey 归一），所以 forChr 写拼音或中文都能命中。
// ============================================================
window.DATA_ECHO_PRESETS = [
  {
    id: "preset_zanyongzhu", name: "赞妮·此间永驻之光(毕业推荐)", forChr: "zan",
    set: "yongzhu",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
      { star: 4, main: "暴击率", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  {
    id: "preset_feiyongzhu", name: "菲比·轻云出月(辅助)", forChr: "fei",
    set: "qingyun",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击伤害", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  },
  {
    id: "preset_shouqingyun", name: "守岸人·隐世回光(辅助)", forChr: "shou",
    set: "yinshi",
    slots: [
      { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
      { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
      { star: 3, main: "衍射增伤", subs: ["暴击率"] },
      { star: 4, main: "暴击率", subs: ["暴击伤害"] }
    ],
    fixedAtk: true, weapon: 1, echo4c: true, chain: 0
  }
];
