# yytake 集成 —— **`parallel/yytake`（C693 通用「取走 N 层」原语 ＋ 秧秧·玄翎 `e01`/`e11` 命中消耗 1 层【虚湮效应】）合入主库 ＋ 全量重生成 ＋ 两档验收**

> 会话：数字助理 **2026-12-06 08:27** 派发（**yytake 唯一集成会话**）
> 主库起点 **`7aad3041`**（HEAD）｜lane 克隆 `C:\002START\ww-parallel\lane-yytake`、分支 **`parallel/yytake`**、tip **`1520f1e7`**
> **merge-base = `bd9e23d`**（主库其后 ssc2 六笔：`209dc60`/`e593aba`/`0ec4f5e`/`9cd89a2`/`8ed7a44`/`92d7f38`/`b539276`/`8a9ed31`/`5075e8b`/`7aad304`）
> ⇒ `git fetch <lane 路径>` ＋ **逐笔 cherry-pick**（实现 → 戳记 → 三笔 docs）
> **C693 一字未改**（五处实现区逐段比对与 lane 逐字节相同，见 §6）；**穗穗 C2 逻辑（C692）0 改动**
> **不构建** `ui-v2/dist`、不动 `_export/` 与 `ui-v2.zip`；仓库无远程、**未推送**

---

## 0. 一句话结论

`target:{ name, take:N }` **通用「取走 N 层」原语**（真实消耗并记进 `effectConsume` 账、0 层与超量安全、不刷 `until`、不冒充「附加」）＋ 秧秧·玄翎 `e01`/`e11` 的「命中目标时，消耗目标 1 层【虚湮效应】」已合入主库。**既有 409 张轴数值一位未动**（`baseline-run` 1237/1237 · 漂移 0/0），新增 `yyTakeOn` **37,379** ↔ `yyTakeOff` **36,432** 一对轴把「消耗 → 穗穗【山河水境】湮灭穿透」钉进卡网；**轴卡 409 → 411**、`test-engine` **688 → 689**（只 +C693）、九闸 **9 通过 / 0 失败 / 0 跳过 · 61.0s**。**指纹对 ssc2 档 4233 行 · 差异 0、`axes` 逐字节相同** ⇒ **条件不达（D396）**，理由可复验（§5）。

---

## 1. 提交

| # | 提交 | 内容 | 冲突 |
|---|---|---|---|
| 1 | `6d700d9` | 认领 —— yytake 集成（`_memory/WORKLOG.md` 1 文件） | — |
| 2 | **`cee8fa4`** | **C693 实现**（11 文件 **+1481 −6**） | **6 处**：`MEMORY` / `WORKLOG` / `98` / `test-engine.mjs` / 生成件 3 件（`cards\秧秧·玄翎.json` / `manifest.json` / `manual-checklist.md`） |
| 3 | `7de2d9d` | lane docs（交付 HEAD 读数回填，3 文件 +9 −2） | **2 处**（`MEMORY` / `WORKLOG`：lane 自述行按 theirs 覆盖） |
| 4 | `bb90736` | lane docs（报告补一句，1 文件 +2） | 0 |
| 5 | `a2dc277` | lane docs（报告登记派单③证据链，1 文件 +2） | 0 |
| 6 | **`00875da`** | **全量重生成（411 轴 / 60 卡仅戳记，62 文件 +265 −255）** | 生成件 |
| 7 | 末位 docs | 本报告 ＋ `AGENTS`/`MEMORY`/`WORKLOG`/`112`/`98` | — |

- **跳过 lane 的 `19cd523`（戳记随实现刷新）**：它只改 `manifest.json` / `cards\秧秧·玄翎.json` / `manual-checklist.md` 三件**生成件里的戳记**，效果被第 6 步全量重生成完整覆盖（重生成后的戳记 = `engine.git a2dc277` / `engine.htmlSha 8d155d41…` / 新的 `generatedAt`）。跳过不丢任何内容语义。
- 第 2 步里生成件三件的冲突**取 ours 后交给全量重生成**（与 sfheart 同一处置）：取 ours 只影响戳记与 `counts`，重生成会写回真值。

