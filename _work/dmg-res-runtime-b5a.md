# B5a · 伤害资源统一模型：清 37 条 blocked（仍默认关闭）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5a`
> 分支：`parallel/dmg-res-runtime-b5a`｜起点 `cba260cb`（主库当时 HEAD）｜`--no-hardlinks`、`.git` 独立且 **无 alternates**
> 边界：**未跑九闸、未 build、未跑 8787、未推送**；`RESOURCE_MODEL_RUNTIME` 构建期常量**仍是 0（默认关闭）**

---

## 1. 结论先行

| 项 | B4 | B5a 实测 |
|---|---|---|
| 运行时准入 | supported **227 / blocked 37**（264 条资源） | supported **264 / blocked 0** |
| 六维 blocked | kind 12 / write 23 / window 3（含重叠） | 全部 **0**（kind 264 supported；write 258 + na 6；reader 35 + na 229；unknown 11 + na 253；target 3 + na 261；window 52 + na 212） |
| 全库等价 | 417 轴 flag 关/开双跑，差异 0 | **417 轴 / 差异 0 / supported 264**（复跑） |
| 七类定向复核 | — | 每类按角色子集复跑 8~82 轴，**差异全部 0**（§6.2） |
| `_rmRuleKeyOrder` 成对断言 | 只有 C745 全库结果间接守 | **新增 ⑬b**：摘掉排序 ⇒ 卡提希娅 3 条轴必红（Δ −12,943.885 / −30,474.447 / −220,323.886，与 B4 报告逐位一致），还原 ⇒ 逐位复绿 |
| 默认值 | 构建期 0、运行期显式 1 | **未改**（`RESOURCE_MODEL_RUNTIME_DEFAULT = 0`，C743 静态契约仍守） |
| 内联生成件 | 587,669 B（sha256 `93cacde9…`） | **588,917 B**，sha256 `9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455`（+1,248 B） |
| 剩余 blocked | 37 | **0**；**无真歧义 pending**（37 条逐条都有原文/引擎证据，见 §3） |

**一句话**：B4 的 37 条 blocked 全部是「形状未进 loader 支持集 / 数据面 kind 待收口」，**没有一条是数字对不上**；B5a 按七类根因逐条给出证据并补齐 loader/schema/adapter 的受控形状，blocked 清零、417 轴仍逐位等于 legacy。

---

## 2. 边界与保护面

| 项 | 事实 |
|---|---|
| 克隆 | `git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-res-runtime-b5a`；`git checkout -b parallel/dmg-res-runtime-b5a cba260cb` |
| `.git` 独立 | `.git/objects/info/` 只有 `commit-graphs`/`packs`，**没有 `alternates`**；`git config --list --local` 无 alternate 配置；`count-objects` 3 packs / 45.26 MiB 本地对象 |
| 未触碰 | `data/` 一个字没改（`机制-状态.js` / `枚举-乘区.js` 仅被测试做 sha256 前后对拍）；`鸣潮伤害模拟器.html` 未改；基准卡未改；`ui-v2/dist/` 未构建 |
| 依赖 | `ui-v2/node_modules/` 从主库复制（gitignore，不进提交；`acorn` 等仅本地跑测试用） |
| 提交 | 12 个文件，显式路径 `git add`（§9），**未推送** |

---

## 3. 37 条 blocked 逐项处置（去重后 37 条）

> 证据口径：数据面 = `data\机制-状态.js` 的 `DATA_STATES`（res/stack/rules 原文 why/note）；引擎面 = `鸣潮伤害模拟器.html` 的 `_steps`/`_set`/`RES_AUTO` 行为。**没有一条按「先这样」放行**：每类都配了机器判据（schema H/C 码 + loader 逐条校验），改坏会红。

### 3.1 A 类 · `amount` 读轴级输入/外参（10 条）

