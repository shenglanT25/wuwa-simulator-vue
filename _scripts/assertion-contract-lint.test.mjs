import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extractCBlocks, lintRepo, lintSource, runSelftest } from './assertion-contract-lint.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(HERE, 'assertion-contract-lint.mjs');
const GIT = process.env.GIT || 'git';
const COMPLETE = `// C900 成对臂：链 0 无、链 1 有；改坏后必红，还原后复绿。
let c900 = false, n900 = "";
try {
  const base = run("window.Mech.initTeam([])");
  const after = run("window.Mech.initTeam([])");
  const tamper = true;
  const back = base;
  c900 = base === after && tamper && back === base;
} catch (e) { n900 = String(e); }
add("C900", "fixture", c900, n900);
`;

function cli(args, cwd = ROOT) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' });
}

test('提取 C 号块并识别生产调用/成对臂/改坏/还原', () => {
  const blocks = extractCBlocks(COMPLETE);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].id, 'C900');
  const report = lintSource(COMPLETE, { strict: true });
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  assert.deepEqual(report.findings[0].evidence, { productionCall: true, pairedArms: true, tamper: true, restore: true });
});

test('缺关键证据默认 warn，strict exit 1；JSON 可解析', () => {
  const source = COMPLETE.replace(/反向|改坏|还原|复绿/g, '').replaceAll('tamper', 'marker').replaceAll('back', 'other').replaceAll('run("window.Mech.initTeam([])")', '1');
  const warn = lintSource(source);
  assert.equal(warn.ok, true);
  assert.equal(warn.findings[0].ok, false);
  assert.deepEqual(warn.findings[0].missing, ['生产调用', '改坏证据', '还原证据']);
  const strict = lintSource(source, { strict: true });
  assert.equal(strict.ok, false);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'assertion-lint-test-'));
  try {
    const file = path.join(root, 'fixture.mjs');
    fs.writeFileSync(file, source);
    const normal = cli(['--file', file, '--json'], root);
    const hard = cli(['--file', file, '--strict', '--json'], root);
    assert.equal(normal.status, 0, normal.stderr);
    assert.equal(hard.status, 1, hard.stderr);
    assert.equal(JSON.parse(normal.stdout).counts.incomplete, 1);
    assert.equal(JSON.parse(hard.stdout).ok, false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('普通代码不误杀，非 C 号 add 不进入契约检查', () => {
  const report = lintSource('function add(a,b){ return a+b; }\nconst value = Mech.value;\n', { strict: true });
  assert.equal(report.ok, true);
  assert.equal(report.scanned, 0);
});

test('--base 只检查相对 ref 新增 C 号，不误报旧块', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'assertion-lint-git-'));
  const runGit = (...args) => {
    const result = spawnSync(GIT, args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  try {
    fs.mkdirSync(path.join(root, '_scripts'), { recursive: true });
    const file = path.join(root, '_scripts', 'test-engine.mjs');
    const old = COMPLETE.replaceAll('C900', 'C100').replaceAll('c900', 'c100').replaceAll('n900', 'n100');
    fs.writeFileSync(file, old);
    runGit('init', '-q');
    runGit('config', 'user.email', 'fixture@example.invalid');
    runGit('config', 'user.name', 'fixture');
    runGit('add', '_scripts/test-engine.mjs');
    runGit('commit', '-qm', 'base');
    fs.appendFileSync(file, COMPLETE.replaceAll('run("window.Mech.initTeam([])")', '1'));
    const report = lintRepo(root, { base: 'HEAD', strict: true });
    assert.equal(report.findings.length, 1);
    assert.equal(report.findings[0].id, 'C900');
    assert.equal(report.findings[0].ok, false);
    assert.equal(report.ok, false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('正式仓库默认 diff 可运行，selftest 全绿', () => {
  const report = lintRepo(ROOT, { base: 'HEAD' });
  assert.equal(report.findings.length, 0, '本 lane 未改 test-engine，不应新增 C 号');
  assert.equal(report.ok, true);
  assert.equal(runSelftest().ok, true);
  const selftest = cli(['--selftest', '--json']);
  assert.equal(selftest.status, 0, selftest.stderr);
  assert.equal(JSON.parse(selftest.stdout).ok, true);
});
