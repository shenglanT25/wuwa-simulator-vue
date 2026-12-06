# UI v2 最终离线 HTML 构建验收（含 DOT 逐角色归属账）

- 日期：2026-12-06
- 指定基线／开工 HEAD：`2ad660adab90941b9c7bc1caddff5226c2f5829f`
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 专项、411 张轴卡导入对拍、离线外链审计与原版引擎／`data/`／`_scripts/` 哈希审计均满足要求。

## 1. 必要的 UI 桥接修复

首轮 `npm test` 在加载阶段失败，真实错误为：

```text
Error: 原版观测锚点缺失或重复：var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap);
```

根因：C694 为 `stackAdd` 增加逐角色归属参数，生产件调用已变为：

```js
var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap, null, String(ev.chr || ""));
```

`ui-v2/build/spectroTraceSource.js` 仍锁定旧签名，导致光噪观测桥接无法生成。本轮只更新这一处构建期锚点，**未改原版引擎、`data/`、`_scripts/` 或测试判据**。修复后全量测试复绿。

## 2. 测试与构建

| 项目 | 结果 |
|---|---|
| ui-v2 全量测试 | **103 / 103 通过，0 失败，0 跳过，0 todo**；耗时 **8.6403s** |
| 轴卡对拍（Node） | **411 张轴卡** |
| 正式构建 | `npm run build` exit **0**；Vite **6.4.6**；**111 modules**；**1.27s** |
| 构建产物 | `dist/index.html`，**2,649,436 B**（Vite 显示 2,649.44 kB），gzip **545.56 kB** |
| SHA256 | `048a584f46d7b73b9b404c48f8224a7f82d1891cffdd8c15f82a148e5a0ff9cd` |
| dist 文件 | 仅 `index.html` |
| 外链 JS / CSS | **0 / 0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |

测试日志仍出现 `WebSocket server error: Port 24678 is already in use`，为 Vite HMR 端口占用提示；测试进程 exit 0，103 项全部通过，无失败或跳过。

## 3. Edge `file://` 专项

浏览器：Edge（助手内嵌实例）。正式成品直接以 `file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html` 打开；页面标题为「鸣潮伤害模拟器 · UI v2」。正式 dist **未注入测试代码**（`globalThis.__edgeApi` 不存在）。仅读取 `targetState`／`consumeLog`／`mech` 和隔离 C2 附加规则时，使用 tmp 下的同源夹具；夹具由正式 dist 复制，仅 2 处测试钩子替换，源 dist SHA256 不变。

### 3.1 正式 dist 的 Vue 读数

| 卡片 | 总伤 | 直伤 | 效应 | 关键读数 |
|---|---:|---:|---:|---|
| `穗穗.ssEffDmgOn@c3` | 12,107.986589 | 9,200.898671 | 2,907.087918 | C2 `[14,44]`、`forChr=["夏空"]`；上限窗 `[14,29]` |
| `穗穗.ssEffDmgOff@c3` | 12,107.986589 | 9,200.898671 | 2,907.087918 | C2 `[14,44]`、`forChr=["夏空"]`；上限窗 `[1,16]` |
| `秧秧·玄翎.yyTakeOn@c0` | 37,378.530121 | — | 0 | e01 **3,422.040451**；防御/抗性穿透窗均 `[4,34]` |
| `秧秧·玄翎.yyTakeOff@c0` | 36,432.018883 | — | 0 | e01 **2,924.832186**；无穿透 Buff |
| `心.chilingOn@c0` | 55,704.608813 | 53,961.551199 | 1,743.057614 | 自动飞阙 **2/3/4/5/6 秒**，单笔 **791.996192** |
| `心.chilingOff@c0` | 50,001.570240 | — | 0 | 自动飞阙 **0 笔** |
| `心.chilingStop@c0` | 45,541.499791 | — | 0 | 自动飞阙 **2/3/4 秒**，共 3 笔 |

### 3.2 穗穗 C2：完整规则与隔离效应伤害路

完整规则轴 `穗穗 r1@0 → a14@1 → a11@2`：

- `ssC2Src=1/0` 均保留旧「附加」源：C2 **1 条 `[1,31]`**、`forChr=["穗穗"]`、value 0.5；
- a11 **116.141263**；触发拍 t=1 不自带 C2，下一拍 t=2 才吃。

隔离夹具摘掉 C2「附加」规则，仅保留 `effectDamage` 路：

| 读数 | `ssC2Src=1` | `ssC2Src=0` |
|---|---:|---:|
| C2 Buff | 1 条 `[1,31]` | 0 条 |
| 效应伤害 | 395.686967 | 395.686967 |
| a11 直伤 | 116.141263 | 113.375995 |
| 触发拍 t=1 自带 C2 | 否 | 否 |
| 下一拍 t=2 带 C2 | 是 | 否 |

### 3.3 DOT 单来源归夏空／多来源不触发

同一中性配装、同一观测时刻表，仅改变风蚀来源数：

