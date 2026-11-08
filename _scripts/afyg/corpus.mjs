// 拉全部公开工程，给「他们到底有多少轴、都是什么」一个真实答案
import { writeFileSync } from 'node:fs';

const BASE = 'https://wuwa-afyg-share.200503.xyz';
const PAGE = 50;

const all = [];
for (let page = 1; page <= 10; page++) {
  const res = await fetch(`${BASE}/api/public/projects?page=${page}&perPage=${PAGE}&sort=newest`, {
    signal: AbortSignal.timeout(60000)
  });
  if (!res.ok) throw new Error(`list HTTP ${res.status}`);
  const d = await res.json();
  all.push(...d.projects);
  if (all.length >= d.total || d.projects.length < PAGE) break;
}

const tags = {};
const teams = {};
for (const p of all) {
  for (const t of p.tags || []) tags[t] = (tags[t] || 0) + 1;
  const key = (p.teamPreview?.slots || []).map((s) => s.character).join('/');
  teams[key] = (teams[key] || 0) + 1;
}

console.log(`公开工程总数 ${all.length}`);
console.log('\n=== 标签分布 ===');
for (const [k, v] of Object.entries(tags).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(3)}  ${k}`);
console.log('\n=== 队伍分布（前 15）===');
for (const [k, v] of Object.entries(teams).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${String(v).padStart(3)}  ${k}`);
console.log('\n=== 最新 10 条 ===');
for (const p of all.slice(0, 10)) {
  console.log(`  [${(p.tags || []).join(',')}] ${p.title.slice(0, 46)}  by ${p.authorName}`);
}
writeFileSync('_scripts/afyg/corpus.json', JSON.stringify(all, null, 1), 'utf8');
console.log('\n列表已存 _scripts/afyg/corpus.json');
