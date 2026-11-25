# 鸣潮伤害模拟器 UI v2

## Step 1

工程从原版 HTML 与 `data/` 读取计算代码和数据。Vite 在构建时提取原版代码，并由插件打包成 `dist/index.html`。桥接在每次调用时创建独立计算状态。切片以原版顶层声明为边界，原版调整计算入口或助手函数时需重跑桥接对拍。

## 开发与验收

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 执行 `npm ci`、`npm test`、`npm run build`。开发入口为 `npm run dev`。构建结果可直接用浏览器打开。

## JSON 接口

- `getPresetInput(id)` 返回 `{ version: 1, presetId, rows }`，`rows` 沿用原版 `axisState` 字段。
- `simulateAxis(input)` 接收上述对象或 JSON 文本。省略 `presetId` 时使用原版默认计算配置，可传 `team`（`main/sub1/sub2`）、`loadout`（角色键到配装覆盖项）、`target`（原版目标字段，`resist` 支持分属性覆盖，`hp: null` 表示无限生命）、`axisInputs`、`conditions`、`critMode`（`expect` / `crit`）。配置覆盖只作用于本次计算。
- 输出 `{ version, total, direct, effect, hits, effectDetails, cumulative, rows }`。伤害保留原版浮点精度。`rows` 对齐输入轴下标，附原版归属到该行的命中和直伤小计。`effectDetails` 按原版独立记账。
- `getCatalog()` 提供预设和轴输入声明。`selectPresetOptions`、`selectDamageRows` 从 JSON 快照生成 UI 读数。
