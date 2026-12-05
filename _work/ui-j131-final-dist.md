# J-131 最终新版 ui-v2 离线 HTML 构建报告

- 派发时间：2026-12-06 01:20
- 指定基线：`d7024cfc2be08c2d1363e985ca5185d09808e7d5`
- 实际开工 HEAD：`d369064c18c7776f575939be8f7419214dcf7f4e`（相对指定基线仅 5 个 Markdown 文档变化；原版引擎、`data/`、`_scripts/` 差异为 0）
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 七类事件与 J-131 相关回归、引擎精确探针、离线静态检查及受保护文件哈希核对均通过。

## 1. ui-v2 全量测试

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
```

实测末行：

```text
tests 102
pass 102
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 8631.0277
```

其中“所有存量轴卡与原版回放对拍”覆盖 **394 张轴卡 / 3629 条命中**。事件行写回/复制/删除/排序、桌面与手机展示、模态筛选、方案保存及 JSON/轴卡导入导出均在本次全量中通过。

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\test-full.log`。

## 2. 正式构建与成品指纹

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：`111 modules transformed`，`built in 1.36s`，退出码 0。

| 指标 | 结果 |
|---|---:|
| 成品字节数 | **2,618,511 B** |
| SHA-256 | **`361c925df142f3a63cb7e5f9efd2ef9fef8592299942bcee3c9c90726c7daafa`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |
| `dist` 文件 | 仅 `index.html` |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\dist-static.json`。

## 3. Edge `file://` 实测

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

各场景均满足：

- `document.readyState=complete`；
- `performance.getEntriesByType('resource')` 为 **0 条**；
- DOM 中 `script[src]`、`link[rel=stylesheet]` 均为 **0**；
- 内联脚本 **2**、内联样式 **1**。

### 3.1 七类轴级事件

通过真实事件编辑器依次添加：

```text
damaged / revive / fieldEnter / modeSwitch / lockOn / switchTarget / down
```

| 指标 | 添加前 | 添加后 |
|---|---:|---:|
| 输出轴步数 | 48 | 55 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

七类选项顺序与生产类型表逐项一致；事件行显示“不产生伤害”“事件行 · 无命中”。点击保存并刷新后，七条事件及备注全部从 `ww-ui-v2-workspace/1` 恢复，总伤不变。

### 3.2 J-131 清宵 `down → revive` 边界

载入 `清宵.j131Boundary@c0`：

| 指标 | 实测 |
|---|---:|
| 轴行 | 4（`down` / `revive` / `z01` / `a11`） |
| 总伤 | **45,186** |
| 直伤 | **45,185.93** |
| 效应 | 0 |
| `z01` | **26,065.78** |
| `a11` | **19,120.15** |

两条事件行均零伤零命中。打开第 4 步行检查器：Buff 列表**无【凝识】**，命中状态为**心识锁定 3 层**，`deepMult=1.21`，与 J-131 修复后的边界口径一致。

### 3.3 模态筛选

载入“心：电磁 → 同奏”三行探针：

| 轴行 | 当前模态 | 变奏候选 |
|---|---|---|
| 第 1 步 `变1` | 电磁 | 含 `变1/变4`，不含 `变2/变3/变5/变6` |
| 第 2 步 `modeSwitch` | 同奏 | 事件行零伤零命中 |
| 第 3 步 `变2` | 同奏 | 含 `变2/变3/变5/变6`，不含 `变1/变4` |

行标签分别显示“模态 · 电磁”“模态 · 同奏”；总伤 **6,012**。

### 3.4 穗穗治疗与 On/Off 成对轴

| 场景 | 行数 | 直伤 | 效应 | 总伤 |
|---|---:|---:|---:|---:|
| `穗穗.ssCsOn@c0` | 4 | **48,235.09** | 395.69 | **48,631** |
| `穗穗.ssCsOff@c0` | 3 | **47,725.98** | 395.69 | **48,122** |
| 差值 | +1 事件行 | **+509.11** | 0 | **+509.11** |

On 轴包含 `damaged` 与 `fieldEnter` 两条事件，均零伤零命中。引擎探针实测 On：`healTotal.穗穗=5861.688440832`、`healJumps.穗穗=11`；Off 的 `healTotal` 为空。HP 日志为 `千咲 10000 → 5000 / 10000`。

### 3.5 `switchTarget`

在默认轴追加 `t=99, event=switchTarget, target=B`：

- 事件行显示“切换目标 · 目标 B”“不产生伤害”“事件行 · 无命中”；
- 总伤仍为 **1,091,341**，直伤 **1,091,341.22**，效应 **0**；
- 编辑该事件并清空目标后，原生必填校验生效（`required=true`、`validity.valueMissing=true`），对话框保持打开，未写入无效事件。

引擎多怪探针：队列 A→B 后 `idx 0→1`，`via=event` 切换 1 次、清目标状态 1 次，集谐层 `3→0`，偏谐槽清理记录 `hgFrom=90`；单怪探针记 `switchMiss.reason=single`，不切换、不清状态。

### 3.6 HP 无回归

在默认轴将 `hpInit/hpCap` 设为 `25/200`，追加 `damaged hpAfter=50`：

| 指标 | 事件前 | 事件后 |
|---|---:|---:|
| 输出轴步数 | 48 | 49 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

引擎实测 HP 为 `now=50 / max=200 / pct=0.25`，`__HP_LOG` 为 `from=25 → to=50 / max=200 / wrote=true`。

## 4. 引擎精确探针

探针直接装载当前生产引擎与真实轴卡，结果文件：
`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\engine-probe.json`。

| 项目 | 实测 |
|---|---|
| 引擎事件类型 | `damaged / revive / fieldEnter / modeSwitch / lockOn / switchTarget / down` |
| J-131 累计 | **45185.93134072595** |
| J-131 命中 | `z01=26065.781629561585`、`a11=19120.149711164362` |
| J-131 清宵状态 | `ningshi=0`、`downed=0`、`ningshiUntil=30` |
| 穗穗 On/Off 直伤差 | **509.11135258121067** |
| 穗穗 On 治疗 | **5861.688440832 / 11 跳** |
| HP 探针 | `50 / 200 / 0.25`，日志 `25→50` |
| `switchTarget` 多怪 | `idx=1`、切换 1、清理 1、`jx=0`、清理前 `hg=90` |
| `switchTarget` 单怪 | `reason=single`、切换 0、清理 0、`jx=3`、`hg=90` |

## 5. 受保护文件哈希与改动边界

对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **921 个文件**做跑前/跑后 SHA-256 与字节数对比：

```text
preCount 921
postCount 921
missing 0
changed 0
added 0
ok true
```

同时执行：

```powershell
git diff --exit-code d7024cfc2be08c2d1363e985ca5185d09808e7d5..HEAD -- '鸣潮伤害模拟器.html' data _scripts
```

退出码 0、无输出。证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\protected-pre.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-j131-final\protected-post.json`

本轮未修改 ui-v2 源码、原版引擎、`data/` 或 `_scripts/`；仅构建被忽略的 `ui-v2/dist/index.html`，并提交本报告与 `_memory/WORKLOG.md`。未暂存或提交长期未跟踪的 `_export/`、`ui-v2.zip`，未推送。

## 6. 交付

- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-j131-final-dist.md`
- 提交方式：仅显式路径提交 `_memory/WORKLOG.md` 与本报告；`dist` 按仓库忽略规则不入库。
