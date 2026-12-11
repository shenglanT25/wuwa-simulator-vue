# B1c 统一资源模型：schema v2 + 适配器扩展（独立克隆报告）

> 执行日期：2026-12-11
> 会话：`dmg-res-model-b1c`（独立克隆，未合入主库、未推送）
> 主库：`C:\002START\鸣潮伤害模拟器2`（起点 HEAD `997fa532`）
> 克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1c`（`--no-hardlinks`，分支 `parallel/dmg-res-model-b1c`）
> 依据：`_scripts/resource-model-schema.mjs`、`_scripts/resource-model-adapter.mjs`、`_work/dmg-res-model-b1b.md` / `_work/dmg-res-model-b1b-integration.md`、`_work/resource-mechanics-unified-master-2026-12-11.md`
> 范围：**只改 schema/适配器/测试与本报告**；不改 `data/`、不改引擎、不改 UI；不跑九闸、不跑 build、不推送。

---

## 1. 结论先行

| 项目 | 结果 |
|---|---|
| 克隆独立性 | `.git` 独立（`objects/info/alternates` 不存在，`git count-objects` 全本地 pack） |
| 起点 / 分支 | `997fa532` / `parallel/dmg-res-model-b1c` |
| schema 版本 | `1 → 2`（新增 9 类结构：StateWriteDef / ResGainDef / GenericStateDef / ManualFieldDef / FormDef.role / StackDef.dur·decay / ConsumerDef.gate·icd / WindowDef.opens+收窄 / anyChr 归属；PassiveDef 扩到 conditional） |
| 适配器映射 | B1b 的 8 项必修缺口全部落地：341 条 `set`、43 条消耗侧门、1 条消耗 ICD、28 条层数时长、18 条非线性 buff、`DATA_RES_GAIN`、`DATA_STATES_GENERIC`、74 条 anyChr |
| `errors` | **0** |
| `violations` | **3**（且只有这 3 条：景燃 `lx` rules[11]/[12]/[15] 的 flag 数值写；**未改生产数据**） |
| 双向对账 | `ok=true`、`mismatches=0`（**15 项检查**全部 diff=0） |
| `blocksB1c` | **576 → 23**（−95.99%） |
| 剩余 23 条归类 | 全部 `nature=pending`（待裁），逐条写原因（§5）；无 `unmapped` / `ambiguous` 残留 |
| 未映射总数 | 1016 → **478**（超出模型 117 + 面外 334 + 待裁 23 + 数据缺陷 3 + 推断 1；逐类见 §4） |
| 生产数据 | `data/机制-状态.js`、`data/枚举-乘区.js` SHA-256 与 B1b 报告逐位相同（0 改动） |
| 九闸 / build | 按派单**未运行** |

一句话：**B1c 把「模型缺字段」这一类缺口清零**——剩下 23 条全是「数据侧待裁」（哨兵口径 / targetScoped 分桶 / 一条散文 passive），不再是模型表达不了的形状。

---

## 2. schema v2：新实体与新字段

文件：`C:\002START\ww-parallel\lane-dmg-res-model-b1c\_scripts\resource-model-schema.mjs`（115,747 B，`SCHEMA_VERSION = 2`）

### 2.1 包级（bundle）新结构

| 结构 | 字段 | 为什么需要（B1b 缺口） | 硬规则 |
|---|---|---|---|
| `scope:'character'\|'generic'` | `scope`、`whenSet`、`instantiate:'perWearer'\|'owner'` | 旧 `DATA_STATES_GENERIC` 是「套装条件包」，与角色包不是同一类东西（缺口 7） | **C22**：generic 必须写 whenSet/instantiate；角色包不得写 |
| `stateWrites[]` | 见 2.2 | 旧 `rules[].set` 没有归宿（缺口 1） | C17 / C8 / C25 |
| `manualFields[]` | `id=<角色>.resCol`、`chr`、`label`、`kind:'gate'\|'layers'`、`unit`、`hint`、`why`、`source` | `DATA_AXIS_RES_COL` 有 2 条找不到同名资源（丹瑾 彤华 / 爱弥斯 即刻响应，缺口 12） | **C24**：id 固定、label 不得与同角色资源同名 |
| `resGain` | `id=<角色>#resGain`、`res`、`cap`、`auto`、`branches[{kind:'normal'\|'coop',amount,icd,why}]`、`window{on[],icd,dur,why}` | 旧 `DATA_RES_GAIN` 的 normal/coop 两支缺 when 键（缺口 6） | **C23**：res 必须本包数值资源、分支 kind 唯一、cap/dur/icd 自洽 |

