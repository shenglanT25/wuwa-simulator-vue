#!/usr/bin/env node
// 技能分段 · 视频帧表解析管线 —— 第 3 步：合成段表 fixture（**测试专用，永不进生产数据**）
//
// 用法：
//   node _scripts/segments/make-fixture.mjs            # 生成 + 逐个校验
//   node _scripts/segments/make-fixture.mjs --check    # 只校验已存在的 fixture（不写文件）
//
// 产物：_scripts/segments/fixtures/<角色>.<code>.json（4 个技能）
//   绯雪 r11（2 段）· 千咲 r21（2 段）· 赞妮 z13（2 段）· 坎特蕾拉 变11（4 段，coopSegments [0,1,2]）
//
// 为什么要有 fixture：生产帧表还没校准（`data\角色-技能.js` 里四个技能都是 `pending-video` 全 0 占位），
// 但阶段 2/3 的段执行与倍率测试必须有「合法帧位」的输入。于是造合成段表，并把「合成」写进文件本身
// （`_fixture:true` + `source:"test-fixture: synthesized, NOT measured"` + `note`），让任何人一眼看出它不是实测。
//
// 校验口径 = `_scripts/schema-check.mjs` 的 S5（114 §2.1 C1~C10），并额外做两条 fixture 专属检查：
//   ① 不许夹带倍率（`mult`/`multExpr`/`resBinding`/`segmentAddOnce`/`hits[]`）——倍率真源只有 hits[]；
//   ② 与生产数据交叉核对（`hits.length`、`coopSegments`）——只读 `data/角色-技能.js`，不写。
//
// 帧位是**合成值**：它们只保证 schema 合法（可读、可执行、可判红），不代表任何真实视频测量。

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '..', '..');
const OUT_DIR = path.join(HERE, 'fixtures');

const SEG_KEYS = ['fps', 'status', 'calibrated', 'steps', 'endFrame', 'source', 'note'];
const SEG_STEP_KEYS = ['id', 'name', 'hit', 'startFrame', 'damageFrame', 'endFrame', 'cancelFromFrame', 'cancelToFrame'];
const SEG_FRAME_KEYS = ['startFrame', 'damageFrame', 'endFrame', 'cancelFromFrame', 'cancelToFrame'];
const FORBIDDEN_KEYS = ['mult', 'multExpr', 'resBinding', 'segmentAddOnce', 'hits', 'ratio', 'damage', 'coopSegmentsInSteps'];
const FIXTURE_SOURCE = 'test-fixture: synthesized, NOT measured';

// ---- 合成帧位（60fps 整数帧；每段：起手 → 伤害 → 动作末 → 取消窗起点 → 取消窗终点）----
// 4 个技能的形态不同（共鸣解放 2 段 / 重击 2 段 / 变奏 4 段），帧长按技能手感取值，纯合成、无实测依据。
const DEFS = [
  {
    character: '绯雪', code: 'r11', coopSegments: [],
    steps: [
      { id: 's1', name: '第一段·归刃起手', hit: 0, startFrame: 0, damageFrame: 14, endFrame: 34, cancelFromFrame: 26, cancelToFrame: 34 },
      { id: 's2', name: '第二段·归刃落下', hit: 1, startFrame: 40, damageFrame: 58, endFrame: 110, cancelFromFrame: 96, cancelToFrame: 110 },
    ],
    endFrame: 118,
    note: '合成：起手 0~14 帧、落地 14，第二段 40 帧起手、58 帧落地、110 帧收招（合成值，与真实视频无关）',
  },
  {
    character: '千咲', code: 'r21', coopSegments: [],
    steps: [
      { id: 's1', name: '第一段·锯环切入', hit: 0, startFrame: 0, damageFrame: 22, endFrame: 52, cancelFromFrame: 44, cancelToFrame: 52 },
      { id: 's2', name: '第二段·终结', hit: 1, startFrame: 60, damageFrame: 78, endFrame: 132, cancelFromFrame: 120, cancelToFrame: 132 },
    ],
    endFrame: 140,
    note: '合成：两段 22/78 帧落地、132 帧收招，取消窗各取末 8~12 帧（合成值，与真实视频无关）',
  },
  {
    character: '赞妮', code: 'z13', coopSegments: [],
    steps: [
      { id: 's1', name: '第一刀', hit: 0, startFrame: 0, damageFrame: 18, endFrame: 40, cancelFromFrame: 34, cancelToFrame: 40 },
      { id: 's2', name: '第二刀·终夜', hit: 1, startFrame: 46, damageFrame: 66, endFrame: 118, cancelFromFrame: 104, cancelToFrame: 118 },
    ],
    endFrame: 126,
    note: '合成：重击两刀 18/66 帧落地、118 帧收招（合成值，与真实视频无关）',
  },
  {
    character: '坎特蕾拉', code: '变11', coopSegments: [0, 1, 2], // 协同只标在前 3 段
    steps: [
      { id: 's1', name: '第一段·逐浪', hit: 0, startFrame: 0, damageFrame: 8, endFrame: 20, cancelFromFrame: 14, cancelToFrame: 20 },
      { id: 's2', name: '第二段·逐浪', hit: 1, startFrame: 24, damageFrame: 30, endFrame: 44, cancelFromFrame: 38, cancelToFrame: 44 },
      { id: 's3', name: '第三段·逐浪', hit: 2, startFrame: 48, damageFrame: 54, endFrame: 68, cancelFromFrame: 62, cancelToFrame: 68 },
      { id: 's4', name: '第四段·收浪', hit: 3, startFrame: 72, damageFrame: 92, endFrame: 112, cancelFromFrame: 104, cancelToFrame: 112 },
    ],
    endFrame: 120,
    note: '合成：变奏 4 段（前 3 段协同）落地帧 8/30/54/92、112 帧收招（合成值，与真实视频无关）',
  },
];

