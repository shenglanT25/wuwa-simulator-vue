# R4 收尾批 · 集成验收报告（`dmg-r4-followup-integration`）

> 派单：数字助理 2026-12-12 18:28（「把 R4 收尾批合入主库，完成验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r4-windows`（分支 `parallel/dmg-r4-followup`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `_work/dmg-r4-followup.md`、K1 集成报告 `_work/dmg-queue-k1-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `c9d669d8` 已 cherry-pick 为主库 **`7032e552`**（**6 个文件冲突**：断言块 `C822-C824` 与主库已用号撞车 ⇒ **顺延 `C824-C826`**；`admission.json` / `ui-v2/build/resourceModelPackagesData.js` 取主库后从合并后数据重算；`runtime-verify` / `selftest` / `ui` 三处计数 405→**410**；`data/机制-状态.js` 按角色块**自动合并**并逐块 JSON 深比对）。资源 **405 → 410（+5）**，准入 `410/410/0`；`test-engine` **815→818**、`baseline-run` **1255/1255**（漂移 0、未重锁）、`ui-v2` **482**、runtime **426 轴 0 差**；**0 数字漂移、指纹 4253 行差异 0**；**九闸 9/0/0**；dist **4,277,646 B** / SHA-256 `a3c8d781…b1c5` / SW `a3c8d7818eb9`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `ede0909b` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 405 / 405 / 0 | **410 / 410 / 0** | **+5** | `_scripts/resource-model-admission.json`（**333,301 B**；sha256 `bad55780…8de814`；旧 `236aba30…`） |
| 角色模型包（角色包 / 资源） | 60 / 405 | **60 / 410** | 0 / **+5** | `node ui-v2/build/resourceModelPackages.js --write`（**971,109 B**，旧 956,603，`changed=true`） |
| `DATA_STATES` 规则（仅角色块） | 841 | **850** | **+9** | 见 §3 的逐角色增量 |
| `phase-fields` 规则总数（含通用块 14 条） | 855 | **864** | **+9** | `node _scripts/phase-fields.mjs` 首行「实测：864 条 rules（其中通用块 14 条 / 7 个块）」 |
| `phase-fields` 字段口径 | 46 字段 | **46 字段** | **0** | 同上「26 个档位 ／ 46 个字段」 |
| `test-engine` | 815 | **818** | **+3**（C824/C825/C826） | 末行「全部通过 (818 项)」 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 汇总行（权威 144 / 未核 0 / exempt 1）；**未重锁** |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | `[res-runtime-verify]` 末行；supported **410/410** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | `[res-runtime-default-vs-off]`（compiled=1/effective=1 vs 1/0） |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 482/482 | **482/482** | 0 | `cd ui-v2 && npm test`（只改资源计数，不新增用例） |
| 指纹（`fingerprint`） | 4253 行 | **4253 行 / 差异 0** | 0 | `[PASS] fingerprint` |
| `data/机制-状态.js` | 1,505,305 B | **1,516,327 B** | **+11,022 B** | 16,401 行（CRLF **16,398** ＋ bare-LF **3**）/ UTF-8 无 BOM / sha256 `e3c018f5…` |
| `dist/index.html` | 4,259,543 B | **4,277,646 B** | **+18,103 B** | 见 §7 的两因数分解 |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`ede0909b`**（`docs(dmg-queue-k1-integration): 报告补记——收尾提交号 6eb0a6d3 与终态九闸/8787 二次核验`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r4-windows`，提交 **`c9d669d8`**（基于 **`acbaffcd`** = 主库 `adeadd3e` 之后的一个文档提交） |
| 取对象方式 | `git fetch --no-tags "C:\002START\ww-parallel\lane-dmg-r4-windows" parallel/dmg-r4-followup:refs/tmp/r4-followup`（本地路径 fetch；`cat-file -t` = commit；`merge-base` = `acbaffcd`） |
| cherry-pick | `git cherry-pick -x c9d669d8` ⇒ **6 文件 UU**，`data/机制-状态.js` 自动合并 |
| 落地提交 | **`7032e552`**　`feat(res): R4 收尾批——安可白咩失序(z01开/r01关)；爱弥斯共鸣率4点三条生成+即刻响应(于此释放满上限置位·r31/到期移除)；守岸人坍缩核6秒自动演化派生排程…准入405->410，C824-C826，0数字漂移` |
| 提交范围 | `git show --numstat` = **7 文件 +611 / −100** |
| 逐文件 diff | `data/机制-状态.js` +139/−20｜`test-engine` +217/−8｜`admission.json` +233/−54｜`runtime-verify` +5/−2｜`selftest` +3/−3｜`ui test` +13/−12｜内联包 +1/−1 |
| 来源侧报告 | 来源 `c9d669d8` **不含** `_work/dmg-r4-followup.md`（该文件的 lane 侧副本留在来源克隆，未入库；`_work/` 在 `.gitignore` 内） |
| 提交信息 | 保留来源单行主题 + `(cherry picked from commit c9d669d8…)`，正文补记本批集成口径（C 号顺延、角色块合并、admission 重冻结 410、包/runtime/selftest 重算） |

> 起点 `ede0909b` 距来源基点 `acbaffcd` 有三个提交（`50eeeb34` 绯雪 404→**405**、`dbb5855d` K1 + C823、`6eb0a6d3`/`e8a49552` 文档），所以本批不是「零冲突」：**需要改号的是整块 `C822-C824`，需要重算的是 405→410**。

---

## 2. 冲突与合并口径（逐文件）

| 文件 | 冲突 | 处理 |
|---|---|---|
| `data/机制-状态.js` | 无（自动合并） | **按角色块天然分离**：来源改 安可 / 爱弥斯 / 守岸人 三块，主库改 弗洛洛(K1)、绯雪(405)。落地后逐块 **JSON 深比对**：`安可/爱弥斯/守岸人` 三块与来源 `c9d669d8` 的 `DATA_STATES` **完全相等**；`弗洛洛/绯雪` 两块与主库 `HEAD` **完全相等**；全库 61 个角色块中**只有这三块变化**（脚本见 §11） |
| `_scripts/test-engine.mjs` | 5 处计数冲突 + 1 大块语义冲突 | ①`pilotsOk` / `n743` / C743 标题 / C744 注释 / `kindsOk` 的 405 ⇒ **410**，并在注释里追加「★ dmg-r4-followup 合入：405 → **410**（爱弥斯即刻响应 1 / 安可白咩失序 1 / 守岸人坍缩核排程 3）」，准入双份注释尾追「dmg-r4-followup 合入起 410」；②来源断言块整块在冲突区 ⇒ 保留主库 `C822`（绯雪寒意）与 `C823`（K1 队列）**原位不动**，来源三块**整块顺延 C824/C825/C826** 并接在 C823 之后，**断言体一字未改**（只改 `add` 号、`let c82x/n82x` 变量名与注释里的号；用单遍正则 `([cCn])82([234]) → +2` 改号，避免连锁替换） |
| `_scripts/resource-model-admission.json` | UU（内容冲突） | 取主库（405 口径）后从合并后数据重算：`node _scripts/resource-model-runtime-verify.mjs --admission --write` ⇒ **410 / 410 / 0**，sha256 `bad55780283d1aa3244d047eca89573b1d7c0fb82cb60648eba28becc48de814`（**333,301 B**） |
| `ui-v2/build/resourceModelPackagesData.js` | UU（内容冲突） | 取主库后重生成：`node ui-v2/build/resourceModelPackages.js --write` ⇒ `changed=true bytes=971109` |
| `_scripts/resource-model-runtime-verify.mjs` | UU（`ADMISSION_POLICY`） | 保留主库历史注释（…`dmg-r5-form-c` 404、`feixue-hy-gain` 405）后接本批行，值改 **`{ total: 410, supported: 410, blocked: 0 }`** |
| `_scripts/resource-model-runtime-selftest.mjs` | UU（2 处） | `assertGreen(..., expectedSupported = 405)` ⇒ **410**；`restored-subset` 的非目标角色期望 `: 405` ⇒ **410**；首屏注释「准入 409/409」（来源口径）⇒ **410/410** 并补本批 5 条的构成 |
| `ui-v2/tests/resourceModelRuntime.test.js` | UU（6 处） | 全部按 **410** 落地，并保留/补齐可核对的构成式：`410 = 404 + feixue-hy-gain 1 + dmg-r4-followup 5`；`adm.total` 注释改「dmg-r5-form-c：393 + 11；dmg-feixue-hy-gain：404 + 1；dmg-r4-followup：405 + 5」；`fp.counts.admitted` 的「382 条」陈旧计数一并为 410 并补两个新批次 |
| `_memory/WORKLOG.md` | 本批**不在** cherry-pick 内 | 来源提交不含 WORKLOG ⇒ 无 WORKLOG 冲突；集成行与 §4 摘要由本报告收尾提交追加（按 ACTIVE-SIZE 限额把 `dmg-r4-windows` / `dmg-r5-scatter-a` / `dmg-r5-system-b` 三条集成行压成指针，腾出空间后 **30,252 B < 30,720 B**） |
| 生成件与计数 | — | `runtime verify` / `selftest` / `ui` 计数**不是跳过而是实测**：三臂重跑分别得 410/410/0、7/7/265、482/482（见 §5） |

---

## 3. 本批进主库的机制（口径与落点）

> 原文逐字引文、近似边界与「未接项」的完整表见来源报告 `C:\002START\ww-parallel\lane-dmg-r4-windows\_work\dmg-r4-followup.md` §1–§3、§7；这里只记**进了主库的落点**与**为什么 0 漂移**。

### 3.1 安可【白咩失序】（`1203.json` skill[2]）

| 面 | 落点 |
|---|---|
| 资源 | 新增 `res.白咩失序`（`flag:true`, `init:false`）—— 与既有 `黑咩失序` 同构 |
| 开窗 | `z01`（白咩重击）：`take {失序值:"all"}` ＋ `set {白咩失序:true}` |
| 关窗 | 新增 `r01` 规则 `set {白咩失序:false}`（失控之炎 = 状态结束后的那一击） |
| 未建 | 状态时长原文未给 ⇒ 不编；受伤 −70% / 切人不中断 = 防御效果，只登记（W-01） |

### 3.2 爱弥斯【共鸣率】上限 4 +【即刻响应】（`1210.json` skill[2]/[3]/[6]）

| 面 | 落点 |
|---|---|
| 上限 | `res.reso.max` `1e6 → 4`（手填 >4 按 4 夹取） |
| 生成 | e01/e11 `gain {reso:1}`；`r21` `gain {reso:"1 + (流光增幅窗内 ? 1 : 0)"}`，**排在「清流光增幅」之前** |
| 置位 | 新增 `res.即刻响应`（`flag`, `init:false`）；`于此释放窗内 && reso >= 4 ⇒ set true`（排在所有生成规则之后） |
| 移除 | `r31` 补 `即刻响应:false`（与「清于此释放/光翼共奏」同条）＋ 60 秒窗到期后的下一次事件 `set false` |
| 未接 | 固有「于万籁之前」200% 重击加深仍 0 落点；C1 300% 暴伤读者仍读轴行资源列（与本状态位**未并轨**，并轨会改数字）；C1【即刻响应·辉芒】缺非战斗计时事件源 |

### 3.3 守岸人【坍缩核】6 秒自动演化派生排程（`1505.json` skill[0]/[2]）—— 本批唯一「新增派生伤害段」

引擎没有「未来事件注入」，派生伤害只在别的事件到来时补记（与 `tick` 同族），因此拆成 **pre 到期清算 → after 统一 append**：

| # | 规则 | 作用 |
|---|---|---|
| ① | `pre`（本角色）`if 核>0 && tshBorn>=0 && t >= tshBorn+6` → `take 坍缩核 all` ＋ `gain tshDue=removed` ＋ `set tshBorn=-1` | 到期清算（放在所有生成规则**之前**：同一事件先结旧批、再生成新批） |
| ② | 同①但 `anyChr:true` | 队友事件也推动到期（时间驱动、无独立时钟） |
| ③ | 催生（满 5 后的下一次普攻）：`take all` ＋ `tshDue=removed` ＋ `tshBorn=-1` | 原文「催生…使之提前演化」 |
| ④ | 普攻生成：`if axisVal('shTshHit')>0` → `gain 坍缩核` ＋ `set tshBorn=t` | 0 枚时不刷新计时起点（免得推迟早先那批的 6 秒） |
| ⑤ | 空1 生成：`gain 1` ＋ `set tshBorn=t` | 原文给数「1 枚」 |
| ⑥ | e21/e31：`take all` ＋ `tshDue=removed` ＋ `tshBorn=-1` | 「所有坍缩核立即演化」 |
| ⑦ | `after`（anyChr）`if tshDue>0` → **`append {skill:'e11', times:'res.tshDue', by:'owner', log:{key:'tsh', idx:true}}`** | 派生段：每枚 1 只耀星·蝶；`by:"owner"` 保证队友事件推动时也算守岸人白值与乘区 |
| ⑧ | `after`（anyChr）`if tshDue>0` → `gain tshEvo=tshDue` ＋ `set tshDue=0` | 诊断计数 + 清中转（**必须排在 ⑦ 之后**：⑦ 的 `times` 读本条执行前的值） |

新增资源 3 条：`tshBorn`（最近生成时刻，init −1）、`tshDue`（待演化枚数，init 0）、`tshEvo`（已演化只数，诊断，init 0）。

**近似与边界（必须知道，逐条来自来源报告 §3.3）**

1. 同一批核按「最后一次生成时刻」起算 6 秒 ⇒ 生成间隔 <6 秒的连击被并成一批（伤害延后、不提前 = 保守）；要逐枚精确需队列原语（K1 只做了**牌型队列**，没有「多批独立计时」）。
2. 事件驱动：轴尾之后没有事件 ⇒ 到期不结算（与 `tick` 同族；需要时轴尾补一行任意技能）。
3. 派生段**不带 `auto` 标记**（走 `append` 默认，账本带 `mechAppend:true`）；将来若有「直接伤害」类判据要排除召唤物，需在这条上再判。
4. `e21/e31` 现在会真的打出 `e11` 段：若玩家过去把演化伤害**手排**成 `e11` 行，会双算（引擎无法判断手排行是不是召唤物）⇒ 建议 UI 在守岸人 `e21/e31` 行加提示（本批未动 UI）。

### 3.4 5 条新资源的身份（与准入逐条对齐）

| # | 资源 id | 类型 | 读者 |
|---|---|---|---|
| 1 | `爱弥斯.即刻响应` | flag | 无乘区读者（本批只建状态位） |
| 2 | `安可.白咩失序` | flag | 无乘区读者（与 `黑咩失序` 同构） |
| 3 | `守岸人.tshBorn` | internal | 到期清算规则（时间戳） |
| 4 | `守岸人.tshDue` | internal | ⑦ 的 `append.times`（派生段枚数） |
| 5 | `守岸人.tshEvo` | internal | 诊断计数 |

> 脚本实算：`data/机制-状态.js` 的 `res` 键集合 405 → 410，**added 恰为上述 5 条、removed 0 条**（见 §11 复现脚本 ③）。

---

## 4. 数字归因（逐行；本批 0 漂移）

`baseline-run`：**1255/1255 通过，权威(verified) 漂移 0，未核(pending) 漂移 0，exempt 1**；`fingerprint` 4253 行**差异 0**；`--vs-archive`（`fp-archive-dmg-g5-readers-integration.json`）**差异 0**。

| 角色 | 现有卡 | 为什么一位不动 |
|---|---|---|
| 守岸人 | `守岸人@c0/c1/c3/c6`：`a1、a2、a3、z1、r01、e01、e41、r1、延1` | 普攻生成走轴级 `shTshHit`，**默认 0** ⇒ 坍缩核恒 0 ⇒ 到期清算不触发、无 append；卡里**没有** `空1`/`e21`/`e31`（三条已知生成/立即演化都不触发） |
| 爱弥斯 | `爱弥斯@c0/c1/c3/c6`：`e21、r31、变11` | `变11` 只开【流光增幅】窗，但卡里没有 `r21`（唯一吃该窗的额外 +1 共鸣率）⇒ 共鸣率恒 0、即刻响应不置位；`r31` 的清理段把两个字段都置回默认 |
| 安可 | `安可@c0/c1/c3/c6` ＋ `安可.rlOff` / `akeMeltIn/Out`：`a01、e01、r01、a21、a22、z11、r11、变1、延1` | 卡里有 `r01`（关白咩失序）但**没有 `z01`**（唯一置位点）⇒ 状态位 false → false；失序值仍走 `ankSxzGain` 默认 0 |
| 穗穗等队友卡 | `穗穗.ss*@c3` | 守岸人只出现在队伍面板，`rows` 里没有她的技能 ⇒ 无事件 |

> 结论：**新机制在现有 430 张卡里全部「未触发」** ⇒ 不需要重锁 `manifest`/指纹。一旦有人把 `空1`/`e21`/`e31`/`z01`/`r21` 排进轴（或把 `shTshHit` 填成 >0），数字就会动 —— 这是设计上的「按原文接上」，不是漂移。
> **鉴别力说明（113 §7）**：`baseline`/`fingerprint` 对这三条**看不见**（条件不可达），本批的鉴别力由 `C824/C825/C826` 的成对臂与「摘掉必红 → 还原复绿」承担（§5 第 1 行与 §10 的待裁清单）。

---

## 5. 指定检查（逐条实测末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/test-engine.mjs` | **全部通过 (818 项)**｜exit 0｜**C824/C825/C826 全绿**：<br>`C824 安可白咩失序` ①声明 flag/init ✓ ②`z01` → true、失序值 0；`r01` → false ③黑咩径 `z11` → 白咩 false/黑咩 true（不串）④无乘区读者（true/false 两臂 a01 伤害逐位同）⑤反向：摘置位 ⇒ false、摘清位 ⇒ true ⑥逐字节还原 ✓<br>`C825 爱弥斯共鸣率+即刻响应` ①`max=4`/`init=0`、即刻响应 flag ✓ ②e01 +1 / e11 +1 / r21 +1（流光增幅 +2）③于此释放满 4 ⇒ true；`r31` 后 false；60 秒窗过期后下一次事件 ⇒ false ④无乘区读者（25 击逐位同）⑤反向：摘 `r21` gain ⇒ 0、摘置位 ⇒ false ⑥逐字节还原 ✓<br>`C826 守岸人坍缩核6秒演化` ①`tshBorn=-1/tshDue=0/tshEvo=0` ②`空1@1 → a1@7` ⇒ 核 0、演化 1（e11 段 1，t=7）；`a1@6` ⇒ 核 1、演化 0 ③队友事件（尤诺 e01@8）⇒ 核 0、演化 1 ④催生（起手 5）⇒ `{left:0,evo:5,n:5}`；演绎 e21（起手 3）⇒ `{left:0,evo:3,n:3}` ⑤6 秒后再生成 ⇒ 核 0、演化 1 ⑥反向：摘到期清算 ⇒ 核 1/演化 0、摘 append ⇒ 计数 5/段 0 ⑦逐字节还原 ✓ |
| `node _scripts/baseline-run.mjs` | **1255/1255 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等 ✓｜闸1c 144 张 / 棘轮 140｜闸2 19/19｜exit 0（**未重锁**） |
| `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71 / S4 1）｜结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **426**｜与 legacy 逐位一致 426｜**差异 0**｜准入 supported **410/410** |
| `… --default-vs-explicit-off` | 轴 426｜**差异 0**｜默认臂 `compiled=1/effective=1`｜关闭臂 `compiled=1/effective=0` |
| `… --admission --check` | **CHECK PASS** resources=410 supported=410 blocked=0，sha256 `bad55780…8de814`（`--write` 同值） |
| `node _scripts/resource-model-runtime-selftest.mjs` | classes=7 **passed=7** failed=0 axes=265｜七项改坏必红（如 `first-red: 写点 达妮娅.entropyUntil#set4 opens.gate 与引擎规则不一致`）｜包与结果逐字节还原 |
| `cd ui-v2 && npm test` | **tests 482 / pass 482 / fail 0**（duration 37.2 s） |
| `node _scripts/agent-text-lint.mjs --json` | **PASS** errors=0 warnings=0 failedChecks=0（passedChecks 29） |
| `node _scripts/doc-code-drift-check.mjs --json` | 检查 **11** 份文档｜违规 **0** |
| `node _scripts/check-paths.mjs --json` | 扫描 **352** 个代码文件｜违规 **0** 处 |
| `git -c core.whitespace=cr-at-eol diff --check` | exit **0**（无输出） |

