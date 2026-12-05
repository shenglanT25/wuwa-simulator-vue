# 并行下一波集成 · 四路合入（lane-z / lane-aa / lane-ab / lane-ac）＋ 全量重生成 ＋ 两档验收

> 派单：数字助理 2026-12-05 17:32（本会话为下一波**唯一集成会话**）。
> 主库起点 `cf05870d48cd790ffc124e2b09b98b1465bf4b6d`（`docs(ui-wave5): record offline dist verification`），
> 四路克隆**共同基点同为 `cf05870`**（逐路 `git log` 核实，均为「单个提交叠在 cf05870 之上」）。
> 只在主仓库操作：`git fetch <克隆路径>` + **逐层 cherry-pick（z→aa→ab→ac）**，每层先跑 `test-engine` / `baseline-run` / `schema-check` 再合下一层。
> **不动** `_export/`、`ui-v2.zip`、`ui-v2/dist`（本批**不构建**）；仓库无远程，未推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 合入 | 四路全部合入 + 两笔生成件提交 = **7 个提交**（见 §1）；C 编号 **C661 / C662 / C664 / C665 一字未改**（C663 本波无 lane 使用，保持空缺） |
| 引擎面 | `applyPlanEcho` 冻结默认 + 复位（z）｜`planAutoSummons` 唯一排程 + `spliceRuntimeEvents` 代施延1（aa）｜`scope:"onfield"` 判据升级 + `after/afterEffects/settle` 三档补 `onfield`（ab）｜**0 行**（ac 纯数据） |
| 数据面 | 绯雪 C3 `fxJoinAt/fxReviveAt` + `fxJoinDone`（ac）｜秧秧/弗洛洛/西格莉卡/高天共奏/仇远/景燃 7 处登场判据 + `DATA_APPROX` 移出 4 条（ab）｜`DATA_APPROX` 再移出 1 条（ac）⇒ **33 → 28、wired 16 → 13** |
| 测试 | `test-engine` **657 → 661**（+C661/+C662/+C664/+C665，另有 C434 计数、C40/C123/C234/C342/C409/C416/C488/C608/C625/C626/C639④/C641/C655 共 13 条改口） |
| 卡网 | 轴卡 **373 → 374**（新增 `rotation/绯雪@c3.fxC3JoinBoundary`）；`baseline-run` **1199 → 1200/1200 · 漂移 0/0 · exempt 1** |
| KPI | `plan_jin` **1,091,341**（未动）｜`plan_zanfei` **2,319,469**（未动）｜`plan_zanfei_50s_ref` **5,495,161**（未动）｜`plan_jin_60s_ref` **3,777,087 → 3,761,131（−15,956）** |
| 重生成 | `baseline-gen --relock=verified` ⇒ 60 角色 / 296 单技能 / 181 对比 / 288 注入 / **374 轴**；`manifest.relock.oldValues` **9 条 from→to**（弗洛洛 5 / 绯雪 3 / `plan_jin_60s_ref` KPI 1 条）、`history` 滚动 10 条 |
| 指纹归因 | vs `_backup\wave5\post\fp-archive-wave5.json`：**16 轴 / 70 差异行（工具行号对齐口径）/ 91 硬失败**，全部有意；按「行签名多重集差」= **锁暝 +42 行 0 删**｜**折枝 10/10**｜**弗洛洛 21/21**｜**绯雪 4/4 纯账本**；**16/16 轴 Σ逐行差 == Δ累计**（残差 ≤2.9e-9），合计 **+58,005.245475**；新档 `_backup\wave6\post\fp-archive-wave6.json`（tag `wave6`，**4067 行**） |
| 九闸 | `verify-all --tag wave6-final --vs-archive <新档>` ⇒ **9 通过 / 0 失败 / 0 跳过 · 43.4s** |
| 受限令牌档 | 子会话 `948001693a27d03fea`（`workspace-write`，工作区 = 项目根；HEAD `7c2d21d` 跑前=跑后）：`test-engine` **661 / FAIL 0**｜`baseline-run` **1200/1200·漂移 0/0·exempt 1**｜`schema-check` **H 全 0 / W73**｜`migrate-fingerprint --vs-archive` **4067 行·差 0·硬失败 0**；**12 件受测件 sha256+bytes 跑前=跑后（0 项不一致）**；唯一跳过 = C454 CLI `EPERM`（跳过≠通过） |
| 未做 | 不构建 `ui-v2/dist`、不打 zip、未跑 `ui-v2` 全量测试、未推送（仓库无远程） |

