# dmg-res-model-b1a · 统一资源模型 schema 与校验器（B1a）

- **分支**：`parallel/dmg-res-model-b1a`（独立克隆 `C:\002START\ww-parallel\lane-dmg-res-model-b1a`，起点 `01507e24`）
- **克隆证据**：`git clone --no-hardlinks` ⇒ `.git` 是真目录、`objects/info/alternates` **不存在**、`count-objects -v` 实测 `in-pack: 17569 / packs: 3`（自有一份对象库，不与主库共享）
- **性质**：**只建 schema / 校验器 / 测试，不改生产数据**。本批新增 2 个文件 + 本报告；`data/机制-状态.js`、引擎 html、`_scripts/schema-check.mjs`、`_scripts/test-engine.mjs`、`ui-v2/` 生产源码**一位未动**（`git status --porcelain` 只有两个 `??` 新脚本；`_work/` 在 `.gitignore` 里，本报告按 `git add -f` 显式路径提交，与仓内既有 `_work/*.md` 同法）
- **阶段**：只跑 `node --check` / `node --test` / `--selftest`；**未跑**九闸、`build`、`baseline-run`
- **依据**：`_work/resource-mechanics-unified-master-2026-12-11.md` §3.2 / §3.2b / §3.3–§3.6 / §3.15 / §3.17（pilot `lane-dmg-res-p0-3` 的 schema S5 与本批 C13/C14 同源）

---

## 0. 读数（先看表）

| 项 | 读数 | 取自 |
|---|---|---|
| 硬规则条数 | **11**（`SCHEMA` / `REF` / C1 / C2 / C4 / C8 / C9 / **C13 / C14 / C15 / C16**） | `HARD_RULES` 导出，`resource-model-schema.mjs` |
| 告警条数 | 4（C7 死资源 / W14 死输入 / W_UI_ENTRY 多主入口 / W_SIG 指纹缺 resVintage） | `WARN_RULES` 导出 |
| 自检用例 | **28** = 负例 23 + 正例 5，全绿 | `node _scripts/resource-model-schema.mjs --selftest` 末行 `cases=28 failed=0` |
| 单测 | **14 项全过** | `node --test _scripts/resource-model-schema.test.mjs` 末行 `pass 14 / fail 0` |
| 示例包规模 | resources 9（窗口 2）· sources 6 · consumers 6 · passives 1 · anomalies 2 · axisInputs 2 | 合法样例的 `counts`，errors=0、warnings=0 |
| 改坏必红 | 摘掉 C13/C14/C15/C16 各一条判据 ⇒ 单测**四次全红**；还原（sha256 逐位相同）⇒ **复绿** | §5.3 实验表 |
| 交付文件 | `_scripts/resource-model-schema.mjs` 72,098 B / 1,420 行；`_scripts/resource-model-schema.test.mjs` 14,366 B / 294 行 | `Get-Item` + 行数；UTF-8 无 BOM、LF（与仓内 `.mjs` 一致） |

---

## 1. 交付物与隔离证据

| 文件 | 作用 |
|---|---|
| `_scripts/resource-model-schema.mjs` | 模型包 typed validator + `--selftest` / `--file` CLI + `SAMPLE_MODEL` / `SELFTEST_CASES` / `HARD_RULES` / `WARN_RULES` 导出 |
| `_scripts/resource-model-schema.test.mjs` | `node --test` 自证：合法样例、23 条负例逐条「恰好命中」、反向自证、告警不哑、元检查、CLI 三种退出码、扫描器防误报 |
| `_work/dmg-res-model-b1a.md` | 本报告 |

**没有做的事**（派单硬约束，逐条核过）：

| 约束 | 证据 |
|---|---|
| 不改 `data/机制-状态.js` | `git status --porcelain` 无该路径 |
| 不改引擎 html | 同上 |
| 不改 `_scripts/schema-check.mjs` / `_scripts/test-engine.mjs` | 同上 |
| 不改 `ui-v2` 生产源码 | 同上 |
| 不推送、不跑九闸/build | 本批只执行 `node --check`、`node --test`、`--selftest` |

