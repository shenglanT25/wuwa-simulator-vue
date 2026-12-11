#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(HERE, '..');
const SCAN_ROOTS = ['_scripts', 'ui-v2/src', 'ui-v2/build', '_vendor/domtest'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.jxai', '_work', '.git', 'npm-cache']);
const CODE_EXTENSIONS = new Set(['.mjs', '.js', '.cjs', '.ts', '.mts', '.cts', '.jsx', '.tsx', '.py']);
const RETIRED_NAME = ['鸣朝', '伤害模拟器2'].join('');
const RULES = [
  { id: 'ABS-DRIVE', pattern: /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/g, message: '代码中写死绝对盘符路径' },
  { id: 'RETIRED-ROOT-001STAR', pattern: /(?:^|[\\/])001STAR(?:[\\/]|$)/gi, message: '代码引用停用根 001STAR' },
  { id: 'RETIRED-ROOT-NAME', pattern: new RegExp(RETIRED_NAME, 'g'), message: `代码引用停用目录名 ${RETIRED_NAME}` },
];

function normalizeRel(rel) {
  return rel.replaceAll('\\', '/');
}

function parseArgs(argv) {
  const options = { root: DEFAULT_ROOT, allowlist: null, json: false, selftest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--root' || arg === '--allowlist') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      options[arg === '--root' ? 'root' : 'allowlist'] = path.resolve(value);
    } else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

export function loadAllowlist(file = null) {
  if (!file) return [];
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`allowlist 读取失败：${file}：${error.message}`);
  }
  const entries = Array.isArray(parsed) ? parsed : parsed.allowlist;
  if (!Array.isArray(entries)) throw new Error('allowlist 必须是数组或含 allowlist 数组的对象');
  for (const entry of entries) {
    if (!entry || typeof entry.file !== 'string' || !Number.isInteger(entry.line) || entry.line < 1
      || typeof entry.rule !== 'string' || !RULES.some((rule) => rule.id === entry.rule)
      || typeof entry.value !== 'string' || !entry.value) {
      throw new Error(`allowlist 条目无效：${JSON.stringify(entry)}`);
    }
  }
  return entries;
}

function isRegexStart(source, index) {
  let i = index - 1;
  while (i >= 0 && /\s/.test(source[i])) i--;
  if (i < 0) return true;
  return /[=(:,![{;?&|+\-*%^~<>]/.test(source[i]);
}

function maskRange(chars, start, end, replacement = ' ') {
  for (let i = start; i < end; i++) if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = replacement;
}

function maskJsComments(source) {
  const chars = [...source];
  let state = 'code';
  let quote = '';
  let regexClass = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (state === 'code') {
      if (ch === '/' && next === '/') { state = 'line-comment'; maskRange(chars, i, i + 2); i++; }
      else if (ch === '/' && next === '*') { state = 'block-comment'; maskRange(chars, i, i + 2); i++; }
      else if (ch === "'" || ch === '"' || ch === '`') { state = 'string'; quote = ch; }
      else if (ch === '/' && isRegexStart(source, i)) { state = 'regex'; regexClass = false; }
    } else if (state === 'line-comment') {
      if (ch === '\n') state = 'code';
      else chars[i] = ' ';
    } else if (state === 'block-comment') {
      if (ch === '*' && next === '/') { maskRange(chars, i, i + 2); i++; state = 'code'; }
      else chars[i] = ' ';
    } else if (state === 'string') {
      if (ch === '\\') { i++; }
      else if (ch === quote) state = 'code';
    } else if (state === 'regex') {
      if (ch === '\\') i++;
      else if (ch === '[') regexClass = true;
      else if (ch === ']') regexClass = false;
      else if (ch === '/' && !regexClass) state = 'code';
    }
  }
  return chars.join('');
}

function maskPythonCommentsAndDocstrings(source) {
  const chars = [...source];
  let state = 'code';
  let quote = '';
  let docstring = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    const third = chars[i + 2];
    if (state === 'code') {
      if (ch === '#') { state = 'line-comment'; chars[i] = ' '; }
      else if ((ch === "'" || ch === '"') && next === ch && third === ch) {
        const lineStart = source.lastIndexOf('\n', i - 1) + 1;
        docstring = source.slice(lineStart, i).trim() === '';
        state = 'triple';
        quote = ch.repeat(3);
        if (docstring) maskRange(chars, i, i + 3);
        i += 2;
      } else if (ch === "'" || ch === '"') { state = 'string'; quote = ch; }
    } else if (state === 'line-comment') {
      if (ch === '\n') state = 'code';
      else chars[i] = ' ';
    } else if (state === 'triple') {
      if (source.slice(i, i + 3) === quote) {
        if (docstring) maskRange(chars, i, i + 3);
        i += 2;
        state = 'code';
      } else if (docstring) chars[i] = ch === '\n' || ch === '\r' ? ch : ' ';
    } else if (state === 'string') {
      if (ch === '\\') i++;
      else if (ch === quote) state = 'code';
    }
  }
  return chars.join('');
}

function vueScriptSource(source) {
  const chunks = [];
  const pattern = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
  for (const match of source.matchAll(pattern)) {
    const start = match.index + match[0].indexOf('>') + 1;
    chunks.push({ text: match[1], offset: start });
  }
  return chunks;
}

export function scanText(rel, source, { allowlist = [] } = {}) {
  const ext = path.extname(rel).toLowerCase();
  const chunks = ext === '.vue' ? vueScriptSource(source) : [{ text: source, offset: 0 }];
  const violations = [];
  for (const chunk of chunks) {
    const masked = ext === '.py' ? maskPythonCommentsAndDocstrings(chunk.text) : maskJsComments(chunk.text);
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0;
      for (const match of masked.matchAll(rule.pattern)) {
        const line = chunk.text.slice(0, match.index).split(/\r\n|\n|\r/).length;
        const absoluteLine = line + source.slice(0, chunk.offset).split(/\r\n|\n|\r/).length - 1;
        const violation = {
          file: normalizeRel(rel),
          line: absoluteLine,
          rule: rule.id,
          value: match[0],
          message: rule.message,
        };
        const allowed = allowlist.some((entry) => entry.file === violation.file && entry.line === violation.line
          && entry.rule === violation.rule && entry.value === violation.value);
        if (!allowed) violations.push(violation);
      }
    }
  }
  return violations;
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute, out);
    else if (entry.isFile() && CODE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) out.push(absolute);
  }
  return out;
}

