// 收尾：把 diff 工具写进 README、把结论记进 MEMORY
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---- README ----
const readme = `${WS}/_scripts/afyg/README.md`;
let md = fs.readFileSync(readme, 'utf8');
md += `

---

## 技能倍率 / 面板 逐角色 diff

\`\`\`powershell
node _scripts/afyg/fetch-nanoka.mjs      # 从本地 dev server 的 API 抓 61 个角色 → _scripts/afyg/nanoka/
node _scripts/afyg/diff-skills.mjs       # 逐角色比对，可带阈值参数（默认 0.5%）
node _scripts/afyg/make-diff-report.mjs  # 生成人看的 markdown
\`\`\`

产出：\`report-skill-diff.json\`（机器）+ \`报告-技能面板diff.md\`（人看）

### 已踩过的坑

1. **他们 values 里混着非伤害行**：\`重击时伤害减免 35%\`、\`治疗量 25.91%攻击\` 这类也带 %，
   不剔除会被当成倍率（曾把桃祈 a11 配到「伤害减免」上）。已用关键词黑名单过滤。
2. **防御/生命倍率写成 \`108.54%防御\`**：解析器必须接受后缀单位，否则渊武/桃祈 11 条全被判「未匹配」。
3. **通用技能名会互相抢**：我们很多技能叫「技能伤害」，归一化后只剩「技能」，
   包含匹配会把「变奏技能伤害」错配进来。规则：归一化后 <3 字的名字**只允许同技能块兜底**。
4. **多轮全局分配**：必须先把所有「完全同名」配完，再跑包含/模糊，
   否则后面的技能会用宽松规则抢走前面该精确匹配的条目（曾导致尤诺 8 条假差异）。
5. **亲和度哨兵**：\`bestA\` 初值必须是 1e9 而不是 99，否则「不属于任何已知技能块」的技能永远配不上。
`;
fs.writeFileSync(readme, md, 'utf8');
console.log('README updated');

// ---- MEMORY ----
const mem = `${WS}/_memory/MEMORY.md`;
fs.appendFileSync(mem, `
### 一.cz 2026-11-08 · v352 目标配置口径修正 + 技能/面板逐角色 diff

**改动**：目标配置里的「怪物防御（绝对值 1592）」改成「**防御提升 %**（默认 0）」。
等级只走等级区：\`defTerm = 1592 × (怪物等级+120)/220\`（100 级时正好 1592，等于旧口径 → 基线不动）。
依据：用户明确「等级只和等级挂钩，除非文本说防御提升」。基线仍 1,361,450 / 2,731,510，151 项全绿。
备份 \`_backup/v352-target-level.html\`。

**新增工具**（不动引擎）：\`_scripts/afyg/diff-skills.mjs\` —— 我们 vs 椰果工具箱(nanoka) 逐角色比面板与技能倍率。

首轮结果：
- **面板 60 角色 0 差异**（差异全是我们取整到整数、他们是小数）
- 技能可比 1199 条，匹配 1142，**只有 5 条数值不一致**
- 5 条里 1 条是真问题：**卡卡罗 \`变01\` mult 596.43 类型标成「变奏」，nanoka 里 596.43 是「共鸣解放伤害」**；
  真正的变奏（39.77%*2+59.65%*2=198.84）我们库里没有。其余 4 条是名字匹配错位，待按技能文本核对。
- 未匹配 57 条（多为我们的多段拆分/他们表里合并的条目），分布很散，最多千咲/漂泊者各 7 条。
- 报告：\`_scripts/afyg/报告-技能面板diff.md\`
`, 'utf8');
console.log('MEMORY appended');
