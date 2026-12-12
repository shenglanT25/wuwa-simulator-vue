# fix-append-beforehit · append 派生段吃 `beforeHit` 的 `add` 集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`9f9eaed5`（`docs(dmg-res-g5-integration)`）
>
> 来源克隆：`C:\002START\ww-parallel\lane-fix-append-beforehit`（分支 `parallel/fix-append-beforehit`，起点 `54604bc0`）
>
> 来源提交：`40400889`（实现，21 文件 +840 −736）与 `a409cebd`（报告 + WORKLOG 认领，2 文件 +277），基于 `54604bc0`
>
> 派单（2026-12-12 09:48）：按序 cherry-pick；冲突停止；`data/机制-状态.js` 保留主库 G5/G6；
> 包/准入/runtime/selftest 从合并后数据重算；指纹合并 append 5 段与主库现档（新档 + 旧档保留，预计 4,253 行）；
> WORKLOG 保留主库历史；收掉两处既有 adapter 测试红；九闸 + 构建 + 8787；只提交必要文件、禁 `git add -A`、不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `9f9eaed5` → `40400889` cherry-pick 为 **`357f8895`**（20 文件，+1850 −3524）；`a409cebd` → **`90594c50`**（2 文件，+277，WORKLOG 冲突按并集解决）；随后 `31f687dc`（既有红收口）＋ `c928fc88`（清单 + 新指纹档）＋ 末笔 docs（本报告 + WORKLOG，不参与任何闸的判定） |
| 冲突 | 4 处，全在生成件/戳记：`baseline/manifest.json`（relock 段）、`baseline/report/manual-checklist.md`（生成戳）、`resource-model-admission.json`（冻结件）、`ui-v2/build/resourceModelPackagesData.js`（单行生成件）。按派单口径「取主库后从合并后数据重算」，**零语义冲突**；代码/数据语义层未出现冲突 |
| 引擎修法 | `Mech.hitAdds` 的 `beforeHit` 档拆两截：`add`/`use` 按**每一次命中**各求一遍（主命中 + append/协同/attach/段模式各段），`take`/`gain`/`set`/`clear`/`icd` 记账/`buff` 账本仍按**事件**一次（`_bhSettle`）。派生段 `spend=null`、`resCol` 用调用方的 0、`icd` 只读判据不记账 |
| 景燃 z21 | 空面板 @c0 追加段 **1,472.4521080115712 → 2,742.7833270935234**，与同刻手写 `z21` 轴行 `===` 逐位相同（C779 ①）；官方卡 z21 行 3,791.658 → **9,042.079**（@c0/@c1） |
| 数据面 | `data/机制-状态.js` **本批未改**（G5/G6 的 309 资源内容逐字保留）；`ui-v2/src/` 未改 ⇒ 零语义回归入口 |
| 断言 | 新 **C779**（端到端成对 / 生产入口 `hitAdds` 成对 / 结算不放大 / 反向自证 / 逐字节还原）；主库已占至 C778，C779 直接顺延，**断言体一字未改** |
| 基准 | 12 张卡重锁（`--relock=pending`，10 个文件记 `oldValues` from→to + reason），`baseline-run` **1254/1254**（漂移 0） |
| 既有红 | adapter 2 处（丹瑾 resCol / characters 55 vs 56）按计数量纲收口；顺带补齐 `resource-model-compile --selftest` 两处同源计数（55/56、窗口 16→17）。**判据形状未放宽**（详见 §5） |
| 指纹 | 新档 `fp-archive-fix-append-beforehit-integration.json`（**4,253 行 / 236 段轴 / 60 角色**）；对旧档差异 **16 行 / 硬失败 21 条**，全部落在 append 5 段（景燃 @0/@1/@3/@6、菲比 @6） |
| 核心读数 | test-engine **771**；baseline **1254/1254**；ui-v2 **456/456**；runtime **425 轴 0 差异 / 309 准入**；默认=显式关闭 **425/0**；selftest 7/7/265；schema **H=0/W=72** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（115.4 s；末笔文档提交后的最终件复跑亦 **9/0/0**，115.5 s）；`skipLedger 1` = 按派单「无需受限档」未跑 `test-engine@sandbox`（跳过 ≠ 通过） |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,877,777 B**（G5 3,877,697，**+80 B**） |
| dist SHA-256 | `fe47fe1025be2e361b5d71f8b90b88ebf6ca6f6ab1fec3852608e288a1834ae9` |
| SW 版本 | `fe47fe1025be` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,877,777 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `9f9eaed5` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 770 | **771** | +1 | 新增 C779（主库已占 C778，无需改号） |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 不新增卡；12 张既有卡按新口径重锁（from→to 见 §4） |
| `ui-v2` 测试 | 456/456 | **456/456** | 0 | 本批 UI 源码 0 改动 |
| runtime 轴 | 425 | **425** | 0 | 与 baseline 同源 |
| 角色包 / 资源 | 55 / 309 | **55 / 309** | 0 | 本批只改 `add` 求值粒度，不产生资源写点 |
| 资源准入 | 309/309/0 `7e7c18ed…` | **309/309/0** `3c01a772…` | 计数 0 / 哈希变 | 冻结件记 `source.engine.bytes/sha256`、`source.adapter.*`、三个 adapter anchor 行号、`source.packages.sha256` 与 `心` 的 12 条 `packageSha256`（引擎 +23 行 ⇒ 锚点 11842→11861） |
| 内联包 | 713,876 B | **713,876 B** | 0 B | 与改前唯一差异是 `心.chilingArm` 证据行号 11842→**11861**（同长度） |
| 角色规则（phase-fields） | 670 | **670** | 0 | 数据面未改 |
| 指纹 fixture | axes 234 / rebaselined 93 | **234 / 94** | +1 | 景燃 @0/@1/@3/@6 同键替换 + 菲比 @6 新增（逐条 `why`） |
| `dist/index.html` | 3,877,697 B | **3,877,777 B** | **+80 B** | 引擎 `hitAdds` 注释与 `_bhSettle`（+23 −4 行）随单文件构建内联 |
| SW 版本 | `d2f5ee849d8f` | **`fe47fe1025be`** | — | 随新 dist sha256 前 12 位重写 |

