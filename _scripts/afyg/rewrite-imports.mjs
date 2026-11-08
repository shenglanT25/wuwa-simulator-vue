// 把 vendor 进来的 afyg 计算源码的 import 路径改成 Node 可直接解析的相对路径。
// 只改 import 字符串，不动任何逻辑 —— 保证跑的是他们的原版公式。
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, '..', '..', '_vendor', 'afyg-calc');

const ALIAS = [
  ['$lib/consts/game-terms', './game-terms.ts'],
  ['$lib/consts/stat-data', './stat-data.ts'],
  ['$lib/consts/effect-data', './effect-data.ts'],
  ['$lib/consts/tune-data', './tune-data.ts'],
  ['$lib/data/char-info.svelte', './stub-char-info.ts'],
  ['$lib/utils/rich-text', './rich-text.ts'],
];

const rewritten = [];
for (const name of (await readdir(DIR)).filter((f) => f.endsWith('.ts'))) {
  if (name.startsWith('stub-')) continue;
  const p = join(DIR, name);
  let src = await readFile(p, 'utf8');
  const before = src;

  for (const [from, to] of ALIAS) {
    src = src.split(`'${from}'`).join(`'${to}'`);
  }
  // 相对导入补 .ts 后缀（Node ESM 要求显式扩展名）
  src = src.replace(/from '(\.\/[^']+)'/g, (m, spec) =>
    spec.endsWith('.ts') ? m : `from '${spec}.ts'`
  );

  if (src !== before) {
    await writeFile(p, src, 'utf8');
    rewritten.push(name);
  }
}
console.log('rewritten:', rewritten.join(', ') || '(none)');
