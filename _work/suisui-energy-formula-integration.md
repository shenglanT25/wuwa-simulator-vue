# 穗穗两条形态能量「倍率公式」+ 绯雪 s11 自动 · 数据补丁报告（`suisui-energy-formula-integration`）

> 派单：数字助理 2026-12-12 20:05 / 20:09 追加 / 20:14 追加 / 20:16 撤项（终稿口径以 20:16 为准）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（起点 HEAD `f29e4198`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、原文 `_scripts/_appfeng-cache/1110.json`（穗穗 skill[2]）与 `1108.json`（绯雪 skill[2]）。
> 性质：**数据补丁**（不改伤害公式、不新增资源、不进乘区）。按派单**不跑九闸**，只跑指定五项 + 基线。

---

## 0. 结论先行

### 0.1 一句话

穗穗【水云息】/【芳菲信】的「命中回复」从「未知 ⇒ 默认 0」改成**默认按技能 Lv10 总倍率换算的确定值**（浣尘 `总倍率/3.579`、濯雨 `总倍率/0.94`），轴级 `ssSyxHit`/`ssFfxHit` **降级为手填覆盖口**（`AxisIn.provided` 为真才读，**含填 0**）；绯雪 s11 同步改成 `163.54/4.7306` 自动、**删除** `fxHyHit` 未知入口；原文明确数 **40 / 100 / 350 一位不动**；两条规则加 `oncePerAction`。**成功闪避 +35 / +102 本批未做**（Wu 20:16 撤销代理方案）⇒ 状态标「**待通用 `dodgeSuccess` 事件接入**」，不冒充完成。`test-engine` **823**（+C830/C831）、`baseline-run` **1255/1255 漂移 0**、`schema-check` **H 0 / W 72**、`resource-model-compile` **errors 0 / violations 0 / reconcile ok(0)**、`runtime-verify` **426 轴 0 差 / 准入 412/412**、`ui-v2` **482**；dist **4,288,523 B**／SHA-256 `9c3f6873…0807`／SW `9c3f68730901`，8787 双地址 **200 且逐字节等于 dist**。未推送。

### 0.2 机器读数（起点 `f29e4198` → 本批末，工作树未提交）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| `test-engine` | 821 项 | **823 项 全过** | **+2** | `C830`（穗穗公式）/`C831`（provided 判据）新增；`C416`/`C821`/`C822` 就地更新 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 权威(verified) 漂移 **0** 条｜未核(pending) 漂移 **0** 条｜exempt 1 条｜**不重锁、无需 oldValues/reason** |
| `schema-check` | H 0 / W 72 | **H 0 / W 72** | 0 | S3 71 / S4 1（均既有警告） |
| `resource-model-compile` | 0 errors | **0 errors / 0 violations / reconcile ok(0)** | 0 | 角色包 64（角色 60＋通用 4）/ resources **419** / windows 82 / `index.sha256=994383a3d4ed911a` |
| `resource-model-runtime-verify`（含 admission） | 426 轴 0 差 | **426 轴 0 差 ｜ 准入 supported 412/412** | 0 | `_scripts/resource-model-admission.json` **未变**（字节不变） |
| `ui-v2 npm test` | 482 | **482 全过** | 0 | 一条测试换主体（绯雪寒意→露帕狼焰，见 §7.3） |
| 内联模型包 `ui-v2/build/resourceModelPackagesData.js` | 975,585 B | **973,576 B** | **−2,009 B** | `writePackagesData()`；`checkPackagesData().ok=true` |
| 轴级输入声明数（`DATA_AXIS_FIELDS._axis.fields`） | 114 | **113** | **−1** | 删除 `fxHyHit` |
| `dist/index.html` | 4,288,510 B | **4,288,523 B** | **+13 B** | `cd ui-v2; npm run build`（229 modules，singlefile） |

### 0.3 口径变更一览（谁说的、算什么）

