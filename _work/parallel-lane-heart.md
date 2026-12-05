# parallel/heart · 心【敕令】自动消费实现批（C688）

- **工作区**：`C:\002START\ww-parallel\lane-heart`
- **分支**：`parallel/heart`
- **基线**：`f62fb7a`（`docs(audit): 补记 count-final 两档验收`）
- **范围**：心 1311.json skill[3]【引枢作清辉】「敕令」段 —— 资源（21 层 / 45 秒 / down 清层）＋ **通用「资源自动消费」执行器**（3 秒窗 / 固定秒桶 / 下一整秒 / 每秒 1 层 / 真实时刻生成飞阙 / 飞阙不续自己的窗 / 停止即不排程）＋ `DATA_DUET` 遗留映射修正 ＋ C688 ＋ 7 张成对轴。
- **未跑**：`verify-all`、两档串行（受限令牌档）、`domtest`；**未构建** `ui-v2/dist`、未动 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）。

---

## 0. 结论先行

| # | 项 | 结论 |
|---|---|---|
| ① | 转相 21 层 / 上限 21 / 45 秒到期整窗移除 / `down` 清层 | **数据侧**两条规则 + 六条 `res`（层数 / 到期 / 世代 / 开窗 / 秒桶 / 下次消费）。转相沿用 J-106 的解锁门（`res.zxReady > 0`）⇒ 没解锁的转相不给层（与「转相附加 5 层电磁」同一条 `if`）。 |
| ② | 在场角色真实正伤害后开 3 秒窗，固定秒桶每秒最多刷 1 次 | 引擎 `_consumeArm`：判据 = `dmgVal > 0` ＋ 非派生命中 ＋ 非飞阙自己；`bucket = floor(t)`，**同桶第二发不刷新**。 |
| ③ | 下一整秒首次消费、每秒至多 1 层、真实时刻生成 r02 | 引擎 `_consumeTick`：首道 = `floor(t)+1`，之后每 +1 秒一道；每道扣 1 层，并把那条 `r02` **按真实时刻插回同一遍遍历**（复用 `spliceRuntimeEvents`）。 |
| ④ | 飞阙 = 完整真实协同命中；飞阙伤害不刷新自己的窗 | 生成的 `r02` 行 **`auto:false` / `coop:true`**：普通 Buff（含 `onCoopHit` 协同窗）照常触发，伤害/`buffIds` 与「手写同一发飞阙」**逐位相同**（C688 ⑧ 用高天共奏两侧对拍）；开窗入口把 `consumeTick` 行与手写 `r02` 一起排除。 |
| ⑤ | 0 层 / down / 45 秒到期 / **再次转相** ⇒ 立即停止后续排程、不生成 0 伤幽灵行 | **世代号 + 到点复检**：转相/`down`/到期各把 `chilingGen` +1；已排下的 tick 行到点验票失败就 `continue` **整行丢掉** —— 不进命中、不进账本、不进曲线（结构性，不是靠 `dmg>0` 过滤）。 |
| ⑥ | 清理 `DATA_DUET.chars.心.gainCond` 的 r02 遗留映射 | 核过技能库（心 40 条）：真正承载转相的是独立 code **`转相`**（mult 0 / hits [0]），`r01` = 万阙垂天、`r02` = 飞阙 ⇒ 映射改为 `["转相"]`，并把「为什么不能留 r02」写进注释。连带 4 条把 `r01` 当同奏来源的旧测试改口（C69 / C289 / C378 / C386·C392 的 cap 轴）＋ 1 张对比卡。 |
| ⑦ | 新卡 / 闸 | 7 张成对轴（On / Off / Stop / Down / Expire / NoSelf / Dense）；**C688** 十三组判据；五闸：`test-engine` **683**｜`baseline-run` **1227/1227**｜`schema-check` **H=0 W73**｜`phase-fields` **457 rules·踩点 0**｜`migrate-fingerprint` **4229 行 / 自比差 0 / 对 pre 档 1 行（登记 1、硬失败 0）**。 |

**数字面：四条 KPI 一位未动**（`plan_jin` **1,091,341**／`plan_zanfei` **2,319,469**／50s **5,495,161**／60s **3,761,131**）；**既有 394 张轴卡逐字节不变**（`git status` 里没有任何既有 rotation 文件变动），新增 7 张。

---

## 1. 原文与口径