### 2.2 `StateWriteDef`（B1c 主力）

```jsonc
{ "id": "<资源id>#set<n>", "res": "<资源id>", "op": "set|add|take|clear",
  "value": { "mode": "const|expr", "value": 3 | true | "res.x + 1" },
  "on": "hit", "phase": "pre", "when": {...}, "gate": ["chain >= 1"],
  "role": "open|refresh|close|stamp",        // 仅 window/form 目标
  "clamp": { "max": 5, "min": 0 }, "thisHit": false,
  "anyChr": true, "attribution": { "by": "anyChr", "scope": "team" },
  "why": "原文摘录", "legacyRule": 11 }
```

- **区分 flag 布尔与数值**：flag 只允许 `op ∈ {set, clear}`；`set.const` 必须是布尔；`set.expr` 是纯数字字面量也判 C8（数值写伪装）；数值资源 `set.const` 必须是有限数。
- **`role`** 把窗口语义显式化：`open`（`t + N`）/`refresh`（`max(res.self, t + N)` 不刷新）/`close`（`≤0` 哨兵，含 `"-99"` 字符串）/`stamp`（`t`、自引用归一化）。
- 硬规则：**C17**（原语与值类型自洽、id 后缀与 op 一致、clear 不带值）、**C8**（flag 相对写拒绝、数值常量拒绝）、**C25**（窗口必须有 role=open|refresh 的写点）。

### 2.3 其余新字段

| 结构 | 新增字段 | 语义 | 硬规则 |
|---|---|---|---|
| `ConsumerDef` | `gate: string[]`、`icd: number` | 消耗侧的门与间隔（缺口 2/3；清宵 `jue` 的 1 秒 ICD） | SCHEMA/REF |
| `ResourceDef{kind:'stack'}` | `stack: { dur:{mode,value}, decay:'refresh'\|'layer'\|'none'\|'tick' }` | 层数时长 / 刷新/衰减（缺口 4） | **C19**：只给 stack |
| `ResourceDef{kind:'form'}` | `form: { role:'window'\|'icd'\|'stamp'\|'cond' }` | 时刻戳的语义角色（收窄的落点） | **C19**：只给 form |
| `ResourceDef{kind:'window'}` | `opens: [{on,when?,gate?,dur,refresh?}]`、`refresh`、`close{when:'expire'\|'cond',cond?,gate?}`；`init` 允许**任意负数哨兵**（-99 / -1 …） | 多开窗（同一窗被 2~4 个技能以不同时长打开）、开窗带门、条件关窗（缺口 9） | **C16**（结构）+ **C25**（dur/refresh） |
| `PassiveDef` | `kind` 增 `'conditional'`；新字段 `value`、`min`、`gate`、`onlySkills`、`onlyTypes`、`skillType`、`forChr`、`who`、`presence`、`elemType`、`effect` | 非线性 stack.buff（缺口 5）：`per+min+if+onlySkills` 型与 `value+if+who` 型 | **C20**：linear 有 per 无 value；conditional 有 value 无 per/threshold |
| `SourceDef`/`ConsumerDef`/`StateWriteDef` | `anyChr: boolean`；`attribution.by` 增 `'anyChr'` | 「队伍中任意角色触发、收益记给持有者」（缺口 8） | **C21**：双向一致 |

### 2.4 窗口候选收窄（缺口 9 的机器口径）

`formRoleOf()` 只按**写点结构 + 读法 + 标签**三档判定，不再把「t+N 写点」一律当窗口：

