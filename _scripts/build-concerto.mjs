import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const CACHE = WS + '_scripts/_appfeng-cache/';
const WW = WS + '_tmp/wutheringwiki/';

function stripTags(s) {
  return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}
function num(s) {
  const m = /([\d.]+)/.exec(String(s || ''));
  return m ? parseFloat(m[1]) : null;
}
function parseHits(s) {
  const str = String(s || '');
  const out = [];
  for (const frag of str.split('+')) {
    const m = /^\s*([\d.]+)%(?:\s*\*\s*(\d+))?\s*$/.exec(frag);
    if (!m) return null;
    const v = parseFloat(m[1]);
    const n = m[2] ? parseInt(m[2], 10) : 1;
    for (let i = 0; i < n; i++) out.push(+v.toFixed(2));
  }
  return out.length ? out : null;
}
function parsePage(id) {
  const file = WW + id + '.html';
  if (!fs.existsSync(file)) return null;
  const clean = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const tables = new Map();
  const re = /<table class="damage-attribs">([\s\S]*?)<\/table>/g;
  let m;
  while ((m = re.exec(clean))) {
    const before = clean.slice(Math.max(0, m.index - 600), m.index);
    const idm = before.match(/toggle-(\d+)/);
    if (!idm) continue;
    const skillId = Number(idm[1]);
    const rows = [...m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => stripTags(c[2])))
      .filter(r => r.length >= 14 && r[0] !== 'Entry#')
      .map(r => ({
        entry: r[0],
        element: r[1],
        damageType: r[2],
        base: r[3],
        lv1: r[4],
        lv10: r[5],
        bonus: r[6],
        resonance: num(r[7]),
        concerto: num(r[8]),
        hardness: num(r[9]),
        toughness: num(r[10]),
        coordinated: r[11],
        category: r[12].trim(),
        subType: r[13].trim(),
        mult: parseHits(r[5]) ? parseHits(r[5]).reduce((a, b) => a + b, 0) : num(r[5]),
      }));
    tables.set(skillId, rows);
  }
  return tables;
}

function loadDB() {
  const g = { window: {} };
  g.window = g;
  vm.createContext(g);
  vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
  return g.DATA_SKILLS_DB;
}

const db = loadDB();
const list = JSON.parse(fs.readFileSync(CACHE + '_list.json', 'utf8'));

function findAppfeng(name) {
  const cands = list.filter(x => x.name === name);
  for (const c of cands) {
    const f = CACHE + c.id + '.json';
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (j.skill && j.skill.length) return { id: c.id, j };
  }
  return null;
}

const TYPE_MAP = {
  '普攻': 'Basic',
  '重击': 'Heavy',
  '共鸣技能': 'Skill',
  '共鸣解放': 'Liberation',
  '变奏': 'Intro',
  '延奏': 'Outro',
  '共鸣回路': 'Forte',
  '谐度破坏': 'Forte',
};

function matchSkill(ws, sk, rows) {
  const cat = TYPE_MAP[ws.type] || null;
  const pool = rows.filter(r => r.damageType === 'Damage' && (r.concerto > 0));
  const catPool = cat ? pool.filter(r => r.category === cat) : pool;
  const usePool = catPool.length ? catPool : pool;
  const entry = (sk.skillInfo || []).find(e => e.name === ws.name);
  const hits = entry ? (parseHits(entry.array?.[9]) || ws.hits) : ws.hits;
  const used = new Set();
  const vals = [];
  const warns = [];
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    let idx = usePool.findIndex((r, j) => !used.has(j) && Math.abs((r.mult || 0) - h) < 0.02);
    if (idx < 0) idx = usePool.findIndex((r, j) => !used.has(j) && Math.abs((r.mult || 0) - h) < 0.08);
    if (idx >= 0) { used.add(idx); vals.push(usePool[idx].concerto); }
    else {
      // reuse a previously matched row with the same multiplier
      const prev = usePool.find(r => Math.abs((r.mult || 0) - h) < 0.02);
      if (prev) { vals.push(prev.concerto); warns.push('reuse ' + h); }
      else { vals.push(null); warns.push('no row ' + h); }
    }
  }
  const total = vals.every(v => v != null) ? +vals.reduce((a, b) => a + b, 0).toFixed(3) : null;
  return { hits, vals, total, warns, entry: !!entry, pool: usePool.length };
}

const charName = process.argv[2] || '守岸人';
const af = findAppfeng(charName);
if (!af) { console.log('no appfeng', charName); process.exit(0); }
const page = parsePage(af.id);
if (!page) { console.log('no wiki page', charName, af.id); process.exit(0); }
console.log('char', charName, 'appfeng', af.id, 'tables', page.size);
for (const ws of db[charName]) {
  // find appfeng skill by group or name match
  let sk = af.j.skill.find(s => s.name === ws.group);
  if (!sk) sk = af.j.skill.find(s => (s.skillInfo || []).some(e => e.name === ws.name));
  if (!sk) { console.log(ws.code, ws.name, '| no appfeng skill', ws.group); continue; }
  const rows = page.get(sk.id) || [];
  const r = matchSkill(ws, sk, rows);
  console.log(ws.code.padEnd(5), ws.type.padEnd(4), ws.name.padEnd(18), 'hits', JSON.stringify(r.hits), '=>', JSON.stringify(r.vals), 'total', r.total, '| pool', r.pool, r.warns.length ? '| ' + r.warns.join(',') : '');
}
