# B2a · 伤害资源统一模型运行时 loader（试点 长离·离火）· 实施报告

> 日期：2026-12-12 ｜ 来源派单：数字助理 ｜ 主库：`C:\002START\鸣潮伤害模拟器2`（起点提交 `1aef84e0`）
> 实施克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2a`（分支 `parallel/dmg-res-runtime-b2a`）
> 边界：**不 build、不跑九闸、不更新 8787、不推送**；`data/`、`鸣潮伤害模拟器.html`、基准卡、指纹、九闸口径**均未改动**。
> 依据：`_scripts/resource-model-schema.mjs`／`resource-model-adapter.mjs`／`resource-model-compile.mjs`、`_work/dmg-res-model-b1e-integration.md`、`_work/resource-mechanics-unified-master-2026-12-11.md`、`AGENTS.md`、`_memory/MEMORY.md`、`机制交流/113-新测试编写规范.md`。

---

## 1. 结论先行

| # | 项 | 实测结果 |
|---:|---|---|
| 1 | 克隆独立性 | `git clone --no-hardlinks` 建库；`.git` 为实目录（对象包 48,014,424 B / 258 个对象子目录）；`objects/info/alternates` **不存在**；`--git-common-dir = .git` |
| 2 | loader 入口 | 注入源码 `ui-v2/build/resourceModelRuntimeSource.js` → `resourceModelRuntimeSource` + `observeResourceModelRuntime(observation)`；接入 `ui-v2/build/factorySource.js`（所有 ui-v2 / 浏览器构建的唯一引擎入口） |
| 3 | feature flag | `RESOURCE_MODEL_RUNTIME`：**构建期缺省 0**（注入源码里的常量 `RESOURCE_MODEL_RUNTIME_DEFAULT = 0`）＋ 每次计算的 `input.resourceModelRuntime`；两者同时满足「开关=1 且带包」才接管 |
| 4 | pilot | **长离·离火 `长离.lihuo`**（kind=count、生成全常量 1/1/4、清空 1 条、无窗口/无链门/无 anyChr/无 ICD/无 target 步；读者是引擎表达式 `0.05*res.lihuo` ⇒ 值变即伤害变） |
| 5 | ① flag 关闭 0 漂移 | 给包不给开关：`total=62835.756463`、逐击 5 项 `Δ=0`、离火逐行 `[4→0,0→1,1→2,2→3,3→4]` 全同；**除新增只读读数外整份结果对象逐位相同**；`steps=0` |
| 6 | ② flag 开启逐击一致 | 同一轴：逐击 `Δ=[0,0,0,0,0]`、`total Δ=0`、离火逐行逐位相同；`steps=5`、规则序列 `[2,0,0,0,1]`；真基准 rotation `长离@c0`（12 行）两档 `total=97037.123204` 且 12 击逐位相同 |
| 7 | ③ 模型变异必变 | generation `+1→+2`：`total +988.720737`，逐击 `Δ=[0,0,+155.758607,+192.049258,+640.912872]`；consumption `clear→扣3`：`total +1048.454715`，逐击 `Δ=[0,+155.758607,+155.758607,+96.024629,+640.912872]`；改回原值 ⇒ `Δ=0`（反向复绿） |
| 8 | ④ 旧轴无新字段兼容 | 轴行种子 `lihuo=0`（旧字段，无任何模型字段）两档逐位相同、第 0 行 `before=0`（起手值以引擎为准，不是声明 init 4）；真基准 rotation 同样两档逐位相同 |
| 9 | ⑤ 非法包 fail-closed | 13 类坏包（格式/scope/无资源/kind/链门/max 不一致/非 const 生成/anyChr/gate/漏映射/映射错位/消耗方式）逐个 `ok=false`、`steps=0`，总伤与逐击与 legacy 逐位相同 |
| 10 | 测试读数 | `test-engine` **740/740**（739＋C743）、`baseline-run` **1245/1245**（闸0 ✓、闸2 19 类、漂移 0）、`schema-check` **H=0 / W=72**（S3 71 / S4 1）、`runtime 专项` **8/8**、`ui-v2 全量` **431/431**（423＋8）；全部 exit 0 |
| 11 | 生产件未动 | `鸣潮伤害模拟器.html` sha256 = `09bc62579b33a977fe08d7d8b8f8c7e0dea891c9fef9e686901fef06099e5750`，与 `_scripts/baseline/manifest.json` 的 `engine.htmlSha` **逐字相同**；编译包 `manifest.json` sha256 `9a8b3a2f…` 与 B1e 集成记录**逐字相同** |

---

## 2. 克隆与工作树边界

### 2.1 克隆

```powershell
git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-res-runtime-b2a
git checkout -b parallel/dmg-res-runtime-b2a      # 起点 = 1aef84e0（与主库 HEAD 同）
```

| 判据 | 实测 |
|---|---|
| `git rev-parse HEAD` | `1aef84e0584536cb6f8b31e5bdb7ace111da4f3d` |
| 分支 | `parallel/dmg-res-runtime-b2a` |
| `.git/objects/info/alternates` | 文件不存在（`Test-Path` → False），无共享对象库 |
| `git rev-parse --git-dir` / `--git-common-dir` | `.git` / `.git`（普通仓库，非 worktree 挂载） |
| 对象包体量 | 11 个 pack / 合计 48,014,424 B |

### 2.2 生产件 diff（显式路径）

| 文件 | 类型 | 内容 |
|---|---|---|
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b2a\ui-v2\build\resourceModelRuntimeSource.js` | 新增 | 浏览器兼容 loader 独立源码 + 两个注入锚点 |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b2a\ui-v2\build\factorySource.js` | 改（+8 行） | import / 注入调用 / 嵌入源码 / `_rmOpen(input)` / 返回值新增只读读数 |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b2a\ui-v2\tests\resourceModelRuntime.test.js` | 新增 | runtime 专项五条（8 个用例） |
| `C:\002START\ww-parallel\lane-dmg-res-runtime-b2a\_scripts\test-engine.mjs` | 改（+72 行） | 新增 C743（接线/默认关闭/锚点契约 + 子判据跑 runtime 专项） |

