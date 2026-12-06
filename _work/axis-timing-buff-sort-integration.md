# 下拉拼音排序 ＋ 时间轴三窗口 ＋ Buff 全程观测与纵向泳道 · 合入主库与最终离线 HTML

> 派单：数字助理 2026-12-06 22:07（本会话为 **axis-timing-buff-sort 唯一集成会话**）
> 主库：`C:\002START\鸣潮伤害模拟器2`，起点 HEAD **`5221e89d`**
> 来源克隆与 merge-base（逐个 `git merge-base` 实测，四者都等于主库起点）：

| 来源 | 分支 | 提交 | merge-base |
|---|---|---|---|
| `C:\002START\ww-parallel\lane-dropdown-sort` | `parallel/dropdown-sort` | `dceb1299` | `5221e89d` |
| `C:\002START\ww-parallel\lane-axis-timing-ui` | `parallel/axis-timing-ui` | `ed28ce54` | `5221e89d` |
| `C:\002START\ww-parallel\lane-buff-core` | `parallel/buff-core` | `82934314` | `5221e89d` |
| `C:\002START\ww-parallel\lane-buff-ui` | `parallel/buff-ui` | `ce7404dd`→`d16a50cb`→`32bea925`→`c5ab39f3` | `5221e89d` |

## 0. 一句话结论

四组功能全部合入，**原版引擎、`data/`、`_scripts/`、基准卡零改动**；`ui-v2` 全量 **206/206**（含 **420 张轴卡 / 3,793 条命中**对拍）、`baseline-run` **1246/1246 · 漂移 0 · exempt 1**；`npm run build` **未设 `WEAPON_WIKI_JSON`**，成品单文件 **2,801,077 B**／SHA-256 **`575e80f9705b3ff81edca972e727ae0e78d8cc2068423b0782445d5e5849bc07`**、外链 JS/CSS **0/0**；Edge 桌面 1280×900 与 390×844 共 **35 项**功能检查全过（控制台异常 **0**、横向溢出 **0**），112 步长轴向上慢滑桌面 **1537 帧**／手机 **3013 帧**跳变 **0**。

## 1. 提交序列与冲突

| # | 提交 | 内容 | 冲突 |
|---|---|---|---|
| 0 | `b0da71f7` | 认领（WORKLOG 加一行） | — |
| 1 | `b4b41054` | dropdown-sort（9 文件 +830 −8） | 仅 `_memory/WORKLOG.md`（双方记录都留） |
| 2 | `edcccc8c` | axis-timing-ui（24 文件 +1090 −42；已含 `axisTiming.js`／`damageWindow.js`／`rotationSegments.js`／`axisTiming.test.js`） | 仅 `WORKLOG` |
| 3 | `53a8125d` | buff-core（5 文件 +610 −2：`buffWindowTraceSource.js`／`buffLaneModel.js`／`buffWindowTrace.test.js`／`factorySource` 接线） | 仅 `WORKLOG` |
| 4 | `cde71a3` | buff-ui ① 桌面泳道组件（9 文件 +589） | 仅 `WORKLOG` |
| 5 | `0e5452d` | buff-ui ② 竖线化 ＋ `useRotationWindow` 的 `totalHeight/offsetAtTime`（9 文件 +176 −83） | 仅 `WORKLOG` |
| 6 | `dc423f4d` | buff-ui ③ 适配器导出名（2 文件 +5 −5） | 无 |
| 7 | `1bcf7ed7` | buff-ui ④ null 来源保持 null（3 文件 +68 −16） | 无 |

- **为什么多合了 `ce7404dd`**：派单写「依次 d16a50cb、32bea925、c5ab39f3」，但 `d16a50cb` 是**改造** `ce7404dd` 新建的 `BuffLaneOverlay.vue`／`buffLaneOverlay.css`；跳过它这两个文件不存在，cherry-pick 直接报错。因此按祖先链补齐这一笔（它也是"Buff 竖向泳道"的第一笔实现）。
- **未重复合入 core lane**：`axis-timing-ui` 已把 `axisTiming.js`／`damageWindow.js`／`rotationSegments.js`／`axisTiming.test.js` 收进来（对核心 lane 逐字节相同），本批不再单独合入 `lane-axis-timing-core`。
- **没有整文件覆盖**：七笔 cherry-pick 的代码面全部自动合并成功；`_memory/WORKLOG.md` 每笔都冲突，按「双方记录全文保留」解（冲突标记逐条清掉，见 `git log --stat`）。

