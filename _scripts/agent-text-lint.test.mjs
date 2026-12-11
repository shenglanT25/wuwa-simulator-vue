import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'agent-text-lint.mjs');
const sourceConfig = JSON.parse(fs.readFileSync(path.join(path.dirname(scriptPath), 'agent-text-lint.config.json'), 'utf8'));

function hash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function withFixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-text-lint-test-'));
  const originals = new Map();
  try {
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
      originals.set(absolute, text);
    }
    const config = structuredClone(sourceConfig);
    for (const rel of Object.keys(config.harnessInputs)) {
      const bytes = fs.readFileSync(path.join(root, rel));
      config.harnessInputs[rel] = { bytes: bytes.length, sha256: hash(bytes) };
    }
    const configPath = path.join(root, '_lint-config.json');
    fs.writeFileSync(configPath, JSON.stringify(config), 'utf8');
    const invoke = (extra = []) => {
      const result = spawnSync(process.execPath, [scriptPath, '--root', root, '--config', configPath, '--json', ...extra], { encoding: 'utf8', windowsHide: true });
      assert.equal(result.error, undefined);
      return { status: result.status, report: JSON.parse(result.stdout), stderr: result.stderr };
    };
    return run({ root, originals, invoke });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertFailure(invoke, rule) {
  const result = invoke();
  assert.equal(result.status, 1);
  assert.equal(result.report.ok, false);
  assert.ok(result.report.errors.some((error) => error.rule === rule), `未命中 ${rule}: ${JSON.stringify(result.report.errors)}`);
  return result;
}

test('合格样本退出码 0，JSON ok=true', () => withFixture(({ invoke }) => {
  const result = invoke();
  assert.equal(result.status, 0);
  assert.equal(result.report.ok, true);
  assert.equal(result.report.summary.errors, 0);
  assert.equal(result.report.metrics.basicTotalBytes > 0, true);
}));

test('AGENTS 超字节退出码 1，命中 ACTIVE-SIZE', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, 'x'.repeat(20481));
  assertFailure(invoke, 'ACTIVE-SIZE');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('AGENTS 超行数退出码 1，命中 ACTIVE-SIZE', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, Array.from({ length: 201 }, (_, i) => `line ${i}`).join('\n'));
  assertFailure(invoke, 'ACTIVE-SIZE');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('历史日志标题退出码 1，命中 NO-HISTORY-TITLE', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '_memory/MEMORY.md');
  fs.appendFileSync(file, '\n## 最新进度\n');
  assertFailure(invoke, 'NO-HISTORY-TITLE');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('旧 KPI 退出码 1，命中 NO-STALE-KPI', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '_memory/WORKLOG.md');
  fs.appendFileSync(file, '\nbaseline-run 1173/1173\n');
  assertFailure(invoke, 'NO-STALE-KPI');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('旧路径退出码 1，命中 NO-STALE-KPI', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '机制交流/113-新测试编写规范.md');
  fs.appendFileSync(file, `\n${['C:', '001STAR', ['鸣朝', '伤害模拟器2'].join('')].join('\\')}\n`);
  assertFailure(invoke, 'NO-STALE-KPI');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('缺测试台输入退出码 1，命中 HARNESS-EXISTS', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '机制交流/98-近似机制清单.md');
  fs.rmSync(file);
  assertFailure(invoke, 'HARNESS-EXISTS');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('测试台输入哈希变化退出码 1，命中 HARNESS-HASH', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '机制交流/段数与能量-全角色.json');
  fs.appendFileSync(file, ' ');
  assertFailure(invoke, 'HARNESS-HASH');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('过期技能草稿存在退出码 1，命中 NO-STALE-SKILL', () => withFixture(({ root, invoke }) => {
  const file = path.join(root, '技能草稿/ww-mechanic-intake/SKILL.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'old');
  assertFailure(invoke, 'NO-STALE-SKILL');
  fs.rmSync(file);
  assert.equal(invoke().status, 0);
}));

test('相对 Markdown 断链退出码 1，命中 DOC-LINK', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, '[missing](机制交流/missing.md)\n');
  assertFailure(invoke, 'DOC-LINK');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('相对 Markdown 链接逃逸根退出码 1，命中 DOC-LINK-ESCAPE', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, '[escape](../outside.md)\n');
  assertFailure(invoke, 'DOC-LINK-ESCAPE');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('反引号 Markdown 路径缺失退出码 1，命中 PATH-REF', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, '`_memory/missing.md`\n');
  assertFailure(invoke, 'PATH-REF');
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('非 AGENTS active 文档断链同样命中 DOC-LINK', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '_memory/MEMORY.md');
  fs.writeFileSync(file, '[missing](机制交流/missing.md)\n');
  const result = assertFailure(invoke, 'DOC-LINK');
  assert.ok(result.report.errors.some((error) => error.file === '_memory/MEMORY.md'));
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('非 AGENTS active 文档反引号路径缺失同样命中 PATH-REF', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, '_memory/WORKLOG.md');
  fs.writeFileSync(file, '`_memory/missing.md`\n');
  const result = assertFailure(invoke, 'PATH-REF');
  assert.ok(result.report.errors.some((error) => error.file === '_memory/WORKLOG.md'));
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));

test('基础自动加载三件总字节超限命中 ACTIVE-SIZE-TOTAL', () => withFixture(({ root, originals, invoke }) => {
  for (const [rel, size] of [['AGENTS.md', 20480], ['_memory/MEMORY.md', 20480], ['_memory/WORKLOG.md', 2049]]) {
    fs.writeFileSync(path.join(root, rel), 'x'.repeat(size));
  }
  assertFailure(invoke, 'ACTIVE-SIZE-TOTAL');
  for (const [file, text] of originals) fs.writeFileSync(file, text);
  assert.equal(invoke().status, 0);
}));

test('测试自动加载集总字节超限命中 ACTIVE-SIZE-TOTAL', () => withFixture(({ root, originals, invoke }) => {
  for (const [rel, size] of [['AGENTS.md', 20480], ['_memory/MEMORY.md', 20480], ['_memory/WORKLOG.md', 4097], ['机制交流/113-新测试编写规范.md', 16384]]) {
    fs.writeFileSync(path.join(root, rel), 'x'.repeat(size));
  }
  assertFailure(invoke, 'ACTIVE-SIZE-TOTAL');
  for (const [file, text] of originals) fs.writeFileSync(file, text);
  assert.equal(invoke().status, 0);
}));

test('无法解析的引用式链接登记 warning，不硬错', () => withFixture(({ root, originals, invoke }) => {
  const file = path.join(root, 'AGENTS.md');
  fs.writeFileSync(file, '[unknown][not-defined]\n');
  const result = invoke();
  assert.equal(result.status, 0);
  assert.equal(result.report.ok, true);
  assert.ok(result.report.warnings.some((warning) => warning.rule === 'PATH-REF-WARNING'));
  fs.writeFileSync(file, originals.get(file));
  assert.equal(invoke().status, 0);
}));