未改动（逐字节）：`data/`（16 文件）、`鸣潮伤害模拟器.html`、`_scripts/resource-model-*.mjs`、`_scripts/baseline/**`（cards/rotations/manifest）、`_scripts/fingerprint/**`、`ui-v2/src/**`。
证据：`htmlSha` 与 baseline manifest 记录一致（§1 第 11 行）；`resource-model-compiled/manifest.json` 的 sha256 与 B1e 集成的 `9a8b3a2f…` 逐字相同（编译输入没变）。

---

## 3. pilot 选择（为什么是 长离·离火）

### 3.1 候选筛选（只读探针：`DATA_STATES` 全量 242 个 `res` 键 → 116 个「非 flag/非内部/非窗口/有 max/无链门」→ 再按「写规则 ≤2 条且有基准卡」收敛到 48 个 → 再要求编译模型条目全为常量且无门）

| 候选 | kind | 生成/消耗 | 淘汰理由 |
|---|---|---|---|
| 露西·SQL `sql` | count | const 1 / take 1 | max=1、起手 full=1 ⇒ generation 变异被上限吃掉，只能靠消耗变异；且来源带 `gate: res.sql < 1`、消耗 `amount.mode=expr`（超出 B2a 子集） |
| 景燃·祸兮福兮 `ghx` | **stack** | set 另一资源 | kind 不是 count/energy；生成是跨资源表达式 |
| 西格莉卡·日灵能量 `deling` | count | const 10 / 表达式两档 | 来源带 `when.cast:"声骸"`＋`seq.count(code)`＋`anyChr`；消耗是两档表达式（子集外） |
| 秧秧·玄翎·风息相依 `fengxi` | count | const 1 / set 0 | 来源带 `anyChr`＋`icd`＋`when.effAny`；读者是 flag（不产伤害） |
| 绯雪·淬寒 `ch` | count | +1 / take 3 | 读者只是 `if` 门槛，不做乘区；变异的可见性依赖 `dg` 的连锁 |
| 清宵·琴心 `qin` | count | expr 45(+30) / clear | 模型标 `noReaderWhy`：全库无读取点 ⇒ 值变**不改变伤害**（变异不判别） |
| 白芷·念意 `念意` | count | +1 / take all | 读者是治疗跳数，不产伤害；`read=false` |
| 陆·赫斯·终局之释义 `layers` | count | const / take | `read=false`；且该角色本批有 W-14/W-15 待裁 |
| **长离·离火 `lihuo`** | **count** | **const 1/1/4 + clear** | **选中**（见 §3.2） |

