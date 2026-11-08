import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

for (const id of [1505, 1205, 1304, 1508]) {
  const file = `${WS}_tmp/wutherin/${id}.html`;
  if (!fs.existsSync(file)) { console.log(id, 'no file'); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  for (const key of ['EnergyEfficiency', 'EnergyMax', 'ElementEfficiency']) {
    const i = un.indexOf('"' + key + '"');
    if (i < 0) { console.log(id, key, 'not found'); continue; }
    console.log('\n', id, key, un.slice(i, i + 220));
  }
}
