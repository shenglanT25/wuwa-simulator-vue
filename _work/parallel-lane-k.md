# J-117 坎特蕾拉分段协同 · parallel/k

## 结论

- 分支：`parallel/k`
- 基线：`eaa36b11a80c8ee06cea62851de5a1891251b02a`
- 本 J-117 已分两笔提交：
  - `fe76fa4`：蛰幻 `a23` 追加 3 次协同、手填入口、C646 初版。
  - `7765a94`：逐浪 `变11` 前 3 段标协同、复用 `coopMult`、扩展 C646 与 Vue 定向。
- `a23` 现有实现本轮不变：保留本体 `4×64.62%=258.48%`，额外追加 3 次 `a23c`；14.54% 仍明确为玩家默认／可手填，非官方值。
- `变11` 按 Wu 最终口径实现：保留 `16.9%×3 + 118.3%`，前 3 段为协同，118.3% 大段为非协同；**没有额外新增攻击**。
- `变11` 原技能代码、总倍率 `169`、数据段数 `4` 均不变；引擎账本由原来 1 条聚合命中改为 4 条分段命中，用于让协同消费方逐段识别。
- 未跑 `verify-all`、未做两档串行验收、未构建 `ui-v2/dist`。

## 手填入口位置

| 界面 | 位置 | 行为 |
|---|---|---|
| 原版 | `C:\002START\ww-parallel\lane-k\鸣潮伤害模拟器.html` 的 `axisRowHtml()`，倍率单元格内 `id="axcm_${idx}"`、`aria-label="协同单段倍率（%）"` | 写回 `axisState[idx].coopMult`；`currentAxis()` 透传；留空恢复默认，0 保留为 0 |
| Vue | `C:\002START\ww-parallel\lane-k\ui-v2\src\rotation\RowOverrideForm.vue` 的“倍率与资源”区 | `ui-v2\build\rowOverridesSource.js` 暴露 `coopFollowUpCount/coopDefaultMult` 并解析 `coopMult`；非协同行拒绝该字段 |
| 引擎 | `鸣潮伤害模拟器.html` 的 `expandAuto()` 与主结算循环 | `a23` 走 `followUp` 派生；`变11` 走 `coopSegments` 分段结算；两者均只覆盖协同段 |

说明：Vue 字段名 `coopFollowUpCount` 为兼容既有接口保留，现在同时表示“协同追加次数”或“协同段数”。`a23` 默认值来自 `a23c.mult=14.54`；`变11` 默认值来自 `hitMults[0]=16.9`。

## 数据与引擎改动

### `a23`（本轮未改）

- `data\角色-技能.js`
  - `a23` 的 3 条 `followUp` 仍在 `+0.01s / +0.02s / +0.03s` 派发 `a23c`。
  - `a23c` 仍为 `type:"普攻"`、`elem:"湮灭"`、`mult:14.54`、`coop:true`。
  - 本体 `hits:[64.62,64.62,64.62,64.62]` 与 `mult:258.48` 未改。

### `变11`（本轮新增）

- `data\角色-技能.js`
  - 保留 `mult:169`、`hits:[16.9,16.9,16.9,118.3]`。
  - 新增 `coopSegments:[0,1,2]`，只标记前 3 段为协同。
  - 不新增技能条目，技能总数仍为 1350。
- `鸣潮伤害模拟器.html`
  - 运行时技能白名单新增 `hitMults` 与 `coopSegments` 拷贝。
  - `Engine.Damage.hit` 支持 `coopOverride` 与 `segmentBase`：分段仍吃 `multBoost`，加性 `multAdd` 只在末段加一次。
  - 主结算循环对混合协同技能逐段调用伤害与记账，并写入 `hits[].coop`、`hits[].segmentIndex`。
  - `TL.triggerBuffs` 支持只补触发 `onCoopHit`，避免把非协同施放 buff 重复开窗或延长。
- 无额外伤害证明（干净探针，`set:none, chain:0, CRIT_MODE=expect`）：
  - 关闭分段声明：1 条聚合命中，总伤 `940.7213370946538`。
  - 开启分段声明：4 条分段命中，总伤 `940.7213370946537`。
  - 差值 `-1.1368683772161603e-13`，仅浮点误差。

## 协同消费链

- `gtgzzq_p5a`（协同伤害 +80%）只认 `coop`：
  - `a23c` 3 发全部吃到。
  - `变11` 前 3 段全部吃到，118.3% 大段不吃。
- `gtgzzq_p5b`（协同暴击后队伍攻击 +20%）：
  - `a23c`：`p5b=[false,true,true]`。
  - `变11` 前 3 段：`p5b=[false,true,true]`。
  - 118.3% 大段仍为非协同，但因为它排在前 3 段之后，会吃到前两段协同开出的队伍攻击窗；这是 `p5b` 本身“队伍攻击”受益面，不是把大段误标成协同。大段 `coop=false` 且 `p5a=false`。

## C646 与逐击证据

C646 已覆盖：