`_scripts\_appfeng-cache\1311.json` `skill[3]`【引枢作清辉】「敕令」段逐字：

> 「施放【转相】时，心将同时获得21层【敕令】，上限21层，持续45秒，持续时间结束移除全部层数。
> 队伍中在场角色造成伤害后，心将在后续3秒内自动消耗【敕令】，该效果每秒至多获得1次，重复获得时刷新该效果持续时间：
> · 消耗【敕令】时，从万相神宫召唤【飞阙】对目标进行一次协同攻击，造成导电伤害。
> · 每秒至多自动消耗1层【敕令】。
> · 通过【飞阙】造成的伤害不会获得该效果。
> · 心失去意识时，移除全部【敕令】。」

Wu 2026-12-06 六条口径（派单正文）与落地位置的对应关系，逐条见 §2 / §3。

**飞阙的伤害条**（`data\角色-技能.js`）：`r02` = `name:"飞阙伤害"` / `type:"共鸣技能"` / `castTypes:["共鸣解放"]` / `coop:true` / `mult:11.37`。**转相** = 独立 code `转相`（`name:"共鸣解放·转相"`，mult 0 / hits [0]，J-106 起的零伤形态切换行）。

> ★ 与 `parallel/field` 报告的一处差异（如实记）：field 报告写「`skillInfo` 的飞阙 Lv10 = 11.37%」；本批复核 `1311.json` 的 `skillInfo[飞阙伤害].array` 末位是 **20.74%**（Lv10），而生产件 `r02.mult` 一直是 **11.37**。本批**不改这个数**（不是本批授权范围，且改它会动所有手写飞阙的卡），登记在 §8「边界」。

---

## 2. 引擎（`鸣潮伤害模拟器.html`，+170 −8 行，LF 0 CRLF）

新增**通用「资源自动消费」执行器**，唯一声明来源 = `DATA_STATES[x].autoConsume`，**不认角色名**（C688 ① 用「执行器块里 0 处 `"心"` / `'心'`」钉住）。

| 处 | 名字 | 职责 |
|---|---|---|
| 1 | `Mech.stateSet(map, chr, rid, v, t)` | **声明侧 `res` 的唯一引擎写口**：与规则侧 `set` 走**同一个** `_set`（夹上限 / 目标作用域 / 层数簿记）。没声明过这条资源就返回 `null`（**不补建**，与 `stackLive` 同一条纪律）。 |
| 2 | `_consumeSpecs` | 每场模拟解析一次：队内**声明了 `autoConsume` 且 `res` 里有那条 stack、技能库里有 `emit` 那条 code** 的角色才启用（fail-closed）。 |
| 3 | `_consumeArm(ev, t)` | ② 开窗：`dmgVal > 0`（真实正伤害）＋ 非 `auto` ＋ 非 `consumeTick` ＋ 非飞阙（`excludeSelf`，含**手写** `r02`）⇒ `chilingArm = t + 3`；`bucket = floor(t)`，同桶只刷一次；无待发 tick 时排「下一整秒」。 |
| 4 | `_consumeTick(ev, t)` | ③ 到点消费：验世代票 → 先结 45 秒到期 → 0 层/窗停/作废 都 `return false`（整行丢弃）；合法则扣 1 层、记 `consumeLog`，必要时续排 `t+interval`。 |
| 5 | `_consumeExpire(t)` | 45 秒到期：清层 + 关窗 + 清下次消费点 + **世代 +1**（作废已排程）。 |
| 6 | `_consumePush(sp, t, curEv)` | 排一条 tick 行（**唯一插入口**）：`{t, chr, skill:"r02", consumeTick:true, consumeGen}`，经 `spliceRuntimeEvents` 按真实时刻插回**同一遍**遍历。 |
| 7 | 主循环 | 每行开头 `_consumeExpire(t)`；`ev.consumeTick && !_consumeTick(...)` ⇒ `continue`（**0 伤幽灵行不存在**）。主命中之后 `dmgVal > 0` ⇒ `_consumeArm`。 |
| 8 | 隔离 | tick 行在 8 处按「不是有人上场」处理：`nextChrMap` 前瞻、`_autoSummonArm` 触发源、`nextEventOf`（forNext）、`_onfieldNow` / `_hitOpts.onfieldChr`、同奏块（`duet`）、相里要追击、`shieldOnHit`。全部是 `!ev.auto && !ev.consumeTick` 的形状 —— **没有 tick 行时逐位等价**。 |

