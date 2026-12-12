# ui-stack-flow · 资源流转表纳入 stack 资源集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`
>
> 来源克隆：`C:\002START\ww-parallel\lane-ui-stack-flow`
>
> 边界：只合入 UI 资源观测与行级覆盖白名单；不改伤害计算；不提交 `dist/`／`_export/`／`ui-v2.zip/`／`技能草稿/`／`机制交流/117-*`；不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | 主库起点 `45b80eac`；来源 `e0f892cf` → 主库 `4d93078e`，**无冲突** |
| 目标 | 行检查器「资源流转」表纳入 `stack.*`，并允许保存行级覆盖 |
| 防双算 | 先收角色自己的 `res`，再补生产合并声明中的 `stack` 独有键；同键只保留一行，**`res` 优先** |
| 通用套装块 | 通过生产只读口 `Mech.genDefOf` 合并，覆盖霜层等 `DATA_STATES_GENERIC` 声明 |
| 内部键 | `flag`／时间戳／ICD／世代等仍按原启发式默认折叠 |
| UI 全量 | **456 / 456**（原 452 ＋ 本轮 4 条） |
| test-engine | **759 / 759** |
| baseline-run | **1251 / 1251**；权威漂移 0、未核漂移 0、闸 0 ✓、闸 2 反向自证 19/19 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| resource runtime | **422 轴逐位一致 / 差异 0 / 准入 291/291** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1` 为按派单未跑 `test-engine@sandbox` |
| build | **226 modules / exit 0**；`dist/index.html` **3,799,544 B** |
| dist SHA-256 | `535754bc144dc8c94d76286f05f7af5d5f5628bb811ce2bb5d21d395c05cfff7` |
| SW 版本 | `535754bc144d` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,799,544 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 界面入口、输入与输出

### 2.1 入口

轴编辑页 → 选中技能行 → 行检查器 → **「资源流转」** 区。

### 2.2 输入

| 输入 | 来源 | 交互 |
|---|---|---|
| 本行前值 / 本行后值 | `row.resourceStateOverrides.before/after` | 数字输入；留空 = 不覆盖 |
| 资源声明 | `rowSettings().resourceStates` | 角色自己的 `res` ＋ 生产合并后的 `stack.*` |
| 本行台账 | `result.resourceStateLedger` 按 `rowIndex` 聚合 | 只读显示前值、后值、差值 |
| 内部记账键开关 | 组件本地 `includeInternal` | 只影响展示，不写引擎 |
| 保存 / 放弃 | 「保存覆盖并重算」/「放弃改动」 | 保存经 `parseRowOverrides` 白名单校验后重算 |

### 2.3 输出

- 每个资源一行：资源名、上限、前值、后值、差值、本行前覆盖、本行后覆盖。
- `stack.*` 独有资源与原有 `res` 资源一样可显示、可编辑、可保存。
- 保存后在 `resourceStateLedger` 的 `manualBefore` / `manualAfter` 留痕；未知资源、负数、非有限值仍 fail-closed。
- 未填覆盖的旧轴不新增 `resourceStateOverrides` 字段，伤害与 Buff 账本不变。

---

## 3. stack 覆盖、res 优先与内部折叠

1. **角色自己的 `res` 全部保留**：行为与改前一致。
2. **角色自己的 `stack.*` 补入**：`stack` 独有键按引擎口径生成资源行，初始值显示为 0。
3. **通用套装块补入**：`Mech.genDefOf(name)` 返回当前角色实际实例化的合并声明；因此凝夜白霜的 `stack.霜层` 等通用块资源可见。
4. **同键单值、`res` 优先**：`res` 与 `stack` 同名时以 `res` 声明为准，只生成一行；`stack` 只补层数时序与读者语义，不再重复建资源。
5. **白名单共享**：`readResourceStateOverrides` 仍只读 `resourceStateDecl` 的 `byKey`；`stack.*` 进入声明表后自然进入保存白名单。
6. **上限**：数值 `max` 在保存时夹取；表达式 `max` 沿用既有 `res.max` 表达式口径，由引擎 `_set` 最终夹取。
7. **内部键折叠不变**：`_rsInternal` 仍识别 `flag`、显式 `internal:true`，以及 `At|Until|Icd|Done|Gen|Start|End|Prev|Last` 结尾的时间戳／记账键；勾选「显示内部记账键」后才展示。

---

## 4. 指定检查实测

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0** |
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (759 项)** |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**；权威漂移 0；未核漂移 0；exempt 1；闸 0 ✓；闸 1b 三处逐字相等；闸 1c verified 144；闸 2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422｜逐位一致 422｜差异 0｜准入 supported 291/291** |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources=291、supported=291、blocked=0；sha256=`b69de9e414138ce75a6cc29f19f7954fe02d41f6496a492b0ccbd05c03be4fe0` |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `errors 0 / warnings 0 / failedChecks 0 / passedChecks 29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| `node _scripts/check-paths.mjs --json` | 0 | `filesScanned 350 / violations 0` |
| `git diff --check` | 0 | 无输出 |

