import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  buildMetrics,
  finalOnlyExitCode,
  readActiveDocsSavings,
  summarizeResults,
} from './verify-all.mjs';

const scriptPath = fileURLToPath(new URL('./verify-all.mjs', import.meta.url));
const gateNames = [
  'fingerprint', 'vs-archive', 'baseline-run', 'test-engine', 'schema-check',
  'audit-duplicates', 'audit-role-branches', 'phase-fields', 'domtest',
];

test('--final 与 --only 同用返回 exit 2', () => {
  assert.equal(finalOnlyExitCode(true, 'fingerprint'), 2);
  assert.equal(finalOnlyExitCode(true, null), 0);
  const result = spawnSync(process.execPath, [scriptPath, '--final', '--only', 'fingerprint'], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--final 不能与 --only 同用/);
});

test('SKIP/EPERM 进入 skipLedger 且永不计 PASS', () => {
  const summary = summarizeResults([
    { name: 'fingerprint', status: 'PASS', code: 0 },
    { name: 'test-engine', status: 'SKIP', code: 'EPERM', detail: 'spawn EPERM', why: '环境拒绝' },
  ]);
  assert.equal(summary.tally.PASS, 1);
  assert.equal(summary.tally.SKIP, 1);
  assert.equal(summary.failedTotal, 0);
  assert.equal(summary.skipLedger.length, 1);
  assert.equal(summary.skipLedger[0].countsAsPass, false);
  assert.match(summary.skipLedger[0].remediation, /补验/);
});

test('完整九闸指标读取 M1~M5，不编造缺失值', () => {
  const results = gateNames.map((name) => ({ name, status: 'PASS', code: 0, out: '' }));
  results.find((item) => item.name === 'baseline-run').out = '汇总：1245/1245 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条';
  results.find((item) => item.name === 'test-engine').out = '全部通过 (739 项)';
  const metrics = buildMetrics(results, {
    baselineReport: { selftest: Array.from({ length: 19 }, () => ({ detected: true })) },
    activeDocsSavings: { baseline: 'HEAD', previousActiveDocsBytes: 1000, activeDocsBytes: 900, savedBytes: 100, documents: [] },
  });
  assert.deepEqual(metrics.M1, { passed: 9, total: 9, failed: 0, skipped: 0, warnings: 0, passRate: 1 });
  assert.deepEqual(metrics.M2, { verified: 0, pending: 0, exempt: 1, total: 0 });
  assert.equal(metrics.M3, 19);
  assert.equal(metrics.M4, 739);
  assert.equal(metrics.M5.savedBytes, 100);
});

test('调试子集与缺失来源的指标写 null', () => {
  const metrics = buildMetrics([{ name: 'fingerprint', status: 'PASS', out: '合计：命中 4233 行｜差异 0 行' }]);
  assert.equal(metrics.M1, null);
  assert.equal(metrics.M2, null);
  assert.equal(metrics.M3, null);
  assert.equal(metrics.M4, null);
  assert.equal(metrics.M5, null);
});

test('活跃文档节约在来源缺失时写 null', () => {
  assert.equal(readActiveDocsSavings(path.join(process.cwd(), '_jxai_missing_root_')), null);
});

test('大于 1 MiB 的文档仍能读取字节，不因默认 maxBuffer 假 null', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-verify-m5-large-'));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  try {
    git('init', '--quiet');
    git('config', 'user.email', 'selftest@example.invalid');
    git('config', 'user.name', 'selftest');
    fs.writeFileSync(path.join(root, 'big.md'), 'x'.repeat(1200 * 1024), 'utf8');
    git('add', '--', 'big.md');
    git('commit', '--quiet', '-m', 'fixture');
    const rev = git('rev-parse', 'HEAD');
    fs.mkdirSync(path.join(root, '_scripts'), { recursive: true });
    fs.writeFileSync(path.join(root, '_scripts', 'agent-text-lint.config.json'), JSON.stringify({
      sourceBaseSha: rev,
      activeDocs: ['big.md'],
    }), 'utf8');
    const metrics = readActiveDocsSavings(root);
    assert.equal(metrics.previousActiveDocsBytes, 1200 * 1024);
    assert.equal(metrics.activeDocsBytes, 1200 * 1024);
    assert.equal(metrics.savedBytes, 0);
    assert.equal(metrics.documents[0].previousError, null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('verify-all --selftest 全绿', () => {
  const result = spawnSync(process.execPath, [scriptPath, '--selftest'], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /RESULT: PASS/);
  assert.match(result.stdout, /共 \d+ 条/);
});