**为什么不新造一套时间队列**：`planAutoSummons`（J-115b）已经有了「真实时刻插回同一遍遍历」的 `spliceRuntimeEvents`；本批只补「按秒消费 + 可作废」这两件。**停机靠世代号而不是删行**，是因为行一旦插进数组就删不动（遍历中途）。

**为什么飞阙是 `auto:false`**：`TL.triggerBuffs` 对 `auto` 事件只放行 `onCoopHit`，而 Wu ④ 要「完整真实协同命中、正常触发普通 Buff」⇒ 生成行必须是「一次真实命中」。副作用（`_onfieldNow` / `nextChrMap` / 同奏块）逐处隔离，见上表第 8 行。

---

## 3. 数据（`data\机制-状态.js`，+82 −2 行）

### 3.1 `DATA_STATES.心.res`：六件（`chiling` / `chilingUntil` / `chilingGen` / `chilingArm` / `chilingGainSec` / `chilingNext`）

- `chiling`：层数真身（`max:21`）；`chilingUntil`：到期时刻（转相 + 45）；`chilingGen`：排程世代；
  `chilingArm`：消费窗到期（-1 = 无窗）；`chilingGainSec`：最近刷新的**固定秒桶**（-1 = 从未）；
  `chilingNext`：下次消费时刻（-1 = 无排程）。
- 为什么拆六条而不是塞一个对象：执行器与规则必须读**同一份**状态（`runSimulation().mech["心"]` 就是真身），
  而规则侧只能读写 `res` 标量。每条的 `note` 都写了它在原文/口径里对应哪一句。

### 3.2 `DATA_STATES.心.autoConsume`（新声明）

```js
autoConsume: {
  stack: "chiling", emit: "r02",
  armWindow: 3, bucket: 1, interval: 1, excludeSelf: true,
  why: "1311.json skill[3]「敕令」段逐字 + Wu 2026-12-06 六条口径",
}
```

`excludeSelf` 是**被引擎读的**（`sp.excludeSelf`，缺省 true），C688 ⑩ 用 `excludeSelf=false` 反向证明它不是死字段。

### 3.3 两条规则

| 规则 | 内容 |
|---|---|
| `on:"hit", phase:"pre", when:{skill:"转相"}, if:"res.zxReady > 0"` | `set:{ chiling:21, chilingUntil:"t + 45", chilingGen:"res.chilingGen + 1", chilingArm:-1, chilingGainSec:-1, chilingNext:-1 }` |
| `on:"down"` | `set:{ chiling:0, chilingUntil:0, chilingGen:"res.chilingGen + 1", chilingArm:-1, chilingGainSec:-1, chilingNext:-1 }` |

### 3.4 `DATA_DUET.chars.心.gainCond` 修正（口径⑥）

- 旧值 `["r01","r02"]` → 新值 `["转相"]`；`via` 同步改写；注释里写清「核过技能库：转相是独立 code」「不能静默保留 r02」。
- **连带改口 4 条测试**（判据未放宽，只是把「同奏来源」从 r01 换成原文 code）：
  `C69`（心 变2→**转相**→锁暝响应）、`C289`（心 变1→**转相**→卡卡罗登场）、`C378`（执行器在位：变1→**转相** 拿到同奏）、
  `C386` / `C392` 的 `axisCap`（4 次叠层请求里的「心自己拿同奏」那一次改用 **转相**；`axisA` / `axisX` 里的 `r01` 是 C3 的 `onlySkills` 目标，**不动**）。
- **连带改 1 张对比卡**：`comp/心~卡卡罗/延1/duetSwitch`（定义在**锁暝**条目下，所以生成时要点名 `--chars=心,锁暝`）—— `r01@2` → `转相@2`，卡面 note 写清原因。

---

## 4. 卡网：7 张成对轴（`_scripts\baseline-gen.mjs`，+101 −3 行）

全部 `chains:[0]` / `mode:"电磁"` / `setOverride:{心:"none"}`（敕令的时序与套装无关，去掉套装噪声后每张卡的命中行只由敕令驱动）：

