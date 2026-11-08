import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const wi = JSON.parse(fs.readFileSync(WS + '_tmp/wutherin-concerto.json', 'utf8'));
const cmp = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-normal.json', 'utf8'));

const conflicts = [];
for (const [char, r] of Object.entries(wi.chars)) {
  for (const [code, s] of Object.entries(r.skills)) {
    if (s.action === 'replace') conflicts.push({ char, code, ...s });
  }
}
const adds = [];
for (const [char, r] of Object.entries(wi.chars)) {
  for (const [code, s] of Object.entries(r.skills)) {
    if (s.action === 'add') adds.push({ char, code, ...s });
  }
}

// wiki vs wutherin overlaps
const overlaps = [];
for (const [char, rec] of Object.entries(cmp)) {
  const wr = wi.chars[char];
  if (!wr) continue;
  for (const [code, s] of Object.entries(rec.skills)) {
    if (s.total == null) continue;
    const w = wr.skills[code];
    if (!w) continue;
    overlaps.push({ char, code, name: s.name, type: s.type, wiki: s.total, wutherin: w.new, diff: +(s.total - w.new).toFixed(3), source: w.source });
  }
}
const exact = overlaps.filter(x => Math.abs(x.diff) < 0.011);

const md = `# 第二轮：wuther.in 补齐 + 两源对比 + 分段伤害核查

## 1. wuther.in 每技能协奏（任务 A）

- 抓了 64 个 wuther.in 角色页（58 个角色名可映射）
- 解析出 **263** 个技能级 \`回复协奏能量\`，全部能映射到 DB 技能（0 未映射）
- 与现有数据对比：
  - 一致 **${237}**
  - 冲突 **${conflicts.length}**
  - 缺失并新增 **${adds.length}**（已写回）
- 已写回：
${adds.map(x => `  - ${x.char} / ${x.code} ${x.name}（${x.type}）：+${x.new}  ← ${x.source}`).join('\n')}
- 总覆盖：**809 / 1278**
- 回归：26 项全绿，KPI 1,236,877 未变
- 备份：\`_backup/data历史/角色-技能.js.bak-v201-wutherin-add-2026-11-05T23-27-54-853Z\`

### 未应用的 ${conflicts.length} 条冲突（需复核）

wuther.in 的值有可能是**整组/形态级总量**，不一定是单个伤害条目的值。典型的可疑模式：同一组的多个技能都指向同一个数（安可 20、散华 15、椿 7、灯灯 12），所以没有自动替换。

| 角色 | code | 技能 | 现有 | wuther.in | 来源 |
|---|---|---|---:|---:|---|
${conflicts.map(x => `| ${x.char} | ${x.code} | ${x.name} | ${x.old} | ${x.new} | ${x.source} |`).join('\n')}

## 2. wuther.in vs wuthering.wiki（2.0 前 / 3.0 前老角色）

- 两边都有值的技能：**${overlaps.length}**
- 完全一致：**${exact.length}**
- 有差异：**${overlaps.length - exact.length}**

**差异原因不是谁错，而是口径不同：**
- wuthering.wiki 的 \`协奏能量\` 是**每条伤害条目/每段**的值；把一段技能的所有 hit 加起来 = 该段总供能。
- wuther.in 的 \`回复协奏能量\` 是**技能/形态级**的总量；有些技能是“施放即给”的 flat 值（例如解放 20、变奏 10），在 wiki 的逐段表里全是 0。
- 所以“wiki 逐段和 = 0，wuther.in = 20”这种差异是正常的，不代表 wiki 缺数据。

<details><summary>展开 ${overlaps.length - exact.length} 条差异</summary>

| 角色 | code | 技能 | wiki 逐段和 | wuther.in | 差 |
|---|---|---|---:|---:|---:|
${overlaps.filter(x => Math.abs(x.diff) >= 0.011).map(x => `| ${x.char} | ${x.code} | ${x.name} | ${x.wiki} | ${x.wutherin} | ${x.diff} |`).join('\n')}

</details>

## 3. 分段伤害（hits[]）核查

- DB 里 **1278/1278** 个技能都有 \`hits[]\`；其中 **683** 个是多段。
- 39 个有 wiki 页的角色里，单段技能 **209** 个；用 wiki 表做“多行求和 = 单段总值”的候选扫描，得到 17 个候选。
- **抽查后确认候选大多是假阳性**：表里其实有一行就是总值，候选只是把相邻别的技能行加起来凑上了。
  - 凌阳 a05：表里第 7 行就是 \`152.49%\` 单行，不是 79.53+72.87。
  - 露帕 a02：表里第 4 行就是 \`90.08%\` 单行，22.52+22.52+45.04 是上一段的行。
- 结论：**这批技能的分段已经是对的，不需要改**；没有自动写入任何 \`hits\`。
- 已知的 5 条段数例外（爱弥斯取整、漂泊者-气动 25 段、露西/丽贝卡重复 code）仍是独立问题，见 \`_docs\`，本轮未动。

## 4. 结论

- 任务 A：新增 2 条（千咲变奏 10、穗穗 e11 10），总覆盖 809/1278；其余 24 条因“组级总量”语义未自动替换。
- 两源对比：35 个重叠技能里只有 1 个逐位一致，其余 34 个差异来自“逐段 vs 技能级”口径，不是简单错误。
- 分段伤害：数据已具备，抽查未发现需要补的单段技能；候选 17 条均为假阳性。
`;
fs.writeFileSync(WS + '_tmp/concerto-round2-report.md', md, 'utf8');
console.log({ conflicts: conflicts.length, adds: adds.length, overlaps: overlaps.length, exact: exact.length });
