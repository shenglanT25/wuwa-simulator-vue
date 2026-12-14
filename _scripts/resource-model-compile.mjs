#!/usr/bin/env node
/**
 * resource-model-compile.mjs — 统一资源模型「可迁移包」编译器（B1e）
 *
 * 性质：**只读生产件 + 只写 `.jxai/tmp`**（拒绝写 `data/` 与仓库根）。不切引擎运行时、不改 `data/`、
 * 不碰基准卡与指纹。产物是「B2 运行时 loader 可以直接吃的包」，不是生产数据。
 *
 * 三件事（顺序即门槛）：
 *   1) **validate**：55 个角色包 + 4 个通用包逐个过 `validateModel`（生产校验器，不是复刻比较器）；
 *   2) **deterministic compile**：canonical JSON（对象键递归排序、数组保持生产序）⇒
 *      同一份旧声明两次编译**逐字节相同**（`sha256` 由本脚本算，报告与 index 都贴它）；
 *   3) **package**：`characters/<角色>.json`、`generic/<块>.json`、`index.json`、`manifest.json`。
 *
 * 收口判据（exit 0 的必要条件，缺一即 FAIL）：
 *   errors=0 ｜ violations=0 ｜ blocksB1c=0 ｜ windows.partial=0 ｜ reconcile.mismatches=0 ｜
 *   引擎 `open.fromEngine` 证据全部通过（读源码校验） ｜ 每个角色包都 `validateModel` 通过。
 *
 * 用法：
 *   node _scripts/resource-model-compile.mjs [--ws <仓库根>] [--out <目录>] [--json] [--no-write]
 *   node _scripts/resource-model-compile.mjs --selftest [--json]
 *   退出码：0 = 门槛全过（且已落盘或 `--no-write`）；1 = 有门槛不过；2 = 用法/读数据失败。
 *
 * 导入：
 *   import { canonicalize, canonicalJson, compileModel, runCompile, runSelftest } from './resource-model-compile.mjs';
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { validateModel, isCloseGateOnly } from './resource-model-schema.mjs';
import {
  ADAPTER_CODES, ENGINE_FILE, ENGINE_OPEN_BRIDGES, FROZEN,
  deriveEventEnum, deriveZoneEnum, loadLegacy, convertAll, reconcile, guardOut, verifyEngineOpen,
} from './resource-model-adapter.mjs';

export const FORMAT = 'ww-resource-model-package/1';
export const MANIFEST_FORMAT = 'ww-resource-model-manifest/1';
export const OUT_DEFAULT = path.join('.jxai', 'tmp', 'resource-model-compiled');
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex');

/** 递归排序对象键（数组保持原序 —— 生产序就是语义序，不许重排）。 */
export function canonicalize(v) {
  if (Array.isArray(v)) return v.map(canonicalize);
  if (isObj(v)) {
    const out = {};
    for (const k of Object.keys(v).sort()) out[k] = canonicalize(v[k]);
    return out;
  }
  return v;
}

/** 确定性文本：同一份模型两次序列化必须逐字节相同（无时间戳、无 Map/Set、键序固定）。 */
export const canonicalJson = (v) => `${JSON.stringify(canonicalize(v), null, 2)}\n`;

/** 包内的窗口读数（每包自描述：哪些窗、起点从哪来、-99 归一了几条）。 */
function windowFacts(bundle, entry) {
  const res = bundle.resources || [];
  const wins = res.filter((r) => r.kind === 'window');
  const pick = (fn) => wins.filter(fn).map((r) => r.key).sort();
  const neverOpen = pick((r) => isObj(r.init) && r.init.mode === 'const' && r.init.value === -99);
  // 「legacy init:0 归一 -99」只有转换期的 initNote 知道（-99 本身绝大多数是旧数据原本就写的哨兵）
  const fromZero = ((entry && entry.windows) || [])
    .filter((w) => w.candidate && w.ok && /哨兵归一/.test(w.initNote || ''))
    .map((w) => w.rid).sort();
  return {
    count: wins.length,
    fromEngine: pick((r) => isObj(r.open) && isObj(r.open.fromEngine)),
    fromInit: pick((r) => isObj(r.open) && r.open.fromInit === true),
    initNeverOpen: neverOpen,
    normalizedFromZero: fromZero,
    exprDur: pick((r) => (r.opens || []).some((o) => typeof o.dur === 'string')),
    closeExpire: pick((r) => isObj(r.close) && r.close.when === 'expire'),
    closeCond: pick((r) => isObj(r.close) && r.close.when === 'cond'),
  };
}

