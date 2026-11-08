import { boot } from './回归探针.mjs';
const { run } = await boot();
const names = ['达妮娅','莫宁','散华','炽霞','卡卡罗'];
for (const n of names) {
  console.log('### ' + n);
  console.log(run(`(function(){ ensureChar(${JSON.stringify(n)}); return JSON.stringify((SKILLS[${JSON.stringify(n)}]||[]).map(function(s){return {id:s.id,name:s.name,type:s.type,mult:s.mult};})); })()`));
}