| 判定 | 条件 | 结果 |
|---|---|---|
| `window` | 有 `≤0` 关窗写点（且同时有开窗写点 / 窗内读法 `t<res.x` / 窗类标签） | 候选 |
| `window` | 有开窗写点 + 窗内读法 `t<res.x` / `t<=res.x` | 候选 |
| `window` | 有开窗写点 + 截止/窗口类标签，但无窗内读法 | 候选（按到期关） |
| `icd` | 有 `t+N` 写点，但标签是「下次可触发/可获得/冷却」，且无窗内读法 | 冷却戳，不升窗 |
| `icd` / `stamp` | 没有开窗写点：标签「下次可用」判 icd；其余判 stamp（含 start/last/基准） | 不升窗 |

配套：`TIMESTAMP_LABEL` 之外新增 `TIMEY_LABEL`（冷却/下次/可触发…），**只有配上时间写点**才算时刻戳 —— 避免「冷却层数」这类计数被误判成 form（`trailSaveCd`、`集意Cd` 因此归位为 form/icd）。

候选仍不满足可表达性时（init 不是负数哨兵 / 开窗时长是表达式 / 只有关窗写点）→ **不升窗、登记 `window.partial`（待裁）**，同时保留 `form.role="window"` + 完整 `StateWriteDef`，语义不丢。

---

## 3. 适配器新增映射（逐项带实测条数）

文件：`C:\002START\ww-parallel\lane-dmg-res-model-b1c\_scripts\resource-model-adapter.mjs`（149,846 B）

| B1b 缺口 | 旧声明 | 新映射 | 实测条数 | 对账检查 |
|---|---|---:|---:|---|
| 1 | `rules[].set`（数值/flag/form） | `stateWrites[]`（`op:set`，flag 布尔 / 数值分型；窗口写点带 `role`） | **348 值 → 345 实体 + 3 flag 数值写登记**（含通用块共 352 → 349+3） | `set ↔ StateWriteDef + flag 数值写登记` diff=0 |
| 2 | `rules[].take/clear` 的 `if/chainMin/gate` | `consumers[].gate[]` | **43**（含通用块 47） | `消耗侧门 ↔ ConsumerDef.gate` diff=0 |
| 3 | `rules[].take.icd` | `consumers[].icd` | **1**（清宵 `jue`） | diff=0 |
| 4 | `stack.<键>.dur/decay` | `resources[].stack.dur/.decay` | **28**（含通用块 29） | diff=0 |
| 5 | `stack.<键>.buff[]` 非纯线性 | `passives[]`：`linear`（per+min/gate/onlySkills/onlyTypes/type/forChr/who/presence/elemType/effect）+ `conditional`（value） | **18 条（B1b 口径）全部映射**；读者总数 37，带修饰 26，conditional 4 | `stack.buff ↔ PassiveDef + 未映射` diff=0（未映射 0） |
| 6 | `DATA_RES_GAIN.<角色>` | `resGain{branches,window}` | **1 块（今汐·韶光）→ 2 支 + 20 秒窗** | `DATA_RES_GAIN 块 ↔ resGain + 未映射` diff=0 |
| 7 | `DATA_STATES_GENERIC[]` | `scope:"generic"` 模型包（whenSet + instantiate） | **7 块 → 4 成包 + 3 块「只有乘区/追加段」逐规登记** | `DATA_STATES_GENERIC 块 ↔ 通用包 + 面外登记` diff=0 |
| 8 | `rules[].anyChr` | `anyChr:true` + `attribution.by="anyChr"` | **74 条规则中 30 条落在资源面（含通用块 34 条实体）**；其余 44 条只做 Buff/乘区，逐规进面外 | `anyChr 规则 ↔ anyChr 实体` diff=0 |
| 9 | `res.<键>` 时刻戳窗口 | `WindowDef`（opens[]/refresh/close）+ `form.role` | 候选 **53** → **34 升窗**（含通用块 1）+ **19 `window.partial`**；其余归位 `icd` 15 / `stamp` 18 | `窗口 ↔ 开窗写点` diff=0 |
| 12 | `DATA_AXIS_RES_COL` 无同名资源 | `manualFields[]` | **2**（丹瑾.resCol / 爱弥斯.resCol）；其余 6 条仍落 `ui.resCol` | C24 校验 |

### 3.1 冻结口径（`FROZEN`）说明同步

- F3 注记改为「B1c 已把 3 条非数值 targetScoped 逐条登记为 `targetScoped.nonNumeric`（待裁）」。
- F4 注记改为「B1c 认定这是**数据卫生**问题（模型无缺口），按派单不改生产数据 ⇒ 登记 `flag.numericWrite`（nature=data-defect，不计 blocksB1c）」。