| 读数 | 单来源（夏空 e1） | 多来源（夏空 e1＋卡提希娅 e01） |
|---|---:|---:|
| 风蚀跳伤时刻 | 4/7/10/13/16 | 4/7/10/13/16 |
| 每跳伤害 | 726.771979 | 3,633.859897（3 层） |
| C2 末窗 | **`[16,46]`** | **`[2,32]`** |
| C2 `forChr` | **`["夏空"]`** | `["卡提希娅"]`（来自 t=2 附加，非 DOT） |
| DOT 是否刷新 C2 | **是** | **否** |

证明：单来源 DOT 的归属正确落到施加者夏空，并逐跳刷新 C2；多来源叠层时 DOT 不触发 C2，窗口只保留最后一次附加产生的 `[2,32]`。

### 3.4 秧秧 take：真实消耗 1 层

隔离夹具轴 `穗穗 r1@0 → 秧秧 a04@1/@2/@3 → e01@4 → a01@5`：

| 读数 | `ssVoidPen=1` | `ssVoidPen=0` | 无 e01 对照 |
|---|---:|---:|---:|
| 终态虚湮层数 | **2** | **2** | **3** |
| e01 伤害 | 310.359353 | 265.265428 | — |
| a01 伤害 | 170.712763 | 145.908908 | 159.736446 |
| 防御穿透窗 | `[4,34]` | 无 | 无 |
| 抗性穿透窗 | `[4,34]` | 无 | 无 |

`e01` 使虚湮从 3 层变 2 层，差值 **−1**，证明是真实取走 1 层而非清空。穗穗 2 链、`ssC2Src=1` 时，消耗另开 C2 `[4,34]`、`forChr=["秧秧·玄翎"]`；`ssC2Src=0` 时无此 C2 Buff，穿透 Buff 仍在。

### 3.5 心 autoConsume

隔离夹具单次真实伤害臂 `心 z04@0.2 → 转相@1 → a01@1.5`：

| 读数 | 开启 autoConsume | 摘除 autoConsume |
|---|---:|---:|
| 自动飞阙 `r02` | 2/3/4 秒 | 无 |
| 单笔伤害 | 123.832425 | — |
| `consumeLog` | `20/19/18` 层 | 空 |
| 终态 `chiling` | **18** | **21** |

证明：真实正伤害后开 3 秒窗，下一整秒起每秒至多消费 1 层；关闭声明即完全停止。

### 3.6 七类事件

正式 dist 通过真实 `workspace.importFile` 导入七事件轴卡：

`damaged → revive → fieldEnter → modeSwitch → lockOn → switchTarget → down`

- Vue 轴行与结果行均为 **7 行**，类型、角色、时刻、模态／目标／受击后血量／备注完整保留；
- 七行 `direct=0`、`hitIndexes=[]`；
- 总伤／直伤／效应／命中数均 **0/0/0/0**；
- 页面无错误提示；`modeSwitch="声骸"`、`switchTarget="怪物B"` 正常保留。

### 3.7 411 张轴卡导入对拍（正式 dist）

在正式 dist 中遍历 `_scripts/baseline/rotations/*.json` 全部 **411** 张轴卡，逐张走 Vue `workspace.importFile` 真实导入通路；每次导入后读取 `TopSummaryBar` 的 Vue 结果对象，对完整结果做键排序规范化后计算 FNV-1a 64 哈希，与 Node 侧 `importAxisCard + simulateAxis` 期望哈希逐张比较。

- 检查：**411 / 411**
- 失败：**0**
- 缺失／重复：**0**
- 结果：**全部逐位哈希一致**

## 4. 原版引擎／data／_scripts 哈希审计

验收前后对以下范围逐文件 SHA256＋字节数比对：

- `鸣潮伤害模拟器.html`
- `data/**`
- `_scripts/**`

结果：

| 项目 | 数值 |
|---|---:|
| 文件数 | **939** |
| 总字节数 | **25,415,784** |
| changed | **0** |
| missing | **0** |
| added | **0** |

`git diff --name-only -- 鸣潮伤害模拟器.html data _scripts` 输出为空。

## 5. Git 与交付

- 本批唯一源码修复：`ui-v2/build/spectroTraceSource.js` 的 `stackAdd` 观测锚点跟到 C694 新签名。
- `ui-v2/dist/` 由 `ui-v2/.gitignore` 忽略，**不提交 dist**。
- 提交仅含显式路径：`ui-v2/build/spectroTraceSource.js`、`_memory/WORKLOG.md`、`_work/ui-final-dotowner-dist.md`。
- 既有未跟踪 `_export/`、`ui-v2.zip` 不暂存、不夹带。
- **不推送**。
- 成品通过交付卡片登记，路径为 `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`。
- 最终 HEAD 以本轮提交回执为准；本报告随交付提交入库。

## 6. 过程产物

- 全量测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\test-full.log`
- 构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\build.log`
- dist 静态审计：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\dist-static.json`
- 保护件哈希前／后：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\protected-pre.json`、`protected-post.json`
- 保护件比较：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\protected-comparison.json`
- Edge 411 卡数据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\edge-card-data.js`
- Edge 隔离夹具：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\edge-mechanism-fixture.html`
- Edge 结果摘要：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-dotowner-dist\edge-results.json`
