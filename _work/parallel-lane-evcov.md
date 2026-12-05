# parallel/evcov · 事件长轴与指纹覆盖（C672）

- 派单：数字助理 2026-12-05 19:58
- 工作区：`C:\002START\ww-parallel\lane-evcov`
- 分支：`parallel/evcov`
- 基线：`4dbaa7eff140bf93c6711993f884418b9cab0fcf`
- 边界：只跑四闸 + `phase-fields`；不跑 `verify-all`/两档/`domtest`，不构建 `ui-v2/dist`，不推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 真实事件长轴 | **60.4 秒 / 104 行 / 15 条事件**：12 `damaged` + 1 `revive` + 2 `lockOn` |
| 真消费者 | 丹瑾 C1 受击掉层｜绯雪 C3 恢复意识两秒补层｜千咲 C1 锁定目标真实附加 |
| 新基准卡 | `rotation/丹瑾@c1.evcovLong`：**1,041,303**（89 命中 / effTotal 35,895.817） |
| 指纹 | 丹瑾新增 `evcovLong` 段；**235 段 / 4156 hit 行 / 15 事件条**，对新档差异 0 |
| 旧轴 | 对 `4dbaa7e` 旧档 **234 段 / 4067 行 / 差异 0**；唯一结构差 = 新事件段 `AXIS_NEW` |
| C672 | **667 项全绿**；形状、逐类归因、去事件反向、比较器/存档改坏、旧轴 0 漂移均通过 |
| baseline | **1203/1203 · 权威漂移 0 · 未核漂移 0 · exempt 1 · 闸0 ✓ · 闸2 19/19** |
| schema / 矩阵 | **H=0 / W73（S3 72 + S4 1）**｜`phase-fields` **443 rules / 22 档位 / 踩点 0** |
| 未做 | 未跑 `verify-all`/两档/`domtest`，未构建 dist，未推送；无新增 J，`DATA_APPROX` 未动 |

---

## 1. 改动内容

### 1.1 共享事件长轴契约

新增 `_scripts\event-coverage.mjs`，由 `baseline-gen` 与 `migrate-fingerprint` **共用同一份行表**，避免两处各抄一份轴：

- 丹瑾官方技能序列重复 12 轮，每轮 `e11` 后插一条 `damaged`；
- `revive@0.1`，绯雪 `a03@2.3 / 3.3`：两秒补层后自身附加霜渐，第二击吃 2 层雪锈的额外霜冻伤害；
- `lockOn@20 / 50` 与同刻千咲 `a01`：走 C670 的真实附加账、攻击窗与固定伤害；
- 轴级输入 `fxJoinAt=-1 / fxReviveAt=-1`，关闭绯雪默认编入来源；
- 队友链显式 `{ 绯雪: 3, 千咲: 1 }`，不继承跑轴残留。

事件行只保留 EV1 七字段 `t/chr/event/mode?/target?/hpAfter?/note?`，不补 `skill/mult/times/res`。

### 1.2 指纹记录与比较

`_scripts\migrate-fingerprint.mjs`：

- 丹瑾保留原 `0/2/4/6` 链轴，额外增加 `evcovLong@1` 事件段；
- `runOnce` 清空并收集 `window.__EV_LOG`，与轴事件行按派发顺序配对；
- 每个事件生成 `EVENT|<序号>|<事件行七字段 + 消费旁路账 JSON>` 指纹行，进入 FNV；
- 事件旁路账含 `rules/cleared/windows/attached/targetRes` 等；无事件轴不新增行，旧 FNV 不变；
- 存档键增加可选 `axis`，旧存档无该字段按默认轴解析，保持向后兼容。

`_scripts\fingerprint\archive.mjs`：

- `buildArchive` 保存每段 `events`；
- `compareWithArchive` 逐字段比事件行与消费旁路账，差异硬码 `EVENT_DIFF`；
- 既有 hit 行字段与每轴累计严格比较保持不变，因此事件造成的命中、累计、效应差仍由原闸守；
- 摘要新增事件条数。

### 1.3 基准生成与比较器

- `_scripts\baseline\core.mjs`：`runAxis` 支持 `opts.axisIn`，重置并收集事件日志，返回规范化 `events`；
- `_scripts\baseline-gen.mjs`：附加轴支持 `mateChains/axisIn`，事件卡写 `expect.events/eventCount`；
- `_scripts\baseline\comparators.mjs`：`cmpRotation` 应用队友链与轴级输入，逐字段比事件账；原命中/累计/效应伤害判据不变；
- 既有 `丹瑾.djC1Damaged@c1` 同步补 3 条事件账，事件输入不再“原样透传但存而不比”。

---

## 2. 三类事件的长轴归因（C672 实测）

使用新卡的官方面板与队友链，逐类去掉事件后重跑同一长轴：

| 去掉的事件 | 数字落点 | 相对保留事件臂的变化 |
|---|---|---|
| `damaged` | 丹瑾直伤 / 整轴累计 | **Δcum = +16,031.730869** |
| `revive` | 绯雪雪锈 → 额外霜冻效应伤害 | **ΔeffTotal = +27,667.950849** |
| `lockOn` | 千咲 C1 攻击窗 / 固定伤害 | **Δcum = +431.156196** |