> 指纹轴 4,253 行**行数不变**：修复只改数值，不新增命中（源报告 §5.3 同一结论，本批重测一致）。

---

## 2. append 修法（代码级）

`鸣潮伤害模拟器.html` → `Mech.hitAdds`（+23 −4 行，钩子定义整体下移 19 行）：

```js
const _bhSettle = !token.bhDone;            // 结算/簿记档：同一事件的后续命中不再重放
if (_bhSettle) token.bhDone = true;
{
  const envB = _env(st.res, targetState, token.t, {
    chain: st.chain, spend: _bhSettle ? token.spend : null, resCol: resLayers || 0,
  }, st);
  for (...) {
    …on/phase/_match/if/gate…
    if (rule.icd) { …判…; if (_bhSettle) st.last["bh" + i] = token.t; }  // 派生段只读判据、不记账
    if (rule.add) …              // ★ 每一次命中各一份
    if (rule.use) …
    if (!_bhSettle) continue;    // ★ 数值已取；结算与 buff 账本只在主命中那一次写
    if (rule.buff && token.nowActive) { … }
    _steps(st, rule, envB, token.t, targetState, token.hooks);
  }
}
```

| 问题 | 口径 | 理由 |
|---|---|---|
| 数值贡献粒度 | **每一次命中**（主命中 / 每条 append / 协同段 / attach 段 / 段模式每段） | `add` 是「这一击的乘区」，与手写轴行同 buff 同刻 ⇒ 同数字；`DATA_MODS` 的 `add` 本来就是这粒度 |
| 结算粒度 | **每事件一次**（`bhDone`） | `take`/`gain`/`set` 是「触发一次结算一次」，重放会把「消耗一次」变成「每段消耗一次」 |
| `icd` 记账 | 派生段**只读不写** | 触发粒度仍是「一次触发」；同一刻已由主命中占用窗的规则不重复触发（保守方向） |
| 派生段 `spend` | `null` | 派生段没有自己的轴行「消耗」列，与手写行不填消耗列同口径 |
| 派生段 `resCol` | 调用方传的 `0` | append 调用点本来就是 `…, 0, _apOpts` |
| `buff` 诊断账本 | 派生段不写 | 一条诊断账不该记成 N 条（数值已由 `add` 承担） |

