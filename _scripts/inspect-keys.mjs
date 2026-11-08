import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const keys = new Map();
for (const m of un.matchAll(/"([A-Za-z][A-Za-z0-9_]{2,40})"\s*:/g)) {
  keys.set(m[1], (keys.get(m[1]) || 0) + 1);
}
const interesting = [...keys.entries()].filter(([k]) =>
  /energy|concerto|ratio|efficien|con$|^con/i.test(k)
);
console.log('interesting keys:');
for (const [k, n] of interesting.sort((a, b) => b[1] - a[1])) console.log(k, n);

console.log('\nall keys sample:');
console.log([...keys.keys()].slice(0, 120).join(', '));