公共判据（B5a 新增）：`amount.mode='expr'` 若表达式读外参（`axisVal(...)` / `approxV(...)` / `approx(...)`），**必须**带 `amount.inputs[]`（逐键留痕）；loader 逐键要求已声明口（axisVal → `DATA_AXIS_FIELDS._axis`；approx → `DATA_APPROX.items`），求值仍走引擎同一份表达式求值器 `_num`（与引擎逐字同源）。纯 `axisVal('k')` 与 take 的 `min(res.<本键>, axisVal('k'))` 仍按 `unknown`（B4 口径），并新增「consume 的 unknown 接管」（引擎 take 语义 = min(当前, 输入)，upTo 同义）。

| # | rid | kind | B4 blocked 原因 | B5a 处置（模型字段） | 证据 |
|---:|---|---|---|---|---|
| 1 | 千咲.锯环残响 | energy | take `axisVal('qxSawUse')` | `use1: mode=upTo; amount=unknown(unknownInput='qxSawUse')` | 规则 17 `take={锯环残响:"axisVal('qxSawUse')"}`；`_axis.qxSawUse`（data:10439，默认 0）；note「单次消耗量原文未给」 |
| 2 | 嘉贝莉娜.ember | count | take `min(res.ember, axisVal('gblEmberHit'))` | `use1: upTo; unknown('gblEmberHit')` | 规则 8 `take={ember:"min(res.ember, axisVal('gblEmberHit'))"}` + if 门；`_axis.gblEmberHit`（data:10509） |
| 3 | 椿.蕊 | count | take `min(res.蕊, axisVal('chunRuiUse'))` | `use1: upTo; unknown('chunRuiUse')` | 规则 3；`_axis.chunRuiUse`（data:10502）；note「单次量原文未给」 |
| 4 | 秧秧·玄翎.流响 | count | take `axisVal('yyLxUse')` | `use1: upTo; unknown('yyLxUse')` | 规则 14；`_axis.yyLxUse`（data:10445） |
| 5 | 相里要.yansuan | count | gain `approxV('xly_yansuan','gain')` | `src1: expr + inputs=['xly_yansuan']` | 规则 3 gain/if 原文；`DATA_APPROX.items[xly_yansuan]`（data:11272） |
| 6 | 穗穗.ffxSpent | count | set `axisVal('ssXwFfx') >= 0 ? … : res.ffx` | `set1: expr + inputs=['ssXwFfx']` | 规则 9（延奏消耗量手填优先）；`_axis.ssXwFfx`（data:10415，-1=读真实值） |
| 7 | 莫宁.jing | count | gain `(approx('moning_energy') ? res.jingGain : 0) * max(1,segs)` | `src1: expr + inputs=['moning_energy']` | 规则 4；`DATA_APPROX.items[moning_energy]`（data:10878） |
| 8 | 莫宁.xiang | count | gain 同上（`res.xiangGain`） | `src1: expr + inputs=['moning_energy']` | 规则 8；同 7 |
| 9 | 达妮娅.vpor | count | gain `approxV('dania_vpor','gain')` / set `max(0, res.vpor - approxV(...,'cost'))` | `src2: expr+inputs(['dania_vpor'])`；`set17: expr+inputs(['dania_vpor'])` | 规则 6/17；`DATA_APPROX.items[dania_vpor]`（data:10761） |
| 10 | 达妮娅.vporHit | count | set 复合表达式含 `approx/approxV` | `set16: expr + inputs=['dania_vpor']` | 规则 16（旧 `_daniaVpor` 手填优先口径） |

> 类内数字证据：`--chars=千咲,嘉贝莉娜,椿,相里要,秧秧·玄翎,穗穗,莫宁,达妮娅` 双跑 **82 轴 / 差异 0**。

### 3.2 B 类 · 写点/来源 icd 未随规则落进条目（5 条）

公共判据：`StateWriteDef` 落 `rule.icd`（schema 白名单放行、`numberField`；loader 的 trigger 对 `entry.icd` 与引擎规则逐字对拍）。引擎事实：`rule.icd` 是**规则级门**（`_steps` 调用之前判，与 op 无关），set/take/gain 同受此门。

