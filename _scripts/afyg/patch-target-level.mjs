// 把「怪物防御（绝对值）」改成「防御提升 %」，并让防御区完全由怪物等级推导
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/鸣潮伤害模拟器.html';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b, tag) => {
  if (!s.includes(a)) { console.log('MISS', tag); return; }
  s = s.split(a).join(b);
  console.log('OK  ', tag);
};

// 1) 默认值：defense(1592) → defenseUp(0)
rep(
  '      level: 100, defense: 1592, dmgReduction: 0,',
  '      level: 100, defenseUp: 0, dmgReduction: 0,',
  'defaults'
);

// 2) 取值函数
rep(
  `    function targetDefense() {
      const n = Number(TARGET_CFG && TARGET_CFG.defense);
      return (isFinite(n) && n >= 0) ? n : 1592;
    }`,
  `    /** 防御提升（小数）：只有技能/敌怪文本提到「防御提升」时才需要填，默认 0 */
    function targetDefenseUp() {
      const n = Number(TARGET_CFG && TARGET_CFG.defenseUp);
      return (isFinite(n) ? Math.max(-100, Math.min(500, n)) : 0) / 100;
    }`,
  'targetDefense'
);

// 3) 防御区：等级推导（角色 90 级 charTerm=1520；100 级时锚定 1592 → 与旧口径逐位相同）
rep(
  '      const defF = (800 + 8 * 90) / (targetDefense() * (1 - Math.min(0.9, defIgn + _defStack)) + 800 + 8 * 90);',
  `      //   等级推导：defTerm = 1592 × (怪物等级+120)/220 —— 100 级时正好 1592（旧口径），其它等级按等级线性走
      //   「防御提升」是独立的一项，只有文本明确说防御提升时才填
      const _charTerm = 800 + 8 * 90;
      const _defTerm = 1592 * ((targetLevel() + 120) / 220) * (1 + targetDefenseUp());
      const defF = _charTerm / (_defTerm * (1 - Math.min(0.9, defIgn + _defStack)) + _charTerm);`,
  'defF'
);

// 4) UI 字段
rep(
  `field("怪物防御", "tgtDef", C.defense, 1, 0, 99999, "", "setTargetField('defense',this.value)")`,
  `field("防御提升", "tgtDefUp", C.defenseUp, 1, -100, 500, "%", "setTargetField('defenseUp',this.value)")`,
  'ui-field'
);

// 5) setter
rep(
  `      else if (k === "defense") TARGET_CFG.defense = Math.max(0, n);`,
  `      else if (k === "defenseUp") TARGET_CFG.defenseUp = Math.max(-100, Math.min(500, n));`,
  'setter'
);

// 6) 存档读回
rep(
  `            defense: (d.TARGET.defense == null || !isFinite(Number(d.TARGET.defense))) ? _bd.defense : Number(d.TARGET.defense),`,
  `            defenseUp: isFinite(Number(d.TARGET.defenseUp)) ? Number(d.TARGET.defenseUp) : 0,`,
  'loadState'
);

// 7) 面板说明文案
rep(
  '抗性可同时给多个属性，每段伤害按它自己的属性取对应一项；免伤为独立乘区 (1-免伤)。默认 = 100 级 / 1592 防 / 全抗 10% / 免伤 0，等于旧口径。',
  '等级只走等级区（防御区按等级推导）；「防御提升」只在文本明确说防御提升时填。抗性可同时给多个属性，每段伤害按它自己的属性取对应一项；免伤为独立乘区 (1-免伤)。默认 = 100 级 / 防御提升 0 / 全抗 10% / 免伤 0，等于旧口径。',
  'hint'
);

// 8) 卡片副标题
rep(
  '等级 / 防御 / 各属性抗性 / 免伤 —— 直接进总伤；默认值 = 旧口径，不改则数字不变',
  '等级（防御区按等级推导）/ 防御提升 / 各属性抗性 / 免伤 —— 直接进总伤；默认 = 旧口径',
  'card-hint'
);

fs.writeFileSync(p, s, 'utf8');
console.log('written');
