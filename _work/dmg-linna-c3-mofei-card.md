# dmg-linna-c3-mofei-card · 琳奈 C3 预调色门 + 莫特斐多层专用轴

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-linna-c3-mofei-card`
> 分支：`parallel/dmg-linna-c3-mofei-card`｜起点：`45b80eaca8681631be5183fdf3a5de7d679d0927`
> 边界：不推送；不跑九闸 / build / 8787；不提交 `dist/`、`node_modules/`、`_export/` 等派单外产物。

## 0. DoR / 设计冻结

- [x] 起点 HEAD 已记录；`git clone --no-hardlinks --no-checkout` 后切分支，`git rev-parse --git-dir --git-common-dir` 均为 `.git`，`.git/objects/info/alternates` 不存在。
- [x] 已读根目录 `AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`机制交流/118-协作与交付规则-v2.1.md`。
- [x] 依据：`_work/dmg-linna-patrol.md`、`_work/dmg-mofei-integration.md`、原文缓存 `_scripts/_appfeng-cache/1509.json` 与 `1204.json`。
- [x] 影响面：`data/机制-状态.js`（琳奈 C3 时间门 + 轴级战斗态输入；莫特斐不改机制）、`_scripts/baseline-gen.mjs`（新增 3 张输出轴卡）、基准/指纹重锁、模型包/准入/runtime/test-engine。
- [x] 断言计划：新增 C767（琳奈 C3 门/防双算/四分支/反向）、C768（莫特斐 `songLayers@c4` 多层与窗末边界卡）。
- [x] 保护面：不改引擎 HTML、不改莫特斐既有机制、不跑九闸/build/8787、不推送。

### 实施口径

1. 琳奈 C3：删除 `on:"manual"` 的预调色顶数入口，`yudiao.init` 与轴行默认 25→0；新增 `linYdLast`/`linYdMode` 两个内部簿记资源与 `linCombat` 轴级输入（默认 1=战斗）。按原文四分支：战斗+流光≥120 每 1 秒 +1；战斗+流光<120 每 0.5 秒 −1；非战斗+流光≥120 每 0.5 秒 +1；非战斗+流光<120 每 1 秒 −1。首次事件从轴起点 0 初始化并补齐整周期；分支切换重置节拍；e11 拍暂停获得，结束仍清空。
2. 防双算：静态 BUFFS 不恢复旧 `ch__3_elem_3`；预调色唯一读者仍为 `DATA_STATES.琳奈.rules` 的 e11 `add.elem=0.55*res.yudiao`；轴行 `yd` 只作为显式起始量，不再有 manual 规则覆盖它。
3. 莫特斐：新增 `rotation/莫特斐.songLayers@c4`，用 17 秒窗内多次加强音叠层，并在 `t=17.5`（窗末）与 `t=17.6`（窗外）成对观察 buff 是否仍在。

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 克隆独立性 | `git rev-parse --git-dir --git-common-dir` 均为 `.git`（不共享）；`.git/objects/info/alternates` 不存在 |
| 分支 / 起点 | `parallel/dmg-linna-c3-mofei-card`／`45b80eac` |
| 琳奈 C3 | 四分支时间门接真；`yudiao` 起手 0；旧 manual 顶数退役；e11 唯一读者与清空保留 |
| 莫特斐新卡 | `rotation/莫特斐@c4.songLayers`：12 命中／cum 24,289.933；17.5 有 `mtf_song_dmg`，17.6 回基 |
| 新增卡数 | 3 张：琳奈高/低流光各 1、莫特斐多层/窗末 1；轴卡 426→429，输出轴 422→425 |
| 既有基准数字 | 0 漂移；`baseline-run` 1,251→**1,254/1,254**（+3 新卡） |
| 指纹重锁 | 琳奈 @3/@6 仅 e11 行变化：**−53,455.653／−58,899.686**；新档案 4,245 行，`--vs-archive` 0 差 |
| 模型 / 准入 | 53 包不变；资源 **291→293**；准入 **293 supported / 0 blocked**；内联包 **669,131 B** |
| 核心读数 | `test-engine` **761/761**；`baseline-run` **1254/1254**；`ui-v2` **452/452**；runtime **425 轴 / 差异 0**；schema **H=0/W=72** |
| 提交 / 推送 | 显式路径提交；**未推送** |

## 2. 门读者 / 防双算

### 2.1 唯一读者与写入面

