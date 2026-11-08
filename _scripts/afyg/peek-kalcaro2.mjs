import fs from 'node:fs';
const p = 'C:/001STAR/鸣朝伤害模拟器2/data/角色-技能.js';
const s = fs.readFileSync(p, 'utf8');
for (const code of ['变01', '变02', '变11']) {
  let idx = -1;
  const needle = `"code":"${code}"`;
  while ((idx = s.indexOf(needle, idx + 1)) >= 0) {
    const ctx = s.slice(idx, idx + 200);
    if (ctx.includes('掠影') || ctx.includes('必要的手段') || ctx.includes('卡卡罗') || s.slice(idx - 3000, idx).includes('卡卡罗')) {
      console.log('>>>', code, 'at', idx);
      console.log(ctx.replace(/\n/g, ' ').slice(0, 200));
      console.log('---');
    }
  }
}
