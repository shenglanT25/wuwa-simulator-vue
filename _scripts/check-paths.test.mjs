import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadAllowlist, runSelftest, scanRepository, scanText } from './check-paths.mjs';

const scriptPath = fileURLToPath(new URL('./check-paths.mjs', import.meta.url));
const retiredName = ['鸣朝', '伤害模拟器2'].join('');
const oldPath = ['C:', '001STAR', retiredName, 'x.js'].join('/');

test('注释与文档字符串按词法剥离，字符串中的绝对路径判红', () => {
  assert.deepEqual(scanText('_scripts/a.mjs', `// ${oldPath}\n/* ${oldPath} */\nconst x = 'https://example.test';\n`), []);
  assert.deepEqual(scanText('_scripts/a.py', `# ${oldPath}\n"""${oldPath}"""\nx = 1\n`), []);
  const hits = scanText('_scripts/a.py', `x = '${oldPath}'\n`);
  assert.equal(hits.length, 3);
  assert.ok(hits.some((hit) => hit.rule === 'ABS-DRIVE'));
  assert.equal(hits.find((hit) => hit.rule === 'ABS-DRIVE').line, 1);
});

test('停用根名与旧目录名分别给出规则、文件、行号', () => {
  const hits = scanText('ui-v2/src/a.vue', `<script setup>\nconst a = '${oldPath}';\n</script>\n`);
  assert.ok(hits.some((hit) => hit.rule === 'ABS-DRIVE' && hit.file === 'ui-v2/src/a.vue' && hit.line === 2));
  assert.ok(hits.some((hit) => hit.rule === 'RETIRED-ROOT-001STAR'));
  assert.ok(hits.some((hit) => hit.rule === 'RETIRED-ROOT-NAME'));
});

test('显式 allowlist 只抑制完全匹配条目', () => {
  const source = `const a = '${oldPath}';\n`;
  const allowlist = [
    { file: '_scripts/a.mjs', line: 1, rule: 'ABS-DRIVE', value: oldPath.slice(0, 3) },
    { file: '_scripts/a.mjs', line: 1, rule: 'RETIRED-ROOT-001STAR', value: ['/', '001STAR', '/'].join('') },
    { file: '_scripts/a.mjs', line: 1, rule: 'RETIRED-ROOT-NAME', value: retiredName },
  ];
  assert.deepEqual(scanText('_scripts/a.mjs', source, { allowlist }), []);
  assert.equal(scanText('_scripts/a.mjs', source, { allowlist: [{ ...allowlist[0], line: 2 }] }).length, 3);
});

test('仓库扫描遵守排除目录', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-check-paths-test-'));
  try {
    const files = {
      '_scripts/a.mjs': 'const ok = true;\n',
      'ui-v2/src/a.js': `const old = '${oldPath}';\n`,
      'ui-v2/dist/ignored.js': `const old = '${oldPath}';\n`,
      '_work/ignored.mjs': `const old = '${oldPath}';\n`,
      '_vendor/domtest/node_modules/ignored.js': `const old = '${oldPath}';\n`,
    };
    for (const [rel, text] of Object.entries(files)) {
      const file = path.join(root, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text, 'utf8');
    }
    const report = scanRepository(root);
    assert.equal(report.filesScanned, 2);
    assert.equal(report.violations.length, 3);
    assert.equal(report.ok, false);
    assert.ok(report.violations.every((hit) => hit.file === 'ui-v2/src/a.js'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--selftest 全绿且 CLI 支持 JSON', () => {
  const result = spawnSync(process.execPath, [scriptPath, '--selftest', '--json'], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.failed, 0);
});

test('allowlist 配置校验拒绝越界规则', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-check-paths-allowlist-'));
  try {
    const file = path.join(root, 'allowlist.json');
    fs.writeFileSync(file, JSON.stringify([{ file: '_scripts/a.mjs', line: 1, rule: 'OTHER', value: ['C:', '/'].join('') }]));
    assert.throws(() => loadAllowlist(file), /allowlist 条目无效/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
