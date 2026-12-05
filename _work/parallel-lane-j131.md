# parallel/j131 · J-131「进战作用点」与轴级事件按时刻排队（C683）

- 工作区：`C:\002START\ww-parallel\lane-j131`（独立克隆）
- 分支：`parallel/j131`
- 基线：`6c6ab0575a88ac8f264d642afc97967edb7ca5b7`（`docs: record event-close final offline dist verification`）
- 派单：数字助理 2026-12-06 00:42（J-131 开战 enter 与 down/revive 时序修复）
- 边界（派单原文）：**不跑** `verify-all`、**不跑**两档串行回归、**不构建** `ui-v2/dist`；
  五闸 = `test-engine` / `baseline-run` / `schema-check` / `phase-fields` / `migrate-fingerprint`；
  只在本克隆、不碰主仓库、未推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 病灶 | 主循环把「时刻 ≤ 本行」的事件**整批**派发在 `Mech.enter` 之前 ⇒ 轴首「down → revive → 才开打」时 `Mech.enter(0)` 在**复活之后**才跑，清宵 `on:"enter"`（`if:"res.downed < 1"`）看到 `downed=0`，**白多给 1 层【凝识】** |
| 修法 | **引擎 2 段 / +24 −1 行**（`鸣潮伤害模拟器.html`，不认角色名、`Mech.enter` 的执行位置**一字未动**）：事件派发按「时刻」在进战点处**切两段** —— 时刻 ≤ 进战点的仍在本行开头派（同刻事件仍在前），时刻晚于进战点但仍早于本行的挪到 `Mech.enter` 之后 |
| 语义结果 | 「down→revive→才开打」：凝识 **1 → 0**、首击标记 **1 → 0**、心识锁定 **4 → 3** ⇒ 同一轴 `a11` 的 deep 0.28→0.21（该击比值恰 `1.28/1.21 = 1.0578512396694215`）、累计 **6,420.816217966889 → 6,254.868406260877**（−165.947811706012）；「down→开打」仍压掉开战 1 层（C682 口径不变） |
| 新卡 | `rotation/清宵@c0.j131Boundary`（`data` 无改动，走 `baseline-gen --chars=清宵` 的 `rotation.extra`）—— 轴 `down@0.5 → revive@1.2 → z01@2 → a11@3`，**cum 45,186（raw 45,185.931）/ 2 命中 / 2 事件**；轴卡 **393 → 394** |
| 新增断言 | **C683**（六组：形状/ down→enter / **down→revive→命中** / enter→down→revive / 旧轴 0 漂移 / 多进战点），`test-engine` **678 → 679 项全通过** |
| 五闸 | `test-engine` **679 / exit 0**｜`baseline-run` **1220/1220 · 漂移 0/0 · exempt 1**（闸0 60/**394**/296/181/288/1、闸1b 三处逐字、闸2 19/19、闸1c verified 140）｜`schema-check` **H=0 · W73（S3 72 / S4 1）**｜`phase-fields` **PASS · 踩点 0（452 rules / 24 档位 / 44 字段）**｜`migrate-fingerprint --vs-archive`（改前档）**60 角色 / 236 段 / 4229 行 / 事件 27 · 差异 0 / 硬失败 0** |
| 旧轴 0 漂移 | 四条 KPI 一位未动：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131**；`cards/清宵.json` 只换戳记（`generatedAt`/`engine`）；无 `relock.oldValues`（0 条） |
| 反向自证 | **文件级**：还原成「一次性派发」⇒ `test-engine` **唯一 C683 红**（分组 `[false,false,false,true,true,false]`，C682 全绿）、`baseline-run` **唯一红 = 新卡 `j131Boundary`**（1219/1220）；按字节还原后复绿。**另发**：只删「模态游标兜底那行」⇒ 唯一 C683 的**形状组**红、数值面全绿（该行只被源码锚守） |

---

## 1. 病灶与口径

派单原文：「事件派发在 enter 之前，若轴首放 down→revive→才命中，清宵 enter 会在复活后执行，多给 1 层开战凝识。」

C682 报告 §8.3 已把这条登记为「**已知时序边界，本批不改**」，理由是「改它要把 `Mech.enter` 整体前移到事件派发之前，会影响所有 `enter` 规则的相对次序（清宵 / 达妮娅 / 心 / 景燃 四家），与『旧轴 0 漂移』冲突」。

改前主循环（`runSimulation`）的时序：

