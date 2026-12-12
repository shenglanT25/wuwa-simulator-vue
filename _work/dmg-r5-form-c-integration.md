# R5 形态/段位批 C · 集成验收报告（`dmg-r5-form-c-integration`）

> 派单：数字助理 2026-12-12 16:00（「把 R5 形态段位批 C 合入主库、验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-form-c`（分支 `parallel/dmg-r5-form-c`，起点 `6752b3e7`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `_work/dmg-r5-form-c.md`、R4 集成报告 `_work/dmg-r4-windows-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `866f1d33` 已 cherry-pick 为主库 **`adeadd3e`**（8 文件全冲突，按派单口径解：断言块 **C801–C806 → C816–C821** 并整块移到 C815 之后、`data/机制-状态.js` 按角色块合并、admission/内联包/runtime policy/selftest/ui 计数从合并后数据重算 **393 → 404**）。11 条资源**全部无乘区读者** ⇒ **0 数字漂移、不重锁 baseline、指纹不变**；**813 项**引擎、**1255/1255** 基线、**478** UI、**426 轴 0 差**；**九闸 9/0/0**；dist **4,245,611 B** / SHA-256 `8a1e69c9…073d` / SW `8a1e69c99b46`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `474041e1` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 393 / 393 / 0 | **404 / 404 / 0** | **+11** | `_scripts/resource-model-admission.json` → `summary`（328,009 B；sha256 `737b3a8c…8466`；旧 `fba5e970…6a47`） |
| 角色模型包（角色包 / 资源） | 60 / 393 | **60 / 404** | 0 / +11 | `node ui-v2/build/resourceModelPackages.js --write`（**953,553 B**，sha256 `1a224028…a5af`） |
| 编译视图（`resource-model-compile --no-write`） | 64 包 / 400 资源 / 80 窗 | **64 包 / 411 资源 / 82 窗** | 0 / +11 / **+2** | 末行 `resources=411 windows=82 … reconcile=ok(0)`（compile 口径 = 准入 404 + 通用包 7） |
| `DATA_STATES` 规则总数（含通用块） | 829 | **851** | **+22** | `node _scripts/phase-fields.mjs` 首行「实测：851 条 rules」 |
| `test-engine` | 807 | **813** | **+6**（C816–C821） | 末行「全部通过 (813 项)」 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 汇总行（verified 0 / pending 0 / exempt 1） |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | `[res-runtime-verify]` 末行；准入 supported **404/404** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | `[res-runtime-default-vs-off]`（compiled=1/effective=1 vs 1/0） |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 478/478 | **478/478** | 0 | `cd ui-v2 && npm test` |
| `data/机制-状态.js` | 1,444,051 B | **1,492,189 B** | **+48,138 B** | 16,160 行全 CRLF / bare-LF **0** / UTF-8 无 BOM / sha256 `8821d120…f839` |
| `_scripts/test-engine.mjs` | 4,565,757 B | **4,602,830 B** | **+37,073 B** | 断言块 + 夹具/计数改动 |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`474041e1`**（`docs(dmg-r4-windows-integration)…`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r5-form-c`，提交 **`866f1d33`**（基于 `6752b3e7`；作者 `Wu <1020122541@qq.com>`） |
| 取对象方式 | 主库无该对象 ⇒ `git fetch "C:\002START\ww-parallel\lane-dmg-r5-form-c" parallel/dmg-r5-form-c`（fetch 后 `cat-file -t 866f1d33` = commit） |
| cherry-pick | `git cherry-pick 866f1d33` ⇒ **8 文件冲突（UU）**，按派单口径解冲突后 `git commit -F`（提交完成后 `CHERRY_PICK_HEAD` 已清） |
| 落地提交 | **`adeadd3e`**　`feat(res): R5 形态/段位批 C——釉瑚/鉴心/秧秧·玄翎/景燃/千咲/绯雪 资源账与入口（404 准入，C816-C821）` |
| 提交范围 | `git show --numstat` = 11 文件 **+1,737 / −132**（来源 11 文件 +1,739 / −120：断言块顺延并整块迁移、`FULL_KEYS` 与 `_axis.fields` 并集 ⇒ 行数小幅不同，语义相同） |
| 逐文件 diff | admission +440/−78｜test-engine +500/−11｜`data/机制-状态.js` +503/−9｜test-engine 报告源件 `_work/dmg-r5-form-c.md` +262/0｜ui test +12/−11｜WORKLOG +2/−14｜verify +6/−2｜selftest +3/−3｜内联包 +1/−1｜另两个 ui 测试 +4/−1、+4/−2（自动合并） |
| 提交信息修正 | 来源主题按合并后事实补「（404 准入，C816-C821）」；正文把「357/357/0，60 包 842,792 B」「C801–C806」「798/798」改为合并后实测（404/404/0，953,553 B；C816–C821；813 项） |

---

## 2. 冲突与合并口径（8 文件逐一）

| 文件 | 冲突数 | 处理 |
|---|---:|---|
| `_scripts/test-engine.mjs` | 9 | ① `FULL_KEYS`：主库 R4/R5 行保留，`秧秧·玄翎` 行补 `"贯珠"`；② 新键块：主库 15 行（R5 散点 A + R4）之后追加来源的 `"鉴心": ["气"],`（千咲两条已自动并入既有千咲行）；③ 轴级输入 `defs`：主库 R4 五行与来源 `yhSfHit/jxQiHit/qxMxPerSec` 并集；④ C416 键序列：`fxHyHit` 后插入 `yhSfHit,jxQiHit,qxMxPerSec`（实跑 C416 逐键相符）；⑤ `pilotsOk`、C743 文案、C744 注释、`kindsOk`：393 → **404** 并从合并后包重算 |
| 同上（断言块） | — | 来源整块断言（原 C801–C806）落地时位于主库 C800 之后、C801（体系链批 B）之前；按派单**顺延为 C816–C821 并整块移到 C815 之后**（文件顺序与编号一致；断言体一字未改，实跑末行 **813 项**，编号 C815→C816…C821 连续、无重号） |
| `data/机制-状态.js` | 1 | 唯一冲突在 `DATA_AXIS_FIELDS`（散点 A 的 赞妮/嘉贝莉娜/洛瑟菈/珂莱塔 块 vs 本批 釉瑚/鉴心/景燃 块）⇒ **两段并集**（补回 珂莱塔 的 `],[},` 收尾）；其余块与聚合表 `T` **自动合并**：绯雪 `居合架势`/`jhBlocked`、秧秧·玄翎 `贯珠`、千咲 `电锯热力/命弦本流`、`_axis` 三条输入（`yhSfHit/jxQiHit/qxMxPerSec`）均已在位（逐块 grep 核对） |
| `_scripts/resource-model-admission.json` | 7 | 取主库后**从合并后数据重算**：`--admission --write` ⇒ resources **404** / supported **404** / blocked 0，sha256 `737b3a8c…8466`（328,009 B） |
| `ui-v2/build/resourceModelPackagesData.js` | 1 | 取主库后重生成：`node ui-v2/build/resourceModelPackages.js --write` ⇒ `bytes=953553 changed=true` |
| `_scripts/resource-model-runtime-verify.mjs` | 1 | 主库 R5/R4 历史注释保留，追加 `dmg-r5-form-c` 段（393 → **404**，11 条明细）；`ADMISSION_POLICY` 393 → **404**；文件头「冻结策略固定为 393（dmg-r4-windows 起）」→ **404（dmg-r5-form-c 起）** |
| `_scripts/resource-model-runtime-selftest.mjs` | 3 | `assertGreen` 默认参数与子集断言 393 → **404**；文件头正臂注释并集（404/404 + 本批 11 条明细） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 | 六处 393 → **404**（前提用例标题、全库条数串与批次枚举追加 `+ dmg-r5-form-c 釉瑚 2/鉴心 2/秧秧·玄翎 1/景燃 1/千咲 3/绯雪 2`、`fp.counts.*`、`adm.total/supported`）；另补一行历史注释（R4 → 本批）。**不增删用例** |
| `_memory/WORKLOG.md` | 2 | 按派单「保留主库历史＋来源 lane 行＋集成行并集」：第 1 处保留主库 R4/散点A/体系B/R3 行 + 来源 lane 行；第 2 处来源侧全是更旧的同批行（主库版本更新）⇒ 取主库。按 ACTIVE-SIZE 限额把 14 条旧认领行归档为 1 条指针（腾 ~5.1 KB，见 §8） |

> 说明：`ui-v2/tests/resourceStateFlow.test.js`（+4/−2）与 `resourceAnomaly.test.js`（+4/−1）**自动合并零冲突**；`_work/dmg-r5-form-c.md` 为来源新增文件（`_work/` 被忽略 ⇒ cherry-pick 自带即入库）。

---

## 3. 本批内容：11 条资源 / 22 条规则 / 8 个轴行字段 / 3 个轴级输入

> 逐条原文出处与「建/不建」理由见来源报告 `_work/dmg-r5-form-c.md` §1、§3；口径：只建资源账 + 入口，**不新增任何乘区读者**；原文没给的量走轴级输入默认 0（不猜）。

| 角色 | 资源（上限 / 初始） | 规则 | 轴行字段 | 轴级输入 |
|---|---|---|---:|---|
| 釉瑚 | 霜色 9999（哨兵，原文未给上限）/0、飞白 1/0 | 4（普攻命中 +`yhSfHit`；飞白 四种各不同或合说 ⇒ 1；诗中物清 0） | `yhSf`、`yhFb` | `yhSfHit` |
| 鉴心 | 气 120/**120**、周天段位 3/0 | 5（a1~a4/e01/e11/变1 +`jxQiHit`；z1 清空；e32/e33/e34 反推段位；e21/z1 归 0） | `jxQi`、`jxZt` | `jxQiHit` |
| 秧秧·玄翎 | 贯珠 1/`chain>=2?1:0` | 3（进战 enter / 恢复意识 revive ⇒ 1 并 +2 苍翎、重置绝息·流岚 ICD；普攻 a01~a04/a11~a14 take all） | `yyGz` | — |
| 景燃 | 阴阳（负阴/抱阳）1/0 | 2（z01 ⇒ 抱阳 0；z11 ⇒ 负阴 1） | `jrYY` | — |
| 千咲 | 电锯热力 100/**100**、命弦·本流 100/**100**、`qxMxLast` 内部簿记 | 5（造成伤害 ⇒ 电锯热力重置 100；自身击败 +100；r21 重置 100；按整秒 +`qxMxPerSec`） | `qxHeat`、`qxMx` | `qxMxPerSec` |
| 绯雪 | 居合架势 1/0、`jhBlocked` 诊断 999/0 | 3（a21 ⇒ 1 且寒意<100 时诊断 +1；r11 ⇒ 0） | `fxJh` | — |

新增断言（守点摘要，均含「改坏必红 / 还原复绿」与逐字节还原）：

| C 号（来源号） | 名称 | 关键读数（实测） |
|---|---|---|
| **C816**（C801） | 釉瑚霜色/飞白 | 声明 `[9999,0,"unknown"]` / `[1,0]`；轴行 `["yhSf",9999,0]`/`["yhFb",1,0]`；生成 `yhSfHit=2` 两击 **4**、关输入 **0**；飞白 四种各不同 **1** / 合说四个相同 **1** / 三联+1 **0** / 两对 **0** / e11 后 **0**；无读者（4 击逐位同）；反向两处摘除 |
| **C817**（C802） | 鉴心气120/周天段位 | `[120,120,"unknown"]`/`[3,0]`；满值 120 / 显式 0；生成（`jxQiHit=10`）两击 **20**、z1 清空 **0**；周天 `e21:0/e32:1/e33:2/e34:3/z1:0`；无读者（4 击）；反向三处 |
| **C818**（C803） | 秧秧·玄翎贯珠C2 | `[1,"chain >= 2 ? 1 : 0"]`；初值 C2 **1** / C0 **0** / 显式 0；进战 `{gz:1,cl:2,jue:-99,ll:-99}`、恢复意识 `{gz:1,cl:2}`；a01 take ⇒ **0**、e01 ⇒ **1**；无读者（5 击含 C1 抗坠）；反向三处 |
| **C819**（C804） | 景燃负阴抱阳 | `[1,0]`；起手 默认 **0** / 填 1 → **1**；z01 → **0**、z11 → **1**；无读者（3 击形态互换伤害逐位同）；反向两处 |
| **C820**（C805） | 千咲电锯热力/命弦本流 | `[100,100,"known"]`/`[100,100,"unknown"]`；显式 0 起手第一击回到 **100**、0 倍率行不重置；r21 重置 **100**、自身击败 **100**、按秒（3/s @1,2,5,9）**9** / `qxMxLast=9`；无读者（4 击）；反向三处 |
| **C821**（C806） | 绯雪居合架势 | `[1,0]`／诊断 `[999,0]`；起手 默认 0 / 填 1 → 1；`a21` 寒意 0 ⇒ 架势 **1** + 诊断 **1**；寒意 300 ⇒ 架势 1 + 诊断 **0**；r11 ⇒ **0**；无读者（3 击）；反向三处 |

**另同步的三处既有断言（非放宽）**：C416（+3 轴级输入进声明清单与「默认 0」判据）、C743/C744（60 包 / **404** 资源）、`FULL_KEYS` 夹具（鉴心气、秧秧·玄翎贯珠、千咲两条，机制断言一律从 0 起）。

---

## 4. 数字归因：0 漂移（逐条）

**总账：0 数字漂移。** `baseline-run` **1255/1255**、权威(verified) 漂移 **0**、未核(pending) 漂移 **0**、不适用(exempt) 1；**未重锁任何卡**；指纹 `4253` 行差异 **0**、`--vs-archive` 差异 **0**。

| # | 改动 | 为什么 0 漂移 | 鉴别证据 |
|---|---|---|---|
| 1 | 釉瑚 霜色/飞白 | 无 `resGate`/`res`/`ticksFrom` 读者；飞白判据读 `seq.*`（吉兆序列），不是伤害 | C816 ④⑤ |
| 2 | 鉴心 气/周天 | 气只进资源账与 z1 清空；周天只记账（W-01 不建吞技能门） | C817 ④⑤ |
| 3 | 秧秧·玄翎 贯珠 | 337.98% 的 z52 追加段**未接**（与 C1 同 code 会混账），只建池 + take all | C818 ④⑤ |
| 4 | 景燃 阴阳 | 形态位只在 z01/z11 记账，不进任何倍率/门槛 | C819 ④⑤ |
| 5 | 千咲 电锯热力/命弦·本流 | 两条只是池 + 重置/按秒；衰减、熄火门、掠行消耗**未建**（无 code） | C820 ④⑤ |
| 6 | 绯雪 居合架势/`jhBlocked` | 形态位 + 纯诊断计数（寒意<100 只记账、伤害照算） | C821 ④⑤ |

**对照检查**：11 个新键（霜色 / 飞白 / 气 / 周天 / 贯珠 / 阴阳 / 电锯热力 / 命弦本流 / qxMxLast / 居合架势 / jhBlocked）在 `data/增益-BUFFS.js` 与 `data/机制-修正.js` **全部 0 命中**；准入 `reader` 维未增（`jhBlocked` 只被自身 `gain` 写）。

**覆盖面诚实说明（113 §7）**：`baseline` 与指纹对这 11 条**完全不可见**（只进资源账与诊断）；能守它们的只有 C816–C821 的声明层 + 成对臂 + 生成/消耗/切换读数 + W-01 + 反向判据。`schema-check` 看不见行为，只守 S5 轴行字段/资源声明/`initFromAxis` 形状（H=0 说明 11 条声明与 `DATA_AXIS_FIELDS` / `initFromAxis` 全部对齐）。

---

## 5. 指定检查（逐命令末行）

| # | 命令（工作区根） | 退出码 | 末行 / 关键判据 |
|---|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (813 项)**；C816–C821 全 PASS，C801–C815（体系链 B + 散点 A + R4）原样保留 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | `汇总：1255/1255 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；闸1c verified 144 张、棘轮上限 140 |
| 3 | `node _scripts/schema-check.mjs` | 0 | `S0~S5：H 0`；`S3：W 71 / S4：W 1`；`结论：结构契约通过` |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | `轴 426 条 ｜ 与 legacy 逐位一致 426 ｜ 差异 0 ｜ 准入 supported 404/404` |
| 5 | `… --default-vs-explicit-off` | 0 | `轴 426 条 ｜ 默认臂与显式关闭臂逐位一致 426 ｜ 差异 0`（compiled=1/effective=1 vs 1/0） |
| 6 | `… --admission --check` | 0 | `CHECK PASS … resources=404 supported=404 blocked=0 sha256=737b3a8c…8466` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | `tests 478 / pass 478 / fail 0`（38.4 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | `errors 0 / warnings 0 / failedChecks 0 / passedChecks 29`（WORKLOG **28,935 B** ≤ 30,720 B 限额） |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | `filesScanned 352 / violations 0` |
| 12 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（`data/机制-状态.js` 保持 CRLF；裸 `diff --check` 的 CR 噪声按 113 §8 不处理） |

