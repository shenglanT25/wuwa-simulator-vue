#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_PATH = path.resolve(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = path.join(path.dirname(SCRIPT_PATH), 'agent-text-lint.config.json');
const RULE_IDS = new Set([
  'ACTIVE-SIZE', 'ACTIVE-SIZE-TOTAL', 'NO-HISTORY-TITLE', 'NO-STALE-KPI',
  'NO-STALE-SKILL', 'HARNESS-EXISTS', 'HARNESS-HASH', 'DOC-LINK',
  'DOC-LINK-ESCAPE', 'PATH-REF', 'PATH-REF-WARNING', 'CONFIG',
]);

function fail(rule, message, file = null, line = null) {
  const item = { rule, file, line, message };
  if (!RULE_IDS.has(rule)) throw new Error(`未知规则 ID：${rule}`);
  return item;
}

function parseArgs(argv) {
  const options = { root: process.cwd(), config: DEFAULT_CONFIG_PATH, json: false, selftest: false, strictPathRefs: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--selftest') options.selftest = true;
    else if (arg === '--strict-path-refs') options.strictPathRefs = true;
    else if (arg === '--root' || arg === '--config') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少参数`);
      options[arg === '--root' ? 'root' : 'config'] = path.resolve(value);
    } else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

function validateConfig(config) {
  if (!config || config.schemaVersion !== 1) throw new Error('配置 schemaVersion 必须为 1');
  if (!Number.isInteger(config.bytesPerKiB) || config.bytesPerKiB !== 1024) throw new Error('bytesPerKiB 必须为 1024');
  for (const key of ['activeDocs', 'basicDocs', 'forbiddenHistoryTitles', 'forbiddenActiveTerms', 'forbiddenSkillDrafts']) {
    if (!Array.isArray(config[key]) || config[key].some((x) => typeof x !== 'string' || !x)) throw new Error(`配置 ${key} 必须是非空字符串数组`);
  }
  if (!config.limits || !config.limits.files || !config.harnessInputs) throw new Error('配置缺少 limits/harnessInputs');
  for (const rel of config.activeDocs) {
    if (path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) throw new Error(`activeDocs 路径必须相对且不可逃逸：${rel}`);
    const limit = config.limits.files[rel];
    if (!limit || !Number.isInteger(limit.maxBytes) || limit.maxBytes < 0) throw new Error(`缺少有效字节上限：${rel}`);
    if (limit.maxLines != null && (!Number.isInteger(limit.maxLines) || limit.maxLines < 0)) throw new Error(`无效行数上限：${rel}`);
  }
  for (const rel of config.basicDocs) if (!config.activeDocs.includes(rel)) throw new Error(`basicDocs 不在 activeDocs 中：${rel}`);
  for (const key of ['basicTotalBytes', 'testTotalBytes']) {
    if (!Number.isInteger(config.limits[key]) || config.limits[key] < 0) throw new Error(`无效总字节上限：${key}`);
  }
  for (const [rel, lock] of Object.entries(config.harnessInputs)) {
    if (path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) throw new Error(`测试台输入路径必须相对且不可逃逸：${rel}`);
    if (!Number.isInteger(lock.bytes) || lock.bytes < 0 || !/^[0-9a-f]{64}$/i.test(lock.sha256 || '')) throw new Error(`测试台输入锁无效：${rel}`);
  }
  return config;
}

function loadConfig(configPath) {
  try {
    return validateConfig(JSON.parse(fs.readFileSync(configPath, 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`配置不存在：${configPath}`);
    throw new Error(`配置读取失败：${configPath}：${error.message}`);
  }
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function lineCount(text) {
  if (!text) return 0;
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.at(-1) === '') lines.pop();
  return lines.length;
}

function lineAt(text, index) {
  return text.slice(0, index).split(/\r\n|\n|\r/).length;
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function normalizeRel(rel) {
  return rel.replaceAll('\\', '/').replace(/^\.\//, '');
}

function externalReference(ref) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);
}

function targetPath(root, sourceRel, rawRef) {
  let ref = rawRef.trim();
  if (ref.startsWith('<') && ref.endsWith('>')) ref = ref.slice(1, -1);
  ref = ref.split('#')[0].split('?')[0];
  try { ref = decodeURIComponent(ref); } catch { throw new Error('URL 编码无法解析'); }
  ref = ref.replaceAll('\\', '/');
  if (!ref || externalReference(ref)) return null;
  return path.resolve(root, path.dirname(sourceRel), ref);
}

function checkLinks(root, sourceRel, text, report) {
  const patterns = [
    /!?\[[^\]\n]*\]\(\s*(<[^>\n]+>|[^\s)]+)(?:\s+["'][^"'\n]*["'])?\s*\)/g,
    /^\s{0,3}\[[^\]\n]+\]:\s*(<[^>\n]+>|[^\s]+)/gm,
  ];
  const seen = new Set();
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const rawRef = match[1];
      if (seen.has(rawRef)) continue;
      seen.add(rawRef);
      let target;
      try { target = targetPath(root, sourceRel, rawRef); }
      catch (error) {
        report.warnings.push(fail('PATH-REF-WARNING', `无法解析链接 ${rawRef}：${error.message}`, sourceRel, lineAt(text, match.index)));
        continue;
      }
      if (target == null) continue;
      if (!isInside(root, target)) {
        report.errors.push(fail('DOC-LINK-ESCAPE', `相对链接逃逸仓库根：${rawRef}`, sourceRel, lineAt(text, match.index)));
      } else if (!fs.existsSync(target)) {
        report.errors.push(fail('DOC-LINK', `相对链接目标不存在：${rawRef}`, sourceRel, lineAt(text, match.index)));
      }
    }
  }
  for (const match of text.matchAll(/\[[^\]\n]+\]\[([^\]\n]+)\]/g)) {
    if (/^\d+$/.test(match[1])) continue;
    if (!new RegExp(`^\\s{0,3}\\[${match[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]:`, 'm').test(text)) {
      report.warnings.push(fail('PATH-REF-WARNING', `引用式链接定义无法解析：${match[1]}`, sourceRel, lineAt(text, match.index)));
    }
  }
}

function checkBacktickPaths(root, sourceRel, text, report) {
  for (const match of text.matchAll(/`+([^`\r\n]+)`+/g)) {
    const raw = match[1].trim();
    const normalized = raw.replaceAll('\\', '/');
    if (!/(?:^|\/)(?:机制交流|_memory)\//.test(normalized) || !normalized.endsWith('.md')) continue;
    if (/^(?:[a-z]:|\/)/i.test(normalized) || normalized.includes('*') || normalized.includes('{') || normalized.startsWith('git show ')) continue;
    const clean = normalized.replace(/:\d+(?::\d+)?$/, '');
    if (!clean || clean.includes('${') || clean.includes('<') || clean.includes('>')) {
      report.warnings.push(fail('PATH-REF-WARNING', `反引号路径无法解析：${raw}`, sourceRel, lineAt(text, match.index)));
      continue;
    }
    const target = path.resolve(root, clean);
    if (!isInside(root, target)) report.errors.push(fail('PATH-REF', `反引号路径逃逸仓库根：${raw}`, sourceRel, lineAt(text, match.index)));
    else if (!fs.existsSync(target)) report.errors.push(fail('PATH-REF', `反引号路径不存在：${raw}`, sourceRel, lineAt(text, match.index)));
  }
}

function countOccurrences(text, needle) {
  let count = 0;
  let from = 0;
  while ((from = text.indexOf(needle, from)) !== -1) { count++; from += needle.length; }
  return count;
}

export function lintRepo(root, config, { strictPathRefs = false } = {}) {
  root = path.resolve(root);
  const report = {
    ok: false,
    root,
    sourceBaseSha: config.sourceBaseSha || null,
    summary: { errors: 0, warnings: 0, failedChecks: 0, passedChecks: 0 },
    metrics: {},
    errors: [],
    warnings: [],
    checks: [],
  };
  const check = (rule, ok, detail) => report.checks.push({ rule, status: ok ? 'pass' : 'fail', detail });
  const documents = new Map();

  for (const rel of config.activeDocs) {
    const absolute = path.join(root, rel);
    if (!fs.existsSync(absolute)) {
      report.errors.push(fail('ACTIVE-SIZE', `active 文档缺失：${rel}`, rel));
      check('ACTIVE-SIZE', false, rel);
      continue;
    }
    let bytes;
    try { bytes = fs.readFileSync(absolute); }
    catch (error) { report.errors.push(fail('ACTIVE-SIZE', `active 文档无法读取：${error.message}`, rel)); continue; }
    const text = bytes.toString('utf8');
    const metrics = { bytes: bytes.length, lines: lineCount(text) };
    documents.set(rel, { text, metrics });
    report.metrics[rel] = metrics;
    const limit = config.limits.files[rel];
    let ok = true;
    if (bytes.length > limit.maxBytes) {
      ok = false;
      report.errors.push(fail('ACTIVE-SIZE', `${bytes.length} B > ${limit.maxBytes} B`, rel));
    }
    if (limit.maxLines != null && metrics.lines > limit.maxLines) {
      ok = false;
      report.errors.push(fail('ACTIVE-SIZE', `${metrics.lines} 行 > ${limit.maxLines} 行`, rel));
    }
    check('ACTIVE-SIZE', ok, rel);
  }

  const sumBytes = (rels) => rels.reduce((sum, rel) => sum + (documents.get(rel)?.metrics.bytes || 0), 0);
  const basicBytes = sumBytes(config.basicDocs);
  const testBytes = sumBytes(config.activeDocs);
  report.metrics.basicTotalBytes = basicBytes;
  report.metrics.testTotalBytes = testBytes;
  for (const [rule, actual, maximum] of [
    ['ACTIVE-SIZE-TOTAL', basicBytes, config.limits.basicTotalBytes],
    ['ACTIVE-SIZE-TOTAL', testBytes, config.limits.testTotalBytes],
  ]) {
    const ok = actual <= maximum;
    if (!ok) report.errors.push(fail(rule, `${actual} B > ${maximum} B`));
    check(rule, ok, `${actual}/${maximum} B`);
  }

  for (const rel of config.activeDocs) {
    const doc = documents.get(rel);
    if (!doc) continue;
    const historyHits = config.forbiddenHistoryTitles.filter((title) => {
      if (title.startsWith('## ')) return new RegExp(`^#{1,6}\\s+${title.slice(3).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm').test(doc.text);
      return doc.text.includes(title);
    });
    for (const title of historyHits) {
      const index = doc.text.indexOf(title);
      report.errors.push(fail('NO-HISTORY-TITLE', `出现禁用历史日志标题/短语：${title}`, rel, index < 0 ? null : lineAt(doc.text, index)));
    }
    check('NO-HISTORY-TITLE', historyHits.length === 0, rel);
    const staleHits = config.forbiddenActiveTerms.filter((term) => doc.text.includes(term));
    for (const term of staleHits) {
      const index = doc.text.indexOf(term);
      const occurrences = countOccurrences(doc.text, term);
      report.errors.push(fail('NO-STALE-KPI', `出现过期 KPI/路径：${term}（${occurrences} 处）`, rel, index < 0 ? null : lineAt(doc.text, index)));
    }
    check('NO-STALE-KPI', staleHits.length === 0, rel);
  }

  const staleSkills = config.forbiddenSkillDrafts.filter((rel) => fs.existsSync(path.join(root, rel)));
  for (const rel of staleSkills) report.errors.push(fail('NO-STALE-SKILL', `过期技能草稿不得存在：${rel}`, rel));
  check('NO-STALE-SKILL', staleSkills.length === 0, String(staleSkills.length));

  for (const [rel, lock] of Object.entries(config.harnessInputs)) {
    const absolute = path.join(root, rel);
    if (!fs.existsSync(absolute)) {
      report.errors.push(fail('HARNESS-EXISTS', `测试台输入缺失：${rel}`, rel));
      check('HARNESS-EXISTS', false, rel);
      continue;
    }
    const bytes = fs.readFileSync(absolute);
    if (bytes.length === 0) {
      report.errors.push(fail('HARNESS-EXISTS', `测试台输入为 0 字节：${rel}`, rel));
      check('HARNESS-EXISTS', false, rel);
    } else check('HARNESS-EXISTS', true, rel);
    const actualHash = sha256(bytes);
    report.metrics[`sha256:${rel}`] = actualHash;
    const ok = bytes.length === lock.bytes && actualHash.toLowerCase() === lock.sha256.toLowerCase();
    if (!ok) report.errors.push(fail('HARNESS-HASH', `测试台输入哈希/字节变化：${rel}；当前 ${bytes.length} B / ${actualHash}；锁定 ${lock.bytes} B / ${lock.sha256}。更新必须显式 review。`, rel));
    check('HARNESS-HASH', ok, rel);
  }

  for (const rel of config.activeDocs) {
    const doc = documents.get(rel);
    if (!doc) continue;
    checkLinks(root, rel, doc.text, report);
    checkBacktickPaths(root, rel, doc.text, report);
    check('DOC-LINK', !report.errors.some((e) => e.file === rel && (e.rule === 'DOC-LINK' || e.rule === 'DOC-LINK-ESCAPE')), rel);
    check('PATH-REF', !report.errors.some((e) => e.file === rel && e.rule === 'PATH-REF'), rel);
  }

  if (strictPathRefs) {
    for (const warning of report.warnings) report.errors.push({ ...warning, rule: warning.rule === 'PATH-REF-WARNING' ? 'PATH-REF' : warning.rule });
    report.warnings = [];
  }
  report.summary.errors = report.errors.length;
  report.summary.warnings = report.warnings.length;
  report.summary.failedChecks = report.checks.filter((x) => x.status === 'fail').length;
  report.summary.passedChecks = report.checks.filter((x) => x.status === 'pass').length;
  report.ok = report.errors.length === 0;
  return report;
}

function makeFixture(baseDir) {
  const root = path.join(baseDir, 'repo');
  const files = {
    'AGENTS.md': '# AGENTS\n\n[113](机制交流/113-新测试编写规范.md)\n`_memory/MEMORY.md`\n',
    '_memory/MEMORY.md': '# MEMORY\n',
    '_memory/WORKLOG.md': '# WORKLOG\n',
    '机制交流/113-新测试编写规范.md': '# 113\n',
    '机制交流/98-近似机制清单.md': '{"fixture":true}\n',
    '机制交流/段数与能量-全角色.json': '{"fixture":"energy"}\n',
    '_docs/archive/武器DB2-84把-归档.json': '{"fixture":"weapons"}\n',
  };
  for (const [rel, text] of Object.entries(files)) {
    const absolute = path.join(root, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, text, 'utf8');
  }
  return { root, files };
}

function fixtureConfig(root, sourceConfig) {
  const config = structuredClone(sourceConfig);
  config.sourceBaseSha = 'selftest-fixture';
  for (const rel of Object.keys(config.harnessInputs)) {
    const bytes = fs.readFileSync(path.join(root, rel));
    config.harnessInputs[rel] = { bytes: bytes.length, sha256: sha256(bytes) };
  }
  return config;
}

function runCli(args) {
  const result = spawnSync(process.execPath, [SCRIPT_PATH, ...args], { encoding: 'utf8', windowsHide: true });
  let json = null;
  try { json = JSON.parse(result.stdout); } catch { /* 非 JSON 输出由调用方报告 */ }
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, json };
}

export function runSelftest(sourceConfig = loadConfig(DEFAULT_CONFIG_PATH)) {
  const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-text-lint-selftest-'));
  const cases = [];
  try {
    const define = (name, mutate, expectedRule, restore = true) => {
      const { root, files } = makeFixture(path.join(baseDir, name));
      const config = fixtureConfig(root, sourceConfig);
      const configPath = path.join(root, '_lint-config.json');
      fs.writeFileSync(configPath, JSON.stringify(config), 'utf8');
      const args = ['--root', root, '--config', configPath, '--json'];
      const before = runCli(args);
      const changed = mutate({ root, files, config });
      fs.writeFileSync(configPath, JSON.stringify(config), 'utf8');
      const injected = runCli(args);
      let restored = null;
      if (restore) {
        for (const [rel, text] of Object.entries(files)) fs.writeFileSync(path.join(root, rel), text, 'utf8');
        fs.writeFileSync(configPath, JSON.stringify(fixtureConfig(root, sourceConfig)), 'utf8');
        restored = runCli(args);
      }
      const ruleIds = [...new Set((injected.json?.errors || []).map((e) => e.rule))];
      const ok = expectedRule === 'VALID'
        ? before.status === 0 && before.json?.ok === true && injected.status === 0 && injected.json?.ok === true
        : before.status === 0 && before.json?.ok === true && injected.status === 1 && ruleIds.includes(expectedRule)
          && (!restore || (restored.status === 0 && restored.json?.ok === true));
      cases.push({
        name, ok, expectedRule,
        before: { exitCode: before.status, ok: before.json?.ok },
        injected: { exitCode: injected.status, ok: injected.json?.ok, ruleIds },
        restored: restored ? { exitCode: restored.status, ok: restored.json?.ok } : null,
        ...(!ok ? { stderr: injected.stderr || restored?.stderr || before.stderr } : {}),
      });
    };
    define('valid', () => {}, 'VALID', false);
    define('over-bytes', ({ root }) => fs.writeFileSync(path.join(root, 'AGENTS.md'), 'x'.repeat(20481)), 'ACTIVE-SIZE');
    define('over-lines', ({ root }) => fs.writeFileSync(path.join(root, 'AGENTS.md'), Array.from({ length: 201 }, (_, i) => `line ${i}`).join('\n')), 'ACTIVE-SIZE');
    define('history-title', ({ root }) => fs.appendFileSync(path.join(root, '_memory/MEMORY.md'), '\n## 最新进度\n'), 'NO-HISTORY-TITLE');
    define('stale-kpi', ({ root }) => fs.appendFileSync(path.join(root, '_memory/WORKLOG.md'), '\n1,089,427\n'), 'NO-STALE-KPI');
    define('stale-path', ({ root }) => fs.appendFileSync(path.join(root, '机制交流/113-新测试编写规范.md'), `\n${['C:', '001STAR', 'old'].join('\\')}\n`), 'NO-STALE-KPI');
    define('missing-harness', ({ root }) => fs.rmSync(path.join(root, '机制交流/98-近似机制清单.md')), 'HARNESS-EXISTS');
    define('changed-harness', ({ root }) => fs.appendFileSync(path.join(root, '机制交流/段数与能量-全角色.json'), ' '), 'HARNESS-HASH');
    define('stale-skill', ({ root }) => {
      const file = path.join(root, '技能草稿/ww-change-acceptance/SKILL.md');
      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, 'old');
    }, 'NO-STALE-SKILL', false);
    define('broken-link', ({ root }) => fs.writeFileSync(path.join(root, 'AGENTS.md'), '[missing](机制交流/missing.md)\n'), 'DOC-LINK');
    define('escape-link', ({ root }) => fs.writeFileSync(path.join(root, 'AGENTS.md'), '[escape](../outside.md)\n'), 'DOC-LINK-ESCAPE');
    define('broken-backtick', ({ root }) => fs.writeFileSync(path.join(root, 'AGENTS.md'), '`_memory/missing.md`\n'), 'PATH-REF');
    define('non-agents-broken-link', ({ root }) => fs.writeFileSync(path.join(root, '_memory/MEMORY.md'), '[missing](机制交流/missing.md)\n'), 'DOC-LINK');
    define('non-agents-broken-backtick', ({ root }) => fs.writeFileSync(path.join(root, '_memory/WORKLOG.md'), '`_memory/missing.md`\n'), 'PATH-REF');
    define('basic-total', ({ root }) => {
      fs.writeFileSync(path.join(root, 'AGENTS.md'), 'x'.repeat(20480));
      fs.writeFileSync(path.join(root, '_memory/MEMORY.md'), 'x'.repeat(20480));
      fs.writeFileSync(path.join(root, '_memory/WORKLOG.md'), 'x'.repeat(2049));
    }, 'ACTIVE-SIZE-TOTAL');
    define('test-total', ({ root }) => {
      fs.writeFileSync(path.join(root, 'AGENTS.md'), 'x'.repeat(20480));
      fs.writeFileSync(path.join(root, '_memory/MEMORY.md'), 'x'.repeat(20480));
      fs.writeFileSync(path.join(root, '_memory/WORKLOG.md'), 'x'.repeat(4097));
      fs.writeFileSync(path.join(root, '机制交流/113-新测试编写规范.md'), 'x'.repeat(16384));
    }, 'ACTIVE-SIZE-TOTAL');
    return { ok: cases.every((x) => x.ok), total: cases.length, passed: cases.filter((x) => x.ok).length, failed: cases.filter((x) => !x.ok).length, cases };
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

function printText(report) {
  for (const error of report.errors) console.log(`[FAIL] ${error.rule}${error.file ? ` ${error.file}${error.line ? `:${error.line}` : ''}` : ''}: ${error.message}`);
  for (const warning of report.warnings) console.log(`[WARN] ${warning.rule}${warning.file ? ` ${warning.file}${warning.line ? `:${warning.line}` : ''}` : ''}: ${warning.message}`);
  console.log(`RESULT: ${report.ok ? 'PASS' : 'FAIL'} | errors=${report.summary.errors} warnings=${report.summary.warnings} failedChecks=${report.summary.failedChecks}`);
}

function main() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.selftest) {
    let result;
    try { result = runSelftest(loadConfig(options.config)); }
    catch (error) { console.error(error.message); process.exitCode = 2; return; }
    if (options.json) console.log(JSON.stringify(result, null, 2));
    else {
      for (const item of result.cases) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name} -> ${item.expectedRule}; injected=${item.injected.exitCode}; restored=${item.restored?.exitCode ?? 'n/a'}`);
      console.log(`SELFTEST: ${result.passed}/${result.total} PASS, ${result.failed} FAIL`);
    }
    process.exitCode = result.ok ? 0 : 1;
    return;
  }
  let report;
  try {
    if (!fs.existsSync(options.root) || !fs.statSync(options.root).isDirectory()) throw new Error(`仓库根不存在或不是目录：${options.root}`);
    report = lintRepo(options.root, loadConfig(options.config), { strictPathRefs: options.strictPathRefs });
  } catch (error) { console.error(error.message); process.exitCode = 2; return; }
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) main();