```
for (const ev of fullAxis) {
  ① 派发「时刻 ≤ ev.t」的**全部**事件（同刻按轴序）        ← lane-ev1
  ② modeTLCursor(ev.t)
  ③ 在场者 / offOnLeave / 人工前置（manual）
  ④ Mech.enter(_enterT)  ← 只在本行有「待派进战点」时跑一次（`_combatAt` 缺省 [0]）
  ⑤ stateTick → triggerBuffs → … → 命中
}
```

`_combatAt` 缺省 `[0]` ⇒ 进战点**最早**，但它的**执行位置**在事件之后 ⇒ ①里那些「时刻 > 0」的事件天然先于它。

**为什么不能只把 `Mech.enter` 整体前移**（派单也点了这一条）：`Mech.enter` 只做「跑 `on:"enter"` 规则」，而这些规则里 ① `if` 读的是**当前** `res.*`（达妮娅 `if:"res.bu"` / `"res.huan"`、清宵 `if:"res.downed < 1"`、景燃 `if:"res.gh < 25"`）② 位置在 `manual`（轴行「前置/满足」顶资源）**之后**。整体前移到 ①之前（更前面）会同时改「enter 相对 manual」与「enter 相对所有事件」两个关系 ⇒ 清宵/达妮娅/心/景燃四家一起动，做不到逐位不变。

**本批的口径**：只动**事件派发的切分点**，不动 `Mech.enter`。即：

- 时刻 **≤ 进战点** 的事件：仍在行首派发（同刻事件仍在前面 —— C682 ⑥「同刻事件恒早于同刻命中」的口径原样保留）；
- 时刻 **> 进战点 且 ≤ 本行时刻** 的事件：挪到 `Mech.enter` 之后、`stateTick` 之前派发；
- 本行没有待派进战点（`_combatAt` 用完 / 进战点晚于本行）⇒ `_nextEnterT = Infinity` ⇒ 一次都不 break，**与改前逐位相同**。

---

## 2. 落地（引擎 2 段 / +24 −1）

| 位置 | 改动 | 为什么 |
|---|---|---|
| 主循环行首（html ≈11364） | 行首事件派发从「一次性 while」改成「先算 `_nextEnterT`、遇到时刻晚于进战点的事件就 break」 | 把「进战点之前的时刻」与「进战点之后的时刻」分开；同刻仍先派事件 |
| `Mech.enter` 块之后（html ≈11442） | 补派「时刻晚于进战点、但仍早于本行」的事件，并把 `modeTLCursor` 拨回本行时刻 | 让事件仍在**本行命中之前**发生（零伤、语义不变）；模态读口仍以本行时刻为准 |

- 判断「本行是否有待派进战点」用的是**同一份** `_combatAt` / `_combatIdx`（没有新状态、没有新开关）。
- 事件仍走同一个 `_fireEvent`（零伤：事件行不进 `_axisPlay`、不产生命中/伤害/资源消耗）。
- 不碰 `Mech.enter` 的函数体、不碰 `_evRows` 的排序键 `(t, 轴下标)`、不碰 `EVENT_KINDS` / 数据声明。

**逐位等价的来源（结构性，不是"碰巧"）**：本项目 393（现 394）张轴卡 / 预设方案 / 方案轴里，**只有** `丹瑾.djC1Damaged`、`丹瑾.evcovLong`、`千咲.lockFix`/`lockFixOff`、`洛瑟菈.lsModeLong`/`ms*`、`穗穗.ssCsOn/ssCsOff` 这 10 张带事件行（`data\方案-预设.js` 的 `event:"` 命中 **0** 处）。其中真正**走到新分支**的只有两张：

| 卡 | 事件 | 首行 | 走到新分支？ | 为什么数值不变 |
|---|---|---|---|---|
| `千咲.lockFix@c1` / `千咲.lockFixOff@c1` | `lockOn@1` | `a01@3` | **是**（1 > 进战 0 且 ≤ 3） | 队里没有 `on:"enter"` 角色（千咲无 `on:"enter"` 规则），该行也没有 `pre/flag` ⇒ 只是派发位置从 manual 之前换到之后，`jiaoUntil`/附加账一字不差 |
| `丹瑾.evcovLong@c1` | `revive@0.1` | `a1@0.4` | **是**（0.1 > 0 且 ≤ 0.4） | 队是丹瑾/绯雪/千咲，无 `on:"enter"` 角色；首行无 `pre/flag` ⇒ 绯雪 `fxReviveAt` 写入时机变了、读数不变 |

