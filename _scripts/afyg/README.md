# afyg 双引擎对撞工具

把「椰果工具箱」（wuwa-afyg-tool）的伤害计算内核装到本地，和我们自己的
`Engine.Damage.hit` 用**同一份输入**逐段对比。

## 跑法

```powershell
node _scripts/afyg/smoke.mjs              # 冒烟：他们的引擎能算（手工验算 450.58）
node _scripts/afyg/parity.mjs plan_jin    # 今折守
node _scripts/afyg/parity.mjs plan_zanfei # 赞菲光
```

明细落在 `_scripts/afyg/report-<plan>.json`。

## 它到底比什么

对每一段真实命中，抓我们引擎的 **输入**（倍率、生效 buff 对象、声骸加成、面板基准），
把这些按乘区映射成他们的 `DamageEntry + BuffInstance[]`，喂给他们的 `computeAll()`，
拿 **每段伤害** 和我们比。

因为两边输入同源，偏差只能来自三处：
1. **公式口径不同**（真差异，要定谁对）
2. **一边有、另一边没有的乘区**（报表里 `unmapped`，天然对不上）
3. **本文件的映射错误**（要逐条核对）

### 乘区映射表（我们 → 他们）

| 我们的 zone | 他们的 ZoneId | 备注 |
|---|---|---|
| atk / fixAtk / hpPct / defPct | atkPct / atkFlat / hpPct / defPct | 我们存小数，他们存百分数（×100） |
| dmg | bonusDmg | 同一个增伤池 |
| elem | bonusDmg + 条件 `elements:[b.type]` | 我们用 `b.type` 存属性 |
| skill / skilldeep | bonusDmg / deepenDmg + 条件 `damageTypes` | |
| deep / elemdeep | deepenDmg（+属性条件） | |
| vuln | dmgTakenInc（+类型条件） | |
| crit / cdm | critRate / critDmg | |
| res | resDown（取负） | 我们是负值减抗，他们是正值降抗 |
| def / defIgnore | defPen | 我们存小数 |
| final | finalDmg | |
| harm | tuneBreakBoost | |
| mult / multType / multAdd | （不映射） | 已折进传入的 `ratioValue` |
| **gndeep / effectdeep / effect / effCap** | **无对应** | 效应加深/加成，他们只作用于「效应条目」 |
| fixDmg / defMult | 无对应 | 乘区外固定伤害 / 基于防御的基础伤害 |

## 两个坑（已处理）

1. **不能用窗口内全部 buff**：我们的 `nowActive` 是时间窗内的集合，
   `hit()` 还会按 owner/forChr/onlySkills/onlyTypes 二次过滤。
   必须用 `appliedBuffIds`（引擎真正吃到的），否则会把没吃到的 buff 也喂给对面。
2. **`recalc()` 会把 `runSimulation` 跑两遍**，账本里每段出现两次，必须按
   (t, chr, sid, mult) 去重，否则统计翻倍。

## 已知不覆盖

- 效应 DOT（`effTotal`）没进账本 hits，不在对比范围
- 生命/防御缩放的技能，两边基准构造方式不同（见对撞报告里的「生命缩放」类偏差）
- 他们的「拉表」模型（每段单独绑 buff）我们没建；这里是把时间窗 buff 等价绑定到该段


---

## 技能倍率 / 面板 逐角色 diff

```powershell
node _scripts/afyg/fetch-nanoka.mjs      # 从本地 dev server 的 API 抓 61 个角色 → _scripts/afyg/nanoka/
node _scripts/afyg/diff-skills.mjs       # 逐角色比对，可带阈值参数（默认 0.5%）
node _scripts/afyg/make-diff-report.mjs  # 生成人看的 markdown
```

产出：`report-skill-diff.json`（机器）+ `报告-技能面板diff.md`（人看）

### 已踩过的坑

1. **他们 values 里混着非伤害行**：`重击时伤害减免 35%`、`治疗量 25.91%攻击` 这类也带 %，
   不剔除会被当成倍率（曾把桃祈 a11 配到「伤害减免」上）。已用关键词黑名单过滤。
2. **防御/生命倍率写成 `108.54%防御`**：解析器必须接受后缀单位，否则渊武/桃祈 11 条全被判「未匹配」。
3. **通用技能名会互相抢**：我们很多技能叫「技能伤害」，归一化后只剩「技能」，
   包含匹配会把「变奏技能伤害」错配进来。规则：归一化后 <3 字的名字**只允许同技能块兜底**。
4. **多轮全局分配**：必须先把所有「完全同名」配完，再跑包含/模糊，
   否则后面的技能会用宽松规则抢走前面该精确匹配的条目（曾导致尤诺 8 条假差异）。
5. **亲和度哨兵**：`bestA` 初值必须是 1e9 而不是 99，否则「不属于任何已知技能块」的技能永远配不上。
