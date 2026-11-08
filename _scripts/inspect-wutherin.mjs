import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const i = un.indexOf('"Damage":{');
console.log('Damage at', i);
console.log(un.slice(i, i + 3000));
console.log('\n--- key counts (unescaped) ---');
for (const k of ['"Energy"', '"Concerto"', '"ConcertoEnergy"', '"Toughness"', '"SmashType"', '"Damage":{']) {
  console.log(k, un.split(k).length - 1);
}