---

## 2. 模型包形状

一个「模型包」= 一个角色的声明集合（多角色可合并在同一包内，跨角色断言靠 `chr` 区分）：

```jsonc
{
  "version": 1,
  "axisInputs": [ /* AxisInputDef  —— ↔ 现库 DATA_AXIS_FIELDS._axis.fields */ ],
  "resources":  [ /* ResourceDef，含 kind:"window" 的 WindowDef */ ],
  "sources":    [ /* SourceDef   —— 确定性只在这里 */ ],
  "consumers":  [ /* ConsumerDef —— 只记账扣减，不 gate 技能（W-01） */ ],
  "passives":   [ /* PassiveDef  —— 阈值 / 线性读者 */ ],
  "anomalies":  [ /* AnomalyDef  —— 声明，不产伤害 */ ]
}
```

两条形状约定（写进校验器，不是口头约定）：

1. **一条资源一个 `ResourceDef`**，窗口是 `kind:"window"` 的资源变体（§3.2b），不是第二套实体；
2. **读者两种写法都收**：`readers: [ "<passiveId>" ]`（跨资源读者只挂 id）或 `readers: [ { …PassiveDef… } ]`（inline，`res` 缺省取所属资源）。

---

## 3. 字段表

图例：**必** = 必填；`枚举` 列出的取值之外的写法一律 `SCHEMA` 红。所有实体都默认**禁止未知字段**（拼错不报错、只静默失效，是这批要防的主要事故形态），`opts.allowUnknownFields` 才放行。

### 3.1 `ResourceDef`（含 §3.2b `WindowDef`）

| 字段 | 类型 | 必 | 判据 / 说明 |
|---|---|---|---|
| `id` | string | 必 | 必须等于 `<chr>.<key>`（键沿用旧 `res` 键，改名会断指纹/存档） |
| `chr` / `key` / `label` | string | 必 | 非空；`label` 是倍率池与 `sd.resName` 的唯一对齐键 |
| `kind` | 枚举 | 必 | `energy` / `stack` / `count` / `flag` / `form` / `internal` / `window` |
| `max` | `{mode:"const"\|"expr", value}` | 数值资源必 | `energy/stack/count` 必须有；`flag/form/internal` **不得有**（C1）；`window` 用**数字哨兵**（pilot 9999） |
| `init` | `{mode, value?}` | 必 | `mode ∈ full / zero / const / expr / keep`；`full` 只允许「有 max 的数值资源」；`zero/keep` 不写 value；`flag` 的 `const` 必须布尔；`expr` 走 C15；`window` 必须 `{mode:"const", value:-99}`（C16） |
| `unit` | string | — | 点/层/枚/次/秒 |
| `unlock` | `{chainMin?, onlyMode?, cond?}` | — | 声明级门（唯一 `_resLocked` 判据） |
| `determinism` | `{gen, why?}`（旧名 `genWhy` 可直搬） | 必 | C13；`why` 与 `genWhy` 只能写一个 |
| `scope` | 枚举 | 必 | `self` / `team` / `target` |
| `pool` | `{skillPool, resName?, resPerPoint?, resMax?}` | — | C9；`resName` 全包唯一 |
| `readers` | `(string \| PassiveDef)[]` | 必 | 可为空，但空必须配 `noReaderWhy`（I1 硬化） |
| `noReaderWhy` | string | 空 `readers` 时必 | 为什么这条资源没有读者 |
| `ui` | `{rowField?, axisField?, axisKey?, resCol?, condTerm?, hint?, internal?}` | — | 一个资源最多一个主入口（`rowField/resCol/condTerm` 多写 ⇒ `W_UI_ENTRY`） |
| `legacy` | `{shape?, ruleIndexes?:int[], notes?:string[]}` | — | 迁移留痕（原 `rules[]` 下标），供对拍与回滚 |
| `note` | string | — | 原文/口径说明（散文字段，不参与表达式扫描） |
| `open` | `{at:string, dur:number>0}` | 窗口必 | 开窗写法（C16） |
| `refresh` | `reset` \| `keep` | 窗口必 | C16；`keep` = 已在窗内不刷新 |
| `close` | `{when:"expire"\|"cond", cond?}` | 窗口必 | C16；`cond` 与 `when:"cond"` 必须成对 |

