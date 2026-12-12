# 稳定批主库集成报告

2026-12-13，稳定批已合入主库 `C:\002START\鸣潮伤害模拟器2` 的 `main` 分支。三组定向测试通过 13 项，构建成功。本机及确认后的 WLAN 地址均返回 HTTP 200，响应正文与构建产物逐字节一致。

## 合入记录

| 项目 | 结果 |
|---|---|
| 来源 | `C:\002START\ww-parallel\lane-axis-stability`，分支 `parallel/axis-stability`，提交 `22376a55d364dbcd0018bbd8b9ea00627b9f8f2a` |
| 主库起点 | `77148b54ce82d33f53f5bc91c9cafc0d3a17f525`，即来源提交的父提交。已跟踪文件无改动，无未完成的 cherry-pick |
| 合入方式 | 首次 cherry-pick 报 `fatal: bad object`。从本地来源仓库导入提交对象后，直接 cherry-pick，无冲突 |
| 主库实现提交 | `34d745be3891dd9a628ae318c9909968722d8452`，共 24 个文件，新增 850 行、删除 39 行 |
| 提交范围 | 稳定批涉及 UI 编辑、诊断与对应测试。UI 四项 `77eb700d` 和 Buff 自动门 `dc537fea` 未合入。报告与 WORKLOG 使用显式路径提交，dist 保留为本地产物，所有提交均未推送 |

## 界面操作与定向测试

| 入口 | 输入与结果 |
|---|---|
| 角色首个动作的步号 → 行检查器 → 本行设置 → 前置与条件 | 查看生效的自动起手值。输入 `0` 并应用可保存显式零值。清空目标字段或点「恢复自动」后应用，可恢复该字段的自动计算 |
| 行检查器 → 资源流转 | 编辑「本行前／下一事件前」。同一行重算后保留草稿，保存后回读生效值。关闭、换行或插入时若有未保存草稿，会先确认 |
| 输出轴标题旁或行检查器顶部 → 轴体检 | 按 P0–P3 筛选问题和证据。「定位」会打开对应行、展开相关区域，并将控件带入视野或聚焦 |

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 执行以下命令，退出码 0，**13/13 通过**，失败、取消、跳过均为 0。

```powershell
node --test tests/axisEditing.test.js tests/axisHealth.test.js tests/axisHealthRouting.test.js
```

三组测试分别覆盖起手值与草稿保护、体检判据、筛选与定位的组件交互。原始结果见 `C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\targeted-axis-tests.log`。

按最新确认，本批验收覆盖 UI 改动面，范围收窄前的预检原始日志保存在 `C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration`。WORKLOG 最初的认领记录超过 30,720 B，收尾改为更新本批既有条目，最终为 30,696 B。

| 跳过项 | 原因 |
|---|---|
| 全量 UI、全量引擎和全量基线复跑 | 验收范围收窄后，测试聚焦于本批改动的三个测试入口 |
| `verify-all` 九闸、`--vs-archive` 指纹、独立的重复 schema/audit/role-branches/phase-fields/DOM 闸和受限令牌双档串行 | 本批生产改动集中在 UI 编辑和诊断，`data/` 与原版引擎不受本批影响 |

## 构建与 8787 核验

`npm.cmd run build` 退出码 0。Vite 6.4.6 构建 237 个模块，日志位于 `C:\002START\鸣潮伤害模拟器2\_work\verify\axis-stability-integration\build.log`。

| 核验对象 | 实测结果 |
|---|---|
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | 4,330,013 B，SHA-256 `f29bb1e772f917842b721c45076d43555289d26f066c6327a9ea2999527f9cf2` |
| `http://127.0.0.1:8787/` | HTTP 200，4,330,013 B，响应正文与 dist 逐字节一致 |
| `http://10.77.116.130:8787/` | HTTP 200，4,330,013 B，响应正文与 dist 逐字节一致。该地址是确认用于本次验收的 WLAN IPv4 |

旧地址 `10.114.48.130` 当前未分配给本机网卡，访问超时。服务继续在 `0.0.0.0:8787` 监听，网络配置保持原状。服务核验只请求首页，未写用户工作区存档。
