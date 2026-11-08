import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){
  ['菲比','赞妮','漂泊者-衍射'].forEach(ensureChar);
  function sk(chr,sid){var s=(SKILLS[chr]||[]).find(x=>x.id===sid||x.code===sid);return s?JSON.stringify(s):null;}
  var qdef=skillDef('漂泊者-衍射','q');
  var qfei=skillDef('菲比','q');
  return JSON.stringify({lumq:qdef, feiq:qfei, fe:first4cOf('漂泊者-衍射'), fei:first4cOf('菲比'), lumr1:sk('漂泊者-衍射','r1'), feir1:sk('菲比','r1')},null,1);
})()`));
