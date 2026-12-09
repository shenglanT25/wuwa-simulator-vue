# 技能帧表编辑器 + 技能分段六阶段 · 合入主库集成报告

**日期**：2026-12-10　**派发**：数字助理（00:19 主任务，00:20 追加「伤害数字只显示整数」）
**主库**：`C:\002START\鸣潮伤害模拟器2`　**来源**：`C:\002START\ww-parallel\lane-skill-segments`／`parallel/skill-segments-frame-editor`

---

## 0. 结论（先看这张表）

| 项 | 结果 |
| --- | --- |
| 合入方式 | fetch 两分支 → `git merge --no-commit` **定位冲突** → 语义解冲突 → 重置索引 → **按语义分 3 笔 + chore + docs** 提交（未推送） |
| 冲突 | **5 个文件**（`test-engine.mjs`／`角色-技能.js`／`factorySource.js`／`MEMORY.md`／`WORKLOG.md`），逐个语义解，**无整文件覆盖** |
| C 号 | lane 的 `C701~C704` **统一顺延为 `C705~C708`**；主库 `C701~C704`（skill-data-repair）一位不动 |
| 主库数据修复 | 6 条漂泊者 `hits`、景燃 `s21` 固定 55（`fixDmg`）、露西 `c01`（`respSkill`）、C701~C704 断言、一致性闸 **全在**（反向 D/E 见 §8） |
| 行检查器入口 | 「编辑技能帧表」按钮**在**，条件**只有 `skill.hits.length`**（不依赖 `segments`）⇒ 数据侧 **1,353 条技能 `hits` 全部非空** ⇒ 入口对它们**全可用**（其中 4 条已带段表，其余按 hits 现场生成空表）（静态断言 + SSR 各一条守） |
| 段表生产数据 | 4 条（千咲 r21／坎特蕾拉 变11／绯雪 r11／赞妮 z13）**全为 `pending-video`、帧位全 0**，**未猜任何帧** |
| 整数显示 | ui-v2 **18 个展示面**统一走 `src/format/damage.js`（四舍五入 + 千分位）；引擎/缓存/排序/CSV/JSON **全精度不动**；旧版单文件 html 本来就是整数口径，未动 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过 · 101.5s**（`verify-all --tag seg-frame-main-integ-2`） |
| 两档串行 | 完全访问档九闸真跑；受限令牌（workspace-write）子会话复跑：**4 闸 + test-engine 读数逐字相同**，domtest／ui-v2 因 `spawn EPERM` **跑不动（环境，非代码）**（§7.2） |
| ui-v2 | **372 / 372**（来源 366 + 本批新增 `damageIntegerDisplay` 6） |
| npm run build | exit 0 · vite 6.4.6 · **209 modules** · `index.html` **2,975,053 B**（gzip 637.92 kB） |
| 反向自证 | **5 发**（摘帧表入口／摘覆盖注入／摘段执行／摘 `c01`／摘一致性闸），逐发见红，`git checkout` 逐字节还原（sha256 逐一比对相同） |
| 边界 | 未推送；未提交 `dist/`、`_export/`、`ui-v2.zip`；未做桌面/浏览器自动化；段表生产帧位仍待 60fps 校准（见 §9） |

---

## 1. 起点与提交链审计

| 项 | 值 |
| --- | --- |
| 主库起点 HEAD | `e169f33c6857791e8150f2a01aab984da43a020c`（派单给定；已含 skill-data-repair 集成） |
| merge-base | **`87abc85c2b13aa4d96bf8e4b32bda60fb068c457`**（`git merge-base e169f33c lane/...` 实测） |
| 来源 tip | **`7ef87545748a8f6f7729e327e485363a2a4f6120`** |
| 分支笔数 | lane 自 base 起 **48 笔**；主库自 base 起 **10 笔** |
| lane 笔型分布 | feat 11 / fix 11 / test 3 / refactor 1 / ui 1 / 无前缀 1（帧表编辑器）/ **docs 20** |
| 主库保护面 | `_scripts/baseline/**` 0 改动；`420` 张轴卡未增未减；`ui-v2` 方案区/轴工具条/多轴配置/排行看板代码未被来源侧覆盖 |

