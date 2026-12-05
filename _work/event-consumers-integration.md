# 事件消费者三路集成（cons1 / cons2 / cons3）· 集成报告

- 派单：数字助理 2026-12-05 19:41（本会话为**首批事件消费者唯一集成会话**）
- 主仓库：`C:\002START\鸣潮伤害模拟器2`，起点 **`dd5ddff`**（`f2060db` ui-v2 修 + `dd5ddff` docs 之后的 HEAD）
- 三路克隆与分支（**共同基点 `9b39cb0`**，逐个 `merge-base` 核实）：

| lane | 克隆 | 分支 | 提交 | 内容 |
|---|---|---|---|---|
| cons1 | `C:\002START\ww-parallel\lane-cons1` | `parallel/cons1` | **`ce8613d`** | 丹瑾 C1「每次受到伤害减少 1 层」接 EV1 通用 `damaged`｜C668｜+2 张事件成对轴 |
| cons2 | `C:\002START\ww-parallel\lane-cons2` | `parallel/cons2` | **`034432d`** | 绯雪 C3 接 `fieldEnter` / `revive` 真事件源｜C669 |
| cons3 | `C:\002START\ww-parallel\lane-cons3` | `parallel/cons3` | **`b51ea0c`** | 千咲 `lockOn` 非伤害事件消费者 + 目标作用域（引擎/schema/phase 扩展）｜C670 |

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 合入顺序 | `12` 层**逐层 cherry-pick**（cons1 → cons2 → cons3），每层先跑四闸再合下一层 |
| 提交 | `b0cc5d5`(cons1) → `921a71a`(cons2) → `85c10cb`(cons3) → `82e93ae`(全量重生成) → `84ad36e`(checklist 戳记) → `754c31c`(docs 回执) → 末位 docs（交付 HEAD 复跑回执，即当前 HEAD） |
| 逐层四闸 | L1 **664**｜L2 **665**｜L3 **666**；每层 `baseline-run` **1202/1202 · 漂移 0/0 · exempt 1 · 闸0 ✓ · 闸2 19/19**；`schema-check` **H=0 / W73**；`phase-fields` **踩点 0** |
| 冲突 | **8 处**，逐处按语义解（无一处「选边」）：test-engine 尾块 ×2（C668→C669→C670 拼接）、`_memory/*` ×4、112 号撞号 ×2、AGENTS 段 ×1；`data\机制-状态.js` 三路**自动合并**、html 单路改动无冲突 |
| 全量重生成 | `baseline-gen --relock=verified` ⇒ 60 / 296 / 181 / 288 / **376 轴**；**60 卡去戳记 0 内容差异**、**376 张轴卡字节未变**；`relock.oldValues` **0 条** |
| 四条 KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动** |
| 指纹归因 | vs `_backup\ev-final\post\fp-archive-ev-final.json` ⇒ **60 角色 / 234 段轴 / 4067 行 · 差异 0 · 硬失败 0**（条件不达，见 §5.2）；新档 `_backup\cons-final\post\fp-archive-cons-final.json`（tag `cons-final`，4067 行） |
| 九闸（完全访问） | `verify-all --tag cons-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.4s** |
| 受限令牌档 | 子会话 **`b638b4bea06d4b7475`**（`workspace-write`，工作区 = 项目根，HEAD `82e93ae` 跑前=跑后）四闸 **exit 0**（666 / 1202·漂移 0-0 / H=0 W73 / 4067·差 0），**12 件受测件 sha256+字节 0 项不一致**；唯一跳过 = C454 CLI 子判据 `EPERM`（跳过 ≠ 通过，完全访问档已补） |
| 编号 | C668 / C669 / C670 **一字未改**；112 号 §7.134（cons1）/ §7.135（cons2，顺延）/ §7.136（cons3，顺延）/ 集成 §7.137；98 号 §46（cons1）/ 集成 §47；**无新增 J 号**，`DATA_APPROX` 仍 **28 / wired 13** |
| 未做 | 未构建 `ui-v2/dist`；未夹带 `_export/`、`ui-v2.zip`；未推送（仓库无远程） |

---

## 1. 合入方式

```
git fetch C:\002START\ww-parallel\lane-cons{1,2,3} parallel/cons{1,2,3}:refs/remotes/lane/cons{1,2,3}
git cherry-pick ce8613d   # → b0cc5d5
git cherry-pick 034432d   # → 921a71a
git cherry-pick b51ea0c   # → 85c10cb
node _scripts\baseline-gen.mjs --relock=verified --reason="…"   # → 82e93ae
```

每层 cherry-pick 完成后**先跑四闸**（`test-engine` / `baseline-run` / `schema-check` / `phase-fields`，输出全部重定向到 `.jxai\tmp\cons-final\L*-*.txt`，只读末行与失败项），绿了才合下一层。

### 1.1 逐层读数（原文末行）

| 层 | test-engine | baseline-run | schema-check | phase-fields |
|---|---|---|---|---|
| L1 cons1 | `全部通过 (664 项)` | `1202/1202 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1` | `结论：结构契约通过` | `RESULT: PASS —— 踩点 0 条` |
| L2 cons2 | `全部通过 (665 项)` | 同上 `1202/1202` | 同上 | 同上 |
| L3 cons3 | `全部通过 (666 项)` | 同上 `1202/1202` | 同上 | 同上 |

`baseline-run` 闸2 内嵌：**闸0** `60 / 376 / 296 / 181 / 288 / 1`，**闸1b** 三处逐字，**闸2** 19/19（L1 起即为 376 轴，cons1 的两张新卡当层已进卡网）。

---

## 2. 三路机制落地（代码面摘要）

### 2.1 cons1（C668）丹瑾 C1 受击掉层 —— **纯数据消费者，引擎 0 行**

```js
// data\机制-状态.js · DATA_STATES.丹瑾.rules
{ on: "damaged", chainMin: 1, if: "res.朱蚀 > 0", take: { 朱蚀: 1 } }
```

- **0 层门不可省**：`take → _set` 只夹上限、不夹下限（0−1 会写成 −1）；窗外由 `_fireEvent → stackStep` 先清过期层，规则看不到层就挡。
- **时序**：6 秒窗内每次受击连续扣 1，不刷新窗（`decay:"refresh"` 只在 `gain` 时刷）；同刻按轴序且**事件早于该刻命中**（EV1 原契约）；事件行不进播放表 ⇒ 0 命中 / 0 伤害。
- **卡网**：`rotation/丹瑾@c1.djC1NoDamaged` **43,620**（7 命中，`z11` 吃 6 层）↔ `rotation/丹瑾@c1.djC1Damaged` **42,122**（7 命中，`z11` 前 3 条 `damaged`，吃 3 层）；生成器/比较器的 `fullRow` 对事件行**原样透传**（不补 `mult/times/skill`），技能行默认值不变。
- 既有断言改口：C350 `rules === 3 → 4`（C1 gain / C1 damaged take / C2 写 / C2 撤），判据未放宽。

### 2.2 cons2（C669）绯雪 C3 接 `fieldEnter` / `revive` 真事件源 —— **引擎 0 行**

```js
// DATA_STATES.绯雪.res：初值仍取 C665 的轴级输入口径
fxJoinAt:   { max: 9999, init: "axisVal('fxJoinAt')" },
fxReviveAt: { max: 9999, init: "axisVal('fxReviveAt')" },
// 真事件源
{ on: "fieldEnter", chainMin: 3, set: { fxJoinAt: "t" } },
{ on: "revive",     chainMin: 3, set: { fxReviveAt: "t" } },
// 两秒轮询：判据一字未改，只把读口换成角色时间戳资源
{ on: "hit", phase: "pre", anyChr: true, chainMin: 3,
  if: "!res.fxJoinDone && ((res.fxJoinAt >= 0 && t >= res.fxJoinAt + 2) || (res.fxReviveAt >= 0 && t >= res.fxReviveAt + 2))",
  gain: { 雪锈: 1 }, set: { fxJoinDone: true } }
