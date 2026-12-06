# maint 集成报告 —— C219 被吞判据恢复 ＋ `unitBasis` 按实测反解武器谐振基座（合入主库）

- 派单：数字助理 2026-12-06 18:54（**maint 唯一集成会话**）
- 主库：`C:\002START\鸣潮伤害模拟器2`，起点 **`6357f971f9fe619004ac7e9f402a2e27d096d961`**
- 来源克隆：`C:\002START\ww-parallel\lane-maint`、分支 **`parallel/maint`**、交付 **`994c1f0b87b11fe5d5d178d503a3b606d7e15255`**（父提交 = 主库 `2fc3627`）
- 提交链：`4eaa3c3`（认领）→ **`b1b817c`**（cherry-pick `994c1f0`，**70 文件 +551 −227**，**1 处冲突**）→ **`227127a`**（全量重生成 418 轴，62 文件 +193 −216）→ 末位 docs
- 边界：**不改引擎 html / data / ui-v2**；不构建 dist、不夹带 `_export/` 与 `ui-v2.zip`、**不推送**（仓库无远程）

---

## 0. 结论速览

| 项 | 读数 |
|---|---|
| C219 | `dualBad` / `pendBad` **已拆行恢复**且**实跑**：`双施放类型 8 条含声骸（不符 0）｜已裁定留空 6 条仍为空（被填了 0）｜覆盖 1342/1352` ⇒ **PASS** |
| 4 条注入卡 | 全量重生成后 **`ratio` / `formulaValue` / `expect.base` 五项 / `dmg` 一位未动**（景燃 `1.044444444 / 1.044444444 / 1.064318035`、奥古斯塔 `1.066899751`）；同角色另 6 条 unit 同样数值相同（**10/10**） |
| `test-engine` | **全部通过 (696 项)**，exit 0 |
| `baseline-run` | **1244/1244 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ 不适用 1**，`结论：✓ 全绿` |
| `schema-check` | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过` |
| `phase-fields` | **464 条 rules（含通用块 14）· 踩点 0**，RESULT: PASS |
| `migrate-fingerprint`（`--vs-archive` 当前主库指纹档 = `_backup\datagen\post\fp-archive-datagen.json`） | **命中 4233 行 ｜ 差异 0 行**，`结论：逐位等价` |
| **九闸** `verify-all` | **9 通过 / 0 失败 / 0 跳过 · 73.5s**（`[SKIP] test-engine@sandbox` 按设计另档补跑，跳过≠通过） |
| 全量重生成 | 60 / 296 / 181 / 288 / **418 轴**；**60 张卡去戳记 0 内容差异**、**418 张 rotation 逐字节不变**；四条 KPI **一位未动**（1,091,341 / 2,319,469 / 5,495,161 / 3,761,131） |
| 反向自证 | **3 发**（C219 两发：填冻结项 / 少写声骸；`unitBasis` 一发：摘掉反解）—— 全部**改坏必红**、**逐字节还原后复绿** |

---

## 1. 合入过程

### 1.1 fetch + cherry-pick

```
git fetch C:\002START\ww-parallel\lane-maint parallel/maint      # FETCH_HEAD = 994c1f0
git cherry-pick 994c1f0b87b11fe5d5d178d503a3b606d7e15255       # → b1b817c
```

lane 的父提交 = 主库 `2fc3627`（早主库两笔：`e30ce16` wiki-snapshot 快照＋构建兜底、`6357f97` WORKLOG 行）。

### 1.2 唯一冲突：`_memory/WORKLOG.md`（按语义解，双方全留）

| 侧 | 内容 | 处置 |
|---|---|---|
| **ours（主库）** | 本会话 maint 认领行 ＋ wiki-snapshot 集成完成行 | **两行全留** |
| **theirs（lane）** | `lane-maint` 完成行 | **整行保留**（排在两行之后） |

解完清掉冲突标记与因删标记残留的空行（空行会断开 Markdown 表格），表格仍连续：认领行 → wiki-snapshot 行 → lane-maint 行 → ui-ranking 行 …

### 1.3 保全主库 wiki-snapshot 集成内容（实测）

```
git diff --stat 6357f97 HEAD -- ui-v2 _scripts/data 鸣潮伤害模拟器.html data   → 空（0 行）
Test-Path _scripts\data\武器_Weapons.json                                     → True
```

⇒ **引擎 html / `data/` / `ui-v2/`（含 `equipmentTextSource.js` 兜底链）/ 项目内武器快照 全部 0 行改动**，本批只动「测试 + 生成器 + 基准卡 + 文档」。

### 1.4 `AGENTS.md` / `_memory/MEMORY.md` 的合并语义

- AGENTS：lane 在 datagen「已知限制」那条尾上追加 **v602 销账**（4 条注入卡已回归生成器）、在「C219 同型写法只登记不改」尾上追加 **v602 已恢复** —— 两处均为**追记，不删旧事实**（旧记录保留「当时只能手工改写」的历史）。
- MEMORY：lane 条目「lane-maint 结案」照收；主库既有条目一条未删。

---

## 2. C219：行尾 `//` 吞掉的两条判据已恢复且实跑