影响面（沿用来源静态清点 + 本批实测）：全库 `on:"hit" && phase:"beforeHit"` 规则 37 条 = 25 条纯 `add`/`use` + 8 条带结算步（仇远 1 / 赞妮 5 / 景燃 3，全部另有 `when.skills` 门，派生段本就不命中）+ 0 条带 `icd`；通用块只有 `sxbazm_p3`（失序彼岸之梦 3 件套）三条会在穿戴者的派生段上生效。基线里实动数字的 5 个角色：景燃、奥古斯塔、弗洛洛、秧秧·玄翎、菲比。

---

## 3. 提交映射与冲突处置

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `9f9eaed5` | 主库起点（`dmg-res-g5-integration` 收尾） |
| `40400889` | **`357f8895`** | `fix(engine)`：引擎两截 + C779 + 12 卡重锁 + evcov fixture + 包/准入（20 文件，+1850 −3524） |
| `a409cebd` | **`90594c50`** | `docs(fix-append-beforehit)`：来源报告 + WORKLOG 认领行（WORKLOG 冲突 → 并集） |
| — | **`31f687dc`** | `test(res-model)`：既有 adapter 两红 + compile selftest 两处同源计数（2 文件，+46 −12） |
| — | **`c928fc88`** | `chore(baseline)`：`manual-checklist.md` 随重锁重生成 + 新指纹档（2 文件） |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 登记 |

### 3.1 4 处冲突（全部生成件/戳记，零语义冲突）

| 文件 | 冲突内容 | 处置 |
|---|---|---|
| `_scripts/baseline/manifest.json` | `generatedAt`/`engine.git` + `relock`（来源 10 文件 vs 主库 G5 一条） | 取主库 → 把 13 个受影响基准文件还原到 `9f9eaed5` 的值，再 `baseline-gen --chars=景燃,奥古斯塔,弗洛洛,秧秧·玄翎 --relock=pending --reason=…`：`oldValues` **10 个文件**（12 张卡）、`history` 保留主库既有条目（生成器按设计保留最近 10 次） |
| `_scripts/baseline/report/manual-checklist.md` | 仅生成戳（时间/引擎短 sha） | 取主库 → `baseline-run` 重生成（1,254 条 / verified 144 / pending 1,109 / exempt 1） |
| `_scripts/resource-model-admission.json` | 冻结件（来源 293 vs 主库 309） | 取主库 → `--admission --write` 按合并后数据重冻结（**309/309/0**） |
| `ui-v2/build/resourceModelPackagesData.js` | 单行生成件 | 取主库 → `resourceModelPackages.js --write` 重生成（713,876 B，`--check` PASS） |

### 3.2 自动合并（零冲突，逐项复核）

- `_scripts/test-engine.mjs`：C779 块接在主库尾部（C767/C768/C770–C772/C773–C777/C778 全保留）；`add("C779")` 唯一、无撞号（脚本核对 `let c779` ×1、`add("C779")` ×1）。
- `_scripts/fingerprint/evcov-pre.json`：`rebaselined` 93 → **94**；C672/C678 两处计数自动合并为 94，判据形状未改。
- `_scripts/resource-model-adapter.mjs`：`ENGINE_OPEN_BRIDGES` 的 `心.chilingArm` 证据行 **11842 → 11861**；实测 `_consumeArm` 在合并后 html 的 **11861** 行，锚点正确。
- `鸣潮伤害模拟器.html`：`hitAdds` 两截补丁 +23 −4 行，与主库逐位上下文一致（G5/G6 未改引擎）。
- `data/机制-状态.js`：本批未触碰（`git diff 9f9eaed5 HEAD -- data/` 为空），G5/G6 的 309 资源内容、景燃/琳奈/莫特斐/清宵/炽霞/丹瑾/夏空块逐字保留。

