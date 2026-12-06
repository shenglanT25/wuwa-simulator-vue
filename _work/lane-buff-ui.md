# parallel/buff-ui：桌面 Buff 像素时间泳道（纵向布局）

基线 `5221e89`，分支 `parallel/buff-ui`。本批只实现 ui-v2 展示层、测试与接入补丁；不改核心观测模型、引擎、`data/`、`_scripts/`，不构建 `dist`，不推送。

> 2026-12-06 21:57 按 Wu 原话返工：Buff 线是**从上到下延伸的竖直线**，不是横向时间条。列 = 来源技能；列内子轨 = 同来源重叠 Buff。

## 1. 界面入口 → 输入 → 输出

### 界面入口

- 桌面：应用 `_work/RotationView.buff-lane.patch` 后，Buff 时间泳道出现在输出轴表格右侧，与表格共用同一个纵向滚动视口。
- 手机：`<1024px` 时组件不渲染像素列，CSS 同时提供 `display:none` 兜底；继续使用现有 Buff 窗口列表。
- 每个来源技能一列；列头按钮切换紧凑/展开宽度。展开后显示完整来源技能名，并加粗竖线点击区域。

### 输入

`BuffLaneOverlay.vue` 的 props：

| prop | 类型 | 含义 |
|---|---|---|
| `lanes` | `Array` | core lane 生成的来源列；每列可含多个 Buff 窗口 |
| `offsetOf` | `Function` | `useRotationWindow()` 的轴行偏移读取函数，参数为 `sourceRowIdx` |
| `offsetAtTime` | `Function` | `useRotationWindow()` 的时间→像素读取函数，参数为秒 |
| `totalHeight` | `Number` | `useRotationWindow()` 返回的展示列表总高度，含手动行与派生小行 |
| `duration` | `Number` | 当前输出轴总时长，仅作为 `offsetAtTime` 缺失时的兜底 |
| `sourceNames` | `Object` / `Map` | `sourceRowIdx → 来源技能名` |
| `expanded` | `Boolean` | 紧凑/展开宽度状态，由父组件控制 |

组件接受以下 lane 形状：

```js
{
  key: 'source-row-12',
  sourceName: '来源技能名',
  sourceRowIdx: 12,
  color: 'hsl(210 68% 58%)', // 可选；缺省按来源名稳定取色
  windows: [
    { start: 3.5, end: 9.5, sourceRowIdx: 12, buffId: 'buff-id', buffName: '增益名' },
  ],
}
```

兼容别名：`rowIndex`、`from/to`、`startTime/endTime`、`id/name`。同名 `sourceName` 会合并为一列，但每个窗口保留自己的 `sourceRowIdx`，不会把同名来源误合并成同一个点击目标。`sourceRowIdx` 为 `null` 时始终保持 `null`，不使用 `laneIndex` 兜底；无来源名时显示“来源不明”。

### 输出

- **列**：同一个来源技能名固定一列；不同来源技能按输入顺序向右排；未知来源显示“来源不明”。
- **竖线起点**：优先 `offsetOf(sourceRowIdx)`；`sourceRowIdx` 为 `null` 时回退到 `offsetAtTime(start)`，不调用 `offsetOf(null)`。
- **竖线终点**：`offsetAtTime(end)`；结束时间超过最后一行时钳制到 `totalHeight`。
- **列内子轨**：同一来源技能的多个 Buff 时间重叠时，按子轨左右错开；时间不重叠复用子轨，不创建新的来源列。
- **样式**：竖线带起点圆点、结束端线和来源颜色。
- **点击**：emit `select`，载荷为（未知来源的 `sourceRowIdx` 保持 `null`，接入侧不会跳转轴行）：

```js
{
  sourceRowIdx,
  buffId,
  buffName,
  sourceName,
  start,
  end,
}
```

- **列头**：emit `toggle(nextExpanded, laneKey)`；接入补丁把它接到父级 `buffExpanded`。