### 3.2 选中理由（逐条对上派单要求）

| 要求 | 长离·离火 |
|---|---|
| 主库已有 | `data/机制-状态.js` 的 `DATA_STATES.长离.res.lihuo`（max 4 / init 4，形状 `gen,genWhy,init,label,max,note`） |
| 生成确定性 | `gen:"known"`（原文逐条给了数：a11 +1、a21 +1、r1 +4），模型三条条目全是 `amount.mode='const'` |
| 无窗口 | 该资源模型包 `migration.windows.count = 0`；三名写规则没有 `Until/At/Last` 语义 |
| count/energy | `ResourceDef.kind = "count"`（adapter 判定：有 max 的数值资源，默认 count） |
| 低风险 | 写规则只有 3 条（`rules[0]` gain、`rules[1]` gain、`rules[2]` clear），无链门/模态门/anyChr/ICD/target 步/`targetScoped`/`stack`/`flag` |
| baseline 有覆盖 | `_scripts/baseline/cards/长离.json`（单技能卡 0/1/3/6 链）＋ `rotations/长离@c0|c1|c3|c6.json` 四条真基准轴；本报告用 `长离@c0`（12 行）做了两档对照 |
| 变异可观测 | 读者是引擎表达式 `add.elem = 0.05 * res.lihuo`（固有【潜谋】每层热熔 +5%，`approx('changli_qianmou')` 缺省开）⇒ 资源值变 ⇒ 伤害变，且**不需要**改动任何读者 |

模型包内条目（生产编译器现编，`migration.validated.ok = true`）：

| 类型 | id | legacyRule | phase | 数值 |
|---|---|---:|---|---|
| SourceDef | `长离.lihuo#src1` | 0 | pre | const 1（`when.skills=[a11,a21]`） |
| SourceDef | `长离.lihuo#src2` | 1 | pre | const 4（`when.skill=r1`） |
| ConsumerDef | `长离.lihuo#use1` | 2 | after | mode clear（`when.skill=z21`） |

---

## 4. loader 设计与入口

### 4.1 两层：独立源码 + 引擎注入

| 层 | 落点 | 说明 |
|---|---|---|
| 独立源码 | `ui-v2/build/resourceModelRuntimeSource.js` | `resourceModelRuntimeSource`（`String.raw` 源码，**不含任何 node API**：无 `require(`/`from "node:`/`process.env`）；`observeResourceModelRuntime(observation)` 负责三个锚点 |
| 引擎注入 | `ui-v2/build/factorySource.js` | ① `import` + ② 在 `observeResourceState` **之后**调 `observeResourceModelRuntime` + ③ 模板里 `${resourceModelRuntimeSource}` + ④ `calculate()` 里 `_rmOpen(input)`（在 `simulateWithBuffOverrides` 之前）+ ⑤ 返回值 `resourceModelRuntime: _rmReport()` |

为什么注入在 ui-v2 工厂而不是 `鸣潮伤害模拟器.html`：工厂是 ui-v2（桌面端/浏览器构建）的**唯一引擎入口**（`#legacyFactory` → `build/nodeFactory.js` 或 vite 的 `virtual:legacy-engine`），而原版 HTML 是基准/指纹/九闸的**权威对照物**——B2a 的边界就是「原版 HTML 与 data/ 逐字节不变」，所以 loader 不许碰它（§1 第 11 行的 htmlSha 即证据）。

### 4.2 接管点（唯一）：`_steps()` 的同刻改写

模型条目按 `legacyRule` 下标映射到**同一条规则**，在引擎写完该规则之后、用模型的数值覆盖同一资源。规则**何时**触发（`when/if/gate/icd/phase`）仍由引擎判定 —— loader 只替换「写多少」，不重写调度（对应 B1e 报告 §8 第 2 条：引擎仍内联时不要假装已迁移）。

| 锚点 | 位置 | 注入内容 |
|---|---|---|
| `let removed = 0;` | `鸣潮伤害模拟器.html:6563`（`_steps()` 第 6562 行函数体第一行，全文出现 1 次） | `const _rmBase = _rmCapture(st);`（本规则执行前的引擎值 → 重同步判据） |
| `        return removed;\n      }\n      // 单条「目标状态」改动` | `鸣潮伤害模拟器.html:6613`（普通返回路径末行，全文出现 1 次） | `_rmSettle(st, rule, _rmBase, env);`（模型的同刻数值） |
| `_rsReset();` | `ui-v2/build/resourceStateSource.js` 注入的每场重置点 | `_rmReset();`（每跑一次 `runSimulation` 清模型状态；`simulateWithBuffOverrides` 预跑那一轮同样清） |

