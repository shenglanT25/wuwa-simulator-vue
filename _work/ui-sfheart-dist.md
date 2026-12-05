# sfheart 新版 ui-v2 离线 HTML 构建报告

- 派发时间：2026-12-06 04:18
- 指定基线：`ffb06d057556cfd4ff6c03d4cf9ebe547e025698`
- 实际开工 HEAD：`ffb06d057556cfd4ff6c03d4cf9ebe547e025698`（与指定基线一致）
- 构建目录：`C:\002START\鸣潮伤害模拟器2\ui-v2`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 外部 Wiki JSON：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 的穗穗山河水境与心敕令专项、七类事件回归、离线静态检查及受保护文件哈希核对均通过。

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
duration_ms 10393.0718
```

其中“所有存量轴卡与原版回放对拍”覆盖 **405 张轴卡 / 3706 条命中**。本批新增的穗穗 4 张山河水境卡与心 7 张敕令卡均包含在存量轴卡对拍中；事件写回、复制、删除、排序、方案保存及 JSON／轴卡导入导出同时通过。

测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\test-full.log`。

> 环境备注：日志中出现 `WebSocket server error: Port 24678 is already in use`，为 Vite HMR 端口占用提示；测试进程退出码 0，102 项全部通过，无失败或跳过。

## 2. 正式构建与成品指纹

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

实测：`111 modules transformed`，`built in 1.26s`，退出码 0。

| 指标 | 结果 |
|---|---:|
| 成品字节数 | **2,632,076 B** |
| SHA-256 | **`3c631d40e7a193c1044eaacf7cb4b0833db6d96c8c81450e0e5ada35294736af`** |
| 外链 JS | **0** |
| 外链 CSS | **0** |
| 内联脚本 / 样式 | **2 / 1** |
| 远程资源属性 | **0** |
| `dist` 文件 | 仅 `index.html` |

构建日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\build.log`。
静态检查：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\dist-static.json`。

## 3. Edge `file://` 实测

使用本机 Edge 直接打开：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

基础检查：

- `document.readyState=complete`；
- `performance.getEntriesByType('resource')` 为 **0 条**；
- DOM 中 `script[src]`、`link[rel=stylesheet]` 均为 **0**；
- 内联脚本 **2**、内联样式 **1**；
- 页面 `.app-error` 为空。

