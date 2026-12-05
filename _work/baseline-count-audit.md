# baseline-run 注入计数 288/289 口径审计

- 日期：2026-12-06
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 基线 HEAD：`fd1161d7b9d2cdfd9ba6ca40e22cb0398c946757`
- 共享窗口：经理已确认 wave7 构建/集成会话均结束，本会话独占运行测试与 `.git`。

## 1. 结论

**不是统计错误，而是汇总文案混用了两种量纲。**

| 量纲 | 数值 | 来源 |
|---|---:|---|
| 注入卡原始条目 `units` | 288 | `manifest.counts.units`；闸0按 `cards[].units` 统计 |
| 不适用条目 `exempt` | 1 | `manifest.counts.exempt`；赞妮 `z13/effectdeep+0.20` |
| 注入类结果行 | 289 | `baseline-run` 把 `units` 与 `exempt` 都登记进 `results.unit`，所以汇总的 289 = 288 + 1 |
| 角色输出轴 | 390 | `rotations` 中不含 `plan` 的条目 |
| 预设方案卡 | 4 | `rotations` 中含 `plan` 的条目 |
| 轴卡文件总数 | 394 | 390 + 4 |

`exempt` 既没有重复计为数值比对卡，也没有漏计：它不参与数值比较，但作为一条“不适用”结果行进入总通过数。旧汇总行把“注入类结果行 289”简写成“注入 289”，与闸0的“原始注入卡 288 / exempt 1”并排时造成 apparent +1。

## 2. 代码证据

- `_scripts/baseline/manifest.json`：`counts = { panels:60, cases:296, comps:181, units:288, exempt:1, rotations:394 }`。
- `_scripts/baseline-run.mjs`：
  - 闸0使用 `integrity.stats`，因此显示 `注入 288 / exempt 1`。
  - 普通注入卡登记为 `record("unit", ...)`。
  - exempt 也登记为 `record("unit", { state:"exempt", ok:true, ... })`。
  - 角色轴登记进 `results.rotation`，预设方案登记进 `results.plan`。
- 旧日志 `C:\002START\鸣潮伤害模拟器2\_work\verify\j131-final\baseline-run.log`：
  - 闸0：`注入 288 / exempt 1`
  - 汇总：`注入 289 ｜ 输出轴 390 ｜ 预设方案 4`

## 3. 修正

### 3.1 统一文案

`_scripts/baseline-run.mjs` 现在输出：

```text
【闸0 · 装载完整性】✓ 60 角色卡 / 394 轴卡（其中输出轴 390 / 预设方案 4） / ... / 注入 288 / exempt 1
面板 60 ｜ 单技能 296 ｜ 对比 181 ｜ 注入 288 + exempt 1（合计 289） ｜ 输出轴 390 ｜ 预设方案 4
【汇总计数断言】✓ 注入 288 + exempt 1 = 289；输出轴 390 + 预设方案 4 = 394
```

### 3.2 固定断言

- `_scripts/baseline/integrity.mjs` 新增 `auditSummaryCounts(...)`，校验：
  - `counts.unit == cards[].units + cards[].exempt`
  - `counts.exempt == cards[].exempt`
  - `counts.rotation == rotations - plans`
  - `counts.plan == plans`
  - `counts.rotation + counts.plan == rotations`
- `baseline-run.mjs` 把该断言纳入退出码，并写入 `latest.json` 的 `summaryCountBad`。
- `_scripts/test-engine.mjs` 新增 **C686**：
  - 读取生产 manifest 与全部卡文件，核六项计数；
  - 内存增加一条 exempt：`units` 不变、exempt +1、注入结果行 +1；
  - 内存增加一条预设轴：轴文件 +1、预设 +1、角色输出轴不变；
  - 直接改坏 `counts.unit` / `counts.rotation` 必须被抓到；
  - 源码锚守统一后的文案。

## 4. 验证

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\baseline-count-audit\`

| 命令 | 退出码 | 实测结果 |
|---|---:|---|
| `node --check _scripts\baseline-run.mjs` | 0 | 语法通过 |
| `node --check _scripts\baseline\integrity.mjs` | 0 | 语法通过 |
| `node --check _scripts\test-engine.mjs` | 0 | 语法通过 |
| `node _scripts\baseline-run.mjs` | 0 | `1220/1220 通过`；权威漂移 0、未核漂移 0、exempt 1；闸0与汇总计数断言均通过 |
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (682 项)`；C686 PASS |
| `node _scripts\schema-check.mjs` | 0 | `结论：结构契约通过`；H=0，W=73（S3 72 / S4 1） |

