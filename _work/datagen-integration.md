# datagen 集成 — 武器／专武／配装数据治理三项合入主库 ＋ 全量重生成 ＋ 九闸与两档验收

- **派单**：数字助理 2026-12-06 17:14（本会话为 **datagen 唯一集成会话**）
- **主库起点**：`d97215f19df11062d12f65a17e10a8029480531b`（main）
- **来源克隆**：`C:\002START\ww-parallel\lane-datagen` ｜ 分支 `parallel/datagen` ｜ 交付 `10f54c10f205e70df577acf0a383225f2ce7688e` ｜ 基线 `e514a8a`
- **merge-base 实测** = `e514a8a`（lane 侧只有一笔：`10f54c1`，父提交就是基线）⇒ `git fetch <路径>` ＋ **cherry-pick 一笔**
- **不做**：不构建 `ui-v2/dist`、不动 `_export/` 与 `ui-v2.zip`、仓库无远程、**未推送**

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 三项治理落地 | ① DB2 **84/84** 逐字归档、live 清空 `[]`（变量名保留）｜② 29 条 `DATA_DEFAULT_WEAPON` **全部** 有 `official.weapon[0]` 证据且武器在 `WEAPON_DB`(124) 内（0 猜测）｜③ 49 条 `DATA_ECHO_CONFIG` 与运行时 `buildDefaultEchoConfig` **逐字段相同**（60 = 11 手写 + 49 物化） |
| 主库既有不丢 | `castTypes` **1342/1352**（`xw1` 不声明）、`xw1` 零伤承载行在、**5 张 `ssXw` 轴**在、**J-71 四卡** `verifyNote`/`verifiedBy/At/Ref` 逐字保留 |
| 全量重生成 | **418 轴**（输出轴 414 ＋ 预设 4）｜60 卡中 **58 张仅换戳记**、**2 张保留 lane 人工推导值**（见 §6 已知限制）｜`plan` 卡与**四条 KPI 一位未动** |
| 九闸 | `verify-all --tag datagen-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 98.2s**；交付 HEAD `2bc72cd` 复跑 `datagen-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 89.9s**（逐项读数逐字相同、跑后只剩两个既有未跟踪项） |
| `test-engine` | **696 项全绿**（`全部通过 (696 项)`）：C680／C696／C697／C224 完整判据 ＋ datagen C698/C699/C700 |
| `baseline-run` | **1244/1244 通过 · 权威漂移 0 · 未核漂移 0 · exempt 1**（闸0 60/**418（414＋4）**/296/181/288/1、文件面 478、闸1b 三处逐字、闸1c 144＝4＋140、闸2 19/19） |
| 指纹归因 | suisiui 档 → datagen 档：**236 段中 122 段变化 / 31 个角色**，**非预期变化 0**、29 映射**无一人漏**、**Σ逐行 = Δ累计**（最大偏差 2.7e-9 = 浮点尾数） |
| 两档 | 受限令牌档子会话四闸全 exit 0 ＋ 受测件 947 件仅 `latest.json`（gitignore 生成物）1 件变动、946 件 0 变动、3 条 EPERM 子判据已在完全访问档真跑；完全访问档 `test-engine` 696 真跑、无 EPERM、无跳过 ⇒ 无需补跑 |

## 1. 提交与冲突

| 提交 | 内容 | 规模 |
|---|---|---|
| `299a924` | `chore(claim)` 认领（WORKLOG 一行） | 1 文件 |
| **`e00a7c9`** | `datagen: 武器/专武/配装数据治理三项（DB2 84把归档 + 29专武映射 + 49默认配装）`（cherry-pick `10f54c1`） | **82 文件 +5390 −1464** |
| **`041f6f4`** | `chore(baseline)` 全量重生成（418 轴 / 60 卡仅换戳记 / J-71 四卡保留 / lane 两条重锁 reason 沿用） | **62 文件 +289 −264** |
| 末位 docs | 本报告 ＋ AGENTS/MEMORY/WORKLOG/98/112 | — |