| 卡 | 轴 | 纯 r02 道数 | cum |
|---|---|---:|---:|
| `心@c0.chilingOn` | z04@0.2 → 转相@1 → a01@1.5/2.5/3.5 | 5（t=2..6） | 53,962 |
| `心@c0.chilingOff` | 同轴**删掉转相** | 0 | 50,002 |
| `心@c0.chilingStop` | 转相@1 → a01@1.5（只一发） | 3（t=2/3/4） | 45,541 |
| `心@c0.chilingDown` | ＋ `down@3` ＋ a01@5 | 2（t=2/3；t=4 整行消失） | 48,168 |
| `心@c0.chilingExpire` | ＋ a01@20/44/46.5/50（到期 46） | 5（t=21/22/23/45/46） | 57,380 |
| `心@c0.chilingNoSelf` | 转相@1 → **手写** r02@1.5/2.5/3.5 | 0（层数保持 21） | 42,123 |
| `心@c0.chilingDense` | 转相@1 → a01@1.2/1.6（同桶）＋ a01@2.4（跨桶） | 4（t=2..5） | 53,170 |

轴卡 **394 → 401**；`manifest.counts.rotations` 同步；既有 394 张**逐字节不变**（`git status` 里没有任何既有 rotation 文件）。

---

## 5. 测试：C688（`_scripts\test-engine.mjs`，+198 −10 行；`test-engine` 682 → **683**）

十三组判据（全部**相对量/结构量**，不把今天的实测值当期望）：

| 组 | 判据 |
|---|---|
| ① 形状/源码锚 | `res` 六件在位；`autoConsume` 恰七键；「转相授予」「down 清层」各 1 条；引擎侧 `Mech.stateSet` + 四个执行器函数 + 主循环两处接线逐字在位；**执行器块里 0 处角色名字面量** |
| ② 21 上限 | 1.5 秒起每 0.5 秒一发直伤连打 25 秒 ⇒ 恰 21 次消费（t=2..22）、末次剩 0 层、`chiling`/`chilingNext` 归位、**0 条 0 伤 r02** |
| ③ 3 秒停窗 / 下一整秒 / 1 秒节流 | 单发 @1.5 ⇒ 恰 `[2,3,4]`，相邻间隔恰 1 秒，窗 = 4.5 |
| ④ 同秒多段 | 同桶两发（1.2/1.6）与单发 1.2 **逐位相同**；跨桶（1.2/2.4）多 1 道 |
| ⑤ down | t=3 失去意识 ⇒ 层 0、`[2,3]`、t=4 那道整行消失、0 伤行 0 |
| ⑥ Expire | `就=46`：t=46 仍在窗内、47 不起、46.5 那拍层数清零 |
| ⑦ NoSelf | 只写手写飞阙 ⇒ 0 次消费、层数保持 21 |
| ⑧ 飞阙 = 完整真实协同命中 | 穿**高天共奏**：同刻 tick 飞阙 vs 手写飞阙 的 `[dmg, coop, auto, buffIds]` **逐位相同**，且 `gtgzzq_p5a` 协同窗同样开启 |
| ⑨ DATA_DUET 不误回能 | 变奏后 手写 `r02` / `r01` 拿到同奏 **0 次**，`转相` **1 次**；`gainCond` 恰 `["转相"]` |
| ⑩ 反向自证（内存改数据，逐项还原） | 摘 `autoConsume` ⇒ 0 道；`armWindow=0` ⇒ 0 道；`interval=2` ⇒ 相邻间隔恰 2 秒；`excludeSelf=false` ⇒ 手写飞阙也能开窗（`[1.5, 2,3,4]`）；摘「转相授予」规则 ⇒ 层数恒 0；还原后与 ③ 逐位相同 |

**文件级反向自证（临时改坏，已逐位还原）**：把 `autoConsume.stack` 改成未声明的 `"nope"` ⇒

- `schema-check` **exit 1**，唯一硬错误 `[H/S5] DATA_STATES.心.autoConsume.stack="nope" 不是已声明的资源`（新加的 S5 段有牙）；
- `test-engine` **失败 1 项 / 683**（唯一红 = **C688**）；
- `baseline-run` **1222/1227**，未核漂移 **5 条** = `chilingOn / chilingStop / chilingDown / chilingExpire / chilingDense` ——
  `chilingOff`（本来就没有转相）与 `chilingNoSelf`（本来就期望 0 道）**不变**，正好是「哪些卡真的在守这条机制」的直接证据；
- 还原后三闸全部复绿（读数见 §6）。

---