| # | 项 | 旧口径 | 新口径（本批） | 依据 |
|---|---|---|---|---|
| 1 | 穗穗·浣尘时命中（a01/a02/a03/a04/s1）→【水云息】 | 轴级 `ssSyxHit`，默认 0（= 不凭空造数字） | **默认 `mainMult / 3.579`**；`axisProvided('ssSyxHit')` 为真才读 `axisVal('ssSyxHit')`（含填 0） | Wu 2026-12-12 20:05 |
| 2 | 穗穗·濯雨时命中（a11/a12/a13/a14/z1）→【芳菲信】 | 轴级 `ssFfxHit`，默认 0 | **默认 `mainMult / 0.94`**；`axisProvided('ssFfxHit')` 为真才读 | Wu 20:05 |
| 3 | 绯雪·闪避反击·预求身（s11）→【寒意】 | 轴级 `fxHyHit`，默认 0 | **`163.54 / 4.7306 = 34.570668`** 自动；**轴级入口删除** | Wu 20:14 |
| 4 | 成功闪避（+35 水云息 / +102 芳菲信） | 未建模（引擎无 `dodge` 档） | **仍未自动**：Wu 20:16 撤销「闪避反击代理」= **待通用 `dodgeSuccess` 事件接入**（另开 lane） | Wu 20:14 追加 → **20:16 撤销** |
| 5 | 明确数 e01 +40 / e21 +100 / C3 点翠 a14 +350 | 逐字接 | **逐字不变**（不参与公式替换） | Wu 全程 |

---

## 1. 两条规则的最终形状（生产件原文）

`data/机制-状态.js` → `DATA_STATES.穗穗.rules`（idx 13 / 15）：

```js
{
  on: "hit", phase: "after", oncePerAction: true,
  when: { skills: ["a01", "a02", "a03", "a04", "s1"] }, if: "res.ssForm === 0",
  gain: { syx: "axisProvided('ssSyxHit') ? axisVal('ssSyxHit') : mainMult / 3.579" },
},
{
  on: "hit", phase: "after", oncePerAction: true,
  when: { skills: ["a11", "a12", "a13", "a14", "z1"] }, if: "res.ssForm === 1",
  gain: { ffx: "axisProvided('ssFfxHit') ? axisVal('ssFfxHit') : mainMult / 0.94" },
},
```

- `mainMult` = 引擎 `_evInfo` 给的**本次命中技能**库倍率（`sd.mult`，即 1110.json Lv10 总倍率）。**不预计算成小数** ⇒ 口径逐字可追溯到原文。
- `oncePerAction`：原文「命中目标时回复」= **每次施放一次**，不是按 hit 段数（a02 2 / a03 3 / a04 6 / s1 3 / a12 7 / a13 12 / z1 11 段）各回一次。今天这些技能都还没接 `segments` 段计划（一拍仍是一个事件），但没有这条去重，将来一接段计划就会按段重复回能量（方向朝上的错）。C830 的「同 ev 连派 6/12 次」臂守着。

`DATA_STATES.绯雪.rules`（idx 22）s11 条：

```js
{ on: "hit", phase: "after", oncePerAction: true, when: { skills: ["s11"] },
  if: "res.fxForm === 1", gain: { hy: "163.54 / 4.7306" } },
```

---

## 2. 覆盖优先级（唯一判据）

```
① 用户**显式手填**过这个轴级输入（FEATURES.axisIn 里有这个键，**含填 0**）
     ⇒ 用它（axisVal('<key>')）—— 完全覆盖公式
② 没填
     ⇒ 走公式（mainMult / 3.579 或 / 0.94）
```

**为什么不能用 `val() !== def` 猜**：`def` 都是 0（旧口径哨兵），「填 0」与「没填」在值上不可区分；用值猜会把「显式 0 覆盖」误判成「没填」而回落到公式 —— 方向朝上的错。

判据实现（唯一出处）：

