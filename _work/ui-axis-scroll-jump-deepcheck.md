# ui-v2 长轴向上慢滑跳变 · 深查与修复（第三轮）

> 起点 HEAD `e514a8a52f8874a59b81423aa7b449c6c5aacc97`。Wu 15:46 反馈：「依旧会跳变，再检查看看」＋ 15:48 追加「添加行的浮窗依旧异常，会被截断掉左边一大段」。
> 上一轮报告 `_work/ui-axis-display-defects.md` §6.2 声称「112 步慢滑 0 跳变」，本轮**不采信**，重新建了证据链；结论是那次的判据是**自证循环**、实测窗口又恰好落在没有跨界的区段，两处都没覆盖真实几何。

## 0. 结论摘要

| 项 | 结论 |
|---|---|
| 真正根因 | 虚拟列表的上下占位（`before`/`after`）只按**常量**行高累计（桌面 48／30），而桌面表格的 `<tr>` 高度是**内容驱动**的：技能列允许换行（上一轮 §1.4 的改进）＋派生小结占第二行 ⇒ 1024×800 实测 38 行是 **55.891 px**、5 行是 **48.813 px**。向上慢滑时新挂载的行按真实高度落位，而 `before` 仍按 48 记账 ⇒ 可见行整体下退 7.891 px |
| 具体帧 / 像素差 | 桌面 1024×800，`scrollTop` 6024（key `fu138` 那帧）**+7.891 px**；整轴累计 **4610.22 px / 747 帧**；1280×800 只到 0.813 量级（累计 28.23 px） |
| 手机端 | 390×852（DPR 2）与 413×923（DPR 3）实测 **0 跳变**（HEAD 与修复后都是 0）——手机卡片 `<li>` 外高是固定的 96／44，不存在内容驱动的高度。Wu 看到的跳变只可能来自桌面表格，窗口越窄越明显 |
| 修复方式 | 行高不再只靠常量：挂载后立即回填 `getBoundingClientRect().height`（按 `item.key` 缓存），同一帧把锚点行以上的高度差补进 `scrollTop`（整数像素环境把零头留到下一次）。常量退化为首次估算 |
| 添加行浮窗 | 旧规则 `inset-inline-end: 0` + 宽 300 px，390 px 下触发按钮右缘 70.4 ⇒ 浮窗左缘 **−229.6 px**（229.6 px 在视口外，技能下拉左缘 −218.8、`elementFromPoint` 打不到）。改为复用 `popoverShift` 夹位 + 下方不足向上展开，实测左缘 **16**、右缘 **316**、下拉与两个提交按钮 `onTop` 均 true |
| 回归测试 | 新增 `ui-v2/tests/axisScrollAnchor.test.js`：**HEAD 上判红**（`换行行段向上慢滑最大跳变 7.891px（scrollTop 2495）`），修复后判绿；内含反向自证（读不到几何时必须能看见 7.891 px） |

## 1. 证据链

### 1.1 复现环境与轴

- 成品 `ui-v2/dist/index.html`（`file://`，未注入任何钩子），轴卡 `_scripts/baseline/rotations/plan_jin_60s_ref.json`：112 手动行 + **41 笔派生**（全部在 t≥28 s、即第 71 行后），虚拟列表项共 **153**。
- 通道：本机 Edge（`--headless=new`）＋ CDP；`Emulation.setDeviceMetricsOverride` 设 390×852×2、413×923×3、1024×800×1、1280×800×1。
- 手机端滚动范围 `scrollHeight` 实测 **12556 = 112×96 + 41×44**，`clientHeight` 510 ⇒ 模型与 DOM 完全一致；桌面 1024 是 **6926**（常量模型 6642），差的 284 px 就是内容驱动的增量。

### 1.2 为什么上一轮「0 跳变」的结论不成立

两处独立漏洞，任一处都足以让上一轮的读数失去意义：