- `a23`：3 次协同、默认 14.54、手填 20、手填 0、本体不误标、高天共奏消费。
- `变11`：默认 `16.9×3 + 118.3`、手填 20、手填 0、大段非协同、高天共奏消费。
- 原版轴行入口与 `currentAxis()` 透传。

### `a23` 干净探针

| 轴行 | 本体 `a23` | 协同第 1 发 | 协同第 2 发 | 协同第 3 发 |
|---|---:|---:|---:|---:|
| 默认 | 258.48% / 2014.323738 | 14.54% / 113.309607 | 14.54% / 113.309607 | 14.54% / 113.309607 |
| 手填 20 | 258.48% / 2014.323738 | 20% / 155.859156 | 20% / 155.859156 | 20% / 155.859156 |
| 手填 0 | 258.48% / 2014.323738 | 0% / 0 | 0% / 0 | 0% / 0 |

### `变11` 干净探针

| 轴行 | 协同段 0 | 协同段 1 | 协同段 2 | 本体段 3 |
|---|---:|---:|---:|---:|
| 默认 | 16.9% / 94.072134 / coop=true | 16.9% / 94.072134 / coop=true | 16.9% / 94.072134 / coop=true | 118.3% / 658.504936 / coop=false |
| 手填 20 | 20% / 111.327969 / coop=true | 20% / 111.327969 / coop=true | 20% / 111.327969 / coop=true | 118.3% / 658.504936 / coop=false |
| 手填 0 | 0% / 0 / coop=true | 0% / 0 / coop=true | 0% / 0 / coop=true | 118.3% / 658.504936 / coop=false |

高天共奏臂：

- `变11` 前 3 段：`p5a=[true,true,true]`，`p5b=[false,true,true]`。
- `变11` 大段：`coop=false`，`p5a=false`，`p5b=true`（吃前两段协同开出的队伍攻击窗）。

反向自证：临时把 `变11.coopSegments` 改为 `[]`，`test-engine` 如预期只红 C646；恢复 `[0,1,2]` 后最终全量 **639/639 通过**。

## Vue 定向测试

命令：

```text
node --test --test-isolation=none ui-v2\tests\rowOverrides.test.js
```

结果：**6/6 通过**。

- 既有 4 项普通轴行／资源／动态 buff／条件覆盖测试通过。
- J-117 `a23` 用例通过：默认 `14.54/14.54/14.54`，手填 20 与 0 只影响协同，本体伤害不变。
- J-117 `变11` 用例通过：
  - 默认协同 `16.9/16.9/16.9`，大段 `118.3`、`coop=false`。
  - 手填 20：协同 `20/20/20`，大段伤害不变。
  - 手填 0：协同 `0/0/0` 且伤害均为 0，大段伤害不变。
  - 清空：恢复 `coopMult=null` 与 16.9 默认。

## 验收结果

| 项目 | 结果 |
|---|---|
| `test-engine` | **639/639 通过**，退出码 0 |
| `baseline-run` | **1187/1187 通过**，权威/pending 漂移均 0，闸0、闸1b、闸2 全绿 |
| `schema-check` | **H=0**；W=73（S3 72、S4 1），结构契约通过 |
| `migrate-fingerprint` | 新档已写出；`--vs-archive` **4025 行 / 差异 0 / 逐位等价** |
| Vue J-117 定向 | **6/6 通过** |
| C442 / KPI | 未变；全量通过，参考轴 KPI 仍 `2291162 / 1091341` |

原始日志：

- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\test-engine-bian11-final2.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\test-engine-bian11-rev.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\baseline-run-bian11.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\schema-check-bian11.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\migrate-fingerprint-bian11.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\migrate-fingerprint-bian11-vs.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\vue-row-overrides-bian11-final.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\evidence-bian11.log`
- `C:\002START\ww-parallel\lane-k\.jxai\tmp\ff7ae7d274747ad16f\evidence-bian11-total.log`

指纹存档：

- `C:\002START\ww-parallel\lane-k\_backup\parallel-k\post\fp-archive-parallel-k-bian11.json`

## 单列：Vue 装载锚点修复

1. **已登记 J-120**：`ui-v2\build\autoSourceTrace.js` 的 `srcSkill: ev.skill,` 已由 1 处变 2 处，按授权最小改为 `replaceAll(..., 2)`。
2. **历史遗留**：`ui-v2\build\buffTraceSource.js` 的 `return {...};` 锚点已适配本 lane 的 `er` 字段。
3. **本轮分段结算引入**：`blazeTraceSource.js` 与 `buffTraceSource.js` 原先钉 `const r = (_execOK && _moOK)`；本轮主结算拆出分段分支后，改为钉非分段分支的 `          r = (_execOK && _moOK)`，观测注入逻辑不变。

## 仍挂项

- `a23` 的 14.54% 仍是玩家默认值，缺公开官方单段证据。
- 上一轮 Vue 扩展抽查中的 `followUps` 陈旧基线期望与 `rotationRender` 的 `spawn EPERM` 尚未在本 lane 收口；本轮直接相关的 `rowOverrides` 已 6/6 通过。
- 未执行派单明确排除的 `verify-all`、两档串行和 `dist` 构建。
