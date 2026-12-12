# fix-t3-t4-followup · 单表保存事务 / 坏存档诊断 / 旧 switchPolicy 残留提示

> 日期：2026-12-12（数字助理）
>
> 独立克隆：`C:\002START\ww-parallel\lane-fix-t3-t4-followup`
>
> 分支：`parallel/fix-t3-t4-followup`
>
> 起点：`2a7f2421517c6b1559ec494f0fa25d55735f6fb5`
>
> 依据：`_work/fix-t3-t4-integration.md`、`ui-v2/src/rotation/skillSegmentOverrides.js`、`useSkillSegmentOverrides.js`、`SkillSegmentFrameEditor.vue`

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 独立克隆 | `git clone --no-hardlinks`；分支 `parallel/fix-t3-t4-followup`；起点 `2a7f2421` |
| `.git` 独立性 | `.git/objects/info/alternates` **不存在**；`count-objects -v` 显示本地对象与 pack 均存在 |
| 单表保存 | 改为「只读候选 → 引擎先验 → localStorage 后写 → 写失败回滚引擎」；引擎拒绝不写盘 |
| 坏存档诊断 | 启动逐键列出 `ww-skill-segment-overrides/1` 内的具体坏键，保留合法子表与原文；提供显式「修复（移除坏键）」/「清空全部」 |
| 旧 `switchPolicy` | 只有 `switchPolicy`、没有 `segPlan` 时显示残留提示；字段原样保留，不自动删除 |
| UI 全量 | **478/478**（上一批 469，**+9**） |
| 引擎 / 基线 | **783** 项通过；baseline **1255/1255**，权威漂移 0 / 未核漂移 0 / exempt 1 |
| 资源模型 | **426 轴 0 差异 / 327 准入**；admission **327/327/0** |
| 结构 / 文本 | schema **H=0/W=72**；lint **0/0/29**；文档 **11/0**；路径 **352/0** |
| 明确未跑 | 九闸、build、8787（按派单要求） |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | 上一批 | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| ui-v2 测试 | 469 | **478** | **+9** | 单表保存事务 2、坏存档诊断/修复 3、诊断 UI 3、孤立策略提示 1（另更新接线断言） |
| test-engine | 783 | **783** | 0 | 未改引擎/数据/断言 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 无卡重锁、无数字漂移 |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源模型未改 |
| check-paths | 351 | **352** | **+1** | 新增纯编解码模块 `skillSegmentOverrideCodec.js` |

---

## 2. 入口、输入与输出

### 2.1 单表保存事务

- **入口**：输出轴 → 行检查器 →「编辑技能帧表」→「保存并重算」。
- **输入**：当前技能 `chr`、`skill.id`、编辑器草稿 `segments`。
- **输出**：
  - 成功：`已保存本地帧表并重算`；未校准则追加「帧表未校准，不会参与计算」。
  - 结构非法：编辑器实时错误并禁用保存。
  - 引擎拒绝：显示引擎错误；`localStorage`、UI 覆盖与计算态均保持保存前。
  - 存储写失败：显示 `本地技能帧表写入失败…`；存储保持原样，引擎回滚到保存前。

### 2.2 损坏本机存档诊断

- **入口**：应用启动后，页面顶部「技能帧表本机存档异常」面板。
- **输入**：localStorage 键 `ww-skill-segment-overrides/1` 的原始文本。
- **输出**：
  - 点名存储键与全部具体坏键（例如 `bad-key`、`fei|e11`）。
  - 合法坏键旁的覆盖继续可用；损坏原文在点击修复/清空前**逐字节保留**。
  - 「查看损坏原文」展示前 4000 字预览，原文仍留在 localStorage。
  - 「修复（移除坏键）」：显式移除全部可修复坏键，保留合法子表，并经同一引擎先验/存储提交事务。
  - 「清空全部」：显式清空覆盖并重算。
  - JSON 无法解析或 schema 不支持时，修复按钮禁用，只允许清空后重新导入。

### 2.3 旧行孤立 `switchPolicy`

- **入口**：输出轴 → 行检查器 →「段计划与切人滞留」。
- **输入**：旧轴行存在 `switchPolicy`，但 `segPlan == null`。
- **输出**：显示「检测到旧轴行残留的 switchPolicy…字段会原样保留、当前不参与结算；启用段计划后才会生效」。
- **边界**：提示本身不调用 `apply`，不删除字段；用户启用 `segPlan` 时也只提交 `segPlan`，旧策略继续保留。

---

## 3. 实现与事务/诊断明细

### 3.1 统一事务