| # | rid | kind | 规则/icd | 处置 |
|---:|---|---|---|---|
| 11 | 心.txy | count | 规则 18 `on:"enter", icd:12`（C1「每12秒可触发一次」） | `set2: icd=12` |
| 12 | 景燃.gh | count | 规则 10 `on:"enter", icd:4`（「每4秒可触发1次」） | `set1: icd=4` |
| 13 | 景燃.lx | flag | 规则 11 `on:"enter", icd:4`（【敛神】「每4秒」） | `set1: icd=4` |
| 14 | 达妮娅.cores | count | 规则 38/39 `on:"enter", icd:12`（伪物弥留/C3「每12秒」） | `set5/set6: icd=12` |
| 15 | 达妮娅.entropyUntil | window | 规则 36/37 `on:"enter", icd:12`（C1 两条熵变强化） | `set3/set4: icd=12`（该条同时是 §3.7 的 refresh） |

> 类内数字证据：`--chars=心,景燃,达妮娅` 双跑 **29 轴 / 差异 0**。

### 3.3 C 类 · kind 判成 stack，但生产数据没有 `stack.<键>`（12 条）

公共判据（数据面优先）：`label` 含「层/枚」只作线索；**数据面没有同名 `stack` 宿** ⇒ `count`（引擎没有 stack 的 dur/decay/buff 语义，它是普通数值资源）。`internal` 类改为**保留 `max`**（生产数据的 internal 资源在引擎里同样走 `_set` 的 max 夹取：穗穗.ssForm 1 / 绯雪.fxForm 1 / fxHy2 2）。

| # | rid | B4 kind → B5a kind | 证据 |
|---:|---|---|---|
| 16 | 卡提希娅.集意层 | stack → count | `res.max=30`，无 `stack.集意层`；规则 3 `set=target['风蚀效应']`（层数记录） |
| 17 | 安可.stk | stack → count | `res.max=4`（「可叠加4层」），无 `stack.stk`；规则 3 `set=min(4, res.stk+1)` |
| 18 | 尤诺.stacks | stack → count | `res.max=10`，无 `stack.stacks`；规则 0/1 `set=max(res.stacks,5)` |
| 19 | 景燃.ghx | stack → count | `res.max=50`，无 `stack.ghx`；规则 17 `set=res.gh`（「转化为相同层数」） |
| 20 | 爱弥斯.aimStar | stack → count | `res.max=3`，无 `stack.aimStar`；规则 25/26 `set=min(3, res.aimStar+…)` |
| 21 | 爱弥斯.aimBlast | stack → count | `res.max=2`，无 `stack.aimBlast`；规则 28 `set=min(2, res.aimBlast+stamped)` |
| 22 | 爱弥斯.trailSave | stack → count | `res.max=60`，无 `stack.trailSave`；规则 31/34 `set=target[...]` |
| 23 | 秧秧·玄翎.xyPre | stack → count | `res.max=99`，无 `stack.xyPre`；规则 7 `set=target['虚湮效应']` |
| 24 | 赞妮.conv | stack → count | `res.max=99999`，无 `stack.conv`；规则 1 `gain=effStacks`（累计转化层数） |
| 25 | 穗穗.ssForm | internal（无 max） → internal（保留 max=1） | `res.internal:true, max:1`；规则 10/11/12 set 0/1 |
| 26 | 绯雪.fxForm | internal（无 max） → internal（保留 max=1） | `res.internal:true, max:1`；规则 14/16 set 1/0 |
| 27 | 绯雪.fxHy2 | internal（无 max） → internal（保留 max=2） | `res.internal:true, max:2`；规则 18 `set=res.fxHy2-1`、规则 23 set 2 |

> 类内数字证据：`--chars=卡提希娅,安可,尤诺,景燃,爱弥斯,秧秧·玄翎,赞妮,穗穗,绯雪` 双跑 **74 轴 / 差异 0**。

### 3.4 D 类 · flag 资源带「数值写」（3 条）

公共判据：**引擎 `clear` 对 flag 写 false**（`鸣潮伤害模拟器.html:6583-6586`：`_set(st, rid, r && r.flag ? false : 0, env)`），schema C8 早已允许「flag 只允许 mode=clear 的消耗」；loader 原先误把 clear 也算成数值消耗 ⇒ B5a 放宽为「flag 不得有 gain/take，clear 允许」。数据未改。

