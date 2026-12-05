# 最后事件欠账集成报告（evlast · C676 / C678 / C677）

- 派单：数字助理 **2026-12-05 22:49**（本会话为**最后事件欠账唯一集成会话**）
- 主库：`C:\002START\鸣潮伤害模拟器2`，起点 **`2dfd1e3`**（`docs: record ui-v2 remaining-event offline build`）
- 三路克隆与分支：
  - `C:\002START\ww-parallel\lane-a21` / `parallel/a21` / **`21c40da`**（洛瑟菈 a21 动态伤害类型，C676）
  - `C:\002START\ww-parallel\lane-evcov2` / `parallel/evcov2` / **`e97f37c`**（事件目标键 + modeSwitch 长轴指纹，C678）
  - `C:\002START\ww-parallel\lane-hp` / `parallel/hp` / **`a6467a6`**（角色当前 HP 简单状态，C677）
- 三路 `merge-base` **逐个核实同为 `2dfd1e3`**；只做 `git fetch` + 逐层 cherry-pick（**a21 → evcov2 → hp**），每层先跑 `test-engine` / `baseline-run` / `schema-check` / `phase-fields` / `migrate-fingerprint`。
- **C 编号一字未改**，本会话不新增 C；仓库无远程、**未推送**；**未构建** `ui-v2/dist`；**未夹带** `_export/`、`ui-v2.zip`。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 提交 | `5987d88`（认领）→ `7f57353`（a21 C676，13 文件 +399 −334，**1 冲突**）→ `3773d0c`（evcov2 C678，72 文件 +2991 −581，**6 冲突**；含 L2 全量重生成）→ `fb1ae82`（hp C677，6 文件 +489 −5，**3 冲突**）→ `476e508`（终态全量重生成，61 文件 +253 −301，60 卡仅戳记）→ docs |
| 编号 | **C676 / C678 / C677 一字未改**；112 落 **§7.143**、98 落 **§52** |
| 逐层五闸 | L1 **672** / **1216/1216·漂移 0/0·exempt 1**（闸0 60/**390**/296/181/288/1）/ **H=0 W73** / **447 rules·踩点 0** / 指纹 **4156·差 0**｜L2 **673** / **1217/1217**（闸0 60/**391**）/ **H=0 W73** / **447·0** / 指纹 **4229·内部差 0**（vs evremain = 58 行/61 硬失败，全部有意）｜L3 **674** / **1217/1217** / **H=0 W73** / **447·0** / **4229·0**（同上） |
| 终态重生成 | 60 角色 / 296 单技能 / 181 对比 / 288 注入 / **391 轴**；**60 卡去戳记 0 内容差异**；四条 KPI **一位未动**（`1,091,341` / `2,319,469` / `5,495,161` / `3,761,131`） |
| 新卡 | `洛瑟菈@c3.lsModeLong` **3,232,345**（60.4s / 85 行 / 12 `modeSwitch` / 73 命中）；`丹瑾@c1.evcovLong` **1,176,792**（+135,489）；`msSklKeep` **120,475**、`msSklCut` **76,336**（各 +969） |
| 指纹 | 新档 **60 角色 / 236 段轴 / 4229 行 / 事件 27**（tag `evlast`、git `476e508`）；自比 **差 0 / 硬失败 0**；对 `evremain` = **58 `ROW_DIFF` + 1 `EVENT_DIFF` + 1 `CUM_DIFF` + 1 `AXIS_NEW`**，全部归因（§5） |
| 九闸 | `verify-all --tag evlast-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 57.9s**（§7） |
| 登记 | **无新增 J**；`DATA_APPROX` **+0 / −0**（仍 **28 / wired 13**） |

---

## 1. 逐层合入与冲突（全按语义解）

### 1.1 L1 · a21（C676）

`git cherry-pick 21c40da` → **`7f57353`**。

- 冲突 **1 处**：`_memory/WORKLOG.md`（本会话认领行 vs lane 结案行）⇒ **两行全留**（认领在上、结案在下）。
- 自动合并：`data\机制-修正.js` 只把 `a21` 加进 C673 现有 `DATA_MODS.when.skills`（`["a11","a21","a41"]`），`castTypes` 未动；`_scripts\test-engine.mjs` 追加 C676 四组；生成件（洛瑟菈卡 / 4 张 rotation / manifest / checklist）按 lane 产物落入。
- 本层闸：`test-engine` **672**；`baseline-run` **1216/1216**（闸0 60/**390**/296/181/288/1、闸2 19/19）；schema **H=0 W73**；`phase-fields` **447 rules·踩点 0**；指纹对 `evremain` **4156 行·差 0**。
- 数值：`msSklKeep` 119,506 → **120,475**、`msSklCut` 75,367 → **76,336**（同一发 a21 7,055.99 → 8,025.22，**各 +969**）；其余 388 张轴卡 0 漂移。

