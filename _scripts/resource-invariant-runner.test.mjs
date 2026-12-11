import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  EXPECTED_IDS, checkManifest, classifyResult, runManifest, runSelftest, validateManifest,
} from './resource-invariant-runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(HERE, 'resource-invariant-runner.mjs');
const manifestPath = path.join(HERE, 'resource-invariants.json');
const sourceManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

function fixtureRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'resource-invariants-test-'));
}
function fixtureManifest(root) {
  fs.writeFileSync(path.join(root, 'evidence.txt'), 'evidence\n');
  return {
    schemaVersion: 1,
    invariants: EXPECTED_IDS.map((id) => ({
      id, name: id, criterion: 'criterion', status: 'partial',
      commands: [{ command: process.execPath, args: ['-e', 'process.stdout.write("ok\\n")'], anchor: 'fixture' }],
      evidence: ['evidence.txt'], reverseProof: 'reverse proof',
    })),
  };
}
function cli(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });
}

test('正式 manifest 完整覆盖 I1~I18 且证据文件存在', () => {
  assert.deepEqual(sourceManifest.invariants.map((x) => x.id), EXPECTED_IDS);
  const report = checkManifest(sourceManifest, ROOT);
  assert.equal(report.ok, true, report.errors.join('\n'));
  assert.equal(report.counts.covered, 7);
  assert.equal(report.counts.partial, 11);
  assert.equal(report.counts.missing, 0);
  assert.equal(report.coverageComplete, false, 'partial 不得冒充完整覆盖');
});

test('缺条目、缺证据、空命令与空锚点均被拦截', () => {
  const root = fixtureRoot();
  try {
    const base = fixtureManifest(root);
    const absent = structuredClone(base);
    absent.invariants.pop();
    assert.match(validateManifest(absent, root).errors.join('\n'), /I18/);

    fs.rmSync(path.join(root, 'evidence.txt'));
    assert.match(validateManifest(base, root).errors.join('\n'), /证据文件不存在/);

    fs.writeFileSync(path.join(root, 'evidence.txt'), 'evidence\n');
    const emptyCommand = structuredClone(base);
    emptyCommand.invariants[0].commands = [];
    assert.match(validateManifest(emptyCommand, root).errors.join('\n'), /commands 为空/);
    const emptyAnchor = structuredClone(base);
    emptyAnchor.invariants[0].commands[0].anchor = '';
    assert.match(validateManifest(emptyAnchor, root).errors.join('\n'), /测试锚点为空/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('--run 串行记录真实 exit，命令失败不通过', () => {
  const root = fixtureRoot();
  try {
    const manifest = fixtureManifest(root);
    manifest.invariants[0].commands[0].args = ['-e', 'process.exit(7)'];
    const report = runManifest(manifest, root);
    assert.equal(report.ok, false);
    assert.equal(report.results[0].exitCode, 7);
    assert.equal(report.results[0].status, 'FAIL');
    assert.equal(report.counts.failed, 1);
    assert.equal(report.counts.passed, 17);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('SKIP、EPERM、超时不计 PASS', () => {
  const skip = classifyResult({ status: 0, stdout: '[SKIP] no capability', stderr: '' });
  assert.deepEqual({ status: skip.status, pass: skip.pass }, { status: 'SKIP', pass: false });
  const eperm = classifyResult({ status: null, error: Object.assign(new Error('denied'), { code: 'EPERM' }) });
  assert.equal(eperm.status, 'SKIP');
  assert.equal(eperm.pass, false);
  const timeout = classifyResult({ status: null, timedOut: true, signal: 'SIGTERM' });
  assert.equal(timeout.status, 'SKIP');
  assert.equal(timeout.pass, false);
});

test('status=missing 如实输出且失败；partial 命令成功仍不升级 covered', () => {
  const root = fixtureRoot();
  try {
    const manifest = fixtureManifest(root);
    const partial = runManifest(manifest, root);
    assert.equal(partial.ok, true);
    assert.equal(partial.coverageComplete, false);
    assert.equal(partial.counts.partial, 18);
    manifest.invariants[0].status = 'missing';
    const report = checkManifest(manifest, root);
    assert.equal(report.ok, false);
    assert.deepEqual(report.missing, ['I1']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('--json 可解析，--check 与 --selftest 退出码真实', () => {
  const check = cli(['--check', '--json']);
  assert.equal(check.status, 0, check.stderr);
  assert.equal(JSON.parse(check.stdout).ok, true);
  const selftest = cli(['--selftest', '--json']);
  assert.equal(selftest.status, 0, selftest.stderr);
  assert.equal(JSON.parse(selftest.stdout).ok, true);
  assert.equal(runSelftest().ok, true);
});
