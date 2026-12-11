/**
 * resource-model-schema.test.mjs — 统一资源模型校验器（B1a）的自证
 *
 * 测试纪律（113）：
 *   · 打的是**生产件** `resource-model-schema.mjs` 的 `validateModel`，不是复刻的比较器；
 *   · 每条负例都从**同一份** `SAMPLE_MODEL` 克隆后只改坏一处，声明「恰好」命中哪些硬规则码；
 *     若判据被摘掉（例如 C13 的分支删了），这条负例就会变绿 ⇒ 本测试立刻红 —— 反向自证成立；
 *   · 每条负例之后立刻用 pristine 克隆复跑一次，要求 0 错误（还原复绿）；
 *   · 元检查：`HARD_RULES` / `WARN_RULES` 里每个码都必须至少被一条用例真打到（没有「写着不判」的规则）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  SAMPLE_MODEL, SELFTEST_CASES, HARD_RULES, WARN_RULES,
  validateModel, runSelftest, scanResourceRefs, collectAxisReads,
} from './resource-model-schema.mjs';

const scriptPath = fileURLToPath(new URL('./resource-model-schema.mjs', import.meta.url));
const clone = () => structuredClone(SAMPLE_MODEL);
const pickRes = (m, id) => m.resources.find((r) => r.id === id);
const pickSrc = (m, id) => m.sources.find((s) => s.id === id);
const codesOf = (report) => [...new Set(report.errors.map((e) => e.code))].sort();

test('合法样例（v2 实体齐备）：零错误零告警，计数与实体表一致', () => {
  const report = validateModel(clone());
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.ok, true);
  assert.deepEqual(report.counts, {
    resources: 11, windows: 2, forms: 1, stacks: 1, sources: 7, consumers: 6, passives: 3,
    anomalies: 2, axisInputs: 2, stateWrites: 8, manualFields: 1, resGain: 1, generic: 0,
  });
});

test('自检负例：每条只改坏一处，且恰好命中声明的硬规则码', () => {
  const negative = SELFTEST_CASES.filter((c) => c.ok === false);
  assert.ok(negative.length >= 45, `负例至少 45 条，当前 ${negative.length}`);
  for (const c of SELFTEST_CASES) {
    const doc = clone();
    if (c.mutate) c.mutate(doc);
    const report = validateModel(doc, c.opts || {});
    if (c.ok) {
      assert.equal(report.ok, true, `正向用例应通过：${c.name} —— ${JSON.stringify(report.errors)}`);
      continue;
    }
    assert.equal(report.ok, false, `负例应判红：${c.name}`);
    assert.deepEqual(codesOf(report), [...c.codes].sort(), `负例命中码不符：${c.name}`);
    // 还原复绿：同一份 pristine 每次都必须是 0 错误（负例没有污染共享样例）。
    assert.equal(validateModel(clone()).ok, true, '样例被负例污染了');
  }
});

test('反向自证：C13 / C14 / C15 / C16 改坏必红、还原复绿，且错误点名到字段', () => {
  // C13：gen 非法
  const badGen = clone();
  pickRes(badGen, '卡卡罗.残忍').determinism = { gen: 'guess', why: 'x' };
  const r13 = validateModel(badGen);
  assert.equal(r13.ok, false);
  assert.equal(r13.errors[0].code, 'C13');
  assert.match(r13.errors[0].path, /^resources\[\d+\]\.determinism\.gen$/);

  // C13：unknown 但 genWhy 空白（空白串 != 有原因）
  const emptyWhy = clone();
  pickRes(emptyWhy, '穗穗.ffx').determinism = { gen: 'unknown', why: '\t ' };
  const r13b = validateModel(emptyWhy);
  assert.equal(r13b.ok, false);
  assert.deepEqual(codesOf(r13b), ['C13']);
  assert.match(r13b.errors[0].path, /^resources\[\d+\]\.determinism$/);

  // C14：axisVal('<key>') 没有同名字段（B5a：expr 读外参必须列 inputs；声明口仍由 C14 报）
  const badAxis = clone();
  pickSrc(badAxis, '西格莉卡.句点#src1').amount = { mode: 'expr', value: "axisVal('nobody')", inputs: ['nobody'] };
  const r14 = validateModel(badAxis);
  assert.equal(r14.ok, false);
  assert.deepEqual(codesOf(r14), ['C14']);
  assert.match(r14.errors[0].path, /\.amount(\.value)?$/);

  // C14：unknownInput 没有输入口
  const badInput = clone();
  pickSrc(badInput, '坎特蕾拉.迷离#src1').amount = { mode: 'unknown', unknownInput: 'ktlMistGain' };
  const r14b = validateModel(badInput);
  assert.equal(r14b.ok, false);
  assert.deepEqual(codesOf(r14b), ['C14']);
  assert.match(r14b.errors[0].path, /\.amount\.unknownInput$/);

  // C15：init 读其他资源
  const badInit = clone();
  pickRes(badInit, '西格莉卡.符文').init = { mode: 'expr', value: 'res.句点 >= 50 ? 4 : 2' };
  const r15 = validateModel(badInit);
  assert.equal(r15.ok, false);
  assert.deepEqual(codesOf(r15), ['C15']);
  assert.match(r15.errors[0].path, /^resources\[\d+\]\.init\.value$/);

  // C16：窗口缺 refresh / refresh 非法 / 缺 close / 缺 opens / init 不是负哨兵
  for (const [name, mutate, pathRe] of [
    ['缺 refresh', (m) => { delete pickRes(m, '卡卡罗.kkSAUntil').refresh; }, /\.refresh$/],
    ['非法 refresh', (m) => { pickRes(m, '卡卡罗.kkSAUntil').refresh = 'merge'; }, /\.refresh$/],
    ['缺 close', (m) => { delete pickRes(m, '坎特蕾拉.ktlShelUntil').close; }, /\.close$/],
    ['缺 opens[]', (m) => { delete pickRes(m, '坎特蕾拉.ktlShelUntil').opens; }, /\.opens$/],
    ['init 非负哨兵', (m) => { pickRes(m, '卡卡罗.kkSAUntil').init = { mode: 'const', value: 0 }; }, /\.init$/],
  ]) {
    const doc = clone();
    mutate(doc);
    const r = validateModel(doc);
    assert.equal(r.ok, false, `窗口 ${name} 应判红`);
    assert.ok(codesOf(r).includes('C16'), `窗口 ${name} 应命中 C16（实测 ${codesOf(r).join(',')}）`);
    assert.ok(r.errors.some((e) => e.code === 'C16' && pathRe.test(e.path)), `窗口 ${name} 的错误没点名字段`);
  }

  // 还原复绿：以上每一条改坏都只发生在克隆里，原始样例仍是 0 错误。
  assert.equal(validateModel(clone()).ok, true);
});

test('B1d 窗口契约：动态 dur 与 open.fromInit 可用；缺来源 / 常量 init / 无哨兵表达式判红', () => {
  // 正例 1：动态时长（链分档）
  const dyn = clone();
  pickRes(dyn, '卡卡罗.kkSAUntil').opens[0].dur = '(chain >= 4 ? 17 : 10)';
  assert.deepEqual(validateModel(dyn).errors, []);

  // 正例 2：close-only 窗口 —— opens=[] + open.fromInit + 带负数哨兵分支的 init 表达式
  const fromInit = clone();
  const w2 = pickRes(fromInit, '卡卡罗.kkSAUntil');
  w2.opens = [];
  w2.init = { mode: 'expr', value: "axisVal('ktlMist') >= 0 ? axisVal('ktlMist') + 24 : -1" };
  w2.open = { fromInit: true, note: '起点由轴级输入决定' };
  fromInit.stateWrites = fromInit.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
  assert.deepEqual(validateModel(fromInit).errors, []);

  // 反向 1：摘掉哨兵分支 ⇒ C16 点 init.value（没有「未开窗」可判状态）
  const noSentinel = structuredClone(fromInit);
  pickRes(noSentinel, '卡卡罗.kkSAUntil').init = { mode: 'expr', value: "axisVal('ktlMist') + 24" };
  const r2 = validateModel(noSentinel);
  assert.deepEqual(codesOf(r2), ['C16']);
  assert.match(r2.errors[0].path, /\.init\.value$/);

  // 反向 2：常量 init 配 fromInit ⇒ C16 点 init（常量 = 窗永不靠 init 打开）
  const constInit = structuredClone(fromInit);
  pickRes(constInit, '卡卡罗.kkSAUntil').init = { mode: 'const', value: -99 };
  const r3 = validateModel(constInit);
  assert.deepEqual(codesOf(r3), ['C16']);
  assert.match(r3.errors[0].path, /\.init$/);

  // 反向 3：opens=[] 又没写 fromInit ⇒ C16 点 opens（窗口没有开窗来源）
  const noSource = clone();
  pickRes(noSource, '卡卡罗.kkSAUntil').opens = [];
  const r4 = validateModel(noSource);
  assert.deepEqual(codesOf(r4), ['C16']);
  assert.match(r4.errors[0].path, /\.opens$/);
});

test('B1e 窗口契约：open.fromEngine（hook + 来源行 + writes + notModeled）可用；猜桶宽/与 fromInit 并存判红', () => {
  const bridged = clone();
  const w = pickRes(bridged, '卡卡罗.kkSAUntil');
  w.opens = [];
  w.open = {
    fromEngine: {
      hook: '_consumeArm', source: { file: '鸣潮伤害模拟器.html', line: 11803 },
      writes: ['kkSAUntil'], notModeled: ['bucket', 'schedule'],
    },
  };
  bridged.stateWrites = bridged.stateWrites.filter((x) => x.id !== '卡卡罗.kkSAUntil#set1');
  assert.deepEqual(validateModel(bridged).errors, [], 'fromEngine 是合法写法');

  // 反向 1：把「猜」的桶宽/间隔写进桥接 ⇒ C26（不许把猜伪装成已核事实）
  const guessed = structuredClone(bridged);
  pickRes(guessed, '卡卡罗.kkSAUntil').open.fromEngine.bucket = 1;
  pickRes(guessed, '卡卡罗.kkSAUntil').open.fromEngine.interval = 1;
  const rg = validateModel(guessed);
  assert.deepEqual(codesOf(rg), ['C26']);
  assert.ok(rg.errors.every((e) => /不许写 (bucket|interval)/.test(e.message)), JSON.stringify(rg.errors));

  // 反向 2：fromEngine 与 opens[] 同时写 ⇒ C26（已有数据开窗就不再缺来源）
  const both = clone();
  pickRes(both, '卡卡罗.kkSAUntil').open = {
    fromEngine: { hook: '_consumeArm', source: { file: '鸣潮伤害模拟器.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] },
  };
  assert.deepEqual(codesOf(validateModel(both)), ['C26']);

  // 反向 4：source.file 是绝对盘符路径 ⇒ C26（证据必须在仓库内；盘符在运行时拼，不写死绝对路径）
  const driveAbs = structuredClone(bridged);
  pickRes(driveAbs, '卡卡罗.kkSAUntil').open.fromEngine.source.file = ['C', ':/repo/a.html'].join('');
  assert.deepEqual(codesOf(validateModel(driveAbs)), ['C26']);

  // 反向 5：notModeled 留空 ⇒ C26（等于声称引擎那段已全部建模）
  const empty = structuredClone(bridged);
  pickRes(empty, '卡卡罗.kkSAUntil').open.fromEngine.notModeled = [];
  assert.deepEqual(codesOf(validateModel(empty)), ['C26']);

  // 还原复绿
  assert.deepEqual(validateModel(bridged).errors, []);
});

test('B1e 告警：close.cond 只读本资源自身且无时刻判据 ⇒ W_WINDOW_CLOSE_GATE_ONLY（B2 别把它当触发）', () => {
  const doc = clone();
  pickRes(doc, '卡卡罗.kkSAUntil').close = { when: 'cond', cond: 'res.kkSAUntil > 0' };
  const report = validateModel(doc);
  assert.equal(report.ok, true, '只是告警，不判红');
  assert.deepEqual(report.warnCodes, ['W_WINDOW_CLOSE_GATE_ONLY']);
  // 含时刻判据（真到期式）就不告警
  const withTime = clone();
  pickRes(withTime, '卡卡罗.kkSAUntil').close = { when: 'cond', cond: 'res.kkSAUntil >= 0 && t > res.kkSAUntil' };
  assert.deepEqual(validateModel(withTime).warnCodes, []);
});

test('C15 只禁 init 读资源；max / 阈值 / 窗口条件表达式读资源都合法', () => {
  const doc = clone();
  pickRes(doc, '西格莉卡.符文').max = { mode: 'expr', value: 'res.句点 >= 50 ? 4 : 2' };
  // 阈值/线性读者也允许读本角色的其他资源（只有 init 禁止）：这里挂在西格莉卡名下读句点。
  doc.passives.push({
    id: '西格莉卡.符文#pas1', res: '西格莉卡.符文', kind: 'threshold',
    threshold: 'res.句点 >= 50 ? 300 : 150', cmp: '>=', zone: 'dmg', scope: 'self',
    why: '负例：读者读本角色其他资源是合法的',
  });
  pickRes(doc, '坎特蕾拉.ktlShelUntil').close = { when: 'cond', cond: 'res.迷离 === 0' };
  const report = validateModel(doc);
  assert.deepEqual(report.errors, []);
  assert.equal(report.ok, true);
});

test('表达式里的 res.<key> 必须在本角色键集合里（REF）', () => {
  const doc = clone();
  pickRes(doc, '西格莉卡.符文').max = { mode: 'expr', value: 'res.不存在的键 >= 50 ? 4 : 2' };
  const report = validateModel(doc);
  assert.equal(report.ok, false);
  assert.deepEqual(codesOf(report), ['REF']);
  assert.match(report.errors[0].message, /res\.不存在的键/);
});

test('散文字段里的 axisVal 不算读取点（防误报）', () => {
  const doc = clone();
  pickRes(doc, '穗穗.ffx').note = "原文摘录：`axisVal('<key>')` 只是占位，不是读取点";
  pickSrc(doc, '穗穗.ffx#src1').why = '轴级输入写法见 axisVal("ssFfxHit")';
  const report = validateModel(doc);
  assert.deepEqual(report.errors, []);
  const reads = collectAxisReads(doc);
  assert.deepEqual(reads.calls, [], '散文里的 axisVal 被当成读取点了');
  assert.deepEqual(reads.inputs.map((i) => i.key), ['ktlMist', 'ssFfxHit']);
});

test('genWhy 作为旧字段别名可直搬，但与 why 不能同时写', () => {
  const alias = clone();
  alias.resources.find((r) => r.id === '穗穗.ffx').determinism = { gen: 'unknown', genWhy: '原文未给单次量' };
  assert.deepEqual(validateModel(alias).errors, []);

  const both = clone();
  both.resources.find((r) => r.id === '穗穗.ffx').determinism = { gen: 'unknown', why: 'a', genWhy: 'b' };
  const report = validateModel(both);
  assert.deepEqual(codesOf(report), ['SCHEMA']);
  assert.match(report.errors[0].path, /\.determinism$/);
});

test('未知字段（拼错）判红，allowUnknownFields 才放行', () => {
  const doc = clone();
  pickRes(doc, '卡卡罗.残忍').detyerminism = pickRes(doc, '卡卡罗.残忍').determinism;
  delete pickRes(doc, '卡卡罗.残忍').determinism;
  const strict = validateModel(doc);
  assert.equal(strict.ok, false);
  assert.ok(strict.errors.some((e) => e.code === 'SCHEMA' && /未知字段/.test(e.message)));
  const lenient = validateModel(doc, { allowUnknownFields: true });
  assert.ok(lenient.errors.some((e) => e.code === 'SCHEMA' && /缺 determinism/.test(e.message)));
});

test('资源 id 必须等于 <角色>.<键>（迁移不能改名）', () => {
  const doc = clone();
  pickRes(doc, '卡卡罗.残忍').id = '卡卡罗.cruel';
  const report = validateModel(doc);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => e.code === 'SCHEMA' && /id 必须是「<角色>\.<键>」/.test(e.message)));
});

test('告警不是哑的：C7 死资源 / W14 死输入 / W_UI_ENTRY 多主入口 / W_SIG 缺 resVintage', () => {
  // C7：没有 UI 入口、没有来源、没有读者
  const dead = clone();
  dead.resources.push({
    id: '卡卡罗.摆设', chr: '卡卡罗', key: '摆设', label: '摆设', kind: 'count',
    max: { mode: 'const', value: 1 }, init: { mode: 'zero' },
    determinism: { gen: 'known' }, scope: 'self', readers: [], noReaderWhy: '负例：死资源',
  });
  const rDead = validateModel(dead);
  assert.equal(rDead.ok, true, '死资源只告警，不判红');
  assert.deepEqual(rDead.warnCodes, ['C7']);

  // W14：声明了没人读的轴级输入
  const deadInput = clone();
  deadInput.axisInputs.push({ key: 'nobodyReads', type: 'number', def: 0 });
  assert.deepEqual(validateModel(deadInput).warnCodes, ['W14']);

  // W_UI_ENTRY：一条资源两个主入口
  const twoEntries = clone();
  pickRes(twoEntries, '穗穗.ffx').ui = { rowField: 'ffx', resCol: 'ffxCol' };
  assert.deepEqual(validateModel(twoEntries).warnCodes, ['W_UI_ENTRY']);

  // W_SIG：指纹缺 resVintage
  const badSig = clone();
  badSig.anomalies[0].sigKeys = ['skill', 'known', 'actual'];
  assert.deepEqual(validateModel(badSig).warnCodes, ['W_SIG']);

  // W_WINDOW_MAX：哨兵上限太小（把开窗时刻夹掉）
  const smallWin = clone();
  pickRes(smallWin, '卡卡罗.kkSAUntil').max = 500;
  assert.deepEqual(validateModel(smallWin).warnCodes, ['W_WINDOW_MAX']);
});

test('元检查：每条硬规则与每条告警都至少被一条用例真打到（没有写着不判的规则）', () => {
  assert.equal(new Set(HARD_RULES.map((r) => r.code)).size, HARD_RULES.length, 'HARD_RULES 有重复码');
  const hitHard = new Set();
  for (const c of SELFTEST_CASES) {
    const doc = clone();
    if (c.mutate) c.mutate(doc);
    for (const e of validateModel(doc, c.opts || {}).errors) hitHard.add(e.code);
  }
  const unhit = HARD_RULES.map((r) => r.code).filter((code) => !hitHard.has(code));
  assert.deepEqual(unhit, [], `这些硬规则没有任何用例打到：${unhit.join(' / ')}`);

  const hitWarn = new Set([
    ...validateModel((() => {
      const m = clone();
      m.resources.push({
        id: '卡卡罗.摆设', chr: '卡卡罗', key: '摆设', label: '摆设', kind: 'count',
        max: { mode: 'const', value: 1 }, init: { mode: 'zero' },
        determinism: { gen: 'known' }, scope: 'self', readers: [], noReaderWhy: '死资源',
      });
      return m;
    })()).warnings,
    ...validateModel((() => {
      const m = clone();
      m.axisInputs.push({ key: 'nobodyReads', type: 'number', def: 0 });
      return m;
    })()).warnings,
    ...validateModel((() => {
      const m = clone();
      pickRes(m, '穗穗.ffx').ui = { rowField: 'ffx', resCol: 'ffxCol' };
      return m;
    })()).warnings,
    ...validateModel((() => {
      const m = clone();
      m.anomalies[0].sigKeys = ['skill'];
      return m;
    })()).warnings,
    ...validateModel((() => {
      const m = clone();
      pickRes(m, '卡卡罗.kkSAUntil').max = 500;
      return m;
    })()).warnings,
    ...validateModel((() => {
      const m = clone();
      // B1e：close.cond 只读本资源自身且无时刻判据 = 纯存在门
      pickRes(m, '卡卡罗.kkSAUntil').close = { when: 'cond', cond: 'res.kkSAUntil > 0' };
      return m;
    })()).warnings,
  ].map((w) => w.code));
  const unhitWarn = WARN_RULES.map((r) => r.code).filter((code) => !hitWarn.has(code));
  assert.deepEqual(unhitWarn, [], `这些告警没有任何用例打到：${unhitWarn.join(' / ')}`);
});

test('CLI --selftest：退出码 0，JSON 全绿且行数等于用例数', () => {
  const result = spawnSync(process.execPath, [scriptPath, '--selftest', '--json'], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.failed, 0);
  assert.equal(report.total, SELFTEST_CASES.length);
  assert.equal(runSelftest().total, SELFTEST_CASES.length);
});

test('CLI --file：合法模型退出 0、改坏退出 1、文件缺失退出 2（末行可判）', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-res-model-'));
  const lastLine = (out) => out.split(/\r?\n/).filter((l) => l.trim()).pop() || '';
  try {
    const good = path.join(dir, 'model.json');
    fs.writeFileSync(good, JSON.stringify(SAMPLE_MODEL), 'utf8');
    const pass = spawnSync(process.execPath, [scriptPath, '--file', good], { encoding: 'utf8', windowsHide: true });
    assert.equal(pass.status, 0, pass.stdout + pass.stderr);
    assert.match(lastLine(pass.stdout), /^\[resource-model-schema\] PASS .*errors=0 warnings=0$/);

    const broken = path.join(dir, 'broken.json');
    const doc = clone();
    pickRes(doc, '卡卡罗.残忍').determinism = { gen: 'unknown', why: '' };
    fs.writeFileSync(broken, JSON.stringify(doc), 'utf8');
    const fail = spawnSync(process.execPath, [scriptPath, '--file', broken], { encoding: 'utf8', windowsHide: true });
    assert.equal(fail.status, 1);
    assert.ok(fail.stdout.includes('C13'), fail.stdout);
    assert.match(lastLine(fail.stdout), /^\[resource-model-schema\] FAIL .*errors=[1-9]/);

    const missing = spawnSync(process.execPath, [scriptPath, '--file', path.join(dir, 'nope.json')], { encoding: 'utf8', windowsHide: true });
    assert.equal(missing.status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scanResourceRefs 只认 res.<key>，不把 pressure/reset 之类当成资源引用', () => {
  assert.deepEqual(scanResourceRefs('res.句点 >= 50 ? 4 : 2'), ['句点']);
  assert.deepEqual(scanResourceRefs('t < res.kkSAUntil && res.迷离 === 0'), ['kkSAUntil', '迷离']);
  assert.deepEqual(scanResourceRefs('pressure.res + reset'), []);
});