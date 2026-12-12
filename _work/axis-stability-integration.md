# 稳定批主库集成报告

日期：2026-12-13

主库：`C:\002START\鸣潮伤害模拟器2`

来源：`C:\002START\ww-parallel\lane-axis-stability`，分支 `parallel/axis-stability`
验收范围：按最新指示，仅执行改动面定向测试、UI 构建和 8787 服务交付核验；不跑 verify-all/九闸、指纹、额外审计闸或双档串行。

## 1. 合入记录

| 项目 | 结果 |
|---|---|
| 合入前 HEAD | `77148b54ce82d33f53f5bc91c9cafc0d3a17f525` |
| 合入前状态 | 无已跟踪改动，无未完成 cherry-pick；保留未跟踪 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`，未清理或修改 |
| 来源提交 | `22376a55d364dbcd0018bbd8b9ea00627b9f8f2a`，父提交 `77148b54ce82d33f53f5bc91c9cafc0d3a17f525` |
| 集成方式 | 来源对象不在主库对象库时，从本地来源仓库 fetch 指定分支对象后直接 cherry-pick；无冲突、无语义改写 |
| 合入后提交 | `34d745be3891dd9a628ae318c9909968722d8452`，父提交为 `77148b54ce82d33f53f5bc91c9cafc0d3a17f525` |
| 范围隔离 | 仅合入稳定批；未合入 UI 四项 `77eb700d`、Buff 自动 `dc537fea`，未推送 |

来源提交共 24 个文件，850 行新增、39 行删除。改动涉及 ui-v2 轴起手自动/显式值、资源编辑草稿与离开保护、轴体检/定位及对应测试；未改 `data/` 或原版引擎。

## 2. 本次定向验收

| 检查 | 实测结果 |
|---|---|
| 定向测试 | 在 `ui-v2` 执行 `node --test tests/axisEditing.test.js tests/axisHealth.test.js tests/axisHealthRouting.test.js`；13/13 通过，失败/跳过/取消均 0，退出码 0。日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\targeted-axis-tests.log` |
| 构建 | `npm.cmd run build` 退出码 0；Vite 6.4.6，237 modules transformed。日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\build.log` |
| dist | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`，4,330,013 B，SHA-256 `f29bb1e772f917842b721c45076d43555289d26f066c6327a9ea2999527f9cf2`。dist 被 `ui-v2/.gitignore` 忽略，不提交 |
| 本机服务 | `http://127.0.0.1:8787/` 返回 HTTP 200；4,330,013 B，与 dist 逐字节相同，SHA-256 同上 |
| 局域网服务 | 接受本机当前 WLAN 地址 `http://10.77.116.130:8787/` 为本次 LAN 验收地址；HTTP 200，4,330,013 B，与 dist 逐字节相同，SHA-256 同上。服务监听 `0.0.0.0:8787` |
| 旧 LAN 地址 | `10.114.48.130` 不属于当前本机 IPv4 接口，请求超时。按确认不改网卡、防火墙或 VPN；这是运行环境地址变化，不视为当前 WLAN 服务构建失败 |

局域网字节核验原始记录：`C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\lan-current-ip.log`。

## 3. 其他已完成检查与跳过项

在收到“只跑改动面定向测试”的收窄指示前，先前已启动/完成的检查不重跑：

- ui-v2 全量曾实测 502/502 通过；日志 `C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\ui-v2.log`。
- `test-engine` 曾实测 828 项通过；`baseline-run` 曾实测 1259/1259、权威与未核漂移均 0；`schema-check` 曾以“结构契约通过”结束。日志分别为同目录 `test-engine.log`、`baseline-run.log`、`schema.log`。这些检查不是本次收窄后的验收要求。
- `doc-code-drift-check`：11 份文档、0 违规；`check-paths`：355 个代码文件、0 违规。日志同目录 `doc-drift.log`、`check-paths.log`。
- 严格 `agent-text-lint` 首次因 WORKLOG 31,121 B 超过 30,720 B 失败；精简本批 WORKLOG 记录后复跑通过（最终 29 项通过、0 错误/警告）。最终日志 `C:\\002START\\鸣潮伤害模拟器2\\_work\\verify\\axis-stability-integration\\lint-final.log`。未改 lint 规则或哈希基准。
- 按收窄后的验收边界，**没有运行** `verify-all --final --metrics --vs-archive`、指纹/archive 对拍、额外 audit/role-branches/phase-fields/domtest、受限令牌双档串行；这些属于明确跳过项，不记作通过。本次已跑的 ui-v2 全量、test-engine、baseline、schema 与文本/路径检查均未重跑。

## 4. 交付状态

- 集成提交：`34d745be3891dd9a628ae318c9909968722d8452`。
- 报告：`C:\002START\鸣潮伤害模拟器2\_work\axis-stability-integration.md`。
- 构建文件：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`（本地产物，不纳入提交）。
- 未推送。原有未跟踪用户文件保留。