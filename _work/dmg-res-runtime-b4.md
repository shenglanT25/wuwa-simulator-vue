# B4 · 伤害资源统一模型：生产包全覆盖 + 迁移准入 + UI/旧轴兼容（仍默认关闭）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b4`
> 分支：`parallel/dmg-res-runtime-b4`｜起点 `7523e2cb`（主库当时 HEAD）｜`--no-hardlinks`、`.git` 独立且 **无 alternates**
> 边界：**未跑九闸、未 build、未跑 8787、未推送**；`RESOURCE_MODEL_RUNTIME` 构建期常量**仍是 0（默认关闭）**

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 生产包覆盖 | 编译产物 55 个角色包（4 个无资源 = N/A），**51 个有偿出包 / 264 条资源**全部内联（B3 是 11 包 / 17 条 pilot 样板） |
| 运行时准入 | 逐资源判定 **supported 227 / blocked 37**，六维（kind/写口/读者/unknown/target/window）+ 一维（构建期准入）逐项标记 |
| 未准入不得被开启 | 37 条 blocked 资源逐条单包实测：`ok=false / steps=0 / writes=0`，数字逐位回到 legacy |
| 规则门 threshold 抽取 | **16 条**（14 角色包 + 2 通用块），全部 `enforcedBy:'ruleGate'`、`applied:false`、无 per/value/buffRef ⇒ 与引擎 if **二选一** |
| 千咲规则 ⑥ 正式卡 | `_scripts/baseline/rotations/千咲.qxRule6@c6.json`（9 步 / 链 6 / 双怪队列 / cum **375489**），台账实测 `rule 6, t=8, 34 → 38` |
| 全库等价 | 417 条基线轴 **flag 关 / flag 开 双跑**：差异 **0**（逐击/总伤/资源账逐位相同） |
| runtime 专项 | **19/19**（B3 的 18 条 + 新增 ⑬ 准入 / ⑭ 旧轴往返） |
| UI 专项 | **7/7**（只读状态 4 条 + 组件 SSR 2 条 + teamStore 删键 1 条） |
| ui-v2 全量 | **449/449**（440 基线 + 9 条新增） |
| test-engine | **742/742**（+C745 一条；C743/C744 已按 B4 契约扩） |
| baseline-run | **1246/1246**（1245 + 千咲⑥ 新卡 1 条），权威漂移 0 / 未核漂移 0 / exempt 1 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1，与 B3 同） |
| lint / 文档漂移 / 路径 | **0 errors / 0 warnings / failedChecks 0** ｜ documents 11 / violations 0 ｜ files 349 / violations 0 |
| 内联生成件 | **587,669 B**（B3 89,767 B），sha256 `93cacde97fb5a09f698a1ab532221b028e3bbe96a72b164df60d8161b1f98fac` |

---

## 2. 交付面