/** 引擎内联开窗的证据清单（每包只列与自己相关的）。 */
function engineOpensOf(bundle) {
  return (bundle.resources || [])
    .filter((r) => isObj(r.open) && isObj(r.open.fromEngine))
    .map((r) => ({
      id: r.id, hook: r.open.fromEngine.hook, source: r.open.fromEngine.source,
      writes: [...r.open.fromEngine.writes], notModeled: [...r.open.fromEngine.notModeled],
    }));
}

/** 每包未解决项（自描述：这包还差什么，别去翻外部报告）。 */
function unresolvedOf(c) {
  return (c.unmapped || []).map((u) => ({ class: u.class, at: u.at, reason: u.reason || (u.reasons || []).join('；') }));
}

/** 一个角色的「迁移包」（N/A 角色也出包：`na:true` + 空资源，B2 要能按名单对齐）。 */
function packageOfCharacter(c, modelOpts, legacy) {
  const na = c.na === true;
  const report = na
    ? { ok: true, errors: [], warnings: [], counts: { resources: 0 }, codes: [], warnCodes: [] }
    : validateModel(c.bundle, modelOpts);
  const rules = ((legacy.states || {})[c.chr] || {}).rules;
  const pkg = {
    format: FORMAT,
    chr: c.chr,
    scope: 'character',
    schemaVersion: 2,
    na,
    bundle: c.bundle,
    migration: {
      note: na
        ? 'N/A：DATA_STATES 没有 res/stack（总账 §1.4：不凭空造资源）；本包只有空资源面，规则全在乘区面'
        : '旧声明 → 统一模型（只读迁移）；窗口起点、-99 归一、引擎内联桥接都在 windows/engineOpens 里逐条点名',
      legacy: {
        res: (c.counts && c.counts.resKeys) || 0,
        stack: (c.counts && c.counts.stackKeys) || 0,
        rules: Array.isArray(rules) ? rules.length : 0,
      },
      windows: na
        ? { count: 0, fromEngine: [], fromInit: [], initNeverOpen: [], normalizedFromZero: [], exprDur: [], closeExpire: [], closeCond: [] }
        : windowFacts(c.bundle, c),
      engineOpens: na ? [] : engineOpensOf(c.bundle),
      unresolved: unresolvedOf(c),
      validated: { ok: report.ok, errors: report.errors, warnings: report.warnings.length, warnCodes: report.warnCodes || [], counts: report.counts },
    },
  };
  return { pkg, report, na };
}

/** 一个通用块（套装）的迁移包；只有乘区规则、没有资源的块不出包（在 manifest 里点名）。 */
function packageOfGeneric(g, modelOpts) {
  if (!g.bundle) return null;
  const report = validateModel(g.bundle, modelOpts);
  const pkg = {
    format: FORMAT,
    chr: g.id,
    scope: 'generic',
    schemaVersion: 2,
    na: false,
    bundle: g.bundle,
    migration: {
      note: '旧 DATA_STATES_GENERIC 块 → scope:"generic" 包（whenSet/instantiate 决定实例化成谁的 st）',
      legacy: g.counts ? { res: g.counts.resKeys, stack: g.counts.stackKeys, rules: g.counts.rules } : null,
      windows: windowFacts(g.bundle, null),
      engineOpens: engineOpensOf(g.bundle),
      unresolved: unresolvedOf(g),
      validated: { ok: report.ok, errors: report.errors, warnings: report.warnings.length, warnCodes: report.warnCodes || [], counts: report.counts },
    },
  };
  return { pkg, report, na: false };
}

/**
 * 编译（纯内存；`--no-write` 走这条）。
 * @returns {{ok:boolean, packages:Array, genericOutOfFace:string[], readings:object, gates:Array, errors:Array, texts:Map}}
 */
