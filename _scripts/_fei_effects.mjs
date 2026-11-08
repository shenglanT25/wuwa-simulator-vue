import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ensureChar('菲比');var n=Object.keys(CHARS).filter(function(k){return chrCN(k)==='菲比';})[0];return JSON.stringify({key:n,effects:(CHARS[n]||{}).effects,prop:CHARS[n]});})()`));
