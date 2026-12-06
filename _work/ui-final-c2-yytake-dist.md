# UI v2 最终离线 HTML 构建验收（穗穗 C2／秧秧虚湮消耗）

- 日期：2026-12-06
- 指定基线／验收前 HEAD：`0bd25ed2ae3acf19a6d0c31a88fd84465a9ea6fe`
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 专项、411 张轴卡导入对拍、离线外链审计与原版引擎／`data/`／`_scripts/` 哈希审计均满足要求。

## 1. 测试与构建

| 项目 | 结果 |
|---|---|
| ui-v2 全量测试 | **103 / 103 通过，0 失败，0 跳过，0 todo**；耗时 **8.5551s** |
| 轴卡对拍（Node/Vitest） | **411 张轴卡／3,740 条命中** |
| 正式构建 | `npm run build` exit **0**；Vite **6.4.6**；**111 modules**；**1.25s** |
| 构建产物 | `dist/index.html`，**2,647,021 B**（Vite 显示 2,647.02 kB），gzip **544.64 kB** |
| SHA256 | `c447ce3c70446808eeb671d5d9feb5a7768022bbd4f47bf1ba285b52e40f054f` |
| dist 文件 | 仅 `index.html` |
| 外链 JS / CSS | **0 / 0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |

测试日志出现 `WebSocket server error: Port 24678 is already in use`，为 Vite HMR 端口占用提示；测试进程 exit 0，103 项全部通过，无失败或跳过。

## 2. Edge `file://` 专项

浏览器：Edge（助手内嵌实例）。正式成品直接以 `file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html` 打开；页面标题为「鸣潮伤害模拟器 · UI v2」。正式 dist 未注入测试代码。仅隔离 C2 效应伤害路径与读取 `targetState`／`consumeLog` 时，使用 tmp 下的**同源夹具**（由正式 dist 复制，仅 2 处测试钩子替换；源 dist SHA256 不变）。

### 2.1 穗穗 C2 开关／效应伤害

正式 dist 导入 `穗穗.ssEffDmgOn@c3.json`／`穗穗.ssEffDmgOff@c3.json`：

| 读数 | On | Off |
|---|---:|---:|
| 总伤 | 12,107.986589150063 | 12,107.986589150063 |
| 直伤 | 9,200.898671412275 | 9,200.898671412275 |
| 效应 | 2,907.087917737789 | 2,907.087917737789 |
| C2 `ss_c2_cdm` | 有，`[1,31]`，`forChr=["夏空"]`，value 0.5 | 同左 |
| 风蚀上限 `sui_effcap_dyn` | `[14,29]` | `[1,16]` |
| t=20 行上限 Buff | 有 | 无 |

隔离夹具摘掉 C2「附加」规则，仅保留 `effectDamage` 路径，轴为 `穗穗 r1@0 → a14@1 → a11@2`：

| 读数 | `ssC2Src=1` | `ssC2Src=0` |
|---|---:|---:|
| C2 Buff | 1 条，`[1,31]`，`forChr=["穗穗"]`，value 0.5 | 0 条 |
| 效应伤害 | 395.6869665809769 | 395.6869665809769 |
| a11 直伤 | 116.14126299640105 | 113.37599482982007 |
| 触发拍 t=1 自带 C2 | 否 | 否 |
| 下一拍 t=2 带 C2 | 是 | 否 |

证明：`ssC2Src=0` 关闭新增「效应伤害／消耗虚湮」两源，但保留旧「附加」源；非 DOT 效应伤害按「触发后」时序生效，触发拍自身不吃、下一拍吃。

### 2.2 秧秧 `e01` 消耗 1 层虚湮＋穗穗穿透联动

正式 dist 导入 `秧秧·玄翎.yyTakeOn@c0.json`／`秧秧·玄翎.yyTakeOff@c0.json`：

| 读数 | On（`ssVoidPen=1`） | Off（`ssVoidPen=0`） |
|---|---:|---:|
| 总伤 | 37,378.53012081303 | 36,432.01888301695 |
| e01@4 伤害 | 3,422.0404506479545 | 2,924.8321860623555 |
| a01@5 伤害 | 3,092.331842480825 | 2,643.028869270339 |
| 防御穿透 Buff | `ss_shanhe_voidpen_def`，`[4,34]`，0.06 | 无 |
| 抗性穿透 Buff | `ss_shanhe_voidpen_res`，`[4,34]`，−0.12 | 无 |

