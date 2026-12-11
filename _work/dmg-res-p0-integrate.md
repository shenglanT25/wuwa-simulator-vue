# dmg-res-p0-integrate · 四角色资源接真 · 正式集成报告

- 克隆：`C:\002START\ww-parallel\lane-dmg-res-p0-integrate`（`--no-hardlinks`；`.git\objects\info\alternates` **不存在**，fetch 后再核一次仍不存在 ⇒ 与主库不共享对象）
- 分支：`parallel/dmg-res-p0-integrate`（起点 `033da344`＝主库当前 HEAD）
- 来源：pilot 克隆 `C:\002START\ww-parallel\lane-dmg-res-p0-3`（分支 `parallel/dmg-res-p0-3`，HEAD `ebbc77b7`，报告 `_work\dmg-res-p0-3.md`）
- 时间：2026-12-12
- 性质：**pilot → 正式接入统一运行时**。只迁四角色资源声明/规则/轴级字段 + 必要的模型与运行时支持；
  不跑九闸（`verify-all`）、不构建 `dist`/8787、不推送。

---

## 0. 一句话结论

pilot 的四角色资源已在本克隆按「统一资源模型」正式落地：**9 条资源 / 16 条规则 / 6 个轴行与轴级输入**进 `data/机制-状态.js`；
新断言 **C746–C749**（**不沿用 pilot 的 C743–C746** —— 那三个编号在 `033da344` 已被 B4 运行时断言占用）全绿；
模型包 **51 包 264 资源 → 52 包 273 资源**，逐资源准入 **273/273 supported、0 blocked**；
**全库 417 条真轴「flag 关 vs 开」逐位一致（差异 0）**，默认臂 vs 显式关闭臂 0 差异；
**伤害数字一位不动**（W-01：资源不足不抹技能其他后果）。

| 角色 | 落了什么 | 条目 | 断言 | 伤害 |
|---|---|---|---|---|
| 卡卡罗 | 残忍 3 / 杀意 5 / 杀戮武装 11 秒窗 | 3 资源 · 5 规则 | C746 PASS | 0 变动（z11 `[2699.6956397402155]`、z21 逐位同） |
| 卜灵 | 卦象 4 枚 / 阴阳相生派生 flag | 2 资源 · 3 新规则（+2 条改口） | C747 PASS | 0 变动（z01 `[970.2857003888176]`） |
| 坎特蕾拉 | 迷离 5 / 颤栗 3 / 蜃境 8 秒窗 / 水中回数 | 2 资源（+2 已有）· 3 规则 · 1 轴级输入 | C748 PASS | 0 变动（窗/迷离只进账本） |
| 西格莉卡 | 句点 100 / 符文 4（上限是表达式） | 2 资源（+4 已有）· 5 规则 | C749 PASS | 0 变动（z11 `[835.2550498854447]`） |

---

## 1. 与 pilot 的四处增量（本批真正新增的工作）

| # | 项 | pilot 状态 | 本批做法 | 为什么必须变 |
|---|---|---|---|---|
| 1 | 断言编号 | C743–C746 | **改 C746–C749**（`add("C74x")`、变量名 `c746/n746…` 一并改） | `033da344` 的 C743/C744/C745 已是 B4 运行时的 loader 接线 / 构建确定性 / 准入全库实测；照搬会撞号 |
| 2 | 编译期适配器 | 不认「条件式 keep」写法 ⇒ 坎特蕾拉蜃境窗进 `window.partial` | `_scripts/resource-model-adapter.mjs` 新增 `KEEP_TERNARY` 并给 `openSpecOf` 传 `rid` 做自引用校验 | 运行时 `_rmOpenSpecOf` 早就有这条分支（B5a），编译期没有 ⇒ 编译门槛 `blocksB1c=1 / windows.partial=1`，生产包不能内联 |
| 3 | schema C25 | 要求「至少一条 `role="open"` 写点」 | C25 放宽为「**至少一条 `role="open"/"refresh"` 写点**」＋ 1 条常驻正例 | 蜃境的唯一开窗写点就是保留式续期（`t <= res.k ? res.k : t + N`）；它同样带事件（on/phase/when），引擎有处可挂 ⇒ 原判据过严 |
| 4 | 准入冻结 | 264 / 51 包 | `ADMISSION_POLICY` 264→**273**，冻结件 `--write` 重算；`test-engine`（C743/C744 读数）、`ui-v2/tests/resourceModelRuntime.test.js`、`resource-model-runtime-selftest.mjs` 里的 `51/264` 硬数改 `52/273` | 新增 9 条资源、卡卡罗从「无资源」变成「有 3 条」⇒ 多出第 52 个角色包 |

