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
import { validateModel, NEVER_OPEN_SENTINEL } from './resource-model-schema.mjs';
import {
  ADAPTER_CODES, FROZEN, UNMAPPED_CLASSES, SELFTEST_CASES, ENGINE_FILE, ENGINE_OPEN_BRIDGES,
  loadLegacy, deriveEventEnum, deriveZoneEnum, classifyKind, bucketOf,
  convertCharacter, convertAll, reconcile, runDryRun, runSelftest, verifyEngineOpen,
} from './resource-model-adapter.mjs';
import { compileModel, canonicalJson, FORMAT } from './resource-model-compile.mjs';

const scriptPath = fileURLToPath(new URL('./resource-model-adapter.mjs', import.meta.url));
const WS = path.resolve(path.dirname(scriptPath), '..');
const legacy = loadLegacy(WS);
const eventEnum = deriveEventEnum(legacy).events;
const zoneEnum = deriveZoneEnum(legacy).zones;
const opts = {
  eventEnum, zoneEnum,
  // ★ B5a：approx 键的声明口（DATA_APPROX.items）—— amount.inputs 里允许出现的 approx 键。
  approxKeys: ((legacy.approx || {}).items || []).map((item) => item && item.id).filter((id) => typeof id === 'string'),
};
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const freeze = (v) => structuredClone(v);
const present = (v) => v !== undefined && v !== null;
/** 旧库里 set 写点的总条数（set 对象里每个键算一条）。 */
const legacySetCount = (leg) => Object.values(leg.states || {}).reduce((n, st) => n
  + asArrayOf(st.rules).reduce((m, r) => m + Object.keys(r.set || {}).length, 0), 0)
  + (leg.statesGeneric || []).reduce((n, b) => n + asArrayOf(b.rules).reduce((m, r) => m + Object.keys(r.set || {}).length, 0), 0);
const asArrayOf = (v) => (Array.isArray(v) ? v : []);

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

  // F3（B1d · W-20 裁定）：3 条 targetScoped 全是非数值（2 时刻戳 + 1 flag），按引擎 st.tres 事实**都**分桶
  const scoped = r.bundle.resources.filter((x) => x.scope === 'target');
  assert.equal(scoped.length, 3);
  for (const res of scoped) {
    assert.equal(bucketOf(res.kind, res.scope), 'perTarget', `${res.id} 应进 perTarget 桶（引擎 _set 对非数值也写 st.tres）`);
    assert.ok(res.legacy.notes.some((n) => n.includes('分桶=perTarget')));
  }
  // 反向自证：把 scope 改回 self，桶必须退回 self（判据不是恒真）
  assert.equal(bucketOf(scoped[0].kind, 'self'), 'self');
  const allConv = convertAll(legacy, opts);
  assert.equal(allConv.unmappedGroups.filter((g) => g.code === 'targetScoped.nonNumeric').length, 0,
    'W-20 之后不该再有非数值 targetScoped 差异登记');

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

test('生产件：景燃.lx 已是布尔写（0 violation）；改回 1/0 立刻被 F4 抓住（反向自证）', () => {
  const good = convertCharacter('景燃', legacy, opts);
  assert.equal(validateModel(good.bundle, opts).ok, true, '包应合法');
  assert.equal(good.violations.filter((x) => x.code === ADAPTER_CODES.FLAG_NUMERIC_WRITE).length, 0,
    'B1d 已把 lx 的 1/1/0 改成 true/true/false，生产数据不该再有 flag 数值写');
  const lxWrites = good.bundle.stateWrites.filter((w) => w.res === '景燃.lx');
  assert.equal(lxWrites.length, 3);
  assert.ok(lxWrites.every((w) => w.value.mode === 'const' && typeof w.value.value === 'boolean'),
    `lx 的三条写必须都是布尔常量：${JSON.stringify(lxWrites.map((w) => w.value))}`);
  assert.deepEqual(lxWrites.map((w) => w.value.value).sort(), [false, true, true]);

  // 反向自证：把这三处改回 1/1/0（只在内存克隆里）⇒ violation 必须回来，且写点退化成「无归宿」
  const broken = freeze(legacy.states['景燃']);
  for (const rule of broken.rules) {
    if (rule.set && typeof rule.set.lx !== 'undefined') rule.set.lx = rule.set.lx === true ? 1 : 0;
  }
  const healed = { ...legacy, states: { ...legacy.states, 景燃: broken } };
  const r2 = convertCharacter('景燃', healed, opts);
  const v2 = r2.violations.filter((x) => x.code === ADAPTER_CODES.FLAG_NUMERIC_WRITE);
  assert.equal(v2.length, 3, '改回数值写必须逐条报 3 处');
  assert.ok(v2.every((x) => x.chr === '景燃' && x.at === '景燃.lx.set'));
  for (const x of v2) assert.ok(r2.ruleOpIndex.every((op) => !(op.op === 'set' && op.ruleIndex === x.ruleIndex && op.rid === 'lx' && op.entity)));
  assert.equal(r2.bundle.resources.length, good.bundle.resources.length, '改回数值写不应改变资源数（只拒绝该写）');
});

