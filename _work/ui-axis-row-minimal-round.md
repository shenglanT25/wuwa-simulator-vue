# 输出轴行编辑器 UI 最小轮（2026-12-06）

## 1. 结论

本轮只改 `ui-v2` 的展示与交互，不改原版引擎、`data/`、`_scripts/` 源文件、机制口径、轴卡或基准数值。五项需求全部完成；桌面与窄屏均在 Edge `file://` 正式成品上实测。四条 KPI 保持 **1,091,341 / 2,319,469 / 5,495,161 / 3,761,131**。

- 开工 HEAD：`bc192c4b701bf820577d0a2baa3a874520a253b9`
- ui-v2 全量：**109/109，0 失败，0 跳过，11.8676s**
- 轴卡对拍：**413 张 / 3,750 条命中**
- 正式构建：exit 0，**118 modules / 1.28s**
- 成品：`ui-v2/dist/index.html`，**2,656,685 B**
- SHA-256：`147c12193746cc28af0f3e33e53977681975fceac52d87ed9c16648243c479ca`
- 单文件检查：dist 仅 `index.html`；外链 JS/CSS **0/0**；内联脚本 **2**、内联样式 **1**；远程资源属性 **0**

## 2. 五项改动

### 2.1 桌面「技能／事件」类型区分

- 表头由「技能」改为「技能／事件」。
- 技能行显示轻量「技能」标签；事件行显示「事件 · 具体类型」，例如「事件 · 受击」「事件 · 切换模态」。
- 事件行继续显示「不产生伤害」，命中列继续为 `—`。
- 桌面表格抽为 `AxisRotationTable.vue`，避免继续撑大 `RotationView.vue`。

### 2.2 事件编辑器动态字段

新增 `axisEventFields.js`，按七类事件声明字段可见性：

| 事件 | 显示字段 |
|---|---|
| `damaged` 受击 | 角色、时间、目标、受击后血量、备注 |
| `revive` 恢复意识 | 角色、时间、目标、备注 |
| `fieldEnter` 登场 | 角色、时间、目标、备注 |
| `modeSwitch` 切换模态 | 角色、时间、目标模态 |
| `lockOn` 锁定目标 | 角色、时间、目标 |
| `switchTarget` 切换目标 | 角色、时间、目标（必填） |
| `down` 失去意识 | 角色、时间、目标、备注 |

隐藏字段只控制展示，不删除 draft 中既有载荷；`normalizeEventRow`、工作区保存、方案导出恢复、JSON／轴卡导入导出的既有事件数据结构均未改变。

### 2.3 手机行卡片「编辑／更多」

- 新抽 `AxisRowCard.vue`，主卡只保留主信息、秒数、命中／状态与「编辑／更多」。
- 上移、下移、复制、删除只出现在「更多」弹出菜单，没有重复直出按钮。
- 保持原紧凑行槽：实测卡片内容高 **79.5px**，行槽 **84px**。
- 更多菜单实测宽 **150px**、高 **87.58px**，四个动作齐全。

### 2.4 轻量状态徽标

新增 `axisRowBadges.js` 与 `AxisRowBadges.vue`：

- **手改**：显式倍率、协同倍率、次数、前置、满足或行内条件等。
- **资源**：资源列、消耗、焰光前后／消耗、资源覆盖或角色手填字段。
- **关Buff**：关闭本行 Buff／附加效应／辅助效果，或逐条 Buff 强制不触发。
- **派生**：本行存在已归属的自动派生伤害。
- 默认倍率／次数／资源、事件行与无特殊设置行不显示徽标。

浏览器验收中发现并修复了一个真实接线问题：`selectDamageRows` 的展示投影原先不带 `mult`、`skipBuffs` 等输入字段，导致徽标规则读不到用户设置。现由 `rotationStore` 用 `withRowBadgeFields` 保留徽标所需字段，并新增回归测试守住该投影。

### 2.5 统一「添加行」入口

- 轴头部统一为「添加行」，桌面和手机共用 `AxisAddRowMenu.vue`。
- 先选「技能」或「事件」：技能可直接选角色与技能并调用既有 `appendSkill`；事件进入既有事件编辑器。
- 底栏技能追加、快捷技能、数字键与事件编辑能力均保留。

## 3. 组件与文件

新增：

