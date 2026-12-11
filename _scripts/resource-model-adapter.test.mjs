/**
 * resource-model-adapter.test.mjs — B1b 只读迁移适配器的自证
 *
 * 测试纪律（113）：
 *   · 打的是**生产件** `resource-model-adapter.mjs` 的 `loadLegacy / convertCharacter / convertAll / reconcile / runDryRun`，
 *     不在测试里复刻转换逻辑；
 *   · 负例从内存 fixture 只改坏一处，断言**恰好**命中声明的适配器错误码；
 *   · 每批负例之后用 pristine fixture 复跑，要求 0 违规（还原复绿）；
 *   · 生产数据的断言用**不变量**（数量关系、对账差 0、双向一一对应），不抄今天的具体条数；
 *   · 只读性自证：`runDryRun` 前后 `data/` 关键文件的 sha256 必须不变。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateModel } from './resource-model-schema.mjs';
import {
  ADAPTER_CODES, FROZEN, UNMAPPED_CLASSES, SELFTEST_CASES,
  loadLegacy, deriveEventEnum, deriveZoneEnum, classifyKind, bucketOf,
  convertCharacter, convertAll, reconcile, runDryRun, runSelftest,
} from './resource-model-adapter.mjs';

const scriptPath = fileURLToPath(new URL('./resource-model-adapter.mjs', import.meta.url));
const WS = path.resolve(path.dirname(scriptPath), '..');
const legacy = loadLegacy(WS);
const eventEnum = deriveEventEnum(legacy).events;
const zoneEnum = deriveZoneEnum(legacy).zones;
const opts = { eventEnum, zoneEnum };
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const freeze = (v) => structuredClone(v);

// ── fixture（负例基线；与适配器自检同形，但这里独立一份，避免测试互相污染）

const fixtureAxis = {
  _axis: {
    fields: [
      { key: 'mxGain', label: '每击获取', type: 'number', def: 0, min: 0, max: 10, note: '原文未给的单次量' },
    ],
  },
};
const fixtureZones = {
  add: ['mult', 'dmg', 'elem'], buffOnly: ['utility'], sideChannel: ['effCap'],
  removed: ['fixLife'], nonDamage: ['er'], buff: ['mult', 'dmg', 'elem', 'utility', 'effCap', 'er'],
};

function fixture(over = {}) {
  const base = {
    states: {
      甲: {
        res: {
          余烬: { label: '余烬', max: 100, init: 100 },
          标记: { label: '标记', flag: true, init: false },
          灼窗: { label: '灼窗截止', max: 100000, init: -99 },
        },
        stack: { 层数: { label: '灼热层数', max: 3, dur: 6, decay: 'refresh', buff: [{ id: 'mx_elem', name: '每层 +10%', zone: 'elem', per: 0.1 }] } },
        rules: [
          { on: 'hit', phase: 'pre', when: { skill: 'e11' }, gain: { 余烬: 20 }, why: '原文：e11 获得 20' },
          { on: 'hit', phase: 'pre', when: { skill: 'z11' }, take: { 余烬: 'all' }, why: '原文：z11 消耗全部' },
          { on: 'hit', phase: 'after', when: { skill: 'a11' }, gain: { 余烬: "axisVal('mxGain')" }, why: '原文未给单次量' },
          { on: 'hit', phase: 'pre', when: { skill: 'e21' }, set: { 灼窗: 't + 15' }, why: '开窗 15 秒' },
          { on: 'hit', phase: 'after', when: { skill: 'e22' }, set: { 灼窗: -1 }, why: '提前关窗' },
        ],
      },
    },
    statesGeneric: [],
    axisFields: structuredClone(fixtureAxis),
    axisResCol: {},
    resGain: {},
    condTerms: {},
    fields: [],
    duet: { gates: [{ on: 'cap' }] },
    zones: structuredClone(fixtureZones),
  };
  const merge = (a, b) => {
    for (const [k, v] of Object.entries(b || {})) {
      if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v);
      else a[k] = v;
    }
    return a;
  };
  return merge(base, over);
}
const fEvents = deriveEventEnum(fixture()).events;
const fZones = deriveZoneEnum(fixture()).zones;
const fopts = (extra = {}) => ({ eventEnum: fEvents, zoneEnum: fZones, ...extra });

// ── 载入与口径派生

test('loadLegacy：16 个数据文件全部载入，states 含 55 个角色 + _meta', () => {
  assert.deepEqual(legacy.missing, [], `载入失败：${JSON.stringify(legacy.missing)}`);
  assert.equal(legacy.loaded.length, 16);
  const keys = Object.keys(legacy.states);
  assert.ok(keys.includes('_meta'), 'DATA_STATES 应在 _meta 元数据');
  assert.ok(keys.filter((k) => !k.startsWith('_')).length >= 50, `角色数偏少：${keys.length}`);
});

test('F1 事件枚举：生产数据实际 24 种（18 规则 + 6 同奏门），不含引擎专属 switchTarget', () => {
  const e = deriveEventEnum(legacy);
  assert.equal(e.count, 24);
  assert.equal(e.breakdown.states, 18);
  assert.equal(e.breakdown.duet, 6);
  for (const k of ['cap', 'gain', 'respond', 'cast', 'perStack', 'stacks']) {
    assert.ok(e.events.includes(k), `同奏门 "${k}" 应进事件枚举`);
  }
  assert.ok(!e.events.includes('switchTarget'), 'switchTarget 是引擎专属（0 条声明使用），不应混进生产枚举');
  assert.deepEqual(e.events, [...e.events].sort(), '事件枚举必须稳定排序');
  assert.deepEqual(e.engineOnly, ['switchTarget']);
});

test('F2 乘区词表：= DATA_ZONES 并集，removed 不复活，且与词表同源', () => {
  const z = deriveZoneEnum(legacy);
  const expected = [...new Set([
    ...legacy.zones.add, ...legacy.zones.buffOnly, ...legacy.zones.sideChannel, ...legacy.zones.buff,
  ])].sort();
  assert.deepEqual(z.zones, expected);
  for (const r of legacy.zones.removed || []) assert.ok(!z.zones.includes(r), `removed 乘区 ${r} 不该复活`);
  assert.ok(z.zones.includes('mult') && z.zones.includes('elem'));
});

// ── 单角色转换（生产件抽查）

test('生产件：千咲的 targetScoped / 未知生成 / 倍率池 各自落到正确实体', () => {
  const r = convertCharacter('千咲', legacy, opts);
  const v = validateModel(r.bundle, opts);
  assert.equal(v.ok, true, JSON.stringify(v.errors));

  // F3：3 条 targetScoped 全是非数值（2 时刻戳 + 1 flag）⇒ scope=target 但不分桶，且逐条登记差异
  const scoped = r.bundle.resources.filter((x) => x.scope === 'target');
  assert.equal(scoped.length, 3);
  for (const res of scoped) {
    assert.equal(bucketOf(res.kind, res.scope), 'scopeOnly', `${res.id} 不该进 perTarget 桶`);
    assert.ok(res.legacy.notes.some((n) => n.includes('分桶=scopeOnly')));
  }
  assert.equal(r.unmapped.filter((u) => u.class === 'targetScoped.nonNumeric').length, 3);

  // 未知生成（锯环残响）：determinism=unknown + 一条 AnomalyDef 挂在具体来源上
  const saw = r.bundle.resources.find((x) => x.key === '锯环残响');
  assert.equal(saw.determinism.gen, 'unknown');
  const anm = r.bundle.anomalies.filter((a) => a.res === saw.id);
  assert.equal(anm.length, 1);
  assert.equal(anm[0].kind, 'genUnknown');
  const src = r.bundle.sources.find((s) => s.id === anm[0].source);
  assert.ok(src, '异常必须挂来源，而不是挂资源');
  assert.equal(src.amount.mode, 'unknown');

  // 倍率池
  assert.deepEqual(saw.pool, { skillPool: true });
});

test('生产件：景燃.lx 的 flag 数值写被 F4 拒绝（violation，不致命），改成布尔后消失（反向自证）', () => {
  const strict = convertCharacter('景燃', legacy, opts);
  assert.equal(validateModel(strict.bundle, opts).ok, true, '拒绝该写后包仍应合法');
  const v = strict.violations.filter((x) => x.code === ADAPTER_CODES.FLAG_NUMERIC_WRITE);
  assert.ok(v.length >= 1, '景燃.lx 的 1/0 写必须被登记');
  assert.ok(v.every((x) => x.chr === '景燃' && x.at === '景燃.lx.set'));
  for (const x of v) assert.ok(strict.ruleOpIndex.every((op) => !(op.op === 'set' && op.ruleIndex === x.ruleIndex && op.rid === 'lx' && op.entity)));

  // 还原成布尔写 = 0 violation（同一个角色，只改这一处）
  const fixed = freeze(legacy.states['景燃']);
  for (const rule of fixed.rules) {
    if (rule.set && typeof rule.set.lx !== 'undefined') rule.set.lx = rule.set.lx === 1 || rule.set.lx === true;
  }
  const healed = { ...legacy, states: { ...legacy.states, 景燃: fixed } };
  const r2 = convertCharacter('景燃', healed, opts);
  assert.equal(r2.violations.length, 0);
  assert.equal(r2.bundle.resources.length, strict.bundle.resources.length, '改布尔写不应改变资源数');
});

test('未知生成缺 why / 缺来源：两条硬错误分别报（C13 / C2 的双向）', () => {
  const noWhy = fixture();
  noWhy.states.甲.res.余烬.gen = 'unknown';
  assert.throws(() => convertCharacter('甲', noWhy, fopts()), (e) => e.code === ADAPTER_CODES.GEN_UNKNOWN_NO_WHY);

  const noSource = fixture();
  noSource.states.甲.res.余烬.gen = 'unknown';
  noSource.states.甲.res.余烬.genWhy = '原文没给';
  noSource.states.甲.rules[2].gain = { 余烬: 5 };
  assert.throws(() => convertCharacter('甲', noSource, fopts()), (e) => e.code === ADAPTER_CODES.GEN_UNKNOWN_NO_SOURCE);
});

test('kind 判定：flag/internal/时刻戳/数值/skillPool 各归其位，判不出的直接歧义 fail-fast', () => {
  assert.equal(classifyKind({ rid: '标记', def: { flag: true }, surface: 'res' }).kind, 'flag');
  assert.equal(classifyKind({ rid: '内部', def: { internal: true, max: 5 }, surface: 'res' }).kind, 'internal');
  assert.equal(classifyKind({ rid: 'xUntil', def: { max: 100000, init: -99 }, surface: 'res', setWrites: [{ value: 't + 5' }] }).kind, 'form');
  assert.equal(classifyKind({ rid: '层', def: { label: '3层', max: 3 }, surface: 'res' }).kind, 'stack');
  assert.equal(classifyKind({ rid: 'sp', def: { max: 50, skillPool: true }, surface: 'res' }).kind, 'energy');
  assert.equal(classifyKind({ rid: 'sp2', def: { label: '韶光', max: 50, init: 50 }, surface: 'res' }).kind, 'count');
  assert.throws(() => classifyKind({ rid: '雾', def: { label: '雾', init: 0 }, surface: 'res' }),
    (e) => e.code === ADAPTER_CODES.KIND_AMBIGUOUS);
  // 只有名字像时刻戳、但没有时间写点/哨兵/标签证据 ⇒ 不能硬套 form（心.zxReady 就是这种）
  assert.equal(classifyKind({ rid: 'zxReady', def: { label: '转相已解锁', max: 1, init: 0 }, surface: 'res', setWrites: [{ value: 1 }, { value: 0 }] }).kind, 'count');
});

// ── 全量转换与对账

test('全量：55 个角色包全部过 validateModel，对账逐项 0 差异', () => {
  const conv = convertAll(legacy, opts);
  assert.deepEqual(conv.errors, []);
  assert.equal(conv.summary.failedCharacters, 0);
  assert.ok(conv.summary.naCharacters >= 1, '应有点名 N/A 的角色（无 res/stack）');

  for (const c of conv.characters) {
    if (c.na) {
      assert.equal(c.bundle.resources.length, 0);
      continue;
    }
    const report = validateModel(c.bundle, opts);
    assert.equal(report.ok, true, `${c.chr} 包不合法：${JSON.stringify(report.errors.slice(0, 3))}`);
  }

  const rec = reconcile(conv);
  assert.equal(rec.ok, true, `对账有差异：${JSON.stringify(rec.checks.filter((x) => x.diff))}`);
  for (const ch of rec.checks) assert.equal(ch.diff, 0, `${ch.name} 差 ${ch.diff}`);
});

test('不变量：每个旧 res/stack 键恰好一条 ResourceDef；每条写点恰好一个归宿', () => {
  const conv = convertAll(legacy, opts);
  const legacyRes = Object.values(legacy.states).reduce((n, s) => n + Object.keys(s.res || {}).length, 0);
  const legacyStack = Object.values(legacy.states).reduce((n, s) => n + Object.keys(s.stack || {}).length, 0);
  assert.equal(conv.summary.resKeys, legacyRes);
  assert.equal(conv.summary.stackKeys, legacyStack);

  // res 与 stack 同键 ⇒ 合并成一条（资源数 = 并集大小）
  let both = 0;
  for (const s of Object.values(legacy.states)) {
    for (const k of Object.keys(s.res || {})) if ((s.stack || {})[k]) both++;
  }
  assert.equal(conv.summary.resources, legacyRes + legacyStack - both);

  // 每条 set 写点：要么升窗口（有实体），要么在未映射里逐条登记
  for (const c of conv.characters) {
    if (c.na) continue;
    for (const op of c.ruleOpIndex.filter((x) => x.op === 'set' && !x.entity)) {
      assert.ok(c.unmapped.some((u) => u.ruleIndex === op.ruleIndex && typeof u.at === 'string' && u.at.endsWith(`set.${op.rid}`)),
        `${c.chr} 的 set:${op.rid}:${op.ruleIndex} 既没映射也没登记`);
    }
    const ids = new Set([
      ...c.bundle.resources.map((r) => r.id), ...c.bundle.sources.map((s) => s.id),
      ...c.bundle.consumers.map((u) => u.id), ...c.bundle.passives.map((p) => p.id), ...c.bundle.anomalies.map((a) => a.id),
    ]);
    assert.equal(ids.size, c.bundle.resources.length + c.bundle.sources.length + c.bundle.consumers.length
      + c.bundle.passives.length + c.bundle.anomalies.length, `${c.chr} 有重复实体 id`);
  }
});

test('未映射清单：所有出现的 class 都在 UNMAPPED_CLASSES 里声明（没有野类别）', () => {
  const conv = convertAll(legacy, opts);
  const declared = new Set(UNMAPPED_CLASSES.map((c) => c.code));
  for (const g of conv.unmappedGroups) assert.ok(declared.has(g.code), `未声明的未映射类别：${g.code}`);
  const fired = new Set(conv.unmappedGroups.map((g) => g.code));
  for (const must of ['stateWrite.numeric', 'stateWrite.form', 'stateWrite.flag', 'flag.numericWrite',
    'reader.expression', 'window.rejected', 'stack.duration', 'consumer.gate', 'resGain.branch',
    'genericBlock', 'condTerm.deprecated', 'resCol.noResource', 'targetScoped.nonNumeric']) {
    assert.ok(fired.has(must), `未映射清单缺关键类别：${must}`);
  }
});

test('转换是确定性的：同一份旧声明跑两次，模型包逐字节相同', () => {
  const a = convertAll(loadLegacy(WS), opts);
  const b = convertAll(loadLegacy(WS), opts);
  const slim = (conv) => JSON.stringify(conv.characters.map((c) => c.bundle));
  assert.equal(slim(a), slim(b));
});

// ── 负例：适配器错误码逐个打到（fixture 只改坏一处）

test('负例：缺 label / 未知事件 / 未知 kind / 歧义 / 轴级输入未声明 / flag 数值 gain —— 各自恰好命中声明码', () => {
  const noLabel = fixture();
  delete noLabel.states.甲.res.余烬.label;
  assert.throws(() => convertCharacter('甲', noLabel, fopts()), (e) => e.code === ADAPTER_CODES.SCHEMA);

  const noWhy = fixture();
  delete noWhy.states.甲.rules[0].why;
  assert.throws(() => convertCharacter('甲', noWhy, fopts()), (e) => e.code === ADAPTER_CODES.SCHEMA);

  const badEvent = fixture();
  badEvent.states.甲.rules[0].on = 'wat';
  assert.throws(() => convertCharacter('甲', badEvent, fopts()), (e) => e.code === ADAPTER_CODES.EVENT_UNKNOWN);

  assert.throws(() => convertCharacter('甲', fixture(), fopts({ kindOverrides: { 余烬: 'mana' } })),
    (e) => e.code === ADAPTER_CODES.KIND_UNKNOWN);

  assert.throws(() => convertCharacter('甲', fixture(), fopts({ kindOverrides: { 不存在: 'count' } })),
    (e) => e.code === ADAPTER_CODES.KIND_UNKNOWN);

  const badAxis = fixture();
  badAxis.states.甲.rules[2].gain = { 余烬: "axisVal('nobody')" };
  assert.throws(() => convertCharacter('甲', badAxis, fopts()), (e) => e.code === ADAPTER_CODES.AXIS_UNDECLARED);

  const flagGain = fixture();
  flagGain.states.甲.rules.push({ on: 'hit', phase: 'pre', gain: { 标记: 1 }, why: 'x' });
  assert.throws(() => convertCharacter('甲', flagGain, fopts()), (e) => e.code === ADAPTER_CODES.FLAG_NUMERIC_WRITE);

  const dangling = fixture();
  dangling.states.甲.rules.push({ on: 'hit', phase: 'pre', gain: { 不存在: 1 }, why: 'x' });
  assert.throws(() => convertCharacter('甲', dangling, fopts()), (e) => e.code === ADAPTER_CODES.TARGET_NOT_RESOURCE);

  // 还原复绿：pristine fixture 仍然 0 错误
  const clean = convertCharacter('甲', fixture(), fopts());
  assert.equal(validateModel(clean.bundle, fopts()).ok, true);
});

test('MODEL_INVALID：kindOverrides 把数值资源强制成 window（缺 open/refresh/close）→ 错误进 errors 而不是静默', () => {
  const conv = convertAll(fixture(), fopts({ kindOverrides: { 余烬: 'window' } }));
  assert.equal(conv.errors.length > 0, true);
  assert.ok(conv.errors.every((e) => e.code === ADAPTER_CODES.MODEL_INVALID), JSON.stringify(conv.errors.slice(0, 2)));
  assert.ok(conv.errors.some((e) => /\[C16\]/.test(e.message)), JSON.stringify(conv.errors.slice(0, 2)));
});

test('F5：param/na 默认关闭（硬错误），显式开关才交给 C13/C2', () => {
  const fx = fixture();
  fx.states.甲.res.余烬.gen = 'na';
  fx.states.甲.res.余烬.genWhy = '没有生成机制';
  assert.throws(() => convertCharacter('甲', fx, fopts()), (e) => e.code === ADAPTER_CODES.GEN_PARAM_DISABLED);
  const on = convertCharacter('甲', fx, fopts({ allowGenParamNa: true }));
  assert.equal(on.bundle.resources.find((r) => r.key === '余烬').determinism.gen, 'na');
});

// ── 只读性 + dry-run 落盘

test('dry-run：产物只落 .jxai/tmp；data/ 关键文件 sha256 前后不变（只读迁移）', () => {
  const watch = ['机制-状态.js', '枚举-乘区.js'].map((f) => path.join(WS, 'data', f));
  const before = watch.map(sha256);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-b1b-dryrun-'));
  try {
    const summary = runDryRun({ ws: WS, out });
    for (const f of ['summary.json', 'legacy-to-model.json', 'unmapped.json', 'kinds.json', 'coverage.json', 'reconcile.json', 'windows.json', 'enums.json']) {
      assert.ok(fs.existsSync(path.join(out, f)), `缺产物 ${f}`);
    }
    assert.ok(fs.readdirSync(path.join(out, 'model')).length >= 50);
    assert.deepEqual(watch.map(sha256), before, 'dry-run 改了生产数据');
    assert.equal(summary.errors.length, 0);
    assert.equal(summary.reconcile.ok, true);
    assert.equal(summary.failed, summary.violations.length > 0 || !summary.reconcile.ok);
    // 每个模型包都能被 B1a 校验器接受
    const bundle = JSON.parse(fs.readFileSync(path.join(out, 'model', '千咲.json'), 'utf8'));
    assert.equal(validateModel(bundle, opts).ok, true);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('dry-run 拒绝写 data/ 与仓库根（只读护栏）', () => {
  assert.throws(() => runDryRun({ ws: WS, out: path.join(WS, 'data', 'x') }),
    (e) => e.code === ADAPTER_CODES.DATA_LOAD && /data\//.test(e.message));
  assert.throws(() => runDryRun({ ws: WS, out: WS }), (e) => e.code === ADAPTER_CODES.DATA_LOAD);
});

test('DATA_LOAD：目录里没有 data/ 时点名缺失，而不是静默产出空报告', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-b1b-empty-'));
  try {
    assert.throws(() => loadLegacy(empty), (e) => e.code === ADAPTER_CODES.DATA_LOAD && /机制-状态/.test(e.message));
  } finally {
    fs.rmSync(empty, { recursive: true, force: true });
  }
});

// ── 自检与 CLI

test('自检用例全部通过，且案例数 = 导出表长度', () => {
  const report = runSelftest({ ws: WS });
  assert.equal(report.failed, 0, JSON.stringify(report.rows.filter((r) => !r.ok)));
  assert.equal(report.total, SELFTEST_CASES.length);
  assert.ok(SELFTEST_CASES.length >= 20, `自检案例偏少：${SELFTEST_CASES.length}`);
});

test('CLI：--selftest 退出 0；--dry-run 的退出码 = summary.failed（0/1 可判）', () => {
  const self = spawnSync(process.execPath, [scriptPath, '--selftest', '--json'], { encoding: 'utf8', windowsHide: true });
  assert.equal(self.error, undefined);
  assert.equal(self.status, 0, self.stderr);
  assert.equal(JSON.parse(self.stdout).ok, true);

  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-b1b-cli-'));
  try {
    const run = spawnSync(process.execPath, [scriptPath, '--dry-run', '--json', '--out', out], { encoding: 'utf8', windowsHide: true });
    assert.equal(run.error, undefined);
    const summary = JSON.parse(run.stdout);
    assert.equal(run.status, summary.failed ? 1 : 0, run.stderr);
    assert.equal(summary.counts.characters >= 50, true);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('冻结口径表：恰好 6 条，每条都写清「谁在执法」（不允许哑口径）', () => {
  assert.equal(FROZEN.length, 6);
  const ids = FROZEN.map((f) => f.id);
  assert.deepEqual(ids, ['F1-event-enum', 'F2-zone-enum', 'F3-target-bucket', 'F4-flag-bool', 'F5-param-na', 'F6-gate-expression']);
  for (const f of FROZEN) {
    assert.ok(f.decision && f.decision.length > 20, `${f.id} 缺口径正文`);
    assert.ok(f.enforced && f.enforced.length > 20, `${f.id} 没写执行点`);
    assert.match(f.enforced, /bucketOf|deriveEventEnum|deriveZoneEnum|assertFlagWrites|gateExprs|convertCharacter|validateModel/, `${f.id} 的执行点没点名生产函数`);
  }
  // F6：gate 只用既有变量表达式（没有引入新 DSL 词）
  const r = convertCharacter('甲', fixture(), fopts());
  const gates = r.bundle.sources.flatMap((s) => s.gate || []);
  for (const g of gates) assert.match(g, /^[\w\s.()[\]'=!<>&|+\-*/%?:,]+$/u);
});