---

## 2. 冲突（6 处，全部按语义解）

| 文件 | 冲突形态 | 解法 |
|---|---|---|
| `_scripts/test-engine.mjs` | 单块 **233 行（HEAD = C692 十组）vs 231 行（lane = C693 十组）** —— 两笔都追加在 C691 块之后、`const failed` 之前 | **两段都留**：C692 在前、C693 在后（`node --check` exit 0；**689 = 688 + 1**） |
| `机制交流/98-近似机制清单.md` | §63「下一批入口（两条）」行：HEAD 未改 vs lane 追加「★ 结案（parallel/yytake · C693）」 | 取 lane 的**结案版**该行，**HEAD 侧的 §64/§65 两节全留**（§63 的行 → lane 版 → §64 → §65），另新增 §66 记集成 |
| `_memory/MEMORY.md`（第 2 步） | HEAD 两条（ssc2 集成 ＋ parallel/ssc2 结案）vs lane 一条（parallel/yytake 结案） | **三条全留**（ssc2 两条在前、yytake 在后） |
| `_memory/WORKLOG.md`（第 2 步） | HEAD 四行 vs lane 一行（parallel/yytake 结案） | **五行全留**（本会话认领行 → ssc2 集成 → ui-ssvoid-dist → parallel/ssc2 → parallel/yytake） |
| `_memory/{MEMORY,WORKLOG}`（第 3 步） | lane 的 `480b3ba` 改的是**它自己那一行**（读数回填） | 定位到同一行**用 theirs 覆盖**（其余行一条不动） |
| 生成件 3 件 | `manifest.json` / `cards\秧秧·玄翎.json` / `manual-checklist.md` | `git checkout --ours` ＋ 全量重生成 |

**自动合并、逐处核过**：`鸣潮伤害模拟器.html`（lane 的 take 分支 ＋ 主库 `pushEff` 第 5 参 `src` 并存；`git diff 1520f1e HEAD` 的 29 行改动**无一行**碰 take 区）、`data\机制-状态.js`（121 行改动全部是 C692 的两条规则与注释，**无一行**碰 take 规则）、`_scripts/schema-check.mjs`（**与 lane 逐字节相同，0 行差异**）、`_scripts/baseline-gen.mjs`（**与 lane 逐字节相同，0 行差异**）。

---

## 3. C693 是什么（引擎 +43 / 数据 +1 条 / 契约 +39 / C693 十组）

### 3.1 原语（引擎 `_applyTargetStep`，html 6560–6600）

```js
if (spec.take != null) {
  const want = Math.max(0, Number(_num(spec.take, env)) || 0);
  const taken = Math.min(Number(cur) || 0, want);
  if (!(taken > 0)) return;                  // 0 层 / 超量到 0 ⇒ 不写状态、不记账、不派发
  … targetState[name] = { stacks: cur - taken, until: 原 until } …
  Mech.noteEffConsume(String(name), taken, _byT, "targetTake");
  return;
}
```

四条语义（判据只有这一处）：**① 真实消耗**（与 `targetClear`/`burstRemove`/`burstConsume`/`convertEffectNow` 同一本 `_EV_EFF.consume` 账，由 `Mech.effectConsume` 在 `afterEffects` 之后唯一派发）｜**② 0 层安全**（不写状态、不记账、不派发）｜**③ 超量安全**（`taken = min(cur, want)`，永不为负、不跨效应串台）｜**④ 不是附加**（不 push `_evAttach`、不写 `env.cleared`、不刷 `until`）。

### 3.2 数据侧（`data\机制-状态.js` 1142 行，`rules` 数组末尾）

```js
{ on: "hit", phase: "afterEffects", when: { skills: ["e01", "e11"] },
  target: { name: "虚湮效应", take: 1 }, … }
```

**位置 = 数组末尾** ⇒ 既有 12 条规则的下标与 `st.last[i]` 的 ICD 账一位不动。**不写 `if` 门**（0 层由原语夹住）。`by` 缺省 = 声明者（= 原文「消耗」的主语）。

### 3.3 档位契约（`schema-check.mjs` S5⑤，四条硬错误）

