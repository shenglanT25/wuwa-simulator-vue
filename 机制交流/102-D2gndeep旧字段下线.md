# 102 · D2：`gndeep`（旧字段「光噪加深」）下线

> 依据：`机制交流\97-待拍板决策清单.md` 的 **D2**（建议「做，但单独一批 + 先证 0 差异」）。
> 性质：**等价整理（0 数字变化）**。这是 97 号清单里唯一「直接踩在 赞菲光 2,392,877 上」的一项，
> 所以按用户要求做了**等价三件套自证**（指纹逐字节 / 862 张基准卡 / 两条预设基线）。
> 版本：v426 → **v427**（2026-11-20）。

---

## 0. 一句话结论

`gndeep` 是早期的一个**旧乘区名**，语义 = 「只对「技能本身是光噪效应」的命中生效的加深」；
v427 把它从**数据 / 乘区词表 / 引擎两张 switch / 审计白名单 / 展示映射 / 生成器**里全部删掉，
三条旧数据改写成新写法 `zone:"effectdeep" + effect:"光噪效应"`。
**等价三件套全部实测通过，一位数字没动**：

| 自证项 | 结果 |
|---|---|
| ① 指纹逐字节（`migrate-fingerprint.mjs --rows`，改前存档 vs 改后） | **3120 行文本逐字节相同**（SHA256 `8E1562AF…558B1`），命中 **2928 行 / 差异 0** |
| ② 862 张基准卡（`baseline-run.mjs`） | **862/862 通过**，权威漂移 0 / 未核漂移 0 / **零重锁**（只有 1 张 exempt 卡的 id 文本改了，不比对数值） |
| ③ 两条预设基线（测试 C5） | 今折守 **1,091,342** ｜ 赞菲光 **2,392,877** —— **一位不动** |

---

## 1. `gndeep` 到底是什么

| 项 | 内容 |
|---|---|
| 名字 | `gndeep`（代码里的乘区名；界面旧图例显示为「光噪加深」，另有一处错写成「普攻/重击加深」） |
| 语义 | **只对「本次命中本身带光噪效应」的技能生效的一层加深**（引擎判 `sd.effect === "光噪效应"`），加进 `deepMult` |
| 当年为什么有它 | 光噪加深最先只有赞妮/菲比这几条，先做成一个专用乘区；后来「效应加深」做成通用写法（`effectdeep` + 写死效应名，按效应名分桶、霜渐/霜冻/聚爆/风蚀/电磁都用它），于是 `gndeep` 变成它的**特例写法** |
| 原文依据（这 3 条数据） | 菲比 延奏【倾听之心·默祷】「使目标受到的光噪效应伤害**加深 100%**，持续 30 秒」；菲比 2 链「光噪效应伤害加深**额外提升 120%**」；赞妮（斩棘·集中压制）「光噪**加深 20%**，持续 14 秒」 |
| 为什么必须单独一批 | 赞妮和菲比**都在预设队「赞菲光」里**，而且光噪加深乘的是**直伤** → 只要有一点不等价，2,392,877 立刻动 |

**两条写法的对照**（这就是全部差别）：

```
旧：zone:"gndeep",  value:0.20            // 只有「命中本身是光噪效应」才进 deepMult
新：zone:"effectdeep", effect:"光噪效应", value:0.20   // 按效应名分桶，命中该效应才进 deepMult
```

---

## 2. 改前：还有哪些地方在读它（逐处清单）

grep 全库（含 `鸣潮伤害模拟器.html` 与 `data\*`）改前共 **22 处引擎 + 6 处数据 + 3 处验收脚本 + 2 处生成物**：

