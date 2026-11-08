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
    const rows = [...m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => stripTags(c[2])))
      .filter(r => r.length >= 14 && r[0] !== 'Entry#')
      .map(r => ({
        entry: r[0], lv10: r[5], resonance: num(r[7]), concerto: num(r[8]),
        category: r[12].trim(), subType: r[13].trim(), mult: num(r[5]),
      }));
    tables.set(Number(idm[1]), rows);
  }
  return tables;
}
function loadDB() {
  const g = { window: {} }; g.window = g; vm.createContext(g);
  vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
  return g.DATA_SKILLS_DB;
}
const db = loadDB();
const list = JSON.parse(fs.readFileSync(CACHE + '_list.json', 'utf8'));

function findAppfeng(name, groups) {
  const norm = s => String(s || '').replace(/-/g, '·');
  const cands = list.filter(x => norm(x.name) === norm(name));
  for (const c of cands) {
    const f = CACHE + c.id + '.json';
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!j.skill) continue;
    if (groups && groups.size) {
      const names = new Set(j.skill.map(s => s.name));
      let hit = 0; for (const g of groups) if (names.has(g)) hit++;
      if (hit === 0) continue;
    }
    return { id: c.id, j };
  }
  return null;
}

function scoreTable(hits, rows, cat) {
  const pool = rows.filter(r => r.category === cat && r.mult != null);
  const used = new Set();
  let score = 0;
  for (const h of hits) {
    const r = pool.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
    if (r) { used.add(r); score++; }
  }
  return score;
}

function chooseTable(hits, cat, page, preferredId) {
  let best = null;
  for (const [id, rows] of page) {
    const score = scoreTable(hits, rows, cat);
    if (!best || score > best.score || (score === best.score && id === preferredId && best.id !== preferredId)) {
      best = { id, rows, score };
    }
  }
  return best;
}

function matchHits(hits, rows, allRows, cat) {
  const curCat = rows.filter(r => r.category === cat && r.mult != null);
  const curAll = rows.filter(r => r.mult != null);
  const allCat = allRows.filter(r => r.category === cat && r.mult != null);
  const allAll = allRows.filter(r => r.mult != null);
  const used = new Set();
  const vals = [], warns = [];
  let zeros = 0, cross = 0, crossTable = 0, loose = 0;
  for (const h of hits) {
    // 1) current table, same category, exact
    let row = curCat.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
    // 2) current table, exact (category mismatch, flag)
    if (!row) {
      const r = curAll.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
      if (r) { row = r; cross++; }
    }
    // 3) reuse an exact row from the current table (multi-hit with fewer rows)
    if (!row) {
      const prev = curAll.find(r => Math.abs(r.mult - h) < 0.03);
      if (prev) {
        vals.push(prev.concerto);
        if (prev.concerto === 0) zeros++;
        warns.push('reuse ' + h);
        continue;
      }
    }
    // 4) global same category, exact (cross-table)
    if (!row) {
      const r = allCat.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
      if (r) { row = r; crossTable++; }
    }
    // 5) global any category, exact (cross-table + category)
    if (!row) {
      const r = allAll.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
      if (r) { row = r; crossTable++; cross++; }
    }
    // 6) current table loose
    if (!row) {
      const r = curCat.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.15);
      if (r) { row = r; loose++; }
    }
    // 7) global same category loose
    if (!row) {
      const r = allCat.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.3);
      if (r) { row = r; loose++; crossTable++; }
    }
    if (row) {
      used.add(row);
      if (row.concerto === 0) zeros++;
      vals.push(row.concerto);
    } else {
      vals.push(null); warns.push('miss ' + h);
    }
  }
  return { vals, warns, pool: curAll.length, zeros, cross, crossTable, loose };
}

const out = {};
let totalSkills = 0, matchedSkills = 0, perfect = 0, partial = 0, missing = 0;
const noPage = [];
for (const char of Object.keys(db)) {
  const skills = db[char];
  const groups = new Set(skills.filter(s => s.type === '普攻' || s.type === '重击').map(s => s.group));
  const af = findAppfeng(char, groups);
  if (!af) { noPage.push(char + ' (no appfeng)'); continue; }
  const page = parsePage(af.id);
  if (!page) { noPage.push(char + ' (no wiki page, id ' + af.id + ')'); continue; }
  const allRows = [...page.values()].flat();
  const rec = { id: af.id, skills: {} };
  for (const ws of skills) {
    if (ws.type !== '普攻' && ws.type !== '重击') continue;
    if (!ws.hits || !ws.hits.length || !ws.hits.some(h => h > 0)) continue;
    totalSkills++;
    const sk = af.j.skill.find(s => s.name === ws.group) || af.j.skill.find(s => (s.skillInfo || []).some(e => e.name === ws.name));
    const cat = ws.type === '重击' ? 'Heavy' : 'Basic';
    const chosen = chooseTable(ws.hits, cat, page, sk ? sk.id : null);
    if (!chosen) { missing++; continue; }
    const r = matchHits(ws.hits, chosen.rows, allRows, cat);
    const ok = r.vals.every(v => v != null);
    const any = r.vals.some(v => v != null);
    if (ok) { perfect++; matchedSkills++; }
    else if (any) { partial++; matchedSkills++; }
    else missing++;
    rec.skills[ws.code] = {
      name: ws.name, type: ws.type, hits: ws.hits, concerto: r.vals,
      total: ok ? +r.vals.reduce((a, b) => a + b, 0).toFixed(3) : null,
      warns: r.warns, pool: r.pool, zeros: r.zeros, cross: r.cross,
      crossTable: r.crossTable, loose: r.loose, tableId: chosen.id, tableScore: chosen.score,
    };
  }
  out[char] = rec;
}

fs.writeFileSync(WS + '_tmp/concerto-normal.json', JSON.stringify(out, null, 1), 'utf8');
console.log('chars', Object.keys(out).length, '| normal/heavy skills', totalSkills, '| perfect', perfect, '| partial', partial, '| missing', missing);
console.log('no page:', noPage.length);
console.log(noPage.join('\n'));
console.log('\nper-char:');
for (const [c, r] of Object.entries(out)) {
  const arr = Object.values(r.skills);
  const p = arr.filter(x => x.total != null).length;
  console.log(c, r.id, p + '/' + arr.length);
}
