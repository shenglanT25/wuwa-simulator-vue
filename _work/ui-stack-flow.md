# ui-stack-flow · 行检查器资源流转纳入 stack.*

> 日期：2026-12-12
> 独立克隆：`C:\002START\ww-parallel\lane-ui-stack-flow`
> 分支：`parallel/ui-stack-flow`
> 起点：`45b80eaca8681631be5183fdf3a5de7d679d0927`
> 克隆方式：`git clone --no-hardlinks`；`.git` 为独立目录，`objects/info/alternates` 不存在
> 边界：只改 UI 资源观测与行级覆盖白名单；不改伤害计算、不跑九闸 / build / 8787、不推送

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 目标 | 行检查器「资源流转」表纳入 `stack.*`，并允许保存行级覆盖 |
| 生产入口 | `ui-v2/build/resourceStateSource.js` 的 `resourceStateDecl` / `readResourceStateOverrides` |
| 展示入口 | `ui-v2/src/rotation/ResourceFlowSection.vue`；纯选择器 `ui-v2/src/rotation/resourceFlow.js` |
| 防双算 | 先收角色自己的 `res`，再补生产合并声明中的 `stack` 独有键；同键只保留一行，`res` 优先 |
| 通用套装块 | 通过生产只读口 `Mech.genDefOf` 合并，覆盖霜层等 `DATA_STATES_GENERIC` 声明 |
| 内部键 | `flag` / 时间戳 / ICD / 世代等仍按原启发式默认折叠 |
| UI 全量 | **456 / 456**（原 452 ＋ 本轮 4 条） |
| test-engine | **759 / 759** |
| baseline-run | **1251 / 1251**；权威漂移 0、未核漂移 0、闸 0 ✓、闸 2 反向自证 19/19 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| resource-model-runtime-verify | **422 轴逐位一致 / 差异 0 / 准入 291/291** |
| lint / 文档 / 路径 | lint **0/0/29**；文档 **11/0**；路径 **350/0** |
| 提交 | 显式路径提交；**未推送** |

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

## 3. stack.* 覆盖规则

1. **角色自己的 `res` 全部保留**：行为与改前一致。
2. **角色自己的 `stack.*` 补入**：`stack` 独有键按引擎口径生成资源行，初始值显示为 0。
3. **通用套装块补入**：`Mech.genDefOf(name)` 返回当前角色实际实例化的合并声明；因此凝夜白霜的 `stack.霜层` 等通用块资源可见。
4. **同键单值**：`res` 与 `stack` 同名时以 `res` 声明为准，只生成一行；`stack` 只补层数时序与读者语义，不再重复建资源。
5. **白名单共享**：`readResourceStateOverrides` 仍只读 `resourceStateDecl` 的 `byKey`；`stack.*` 进入声明表后自然进入保存白名单。
6. **上限**：数值 `max` 在保存时夹取；表达式 `max` 沿用既有 `res.max` 表达式口径，由引擎 `_set` 最终夹取。
7. **内部键折叠不变**：`_rsInternal` 仍识别 `flag`、显式 `internal:true`，以及 `At|Until|Icd|Done|Gen|Start|End|Prev|Last` 结尾的时间戳/记账键。

---

## 4. 防双算与伤害边界

| 风险 | 处置 |
|---|---|
| `res.juan` 与 `stack.juan` 各显示一行 | `byKey` 去重，先加 `res`，`stack` 同键跳过 |
| 通用块重复实现套装判定 | 不复制 `whenSet` 逻辑，直接读生产 `Mech.genDefOf` |
| UI 另建一份层数状态 | 不新建状态；覆盖仍走既有 `Mech.stateSet` / `_set` |
| 保存时重复写入 | 每个键只在声明表出现一次；`before/after` 各写一次 |
| 改 UI 影响伤害 | 未改 `data/`、引擎规则、伤害公式或运行时写口；只改声明投影、选择器与测试 |
| 旧轴被注入新字段 | 无覆盖时 `parseRowOverrides` 不写 `resourceStateOverrides`；`plan_jin` KPI 仍为 1134033 |

---

## 5. 测试补充

本轮在 `ui-v2/tests/resourceStateFlow.test.js` 新增 4 条生产件测试：

1. **stack 资源纳入流转表**：霜层 / 胶卷 / 加强音可见；胶卷验证 `res/stack` 同键只一行；时间戳与 flag 默认折叠、勾选后可见。
2. **stack 覆盖保存**：霜层 9→3、胶卷 99→10、加强音 99→50；台账记录 `manualBefore`。
3. **旧轴兼容**：`plan_jin` 总伤仍为 1134033，旧轴不注入覆盖字段。
4. **组件 SSR + 保存回调**：三类 stack 资源均渲染；加强音输入 99 后保存回调收到显式覆盖，生产保存夹到 50。

---

## 6. 指定检查实测

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0** |
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (759 项)** |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**；权威漂移 0；未核漂移 0；exempt 1；闸 0 ✓；闸 1b 三处逐字相等；闸 1c verified 144；闸 2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422｜逐位一致 422｜差异 0｜准入 supported 291/291** |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | `errors 0 / warnings 0 / passedChecks 29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| `node _scripts/check-paths.mjs --json` | 0 | `filesScanned 350 / violations 0` |
| `git diff --check` | 0 | 无输出 |

原始日志：`C:\002START\ww-parallel\lane-ui-stack-flow\.jxai\tmp\`。

> UI 全量运行中出现 Vite HMR `Port 24678 is already in use` 提示，但测试进程全部通过（456/456）；不是本轮功能失败。

---

## 7. 待裁 / 后续边界

| # | 事项 | 现状 |
|---:|---|---|
| 1 | 动态 `stack.max` 表达式的 UI 实时上限显示 | 当前沿用既有 `res.max` 表达式口径：保存不预夹，引擎最终夹取；如需在输入框旁显示实时数值上限，建议另开小批。 |
| 2 | 通用块里的 `res-only` 键 | 本轮只纳入通用块的 `stack.*`，未扩大原有 `res` 投影范围；若后续希望通用块所有 `res` 也进入资源表，再单独评审。 |
| 3 | 阻塞项 | **无**。 |

---

## 8. 变更文件与提交边界

- `ui-v2/build/resourceStateSource.js`：声明表合并 `stack.*`，保持同键 `res` 优先。
- `ui-v2/src/rotation/resourceFlow.js`：选择器透出 `fromStack`，更新来源说明。
- `ui-v2/src/rotation/ResourceFlowSection.vue`：更新界面说明，不改变交互结构。
- `ui-v2/tests/resourceStateFlow.test.js`：新增 4 条 UI / 生产件测试。
- `_memory/WORKLOG.md`：登记本 lane 认领与完成状态。
- `_work/ui-stack-flow.md`：本报告。

按派单**未运行**九闸、`build`、8787；**未推送**。提交只使用显式路径。