export function compileModel({ ws = process.cwd(), allowGenParamNa = false } = {}) {
  const legacy = loadLegacy(ws);
  const eventEnum = deriveEventEnum(legacy);
  const zoneEnum = deriveZoneEnum(legacy);
  const modelOpts = {
    eventEnum: eventEnum.events,
    zoneEnum: zoneEnum.zones,
    // ★ B5a：approx 键的声明口（schema 的 amount.inputs 逐键核对：axisVal → axisInputs；approx → DATA_APPROX.items）。
    approxKeys: (Array.isArray((legacy.approx || {}).items) ? legacy.approx.items : [])
      .map((item) => item && item.id).filter((id) => typeof id === 'string'),
    ...(allowGenParamNa ? { allowGenParamNa } : {}),
  };
  const conv = convertAll(legacy, { ...modelOpts, note: 'B1e 可迁移包（compiled）' });
  const rec = reconcile(conv);
  const errors = [];

  const packages = [];
  for (const c of conv.characters) {
    if (!c.bundle) {
      errors.push({ chr: c.chr, code: 'COMPILE.NO_BUNDLE', message: '转换没有产包（见 ADAPTER 错误）' });
      continue;
    }
    const built = packageOfCharacter(c, modelOpts, legacy);
    if (!built.report.ok) {
      errors.push({ chr: c.chr, code: ADAPTER_CODES.MODEL_INVALID, message: JSON.stringify(built.report.errors.slice(0, 3)) });
    }
    packages.push(built.pkg);
  }
  const genericOutOfFace = [];
  for (const g of conv.generics) {
    const built = packageOfGeneric(g, modelOpts);
    if (!built) { genericOutOfFace.push(g.id); continue; }
    if (!built.report.ok) {
      errors.push({ chr: g.id, code: ADAPTER_CODES.MODEL_INVALID, message: JSON.stringify(built.report.errors.slice(0, 3)) });
    }
    packages.push(built.pkg);
  }

  // 引擎内联开窗：证据逐条重校（不与转换期共用结论 —— 编译是独立门槛）
  const engineEvidence = ENGINE_OPEN_BRIDGES.map((b) => ({ bridge: b, check: verifyEngineOpen(legacy.engine, b) }));
  for (const e of engineEvidence) {
    if (!e.check.ok) {
      errors.push({ chr: e.bridge.chr, code: ADAPTER_CODES.ENGINE_OPEN_DRIFT, message: e.check.errors.map((x) => x.message).join('；') });
    }
  }

  const windowsPartial = conv.unmappedGroups.filter((g) => g.code === 'window.partial').reduce((n, g) => n + g.n, 0);
  const charPkgs = packages.filter((p) => p.scope === 'character');
  const genPkgs = packages.filter((p) => p.scope === 'generic');
  const allWindows = packages.flatMap((p) => (p.bundle.resources || []).filter((r) => r.kind === 'window'));
  const readings = {
    characters: conv.summary.characters,
    naCharacters: conv.summary.naCharacters,
    genericBundles: genPkgs.length,
    genericOutOfFace,
    packages: packages.length,
    resources: conv.summary.resourcesTotal,
    stateWrites: conv.summary.stateWritesTotal,
    sources: conv.summary.sourcesTotal,
    consumers: conv.summary.consumersTotal,
    passives: conv.summary.passivesTotal,
    anomalies: conv.summary.anomalies + conv.summary.genericAnomalies,
    windows: allWindows.length,
    windowsFromEngine: allWindows.filter((r) => isObj(r.open) && isObj(r.open.fromEngine)).length,
    windowsFromInit: allWindows.filter((r) => isObj(r.open) && r.open.fromInit === true).length,
    windowsNormalizedFromZero: packages.reduce((n, p) => n + p.migration.windows.normalizedFromZero.length, 0),
    windowsInitNeverOpen: allWindows.filter((r) => isObj(r.init) && r.init.mode === 'const' && r.init.value === -99).length,
    windowsPartial,
    closeGateOnly: allWindows.filter((r) => isObj(r.close) && r.close.when === 'cond' && isCloseGateOnly(r.close.cond, r.key)).length,
    blocksB1c: conv.summary.blocksB1c,
    adapterErrors: conv.errors.length,
    violations: conv.violations.length,
    reconcile: { ok: rec.ok, mismatches: rec.mismatches, checks: rec.checks.length },
  };

  const gates = [
    { name: 'ADAPTER errors = 0', value: conv.errors.length, expect: 0, ok: conv.errors.length === 0 },
    { name: 'ADAPTER violations = 0', value: conv.violations.length, expect: 0, ok: conv.violations.length === 0 },
    { name: 'blocksB1c = 0', value: conv.summary.blocksB1c, expect: 0, ok: conv.summary.blocksB1c === 0 },
    { name: 'windows.partial = 0', value: windowsPartial, expect: 0, ok: windowsPartial === 0 },
    { name: 'reconcile mismatches = 0', value: rec.mismatches, expect: 0, ok: rec.ok && rec.mismatches === 0 },
    { name: '角色包 validateModel 全过', value: charPkgs.filter((p) => !p.migration.validated.ok).length, expect: 0, ok: charPkgs.every((p) => p.migration.validated.ok) },
    { name: '通用包 validateModel 全过', value: genPkgs.filter((p) => !p.migration.validated.ok).length, expect: 0, ok: genPkgs.every((p) => p.migration.validated.ok) },
    { name: '引擎桥接证据全过', value: engineEvidence.filter((e) => !e.check.ok).length, expect: 0, ok: engineEvidence.every((e) => e.check.ok) },
    { name: '编译错误 = 0', value: errors.length, expect: 0, ok: errors.length === 0 },
  ];
  const texts = new Map(packages.map((p) => [fileNameOf(p), canonicalJson(p)]));
  return { ok: gates.every((g) => g.ok), packages, genericOutOfFace, readings, gates, errors, texts, conv, rec, engineEvidence };
}