| 层 | 入口 | 位置 |
|---|---|---|
| 数据/UI 侧 | `AxisIn.provided(key)` | `鸣潮伤害模拟器.html`（`const AxisIn = {...}` 内，新方法；`AxisIn.set` 仍是唯一写入口，`reset()` 清空） |
| 规则表达式侧 | `axisProvided(key)` | 同文件：`_noAxisProvided` / `window.__axisProvided` / `_fn` 形参 `axisProvided` / `_env` 的 `axisProvided: _axisProvidedExpr` |
| 模型面兜底 | `ai.provided = function (key)` | `ui-v2/build/resourceModelRuntimeSource.js`（既有；engine 有真实现就不生效） |

**两处踩坑，都用实测钉住了**（写进注释防回归）：

1. 规则里**不能**写 `AxisIn.provided(...)`：规则表达式由 `new Function` 编译在**全局作用域**，构建版（vite 把引擎包进模块闭包）下裸 `AxisIn` 会 ReferenceError —— 实测 `resource-model-runtime-verify` 首跑 `AxisIn is not defined`（C745 红，栈在 `legacy-engine.js` 的 `_num → _steps → _afterRules`）。⇒ 改走 `env`（与 `axisVal` 同一条通路）。
2. `_fn` 的形参兜底**不能**写裸标识符 `_noAxisProvided`：id 模板求值路径同理由全局作用域编译，会 `_noAxisProvided is not defined`（实测 C364 红）。⇒ 兜底写成 `window.__axisProvided||function(k){return false;}`。

---

## 3. 每 code 倍率 / 公式值（C830 实测读数，非手算抄写）

单位 = 点。`mainMult` 取 1108/1110.json **Lv10** 总倍率。

### 3.1 穗穗【水云息】浣尘时（÷ 3.579，起手 0 读数 = 本次回复量）

| code | 技能 | Lv10 总倍率 | 公式 | **实测值** |
|---|---|---:|---|---:|
| a01 | 普攻·浣尘时第一段 | 63.15 | 63.15/3.579 | **17.644593461860854** |
| a02 | 普攻·浣尘时第二段（2 段） | 122.00 | 122.00/3.579 | **34.087734003911706** |
| a03 | 普攻·浣尘时第三段（3 段） | 139.34 | 139.34/3.579 | **38.93266275495949** |
| a04 | 普攻·浣尘时第四段（6 段） | 159.08 | 159.08/3.579 | **44.44816987985471** |
| s1 | 闪避反击·浣尘时（3 段） | 170.67 | 170.67/3.579 | **47.686504610226315** |

### 3.2 穗穗【芳菲信】濯雨时（÷ 0.94；`e11` 先进入濯雨时并把两条清 0）

| code | 技能 | Lv10 总倍率 | 公式 | **实测值** |
|---|---|---:|---|---:|
| a11 | 普攻·濯雨时第一段 | 78.28 | 78.28/0.94 | **83.27659574468086** |
| a12 | 普攻·濯雨时第二段（7 段） | 159.07 | 159.07/0.94 | **169.22340425531914** |
| a13 | 普攻·濯雨时第三段（12 段） | 165.12 | 165.12/0.94 | **175.6595744680851** |
| a14 | 普攻·濯雨时第四段（点翠段） | 159.05 | 159.05/0.94 | **169.2021276595745** |
| z1 | 重击·濯雨时（11 段） | 238.59 | 238.59/0.94 | **253.81914893617022** |

### 3.3 绯雪【寒意】闪避反击·预求身（÷ 4.7306）

| code | 技能 | Lv10 总倍率 | 公式 | **实测值** |
|---|---|---:|---|---:|
| s11 | 闪避反击·预求身（2 段） | 163.54 | 163.54/4.7306 | **34.57066756859595** |

### 3.4 明确数（**不被公式替换**，C830 ⑤ / C822 各一臂）

| 触发 | 数值 | 实测 |
|---|---:|---|
| 共鸣技能·浣尘时 e01（在场时） | **+40** 水云息 | 40 |
| 共鸣技能·濯雨时 e21（在场时） | **+100** 芳菲信 | 100 |
| C3 点翠 · 普攻·濯雨时第 4 段（a14） | **+350** 芳菲信 | 合计 100(e21) + 169.2021276595745(a14 公式) + 350 = **619.2021276595744**（临时放大上限读的精确值，还原后按 600 封顶） |

