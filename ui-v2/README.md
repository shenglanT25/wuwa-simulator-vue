# 鸣潮伤害模拟器 UI v2

## Step 1

工程从原版 HTML 与 `data/` 读取计算代码和数据。Vite 在构建时提取原版代码，并由插件打包成 `dist/index.html`。桥接在每次调用时创建独立计算状态。切片以原版顶层声明为边界，原版调整计算入口或助手函数时需重跑桥接对拍。

## Step 2

桌面从 1024 px 起显示左侧配置栏和吸顶总览。窄屏通过队员文字头像打开半屏抽屉。角色更换时按原版逻辑载入匹配的预设轴或生成通用轴；武器、谐振、声骸套装、首位声骸和共鸣链的修改实时重算当前轴。重新选择预设会载入该预设的配装。

`getTeamView(input)` 返回队伍及其可用配装选项，`getTeamAxis(input)` 返回原版默认轴。`simulateAxis` 额外返回原版 `duration`，用于总览的平均 DPS。占比以总伤为分母，异常效应单独显示。

## Step 3

输出轴在桌面显示多列表格，在窄屏显示精简卡片。两端共用轴状态，上移或下移会交换相邻两步占用的时间槽，复制会在原步后插入同一时刻的副本。编辑后立即用原版引擎重算。轴超过 50 步时仅挂载视口附近的行，滚动可查看末步。

## Step 4

在底部选择队员后，可连续点击快捷技能。桌面端数字键 `1`–`4` 对应四个快捷按钮，表单和抽屉打开时保留原有键盘交互。其余技能可从「全部技能」选择。新动作默认排在末步后 0.5 秒，空轴从 0 秒开始。

点击桌面轴行或手机卡片可打开拆解抽屉。抽屉按原版命中归属展示直伤、乘区数值与 Buff。异常效应仍在独立账本汇总。

## Step 5

双击 `dist/index.html` 即可离线使用。点「导入轴卡」选择 `_scripts/baseline/rotations/` 中的 UTF-8 JSON（`ww-baseline/1`）。预设卡载入对应预设，角色卡载入卡内队伍、配装和动作。导入后可继续调整配置、编辑轴或查看单行拆解。读取或计算失败时保留当前轴和读数。

`npm test` 会用原版入口对拍目录中的全部轴卡。角色卡检查命中序号、时间、伤害、倍率、Buff 账本及直伤、效应和总伤，预设卡检查总伤和命中数。

## 开发与验收

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 执行 `npm ci`、`npm test`、`npm run build`。开发入口为 `npm run dev`。构建结果可直接用浏览器打开。

## JSON 接口

- `getPresetInput(id)` 返回 `{ version: 1, presetId, rows }`，`rows` 沿用原版 `axisState` 字段。
- `simulateAxis(input)` 接收上述对象或 JSON 文本。省略 `presetId` 时使用原版默认计算配置，可传 `team`（`main/sub1/sub2`）、`loadout`（角色键到配装覆盖项）、`target`（原版目标字段，`resist` 支持分属性覆盖，`hp: null` 表示无限生命）、`axisInputs`、`conditions`、`critMode`（`expect` / `crit`）。配置覆盖只作用于本次计算。
- 输出 `{ version, total, direct, effect, hits, effectDetails, cumulative, rows }`。伤害保留原版浮点精度。`rows` 对齐输入轴下标，附原版归属到该行的命中和直伤小计。`effectDetails` 按原版独立记账。
- `getCatalog()` 提供预设和轴输入声明。`selectPresetOptions`、`selectDamageRows` 从 JSON 快照生成 UI 读数。
