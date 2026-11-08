import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('莫宁');return JSON.stringify((SKILLS['莫宁']||[]).map(function(s){return [s.id,s.name,(s.desc||'').slice(0,220)];}),null,1);})()`));