---

## 4. 单列：**成功闪避 +35 / +102 —— 待通用 `dodgeSuccess` 事件接入**（本批未做）

| 项 | 值 |
|---|---|
| 原文（1110.json skill[2]，逐字） | 「·施放闪避·拨云雾见触发成功闪避时，回复**35**点【水云息】。」「·施放闪避·拨云雾见触发成功闪避时，回复**102**点【芳菲信】。」 |
| 数值状态 | **原文有数**（35 / 102）——**不是「数值未知」** |
| 接线状态 | **未自动**：引擎**没有 `dodgeSuccess` 事件档**（全库技能 `castTypes` 只有 延奏/普攻/共鸣技能/共鸣解放/变奏/谐度破坏/重击/声骸） |
| 本批处置 | Wu 20:16 明确**撤销**追加要求的「闪避反击动作作为成功闪避代理」⇒ 角色规则里**没有**代理、**没有**要求用户手填 dodge、**没有**覆盖 +35/+102 的任何断言 |
| 下一步 | **通用 `dodgeSuccess` 事件另开 lane**（新原语批）；接入后由该事件驱动 +35/+102，届时 C830 增臂 |
| 为什么不拿「闪避反击」冒充 | 会把 s1 的「命中回复（公式）」与「成功闪避（+35/+102）」混成一次，数字虚高且无法回退 |

---

## 5. 数据改动清单（`data/机制-状态.js`，`git diff --stat` = 96 insert / 35 delete）

| # | 位置 | 改动 |
|---|---|---|
| 1 | 穗穗 `rules` idx 13 / 15 | 两条 gain 改公式 + 覆盖优先级；各加 `oncePerAction: true`；块首写清口径/证据/优先级/未自动项（§1） |
| 2 | 穗穗 `res.syx` / `res.ffx` | `gen: unknown → **known**`；`genWhy` 改成「默认按 Lv10 总倍率 /3.579、/0.94 自动生成」并列 5 个 code 的实测值；`note` 清掉「单次量原文未给 ⇒ 默认 0」旧文案，成功闪避改标「原文有数、引擎无 dodgeSuccess 事件 ⇒ 待通用事件接入」 |
| 3 | `DATA_AXIS_FIELDS._axis` 的 `ssSyxHit` / `ssFfxHit` | label 加「（手填覆盖）」；note 重写成「**默认**按 Lv10 总倍率 /3.579（/0.94）自动生成 + 仅在显式手填时覆盖（含填 0）」，**删除**「单次回复量原文未给，默认 0」 |
| 4 | `DATA_AXIS_FIELDS._axis` 的 `fxHyHit` | **整条删除**（key 表 114 → 113）；原位留注释说明「s11 已自动、删除而非降级」 |
| 5 | 绯雪 `rules` idx 22（s11） | `axisVal('fxHyHit')` → `163.54 / 4.7306`，`why` 记 Wu 20:14 口径 |
| 6 | 绯雪 `res.hy` | `gen: unknown → **known**`；`genWhy`/`note` 改成「动作级量已全给（±s11 用总倍率/4.7306）」 |
| 7 | `DATA_AXIS_FIELDS.穗穗` 行字段 `syx`/`ffx` | hint/note 改成「命中按总倍率/3.579（/0.94）自动；轴级手填仅覆盖」，与「轴起手值」职责分开写清 |
| 8 | 两处「同一口径」注释（multiplier-pool-resources / wanderer-resources 表头） | 不再把穗穗两条列入「未知默认 0」族；注明 `fxHyHit` 已删 |

> 其余角色块、乘区、技能库、`DATA_AXIS_RES_COL`、`DATA_COND_TERMS` **零改动**。

## 6. 引擎改动清单（`鸣潮伤害模拟器.html`，+30 行，全在 `AxisIn` 与表达式接线处）