---

## 6. 九闸（终态前一版：实现提交 `7032e552`，18:40:30 起，耗时 159.6 s）

```
[PASS] fingerprint          4253 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1255/1255 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          818 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 72（S3 71 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 159.6s
```

明细与 `summary.json` / `metrics.json`：`_work\verify\dmg-r4-followup-integration\`。**按派单未跑受限档**（`test-engine@sandbox` 固定 SKIP）；**跳过 ≠ 通过**，如实登记。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2; npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,277,646 B**（4,277.65 kB / gzip 848.45 kB） |
| SHA-256 | `a3c8d7818eb9fc7e3b4bfd0b1a3b12cba9466f4d939dfacab927e822ecdeb1c5` |
| SW 版本 | `CACHE_VERSION = 'a3c8d7818eb9'`（= dist SHA 前 12 位，构建期自动跟随；`ui-v2/dist/sw.js`） |
| 8787 本机 | `http://127.0.0.1:8787/` → **HTTP 200** / 4,277,646 B / SHA 同上 / **byteEqual=true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **HTTP 200** / 4,277,646 B / SHA 同上 / **byteEqual=true** |
| 服务 | PID **15220** `node server/serve.mjs --port 8787`（服务 `ui-v2/dist`，每次请求读文件 ⇒ **无需重启**；监听 `0.0.0.0:8787`） |
| 页面体检 | 右栏浏览器打开 `http://127.0.0.1:8787/`：标题「鸣潮伤害模拟器 · UI v2」、`#app` 已渲染、方案列表（含 `01弗坎洛`、`01绯洛穗-冒烟`）与「已同步到电脑存档」可见、无白屏 |

