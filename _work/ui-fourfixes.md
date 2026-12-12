# lane-ui-fourfixes · UI 四项反馈前三项修复报告

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 起点 HEAD：`77148b54ce82d33f53f5bc91c9cafc0d3a17f525`
- lane：`C:\002START\ww-parallel\lane-ui-fourfixes`
- 分支：`parallel/ui-fourfixes`
- 结论：前三项已修复并补 UI 测试；第四项仅给出信息架构建议，未改生产界面。指定验收全绿；未 build、未推送。

## 1. lane 建立与范围

主库当前分支为 `main`，HEAD 与派单一致。首次 `git clone --no-hardlinks` 在受限令牌下失败（`couldn't create signal pipe, Win32 error 5`），未生成目标目录；改为复制主库 `.git` 元数据到 lane 后检出同一 HEAD。lane 拥有独立 `.git`，不是 worktree，也未写主库工作区。

本批只改以下 9 个显式路径：

1. `_memory/WORKLOG.md`
2. `ui-v2/README.md`
3. `ui-v2/src/rotation/RowBreakdownDrawer.vue`
4. `ui-v2/src/rotation/SkillDamageSegments.vue`
5. `ui-v2/src/rotation/buffLaneOverlay.css`
6. `ui-v2/src/rotation/rotation.css`
7. `ui-v2/tests/buffLaneOverlay.test.js`
8. `ui-v2/tests/damageIntegerDisplay.test.js`
9. `ui-v2/tests/skillSegmentDamage.test.js`

