import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  applyPlan('plan_zanfei'); recalc();
  var out=[];
  LAST_RES.hits.forEach(function(h){
    if(['fei_set_atk','fei_wp_gndeep','wp:zan:0','wp:zan:1'].some(function(id){return (h.buffIds||[]).indexOf(id)>=0;})){
      out.push({t:h.t,chr:h.chr,sid:h.sid,ids:(h.buffIds||[]).filter(function(id){return id.indexOf('fei')>=0||id.indexOf('wp:zan')>=0;}),dmg:Math.round(h.dmg)});
    }
  });
  return JSON.stringify(out.slice(0,40),null,1);
})()`));
