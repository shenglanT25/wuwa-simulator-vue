# UI 与 Buff 批量集成验收报告

**结论（2026-12-13）：两批已按顺序合入主库 `main`，保留轴稳定批历史。指定 UI 测试 25/25、Buff 测试 4/4，第 56 步只读探针通过。只构建一次，8787 本机和当前 WLAN 均返回 HTTP 200，正文逐字节等于 dist。未推送。**

## 1. 提交与冲突处理

主库：`C:\002START\鸣潮伤害模拟器2`。起点：`acb733365edc0fb7e99bf4d0beed394affd1589c`。两笔来源共同父提交为 `77148b54ce82d33f53f5bc91c9cafc0d3a17f525`，仅从本地 lane 取回指定提交对象，按顺序 `cherry-pick --no-commit`，核对暂存范围后用显式路径提交。提交说明保留 `Cherry-picked-from`。

| 顺序 | 来源目录与提交 | 主库提交 |
|---|---|---|
| 1 · UI 前三项 | `C:\002START\ww-parallel\lane-ui-fourfixes` / `77eb700d20a0151bd481cfa114d36d7063137d07` | `04c96ff32459811af859eae4048f5af0ee652ff5`（10 个来源路径） |
| 2 · Buff 门控与状态 | `C:\002START\ww-parallel\lane-feixue-suisui-buff-gates` / `dc537fea32670cc5465eff206c5c5cef75a7b5d2` | `96efede490fd91cdaa231936bf35af6923c35c21`（32 个来源路径） |

- UI 批有两处 Git 冲突：`C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 合并集成、轴稳定与来源记录；`C:\002START\鸣潮伤害模拟器2\ui-v2\README.md` 同时保留轴体检说明与行检查器布局说明。`RowBreakdownDrawer.vue` 自动合并，差异核对保留「轴体检」入口、资源草稿离开确认、关闭及焦点恢复逻辑。
- Buff 批仅 `WORKLOG.md` 冲突，保留主库记录并合入来源记录。Buff 生产件、测试与随附基准／准入／既有签名断言夹具均与来源提交一致；主库从共同父提交新增的轴稳定批不涉及这些输入，无需重新生成或重锁。未导入额外的来源分支改动。
- 轴稳定提交 `34d745be` 仍是当前历史祖先。收尾提交只含本报告与 `WORKLOG.md`：归并本轮两个 lane 的登记，并把上一 UI 修复批的摘要收为报告指针；轴稳定批登记不改。
- UI 来源报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-fourfixes.md`。Buff 来源机制、重锁逐行归因与历史验证：`C:\002START\ww-parallel\lane-feixue-suisui-buff-gates\_work\feixue-suisui-buff-gates.md`。来源 lane 的历史全量结果不作为本次主库实测。

## 2. 使用入口与改动

| 项目 | 入口与结果 |
|---|---|
| Buff 时间泳道 | 桌面输出轴右侧；必要时在轴表内部横向滚动到右侧，点竖线定位来源行。没有新增输入。 |
| 行检查器布局 | 桌面点步号；抽屉加宽，长标题省略，秒数独立显示，分段倍率与伤害列右对齐。 |
| 聚合伤害 | 行检查器的分段表；段模式显示实际逐段整数伤害，聚合模式逐段显示「—」，仅以 `row.direct` 显示整数直伤聚合总值，不从命中列表反推，不改底层精度。第四项只在来源报告给出建议，未改生产界面。 |
| 绯雪【细雪】 | 实际【雪锈】≥1 自动提供 40% 暴击伤害，无需在轴行手填条件。 |
| 穗穗【山河水境】额外伤害 | 场地存在、延奏消耗≥400 芳菲信、仙游碧落未结束、命中在最近一次翾舞开出的 6 秒重明照影窗内，才生效。ER 仍取穗穗，超过 200% 的每 1% 转为 0.2% 增伤，上限 12%。 |
| Buff 候选 | 行检查器的逐条 Buff 区：未触发且无命中证据时显示「未触发/未生效」，不显示红色「角色未享受」；有记录的窗口注明来源行；「额外伤害」与「层数上限」分开命名。 |

## 3. 本轮定向实测

