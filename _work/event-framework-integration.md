# EV 事件框架集成 —— lane-ev1（通用事件框架）＋ lane-ev2（Vue 事件编辑器）合入主库

- 派单：数字助理 2026-12-05 18:14（本会话为**唯一集成会话**）
- 工作区：`C:\002START\鸣潮伤害模拟器2` ｜ 主库起点 `5d4a075e4b02aad11503582a96d15670de66b900`（wave6 集成回执）
- 两路克隆：`C:\002START\ww-parallel\lane-ev1`（`parallel/ev1`，`dca04dc`）、`C:\002START\ww-parallel\lane-ev2`（`parallel/ev2`，`6be7579`），**共同基点同为 `5d4a075`**
- 只做：`git fetch` ＋ **逐层 cherry-pick（ev1 → ev2）**，每层先跑 `test-engine` / `baseline-run` / `schema-check`，EV2 层额外跑 `ui-v2` 全量（外部 Wiki JSON = `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`）；集成后全量重生成、指纹归因、`verify-all --tag ev-final --vs-archive`、受限令牌档串行四闸 + 哈希
- **不做**：`ui-v2/dist` 构建、触碰 `_export/` 与 `ui-v2.zip`、推送（仓库无远程）

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 提交链 | `aa7e4b0`(ev1) → `b07c91d`(ev2) → **`920ca5f`（集成：戳记重生成 + ui-v2 三处胶水）** → 末位 docs |
| 编号 | **C666 / C667 一字未改**（EV1 自带）；EV2 无新 C 号，本会话**不新增 C 编号** |
| 逐层三闸 | ev1：`test-engine` **663**（661+2）｜`baseline-run` **1200/1200**·漂移 0/0·闸0 ✓·闸2 19/19｜`schema-check` H=0（W73）｜指纹 4067 行·差 0<br>ev2：**663**｜**1200/1200**·漂移 0/0｜H=0；外加 `ui-v2` 全量 **94/94 · 0 失败 · 0 跳过** |
| 集成胶水 | **3 处，全在 `ui-v2` 的构建期观测/测试夹具**（原版引擎与 `data/` **0 行**改动）：切片白名单补模式时间线整族、余焰终值快照锚点跟随 EV1 新块、`axisEvent.test.js` 的 Vite root 改 `fileURLToPath` |
| 全量重生成 | `baseline-gen --relock=verified` ⇒ 60 / 296 / 181 / **288** / **374**；**60 卡去戳记后 0 内容差异**、`relock.oldValues` **0 条**、374 轴卡与 checklist 无变化；四条 KPI **一位未动** |
| KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** |
| 指纹归因（vs wave6） | 60 角色 / 234 段轴 / **4067 行逐行比对：差异 0 / 未登记 0 / 硬失败 0** —— **条件不达（D396）**，三条独立证据见 §5.2；新档 `_backup\ev-final\post\fp-archive-ev-final.json`（tag `ev-final`，4067 行） |
| 九闸 | `verify-all --tag ev-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 44.7s** |
| 两档 | 完全访问档见 §6（`ev-final` 44.7s ＋ 交付 HEAD `ev-final-head` 44.1s）；**受限令牌档**子会话 `5fc40e114a64285af1`（`workspace-write`，工作区 = 项目根，HEAD `b1db1a7` 跑前=跑后）四闸 exit 0 ＋ **12 件受测件哈希 0 项不一致**，回执见 §7 |
| 登记 | **无新增 J 号**；**J-127（洛瑟菈切模态）由 EV1 解除**（切模态 = 窗口提前终止，C667 守门）；`DATA_APPROX` 仍 **28 / wired 13**（本批 +0 / −0） |
| 未做 | 未构建 `ui-v2/dist`、未推送（仓库无远程）、未把事件行写进任何指纹轴/基准卡（见 §5.2） |

---

## 1. 逐层合入与三闸

### 1.1 lane-ev1（通用事件框架）

`git fetch C:\002START\ww-parallel\lane-ev1 parallel/ev1` ＋ `git cherry-pick dca04dc` ⇒ **`aa7e4b0`**，7 文件 / +1,039 −33，**无冲突**。

- 引擎：统一事件契约 `{t, chr, event, mode?, target?, hpAfter?, note?}`（五类 `damaged / revive / fieldEnter / modeSwitch / lockOn`）、**一个**通用派发器 `Mech.eventStep`、`Mech.modeAt/modeBefore` 模式时间线、`_axisPlay` 建立时**唯一摘除点**摘掉事件行、主循环每行开头 `_fireEvent`（同刻事件早于该刻命中、同刻按轴序 `(t, 轴下标)` 双键）、轴末尾补派 + `modeTLEnd()`。
- 数据：`DATA_STATES.洛瑟菈.stack.juan.mode="霜渐"` / `stack.jiao.mode="声骸"`；三条 `modeWin:true`（`ls_yy_gndeep` / `ls_gy_res` / `ls_gy_skl`）。
- 静态闸：`schema-check` **S5c-2**（六条硬校验）+ `phase-fields` 五档（17 → **22 档位**）。
- 测试：**C666**（六组：形状 / 五类真派发 / `anyChr`+`excludeSelf` / 同刻顺序 / 不产生命中·伤害·资源 / 未知类型拒收）+ **C667**（六组：声明形状 / 时间线读口 / 清层+切回不复活 / 旧窗不复活+永久条目仍在 / 新模态生效 / 反向）。

| 闸 | 原文读数 |
|---|---|
| `test-engine` | **全部通过 (663 项)**，exit 0 |
| `baseline-run` | **1200/1200 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 = 60 卡 / 374 轴 / 296 / 181 / 288 / 1；闸1b 三处逐字；闸2 19/19 |
| `schema-check` | 结论：结构契约通过（H=0，W = S3 72 / S4 1） |
| `migrate-fingerprint` | 4067 行 · 差异 0（见 §5） |

### 1.2 lane-ev2（Vue 桌面/手机事件编辑器）

`git fetch C:\002START\ww-parallel\lane-ev2 parallel/ev2` ＋ `git cherry-pick 6be7579` ⇒ **`b07c91d`**，17 文件 / +668 −37，**无冲突**（与 EV1 改动文件无交集）。

- 新增 `ui-v2/src/rotation/axisEvent.js`（五类标签 + `normalizeEventRow`）、`AxisEventDialog.vue`（桌面/手机共用编辑器）；`RotationView.vue` / `AxisRowFields.vue` / `rotationStore.js`（`appendEvent` / `updateEvent` / 复制·删除·排序共用）接同一模型；`bridge.js` 保留事件字段并**过滤旧引擎零伤事件命中 + 重映射 `autoSources`**；`planFile.js` / `importAxisCard.js` 允许合法事件行；`CharSlotCard.vue` 暴露「默认模态」。
- `build/autoSourceTrace.js`：J-119 后旧锚点 `srcSkill: ev.skill,` 消失 ⇒ 改在 `expandAuto` 调用处补 `srcRow: ev._rowIdx`（**构建期观测，不改原版引擎**）。
- 定向测试 `axisEvent.test.js` 5 项；全量 **94/94**。

| 闸 | 原文读数 |
|---|---|
| `test-engine` | **全部通过 (663 项)**，exit 0 |
| `baseline-run` | **1200/1200 通过**｜权威漂移 0｜未核漂移 0｜exempt 1 |
| `schema-check` | 结论：结构契约通过 |
| `ui-v2` 全量 | **94/94 · 0 失败 · 0 跳过**（含 374 张轴卡 / 3394 条命中对拍；外部 Wiki JSON 只读提供） |

---

## 2. 集成胶水（3 处，全部在 `ui-v2` 构建期/测试面）

> 两路各自在自己的克隆里全绿，但**克隆目录是纯 ASCII 路径**（`ww-parallel\lane-ev{1,2}`），主库是 `鸣潮伤害模拟器2`；同时 EV1 动了 `runSimulation` 的收尾结构。三处问题都在**合起来才暴露**，按语义修，**不动原版引擎与 `data/`**。

### 2.1 `ui-v2/build/legacySource.js` — 切片白名单补「模式时间线整族」

- **症状**：`ui-v2` 全量首跑 **31/94**，几乎所有引擎相关用例红，`ReferenceError: modeAt is not defined`。
- **根因**：`sliceEngine` 是**白名单切片**（`core` / `plan` / `effects` / `helpers` 四段），`helpers` 逐条按语句锚点摘录。EV1 把 `modeOfChr` 拆成 `__MODE_TL` / `modeTLInit` / `modeTLEnd` / `modeTLCursor` / `_modeAtX` / `modeAt` / `modeBefore` / `_modeBaseOf` 八条独立语句，**都不在名单里** ⇒ `Mech` 导出对象与 `runSimulation` 引用它们时 ReferenceError。
- **修法**：`helpers` 数组补这八个名字（注释写明「漏一个就是 ReferenceError」）。**不是放宽判据**：切片仍是白名单，多一条少一条都由 `sliceEngine` 的 `locate` 硬失败。

### 2.2 `ui-v2/build/blazeTraceSource.js` — 余焰终值快照的锚点跟随 EV1 新块

- **症状**：修完 2.1 后 `_blaze is not defined`（`baseline-run`/`ui-v2` 双红）。
- **根因**：原锚点是 `      }\n      const endT = …`（**主循环的 `}` + 下一行**），注入点因此落在**循环体内最后一行** —— `const _blaze = hooks?.blaze` 是 iteration 局部，只能在体内读。EV1 在 `}` 与 `const endT` 之间插了「轴末尾补派事件 + `modeTLEnd()`」⇒ 若把锚点收成单行 `const endT`，注入点跑到循环**外**，`_blaze` 越界。
- **修法**：锚点改回**带 `}` 的两行**、第二行取 EV1 新块的注释首行（`      }\n      // ★ lane-ev1：轴末尾之后还剩的事件行`），注入点回到循环体内最后一行；两行都唯一，锚点再变会**显式报错**（`engineObservation.replace` 的既有判据），不会静默跳过。
- **自证**：探针 `createTeamStore()` ⇒ `error=""`、`members=[jin, shou, zhe]`、`plan_jin` 总伤 **1,091,341.219778283**（与 C5 常量逐位一致）。

