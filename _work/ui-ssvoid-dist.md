# ssvoid 新版 ui-v2 离线 HTML 构建报告

- 派发时间：2026-12-06 07:27
- 指定基线：`bd9e23de82d886792e4050ae943538abb10d07af`
- 实际开工 HEAD：`bd9e23de82d886792e4050ae943538abb10d07af`（与指定基线一致）
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 的穗穗效应伤害／烟岚／虚湮穿透、心 autoConsume、七类事件与四人轴卡导入、离线静态检查及 937 件受保护文件哈希核对均通过。

## 1. 上一会话未提交差异与导入修复

上一会话停在提交前，工作区有 4 个已修改文件。核对后确认其中 3 个 ui-v2 文件是必要修复，不是可选改动：

| 文件 | 修复内容 | 必要性 |
|---|---|---|
| `ui-v2/src/rotation/importAxisCard.js` | 不再拒绝第四名诊断参演角色；队伍槽仍只放前三名，但保留全部 `cardPanels` 与轴行；把轴卡 `axisIn` 保留为 `axisInputs`，并保留 `mateChains` | `穗穗.ssYanlanOn/Off` 是四人机制窗口卡，旧导入器直接报“超过三名参演角色”；旧实现还会丢掉 `ssYanlan` 开关 |
| `ui-v2/build/factorySource.js` | 安装轴卡面板后把 `mateChains` 应用到 `ECHO_CONFIG` | 丹瑾 `evcovLong` 等卡含队友链；只在测试期望侧应用会让 Vue 计算与原版不一致 |
| `ui-v2/tests/importAxisCard.test.js` | 原版对拍期望侧同步应用 `axisIn`／`mateChains`；新增四人卡、烟岚开关与队友链的定向断言 | 让对拍比较的是卡面真实输入，而不是导入后丢失字段的默认值 |

`_memory/WORKLOG.md` 的未提交内容是本任务认领行，本轮回填为完成状态。

## 2. ui-v2 全量测试

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
```

实测末行：

```text
tests 103
pass 103
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 8850.3533
```

其中“所有存量轴卡与原版回放对拍”覆盖 **409 张轴卡 / 3728 条命中**。相比上一会话的 102 项，本轮新增 1 项定向断言；409 张存量卡全部逐项对拍通过。

测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\test-full.log`。

> 环境备注：日志中出现 `WebSocket server error: Port 24678 is already in use`，为 Vite HMR 端口占用提示；测试进程退出码 0，103 项全部通过，无失败或跳过。

## 3. 正式构建与成品指纹

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：`111 modules transformed`，`built in 1.30s`，退出码 0。

| 指标 | 结果 |
|---|---:|
| 成品字节数 | **2,642,969 B** |
| SHA-256 | **`9ca8c4e3ef73a7c757a96a0275062910679ed526f86299781f829cd2a1385096`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |
| `dist` 文件 | 仅 `index.html` |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\dist-static.json`。

## 4. Edge `file://` 与 Vue 读数

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

基础检查：

- `performance.getEntriesByType('resource')` 为 **0 条**；
- DOM 中 `script[src]`、`link[rel=stylesheet]` 均为 **0**；
- 内联脚本 **2**、内联样式 **1**；
- 页面无 `.app-error`。

Edge 汇总证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\edge-summary.json`。

### 4.1 穗穗：造成异常效应伤害后上限 +3

使用同一探针轴，仅切换 `ssEffDmg=1/0`：

```text
穗穗 r1@0 → 夏空 e1@1 → 守岸人 a01@5/11/14/20
```

| 指标 | On（`ssEffDmg=1`） | Off（`ssEffDmg=0`） |
|---|---:|---:|
| 输出轴步数 | 6 | 6 |
| 页面总伤 | 4,346 | 4,346 |
| 第 6 步 `a01@20` 是否有“目标【风蚀效应】层数上限+3” | **是** | **否** |

两臂总伤相同是因为本探针只观察上限 Buff 的生产，不让效应层数跨过上限；关键判据是第 6 步行检查器中 `sui_effcap_dyn` 的有无。

### 4.2 穗穗：【烟岚】消耗者归属

使用同一探针轴，仅切换 `ssYanlan=0/-1`：

```text
穗穗 r1@0 → 赞妮 a01@0.2 → 菲比 z11@1 → 赞妮 a01@2
```

| 指标 | On（`ssYanlan=0`） | Off（`ssYanlan=-1`） |
|---|---:|---:|
| 输出轴步数 | 4 | 4 |
| 页面总伤 | 7,095 | 7,095 |
| 第 4 步赞妮 `a01@2` 是否有“穗穗·烟岚…攻击提升” | **是** | **否** |

行检查器 On 臂显示：“穗穗·烟岚：消耗效应者攻击+0.1%/超200%ER÷0.12(上限50%,6s) 角色享受”。Off 臂同一行无该 Buff。

### 4.3 心：autoConsume 与飞阙

使用无套装探针配装，On 臂含 `转相@1`，Off 臂删除该行：

| 指标 | On | Off |
|---|---:|---:|
| 输出轴步数 | 5 | 4 |
| 页面总伤 | 10,249 | 7,887 |
| 自动飞阙笔数 | **5** | **0** |
| 飞阙时刻 | **2 / 3 / 4 / 5 / 6 秒** | — |
| 单笔伤害 | **123.832425** | — |

Edge 轴上出现 5 条“来源未确认”派生命中，时刻为 2–6 秒；打开首条详情显示“来源未确认的自动命中 / 心 · 飞阙伤害 / 123.832425”。这是既有观测层对运行时插入命中的归属边界，伤害已真实计入总伤。Off 臂无任何派生命中。

### 4.4 七类轴级事件无回归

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

- 七条事件均显示“不产生伤害”“事件行 · 无命中”；
- 自动保存后刷新 `file://` 页面，55 步轴与七条事件完整恢复，总伤／直伤／效应不变；
- `switchTarget` 清空目标后提交：`required=true`、表单 `checkValidity()=false`，对话框保持打开，事件数仍为 7，未写入无效事件。

