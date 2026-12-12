# dmg-r6-governance-integration · R6 治理收尾（S2 / H4 / 审计 67 处 / master）集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`3d684413f9554f44c4fad8d184c0d9d17a199058`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r6-governance`（分支 `parallel/dmg-r6-governance`，起点 `a8f534318f8a153299b8c0a68743ff2c1ea6a887`）
>
> 来源提交：`9a5e43188e5e0d1c10ebbe8a9dad85cc325dcb6e`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r6-governance.md`、`_work\dmg-r1-followup-integration.md`、`_memory\ADR.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `3d684413`（主库起点）＋ `9a5e4318` = **`50e05db9d2049108e31f8b499ce98dc9a8289de0`**（13 文件 / **+2569 −37**，与来源提交计数一致） |
| 冲突 | 4 处：`_memory/WORKLOG.md`（并集）、`_scripts/test-engine.mjs`（**C792 顺延 C794**）、`_scripts/resource-model-admission.json` 与 `ui-v2/build/resourceModelPackagesData.js`（**生成件，按合并后数据重算**）；生产件（`鸣潮伤害模拟器.html`、`_scripts/_inline.js`、`_scripts/resource-model-adapter.mjs`、`ui-v2/src/rotation/ResourceFlowSection.vue`、`ui-v2/tests/resourceStateFlow.test.js`）与来源提交**逐字节一致** |
| C794 | 来源 C792（H4 `oneHit` 保真）顺延为 **C794**，接在主库既有 C792（心照世心）/C793（仇远挑灯问剑）之后；断言体与判据一字未改 |
| S2 | 资源流转列头／aria／说明「本行后」→「**下一事件前**」，`after` 存储键、写入时刻与时间戳语义**不变**（只改文案与 aria） |
| H4 | 响应派生分支**保留 `oneHit`**、只清 `dmgVal`；`monAbsorbHit` 增加 `dmgVal>0` 前置守卫（防有限血误扣）；`_consumeArm` 证据行号 `11868 → 11869` 同步 |
| 审计 67 处 | `_work/all-character-resource-mechanics-audit.md` 保留 **2026-12-10** 原文与日期，追加 R6 更正说明与 §10；逐条更正 **67 行**（编号 1–67 无缺号、无重复，机器复核）；master 增 `§0.4` |
| 资源面 | 准入 **327 resources / 327 supported / 0 blocked**，矩阵 sha256 `d32843a47273eb2f194118c1a4e514e13060aa352a63a634aeb99b1d01cf2623`；`data/` 未变（R1 的 ADR-11 原样保留） |
| 核心读数 | test-engine **786/786**｜baseline **1255/1255 漂移 0**｜ui-v2 **478/478**｜runtime **426 轴 0 差异 / 327 准入** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单「无需受限档」，跳过 ≠ 通过）；首次 122.7 s、收尾（WORKLOG/报告终态后）122.5 s，两次均 **9/0/0** |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json`（SHA-256 `1f9289ad…e285d`）**差异 0**（R6 无伤害变化 ⇒ **不新建指纹档、不重锁**） |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **3,965,397 B** |
| dist SHA-256 | `7ff2c12f33a82a6ff970c7a6f7e4443556180382f5838b589a280c50ddab486b` |
| SW 版本 | `7ff2c12f33a8`（`ui-v2\dist\sw.js` 的 `CACHE_VERSION`，= dist SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,965,397 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | R1 后续集成后（`3d684413`） | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| test-engine | 785 | **786** | **+1** | 新增 **C794**（来源 C792 顺延）；主库 C792/C793 原样保留，无删改 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | R6 不动 `data/`，S2/H4 只改文案与诊断 ⇒ 逐卡逐位不变 |
| ui-v2 测试 | 478 | **478** | 0 | `resourceStateFlow.test.js` 与来源逐字一致（文案断言改口，不增删用例） |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源总量与 `data/` 未变；准入矩阵因证据行号 `11869` 重冻结（sha256 `d32843a4…`） |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变 |
| 内联包 `resourceModelPackagesData.js` | 767,332 B | **767,332 B** | 0 | 从合并后生产件重生成：仅 `ENGINE_OPEN_BRIDGES.source.line 11868 → 11869`（等长替换） |
| `_scripts/resource-model-admission.json` | 264,151 B（`ddea9cb0…`） | **264,151 B（`d32843a4…`）** | 0 B | 同尺寸重冻结：证据行号与矩阵戳记更新，维度计数不变（reader na 287 / supported 40） |
| `dist/index.html` | 3,965,310 B | **3,965,397 B** | **+87 B** | 其中 **+72 B** = S2 文案/aria（A/B 实测，见 §8.2）；其余 +15 B 与 R6 输入无关（同输入重建 3,965,325 B，见 §8.2 说明） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `3d684413` | 主库起点（R1 后续集成报告与 WORKLOG 收尾） |
| `9a5e4318` | **`50e05db9`** | `fix(r6): close resource governance gaps`；13 文件 / +2569 −37 |
| — | 收尾 docs 提交 | 本报告 + `_memory/WORKLOG.md` 最终登记（主题 `docs(dmg-r6-governance-integration): 集成验收报告与 WORKLOG 登记`，以 `git log -1 --oneline` 为准）；未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r6-governance parallel/dmg-r6-governance`，只引入提交对象，不改来源分支。
- **冲突 4 处，全部落在派单预授权面**，逐项处置：