**lane 侧需要合入的 feature 面（按语义分组）**

| 组 | 代表提交 | 内容 |
| --- | --- | --- |
| 阶段 0 规格 | `228cd638` | 机制交流 114（冻结规格：schema/事件锚点/等价性/测试矩阵） |
| 阶段 1 数据+契约 | `c9e26bb8` | 4 技能 `segments`（pending-video）+ schema C1~C10 + 输出轴只读段时间轴 |
| 阶段 2 倍率 | `7844436e` | `Engine.Damage.multOf`（有序 terms + `resBinding` 四模式），legacy 默认 |
| 阶段 3/3b 段执行 | `c6b0ae80` `a37e687c` `05755cb9` | 三重闸 + `segPlan` + 动作起点 0 伤 + N 段事件 + 9 处副作用隔离 |
| 阶段 4 切人滞留 | `15a2c954` `5b8d1d5a` `35938aa9` `8b26d22f` | `switchPolicy`（remainingAction/frames/none/leaveFrame/keepPending）+ 收尾三件 + 账本 caster/onfield 拆分 |
| 阶段 5 UI | `c16948bc` `4deebeb8` `bddafbea` | 段计划编辑器 / 滞留编辑器 / 段账本 / 存档往返 / 行操作携带 segPlan |
| 阶段 6 基准 | `17265df4` `60c39724` `3d566b14` `dff30500` | 注入式段基准 17 例 + 惰性探针（416 卡 segMode 0/1 逐位相同）+ `hits-to-segments` 草案工具 |
| 六轮审查 | `7494beeb` `e9ff8020` `ad8119b5` `2ef8f1f7` `00699986` 等 | 24 条打回项（含 `Mech.floor`/`settleMods` 过度隔离的回收、`castSegs` 分母、trail 守卫） |
| 帧表编辑器 | `4f1b0cf0` `4f9f4e90` `9924a673` | 本地覆盖 + 校验 + 导入导出 + 恢复默认；中文字段 + 手机卡片布局 |
| 行检查器展示 | `7ef87545` | 分段倍率 + 真实段伤害（`row.hits[].segmentIndex`） |

**docs 20 笔的处理**：内容型（114/115/116、`_scripts/segments/README.md`、MEMORY/WORKLOG 登记）随代码一起落盘；**认领/纯结案/来源侧自有报告**（`245349d3`、`c2c08e64`、`c3de1426`、`343c0719` 等）**不合入**（对主库无读者，本报告取代来源侧报告）。派单要求「不重复合入初始化/认领/纯文档提交」，即此。

**为什么不逐笔 cherry-pick 48 笔**：六阶段是**同一批文件的连续重构**（`html`／`test-engine`／`schema-check`／`factorySource` 在 20+ 笔里反复改写），逐笔 pick 会在这 4 个文件上反复撞同一冲突、且中间态不可编译。按派单允许的「按语义分组整合」落成 3 笔语义提交（+1 笔生成物 +1 笔 docs），**每一笔都是自洽可绿的**（引擎笔→UI 笔→整数显示笔）。

### 提交链（主库）

| # | 提交 | 内容 | 文件面 |
| --- | --- | --- | --- |
| 1 | `7a6074da` | 技能分段六阶段（引擎/数据/schema/测试/基准管线）+ S5 十条契约 + **C705~C708** | 16 文件 **+2,998 −30** |
| 2 | `3f53e861` | ui-v2 段计划编辑器 + 技能帧表编辑器 + 行检查器段倍率/段伤害 | 39 文件 **+2,787 −45** |
| 3 | `5fdebdf6` | 伤害数字整数显示（显示层千分位）+ 入口静态断言 | 22 文件 **+228 −46** |
| 4 | `176a8950` | `chore(_inline)`：按 `_extract.mjs` 从 html 重生成（+334 −25，无运行时读者） | 1 文件 |
| 5 | 末位 docs | 本报告 + AGENTS/MEMORY/WORKLOG + 114/115/116 集成注 | 见 `git show --stat HEAD` |