| # | 内容 |
|---|---|
| 1 | `AxisIn.provided(key)`：`Object.prototype.hasOwnProperty.call(FEATURES.axisIn, key)` —— 「手填」的唯一判据（`AxisIn.set` 唯一写入口；`reset()` 清空；读档 `AxisIn.set(k, AXISIN[k])` 复原手填） |
| 2 | `_noAxisProvided()` + `window.__axisProvided = _noAxisProvided`（全局作用域可见的兜底） |
| 3 | `_axisProvidedExpr(key)`：`window.AxisIn.provided` 的安全包装（不做第二套判据） |
| 4 | `_fn` 参数表新增 `axisProvided=env.axisProvided||window.__axisProvided||function(k){return false},` |
| 5 | `_env` 新增 `axisProvided: _axisProvidedExpr` |
| 6 | `_scripts/resource-model-adapter.mjs`：`ENGINE_OPEN_BRIDGES` 的证据行 `11927 → **11957**`（`_consumeArm` 定义行随本批下移 30 行；adapter `ENGINE_OPEN_DRIFT` 会抓，selftest 45/45 复绿） |

---

## 7. 测试改动（113 号规范：四件套 + 现场改坏必红 + 逐字节还原）

### 7.1 新增 `C830`（穗穗公式，生产件真跑）

`①声明`（规则 idx 13/15 形状、`res.gen=known`、轴级 label 含「手填覆盖」、**note 里不再出现「单次量原文未给」**）｜`②每 code 公式值`（§3.1/§3.2，逐 code 与 `RATE/K` 同算式位相等）｜`③覆盖优先级`（默认 / **显式 0 ⇒ 0** / 手填 7、5 ⇒ 7、5 / `provided` 填 0 后 true、`reset` 后 false）｜`④形态门`（a11 在浣尘 ⇒ 0；a01 在濯雨时不算回水云息 ⇒ 0）｜`⑤明确数`（40 / 100 / 619.2021…）｜`⑥多 hit 只一次`（a04 同 ev×6 = ×1 = 44.44816987985471；a13 同 ev×12 = ×1 = 175.6595744680851，直打生产执行器 `Mech.post`）｜`⑦反向 3 处`（摘 gain ⇒ 0；把 `axisProvided(...)` 换成 `true` ⇒ 恒读手填 0 ⇒ 0；摘 `oncePerAction` ⇒ ×6 = 266.6890192791283，还原 44.448…）｜`⑧逐字节还原 ✓`

### 7.2 新增 `C831`（`provided` 判据 + 接线契约）

默认 false／未声明 key false／`set(0)` ⇒ **true**（val=0）／`set(5)` ⇒ true／**回到与 def 同一值仍 true**／`reset` 后 false／`window.__axisProvided('ssSyxHit')` = false／数据侧**非注释行** `AxisIn.` 出现 **0 处**、`axisProvided('` **2 处**／引擎三处接线字面量在位。

### 7.3 就地更新（不是新增 C 号）

| 测试 | 改了什么 | 为什么 |
|---|---|---|
| `C416` | 轴级 key 串去掉 `,fxHyHit`；`defs.fxHyHit === 0` 断言删除；注释改「两条」 | `fxHyHit` 已删（§5 #4） |
| `C821`（绯雪居合架势） | 原来靠 `fxHyHit: 80/23/22/105/74/5` 调寒意阈值 ⇒ 改**真实技能序列**凑；`fxHy`（轴起手值）**不能用**（r01 见心会先清空 hy 再 +50，轴起手值被抹掉——实测 23/22 完全失效） | 轴级入口删除；s11 现在自动 +34.570668 |
| `C822`（绯雪寒意） | 「未知档」→「s11 档」：`gain.hy === '163.54 / 4.7306'`；`res.gen` `unknown → known`；轴级断言改成 **`d.ax === null && d.axGone === true`（已删除）**；去掉 `oneFill`（手填 s11 臂）；生成量臂加 `close(one.s11, 163.54/K)` | 同上 |
| `ui-v2/tests/resourceAnomaly.test.js`「混合来源·固定消耗」 | 主体从绯雪【寒意】换成**露帕【狼焰】**（唯一仍 known+unknown 混合且有固定消耗 `min(50,res.狼焰)` 的资源）；末条加**反面断言**：绯雪 a21 扣 100 后 `hy` **不再有任何异常/提示** | 寒意 `gen=known` ⇒ 整条资源不再进异常扫描（`resourceAnomalySource.js` 第 90 行 `gen` 门），旧断言前提消失 |

