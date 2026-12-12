# 穗穗延奏「手改」死字段清理 · UI 修复报告（`suisui-outro-ui-cleanup`）

> 派单：数字助理 2026-12-12 22:51（协调确认 22:55：本批**占用** `C:\002START\ww-parallel\lane-event-dodge-success` 工作树；
> 资源异常批 `0f174f16` 已在另一分支保全，不抢工作树）。
> 本批只做**显示层 + 数据文案**修复，不动任何机制数值、不动用户轴存档、不推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 分支 | `parallel/suisui-outro-ui-cleanup`，从 **`10a0b076`**（穗穗两条形态能量倍率公式）起，`origin` 起 fetch 到 `02d4ad6f` |
| 提交 | **见 §7**（显式路径，4 个文件 + 本报告，`git add -f`） |
| 病根 | 用户轴第 18 步 `pre:600 / flag:true`：`pre` 在穗穗**无读者**（`on:"manual"` 规则 0 条），输入框按 `preUsable=false` 隐藏，`parseRowOverrides` 以旧行为底 ⇒ **值永远删不掉**，徽章永久「手改」；`DATA_AXIS_HINTS["穗穗|延1"].pre` 旧文案还把「前置」写成「延奏时消耗的点数」⇒ 主动把人往死字段引 |
| 修复 | ① 文案改成事实 + 指向 `ssXwFfx`（-1 自动）｜② 行检查器给「清除」入口（`__clear` 落点 fail-closed）｜③ 三条新测试 |
| 关键裁定 | **`flag`（满足）不随同清除** —— 它有通用读者（`if (duet && _flag)` 视为有同奏 + Buff `needFlag` 门），清掉会静默改数值。只想去徽章 = 取消勾选那一步（两条动作，UI 已写明） |
| 读数 | ui-v2 **485/485**（+3）｜test-engine **823/823**｜baseline **1255/1255 漂移 0**｜schema **结构契约通过**｜三个 lint **PASS** |
| 数值不变 | 同一份轴（`pre:600/flag:true` → 清 `pre` → 再取消 `flag`）总伤 **51,189.51884853863** 三态逐位相同，翾舞 **8.5 / 14.5 秒**（2 次）不变 |

---

## 1. 只读排查复核（与本批实测一致）

| 事实 | 证据 |
|---|---|
| 用户轴存档在 `C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json`（`active="01绯洛穗-冒烟"`，68 行）第 18 步（索引 17）`t=7.58 穗穗 延1` 带 `pre:600`、`flag:true` | 全轴仅 2 行带额外字段（另一行是绯雪 a02 的 `segPlan/switchPolicy`） |
| 穗穗 `on:"manual"` 规则 **0 条** ⇒ `preUsable=false` | 全库 17 条 manual 规则分别在 清宵/西格莉卡/爱弥斯×2/陆·赫斯/莫宁×2/嘉贝莉娜/仇远/弗洛洛/赞妮/达妮娅×3/心×2/卜灵 |
| 「前置」输入按 `preUsable` 隐藏，提示只写「本技能没有「前置」读者」 | `ui-v2/src/rotation/RowOverrideForm.vue`（`v-if="settings.preUsable"` / `data-pre-hidden`） |
| `parseRowOverrides` 以 `{ ...input.rows[index] }` 为底 ⇒ 未出现在 draft 的键永不删除 | `ui-v2/build/rowOverridesSource.js` |
| `pre`/`flag` 的引擎读者 | `pre`/`flag` → `on:"manual"` 规则 env（`鸣潮伤害模拟器.html:7486-7494`）；`flag` **另有**通用读者：`duet.stacks` 视为有同奏（`12731`）、Buff `needFlag` 门（`10280`） |
| 死字段对数值零影响（清前/清后逐位相同） | 本批测试 + 只读排查的 A/B 实跑（总伤、命中数、`xwDone` 全等） |

---

## 2. 修复 ① 数据文案：不再把人引向 `pre`

`data/机制-状态.js` · `DATA_AXIS_HINTS["穗穗|延1"]`