### 2.1 恢复形态（判据一字未放宽）

```js
c219 = o.withCast === 1342 && o.actBad.length === 0   // v386 B10：440→448；v537 +1=449；★ v601 治理 +891=1342
  // ★ v602（lane-maint）：这两条判据原来写在上一行的行尾 `//` 注释之后（JS 里等于被注释掉）⇒
  //   「双施放类型 8 条含声骸」与「已裁定留空 6 条仍为空」长期没真跑。按 C224 同法拆行恢复（口径一字未放宽）。
  && o.dualBad.length === 0 && o.pendBad.length === 0
  && o.loopBad.length === 0 && o.dupVal.length === 0 && o.loopEmpty === 0;
```

### 2.2 实跑读数（不是只看文案）

```
PASS C219 施放类型批3·四类落地  动作类型 25 条全为普攻（不符 0）｜双施放类型 8 条含声骸（不符 0）
                                ｜已裁定留空 6 条仍为空（被填了 0）｜结构/去重问题 0｜重复取值 0
                                ｜共鸣回路未判且不在冻结名单 0｜覆盖 1342/1352
```

### 2.3 反向自证两发（`data\角色-技能.js` 改坏 → 逐字节还原 `sha256 6e3f3dd1…`）

| 发 | 数据怎么改坏 | 修好版 C219 | 被吞版 C219（把两条判据写回行尾注释后） |
|---|---|---|---|
| **A · 冻结项被填** | `爱弥斯|e21` 补 `"castTypes":["共鸣技能"]`，同时摘掉 `仇远|延1` 的 castTypes（保 `withCast=1342`，否则计数判据先红） | **FAIL**：`已裁定留空 6 条仍为空（被填了 爱弥斯|e21=["共鸣技能"]）`（`失败 6 项 / 共 696`） | **PASS**（`失败 5 项`，C219 不在其中）← 同一行文案里明明写着「被填了 爱弥斯\|e21=…」却判绿 |
| **B · 双施放类型少写声骸** | `仇远|z11` 的 `["普攻","声骸"]` → `["普攻"]`（计数不变） | **FAIL**：`双施放类型 8 条含声骸（不符 仇远|z11=["普攻"]）`（`失败 5 项`） | ——（A 发已证吞掉形态） |

还原后复跑：**`全部通过 (696 项)`**，`git status data/` 干净。日志 `.jxai\tmp\maint\revA-fixed.txt` / `revA-buggy.txt` / `revB-fixed.txt` / `revA-green.txt`。

> A 发里修好版还有 C215/C224/C672/C678/C696 连带红（摘掉 `仇远|延1` 的 castTypes 会动计数与事件覆盖），B 发还有 C408/C488/C522 连带红（`z11` 的声骸施放类型是这些机制的读点）——**都不是本批要证的判据**，只作「同一处数据改坏的多处牙齿」如实记。

---

## 3. `unitBasis` 按实测反解武器谐振基座 ＋ 4 条注入卡不回退

### 3.1 病灶与改法（数据驱动、不认角色名、不放宽任何闸）

`installBare` 只清**面板**，**武器谐振的静态条目照样生效**（千般渡 `crit 0.12`〔承天 6 层〕+ `defIgnore 0.3`〔消耗载物〕；驭冕铸雷之权 `defIgnore 0.072×5 = 0.36`），而旧 `unitBasis()` 只复刻「角色 90 级基础 + 空面板 wpOf 副词条 + 突破」⇒ 公式比值与实测比值必然对不上（datagen 批只能手工改写 4 条，每次全量重生成被打回）。

改法（`baseline-gen.mjs` **+65 −10**、`baseline\core.mjs` **+5 −2**、`test-engine.mjs` **+4 −1**）：

1. `core.mjs` `hitDirect()` 两个返回分支各补一个 **`critRate` 读数**（引擎 `critRate = min(1, 基础 + 暴击累加)`）；**引擎 html 0 行改动**，命中算法未动（`critExp` 一个数解不出 cr 与 cd 两个未知量）。
2. `unitBasis(engine, cn, key, baseHit)`：基座改**以本卡实测基准伤害为准** —— `cr`=实测 `critRate`、`cd`=由 `critExp` 反解、`defIgn`=由 `defF` 反解（**只在非 0 时写进卡**，其余卡逐字节不动）；来源仍以「角色 + 副词条 + 突破」为底，差额单列「武器谐振/静态 X」并带 `空面板下 wpOf 武器 = <武器名>`；反解回代与实测对不上写 `basisNote`（fail-loud）。从「每角色一次」挪进注入卡循环（基座随**本卡技能**的实测基准伤害走）。
3. `unitFormula` 的 `def` 分支带基座 `defIgn`（`defF(i0+Δ)/defF(i0)`），`i0+Δ` 与引擎一样夹 0.9。

**`cmpUnit` 硬闸（`ratio === formulaValue` + 基座五项）一位未动。**

### 3.2 4 条注入卡：数值一位未动（集成侧独立对拍 `6357f97` vs 现工作树）

| 卡 | `expect.ratio` | `expect.formulaValue` | `expect.base` 五项 | `dmg` | `applied` | `basis` 变化 |
|---|---|---|---|---|---|---|
| `unit/景燃/r1/crit+0.1` | 1.044444444 = 1.044444444 | 1.044444444 = 1.044444444 | 同 | 同 | 同 | `cr 0.25`（同）＋新增 `defIgn 0.3`、`critTotal` 改「引擎实测 critRate…+ 武器谐振/静态 0.12」 |
| `unit/景燃/r1/cdm+0.2` | 1.044444444 = | 1.044444444 = | 同 | 同 | 同 | 同上 |
| `unit/景燃/r1/def+0.1` | 1.064318035 = | 1.064318035 = | 同 | 同 | 同 | `defIgn 0.3`、`formula = defF(0.3+0.1)/defF(0.3)` |
| `unit/奥古斯塔/z21/def+0.1` | 1.066899751 = | 1.066899751 = | 同 | 同 | 同 | `defIgn 0.36`、`formula = defF(0.36+0.1)/defF(0.36)` |

同角色另外 6 条 unit（景燃 `elem/deep` 与奥古斯塔 4 条）**只有 `basis` 字段/文案变化**，`ratio`/`formulaValue`/`base`/`dmg` 全部逐位相同 ⇒ **10/10 数值同=True**。

★ **如实记一处「文案降级」**：`expect.formula` 里原来的人工推导说明（例：`0.25=基础0.05+千般渡谐振暴击0.12（重击·承天6层，精炼1）+突破0.08（datagen专武接入）`）被**生成器通用式**取代（`critExp(0.25+0.1)/critExp(0.25)，critExp(cr)=1+min(1,cr)×(1.5−1)`）。**数值与口径未变**，但「为什么是这个基座」的解释改由 `basis.critTotal / basis.defIgnTotal`（含 `空面板下 wpOf 武器 = 千般渡`）承担 —— 这是把解释权从手写文案交给可复核的字段，不是丢信息。

---

## 4. 全量重生成（主库 HEAD 上跑）

```
node _scripts\baseline-gen.mjs --relock=verified --reason="maint v602 集成：C219 被吞判据恢复 + unitBasis 按实测反解武器谐振基座（全量重生成复核 4 条注入卡 ratio/formulaValue 不回退）"
manifest：_scripts\baseline\manifest.json（60 角色 / 296 单技能 / 181 对比 / 288 注入 / 418 轴）
```

| 项 | 读数 |
|---|---|
| 生成规模 | 60 / 296 / 181 / 288 / **418 轴**（输出轴 414 ＋ 预设 4） |
| 卡面 | **60 张卡去戳记（`generatedAt` / `engine.git`）后 0 内容差异**（脚本逐卡 JSON 比对） |
| 轴卡 | **418 张 rotation 与 cherry-pick 后逐字节相同** |
| 四条 KPI | **一位未动**：`plan_jin` 1,091,341 ｜ `plan_zanfei` 2,319,469 ｜ `plan_zanfei_50s_ref` 5,495,161 ｜ `plan_jin_60s_ref` 3,761,131 |
| `manifest.relock` | `mode=verified`、`reason` 见上；`history` 10 条、新条 `oldValues=[]`（**本轮无任何数值变动**；`REVERSE-PROOF` 残留 0） |
| `manifest.files` | **479 条**，480 件中 478 件 sha 与磁盘逐件相同（唯一「不同」是 `manifest.json` **记自己** 的历史值，属既定行为） |

### 4.1 ★ J-71 四张 rotation 卡的 `verifyNote` 已按原文逐字恢复

重生成照旧把四张 J-71 人工核验卡的 `verifyNote` 刷成生成器默认文案（既定行为）。恢复方式：用**重生成前**备份的字节写回，并同步 `manifest.files` 四项 `sha256`：

| 卡 | 恢复后 `sha256`（前 16） | 与 cherry-pick 后逐字节相同 |
|---|---|---|
| `rotation/秧秧·玄翎.multiKill@c0` | `57eb5a6a681a8a76` | ✓ |
| `rotation/秧秧·玄翎.multiNoKill@c0` | `bcf75dd2da0cb68f` | ✓ |
| `rotation/穗穗.feiC2@c1` | `75331c071b100964` | ✓ |
| `rotation/穗穗.feiC2@c3` | `be039243eaa09e4e` | ✓ |

恢复后 `git status` 里这四张卡**不再出现**（= 与 HEAD 逐字节相同），`manifest.files` 四条 sha 与现场逐件复核 `True`。

---

## 5. 五闸 / 九闸（完全访问档，主库）

| 闸 | 读数 | exit |
|---|---|---|
| `test-engine` | **全部通过 (696 项)** | 0 |
| `baseline-run` | **1244/1244 通过 ｜ 权威(verified) 漂移 0 ｜ 未核(pending) 漂移 0 ｜ 不适用(exempt) 1**，`结论：✓ 全绿`。闸0：60 角色卡 / **418 轴卡（输出轴 414 / 预设 4）** / 单技能 296 / 对比 181 / 注入 288 / exempt 1，文件面 **478**；闸1b 三处逐字相等；闸1c **verified 144 = 人工 4 + 自动升格 140**；闸2 反向自证 19 类 | 0 |
| `schema-check` | `S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过` | 0 |
| `phase-fields` | **464 条 rules（含通用块 14）· 踩点 0**、`RESULT: PASS` | 0 |
| `migrate-fingerprint --vs-archive _backup\datagen\post\fp-archive-datagen.json` | **命中 4233 行 ｜ 差异 0 行**、`结论：逐位等价` | 0 |
| **`verify-all --tag maint-final --vs-archive`（九闸）** | **9 项：9 通过 / 0 失败 / 0 跳过 ｜ 73.5s** —— `fingerprint` 4233 行/差 0 ｜ `vs-archive` 差 0 ｜ `baseline-run` 1244/1244·闸0 ✓·闸2 19/19 ｜ `test-engine` 696 ｜ `[SKIP] test-engine@sandbox`（另档补跑）｜ `schema-check` H=0 W73（S3 72 / S4 1）｜ `audit-duplicates` ⑥=0 ⑦=0 ｜ `audit-role-branches` 真分支 0 ｜ `phase-fields` 踩点 0 ｜ `domtest` 9/9 | 0 |



### 5.2 交付 HEAD 复跑

文档提交 `7fef99f8`（Markdown-only：报告 + AGENTS/MEMORY/WORKLOG/112/98，**受测件 0 行**）后再跑一次九闸：`verify-all --tag maint-final-head --vs-archive <当前主库档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 72.4s**，逐项读数与 §5 那一轮**逐字相同**（`fingerprint` 4233/差 0｜`vs-archive` 差 0｜`baseline-run` 1244/1244·闸0 ✓·闸2 19/19｜`test-engine` 696｜`schema-check` H=0 W73（S3 72 / S4 1）｜⑥=0 ⑦=0｜真分支 0｜踩点 0｜`domtest` 9/9）；明细 `_work\verify\maint-final-head\*`；跑后 `git status` 只剩两个既有未跟踪项 ⇒ **受测件 0 变动**。**最终 HEAD `7fef99f8`**（Markdown-only）。