function fileNameOf(pkg) {
  return pkg.scope === 'generic' ? path.join('generic', `${pkg.chr}.json`) : path.join('characters', `${pkg.chr}.json`);
}

/** 落盘：包 + index + manifest（全部 canonical；index/manifest 里贴 sha256 便于逐包比对）。 */
export function writeCompiled(result, { ws = process.cwd(), out = OUT_DEFAULT } = {}) {
  const abs = guardOut(ws, out);
  const files = [];
  for (const pkg of result.packages) {
    const rel = fileNameOf(pkg);
    const text = result.texts.get(rel);
    files.push({ file: rel, scope: pkg.scope, chr: pkg.chr, na: pkg.na, sha256: sha256(text), bytes: Buffer.byteLength(text, 'utf8') });
    fs.mkdirSync(path.dirname(path.join(abs, rel)), { recursive: true });
    fs.writeFileSync(path.join(abs, rel), text, 'utf8');
  }
  const index = {
    format: MANIFEST_FORMAT,
    schemaVersion: 2,
    out: abs,
    counts: {
      packages: result.packages.length,
      characters: result.packages.filter((p) => p.scope === 'character').length,
      generic: result.packages.filter((p) => p.scope === 'generic').length,
      na: result.packages.filter((p) => p.na).length,
    },
    packages: files.slice().sort((a, b) => (a.file < b.file ? -1 : 1)),
    genericOutOfFace: [...result.genericOutOfFace].sort(),
    readings: result.readings,
    gates: result.gates,
  };
  const indexText = canonicalJson(index);
  fs.writeFileSync(path.join(abs, 'index.json'), indexText, 'utf8');
  const manifest = {
    format: MANIFEST_FORMAT,
    schemaVersion: 2,
    engineFile: ENGINE_FILE,
    frozen: FROZEN.map((f) => f.id),
    gates: result.gates,
    readings: result.readings,
    engineEvidence: result.engineEvidence.map((e) => ({
      chr: e.bridge.chr, rid: e.bridge.rid, ok: e.check.ok,
      evidence: e.check.evidence,
      errors: e.check.errors.map((x) => x.message),
    })),
    packages: index.packages,
    notes: [
      '只读编译：不写 data/、不改引擎、不切运行时（B1e 边界）',
      '确定性：canonical JSON（对象键排序，数组保持生产序），同一份旧声明两次编译逐字节相同',
      '窗口起点三档：opens[]（数据开窗）/ open.fromInit（起点由 init 表达式决定）/ open.fromEngine（引擎内联钩子，读源码校验）',
      'B2 提醒：close.cond 只是门，事件驱动的提前结束在 stateWrites[role="close"].on/when',
    ],
  };
  const manifestText = canonicalJson(manifest);
  fs.writeFileSync(path.join(abs, 'manifest.json'), manifestText, 'utf8');
  return { abs, index, files, indexSha256: sha256(indexText), manifestSha256: sha256(manifestText) };
}

/** CLI 主流程：编译 → （可选）落盘 → 打读数。 */
export function runCompile({ ws = process.cwd(), out = OUT_DEFAULT, allowGenParamNa = false, write = true } = {}) {
  const result = compileModel({ ws, allowGenParamNa });
  const written = write ? writeCompiled(result, { ws, out }) : null;
  return { ...result, written };
}