| 文件 | 改动 |
|---|---|
| `ui-v2/build/resourceModelPackages.js` | 投影从「pilot 名单」改为**全库生产包**；新增 `b4-runtime/1` 运行时视图（只留 loader 读的字段，`why/note/legacy/noReaderWhy/attribution` 不进内联件）；新增 `RESOURCE_MODEL_ADMISSION_DENY`（等价性准入 deny 名单，当前空） |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件重写（51 包 / 264 资源 / 587,669 B） |
| `ui-v2/build/resourceModelRuntimeSource.js` | 新增逐资源准入（六维 + 原因）、`counts.admitted/blocked`、`admission` 汇总、`ok` 语义改为「至少一条被准入」、**同规则跨资源处理次序**按引擎 op 序、规则门镜像校验（`enforcedBy`）、构建期 deny 标记 fail-closed |
| `_scripts/resource-model-adapter.mjs` | 新增 `thresholdReadersOf()`：从**规则门**抽 threshold PassiveDef（窄形状 + 写本资源 + 同门不重复声明 + 合并同阈值）；reconcile 增「规则门 ↔ 只读镜像」一对 |
| `_scripts/resource-model-schema.mjs` | PassiveDef 允许 `enforcedBy:'ruleGate'`（只许 threshold；禁 per/value/buffRef；zone 可省） |
| `_scripts/resource-model-runtime-verify.mjs`（新） | 全库双跑：`--baseline`（默认）逐轴 flag 关/开对拍；`--admission` 打准入矩阵。退出码 0/1/2 |
| `_scripts/baseline/rotations/千咲.qxRule6@c6.json`（新） | 千咲规则 ⑥ 正式输出轴卡（pending） |
| `_scripts/baseline/manifest.json` | `files[]` + 一条、`counts.rotations` 420 → 421 |
| `_scripts/baseline/report/manual-checklist.md` | baseline-run 自动重生成（+1 条、合计 1246） |
| `_scripts/test-engine.mjs` | C743/C744 扩到 51 包/264 资源 + B4 动态契约；新增 **C745**（全库双跑子进程） |
| `ui-v2/src/calculation/resourceModelRuntimeStatus.js`（新） | 只读状态映射纯函数（缺字段一律「—」） |
| `ui-v2/src/calculation/ResourceModelRuntimeStatus.vue`（新） | 只读状态块（换行流式布局，小屏不破） |
| `ui-v2/src/calculation/CalculationSettings.vue` | 新增 fieldset「统一资源模型运行时（实验）」：开关（默认关闭）+ 状态块 |
| `ui-v2/src/team/teamStore.js` | `applyCalculationSettings` 支持 `resourceModelRuntime`：开=写 1，关=**删键**（旧输入逐位不变） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 19 条（原 17 条按 B4 契约更新 + 新增 ⑬ 准入 / ⑭ 旧轴往返） |
| `ui-v2/tests/resourceModelRuntimeUi.test.js`（新） | 7 条 UI 专项 |

---

## 3. 55 包准入矩阵

> 口径：**有资源的 51 个角色包 / 264 条资源**；无资源的 4 个角色（卡卡罗、夏空、炽霞、维里奈）编译产物是 N/A 包，不内联。
> 另有 4 个通用块（`nybs_p5`/`xlls_p5`/`xjtdzl_p3b`/`suisui_cs`）在编译器里出包、但**不属角色生产包**，不进浏览器内联件（B3 同口径）。
> `supported` = loader 会接管该资源；`blocked` = fail-closed（`steps=0/writes=0`，数字回 legacy）。

| 角色 | 资源 | supported | blocked | blocked 维度 |
|---|---:|---:|---:|---|
| 丹瑾 | 1 | 1 | 0 | — |
| 丽贝卡 | 6 | 6 | 0 | — |
| 仇远 | 9 | 7 | 2 | write×2 |
| 今汐 | 5 | 4 | 1 | write×1 |
| 凌阳 | 3 | 2 | 1 | window×1 |
| 千咲 | 6 | 5 | 1 | write×1 |
| 卜灵 | 6 | 6 | 0 | — |
| 卡提希娅 | 5 | 4 | 1 | kind×1 |
| 吟霖 | 2 | 2 | 0 | — |
| 嘉贝莉娜 | 4 | 3 | 1 | write×1 |
| 坎特蕾拉 | 3 | 3 | 0 | — |
| 奥古斯塔 | 2 | 2 | 0 | — |
| 安可 | 5 | 4 | 1 | kind×1 |
| 尤诺 | 5 | 4 | 1 | kind×1 |
| 布兰特 | 2 | 2 | 0 | — |
| 弗洛洛 | 6 | 5 | 1 | write×1 |
| 心 | 12 | 11 | 1 | write×1 |
| 忌炎 | 3 | 3 | 0 | — |
| 折枝 | 2 | 2 | 0 | — |
| 散华 | 1 | 1 | 0 | — |
| 景燃 | 10 | 7 | 3 | write×2 / kind×1 |
| 椿 | 4 | 3 | 1 | write×1 |
| 洛可可 | 1 | 1 | 0 | — |
| 洛瑟菈 | 5 | 5 | 0 | — |
| 清宵 | 12 | 12 | 0 | — |
| 漂泊者-导电 | 4 | 4 | 0 | — |
| 漂泊者-气动 | 2 | 2 | 0 | — |
| 漂泊者-湮灭 | 2 | 2 | 0 | — |
| 漂泊者-衍射 | 1 | 1 | 0 | — |
| 爱弥斯 | 15 | 12 | 3 | kind×3 |
| 珂莱塔 | 2 | 2 | 0 | — |
| 琳奈 | 2 | 2 | 0 | — |
| 白芷 | 1 | 1 | 0 | — |
| 相里要 | 5 | 4 | 1 | write×1 |
| 秋水 | 1 | 1 | 0 | — |
| 秧秧·玄翎 | 13 | 11 | 2 | kind×1 / write×1 |
| 穗穗 | 12 | 10 | 2 | write×1 / kind×1 |
| 绯雪 | 14 | 11 | 3 | kind×2 / write×1 |
| 莫宁 | 10 | 6 | 4 | write×4 |
| 莫特斐 | 2 | 1 | 1 | window×1 |
| 菲比 | 4 | 4 | 0 | — |
| 西格莉卡 | 5 | 5 | 0 | — |
| 赞妮 | 8 | 7 | 1 | kind×1 |
| 达妮娅 | 19 | 14 | 5 | write×5 / window×1 |
| 釉瑚 | 1 | 1 | 0 | — |
| 鉴心 | 2 | 2 | 0 | — |
| 锁暝 | 5 | 5 | 0 | — |
| 长离 | 3 | 3 | 0 | — |
| 陆·赫斯 | 4 | 4 | 0 | — |
| 露帕 | 4 | 4 | 0 | — |
| 露西 | 3 | 3 | 0 | — |
| **合计** | **264** | **227** | **37** | — |

