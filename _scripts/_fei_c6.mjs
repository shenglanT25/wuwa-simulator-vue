import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  ensureChar('菲比');
  var cfg=ECHO_CONFIG['菲比']; cfg.chain=6;
  var b=BUFFS.filter(function(x){return x.id==='fei_c6_atk';})[0];
  var act=Engine.Buff.isActive(b,{ev:{t:1,chr:'菲比',skill:'e01'},axisChrs:new Set(['菲比']),targetState:{},appliedEffects:new Set(),cfg:function(c){return ECHO_CONFIG[c]||{};}});
  var r=runSimulation([{t:1,chr:'菲比',skill:'e01',mult:null,times:1,res:0,note:''}]);
  return JSON.stringify({b:b,act:act,h:r.hits[0]&&{sid:r.hits[0].sid,ids:r.hits[0].buffIds},z:r.hits[0]&&r.hits[0].dmg});
})()`));
