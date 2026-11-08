import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){['今汐','折枝'].forEach(ensureChar);var jb=BUFFS.filter(x=>x.id==='jin_c1_skl')[0];return JSON.stringify({jb:!!jb,e11:Engine.Damage.hit('jin','e11',[jb],1000,null,1,0),e42:Engine.Damage.hit('jin','e42',[jb],1000,null,1,0)});})()`));