| 文件 | 冲突形态 | 处置 |
|---|---|---|
| `_memory/WORKLOG.md` | 认领表与 §4 两端各改一处 | 保留主库全部历史行 ＋ 来源 lane 行 ＋ 本批集成本行（并集）；为守 ACTIVE-SIZE 限额把 R1 一条长摘要压成短指针（保留历史行） |
| `_scripts/test-engine.mjs` | 双方都在 `C791` 之后追加断言块 | 主库 C792/C793 原样保留；来源块整块**顺延为 C794**（变量 `c792/n792 → c794/n794`、注释与 `add()` 名称同步改号），**判据一字未改** |
| `_scripts/resource-model-admission.json` | 整文件（矩阵戳记/证据锚点） | **不手改数字**：`node _scripts/resource-model-runtime-verify.mjs --admission --write` 从合并后生产件重冻结，`--check` 复验 PASS |
| `ui-v2/build/resourceModelPackagesData.js` | 整文件（单行 canonical JSON） | `node ui-v2/build/resourceModelPackages.js --write` 从合并后数据重生成，`--check` 复验 PASS（bytes=767332） |

- 落地后核对（`git diff --stat 9a5e4318 HEAD`）：生产件 5 个路径（`鸣潮伤害模拟器.html`、`_scripts/_inline.js`、`_scripts/resource-model-adapter.mjs`、`ui-v2/src/rotation/ResourceFlowSection.vue`、`ui-v2/tests/resourceStateFlow.test.js`）**空输出** ⇒ 与来源提交逐字节一致；差异只有 §3 说明的五类：
  `_memory/WORKLOG.md`（并集）、`_scripts/test-engine.mjs`（C794）、`_scripts/resource-model-admission.json`（重冻结）、`ui-v2/build/resourceModelPackagesData.js`（重生成）、`ui-v2/tests/respOnlyLabel.test.js`（注释 `C704/C792` → `C704/C794`，1 行）。
- `data/` 与主库 `HEAD` **无差异**：R1 的 ADR-11（达妮娅 r31 清空侧不设门）原样保留，R6 未回退。

---

## 3. 本批三项语义

### 3.1 C794 · H4 响应派生行 `oneHit` 保真（生产件改动 + 新断言）