| # | rid | 写原语 | 证据 |
|---:|---|---|---|
| 28 | 仇远.exitPend | 规则 8 `set=true` + 规则 10 `clear` | 规则 10「退出【淋漓醉墨】且为队伍中登场角色时…600%」（C6），clear 即复位 false |
| 29 | 仇远.jyyz | 规则 5 `set=true` + 规则 6 `clear` | 规则 6「下次获得【挑灯问剑】时，消耗【金药玉馔】」→ clear=false |
| 30 | 达妮娅.pbBurst | 规则 33 `set=true` + 规则 34 `clear` | 规则 34「目标受到…幻灭之形的伤害后，重置该次数」→ clear=false |

> 类内数字证据：`--chars=仇远,达妮娅` 双跑 **19 轴 / 差异 0**。

### 3.5 E 类 · 资源没有任何写条目（5 条）— 三种「模型不接管写入」形态

公共判据（loader 当场校验证据，不是白名单）：零写条目时只接受三者之一：
- `engineGain:'DATA_RES_GAIN'`：生产 `DATA_RES_GAIN[chr].resKey === key`（生成在引擎内联 `RES_AUTO`，经 `Mech.stateSet` 写本键）；
- `inputOnly:true`：`init` 是读 `axisVal` 的表达式（纯轴级输入的原样拷贝），资源只被 if/读者使用；
- `param:true`：被**包内其它资源的写表达式**以 `res.<键>` 读取（声明级参数；loader 逐条扫 sources/consumers/stateWrites 的 `amount.value`）。
三者的运行时语义都是 **steps=0（loader 一次都不写）**，因此不可能改数字。

| # | rid | kind | 形态 | 证据 |
|---:|---|---|---|---|
| 31 | 今汐.韶光 | energy | `engineGain='DATA_RES_GAIN'` | `DATA_RES_GAIN.今汐.resKey='韶光'`（data:9943 区）；`RES_AUTO` 的读写都走 `Mech.stateSet`（html:11463-11550） |
| 32 | 弗洛洛.cmdAt | form | `inputOnly` | `init="axisVal('fllCmdAt')"`（data:3463；`_axis.fllCmdAt` data:10193，-1=不建模）；只被规则 `if res.cmdAt < 0 / >= 0` 读 |
| 33 | 绯雪.fxOutAt | form | `inputOnly` | `init="axisVal('fxOutAt')"`（data:6672；`_axis.fxOutAt` data:10162，-1=不建模）；只被规则 14/23 的 `if res.fxOutAt` 读 |
| 34 | 莫宁.jingGain | count | `param` | 规则 4 `gain={jing:"(approx('moning_energy') ? res.jingGain : 0) * max(1,segs)"}`（data:2486）；note「旧 MONING.gain = 10，非官方数值」 |
| 35 | 莫宁.xiangGain | count | `param` | 规则 8 `gain={xiang:"…res.xiangGain…"}`（data:2515） |

> 类内数字证据：`--chars=今汐,弗洛洛,绯雪,莫宁` 双跑 **27 轴 / 差异 0**；三态资源在 report 里 `steps=0/writes=0`。

### 3.6 F 类 · 开窗写法不在支持集（2 条）

公共判据：开窗/续期支持三种生产写法，逐字与引擎 set 表达式对拍 —— `t + N`、`t + (表达式)`（分档窗长）、`t <= res.k ? res.k : t + N` / `max(res.k, t + N)`（keep 续期）。求值走引擎同一份 `_num`，不是另写一套。

| # | rid | 写法 | 证据 |
|---:|---|---|---|
| 36 | 凌阳.xing | `t + (t <= res.sfx ? 10 : 5)` | 规则 2 why「行狮状态可维持5秒；若同时处于共鸣解放狮子奋迅状态…最多可延长至10秒」；`opens[0].dur='(t <= res.sfx ? 10 : 5)'` refresh=reset |
| 37 | 莫特斐.mtWin | `t + (chain >= 4 ? 17 : 10)` | 规则 0 why「共鸣解放 skillInfo 持续时间 10；C4 延长 7 秒」；`opens[0].dur='(chain >= 4 ? 17 : 10)'` refresh=reset |

