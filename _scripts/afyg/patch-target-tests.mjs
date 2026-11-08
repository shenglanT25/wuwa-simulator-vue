// 把目标配置相关测试从「绝对防御」改成「防御提升 %」
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/_scripts/test-engine.mjs';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b, tag) => {
  if (!s.includes(a)) { console.log('MISS', tag); return; }
  s = s.split(a).join(b);
  console.log('OK  ', tag);
};

rep(
  'TARGET_CFG.dmgReduction = 0; TARGET_CFG.defense = 3184; recalc(); var c = LAST_RES.cum;',
  'TARGET_CFG.dmgReduction = 0; TARGET_CFG.defenseUp = 100; recalc(); var c = LAST_RES.cum;',
  'C147-set'
);

rep(
  "TARGET_CFG.level=130; TARGET_CFG.defense=2400; TARGET_CFG.dmgReduction=15; TARGET_CFG.resist['热熔']=55;",
  "TARGET_CFG.level=130; TARGET_CFG.defenseUp=50; TARGET_CFG.dmgReduction=15; TARGET_CFG.resist['热熔']=55;",
  'C149-set'
);

rep(
  "var b = {level:TARGET_CFG.level, def:TARGET_CFG.defense, red:TARGET_CFG.dmgReduction, res:TARGET_CFG.resist['热熔']};",
  "var b = {level:TARGET_CFG.level, def:TARGET_CFG.defenseUp, red:TARGET_CFG.dmgReduction, res:TARGET_CFG.resist['热熔']};",
  'C149-read'
);

rep('c149 = o.ok === true && b.level === 130 && b.def === 2400 && b.red === 15 && b.res === 55;',
  'c149 = o.ok === true && b.level === 130 && b.def === 50 && b.red === 15 && b.res === 55;',
  'C149-assert');

rep('n149 = "存读档 等级" + b.level + "/防御" + b.def + "/免伤" + b.red + "%/热熔抗" + b.res + "%";',
  'n149 = "存读档 等级" + b.level + "/防御提升" + b.def + "%/免伤" + b.red + "%/热熔抗" + b.res + "%";',
  'C149-desc');

rep('n147 = "免伤30% ×" + (o.b / o.a).toFixed(3) + "（期望 0.700）｜防御×2 ×" + (o.c / o.a).toFixed(3) + "（期望 0.662）";',
  'n147 = "免伤30% ×" + (o.b / o.a).toFixed(3) + "（期望 0.700）｜防御提升100% ×" + (o.c / o.a).toFixed(3) + "（期望 0.662）";',
  'C147-desc');

fs.writeFileSync(p, s, 'utf8');
console.log('written');
