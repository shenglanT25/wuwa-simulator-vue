# parallel/qxfix · 千咲 C1 固定伤害改 pending fix 表（C674）

- 工作区：`C:\002START\ww-parallel\lane-qxfix`
- 分支：`parallel/qxfix`
- 基线：`74f81a09`（`build(ui-v2): 验证洛瑟菈模态事件离线构建`，父链 `68259d3` ← `180a898` evcov 集成）
- 派单：数字助理 2026-12-05 21:10
- 范围：只跑指定四闸 + `phase-fields`；**不跑** `verify-all` / 两档串行 / `domtest`，**不构建** `ui-v2/dist`，未碰主仓库。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| ① `qx_c1_fix` 改 pending fix 表 | lockOn 不再要求同刻命中：`res.c1FixAt`（`targetScoped`，按目标分箱；-1 = 无欠账）记欠账，**同目标首次真实命中**（`mainMult > 0`，判据与规则 ④ 同源）落到那一行的 `fixDmg` 并写回 -1 |
| ② 同刻多非当前目标 lockOn | 欠账写进各自目标的 `tres` 箱 ⇒ 同刻 B/C 各记各的，**后写不覆盖**；`c1FixDone` 也是按目标一次 |
| ③ 保持的三条 | 事件独跑 `hits=0/cum=0`；`qx_c1_atk` 仍 15 秒且每次真实附加都刷新；61803 每目标一次 |
| 引擎 | **`鸣潮伤害模拟器.html` 0 行**（纯数据 + 测试/卡网），既有命中路径 ⑥a 一字未改 ⇒ 全部既有千咲卡数字 0 漂移 |
| 测试 | 新增 **C674** 五组；C670 五处读数改口（不放宽）；C649 res 键表 +1；`test-engine` **668 → 669** |
| 卡网 | 新增成对轴 `rotation/千咲@c1.lockFix` **66,008** ↔ `lockFixOff` **4,205**（差**恰 61,803**）；轴卡 382 → **384**；`baseline-run` **1210/1210** |
| 四闸 + 矩阵 | `test-engine` **669**｜`baseline-run` **1210/1210·漂移 0/0·exempt 1**｜`schema-check` **H=0 W73**｜指纹新档 **235 段/4156 行/事件 15·差 0**（vs 主库档 = 1 条 `EVENT_DIFF`，已逐字归因）｜`phase-fields` **PASS·踩点 0（446 rules / 22 档位）** |
| 四条 KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动** |

## 1. 原文与裁定

`_scripts\_appfeng-cache\1508.json` skill[2]【解弦视界·万理归尘】逐字：

> 进行下述4种操作时，可为目标附加【虚无绞痕】，持续30秒。·**共鸣技能**命中目标。·施放**齿轨轮回**一定时间内，命中目标。·**闪避反击·解弦之眼·收弦**命中目标。·**锁定目标**。

同文件 `mingzuo[0]`【穿行于荒芜长廊】（1 链）逐字：

> 千咲附加【虚无绞痕】时，触发下述效果：·自身攻击提升30%，持续15秒。·对目标造成61803点固定湮灭伤害，最多可将目标生命扣除至61.80%，**同一目标最多可受到1次该伤害**。此次伤害为普攻伤害，不受伤害加成影响。

裁定（**不改语义，只改承载方式**）：

1. 「锁定目标」是**非伤害**动作 ⇒ 事件行不产命中/伤害（EV1 硬口径），但原文的 61803 **确实在附加那一刻产生**。引擎的固定伤害只能挂在某一行命中上（`dmgVal = oneHit×times + fixDmg`），所以必须**记欠账**、等同一目标的下一次真实命中落地 —— 这就是 pending fix 表。
2. 「同一目标最多 1 次」⇒ 欠账与一次性标志**都按目标**记账（沿用 parallel/cons3 的 `targetScoped`）。
3. 命中路径（⑥a：千咲自己的 `e01/e11/e12/s11` 命中即附加）**保持本击结算**：原文「附加时造成」，附加者 = 结算者 = 同一行，没有欠账过程。