> 类内数字证据：`--chars=凌阳,莫特斐` 双跑 **25 轴 / 差异 0**。

### 3.7 G 类 · `role:'refresh'` 未支持（1 条，与 #15 同一条资源）

公共判据：`StateWriteDef.role='refresh'` 属于窗口写点（与 open 同一套 opens[] 对账）；**值仍是引擎表达式**（`max(res.entropyUntil, t + 30/12)`），apply 时求同一份表达式 ⇒ 与引擎逐字同值（`max` = 「不缩短既有窗口」，数据 note 逐字：「都取 max，不缩短既有窗口」）。

| # | rid | 写法 | 证据 |
|---:|---|---|---|
| — | 达妮娅.entropyUntil | 规则 36 `set=max(res.entropyUntil, t + 30)`、规则 37 `set=max(res.entropyUntil, t + 12)` | data note「v426 起另有三处入口…（都取 max，不缩短既有窗口）」；`opens` 逐条 `refresh:'keep'` |

> 类内数字证据：`--chars=达妮娅` 双跑 **8 轴 / 差异 0**。

---

## 4. 七类根因：前后对照

| 根因 | B4 blocked | B5a blocked | 落地判据（改坏会红） |
|---|---:|---:|---|
| A `amount` 读轴级输入/外参 | 10 | **0** | schema `C2`：expr 读外参必须列 `amount.inputs`；双向（读了没列 / 列了没读 / 键无声明口）都红；loader 同判据 + 求值同源 |
| B 写点 icd 未同步 | 5 | **0** | `StateWriteDef.icd` 落规则 icd；schema 放行 + loader 逐字对拍（模型 null ≠ 引擎 N 即 fail-closed） |
| C kind 判 stack 但数据无 stack | 12 | **0** | adapter 数据面优先：`stack` 存在才给 stack，否则 count；internal 保留 max（引擎 `_set` 同夹） |
| D flag 带数值写 | 3 | **0** | schema C8 允许 flag `clear`；loader 同步放宽（gain/take 仍硬拒） |
| E 资源没有任何写条目 | 5 | **0** | 三态证据：`engineGain`/`inputOnly`/`param`；loader 逐个校验证据后放行（steps=0） |
| F 开窗写法不在支持集 | 2 | **0** | `t + (表达式)` 动态窗长；`opens[].dur` 与写点表达式逐字对拍；`_num` 同源求值 |
| G `role:'refresh'` 未支持 | 1（与 #15 同条） | **0** | refresh role + `max(...)` keep 写法；与 open 同一套 opens[] 对账 |
| **合计（去重）** | **37** | **0** | — |

---

## 5. 默认关闭（RESOURCE_MODEL_RUNTIME）

- `ui-v2/build/resourceModelRuntimeSource.js`：`RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault}`，`runtimeDefault = Number(process.env.RESOURCE_MODEL_RUNTIME ?? 0) === 1 ? 1 : 0` ⇒ **构建期缺省 0**。
- 运行期唯一入口仍是 `calculate()` 输入带 `resourceModelRuntime: 1`；无该键 = 旧路径。
- C743 静态契约仍断言 `/RESOURCE_MODEL_RUNTIME_DEFAULT = 0;/`；`ui-v2/tests/resourceModelRuntime.test.js` 前提用例仍断言注入源码里是 0。
- B5a **没有**把默认值改成 1（§8 给 B5b 的建议与门槛）。

---

## 6. 417 轴 + 七类定向复核（0 差异）

### 6.1 全库双跑（复跑）

```text
node _scripts/resource-model-runtime-verify.mjs
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 264/264
结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）
```

