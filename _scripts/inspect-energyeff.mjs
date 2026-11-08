import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
for (const key of ['EnergyEfficiency', 'ElementEfficiency', 'BaseCombatStats', 'EnergyMax']) {
  const i = un.indexOf('"' + key + '"');
  console.log('\n###', key, 'at', i);
  if (i >= 0) console.log(un.slice(Math.max(0, i - 600), i + 900));
}