## 6. 五闸读数（`.jxai\tmp\heart\final\*`）

| 闸 | 读数 |
|---|---|
| `test-engine` | **683 项全部通过**（exit 0） |
| `baseline-run` | **1227/1227 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜用时 6.2s；闸0 **60 角色 / 401 轴卡（输出轴 397 / 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1**（与 manifest 六项逐项相等，文件面 461）；闸1b **三处逐字相等**；闸1c **verified 140 张 / 棘轮上限 140**；闸2 **19/19 全被抓到**；汇总计数断言 ✓（注入 288+exempt 1=289；输出轴 397+预设 4=401） |
| `schema-check` | **结论：结构契约通过**（S0/S0b/S1/S2/S5 **H=0**；S3 **W=72** / S4 **W=1** ⇒ H=0 · W=73，未新增） |
| `phase-fields` | **RESULT: PASS** —— 457 条 rules（通用块 14 条 / 7 块）／53 个已声明角色／**24 档位**／44 字段／**踩点 0**（455 → **457**，+2 = 本批两条规则） |
| `migrate-fingerprint` | 自比 **4229 行 / 差异 0 / 硬失败 0**；对 **pre 档**（`git worktree` 在 `f62fb7a` 现跑，`_backup\heart\pre\fp-archive-f62fb7a.json`）：**60 角色 / 236 段轴 / 4229 行 / 事件 27 · 差异行 1（登记 1 / 未登记 0）· 硬失败 0**；post 档 `_backup\heart\post\fp-archive-heart.json`（tag `heart`）自比 0 |

### 6.1 指纹归因（唯一 1 行，**纯账本**）

`心（同奏）· 链 6 · 第 22 行 t=20 谐1`：

- `buffIds` 少 `xin_c4_elem`（`buffs` 少「心4链·全队全属性+20%(30s)」）—— 因为 **`r01@19`（万阙垂天）不再凭空给【同奏】**（口径⑥），心 C4 的「获得同奏 → 全队全属性 +20%/30s」这条门槛在 t=19 不再成立。
- **该行 `dmg` 两侧相同、该轴累计 `971891.1255283912` 逐位相同**：`谐1` 是处决（固定伤害，不吃增伤区）⇒ 账本差、数字不差。
- 登记表 `_scripts\fingerprint\heart-c688-intent.json`（`scope.axes:["心"]`，`predicate.buffIdsSymDiffExactly:["xin_c4_elem"]`，`cumStrictEq:true`）；登记后 **差异行仍逐条打印**（前缀 `·`），判定 = 「差集恰等于登记集合 + 数字逐字相等 + 累计 === 」。

同批的 `C672` / `C678` 旧轴 fixture（`_scripts\fingerprint\evcov-pre.json`）按同一形状**显式重录 1 段**：`rebaselined` 5 → **6**（新增 心/同奏/@6：`fpFrom 942dfb3e → fpTo c9baade9`，`cum 971891.1255283912` 与 `rows 22` 逐位相同）；fixture 的 `axes` 里那一段 `fp` 同步更新。两条判据形状**一字未改**（仍要求 `fpFrom ≠ fpTo`、当前值恰等于重录值、其余 233 段严格相等）。

---

## 7. 语义读数（可复现的现场证据）

| 臂 | 读数 |
|---|---|
| 授予 | `转相@1` ⇒ `chiling=21` / `chilingUntil=46` / `chilingGen=1`；**未解锁的转相** ⇒ 六件全初值（层 0） |
| 3 秒窗 | 单发 @1.5 ⇒ r02 `[2,3,4]`，`chilingArm=4.5`，`consumeLog=[{2,20},{3,19},{4,18}]` |
| 连续伤害 | 1.5/2.5/3.5 三发 ⇒ `[2,3,4,5,6]`（窗被逐桶续住，仍是每秒 1 层） |
| down | `down@3` ⇒ 层 0、gen 2、`[2,3]`，t=4 那道**不存在**（不是 0 伤行） |
| 到期 | `转相@1` ⇒ 46：`[21,22,23,45,46]`；46.5 那拍层数清零（gen 2） |
| 再次转相 | tick@3 已排好、2.95 再转相 ⇒ tick@3 **被作废**（gen 2），5 秒那发重新开窗 ⇒ `[2,6,7,8]` |
| 飞阙 = 真实命中 | 高天共奏下 tick@2 与手写 r02@2：`dmg 203.724312` 两边相同、`buffIds` 逐位相同（含 `gtgzzq_p5a`）、`coop=true` / `auto=false` |

