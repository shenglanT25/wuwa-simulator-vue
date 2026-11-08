// 改进 diff 的匹配：加「技能块亲和度」+ 延奏/变奏按块兜底 + 漂泊者命名映射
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

// 1) 明确「技能块亲和度」
rep(
  "const NOISE = ['长按', '短按', '第一段', '第二段', '第三段', '第四段', '第五段', '第一击', '第二击', '第三击', '持续', '伤害', '技能'];",
  `const NOISE = ['长按', '短按', '第一段', '第二段', '第三段', '第四段', '第五段', '第一击', '第二击', '第三击', '持续', '伤害'];
/** 我们的技能类型 → 他们的技能块（按亲和度排序，越前越优先） */
const BLOCK_OF = {
  普攻: ['常态攻击'],
  重击: ['共鸣回路', '常态攻击', '共鸣解放'],
  共鸣技能: ['共鸣技能'],
  共鸣解放: ['共鸣解放'],
  变奏: ['变奏技能'],
  延奏: ['延奏技能']
};`,
  'NOISE'
);

// 2) 同名/包含/模糊 都按「块亲和度」优先
rep(
  "    let idx = theirEntries.findIndex((e, i) => !used.has(i) && e.key === key);\n    let how = 'exact';",
  `    const affinity = (i) => {
      const blocks = BLOCK_OF[s.type] || [];
      const at = blocks.indexOf(theirEntries[i].block);
      return at < 0 ? 99 : at;
    };
    const pickBest = (pred) => {
      let best = -1, bestA = 99;
      theirEntries.forEach((e, i) => {
        if (used.has(i) || !pred(e)) return;
        const a = affinity(i);
        if (a < bestA) { bestA = a; best = i; }
      });
      return best;
    };
    let idx = pickBest((e) => e.key === key);
    let how = 'exact';`,
  'pickBest'
);

rep(
  "      idx = theirEntries.findIndex((e, i) => !used.has(i) && key.length >= 2 && (e.key.includes(key) || key.includes(e.key)));",
  "      idx = pickBest((e) => key.length >= 2 && (e.key.includes(key) || key.includes(e.key)));",
  'contain'
);

// 3) 模糊匹配也把块亲和度算进去
rep(
  "        const sc = dice(key, e.key);",
  "        const sc = dice(key, e.key) + (affinity(i) === 0 ? 0.15 : affinity(i) === 1 ? 0.08 : 0);",
  'fuzzy-affinity'
);

// 4) 兜底：延奏/变奏 这类「我们的技能名是招式名、他们的是『延奏技能伤害』」，按块取第一条未用
rep(
  "    if (idx < 0) {\n      unmatchedCnt++;",
  `    if (idx < 0 && BLOCK_OF[s.type]) {
      idx = pickBest((e) => e.block === BLOCK_OF[s.type][0]);
      if (idx >= 0) how = 'block';
    }
    if (idx < 0) {
      unmatchedCnt++;`,
  'block-fallback'
);

// 5) 漂泊者·衍射 ↔ 漂泊者-衍射
rep(
  '  const o = ourByName[name];',
  "  const o = ourByName[name] || ourByName[String(name).replace(/·/g, '-')];",
  'panel-name'
);
rep(
  "  const ours = SKILLS_DB[name];",
  "  const ours = SKILLS_DB[name] || SKILLS_DB[String(name).replace(/·/g, '-')];",
  'skill-name'
);
rep(
  "if (!o) { panelMissing.push(name); continue; }",
  "if (!o) { panelMissing.push(name); continue; }",
  'noop'
);

fs.writeFileSync(p, s, 'utf8');
console.log('written');
