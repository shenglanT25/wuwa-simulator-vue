# `_vendor\domtest\` —— 本项目唯一的 **DOM 级**常驻回归

> v438（2026-11-22）修好并扩容。此前这套脚本因硬写死 `C:/001STAR/鸣朝伤害模拟器2`（停用的旧盘 +
> 2026-11-21 已改名的旧目录名）+ 一份过期的「8 个数据文件」硬清单，**整个躺平半年跑不起来**，
> 导致 v435（累计曲线时效）/ v436（轴表 rAF 合帧）两批 UI 改动只能靠一次性临时探针自证，
> 证据不可复算。修好后 9 支脚本全跑一遍约 **10 秒**。

## 0. 一条命令

```powershell
node _vendor\domtest\run-all.mjs        # 退出码 0 = 全绿；输出每支的目的与失败详情
```

单独跑：`node _vendor\domtest\smoke.mjs`（其余同理）。静态对账没过时 `run-all` 会**立刻停**
（清单没对齐 → 后面所有 DOM 断言都不可信），强行继续加 `--keep-going`。

### 0.1 依赖与版本控制现状

- 唯一外部依赖：**jsdom 31**（`package.json` = `{"type":"module","dependencies":{"jsdom":"^31.0.0"}}`，
  本地已装 `_vendor\domtest\node_modules\jsdom@31.0.0`）。缺它时先 `cd _vendor\domtest; npm install`。
  Node 版本按本机（本次实测 Node v26.13.0）。
- ⚠ **版本控制现状（v439 已收进来）**：v438 之前 `.gitignore` 里是整目录 `_vendor/` → 本目录约 1,100 行
  **0 文件被 git 跟踪**（`git ls-files _vendor` 空），这台机器一坏就全没。v439 起按下面四行放行
  （父目录被 ignore 时 Git 不会进子目录找反选，所以必须先把 `_vendor/` 改成 `_vendor/*`）：
  ```gitignore
  _vendor/*
  !_vendor/domtest/
  _vendor/domtest/node_modules/
  _vendor/domtest/npm-cache/
  ```
  实测 `git check-ignore` 的边界：`_vendor\domtest\` 下 14 个文件（`lib\domtest.mjs`、12 支脚本、
  `README.md`、`package.json`/`package-lock.json`）**可入库**；`node_modules\`、`npm-cache\`、
  `_vendor\.cache\`、`_vendor\afyg-app\`、`_vendor\afyg-calc\` **继续被忽略**（第三方与缓存，可重装）。
- ⚠ 另一件与本目录有关的旧事：**停用盘 `C:\001STAR\鸣朝伤害模拟器2` 仍存在**（2026-11-08 的陈旧副本，
  html 520,286 字节 vs 当前 902,153 字节）。v438 之前这 6 支脚本之所以"看起来能跑"，就是因为硬写了
  那个路径、悄悄读的是那份旧页面（标题还是「赞菲守示例」）。**任何还写死绝对路径的脚本都可能踩同一个坑**，
  看到 `001STAR` / `鸣朝` 就应当作危险信号。

## 1. 三层验收里它站在哪一层

| 层 | 手段 | 抓什么 | 抓不到什么 |
|---|---|---|---|
| **计算层** | `_scripts\test-engine.mjs`（项数以末行「全部通过（N 项）」为准）+ `baseline-run.mjs` + `schema-check.mjs` | 引擎算法、数据契约、两条基线、结构契约 | **没有 DOM、没有 CSS**：渲染函数打不开、弹窗结构丢了、样式少了选择器，一律看不见 |
| **DOM / CSS / 事件层** | **本目录**（jsdom 装载真实 html + 真实 `data\*.js` + ECharts 打桩记账） | 页面装不装得起来、数据表有没有静默少加载、渲染产物在不在、事件点不点得动、弹窗 CSS 三件套、存档往返、展示与引擎是否同源 | 布局与绘制、真实性能、移动端手势（见 §4） |
| **真浏览器层** | `browser_*` / CDP + `_scripts\r7-perf-probe.js` | 容器尺寸与重排、canvas 真像素、`getBoundingClientRect`、拖拽/触屏、耗时中位数 | 不可常驻、不可复算（除非像 v436 那样把探针收进 `PERF.battery()`） |

## 2. 脚本清单

| 脚本 | 类型 | 目的（实测输出口径） |
|---|---|---|
| `run-all.mjs` | 调度 | 一条命令按序跑下面全部，逐支打目的与失败行 |
| `check-paths.mjs` | 静态 | **本目录代码里不许出现绝对盘符**（剥离注释后正则 `\b[A-Za-z]:[\\/]`）—— 这套脚本躺半年的直接原因 |
| `check-data-list.mjs` | 静态 | **数据清单四处对账**：磁盘 `data\*.js` ↔ `data\_manifest.js` 的 `files[]` ↔ html 的 `<script src="data/…">` ↔ 引擎 `DATA_FILES` 键 |
| `smoke.mjs` | 行为 | 装载 → KPI → **曲线逐点 == 引擎**（v435）→ **改一格等一帧 KPI 当场变 + 改回逐位还原**（v436 合帧与局部行更新）→ 三个弹窗入口 → **⑧ 序列化护栏**（v439：登记的表必须真被加载、缺全局就拒写） |
| `run.mjs` | 行为 | 数据内联齐不齐、五张核心表在位、四个入口调用不抛错、弹窗节点存在、轴表行数、`file://` 源也能装载 |
| `click.mjs` | 行为 | **真点击**：🔍 本行诊断 / ⚙ 手动开关 / 编辑源数据 / ✎ 技能编辑器；点得开也关得掉 |
| `verify-css.mjs` | 行为 | `.modal-mask` 的 `position:fixed` + 默认 `display:none` + `.open → display:flex`，并确认样式表里那两个选择器还在 |
| `structure.mjs` | 行为 | 关键锚点（`#axisBody` `#kpiArea` `#manualModal` `#rowDiagModal` `#recModal` `#secEcho`）的**祖先链与 body 子项顺序**与历史基线对照（默认 `_backup\v350-tq.html`，可传参换） |
| `withstate.mjs` | 行为 | 空档 → `saveState(true)` 生成档 → **带档重启**：轴行数 / KPI / 入口可点（存档兼容） |
| `withstate2.mjs` | 行为 | 带档重启后**原样写回**：除 `ts` 时间戳外必须逐字相同（不吞字段、不改键序）+ ✎ 编辑器 |
| `lib\domtest.mjs` | 底座 | 路径自推导、`parseDataScripts(html)`、ECharts 桩与记账、`bootDom()`、`auditDataLists()`、断言累加器 `makeReporter()` |
| `README.md` | 文档 | 本文件（覆盖边界与操作口径） |

