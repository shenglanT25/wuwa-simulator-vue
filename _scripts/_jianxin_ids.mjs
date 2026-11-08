import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('鉴心'); return JSON.stringify((SKILLS['鉴心']||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