---

## 2. 冲突与「自动合并也要核」的文件

`git merge-tree --write-tree e169f33c lane/...` 实测**只有 5 个冲突文件**：

| 文件 | 冲突形态 | 解法 |
| --- | --- | --- |
| `_scripts/test-engine.mjs` | **号段撞车**：lane 用 C701~C704，主库 skill-data-repair 已占 C701~C704 | 双方测试**全留**；lane 侧 `add("C701".."C704")`→`C705..C708`，注释头与 `fixture:C70x` 标记同步改名；主库 C701~C704 一字未动（见 §3） |
| `data/角色-技能.js` | 单行数据文件（一行一个全局），两侧都改同一行 | 以**主库行为基线**（6 漂泊者 hits / 景燃 s21 / 露西 c01），只在 4 条目标技能对象里**注入 `segments` 键**；净 diff **+1 −1**（整行重写） |
| `ui-v2/build/factorySource.js` | 主库加 `respOnly`（C704）vs lane 改 `skills` map 加 `hits/segments` + 覆盖注入 | 合成同一 map：`{id,name,…,respOnly, hits, segments}`；`applySkillSegmentOverrides(input.skillSegmentOverrides)` 在 `applyInput` 最前（先于技能装载）；模板字符串内**无反引号/美元花括号**（`node --check` 过） |
| `_memory/MEMORY.md` | 双方在同一位置追加 | **双方条目全文保留**：主库（skill-data-repair）在上、lane 六阶段条目在下；本批集成条目置顶 |
| `_memory/WORKLOG.md` | 同上 | 同上（主库「skill-data-repair 集成」行在前，lane「六阶段/帧表编辑器」行在后，本批集成行置顶） |

**自动合并但逐项核过（用锚点计数，不用肉眼）**

| 文件 | 核对结果 |
| --- | --- |
| `鸣潮伤害模拟器.html` | 主库 `_respSegsOf`／`respDerived`／`fixDmg` 全在（各 3/7/2 处）；lane `_segmentPlanOf`／`switchPolicy`／`_segChild` 全在；函数定义**各 1 处无重复**（`function _segmentPlanOf`=1、`function _respSegsOf`=1）；净 diff +334 −25 = lane 侧增量 |
| `_scripts/schema-check.mjs` | 主库 ⑨（响应派生）/⑩（`fixDmg`）与 lane C1~C10 + `multExpr`/`resBinding`/`segPlan`/`switchPolicy` 并存；**行尾保持 CRLF**（合并工具把整文件转成了 LF，手工转回，diff 由 +3,084 −2,875 收敛为 **+209 −0**） |
| `data/机制-状态.js` | `segMode` 轴级输入（默认 0）+ 主库 `fixDmg` 规则并存；行尾保持 CRLF |
| `ui-v2/src/rotation/RowBreakdownDrawer.vue` | lane 帧表入口（`data-seg-frame-toggle`）与主库 C704「响应派生」说明并存 |

---

## 3. C 号顺延（集成侧统一改号）

| lane 原号 | 主库号 | 断言内容 |
| --- | --- | --- |
| C701 | **C705** | 倍率表达式（terms 有序 / `resBinding` 四模式 / 生产贯通 / 反向） |
| C702 | **C706** | 段执行核心（`segPlan` / 独立 `hitT` / 资源倍率一次性 / 三重闸 / 反向） |
| C703 | **C707** | 段时序三后果（独立 hitT / 逐段击杀转火 / 副作用一次 / 协同逐段） |
| C704 | **C708** | 切人滞留（`switchPolicy` 五档 + 收尾三件） |
| —（主库原号不动） | C701~C704 | hits↔官方一致性闸 / 段数修复批 / 景燃 `s21` 固定 55 / 露西响应接 `c01` |