### 1.1 冲突清单与语义解（65 个冲突文件）

| 组 | 数量 | 处置 |
|---|---|---|
| `_scripts/baseline/cards/*.json`（60 张角色卡） | 60 | **取 theirs（lane）后全量重生成**：主库侧差异只是 suisiui 的戳记（`engine.git`/`htmlSha`），lane 侧带着 29 映射重锁后的数值 —— 取 lane 才不丢重锁结果；随后 `baseline-gen` 统一换戳记 |
| `_scripts/baseline/manifest.json` | 1 | 同上取 theirs：**lane 的两条 datagen 重锁记录（含 134 卡 `oldValues`）必须留**，取 ours 会丢掉整份重锁留痕；随后重生成只换戳记并追加一条记录 |
| `_scripts/baseline/report/manual-checklist.md` | 1 | 同上取 theirs 后随重生成刷新（抬头 + 5 张 ssXw 卡 + 合计 1244） |
| `_scripts/test-engine.mjs` | 1 | **单块冲突（文件尾）**：HEAD 侧 = C696 段 ＋ C697 段，lane 侧 = C698/C699/C700 段 ⇒ **三段全留**（并补回被 git 吃掉的分节横线）。其余 27 条改口/隔离**自动合并成功**（`runNoWpn` 包装器 15 处、C190/C191/C195/C414/C560 值推导、C379 33→62、C387 11→60、C672/C678 fixture 重锁） |
| `_memory/MEMORY.md`、`_memory/WORKLOG.md` | 2 | 双方记录**全文保留**（只删三行冲突标记）：主库 suisiui/casttypes/J-71 记录 ＋ lane 的 datagen 开工与结案两条 |

**语义底线逐条核过**（合并树对 lane tip 只多主库侧内容）：

- `data/武器-数据.js`、`data/角色-面板.js`、`data/方案-配装.js`、`data/_manifest.js`、`_docs/archive/*` 与 lane **逐字节相同**（`git hash-object` 逐项相等）。
- **`data/角色-技能.js` 一行未动** ⇒ `castTypes` 1342/1352 与 `xw1` 完整（C216/C224/C696 实测）。
- `机制交流/98-近似机制清单.md` 自动合并成功，lane 的 **§19⑤「DB2 已归档解除」** 标记在（1 处命中）。

## 2. 三项治理逐项核对（集成侧独立探针，不引用 lane 结论）

探针：`.jxai/tmp/datagen-governance-probe.mjs`（只读生产件；输出 `.jxai/tmp/datagen-governance-probe.txt`）

### ① DB2 84 把：归档 ＋ live 清空

| 核对项 | 实测 |
|---|---|
| 归档件 | `_docs/archive/武器DB2-84把-归档.json` **42,666 B**、**sha256 `ab6050fe6ae0be206c73fdaac03ae387ec775bd8da508072ba8c7c5a509e07a1`**（与 lane 报告逐字相同） |
| 条数 / 首末 | **84 条**，首 `奔雷`、末 `异度` |
| **逐字归档** | 从 `d97215f`（集成前 HEAD）取 live `DATA_WEAPON_DB2`（实测是**扁平数组 84 把**）⇒ 与归档件 `JSON.stringify` **逐把逐键深比 = true**；名字集合一致 = true |
| live 现状 | `window.DATA_WEAPON_DB2 = []`（**变量名保留**，写回登记仍有效） |
| 读点证明 | lane 侧已证「引擎仅写回登记 / UI 实读 `WEAPON_DB` / `stats-terms` 取而不用 / 测试与构建 0 命中」；集成侧由 **C698** 复核：`DB2清零=true`、`DB 5 组 124 把`、`焰光裁定/千古洑流在库=true/true`、`wpOf赞妮=焰光裁定`、反向填回一条即判红、还原复绿 |

### ② 29 条专武映射（`DATA_DEFAULT_WEAPON` 33→62 键）