```

- **初始编队仍不自动派发 `fieldEnter`** ⇒ 无事件轴旧行为一位不变（默认 `fxJoinAt=0`、3 链仍 2.0s 补 1 层）；中途编入/恢复意识时先把轴级时间戳设 `-1`，再插事件行。
- 两来源继续共用 `fxJoinDone`（整条轴最多通过该方式获得 1 层）。
- 既有断言改口：C665 形状断言从 `axisVal('fxJoinAt')` 改 `res.fxJoinAt`（行为用例仍覆盖轴级手填）；C655 规则索引 3→5 / 4→6（因插入两条事件规则），判据未放宽。

### 2.3 cons3（C670）千咲 `lockOn` 非伤害事件消费者 —— **本批唯一引擎改动**

原文（`1508.json` skill[2]）四种附加方式：共鸣技能命中 / 齿轨轮回一定时间内命中 / 收弦命中 / **锁定目标**。本批补最后一条：

| 面 | 改动 |
|---|---|
| 目标身份 | `monTargetKey` / `currentTargetKey` / `canonTargetKey`：单怪用 monId（名字兜底），队列用 `id#下标` 稳定键；显式 name/id 归一；`__targetKey` 非枚举（不进存档/诊断） |
| 目标作用域资源 | `st.tres[targetKey]` 分目标记账 + `st.tresInit`；`st.res` 始终是**当前目标镜像**；`_env` 对 `targetScoped` 资源给只读视图、`_set` 写目标袋 |
| 同步点 | 模拟开始 / 每个事件开始结束 / 每个真实命中开始 / 转火清层后 / 模拟结束 |
| 事件真实附加账 | `eventStep` 每条事件先 `attachClear()`；`_applyTargetStep` 正向附加写 `{t,target,name,add,by}`；旁路账输出 `target/attached/targetRes` |
| 事件 when 窄门 | `_eventWhen`：事件档只认 `effAny` / `attachedReal` 的**本事件真实附加账**，不读技能声明 / `CHARS[].effects` / 上一命中残留 |
| 数据 | `jiaoUntil` / `c1FixDone` 加 `targetScoped:true`；新增 ①b `on:"lockOn" if:"evSelf"`（写 30 秒绞痕窗 + `ledgerOnly` 真实附加账）与 ⑥a-lock（`when.effAny:["虚无绞痕"]`，写 `qx_c1_atk` / 带 `target:"{evTarget}"` 的 `qx_c1_fix`） |
| 静态闸 | `phase-fields` 五档事件矩阵补 `when`；`schema-check` 新增 S2 `targetScoped` 布尔且禁与 `stack` 同用、S5c-2 事件 `when` 只允许 `effAny/attachedReal`（并校验引擎有 `_eventWhen` 与调用点）、lockOn 的 `target/targets` 必须 `ledgerOnly`、`buff.target` 形状与 `{evTarget}` 只许 hit/lockOn；运行时对**所有事件类型**的异目标非 ledgerOnly 写入 fail-closed |
| 既有断言改口 | C658 `ledgerTargets` 2→3；C649 `apxLack` 判据改「含一定时期内 + 已由 parallel/cons3 接入」（lockOn 已实现），判据未放宽 |

