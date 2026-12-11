#!/usr/bin/env node
// 技能分段 · 视频帧表解析管线 —— 第 1 步：抽帧
//
// 用法：
//   node _scripts/segments/extract-frames.mjs --video <mp4> --out <dir> --fps 60 [--from 0] [--to 3]
//
// 产出：<out>/<frame:06d>.png  +  <out>/frames.json
//   frames.json = { video, srcFps, srcFrames, outFps, outFrames, interpolated,
//                   frames: [{ frame, t, file }], ... }
//   t = round(frame / outFps, 6)   （frame 为「输出帧号」，从 0 起；--from 时基数为 round(from*outFps)）
//
// 纪律：源帧率 ≠ 输出帧率（例如源 30fps → 输出 60fps）时产物是**插值**，帧位精度上限仍是 1/源帧率 秒；
//       脚本必须显式标注 interpolated:true 并在 stdout 打警告，禁止让下游误以为拿到了 60fps 真数据。
//
// 只读源视频，不修改任何仓库文件；抽帧产物应写到仓库外或 .jxai/tmp/。

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// 子进程统一走「文件描述符重定向」而不是管道：
// 在受限令牌沙箱里 spawn + pipe 会 EPERM（libuv 需要传递管道句柄），换成 stdio 直接给 fd 即可。
function run(bin, args) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jxseg-'));
  const outF = path.join(tmp, 'out.txt');
  const errF = path.join(tmp, 'err.txt');
  const fo = fs.openSync(outF, 'w');
  const fe = fs.openSync(errF, 'w');
  let r;
  try { r = spawnSync(bin, args, { stdio: ['ignore', fo, fe], windowsHide: true }); }
  finally { fs.closeSync(fo); fs.closeSync(fe); }
  const stdout = fs.readFileSync(outF, 'utf8');
  const stderr = fs.readFileSync(errF, 'utf8');
  fs.rmSync(tmp, { recursive: true, force: true });
  return { status: r.status, error: r.error, stdout, stderr };
}

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// 本机 ffmpeg bin 目录（FFMPEG_BIN 指定目录，否则用 LOCALAPPDATA 兜底；单工具仍可用 --ffmpeg/--ffprobe 或 FFMPEG/FFPROBE 覆盖）
const LOCAL_BIN = process.env.FFMPEG_BIN
  ?? path.join(process.env.LOCALAPPDATA ?? "", "ffmpeg", "ffmpeg-master-latest-win64-gpl", "bin");

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const k = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[k] = true;
    else { out[k] = next; i++; }
  }
  return out;
}

function die(msg, code = 1) {
  console.error(`[extract-frames] 错误：${msg}`);
  process.exit(code);
}

function resolveBin(kind, explicit) {
  if (explicit) return explicit;
  const env = kind === 'ffprobe' ? process.env.FFPROBE : process.env.FFMPEG;
  if (env) return env;
  const local = path.join(LOCAL_BIN, `${kind}.exe`);
  if (fs.existsSync(local)) return local;
  return kind; // 交给 PATH
}

// 30/1 → 30；30000/1001 → 29.97…
function parseRate(s) {
  if (!s) return null;
  const m = /^(\d+)\/(\d+)$/.exec(String(s).trim());
  if (m) {
    const n = Number(m[1]), d = Number(m[2]);
    if (d > 0 && n > 0) return n / d;
    return null;
  }
  const v = Number(s);
  return Number.isFinite(v) && v > 0 ? v : null;
}

function round6(x) { return Math.round(x * 1e6) / 1e6; }

function probe(ffprobe, video) {
  const args = ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=r_frame_rate,avg_frame_rate,nb_frames,width,height,duration:format=duration',
    '-of', 'json', video];
  const r = run(ffprobe, args);
  if (r.error) die(`无法执行 ffprobe（${ffprobe}）：${r.error.message}`);
  if (r.status !== 0) die(`ffprobe 失败（exit ${r.status}）：${(r.stderr || '').trim()}`);
  let j;
  try { j = JSON.parse(r.stdout); } catch (e) { die(`ffprobe 输出不是 JSON：${e.message}`); }
  const st = (j.streams && j.streams[0]) || {};
  const fmt = j.format || {};
  const srcFps = parseRate(st.r_frame_rate) || parseRate(st.avg_frame_rate);
  if (!srcFps) die('ffprobe 未能读出源帧率，拒绝猜测');
  const duration = Number(st.duration) || Number(fmt.duration) || null;
  let srcFrames = Number(st.nb_frames);
  if (!Number.isFinite(srcFrames) || srcFrames <= 0) {
    if (!duration) die('ffprobe 既无 nb_frames 也无 duration，无法确定源帧数，拒绝猜测');
    srcFrames = Math.round(duration * srcFps);
  }
  return { srcFps, srcFrames, width: st.width || null, height: st.height || null, duration };
}

