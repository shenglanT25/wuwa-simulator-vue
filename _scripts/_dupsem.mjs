import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  var m={},d=[];
  (BUFFS||[]).forEach(function(b){ if(!b.chain) return; var k=[b.chr,b.chain,b.zone,b.value].join('|'); if(m[k]) d.push({k:k,a:m[k],b:b.id}); else m[k]=b.id; });
  return JSON.stringify(d,null,1);
})()`));
