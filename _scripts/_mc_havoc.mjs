import fs from 'node:fs';
for (const f of fs.readdirSync('_scripts/_appfeng-cache')) {
  if (!f.endsWith('.json')) continue;
  let d; try { d = JSON.parse(fs.readFileSync('_scripts/_appfeng-cache/' + f, 'utf8')); } catch { continue; }
  if (d.name !== '漂泊者·湮灭' || !d.mingzuo) continue;
  d.mingzuo.forEach((m, i) => console.log(`C${i + 1} ${m.name}: ${String(m.des || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()}`));
}