### 3.2 `SourceDef`（生成来源）

| 字段 | 类型 | 必 | 判据 |
|---|---|---|---|
| `id` | string | 必 | `<res>#src<n>`（正则硬校验；迁移后断言/账本按 id 点名单条） |
| `res` | ref | 必 | 必须解析到本包的 `ResourceDef.id`（REF） |
| `on` | string | 必 | 事件名；`opts.eventEnum` 传入后升级为硬枚举（见 §8-①） |
| `phase` | 枚举 | 必 | `pre / before / beforeHit / after / afterEffects / settle` |
| `when` | object | — | 结构化条件（内容留给引擎，这里只查形状） |
| `gate` | string[] | — | 额外门表达式；里面的 `res.<key>` 要能解析（REF） |
| `amount` | `{mode, value?, expr?, unknownInput?, paramKeys?}` | 必 | C2/C14：`const` 要有限数；`expr` 要表达式且 `res.` 引用可解析；`unknown` 要 `unknownInput` 且必须在 `axisInputs` 里；`param` 要 `paramKeys` |
| `per` | 枚举 | 必 | `action / hit / segment / tick / stack` |
| `icd` | number≥0 | — | 同类触发间隔 |
| `oncePerChr` / `oncePerAction` | bool | — | 去重口径 |
| `attribution` | `{by, scope}` | 必 | `by ∈ self/caster/owner/evChr/consumeBy`；`scope ∈ self/team` |
| `why` | string | 必 | 原文摘录（迁移期强制保留） |
| `legacyRule` | int \| null | — | 原 `rules[]` 下标 |

### 3.3 `ConsumerDef`（消耗方）

| 字段 | 类型 | 必 | 判据 |
|---|---|---|---|
| `id` | string | 必 | `<res>#use<n>` |
| `res` / `on` / `phase` / `when` | 同 SourceDef | 必/必/必/— | 同上 |
| `mode` | 枚举 | 必 | `fixed` / `all` / `upTo` / `clear`（C4） |
| `amount` | `{mode:"const"\|"expr"\|"unknown", value?}` | `fixed`/`upTo` 必 | C4；`all`/`clear` **不得写** `amount`（禁止裸 `res.x - N` 写回） |
| `cap` | number>0 | — | 单次上限（`min(res.x,N)` 的 N） |
| `clamp` | `{max?:number\|expr, min?:number}` | — | 写回钳制（0 链填超上限） |
| `ambiguous` | string[] | — | 同码多分支逐条写清（UI 要求人确认） |
| `thisHit` | bool | — | 触发那一拍自己是否吃效果 |
| `attribution` | `{by, scope}` | 必 | `consumeBy` 用于「消耗者得收益」 |
| `why` / `legacyRule` | — | 必 / — | — |

### 3.4 `PassiveDef`（阈值 / 线性）

| 字段 | 类型 | 必 | 判据 |
|---|---|---|---|
| `id` | string | 必 | `<res>#pas<n>` |
| `res` | ref | 必 | inline 读者可省（取所属资源） |
| `kind` | 枚举 | 必 | `threshold` / `linear` |
| `threshold` | number \| expr | threshold 必 | 达阈判定；**`cmp` 必须显式**（`>=` / `>`），不再靠正则 |
| `cmp` | 枚举 | threshold 必 | `>=` / `>` |
| `per` | number \| expr | linear 必 | 每点/每层系数 |
| `zone` | string | 必 | 乘区；`opts.zoneEnum` 传入后升级为硬枚举（见 §8-②） |
| `buffRef` / `scope` / `duration` / `thisHit` | — | —/必/—/— | Buff 窗口 id / 受益者 / 时长 / 自吃 |
| `why` / `legacyRule` | — | 必 / — | — |

### 3.5 `AnomalyDef`（异常元数据，不产伤害）

