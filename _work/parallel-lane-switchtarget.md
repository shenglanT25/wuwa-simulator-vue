# parallel/switchtarget —— 第六类轴级事件 `switchTarget`（多目标切换）· C681

- **克隆 / 分支**：`C:\002START\ww-parallel\lane-switchtarget` ｜ `parallel/switchtarget`
- **基线**：`2e323095`（分支起点，`git log --oneline -1` = 见 §7 提交表）
- **派单**：数字助理 2026-12-05 23:29（2026-12-05 23:33 转达「继续并完成，不要只读文档后结束」）
- **边界（照派单）**：只跑 **四闸 + `phase-fields`**；**不跑** `verify-all` / 两档 `test-engine` / `domtest`，**不构建** `ui-v2/dist`，不推送。
- 受测生产件：`C:\002START\ww-parallel\lane-switchtarget\鸣潮伤害模拟器.html`（`sha256 814789EF…DE247` ｜ **1,292,368 B** ｜ CRLF **0**）

---

## 1. 派单口径 → 落地方式（逐条）

| 派单要求 | 落地 |
|---|---|
| 新增第六类事件 `switchTarget`，轴行 `{t, chr, event:"switchTarget", target}` | `EVENT_KINDS` 加第 6 键；`EVENT_KIND_META.switchTarget`（原版行模板「切目标」）；`target` = 唯一载荷（`schema-check` 判红、Vue 表单必填） |
| 引擎**切当前目标** | `Mon.switchTo(target)`（`monSwitchTo`，**唯一实现**）：`target` 经 `canonTargetKey` 归一后落到队列里的某一只；**不推** `MON_SWITCHES`（那条是死亡转火通道，由 D3 hook 延后消费） |
| **清目标状态** | `_fireEvent` 的 switchTarget 分支：真切时清 `targetState` 整表 + 偏谐槽（`hg.v=0`），与 D3 死亡转火**同一口径**；证据 `Mon.noteClear` → `mon.events{kind:"clear", via:"event"}` |
| **重建 `nextChr` / `forNext`** | 无需重建：事件行本来就由 `_axisPlay` 摘除、不进 `fullAxis` ⇒ `nextChrMap` 里没有事件行。**实测钉住**：把事件行 `chr` 写成另一名队员（同队第三人），`qingyun_atk_散华` 的 `forChr` 两臂都是「西格莉卡」、整轴累计逐位相同（C681 ④） |
| **重建目标作用域镜像** | 真切后调 `Mech.syncTargetScoped(_mech)`（与 `eventStep` 每事件开头同一口）⇒ 同一条事件里的 `on:"switchTarget"` 规则读到的是**新目标**的袋；切回去能看到旧目标的袋原样保留（C681 ③） |
| Vue 事件编辑器加入该类型 | `ui-v2/src/rotation/axisEvent.js` 加 `switchTarget:'切换目标'` + `normalizeEventRow` 必填 `target`；`AxisEventDialog.vue` 目标输入 `required` + 专属占位符/提示；`tests/axisEvent.test.js` 新增 1 条契约测试、标题「五类」→「六类」；`ui-v2/README.md` 事件类型列表 |
| **同刻按轴序** | 事件行仍走 `_evRows[_evIdx++]` 的同一遍遍历（同刻早于该刻命中、按轴序）；C681 ③ 用同一组两向臂钉住 |
| **事件零伤** | 事件行不进 `_axisPlay`；C681 ② 逐位比 `cum 171.5339310105008` 与 `hitDmg [t,sid,dmg]` 两条臂完全相同 |

### 为什么切换发生在「派发规则之前」

`_fireEvent` 的顺序被固定为：**① `Mon.switchTo`（改当前目标）→ ② 清目标状态 → ③ `syncTargetScoped` → ④ `Mech.eventStep` 派发规则**。
理由：数据侧要能写「转火之后给**新目标**附加」——若先派规则再切，规则写下的目标状态会在同一拍被清掉（C681 ③ 的 `orderBS` 臂就是这个形态，`jiao` 从 32 掉回 -99）。

### fail-closed 四种（`changed:false` 时**一个字都不改**）

| 形态 | `mon.events.switchMiss.reason` | 判据 |
|---|---|---|
| 队列为空（单怪默认态） | `single` | 没有第二只怪可切，**不新建假目标** |
| 目标名/`monId`/内部键/别名不在队列 | `unknown` | 未知名不猜 |
| 就是当前目标（含**缺 `target`** ⇒ 归一成当前目标） | `same` | 「没切」不算转火（与 `modeSwitch` 同模态 = 没切同一口径） |
| 目标已死 | `dead` | 与死亡转火「跳过尸体」同一口径 |

切不成时**一条 `on:"switchTarget"` 规则都不跑**（`_swBlocked`）——否则数据会把「没切」当成真的转火、读到旧目标的 `evTarget`。

---

