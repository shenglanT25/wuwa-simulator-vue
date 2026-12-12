# dmg-r1-followup-integration · R1 后续小批（心 z06 / 仇远退出清零 / 达妮娅 r31 ADR-11）集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`a8f534318f8a153299b8c0a68743ff2c1ea6a887`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r1-followup`（分支 `parallel/dmg-r1-followup`，起点 `a8f53431`）
>
> 来源提交：`13a8e2274f2b64e1873f760e9dd5040005773b6f`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r1-followup.md`、ADR-11、帧表后续集成报告 `_work\fix-t3-t4-followup-integration.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `a8f53431`（主库起点）＋ `13a8e227` = **`49ff52d073a1785606e6dd110f9c9d3d550d274b`** |
| 冲突 | **零冲突**：cherry-pick 直接成功；`git diff --stat 49ff52d0 13a8e227` **无输出**，7 个文件与来源提交逐字节一致 |
| C792 | 心【照世心】z06 清 300 的专项断言（形状 + 成对 + 旁路 + 摘 `clear` 反向） |
| C793 | 仇远【挑灯问剑】`set` 原语：三连不扣（600）／退出淋漓醉墨清零（0）／未满 400 对照／摘 `set.tiandeng` 反向 |
| 达妮娅 r31（ADR-11） | 删 `if:"res.conformal >= 100"` 清空门 ⇒ 共形**有多少清多少**、虚质粒子**无条件清 0**、**不吞技能**；C97/C730 改口、C352 0 链虚质 **73 → 28** |
| 资源口径 | 准入 **327 resources / 327 supported / 0 blocked**，sha256 `ddea9cb0…f640`；`达妮娅.conformal` 的 `reader` **supported → na**（唯一维度变化） |
| 核心读数 | test-engine **785/785**｜baseline **1255/1255 漂移 0**｜ui-v2 **478/478**｜runtime **426 轴 0 差异 / 327 准入** |
| 结构/文本 | schema **H=0 / W=72**（S3 71 / S4 1）｜lint **0/0/29**｜文档 **11/0**｜路径 **352/0**｜`git diff --check` 无输出 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单“无需受限档”，跳过 ≠ 通过）；两次运行均 9/0/0（首次 122.2 s / 收尾 121.7 s，收尾那次在 WORKLOG 终态之后跑，对成交付树） |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json`（SHA-256 `1f9289ad…e285d`）**差异 0** |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **3,965,310 B** |
| dist SHA-256 | `f3d785db0c080b77b67d52d286a5e1db49ad94f45a1621c8cef3018480012b0c` |
| SW 版本 | `f3d785db0c08`（`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` 的 `CACHE_VERSION`） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,965,310 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | 帧表后续集成后（`a8f53431`） | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| test-engine | 783 | **785** | **+2** | 新增 C792、C793（断言体见 §4）；C97/C730/C352 改口后仍全绿，不增删项 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 基准轴共形默认满 100 ⇒ 清空结果改前改后逐位相同（来源报告 §4.1 已逐档归因） |
| ui-v2 测试 | 478 | **478** | 0 | 本批未动 `ui-v2/src`、`ui-v2/tests` |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源总量未变；仅 `达妮娅.conformal` 的 `reader` 维度降级（见 §3.3） |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变，故指纹逐行不变 |
| `data/机制-状态.js` | 1,274,520 B | **1,276,038 B** | **+1,518 B** | 达妮娅 ⑤ 规则注释重写、`conformal`/`vpor` 两处 note 改口 |
| 内联包 `resourceModelPackagesData.js` | 767,857 B | **767,332 B** | **−525 B** | 按合并后 `data/` 重算：r31 消费条去掉 `gate:["res.conformal >= 100"]`，`conformal.readers` 变空 |
| `dist/index.html` | 3,965,244 B | **3,965,310 B** | **+66 B** | 数据文案进入 bundle（+591 B 净）与内联包缩小（−525 B）相抵；改前重建**逐字节复现**旧 dist（见 §6.2） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `a8f53431` | 主库起点（T3/T4 后续集成报告与 WORKLOG 收尾） |
| `13a8e227` | **`49ff52d0`** | `feat(dmg-r1-followup): 心z06/仇远退出清零成对断言 + 达妮娅r31按W-01无条件清空(ADR-11)`；7 文件，+413/−71 |
| — | 收尾 docs 提交 | 本报告 + `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 最终登记；提交主题 `docs(dmg-r1-followup-integration): 集成验收报告与 WORKLOG 登记`（即本报告所在提交，以 `git log -1 --oneline` 为准）；未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r1-followup parallel/dmg-r1-followup`，只引入提交对象，不改来源分支。
- **冲突：无**。lane 起点与主库 HEAD 同为 `a8f53431`，`git cherry-pick 13a8e227` 一次成功，无标记冲突，工作树无残留 `stash`/`CHERRY_PICK_HEAD`。
- 落地后逐文件核对：`git diff --stat HEAD 13a8e227` **空输出、exit 0**，即
  `_memory/ADR.md`、`_memory/WORKLOG.md`、`_scripts/resource-model-admission.json`、`_scripts/test-engine.mjs`、
  `_work/dmg-r1-followup.md`、`data/机制-状态.js`、`ui-v2/build/resourceModelPackagesData.js` 七个文件与来源提交逐字节一致。
  WORKLOG 因此自动满足派单要求的「保留主库全部历史行 + 来源 lane 行 + 本集成行」并集口径（来源对本文件的 diff 只**新增** lane 行、并把一条旧长摘要压成指针，未删历史行）。
- 生成件纪律：`ui-v2/build/resourceModelPackagesData.js` 与 `_scripts/resource-model-admission.json` 都是**从合并后 `data/` 重算**的结果，没有手改数字。落地后核 `node ui-v2/build/resourceModelPackages.js --check`
  → `PASS … bytes=767332`（幂等），`--admission --check` → `327/327/0`，两者与来源读数逐字相同。

---

## 3. 本批三项语义

### 3.1 C792 · 心【照世心】z06 清 300（新增断言，生产件不变）

| 项 | 内容 |
|---|---|
| 生产落点 | `data\机制-状态.js` 心块：`on:"hit", phase:"after", when:{skill:"z06"}, clear:["zhao"]`（无 `if`）；`res.zhao` = `max 300` |
| 原文 | `1311.json` 共鸣回路：「【照世心】被消耗至0时…替换为重击·照世相·临寰宇」＋「退出统御众机时清除【照世心】」 |
| 四臂 | 形状（`hit/after` + `skill z06` + `clear` 恰为 `["zhao"]`、`if="null"`、`max=300`）｜成对（变5 ⇒ **300**／变5→z06 ⇒ **0**／对照臂 变5→普攻 ⇒ **300 保持**）｜旁路（应世心 0/0、霆心域 0/0 逐位不变）｜反向（摘 `clear` ⇒ 仍 300，还原 ⇒ 0） |
| 末行 | `PASS C792 心照世心z06清空(变5得300→z06清0·旁路不动·摘clear反向) … 判定：形状=true 成对=true 旁路=true 反向=true` |
| 补的口子 | 原 `C356` 只守「变5/变6 +300」「统御众机 e03 进 / z06 退」，z06 的**清空**没有专属断言；谁把 `clear` 改成 `take 300` 或删掉，C792 必红 |

### 3.2 C793 · 仇远【挑灯问剑】三连不扣 + 退出淋漓醉墨清零（新增断言，生产件不变）

| 项 | 内容 |
|---|---|
| 生产落点 | `data\机制-状态.js` 仇远块：`on:"hit", phase:"pre", if:"res.lzzy && t > res.lzzyUntil"` → `set:{lzzy:false, tiandeng:0, exitPend:true}`（**`set` 原语**，不是 `take`/`clear`）；`res.tiandeng.max = 600` |
| 原文 | `1411.json`：「【挑灯问剑】耗尽时，仇远提前退出【淋漓醉墨】」／「【淋漓醉墨】状态结束时，清空【挑灯问剑】」；答剑三连「…依次施放答剑·弦歌不辍/割股之心/忠烈死节」——**未给每段点数** |
| 四臂 | 形状（`hit/pre` + **无 `when`** + `if` 双读 `res.lzzy`/`res.lzzyUntil` + `set` 含三项、**`take=false`/`clear=false`**、全块 `take:{tiandeng}` 写口 **0 条**）｜三连（`td=600` → `z11→z21→e1` ⇒ **600**，淋漓醉墨 true、窗至 9）｜退出（`+t=20` ⇒ **0**，淋漓醉墨 false）｜对照（未满 `td=400` ⇒ **400**，窗 -99、不清）｜反向（摘 `set.tiandeng` ⇒ 仍 600，还原 ⇒ 0） |
| 末行 | `PASS C793 仇远挑灯问剑(三连不扣·退出淋漓醉墨清零·未满不清·摘set反向) … 判定：形状=true 成对=true 反向=true` |
| 补的口子 | 原 `C228` 只守「400 竹照门槛 / 变奏 +400 / 满 600 入场」。按派单「逐段消耗原文无数 ⇒ 保持现状只守退出清零」，本批**不新增任何 `take`**；C793 同时把「现状不扣」写成可鉴别臂（谁凭空加 `take`，`takes===0` 与三连 600 两条都红） |

### 3.3 达妮娅 r31 清空侧不设门（ADR-11，生产件改动）

| 项 | 内容 |
|---|---|
| 原文 | `_scripts\_appfeng-cache\1211.json` skill[3]：「**【共形能量】满时，可消耗所有【共形能量】与【虚质粒子】施放该技能。**」 |
| 旧口径 | `if:"res.conformal >= 100"` 与 `clear:["conformal","vpor"]` 同条 ⇒ 未满施放时**两池都不清**；`C97`（未满不消耗）、`C730`（未满不清）把旧口径锁死 |
| 新口径 | 按 **W-01**（119 §1.6「技能已进轴即按释放结算」）：「满时」只作**可施放**条件，**清空侧不设门** ⇒ `clear:["conformal","vpor"]` 无条件执行，共形**有多少清多少**、虚质粒子**无条件清 0**，技能**永不被这条规则 gate** |
| 生产件改动 | `data\机制-状态.js` 达妮娅 ⑤ 规则删 `if`；`res.conformal.note`／`res.vpor.note` 改口；`when`/`phase`/`clear` 名单、资源声明、获取侧（变奏 +25 / 每秒 +1 / C3 每秒 +4 / 伪物弥留）**原样未动** |
| 断言改口 | `C97` 名称改「未满也清空(W-01·ADR-11)」，成对臂 `2×r02` ⇒ 80／再放 r31 ⇒ **0**；`C730` 重写（`if` 为空、满 100 ⇒ 0 / 未满 1 ⇒ **0**、`vpor` 归因、**W-01 不吞技能**两臂伤害 4476.015/4476.015 逐位同、摘 `clear` 反向）；`C352` 0 链虚质档 **73 → 28**（Δ−45 = 被 r31 清掉的「起手 20 + 变奏 25」；3 链档因每秒 +4 仍封顶 100 不变） |
| 为什么 0 数字漂移 | 基准轴/预设轴的共形一律 `init:100`（满）⇒ 改前改后清空结果逐位相同；「未满施放」只出现在显式前置/低配置的**测试内部轴**（C352 那一档），不进基准卡 |
| 准入维度变化 | `达妮娅.conformal` 的 `reader` **supported → na**（`if` 删掉后它不再有读者，只剩写口 `r02 gain` / `r31 clear` / manual `set`）；`write/kind/target/unknown/window` 五维逐项不变；`summary.dimensions.reader` na **286→287**、supported **41→40** |
| ADR 留痕 | `_memory\ADR.md` **ADR-11**（accepted，2026-12-12，含背景/决策/理由/影响）随本批入库 |

---

## 4. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r1-followup-integration\`

| # | 命令 | exit | 实测末行/关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (785 项)**；尾部新增 C792/C793 均 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 ✓｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19** |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0/S0b/S1/S2/S3/S4/S5 各 H=0**；W **72**（S3 71 / S4 1）；`结构契约通过`；BUFFS 525 / 角色 60 / DATA_STATES 58 / DATA_MODS 11 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **327/327** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 compiled=1/effective=1 vs 关闭 1/0） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | `CHECK PASS`；resources **327** / supported **327** / blocked **0**；sha256 `ddea9cb0372cb9154f85813f2980ca6e8799d31d438c185c5af9faf149ffd640` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（26.6 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true；errors **0** / warnings **0** / failedChecks **0** / passedChecks **29**；WORKLOG 终态 **30,578 B**（限额 30,720；登记本批两行后超出 315 B，按既有规则把 `fix-t3-t4-integration` 一条旧长摘要压成报告/Git 指针，保留其历史行） |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check` | 0 | 无输出 |

