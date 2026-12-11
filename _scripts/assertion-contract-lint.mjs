#!/usr/bin/env node
// 新增 C 号断言的结构契约提示：检查生产调用、成对臂、改坏+还原关键词。
// 它不是语义判断，也不执行 test-engine；默认 warn，--strict 才因缺关键证据 exit 1。
// 用法：
//   node _scripts/assertion-contract-lint.mjs [--base <git ref>] [--json] [--strict]
//   node _scripts/assertion-contract-lint.mjs --file <test-engine.mjs> [--json] [--strict]
//   node _scripts/assertion-contract-lint.mjs --selftest [--json]
// 默认 base=HEAD，只检查相对该 ref 新增的 C 号；--file 直接扫描文件内全部 C 号。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = path.join(HERE, 'test-engine.mjs');
const GIT = process.env.GIT || 'git';

export function parseArgs(argv) {
  const options = { root: process.cwd(), base: 'HEAD', file: null, json: false, strict: false, selftest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--strict') options.strict = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--base' || arg === '--file' || arg === '--root') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      options[arg.slice(2)] = arg === '--root' ? path.resolve(value) : value;
    } else throw new Error(`未知参数：${arg}`);
  }
  if (options.base !== 'HEAD' && options.file) throw new Error('--base 与 --file 不可同时使用');
  return options;
}

function lineAt(text, index) {
  return text.slice(0, index).split(/\r\n|\n|\r/).length;
}

