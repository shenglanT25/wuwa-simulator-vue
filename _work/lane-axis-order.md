# parallel/axis-order · 同刻顺序可视化

- 工作区：`C:\002START\ww-parallel\lane-axis-order`
- 分支：`parallel/axis-order`
- 基线 HEAD：`2fc3627c8f96dfb50fb7c7b426398577c83e242e`
- 派单：数字助理 2026-12-06 18:29
- 范围：只改 `ui-v2` 展示层与必要测试；不改引擎、`data/`、`_scripts/`、基准卡、计算口径、事件结构或保存格式。

## 1. 界面入口与无输入纯展示位置

### 界面入口

输出轴头部与轴行本身：

- 同一秒出现多个技能／事件／进战标记时，桌面表格步号旁、手机卡片步号旁显示 `1/N、2/N…` 同刻序号。
- 同刻组左侧显示连接线：起段从行中向下、中段贯通、末段到行中为止，明确整组归属。
- 轴头显示常驻图例「同刻 1/3 · 按轴内顺序」；序号悬停标题说明「同一秒（X–X+1 秒）共 N 个轴行，按轴内先后顺序执行；第 K 步是同刻第 J 位」。
- 桌面点「按时间排序」后，若原始轴输入的实际位置发生变化，会显示轻提示：`已按时间排序，N 行位置变化；同一秒内仍按轴内先后顺序执行。`

### 无输入纯展示位置

本功能不新增任何用户输入，也不写入轴输入或方案存档。纯展示逻辑集中在：

- `C:\002START\ww-parallel\lane-axis-order\ui-v2\src\rotation\axisOrder.js`
  - `axisSecond()`：按秒分组。
  - `annotateAxisOrder()`：为展示列表附加同刻组、序号、连接边界和说明文本。
  - `countMovedRows()`／`sortNoticeMessage()`：排序位置变化统计与提示文案。
- `ui-v2/src/rotation/RotationView.vue`：组装展示列表、排序提示、轴向头部图例。
- `ui-v2/src/rotation/AxisRotationTable.vue`／`AxisRowCard.vue`：桌面与手机同刻徽标。
- `ui-v2/src/rotation/AxisFollowUpRow.vue`／`AxisFollowUpCard.vue`：派生小行只延伸连接线，不占用可编辑轴行序号。
- `ui-v2/src/rotation/axisRowClarity.css`：同刻徽标、连接线、提示样式；连接线使用绝对定位，不参与行高或虚拟滚动测量。
- `ui-v2/src/rotation/rotationStore.js`：`sortByTime()` 按原始输入对象顺序统计移动行数，不改变既有稳定排序口径。

## 2. 实现口径

1. 展示列表仍按时间稳定排序；同一秒内的手动轴行保持轴内先后顺序。
2. 同刻组只统计可编辑轴行（技能、事件、进战标记）。自动派生小行可以落在组内并延伸连接线，但显示 `orderPosition=0`，不冒充轴行序号。
3. 单行秒段不显示徽标或连接线，避免噪声。
4. 序号与连接线不改变行高：桌面步号列由 `3rem` 调整为 `4.5rem` 以并排容纳步号和 `1/N`，行高仍由既有内容与实测机制决定。
5. 排序提示只读取展示层统计值，不修改引擎事件排序、轴卡或保存格式。

## 3. 测试与构建读数

### ui-v2 全量

命令（`ui-v2/` 下）：

```powershell
$env:WEAPON_WIKI_JSON='C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json'
npm test
```

末行实测：

```text
tests 142
pass 142
fail 0
skipped 0
```

其中轴卡对拍诊断行：

```text
418 张轴卡，3781 条命中
```

新增定向测试 `ui-v2/tests/axisOrder.test.js` 共 5 项，覆盖：

- 同秒技能／事件／标记编号与连接边界；
- 派生小行不占序号；
- 时间排序稳定保留同刻轴序；
- 排序 store 按原始输入统计位置变化；
- 桌面／手机 SSR  markup、CSS 连接边界与提示接线。

### 正式构建

```powershell
$env:WEAPON_WIKI_JSON='C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json'
npm run build
```

实测：`133 modules transformed`，退出码 0。

成品：

- 路径：`C:\002START\ww-parallel\lane-axis-order\ui-v2\dist\index.html`
- 字节数：`2,715,573`
- SHA-256：`3944cb0b7ef3cedba7e1473f75e639321269c666b1f6236f8fd296280d9ece66`
- 外链 JS/CSS：`0/0`
- 内联脚本／样式：`2/1`

Wiki JSON 仅通过 `WEAPON_WIKI_JSON` 注入，未复制进 `data/`，未提交。

## 4. Edge 桌面与 390px 验收

验收方法：用固定尺寸 iframe 承载正式 `dist/index.html`，避免宿主右侧栏尺寸干扰；iframe 内只注入错误捕获与测试用 localStorage 夹具，不注入应用钩子。夹具为 112 步 `plan_jin_60s_ref`，前三步临时改为技能／事件／进战标记并落在 `0.1/0.2/0.3` 秒，仅用于可视化验收，不提交。

| 项目 | 桌面 1280×900 | 手机 390×844 |
|---|---:|---:|
| 同刻序号 | `1/3、2/3、3/3` 均渲染 | `1/3、2/3、3/3` 均渲染 |
| 连接边界 | `start/middle/end` 均生效 | `start/middle/end` 均生效 |
| 行高 | 48 / 48 / 58.615px（进战标记既有内容驱动高度） | 96 / 96 / 96px |
| 文档横向溢出 | 0（client=scroll=1265） | 0（client=scroll=375） |
| 轴视口横向溢出 | 0（client=scroll=919） | 0（client=scroll=329） |
| 慢滑最大漂移 | 0.333px（102 个同锚点样本） | 0px（112 个同锚点样本） |
| 最新编辑行聚焦 | 第 5 步 → 第 9 步正常跟随 | 第 5 步 → 第 9 步正常跟随 |
| 添加行浮窗 | 视口内 | 左 16／右 316／上 200.51／下 436.49，视口内 |
| 更多菜单 | 桌面行内操作，无弹窗 | 首行自动向下，左 186.17／右 336.17／上 345.10／下 432.69，视口内 |
| 控制台异常 | 0 | 0 |

桌面排序提示实测：

```text
已按时间排序，3 行位置变化；同一秒内仍按轴内先后顺序执行。
```

## 5. 保护边界

以下路径对基线 `git diff --exit-code` 均为 0：

- `鸣潮伤害模拟器.html`
- `data/`
- `_scripts/`
- `_scripts/baseline/`
- `ui-v2/src/App.vue`

未提交 `dist/`、`_export/`、`ui-v2.zip`；未推送、未合并主库。

## 6. 未完成项

无。可选的长按独立弹层未做；现有轴头常驻图例与序号悬停标题已提供同刻执行顺序说明。
