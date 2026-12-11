#!/usr/bin/env node
// 资源不变量登记/调度器：只读取 manifest 并串行执行其中命令，不复制资源判定逻辑。
// 用法：
//   node _scripts/resource-invariant-runner.mjs --check [--json]
//   node _scripts/resource-invariant-runner.mjs --run   [--json] [--timeout 600000]
//   node _scripts/resource-invariant-runner.mjs --selftest [--json]
// --check 校验 I1~I18、字段、命令/锚点与证据文件；--run 额外串行执行并记录真实 exit。
// SKIP/EPERM/超时永远不计 PASS；status=partial 不会因命令 exit 0 自动升级为 covered。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST = path.join(HERE, 'resource-invariants.json');
export const EXPECTED_IDS = Array.from({ length: 18 }, (_, i) => `I${i + 1}`);
const VALID_STATUS = new Set(['covered', 'partial', 'missing']);

export function parseArgs(argv) {
  const options = { root: process.cwd(), manifest: DEFAULT_MANIFEST, check: false, run: false, json: false, selftest: false, timeoutMs: 600000 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') options.check = true;
    else if (arg === '--run') options.run = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--root' || arg === '--manifest' || arg === '--timeout') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      if (arg === '--timeout') {
        const n = Number(value);
        if (!Number.isInteger(n) || n <= 0) throw new Error('--timeout 必须为正整数毫秒');
        options.timeoutMs = n;
      } else options[arg.slice(2)] = path.resolve(value);
    } else throw new Error(`未知参数：${arg}`);
  }
  if (!options.check && !options.run && !options.selftest && !options.help) options.check = true;
  return options;
}

function nonempty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateManifest(manifest, root, { expectedIds = EXPECTED_IDS } = {}) {
  const errors = [];
  if (!manifest || manifest.schemaVersion !== 1 || !Array.isArray(manifest.invariants)) {
    return { errors: ['manifest schemaVersion 必须为 1 且 invariants 必须为数组'], missing: expectedIds.slice(), invariants: [] };
  }
  const ids = manifest.invariants.map((item) => item?.id);
  for (const id of expectedIds) if (!ids.includes(id)) errors.push(`缺少不变量条目：${id}`);
  for (const id of ids) if (!expectedIds.includes(id)) errors.push(`未知不变量条目：${id}`);
  const seen = new Set();
  const invariants = [];
  for (const [index, item] of manifest.invariants.entries()) {
    const label = item?.id || `invariants[${index}]`;
    if (seen.has(item?.id)) errors.push(`${label}：id 重复`);
    seen.add(item?.id);
    if (!nonempty(item?.name)) errors.push(`${label}：name 为空`);
    if (!nonempty(item?.criterion)) errors.push(`${label}：criterion 为空`);
    if (!VALID_STATUS.has(item?.status)) errors.push(`${label}：status 非法`);
    if (!nonempty(item?.reverseProof)) errors.push(`${label}：reverseProof 为空`);
    if (!Array.isArray(item?.commands) || item.commands.length === 0) errors.push(`${label}：commands 为空`);
    else for (const [ci, command] of item.commands.entries()) {
      if (!nonempty(command?.command) || !Array.isArray(command?.args) || command.args.some((x) => typeof x !== 'string')) {
        errors.push(`${label}：commands[${ci}] 命令/参数非法`);
      }
      if (!nonempty(command?.anchor)) errors.push(`${label}：commands[${ci}] 测试锚点为空`);
    }
    if (!Array.isArray(item?.evidence) || item.evidence.length === 0) errors.push(`${label}：evidence 为空`);
    else for (const rel of item.evidence) {
      if (!nonempty(rel) || path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) {
        errors.push(`${label}：证据路径非法：${rel}`);
        continue;
      }
      const absolute = path.resolve(root, rel);
      let stat = null;
      try { stat = fs.statSync(absolute); } catch { /* 由下方统一报错 */ }
      if (!stat || !stat.isFile()) errors.push(`${label}：证据文件不存在：${rel}`);
    }
    invariants.push(item);
  }
  const missing = invariants.filter((item) => item?.status === 'missing').map((item) => item.id);
  for (const id of missing) errors.push(`${id}：status=missing，覆盖缺失`);
  return { errors, missing, invariants };
}