其余 8 张的事件时刻都 ≥ 本行时刻（走原路径），或第一行之前没有事件 ⇒ 结构性 0 漂移。这条不只靠推理：`baseline-run` **1220/1220 · 漂移 0/0**、指纹 **4229 行 · 差异 0**。

---

## 3. 新增 C683（六组，全部来自生产件）

`_scripts\test-engine.mjs`（+116 −0，接在 C682 之后、编号递增）。`sim()` 读 `runSimulation` 的 `mech['清宵']` / `targetState` / `combat` / `__EV_LOG`；对照臂与实验臂是**同一条轴**（只差事件行/进战点），符合 D199「同一条轴把字段清零再跑」的对照物要求。

| 组 | 判据 | 实测 |
|---|---|---|
| ① 形状/源码锚 | 生产件里确有两段派发：`_nextEnterT` 声明 + `if (_evT0 > _nextEnterT) break;` + `_fireEvent(_evRows[_evIdx++])` 恰 **3 处**（行首切分 / 进战点后补派 / 轴尾补派）+ `modeTLCursor(ev.t \|\| 0)` 恰 **2 处**；`combat.at/enters` 视图不变（`[0] / 1`） | 全 true（改前 html 上 ① 红 —— 见 §4 A 发） |
| ② down→enter | `down@1 → z01@2`：凝识 **0** / downed **1** / 窗口 **30** / 锁定 **3** / 标记 **0** / 命中 1 / 事件账 `["down@1:1"]` | 与语义一致（进战那层先给、倒地当拍清掉） |
| ③ **down→revive→才命中** | `down@0.5 → revive@1.2 → z01@2 → a11@3`：凝识 **0**、首击标记 **0**、锁定 **3**；与对照臂（无事件）**命中数相同**；`a11` 那一击比值恰 **1.28/1.21**、累计差 = 该击差 | 对照 `1,4,1,6420.816217966889` vs 本臂 `0,3,0,6254.868406260877`（差 **165.94781170601163**）。改前本臂是 `1,4,1,同一累计`（多给 1 层 ⇒ 累计与对照相同） |
| ④ enter→down→revive | `z01@1 → down@2 → revive@3 → a11@4`：锁定 **4** / 标记 **1** / 累计与对照**逐位相同**、倒地后不复发（凝识 0 / downed 0） | true（倒地晚于开打时，进战那层已被首击吃掉） |
| ⑤ 旧轴 0 漂移 + 零伤 | 无事件轴 `1,4,1,0` + `until 30` + 命中 3（= C682 ⑤ 同一读数）；`qingDown=1` **0,3,0**；纯事件轴 `hits/cum/eff = 0/0/0` | true |
| ⑥ 多进战点 | `seed.combatAt=[3]`：无事件臂 `enters=2 / at=[0,3] / 凝识 1 / until 33` ⇒ 排队没吃掉进战点；夹在中间的 `down@3.2 → revive@3.4` 臂 `凝识 0`（**改前 1**）、`enters=2` | true |

判据的两条纪律落实：**条件写进断言体**（链 0、`downed` 门、`_combatAt` 内容都在体里）；**期望值不抄实测**——③ 的判据是「同一击的比值 == `1.28/1.21`」与「累计差 == 该击差」，两个式子都由 `deep = 0.02×锁定 + 0.05×min(7,锁定)` 自己算出来（D187）。

---

## 4. 反向自证（文件级，独占窗口）

内存级反向做不到（机制在 `runSimulation` 的循环体里、没有开关），所以按 D173「打在**生产件**上」用文件级两发，跑完按**字节**还原（`sha256 EC0952FF…414D13 / 1,304,203 B / CRLF 0`）。

| 发 | 改坏 | 结果 | 还原 |
|---|---|---|---|
| **A：退回改前引擎** | 用改前 html 覆盖（= 事件整批派发在 `Mech.enter` 之前） | `test-engine` **失败 1 项 / 679**：**唯一红 = C683**（分组 `[形状,down→enter,down→revive→命中,enter→down→revive,旧轴0漂移,多进战点] = [false,false,false,true,true,false]`；②窗口 `-99`、③本臂 `1,4,1` 与对照同值、⑥夹中间臂 `凝识 1`）；C682 及其余 678 项全绿 ｜ `baseline-run` **1219/1220**：**唯一红 = `rotation/清宵@c0.j131Boundary`**（未核漂移 1） | 逐字节还原（sha256/字节/CRLF 三项与改后同） |
| **B：只删模态游标兜底** | 删掉补派段里的 `modeTLCursor(ev.t \|\| 0);` | `test-engine` **失败 1 项**：C683 **只形状组红**、②~⑥ 全绿；`baseline-run` **1220/1220 全绿** ⇒ 这行是**防御性写法**（现有轴的模态角色不落在受影响的拍上），只有源码锚守它 —— 如实登记，不宣称"被数值证明" | 逐字节还原 |

