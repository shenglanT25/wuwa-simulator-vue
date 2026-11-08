import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  applyPlan('plan_zanfei'); recalc();
  var p=PLANS.find(x=>x.id==='plan_zanfei');
  var out=[];
  p.axis.forEach(function(r,i){ if(r.skill==='延1'||r.skill==='r1'||r.skill==='q'||r.skill==='e11'){ var hs=(LAST_RES.hits||[]).filter(function(h){return chrSame(h.chr,r.chr)&&h.sid===r.skill&&Math.abs(h.t-r.t)<1e-6;}); out.push({i:i,t:r.t,chr:r.chr,sid:r.skill,note:r.note,dmg:Math.round(hs.reduce((a,h)=>a+h.dmg,0)),mult:hs.map(h=>h.mult),ids:hs.map(h=>h.buffIds&&h.buffIds.slice(0,5))}); }});
  return JSON.stringify(out,null,1);
})()`));
