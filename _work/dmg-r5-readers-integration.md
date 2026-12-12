# R5 数值读者批 · 集成验收报告（`dmg-r5-readers-integration`）

> 派单：数字助理 2026-12-12 19:21（「把 R5 数值读者批合入主库，完成验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-scatter-a`（分支 `parallel/dmg-r5-readers`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `C:\002START\ww-parallel\lane-dmg-r5-scatter-a\_work\dmg-r5-readers.md`、R4 收尾集成报告 `_work/dmg-r4-followup-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `8ef3552d` 已 cherry-pick 为主库 **`74bd98e6`**（**6 个文件冲突**：断言块 `C822-C824` 与主库已用号撞车 ⇒ **顺延 `C827-C829`**；`admission.json` / `ui-v2/build/resourceModelPackagesData.js` 取主库后从合并后数据重算；`runtime-verify` / `selftest` / `ui` 三处计数 410→**411**；`data/机制-状态.js` 按角色块**自动合并**并逐块 JSON 深比对）。资源 **410 → 411（+1）**，准入 `411/411/0`；`test-engine` **818→821**、`baseline-run` **1255/1255**、`ui-v2` **482**、runtime **426 轴 0 差**；**本批会动数字**：与改前指纹档逐行比 **差异 1 行 + 1 累计**（洛瑟菈链 6），洛瑟菈 2 卡按 `--relock=verified` 逐行归因重锁、保留来源 `oldValues`/`reason`；新指纹档 `fp-archive-dmg-r5-readers.json` 随批入库（对自身 `--vs-archive` 差异 0）；**九闸 9/0/0**；dist **4,281,253 B** / SHA-256 `8859b7f3…b4946` / SW `8859b7f3b0fa`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `8b3bc36c` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 410 / 410 / 0 | **411 / 411 / 0** | **+1** | `_scripts/resource-model-admission.json`（**333,923 B**；sha256 `5d259f51…c1228`；旧 `8a639a18…`） |
| 角色模型包（角色包 / 资源） | 60 / 410 | **60 / 411** | 0 / **+1** | `node ui-v2/build/resourceModelPackages.js --write`（**972,287 B**，旧 970,789，`changed=true`） |
| `DATA_STATES` 角色块规则 | 849 | **850** | **+1** | 脚本实数（`__generic__` 块不计） |
| `phase-fields` 规则总数（含通用块 14 条） | 863 | **864** | **+1** | `phase-fields.log`「实测：864 条 rules（其中通用块 14 条 / 7 个块）」 |
| `phase-fields` 字段口径 | 46 字段 | **46 字段** | **0** | 同上「26 个档位 ／ 46 个字段」 |
| 静态 `DATA_BUFFS` 条目 | 525 | **524** | **−1** | `ls_c6_dmg` 下线（同名账本 buff 改由规则逐击生成） |
| `stack` 窗容器 | 39（none 5） | **40（none 6）** | **+1** | 新增 `卡提希娅.sqxh`（`decay:"none"`） |
| `DATA_STATES` `res` 键（角色块） | 380 | **381** | **+1** | 脚本实数（准入 411 另含通用/面板外资源） |
| `test-engine` | 818 | **821** | **+3**（C827/C828/C829） | 末行「全部通过 (821 项)」 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 汇总行（权威 144 / 未核 0 / exempt 1）；**已重锁 2 卡** |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | 末行 supported **411/411** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | compiled=1/effective=1 vs 1/0 |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 482/482 | **482/482** | 0 | `cd ui-v2 && npm test`（只改资源计数，不新增用例） |
| 指纹（`fingerprint`） | 4253 行 | **4253 行 / 差异 0** | 0 | `[PASS] fingerprint` |
| `data/机制-状态.js` | 1,516,502 B | **1,525,092 B** | **+8,590 B** | 16,471 行（CRLF **16,471** / bare-LF 0）/ UTF-8 无 BOM / sha256 `c71a2101…` |
| `dist/index.html` | 4,277,466 B | **4,281,253 B** | **+3,787 B** | 见 §7 的两因数分解 |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`8b3bc36c`**（`feat(res): 绯雪寒意改为总倍率/4.7306 生成，霜罚 75，撤回 95/285 容差`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r5-scatter-a`，提交 **`8ef3552d`**（基于 **`acbaffcd`**，该提交是主库历史里的祖先） |
| 取对象方式 | `git fetch --no-tags "C:\002START\ww-parallel\lane-dmg-r5-scatter-a" parallel/dmg-r5-readers:refs/tmp/r5-readers`（本地路径 fetch；`cat-file -t` = commit；`merge-base` = `acbaffcd`） |
| cherry-pick | `git cherry-pick -x 8ef3552d` ⇒ **6 文件 UU**，`data/机制-状态.js` 自动合并 |
| 落地提交 | **`74bd98e6`**　`feat(mech): R5 数值读者批——洛瑟菈铭记逐层 / 陆·赫斯续写白昼转移 / 卡提希娅神权之意×显化风蚀加深` |
| 提交范围 | `git show --numstat` = **15 文件 +117,185 / −403** |
| 逐文件 diff | `data/机制-状态.js` +80/−5｜`data/增益-BUFFS.js` +8/−1｜`test-engine` +297/−9｜`admission.json` +77/−52｜`runtime-verify` +6/−1｜`selftest` +3/−3｜`ui test` +10/−10｜内联包 +1/−1｜`evcov-pre` +6/−6｜baseline 4 件 +113/−315｜新指纹档 +116,346｜来源报告 +238 |
| 来源侧报告 | 来源 `8ef3552d` **含** `_work/dmg-r5-readers.md`（238 行），随 cherry-pick 一并入库 |
| 提交信息 | 保留来源单行主题 + `(cherry picked from commit 8ef3552d…)`，正文补记本批集成口径（C 号顺延、角色块合并、准入重算 411、逐行归因读数） |

> 起点 `8b3bc36c` 距来源基点 `acbaffcd` 有 8 个提交（`e8a49552`/`50eeeb34` 绯雪 404→**405**、`dbb5855d` K1 + C823、`7032e552` R4 收尾 405→**410** + C824-C826、两批文档与报告补记、`8b3bc36c` 绯雪寒意改口径），所以本批不是「零冲突」：**需要改号的是整块 `C822-C824`，需要重算的是 410→411**。

---

## 2. 冲突与合并口径（逐文件）

| 文件 | 冲突 | 处理 |
|---|---|---|
| `data/机制-状态.js` | 无（自动合并） | **按角色块天然分离**：来源改 洛瑟菈 / 陆·赫斯 / 卡提希娅 三块，主库改 弗洛洛(K1)、绯雪(405/寒意)、安可/爱弥斯/守岸人(R4)。落地后逐块 **JSON 深比对**：`洛瑟菈 / 陆·赫斯 / 卡提希娅` 三块与来源 `8ef3552d` **完全相等**；`守岸人 / 安可 / 弗洛洛 / 爱弥斯 / 绯雪` 五块与主库 `HEAD` **完全相等**；61 个角色块中**只有那三块变化**（脚本见 §11-①） |
| `_scripts/test-engine.mjs` | 4 处计数冲突 + 1 组「同位置追加」 | ①`pilotsOk` / `n743` / `kindsOk` / C744 注释里的 410 ⇒ **411**（各补「dmg-r5-readers 合入起 411」）；②来源断言块与主库 `C822-C826` **都追加在 C821 之后**、git 无冲突地并成两段 ⇒ 保留主库 `C822`（绯雪寒意）/`C823`（K1）/`C824-C826`（R4）**原位不动**，来源三块**整块顺延 C827/C828/C829** 并留在其后，**断言体一字未改**（只改 `add` 号、`let c8xx/n8xx` 变量名与注释里的号；单遍正则 `([cCn])82([234]) → +5`，共 29 个 token，避免连锁替换）；③来源对 `C477` 洛瑟菈登记下标 **8→9**、`C660` stack **39→40/none 5→6**、`C672/C678`「仍是 108」注释三处均**零冲突**直落 |
| `_scripts/resource-model-admission.json` | UU（内容冲突） | 取主库（410 口径）后从合并后数据重算：`node _scripts/resource-model-runtime-verify.mjs --admission --write` ⇒ **411 / 411 / 0**，sha256 `5d259f5113f726bb898d8d99f3e1b795b621867ff5e3a7fac68f732de06c1228`（**333,923 B**） |
| `ui-v2/build/resourceModelPackagesData.js` | UU（内容冲突） | 取主库后重生成：`node ui-v2/build/resourceModelPackages.js --write` ⇒ `changed=true bytes=972287`（sha256 `6b89f78e…`） |
| `_scripts/resource-model-runtime-verify.mjs` | UU（`ADMISSION_POLICY`） | 保留主库历史注释（…`dmg-r5-form-c` 404、`feixue-hy-gain` 405、`dmg-r4-followup` 410）后接本批行，值改 **`{ total: 411, supported: 411, blocked: 0 }`** |
| `_scripts/resource-model-runtime-selftest.mjs` | UU（3 处） | 首屏注释计数改 **411/411** 并补本批 1 条构成；`assertGreen(..., expectedSupported = 410)` ⇒ **411**；`restored-subset` 非目标角色期望 `410` ⇒ **411** |
| `ui-v2/tests/resourceModelRuntime.test.js` | UU（5 处） | 全部按 **411** 落地并保留/补齐可核对的构成式：首屏「…dmg-r4-followup 起 410；dmg-r5-readers 起 411」；两处 `reduce(...pilots.length)` 与 `fp.packages/counts` 构成长句尾部接「+ dmg-r5-readers 卡提希娅窗容器 1」；`adm.total` 注释改「dmg-r5-form-c：393 + 11；dmg-feixue-hy-gain：404 + 1；dmg-r4-followup：405 + 5；dmg-r5-readers：410 + 1」 |
| `_scripts/baseline/*`（4 件） | 无（主库自 `acbaffcd` 起未动基准） | 来源重锁结果**逐字落地**：`cards/洛瑟菈.json`、`rotations/洛瑟菈@c6.json`、`manifest.json`、`report/manual-checklist.md` |
| `_scripts/fingerprint/evcov-pre.json` | 无 | 洛瑟菈@6 段按「同键替换」重录（`fpFrom` 仍是 `5756197e`，表长仍 **108**、C672/C678 的 `=== 108` 判据一字未改） |
| `_scripts/fingerprint/archive/fp-archive-dmg-r5-readers.json` | 新文件 | **随合并保留**（3,027,750 B）；最终 `--vs-archive` 用**本档**，不用旧 G5 档 |
| `_memory/WORKLOG.md` | 本批**不在** cherry-pick 内 | 来源提交不含 WORKLOG ⇒ 无冲突；集成行与 §4 摘要由本报告收尾提交追加（按 ACTIVE-SIZE 限额把「组6 剩余资源批」「H3+N3」两条长摘要压成指针，腾出空间后 **30,714 B < 30,720 B**） |
| `manifest.relock` 的口径 | — | 生成器语义（`baseline-gen.mjs`：`relock` = 最新一次、`history` = [本次, …旧 history]）⇒ 本批重锁覆盖当前 `relock`，**来源的 `oldValues`（2 文件 / 7 路径）与 `reason`/`at`/`history` 完整保留**；上一批（dmg-r5-system-b）露帕那条 `relock` 按同一口径让位，其 `oldValues`/reason 仍见 `_work/dmg-r5-system-b-integration.md` 与 WORKLOG |

---

## 3. 本批进主库的机制（口径与落点）

> 原文逐字引文、三个词（施放者/受益者/阈值）的边界、未接项与不可观测项见来源报告 `C:\002START\ww-parallel\lane-dmg-r5-scatter-a\_work\dmg-r5-readers.md` §1–§3、§6–§7（该文件已随批入库为 `_work/dmg-r5-readers.md`）；下表只记**主库落点**与**为什么动数字**。

### 3.1 洛瑟菈【铭记】逐层（`1109.json` mingzuo[5] C6）

| 面 | 落点（主库 `data/机制-状态.js`） |
|---|---|
| 资源 | 既有 `res.铭记`（max `chain >= 6 ? 3 : 0`、init 0）；生成 = C6 追忆中每次消耗【照片】+1（上一批已接）；消耗 = `a41` 后清零 |
| 读者 | **新增** `rules[7]`：`on:"hit" / phase:"beforeHit" / when{skill:"a41"} / chainMin:6 / if:"res.铭记 > 0"` → `add:{dmg:"2.00 * res.铭记"}`，账本 `buff:[{id:"ls_c6_dmg", zone:"dmg", value:"2.00 * res.铭记", …}]` |
| 静态条目 | `data/增益-BUFFS.js` 的 `ls_c6_dmg`（`dur:999`、value 6.00）**下线**，原位留注释（预加载不查资源 + 命中遍不复查 ⇒ 0 层也白给 600%）；**id 仍叫 `ls_c6_dmg`** ⇒ `buffIds` 对得上（登记≠消音） |
| 乘区 | `dmg`（增伤区）。★ 不是 `mult` —— C3 那句「断舍离的伤害**倍率**提升100%」才是 mult（`ls_c3_mult`） |
| 顺序 | 排在清零规则（`rules[6]`，`clear:["铭记"]`）**之前**：同挂 `a41`，`beforeHit` 先于 `after` ⇒ 读到清零前层数 |

### 3.2 陆·赫斯【续写白昼】→ 目标【集谐·干涉】（`1510.json` skill[6]）

| 面 | 落点 |
|---|---|
| 读者 | `rules[16]`（`on:"hit" / when{skill:"谐1"}`）在原 `take:{续写白昼:"all"} / set:{续写Cd:"t+1"}` 之上**加一句** `target:{name:"集谐·干涉", add:"removed", dur:30}` |
| 语义 | `add:"removed"` = 本拍 `take` 真的取走的层数（同一笔数，不是表达式重算）；`dur:30` 与处决那条写入同形（非 `effect` 分支） |
| 为什么动数字 | 它点亮**六链** `target['集谐·干涉'] > 0 ⇒ add.final` 的乘区读者：转移后 `finalMult` 1.000→**1.048**（链 6：六链 +0.024 ＋ 通用 2 层×0.012）、链 5/0 →**1.024** |
| 未设上限 | 原文「最高可叠加至当前目标的【集谐·干涉】层数上限」—— 库里**没有**这个数值来源 ⇒ **不设 `max`**（不猜），登记待裁（来源 §7-①） |

### 3.3 卡提希娅【神权之意】×【显化】⇒ 目标受到的风蚀伤害加深 50%（`1409.json` skill[3]）

| 面 | 落点 |
|---|---|
| 容器 | **新增资源** `res.sqxh`（max 1 / init 1 / `internal`）+ `stack.sqxh`（`decay:"none"`，层数恒 1）—— 全库 stack 容器 **39→40**、`none` **5→6** |
| 读者 | `stack.sqxh.buff[0]`：`{id:"kty_sq_deep", zone:"effectdeep", effect:"风蚀效应", per:0.50, team:true, if:"res.神权之意 && res.显化 && t <= res.显化Until"}` |
| 乘区 | `effectdeep` + 按效应名分桶（与洛瑟菈 2 链 `ls_c2_gndeep` 同一句式）；**不是** `deep`、**不是** `vuln` |
| 为什么必须是容器 | ① 静态 `dur:999` 从 t=0 挂上、命中遍不复查资源 ⇒ 表达不了「没有神权之意就没有这 50%」；② 规则 `buff:` 只作用于**那一击**，而风蚀是 DOT；③ 失效点必须在 `nowActive` 快照**之前** ⇒ 只有 `stackStep` 是那个钩子 |
| `t <= 显化Until` | 不是「再判一次显化」，而是让**到期那一拍**就摘掉 buff（退出显化的清理写在 `hit/pre`，晚于 `stackStep`；否则 13.1s 那一跳会多吃 1.5） |
| UI | **无新增界面入口**：`sqxh` 是 `internal` 容器不进资源条；【神权之意】/【显化】照旧在机制状态诊断行；陆·赫斯转移出的【集谐·干涉】层数在**目标状态列**（30 秒窗） |

---

## 4. 数字归因（逐行）与两卡重锁

### 4.1 与改前指纹档逐行比 —— **只有洛瑟菈链 6 的一行**

改前档由主库 `8b3bc36c` 现跑：`node _scripts\migrate-fingerprint.mjs --archive-out .jxai\tmp\r5\fp-head-8b3bc36c.json --archive-tag=pre-dmg-r5-readers`（3,027,837 B；跑完 4253 行 on/off 差异 0）。合入后再比：

```
node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\r5\fp-head-8b3bc36c.json
结果：60 角色 / 236 段轴 / 4253 行逐行比对 ｜ 事件 27 条 ｜ 差异行 1（登记 0 / 未登记 1） ｜ 硬失败 2
 ✗ [ROW_DIFF]「洛瑟菈」链 6 第 1 行 t=0.5 a41：dmg 166955.36674106173 → 38856.61988091206
              buffIds [ls_c3_mult,ls_c6_dmg,wp:洛瑟菈:1,wp:洛瑟菈:top:atk] → [ls_c3_mult,wp:洛瑟菈:1,wp:洛瑟菈:top:atk]
              buffs    […,洛瑟菈6链·3层铭记使断舍离伤害+600%] → […]
 ✗ [CUM_DIFF]「洛瑟菈」链 6：累计 191163.68858044327 → 63064.94172029359（差 −128098.74686014968）
结论：✗ 与存档不等价（未登记差异 1 行 / 硬失败 2 条）   ← 期望内：本批唯一有意变更，见下
```

| 行 | 改前 | 改后 | 差 | 归因 |
|---|---|---|---|---|
| 洛瑟菈 链6 t=0.5 `a41` | 166,955.366741 | 38,856.619881 | **−128,098.746860（×0.232737）** | 该轴**没有消耗【照片】的 a11** ⇒ 铭记 = 0 层 ⇒ 旧静态条目白给的 **+600% 增伤区**被摘掉。系数核对：1/(1+6.00/1.8195) = 0.232737（该面板此击原有增伤区 1.8195） |
| 洛瑟菈 链6 `e21` / `变11` | 19,029.316748 / 5,179.005092 | 同左 | **0** | 与 `ls_c6_dmg` 无关（`onlySkills:["a41"]`），逐位不动 |
| 洛瑟菈 链6 累计 | 191,163.688580 | 63,064.941720 | −128,098.746860 | 恰等于上面那一行的差（累计差 = 各追加行之和） |
| **其余 4252 行 / 235 段轴 / 59 角色** | — | — | **0** | 逐位相同 |

★ 对照：洛瑟菈链 **3** 的同一行 38,856.619881 —— 改后 C6 与 C3 **同值**，因为这条轴没有照片消耗、C6 的唯一增量就是铭记（链门 + 层数上限）。这正是「0 层不该有 600%」的直观形态。

### 4.2 baseline 两卡重锁（`--relock=verified`，`manifest.relock.oldValues` 2 文件 / 7 路径）

| 卡 | 路径 | 改前 | 改后 | 差 |
|---|---|---|---|---|
| `rotation/洛瑟菈@c6` | `expect.cum` | 407,391 | 130,981 | **−276,410（−67.85%）** |
| 同上 | `expect.cumRaw` | 407,390.893 | 130,980.843 | −276,410.050 |
| 同上 | `expect.hits[0].dmg`（a41） | 360,254.433 | 83,844.382 | −276,410.051 |
| 同上 | `expect.hits[0].buffIds` | `…/ls_c6_dmg/…` | 少 `ls_c6_dmg` | 账本差（伤害同源） |
| `panel/洛瑟菈` | `cases[0].rows[6].dmg` | 360,254.433 | 83,844.382 | 同上 |
| 同上 | `cases[0].rows[6].parts[0].dmg` | 360,254.433 | 83,844.382 | 同上 |
| 同上 | `cases[0].rows[6].buffIds` | `…/ls_c6_dmg/…` | 少 `ls_c6_dmg` | 账本差 |
| 其余 **1253** 张子卡 | — | — | — | **0**（含全部 144 张 verified） |

`manifest.relock`：`mode:"verified"`、`reason` 与 `oldValues` 及 `history` 逐字来自来源；`at` = `2026-12-12T10:09:09.741Z`（来源生成时刻）。`report/manual-checklist.md` 两处读数随之刷新（清单自动生成）。

### 4.3 陆·赫斯 / 卡提希娅：**无基准卡命中**，属性由断言量化

| 项 | 量 | 无读者臂 | 有读者臂 | 差 |
|---|---|---|---|---|
| 陆·赫斯（C823） | 目标【集谐·干涉】 | 0（键不存在） | **2 层**（= 失去的续写白昼层数） | — |
| | `finalMult`（链 6 / 链 5 / 链 0） | 1.000 | **1.048 / 1.024 / 1.024** | +0.048 / +0.024 / +0.024 |
| 卡提希娅（C829） | 风蚀每跳（单角色，窗内 3 跳） | 726.772 | 1,090.158 | **×1.500** |
| | 窗末 13.1s 那一跳 | 726.772 | 726.772 | **×1.000**（`t > 显化Until` 立刻摘掉） |
| | 跨角色（**夏空**挂的风蚀） | 726.772 | 1,090.158 | **×1.500**（受益者是目标侧） |

> **鉴别力说明（113 §7）**：`baseline`/`fingerprint` 对这两条**看不见**（库里没有排 `谐1` 的轴、卡提希娅的 `ktyXhAt` 全是默认 −1）⇒ 本批的鉴别力由 `C828/C829` 的成对臂 + 「摘掉必红 → 还原复绿」承担；洛瑟菈那条则由 2 张重锁卡 + 指纹逐行差承担。

---

## 5. 指定检查（逐条实测末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/test-engine.mjs` | **全部通过 (821 项)**｜exit 0｜新增三块全绿：<br>`C827 洛瑟菈铭记逐层读者` ①静态条目 **0** 条、`rules[7] add.dmg="2.00 * res.铭记" chainMin=6 if="res.铭记 > 0"` 账本 `["ls_c6_dmg"]`、铭记 max `chain >= 6 ? 3 : 0`/init 0 ②逐层 1 层 Δ=**2.000000**、3 层 Δ=**6.000000** ③0 层 `buffIds` 不含 `ls_c6_dmg` ④链门 C3 同轴 Δ=**0** ⑤清零两击 Δ=**4.00 / 0** ⑥伤害单调（3层>1层>基线>无层）⑦反向：2.00→1.00 三层 Δ=3.00、塞回静态条目 Δ=**6.00**、摘掉后 Δ=0、残留 0 条 ⑧逐字节还原 ✓<br>`C828 陆·赫斯续写白昼→目标集谐·干涉` ①`rules[16] target.name=集谐·干涉 add=removed dur=30 take=all`、`if` 含偏移/ICD、上限表达式 `chain >= 3 ? 4 : 2` ②续写白昼→0、续写Cd=4、目标干涉=**2**、偏移=1 ③无偏移臂：续写白昼=2 / 干涉=null / Cd=−99 ④六链读者 final **1.048 / 1.024 / 1.024** ⑤反向：add→1 得 1、take→1 得 1/1、摘 target 得 null、还原 2/0 ⑥逐字节还原 ✓<br>`C829 卡提希娅神权之意×显化风蚀加深50%` ①`stack.sqxh.buff` 1 条 `kty_sq_deep / effectdeep / 风蚀效应 / per=0.5 / team=true`、`if` 三合取含 `显化Until`、容器 max/init=1/1 ②单角色臂窗内 **1.5/1.5/1.5**、窗末 **1.0** ③跨角色臂窗内 1.5/1.5、窗后 1.0 ④无神权之意臂 1.0 ⑤反向：per→0.25 得 1.25、摘时刻判据 13.1s 得 1.5、摘神权之意 1.5、effect→霜冻 1.0、摘 `team` 声明行为不变（登记）⑥逐字节还原 ✓ |
| `node _scripts/baseline-run.mjs` | **1255/1255 通过**｜权威漂移 **0**｜未核漂移 **0**｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等 ✓｜闸1c 144 张 / 棘轮 140｜闸2 **19/19**｜exit 0（**2 卡已按 §4.2 重锁**） |
| `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71 / S4 1）｜结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **426**｜与 legacy 逐位一致 426｜**差异 0**｜准入 supported **411/411** |
| `… --default-vs-explicit-off` | 轴 426｜**差异 0**｜默认臂 `compiled=1/effective=1`｜关闭臂 `compiled=1/effective=0` |
| `… --admission --check` | **CHECK PASS** resources=411 supported=411 blocked=0，sha256 `5d259f51…c1228`（`--write` 同值） |
| `node _scripts/resource-model-runtime-selftest.mjs` | classes=7 **passed=7** failed=0 axes=265｜七项改坏必红（如 `first-red: 写点 达妮娅.entropyUntil#set4 opens.gate 与引擎规则不一致`）｜包与结果逐字节还原 |
| `cd ui-v2 && npm test` | **tests 482 / pass 482 / fail 0**（duration 36.9 s） |
| `node _scripts/agent-text-lint.mjs --json` | **PASS** errors=0 warnings=0 failedChecks=0（passedChecks 29） |
| `node _scripts/doc-code-drift-check.mjs --json` | 检查 **11** 份文档｜违规 **0** |
| `node _scripts/check-paths.mjs --json` | 扫描 **352** 个代码文件｜违规 **0** 处 |
| `git -c core.whitespace=cr-at-eol diff --check` | exit **0**（无输出） |

---

## 6. 九闸

```
═══ verify-all · dmg-r5-readers-integration · 2026-12-12 19:32:26 ═══
[PASS] fingerprint          4253 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1255/1255 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          821 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 72（S3 71 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 150.3s
```

`--vs-archive` 用的是**新档** `_scripts/fingerprint/archive/fp-archive-dmg-r5-readers.json`（按派单，不用旧 G5 档）。明细与 `summary.json` / `metrics.json`：`_work\verify\dmg-r5-readers-integration\`。**按派单未跑受限档**（`test-engine@sandbox` 固定 SKIP）；**跳过 ≠ 通过**，如实登记。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2; npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,281,253 B**（4,281.25 kB / gzip 830,200 B） |
| SHA-256 | `8859b7f3b0fa8b1ea9def9440606284e4f5918c4dcbfc8aebac8415264dd4946` |
| SW 版本 | `CACHE_VERSION = '8859b7f3b0fa'`（= dist SHA 前 12 位，构建期自动跟随；`ui-v2/dist/sw.js`） |
| 8787 本机 | `http://127.0.0.1:8787/` → **HTTP 200** / 4,281,253 B / SHA 同上 / **byteEqual=true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **HTTP 200** / 4,281,253 B / SHA 同上 / **byteEqual=true** |
| 服务 | PID **15220** `node server/serve.mjs --port 8787`（监听 `0.0.0.0:8787`，服务 `ui-v2/dist`，每次请求读文件 ⇒ **无需重启**，构建后两地址即返回新字节） |

**字节差两因数分解**（真跑三次构建，不是估算）：

| 臂 | `data/`（机制-状态 + 增益-BUFFS） | 内联包 `resourceModelPackagesData.js` | dist 字节 |
|---|---|---|---:|
| B2 两者都退回主库 `8b3bc36c` | 旧（1,516,502 + 317,347） | 旧（970,789） | **4,277,466 B**（＝**与合入前 dist 逐位相同**，SHA `ed513dbd…`） |
| B1 只把 `data/` 退回 | 旧 | 新（972,287） | 4,278,797 B |
| A 终态 | 新（1,525,092 + 318,136） | 新 | **4,281,253 B** |

- **UI/引擎手写源 = 0 B**（B2 与合入前 dist 完全相同 ⇒ 本批没改任何进产物的 UI 源）
- **内联包 +1,331 B**（B1 − B2：970,789 → 972,287 的序列化结果）
- **`data/` +2,456 B**（A − B1：原始 +9,379 B；构建期压缩会剥大段中文注释与空白，故不是线性）
- 相加 **+3,787 B** = 实测总差，无交互项。三臂测完把三个文件 `git checkout HEAD --` 还原后重 build，dist SHA 与首建**逐位相同**，工作树复归干净（§8）。

---

## 8. 工作树与提交

**提交（显式路径，禁 `git add -A`，不推送）**

```
# ① 实现（cherry-pick 落地）→ 74bd98e6   15 文件 +117,185/−403
  _scripts/baseline/cards/洛瑟菈.json
  _scripts/baseline/manifest.json
  _scripts/baseline/report/manual-checklist.md
  _scripts/baseline/rotations/洛瑟菈@c6.json
  _scripts/fingerprint/archive/fp-archive-dmg-r5-readers.json   （新档）
  _scripts/fingerprint/evcov-pre.json
  _scripts/resource-model-admission.json                        （重算 411/411/0）
  _scripts/resource-model-runtime-selftest.mjs
  _scripts/resource-model-runtime-verify.mjs
  _scripts/test-engine.mjs                                      （C827–C829 + 计数 411）
  _work/dmg-r5-readers.md                                       （来源报告）
  data/增益-BUFFS.js                                            （ls_c6_dmg 下线 + 原因注释）
  data/机制-状态.js                                              （三块读者/容器）
  ui-v2/build/resourceModelPackagesData.js                      （重生成）
  ui-v2/tests/resourceModelRuntime.test.js                      （411）

# ② 收尾（本报告 + WORKLOG 集成行）→ 见 §12
  _work/dmg-r5-readers-integration.md   （`_work/` 在 .gitignore 内 ⇒ `git add -f` 显式路径）
  _memory/WORKLOG.md
```

**留在工作区未提交（按派单）**：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 在 `.gitignore` 内，**不提交**。

---

## 9. 待裁 / 未建（如实登记）

> 来源报告 §6/§7 的 3 条待裁 + 3 条不可观测**随批带入**；此处点名与本批主库落地直接相关的几条，原文与推导见 `_work/dmg-r5-readers.md`。

| # | 项 | 现状 | 待裁点 |
|---|---|---|---|
| 1 | 【集谐·干涉】**有没有硬层数上限** | 不设 `max`（原文只写「层数上限」，库里无数值来源）；处决路径历来只写 1 层 ⇒ 现网无差 | 若社区/官方有明确数字，是把上限挂进 `OFFSET_MECH` 还是另建表 |
| 2 | 目标【风蚀效应】**触发的间隔**减少 50%（同一句的另一半） | **不接**（引擎无「按来源改 DOT 间隔」原语） | 硬接会让所有带卡提希娅窗的风蚀轴节拍变密（数字**大幅**上行，不止 50% 一跳） |
| 3 | 洛瑟菈 C6 第二句【怀恋】（击败获得、退出追忆且非战斗时消耗回 150【印象】） | 仍未建模 | 缺「退出追忆 **且** 非战斗」的事件源；可用轴级输入兜（形如 `lsHuailianAt`，默认 −1） |
| 4 | 陆·赫斯 1 秒 ICD 的**行为臂** | 单轴内结构性不可观测（一次转移即清零，同轴没有第二次获得） | 只断言 `续写Cd = t + 1` 记账 + `if` 判据在位；要行为臂得靠「多次击杀」事件档 |
| 5 | 卡提希娅 `res.显化` 与 `team:true` 的**行为冗余** | 前者被 `t <= 显化Until` 蕴含、后者因 stack 声明 buff 无 `chr` 字段本来就是放行 | 保留（原文口径 + 防将来加 `chr` 过滤时语义漂移），反向臂不可观测已写进 C829 注释 |
| 6 | 洛瑟菈【铭记】读取（`beforeHit`）与清零（`after`）同一次 `a41` 内先后 | 现为「读清零前」，由 C827 ⑤ 守住（两击 Δ = 4.00 / 0） | **若将来 `a41` 出现追加段**，第二段会读到已清零层数，需复核 |

---

## 10. 下一批建议

1. **给「真动数字」的两条机制补基准卡**：陆·赫斯转移与卡提希娅风蚀加深在本库**没有任何基准卡命中**（无 `谐1` 轴、`ktyXhAt` 全默认 −1），鉴别力只靠 C828/C829。建议各补一张能表达行为的卡——陆·赫斯用「`空04` 挂偏移 + `谐1` 转移 + `r1` 读数」的输出轴卡（钉 `finalMult` 1.048），卡提希娅用「`ktyXhAt` 窗 + `a04` 挂风蚀」的轴卡（钉每跳 ×1.5 与窗末 ×1.0），并配「摘 `target` / 摘 `if` ⇒ 数字回 1.0」的反向。
2. **三条待裁需要 Wu 拍板或有新原语才能推进**：风蚀间隔 −50%（需「按来源改 DOT 间隔」原语）、【集谐·干涉】上限（需数值来源）、【怀恋】（需非战斗事件源）。三者任一落地都会动数字，按 113 §3 走逐行归因 + 重锁。
3. **队列原语第二扩展点仍然悬着**：K1 只有牌型队列，缺「多批独立计时」与 `seq.different`；前者是守岸人坍缩核「并批」近似的根因，后者是西格莉卡「额外获取一枚**不同**的符文」。连续三批的建议都指向同一处，建议优先排。
4. **纯资源批的鉴别力缺口要显式标注**：R4/R5 连续多批「无乘区读者 ⇒ 0 漂移」，本批首次反转为「有读者 ⇒ 动数字」。后续若继续资源批，报告里需点名「本批 baseline 看不见」的范围（113 §7），并把能鉴别的卡提到同批交付。

---

## 11. 复现命令

```powershell
cd C:\002START\鸣潮伤害模拟器2
node _scripts\test-engine.mjs                                             # 821 项
node _scripts\baseline-run.mjs                                            # 1255/1255（2 卡已重锁）
node _scripts\schema-check.mjs                                            # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                            # 426 轴 0 差 / 411
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off  # 426 / 0
node _scripts\resource-model-runtime-verify.mjs --admission --check        # 411/411/0
node _scripts\resource-model-runtime-selftest.mjs                         # 7/7/265
cd ui-v2; npm test                                                        # 482/482
cd ..; node _scripts\agent-text-lint.mjs --json
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json
git -c core.whitespace=cr-at-eol diff --check
node _scripts\verify-all.mjs --final --metrics --tag dmg-r5-readers-integration --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-r5-readers.json --json
cd ui-v2; npm run build                                                   # dist 4,281,253 B
```

**本报告用到的三个核对脚本**（都在 `.jxai/tmp/`，只读、不改生产件）

1. 角色块深比对：`vm` 载入 `8b3bc36c` / `8ef3552d` / 落地三份 `data/机制-状态.js`，逐角色 `JSON.stringify` 比对 ⇒ 落地与来源：`洛瑟菈 / 陆·赫斯 / 卡提希娅` 全等；落地与主库：`守岸人 / 安可 / 弗洛洛 / 爱弥斯 / 绯雪` 全等；差异角色集合恰为那三个。
2. 资源/规则/容器计数：`DATA_STATES` 角色块 `rules` 849→850、`res` 键 380→381（added = `卡提希娅.sqxh`、removed = ∅）、`stack` 39→40、`DATA_BUFFS` 525→524（`ls_c6_dmg` 静态条目 1→0）。
3. 字节两因数分解：见 §7 三臂构建（B2/B1/A），三次都用 `npm run build`，A 臂 SHA 与首建逐位相同。

---

## 12. 补记（收尾提交后追加）

| 项 | 值 |
|---|---|
| 实现提交 | **`74bd98e6`**（cherry-pick 落地，15 文件 +117,185/−403） |
| 收尾提交 | **`277b85f1`**　`docs(dmg-r5-readers-integration): R5 数值读者批集成验收报告与 WORKLOG 登记`（2 文件 +332/−2） |
| 终态九闸（轮次 1，实现提交后 19:32:26，150.3 s） | 9 项：**9 通过 / 0 失败 / 0 跳过｜skipLedger 1**（fingerprint 4253 行差异 0｜vs-archive 差异 0｜baseline 1255/1255｜test-engine **821**｜schema H=0/W=72｜audit ⑥0/⑦0｜role-branches 真分支 0｜phase-fields 踩点 0｜domtest 9/9） |
| 终态九闸（轮次 2，报告与 WORKLOG 入库后 19:37:52，153.7 s） | 同上九行读数**逐行一致**：9 项：**9 通过 / 0 失败 / 0 跳过｜skipLedger 1**；日志 `_work\verify\dmg-r5-readers-integration\`（本轮覆盖为**终态**树，轮次 1 读数已在本节留档） |
| 8787 二次核验 | `127.0.0.1:8787` 与 `10.114.48.130:8787` 均 **200 / 4,281,253 B / SHA `8859b7f3…b4946` / byteEqual=true**（终态 dist，与首建 SHA 逐位相同） |
| docs 闸（终态） | `agent-text-lint` **PASS** errors=0 warnings=0（passedChecks 29）｜`doc-code-drift` 11 份 / 0 违规｜`check-paths` 352 文件 / 0 违规｜`diff --check` exit 0 |
| 工作树 | 提交后 `git status --short` 仅 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 四项长期未跟踪；`ui-v2/dist/` 未提交 |
| 推送 | **未推送**（按派单） |

**结论不变**：R5 数值读者批已进主库（`74bd98e6`），资源 **410 → 411**、本批**有意动数字**（洛瑟菈链 6 一行 + 整轴累计，逐行归因、2 卡重锁留痕）；`821/1255/482`；426 轴 0 差、默认=显式关闭 426/0、准入 411/411/0、selftest 7/7/265；九闸 **9/0/0**；8787 双地址逐字节等于终态 dist；**未推送**。