// data/枚举-声骸.js  —— 自动抽取（P1）
// 2026-11-08：补 生命% / 生命固定 / 共鸣效率 三个副词条（用户截图里实际存在），数值取自官方档位表

window.DATA_ECHO_MAIN = {
  c1: [ {k:"攻击%", v:0.18}, {k:"生命%", v:0.18} ],
  // 3★（3C）主词条：六属性增伤 30% + 攻击% 30% + 生命% 30%（官方 +25 满级数值）
  c3: [ {k:"衍射增伤", v:0.30, elem:"衍射"}, {k:"热熔增伤", v:0.30, elem:"热熔"}, {k:"冷凝增伤", v:0.30, elem:"冷凝"}, {k:"导电增伤", v:0.30, elem:"导电"}, {k:"湮灭增伤", v:0.30, elem:"湮灭"}, {k:"气动增伤", v:0.30, elem:"气动"}, {k:"攻击%", v:0.30}, {k:"生命%", v:0.30} ],
  // 4★（4C）主词条：暴击/爆伤
  c4: [ {k:"暴击率", v:0.22}, {k:"暴击伤害", v:0.44} ]
};

window.DATA_ECHO_SUB = [
  {k:"暴击率"}, {k:"暴击伤害"}, {k:"攻击%"}, {k:"攻击固定"},
  {k:"生命%"}, {k:"生命固定"}, {k:"防御%"}, {k:"共鸣效率"},
  {k:"重击增伤"}, {k:"普攻增伤"}, {k:"共鸣技能增伤"}, {k:"共鸣解放增伤"}
];

// 副词条 8 档（①=最高档）。
// 来源（2026-11-08 核对）：官方 Roll 值表 —— 暴击 6.3~10.5 / 爆伤 12.6~21.0 /
// 攻击%·生命%·技能增伤 6.4~11.6 / 共鸣效率 6.8~12.4 / 固定生命 320~580
// 固定攻击只有 4 档（30/40/50/60），见 SUB_ATK_FLAT，不在这张 8 档表里
window.DATA_SUB_TIERS = [
  { n:"①极品", crit:0.105, cdm:0.210, atk:0.116, skill:0.116, ef:0.124, hp:0.116, hpFlat:580, def:0.147, er:0.124 },
  { n:"②",     crit:0.099, cdm:0.198, atk:0.109, skill:0.109, ef:0.116, hp:0.109, hpFlat:540, def:0.138, er:0.116 },
  { n:"③",     crit:0.093, cdm:0.186, atk:0.101, skill:0.101, ef:0.108, hp:0.101, hpFlat:510, def:0.128, er:0.108 },
  { n:"④",     crit:0.087, cdm:0.174, atk:0.094, skill:0.094, ef:0.100, hp:0.094, hpFlat:470, def:0.118, er:0.100 },
  { n:"⑤",     crit:0.081, cdm:0.162, atk:0.086, skill:0.086, ef:0.092, hp:0.086, hpFlat:430, def:0.109, er:0.092 },
  { n:"⑥",     crit:0.075, cdm:0.150, atk:0.079, skill:0.079, ef:0.084, hp:0.079, hpFlat:390, def:0.100, er:0.084 },
  { n:"⑦",     crit:0.069, cdm:0.138, atk:0.071, skill:0.071, ef:0.076, hp:0.071, hpFlat:360, def:0.090, er:0.076 },
  { n:"⑧",     crit:0.063, cdm:0.126, atk:0.064, skill:0.064, ef:0.068, hp:0.064, hpFlat:320, def:0.081, er:0.068 }
];

// 固定攻击副词条只有 4 档（低→高 30/40/50/60）
window.DATA_SUB_ATK_FLAT = [60, 50, 40, 30];

window.DATA_CFG_COLS = [
  ["atk","攻击%"],["fix","固定攻"],["add","增伤"],["deep","加深"],
  ["crit","暴击"],["cdm","爆伤"],["def","破防"],["res","减抗"],["elemDeep","属性加深"]
];

window.DATA_ROLE_LABEL = { main:"主C", sub1:"副C1", sub2:"副C2" };

window.DATA_CHAR_TAG = { zan:"rt-zan", fei:"rt-fei", shou:"rt-shou", chun:"rt-chun", lok:"rt-lok", jin:"rt-jin", zhe:"rt-zhe", qing:"rt-zan", da:"rt-fei", mo:"rt-shou" };

window.DATA_SUB_DEFAULT_TIER = 7;

window.DATA_SUB_FIX_ATK = 50;

window.DATA_ECHO_FIX_ATK = 350;