---

## 1. 提交

| 序 | 提交 | 内容 | 行数 |
|---|---|---|---:|
| 1 | `71973b0` | lane-z 合入：`applyPlanEcho` 声骸配置隔离（C661） | 316 |
| 2 | `cbc95eb` | lane-aa 合入：引擎代施延1 接进 auto 排程（C662，J-115b） | 564 |
| 3 | `0aeea1a` | lane-ab 合入：「登场角色时」同族收口（C664） | 5,051 |
| 4 | `040f3b9` | **集成改口**：C661 期望跟随 lane-ab 新 KPI（`plan_jin_60s_ref` 3,761,131 / 泄漏臂 1,446,342） | 8 |
| 5 | `80f0ea4` | lane-ac 合入：绯雪 C3 两秒编队/恢复意识补层（C665） | 1,006 |
| 6 | `ada7fe1` | 逐层重生成（轴卡 373→374 + 全卡戳记同步） | 1,386 |
| 7 | `7c2d21d` | **终态全量重生成**（60/296/181/288/374；`relock.oldValues` 9 条） | 1,024 |
| 8 | 末位 docs | 本报告 + AGENTS/MEMORY/WORKLOG/112/98 回写 | — |

> ★ 第 4 笔是**唯一一处超出 lane 原提交的代码改动**：lane-z 的 C661 把 `plan_jin_60s_ref` 的 KPI 写死成 3,777,087，而 lane-ab 把该参考轴改成 3,761,131（`plan_jin_60s_ref` 卡重锁）。
> 语义上 C661 守的是「切方案必须复位」，不是那个数字 ⇒ 期望值跟随真值改口（3,777,087→3,761,131；旧实现泄漏臂 1,452,671→1,446,342），**判据结构一字未放宽**（仍是「两个方向切换 + 重复逐位 + 旧实现必泄漏 + 还原必回」）。

---

## 2. 逐层三闸（每层绿后再合下一层）

| 层 | 提交 | `test-engine` | `baseline-run` | `schema-check` | 备注 |
|---|---|---|---:|---|---|
| z | `71973b0` | **658** | 1199/1199 · 漂移 0/0 · exempt 1 | H=0 W73 | 单纯合入即绿 |
| aa | `cbc95eb` | **659** | 1199/1199 · 漂移 0/0 · exempt 1 | H=0 W73 | 锁暝卡网结构性看不见（无「持同奏时切人」形状） |
| ab | `0aeea1a` | 660（**先红后修**） | 1199/1199 · 漂移 0/0 · exempt 1 | H=0 W73 | 首跑 C661 红 ⇒ 见 §1 第 4 笔；修后 660 |
| ac | `80f0ea4` | **661** | **1200/1200** · 漂移 0/0 · exempt 1 | H=0 W73 | 首跑闸0 红（manifest 取 HEAD 版与磁盘 374 轴不一致）⇒ `baseline-gen` 后 1200/1200 |
| 终态 | `7c2d21d` | **661** | **1200/1200** | H=0 W73（S3 72 / S4 1） | 与 ac 层同读数 |

---

## 3. 冲突与按语义解决（逐处）