- 每条轴跑 `resourceModelRuntime:0/1` 两档，比 `total/direct/effect/hits[].dmg/resourceStateLedger` 与整份结果（除只读读数）。
- 过程中由 37→4→0 逐步逼近：4 条差异全是达妮娅（refresh 写点 `entry.set.value` 在 loader 里丢了 ⇒ `_rmAmountValue(undefined)=0`，`entropyUntil` 被写成 0）；补齐 `value` 后归零。**这是 B5a 自己引入又当场修掉的真缺陷，417 轴双跑当场抓住**。

### 6.2 每类定向复核（同一脚本 `--chars` 子集；全部 exit 0）

| 类 | `--chars` | 轴数 | 差异 |
|---|---|---:|---:|
| A amount 外参 | 千咲,嘉贝莉娜,椿,相里要,秧秧·玄翎,穗穗,莫宁,达妮娅 | 82 | 0 |
| B icd 同步 | 心,景燃,达妮娅 | 29 | 0 |
| C kind 数据面 | 卡提希娅,安可,尤诺,景燃,爱弥斯,秧秧·玄翎,赞妮,穗穗,绯雪 | 74 | 0 |
| D flag 数值写 | 仇远,达妮娅 | 19 | 0 |
| E 死资源三态 | 今汐,弗洛洛,绯雪,莫宁 | 27 | 0 |
| F 开窗写法 | 凌阳,莫特斐 | 25 | 0 |
| G refresh 续期 | 达妮娅 | 8 | 0 |

### 6.3 准入矩阵（`--admission`）

```text
[admission] 资源 264：supported 264 / blocked 0
  kind      supported 264  blocked   0  na   0
  write     supported 258  blocked   0  na   6
  reader    supported  35  blocked   0  na 229
  unknown   supported  11  blocked   0  na 253
  target    supported   3  blocked   0  na 261
  window    supported  52  blocked   0  na 212
  admission supported   0  blocked   0  na 264
```

---

## 7. `_rmRuleKeyOrder` 成对断言（⑬b）

**为什么**：B4 全库准入暴露过一处真缺陷 —— 同一规则多资源必须按引擎 op 序处理（卡提希娅规则 0：`决意层 = min(4, floor(res.决意/30))` 与 `决意 = 0` 同规则；按包序先清后算会把层数塌成 0）。B4 只有 C745 全库结果间接守，B5a 补直接反向自证。

**做法**（`ui-v2/tests/resourceModelRuntime.test.js` ⑬b）：
1. 取**生产 loader 源码**，把 `_rmRuleKeyOrder(rule, key) {` 定点替换为 `{ return 9000;`（= 不排序）；
2. 用生产工厂 `factorySource({ ...legacySources(), modelLoaderSource: 改坏源码 })` 注入（`factorySource` 新增可选参数，生产路径不传 = 默认生产源码）；
3. 对卡提希娅 3 条轴（`卡提希娅.feng1@c6` / `卡提希娅.feng4@c6` / `卡提希娅`）：
   - 生产 loader：与 legacy 逐位一致（`strip(prod) == strip(legacy)`）；
   - 改坏 loader：`total` 与 `hits[]` **必须变**；
   - 还原（生产 loader）：`total` / `hits[]` / `resourceStateLedger` 逐位复绿。

**实测**（成对方向与幅度都与 B4 §9.1 一致）：

| 轴 | 摘掉排序后 Δtotal | 还原后 |
|---|---:|---|
| `rotation/卡提希娅@c6.feng1` | **−12,943.885** | 逐位复绿 |
| `rotation/卡提希娅@c6.feng4` | **−30,474.447** | 逐位复绿 |
| `rotation/卡提希娅` | **−220,323.886** | 逐位复绿 |

---

## 8. 测试读数（命令与末行）

