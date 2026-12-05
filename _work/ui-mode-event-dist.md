# ui-v2 洛瑟菈模态 / 事件编辑器单文件离线构建报告

- 派发时间：2026-12-05 21:01
- 基线 HEAD：`68259d3d40591b5f9692b86119f242c74c06f9fc`
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。`ui-v2` 全量测试 94/94，正式构建成功；离线成品外链 JS/CSS 均为 0；Edge `file://` 下洛瑟菈默认模态、`modeSwitch` 事件展示、零伤零命中、保存/刷新恢复、方案导出再导入均通过。

## 1. 测试

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
```

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-mode-event\ui-test.txt`

末行实测：

```text
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9603.1745
```

覆盖确认：

- 事件编辑器五类事件、事件行写回/复制/删除/排序、桌面与手机展示。
- 事件行不产生伤害或命中；插入事件后派生来源下标正确重映射。
- 默认模态在角色卡显示并写回配装。
- 方案保存、JSON 导出/导入、角色轴卡导入保留事件字段。
- 洛瑟菈专项生产件探针：模态 `['霜渐','声骸']`，默认模态保存为 `声骸`；`modeSwitch` 事件 `direct=0`、`hitCount=0`；同模态事件前后总伤均为 `36393.528568992886`；导出再导入后事件与模态完整恢复。

专项探针与日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-mode-event\probe-luosela.mjs`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-mode-event\probe-luosela.txt`

测试过程中出现两次 Vite WebSocket `24678` 端口占用警告；94 项仍全部通过，失败/跳过均为 0，未影响验收结果。

## 2. 正式构建

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-mode-event\build.txt`

实测：`110 modules transformed`，`built in 1.22s`，退出码 0。

成品：

| 项目 | 实测值 |
|---|---|
| 路径 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` |
| 大小 | **2,602,348 B** |
| SHA256 | **CBBAB5EF9A9F38FDC338844A51A687AD60B8E5406BF924760DE034C804CBA1D4** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | 2 / 1 |
| 远程资源属性 | 0 |

结构检查记录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-mode-event\dist-check.json`

## 3. Edge `file://` 验收

使用原生 Edge 内嵌实例直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

实测项目：

1. 页面标题为 `鸣潮伤害模拟器 · UI v2`，`document.readyState=complete`，`performance.getEntriesByType('resource')` 为 **0**。
2. 主C切换为洛瑟菈后，默认模态下拉显示 `霜渐 / 声骸`；切换为 `声骸` 后保存并刷新仍为 `声骸`。
3. 添加 `modeSwitch` 事件：角色洛瑟菈、模态声骸、时间 0 秒、备注 `Edge file modeSwitch 验收`。
4. 事件行展示为「事件 · 切换模态 · 模态 声骸」，明确显示「不产生伤害」「事件行 · 无命中」。
5. 添加前后读数一致：总伤 `36,394`、直伤 `35,997.84`、效应 `395.69`；轴由 11 步变为 12 步，仅新增事件行。
6. 点击「保存」后刷新，事件、模态、12 步轴和读数完整恢复。
7. 导出方案得到 `ww-ui-v2-plan/1` JSON；删除事件后重新导入，事件、模态、12 步轴和读数完整恢复。
8. 另存为 `Edge洛瑟菈模态验收` 后刷新，自建方案仍为活动方案，事件与模态均保留。

## 4. 变更边界与提交

- 本批无需修改 `ui-v2` 源码或测试；仅生成忽略的 `ui-v2/dist/index.html`，并回写工作记录与本报告。
- 原版引擎、`data/`、`_scripts/` 共 **909 件**跑前/跑后 SHA256 与字节数对比：**缺失 0、新增 0、变化 0**。
- 未触碰或暂存 `_export/`、`ui-v2.zip`。
- 按显式路径提交 `_memory/WORKLOG.md` 与 `_work/ui-mode-event-dist.md`；最终提交号见本轮交付回执。
- 未推送远程。