验收日志位于 `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\`，不提交。

## 2. ① image-26：输出轴右侧列消失

### 2.1 消失的具体列

消失的是轴表右侧的 **Buff 时间泳道列**，不是技能、命中、直伤或状态列。真实浏览器复现时，轴表被撑到约 **668,395 px**，泳道虽已渲染，但被推到可视区外。

### 2.2 根因

- `.rotation-desktop-lanes` 使用 `min-width: max-content`，要求 Flex 容器按内容最大宽度扩张。
- 轴表作为 Flex 子项使用 `flex: 0 0 auto`，保留透明 `<select>` 的固有宽度。
- 技能列透明下拉层与表格自动布局形成循环尺寸计算，表格宽度异常放大。
- `.rotation-viewport` 没有承接有效的内部横向滚动，泳道被推到屏幕外。

### 2.3 修复

- 泳道容器改为 `width: 100%; min-width: 0`，不再按 `max-content` 无限撑宽。
- 轴表改为 `flex: 1 1 auto; width: auto`，占剩余宽度；泳道保持自身固定宽度。
- 桌面轴表 `min-width` 从 `60rem` 调整为 `80rem`，给技能列足够空间。
- 轴表与泳道继续共用 `.rotation-viewport` 的 `overflow-x: auto`；窄桌面通过内部横向滚动查看泳道。

### 2.4 真实浏览器前后宽度

| 指标 | 修复前 | 修复后 |
|---|---:|---:|
| `.rotation-table` 宽度 | 668,395 px | 1,200 px |
| 视口 | 1,028 px | 1,440 px |
| `body.scrollWidth / clientWidth` | 1,028 / 1,028 px | 1,440 / 1,440 px |
| `documentElement.scrollWidth / clientWidth` | 1,028 / 1,028 px | 1,440 / 1,440 px |
| `.rotation-viewport` | 泳道被推出可视区 | `clientWidth=1,005`、`scrollWidth=6,817`、`overflow-x=auto` |
| `.buff-lane-overlay` | 不可见 | 宽 5,616 px，横向滚动到右侧后正常显示 |

结论：页面 `body` 与根节点均无横向溢出；横向滚动只发生在 `.rotation-viewport` 内部。

常驻测试：`ui-v2/tests/buffLaneOverlay.test.js` 新增 CSS 契约测试，直接读取生产 CSS，覆盖容器 `min-width: 0`、轴表 `flex: 1 1 auto`、桌面 `min-width: 80rem` 与共享横向滚动。

## 3. ② image-27：行检查器与分段倍率／伤害列过窄

### 3.1 修复

- 桌面抽屉由 `34rem` 加宽为 `min(48rem, calc(100vw - 20rem))`，最多 48rem，同时保留左侧轴表上下文。
- 1,440 px 视口下实测抽屉宽 **720 px**，内部无横向溢出。
- 行标题与秒数拆成两个节点：标题单行省略，秒数独立右对齐并使用等宽数字。
- 分段表「段倍率」「段伤害」列右对齐，使用 `font-variant-numeric: tabular-nums`，数字不换行。
- 手机仍使用底部抽屉与卡片布局，宽度 `100%`，不受桌面加宽影响。

### 3.2 常驻测试

`ui-v2/tests/skillSegmentDamage.test.js` 新增桌面布局契约测试，覆盖：

- 抽屉宽度上限与左侧上下文保留；
- 长标题 `overflow: hidden + text-overflow: ellipsis + white-space: nowrap`；
- 时间数字等宽；
- 倍率与伤害列右对齐、等宽数字。

## 4. ③ image-28：聚合视图仍显示伤害数字

### 4.1 显示口径

- 段模式：继续显示真实逐段整数伤害。
- 聚合模式：不反推、不伪造逐段伤害；逐段显示 `段N —`。
- 聚合模式单列 **直伤聚合总值**，只取 `row.direct`，不使用 `hits[].dmg` 回退求和。
- 所有伤害显示继续只留整数并加千分位；底层 `row.direct` 与逐段精度不改写。
- 手机卡片使用同一口径，并在卡片列表末尾显示直伤聚合总值。

真实浏览器聚合行示例：`段1 —`，`直伤聚合总值 590`，与该行 `row.direct=590` 一致。

### 4.2 常驻测试

`ui-v2/tests/skillSegmentDamage.test.js` 覆盖：

- 段模式显示 `15,597 / 30,274`，汇总 `45,871`；
- 聚合模式逐段为 `—`，总计 `51,610`；
- 无 `segments` 的普通技能按 hits 显示倍率，聚合总计取 `row.direct=128`；
- `row.direct` 缺失时不从 hits 反推总计；
- 手机卡片与桌面表口径一致；
- 显示层不改写底层精度。

`ui-v2/tests/damageIntegerDisplay.test.js` 把 `data-seg-aggregate-total` 纳入整数显示清单，确保聚合总值也不出现小数。

## 5. 反向自证

| 改动 | 反向操作 | 结果 | 还原后 |
|---|---|---|---|
| 泳道容器 CSS | 恢复 `min-width: max-content` / `flex: 0 0 auto`，轴表恢复 `60rem` | 定向测试红 | 绿 |
| 聚合总计 | 移除 `<tfoot>` 聚合总值 | 聚合模式测试红 | 绿 |
| 抽屉宽度 | 恢复 `34rem` | 桌面布局测试红 | 绿 |

另加「`row.direct` 缺失不得从 hits 反推」测试，防止未来把聚合总值误写成效应总伤或重新引入逐段反推。

## 6. 指定验收

| 检查 | 命令 | 实测结果 | 日志 |
|---|---|---|---|
| ui-v2 全量 | `npm --prefix ui-v2 test` | **492/492**，fail 0，skip 0；32.316 s | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\ui-v2.log` |
| 引擎全量 | `node _scripts/test-engine.mjs` | **全部通过（828 项）**，exit 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\test-engine.log` |
| 基线 | `node _scripts/baseline-run.mjs` | **1259/1259**；权威漂移 0、未核漂移 0、不适用 1；exit 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\baseline-run.log` |
| 结构契约 | `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71、S4 1），结论通过 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\schema-check.log` |
| 文本／路径 lint | `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | ok=true，errors 0，warnings 0；WORKLOG 30,663 B | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\agent-text-lint.log` |
| 断言契约提示 | `node _scripts/assertion-contract-lint.mjs --base 77148b54 --json --strict` | 相对起点新增 C 号 0，findings 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\assertion-contract-lint.log` |
| active 文档重复 | `node _scripts/active-doc-duplication-lint.mjs --root . --json --strict` | 4 文档、47 段、重复组 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\active-doc-duplication-lint.log` |
| 文档漂移 | `node _scripts/doc-code-drift-check.mjs --root . --json` | 11 文档、violations 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\doc-code-drift-check.log` |
| 代码路径 | `node _scripts/check-paths.mjs --root . --json` | 352 文件、violations 0 | `C:\002START\ww-parallel\lane-ui-fourfixes\_work\verify\ui-fourfixes\check-paths.log` |
| 差异卫生 | `git diff --check` | 无输出，exit 0 | 终端回执 |

文本 lint 首轮因 `_memory/WORKLOG.md` 为 30,865 B，超过 30,720 B 上限 145 B 而失败；压缩本 lane 登记行后复跑通过。未通过跳过或环境失败冒充通过。

ui-v2 全量中的 Vite HMR `24678` 端口占用警告为既有环境噪声，未造成失败或跳过。

## 7. 浏览器验证说明

为避免 build，本批使用 Vite dev server 做真实浏览器验证。临时配置 `C:\002START\ww-parallel\lane-ui-fourfixes\.jxai\tmp\vite.ui-fourfixes.config.mjs` 仅把 `virtual:skill-originals` 与 `virtual:equipment-texts` 替换为空数据，避免构建期虚拟模块依赖；轴行、Buff 泳道、行检查器与分段组件均加载真实生产源码。临时配置与日志不提交。

实测：

- 1,440×1,000 视口；
- `body` 与根节点 `scrollWidth=clientWidth=1440`；
- `.rotation-viewport` 内部 `clientWidth=1005`、`scrollWidth=6817`；
- 轴表宽 1,200 px，Buff 泳道宽 5,616 px，滚动到右侧后正常显示；
- 行检查器宽 720 px，分段表宽约 666 px，数字列 `text-align:end`、`tabular-nums`；
- 聚合行显示 `段1 —` 与 `直伤聚合总值 590`。

## 8. 第四项：行检查器信息架构建议（供 Wu 评审，未实现）

### 8.1 现状评价

image-29 中主要问题不是控件少，而是「输入、条件、账本、诊断」四类信息混排，且提示文案偏引擎术语：

- `倍率与资源` 同时放倍率／次数覆盖和资源值，用户不易判断哪些能改、哪些只是结果。
- `资源（生成／消耗／被动／异常）` 是资源变化账本；`资源流转` 又是同一资源的时序明细，二者高度重合。
- `前置与条件` 与资源输入有交叉：资源值是输入，Buff 条件是门控，原文高级条件又是第三层，当前没有清晰边界。
- `读者`、`原版`、`行生成`、`生成未知`、`axxx` 等提示需要用户先理解引擎概念才能操作。

### 8.2 建议结构

| 区块 | 建议名称 | 职责 | 默认状态 |
|---|---|---|---|
| 1 | `本行输入` | 倍率、次数、资源值等用户可覆盖项；只在该技能确实读取对应资源时显示资源输入 | 展开 |
| 2 | `触发条件` | 前置、Buff 条件、满足开关；用一句人话总结是否满足 | 有条件才展开 |
| 3 | `资源变化账本` | 合并原「资源（生成／消耗／被动／异常）」与「资源流转」；顶部显示生成／消耗／净变化，下面展开时序明细 | 折叠 |
| 4 | `引擎诊断` | buffIds、原文代码、自动派生行、未知来源等 | 默认折叠 |

### 8.3 关键合并建议

- **合并** `资源（生成／消耗／被动／异常）` 与 `资源流转`：前者是分类汇总，后者是时序明细，合为一个「资源变化账本」即可，避免两处重复解释。
- **拆开** `倍率与资源`：倍率／次数归「本行输入」，资源值也归输入，但用独立子卡并标明「仅当本行读取资源时有效」。
- **收窄** `前置与条件`：只放真正决定本行是否执行的条件；资源值不是条件，条件引用资源时提供跳转或内联展示。
- **降级** 引擎术语：`读者`→`使用该资源的技能`，`原版`→`引擎`，`行生成`→`本行产生`，`生成未知`→`本行未记录资源生成`。

### 8.4 提示文案示例

- 无资源输入：`本行不读取资源，无需填写。`
- 无前置条件：`本行没有额外前置条件。`
- 资源未知：`本行未记录资源生成；可能由其他行或自动机制产生。`
- 条件不满足：`本行不会执行：未满足【霜锈】。`
- 自动计算：`此项由引擎自动计算，不需要手动填写。`

### 8.5 视觉与交互建议

- 用颜色与徽章区分四类信息：蓝色「可输入」、黄色「条件」、绿色「计算结果」、灰色「诊断」。
- 每个区块顶部只保留一句「本行会发生什么」摘要，详细信息放折叠层。
- 无数据时隐藏空区块或显示简短空状态，不展示含义不明的 `0` 和长段说明。
- 保留高级条件文本，但移到「引擎诊断」；普通用户只看到人话摘要与开关。
- 建议先用「当前布局 vs 建议布局」原型让 Wu 完成三个任务：改倍率、填资源、加条件，记录耗时与误操作后再决定是否落地。

## 9. 提交与交付状态

- 提交范围：上述 9 个显式路径加本报告；不使用 `git add .`。
- 不提交：`_work/verify/`、`.jxai/tmp/`、`ui-v2/dist/`、`node_modules/` 及其他未跟踪产物。
- 未运行 `npm --prefix ui-v2 run build`。
- 未推送远程。
