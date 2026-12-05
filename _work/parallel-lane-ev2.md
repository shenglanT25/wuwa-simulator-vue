# parallel/ev2 · Vue 桌面/手机轴级事件编辑器

- 工作区：`C:\002START\ww-parallel\lane-ev2`
- 分支：`parallel/ev2`
- 基线：`5d4a075`
- 完成日期：2026-12-05
- 提交路径：本报告与 `_memory/MEMORY.md`、`_memory/WORKLOG.md`、`ui-v2/` 下本轮改动一并显式提交到 `parallel/ev2`。

## 结论

按与 lane-ev1 统一契约完成 Vue 轴级事件编辑器：

```json
{ "t": 0, "chr": "今汐", "event": "fieldEnter", "mode": "可选", "target": "可选", "hpAfter": 0, "note": "可选" }
```

- `event` 仅支持 `damaged | revive | fieldEnter | modeSwitch | lockOn`。
- 事件行不含 `skill`，不产生伤害或命中；同刻保持轴序。
- 桌面表格、手机卡片、事件编辑弹窗、轴行操作、方案保存/恢复、JSON 导入导出、角色轴卡导入共用同一事件模型。
- 角色卡直接显示并保存「默认模态」；高级配装内同名字段保持同步。
- 未修改原版引擎、`data/`、`_scripts/`；未构建 `dist`；未跑共享九闸。

## 实现清单

### 1. 事件模型与桥接

- 新增 `ui-v2/src/rotation/axisEvent.js`：
  - 五类事件标签与统一校验 `normalizeEventRow`。
  - 必有 `t/chr/event`；可选 `mode/target/hpAfter/note`。
  - 拒绝负时间、非有限血量、未知事件和事件行携带 `skill`。
- `ui-v2/src/engine/bridge.js`：
  - `simulateAxis` 接受事件行。
  - 结果 `rows` 投影保留事件字段。
  - 过滤旧引擎为无技能事件行产生的 0 伤害命中，并重映射 `autoSources`，保证后续派生命中归属不漂移。
- `ui-v2/src/plans/planFile.js`：方案校验允许合法事件行。
- `ui-v2/src/rotation/importAxisCard.js`：角色轴卡可混合技能行与事件行，事件字段原样保留。

### 2. 共用编辑器与轴行 UI

- 新增 `ui-v2/src/rotation/AxisEventDialog.vue`：
  - 事件类型、角色、时间、模态、目标、受击后血量、备注。
  - 模态选项取当前角色 `echo.modes`，默认带出角色当前模态。
  - 桌面与手机共用；窄屏为单列布局。
- `ui-v2/src/rotation/RotationView.vue`：
  - 轴头部新增「添加事件」。
  - 桌面事件行显示事件名与参数摘要；手机显示「事件 · 类型」和「编辑」。
  - 事件行命中列显示 `—`，直伤列显示「不产生伤害」。
  - 事件行不进入技能行检查器/覆盖项表单。
- `ui-v2/src/rotation/AxisRowFields.vue`：事件行复用时间与角色编辑，第三列改为事件编辑入口。
- `ui-v2/src/rotation/rotation.css`：事件入口、摘要、无伤害提示与手机事件卡样式。

### 3. 写回、复制、删除与排序

- `ui-v2/src/rotation/rotationStore.js`：
  - 新增 `appendEvent`、`updateEvent`。
  - `updateRow` 支持事件行时间、角色及事件参数字段写回。
  - 事件行沿用现有复制、删除、上移/下移、按时间排序、段落复制。
  - 事件行禁止技能覆盖与行覆盖项编辑。
  - 保持既有稳定排序和同刻轴序规则。

### 4. 默认模态

- `ui-v2/src/team/CharSlotCard.vue`：有 `echo.modes` 的角色显示「默认模态」下拉，直接走现有 `loadout` 保存链。
- `ui-v2/src/team/EchoLoadoutDialog.vue`：高级配装内「共鸣模态」统一改称「默认模态」。
- `ui-v2/README.md`：补充事件行契约、入口、保存/导入导出与默认模态说明。

### 5. 基线观测锚点修复

- `ui-v2/build/autoSourceTrace.js`：
  - J-119 后召唤派生改由 `planAutoSummons` 返回，旧锚点 `srcSkill: ev.skill,` 已不存在。
  - 改为在 `expandAuto` 调用处给返回事件补 `srcRow: ev._rowIdx`，继续记录真实来源行。
  - 只改 Vue 构建期观测代码，不改原版引擎与伤害语义。

## 测试

### 新增定向测试

`ui-v2/tests/axisEvent.test.js`：5 项全部通过。

1. 事件行新增、写回、复制、删除、上下移动、时间排序；事件行零伤害/零命中，禁止覆盖项。
2. 插入事件行后过滤零伤命中，`autoSources` 重映射正确；`plan_jin` 总伤不变，21 只墨鹤仍归原 `r1`（行号顺延）。
3. 桌面表格与手机卡片均渲染「添加事件」、事件参数和「不产生伤害」。
4. 共用事件编辑器提供五类事件及全部参数字段，提交载荷与契约一致。
5. 角色轴卡导入、方案导出/恢复保留事件字段；默认模态显示、保存并回读。

### 全量测试

命令：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
```

结果：`ui-v2` 全量 **94/94 通过，0 失败，0 跳过**。

- 外部 Wiki JSON 从主仓库只读路径 `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 提供，未把缺档计为通过。
- 存量轴卡对拍：374 张轴卡、3394 条命中通过。
- 首轮全量发现的角色卡测试夹具缺 `echo` 兼容问题与旧观测锚点问题均已修复并复跑通过。

## 未执行

- 未构建 `ui-v2/dist`。
- 未运行共享九闸、两档串行回归或机制验收。
- 未修改原版 `鸣潮伤害模拟器.html`、`data/`、`_scripts/`。

## 提交

显式路径提交到 `parallel/ev2`，提交范围：

- `_memory/MEMORY.md`
- `_memory/WORKLOG.md`
- `_work/parallel-lane-ev2.md`
- `ui-v2/README.md`
- `ui-v2/build/autoSourceTrace.js`
- `ui-v2/src/engine/bridge.js`
- `ui-v2/src/plans/planFile.js`
- `ui-v2/src/rotation/AxisEventDialog.vue`
- `ui-v2/src/rotation/axisEvent.js`
- `ui-v2/src/rotation/AxisRowFields.vue`
- `ui-v2/src/rotation/RotationView.vue`
- `ui-v2/src/rotation/importAxisCard.js`
- `ui-v2/src/rotation/rotation.css`
- `ui-v2/src/rotation/rotationStore.js`
- `ui-v2/src/team/CharSlotCard.vue`
- `ui-v2/src/team/EchoLoadoutDialog.vue`
- `ui-v2/tests/axisEvent.test.js`