| 核对项 | 实测 |
|---|---|
| 键数 | **62**（覆盖全 60 人：拼音 10 ＋ 中文 50 ＋ 两处同人双键） |
| 带 `appfeng <id>` 证据注释的新增条数 | **29**（恰为派单的 29 条） |
| 逐条对照 `_scripts/_appfeng-cache/<id>.json` 的 `official.weapon[0]` | **失败 0 / 29**（武器名逐字相同） |
| 武器是否都在 `DATA_WEAPON_DB`（124 把）内 | **29/29 是** |
| C699 复核 | `全60人覆盖缺=0`、样本 `丹瑾:千古洑流/587/5`、`穗穗:栖霞饮露/412/5`、`露西:蜃影/587/5`、`景燃:千般渡/412/5`、`秧秧·玄翎:天之苍苍/587/5`；反向摘丹瑾映射被点名、还原缺=0 |

### ③ 49 条默认配装（`DATA_ECHO_CONFIG` 11→60）

| 核对项 | 实测 |
|---|---|
| 键数 | **60** = **11 手写**（`漂泊者-衍射` ＋ 拼音键 `zan/fei/shou/chun/lok/jin/zhe/qing/da/mo`）＋ **49 `autoConfig:true` 物化** |
| 与运行时默认逐字段相同 | 在引擎 boot 快照 `ECHO_CONFIG_DEFAULT` 上，按 `buildDefaultEchoConfig(ch.elem, ch.wt)` 比 `set/slots/weaponName/fixedAtk/weapon/echo4c/chain` 七字段：**49 条全 true**；11 手写里 1 条（`漂泊者-衍射`）按设计不同，另 10 条是拼音别名键（`DATA_CHAR_DB` 无该键 ⇒ 走「缺卡」分支，不影响结论） |
| C700 复核 | `配装 60 条｜11手写缺=0｜物化==运行时默认(丹瑾/心/穗穗/洛瑟菈/炽霞 全 true)｜反向改set判红=true还原复绿=true` |

## 3. 全量重生成（418 轴）

```
node _scripts\baseline-gen.mjs --relock=verified --reason="datagen 集成…"
⇒ 60 / 296 / 181 / 288 / 418 轴；exit 0；9 s
```

- **轴卡 418**（输出轴 414 ＋ 预设 4）—— **5 张 `ssXw`（On/Off/Stop/Expire/ReArm）在**，`穗穗@c0.ssXwOn` 3,608 / `ssXwOff` 3,608 / `ssXwStop` 4,335 / `ssXwExpire` 3,608 / `ssXwReArm` 4,263，与 suisiui 集成时读数逐字相同（29 映射改的是专武白值/副词条/谐振，穗穗轴走官方 spec，未受影响）。
- **四条 KPI 一位未动**：`plan_jin 1091341` / `plan_zanfei 2319469` / `plan_zanfei_50s_ref 5495161` / `plan_jin_60s_ref 3761131`。
- **diff 面 = 62 文件 +289 −264**：60 张角色卡 ＋ `manifest.json` ＋ `report/manual-checklist.md`；**`rotations/` 0 张改动**。
- **60 卡里 58 张只有三行戳记**（`generatedAt` / `engine.git e514a8a→e00a7c9` / `engine.htmlSha 3f3576ae…→2019e41f…`）；另 2 张见 §6。
- **J-71 四卡**：重生成会把 `verifyNote` 刷成生成器默认文案（`verified/verifiedBy/verifiedAt/verifiedRef` 与数值全保留）⇒ 已**逐字恢复原文**（4 文件各 1 行），并同步 `manifest.files` 四项 `sha256`；恢复后这 4 个文件对 `e00a7c9` **逐字节相同**（`git diff` 空）。
- **`manifest.relock`**：`history` 保留 lane 两条 datagen 记录 —— 08:34「29 专武映射补齐 → 134 卡重锁，`oldValues` **34 条**卡级明细」＋ 08:57「补漏 奥古斯塔/景燃 unit 注入卡」；本次新条目 `mode=verified`、**`oldValues=[]`（净变动 0）**，`reason` 写全并显式登记 §6 的已知限制。