说明：B 发证明「形状锚 ≠ 摆设」也证明「它守的不是数字」，避免把"多跑一行"吹成机制覆盖（D205）。

---

## 5. 五闸原文（末行/汇总行）

| 闸 | 命令 | 结果 |
|---|---|---|
| 1 | `node _scripts\test-engine.mjs` | **`全部通过 (679 项)`** / exit 0（678 → 679 = +C683） |
| 2 | `node _scripts\baseline-run.mjs` | **`1220/1220 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`** / exit 0（闸0 `60 角色卡 / 394 轴卡（预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、文件面 454 件全在位；闸1b 三处逐字 `1091341`·`2319469`；闸2 19/19；闸1c verified 140） |
| 3 | `node _scripts\schema-check.mjs` | **`结论：结构契约通过`** / exit 0；`S0…S5` **H 全 0**，W = **S3 72 / S4 1**（与本批前一致，未新增） |
| 4 | `node _scripts\phase-fields.mjs` | **`RESULT: PASS —— 踩点 0 条`**；`452 条 rules（通用块 14 条 / 7 个块）／ 53 个已声明角色 ／ 24 个档位 ／ 44 个字段` |
| 5 | `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\j131\pre\fp-archive-j131-pre.json` | **`结果：60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`**；内部等价 `合计：命中 4229 行 ｜ 差异 0 行` / exit 0 |

改前档怎么来的：`git stash push -- 鸣潮伤害模拟器.html` → `migrate-fingerprint --archive-out .jxai\tmp\j131\pre\fp-archive-j131-pre.json --archive-tag=j131-pre`（tag **`j131-pre`**、git `6c6ab05`）→ `git stash pop`（sha256 回到改后值，已核）。

---

## 6. 覆盖面：哪道闸真吃得到（D205 四问）

| 闸 | 吃得到吗 | 说明 |
|---|---|---|
| 基准卡（`baseline-run` 1220） | **吃得到（本批新加的那一张）** | 新卡 `清宵@c0.j131Boundary` 的累计在改前/改后不是同一个数（45,186 vs 会多一层的值）；A 发实测该卡是**唯一**红项。既有 1219 张**看不见**（它们的轴里没有「进战点之前倒地又复活」这种形状） |
| 断言（C683） | **吃得到** | A 发：②③⑥ 与形状组真红；B 发：只有形状组红（数值面无感）—— 两条口径分开记 |
| 指纹（4229 行 / 236 段） | **看不见数值** | 0 差异 = **条件不达**：指纹 `AXES` 的 60 条链轴里没有 `down` / `revive` 事件（`evcovLong`/`lsModeLong` 带事件，但它们的队伍与轴形不碰这条边界，且改前改后逐位相同）—— 它守住的是「**没被我改坏**」 |
| 结构性 0 漂移 | 两条独立证据 | ① `_nextEnterT = Infinity` 时循环体与改前逐字同构（无事件轴 / 事件都在本行之后 / `_combatAt` 已用完）；② 闸的实测 = 1220/1220 漂移 0 + 4229 行差异 0 |

**未新增 `DATA_APPROX`**（仍 28 / wired 13）：本批只改时序，没有新的近似。

---

## 7. 新卡（数值侧的唯一落点）

`_scripts\baseline\rotations\清宵.j131Boundary@c0.json`（`rotation.extra`，见 `_scripts\baseline-gen.mjs` 的 清宵 条目）：

| 项 | 值 |
|---|---|
| 轴 | `down@0.5 → revive@1.2 → z01@2 → a11@3`（链 0，官方 spec `qingxie` + 云琅） |
| `expect` | `cum 45186` / `cumRaw 45185.931` / 2 命中（`z01` 26,065.782、`a11` 19,120.150）/ `eventCount 2` |
| 改前会是多少 | A 发里这张卡判红（多给 1 层 ⇒ 首击锁定多 1 层 ⇒ `a11` 的 deep 0.28 而不是 0.21） |
| 生成痕迹 | `baseline-gen --chars=清宵 --relock=verified --reason="J-131 …"`：`manifest.counts.rotations 393 → 394`、`manifest.relock` 新增一条 history（`oldValues []` = 既有卡数值 0 变动）、`cards/清宵.json` 只换 `generatedAt`/`engine`、`manual-checklist.md` 只刷头信息 |

---

## 8. 边界与未做（如实登记）

1. **只做「时刻排序」，不做「时间旅行」**：`Mech.enter` 的 `env` 时刻参数仍是它自己的 `_enterT`（如 0），而 `res.*` 读到的是**当时**的状态 —— 现在这个"当时"是对的（更晚的事件还没派）。若将来有人把进战点写在**轴中段**、且同一行里既有更早事件又有更晚事件，排序依然成立（每行都按 `_nextEnterT` 切），但**同一行多个进战点**仍沿用改前的"一个行只调用一次、用最早的进战点"的旧行为（`_combatAt` 的既有口径，本批不碰）。
2. **同刻仍事件优先**：`down` 与进战点同刻（`down@0`）时事件先跑 ⇒ 开战 1 层被压掉（C682 §8.3 已认可的语义，C683 ②/⑤ 钉住）。
3. **模态游标兜底行没有被数值证明**（§4 B 发）：保留它是为了"本行的命中/触发仍按本行时刻读模态"这条不变量；现有轴读不到差别。
4. **`ui-v2` 未跑、未构建 dist**（派单边界）；本批 0 行 `ui-v2` 改动。**未跑** `verify-all`、两档串行、`domtest`。
5. **行尾事故（如实记）**：本轮先用 python 的 `pathlib.write_text` 改 `_scripts\test-engine.mjs`，Windows 默认 `newline=None` 把 **LF 全量转成 CRLF**（`git diff --numstat` 立刻从 +116 变成 44,817/44,701）。按 D191 处置：`read_bytes().replace(b"\r\n", b"\n")` 写回 ⇒ `44,817/44,701 → 116/0`、`CRLF 0 / LF 44,817`，并**在最终字节上重跑了五闸**（§5 的读数全部来自行尾修好之后的跑次）。`鸣潮伤害模拟器.html` 与各 JSON 未受影响（前者用 `edit`/字节拷贝、后者由 `baseline-gen` 写）。

---

## 9. 材料

- 日志（`.jxai\tmp\j131\logs\`）：`te-pre.txt`（改前，未含 C683）／`te-c683c.txt`／`te-final2.txt`（最终字节）／`base-post2.txt`／`base-final2.txt`／`schema-final2.txt`／`phase-final2.txt`／`fp-pre.txt`／`fp-final2.txt`／反向 `rev-te.txt`（A 发）／`rev-base.txt`（A 发 baseline）／`rev-te-b.txt` + `rev-base-b.txt`（B 发）／`gen-qingxiao2.txt`（新卡生成）。
- 指纹档：改前 `--archive-out .jxai\tmp\j131\pre\fp-archive-j131-pre.json`（tag `j131-pre` / git `6c6ab05` / 60 角色 / 236 段 / 4229 行 / 事件 27）。
- 探针：`.jxai\tmp\j131\probe-compare.mjs`（改前/改后逐臂对拍）、`probe-c683.mjs` / `probe-c683-a11.mjs`（C683 预案）；引擎副本 `.jxai\tmp\j131\{pre,post}.html`（改前/改后，用于字节还原）。
- 外部依赖：`baseline-gen` 需要 `.jxai\tmp\echo_final2.json`（非仓库件）—— 本克隆从主库拷入（`73553 B` / sha256 `75D3015FEBC1345B61D53AF4DE6E720CD3F5FF967095FFFD8F2611E9B3725265`）。

---

## 10. 提交文件清单（显式路径）

```
git add -- "鸣潮伤害模拟器.html" \
           "_scripts/test-engine.mjs" "_scripts/baseline-gen.mjs" \
           "_scripts/baseline/rotations/清宵.j131Boundary@c0.json" \
           "_scripts/baseline/cards/清宵.json" "_scripts/baseline/manifest.json" \
           "_scripts/baseline/report/manual-checklist.md" \
           "_memory/MEMORY.md" "_memory/WORKLOG.md" "_work/parallel-lane-j131.md"
```

（`_backup\`、`.jxai\tmp\` 不入库；未夹带 `_export/`、`ui-v2.zip`；未推送。）