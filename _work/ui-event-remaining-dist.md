# ui-v2 剩余事件能力集成后单文件离线构建报告

- 派发时间：2026-12-05 22:18
- 主仓库起点：`5ff28d0d343d4e6a8bd035c9f5ffdd1dd02d31ca`
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、专项行为探针、正式构建、离线静态检查与 Edge `file://` 实测均通过；原版引擎、`data/`、`_scripts/` 零改动。

## 1. 测试与专项核验

### 1.1 ui-v2 全量测试

命令（工作目录 `ui-v2`）：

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

其中“所有存量轴卡与原版回放对拍”覆盖 **390 张轴卡 / 3550 条命中**。日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\test-full.log`。

### 1.2 剩余事件能力专项探针

探针直接装载当前生产件与真实轴卡，核验结果如下：

| 项目 | 实测 |
|---|---|
| 洛瑟菈默认模态 | 角色模态列表 `霜渐 / 声骸`；轴卡默认模态可显示并写回 |
| 洛瑟菈动态伤害类型 | `lsTypeSh@c3` 的 `a11/a41` 均为 `声骸`；`lsTypeSj@c3` 均为 `普攻` |
| 行检查器展示 | SSR 生产组件分别显示 `技能类型 声骸` 与 `技能类型 普攻`，施放类型保持 `普攻 / 声骸` |
| 洛瑟菈 `modeSwitch` 事件 | 追加到轴尾后事件行 `direct=0 / hitCount=0`，总伤不变；方案导出再导入完整恢复事件与默认模态 |
| 千咲 `lockOn` 事件 | `lockFix@c1` 首行事件零伤零命中；首次真实命中带 `qx_c1_fix`，`fixDmg=61803` |
| 千咲事件保存 | 追加 `lockOn` 事件行零伤零命中；方案导出再导入完整恢复事件与总伤 |

探针与日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\probe-specific.mjs`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\probe-specific.log`

## 2. 正式构建

命令（工作目录 `ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：

```text
110 modules transformed
dist/index.html  2,606.02 kB
built in 1.27s
```

| 指标 | 结果 |
|---|---|
| 成品字节数 | **2,606,016 B** |
| SHA-256 | **`2336dfe5964c5958c122cd717b86eddf17ccb33d929801b046906bf15018a79c`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 | **2** |
| 内联样式 | **1** |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\dist-static.json`。

## 3. Edge `file://` 实测

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

### 3.1 加载与资源

- 页面标题：`鸣潮伤害模拟器 · UI v2`
- 默认预设正常加载，总伤 `1,091,341`，直伤 `1,091,341.22`，效应 `0`
- `performance.getEntriesByType('resource')`：**0 条**
- HTTP(S) 资源请求：**0 条**
- DOM：`script[src]` **0**、`link[rel=stylesheet]` **0**、内联脚本 **2**、内联样式 **1**

### 3.2 添加事件行不产生伤害且保存可用

在默认 `plan_jin` 上通过真实事件编辑器添加 `lockOn` 事件：

| 指标 | 添加前 | 添加后 |
|---|---:|---:|
| 输出轴步数 | 48 | 49 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

事件行显示“不产生伤害 / 事件行 · 无命中”。点击“保存”后刷新，`ww-ui-v2-workspace/1` 中仍保留该事件，步数保持 49。

### 3.3 洛瑟菈默认模态、动态类型与 `modeSwitch`

- 切换主角色为洛瑟菈后，默认模态下拉包含 `霜渐 / 声骸`。
- 将第 1 步技能改为 `a11`：
  - `霜渐` 模态：行检查器显示 `技能类型 普攻`、`施放类型 普攻 / 声骸`。
  - 切到 `声骸` 模态：行检查器显示 `技能类型 声骸`、`施放类型 普攻 / 声骸`。
- 追加 `t=99` 的 `modeSwitch` 事件后，轴 **11 → 12 步**；总伤仍为 `38,308`，事件行零伤零命中。
- 保存并刷新后，默认模态 `声骸` 与 `modeSwitch` 事件均恢复。

### 3.4 千咲 `lockOn` 与导入导出

- 主角色切为千咲、共鸣链设为 1，添加 `lockOn` 事件并置于首次攻击之前。
- 事件行显示“不产生伤害 / 事件行 · 无命中”。
- 首次 `a01` 行检查器实测 `fixDmg=61,803`，Buff 状态包含“千咲1链·施加虚无绞痕时61803固定湮灭伤害”。
- 保存并刷新后，角色、链数、事件与总伤均恢复。
- 通过页面“导出方案”捕获 `ww-ui-v2-plan/1` JSON；删除事件后 **12 → 11 步**；再用页面“导入 JSON”恢复，事件、链数与总伤 `104,902` 均还原。

## 4. 改动边界与仓库状态

- 未修改原版引擎 `鸣潮伤害模拟器.html`、`data/`、`_scripts/`。
- 对上述受保护范围 **917 个文件**做跑前/跑后 SHA-256 与字节数对比：**0 项差异**。证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-remaining\protected-compare.json`。
- `ui-v2/dist/` 由 `ui-v2/.gitignore` 忽略，成品不进入提交。
- 未夹带长期未跟踪的 `_export/`、`ui-v2.zip`。
- 仓库无远程，未推送。

## 5. 交付与提交

- 正式成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-event-remaining-dist.md`
- 提交方式：仅显式路径提交本报告与 `_memory\WORKLOG.md`；提交哈希见本轮最终回执。