export function classifyResult(result) {
  const output = `${result.stdout || ''}\n${result.stderr || ''}`;
  if (result.error?.code === 'EPERM' || /\bEPERM\b/.test(output)) {
    return { status: 'SKIP', pass: false, reason: 'EPERM（跳过≠通过）' };
  }
  if (result.timedOut) return { status: 'SKIP', pass: false, reason: 'TIMEOUT（跳过≠通过）' };
  if (/\bSKIP\b|\[SKIP\]/.test(output)) return { status: 'SKIP', pass: false, reason: '输出含 SKIP（跳过≠通过）' };
  if (result.error) return { status: 'FAIL', pass: false, reason: `${result.error.code || 'SPAWN_ERROR'}: ${result.error.message || ''}` };
  if (result.status === 0) return { status: 'PASS', pass: true, reason: 'exit 0' };
  return { status: 'FAIL', pass: false, reason: `exit ${result.status ?? 'null'}${result.signal ? ` signal=${result.signal}` : ''}` };
}

function tail(value, max = 4000) {
  const text = String(value || '');
  return text.length <= max ? text : text.slice(-max);
}

export function runManifest(manifest, root, { timeoutMs = 600000 } = {}) {
  const validation = validateManifest(manifest, root);
  const report = {
    ok: false,
    root,
    mode: 'run',
    expectedIds: EXPECTED_IDS,
    counts: { covered: 0, partial: 0, missing: 0, passed: 0, failed: 0, skipped: 0 },
    coverageComplete: validation.missing.length === 0 && validation.invariants.every((item) => item.status === 'covered'),
    missing: validation.missing,
    errors: validation.errors.slice(),
    results: [],
  };
  for (const item of validation.invariants) report.counts[item.status]++;
  if (validation.errors.length) return report;
  for (const item of validation.invariants) {
    for (const [index, command] of item.commands.entries()) {
      const startedAt = new Date().toISOString();
      const spawned = spawnSync(command.command, command.args, {
        cwd: root, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
      });
      const judgment = classifyResult(spawned);
      const key = judgment.status === 'PASS' ? 'passed' : judgment.status === 'SKIP' ? 'skipped' : 'failed';
      report.counts[key]++;
      report.results.push({
        id: item.id, invariantStatus: item.status, commandIndex: index,
        command: [command.command, ...command.args], anchor: command.anchor, startedAt,
        durationMs: spawned.durationMs ?? null, exitCode: spawned.status ?? null,
        signal: spawned.signal ?? null, timedOut: !!spawned.timedOut,
        error: spawned.error ? { code: spawned.error.code || null, message: spawned.error.message } : null,
        status: judgment.status, pass: judgment.pass, reason: judgment.reason,
        stdoutTail: tail(spawned.stdout), stderrTail: tail(spawned.stderr),
      });
    }
  }
  report.ok = report.results.length > 0 && report.results.every((item) => item.pass) && report.missing.length === 0;
  return report;
}

export function checkManifest(manifest, root) {
  const validation = validateManifest(manifest, root);
  const counts = { covered: 0, partial: 0, missing: 0 };
  for (const item of validation.invariants) if (VALID_STATUS.has(item?.status)) counts[item.status]++;
  return {
    ok: validation.errors.length === 0, root, mode: 'check', expectedIds: EXPECTED_IDS,
    counts, missing: validation.missing, errors: validation.errors,
    coverageComplete: counts.covered === EXPECTED_IDS.length,
    note: 'partial 是如实登记，不因 --check 通过而冒充完整覆盖。',
  };
}

function fixtureManifest(root) {
  const evidence = path.join(root, 'evidence.txt');
  fs.writeFileSync(evidence, 'fixture evidence\n');
  return {
    schemaVersion: 1,
    invariants: EXPECTED_IDS.map((id) => ({
      id, name: id, criterion: 'fixture criterion', status: 'partial',
      commands: [{ command: process.execPath, args: ['-e', 'process.stdout.write("fixture ok\\n")'], anchor: 'fixture' }],
      evidence: ['evidence.txt'], reverseProof: 'fixture reverse proof',
    })),
  };
}

