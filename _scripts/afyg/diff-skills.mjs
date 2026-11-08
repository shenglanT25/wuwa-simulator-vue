/**
 * 技能倍率 / 面板 —— 逐角色 diff
 *
 * 左：我们的 data/角色-面板.js + data/角色-技能.js（appfeng 口径，用户指定权威源）
 * 右：椰果工具箱 API（nanoka）落盘的 _scripts/afyg/nanoka/*.json
 *
 * 口径：他们 "21.58%*4" = 单段 21.58 × 4 段 = 总 86.32；我们的 mult = 总，hits[] = 逐段
 *
 * 匹配分四轮（**全局分配**，避免后面的技能用宽松规则抢走前面该精确匹配的条目）：
 *   ① 完全同名  ② 互相包含  ③ 二元组相似度 ≥0.78 且明显优于次优  ④ 同技能块兜底（延奏/变奏）
 *
 * 用法：node _scripts/afyg/diff-skills.mjs [阈值%，默认0.5]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const NANOKA = path.join(WS, '_scripts', 'afyg', 'nanoka');
const THRESH = Number(process.argv[2] ?? 0.5);

// 声骸技能在他们那边是「声骸」实体；谐度破坏不在 skills.values 里 —— 这两类不参与
const COMPARABLE = new Set(['普攻', '重击', '共鸣技能', '共鸣解放', '变奏', '延奏']);

const g = {};
g.window = g; g.globalThis = g;
const ctx = vm.createContext(g);
for (const f of ['角色-面板.js', '角色-技能.js']) {
  vm.runInContext(fs.readFileSync(path.join(WS, 'data', f), 'utf8'), ctx, { filename: f });
}
const CHAR_DB = g.DATA_CHAR_DB || [];
const SKILLS_DB = g.DATA_SKILLS_DB || {};

const nanoka = {};
for (const f of fs.readdirSync(NANOKA).filter((x) => x.endsWith('.json'))) {
  nanoka[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(NANOKA, f), 'utf8'));
}

const NOISE = ['长按', '短按', '第一段', '第二段', '第三段', '第四段', '第五段', '第一击', '第二击', '第三击', '持续', '伤害'];
const BLOCK_OF = {
  普攻: ['常态攻击'],
  重击: ['共鸣回路', '常态攻击', '共鸣解放'],
  共鸣技能: ['共鸣技能'],
  共鸣解放: ['共鸣解放'],
  变奏: ['变奏技能'],
  延奏: ['延奏技能']
};

const normName = (s) => {
  let t = String(s || '').replace(/\s+/g, '').replace(/[（(].*?[)）]/g, '').replace(/[·・]/g, '');
  for (const w of NOISE) t = t.split(w).join('');
  return t;
};
const bigrams = (s) => {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  if (s.length === 1) out.add(s);
  return out;
};
const dice = (a, b) => {
  const A = bigrams(a), B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return (2 * inter) / (A.size + B.size);
};

function parseRatio(str) {
  if (!str || typeof str !== 'string' || !str.includes('%')) return null;
  let total = 0, count = 0;
  for (const seg of str.split('+')) {
    const m = /^([\d.]+)%(?:\*(\d+))?(?:攻击|防御|生命|生命上限|防御力|最大生命)?$/.exec(seg.trim());
    if (!m) return null;
    total += parseFloat(m[1]) * parseInt(m[2] || '1', 10);
    count += parseInt(m[2] || '1', 10);
  }
  return { total: Math.round(total * 100) / 100, count };
}

// ── 面板 ────────────────────────────────────────────────────
const ourByName = {};
for (const d of CHAR_DB) ourByName[d.k] = d;
const panelRows = [], panelMissing = [];
for (const name of Object.keys(nanoka)) {
  const o = ourByName[name] || ourByName[String(name).replace(/·/g, '-')];
  const n = nanoka[name].lv90BaseStats || {};
  if (!o) { panelMissing.push(name); continue; }
  panelRows.push({ name, atk: [o.atk, n.atk], hp: [o.life, n.hp], def: [o.def, n.def] });
}
const near = (a, b, tol) => Math.abs((Number(a) || 0) - (Number(b) || 0)) <= tol;
const panelDiff = panelRows.filter((r) => !near(r.atk[0], r.atk[1], 1) || !near(r.hp[0], r.hp[1], 1) || !near(r.def[0], r.def[1], 1));

// ── 技能 ────────────────────────────────────────────────────
const skillReport = [], unmatchedList = [];
const method = { exact: 0, contain: 0, fuzzy: 0, block: 0 };
let totSkills = 0, skipped = 0, matched = 0, diffCnt = 0, unmatchedCnt = 0;

for (const name of Object.keys(nanoka)) {
  const ours = SKILLS_DB[name] || SKILLS_DB[String(name).replace(/·/g, '-')];
  if (!ours) continue;

  const theirEntries = [];
  for (const sk of nanoka[name].skills || []) {
    for (const v of sk.values || []) {
      const r = parseRatio(v[1]);
      if (!r) continue;
      if (/减伤|减免|减少|治疗|回复|冷却|持续|消耗|能量|协奏|韧性|抗性|提升|增加|时间/.test(String(v[0]))) continue;
      theirEntries.push({ raw: v[0], key: normName(v[0]), ...r, block: sk.type });
    }
  }

  const list = ours.filter((s) => COMPARABLE.has(s.type));
  skipped += ours.length - list.length;
  totSkills += list.length;

  const assign = new Map();
  const used = new Set();
  const affinity = (ourType, i) => {
    const at = (BLOCK_OF[ourType] || []).indexOf(theirEntries[i].block);
    return at < 0 ? 99 : at;
  };
  const claim = (ourIdx, theirIdx, how) => {
    assign.set(ourIdx, theirIdx);
    used.add(theirIdx);
    method[how]++;
  };

  // ① 完全同名
  list.forEach((s, oi) => {
    const key = normName(s.name);
    if (!key) return;
    let best = -1, bestA = 1e9;
    theirEntries.forEach((e, i) => {
      if (used.has(i) || e.key !== key) return;
      const a = affinity(s.type, i);
      if (a < bestA) { bestA = a; best = i; }
    });
    if (best >= 0) claim(oi, best, 'exact');
  });

  // ② 互相包含
  list.forEach((s, oi) => {
    if (assign.has(oi)) return;
    const key = normName(s.name);
    if (key.length < 3) return;
    let best = -1, bestA = 1e9;
    theirEntries.forEach((e, i) => {
      if (used.has(i) || !e.key) return;
      if (!(e.key.includes(key) || key.includes(e.key))) return;
      const a = affinity(s.type, i);
      if (a < bestA) { bestA = a; best = i; }
    });
    if (best >= 0) claim(oi, best, 'contain');
  });

  // ③ 相似度兜底
  list.forEach((s, oi) => {
    if (assign.has(oi)) return;
    const key = normName(s.name);
    if (key.length < 3) return;
    let best = -1, bestS = 0, second = 0;
    theirEntries.forEach((e, i) => {
      if (used.has(i)) return;
      const sc = dice(key, e.key);
      if (sc > bestS) { second = bestS; bestS = sc; best = i; }
      else if (sc > second) second = sc;
    });
    if (best >= 0 && bestS >= 0.78 && bestS - second >= 0.08) claim(oi, best, 'fuzzy');
  });

  // ④ 同技能块兜底
  list.forEach((s, oi) => {
    if (assign.has(oi)) return;
    const blocks = BLOCK_OF[s.type];
    if (!blocks) return;
    const i = theirEntries.findIndex((e, k) => !used.has(k) && e.block === blocks[0]);
    if (i >= 0) claim(oi, i, 'block');
  });

  const rows = [];
  list.forEach((s, oi) => {
    const ourTotal = Number(s.mult) || 0;
    const ourCount = Array.isArray(s.hits) && s.hits.length ? s.hits.length : 1;
    const ti = assign.get(oi);
    if (ti == null) {
      unmatchedCnt++;
      unmatchedList.push(`${name} / ${s.code} ${s.name} (${s.type}) 我们 ${ourTotal}（${ourCount}段）`);
      return;
    }
    matched++;
    const hit = theirEntries[ti];
    const pct = hit.total ? ((ourTotal - hit.total) / hit.total) * 100 : 0;
    if (Math.abs(pct) > THRESH || (ourCount !== hit.count && Math.abs(pct) > 0.01)) {
      diffCnt++;
      rows.push({ chr: name, code: s.code, name: s.name, type: s.type, ours: ourTotal, oursN: ourCount, theirs: hit.total, theirsN: hit.count, theirName: hit.raw, pct: Math.round(pct * 100) / 100 });
    }
  });
  if (rows.length) skillReport.push({ chr: name, rows });
}

console.log(`=== 面板（${panelRows.length} 角色可比，缺失 ${panelMissing.length}）===`);
console.log(`数值差 >1 的：${panelDiff.length} 个`);
for (const r of panelDiff) {
  console.log(`  ${r.name.padEnd(12)} 攻 ${r.atk[0]} vs ${r.atk[1]} ｜ 生 ${r.hp[0]} vs ${r.hp[1]} ｜ 防 ${r.def[0]} vs ${r.def[1]}`);
}
if (panelMissing.length) console.log('  缺失角色:', panelMissing.join(', '));

console.log(`\n=== 技能（阈值 ${THRESH}%）===`);
console.log(`可比 ${totSkills} ｜ 跳过(声骸/处决) ${skipped} ｜ 匹配 ${matched}（同名${method.exact}/包含${method.contain}/模糊${method.fuzzy}/块${method.block}）｜ 数值差 ${diffCnt} ｜ 未匹配 ${unmatchedCnt}`);
skillReport.sort((a, b) => b.rows.length - a.rows.length);
for (const blk of skillReport.slice(0, 25)) {
  console.log(`\n  [${blk.chr}] ${blk.rows.length} 条`);
  for (const r of blk.rows.slice(0, 8)) {
    console.log(`    ${r.code.padEnd(5)} ${r.name.padEnd(20)} 我们 ${String(r.ours).padStart(8)}(${r.oursN}段) vs 他们 ${String(r.theirs).padStart(8)}(${r.theirsN}段) ${r.pct > 0 ? '+' : ''}${r.pct}%  ← ${r.theirName}`);
  }
}

fs.writeFileSync(
  path.join(WS, '_scripts', 'afyg', 'report-skill-diff.json'),
  JSON.stringify({ panel: panelRows, panelDiff, panelMissing, skills: skillReport, unmatched: unmatchedList, method, stats: { totSkills, skipped, matched, diffCnt, unmatchedCnt } }, null, 1),
  'utf8'
);
console.log('\n明细 → _scripts/afyg/report-skill-diff.json');
