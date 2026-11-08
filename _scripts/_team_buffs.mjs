import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  var arr=(BUFFS||[]).filter(function(b){return b.chr && b.chr!=='*' && !b.team && !b.forChr && b.scope!=='team' && b.scope!=='onfield' && /全队|队伍|队友|下一个|登场|所有角色|附近/.test(b.name||'');});
  return JSON.stringify(arr.map(function(b){return {id:b.id,chr:b.chr,zone:b.zone,value:b.value,name:b.name,scope:b.scope,team:b.team,forChr:b.forChr};}),null,1);
})()`));