`on` 必须 `hit`｜`phase` ∈ `pre`/`preAny`/`settle`/`afterEffects`（**必须早于 `effectConsume` 派发点**）｜条目键白名单 `name`/`take`/`by`/`note`｜`take` 必须正数或表达式 ＋ `name` 必须已登记。失效方式是**静默**的（写 `beforeHit` 层数照减、账照记，但派发点已过 ⇒ 消费者一辈子收不到），所以进契约层。

### 3.4 与穗穗 C2 的关系（本批**未改** C2）

C693 只是**给「消耗虚湮」这条链补上了生产消费者**：C692 的两条 C2 触发源（`effectDamage` / `effectConsume`→`ss_c2_cdm`）与 C691 的穿透规则**一行未动**；C693 ⑥ 反过来成了它们的联动判据（`e01` 265.2654 → **310.3594**、`a01` 145.9089 → **170.7128**）。

---

## 4. 五闸（终态，最终字节上跑）

| 闸 | 读数 | 对照改前（`7aad304`） |
|---|---|---|
| `test-engine` | **全部通过 (689 项)** ／ exit 0 | 688 → **689**（只 +C693） |
| `baseline-run` | **1237/1237 通过 · 权威漂移 0 · 未核漂移 0 · exempt 1** · exit 0<br>闸0：60 角色 / **411 轴卡**（输出轴 **407** ＋ 预设 4）/ 296 单技能 / 181 对比 / 288 注入 / exempt 1，文件面 **471**<br>闸1b：三处逐字相等（`plan_jin 1091341` / `plan_zanfei 2319469`）<br>闸1c：verified 140 张｜闸2：反向自证 **19 类** 全绿 | 1235 → **1237**（+2 新卡）；**既有卡 0 漂移、0 重锁** |
| `schema-check` | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1` ⇒ **结论：结构契约通过** | 与改前 **H 0 / W 73** 同（未新增 W） |
| `phase-fields` | **463 条 rules**（通用块 14 条 / 7 块）／ **26 档位** ／ 44 字段 ／ **踩点 0** ／ `RESULT: PASS` | 462 → **463**（+1 条规则），踩点仍 0 |
| `migrate-fingerprint --vs-archive <ssc2 档>` | **4233 行 · 差异 0 · 硬失败 0** | 逐位相同 |

四条 KPI **一位未动**：`plan_jin 1,091,341`｜`plan_zanfei 2,319,469`｜`plan_zanfei_50s_ref 5,495,161`｜`plan_jin_60s_ref 3,761,131`。
引擎 `鸣潮伤害模拟器.html` **1,347,636 B / CRLF 0 / `sha256 8d155d410a77…f853389173`**（= ssc2 的 `f8d5d204…` ＋ lane 的 +43）；`data\机制-状态.js` **854,183 B / CRLF 9,406 / `sha256 5d38eb5d…0e07fd22`**。

---

## 5. 指纹归因（vs **ssc2 档** = `_backup\ssc2\post\fp-archive-ssc2.json`）

**新档** `_backup\yytake\post\fp-archive-yytake.json`（tag **`yytake`**、git `a2dc277`、htmlSha `8d155d41…389173`、**60 角色 / 236 段 / 4233 行 / 事件 27**、**2,735,881 B**）。

| 比对 | 结果 |
|---|---|
| 新档 自比 | **差异 0 / 硬失败 0** |
| 新档 vs ssc2 档 | **`axes` 逐字节相同**（`JSON.stringify(a.axes)===JSON.stringify(b.axes)` ⇒ `True`），**顶层差异只有 `tag` / `at` / `git` / `htmlSha`** ⇒ 本批对既有指纹轴 **0 影响** |

**归类：0 差异 = 条件不达（D396）**，不是「跑绿即通过」。三条可复验的结构事实：

1. `AXES` 里秧秧·玄翎跑 4 张官方轴（`@c0/c1/c3/c6`，行 = `e12/z51/变1`）⇒ **一次 `e01/e11` 都没有**；
2. 有 `e01/e11` 的只有两张 c1 轴（`c1@c0` / `c1@c1`，行 = `e01 → e11 → 变1`），而它们的 `e01/e11` **全部排在第一次「附加虚湮」之前** ⇒ 命中那一刻 0 层、`take` 结构性 no-op；
3. 这条结构理由由 **C693 ⑦** 常驻守（逐卡读出「`e01/e11` 行号 vs 首次附加行号」：`[["秧秧·玄翎@c0",[],1,true],…,["秧秧·玄翎.c1@c0",[0,1],2,true],["秧秧·玄翎.c1@c1",[0,1],2,true]]`）。

**守门人 = C693 十组 ＋ 两张新卡**（卡网看得见的那一条链），见 §7。

---

## 6. 合入保真：C693 一字未改

对五处实现区做「lane tip ↔ 合并树」逐段比对（脚本读 `git show 1520f1e:<file>` 与工作树原文）：

| 文件 | `git diff 1520f1e HEAD` 的 ± 行数 | 其中有 take/C693/TAKE_PHASES/yyTake 的行 |
|---|---|---|
| `data\机制-状态.js` | 121（**全部**是 C692 两条规则与注释） | **0** |
| `鸣潮伤害模拟器.html` | 29（**全部**是 C692 的 `pushEff` 第 5 参 `src` 等） | **0** |
| `_scripts\schema-check.mjs` | **0**（逐字节相同） | — |
| `_scripts\baseline-gen.mjs` | **0**（逐字节相同） | — |
| `_scripts\test-engine.mjs` | 266（C692 十组 ＋ ssc2 对 C691 的两处改口） | **0**（C693 块逐字节相同） |

另：两张新轴卡 `秧秧·玄翎.yyTakeOn@c0.json`（7,339 B）/ `yyTakeOff@c0.json`（7,280 B）与 lane **逐字节相同**；`_work\parallel-lane-yytake.md`（21,446 B）同样逐字节相同。**穗穗 C2（C692）逻辑 0 行改动**（`git diff 7aad304 HEAD -- data/机制-状态.js` 里 C2 三规则与 `ssC2Src` 一字未动）。

---

## 7. 反向自证（文件级，逐字节还原）

| 发 | 改坏方式 | 结果 | 还原 |
|---|---|---|---|
| **A**（引擎侧） | 摘掉 `Mech.noteEffConsume(String(name), taken, _byT, "targetTake");` 一句 | `test-engine` **失败 1 项 / 共 689**，唯一红 = **C693**（分组 `[take1/超量/0层/归属/形状/源码锚/真通路/穗穗联动/旧轴/反向]` 里与账本相关的几组同时红）｜`baseline-run` **1236/1237**，唯一漂移 = `rotation/秧秧·玄翎@c0.yyTakeOn`（层数照减、联动丢） | 引擎字节还原 `sha256 8d155d41…389173` / 1,347,636 B / CRLF 0 **逐位相同**，复跑 **689 全过 ＋ 1237/1237 全绿** |
| **B**（数据侧） | `take: 1` → `take: 0` | `baseline-run` **1235/1237**，两条红 = `yyTakeOn` ＋ `yyTakeOff`（两臂都靠这次消耗改层数） | 数据字节还原 `sha256 5d38eb5d…0e07fd22` / 854,183 B / CRLF 9,406 **逐位相同**，复跑 **1237/1237 全绿** |

日志：`.jxai\tmp\yytake\revA-*.txt` / `revB-*.txt` / `*-restored.txt`（全量落盘，只读摘要）。
lane 侧另有四发（摘规则 / `take=0` / `phase→beforeHit` 档位契约红 / 引擎摘记账），读数见 `_work\parallel-lane-yytake.md` §7。

---

## 8. 重生成（411 轴 / 60 卡仅戳记）

| 项 | 读数 |
|---|---|
| 规模 | 60 面板 / 296 单技能 / 181 对比 / 288 注入 / **411 轴**（`--relock=verified --reason="…"`，**等号形式**一次到位） |
| 文件面 | **62 文件 +265 −255** = **60 卡仅戳记** ＋ `manifest.json` ＋ `manual-checklist.md` |
| 轴卡 | **既有 409 张逐字节不变**（脚本逐文件比 `6d700d9` 的 blob）；新增 2 张只增不删 |
| 60 卡 | 去戳记（`generatedAt` / `engine.git` / `engine.htmlSha`）后 **0 内容差异** |
| 重锁 | `manifest.relock.oldValues` **0 条**；`history` 10 条（新条在最前、reason 非空：`yytake 集成：C693 通用 target.take 原语 + …（411 轴），既有 409 张数值 0 漂移、仅戳记`） |
| 四条 KPI | **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131） |
| 新卡读数 | `yyTakeOn` **37,379**（6 命中）↔ `yyTakeOff` **36,432**（6 命中）；逐行归因见 lane 报告 §5.1（`e01`@4 ＋497.208、`a01`@5 ＋449.303，Σ = 946.511 = Δ累计） |

---

## 9. 九闸（完全访问档）

```
node _scripts\verify-all.mjs --tag yytake-final --vs-archive _backup\yytake\post\fp-archive-yytake.json
```

| 闸 | 读数 |
|---|---|
| fingerprint | 4233 行 / 差异 0 |
| vs-archive | 差异 0 |
| baseline-run | **1237/1237** ｜闸0 ✓｜闸2 19/19 |
| test-engine | **689** |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话，**跳过 ≠ 通过**，见 §10） |
| schema-check | H=0 ｜ W 73（S3 72 / S4 1） |
| audit-duplicates | ⑥=0 ｜ ⑦=0 |
| audit-role-branches | 真分支 0 |
| phase-fields | 踩点 0 / PASS |
| domtest | 9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过 · 61.0s**；明细 `_work\verify\yytake-final\*.log`。
跑后 `git status` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ 受测件 0 变动。

---

## 10. 受限令牌档（子会话串行四闸 ＋ 受测件哈希）

**子会话 `ecb549501cc859e5c7`**（`workspace-write`，工作区 = 项目根）：**HEAD `68f8996` 跑前 = 跑后**，`git status --short` 跑前/跑后**逐字相同**（只有两个既有未跟踪项）；全程未申请提权、未被沙箱拒绝、**未修改任何生产文件**。

| # | 命令 | 原始末行（照抄） | 退出码 |
|---|---|---|---|
| 1 | `node _scripts\test-engine.mjs` | `全部通过 (689 项)`（`^  FAIL` **0 行**，`PASS` **689 行**） | **0** |
| 2 | `node _scripts\baseline-run.mjs` | `结论：✓ 全绿（退出码 0）`；`汇总：1237/1237 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 6369 ms` | **0** |
| 3 | `node _scripts\schema-check.mjs` | `结论：结构契约通过`（`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`） | **0** |
| 4 | `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\yytake\post\fp-archive-yytake.json` | `合计：命中 4233 行（阈值 \|Δ\| < 1e-9）｜差异 0 行`；`结论：逐位等价 ✅` | **0** |

闸0（照抄）：`【闸0 · 装载完整性】✓ 60 角色卡 / 411 轴卡（其中输出轴 407 / 预设方案 4） / 单技能 296 / 对比 181 / 注入 288 / exempt 1 —— 与 manifest.counts 六项逐项相等；文件面 471 个全部在位、全部可解析；角色名 60 个与 manifest.roles 一致`；闸1b `✓ 三处逐字相等`；闸1c `verified 140 张`；闸2 `19 类`。

**受测件哈希**（`sha256` + 字节，跑前 / 跑后各算一遍）：

| 项 | 值 |
|---|---|
| 件数 | **629**（html 1 / `data\` 19 / `_scripts\` 顶层 mjs 125 / `_scripts\baseline\` 480 / `_scripts\fingerprint\` 3 / archive 1） |
| 总字节 | **18,174,006**（跑前 = 跑后） |
| changed / missing / added | **0 / 0 / 0** |

**3 条 EPERM 子判据跳过**（`spawnSync EPERM`，**跳过 ≠ 通过**，同一判据在完全访问档已真跑）：`C454`（CLI 退出码这一层；函数级三条拒绝路径判据照旧硬判）｜`C672` ④ 旧轴（牙齿探针 `true`）｜`C678` ④ 指纹（牙齿探针 `true`）。除这 3 条外日志无其它 `EPERM`/`spawnSync`/`SKIP`。
副作用仅闸2 重写 `.gitignore` 内的 `_scripts\baseline\report\latest.json`（180,025 B，已排除在受测件外）。

日志：`.jxai\tmp\yytake-sandbox\{test-engine,baseline-run,schema-check,fingerprint}.log`、`hash-before.json` / `hash-after.json`（`test-engine.log` 是 UTF-16LE —— PowerShell `*>` 重定向的默认编码）。

---

## 11. 登记与边界

- `DATA_APPROX` **+0 / −0**（仍 **28 条 / wired 13**）：`suisui_field` **不动**（它记的是「C2 第三句离场失效 ＋ DOT 归属」，与本批无关）；本批没有新增近似项 —— `take` 原语是「原文有数 ⇒ 直接接」，不走近似账。
- **无新增 J**（`机制交流` 的 J 台账不动）。
- 边界（lane 六条照旧 ＋ 集成两条）：
  1. **本击按取走后的层数结算**：`take` 写在 `afterEffects` ⇒ 这一击的防御区按取走之后的层数算（选它而不是 `after` 的硬理由 = `effectConsume` 派发点在那里）；
  2. `e01`/`e11` 是 `noBuff:true` ⇒ 加深区不参与 ⇒「take 排在 `xyPre` 捕获前后」数值等价；
  3. `变1` 会把虚湮上限抬到 6（`effcap_yyxl` 是另一条机制）⇒ 对照组只看账本 0 条，不看层数不变；
  4. `take` 只认 `hit` 档：轴级七类事件**不派发** `effectConsume`（写在那儿同样丢账，`schema-check` 判硬错误）；
  5. 叠音（迭音）层数复制**未建模**；
  6. 两张新卡 `verified` = `pending`（v443 F2：机器生成只能 pending）；
  7. **集成 ①**：指纹与 `baseline-run` 对既有轴**结构性看不见**本批 ⇒ 0 差异属条件不达（§5），牙齿只在 C693 与两张新卡（D205）；
  8. **集成 ②**：`ui-v2` **0 行改动**（`target.take`/`ssVoidPen` 全在数据与引擎侧）⇒ 未跑 UI 测试、**未构建** dist。
- 下一批入口：① **DOT 的逐角色归属账**（附加时把归属写进目标状态；会同时动 DOT/引爆/结算三族，需单独一批 ＋ 重锁）② C2 第三句「登场角色不处于山河水境内 → 爆伤暂时失效」需要**位置/离场语义**（引擎没有）。两条都在 98 §66 / 112 §7.156 登记。

---

## 12. 交付清单

**实现（`cee8fa4`，11 文件 +1481 −6）**

```
鸣潮伤害模拟器.html                                  (+43，take 分支)
data\机制-状态.js                                    (+32，rules[12])
_scripts\schema-check.mjs                            (+39，S5⑤ 四条硬错误)
_scripts\test-engine.mjs                             (+250 −5，C693 十组 + 改口 2 条)
_scripts\baseline-gen.mjs                            (+46，rotationExtra 两卡)
_scripts\baseline\rotations\秧秧·玄翎.yyTakeOn@c0.json   (新)
_scripts\baseline\rotations\秧秧·玄翎.yyTakeOff@c0.json  (新)
机制交流\98-近似机制清单.md                            (§63 结案追加)
_memory\MEMORY.md / _memory\WORKLOG.md
_work\parallel-lane-yytake.md
```

**重生成（`00875da`，62 文件 +265 −255）**：60 卡（仅戳记）＋ `manifest.json` ＋ `report\manual-checklist.md`。

**文档（末位 docs）**：本报告、`AGENTS.md`、`_memory\{MEMORY,WORKLOG}.md`、`机制交流\{98,112}`。

**未夹带**：`_export/`、`ui-v2.zip`、`_backup/`（档只落盘不入库）、`ui-v2/dist`（未构建）。