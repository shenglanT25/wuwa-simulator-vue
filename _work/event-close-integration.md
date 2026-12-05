# 事件体系收尾集成 —— C681（switchTarget）+ C682（down）+ C679（穗穗治疗事件）+ C680（模态技能筛选）逐层合入 ＋ 全量重生成 ＋ 两档验收

> **派单**：数字助理 2026-12-05 23:57（**事件体系收尾唯一集成会话**）。
> **主库起点**：`2e323095`（`docs(ui-v2): final event offline build`）。四路克隆 `C:\002START\ww-parallel\lane-{switchtarget,down,suisui,modeui}` 分支 `parallel/{switchtarget,down,suisui,modeui}`，**共同基点同为 `2e323095`**（逐个 `merge-base HEAD 2e32309` 核实）。
> **口径**：只 `git fetch` ＋ **逐层 cherry-pick**（switchtarget → down → suisui → modeui），每层先跑 `test-engine` / `baseline-run` / `schema-check` / `phase-fields` / `migrate-fingerprint`；冲突按语义解；集成后全量重生成 + 指纹归因；`verify-all --tag evclose-final --vs-archive <新档>`；受限令牌档串行四闸 + 受测件哈希；回写 AGENTS / MEMORY / WORKLOG / 112 §7.145 / 98 §54。
> **不做**：不构建 `ui-v2/dist`、不动 `_export/` 与 `ui-v2.zip`、仓库无远程**未推送**、**C 编号一字未改**（本会话不新增 C）。**J-131 只登记不实现**。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| **四路合入** | `c873f8a`(C681) → `7bc39b9`(C682) → `066749f`+`58bc9e7`(C679) → `4e8626c`+`004f49e`+`2995d31`(C680) → **`527df30`（终态全量重生成）** |
| **事件体系合并结果** | `EVENT_KINDS` 由**五类 → 七类**：`damaged / revive / fieldEnter / modeSwitch / lockOn / **switchTarget** / **down**`；原版行模板、`schema-check` 的 `EV_KINDS` / `write` 白名单 / `targetClear` 档位、`phase-fields` 两档（`switchTarget/pre`、`down/pre` → **24 档位**）、Vue `EVENT_TYPES`、`ui-v2/README.md` 逐处同源 |
| **逐层五闸** | L1 **675** / **1217/1217**（闸0 391）/ **H=0 W73** / **447 rules·23 档位·踩点 0** / **4229·差 0**｜L2 **676** / **1217/1217** / **H=0 W73** / **450·24·0** / **4229·0**｜L3 **677** / **1219/1219**（闸0 **393**）/ **H=0 W73** / **452·24·0**（通用块 14/7 块）/ **4229·0**｜L4 **678** / **1219/1219** / **H=0 W73** / **452·24·0** / **4229·0** |
| **重生成** | 60 / 296 / 181 / 288 / **393 轴**；**61 文件 +253 −253 = 60 卡仅戳记 + manifest**；**60 卡去戳记 0 内容差异**；**393 张轴卡逐字节不变**；`relock.oldValues` **0 条**（本批无数值变动）；`manual-checklist` 仅头信息（生成时间 / 引擎哈希） |
| **四条 KPI** | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动** |
| **新卡** | `rotation/穗穗@c0.ssCsOn` **48,235**（2 命中 / 2 事件）↔ `ssCsOff` **47,726**（2 命中 / 1 事件）；轴卡 391 → **393** |
| **指纹归因（vs `evlast` 236 段 / 4229 行 / 27 事件）** | **差异 0 / 登记 0 / 未登记 0 / 硬失败 0** ⇒ **条件不达**（三条独立证据见 §6）；新档 `_backup\evclose\post\fp-archive-evclose.json`（tag **`evclose`**、git `2995d31`、**60 角色 / 236 段 / 4229 行 / 事件 27**，2,734,918 B），**自比差 0 / 硬失败 0** |
| **九闸** | `verify-all --tag evclose-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 59.7s**（baseline **1219/1219**·闸0 ✓·闸2 19/19｜test-engine **678**｜schema **H=0 W73**｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9） |
| **ui-v2** | 定向 **13/13**（`modeSkillFilter` 5 + `axisEvent` 6 + `axisEventDown` 2）；**全量 102/102 · 0 失败 · 0 跳过**（36.4s，外部 Wiki JSON 只读提供） |
| **登记 / 边界** | **J-131 只登记不实现**（`down` 与 `enter` 的执行点先后）；`DATA_APPROX` **+0 / −0**（仍 **28 / wired 13**）；边界见 §10 |

---

## 1. 逐层合入（提交表）

| 层 | 提交 | 内容 | 体量 | 冲突 |
|---|---|---|---|---|
| 认领 | `3591d03` | WORKLOG 认领行 | 1 文件 | — |
| **L1** | **`c873f8a`** | **C681** 第六类轴级事件 `switchTarget`（`Mon.switchTo`/`noteClear`、`_fireEvent` 三步、`evFromTarget`、原版行模板、schema/phase、Vue 事件编辑器、C681 七组） | 11 文件 **+486 −19** | **1 处**（WORKLOG） |
| **L2** | **`7bc39b9`** | **C682** 第七类轴行事件 `down`（引擎只多认类型名；清宵 `res.downed` + 三条事件规则 + 三道门改读；schema/phase/Vue；C682 七组） | 12 文件 **+548 −42**（含本会话补 `ui-v2/README.md` 的 `down`） | **7 文件 / 14 块** |
| **L3** | **`066749f`** + `58bc9e7`(docs) | **C679** 穗穗【润物】/【春生】：`fieldEnter` 事件消费者 + 数据侧治疗事件源（`_healRecord`/`_healSetWindows`/`_healFired`、`suisui_cs` 通用块、schema S5 + phase `heal`、2 张成对轴、C679 六组） | 11 文件 **+1399 −60** ＋ docs 5 文件 +221 −3 | **4 块**（feature）＋ **2 处**（docs） |
| **L4** | **`4e8626c`** + `004f49e`(fix) + `2995d31`(docs) | **C680** Vue 技能下拉模态筛选 + 轴行模态标签（`modeTimeline.js`、桌面/手机/底栏/store 四处接上、C680 五组） | 13 文件 **+471 −22** ＋ fix 1 文件 +5 −3 ＋ docs 3 文件 +7 −1 | **3 处**（feature）＋ **1 处**（docs） |
| 重生成 | **`527df30`** | 集成终态全量重生成 | 61 文件 **+253 −253** | — |
| docs | **`7efa322`** | 集成回执（AGENTS / MEMORY / WORKLOG / 112 §7.145 / 98 §54 / 报告 / `manual-checklist` 头信息） | 7 文件 | — |

> L3 的 `58bc9e7`、L4 的 `1db2624`（docs）逐笔合入：`215f645` / `1db2624` 本身只含文档（98/112/MEMORY/WORKLOG/报告），实际实现分别在前一笔 `f8c112c` / `a9924a7` ⇒ 按「两笔全合」处理（与 ls2 同类先例一致）。

---

## 2. 冲突与语义解（逐处）

### 2.1 L1（C681）—— 1 处

| 文件 | 冲突 | 解法 |
|---|---|---|
| `_memory/WORKLOG.md` | 认领行 vs lane 结案行 | **两行全留**（认领在上、lane 在下） |

### 2.2 L2（C682）—— 7 文件 / 14 块

| 文件 | 块数 | 解法（语义） |
|---|---|---|
| `鸣潮伤害模拟器.html` | 3 | ① 轴行形状注释的枚举 → 七类（含 `switchTarget` 与 `down`）；② `EVENT_KINDS` → 七键（`switchTarget` 在 `down` 前）；③ `EVENT_KIND_META` → **两条都留**（`switchTarget` + `down`） |
| `_scripts/phase-fields.mjs` | 3 | `PHASE_READS` 两档都留（各带出处注释）；`WHEN_SUBKEY_ONLY` 合并为 7 项；短名映射合并为 `swTgt` + `down` |
| `_scripts/schema-check.mjs` | 3 | `EV_KINDS` 七项；`_eventWrite` 名单七项（两条注释都留）；`write.targetClear` 档位名单七项（消息文案「六类」→「七类」） |
| `_scripts/test-engine.mjs` | 2 | ① **C666 ①「逐字全等」断言跟到七类**（排序名单独 `down`，仍全等：多一个/少一个/拼错都红）；② 尾块 **C681 → C682** 拼接（`const failed` 只一份） |
| `ui-v2/src/rotation/axisEvent.js` | 1 | `EVENT_TYPES` 两条都留（`switchTarget` 第六、`down` 第七），注释编号同步 |
| `_memory/MEMORY.md` / `WORKLOG.md` | 2 | 条目全留（lane 结案行 + 集成认领行） |

**语义增量（不止删标记）**：C681 的 `shapeOk681` 排序名单补 `down`；C682 的 `shapeOk` 名单补 `switchTarget`（顺序 = 引擎插入序）；`ui-v2/README.md` 的事件类型清单补 `down`（lane-down 未改该文件）。

### 2.3 L3（C679）—— 4 块 + docs 2 处

| 文件 | 冲突 | 解法 |
|---|---|---|
| `_scripts/test-engine.mjs` | 尾块 C681/C682 vs C679 | **按序拼接 C681 → C682 → C679** |
| `鸣潮伤害模拟器.html` | `Mech.eventStep(...)` 的 hooks 对象 | **两行都留**（`targetSwitch: _tsw,` ＋ `healLog: _healQ,`）—— 同一对象字面量的两个独立 hook，互不替代 |
| `_memory/{MEMORY,WORKLOG}.md`（feature 与 docs 两轮） | 相邻条目 | 条目全留 |

**语义增量**：`schema-check` 里 `heal` 的硬规则判据用的是 `EV_KINDS.indexOf(on) < 0`（七类合并后**自动**覆盖 `switchTarget`/`down`），但**消息文案**原写「治疗事件只开放给五类轴级事件」⇒ 改成「**轴级事件档**（七类逐项点名）」，C679 的两处源码锚（`srcOk679` 与 `n679` 文案）同步改成稳定串「治疗事件只开放给轴级事件档」——**判据未放宽**（仍是「非事件档即硬错」）。

### 2.4 L4（C680）—— 3 处 + docs 1 处

| 文件 | 解法 |
|---|---|
| `_scripts/test-engine.mjs` | 尾块 **C679 → C680** 拼接 |
| `_memory/{MEMORY,WORKLOG}.md` | 条目全留（MEMORY 含 modeui 的「开工 + 结案」两条都保留） |

**语义增量（判据不放宽）**：`ui-v2/tests/axisEventDown.test.js` 的两处「逐字全等」名单（运行时 `Object.keys(EVENT_TYPES)` 与生产件 `EVENT_KINDS` 源码锚）由六类扩到**七类**（`switchTarget` 插在 `down` 之前）——合并 C681 后六类名单必然红，这是**枚举变长**，不是放宽；单独提交 `004f49e` 留痕。

---

## 3. 「事件体系七类」合并后的同源清单

| 出处 | 合并后 |
|---|---|
| 引擎 `EVENT_KINDS` | `{ damaged, revive, fieldEnter, modeSwitch, lockOn, switchTarget, down }` |
| 引擎 `EVENT_KIND_META`（原版行模板） | 七条（`switchTarget`=「切目标」、`down`=「失去意识」） |
| `schema-check` `EV_KINDS` | 七项（轴行 `switchTarget` 缺 `target` = 硬错；`switchTarget` 带 `hpAfter` = 警告） |
| `schema-check` 事件 `write` 白名单 / `targetClear` | 七类同一份判据（`_eventWrite`），**不另开白名单** |
| `phase-fields` | `switchTarget/pre`（第 23 档）+ `down/pre`（第 24 档），字段表与其余五档**同一份 `EVENT_READS`**（`heal` 已并入）→ **24 档位 / 44 字段** |
| `ui-v2` `EVENT_TYPES` | 七项（编辑器下拉、行摘要、轴卡/方案导入导出、`normalizeEventRow` 全链自动覆盖） |
| `ui-v2/README.md` | 事件类型清单七项 + 模态筛选说明 |

---

## 4. 逐层五闸（原始读数）

| 层 | `test-engine` | `baseline-run` | `schema-check` | `phase-fields` | `migrate-fingerprint`（内部等价 / 对 pre 档） |
|---|---|---|---|---|---|
| L1 | **675**（+C681 七组）/ exit 0 | **1217/1217 · 漂移 0/0 · exempt 1**；闸0 `60 角色卡 / 391 轴卡（预设 4） / 296 / 181 / 288 / 1`；闸1b 三处逐字；闸2 19/19 | **H=0 · W73（S3 72 / S4 1）** | **447 rules（通用块 12 / 6 块）· 23 档位 · 43 字段 · 踩点 0** | **4229 行 · 差异 0**（内部 legacy on/off 等价） |
| L2 | **676**（+C682 七组） | **1217/1217 · 0/0 · 1**（闸0 `60/391/296/181/288/1`、闸1b 逐字、闸2 19/19） | **H=0 · W73** | **450 · 24 档位 · 43 字段 · 踩点 0** | **4229 · 0** |
| L3 | **677**（+C679 六组） | **1219/1219 · 0/0 · 1**（闸0 `60/**393**/296/181/288/1`、闸1b 逐字、闸2 19/19） | **H=0 · W73** | **452（通用块 **14** / **7 块**）· 24 · **44** · 踩点 0** | **4229 · 0**（另对主库 `evlast` 档 236 段/4229 行/27 事件 = 差 0） |
| L4 | **678**（+C680 五组） | **1219/1219 · 0/0 · 1**（同上） | **H=0 · W73** | **452 · 24 · 44 · 踩点 0** | **4229 · 0** |

日志：`.jxai\tmp\evclose\logs\L{1,2,3,4}-{te,base,schema,phase,fp}.txt`；`ui-v2` 全量 `.jxai\tmp\evclose\logs\L4-ui-full.txt`。

> 每层 `migrate-fingerprint` 不带 `--vs-archive` 时比的是「同一棵树 legacy on vs off」——**逐位等价**是本项目「声明是唯一实现」的常驻自证；对历史存档的比对在 §6 统一做（集成终态一次成型）。

---

## 5. 全量重生成

| 项 | 结果 |
|---|---|
| 命令 | `node _scripts\baseline-gen.mjs --relock=verified --reason="evclose 事件体系收尾集成…（无机制数值变动，仅引擎戳记）"` |
| 总数 | **60 角色卡 / 296 单技能 / 181 对比 / 288 注入 / 393 轴**（manifest 同口径） |
| 变化面 | **61 文件 +253 −253**：60 张角色卡（**仅 `generatedAt` / `engine`**）＋ `manifest.json`（引擎 git/sha + 各卡 sha256） |
| 去戳记 | **60 卡 0 内容差异**（逐个 JSON 去 `generatedAt`/`engine` 后与 HEAD 深比） |
| 轴卡 | **393 张逐字节不变**（本批唯一新增的 2 张随 C679 在 L3 已入库） |
| 重锁 | `relock.oldValues` **0 条**（无数值变动，回退再生成只会把戳记退回去 ⇒ 按「不先回退」处理，与 ev-final / cons-final 同先例） |
| checklist | 仅头信息（生成时间 / 引擎哈希）随重生成刷新；**受测件内容未变** |
| KPI | **四条一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131） |

---

## 6. 指纹归因（vs `evlast` 档）

**新档**：`_backup\evclose\post\fp-archive-evclose.json`（`ww-fp-archive/1` ｜ tag **`evclose`** ｜ git **`2995d31`** ｜ **60 角色 / 236 段轴 / 4229 行 / 事件 27** ｜ 2,734,918 B）。
**对照**：`_backup\evlast\post\fp-archive-evlast.json`（tag `evlast`、git `476e508`、同上 236 段 / 4229 行 / 事件 27）。

| 判据 | 读数 |
|---|---|
| `migrate-fingerprint --vs-archive evlast` | **`60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0`** |
| 自比 `--vs-archive evclose`（九闸内 `vs-archive`） | **差异 0** |

**0 差异的性质 = 条件不达（D396），不是「机制已被指纹证明无害」**。三条独立证据：

1. **指纹轴的事件类型不含本批新增两类**：236 段里带事件的只有 2 段 —— 丹瑾 `evcovLong`（15 条：`damaged`/`revive`/`lockOn`）与洛瑟菈 `lsModeLong`（12 条：`modeSwitch`），**没有 `switchTarget`、没有 `down`**。
2. **数据侧没有轴行消费者**：`data\` 全库 `event:"switchTarget"` **0 处**、`event:"down"` 的 3 处**全在注释/字段说明**（`机制-状态.js:553/732/7919`）、`data\方案-预设.js` 的 `event:` **0 处**；`heal` 的 2 处只出现在 C679 的 `suisui_cs` 通用块（触发链 = `fieldEnter` + 持有润物，指纹轴没有该形状）。
3. **新卡不进指纹**：`ssCsOn/ssCsOff` 只在 `baseline-run`（393 轴），`migrate-fingerprint` 的段定义是**固定 60 角色的链轴**、不读基准卡文件。

**守门（三层，替代不了 0 差异但能抓住改坏）**：
- **C681**（7 组，含 4 条 fail-closed + 2 发反向）——文件级摘 `Mon.switchTo` ⇒ 整臂退化成「没有这条事件」；
- **C682**（7 组，含三臂内存反向）——摘 `on:"down"` ⇒ `C638` + `C682` 红；摘类型名 ⇒ `C666` + `C682` 红；
- **C679**（6 组，含四发反向）——摘 `fieldEnter` 规则 / 摘 `hpPct` 门 / 摘 `chainMul` / 钉 `trigByHeal=false`，逐位还原；`ssCsOn` ↔ `ssCsOff` 成对轴（差 **+509.111**，只落在 1 条命中行）；
- **C680**（5 组，含现场删规则反向 + 数据锚 + 源码锚）。

---

## 7. 九闸（`verify-all --tag evclose-final`）

```
[PASS] fingerprint          4229 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1219/1219 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          678 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 73（S3 72 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜耗时 59.7s
```

明细：`_work\verify\evclose-final\*.log`；`test-engine@sandbox` 由 §8 的受限令牌档子会话承担（**不是跳过**：四闸在受限档真跑）。

**交付 HEAD `7efa322` 复跑**（`--tag evclose-final-head`，同一存档）⇒ **9 通过 / 0 失败 / 0 跳过 · 59.9s**，逐项读数逐字相同（该提交只含文档与生成件头信息，受测件 0 变动；`manual-checklist` 重写后逐字节同一，工作区跑前=跑后）。

**末位 docs** 之后不再改受测件：`git diff --name-only 7efa322..<末位>` 只出 Markdown（`_memory/*`、`机制交流/112`、本报告），**无 `.mjs` / `.html` / `data/` / `_scripts/baseline/`** ⇒ 受测件 0 变动，不另复跑。

---

## 8. 受限令牌档（串行四闸 + 受测件哈希）

子会话 **`fb46ef0f796b636737`**（`workspace-write`，工作区 = 项目根，HEAD **`527df30`** 跑前 = 跑后），串行四闸 **全部 exit 0**：

| # | 闸 | 读数（原文） |
|---|---|---|
| 1 | `test-engine` | **`全部通过 (678 项)`** / exit 0 / `FAIL ` 行 **0**（PASS 行 678 = 项数） |
| 2 | `baseline-run` | **`1219/1219 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 6264 ms`**（闸0 `60 角色卡 / 393 轴卡（预设 4） / 296 / 181 / 288 / 1`、闸1b `1091341`/`2319469` 三处逐字、闸2 `[19/19]`） |
| 3 | `schema-check` | **`结论：结构契约通过`**；`[H/` **0** 行、`[W/` **73** 行（S3 72 / S4 1） |
| 4 | `migrate-fingerprint --vs-archive <新档>` | **`60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0`** |

- **12 件受测件 sha256 + 字节：不一致项 0**（`鸣潮伤害模拟器.html` `61c24ab4…`/1,302,171 B｜`data\机制-状态.js` `3fa6aaa6…`/792,761｜`test-engine.mjs` `7f871827…`/3,483,692｜`schema-check.mjs` `33cef383…`/189,204｜`phase-fields.mjs` `7bce5d7f…`/27,230｜`baseline-gen.mjs` `447484e1…`/536,228｜`migrate-fingerprint.mjs` `1b6ad893…`/98,447｜`manifest.json` `a6ee2666…`/96,181｜`manual-checklist.md` `97b67b18…`/257,417｜`cards\穗穗.json` `a9cf7cfe…`/39,278｜`rotations\穗穗.ssCsOn@c0.json` `3c3e43e8…`/7,337｜`ui-v2\src\rotation\modeTimeline.js` `14e521d9…`/2,103）。
- **3 个子判据因 `EPERM spawnSync` 跳过（跳过 ≠ 通过）**：`C454` 的 **CLI 层**（函数级三条拒绝路径仍硬判通过）、`C672` ④ 旧轴、`C678` ④ 指纹；同一批判据在**完全访问档**（§4 各层 + §7 九闸）已真跑。除此之外 `EPERM|denied|sandbox:|拒绝访问` 匹配 **0**，无命令被沙箱拒绝。
- `git status --short` 跑前 = 跑后（`M manual-checklist.md` ＋ 既有 `_export/`、`ui-v2.zip`）；`manual-checklist.md` **跑前已 dirty、跑后 sha256/字节逐位不变**（不是「重写后碰巧相同」）。
- 日志：`.jxai\tmp\sub-evclose\{pre.txt,post.txt,gate1..4-*.txt,report.md}`。

---

## 9. `ui-v2`（本批首次出现 ui 改动）

| 项 | 结果 |
|---|---|
| 定向 | `node --test --test-concurrency=1 tests/modeSkillFilter.test.js tests/axisEvent.test.js tests/axisEventDown.test.js` ⇒ **13/13 · 0 失败 · 0 跳过** |
| 全量 | `node --test --test-concurrency=1 tests/`（外部 Wiki JSON `C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 只读）⇒ **102 / 102 · 0 失败 · 0 跳过 · 36.4s** |
| 边界 | **未构建** `ui-v2/dist`（按派单）；`axisEventDown.test.js` 的名单扩到七类见 §2.4 |

---

## 10. 登记与边界（照实）

| 项 | 内容 |
|---|---|
| **J-131（只登记不实现）** | `down` 与 `enter`（进战作用点）的**执行点先后**：`enter` 仍在主循环第一行的行首（`_combatAt=[0]`），而事件派发在它之前 ⇒ 若把 `down`/`revive` 写在**第一条命中行之前**，「先倒地再复活然后才开打」会让 `enter` 在复活之后执行、多给 1 层（语义应为 0）。**不修**：改它要把 `Mech.enter` 整体前移到事件派发之前，影响所有 `enter` 规则（清宵/达妮娅/心/景燃）的相对次序，与本批「旧轴 0 漂移」冲突。C682 所有臂都把 `down` 写在开战之后（真实战斗里倒地必然在开打之后），边界未进断言，只写在 `机制-状态.js` 的 `downed` 注释与 98 号。 |
| **C681 边界** | ① 单怪默认态**结构性不支持**（队列空 ⇒ `switchMiss.reason="single"`，不新建假目标）；② 只清 `targetState` + 偏谐槽，**不做旧目标残伤结算**（与死亡转火同口径）；③ `nextChrMap/forNext` 不重建（事件行不在 `fullAxis`；C681 ④ 逐位相等是**证据**）；④ 静态面查不到「目标此刻在不在队列」（`schema-check` 只查 `target` 非空，未知目标由运行期 `switchMiss` 记账）；⑤ Vue 全量在本克隆跑不了（无 `node_modules`），由**集成主库**补齐（§9）。 |
| **C682 边界** | ① `down` 是**事件源**不是死亡系统（不改 HP、不判死亡，与 C677 的 `hpAfter` 旁路账**互不接线**）；② 恢复只开门、**不补层**（`revive`/`fieldEnter` 只把 `downed` 置 0，凝识要重新获得只能走「击败带心识锁定的目标」）；③ 事件只按**主体**派发（`on:"down"` 无 `anyChr`；C682 ③「主体换成丹瑾」臂钉住）；④ J-131 见上。 |
| **C679 边界** | ① 润物**无时长**（原文没给 ⇒ 留到被登场消耗，不猜数字，`max:1` 不叠）；② 春生**不建层数资源**（10 层 = `heal:{ticks:10,per:2}`，层数不驱动乘区）；③ 春生生命门**只判一次**（消耗那一刻判 `hpPct<1`，引擎无「治疗回升 HP」通路）；④ 延奏【渌水盈盈】的【翾舞】缺「一定时间」与技能 code/场地窗口 ⇒ **仍挂不猜**；⑤ 治疗量**不含命中内生命%增益**（只含 `by` 面板 + 突破治疗加成 + `chainMul`）。 |
| **C680 边界** | 模态过滤是**UI 可放性**约束，不替代引擎对资源/形态/追忆状态的施放判定；洛瑟菈 `a11/a21/a41` 两模态全保留（原文只改伤害类型，不是可放性）；旧轴已有但当前模态不在候选里的技能以**保留项**显示，不阻断历史轴；`replaceRows` 不做模态过滤。 |
| **`DATA_APPROX`** | **+0 / −0**（仍 **28 条 / wired 13**）；C434 的 `n=28 && wired=13` 一字未动。 |
| **未做** | 不构建 `ui-v2/dist`；不夹带 `_export/`、`ui-v2.zip`；仓库无远程未推送；`domtest` 只在九闸内跑（9/9）。 |

---

## 11. 材料

| 类别 | 路径 |
|---|---|
| 逐层闸日志 | `.jxai\tmp\evclose\logs\L{1,2,3,4}-*.txt`、`verify-all.txt`、`fp-archive.txt`、`fp-vs-evlast.txt`、`gen.txt` |
| 九闸明细 | `_work\verify\evclose-final\*.log` |
| 新指纹档 | `_backup\evclose\post\fp-archive-evclose.json` |
| lane 报告（随提交入库） | `_work\parallel-lane-{switchtarget,down,suisui,modeui}.md` |
| 编号落点 | 112 号 **§7.145**、98 号 **§54**（lane 侧：112 §7.144 / 98 §53 已被 suisui 占用，不重排既有） |