### 2.3 `ui-v2/tests/axisEvent.test.js` — Vite root 必须 `fileURLToPath`

- **症状**：`桌面表格与手机卡片共用事件入口` 红，`Failed to load url /src/rotation/RotationView.vue … Does the file exist?`（**只在主库中文路径下**；EV2 克隆是 ASCII 路径，所以它自测绿）。
- **根因**：`root: new URL('../', import.meta.url).pathname.replace(/^\//, '')` —— `.pathname` 在中文目录下是**百分号编码**（`/C:/002START/%E9%B8%A3%E6%BD%AE…`），Vite 拿它去 fs 找 ⇒ 目录不存在。
- **修法**：改 `fileURLToPath(new URL('../', import.meta.url))`，与既有 `rotationRender` / `singleTarget` / `skillOriginal` / `helpers/componentHost` **同一写法**；测试断言一字未改。

### 2.4 修完后的 ui-v2 读数

`axisEvent.test.js` **5/5**；全量 **94/94 · 0 失败 · 0 跳过**（与 EV2 克隆内读数一致）。

---

## 3. 全量重生成（戳记刷新，数值 0 漂移）

### 3.1 是否需要重锁：**不需要**，但需要重生成戳记

- 两路都**不改任何数值**（逐层 `baseline-run` 漂移 0/0、四条 KPI 一位未动）。
- 但 `manifest.engine.htmlSha` 与 60 张卡的 `generatedAt` / `engine` 戳记跟着引擎走了：集成前 `htmlSha = e527f65f…`、`engine.git = ada7fe1`，当前 HTML 已是 `3ab6acba…`、HEAD `b07c91d`。**戳记过期会让「基准数字对应哪份引擎」这条证据链断掉**，所以按先例跑一次 `--relock=verified`。

