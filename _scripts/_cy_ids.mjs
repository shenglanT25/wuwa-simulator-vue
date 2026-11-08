import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('仇远'); return JSON.stringify((SKILLS['仇远']||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
