import { boot } from './回归探针.mjs';
const { run } = await boot();
const out = run(`(function(){
  applyPlan('plan_zanfei'); recalc();
  var p=PLANS.find(x=>x.id==='plan_zanfei');
  var rows=[];
  p.axis.forEach(function(r,i){
    var nums=(String(r.note||'').match(/\\d[\\d,]*/g)||[]).map(function(s){return parseInt(s.replace(/,/g,''),10);}).filter(function(n){return n>100;});
    var hs=(LAST_RES.hits||[]).filter(function(h){return chrSame(h.chr,r.chr)&&String(h.sid)===String(r.skill)&&Math.abs((h.t||0)-(r.t||0))<1e-6;});
    var d=hs.reduce(function(a,h){return a+(h.detail.dmgVal||0);},0);
    if(nums.length) rows.push({i:i,t:r.t,chr:r.chr,skill:r.skill,note:r.note,nums:nums,dmg:Math.round(d),hits:hs.length});
  });
  return JSON.stringify(rows,null,1);
})()`);
console.log(out);