```
node _scripts\baseline-gen.mjs --relock=verified --reason="ev1/ev2 集成：…数值 0 漂移、仅戳记刷新（htmlSha/generatedAt）"
```

### 3.2 结果

| 项 | 读数 |
|---|---|
| 计数 | 60 角色 / 296 单技能 / **181 对比** / 288 注入 / **374 轴**（与 wave6 逐项相同） |
| 变化面 | **61 文件**：60 张 `cards/*.json`（仅 `generatedAt` / `engine`）＋ `manifest.json`（戳记 + relock 记录）；**374 张 `rotations/*.json` 字节未变** |
| 去戳记比对 | 60 卡逐文件 canonical（去 `generatedAt` / `engine`）**0 内容差异** |
| `relock.oldValues` | **0 条**（没有 from→to，因为没有任何数字变动）；`relock.history` 滚动追加本批一条 |
| `manifest.counts` | `{"panels":60,"cases":296,"comps":181,"units":288,"exempt":1,"rotations":374}` |
| checklist | 由 `baseline-run` 重写（仅「基准生成时间 / 引擎」两处） |
| 四条 KPI | `plan_jin 1091341`｜`plan_zanfei 2319469`｜`plan_zanfei_50s_ref 5495161`｜`plan_jin_60s_ref 3761131` **一位未动** |

