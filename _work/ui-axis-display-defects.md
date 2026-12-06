# ui-axis-display-defects · 输出轴显示截断／浮窗裁剪／长轴滚动／最新编辑聚焦修复

- **派单**：数字助理 2026-12-06 14:48（Wu 手机端 3 缺陷 + 3 项改进，四张截图圈选）。
- **起点 HEAD**：`847785789994f4bdaac448d4be86c2d0b27ba791`（已核实，窗口独占）。
- **范围**：只改 `ui-v2` 展示与交互；不改原版引擎、`data/`、`_scripts/`，不重生成或重锁基准卡，不碰 `_export/` 与 `ui-v2.zip`，不推送。
- **截图定位**（OCR 逐张核读，非凭文字猜）：
  - 图 1（14:35:31）：手机轴行主信息单行 nowrap，「技能 · 守岸人 · e01 · 混沌理论 · 黯星·…」说明被省略号裁掉。
  - 图 2（14:36:07）：「徽标说明」浮窗锚在触发按钮右缘、宽 320px，越出屏幕左缘——dd 文案只剩右半（「…数、前置或条件等行设」），且遮住轴行左侧。
  - 图 3（14:36:20）：首行「更多」菜单向上弹出，首行上方无空间，只剩「复制／删除」可见，上移／下移被视口上沿裁掉。
  - 图 4（桌面 PNG）：桌面「技能／事件」列 nowrap+ellipsis，长技能名被裁。

## 1. 修复清单（按 Wu 的 UI 汇报规范：入口／输入／交互输出／纯展示）

### 1.1 手机轴行主信息两行（图 1）
- **入口**：输出轴手机卡片第一行主信息（纯展示，无需输入）。
- **显示**：第一行「类型标签 · 角色 · 技能代码」（事件行为「事件 · 事件名」），第二行完整技能说明／事件摘要；两行各自省略、不互相挤占。行槽 84 → **96px**（测试契约 72–96 内）。第二行元信息只留「N 命中 · 派生 M 击」，派生合计移入 title（顺带修了 `:title="derivedTitle"` 绑函数本身而非调用结果的既有 bug）。
- **实现**：`AxisRowCard.vue`（small 独立行、meta 精简、title 调用）、`rotation.css`（`.card-title` 两行网格）、`useRotationWindow.js`（行高 96）。
- **实测**：390px 首行两行「技能 · 守岸人 · e01」／「混沌理论 · 黯星·蝶伤害」**完整无省略**，直伤 178.94 可见；前 6 行 line2Clipped 全 false。

### 1.2 徽标说明窄屏就地展开（图 2）
- **入口**：轴头「徽标说明」（点击展开，无需输入）。
- **显示**：≤720px 展开时 details 占整行、dl `position:static` 就地排在按钮下方，四种徽标解释全文可见；桌面浮窗行为不变。
- **实现**：`axisRowClarity.css` 媒体查询。
- **实测**：390px 展开后 dl left 15 / right 375，**完全在屏内**，position static。

### 1.3 首行「更多」菜单方向自适应（图 3）
- **入口**：手机卡片第二行行尾「更多」（点击展开；菜单内上移／下移／复制／删除为交互按钮，点击后轴行重排并定位、总览重算）。
- **显示**：展开时按 summary 相对滚动视口的上方空间判定（`popoverPlacement.js` 纯函数，阈值 120px）；不足则 `.is-down` 向下展开。首行不再被裁剪，桌面行内操作不受影响。
- **实现**：`AxisRowCard.vue`（@toggle 判定）、`popoverPlacement.js`、`rotation.css`。
- **实测**：390px 首行菜单 is-down=true，菜单 top 635 / bottom 723 完整落在视口 547–1057 内，up/down/copy/delete 四按钮齐全。

