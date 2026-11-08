import fs from 'node:fs';
import { boot } from './回归探针.mjs';
const { run } = await boot();
const caches = fs.readdirSync('_scripts/_appfeng-cache').filter(f => f.endsWith('.json'));
const rows = [];
for (const f of caches) {
  let d; try { d = JSON.parse(fs.readFileSync('_scripts/_appfeng-cache/' + f, 'utf8')); } catch { continue; }
  if (!d.mingzuo || !d.name) continue;
  const clean = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  d.mingzuo.forEach((m, i) => {
    const desc = clean(m.des);
    const damage = /伤害|暴击|攻击|加深|减抗|倍率|无视|穿透|最终|衍射|光噪|普攻|重击|共鸣技能|共鸣解放|生命|防御/.test(desc);
    const id = run(`(function(){
      var cn=${JSON.stringify(d.name)}, ch=${i+1};
      var arr=(BUFFS||[]).filter(function(b){ return b.chain===ch && (b.chr===cn || (typeof chrSame==='function' && chrSame(b.chr,cn))); });
      return arr.map(function(b){return b.id;});
    })()`);
    if (damage && (!id || !id.length)) rows.push({ name: d.name, chain: i + 1, title: m.name, desc, cache: f });
  });
}
fs.writeFileSync('_scripts/_chain_gaps.json', JSON.stringify(rows, null, 1), 'utf8');
console.log('gaps', rows.length);
for (const r of rows.slice(0, 80)) console.log(`${r.name}\t${r.chain}\t${r.title}\t${r.desc.slice(0, 120)}`);