const fmtReadings = (r) => '角色包 ' + r.packages + `（角色 ${r.characters}，N/A ${r.naCharacters}；通用 ${r.genericBundles}，面外 ${r.genericOutOfFace.length}）`
  + ` resources=${r.resources} windows=${r.windows}（fromEngine ${r.windowsFromEngine} / fromInit ${r.windowsFromInit} / init:0→-99 ${r.windowsNormalizedFromZero} / partial ${r.windowsPartial}）`
  + ` blocksB1c=${r.blocksB1c} errors=${r.adapterErrors} violations=${r.violations} reconcile=${r.reconcile.ok ? 'ok' : 'FAIL'}(${r.reconcile.mismatches})`;

// ────────────────────────────────────────────────────────────── 自检

const CASES = [
  {
    name: 'canonicalize：递归排序键、数组保序、两次序列化逐字节相同（确定性口径本身）',
    run: () => {
      const a = { b: 1, a: { d: [3, { z: 1, y: 2 }], c: 2 } };
      const t1 = canonicalJson(a);
      const t2 = canonicalJson(structuredClone(a));
      const keys = Object.keys(JSON.parse(t1));
      return { ok: t1 === t2 && keys.join(',') === 'a,b' && t1.includes('"y": 2') && JSON.parse(t1).a.d[1].z === 1, detail: t1.slice(0, 80) };
    },
  },
  {
    name: 'compile：55 角色包（另有 1 个 N/A 包）+ 4 通用包全部过生产校验器；N/A 角色也出包（na:true、空资源）',
    run: ({ ws }) => {
      const r = compileModel({ ws });
      const chars = r.packages.filter((p) => p.scope === 'character');
      const gens = r.packages.filter((p) => p.scope === 'generic');
      const na = chars.filter((p) => p.na);
      // ★ 计数量纲（2026-12-12）：`readings.characters` 数的是 DATA_CHAR_DB 的角色条目（**含 N/A**），
      //   所以 chars.length = 角色 56 = 有模型面的 55 + N/A 1（维里奈无资源面，仍出空包）。
      //   55 是「角色包（有模型面）」的量纲，不是 characters 的量纲 —— 两者用同一条关系式绑住。
      const ok = r.readings.characters === chars.length
        && chars.length - na.length === 55
        && gens.length === 4 && na.length === 1 && na.length === r.readings.naCharacters
        && na.every((p) => p.bundle.resources.length === 0)
        && r.packages.every((p) => p.migration.validated.ok);
      return { ok, detail: JSON.stringify({ chars: chars.length, gens: gens.length, na: na.map((p) => p.chr) }) };
    },
  },
  {
    name: 'compile 门槛：errors/violations/blocksB1c/partial/reconcile 全 0（一条不过就 FAIL）',
    run: ({ ws }) => {
      const r = compileModel({ ws });
      const bad = r.gates.filter((g) => !g.ok);
      return { ok: r.ok && bad.length === 0 && r.readings.windowsPartial === 0 && r.readings.blocksB1c === 0, detail: JSON.stringify(bad) };
    },
  },
  {
    name: '确定性：同一份旧声明编译两次，每个包的 canonical 文本与 sha256 完全相同',
    run: ({ ws }) => {
      const a = compileModel({ ws });
      const b = compileModel({ ws });
      const diff = [...a.texts.entries()].filter(([f, t]) => b.texts.get(f) !== t).map(([f]) => f);
      return { ok: diff.length === 0 && a.texts.size === b.texts.size && a.texts.size === a.packages.length, detail: JSON.stringify(diff.slice(0, 5)) };
    },
  },
  {
    name: 'B1e：17 条 legacy init:0 窗口在模型包里继续是 -99（含 秋水.mist / 莫特斐.mtWin / 露帕.soulUntil，不是 0）',
    run: ({ ws }) => {
      const r = compileModel({ ws });
      const winOf = (chr, key) => {
        const p = r.packages.find((x) => x.chr === chr && x.scope === 'character');
        return p ? p.bundle.resources.find((x) => x.key === key) : null;
      };
      const mist = winOf('秋水', 'mist');
      const mt = winOf('莫特斐', 'mtWin');
      const lp = winOf('露帕', 'soulUntil');
      const norm = r.packages.flatMap((p) => p.migration.windows.normalizedFromZero.map((k) => `${p.chr}.${k}`));
      // 17 = init 0 归一 -99 的窗口条数（16 → 17 的那一条是 dmg-res-g5 `e75e82fc` 的 露帕【狼魂】`soulUntil`，
      //   与 adapter 测试的同一条计数同源；本处按量纲补齐，判据仍是「全部归一 -99」）。
      const ok = r.readings.windowsNormalizedFromZero === 17 && norm.length === 17
        && mist && mist.init.mode === 'const' && mist.init.value === -99
        && mt && mt.init.mode === 'const' && mt.init.value === -99
        && lp && lp.init.mode === 'const' && lp.init.value === -99
        && norm.includes('秋水.mist') && norm.includes('莫特斐.mtWin') && norm.includes('露帕.soulUntil');
      return { ok, detail: JSON.stringify({ n: norm.length, norm, mist: mist && mist.init, mt: mt && mt.init, lp: lp && lp.init }) };
    },
  },
  {
    name: 'B1e：心.chilingArm 包内带 open.fromEngine（hook/_consumeArm + 来源行 + 不建模点名），且没有桶宽/排程字段',
    run: ({ ws }) => {
      const r = compileModel({ ws });
      const p = r.packages.find((x) => x.chr === '心');
      const win = p && p.bundle.resources.find((x) => x.key === 'chilingArm');
      const fe = win && win.open && win.open.fromEngine;
      const ok = !!fe && fe.hook === '_consumeArm' && fe.source.file === ENGINE_FILE && fe.source.line > 0
        && fe.writes.join(',') === 'chilingArm' && fe.notModeled.length === 3
        && !('bucket' in fe) && !('interval' in fe) && !('schedule' in fe)
        && p.migration.engineOpens.length === 1 && p.migration.engineOpens[0].id === '心.chilingArm';
      return { ok, detail: JSON.stringify({ fe, eo: p && p.migration.engineOpens }) };
    },
  },
  {
    name: 'compile 拒绝写 data/ 与仓库根（只读护栏，与 dry-run 同一份 guardOut）',
    run: ({ ws }) => {
      const r = compileModel({ ws });
      const threw = (fn) => { try { fn(); return false; } catch (e) { return e.code === ADAPTER_CODES.DATA_LOAD; } };
      return {
        ok: threw(() => writeCompiled(r, { ws, out: path.join(ws, 'data', 'x') })) && threw(() => writeCompiled(r, { ws, out: ws })),
        detail: 'data/ 与仓库根都必须拒写',
      };
    },
  },
  {
    name: '落盘往返：临时目录写出的每个包都能解析、sha256 与 index 逐包相等、包体过生产校验器；重跑一次逐字节相同',
    run: ({ ws }) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-res-model-compiled-'));
      try {
        const a = runCompile({ ws, out: dir });
        const legacy = loadLegacy(ws);
        const modelOpts = {
          eventEnum: deriveEventEnum(legacy).events,
          zoneEnum: deriveZoneEnum(legacy).zones,
          // ★ B5a：approx 键的声明口（与 compileModel 的 modelOpts 同源，selftest 也按生产口径校验包体）。
          approxKeys: (Array.isArray((legacy.approx || {}).items) ? legacy.approx.items : [])
            .map((item) => item && item.id).filter((id) => typeof id === 'string'),
        };
        const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
        const per = idx.packages.map((p) => {
          const text = fs.readFileSync(path.join(dir, p.file), 'utf8');
          const pkg = JSON.parse(text);
          if (pkg.format !== FORMAT || pkg.chr !== p.chr || sha256(text) !== p.sha256) return false;
          // 包体本身必须能被生产校验器吃下（N/A 包除外：它没有资源面）
          return pkg.na ? pkg.bundle.resources.length === 0 : validateModel(pkg.bundle, modelOpts).ok;
        });
        const b = runCompile({ ws, out: dir });
        const same = a.written.indexSha256 === b.written.indexSha256 && a.written.manifestSha256 === b.written.manifestSha256;
        const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
        return {
          ok: per.every(Boolean) && same && idx.counts.packages === a.packages.length && manifest.readings.packages === a.packages.length,
          detail: JSON.stringify({ n: per.length, same }),
        };
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    name: '只读性：编译前后 data/*.js 的 sha256 不变（不写生产数据）',
    run: ({ ws }) => {
      const watch = ['机制-状态.js', '枚举-乘区.js', '角色-技能.js'].map((f) => path.join(ws, 'data', f));
      const before = watch.map((f) => sha256(fs.readFileSync(f)));
      const r = compileModel({ ws });
      const after = watch.map((f) => sha256(fs.readFileSync(f)));
      return { ok: r.ok && before.every((h, i) => h === after[i]), detail: JSON.stringify({ ok: r.ok }) };
    },
  },
];

export function runSelftest({ ws = process.cwd() } = {}) {
  const rows = CASES.map((c) => {
    try {
      const r = c.run({ ws });
      return { name: c.name, ok: !!r.ok, detail: r.detail || '' };
    } catch (e) {
      return { name: c.name, ok: false, detail: `${e.code || e.name}: ${e.message}` };
    }
  });
  const failed = rows.filter((r) => !r.ok);
  return { ok: failed.length === 0, total: rows.length, failed: failed.length, rows };
}

// ────────────────────────────────────────────────────────────── CLI

function printUsage() {
  process.stdout.write([
    '统一资源模型「可迁移包」编译器（B1e）',
    '',
    '用法：',
    '  node _scripts/resource-model-compile.mjs [--ws <仓库根>] [--out <目录>] [--json] [--no-write]',
    '  node _scripts/resource-model-compile.mjs --selftest [--json]',
    '',
    '  默认    编译 55 角色包 + 通用包 → 校验 → 落盘 .jxai/tmp/resource-model-compiled/',
    '  --no-write  只编译不落盘（打印读数）',
    '  --out   产物目录（默认 .jxai/tmp/resource-model-compiled；拒绝写 data/ 与仓库根）',
    '  --ws    仓库根（默认当前目录）',
    '',
    '退出码：0 = 门槛全过；1 = 有门槛不过；2 = 用法/读数据失败。',
    '',
  ].join('\n'));
}

function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 && !process.env.WW_RES_MODEL_COMPILE_DEFAULT) {
    // 无参数也按「编译」跑（与 dry-run 的显式参数不同：编译是默认动作）。
  }
  if (args.includes('--help') || args.includes('-h')) { printUsage(); return 0; }
  const json = args.includes('--json');
  const wsAt = args.indexOf('--ws');
  const outAt = args.indexOf('--out');
  const ws = wsAt >= 0 ? args[wsAt + 1] : process.cwd();
  const out = outAt >= 0 ? args[outAt + 1] : OUT_DEFAULT;
  if (wsAt >= 0 && !ws) { process.stderr.write('--ws 后面要给仓库根\n'); return 2; }
  if (outAt >= 0 && !out) { process.stderr.write('--out 后面要给目录\n'); return 2; }
  if (args.includes('--selftest')) {
    const report = runSelftest({ ws });
    if (json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    else {
      for (const row of report.rows) process.stdout.write(`  ${row.ok ? 'PASS' : 'FAIL'}  ${row.name}${row.ok ? '' : `\n        ${row.detail}`}\n`);
      process.stdout.write(`[resource-model-compile:selftest] ${report.ok ? 'PASS' : 'FAIL'} cases=${report.total} failed=${report.failed}\n`);
    }
    return report.ok ? 0 : 1;
  }
  let result;
  try {
    result = runCompile({ ws, out, write: !args.includes('--no-write') });
  } catch (e) {
    process.stderr.write(`[resource-model-compile] 失败：${e.code || e.name} ${e.at || ''} ${e.message}\n`);
    return 2;
  }
  if (json) process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  else {
    for (const g of result.gates.filter((x) => !x.ok)) process.stdout.write(`  GATE FAIL ${g.name}: ${g.value}（期望 ${g.expect}）\n`);
    for (const e of result.errors) process.stdout.write(`  ERR ${e.code} ${e.chr}: ${e.message}\n`);
    process.stdout.write(`[resource-model-compile] ${result.ok ? 'PASS' : 'FAIL'} ${fmtReadings(result.readings)}\n`);
    if (result.written) process.stdout.write(`[resource-model-compile] out=${result.written.abs} index.sha256=${result.written.indexSha256.slice(0, 16)} packages=${result.written.files.length}\n`);
    else process.stdout.write('[resource-model-compile] --no-write：未落盘\n');
  }
  return result.ok ? 0 : 1;
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (entry === import.meta.url) {
  process.exitCode = main(process.argv);
}