写回方式：`st.res[key] = min(max, value)`。这是 `_set()` 在**本试点子集**上的等价式 —— 试点校验已排掉 `flag`/`targetScoped`/`stack`/`chainMin`/`onlyMode`（`_set` 的其余分支都不存在），且模型 `max` 必须与生产数据逐位相等（否则 fail-closed）。`_set` 是 `Mech` 闭包内的局部函数，注入层拿不到；`Mech.stateSet` 需要队伍 Map（`_steps` 只有 `st`）。这一取舍写进 §7「已知限制」。

### 4.3 feature flag（三级，默认关闭）

| 级 | 形式 | 缺省 | 语义 |
|---|---|---|---|
| 构建期 | 环境变量 `RESOURCE_MODEL_RUNTIME`（`resourceModelRuntimeSource.js` 读一次，写进注入常量） | `0` | 由 `factorySource` 生成代码时固化；浏览器构建同样得到 0 |
| 运行期 | `input.resourceModelRuntime`（每次 `calculate`） | 未给 = 用构建期值 | 允许同一份构建按轴开关（诊断/对照） |
| 包 | `input.resourceModel`（编译模型包 JSON） | 未给 = 不启用 | 只给包不给开关 **不接管**（开关优先） |

`_rmReport()` 三种「不接管」都有可读原因：`未提供 resourceModel（缺省 = 不启用）`、`RESOURCE_MODEL_RUNTIME=0（默认关闭）`、以及逐条校验错误。

### 4.4 fail-closed 校验（14 类，任一不过即整体不接管）

1 `format = ww-resource-model-package/1`；2 `scope = character`；3 非 `na`；4 `bundle.resources` 存在；5 包内必须有试点资源且 `id` 一致；6 `kind = count`、`scope = self`；7 `max` 为 const 且**与生产数据逐位相等**；8 `init.mode ∈ {full,const,zero}`；9 无 `unlock`/`targetScoped`/`flag`/`readers`；10 `determinism.gen = known`；11 来源：`on=hit`、`per∈{hit,action}`、`amount const≥0`、无 `anyChr`/`icd`/`gate`、`attribution.by=self`、`when` 只含 `skill/skills`、`legacyRule` 为整数；12 消耗：`on=hit`、`mode∈{fixed,upTo,all,clear}`（fixed/upTo 需 const 数值）、无 `ambiguous`/`gate`、`attribution.by=self`；13 **映射完备**：数据里每条写试点资源的规则都必须有模型条目，每条条目指向的规则必须真的写它且不带 `target/targets`；14 包内 `stateWrites`/`anomalies` 不得引用试点资源。

---

## 5. 五条断言与证据

> 全部打在**生产件**上：包由 `_scripts/resource-model-compile.mjs` 现编（不是夹具副本），计算走 `ui-v2/src/engine/bridge.js → #legacyFactory（build/nodeFactory.js → factorySource）`。测试文件：`ui-v2/tests/resourceModelRuntime.test.js`（8 用例，`node --test` 8/8）。
> 统一轴（5 行）：`z21(t=1) → a11(t=2) → a11(t=3) → a21(t=4) → r1(t=5)`，队伍 `{main:长离}`。

### 5.1 ① flag 关闭 ⇒ 0 漂移

| 变体 | total | 逐击 Δ | 离火逐行 before→after | loader |
|---|---:|---|---|---|
| legacy（不给包） | 62835.756463 | — | 4→0 / 0→1 / 1→2 / 2→3 / 3→4 | `enabled=false`、`steps=0` |
| flag off（给包不给开关） | 62835.756463 | `[0,0,0,0,0]` | 同上（逐位） | `enabled=false`、`steps=0`、原因「RESOURCE_MODEL_RUNTIME=0（默认关闭）」 |
| 显式 `resourceModelRuntime: 0` | 62835.756463 | `[0,0,0,0,0]` | 同上 | `enabled=false`、`steps=0` |

