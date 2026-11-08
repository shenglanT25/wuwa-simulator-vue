import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const CACHE = WS + '_scripts/_appfeng-cache/';
const WW = WS + '_tmp/wutheringwiki/';

function stripTags(s) { return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(); }
function num(s) { const m = /([\d.]+)/.exec(String(s || '')); return m ? parseFloat(m[1]) : null; }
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
      .map(r => ({ mult: num(r[5]), category: r[12].trim() }));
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
function findAppfeng(name) {
  const n = s => String(s || '').replace(/-/g, '·');
  for (const c of list.filter(x => n(x.name) === n(name))) {
    const f = CACHE + c.id + '.json';
    if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.skill) return { id: c.id, j }; }
  }
  return null;
}
function scoreTable(hits, rows, cat) {
  const pool = rows.filter(r => r.category === cat && r.mult != null);
  const used = new Set(); let score = 0;
  for (const h of hits) {
    const r = pool.find(r => !used.has(r) && Math.abs(r.mult - h) < 0.03);
    if (r) { used.add(r); score++; }
  }
  return score;
}
function chooseTable(hits, cat, page, preferred) {
  let best = null;
  for (const [id, rows] of page) {
    const score = scoreTable(hits, rows, cat);
    if (!best || score > best.score || (score === best.score && id === preferred && best.id !== preferred)) best = { id, rows, score };
  }
  return best;
}

const proposals = [];
let single = 0, coveredChars = 0;
for (const char of Object.keys(db)) {
  const af = findAppfeng(char);
  if (!af) continue;
  const page = parsePage(af.id);
  if (!page) continue;
  coveredChars++;
  for (const ws of db[char]) {
    if (ws.type !== '普攻' && ws.type !== '重击') continue;
    if (!ws.hits || ws.hits.length !== 1) continue;
    single++;
    const cat = ws.type === '重击' ? 'Heavy' : 'Basic';
    const sk = af.j.skill.find(s => s.name === ws.group) || af.j.skill.find(s => (s.skillInfo || []).some(e => e.name === ws.name));
    const chosen = chooseTable(ws.hits, cat, page, sk ? sk.id : null);
    if (!chosen) continue;
    const rows = chosen.rows.filter(r => r.category === cat && r.mult != null);
    // try to find a subset of rows (in order) summing to the single value, 2..8 rows
    const target = ws.hits[0];
    for (let i = 0; i < rows.length; i++) {
      let sum = 0;
      for (let j = i; j < rows.length && j < i + 8; j++) {
        sum += rows[j].mult;
        if (Math.abs(sum - target) < 0.15 && j > i) {
          const vals = rows.slice(i, j + 1).map(r => +r.mult.toFixed(2));
          if (new Set(vals).size >= 2) proposals.push({ char, code: ws.code, name: ws.name, type: ws.type, target, vals, table: chosen.id });
          break;
        }
        if (sum > target + 0.15) break;
      }
    }
  }
}
console.log('covered chars', coveredChars, 'single-hit skills', single, 'proposals', proposals.length);
for (const p of proposals.slice(0, 40)) console.log(JSON.stringify(p));
