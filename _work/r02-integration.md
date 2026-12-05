# r02 唯一集成 —— **飞阙倍率结论核销 ＋ C689 守口径**

- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 主库起点：**`d075c7c782ce6c4fe7e05ff60d3dbd1e7ccdeb66`**
- lane：`C:\002START\ww-parallel\lane-r02`，分支 `parallel/r02`，tip **`2f5303d8a383be21e14f986fd4b964e1544b2676`**
- lane 两笔：**`a2c2a83a36374fd4ed28ac56ca104914c58ce18e`**（C689＋`_docs`＋报告）→ **`2f5303d8a383be21e14f986fd4b964e1544b2676`**（复跑读数）
- 派单：数字助理 **2026-12-06 04:45**
- 边界：**不构建** `ui-v2/dist`、不夹带 `_export/` 与 `ui-v2.zip`、**不推送**；生产 `data/`、引擎、baseline **0 改动**。

---

## 0. 结论先行

| 项 | 结论 |
|---|---|
| **飞阙倍率** | **已核实 `r02.mult = 11.37` 正确**；`20.74` 是 `_scripts\_appfeng-cache\1311.json` `skillInfo[飞阙伤害].array` 的**第 20 行（index 19）**，不是 Lv10。技能 `max:10`，**Lv10 = 第 10 行（index 9）= 11.37%**。 |
| **生产件** | `data\角色-技能.js`、`鸣潮伤害模拟器.html`、`_scripts\baseline\**` **0 改动**；不重锁、不拍新指纹档。 |
| **新增守门** | **C689**（`_scripts\test-engine.mjs` **+201 行**）：权威表契约／nanoka 第二源／手工录入源／生成器源码锚／手写=自动同源／倍率连乘／旧值反向／覆盖面／内存反向自证。`test-engine` **684 → 685**。 |
| **五闸** | `test-engine` **685**｜`baseline-run` **1231/1231 · 漂移 0/0 · exempt 1**｜`schema-check` **H=0 · W=73**｜`phase-fields` **457 rules · 24 档位 · 44 字段 · 踩点 0**｜指纹 **236 段 / 4233 行 / 事件 27 · 差异 0 · 硬失败 0**。 |
| **九闸** | `verify-all --tag r02-final --vs-archive _backup\sfheart\post\fp-archive-sfheart.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 60.4s**。 |
| **受限令牌档** | 权威子会话 **`0e58341f97d2e6714d`**（`workspace-write`）串行四闸**全 exit 0**；**22 件**列明受测输入 SHA-256＋字节数跑前=跑后，**changed/missing/added 全 0**；3 条 EPERM 子判据跳过，**跳过 ≠ 通过**，完全访问档已真跑。 |
| **历史销账** | `_work\sfheart-integration.md`、112 号 **§7.151/§7.152**、98 号 **§59/§60** 已把“倍率口径差”改为“历史待办已核销：11.37 正确、20.74 为第 20 行误读”，保留当时误读事实。 |

---

## 1. 起点与合入

`git fetch C:\002START\ww-parallel\lane-r02 parallel/r02:refs/remotes/lane-r02/parallel/r02` 后实测：

- merge-base：**`ffb06d057556cfd4ff6c03d4cf9ebe547e025698`**（lane 基线，主库当时已在其后推进文档）；
- `HEAD..lane-r02/parallel/r02` 共 **2 笔**，按顺序 cherry-pick，**0 冲突**；
- 主库提交：**`96fa6f9`**（认领）→ **`c4f9f8d`**（C689＋`_docs`＋lane 报告，3 文件 **+381**）→ **`62bd3ef`**（lane 复跑读数，1 文件 **+15 −2**）。

> 派单写的 `2f5303d8` 是 lane tip；真正新增 C689 的是其父提交 `a2c2a83`。本会话按两笔顺序合入，避免只拿到报告而漏掉测试。

---

## 2. 证据链（四条独立证据）

1. **权威表行 ↔ 等级**：`1311.json` `skill[3]`【引枢作清辉】`max:10`；`skillInfo[飞阙伤害].array` 共 20 行，第 10 行 `11.37%`、第 20 行 `20.74%`。
2. **生成器口径**：`_scripts\build-skills.cjs` 取 `si.array[9]` **4 处**，`array[19]` **0 处**。
3. **全库交叉核验**：60 角色缓存表 × 生产 `DATA_SKILLS_DB`，非零 `hits` **1243 条**；与第 10 行逐位相同 **1210 条**，只与第 20 行相同 **0 条**。
4. **独立第二源**：`_scripts\afyg\nanoka\心.json` 页面显示 **11.37%**；底层 `rate_lv[9]=1137`、`rate_lv[19]=2074`。

**心 `r01` 旁证**：`hits [80.51,90.57,60.38,100.64,70.45,1610.12]` = 万阙垂天第 10 行六段，`mult 2012.67` = 六段和；第 20 行和 `3672.91` 从未进生产。

---

## 3. C689 与反向自证

C689 不把“今天的实测”当期望，而是守**相对量／结构量**：

| 组 | 判据 |
|---|---|
| ① 权威表 | `max===10`、20 行形状；第 10 行 = 生产 `mult`、第 20 行 ≠ 生产；`r01` 六段 = 第 10 行且 `mult` = 逐段和 |
| ② nanoka | 显示值 = 生产；`rate_lv[9]/100` = 生产；`rate_lv[19]/100` ≠ 生产 |
| ③ 录入源 | `_scripts\_new_chars.json` 的 `r02.mult/hits` = 生产 |
| ④ 生成器锚 | `si.array[9]` ≥2 处、`array[19]` 0 处 |
| ⑤ 手写=自动 | `SKILLS['心']` 中 `r02` 恰 1 条；同刻 tick 与手写飞阙 `dmg/coop/auto` 逐位相同 |
| ⑥ 倍率连乘 | 内存改成 20.74 ⇒ 每道飞阙恰 ×`20.74/11.37`，非 `r02` 行不动，`cum` 差 = Σ行差；还原逐位回来 |
| ⑦ 旧值反向 | 生产 `mult` 必须 ≠ 第 20 行值；三处副本一致；改成 20.74 确实会改数字 |
| ⑧ 覆盖面 | `chilingOn` 有 `r02` 行、`chilingOff` 0 条；指纹 `AXES.心` 有手写 `[5.5,"心","r02"]` |
| ⑨ 内存反向 | `emit→a01` 后 tick 不再产 `r02`；影子表 `dup 2` 被抓；两项还原后逐位回起点 |

lane 已做文件级反向：把 `r02` 改成 20.74 ⇒ `test-engine` **3 红**（C689/C672/C678）、`baseline-run` **1221/1231**、指纹 **8 差异行 / 16 硬失败**；逐字节还原后复绿。主库合入后未改生产件，C689 在 685 项中通过。

---

## 4. 五闸（完全访问档）

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02\final\`

| 闸 | exit | 原始摘要 |
|---|---:|---|
| `test-engine` | **0** | `全部通过 (685 项)`；FAIL 0 |
| `baseline-run` | **0** | `汇总：1231/1231 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；闸0 `60/405（输出轴 401＋预设 4）/296/181/288/1`、文件面 465；闸1b 三处逐字；闸2 19/19 |
| `schema-check` | **0** | `结论：结构契约通过`；S3 H0/W72、S4 H0/W1，合计 **H=0 · W=73** |
| `phase-fields` | **0** | `RESULT: PASS —— 踩点 0 条`；**457 rules（通用块 14/7）／53 角色／24 档位／44 字段** |
| `migrate-fingerprint --vs-archive _backup\sfheart\post\fp-archive-sfheart.json` | **0** | `结果：60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0` |