| # | 位置（改前行号） | 它是干什么的 | 处理 |
|---|---|---|---|
| 1 | `data\增益-BUFFS.js:8` `zan_deep` | 赞妮斩棘 光噪加深 20%/14s | 改 `effectdeep` + `effect:"光噪效应"` |
| 2 | `data\增益-BUFFS.js:17` `fei_deep` | 菲比延奏 光噪加深 100%/30s（team） | 同上 |
| 3 | `data\增益-BUFFS.js:50` `fei_c2_deep` | 菲比 2 链 额外 +120%/30s（team） | 同上 |
| 4 | `data\机制-状态.js:1486` | `DATA_STATES.菲比.chainRefs` 里 `zone:"gndeep"`（契约：条目 zone 必须与声明一致） | 同步改成 `effectdeep` |
| 5 | `data\枚举-乘区.js:26` | 乘区词表 `DATA_ZONES.add` 的 `"gndeep"` | 删除（add 23 → **22**） |
| 6 | `html:5350` | `hit()` 的累加器 `let … gndeep = 0, …` | 删除该变量 |
| 7 | `html:5432` | buff 循环 `case "gndeep": gndeep += b.value` | 删除该 case |
| 8 | `html:5549` | 声明加算侧 `case "gndeep": gndeep += _mv`（`Mech.hitAdds` 通路） | 删除该 case |
| 9 | `html:5677` | `if (sdEffect === "光噪效应" \|\| sdEffect === "光噪") effectDeep += gndeep` | 整行删除（这就是旧字段**唯一**的结算点） |
| 10 | `html:2772` | `_pushTop("gndeep", reso.gndeep)`（武器谐振「gndeep=…」通路，数据 0 条） | 删除（谐振请用 `deep=` 或 `eff[i]={z:effectdeep,…}`） |
| 11 | `html:10899` | `effBoostOf()`：`zone==="gndeep" && effectName==="光噪效应" → deep +=`（**效应伤害**那条通路） | 删除该行（`effectdeep` 分支已在上一行，判据相同） |
| 12 | `html:11575` | 面板来源表 `if (reso.gndeep) wrow.deep += …` | 删除 |
| 13 | `html:11613` | 面板来源表 `case "deep": case "gndeep": row.deep +=` | 改成 `case "deep": case "effectdeep":`（见 §5 的可见变化） |
| 14 | `html:9413` | 轴行诊断 `ZONE_LABEL`（「gndeep → 普攻/重击加深」—— 这条标签本来就写错） | 删除该项 |
| 15 | `html:11042` | 武器谐振界面 `ZONE_N`（「gndeep → 光噪加深」） | 删除该项 |
| 16 | `html:11896/11897` | 时间轴色带 `zoneColor` / `zoneLabel`（「光噪加深」图例） | 删除该项 |
| 17 | `html:12642` | 谐振输入提示 `RESO_HINT`（「gndeep 整体加深%」） | 改成 `deep 整体加深%` + 补一句效应加深写法 |
| 18 | `html:2638 / 2754 / 5334 / 5345 / 5491 / 5600 / 5671 / 5673 / 10882` | 9 处**注释**（含一条「4C 光噪加深并入 gndeep」的陈旧注释） | 改成历史说明 / 删除陈旧注释 |
| 19 | `_scripts\audit-duplicates.mjs:61` | ⑥ 段「引擎能处理的 zone」白名单 | 删除 `"gndeep"`（**留着就等于再写回也放行**） |
| 20 | `_scripts\baseline-gen.mjs:283` + `_scripts\baseline\cards\赞妮.json` | 那张 exempt 卡 `unit/赞妮/z13/gndeep+0.20` | id 改 `effectdeep+0.20`，reason 按实测重写（见 §5） |
| 21 | `_scripts\test-engine.mjs:10915/11007` | C335 断言两张表计数（23/29/32） | 改 22/28/**31** |

---

## 3. 为什么「必然是 0 差异」（不是靠运气）

三条独立通路，逐条证：

**① 触发条件等价**
- 旧：`if (sdEffect) { … if (sdEffect === "光噪效应" || sdEffect === "光噪") effectDeep += gndeep; }`
- 新：`elemAcc.effectdeep[sdEffect]`，只有 `effect:"光噪效应"` 的条目会进 `effectdeep["光噪效应"]` 桶 → 同一个 `sdEffect` 才取到。
- 关键前提（本批实测）：全库 **0 条**技能写短名 `"光噪"`（`data\角色-技能.js` 里 `"effect":"光噪"` 0 条、`"gn":` 0 条），所以旧的「`"光噪"` 短名」那一支**今天没有任何输入**；带 `effect` 的技能一共 7 条 —— 赞妮 `延1/e11/z11/z12/z13/z15` 全是 `"光噪效应"`，另 1 条是卡提希娅 `空01` 的 `"风蚀效应"`（与本题无关）。

**② 求和顺序等价（连浮点位都不差）**
- 旧：`effectDeep = (elemAcc.effectdeep[sdEffect] || 0) + gndeep`；而 `effectdeep["光噪效应"]` 在改前是 **0**（那 3 条是唯一的「光噪加深」数据）→ `0 + Σ` 与 `Σ` 逐位相同。
- 新：`effectDeep = elemAcc.effectdeep["光噪效应"]` = 同一次 buff 循环、同一顺序的 `Σ`。
- 所以指纹是**逐字节**相同（不是「在 1e-9 容差内」）：`--rows` 输出 3120 行、SHA256 `8E1562AFD75C4B9EA179A808CBFF82FFBCF3FB0D88A0D436385F79B9B6E558B1`，改前/改后**同一个哈希**。

**③ 效应伤害通路等价**（`effBoostOf`，KPI 的 `effTotal` 走这条）
- 旧：`b.zone === "gndeep" && effectName === "光噪效应"` → `deep += b.value`
- 新：`b.zone === "effectdeep" && _names.indexOf(b.effect) >= 0`，其中 `_names = [effectName]`、`b.effect = "光噪效应"` → **判据完全相同**。

**④ 非效应技能不受影响**：旧 `gndeep` 只在 `if (sdEffect)` 分支里并入；新写法同理（`sdEffect` 为空时两条都不读）。

---

## 4. 等价三件套 · 实测记录

```
① 指纹（node _scripts\migrate-fingerprint.mjs --rows）
   改前存档：_backup\v427-gndeep下线\pre\fp-pre-rows.txt      （3120 行）
   改后     ：_backup\v427-gndeep下线\fp-post-final-rows.txt （3120 行）
   Compare-Object → 差异 0 行；两文件 SHA256 均为 8E1562AFD75C4B9EA179A808CBFF82FFBCF3FB0D88A0D436385F79B9B6E558B1
   工具自报：合计 2928 行命中（阈值 |Δ| < 1e-9）｜差异 0 行｜退出码 0

② 基准卡（node _scripts\baseline-run.mjs）
   汇总：862/862 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条
   结论：✓ 全绿（退出码 0）      ← 零重锁，manifest 一字未改

③ 两条预设基线（测试 C5）
   PASS C5  KPI plan_jin    = 1091342   实际 1091342
   PASS C5  KPI plan_zanfei = 2392877   实际 2392877
```

---

## 5. 唯一可见的变化（都不是数字，逐个交代）

| 变化 | 位置 | 说明 |
|---|---|---|
| **面板「加深」列对另外 5 个角色开始显示效应加深** | `html:11613`（`buildCalcSheet` 的来源表） | 这张表最后一列 `deep` 参与「本命伤得分」展示（Excel N「效应/本命加深口径」）。旧字段下线后由 `effectdeep` 接管同一语义：**赞菲光队 0 变化**（`fei_deep` 1.00 + `zan_deep` 0.20 + `shou_deep` 0.15，值与求和顺序都不变），但洛瑟菈/千咲/夏空/达妮娅/绯雪 的「效应加深」条目以前在这张**只做展示**的表里不显示、现在显示（0.80+0.60 / 0.30+0.40 / 1.00 / 0.60 / 0.30~0.60）。这 5 人都不在今折守/赞菲光里；这是展示表，不进 KPI、不进基准卡、无任何测试断言它 |
| 谐振文本里的 `gndeep=…` | `html:2772`、`RESO_HINT` | 旧写法不再被识别（数据侧 **0 条**用过）。要写「光噪加深」请用 `deep=0.2`（全伤加深）或 `eff[0]={z:effectdeep, v:0.2, k:光噪效应}`（只对光噪效应）。★ 旧存档里若手填过 `gndeep=` 会**静默忽略** —— 这是旧字段下线的固有代价，登记在此 |
| 图例 / 诊断少一项 | `zoneLabel` / `ZONE_N` / `ZONE_LABEL` | 少「光噪加深」一项（`ZONE_LABEL` 那条本来就错写成「普攻/重击加深」，一并消失） |
| exempt 卡 id 改名 | `unit/赞妮/z13/gndeep+0.20` → `…/effectdeep+0.20` | 按实测重写 reason：unit 注入卡只写 `{zone, value}`、**不带 `effect` 名** → 落空桶 → ×1.000（实测），加深维度由 `deep+0.1` 那张卡（实测 ×1.100）覆盖；两张卡都不比对数值（exempt） |

**这三项都不影响任何 KPI / 基线 / 卡**（指纹与基线实测已证）。

---

## 6. 隐藏读点排查（grep 全库，含 `鸣潮伤害模拟器.html` 与 `data\*`）

改后全库剩下的 `gndeep` 字串只有三类，**都不是读取点**：

| 类别 | 位置 | 判断 |
|---|---|---|
| 历史说明注释 | `data\增益-BUFFS.js:8-9`、`data\枚举-乘区.js:26/53`、`html:2772/5492/5674/10884/11614`、`_scripts\audit-duplicates.mjs:61-62`、`test-engine.mjs` 若干 | 注释，执行代码里 0 处（`case "gndeep"` 实测 **0 处**，C404 守） |
| id 命名遗留 | `ls_c2_gndeep` / `ls_yy_gndeep`（洛瑟菈） | 它们的 `zone` **本来就是 `effectdeep`**，只是 id 里带旧名字。**不改 id**：id 会进指纹的 `buffIds` 列与基准卡，改名 = 让等价证明失真；留作历史命名 |
| 历史产物（无读者） | `_backup\*`、`_export\鸣潮伤害计算器-手机版.html`（旧构建）、`_scripts\_inline.js`（`_extract.mjs` 的一次性抽取，无 import）、`_scripts\afyg\debug3.mjs`/`parity.mjs`（一次性分析脚本）、`_scripts\_buff_check.mjs`（引用的是早已删除的 `fei_wp_gndeep`） | 都不在验收链上，按 AGENTS「历史产物不改」处理 |

另外两项**顺带核过、确认无输入**（不是漏改）：
- `sd.gn`（旧「光噪」短名标记）：`loadSkillsFor()` 的白名单拷贝**从来不拷 `gn`** → 运行时 `sd.gn` 恒 `undefined`，且数据 0 条 → `sdEffect` 的 `"光噪"` 分支本来就是死代码。本批**未动**（不属于 D2 范围），登记为后续可清项。
- 武器谐振 `reso.gndeep`：全库数据 0 条（含 `data\方案-配装.js` 的 11 个角色谐振文本）。

---

## 7. 验收数字（全套复跑）

| 项 | 结果 |
|---|---|
| `test-engine.mjs` | **407 项全绿**（406 → 407，**+C404**；同时把 C335 的计数期望 23/29/32 改成 22/28/31） |
| `schema-check.mjs` | **S0~S5 硬错误 0**（W：S3 74 / S4 1 / S5 0，未新增）；词表行改为 `add 22 ｜ buff 28 ｜ 旁路 3 ｜ 可用 31` |
| `audit-duplicates.mjs` | **⑥ = 0（zone 未被引擎处理）｜⑦ = 0（死引用）** |
| `baseline-run.mjs` | **862/862**，零重锁 |
| `audit-role-branches.mjs --strict` | **退出码 0**（B1~B4 = 0，N1/N2 = 0） |
| `audit-scale-basis.mjs` | 退出码 0（全部对上） |
| `audit-coverage.mjs` | 27 号重生成：60 角色 / 1347 技能 / BUFFS 490 / 分级 A1·B13·C11·D35（不变） |
| 两条基线 | **1,091,342 ｜ 2,392,877** 一位不动 |

**新增 C404 守四件事**（都带反向自证）：
① 数据里 `zone:"gndeep"` 条目 0 条、三条原条目 = `effectdeep + effect:"光噪效应"`、值仍 0.20/1.00/1.20；
② 词表三张表都不含 `gndeep`，计数 22/28/31；
③ 引擎源码 `case "gndeep"` **0 处**（只数执行代码、注释不计）；
④ 行为：赞妮 z13（`effect:"光噪效应"`）注入「效应加深 +0.2」→ **×1.200000**、注入 `deep +0.2` → ×1.200000、
注入【旧字段】`gndeep +0.2` → **×1.000000**（写回也不生效 = 不许绕过）；
反向自证：把 `zan_deep` 的 zone 临时改回 `"gndeep"` → 检查器立刻报 `["zan_deep"]`，还原 → `[]`。

---

## 8. 本批纪律（接 D127~D130，编号 D131/D132）

| 编号 | 纪律 |
|---|---|
| **D131** | **删一个乘区名 = 六处一起走**：`data`（条目）+ 乘区词表（`DATA_ZONES` 三张表）+ 引擎两张 switch + **审计白名单（`audit-duplicates` 的 `HANDLED`）** + 展示映射（图例/诊断/面板来源表/谐振提示）+ 生成器与卡。只删引擎不删白名单 = 「写回旧写法仍静默放行」，等于没下线 |
| **D132** | **展示层的乘区映射也是「读者」，删旧写法时必须显式决定它跟不跟**：`buildCalcSheet` 的 `deep` 列、轴行诊断、谐振图例都属于「不进 KPI 但用户能看见」的通路。默认做法是**跟随新写法**（本例 `case "deep": case "effectdeep":`），并把不可逆的边界写进报告 —— 而不是「反正它不算数」 |

---

## 9. 备份 / 提交 / 交付

| 项 | 位置 |
|---|---|
| 备份（改前） | `C:\002START\鸣潮伤害模拟器2\_backup\v427-gndeep下线\pre\`（`鸣潮伤害模拟器.html` + `data\*` 全量 + `audit-duplicates.mjs`/`baseline-gen.mjs`/`test-engine.mjs`/`赞妮.json` + `fp-pre-rows.txt`） |
| 指纹存档 | 同上 `fp-pre-rows.txt`（改前）与 `_backup\v427-gndeep下线\fp-post-final-rows.txt`（改后），SHA256 相同 |
| 探针 | `.jxai\tmp\b427\p1.mjs`（列全库带 `effect`/`gn` 的技能）、`.jxai\tmp\b427\probe-unit.mjs`（注入比值实测） |
| 交付包 | `node _scripts\pack.mjs` → `鸣潮伤害计算器-v427-20261120.zip` |