明细：`_work\verify\maint-final\*.log`；终端日志 `.jxai\tmp\maint\{te-pre,br,schema,phase,fp-vs,verify-all}.txt`。

跑完九闸后 `git status --porcelain` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**。

### 5.1 指纹归因（vs 当前主库指纹档）

- 当前主库指纹档 = `_backup\datagen\post\fp-archive-datagen.json`（tag `datagen`、git `e00a7c9`、`htmlSha 2019e41f…`、60 角色 / 236 段 / 4233 行 / 事件 27）。
- 本批 **`鸣潮伤害模拟器.html` 0 行、`data/` 0 行** ⇒ `htmlSha` 与数据输入全同 ⇒ **4233 行 · 差异 0 · 硬失败 0** 是**预期内的真等价**（不是「没覆盖」：这批根本不改数字，`baseline-run` 1244/1244 与四 KPI 一位未动同时成立）。
- 因此**不另拍新指纹档**（数字面与 datagen 档逐位相同；再拍一份只会多一个 tag 差异）。`basis` 文案变化**不在指纹口径内**（指纹只记每击 `dmg`/`buffIds`/`cum`/`effTotal`）—— 这也是「`basis` 变化不进 `oldValues`」的原因，见 §7 已知限制。

---

## 6. 反向自证汇总（3 发，全部逐字节还原）