### 4.5 四人机制窗口轴卡导入

通过页面“导入 JSON”载入一张与真实 `穗穗.ssYanlanOn@c3` 同结构的最小四人卡：

- `cardPanels` **4 份**：穗穗／赞妮／菲比／守岸人；
- 界面队伍槽仍为 **3 人**：穗穗／赞妮／菲比；
- 第 5 步“守岸人 · a01”正常显示；
- 第 4 步赞妮 `a01@2` 正常显示烟岚 Buff；
- 无“超过三名参演角色”或恢复错误。

真实 409 张存量轴卡的全量对拍同时通过，四人卡不再被拒绝。

### 4.6 虚湮穿透：tmp 同字节引擎夹具三臂

生产数据当前没有虚湮消费者，因此在 `.jxai/tmp` 的 dist 副本中注入 C691 测试钩子：仅向同字节工厂追加一条 `write.targetClear:'虚湮效应'` 的真实消耗夹具，生产 `dist/index.html` 未改。

夹具：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\edge-void-fixture.html`

| 指标 | 结果 |
|---|---|
| 夹具字节数 | 2,645,348 B |
| 夹具 SHA-256 | `3af6f81cf7e79c2898e67a2623fa24d6f11240365c7ccda7678a66d31bb43210` |
| 三臂判定 | **`ok=true`** |
| On 总伤 | 2,109.880566 |
| Off 总伤 | 2,079.824091 |
| 不消耗负向臂 | 无 def／res Buff |
| On def Buff | `ss_shanhe_voidpen_def`，`zone=def`，`elemType=湮灭`，`value=0.06`，窗口 `[2,32]`，`forChr=["千咲"]` |
| On res Buff | `ss_shanhe_voidpen_res`，`zone=res`，`elemType=湮灭`，`value=-0.12`，窗口 `[2,32]`，`forChr=["千咲"]` |
| def／res 实例数 | **1 / 1** |
| 消耗当击 `千咲 e01@2` 增量 | **+15.54285843757296** |

Off 与不消耗臂均无两条虚湮穿透 Buff；On 臂只在消耗者千咲的湮灭命中上出现，穗穗冷凝命中不出现。

## 5. 受保护文件哈希与改动边界

对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **937 个文件**做跑前／跑后 SHA-256 与字节数对比：

```text
preCount 937
postCount 937
missing 0
added 0
changed 0
ok true
```

证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\protected-pre.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\protected-post.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-ssvoid-dist-final\protected-compare.json`

本轮只修改 ui-v2 导入／构建桥接与对应测试，以及 `_memory/WORKLOG.md` 和本报告；原版引擎、`data/`、`_scripts/` 0 变动。`ui-v2/dist/index.html` 由 `ui-v2/.gitignore` 的 `dist/` 规则忽略，按规则不提交。长期未跟踪的 `_export/`、`ui-v2.zip` 未暂存、未提交。未推送。

## 6. 交付

- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-ssvoid-dist.md`
- 提交路径：`_memory/WORKLOG.md`、`_work/ui-ssvoid-dist.md`、`ui-v2/src/rotation/importAxisCard.js`、`ui-v2/build/factorySource.js`、`ui-v2/tests/importAxisCard.test.js`
- `dist`：按忽略规则不入库，作为成品交付。
- 推送状态：**未推送**。