---

## 4. blocksB1c 前后对照

| 口径 | B1b | B1c | 变化 |
|---|---:|---:|---:|
| 未映射总条数 | 1016 | **478** | −538 |
| `blocksB1c` | 576 | **23** | **−553（−95.99%）** |
| `nature=beyond-model`（超出资源模型面） | — | 117 | 新增口径（乘区/追加段/序列/治疗） |
| `nature=out-of-scope`（面外/文案/哨兵丢弃） | — | 334 | 同上 |
| `nature=pending`（待裁） | — | **23** | 逐条见 §5 |
| `nature=data-defect`（数据卫生） | — | 3 | 景燃 `lx` |
| `nature=ambiguous`（推断项） | — | 1 | `determinism.inferred`（旧声明缺 gen 但来源为 axisVal，属来源聚合，不阻断） |

逐类对照（B1b → B1c）：

| 类别 | B1b | B1c | 处置 |
|---|---:|---:|---|
| `stateWrite.numeric` | 153 | **0** | → `stateWrites[]` |
| `stateWrite.form` | 122 | **0** | → `stateWrites[]`（带 role） |
| `stateWrite.flag` | 66 | **0** | → `stateWrites[]`（布尔） |
| `window.rejected` | 54 | **0** | 拆成「候选 53 → 升窗 34 / 待裁 19」+「icd 15 / stamp 18 按角色归位」（`window.rejected` 类别删除） |
| `rule.anyChr` | 74 | **0** | → `anyChr:true` + `by:"anyChr"` |
| `consumer.gate` | 43 | **0** | → `consumers[].gate[]` |
| `stack.duration` | 28 | **0** | → `resources[].stack.dur/.decay` |
| `stack.buff.shape` | 18 | **0** | → `PassiveDef{linear+修饰 / conditional}` |
| `genericBlock` | 7 | **0** | → 4 通用包 + 3 面外登记 |
| `rule.anyChr` / `consumer.icd` | 1 | **0** | → `consumers[].icd` |
| `resGain.branch` | 1 | **0** | → `resGain` |
| `resCol.noResource` | 2 | **0** | → `manualFields[]` |
| `flag.numericWrite` | 3 | **3** | 保留（nature 改 data-defect，不计 blocksB1c） |
| `passive.legacyProse` | 1 | **1** | 保留（待裁） |
| `targetScoped.nonNumeric` | 3 | **3** | 保留（待裁） |
| `window.partial` | — | **19** | **新增**（收窄后仍不可表达的窗口，待裁） |

> 数字自证：576 = 153+122+66+74+54+43+28+18+7+1+1+2+3+1+3；B1c 的 23 = 19+3+1。

---

## 5. 剩余 23 条（逐条归类：全部 `pending`＝待裁）

来源文件：`C:\002START\ww-parallel\lane-dmg-res-model-b1c\.jxai\tmp\resource-model-dryrun\gaps.json`

### 5.1 `window.partial`（19 条：已按 `form.role="window"` + 写原语建模，只差 WindowDef 糖）

| # | 资源 | 待裁点（机器原因） |
|---:|---|---|
| 1 | 凌阳.xing | 开窗时长是表达式 `t + (t <= res.sfx ? 10 : 5)`（`opens[].dur` 只收正数） |
| 2 | 吟霖.c6win | `init:0` —— 0 会让「未开窗」看起来像窗内，需先裁定哨兵 |
| 3 | 安可.winUntil | `init:0` |
| 4 | 尤诺.until | `init:0` |
| 5 | 尤诺.domain | `init:0` |
| 6 | 弗洛洛.cmdUntil | `init` 是表达式 `axisVal('fllCmdAt') >= 0 ? axisVal('fllCmdAt') + 24 : -1`，且**没有开窗写点**（窗口起点由轴级输入决定） |
| 7 | 心.chilingUntil | `init:0` |
| 8 | 心.chilingArm | 没有开窗写点（起点由 init 表达式决定）——候选取自「关窗写点 + 窗类标签」 |
| 9 | 爱弥斯.aimUntil | `init:0` |
| 10 | 秋水.mist | `init:0` |
| 11 | 穗穗.xwUntil | `init:0` |
| 12 | 莫特斐.mtWin | `init:0` + 开窗时长 `t + (chain >= 4 ? 17 : 10)` |
| 13 | 达妮娅.bbfsUntil | `init:0` |
| 14 | 达妮娅.entropyUntil | `init:0` |
| 15 | 达妮娅.jxUntil | `init:0` |
| 16 | 达妮娅.jianUntil | `init:0` |
| 17 | 锁暝.jinsuo | `init:0` |
| 18 | 锁暝.xieqi | `init:0` |
| 19 | 锁暝.outroWin | `init:0` |

