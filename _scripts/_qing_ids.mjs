import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('清宵'); return JSON.stringify((SKILLS['清宵']||[]).map(function(s){return {id:s.id,name:s.name,type:s.type,mult:s.mult};}),null,1); })()`));
