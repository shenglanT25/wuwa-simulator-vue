// 他们的防御倍率写成 "108.54%防御"，解析器要接受后缀单位
import fs from 'node:fs';

const p = 'C:/001STAR/鸣朝伤害模拟器2/_scripts/afyg/diff-skills.mjs';
let s = fs.readFileSync(p, 'utf8');
const a = 'const m = /^([\\d.]+)%(?:\\*(\\d+))?$/.exec(seg.trim());';
const b = 'const m = /^([\\d.]+)%(?:\\*(\\d+))?(?:攻击|防御|生命|生命上限|防御力|最大生命)?$/.exec(seg.trim());';
if (!s.includes(a)) { console.log('MISS parser'); } else { s = s.split(a).join(b); console.log('OK parser'); }
fs.writeFileSync(p, s, 'utf8');
console.log('written');