> **`git diff --check` 说明**：与 R4 同因——`data/机制-状态.js` 索引里是 CRLF、仓库未设 `core.whitespace=cr-at-eol`，裸 `git diff --check` 会把新增行 CR 报成 trailing whitespace；按 113 §8「CRLF 不得转 LF」未改行尾，用 `-c core.whitespace=cr-at-eol` 复核 exit 0；提交后干净树上裸 `git diff --check` 亦 0。

---

## 6. 九闸

```
node _scripts/verify-all.mjs --final --metrics --tag dmg-r5-form-c-integration \
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

| 闸 | 状态 | 原始读数 |
|---|---|---|
| fingerprint | PASS | 4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS | 差异 0 / exit 0（存档 `fp-archive-dmg-g5-readers-integration.json`） |
| baseline-run | PASS | 1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS | 813 项 / exit 0 |
| test-engine@sandbox | **SKIP** | 需独立受限令牌子会话（**跳过 ≠ 通过**；按派单「无需受限档」未跑） |
| schema-check | PASS | H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS | ⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS | 真分支 0 处 / exit 0 |
| phase-fields | PASS | 踩点 0 条 / PASS / exit 0（**851** 条 rules） |
| domtest | PASS | 9/9 支 / 失败 0 / exit 0 |

**合计 9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜154.5 s**（日志与 `summary.json`/`metrics.json`：`_work\verify\dmg-r5-form-c-integration\`）。

---

## 7. 构建、dist 与 8787

### 7.1 构建

| 项 | 值 |
|---|---|
| 命令 | `cd ui-v2 && npm run build`（vite 6.4.6，singlefile 插件） |
| 结果 | `229 modules transformed`，`built in 2.32s`，exit 0 |
| dist/index.html | **4,245,611 B**，SHA-256 **`8a1e69c99b46f82484046f446060548d2d66180c119a01b57c8e06385f12073d`** |
| SW 版本 | `ui-v2\dist\sw.js` 的 `CACHE_VERSION` = **`8a1e69c99b46`**（= dist SHA 前 12 位） |

### 7.2 dist 增量归因（A/B 实测，非估算）

| 臂 | 构建输入 | dist bytes | 相对 `474041e1` 的 dist |
|---|---|---:|---:|
| 基准 | 旧数据 + 旧内联包（= R4 交付） | 4,197,859 | — |
| A | **新内联包** + 旧数据 | 4,222,932 | **+25,073** |
| B | **新数据** + 旧内联包 | 4,220,538 | **+22,679** |
| 终态 | 新数据 + 新内联包 | **4,245,611** | **+47,752** |

`25,073 + 22,679 = 47,752` ⇒ **两因子严格可加、无交互项**。A/B 期间被临时换回的两份文件已按 §1 的 `git show`/备份副本还原并核 sha256（数据 `8821d120…f839`、内联包 `1a224028…a5af`），终态重建后的 dist SHA 与首次构建**逐位相同**。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`0.0.0.0:8787` LISTENING）；按请求现读 `dist/index.html` ⇒ 重建即时生效，**未重启** |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，4,245,611 B，SHA-256 `8a1e69c9…073d`，`Buffer.equals(dist)` = **true** |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，4,245,611 B，SHA-256 `8a1e69c9…073d`，`Buffer.equals(dist)` = **true** |
| 两地址互比 | `local == lan` = **true** |
| `fc /b` 复核 | `dist↔local`、`dist↔lan` 均 `FC: no differences encountered`（exit 0） |

---

## 8. 工作树与提交

| 项 | 状态 |
|---|---|
| `git status --short` | 仅 4 个长期未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`（**均不提交**） |
| 实现提交 | **`adeadd3e`**（11 文件 +1,737/−132；含来源报告 `_work/dmg-r5-form-c.md`；主题按合并后事实补「404 准入，C816-C821」） |
| 文档提交 | **`92a93d59`**（本报告 + `_memory/WORKLOG.md`，2 文件 +230；两条**显式路径**，未用 `git add -A`；`_work/` 被 `.gitignore` ⇒ 报告用 `git add -f` 显式加，与其既跟踪的 95 份 `_work/` 报告同口径） |
| 收尾提交 | 本补记（报告补记收尾提交号）；未提交 dist / `_export/` / `ui-v2.zip` / 技能草稿 / 117 |
| WORKLOG 归档 | 按 ACTIVE-SIZE 限额把 14 条更早的认领行（r6-governance / fix-t3-t4-followup / r2-qiuluo / g5-readers / res-g3 / g6-readers / fix-t2-t5 / fix-t3-t4）并成 1 条指针（§4 摘要与 `_work/*-integration.md` 仍留全部读数）；本批新增 lane 行 + 集成行 + §4 摘要 |
| 推送 | **未推送** |

