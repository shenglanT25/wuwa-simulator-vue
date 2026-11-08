import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
for (const key of ['EnergyEfficiency', 'ElementEfficiency', 'BaseCombatStats', 'EnergyMax']) {
  const i = un.indexOf('"' + key + '"');
  console.log('\n###', key, 'at', i);
  if (i >= 0) console.log(un.slice(Math.max(0, i - 600), i + 900));
}