export function extractCBlocks(source) {
  const blocks = [];
  let previousEnd = 0;
  const re = /add\("(C\d+)"\s*,/g;
  for (const match of source.matchAll(re)) {
    const id = match[1];
    const number = id.slice(1);
    const segment = source.slice(previousEnd, match.index);
    const starts = [
      segment.lastIndexOf(`// C${number}`),
      segment.lastIndexOf(`let c${number}`),
      segment.lastIndexOf(`const c${number}`),
      segment.lastIndexOf(`var c${number}`),
    ].filter((index) => index >= 0);
    const start = previousEnd + (starts.length ? Math.max(...starts) : 0);
    const lineEnd = source.indexOf('\n', match.index);
    const end = lineEnd < 0 ? source.length : lineEnd + 1;
    blocks.push({ id, line: lineAt(source, start), endLine: lineAt(source, end), text: source.slice(start, end) });
    previousEnd = end;
  }
  return blocks;
}

const EVIDENCE = {
  productionCall: {
    label: '生产调用',
    pattern: /\b(?:run|runFull|runNoWpn|openEngine\w*|runSimulation|simulateAxis)\s*\(|\b(?:Mech|Engine)\s*\./,
  },
  pairedArms: {
    label: '成对臂',
    pattern: /成对|对照|两臂|配对|\bpair(?:ed|Ok)?\b|\barm\b|链\s*0|0\s*链|chain\s*[:=]\s*0|\bbase\b.*\b(?:after|before|zero|off|full)\b/i,
  },
  tamper: {
    label: '改坏证据',
    pattern: /反向|改坏|摘\s*[A-Za-z_\u4e00-\u9fff]|tamper|\brev(?:erse)?\b|if\s*=\s*false/i,
  },
  restore: {
    label: '还原证据',
    pattern: /还原|恢复|改回|复绿|restore|\bback(?:Own|Bad|Back)?\b/i,
  },
};

export function lintSource(source, { file = '_scripts/test-engine.mjs', strict = false } = {}) {
  const findings = extractCBlocks(source).map((block) => {
    const evidence = {};
    const missing = [];
    for (const [key, rule] of Object.entries(EVIDENCE)) {
      evidence[key] = rule.pattern.test(block.text);
      if (!evidence[key]) missing.push(rule.label);
    }
    return { id: block.id, file, line: block.line, endLine: block.endLine, evidence, missing, ok: missing.length === 0 };
  });
  return {
    ok: !strict || findings.every((item) => item.ok),
    mode: strict ? 'strict' : 'warn', file, scanned: findings.length,
    counts: { blocks: findings.length, complete: findings.filter((x) => x.ok).length, incomplete: findings.filter((x) => !x.ok).length },
    findings,
    note: '仅结构关键词提示；关键词齐全不等于语义正确，仍须人工判断与真实反向自证。',
  };
}

function gitText(root, args) {
  const result = spawnSync(GIT, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(`git ${args.join(' ')} 失败：${result.error?.message || result.stderr || `exit ${result.status}`}`);
  }
  return result.stdout;
}

export function lintRepo(root, { base = 'HEAD', file = null, strict = false } = {}) {
  root = path.resolve(root);
  const relative = file ? path.relative(root, path.resolve(root, file)).replaceAll('\\', '/') : '_scripts/test-engine.mjs';
  const absolute = path.resolve(root, relative);
  if (!fs.existsSync(absolute)) throw new Error(`待检查文件不存在：${absolute}`);
  const current = fs.readFileSync(absolute, 'utf8');
  if (file) return lintSource(current, { file: relative, strict });
  const before = gitText(root, ['show', `${base}:${relative}`]);
  const oldIds = new Set(extractCBlocks(before).map((block) => block.id));
  const addedBlocks = extractCBlocks(current).filter((block) => !oldIds.has(block.id));
  const synthetic = addedBlocks.map((block) => block.text).join('\n\n');
  // 保持真实行号：逐块调用后覆盖回当前文件行号。
  const report = lintSource(synthetic, { file: relative, strict });
  report.findings.forEach((finding, index) => {
    finding.line = addedBlocks[index].line;
    finding.endLine = addedBlocks[index].endLine;
  });
  report.base = base;
  report.note += ` 本次相对 ${base} 新增 ${addedBlocks.length} 个 C 号。`;
  return report;
}

const VALID_BLOCK = `// C900 生产件成对断言：链 0 无、链 1 有；改坏后必红，还原后复绿。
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

export function runSelftest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'assertion-contract-selftest-'));
  const cases = [];
  const record = (name, ok, detail) => cases.push({ name, ok, detail });
  try {
    const ordinary = lintSource('export function add(a,b) { return a + b; }\n', { strict: true });
    record('ordinary-code-not-killed', ordinary.ok && ordinary.scanned === 0, ordinary.counts);

    const valid = lintSource(VALID_BLOCK, { strict: true });
    record('complete-block-passes-strict', valid.ok && valid.counts.complete === 1, valid.findings);

    const incomplete = lintSource(VALID_BLOCK.replace(/反向|改坏|还原|复绿/g, '').replaceAll('tamper', 'marker').replaceAll('back', 'other'), { strict: true });
    record('strict-has-teeth', !incomplete.ok && incomplete.findings[0].missing.includes('改坏证据') && incomplete.findings[0].missing.includes('还原证据'), incomplete.findings);

    const warn = lintSource(VALID_BLOCK.replaceAll('run("window.Mech.initTeam([])")', '1'), { strict: false });
    record('default-warn-does-not-fail', warn.ok && !warn.findings[0].ok, warn.findings);

    const file = path.join(root, 'fixture.mjs');
    fs.writeFileSync(file, VALID_BLOCK.replaceAll('run("window.Mech.initTeam([])")', '1'));
    const cli = (args) => spawnSync(process.execPath, [path.join(HERE, 'assertion-contract-lint.mjs'), ...args], { cwd: root, encoding: 'utf8' });
    const warned = cli(['--file', file]);
    const strict = cli(['--file', file, '--strict']);
    record('cli-exit-codes', warned.status === 0 && strict.status === 1, { warnExit: warned.status, strictExit: strict.status });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  const passed = cases.filter((item) => item.ok).length;
  return { ok: passed === cases.length, total: cases.length, passed, failed: cases.length - passed, cases };
}

function printText(report) {
  for (const finding of report.findings) {
    const mark = finding.ok ? 'PASS' : 'WARN';
    console.log(`[${mark}] ${finding.file}:${finding.line}-${finding.endLine} ${finding.id}${finding.missing.length ? ` 缺=${finding.missing.join('/')}` : ' 结构关键词齐全'}`);
  }
  console.log(`RESULT: ${report.ok ? 'PASS' : 'FAIL'} | mode=${report.mode} blocks=${report.scanned} complete=${report.counts.complete} incomplete=${report.counts.incomplete}`);
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.help) {
    console.log('用法：node _scripts/assertion-contract-lint.mjs [--base <ref>] [--file <path>] [--root <repo>] [--json] [--strict]\n自证：--selftest；默认 warn 不失败。');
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
  try { report = lintRepo(options.root, { base: options.base, file: options.file, strict: options.strict }); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