function loadProductionDB() {
  const file = path.join(WS, 'data', '角色-技能.js');
  if (!fs.existsSync(file)) return null;
  try {
    const g = { window: {} }; g.window = g; vm.createContext(g);
    vm.runInContext(fs.readFileSync(file, 'utf8'), g, { filename: 'data/角色-技能.js' });
    return g.DATA_SKILLS_DB || null;
  } catch (e) {
    console.error(`[make-fixture] 注意：读不动生产数据（${e.message}），跳过交叉核对`);
    return null;
  }
}

function buildFixture(def, db) {
  let skillName = null;
  const skill = db && db[def.character] ? db[def.character].find(s => s.code === def.code) : null;
  if (skill) skillName = skill.name || null;
  return {
    _fixture: true,
    source: FIXTURE_SOURCE,
    note: `仅用于测试，永不写入 data/角色-技能.js；${def.note}。校验口径 = schema-check S5 / 114 §2.1 C1~C10。`,
    character: def.character,
    code: def.code,
    skillName,
    hitsCount: def.steps.length, // = 生产数据该技能 hits[] 的长度（交叉核对见下）
    coopSegments: def.coopSegments.slice(),
    segments: {
      fps: 60,
      status: 'video',
      calibrated: true,
      steps: def.steps.map(s => ({ ...s })),
      endFrame: def.endFrame,
      source: FIXTURE_SOURCE,
      note: `${def.note}；合成段表只供测试（fixture），不是实测帧位，不得据此改生产数据`,
    },
  };
}

function walkKeys(obj, trail, hit) {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) { obj.forEach((v, i) => walkKeys(v, `${trail}[${i}]`, hit)); return; }
  for (const [k, v] of Object.entries(obj)) {
    hit(k, `${trail}.${k}`);
    walkKeys(v, `${trail}.${k}`, hit);
  }
}

