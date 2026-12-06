# lane-maint 报告 —— C219 行尾注释吞判据 ＋ datagen 4 条注入值回归生成器

- 派单：数字助理 2026-12-06 18:29（**独立克隆** `C:\002START\ww-parallel\lane-maint`、分支 **`parallel/maint`**）
- 基线 HEAD：`2fc3627c8f96dfb50fb7c7b426398577c83e242e`（本会话未提交前全程 = 该基线；只动测试/生成器/基准卡，**未碰主库、未推送**）
- 两项：① **C219**「行尾 `//` 注释吞掉判据」恢复；② **datagen 4 条 unit 注入卡**的武器谐振基座值重新纳入生成器

---

## 0. 结论速览

| 项 | 读数 |
|---|---|
| C219 | 恢复 `dualBad` / `pendBad` 两条判据后**实跑** `双施放类型 0 不符 / 已裁定留空 0 被填 / 覆盖 1342/1352`，PASS；反向两发（冻结项被填、双施放类型少写声骸）**修好版必红、被吞版必绿** |
| 4 条注入卡 | 改为「基座按本卡实测反解」，全量重生成后 **4 条数值一位未动**（ratio / formulaValue 逐位相同）；`baseline-run` **1244/1244 · 漂移 0/0 · exempt 1** |
| 反向自证（任务二） | 把基座反解摘掉再重生成 ⇒ `baseline-run` **1240/1244**，红的正是那 4 条 ⇒ 还原后 1244/1244 |
| 五闸 | `test-engine` **696 全绿**｜`baseline-run` **1244/1244·0/0·exempt 1**｜`schema-check` **H=0 · W73（S3 72 / S4 1 / S5 0）**｜`phase-fields` **464 rules · 踩点 0**｜指纹对基线档 **4233 行 · 差异 0** |
| 九闸 | `verify-all --tag lane-maint --vs-archive <基线 pre 档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 79.3s**（`test-engine@sandbox` 按设计 `[SKIP]`，跳过≠通过） |
| 生成物 | 60 / 296 / 181 / 288 / **418 轴**；58 张卡只有戳记、**2 张卡（景燃/奥古斯塔）10 条 unit 的 basis 文案/字段**变化、**`rotations/` 0 张改动**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131） |

---

## 1. 任务一：C219 行尾注释吞判据

### 1.1 病灶（与 C224 同型）

`_scripts\test-engine.mjs` 原写法（v601 casttypes 治理时引入）：

```js
c219 = o.withCast === 1342 && o.actBad.length === 0   // …；★ v601 治理 +891=1342 && o.dualBad.length === 0 && o.pendBad.length === 0
  && o.loopBad.length === 0 && o.dupVal.length === 0 && o.loopEmpty === 0;
```

第一行行尾的 `//` 把 `&& o.dualBad.length === 0 && o.pendBad.length === 0` **整段注释掉** ⇒ 两条判据长期没真跑：

- **双施放类型 8 条含「声骸」**（`仇远|z11/z21/e1`、`坎特蕾拉|e11/a31/a41`、`弗洛洛|a11`、`洛瑟菈|a11`）
- **已裁定留空 6 条仍为空**（`爱弥斯|e21`、`琳奈|e21`、`莫宁|e21`、`吟霖|e41`、`白芷|c01`、`露帕|e23`）

`n219` 文案里一直打印着这两个名单（`不符 …`、`被填了 …`），**只是没进布尔式** —— 所以文字看着「有」，闸其实是哑的。

### 1.2 修法（判据一字未放宽）

拆行恢复，并留下「为什么这里必须换行」的注释（防止下一个人再把条件写在行尾注释后面）：

```js
c219 = o.withCast === 1342 && o.actBad.length === 0   // v386 B10：440→448；v537 +1=449；★ v601 治理 +891=1342
  // ★ v602（lane-maint）：这两条判据原来写在上一行的行尾 `//` 注释之后（JS 里等于被注释掉）⇒
  //   「双施放类型 8 条含声骸」与「已裁定留空 6 条仍为空」长期没真跑。按 C224 同法拆行恢复（口径一字未放宽）。
  && o.dualBad.length === 0 && o.pendBad.length === 0
  && o.loopBad.length === 0 && o.dupVal.length === 0 && o.loopEmpty === 0;
