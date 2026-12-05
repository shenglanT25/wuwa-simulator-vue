# ui-wave5 新版单文件离线 HTML 构建回执

- 日期：2026-12-05
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 派单基线：`0a8953eedf8e5b8c6be87e6fc0e8f4338080f60b`
- 实际构建 HEAD：`0a8953eedf8e5b8c6be87e6fc0e8f4338080f60b`
- 开工现场：HEAD 与派单一致；仅有长期未跟踪项 `_export/`、`ui-v2.zip`，本批未触碰。

## 1. 结论

| 项目 | 实测结果 |
|---|---|
| ui-v2 全量测试 | **89 / 89 通过，0 失败，0 跳过** |
| 全量轴卡对拍 | **373 张 / 3391 条命中**，逐项等于原版 |
| wave4 / wave5 定向桥接 | **12 张代表卡全部通过** |
| 正式构建 | `npm run build` exit **0**，107 modules，1.22s |
| 成品 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` |
| 成品大小 | **2,579,046 字节** |
| SHA-256 | `FC1885DE9D0DCCBE2489A9BCB5F0E67D601C0CADAFD1DB6A211C4C301AD771CA` |
| 外链 JS / CSS | **0 / 0** |
| 内联脚本 / 样式 | **2 / 1** |
| Edge `file://` | 加载、计算展示、装备文本、协同手填均通过 |
| 原版引擎 / `data/` / `_scripts/` | **898 件 SHA-256 跑前跑后 0 变动** |
| 提交范围 | 仅显式路径；不含 `_export/`、`ui-v2.zip`；`dist/` 按仓库忽略规则不入库 |

## 2. 桥接修复

首轮 `npm test` 并非陈旧 KPI，而是在生产引擎切片阶段被 `engineObservation.js` 主动拦截：

```text
原版观测锚点缺失或重复：nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet });
```

根因有两条，均为 wave4 / wave5 引擎结构变化后的 ui-v2 观测锚点未同步：

1. wave4 的 `TL.applyEffects` hooks 已新增 `onfieldChr: _hitOpts.onfieldChr`；旧锚点仍按无该字段的形态匹配。
2. wave5 已把光噪转换逻辑抽成独立 `TL.convertEffectNow`；旧桥接仍按“转换器内联在 `TL.applyEffects`”插桩，导致 `hooksExt` 作用域丢失。

本批只修改 ui-v2 观测切片，不改原版引擎、数据或 `_scripts/`：

- `ui-v2/build/blazeTraceSource.js`：更新 `onfieldChr` 锚点；给转换器显式传递 `hooksExt`，保留原版转换调用与返回值。
- `ui-v2/build/spectroTraceSource.js`：更新 `onfieldChr` 锚点；转换器增加 `_spectro` 观测参数；转换伤害变量按当前生产件 `dmg` 读取；命中内 `target` 光噪转换也记录同一份光噪轨迹。
- 未放宽任何行为断言，未修改机制判定或伤害公式。

## 3. 测试与陈旧期望

### 3.1 全量结果

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
npm test
```

最终原始末行：

```text
ℹ tests 89
ℹ suites 0
ℹ pass 89
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6711.6684
```

退出码：`0`。

日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\npm-test-final.txt`。

测试期内出现一条 Vite HMR `WebSocket server error: Port 24678 is already in use` 警告；测试仍为 89/89、0 跳过，未影响被测逻辑或构建。

### 3.2 仅重录 3 处陈旧 KPI

桥接修复后、重录前全量为 **86 / 89**；3 条失败全部是同一陈旧常量 `plan_zanfei = 2,288,638`，当前生产件实测为 **2,319,469**。按派单授权仅更新常量，未改行为断言：

| 文件 | 旧值 | 新值 |
|---|---:|---:|
| `ui-v2/tests/bridge.test.js` | 2288638 | 2319469 |
| `ui-v2/tests/followUps.test.js` | 2288638 | 2319469 |
| `ui-v2/tests/planStore.test.js` | 2288638 | 2319469 |

本批没有重录资源期望；资源、协同、装备文本等行为断言均保持原样。

### 3.3 wave4 / wave5 代表卡对拍

