# dmg-linna-c3-mofei-card · 琳奈 C3 预调色时间门 + 莫特斐多层专用轴 集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`ae711757`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-linna-c3-mofei-card`（分支 `parallel/dmg-linna-c3-mofei-card`，起点 `45b80eac`）
>
> 来源提交：`e58fb250`（实现）、`4b00dfb9`（lane 报告 + WORKLOG）
>
> 边界：不推送；不提交 `ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | 主库起点 `ae711757`；`e58fb250` → **`96b367be`**（20 文件 / +117,602 −1,316，无冲突）；`4b00dfb9` → **`8cc30ef6`**（2 文件；仅 `_memory/WORKLOG.md` 文档新增行冲突，按并集解决，见 §9.2）；末笔为本报告 + WORKLOG 集成登记 |
| 目标 | 琳奈 C3 预调色改按原文时间门生成（删 manual 满层入口）+ 莫特斐多层/窗末边界专用轴卡 |
| C3 四分支 | 战斗/非战斗 × 流光≥120/<120：战斗高 每 1s +1、战斗低 每 0.5s −1、非战斗高 每 0.5s +1、非战斗低 每 1s −1；首次事件从轴起点 0 补齐整周期，分支切换重置节拍，e11 拍暂停获得并在结束清空 |
| 防双算 | manual 写 `yudiao` 规则 **0** 条、静态旧副本 `ch__3_elem_3` **0** 条、预调色乘区读者仍 **1** 条（e11 `0.55×res.yudiao`）；非 e11 技能 0 层/25 层两臂伤害逐位相同 |
| 3 新卡 | `琳奈.c3PrecolorGain@c3`（5 命中 / cum 53,455）、`琳奈.c3PrecolorLoss@c3`（5 / 58,174）、`莫特斐.songLayers@c4`（12 / 24,290）；三张均 pending |
| 琳奈指纹归因 | 对旧档仅 **2 行**变化：@3 `t=4 e11` 60,531.237792 → 7,075.584636（Δ **−53,455.653156**）；@6 `t=4 e11` 66,695.863111 → 7,796.176677（Δ **−58,899.686434**）；其余 4,243 行逐位一致，Σ逐行 Δ = 整轴 Δ |
| 资源 / 准入 | 53 包不变；资源 **291 → 293**（`琳奈.linYdLast`、`琳奈.linYdMode`）；准入 **293/293/0**，冻结件 sha256 `3bc9ecd0…0a28428` |
| 核心读数 | `test-engine` **761/761**；`baseline-run` **1254/1254**（漂移 0）；`ui-v2` **456/456**；runtime **425 轴 / 差异 0**、默认=显式关闭 425/0 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（127.5 s）；`skipLedger 1` 为按派单未跑 `test-engine@sandbox` |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,807,660 B** |
| dist SHA-256 | `9db4558b9a29080605d5a544b6bfb41fcef8f3b7573ba2e291df468170ba1e29` |
| SW 版本 | `9db4558b9a29` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,807,660 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `ae711757` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 759 | **761** | +2 | 新增 C767（C3 时间门/防双算/四分支/反向）、C768（songLayers 多层/窗末边界） |
| `baseline-run` 卡 | 1251/1251 | **1254/1254** | +3 | 新增 3 张输出轴卡（既有 60 张角色卡与 426 张旧轴卡数字 0 漂移） |
| `ui-v2` 测试 | 456/456 | **456/456** | 0 | 本批未改 UI 源码；来源 lane 的 452 与主库 456 差 4 条系上一批 `ui-stack-flow` 的 stack 资源用例 |
| runtime 轴 | 422 | **425** | +3 | 与 baseline 同源，3 张新卡进 AXES |
| 资源条目 | 291 | **293** | +2 | `琳奈.linYdLast`（上一拍时间）、`琳奈.linYdMode`（分支簿记）两条内部资源 |
| 准入 supported | 291/291/0 | **293/293/0** | +2 | 两条均 `internal:true`，写点/读者/window 六维齐全，无 blocked |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 与上批同一条，未新增警告 |
| `dist/index.html` | 3,799,544 B | **3,807,660 B** | **+8,116 B** | `data/机制-状态.js` C3 门规则（+61/−9 行）与簿记资源内联进单文件；UI 源码本批未改 |
| SW 版本 | `535754bc144d` | **`9db4558b9a29`** | — | 随新 dist sha256 前 12 位重写（`ui-v2/dist/sw.js`） |

---

## 2. 界面入口、输入与输出

### 2.1 入口

- 轴编辑页 → 「计算口径」→ 轴级输入区（新增 **`琳奈·C3 预调色战斗状态`**）。
- 轴编辑页 → 轴表琳奈行 → `预调色 yd`（既有输入，语义收窄为**显式起始量**）。
- 轴编辑页 → 选中技能行 → 行检查器 → 「资源流转」（既有输出，`预调色／流光` 前后值；`linYdLast`/`linYdMode` 默认折叠）。

### 2.2 输入

| 输入 | 位置 | 取值 / 默认 | 输入后行为 |
|---|---|---|---|
| 预调色战斗状态（`linCombat`） | 计算口径 → 轴级输入 | 战斗（默认，=1）／非战斗（=0） | 改完立即重算：切换时间门分支（战斗 1s+1/0.5s−1、非战斗 0.5s+1/1s−1），并随方案保存 |
| 预调色 `yd` | 轴表琳奈行 | 0–25，默认 **0** | 只作显式起始层数：填 25 不再顶满层（C767 实测 `pre:25 ⇒ 0` 余层），无 manual 规则覆盖 |
| 流光 `lg`、溢彩 `yc` | 轴表琳奈行 | 既有（0 / 120） | 流光 ≥120 决定「高/低」分支；`lg` 只作起手值，门槛判定用实时值 |
| 莫特斐新卡 | 导入 `rotation/莫特斐@c4.songLayers` | 无新输入 | 逐击/buff 账本可核对 `t=17.5` 有 `mtf_song_dmg`、`t=17.6` 回基 |

### 2.3 输出

- 命中伤害与 `dmgMult`：e11 按 `0.55 × 当前预调色层数` 吃属性增伤（官方轴起手 0 层，需时间门攒层）。
- 行检查器「资源流转」：`预调色` 前值/后值/差值逐行可见；内部簿记键勾选「显示内部记账键」后展示。
- 资源面板上限仍 25；`internal` 两条不进默认展示。

---

## 3. C3 时间门：唯一读者与防双算

### 3.1 写入面 / 读者

| 类型 | 位置 | 内容 |
|---|---|---|
| 唯一乘区读者 | `DATA_STATES.琳奈.rules` | `on:"hit", phase:"before", when:{skill:"e11"}` → `add.elem = 0.55 × res.yudiao` |
| 时间写入 | 同上，4 条 `phase:"pre"` | 分支同步（战斗/非战斗 × 流光高/低）、e11 拍暂停、高流光获得、低流光失去 |
| 结束清空 | 同上，`phase:"after"` | e11 结束后 `clear:["yudiao"]` |
| 显式起始量 | `initFromAxis.yudiao = "yd"` | 默认 0、上限 25、`chainMin:3` |
| 内部簿记 | `res.linYdLast` / `res.linYdMode` | `internal:true`、`chainMin:3`，不进资源面板默认展示 |
| 轴级外参 | `DATA_AXIS_FIELDS._axis.linCombat` | 1=战斗（默认）／0=非战斗 |

### 3.2 防双算证据（C767 声明段 + 生产读取）

- 写 `yudiao` 的 `on:"manual"` 规则 **0** 条（旧 `set yudiao=min(pre,25)` 已物理删除）。
- 静态 `DATA_BUFFS` 中旧 `ch__3_elem_3` 条数 **0**；`data/增益-BUFFS.js` 本批只改注释说明（无运行时影响）。
- 预调色读者规则数 **1**；非 e11 技能在 0 层与 25 层两臂伤害逐位相同（`非e11两臂同伤 true`）。
- 轴行 `pre:25` 不再顶预调色（C767 实测余层 0）。

### 3.3 四分支实测（C767，生产件）

`PASS C767 琳奈C3预调色时间门(四分支·流光≥120·防双算·e11暂停·反向)`，分组 `[声明/战斗高/战斗低/非战斗/切分支/防双算/e11暂停/反向]` 全 true，原始读数：

```
①声明 init/max/chainMin/rowDef [0,25,3,0]、内部 true/true、linCombat 默认/选项 1/2、manual/reader/静态旧副本 0/1/0
②战斗高 1s/2s/晚起2s/e11 1/2/2/0（dmgMult 2.1）
③战斗低 0.5s/1s/e11 4/3/0（dmgMult 2.65）
④非战斗高/低 1/2/4
⑤切分支 mode/层 2/4；manual pre=25 ⇒ 0；非e11两臂同伤 true
⑥e11 暂停后余层 0
⑦反向 摘获得 dmgMult 1（还原 2.1）、摘暂停余层 1（还原 0）
⑧逐字节还原 ✓
```

---

## 4. 三张新卡

| 卡 | 链 / 行 / 命中 | cum（Raw） | 关键读数 |
|---|---|---:|---|
| `rotation/琳奈@c3.c3PrecolorGain` | 3 / 5 / 5 | **53,455**（53,454.535） | 流光 120 起、yd=0；a01@0 初始化战斗高分支，@1/@2 各 +1，e11@3 吃 2 层（增伤 +110%）后清空 |
| `rotation/琳奈@c3.c3PrecolorLoss` | 3 / 5 / 5 | **58,174**（58,173.695） | 流光 119、yd=5 起；@0.5/@1 后剩 3 层，e11@1.2 吃 3 层（+165%）后清空 |
| `rotation/莫特斐@c4.songLayers` | 4 / 8 / 12 | **24,290**（24,289.933） | r11 序列 1,334.917 → 1,345.799 → 1,356.681 → 1,367.564 → 1,378.446 → 1,389.329；17.6 窗外回 1,334.917 |

莫特斐窗末边界（C768）：`r01@0.5` 开 17 秒窗（窗末 17.5）；`r11@17.5` **仍带** `mtf_song_dmg`，`r11@17.6` **不带**；反向把 `dur` 改 999 后 17.6 错误带 buff（必红），还原后整份结果逐位回到基卡。

`_scripts/baseline/manifest.json`：`counts {panels 60, cases 295, comps 181, units 288, exempt 1, rotations 429}`；`relock.oldValues=[]`（既有卡数字无变化），`relock.reason` 已登记本批口径，`relock.history` 保留 10 条。

---

## 5. 指纹归因与存档

### 5.1 对旧档 `fp-archive-mofei-layers.json` 的逐行归因

`node _scripts/migrate-fingerprint.mjs --vs-archive _scripts/fingerprint/archive/fp-archive-mofei-layers.json`（旧档 tag `dmg-mofei-integration`、git `fa2e36b`）：

```
结果：60 角色 / 236 段轴 / 4245 行逐行比对 ｜ 事件 27 条 ｜ 差异行 2（登记 0 / 未登记 2） ｜ 硬失败 4
✗ 琳奈 · 链 3：差异 1 行｜累计 253180.39053059093 ≠ 199724.7373741924
✗ 琳奈 · 链 6：差异 1 行｜累计 322865.00597274833 ≠ 263965.31953914725
 ✗ [ROW_DIFF] 「琳奈」链 3 第 5 行 t=4 e11：dmg 60531.23779237271 → 7075.5846359742
 ✗ [CUM_DIFF] 「琳奈」链 3：累计差 -53455.65315639853
 ✗ [ROW_DIFF] 「琳奈」链 6 第 5 行 t=4 e11：dmg 66695.86311063044 → 7796.176677029375
 ✗ [CUM_DIFF] 「琳奈」链 6：累计差 -58899.68643360108