// 校验一份 fixture。返回 { errors: string[], info: {} }；口径对齐 schema-check S5。
function validate(fx, db) {
  const err = [];
  const E = m => err.push(m);
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

  // —— fixture 身份（必须在文件里明写「我是合成的」）——
  if (fx._fixture !== true) E('缺 "_fixture": true');
  if (typeof fx.source !== 'string' || !fx.source.startsWith('test-fixture:')) E(`source 必须是以 "test-fixture:" 开头的字符串（现为 ${JSON.stringify(fx.source)}）`);
  if (typeof fx.source === 'string' && !/NOT measured/i.test(fx.source)) E('source 必须写明 "NOT measured"');
  if (typeof fx.note !== 'string' || !fx.note.trim()) E('note 必须是非空字符串');
  if (typeof fx.note === 'string' && !/永不写入 data\/角色-技能\.js|仅用于测试/.test(fx.note)) E('note 必须写明「仅用于测试，永不写入 data/角色-技能.js」');
  if (typeof fx.character !== 'string' || !fx.character) E('缺 character');
  if (typeof fx.code !== 'string' || !fx.code) E('缺 code');

  // —— 不许夹带倍率（倍率真源只有 hits[]）——
  walkKeys(fx, 'fixture', (k, where) => {
    if (FORBIDDEN_KEYS.includes(k)) E(`${where} 是禁止字段（段表不得携带倍率/命中列表，倍率真源只有 hits[]）`);
  });

  const sg = fx.segments;
  if (!isObj(sg)) { E('缺 segments 对象'); return { errors: err, info: {} }; }
  for (const k of Object.keys(sg)) if (!SEG_KEYS.includes(k)) E(`segments 有未知键 "${k}"（可用：${SEG_KEYS.join(' / ')}）`);

  // —— C3 帧率 / status / calibrated / C9 来源 ——
  if (Number(sg.fps) !== 60) E(`segments.fps=${sg.fps} —— 只允许 60`);
  if (sg.status !== 'video') E(`segments.status="${sg.status}" —— fixture 必须是 "video"（合法帧位，不是占位）`);
  if (sg.calibrated !== true) E('segments.calibrated 必须为 true');
  if (!String(sg.source || '').trim()) E('segments.source 不能为空');
  if (!String(sg.note || '').trim()) E('segments.note 不能为空');

  const steps = Array.isArray(sg.steps) ? sg.steps : null;
  if (!steps || !steps.length) { E('segments.steps 必须是非空数组'); return { errors: err, info: {} }; }

  // —— C1 段数 = hits 条数 ——
  if (!Number.isInteger(fx.hitsCount)) E('缺 hitsCount（整数，= 生产数据该技能 hits[] 长度）');
  else if (steps.length !== fx.hitsCount) E(`C1: steps.length=${steps.length} ≠ hitsCount=${fx.hitsCount}`);

  const seenHit = new Set(), seenId = new Set();
  let prevDmg = -Infinity, prevEnd = -Infinity, maxCancelTo = 0;

  for (const [si, st] of steps.entries()) {
    const t = `steps[${si}]`;
    if (!isObj(st)) { E(`${t} 必须是对象`); continue; }
    for (const k of Object.keys(st)) if (!SEG_STEP_KEYS.includes(k)) E(`${t} 有未知键 "${k}"（可用：${SEG_STEP_KEYS.join(' / ')}）`);
    // C2 hit 排列
    const h = Number(st.hit);
    if (!Number.isInteger(h)) E(`${t}.hit=${st.hit} 必须是整数`);
    else if (h < 0 || h >= steps.length) E(`${t}.hit=${h} 越界（0..${steps.length - 1}）`);
    else if (seenHit.has(h)) E(`${t}.hit=${h} 重复（必须构成 0..${steps.length - 1} 的排列）`);
    else seenHit.add(h);
    // id / name
    const id = String(st.id || '');
    if (!/^s[1-9][0-9]*$/.test(id)) E(`${t}.id="${st.id}" 必须匹配 ^s[1-9][0-9]*$`);
    else if (seenId.has(id)) E(`${t}.id="${id}" 段内重复`);
    else seenId.add(id);
    if (!String(st.name || '').trim()) E(`${t}.name 不能为空`);
    // C3 帧位非负整数
    let badFrame = false;
    for (const fk of SEG_FRAME_KEYS) {
      const v = Number(st[fk]);
      if (!Number.isInteger(v) || v < 0) { E(`${t}.${fk}=${st[fk]} 必须是非负整数帧`); badFrame = true; }
    }
    if (badFrame) continue;
    const sf = Number(st.startFrame), df = Number(st.damageFrame), ef = Number(st.endFrame);
    const cf = Number(st.cancelFromFrame), ct = Number(st.cancelToFrame);
    // C4 段内时序
    if (!(sf <= df && df <= ef)) E(`C4: ${t} 帧位倒挂（要 ${sf} ≤ ${df} ≤ ${ef}）`);
    // C5 取消窗
    if (!(cf >= df)) E(`C5: ${t}.cancelFromFrame(${cf}) 必须 ≥ damageFrame(${df})`);
    if (!(ct >= cf)) E(`C5: ${t}.cancelToFrame(${ct}) 必须 ≥ cancelFromFrame(${cf})`);
    if (!(ct <= ef)) E(`C5: ${t}.cancelToFrame(${ct}) 必须 ≤ 本段 endFrame(${ef})`);
    // C6 伤害帧严格递增 + 段不重叠
    if (!(df > prevDmg)) E(`C6: ${t}.damageFrame(${df}) 必须严格大于上一段(${prevDmg})`);
    if (si > 0 && !(prevEnd <= sf)) E(`C6: ${t}.startFrame(${sf}) 与上一段 endFrame(${prevEnd}) 重叠`);
    // 非零占位（fixture 不许是 pending 那套全 0）
    if (df === 0 || ef === 0) E(`${t} 帧位为 0 —— fixture 必须是合成实测形态，不是 pending 占位`);
    prevDmg = df; prevEnd = ef; maxCancelTo = Math.max(maxCancelTo, ct);
  }
  if (seenHit.size !== steps.length) E(`C2: hit 未构成完整排列（覆盖 ${seenHit.size}/${steps.length}）`);

  // C7 动作尾部
  if (!(Number(sg.endFrame) >= maxCancelTo)) E(`C7: segments.endFrame(${sg.endFrame}) 必须 ≥ max(cancelToFrame)=${maxCancelTo}`);

  // C10 协同段必须被段表覆盖
  const coop = Array.isArray(fx.coopSegments) ? fx.coopSegments : [];
  if (fx.coopSegments !== undefined && !Array.isArray(fx.coopSegments)) E('coopSegments 必须是数组');
  for (const c of coop) {
    if (!Number.isInteger(Number(c))) E(`coopSegments 含非整数 ${JSON.stringify(c)}`);
    else if (!seenHit.has(Number(c))) E(`C10: coopSegments 含 ${c}，但 steps[].hit 里没有这一段`);
  }

  // —— 与生产数据交叉核对（只读）——
  const info = { steps: steps.length, endFrame: sg.endFrame, hits: fx.hitsCount, coop: coop.length ? coop.join(',') : '-', dataCheck: 'skipped(无 data)' };
  if (db) {
    const arr = db[fx.character];
    const skill = arr ? arr.find(s => s.code === fx.code) : null;
    if (!skill) { info.dataCheck = 'MISSING'; E(`生产数据里找不到 ${fx.character}.${fx.code}（fixture 名字对不上真技能）`); }
    else {
      const hits = Array.isArray(skill.hits) ? skill.hits : [];
      const dataCoop = Array.isArray(skill.coopSegments) ? skill.coopSegments : [];
      if (hits.length !== steps.length) E(`生产数据 ${fx.character}.${fx.code} 的 hits.length=${hits.length}，fixture steps=${steps.length} 对不上`);
      if (dataCoop.join(',') !== coop.join(',')) E(`生产数据 coopSegments=[${dataCoop.join(',')}]，fixture=[${coop.join(',')}] 对不上`);
      info.dataCheck = `ok(hits=${hits.length},coop=[${dataCoop.join(',')}]${skill.segments ? ',prod=' + skill.segments.status : ''})`;
    }
  }
  return { errors: err, info };
}