引擎 HTML 改动 **+209 / −24**，函数存在性已核：`monTargetKey` / `currentTargetKey` / `canonTargetKey` / `_eventWhen` / `eventStep` / `_fireEvent` 各 1 处、`attachClear` 10 处、`targetScoped` 17 处、`__targetKey` 3 处；html 1,262,373 B（与 cons3 自测字节一致）。

---

## 3. 冲突逐处语义解（8 处，不选边）

| # | 层 | 文件 | 冲突形态 | 解法 |
|---|---|---|---|---|
| 1 | cons1 | `_memory/WORKLOG.md` | HEAD（`dd5ddff` 的 ui-event 行） vs cons1 行 | **两行全留**：cons1（18:53）在上、ui-event（18:51）在下（时间倒序） |
| 2 | cons2 | `_memory/MEMORY.md` | cons1 条 vs cons2 条 | 两条全留（cons1 前、cons2 后） |
| 3 | cons2 | `_memory/WORKLOG.md` | 同上 | 两行全留（表头只一份） |
| 4 | cons2 | `_scripts/test-engine.mjs` | C668 整块 vs C669 整块 | 删标记、**C668 → C669** 顺序拼接（块内 `let c66x/n66x`、`const eng66x` 各自块作用域，无同名冲撞）；`node --check` 通过 |
| 5 | cons2 | `机制交流/112-*.md` | 两条都写 `## 7.134` | **cons1 保留 §7.134**，cons2 顺延 **§7.135**；同步 MEMORY/WORKLOG 里 cons2 条的引用（`§7.134 → §7.135`） |
| 6 | cons3 | `AGENTS.md` | HEAD（cons1 的「最新进度」段）vs cons3 段 | **cons3 段在上、cons1 段在下**（最新在前）；cons3 段内 `112 号 §7.134 → §7.136` |
| 7 | cons3 | `_memory/{MEMORY,WORKLOG}.md` + `112-*.md` | 撞号同上 | MEMORY/WORKLOG 两行全留（cons2 前、cons3 后）；112：cons2 §7.135 保留、cons3 顺延 **§7.136**；98 号 §9.13 索引 `见 C658 / C670 与 112 号 §7.134 → §7.136` |
| 8 | cons3 | `_scripts/test-engine.mjs` | C668+C669 vs C670 | 删标记、**C670 追加在最后**（C668→C669→C670）；`node --check` 通过，666 项实证 |