**两种收口方式（择一即可，不需新增模型字段）**
1. **裁定哨兵**：把 `init:0` 统一改成负数哨兵（`-99`/`-1`）并按「`t<res.x` = 窗内」复核读法 —— 16 条可直接升窗；`cmdUntil`/`chilingArm` 需同时补一条开窗写点或用 `init` 表达式参与（后者要 B1d 的 `initExpr` 口径）。
2. **扩展 `opens[].dur` 收表达式**（1 条 `xing` + 1 条 `mtWin`），并把 `max(res.self, t + expr)` 的续期写法纳入。

### 5.2 `targetScoped.nonNumeric`（3 条：千咲）

| # | 资源 | 待裁点 |
|---:|---|---|
| 1 | 千咲.jiaoUntil（已升窗） | F3 只对数值资源分桶，引擎 `_set` 对时刻戳也走 `st.tres`（按目标记账）—— 口径冲突 |
| 2 | 千咲.c1FixDone（flag） | 同上 |
| 3 | 千咲.c1FixAt（时刻戳） | 同上 |

**建议**：按 W-20 一起裁「targetScoped 是否扩到时刻戳/flag」，扩则 `bucketOf` 放宽、引擎 `st.tres` 与模型一致；不扩则引擎侧去掉 `targetScoped` 标记。

### 5.3 `passive.legacyProse`（1 条：卡提希娅·决意）

| # | 资源 | 待裁点 |
|---:|---|---|
| 1 | 卡提希娅.决意 | 旧 `passive` 只有 `{what, kind}` 散文，缺 `threshold/per/zone` —— 需按原文裁出阈值/系数/乘区后才能构造 `PassiveDef`（预算：1 条 `threshold` + 1 条 `linear`） |

### 5.4 已知数据缺陷（3 条，**不属于模型缺口**、按派单不改数据）

| # | 位置 | 现状 | 建议 |
|---:|---|---|---|
| 1–3 | 景燃 `lx` rules[11]/[12]/[15] | `set: 1 / 1 / 0`（flag 被数值写） | B1d 首步改成 `true/true/false`（引擎 `_set` 对 flag 走 `!!v`，运行时逐位等价），改后 `violations` 归 0、dry-run exit 0 |

---

## 6. 测试与检查读数（本克隆实测）

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node --check _scripts/resource-model-schema.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-schema.test.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.test.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `[resource-model-schema:selftest] PASS cases=67 failed=0` |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `[resource-model-adapter:selftest] PASS cases=36 failed=0` |
| `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 43 / pass 43 / fail 0 / skipped 0` |
| `node _scripts/schema-check.mjs` | 0 | `S3：H 0 ｜ W 71`、`S4：H 0 ｜ W 1`、`结论：结构契约通过`（与 B1b 同读数：H=0、W=72） |
| `node _scripts/resource-model-adapter.mjs --dry-run` | **1（预期）** | `errors=0 violations=3`；`unmapped=478`；`blocksB1c=23`；`reconcile ok=true mismatches=0`；三行 `BLOCK … nature=pending`；唯一失败源 = 3 条景燃 `lx` |

dry-run 末行原文：

```text
[resource-model-adapter] FAIL 角色 55（失败 0）通用块 7（成包 4）resources=264+7 stateWrites=345+4 sources=149 consumers=93 passives=35 anomalies=11 windows=33 axisInputs=22 manualFields=2 resGain=1 kinds=count:104/energy:3/flag:34/form:52/internal:3/stack:41/window:34 unmapped=478 blocksB1c=23 errors=0 violations=3
```