| 字段 | 旧 | 新 |
|---|---|---|
| `pre` | 「延奏时消耗的点数（轴级 ssXwFfx）」 ← **指向死字段** | 「—（本行不读「前置」）」 |
| `flag` | 「≥200/≥400/≥600 → 1/2/3 次【翾舞】」 ← 暗示勾选能改档位 | 「—（「满足」只按通用口径视为有同奏）」 |
| `note` | 只写「芳菲信=0 不派生翾舞…」 | 「消耗【芳菲信】走下方轴级输入 `ssXwFfx`：**-1 = 自动读真实【芳菲信】（默认）**、0 = 显式不消耗、>0 = 覆盖；档位 ≥200/≥400/≥600 → 1/2/3 次【翾舞】，间隔 `ssXwIv`（默认 6 秒）。行内「前置」没有读者、**不清任何档位**…」 |

> `note` 正是行检查器「轴级输入 · 整条轴共用」框上方渲染的那一行（`RowAxisInputs.vue` 的 `data-axis-hint`），
> 所以「消耗量该填哪」现在与输入框同屏可见。

---

## 3. 修复 ② 行检查器：看得见 + 清得掉

### 3.1 引擎侧判据（`ui-v2/build/rowOverridesSource.js`）

```js
deadFields: (!readers.pre && Number(row.pre) > 0)
  ? [{ key: 'pre', label: '前置', value: Number(row.pre) }] : [],
```

- 与 `preUsable` **同一份判据**（`rowInputReaders` → 命中本技能的 `on:"manual"` 规则），不另造第二套。
- **只报 `pre`**：`flag` 有通用读者（见 §4），不算死字段。

清除落点 `parseRowOverrides` 新增 `__clear` 分支，**fail-closed**：

| 情形 | 行为 |
|---|---|
| 键不是 `pre` / 空数组 / 非数组 | `RangeError('只能清除「前置」这一列…')` |
| 本技能「前置」**有** `on:"manual"` 读者 | `RangeError('本技能的「前置」被数据规则读取，不能清除')` |
| 本行本来没有 `pre` | `RangeError('本行没有「前置」值')` |
| 合法 | `delete row.pre`（其余字段一律不动） |

### 3.2 界面（`ui-v2/src/rotation/RowOverrideForm.vue`）

「前置与条件」分区内新增两块（带 `role="note"`）：

- `data-dead-fields`：**本行还存着引擎不读的字段：前置 600 —— 它不改变任何数值（伤害 / 翾舞次数都不动），只是让状态列显示「手改」。[清除]**
- `data-flag-reader-note`（仅 `row.flag && !preUsable` 时）：说明「满足前置／条件」**有**通用读者、故不随同清，
  只想去徽章请自己取消勾选后再「应用到本行并重算」。

「清除」按钮直接派发 `{ __clear: ['pre'] }`（不走 `draft`——这些字段根本没有输入框，draft 里永远没有它们的键），
判据留在引擎侧复核，UI 不自作主张。

**用户操作（入口）**：
1. 轴页点第 18 步「穗穗·延1」→ 右侧「行检查器」→「本行设置」→「前置与条件」→ 点「清除」⇒ 徽章里的「前置」项消失。
2. 同一分区取消勾选「满足前置／条件」→「应用到本行并重算」⇒ 徽章全清。
3. 真要素控制消耗档位：同页「轴级输入 · 整条轴共用」→ `穗穗·延奏消耗【芳菲信】（覆盖）` 填 **-1**（自动，默认）/ 0 / 数值。

---

## 4. 为什么不顺手清 `flag`

| 读者 | 位置 | 说明 |
|---|---|---|
| `on:"manual"` 规则 env | `鸣潮伤害模拟器.html:7486-7494` | 穗穗 0 条（所以 `pre` 死） |
| 同奏 | `12719-12731`：`if (duet && _flag) { duet.stacks = max(1, stacks); duet.until = t + stackDur }` | **任何角色**勾「满足」都视为获得 1 层【同奏】 |
| Buff 门 | `10280`：`if (b.needFlag && !ev.flag && Cond.gate(...) !== true) continue` | 声明 `needFlag` 的 Buff 靠它开门 |

⇒ `flag` **不是死字段**，清掉就是「静默改数值」（正是本批要消灭的那类错）。本批只清 `pre`，并在 UI 里把这件事写清楚。

---

## 5. 测试（新增 `ui-v2/tests/rowDeadFieldCleanup.test.js`，3 项）

