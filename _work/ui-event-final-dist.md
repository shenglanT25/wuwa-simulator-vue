# ui-v2 最终单文件离线构建报告

- 派发时间：2026-12-05 23:08
- 主仓库起点：`500d0234fecd81ab09ea84cca50660f8aac2eb70`
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、新增机制专项探针、正式构建、离线静态检查与 Edge `file://` 实测均通过；原版引擎、`data/`、`_scripts/` 零改动。

## 1. ui-v2 全量测试

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
```

实测末行：

```text
tests 94
pass 94
fail 0
cancelled 0
skipped 0
todo 0
```

其中“所有存量轴卡与原版回放对拍”覆盖 **391 张轴卡 / 3623 条命中**。事件编辑器五类事件、事件行写回/复制/删除/排序、桌面与手机展示、默认模态、方案保存及 JSON/轴卡导入导出均在本次全量中通过。

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\test-full.log`。

## 2. 新增机制专项探针

探针直接装载当前生产件、真实轴卡与 Vue 生产组件，结果如下：

| 项目 | 实测 |
|---|---|
| 事件编辑器 | 五类事件 `damaged / revive / fieldEnter / modeSwitch / lockOn` 完整；事件行零伤零命中 |
| 洛瑟菈默认模态 | 角色模态 `霜渐 / 声骸`；默认 `声骸` 在角色卡显示并可随方案保存 |
| 洛瑟菈 `a21` 动态类型 | `lsTypeSh@c3` 为 `声骸`；`lsTypeSj@c3` 为 `普攻`；行检查器 SSR 分别显示对应技能类型 |
| `modeSwitch` 长轴 | `lsModeLong@c3`：**85 行 / 12 个 modeSwitch / 73 次命中**；直伤 **3,232,345**，总伤 **3,349,877**；全部事件行零伤零命中；`a21` 类型随轴内模态出现 `普攻 / 声骸` 两种；导出再导入逐行恢复 |
| 千咲 `lockOn` | `lockFix@c1` 首行事件零伤零命中；首次真实命中带 `qx_c1_fix`，固定伤害 **61,803**；轴总伤 **66,008**；追加 `lockOn` 事件仍零伤且可导出再导入 |
| `hpInit / hpCap` | 计算设置面板渲染两项轴级输入；设置 `25 / 200` 后可保存并导入恢复；生产引擎实测 `damaged hpAfter=50` 后 HP 为 `50 / 200 / 0.25`，事件加入前后直伤与命中数逐位相同 |
| 保存 / 导入导出 | 洛瑟菈长轴、千咲 `lockOn`、HP 轴级输入均通过方案导出→独立工作区导入恢复 |

探针与日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\probe-specific.mjs`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\probe-specific.log`

## 3. 正式构建与静态检查

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：`110 modules transformed`，`built in 1.25s`，退出码 0。

| 指标 | 结果 |
|---|---|
| 成品字节数 | **2,608,511 B** |
| SHA-256 | **`648F8D4AE44383D619B2C9A44B7F5F0C64D4FACEDDC83640446759A165E9CFFE`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\dist-static.json`。

## 4. Edge `file://` 实测

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

### 4.1 加载与离线资源

- 页面标题：`鸣潮伤害模拟器 · UI v2`，`document.readyState=complete`
- 默认预设正常加载：总伤 `1,091,341`、直伤 `1,091,341.22`、效应 `0`
- `performance.getEntriesByType('resource')`：**0 条**
- HTTP(S) 资源请求：**0 条**
- DOM：`script[src]` **0**、`link[rel=stylesheet]` **0**、内联脚本 **2**、内联样式 **1**

### 4.2 添加事件行不产生伤害且保存可用

在默认 `plan_jin` 上通过真实事件编辑器添加第 49 步 `damaged` 事件（`t=99`、`hpAfter=50`、备注 `Edge file:// 最终验收事件`）：

| 指标 | 添加前 | 添加后 |
|---|---:|---:|
| 输出轴步数 | 48 | 49 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

事件行明确显示“不产生伤害”“事件行 · 无命中”。点击“保存”后刷新，`ww-ui-v2-workspace/1` 仍保留该事件；定位末行后可见第 49 步、备注、受击后血量与零伤零命中标记，读数保持上述数值。

## 5. 改动边界与仓库状态

- 未修改原版引擎 `鸣潮伤害模拟器.html`、`data/`、`_scripts/`。
- 对上述受保护范围 **918 个文件**做跑前/跑后 SHA-256 与字节数对比：**缺失 0、新增 0、变化 0**。证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-final\protected-compare.json`。
- `ui-v2/dist/` 由 `ui-v2/.gitignore` 忽略，成品不进入提交。
- 未触碰或暂存长期未跟踪的 `_export/`、`ui-v2.zip`。
- 仓库无远程，未推送。

## 6. 交付与提交

- 正式成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-event-final-dist.md`
- 提交方式：仅显式路径提交本报告与 `_memory\WORKLOG.md`；提交哈希见本轮最终回执。
