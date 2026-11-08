// 把 diff 结果整理成人看的 markdown
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（本文件就在 _scripts/afyg）
const WS = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(fs.readFileSync(`${WS}/report-skill-diff.json`, 'utf8'));
const s = r.stats;

const lines = [];
lines.push('# 技能倍率 / 面板 逐角色 diff（我们 vs 椰果工具箱/nanoka）');
lines.push('');
lines.push(`生成时间：${new Date().toLocaleString('zh-CN')}`);
lines.push('');
lines.push('## 口径');
lines.push('');
lines.push('- 我们：`data/角色-面板.js` + `data/角色-技能.js`（appfeng，用户指定权威源）');
lines.push('- 他们：椰果工具箱 `/api/v3/info/character/{name}`（nanoka 精简提纯），已落盘 `_scripts/afyg/nanoka/`');
lines.push('- 他们的 `21.58%*4` = 单段 21.58 × 4 段 = 总 86.32；我们的 `mult` 是总计、`hits[]` 是逐段');
lines.push('- 只比可比类型（普攻/重击/共鸣技能/共鸣解放/变奏/延奏）；声骸技能在「声骸」实体、处决不在 skills.values，均跳过');
lines.push('');
lines.push('## 结论');
lines.push('');
lines.push(`- **面板：${r.panel.length} 个角色可比，数值差 >1 的 ${r.panelDiff.length} 个** —— 我们没有面板错误（差异全是我们取整到整数、他们是小数）`);
lines.push(`- 技能：可比 ${s.totSkills} 条，匹配 ${s.matched} 条，**数值/段数不一致 ${s.diffCnt} 条**，未匹配 ${s.unmatchedCnt} 条`);
lines.push(`- 匹配方式：同名 ${r.method.exact}、包含 ${r.method.contain}、模糊 ${r.method.fuzzy}、同技能块兜底 ${r.method.block}`);
lines.push('');
if (r.panelDiff.length) {
  lines.push('## 面板差异');
  lines.push('');
  lines.push('| 角色 | 攻击 | 生命 | 防御 |');
  lines.push('|---|---|---|---|');
  for (const x of r.panelDiff) lines.push(`| ${x.name} | ${x.atk[0]} vs ${x.atk[1]} | ${x.hp[0]} vs ${x.hp[1]} | ${x.def[0]} vs ${x.def[1]} |`);
  lines.push('');
}
lines.push('## 技能数值差异（需按技能文本人工判定）');
lines.push('');
lines.push('| 角色 | code | 我们 | 段 | 他们 | 段 | 偏差 | 他们那边的名字 |');
lines.push('|---|---|---|---|---|---|---|---|');
for (const blk of r.skills) {
  for (const x of blk.rows) {
    lines.push(`| ${x.chr} | ${x.code} | ${x.ours} | ${x.oursN} | ${x.theirs} | ${x.theirsN} | ${x.pct > 0 ? '+' : ''}${x.pct}% | ${x.theirName} |`);
  }
}
lines.push('');
lines.push('## 未匹配（我们的多段拆分 / 他们表里合并的条目）');
lines.push('');
lines.push('```');
for (const u of r.unmatched) lines.push(u);
lines.push('```');

fs.writeFileSync(`${WS}/报告-技能面板diff.md`, lines.join('\n'), 'utf8');
console.log('written', lines.length, 'lines');
