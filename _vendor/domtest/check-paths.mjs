// ============================================================================
// _vendor\domtest\check-paths.mjs —— 防「绝对盘符」回潮（v438 新增）
//
// 这套脚本躺平半年就是因为盘符：`const ROOT = 'C:/001STAR/鸣朝伤害模拟器2'` 与
// `url: 'file:///C:/001STAR/…'` 各写了一份，2026-11-08 搬家 + 2026-11-21 目录改名
// 两次都没人提醒。改成按脚本位置自推导之后，用这个脚本把规矩钉住：
// **本目录的 .mjs 里，代码（不是注释）不许出现任何 `盘符:` 形式的路径**。
//
// 跑法：node _vendor\domtest\check-paths.mjs      （退出码 0 = 干净）
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(['node_modules', 'npm-cache', '.git']);
const RE_DRIVE = /\b[A-Za-z]:[\\/]/;

/** 粗粒度剥离注释：块注释整段去掉，行注释按 `//` 去掉（字符串里的 `//` 只可能出现在 URL，本目录没有） */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((line) => {
    const i = line.indexOf('//');
    return i >= 0 ? line.slice(0, i) : line;
  }).join('\n');
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith('.mjs')) out.push(p);
  }
  return out;
}

console.log('=== domtest/check-paths：本目录代码里不得出现绝对盘符 ===');
console.log('扫描根:', HERE, '\n');

const files = walk(HERE).sort();
let bad = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const code = stripComments(src);
  const hits = [];
  code.split('\n').forEach((line, i) => {
    if (RE_DRIVE.test(line)) hits.push(`      第 ${i + 1} 行: ${line.trim().slice(0, 120)}`);
  });
  const rel = path.relative(HERE, f).replace(/\\/g, '/');
  if (hits.length) {
    bad++;
    console.log(`❌ ${rel}\n${hits.join('\n')}`);
  } else {
    console.log(`✅ ${rel}`);
  }
}

console.log(`\n共扫 ${files.length} 个 .mjs，命中 ${bad} 个文件`);
console.log(bad ? 'RESULT: FAIL —— 请把路径改成按脚本位置自推导（lib\\domtest.mjs 的 ROOT）' : 'RESULT: PASS');
process.exit(bad ? 1 : 0);