---

## 9. 待裁 / 未做（如实）与下一批建议

| # | 事项 | 现状 | 建议 |
|---|---|---|---|
| 1 | 釉瑚【霜色】上限（W-35） | 原文未给 ⇒ 哨兵 9999 + init 0 + 不建门 | 有实机值再改成满值口径 + 「满即落霜坠」诊断 |
| 2 | 秧秧·玄翎 贯珠 337.98% 的 `z52` 追加段 | **未接**（与 C1 抗坠同 code 会混账） | 新建独立 tag（如 `z52gz`）拆账，属**会动数字**的批，需 baseline 逐行归因 + 重锁 |
| 3 | 千咲 命弦·掠行 消耗 50（C5 → 25） | 掠行无伤害行/事件 code ⇒ 未接 | 需要「非伤害技能行」或复用轴级事件；给了落点再补 |
| 4 | 千咲 电锯热力 衰减速率 / 熄火门 /【电锯模式】形态位 | 原文未给 ⇒ 只建计数（W-43 建计数不建门） | 先拿「进入电锯模式」的触发技能证据，再建 form + 诊断门 |
| 5 | 绯雪【沉息】 | 只登记不建对象（无计数/时长/独立行，进入 = 按住普攻） | 若要接，需「按住/蓄力时长」新原语；当前无数值后果，建议继续只登记 |
| 6 | 釉瑚【飞白】额外共振值伤害 /【双关】治疗 | 只建组合位；两条数值通路未建 | 与「共振值伤害/治疗进账」承载原语一起裁定 |
| 7 | 五人满值/形态替换门（霜色满、气满、贯珠、电锯模式、居合架势） | 按 W-01 不建吞技能门，报告留痕 | 无需动作（口径已定） |