**改动落点**（全部在集成侧，不回流 lane）：
1. `_scripts/test-engine.mjs`：4 处 `add("C70x", …)` + 注释小节头 + `source:"fixture:C70x"` 标记；
2. `_scripts/schema-check.mjs`：L1289 注释「C707/708 的口径」；
3. `机制交流/114`、`115`、`116`：正文全文改名，并在文首加**集成注**（写明主库已占 C701~C704、本 lane 顺延为 C705~C708）；
4. 段表/基准/expect 文件里**没有** C 号引用（实测 0 命中）。

---

## 4. 主库数据修复的保全（skill-data-repair）

| 项 | 校验方式 | 结果 |
| --- | --- | --- |
| 6 条漂泊者 `hits`（`e02`/`e211`/`z24`/`z25`/`z27`/`z210`） | `test-engine` **C701/C702**（705 项全绿） | 在（C701 报 1213 逐段相等、Σhits≠mult 0、官方无源登记 29/29） |
| 景燃 `s21` 固定 55 | **C703** + `DATA_STATES.景燃` `zone:"fixDmg"` 规则（`data/机制-状态.js` 命中 7 处） | 在 |
| 露西骇破响应接 `c01` 真值 | **C704**（形状/五段/链门 ×1.65/防双算/四响应者回归/fail-closed） | 在（`"respSkill":"c01"` 在 `data/角色-面板.js`） |
| 一致性闸 | C701 全库对拍（反向「压单段」必红，见 §8-E） | 在 |
| `c01` 手工行不计直伤 | C704 ④（`dmg=11916.86…`、`respDerived=null`）+ ui-v2 `respOnlyLabel` 2 条 | 在 |

---

## 5. UI 整合与两个入口

### 5.1 行检查器「编辑技能帧表」

- 位置：`ui-v2/src/rotation/RowBreakdownDrawer.vue` → 技能原始伤害块之后（`SkillOriginal` → 段伤害汇总 → **帧表入口**）。
- 条件：`<div v-if="skill?.hits?.length" class="seg-frame-entry">` —— **只看 hits**；不要求 `segments`、不要求已有本地覆盖。
- 编辑器：`SkillSegmentFrameEditor.vue`（桌面 `SkillSegmentFrameTable.vue` 最小 ~960px；≤720px 切 `SkillSegmentFrameMobileCards.vue`），字段中文为主、英文 key 小字辅助；本地覆盖走 `localStorage`（`useSkillSegmentOverrides` + `skillSegmentOverrides`），**逐字段校验**（`skillSegmentValidation`），支持 JSON 导入导出与「恢复默认」。
- 落地校验：`applySkillSegmentOverrides` 在工厂层**先于** `ensureChar/loadSkillsFor` 生效（覆盖深拷贝，不动 `hits`/倍率/buff/资源），键形 `角色|技能`，非法键/非法段表**抛 RangeError**。
- 断言：`skillSegmentFrameEditor.test.js`（SSR：有 hits 给入口、无 hits 不给、有覆盖给「恢复默认」）+ `damageIntegerDisplay.test.js` 的静态断言（入口条件 = hits 非空、block 内不出现 `segments`）。

### 5.2 段倍率 / 段伤害展示

- `SkillDamageSegments.vue`：倍率只读 `skill.hits`；段伤害只读真实 `row.hits[].segmentIndex`；缺段显示「当前聚合结算」。
- `SegmentHitMeta.vue` + `HitBreakdown.vue`：每段帧位/判定/取消窗与段伤害明细；`useAxisRowDisplay` 的段汇总文本走整数格式器。

### 5.3 主库原有 UI 保全

`ui-v2/src/plans/**`、`AxisToolbar.vue`、`teamStore` 的方案往返、`analysis/**`（排行/看板/对比）、`layout/**` 均**只做显示层取整**，逻辑一行未改；本批 ui-v2 的代码改动集中在 rotation 段编辑链 + 显示格式器。

---

## 6. 伤害数字整数显示（00:20 追加要求）

