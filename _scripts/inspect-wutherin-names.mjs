import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let i = -1, n = 0;
while ((i = un.indexOf('"回复协奏能量"', i + 1)) >= 0 && n < 8) {
  const before = un.slice(Math.max(0, i - 4000), i);
  const names = [...before.matchAll(/"Name":"([^"]{1,40})"/g)].map(m => m[1]);
  const after = un.slice(i, i + 600);
  console.log('\n### occurrence', n, 'at', i);
  console.log('last names:', names.slice(-6).join(' | '));
  console.log('after:', after.replace(/\s+/g, ' ').slice(0, 500));
  n++;
}