| 类型 | 位置 | 内容 |
|---|---|---|
| 唯一乘区读者 | `DATA_STATES.琳奈.rules` | `on:"hit", phase:"before", when:{skill:"e11"}` → `add.elem = 0.55 * res.yudiao` |
| 时间写入 | 同上，4 条 `phase:"pre"` 规则 | 分支同步／e11 暂停／高流光获得／低流光失去 |
| 结束清空 | 同上，`phase:"after"` | e11 结束后 `clear:["yudiao"]` |
| 显式起始量 | `initFromAxis.yudiao = "yd"` | 轴行 `yd` 只给初始层数；默认 0；上限 25 |
| 内部簿记 | `res.linYdLast`／`res.linYdMode` | 均 `internal:true`、`chainMin:3`，不进资源面板默认展示 |
| 轴级外参 | `DATA_AXIS_FIELDS._axis.linCombat` | 1=战斗（默认）／0=非战斗 |

### 2.2 防双算证据

- `on:"manual"` 且写 `yudiao` 的规则数 **0**；旧 `set yudiao=min(pre,25)` 已物理删除。
- 静态 `DATA_BUFFS` 中旧 `ch__3_elem_3` 条数 **0**。
- 预调色读者规则数 **1**；非 e11 技能在 0 层与 25 层两臂伤害逐位相同。
- C767 反向：摘掉获得规则 ⇒ e11 回到 0 层基座；摘掉 e11 暂停 ⇒ 下一拍多补 1 层；还原后逐位复绿。
- 轴行 `pre:25` 不再顶预调色（C767 实测余层 0）；`yd` 仍可作为显式起始量使用。

## 3. 新卡

| 卡 | 链 / 行数 / 命中 | cum（Raw） | 关键读数 |
|---|---|---:|---|
| `rotation/琳奈@c3.c3PrecolorGain` | 3／5／5 | **53,455**（53,454.535） | 流光 120 起，@1/@2 各 +1；e11@3 吃 2 层（dmgMult 2.999，标准面板）后清空 |
| `rotation/琳奈@c3.c3PrecolorLoss` | 3／5／5 | **58,174**（58,173.695） | 流光 119、yd=5 起，@0.5/@1 后剩 3；e11@1.2 吃 3 层（dmgMult 3.549）后清空 |
| `rotation/莫特斐@c4.songLayers` | 4／8／12 | **24,290**（24,289.933） | r11 序列 1,334.917→1,345.799→1,356.681→1,367.564→1,378.446→1,389.329；17.6 窗外回 1,334.917 |

莫特斐卡边界：`r01@0.5` 开 17 秒窗（窗末 17.5）；`r11@17.5` 仍带 `mtf_song_dmg`，`r11@17.6` 不带该 buff。C768 反向把 `dur` 改 999 后，17.6 错误带 buff；还原后整份结果逐位回到基卡。

## 4. 数字归因与重锁

### 4.1 既有指纹逐行归因

| 段 | cum 改前 | cum 改后 | Δ | 唯一变动行 |
|---|---:|---:|---:|---|
| 琳奈 @3 | 253,180.390531 | 199,724.737374 | **−53,455.653156** | t=4 e11：60,531.237792→7,075.584636 |
| 琳奈 @6 | 322,865.005973 | 263,965.319539 | **−58,899.686434** | t=4 e11：66,695.863111→7,796.176677 |

两段均只有 e11 一行变化，`Σ逐行 Δ = 整轴 Δ`；行数 14 不变。原因：官方轴流光起手 0、未进巡游，旧口径却因 `yudiao.init=25` 让 e11 白吃 25 层（+1375% 属性增伤）；新口径按时间门从 0 起，官方轴没有高流光事件，故 e11 回到 0 层。

### 4.2 基准卡与 manifest

- 既有 60 张角色卡与 426 张旧轴卡数字 **0 漂移**；本批新增 3 张 pending 输出轴卡。
- `baseline-gen --chars=琳奈,莫特斐 --relock=pending` 重算并登记：`panels 60／cases 295／comps 181／units 288／exempt 1／rotations 429`。
- `manifest.relock.oldValues=[]`（没有旧卡数字变化）；`relock.history` 保留最近 10 次，本批 reason 已登记。
- `evcov-pre.json` 的琳奈 @3/@6 重录条目更新为上述新 fp/cum，重录段总数仍 93（替换旧条目，不新增）。

### 4.3 指纹档案

- 新档：`_scripts/fingerprint/archive/fp-archive-linna-c3-mofei-card.json`，**4,245 行／3,029,250 B**，tag `dmg-linna-c3-mofei-card`。
- `migrate-fingerprint --vs-archive`：**60 角色／236 段轴／4,245 行／差异 0／硬失败 0**。
- 旧档 `fp-archive-mofei-layers.json` 等原样保留。