四条 KPI 一位未动：**1,091,341 / 2,319,469 / 5,495,161 / 3,761,131**。

---

## 5. 九闸（`r02-final`）

命令：

```powershell
node _scripts\verify-all.mjs --tag r02-final --vs-archive _backup\sfheart\post\fp-archive-sfheart.json
```

```text
[PASS] fingerprint          4233 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1231/1231 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          685 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 73（S3 72 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜耗时 60.4s
```

明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\r02-final\*.log`。

---

## 6. 为什么不重锁、不拍新档

- `data\角色-技能.js` 0 字节改动，`r02.mult/hits` 仍为 11.37；
- 405 张轴卡、60 张角色卡、四条 KPI 均未变；
- 对 `sfheart` 档指纹 **4233 行差异 0**，新档不会增加信息量；
- C689 守的是“**值本身对不对**”，卡网与指纹只能守“**改了会看见**”。

---

## 7. 受限令牌档（权威：`0e58341f97d2e6714d`）

- 权限：`workspace-write`；工作区：`C:\002START\鸣潮伤害模拟器2`
- HEAD 跑前 = 跑后：**`62bd3efd47e9f014848029ee9d8e6dd7dfe5edd5`**
- `git status --short` 跑前 = 跑后：仅预期 3 个文档修改＋`_export/`、`ui-v2.zip` 两个长期未跟踪项。
- 日志目录：**`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\`**

| 闸 | exit | 原始末行 / 关键读数 |
|---|---:|---|
| `test-engine` | **0** | `全部通过 (685 项)`；实际 FAIL 0 |
| `baseline-run` | **0** | `结论：✓ 全绿（退出码 0）`；**1231/1231·漂移 0/0·exempt 1**；闸0 60/405（401＋4）/296/181/288/1；闸2 19/19 |
| `schema-check` | **0** | `结论：结构契约通过`；**H=0 · W=73（S3 72 / S4 1）** |
| `migrate-fingerprint --vs-archive _backup\sfheart\post\fp-archive-sfheart.json` | **0** | `结果：60 角色 / 236 段轴 / 4233 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0` |

**EPERM 跳过（3 条，均在 `test-engine`，跳过 ≠ 通过）**：

1. `C454` CLI 子判据：`spawnSync 被拒：EPERM spawnSync C:\Program Files\nodejs\node.exe EPERM`
2. `C672` ④旧轴子判据：同上，`牙齿探针=true`
3. `C678` ④指纹子判据：同上，`牙齿探针=true`

完全访问档同轮已真跑这三条，受限档条目本身仍 PASS；其余三闸无 EPERM。

**哈希核验**：派单标注 24 件，但括号内实际列明 **22 个路径**；权威回执按列明路径逐件核验，**22/22 SHA-256＋字节数跑前=跑后**，`changed=0 / missing=0 / added=0`。没有虚构补足另外两件。

证据文件：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\acceptance-summary.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\hash-comparison.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\hashes-before.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\hashes-after.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\01-test-engine.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\02-baseline-run.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\03-schema-check.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\r02-sandbox-new\04-migrate-fingerprint.log`