### 3.1 六维汇总

| 维度 | supported | blocked | na | 判据（loader） |
|---|---:|---:|---:|---|
| kind | 252 | 12 | 0 | kind 在支持集 / flag 与生产数据自洽 / max 一位不差 / chainMin·onlyMode 与数据一致 |
| write | 240 | 23 | 1 | 每条写点都能映射到真实规则（gain/take/clear/set）且 gate/on/phase/when/icd/anyChr 逐字相同；`amount` 只认 const/expr/unknown/param |
| reader | 35 | 0 | 229 | linear/conditional/threshold 逐字段与 `stack.buff`/规则门对拍；只读（`applied:false`） |
| unknown | 11 | 0 | 253 | `unknown/param` 必须落到引擎既有 `axisVal('<同键>')` 且键已在 `DATA_AXIS_FIELDS._axis` 声明 |
| target | 3 | 0 | 261 | `scope='target'` 与生产 `targetScoped` 一致；写点按目标分桶（千咲 jiaoUntil / c1FixAt…） |
| window | 49 | 3 | 212 | 开窗只认 `t + N` 与 keep 写法，`opens.dur/refresh/close` 与规则逐条对拍 |
| admission | 0 | 0 | 264 | 构建期 deny 名单（等价性准入）：当前 **0 条**（全库双跑 0 差异，不需要点名） |

### 3.2 37 条 blocked 明细与根因分类

| 根因 | 条数 | 资源 | B5 修法 |
|---|---:|---|---|
| `amount` 表达式读轴级输入/外参（应写 unknown/param） | 10 | 千咲.锯环残响、嘉贝莉娜.ember、椿.蕊、相里要.yansuan、秧秧·玄翎.流响、穗穗.ffxSpent、莫宁.jing/xiang、达妮娅.vpor/vporHit | 把 `axisVal(...)` 正式写成 `amount.mode='unknown' + unknownInput`（引擎侧 gain 必须就是同键 `axisVal`） |
| 写点/来源 icd 未随规则落进条目（模型 null ≠ 引擎 N） | 5 | 心.txy、景燃.gh、景燃.lx、达妮娅.cores、达妮娅.entropyUntil | adapter 把 `rule.icd` 同步到 SourceDef/StateWriteDef（schema 需放行这两类实体的 `icd`） |
| 生产数据没有对应 `stack.<键>`（kind 判成 stack，实际只有 `res`） | 12 | 卡提希娅.集意层、安可.stk、尤诺.stacks、景燃.ghx、爱弥斯.aimStar/aimBlast/trailSave、秧秧·玄翎.xyPre、赞妮.conv、穗穗.ssForm、绯雪.fxForm/fxHy2 | adapter kind 判定先看数据面（`stack` 存在才给 stack），`internal` 类补 `max` 或改 kind |
| flag 资源带数值写（C8） | 3 | 仇远.exitPend/jyyz、达妮娅.pbBurst | 旧数据里 flag 的数值写按 C8 改成布尔写（或登记 `flag.numericWrite` 后按布尔接管） |
| 资源没有任何写条目（B1c 的「死资源」形态） | 5 | 今汐.韶光、弗洛洛.cmdAt、绯雪.fxOutAt、莫宁.jingGain/xiangGain | 补写点（或确认是纯读者，用 `readers[]` 接管） |
| 开窗写法不在支持集（`t + N` / keep 之外） | 2 | 凌阳.xing、莫特斐.mtWin | 把这两条写成 `t + dur` 或 keep（先核原文） |
| `role:'refresh'` 未支持 | 1 | 达妮娅.entropyUntil | loader 增 refresh 语义（等价于 reset 但保留旧值口径）前先 fail-closed |