### 3.3 为什么不按 wave5/wave6 的「先回退数值变动文件」

那两步做的是「把本批**数值变动**的文件回退到 from 基准，好让 `relock.oldValues` 记全 from→to」。本批**数值变动的文件数 = 0**，没有 from→to 可记；回退反而会把戳记也退回去。⇒ 直接在当前树上生成，`oldValues` 空是**事实**而不是遗漏（`--reason` 已写明）。

---

## 4. 生成后逐闸复读（提交前）

| 闸 | 读数 |
|---|---|
| `test-engine` | **全部通过 (663 项)**，exit 0 |
| `baseline-run` | **1200/1200 通过**｜权威漂移 0 / 未核漂移 0 / exempt 1｜闸0 `60/374/296/181/288/1` 六项与 manifest 逐项相等｜闸1b 三处逐字｜闸2 19/19 |
| `schema-check` | 结论：结构契约通过（H=0，W73 = S3 72 / S4 1） |
| `phase-fields` | **PASS · 踩点 0 条**（438 条 rules；22 档位） |
| `migrate-fingerprint` | 4067 行 · 差异 0（新档 `_backup\ev-final\post\fp-archive-ev-final.json`，tag `ev-final`） |

---

## 5. 指纹归因（vs `_backup\wave6\post\fp-archive-wave6.json`）

### 5.1 读数

```
【存档比对 · --vs-archive】存档 …\_backup\wave6\post\fp-archive-wave6.json
  存档标记：schema ww-fp-archive/1 ｜ tag wave6 ｜ git 7c2d21d ｜ at 2026-12-05T09:42:20.828Z
  结果：60 角色 / 234 段轴 / 4067 行逐行比对 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0
结论：✓ 与存档逐行等价（差异行 0 == 登记行 0；累计逐轴 === ）
```

**0 行差异、0 硬失败**；每轴「累计 / 指纹」两侧逐位相同（如 `33088.090041507050 / 33088.090041507050`、`d118d85b = d118d85b`）。

### 5.2 为什么是 0 行 —— 条件不达（D396），三条独立证据

1. **指纹轴里没有事件行**：`_scripts/migrate-fingerprint.mjs` **全文 0 处 `event`**（轴定义只写技能行）。
2. **基准卡网里没有事件行**：`_scripts/baseline/rotations/*.json`（374 张）**0 处 `"event"`**。
3. **数据侧轴里没有事件行**：`data\方案-预设.js` **0 处 `event:`** ⇒ 四条预设/参考轴都不含事件行。

⇒ 所有指纹轴 `__MODE_TL === null`，模态读点走原 `_modeBaseOf`（**逐字不变**）；`_axisPlay` 的事件行摘除对无事件行轴是**空操作**；`fieldEnter` 本批**不自动派发**（`initTeam` 里没有任何事件调用），t=0 行为逐位不变。