三类事件各自都有独立非零落点；`Σ逐行命中差 == Δ累计` 通过。事件行本身不新增命中：保留/去掉全部事件两臂均为 **89 hit**。

---

## 3. C672 覆盖

新增固定 **C672**（`test-engine` 666 → **667**）：

1. **事件行形状**：104 行、末行 60.4 秒、三类事件齐全；事件行只含 EV1 七字段，`hpAfter/target/note` 保留；
2. **长轴归因**：三类事件逐项去掉后分别改变直伤或效应伤害，`Σ逐行=Δ累计`；
3. **比较器守门**：正例通过；只改事件 `note` 必红；只改首 hit 伤害必红；
4. **指纹存档守门**：正例通过；改事件 `target` 得 `EVENT_DIFF`；改 hit 数值得 `ROW_DIFF`；
5. **旧轴 0 漂移**：从 `4dbaa7e` 真实存档提炼 234 段 `fp/cum/rows` fixture，当前全量指纹逐段比对漂移 0；事件段恰好 1 条。

C672 末行原文：

```text
PASS C672 事件长轴与指纹覆盖(形状/归因/去事件反向/旧轴0漂移 · parallel/evcov) ...
全部通过 (667 项)
```

---

## 4. 四闸 + phase-fields

| 闸 | 命令 | 结果 |
|---|---|---|
| test-engine | `node _scripts\test-engine.mjs` | `全部通过 (667 项)` / exit 0 |
| baseline-run | `node _scripts\baseline-run.mjs` | `1203/1203 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1` / exit 0 |
| schema-check | `node _scripts\schema-check.mjs` | `结论：结构契约通过`；H 全 0，W73（S3 72 / S4 1） / exit 0 |
| migrate-fingerprint | `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\evcov\post\fp-archive-evcov-post.json` | `60 角色 / 235 段轴 / 4156 行 ｜ 事件 15 条 ｜ 差异 0 ｜ 硬失败 0` / exit 0 |
| phase-fields | `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；443 rules / 22 档位 / exit 0 |

日志目录：`.jxai\tmp\evcov-*.log`。

---

## 5. 旧轴与基线零漂移证据

### 5.1 指纹

- 旧档：`_backup\evcov\pre\fp-archive-evcov-pre.json`（源提交 `4dbaa7e`，60 角色 / 234 段 / 4067 行）；
- 新档：`_backup\evcov\post\fp-archive-evcov-post.json`（tag `evcov-post`，60 角色 / 235 段 / 4156 hit 行 + 15 事件）；
- 当前对旧档：**234 段 / 4067 行 / 差异行 0**，唯一硬项为新事件段 `AXIS_NEW`；
- 当前对新档：**差异行 0 / 硬失败 0**。

旧轴签名 fixture：`_scripts\fingerprint\evcov-pre.json`（234 段，29,844 B）。

### 5.2 基准卡

- 既有 10 张丹瑾轴卡逐文件比较：去掉新补的 `expect.events/eventCount` 后 **0 内容差异**；
- `cards\丹瑾.json` 仅 `generatedAt` 与 `engine.git` 戳记变化，去戳记 **0 内容差异**；
- 四条既有 KPI 由 baseline-run 闸1b 三方交叉守住，一位未动。

---

## 6. 过程问题与处置

1. 首次 `baseline-gen --chars=丹瑾` 报 `ENOENT ...\.jxai\tmp\echo_final2.json`；从主仓库只读复制 73,553 B 的既有官方推荐缓存后重跑成功，未改缓存内容。
2. PowerShell 5.1 的 `>` 重定向曾把临时指纹 JSON 写成 UTF-16LE，导致 Node 解析报 `Unexpected token`；改用 `cmd /c` 字节重定向后成功。该问题只影响 `.jxai\tmp` 临时文件，未影响生产件。

---

## 7. 边界与未做

- 未跑 `verify-all`、两档串行、`domtest`；
- 未构建 `ui-v2/dist`，未触碰 `_export/`、`ui-v2.zip`；
- 未推送（分支仅本地显式提交）；
- 无新增 J；`DATA_APPROX` 与机制语义未改；
- 事件轴是覆盖率/归因轴，不替换两条预设或四条参考方案轴。

---

## 8. 提交面

实现与文档均只在 `C:\002START\ww-parallel\lane-evcov` 的 `parallel/evcov`：

- `_scripts\event-coverage.mjs`（新）
- `_scripts\migrate-fingerprint.mjs`
- `_scripts\fingerprint\archive.mjs`
- `_scripts\fingerprint\evcov-pre.json`（新，旧轴签名 fixture）
- `_scripts\baseline\core.mjs`
- `_scripts\baseline\comparators.mjs`
- `_scripts\baseline-gen.mjs`
- `_scripts\test-engine.mjs`
- `_scripts\baseline\rotations\丹瑾.evcovLong@c1.json`（新）
- `_scripts\baseline\rotations\丹瑾.djC1Damaged@c1.json`（补事件账）
- `_scripts\baseline\cards\丹瑾.json`（戳记）
- `_scripts\baseline\manifest.json`（377 轴）
- `_scripts\baseline\report\manual-checklist.md`（1203 条）
- `_memory\{MEMORY,WORKLOG}.md`
- `机制交流\112-机制层完善_待你评判.md`（§7.138）
- `_work\parallel-lane-evcov.md`