隔离夹具读取真实 `targetState`，同一轴 `r1@0 → a04@1/@2/@3 → e01@4 → a01@5`：

- 有 `e01`：终态 `虚湮效应.stacks = 2`
- 无 `e01` 对照：终态 `虚湮效应.stacks = 3`
- 差值：**−1**，证明 `e01` 真实取走 1 层，不是清空。
- 穗穗 2 链＋`ssC2Src=1` 时，`e01` 消耗另开 `ss_c2_cdm [4,34]`、`forChr=["秧秧·玄翎"]`；`ssC2Src=0` 时无此 C2 Buff，穿透 Buff 仍在。

### 2.3 心 autoConsume

正式 dist 导入 `心.chilingOn@c0.json`／`心.chilingOff@c0.json`／`心.chilingStop@c0.json`：

| 卡片 | 自动飞阙 `r02` 时刻 | 笔数 |
|---|---|---:|
| `chilingOn` | 2、3、4、5、6 | 5 |
| `chilingOff` | 无 | 0 |
| `chilingStop` | 2、3、4 | 3 |

隔离夹具单次真实伤害臂（`z04@0.2 → 转相@1 → a01@1.5`）：

- 开启 autoConsume：`r02 = [2,3,4]`，`consumeLog = [{t:2,left:20},{t:3,left:19},{t:4,left:18}]`，终态 `chiling=18`；
- 摘掉 `DATA_STATES.心.autoConsume`：`r02=[]`、`consumeLog=[]`、`chiling=21`；
- 还原后与开启臂逐位一致。

证明：真实正伤害后开 3 秒窗，下一整秒起每秒至多消费 1 层；飞阙不续自己的窗；关闭声明即完全停止。

### 2.4 七类事件

正式 dist 通过真实「导入 JSON」通路导入七事件轴卡，Vue 轴行与结果行均为 7 行：

`damaged → revive → fieldEnter → modeSwitch → lockOn → switchTarget → down`

- 七行事件类型、角色、时刻、模态／目标／受击后血量／备注均完整保留；
- 七行 `direct=0`、`hitIndexes=[]`；
- 页面无错误提示；
- `switchTarget` 的 `target="怪物B"` 正常保留。

### 2.5 411 张轴卡导入对拍（Edge）

在正式 dist 中遍历 `_scripts/baseline/rotations/*.json` 全部 **411** 张轴卡，逐张走 Vue `workspace.importFile` 真实导入通路；每次导入后读取 `TopSummaryBar` 的 Vue 结果对象，对完整结果做键排序规范化后计算 FNV-1a 64 哈希，与 Node 侧 `importAxisCard + simulateAxis` 期望哈希逐张比较。

- 检查：**411 / 411**
- 失败：**0**
- 缺失／重复：**0**
- 结果：**全部逐位哈希一致**

## 3. 原版引擎／data／_scripts 哈希审计

验收前后对以下范围逐文件 SHA256＋字节数比对：

- `鸣潮伤害模拟器.html`
- `data/**`
- `_scripts/**`

结果：

| 项目 | 数值 |
|---|---:|
| 文件数 | **939** |
| 总字节数 | **25,377,698** |
| changed | **0** |
| missing | **0** |
| added | **0** |

`git diff --name-only 0bd25ed2ae3acf19a6d0c31a88fd84465a9ea6fe -- 鸣潮伤害模拟器.html data _scripts` 输出为空。

## 4. Git 与交付

- `ui-v2/dist/` 由 `ui-v2/.gitignore` 忽略，**不提交 dist**。
- 本轮无 ui-v2 源码修复；仅提交 `_memory/WORKLOG.md` 与本报告。
- 既有未跟踪 `_export/`、`ui-v2.zip` 不暂存、不夹带。
- **不推送**。
- 成品通过交付卡片登记，路径为 `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`。

## 5. 过程产物

- 全量测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\test-full.log`
- 构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\build.log`
- dist 静态审计：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\dist-static.json`
- 保护件哈希前／后：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\protected-pre.json`、`protected-post.json`
- Edge 411 卡数据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\edge-card-data.js`
- Edge 隔离夹具：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-final-c2-yytake-dist\edge-mechanism-fixture.html`