`useSkillSegmentOverrides.js` 新增内部 `transact(prepare, validate)`，单表保存、全量导入、修复与清空共用：

1. `prepare*` 只生成候选，不写存储。
2. `validate(candidate.overrides)` 先交给 `teamStore.applySkillSegmentOverrides()`。
3. 引擎返回拒绝文案：立即失败，不写 localStorage。
4. 引擎接受：`store.commit(candidate.overrides)` 才写盘。
5. 写盘失败：重新 `validate(previous)` 把引擎回滚到事务前，再抛出存储错误。

`App.vue` 的单表保存不再走「先写后同步、失败 remove」，而是直接注入 `validateSegmentOverrides`。

### 3.2 坏键诊断

新增纯编解码模块 `ui-v2/src/rotation/skillSegmentOverrideCodec.js`：

- `inspectOverrideMap()` 逐键校验并收集全部问题，不再遇到第一个坏键就停止。
- `diagnoseOverrideArchive()` 返回 `{ overrides, issues, raw, diagnostic }`；不写盘、不删字段。
- `skillSegmentOverrides.js` 的 `inspect()` 把合法子表与诊断交给 Vue 胶水层；旧 `load()` 契约仍对损坏存档抛错。
- `prepareRepair()` 只生成合法子表候选；只有用户点击修复且引擎接受后才提交。
- 无法解析的 JSON / 不支持 schema 标记为 `repairable:false`，胶水层与 UI 都不允许假修复。

### 3.3 旧策略提示

`SkillSegmentPlanEditor.vue` 新增 `hasOrphanSwitchPolicy` 只读判定与提示块。未接入任何迁移删除逻辑，方案 JSON 中的原字段保持不变。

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
| 7 | `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | ok=true / errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 8 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 9 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |

日志目录：`C:\002START\ww-parallel\lane-fix-t3-t4-followup\.jxai\tmp\fix-t3-t4-followup\`。

环境说明：克隆 initially 无 `node_modules`，按 `ui-v2/package-lock.json` 执行 `npm ci` 后测试正常；`npm ci` 报告 0 vulnerabilities，并提示 esbuild postinstall 脚本未纳入 allowScripts，但实际 Vite/Vue 测试与全量 UI 测试均运行成功。全量 UI 仍有既有 Vite HMR `Port 24678 is already in use` 与 Vue lifecycle warning，但 478/478 通过、fail 0。

---

## 5. 文件清单

| 文件 | 作用 |
|---|---|
| `ui-v2/src/rotation/skillSegmentOverrideCodec.js` | 新增：纯编解码、逐键诊断、原文保留 |
| `ui-v2/src/rotation/skillSegmentOverrides.js` | 存储仓库接入 inspect/prepare/commit/repair |
| `ui-v2/src/rotation/useSkillSegmentOverrides.js` | 统一事务、诊断 ref、修复入口 |
| `ui-v2/src/rotation/SkillSegmentOverrideDiagnostics.vue` | 新增：启动坏存档诊断与修复/清空 UI |
| `ui-v2/src/App.vue` | 单表保存注入引擎先验；顶部诊断面板接线 |
| `ui-v2/src/rotation/SkillSegmentPlanEditor.vue` | 孤立 `switchPolicy` 残留提示 |
| `ui-v2/tests/skillSegmentOverrides.test.js` | 事务与诊断逻辑测试 |
| `ui-v2/tests/skillSegmentOverrideDiagnostics.test.js` | 新增：诊断 UI SSR/客户端测试 |
| `ui-v2/tests/skillSegPlan.test.js` | 孤立策略提示与字段保留测试 |
| `ui-v2/tests/skillSegmentFrameEditor.test.js` | App 事务/诊断接线断言 |
| `_memory/WORKLOG.md` | lane 认领与完成读数 |
| `_work/fix-t3-t4-followup.md` | 本报告 |

---

## 6. 剩余边界

1. **修复粒度**：当前「修复」一次移除全部可诊断坏键；尚未提供逐键选择性修复。无法解析 JSON / schema 不支持只能清空。
2. **原文预览**：UI 只展示前 4000 字，完整原文继续保留在 localStorage，直至用户显式修复或清空。
3. **恢复默认路径**：本批只把「单表保存」纳入统一事务；`resetSegmentOverride` 的 remove→sync 路径未改，留在后续小批。
4. **残留提示范围**：只在打开行检查器的「段计划与切人滞留」时显示；不做自动迁移、不删字段。
5. **未做视觉/发布验收**：按派单未跑九闸、build、8787，也未做真浏览器视觉对拍。
6. **未推送**：本 lane 只完成独立克隆内提交，等待唯一集成会话串行合入。