| # | 文件 | 冲突 | 解 |
|---|---|---|---|
| 1 | `_scripts\test-engine.mjs` | 尾块 ×3（z 的 C661、aa 的 C662、ab 的 C664、ac 的 C665） | 按编号顺序拼接：**C661 → C662 → C664 → C665**；`const failed = ...` 只留一份（`aba7fe1` 前修） |
| 2 | 同上 **C434 计数** | ab 写 `n=29/wired=13`、ac 写 `n=32/wired=16` | **语义合并**：ab 移出 4 条（3 条 wired ⇒ wired −3）、ac 移出 1 条（登记项）⇒ **`n=28 && wired=13`**，两段注释都留 |
| 3 | `_memory\MEMORY.md` / `WORKLOG.md` | 每层各插一条（共 4 条） | 四条全留（z→aa→ab→ac），表头只一份 |
| 4 | `机制交流\112-机制层完善_待你评判.md` | lane-aa 与 lane-ab 都写 **§7.130** | aa 保留 **§7.130**；ab 顺延 **§7.131**（标题与其自述行） |
| 5 | **J 号撞号** | lane-aa 新登记 **J-129**（0.3 秒去重窗）；lane-ab 新登记也称 **J-129**（弗洛洛【指挥状态】） | 按派单顺延：**ab 的改 J-130**，并同步 `test-engine` C664 注释、112 §7.131、MEMORY/WORKLOG 的 ab 条目 |
| 6 | `机制交流\98-近似机制清单.md` | 第 21/22 行（绯雪 / 穗穗） | 21 行取 ac（`feixue_onfield` 划掉、C665 已接线）；22 行取 ab（穗穗「不属本族」+ v597 复核说明原文受益面） |
| 7 | 生成件 `manifest.json` / `report\manual-checklist.md` | ab 与 ac 各重生成过 | 冲突时取 HEAD 版，再由 **ac 层 `baseline-gen`** 与**终态 `baseline-gen`** 两次重生成（不手拼，避免丢 `relock.oldValues`） |
| 8 | `data\机制-状态.js` / `data\增益-BUFFS.js` / `鸣潮伤害模拟器.html` | — | **全部自动合并**（已核：ab 的 `scope:"onfield"`/`onfieldIs` 与 ac 的 `fxJoin*` 不重叠；aa 的 `planAutoSummons`/`spliceRuntimeEvents` 与 z 的 `applyPlanEcho` 不在同一区段） |

---

## 4. 全量重生成（终态）

**顺序要点（沿 wave3/wave4/wave5 的口径）**：先把本批**数值变动**的 9 个文件回退到起点 `cf05870`，再跑
`node _scripts\baseline-gen.mjs --relock=verified --reason="wave6 终态全量重生成：from 基准 = cf05870…"`，
否则 `RELOCK_OLD` 只能看到「已是新值」，`oldValues` 会为空。

回退清单（9 个）：`cards/弗洛洛.json`、`cards/绯雪.json`、`rotations/弗洛洛@c0|@c1|@c3|@c6.json`、
`rotations/plan_jin_60s_ref.json`、`rotations/绯雪@c3|@c6.json`。新增卡 `rotations/绯雪.fxC3JoinBoundary@c3.json` 不在起点里（新卡不记 from→to）。

`manifest.relock` 结果：`mode=verified`、`oldValues` **9 条**：

| 文件 | changed | 代表 from→to |
|---|---:|---|
| `rotation/弗洛洛@c0` | 7 | `expect.cum 284300 → 260078` |
| `rotation/弗洛洛@c1` | 7 | `expect.cum 334391 → 309491` |
| `rotation/弗洛洛@c3` | 7 | `expect.cum 485313 → 443368` |
| `rotation/弗洛洛@c6` | 8 | `expect.cum 1220176 → 1137587` |
| `panel/弗洛洛` | 5 | `comps[0].axis[0].t 0.3 → 1.5`（ysGain 轴改「前置 13 层」） |
| `rotation/绯雪@c3` | 2 | `buffIds bx_sf_deep/wp:绯雪:top:atk → wp:绯雪:top:atk` |
| `rotation/绯雪@c6` | 2 | 同上 |
| `panel/绯雪` | 12 | `cases[0].rows[3].buffIds … → …`（16 处账本时序，数字 0 变动） |
| `rotation/plan_jin_60s_ref` | 1 | `expect.kpi 3777087 → 3761131` |

