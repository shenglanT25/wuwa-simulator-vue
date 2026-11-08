import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('漂泊者-湮灭'); return JSON.stringify((SKILLS['漂泊者-湮灭']||[]).map(function(s){return [s.id,s.name];})); })()`));
