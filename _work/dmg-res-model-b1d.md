# B1d · 伤害资源统一模型收口（23 条阻塞 + flag 数据卫生）

> 执行日期：2026-12-11
> 克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1d`（独立 `.git`，`--no-hardlinks`）
> 分支：`parallel/dmg-res-model-b1d`，起点 `c211f35d61a19987fbb4b77034afa1524824be0b`
> 依据：`_scripts/resource-model-schema.mjs`、`_scripts/resource-model-adapter.mjs`、`_work/dmg-res-model-b1c-integration.md`、`C:\002START\鸣潮伤害模拟器2\_work\resource-mechanics-unified-master-2026-12-11.md`（总账，主库未跟踪）
> 边界：只读迁移 + 3 行生产数据卫生；**未跑九闸 / build**，**未推送**。

---

## 1. 结论

| 项目 | 读数 |
|---|---|
| schema 自检 | `PASS cases=79 failed=0`（B1c 67 → +12 条新用例） |
| adapter 自检 | `PASS cases=41 failed=0`（B1c 36 → +5 条，其中 3 条改写为 B1d 语义） |
| `node --test`（两文件） | `tests 45 / pass 45 / fail 0`（B1c 43 → +2） |
| `schema-check` | `S3：H 0 ｜ W 71`、`S4：H 0 ｜ W 1`、结论「结构契约通过」，rc 0（与 B1c 的 H0/W72 相同，无新增告警） |
| `test-engine` | `全部通过 (739 项)`，rc 0 |
| `baseline-run` | `1245/1245 通过 ｜ verified 漂移 0 ｜ pending 漂移 0 ｜ exempt 1`，rc 0（闸0 装载 60 角色/420 轴卡/295 单技能/181 对比/288 注入一致；闸1b 三方交叉逐字相等；闸2 19 类反向自证） |
| `adapter --dry-run` | rc 1；`errors=0`、`violations=0`、`reconcile ok=true / mismatches=0`、`blocksB1c=23 → 1`、`unmapped=478 → 454` |
| 生产数据改动 | 仅 `data\机制-状态.js` 3 行（景燃 `lx` 的 `1/1/0` → `true/true/false`），CRLF 11479 / bare-LF 0 / 无 BOM 全部不变，+10 字节 |
| 九闸 / build | 按派单**未跑** |
| 推送 | **未推送**（克隆未加 remote） |

一句话：23 条 B1c 阻塞已逐条处置到 1 条——`window.partial` 19→1、`targetScoped.nonNumeric` 3→0、`passive.legacyProse` 1→已结构化；剩下 1 条是**真待裁**（心·`chilingArm` 的开窗写点在引擎内联，数据层没有），已点名原因，未静默丢弃。

---

## 2. 独立克隆与隔离证据

```powershell
git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 lane-dmg-res-model-b1d
git checkout -b parallel/dmg-res-model-b1d c211f35d
```

| 检查 | 实测 |
|---|---|
| `git rev-parse HEAD`（开工时） | `c211f35d61a19987fbb4b77034afa1524824be0b`（提交后：代码 `2615bee0` + 报告 docs 提交，见 §10） |
| `git rev-parse --abbrev-ref HEAD` | `parallel/dmg-res-model-b1d` |
| `git rev-parse --git-dir` / `--git-common-dir` | `.git` / `.git`（不是 worktree 挂接） |
| `.git\objects\info\alternates` | **不存在**（无 alternates，对象库独立） |
| `git worktree list` | 只有 `C:/002START/ww-parallel/lane-dmg-res-model-b1d` |
| remote | 无（`clone` 自本地路径，未加 `origin` 以外配置；`push` 未执行） |
| 数据起点哈希 | `data\机制-状态.js` = `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8`，与 B1c 集成报告的 dry-run 后哈希一致 ⇒ 克隆内容 = 主库 `c211f35d` 实况 |

---

## 3. flag 数据卫生（景燃 `lx`，3 行）

`lx` 是 `flag:true` 的布尔资源（敛神）。原值 `set: { lx: 1 } / { lx: 1 } / { lx: 0 }` 是**数值写**，被 F4 拒绝（B1c 的 3 条 violation）。本批按派单改成布尔：

```diff
       { on: "enter", icd: 4,              set: { lx: 1 } → set: { lx: true }   }   // rules[11]
       { on: "hit", when: { skill: "延1" }, set: { lx: 1 } → set: { lx: true }   }   // rules[12]
       { on: "shieldTeam", if: "res.lx",    set: { lx: 0 } → set: { lx: false }  }   // rules[15]（同条 gain gh:15）