`history` 滚动 10 条（本批终态在 `[0]`、lane-ac 层在 `[1]`、lane-ab 的 pending 两条仍保留）。

**误跑留痕（如实记录）**：本会话执行 `node _scripts\baseline-gen.mjs --help` 时该脚本**不支持 `--help` 而是直接跑了全量生成**（exit 1，只重写了 60 卡的戳记，manifest/rotations 未变）；随后按正确参数跑了两次（ac 层一次、终态一次），终态 `oldValues` 由「回退 → 生成」保证，与误跑无关。

---

## 5. 指纹归因（vs `_backup\wave5\post\fp-archive-wave5.json`）

### 5.1 工具口径（行号对齐）

`migrate-fingerprint --vs-archive` ⇒ 旧 4025 行 / 新 **4067 行**；**差异行 70（登记 0 / 未登记 70）｜硬失败 91**，其中 7 条是 `[ROWCOUNT] 锁暝链 0..6：17 → 23`（行集合变化，后面的行按行号错位 ⇒ 逐行读数被放大）。`--intent-diff` 不接受数字差 ⇒ 按项目惯例另存新档 + 逐行归因。

### 5.2 按「行签名多重集差」的真实归因（`(t, chr, sid, dmg, buffIds)`）

| 角色 | 轴 | 行数 | 新增/删除行 | Σ新增 | Σ删除 | Δ累计 | 残差 |
|---|---|---|---:|---|---:|---:|---:|---:|
| **锁暝**（lane-aa / C662） | 0、1 | 17→23 | **6 / 0** | 14,051.173161 | 0 | 14,051.173161 | 2.9e-9 |
| 同上 | 2、3 | 17→23 | **6 / 0** | 15,603.375139 | 0 | 15,603.375139 | 1.1e-9 |
| 同上 | 4、5、6 | 17→23 | **6 / 0** | 17,217.252137 | 0 | 17,217.252137 | 2.1e-9 |
| **折枝**（lane-ab / C664） | 0 | 23→23 | 3 / 3 | 7,802.946043 | 6,502.455035 | **+1,300.491007** | 1.7e-9 |
| 同上 | 3 | 23→23 | 3 / 3 | 10,155.538166 | 8,462.948472 | **+1,692.589694** | 6.0e-10 |
| 同上 | 6 | 27→27 | 4 / 4 | 15,993.225100 | 13,327.687583 | **+2,665.537517** | 1.3e-9 |
| **弗洛洛**（lane-ab / C664） | 0 | 7→7 | 5 / 5 | 78,225.271302 | 86,370.256497 | **−8,144.985196** | 8.7e-10 |
| 同上 | 1 | 7→7 | 5 / 5 | 88,191.472221 | 96,529.552688 | **−8,338.080468** | 9.5e-10 |
| 同上 | 3 | 7→7 | 5 / 5 | 130,387.696268 | 144,507.981795 | **−14,120.285527** | 2.9e-11 |
| 同上 | 6 | 9→9 | 6 / 6 | 342,182.825628 | 370,193.700191 | **−28,010.874563** | 1.3e-9 |
| **绯雪**（lane-ac / C665） | 3、6 | 3→3 | 2 / 2 | 4,583.560237 / 7,547.968502 | 同左 | **0** | 0 |
| **合计** | **16 轴** | — | 77 / 35 | — | — | **+58,005.245475** | ≤2.9e-9 |

**根因逐条**：