> 结论：37 条**全部**是「形状尚未进 loader 支持集 / 数据面 kind 待收口」，**没有一条是数字对不上**（全库双跑 0 差异）。

---

## 4. 运行时准入（`report().admission`）

- 每个资源一条 `admission`：`{ rid, key, kind, status, dimensions{kind,write,reader,unknown,target,window,admission}, reasons[{dim,msg}] }`。
- `dimensions[dim]` 三态：`supported / blocked / na`（`na` = 该资源没有这一面，例如不是窗口、不是 targetScoped、没有 unknown 来源）。
- `report().counts` 新增 `admitted / blocked`；`ok` 语义改为**至少一条被准入**（原「全部合规」会把整个计算判死）。
- 汇总：`report().admission = { total, supported, blocked, dimensions{…}, blockedReasons{…} }`。
- **未准入 = 不接管**：`_rmCheckPackage` 先跑六维校验，任一维不过 ⇒ 该资源 `pack.ok=false`、不进 `byChr`、`_rmSettle` 一次都不碰；同批其他资源不受影响（按资源隔离）。
- 构建期 deny（`RESOURCE_MODEL_ADMISSION_DENY`）给资源盖 `admission:{status:'blocked', dimension, reason}`，运行时**先看这个标记**再校验 —— 语义与「结构不合规」一样是 fail-closed。

---

## 5. 从规则门安全抽取 threshold PassiveDef

### 5.1 抽取判据（四条全成立才出条目）

1. 规则 `if` **只有一个比较子**且正好是 `res.<本资源> >= N` / `> N`（复合门/`floor(...)`/`approxV` 一律不认）；
2. 该规则**自己写本资源**（gain/take/set/clear）—— 阈值是「这条规则何时开工」；
3. 同一资源的**读者**若已声明同一门表达式，不再重复声明；
4. 阈值可判（数值）、`cmp` 显式；同阈值多条规则合并成一条（`legacyRule` 记首条，全部下标进 `note`）。

### 5.2 「与现有 rule 门二选一、防双算」的三道机器判据

| 层 | 判据 |
|---|---|
| schema | `enforcedBy:'ruleGate'` 只许 `kind:'threshold'`；**禁** `per/value/buffRef`（写了直接 H）；`zone` 可省（镜像不进乘区） |
| adapter（reconcile） | 新增一对账：**规则门镜像条数 == 模型里 `enforcedBy` 条数**（不多不少）；`stack.buff ↔ PassiveDef` 那只账本扣掉镜像，避免重复计 |
| loader | 只读（`applied:false`、`owner:'engine'`）；`threshold/cmp` 必须锚定到生产规则 `if`（空白归一后逐字相等）且该规则真的写这条资源；找不到锚 ⇒ fail-closed |

### 5.3 本批抽出的 16 条

| # | 资源 | cmp | 阈值 | 锚定规则 |
|---:|---|---|---:|---|
| 1 | 丹瑾.朱蚀 | > | 0 | rules[1] |
| 2 | 坎特蕾拉.迷离 | > | 0 | rules[1] |
| 3 | 布兰特.燃焰 | > | 0 | rules[2] |
| 4 | 心.zx5Left | > | 0 | rules[24] |
| 5 | 忌炎.破阵值 | >= | 30 | rules[9] |
| 6 | 洛瑟菈.juan | >= | 1 | rules[2] |
| 7 | 洛瑟菈.recall | >= | 1 | rules[3] |
| 8 | 漂泊者-衍射.cw | > | 50 | rules[4] |
| 9 | 珂莱塔.灵萃 | >= | 120 | rules[6] |
| 10 | 秧秧·玄翎.fengxi | >= | 6 | rules[10] |
| 11 | 绯雪.ws | > | 0 | rules[20] |
| 12 | 绯雪.ch | >= | 3 | rules[21] |
| 13 | 绯雪.dg | >= | 3 | rules[15] |
| 14 | 达妮娅.conformal | >= | 100 | rules[4] |
| 15 | 通用 xlls_p5.落雪 | >= | 1 | rules[2] |
| 16 | 通用 suisui_cs.润物 | >= | 1 | rules[1] |

