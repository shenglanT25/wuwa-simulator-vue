import { boot } from './回归探针.mjs';
const { run } = await boot();
const out = run(`(function(){
  function gather(mode){
    CRIT_MODE=mode; applyPlan('plan_zanfei'); recalc();
    var p=PLANS.find(x=>x.id==='plan_zanfei'); var o={};
    p.axis.forEach(function(r,i){
      var nums=(String(r.note||'').match(/\\d[\\d,]*/g)||[]).map(function(s){return parseInt(s.replace(/,/g,''),10);}).filter(function(n){return n>100;});
      if(!nums.length) return;
      var hs=(LAST_RES.hits||[]).filter(function(h){return chrSame(h.chr,r.chr)&&String(h.sid)===String(r.skill)&&Math.abs((h.t||0)-(r.t||0))<1e-6;});
      o[i]={note:nums[0],dmg:Math.round(hs.reduce(function(a,h){return a+(h.detail.dmgVal||0);},0)),n:hs.length};
    });
    return o;
  }
  var e=gather('expect'), c=gather('crit');
  var rows=[];
  Object.keys(e).forEach(function(i){ rows.push({i:+i,note:e[i].note,exp:e[i].dmg,crit:c[i].dmg,ratio:c[i].dmg/e[i].note,expRatio:e[i].dmg/e[i].note,n:e[i].n}); });
  CRIT_MODE='expect'; applyPlan('plan_zanfei'); recalc();
  return JSON.stringify(rows,null,1);
})()`);
console.log(out);