原始日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\baseline-count-audit\baseline-pre.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\baseline-count-audit\baseline-post.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\baseline-count-audit\test-engine-post.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\baseline-count-audit\schema-check-post.log`

### 4.1 断言有效性记录

实现首轮曾把汇总的 `results.rotation` 误当成含预设的 394，导致输出轴被算成 386，新增断言当场判红（退出码 1）。核对记录路径后确认：`results.rotation` 本来就只有 390，预设 4 在 `results.plan`。修正为 `390 + 4 = 394` 后复绿。该轮红项证明固定断言确实参与退出码，不是装饰。

### 4.2 既有卡数与 KPI 不变

对改前/改后的 **455 个基准文件**（60 张角色卡 + 394 张轴卡 + 1 个 manifest）逐文件 SHA-256 对比：

- changed：0
- missing：0
- added：0

四条预设/参考轴 KPI 逐位不变：

| 方案 | KPI |
|---|---:|
| `plan_jin` | 1,091,341 |
| `plan_zanfei` | 2,319,469 |
| `plan_zanfei_50s_ref` | 5,495,161 |
| `plan_jin_60s_ref` | 3,761,131 |

`test-engine` 从 681 项变为 682 项，仅因新增 C686 固定断言；既有卡数仍为 `1220/1220`。

## 5. 最终验收（count-final）

完全访问档命令：

```powershell
node _scripts\verify-all.mjs --tag count-final --vs-archive _backup\wave7\post\fp-archive-wave7.json --json
```

结果：**9 项 / 9 通过 / 0 失败 / 0 跳过，退出码 0，耗时 59.6s**。

| 闸 | 结果 |
|---|---|
| fingerprint | 4229 行 / 差异 0 / exit 0 |
| vs-archive | 差异 0 / exit 0；存档 `wave7`（git `b8df23f`） |
| baseline-run | 1220/1220 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | 682 项 / exit 0 |
| schema-check | H=0 / W=73（S3 72 / S4 1）/ exit 0 |
| audit-duplicates | ⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | 真分支 0 处 / exit 0 |
| phase-fields | 踩点 0 条 / PASS / exit 0 |
| domtest | 9/9 支 / 失败 0 / exit 0 |

`test-engine@sandbox` 按脚本设计固定跳过（跳过≠通过），由独立受限令牌档补跑，见下。

原始证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\count-final\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\count-final\*.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\verify-all-console.log`

### 5.1 受限令牌档串行复跑

- 子会话：`eaaef986b65b6a54f3`
- 权限档：`workspace-write`（真正受限令牌）
- 执行方式：四条命令严格串行；跑前/跑后各核一次受测输入哈希

| 命令 | 退出码 | 原始结果 |
|---|---:|---|
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (682 项)` |
| `node _scripts\baseline-run.mjs` | 0 | `1220/1220`；漂移 0/0；exempt 1；闸0 ✓；汇总计数断言 ✓ |
| `node _scripts\schema-check.mjs` | 0 | `结论：结构契约通过`；H=0 / W=73 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\wave7\post\fp-archive-wave7.json` | 0 | 60 角色 / 236 段 / 4229 行；差异行 0 / 硬失败 0 |

受限档 `test-engine` 有 **3 条环境性子判据跳过**（均明确打印 `EPERM spawnSync`，跳过≠通过）：

- C454：CLI 退出码层；
- C672④：旧轴指纹子进程层；
- C678④：指纹子进程层。

完全访问档同轮 `test-engine.log` 对 `EPERM / 子判据=跳过` 的命中数为 **0**，上述三层已在完全访问档真跑。两档顶层结果均为 **682 项通过**。

哈希核对：以主会话跑前清单为基准，对 **612 个受测输入文件**（引擎、`data/*.js`、相关 `_scripts`、全部基准卡与 manifest、指纹 fixture）做三方比较：

- 主会话 pre vs 受限档 pre：changed 0 / missing 0 / added 0；
- 受限档 pre vs post：changed 0 / missing 0 / added 0；
- 主会话 pre vs 受限档 post：changed 0 / missing 0 / added 0。

受限档跑前/跑后 HEAD 均为 `6043d6ba5b3284052f3b1775e7b866990a2383de`；`git status` 仅本报告修改与既有未跟踪 `_export/`、`ui-v2.zip`，无生产逻辑改动。

原始证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\test-engine.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\baseline-run.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\schema-check.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\migrate-fingerprint.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\hash-compare.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\git-before.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\count-final\sandbox\git-after.log`

## 6. 提交范围

仅提交以下显式路径：

- `C:\002START\鸣潮伤害模拟器2\_scripts\baseline-run.mjs`
- `C:\002START\鸣潮伤害模拟器2\_scripts\baseline\integrity.mjs`
- `C:\002START\鸣潮伤害模拟器2\_scripts\test-engine.mjs`
- `C:\002START\鸣潮伤害模拟器2\_work\baseline-count-audit.md`
- `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
- `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md`

不构建 `ui-v2/dist`，不提交 `_export/` 与 `ui-v2.zip`，不推送远程。
