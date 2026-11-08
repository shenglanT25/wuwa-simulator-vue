import { boot } from "../回归探针.mjs";
const { run } = await boot();
run(`(function(){ window.__cap=[]; if(!window.__origRec) window.__origRec=TL.record;
TL.record=function(l,e,sd,r,na,ts){ window.__cap.push({chr:e.chr,sid:e.skill,sdEffect:sd.effect||"",gn:!!sd.gn,deepMult:r.deepMult,buffs:na.slice(),ids:(r.appliedBuffIds||[]).slice(),ec:null}); return window.__origRec.call(TL,l,e,sd,r,na,ts)}; return 1 })()`);
run(`applyPlan("plan_zanfei"); recalc(); 1`);
const out = run(`(function(){
  var h = window.__cap.filter(function(x){return x.sid==="z13"})[0];
  var ec = echoBonus(h.chr,"衍射","重击");
  var dep = h.buffs.filter(function(b){return ["deep","gndeep","effectdeep"].indexOf(b.zone)>=0})
    .map(function(b){return {id:b.id,zone:b.zone,value:b.value,eff:b.effect,applied:h.ids.indexOf(b.id)>=0}});
  return JSON.parse(JSON.stringify({chr:h.chr,sdEffect:h.sdEffect,gn:h.gn,deepMult:h.deepMult,ecGndeep:ec.gndeep,ecDeep:ec.deep,dep:dep}));
})()`);
console.log(JSON.stringify(out,null,1));
