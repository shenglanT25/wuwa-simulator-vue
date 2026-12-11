import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extractParagraphs, lintDocs, normalizeParagraph, runSelftest } from './active-doc-duplication-lint.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(HERE, 'active-doc-duplication-lint.mjs');
const DUPLICATE = '资源不足时不得静默吞掉已经放进轴里的技能，必须按当前实际资源结算并保留异常来源与可追溯证据。'.repeat(2);

function fixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'active-doc-dup-test-'));
  for (const [rel, text] of Object.entries(files)) {
    const absolute = path.join(root, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, text);
  }
  return root;
}
function cli(args, cwd = ROOT) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' });
}

test('规范化稳定，跨文档重复段给出两处文件/行号与 sha256', () => {
  assert.equal(normalizeParagraph('A   B\nC'), 'A B C');
  assert.equal(normalizeParagraph('Ａ　Ｂ'), 'A B');
  const root = fixture({ 'a.md': `# A\n\n${DUPLICATE}\n`, 'b.md': `# B\n\n说明\n\n${DUPLICATE}\n` });
  try {
    const report = lintDocs(root, { activeDocs: ['a.md', 'b.md'] }, { strict: true });
    assert.equal(report.ok, false);
    assert.equal(report.warnings.length, 1);
    const warning = report.warnings[0];
    assert.deepEqual(warning.occurrences.map((x) => [x.file, x.line]), [['a.md', 3], ['b.md', 5]]);
    assert.equal(warning.hash, crypto.createHash('sha256').update(normalizeParagraph(DUPLICATE)).digest('hex'));
    assert.equal(warning.length >= 80, true);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('代码围栏、表格、纯链接/指针与短段落不误报', () => {
  const table = `| 规则 | 说明 |\n| --- | --- |\n| 资源 | ${DUPLICATE} |\n`;
  const fence = '```md\n' + DUPLICATE + '\n```\n';
  const pointer = '[118](机制交流/118-协作与交付规则-v2.1.md)\n`_memory/MEMORY.md`\n';
  const short = '同一段短规则。';
  const root = fixture({ 'a.md': table + fence + pointer + short, 'b.md': table + fence + pointer + short });
  try {
    assert.deepEqual(extractParagraphs(fs.readFileSync(path.join(root, 'a.md'), 'utf8'), 'a.md'), []);
    const report = lintDocs(root, { activeDocs: ['a.md', 'b.md'] }, { strict: true });
    assert.equal(report.ok, true, JSON.stringify(report.warnings));
    assert.equal(report.warnings.length, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('同文档内重复不视为跨文档重复', () => {
  const root = fixture({ 'a.md': `${DUPLICATE}\n\n${DUPLICATE}\n` });
  try {
    const report = lintDocs(root, { activeDocs: ['a.md'] }, { strict: true });
    assert.equal(report.ok, true);
    assert.equal(report.warnings.length, 0);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('默认 warning exit 0，strict exit 1，selftest 全绿', () => {
  const root = fixture({ 'a.md': DUPLICATE, 'b.md': DUPLICATE });
  try {
    const configPath = path.join(root, 'config.json');
    fs.writeFileSync(configPath, JSON.stringify({ activeDocs: ['a.md', 'b.md'] }));
    const normal = cli(['--root', root, '--config', configPath, '--json'], root);
    const strict = cli(['--root', root, '--config', configPath, '--strict', '--json'], root);
    assert.equal(normal.status, 0, normal.stderr);
    assert.equal(strict.status, 1, strict.stderr);
    assert.equal(JSON.parse(normal.stdout).counts.duplicateGroups, 1);
    assert.equal(runSelftest().ok, true);
    const selftest = cli(['--selftest', '--json'], root);
    assert.equal(selftest.status, 0, selftest.stderr);
    assert.equal(JSON.parse(selftest.stdout).ok, true);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