| 项 | 内容 |
|---|---|
| 生产落点 | `鸣潮伤害模拟器.html`（`runSimulation` 的 `_rDer` 分支）与 `_scripts/_inline.js` 同源两处 |
| 改动前 | `if (_rDer) { r.dmgVal = 0; r.oneHit = 0; r.respDerived = _rDer; }` ⇒ 行检查器「单次伤害」显示 0，与同屏倍率/攻击力自相矛盾 |
| 改动后 | `if (_rDer) { r.dmgVal = 0; r.respDerived = _rDer; }`；扣血口 `monAbsorbHit` 前置 `if (!(Number(r && r.dmgVal) > 0)) return null;` |
| 语义 | `dmgVal=0` 防双算不变；`oneHit>0` 保留「若按直伤结算会是多少」的诊断真值；`dmgVal>0` 守卫保证有限血目标不被响应派生行误扣 |
| C794 四臂 | ①生产链：露西 `c01` 响应派生行 `dmg=0`、`oneHit=11916.860686890976`、`respDerived.owner/skill` 正确；②有限血 `1e9`：`Mon.book().hit=0`、`hp=1e9` 不误扣；③反向：摘 `harmResp.respSkill` ⇒ 同一行变真直伤 `dmg=23833.72…` 且扣血，插回 ⇒ `oneHit` 逐位复原；④源码锚：HTML/`_inline.js` 都不再清 `oneHit` 且都有守卫，`rowBreakdown.js` 仍映射「单次伤害」 |
| 末行 | `PASS C794 H4响应派生行oneHit保真(dmg0/oneHit>0/有限血不扣血/摘respSkill直伤反向/还原) ①响应派生 c01：dmg=0、oneHit=11916.860686890976、respDerived={"owner":"露西","skill":"c01",…}｜②有限血 book.hit=0、hp=1000000000（须 0 / 1e9）｜③摘 respSkill ⇒ dmg=23833.72…、book.hit=23833.72…、hp=999976166.27…；插回 ⇒ dmg=0、oneHit 逐位同 true｜④源码/扣血守卫=true、rowBreakdown 单次伤害映射=true` |
| 证据行号 | H4 插入 1 行 ⇒ `_scripts/resource-model-adapter.mjs` 的 `ENGINE_OPEN_BRIDGES.source.line` 11868 → **11869**（磁盘 `鸣潮伤害模拟器.html` 第 11869 行实测为 `const _consumeArm = function (ev, t) {`），内联包与准入随权重算 |

### 3.2 S2 · 资源流转文案与 aria 收口（只改文案，机制不动）

| 项 | 内容 |
|---|---|
| 文件 | `C:\002START\鸣潮伤害模拟器2\ui-v2\src\rotation\ResourceFlowSection.vue`（组件注释、说明段、列头、aria 四处） |
| 改口 | 「本行后」→「**下一事件前**」；说明明确「本行前＝本行开始前写入」「下一事件前＝下一事件边界写入，时间戳记在本行起点」 |
| 不变 | 存储键仍 `row.resourceStateOverrides.after`（旧方案与导入格式不受影响）；`after` 的**写入时刻、时间戳与任何伤害数字**不变 |
| 界面入口 | 输出轴 → 点轴行「检查」→ 抽屉「资源流转 · <角色>」；每行两个数字框「本行前／下一事件前」，留空＝不覆盖；保存后整轴重算，本区与伤害一起刷新 |
| 测试 | `ui-v2/tests/resourceStateFlow.test.js`：用例改名、组件 SSR 断言要求出现 `下一事件前` 且**禁止**再出现 `本行后`（与来源逐字一致） |

### 3.3 审计 67 处回写与 master 状态增量

| 项 | 内容 |
|---|---|
| 审计文件 | `C:\002START\鸣潮伤害模拟器2\_work\all-character-resource-mechanics-audit.md`（1052 行；**CRLF**，与来源提交一致，未改行尾） |
| 原日期 | 保留标题、`生成日期：2026-12-10` 与 §0–§9 全部历史原文，**不回写历史** |
| 更正说明 | 文首追加「2026-12-12 R6 更正说明」：§0–§9 不再代表当前实现，更正集中 §10 |
| §10 | §10.1 去重口径（六组自报 69 − g4 一条前批已修 − g6 一条确认正确 = **67**）；§10.2 逐条更正 **67 行**（g1 9＋g2 12＋g3 15＋g4 17＋g5 5＋g6 9）；§10.3 当前生产回写摘要 |
| 机器复核 | 逐条编号 `rows=67 min=1 max=67 unique=67 missing=[] duplicates=[]` |
| master | `_work/resource-mechanics-unified-master-2026-12-11.md`（1149 行）新增 `§0.4 R6 治理收尾（2026-12-12 · 起点 a8f53431）`（第 72 行）；原 §0.1–§0.3、§8.6–§8.10 保留，不回改 12-11 历史合成 |
| 入库方式 | 两个 `_work/` 文档在本批随来源提交**首次入库**（此前被 `.gitignore` 忽略、只在磁盘）；`_work/dmg-r6-governance.md`（来源报告 262 行）同批入库 |