1. **判据自证循环**。`axisDisplayDefects.test.js` 里那条慢滑断言，期望值是 `nowFirst.kind === 'row' ? 96 : 44`——和被测的 metrics 用的是**同一对常量**。它能抓住「派生行被当成 96 记账」（上一轮修的那个 kind 判断），但**结构上不可能**发现「96/44 本身不等于真实 DOM 高度」。真实几何是外部事实（浏览器排版），必须从 DOM 读，不能用常量反推。
2. **实测区段没有跨界**。上一轮记录「112 步轴向上慢滑（每帧 4px × 400 帧，派生小行全程在窗内）」——「全程在窗内」恰恰说明**没有跨过任何派生行的边界**：`before = offsets[start]` 只由 `start` 之前的项决定，派生小行全在窗口下方时它对占位毫无影响。1280×800 下唯一的偏差也只有 0.813 px（派生小结第二行），肉眼与 4 px 步长的探针都看不见。

本轮把这两点都换掉了：探针**按 key 比对同一节点的屏幕位移**（不是按位置比），扫**整轴**、相对滚动（保留补偿），并且在 390/413/1024/1280 四档都跑。

### 1.3 逐帧读数（修复前）

`accept.mjs` 同一把探针，向上每帧 8 px，全轴：

| 视口 | 最大跳变 | 跳变帧 | 累计位移 | 命中位置 |
|---|---|---|---|---|
| 390×852（手机） | **0** | 0 | 0 | — |
| 413×923（手机，DPR 3） | **0** | 0 | 0 | — |
| **1024×800（桌面）** | **+7.891 px** | 747 | 4610.22 px | `scrollTop 6024`，key `fu138` |
| 1280×800（桌面） | +0.5 px | 70 | 28.23 px | `scrollTop 4610`，key `131` |

逐帧跟踪（1024×800，从底部向上，`trace2.mjs`）：`scrollTop 6079` 那帧上占位从 5991.453 → 5943.453（−48，按常量退），而实际进入窗口的那一行渲染成 55.891 ⇒ 被跟踪行内容偏移 `+7.891`；同一轴里 `55.391` 的行给出 `+7.391`（6128、6184 两帧）。方向恒为「可见行往下退」，与 Wu 的描述一致。

行高实测（Edge 1024×800，全表 112 行）：

| 行类型 | 真实外高 | 常量 | 差 |
|---|---|---|---|
| 技能列换行的行（38 行） | **55.891 / 55.391** | 48 | **+7.891 / +7.391** |
| 带派生小结的行（5 行） | **48.813** | 48 | +0.813 |
| 普通行（69 行） | 48 | 48 | 0 |
| 派生小行（41 项） | 30 | 30 | 0 |
| 表格 `thead` | 36.078（不参与内容高度） | — | — |
| 手机 `<li>`／派生 `<li>` | 96 / 44（`block-size` 固定） | 96 / 44 | 0 |

### 1.4 metrics 与真实 DOM 几何的全面核对

| 检查项 | 结论 |
|---|---|
| 手动行（桌面 `<tr data-step>`） | **非固定**：48/55.391/55.891，随技能列换行 ⇒ 本轮根因 |
| 派生小行（桌面 `<tr>`、手机 `<li>`） | 30／44 恒定 ✓（上一轮已删 `margin-block`，外高精确） |
| 带派生小结的行 | 48.813（`派生 N 击` 换到第二行）⇒ 上一轮漏掉的第二类偏差 |
| 未知来源行（`unk-*`） | 与派生小行同一套 CSS 与 kind，本轴无实例（结构相同） |
| spacer `<li>`／`<tr>` | 高度来自模型；全轴 1512 帧不变量 `before + Σ(真实高) + after == scrollHeight` 误差 ≤0.2 px ✓ |
| `box-sizing` / padding / border / margin | 全局 `box-sizing: border-box`；`li`/`tr` 的 padding-bottom 在盒内（96 含 8 px 留白）；派生行 margin 0 ✓ |
| 换行内容 | `.rotation-table tr[data-step] td.axis-skill-td { white-space: normal }`（上一轮 §1.4 的成果）＝行高变化的来源，**保留** |
| `ResizeObserver` / 窗口宽度变化 | 只观察视口；宽度变化会改换行 ⇒ 本轮在 RO 回调里置 `stale`，重新实测 |
| `rAF` 帧合并 / 区间缓存 | 原样保留（`queueMeasure` + `range` 缓存） |
| `scroll anchoring` | `.rotation-viewport.is-virtual { overflow-anchor: none }` ✓ 不与占位补偿打架 |
| `focusRow` / 程序化滚动 | 仍用 `offsetOf(index)` + `scrollIntoView`；实测 112 步导入后落点正常，未改 |
| `dvh` 随地址栏伸缩（手机） | 只改容器可视高度、不改行相对容器的位置；headless 无法复现地址栏，**未认定为原因**（保留原样） |

