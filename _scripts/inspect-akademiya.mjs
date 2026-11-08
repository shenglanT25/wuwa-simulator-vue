import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const r = await fetch('https://wuwa.akademiya.app/en/characters/1508', { signal: AbortSignal.timeout(30000) });
const html = await r.text();
fs.writeFileSync(WS + '_tmp/akademiya-1508.html', html, 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const keys = new Map();
for (const m of un.matchAll(/"([A-Za-z][A-Za-z0-9_]{2,40})"\s*:/g)) keys.set(m[1], (keys.get(m[1]) || 0) + 1);
console.log('keys with energy/concerto:');
for (const [k, n] of [...keys.entries()].filter(([k]) => /energy|concerto/i.test(k)).sort((a, b) => b[1] - a[1])) console.log(k, n);

for (const term of ['"concerto"', '"concertoEnergy"', '"energy"', '"Energy"']) {
  const i = un.indexOf(term);
  console.log('\n###', term, 'at', i);
  if (i >= 0) console.log(un.slice(Math.max(0, i - 500), i + 800));
}