### 1.2 L2 · evcov2（C678）

`git cherry-pick e97f37c` → **`3773d0c`**（含 L2 全量重生成）。

| 冲突文件 | 解法 |
|---|---|
| `_scripts/test-engine.mjs` | 尾块 **C676 → C678** 拼接（删标记、`node --check` + 673 项实证） |
| `_memory/MEMORY.md` | a21 结案 + evcov2 开工/结案**三条目全留** |
| `_memory/WORKLOG.md` | 认领行 + a21 行 + evcov2 行**全留** |
| `_scripts/baseline/cards/洛瑟菈.json` | 取 theirs，随后**全量重生成**归一 |
| `_scripts/baseline/manifest.json` | 取 theirs，随后**全量重生成**归一 |
| `_scripts/baseline/report/manual-checklist.md` | 取 theirs，随后**全量重生成**归一 |

自动合并并逐处核过：`鸣潮伤害模拟器.html` 的 `canonTargetKey` 通用别名归一口（`"怪"/"默认怪" → currentTargetKey()`，+4 行）；`_scripts/baseline-gen.mjs` 同时含 **a21 说明文字**与 **`buildModeSwitchCoverageRows` / `lsModeLong`**；`_scripts/migrate-fingerprint.mjs` 的 `eventSegments`；`_scripts/event-coverage.mjs` 新增共享 85 行表；`丹瑾.evcovLong` 与 `洛瑟菈.lsModeLong` 轴卡。

- 本层重生成后闸：`test-engine` **673**；`baseline-run` **1217/1217**（闸0 60/**391**/296/181/288/1、闸2 19/19）；schema **H=0 W73**；`phase-fields` **447·0**；指纹内部 **4229 行·差 0**，对 `evremain` = **58 行 / 61 硬失败**（有意，§5）。

### 1.3 L3 · hp（C677）

`git cherry-pick a6467a6` → **`fb1ae82`**。

- 冲突 **3 处**：`_scripts/test-engine.mjs`（尾块 **C676 → C678 → C677** 拼接）、`_memory/MEMORY.md`（hp 结案条目并入，三组条目全留）、`_memory/WORKLOG.md`（认领 + 三路行全留）。
- 自动合并：`鸣潮伤害模拟器.html`（`_HP_LEDGER/_mkHpLedger/_hpOf/_hpEventWrite`、`initTeam` 建账、`_fireEvent` 唯一写点、`Mech.hpEvent/hpView/hpOf`、`runSimulation().hp`，+116 行）与 `canonTargetKey` 改动**互不重叠**；`data\机制-状态.js` 的 `_axis` 末尾追加 `hpInit/hpCap`（+17 行）。
- 本层闸：`test-engine` **674**；`baseline-run` **1217/1217**（读数不变）；schema **H=0 W73**；`phase-fields` **447·0**；指纹 **4229·0**、对 `evremain` 仍 58/61（hp 不消费 `hpAfter`，条件不达）。

---

## 2. 终态全量重生成

命令（L2 与终态各一次）：

```powershell
node _scripts\baseline-gen.mjs --relock=verified --reason="…"
```