| 字段 | 类型 | 必 | 判据 |
|---|---|---|---|
| `id` | string | 必 | `<res>#anm`（允许 `#anm2` 这类序号后缀） |
| `res` | ref | 必 | 必须解析 |
| `source` | ref | — | 指向 `SourceDef.id`；混合来源必须挂来源，不挂资源 |
| `kind` | 枚举 | 必 | `genUnknown` / `paramMissing` / `branchAmbiguous`（不新增第五类） |
| `resolveBy` | 枚举 | 必 | `consume` / `param` / `branch` / `passive` |
| `blockingRule` | `{knownEnough?, allConsume?, thresholdReached?}` | 必 | 键只认这三个、至少一条、值为非空字符串（何时阻塞） |
| `sigKeys` | string[] | 必 | 非空；缺 `resVintage` ⇒ `W_SIG`（上游变化时旧确认不失效） |
| `pinAllowed` / `targetScoped` | bool | 必 | 是否允许固定当前值 / 是否按目标隔离 |
| `ui` | `{rowBadge?, barText?}` | — | 只读视图 |

### 3.6 `AxisInputDef`（轴级输入）

| 字段 | 类型 | 必 | 判据 |
|---|---|---|---|
| `key` | string | 必 | 标识符（`axisVal('<key>')` 要按字面量对账）；全包唯一 |
| `type` | string | — | 输入类型（`number` 等） |
| `def` / `min` / `max` | number | — | 默认值/范围；`max ≥ min` |
| `note` | string | — | 原文依据（为什么默认是 0） |

---

## 4. 硬规则与判据

### 4.1 本次必交四条（C13–C16）

| 码 | 判据（可执行口径） | 反向（改坏必红）用例 |
|---|---|---|
| **C13** | `determinism.gen ∈ {known, unknown}`（严格两档，`param/na` 为 §3.15 括号扩展档，仅在 `opts.allowGenParamNa` 下放行）；`gen="unknown"` ⇒ `determinism.why`（旧名 `genWhy`）**非空且非纯空白** | 非法 `gen:"guess"`、`why:"\t "`、`why` 缺失、`gen:"param"` 默认档 —— 4 条 |
| **C14** | 整包序列化后正则扫 `axisVal('<key>')`，键必须是 `axisInputs` 里的同名 key；`amount.unknownInput` 同样必须已声明。散文字段（`why/note/hint/label/noReaderWhy/legacy.notes/shape`）**跳过**，注释里的占位不算读取点 | `axisVal('nobody')`、`unknownInput:"ktlMistGain"` —— 2 条 |
| **C15** | `init.mode="expr"` 的表达式里出现 `res.<key>` 或 `res[` ⇒ 红（建场时 `Mech.initTeam` 用**空 res** 求值，跨资源读恒取 0；self 引用同样禁止） | `init:"res.句点 >= 50 ? 4 : 2"` —— 1 条 |
| **C16** | `kind="window"` ⇒ `open{at,dur>0}`、`refresh ∈ {reset,keep}`、`close{when ∈ {expire,cond}}` 三者必填；`when="cond"` 必须有 `cond`，`when="expire"` 不得有 `cond`；`init` 必须是 `const/-99` | 缺 `refresh`、`refresh:"merge"`、缺 `close`、缺 `open`、`init:-1` —— 5 条 |

### 4.2 顺带落地（在模型内可判，不加引擎就能守）

