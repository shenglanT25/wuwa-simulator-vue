# parallel/buff-ui：桌面 Buff 像素时间泳道

基线 `5221e89`，分支 `parallel/buff-ui`。本批只实现 ui-v2 展示层、测试与接入补丁；不改核心观测模型、引擎、`data/`、`_scripts/`，不构建 `dist`，不推送。

## 1. 界面入口 → 输入 → 输出

### 界面入口

- 桌面：应用 `_work/RotationView.buff-lane.patch` 后，Buff 时间泳道出现在输出轴表格右侧，与表格共用同一个纵向滚动视口。
- 手机：`<1024px` 时组件不渲染像素列，CSS 同时提供 `display:none` 兜底；继续使用现有 Buff 窗口列表。
- 每个来源列顶部有宽度切换按钮；紧凑态显示来源首字，展开态显示完整来源技能名。

### 输入

`BuffLaneOverlay.vue` 的 props：

| prop | 类型 | 含义 |
|---|---|---|
| `lanes` | `Array` | core lane 生成的来源列；每列可含多个 Buff 窗口 |
| `offsetOf` | `Function` | `useRotationWindow()` 的轴行偏移读取函数，参数为 `sourceRowIdx` |
| `totalHeight` | `Number` | `useRotationWindow()` 返回的展示列表总高度，含手动行与派生小行 |
| `duration` | `Number` | 当前输出轴总时长，用于把秒映射为横向像素 |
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

兼容别名：`rowIndex`、`from/to`、`startTime/endTime`、`id/name`。同名 `sourceName` 会合并为一列，但每个窗口保留自己的 `sourceRowIdx`，不会把同名来源误合并成同一个点击目标。

### 输出

- 横向：窗口起点 `start / duration × 轨道宽度`，宽度 `(end - start) / duration × 轨道宽度`，全部落为像素样式。
- 纵向：窗口顶边复用 `offsetOf(sourceRowIdx)`，扣除列头高度后与来源轴行对齐。
- 同列窗口在时间与纵向点击区域同时重叠时，按 `12px`（紧凑）或 `20px`（展开）向下错层；不重叠窗口保持原对齐位置。
- 每条窗口绘制起点圆点、结束端线和来源颜色。
- 点击窗口 emit `select`，载荷为：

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

- 点击列头 emit `toggle(nextExpanded, laneKey)`；接入补丁把它接到父级 `buffExpanded`。

## 2. `useRotationWindow.js` 改动

仅新增返回：

```js
totalHeight: computed(() => metrics.value.total)
```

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

1. 导入 `BuffLaneOverlay.vue` 与 core lane 的 `buildBuffLanes`；
2. 从 `useRotationWindow()` 读取 `totalHeight`；
3. 用 `rowSkill(row)?.name` 生成 `sourceRowIdx → 来源技能名`；
4. 将 `result.buffWindowHistory` 交给 `buildBuffLanes(history, rows, sourceNames)`；
5. 桌面表格外包 `.rotation-desktop-lanes`，表格右侧挂载覆盖层；
6. 点击 Buff 窗口按精确 `sourceRowIdx` 打开对应轴行检查器。

本批**没有直接修改** `RotationView.vue`。已执行：

```text
git apply --check ../_work/RotationView.buff-lane.patch
git diff --exit-code -- ui-v2/src/rotation/RotationView.vue
```

两条均通过。core lane 落地后需提供 `buffLaneModel.js` 的 `buildBuffLanes(history, rows, sourceNames)` 导出；若最终导出名不同，只需调整补丁中的一行 import 与调用名。

## 4. 测试

定向：

```text
node --test tests/buffLaneOverlay.test.js tests/axisScrollAnchor.test.js
8/8 通过，0 失败，0 跳过
```

覆盖：

- 同名来源技能同列；
- 不同来源右排；
- 同列重叠窗口向下错层，非重叠窗口不错位；
- 列头按钮切换 144px/240px 宽度与 8px/14px 点击高度；
- 点击携带精确 `sourceRowIdx` 与 `buffId`；
- `totalHeight` 与滚动窗口共用同一 metrics；
- 112 步长轴向上慢滑最大跳变 `<0.2px`；
- 390px 不渲染像素列，CSS 移动端隐藏兜底存在。

ui-v2 全量：

```text
npm test
tests 160
pass 160
fail 0
cancelled 0
skipped 0
```

日志：`.jxai/tmp/buff-ui/full-test-final.log`；定向日志：`.jxai/tmp/buff-ui/targeted-final.log`。测试期间有 Vite HMR `24678` 端口占用提示，非失败项，退出码为 0。

## 5. 边界与未做项

- 本克隆没有 `result.buffWindowHistory` 与 `buffLaneModel.js`，因此测试全部使用 mock lanes；未创建同名生产模型文件。
- 未修改 `buffWindowTraceSource.js`、`buffLaneModel.js`、`factorySource.js`、`RotationView.vue`、`App.vue`、`axisTiming.js`、`nameSort.js`。
- 未修改核心引擎、`data/`、`_scripts/`。
- 未构建 `dist`，未碰 `_export/` 与 `ui-v2.zip`，未推送。