生成件守漂移：`node ui-v2/build/resourceModelPackages.js --check` → `PASS … bytes=767332`（exit 0）。

---

## 5. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r1-followup-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（当前 post-G5-readers 档；本批未新建指纹档）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0 |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜785 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单“无需受限档”，`skipLedger 1`，`countsAsPass=false`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 121.7 s**（收尾运行；首次运行 122.2 s，同为 9/0/0）。两次运行之间只改了 `_memory/WORKLOG.md` 的认领行与摘要行（文档面），生产件、数据、生成件、UI 源码一字未动，`agent-text-lint` 在终态复跑仍 **0/0/29**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r1-followup-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 6. 构建与 8787

### 6.1 交付构建

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，1.87 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,965,310 B** |
| SHA-256 | `f3d785db0c080b77b67d52d286a5e1db49ad94f45a1621c8cef3018480012b0c` |
| SW `CACHE_VERSION` | `f3d785db0c08`（= dist SHA-256 前 12 位） |
| 其它产物 | `manifest.webmanifest` 564 B、`sw.js` 2,121 B（未变） |

### 6.2 dist 差额归因（+66 B 的实测证据）

| 步骤 | 操作 | dist 字节 | SHA-256 |
|---|---|---:|---|
| A | 临时 `git checkout a8f53431 -- data/机制-状态.js ui-v2/build/resourceModelPackagesData.js`（改前两个输入件）后重新构建 | **3,965,244** | `b1e970876df820259db0788fe4de148e605692dfcc8bba8468eb2fe8b2ff8dea` |
| B | `git checkout HEAD --` 还原两件（核 `1,276,038 B`／`058e82bf…`、`767,332 B`／`646cd47f…`）后重新构建 | **3,965,310** | `f3d785db0c08…012b0c` |