```

| 段 | cum 改前 | cum 改后 | Δ | 唯一变动行 | 逐行 Δ |
|---|---:|---:|---:|---|---:|
| 琳奈 @3 | 253,180.390531 | 199,724.737374 | **−53,455.653156** | t=4 e11 | −53,455.653157 |
| 琳奈 @6 | 322,865.005973 | 263,965.319539 | **−58,899.686434** | t=4 e11 | −58,899.686433 |

原因：官方轴流光起手 0、未进巡游；旧口径 `yudiao.init=25` 让 e11 白吃 25 层（+1375% 属性增伤），新口径按时间门从 0 起且官方轴没有高流光事件 ⇒ e11 回 0 层。两段行数（14）与其余 4,243 行逐位不变，`Σ逐行 Δ = 整轴 Δ`。

### 5.2 新档与最终校验

| 项 | 实测 |
|---|---|
| 新档 | `_scripts/fingerprint/archive/fp-archive-linna-c3-mofei-card.json`（tag `dmg-linna-c3-mofei-card`，3,029,250 B，**4,245 行**） |
| 最终 `--vs-archive`（verify-all 内） | **差异 0 / 硬失败 0 / exit 0**；旧档 4 份原样保留 |
| 同轮指纹 | 4,245 行 / 差异 0 / exit 0 |

---

## 6. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (761 项)**；C767/C768 全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威漂移 0／未核漂移 0／exempt 1；闸0 ✓、闸1b 三处逐字相等、闸1c verified 144、闸2 **19/19**；8,054 ms |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425｜逐位一致 425｜差异 0｜准入 293/293** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **425｜差异 0**；默认臂 `compiled=1/effective=1`，关闭臂 `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources=293、supported=293、blocked=0；sha256 `3bc9ecd09dd286de1c9973fba779517f746187704a63233ea33bcbfbb0a28428` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**；25,533 ms |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `errors 0 / warnings 0 / passedChecks 29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| `node _scripts/check-paths.mjs --json` | 0 | `filesScanned 350 / violations 0` |
| `git diff --check` | 0 | 无输出（`data/机制-状态.js` 保持 CRLF，未做行尾转换） |

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-linna-c3-mofei-card-integration\`（`build.log`、`vs-old-archive.log`、`8787-verification.json`）与 `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-linna-c3-mofei-card-integration\*.log`。

---

## 7. 九闸终验

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-linna-c3-mofei-card-integration --vs-archive _scripts/fingerprint/archive/fp-archive-linna-c3-mofei-card.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4,245 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 `fp-archive-linna-c3-mofei-card.json` / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；761 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条 / exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；127.5 s |

末笔提交（本报告 + WORKLOG）后在干净工作树上复跑同一条命令：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 116.2s`，九闸与上表逐项一致（日志 `.jxai\tmp\dmg-linna-c3-mofei-card-integration\verify-all-final.log`；本次复跑与末笔的差别仅是本报告文档行，生产件同一份）。

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false`、`remediation=由独立受限令牌子会话补验`。**跳过 ≠ 通过**，本批不以完全访问档结果冒充受限档。

机器证据：`_work\verify\dmg-linna-c3-mofei-card-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 761）、`*.log`。