| 项 | 做法 |
| --- | --- |
| 唯一格式器 | 新增 `ui-v2/src/format/damage.js`：`formatDamage` / `formatDps` = `Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })`（**四舍五入**，`1234.56→1,235`、`1234.4→1,234`、`-1234.5→-1,235`） |
| 分析页 | `analysis/axisAnalysis.js` 改为 `export { formatDamage } from '../format/damage.js'`（导出名不变 ⇒ 所有调用点零改动） |
| 覆盖的 18 个面 | 顶部 KPI（总伤/平均 DPS/三窗口）、轴行总伤与行尾合计（`AxisRotationTable`/`AxisRowCard`/`AxisPanelHeading`/`AxisFollowUpCard`/`AxisFollowUpRow`）、行检查器（`RowBreakdownDrawer`/`HitBreakdown`/`SkillDamageSegments`/`SegmentHitMeta`/`useAxisRowDisplay`）、分析页（`AxisDashboard`/`AxisAnalysis`/`CharacterDamageDialog` 经 re-export）、DPS 排行（`AxisRankingView`）、养成对比（`teamCompareView` + `TeamCompareDetail`）、多轴对比（`teamMatrixView` + `TeamMatrixChart`）、Buff/效应明细（`SpectroApplications`）、怪物队列结算（`MonsterQueueResult`） |
| **不取整** | 倍率（6 位）、时间（秒，4 位）、资源/层数/装备面板、加成百分比；`Intl` 的 2 位格式器只剩「秒」用途（已逐个核过） |
| 精度不动 | 引擎结果、`localStorage` 缓存、排序键、`teamCompareCsv`/`teamMatrixCsv` 均为原始数值；测试逐位比对导出 |
| 旧版单文件 html | **本来就是整数口径**（KPI/逐击/计算表都是 `Math.round` 或 `maximumFractionDigits: 0`），本次**未动**；其图表纵轴「万」刻度保留 1 位小数（轴标签，不是伤害值） |
| 测试 | `tests/damageIntegerDisplay.test.js` 6 项：格式器、`TopSummaryBar` SSR、行检查器逐击/逐段、分析/排行/对比共用口径 + CSV 全精度、显示面清单静态断言、帧表入口静态断言；旧断言改整数期望 8 处（`skillSegmentDamage` 6 / `teamCompare` 1 / `teamMatrix` 1），**数值零漂移** |

---

## 7. 验收

### 7.1 九闸（完全访问档，真跑）

```
node _scripts\verify-all.mjs --tag seg-frame-main-integ-2 --json
```

| 闸 | 读数 |
| --- | --- |
| fingerprint | **4233 行 / 差异 0** |
| vs-archive | **差异 0**（`_backup\datagen\post\fp-archive-datagen.json`） |
| baseline-run | **1246/1246** · 闸0 ✓ · 闸2 19/19 |
| test-engine | **705 项** / exit 0 |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话；**跳过≠通过**，由 §7.2 补） |
| schema-check | **H=0** · W 73（S3 72 / S4 1） |
| audit-duplicates | ⑥=0 / ⑦=0 |
| audit-role-branches | 真分支 0 处 |
| phase-fields | 踩点 **0** / PASS |
| domtest | **9/9 支** / 失败 0 |
| 汇总 | **9 项：9 通过 / 0 失败 / 0 跳过 · 101.5s**；明细 `_work\verify\seg-frame-main-integ-2\*` |

补充：`migrate-fingerprint --vs-archive` 单独跑 **4233 行 / 差异 0 / exit 0**（与闸内一致）。

### 7.2 两档串行（受限令牌档）

`workspace-write` 受限令牌子会话（独立会话，非本会话进程）在**同一工作树**的代码末位 **`176a8950`** 上串行复跑（其后的 `812657d1` 只改 Markdown，受测件 sha256 与它逐字节相同），日志 `_work\verify\tier-restricted\*`：

