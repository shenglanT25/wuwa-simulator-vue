import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  function find(n){ for(const wt in WEAPON_DB){ for(const w of WEAPON_DB[wt]) if(w.n===n) return w; } return null; }
  var w=find('焰光裁定');
  return JSON.stringify(w,null,1);
})()`));