---

## 4. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r6-governance-integration\`

| # | 命令 | exit | 实测末行/关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (786 项)**；C792/C793/C794 均 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 60 角色/430 轴｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19**；用时 8074 ms |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0/S0b/S1/S2/S3/S4/S5 各 H=0**；W **72**（S3 71 / S4 1）；`结构契约通过`；BUFFS 525 / 角色 60 / DATA_STATES 58 / DATA_MODS 11 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **327/327** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 compiled=1/effective=1 vs 关闭 1/0） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS`；resources **327** / supported **327** / blocked **0**；sha256 `d32843a47273eb2f194118c1a4e514e13060aa352a63a634aeb99b1d01cf2623` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（27.7 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true；errors **0** / warnings **0** / failedChecks **0** / passedChecks **29**；WORKLOG 终态 **29,661 B**（限额 30,720） |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check` | 0 | 无输出 |

生成件守漂移：`node ui-v2/build/resourceModelPackages.js --check` → `PASS … bytes=767332`（exit 0）。

---

## 5. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r6-governance-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（当前 post-G5-readers 档；R6 无伤害变化 ⇒ 本批**不新建指纹档**）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0 |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜786 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，`countsAsPass=false`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 122.5 s**（收尾运行，覆盖 WORKLOG/报告终态；首轮 122.7 s，同为 9/0/0。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r6-governance-integration\summary.json`、`metrics.json` 与同目录 `*.log`）。

---

## 6. 构建与 8787

### 6.1 交付构建

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，1.87 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,965,397 B** |
| SHA-256 | `7ff2c12f33a82a6ff970c7a6f7e4443556180382f5838b589a280c50ddab486b` |
| SW `CACHE_VERSION` | `7ff2c12f33a8`（= dist SHA-256 前 12 位） |
| 其它产物 | `manifest.webmanifest` 564 B、`sw.js` 2,121 B |

### 6.2 dist 差额归因（A/B 实测）

| 步骤 | 操作 | dist 字节 | SHA-256 |
|---|---|---:|---|
| A | 临时 `git checkout 3d684413 -- ui-v2/src/rotation/ResourceFlowSection.vue`（撤 S2 文案）后重建 | **3,965,325** | `cda91c356fe234649613bba35b522c4c5e2bf21d4dd3b69f5baa6d0e06e61579` |
| B | `git checkout HEAD --` 还原后重建 | **3,965,397** | `7ff2c12f33a8…ab486b` |

- **A→B 实测 +72 B，全部来自 S2 文案/aria**（`下一事件前`×4 进入 bundle，`本行后` 0 命中）。
- H4 与生成件**不改变 dist 字节**：`monAbsorbHit` 在 dist 中 **0 命中**（引擎不进 Vue bundle）；内联包仅 `11868 → 11869` 等长替换——实测把内联包也回退到 `3d684413` 版本重建，得**同字节数 3,965,325**、仅 SHA 不同（`2d9c9f4f0f5c2a45d51bdd2a34adf718e88ae172288ed9de8a415b4fa74c411e`）。
- 说明（如实登记）：上述「R1 两件输入」重建得 **3,965,325 B**，与 R1 报告交付值 **3,965,310 B** 差 **+15 B**；本树内重复构建字节稳定（两次同值），`ui-v2/node_modules` 自 2026-12-07 未变（vite **6.4.6**），该 +15 B 不来自 R6 的任何 bundle 输入，未逐字符定位（差异段落在压缩后的框架代码区，无法归因到具体源行）。**本批自身增量以 A→B 的 +72 B 为准。**

