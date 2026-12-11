#!/usr/bin/env node
// 暂存/提交范围闸：默认读 git diff --cached --name-only；--base <ref> 读 git diff --name-only <ref>...HEAD。
// 禁止 dist/、_export/、ui-v2.zip、.jxai/、node_modules/；空变更也失败。
// 用法：
//   node _scripts/check-commit-scope.mjs [--json]
//   node _scripts/check-commit-scope.mjs --base <ref> [--root <repo>] [--json]
//   node _scripts/check-commit-scope.mjs --selftest [--json]
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GIT = process.env.GIT || 'git';
const BANNED_SEGMENTS = new Set(['dist', '_export', '.jxai', 'node_modules']);

export function parseArgs(argv) {
  const options = { root: process.cwd(), base: null, json: false, selftest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--base' || arg === '--root') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      options[arg.slice(2)] = arg === '--root' ? path.resolve(value) : value;
    } else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

export function violationOf(rawPath) {
  const normalized = String(rawPath || '').replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
  const segments = normalized.split('/').filter(Boolean);
  if (!normalized) return { path: normalized, reason: '空路径' };
  if (segments.includes('ui-v2.zip') || path.posix.basename(normalized) === 'ui-v2.zip') {
    return { path: normalized, reason: '禁止提交 ui-v2.zip' };
  }
  const banned = segments.find((segment) => BANNED_SEGMENTS.has(segment));
  if (banned) return { path: normalized, reason: `禁止目录段：${banned}/` };
  return null;
}

export function evaluateFiles(files) {
  const unique = [...new Set((files || []).map((x) => String(x).replaceAll('\\', '/')))].sort();
  const violations = unique.map(violationOf).filter(Boolean);
  const errors = unique.length === 0 ? [{ code: 'EMPTY_CHANGE', message: '变更文件清单为空' }] : [];
  return { ok: unique.length > 0 && violations.length === 0, mode: 'fixture', files: unique, violations, errors };
}

function gitFiles(root, args) {
  const result = spawnSync(GIT, args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  if (result.error || result.status !== 0) {
    const error = new Error(`git ${args.join(' ')} 失败：${result.error?.message || result.stderr || `exit ${result.status}`}`);
    error.exitCode = 2;
    throw error;
  }
  return result.stdout.split('\0').filter(Boolean);
}

export function checkScope(root, { base = null } = {}) {
  root = path.resolve(root);
  const files = base
    ? gitFiles(root, ['diff', '--name-only', '-z', `${base}...HEAD`])
    : gitFiles(root, ['diff', '--cached', '--name-only', '-z']);
  const report = evaluateFiles(files);
  report.mode = base ? `diff:${base}...HEAD` : 'cached';
  report.root = root;
  return report;
}

function git(root, args) {
  const result = spawnSync(GIT, args, { cwd: root, encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || `git exit ${result.status}`);
  return result.stdout;
}

export function runSelftest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'commit-scope-selftest-'));
  const cases = [];
  const record = (name, ok, detail) => cases.push({ name, ok, detail });
  const cli = (args) => spawnSync(process.execPath, [path.join(HERE, 'check-commit-scope.mjs'), '--root', root, '--json', ...args], { cwd: root, encoding: 'utf8' });
  try {
    for (const file of ['dist/app.js', '_export/a.json', 'ui-v2.zip', '.jxai/tmp/a.txt', 'nested/node_modules/a.js']) {
      const report = evaluateFiles([file]);
      record(`blocked:${file}`, !report.ok && report.violations.length === 1, report);
    }
    const normal = evaluateFiles(['_scripts/new.mjs', '.github/workflows/ci.yml']);
    record('normal-paths-pass', normal.ok && normal.violations.length === 0, normal);
    record('empty-fails', !evaluateFiles([]).ok && evaluateFiles([]).errors[0].code === 'EMPTY_CHANGE', evaluateFiles([]));

    git(root, ['init', '-q']);
    git(root, ['config', 'user.email', 'fixture@example.invalid']);
    git(root, ['config', 'user.name', 'fixture']);
    fs.mkdirSync(path.join(root, '_scripts'), { recursive: true });
    fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(root, '_scripts', 'normal.mjs'), 'normal\n');
    fs.writeFileSync(path.join(root, 'dist', 'bad.js'), 'bad\n');
    git(root, ['add', '_scripts/normal.mjs', 'dist/bad.js']);
    const stagedBad = cli([]);
    record('cached-git-blocks-banned', stagedBad.status === 1 && JSON.parse(stagedBad.stdout).violations.some((x) => x.path === 'dist/bad.js'), { exit: stagedBad.status, report: JSON.parse(stagedBad.stdout) });
    git(root, ['reset', '-q', '--', 'dist/bad.js']);
    const stagedGood = cli([]);
    record('cached-git-normal-passes', stagedGood.status === 0 && JSON.parse(stagedGood.stdout).ok, { exit: stagedGood.status });
    git(root, ['commit', '-qm', 'normal']);
    fs.writeFileSync(path.join(root, 'dist', 'bad.js'), 'bad again\n');
    git(root, ['add', 'dist/bad.js']);
    git(root, ['commit', '-qm', 'bad']);
    const baseBad = cli(['--base', 'HEAD~1']);
    record('base-git-blocks-banned', baseBad.status === 1 && JSON.parse(baseBad.stdout).mode === 'diff:HEAD~1...HEAD', { exit: baseBad.status, report: JSON.parse(baseBad.stdout) });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  const passed = cases.filter((item) => item.ok).length;
  return { ok: passed === cases.length, total: cases.length, passed, failed: cases.length - passed, cases };
}

function printText(report) {
  console.log(`MODE: ${report.mode}`);
  for (const file of report.files) console.log(`FILE: ${file}`);
  for (const item of report.violations) console.log(`[VIOLATION] ${item.path} — ${item.reason}`);
  for (const error of report.errors) console.log(`[FAIL] ${error.code}: ${error.message}`);
  console.log(`RESULT: ${report.ok ? 'PASS' : 'FAIL'} | files=${report.files.length} violations=${report.violations.length}`);
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.help) {
    console.log('用法：node _scripts/check-commit-scope.mjs [--base <ref>] [--root <repo>] [--json]\n自证：--selftest；空变更失败。');
    return;
  }
  if (options.selftest) {
    const report = runSelftest();
    if (options.json) console.log(JSON.stringify(report, null, 2));
    else {
      for (const item of report.cases) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name}`);
      console.log(`SELFTEST: ${report.passed}/${report.total} PASS, ${report.failed} FAIL`);
    }
    process.exitCode = report.ok ? 0 : 1;
    return;
  }
  let report;
  try { report = checkScope(options.root, { base: options.base }); }
  catch (error) { console.error(error.message); process.exitCode = error.exitCode || 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
