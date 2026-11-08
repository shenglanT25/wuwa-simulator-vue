import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  var names=(DATA_CHAR_DB||[]).map(function(x){return x.k;});
  return JSON.stringify(names.filter(function(n){return !(BUFFS||[]).some(function(b){return b.chain && chrSame(b.chr,n);});}),null,1);
})()`));