export function runSelftest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'resource-invariants-selftest-'));
  const cases = [];
  const record = (name, ok, detail) => cases.push({ name, ok, detail });
  try {
    const base = fixtureManifest(root);
    const valid = runManifest(base, root);
    record('valid-partial-runs-without-promoting-coverage', valid.ok && valid.counts.passed === 18 && !valid.coverageComplete && valid.counts.partial === 18, valid.counts);

    const absent = structuredClone(base);
    absent.invariants.pop();
    const absentReport = checkManifest(absent, root);
    record('missing-entry', !absentReport.ok && absentReport.errors.some((x) => x.includes('I18')), absentReport.errors);

    fs.rmSync(path.join(root, 'evidence.txt'));
    const noEvidence = checkManifest(base, root);
    record('missing-evidence', !noEvidence.ok && noEvidence.errors.some((x) => x.includes('证据文件不存在')), noEvidence.errors);
    fs.writeFileSync(path.join(root, 'evidence.txt'), 'fixture evidence\n');

    const failed = structuredClone(base);
    failed.invariants[0].commands[0].args = ['-e', 'process.exit(7)'];
    const failedReport = runManifest(failed, root);
    const failedResult = failedReport.results[0];
    record('command-failure-real-exit', !failedReport.ok && failedResult.exitCode === 7 && failedResult.status === 'FAIL', failedResult);

    const skipped = structuredClone(base);
    skipped.invariants[0].commands[0].args = ['-e', 'console.log("[SKIP] capability unavailable")'];
    const skipReport = runManifest(skipped, root);
    record('skip-not-pass', !skipReport.ok && skipReport.results[0].status === 'SKIP' && !skipReport.results[0].pass, skipReport.results[0]);

    const eperm = classifyResult({ status: null, error: Object.assign(new Error('denied'), { code: 'EPERM' }), stdout: '', stderr: '' });
    record('eperm-not-pass', eperm.status === 'SKIP' && !eperm.pass, eperm);

    const missingStatus = structuredClone(base);
    missingStatus.invariants[0].status = 'missing';
    const missingReport = checkManifest(missingStatus, root);
    record('declared-missing-is-output', !missingReport.ok && missingReport.missing.includes('I1'), missingReport);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  const passed = cases.filter((item) => item.ok).length;
  return { ok: passed === cases.length, total: cases.length, passed, failed: cases.length - passed, cases };
}

function printText(report) {
  for (const error of report.errors) console.log(`[FAIL] ${error}`);
  if (report.missing?.length) console.log(`[MISSING] ${report.missing.join(', ')}`);
  for (const result of report.results || []) {
    console.log(`[${result.status}] ${result.id} #${result.commandIndex + 1} exit=${result.exitCode} ${result.command.join(' ')} — ${result.reason}`);
    if (result.status !== 'PASS') console.log(tail(`${result.stderrTail}\n${result.stdoutTail}`, 1200));
  }
  console.log(`RESULT: ${report.ok ? 'PASS' : 'FAIL'} | covered=${report.counts.covered} partial=${report.counts.partial} missing=${report.counts.missing} passed=${report.counts.passed ?? '-'} failed=${report.counts.failed ?? '-'} skipped=${report.counts.skipped ?? '-'} coverageComplete=${report.coverageComplete}`);
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.help) {
    console.log('用法：node _scripts/resource-invariant-runner.mjs [--check|--run] [--manifest <json>] [--root <repo>] [--json] [--timeout <ms>]\n自证：--selftest；SKIP/EPERM 不计 PASS。');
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
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(options.manifest, 'utf8')); }
  catch (error) { console.error(`manifest 读取失败：${options.manifest}：${error.message}`); process.exitCode = 2; return; }
  const report = options.run ? runManifest(manifest, options.root, { timeoutMs: options.timeoutMs }) : checkManifest(manifest, options.root);
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
