import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const p = WS + '鸣潮伤害模拟器.html';
const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
const re = /^(\s{0,6})(function\s+([A-Za-z_$][\w$]*)|const\s+([A-Za-z_$][\w$]*)|let\s+([A-Za-z_$][\w$]*)|var\s+([A-Za-z_$][\w$]*))/;
const out = [];
for (let i = 0; i < lines.length; i++) {
  const m = re.exec(lines[i]);
  if (m) {
    const name = m[3] || m[4] || m[5] || m[6];
    out.push(`${i + 1}\t${name}\t${lines[i].trim().slice(0, 120)}`);
  }
}
fs.writeFileSync(WS + '_scripts/_map.txt', out.join('\n'), 'utf8');
console.log(out.length);
