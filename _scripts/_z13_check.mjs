import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  ensureChar('赞妮');
  function mk(res){return [{t:1,chr:'zan',skill:'r01',mult:null,times:1,res:0,note:''},{t:2,chr:'zan',skill:'z13',mult:null,times:1,res:res,note:''}];}
  var a=runSimulation(mk(0)), b=runSimulation(mk(40));
  var za=a.hits.filter(h=>h.sid==='z13')[0], zb=b.hits.filter(h=>h.sid==='z13')[0];
  return JSON.stringify({a:za&&{mult:za.mult,dmg:za.dmg,zf:za.zf,detailMult:za.detail.mult},b:zb&&{mult:zb.mult,dmg:zb.dmg,zf:zb.zf,detailMult:zb.detail.mult}});
})()`));