- 终态：**60 / 296 / 181 / 288 / 391 轴**；`manifest.counts` 六项与磁盘逐项相等；文件面 **452** 件全部在位可解析。
- **60 张角色卡去掉 `generatedAt`/`engine` 戳记后 0 内容差异**（逐张 JSON 比对）。
- **391 张轴卡在终态重生成中逐字节不变**（HP 不产生基准卡数值变化）。
- `relock.history` 保留本批痕迹（10 条滚动）：
  - 终态条目（oldValues 0，仅戳记）；
  - L2 集成条目：`洛瑟菈@c3.lsModeLong` **8 处** `3,226,529 → 3,232,345`（**a21 跨 lane 交互**，§6）；
  - lane a21 条目（**2 文件 / 6 处** `119,506→120,475`、`75,367→76,336`，在 manifest 冲突时按日志语义并入）；
  - lane evcov2 条目：`丹瑾@c1.evcovLong` **63 处** `1,041,303 → 1,176,792`（目标键修复）。
- 四条 KPI：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— **一位未动**。

---

## 3. 新卡与数值面

| 卡 | 数值 | 说明 |
|---|---:|---|
| `rotation/洛瑟菈@c3.lsModeLong` | **3,232,345** | 60.4s / 85 行 / 12 `modeSwitch`（声骸 6 / 霜渐 6）/ 73 命中；事件行零命中 |
| `rotation/丹瑾@c1.evcovLong` | **1,176,792** | 89 命中 / 15 事件 / effTotal 35,895.817 不变；官方面板 +135,489 |
| `rotation/洛瑟菈@c3.msSklKeep` | **120,475** | a21 动态类型 +969 |
| `rotation/洛瑟菈@c3.msSklCut` | **76,336** | 同上 +969 |
| 其余 387 张 | — | 终态重生成 0 数值漂移 |

---

## 4. 反向自证（lane 内已做，集成后复跑闸即证）

- **C676**：摘 `a21` ⇒ C673/C676 红；还原后 672 复绿（lane 实测）。
- **C678**：目标键别名臂 ⇄ monId 臂命中逐位相同；未知目标 Δcum **135,488.924237** 且不吃 `qx_c1_fix`；去全部/去切声骸/去切霜渐三臂 Σ逐行=Δ累计；改窗口旁路账必须 `EVENT_DIFF`。
- **C677**：文件级摘 `Mech.hpEvent` 调用 ⇒ **唯一 C677 红**；in-test 摘 `hpEvent` ⇒ HP 停住、`__HP_LOG` 0 条，`finally` 还原后逐位相同。
- 集成层未再改生产件（除生成件戳记），三层闸的项数与读数与 lane 自测**逐项一致**（唯一增量来自跨 lane 交互，见 §6）。

---

## 5. 指纹归因（vs `_backup\evremain\post\fp-archive-evremain.json`，235 段 / 4156 行 / 15 事件）

新档：`_backup\evlast\post\fp-archive-evlast.json`（**tag `evlast`、git `476e508`、60 角色 / 236 段轴 / 4229 行 / 事件 27**）；对新档自比 **差 0 / 硬失败 0**。

| 类型 | 条数 | 内容 | 归因 |
|---|---:|---|---|
| `ROW_DIFF` | **58** | 全在丹瑾 `evcovLong` 链 1；首行 t=20 `a01` **1,998.085 → 63,821.740**，末行 t=60.4 `z11` **3,545.617 → 3,657.893**；比值 1.010337 ~ 194.253 | `canonTargetKey("怪")` 归到当前 `340000331` 后，`qx_c1_fix` 首次落地、【虚无绞痕】与 `mlhy_p3a/b` 进入当前目标 |
| `CUM_DIFF` | **1** | 丹瑾链 1 累计 **127,252.81220579708 → 198,349.97712210612**（+71,097.16491630905） | **Σ 58 行差值 = 71,097.1649163092**，残差 **1.5e-10** ⇒ 无暗行 |
| `EVENT_DIFF` | **1** | 事件 #6 `lockOn@20`：`log.target` / `attached[0].target` **`"怪" → "340000331"`**；`rules` 仍 3、`targetRes` 不变 | 目标键归一；事件本身零命中，命中/累计/效应该条 0 变 |
| `AXIS_NEW` | **1** | 洛瑟菈 `lsModeLong@3`（85 行 / 12 事件 / 73 命中 / **3,232,345**） | C678 新增事件段；事件行与 `cleared/windows` 旁路账进 FNV |
| 其余 | — | 旧 **234 段默认轴**签名、累计、行数 **0 漂移**；既有 5 段显式重录仍逐位成立 | 无 |