| # | 命令 | 读数 |
|---:|---|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | **tests 20 / pass 20 / fail 0**（B4 19 + 新增 ⑬b） |
| 2 | `node --test ui-v2/tests/resourceModelRuntimeUi.test.js` | **tests 7 / pass 7 / fail 0** |
| 3 | `cd ui-v2 && npm test` | **tests 450 / pass 450 / fail 0 / skipped 0**（B4 449 + ⑬b） |
| 4 | `node _scripts/test-engine.mjs` | **全部通过 (742 项)**；C743 `pass=20 fail=0`；C744 生成件 588,917 B、跨进程 `sha256=5cabd7bd918c766b…`；C745 轴 417 / 差异 0 / 准入 264/264（blocked 0） |
| 5 | `node _scripts/baseline-run.mjs` | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 6 | `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71 / S4 1，与 B4 同） |
| 7 | `node _scripts/agent-text-lint.mjs` | **RESULT: PASS ｜ errors=0 warnings=0 failedChecks=0** |
| 8 | `node _scripts/doc-code-drift-check.mjs` | 检查 **11 份文档**；**违规 0 处** ｜ PASS |
| 9 | `node _scripts/check-paths.mjs` | 扫描 **349 个代码文件**；**违规 0 处** ｜ PASS |
| 10 | `node ui-v2/build/resourceModelPackages.js --check` | **PASS** 588,917 B（生成件 == 现编投影） |
| 11 | `node _scripts/resource-model-compile.mjs --no-write` | PASS；errors 0 / violations 0 / blocksB1c 0 / windows.partial 0 / reconcile ok(0)；resources 271（含通用块） |
| 12 | `node --test _scripts/resource-model-adapter.test.mjs _scripts/resource-model-schema.test.mjs` | **tests 54 / pass 54 / fail 0** |
| 13 | `node _scripts/resource-model-compile.mjs --selftest` | **PASS cases=9 failed=0** |
| 14 | `node _scripts/resource-model-adapter.mjs --selftest` | **PASS cases=45 failed=0** |
| 15 | `node _scripts/resource-model-schema.mjs --selftest` | **PASS cases=90 failed=0** |

> 按派单**未跑**：九闸 `verify-all`、`npm run build`、8787、`test-engine@sandbox` 受限档；**未推送**。

---

## 9. 改动清单与提交

| 文件 | 改动要点 |
|---|---|
| `_scripts/resource-model-adapter.mjs` | ① `externInputsOf()`：表达式外参键（axisVal/approxV/approx）提取；② `amountOf()`：纯 axisVal 仍 unknown、`min(res.<本键>, axisVal(k))` 识别为 unknown、其余读外参的 expr 带 `inputs[]`；③ `stateWriteOf()`：落 `rule.icd`、set 值统一走 `amountOf`；④ `classifyKind` 后置：label 判层但数据无 stack ⇒ count；⑤ `maxKept` 加 `internal`；⑥ 零写三态：`engineGain/inputOnly/param`（每条带证据）；⑦ take 的 unknown 不再降级 expr；⑧ `convertAll`/`runDryRun` 透传 `approxKeys` |
| `_scripts/resource-model-schema.mjs` | ① ResourceDef 白名单 + `engineGain/inputOnly/param`（互斥、inputOnly 要求 init 读 axisVal）；② `checkMax`：internal 允许 max；③ `amount.inputs` 白名单 + `checkAmountInputs`（双向 + 声明口；axisVal 声明交由 C14，不重复报码）；④ ConsumerDef amount 放行 `unknownInput/inputs`；⑤ StateWriteDef 放行 `icd`、value 放行 `inputs`；⑥ C7 死资源：带三态证据的资源跳过告警 |
| `_scripts/resource-model-compile.mjs` | `modelOpts.approxKeys`（DATA_APPROX.items）传入 `convertAll`/`validateModel`；selftest 同口径 |
| `_scripts/resource-model-adapter.test.mjs` / `_schema.test.mjs` | opts 带 approxKeys；C14 负例按「必须留痕」补 `inputs`（声明口仍由 C14 报） |
| `ui-v2/build/resourceModelRuntimeSource.js` | ① `RESOURCE_MODEL_ROLES` 加 refresh；② `_rmAmountSpec` 支持 `inputs[]` 与 consume unknown（`axisVal` / `min(res.k, axisVal)`）；③ `_rmOpenSpecOf` 支持 `t + (表达式)` 与 `max(res.k, t+N)`；④ open 的 dur 支持表达式求值；⑤ flag 的 clear 不再算数值消耗；⑥ 零写三态（`_rmParamReadByWrite` 按字面量判边界，避开模板插值）；⑦ refresh role 与 open 同一套 opens[] 对账；⑧ `observeResourceModelRuntime(observation, source)` 可替换源码（仅测试摘判据用） |
| `ui-v2/build/factorySource.js` | `modelLoaderSource` 可选参数（默认生产源码；C743 的接线静态契约仍按 `observeResourceModelRuntime(observation` 前缀匹配） |
| `ui-v2/build/resourceModelPackages.js` | 运行时视图白名单加 `engineGain/inputOnly/param` |
| `ui-v2/build/resourceModelPackagesData.js` | 重新生成：588,917 B（sha256 `9b9b02fc…`） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 准入读数 227/37 → **264/0**；坏包用例改「unknown 消耗输入口与引擎不一致」；新增 **⑬b** |
| `ui-v2/tests/resourceModelRuntimeUi.test.js` | 生产件 blocked=0 的显示断言；未准入原因分支改用构造的 blockedRuntime 守 |
| `_scripts/test-engine.mjs` | C743 接线匹配改前缀；C744 注释口径 264/0 |

**提交**：单一提交 **14 文件**（12 个代码/测试文件 + `_work/dmg-res-runtime-b5a.md` + `_memory/WORKLOG.md`），显式路径 `git add`（`_work/` 用 `-f`），**未推送**。未提交：`ui-v2/node_modules/`（gitignore）、`.jxai/tmp/` 探针、`_export/` 等既有未跟踪项、`ui-v2/dist/`（未构建）。

---

## 10. 剩余 blocked 与 B5b 建议

### 10.1 剩余 blocked

**0 条**。37 条全部按「有原文/引擎证据」的受控形状清理，**没有逐条 pending 项**（若后续发现真歧义，按派单口径应逐条 pending 并停止，不得强行清零）。

### 10.2 B5b 默认开启建议（按 B4 §12 的门槛，B5a 只算第 1 批）

| # | 事项 | 现状 | B5b 建议 |
|---:|---|---|---|
| 1 | 构建期默认值 | **0（关闭）** | **本批不改**。B4 门槛是「blocked ≤5 且连续 3 批 417 轴 0 差异」；B5a 达成 blocked 0 与第 1 批 0 差异 ⇒ 还需 **2 批**（建议 B5b：把「真歧义 pending 机制」与「准入矩阵冻结」跑成两轮，或至少再跑两轮完整验收：全库双跑 + ui-v2 + test-engine + baseline-run）后再评估改 1 |
| 2 | 准入矩阵冻结 | 每次 `--admission` 现算 | 给 `--admission` 加 `--write/--check`（生成件 + 报告同源），防「今天 0、明天悄悄 37」；同批加一条「摘掉任一 B5a 修复 ⇒ 对应类定向轴必红」的反向自证汇总（§6.2 的 7 组可直接入库为 `--chars` 断言） |
| 3 | 首屏体积 | 内联包 588,917 B（B4 587,669，+1,248 B） | 评估懒加载/拆包时保持「构建期确定性 + 包 sha 不变」（C744 跨进程逐字节已守）；若要拆，先做首屏/按角色两档体积读数再定 |
| 4 | refresh 写法收窄 | `max(res.k, t+N)` 认作 keep | 若后续出现「三元 keep」以外的新写法，先补一条生产写法对照（loader 只认三种，新增必须同时改 adapter/loader/schema 三处并加负例） |
| 5 | 未准入原因的 UI 分支 | 生产件 blocked=0，靠构造结果守 | B5b 可在「准入矩阵冻结」落地后，把 0 blocked 作为一条 UI 断言（当前已用构造 runtime 守住映射，不必等） |
| 6 | 千咲⑥卡 | 仍 `pending` | 人工核轴后按 `baseline-verify --card=rotation/千咲.qxRule6@c6` 升格（与 B4 同建议） |

---

*本报告只读产出：未修改 `data/`、`鸣潮伤害模拟器.html`、基准卡与指纹；未构建、未跑九闸、未跑 8787、未推送。*