> 说明：`server/serve.mjs` 按「单文件成品」设计，**任何非 `/api/` 路径都返回同一个 `index.html`**（`sw.js`/`manifest.webmanifest` 亦然）⇒ 页面提示「PWA 注册失败，网页仍可正常使用」。属**既有服务端设计**（本批未改 `serve.mjs`），不影响页面功能与 8787 的字节核验。

**字节差两因数分解**（真跑三次构建，不是估算）：

| 臂 | `data/机制-状态.js` | 内联包 `resourceModelPackagesData.js` | dist 字节 |
|---|---|---|---:|
| B2 两者都退回主库 HEAD~1 | 旧（1,505,305 B） | 旧（956,603 B） | **4,259,543 B**（＝**与合入前 dist 逐位相同**） |
| B1 只把 `data/` 退回 | 旧 | 新（971,109 B） | 4,272,385 B |
| A 终态 | 新（1,516,327 B） | 新 | **4,277,646 B** |

- **UI/引擎手写源 = 0 B**（B2 与合入前 dist 完全相同 ⇒ 本批没改任何进产物的 UI 源）
- **内联包 +12,842 B**（956,603 → 971,109 的序列化结果）
- **`data/` +5,261 B**（原始 +11,022 B；构建期压缩会把大段中文注释与空白剥离，故不是线性）
- 相加 **+18,103 B** = 实测总差，无交互项。还原后重 build，dist SHA 与首建**逐位相同**；`data/机制-状态.js` 还原后 sha256 仍是 `e3c018f5…`、1,516,327 B，工作树复归干净。