---

## 4. 12 张卡重锁（唯一数字变化面）

`node _scripts/baseline-gen.mjs --chars=景燃,奥古斯塔,弗洛洛,秧秧·玄翎 --relock=pending --reason="fix-append-beforehit：append 派生段正确消费 beforeHit 的 add…"`

| 卡 | 旧 → 新（cum） | Δ | 逐行原因（oldValues 实读） |
|---|---:|---:|---|
| `rotation/景燃@c0` | 837,585 → **848,085** | +10,500 | `hits[11]/[13]`（t=7/8 `z21`）3,791.658 → **9,042.079** ＝ 荧惑本体两发各吃回 `rules[1]/[2]` 的 `fixAtk`+`elem`（与上一批删掉的手写 `z21@10` 同值） |
| `rotation/景燃@c1` | 902,014 → **912,515** | +10,501 | 同上（链 1） |
| `rotation/景燃@c3` | 1,356,533 → **1,370,456** | +13,923 | 同上；C3【阴阳交错】把 `fixAtk` 换成 `min(2500, 50×单位)` ⇒ 每发 3,791.658 → **10,753.044** |
| `rotation/景燃@c6` | 1,888,620 → **2,058,842** | +170,222 | 6 发【万鬼同行】10,304.977 → **28,834.848**（+18,529.871×6）、2 发【荧惑本体】11,348.519 → **40,869.702**（+29,521.183×2）＝ 111,179.228 + 59,042.367 |
| `rotation/奥古斯塔`（＝`.crownIcd@c6`＝`.crownReset@c6`，三张同值） | 574,092 → **602,616** | +28,524 | `hits[2]` 30,300.703 → **44,404.119**（+14,103.416）、`hits[4]` 31,393.537 → **45,813.978**（+14,420.441）＝ C6【怒霆】两段吃回 `rules[0]/[1]` 的 `cdm` |
| `case/奥古斯塔/z21`（c6） | 123,908.758 → **135,811.266** | +11,902.508 | 追加段 `parts[1]` 25,232.297 → **37,134.805**（主行不动） |
| `case/奥古斯塔/z31`（c6） | 108,288.931 → **120,191.438** | +11,902.507 | 同上 |
| `comp/奥古斯塔/z31/c6nuting` | 吃/中 108,288.931 → **120,191.438**（对照同额） | +11,902.507 | 第 2 段 25,232.297 → 37,134.805 |
| `rotation/弗洛洛@c6` | 1,366,368 → **1,379,561** | +13,193 | `hits[1]` 43,142.923 → **49,651.553**、`hits[7]` 44,305.022 → **50,988.969** ＝ 穿 `sxbazm`（失序彼岸之梦 3 件套）的 `crit 0.20`+`skill 0.35` |
| `rotation/秧秧·玄翎.c1@c1` | 61,358 → **68,913** | +7,555 | `hits[3]` `z52`（止如槁木）28,333.673 → **35,889.319** ＝ `rules[5]` 的 `deep`（0.36 档） |

> 逐卡 `ΣΔ = 整轴 Δ`；单因子自证（只摘那一条 `add`）见来源报告 §5.2，本批由 C779 ①③④ 在合并后树上复验（见 §6）。
> 其余 48 角色 0 漂移（`baseline-run`：未核漂移 0 条）。

---

## 5. 两处既有红（＋两处同源计数）收口

`node --test _scripts/resource-model-adapter.test.mjs`：**38/38 pass**（改前 36/38）。`node _scripts/resource-model-compile.mjs --selftest`：**cases=9 failed=0**（改前 2 红）。四处都在 `24b04115`/`9f9eaed5` 同红，属既有红。

