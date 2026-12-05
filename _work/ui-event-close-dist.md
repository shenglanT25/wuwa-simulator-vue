# 事件体系七类收尾 · 最终离线 HTML 验收报告

- 日期：2026-12-06
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 基线 HEAD：`3c6541da7fe9b5349915d68f0a99df8eb6ca2963`
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 结论：**通过**。ui-v2 全量测试、正式构建、Edge `file://` 专项、外链检查与原版引擎/data/_scripts 哈希复核均无回归。

## 1. 交付读数

| 项目 | 实测结果 |
|---|---|
| ui-v2 全量测试 | **102 / 102 通过**；失败 0、跳过 0、取消 0 |
| 存量轴卡对拍 | **393 张 / 3,627 条命中** |
| 测试耗时 | 8,407.3864 ms |
| 正式构建 | exit 0；Vite 6.4.6；111 modules；1.27 s |
| dist 大小 | **2,618,286 B**（约 2.50 MiB；构建显示 2,618.29 kB / gzip 535.22 kB） |
| dist SHA-256 | **`58b8b3d8dc4fdd6ef65d5f0fb6bb7a487b0dd6e33e9d33afba7d644c7f3e3dc6`** |
| 外链 JS / CSS | **0 / 0** |
| 内联脚本 / 样式 | 2 / 1 |
| 远程资源属性 | 0 |
| Edge `file://` 资源请求 | **0**（`performance.getEntriesByType('resource')` 为空） |
| 原版引擎/data/_scripts | **910 件，缺失 0，变化 0** |
| 聚合 SHA-256（跑前=跑后） | **`e2d54645b6f727cdebadc491e5f373a01c9d00f586360dafcf4a307a8d8f1a5d`** |

## 2. 测试与构建

外部 Wiki 武器 JSON 使用：`C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`。

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm test
npm run build
```

全量测试末行：

```text
tests 102
pass 102
fail 0
cancelled 0
skipped 0
todo 0
```

测试日志中的 `WebSocket server error: Port 24678 is already in use` 为测试环境 HMR 端口提示；相关测试仍全部通过，无失败项。

构建日志末行：

```text
dist/index.html  2,618.29 kB │ gzip: 535.22 kB
built in 1.27s
```

## 3. 离线单文件静态检查

对 `ui-v2\dist\index.html` 的检查结果：

| 检查 | 结果 |
|---|---|
| `<script src>` | 0 |
| `<link rel="stylesheet" href>` | 0 |
| 内联 `<script>` | 2 |
| 内联 `<style>` | 1 |
| `http://` / `https://` 资源属性 | 0 |
| 远程 URL 清单 | 空 |

成品不依赖运行时网络请求，可直接以 `file://` 打开。

## 4. Edge `file://` 专项

打开地址：

```text
file:///C:/002START/%E9%B8%A3%E6%BD%AE%E4%BC%A4%E5%AE%B3%E6%A8%A1%E6%8B%9F%E5%99%A82/ui-v2/dist/index.html
```

| 专项 | 实测结果 |
|---|---|
| 七类事件编辑器 | `modeSwitch`、`damaged`、`revive`、`fieldEnter`、`lockOn`、`switchTarget`、`down` 均可新增、写回、显示参数；事件行直伤/命中均为 0 |
| 同刻与排序 | 事件行与技能行按轴序处理；插入事件不改变既有总伤、直伤、效应读数 |
| 模态筛选 | 心默认模态与 `modeSwitch` 后筛选一致；洛瑟菈 `a11/a41` 随模态显示 `普攻⇄声骸`，技能下拉按当前模态过滤 |
| 穗穗治疗事件 | 实际导入 `穗穗.ssCsOn@c0.json`：总伤 **48,630.77969388434**、直伤 **48,235.09272730336**、效应 **395.6869665809769**；`set_yin_atk_穗穗` 窗口 **[1.2, 31.2]**、值 0.15，千咲 `a11` 的 `buffIds` 含该治疗消费者 |
| 穗穗逐击 | `e11 = 44,117.76430193451`；`a11 = 4,117.328425368851`，与基线卡一致 |
| 清宵 down | 简单轴 `z01/a01/a01` 直伤 **43,563.88662598907**；插入 `down@1.5` 与 `revive@3.5` 后总伤/直伤/3 条命中逐位不变，两条事件行均 0 伤 0 命中 |
| 清宵旧档 `qingDown` | 轴级 `qingDown=1` 可写入、读回；兼容路径保留，完整状态语义由 C682 覆盖 |
| switchTarget | 事件行可写目标、零伤零命中；缺目标按无效事件处理，完整切换语义由 C681 覆盖 |
| hpInit / hpCap | 表单写入 **10000 / 10000** 后重算，`calculationSettings.axisInputs` 正确读回；穗穗卡总伤/直伤/效应逐位不变 |
| 保存与恢复 | 方案导出、删除后导入、刷新恢复均保留事件字段、模态与计算输入 |

Edge 探针期间未观察到未捕获异常；`file://` 页面运行时的资源请求为 0。

## 5. 原版引擎与数据完整性

跑前与跑后均按 Git 跟踪文件计算：

```text
鸣潮伤害模拟器.html
data/**
_scripts/**
```

| 项目 | 跑前 | 跑后 |
|---|---:|---:|
| 文件数 | 910 | 910 |
| 缺失 | 0 | 0 |
| 聚合 SHA-256 | `e2d54645...a8f1a5d` | `e2d54645...a8f1a5d` |
| 变化文件 | — | **0** |

本会话未修改原版引擎、`data/` 或 `_scripts/`。

## 6. Git 与交付纪律

- 仅显式提交：
  - `_memory/WORKLOG.md`
  - `_work/ui-event-close-dist.md`
- `ui-v2/dist/index.html` 按仓库忽略规则**不提交**，作为成品登记交付。
- 未夹带既存未跟踪项 `_export/`、`ui-v2.zip`。
- 未推送远程。
- J-131 仍只登记、未实现；本会话只做最终构建与回归验收，不扩改机制。

## 7. 过程产物

临时日志与探针位于工作区 `.jxai\tmp\ui-event-close\`，不进入提交：

- `test-full.log`
- `build.log`
- `dist-static.json`
- `protected-before.json`
- `protected-after.json`
- `protected-compare.json`