| 码 | 判据 | 来源 |
|---|---|---|
| `SCHEMA` | 必填字段、类型、未知键、id 命名（`<chr>.<key>` / `#src n` / `#use n` / `#pas n` / `#anm`）、`when`/`ui`/`legacy` 形状 | §3.2–§3.6 |
| `REF` | `sources/consumers/passives/anomalies.res` 可解析；`source` 可解析；`readers` 的 id 可解析；**表达式里的 `res.<key>` 按「角色 → 键集合」解析**（跨角色读算悬空） | §3.3–§3.6 |
| `C1` | `kind` 与 `max` 自洽；`flag/form/internal` 不得有 `max`；`init:"full"` 只给有 `max` 的数值资源 | §3.15 C1 · INV-18 |
| `C2` | 数值资源：`gen="unknown"` ⇒ 至少一条 `amount.mode ∈ {unknown,param}`；`gen="known"` ⇒ 不得有未知档来源（双向）；`gen="param"` ⇒ 至少有 `param` 来源；数值资源 `gen="na"` ⇒ 红。窗口挂 `SourceDef` ⇒ 红 | §3.15 C2 |
| `C4` | 每个消耗必须有 `mode`；`fixed/upTo` 必须有 `amount`；`all/clear` 不得有 `amount` | §3.15 C4 |
| `C8` | flag 不得被数值写：不能有 `SourceDef`；消耗只允许 `mode:"clear"` | §3.15 C8 · INV-10 |
| `C9` | `pool.skillPool=true` ⇒ `kind ∈ {energy,stack}` + 有 `max` + 有 `label`；`resName` 全包唯一 | §3.15 C9 |

### 4.3 告警（不判红，但每条都有用例真打到）

| 码 | 判据 |
|---|---|
| `C7` | 无 UI 入口、无来源、无读者、且不是 `window`/`internal` ⇒ 死资源 |
| `W14` | `axisInputs` 声明了但全包没有 `axisVal`/`unknownInput` 读它（死输入） |
| `W_UI_ENTRY` | 一条资源同时写了 `rowField/resCol/condTerm` 里的两个以上 |
| `W_SIG` | 异常指纹缺 `resVintage` |

### 4.4 明确**未**落地（需要生产件/审计表/引擎锚，留给 B1b 与 A2）

| 码 | 为什么本批做不了 | 归属 |
|---|---|---|
| C3（`expr` 可静态枚举依赖） | 需要一套表达式 tokenizer 或复用 `schema-check` 的引用抽取；本批只做了「`res.<key>` 可解析」这一半 | B1b 迁移脚本 + A2 |
| C5（`max` 静态值但原文按链变化） | 判据在审计表 `CHAIN_LOCKED`（§0.5.3），不在模型里 | B1b |
| C6（声明级门与规则级门双写） | 需要「链专属资源 ⇒ 每条写/读规则带 `gate`」的跨层对账，且 `gate` 表达式语法尚未定稿 | B1b，需先定 `gate` 语法 |
| C10（`scope:"target"` 不得同时挂 stack） | 文档原句是拿旧 `targetScoped` + `stack` 说的，新模型 `scope` 与 `kind` 的搭配还需 Wu 拍（见 §8-③） | 待裁 |
| C11（条件术语同名资源只读） | 需要 `DATA_COND_TERMS` | B1b |
| C12（异常只读） | 需要引擎源码锚 + 行为对拍 | A2 |

---

## 5. 测试与自检

### 5.1 命令与读数

```powershell
cd C:\002START\ww-parallel\lane-dmg-res-model-b1a
node --check _scripts/resource-model-schema.mjs            # 语法（无输出即通过）
node _scripts/resource-model-schema.mjs --selftest          # 末行：PASS cases=28 failed=0
node _scripts/resource-model-schema.mjs --selftest --json   # 机器读数
node --test _scripts/resource-model-schema.test.mjs         # 末行：pass 14 / fail 0
```

实测（本次，2026-12-11）：

| 命令 | 末行 / 读数 |
|---|---|
| `--selftest` | `[resource-model-schema:selftest] PASS cases=28 failed=0` |
| `node --test` | `tests 14 · pass 14 · fail 0 · duration_ms ≈ 467` |

### 5.2 用例矩阵（28 = 负例 23 + 正例 5）

