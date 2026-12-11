import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkDocument, checkNpmCommands, runSelftest } from './doc-code-drift-check.mjs';

const scriptPath = fileURLToPath(new URL('./doc-code-drift-check.mjs', import.meta.url));

test('过期模式逐项判红并给行号', () => {
  const cases = [
    ['v313', 'STALE-VERSION'],
    ['36 项', 'STALE-COUNT'],
    ['2,736,208', 'STALE-KPI-A'],
    ['265,687', 'STALE-KPI-B'],
    ['headless', 'STALE-HEADLESS'],
    ['当前基线', 'STALE-BASELINE-CURRENT'],
    ['现行基线', 'STALE-BASELINE-ACTIVE'],
  ];
  for (const [text, rule] of cases) {
    const hits = checkDocument('AGENTS.md', `第一行\n${text}\n`);
    assert.equal(hits.length, 1, text);
    assert.equal(hits[0].rule, rule);
    assert.equal(hits[0].line, 2);
  }
});

test('computeHit 仅允许无参数已删除声明，不允许旧调用示例', () => {
  assert.deepEqual(checkDocument('_memory/MECHANICS-CORE.md', '`computeHit()` 已删除。\n'), []);
  const hits = checkDocument('_memory/MECHANICS-CORE.md', '`computeHit(chr, skill)` 已删除。\n');
  assert.ok(hits.some((hit) => hit.rule === 'STALE-COMPUTEHIT'));
});

test('README npm 命令必须存在于 package scripts', () => {
  const scripts = { test: 'node --test', build: 'vite build', dev: 'vite' };
  assert.deepEqual(checkNpmCommands('ui-v2/README.md', 'npm test\nnpm run build\nnpm run dev\nnpm ci\n', scripts), []);
  const hits = checkNpmCommands('ui-v2/README.md', 'npm run missing\nnpm test\nnpm ci\n', scripts);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].rule, 'NPM-SCRIPT-MISSING');
  assert.equal(hits[0].value, 'missing');
});

test('--selftest 全绿且 CLI 支持 JSON', () => {
  const result = spawnSync(process.execPath, [scriptPath, '--selftest', '--json'], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.failed, 0);
  assert.ok(report.total >= 10);
});