**自动合并**（无冲突但已逐处核过）：`data\机制-状态.js`（丹瑾 `damaged` 规则 / 绯雪两时间戳 + 两事件规则 / 千咲 lockOn ①b+⑥a-lock 三处并存，行号 2321、2416、4059、5576、5580）、`机制交流/98-*.md`（cons1 §46 / cons3 §9.13 改动互不重叠）。

`_work/parallel-lane-cons2.md` 中「新增 §7.134 落地回执」一行**加注**「（与 lane-cons1 撞号，集成时顺延 §7.135）」，其余 lane 报告原样保留（历史产物）。

---

## 4. 全量重生成

```
node _scripts\baseline-gen.mjs --relock=verified --reason="cons 三路集成（C668 丹瑾damaged / C669 绯雪fieldEnter-revive / C670 千咲lockOn目标隔离）：新增受击成对轴，既有卡数值 0 漂移、仅戳记刷新"
```

| 项 | 结果 |
|---|---|
| counts | **60 角色 / 296 单技能 / 181 对比 / 288 注入 / 376 轴**（exempt 1） |
| 变动面 | 60 张角色卡（**仅 `generatedAt` / `engine` 戳记**）+ `manifest.json`；**376 张轴卡字节 0 变动**、`manual-checklist.md` 只有头信息（生成时间 / 引擎哈希）随重生成刷新（单独一笔补提交） |
| 去戳记自证 | 60 卡逐张与 `HEAD` 版比对（剔除 `generatedAt` / `engine` 整块）⇒ **内容差异 0 张** |
| `relock` | `mode: verified`，`oldValues` **0 条**（本批**数值变动文件数 = 0**，无 from→to 可记；不按 wave5/wave6「先回退数值变动文件」做，回退只会把戳记退回去）；`history` 滚动 10 条 |
| 四条 KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜`plan_zanfei_50s_ref` **5,495,161**｜`plan_jin_60s_ref` **3,761,131** —— 一位未动 |

---

## 5. 指纹归因

### 5.1 读数

`node _scripts\migrate-fingerprint.mjs --vs-archive _backup\ev-final\post\fp-archive-ev-final.json` ⇒

