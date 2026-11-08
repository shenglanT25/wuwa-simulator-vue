import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const i = un.indexOf('"Damage":{');
const start = un.indexOf('{', i);
// crude: find the first entry object
const entryStart = un.indexOf('{', un.indexOf(':', start) + 1);
let depth = 0, inStr = false, esc = false, end = entryStart;
for (let j = entryStart; j < un.length; j++) {
  const ch = un[j];
  if (inStr) {
    if (esc) esc = false;
    else if (ch === '\\') esc = true;
    else if (ch === '"') inStr = false;
    continue;
  }
  if (ch === '"') inStr = true;
  else if (ch === '{') depth++;
  else if (ch === '}') { depth--; if (depth === 0) { end = j + 1; break; } }
}
console.log(un.slice(entryStart, end));
