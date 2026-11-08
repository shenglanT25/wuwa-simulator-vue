import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('布兰特');var a=SKILLS['布兰特']||[];return JSON.stringify(a.filter(function(s){return /盾|护盾|a11|a12/.test(s.id+(s.name||'')+(s.desc||''));}).map(function(s){return {id:s.id,name:s.name,desc:(s.desc||'').slice(0,500)};}),null,1);})()`));
