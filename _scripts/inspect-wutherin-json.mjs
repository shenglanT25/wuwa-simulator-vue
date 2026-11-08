import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let i = -1, n = 0;
while ((i = un.indexOf('"回复协奏能量"', i + 1)) >= 0 && n < 6) {
  console.log('\n######## occurrence', n, 'at', i);
  console.log(un.slice(Math.max(0, i - 2600), i + 700));
  n++;
}