```

恢复后**实跑**（不是只看文案）：`动作类型 25 条全为普攻（不符 0）｜双施放类型 8 条含声骸（不符 0）｜已裁定留空 6 条仍为空（被填了 0）｜结构/去重问题 0｜重复取值 0｜共鸣回路未判且不在冻结名单 0｜覆盖 1342/1352` ⇒ 数据本来就合规，**没有一条需要改数据**。

### 1.3 反向自证（改坏必红；并证明「被吞版」为什么看不见）

两发都用**生产件 `data\角色-技能.js`** 做坏，逐字节还原（`sha256 6e3f3dd1…`，还原后 `git status` 对 data 干净）：

| 场景 | 数据怎么改坏的 | 修好版 C219 | 被吞版（HEAD）C219 |
|---|---|---|---|
| **A · 冻结项被填** | `爱弥斯|e21` 补 `"castTypes":["共鸣技能"]`；同时摘掉 `仇远|延1` 的 castTypes，**保 withCast=1342**（否则计数判据先红，证明不了这两条） | **FAIL**「已裁定留空 6 条仍为空（被填了 爱弥斯\|e21=["共鸣技能"]）」 | **PASS** ← 同一行文案里明明写着「被填了 爱弥斯\|e21=…」却判绿 |
| **B · 双施放类型少写声骸** | `仇远|z11` 的 `["普攻","声骸"]` → `["普攻"]`（计数不变） | **FAIL**「双施放类型 8 条含声骸（不符 仇远\|z11=["普攻"]）」 | **PASS** |

> 还原后复跑 `test-engine` ⇒ **全部通过 (696 项)**。日志：`.jxai\tmp\lane-maint\revA-fixed.txt` / `revA-buggy.txt` / `revB-fixed.txt` / `revB-buggy.txt` / `rev-green.txt`。

**只修了这一处同型问题**：同一文件里不再有「条件写在行尾 `//` 之后」的写法（C224 已在 suisiui 集成时修过；本次复查 `grep` 无第三处）；没有顺手改任何别的判据、也没有动 C219 的 25 条动作类型 / 结构去重 / 覆盖数口径。

---

## 2. 任务二：datagen 4 条注入值重新纳入生成器

### 2.1 病灶（为什么「重生成必回退」）

`baseline-gen` 的 `unitBasis()` 原来只复刻 **「角色 90 级基础 + 空面板下 wpOf 带出的武器副词条 + 突破」**；而注入卡跑的是 `installBare`（清**面板**）——**武器的谐振静态条目照样生效**：

| 角色 | 武器 | 谐振带来的基座 | 旧口径漏掉 |
|---|---|---|---|
| 景燃 | 千般渡 | `crit 0.12`（重击·承天 6 层）、`defIgnore 0.3`（消耗载物） | cr 0.13→**0.25**、defF 基座 0.576981（i=0.3） |
| 奥古斯塔 | 驭冕铸雷之权 | `defIgnore 0.072×5 = 0.36` | defF 基座 0.598689（i=0.36） |

于是 `unitFormula` 用 0.13 / i=0 推导，引擎实测却是 0.25 / i=0.3（0.36）⇒ 公式比值必然对不上；上一批（datagen 集成）只能**手工改写 4 条卡**，每次全量重生成都会被打回（实测 1240/1244）。

### 2.2 采用的方案：让 `unitBasis` 支持武器谐振基座（**按实测反解**，不是冻结标记）

派单给了两条路（人工推导冻结标记 / unitBasis 支持谐振基座），选**后者**，理由：冻结标记等于「生成器不再核这 4 个数字」，会把「基座对不对」永久交给人工；而反解是**数据驱动**（不认角色名、不认武器名），任何将来新增的谐振基座自动进公式。

改动三处（`baseline-gen.mjs` **+65 −10**、`core.mjs` **+5 −2**、`test-engine.mjs` **+4 −1**）：

1. `_scripts\baseline\core.mjs` `hitDirect()` —— 两个返回分支各补一个 **`critRate`** 读数（引擎 `critRate = min(1, 基础 + 暴击累加)`）。只加读数，不改命中算法；`critExp` 一个数解不出 cr 与 cd 两个未知量。
2. `_scripts\baseline-gen.mjs` `unitBasis(engine, cn, key, baseHit)` —— 基座改**以本卡实测基准伤害为准**：
   - `cr` = 实测 `critRate`（已被引擎夹上限，与公式 `min(1,·)` 同口径）
   - `cd` = 由 `critExp = 1 + min(1,cr)×(cd−1)` **反解**
   - `defIgn` = 由 `defF = C/(D×(1−i)+C)` **反解**（引擎把 i 夹 0.9，公式同口径）；**只在非 0 时写进卡**，其余卡逐字节不动
   - 来源仍以「角色 + 副词条 + 突破」为底，差额单列成「武器谐振/静态 X」，并带上 `空面板下 wpOf 武器 = <武器名>` 供人工复核；反解回代与实测 `critExp/defF` 对不上时写 `basisNote`（**fail-loud，不静默改公式**）
3. `unitFormula` 的 `def` 分支带上基座 `defIgn`（`defF(i0+Δ)/defF(i0)`），并把 `i0+Δ` 与引擎一样夹 0.9。