## 3. 能覆盖什么（本批实测到的东西）

1. **数据清单漂移** —— 静默少加载一张表（页面不报错、数字照算，只是少了那张表的影响）。
   实跑抓到并修掉的：`data\角色-官方面板.js` 自 v416 起在引擎 `DATA_FILES` 里、却从未进
   `_manifest.js` 的账（v438 已补登记，`status:"draft"`）。**v439 收口**：同一张表「登记在清单里、
   页面不加载」导致「保存源数据」把它写成空壳的那条真风险，已按「从 `DATA_FILES` 摘掉」修掉，
   `KNOWN_GAPS` 随之清空（详见 §6），⑤ 从此是硬拦截。
2. **装载健康度** —— jsdomError / `window.error` / 页面自带的 `#__errBox` 三处一起看；
   两种源都验（`https://local.test/` 与 `file:///…`）。
3. **端到端算得出来** —— DOM 装载路径下的 KPI：赞菲光（帧轴实测）**2,481,430.8704660772**，
   与 `test-engine` 的 C5 基线、与真浏览器读到的数**逐位相同**。
4. **图表到底画了没有**（v435 那批当时只能靠真浏览器临时探针看的东西）—— ECharts 桩把每次
   `init` / `setOption` 记进 `window.__ECH_INITS` / `__ECH_SETS`：67 点、**逐点 ==
   `LAST_RES.cumSeries`**、单调不减、首点 `[0.18, 17592]` ≪ 末点 `[24.9, 2481431]`
   （效应伤害按其结算时刻计入，没有一上来就背全额）。
5. **合帧后是否当场见效**（v436 的核心观感）—— 改第 1 行「倍率」为 0.5 → 只等 rAF 帧、
   **没有人再点第二下**，KPI `2481430.8704660772 → 2464344.589647063`；改回 → **逐位还原**。
   `UI_PERF` 同步可读：`{flushes:1, edits:1, merged:0, lastMode:"patch", lastChanged:67, fulls:0}`。