**下一批建议**：① 优先做「收尾件 + 不碰乘区」的项——鉴心 C1 获取效率基数、秧秧·玄翎 z52 独立 tag（**须单批做，会动数字**）、绯雪沉息登记保持；② 千咲若要闭合池子流转，先解决「非伤害技能行」原语（同一原语还能给掠行/蓄力类技能用）；③ 独立 lane 再起时务必以合并后 HEAD（`adeadd3e`）为起点，避免再踩「C 号 + 准入计数」双冲突。

---

## 10. 边界与声明

1. 本批**未推送**；未打包 zip、未重打离线 HTML、未动手机/移动端。
2. 未改 `ui-v2/src/**`（只改测试与生成件）、`鸣潮伤害模拟器.html`、`data/增益-BUFFS.js`、`data/机制-修正.js`、基准卡与指纹存档。
3. 生产数据文件保持 **UTF-8 无 BOM + CRLF**（16,160 行 CRLF / 0 bare-LF）；`*.mjs`/`*.js`（含 ui-v2）保持原 **LF**；`resource-model-admission.json` 与内联包保持生成器格式。
4. 九闸内 `test-engine@sandbox` 为 **SKIP**（按派单「无需受限档」），**跳过 ≠ 通过**；如需闭闸，交独立 `workspace-write` 子会话只读复跑并回执末行。