export function scanRepository(root, { allowlist = [] } = {}) {
  root = path.resolve(root);
  const files = [];
  for (const rel of SCAN_ROOTS) {
    const absolute = path.join(root, rel);
    if (fs.existsSync(absolute)) files.push(...walk(absolute));
  }
  files.sort();
  const violations = [];
  for (const file of files) {
    const rel = normalizeRel(path.relative(root, file));
    violations.push(...scanText(rel, fs.readFileSync(file, 'utf8'), { allowlist }));
  }
  return {
    schema: 'ww-check-paths/1',
    ok: violations.length === 0,
    root,
    scanRoots: SCAN_ROOTS,
    excludedDirs: [...SKIP_DIRS],
    filesScanned: files.length,
    violations,
    summary: { violations: violations.length, files: new Set(violations.map((item) => item.file)).size },
  };
}

export function runSelftest() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-check-paths-selftest-'));
  const cases = [];
  const define = (name, rel, source, expected) => {
    const result = scanText(rel, source);
    const ok = expected === 'VALID' ? result.length === 0 : result.some((item) => item.rule === expected);
    cases.push({ name, ok, expected, violations: result });
  };
  const drive = ['C:', '001STAR', RETIRED_NAME, 'x.js'].join('/');
  try {
    define('valid-code', '_scripts/a.mjs', "const root = path.resolve(HERE, '..');\n", 'VALID');
    define('comment-is-not-code', '_scripts/a.mjs', `// ${drive}\n/* ${drive} */\nconst ok = true;\n`, 'VALID');
    define('string-is-code', '_scripts/a.mjs', `const old = '${drive}';\n`, 'ABS-DRIVE');
    define('retired-name-is-code', '_scripts/a.mjs', `const old = '${RETIRED_NAME}/a.js';\n`, 'RETIRED-ROOT-NAME');
    define('python-comment-docstring', '_scripts/a.py', `# ${drive}\n"""${drive}"""\nvalue = 1\n`, 'VALID');
    define('python-string-is-code', '_scripts/a.py', `value = '${drive}'\n`, 'ABS-DRIVE');
    define('vue-script-string', 'ui-v2/src/a.vue', `<template><div /></template>\n<script setup>\nconst old = '${drive}';\n</script>\n`, 'ABS-DRIVE');
    define('url-in-string', 'ui-v2/src/a.js', `const url = 'https://example.test/a';\n`, 'VALID');
    const allowed = scanText('_scripts/a.mjs', `const old = '${drive}';\n`, {
      allowlist: [
        { file: '_scripts/a.mjs', line: 1, rule: 'ABS-DRIVE', value: drive.slice(0, 3) },
        { file: '_scripts/a.mjs', line: 1, rule: 'RETIRED-ROOT-001STAR', value: ['/', '001STAR', '/'].join('') },
        { file: '_scripts/a.mjs', line: 1, rule: 'RETIRED-ROOT-NAME', value: RETIRED_NAME },
      ],
    });
    cases.push({ name: 'explicit-allowlist', ok: allowed.length === 0, expected: 'VALID', violations: allowed });
    const repoFiles = {
      '_scripts/a.mjs': 'const ok = true;\n',
      'ui-v2/src/a.js': 'const ok = true;\n',
      'ui-v2/dist/ignored.js': `const old = '${drive}';\n`,
      '_work/ignored.mjs': `const old = '${drive}';\n`,
      '_vendor/domtest/node_modules/ignored.js': `const old = '${drive}';\n`,
    };
    for (const [rel, text] of Object.entries(repoFiles)) {
      const file = path.join(base, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text, 'utf8');
    }
    const report = scanRepository(base);
    cases.push({ name: 'repository-walk-exclusions', ok: report.filesScanned === 2 && report.violations.length === 0, expected: 'SCAN', filesScanned: report.filesScanned });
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
    console.log('用法：node _scripts/check-paths.mjs [--root <仓库根>] [--allowlist <JSON>] [--json] [--selftest]');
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
  try { report = scanRepository(options.root, { allowlist: loadAllowlist(options.allowlist) }); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    for (const item of report.violations) console.log(`[FAIL] ${item.file}:${item.line} ${item.rule}: ${item.message}（${item.value}）`);
    console.log(`扫描 ${report.filesScanned} 个代码文件；违规 ${report.violations.length} 处，涉及 ${report.summary.files} 个文件`);
    console.log(report.ok ? 'RESULT: PASS' : 'RESULT: FAIL');
  }
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) main();