## 2. 四组功能的「界面入口 → 输入 → 输出」

### 2.1 下拉拼音／属性／Cost 分组排序

| | 内容 |
|---|---|
| **界面入口** | 桌面左栏「队伍配置」三张角色卡（角色下拉、武器下拉）；手机点队员头像后的抽屉（同一组原生 `select`）；「目标设置」里的怪物下拉（单目标与多怪队列共用） |
| **输入** | 三个下拉本身：角色按属性分组、武器按拼音首字母分组、怪物按 Cost 分组；当前选中值不变（已选武器即使不在候选列表也保留一条） |
| **输出** | 角色 `optgroup` = 衍射／气动／导电／热熔／冷凝／湮灭（未知垫底），组内拼音 A-Z；武器 `optgroup` = A-Z 首字母（未知归 `#`），选项前缀 `Q · 千古洑流`；怪物 `optgroup` = 1C／3C／4C／Cost 未知，组内拼音 A-Z。提交值仍是原始名称（前缀只用于展示） |
| **数据来源** | 角色属性 = `catalog.characters[].element`，本批在 `build/factorySource.js` 的 `catalog.characters` 增 `element`：优先引擎 `CHARS[key].elem`，**未注册的角色回落到同一份 `DATA_CHAR_DB[].elem`**（`ensureChar` 建角色时读的也是它）——不回退就只有预置 10 人有属性，其余 50 人全落「未知」 |

### 2.2 时间轴三窗口

| | 内容 |
|---|---|
| **界面入口** | 输出轴工具栏「段落复制」区内的「时间轴三窗口设置」（桌面与手机同一组件） |
| **输入** | 启动段起点／终点、循环段起点／终点、计时方式（倒计时／正计时）、实战窗口（默认 120 秒）、复制份数、循环间隔，共 8 项；改动即提交 `input.axisTiming` 并重算（其他输入原样保留）。另一入口是「复制循环段到末尾」按钮 |
| **输出** | ① 面板双时间带（实战／超时 ＋ 循环／理想轴）与刻度；② 轴行「剩余时间」——**过了实战窗口继续变负**（超时区不夹取），改回显示值按 `实战窗口 − 显示值 + 启动段起点` 换回实际时间；③ 顶部伤害总览新增实战窗口伤害／超时伤害／启动段伤害／单轮循环伤害 ＋ 实战／循环／理想三 DPS；④「轴看板 → 总览」同样显示；⑤「DPS 排行」多出三 DPS 列，排序菜单可按实战／循环／理想 DPS 排序（缺字段的候选回落旧 DPS）；⑥「复制循环段到末尾」把技能／事件／标记按循环区间复制到轴末 |

### 2.3 Buff 全程观测（观测层，无独立界面）

| | 内容 |
|---|---|
| **界面入口** | 不直接可见；它的产物同时喂给 2.4 的泳道与既有「行检查器／看板 Buff 页」 |
| **输入** | 每场模拟的 `buffMap` 的每次 `set`／`delete`、静态条目的窗内续窗与过期重开、场地门的窗口改写；上下文（角色·技能·事件·轴行号）取自**真正在派发的那个事件** |
| **输出** | `result.buffWindowHistory[]`：每条窗口带 `id/name/start/end/closedAt/closeReason/closeKnown/origin/sourceKind/sourceRowIdx/rowHits/sequence`；刷新闭合旧窗、`delete` 按当前事件时刻闭合并标 `closeKnown`、取不到时刻保留声明 end（不猜）。**只读旁路，不改任何数字** |

### 2.4 Buff 纵向泳道

| | 内容 |
|---|---|
| **界面入口** | 桌面输出轴表格右侧（`<1024px` 不渲染，CSS 另加 `display:none` 兜底，手机继续用行内 Buff 列表） |
| **输入** | `result.buffWindowHistory`（2.3）＋ 轴行与展示列表；`sourceRowIdx → 来源技能名` 取自行技能；列头按钮切换紧凑/展开 |
| **输出** | 一列 = 一个来源技能、一条竖线 = 一次 Buff 窗口：线从**来源行**起、到结束秒数止（超末行钳到轴末），带起点圆点与结束端线、按来源取色；同列时间重叠时列内左右错开子轨，异技能向右排；列宽 144↔240、竖线 8↔14。点竖线：**技能行 → 该行检查器**、**事件行 → 事件编辑器**、**`sourceRowIdx = null`（来源不明，如常驻预加载）→ 不跳转** |

