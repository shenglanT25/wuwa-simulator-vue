# parallel/resource-anomaly-owner-filter · 资源异常串台修复（归属过滤）

- 工作区：`C:\002START\ww-parallel\lane-event-dodge-success`（独立克隆）
- 分支：`parallel/resource-anomaly-owner-filter`，起点 `10a0b076`（`git fetch origin` 后从主库拉取）
- 日期：2026-12-12　｜　不推送、不碰主库
- 报告人：小星

---

## 0. 结论

| 项 | 结果 |
|---|---|
| 现象 | 队伍 **绯雪 / 洛瑟菈 / 穗穗** 时，穗穗的**延奏行**显示「本行生成【命弦·本流】」—— 那是**千咲**的资源 |
| 根因① | `_raAll()` 是**全库声明表**（60 角色，不分队伍），`resAnomalyScan` 直接拿它扫本轴 ⇒ 不在队里的角色也参与判定 |
| 根因② | `_raDeclOf` 把「`anyChr` 且无 `when` 的未知 gain」记成 `genSkills:['*']` + `genAnyChr:true` ⇒ 通配符匹配**任意角色的任意行** |
| 修法 | ①`resAnomalyScan` 只扫**当前 TEAM 成员**声明；②通配（无技能上下文）来源**只贴资源所有者本人的行**；③有明确 `skills` 的跨角色来源仍归「发生那一行」 |
| 判据 | 新增 4 条测试；把源码回退到改前跑同一批用例 ⇒ **3 条必红**（改坏必红），另 1 条（③）在改前也绿 = **回归守卫**（修 ② 不许打断 ③） |
| 读数 | ui-v2 **486/486**；test-engine **823/823**；baseline **1255/1255**（漂移 0）；schema **H=0 W=72**（与改前同数）；九闸 8 通过 / 0 失败 / 1 跳过 |

---

## 1. 现象复现（改前）

生产件的判定链：`ui-v2/build/resourceAnomalySource.js`（唯一判定处）→ `result.resourceAnomalies` →
`ui-v2/src/rotation/resourceAnomaly.js` 的 `rowAnomalyView()` → `RowResourceAnomaly.vue` 的「本行生成【…】」。

改前实测（`simulateAxis`，team = 绯雪/洛瑟菈/穗穗，rows = 绯雪 a21 / 穗穗 r21）：

```
genRows keys: [ '0', '1' ]
 row 0 [["千咲","命弦本流","a21",true]]     ← 绯雪的普攻行 → 千咲的资源
 row 1 [["千咲","命弦本流","r21",true]]     ← 穗穗的延奏行 → 千咲的资源（Wu 报的现象）
```

原因两处（缺一不可）：

1. `_raAll()` 遍历 `window.DATA_STATES` 的**全部角色**，不区分本轴队伍 ⇒ 千咲不在队里也被扫；
2. 千咲【命弦·本流】的「随时间持续获得」是 `on:"hit"` + `anyChr` + **无 `when`** 的规则，
   `_raSkillsOf()` 对无 `when` 的规则返回 `['*']`，于是 `_raDeclOf` 记 `genSkills:['*']`、`genAnyChr:true`；
   判定侧 `isGen = (owner || genAnyChr) && (genSkills.includes(skill) || genSkills.includes('*'))`
   ⇒ 任何角色的任何技能都命中。

---

## 2. 修法（`ui-v2/build/resourceAnomalySource.js`，判定层唯一改动处）

### ① 只扫当前 TEAM 成员的声明

```js
const teamChars = new Set();
for (const r of (Array.isArray(rows) ? rows : [])) if (r && r.chr) teamChars.add(String(r.chr));
const teamScoped = teamChars.size > 0;
...
for (const decl of _raAll()) {
  if (teamScoped && !teamChars.has(decl.chr)) continue;   // 不在队里 ⇒ 本轴状态里根本没有它的格
```

TEAM 口径 = **本轴真正出现的角色**（`rows[].chr`），不新增入参、不改 `_raAll()` 的缓存（`_raDecl()` /
`readResourceFixes()` 仍按「所有者 + 资源键」查，不受影响）。`rows` 为空时不过滤，行为与改前一致（防御分支）。

### ② 通配来源只贴「所有者本人」的行

```js
const wildcardGen = decl.genSkills.indexOf('*') >= 0;                 // 无技能上下文（时间驱动 / 只写 on:"hit"）
const explicitGen = decl.genSkills.filter(name => name !== '*');      // 声明里点名了技能的来源
...
const owner = rec.chrName === decl.chr;
const skillHit = explicitGen.indexOf(skill) >= 0;
const isGen = owner ? (skillHit || wildcardGen) : (decl.genAnyChr && skillHit);
```

「随时间获得 / 每 X 秒 +1」这类来源**没有技能上下文**，贴到队友行等于凭空给别人的行加一条生成归因。

### ③ 明确点名技能的跨角色来源仍归「发生那一行」

`decl.genAnyChr && skillHit`（非所有者行 + 声明里**点名**了本次技能）⇒ 归因保留。
例：西格莉卡【日灵能量】/【语义的共鸣】由**队友的声骸技能**驱动，秧秧·玄翎【羽誓】由队友附加虚湮效应驱动 ——
这类「点名了触发源」的跨角色来源照旧显示在发生那一行（本修复不动它）。

> 判定层没有新增任何角色名：`audit-role-branches` 真分支 **0 处**。

