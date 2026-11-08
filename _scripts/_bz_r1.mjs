import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('白芷');var a=SKILLS['白芷']||[];return JSON.stringify(a.filter(function(s){return s.id==='r1'||s.id==='r2'||s.id==='r11';}),null,1);})()`));