---

## 8. 边界与登记（照实）

1. **飞阙倍率口径差**：`1311.json` 的 `skillInfo[飞阙伤害]` Lv10 末位是 **20.74%**，生产件 `r02.mult` 一直是 **11.37**。本批不动（改它会让**所有手写飞阙的卡**漂移，属另一批），登记给下一批核对（`parallel/field` 报告写 11.37%，两处不一致，一并复核）。
2. **「在场角色」的判据**：本批取「手写轴行 = 在场者在行动」（与 `_onfieldNow` 同一口径），**派生命中（`auto`）不算**。因此「后台协同命中」不会开窗 —— 与原文「队伍中**在场**角色造成伤害后」一致；若将来出现「后台角色也能触发」的原文，要另立口径。
3. **固定秒桶的可见性**：`bucket=1` 时，「同桶第二发不刷新」在**1 秒粒度**的消费上结构性不可见（同桶的 `t+3` 永远落在同一个整秒区间内）—— 它在数据/诊断面可见（`chilingGainSec`），行为面由 C688 ④ 的「同桶 == 单发、跨桶 +1 道」表述，**不夸大**为「能改变次数」。
4. **`chiling*` 六条 `res` 不上面板**：经典页与 `ui-v2` 都不直接渲染 `runSimulation().mech`（只做诊断/测试读口）⇒ 不会多出 6 条资源条。
5. **本批未动**：`ui-v2`（0 行）、`_export/`、`ui-v2.zip`；未跑 `verify-all`、两档串行、`domtest`、未构建 dist（派单边界）。**受限令牌档的 `test-engine` / 两档**由集成会话补齐（本克隆没有沙箱档）。
6. **112 / 98 号**：本批**不改号**（避免与其它 lane 撞号）；结案条目由集成会话按当时的总账分配（建议 §7.150 / §58 量级，实际以集成会话为准）。
7. **`--chars` 的坑（写进报告供后来者）**：`comp/心~卡卡罗/延1/duetSwitch` 定义在**锁暝**条目下 ⇒ 只跑 `--chars=心` 会留下旧卡不重生成（本批第一次就踩到，`baseline-run` 1226/1227 唯一红就是它）。正确姿势：`--chars=心,锁暝`。

---

## 9. 变更清单（提交用）

| 文件 | 说明 |
|---|---|
| `鸣潮伤害模拟器.html` | +170 −8：`Mech.stateSet` + 执行器六函数 + 主循环两处接线 + 8 处 `consumeTick` 隔离 + `consumeLog` 输出 |
| `data\机制-状态.js` | +82 −2：心 六条 `res` / `autoConsume` 声明 / 转相授予 + down 清层两条规则 / `DATA_DUET.chars.心.gainCond` 修正 |
| `_scripts\test-engine.mjs` | +198 −10：新增 **C688**；改口 C69 / C289 / C378 / C386 / C392（同奏来源 r01 → 转相）、C357（res 6→12、rules 23→25，顺手把被行尾注释吃掉的 `st.rules` 断言改成独立断言）、C672 / C678（重录段 5→6） |
| `_scripts\schema-check.mjs` | +23：S5 新增 `autoConsume` 六条形状契约（未知键 / stack 已声明 / emit 在技能库 / 三个正数 / excludeSelf 布尔 / why） |
| `_scripts\baseline-gen.mjs` | +101 −3：7 张成对轴 + `duetSwitch` 对比卡改 `转相` |
| `_scripts\baseline\rotations\心.chiling*.json` | 7 张新卡（On/Off/Stop/Down/Expire/NoSelf/Dense） |
| `_scripts\baseline\cards\心.json` / `锁暝.json` / `manifest.json` / `report\manual-checklist.md` | 生成件（戳记 + 新卡 + `rotations 394 → 401`；`relock.oldValues` **0 条**，history 10 条） |
| `_scripts\fingerprint\evcov-pre.json` | 旧轴 fixture 显式重录 1 段（心/同奏/@6，纯账本） |
| `_scripts\fingerprint\heart-c688-intent.json` | 新增：`--vs-archive` 的内容级登记（`xin_c4_elem`） |
| `_work\parallel-lane-heart.md` | 本报告 |