| 类 | 用例 | 期望 |
|---|---|---|
| 正 | 合法样例（六实体齐备） | 0 错误 0 告警，counts 精确 |
| 正 | 散文里的 `axisVal('<key>')` 不算读取点 | 0 错误（防误报） |
| 正 | `max` 表达式允许读其他资源（只有 `init` 禁止） | 0 错误 |
| 正 | `gen:"param"` + `param` 来源，在 `allowGenParamNa` 下放行 | 0 错误 |
| 正 | 窗口 `gen:"na"`，在 `allowGenParamNa` 下放行 | 0 错误 |
| 负 | 缺 `ResourceDef.label` / 缺 `SourceDef.why` / 窗口挂 `SourceDef` / 消费引用悬空 | `SCHEMA` / `SCHEMA` / `SCHEMA` / `REF` |
| 负 | 数值资源缺 `max` / flag 写 `max` | `C1` / `C1` |
| 负 | `gen=unknown` 无未知来源 / `gen=known` 挂未知来源 | `C2` / `C2` |
| 负 | `mode=upTo` 缺 `amount` | `C4` |
| 负 | flag 挂数值来源 / flag 标 `skillPool` | `C8` / `C9` |
| 负 | 非法 `gen` / `genWhy` 空白 / `genWhy` 缺失 / `gen:"param"` 默认档 | `C13`×4 |
| 负 | `axisVal` 无字段 / `unknownInput` 无字段 | `C14`×2 |
| 负 | `init` 跨资源 | `C15` |
| 负 | 窗口缺 `refresh` / 非法 `refresh` / 缺 `close` / 缺 `open` / `init` 非 -99 | `C16`×5 |

每条负例的断言是**恰好等于**声明的码集合（`assert.deepEqual(codesOf(report), expected.sort())`），不是「包含」——
多报一个码也会红，避免「靠别的错误顺手变红」。

### 5.3 反向自证：摘掉判据必红、还原复绿（实测）

在真文件上逐条摘掉判据 → 跑 `node --test` → 用原字节还原 → 再跑：

| 摘掉的判据 | 单测结果 | 变红的测试 |
|---|---|---|
| C13「空白 `genWhy`」分支 `if (…)` → `if (false)` | **exit 1** | `自检负例…`、`反向自证…`、`CLI --selftest…`、`CLI --file…` |
| C14 `axisVal` 对账 `if (!axisKeys.has(c.key))` → `if (false)` | **exit 1** | `自检负例…`、`反向自证…`、`CLI --selftest…` |
| C15 `checkInitRefs` 首行直接 `return` | **exit 1** | `自检负例…`、`反向自证…`、`元检查…`、`CLI --selftest…` |
| C16 `refresh` 枚举整行注释掉 | **exit 1** | `自检负例…`、`反向自证…`、`CLI --selftest…` |
| （全部还原，sha256 逐位相同） | **exit 0** | 无 |

「元检查」这条单测是常驻的对称判据：`HARD_RULES` / `WARN_RULES` 里每个码都**必须**被至少一条用例真打到，
将来谁加了一条规则却没写负例，这条元检查立刻红（防止「写着不判」的装饰性规则）。

### 5.4 与 113 六问对照

| # | 六问 | 本批回答 |
|---|---|---|
| 1 | 打生产件还是副本？ | `validateModel` 就是交付件本身；测试直接 import 它，没有第二套判据 |
| 2 | 有没有反向自证？ | 有：23 条负例「恰好命中」+ §5.3 四次真实摘判据实验 + 还原逐位复绿 |
| 3 | 条件写进断言体了吗？ | 断言体里直接调 `validateModel(mutated)` 并比对码集合；条件不在用例名里 |
| 4 | 期望值被放宽了吗？ | 没有容差；码集合用 `deepEqual`，多一个码即失败 |
| 5 | 换环境说得清吗？ | 不依赖网络/浏览器/端口；只用 `node:test` + `node:child_process`（临时 JSON 走 `os.tmpdir()`） |
| 6 | 哪道闸真吃得到？ | 本批**不进九闸**（派单限定）；B1b 接入后由 `schema-check` 的 A2 增量与迁移脚本消费，见 §6 |

---

## 6. 与现有 `schema-check.mjs` 的分工

一句话：**`schema-check` 管「今天已经在生产数据里的声明」，本校验器管「还没进生产的模型包」**；迁移期两套并行、**互为对拍**，不互相替代。

