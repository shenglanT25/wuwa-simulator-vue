import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const DIR = WS + '_tmp/wutheringwiki';

function stripTags(s) {
  return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}

function parsePage(html) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, '');
  const tables = [];
  const re = /<table class="damage-attribs">([\s\S]*?)<\/table>/g;
  let m;
  while ((m = re.exec(clean))) {
    const start = m.index;
    const before = clean.slice(Math.max(0, start - 600), start);
    const idm = before.match(/toggle-(\d+)/);
    const skillId = idm ? Number(idm[1]) : null;
    const rows = [...m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => stripTags(c[2])))
      .filter(r => r.length >= 14 && r[0] !== 'Entry#');
    tables.push({ skillId, rows });
  }
  return tables;
}

function num(s) {
  const m = /([\d.]+)/.exec(String(s || ''));
  return m ? parseFloat(m[1]) : null;
}

function mult(s) {
  const str = String(s || '');
  const base = /([\d.]+)%/.exec(str);
  const count = /\*\s*(\d+)/.exec(str);
  return base ? parseFloat(base[1]) * (count ? parseInt(count[1], 10) : 1) : null;
}

const files = fs.readdirSync(DIR).filter(f => /^\d+\.html$/.test(f));
console.log('files', files.length);
for (const f of files) {
  const id = f.replace('.html', '');
  const html = fs.readFileSync(path.join(DIR, f), 'utf8');
  const tables = parsePage(html);
  const pairs = [];
  for (const t of tables) {
    for (const r of t.rows) {
      const res = num(r[7]);
      const con = num(r[8]);
      if (res > 0 && con > 0) pairs.push({ res, con, ratio: con / res, type: r[12], table: t.skillId, mult: mult(r[5]) });
    }
  }
  if (!pairs.length) { console.log(id, 'no pairs'); continue; }
  const ratios = pairs.map(p => p.ratio).sort((a, b) => a - b);
  const median = ratios[Math.floor(ratios.length / 2)];
  console.log(id, 'pairs', pairs.length, 'median', median.toFixed(3), 'min', ratios[0].toFixed(3), 'max', ratios[ratios.length - 1].toFixed(3));
}