夹具两侧同步（沿用 B4 口径，**机制断言一律从 0 起**）：

- `FULL_KEYS`：新增 `"卡卡罗": ["残忍","杀意"]`、`"卜灵": ["卦象"]`，`西格莉卡` 补 `"符文","句点"`。
- C416（轴级输入清单）：`defs` 与 `keys` 两处都加 `ktlWater5`，并断言 `o.defs.ktlWater5 === 0`（缺外参 ⇒ 默认 0，不凭空造数字）。

---

## 2. 四角色落地（逐条）

| 角色 | 资源 | max | 默认 | 轴行字段 | 生成 | 消耗 / 清空 | 门 |
|---|---|---|---|---|---|---|---|
| 卡卡罗 | 残忍 | 3 | 3 | `kkCr` | 灭杀指令 e1/e2/e3 命中 +1 | 仁慈 z11 `min(res.残忍,3)` | `if: t > res.kkSAUntil`（窗内禁获） |
| 卡卡罗 | 杀意 | 5 | 5 | `kkSy` | 狂噬影狱 a11–a15 命中 +1 | 死告 z21 `min(res.杀意,5)` | `if: t <= res.kkSAUntil`（只在窗内） |
| 卡卡罗 | kkSAUntil | 9999 | −99 | — | 变01 → `t + 11` | 过期自然失效 | — |
| 卜灵 | 卦象 | 4 | 4 | `blGx` | a2 +1／a4·空1·e01 +1 | 山雷颐 z01、雷山小过 z11 各 `min(res.卦象,2)` | — |
| 卜灵 | yinyang | flag | false | — | `res.shaoyin && res.shaoyang`（同拍） | — | — |
| 坎特蕾拉 | 迷离 | 5 | 5 | `klm` | 4 条已知 + `ktlWater5`（回数，默认 0、只补一次） | 蛰幻/暗涌/掠影 −1（B0 已有） | `gen:"unknown"` + `genWhy` |
| 坎特蕾拉 | 颤栗 | 3 | 3 | `klz` | 消耗迷离时 +1（B0 已有） | 感知汲取 a31 全部（B0 已有） | — |
| 坎特蕾拉 | ktlShelUntil | 9999 | −99 | — | z11 → **`t <= res.ktlShelUntil ? res.ktlShelUntil : t + 8`**（不刷新） | 迷离归 0 → `-99` | 读法 `t < win && res.迷离 > 0` |
| 坎特蕾拉 | ktlWater | flag | false | — | 内部簿记（一次性） | — | — |
| 西格莉卡 | 句点 | 100 | 100 | `xgJd` | 符语本源 z11 +50 | 我即语义 q21 `all` | — |
| 西格莉卡 | 符文 | `res.句点 >= 50 ? 4 : 2` | 4 | `xgFw` | a11/s21 +1、q01/q11 +1 | 符语本源 z11 `min(res.符文,2)` | 上限随句点（真表达式） |

数据侧读数（本克隆实测，`node` 现读 `data/机制-状态.js`）：资源 **242 → 251（+9）**，规则 **552 → 568（+16）**，
轴行/轴级字段 **116 → 122（+6）**；`DATA_APPROX` 新增 5 条（卡卡罗 2、卜灵 1、西格莉卡 2）。

规则顺序契约（沿用 pilot 的现场教训，已写进数据注释）：

