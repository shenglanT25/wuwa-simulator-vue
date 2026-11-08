import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutherin/1508.html', 'utf8');
const text = html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<\/(p|div|span|h\d|li|tr|td|th)>/g, '\n')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&');
const lines = text.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
console.log('lines', lines.length);
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('回复协奏能量')) {
    console.log('\n### occurrence at line', i);
    console.log(lines.slice(Math.max(0, i - 12), i + 8).map((l, j) => (i - 12 + j) + ': ' + l).join('\n'));
  }
}
