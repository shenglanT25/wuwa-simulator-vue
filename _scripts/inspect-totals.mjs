import fs from 'node:fs';

const j = JSON.parse(fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_scripts/_appfeng-cache/1505.json', 'utf8'));
for (const sk of j.skill) {
  const rows = (sk.skillInfo || []).filter(x => /回复协奏能量/.test(x.name));
  console.log(sk.id, sk.type, sk.name, '| concerto rows:', rows.length ? rows.map(r => r.array[9]).join(',') : 'none');
}
