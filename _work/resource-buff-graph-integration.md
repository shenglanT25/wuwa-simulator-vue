# Buff 专用流向图 · 主库集成、视觉修复与 8787 发布

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 起点：`e28a5872`
- 来源：`C:\002START\ww-parallel\lane-resource-buff-timing`
- 来源提交：`e18e0ff50658d91693cbdf51239da1da266f0507`
- 边界：仅 Buff 图与行检查器展示文案；资源功能不改；不推送；不操作桌面。

## 1. 提交

| 提交 | 内容 |
|---|---|
| `b61e28fa` | 合入来源 `e18e0ff5`：Buff 专用流向图、原始 Buff 明细折叠、可见文案去内部术语、AGENTS 可见文案纪律与配套测试 |
| `1fdc662e` | 视觉验收后最小修复：资源净变化表复用逐笔账本中文标签，并按真实 `internal` 标记折叠内部计时项；不改资源结算 |

WORKLOG 冲突保留主库认领行与既有记录，未导入来源 lane 长表。合入后主库 `AGENTS.md` 与 `ui-v2/` 代码和来源 `e18e0ff5` 一致；`1fdc662e` 仅增加上述展示修复。

## 2. 定向测试

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 运行：

```powershell
node --test --test-isolation=none tests/buffFlowGraph.test.js tests/resourceWrites.test.js tests/resourceStateFlow.test.js tests/axisEditing.test.js tests/resourceAnomaly.test.js tests/rowDeadFieldCleanup.test.js tests/axisEditorPolish.test.js tests/axisHealthRouting.test.js tests/resourceSave.test.js tests/rowEditingGates.test.js tests/rowAxisFieldsFirstRow.test.js
```

最终末行：

```text
ℹ tests 75
ℹ suites 0
ℹ pass 75
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14312.1137
EXIT_CODE=0
```

覆盖：Buff 图节点合并、逐击实际吃到／部分吃到／未吃到／无法确认、来源定位、享受开关草稿、真实审计轴第 4 步、资源逐笔写入、资源异常、保存／撤销、死字段与轴起手值。

## 3. 视觉验收与最小修复

独立 Edge 浏览器实例打开 `http://127.0.0.1:8787/`，载入当前方案「01绯洛穗-冒烟」，打开第 4 步「绯雪 · 普攻·常世身第三段伤害」行检查器。

- Buff 流向图实际渲染 **8 个节点**，来源动作／来源行 → Buff 窗口 → 当前技能命中三列完整。
- 状态、窗口起止、常驻规则、关闭原因、享受开关均可见。
- 首轮视觉验收发现资源净变化表仍显示 `luoxueIcd` 与 `juan`。
- 修复后回读：`luoxueIcd=false`、`juan=false`、`sourceChrKey=false`、`rowIdx=false`、`ACK=false`；资源表显示「洛瑟菈 · 胶卷」，内部计时项默认折叠。
- 最终截图由浏览器截图工具生成，尺寸 **1508×1008**，展示 Buff 图首屏布局、状态配色、来源／窗口／命中列与享受开关；视觉验收通过。

## 4. 构建与 8787

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- 结果：exit 0，246 modules transformed。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：4,364,967 B。
- SHA-256：`0197efc923b4cd15fe4c6afa05b75cbf58e3cf123908304dc4db349da6bd9377`。
- PWA cache version：`0197efc923b4`。
- 8787 服务：既有 `node server/serve.mjs --port 8787`，PID `47928`，监听 `0.0.0.0:8787`。

| 地址 | HTTP | 字节数 | SHA-256 | 与 dist 逐字节一致 |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 4,364,967 | `0197efc9…d9377` | 是 |
| `http://10.77.116.130:8787/` | 200 | 4,364,967 | `0197efc9…d9377` | 是 |

服务正文包含「Buff 流向图」「来源动作 → Buff 窗口 → 本次技能命中」「常驻规则」「data-buff-flow-graph」。

## 5. 保护面

- 用户存档未写入；`GET /api/meta` 仍为 version `690`。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json`：79,126 B，SHA-256 `9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf`，与上一轮一致。
- 原有未跟踪项保持原样：`C:\002START\鸣潮伤害模拟器2\_export\`、`C:\002START\鸣潮伤害模拟器2\ui-v2.zip`、`C:\002START\鸣潮伤害模拟器2\技能草稿\`、`C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`。
- `dist/` 未提交；未推送；未跑全量 UI、baseline、九闸、指纹或双档串行。
