# fix-t3-t4-followup-integration · 单表保存事务 / 坏存档诊断 / 残留提示集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`2a7f2421517c6b1559ec494f0fa25d55735f6fb5`
>
> 来源克隆：`C:\002START\ww-parallel\lane-fix-t3-t4-followup`（分支 `parallel/fix-t3-t4-followup`，起点 `2a7f2421`）
>
> 来源提交：`1f48ff1477996c05eccc8f8d96d31c677cd9f335`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\fix-t3-t4-followup.md`、T3/T4 集成报告 `_work\fix-t3-t4-integration.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `2a7f2421`（主库起点）＋ `1f48ff14` = **`9bfcb2bee52e35791ffa1c90850d2c7f394f1142`** |
| 冲突 | **无 cherry-pick 内容冲突**；10 个 UI 源码/测试文件与来源提交逐字一致，未整文件覆盖 |
| 单表保存 | 改为“只读候选 → 引擎先验 → localStorage 后写 → 写失败回滚引擎”；引擎拒绝不写盘 |
| 坏存档诊断 | 启动逐键列出 `ww-skill-segment-overrides/1` 内的全部坏键；保留合法子表与损坏原文；显式修复/清空 |
| 残留提示 | 旧轴行只有 `switchPolicy`、没有 `segPlan` 时显示只读提示；字段原样保留，不自动删除 |
| 核心读数 | ui-v2 **478/478**｜test-engine **783**｜baseline **1255/1255**｜runtime **426 轴 0 差异 / 327 准入** |
| 结构/文本 | admission **327/327/0**｜schema **H=0/W=72**｜lint **0/0/29**｜文档 **11/0**｜路径 **352/0**｜`git diff --check` 无输出 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单“无需受限档”，跳过 ≠ 通过）；耗时 118.6 s |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **3,965,244 B** |
| dist SHA-256 | `b1e970876df820259db0788fe4de148e605692dfcc8bba8468eb2fe8b2ff8dea` |
| SW 版本 | `b1e970876df8`（`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` 的 `CACHE_VERSION`） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,965,244 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | T3/T4 集成后 | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| ui-v2 测试 | 469 | **478** | **+9** | 单表保存事务 2、坏存档诊断/修复 3、诊断 UI 3、孤立策略提示 1（另更新接线断言） |
| test-engine | 783 | **783** | 0 | 未改引擎/数据/断言 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 无卡重锁、无数字漂移 |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源模型未改 |
| check-paths | 351 | **352** | **+1** | 新增纯编解码模块 `skillSegmentOverrideCodec.js` |
| build modules | 226 | **229** | **+3** | 新诊断组件、纯编解码模块及接线进入 bundle |
| `dist/index.html` | 3,959,785 B | **3,965,244 B** | **+5,459 B** | 单表事务、坏键诊断与残留提示代码进入 UI bundle |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `2a7f2421` | 主库起点（T3/T4 集成报告与 WORKLOG 收尾） |
| `1f48ff14` | **`9bfcb2be`** | `fix(ui): make skill frame saves transactional and diagnose corrupt archives`；12 文件，+675/−172 |
| — | 收尾 docs 提交 | 本报告 + `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 最终登记；哈希见最终 `git log`，未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-fix-t3-t4-followup parallel/fix-t3-t4-followup`，只引入提交对象，不推不改来源分支。
- 首次 cherry-pick 在开始前被 Git 拒绝：WORKLOG 的未提交认领行会被覆盖。仅将该文件 `git stash push` 后重新 cherry-pick，成功后将认领行手工并回，再删除该临时 stash。
- 实际 cherry-pick **无内容冲突**；WORKLOG 采用“保留主库全部历史行 + 来源 lane 行 + 本次集成行”的并集，没有删除历史。
- UI 源码/测试共 10 文件，`git diff --exit-code 9bfcb2be 1f48ff14 -- <10 文件>` 退出码 0，即与来源提交逐字一致；没有使用整文件覆盖。
- WORKLOG 首次 lint 因 31,088 B 超过 30,720 B 报 `ACTIVE-SIZE` 1 错；按既有规则把 G5/G3/G6 三条旧批次长摘要压成报告/Git 指针，保留全部历史行。复跑 lint 为 0/0/29。

---

## 3. 三项行为与入口

### 3.1 单表保存事务

- **入口**：输出轴 → 行检查器 →「编辑技能帧表」→「保存并重算」。
- **输入**：当前技能 `chr`、`skill.id`、编辑器草稿 `segments`。
- **顺序**：`prepare*` 只生成候选 → `teamStore.applySkillSegmentOverrides()` 引擎先验 → `store.commit()` 写 localStorage → 写失败时用保存前覆盖重新调用 validator 回滚引擎。
- **输出**：
  - 成功：`已保存本地帧表并重算`；未校准则追加“帧表未校准，不会参与计算”。
  - 结构非法：编辑器实时列错并禁用保存。
  - 引擎拒绝：显示引擎错误；localStorage、UI 覆盖与计算态均保持保存前。
  - 存储写失败：显示 `本地技能帧表写入失败…`；存储保持原样，引擎回滚到保存前。

### 3.2 损坏本机存档诊断

