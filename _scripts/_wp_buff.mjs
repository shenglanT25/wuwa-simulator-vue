import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  applyPlan('plan_zanfei'); recalc();
  var b=(LAST_RES.buffs||[]).filter(function(x){return x.id && x.id.indexOf('wp:zan')===0;});
  return JSON.stringify(b,null,1);
})()`));