### 6.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`npm run serve -- --port 8787` 起，2026-12-12 00:30 起在跑；`serveStatic` 每请求现读 `dist/index.html`，构建后即时生效，**未重启**） |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,965,397 B，SHA-256 `7ff2c12f…ab486b` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,965,397 B，SHA-256 `7ff2c12f…ab486b` |
| 逐字节核验 | `fc /b dist local`、`fc /b dist lan`、`fc /b local lan` 均 **`FC: no differences encountered` / exit 0** |

> 说明：该服务是**单文件托管**（`serve.mjs` 对任何非 `/api/*` 路径都返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`7ff2c12f33a8`）。

---

## 7. 工作树与提交

- 实现提交 `50e05db9` 已包含来源 13 文件；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-r6-governance-integration.md`（`_work/` 在 `.gitignore`，用 `git add -f -- <显式路径>`）
- WORKLOG 限额：合并前 30,578 B → 加来源 lane 行 30,799 B（超 30,720）⇒ 按既有 ACTIVE-SIZE 规则压缩：把 R1 一条长摘要压成短指针（**保留其历史行**）、把 `fix-append-beforehit-integration` 与 `fix-h3-n3-integration` 两条最长行并入既有「历史集成批」归档行（两批在 §4 与本批报告里都有指针），终态 **29,661 B**，`agent-text-lint` 0/0/29。
- 既有未跟踪项保持不动、不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`；全程**未使用 `git add -A`**。
- 全程**未推送**。

---

## 8. 剩余边界与下一批建议

1. **指纹看不见 H4**：H4 只改诊断真值与扣血守卫，426 轴 / 4253 行逐位不变；守门人是 **C794** 的四层判据（行为 + 有限血 + 反向 + 源码锚）。下批若继续动 `runSimulation` 的派生分支，须同步该断言的源码锚正则。
2. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`countsAsPass=false`）。若要当「可发布级」证据，需另派 `workspace-write` 子会话复跑同批路径与同哈希的 `node _scripts/test-engine.mjs`，末行须同为 786。
3. **审计文档行尾不统一**：`_work/all-character-resource-mechanics-audit.md` 全文件 **CRLF**（来源 lane 状态），同批的 master 与 `dmg-r6-governance.md` 是 LF；`git diff --check`（未暂存）无输出，但 `git diff --cached --check` 会把该文件的每一新增行报成 trailing whitespace。建议下一批文档清理时统一转 LF（纯文档批，不动代码）。
4. **构建基线漂移 +15 B**：以 R1 两件输入重建得 3,965,325 B / `2d9c9f4f…`，与 R1 交付 3,965,310 B / `f3d785db…` 不同；本批自身增量已用 A/B 隔离为 +72 B（S2）。若以后要拿 dist 字节做跨批回归，建议先固定 node_modules 与 `package-lock` 的落地时点，并在报告里记 `npm ls vite` 版本。
5. **master 里的资源缺口未动**：12-12 复账的 **54 条完全缺失**、**12 条半接**、**15 条待裁** 不因本批改变；W-20（赞妮【烈阳余烬】`targetScoped` 多目标串账）仍开。
6. **S2 语义边界**：「下一事件前」沿用现有写入时刻（下一事件边界、时间戳记本行起点）；若玩家/Wu 期望「真正在下一事件**之前**（提前）写入」，那是引擎时序改动，须另开批次并配基准卡。
7. **8787 仍是单文件托管**：`/sw.js`、`/manifest.webmanifest` 都被 SPA 兜底为 index.html，PWA 相关只在本机文件层面成立；真机安装/离线校验需另开小批改静态路由与 `sw.js` 注册路径。
8. **下一批建议**：① 文档行尾与 `_work/` 入库规范统一（含 `git diff --cached --check` 口径写进 118）；② 资源缺口按「54 条完全缺失」先做 P0 分批（每批 ≤6 角色，接完跑九闸）；③ 待裁 15 条交 Wu 拍板后并入机制批。
