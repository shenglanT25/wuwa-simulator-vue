import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  ensureChar('jin');ensureChar('zhe');
  var jb=BUFFS.filter(x=>x.id==='jin_c1_skl')[0];
  var zb=BUFFS.filter(x=>x.id==='zhe_c4_atk')[0];
  function on(b,chr,sk){return Engine.Buff.isActive(b,{ev:{t:1,chr:chr,skill:sk},axisChrs:new Set([chr]),targetState:{},appliedEffects:new Set(),cfg:function(c){return ECHO_CONFIG[c]||{};}});}
  return JSON.stringify({jb:jb,j42:on(jb,'jin','e42'),j11:on(jb,'jin','e11'),zb:zb,zr:on(zb,'zhe','r1')});
})()`));
