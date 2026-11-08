import { boot } from './回归探针.mjs';
const { run } = await boot();
for (const n of ['桃祈','安可']) {
  console.log('### ' + n);
  console.log(run(`(function(){ ensureChar(${JSON.stringify(n)}); return JSON.stringify((SKILLS[${JSON.stringify(n)}]||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
}