`unitBasis` 从「每角色一次」挪进注入卡循环（基座随**本卡技能**的实测基准伤害走，将来若有按技能类型过滤的谐振 buff 也不会错位）。

**没有放宽任何闸**：`cmpUnit` 仍是 `ratio === formulaValue`（1e-9）＋ 注入真被消费 ＋ 基座五项（dmg/dmgMult/deepMult/critExp/defF）硬判，一位没动。

### 2.3 4 条卡：数值一位未动（逐条对照）

| 卡 | ratio | formulaValue | basis 变化 |
|---|---|---|---|
| `unit/景燃/r1/crit+0.1` | 1.044444444 → **1.044444444** | 1.044444444 → **1.044444444** | cr 0.25（同）、新增 `defIgn 0.3`、critTotal 文案改「引擎实测 critRate…+ 武器谐振/静态 0.12」 |
| `unit/景燃/r1/cdm+0.2` | 1.044444444 → **1.044444444** | 1.044444444 → **1.044444444** | 同上（formula 文案去掉手写推导，保留通用式） |
| `unit/景燃/r1/def+0.1` | 1.064318035 → **1.064318035** | 1.064318035 → **1.064318035** | `defIgn 0.3`、formula = `defF(0.3+0.1)/defF(0.3)` |
| `unit/奥古斯塔/z21/def+0.1` | 1.066899751 → **1.066899751** | 1.066899751 → **1.066899751** | `defIgn 0.36`、formula = `defF(0.36+0.1)/defF(0.36)` |

同角色另外 6 条 unit（景燃 elem/deep/… 的 `basis.cr 0.13→0.25`、奥古斯塔 5 条的 `defIgn 0.36`）**只有 basis 字段/文案变化，ratio 与 formulaValue 同样逐位相同**（10 条全部 `数值同=True`）。这 6 条之所以也动，是因为「基座一律取实测」——把 cr/defIgn 留成旧值会让同一张卡的 basis 自相矛盾；**闸看不见 basis，所以这是纯可读性变化**。

### 2.4 全量重生成读数

```
node _scripts\baseline-gen.mjs --relock=verified --reason="lane-maint v602：unit 注入卡基座改为按引擎实测反解（含武器谐振 crit/穿防），4 条人工推导值回归生成器"
manifest：_scripts\baseline\manifest.json（60 角色 / 296 单技能 / 181 对比 / 288 注入 / 418 轴）
```

- **58 张卡只有三行戳记**（`generatedAt` / `engine.git e00a7c9→2fc3627` / `htmlSha`），去戳记后 0 内容差异。
- **2 张卡有内容变化**：`景燃.json` 36 行、`奥古斯塔.json` 14 行 —— 全部是 §2.3 的 basis/formula 文案（`ratio` / `formulaValue` / `expect.base` 五项 / `dmg` 一行未动）。
- **`rotations/` 0 张改动**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131）。
- `manual-checklist.md`：抬头（生成时间 + 引擎 git）＋ 那 4 条 unit 的「公式」列文案（数值部分逐字相同：`1.044444444` / `1.044444444` / `1.064318035` / `1.066899751`）。
- ★ **重生成照旧把 4 张 J-71 rotation 卡的 `verifyNote` 打回默认文案**（既定行为）⇒ 已按 J-71 原文逐字恢复（4 个文件对 HEAD **逐字节相同**）并同步 `manifest.files` 四项 `sha256`。

### 2.5 `manifest.relock` 留痕

- `relock.mode = verified`，`reason = lane-maint v602：unit 注入卡基座改为按引擎实测反解（含武器谐振 crit/穿防），4 条人工推导值回归生成器`（人话，说明为什么动 verified 卡）。
- `history` 新条 `oldValues` 记到 `units[0..1,4].basis.cr 0.13→0.25`（`景燃`）。
- ★ **如实记一处工具限制**：`relockDiff` 的 `numPaths` 只比「旧档里已经存在的数字路径」——**新增键**（`basis.defIgn`）与字符串（`formula`）不进 `oldValues`。所以 4 条卡的完整逐行归因写在本报告 §2.3，不只依赖 manifest。**未为此改 `relockDiff`**（改它就是动留痕工具的语义，超出本批）。
- 反证/试验期的 relock 条目已通过「复位 manifest 后重跑一次终态重生成」清掉，manifest 里 `REVERSE-PROOF` 残留 = 0。

### 2.6 反向自证：摘掉修复 ⇒ 必红

把 `unitBasis(eng, cn, key, base)` 临时改成 `unitBasis(eng, cn, key, null)`（= 旧口径：cr/cd 只算「角色+副词条+突破」、`defIgn` 恒 0），只重生成 `景燃,奥古斯塔` 再跑 `baseline-run`：

