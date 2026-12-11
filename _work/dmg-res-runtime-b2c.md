# B2c · 伤害资源统一模型运行时（多资源 / target 写点 / 读者异常 / unknown）批报告

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2c`
> 分支：`parallel/dmg-res-runtime-b2c`（起点 `17d0787a`，主库 HEAD 同点；`.git` 独立、`objects/info/alternates` 不存在）
> 依据：`ui-v2/build/resourceModelRuntimeSource.js`、`ui-v2/build/resourceModelPackages.js`、
> `_work/dmg-res-runtime-b2b-integration.md`、`_work/resource-mechanics-unified-master-2026-12-11.md`
> 边界：**未推送**；未跑九闸 / build / 8787；`data/`、`鸣潮伤害模拟器.html`、基准卡、指纹与编译器/校验器一位未动。

---

## 1. 结论

| 项 | 实测 |
|---|---|
| 运行时开关 | `RESOURCE_MODEL_RUNTIME` **默认关闭**（注入源码常量 `RESOURCE_MODEL_RUNTIME_DEFAULT = 0`），本批未改 |
| pilot 规模 | **5 → 13** 条（7 个角色；5 个角色一角色多 pilot）；kind 覆盖 count / stack / flag / window / form |
| 新增支持 | ①同规则 take→gain 有序 ②一角色多 pilot ③带 target 步的写点（按目标分桶） ④passives/anomalies 读数接入 result ⑤unknown/param 生成量走轴级输入 |
| runtime 专项 | **14/14**（十组断言，fail 0 / skipped 0） |
| ui-v2 全量 | **437/437**（fail 0 / skipped 0） |
| test-engine | **741/741**（C743 接线/默认关闭/写口/六锚点、C744 内联包确定性均 PASS） |
| baseline-run | **1245/1245**｜权威漂移 **0**、未核漂移 **0**、exempt 1｜闸0 ✓、闸1b 三处逐字相等、闸2 **19/19** |
| schema-check | **H=0 / W=72**（S3 71 / S4 1，与 B2b 同读数） |
| lint / 文档漂移 / 路径 | **0 errors / 0 warnings / 29 checks**｜documents 11 / violations **0**｜filesScanned 347 / violations **0** |
| 生成件 | `resourceModelPackagesData.js` **69,914 B**，sha256 `d53d5f63c086ac4f37b6d20a340a5745c4a0ca3e7c9f007d9969c102c12a1a32`；注入文本 **58,160 B**，sha256 前缀 `14cc600183bdeadd` |
| 提交 | 5 个文件，+871/−241（实现 3 文件、测试 2 文件），显式路径提交，**未推送** |

---

## 2. 新增支持（B2c 相对 B2b）

口径不变：**触发器仍归引擎**（when / if / chainMin / gate / icd / phase / anyChr 由 `_steps` 调用方判定），loader 只替换「写多少」，模型侧对这些字段逐字等价校验，不一致即 fail-closed。

| # | 能力 | 落点 | 判据 / 边界 |
|---:|---|---|---|
| 1 | **同规则 take→gain 有序** | 锚点③：`env.removed = removed;`（take 块尾）后落「take 相」；锚点⑥/④/⑤ 落「rest 相」 | 模型先扣点 → 回填**模型的** `env.removed` → 引擎自己的 `gain:"10 * removed"` 与同规则后续 set/target 步读到模型量；求值走「规则开始时的 res 快照 + 模型已写入值」，不读 `env.res` 实时值（那已是整条规则执行完的状态） |
| 2 | **一角色多 pilot** | `byChr[chr]` 改为**数组**；`migration.pilots[]`（整包）与同 chr 多条内联包（投影包）都认 | 每个 pilot 独立 `pack`（自己的 value/last/byRule/ledger）；同一 (chr,key) 第二条包 fail-closed；投影仍是一资源一包 |
| 3 | **带 target 步的写点** | 锚点④（`rule.target` 早退前）、锚点⑤（`rule.targets` 早退前） | 引擎在这两处早退，B2b 因此整体拒绝；现在模型数值落账在早退分支内的 `return removed;` 之前；`targetScoped` 仍按 `st.tres` 分桶；映射完备性照旧（每条写该资源的规则必须有条目） |
| 4 | **passives / anomalies 读数接入 result** | `report().packages[].passives[] / anomalies[]` | 读者只接 `stack.buff` 的 **linear**（每层系数），逐项与生产声明对拍（buffRef / zone / per / dur / readers 引用完整性）；条件读者、阈值读者留 B3。读数 = 每层系数 × **实时层数**（`_liveN`），读不到写 `known:false`。异常 = 声明 + 事件派生视图（事件数、实际生成量、输入是否手填），**不产伤害** |
| 5 | **unknown / param 生成量** | `amount.mode` 接 `unknown`（`unknownInput`）与 `param`（`paramKeys`） | 逐字要求引擎规则的 `gain` 就是 `axisVal('<同键>')`（否则 fail-closed：不许凭空造输入口）；取值走 `window.AxisIn.val`（缺省 = 声明的 def）；未手填 ⇒ `known:false`、实际生成量 0，**不伪造 gained**；超上限照实夹取 |
| — | 附带修正 | `_steps` 的 `targets` 分支之前，「同一规则里 `set y = res.x` + `set x = 0`」会读到被清零后的 x | 这是 B2b 的结构性隐患（快照缺失），B2c 用「规则头 res 快照」修掉；对未变异轴仍是逐位相同（13 pilot 覆盖集 writes=0 守着） |

---

## 3. pilot 清单（13 条）

| # | pilot | kind / scope | 写点（规则下标） | 本批证明什么 |
|---:|---|---|---|---|
| 1 | 长离·离火 `lihuo` | count / self | 0,1（a11/a21/r1 生成）2（z21 clear） | B2b 原样保留（count 基准） |
| 2 | 忌炎·锐意 `锐意` | stack / self（max 链门表达式） | 0,1,2（+1）4（r1 clear） | stack 基准 + 多 pilot |
| 3 | 忌炎·破阵值 `破阵值` | count / self | 7（unknown 生成）8（C2 +30）9,10（e1/r1 扣点） | **⑤ unknown**（`jyPzGain`）+ **④ anomaly**（genUnknown）+ 多 pilot |
| 4 | 忌炎·破阵 `破阵` | stack / self | 5（命中 +1）6（变1 叠满 15） | **④ passive**（C5 · 每层 0.03 进 atk）+ 多 pilot |
| 5 | 菲比·告解 `gaojie` | flag / self | 2,3（set true/false） | flag 基准 + 多 pilot |
| 6 | 菲比·福音 `fy` | count / self | 4（z11/e11 +60）5（z21 扣 15，告解态） | **② 多 pilot**（与告解互不覆盖） |
| 7 | 景燃·阴阳交错 `yinYangUntil` | window / self | 0（C3 r1 开 15s） | window 基准 |
| 8 | 景燃·命火 `命火` | count / self | 4（荧惑结束 clear）7（重击扣 25）8（r1 +100） | **① 扣点/生成/清空三写点** + ② 多 pilot |
| 9 | 千咲·C1 待结算 `c1FixAt` | form / **target** | 9,10（lockOn 记 t / 命中写 −1） | form + targetScoped 基准 |
| 10 | 千咲·虚无绞痕 `jiaoUntil` | window / **target** | 0（共鸣技能命中）、1（锁定目标）、6（解弦视界下队友命中）**三处都带 target 步** | **③ target 步写点** + ② 多 pilot |
| 11 | 珂莱塔·灵萃 `灵萃` | count / self | 2,3,4（`10 * removed`）1（变1 +30）6,7（清空） | **① 同规则 take→gain** |
| 12 | 珂莱塔·可塑晶质 `ksz` | count / self | 2（take all）3,4（take min(1)）5（+3） | **① 同规则扣点端** + ② 多 pilot |
| 13 | 卡提希娅·决意 `决意` | count / self | 0（30 折 1 层并清零）9（unknown 生成）10（r1 clear） | **⑤ unknown**（`ktyJdGain`）+ **④ anomaly** |

多 pilot 角色：忌炎（3）、菲比（2）、景燃（2）、千咲（2）、珂莱塔（2）。

★ 派单里把 take→gain 的样板写作「卡提希娅/景燃命火」；实测全库唯一带 `gain:"10 * removed"` 的形状在**珂莱塔**【灵萃】/【可塑晶质】（三条规则），卡提希娅【决意】是 unknown 量、景燃【命火】是跨规则的 clear/take/gain。三条都接了，样板按实测命名登记在此。

---

## 4. 有序写 / target / 读者 / 异常 / 未知：逐项证据

### 4.1 同规则 take→gain（先扣后生）

自构两行（`lc=0` 起手 = 显式零）：`e11` → `e21`，模型两档：

| 档 | ksz 台账（rule 2） | 灵萃台账（rule 2） | 灵萃行余量 | e21 伤害 |
|---|---|---|---|---|
| legacy 口径（未变异） | before 6 → after 0，removed **6** | gained **60**（= 10×6） | 60 | 31,950 |
| 变异：`take all → upTo 2` | before 6 → after **4**，removed **2** | gained **20**（= 10×2） | **20** | 31,950 |
| 变异：生成 `10*removed → 120` | before 6 → after 0，removed 6 | gained **120**（夹 120） | **120** | **57,510**（揭幕者 120 门槛打开，×1.8） |

判据：`gained == 10 × 同规则模型 removed`（20 = 10 × 2）；`resourceStateLedger` 与模型台账同源（60 / 20）；生成量跨过 120 门槛时伤害必变（31,950 → 57,510），把包改回生产件 ⇒ 逐击逐位复绿。

### 4.2 带 target 步的写点（千咲·虚无绞痕）

- 包结构：`stateWrites` 规则 **0 / 1 / 6** 三条 `role:'open'`，对应 `opens[3]`（when/gate/dur 逐字与引擎规则相同）。
- 单怪（6 链）：规则 0 落账 `before −99 → after 31`（t=1，`t+30`）；窗长 30→5 变异后 t=12 那一击 **3,824 → 2,701**（终焉的异常效应加深 30% / 千咲伤害 +40% 掉出窗），总伤 88,165.10 → 87,042.46。
- 多怪（A/B/A/B）：两个 lockOn 各自成桶 `after = 32`（t=2）/ `34`（t=4），**后写不覆盖前写**；C1 待结算仍 `[1, 0, 1]`（A 首击结算、A 第二击不结算、B 自己一次）。
- 覆盖缺口（登记）：规则 ⑥（解弦视界下队友命中）要「击败带绞痕目标 → 解弦视界 → 虚湮之线」三段前置，现有 7 张千咲 rotation 都不覆盖；行为留 B3 补轴，本批由**包校验（每条写规则必须有条目）+ 专项结构断言（三处写点一条不漏）** 守住模型认领面。

### 4.3 读者（passives）与异常（anomalies）

| 项 | 读数 |
|---|---|
| 忌炎·破阵#pas1（C5 线性读者） | `zone:'atk'`、`per:0.03`、`buffRef:'ch__5_atk_44'`；`忌炎@c6` 读数 **layers 15 / value 0.45 / active true / known true**；同轴开关两档逐击相同（本批读者**不改伤害**） |
| 忌炎·破阵值#anm1（genUnknown） | 默认轴级输入 0：`events>0`、`gained 0`、`known false`、`input{key:'jyPzGain', value:0, def:0, provided:false}`；手填 10：`gained` 与**该来源规则**（rule 7）逐条台账合计**逐位相等**、`known true` |
| 卡提希娅·决意#anm1（genUnknown） | 默认 0 ⇒ 规则 9 每条 `gained 0`（不伪造）；`input.key = ktyJdGain`、`known false` |

fail-closed 面：读者 per/zone/buffRef 与生产 `stack.buff` 不一致、条件读者（`min`）、`resources.readers` 指向不存在的 PassiveDef、`anomalies.source` 不是本资源的未知来源 —— 全部拒绝。

### 4.4 unknown / param（轴级输入，默认 0）

自构三行（`pz=0` 起手）：`a1 · a1 · e1`。

| 轴级输入 `jyPzGain` | 破阵值台账（rule 7） | e1 的「≥30」门 | 总伤 |
|---|---|---|---|
| 0（默认，未手填） | gained `[0, 0]`，after `[0, 0]` | 关（无 +20% 增伤） | 基线 |
| 15 | after `[15, 30]` | 开 | **更高**（断言 `fifteen.total > zero.total`） |
| 60 | after `[60, 60]`（上限 60 夹取，照实记账） | 开 | — |

`param` 分支：把来源改成 `{mode:'param', paramKeys:['jyPzGain']}` + 异常改 `paramMissing` ⇒ 允许接管、`anomalies[].mode='param'`；默认 0 不伪造，手填 10 ⇒ `[10, 20]`；`paramKeys:['lifeMaxPct']`（未声明）⇒ fail-closed 且数字回到 legacy。

---

## 5. 0 漂移 / 变异 / fail-closed

### 5.1 0 漂移（flag off）与逐击一致（flag on）

7 个角色 × 覆盖 rotation（共 25 条真基准轴）：总伤、逐击、逐行资源账、整份结果（除只读读数）逐位相同；flag 关闭时 `steps = 0`。

| 角色 | 覆盖轴 | steps / writes（模型落账） |
|---|---|---|
| 长离 | c0/c1/c3/c6 | lihuo **20 / 0**（规则 0,1,2） |
| 忌炎 | c6/c0/c3 | 锐意 **5 / 0**（0,1,2,4）｜破阵值 **17 / 0**（7,8,9,10）｜破阵 **9 / 0**（5,6） |
| 菲比 | c1/confess@c1/c0/c3 | gaojie **4 / 0**（2,3）｜fy **13 / 0**（4,5） |
| 景燃 | c3/c6/c0/c1 | yinYangUntil **2 / 0**（0）｜命火 **24 / 0**（4,7,8） |
| 千咲 | lockFix@c1/lockFixOff@c1/qxWin@c0 | c1FixAt **4 / 0**（9,10）｜jiaoUntil **3 / 0**（0,1） |
| 珂莱塔 | c0/c1/c3/c6 | 灵萃 **12 / 0**（2,6,7）｜ksz **8 / 0**（2,5） |
| 卡提希娅 | 基准/feng1@c6/feng4@c6 | 决意 **6 / 0**（0,9,10） |

`writes = 0` 是「未变异时连 `_set` 都不进」的结构判据 —— 比「数字相同」更强。

### 5.2 变异必变（每种形状至少一条，且都带还原复绿）

| 形状 | 变异 | 结果 |
|---|---|---|
| count（长离） | a11/a21 生成 +1→+2 | 离火更多 ⇒ 热熔增伤更高（总伤上升，`writes>0`） |
| stack（忌炎·锐意） | +1→+2 | r1 的 `multAdd 120/层` 翻倍 |
| flag（菲比·告解） | `set true → false` | 告解进不去 ⇒ r1 少 90% 倍率 |
| window（景燃·阴阳交错） | 窗 15s→1s | 后续命中吃不到 C3 攻/增伤；还原逐位复绿 |
| form+target（千咲·C1） | 销账 `-1 → 3` | 多结算一次 61,803（`Math.round(差) === 61803`） |
| ① take→gain（珂莱塔） | 扣点 `all→upTo 2` / 生成 `10→120` | 台账 20 = 10×2；生成 120 ⇒ e21 ×1.8 |
| ② 多 pilot（菲比） | fy 生成 60→30 | fy 资源账变；告解状态逐行不变、伤害一位不动、gaojie 包 `writes 0` |
| 命火（景燃） | 扣点 25→60 | 第三发重击丢掉 C2 命火倍率 ⇒ **354,988.50 → 269,656.22** |
| ③ target 窗（千咲·绞痕） | 窗 30→5 | t=12 逐击 **3,824 → 2,701**，总伤 88,165.10 → 87,042.46 |
| ⑤ unknown（忌炎·破阵值） | 轴级输入 0→15 | `res.破阵值 ≥ 30` 门翻转 ⇒ 伤害上升 |

### 5.3 fail-closed（29 例包变异 + 1 例重复 pilot 键）

格式 / 试点资源缺失 / max 不一致 / expr 偷读轴级输入 / 映射不全 / 映射错位 / 消耗方式不在子集 / 消耗量是未知量 / stack 上限表达式不一致 / gate / icd / when 不一致 / flag kind / flag 声明 max / opens.dur / refresh / 开窗写法 / scope 不一致 / 写点是未知量 / **未知输入口不一致** / **未知输入口未声明** / **异常来源不是未知量** / **读者 per 不一致** / **读者 buffRef 不存在** / **条件读者** / **readers 指哑引用** / **pilot.kind 与本体不一致** / **clear 指向 take 规则** / **target 步骤映射不全**；外加「同一角色两条同键包」⇒ 第二条整包拒绝。

每例断言：`enabled=true`（确实尝试过）、`ok=false`、`errors` 非空、该 pilot `steps=0`、总伤/逐击/资源账与 legacy 逐位相同。

---

## 6. 指定检查（按派单顺序，全部 exit 0）

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `cd ui-v2 && node --test tests/resourceModelRuntime.test.js` | 0 | **14/14**，fail 0 / skipped 0（十组断言） |
| 2 | `cd ui-v2 && npm test` | 0 | **437/437**，fail 0 / skipped 0 |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**（C743/C744 重写：13 pilot、六锚点、rest 落账 3 处、多 pilot 门槛） |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；结构契约通过 |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 347 / violations 0 |
| 9 | `git diff --check` | 0 | 无输出 |

未跑（按派单）：九闸 `verify-all`、`npm run build`、8787 字节核验、`ui-v2.zip`/`dist` 相关。

---

## 7. 改动清单

| 文件 | 内容 |
|---|---|
| `ui-v2/build/resourceModelRuntimeSource.js` | loader B2c：多 pilot（`byChr` 数组 / `migration.pilots[]`）、take 相 + rest 相双段落账（6 个锚点）、规则头 res 快照求值、target/targets 早退分支落账点、passives/anomalies 校验与读数、unknown/param 轴级输入、报告扩展（`passives[]` / `anomalies[]` / `key`/`rid`） |
| `ui-v2/build/resourceModelPackages.js` | pilot 名单 5→13（含同一角色多行）；`--write` 重新生成 |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件（69,914 B；确定性由 C744 跨进程守） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 十组断言（14 条）：0 漂移 / 逐击一致 / 五形状变异 / take→gain 有序 / 多 pilot 不串 / 命火 / target 窗 / 旧轴种子 / 29 例 fail-closed / env 回填 / 多目标分桶 / 读者异常读数 / unknown+param |
| `_scripts/test-engine.mjs` | C743（13 pilot、六锚点唯一性与顺序、take 落账早于 gain 块、rest 落账 3 处）与 C744（13 pilot / kind 矩阵 / 多 pilot 角色 ≥5 / 整包 sha256） |

未改：`data/`（16 文件一位未动）、`鸣潮伤害模拟器.html`、`_scripts/resource-model-*.mjs`、`_scripts/baseline/**`、`_scripts/fingerprint/**`。

---

## 8. 提交

显式路径提交到本克隆的 `parallel/dmg-res-runtime-b2c` 分支（未推送）：

```text
ui-v2/build/resourceModelRuntimeSource.js
ui-v2/build/resourceModelPackages.js
ui-v2/build/resourceModelPackagesData.js
ui-v2/tests/resourceModelRuntime.test.js
_scripts/test-engine.mjs
_memory/WORKLOG.md
_work/dmg-res-runtime-b2c.md（_work/ 被忽略，git add -f）
```

未使用 `git add -A`；未提交 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。

---

## 9. B3 建议

| # | 事项 | 现状 | B3 建议 |
|---:|---|---|---|
| 1 | 条件读者 / 阈值读者 | 只接 `stack.buff` 的 linear（per）；带 min/gate/onlySkills/forChr/effect 的读者一律拒绝 | 接 `conditional`（value）与 `min` 门：读数进 result 但不受益者重算；阈值读者的乘区改写用「模型表达式替换 res.x 读法」，先在 C5/C1 这类单 buff 上做 |
| 2 | 解弦视界路径（千咲规则 ⑥） | 行为未覆盖（无 rotation 走「击败 → 解弦视界 → 队友命中」） | 补一张带击败 + 千咲 6 链 + 队友命中的 rotation（或基准卡），把 ⑥ 的 anyChr 写点纳入 0 漂移集 |
| 3 | 同规则多取（`take` 两个以上试点键） | `env.removed` 按「最后一键胜」的口径（引擎语义），模型侧同口径 | 如出现多键 take 依赖，改成按 key 的 `removed` 表（模型已按 key 记账，只差回填口径） |
| 4 | 未知量的「手填 vs 默认」区分 | `provided = val !== def`，显式填 0 与未填不可区分 | 给 `AxisIn` 加 `provided(key)`（`FEATURES.axisIn` 有键即手填），异常视图改读它 |
| 5 | 多 pilot 的投影粒度 | 一资源一包（13 个包），整包传参时按内联名单展开成多 pilot | 投影改 `migration.pilots[]` 单包多资源，减少内联体积；同时把 `passives/anomalies` 提到角色级（不再按资源切） |
| 6 | 读者读数的时间口径 | 读「最近一次落账时刻」的实时层数（`_liveN`） | 若 UI 要「逐行读数」，把读数挂到 `resourceStateLedger` 行上（同一份状态，不建第二本账） |
| 7 | 正式切换 | flag 仍默认关闭，读数只进 `result.resourceModelRuntime` | 切换前把 flag 做成可审计设置项并纳入指纹；先跑一批「flag on 全库 0 漂移」做准入 |
| 8 | 覆盖缺口登记 | 千咲 ⑥、菲比 fy 的伤害面（fy 不进乘区，变异只动资源账） | 报告与 112 号待裁表登记；不要用「无伤害变化」当作「没生效」 |