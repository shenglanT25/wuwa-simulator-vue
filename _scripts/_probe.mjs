import { boot } from './回归探针.mjs';
const { run, errs } = await boot();
console.log('errs', errs);
try { console.log(run("Object.keys(SKILLS||{}).length")); } catch(e) { console.log('RUNERR', e.message); }