test('dmg-jingran-yinghuo：`oncePerAction`（按施放去重）随规则落进 source/consumer/write；摘掉必掉、非布尔被 schema 拒', () => {
  // 为什么要模型面搬它：引擎 `Mech._afterRules` 的 `oncePerAction` 是**规则级门**（同一次施放只放行一次）。
  // 搬漏时模型会按「每次命中都写」判 ⇒ 迁移后收益放大且不报错（与 icd/anyChr 同一类静默失效）。
  const fx = fixture();
  fx.states.甲.rules[0].oncePerAction = true;   // gain → SourceDef
  fx.states.甲.rules[1].oncePerAction = true;   // take → ConsumerDef
  fx.states.甲.rules[3].oncePerAction = true;   // set  → StateWriteDef
  const c = convertCharacter('甲', fx, fopts());
  const schemaOk = validateModel(c.bundle, fopts());
  assert.equal(schemaOk.ok, true, `包应合法：${JSON.stringify(schemaOk.errors)}`);
  const src = c.bundle.sources.find((s) => s.legacyRule === 0);
  const use = c.bundle.consumers.find((u) => u.legacyRule === 1);
  const wr = c.bundle.stateWrites.find((w) => w.legacyRule === 3);
  assert.ok(src && use && wr, '三条规则应各自产出条目');
  assert.equal(src.oncePerAction, true, 'SourceDef 必须带 oncePerAction');
  assert.equal(use.oncePerAction, true, 'ConsumerDef 必须带 oncePerAction');
  assert.equal(wr.oncePerAction, true, 'StateWriteDef 必须带 oncePerAction');

  // 反向自证：摘掉三处 ⇒ 条目上也不该再有（说明这个字段真的来自规则，不是默认值）
  const stripped = freeze(fx);
  for (const i of [0, 1, 3]) delete stripped.states.甲.rules[i].oncePerAction;
  const c2 = convertCharacter('甲', stripped, fopts());
  const all = [...c2.bundle.sources, ...c2.bundle.consumers, ...(c2.bundle.stateWrites || [])];
  assert.ok(all.length > 0);
  assert.ok(all.every((e) => e.oncePerAction === undefined), '摘掉规则字段后条目不得残留 oncePerAction');

  // 负例：非布尔 ⇒ schema 的 `oncePerAction` 必须是布尔（boolField）。适配器会把规则值归一成布尔
  //   （`!!rule.oncePerAction`），所以这一臂直接打在**模型条目**上（schema 是最后一道门）。
  const badBundle = structuredClone(c.bundle);
  badBundle.sources.find((s) => s.legacyRule === 0).oncePerAction = 'yes';
  const v3 = validateModel(badBundle, fopts());
  assert.equal(v3.ok, false, 'oncePerAction 非布尔必须被 schema 拒');
  assert.ok(v3.errors.some((x) => String(x.path || x.at || '').includes('oncePerAction')), JSON.stringify(v3.errors));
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

test('未映射清单：所有出现的 class 都在 UNMAPPED_CLASSES 里声明（没有野类别），且 B1c 阻断项只剩待裁/歧义', () => {
  const conv = convertAll(legacy, opts);
  const declared = new Set(UNMAPPED_CLASSES.map((c) => c.code));
  for (const g of conv.unmappedGroups) assert.ok(declared.has(g.code), `未声明的未映射类别：${g.code}`);
  const fired = new Set(conv.unmappedGroups.map((g) => g.code));
  for (const must of ['reader.expression', 'rule.op.outOfResourceFace', 'res.max.dropped', 'axisInput.extraFields',
    'passive.legacyProse', 'genericRule.outOfFace',
    'condTerm.deprecated']) {
    assert.ok(fired.has(must), `未映射清单缺关键类别：${must}`);
  }
  // B1c 已消掉的类别不允许复活（否则说明模型又退回去了）
  for (const gone of ['stateWrite.numeric', 'stateWrite.flag', 'stateWrite.form', 'window.rejected', 'stack.duration',
    'consumer.gate', 'consumer.icd', 'rule.anyChr', 'genericBlock', 'resGain.branch', 'resCol.noResource']) {
    assert.ok(!fired.has(gone), `B1c 已映射的类别不该再出现：${gone}`);
  }
  // B1d 已收口的类别同样不允许复活：targetScoped.nonNumeric（W-20 裁定）、flag.numericWrite（数据卫生已改布尔）
  // B1e 再收一条：window.partial（心.chilingArm 走 open.fromEngine 桥接）
  for (const gone of ['targetScoped.nonNumeric', 'flag.numericWrite', 'window.partial']) {
    assert.ok(!fired.has(gone), `已收口的类别不该再出现：${gone}`);
    assert.ok(declared.has(gone), `${gone} 的类别声明必须保留（防静默删除口径）`);
  }
  // 每个类别都必须写清 nature/blocksB1c（报告按这两列归类，缺了就是黑箱）
  for (const c of UNMAPPED_CLASSES) {
    assert.ok(['unmapped', 'ambiguous', 'pending', 'beyond-model', 'out-of-scope', 'data-defect'].includes(c.nature), `${c.code} 的 nature 非法：${c.nature}`);
    assert.equal(typeof c.blocksB1c, 'boolean', `${c.code} 缺 blocksB1c`);
    assert.ok(c.desc && c.desc.length > 8, `${c.code} 缺说明`);
  }
  // 剩余阻断项必须逐条归类为待裁/真歧义（不允许静默丢弃或混进面外类别）
  for (const c of conv.summary.blockingByClass) {
    assert.ok(['pending', 'ambiguous', 'unmapped'].includes(c.nature), `${c.code} 的 nature=${c.nature} 不是待裁/歧义`);
  }
  assert.equal(conv.summary.blocksB1c, conv.summary.blockingByClass.reduce((n, c) => n + c.n, 0), 'blocksB1c 与逐类合计不一致');
});

test('转换是确定性的：同一份旧声明跑两次，模型包逐字节相同', () => {
  const a = convertAll(loadLegacy(WS), opts);
  const b = convertAll(loadLegacy(WS), opts);
  const slim = (conv) => JSON.stringify(conv.characters.map((c) => c.bundle)) + JSON.stringify(conv.generics.map((g) => g.bundle));
  assert.equal(slim(a), slim(b));
});

// ── v2 新结构：正例 + 反向自证（生产件上「改数据必变、还原必复」）

test('v2 StateWriteDef：旧 set 全部落成写原语，且「摘掉一条 set」后实体数精确减 1（反向自证）', () => {
  const conv = convertAll(legacy, opts);
  const writes = conv.summary.stateWritesTotal;
  const flagDropped = (conv.unmappedGroups.find((g) => g.code === 'flag.numericWrite') || { n: 0 }).n;
  assert.equal(writes + flagDropped, legacySetCount(legacy), '旧 set 条数 = 写原语 + flag 数值写登记（不重不漏）');
  const rec = reconcile(conv);
  const setCheck = rec.checks.find((c) => c.name === 'set ↔ StateWriteDef + flag 数值写登记');
  assert.equal(setCheck.diff, 0, '每条 set 必须有归宿（写原语或 flag 数值写登记）');

  // 反向：删掉千咲 rules[0] 的 set（jiaoUntil 的开窗写点）→ 该资源的写点数减 1、窗口不再升
  const before = convertCharacter('千咲', legacy, opts);
  const ruleIdx = 0;
  const rid = Object.keys(legacy.states['千咲'].rules[ruleIdx].set)[0];
  const beforeCount = before.bundle.stateWrites.filter((w) => w.res === `千咲.${rid}`).length;
  const healed = structuredClone(legacy.states['千咲']);
  delete healed.rules[ruleIdx].set;
  const after = convertCharacter('千咲', { ...legacy, states: { ...legacy.states, 千咲: healed } }, opts);
  const afterCount = after.bundle.stateWrites.filter((w) => w.res === `千咲.${rid}`).length;
  assert.equal(beforeCount - afterCount, 1, '摘掉一条 set 应当只少一条写原语');
  // 还原：原数据再跑一次，条数回到 before（确定性 + 不是硬编码）
  const restored = convertCharacter('千咲', legacy, opts);
  assert.equal(restored.bundle.stateWrites.filter((w) => w.res === `千咲.${rid}`).length, beforeCount);
});

test('v2 ConsumerDef.gate/icd：消耗侧的门与间隔真的从数据来（摘门必掉、还原必回）', () => {
  const conv = convertAll(legacy, opts);
  const gated = conv.characters.flatMap((c) => (c.bundle ? c.bundle.consumers.filter((u) => Array.isArray(u.gate) && u.gate.length) : []));
  assert.ok(gated.length >= 40, `带门的消耗太少：${gated.length}`);
  const iced = conv.characters.flatMap((c) => (c.bundle ? c.bundle.consumers.filter((u) => present(u.icd)) : []));
  assert.equal(iced.length, 1, '清宵 jue 的 1 秒 ICD 应恰好一条');
  assert.equal(iced[0].res, '清宵.jue');

  // 反向：清宵 rules[12] 的 chainMin/gate/icd 全摘 ⇒ 该消耗实体不再带门与 icd
  const target = legacy.states['清宵'].rules[12];
  assert.ok(target && target.icd === 1);
  const healed = structuredClone(legacy.states['清宵']);
  delete healed.rules[12].icd;
  delete healed.rules[12].chainMin;
  delete healed.rules[12].gate;
  const after = convertCharacter('清宵', { ...legacy, states: { ...legacy.states, 清宵: healed } }, opts);
  const use = after.bundle.consumers.find((u) => u.legacyRule === 12);
  assert.equal(use.icd, undefined, '摘掉 icd 字段后不该还有 icd');
  assert.equal(use.gate, undefined, '摘掉 chainMin/gate 后不该还有门');
});

test('v2 StackDef.dur/decay：层数时长与衰减来自旧 stack 字段；摘掉后字段消失（反向自证）', () => {
  const conv = convertAll(legacy, opts);
  const withDur = conv.characters.flatMap((c) => (c.bundle ? c.bundle.resources.filter((r) => r.stack && r.stack.dur) : []));
  assert.ok(withDur.length >= 25, `带 dur 的层数资源太少：${withDur.length}`);
  assert.ok(withDur.every((r) => r.kind === 'stack' && r.stack.decay), '带 dur 的必须是 stack 且有 decay');
  const rec = reconcile(conv).checks.find((c) => c.name === 'stack.dur ↔ resources[].stack.dur');
  assert.equal(rec.diff, 0);

  const healed = structuredClone(legacy.states['赞妮']);
  const rid = Object.keys(healed.stack).find((k) => present(healed.stack[k].dur));
  const before = convertCharacter('赞妮', legacy, opts).bundle.resources.find((r) => r.key === rid);
  delete healed.stack[rid].dur;
  const after = convertCharacter('赞妮', { ...legacy, states: { ...legacy.states, 赞妮: healed } }, opts)
    .bundle.resources.find((r) => r.key === rid);
  assert.ok(before.stack.dur && !(after.stack && after.stack.dur), `摘掉 dur 后 ${rid} 不该还有 dur`);
});

test('v2 非纯线性 stack.buff：18 条全进 PassiveDef（linear 带修饰 / conditional 带 value），无残留未映射', () => {
  const conv = convertAll(legacy, opts);
  const shape = conv.unmappedGroups.find((g) => g.code === 'stack.buff.shape');
  assert.equal(shape, undefined, `stack.buff 仍有形状未映射：${JSON.stringify(shape && shape.entries.slice(0, 2))}`);
  const modified = conv.characters.flatMap((c) => (c.bundle ? c.bundle.passives.filter((p) => p.min || p.gate || p.onlySkills || p.onlyTypes || p.forChr) : []));
  assert.ok(modified.length >= 15, `带修饰的读者太少：${modified.length}`);
  const cond = conv.characters.flatMap((c) => (c.bundle ? c.bundle.passives.filter((p) => p.kind === 'conditional') : []));
  assert.ok(cond.length >= 4, `条件型读者太少：${cond.length}`);
  assert.ok(cond.every((p) => present(p.value) && p.per === undefined), 'conditional 只能有 value，不能有 per');
});

test('v2 anyChr：34 条落在资源面的 anyChr 规则全部带 anyChr:true + by="anyChr"，且对账 diff=0', () => {
  const conv = convertAll(legacy, opts);
  const ents = conv.characters.flatMap((c) => (c.bundle ? [...c.bundle.sources, ...c.bundle.consumers, ...c.bundle.stateWrites].filter((e) => e.anyChr === true) : []));
  assert.ok(ents.length >= 30, `anyChr 实体太少：${ents.length}`);
  assert.ok(ents.every((e) => e.attribution.by === 'anyChr'), 'anyChr 实体的归属必须是 anyChr');
  const rec = reconcile(conv).checks.find((c) => c.name === 'anyChr 规则 ↔ anyChr 实体');
  assert.equal(rec.diff, 0);
});

test('v2 ResGainDef：今汐韶光生成链成实体（两支 + 窗口），且对账 1 块', () => {
  const conv = convertAll(legacy, opts);
  const xj = conv.characters.find((c) => c.chr === '今汐');
  assert.ok(xj.bundle.resGain, '今汐应带 resGain');
  assert.equal(xj.bundle.resGain.res, '今汐.韶光');
  assert.equal(xj.bundle.resGain.branches.map((b) => b.kind).join(','), 'normal,coop');
  assert.equal(xj.bundle.resGain.window.dur, 20);
  assert.equal(validateModel(xj.bundle, opts).ok, true);
  const rec = reconcile(conv).checks.find((c) => c.name === 'DATA_RES_GAIN 块 ↔ resGain + 未映射');
  assert.equal(rec.diff, 0);
});

test('v2 通用块：7 块 = 4 个成包 + 3 块面外登记；成包的都过 validateModel', () => {
  const conv = convertAll(legacy, opts);
  assert.equal(conv.summary.legacy.genericBlocks, 7);
  assert.equal(conv.summary.genericBundles, 4);
  for (const g of conv.generics.filter((x) => x.bundle)) {
    assert.equal(g.bundle.scope, 'generic');
    assert.ok(g.bundle.whenSet || g.bundle.instantiate, `${g.id} 缺 whenSet/instantiate`);
    assert.equal(validateModel(g.bundle, opts).ok, true, `${g.id} 包不合法`);
  }
  const rec = reconcile(conv).checks.find((c) => c.name === 'DATA_STATES_GENERIC 块 ↔ 通用包 + 面外登记');
  assert.equal(rec.diff, 0);
  const out = conv.unmappedGroups.find((g) => g.code === 'genericRule.outOfFace');
  assert.equal(new Set(out.entries.map((e) => e.at)).size, 3, '面外块应恰好 3 个（yyynzw/sxbazm/yongzhu）');
});

test('v2 ManualFieldDef：只留「资源列确实没有同名资源」的那一条（爱弥斯），丹瑾【彤华】接真后走 ui.resCol', () => {
  const conv = convertAll(legacy, opts);
  const manual = conv.characters.flatMap((c) => (c.bundle && c.bundle.manualFields ? c.bundle.manualFields : []));
  // ★ 计数量纲（2026-12-12 · fix-append-beforehit 集成收口）：`manualFields[]` 只装「DATA_AXIS_RES_COL.<角色>
  //   的 label 在该角色的 res 里**找不到同名资源**」的条目（适配器 resCol 三分支：命中 1 条 → ui.resCol、
  //   命中多条 → resCol.ambiguous、0 条 → manualFields）。dmg-res-g6（`20ab3e5a`）给丹瑾接真【彤华】后，
  //   丹瑾「资源」列（label 彤华）命中唯一同名资源 ⇒ 它不再是手工列，剩 1 条 = 爱弥斯【即刻响应】
  //   （那不是资源，是状态开关）。判据形状不变：仍是「手工列的集合」，不是放宽成「至少有」。
  assert.deepEqual(manual.map((m) => m.id).sort(), ['爱弥斯.resCol']);
  // 不变量（不抄条数）：每条手工列都必须真的没有同名资源可落，否则它在挡 ui.resCol
  for (const m of manual) {
    const c = conv.characters.find((x) => x.chr === m.chr && x.bundle);
    assert.ok(c, `手工列 ${m.id} 的角色包不存在`);
    assert.equal(c.bundle.resources.some((r) => r.label === m.label), false,
      `${m.id} 已有同名资源（label ${m.label}），不该再进 manualFields`);
  }
  const withUi = conv.characters.flatMap((c) => (c.bundle ? c.bundle.resources.filter((r) => r.ui && r.ui.resCol) : []));
  assert.ok(withUi.length >= 4, `同名资源列仍应落到 ui.resCol：${withUi.length}`);
  // 丹瑾：轴行「资源」列接上真资源【彤华】（label 同名 ⇒ ui.resCol），C4 判据仍读行级 res 列（兼容旧档）
  const dj = conv.characters.find((c) => c.chr === '丹瑾').bundle.resources.filter((r) => r.ui && r.ui.resCol === '彤华');
  assert.equal(dj.length, 1, `丹瑾【彤华】应带 ui.resCol：${JSON.stringify(dj.map((r) => r.key))}`);
});

test('v2 窗口：冷却戳不升窗（role=icd）、B1d 三类放宽 + B1e 桥接生效、剩余 window.partial 逐条写原因', () => {
  const conv = convertAll(legacy, opts);
  const all = [...conv.characters, ...conv.generics].flatMap((c) => c.windows || []);
  const icd = all.filter((w) => w.role === 'icd').map((w) => w.rid);
  for (const must of ['zgIcd', 'zgNext', 'mtIcd', 'hysxNext', '绝息Icd', '流岚Icd', 'ssNstgIcd', 'trailSaveCd', '集意Cd']) {
    assert.ok(icd.includes(must), `${must} 是冷却戳，不该被当窗口`);
  }
  const promoted = all.filter((w) => w.candidate && w.ok);
  assert.ok(promoted.length >= 50, `升窗太少：${promoted.length}`);
  // 每个升窗都要有「开窗来源」：事件开窗写点、open.fromInit（起点由 init 表达式决定）、open.fromEngine（引擎内联钩子）
  const hasOpenSource = (w) => w.openRules.length >= 1
    || (w.plan.open && w.plan.open.fromInit === true)
    || (w.plan.open && w.plan.open.fromEngine && w.plan.open.fromEngine.hook);
  assert.ok(promoted.every(hasOpenSource), '升窗必须有开窗来源');
  assert.equal(promoted.filter((w) => w.plan.open && w.plan.open.fromInit === true).map((w) => w.rid).join(','), 'cmdUntil');
  assert.equal(promoted.filter((w) => w.plan.open && w.plan.open.fromEngine).map((w) => w.rid).join(','), 'chilingArm');
  const partial = conv.unmappedGroups.find((g) => g.code === 'window.partial');
  assert.equal(partial, undefined, `B1e 之后不该还有 window.partial：${JSON.stringify(partial && partial.entries)}`);
  const rec = reconcile(conv).checks.find((c) => c.name.startsWith('窗口 ↔ 开窗写点'));
  assert.equal(rec.diff, 0);
  assert.ok(rec.initOpened.includes('弗洛洛.cmdUntil'), `open.fromInit 的窗必须进对账白名单：${JSON.stringify(rec.initOpened)}`);
  assert.ok(rec.engineOpened.includes('心.chilingArm'), `open.fromEngine 的窗必须进对账白名单：${JSON.stringify(rec.engineOpened)}`);
});

test('B1d→B1e 生产件：23 条阻塞逐条收口（partial 19→0、targetScoped 3→0、passive 1→已结构化）、17 条 -99 与 fromInit/fromEngine 各 1 条', () => {
  const conv = convertAll(legacy, opts);
  const byCode = Object.fromEntries(conv.unmappedGroups.map((g) => [g.code, g.n]));
  assert.equal(byCode['window.partial'], undefined, 'B1e 起 window.partial 应为 0（心.chilingArm 由 open.fromEngine 桥接）');
  assert.equal(byCode['targetScoped.nonNumeric'], undefined);
  assert.equal(byCode['flag.numericWrite'], undefined);
  assert.equal(byCode['passive.legacyProse'], 1);
  assert.equal(conv.summary.blocksB1c, 0, `blocksB1c 应为 0：${JSON.stringify(conv.summary.blockingByClass)}`);

  // passive 散文：卡提希娅·决意 已被现有 rules/stack 结构化（机械核对出 threshold/per/zone/cap/dur/decay）
  const pas = conv.unmappedGroups.find((g) => g.code === 'passive.legacyProse');
  assert.deepEqual(pas.entries.map((e) => e.at), ['卡提希娅.决意']);
  assert.deepEqual(pas.entries[0].resolvedBy, {
    ruleIndex: 0, stack: '卡提希娅.决意层', buffId: 'ch__1_cdm_30',
    threshold: 30, per: 0.25, zone: 'cdm', cap: 4, dur: 15, decay: 'layer',
  });

  // init=0 的 17 条窗口在模型层归一 -99（生产数据未改，ds 仍 0）；动态时长 2 条；fromInit 1 条；fromEngine 1 条
  //   ★ dmg-res-g5（2026-12-12）：16 → 17 —— 新增第 17 条 = 露帕【狼魂】的到期时刻 `soulUntil`（init 0 = 开场即到期，
  //     首个事件按原文返还成 +100 狼焰 / 50 点）。计数量纲随生产数据同步，不是放宽：判据仍是「全部归一 -99」。
  const all = [...conv.characters, ...conv.generics].flatMap((c) => c.windows || []);
  const norm = all.filter((w) => w.candidate && w.ok && /哨兵归一/.test(w.initNote || ''));
  assert.equal(norm.length, 17, `init 0 归一 -99 的窗口应为 17 条：${JSON.stringify(norm.map((w) => w.rid))}`);
  assert.ok(norm.every((w) => w.plan.init.mode === 'const' && w.plan.init.value === NEVER_OPEN_SENTINEL));
  const exprDur = all.filter((w) => w.candidate && w.ok && w.plan.opens.some((o) => typeof o.dur === 'string'));
  assert.deepEqual(exprDur.map((w) => w.rid).sort(), ['xing', 'mtWin'].sort());
  const fromInit = all.filter((w) => w.plan && w.plan.open && w.plan.open.fromInit === true);
  assert.deepEqual(fromInit.map((w) => w.rid), ['cmdUntil']);
  assert.match(fromInit[0].plan.init.value, /\?.*:\s*-1\s*$/);
  const fromEngine = all.filter((w) => w.plan && w.plan.open && w.plan.open.fromEngine);
  assert.deepEqual(fromEngine.map((w) => w.rid), ['chilingArm']);
});

// ── B1e：引擎内联开窗桥接 + t=0 首拍 + 提前结束成对 + 可迁移包编译

/**
 * 引擎表达式求值（与 `鸣潮伤害模拟器.html` 的 `Mech._fn` **同一组变量名**）。
 * 只提供被判据用到的变量；`axisVal` 由用例注入。这不是「复刻比较器」：
 * 表达式文本来自**生产数据**（legacy 声明 / 模型包 init），评测器只是把引擎的 `env` 口径搬过来，
 * 并由下面 `引擎 _fn 变量口径同源` 的断言把这段搬用锚在引擎源码上（口径一变就红）。
 */
const ENGINE_FN_VARS = 'var res=env.res,target=env.target,chain=env.chain,removed=env.removed,pre=env.pre,'
  + 'flag=env.flag,t=env.t,duet=env.duet,min=Math.min,max=Math.max,floor=Math.floor,ceil=Math.ceil,'
  + 'round=Math.round,abs=Math.abs,segs=env.segs,mode=env.mode,resCol=env.resCol,axisVal=env.axisVal';
const evalEngineExpr = (expr, env = {}) => new Function('env', `${ENGINE_FN_VARS};return (${expr});`)({
  res: {}, target: {}, chain: 0, removed: [], pre: 0, flag: {}, duet: {}, segs: [], mode: '', resCol: 0,
  axisVal: () => 0, ...env,
});

test('B1e：表达式评测器与引擎 _fn 的变量口径同源（锚在引擎源码上，口径改了这条先红）', () => {
  const html = fs.readFileSync(path.join(WS, ENGINE_FILE), 'utf8');
  assert.ok(html.includes('var res=env.res,target=env.target,chain=env.chain,removed=env.removed,pre=env.pre,flag=env.flag,t=env.t'),
    '引擎 _fn 的变量前缀变了 —— 测试里的评测器口径需要同步（不是放宽）');
  assert.ok(html.includes('axisVal=env.axisVal'));
  assert.equal(evalEngineExpr('t <= 3', { t: 2 }), true);
  assert.equal(evalEngineExpr("axisVal('fllCmdAt') >= 0 ? axisVal('fllCmdAt') + 24 : -1", { axisVal: (k) => (k === 'fllCmdAt' ? 40 : 0) }), 64);
});

test('B1e：open.fromEngine 桥接（hook + 来源行 + 源码证据 + 不猜桶宽/排程）只覆盖 心.chilingArm', () => {
  const conv = convertAll(legacy, opts);
  const bridged = [...conv.characters, ...conv.generics]
    .flatMap((c) => (c.bundle ? c.bundle.resources.filter((r) => r.open && r.open.fromEngine).map((r) => ({ chr: c.chr, r })) : []));
  assert.deepEqual(bridged.map((x) => x.r.id), ['心.chilingArm']);
  const fe = bridged[0].r.open.fromEngine;
  assert.equal(fe.hook, '_consumeArm');
  assert.equal(fe.source.file, ENGINE_FILE);
  assert.equal(fe.source.line, ENGINE_OPEN_BRIDGES[0].source.line);
  assert.deepEqual(fe.writes, ['chilingArm']);
  assert.deepEqual(fe.notModeled, ['bucket', 'schedule', 'emitRow']);
  // 「不得猜」：桶宽/间隔/排程/时长这些字段在桥上**不存在**（写了 schema C26 会判红）
  for (const k of ['bucket', 'interval', 'armWindow', 'schedule', 'dur', 'next']) assert.ok(!(k in fe), `fromEngine 不许带 ${k}`);
  // 与 fromInit 互斥、opens[] 为空：一个窗只有一条起点
  assert.equal(bridged[0].r.opens.length, 0);
  assert.equal(bridged[0].r.open.fromInit, undefined);
  assert.equal(validateModel(conv.characters.find((c) => c.chr === '心').bundle, opts).ok, true);
});

test('B1e：引擎源码证据漂移逐条判 drift（改名 / 行号错位 / 开窗写没了 / 标记没了），干净时通过', () => {
  const bridge = ENGINE_OPEN_BRIDGES[0];
  assert.ok(legacy.engine && legacy.engine.text, 'loadLegacy 应把引擎源码作为证据载入');
  const text = legacy.engine.text;
  assert.equal(verifyEngineOpen(legacy.engine, bridge).ok, true);
  const mutated = [
    ['钩子改名', text.replace('const _consumeArm = function', 'const _consumeArmX = function'), /找不到钩子/],
    ['行号错位', `// pad\n${text}`, /定义现在在第/],
    ['开窗写没了', text.replace('_cset(sp, "chilingArm", t + sp.armWin, t);', '_cset(sp, "chilingArm", -1, t);'), /没有「chilingArm = t \+ …」/],
  ];
  for (const [name, t, re] of mutated) {
    const v = verifyEngineOpen({ ...legacy.engine, text: t }, bridge);
    assert.equal(v.ok, false, `${name} 应判 drift`);
    assert.ok(v.errors.some((e) => e.code === ADAPTER_CODES.ENGINE_OPEN_DRIFT && re.test(e.message)), `${name}：${JSON.stringify(v.errors)}`);
  }
  // 转换期 fail-fast：源码整体下移一行 ⇒ 心 的包直接拒产（不带病产出）
  assert.throws(() => convertCharacter('心', { ...legacy, engine: { ...legacy.engine, text: `// pad\n${text}` } }, opts),
    (e) => e.code === ADAPTER_CODES.ENGINE_OPEN_DRIFT);
  // 还原复绿：原证据仍然通过（判据不是恒红）
  assert.equal(verifyEngineOpen(legacy.engine, bridge).ok, true);
});

test('B1e：桥接 fail-closed —— 撤掉 autoConsume 后不再桥接，窗口退回 window.partial；还原即恢复', () => {
  const broken = structuredClone(legacy.states['心']);
  delete broken.autoConsume;
  const only = { ...legacy, states: { ...legacy.states, 心: broken } };
  const r = convertCharacter('心', only, opts);
  const win = r.bundle.resources.find((x) => x.key === 'chilingArm');
  const partial = r.unmapped.filter((u) => u.class === 'window.partial');
  assert.equal(win.kind, 'form');
  assert.equal(win.open, undefined);
  assert.equal(partial.length, 1);
  assert.match(partial[0].reasons.join('｜'), /开窗写点不在数据层/);
  // 还原：原数据 + 原证据 ⇒ 桥接回来
  const back = convertCharacter('心', legacy, opts).bundle.resources.find((x) => x.key === 'chilingArm');
  assert.equal(back.kind, 'window');
  assert.equal(back.open.fromEngine.hook, '_consumeArm');
});

test('B1e：t=0 首拍 —— 秋水.mist / 莫特斐.mtWin 归一 -99 后首拍不在窗内（改回 0 立刻变红）', () => {
  const conv = convertAll(legacy, opts);
  for (const [chr, rid] of [['秋水', 'mist'], ['莫特斐', 'mtWin']]) {
    const win = conv.characters.find((c) => c.chr === chr).bundle.resources.find((r) => r.key === rid);
    assert.equal(win.kind, 'window', `${chr}.${rid} 应是窗口`);
    assert.deepEqual(win.init, { mode: 'const', value: NEVER_OPEN_SENTINEL }, `${chr}.${rid} 的 init 必须是 -99 哨兵`);
    // 读者表达式取自生产数据（不是测试自造）：`if` 里同时含 t 与 res.<rid>
    const readRule = asArrayOf(legacy.states[chr].rules)
      .find((r) => typeof r.if === 'string' && /t\s*<=/.test(r.if) && r.if.includes(`res.${rid}`));
    assert.ok(readRule, `${chr} 应有一条 t <= res.${rid} 的读者规则`);
    // 首拍 t=0：模型初值 -99 ⇒ 不在窗内
    assert.equal(evalEngineExpr(readRule.if, { res: { [rid]: win.init.value }, t: 0 }), false,
      `${chr}.${rid} 首拍不该在窗内（${readRule.if}）`);
    // 反向自证：把初值改回 legacy 的 0（只在内存里）⇒ 首拍立刻「在窗内」= 这正是要归一掉的那个错
    assert.equal(evalEngineExpr(readRule.if, { res: { [rid]: 0 }, t: 0 }), true,
      `${chr}.${rid} init=0 会让首拍误判在窗内`);
    // 判据不是恒假：真开窗后（open 写点 t + dur，取 t=1）确实在窗内
    const dur = win.opens[0].dur;
    const durVal = typeof dur === 'string' ? evalEngineExpr(dur, { chain: 0 }) : dur;
    const until = 1 + durVal;
    assert.equal(evalEngineExpr(readRule.if, { res: { [rid]: until }, t: 2 }), true, `${chr}.${rid} 开窗后应在窗内`);
    // 莫特斐的动态时长来自生产表达式：链 4 = 17 秒（不是抹平成一个常数）
    if (chr === '莫特斐') assert.equal(evalEngineExpr(dur, { chain: 4 }), 17);
  }
});

test('B1e：弗洛洛 cmdUntil —— open.fromInit 起点由轴级输入决定；谢幕 / 切回两条提前结束成对', () => {
  const conv = convertAll(legacy, opts);
  const pkg = conv.characters.find((c) => c.chr === '弗洛洛').bundle;
  const win = pkg.resources.find((r) => r.key === 'cmdUntil');
  assert.equal(win.open.fromInit, true);
  assert.equal(win.opens.length, 0);
  // ① 起点：轴级输入默认 -1 ⇒ 不进窗；填 40 ⇒ 窗到 64（生产 init 表达式，不是常量）
  const axis = (v) => (k) => (k === 'fllCmdAt' ? v : 0);
  assert.equal(evalEngineExpr(win.init.value, { axisVal: axis(-1) }), -1);
  assert.equal(evalEngineExpr(win.init.value, { axisVal: axis(40) }), 64);
  // ② 提前结束：两条**事件驱动**的关窗写点（谢幕 r1 / 切回 fieldEnter），触发信息在 stateWrites 上
  const closes = pkg.stateWrites.filter((w) => w.res === '弗洛洛.cmdUntil' && w.role === 'close');
  assert.equal(closes.length, 2);
  const bySkill = closes.find((w) => w.on === 'hit' && w.when && w.when.skill === 'r1');
  const byField = closes.find((w) => w.on === 'fieldEnter');
  assert.ok(bySkill, '谢幕(r1) 的关窗写点应在');
  assert.ok(byField, '切回弗洛洛(fieldEnter) 的关窗写点应在');
  assert.deepEqual(bySkill.gate, ['res.cmdUntil > 0']);
  assert.deepEqual(byField.gate, ['res.cmdUntil > 0']);
  // close.cond 只是门（不含时刻判据）⇒ 模型层告警点名：B2 不能把这条 cond 当关窗判据
  assert.equal(win.close.when, 'cond');
  assert.equal(win.close.cond, 'res.cmdUntil > 0');
  // ③ 成对：同一读者 `t <= res.cmdUntil`，窗内 t=50
  assert.equal(evalEngineExpr('t <= res.cmdUntil', { res: { cmdUntil: 64 }, t: 50 }), true, '未提前结束：仍在窗内');
  assert.equal(evalEngineExpr('t <= res.cmdUntil', { res: { cmdUntil: -1 }, t: 50 }), false, '谢幕/切回后（写 -1）：已出窗');
  // ④ 反向自证（摘掉生产数据）：删掉两条关窗写点 ⇒ role=close 写点 0 条，窗口退回 form（连窗都表达不了）
  const healed = structuredClone(legacy.states['弗洛洛']);
  healed.rules = healed.rules.filter((r) => !(r.set && r.set.cmdUntil === -1));
  const after = convertCharacter('弗洛洛', { ...legacy, states: { ...legacy.states, 弗洛洛: healed } }, opts).bundle;
  const win2 = after.resources.find((r) => r.key === 'cmdUntil');
  assert.equal(after.stateWrites.filter((w) => w.res === '弗洛洛.cmdUntil' && w.role === 'close').length, 0);
  assert.equal(win2.kind, 'form', '没有关窗写点就不再是窗口（不许留一个只有起点、没有终点的窗）');
  assert.equal(win2.close, undefined);
  // 还原复绿
  assert.equal(convertCharacter('弗洛洛', legacy, opts).bundle.resources.find((r) => r.key === 'cmdUntil').close.when, 'cond');
});

test('B1e：可迁移包编译 —— 55 角色包（另有 1 个 N/A 包）+ 通用包过生产校验器；门槛全 0；两次编译逐字节相同', () => {
  const a = compileModel({ ws: WS });
  const b = compileModel({ ws: WS });
  assert.deepEqual(a.gates.filter((g) => !g.ok), [], JSON.stringify(a.gates));
  assert.deepEqual(a.errors, []);
  // ★ 计数量纲（2026-12-12 · fix-append-beforehit 集成收口）：`readings.characters` 与 character 作用域的包
  //   都数「DATA_CHAR_DB 的角色条目」，**含 N/A**（维里奈没有资源面：只登记迁移态、出新包但 resources 空）。
  //   所以 56 = 55 个有模型面的角色包 + 1 个 N/A，55 仍是「角色包」这个量纲，不把 55 抄成 56。
  //   来源：`node _scripts/resource-model-compile.mjs` 的 readings（本批合并后实测 角色 56 / N/A 1）。
  const naPkgs = a.packages.filter((p) => p.scope === 'character' && p.na);
  assert.equal(a.readings.characters, a.packages.filter((p) => p.scope === 'character').length);
  assert.equal(a.readings.naCharacters, naPkgs.length);
  assert.equal(naPkgs.length, 1, `N/A 角色应恰好 1 个（无资源面）：${JSON.stringify(naPkgs.map((p) => p.chr))}`);
  assert.ok(naPkgs.every((p) => p.bundle.resources.length === 0), 'N/A 包不该带资源');
  assert.equal(a.readings.windowsPartial, 0);
  assert.equal(a.readings.blocksB1c, 0);
  assert.equal(a.readings.reconcile.mismatches, 0);
  assert.equal(a.readings.windowsFromEngine, 1);
  // 17 = legacy init 0 归一 -99 的窗口条数；第 17 条 = dmg-res-g5（`e75e82fc`）的 露帕【狼魂】`soulUntil`
  //   （与 `B1d→B1e` 用例里的 17 同源，G5 的 `21261ca1` 已同步；这里此前漏改，本批按量纲补齐）。
  assert.equal(a.readings.windowsNormalizedFromZero, 17);
  const chars = a.packages.filter((p) => p.scope === 'character' && !p.na);
  assert.equal(chars.length, 55);
  for (const p of a.packages) {
    assert.equal(p.format, FORMAT);
    assert.equal(p.migration.validated.ok, true, `${p.chr} 的包没过校验：${JSON.stringify(p.migration.validated.errors)}`);
    if (!p.na) assert.equal(validateModel(p.bundle, opts).ok, true, `${p.chr} 包体不合法`);
  }
  assert.equal(a.texts.size, a.packages.length);
  for (const [file, text] of a.texts) assert.equal(b.texts.get(file), text, `包 ${file} 两次编译不一致`);
  // canonical：同一对象换键序再序列化，文本不变
  const pkgText = a.texts.get(path.join('characters', '心.json'));
  assert.equal(canonicalJson(JSON.parse(pkgText)), pkgText);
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
    assert.equal(summary.failed, summary.violations.length > 0 || !summary.reconcile.ok || summary.blocksB1c > 0);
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