**这不是「没接线」**：机制本体由三层守门 —— **C666**（五类真派发 / 同刻顺序 / 事件行零伤命中 / 未知类型拒收）、**C667**（模式时间线 / 切模态清层 / 旧窗不复活 / 新模态生效 / 反向）、**`schema-check` S5c-2 + `phase-fields` 22 档位**（事件类型×派发点 + 规则字段矩阵）。`schema-check` 另有一条：**「轴里有事件行、却一条规则接它」→ 告警**（事件只进旁路账 = 白写）。

### 5.3 覆盖面缺口（照实登记）

- 指纹 `AXES` 不含**事件行轴**（这是本批新增的事件模型，尚无用例）⇒ 今天 0 差异**不能**证明「事件行在真实长轴上不改变任何数字」；该性质由 **C666⑤**（真轴 `plan_zanfei` 67 行追加 4 条事件行：KPI 与命中数逐位相同；反向把一行换成真技能行 ⇒ 命中 +1 且 KPI 必变）承担。
- 建议下一批补一条**指纹事件轴**（如 `洛瑟菈` 全轴带 `modeSwitch`），把 C667 的行为面接进指纹体系。

---

## 6. 九闸（完全访问档）

```
node _scripts\verify-all.mjs --tag ev-final --vs-archive _backup\ev-final\post\fp-archive-ev-final.json
```

| 闸 | 读数 |
|---|---|
| fingerprint | **4067 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0** |
| baseline-run | **1200/1200 / exit 0**｜闸0 ✓｜闸2 19/19 |
| test-engine | **663 项 / exit 0** |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话，**跳过≠通过**）⇒ 由 §7 补齐 |
| schema-check | **H=0｜W 73（S3 72 / S4 1）/ exit 0** |
| audit-duplicates | ⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | 真分支 0 处 / exit 0 |
| phase-fields | 踩点 0 条 / PASS / exit 0 |
| domtest | 9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜44.7s**；明细 `_work\verify\ev-final\*.log`。