1. **锁暝 +42 行（纯新增，0 删除）**：`sw.extra` 代施延1 进 `auto` 排程 ⇒ 雷痕 `r02` 在 7 条链上各多 6 道（t=12..17、`mult 59.65`、全 `auto`）。每链 Σ新增 == Δ累计。既有 17 行**一位未动**（rem=0 是直接证据）。
2. **折枝 +10 行成对（比值恒 ×1.200000）**：`a11` 在 t=13/14/15（链 6 还有 t=13 多一只）**在场**时吃自己的延奏「下一位登场角色冷凝加深 20%」(`zhe_yy_deep`)：2,167.485012 → 2,600.982014（链 0）。这就是派单要的「不误伤后台命中」。
3. **弗洛洛 −21 行成对**：她自己的三行强化攻击（`a34/a35/a11`）**在场** ⇒ 不再各 +1 层余响（10 → 13 变 10），`a11` 的 `mult` 恒少 **247.65 = 82.55×3**；`e11/r1/a31` 的小幅下降来自「八重奏每层爆伤 2.5%」与「谱曲终末每层倍率」两条通道。
4. **绯雪 4 行纯账本**：`bx_sf_deep` 账本时序变化（`init:1` → 2 秒后补层），**dmg 逐位相同**（Σadd == Σrem）。
5. **lane-z 0 行**：`applyPlanEcho` 只影响「方案切换后的配置」，指纹轴不切方案 ⇒ 条件不达（由 C661 与 `plan_jin_60s_ref` 卡守）。

**方案卡逐行**：`plan_jin_60s_ref` KPI **3,777,087 → 3,761,131（−15,956）**（折枝穿 `gtgzzq`：不在场的墨鹤不吃 p5b +20% 攻、在场的 3 只开始吃延奏加深）；其余三张 KPI **一位未动**。

---

## 6. 九闸（完全访问档）

```
node _scripts\verify-all.mjs --tag wave6-final --vs-archive _backup\wave6\post\fp-archive-wave6.json --json
```

| 闸 | 结果 |
|---|---|
| `fingerprint` | **4067 行 / 差异 0 / exit 0** |
| `vs-archive` | **差异 0 / exit 0** |
| `baseline-run` | **1200/1200 / exit 0**｜闸0 ✓｜闸2 19/19 |
| `test-engine` | **661 项 / exit 0** |
| `test-engine@sandbox` | `[SKIP]`（由受限令牌子会话补齐，**跳过 ≠ 通过**） |
| `schema-check` | **H=0｜W 73（S3 72 / S4 1）/ exit 0** |
| `audit-duplicates` | ⑥=0 ｜ ⑦=0 / exit 0 |
| `audit-role-branches` | 真分支 0 处 / exit 0 |
| `phase-fields` | 踩点 0 条 / PASS / exit 0 |
| `domtest` | 9/9 支 / 失败 0 / exit 0 |

**合计：9 通过 / 0 失败 / 0 跳过 · 43.4s**；明细 `_work\verify\wave6-final\*.log` 与 `summary.json`。

---

## 7. 受限令牌档（受限令牌子会话）

子会话 `948001693a27d03fea`（`workspace-write`，工作区 = 项目根），四闸 + 哈希：