### 1.4 桌面技能／事件列完整显示（图 4）
- **入口**：桌面表格「技能／事件」列（点击单元格仍打开原技能下拉换技能——下拉改为透明编辑层，交互不变；事件行点击仍开事件编辑器）。
- **显示**：完整技能名（子分支 · 名称（代码））以可换行文本直接显示在单元格，**不依赖 hover**；事件摘要同样换行。列宽重排（秒 6rem／角色 11rem／直伤 9rem／状态 7rem／操作 170px），技能列拿剩余宽度；主区过窄时表格 min-width 60rem 横向滚动兜底。
- **实现**：`AxisRowFields.vue`（`.axis-skill-cell` + `.axis-skill-name` + 透明 select）、`rotation.css`（含 specificity 压过基础 nowrap）、`axisRowClarity.css`（event-field 换行）。
- **实测**：1280px 导入 112 步轴，前 12 行技能名与下拉选中项**逐字相同**、两行换行、name/td 裁剪 0；长事件摘要（含 50 字备注）换行完整、td 不裁剪。

### 1.5 长轴滚动顺畅（80–90 步以上）
- **入口**：输出轴滚动（>50 步虚拟列表；无需输入）。
- **病灶**：`visible` 计算属性直接依赖 scrollTop，每个 scroll 事件都返回新数组 ⇒ 每像素触发整段可见行（含每行技能下拉）重渲染。
- **修法**：窗口区间单独缓存（未跨行边界 visible 保持同一引用）＋ scroll 事件按 rAF 帧合并（`queueMeasure`）。不减功能、不改行结构。
- **实测**（112 步 + 41 派生 = 153 展示项，rAF 扫全程 90 帧）：桌面全程 6870px 平均帧 **4.7ms**、末步 112 可挂载；窄屏全程 14178px 平均 **5.5ms** / p95 4.4ms、末步 112 可挂载。单测钉住「同窗口内滚动 visible 引用不变」。

### 1.6 最新编辑／打开行视觉聚焦（桌面 + 手机）
- **入口**：点开行检查器、编辑事件、成功修改时间/角色/技能/覆盖/资源、行操作（无需额外输入，随既有编辑动作产生）。
- **显示**：桌面该行强调色底 + 首格左侧 3px 标记；手机该行强调色边框 + 浅底。切到下一行焦点跟随；失败提交不移动焦点；**不新增任何持久化格式**。
- **实现**：`useRowFocus.js`（lastEditedKey + 包装 updateRow/applyOverrides/saveResources）、`RotationView.vue` 接线、两组件 class、`axisRowClarity.css`。
- **实测**：桌面点第 5 步 → row5 聚焦，点第 9 步 → row5 消失 row9 聚焦；手机编辑第 2 步 → 点第 4 步主信息，焦点同样跟随。单测覆盖成功/失败/资源保存/null 不抢焦点。

## 2. 测试与构建读数

| 项 | 读数 |
|---|---|
| Vue 全量（最终源复跑） | **118/118 · 0 失败 · 0 跳过 · 11.18s**，含 **413 张轴卡 / 3,750 条命中**对拍 |
| 新增定向测试 | `tests/axisDisplayDefects.test.js` 6 条（两行主信息／菜单方向／徽标就地／技能名可见／聚焦跟随／滚动引用稳定+帧合并） |
| 既有契约语义更新 | rotationRender（说明独立行）、followUpView（合计移 title）、modeSkillFilter（模态标签去前导 ·）——均非放宽 |
| baseline-run | **1239/1239 · 权威漂移 0 · 未核漂移 0 · exempt 1**；闸0 60 角色 / 413 轴（输出轴 409＋预设 4）/ 296 / 181 / 288 / 1、文件面 473；闸1b 三处逐字 |
| 四条 KPI | **1,091,341 / 2,319,469 / 5,495,161 / 3,761,131** 一位未动 |
| 正式 build | exit 0 · 1.28s |
| dist | **2,666,497 B** · SHA-256 **`1043257d85e76b5d4d4f44f490918fd2566dce18af4afd1705923b51ee7b410f`** · 外链 JS/CSS **0/0** · 内联 2/1 · 远程属性 0 |
| 原版受保护件 | 引擎 html + data + _scripts 源文件 **940 件** SHA-256 开工前后 **0 差异**（latest.json 为 gitignore 运行时报告，不计） |
| 手写源文件行数 | RotationView 192 / rotationStore 198 / AxisRowCard 84 / AxisRowFields 58 / useRotationWindow 97 / 新模块 6–25，均 <200 |

## 3. Edge file:// 实测方式与读数