轴形与用户存档同形：`r1` 开【山河水境】→ `e11` 进濯雨时 → 两次 `z1` 把【芳菲信】顶到 507.638（≥400 档）→ `延1`（`pre:600/flag:true`）→ 洛瑟菈切人。

| 断言 | 读数 |
|---|---|
| ① 病状：`preUsable=false`、`deadFields=[['pre',600]]`、徽章 `["手改"]` | ✓ |
| ② 清 `pre`：行上 `pre` 键消失、`flag` 保留、`deadFields=[]`、徽章仍 `["手改"]`（只剩 flag 项） | ✓ |
| ③ **数值不变**：总伤 `51,189.51884853863` 三态逐位相同；`xw1` 命中时刻 `[8.5, 14.5]` 与每笔伤害数组逐位相同 | ✓ |
| ④ 再取消 `flag`：徽章 `[]`，总伤/逐笔伤害/翾舞仍逐位相同 | ✓ |
| ⑤ 反面臂：`__clear:['mult']`、`[]`、`'pre'`(字符串) 一律拒绝且**方案对象引用不变**；莫宁 z21（`preUsable=true`）清 `pre` 被拒、值仍 100 | ✓ |
| ⑥ UI：`data-dead-fields`/`data-flag-reader-note`/`data-pre-hidden` 均渲染，「清除」点击派发 `[{__clear:['pre']}]` | ✓ |

### 全量读数

| 命令 | 读数 |
|---|---|
| `cd ui-v2 && npm test` | **485 / 485 pass**（起点 482，+3） |
| `node _scripts/test-engine.mjs` | **全部通过（823 项）**，rc=0 |
| `node _scripts/baseline-run.mjs` | **1255/1255**；权威漂移 **0** / 未核漂移 **0** / exempt 1；`闸1b` 三方交叉 ✓、`闸1c` verified 144 张 ✓；**不重锁** |
| `node _scripts/schema-check.mjs` | 结论：**结构契约通过** |
| `node _scripts/agent-text-lint.mjs` | `PASS | errors=0 warnings=0 failedChecks=0` |
| `node _scripts/assertion-contract-lint.mjs` | `PASS | blocks=0 complete=0 incomplete=0` |
| `node _scripts/active-doc-duplication-lint.mjs` | `PASS | documents=4 paragraphs=46 duplicateGroups=0` |

> 本批**不跑九闸**（数据补丁收尾口径），上面是派单指定的四项 + schema 兜底。

---

## 6. 边界与未做

| 项 | 说明 |
|---|---|
| 不动用户轴存档 | `ui-v2\.workspace\workspace.json` 一个字节没改；用户在第 18 步自己点一次「清除」即生效（或在旧轴导入时保留死值也不会改数值） |
| 旧单页 UI（`鸣潮伤害模拟器.html`） | 行表本来就有「⚠前置未接」提示（`17067`），本次未加清除按钮；用户路径是 ui-v2（8787 服务的是 `ui-v2/dist`） |
| 未构建 dist / 未碰 8787 | 派单未要求；上一批（`10a0b076`）的 dist 与本批无关 |
| 未推送 | 按派单，只本地提交 |
| `_work/` 报告 | `.gitignore:23` 覆盖，提交用 `git add -f` |

---

## 7. 提交与工作树

- 分支：`parallel/suisui-outro-ui-cleanup`（起点 `10a0b076`）
- 提交：**本分支 HEAD**（父 `10a0b076`），`5 files changed, 349 insertions(+), 1 deletion(-)`
  —— 本报告随该提交入库，故不写死 40/8 位 hash：以 `git log -1 --oneline parallel/suisui-outro-ui-cleanup` 为准。
- 文件：

```
 data/机制-状态.js                       |  10 +++++++++-
 ui-v2/build/rowOverridesSource.js       |  24 ++++++++++++++++++++++++
 ui-v2/src/rotation/RowOverrideForm.vue  |  31 +++++++++++++++++++++++++++++++
 ui-v2/tests/rowDeadFieldCleanup.test.js | 122 +++++++++++++++++++++++++++++++++++++
 _work/suisui-outro-ui-cleanup.md        |  本报告（git add -f）
```

- 收尾：`git status --short` **空**（工作树干净），未切到其它分支；`0f174f16`（资源异常批）在它自己的分支上，未被本批触碰。