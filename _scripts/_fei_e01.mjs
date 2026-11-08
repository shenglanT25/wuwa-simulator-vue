import { boot } from './回归探针.mjs';
const { run } = await boot();
console.log(run(`(function(){ ensureChar('菲比'); var s=(SKILLS['菲比']||[]).filter(function(x){return x.id==='e01';})[0]; return JSON.stringify(s); })()`));