| 维度 | `_scripts/schema-check.mjs`（九闸之一） | `_scripts/resource-model-schema.mjs`（本批） |
|---|---|---|
| 输入 | 直接 import `data/机制-状态.js` 等生产数据 + 引擎源码 | 一个 JSON 模型包（对象字面量也行），**不读任何生产数据** |
| 形状 | 旧声明（`res.<k>` 平铺字段、`rules[].gain/take/set/if`） | 新模型六实体（`ResourceDef/SourceDef/ConsumerDef/PassiveDef/AnomalyDef/WindowDef`） |
| C13 现状 | `data.gen ∈ {known,unknown}` + `genWhy` 非空（pilot S5 已落） | 同判据落在 `determinism.gen/why`（`genWhy` 作兼容别名） |
| C14 现状 | 扫整棵 `DATA_STATES.<chr>` 的 `axisVal('<key>')`，对账 `DATA_AXIS_FIELDS._axis.fields` | 扫整包表达式，对账 `axisInputs`；**额外**要求 `amount.unknownInput` 也有输入口 |
| 覆盖面 | 全库 60 角色 + 引擎接线（S1~S9 多段，24 万行级） | 只到「模型包」；不看引擎是否真派发（那是 S5c 的事） |
| 输出 | `hard()` / `warn()` 累加，进九闸汇总 | `{ok, errors[], warnings[], counts, codes}` + CLI 退出码 |
| 何时跑 | 每次验收（九闸） | B1b 迁移 dry-run 的每一步；A2 的引擎单测；改动 schema 后 `--selftest` |
| 谁来验它 | 九闸 `schema` 项 | `node --test _scripts/resource-model-schema.test.mjs` + §5.3 摘判据实验 |

**交接边界（给 B1b 的硬约束）**：

1. 迁移完成前，`schema-check` 的 S5 两段（gen/genWhy、axisVal↔`_axis`）**不得删**——它守的是还没迁的旧声明；
2. B1b 的迁移脚本必须**同时**跑两套：旧声明过 S5、新包过本校验器，并对同一角色做「旧声明 ↔ 新包」逐条对账（§7 步骤 4）；
3. 最后一个角色迁完、`DATA_STATES.res` 退化为「由模型包生成」之后，才把 S5 的两段换成「读模型包 + 断言等价」的薄壳（A2 收尾）。

---

## 7. B1b 迁移建议

> 目标：把声明搬进新模型而不动一位数字（INV-07）。本批已把「搬完长什么样、缺什么会红」钉死，B1b 只做搬运与对账。

| # | 步骤 | 产出 | 验收 |
|---|---|---|---|
| 0 | **先冻结口径**：确认 §8 的六条待裁（尤其 `gen` 是否开 `param/na`、flag 的写原语、`gate` 语法） | 一页口径记录 | Wu 或经理签收 |
| 1 | 写 dry-run 适配器 `_scripts/resource-model-from-state.mjs`（**只读**生产数据，输出 `_work/resource-model/<chr>.json`） | 每角色一个模型包 | 脚本能跑完 60 角色，零写盘到 `data/` |
| 2 | 按 §4.1 决策树分 `kind`；`res` 里 `*Until|*At|*Last|*From|*Start` 归 `window`，`internal`/`flag` 归非数值 | 键 → kind → 批 三列清单（人工抽检 10%） | 清单能解释每一条「无 max 的 40 条」 |
| 3 | 旧 `rules[]` 拆成 `SourceDef`/`ConsumerDef`：一条 `take` 一条 `ConsumerDef`（**同资源多次 take 分条**，`removed` 改累计数组）、`set` 写 flag 保留在原语层 | 每角色 sources/consumers | 拆分前后「写/读点数」逐条对上（517 条规则不漏） |
| 4 | **两边对拍**：同一角色，(a) 旧声明过 S5；(b) 新包过本校验器；(c) 逐条对账 `res` 键集合、`max/init` 取值、`gen/genWhy`、`axisVal` ↔ 轴级输入 | 对账表 | 差异为 0 或逐条归因（不允许「差不多」） |
| 5 | 补模型才要求的字段：`scope`、`attribution`、`why`（逐条原文）、`noReaderWhy`、`legacy{shape,ruleIndexes}` | 90% 以上资源一次过 | 剩余的按 §8 待裁处理，不猜 |
| 6 | 与 UI 入口对账：`ui.rowField` ↔ `initFromAxis`（68 条）、`ui.resCol` ↔ `DATA_AXIS_RES_COL`（8 条）、`axisInputs` ↔ `_axis.fields`（40 条） | 三张映射表 | 一条资源最多一个主入口（`W_UI_ENTRY` 为 0） |
| 7 | 把 `validateModel` 接进迁移脚本的 fail-fast（`process.exitCode = 1`），并保留 `--json` 读数进批次报告 | 迁移脚本自带闸 | 「改坏必红」在脚本层同样成立（改坏一条 `gen` ⇒ 该角色不落盘） |