## 2. `useRotationWindow.js` 改动

新增两个返回，均读取既有 `metrics`，不改滚动补偿逻辑：

```js
totalHeight: computed(() => metrics.value.total)
offsetAtTime: time => { /* 按展示列表时间插值 */ }
```

`offsetAtTime(t)` 规则：

1. `t <= 首行时间` → `0`；
2. `t >= 末行时间` → `totalHeight`；
3. 中间时间 → 在上方、下方展示节点的实测偏移间线性插值；
4. 手动行、派生小行、未知小行都参与同一套时间排序与偏移累计。

未改动以下既有逻辑：

- 行高估算与实测回填；
- `before/after` 占位；
- 可见窗口缓存；
- 滚动帧合并；
- `scrollTop` 补偿；
- 112 步长轴慢滑锚点。

## 3. `RotationView` 接入补丁

文件：`_work/RotationView.buff-lane.patch`

补丁内容：

1. 导入 `BuffLaneOverlay.vue` 与 core lane 的 `buildBuffLanesFromRows`；
2. 从 `useRotationWindow()` 读取 `totalHeight / offsetOf / offsetAtTime`；
3. 用 `rowSkill(row)?.name` 生成 `sourceRowIdx → 来源技能名`；
4. 将 `result.buffWindowHistory` 交给 `buildBuffLanesFromRows(history, rows, sourceNames, { duration })`；
5. 桌面表格外包 `.rotation-desktop-lanes`，表格右侧挂载覆盖层；
6. 点击竖线按精确 `sourceRowIdx` 打开对应轴行检查器。

本批**没有直接修改** `RotationView.vue`。已执行：

```text
git apply --check _work/RotationView.buff-lane.patch
git diff --exit-code -- ui-v2/src/rotation/RotationView.vue
```

两条均通过。core lane 的最终适配器导出为 `buffLaneModel.js` 的 `buildBuffLanesFromRows(history, rows, sourceNames, { duration })`。

## 4. 测试

定向：

```text
node --test tests/buffLaneOverlay.test.js tests/axisScrollAnchor.test.js
10/10 通过，0 失败，0 跳过
```

覆盖：

- 同名来源技能同列；
- 不同来源技能右排；
- 竖线从来源行开始，到结束时间映射像素结束；
- 结束超末行钳制到 `totalHeight`；
- 同来源重叠 Buff 只在列内左右分配子轨；
- 列头切换 144px/240px 列宽与 8px/14px 竖线点击宽度；
- 点击携带精确 `sourceRowIdx` 与 `buffId`；
- `sourceRowIdx = null` 时不调用 `offsetOf`、不生成伪行号，按 `offsetAtTime(start/end)` 画线，点击载荷仍为 `null`；
- `offsetAtTime` 负值、行间插值、派生小行时刻、超末行钳制；
- `totalHeight` 与滚动窗口共用同一 metrics；
- 112 步长轴向上慢滑最大跳变 `<0.2px`；
- 390px 不渲染像素列，CSS 移动端隐藏兜底存在。

ui-v2 全量：

```text
npm test
tests 162
pass 162
fail 0
cancelled 0
skipped 0
```

日志：`.jxai/tmp/buff-ui/full-test-null-source.log`。测试期间有 Vite HMR `24678` 端口占用提示，非失败项，退出码为 0。

## 5. 边界与未做项

- 本克隆没有 `result.buffWindowHistory` 与 `buffLaneModel.js`，因此测试全部使用 mock lanes；未创建同名生产模型文件。
- 未修改 `buffWindowTraceSource.js`、`buffLaneModel.js`、`factorySource.js`、`RotationView.vue`、`App.vue`、`axisTiming.js`、`nameSort.js`。
- 未修改核心引擎、`data/`、`_scripts/`。
- 未构建 `dist`，未碰 `_export/` 与 `ui-v2.zip`，未推送。