在全量 373 张轴卡对拍之外，另跑 12 张代表卡，逐项比较直伤、效应、总伤与归一化命中字段，全部通过：

| 代表卡 | 总伤 | 命中数 | 光噪记录 / 转化 |
|---|---:|---:|---:|
| `折枝@c6.json` | 374675.29755125934 | 39 | 0 / 0 |
| `绯雪.fxOnfield@c0.json` | 35225.324769149 | 3 | 0 / 0 |
| `绯雪.fxNotOnfield@c0.json` | 88864.5916858885 | 3 | 0 / 0 |
| `漂泊者-导电@c6.json` | 192843.96723778234 | 8 | 0 / 0 |
| `达妮娅@c6.json` | 987910.8542919217 | 28 | 0 / 0 |
| `清宵.json` | 292230.4417227063 | 4 | 0 / 0 |
| `丽贝卡@c6.json` | 429953.0732761902 | 17 | 0 / 0 |
| `千咲.json` | 108172.6787174363 | 4 | 0 / 0 |
| `菲比.c1zanni@c1.json` | 66015.28462700143 | 4 | 1 / 1 |
| `洛瑟菈.xlRitualNext@c0.json` | 42499.15221819424 | 6 | 0 / 0 |
| `赞妮@c6.json` | 609861.1297895341 | 7 | 0 / 0 |
| `plan_zanfei_50s_ref.json` | 5495161.128194629 | 139 | 21 / 21 |

探针：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\wave45-bridge-probe.mjs`。

原始结果：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\wave45-bridge-probe.txt`。

### 3.4 基线保护

开工对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **898 件**记录 SHA-256；收尾复核：

```text
BASELINE_FILES=898 CHANGED=0
```

清单：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\baseline-hashes.json`。

复核：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\baseline-recheck.json`。

## 4. 正式构建与离线检查

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
npm run build
```

构建末行：

```text
dist/index.html  2,579.05 kB │ gzip: 523.24 kB
✓ built in 1.22s
```

退出码：`0`。日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\npm-build.txt`。

静态解析成品：

- `script[src]`：0。
- `link[rel=stylesheet]`：0。
- 内联 `<script>`：2；内联 `<style>`：1。
- UTF-8 全文件读取成功。

审计结果：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave5\dist-static.json`。

## 5. Edge `file://` 真浏览器验收

打开地址：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

实测：

- 页面标题：`鸣潮伤害模拟器 · UI v2`。
- 默认今折守总伤显示 **1,091,341**。
- 切换赞菲光后总伤显示 **2,319,469**，输出轴 **67 步**，直伤 2,300,611.1、效应 18,857.75。
- `performance.getEntriesByType('resource')` 为 **0 条**，无外部 HTTP(S) 资源请求。
- 装备文本：实际打开赞妮对话框，渲染武器「焰光裁定」、套装「此间永驻之光」2/5 件效果、首位声骸「梦魇·哀声鸷」原文。
- 协同手填：切换至坎特蕾拉并追加 `a23`，行检查器显示「协同单段倍率（%）」，默认 `14.54 / 14.54 / 14.54`；手填 `20` 并应用后变为 `20 / 20 / 20`，非协同本体倍率仍为 `258.48%`，总伤由 53,411 变为 53,835。

## 6. 提交与交付

实现提交：`a6644bfbd45b6baf7e039f398a1bd3eeb77faa9b`（`fix(ui-v2): bridge wave4 onfield and wave5 converter observations`）。

显式提交路径：

```text
_memory/WORKLOG.md
ui-v2/build/blazeTraceSource.js
ui-v2/build/spectroTraceSource.js
ui-v2/tests/bridge.test.js
ui-v2/tests/followUps.test.js
ui-v2/tests/planStore.test.js
_work/ui-wave5-dist.md
```

不提交：

- `ui-v2/dist/index.html`：仓库 `dist/` 忽略规则；成品通过交付卡片提供。
- `_export/`、`ui-v2.zip`：长期未跟踪项，未触碰、未暂存。
- `.jxai/tmp/`：测试日志与探针，仅作本地证据。

仓库无远程，本批未推送。