**交付 HEAD `b1db1a7` 复跑**：`--tag ev-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 44.1s**（逐项读数与上表逐字相同），明细 `_work\verify\ev-final-head\*.log`。

---

## 7. 受限令牌档（串行四闸 + 受测件哈希）

子会话 **`5fc40e114a64285af1`**（`workspace-write`，工作区 = 项目根，HEAD `b1db1a7` 跑前=跑后），全程未提权。

### 7.1 回执：四闸 exit 0、受测件零变动

| 闸 | exit | 关键读数 |
|---|---|---|
| `node _scripts\test-engine.mjs` | **0** | 末行 `全部通过 (663 项)`；`FAIL` 行 **0** 条；跳过 1 处（见下） |
| `node _scripts\baseline-run.mjs` | **0** | `汇总：1200/1200 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 5254 ms`；`结论：✓ 全绿（退出码 0）` |
| `node _scripts\schema-check.mjs` | **0** | `结论：结构契约通过`；加载 16 文件缺 0；**H 全 0**（S0/S0b/S1/S2/S3/S4/S5）；**W 73 = S3 72 / S4 1** |
| `node _scripts\migrate-fingerprint.mjs --vs-archive …\fp-archive-ev-final.json` | **0** | `60 角色 / 234 段轴 / 4067 行逐行比对 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`；`结论：✓ 与存档逐行等价` |

闸2 内嵌读数（原文）：**闸0** `60 角色卡 / 374 轴卡（其中预设方案 4） / 单技能 296 / 对比 181 / 注入 288 / exempt 1 —— 与 manifest.counts 六项逐项相等；文件面 434 个全部在位、全部可解析；角色名 60 个与 manifest.roles 一致`｜**闸1b** `✓ 三处逐字相等`｜**闸2** `19 类`。

### 7.2 唯一跳过（跳过 ≠ 通过）

C454「verified 只能人工置位」项内的 **CLI 子判据**：`spawnSync 被拒：EPERM`（受限令牌沙箱起不了子进程）。被跳过的只是「CLI 退出码」这一层，`humanMark`/`assertRef` 三条拒绝路径（缺 `--by` / 缺 `--ref` / 空话 ref）的**函数级**判据照旧硬判通过；**CLI 层由完全访问档 §6 补齐**（该脚本在 `verify-all` 里真跑）。

### 7.3 受测件守恒

| 项 | 结果 |
|---|---|
| 受测 **12 件** sha256 + 字节数（跑前 vs 跑后） | **不一致项数 0** |
| HEAD 跑前 / 跑后 | `b1db1a7cc17fd35e9d2fad5878aba15271b4bcd1` = 同值 |
| `git status --porcelain` 跑前 / 跑后 | 完全相同，仅 2 项非空：`?? _export/`、`?? ui-v2.zip`（跑前已存在、未触碰） |
| `_scripts\baseline\report\manual-checklist.md` | 被 `baseline-run` 重写（落在跑测窗口内），但**与 HEAD 版逐字节相同**（`sha256 2e50e272…806b983` / 254,551 B、`git diff` 为空）⇒ 生成件自证「重写同一份」 |
| 抽报关键件 | `鸣潮伤害模拟器.html` = `3ab6acba…258b1c` / 1,251,450 B；`data/机制-状态.js` = `eb88b586…c59a93` / 758,683 B；`_scripts/test-engine.mjs` = `0dc589dd…c923dc` / 3,276,771 B |

日志目录：`.jxai\tmp\ev-final-sandbox\`（`te.txt` / `base.txt` / `schema.txt` / `fp.txt` / `hash-pre.txt` / `hash-post.txt` / `head-pre.txt` / `head-post.txt`）。

**两档项数一致**：663 / 663、1200 / 1200、4067 / 4067、H=0 / H=0。

---

## 8. 边界与未做

1. **事件行不进任何基准卡/指纹轴** —— 见 §5.3 覆盖面缺口。
2. **`hpAfter` / `target` 目前只作表达式与旁路账**：本批没有「扣血 / 死亡判定」接线（属另一批）。
3. **事件规则不支持 `write`**（协奏能量回流 / 偏谐槽 / 目标状态都要「本次命中」上下文）；写上去由 `schema-check` 判红，不静默丢弃。
4. **`fieldEnter` 不自动派发**（初始编队无事件源，t=0 行为不变）；`lockOn` 有事件类型但数据侧暂无消费者。
5. **`ui-v2/dist` 未构建**（派单明确「暂不构建 dist」）；`_export/`、`ui-v2.zip` 未触碰、未入库。
6. **仓库无远程、未推送**。

---

## 9. 文件清单（本会话提交面）

| 提交 | 文件 |
|---|---|
| `aa7e4b0`（ev1 cherry-pick） | `鸣潮伤害模拟器.html`／`data\机制-状态.js`／`data\增益-BUFFS.js`／`_scripts\test-engine.mjs`／`_scripts\schema-check.mjs`／`_scripts\phase-fields.mjs`／`_work\parallel-lane-ev1.md` |
| `b07c91d`（ev2 cherry-pick） | `_memory\{MEMORY,WORKLOG}.md`／`_work\parallel-lane-ev2.md`／`ui-v2\{README.md,build/autoSourceTrace.js,src/engine/bridge.js,src/plans/planFile.js,src/rotation/*,src/team/*,tests/axisEvent.test.js}`（17 文件） |
| `920ca5f`（集成） | `_scripts\baseline\cards\*.json`（60）／`_scripts\baseline\manifest.json`／`_scripts\baseline\report\manual-checklist.md`／`ui-v2\build\legacySource.js`／`ui-v2\build\blazeTraceSource.js`／`ui-v2\tests\axisEvent.test.js`（65 文件 / +266 −575） |
| 末位 docs | `_work\event-framework-integration.md`／`机制交流\112-*.md` §7.133／`机制交流\98-*.md` §45／`AGENTS.md`／`_memory\{MEMORY,WORKLOG}.md` |