## 2. 修复

### 2.1 虚拟列表按实测行高（`ui-v2/src/rotation/useRotationWindow.js`，149 行）

- `heights`（`reactive(Map)`，键 `item.key`）缓存实测外高；`heightOf(item) = heights.get(key) ?? 常量`，`metrics` 的 `offsets/total` 全部走它。
- `syncHeights()`：渲染后（`flush: 'post'`，同一帧微任务内）用 `box.querySelectorAll('[data-row-key], [data-followup], [data-unknown]')` 读**已挂载行**的 `getBoundingClientRect().height`；新键才测，`stale` 时全量复测。数量与 `visible` 不一致就跳过（防半渲染）。
- **同帧补偿**：把「锚点行以上」的高度差 `shift` 加到 `scrollTop`，画面保持不动。Blink 的 `scrollTop` 在 DPR 1 只收整数像素，因此把没被接受的零头记在 `pendingShift` 里留给下一次，避免逐次截断越滑越偏。
- `changeLayout` 切布局时 `heights.clear()`（卡片与表格两套行高）；`ResizeObserver` 回调置 `stale`。
- 常量退化为首次估算：手机（96/44 恒定）实测无任何补偿触发，行为与之前完全一致。

### 2.2 添加行浮窗夹位（`AxisAddRowMenu.vue` + `rotation.css`）

- `@toggle="place"` 里量触发按钮与浮窗几何，复用 `popoverPlacement.js` 的 `popoverShift(triggerRight, width, viewportWidth, margin=16)`，把偏移落到 `inset-inline-end: -shift`；下方空间不足（`spaceBelow < height + 8` 且上方更宽裕）时加 `is-up` 向上展开（`.add-row-popover.is-up { top: auto; bottom: calc(100% + .35rem) }`）。
- 与「徽标说明」同一套策略，不新增模块。

## 3. 测试

### 3.1 新增回归测试 `ui-v2/tests/axisScrollAnchor.test.js`（117 行）

- **打在真实几何上**：用 Edge 实测的外高表（55.891 / 48.813 / 48 / 30）当「浏览器排版」的输入，按浏览器的方式布点——行的绝对位置 = 生产件算出的 `before` + 之前各行**真实**外高；屏幕位移 = 绝对位置 − `scrollTop`。断言「向上慢滑一帧，屏幕位移必须恰好等于步长」。
- **判红/判绿**：`git checkout HEAD -- ui-v2/src/rotation/useRotationWindow.js` 后跑 → `换行行段向上慢滑最大跳变 7.891px（scrollTop 2495）`；恢复修复 → 两段（换行行段 2600→2000、派生行段 4600→4200）均 <0.2 px。
- **反向自证（§2 纪律）**：同一条测试里先跑一次「视口读不到几何」的实例，断言必须能看见 **7.891 px**（`|drift − 7.891| < 0.2`）——证明这把尺子本身有牙，不是宽松阈值凑绿。
- 第二条测试钉浮窗契约：`popoverShift(70.4, 320, 390) === 265.6`（Wu 截图的形状）、组件确实 `@toggle="place"` + 绑 `insetInlineEnd`、CSS 有 `is-up` 改锚底边。

### 3.2 读数

| 项 | 读数 |
|---|---|
| Vue 全量 | **121/121 · 0 失败 · 0 跳过 · 11.1 s**（上一轮 119，+2 新测试），含 **413 张轴卡 / 3750 条命中**对拍 |
| 正式 `npm run build` | exit 0 · 1.32 s · 125 modules |

## 4. Edge `file://` 实测（修复前 → 修复后，同一把探针）

