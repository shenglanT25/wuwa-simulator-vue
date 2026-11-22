// ============================================================================
// _vendor\domtest\run-all.mjs —— DOM 级回归一条命令跑全套（v438 新增）
//
//   node _vendor\domtest\run-all.mjs
//
// 顺序是有意的：**先静态对账（不装页面）→ 再装页面跑行为**。
// 清单没对齐时后面所有 DOM 断言都不可信（少加载一张表 = 数字静默错），所以 check 一红
// 就立刻停（`--keep-going` 可强行继续，用于排查）。
//
// 覆盖什么 / 不覆盖什么、哪类改动必须跑它：见本目录 README.md。
// ============================================================================

import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEEP_GOING = process.argv.includes('--keep-going');

const SUITE = [
  { name: 'check-paths', kind: '静态', why: '本目录代码里不得出现绝对盘符（这套脚本躺半年的直接原因）' },
  { name: 'check-data-list', kind: '静态', why: '数据清单三处对齐（磁盘 / _manifest.js / html / 引擎 DATA_FILES）' },
  { name: 'smoke', kind: '行为', why: '装载 + KPI + 曲线逐点 + rAF 合帧当场见效 + 改回逐位还原' },
  { name: 'run', kind: '行为', why: '数据表在位 + 四个入口调用 + 弹窗节点 + file:// 源也能装载' },
  { name: 'click', kind: '行为', why: '真点击：🔍 / ⚙ / 编辑源数据 / ✎（初始页面，未经局部行更新）' },
  { name: 'verify-css', kind: '行为', why: '弹窗 CSS：position:fixed + 默认 display:none + .open → flex' },
  { name: 'structure', kind: '行为', why: '关键锚点祖先链对照（默认基线 _backup\\v350-tq.html）' },
  { name: 'withstate', kind: '行为', why: '带 localStorage 存档重启：行数 / KPI / 入口（存档兼容）' },
  { name: 'withstate2', kind: '行为', why: '带档重启后**原样写回**逐字相同（除 ts）+ ✎ 编辑器' },
];

console.log('=== domtest 全套 ===');
console.log('目录:', HERE);
console.log('脚本:', SUITE.map((s) => s.name + '.mjs').join(' ｜ '), '\n');

const results = [];
let stopped = false;
for (const s of SUITE) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(HERE, s.name + '.mjs')], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, cwd: HERE,
  });
  const out = (r.stdout || '') + (r.stderr || '');
  const ms = Date.now() - t0;
  const code = r.status === null ? -1 : r.status;
  const resultLine = (out.match(/\bRESULT: (PASS|FAIL)\b/g) || []).join(' + ') || `(退出码 ${code})`;
  results.push({ ...s, code, ms, resultLine, out });
  console.log(`── ${s.name.padEnd(16)} ${code === 0 ? '✅' : '❌'} ${resultLine}  （${(ms / 1000).toFixed(1)}s）`);
  console.log(`   目的：${s.why}`);
  if (code !== 0) {
    // 只把失败相关的行打出来，成功的不刷屏
    const bad = out.split('\n').filter((l) => /❌|ERROR|Error:|throw|FAILED|失败 [1-9]/.test(l));
    const detail = (bad.length
      ? bad.map((l) => '     ' + l.trim())
      : out.split('\n').slice(-12).map((l) => '     ' + l)).join('\n');
    console.log('   失败详情：');
    console.log(detail);
    if (s.kind === '静态' && !KEEP_GOING) { stopped = true; console.log('\n静态对账没过 —— 后面的行为断言不可信，已停（要强行跑加 --keep-going）'); break; }
  }
}

const bad = results.filter((x) => x.code !== 0);
console.log('\n=== 汇总 ===');
console.log(`跑了 ${results.length} ／ ${SUITE.length} 支，失败 ${bad.length} 支${bad.length ? '：' + bad.map((b) => b.name).join('、') : ''}${stopped ? '（提前中止）' : ''}`);
console.log(bad.length ? 'RESULT: FAIL' : 'RESULT: PASS');
process.exit(bad.length || stopped ? 1 : 0);
