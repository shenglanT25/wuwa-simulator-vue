// 从我们自己的数据源导出「面板基准 + 武器」，给 afyg 复算脚本用
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const g = {};
g.window = g; g.globalThis = g;
const ctx = vm.createContext(g);
for (const f of ['角色-面板.js', '武器-数据.js']) {
  vm.runInContext(fs.readFileSync(path.join(WS, 'data', f), 'utf8'), ctx, { filename: f });
}

const chars = {};
// CHAR_DB 是 60 角色全量（DATA_CHARS 只有 10 个）
for (const d of (g.DATA_CHAR_DB || [])) {
  chars[d.k] = { key: d.k, atk: d.atk, life: d.life, def: d.def, elem: d.elem, crit: d.crit, cdm: d.cdm };
}
for (const [k, v] of Object.entries(g.DATA_CHARS || {})) {
  const name = v.name || k;
  if (!chars[name]) chars[name] = { key: k, atk: v.atk, life: v.life, def: v.def };
}

// 武器：DATA_WEAPON_DB 按武器类型分组，元素形如 {n,w,k,v,reso}
const SUBSTAT_LABEL = { crit: '暴击率', cdm: '暴击伤害', atkStat: '攻击%', er: '共鸣效率', hpStat: '生命%', defStat: '防御%' };
const weapons = {};
for (const list of Object.values(g.DATA_WEAPON_DB || {})) {
  for (const w of list) {
    weapons[w.n] = { white: w.w, sub: w.k ? { name: SUBSTAT_LABEL[w.k] || w.k, value: w.v } : null };
  }
}

fs.writeFileSync(
  path.join(WS, '_scripts', 'afyg', 'panel-dump.json'),
  JSON.stringify({ chars, weapons }, null, 1),
  'utf8'
);
console.log('chars', Object.keys(chars).length, 'weapons', Object.keys(weapons).length);
console.log('样例武器:', JSON.stringify(weapons['沉冥']), JSON.stringify(weapons['千古洑流']));