```
合计：命中 4067 行（阈值 |Δ| < 1e-9）｜差异 0 行
结论：逐位等价 ✅
```

新档：`_backup\cons-final\post\fp-archive-cons-final.json`（`ww-fp-archive/1`｜tag `cons-final`｜git `85c10cb`｜60 角色 / 234 段轴 / **4067 行**）。

### 5.2 为什么 0 差异是「条件不达」而不是「没事」（D396）

三条独立证据（与 ev-final 批同口径，本批未变）：

1. `migrate-fingerprint.mjs` 全文 **0 处 `event`** —— 指纹工具不产生事件行；
2. 376 张 `rotations/*.json` 里**只有 1 张含 `"event"`**（cons1 的 `丹瑾.djC1Damaged@c1.json`，3 条 `damaged`；对照臂 `djC1NoDamaged@c1.json` 是零事件臂），其余 375 张 **0 处 `"event"`**；
3. `data\方案-预设.js` **0 处 `event:`** —— 四条方案轴（含两条参考轴）都不写事件。

⇒ **事件消费者本批改变的是「有事件行时」的行为**，而指纹轴与方案轴都没有事件行，故 0 行差异。该性质不能由指纹证明，由下列三层守：

| 机制 | 行为守门 | 卡网守门 | 指纹 |
|---|---|---|---|
| C668 丹瑾受击掉层 | C668 六组（含反向摘规则） | `丹瑾@c1.djC1NoDamaged 43,620` ↔ `djC1Damaged 42,122`（文件级 `take:1→0` ⇒ **1201/1202**，唯一红 = 新受击卡） | 丹瑾在 AXES，但轴无事件 ⇒ 0 行 |
| C669 绯雪真事件源 | C669 五组（含反向摘两条事件规则） | `绯雪@c3.fxC3JoinBoundary`（C665 两秒窗）+ 既有 7 张绯雪轴 | 绯雪**不在** AXES ⇒ 指纹结构性看不见 |
| C670 千咲 lockOn | C670 六组（30 秒刷新 / C1 / 无 lockOn / 同刻 / target 分目标 / 反向四发） | `qxLineWin/qxLineExpire` 等既有千咲轴（事件行不进卡） | 千咲在 AXES，但轴无 `lockOn` ⇒ 0 行 |

**建议下一批**：补一条**指纹事件轴**（如丹瑾全轴带 `damaged`、或洛瑟菈全轴带 `modeSwitch`），把「事件行在真实长轴上不改变数字 / 只改该改的数字」纳入指纹覆盖面。

---

## 6. 九闸（完全访问档）

`node _scripts\verify-all.mjs --tag cons-final --vs-archive _backup\cons-final\post\fp-archive-cons-final.json`：

```
[PASS] fingerprint          4067 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1202/1202 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          666 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 73（S3 72 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
── 9 项：9 通过 / 0 失败 / 0 跳过｜耗时 60.4s
```

明细：`_work\verify\cons-final\*.log`。

**交付 HEAD `754c31c` 复跑**：`--tag cons-final-head --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.9s**（逐项读数与上表逐字相同：指纹 4067/差 0｜vs-archive 差 0｜baseline 1202/1202·闸0 ✓·闸2 19/19｜test-engine 666｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9），明细 `_work\verify\cons-final-head\*.log`。

---

## 7. 受限令牌档（串行四闸 + 受测件哈希）

子会话 **`b638b4bea06d4b7475`**（`workspace-write`，工作区 = 项目根，**HEAD `82e93ae` 跑前=跑后**），全程未提权。

### 7.1 回执：四闸 exit 0

| 闸 | exit | 关键读数（原文） |
|---|---|---|
| `node _scripts\test-engine.mjs` | **0** | 末行 `全部通过 (666 项)`；`FAIL` 行 **0** 条；**唯一跳过 = C454 的 CLI 子判据 `EPERM`（跳过 ≠ 通过，完全访问档已补）** |
| `node _scripts\baseline-run.mjs` | **0** | `汇总：1202/1202 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 5674 ms`；`结论：✓ 全绿（退出码 0）` |
| `node _scripts\schema-check.mjs` | **0** | `结论：结构契约通过`；**H 全 0**；W **73**（S3 72 / S4 1） |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\cons-final\post\fp-archive-cons-final.json` | **0** | `合计：命中 4067 行（阈值 |Δ| < 1e-9）｜差异 0 行`；`结论：逐位等价 ✅` |

