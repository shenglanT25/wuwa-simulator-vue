import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
for (const name of ['锯环·疾攻第二段伤害', '锯环·疾攻第二段长按伤害']) {
  const i = un.indexOf('"Name":"' + name + '"');
  console.log('\n###', name, 'at', i);
  if (i >= 0) console.log(un.slice(Math.max(0, i - 1200), i + 2500));
}