## 2. 引擎改动（`鸣潮伤害模拟器.html`，**+122 / −6 行**，共 6 处）

| # | 位置 | 内容 |
|---|---|---|
| ① | `EVENT_KINDS` | `{damaged, revive, fieldEnter, modeSwitch, lockOn, **switchTarget**}`；头顶注释「五类」→「六类」 |
| ② | `Mon` 模块（`monAdvance` 之后） | 新增 `monSwitchTo` + `monNoteClear`，并在 `window.Mon` 暴露 `switchTo` / `noteClear`；注释写清与「死亡转火」的分工与四种 fail-closed |
| ③ | `_fireEvent`（`Mech.eventStep` 之前） | switchTarget 三步：切目标 → 清 `targetState`+偏谐槽 → `syncTargetScoped` + `noteClear`（取证） |
| ④ | `eventStep` | `targetKey` = 切换后的 `currentTargetKey()`；`log.fromTarget/switched/switchReason/switchToIdx`；`_evExtra.evFromTarget`；`_swBlocked` 时跳过规则循环 |
| ⑤ | `_fn` | 表达式变量 `evFromTarget`（`switchTarget` 切换**前**的目标键；其它事件空串） |
| ⑥ | `EVENT_KIND_META` + 原版行模板 | `switchTarget: { label:"切目标", tip:"…" }`；事件行「对象」列 tooltip 补「switchTarget 必填」 |

> **没有**新增第二套「目标状态清除」实现：清的是同一个 `targetState` / `hg`，证据账沿用 `MON_EVENTS`。

---

## 3. 静态契约（让「写了等于没写」当场判红）

| 脚本 | 改动 |
|---|---|
| `_scripts/schema-check.mjs` | `EV_KINDS` 加 `switchTarget`；**硬错误**：`switchTarget` 缺 `target`（缺了引擎判 `same`、什么都不切）；`_eventWrite` 白名单与 `write.targetClear` 档位由「五类」扩到「六类」；**警告**：`switchTarget` 带 `hpAfter`（HP 只由 `damaged`/`revive` 写） |
| `_scripts/phase-fields.mjs` | 第 **23** 档 `switchTarget/pre` = `EVENT_READS`（与 `lockOn/pre` 逐项相同）；`WHEN_SUBKEY_ONLY` 加它；矩阵短名 `swTgt` |

`schema-check` 只查**轴行**有没有写 `target`，**不查**「这只怪此刻在不在队列里」——队列是运行期 `Mon.setQueue` / UI 多目标面板的输入，静态面拿不到；运行期由 `switchMiss.reason=unknown` 记账（C681 ⑥）。

---

## 4. C681（新增固定测试，七组）

位置：`_scripts/test-engine.mjs`（C677 之后）；`test-engine` **674 → 675 项**。

| 组 | 断言 | 实测读数 |
|---|---|---|
| ① 形状 | 类型表 6 键（sorted 全等）、`Mon.switchTo/noteClear` 是函数、5 处源码锚（唯一调用点 / `changed` 判据 / 镜像重建 / `evFromTarget` / 行模板）、`PHASE_READS["switchTarget/pre"]` 与 `lockOn/pre` **逐项相同** 且含 `when` | kinds=`damaged/revive/fieldEnter/modeSwitch/lockOn/switchTarget`；phase 档 `when,chainMin,anyChr,excludeSelf,if,gate,icd,buff,write,take,gain,set,clear,seqPush,seqClear,target,targets` |
| ② 单怪 + 零伤 | 队列空 ⇒ `single`、`idx/jx/hg/jiao` 一字不动、与「没有这条事件」逐位同值；带/不带事件行的命中轴 `cum`、`hitDmg` 全等 | `miss=[{reason:"single", …}]`；`jx/hg/jiao=3/90/31`；`cum 171.5339310105008 vs 171.5339310105008`（命中 2/2） |
| ③ 队列 / 转火 | `idx 0→1`、`Mon.key()="B#1"`、`switch{vía:"event",0→1}`、`clear{stacks:1, hgFrom:90}`、镜像 `jiao 31→-99→31`（切回 A 袋原样保留）、同刻两向 `32 vs -99`、规则写**新目标** `102/103`、日志 `target="B#1" / fromTarget="A#0"` | 见左 |
| ④ forNext / nextChr | 事件行 `chr` = 同队第三人，两臂 `cum 1129.2043722942078` 相等、`forChr=["西格莉卡"]` 双向相同、事件臂**真切**了（`idx=1`） | 见左 |
| ⑤ 目标状态 | 真切才清（`jx 3→0`、`hg 90→0`）；`same`/`unknown`/单怪 全 `3/90` 不清；命中轴 `hgFrom=2.8` 且 `2.8 == 5.6-2.8`（偏谐槽真的从 2.8 清零、只剩后一击的 2.8） | 见左 |
| ⑥ 未知 / 缺 target / 尸体 | `unknown` / `same`（缺 `target` 归一成当前目标）/ `dead` 三种 miss；规则 **0 条**、`idx` 不动、无 `clear` 记录 | `miss=[[unknown],[same],[same],[dead]]` |
| ⑦ 反向 | 摘 `Mon.switchTo` ⇒ 整臂退化成「没有这条事件」（`idx 0 / jx 3`）；摘 `Mon.noteClear` ⇒ **状态照清**（`jx 0`）只少 1 条证据；还原后与 `sw` 臂 **逐位相同** + API 还原 | `还原逐位=true/true` |

