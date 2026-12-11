#!/usr/bin/env node
// active 文档跨文档重复规范性段落检查（结构提示，不判断规范是否过期）。
// 读取 agent-text-lint.config.json 的 activeDocs；忽略代码围栏、表格、纯链接/指针。
// 规范化后相同且 >=80 字符才报告；默认 warning，--strict 才 exit 1。
// 用法：
//   node _scripts/active-doc-duplication-lint.mjs [--root <repo>] [--config <json>] [--json] [--strict]
//   node _scripts/active-doc-duplication-lint.mjs --selftest [--json]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG = path.join(HERE, 'agent-text-lint.config.json');
const MIN_LENGTH = 80;

export function parseArgs(argv) {
  const options = { root: process.cwd(), config: DEFAULT_CONFIG, json: false, strict: false, selftest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--strict') options.strict = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--root' || arg === '--config') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      options[arg.slice(2)] = path.resolve(value);
    } else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

export function normalizeParagraph(text) {
  return text
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pointerOnly(normalized, original) {
  const withoutLinks = normalized
    .replace(/\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/`[^`]+`/g, '')
    .trim();
  if (withoutLinks.length < 20) return true;
  return /^(?:见|参见|详see|查|指向|来源|指针|注)?.{0,20}(?:§|\b(?:AGENTS|MEMORY|WORKLOG|ADR|CASES)\b|\.md\b|\.mjs\b|\.json\b).{0,40}[。.]?$/i.test(normalized)
    && !/[，,；;：:]/.test(normalized);
}

export function extractParagraphs(text, file) {
  const lines = text.split(/\r\n|\n|\r/);
  const paragraphs = [];
  let fence = null;
  let buffer = [];
  let startLine = 0;
  const flush = () => {
    if (!buffer.length) return;
    const original = buffer.join('\n');
    const normalized = normalizeParagraph(original);
    if (normalized.length >= MIN_LENGTH && !pointerOnly(normalized, original)) {
      paragraphs.push({ file, line: startLine, text: normalized, hash: crypto.createHash('sha256').update(normalized).digest('hex') });
    }
    buffer = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const fenceMatch = /^(```+|~~~+)/.exec(trimmed);
    if (fenceMatch) {
      flush();
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    if (!trimmed || /^#{1,6}\s+/.test(trimmed) || /^\|.*\|?\s*$/.test(trimmed) || /^<!--/.test(trimmed)) {
      flush();
      continue;
    }
    if (!buffer.length) startLine = i + 1;
    buffer.push(line);
  }
  flush();
  return paragraphs;
}

export function lintDocs(root, config, { strict = false } = {}) {
  root = path.resolve(root);
  const warnings = [];
  const errors = [];
  const docs = [];
  if (!config || !Array.isArray(config.activeDocs)) throw new Error('配置缺少 activeDocs 数组');
  for (const rel of config.activeDocs) {
    if (typeof rel !== 'string' || path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) {
      errors.push({ file: String(rel), message: 'activeDocs 路径必须相对且不可逃逸' });
      continue;
    }
    const absolute = path.join(root, rel);
    if (!fs.existsSync(absolute)) {
      errors.push({ file: rel, message: 'active 文档不存在' });
      continue;
    }
    const text = fs.readFileSync(absolute, 'utf8');
    docs.push({ file: rel, paragraphs: extractParagraphs(text, rel) });
  }
  const groups = new Map();
  for (const doc of docs) for (const paragraph of doc.paragraphs) {
    if (!groups.has(paragraph.hash)) groups.set(paragraph.hash, []);
    groups.get(paragraph.hash).push(paragraph);
  }
  for (const occurrences of groups.values()) {
    if (new Set(occurrences.map((x) => x.file)).size < 2) continue;
    warnings.push({
      hash: occurrences[0].hash, length: occurrences[0].text.length,
      occurrences: occurrences.map(({ file, line, text }) => ({ file, line, text })),
    });
  }
  warnings.sort((a, b) => a.hash.localeCompare(b.hash));
  return {
    ok: errors.length === 0 && (!strict || warnings.length === 0),
    mode: strict ? 'strict' : 'warn', minLength: MIN_LENGTH,
    counts: { documents: docs.length, paragraphs: docs.reduce((n, doc) => n + doc.paragraphs.length, 0), duplicateGroups: warnings.length },
    errors, warnings,
    note: '重复仅表示规范化正文相同；是否应保留唯一正文仍须人工判断。',
  };
}

function writeFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const absolute = path.join(root, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, text, 'utf8');
  }
}

export function runSelftest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'active-doc-dup-selftest-'));
  const cases = [];
  const record = (name, ok, detail) => cases.push({ name, ok, detail });
  const cli = (args) => spawnCli(root, args);
  try {
    const duplicate = '资源不足时不得静默吞掉已经放进轴里的技能，必须按当前实际资源结算并保留异常来源与可追溯证据。'.repeat(2);
    const table = '| 规则 | 说明 |\n| --- | --- |\n| 资源 | 资源不足时不得静默吞掉已经放进轴里的技能，必须按当前实际资源结算并保留异常来源与可追溯证据。 |\n';
    const fence = '```md\n' + duplicate + '\n```\n';
    const pointer = '[唯一规范入口](机制交流/118-协作与交付规则-v2.1.md)\n`_memory/MEMORY.md`\n';
    const config = { activeDocs: ['a.md', 'b.md'] };
    const configPath = path.join(root, 'config.json');
    fs.writeFileSync(configPath, JSON.stringify(config));
    writeFixture(root, {
      'a.md': duplicate + '\n\n' + fence + '\n' + table + '\n' + pointer,
      'b.md': duplicate + '\n\n' + fence + '\n' + table + '\n' + pointer,
    });
    const report = lintDocs(root, config);
    record('duplicate-paragraph-caught', report.warnings.length === 1 && report.warnings[0].occurrences.length === 2, report);
    record('fence-table-pointer-not-reported', report.warnings.every((x) => x.occurrences.every((o) => o.text.includes('资源不足时不得静默吞掉'))), report.warnings);
    const normal = cli(['--config', configPath, '--json']);
    const strict = cli(['--config', configPath, '--strict', '--json']);
    record('warn-vs-strict-exit', normal.status === 0 && strict.status === 1, { warnExit: normal.status, strictExit: strict.status });

    writeFixture(root, { 'a.md': pointer + fence + table, 'b.md': pointer + fence + table });
    const clean = lintDocs(root, config, { strict: true });
    record('pointer-table-fence-clean', clean.ok && clean.warnings.length === 0, clean);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  const passed = cases.filter((item) => item.ok).length;
  return { ok: passed === cases.length, total: cases.length, passed, failed: cases.length - passed, cases };
}

function spawnCli(root, args) {
  const result = spawnSync(process.execPath, [path.join(HERE, 'active-doc-duplication-lint.mjs'), '--root', root, ...args], { cwd: root, encoding: 'utf8' });
  return result;
}

function printText(report) {
  for (const error of report.errors) console.log(`[FAIL] ${error.file}: ${error.message}`);
  for (const warning of report.warnings) {
    console.log(`[WARN] duplicate hash=${warning.hash} length=${warning.length}`);
    for (const occurrence of warning.occurrences) console.log(`  ${occurrence.file}:${occurrence.line} ${occurrence.text.slice(0, 120)}`);
  }
  console.log(`RESULT: ${report.ok ? 'PASS' : 'FAIL'} | mode=${report.mode} documents=${report.counts.documents} paragraphs=${report.counts.paragraphs} duplicateGroups=${report.counts.duplicateGroups}`);
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.help) {
    console.log('用法：node _scripts/active-doc-duplication-lint.mjs [--root <repo>] [--config <json>] [--json] [--strict]\n自证：--selftest；默认重复只报 warning。');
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
  try {
    const config = JSON.parse(fs.readFileSync(options.config, 'utf8'));
    report = lintDocs(options.root, config, { strict: options.strict });
  } catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
