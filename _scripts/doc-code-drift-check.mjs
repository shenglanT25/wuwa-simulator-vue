#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(HERE, '..');
const ACTIVE_DOCS = [
  'AGENTS.md',
  '_memory/MEMORY.md',
  '_memory/WORKLOG.md',
  '机制交流/113-新测试编写规范.md',
  '机制交流/118-协作与交付规则-v2.1.md',
  '机制交流/119-资源机制统一模型（草案）.md',
  '_memory/MECHANICS-CORE.md',
  'ui-v2/README.md',
  '_vendor/domtest/README.md',
  '_scripts/segments/README.md',
  '_docs/架构说明与调试流程.md',
];
const NPM_BUILTINS = new Set([
  'access', 'adduser', 'audit', 'bugs', 'cache', 'ci', 'completion', 'config', 'dedupe', 'deprecate',
  'diff', 'dist-tag', 'docs', 'doctor', 'edit', 'exec', 'explain', 'explore', 'find-dupes', 'fund',
  'help', 'hook', 'init', 'install', 'i', 'link', 'login', 'logout', 'ls', 'list', 'outdated', 'owner',
  'pack', 'ping', 'pkg', 'prefix', 'profile', 'prune', 'publish', 'query', 'rebuild', 'repo', 'restart',
  'root', 'run-script', 'search', 'shrinkwrap', 'star', 'stars', 'team', 'token',
  'uninstall', 'unpublish', 'unstar', 'update', 'version', 'view', 'whoami', 'workspace', 'workspaces',
]);
const STALE_RULES = [
  { id: 'STALE-COMPUTEHIT', pattern: /computeHit\s*\(/g, message: '已删除函数 computeHit( 不得作为当前调用示例' },
  { id: 'STALE-VERSION', pattern: /\bv313\b/g, message: '已过期版本标记 v313' },
  { id: 'STALE-COUNT', pattern: /36 项/g, message: '已过期计数 36 项' },
  { id: 'STALE-KPI-A', pattern: /2,736,208/g, message: '已过期 KPI 2,736,208' },
  { id: 'STALE-KPI-B', pattern: /265,687/g, message: '已过期 KPI 265,687' },
  { id: 'STALE-HEADLESS', pattern: /headless/gi, message: '已过期/禁用模式 headless' },
  { id: 'STALE-BASELINE-CURRENT', pattern: /当前基线/g, message: '已过期基线措辞 当前基线' },
  { id: 'STALE-BASELINE-ACTIVE', pattern: /现行基线/g, message: '已过期基线措辞 现行基线' },
];

function normalizeRel(rel) {
  return rel.replaceAll('\\', '/');
}

function parseArgs(argv) {
  const options = { root: DEFAULT_ROOT, json: false, selftest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--root') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error('--root 缺少参数');
      options.root = path.resolve(value);
    } else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

function lineAt(text, index) {
  return text.slice(0, index).split(/\r\n|\n|\r/).length;
}

export function checkNpmCommands(rel, text, scripts) {
  const violations = [];
  const patterns = [
    /\bnpm\s+run\s+([a-zA-Z][\w:-]*)/g,
    /\bnpm\s+(?:--prefix\s+\S+\s+)?(?:--silent\s+)?([a-zA-Z][\w:-]*)/g,
  ];
  const seen = new Set();
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const name = match[1];
      if (name === 'run') continue;
      const key = `${match.index}:${name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (NPM_BUILTINS.has(name)) continue;
      if (!Object.hasOwn(scripts, name)) {
        violations.push({
          file: normalizeRel(rel), line: lineAt(text, match.index), rule: 'NPM-SCRIPT-MISSING',
          value: name, message: `README 的 npm 命令脚本不存在于 ui-v2/package.json scripts：${name}`,
        });
      }
    }
  }
  return violations;
}

function deletedNotice(line) {
  return /\bcomputeHit\s*\(\s*\)[^\n。；]*已删除/.test(line)
    || /已删除[^\n。；]*\bcomputeHit\s*\(\s*\)/.test(line);
}

export function checkDocument(rel, text) {
  const violations = [];
  for (const rule of STALE_RULES) {
    rule.pattern.lastIndex = 0;
    for (const match of text.matchAll(rule.pattern)) {
      const lineNumber = lineAt(text, match.index);
      const line = text.split(/\r\n|\n|\r/)[lineNumber - 1] || '';
      if (rule.id === 'STALE-COMPUTEHIT' && deletedNotice(line)) continue;
      violations.push({
        file: normalizeRel(rel), line: lineNumber, rule: rule.id, value: match[0], message: rule.message,
      });
    }
  }
  const lines = text.split(/\r\n|\n|\r/);
  const allowed = lines.filter(deletedNotice).reduce((sum, line) => sum + (line.match(/computeHit\s*\(/g) || []).length, 0);
  if (allowed > 1) violations.push({ file: normalizeRel(rel), line: 1, rule: 'COMPUTEHIT-DELETED-LIMIT', value: String(allowed), message: 'computeHit 已删除声明最多保留一句' });
  return violations;
}

export function checkRepository(root) {
  root = path.resolve(root);
  const violations = [];
  const documents = [];
  const packagePath = path.join(root, 'ui-v2', 'package.json');
  let scripts = {};
  let packageOk = false;
  try {
    const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    scripts = pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
    packageOk = true;
  } catch (error) {
    violations.push({ file: 'ui-v2/package.json', line: 1, rule: 'PACKAGE-JSON', value: '', message: `无法读取 package.json：${error.message}` });
  }
  for (const rel of ACTIVE_DOCS) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) {
      violations.push({ file: normalizeRel(rel), line: 1, rule: 'ACTIVE-DOC-MISSING', value: '', message: '活跃/重点文档缺失' });
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    documents.push({ file: normalizeRel(rel), bytes: Buffer.byteLength(text), lines: text.split(/\r\n|\n|\r/).length });
    if (rel === 'ui-v2/README.md' && packageOk) violations.push(...checkNpmCommands(rel, text, scripts));
    violations.push(...checkDocument(rel, text));
  }
  return {
    schema: 'ww-doc-code-drift/1',
    ok: violations.length === 0,
    root,
    activeDocs: documents,
    packageScripts: Object.keys(scripts).sort(),
    violations,
    summary: { documents: documents.length, violations: violations.length },
  };
}

export function runSelftest() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-doc-code-drift-selftest-'));
  const cases = [];
  const define = (name, text, expected) => {
    const hits = checkDocument('ui-v2/README.md', text);
    const ok = expected === 'VALID' ? hits.length === 0 : hits.some((hit) => hit.rule === expected);
    cases.push({ name, ok, expected, violations: hits });
  };
  try {
    define('valid', '运行 `npm test` 与 `npm run build`。\n', 'VALID');
    define('compute-hit-deleted-notice', '`computeHit()` 已删除；当前入口为 `Engine.Damage.hit`。\n', 'VALID');
    define('compute-hit-old-call', '旧调用：`computeHit(chr, skill)`。\n', 'STALE-COMPUTEHIT');
    define('old-version', 'v313 的旧记录。\n', 'STALE-VERSION');
    define('old-count', '36 项全绿。\n', 'STALE-COUNT');
    define('old-kpi', '2,736,208 与 265,687。\n', 'STALE-KPI-A');
    define('headless', '使用 headless 模式。\n', 'STALE-HEADLESS');
    define('baseline-wording', '当前基线与现行基线。\n', 'STALE-BASELINE-CURRENT');
    const npmHits = checkNpmCommands('ui-v2/README.md', 'npm run missing\nnpm test\nnpm ci\n', { test: 'node --test' });
    cases.push({ name: 'npm-script-missing', ok: npmHits.length === 1 && npmHits[0].rule === 'NPM-SCRIPT-MISSING', expected: 'NPM-SCRIPT-MISSING', violations: npmHits });
    const npmValid = checkNpmCommands('ui-v2/README.md', 'npm run build\nnpm test\nnpm ci\n', { build: 'vite build', test: 'node --test' });
    cases.push({ name: 'npm-script-valid', ok: npmValid.length === 0, expected: 'VALID', violations: npmValid });
    define('deleted-notice-limit', '`computeHit()` 已删除。\n`computeHit()` 已删除。\n', 'COMPUTEHIT-DELETED-LIMIT');
    return { ok: cases.every((item) => item.ok), total: cases.length, passed: cases.filter((item) => item.ok).length, failed: cases.filter((item) => !item.ok).length, cases };
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.help) {
    console.log('用法：node _scripts/doc-code-drift-check.mjs [--root <仓库根>] [--json] [--selftest]');
    return;
  }
  if (options.selftest) {
    const result = runSelftest();
    if (options.json) console.log(JSON.stringify(result, null, 2));
    else {
      for (const item of result.cases) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name} -> ${item.expected}`);
      console.log(`SELFTEST: ${result.passed}/${result.total} PASS, ${result.failed} FAIL`);
    }
    process.exitCode = result.ok ? 0 : 1;
    return;
  }
  let report;
  try { report = checkRepository(options.root); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    for (const item of report.violations) console.log(`[FAIL] ${item.file}:${item.line} ${item.rule}: ${item.message}`);
    console.log(`检查 ${report.summary.documents} 份文档；违规 ${report.summary.violations} 处`);
    console.log(report.ok ? 'RESULT: PASS' : 'RESULT: FAIL');
  }
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) main();
