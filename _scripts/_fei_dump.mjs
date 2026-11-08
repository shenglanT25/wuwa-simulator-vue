import { boot } from './回归探针.mjs';
import fs from 'node:fs';
const { run } = await boot();
const out = run(`(function(){ensureChar('菲比');return JSON.stringify((SKILLS['菲比']||[]).map(function(s){return {id:s.id,name:s.name,desc:s.desc};}));})()`);
fs.writeFileSync('_scripts/_fei_skills.json', out, 'utf8');
console.log('ok');