| 视口 | 修复前 | 修复后 |
|---|---|---|
| 390×852 ×2 | 0 跳变 / 0 帧 / 0 px | **0 / 0 / 0** |
| 413×923 ×3 | 0 / 0 / 0 | **0 / 0 / 0** |
| **1024×800** | **7.891 px / 747 帧 / 4610.22 px** | **0.891 px / 681 帧 / 118.03 px** |
| 1280×800 | 0.5 px / 70 帧 / 28.23 px | −0.688 px / 70 帧 / 10.23 px |

- 1024 档残余 0.891 px 是**整数 scrollTop 的物理下限**（内容增量 7.8906 px，滚动只能动整数像素，单帧误差 ≤1 px，靠零头结转把累计从 4610 压到 118）。不是「又跳了一下」，是亚像素抖动；1280 档同理（0.5～0.8 量级，前后都在 1 px 内）。
- 修复前/后的 dist 都用同一支 `accept.mjs`（相对滚动、按 key 比对屏幕位移）跑，读数可直接对照；HEAD 重建 dist 的 SHA 与上一轮交付件一致（`f1186f08…`），确认被测的就是 Wu 手上那份。

添加行浮窗（390×852，正式 dist）：

| 项 | 修复前（旧规则 `inset-inline-end: 0`） | 修复后 |
|---|---|---|
| 浮窗矩形 | left **−229.6** / right 70.4 / 宽 300 | left **16** / right **316** / 宽 300 / 高 238.3 |
| 视口外像素 | **229.6 px**（左侧整段） | **0** |
| 技能下拉 | left −218.8，`elementFromPoint` **打不到** | left 26.8 → 305.3，**onTop true**，3 个角色选项 |
| 「添加技能」按钮 | left −179.6，打不到 | left 26.8，**onTop true** |
| 切「事件」后 | — | 浮窗 16/316（高 153.3），「继续添加事件」**onTop true** |

## 5. 构建与产物

| 项 | 读数 |
|---|---|
| dist | `ui-v2/dist/index.html` · **2,668,443 B** · SHA-256 **`66cbb3cfb02d159dfd3fcbf65a79bf9fd79caf9d7b557c8acdb1934ede4cefbd`** |
| 单文件 | `<script>` 2 个（全内联）· `<style>` 1 个（内联）· 外链 JS **0** · 外链 CSS **0** · `@import` **0** |
| 原版引擎 / `data/` / `_scripts/` | `git status --porcelain -- data _scripts ui-v2/src/engine` **空**（0 改动） |
| 手写源文件行数 | useRotationWindow **149** / axisScrollAnchor.test **117** / AxisAddRowMenu **82** / rotation.css 139，均 <200 |
| 保留的既有改进 | rAF 帧合并、窗口区间缓存、徽标悬浮夹位、手机两行主信息、桌面技能名换行、最新编辑行聚焦——全部原样，对应测试仍绿 |

## 6. 边界与未完成项

1. **手机端跳变没有复现**：390×852（DPR 2）与 413×923（DPR 3）在 HEAD 与修复后都是 0 跳变，`scrollHeight` 与模型逐像素吻合。诚实结论：Wu 15:46 看到的跳变应来自**桌面表格**（窗口越窄换行越多、跳得越大），或手机看的是更早的交付件。若他能在手机上再复现，需要给出机型/浏览器与当时的 `dist` SHA，我按同一把探针再测。
2. **1024 档残余 0.891 px**：整数 `scrollTop` 的物理下限（见 §4），已把累计从 4610 px 压到 118 px；要做到 0 只能预排版全部行（隐藏容器预量），改动面大于本轮「最小修复」的要求，未做。
3. `dvh` 随地址栏伸缩未认定为原因，也未改（headless 无法复现真实地址栏，不做无证据的改动）。
4. `unk-*` 未知来源行本轴无实例，只按同一 CSS/kind 结构判定（与派生小行同高）。

## 7. 提交

显式路径：`ui-v2/src/rotation/useRotationWindow.js`、`ui-v2/src/rotation/AxisAddRowMenu.vue`、`ui-v2/src/rotation/rotation.css`、`ui-v2/tests/axisScrollAnchor.test.js`、`ui-v2/README.md`、`_memory/WORKLOG.md`、本报告。dist 不提交、作为成品交付；未夹带 `_export/`、`ui-v2.zip`，未 `git add -A`，未推送。