---

## 8. 工作树与提交

**提交（显式路径，禁 `git add -A`，不推送）**

```
# ① 实现（cherry-pick 落地）→ 7032e552   7 文件 +611/−100
  _scripts/resource-model-admission.json
  _scripts/resource-model-runtime-selftest.mjs
  _scripts/resource-model-runtime-verify.mjs
  _scripts/test-engine.mjs
  data/机制-状态.js
  ui-v2/build/resourceModelPackagesData.js
  ui-v2/tests/resourceModelRuntime.test.js

# ② 收尾（本报告 + WORKLOG 集成行）→ 见 §12
  _work/dmg-r4-followup-integration.md   （`_work/` 在 .gitignore 内 ⇒ `git add -f` 显式路径）
  _memory/WORKLOG.md
```

**留在工作区未提交（按派单）**：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 在 `.gitignore` 内，**不提交**。

---

## 9. 待裁 / 未建（如实登记，逐条给依据）

> 来源报告 §7 的 10 条待裁全部**随批带入**，此处只点名与本批主库落地直接相关的几条；原文与推导见 `C:\002START\ww-parallel\lane-dmg-r4-windows\_work\dmg-r4-followup.md` §7。

| # | 项 | 现状 | 待裁点 |
|---|---|---|---|
| 1 | 守岸人「同一批核按最后一次生成起算 6 秒」 | 已按批近似落地 | 连击密集时伤害偏晚（保守）；逐枚精确需**多批独立计时**的队列原语（K1 只有牌型队列） |
| 2 | 轴尾无后续事件 ⇒ 到期不结算 | 与 `tick` 同族 | 需要时轴上补一行任意技能触发 |
| 3 | 演化段是否该打 `auto`（召唤物）标记 | 当前不带（`mechAppend:true`） | 若有「直接伤害」类判据要排除召唤物，需再判 |
| 4 | `e21/e31` 自动演化 vs 玩家手排 `e11` 双算 | 引擎无法分辨手排行 | 建议 UI 在守岸人 `e21/e31` 行加提示（本批不动 UI） |
| 5 | 爱弥斯【即刻响应】状态位与既有 C1 300% 暴伤读者**并轨** | 未并轨（并轨会改数字） | 并轨后玩家只看状态位即可，但需重锁 baseline |
| 6 | 固有「于万籁之前」200% 重击加深 | 仍 0 落点 | 需新增乘区读者（本批口径禁止） |
| 7 | C1【即刻响应·辉芒】（非战斗 4 秒、二段蓄力 +100 同步率） | 未建 | 缺非战斗计时事件源 |
| 8 | 坍缩核普攻每次生成几枚 | 仍 `gen:"unknown"` + `shTshHit` 默认 0 | 原文只写「生成坍缩核」未给枚数 |
| 9 | 重击解限「每 1 秒积蓄 1 段演算数据 → 转实论数据 + 生成坍缩核」 | 未建 | 缺「按住时长」外参 + 需「解限态」形态位 |
| 10 | 安可白咩失序的「受伤 −70% / 切人不中断」 | 只登记 | 防御效果，不进伤害 KPI |