> 口径：`resources=264+7`、`stateWrites=345+4` 的 `+` 右侧是通用块；`windows=33` 是**角色包**计数，通用块另有 1 条（合计 34，见 `windows.json` 的 `summary.windows`）。

对账 15 项（全部 diff=0）：`res 键`、`stack 键`、`gain`、`take+clear`、`set`、`未知 gain`、`stack.dur`、`消耗侧门`、`消耗侧 icd`、`anyChr`、`stack.buff`、`窗口`、`DATA_STATES_GENERIC`、`DATA_RES_GAIN`、`逐包一一对应`。

### 6.1 新增测试清单（每条新结构都有正例 + 负例 + 反向自证）

| 结构 | 负例（恰好命中声明码） | 正例 / 反向自证 |
|---|---|---|
| StateWriteDef | C17（数值 set 写布尔 / clear 带值 / id 后缀不符 / role 写在数值资源 / add 负值）、C8（flag 写数字 / flag 纯数字表达式 / flag 相对写） | 合法 set/add/clear；生产件「摘掉千咲 rules[0].set ⇒ 写原语精确减 1，还原复绿」 |
| ConsumerDef.gate/icd | —（结构型，走 REF/SCHEMA） | 生产件「摘掉清宵 rules[12] 的 icd/chainMin/gate ⇒ 实体不再带门与 icd」 |
| StackDef.dur/decay | C19（dur 写在 count / decay 非法 / dur 表达式引用悬空） | 生产件「摘掉赞妮某 stack.dur ⇒ 字段消失」；29 条对账 diff=0 |
| 非纯线性 buff | C20（linear 缺 per / linear 又写 value / conditional 缺 value / conditional 写 per / min=0） | 37 条读者全部过 `validateModel`；`stack.buff.shape` 未映射 0 |
| anyChr | C21（anyChr:true 却 by=self / by=anyChr 却无 anyChr） | 34 条实体全部 `by="anyChr"`；对账 diff=0 |
| ResGainDef | C23（res 指向非数值 / 悬空 / 分支重复 / cap=0 / icd 负数 / 缺 dur） | 今汐韶光 2 支 + 20 秒窗；删 resKey ⇒ `resGain.noResource`（反向） |
| GenericStateDef | C22（generic 缺 whenSet/instantiate / 角色包写 whenSet） | 7 块 = 4 成包 + 3 面外；成包全部过 `validateModel` |
| ManualFieldDef | C24（id 不符 / 与资源同名 / kind 非法） | 2 条手工列；改 label 命中资源 ⇒ 收敛成 `ui.resCol`（反向） |
| WindowDef opens/收窄 | C16（缺 opens/close/refresh、init 非负）、C25（dur=0 / refresh 非法 / 无 role=open 写点） | 多开窗 + 逐条 refresh + gate 三个正例；生产件 19 条 `window.partial` 逐条带原因 |
| 包级 scope | C22 | `scope:"generic"` 正例 |

### 6.2 只读性

| 文件 | SHA-256（与 B1b 报告逐位相同） |
|---|---|
| `data/机制-状态.js` | `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8` |
| `data/枚举-乘区.js` | `1967B8BCE4D98A25BB3032A2BB537D1FCF6D2A0CB22C988A7882C632A46EAB8B` |

dry-run 产物只落 `.jxai/tmp/resource-model-dryrun/`（`summary.json`、`legacy-to-model.json`、`unmapped.json`、**`gaps.json`**、`kinds.json`、`coverage.json`、`reconcile.json`、`windows.json`、`enums.json`、`model/<角色>.json`、`model/generic-<块>.json`）。

### 6.3 生产件指纹（本批改动文件）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `_scripts/resource-model-schema.mjs` | 115,747 | `CFF416CE33999A0D665ECAF321339F7669E4CFCE8127847B76753BF06467C139` |
| `_scripts/resource-model-adapter.mjs` | 149,846 | `006A636EA350FA32BB97D695B7DC3DE0FD2094210976BD209CF5A58CC5B07599` |
| `_scripts/resource-model-schema.test.mjs` | 15,162 | `829ECF499808E61E0DE8FEC68D57D9D1CAFB3C244A02B23F924FAA3FBD2F2380` |
| `_scripts/resource-model-adapter.test.mjs` | 32,473 | `5A2EB4984974D9F9D4E50D5C07C6CDBDF17A31B029794C6CECA66AA255509DDA` |