### 3.1 29 角色基准卡逐行归因（集成前 `d97215f` → lane 重锁后 `e00a7c9`，探针 `.jxai/tmp/datagen-card-attrib.mjs`）

| 判据 | 实测 |
|---|---|
| 非戳记变化的卡 | **25 张**（全部是 29 人名下的角色卡）｜**非 29 人 0 张** |
| 非戳记变化点数 | **729 处**，全部落在 `units[]` 上（`expect.base.dmg` 125、`expect.dmg` 125、`expect.base.critExp` 100、`basis.cr` 72、`basis.critTotal` 72、`expect.ratio`/`formulaValue` 各 43、`expect.applied[]` 30、`expect.formula` 29、`verifyNote` 25、`basis.cd`/`cdmTotal` 各 25、`expect.base.defF` 10、`expect.base.dmgMult` 5） |
| 卡数与 lane 记录对账 | lane 记 **134 卡 = 125 unit ＋ 9 echoPath**；实测 **25 人 × 5 = 125 张 unit 卡** ＋ **9 张 rotation 卡**（`洛瑟菈.echoPath@c0`／`洛瑟菈.xlExt{Chain,Icd,Max,Self}@c0`／`洛瑟菈.xl{Ritual,Snow}@c0`／`炽霞.echoPath@c0`／`秧秧·玄翎.echoPath@c0`）＝ **134**，逐张对上 |
| 另 4 人（穗穗／桃祈／渊武／白芷） | unit 卡**一行未变**（`expect.base.dmg` 与 `expect.applied` 逐字相同）。**不是漏项**：这 4 张卡在「有映射（本批 `1244/1244`）」与「无映射（suisiui `1244/1244`）」两态下**内容完全相同且两态都全绿** ⇒ 该 4 人的注入卡对本武器不敏感（武器副词条不进注入卡基数、谐振也不落在 `bl_unit_*` 那一拍） |
| `plan` 卡 | **0 漂移**（`plan_jin` / `plan_zanfei` 及两张 50s/60s 参考轴的 KPI 四条一位未动） |

## 4. 九闸（`--tag datagen-final --vs-archive _backup\datagen\post\fp-archive-datagen.json`）

| 闸 | 读数 |
|---|---|
| `fingerprint` | **4233 行 / 差异 0 / exit 0** |
| `vs-archive` | **差异 0 / exit 0**（对自己刚拍的 post 档自比） |
| `baseline-run` | **1244/1244 / exit 0** ｜闸0 ✓（60 角色卡 / **418 轴 = 输出 414 ＋ 预设 4** / 296 / 181 / 288 / exempt 1；文件面 478 全在位）｜闸1b 三处逐字 ｜闸1c verified 144＝人工 4＋历史 140 ｜闸2 **19/19** |
| `test-engine` | **696 项 / exit 0**（`全部通过 (696 项)`） |
| `schema-check` | **H=0 ｜ W 73（S3 72 / S4 1 / S5 0）/ exit 0** |
| `audit-duplicates` | **⑥=0 ｜ ⑦=0 / exit 0** |
| `audit-role-branches --strict` | **真分支 0 处 / exit 0** |
| `phase-fields` | **464 条 rules（通用块 14）· 踩点 0 / PASS / exit 0** |
| `domtest` | **9/9 支 / 失败 0 / exit 0** |

**汇总：9 通过 / 0 失败 / 0 跳过 · 98.2s**；明细 `_work\verify\datagen-final\*.log`。跑后 `git status --short` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**。