---

## 10. 下一批建议

1. **给「真动数字」的资源补基准卡**：本批与 R4/R5 连续三批「无乘区读者 ⇒ 0 漂移」，鉴别力全靠 C 号成对臂。守岸人演化派生段是**目前唯一新增伤害事件**的机制 ⇒ 优先补一张**输出轴卡**（`空1` + 6 秒后普攻），把「每枚 1 只 e11、被并批时延后」钉成基准，并配「摘 append ⇒ 段 0」的反向。
2. **队列原语第二扩展点**：K1 已有牌型队列，但缺「多批独立计时」（本批 §9-1 的根因）与 `seq.different`（西格莉卡「额外获取一枚**不同**的符文」）。二者任一落地，都能同时收口本批近似与两条存量待裁。
3. **爱弥斯并轨评审**：C1 300% 暴伤读者改成读【即刻响应】状态位（而非轴行资源列），是本批 §9-5 的待裁；若拍板并轨，需同批重锁相关卡并按 113 §3 逐行归因。
4. 若继续资源批：优先**有乘区读者**的角色资源；纯账本批可继续走「0 漂移 + 形状断言」，但应在报告里显式标注「本批 baseline 看不见」的范围（113 §7）。

---

## 11. 复现命令

```powershell
cd C:\002START\鸣潮伤害模拟器2
node _scripts\test-engine.mjs                                             # 818 项
node _scripts\baseline-run.mjs                                            # 1255/1255
node _scripts\schema-check.mjs                                            # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                            # 426 轴 0 差
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off  # 426 / 0
node _scripts\resource-model-runtime-verify.mjs --admission --check        # 410/410/0
node _scripts\resource-model-runtime-selftest.mjs                         # 7/7/265
cd ui-v2; npm test                                                        # 482/482
cd ..; node _scripts\agent-text-lint.mjs --json
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json
git -c core.whitespace=cr-at-eol diff --check
node _scripts\verify-all.mjs --final --metrics --tag dmg-r4-followup-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
cd ui-v2; npm run build                                                   # dist 4,277,646 B
```

