import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('景燃');return JSON.stringify({keys:Object.keys(SKILLS).filter(function(k){return /景燃|jingran|jr/.test(k);}),sk:(SKILLS['景燃']||[]).map(function(s){return [s.id,s.mult];})});})()`));
