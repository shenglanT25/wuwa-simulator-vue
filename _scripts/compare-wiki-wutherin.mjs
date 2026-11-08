import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const wiki = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));
const wi = JSON.parse(fs.readFileSync(WS + '_tmp/wutherin-concerto.json', 'utf8'));

let both = 0, match = 0, mismatch = 0;
const rows = [];
for (const [char, rec] of Object.entries(wiki)) {
  const wr = wi.chars[char];
  if (!wr) continue;
  for (const [code, s] of Object.entries(rec.skills)) {
    if (s.total == null) continue;
    const w = wr.skills[code];
    if (!w) continue;
    both++;
    const diff = +(s.total - w.new).toFixed(3);
    if (Math.abs(diff) < 0.011) match++;
    else { mismatch++; rows.push({ char, code, name: s.name, type: s.type, wiki: s.total, wutherin: w.new, diff, source: w.source }); }
  }
}
console.log({ both, match, mismatch });
for (const r of rows) console.log(JSON.stringify(r));