```
✗ [权威] unit/奥古斯塔/z21/def+0.1
✗ [未核] unit/景燃/r1/crit+0.1
✗ [未核] unit/景燃/r1/cdm+0.2
✗ [未核] unit/景燃/r1/def+0.1
汇总：1240/1244 通过 ｜ 权威漂移 1 条 ｜ 未核漂移 3 条 ｜ 不适用 1 条 ｜ 结论：✗ 有漂移
```

⇒ 与派单描述的失败面**逐条一致**（4 条、1240/1244）。还原生成器与这两张卡后复跑 ⇒ `1244/1244 · 漂移 0/0 · exempt 1`。

---

## 3. 验收读数

| 闸 | 读数 | 日志 |
|---|---|---|
| `test-engine` | **全部通过 (696 项)**，exit 0 | `.jxai\tmp\lane-maint\te-final.txt` |
| `baseline-run` | **1244/1244 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1**；闸0 = 60 角色 / **418 轴（输出轴 414 / 预设 4）** / 296 / 181 / 288 / exempt 1，文件面 478；闸2 19/19 | `br-final.txt` |
| `schema-check` | **S3：H 0 ｜ W 72**、**S4：H 0 ｜ W 1**、**S5：H 0 ｜ W 0**、`结论：结构契约通过` | `schema.txt` |
| `phase-fields` | **464 rules（含通用块 14）· 踩点 0**、RESULT: PASS | `phase.txt` |
| `migrate-fingerprint` | 基线档（`2fc3627` worktree 现生成、tag `maint-pre`）：**4233 行 · 差异 0 · 硬失败 0** ⇒ 对当前主库指纹档**差异 0** | `fp-pre.txt` / `fp-vs.txt` |
| `verify-all`（九闸） | **9 通过 / 0 失败 / 0 跳过 · 79.3s**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1244·闸0 ✓·闸2 19/19｜test-engine 696｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9） | `verify-all3.txt` |

`test-engine@sandbox` 按设计 `[SKIP]`（需独立受限令牌子会话，**跳过 ≠ 通过**）；本批=测试/生成器维护、**未涉及权限侧代码**，故未派受限档子会话（见 §6 未完成项）。

---

## 4. 边界与「没做什么」

- **不改引擎**：`鸣潮伤害模拟器.html` **0 行**（`core.mjs` 只是**读数**多带一个 `critRate`，属测试侧桥接）。
- **不改数据**：`data\*` **0 行**（`角色-技能.js` 只在反向自证里临时改坏、已逐字节还原 `sha256 6e3f3dd1…`）。
- **不放宽判据**：C219 只把被注释掉的两条恢复；`cmpUnit` 硬闸一字未动；`relockDiff` 未改。
- **冻结标记方案未采用**（理由见 §2.2），也没有给它留「跳过重算」的旁路。
- **未构建 dist、未碰 `_export/` 与 `ui-v2.zip`、未推送、未合并主库**；`ui-v2` 0 行改动 ⇒ 未跑 UI 测试。

## 5. 环境物料（非仓库件，均只读或克隆内）

| 物料 | 用途 | 处理 |
|---|---|---|
| `.jxai\tmp\echo_final2.json` | `baseline/core.mjs` 的官方面板源 | 克隆里缺 ⇒ 从主库 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\echo_final2.json` **只读复制**（73,553 B / `sha256 75D3015F…3725265`），未改内容 |
| `node_modules`（`jsdom`） | `_vendor\domtest\*` | 克隆里没有；`npm install jsdom --no-save --no-package-lock`（28 包 / 13s）装进克隆（gitignore）后 domtest 才 9/9 |
| `_backup\v350-tq.html` | `domtest\structure.mjs` 的结构基线 | 克隆无 `_backup` ⇒ 从主库同名文件**只读复制**（478,675 B）后 `structure` 转绿 |
| 基线指纹档 | `migrate-fingerprint --vs-archive` | 在 `2fc3627` 临时 worktree 现生成 `fp-archive-maint-pre.json`（用完已 `git worktree remove`） |

## 6. 未完成项 / 待判

1. **受限令牌档未跑**（`test-engine@sandbox` 类）：本批无权限相关代码，且派单验收未列两档；若后续统一要两档，需另派受限档子会话。
2. **`relockDiff` 不吃新增数字键与字符串**（§2.5）：4 条卡的 `formula/formulaValue/defIgn` 变化只能靠本报告与 checklist 文案核对。要根治属改留痕工具语义，本批未动。
3. **`unitBasis` 的反解依赖 `critRate>0`**：某角色若实测暴击率 0，`cd` 解不出 ⇒ 会自动退回旧口径并把原因写进 `basisNote`（当前 60 人无人命中此分支）。
4. J-71 四卡 `verifyNote` 每次全量重生成都会被打回（既定行为，已恢复）；要根治得让 `inheritMarks` 连 `verifyNote` 一起按 id 继承，属另一批。