**本报告用到的三个核对脚本**（都在 `.jxai/tmp/`，只读、不改生产件）

1. 角色块深比对：`vm` 载入 `HEAD~1` / `c9d669d8` / 落地三份 `data/机制-状态.js`，逐角色 `JSON.stringify` 比对 ⇒ 落地与来源：`安可/爱弥斯/守岸人` 全等；落地与主库：`弗洛洛/绯雪` 全等；差异角色集合恰为那三个。
2. 资源键集合：`res` 键 405 → 410，added = `爱弥斯.即刻响应`、`守岸人.tshBorn`、`守岸人.tshDue`、`守岸人.tshEvo`、`安可.白咩失序`，removed = ∅。
3. 字节两因数分解：见 §7 三臂构建（B2/B1/A），三次都用 `npm run build`，A 臂 SHA 与首建逐位相同。

---

## 12. 补记（收尾提交后追加）

| 项 | 值 |
|---|---|
| 实现提交 | **`7032e552`**（cherry-pick 落地，7 文件 +611/−100） |
| 收尾提交 | **`1ae7cdf3`**　`docs(dmg-r4-followup-integration): R4 收尾批集成验收报告与 WORKLOG 登记`（2 文件 +313/−7） |
| 终态九闸 | 报告与 WORKLOG 入库后**再跑一次**同一命令（18:46:00 起，**149.9 s**）⇒ **9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**（fingerprint 4253 行差异 0｜vs-archive 差异 0｜baseline 1255/1255｜test-engine **818**｜schema H=0/W=72｜audit ⑥0/⑦0｜role-branches 真分支 0｜phase-fields 踩点 0｜domtest 9/9） |
| 日志 | `_work\verify\dmg-r4-followup-integration\`（本轮覆盖为**终态**树；旧一轮 18:40:30 读数已在 §6 留档） |
| 8787 二次核验 | `127.0.0.1:8787` 与 `10.114.48.130:8787` 均 **200 / 4,277,646 B / SHA `a3c8d781…b1c5` / byteEqual=true**（终态 dist，与首建 SHA 逐位相同） |
| 文档闸（终态） | `agent-text-lint` **PASS** errors=0 warnings=0（passedChecks 29）｜`doc-code-drift` 11 份 / 0 违规｜`check-paths` 352 文件 / 0 违规｜`diff --check` exit 0 |
| WORKLOG | 集成行 + §4 摘要已入库；**30,252 B < 30,720 B**（ACTIVE-SIZE 限额，压了三条旧集成行为指针） |
| 工作树 | 提交后 `git status --short` 仅 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 四项长期未跟踪；`ui-v2/dist/` 未提交 |
| 推送 | **未推送**（按派单） |

**结论不变**：R4 收尾批已进主库（`7032e552`），资源 **405 → 410**、0 数字漂移、不重锁 baseline、指纹不变；`818/1255/482`；426 轴 0 差、默认=显式关闭 426/0、准入 410/410/0、selftest 7/7/265；九闸 **9/0/0**；8787 双地址逐字节等于终态 dist；**未推送**。