| 批次 | 执行范围 | 结果 |
|---|---|---|
| UI | 在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 运行 `node --test tests/buffLaneOverlay.test.js tests/skillSegmentDamage.test.js tests/damageIntegerDisplay.test.js` | exit 0，`# tests 25` / `# pass 25` / `# fail 0` / `# skipped 0` |
| Buff | 在同目录运行 `node --test tests/rowBuffGateStatus.test.js` | exit 0，`# tests 4` / `# pass 4` / `# fail 0` / `# skipped 0` |
| Buff 机制 | 在主库根运行第 56 步只读探针，以生产 `readWorkspace`、`simulateAxis`、`getRowSettings` 读取现有方案草稿、取命中与 Buff 候选 | exit 0，末行 `PASS step 56: production calculation, active buffs and source row` |

测试命令另外指定 spec/TAP reporter 存证。UI 测试有 Vite HMR 提示 `WebSocket server error: Port 24678 is already in use`，未影响 SSR 断言，无失败或跳过。第 56 步探针首次把时间用严格相等校验，遇到磁盘浮点 `27.939999999999998`；只将临时探针的时间比较改为 `1e-9` 容差后复跑通过，未改存档、生产件或测试期望。

| `01绯洛穗-冒烟` 第 56 步 | 主库实测 |
|---|---|
| 行与技能 | `27.94 s`，绯雪 `r11`，一笔匹配命中 |
| 三次翾舞与命中位置 | `13.58 / 19.58 / 25.58 s`，该拍在第三次翾舞后 `2.36 s` |
| 该拍覆盖的重明照影窗 | `25.58–31.58 s` |
| 命中账本 | `bx_gy_cdm1` 与 `ss_shanhe_er_dmg` 同时生效；`critExp=3.15`，`dmgMult=2.16` |
| 一笔直伤 | `444,501.6870465183`（界面整数格式 `444,502`） |
| 山河水境额外伤害候选 | `live=true`，`status=skill`，来源 `第18步·穗穗·渌水盈盈`（下标 17） |

按派单的二选一，使用第 56 步探针，未运行 C837/C838。静态阅读发现来源 C838 的 `deprecated` 日志查询键有笔误，且该读数不参与 C838 通过判据；本轮未扩写该断言。未运行全量 UI、全量引擎、全量基线、九闸、指纹或双档串行，也不据此宣称其它轴无漂移。

本轮原始证据目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\5a8486a1cbaf9d2398`，内含 `ui-targeted.tap`、`buff-targeted.tap`、`step56-probe.mjs`、`step56.log`、`ui-build.log`、`verify-dist-8787.mjs` 和 `http-8787.log`。日志和临时脚本不提交。

## 4. 一次构建与 8787 校验

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 执行一次 `npm.cmd run build`：exit 0，Vite 6.4.6，237 个模块，末行 `✓ built in 2.17s`。`index.html` 由上一稳定批的 4,330,013 B 变为 4,337,240 B，两批合计 +7,227 B；Service Worker 缓存版本为 `2b7d0aacbfc3`。

| 位置 | 状态 | 字节数 | 与磁盘正文比较 |
|---|---|---:|---|
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | 构建成品 | 4,337,240 | 比较源 |
| `http://127.0.0.1:8787/` | HTTP 200 | 4,337,240 | `Buffer.equals(dist) === true` |
| `http://10.77.116.130:8787/` | HTTP 200 | 4,337,240 | `Buffer.equals(dist) === true` |

三者的 SHA-256 均为 `2b7d0aacbfc331c8dd72a17f6ad2b0516ed5aab70646aa267ac18b3d7813fadd`。WLAN 地址取自核验当时 Windows 的 `WLAN` 接口（首选 IPv4），不是沿用历史值；原服务 PID `15220` 继续监听 `0.0.0.0:8787`，无重启。只 GET 静态页面，从本机分别访问两个地址，不代表已在另一台设备上验收。

## 5. 保护面

- `C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json` 只读。前后均为 78,928 B、SHA-256 `8653d7f3e0e718077a2a11be5612478ff61645e901c4cd99c0f4f09ac3579c06`，写入时间同为 `2026-12-12T15:43:55.3628220Z`。未访问工作区写入 API。
- 四项原有未跟踪内容原样留置：`C:\002START\鸣潮伤害模拟器2\_export\`、`C:\002START\鸣潮伤害模拟器2\ui-v2.zip`、`C:\002START\鸣潮伤害模拟器2\技能草稿\`、`C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`。未提交 dist、存档、日志或其他无关路径；未推送。
