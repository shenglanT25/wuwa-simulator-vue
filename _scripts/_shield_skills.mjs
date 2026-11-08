import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){var out=[];for(var k in SKILLS){(SKILLS[k]||[]).forEach(function(s){if(/护盾/.test(s.desc||'')&&s.desc&&/获得.*护盾|生成.*护盾|提供.*护盾|附加.*护盾/.test(s.desc))out.push([k,s.id,s.name,(s.desc.match(/[^。]*护盾[^。]*。/)||[''])[0].slice(0,160)]);});}return JSON.stringify(out,null,1);})()`));
