import fs from 'node:fs';
const s = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/data/角色-技能.js', 'utf8');
const key = '卡卡罗';
const i = s.indexOf(`"${key}"`);
console.log('位置', i);
const seg = s.slice(i, i + 3000);
// 只打印到 延1 / 变01 附近
for (const code of ['延1', '变01', '变02', '变11']) {
  const k = seg.indexOf(`"${code}"`);
  if (k < 0) { console.log(code, '未找到'); continue; }
  console.log('\n>>>', code, '\n', seg.slice(Math.max(0, k - 40), k + 260));
}