**交付 HEAD 复跑**（docs 提交后 `2bc72cd`）：`verify-all --tag datagen-final-head --vs-archive <同一档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 89.9s**，逐项读数与上表**逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1244/1244｜test-engine 696｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9），跑后仍只剩那两个既有未跟踪项；明细 `_work\verify\datagen-final-head\*.log`。

## 5. 指纹归档与逐行归因

- **新档**：`_backup\datagen\post\fp-archive-datagen.json`（tag **`datagen`**、git `e00a7c9`、**60 角色 / 236 段 / 4233 行 / 事件 27**）。`_backup` 被 gitignore ⇒ 档**只落盘不入库**。
- **归因（vs `_backup\suisiui\post\fp-archive-suisiui.json`，tag `suisiui` / git `fd90abc`）**，探针 `.jxai/tmp/datagen-fp-attrib.mjs`（输出 `.jxai/tmp/datagen-fp-attrib.txt`）：

| 判据 | 实测 | 结论 |
|---|---|---|
| 变化段 | **122 / 236** | 与 lane 报告「122 段」逐字相同 |
| 变化行 | **1474 / 4233** | 与工具「差异行 1474」逐字相同 |
| 变化角色 | **31 个** | = **29 新映射** ＋ **心** ＋ **露帕**（队友行） |
| 非预期变化角色 | **0** | 无 |
| 29 映射里没有变化的角色 | **0** | 人人在册 |
| **Σ逐行 vs Δ累计** | 逐段 `|Σ(Δdmg) − Δcum|` 最大 **2.7e-9**（浮点尾数级） | **0 偏差** |
| 合计 Δ累计 | **6,827,601.058470812** | — |

逐角色（按 |Δ累计| 降序，节选；全表见探针输出）：

| 角色 | 变化段 | 变化行 | Σ逐行Δ | Δ累计 | 偏差 |
|---|---|---|---|---|---|
| 洛瑟菈 | 5/5 | 85/85 | 1,468,005.365362 | 1,468,005.365362 | 4.9e-10 |
| 露西 | 4/4 | 70/70 | 688,647.319251 | 688,647.319251 | 1.8e-10 |
| 景燃 | 4/4 | 75/79 | 546,365.763855 | 546,365.763855 | 2.9e-10 |
| 丹瑾 | 5/5 | 165/165 | 509,332.227505 | 509,332.227505 | 4.2e-10 |
| 仇远 | 3/3 | 46/46 | 391,909.529325 | 391,909.529324 | 1.0e-10 |
| 心 | 8/8 | 64/176 | 313,277.169309 | 313,277.169309 | 5.2e-10 |
| 炽霞 | 5/5 | 85/85 | 263,220.881253 | 263,220.881253 | 7.3e-11 |
| …（31 人全在探针输出里） | | | | | |

- **归因口径**：变化**只**来自「29 人专武映射接入」——`installBare`/`useEchoConfig` 通路把 `DATA_DEFAULT_WEAPON` 的白值/副词条/谐振接进面板；`心`/`露帕` 是**队友行**（她们的轴里含 29 人之一）。**没有任何一行归因不明**。
- **交叉对账（强证据）**：把 lane 侧独立拍的 post 档 `fp-archive-datagen-post.json` 复制到 `_backup\datagen\lane\`（lane 的档不入库，故本地留一份）后逐字段比：**本会话 post 档的 `axes` 与 lane post 档 `axes` **逐字节相同**，顶层只差 `tag`/`at`/`git`/`htmlSha` 四个元数据字段** ⇒ 在 418 轴的超集树上，集成复现出的数字与 lane 在 413 轴树上得到的**完全一致**，集成本身**没有引入任何 lane 之外的数字变化**。lane 的 pre 档也随档复制到 `_backup\datagen\pre\fp-archive-datagen-pre.json`，旧档与新档都在。

## 6. ★ 已知限制（如实登记）：2 张卡的 4 条人工推导值会被重生成回退

- 位置：`cards/景燃.json` `units[2].basis.cr`＋`units[2/3/4].expect.formula/formulaValue`、`cards/奥古斯塔.json` `units[4].expect.formulaValue`。
- 原因：`unitBasis()` 取的是 `installBare` **之后**的空面板基数（武器副词条 0），而这 4 条注入卡在**运行时**吃到了武器**谐振**给的暴击/无视防御（千般渡 `crit 0.12`〔承天 6 层〕、`defIgnore 0.3`〔消耗载物〕；驭冕铸雷之权 `defIgnore 0.072×5`）。lane 侧按「武器谐振基座」独立推导后手改；**生成器不知道这层，会回退成无武器基座值**。
- 实测：重生成后 `baseline-run` 立刻 **1240/1244**，红的正是这 4 条（`unit/景燃/r1/crit+0.1`、`/cdm+0.2`、`/def+0.1`、`unit/奥古斯塔/z21/def+0.1`）。
- 处置：按 lane 原值**逐字恢复**这 2 张卡（只保留新戳记三行），恢复后 `baseline-run` **1244/1244** 复绿；`manifest.relock.reason` 与 112 号 §7.165 都写明「**下次全量重生成必须复核这 4 条**」。
- **安全网**：`baseline-run` 的 `cmpUnit` 硬校 `ratio === formulaValue`，回退必红 ⇒ **fail-closed，不会静默**。

## 7. 两档（串行：先完全访问档，再受限令牌档）

### 7.1 完全访问档（本会话）

- 九闸见 §4（`test-engine` **696 项真跑**、`baseline-run` 1244/1244、`domtest` 9/9 等全部 exit 0）。
- **EPERM 项**：完全访问档日志里 `子判据=跳过` **0 处**、`EPERM` **0 处**；三条常被令牌限制的子判据都真跑出结果 —— `C454` CLI 层（`缺 --by / 空话 ref / 缺 --ref` 三次「退出码=2」）、`C672 ④ 旧轴`（234 段签名漂移 0、重录 10 段逐段列出）、`C678 ④ 指纹`（洛菈段 73 hit / 12 事件、旧轴漂移 0）。

### 7.2 受限令牌档（子会话 `1853db86dba0da75f7`，`workspace-write`）

- 跑前 `/ 跑后 HEAD` 均为 `2bc72cd2dc3cf1493aa829c3140b2a82979d8fe1`；未申请提权、**无任何 git 写操作**；日志 `.jxai\tmp\datagen-sandbox\*`。
- **四闸串行全 exit 0**：

| 闸 | 退出码 | 关键末行 |
|---|---|---|
| `test-engine` | **0** | `全部通过 (696 项)`；行首 `FAIL ` **0 行** |
| `baseline-run` | **0** | `汇总：1244/1244 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 10350 ms`、`结论：✓ 全绿（退出码 0）` |
| `schema-check` | **0** | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过` |
| `migrate-fingerprint --vs-archive` | **0** | `结果：60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`、`结论：✓ 与存档逐行等价` |