> C678 新段是**唯一**让洛瑟菈 `modeSwitch` 进入指纹的入口；默认 234 段 0 漂移不代表模态窗口已被长轴覆盖，该性质由本段 + C678 ②③ 承担。

---

## 6. 跨 lane 交互归因（a21 × evcov2）

`lsModeLong` 是 evcov2 在**没有 a21 规则**的树上生成的（lane 卡片 **3,226,529**）。集成后终态 **3,232,345**，差 **+5,815.376475802623**。用探针（`.jxai\tmp\evlast\final\probe-a21.mjs`）现场把 `DATA_MODS.when.skills` 退回 `["a11","a41"]` 对拍：

- 变化行 **6 行**，全是 `a21`（t=3.4 / 13.4 / 23.4 / 33.4 / 43.4 / 53.4）；
- 每行 **8,606.757184 → 9,575.986597**，差 **+969.2294126336383**；
- **Σ 6 行 = 5,815.37647580183**，与卡片 Δ 残差 **8e-10**；还原后 `cum` 逐位回到 3,232,344.798538206（`restored=true`）。

对 lane 的 evcov2 指纹档（`_backup\evcov2\post\fp-archive-evcov2.json`）比对：**6 条 `ROW_DIFF` + 1 条 `CUM_DIFF`**，正是这 6 行 a21（指纹主伤归一后每行 +219.364067 / +186.002330），链 3 指纹累计 596,315.2159202041 → 597,564.6768471608（+1,249.46092695673）——**同一批 6 行**，只是指纹口径与面板口径不同。该交互不是冲突、是语义叠加：**C676 让 a21 在声骸模态变成声骸技能伤害 ⇒ 吃到 `ls_gy_skl` 等声骸窗**，与 a21 lane 的 `msSkl*` +969 同一乘区来源。

---

## 7. 九闸（`verify-all --tag evlast-final --vs-archive <新档>`）

| 闸 | 结果 |
|---|---|
| fingerprint | **4229 行 / 差异 0** |
| vs-archive | **差异 0** |
| baseline-run | **1217/1217**｜闸0 ✓（60/391/296/181/288/1）｜闸2 **19/19** |
| test-engine | **674 项** |
| schema-check | **H=0｜W 73（S3 72 / S4 1）** |
| audit-duplicates | **⑥=0 / ⑦=0** |
| audit-role-branches | **真分支 0** |
| phase-fields | **踩点 0 / PASS** |
| domtest | **9/9** |

**9 通过 / 0 失败 / 0 跳过 · 57.9s**；明细 `_work\verify\evlast-final\*.log`。

**交付 HEAD 复跑**：docs 提交后 `--tag evlast-final-head` ⇒ **9 通过 / 0 失败 / 0 跳过 · 57.6s**，逐项读数逐字相同（该提交只含文档回写与 manifest 历史 / checklist 抬头，受测件内容 0 变动）。

---

## 8. 受限令牌档（`workspace-write` 子会话）

子会话 **`f416ef51dc05fca2e3`**（`workspace-write`，工作区 = 项目根，HEAD `476e508` 跑前=跑后；docs 提交前，docs 只改文档与 manifest 历史 / checklist 抬头，受测件内容不变）串行四闸 + 12 件受测件哈希：

