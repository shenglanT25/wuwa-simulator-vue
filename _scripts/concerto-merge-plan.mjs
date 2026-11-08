import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
const db = g.DATA_SKILLS_DB;
const conc = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));

const plan = [];
const stats = { add: 0, replace: 0, keep: 0, unknown: 0, no_entry: 0 };
const charFlags = {};

for (const char of Object.keys(db)) {
  const rec = conc[char];
  const existing = [];
  for (const ws of db[char]) {
    if (ws.type !== '普攻' && ws.type !== '重击') continue;
    const s = rec && rec.skills[ws.code];
    const old = ws.energy && ws.energy.concerto != null ? ws.energy.concerto : null;
    if (old != null) existing.push(old);
    if (!s) { stats.no_entry++; plan.push({ char, code: ws.code, name: ws.name, type: ws.type, hits: ws.hits, old, new: null, perHit: null, action: 'unknown', reason: 'no scraped entry' }); continue; }
    if (s.total == null) {
      stats.unknown++;
      plan.push({ char, code: ws.code, name: ws.name, type: ws.type, hits: ws.hits, old, new: null, perHit: s.concerto, action: 'unknown', reason: s.warns.join(';') });
      continue;
    }
    const action = old == null ? 'add' : (Math.abs(old - s.total) < 0.011 ? 'keep' : 'replace');
    stats[action]++;
    plan.push({ char, code: ws.code, name: ws.name, type: ws.type, hits: ws.hits, old, new: s.total, perHit: s.concerto, action, reason: action === 'replace' ? 'existing value differs' : '' });
  }
  if (existing.length >= 4 && new Set(existing).size === 1) charFlags[char] = existing[0];
}

fs.writeFileSync(WS + '_tmp/concerto-merge-plan.json', JSON.stringify({ stats, charFlags, plan }, null, 1), 'utf8');

const replaces = plan.filter(p => p.action === 'replace');
const adds = plan.filter(p => p.action === 'add');
const md = `# 协奏能量合并计划（普攻/重击）

- 可新增（现有为空）：**${stats.add}**
- 可替换（现有值与逐段数据不一致）：**${stats.replace}**
- 已一致：**${stats.keep}**
- 未知（逐段数据缺失）：**${stats.unknown}**
- 无抓取条目：**${stats.no_entry}**

## 现有值疑似“角色级占位常量”

以下角色的现有 \`energy.concerto\` 在至少 4 个技能上完全相同，像是把某个角色级数值复制到了所有技能：

${Object.entries(charFlags).map(([c, v]) => `- ${c}: 全部 ${v}`).join('\n')}

## 替换清单（前 40 条）

${replaces.slice(0, 40).map(p => `- ${p.char} / ${p.code} ${p.name}（${p.type}）：${p.old} → ${p.new}`).join('\n')}

## 新增清单（前 40 条）

${adds.slice(0, 40).map(p => `- ${p.char} / ${p.code} ${p.name}（${p.type}）：+${p.new}`).join('\n')}
`;
fs.writeFileSync(WS + '_tmp/concerto-merge-report.md', md, 'utf8');
console.log(stats);
console.log('placeholder chars', Object.keys(charFlags).length, charFlags);
