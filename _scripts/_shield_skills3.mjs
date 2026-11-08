import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){(DATA_CHAR_DB||[]).forEach(function(x){try{ensureChar(x.k);}catch(e){}});var out=[];for(var k in SKILLS){(SKILLS[k]||[]).forEach(function(s){if((s.desc||'').indexOf('护盾')>=0)out.push([k,s.id,s.name,(s.desc||'').slice(0,260)]);});}return JSON.stringify(out,null,1);})()`));