function main() {
  const argv = process.argv.slice(2);
  const checkOnly = argv.includes('--check');
  const db = loadProductionDB();

  // 可选：直接校验任意一份段表文件（用于反向自证 / 下游校验）
  const cfIdx = argv.indexOf('--check-file');
  if (cfIdx >= 0) {
    let bad = 0;
    const files = argv.slice(cfIdx + 1).filter(a => !a.startsWith('--'));
    if (!files.length) { console.error('[make-fixture] --check-file 后面要跟文件路径'); process.exit(2); }
    for (const f of files) {
      let fx;
      try { fx = JSON.parse(fs.readFileSync(f, 'utf8')); }
      catch (e) { console.log(`FAIL ${f}`); console.log(`      - 读不出 JSON：${e.message}`); bad++; continue; }
      const { errors, info } = validate(fx, db);
      if (errors.length) {
        bad++;
        console.log(`FAIL ${f}`);
        for (const e of errors) console.log(`      - ${e}`);
      } else {
        console.log(`PASS ${f}  steps=${info.steps} endFrame=${info.endFrame} hits=${info.hits} coop=${info.coop} data=${info.dataCheck}`);
      }
    }
    console.log(`[make-fixture] 校验 ${files.length} 份文件：PASS ${files.length - bad} / FAIL ${bad}`);
    if (bad) process.exit(1);
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const results = [];
  for (const def of DEFS) {
    const fx = buildFixture(def, db);
    const file = path.join(OUT_DIR, `${def.character}.${def.code}.json`);
    if (!checkOnly) fs.writeFileSync(file, JSON.stringify(fx, null, 1) + '\n', 'utf8');
    const plain = checkOnly ? JSON.parse(fs.readFileSync(file, 'utf8')) : fx;
    const { errors, info } = validate(plain, db);
    results.push({ file, errors, info });
  }

  let bad = 0;
  for (const r of results) {
    const rel = path.relative(WS, r.file);
    if (r.errors.length) {
      bad++;
      console.log(`FAIL ${rel}`);
      for (const e of r.errors) console.log(`      - ${e}`);
    } else {
      const i = r.info;
      console.log(`PASS ${rel}  steps=${i.steps} endFrame=${i.endFrame} hits=${i.hits} coop=${i.coop} data=${i.dataCheck}`);
    }
  }
  console.log(`[make-fixture] ${checkOnly ? '校验' : '生成+校验'} ${results.length} 份 fixture：PASS ${results.length - bad} / FAIL ${bad}`);
  if (bad) process.exit(1);
}

main();