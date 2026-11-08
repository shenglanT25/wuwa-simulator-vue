import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  return JSON.stringify((BUFFS||[]).filter(function(b){
    return b.chain && b.dur < 999 && !b.skill && !(b.skills&&b.skills.length) && !b.onEffect && !b.fromSet && !b.needFlag;
  }).map(function(b){return {id:b.id,chr:b.chr,chain:b.chain,dur:b.dur,zone:b.zone,value:b.value,name:b.name};}),null,1);
})()`));