- 步骤 A 的 3,965,244 B / `b1e97087…` **与上一批（帧表后续集成）交付值逐字节相同** ⇒ 构建确定性成立，**+66 B 全部来自本批 `data/` 与内联包改动**（数据文案进入 bundle +591 B 净，内联包 −525 B）。
- 两次构建都是 229 modules、无告警失败；还原后 `git status --short` 只剩 4 项既有未跟踪，无残留改动。

### 6.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（沿用既有进程，`serveStatic` 每次请求现读 `dist/index.html`，构建后即时生效，未重启） |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,965,310 B，SHA-256 `f3d785db…012b0c` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,965,310 B，SHA-256 `f3d785db…012b0c` |
| 逐字节核验 | `fc /b dist local`、`fc /b dist lan`、`fc /b local lan` 均 **`FC: no differences encountered` / exit 0** |

> 说明：该服务是**单文件托管**（`serve.mjs` 对任何非 `/api/*` 路径都返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html，**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`f3d785db0c08`）。

---

## 7. 工作树与提交

- 实现提交 `49ff52d0` 已包含来源 7 文件；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-r1-followup-integration.md`（`_work/` 在 `.gitignore`，用 `git add -f -- <显式路径>`）
- 既有未跟踪项保持不动、不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`；全程**未使用 `git add -A`**。
- 收尾提交清单（实际暂存 = 实际提交，2 文件 / +214 −1）：`_memory/WORKLOG.md`、`_work/dmg-r1-followup-integration.md`。
- 全程**未推送**。