**迁移期必须注意的三处「顺序即语义」**（§3.16，模型已能表达但搬运时容易丢）：

1. 卜灵「少阳先写、阴阳相生后读」靠 `set` 键序 —— 迁移后应改成显式依赖（`derive` 或声明序校验），本批**未**建模，B1b 要在第 4 步逐条登记；
2. 坎特蕾拉「迷离归 0 → 关窗」必须排 `take` 之后 —— 新模型已把它写成 `close.when:"cond"` + `cond`，**不再依赖数组下标**，这正是本批 C16 要守的；
3. 卡卡罗 `rules[0]` 必须仍是猎杀影（断言表按下标引用）—— 搬运一律**追加在末尾**，并把下标引用改成 id 引用。

---

## 8. 待裁 / 风险（本批不猜，逐条点名）

| # | 事项 | 现状 | 影响 |
|---|---|---|---|
| ① | `on`（事件名）枚举 | 生产数据实测 **24 个不同值**（`hit/manual/enter/effectNotice/…/gain`），文档只说「18 种」但未枚举，故本批**不硬编码**，只查类型；B1b 传 `eventEnum` 即升级为硬枚举 | 拼错 `on` 目前不会红（靠 B1b 传枚举） |
| ② | `zone`（乘区）词表 | 真值在 `data/枚举-乘区.js`（`add` 22 条 + `buffOnly` + `sideChannel` + `nonDamage`），本批不 import 数据文件，传 `zoneEnum` 才硬校验 | 同上 |
| ③ | `scope:"target"` 与 `kind:"stack"` 的搭配（C10） | 文档原句基于旧 `targetScoped`，新模型语义待定 | B1b 第 2 步会撞上（千咲时间戳/flag 曾误标 `targetScoped`） |
| ④ | flag 的写原语 | 新模型六实体里没有「set 布尔」，本批只做了「flag 不得有数值来源 / 消耗只允许 clear」 | B1b 需要决定：flag 置位是否新增 `SetDef`，或继续留在引擎内联原语里 |
| ⑤ | `gen:"param"/"na"` | §3.15 C13 括号里有、派单只说 `known|unknown` | 本批默认严格两档，`allowGenParamNa` 显式开启（两条用例各钉一次行为），等 Wu 拍 |
| ⑥ | `gate` 表达式语法 | 现库是 `{res,min,max,eq}` 对象 + `!form.X` 字符串混用 | C6「声明级门 + 规则级门双写」无法在模型里判；B1b 需先统一 `gate` 语法 |

---

## 9. 复跑命令（本批全部命令）

```powershell
cd C:\002START\ww-parallel\lane-dmg-res-model-b1a
node --check _scripts/resource-model-schema.mjs
node --check _scripts/resource-model-schema.test.mjs
node _scripts/resource-model-schema.mjs --selftest
node --test _scripts/resource-model-schema.test.mjs
```

> 本批**没有**跑 `verify-all` / `baseline-run` / `build`（派单限定：B1a 只跑 `node --test` 与 `node --check`/`--selftest`）。
> 改动全部落在两个新文件 + 本报告；未推送远程。