---

## 3. 测试（`ui-v2/tests/resourceAnomaly.test.js`，15 → 19 条）

| 用例 | 判据 |
|---|---|
| **改口**：行检查器 settings（原断言 r21 行显示命弦本流） | 保留「千咲**本人**的 r21 行显示命弦本流」，注释改口为「只贴本人行，不再贴本轴每一行」 |
| **新**：owner-filter · off-team 不显示 | FX 队伍（千咲不在队）rows = 绯雪 a21 / 穗穗 r21 / 洛瑟菈 r21 ⇒ `genRows === {}`、`items === []`、穗穗行无任何生成归因 |
| **新**：owner-filter · 同队也不串队友 / 本人行仍显示 | QX 队伍 rows = 千咲 a01 / 穗穗 r21 ⇒ 千咲行有（命弦本流 + 锯环残响）、**穗穗行无**；rows = 千咲 a01 / 千咲 r21 ⇒ 两行都有 |
| **新**：owner-filter · 明确跨角色来源仍归因（合成数据） | 用**生产判定源码**原样求值 + 合成 `DATA_STATES`（`anyChr` + `when.skills:['x1']` + 未知 gain）⇒ 队友施放 x1 那一行仍带生成归因；x2 不贴；无生成记录的行不贴 |
| **新**：owner-filter · 通配来源（`anyChr` + 无 `when`）合成数据 | 队友行不贴、所有者行仍显示 |

合成数据为什么这么做：生产数据里目前**没有**「`anyChr` + 点名技能 + 未知 gain」的资源（③的形状），
所以用 `raScanHarness()` 把 `build/resourceAnomalySource.js` 的字符串源码 `new Function` 求值、只替换
`window.DATA_STATES` —— **测的是生产判定本体，不是副本**。

### 改坏必红（反向自证）

把 `resourceAnomalySource.js` 回退到改前（`git checkout --`）再跑同一批用例：

```
✖ owner-filter：不在队伍里的角色资源不贴任何行（绯雪/洛瑟菈/穗穗 的延奏行）
✖ owner-filter：同队也不串到队友行；通配来源只贴所有者本人行
✖ owner-filter：通配来源（anyChr + 无 when）在合成数据上也只贴本人行
ℹ pass 16   ℹ fail 3
```

第 4 条（③跨角色归因）在改前也是绿的 —— 它守的是**反向风险**：修 ② 时不许把 ③ 一起关掉。

---

## 4. 测试读数

| 闸 | 读数 |
|---|---|
| `ui-v2 npm test` | **486/486**（改前 482；本节新增 4 条） |
| `test-engine` | **823/823**（本分支基线 `10a0b076` 即 823 项；未新增 C 号） |
| `baseline-run` | **1255/1255**，闸0 ✓，权威/未核漂移 **0** |
| `schema-check` | **H=0**，W=72（S3 71 / S4 1，与改前同数） |
| `audit-duplicates` | ⑥=0 ｜ ⑦=0 |
| `audit-role-branches` | 真分支 **0 处** |
| `phase-fields` | 踩点 0 条 PASS |
| `domtest` | 9/9 支 |
| `fingerprint` | 4253 行 / 差异 0 |
| `verify-all --final` | **8 通过 / 0 失败 / 1 跳过**（`vs-archive` 无存档、`test-engine@sandbox` 需受限子会话），skipLedger 2，退出码 1 来自「SKIP>0」（脚本第 686 行），不是失败 |

> 本批**只动 UI 判定层与它的测试**：数据（`data/`）、引擎（`鸣潮伤害模拟器.html`）、资源模型包、准入矩阵
> 一位未变 ⇒ 伤害/资源读数理论上零漂移，实测与断言一致（baseline 0 漂移、指纹 0 差异）。

---

## 5. 涉及文件

| 文件 | 改动 |
|---|---|
| `ui-v2/build/resourceAnomalySource.js` | 判定层三处：TEAM 过滤（`teamChars`）、`wildcardGen`/`explicitGen` 拆分、`isGen` 二分（owner / 跨角色点名）；注释写明根因与口径（注意：本文件是 `String.raw` 模板串，注释里不能出现反引号） |
| `ui-v2/tests/resourceAnomaly.test.js` | 原 r21 用例改口；新增 4 条 owner-filter 用例；新增 `raScanHarness()`（生产源码 + 合成数据） |
| `_work/resource-anomaly-owner-filter.md` | 本报告 |
| `_memory/WORKLOG.md` | 认领表记一行 |

---

## 6. 边界与后续

1. **只改 UI 判定层**：`resourceAnomalySource.js` 是 `result.resourceAnomalies` 的唯一判定处，UI 三处（轴行状态 / 行检查器 / 异常事件条）都读它 ⇒ 一处修，三处同时生效；引擎与原版 HTML 一行未动。
2. **`rows` 为空时不过滤**：没有 TEAM 上下文时保持改前行为（没有任何记录也不会产生条目）；若将来有「无 rows 也要预判」的需求，要显式传 team。
3. **`_raAll()` 缓存不变**：TEAM 过滤发生在**每次扫描**里，不在缓存里，避免「换队后缓存串台」。
4. **未改的口径（有意）**：`genRows` 仍然按「声明者 = 资源所有者」记录（`chr` 仍是千咲），只是不再贴到别人行上；消费方/被动方的阻塞判定完全未动。
5. 提交：显式路径，**不推送**。