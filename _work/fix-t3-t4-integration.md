# fix-t3-t4-integration · T3 帧表事务 / T4 段计划门控集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`62e0feb7`
>
> 来源克隆：`C:\002START\ww-parallel\lane-fix-t3-t4`（分支 `parallel/fix-t3-t4`，起点 `213a3697`）
>
> 来源提交：`d128777a24803bcdea9abf8c60150fad624cf682`
>
> 派单口径：cherry-pick、冲突停止；WORKLOG 冲突按“保留主库历史 + 来源 lane 行 + 本次集成行”的并集解决；UI 源码冲突须保留主库功能并合入 T3/T4，不得整文件覆盖；指定检查、九闸、build、8787 双地址字节核验；只提交必要 WORKLOG/报告，不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `62e0feb7`（主库起点）→ `d128777a` = **`35305202aa3601e68a6b09a0f605ffa2bf2cdb7c`** |
| 冲突 | **仅 `_memory/WORKLOG.md` 1 处内容冲突**；按授权并集解决。10 个 UI 源码/测试文件自动合入，且与来源提交逐字一致；无 UI 源码冲突、无整文件覆盖 |
| T3 | 导入全部改为“候选归一化 → 引擎先验 → 存储后写”；引擎拒绝不写 `localStorage`，存储写失败回滚引擎。新增“清空全部本机帧表覆盖”，复用同一事务顺序 |
| T4 | `switchPolicy` 整组受 `row.segPlan` 门控；未启用段计划时原生 `fieldset` 禁用全部子控件并显示提示，启用后解锁 |
| 核心读数 | ui-v2 **469/469**｜test-engine **783**｜baseline **1255/1255**｜runtime **426 轴 0 差异 / 327 准入** |
| 结构/文本 | schema **H=0/W=72**｜admission **327/327/0**｜lint **0/0/29**｜文档 **11/0**｜路径 **351/0**｜`git diff --check` 无输出 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单“无需受限档”，跳过 ≠ 通过）；耗时 117.3 s |
| 构建 | 226 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **3,959,785 B**（较 T2/T5 档 3,958,443 B，**+1,342 B**） |
| dist SHA-256 | `9281b1a5f2dddefa2c0be69821ac9efe2d4218cbc21feb51ca18b23cf790c337` |
| SW 版本 | `9281b1a5f2dd`（`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` 的 `CACHE_VERSION`，= SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,959,785 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | T2/T5 集成后 | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| ui-v2 测试 | 463 | **469** | **+6** | T3 事务/清空 3 条、T4 门控与引擎成对 2 条、编辑器清空接线 1 条 |
| test-engine | 783 | **783** | 0 | 本批不改引擎/数据/断言 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 无卡重锁、无数字漂移 |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源模型未改 |
| `dist/index.html` | 3,958,443 B | **3,959,785 B** | **+1,342 B** | T3 事务/清空与 T4 门控代码进入 UI bundle |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `62e0feb7` | 主库起点（T2/T5 集成报告与 WORKLOG 收尾） |
| `d128777a` | **`35305202`** | `fix(ui): guard segment override imports and segPlan switch policy`；11 文件，+227/−20 |
| — | 收尾 docs 提交 | 本报告 + `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 最终登记；哈希见最终 `git log`，未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-fix-t3-t4 parallel/fix-t3-t4`，只引入提交对象，不推不改来源分支。
- 冲突文件：`C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`。来源在表头插入 `fix-t3-t4` lane 行；主库自 `213a3697` 后已重排并新增 G5/G3/G6/T2/T5 等历史行。
- 处理：按派单停止后，保留主库全部历史行，加入来源 lane 行与本次集成行；`git add -- _memory/WORKLOG.md` 后 `git cherry-pick --continue`。
- 其余 10 文件：`git diff --cached d128777a -- <10 个 UI 文件>` 无输出，即与来源提交逐字一致；未使用整文件覆盖。
- WORKLOG 体积：最终登记时按既有 ACTIVE-SIZE 口径，将 G5 长摘要压成 Git/报告归档指针；主库当前认领历史全部保留，lint 复绿。

---

## 3. T3：导入全部事务与清空全部

### 3.1 入口与接线

- 导入：输出轴 → 行检查器 →「编辑技能帧表」→「导入全部本地帧表」。
- 清空：输出轴 → 行检查器 →「编辑技能帧表」→「清空全部本机帧表覆盖」。
- 接线：`C:\002START\鸣潮伤害模拟器2\ui-v2\src\App.vue` → `RotationView.vue` → `RowBreakdownDrawer.vue` → `SkillSegmentFrameEditor.vue`。

### 3.2 事务顺序

1. `prepareImport(text)` 只读候选，完成结构、危险键、非有限数与 2 MiB 上限归一化；不写存储。
2. App 注入的 validator 调用 `teamStore.applySkillSegmentOverrides(candidate)` 做当前引擎/data 可接受性验证。
3. 引擎拒绝：立即返回错误，`localStorage` 与当前计算态均保持导入前。
4. 引擎接受：`commitImport(candidate)` 才写 `localStorage`；成功后 UI 与引擎同步。
5. 存储写失败：composable 用导入前覆盖重新调用 validator，将引擎回滚到导入前；存储保持原样。
6. “清空全部”使用同一顺序：先让引擎切到空覆盖，再 `store.clear()`；写失败重新应用清空前覆盖。

### 3.3 界面输出