断言还比较了**整份结果对象**（去掉新增的只读 `resourceModelRuntime` 后 `deepEqual`）：伤害、逐击、`resourceStateLedger`、`resourceLedger`、`buffs`/`buffWindowHistory`、`resourceAnomalies`、`cumulative` 全部逐位相同。

### 5.2 ② flag 开启 ⇒ 逐击一致

| 判据 | 实测 |
|---|---|
| 逐击 | `Δ=[0,0,0,0,0]`；`total Δ=0` |
| 离火逐行 | `[4→0, 0→1, 1→2, 2→3, 3→4]` 与 legacy 逐位相同 |
| 模型确实驱动了每一条写规则 | `steps=5`、`ledger.rules=[2,0,0,0,1]`（z21 清空 / a11 / a11 / a21 / r1） |
| 真基准 rotation `长离@c0`（12 行） | 两档 `total=97037.123204`、12 击逐位相同；`steps=5`、`rules=[0,0,2,1,2]`；离火逐行 `[4,4,4,4,4,4,4,0,4,0,0,0]` 两档一致 |

### 5.3 ③ 模型变异 ⇒ 结果必须变（证明 loader 真读模型）

| 变异 | total | Δ vs legacy | 逐击 Δ（第 1→5 击） |
|---|---:|---:|---|
| generation：`a11/a21 +1→+2` | 63824.4772 | **+988.720737** | `[0, 0, +155.758607, +192.049258, +640.912872]` |
| consumption：`z21 clear → 扣 3` | 63884.211178 | **+1048.454715** | `[0, +155.758607, +155.758607, +96.024629, +640.912872]` |

归属判据（差异只来自声称的支路）：
- generation 变异后离火逐行变 `[4→0, 0→2, 2→4, 4→4, 4→4]`；**第 2 击不变**（`pre()` 的快照在写入之前，读到的是变异前的值）、**第 3 击起变** —— 与「本击吃到的是上一拍写入的值」的引擎语义逐条对上；
- consumption 变异后离火逐行变 `[4→1, 1→2, 2→3, 3→4, 4→4]`；**第 2 击立刻变**（z21 后余 1 层）—— 说明读的是 z21 那条消耗的数值；
- 反向自证：把 generation 改回 1 ⇒ 逐击 Δ 回到 `[0,0,0,0,0]`（同文件内断言）。

失效判据（把目标支路摘掉必须红）：临时把 `_rmSettle()` 改成「`ok` 就 return」（loader 不写），runtime 专项从 **8/8** 变 **3/8** —— ②③④ 的 5 个用例全红，①⑤ 仍绿（它们本来就断言「不接管」）。还原后文件 sha256 回到改前值（`5f4c5171348b…` 前 12 位），复跑 8/8。

### 5.4 ④ 旧轴无新字段兼容

| 判据 | 实测 |
|---|---|
| 轴行种子 `lihuo=0`（旧字段；轴里没有任何模型字段） | flag 开/关两档逐击与逐行逐位相同；第 0 行 `before=0`（种子生效，**不是**声明 init 4） |
| 起手值语义 | 模型第一次介入时以引擎值（`init` / 轴行字段 / 行级覆盖 / 异常处置的合成结果）为起点，之后若检测到外部写入则重同步（与总账 §3.11「手填优先级高于声明 init」一致） |
| 真基准 rotation `长离@c0` | §5.2：两档 12 击逐位相同 |

### 5.5 ⑤ 非法模型包 fail-closed

13 类坏包逐个跑：`enabled=true`（确实尝试过）、`ok=false`、`errors.length>0`、`steps=0`，且 `total` / 逐击 / 离火逐行与 legacy **逐位相同**。

| # | 坏包 | 触发判据 |
|---:|---|---|
| 1 | `format` 改 `…/0` | ① |
| 2 | `scope` 改 `generic` | ② |
| 3 | 删掉试点资源 | ⑤ |
| 4 | `kind` 改 `stack` | ⑥ |
| 5 | 给资源加 `unlock:{chainMin:1}` | ⑨ |
| 6 | `max` 改 5（数据是 4） | ⑦ |
| 7 | 来源 `amount` 改 `{mode:'expr'}` | ⑪ |
| 8 | 来源加 `anyChr:true` | ⑪ |
| 9 | 来源加 `gate` | ⑪ |
| 10 | 删掉 r1 的来源（**漏映射**） | ⑬「规则 1 写 lihuo 但模型没有对应条目」 |
| 11 | 来源 `legacyRule` 指向 3（不写该资源的规则） | ⑬ |
| 12 | 消耗 `mode` 改 `ambiguous` | ⑫ |
| 13 | （报告 §5.1 的 format 坏包）与 runtime 专项同款 | ① |