## 3. 集成期发现并修掉的 6 处缺陷（都已补测试）

lane 侧交付时 `RotationView.vue` 只有补丁文件、从未真正接过，本次合入时逐处验证并修：

| # | 缺陷 | 现象 | 修法 | 守它的测试 |
|---|---|---|---|---|
| 1 | `buildBuffLanesFromRows(...)` 返回 `{ lanes, windows, … }`，补丁当数组用（`buffLanes.length`、`:lanes="buffLanes"`） | 泳道**永远不渲染** | 取 `.lanes` | `buffLaneOverlay.test.js` 的 RotationView 用例 |
| 2 | 补丁里 `{ duration: result.duration }` 写在 `<script setup>` 内 | `result` 在脚本作用域未定义 ⇒ 一旦有窗口历史就 `ReferenceError` | `props.result.duration` | 同上 |
| 3 | `offsetOf(sourceRowIdx)` 把**轴行下标**当**展示列表下标** | 有派生小行的轴，竖线起点画到相邻行（实测偏 114px） | `useBuffLanes` 里先换 `displayIndexOfRow` 再取偏移 | `RotationView 把来源行下标换成展示下标…` |
| 4 | 泳道是表格**兄弟节点**，坐标从表格顶部（含 `<thead>`）起 | 所有竖线整体上移一个表头（实测 **36.08px**） | `useRotationWindow` 新增 `headerHeight`（实测 `thead` 高度，手机/无表头时为 0），`offsetOf/offsetAtTime/totalHeight` 三处同源地加上 | `Buff 泳道补表格表头高度…`（三条接线断言 ＋ 0/36.08 两态） |
| 5 | `App.vue` 把双参的 `timerDisplay/timerToActual` **裸传**给 RotationView，而消费方只传一个时间 | 倒计时永远按默认 120 秒算 ⇒ **用户设的实战窗口不生效、永不出现负数** | `App` 里包一层 `displayTime/actualTime`，闭包当前轴 `axisTiming` | `App 把当前轴 timing 绑进行时间显示/回填…`（含「不许再绑回裸函数」的反向断言） |
| 6 | `nameSort.js` 的 `ELEMENT_ORDER` 是「雷／火／冰／水／风」，而数据里 `elem` 是「导电／热熔／冷凝／湮灭」 | 角色下拉**只能分出「未知」** | 顺序改为数据真值：衍射·气动·导电·热熔·冷凝·湮灭（未知垫底） | `nameSort.test.js` 的合成用例 ＋ **生产 catalog 用例**（60 人分 6 组、组内 A-Z、未知 0） |

配套还新增了 `tests/buffLaneClick.test.js`：用客户端挂载真点竖线，钉住「技能行 → 行检查器／事件行 → 事件编辑器／null → 什么都不做」——本 preview 队伍没有事件触发的 Buff，浏览器里画不出 `event|` 列，所以这条语义只在组件测试里守。

## 4. 语义保全（受保护面零改动）

```
git diff --stat 5221e89d -- 鸣潮伤害模拟器.html data _scripts ui-v2/build/equipmentTextSource.js
（空）
```

- **原版引擎／`data/`／`_scripts/`／基准卡** 一个字节未动 ⇒ 排行与看板、多怪队列、同刻顺序、外观、武器 Wiki 快照与构建兜底、**C219 恢复**、**`unitBasis` 实测反解**、**多段离界轴级输入**、**J-71 四卡 `verifyNote`** 全部原样。
- `ui-v2` 侧只动：`build/factorySource.js`（+`element`）、`src/App.vue`（时间绑定）、`src/rotation/{RotationView.vue, useRotationWindow.js, useBuffLanes.js(新)}`、`src/team/nameSort.js`、测试 4 个文件 ＋ 新增 1 个。

## 5. 验收读数

| 闸 | 读数 |
|---|---|
| `npm test`（ui-v2 全量） | **206 / 206 · 0 失败 · 0 跳过**；诊断行 **`420 张轴卡，3793 条命中`**（轴卡数动态读目录，未硬编码）；`角色 60 人按属性分组：衍射 9 / 气动 11 / 导电 11 / 热熔 11 / 冷凝 9 / 湮灭 9` |
| `node _scripts\baseline-run.mjs` | **1246/1246 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ 不适用 1**（闸0：60 角色 / **420 轴卡（输出 416 ＋ 预设 4）** / 296 / 181 / 288 / exempt 1，文件面 480；闸1b 三处逐字；闸1c 144 = 人工 4 + 140） |
| `npm run build` | exit 0 · **153 modules · 1.41s**，**未设 `WEAPON_WIKI_JSON`**（项目内快照兜底） |
| dist | **2,801,077 B**／SHA-256 **`575e80f9705b3ff81edca972e727ae0e78d8cc2068423b0782445d5e5849bc07`**；单文件；外链 JS/CSS **0/0**；内联 script/style **2/1**；远程引用 0 |

