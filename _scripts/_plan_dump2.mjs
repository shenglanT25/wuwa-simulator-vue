import { boot } from './回归探针.mjs';
const { run, errs } = await boot();
console.log('errs', errs);
console.log(run(`(function(){
  var p=PLANS.find(x=>x.id==='plan_zanfei');
  var out={team:p.team, cfg:{}, chars:{}};
  Object.keys(p.team).forEach(k=>{ var c=p.team[k]; if(c) out.chars[c]={name:(CHARS[c]||{}).name, elem:(CHARS[c]||{}).elem, wtype:(CHARS[c]||{}).wtype, cfg:ECHO_CONFIG[c], wp:(typeof wpOf==='function'?wpOf(c):null)}; });
  return JSON.stringify(out,null,1);
})()`));