闸2 内嵌读数（原文）：**闸0** `60 角色卡 / 376 轴卡（其中预设方案 4） / 单技能 296 / 对比 181 / 注入 288 / exempt 1 —— 与 manifest.counts 六项逐项相等；文件面 436 个全部在位、全部可解析；角色名 60 个一致`｜**闸1b** `✓ 三处逐字相等`｜**闸2** `19 类`；checklist `1202 条（verified 140 / pending 1061 / exempt 1）`。

### 7.2 受测件守恒

| 项 | 结果 |
|---|---|
| 受测 **12 件** sha256 + 字节（跑前 vs 跑后） | **不一致项数 0**（`hash-pre.txt` 与 `hash-post.txt` `Compare-Object` **0 行差异**） |
| 独立复算 | 集成会话另算一遍（`.jxai\tmp\cons-final\hash-main.txt`），与子会话 `hash-pre.txt` **逐件逐位相同** |
| HEAD 跑前 / 跑后 | `82e93ae061da2ef0b8e0b2437c6a867dfa1e8350` = 同值 |
| `git status --porcelain` 跑前 / 跑后 | 跑前 = `112`/`98` 两处文档 M + checklist M + `?? _export/`、`?? ui-v2.zip`；跑后多出 `AGENTS.md` / `MEMORY.md` / `WORKLOG.md` 三处 M —— **全部是集成会话的文档回写**，12 件受测件 **0 变动** |
| `_scripts\baseline\report\manual-checklist.md` | 跑前跑后均被 `baseline-run` 重写（头信息取 manifest 的 `generatedAt` / `engine`），当前 `sha256 8CF66C6E…D17274` / 254,856 B；随重生成单独补提交 |

抽报关键件（跑前=跑后）：`鸣潮伤害模拟器.html` = `C5D65659…AF864F` / 1,262,373 B；`data/机制-状态.js` = `98CE435F…A24407` / 764,206 B；`_scripts/test-engine.mjs` = `D0D618FF…DE574` / 3,306,331 B；`_scripts/baseline/manifest.json` = `81E375F8…F5052D` / 181,221 B。