```

**等价性证明（三层，不靠「跑绿」）**

1. **引擎侧按构造等价**：`鸣潮伤害模拟器.html` 的 `_set` 对 flag 走 `isFlag ? (_lk ? false : !!v) : …` ⇒ `!!1 === true`、`!!0 === false`；读侧 `_targetResValue` 对 flag 走 `!!def.init`。`set` 之外没有任何比较：
   - `Select-String -Pattern "res\.lx\s*(===|!==|==|!=|>|<)|lx\s*(===|!==)"` 在 `data/*.js` 与 html 中 **0 命中**；`res.lx` 只出现在 `if: "res.lx"`（真值判断）。
2. **判别力（不是「没测到」）**：`test-engine` 的 **C532**（景燃鬼护→祸兮福兮）断言「队友获盾把 25 → 43（+1 自身 +2 队友 **+15 敛神**）」即 `dX[0] === 18`，这条分支**必须**读到 `lx === true` 才成立；它在本批数据下通过 ⇒ `true` 与 `1` 在真实派发路径上同效。
3. **基线面**：`baseline-run` 的 1245 张卡、`test-engine` 的 739 项、两份 C5 常量（`plan_jin 1134033`／`plan_zanfei 2496994`）都**未重锁**、逐位不动 ⇒ 对着**改动前**锁定的期望值 0 漂移。

副作用（正向）：这 3 条写点从「被拒绝 + 登记 flag.numericWrite」变成真正的 `StateWriteDef`，`stateWrites` 345→348、`violations` 3→0。

---

## 4. 23 条逐项处置

### 4.1 `window.partial` 19 条：18 升 `WindowDef`，1 条保留待裁

模型侧三处放宽（本轮新增能力，全部过 schema C16/C25）：

- **`init:0` → `-99` 哨兵归一**（模型层；生产数据不改，ADR-9）；
- **`opens[].dur` 收表达式**（旧库 `t + (chain >= 4 ? 17 : 10)` 这类链分档），表达式里的 `res.<键>` 由 REF 校验、`axisVal` 由 C14 兜底；
- **close-only 窗口 `open.fromInit`**：`opens:[]` + `open:{fromInit:true}`，窗口起点由**带负数哨兵分支的 init 表达式**决定（常量 init 配 fromInit 直接判红）。

| # | 资源 | B1c 待裁原因 | B1d 处置 | 证据（dry-run 产物） |
|---:|---|---|---|---|
| 1 | `凌阳.xing` | 动态时长 | 升窗；`dur:"(t <= res.sfx ? 10 : 5)"`（init 原本已 -99） | opens[0].dur 是字符串 |
| 2 | `吟霖.c6win` | `init:0` | 归一 -99；open `r1` dur 30 / gate `chain >= 6` | legacy.notes 含「哨兵归一」 |
| 3 | `安可.winUntil` | `init:0` | 归一 -99；open 普攻 dur 6 / gate `chain >= 1` | 同上 |
| 4 | `尤诺.until` | `init:0` | 归一 -99；3 条 open（变奏 / 共鸣解放 / 领域内 0.5s 续期） | opens 3 条 |
| 5 | `尤诺.domain` | `init:0` | 归一 -99；open `e4` dur 25 | 同上 |
| 6 | `弗洛洛.cmdUntil` | init 是轴级表达式 + 无开窗写点 | **`open.fromInit`**；`init.mode:"expr"`；close = `res.cmdUntil > 0`（两条关窗写点去重后合一） | windows.json `plan.open.fromInit=true` |
| 7 | `心.chilingUntil` | `init:0` | 归一 -99；open `转相` dur 45 / gate `res.zxReady > 0`；close 写 0（down） | 同上 |
| 8 | `心.chilingArm` | 没有开窗写点 | **保留 `window.partial`**（见 §8） | gaps.json 唯一一条 |
| 9 | `爱弥斯.aimUntil` | `init:0` | 归一 -99；open `延1` dur 20 | 同上 |
| 10 | `秋水.mist` | `init:0` | 归一 -99；2 条 open（`e01/e11` dur 8、`a4` dur 1.5） | opens 2 条 |
| 11 | `穗穗.xwUntil` | `init:0` | 归一 -99；open `延1` dur 30 / gate `field.山河水境.open` | gate 表达式 |
| 12 | `莫特斐.mtWin` | `init:0` + 动态时长 | 归一 -99；`dur:"(chain >= 4 ? 17 : 10)"` | dur 字符串 |
| 13 | `达妮娅.bbfsUntil` | `init:0` | 归一 -99；open `appliedReal:["聚爆效应"]` dur 15 / gate `wears('bbfs') && byChr === self` | gate 表达式 |
| 14 | `达妮娅.entropyUntil` | `init:0` | 归一 -99；5 条 open，其中 2 条 `max(res.x, t+N)` 记 `refresh:"keep"` | opens 5 条（keep 2） |
| 15 | `达妮娅.jxUntil` | `init:0` | 归一 -99；open `延1` dur 16 / gate `mode === '集谐'` | 同上 |
| 16 | `达妮娅.jianUntil` | `init:0` | 归一 -99；open `burst:["聚爆效应"]` dur 15 / gate `mode === '聚爆' && chain >= 2` | gates 2 条 |
| 17 | `锁暝.jinsuo` | `init:0` | 归一 -99；open `e01` dur 12 | 同上 |
| 18 | `锁暝.xieqi` | `init:0` | 归一 -99；open `延1` dur 30 / gate `duet && duet.stacks > 0` | 同上 |
| 19 | `锁暝.outroWin` | `init:0` | 归一 -99；open `r01/a10` dur 8 | 同上 |

`windows.json` 汇总：`candidates=53 / promoted=52 / partial=1 / fromInit=1 / exprDur=2 / normalizedInit=16`；`kinds` 的 `window` 34→52、`form` 52→34（18 条时刻戳升窗）。

> **t=0 边界（必须交给 B1e 核）**：`init:0` 的 16 条里，读者用 `t <= res.x` 的有 7 条（凌阳·xing 本已 -99、吟霖·c6win、尤诺·domain、秋水·mist、莫特斐·mtWin、达妮娅·entropyUntil、达妮娅·jianUntil）。`0` 在 t=0 会被判成「窗内」，`-99` 判「窗外」。本批**不改数据**，所以运行期 0 变化；但 B1e 把数据改成 -99 时，秋水·mist（`if:"t <= res.mist"`，无 `>0` 前置）与莫特斐·mtWin（`if:"t <= res.mtWin && t >= res.mtIcd"`）是 t=0 首拍最可能变数字的两条，必须逐条核首拍基线。

### 4.2 `targetScoped.nonNumeric` 3 条：按引擎事实改为「所有 state 类型都分桶」

| # | 资源 | kind | 处置 |
|---:|---|---|---|
| 1 | `千咲.jiaoUntil` | form（时刻戳） | `scope:"target"` → `bucket=perTarget`，登记清零 |
| 2 | `千咲.c1FixDone` | flag | 同上 |
| 3 | `千咲.c1FixAt` | form（时刻戳） | 同上 |

**W-20 裁定（记入 `_memory/ADR.md` ADR-8）**：引擎事实是 `_set` 只判 `resDef[rid].targetScoped`，flag/时刻戳与数值资源一样写进 `st.tres[key]`；读侧 `_resTargetView` / `_targetResValue` 按同一把 key 取（html `_set` / `_targetResValue` / `seedAxis` 三处）。模型原来「只有数值资源分桶」的口径与引擎账本不符，现改为**分桶是 scope 的函数、与 kind 无关**。`FROZEN.F3`、`bucketOf`、`UNMAPPED_CLASSES` 三处同步；`targetScoped.nonNumeric` 类别**保留声明但不再产出**（防口径被静默删除，测试里有反复活断言）。

> 注意区分：W-20 的**数据侧**（赞妮【烈阳余烬】加 `targetScoped`）是 A 类改数字，本批**未做**——本批只把模型口径改成与引擎一致。全库现库只有千咲 3 条 `targetScoped`。

### 4.3 `passive.legacyProse` 1 条：机械核对出「已由现有 rules/stack 结构化」

`卡提希娅.决意` 的旧散文是 `[{what:"C1 决意爆伤层数（每 30 点折 1 层，≤4 层）", kind:"threshold"}]`。B1c 判「缺 threshold/per/zone」，本批把三件套**从现有结构里机械核出来**（不猜、不新造 `PassiveDef`）：

| 事实 | 值 | 来源 |
|---|---|---|
| threshold | 30 | `rules[0].set.决意层 = "min(4, floor(res.决意 / 30))"` |
| per | 0.25 / 层 | `stack.决意层.buff[0] = {id:"ch__1_cdm_30", zone:"cdm", per:0.25}` |
| zone | `cdm` | 同上 |
| cap | 4 | `stack.决意层.max = "chain >= 1 ? 4 : 0"` + `min(4, …)` |
| dur / decay | 15 / `layer` | `stack.决意层`（逐层独立计时，原文「每次叠加时不刷新持续时间」） |

适配器新增 `legacyPassiveFacts()`：只有识别到 `min(<cap>, floor(res.<rid>/<step>))` **且** 目标 stack 的 buff 里恰好一条「数字 `per` + `zone`、没有 `value`」时才登记 `resolvedBy`（逐项写进 `unmapped.json`）；核不出来仍是「缺三件套 —— 待裁，不猜」。

**为什么不补成 `PassiveDef`**：`决意` 的真实消费者是**写入规则**（把点数换成 `决意层` 层数），爆伤乘区由 `stack.决意层` 的 `linear` 读者给。再给 `决意` 挂一条 `PassiveDef{zone:"cdm"}` 会与那条 `stack.buff` **双算**（0.25 × 层数 给两遍）。因此本批把它登记为 `out-of-scope`（非阻塞、不静默丢），散文降级留给 B1e：改成指向 stack 的 note，或等模型新增「阶梯阈值 → 层数」原语（`kind:"step"`，见 §9）。

---

## 5. 代码变更

### 5.1 `_scripts/resource-model-schema.mjs`（+160 / −14）

| 变更 | 说明 |
|---|---|
| `NEVER_OPEN_SENTINEL = -99` | 窗口「从未开窗」的模型侧哨兵，导出给适配器与测试 |
| `NEG_SENTINEL` | `open.fromInit` 的 init 表达式必须自带负数哨兵分支；只认分支/参数位置上的负数字面量（`x - 1` 不算） |
| `ResourceDef.open` | 新增窗口字段 `{fromInit:true, note?}`；非窗口写 `open` → C16 |
| C16 扩展 | ① `opens[]` 可为空**当且仅当** `open.fromInit === true`；② `fromInit` 必须配 `init.mode:"expr"`（常量 init 与 fromInit 自相矛盾）；③ fromInit 的 init 表达式必须含负数哨兵分支 |
| C25 + `durField` | `opens[].dur` 收「正数」或「非空表达式」；表达式里的 `res.<键>` 走 REF，`axisVal` 走 C14；字符串数字（`"0"`/`"-1"`）判红（数值写法伪装） |
| `HARD_RULES` C16/C25 标题 | 同步新语义（报告与测试直接引用这两条） |
| `SELFTEST_CASES` | 67 → 79（+12：动态 dur ×2 正例、REF/C25 负例、fromInit 正例 ×2、C16 负例 ×5、非窗口 open） |

### 5.2 `_scripts/resource-model-adapter.mjs`（+159 / −45）

| 变更 | 说明 |
|---|---|
| `bucketOf(kind, scope)` | **W-20**：`scope==="target"` ⇒ 一律 `perTarget`（kind 不再参与） |
| `windowPlan` | 三处放宽：init `0`→`-99`（写 `initNote`）、`durExpr` 直接进 `opens[].dur`、close-only 走 `open:{fromInit:true}`；仍表达不了的逐条写 reason |
| `closeSpecOf` | 关窗条件去重（弗洛洛两条同门 `res.cmdUntil > 0` 不再拼成 `A || A`） |
| `legacyPassiveFacts` | 旧 `res.passive` 散文的机械核对（§4.3） |
| `reconcile` | 「窗口 ↔ 开窗写点」放行 `open.fromInit`（对账项改名并把 `initOpened` 列进 checks） |
| `summary.failed` | **加入 `blocksB1c > 0`**：dry-run 的 exit 必须体现待裁阻塞（113 §7「跑绿≠看见」），`README.md` 与 `--json` 同步说明 |
| `FROZEN` F3/F4 | F3 改写为 W-20 裁定；F4 备注改为「lx 已改布尔，保留作护栏」 |
| `UNMAPPED_CLASSES` | `window.partial` 收窄描述；`passive.legacyProse`、`targetScoped.nonNumeric` 改 `blocksB1c:false`（保留声明） |
| `windows.json` / `summary.json` | 新增 `fromInit / exprDur / normalizedInit` 三个计数，干跑即可判「三类放宽各吃了几条」 |
| `SELFTEST_CASES` | 36 → 41：改写 3 条（init 0 归一并升窗、动态 dur 升窗、W-20 全类型分桶）、新增 5 条（正数 init 仍待裁、fromInit 升窗、常量哨兵 close-only 仍待裁、passive 已结构化、passive 核不出） |

### 5.3 测试

| 文件 | 变更 |
|---|---|
| `_scripts/resource-model-schema.test.mjs` | +1 条「B1d 窗口契约」：动态 dur 与 fromInit 正例、三条反向（无哨兵表达式 / 常量 init / 缺开窗来源）各自只命中 C16 且点名路径 |
| `_scripts/resource-model-adapter.test.mjs` | ① 千咲 targetScoped：`scopeOnly` → `perTarget`，并断言全库不再有 `targetScoped.nonNumeric`；② 景燃 lx：由「必被抓」反转为「0 violation + 三条布尔写」，并**把 1/1/0 改回去必须复现 3 条 violation**；③ 窗口：升窗数下限 30→50、升窗必须有开窗来源（写点或 fromInit）、对账白名单含 `弗洛洛.cmdUntil`；④ 新增「B1d 生产件 23 条收口」：逐类计数、剩余 1 条点名 `心.chilingArm`、passive 的 `resolvedBy` 六项逐字、16 条归一/2 条表达式/1 条 fromInit；⑤ 未映射清单：两个 B1d 收口类别**禁止复活但必须保留声明**；⑥ dry-run 的 `failed` 断言同步 |

---

## 6. adapter dry-run 前后

命令：`node _scripts/resource-model-adapter.mjs --dry-run`（产物落 `C:\002START\ww-parallel\lane-dmg-res-model-b1d\.jxai\tmp\resource-model-dryrun\`）

| 指标 | B1c（前） | B1d（后） | 变动说明 |
|---|---:|---:|---|
| exit | 1 | 1 | 前 = violations 3；后 = blocksB1c 1（口径新增） |
| errors | 0 | 0 | — |
| violations | 3 | **0** | 景燃 lx 改布尔 |
| reconcile mismatches | 0 | 0 | 15 项检查全部 diff=0 |
| blocksB1c | 23 | **1** | window.partial 19→1、targetScoped 3→0、passive 1→已结构化 |
| unmapped 总数 | 478 | 454 | −24（含 flag.numericWrite 3） |
| 资源 | 264+7 | 264+7 | — |
| stateWrites | 345+4 | 348+4 | +3（lx 的三条写点转为 StateWriteDef） |
| windows（角色面） | 33 | 51 | +18 升窗（通用块 1 条不变 ⇒ `kinds.window` 34→52） |
| `kinds` form | 52 | 34 | −18（同上） |
| dedup kinds | `count:104/energy:3/flag:34/form:52/internal:3/stack:41/window:34` | `count:104/energy:3/flag:34/form:34/internal:3/stack:41/window:52` | — |
| `windows.json` | — | `candidates 53 / promoted 52 / partial 1 / fromInit 1 / exprDur 2 / normalizedInit 16` | 新增计数 |
| 未映射 byNature | pending 23 / data-defect 3 / out-of-scope 334 | pending 1 / out-of-scope 335 | data-defect 清零 |

后一次运行的末行原文：

```text
[resource-model-adapter] FAIL 角色 55（失败 0）通用块 7（成包 4）resources=264+7 stateWrites=348+4 sources=149 consumers=93 passives=35 anomalies=11 windows=51 axisInputs=22 manualFields=2 resGain=1 kinds=count:104/energy:3/flag:34/form:34/internal:3/stack:41/window:52 unmapped=454 blocksB1c=1 errors=0 violations=0
```

`gaps.json` 只剩一组一条：

```json
{"code":"window.partial","n":1,"nature":"pending",
 "at":"心.chilingArm",
 "reasons":["开窗写点不在数据层（init 是常量哨兵 = 窗不靠 init 打开；开窗在引擎内联/尚未迁移）"]}
```

数据哈希：`data\枚举-乘区.js` 前后都是 `1967B8BC…EAB8B`；`data\机制-状态.js` 由 `5308A424…37CF8` → `7E1BC9F2…7E924`（就是 §3 那 3 行，+10 字节）。

---

## 7. 命令与读数

| 命令 | rc | 末行/关键读数 |
|---|---:|---|
| `node --check _scripts/resource-model-schema.mjs` | 0 | 无语法错误 |
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `PASS cases=79 failed=0` |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `PASS cases=41 failed=0` |
| `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 45 / pass 45 / fail 0` |
| `node _scripts/schema-check.mjs` | 0 | `S3：H 0 ｜ W 71`、`S4：H 0 ｜ W 1`、`结论：结构契约通过` |
| `node _scripts/test-engine.mjs` | 0 | `全部通过 (739 项)` |
| `node _scripts/baseline-run.mjs` | 0 | `1245/1245 通过 ｜ verified 漂移 0 ｜ pending 漂移 0 ｜ exempt 1`；`结论：✓ 全绿` |
| `node _scripts/resource-model-adapter.mjs --dry-run` | 1 | 见 §6 末行（`errors=0 violations=0 blocksB1c=1`） |

日志：`C:\002START\ww-parallel\lane-dmg-res-model-b1d\.jxai\tmp\b1d\`（`schema-check.log`、`test-engine.log`、`baseline.log`、`dryrun.log`、`probe.json`、`reads.json`）。

---

## 8. 剩余阻塞（1 条，真待裁）

**`心.chilingArm`（敕令消费窗到期）**

- 数据层现状：`res.chilingArm = { label:"敕令消费窗到期", max:1e9, init:-1 }`；写点只有两条**关窗**（`rules[21]` 转相后置 -1、`rules[22]` down 置 -1）。
- 开窗事实：`鸣潮伤害模拟器.html:11814` 的 `_consumeArm()` 里 `_cset(sp, "chilingArm", t + sp.armWin, t)` —— 由「在场角色真实正伤害 + 固定秒桶 + 45 秒未到期 + 层数 > 0」四个引擎内联条件共同决定，**数据层没有对应规则**。
- 为什么不能用 `open.fromInit`：`init` 是常量 `-1`（= 窗永不靠 init 打开），fromInit 会变成假声明；schema 也把「常量 init 配 fromInit」判红。
- 为什么不能算过：模型里这条资源仍是 `form.role:"window"` + 两条 `StateWriteDef.role:"close"`，`WindowDef` 缺开窗来源；若强行升窗，B1e 迁移后会丢掉唯一的开窗点。

**B1e 二选一（本批不猜）**

1. **搬内联**（推荐）：把 `_consumeArm` 的开窗搬成数据规则（`on:"hit"` + `gate:[!auto, !consumeTick, res.chiling > 0, t <= res.chilingUntil, 秒桶去重]` + `set:{chilingArm:"t + armWin"}`），数据层补齐 `opens[]` 后自然升窗；代价是要把 `chilingGainSec` 的秒桶语义也搬进数据（或显式声明为引擎内建）。
2. **补口径**：模型新增 `open:{fromEngine:"<文件:行>"}` 标记（声明「开窗在引擎内联、B1e 之后仍需人工对齐」），把这条从 `window.partial` 降级为「已声明引擎开窗」；代价是模型接受一个无法静态校验的来源。

---

## 9. B1e 迁移建议

1. **`init:0 → -99` 随数据迁移一并落地**（ADR-9）。顺序：先改 16 条数据 → 立刻跑 `baseline-run` + `test-engine`；**逐条核 t=0 首拍**（§4.1 的 7 条 `t <=` 读法，重点秋水·mist、莫特斐·mtWin 两条无 `>0` 前置）。若某条在 t=0 真的少/多了数字，那是旧数据的历史缺陷被修正，须在批报告里逐条归因（`ledger.delta` 点名角色/行/卡），不能顺手改期望。
2. **`open.fromInit`（弗洛洛·cmdUntil）**：数据迁移时把 `init` 表达式搬成 `init:{mode:"expr"}` + `open:{fromInit:true}`，并把 `close.cond` 从 `res.cmdUntil > 0`（去重后）降为 `when:"expire"` 的补充条件；迁移后核「谢幕 / 切回弗洛洛提前结束」两条成对卡。
3. **心·chilingArm**：按 §8 方案 1 把 `_consumeArm` 的开窗搬进数据。搬运时注意 `chilingGainSec`（秒桶）与 `chilingNext`（首次消费排在下一整秒）属于**同一段内联语义**，只搬 `chilingArm` 会与 `_consumePush` 的排程脱节。
4. **`passive` 散文**：`卡提希娅.决意` 的散文降级为指向 `stack.决意层` 的 note（`resolvedBy` 里的六项就是迁移后的 `PassiveDef` 事实来源）；若要把它做成真 `PassiveDef`，需要新原语 `kind:"step"`（`{step:30, cap:4, per:0.25, target:"决意层", dur:15, decay:"layer"}`），否则只能双算或丢「逐层独立 15 秒」。
5. **W-20 数据侧**：赞妮【烈阳余烬】的 `targetScoped` 属于 A 类改数字（B0 缺陷批，不在本批）；模型侧已就绪（所有 state 分桶），数据侧补齐后不需要再改模型。
6. **UI/账本**：`st.tres` 分箱对 flag/时刻戳同样生效，UI 的「按目标查看资源」不要再按 kind 过滤；`resourceAnomalies` 的 `targetScoped` 字段（AnomalyDef 已有）可直接沿用。
7. **验收接法**：B1e 之后 dry-run 应做到 `blocksB1c=0`（届时 exit 0 才有意义）；建议在 B1e 报告里贴 `windows.json.summary` 的 `partial=0` 作为收口判据。

---

## 10. 提交边界

| 项 | 路径 |
|---|---|
| 代码 | `_scripts/resource-model-schema.mjs`、`_scripts/resource-model-adapter.mjs` |
| 测试 | `_scripts/resource-model-schema.test.mjs`、`_scripts/resource-model-adapter.test.mjs` |
| 数据（3 行） | `data/机制-状态.js` |
| 决策 | `_memory/ADR.md`（ADR-8 W-20 分桶、ADR-9 init 0 归一） |
| 报告 | `_work/dmg-res-model-b1d.md`（本文件） |

未暂存/未提交：`.jxai/tmp/**`（证据日志，按约定不进库）。`_memory/WORKLOG.md` 按 B1a~B1c 的先例留给**集成会话**更新，避免 lane 侧冲突。

**本批提交**：代码+数据+ADR = `2615bee06f41ebef55e775507ce2cae402b7285e`（父提交 `c211f35d`，6 文件）；报告为紧随其后的 docs 提交（哈希见 `git log -1 --format=%H`，含本行改动后即定稿）。`_work` 目录被 `.gitignore` 忽略，报告按既有 27 份 tracked 报告的先例用 `git add -f` 显式加入。分支 `parallel/dmg-res-model-b1d`，**未推送**。

---

## 11. 复现

```powershell
cd C:\002START\ww-parallel\lane-dmg-res-model-b1d
node --check _scripts/resource-model-schema.mjs
node --check _scripts/resource-model-adapter.mjs
node _scripts/resource-model-schema.mjs --selftest
node _scripts/resource-model-adapter.mjs --selftest
node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs
node _scripts/schema-check.mjs
node _scripts/test-engine.mjs
node _scripts/baseline-run.mjs
node _scripts/resource-model-adapter.mjs --dry-run
```

预期：前 7 条 rc 0；`--dry-run` rc 1，末行 `errors=0 violations=0 … blocksB1c=1`，`gaps.json` 只有 `心.chilingArm` 一条。