| 用例 | 改前现象 | 处置（判据未放宽） | 来源 |
|---|---|---|---|
| `v2 ManualFieldDef` | 期望 `['丹瑾.resCol','爱弥斯.resCol']`，实际 `['爱弥斯.resCol']` | 丹瑾「资源」列 label `彤华` 已命中唯一同名资源（G6 接真）⇒ 走 `ui.resCol`，手工列只剩爱弥斯【即刻响应】。期望改为单条，并**补两条不变量**：① 每条手工列必须真的没有同名资源可落；② 丹瑾【彤华】必须带 `ui.resCol`（钉板，不是「删了就绿」） | `dmg-res-g6`（`20ab3e5a`）引入 |
| `B1e characters` | 断言 `readings.characters === 55`，实际 **56**；同用例 `chars.length === 55`，实际 56 | 量纲统一：`readings.characters` 与 character 作用域的包都数 **DATA_CHAR_DB 角色条目（含 N/A）** = 56；55 是「有模型面的角色包」。改判据为 `readings.characters === character 包数` ∧ `naCharacters === N/A 包数 === 1` ∧ `非 N/A 包 === 55`，并核 N/A 包 `resources` 为空 | N/A 包（维里奈）计入后 |
| `B1e windowsNormalizedFromZero` | 同用例断言 **16**，实际 17（该断言此前被 characters 断言遮住） | 16 → **17**，第 17 条 = `露帕.soulUntil`；与 `B1d→B1e` 用例里的 17 同源（G5 的 `21261ca1` 只同步了后者） | `dmg-res-g5`（`e75e82fc`） |
| `compile --selftest`「55 角色包…」 | `chars.length === 55` 判红（chars 56） | 同量纲：`readings.characters === chars.length` ∧ `chars − na === 55` ∧ `na === 1` | 同上 |
| `compile --selftest`「16 条 init:0 窗口…」 | `=== 16` 判红（n=17） | 16 → **17**，并新增对 `露帕.soulUntil` 的 `init === -99` 与名单命中 | 同上 |

> 计数同句写清「数的是什么 + 取自哪条命令 + 批次」（113 §10）：`node _scripts/resource-model-compile.mjs` 的 `readings`（本批合并后实测 角色 56 / N/A 1 / 角色包 55）；`node _scripts/resource-model-adapter.mjs --dry-run --json` 的 `counts.windowsNormalizedFromZero = 17`。**没有把 55 直接抄成 56、也没有把断言放宽成「至少 N」**。

---

## 6. 资源模型（309）与准入

| 项 | 实测 |
|---|---|
| 角色包 / 资源 / 准入 | **55 / 309 / 309 supported 0 blocked** |
| 准入冻结件 | `_scripts/resource-model-admission.json` sha256 `3c01a772a851096d0aec82690dc9c3825d454703a0eebab9fbd558f1c32a1057`；`--admission --check` **PASS** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **713,876 B**；`--check` **PASS**（唯一文本差异 = `心.chilingArm` 行号 11842→11861） |
| 模型实体（adapter dry-run） | characters 56（含 N/A 1）/ generics 7（成包 4、面外 3）/ resources 309（+通用 7 = 316）/ sources 205 / consumers 127 / passives 53 / anomalies 26 / windows 59（+通用 1 = 60）/ stateWrites 390 / axisInputs 39 / manualFields 1 / resGain 1；`blocksB1c 0`、errors 0、violations 0、warnings 10、reconcile **17 检查 0 不符** |
| 运行时 | `resource-model-runtime-verify`：**轴 425 / 逐位一致 425 / 差异 0 / 准入 309/309**；`--default-vs-explicit-off`：**425 / 差异 0**（默认臂 `compiled=1/effective=1`、关闭臂 `1/0`）；`selftest`：**classes=7 passed=7 failed=0 axes=265** |
| 口径说明 | 本批只改 `add` 的**求值粒度**，不产生资源写点 ⇒ 资源条目/准入维度/运行时数字都不该变；实测与「只差证据行号与哈希」一致 |

---