- 卡卡罗 `rules[0]` 必须仍是 C6 猎杀影（C477 登记表与 C643 按**下标**引用）⇒ 新规则一律追加在末尾。
- 坎特蕾拉「迷离归 0 ⇒ 关窗」必须排在 take 规则**之后**、同一 `phase:"pre"`（`if` 读实时值）。
- 西格莉卡「符文 take」与 v429「日灵能量两档 take」**分两条**：`_steps` 的 `env.removed` 只记最后一次 take。

---

## 3. 新断言 C746–C749（四件套：生产调用 / 成对臂 / 改坏必红 / 逐字节还原）

| 断言 | 名字 | 生产调用 | 成对臂 | 现场改坏必红（实测 → 应然 → 还原） | 还原 |
|---|---|---|---|---|---|
| **C746** | 卡卡罗 残忍3/杀意5/杀戮武装11s窗 | 真 `runSimulation`（`runFull()` 夹具）＋ `Mech.initTeam`/`seedAxis` | 满值 3/5 ↔ 显式 0；窗内 ↔ 窗外 | 摘 z11 take ⇒ **3**（应 0）；窗长 11→1 ⇒ 窗内杀意 **0**（应 1）；摘 a11 的 `if` ⇒ 窗外杀意 **1**（应 0）；摘 e1 的 `if` ⇒ 窗内残忍 **1**（应 0） | ✓ |
| **C747** | 卜灵 卦象4枚/阴阳相生 | 同上 | 卦象 4 ↔ 0；只少阳 ↔ 少阳+手填少阴 | 摘 take ⇒ **4**（应 2）；摘 `yinyang`（两个写入点同摘）⇒ **false**（应 true）；摘 a2 gain ⇒ **0**（应 1） | ✓ |
| **C748** | 坎特蕾拉 迷离5/颤栗3/蜃境8s窗 | 同上 | 迷离 5 ↔ 0；窗内再放 z11 ↔ 过期后；`ktlWater5` 0 ↔ 2 | 摘 set ⇒ **−99**（应 10）；窗改 `t+8` ⇒ 第二次 **13**（应 10，即刷新了）；摘一次性 `if` ⇒ 水中补记 **4**（应 2） | ✓ |
| **C749** | 西格莉卡 符文4/句点100 | 同上 | 句点 100 ↔ 0；符文 4 ↔ 0；上限 2 ↔ 4；q21 前 ↔ 后 | 摘 take ⇒ 符文 **4**（应 2）；`max` 4→9 ⇒ **5**（应 4） | ✓ |

实测读数（`node _scripts/test-engine.mjs`，逐条摘录）：

| 断言 | 关键读数 |
|---|---|
| C746 | 声明 残忍 `[3,3]`／杀意 `[5,5]`／窗 `[9999,-99]`、轴行 `["kkCr",3,3]`／`["kkSy",5,5]`；变01@2 ⇒ 窗 **13**；残忍 窗内 **0**（禁获）/窗外 **1**；杀意 窗内 **1**/窗外 **0**；z11 −3 ⇒ **0**、z21 −5 ⇒ **0**；W-01 逐位同 `true/true` |
| C747 | 卦象 `[4,4]`、阴阳相生 `[true,false]`；z01 −2 ⇒ **2**（0 起 **0**，少阳仍 `true`，dmg 逐位同 `true`）、z11 −2 ⇒ **2**；获取 a2/a4/空1/e01 各 **1**、满 4 再获取 **4**；只少阳 `false` / 少阳+手填少阴 `true` |
| C748 | 迷离 `[5,5]`、颤栗 `[3,3]`、窗 `[9999,-99]`、`gen=unknown`（`genWhy` 125 字）；窗 z11@2 ⇒ **10**、再 z11@5 ⇒ **10**（不刷新）、z11@11 ⇒ **19**；连扣 5 次 ⇒ 迷离 **0**、窗 **−99**；水中回数 默认 **0** / 填 2 ⇒ **2**（只补一次）/ 还原 **0** |
| C749 | 句点 `[100,100]`、符文 `max=res.句点 >= 50 ? 4 : 2`（init 4）；z11：句点 **100**（夹上限）、符文 **2**（0 起 **0**）、句点 0 起 → **50**；获取 a11/s21/q01/q11 各 **1**；上限随句点：句点0 ⇒ **2**、句点100 ⇒ **4/4**；q21 清空句点 ⇒ **0** |

