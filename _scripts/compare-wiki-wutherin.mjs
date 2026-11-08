import fs from 'node:fs';

const WS = 'C:/001STAR/鸣朝伤害模拟器2/';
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