## 2. 生产件改动（`data\机制-状态.js`，+49 −9 行；引擎 0 行）

| 位置 | 改动 |
|---|---|
| `DATA_STATES.千咲.res` | 新增 **`c1FixAt`**（`label:"千咲1链固定伤害待结算时刻"`，`max:1e9`，`init:-1`，`targetScoped:true`）＝ **pending fix 表**；`jiaoUntil` / `c1FixDone` 不动 |
| ⑥a（hit 路径，原有） | **一字未改**（`qx_c1_atk` + `qx_c1_fix` 都 `thisHit`、`if:"!res.c1FixDone"`、`set:{c1FixDone:true}`）；只补注释说明「本击结算 + 与 pending 表互斥」 |
| ⑥a-lock（lockOn，拆分） | 只留 **`qx_c1_atk`**（30%/15s，每次真实附加都刷新） |
| ⑥a-lock-fix（新） | `on:"lockOn", if:"evSelf && !res.c1FixDone", when:{effAny:["虚无绞痕"]}` → `set:{c1FixAt:"t", c1FixDone:true}`（**每目标一次**；写的是各自目标的箱） |
| ⑥a-pending（新，唯一结算点） | `on:"hit", phase:"pre", chainMin:1, if:"res.c1FixAt >= 0 && mainMult > 0"` → 写 `qx_c1_fix`（61803，`start/end = t`，`thisHit:true`，`target:"{evTarget}"`）+ `set:{c1FixAt:-1}` |

为什么拆分 ⑥a-lock：攻击窗**每次都刷新**、固定伤害**每目标一次**（`!res.c1FixDone` 门），一条规则里 `buff[].if` 只能逐条关门、`set` 没有逐键门 ⇒ 必须拆成两条（否则攻击窗会被标志门误杀）。

为什么结算点选 `hit/pre` 且不写 `anyChr`：`Mech.pre` 只派给**本次施放者** ⇒ 天然只跑千咲自己的命中；与 ⑥a 的归属 `forChr:["千咲"]` 同口径（61803 是千咲的伤害，不能落到队友那一行）。

## 3. C674 覆盖（五组，实测原文见 §4）

| 组 | 判据 | 实测 |
|---|---|---|
| ① 形状 | pending 表 `targetScoped`/`init -1`；lockOn 侧「窗门 = `evSelf && !res.c1FixDone`」、`set.c1FixAt='t'`；结算点 `res.c1FixAt >= 0 && mainMult > 0`、buff `[61803,t,t,{evTarget},thisHit]`、`set.c1FixAt=-1`；命中路径门仍 `!res.c1FixDone` | 全通过 |
| ② 跨刻 | `lockOn@1` + 首个真实命中在 `t=3` ⇒ 61803 落在 **t=3** 那一行；`t=4` **不再吃**；与「同轴只把 fix 值清零」的差 **恰 61803.000000**（归因到这一格，无暗行） | `fix 逐行 = 61803/0`、`at=-1` |
| ③ 同刻多非当前目标 | `ev(1,'B') + ev(1,'C') + ev(2,'C')`：三条日志各自读到 `c1FixAt = 1/1/1`（**同目标第二次 lockOn 不改写**）；当前目标 A `at=-1`、命中 **0/0**（不串）；队列 `A(hp100)→B(1e9)` 转火后两行各 **61803** | 日志 `B:1/C:1/C:1`、队列 `61803/61803` |
| ④ 三态关闭 | 结算行 `buffStates:{qx_c1_fix:"off"}` ⇒ 不加伤（Δ **恰 61803.000000**）、`qx_c1_fix` 不进账本、**欠账照样清**（`at=-1`、`t=4` 不再吃） | `0/0` vs 常态 `61803/0` |
| ⑤ 反向三发 | 摘结算 `set` ⇒ 每次真实命中重复吃（`61803/61803`）；摘分箱（`targetScoped=false`）⇒ 异目标欠账串到当前目标；摘命中路径每目标门 ⇒ 同目标第二次附加又吃一次（2 次）；三发各自只红一格，逐格写回 | 全红（= 判据有牙） |
| 附 | 命中路径不回归：`lockOn@1 + e11@3 + e11@5` ⇒ **61803/0**（本击结算、第二次不吃） | 通过 |

