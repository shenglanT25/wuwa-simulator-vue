# B2b · 伤害资源统一模型运行时（loader 扩展 + 正式写口 + 包来源）

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`｜起点 HEAD：`2d3e6233`
> 独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2b`｜分支：`parallel/dmg-res-runtime-b2b`（起点 `2d3e6233`，`.git` 独立、无 alternates）
> 依据：`ui-v2/build/resourceModelRuntimeSource.js`、`_scripts/resource-model-compile.mjs`、`_work/dmg-res-runtime-b2a-integration.md`、`_work/resource-mechanics-unified-master-2026-12-11.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单**不跑**九闸 / build / 8787。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| loader 结构面 | 从 `count/self/const/无门` 扩到 **energy / stack / flag / window / form / internal**、`scope=self\|target`、`amount=const\|expr`、`consumer=clear\|all\|upTo\|fixed`、`stateWrite=set(open\|close\|stamp)`、`gate[]/icd/anyChr/when/on/phase` |
| 写口 | 落账**只走**引擎正式 `_set(st, rid, v, env)`；**不再出现** `st.res[...] = …`（C743 结构守）；未变异（模型值 == 引擎值）时**连 `_set` 都不进** |
| env 回填 | `env.removed` / `env.gained[<键>]` 按**模型实际前值/后值**回填（夹取后才是 gained；`clear` 不伪造 removed） |
| 包来源 | 构建期编译 → 投影 → canonical JSON **内联生成件**（`ui-v2/build/resourceModelPackagesData.js`）；浏览器/SSR 只读纯字符串，**不跑编译器**；跨进程两次构建 sha256 逐字节相同 |
| pilot | 5 条不同 kind：长离·离火（count）/ 忌炎·锐意（stack）/ 菲比·告解（flag）/ 景燃·阴阳交错（window）/ 千咲·C1 待结算（form+targetScoped）——都在主库已有声明、baseline 有覆盖 |
| runtime 专项 | **8/8**（`ui-v2/tests/resourceModelRuntime.test.js`），fail 0 / skipped 0 |
| ui-v2 全量 | **431/431**，fail 0 / skipped 0 |
| test-engine | **741/741**（含新增 C744；C743 重写为五 pilot + 正式写口 + env 回填 + 四锚点） |
| baseline-run | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1 |
| schema | **H=0 / W=72**（S3 71 / S4 1），与 B2a 同读数 |
| 文本 / 漂移 / 路径 | agent-text-lint `errors 0 / warnings 0 / passedChecks 29`；doc-code-drift `documents 11 / violations 0`；check-paths `347 文件 / 违规 0` |
| 推送 | **未推送** |

---

## 2. 支持矩阵（loader 现在吃什么、边界在哪）

口径：**触发器仍归引擎**（when / if / chainMin / gate / icd / phase / anyChr 由 `_steps` 的调用方判定），loader 只替换「写多少」；模型侧对这些字段做**逐字等价校验**，不一致即 fail-closed —— 不静默忽略门。

| 模型结构 | 支持 | 判据 / 落点 |
|---|---|---|
| `ResourceDef.kind` | `count` / `energy` / `stack` / `flag` / `window` / `form` / `internal` | `RESOURCE_MODEL_KINDS`；`flag` 与数据 `flag:true` 双向一致；`stack` 必须来自 `DATA_STATES.stack`（不得同时在 `res`） |
| `scope` | `self` / `target` | `scope==='target'` ⟺ 数据 `targetScoped:true`；目标桶由 `_set` 的 `st.tres[key]` 承担 |
| `max` | `const` 数值 / `expr` 表达式 | 与生产数据**逐位相同**（数值相等 / 表达式字符串相等）；数值类（count/energy/stack/internal）必须声明；flag 不得声明 |
| `init` | 不接管 | 起手值以引擎为准（`initTeam` / 轴行种子 / 行覆盖），模型只在第一次写规则时重同步 |
| `unlock.chainMin / onlyMode` | 接受 | 必须与数据一致；语义由 `_set` 的 `_resLocked` 承担（未解锁写 0/false） |
| `SourceDef.amount` | `const` / `expr` | `expr` 交给引擎 `_num` 求值（同一份求值器，0 漂移）；`unknown` / `param`（读 `axisVal`/`approx`）**拒绝** |
| `ConsumerDef.mode` | `clear` / `all` / `upTo` / `fixed` | `clear` 必须指向引擎 `clear:[键]`；其余必须指向 `take[键]`；`upTo` 取 `min(当前, N)`，`fixed` 与引擎同口径（只夹上限不夹 0） |
| `StateWrite` | `op:set` + `role:open\|close\|stamp` | `open` 只允许 window；写法只认 `t + N`（reset）与 `t <= res.x ? res.x : t + N`（keep）；`opens[].dur/refresh/gate/when` 与写法逐字一致；`close/stamp` 是 const/expr 覆盖 |
| `gate[]` | 校验 | 与 `_rmRuleGateList(rule)`（if → chainMin → gate{res,min}，与 adapter 的 `gateExprs` 同序）逐字相同 |
| `icd` | 校验 | 与数据 `rule.icd` 同值（引擎在派发前用），模型不重实现 |
| `anyChr` / `on` / `phase` / `when` | 校验 | 与引擎规则逐项相同（`when` 用 canonical JSON 对拍） |
| `passives[]` / `anomalies[]` | **不接管** | 读数属乘区面；资源声明了 reader 或包内带 PassiveDef/AnomalyDef ⇒ fail-closed |
| 带 `target`/`targets` 步的规则 | **不接管** | 引擎在该分支早退，落账点不到；含这类写点的包整体拒绝 |
| 同一角色多资源 | 一角色一 pilot | `migration.pilot` 单条；第二条同角色包被拒（诊断可见） |

---

## 3. 正式写口（为什么不再直写 `st.res`）

`_rmSettle` 在原规则执行完、`return removed;` 之前接管，把模型数值交给引擎唯一写口：

```js
if (engine !== target) _set(st, pack.key, pack.flag ? !!target : target, env);
```

由此一次性拿到此前直写会漏掉的全部副作用：

| 分支 | 由谁承担 | 直写会怎样 |
|---|---|---|
| flag 布尔化 | `_set` 的 `isFlag` → `!!v` | 写入 1/0 与布尔混用 |
| targetScoped 分桶 | `_set` 的 `st.tres[evTarget]` + 当前目标镜像 | 串账 / 清错目标 |
| stack 层数簿记 | `_set` → `_stackSync`（逐层计时、刷新、到点归零） | 层数计时与 `stackStep` 脱节 |
| 声明级门 | `_resLocked`（chainMin / onlyMode） | 未解锁也能拿值 |
| 上限夹取 | `_max`（数值或**表达式**上限） | 0 链填超上限 |

**0 漂移的最强形态**：模型值经 `_max` 预夹后与引擎值比较，相等就**不调用** `_set`（`writes=0`）——所以「未变异」不是「写两次值相同」，而是**一次都不多写**；只有变异才进写口（`writes>0`）。

三个注入点（`build/resourceModelRuntimeSource.js` 的 `observeResourceModelRuntime`）：

1. `function _steps(...)` 之前 —— 整段 loader（**必须**在 `window.Mech` 那个 IIFE 里：`_set` / `_num` / `_max` / `_resDefOf` / `_targetResValue` 都是该闭包的局部函数，工厂顶层看不到）；末尾挂 `window.__ResourceModelRuntime = { open, reset, report }` 供外层调用；
2. `let removed = 0;` 之后 —— `const _rmBase = _rmCapture(st, env);`
3. `return removed;` 之前 —— `_rmSettle(st, rule, _rmBase, env);`
4. `_rsReset();` 之后 —— `window.__ResourceModelRuntime.reset();`

> 读值不读 `env.res`：buff-token 档的 `env` 带命中前快照（`token.snap`），读它会拿到旧值。唯一真值 = 状态侧（非 targetScoped 读 `st.res`，targetScoped 读 `_targetResValue(st, key, evTarget)`），与 `_set` 的写点同源。

---

## 4. `env.removed` / `env.gained` 回填（台账实际量）

`_steps` 的 `env.removed`（上一次 take 的移除量）与 `env.gained[键]`（gain 实际写进去多少）是**同一事件内**下游规则（`if: "removed > 0"`、`gain: "10 * removed"`、`target.add: "removed"`）与 `logEff.fields`（`gained.<键>`）读的「实际量」。模型分叉时必须与模型一致：

- `removed`：按条目累计 `前值 − 后值`（`clear` 不算 take，**不写**该字段 —— 与引擎 `_steps` 的 clear 分支同口径）；
- `gained`：按条目累计 `后值 − 前值`，且**每条之后先按 `_max` 夹取**再算 —— 被上限夹掉的部分不计（引擎 `gained` 注释逐字如此）。

实测（`⑥` 用例）：长离起手满值 4 时 `a11` 声明 +1 但夹在 cap 上 ⇒ `ledger.gained = 0`（不是 1）；`z21` 是 `clear` ⇒ `ledger.removed = null`；忌炎锐意 +1→+2 变异 ⇒ `ledger.gained = 2` 且行台账余量 2，与模型一致。

**已登记边界**：同一规则内 `take → gain` 依赖（如卡提希娅 `gain:{"灵萃":"10 * removed"}`）时，引擎先用 **legacy** 的 `removed` 写下 gain，loader 在规则尾部接管 ⇒ 变异这类规则时同规则下游 gain 与模型不同步。本批五个 pilot 的写点都不含该形状（已核对），B2c 接入这类资源前必须先把落账点前移到 take 之后（见 §8）。

---

## 5. 包来源：构建期内联（浏览器不跑编译器）

| 层 | 文件 | 职责 |
|---|---|---|
| 编译器 | `_scripts/resource-model-compile.mjs`（只读生产件） | 55 角色包 + 通用包 → validateModel / reconcile / 确定性 |
| 构建期工具（Node） | `ui-v2/build/resourceModelPackages.js` | 编译 → 投影（pilot 资源 + 它名下的 sources/consumers/stateWrites/passives/anomalies + `migration.pilot{key,rid,kind,legacyRuleIndexes,sourcePackageSha256}`）→ canonical JSON → `--write` / `--check` |
| 生成件（纯字符串） | `ui-v2/build/resourceModelPackagesData.js` | `export const RESOURCE_MODEL_PACKAGE_TEXT = "…"`（21,763 B）；浏览器/SSR 直接读，**不 import 编译器** |
| 注入 | `ui-v2/build/resourceModelRuntimeSource.js` | `var RESOURCE_MODEL_PACKAGES = JSON.parse("…");` 内联进引擎工厂 |

为什么是**生成件**而不是运行时 import 编译器：`_scripts/*` 带 `#!/usr/bin/env node` 与 node 内置模块，Vite 的 SSR transform 会把它当普通模块解析（实测 `Syntax error "!"`，多条 SSR 测试直接红）。生成件把「编译」留在 Node 侧，浏览器只吃到 JSON 文本——这正是派单要求的「浏览器不跑编译器」。

确定性（三道）：
1. 文本 = `canonicalJson`（对象键递归排序、数组保生产序）；
2. `node ui-v2/build/resourceModelPackages.js --check`（生成件 vs 现编投影，逐字节）；
3. test-engine **C744**：跨**进程**两次生成 sha256 相同（同进程内相同不算证据）+ 生成件 == 现编投影 + 注入源码求值 == 生产投影 + kind 覆盖矩阵 + 整包 sha256 留痕。runtime 专项的「前提」也用 `checkPackagesData()` 守一次（过期即红，提示 `--write`）。

---

## 6. pilot 清单（5 条、5 种 kind、都有 baseline 覆盖）

| # | pilot | kind / scope | 写点（引擎规则） | 伤害读者（变异为何必变） | baseline 覆盖 |
|---|---|---|---|---|---|
| 1 | 长离·离火 `lihuo` | count / self | `a11/a21 +1`（rule 0）、`r1 +4`（rule 1）、`z21 clear`（rule 2） | 引擎表达式 `0.05 * res.lihuo`（热熔每层增伤） | `长离@c0/c1/c3/c6` |
| 2 | 忌炎·锐意 `锐意` | stack / self，`max="chain >= 6 ? 2 : 0"` | `重击/变1/e1 +1`（rules 0/1/2，`chainMin:6`）、`r1 clear`（rule 4） | `multAdd: 120 * res.锐意`（C6 r1 每层倍率） | `忌炎@c6`（+c0/c3 守门） |
| 3 | 菲比·告解 `gaojie` | flag / self | `z11 set false`（rule 2）、`e11 set true`（rule 3） | `mult: 0.90`（C1 告解态 r1 +90%） | `菲比@c1`、`菲比.confess@c1` |
| 4 | 景燃·阴阳交错 `yinYangUntil` | window / self，`init -1`、`max 1e9` | `r1 开窗 t+15`（rule 0，`chainMin:3`） | 窗内 `fixAtk`/`elem`（C3 + 固有） | `景燃@c3/@c6` |
| 5 | 千咲·C1 待结算 `c1FixAt` | form / **target**，`targetScoped:true` | `lockOn set t`（rule 9）、`hit set -1`（rule 10） | `res.c1FixAt >= 0` 门 61803 固定伤害 | `千咲.lockFix@c1`、`千咲.lockFixOff@c1` |

入选条件（三条同时成立）：① 主库已有声明（不是本批新造）；② baseline 有覆盖；③ kind 覆盖矩阵。名单是**构建期常量**（`RESOURCE_MODEL_PILOTS`），换 pilot 必须改这里并重跑 `--write`。

未入选但已核对过的候选（登记给 B2c）：`菲比.fy`（同角色第二资源，需「一角色多 pilot」）、`景燃.命火`（同上）、`忌炎.破阵值`（同上，且是**数值 take** 的唯一现成样本）、`千咲.jiaoUntil`（window+targetScoped，但写点规则带 `target` 步 ⇒ 本批按设计 fail-closed）。

---

## 7. 证据（逐条可复跑）

### 7.1 flag off ⇒ 0 漂移（`①`）

对 5 个 pilot × 17 条真 rotation：只给包不给开关 ⇒ `enabled=false / steps=0`，`total`、逐击 `hits[].dmg`、逐行资源前后值、以及**除只读读数外的整份结果**（`strip(resourceModelRuntime)`）全部 `deepEqual`。显式 `resourceModelRuntime: 0` 同样关闭。

### 7.2 flag on ⇒ 与 legacy 逐击一致（`②`）

同一批 rotation 开关打开：每个 pilot 的包 `ok=true`、`errors=[]`，`total`/逐击/逐行资源值逐位相同，且 `steps>0`（模型确实驱动了每条写规则）、`writes=0`（未变异时一次都不多写）。长离的 `ledger.rule` 序列 = `[0,0,2,1,2]`（五条写规则全覆盖）。

### 7.3 模型变异必变（`③`，五种 kind 各一条，含还原复绿）

| kind | 变异 | 结果 |
|---|---|---|
| count | 长离 `a11/a21 +1 → +2`（五行自构轴，覆盖 clear 后的加层） | 总伤升（离火更多），`writes>0` |
| stack | 忌炎 `+1 → +2`（两行自构轴 z01→r1） | r1 的 `multAdd` 翻倍（90168 → 103134），总伤升 |
| flag | 菲比 `set true → false`（e11 进告解） | 总伤 56038 → 37880（r1 少 90%） |
| window | 景燃 `opens.dur 15→1` + 写点表达式同步 `t+1` | 总伤 1264925 → 1187730；还原 15s 后逐击复绿 |
| form | 千咲 `-1 → 3`（结算不销账） | 总伤 +61803（多结算一次固定伤害） |

> 景燃的「只改 `opens.dur`」会被校验拒绝（与开窗写法不一致 ⇒ fail-closed），所以变异必须两处同步改 —— 这正是「模型两处描述必须自洽」的守门。

### 7.4 非法包 fail-closed（`⑤`，20 例）

format / 试点资源缺失 / max 与数据不一致 / 生成量读 `axisVal` / 映射不全 / 映射错位 / 消耗方式不在子集 / 条目指向带 `target` 的规则 / 声明 PassiveDef 读者 / stack 上限表达式不一致 / gate 不一致 / icd 不一致 / when 不一致 / kind≠flag / flag 带 max / `opens.dur` 不一致 / refresh 不一致 / 开窗写法不在支持集 / scope 与 `targetScoped` 不一致 / 未知量写点 —— 每例都断言：`enabled=true`（尝试过）、`ok=false`、`errors` 非空、该角色 `steps=0`、`total`/逐击/资源账与 legacy 逐位相同。

### 7.5 targetScoped 分桶（`⑦`）

自构 9 行多怪轴（2 只怪 + `switchTarget`/`lockOn`/命中）：legacy 与模型两档的 61803 结算形状都是 `[1,0,1]`（A 目标只结算一次、B 目标自己那次仍在 ⇒ 桶没有互相清掉）；把结算哨兵改成 3（不销账）后变成 `[1,1,1]`（每个目标各自重复）；把 `scope` 改成 `self` ⇒ 校验拒绝、数字回 legacy。**这是 B2a 报告里 INV-12「全库无覆盖」的第一条可复现证据。**

### 7.6 env 回填（`⑥`）

见 §4：夹取后 `gained=0`、`clear` 的 `removed=null`、变异后 `gained=2` 且行台账余量与模型一致。

---

## 8. 指定检查读数

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test tests/resourceModelRuntime.test.js`（cwd `ui-v2`） | 0 | **8 组全过**（tests 8 / pass 8 / fail 0 / skipped 0） |
| 2 | `npm test`（cwd `ui-v2`） | 0 | **431/431**，fail 0 / skipped 0（duration ≈ 17.9 s） |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**（含 C743/C744；末行「全部通过 (741 项)」） |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0 / 未核漂移 0 / exempt 1；闸1c verified 144 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；「结论：结构契约通过」 |
| 6 | `node _scripts/agent-text-lint.mjs` | 0 | `RESULT: PASS｜errors=0 warnings=0 failedChecks=0`（passedChecks 29） |
| 7 | `node _scripts/doc-code-drift-check.mjs` | 0 | `documents 11 / violations 0` |
| 8 | `node _scripts/check-paths.mjs` | 0 | `扫描 347 个代码文件；违规 0 处，涉及 0 个文件` |
| 9 | `git diff --check` | 0 | 无输出（无行尾空白/冲突标记） |

日志：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2b\.jxai\tmp\b2b\`（`test-engine.log`、`baseline-run.log`、`checks\{schema,lint,drift,paths}.*`；`.jxai/` 不入库）。

---

## 9. 改动清单（显式路径）

| 文件 | 改动 |
|---|---|
| `ui-v2/build/resourceModelPackages.js` | **新增**：Node 侧构建期工具（编译 → 投影 → canonical 文本 → `--write`/`--check`；`RESOURCE_MODEL_PILOTS` 名单） |
| `ui-v2/build/resourceModelPackagesData.js` | **新增**：生成件（pilot 包 canonical JSON 文本，21,763 B） |
| `ui-v2/build/resourceModelRuntimeSource.js` | 重写 loader：五 pilot 注册、结构与 `_set` 写口、env 回填、buildModel 校验、四锚点；改注入到 `window.Mech` IIFE（+`window.__ResourceModelRuntime` 门面） |
| `ui-v2/build/factorySource.js` | 顶层不再嵌入 loader 本体；`calculate` 改用门面 `window.__ResourceModelRuntime.open/report` |
| `ui-v2/tests/resourceModelRuntime.test.js` | 重写为八组（前提 + ①~⑦），5 pilot × 17 rotation + 20 例坏包 + 多怪轴 |
| `_scripts/test-engine.mjs` | C743 重写（五 pilot / 正式写口 / env 回填 / 四锚点 / 子判据）；新增 **C744**（构建期内联包确定性） |
| `_memory/WORKLOG.md` | 认领与完成摘要 |
| `_work/dmg-res-runtime-b2b.md` | 本报告 |

未改：`data/`、`鸣潮伤害模拟器.html`、基准卡、指纹、`_scripts/resource-model-*.mjs` 编译器与校验器。`factorySource` 的其余注入顺序（blaze/auto/buff/spectro/ledger/state/anomaly…）一字未动。

---

## 10. 已知边界与 B2c 建议

| # | 事项 | 现状 | B2c 建议 |
|---|---|---|---|
| 1 | **同规则 take→gain 依赖** | 落账点在规则尾部 ⇒ 变异这类规则时同规则下游 `gain` 仍按 legacy `removed` | 把落账点前移到 `take` 块之后（第二个锚点），或改成在 `_set` 前置判定；先接 `卡提希娅.灵萃` / `景燃.命火` 这类样本 |
| 2 | **一角色多 pilot** | `migration.pilot` 单条 ⇒ 同角色第二条资源只能等下一批 | 包内改 `migration.pilots[]`；loader 的 `byChr` 改成「角色 → 多 pack」，`_rmCapture` 返回按 key 的值表 |
| 3 | **带 `target` 步的写点** | 引擎早退 ⇒ fail-closed（`千咲.jiaoUntil` 因此未 pilot） | 在 `_applyTargetStep` 之前补第三个落账锚点，并让 `_rmSettle` 幂等（同一规则只落一次） |
| 4 | **passives / anomalies** | 不接管（读数属乘区面） | 先把「线性读者（`per`）」接进来（`res.x` → 表达式改写），阈值读者留到 B3 |
| 5 | **`unknown` / `param` 生成量** | 拒绝（有机制无数字） | 与轴级输入 `unknownInput` 对齐后再接管（需要「默认 0 + 手填」的第二条通道） |
| 6 | **多资源同包** | 投影只留 pilot 资源，其余资源仍在 legacy | 一旦 #2 落地，投影改成「该角色全部可接管资源」并允许逐资源 fail-closed |
| 7 | **flag 落 UI** | 仍是按次输入 + 构建期常量 | 正式切换前做成可审计设置项并纳入指纹；当前只适合诊断 |
| 8 | **构建验证** | 按派单未跑 build/8787 | 集成会话补 `npm run build` + 8787 逐字节；预期 dist 增量 ≈ loader(≈24 KB) + 内联包(≈18 KB) |

---

*本报告只写独立克隆：未推送、未跑九闸/build/8787；主库 `C:\002START\鸣潮伤害模拟器2` 未被本 lane 改动。*