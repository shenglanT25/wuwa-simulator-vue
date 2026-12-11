#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORTABLE_PYTHON = ['C:', '002START', 'jx-assistant', 'jxai', '技能', '_runtime', 'python', 'python.exe'].join(path.sep);
const COMMANDS = ['node', 'npm', 'git'];

function normalizeError(error) {
  return { code: error?.code || null, message: error?.message || String(error) };
}

export function probeEnvironment({
  env = process.env,
  platform = process.platform,
  existsSync = fs.existsSync,
  spawn = spawnSync,
  execPath = process.execPath,
  versions = process.versions,
} = {}) {
  const pythonExists = existsSync(PORTABLE_PYTHON);
  let spawnProbe;
  try {
    const result = spawn(execPath, ['-e', 'process.stdout.write("ok")'], {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    });
    spawnProbe = {
      capability: !result.error && result.status === 0 && result.stdout === 'ok',
      status: result.status,
      stdout: result.stdout || '',
      error: result.error ? normalizeError(result.error) : null,
    };
  } catch (error) {
    spawnProbe = { capability: false, status: null, stdout: '', error: normalizeError(error) };
  }

  const pathValue = env.PATH || env.Path || '';
  const pathEntries = pathValue.split(path.delimiter).filter(Boolean);
  const commands = {};
  for (const command of COMMANDS) {
    const names = platform === 'win32'
      ? [`${command}.exe`, `${command}.cmd`, `${command}.bat`, command]
      : [command];
    const found = pathEntries.some((entry) => names.some((name) => existsSync(path.join(entry, name))));
    commands[command] = { capability: found, pathHint: found ? 'PATH' : null };
  }
  commands.node = { capability: true, pathHint: execPath };

  const sample = '鸣潮';
  const utf8RoundTrip = Buffer.from(sample, 'utf8').toString('utf8') === sample;
  const sandboxHints = Object.fromEntries(
    ['JXAI_SANDBOX', 'JXAI_SANDBOX_MODE', 'SANDBOX', 'SANDBOX_MODE', 'CI']
      .filter((key) => env[key] != null)
      .map((key) => [key, env[key]]),
  );
  const permissionMode = env.JXAI_PERMISSION_MODE || env.JXAI_PERMISSION || null;
  const permission = {
    mode: permissionMode,
    known: permissionMode != null,
    platform,
    arch: process.arch,
    cwd: process.cwd(),
    sandboxHints,
    inference: spawnProbe.capability
      ? '子进程可启动；仅能推断当前执行上下文允许所需子进程，不能据此证明完整 ACL 权限。'
      : '子进程不可启动；可能受沙箱或 ACL 限制，需在允许的环境补验。',
  };

  return {
    schema: 'ww-env-probe/1',
    ok: true,
    capability: spawnProbe.capability && pythonExists && Object.values(commands).every((item) => item.capability),
    node: {
      version: versions.node,
      execPath,
      versions: { v8: versions.v8, uv: versions.uv, zlib: versions.zlib },
    },
    portablePython: { path: PORTABLE_PYTHON, exists: pythonExists, capability: pythonExists },
    utf8: {
      supported: true,
      roundTrip: utf8RoundTrip,
      pythonUtf8: env.PYTHONUTF8 === '1',
      pythonIoUtf8: env.PYTHONIOENCODING?.toLowerCase() === 'utf-8',
    },
    spawn: spawnProbe,
    permission,
    commands,
    platform: { os: os.type(), release: os.release(), platform, arch: process.arch },
    notes: [
      '本探针不启动服务，不读取助手配置。',
      '退出码 0 仅表示探测完成；能力缺失记录为 capability:false。',
      '沙箱/权限结论只报告可推断信息，不把未知宣称为已授权。',
    ],
  };
}

export function runCli() {
  const report = probeEnvironment();
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  runCli();
}
