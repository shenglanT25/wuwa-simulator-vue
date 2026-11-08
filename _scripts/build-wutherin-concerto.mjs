import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const CACHE = WS + '_scripts/_appfeng-cache/';
const WI = WS + '_tmp/wutherin/';

function toLines(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<\/(p|div|span|h\d|li|tr|td|th)>/g, '\n')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
  return text.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function num(s) { const m = /([\d.]+)/.exec(String(s || '')); return m ? parseFloat(m[1]) : null; }
function norm(s) { return String(s || '').replace(/\s+/g, '').replace(/[·・\-—－]/g, '-').replace(/伤害$/, ''); }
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
function loadDB() {
  const g = { window: {} }; g.window = g; vm.createContext(g);
  vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
  return g.DATA_SKILLS_DB;
}
const db = loadDB();
const list = JSON.parse(fs.readFileSync(CACHE + '_list.json', 'utf8'));

function findAppfeng(name) {
  const n = s => String(s || '').replace(/-/g, '·');
  const cands = list.filter(x => n(x.name) === n(name));
  for (const c of cands) {
    const f = CACHE + c.id + '.json';
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (j.skill && j.skill.length) return { id: c.id, j };
  }
  return null;
}

function parseChar(char, id) {
  const j = JSON.parse(fs.readFileSync(CACHE + id + '.json', 'utf8'));
  const entries = [];
  for (const sk of j.skill) {
    for (const si of (sk.skillInfo || [])) {
      const lv10 = si.array?.[9] || si.array?.[0] || '';
      entries.push({ id: sk.id, group: sk.name, type: sk.type, name: si.name, lv10, total: parseHits(lv10)?.reduce((a, b) => a + b, 0) ?? num(lv10) });
    }
  }
  const isNoise = e => /回复协奏能量|治疗|护盾|冷却|消耗|耐力|持续时间|上限/.test(e.name);
  const html = fs.readFileSync(WI + id + '.html', 'utf8');
  const lines = toLines(html);
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.includes('回复协奏能量')) continue;
    const value = num(lines[i + 1]);
    if (!isFinite(value)) continue;
    const prefix = line.replace(/回复协奏能量/g, '').trim();
    let cands = [];
    if (prefix) {
      cands = entries.filter(e => !isNoise(e) && (norm(e.name) === norm(prefix) || norm(e.name) === norm(prefix + '伤害') || norm(e.name).includes(norm(prefix))));
    } else {
      let pctLine = null;
      for (let k = i - 1; k >= Math.max(0, i - 40); k--) {
        if (lines[k] === '技能伤害') { pctLine = lines[k + 1] || null; break; }
      }
      if (!pctLine) {
        for (let k = i - 1; k >= Math.max(0, i - 40); k--) {
          if (lines[k].includes('%') && !lines[k].includes('回复协奏能量')) { pctLine = lines[k]; break; }
        }
      }
      if (pctLine) {
        cands = entries.filter(e => !isNoise(e) && norm(e.lv10) === norm(pctLine));
        if (!cands.length) {
          const p = parseHits(pctLine) || (num(pctLine) != null ? [num(pctLine)] : null);
          if (p) {
            const total = +p.reduce((a, b) => a + b, 0).toFixed(2);
            cands = entries.filter(e => !isNoise(e) && e.total != null && Math.abs(e.total - total) < 0.02);
          }
        }
      }
    }
    for (const c of cands) found.push({ group: c.group, type: c.type, entry: c.name, value, lv10: c.lv10 });
  }
  return found;
}

function mapToWorkspace(char, f) {
  const arr = db[char] || [];
  const g = norm(f.group), nm = norm(f.entry);
  let cands = arr.filter(s => norm(s.group) === g && (norm(s.name) === nm || norm(s.name) === nm + '伤害' || nm.startsWith(norm(s.name))));
  if (!cands.length) cands = arr.filter(s => norm(s.name) === nm);
  if (!cands.length) cands = arr.filter(s => norm(s.group) === g);
  if (!cands.length) return null;
  const typeMap = { '共鸣技能': '共鸣技能', '共鸣解放': '共鸣解放', '变奏技能': '变奏', '共鸣回路': '共鸣回路', '常态攻击': '普攻' };
  const want = typeMap[f.type];
  const byType = cands.filter(s => s.type === want);
  const pick = (byType.length ? byType : cands)[0];
  return pick;
}

const out = {};
const summary = { chars: 0, pages: 0, found: 0, mapped: 0, add: 0, replace: 0, keep: 0, unmapped: 0 };
const unmapped = [];
for (const char of Object.keys(db)) {
  const af = findAppfeng(char);
  if (!af) continue;
  if (!fs.existsSync(WI + af.id + '.html')) continue;
  summary.pages++;
  const found = parseChar(char, af.id);
  if (!found.length) continue;
  summary.chars++;
  const rec = { id: af.id, skills: {} };
  for (const f of found) {
    summary.found++;
    const ws = mapToWorkspace(char, f);
    if (!ws) { summary.unmapped++; unmapped.push({ char, ...f }); continue; }
    summary.mapped++;
    const old = ws.energy && ws.energy.concerto != null ? ws.energy.concerto : null;
    const action = old == null ? 'add' : (Math.abs(old - f.value) < 0.011 ? 'keep' : 'replace');
    summary[action]++;
    if (!rec.skills[ws.code]) rec.skills[ws.code] = { name: ws.name, type: ws.type, group: ws.group, old, new: f.value, action, source: f.group + '/' + f.entry };
  }
  out[char] = rec;
}
fs.writeFileSync(WS + '_tmp/wutherin-concerto.json', JSON.stringify({ summary, unmapped, chars: out }, null, 1), 'utf8');
console.log(summary);
console.log('unmapped sample:', JSON.stringify(unmapped.slice(0, 10)));
console.log('chars', Object.keys(out).length);
for (const [c, r] of Object.entries(out)) {
  const a = Object.values(r.skills);
  console.log(c, r.id, 'skills', a.length, 'add', a.filter(x => x.action === 'add').length, 'replace', a.filter(x => x.action === 'replace').length, 'keep', a.filter(x => x.action === 'keep').length);
}