## 4. 四闸 + `phase-fields` 原文

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **`全部通过 (669 项)`**，exit 0（668 → 669，+C674） |
| `node _scripts\baseline-run.mjs` | **`1210/1210 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`**，exit 0；闸0 **60 角色卡 / 384 轴卡（预设 4） / 296 / 181 / 288 / exempt 1** 与 manifest 六项逐项相等；闸1 ✓（60 卡 / **380 条输出轴** / 4 预设）；闸1b 三处逐字（1,091,341 / 2,319,469）；闸1c verified 140；闸2 **19/19** |
| `node _scripts\schema-check.mjs` | `结论：结构契约通过`，S0~S5 H 全 0（W = S3 72 + S4 1 = 73），exit 0 |
| `node _scripts\migrate-fingerprint.mjs --archive-out _backup\qxfix\post\fp-archive-qxfix.json --archive-tag=qxfix` | `合计：命中 4156 行｜差异 0 行`，exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive <上文新档>` | `60 角色 / 235 段轴 / 4156 行逐行比对｜事件 15 条｜差异行 0（登记 0/未登记 0）｜硬失败 0`，exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive C:\002START\鸣潮伤害模拟器2\_backup\evcov-final\post\fp-archive-evcov-final.json` | `差异行 0`、**`硬失败 1`**（唯一 = `[EVENT_DIFF]` 丹瑾 链 1 事件账第 6 条，见 §6），exit 1（**有意差异，已逐字归因**） |
| `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；**446 条 rules**（含通用块 12 条）／53 角色／22 档位／43 字段，exit 0 |

关键原文（`test-engine`）：

```
PASS C674 千咲C1 pending fix表(跨刻/异目标/同刻多目标/三态关闭/反向 · parallel/qxfix) ①形状 pending=true/init -1、
lockOn 门=evSelf && !res.c1FixDone、结算门=res.c1FixAt >= 0 && mainMult > 0、结算 buff=[61803,"t","t","{evTarget}",true]、
命中路径门=!res.c1FixDone｜②跨刻 fix 逐行=61803/0（t=3 那一行）、Δcum=61803.000000、结算后 at=-1｜
③同刻多目标 日志=B:1/C:1/C:1、当前 at=-1、当前命中=0/0、队列 A→B fix=61803/61803｜
④三态 关掉行=0/0、常态=61803/0、Δ=61803.000000、at=-1｜命中路径 本击/二次=61803/0｜
⑤反向 摘结算=61803/61803、摘分箱异目标吃=true、摘每目标门=2 次、还原逐位=true