| 闸 | exit | 末行摘要 |
|---|---:|---|
| `test-engine` | 0 | **全部通过 (674 项)** / FAIL 0 |
| `baseline-run` | 0 | **1217/1217 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1**（闸0 60/391/296/181/288/1、闸1b 逐字、闸2 19/19） |
| `schema-check` | 0 | **结论：结构契约通过**（S0~S5 H 全 0；**H=0、W=73**） |
| `migrate-fingerprint --vs-archive <新档>` | 0 | **60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0** |

- **12 件受测件**（html / `机制-状态.js` / `机制-修正.js` / `增益-BUFFS.js` / `test-engine.mjs` / `baseline-gen.mjs` / `schema-check.mjs` / `phase-fields.mjs` / `migrate-fingerprint.mjs` / `event-coverage.mjs` / `manifest.json` / `洛瑟菈.lsModeLong@c3.json`）：**sha256 + 字节跑前=跑后，0 项不一致**。
- **3 个子判据跳过**（同一根因 `EPERM spawnSync`，**跳过 ≠ 通过**）：`C454` CLI 退出码、`C672` ④旧轴 0 漂移、`C678` ④指纹旧轴 0 漂移；三条的其余子判据照旧硬判 PASS，且**同一判据在完全访问档 L2/L3 已真跑**（`test-engine` 673/674 全绿）。
- HEAD 跑前=跑后 `476e508`；`git status` 跑窗内唯一新增 = 本会话并行回写的 `机制交流/98-近似机制清单.md`（+14 行 §52，四闸对该文件只有 `readFile`、无写入口），**受测件 0 变动**。
- 日志：`.jxai\tmp\evlast\sandbox\`（`g1-test-engine.txt` / `g2-baseline-run.txt` / `g3-schema-check.txt` / `g4-migrate-fingerprint.txt` / `hash_before.json` / `hash_after.json` / `SUMMARY.md`）。

---

## 9. 边界（照实登记）

1. **a21 动态类型已做**：只影响 `a21` 的**伤害类型**（声骸/普攻），`castTypes` 仍是 `[共鸣解放]`；追忆不承载「普攻/闪反/空攻/变奏 → 溯念留形/追忆/硬切」的技能替换；蒙太奇 `forNext` ⇒ 单角色轴结构性 0。
2. **HP 是简单状态**：只记 `{now,max}`；无死亡/倒地判定、无受击伤害换算、无护盾/治疗/减伤；`hpAfter` 只在 `damaged`/`revive` 生效，其它三类事件带它**不写**；`hpMax` 取轴级输入 `hpCap`（不是 `panel.life`）；`runSimulation().hp` 与 `__HP_LOG` 不进 `__EV_LOG`、不进指纹/基线。
3. **目标键别名**：`"怪"/"默认怪" = 当前目标`；多怪队列下不表示全队列；未知名仍 fail-closed。
4. **指纹覆盖**：`lsModeLong` 只有洛瑟菈链 3 一段；事件行与窗口旁路账已进 FNV，但**默认 234 段仍不含事件**；洛瑟菈默认轴仍不在 `AXES` 的 `modeSwitch` 形状里。
5. **条件不达**：hp 的指纹/基线 0 差异属条件不达（现有数据无 `hpAfter` 消费者），守门 = C677 + 文件级摘写入口反向；a21 的 `msSkl*` 数值变化只在 `baseline-run` 卡网，不在指纹 AXES。
6. **登记**：无新增 J；`DATA_APPROX` **+0/−0**（仍 **28 / wired 13**）。
7. **仓库边界**：未构建 `ui-v2/dist`、未跑 ui-v2 全量（本批 0 行 ui-v2 改动）、未夹带 `_export/` 与 `ui-v2.zip`、未推送（仓库无远程）。

---

## 10. 材料

- lane 报告：`_work\parallel-lane-a21.md`、`_work\parallel-lane-evcov2.md`、`_work\parallel-lane-hp.md`（随三笔提交入库）
- 闸日志：`.jxai\tmp\evlast\L1|L2|L3|final\*`
- 九闸明细：`_work\verify\evlast-final\*`
- 指纹新档：`_backup\evlast\post\fp-archive-evlast.json`
- 文档回写：`AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、112 号 **§7.143**、98 号 **§52**