- **两档末行项数一致**：`696 = 696`、`1244 = 1244`、`4233 = 4233`。
- **受测件哈希**（口径 = `_scripts/**` ＋ `data/**` ＋ `serve.py` ＋ `鸣潮伤害模拟器.html`）：**947 件 / 25,630,392 B**；
  - `hash-sandbox-pre` 与父会话跑前留的 `hash-parent-pre` **逐行相同（changed 0 / missing 0 / added 0）** ⇒ 受限档测的就是完全访问档验收过的那棵树；
  - `hash-sandbox-pre → hash-sandbox-final`：**changed 1 / missing 0 / added 0**，唯一变动是 **`_scripts/baseline/report/latest.json`**（**字节数不变 181,029**，只有时间戳/耗时字段）—— 该文件在 `.gitignore` 内、每次 `baseline-run` 都会重写，属既有既定行为；**其余 946 件（含全部生产件）0 变动**。
- **EPERM 子判据 3 条（跳过 ≠ 通过）**，逐条原文：
  - `C454` CLI 层 —— `CLI 子判据＝跳过（环境不支持，起不到子进程：spawnSync 被拒：EPERM spawnSync C:\Program Files\nodejs\node.exe EPERM）`；**函数级三条拒绝路径（缺 --by / 缺 --ref / 空话 ref）照旧硬判、未放宽**。
  - `C672 ④ 旧轴` —— `子判据=跳过（…EPERM…；牙齿探针=true）`。
  - `C678 ④ 指纹` —— `子判据=跳过（…EPERM…；牙齿探针=true）`。
  - **这三条在完全访问档已真跑并有具体读数**（§7.1）⇒ 无需另补。