## 5. 模型包 / admission / runtime / test-engine

| 指标 | 起点 | 本批 | 差额 |
|---|---:|---:|---:|
| 角色包 | 53 | **53** | 0 |
| 资源条目 | 291 | **293** | +2：`琳奈.linYdLast`／`琳奈.linYdMode` |
| 准入 | 291/291/0 | **293/293/0** | +2 supported |
| 内联生成件 | 663,290 B | **669,131 B** | 重生成 |
| 冻结件 sha256 | `b69de9e4…3be4fe0` | **`3bc9ecd09dd286de1c9973fba779517f746187704a63233ea33bcbfbb0a28428`** | `--admission --write/--check` |
| test-engine | 759 | **761** | +C767/C768 |
| runtime 轴数 | 422 | **425** | +3 新卡 |

生成物均由生产脚本重算：`resourceModelPackages.js --write`、`resource-model-runtime-verify.mjs --admission --write`。`ADMISSION_POLICY`、C743/C744/C745、runtime selftest 与 UI 资源模型测试计数同步 293；C745 轴数同步 425。

## 6. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (761 项)**；C767/C768 全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威漂移 0／未核漂移 0／exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | S0~S5 **H=0**；W=72（S3 71／S4 1） |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425／逐位一致 425／差异 0／准入 293/293** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **425／差异 0**；默认臂 1/1，关闭臂 1/0 |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；293/293/0；sha256 `3bc9ecd0…428` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265** |
| `cd ui-v2 && npm test` | 0 | **tests 452／pass 452／fail 0／skipped 0** |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | errors 0／warnings 0／passedChecks 29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11／violations 0 |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350／violations 0 |
| `node _scripts/assertion-contract-lint.mjs` | 0 | C767/C768 **blocks=2 complete=2** |
| `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（`data/机制-状态.js` 保持 CRLF；未做行尾转换） |

开发期首轮红项均为旧口径/未生成件：C197 仍按 manual 前置、C247 不允许 extra@c4、C477 规则下标移位、C720 仍把 yudiao 当默认满值、C743–C745 未重生成包/缺 acorn、C767 期望值未按夹具基座归一；已按生产口径修正并复跑到全绿。

**未跑（按派单）**：九闸 `verify-all`、`npm run build`、8787 双地址、独立受限档。

## 7. UI 入口与待裁

### 7.1 UI 入口

- 新输入：`ui-v2` →「计算口径」→ 轴级输入 **`琳奈·C3 预调色战斗状态`**（默认战斗；可切非战斗）。改完立即重算并随方案保存。
- 既有输入：轴表琳奈行的 `预调色 yd`（默认 0，只作显式起始量）、`流光 lg`（默认 0）、`溢彩 yc` 保留。
- 输出：行检查器 →「资源流转」可看 `预调色／流光` 的前后值；`linYdLast`、`linYdMode` 为内部簿记，默认折叠。
- 莫特斐新卡无新输入；导入 `rotation/莫特斐@c4.songLayers` 后，在逐击/buff 账本看 17.5 与 17.6 的 `mtf_song_dmg` 有无。

### 7.2 待裁（Wu）

| # | 议题 | 现状 / 建议 |
|---:|---|---|
| 1 | `linCombat` 默认值 | 默认 1=战斗（模拟器轴默认从进战起算）；建议保持。 |
| 2 | `yd` 是否退役 | 本批保留为**显式起始量**，不再承担自动生成；建议保留以便复现已知积攒场景。 |
| 3 | e11 节拍余量 | 本批在 e11 拍把起点推到本拍，不补施放期间时间；原文只写“期间不会获得”，未写结束后是否保留余量。建议保持暂停重置。 |
| 4 | 莫特斐 50 层可达性 | 17 秒窗 × 0.35 秒 ICD 理论上限仍小于 50；50 层只作钳位，不改可观测数字（继承上一批结论）。 |
| 5 | UI 资源流转纳入 `stack.*` | 仍未做；`加强音` 只在原始资源账本可见。属跨角色 UI 契约变更，建议单独立项。 |

## 8. 提交

代码/数据/测试提交：**`e58fb250`**（20 文件，显式路径）。

报告与 WORKLOG 提交：本文件 + `_memory/WORKLOG.md`，显式路径提交（`_work/` 在 `.gitignore` 中，按仓库惯例 `git add -f`）。
**未推送远程。**