指定检查原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-stack-flow-integration\`。

---

## 5. 九闸终验

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag ui-stack-flow-integration --vs-archive _scripts/fingerprint/archive/fp-archive-mofei-layers.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4245 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 `fp-archive-mofei-layers.json` / 差异 0 / exit 0 |
| baseline-run | **PASS**；1251/1251 / 闸 0 ✓ / 闸 2 19/19 |
| test-engine | **PASS**；759 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1） |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 |
| audit-role-branches | **PASS**；真分支 0 处 |
| phase-fields | **PASS**；踩点 0 条 |
| domtest | **PASS**；9/9 支 / 失败 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；耗时 114.7s |

说明：`test-engine@sandbox` 按派单「无需受限档」未运行，`skipLedger=1`、`countsAsPass=false`；不计入九闸通过数，也不冒充受限档通过。

机器证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-stack-flow-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-stack-flow-integration\metrics.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-stack-flow-integration\*.log`

---

## 6. 构建、dist 与 8787

### 6.1 构建

`cd ui-v2 && npm run build`：exit 0，**226 modules transformed**，Vite 单文件构建完成。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,799,544 B** |
| SHA-256 | `535754bc144dc8c94d76286f05f7af5d5f5628bb811ce2bb5d21d395c05cfff7` |
| SW `CACHE_VERSION` | `535754bc144d` |
| 构建日志 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-stack-flow-integration\build.log` |

### 6.2 8787 逐字节核验

8787 既有服务持续托管 `C:\002START\鸣潮伤害模拟器2\ui-v2\dist`；构建后对两个根地址执行完整 HTTP GET，并与本地 dist 做逐字节比较。

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,799,544 | `535754bc144dc8c94d76286f05f7af5d5f5628bb811ce2bb5d21d395c05cfff7` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,799,544 | `535754bc144dc8c94d76286f05f7af5d5f5628bb811ce2bb5d21d395c05cfff7` | **是** |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-stack-flow-integration\8787-verification.json`（`crossIdentical=true`、`bothEqualToDist=true`、`ok=true`）。

---

## 7. 提交与工作树

### 7.1 提交映射

| 提交 | 说明 |
|---|---|
| `45b80eac` | 主库起点；莫特斐层数集成收尾 |
| `e0f892cf` | 来源 lane：`feat(ui): include stack resources in row flow` |
| `4d93078e` | 主库 cherry-pick 结果；无冲突；6 文件，295 insertions / 19 deletions |

`4d93078e` 文件清单：

- `_memory/WORKLOG.md`
- `_work/ui-stack-flow.md`
- `ui-v2/build/resourceStateSource.js`
- `ui-v2/src/rotation/ResourceFlowSection.vue`
- `ui-v2/src/rotation/resourceFlow.js`
- `ui-v2/tests/resourceStateFlow.test.js`

收尾提交只包含本报告与必要的 `_memory/WORKLOG.md` 集成登记；不使用 `git add -A`。

### 7.2 工作树

收尾后 tracked 工作树干净；仅保留原有未跟踪项：

- `_export/`
- `ui-v2.zip`
- `技能草稿/`
- `机制交流/117-爱弥斯机制全覆盖描述.md`

未提交 `ui-v2/dist/`；未打包 zip；未推送远程。

---

## 8. 下一批建议

1. **动态 `stack.max` 实时上限显示**：当前保存仍走既有 `res.max` 表达式口径，由引擎 `_set` 最终夹取；如需在输入框旁显示实时数值上限，建议另开小批，避免把 UI 展示逻辑复制成第二套引擎夹取规则。
2. **通用块 `res-only` 键是否纳入**：本轮只纳入通用块的 `stack.*`，未扩大原有 `res` 投影范围；若后续希望通用块所有 `res` 也进入资源表，应单独评审覆盖收益与重复声明风险。
3. **完整 D 档发布补受限档**：本批按派单未跑 `test-engine@sandbox`；若后续批次要求 D 档完整发布，再安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件哈希。
