import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
for (const name of ['锯环·疾攻第二段伤害', '锯环·疾攻第二段长按伤害']) {
  const i = un.indexOf('"Name":"' + name + '"');
  console.log('\n###', name, 'at', i);
  if (i >= 0) console.log(un.slice(Math.max(0, i - 1200), i + 2500));
}
