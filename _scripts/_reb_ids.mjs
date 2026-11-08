import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('丽贝卡'); return JSON.stringify((SKILLS['丽贝卡']||[]).map(function(s){return [s.id,s.name,s.mult];})); })()`));
