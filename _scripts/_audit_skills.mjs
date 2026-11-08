import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  ['漂泊者-衍射','赞妮','菲比'].forEach(ensureChar);
  function all(chr){ return (SKILLS[chr]||[]).map(function(s){return {id:s.id,name:s.name,type:s.type,mult:s.mult,effect:s.effect,applyEffect:s.applyEffect,desc:(s.desc||'').replace(/\\n/g,' ')};}); }
  return JSON.stringify({lum:all('漂泊者-衍射'), zan:all('赞妮')},null,1);
})()`));