---

## 4. 模型包与准入变化（前后对照）

| 指标 | `033da344`（前置） | 本批 | 差额 | 原因 |
|---|---|---|---|---|
| 编译角色包 | 51 | **52** | +1 | 卡卡罗从 0 资源变成 3 资源 ⇒ 新出包 |
| 资源（pilot 条数） | 264 | **273** | +9 | 四角色 9 条新资源 |
| 编译包总数（含 4 通用） | 59 | 59 | 0 | — |
| `windows` | 53 | **55** | +2 | `kkSAUntil` / `ktlShelUntil` |
| `windows.partial` | 0 | **0** | 0 | adapter 支持条件式 keep 后归零（修前实测 **1**） |
| `blocksB1c` | 0 | **0** | 0 | 修前实测 **1**（= 上面那条 partial） |
| 准入 supported / blocked | 264 / 0 | **273 / 0** | +9 / 0 | 9 条新资源全部结构合规 |
| 六维 `window` supported | 52 | **54** | +2 | 两条新窗 |
| 六维 `write` supported | 258 | **267** | +9 | 9 条新资源的写口 |
| 六维 `unknown` supported | 11 | **12** | +1 | 迷离 `gen:"unknown"` |
| `reader` / `target` | 35 / 3 | **35 / 3** | 0 | 本批不给资源接乘区读者（W-01 只记账） |

生成件与冻结件：

| 文件 | 变化 |
|---|---|
| `ui-v2\build\resourceModelPackagesData.js` | 重新生成（`--write`），608,185 B；`--check` PASS；跨进程两次构建 sha256 `5fb43aeb53b9f373…`、bytes 586,704 |
| `_scripts\resource-model-admission.json` | 重新冻结（`--admission --write`）：resources=273 / supported=273 / blocked=0，sha256 `e8fb7c8e9a18c1dc4f2072f290f58d67bca90f84511334d8d2323bc76c300a2c`；`--check` PASS（含 adapter/schema 的 bytes·sha256·锚点行号重算） |

---

## 5. 两处必要引擎支持（含反向自证）

### 5.1 编译期适配器：认「条件式 keep」写法

`_scripts\resource-model-adapter.mjs`（+19 行）：

```js
const KEEP_TERNARY = /^\s*t\s*<=\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*\?\s*res\.\1\s*:\s*t\s*\+\s*([\d.]+)\s*$/;
// openSpecOf(w, rid)：KEEP_EXPR / KEEP_TERNARY 都要求引用的就是被写这个资源键本身
```

与运行时 `_rmOpenSpecOf` 的 keep 分支**逐字同源**（运行时那条是 B5a 就有的，编译期缺一条 ⇒ 两边不对称）。

| 步骤 | 实测 |
|---|---|
| 改坏（不认这条写法） | `GATE FAIL blocksB1c = 0: 1`、`GATE FAIL windows.partial = 0: 1`，报「坎特蕾拉.ktlShelUntil：开窗写点不在数据层」⇒ 生产包不能内联（C743/C744/C745 一起红） |
| 改回（加 `KEEP_TERNARY`） | `resources=280 windows=55（partial 0）blocksB1c=0 errors=0 violations=0 reconcile=ok(0)` |

### 5.2 schema C25：`role="refresh"` 也是开窗写原语

`_scripts\resource-model-schema.mjs`（+21 行，含 1 条常驻正例）：

- 判据：`openWrites = writes.filter(w => w.role === 'open' || w.role === 'refresh')`；`opens[]` 非空而一条都没有 ⇒ 仍判 `C25` 红（原红例保留）。
- 新常驻正例（`SELFTEST_CASES`）：把样例的写点改成 `role:"refresh"` + `t <= res.kkSAUntil ? res.kkSAUntil : t + 11`、`opens[0].refresh="keep"` ⇒ 期望 `ok:true`。
- 读数：`[resource-model-schema:selftest] PASS cases=91 failed=0`（改前 90 例）。

### 5.3 运行时 fail-closed 现场取证（生产桥 `ui-v2/src/engine/bridge.js`）

