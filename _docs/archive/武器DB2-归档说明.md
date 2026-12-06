# DATA_WEAPON_DB2 归档说明（84 把死武器）

- **日期 / 分支**：2026-12-06 · `parallel/datagen`（独立克隆 `C:\002START\ww-parallel\lane-datagen`，基线 `e514a8a`）
- **归档件**：`_docs/archive/武器DB2-84把-归档.json`（84 把扁平武器记录，逐字保留原 `window.DATA_WEAPON_DB2` 载荷）
- **归档件 sha256**：`ab6050fe6ae0be206c73fdaac03ae387ec775bd8da508072ba8c7c5a509e07a1`
- **处置**：`data/武器-数据.js` 的 `window.DATA_WEAPON_DB2` 由 84 把清空为 `[]`，**变量名保留**（引擎 DATA_FILES 写回登记仍有效，保存写回空数组）。引擎 HTML **0 行改动**。

## 为什么归档（死亡证明）

`DATA_WEAPON_DB2` 是全库**无计算读点**的死数据，且与主库 `DATA_WEAPON_DB`（124 把，引擎唯一武器权威）逐条分家：

| 引用面 | 位置 | 性质 |
|---|---|---|
| 引擎写回登记 | `鸣潮伤害模拟器.html` `DATA_FILES["武器-数据.js"].vars()`（约 L18508） | **只写回序列化**，无计算读 |
| 引擎 UI 武器源编辑器 | `REC_KINDS.weapon.lib` → `weaponTypeOfName` → `WEAPON_DB`（约 L14131） | 实读 **WEAPON_DB**，不读 DB2（L13855 注释「WEAPON_DB2」是过期文案） |
| 内联构建脚本 | `_scripts/_inline.js` L5464（同写回登记）/ L2786（过期注释） | 只写回 |
| 统计脚本 | `_scripts/stats-terms.mjs` L45 `const WEAPON_DB2 = W.DATA_WEAPON_DB2 \|\| {}` | **取而不用**（全文再无引用） |
| 历史生成器 | `_scripts/rebuild_weapons.py` / `write_weapon_full.py` | 一次性历史脚本，写死旧机器路径 `C:\Users\MYW\...`（本机不存在，无法复活本仓库 DB2） |
| test-engine / schema-check / baseline-gen / ui-v2 | — | **0 命中** |

分家实证（112 S-2 实测）：星级不同 17 / 白值不同 11 / 副词条不同 70 / 谐振不同 19，完全一致仅 12 把。
例：`奔雷` DB2 = 5★/白值 4838/副词条 atkStat 1.638，DB = 4★/白值 387.5/副词条 atkStat 0.3645；`教学佩枪` DB2 = 5★/3125，DB = 1★/250。
留着 DB2 = 「切到 DB2 就回退整套 eff/trig」的第二权威源雷（111 §6.3-⑤ / 112 S-2 / 98 §19 早已登记）。

## 影响

- **数值 0 影响**：无任何计算读点 ⇒ 指纹 / 基准卡 / 预设 KPI 均不受 DB2 归档影响（本批数值变化全部来自专武映射，见报告 §4）。
- 既有台账：`机制交流/111-武器trig施放判据影响面.md` §6.3-⑤、`机制交流/112-机制层完善_待你评判.md` S-2、`机制交流/98-近似机制清单.md` §19。

## 恢复方法

把 `_docs/archive/武器DB2-84把-归档.json` 的数组内容赋回 `data/武器-数据.js` 的 `window.DATA_WEAPON_DB2`（替换 `[]`）即可逐字还原。
归档件 sha256 见上，可用于校验恢复是否逐字一致。