| 闸 | 受限档读数 | 与完全访问档对比 |
| --- | --- | --- |
| `baseline-run` | **1246/1246** ｜权威漂移 0 ｜未核漂移 0 ｜exempt 1 ｜闸1c verified 144 | **逐字相同** |
| `schema-check` | 结构契约通过（**H=0**） | 相同 |
| `phase-fields` | **465 rules** ｜踩点 **0** ｜`RESULT: PASS` | 相同 |
| `migrate-fingerprint --vs-archive` | 命中 **4233 行** ｜差异 **0 行** ｜逐位等价 ✅ | 相同 |
| `test-engine` | **全部通过（705 项）**、0 条 FAIL；但有 **3 处环境跳过**：`C454` 的 CLI 退出码子判据、`C672` 的 ④旧轴子判据、`C678` 的 ④指纹子判据（原文「spawnSync 被拒：EPERM …；牙齿探针=true；跳过 ≠ 通过，完全访问档已补真跑」）。函数级判据逐条硬判通过 | 函数级同；CLI/旧轴/指纹三类子判据由完全档真跑补 |
| `domtest` | **跑不动**：9/9 支退出码 −1（受限令牌下 `spawn` 被拒；`--keep-going` 同样 9/9）。**旁证**：单独直跑 `node _vendor\domtest\check-paths.mjs` ⇒ `PASS / rc=0`（静态内容本身是绿的，红的只是「起不了子进程」这一层） | 完全档 **9/9** |
| `ui-v2` `node --test` | **跑不动**：69 个测试文件**全部** `spawn EPERM`（Vite/esbuild 要起子进程），每个文件被记成 1 条 test ⇒ `tests 69 / pass 0 / fail 69`，**372 条子测试一条都没执行到**（不能读成「372 里坏 69」） | 完全档 **372/372** |