日志目录：`.jxai\tmp\cons-final-sandbox\`（`te.txt` / `base.txt` / `schema.txt` / `fp.txt` / `hash-pre.txt` / `hash-post.txt` / `state-pre.txt` / `state-post.txt`）。

**两档项数一致**：**666 / 666**、**1202 / 1202**、**4067 / 4067**、H=0 / H=0。

---

## 8. 边界与未做

1. **事件行不进任何基准卡/指纹轴**（cons1 的两张新卡除外）⇒ 指纹 4067 行差异 0 是**条件不达**，见 §5.2。
2. **C670 的 C1 固定伤害边界**（照 cons3 登记）：`c1FixDone` 在 lockOn 事件即置位，`qx_c1_fix` 只对**同刻、目标匹配的真实命中**生效；若同刻无匹配命中（含锁定的是队列中非当前目标），事件仍零伤但该目标一次性标志已消耗（三态关闭 `qx_c1_fix` 时同样消耗）。若要「跨刻待结算」需另案实现 pending fix。
3. **多目标缺省 target** 与单目标一致（缺省取当前目标）；若要求多目标 fail-closed 需加队列长度门槛并补反例。**同刻多个非当前目标 lockOn** 不支持（`qx_c1_fix` 同 id 后写覆盖前写）。
4. **千咲「施放齿轨轮回一定时间内命中」仍未建**（原文无时长）⇒ `DATA_APPROX.qianxiao_void` 只剩这一条缺口。
5. **`fieldEnter` 不自动派发**：初始编队无事件源，t=0 行为不变（C669 ④ 钉住）；这也是「旧轴零回归」的前提。
6. **`hpAfter` / `target` 仍只作表达式与旁路账**（扣血/死亡判定属另一批）。
7. **未构建 `ui-v2/dist`**（派单明确「暂不构建 dist」）；未跑 `ui-v2` 全量测试（本批 0 行 ui-v2 改动）。
8. **`_export/`、`ui-v2.zip` 未触碰、未入库**；仓库无远程、未推送。

---

## 9. 编号与登记

| 项 | 处理 |
|---|---|
| C668 / C669 / C670 | **一字未改**（cons1/cons2/cons3 各自编号） |
| 112 号 | cons1 **§7.134**（保留）｜cons2 原写 §7.134 **⇒ §7.135**｜cons3 原写 §7.134 **⇒ §7.136**｜集成回执 **§7.137** |
| 98 号 | cons1 **§46**｜集成 **§47**（cons3 只改既有 §9.13 / §36.2 等条目，无新 §） |
| J 号 | **无新增**（本批三路都没有新登记；cons3 是把既有 `qianxiao_void` 的「锁目标」缺口销账） |
| `DATA_APPROX` | cons1 **+0/−0**（28/13）、cons3 描述改为只剩齿轨轮回时长，条数不变 ⇒ **仍 28 条 / wired 13** |
| 26 号 | cons1 加了 **§4.147 / D475~D476**（已在合入时随层落地）；cons2/cons3 未动 |

---

## 10. 文件清单（本会话提交面）

| 提交 | 文件 |
|---|---|
| `b0cc5d5`（cons1） | `data\机制-状态.js`／`_scripts\{test-engine,baseline-gen}.mjs`／`_scripts\baseline\comparators.mjs`／`_scripts\baseline\cards\丹瑾.json`／`_scripts\baseline\rotations\丹瑾.djC1{No,}Damaged@c1.json`／`_scripts\baseline\manifest.json`／`_scripts\baseline\report\manual-checklist.md`／`机制交流\{98,112,26}`／`_memory\{MEMORY,WORKLOG}.md`／`AGENTS.md`／`_work\parallel-lane-cons1.md`（16 文件 / +1012 −716） |
| `921a71a`（cons2） | `data\机制-状态.js`／`_scripts\test-engine.mjs`／`机制交流\{98,112}`／`_memory\{MEMORY,WORKLOG}.md`／`_work\parallel-lane-cons2.md`（7 文件 / +293 −12） |
| `85c10cb`（cons3） | `鸣潮伤害模拟器.html`／`data\机制-状态.js`／`_scripts\{test-engine,schema-check,phase-fields}.mjs`／`机制交流\{98,112}`／`_memory\{MEMORY,WORKLOG}.md`／`AGENTS.md`／`_work\parallel-lane-cons3.md` + cons2 报告注记（12 文件 / +652 −80） |
| `82e93ae`（重生成） | `_scripts\baseline\cards\*.json`（60）／`_scripts\baseline\manifest.json`（61 文件 / +253 −418） |
| `84ad36e`（生成件） | `_scripts\baseline\report\manual-checklist.md`（仅头信息：生成时间 / 引擎 `85c10cb`） |
| 末位 docs | `_work\event-consumers-integration.md`／`机制交流\112-*.md` §7.137／`机制交流\98-*.md` §47／`AGENTS.md`／`_memory\{MEMORY,WORKLOG}.md`（`754c31c` 集成回执 + 交付 HEAD 复跑回执＝当前 HEAD） |

**未夹带**：`_export/`、`ui-v2.zip`（两者跑前跑后均为 `??` 未跟踪）；`_backup/` 按 `.gitignore` 不入库（指纹存档只留盘）。