- `ui-v2/src/rotation/AxisAddRowMenu.vue`
- `ui-v2/src/rotation/AxisRotationTable.vue`
- `ui-v2/src/rotation/AxisRowCard.vue`
- `ui-v2/src/rotation/AxisRowBadges.vue`
- `ui-v2/src/rotation/axisEventFields.js`
- `ui-v2/src/rotation/axisRowBadges.js`
- `ui-v2/src/rotation/rotationSegments.js`
- `ui-v2/src/rotation/useAxisRowDisplay.js`
- `ui-v2/tests/axisRowEditorUi.test.js`

修改：

- `RotationView.vue`、`AxisEventDialog.vue`、`AxisRowFields.vue`、`rotationStore.js`、`rotation.css`
- `axisEvent.test.js`、`mobileRotation.test.js`、`rotationRender.test.js`
- `ui-v2/README.md`、`_memory/WORKLOG.md`

`RotationView.vue` 为 **198 行**，`rotationStore.js` 为 **198 行**；新增手写源文件均小于 200 行。段落复制／排序的纯逻辑移到 `rotationSegments.js`，行为与校验不变。

## 4. 测试与反向自证

### 4.1 全量与对拍

```text
npm test
tests 109
pass 109
fail 0
skipped 0
duration_ms 11867.5738
413 张轴卡，3750 条命中
```

### 4.2 定向反向自证

1. 把 `modeSwitch` 字段规则改坏为通用字段：定向测试 **失败 2 项**（字段矩阵、真实挂载切换），还原后复绿。
2. 去掉徽标的事件行过滤：定向测试 **失败 1 项**（状态徽标负向），还原后复绿。
3. 新增「展示投影保留手改／关Buff 字段」测试，直接打生产 `rotationStore`，防止本次浏览器发现的接线问题回归。

### 4.3 数值闸

```text
node _scripts/baseline-run.mjs
1239/1239 通过
权威漂移 0 条
未核漂移 0 条
不适用 1 条
结论：✓ 全绿
```

四张基准轴卡 KPI 复读：

| 轴卡 | KPI |
|---|---:|
| `plan_jin` | 1,091,341 |
| `plan_zanfei` | 2,319,469 |
| `plan_zanfei_50s_ref` | 5,495,161 |
| `plan_jin_60s_ref` | 3,761,131 |

## 5. Edge `file://` 实测

内嵌浏览器面板当时视口异常固定为 43px，改用本机 Edge 正式窗口与 DevTools 设备仿真验收，未向成品注入测试钩子。

- **桌面**：表格正常；统一「添加行」可选技能／事件；事件编辑器默认「登场」只显示角色、时间、目标、备注；切到「受击」后出现「受击后血量」。
- **事件写入**：通过统一入口新增 `damaged` 事件，轴由 67 → 68 行，事件行显示「事件 · 受击」且不产生伤害；总伤保持 2,595,498。
- **徽标**：第 3 步设置倍率 123、关闭本行 Buff 后，窄屏实际 DOM 读到 `["手改","关Buff"]`；无设置行无徽标。
- **窄屏**：DevTools 设备宽度 390；卡片行槽 84px；主卡操作区只有「编辑／更多」；`row-actions` 位于 `card-more` 外的数量为 **0**；更多菜单含 `up/down/copy/delete`。
- **保存／刷新**：事件与特殊字段保存后刷新恢复，仍为 68 步。
- **导出／导入**：实际导出 `鸣潮方案-当前方案 (1).json` **11,722 B**，文件内含 68 行、`damaged` 事件、`mult:123`、`skipBuffs:true`；通过原生文件选择器实际导入，界面恢复为「当前方案」并显示已保存，事件与特殊设置保留。

## 6. 哈希与边界

- 原版引擎 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 源文件共 **940 件**，开工前后 SHA-256 与大小 **0 差异**。
- 必跑的 `baseline-run` 会刷新 gitignore 的生成报告 `_scripts/baseline/report/latest.json` 的 `at` 时间戳；它是运行时报告，不是源文件，也未纳入提交。除此之外受保护目录无文件变化。
- 未修改 `_export/`、`ui-v2.zip`，未重生成或重锁基准卡，未推送。
- dist 按项目规则不提交，作为成品交付。

## 7. 未完成项

无。本轮没有改变计算口径、事件执行顺序、同刻相对顺序、保存格式或导入导出格式。
