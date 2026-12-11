import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkScope, evaluateFiles, runSelftest, violationOf } from './check-commit-scope.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(HERE, 'check-commit-scope.mjs');
const GIT = process.env.GIT || 'git';

function cli(args, cwd = ROOT) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' });
}
function git(root, ...args) {
  const result = spawnSync(GIT, args, { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

test('禁止路径全部拦截，正常路径通过，空变更失败', () => {
  for (const file of ['dist/a.js', 'a/dist/b.js', '_export/x.json', 'ui-v2.zip', 'nested/ui-v2.zip', '.jxai/tmp/x', 'node_modules/x.js', 'a/node_modules/x.js']) {
    const report = evaluateFiles([file]);
    assert.equal(report.ok, false, file);
    assert.equal(report.violations[0].path, file.replaceAll('\\', '/'));
  }
  for (const file of ['_scripts/a.mjs', '.github/workflows/ci.yml', 'distribution/a.md', '_exports/a.json']) {
    assert.equal(violationOf(file), null, file);
    assert.equal(evaluateFiles([file]).ok, true, file);
  }
  const empty = evaluateFiles([]);
  assert.equal(empty.ok, false);
  assert.equal(empty.errors[0].code, 'EMPTY_CHANGE');
});

test('默认读取 cached，--base 读取 ref...HEAD', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'commit-scope-test-'));
  try {
    git(root, 'init', '-q');
    git(root, 'config', 'user.email', 'fixture@example.invalid');
    git(root, 'config', 'user.name', 'fixture');
    fs.mkdirSync(path.join(root, '_scripts'), { recursive: true });
    fs.writeFileSync(path.join(root, '_scripts', 'ok.mjs'), 'ok\n');
    git(root, 'add', '_scripts/ok.mjs');
    const staged = cli(['--root', root, '--json'], root);
    assert.equal(staged.status, 0, staged.stderr);
    assert.deepEqual(JSON.parse(staged.stdout).files, ['_scripts/ok.mjs']);
    git(root, 'commit', '-qm', 'normal');
    fs.mkdirSync(path.join(root, '_export'), { recursive: true });
    fs.writeFileSync(path.join(root, '_export', 'bad.json'), '{}\n');
    git(root, 'add', '_export/bad.json');
    git(root, 'commit', '-qm', 'bad');
    const base = cli(['--root', root, '--base', 'HEAD~1', '--json'], root);
    assert.equal(base.status, 1, base.stderr);
    const report = JSON.parse(base.stdout);
    assert.equal(report.mode, 'diff:HEAD~1...HEAD');
    assert.deepEqual(report.files, ['_export/bad.json']);
    assert.equal(report.violations.length, 1);
    assert.equal(checkScope(root, { base: 'HEAD~1' }).ok, false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('--json 输出真实状态，selftest 全绿', () => {
  assert.equal(runSelftest().ok, true);
  const result = cli(['--selftest', '--json']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).ok, true);
});