| 结果 | 界面输出 | 存储/计算态 |
|---|---|---|
| 导入成功 | `已导入 N 条本地帧表（覆盖同键 M 条）` | 写入合并后的完整覆盖；引擎同步 |
| 结构非法 / 引擎拒绝 | `导入全部失败：…` | 不写存储；引擎与 UI 保持导入前 |
| 导入写失败 | `导入全部失败：本地技能帧表写入失败…` | 存储保持导入前；引擎回滚 |
| 清空成功 | `已清空全部本机帧表覆盖并重算` | 存储写空覆盖；引擎切回 data 原始段表 |
| 清空写失败 | 显示存储错误 | 存储与引擎均保留清空前覆盖 |

### 3.4 新增覆盖

- 坏段数导入：引擎拒绝、`localStorage` 逐字节不变、UI/计算态保持导入前。
- 合法导入：同键替换计数正确，存储与引擎同时采纳。
- 引擎接受但存储写失败：引擎回滚，存储保持原样。
- 清空全部：存储与引擎同步清空；写失败时两侧均保留清空前状态。

---

## 4. T4：`switchPolicy` 的 `segPlan` 门控

### 4.1 入口与输入

- 入口：输出轴 → 行检查器 →「段计划与切人滞留」→「切人滞留（switchPolicy）」。
- 门控源：当前轴行 `row.segPlan` 是否存在。
- 受控输入：`mode`、`lingerFrames`、`leaveFrame`、`keepPendingSegments`。

### 4.2 行为

| 条件 | 界面 | 引擎 |
|---|---|---|
| `row.segPlan == null` | 整个 `switchPolicy` fieldset 禁用，显示「未启用段计划时，滞留/离场设置不会生效…」 | 策略不参与结算 |
| `row.segPlan != null` | fieldset 解锁，编辑继续走原 `applySegment` 通路 | 策略按原语义生效 |

引擎成对实测（坎特蕾拉 `变11`，4 段校准帧表，`segMode:1`）：

| 臂 | 总伤 | 命中数 |
|---|---:|---:|
| 无 `segPlan`、无策略 | `2962.721364235319` | 4 |
| 无 `segPlan`、`none/leaveFrame:0` | `2962.721364235319` | 4（逐位等于无策略） |
| 有 `segPlan:{at:'last'}`、`none/leaveFrame:0` | `296.27213642353195` | 2（仅动作起点与第 1 段） |

---

## 5. 指定检查（合并后最终件实跑）

| # | 命令 | exit | 实测 |
|---:|---|---:|---|
| 1 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm test` | 0 | **tests 469 / pass 469 / fail 0 / skipped 0** |
| 2 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (783 项)** |
| 3 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255**；权威漂移 0 / 未核漂移 0 / exempt 1；闸0 ✓；闸1b 三方逐字相等；闸2 **19/19** |
| 4 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1，既有警告）；DATA_STATES 58 / BUFFS 525 |
| 5 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426**｜与 legacy 逐位一致 **426**｜差异 **0**｜supported **327/327** |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources **327** / supported **327** / blocked **0**；sha256 `9ae4ae3514da5dd96f6e93723f322b373a453b83c0094e7e018f1f604609332f` |
| 7 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true / errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 8 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 9 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **351** / violations **0** |
| 10 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fix-t3-t4-integration\`。`npm test` 有既有 Vite HMR `Port 24678 is already in use` 与 Vue lifecycle warning，但 469/469 通过、fail 0；未影响结果。

---

## 6. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag fix-t3-t4-integration `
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

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 117.3 s**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\fix-t3-t4-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **226 modules / exit 0**（vite 6.4.6 + singlefile，1.83 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,959,785 B** |
| SHA-256 | `9281b1a5f2dddefa2c0be69821ac9efe2d4218cbc21feb51ca18b23cf790c337` |
| SW `CACHE_VERSION` | `9281b1a5f2dd` |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,959,785 B，sha256 同 dist |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,959,785 B，sha256 同 dist |
| 逐字节核验 | `fc /b dist 127`、`fc /b dist lan`、`fc /b 127 lan` 均 **`FC: no differences encountered` / exit 0** |
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`；服务每次请求读取 `dist/index.html`，构建后即时生效，未重启 |

`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 均未入库。

---

## 8. 工作树与提交

- 实现提交 `35305202` 已包含来源 11 文件；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\fix-t3-t4-integration.md`（`_work/` 在 `.gitignore`，使用 `git add -f -- <显式路径>`）
- 既有未跟踪项保持不动：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、上述 4 项既有未跟踪；**未推送**。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`，禁止 `git add -A`。

---

## 9. 剩余边界与下一批建议

1. **损坏旧存档启动兜底**：`teamStore` 启动时仍忽略无法应用的旧覆盖并给通用提示；本批“清空全部”是自救入口，但启动文案仍未点名具体坏键。建议下一小批补“坏键定位 + 保留原文 + 单键修复”诊断。
2. **旧行残留 `switchPolicy`**：历史方案若只有 `switchPolicy`、没有 `segPlan`，字段仍保留在 JSON；UI 禁用且引擎继续忽略。建议补只读迁移提示，不静默删字段。
3. **单表保存路径未事务化**：`saveSegmentOverride` 仍沿用原“先写后同步、失败 remove”路径；本批事务只覆盖“导入全部”和“清空全部”。建议下一批将单表保存纳入同一引擎先验/存储后写/失败回滚顺序。
4. **清空无二次确认**：当前按钮直接执行，失败有回滚与明确提示；是否加确认应另行拍板，避免误清空本机覆盖。
5. **真浏览器视觉验收未做**：本批完成 build 与 8787 字节核验，但未做真浏览器/视觉验收；如需上线视觉确认，另开小批按 113 号同状态对拍。
6. **T2/T5 后续仍有效**：T2 官方/缓存冲突诊断、生产官方面板重生成授权、T5 非伤害字段负零统一，均仍按 `C:\002START\鸣潮伤害模拟器2\_work\fix-t2-t5-integration.md` 的边界另行处理。