---

## 8. 构建、dist 与 8787

### 8.1 构建

`cd ui-v2 && npm run build`：exit 0，**226 modules transformed**，Vite 单文件构建（gzip 767.88 kB）。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,807,660 B** |
| SHA-256 | `9db4558b9a29080605d5a544b6bfb41fcef8f3b7573ba2e291df468170ba1e29` |
| SW `CACHE_VERSION`（`dist/sw.js`） | `9db4558b9a29` |
| 产物内含本批字段 | `linYdMode` ×47、`linYdLast` ×35、`linCombat` ×7（确认 C3 门已随 dist 出厂） |
| 构建日志 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-linna-c3-mofei-card-integration\build.log` |

### 8.2 8787 逐字节核验

8787 既有服务（`node server/serve.mjs --port 8787`，托管 `ui-v2\dist`，`cache-control: no-store`）重建后自动提供新产物；对两个根地址执行完整 HTTP GET 并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,807,660 | `9db4558b9a29080605d5a544b6bfb41fcef8f3b7573ba2e291df468170ba1e29` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,807,660 | `9db4558b9a29080605d5a544b6bfb41fcef8f3b7573ba2e291df468170ba1e29` | **是** |

机器证据：`.jxai\tmp\dmg-linna-c3-mofei-card-integration\8787-verification.json`（`crossIdentical=true`、`bothEqualToDist=true`、`ok=true`）。

---

## 9. 提交与工作树

### 9.1 提交映射

| 来源 | 主库 | 说明 |
|---|---|---|
| `ae711757` | — | 主库起点（`ui-stack-flow` 集成收尾） |
| `e58fb250` | **`96b367be`** | `feat(dmg-linna-c3-mofei-card)`：机制 + 3 张新卡 + 指纹重锁 + 模型包/准入 + C767/C768 + 新指纹档（20 文件，+117,602 −1,316） |
| `4b00dfb9` | **`8cc30ef6`** | `docs(dmg-linna-c3-mofei-card)`：lane 报告 + WORKLOG（2 文件，+154） |
| — | 末笔 | 本报告 + `_memory/WORKLOG.md` 集成登记（显式路径 `git add -f`） |

### 9.2 cherry-pick 过程与冲突处置

1. `git fetch C:\002START\ww-parallel\lane-dmg-linna-c3-mofei-card parallel/dmg-linna-c3-mofei-card`（主库无该对象，本地路径取回）。
2. `e58fb250`：**无冲突**，代码/数据/测试/生成物全部按来源落位。
3. `4b00dfb9`：唯一冲突 `_memory/WORKLOG.md`——两边都在「当前认领」表首行与「最近完成摘要」首条**新增**内容（主库是上一批 `ui-stack-flow*` 两行/一条，来源是本 lane 一行/一条）。属**文档纯新增冲突**，已按并集解决（两边内容全部保留，未删除任何一方记录），其余文件自动合并。代码、数据、测试、基准与指纹文件**零冲突**。

### 9.3 工作树

- 末笔提交后 tracked 工作树干净；仅保留原有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`（构建产物）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；未使用 `git add -A`；未打包 zip；**未推送**。

