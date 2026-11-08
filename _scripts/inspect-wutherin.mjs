import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const i = un.indexOf('"Damage":{');
console.log('Damage at', i);
console.log(un.slice(i, i + 3000));
console.log('\n--- key counts (unescaped) ---');
for (const k of ['"Energy"', '"Concerto"', '"ConcertoEnergy"', '"Toughness"', '"SmashType"', '"Damage":{']) {
  console.log(k, un.split(k).length - 1);
}