- 跑后 `git status --short` 与跑前之差**只有**父会话本轮写报告产生的 ` M _work/datagen-integration.md`（不在受测件集合内）；`_export/`、`ui-v2.zip` 两个既有未跟踪项前后一致。★ 子会话独立核到这一行并**主动质询**「是不是父会话自己刚写的」；父会话确认：是（时间戳 17:34:02、内容为本报告 §3.1 归因表与 §5 交叉对账），`_scripts/**` 全树对 `_work` 只有注释级提及、无任何写路径 ⇒ **四闸不写它，不构成越界**。

### 7.3 交付 HEAD 收尾复跑

`_work` 报告补写提交（`bbd9945`）后，受测件哈希再与受限档 `hash-sandbox-final` 对拍：**947 件、25,630,392 B、双向差集各 0 行** ⇒ docs 提交**没有动任何受测件**。随后在最终 HEAD 复跑九闸两次：

| 复跑标签 | HEAD | 结果 |
|---|---|---|
| `datagen-final-delivery` | `bbd9945` | **9 通过 / 0 失败 / 0 跳过 · 80.2s** |
| `datagen-final-f58fa6f` | `f58fa6f`（本报告订正后的最终 HEAD） | **9 通过 / 0 失败 / 0 跳过 · 81.1s** |

两次逐项读数与 §4 表**逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline 1244/1244｜test-engine 696｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9），跑后都只剩两个既有未跟踪项。明细 `_work\verify\datagen-final-delivery\*`、`_work\verify\datagen-final-f58fa6f\*`。
最终 HEAD `f58fa6f` 的受测件哈希与受限档 `hash-sandbox-final` 逐行比：**只有 `_scripts/baseline/report/latest.json`（gitignore 生成物）一行不同，其余 946 件逐行相同**。

## 8. 登记 / 边界

- `DATA_APPROX` **+0 / −0**（仍 **27 条 / wired 13**）：本批是数据治理（归档 ＋ 映射填补 ＋ 配装物化），不是近似机制。
- **无新增 J**；C 号 **C698 / C699 / C700**（lane 经两次协调后确定，本会话不新增 C）。
- 98 号新增 **§75**（集成结案）；112 号新增 **§7.165**（含 §6 已知限制）；98 §19⑤ 的 DB2 行由 lane 侧标「已归档解除」原样入库。
- **边界**：① 29 映射只覆盖「官方首发位」这一权威源，玩家另配专武仍需手改；② 49 物化配装**副词条留空 = 未知/默认档**（`autoConfig:true` 显式标注，不当实锤）；③ DB2 归档件只是载荷，**恢复**需手工把 `[]` 换回归档内容（`_docs/archive/武器DB2-归档说明.md` 有步骤）；④ §6 的 4 条人工推导值不随生成器自动保持。
- `ui-v2` **0 行改动** ⇒ 未跑 UI 测试、**未构建** dist；未碰 `_export/`、`ui-v2.zip`；**未推送**。

## 9. 变更文件清单（显式路径提交）

- 数据：`data/武器-数据.js`、`data/角色-面板.js`、`data/方案-配装.js`、`data/_manifest.js`
- 归档：`_docs/archive/武器DB2-84把-归档.json`、`_docs/archive/武器DB2-归档说明.md`
- 测试/基准：`_scripts/test-engine.mjs`、`_scripts/fingerprint/evcov-pre.json`、`_scripts/baseline/**`（60 卡 ＋ `manifest.json` ＋ `manual-checklist.md`）
- 文档：`机制交流/98-近似机制清单.md`、`机制交流/112-机制层完善_待你评判.md`、`_memory/{MEMORY,WORKLOG}.md`、`AGENTS.md`、本报告
- 指纹档（不入库）：`_backup/datagen/post/fp-archive-datagen.json`