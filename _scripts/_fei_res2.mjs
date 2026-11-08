import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('菲比');return JSON.stringify((SKILLS['菲比']||[]).filter(function(s){return /祈愿|福音|默祷|镜之环/.test(s.desc||'');}).map(function(s){return {id:s.id,name:s.name,desc:s.desc.replace(/<[^>]+>/g,'')};}),null,1);})()`));