## 7. 指定检查读数

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node --test _scripts/resource-model-adapter.test.mjs` | 0 | **tests 38 / pass 38 / fail 0**（改前 36/38） |
| `node _scripts/test-engine.mjs` | 0 | **全部通过（771 项）**；C779 PASS（①端到端 2,742.7833270935234 = 手写、@c6 三发 7,922.139903840974；②`hitAdds` 奥古斯塔 `{cdm:1.2}`／弗洛洛 `{cdm:0.6,crit:0.2,skill:0.35}`／秧秧·玄翎 `{deep:0.36}`／菲比 `{mult:2.49,elem:0.12}`；③命火 100→**55**→**55**；④旧语义追加回落 **1,472.4521080115712**、还原逐位同） |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威 0 / 未核 0 / exempt 1；闸0 ✓（60 角色 / **429 轴**（输出轴 425 + 预设 4）/ 单技能 295 / 对比 181 / 注入 288 / 文件 489）；闸1b 三处逐字相等；闸1c verified 144；闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425 / 逐位一致 425 / 差异 0 / 准入 309/309** |
| `… --default-vs-explicit-off` | 0 | **425 / 差异 0** |
| `… --admission --check` | 0 | **CHECK PASS**；resources=309 supported=309 blocked=0 sha256 `3c01a772…` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265** |
| `node _scripts/resource-model-compile.mjs --selftest` | 0 | **cases=9 failed=0**（改前 2 红） |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS** bytes=713876 |
| `node _scripts/resource-model-adapter.mjs --dry-run --json` | 0 | errors 0 / violations 0 / blocksB1c 0 / failed false；reconcile 17 检查 0 不符 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（23.9 s） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0**；29 项检查全 pass（WORKLOG 登记后曾超单文件限额 31,648 B > 30,720 B，按限额把 4 条更早的集成长表并入「历史集成批」行，最终 **30,666 B**；ACTIVE-SIZE 总计 basic 37,897 B / test 45,765 B） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs`（九闸内） | 0 | `RESULT: PASS`；踩点 **0 条**（**670** 条 rules，含通用块 14 条；56 角色 / 26 档位 / 45 字段） |
| `git diff --check` | 0 | **最终干净树 exit 0**（无未提交改动）。过程记录：提交前带未暂存改动时 plain 跑 `exit 2`，命中项**全部是 CRLF 行尾**（`_scripts/resource-model-adapter.mjs` 的 cherry-pick 新增行 + `_scripts/resource-model-adapter.test.mjs` 的本批新增行；两文件在 `9f9eaed5` 就是 **827 处 CRLF / 0 bare LF**）。按仓库既有约定保行尾 ⇒ 全程用 `git -c core.whitespace=cr-at-eol diff --check` 复跑 **exit 0**（无真实行尾空白）。`data/机制-状态.js` 未改、无行尾转换 |

---

## 8. 指纹与九闸终验

### 8.1 新指纹档（旧档保留）

```powershell
node _scripts/migrate-fingerprint.mjs --archive-out _scripts/fingerprint/archive/fp-archive-fix-append-beforehit-integration.json `
  --archive-tag=fix-append-beforehit-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo-integration.json
```

- 新档：`ww-fp-archive/1` ｜ tag `fix-append-beforehit-integration` ｜ git `90594c5` ｜ **60 角色 / 236 段轴 / 4,253 行**（行数与主库 G5 档相同）。
- 对旧档（tag `dmg-jingran-yinghuo-integration`）：**差异 16 行（登记 0 / 未登记 16）｜硬失败 21 条**，全部落在 append 5 段：

| 段 | 行 | 旧 → 新 | Δcum |
|---|---|---:|---:|
| 景燃 @0 | 12、14（t=7/8 `z21`） | 1,472.4521080115712 → **2,742.7833270935234** | 270,452.56191865343 → **272,993.2243568173** |
| 景燃 @1 | 同 | 同 | 292,355.18274519814 → **294,895.845183362** |
| 景燃 @3 | 同（C3 档） | → **3,143.706311048005** | 422,828.5709583709 → **426,171.0793644438** |
| 景燃 @6 | 11/13/14/16/17/19/21（万鬼同行）＋ 23/25（本体） | 4,070.830 → **8,583.722**；4,268.603 → **10,936.858** | 595,815.0151877525 → **640,741.7707056518** |
| 菲比 @6 | 21（t=9.5 `z21`） | 54,164.64637299663 → **71,522.91755037113**（mult 865.7643 → 1,091.508） | 760,538.6912356222 → **777,896.9624129967** |

> 其余 231 段逐位不变；行数全不变（20/20/20/27/24）⇒ 修复只改数值，无账面膨胀。原始日志：`.jxai\tmp\fix-append-beforehit-integration\fp-vs-old.log`。

### 8.2 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag fix-append-beforehit-integration --vs-archive _scripts/fingerprint/archive/fp-archive-fix-append-beforehit-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4,253 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 = 新合并档 / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；771 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条（670 rules）/ exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；115.4 s |

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false` —— **跳过 ≠ 通过**，本批不以完全访问档结果冒充受限档。

