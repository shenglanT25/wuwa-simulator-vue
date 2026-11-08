import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const WW = WS + '_tmp/wutheringwiki/';
const report = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));

function stripTags(s) { return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(); }
function num(s) { const m = /([\d.]+)/.exec(String(s || '')); return m ? parseFloat(m[1]) : null; }
function parsePage(id) {
  const file = WW + id + '.html';
  if (!fs.existsSync(file)) return null;
  const clean = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const tables = [];
  const re = /<table class="damage-attribs">([\s\S]*?)<\/table>/g;
  let m;
  while ((m = re.exec(clean))) {
    const before = clean.slice(Math.max(0, m.index - 600), m.index);
    const idm = before.match(/toggle-(\d+)/);
    if (!idm) continue;
    const rows = [...m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => stripTags(c[2])))
      .filter(r => r.length >= 14 && r[0] !== 'Entry#')
      .map(r => ({ entry: r[0], lv10: r[5], concerto: num(r[8]), resonance: num(r[7]), category: r[12].trim(), mult: num(r[5]) }));
    tables.push({ skillId: Number(idm[1]), rows });
  }
  return tables;
}

const cases = process.argv.slice(2);
for (const [char, rec] of Object.entries(report)) {
  const missing = Object.entries(rec.skills).filter(([, s]) => s.total == null);
  if (!missing.length) continue;
  if (cases.length && !cases.includes(char)) continue;
  const tables = parsePage(rec.id);
  console.log('\n###', char, rec.id);
  for (const [code, s] of missing) {
    const hit = s.hits.find(h => h > 0);
    const hits = [];
    for (const t of tables) {
      for (const r of t.rows) {
        if (r.mult && Math.abs(r.mult - hit) < 0.2) hits.push(`t${t.skillId}/${r.category}/${r.mult}/${r.concerto}`);
      }
    }
    console.log(code, s.type, s.name, 'hits', JSON.stringify(s.hits.slice(0, 4)), '| candidates', hits.slice(0, 6).join(' ; ') || 'NONE');
  }
}