### 7.4 测试读数（逐条命令实跑）

```
node _scripts/test-engine.mjs                 → 全部通过 (823 项)
node _scripts/schema-check.mjs                → S0~S5：H 0 ｜ W 0/0/0/71/1/0 → 结构契约通过
node _scripts/resource-model-compile.mjs --no-write
                                              → PASS 角色包 64 / resources=419 / windows=82
                                                errors=0 violations=0 reconcile=ok(0)
node _scripts/resource-model-runtime-verify.mjs
                                              → 轴 426 ｜ 与 legacy 逐位一致 426 ｜ 差异 0 ｜ 准入 supported 412/412
node _scripts/baseline-run.mjs                → 汇总：1255/1255 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1
node _scripts/resource-model-adapter.mjs --selftest → PASS cases=45 failed=0
cd ui-v2 && npm test                          → tests 482 ｜ pass 482 ｜ fail 0
```

---

## 8. baseline 归因（漂移 0，无需重锁）

`baseline-run`：**1255/1255 通过，权威 0 漂移、未核 0 漂移、exempt 1 条（既存）** ⇒ 按 113 号**不需要**重锁、不写 oldValues/reason（本批没有一条读数变化）。

为什么不漂（逐条论证，不是"恰好没崩"）：

1. 【水云息】/【芳菲信】/【寒意】三条资源**没有任何乘区读者**（`hy` 只喂 `hyFull`/`jhBlocked` 两个诊断位与 `take` 门槛；`syx`/`ffx` 只喂延奏【翾舞】次数与 C3 点翠消耗），所以「回复量变了」不会改变伤害。
2. 基线轴里能触发这三条的排法，**回复前后都被上限/清空夹住**：穗穗两条默认满值 120/600、且 `e11`/`延1` 会清空 —— 回多回少都落在 0 或上限；绯雪 s11 只在预求身（`fxForm===1`）给 34.57，而基线里的绯雪轴并未把 hy 推到跨越 100 门槛的位置（C821 的新臂已显式验证门槛仍按精确值判）。
3. 引擎侧只**新增**两个纯读函数（`AxisIn.provided` / `axisProvided`），不改任何既有表达式求值路径（`_fn` 只多一个形参兜底，`_env` 只多一个键）。
4. 基线本身的 19 条自证臂（改坏必红）全部仍被抓到 ⇒ 基线机器还是活的，不是"跑了个寂寞"。

---

## 9. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2 && npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,288,523 B**（4,288.52 kB / gzip 852.39 kB） |
| SHA-256 | `9c3f68730901dde771cfd6980bdbe1da72a919bed6b262f1c3a0d49f34090807` |
| SW 版本 | `CACHE_VERSION = '9c3f68730901'`（= dist SHA 前 12 位，构建期自动跟随；`ui-v2/dist/sw.js`）✓ 实测相等 |
| 8787 本机 | `http://127.0.0.1:8787/` → **HTTP 200** / 4,288,523 B / SHA 同上 / **byteEqual = true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **HTTP 200** / 4,288,523 B / SHA 同上 / **byteEqual = true** |
| 服务 | PID **15220**（`node server/serve.mjs --port 8787`，监听 `0.0.0.0:8787`，每请求读文件 ⇒ **无需重启**，构建后两地址即返回新字节） |
| 与上批比 | 4,288,510 → 4,288,523（**+13 B**）；上批 SHA `09465fe1…647d` ⇒ 本批 `9c3f6873…0807` |

产物自检（构建里真的进了本批口径）：`mainMult / 3.579` ×2、`mainMult / 0.94` ×2、`163.54 / 4.7306` ×5、`axisProvided(` ×4；`fxHyHit` ×2 **只出现在 `why`/`note` 散文里**（"已删除"），**不在任何表达式**。

