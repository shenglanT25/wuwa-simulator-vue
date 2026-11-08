import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('坎特蕾拉'); return JSON.stringify((SKILLS['坎特蕾拉']||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