| 发 | 改坏什么 | 应红且实测 | 还原后 |
|---|---|---|---|
| **A** | 数据：`爱弥斯|e21` 补 castTypes ＋ 摘 `仇远|延1` castTypes | 修好版 **C219 FAIL**（`被填了 爱弥斯|e21=["共鸣技能"]`）；**被吞版 C219 PASS** | `sha256 6e3f3dd1…` 还原 ⇒ `全部通过 (696 项)` |
| **B** | 数据：`仇远|z11` 少写声骸 | 修好版 **C219 FAIL**（`不符 仇远|z11=["普攻"]`） | 同上还原 ⇒ 复绿 |
| **C** | 生成器：`unitBasis(eng, cn, key, base)` → `unitBasis(eng, cn, key, null)`（摘掉反解）＋ 只重生成 景燃/奥古斯塔 | `baseline-run` **1240/1244**，权威 1（`unit/奥古斯塔/z21/def+0.1`）＋ 未核 3（`unit/景燃/r1/{crit,cdm,def}`） | `git checkout` 五件（生成器/两卡/manifest/checklist）与 HEAD 逐件相同 ⇒ **1244/1244 · 漂移 0/0 · exempt 1** |

日志：`revA-fixed.txt` / `revA-buggy.txt` / `revB-fixed.txt` / `revA-green.txt` / `revC-gen.txt` / `revC-br.txt` / `revC-green.txt`。

