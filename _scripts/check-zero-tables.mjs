import fs from 'node:fs';

const WW = 'C:/001STAR/鸣朝伤害模拟器2/_tmp/wutheringwiki/';
function strip(s) { return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(); }
function num(s) { const m = /([\d.]+)/.exec(String(s || '')); return m ? parseFloat(m[1]) : null; }

for (const id of [1406, 1607, 1602, 1105]) {
  const html = fs.readFileSync(WW + id + '.html', 'utf8');
  const clean = html.replace(/<!--[\s\S]*?-->/g, '');
  const tables = [...clean.matchAll(/<table class="damage-attribs">([\s\S]*?)<\/table>/g)];
  console.log('\n########', id, 'tables', tables.length);
  for (let ti = 0; ti < tables.length; ti++) {
    const before = clean.slice(Math.max(0, tables[ti].index - 600), tables[ti].index);
    const sid = (before.match(/toggle-(\d+)/) || [])[1];
    const rows = [...tables[ti][1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => strip(c[2])))
      .filter(r => r.length >= 14 && r[0] !== 'Entry#');
    const nz = rows.filter(r => (num(r[8]) || 0) > 0).length;
    console.log(`-- table ${ti} sid=${sid} rows=${rows.length} nonzero=${nz}`);
    for (const r of rows.slice(0, 6)) console.log(`   ${r[0]} | ${r[5]} | ${r[7]} | ${r[8]} | ${r[12]}`);
  }
}