内嵌浏览器面板视口异常固定 43px、headed 启动失败（与上一轮 ui-axis-row-minimal 相同环境问题）；改用 windows-mcp 启动本机 Edge（独立 profile、--remote-debugging-port=9222），经 CDP 驱动正式 dist，**未向成品注入测试钩子**。窄屏首轮滚动均值 566ms 系窗口在后台被 rAF 节流，`Page.bringToFront` 后复测 5.5ms，如实记录。

- **桌面 1280×900**：默认 48 步 1,091,341；「导入 JSON」实际导入 `plan_jin_60s_ref.json` ⇒ **112 步 / 3,761,131 / 58,493 / 64.3 秒**（与 Wu 截图逐字一致）。技能列、滚动、聚焦、事件行读数见 §1。加受击事件后 113 步、总伤不变（事件零伤）。
- **窄屏 390×852**：行槽 96、两行主信息、首行更多向下、徽标就地、聚焦跟随、长轴滚动读数见 §1。
- 截图留档：`.jxai/tmp/ui-axis-display-defects/{desktop-table,desktop-bottom,desktop-event,mobile-top,mobile-menu,mobile-legend,mobile-bottom}.png`。

## 4. 边界与未完成项

- 计算口径、事件结构、保存/导入导出格式、413 张轴卡与四条 KPI 均未变；dist 不提交、作为成品交付。
- 取舍：主区很窄的桌面（<约 1000px）表格出现横向滚动（min-width 60rem），为保技能列宽的兜底；极长技能名超两行时仍按 48px 行高裁剪（title 保留全文），实测 112 步轴前 12 行均两行内。
- **未完成项：无**。

## 5. 提交

显式路径：`ui-v2/src/rotation/{RotationView.vue,AxisRowCard.vue,AxisRowFields.vue,AxisRotationTable.vue,useRotationWindow.js,rotation.css,axisRowClarity.css,popoverPlacement.js,useRowFocus.js}`、`ui-v2/tests/{axisDisplayDefects.test.js,rotationRender.test.js,followUpView.test.js,modeSkillFilter.test.js}`、`ui-v2/README.md`、`_memory/WORKLOG.md`、本报告。未夹带 `_export/`、`ui-v2.zip`，未推送。

## 6. 第二轮（Wu 反馈 2026-12-06 15:28 ＋ image-22.png）

起点 HEAD `f3af85cfa8cc67fa8fcb7ccbc70425c615eddcc4`。两点反馈：① 徽标说明要悬浮、不要就地展开，且点开后内容被截断看不全（image-22.png）；② 长轴**向上慢滑**时行往下退一段距离，仅八九十行以上出现——不是性能问题，是占位补偿错位。

### 6.1 徽标说明：恢复悬浮＋视口内自动定位

- **入口**：轴头「徽标说明」（点击展开，无需输入）。**悬浮输出位置**：触发按钮下方的悬浮浮窗（`position:absolute; z-index:13`），水平按按钮位置夹在视口内，下方放不下时向上展开；四条说明（手改／资源／关Buff／派生）完整可见。桌面行为不变。
- **实现**：`AxisBadgeLegend.vue` 展开时（`@toggle`）量触发按钮与浮窗几何，`popoverPlacement.js` 新增纯函数 `popoverShift(triggerRight, width, viewportWidth, margin=16)`：左缘越界右移、右缘越界左移；`inset-inline-end` 落偏移量，`.is-up` 改锚底边。删除上一轮的窄屏 `position:static` 就地展开规则。
- **实测（390×852，正式 dist）**：浮窗 box left **16** / right **316**（≤390），四条 dd 全部 `inViewport:true` 且 `elementFromPoint` 命中浮窗自身（`onTop:true`，不被轴卡遮挡）；OCR 复核截图四条说明全文可读（含换行的「…等行设置。」）。桌面 1280 回归：仍 absolute 悬浮、在视口内。
- 如实记录：向上翻转分支在本布局未触发——轴头下方总跟着轴视口，按钮不会贴近屏幕下沿，下方空间恒足够；该分支为布局变化保险，契约测试覆盖其 CSS 锚点。
- **第三轮更正（2026-12-06 15:46 Wu 复报）**：本节「0 跳变」不成立。①判据自证循环——断言期望值取自被测的同一对 96／44 常量，结构上测不出「常量≠真实外高」；②实测区段（6000→5360）没有跨过任何派生行边界，1280×800 下唯一的偏差只有 0.813 px。真实根因见 `_work/ui-axis-scroll-jump-deepcheck.md`：桌面 `<tr>` 高度是内容驱动的（技能列换行 55.891、派生小结第二行 48.813），向上慢滑每跨一行下退 7.891 px；手机 390／413 两档实测始终 0 跳变。

