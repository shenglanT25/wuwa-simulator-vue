import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let i = -1, n = 0;
while ((i = un.indexOf('"回复协奏能量"', i + 1)) >= 0 && n < 6) {
  console.log('\n######## occurrence', n, 'at', i);
  console.log(un.slice(Math.max(0, i - 2600), i + 700));
  n++;
}
