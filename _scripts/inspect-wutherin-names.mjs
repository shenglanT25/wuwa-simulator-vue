import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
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