- **入口**：应用启动后，页面顶部「技能帧表本机存档异常」面板。
- **输入**：localStorage 键 `ww-skill-segment-overrides/1` 的原始文本。
- **输出**：
  - 点名存储键与全部具体坏键（例如 `bad-key`、`fei|e11`）。
  - 合法坏键旁的覆盖继续可用；损坏原文在点击修复/清空前逐字节保留。
  - 「查看损坏原文」展示前 4000 字预览，完整原文仍留在 localStorage。
  - 「修复（移除坏键）」：显式移除全部可修复坏键，保留合法子表，并经同一引擎先验/存储提交事务。
  - 「清空全部」：显式清空覆盖并重算。
  - JSON 无法解析或 schema 不支持时 `repairable:false`，修复按钮禁用，只允许清空后重新导入。

### 3.3 旧行孤立 `switchPolicy`

- **入口**：输出轴 → 行检查器 →「段计划与切人滞留」。
- **条件**：旧轴行存在 `switchPolicy`，但 `segPlan == null`。
- **输出**：显示「检测到旧轴行残留的 switchPolicy…字段会原样保留、当前不参与结算；启用段计划后才会生效」。
- **边界**：提示本身不调用 `apply`、不删除字段；启用 `segPlan` 时只提交 `segPlan`，旧策略继续保留。

---

## 4. 测试与反向自证

### 4.1 新增覆盖

| 场景 | 判据 |
|---|---|
| 单表保存引擎拒绝 | 坏段数候选被引擎拒绝；storage 逐字节不变；UI 覆盖与计算态保持保存前 |
| 单表保存写失败 | 引擎先接受候选，存储抛 `QuotaExceededError`；随后引擎回滚，storage 与 UI 保持原值 |
| 启动多坏键 | 两个坏键全部点名；合法键继续可用；原文逐字节不变 |
| 显式修复 | 引擎拒绝/写失败均不落盘；成功后只保留合法键，诊断与错误清空 |
| 无法解析旧档 | 点名存储键；`repairable:false`；直接调用 repair 也被拒绝并保留原文 |
| 诊断 UI | SSR 显示坏键/存储键/修复/清空；客户端不自动调用，点击才执行 |
| 孤立 `switchPolicy` | 显示残留提示；渲染不调用 apply；启用 `segPlan` 不删除旧策略 |

### 4.2 指定检查实测

| # | 命令 | exit | 实测 |
|---:|---|---:|---|
| 1 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0** |
| 2 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (783 项)** |
| 3 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255**；权威漂移 0 / 未核漂移 0 / exempt 1；闸1b 三方逐字相等；闸2 **19/19** |
| 4 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；DATA_STATES 58 / BUFFS 525 |
| 5 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426**｜与 legacy 逐位一致 **426**｜差异 **0**｜supported **327/327** |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources **327** / supported **327** / blocked **0**；sha256 `9ae4ae3514da5dd96f6e93723f322b373a453b83c0094e7e018f1f604609332f` |
| 7 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true / errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 8 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 9 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 10 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fix-t3-t4-followup-integration\`。`npm test` 有既有 Vite HMR `Port 24678 is already in use` 与 Vue lifecycle warning，但 478/478 通过、fail 0；未影响结果。

---

## 5. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag fix-t3-t4-followup-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（显式指定当前 post-G5-readers 档） |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜783 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单“无需受限档”，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0 / W=72 / exit 0 |
| audit-duplicates | PASS｜⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 118.6 s**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\fix-t3-t4-followup-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 6. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，1.86 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,965,244 B** |
| SHA-256 | `b1e970876df820259db0788fe4de148e605692dfcc8bba8468eb2fe8b2ff8dea` |
| SW `CACHE_VERSION` | `b1e970876df8` |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,965,244 B，sha256 同 dist |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,965,244 B，sha256 同 dist |
| 逐字节核验 | `fc /b dist local`、`fc /b dist lan`、`fc /b local lan` 均 **`FC: no differences encountered` / exit 0** |
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`；服务每次请求读取 `dist/index.html`，构建后即时生效，未重启 |

`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 均未入库。

---

## 7. 工作树与提交

- 实现提交 `9bfcb2be` 已包含来源 12 文件；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\fix-t3-t4-followup-integration.md`（`_work/` 在 `.gitignore`，使用 `git add -f -- <显式路径>`）
- 既有未跟踪项保持不动：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、上述 4 项既有未跟踪；**未推送**。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`，禁止 `git add -A`。

---

## 8. 剩余边界与下一批建议

1. **逐键选择性修复**：当前“修复”一次移除全部可诊断坏键；无法解析 JSON / schema 不支持只能清空。建议下一小批补逐键选择与修复前预览。
2. **恢复默认路径未事务化**：`resetSegmentOverride` 仍走 remove→sync；本批只把“单表保存”纳入统一事务。建议将恢复默认也接入同一引擎先验/存储后写/失败回滚顺序。
3. **清空二次确认**：当前按钮直接执行，失败有回滚与明确提示；是否加确认应另行拍板，避免误清空本机覆盖。
4. **残留提示范围**：只在打开行检查器的「段计划与切人滞留」时显示；不做自动迁移、不删字段。若要迁移，需先确定旧 `switchPolicy` 的保留/转换语义。
5. **真浏览器视觉验收未做**：本批完成 build 与 8787 字节核验，但未做真浏览器/视觉对拍；如需上线视觉确认，另开小批按 113 号同状态对拍。
6. **T2/T5 后续仍有效**：T2 官方/缓存冲突诊断、生产官方面板重生成授权、T5 非伤害字段负零统一，仍按 `C:\002START\鸣潮伤害模拟器2\_work\fix-t2-t5-integration.md` 的边界另行处理。