---

## 7. 两档：受限令牌档（子会话）＋ 受测件哈希

### 7.1 受限令牌档（子会话 `1b38df7d3df2d9b87b`，`workspace-write`，工作区 = 项目根）

- **HEAD 跑前 = 跑后 = `227127a`**（未变）；**未申请提权、无 git 写操作**。
- ★ **如实记一处时间窗重叠**：子会话「跑前」快照（19:06:05 前后）`git status --porcelain` = 干净的（只有两个既有未跟踪项 `?? _export/` / `?? ui-v2.zip`），但**在它起第一道闸之前、即 19:06:26–19:06:57 这半分钟里，父会话（本会话）正在回写末位文档** ⇒ 跑后 status 多出 5 个 ` M`（`AGENTS.md` / `_memory/MEMORY.md` / `_memory/WORKLOG.md` / `机制交流/112-…` / `机制交流/98-…`，`git diff --stat` = `5 files changed, 44 insertions(+), 1 deletion(-)`）。这 5 份是**文档**，不在任何一道闸的读入口径内；它们的 mtime（19:06:26~19:06:57）**早于第一道闸的产物** `test-engine.txt`（19:08:48），且四闸期间受测件 **sha256 0 变动**（见下）⇒ 结论不受影响。子会话按要求**没有回退**这些改动（如实上报）。
- 四闸**串行**、全 exit 0：