> `res.passive` 散文**仍然不产** PassiveDef（B1c 的 `passive.legacyProse` 结论不变）；本批只从规则门抽，两者互不替代。

---

## 6. 千咲规则 ⑥ 正式基准卡

`_scripts/baseline/rotations/千咲.qxRule6@c6.json`（`verified: "pending"`，机器生成卡只能 pending）

| 项 | 值 |
|---|---|
| 轴 | 9 步：千咲 延1 → e11（A 得绞痕）→ 切 B → e11（B 得绞痕）→ 菲比 z11（B 光噪→虚湮之线）→ 切 A → 菲比 z11（击杀 A、溢出转 B）→ 菲比 z11（**规则 ⑥**）→ t=20 菲比 z11（窗内/窗外对照） |
| 面板 | 千咲（`千咲.lockFix@c1` 面板）+ 菲比（`菲比.confess@c1` 面板），链 千咲=6 |
| 多怪 | A `hp=104692`（按两次命中现算：t=2 第一击 77929 活、t=7 第二击击杀）/ B `1e8`，`monMode=0` |
| expect | `cum 375489` ｜ 7 条命中（延1=0 / e11=77929.557 / e11=79089.511 / z11=46236.006 / z11=53524.394 / z11=59014.782 / z11=59695.157）｜ `eventCount 2`（两次 switchTarget）｜ `effTotal 0` |
| mon | `kills [[7,"hit","A"]]` ｜ `switches [[0,1,3],[1,0,6],[0,1,7]]` ｜ `queue [[104692,true],[1e8,false]]` |
| 它守什么 | flag 开时台账实测 `rule 6, t=8, before 34 → after 38`（B 的绞痕截止 = 4+30 → 8+30）；B3 的专项轴已证明「规则 ⑥ 窗长 30→5 ⇒ t=20 那一击掉出终焉窗 ⇒ 总伤必降」——本卡把同一行为钉进**正式基线网** |

> 生成方式：生产引擎（`_scripts/baseline/core.mjs` 的 `openEngine`）装面板/链/多怪跑 `runAxis`，数字直接落卡；`manifest.files[]`/`counts.rotations` 同步登记（420 → 421）。`baseline-run` 1246/1246 通过。

---

## 7. UI：只读状态 + 可选开关

| 项 | 说明 |
|---|---|
| **入口** | 右侧栏「目标与计算口径」面板（`CalculationSettings.vue`）→ 新增 **「统一资源模型运行时（实验）」** fieldset；手机端同一面板（`MobileTargetDrawer` 复用）也在 |
| **输入项** | ① 下拉「运行期开关」：`关闭`（默认）/ `开启（实验）`；② 其余无输入 —— 状态块是纯只读 |
| **输入后交互** | 点面板底部「应用并重算」：开启时 patch 带 `resourceModelRuntime: 1`，`teamStore` 写进 input 重算；关闭时 patch 带 `null`，teamStore **删键**（旧输入逐位不变） |
| **输出显示处** | 同一 fieldset 内的状态块（`ResourceModelRuntimeStatus.vue`）：`状态` = 开/关 · 已接管/未接管；`包 sha` = 当前主角色资源包 sha256 前 12 位（未接管时退回整场包集合摘要，标注来源）；`资源` = `supported / blocked`；`指纹` = `fingerprint.digest`（FNV-1a64）；第二行 `开关：构建期关闭 / 运行期=1`；有未准入时第三行 `未准入原因：写口 39 · 类型 12`（按次数降序前二，维度名翻中文） |
| **默认关闭** | 构建期常量 `RESOURCE_MODEL_RUNTIME_DEFAULT = 0`；input 无该键 = 旧路径；下拉默认「关闭」 |
| **手机端不破版依据（CSS 事实）** | `.runtime-status{display:flex;flex-wrap:wrap;min-width:0}`、`.runtime-cells{display:flex;flex-wrap:wrap;min-width:0}`、`.runtime-cell{min-width:0}`、`.runtime-hex{word-break:break-all}`、`.runtime-note{overflow-wrap:anywhere}`；源码断言 `doesNotMatch(/position:absolute|position:fixed|width:\d+px/)` —— 长 sha 只在自己格子里折行，不撑宽外框 |

