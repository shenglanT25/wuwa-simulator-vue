#!/usr/bin/env node
// 技能分段 · 视频帧表解析管线 —— 第 2 步：hits.jsonl → 60fps 帧位（事件表）
//
// 用法：
//   node _scripts/segments/hits-to-segments.mjs --hits <hits.jsonl> --fps 60 --out <file.json>
//   node _scripts/segments/hits-to-segments.mjs --hits <hits.jsonl> --fps 60 --out <file.json> --emit-segments
//
// 做什么：
//   把 hits.jsonl 每条事件的 frames[0]（**源帧号**）按 srcFps 换成秒，再换成目标 fps 的帧号：
//       sec = frames[0] / srcFps        （整数除法，可复验）
//       frame60 = round(sec * outFps)
//   输出 { srcFps, outFps, events:[{ t, frame60, value, elem, sourceFrame }], attribution:"unknown", ... }
//
// 明确不做（同一把闸）：
//   hits.jsonl 里 skillHint / chrHint 若全为 null，脚本**拒绝生成 segments**（--emit-segments 时 exit 1）；
//   缺归属时任何段划分都是猜常数，规格 §2.1 C8 明确禁止「猜常数冒充实测」。
//
// srcFps 来源（不猜）：--src-fps 显式给 > 同目录 meta.json 的 fps > 直接报错要求显式给。
//   并做一次交叉核对：frames[0] / t 应当 ≈ srcFps；偏差超阈值时打警告（hits.jsonl 的 t 只保留 1 位小数）。

import fs from 'node:fs';
import path from 'node:path';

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
  console.error(`[hits-to-segments] 错误：${msg}`);
  process.exit(code);
}

function round6(x) { return Math.round(x * 1e6) / 1e6; }

function readJsonl(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const rows = [];
  const bad = [];
  raw.split(/\r?\n/).forEach((line, i) => {
    const s = line.trim();
    if (!s) return;
    try { rows.push({ __line: i + 1, ...JSON.parse(s) }); }
    catch (e) { bad.push({ line: i + 1, err: e.message }); }
  });
  return { rows, bad };
}

function resolveSrcFps(argv, hitsPath) {
  if (argv['src-fps'] !== undefined && argv['src-fps'] !== true) {
    const v = Number(argv['src-fps']);
    if (!Number.isFinite(v) || v <= 0) die(`--src-fps 非法：${argv['src-fps']}`);
    return { srcFps: v, from: 'arg(--src-fps)' };
  }
  const metaPath = path.join(path.dirname(path.resolve(hitsPath)), 'meta.json');
  if (fs.existsSync(metaPath)) {
    let j;
    try { j = JSON.parse(fs.readFileSync(metaPath, 'utf8')); }
    catch (e) { die(`同目录 meta.json 解析失败（${metaPath}）：${e.message}`); }
    const v = Number(j.fps);
    if (Number.isFinite(v) && v > 0) return { srcFps: v, from: `meta.json(${metaPath})` };
    die(`meta.json 无有效 fps 字段（${metaPath}），请用 --src-fps 显式指定（不猜）`);
  }
  die(`找不到 ${metaPath} 且未给 --src-fps：无法确定源帧率（不猜）`);
}

