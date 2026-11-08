import { boot } from './回归探针.mjs';
const { run } = await boot();
const out = run(`(function(){
  function dump(chr, ids){
    var o={};
    ids.forEach(function(id){ var s=(SKILLS[chr]||[]).find(x=>x.id===id||x.code===id); if(s) o[id]={name:s.name,type:s.type,types:s.types,castTypes:s.castTypes,elem:s.elem,mult:s.mult,hits:s.hits,tag:s.tag,effect:s.effect,applyEffect:s.applyEffect,applyStacks:s.applyStacks,branch:s.branch,desc:(s.desc||'').slice(0,180)}; });
    return o;
  }
  return JSON.stringify({fei:dump('菲比',['r1','e11','q','a12','a13','a14','z21','延1']), lum:dump('漂泊者-衍射',['r1','q','e11','e12','a02','a03','a11','a12','谐1']), zan:dump('赞妮',['e01','e11','a3','a4','r01','z11','z12','z13','q','变1'])},null,1);
})()`);
console.log(out);
