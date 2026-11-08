import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const char = process.argv[2] || '千咲';
const id = process.argv[3] || '1508';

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
function num(s) {
  const m = /([\d.]+)/.exec(String(s || ''));
  return m ? parseFloat(m[1]) : null;
}
function norm(s) {
  return String(s || '').replace(/\s+/g, '').replace(/％/g, '%');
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

const j = JSON.parse(fs.readFileSync(WS + '_scripts/_appfeng-cache/' + id + '.json', 'utf8'));
const entries = [];
for (const sk of j.skill) {
  for (const si of (sk.skillInfo || [])) {
    const lv10 = si.array?.[9] || si.array?.[0] || '';
    entries.push({ id: sk.id, group: sk.name, type: sk.type, name: si.name, lv10, total: parseHits(lv10)?.reduce((a, b) => a + b, 0) ?? num(lv10) });
  }
}
const isNoise = e => /回复协奏能量|治疗|护盾|冷却|消耗|耐力|持续时间|上限/.test(e.name);

const html = fs.readFileSync(WS + '_tmp/wutherin/' + id + '.html', 'utf8');
const lines = toLines(html);
const results = [];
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
  results.push({ i, prefix, value, cands: cands.map(c => c.group + '/' + c.type + '/' + c.name + '(' + c.lv10 + ')') });
}
for (const r of results) console.log(JSON.stringify(r));
