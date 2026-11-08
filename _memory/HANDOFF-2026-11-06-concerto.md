# 交接：2026-11-06 协奏能量补数（v201-concerto）

> 注：2026-11-08 起工作区已迁至 `C:\002START\鸣朝伤害模拟器2`，下文路径为历史原文。

> 给其他使用本工作区（`C:\001STAR\鸣朝伤害模拟器2`）的会话。
> 本轮只动了 `data/角色-技能.js` 的数据和 `_memory`/`_scripts`/`_tmp`，**没动主 HTML**。

## 一句话

`data/角色-技能.js` 的 `energy.concerto` 从 **479 → 809 / 1278**，其中 **410 条**带 `energy.concertoPerHit`；26 项引擎测试全绿，KPI 仍为 **1,236,877**。

## 最终覆盖（按类型）

| 类型 | 改前 | 改后 | 总数 |
|---|---:|---:|---:|
| 普攻 | 123 | **401** | 575 |
| 重击 | 73 | **123** | 187 |
| 共鸣技能 | 120 | **121** | 195 |
| 共鸣解放 | 89 | 89 | 120 |
| 变奏 | 60 | **61** | 61 |
| 声骸 | 13 | 13 | 22 |
| 共鸣回路 | 1 | 1 | 1 |
| 延奏 / 谐度 | 0 | 0 | 59 / 58 |

- 延奏 0、谐度 0 是**机制 0**，不是缺数据（延奏消耗 100 并清空；谐度破坏不产生大招能量）。
- 3.x 角色仍有“组级常量”残留（见下），本轮**故意没改**。

## 写入了什么

1. **非占位角色补空 244 条**：wuthering.wiki 的 Damage Data 表逐段 `协奏能量`，按 Lv10 倍率匹配 `hits[]`。
2. **占位角色写回 166 条**：16 个“角色级占位常量”角色中，12 个有 wiki 页的整组改为逐段值（84 补空 + 82 替换）。
3. **wuther.in 补 2 条**：千咲 `变1` = 10、穗穗 `e11` = 10。
4. 共 **410 条**技能带 `energy.concertoPerHit`。

## 备份（按时间，均在 `_backup/data历史/`）

| 文件 | 时点 | 大小 |
|---|---|---:|
| `角色-技能.js.bak-v197-concerto-add-2026-11-04T17-02-38-292Z` | 第一次补数前（479） | 794,984 |
| `角色-技能.js.bak-v197-concerto-add-2026-11-04T17-03-04-907Z` | 改占位角色前（723） | 805,804 |
| `角色-技能.js.bak-v201-wutherin-add-2026-11-05T23-27-54-853Z` | 加 wuther.in 2 条前（807） | 812,009 |

当前文件：812,035 字节，6 行。

## 校验

```powershell
node _scripts/run-tests.mjs
# 26 项全绿；C5 KPI plan_jin = 1,236,877
# C13 数据契约：技能 1278、多段 683、协奏 809、unlock 1278、段和不等 0
```

抽检样本：
- 吟霖：普攻 2 / 5 / 7 / 6（合计 20），重击 4.5，下落 5 —— 与 NGA 实测一致。
- 守岸人 a3：1.18 × 3 = 3.54；a1 1.6；重击 3.08。
- 长离 a1：0.88 × 2；今汐 a1：2.48。

## 其他会话务必注意

1. **不要直接用 `_scripts/build-skills.cjs` / `merge-skills.cjs` 重建 `data/角色-技能.js`**。它们只认 appfeng 的“回复协奏能量”行，会把 809 条 `energy` 和 410 条 `concertoPerHit` 覆盖回 219/479。要重建就先备份，并在重建后重新合并。
2. `data/角色-技能.js` 是 6 行：
   - L0 注释
   - L1 `window.DATA_SKILLS_DB = {...};`
   - L2 `window.DATA_SKILL_BRANCH = {...};`
   - L3 `window.DATA_SKILLS = {};`
   - L4 `window.DATA_CHAR_ENERGY = {...};`
   **只改 L1，保留 L2-L4**（尤其 `DATA_SKILL_BRANCH`）。
3. **3.x 组级常量是故意保留的**：千咲 45×10、卜灵 15×8、洛瑟菈 20×7、清宵 25×6、绯雪 10×18、露西 8×21 / 20×5、丽贝卡 20×4、西格莉卡 10×6。公开数据没有独立来源，别硬拆成 0 或别的值。
4. **19 条 wuther.in 冲突未应用**（组级总量 / “额外回复” / 基础版强化版 / 逐级累计 / 0 vs flat）。清单在 `_tmp/wutherin-concerto.csv` 和 `_tmp/concerto-round2-report.md`；不要自动替换。
5. **谐度条/偏谐值**：目前数据不足以构成可信模拟器。`WeaknessLvl` 与 `WeaknessBuildUpMax` 的比例对不上（一发普攻 26%~40%），`HardnessMax`/`ToughMax` 的分母也未确认。**先保留 `harmCount` 手动处决，不要按这些字段硬猜。**
6. `MEMORY.md` §七 的更正：`ENOENT` 先查路径拼写（目录 `鸣朝` U+671D vs HTML `鸣潮` U+6F6E），不是 Node 间歇失效；真正的 ACL 故障是 `SetNamedSecurityInfoW failed (Win32 5): grantWrite(...)`。

## 关键文件/报告

- 数据：`data/角色-技能.js`
- 最终报告：`_tmp/concerto-final-report.md`
- 第二轮报告（wuther.in 对比 / 分段核查）：`_tmp/concerto-round2-report.md`
- 逐段表：`_tmp/concerto-normal.csv`、`_tmp/concerto-normal.json`
- wuther.in 对比表：`_tmp/wutherin-concerto.csv`、`_tmp/wutherin-concerto.json`
- 页面缓存：`_tmp/wutheringwiki/*.html`（42 页）、`_tmp/wutherin/*.html`（64 页）
- 主要脚本：
  - `_scripts/build-concerto-normal.mjs`（wuthering.wiki 解析/匹配）
  - `_scripts/apply-concerto.mjs`（写回；`--apply` / `--placeholders-only`；默认 dry-run）
  - `_scripts/fetch-wutherin-all.mjs`（wuther.in 抓取）
  - `_scripts/build-wutherin-concerto.mjs`（wuther.in 解析/对比）
  - `_scripts/compare-wiki-wutherin.mjs`（两源差异）
  - `_scripts/run-tests.mjs`（跑 26 项）

## 没改的东西

- `鸣潮伤害模拟器.html`（未动）
- `AGENTS.md`、`_docs/`、`重构设计/`
- `data/` 下其他 8 个文件
- 用户 localStorage 里的轴（未碰）
