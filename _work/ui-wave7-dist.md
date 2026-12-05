# wave7 新版 ui-v2 离线 HTML 构建报告

- 派发时间：2026-12-06 02:29
- 指定基线：`b276048f57b01703a350c61e04fcea5e1f534378`
- 实际开工 HEAD：`b276048f57b01703a350c61e04fcea5e1f534378`（与指定基线一致）
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 的 J-129／J-130／七类事件验证、离线静态检查及受保护文件哈希核对均通过。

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
duration_ms 8516.7861
```

其中“所有存量轴卡与原版回放对拍”覆盖 **394 张轴卡 / 3629 条命中**。事件行写回／复制／删除／排序、桌面与手机展示、模态筛选、方案保存及 JSON／轴卡导入导出均在本次全量中通过。

测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\test-full.log`。

> 环境备注：日志中出现 `WebSocket server error: Port 24678 is already in use`，为 Vite HMR 端口占用提示；测试进程退出码 0，102 项全部通过，无失败或跳过。

## 2. 正式构建与成品指纹

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：`111 modules transformed`，`built in 1.29s`，退出码 0。

| 指标 | 结果 |
|---|---:|
| 成品字节数 | **2,623,905 B** |
| SHA-256 | **`dc59da1f45628ad26134276a2e7100e1861db3ca79ee749732c1415e50534834`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |
| `dist` 文件 | 仅 `index.html` |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\dist-static.json`。

## 3. Edge `file://` 实测

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

基础检查均满足：

- `document.readyState=complete`；
- `performance.getEntriesByType('resource')` 为 **0 条**；
- DOM 中 `script[src]`、`link[rel=stylesheet]` 均为 **0**；
- 内联脚本 **2**、内联样式 **1**。

Edge 汇总证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\edge-summary.json`。

### 3.1 J-129：锁暝手写延1（切人后 0.2 秒）

载入探针轴：

```text
锁暝 r01@1 → 心 变1@2 → 锁暝 延1@2.2 → 心 a01@3..6
```

| 指标 | 手写延1臂 | 代施对照臂（删去手写延1） |
|---|---:|---:|
| 输出轴步数 | 7 | 6 |
| 总伤 | **20,420.502047** | **19,124.165353** |
| 直伤 | **20,420.502047** | **19,124.165353** |
| 雷痕 `r02` 道数 | **6** | **6** |
| `r02` 时刻 | **4 / 5 / 6 / 7 / 8 / 9 秒** | **4 / 5 / 6 / 7 / 8 / 9 秒** |
| 每道 `r02` 伤害 | **858.670056** | **858.670056** |

Edge 页面两臂均显示“**自动派生 0 笔 · 未确认 6 笔**”，并在轴上逐条显示 4–9 秒各 1 笔 `858.67`。两臂 `r02` 的时刻、伤害、`auto` 与 Buff 账本逐项相同；手写臂总伤较高仅来自手写 `延1` 自身的命中，不是雷痕重复派发。

> 观测边界：运行时插入的雷痕没有来源轴行归属，因此 UI 归入“来源未确认”。这是既有观测层边界；6 道伤害已真实计入总伤，且没有出现 12 道双派。

### 3.2 J-130：弗洛洛【指挥状态】

载入同轴对照：

```text
弗洛洛 a33@0.3 → 千咲 q@1 → 弗洛洛 a11@2
弗洛洛 6 链，fllCmdAt = 0.2（窗口臂）或 -1（旧口径臂）
```

| 指标 | 指挥状态窗口臂 | 旧口径臂 |
|---|---:|---:|
| 总伤 | **52,987.404830** | **70,684.057277** |
| 直伤 | **52,987.404830** | **70,684.057277** |
| `a33` 伤害 | **9,948.450344** | **13,927.830481** |
| `a11` 伤害 | **42,001.655161** | **55,304.007740** |
| `a11` 倍率显示 | **2,744.37%** | **2,599.90%** |
| `a11` 易伤系数 | **1** | **1.4** |

Edge 行检查器实测：

- 窗口臂 `a33` 命中 Buff 含“**弗洛洛6链·指挥状态(为登场角色)·湮灭伤害加成+60%**”，`dmgMult=1.72`、`vulnMult=1`；
- 旧口径臂 `a11` 仍吃“**弗洛洛6链·易伤+40.0%**”，`vulnMult=1.4`；
- 同轴窗口臂 `a11` 倍率比旧口径臂高 **144.47 个百分点（页面显示值）**，对应队友 `q` 在指挥状态内触发 1 层【余响】；窗口臂不再叠加旧口径 40% 易伤，所以总伤反而更低。

本构建验证的是 wave7 已落地的三件：24 秒窗口、漂浮不改变登场判定、队友声骸技能触发余响。赫卡忒本体伤害、“同名声骸仅可触发 1 次”和“攻击提升 120%”仍按 wave7 集成报告所列边界未建模，本成品不声称覆盖这些缺口。

### 3.3 七类轴级事件无回归

通过 Edge 中的真实“添加事件”编辑器依次加入：

```text
damaged / revive / fieldEnter / modeSwitch / lockOn / switchTarget / down
```

| 指标 | 添加前 | 添加后 |
|---|---:|---:|
| 输出轴步数 | 48 | 55 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

- 编辑器选项顺序与生产类型表逐项一致；
- 七条事件行均显示“**不产生伤害**”“**事件行 · 无命中**”；
- 自动保存后刷新页面，七条事件、备注与 55 步轴全部恢复，总伤不变；
- `switchTarget` 清空目标后提交：`required=true`、`validity.valueMissing=true`，浏览器提示“请填写此字段”，对话框保持打开，轴仍为 55 步，未写入无效事件。

### 3.4 离线资源与静态检查

Edge `file://` 下资源请求为 0；静态解析同样得到外链 JS/CSS 0、远程资源属性 0。成品只有 `dist/index.html`，可直接双击离线使用。

## 4. 受保护文件哈希与改动边界

对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **921 个文件**做跑前／跑后 SHA-256 与字节数对比：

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
git diff --exit-code b276048f57b01703a350c61e04fcea5e1f534378 -- '鸣潮伤害模拟器.html' data _scripts
```

退出码 0、无输出。证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\protected-pre.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\protected-post.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave7-final\protected-compare.json`

本轮未修改 ui-v2 源码、原版引擎、`data/` 或 `_scripts/`；仅构建被忽略的 `ui-v2/dist/index.html`，并提交本报告与 `_memory/WORKLOG.md`。未暂存或提交长期未跟踪的 `_export/`、`ui-v2.zip`，未推送。

## 5. 交付

- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-wave7-dist.md`
- 提交方式：仅显式路径提交 `_memory/WORKLOG.md` 与本报告；`dist` 按仓库忽略规则不入库。
- 推送状态：**未推送**。