function main() {
  const argv = parseArgs(process.argv.slice(2));
  if (argv.h || argv.help) {
    console.log('用法：node _scripts/segments/extract-frames.mjs --video <mp4> --out <dir> --fps 60 [--from 0] [--to 3]');
    return;
  }
  const video = argv.video;
  const outDir = argv.out;
  if (!video || video === true) die('缺少 --video <mp4>');
  if (!outDir || outDir === true) die('缺少 --out <dir>');
  if (!fs.existsSync(video)) die(`源视频不存在：${video}`);

  const outFps = Number(argv.fps === undefined ? 60 : argv.fps);
  if (!Number.isFinite(outFps) || outFps <= 0) die(`--fps 非法：${argv.fps}`);

  const ffmpeg = resolveBin('ffmpeg', argv.ffmpeg);
  const ffprobe = resolveBin('ffprobe', argv.ffprobe);
  const info = probe(ffprobe, video);

  const from = argv.from === undefined ? 0 : Number(argv.from);
  if (!Number.isFinite(from) || from < 0) die(`--from 非法：${argv.from}`);
  let to = null;
  if (argv.to !== undefined) {
    to = Number(argv.to);
    if (!Number.isFinite(to) || to <= 0) die(`--to 非法：${argv.to}`);
    if (to <= from) die(`--to (${to}) 必须大于 --from (${from})`);
    if (info.duration && from >= info.duration) die(`--from (${from}) 超出视频时长 ${info.duration}s`);
    if (info.duration && to > info.duration) { console.error(`[extract-frames] 注意：--to ${to} 超过时长 ${info.duration}s，按 ${info.duration}s 截断`); to = info.duration; }
  }
  const dur = to === null ? null : round6(to - from);
  const baseFrame = Math.round(from * outFps); // --from 有值时输出帧号接着全局时刻走，t 不会从 0 重来

  fs.mkdirSync(outDir, { recursive: true });
  // 清掉旧的 %06d.png，避免上一次更高帧率的残帧混进 outFrames
  for (const f of fs.readdirSync(outDir)) {
    if (/^\d{6}\.png$/.test(f)) fs.rmSync(path.join(outDir, f));
  }

  const args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y'];
  if (from > 0) args.push('-ss', String(from)); // 输入侧 seek：转码时 ffmpeg 默认 accurate_seek，帧精确
  args.push('-i', video);
  if (dur !== null) args.push('-t', String(dur));
  args.push('-vf', `fps=${outFps}`, '-start_number', String(baseFrame), '-pix_fmt', 'rgb24');
  args.push(path.join(outDir, '%06d.png'));

  const r = run(ffmpeg, args);
  if (r.error) die(`无法执行 ffmpeg（${ffmpeg}）：${r.error.message}`);
  if (r.status !== 0) die(`ffmpeg 失败（exit ${r.status}）：${(r.stderr || '').trim().slice(-1500)}`);

  const files = fs.readdirSync(outDir).filter(f => /^\d{6}\.png$/.test(f)).sort();
  const frames = files.map(f => {
    const frame = Number(f.slice(0, 6)); // 文件名即输出帧号（-start_number 保证与 t 一致）
    return { frame, t: round6(frame / outFps), file: f };
  });

  const interpolated = Math.abs(outFps - info.srcFps) > 1e-9;
  const payload = {
    video: path.resolve(video),
    videoName: path.basename(video),
    srcFps: round6(info.srcFps),
    srcFrames: info.srcFrames,
    srcDurationSec: info.duration === null ? null : round6(info.duration),
    srcWidth: info.width,
    srcHeight: info.height,
    outFps: round6(outFps),
    outFrames: frames.length,
    interpolated,
    from: round6(from),
    to: to === null ? null : round6(to),
    outDir: path.resolve(outDir),
    note: interpolated
      ? `源 ${round6(info.srcFps)}fps 与输出 ${round6(outFps)}fps 不同：产物为插值（重复帧），帧位精度上限 ${round6(1 / info.srcFps)} s = 1/${round6(info.srcFps)} s，不代表 ${round6(outFps)}fps 真采样`
      : `源与输出同为 ${round6(outFps)}fps，无插值`,
    frames,
  };
  const jsonPath = path.join(outDir, 'frames.json');
  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 1) + '\n', 'utf8');

  if (interpolated) {
    console.log(`[extract-frames] 警告：源 ${round6(info.srcFps)}fps → 输出 ${round6(outFps)}fps 为插值，精度上限 1/${round6(info.srcFps)} s`);
  }
  if (to !== null) {
    const expect = Math.round(dur * outFps);
    if (Math.abs(frames.length - expect) > Math.max(1, outFps * 0.1)) {
      console.error(`[extract-frames] 注意：区间 ${from}~${to}s 期望约 ${expect} 帧，实际 ${frames.length} 帧（seek/滤镜边界差异）`);
    }
  }
  console.log(`[extract-frames] frames=${frames.length} srcFps=${round6(info.srcFps)} outFps=${round6(outFps)} interpolated=${interpolated} out=${path.resolve(jsonPath)}`);
}

main();