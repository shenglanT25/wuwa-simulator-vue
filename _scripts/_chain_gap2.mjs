import fs from 'node:fs';
const want = new Set(['桃祈','坎特蕾拉','安可']);
for (const f of fs.readdirSync('_scripts/_appfeng-cache')) {
  if (!f.endsWith('.json')) continue;
  let d; try { d = JSON.parse(fs.readFileSync('_scripts/_appfeng-cache/' + f, 'utf8')); } catch { continue; }
  if (!want.has(d.name) || !d.mingzuo) continue;
  console.log('### ' + d.name);
  d.mingzuo.forEach((m, i) => console.log(`C${i + 1} ${m.name}: ${String(m.des || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()}`));
}