| 臂 | 读数 |
|---|---|
| 正常（坎特蕾拉 z11@2、z11@5、a21@11） | legacy total `6269.810673252343` ＝ 模型接管 total `6269.810673252343`；`坎特蕾拉.ktlShelUntil` 准入 `status=supported`、`dimensions.window=supported`；账本两行：`t=2 −99→10`、`t=5 10→10`（**不刷新**由运行时再现） |
| 改坏（把开窗写法改成支持集外 `… : t + 8 + 0`） | 整个资源 **未准入**：`坎特蕾拉.ktlShelUntil：未准入（写点 坎特蕾拉.ktlShelUntil#set2 开窗/续期写法不在支持集（只认 t + N、t + (表达式)、keep 三种）；规则 3 写 ktlShelUntil 但模型没有对应条目）`；该键账本 **0 行**；total 仍 == legacy（fail-closed 按资源隔离） |
| 还原 | `status=supported`、total 回原值 |

---

## 6. 全库对拍

| 对拍 | 命令 | 读数 |
|---|---|---|
| 417 条真轴（flag 关 vs 开） | `node _scripts/resource-model-runtime-verify.mjs --json` | rotations **417**、diffs **0**、admission **273/273**、exit 0 |
| 默认臂 vs 显式关闭臂 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off --json` | 417 / 0 差异；默认臂 `compiled=1 effective=1`、关闭臂 `compiled=1 effective=0`、exit 0 |
| 准入冻结件 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | `CHECK PASS resources=273 supported=273 blocked=0`，sha256 同上 |
| 基准卡全库 | `node _scripts/baseline-run.mjs` | **1246/1246 通过**、权威(verified) 漂移 0、未核(pending) 漂移 0、exempt 1、用时 7,649 ms |
| 反向自证清单 | `node _scripts/baseline-run.mjs --selftest` | **19/19 改坏全部被抓到** |

> 覆盖缺口如实登记：417 条基准轴里**没有任何一条含坎特蕾拉 z11**（`grep` 全量 rotations，无 `skill === 'z11'` 的坎特蕾拉行），
> 所以蜃境窗在**指纹/基准**这两道闸里「看不见」，它的行为只由 C748 与上面 §5.3 的现场探针守。这是覆盖面缺口，不是鉴别力缺口。

---

## 7. 测试读数（本机实测，全部来自本克隆）

| 闸 | 命令 | 读数 |
|---|---|---|
| 引擎 | `node _scripts/test-engine.mjs` | **全部通过（746 项）**，exit 0（含 C746–C749；C743 报 `52 包/273 资源内联=true`、runtime 专项子进程 `pass=20 fail=0`） |
| 基准 | `node _scripts/baseline-run.mjs` | 1246/1246 ｜ 漂移 0 ｜ exit 0 |
| 结构契约 | `node _scripts/schema-check.mjs` | `S0 H0 W0 / S0b H0 W0 / S1 H0 W0 / S2 H0 W0 / S3 H0 W71 / S4 H0 W1 / S5 H0 W0`，结论：结构契约通过，exit 0 |
| 相位-字段踩点 | `node _scripts/phase-fields.mjs` | `现有 582 条 rules（含通用块 14 条）… 踩点 0 条`，`RESULT: PASS` |
| 运行时专项 | `node _scripts/resource-model-runtime-selftest.mjs` | `classes=7 passed=7 failed=0`；七项改坏必红；包与结果逐字节还原 |
| 运行时准入 | `--admission --check` | PASS（273/273/0） |
| ui-v2 全量 | `node --test tests/`（`ui-v2` 目录） | **451 tests / 451 pass / 0 fail** |
| 路径纪律 | `node _scripts/check-paths.mjs` | 扫描 350 个代码文件，违规 0，PASS |
| 文档漂移 | `node _scripts/doc-code-drift-check.mjs` | 检查 11 份文档，违规 0，PASS |
| 文本 lint | `node _scripts/agent-text-lint.mjs --root . --strict-path-refs` | `RESULT: PASS | errors=0 warnings=0 failedChecks=0` |
| lint 自证 | `agent-text-lint --selftest` / `node --test _scripts/agent-text-lint.test.mjs` | 16/16 PASS ／ 17 tests / 17 pass |

---

## 8. UI 入口（Wu 口径：入口 / 输入项 / 输出处）

| 入口 | 位置 | 说明 |
|---|---|---|
| 轴行资源起始值（**5 个新输入**） | 轴表「资源」列（`DATA_AXIS_FIELDS.<角色>.fields`，数据驱动渲染 `number` 输入框） | 卡卡罗 `kkCr`（残忍 0–3，默认 3）、`kkSy`（杀意 0–5，默认 5）；卜灵 `blGx`（卦象 0–4，默认 4）；西格莉卡 `xgFw`（符文 0–4，默认 4）、`xgJd`（句点 0–100，默认 100）。**填 0 = 显式从 0 起**；留空 = 保留声明侧初值 |
| 轴级输入（**1 个新输入**） | 轴表上方「轴级输入」条（`DATA_AXIS_FIELDS._axis`，`setAxisIn()` 渲染） | `ktlWater5`「坎特蕾拉·水中每 5 秒【迷离】回数」，`min 0 / max 999 / def 0`。默认 0 = 不补记；填 n ⇒ 轴内**首次命中**时 +n（受上限 5 夹取）、只补一次 |
| 输出①：资源流转台账 | 「资源流转」面板（逐行前后值/差值） | 9 条新资源与 2 个窗字段逐行显示前后值与差值；窗字段显示时刻数值（−99 = 关） |
| 输出②：资源异常 | 行检查器 / 轴行状态徽章 / 异常事件条（`resourceAnomalySource`） | 迷离带 `gen:"unknown"` ⇒ 生成侧在她自己的行上显示「生成未知」+ `genWhy`；消耗侧按「已知量够不够」提示（够 ⇒ 非阻塞） |
| 输出③：卡/网 | 计算卡「机制状态」区 | 窗与资源值按帧显示（与既有 `mist`/`xing` 同形） |

本批**没有**新增 UI 组件、没有改布局：5+1 个字段由 `DATA_AXIS_FIELDS` 的现有渲染器直接吃掉（ui-v2 451 项全绿，含 catalog 掉队守恒断言）。

---

## 9. 剩余待裁（不猜、不改数字；本批新增标 ★）

| # | 事项 | 现状 | 影响面 | 我的倾向 |
|---|---|---|---|---|
| D-1 | 卡卡罗 C3「杀戮武装期间 导电伤害 +25%」仍读轴行条件术语 `kk_c3_elem` | 窗已建但不改它的读者 | 改读者会**动数字** | 等 Wu 拍；若要接，单开一条「窗→C3 读者 + 基准重锁」 |
| D-2 | 卡卡罗 `变01` 的 `castTypes`=「变奏」而原文幻影蚀刻是共鸣解放 | 窗按 code 开、不读 castTypes ⇒ 不受影响 | C5 落点 | 单开一条核 |
| D-3 | 残忍/杀意生成粒度：每个**命中事件** +1（现口径）vs 每次施放 +1 | 每命中 +1（与千咲锯环残响同口径） | 五段普攻 +5 | 原文「命中目标时」⇒ 按命中；请拍 |
| D-4 | 卦象/符文的**牌型与顺序**（艮/震、期望/答问）与两枚同型/异型的伤害差 | 只计枚数 | 需要「有序队列」原语 | 等模型（119 §5 已列缺口） |
| D-5 | 卜灵 艮为山/震为雷/鬼门占卦三条**治疗型/失败型**重击无伤害条目 ⇒ 消耗无事件源 | 只能手填 `blGx` / 前置少阴 | 卦象消耗无法自动记账 | 要给技能库补条目，或新增「治疗型技能」事件源 |
| D-6 | 坎特蕾拉「水中每 5 秒 +1」用 `ktlWater5` **回数一次性补记**近似 | 默认 0；只补一次；只影响她自己的行 | 时间分布无法表达 | 等环境态/在场事件源；届时删 `ktlWater` 与那条规则 |
| D-7 | 句点被 q21 清空后，已累积的 4 枚符文是否塌缩到 2 | 不塌缩（`max` 只在下次写入夹取） | 只影响展示（符文无乘区读者） | 原文只写「累积上限」⇒ 不塌缩，请拍 |
| D-8 | 西格莉卡「句点 100 时可放 q21」「100 点时【专注】不生效」 | 未建门（W-01）；【专注/回声】整块未建模 | 需专注/回声模型 | 与 1412 的专注/回声一起排 |
| ★D-9 | **C25 放宽**（`role="refresh"` 也算开窗写原语） | 已放宽 + 常驻正例 | 校验器契约变化，影响后续所有窗口资源 | 判据是「引擎有无事件可挂」⇒ 我判放宽正确；请复核 |
| ★D-10 | **adapter 支持集新增条件式 keep**（与运行时对齐） | 已加 `KEEP_TERNARY` + 自引用校验 | 编译期/运行时对称性 | 建议保留（否则两边不对称，蜃境窗永久 partial） |
| ★D-11 | 蜃境窗在 417 条基准轴里**无轴覆盖** | 只有 C748 与现场探针守 | 指纹/基准看不见 | 下一批补一条含 z11 的输出轴卡（不改数字，只补覆盖） |
| ★D-12 | 准入冻结策略 264→273 已随批改口 | 冻结件 sha256 已更新 | 任何 future 批改数都要重跑 `--admission --write/--check` | 建议把「policy 数字随资源数变」写进 B 系列说明，避免下次再被当漂移 |

---

## 10. 下一批建议

1. **补覆盖**（D-11）：给坎特蕾拉加一条含 z11 的输出轴卡（浮潜幻海 → 蜃境窗），让基准/指纹真正看见这个窗；
   同时把卡卡罗的「窗内/窗外」做一条对照卡（现有断言够，但指纹看不见）。
2. **接读者要单独立批**（D-1）：卡卡罗 C3 消费者从条件术语改成读 `kkSAUntil`，必须逐行归因 + 重锁基准，不能与本批混。
3. **未知量转真值**（D-6）：环境态事件源（水中/区域内）是四角色之外还有一类机制的公共缺口，建议单开原语批。
4. **有序队列原语**（D-4）：卦象（艮/震）与符文（期望/答问）共用，做一次就解锁两人；这是「牌型」类资源的唯一入口。
5. **卜灵三条无伤害重击**（D-5）：要么补技能条目，要么新增「治疗型技能」事件源 —— 后者还能顺带解决其它角色的治疗型重击。
6. 建议把「准入 policy 数字随资源数变」写进 `119`/B 系列说明（D-12），否则每批都会被 `--check` 当成漂移。

---

## 11. 提交与边界

提交（**显式路径、不推送**）：

```
git add data/机制-状态.js _scripts/schema-check.mjs _scripts/test-engine.mjs
git add _scripts/resource-model-adapter.mjs _scripts/resource-model-schema.mjs
git add _scripts/resource-model-runtime-verify.mjs _scripts/resource-model-runtime-selftest.mjs
git add _scripts/resource-model-admission.json ui-v2/build/resourceModelPackagesData.js
git add ui-v2/tests/resourceModelRuntime.test.js _work/dmg-res-p0-integrate.md
git commit -m "..."
```

本批**不做**（边界）：

1. 不跑九闸（`verify-all`）、不跑 `--vs-archive` 指纹、不构建 `dist`/8787/`ui-v2.zip`。
2. 不推送（`git push` 一次也没跑）。
3. 不动 baseline 卡与指纹（`baseline-run` 只读跑；1246 张卡 0 漂移）。
4. 不扩角色、不给任何资源接乘区读者（伤害逐位不动）。
5. `ui-v2\node_modules` 是指向主库的 **junction**（README 之外、被 `ui-v2/.gitignore` 忽略）—— 仅为跑 `node --test`，**未提交**。
6. 克隆的 `.git` 独立、无 alternates；为做三方对齐临时 `git fetch` 过 pilot 分支（`refs/remotes/pilot/*`），**未推送、未改主库**。