---

## 10. 覆盖与鉴别力说明（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| C767 | 四分支时间门、e11 暂停、防双算（manual/静态副本/读者数）、摘规则/摘暂停反向红 | 具体伤害数额（只看 `dmgMult` 与层数） |
| C768 + 新卡 | 莫特斐多层曲线与 17.5/17.6 窗末边界、反向 `dur=999` 必红 | 50 层可达性（钳位，不改可观测数字） |
| 3 张新卡 | 高低流光两臂与多层轴的实数（cum/逐行） | 非官方轴组合 |
| 指纹（4,245 行） | 既有 60 角色 236 段轴不回退 | 官方轴里琳奈只有 @3/@6 段带 e11 行，"非战斗""低流光"分支在官方轴不可达 ⇒ 那两个分支只有 C767 与两张新卡在守 |

---

## 11. 待裁与下一批建议

### 11.1 待裁（Wu，继承来源 lane 清单）

| # | 议题 | 现状 / 建议 |
|---:|---|---|
| 1 | `linCombat` 默认值 | 默认 1=战斗（轴默认从进战起算）；建议保持 |
| 2 | `yd` 是否退役 | 本批保留为**显式起始量**（不再自动生成）；建议保留以复现已知积攒场景 |
| 3 | e11 拍余量 | 本批在 e11 拍把起点推到本拍、不补施放期间时间；原文只写「期间不会获得」 |
| 4 | 莫特斐 50 层可达性 | 17 s 窗 × 0.35 s ICD 理论上限仍 < 50；50 层只作钳位，不改可观测数字 |
| 5 | schema S4 既有警告 | 琳奈 C2 `deep 0.25`：`ch__2_deep_2` 与 `lin_c2_next` 同角色同链同乘区同值，疑似双算——本批未动，W 总数仍 72，建议按原文核对后合并或登记豁免 |

### 11.2 下一批建议

1. **受限档补验窗口**：本批按派单不跑 `test-engine@sandbox`；若下一批走 D 档完整发布，安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件 SHA-256。
2. **C3 非战斗分支的场景化**：目前只有 C767 + 两张卡守着；若 Wu 想在轴里表达「脱战巡游再进战」，先定 `linCombat` 与方案保存的默认口径，再加一条跨分支轴卡（现有官方轴不可达该路径）。
3. **琳奈 C2 双算嫌疑（第 5 条待裁）**：核对后再决定是删一条还是登记豁免；两者都会动 baseline，需另开批次重锁。
4. **UI 资源流转纳入 `stack.*`**：来源 lane 的待裁第 5 项已由上一批 `ui-stack-flow`（`4d93078e`）完成，本批无需再立项。