**受测件 0 变动**：8 件文件跑前跑后 sha256 **逐字节相同** —— `html 8D5DC9CA…69E981B`／`角色-技能 9B16F185…E1F59ED`／`机制-状态 CCD9EAD6…A6A28D`／`test-engine 88ECB327…F705CA`／`schema-check 87437E06…1F5AC4`／`factorySource 9241268A…59B158`／`RowBreakdownDrawer F53D5E96…BAC556`（`data\机制-面板.js` 不存在，已跳过）。`git status` 除 `_work\verify\` 与既有两个未跟踪项外无变化。

**结论**：能跑的 5 项（4 闸 + test-engine）读数与完全访问档**逐字相同**；跑不动的 2 项（domtest／ui-v2）是**受限令牌的子进程限制**，按「跳过≠通过」如实标注，由完全访问档的 9/9 与 372/372 兜底。

### 7.3 ui-v2 / build

| 项 | 读数 |
| --- | --- |
| `node --test ui-v2\tests\` | **372 / 372**，0 fail（来源 366 + 新增 6） |
| `npm run build`（`ui-v2`） | exit 0 · vite 6.4.6 · **209 modules** · `dist/index.html` **2,975,053 B** · SHA-256 **`B8070AC1DBD3062574B400433817F90524150A2F1797422C3498994CB1632035`** · gzip 637.92 kB · 单文件内联（`index-*.js`/`style-*.css` 各 1） |
| dist 文件面 | 5 文件：`index.html` / `manifest.webmanifest` / `sw.js` / `icons/icon-192.png` / `icons/icon-512.png` |

---

## 8. 反向自证（5 发，逐发见红，逐字节还原）

| 发 | 改点 | 红项 | 还原 |
| --- | --- | --- | --- |
| **A 摘帧表入口** | `RowBreakdownDrawer.vue` 的入口容器 `v-if="skill?.hits?.length"` → `v-if="false"`（−14 B） | `damageIntegerDisplay` 静态断言 + `skillSegmentFrameEditor` SSR 入口，**18 项中 2 红** | `git checkout` ⇒ sha `F53D5E96…BAC556` **相同** |
| **B 摘覆盖注入** | `factorySource.js` 删 `applySkillSegmentOverrides(input.skillSegmentOverrides)`（−38 B） | `skillSegmentOverrides` 的 teamStore 覆盖生效用例，**20 项中 1 红** | sha `9241268A…59B158` 相同 |
| **C 摘段执行** | `html` 的 `_segmentPlanOf` 首行插 `return null`（+24 B） | `test-engine` **3 红 / 705**（C706 动作起点行 0 条、C707 段账 1 条、C708 滞留全空） | sha `8D5DC9CA…69E981B` 相同 |
| **D 摘 `c01`** | `data/角色-面板.js` 删 `"respSkill":"c01",`（−18 B） | `test-engine` **4 红**（C347/C547/C552/**C704**）+ `schema-check` **1 条硬错 exit 1** | sha `F8B99D45…217CA5` 相同 |
| **E 摘一致性闸** | `data/角色-技能.js` 把 `e02` 的 `hits` 压成单段 `[140.29]`（−5 B） | `test-engine` **2 红**（C701 点名「漂泊者-导电|e02 官方[56.12,84.17] 现[140.29]」＋ C702 双 code 不一致） | sha `9B16F185…E1F59ED` 相同 |

> 说明：E 的 5 字节变化只改数据；`baseline-run` 对这类数据修复是**看不见**的（420 卡不含这些技能）——牙齿在 C701/C702，与主库上一批同口径。

---

## 9. 边界与未完成项（照实写）

1. **段表生产数据仍是 `pending-video`**：千咲 `r21`、坎特蕾拉 `变11`、绯雪 `r11`、赞妮 `z13` 四条 `segments` 的 `status="pending-video"`、`endFrame=0`、所有 `steps` 帧位 `0`；schema **C8 硬拦**「未校准却填帧」。要真开段执行必须**逐帧看视频**录 60fps 帧位并标 `calibrated:true`（规格见 114 §2；工具 `_scripts/segments/extract-frames.mjs`、`hits-to-segments.mjs` 已就位，后者只填 `damageFrame` 实测值，其余 `null` 待人工）。
2. **段基准 17 例是注入 fixture**（`_scripts/segments/seg-baseline.expect.json`），不是生产帧；`seg-lazy-probe` 证明「无段计划时 segMode 0/1 逐位相同」。
3. **`test-engine@sandbox` 在 verify-all 里恒为 SKIP**（需独立受限令牌子会话）——两档串行由 §7.2 单独补跑，**不计入九闸的 9/9**。
4. **旧版单文件 html 未改**：它本来就是整数口径；其 ECharts 纵轴「万」刻度仍是 1 位小数（缩放轴标签，非伤害值）。若要求连轴标签也取整，属下一批（需同步 `domtest` 的图表断言）。
5. **未合入来源侧自有报告**（`_work` 在 lane 侧被忽略）：本报告取代之。
6. **未推送、未提交** `ui-v2/dist`（gitignore）、`_export/`、`ui-v2.zip`；**未做**桌面/浏览器自动化。
7. `AGENTS.md` 的「最新进度」与 `_memory/MEMORY.md`/`WORKLOG.md` 由末位 docs 提交更新；`机制交流/98`、`112` 本批**未加节**（本批不是机制近似变更，无 `DATA_APPROX` / J 类增减）。

---

## 10. 交付物

| 项 | 路径 |
| --- | --- |
| 本报告 | `_work\skill-segments-frame-editor-main-integration.md` |
| 规格 / 实施 / 审查 | `机制交流\114-技能分段规格（阶段0冻结）.md`、`115-技能分段实施记录.md`、`116-技能分段审查记录.md`（均含集成注与 C 号顺延） |
| 段管线 | `_scripts\segments\`（README / extract-frames / hits-to-segments / make-fixture / seg-baseline / seg-lazy-probe / fixtures×4 / expect） |
| 构建产物 | `ui-v2\dist\index.html`（2,975,053 B／`B8070AC1…1632035`）等 5 文件（登记交付卡片，**不提交**） |
| 反向日志 | `.jxai\tmp\seg-integ\reverse\`（`A.log`~`E.log` + `summary.json`） |
| 闸日志 | `_work\verify\seg-frame-main-integ-2\*`、`_work\verify\tier-restricted\*` |