---

## 6. 测试读数（命令 / exit / 末行 / 量纲）

| # | 命令（在克隆根执行） | exit | 关键读数 | 日志 |
|---:|---|---:|---|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **740 项全部通过**（739 ＋ 新增 C743；0 FAIL）；C743 正文：`默认关闭=true 试点=true 无node依赖=true fail-closed=true｜接线全 true｜锚点唯一=true 注入顺序=true 缺锚点必抛=true｜runtime 专项 status=0 pass=8 fail=0` | `.jxai\tmp\b2a-checks\test-engine.log` |
| 2 | `node _scripts\baseline-run.mjs` | 0 | **1245/1245 通过**；权威漂移 0 / 未核漂移 0 / 不适用 1；闸0 ✓（60 卡 / 420 轴卡 / 295 单技能 / 181 对比 / 288 注入 / exempt 1）；闸2 反向自证 19 类；用时 7662 ms | `.jxai\tmp\b2a-checks\baseline-run.log` |
| 3 | `node _scripts\schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；`结论：结构契约通过` | `.jxai\tmp\b2a-checks\schema-check.log` |
| 4 | `node --test tests/resourceModelRuntime.test.js`（cwd `ui-v2`） | 0 | **8/8**（前提 + ① + ② + ③×2 + ④×2 + ⑤），fail 0 / skipped 0 | 见 §5 各表 |
| 5 | `node --test tests/*.test.js`（cwd `ui-v2`，全量） | 0 | **431/431**（423 基线 ＋ 8 新增），fail 0 / skipped 0 | `.jxai\tmp\b2a-checks\ui-v2-all.log` |
| 6 | `node _scripts/resource-model-compile.mjs` | 0 | 59 包（55 角色含 4 N/A ＋ 4 通用）、resources=271、windows=53、errors/violations/blocksB1c/partial/reconcile 全 0；`manifest.json` sha256 `9a8b3a2f833f7e26ef925b5315fcc4a793a8dde05e627fad41b62e77887de1ff`（与 B1e 记录逐字相同） | `.jxai\tmp\resource-model-compiled\` |

量纲说明（113 §10）：`test-engine` 的 740 是「C 号断言条数」（`test-engine.mjs` 末行「全部通过 (740 项)」，本批 2026-12-12 实测）；`baseline-run` 的 1245 是「基准卡/轴卡/对比/注入合计项数」（`baseline-run.mjs` 末行「汇总：1245/1245 通过」）；`ui-v2` 的 431 是 `node --test` 的用例数（`ℹ tests 431`）。

证据文件：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2a\.jxai\tmp\b2a-checks\evidence.json`（§5 全部数字的唯一出处：四个变体的 total/逐击/离火逐行/loader 读数 + rotation 两档对照）。

---

## 7. 已知限制（本批不解决，写清边界）

1. **子集窄**：只支持 `kind=count` + `scope=self` + `amount const` + 无 `gate/icd/anyChr/ambiguous/target` 的资源；窗口、层数（`stack`）、`targetScoped`、跨角色归属、表达式生成量一律 fail-closed（不是静默降级）。
2. **写回用 `st.res` 直写**：与 `_set()` 在本子集内等价（已校验：无 flag/targetScoped/stack/门，`max` 与数据相等）。B2b 若扩到 `stack`/`targetScoped`，必须换成 `_set`/`stateSet` 的正式入口（否则层数簿记/目标分桶会漏）。
3. **`env.removed`/`env.gained` 不随模型回填**：变异包时这两个账本字段仍是旧写入的数值。试点三条规则都不读它们（已在校验里要求规则不带 target 步）；B2b 要在同一处补齐。
4. **包来源**：本批包由调用方按次传入（测试/诊断）。产品路径还没有「包从哪来」的约定（B2b 见 §8）。
5. **测试依赖**：`ui-v2` 侧测试要 `ui-v2/node_modules`（`nodeFactory → legacySource → acorn`）。本克隆用 junction 指向主库的 `node_modules`（`node_modules/` 已被 `.gitignore` 忽略，不入库）。
6. **test-engine 看不到功能层**：它 `boot()` 读的是未改动的原版 HTML，所以只守「接线/默认关闭/锚点契约」，并把 runtime 专项当子判据 spawn 跑；五条功能断言的正本在 `ui-v2/tests/resourceModelRuntime.test.js`。

---

## 8. B2b 扩展建议

| # | 建议 | 理由 / 前置 |
|---:|---|---|
| 1 | **pilot 选择数据驱动**：把 `RESOURCE_MODEL_PILOT` 换成从包/manifest 读（仍只允许一条），并按 kind 分派写回实现 | 现在试点是常量；B2b 要按 kind 批量接，不能一条一条改源码 |
| 2 | **包的来源定死**：构建期把 `resource-model-compiled` 里需要的角色包内联进 `virtual:legacy-engine`（或按需 fetch），**不要**在浏览器里跑编译器 | 本批证明了「注入 + JSON 包」在浏览器语义下可行；包是数据，编译器留 node 侧 |
| 3 | **写回升级到 `_set`/`stateSet`**：给 `Mech` 增一个正式写口（或把 `_set` 暴露到 `Mech`），并在同处回填 `removed`/`gained` | 扩到 `stack`（层数簿记）/`targetScoped`（目标分桶）时，直写会漏副作用 |
| 4 | **子集按风险递进**：`count+const`（本批）→ `energy+const` → `count/energy + expr`（只允许静态可枚举依赖）→ `stack`（带 `_stackSync`）→ 窗口（`open/close/refresh`）→ `targetScoped` | 每扩一档都要重跑本报告的 ①–⑤ 结构；窗口类必须先解决 `close.cond` 只是门（B1e §8 第 1 条） |
| 5 | **读侧一起迁**：`reader.expression`（dry-run 198 条）现在是引擎表达式；模型只管写会让「读者」长期停在旧口径 | 总账 §3.5 `PassiveDef`；先做线性读者（`per`），阈值读者后置 |
| 6 | **16 条 `init:0→-99`** 与数据 `init` 同步切换，别只切模型 | B1e §8 第 4 条：模型侧归一了、生产 `data/` 仍是 0 ⇒ 双真相 |
| 7 | **flag 落 UI**：`RESOURCE_MODEL_RUNTIME=1` 只做诊断；正式切换要把开关做成可审计的设置项，并写进指纹口径（否则指纹看不到差异） | 本批开关是构建期常量 + 按次输入，没有 UI 入口；上线要能被验收闸看见 |
| 8 | **清理 `_scripts/_inline.js`**（已漂移：钩子 9575 vs 生产 11803） | B1e §8 第 8 条遗留；B2b 的锚点体系越多，旧副本越容易误导 |

---

## 9. 复现步骤

```powershell
cd C:\002START\ww-parallel\lane-dmg-res-runtime-b2a
node _scripts/resource-model-compile.mjs                 # 现编 59 包（只写 .jxai/tmp）
cd ui-v2
node --test tests/resourceModelRuntime.test.js           # runtime 专项 8/8
node --test tests/*.test.js                              # ui-v2 全量 431/431
cd ..
node _scripts/test-engine.mjs                            # 740 项
node _scripts\baseline-run.mjs                           # 1245/1245
node _scripts\schema-check.mjs                           # H=0 / W=72
```

> 环境注意：本克隆的 `ui-v2/node_modules` 是指向主库的 junction（`node_modules/` 被 `.gitignore` 忽略）；换机器先 `npm install`。

---

## 10. 提交边界

- 提交对象（显式路径，`git add` 逐个点名）：
  - `ui-v2/build/resourceModelRuntimeSource.js`
  - `ui-v2/build/factorySource.js`
  - `ui-v2/tests/resourceModelRuntime.test.js`
  - `_scripts/test-engine.mjs`
  - `_memory/WORKLOG.md`
  - `_work/dmg-res-runtime-b2a.md`（`_work/` 被 `.gitignore` 忽略，按项目惯例 `git add -f`）
- **不推送**；不使用 `git add -A`；不夹带任何既存未跟踪项。
- 未做（本批边界）：`npm run build`、九闸 `verify-all`、8787 dev server、受限档复跑。

---

*本报告只记录实测；数字出处见 §6 各日志与 `evidence.json`。*
