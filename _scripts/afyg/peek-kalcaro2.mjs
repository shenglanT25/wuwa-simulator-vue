import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const p = WS + '/data/角色-技能.js';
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