> 行尾：4 个脚本与本报文均为 **CRLF**（与仓库既有 `.mjs`/`_work/*.md` 一致，UTF-8 无 BOM）；改坏后已按 113 §8.2 逐位恢复，`git diff HEAD~1` 只剩真实改动（无整文件行尾翻新）。

---

## 7. B1d 迁移建议（按依赖顺序）

| # | 事项 | 依据 | 验收判据 |
|---:|---|---|---|
| 1 | **先清数据卫生**：景燃 `lx` 三条 `set` 改布尔（`true/true/false`） | `violations` 唯一来源；引擎 `_set` 对 flag 走 `!!v` | dry-run exit 0、`violations=0`；成对断言「0 链/2 链」下 `lx` 取值不变 |
| 2 | **裁窗口哨兵口径**（16 条 `init:0`）：统一改负哨兵 + 复核「`t<res.x` = 窗内」；其余 3 条（`cmdUntil`/`chilingArm`/`xing`/`mtWin`）按 §5.1 两法之一 | `window.partial` 19 条 | 每改一条，`window.partial` 减 1、`windows` 加 1；对账仍 0；逐条成对轴证明窗内/窗外各一拍 |
| 3 | **裁 targetScoped 分桶**（千咲 3 条） | W-20 | 要么 `bucketOf` 放宽到 form/flag 且引擎 `st.tres` 对齐（多目标测试必须新建，INV-12 现在全库空白）；要么去掉标记 |
| 4 | **卡提希娅 决意 读者**：按原文裁 threshold/per/zone | `passive.legacyProse` 1 条 | 成对轴（达到/未达阈值）+ 阈值三态断言（INV-09） |
| 5 | **抽 `reader.expression` 198 处**：把 `add/use/if/set` 里的 `res.<键>` 读点抽成 `PassiveDef` | 198 条面外「读取点」 | 死资源 C7 告警从当前值下降；每条抽出的读者有 zone/buffRef |
| 6 | **引擎侧接 v2 解释器**（批 A 的 A1 欠账）：按 `stateWrites[]`/`consumers[].gate|icd`/`resources[].stack`/`passives[]` 求值，与现 `Mech` 对拍 | INV-13 | 对拍基准 = 现库 229/242 条声明逐位相同；`baseline-run` 1245/1245、指纹 4233/差 0 |
| 7 | **UI 接 `manualFields` / `form.role` / `gaps.json`**：资源区展示「待裁窗口」标记，避免玩家误以为窗已建模 | §2.1/§5 | ui-v2 定向快照 + 资源相关 423 项 |
| 8 | **旧轴兼容**：`resourceStateOverrides/resourceFixes` 的 sig 升 `resVintage`（W_SIG 告警项） | §3.12 | 导入→导出→导入幂等 |

---

## 8. 工作树与提交边界

| 项 | 值 |
|---|---|
| 分支 | `parallel/dmg-res-model-b1c` |
| 提交 | 单笔（父 = `997fa532`）；哈希以 `git log -1 --format=%H` 为准（正文不写死，避免 amend 自指） |
| 改动 | 5 files changed, 3,984 insertions(+), 2,098 deletions(−) |
| 工作树 | 干净（`.jxai/` 为忽略目录，dry-run 产物不进提交） |
| 推送 | **未推送**（`origin` 指向主库，按派单不动） |

本克隆提交只含以下 5 个显式路径（`_work/` 是既有忽略目录，按惯例 `git add -f`）：

- `_scripts/resource-model-schema.mjs`
- `_scripts/resource-model-schema.test.mjs`
- `_scripts/resource-model-adapter.mjs`
- `_scripts/resource-model-adapter.test.mjs`
- `_work/dmg-res-model-b1c.md`

不使用 `git add -A`；不提交 `data/`、`ui-v2/`、`.jxai/`；**不推送**、不跑九闸/build。

本报告：`C:\002START\ww-parallel\lane-dmg-res-model-b1c\_work\dmg-res-model-b1c.md`。