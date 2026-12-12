# R4 形态窗批 · 集成验收报告（`dmg-r4-windows-integration`）

> 派单：数字助理 2026-12-12 15:39（「把 R4 形态窗批合入主库、验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r4-windows`（分支 `parallel/dmg-r4-windows`，起点 `6752b3e7`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `_work/dmg-r4-windows.md`、散点 A 集成报告 `_work/dmg-r5-scatter-a-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `2c659d1a` 已 cherry-pick 为主库 **`e75bdf02`**（7 文件全冲突，按派单口径解：断言块 **C801–C805 → C811–C815**、`data/机制-状态.js` 按角色块合并、admission/内联包/runtime/selftest/ui 计数从合并后数据重算 **382 → 393**）。11 条资源**全部无乘区读者** ⇒ **0 数字漂移、不重锁 baseline、指纹不变**；**807 项**引擎、**1255/1255** 基线、**478** UI、**426 轴 0 差**；**九闸 9/0/0**；dist **4,197,859 B** / SHA-256 `2ef2b872…ec37` / SW `2ef2b8724f7c`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `e13d8a66` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 382 / 382 / 0 | **393 / 393 / 0** | **+11** | `_scripts/resource-model-admission.json` → `summary`（sha256 `fba5e970…6a47`；旧 `b9ad6373…39fa`） |
| 模型包（角色包 / 资源） | 64 / 382 | **64 / 393** | 0 / +11 | `node ui-v2/build/resourceModelPackages.js --write`（**925,231 B**，sha256 `1bcb48e8…0656e`） |
| 编译件（`resource-model-compile`） | 64 包 / 389 资源 / 77 窗 | **64 包 / 400 资源 / 80 窗** | 0 / +11 / **+3** | 末行 `resources=400 windows=80 … reconcile=ok(0)`（compile 口径 = 准入 393 + 通用包 7；三条新窗 = 光翼共奏之时 / 流光增幅 / 于此释放） |
| `DATA_STATES` 规则总数（含通用块） | 803 | **829** | **+26** | `node _scripts/phase-fields.mjs` 首行「实测：829 条 rules」 |
| `test-engine` | 802 | **807** | **+5**（C811–C815） | 末行「全部通过 (807 项)」 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 汇总行（verified 0 / pending 0 / exempt 1） |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | `[res-runtime-verify]` 末行；准入 supported **393/393** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | `[res-runtime-default-vs-off]`（compiled=1/effective=1 vs 1/0） |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 478/478 | **478/478** | 0 | `cd ui-v2 && npm test` |
| `data/机制-状态.js` | 1,419,216 B | **1,444,051 B** | **+24,835 B** | 15,666 行全 CRLF / bare-LF **0** / UTF-8 无 BOM / sha256 `80b5d0da…18c86` |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`e13d8a66`**（`docs(dmg-r5-scatter-a-integration)…`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r4-windows`，提交 **`2c659d1a`**（基于 `6752b3e7`） |
| 取对象方式 | 主库无该对象 ⇒ `git fetch "C:\002START\ww-parallel\lane-dmg-r4-windows" parallel/dmg-r4-windows`（fetch 后 `cat-file -t 2c659d1a` = commit） |
| cherry-pick | `git cherry-pick 2c659d1a` ⇒ **7 文件全冲突**（`UU`），按派单口径解冲突后 `git commit -F`（保留来源作者 `lane-dmg-r4-windows <lane@local>`） |
| 落地提交 | **`e75bdf02`**　`feat(res): R4 形态窗批…（资源账+入口，0 乘区读者，393 准入，C811-C815）` |
| 提交范围 | `git show --numstat` = 7 文件 **+1,213 / −86**（来源 +1,211 / −84：多 2 行来自 `_axis.fields` 并集的收尾 `},` 与 C744 注释的并集说明） |
| 逐文件 diff | admission +406/−45｜test-engine +496/−13｜`data/机制-状态.js` +288/−10｜ui test +13/−12｜verify +6/−2｜selftest +3/−3｜内联包 +1/−1 |
| 提交信息修正 | 来源主题里的「357准入，C801-C805」按合并后事实改为「**393准入，C811-C815**」；正文其余部分逐字保留 |

---

## 2. 冲突与合并口径（7 文件逐一）

| 文件 | 冲突数 | 处理 |
|---|---:|---|
| `_scripts/test-engine.mjs` | 9 | ① `FULL_KEYS` 两段：**按语义并集**——`"嘉贝莉娜": ["yu","zuihuo"]`、`"安可": ["stk","失序值"]`、`"爱弥斯": ["starLeft","aimStar","流溢辉光"]`（避免「同键后写覆盖」导致 `aimStar`/`stk` 不再归零的老坑），另新增 `"布兰特": ["喝彩"]`、`"奥古斯塔": ["战势","权炳"]`，两批注释全保留；② `defs` 对象与 C416 键序列：主库 3 条（`znKdHit/gblZuihuoHit/ktyXhAt`）＋本批 5 条（`bltHcGain/agsZsGain/agsQbGain/ankSxzGain/shTshHit`）并集；③ `pilotsOk` 计数 **393**、C743 文案「60 包/393 资源」、C744 注释（准入双份口径补齐 346/359/382/393 各档）、`kindsOk` **393** |
| 同上（断言块） | — | 来源整块断言（原 C801–C805）落地时位于主库 C800 之后、C801（体系链批 B）之前；本批按编号顺延为 **C811–C815** 并**整块移到 C810 之后**（文件顺序与编号一致；断言体一字未改，实跑末行仍是 **807 项**，编号 C800→C801…C810→C811…C815 连续、无重号） |
| `data/机制-状态.js` | 1 | 唯一冲突在 `DATA_AXIS_FIELDS._axis.fields` 尾块 ⇒ **并集**（主库散点 A 3 条 + 本批 5 条）。五个角色的 `res` / `rules` 块与 `T` 集中表**自动合并**且逐块核对：爱弥斯 4 条 res + `rules[37..42]`、布兰特 `res {}` → 2 条 + `rules[3..6]`、奥古斯塔 `crown` 后 2 条 + `rules[8..15]`、安可 `xmUntil` 后 2 条 + `rules[6..9]`、守岸人 `实论数据` 后 1 条 + `rules[4..7]`；`T` 表 5 条（安可/爱弥斯并入既有条目，布兰特/奥古斯塔/守岸人新建块）；`DATA_AXIS_HINTS` 爱弥斯三条文案自动并入 |
| `_scripts/resource-model-admission.json` | 1 | 取主库后**从合并后数据重算**：`--admission --write` ⇒ resources **393** / supported **393** / blocked **0**，sha256 `fba5e970cd95317724c771271f85eadefdf921a01cf9241de6da8cbdc7396a47`（318,943 B） |
| `ui-v2/build/resourceModelPackagesData.js` | 1 | 取主库后重生成：`node ui-v2/build/resourceModelPackages.js --write` ⇒ `bytes=925231 changed=true`（sha256 `1bcb48e8…0656e`） |
| `_scripts/resource-model-runtime-verify.mjs` | 1 | `ADMISSION_POLICY` 382 → **393** + 本批 11 条明细注释；另把文件头「冻结策略固定为 382 supported」改为 **393（dmg-r4-windows 起）** |
| `_scripts/resource-model-runtime-selftest.mjs` | 3 | `assertGreen` 默认参数与子集断言 382 → **393**；文件头正臂注释并集（393/393 + 本批 11 条） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 | 六处冲突全部 382 → **393**（前提用例标题、全库资源条数串、`fp.packages.length` / `fp.counts.packages` / `fp.counts.pilots` / `fp.counts.admitted` / `adm.total` / `adm.supported`）；另修两处**非冲突残留** `fp.counts.packages/pilots = 382` → 393（同一断言块内，HEAD 侧只有 382 的旧值）。**不增删用例** |

> **一处过程返工**：首次 `--admission --write` 发生在 `resource-model-runtime-verify.mjs` 的头部注释改动**之前**，冻结件记录的 `source.generator.sha256` 因此对不上（`--check` 报 `source.generator.bytes/sha256` ✗）；把 verify.mjs 定稿后**重跑 write**，得到最终 `fba5e970…`，`--check` 才 PASS。留痕于此，避免以后误判「冻结件自己漂了」。

---

## 3. 本批内容：11 条资源 / 26 条规则 / 6 个轴行字段 / 5 个轴级输入

> 逐条原文出处：`_scripts/_appfeng-cache/{1210,1206,1306,1203,1505}.json`。口径：只建资源账 + 入口，**不新增任何乘区读者**；W-01 不建吞技能门（玩家在轴里选技能）；原文没给的量走轴级输入默认 0。

| 角色 | 资源（上限 / 初始） | 规则 | 轴行字段 | 轴级输入 |
|---|---|---|---:|---|
| 爱弥斯 | 流溢辉光 600/600、光翼共奏Until -1、流光增幅Until -1、于此释放Until -1 | 6（`rules[37..42]`：C5 击败重置 600、a04/a14 开 5s、e01/e11 清、r31 清两窗、变01/变11 开 15s、r21 清流光增幅并开 60s） | `lyhg` | — |
| 布兰特 | 喝彩 100/100、幕间掌声 flag | 4（三句获取、燃焰再获得一份、a11 清空、变1 置位） | `hc` | `bltHcGain` |
| 奥古斯塔 | 战势 100/100、权炳 100/100 | 8（战势获取/变1 回满/四技能清空；权炳获取/变1+20/e01+10/r1+40/e31 清空） | `zs`、`qb` | `agsZsGain`、`agsQbGain` |
| 安可 | 失序值 100/100、黑咩失序 flag | 4（获取、z01 清空、z11 清空+置位、r11 关位） | `sxz` | `ankSxzGain` |
| 守岸人 | 坍缩核 5/**0**（场上造物，没给起手 ⇒ 不猜满） | 4（满 5 催生清空 → 普攻按输入生成 → 空1 +1 → e21/e31 全清，**顺序即「先催生再生成」**） | `tsh` | `shTshHit` |

新增断言（守点摘要，均含「改坏必红 / 还原复绿」与逐字节还原）：

| C 号（来源号） | 名称 | 关键读数（实测） |
|---|---|---|
| **C811**（C801） | 爱弥斯流溢辉光600/三窗(C5重置·三窗开/清·无读者·反向) | 声明 `[600,600,"none"]`、三窗 init `[-1,-1,-1]`；光翼共奏 `a04=6/a14=6/a01=-1/e01=-1/e11=-1/late=6`；流光增幅/于此释放 `变01=16/变11=16/r21流=-1/r21此=61/变后r21=-1/r31两窗=-1`；C5 `5链=600/0链=0/未击败=0`；⑥ 11 击默认↔显式 0 逐位同；⑦ 五处摘除逐项（600→0、6→-1、-1→6、16→-1、61→-1） |
| **C812**（C802） | 布兰特喝彩100(未知量·燃焰×2·a11清空)+幕间掌声 | 声明 `[100,100,"unknown"]`；生成 `默认0 / 填7=7 / 变奏7 / 解放0 / 燃焰14 / 燃焰变奏7 / 夹100`；a11 `0`；幕间掌声 `变1=true`；⑥ 4 击同；⑦ 四处摘除（0/7/100/false） |
| **C813**（C803） | 奥古斯塔战势/权炳(变1回满/+20·e01+10·r1+40·清空) | 战势 `a1=5/z01=5/夹100`、权炳 `a1=4`；变1 战势 **100** / 权炳 **20**；e01 **10**、r1 **40**；z11/z21/z31/s31 与 e31 **全 0**、0 点照打；⑥ 7 击同；⑦ 五处摘除（0/30/40/0/70） |
| **C814**（C804） | 安可失序值100(未知量·z01/z11清空)+黑咩失序 | 生成 `a01/e11/变1/a21 各 9`、夹 100、默认 0；`z01=0 且不开窗`、`z11=0 且开窗`、`r11 关窗`；⑥ 5 击同；⑦ 四处摘除（0/50/50+false/true） |
| **C815**（C805） | 守岸人坍缩核5枚(空1+1·普攻未知量·e21/e31全清·满5催生·初始0) | 默认 **0** / 显式 5；`a1 默认0 / 空1+1 / a1 填2 / 六连空1 夹5`；`e21=0/e31=0/0 枚照打`；满 5 催生 `起手5→0 / 起手4 不催生 / 起手4+2→5`；⑥ 5 击同；⑦ 四处摘除（5/0/0/5） |

**另同步的三处既有断言（非放宽）**：C337（安可 `res` 4→6、`rules` 6→10 的新形状 + `z01/z11/r11` 三条单技能规则在位）、C416（+5 轴级输入进声明清单与「默认 0」判据）、C743/C744（60 包 / **393** 资源）。

---

## 4. 数字归因：0 漂移（逐条）

**总账：0 数字漂移。** `baseline-run` **1255/1255**、权威(verified) 漂移 **0**、未核(pending) 漂移 **0**、不适用(exempt) 1；**未重锁任何卡**；指纹 `4253` 行差异 **0**、`--vs-archive` 差异 **0**。

| # | 改动 | 为什么 0 漂移 | 鉴别证据 |
|---|---|---|---|
| 1 | 爱弥斯 流溢辉光（init 600 / C5 重置 600） | 唯一原文读者是「机兵形态且 >200 可流光突进」（机动），库内无 `resGate`/`res`/`ticksFrom` 读者 | C811 ⑥ + ⑦（摘 C5 ⇒ 0） |
| 2 | 爱弥斯三窗（Until 时刻戳） | 三窗只有写点、无读者（效果 = 技能可用性/共鸣率前置，W-01 不建门） | C811 ⑦（摘 a04/变01/r21 ⇒ 窗值回落） |
| 3 | 布兰特 喝彩 / 幕间掌声 | 喝彩只做四档治疗阈值（治疗不进伤害）与替换门（W-01）；flag 纯形态 | C812 ⑥⑦ |
| 4 | 奥古斯塔 战势 / 权炳 | 替换门按 W-01 不建；两条资源无乘区读者 | C813 ⑥⑦ |
| 5 | 安可 失序值 / 黑咩失序 | 失控/暴走之炎倍率是既有静态条目，未动；状态位只做记录（原文未给时长，不编） | C814 ⑥⑦ |
| 6 | 守岸人 坍缩核 | 演化伤害仍由玩家手排 e11；6 秒自动演化属派生召唤排程，本批**不建**（登记） | C815 ⑥⑦ |

**对照检查**：`grep` 11 个新键（流溢辉光 / 光翼共奏Until / 流光增幅Until / 于此释放Until / 喝彩 / 幕间掌声 / 战势 / 权炳 / 失序值 / 黑咩失序 / 坍缩核）在 `data/增益-BUFFS.js` 与 `data/机制-修正.js` **全部 0 命中**；准入 `reader` 维的增量只是「燃焰 → 喝彩获取效率」这条**资源账**读者（不是乘区），其余各条 `reader=na`。

**覆盖面诚实说明（113 §7）**：`baseline` 与指纹对 11 条无读者资源**完全不可见**（只进资源账与诊断）；能守它们的只有 C811–C815 的声明层 + 成对臂 + 生成/消耗/窗口读数 + W-01 + 反向判据。`schema-check` 看不见行为，只守 S5 轴行字段/资源声明/`initFromAxis` 形状（H=0 说明 11 条声明与 `DATA_AXIS_FIELDS` / `initFromAxis` 全部对齐）。

---

## 5. 指定检查（逐命令末行）

| # | 命令（工作区根） | 退出码 | 末行 / 关键判据 |
|---|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (807 项)**；C811–C815 全 PASS，C801–C810（体系链批 B + 散点批 A）原样保留 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | `汇总：1255/1255 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；闸1c verified 144 张、棘轮上限 140 |
| 3 | `node _scripts/schema-check.mjs` | 0 | `S0~S5：H 0`；`S3：W 71 / S4：W 1`；`结论：结构契约通过` |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | `轴 426 条 ｜ 与 legacy 逐位一致 426 ｜ 差异 0 ｜ 准入 supported 393/393` |
| 5 | `… --default-vs-explicit-off` | 0 | `轴 426 条 ｜ 默认臂与显式关闭臂逐位一致 426 ｜ 差异 0`（compiled=1/effective=1 vs 1/0） |
| 6 | `… --admission --check` | 0 | `CHECK PASS … resources=393 supported=393 blocked=0 sha256=fba5e970…` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | `tests 478 / pass 478 / fail 0` |
| 9 | `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | `errors 0 / warnings 0 / failedChecks 0 / passedChecks 29`（WORKLOG **30,596 B** ≤ 限额；本批把 3 条旧认领行与 2 条旧摘要压成指针以腾空间） |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `documents 11 / violations 0` |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | `violations 0` |
| 12 | `git diff --check` | 2 → 0 | **见下方说明** |

> **`git diff --check` 说明（既有事实，非本批引入）**：`data/机制-状态.js` 在索引里是 **CRLF**（`git ls-files --eol` = `i/crlf w/crlf`），仓库 `core.autocrlf=false` 且未设 `core.whitespace=cr-at-eol`，于是未提交时**裸** `git diff --check` 会把每条新增行的 `CR` 报成 `trailing whitespace`（exit 2，命中项全部是本批新增行）。按 113 §8「CRLF 不得转 LF」**未改行尾**；用 `git -c core.whitespace=cr-at-eol diff --check` **exit 0 无输出**，`git -c … diff --cached --check`（暂存态）同样 **exit 0**；提交后干净树上裸 `git diff --check` 亦 **exit 0**。

---

## 6. 九闸

```
node _scripts/verify-all.mjs --final --metrics --tag dmg-r4-windows-integration \
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