### Edge 实测（本机 Edge headless ＋ CDP；内嵌面板仍是 43px 的既有异常，按前几轮口径走本机 Edge）

桌面 1280×900（23 项全过）：无横向溢出 · 三窗口面板 8 项输入 ＋ 四条时间带 · 顶部含三 DPS · 实战 23,111 / 超时 1,068,230 切分正确 · **倒计时负数 −16.2…−21.8**（标签「剩余时间」）· 排行出现实战/循环/理想 DPS 列且按实战 DPS 降序 · 循环复制 48→60 步且总伤变 · 角色六属性分组 · 武器 A-Z 分组 · 怪物 1C/3C/4C 分组 · 泳道 12 列右排 · 同技能同列（重叠必换子轨）· **竖线起点与来源行差 30px（＝列头高）** · 列宽 144↔240、竖线 8↔14 · **点竖线跳到第 13 步行检查器** · **null 来源点击不跳** · 事件行可加且泳道不乱 · 添加行/徽标说明浮窗在视口内 · 看板五页签含三窗口总览 · 同刻徽标与图例在 · 外观 8 色可保存。

390×844（12 项全过）：无横向溢出 · 不渲染像素泳道 · 三窗口两列布局且不越界 · 角色下拉仍原生 `select` 且六属性分组 · 添加行/徽标说明/行「更多」三个浮窗都在视口内 · 导入 `plan_jin_60s_ref` 得 **112 步 / 3,761,131** · **向上慢滑手机 3013 帧、桌面 1537 帧，>1px 的跳变 0 次** · 长轴无横向溢出 · 多怪队列可切换并添加目标（2 条队列项，总伤 3,761,131）。

两次浏览器会话的控制台 **error/warning 0、未捕获异常 0**。

## 6. 边界与未做项

- **`RotationView.vue` 207 行**（约定 <200）：本批把泳道桥接整块抽进 `useBuffLanes.js`（44 行）后仍多 7 行（模板多一层 `.rotation-desktop-lanes` 包装 ＋ 两行 import ＋ 一行 props 解构）。如实记，不再为凑行数压模板。
- **事件来源泳道的浏览器实证**：`plan_jin` 队伍里没有「事件触发 Buff」的机制（加了 `fieldEnter/damaged/modeSwitch/switchTarget/lockOn/revive/down` 七种事件都不开窗），所以 `event|` 列在真机上画不出来；这条语义由 `tests/buffLaneClick.test.js` 的客户端挂载守（技能行/事件行/null 三分支）。
- **泳道的 `sourceRowIdx` 只认整数轴行下标**：引擎旁路给的 `ev._rowIdx`；自动派生行（`auto/consumeTick/seqTick`）优先取 `srcSkill` 作为来源技能，事件上下文缺失时归「来源不明」列（按时间画线、点击不跳）。
- **未新建基准卡**（`_scripts/baseline` 零改动）：本批是纯展示层，不改任何数字，`baseline-run` 1246/1246 就是"没动数字"的证据。
- **未跑** `verify-all` 九闸（派单只列 ui-v2 全量 / 轴卡对拍 / baseline-run / build / Edge）；**未构建** iOS/Android 包、**未动** `_export/` 与 `ui-v2.zip`、**未推送**。

## 7. 产物

- dist：`ui-v2/dist/index.html`（单文件，**不提交**，按派单作为成品交付）。
- 记忆与文档：`_work/axis-timing-buff-sort-integration.md`（本文件）、`ui-v2/README.md`（新增「节点 G/H/I」与验收段）、`_memory/WORKLOG.md`、`_memory/MEMORY.md`。
- 浏览器验收物料：`.jxai/tmp/axisbuff/`（`accept-desktop.cjs`／`accept-mobile.cjs`／`run-*.txt`／`*.json`／截图 `d0-countdown.png`、`d1-dropdowns.png`、`d2-buff-lanes.png`、`d3-popovers.png`、`d4-regression.png`、`m1-mobile.png`、`m2-long-axis.png`、`m3-queue.png`）。