6. **弹窗三件套 CSS**（历史上真坏过一次：样式表里少了 `.modal-mask {`，弹窗被当普通块堆在页尾，
   表现就是「点了没反应」）。
7. **真点击**（事件派发路径）、**存档往返**（读进来 + 原样写回）。
8. **结构锚点**（改版把节点挪进别的容器这类事故）。

## 4. 不能覆盖什么（每条都给替代手段）

| 覆盖不到 | 为什么 | 替代手段 |
|---|---|---|
| 布局 / 绘制 / 遮挡 / 滚动 / 响应式 | jsdom 没有布局引擎：`getBoundingClientRect()` 恒 0、没有 canvas | 真浏览器（`browser_*` / CDP）。例：v436 最值钱的发现「轴表整表重建把累计曲线从 44ms 拖到 367ms（ECharts 读容器尺寸被强制重排）」在 jsdom 里**原理上测不出来** |
| 真实性能数字 | jsdom 的 `lastWorkMs`（本次 107.98ms）与 Edge 实测（同一格改动 148ms）**都别当结论用** | `_scripts\r7-perf-probe.js` 的 `PERF.battery()`，每档取中位数 |
| **局部行更新之后的内联事件** | v436 的 `axisRowNode()` 把新行**经 `<template>` 解析**再 `replaceChild`；**jsdom 不会为 template 里解析出的元素初始化事件内容属性**（`el.onclick === null`）→ patch 之后再点 🔍/⚙ 在 jsdom 里点不动。**这是 jsdom 的实现限制，不是页面缺陷**：同一状态下 Edge 实测 134/134 个 `.diag-btn` 的 `onclick` 都是函数、点击正常开弹窗、KPI 与 jsdom 逐位相同 | `smoke.mjs` 遇到「handler 未初始化」自动降级为**直接调用同名函数**复验逻辑并如实打印；「真点击」只在**未经 patch 的初始页面**上测（`click.mjs` / `withstate*.mjs`），patch 之后的交互补一次真浏览器点击 |
| CSS 级联细节 | jsdom 的 CSS 引擎不支持 `inset` / 全量 `var()` / 容器查询 / `:has` 等，只断言它算得出来的 `display` `position` `z-index` | 肉眼或 `browser_screenshot` |
| `file://` 下的 localStorage | jsdom 把 `file://` 当 opaque origin，任何访问抛 `SecurityError`（真实浏览器允许）→ 默认装载源改成 `https://local.test/`，`file://` 只验「装得起来、算得出同一个 KPI」 | 真浏览器 file:// 直接看（用户双击那条路径） |
| 触屏手势、HTML5 拖拽排序（`ondragstart/ondrop`）、输入法合成、焦点**视觉**效果 | 同上，jsdom 无布局/无原生手势 | 真浏览器；焦点与选区另按 26 号 **D161** 的四个假阴性源排查 |
| 弹窗**内容**对不对 | 本目录只验「开得到、关得掉」，不验里面的数字 | 内容属计算层，归 `test-engine.mjs` 与轴行诊断的既有断言 |
| 两条基线数值、项数、schema 警告数 | **不是本目录的目标**，也不在这里断言（断言具体数字会让并行会话天天红） | `node _scripts\test-engine.mjs`（末行「全部通过（N 项）」）+ `baseline-run.mjs` + `schema-check.mjs` |

## 5. 今后哪类改动必须跑它（操作口径）

