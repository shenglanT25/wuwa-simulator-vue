# 资源与 Buff 时序续接 · lane 盘点、主库合入与 8787 发布

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 起点：`31d6e000`
- 重点来源：`C:\002START\ww-parallel\lane-resource-buff-timing`，HEAD `ef701403f8ccf7f165d34e573d08a224de614bea`
- 边界：只合实际缺失的生产改动；不重复合并已等效提交；不引入独立工具、诊断或未完成实验；不推送；不操作桌面或浏览器。

## 1. 实际合入

| 来源提交 | 主库提交 | 结论 |
|---|---|---|
| `6daed1908b0a54eed7b8468ab84dfaf4fff18bce` | `1be6e44c` | 已合入：资源异常／规则区并入「资源变化与覆盖」单一入口；Buff 千秒级哨兵改显示「常驻规则」；新增队友胶卷消耗与常驻规则组件断言 |
| `3c5b5f65b2d38b2f6d19fda810cc2f1ff2646b66` | 不重复合 | 与主库 `850d006f` 语义等效：删除 `RowBreakdownDrawer` 重复 `names` 属性；合入 `6daed190` 时按主库版本保留该修复 |
| `e8487ce646ab4cdcf021c8dee9f70d0c64b41bc4` | 不单独合 | 仅 WORKLOG 与测试注释；测试注释已对齐，验证记录并入主库 WORKLOG |
| `e532926d0b390299225b5a4b20ca1437b6411b7e` | 不单独合 | 仅 WORKLOG，记录 lane 最终 49/49 与审计补验 |
| `ef701403f8ccf7f165d34e573d08a224de614bea` | 不单独合 | 仅 WORKLOG，补充 `3c5b5f65` 提交号 |

合入后 `git diff ef701403..HEAD -- ui-v2` 为空，主库 `ui-v2` 代码树与来源终点一致。WORKLOG 保留主库原有记录，未导入来源 lane 长表行。

## 2. 近期 lane 盘点

机器盘点 `C:\002START\ww-parallel` 共 155 个 Git 仓库，其中 45 个 HEAD 提交时间在 2026-12-12 当日及以后：

- **41 个 HEAD** 的提交主题已在主库历史，且 `_memory/WORKLOG.md` 有对应集成记录；未发现新的生产件候选。
- 近期 UI lane 抽查：`d89b406d` 与主库 `4aef8f6e`、`303a9941` 与 `d69c6833`、`22376a55` 与 `34d745be` 的 patch-id 完全一致；`dc537fea` 与主库 `96efede4` 为同一组 32 文件改动，主库 MEMORY 已登记两条真实门控。
- 另外 4 个主题不同的 HEAD 按下表处置。

| Lane / HEAD | 性质 | 处置与依据 |
|---|---|---|
| `lane-resource-buff-timing` / `ef701403` | 生产 UI 续作 + 验证记录 | 合入 `6daed190`；其余按上表等效或记录合并 |
| `lane-ui-collab-board` / `80ac0895` | 独立单文件离线 UI 原型协作板 | **未合**。报告明确“这是原型，不连接真实计算”，只有 `ui-collab-board.html`、报告和 WORKLOG；属于派单禁止引入的独立工具 |
| `lane-dmg-r1-consumption` / `249b2ef4` | 只读核验报告 | **未合**。报告明确生产件、测试、模型包、基准、指纹一行未改，六组消耗规则已存在且实测生效；没有生产改动可合 |
| `lane-dmg-mofei-layers` / `57783ef8` | lane 报告与 WORKLOG | **未重复合**。主库 `_work/dmg-mofei-integration.md` 已明确记录来源 `57783ef8` 的事实并入主库报告、lane 报告不复制；生产提交 `fa2e36ba`／`6bca3e1d`／`9a11312f` 已在主库 |

## 3. 定向测试

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 运行：

```powershell
node --test --test-isolation=none tests/resourceWrites.test.js tests/resourceStateFlow.test.js tests/axisEditing.test.js tests/resourceAnomaly.test.js tests/rowDeadFieldCleanup.test.js
```

最终末行：

```text
ℹ tests 49
ℹ suites 0
ℹ pass 49
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7916.6544
EXIT_CODE=0
```

覆盖：资源逐笔写入、同拍净零、跨队消耗归属、延迟被动、异常处置、保存／撤销、Buff 逐击证据、常驻规则哨兵、资源异常处置入口、死字段清除与旧轴兼容。

## 4. 构建与 8787

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- 结果：exit 0，242 modules transformed。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：4,351,172 B。
- SHA-256：`d40f1f3be1261b8f3088d5f2110676ec21f54870893772f5a43d4c8fa5966153`。
- PWA cache version：`d40f1f3be126`。
- 8787 服务：PID `47928`，命令 `node server/serve.mjs --port 8787`，监听 `0.0.0.0:8787`。

| 地址 | HTTP | 字节数 | SHA-256 | 与 dist 逐字节一致 |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 4,351,172 | `d40f1f3b…966153` | 是 |
| `http://10.77.116.130:8787/` | 200 | 4,351,172 | `d40f1f3b…966153` | 是 |

服务正文标记回读均为 true：「本步全队资源逐笔明细」「本行命中的 Buff 证据」「常驻规则」「data-row-resource-section」。

## 5. 保护面

- 用户存档未写入；`GET /api/meta` 仍为 version `690`。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json`：79,126 B，SHA-256 `9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf`，与上一轮一致。
- 原有未跟踪项保持原样：`C:\002START\鸣潮伤害模拟器2\_export\`、`C:\002START\鸣潮伤害模拟器2\ui-v2.zip`、`C:\002START\鸣潮伤害模拟器2\技能草稿\`、`C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`。
- `dist/` 未提交；未推送远程；未跑全量 UI、baseline、九闸、指纹或双档串行。