| 闸 | 受限令牌档原文末行 | exit |
|---|---|---|
| `test-engine` | **`全部通过 (696 项)`**，行首 `FAIL` 0 | 0 |
| `baseline-run` | **`汇总：1244/1244 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 7707 ms`**、`结论：✓ 全绿（退出码 0）`；闸0 `60 角色卡 / 418 轴卡（输出轴 414 / 预设 4）/ 296 / 181 / 288 / exempt 1`、文件面 478；汇总计数断言 `注入 288 + exempt 1 = 289；输出轴 414 + 预设 4 = 418`；闸1c `verified 144 张 = 人工 4 + 140` | 0 |
| `schema-check` | **`S3：H 0 ｜ W 72`**、**`S4：H 0 ｜ W 1`**、**`S5：H 0 ｜ W 0`**（S0/S0b/S1/S2 均 `H 0 ｜ W 0`）、`结论：结构契约通过` | 0 |
| `migrate-fingerprint --vs-archive _backup\datagen\post\fp-archive-datagen.json` | **`合计：命中 4233 行（阈值 |Δ| < 1e-9）｜差异 0 行`**、`结论：逐位等价 ✅` | 0 |

- **受测件哈希**：集合 = `git ls-files`（去掉 109 项排除：`ui-v2/dist/`、`_export/`、`_backup/`、`_work/`、`.jxai/`、`node_modules`、`ui-v2.zip` 等）⇒ **1263 件 / 38,114,538 B**，起跑前 `hashes-before.json`（19:07:54）与收尾 `hashes-after.json`（19:11:41）逐件比对：**changed 0 / missing 0 / added 0**（1263/1263 `sha256` 逐位相同、总字节 Δ 0、unreadable 0）。**唯一 mtime 变化** = `_scripts\baseline\report\manual-checklist.md`（`19:09:59` = 本档 `baseline-run` 结束那一刻，`baseline-run` 会重写这张 checklist），**sha256 与字节数完全相同**（`d08f0e18…` / 261,342 B）⇒ **内容 0 变动**。
- **3 条 EPERM 子判据（跳过 ≠ 通过）**：`C454` 的 **CLI 层**（`spawnSync 被拒：EPERM spawnSync C:\Program Files\nodejs\node.exe EPERM`，函数级三条拒绝路径照旧硬判）、`C672` **④ 旧轴**（牙齿探针 = true）、`C678` **④ 指纹**（牙齿探针 = true）—— 三处正文都写明「环境不支持 → 跳过、跳过 ≠ 通过」。**完全访问档（本会话主库那一轮）`test-engine` 696 项里 `EPERM` 出现 0 次** ⇒ 这三条子判据已在完全访问档**真跑**。
- **两档末行项数一致**：`696 = 696`、`1244 = 1244`、`4233 = 4233`。
- 环境备注（非失败）：子会话首版取证脚本用 `execFileSync('git')` 也吃到同一个 `EPERM`（受限令牌禁子进程），改为「PowerShell 预生成 `git ls-files` 清单 + node 只读算哈希」后完成 —— 同样未提权、未改受测件。
- 日志：`.jxai\tmp\maint-sandbox\{test-engine,baseline-run,schema-check,fingerprint}.txt`、`hashes-{before,after}.json`、`hash-set.mjs`、`ls-files.txt`。

---

## 8. 登记 / 边界 / 没做什么

| 项 | 结论 |
|---|---|
| `DATA_APPROX` | **+0 / −0**（仍 **27 / wired 13**）；本批是测试/生成器维护，不是近似机制 |
| 新增 J | **无** |
| C 号 | 本会话**不新增 C**；C219 判据口径一字未改（只把被注释掉的两条接回布尔式） |
| `ui-v2` | **0 行** ⇒ 未跑 UI 测试、**未构建 dist** |
| 引擎 html / `data/` | **0 行**（`core.mjs` 只多带一个 `critRate` **读数**，属测试侧桥接） |
| 已知限制（保留，交后续批） | ① `relockDiff` 只比「旧档里已存在的数字路径」⇒ 新增 `basis.defIgn` 与字符串 `formula` 不进 `oldValues`，这 10 条 unit 的 basis/文案变化只能靠本报告 §3.2 ＋ `manual-checklist` 文案核对（要根治得改留痕工具语义，本批未动）。② J-71 四卡 `verifyNote` 每次全量重生成都会被打回（既定行为，已恢复）；根治需让 `inheritMarks` 连 `verifyNote` 一起按 id 继承，属另一批。③ `unitBasis` 反解依赖 `critRate>0`：若某角色实测暴击率为 0，`cd` 解不出 ⇒ 自动退回旧口径并把原因写进 `basisNote`（当前 60 人无人命中）。 |
| 未做 | 未构建 dist、未碰 `_export/` 与 `ui-v2.zip`、**未推送**（仓库无远程）；未改引擎/数据/ui-v2 |