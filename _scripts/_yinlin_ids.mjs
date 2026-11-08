import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('吟霖'); return JSON.stringify((SKILLS['吟霖']||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