---

## 8. 剩余边界与下一批建议

1. **鉴别力缺口（指纹看不到「未满施放」）**：426 轴 / 4253 行指纹的共形一律满值，达妮娅 r31 的门删与不删在指纹与基准卡上都**看不见**。本批的守门人只有 `C97`/`C730`（含 `vpor` 归因与「不吞技能」两臂）与 `C352` 的 0 链档。下一批若再接「可施放条件」类语义，建议把「未满施放」这类非基准轴也写进一条能被 `--intent-diff` 或定向探针识别的台账。
2. **达妮娅「未满施放 r31」实机属非法操作**：本批按 W-01 表达为「有多少清多少、技能照打」，引擎**不报警、照算**。若 Wu 要「可得性诊断」（灯灯 `blocked` 同款 C763 模式），须另立资源位，**不动本条清空**（来源报告 §7-1）。
3. **仇远答剑三连逐段消耗仍无原文数**：现状「不扣」由 `C793` 的可鉴别臂锁住；若实机每段固定扣点，需 Wu 给数，或按「无数 → 轴级输入默认 0」新增入口（R1 §7-4 仍开）。
4. **心【照世心】「消耗至 0 ⇒ 替换为临寰宇」的替换门**：仍是技能替换条件，按 W-01 不建吞技能门；玩家自选 z06 表达，引擎不自动替换（C792 只守清空本身）。
5. **准入「读者数」KPI 已从 41 降到 40**：`达妮娅.conformal` supported→na。若机制总账按「有读者资源数」做 KPI，需同步改口；总量口径仍 327。
6. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`countsAsPass=false`）。若要把本批当“可发布级”证据，需另派 `workspace-write` 子会话复跑同一批路径与同哈希的 `node _scripts/test-engine.mjs`，末行项数须同样为 785。
7. **8787 仍是单文件托管**：`/sw.js`、`/manifest.webmanifest` 都被 SPA 兜底为 index.html，PWA 相关只在本机文件层面成立；若要真机安装/离线校验，需另开小批改静态路由与 `sw.js` 的注册路径。