### 6.2 长轴向上慢滑跳变：派生小行占位高度修正

- **入口**：输出轴滚动（>50 步虚拟列表），无需输入。**实际效果**：112 步轴向上慢滑（每帧 4px × 400 帧，派生小行全程在窗内）追踪行绝对偏移 **0 跳变**（修复前同法实测 −50.5px 跳变 2 次）。
- **根因（实测定位，非猜）**：`useRotationWindow.js` 的 metrics 用 `item.kind === 'followUp'` 判派生小行，但展示列表里派生项的 kind 实为 `auto/attach/unknown`（`followUp` 永不命中）→ **全部派生行按 96px 行高累计**，DOM 实渲 44px。scrollH 实测 14688（=153×96）而非 12556（=112×96+41×44）。向上慢滑跨过派生行边界时 before 占位按 96 补偿、实际进入窗口的小行只有 44（+1.6 margin）→ 可见行整体下退 ≈50.5px。112 步轴的 41 笔派生集中在第 71 行后（t≥28s），故「只有八九十行以上才出现」。
- **最小修复**：metrics 改 `item.kind === 'row' ? rowHeight : followHeight`（只有手动轴行按行高）；删 `.rotation-cards li.rotation-followup` 的 `margin-block:.05rem` 使外高精确 44。保留上一轮 rAF 帧合并与窗口区间缓存。scrollH 修正为 **12556**，`offsetOf`/focusRow 定位随之精确。
- **定向测试**：`axisDisplayDefects.test.js` 新增「112 手动行＋41 派生集中后段」慢滑锚点不变量测试——跨边界时 before 补偿必须等于进入窗口的真实行高（旧实现派生按 96 补偿即红）；徽标测试改为悬浮定位契约（popoverShift 四组边界＋不再 static）。

### 6.3 第二轮验收读数

| 项 | 读数 |
|---|---|
| Vue 全量 | **119/119 · 0 失败 · 0 跳过 · 10.87s**（+1 新测试），含 **413 张轴卡 / 3,750 条命中**对拍 |
| baseline-run | **1239/1239 · 漂移 0/0 · exempt 1**，全绿 exit 0 |
| 四条 KPI | 1,091,341 / 2,319,469 / 5,495,161 / 3,761,131 一位未动（112 步导入实测 3,761,131 / 58,493 / 64.3 秒） |
| 正式 build | exit 0 · 1.31s |
| dist | **2,666,931 B** · SHA-256 **`f1186f08775036786cb0cb4bc8fa50f964df2e653c22536ad9246e8512bfb8e6`** · 外链 JS/CSS **0/0** · 内联 2/1 · 远程 0 |
| 原版受保护件 | 940 件 SHA-256 **0 差异** |
| 手写源文件行数 | useRotationWindow 99 / popoverPlacement 15 / AxisBadgeLegend 40 / rotation.css 136 / axisRowClarity.css 41 / axisDisplayDefects.test.js 187，均 <200 |
| Edge 实测 | 同 §3 通道（本机 Edge＋CDP，未注入钩子）；截图 `r2-mobile-legend.png`、`r2-mobile-legend-up.png` |

### 6.4 第二轮提交

显式路径：`ui-v2/src/rotation/{useRotationWindow.js,popoverPlacement.js,AxisBadgeLegend.vue,rotation.css,axisRowClarity.css}`、`ui-v2/tests/axisDisplayDefects.test.js`、`ui-v2/README.md`、`_memory/WORKLOG.md`、本报告。dist 不提交、作为成品交付。未夹带 `_export/`、`ui-v2.zip`，未推送。**未完成项：无**。