---

## 10. 工作树（提交前 / 提交后）

提交前 `git status --short`：

```
 M _scripts/resource-model-adapter.mjs        （证据行 11927→11957）
 M _scripts/test-engine.mjs                   （C416/C821/C822 更新 + C830/C831 新增）
 M data/机制-状态.js                          （§5，96+ / 35−）
 M ui-v2/build/resourceModelPackagesData.js   （975,585 → 973,576 B）
 M ui-v2/tests/resourceAnomaly.test.js        （§7.3）
 M 鸣潮伤害模拟器.html                        （§6，+30 行）
?? _export/  ?? ui-v2.zip  ?? 技能草稿/  ?? 机制交流/117-爱弥斯机制全覆盖描述.md   ← **既存未跟踪项，非本批产物，未动**
```

- 提交方式：**显式路径**（上面 6 个 `M` + `_work` 报告，`_work/` 被 `.gitignore` 覆盖故用 `git add -f`），不 `git add -A`；**不推送**。
- 提交号：**父提交 `f29e4198` 之上的那一笔**（回执与 `git log -1` 为准；本报告就在这笔提交里，写死自身哈希会自指，故此处不写）——`7 files changed, 742 insertions(+), 106 deletions(-)`

```
 _scripts/resource-model-adapter.mjs        |   7 +-
 _scripts/test-engine.mjs                   | 312 +++++++++++++++++++----
 _work/suisui-energy-formula-integration.md | 282 +++++++++++++++++++++++
 data/机制-状态.js                          | 179 +++++++------
 ui-v2/build/resourceModelPackagesData.js   |   2 +-
 ui-v2/tests/resourceAnomaly.test.js        |  24 ++-
 鸣潮伤害模拟器.html                        |  30 +++
```

- 收尾：`git status --short` 只剩上面 4 条既存未跟踪项（**与提交前逐条相同**，本批没留下半成品）。

## 11. 待裁 / 未做（如实登记）

| # | 项 | 现状 | 接它需要什么 |
|---|---|---|---|
| 1 | 成功闪避 +35 / +102 | **未自动**（原文有数，引擎无 `dodgeSuccess` 档） | 通用 `dodgeSuccess` 事件原语（另开 lane，Wu 20:16）；接入后 +35/+102 由该事件驱动，C830 增臂 |
| 2 | 段计划（`segments`）与 `oncePerAction` | 现网这些技能一拍一个事件，去重臂已就位 | 接段计划时**不要**去掉 `oncePerAction`（否则按段重复回能量） |
| 3 | `mainMult` 与行级 `mult` 覆盖 | 公式固定读**库倍率**（`sd.mult`），行内 `mult` 改写只缩放伤害、不改回复量 | 若 Wu 要「行级倍率也参与」⇒ 需在 `_evInfo` 暴露"实际倍率"（本批未做，避免口径漂移） |
| 4 | 【寒意】`gen: known` 后异常面板 | 该资源不再出现在「生成未知」提示里（门槛仍按精确值判，C822 全绿） | 若要在 UI 上仍提示"手填可覆盖"，改成 `gen: 'param'` 一族（本批按 Wu 口径「已自动」处理） |

---

### 附：本批改动文件一览

| 文件 | 类型 | 行数变化 |
|---|---|---|
| `data/机制-状态.js` | 数据补丁 | +96 / −35 |
| `鸣潮伤害模拟器.html` | 引擎（`AxisIn.provided` + 表达式接线） | +30 / −0 |
| `_scripts/resource-model-adapter.mjs` | 证据行同步 | +4 / −1 |
| `_scripts/test-engine.mjs` | 测试（+C830/C831，更新 C416/C821/C822） | 见 `git diff --stat` |
| `ui-v2/tests/resourceAnomaly.test.js` | 测试（异常主体换资源 + 反面臂） | 见 `git diff --stat` |
| `ui-v2/build/resourceModelPackagesData.js` | 内联模型包重生成 | −2,009 B |
| `_work/suisui-energy-formula-integration.md` | 本报告 | 新增 |