Edge 汇总证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\edge-summary.json`。

### 3.1 穗穗【山河水境】On / Off / Expire / Refresh

四张卡均通过页面“导入 JSON”真实载入，读数如下。表中“总伤”为页面总伤害，“直伤”与“效应”为页面分项。

| 卡 | 步数 | 总伤 | 直伤 | 效应 | 关键时间点 |
|---|---:|---:|---:|---:|---|
| `穗穗.ssFieldOn@c3` | 4 | **5,739** | **5,342.96** | 395.69 | `r1@0 → a14@1 → a11@2 → a12@3` |
| `穗穗.ssFieldOff@c3` | 3 | **5,295** | **4,899.15** | 395.69 | `a14@1 → a11@2 → a12@3` |
| `穗穗.ssFieldExpire@c3` | 3 | **3,384** | **2,988.61** | 395.69 | `r1@0 → a14@30 → a11@30.5` |
| `穗穗.ssFieldRefresh@c3` | 4 | **3,384** | **2,988.61** | 395.69 | `r1@0 → r1@20 → a14@45 → a11@45.5` |

行检查器实测：

- **On**：第 3 步 `a11@2` 直伤 **1,158.599665**，Buff 含“穗穗2链·触发异常效应者爆伤+50%(30s)”与“穗穗·山河水境：目标【霜渐效应】层数上限+3(15s)”。
- **Off**：第 2 步 `a11@2` 直伤 **1,012.226173**，上述两条 Buff 均不存在。
- **Expire**：第 3 步 `a11@30.5` 仍有上述两条 Buff，目标状态截止 **45 秒**，验证 `r1@0` 的 30 秒场地在 `t=30` 含等生效、`a14@30` 后继续生产 C2 与上限效果。
- **Refresh**：第 4 步 `a11@45.5` 仍有上述两条 Buff，目标状态截止 **60 秒**，验证 `r1@20` 把场地窗口刷新为 `[20,50]`。

### 3.2 心【敕令】自动消费、飞阙、停机与普通 Buff

七张卡均通过页面真实载入。运行时插入的飞阙在现有 UI 观测层归入“来源未确认”，但伤害真实计入总伤；本批不把该观测边界误报成漏算。

| 卡 | 步数 | 总伤 | 直伤 | 效应 | 飞阙读数 |
|---|---:|---:|---:|---:|---|
| `心.chilingOn@c0` | 5 | **55,705** | **53,961.55** | 1,743.06 | 5 笔，`t=2/3/4/5/6` |
| `心.chilingOff@c0` | 4 | **50,002** | **50,001.57** | 0 | 0 笔 |
| `心.chilingStop@c0` | 3 | **45,541** | **45,541.50** | 0 | 3 笔，`t=2/3/4` |
| `心.chilingDown@c0` | 5 | **48,168** | **48,167.53** | 0 | 2 笔，`t=2/3`；`down@3` 后 `t=4` 整行消失 |
| `心.chilingExpire@c0` | 6 | **57,380** | **57,379.58** | 0 | 5 笔，`t=21/22/23/45/46` |
| `心.chilingNoSelf@c0` | 5 | **42,123** | **42,123.47** | 0 | 0 笔自动飞阙；3 行手写 `r02` |
| `心.chilingDense@c0` | 5 | **53,170** | **53,169.56** | 0 | 4 笔，`t=2/3/4/5`；同秒多段只消费 1 次 |

飞阙与普通 Buff 的交叉证据：

- Edge 自动飞阙拆解显示单笔精确伤害 **791.996192**。
- `chilingNoSelf` 手写 `r02` 行检查器显示同一技能单笔精确伤害 **791.996192**，并列出 **4 条命中记录**；Buff 状态包含武器导电增伤、武器技能加深、武器电磁易伤等普通增益条目。
- 全量 `test-engine` 的 **C688 ⑧** 进一步对拍“自动消费飞阙 vs 手写飞阙”：整行数组逐位相同，`coop=true`、`auto=false`，且 `buffIds` 含 `gtgzzq_p5a`。这验证飞阙不是只触发协同特效的轻量命中，而是会正常触发普通 Buff 的真实命中。

### 3.3 七类轴级事件无回归

在默认 `plan_jin` 上通过真实事件编辑器依次加入：

```text
damaged / revive / fieldEnter / modeSwitch / lockOn / switchTarget / down
```

| 指标 | 添加前 | 添加后 |
|---|---:|---:|
| 输出轴步数 | 48 | 55 |
| 总伤 | 1,091,341 | 1,091,341 |
| 直伤 | 1,091,341.22 | 1,091,341.22 |
| 效应 | 0 | 0 |

- 七条事件均写入 `ww-ui-v2-workspace/1`，字段含 `t/chr/event/mode/note`，`switchTarget` 另含 `target:"B"`，`damaged` 另含 `hpAfter:50`。
- 刷新 `file://` 页面后，55 步轴与七条事件完整恢复，总伤／直伤／效应不变。
- `switchTarget` 清空目标后提交：`required=true`、`validity.valueMissing=true`，浏览器提示“请填写此字段”，对话框保持打开，轴仍为 55 步，未写入无效事件。

## 4. 受保护文件哈希与改动边界

对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **933 个文件**做跑前／跑后 SHA-256 与字节数对比：

```text
preCount 933
postCount 933
missing 0
changed 0
added 0
ok true
```

同时执行：

```powershell
git diff --exit-code ffb06d057556cfd4ff6c03d4cf9ebe547e025698 -- '鸣潮伤害模拟器.html' data _scripts
```

退出码 0、无输出。`ui-v2/dist/index.html` 由 `ui-v2/.gitignore` 的 `dist/` 规则忽略。

证据：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\protected-pre.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\protected-post.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-sfheart-dist\protected-compare.json`

本轮未修改 ui-v2 源码、原版引擎、`data/` 或 `_scripts/`；仅构建被忽略的 `ui-v2/dist/index.html`，并提交本报告与 `_memory/WORKLOG.md`。未暂存或提交长期未跟踪的 `_export/`、`ui-v2.zip`，未推送。

## 5. 交付

- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 本报告：`C:\002START\鸣潮伤害模拟器2\_work\ui-sfheart-dist.md`
- 提交方式：仅显式路径提交 `_memory/WORKLOG.md` 与本报告；`dist` 按仓库忽略规则不入库。
- 推送状态：**未推送**。
- 既有边界不变：飞阙 `r02` 倍率 11.37 / 20.74 的口径差仍按 sfheart 集成报告另立待办，本构建未改生产件。