全部通过 (669 项)
```

日志：`.jxai\tmp\qxfix\{test-engine-final,baseline-run-final,schema-check2,phase-fields2,fingerprint-post2,fingerprint-vs-post2,fingerprint-vs}.txt`。
★ 环境注记：本克隆的 `baseline-gen` 需要**非仓库件** `.jxai\tmp\echo_final2.json`，从主仓库拷入（sha256 `75D3015FEBC1345B61D53AF4DE6E720CD3F5FF967095FFFD8F2611E9B3725265`，与 lane-y 记录逐位相同）。

## 5. 既有断言 / 卡网改口（**不放宽**）

| 位置 | 改口 | 理由 |
|---|---|---|
| **C670** ①形状 | `c1`（lockOn 上带 `qx_c1_fix` 的那条）→ 拆成 `atk`（只带 `qx_c1_atk`）+ `fix`（`set.c1FixAt`）+ `cons`（`hit` 侧 `set.c1FixAt === -1`）；新增断言 `atScoped/atInit(-1)` | lockOn 不再写同刻窗 buff，是本批的**目标**；判据改成「窗门 / 欠账 / 结算点」三段，仍是逐字硬判 |
| **C670** ③ C1 | 旧读「事件独跑也要有 `qx_c1_fix` 窗 [1,1]」→ 新读「事件独跑 **只有** `qx_c1_atk`[1,16] + `c1FixAt=1`，**无** fix buff」 | 同一条原文的两种承载；「一次性标志 + 每目标一次」由 `two.at===1`（第二次 lockOn 不改写）钉住 |
| **C670** ⑤ target | 旧读「`b.other.buffs` 里有 `qx_c1_fix` 且 target=B」→ 新读「B 的 `targetRes.c1FixAt=1`、A 的 `at=-1`、A 不吃 fix」 | 同刻窗没了，改查 pending 表的目标分箱 |
| **C670** ⑥ 反向 | 「摘 fix buff 的 `target`」→ 「摘 `c1FixAt.targetScoped`」；新增「摘 `atk.when` 只影响攻击窗那一半（`at` 仍为 1）」 | 旧的反向对象已不存在；新的反向仍验「分目标记账」与「两半独立」 |
| **C649** ①形状 | `res` 键表 `["c1FixDone","jiaoUntil","jxUntil","xianUntil"]` → `["c1FixAt","c1FixDone","jiaoUntil","jxUntil","xianUntil"]` | 新增 pending 表资源；**键表仍是精确相等**，不是「包含」 |
| `rotation/丹瑾@c1.evcovLong` | 重新生成（`--relock=verified`）：`expect.events[5].log.rules 2→3`、`log.targetRes` 增 `千咲.c1FixAt: 20` | ⑥a-lock 拆成两条 ⇒ 该事件多命中一条规则；旁路账多一格。**数值一位未动**（`cum 1,041,303`、89 命中） |

新增卡（`_scripts\baseline-gen.mjs` 千咲 `rotation.extra` 两条，成对）：

| 卡 | 轴 | cum | 说明 |
|---|---|---:|---|
| `rotation/千咲@c1.lockFix` | `lockOn@1` → `a01@3` → `a01@5`（链 1） | **66,008.287** | t=3 那一行 fixDmg=61803（账本带 `qx_c1_fix`）；t=5 **不再吃** |
| `rotation/千咲@c1.lockFixOff` | 同上 + `buffStates:{qx_c1_fix:"off"}` | **4,205.287** | 三态关闭 ⇒ 不加伤；两卡差 **恰 61,803** |

（`manifest.relock.oldValues` 两条 from→to：`lockFix 63822→66008`、`lockFixOff 2019→4205`；这两条是「2 行 → 3 行」中间态的留痕，最终值见上表。第一次 `--chars=丹瑾` 的 `oldValues`（`events[5].log.rules 2→3`）已滚进 `history`。）

## 6. 反向自证（in-test 三发 + 文件级两发）

**A. in-test（C674 ⑤，全部写回并逐格校验 `restored=true`）**

| 发 | 改坏点 | 结果 |
|---|---|---|
| R1 | 摘结算规则的 `set:{c1FixAt:-1}` | `cross` 两行都吃 ⇒ `61803/61803`（多算） |
| R2 | `c1FixAt.targetScoped = false` | 异目标 B 的欠账串到当前目标 ⇒ `qx_c1_fix` 出现在当前命中的账本里 |
| R3 | 摘 ⑥a 的 `!res.c1FixDone` 门 | `lockOn@1 + e11@3 + e11@5` ⇒ 第 2 次附加又吃一次（**2 次** 61803） |

**B. 文件级（真改 `data\机制-状态.js`，跑 `baseline-run`，再逐位还原）**

| 发 | 改坏点 | 判红证据 | 还原 |
|---|---|---|---|
| REV-A | 摘结算规则的 `set: { c1FixAt: -1 }` | `baseline-run` **1208/1210**，唯一两红 = 两张新卡：`lockFix 66008→127811（差 61803 / 93.63%）`、`lockFixOff 4205→66008（差 61803 / 1469.75%）`，都是「第 2 行 a01 2186.547 → 63989.547」 | `sha256 619280A3…33C4` / 774,274 B / CRLF 8,623 逐位还原 ⇒ 复跑 **1210/1210** |
| REV-B | `c1FixAt.targetScoped: true → false` | `baseline-run` **1207/1210**：`rotation/丹瑾@c1.evcovLong`（**+61803**、事件账少 `c1FixAt`）+ 两张新卡（事件账少 `c1FixAt`）；`闸2` 的 `rotationEffTotal` 因此顺带判红（选靶卡就是 evcov 卡） | 同上逐位还原 ⇒ **1210/1210** |

★ 顺带查出的一条**既有覆盖面缺口**（本批不改，登记）：`rotation/丹瑾@c1.evcovLong` 的 lockOn 轴行写的是 `target:"怪"`，而默认怪的 `monTargetKey` 优先取 `monId`（`340000331`）⇒ `canonTargetKey("怪")` 归一到**原始串**，写进一个**永远不会成为当前目标**的箱。后果：这张卡上千咲的 target 作用域状态（绞痕窗 / `c1FixDone` / `c1FixAt`、终焉两半、虚湮附加）**结构性看不见**（REV-B 正是因此才让该卡 +61803）。守这条的是 C670 ⑤（真键/别名/同名怪分箱）与两张新卡（`lockOn` 不带 `target` ⇒ 回落当前目标）。

## 7. 指纹归因（vs 主库 `evcov-final` 档）

- 新档：`_backup\qxfix\post\fp-archive-qxfix.json`（tag `qxfix`，**60 角色 / 235 段轴 / 4156 行 / 事件 15 条**）；新档自比 **差异 0 / 硬失败 0**。
- 对 `C:\002START\鸣潮伤害模拟器2\_backup\evcov-final\post\fp-archive-evcov-final.json`：**差异行 0、硬失败 1**，唯一一条：

| 段 | 条目 | 期望（旧） | 实际（新） | 归因 |
|---|---|---|---|---|
| 丹瑾 链 1 | 事件账第 6 条 `lockOn@20` | `log.rules = 2`、`targetRes = {jiaoUntil:50, c1FixDone:true}` | `log.rules = 3`、`targetRes` **多一格** `千咲.c1FixAt: 20` | ⑥a-lock 拆成 `⑥a-lock`（攻击窗）+ `⑥a-lock-fix`（欠账）⇒ 该事件多命中一条规则；pending 表是新的目标作用域资源 ⇒ 旁路账多一格。**命中/累计/效应全部逐位不变** |

- 235 段其余 234 段（含全部命中行、累计、`buffIds`）**逐字相同** ⇒ 本批在指纹上只改「事件旁路账的形状」，不改任何数字。

## 8. 边界与未做（如实登记）

1. **61803 只落在千咲自己的真实命中上**：欠账按目标读、结算点只派给本次施放者（`hit/pre` 不带 `anyChr`）。队友命中**不消费**欠账（与 ⑥a 的 `forChr:["千咲"]` 同口径）；若将来要求「队友命中即落地」，得改归属模型（把固定伤害记到别人那一行），另案。
2. **「真实命中」= `mainMult > 0`**（与规则 ④ 同一判据）：0 倍率的延奏行、事件行不算；**轴行 `mult` 覆盖成 0 的行仍会消费**（`mainMult` 读的是 `sd.mult`）——同一口径，不另立判据。
3. **三态关闭时欠账照清**（沿用 112 号既有边界）：关掉的是「这一条 buff」，不是「这一笔账」；已由 `lockFixOff` 卡把它钉在数字面上。
4. **`evcovLong` 卡的 `target:"怪"` 是死键**（§6 末）：千咲的 target 作用域机制在那张卡上看不见，属**既有覆盖面缺口**（C672 遗留），本批不改；守门见 §6。
5. 事件行仍不进指纹的 buff 形状（不变）；本次唯一的事件面变化就是 `targetRes` 多一格。
6. `qianxiao_void` 近似项不变（仍只剩「齿轨轮回一定时间内」缺时长）；`DATA_APPROX` **+0/−0**（仍 28 / wired 13）。

## 9. 改动的文件（显式路径）

- `data\机制-状态.js`（+49 −9，引擎 0 行；CRLF 保留，`git diff --numstat` 行数级）
- `_scripts\test-engine.mjs`（+196 −43：C674 新增、C670/C649 改口）
- `_scripts\baseline-gen.mjs`（+33 −1：千咲 `rotation.extra` 两条成对轴 + ROLES `why`）
- `_scripts\baseline\rotations\千咲.lockFix@c1.json`（新）、`千咲.lockFixOff@c1.json`（新）
- `_scripts\baseline\rotations\丹瑾.evcovLong@c1.json`（事件账重生成）
- `_scripts\baseline\cards\丹瑾.json`、`cards\千咲.json`（**仅 `generatedAt` / `engine.git` 戳记**，去戳记 0 内容差异）
- `_scripts\baseline\manifest.json`（计数 382→384、files sha、`relock` 留痕）、`_scripts\baseline\report\manual-checklist.md`（重生成头信息）
- `_backup\qxfix\post\fp-archive-qxfix.json`（指纹新档）
- `_memory\WORKLOG.md`（认领行）
- 本报告 `_work\parallel-lane-qxfix.md`

受测件 SHA-256（最终树）：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `鸣潮伤害模拟器.html`（**未改**） | 1268741 | `D79BB47AA888FEA92513EFDFF8B6EDF8A484804791F40CC56391D0909D664692` |
| `data\机制-状态.js` | 774274 | `619280A3DC7A2045D6DCAC1D9F9C2129874D360D4473FAEAE0A41E7D871B33C4` |
| `_scripts\test-engine.mjs` | 3355191 | `5D27E738A9F6957B59F5C0026DD2C626E0069813EEB6E43058A6B4C60282F9B8` |
| `_scripts\baseline-gen.mjs` | 526106 | `90936E072EF63F7F1D64FFC7F03D14629E440F2F572FBA676719B5F3A3792D37` |
| `_scripts\schema-check.mjs`（**未改**） | 183694 | `1B5FABD7B7C44BD12110C09821DAE105F281C6813097A3FA2EDE3A22AEBFFFF5` |
| `_scripts\phase-fields.mjs`（**未改**） | 25148 | `A16071DF4078EB619167CF160C47B571234312C53517BA5767D6220B9C36512E` |
| `_scripts\baseline\manifest.json` | 88255 | `7499CF0ECAD81D220504A642D06F3ED9E0BFB92D506D0B13F48D8D6E5CDE4A1C` |
| `_scripts\baseline\rotations\千咲.lockFix@c1.json` | 4605 | `D6C483A6132A59DCCFF6BEAF008AF29E5C8136A783712333FCEFCC4D797B49E1` |
| `_scripts\baseline\rotations\千咲.lockFixOff@c1.json` | 4550 | `698ED7BC8E8CFFF7B9F91B717F6B1707CF8E6012F869188F92B0E22E2AF93FBC` |
| `_scripts\baseline\rotations\丹瑾.evcovLong@c1.json` | 38917 | `4BE3C62B41B95FB12C671357E64E55CEBBE01D9146BEE7A19356A901BC2B3F37` |

**未跑** `verify-all` / 两档串行 / `domtest`；**未构建** `ui-v2/dist`；未夹带 `_export/`、`ui-v2.zip`；仓库无远程、未推送。