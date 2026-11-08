// 收紧匹配：通用名只走块兜底；剔除他们 values 里的非伤害百分数项
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/_scripts/afyg/diff-skills.mjs';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b, tag) => {
  if (!s.includes(a)) { console.log('MISS', tag); return; }
  s = s.split(a).join(b);
  console.log('OK  ', tag);
};

// ① 包含轮：key 至少 3 个字（'技能' 这种通用名不参与）
rep("    const key = normName(s.name);\n    if (key.length < 2) return;",
  "    const key = normName(s.name);\n    if (key.length < 3) return;",
  'contain-minlen');

// ② 模糊轮：同样
rep("    const key = normName(s.name);\n    if (!key) return;\n    let best = -1, bestS = 0, second = 0;",
  "    const key = normName(s.name);\n    if (key.length < 3) return;\n    let best = -1, bestS = 0, second = 0;",
  'fuzzy-minlen');

// ③ 剔除「伤害减免/治疗量/冷却」这类带 % 但不是伤害的行
rep("      if (!r) continue;",
  "      if (!r) continue;\n      if (/减伤|减免|减少|治疗|回复|冷却|持续|消耗|能量|协奏|韧性|抗性|提升|增加|时间/.test(String(v[0]))) continue;",
  'drop-nondamage');

fs.writeFileSync(p, s, 'utf8');
console.log('written');
