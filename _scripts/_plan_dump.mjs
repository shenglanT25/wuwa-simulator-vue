import { boot } from './回归探针.mjs';
const { run, errs } = await boot();
console.log('errs', errs);
console.log(run(`(function(){
  var p=PLANS.find(x=>x.id==='plan_zanfei');
  var out={plan:p, cfg:{}, chars:{}, weapons:{}};
  ['zan','fei','shou','jin','zhe','lumine'].forEach(k=>{ if(ECHO_CONFIG[k]) out.cfg[k]=ECHO_CONFIG[k]; });
  p.axis.forEach(r=>{ out.chars[r.chr]=1; });
  Object.keys(out.chars).forEach(k=>{
    out.chars[k]={name:(CHARS[k]||{}).name, elem:(CHARS[k]||{}).elem, wtype:(CHARS[k]||{}).wtype, cfg:ECHO_CONFIG[k], wp:(typeof wpOf==='function'?wpOf(k):null)};
  });
  return JSON.stringify(out,null,1);
})()`));
