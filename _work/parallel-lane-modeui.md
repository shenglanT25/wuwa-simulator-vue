# parallel/modeui · Vue 技能下拉模态筛选 + 轴行当前模态标签

- 工作区：`C:\002START\ww-parallel\lane-modeui`
- 分支：`parallel/modeui`
- 基线：`2e323095`
- 完成日期：2026-12-05
- 提交范围：本报告、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`_scripts/test-engine.mjs`、`ui-v2/` 下本轮显式路径。

## 结论

按 EV2 既有默认模态与 `modeSwitch` 事件契约完成 Vue 技能候选筛选：

- 桌面轴行技能下拉、手机技能选择器、底栏「全部技能」与快捷技能共用同一模态时间线。
- 时间线以角色 `echo.mode` 为初值，按轴内 `modeSwitch` 更新；`t <= 当前行时刻` 生效，同刻取轴序最后一条，与引擎 `modeTLInit/_modeAtX` 同口径。
- 轴行在桌面角色格、手机技能卡显示「模态 · 当前模态」标签。
- 无模态角色不过滤；旧轴已有但当前模态不在候选里的技能仍显示为保留项，不阻断历史轴。
- 写回层同步拒绝在当前模态追加/改成不可放技能；换角色与行后插入会选当前模态可用技能。
- 未修改原版引擎、`data/`、基准卡或伤害数字；未构建 `ui-v2/dist`。

## 模态判据

### 洛瑟菈：不按 `effectMode` 一刀切

`_scripts/_appfeng-cache/1109.json` 明确：

- `a11` 遗忘：霜渐为普攻伤害并附加霜渐；声骸为声骸技能伤害，**两种模态都可施放**。
- `a21` 历历在目：霜渐为普攻伤害；声骸为声骸技能伤害，**两种模态都可施放**。
- `a41` 断舍离：霜渐/声骸分别为普攻/声骸技能伤害，**两种模态都可施放**。
- `e21` 追光只是「霜渐下附加霜渐」不等于「声骸下不可施放」。

因此洛瑟菈全部技能在两种模态下都保留，C680 专门钉住 `a11/a21/a41` 不被误筛。

### 明确限定模态的技能

仅收录原文明确写「处于共鸣模态·X 时可生效/可施放」的分支：

| 角色 | 技能 | 模态 |
|---|---|---|
| 爱弥斯 | `e21` 震谐响应·星爆 | 震谐 |
| 琳奈 | `e21` 震谐响应·光谱解析 | 震谐 |
| 心 | `变1`、`变4` | 电磁 |
| 心 | `变2`、`变3`、`变5`、`变6` | 同奏 |

达妮娅没有原文明确限定模态的技能代码，保持全量；无模态角色同样保持全量。

## 实现清单

- 新增 `ui-v2/src/rotation/modeTimeline.js`
  - `modeAtTime`：默认模态 + 轴内切换时间线。
  - `nextRowTime`：与 store 追加动作一致的半秒间隔。
  - `skillsForMode/isSkillAvailable`：模态候选与写回校验。
  - `MODE_ONLY_SKILLS`：上述明确模态技能表，导出供 C680 反向自证。
- `RotationView.vue`
  - 逐行计算当前模态与候选技能。
  - 桌面传模态给 `AxisRowFields`；手机复用同一候选与模态标签。
- `AxisRowFields.vue`
  - 角色格显示当前模态标签。
  - 技能下拉使用过滤后的候选；当前旧技能不在候选时由 `AxisSkillSelect` 原有保留项兜底。
- `QuickAxisBar.vue` / `App.vue`
  - 底栏接收轴行，按追加时刻的模态过滤全部技能与快捷技能。
- `rotationStore.js`
  - 追加、换技能、换角色、行后插入均按当前模态校验或选择可用技能。
  - `replaceRows` 不做模态过滤，旧轴可原样载入。
- `rotation.css` / `ui-v2/README.md`
  - 标签样式与使用说明。

## 测试

### C680

新增 `C680`，五组全绿：

1. 时间线：默认值、切换边界、同刻轴序、角色隔离、无模态。
2. 过滤：洛瑟菈两模态全保留；心/爱弥斯/琳奈按规则过滤；达妮娅不过滤。
3. 反向：现场删 `MODE_ONLY_SKILLS.心.变1` 后，电磁专属 `变1` 漏进同奏候选；还原后重新排除。
4. 数据锚：洛瑟菈双模态与 `a11/a21/a41` 动态伤害类型原文。
5. 源码锚：组件、store、CSS 与 App 传参全部接上。

### 定向 UI

新增 `ui-v2/tests/modeSkillFilter.test.js`：**5/5 通过**。

- 默认模态/时间线/同刻/角色隔离/无模态。
- 模态专属过滤与生产规则反向。
- 桌面表格、手机卡片逐行筛选和模态标签。
- 底栏全部技能与快捷技能按追加时刻筛选。
- 写回拒绝不可放技能；旧轴原样载入；旧技能作为保留项显示。

相关回归（串行，外部 Wiki JSON = `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`）：

```text
node --test --test-concurrency=1 tests/modeSkillFilter.test.js tests/axisEvent.test.js tests/mobileSkillEdit.test.js tests/rotationRender.test.js
```

结果：**13/13 通过，0 失败，0 跳过**。

## 四闸 + phase-fields

| 闸 | 最终结果 | 日志 |
|---|---|---|
| `test-engine` | `全部通过 (675 项)`，exit 0 | `C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\test-engine-final.txt` |
| `baseline-run` | `1217/1217 通过`，权威漂移 0、未核漂移 0、exempt 1，exit 0 | `C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\baseline-run-final.txt` |
| `schema-check` | `H=0`，`W=73`（S3 72 / S4 1），exit 0 | `C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\schema-check-final.txt` |
| `migrate-fingerprint` | `4229 行`，`差异 0 行`，exit 0 | `C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\fingerprint-final.txt` |
| `phase-fields` | `447 rules`，`踩点 0`，`RESULT: PASS`，exit 0 | `C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\phase-fields-final.txt` |

UI 日志：`C:\002START\ww-parallel\lane-modeui\.jxai\tmp\lane-modeui\ui-related-final2.txt`。

## 提交

- 实现提交：`a9924a7`（`feat(ui-v2): filter skills by resonance mode`）。
- 本文与 MEMORY/WORKLOG 结案回填随最终 docs 提交入库；分支 `parallel/modeui`，未推送。

## 边界与未执行

- 未跑 `verify-all`、两档串行、`domtest`。
- 未构建 `ui-v2/dist`，未生成离线成品。
- 未修改 `鸣潮伤害模拟器.html`、`data/`、`_scripts/baseline/`，因此四条 KPI 与基准卡无数值变化。
- 未跑 `ui-v2` 全量；本轮跑新增定向与直接相关 13 项。
- 模态过滤是 UI 可放性约束，不替代引擎对资源、形态、追忆状态等施放条件的计算。