**改口（判据未放宽）**：C666 ① 的「五类事件表逐字全等」跟着枚举扩到**六类**（仍是全等：多一个/少一个/拼错都判红）。

---

## 5. 四闸 + `phase-fields`（原始末行）

日志：`C:\002START\ww-parallel\lane-switchtarget\.jxai\tmp\switchtarget\*.log`

| 闸 | 命令 | 结果 |
|---|---|---|
| `test-engine` | `node _scripts\test-engine.mjs` | **`全部通过 (675 项)`** / exit 0（C681 七组全绿） |
| `baseline-run` | `node _scripts\baseline-run.mjs` | **`1217/1217 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ 不适用 1`** / exit 0；闸0 `60 角色卡 / 391 轴卡（预设 4）/ 296 / 181 / 288 / exempt 1`；闸1b 三处逐字相等；闸2 19/19；闸1c verified 140 |
| `schema-check` | `node _scripts\schema-check.mjs` | `结论：结构契约通过`；**S0/S0b/S1/S2/S3/S4/S5 H 全 0**，**W 73**（S3 72 / S4 1，**未新增**）/ exit 0 |
| `migrate-fingerprint` | `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\switchtarget\fp-pre-switchtarget.json` | **`60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0`** / exit 0；结论「与存档逐行等价」 |
| `phase-fields` | `node _scripts\phase-fields.mjs` | **`RESULT: PASS —— 踩点 0 条`**；**447 rules / 23 档位（+`swTgt`）/ 43 字段** / exit 0 |

**pre 档怎么来的（同基线、同一份工具）**：`git archive --format=zip 2e323095` 解到 `.jxai\tmp\switchtarget\pretree\`，在该副本里跑 `migrate-fingerprint --archive-out … --archive-tag=pre-switchtarget`（`60 角色 / 236 段轴`），再回当前树 `--vs-archive`。归档文件：`.jxai\tmp\switchtarget\fp-pre-switchtarget.json`。

> **指纹 0 差异的性质**：现有数据里没有任何轴行写 `event:"switchTarget"`（`data\` 0 处），所以这是**条件不达**，不是「行为已被指纹证明无害」。行为面由 **C681 七组**（含 4 条反向）+ 静态契约守。

---

## 6. 边界 / 未做（照实登记）

1. **单怪默认态结构性不支持**：`switchTarget` 需要队列里至少两只怪（`Mon.setQueue` 或 UI 多目标面板），否则 `reason:"single"` 且什么都不清——不新建假目标。
2. **只清目标状态、不做旧目标的「残伤结算」**：本批口径 = 清 `targetState` + 偏谐槽（与死亡转火同一口径）；没有「切换时结算旧目标 DOT/引爆」这类动作。
3. **`nextChrMap` / `forNext` 不做「重建」动作**：事件行不在 `fullAxis` 里，本来就不参与；C681 ④ 两臂逐位相同是该事实的**证据**，不是新增逻辑。
4. **静态面查不到「目标此刻在不在队列」**：`schema-check` 只查 `target` 非空；「未知目标」由运行期 `switchMiss` 记账（C681 ⑥）。
5. **Vue 全量测试未跑**：`ui-v2\node_modules` 不存在（本克隆只带源码），`axisEvent.test.js` 新增的契约测试与既有渲染测试都依赖 `vue`/`vite`；本批按派单**不构建 dist**，UI 侧只做源码级改动 + 纯 JS 契约测试入库。
6. 未跑 `verify-all` / 两档串行 `test-engine` / `domtest`（派单边界）；未推送。

---

## 7. 提交

- 分支 `parallel/switchtarget`，**显式路径**提交（见下），提交哈希与文件清单在提交后回核。

```
本次提交的 11 个显式路径：
  鸣潮伤害模拟器.html
  _scripts/schema-check.mjs
  _scripts/phase-fields.mjs
  _scripts/test-engine.mjs
  ui-v2/src/rotation/axisEvent.js
  ui-v2/src/rotation/AxisEventDialog.vue
  ui-v2/tests/axisEvent.test.js
  ui-v2/README.md
  _work/parallel-lane-switchtarget.md
  _memory/MEMORY.md
  _memory/WORKLOG.md
```

不做：不 `add -A`、不夹带 `.jxai/`、`_export/`、`ui-v2.zip`。