> 只读状态读的是 `result.resourceModelRuntime`（引擎侧唯一一份），UI 不另算第二本账；字段缺失（旧结果/未开启）一律降级「—」。

---

## 8. 旧轴 / 方案 / 轴卡导入导出兼容

| 场景 | 行为 | 测试 |
|---|---|---|
| 旧**输出轴卡**（`ww-baseline/1`）导入 | `importAxisCard` 不写 `resourceModelRuntime` ⇒ 开关缺省关闭、`steps=0`、数字等于卡上锁定的 `cum`（长离@c0 / 千咲.lockFix@c1 / 千咲.qxRule6@c6 三张实测） | ⑭① |
| 旧**方案**（`planFile`）往返 | 导出文本不含 `resourceModelRuntime`；`readPlan(encodePlan(x))` 与原 input 逐位相同 | ⑭② |
| 显式开启的方案 | 字段原样往返（用户显式选择，不是默认），导入后仍只在有包时接管 | ⑭③ |
| 显式 0 / 无字段 | 两条路径的数字与逐击完全相同（`resourceModelRuntime:0` 与缺省等价） | ⑭④ |
| 工作区/方案存储 | 未新增持久化层；开关就是 input 字段（与 `critMode` 同级） | — |

---

## 9. 0 漂移与 fail-closed 证据

### 9.1 flag 关 = flag 开（全库 417 轴）

```powershell
node _scripts/resource-model-runtime-verify.mjs
→ [res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 227/264
→ 结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）
```

- 每条轴跑两遍（`resourceModelRuntime:0/1`），比 `total / direct / effect / hits[].dmg / resourceStateLedger` 与**整份结果（除只读读数）**；417 = 421 张输出轴卡 − 4 张预设方案卡。
- 这一步发现并修掉了一处**真缺陷**：同一规则里多资源处理次序必须按引擎 op 序（take→gain→set→clear + 键声明序）。卡提希娅规则 0 同时写 `决意层 = min(4, floor(res.决意/30))` 与 `决意 = 0`，loader 原来按**包序**处理 ⇒ 先清 0 再算层 ⇒ 层数塌成 0（3 条轴差异 −12943 / −30474 / −220323）。修法：`_rmRuleKeyOrder()` 排序（引擎同序），修后 3 条轴逐位归零。
- 该缺陷由 B4 的「全库准入」暴露，B3 的 17 条 pilot 覆盖不到（决意层不在 pilot 名单）。

### 9.2 未准入 fail-closed（37 条逐条）

runtime 专项 ⑬ 对每条 blocked 资源单独成包（`projectPilotPackage`）跑同角色覆盖轴：
`pack.ok === false`、`steps === 0`、`writes === 0`、`total/hits` 与 legacy 逐位相同；同时 `admission.status==='blocked'` 且 `reasons.length>0`。

### 9.3 准入的 0 漂移不是「没跑」

- 227 条 supported 里 17 条 B2b/B3 pilot 仍守**变异必变**（③/③b/③c/③d/③e：count/stack/flag/window/form/take→gain/多 pilot/命火/绞痕窗/千咲⑥）；
- 全库 417 轴证明「未变异 ⇒ 逐位相同」；C745 把它做成常驻闸（子进程，起不到子进程明写跳过、不当通过）。

---

## 10. 测试读数（命令与末行）