两轮一致：

① `_work\verify\fix-append-beforehit-integration\` —— 实现/测试/清单/指纹四笔提交（`357f8895`+`90594c50`+`31f687dc`+`c928fc88`）后的干净树：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 115.4s`；
② `_work\verify\fix-append-beforehit-integration-final\` —— 末笔文档提交所在的干净树（**最终件**；该轮之后仅本报告文字被再校订一次，生产件/基准/指纹逐字节相同；末笔哈希以 `git log -1` 为准）：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 115.5s`，逐项结果与①相同。

两轮生产件相同（同一份引擎/数据/基准/指纹）；末笔文档提交只含本报告与 `_memory/WORKLOG.md`（不参与任何闸的判定）。

机器证据：`_work\verify\fix-append-beforehit-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 771）与 9 份 `*.log`；`…-final\summary.json`、`metrics.json`。

---

## 9. 构建、dist 与 8787

`cd ui-v2 && npm run build`：exit 0，**226 modules** transformed（gzip 779.80 kB）。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,877,777 B**（G5 3,877,697，+80 B） |
| SHA-256 | `fe47fe1025be2e361b5d71f8b90b88ebf6ca6f6ab1fec3852608e288a1834ae9` |
| SW `CACHE_VERSION` | `fe47fe1025be` |
| 8787 服务 | 既有 `node server/serve.mjs --port 8787`（PID 15220）托管 `ui-v2\dist`，重建后直接提供新产物 |

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,877,777 | `fe47fe1025be…34ae9` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,877,777 | `fe47fe1025be…34ae9` | **是** |

机器证据：`.jxai\tmp\fix-append-beforehit-integration\8787-verification.json`（`bothEqualToDist=true`，两地址 sha256 均等于本地 dist）。

---

## 10. 界面入口与输出（无新增输入项）

- **命中明细 / 轴表**：景燃执行 `z01`/`z11` 后那条 `z21`（`景燃·魑魅魍魉(荧惑本体·z01)`）的伤害数字变大（空面板 @c0 1,472.452 → **2,742.783**）；`tag`、命中行数、行序都不变。
- **基准卡**：§4 那 12 张卡的期望值已按新口径重锁（`pending`，等人工核）；`_scripts/baseline/report/manual-checklist.md` 同步刷新（1,254 条）。
- **本批无新增输入项**（无轴级外参、无新增轴行字段），`ui-v2/src` 未改 ⇒ 456 项照旧。

---

## 11. 提交与工作树

- 提交（全部**显式路径 `git add -- <path>`**，无 `git add -A`）：
  - `357f8895` `fix(engine)`（cherry-pick 合并件，20 文件，+1850 −3524）
  - `90594c50` `docs(fix-append-beforehit)`（来源报告 + WORKLOG 认领行，2 文件 +277）
  - `31f687dc` `test(res-model)`（2 文件，+46 −12）
  - `c928fc88` `chore(baseline)`（清单 + 新指纹档，2 文件）
  - 末笔 `docs(fix-append-beforehit-integration)`：本报告 + `_memory/WORKLOG.md`（`_work/` 为 ignore 目录，报告用 `git add -f`，与既有报告同例；该提交是本分支最后一笔，其自身哈希以 `git log -1` 为准）
- 未入库（按派单）：`ui-v2/dist/`（构建产物）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；未打包 zip；**未推送**。
- 工作树：`git status --short` 仅剩上述 4 个既有未跟踪项；tracked 全干净。
- 行尾：`data/机制-状态.js` **未改**（保持 CRLF）；`*.mjs`/`*.js`（含 ui-v2）保持原 LF/CRLF 各自原样；`resource-model-admission.json`/内联包保持单行生成格式。

---

## 12. 覆盖与鉴别力说明（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C779** | 端到端：追加段与同刻手写 `z21` 逐位相同（@c0 一发 / @c6 三发）；生产入口：`Mech.hitAdds` 派生段与全新 token 的 `out` 逐位相同（4 角色 4 种乘区）；结算不放大（命火 100→55→55）；反向：打回旧语义 ⇒ 追加回落 1,472.452108、派生段 `add={}`；逐字节还原 | 具体伤害数额是否等于实机；段模式拆分 / attach / 协同段在基线里**没有一例**（`hitMults` 单独存在不拆分）⇒ 这几条同族修复目前只有语义，无卡面鉴别力 |
| **基准卡 1254 张** | 既有 60 角色不回退；12 张卡按新口径重锁（`oldValues` 逐字段 from→to + reason） | 菲比 C6【额外星辉】没有基准卡（只有两张单技能卡）⇒ 她的数字变化只由指纹轴 @6 守 |
| **指纹 4,253 行 / vs-archive** | 逐行账本 + 每轴累计严格相等；新档对旧档 16 行差异全部点名到 5 段 | 效果账只在 `effTotal` 层参与比较；`append` 覆盖 `mult`／「触发那一击吃不到自己新开的窗」两类形态无法端到端逐位比（C779 ② 在 `hitAdds` 层守住） |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启 = 显式关闭 | 本批不改资源写点 ⇒ 这条闸对本修复结构性无感（鉴别力 0），登记在案 |

改坏实测（本批在合并后树上复验）：C779 ④ 把 `hitAdds` 打回旧语义 ⇒ 追加段 2,742.7833270935234 → **1,472.4521080115712**、派生段 `out={}`，① 等值立破；还原后逐位复绿（`逐位同=true`）。`assertion-contract-lint --base` 由 test-engine 的 C486 侧覆盖（C779 四类关键词齐）。

---

## 13. 待裁与下一批建议

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | `by:"owner"` 的**跨角色追加段** | `hitAdds` 的 `token.cn !== chrCN(chr)` 早退仍在 ⇒ 声明者≠触发者（如莫特斐 C1 协同）时派生段拿不到 `add`；需为「声明者」单建 token/面板，属机制面改动，先登记 |
| 2 | `icd` 门控的 `beforeHit` 规则对派生段不触发 | 当前全库 **0 条**；将来若写，口径是「主命中那一份」而不是「每段一份」，需在 119/113 写明 |
| 3 | 露西【算法压缩】8 秒窗 65% 衍射 | **未接**（A 类会动数字）→ 单开小批 + 重锁 |
| 4 | 露帕【赛点沸腾 12 秒窗】/【追杀】、`r21` 不清追猎与荣光 | 未接（C 类）→ 单开小批 |
| 5 | 心「疾霆期间上限增加再补」/「目标离开范围移除」、心相心生「进入时重置照世相」 | 未接（缺 effectCap 变化事件 / 距离输入 / 形态位）→ 交 Wu 裁定 |
| 6 | 尤诺月相流转 15 秒窗 / 弦月·新月两态 / 灵性每点换算 | 未接（形态位 + 换算原文未给）→ 交 Wu 给换算或实机读数 |
| 7 | 菲比 C6【额外星辉】缺输出轴卡 | 只有指纹轴守 → 建议新开菲比 rotation 卡（会新增指纹行，需单批归因） |
| 8 | 景燃 @c6「本体 + C6 万鬼同行」同刻各召唤 1 发 | 本批不改（两条现在都按手写口径计费）；若实机是 1 发，另一条裁定 |
| 9 | 受限档补验 | 本批按派单未跑 `test-engine@sandbox`；下一批走完整发布档时安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件 SHA-256 |