function main() {
  const argv = parseArgs(process.argv.slice(2));
  if (argv.h || argv.help) {
    console.log('用法：node _scripts/segments/hits-to-segments.mjs --hits <hits.jsonl> --fps 60 --out <file.json> [--emit-segments] [--src-fps 30]');
    return;
  }
  const hitsPath = argv.hits;
  const outPath = argv.out;
  if (!hitsPath || hitsPath === true) die('缺少 --hits <hits.jsonl>');
  if (!outPath || outPath === true) die('缺少 --out <file.json>');
  if (!fs.existsSync(hitsPath)) die(`hits.jsonl 不存在：${hitsPath}`);

  const outFps = Number(argv.fps === undefined ? 60 : argv.fps);
  if (!Number.isFinite(outFps) || outFps <= 0) die(`--fps 非法：${argv.fps}`);

  const { srcFps, from: srcFpsFrom } = resolveSrcFps(argv, hitsPath);
  const { rows, bad } = readJsonl(hitsPath);
  if (bad.length) die(`hits.jsonl 有 ${bad.length} 行不是合法 JSON（首行 ${bad[0].line}：${bad[0].err}）`);
  if (!rows.length) die('hits.jsonl 没有事件（空文件）');

  // ---- 逐条换算：只用可复验的算术 ----
  const events = [];
  const skipped = [];
  let devMax = 0, devN = 0;
  for (const r of rows) {
    const fr = Array.isArray(r.frames) && r.frames.length ? r.frames : null;
    if (!fr || !Number.isFinite(Number(fr[0])) || Number(fr[0]) < 0) { skipped.push({ line: r.__line, why: 'frames[] 缺失或非非负整数' }); continue; }
    if (!Number.isFinite(Number(r.value))) { skipped.push({ line: r.__line, why: 'value 非数值' }); continue; }
    const f0 = Math.trunc(Number(fr[0]));
    const sec = f0 / srcFps;                       // 源帧号 → 秒（精确有理数，无舍入）
    const frame60 = Math.round(sec * outFps);      // 秒 → 目标 fps 帧号（唯一一次舍入）
    // 交叉核对：hits.jsonl 自带 t（保留 1 位小数）应 ≈ f0/srcFps
    if (Number.isFinite(Number(r.t)) && Number(r.t) > 0) {
      devMax = Math.max(devMax, Math.abs(Number(r.t) - sec));
      devN++;
    }
    events.push({
      t: Number.isFinite(Number(r.t)) ? Number(r.t) : round6(sec),
      frame60,
      value: Number(r.value),
      elem: r.elemGuess === undefined ? null : r.elemGuess,
      sourceFrame: f0,
      skillHint: r.skillHint === undefined ? null : r.skillHint,
      chrHint: r.chrHint === undefined ? null : r.chrHint,
    });
  }
  if (!events.length) die('没有任何可换算的事件（全部被跳过）');

  // ---- 归属闸：没有技能归属就不许生成 segments ----
  const bySkill = events.filter(e => e.skillHint !== null && e.skillHint !== undefined && String(e.skillHint).trim() !== '');
  const byChr = events.filter(e => e.chrHint !== null && e.chrHint !== undefined && String(e.chrHint).trim() !== '');
  if (argv['emit-segments']) {
    if (bySkill.length !== events.length) {
      const msg = [
        '缺少技能归属，拒绝生成（不得猜常数）。',
        `hits.jsonl 共 ${events.length} 条事件，其中 skillHint 非空 ${bySkill.length} 条、chrHint 非空 ${byChr.length} 条；`,
        '规格 114 §2.1 要求 steps[].hit 引用 hits[] 真源、帧位必须是实测值（C8 禁止猜常数），',
        '缺归属时无法把伤害帧归属到「哪个角色的哪个技能的哪一段」，任何划分都是编的。',
        '取证路线：先人工标注 skillHint/chrHint（或按轴对齐已知循环）后重跑；本次未写出任何 segments 文件。',
      ].join('');
      console.error(`[hits-to-segments] 拒绝：${msg}`);
      process.exit(1);
    }
  }

  // ---- 段草稿：只在归属齐备时生成。`damageFrame` 是**实测帧**（唯一真源）；其余帧位必须人工补。----
  //   分组口径：同一 `chrHint.skillHint` 内，相邻事件的 60fps 帧差 ≤ `--gap` 秒（默认 1.0）视为同一次施放。
  //   为什么只给 damageFrame：`startFrame`（抬手）/`endFrame`（动作尾）/取消窗是**判读**，机器给就是猜；
  //   草稿里显式留 null 并附「禁止照抄 damageFrame」的 note，schema 的 C8/C4 会拦住照抄的值。
  let drafts = null;
  if (argv['emit-segments'] && bySkill.length === events.length) {
    const gap = Number(argv.gap) || 1.0;
    const byKey = new Map();
    for (const e of events) {
      const key = `${String(e.chrHint)}.${String(e.skillHint)}`;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(e);
    }
    drafts = {};
    for (const [key, list] of byKey) {
      list.sort((a, b) => a.frame60 - b.frame60);
      let group = [];
      const flush = () => {
        if (!group.length) return;
        const f0 = group[0].frame60;
        const steps = group.map((e, i) => ({
          hit: i, damageFrame: e.frame60 - f0, frame60: e.frame60, value: e.value,
          startFrame: null, endFrame: null, cancelFromFrame: null, cancelToFrame: null,
        }));
        (drafts[key] = drafts[key] || []).push({ t0: round6(f0 / outFps), frame60_0: f0, steps });
        group = [];
      };
      for (const e of list) {
        if (group.length && e.frame60 - group[group.length - 1].frame60 > gap * outFps) flush();
        group.push(e);
      }
      flush();
    }
  }

  // ---- 输出 ----
  const frame60s = events.map(e => e.frame60);
  const payload = {
    srcFps,
    srcFpsFrom,
    outFps,
    hits: path.resolve(hitsPath),
    attribution: (bySkill.length === events.length) ? 'labelled' : 'unknown', // 归属：全标注=labelled；否则 unknown（不给假归属）
    emitSegments: argv['emit-segments'] === true,
    stats: {
      eventsIn: rows.length,
      eventsOut: events.length,
      skipped: skipped.length,
      skillHinted: bySkill.length,
      chrHinted: byChr.length,
      distinctValues: new Set(events.map(e => e.value)).size,
      elemNull: events.filter(e => e.elem === null).length,
      minFrame60: Math.min(...frame60s),
      maxFrame60: Math.max(...frame60s),
      tCrossCheck: { compared: devN, maxAbsDevSec: round6(devMax) },
    },
    events,
    // ★ 段草稿（只有 `--emit-segments` 且归属齐备时才非 null）：`damageFrame` 实测、其余帧位留 null
    drafts,
    draftNote: drafts
      ? '每条 step 的 damageFrame 来自实测帧（唯一真源）；startFrame/endFrame/cancelFromFrame/cancelToFrame 必须人工逐帧补，禁止照抄 damageFrame（schema S5 的 C4/C8 会拦）'
      : null,
  };
  if (skipped.length) payload.skipped = skipped;

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 1) + '\n', 'utf8');

  if (devMax > 0.05) {
    console.error(`[hits-to-segments] 注意：frames[0]/${srcFps} 与 hits.jsonl 的 t 最大偏差 ${round6(devMax)}s（t 只保留 1 位小数；本脚本一律用 frames[0] 作真源）`);
  }
  console.log(`[hits-to-segments] events=${events.length} srcFps=${srcFps}(${srcFpsFrom}) outFps=${outFps} frame60=[${Math.min(...frame60s)}..${Math.max(...frame60s)}] attribution=unknown out=${path.resolve(outPath)}`);
}

main();