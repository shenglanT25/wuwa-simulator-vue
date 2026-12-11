import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { probeEnvironment } from './env-probe.mjs';

const scriptPath = fileURLToPath(new URL('./env-probe.mjs', import.meta.url));

const fakeEnv = {
  PATH: ['C:', 'bin'].join(path.delimiter),
  PYTHONUTF8: '1',
  PYTHONIOENCODING: 'utf-8',
  JXAI_PERMISSION_MODE: 'workspace-write',
  SANDBOX: '1',
};

function fakeSpawn(status, stdout, error = null) {
  return () => ({ status, stdout, error });
}

test('探测成功输出完整 JSON，能力齐全', () => {
  const report = probeEnvironment({
    env: fakeEnv,
    platform: 'win32',
    existsSync: (file) => !file.endsWith('git.exe') && !file.endsWith('git.cmd') && !file.endsWith('git.bat') && !file.endsWith('git'),
    spawn: fakeSpawn(0, 'ok'),
    execPath: ['C:', 'node', 'node.exe'].join(path.sep),
  });
  assert.equal(report.ok, true);
  assert.equal(report.spawn.capability, true);
  assert.equal(report.portablePython.capability, true);
  assert.equal(report.utf8.roundTrip, true);
  assert.equal(report.permission.known, true);
  assert.equal(report.commands.node.capability, true);
  assert.equal(report.commands.npm.capability, true);
  assert.equal(report.commands.git.capability, false);
  assert.equal(report.capability, false);
});

test('spawn EPERM 与便携 Python 缺失都写 capability:false，但不伪装探测失败', () => {
  const report = probeEnvironment({
    env: fakeEnv,
    platform: 'win32',
    existsSync: () => false,
    spawn: fakeSpawn(null, '', Object.assign(new Error('spawn EPERM'), { code: 'EPERM' })),
  });
  assert.equal(report.ok, true);
  assert.equal(report.spawn.capability, false);
  assert.equal(report.spawn.error.code, 'EPERM');
  assert.equal(report.portablePython.exists, false);
  assert.equal(report.capability, false);
});

test('CLI 输出 JSON 且退出码 0', () => {
  const result = spawnSync(process.execPath, [scriptPath], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.schema, 'ww-env-probe/1');
  assert.equal(report.ok, true);
  assert.equal(typeof report.node.version, 'string');
  assert.equal(typeof report.spawn.capability, 'boolean');
});
