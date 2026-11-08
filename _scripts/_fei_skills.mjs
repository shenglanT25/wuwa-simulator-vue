import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('菲比'); return JSON.stringify((SKILLS['菲比']||[]).map(function(s){return {id:s.id,name:s.name,type:s.type,mult:s.mult,desc:(s.desc||'').replace(/<[^>]+>/g,'').slice(0,90)};}),null,1); })()`));
