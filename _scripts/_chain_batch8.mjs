import fs from 'node:fs';
const want = new Set(['嘉贝莉娜','露帕','奥古斯塔','琳奈']);
for (const f of fs.readdirSync('_scripts/_appfeng-cache')) {
  if (!f.endsWith('.json')) continue;
  let d; try { d = JSON.parse(fs.readFileSync('_scripts/_appfeng-cache/' + f, 'utf8')); } catch { continue; }
  if (!want.has(d.name) || !d.mingzuo) continue;
  console.log('### ' + d.name);
  d.mingzuo.forEach((m, i) => {
    const desc = String(m.des || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    console.log(`C${i + 1} ${m.name}: ${desc}`);
  });
}