| 闸 | 状态 | 原始读数 |
|---|---|---|
| fingerprint | PASS | 4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS | 差异 0 / exit 0（存档 `fp-archive-dmg-g5-readers-integration.json`） |
| baseline-run | PASS | 1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS | 807 项 / exit 0 |
| test-engine@sandbox | **SKIP** | 需独立受限令牌子会话（**跳过 ≠ 通过**；按派单「无需受限档」未跑） |
| schema-check | PASS | H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS | ⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS | 真分支 0 处 / exit 0 |
| phase-fields | PASS | 踩点 0 条 / PASS / exit 0（829 条 rules） |
| domtest | PASS | 9/9 支 / 失败 0 / exit 0 |

**合计 9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜157.9 s**（日志与 `summary.json`/`metrics.json`：`_work\verify\dmg-r4-windows-integration\`）。

**两轮复跑**：首轮 **157.9 s / 9/0/0**（跑在实现提交 `e75bdf02` 的树上）；末轮 **146.9 s / 9/0/0**（跑在文档提交 `bfc240b1` 之后的树上，标签 `dmg-r4-windows-integration-r2`，日志在 `_work\verify\dmg-r4-windows-integration-r2\`）。**两轮十项读数逐项相同**（4253 行/0、vs-archive 0、1255/1255、807、H=0/W=72、⑥⑦=0、真分支 0、踩点 0、domtest 9/9）。此后仅本报告正文补记，`_work/` 与报告不在任何闸的输入里。

---

## 7. 构建、dist 与 8787

### 7.1 构建

| 项 | 值 |
|---|---|
| 命令 | `cd ui-v2 && npm run build`（vite 6.4.6，singlefile 插件） |
| 结果 | `229 modules transformed`，`built in 2.35s`，exit 0 |
| dist/index.html | **4,197,859 B**，SHA-256 **`2ef2b8724f7c41ceea8cd41f3c75541c27c1b7dbdb84f77a30be40250b68ec37`** |
| SW 版本 | `ui-v2\dist\sw.js` 的 `CACHE_VERSION` = **`2ef2b8724f7c`**（= dist SHA 前 12 位） |

### 7.2 dist 增量归因（A/B 实测，非估算）

dist 里 `data/机制-状态.js` 与内联包都被压进单一 HTML（注释被压缩掉），所以**不能**用源码字节数相加：

| 臂 | 构建输入 | dist bytes | 相对 `e13d8a66` 的 dist |
|---|---|---:|---:|
| 基准 | 旧数据 + 旧内联包（= 上一批交付） | 4,153,811 | — |
| A | **新内联包** + 旧数据 | 4,181,605 | **+27,794** |
| B | **新数据** + 旧内联包 | 4,170,065 | **+16,254** |
| 终态 | 新数据 + 新内联包 | **4,197,859** | **+44,048** |

`+27,794 + 16,254 = 44,048` ⇒ **两因子严格可加、无交互项**。A/B 期间被临时换回的两份文件已 `git checkout HEAD --` 还原并核对 sha256（数据 `80b5d0da…`、内联包 `1bcb48e8…`），终态重建后的 dist SHA 与首次构建**逐位相同**。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`0.0.0.0:8787` LISTENING，启动于 2026-12-12 00:30）；`serveStatic` 每请求现读 `dist/index.html` ⇒ 重建即时生效，**未重启** |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，4,197,859 B，SHA-256 `2ef2b872…ec37`，`Buffer.equals(dist)` = **true** |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，4,197,859 B，SHA-256 `2ef2b872…ec37`，`Buffer.equals(dist)` = **true** |
| 两地址互比 | `local == lan` = **true** |
| `fc /b` 复核 | `dist↔local`、`dist↔lan` 均 `FC: no differences encountered`（exit 0） |

> 该服务是单文件托管（任何非 `/api/*` 路径都返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`2ef2b8724f7c`）。

---

## 8. 工作树与提交

| 项 | 状态 |
|---|---|
| `git status --short` | 仅 4 个长期未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`（**均不提交**） |
| 实现提交 | **`e75bdf02`**（7 文件 +1,213/−86；来源作者保留；主题按合并后事实改「393 准入，C811-C815」） |
| 文档提交 | **`bfc240b1`**（本报告 + `_memory/WORKLOG.md`，2 文件 +234/−5；两条**显式路径**，未用 `git add -A`；`_work/` 被 `.gitignore` ⇒ 报告用 `git add -f` 显式加，与其既跟踪的 94 份 `_work/` 报告同口径） |
| 收尾提交 | 本补记（报告补记收尾提交号与两轮九闸读数）；未提交 dist / `_export/` / `ui-v2.zip` / 技能草稿 / 117 |
| 推送 | **未推送** |

---

## 9. 待裁 / 未做（如实）与下一批建议

| # | 事项 | 现状 | 建议 |
|---|---|---|---|
| 1 | 爱弥斯【流溢辉光】「随时间持续获得」 | 速率/间隔原文未给 ⇒ 只建池 + C5 重置；轴行起手值默认 600，轴内变化走行资源覆盖 | 保持现口径；若要轴内自然涨条，得加「每秒获得量」轴级输入（间隔仍是我们编的，需 Wu 裁） |
| 2 | 布兰特【喝彩】四档阈值治疗（25/50/75/100 → 593 + 2.07% ER） | 喝彩已建池，治疗**未建模**（治疗不进伤害 KPI，且当前命中/事件层无 `heal` 原语） | 与「护盾/治疗进账」口径一起另行裁定 |
| 3 | 布兰特【幕间掌声】失去条件 | 只接获得（变1）；「提前落地 / 切换角色」在单角色轴无事件源 | 需 `switchChr`/`land` 事件源，或轴级输入时刻 |
| 4 | 守岸人【坍缩核】6 秒自动演化 | 只记账不排程；演化伤害仍需玩家手排 e11 | 用既有 `auto{interval,times,win,summon}` 原语另批接，需确认「每枚 1 只」与催生时机 |
| 5 | 安可【白咩失序】 | 派单只列黑咩 ⇒ 本批未建白咩状态位（与黑咩同构） | 与黑咩同批收尾即可（同组原文、同原语） |
| 6 | 爱弥斯【即刻响应】状态位 / 【共鸣率】生成 | 未接；C1 暴伤仍读轴行资源列；共鸣率三条原文（e01/e11 +1、r21 +1、流光增幅时 r21 额外 +1）未接 | 与本批窗口联动一起接（属资源账，不涉乘区） |
| 7 | 五人满值替换门（喝彩 100 / 战势 100 / 权炳 100 / 失序值 100 的技能替换） | 按 W-01 不建吞技能门，报告留痕 | 无需动作（口径已定） |

**下一批建议**：① 优先把 R4 的「收尾件」补齐——安可白咩失序 + 爱弥斯共鸣率/即刻响应 + 守岸人坍缩核 6 秒派生排程（三条都已在原文里、都属资源账，不碰乘区，能继续维持 0 漂移）；② 布兰特喝彩四档治疗若要接，先定「治疗/护盾进账」的承载原语，否则会造出第二套账本；③ 独立 lane 若再起，务必以合并后 HEAD（`e75bdf02`）为起点，避免又踩「C 号 + 准入计数」双冲突。

---

## 10. 边界与声明

1. 本批**未推送**；未打包 zip、未重打离线 HTML、未动手机/移动端。
2. 未改 `ui-v2/src/**`（只改测试与生成件）、`鸣潮伤害模拟器.html`、`data/增益-BUFFS.js`、`data/机制-修正.js`、基准卡与指纹存档。
3. 生产数据文件保持 **UTF-8 无 BOM + CRLF**（15,666 行 CRLF / 0 bare-LF）；`*.mjs`/`*.js`（含 ui-v2）保持原 **LF**；`resource-model-admission.json` 与内联包保持生成器格式。
4. 九闸内 `test-engine@sandbox` 为 **SKIP**（按派单「无需受限档」），**跳过 ≠ 通过**；如需闭闸，交独立 `workspace-write` 子会话只读复跑并回执末行。
