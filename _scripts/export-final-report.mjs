import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(WS + 'data/角色-技能.js', 'utf8'), g, { filename: 'db.js' });
const db = g.DATA_SKILLS_DB;
const plan = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-merge-plan.json', 'utf8'));

const before = { 普攻: 123, 重击: 73, 共鸣技能: 120, 共鸣解放: 89, 变奏: 60, 谐度破坏: 0, 声骸: 13, 共鸣回路: 1, 协奏: 0 };
const now = {};
let total = 0, withC = 0, perHit = 0;
for (const k in db) for (const s of db[k]) {
  total++;
  const t = s.type;
  now[t] = now[t] || { n: 0, c: 0, ph: 0 };
  now[t].n++;
  if (s.energy && s.energy.concerto != null) { withC++; now[t].c++; }
  if (s.energy && Array.isArray(s.energy.concertoPerHit)) { perHit++; now[t].ph++; }
}
const rows = Object.keys(now).map(t => `| ${t} | ${before[t] ?? 0} | ${now[t].c} | ${now[t].n} |`).join('\n');

const noPage = ['漂泊者-导电', '丽贝卡', '仇远', '千咲', '卜灵', '嘉贝莉娜', '景燃', '洛瑟菈', '清宵', '爱弥斯', '琳奈', '秧秧·玄翎', '穗穗', '绯雪', '莫宁', '西格莉卡', '达妮娅', '陆·赫斯', '露西'];
const conflicts = plan.plan.filter(x => x.action === 'replace' && plan.charFlags[x.char] == null);
const phNoData = ['卜灵', '洛瑟菈', '清宵', '绯雪'];

const md = `# 协奏能量数据补充·最终报告

## 结果

- 有 \`energy.concerto\` 的技能：**479 → ${withC} / ${total}**（+${withC - 479}）
- 带逐段数组 \`concertoPerHit\` 的技能：**${perHit}**
- 26 项引擎回归：**全绿**；KPI 仍为 **1,236,877**
- 备份：
  - \`_backup/data历史/角色-技能.js.bak-v197-concerto-add-2026-11-04T17-02-38-292Z\`（第一次，补 244 条前）
  - \`_backup/data历史/角色-技能.js.bak-v197-concerto-add-2026-11-04T17-03-04-907Z\`（第二次，改占位角色前）

## 按类型

| 类型 | 改前 | 改后 | 总数 |
|---|---:|---:|---:|
${rows}

## 写入了什么

- **新增 244 条**：非占位角色里原本为空的普攻/重击，写入逐段值 + \`concertoPerHit\`。
- **替换 166 条**：16 个“占位常量”角色中，有 12 个能抓到逐段值，整组改为逐段值（另 4 个 3.x 角色无页，保留原值）。
- 共 **410** 个技能带 \`concertoPerHit\`。

## 仍未解决

1. **19 个 3.x 角色在 wuthering.wiki 没有页面**，逐段值公开源缺失：
   ${noPage.join('、')}
2. **41 条非占位冲突**保留原值（可能是技能级总量/平A外技能），待复核：
   ${[...new Set(conflicts.map(x => x.char))].map(c => c + '(' + conflicts.filter(x => x.char === c).length + ')').join('、')}
3. **4 个占位角色未改**（无页）：${phNoData.join('、')}
4. **谐度破坏 0/58、延奏 0/59**：按机制应为 0（延奏消耗 100 并清空；谐度破坏不产生大招能量），不算缺数据。
5. 共鸣技能 120/195、共鸣解放 89/120、变奏 60/61、声骸 13/22 仍是原覆盖；这些不在本次逐段补数范围。

## 校验样本

- 吟霖：普攻 2 / 5 / 7 / 6（合计 20），重击 4.5，下落 5 — 与 NGA 实测一致。
- 守岸人：a1 1.6；a2 2.4；a3 1.18×3 = 3.54；a4 3.66；重击 3.08；下落 5.0；闪反 8.8。
- 长离：a1 0.88×2；a2 1.05×2；a3 1.08×3；重击 0.86×3 + 1.11。
- 今汐：a1 2.48；a2 1.46 + 0.73×3；a3 0.4×7 + 1.19。
- 丹瑾：a1 1.08 / a2 1.11 / a3 1.5；强化重击 0（表内明确 0）。

## 数据口径

- 源：\`https://wuthering.wiki/cn/character_{id}.html\` 的 Damage Data 表，\`协奏能量\` 列。
- 匹配：按 Lv10 倍率匹配到 \`data/角色-技能.js\` 的 \`hits[]\`；同倍率多段复用；跨表/跨类别会记录在 \`_tmp/concerto-normal.json\` 的 \`cross\`/\`crossTable\`。
- 表里写 0 的段保留 0（不等于缺数据）。
- 19 个 3.x 角色没有硬猜；wuther.in / wuwa.build 只有每技能 \`Concerto Regen\`，没有逐段值。
`;
fs.writeFileSync(WS + '_tmp/concerto-final-report.md', md, 'utf8');
console.log({ withC, total, perHit, conflicts: conflicts.length, noPage: noPage.length });
console.log(rows);
