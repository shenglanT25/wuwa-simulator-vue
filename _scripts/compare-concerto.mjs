import fs from 'node:fs';
import vm from 'node:vm';

const WS = 'C:/001STAR/鸣朝伤害模拟器2/';
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
const db = g.DATA_SKILLS_DB;
const conc = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));

let both = 0, matchTotal = 0, matchFirst = 0, matchPerHit = 0, mismatch = 0;
let fill = 0, fillByType = {}, existingOnly = 0;
const mism = [];

for (const [char, rec] of Object.entries(conc)) {
  for (const [code, s] of Object.entries(rec.skills)) {
    const ws = (db[char] || []).find(x => x.code === code);
    if (!ws) continue;
    const have = ws.energy && ws.energy.concerto != null ? ws.energy.concerto : null;
    if (s.total == null) { if (have != null) existingOnly++; continue; }
    if (have == null) {
      fill++;
      fillByType[ws.type] = (fillByType[ws.type] || 0) + 1;
      continue;
    }
    both++;
    if (Math.abs(have - s.total) < 0.011) { matchTotal++; continue; }
    if (s.concerto.length && Math.abs(have - s.concerto[0]) < 0.011) { matchFirst++; continue; }
    if (s.concerto.length && Math.abs(have - s.total / s.concerto.length) < 0.011) { matchPerHit++; continue; }
    mismatch++;
    if (mism.length < 40) mism.push({ char, code, name: s.name, type: ws.type, have, total: s.total, vals: s.concerto, hits: s.hits });
  }
}

console.log({ both, matchTotal, matchFirst, matchPerHit, mismatch, fill, existingOnly });
console.log('fill by type', fillByType);
console.log('\nmismatches:');
for (const m of mism) console.log(JSON.stringify(m));