| # | 命令 | 读数 |
|---:|---|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | **tests 19 / pass 19 / fail 0** |
| 2 | `node --test ui-v2/tests/resourceModelRuntimeUi.test.js` | **tests 7 / pass 7 / fail 0** |
| 3 | `cd ui-v2 && npm test` | **tests 449 / pass 449 / fail 0** |
| 4 | `node _scripts/test-engine.mjs` | **全部通过 (742 项)**（C743：51 包/264 资源内联、B4 准入/门镜像 true、缺锚点必抛 true、runtime 专项子进程 **pass=19 fail=0**；C744：生成件==现编 587,669 B、跨进程 sha256 一致；C745：轴 417 / 差异 0 / 准入 227/264） |
| 5 | `node _scripts/baseline-run.mjs` | **1246/1246 通过** ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1 ｜ 闸0 ✓ ｜ 闸1b 三处逐字相等 ｜ 闸2 19/19 |
| 6 | `node _scripts/schema-check.mjs` | **H=0 / W=72**（S0/S0b/S1/S2/S5 全 0；S3 71；S4 1） |
| 7 | `node _scripts/agent-text-lint.mjs` | **RESULT: PASS ｜ errors=0 warnings=0 failedChecks=0** |
| 8 | `node _scripts/doc-code-drift-check.mjs` | 检查 11 份文档；**违规 0 处** ｜ PASS |
| 9 | `node _scripts/check-paths.mjs` | 扫描 349 个代码文件；**违规 0 处** ｜ PASS |
| 10 | `node ui-v2/build/resourceModelPackages.js --check` | **PASS** 587,669 B（生成件与现编投影逐字节一致） |
| 11 | `node _scripts/resource-model-runtime-verify.mjs` | 轴 417 ｜ 差异 0 ｜ supported 227/264 |

> 按派单**未跑**：九闸 `verify-all`、`npm run build`、8787、`test-engine@sandbox` 受限档；**未推送**。

---

## 11. B5 正式切换建议

| # | 事项 | 现状 | B5 动作 |
|---:|---|---|---|
| 1 | 37 条 blocked | 按 §3.2 七类根因分类，全部是形状/数据面问题，**无数字差异** | 按类修：①unknown/param 化 10 条 ②icd 同步 5 条 ③kind 判定 12 条 ④flag 数值写 3 条 ⑤死资源补写点 5 条 ⑥开窗写法 2 条 ⑦refresh 1 条；每修一条，`--verify` 全库双跑复跑 |
| 2 | `RESOURCE_MODEL_RUNTIME` 默认值 | 构建期 0、运行期显式 1 | 先在一档「灰度」：默认 0、UI 开关保留；等 blocked ≤ 5 且连跑 3 批 0 差异后再把默认改 1（改常量是单点，C743 守它） |
| 3 | 首屏体积 | 内联件 587,669 B（dist 未构建，预计 +~600 KB） | 评估懒加载 / 拆包；若拆，保持「构建期确定性 + 包 sha 不变」（C744 会守跨进程逐字节） |
| 4 | 同规则多资源次序 | 已按引擎 op 序（B4 修复） | 补一条成对断言直接守 `_rmRuleKeyOrder`（摘掉 ⇒ 卡提希娅 3 条轴必红） |
| 5 | `report().errors` 体量 | 只留未准入资源的点名（每资源前 3 条原因） | 若 UI 要逐条看原因，读 `packages[].admission.reasons`（已在报告里） |
| 6 | 规则门镜像的读者面 | 16 条只读镜像；`zone` 省 | 若 UI 要展示「达阈未达」，用 `packages[].passives[].reached`；仍不产乘区 |
| 7 | 千咲⑥ 卡 | pending（机器生成） | 人工核「这条轴是不是正常打法」→ `node _scripts/baseline-verify.mjs --card=rotation/千咲.qxRule6@c6 --by=… --ref=…` |
| 8 | 全库准入矩阵 | 每次 `--admission` 现算 | 若要冻结成生成件（防漂），照 `resourceModelPackagesData` 的模式加 `--write/--check`（本批未做，避免第二个权威） |

---

## 12. 提交

- 实现提交：**`56628dac`**（16 文件，+1708/−148），显式路径 `git add`，**未推送**。
- 文档/测试收尾提交：`f639cdc0`（本报告 + WORKLOG）→ `706f9483`（C743 读数回写）→ 本条（UI 测试的 SSR 组件宿主显式挂 vue 插件 + 本行说明）。
- 只提交：§2 列表 + `_work/dmg-res-runtime-b4.md`（`_work/` 被忽略，显式 `-f`）+ `_memory/WORKLOG.md`。
- 未提交：`ui-v2/dist/`（未构建）、`ui-v2/node_modules/`（本地复制，gitignore）、`.jxai/tmp/`（探针）、`_export/` 等既有未跟踪项。