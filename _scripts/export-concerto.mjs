import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const data = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));

const rows = [];
let covered = 0, missing = 0, zeros = 0, cross = 0, reuse = 0;
for (const [char, rec] of Object.entries(data)) {
  for (const [code, s] of Object.entries(rec.skills)) {
    const has = s.total != null;
    if (has) covered++; else missing++;
    if (s.zeros) zeros += s.zeros;
    if (s.cross) cross += s.cross;
    if (s.warns.some(w => w.startsWith('reuse'))) reuse++;
    rows.push({
      char, appfeng_id: rec.id, code, name: s.name, type: s.type,
      hits: JSON.stringify(s.hits), concerto: JSON.stringify(s.concerto),
      total: s.total, zeros: s.zeros, cross: s.cross, warnings: s.warns.join(';'),
    });
  }
}

const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = [
  ['char', 'appfeng_id', 'code', 'name', 'type', 'hits', 'concerto_per_hit', 'concerto_total', 'zeros', 'cross', 'warnings'].join(','),
  ...rows.map(r => [r.char, r.appfeng_id, r.code, r.name, r.type, r.hits, r.concerto, r.total ?? '', r.zeros, r.cross, r.warnings].map(esc).join(',')),
].join('\r\n');
fs.writeFileSync(WS + '_tmp/concerto-normal.csv', '\ufeff' + csv, 'utf8');

const chars = Object.keys(data);
const noPage = [
  '漂泊者-导电', '丽贝卡', '仇远', '千咲', '卜灵', '嘉贝莉娜', '景燃', '洛瑟菈', '清宵',
  '爱弥斯', '琳奈', '秧秧·玄翎', '穗穗', '绯雪', '莫宁', '西格莉卡', '达妮娅', '陆·赫斯', '露西',
];
const missRows = rows.filter(r => r.total == null);

const md = `# 协奏能量·普攻/重击 逐段数据（wuthering.wiki 抓取）

生成：${new Date().toISOString()}
源：https://wuthering.wiki/cn/character_{id}.html 的 Damage Data 表（\`协奏能量\` 列）

## 覆盖

- 有 wiki 页的角色：**${chars.length}**
- 无 wiki 页（3.x 新角色）：**${noPage.length}** — ${noPage.join('、')}
- 普攻/重击技能总数（有页角色）：**${rows.length}**
- 匹配到逐段值：**${covered}**（${(covered / rows.length * 100).toFixed(1)}%）
- 未匹配：**${missing}**（不是 0，是未知）
- 表内明确为 0 的段：**${zeros}**
- 跨类别匹配（如瞄准射击在 Heavy 表）：**${cross}**
- 复用同倍率行（多段但表行数少）：**${reuse}** 个技能

## 未匹配清单

${missRows.map(r => `- ${r.char} / ${r.code} ${r.name}（${r.type}）hits=${r.hits}`).join('\n')}

## 校验样本

- 吟霖：普攻 2 / 5 / 7 / 6（合计 20），重击 4.5，下落 5 — 与 NGA 实测一致。
- 守岸人：a1 1.6；a2 2.4；a3 1.18×3 = 3.54；a4 3.66；重击 3.08；下落 5.0；闪反 8.8。
- 长离：a1 0.88×2；a2 1.05×2；a3 1.08×3；重击 0.86×3 + 1.11。
- 今汐：a1 2.48；a2 1.46 + 0.73×3；a3 0.4×7 + 1.19。

## 口径与限制

- \`concerto_per_hit\` 是 wuthering.wiki Damage Data 表里每一行的 \`协奏能量\`，按 Lv10 倍率匹配到 \`hits[]\`。
- 表里写 0 的段保留 0（如丹瑾强化重击），不等于“缺数据”。
- \`cross=1\` 表示该行不在当前技能表，而是全角色表里同倍率的行（通常是瞄准/特殊分类），建议复核。
- \`reuse\` 表示同一技能多段但表里同倍率行不足，复用了同倍率的值。
- 19 个 3.x 角色在 wuthering.wiki 没有页面；wuther.in / wuwa.build 只有每技能 \`Concerto Regen\`，没有逐段值。**这 19 人的普攻/重击逐段值目前公开源缺失**，未硬猜。
- 数据站可能滞后于游戏版本；以当前版本为准。
`;
fs.writeFileSync(WS + '_tmp/concerto-coverage.md', md, 'utf8');

console.log({ chars: chars.length, rows: rows.length, covered, missing, zeros, cross, reuse, noPage: noPage.length });
console.log('wrote _tmp/concerto-normal.csv, _tmp/concerto-coverage.md');