---

## 8. 文档销账与登记

| 处 | 落点 |
|---|---|
| `_work\sfheart-integration.md` | 顶部边界、§8 待办、§9 边界⑦改为“历史待办已核销” |
| `机制交流\112-机制层完善_待你评判.md` | §7.151 与 §7.152：保留当时误读事实，写明 11.37 正确、20.74 为第 20 行误读 |
| `机制交流\98-近似机制清单.md` | §59 与 §60：同上；`DATA_APPROX` **+0/−0**，仍 **28 / wired 13** |
| `_docs\数据源核对与踩坑记录.md` | 新增“六、`skillInfo.array` 是 20 行表：Lv10 = 第 10 行（index 9），不是末位” |
| `AGENTS.md` / `_memory\MEMORY.md` / `_memory\WORKLOG.md` | 新增/回填 r02 集成进度与验收读数 |
| 新报告 | 本文件 `_work\r02-integration.md` |

**无新增 J**；`DATA_APPROX` **28 / wired 13** 不变；`ui-v2` **0 行改动**，未跑 UI 测试、**未构建 dist**；未夹带 `_export/`、`ui-v2.zip`；**未推送**。

---

## 9. 提交清单

| 提交 | 内容 |
|---|---|
| `96fa6f94ae40e75783551e861572d73d29ab09c5` | WORKLOG 认领 |
| `c4f9f8d` | C689＋`_docs`＋lane 报告（3 文件 +381） |
| `62bd3efd47e9f014848029ee9d8e6dd7dfe5edd5` | lane 复跑读数（1 文件 +15 −2） |
| 本次 docs 提交 | `_work\sfheart-integration.md`、`_work\r02-integration.md`、`机制交流\{98,112}`、`AGENTS.md`、`_memory\{MEMORY,WORKLOG}.md`；显式路径提交，最终哈希见本轮交付回复 |