| 改动 | 必跑 | 备注 |
|---|---|---|
| 新增 / 改名 / 删除 `data\*.js`；动 html 的 `<script src>`；动引擎 `DATA_FILES` | `check-data-list.mjs`（或全套） | **只加一行不改账本 = 静默少表**，这是本目录存在的头号理由 |
| 任何**渲染函数**（`renderAxisTable` / `axisRowHtml` / `patchAxisRows` / `renderCum` / `renderKpi` / 各 `render*`） | `run-all.mjs` 全套 | 收尾交 `RESULT: PASS` 原文，**别拿「脚本已改好」代替「跑通了」** |
| 合帧 / 排期 / 局部行更新（`uiSchedule` / `uiFlush` / `UI_TICK` / `axisRowsDiff`） | `smoke.mjs`（⑤⑥）+ **真浏览器补一次点击** | 见上表「patch 之后的内联事件」那条 jsdom 失真 |
| 弹窗、样式表、类名、布局容器 | `verify-css.mjs` + `click.mjs` + `structure.mjs` + 真浏览器截图 | 三件套 CSS + 锚点链 |
| 存档结构（`SAVE_KEY` / 字段 / `SAVE_VER` / `loadState` / `saveState`） | `withstate.mjs` + `withstate2.mjs` | 跨版本的旧档还要人拿 `_backup\` 里的档手工喂一次 |
| 引擎计算 / `data\` 机制数值 | 先 `test-engine.mjs` + 基线 + 基准卡；`run.mjs` + `smoke.mjs` 只确认 DOM 通路没被打断 | DOM 层不负责证明算法对 |

**三条硬规矩**

1. **不许再写硬清单**：任何「要加载哪些数据文件」的代码一律 `parseDataScripts(html)`；
   要加新的对账规则就加进 `lib\domtest.mjs` 的 `auditDataLists()`（一处实现，check 与 smoke 共用）。
2. **不许再写绝对盘符**：新脚本一律从 `lib\domtest.mjs` 取 `ROOT` / `HTML_PATH` / `DATA_DIR`
   （`check-paths.mjs` 会把违规的拦下）。
3. **等价性判据不在这个目录**：UI 改版的「改前/改后同一串动作逐步比 DOM 指纹」仍按 26 号
   **D160**（不能用「patch 后的 DOM == 同刻整表重建的 DOM」）；domtest 负责的是
   **「结构活着 + 交互可用 + 展示与引擎同源 + 清单不漂移」**，两者互补、不互相替代。

## 6. 已知例外（`KNOWN_GAPS`）—— **v439 起已清空**

原先本目录唯一一条例外是 `DATA_FILES_WITHOUT_SCRIPT_TAG`（`data\角色-官方面板.js`）：引擎 `DATA_FILES`
里有它、html 却**没有** `<script src>` → 页面不加载 → `window.OFFICIAL_CHAR_PANEL` 恒 `undefined` →
改前的 `serializeDataFile()` 用 `if (v === undefined) continue;` **静默跳过** → 用户点一次「保存源数据」
就把这张 90 级权威面板表写成**只剩注释头的空壳**（实测 51 字符，不报任何错）。v438 复活本目录时把它
降级成 WARN 登记待拍（见 `_work\审视R6-domtest修复报告-20261122.md` §4）。

**v439 收口（数字助理排期）**：实测定性 = **页面 0 个运行时读者**（`git grep` 只命中「清单登记行 + 一句
说明注释」；官方值进页面的通路是 `_scripts\gen_official_panel.py` 同步进 `DATA_CHAR_DB`，真读者
`gen_official_panel.py` / `sync_chars_panel.py` 都按磁盘路径 + 正则直接读文件，不经 `DATA_FILES`）
→ 走的是**出路②「从 `DATA_FILES` 摘掉」**，不补 `<script src>`（该表是生成物，头三行「勿手改」注释会被
JSON 化冲掉，与 D113 同源；页面也不需要那 9.6KB）。同批在引擎 `serializeDataFile()` 加了**缺全局就抛错
拒写**的护栏、`schema-check` S5 加了「登记进清单的文件必须被页面 `<script src>` 加载」的通用硬错误。

⇒ 从此 `check-data-list.mjs` 的 ⑤ 是 **HARD**（同类缺口直接退出码 1），**别再往 `KNOWN_GAPS` 加例外**，
除非确实「本批无权改 html」且已在 `_memory\MEMORY.md` / `WORKLOG.md` 登记成待拍项。

⑥ 的**发霉判据**同批改对：原写法只认「两头都补齐」（`dfSet.has && scriptSet.has`），而实际修法恰恰是
「把登记摘掉」—— 那种情况下原判据永不触发、例外会在白名单里无声发霉；现在按 ⑤ 的复现条件取反来判
（`dfSet.has && !scriptSet.has` 还在不在），两条出路都能提示撤销。

同批 `smoke.mjs` 加了 **⑧ 序列化护栏**（3 条断言，16 → **19 项**）：登记的表全部真被加载且序列化 0 异常、
造「登记了但全局缺失」的模拟必须抛错且消息含文件名与缺的全局名、官方面板两头都不留。