| 项 | 结果 |
|---|---|
| 跑前 / 跑后 HEAD | `7c2d21d8780eaab7dc6426290c7423538001d232` / **同值（未变）** |
| `test-engine` | 末行 **`全部通过 (661 项)`** / exit 0 / **FAIL 0**；唯一跳过 = **C454 的「CLI 子判据」`spawnSync EPERM`**（跳过 ≠ 通过；同项三条函数级拒绝路径照旧硬判 PASS） |
| `baseline-run` | 末行 **`1200/1200 通过 ｜ 权威 0 ｜ 未核 0 ｜ exempt 1 ｜ 用时 5475 ms`** + `结论：✓ 全绿（退出码 0）`；闸0 六项 `60/374（预设 4）/296/181/288/1` 与 manifest 逐项相等、文件面 434；闸1b `plan_jin 1091341` / `plan_zanfei 2319469` 三处逐字；闸2 **19/19** |
| `schema-check` | `结论：结构契约通过` / exit 0；**H 全 0**（S3 W72 / S4 W1 = W73） |
| `migrate-fingerprint --vs-archive wave6` | `4067 行逐行比对 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0` / exit 0；自比 `命中 4067 行 ｜ 差异 0 行` |
| 哈希 | **12 件受测件（html + `data/*.js` 6 件 + `_scripts/{test-engine,schema-check,baseline-run,migrate-fingerprint}.mjs` + `manifest.json`）跑前=跑后，0 项不一致** |
| 跑测窗口内的工作区变化 | `git status` 跑后多出 5 个 `M`（`AGENTS.md` / `MEMORY` / `WORKLOG` / 112 / 98 —— 本会话的**文档回写**，mtime 17:44:39~17:45:02）＋ 1 个未跟踪 `_work\parallel-next-integration.md`；**受测件 0 变动**、`manual-checklist` 未重写 ⇒ 读数有效 |
| 日志 | `.jxai\tmp\sandbox6\{summary,gate-a,gate-b,gate-c,gate-d,hash-pre,hash-post,pre-status,post-status}.txt` |

> 与完全访问档同项数：`661/661`、`1200/1200`、`4067/4067`；唯一差异是 C454 的 CLI 子判据在受限档 `EPERM`（完全访问档已真跑）。

---

## 8. 覆盖面与仍挂（只记不改）

| # | 项 | 状态 |
|---|---|---|
| 1 | **J-129**（lane-aa）：手写延1 落在切人后 0.3 秒内 ⇒ 代施被去重、静态 gate 又判「期间切过人」⇒ 0 道（应为 6） | 仍挂（低估） |
| 2 | **J-130**（lane-ab，原写 J-129 ⇒ 集成顺延）：弗洛洛【指挥状态】24 秒窗不建模 ⇒ C6 的 40%/60% 常驻；单角色轴余响获取 = 0 | 仍挂（低估） |
| 3 | 穗穗【山河水境】场地窗口（与守岸人【星域】同族） | 仍挂 |
| 4 | 绯雪真事件源（`fieldEnter`/`revive` + 2 秒定时器）未做，本批是轴级时间戳最小方案 | 边界（C665 七组守） |
| 5 | 指纹 `AXES` 不含绯雪 ⇒ 本批绯雪 0 数字差是**覆盖面缺口**，由 C665 + 新轴卡守（D205） | 已记录 |
| 6 | 锁暝卡网无「持同奏时切人」形状 ⇒ `baseline-run` 看不见 C662，由指纹 42 行 + C662 两层守 | 已记录 |
| 7 | `DATA_APPROX` **33 → 28**、wired **16 → 13**（ab −4、ac −1） | 98 §44 |

---

## 9. 材料

- 报告：本文件（`C:\002START\鸣潮伤害模拟器2\_work\parallel-next-integration.md`）
- lane 报告（随各自提交入库）：`_work\parallel-lane-z.md` / `parallel-lane-aa.md` / `parallel-lane-ab.md` / `parallel-lane-ac.md`
- 指纹：旧 `_backup\wave5\post\fp-archive-wave5.json`（4025 行）→ 新 `_backup\wave6\post\fp-archive-wave6.json`（tag `wave6`，4067 行，2,619,047 B）
- 逐层闸日志：`.jxai\tmp\integrate6\{z,aa,ab,ac}-{te,base,schema}.txt`、`final-{te,base,schema}.txt`
- 归因数据：`.jxai\tmp\integrate6\attrib.json` / `attrib-pretty.txt`（16 轴逐行 from→to）
- 九闸：`_work\verify\wave6-final\`