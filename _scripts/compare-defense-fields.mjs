import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const id = process.argv[2] || '1505';

function strip(s) { return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(); }
function num(s) { const m = /([\d.]+)/.exec(String(s || '')); return m ? parseFloat(m[1]) : null; }
function extractObject(s, start) {
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return s.slice(start, i + 1); }
  }
  return null;
}

const html = fs.readFileSync(WS + `_tmp/wutheringwiki/${id}.html`, 'utf8');
const clean = html.replace(/<!--[\s\S]*?-->/g, '');
const wiki = [];
for (const m of clean.matchAll(/<table class="damage-attribs">([\s\S]*?)<\/table>/g)) {
  const rows = [...m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
    .map(x => [...x[1].matchAll(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/g)].map(c => strip(c[2])))
    .filter(r => r.length >= 14 && r[0] !== 'Entry#');
  for (const r of rows) wiki.push({ entry: r[0], lv10: num(r[5]), res: num(r[7]), con: num(r[8]), hardness: num(r[9]), tough: num(r[10]), cat: r[12].trim() });
}

const wiHtml = fs.readFileSync(WS + `_tmp/wutherin/${id}.html`, 'utf8');
const un = wiHtml.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const dmg = [];
let pos = 0;
while ((pos = un.indexOf('"Damage":{', pos)) >= 0) {
  const brace = un.indexOf('{', pos);
  const objText = extractObject(un, brace);
  if (!objText) break;
  let obj;
  try { obj = JSON.parse(objText); } catch { pos = brace + objText.length; continue; }
  for (const [key, v] of Object.entries(obj)) {
    if (!v || !Array.isArray(v.RateLv)) continue;
    dmg.push({ key, lv10: v.RateLv[9] / 100, hardness: v.HardnessLv, tough: v.ToughLv, weakness: v.WeaknessLvl, smash: v.SmashType });
  }
  pos = brace + objText.length;
}

console.log('wiki', wiki.length, 'dmg', dmg.length);
for (const w of wiki.slice(0, 30)) {
  const d = dmg.find(x => Math.abs(x.lv10 - w.lv10) < 0.01);
  console.log([w.entry, w.lv10, w.cat, w.hardness, w.tough, w.res, w.con, '|', d ? d.key : '-', d ? d.hardness : '-', d ? d.tough : '-', d ? d.weakness : '-', d ? d.smash : '-'].join(' | '));
}
