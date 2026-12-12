# dmg-r5-system-b-integration · R5 体系链批 B 集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`6752b3e72ef3361496213386fcc86ec790b5a512`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-system-b`（分支 `parallel/dmg-r5-system-b`）
>
> 来源提交：`2cbf98ec`（实现）／`ba31418f`（报告补记），基于 `6752b3e7`
>
> 依据：`C:\002START\鸣潮伤害模拟器2\AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\113-新测试编写规范.md`、`ww-change-acceptance`、来源报告 `_work\dmg-r5-system-b.md`、`_work\dmg-r3-emptyblocks-integration.md`。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `6752b3e7`（主库起点）＋ `2cbf98ec` = **`2dab52e9`**（12 文件 / +2162 −900）＋ `ba31418f` = **`97b1962b`**（报告补记 / 1 文件 +3 −3） |
| 冲突 | **零冲突**（lane 起点与主库 HEAD 同为 `6752b3e7`，12 文件逐字节直落；WORKLOG 两批都未改 ⇒ 派单里的 WORKLOG 并集口径**未被触发**） |
| 树一致性 | `git diff --stat ba31418f HEAD` = **空** ⇒ 主库落地树与来源 `ba31418f` 逐字节相同；`git diff 2cbf98ec HEAD -- data/ _scripts/baseline/` = **空** |
| 断言映射 | **C801–C804 不需要改号**（来源四块整块直落，判据一字未改）；主库既有 C792–C800 原样保留；C242/C357/C685/C792 四处**形状**断言随声明更新，C743/C744 计数 346→**359** |
| 资源面 | 新增 **13 条资源**（弗洛洛 2 / 西格莉卡 4 / 露帕 2 / 心 5）、**22 条规则**、**2 个轴行入口**（乐声 `fllLs`、凝语 `xgNy`）；规则总数 **751 → 773** |
| 准入 | **359 resources / 359 supported / 0 blocked**，矩阵 sha256 `cb4414a6…6380`（旧 `bfe6f7bc…9660`）；模型包 **60 包 / 359 资源**，内联包 **845,069 B** |
| 数字面 | 除露帕 r21 清追猎/荣光的**buff 账本**（3 张轴卡各 3 个 id）外 **0 数字漂移**；12 条资源无乘区读者；`baseline-run` **1255/1255**、指纹 **4253 行差异 0**、**426 轴双跑 0 差异** |
| 重锁 | 露帕 `rotation/露帕`、`@c0.blOff`、`@c0.rlWear` 三卡 `expect.hits[4].buffIds` 重锁（`manifest.relock` 保留 `reason`／`at`／`oldValues[3]`／`history` 10 条），**伤害逐位不变** |
| 核心读数 | test-engine **796/796**｜baseline **1255/1255 漂移 0**｜ui-v2 **478/478**｜runtime **426 轴 0 差异 / 359 准入 / 60 包**｜selftest **7/7/265**｜schema **H=0 / W=72** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单「无需受限档」，跳过 ≠ 通过）；199.3 s |
| 指纹 | 同轮 **4253 行 / 差异 0**；对 `--vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json`（sha256 `1f9289ad…285d`）**差异 0 / 登记 0 / 硬失败 0** ⇒ **不新建指纹档** |
| 构建 | 229 modules / exit 0；`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,083,006 B** |
| dist SHA-256 | `5c26f5ebfdb7f8df7d715ed0b0adfdb31f05c2374fb31eb95fb8f71a439105eb` |
| SW 版本 | `5c26f5ebfdb7`（`ui-v2\dist\sw.js` 的 `CACHE_VERSION`，= dist SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 4,083,006 B / SHA-256 同 dist**；三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动（相对 R3 交付 `72e60c66`）

| 指标 | R3 集成后 | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `DATA_STATES` 资源（准入口径） | 346 | **359** | **+13** | 弗洛洛 2 / 西格莉卡 4 / 露帕 2 / 心 5 |
| 准入 supported / blocked | 346 / 0 | **359 / 0** | +13 / 0 | 十三条全部结构合规（六维见 §4） |
| 模型包（角色包 / 资源） | 60 / 346 | **60 / 359** | 0 / +13 | 无新角色，只有既有块内加资源 |
| `DATA_STATES` 规则总数（`phase-fields` 首行） | 751 | **773** | **+22** | 弗洛洛 6 / 西格莉卡 6 / 露帕 2（另 2 条既有规则扩写）/ 心 6（另 3 条既有规则扩写） |
| test-engine | 792 | **796** | **+4** | 新增 C801–C804 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 12 条资源无读者；露帕只动 buff 账本并已重锁 |
| ui-v2 测试 | 478 | **478** | 0 | `resourceModelRuntime.test.js` 只改计数（346→359）与注释，**不增删用例** |
| runtime 轴 / 准入 / 包 | 426 / 346 / 60 | **426 / 359 / 60** | 轴 0｜资源 **+13**｜包 0 | 426 轴双跑逐位一致 |
| 指纹行 | 4253 | **4253** | 0 | 426 轴逐位不变 |
| 内联包 `resourceModelPackagesData.js` | 814,470 B | **845,069 B** | **+30,599 B** | 13 条资源 + 2 个轴行字段重编 |
| `_scripts/resource-model-admission.json` | 279,904 B（`bfe6f7bc…`） | **290,590 B（`cb4414a6…`）** | **+10,686 B** | 13 条资源的准入证据锚点与六维 |
| `data/机制-状态.js` | 1,332,563 B | **1,366,611 B** | **+34,048 B** | +387 行（4 个角色块 + `DATA_AXIS_FIELDS`） |
| `_scripts/baseline/manifest.json` | 128,165 B | **122,463 B** | **−5,702 B** | 差异面只有 `.files[483..485].sha256` + `.relock`（详见 §3.3），体积下降来自 relock 记录的 `oldValues` 6→3 与 history 轮转 |
| `dist/index.html` | 4,039,610 B | **4,083,006 B** | **+43,396 B** | A/B 实测：`data/` 输入 **+16,378 B**、内联包输入 **+27,018 B**，两者相加恰等于总差（见 §7.2） |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `6752b3e7` | 主库起点（R3 集成报告与 WORKLOG 收尾） |
| `2cbf98ecd38b5c76484702c5d38ad5dee0f53e45` | **`2dab52e9`** | `feat(res): R5体系链批B——弗洛洛乐声6/定音 + 西格莉卡专注/回声20s/凝语30s + 露帕追杀 + 心统御13s/了尘愿/承天则24s`；12 文件 / +2162 −900 |
| `ba31418f96417cea31def1578387074a9d7a79c9` | **`97b1962b`** | `docs(dmg-r5-system-b): 报告补记——弗洛洛/心 既有规则下标校正（rules[8]/[9]、rules[5]）`；1 文件 / +3 −3 |
| — | **`ddb1aabe`** ＋ 其后一条措辞补记提交 | 收尾 docs 提交：本报告 + `_memory/WORKLOG.md` 登记（主题 `docs(dmg-r5-system-b-integration): 集成验收报告与 WORKLOG 登记`，2 文件 / +324 −7）；补记提交只补收尾提交号与末轮九闸读数（不涉生产件）；未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-r5-system-b parallel/dmg-r5-system-b`，只引入提交对象，不改来源分支。
- **两次 cherry-pick 都是零冲突**：来源 lane 起点 `6752b3e7` 与本批主库 HEAD **同一个提交**，因此
  - 派单预设的「WORKLOG 冲突按保留主库历史＋来源 lane 行＋集成行并集」**没有触发**（来源两批都没写 `_memory/WORKLOG.md`，来源报告 §8-3 已声明 lane 不写协作页）；
  - 派单预设的「test-engine 顺延改号」**也没有触发**：主库既有到 C800，来源从 C801 起，编号天然不撞。
- 落地后核对：
  - `git diff --stat ba31418f HEAD -- .` = **空** ⇒ 12 个文件与来源逐字节相同（`data/机制-状态.js`、`_scripts/baseline/*` 亦在其中）。
  - 来源报告 `_work/dmg-r5-system-b.md` 随实现提交一并入库（`_work/` 在 `.gitignore`，但 cherry-pick 直接落 patch ⇒ 文件是**已跟踪**状态，`git ls-files _work/dmg-r5-system-b.md` 有输出）。与 R3 不同（R3 的来源报告未随提交），此处如实点名。

---

## 3. 语义面（13 条资源 / 22 条规则 / 2 个入口）

> 原文出处一律 `_scripts\_appfeng-cache\{1608,1412,1207,1311}.json`；「读者」指乘区读取方。本批**只接资源账与窗口/状态**，**不新增任何乘区读者** ⇒ 除露帕清 buff 外 0 数字变化。

### 3.1 弗洛洛（`1608.json` · 湮灭）—— 乐声 6 枚 / 定音（2 资源 / 6 规则 + 2 处扩写）

| 资源 | 声明 | 生成 | 消耗 / 退出 |
|---|---|---|---|
| `乐声` | `count max:6 init:6`（轴行 `fllLs` 0~6 def 6） | a03/a21 命中 **+1**（弦乐）；e01/e11 命中 **+1**（管乐）——两路都受 `!res.定音` 阻断 | 达上限再获取 = **左移一格**（枚数恒 6）；谢幕 r1 在定音态**清空**；指挥状态结束**清空** |
| `定音` | `flag init:false` | a11 谱曲终末 **置 true** | 指挥状态起点（`cmdAt`）退出；r1 谢幕退出 |

- 规则落点：`rules[11..16]`（新增 6 条）+ `rules[8]`（谢幕关窗**加** `clear:["乐声"]`）+ `rules[9]`（fieldEnter 提早关窗**加** `clear:["乐声"]`）。
- **未建**：牌型（弦/管/彩三色与「最左侧被移除」）、「每枚演奏 4 秒」节拍、C2「+14 层余响」——见 §9。

### 3.2 西格莉卡（`1412.json` · 气动）—— 专注 20s / 回声 20s / 凝语 30s（4 资源 / 6 规则）

| 资源 | 声明 | 生成 | 消耗 |
|---|---|---|---|
| `专注Until` | `window init:-1` | r1（如那期望般！）→ `t+20` | 下一次符文获取即用掉 |
| `回声Until` | `window init:-1` | 变1（昭日的语源）→ `t+20` | 同上，且**回声优先**于专注 |
| `凝语` | `count max: chain>=1?3:2 init: 同式`（轴行 `xgNy` 0~3 def 3） | 延1 **+2**（C1 **+3**） | 队友施放声骸技能 **−1**；到期整窗清空 |
| `凝语Until` | `window init:-1` | 延1 → `t+30`（重复获得刷新） | — |

- 规则落点：`rules[14..19]`（新增 6 条）。符文「+1 枚」的窗口判据写在 `if` 里：`res.句点 < 100 && (t<=回声Until ‖ t<=专注Until)` ⇒ **句点默认 100 时专注/回声默认不生效**（原文同句），C802 的成对臂用「句点 < 100」把这条打开。
- **未建**：符文牌型（「额外一枚不同的 / 相同的」）、C2 脱战获得专注（缺脱战事件源）、「被移出编队清空」（无编队事件）。

### 3.3 露帕（`1207.json` · 热熔）—— 追杀（2 资源 / 2 新规则 + 1 处扩写 + 1 处 r21 清队伍）

| 资源 | 声明 | 进入 | 退出 |
|---|---|---|---|
| `追杀` | `flag init:false` | 追猎窗内 `huntLv>=3` 且本次追猎未进过 ⇒ true | r21 用掉 ⇒ false；追猎到期 ⇒ false |
| `追杀Used` | `count max:1 init:0` | 进入时置 1（同一追猎只进一次） | r01 重开追猎 ⇒ 清 0 |

- 规则落点：`rules[1]`（r01 **加** `追杀Used:0`）、`rules[2]`（进入）、`rules[3]`（追猎失效即退出）、`rules[19]`（r21 用掉 ⇒ 追杀 false）、`rules[20]`（**`chain<6`** ⇒ `huntUntil=-1`／`rongUntil=-1`，即「清除队伍中所有角色追猎和荣光」；C6 起不清）。
- **这是本批唯一动账本的一处**，逐行归因见 §5。

### 3.4 心（`1311.json` · 导电/衍射）—— 统御众机 13s / 了尘愿 / 承天则 24s（5 资源 / 6 新规则 + 3 处扩写）

| 资源 | 声明 | 进入 | 退出 / 消耗 |
|---|---|---|---|
| `tongyuUntil` | `window init:-1` | e03 → `t+13` | 到期、z06/z07 提前退出 ⇒ `-1` |
| `chen`（了尘愿） | `flag init:false` | z04（**`t>=chenReady`**）⇒ true，`chenReady=t+24` | z05 消耗 |
| `chenReady` | `icd init:-1` | 同上 | C2 进战重置 `-1` |
| `ctz`（承天则） | `flag init:false` | z06（**`t>=ctzReady`**）⇒ true，`ctzReady=t+24` | z07 消耗 |
| `ctzReady` | `icd init:-1` | 同上 | C2 进战重置 `-1` |

- 规则落点：`rules[2]`（e03 加 `tongyuUntil:t+13`）、`rules[3]`（z06 **+ z07** 退出统御）、`rules[5]`（z06 **+ z07** 清照世心）、`rules[30]`（到期退出 + 清照世心）、`rules[31..34]`（了尘愿/承天则各「获得 + 消耗」两条）、`rules[35]`（`enter`／`chainMin:2`／`icd:12` ⇒ 两枚冷却重置）。
- **未建**：C2 同句「额外回复 100 点应世心」（原文给数、无读者，§9-6）、统御众机的同奏入口（变5/变6，属 `DATA_DUET` 一侧）、替换门（z05/z07，按 W-01 不建）。

### 3.5 UI 入口（`DATA_AXIS_FIELDS`，零新组件）

| 角色 | `key` | `row` | `type` | min/max/def | 位置 → 交互 |
|---|---|---|---|---|---|
| 弗洛洛 | 乐声 | `fllLs` | int | 0 / 6 / 6 | 输出轴轴表「弗洛洛资源（轴起手值·仅本角色第一条非事件行生效）」→ 填 0 = 显式从 0 起，留空 = 声明初值，改动立即重算 |
| 西格莉卡 | 凝语 | `xgNy` | int | 0 / 3 / 3 | 同上（标题换角色） |

- 资源流转面板：弗洛洛 2 行（乐声 / 定音）、西格莉卡 4 行、露帕 2 行、心 5 行，逐行显示前后值与差值（−1 = 窗未开）。
- **未加** `DATA_AXIS_RES_COL`：这三条资源**没有乘区读者**，加进轴行「资源」列会造出「填了没人读」的第二入口（审计 I1 同型坑）。

---

## 4. 生成件与准入重算（从合并后数据）

| 项 | 值 |
|---|---|
| 内联包重算 | `node ui-v2\build\resourceModelPackages.js --write` → **`changed=false` bytes=845069**；`--check` PASS（幂等） |
| 准入重冻结 | `node _scripts\resource-model-runtime-verify.mjs --admission --write` → **`write UNCHANGED`**；resources **359** / supported **359** / blocked **0**；sha256 `cb4414a6f0d5f69d125d59689a9b4200c472f5f446f6f174238a7c4d923c6380`；`--check` **CHECK PASS** |
| 幂等证据 | 两次 `--write` 都报 UNCHANGED／changed=false ⇒ 主库里这两件**已经等于「从合并后数据重算」的结果**（本批零冲突，来源 lane 就是从同一份数据重算的） |
| 结构契约 | `schema-check`：`BUFFS 525 ｜ 角色 60 ｜ DATA_STATES 61 ｜ DATA_MODS 11`；S0–S5 **H=0**，W **72**（S3 71 / S4 1） |
| 规则矩阵 | `phase-fields`：**773 条 rules**（通用块 14 / 7 个块）／60 个已声明角色／26 个档位／45 个字段；**踩点 0 条**、登记例外 0 |
| 运行时 loader | `ui-v2\build\resourceModelRuntimeSource.js` **0 行改动**（本批只用既有原语：`count`/`window`/`flag`/`icd`、`gain`/`set`/`take`/`clear`、`max` 表达式、`chainMin`） |

---

## 5. 数字归因（逐行）

### 5.1 唯一会动账本的一处：露帕 r21 清追猎/荣光

三张轴卡（`rotation/露帕`、`rotation/露帕@c0.blOff`、`rotation/露帕@c0.rlWear`）的轴都是 `变1@0.4 → e22@0.8 → r01@1.5 → r21@2.5 → 延1@3.5`：

| 卡 | 行 | 旧 `buffIds` | 新 `buffIds` | Δ |
|---|---|---|---|---|
| 三张一致 | `hits[4]`（延1@3.5） | 含 `lp_hunt_atk` / `lp_hunt_elem` / `lp_rong_res` | **三个都不在** | **仅账本，伤害 0 变化** |

- **为什么只有这一行**：r21@2.5 是 `after` 档 ⇒ 它自己仍按「追猎/荣光在手」结算（`dmg` 逐位不变），清空从**下一拍**起生效；下一拍就是 延1@3.5（`mult=0` ⇒ 伤害 0），所以变化只落在它的 `buffIds`。
- **为什么伤害真的没动**：三张卡的 `cum` 与全部行 `dmg` 与旧值逐位相同（`baseline-run` 权威漂移 0 / 未核漂移 0，`rotationBuffIds` 闸2 反向自证 §6 亦全过）。
- **归因方向**：旧实现没接 r21 的清空 ⇒ 追猎/荣光会挂到 35 秒满（**高估**后续命中）；本批按原文修正，且 C6 起不清（`chain<6` 门）——C803 ⑤ 实测 `0 链 [-1,-1] / 6 链 [36,36]`。
- **重锁留痕**：`_scripts/baseline/manifest.json` → `relock.reason`（写明 r21 + C6 + 逐卡 from/to）、`relock.at = 2026-12-12T06:30:10.000Z`、`relock.oldValues` 3 条（每条 1 处 `expect.hits[4].buffIds` 的 from/to 全串）、`relock.history` 保持 **10 条**上限（最旧一条按设计淘汰；上一档 dmg-g5-readers 记录仍在 history 末位）。

### 5.2 `manifest.json` 差异面（结构对拍，不是全文改口）

| 差异类 | 处数 | 内容 |
|---|---:|---|
| `.files[483..485].sha256` | 3 | 恰是 `_scripts/baseline/rotations/露帕.json`、`露帕.blOff@c0.json`、`露帕.rlWear@c0.json` 三个文件（491 条里其余 **488 条 sha 未动**） |
| `.relock`（含 history 轮转） | 391 | 只换本批 reason/at/oldValues + history 推移 |

- 其余顶层（`schema`/`generatedAt`/`engine`/`generator`/`roles`/`counts`）**逐字段相同**：`counts = {panels 60, cases 295, comps 181, units 288, exempt 1, rotations 430}` 与批前一致 ⇒ 无卡增减。

### 5.3 其余 12 条资源：0 数字漂移

- 乐声/定音、专注/回声/凝语两件、统御窗/了尘愿两件/承天则两件在库里**没有任何乘区读者**（`res.<key>` 只出现在各自的 `if`/`set`/`gain`/`take` 里）。
- 因此 `baseline-run` **1255/1255**、旧轴指纹 **4253 行 0 漂移**（`--vs-archive` 差异 0）、runtime **426 轴双跑逐位一致**、`--default-vs-explicit-off` **426/0**。
- C801/C802 各自的「无读者」臂是**反向证明**：同轴同配装，只把该资源从满值改成显式 0，六击/四击伤害逐位相同。

### 5.4 四处既有断言跟随声明更新（不放松判据）

| 断言 | 旧判据 | 新判据 | 为什么不是放宽 |
|---|---|---|---|
| C242 弗洛洛 C6 | a21 相关规则恰 3 条 | 过滤加 `chainMin===6`（仍恰 3 条）**＋新增「乐声来源规则恰 2 条」** | 新规则①也含 a21（弦乐来源），不筛掉会把 4 当 3；新增判据多守一条 |
| C357 心 | `res=14 / rules=30` | `res=19 / rules=36` | 只更新计数，其余 8 组源码级判据一字未动 |
| C685 弗洛洛指挥状态 | `res` 清单 6 项 | 清单插入 `"乐声","定音"`（顺序仍逐项相等） | 窗口/登场/后台/关窗/旧轴/反向六组判据不动 |
| C792 心照世心 | 找 `when.skill==='z06'` 的清 zhao 规则 | 找 `when.skills` 同时含 z06+z07 且清 zhao（并断言 `join('+')==='z06+z07'`） | 判据更严，摘 `clear` 的反向仍红 |
| C743 / C744 | 346 资源 | **359** 资源（包数仍 60） | 计数跟随准入，判据结构不变 |

---

## 6. 指定检查实测

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r5-system-b-integration\`

| # | 命令 | exit | 实测末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（796 项）**；C801–C804 全 PASS；C792–C800 原样保留；C743 60 包/359 资源 + runtime 专项 `pass=21 fail=0`；C744 注入==投影、生成件==现编 845,069 B、跨进程 sha 一致；C745 426 轴 0 差、准入 359/359、默认臂 vs 显式关闭 0 差 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜不适用(exempt) 1｜闸0 60 角色/430 轴｜闸1b 三处逐字相等（1134033 / 2496994）｜闸1c verified 144 张｜闸2 **19/19**；13,464 ms |
| 3 | `node _scripts/schema-check.mjs` | 0 | S0/S0b/S1/S2/S3/S4/S5 各 **H=0**；W **72**（S3 71 / S4 1）；`结论：结构契约通过` |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** 条｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **359/359** |
| 5 | `… --default-vs-explicit-off` | 0 | 轴 **426**｜默认臂 vs 显式关闭臂逐位一致 **426**｜差异 **0**（默认 `compiled=1/effective=1` vs 关闭 `1/0`） |
| 6 | `… --admission --check` | 0 | `CHECK PASS`；resources **359** / supported **359** / blocked **0**；sha256 `cb4414a6…6380` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | `classes=7 passed=7 failed=0 axes=265`；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 478 / pass 478 / fail 0 / skipped 0**（46.2 s） |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`；errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **352** / violations **0** |
| 12 | `git diff --check` | 0 | 无输出 |

生成件守漂移（另跑）：`resourceModelPackages.js --check` → PASS `bytes=845069`；`--admission --check` → PASS 359/359/0。

### 6.1 C801–C804 关键判据（来源原文，改号与改写均为 0）

| 断言 | 关键读数（末行摘录） |
|---|---|
| **C801 弗洛洛** | 声明 `乐声[6,6]`／`定音[true,false]`／轴行 `["fllLs",6,6]`；获取 a03 1 / a21 2 / e01 3 / e11 4、上限夹 6；定音 a11→true 后**阻断**（后续仍 0）、谢幕在定音 `{ls:0,dy:false}`；指挥状态 `fllCmdAt=1`：定音 false、乐声 1、窗内谢幕清 0、24s 到期清 0；**无读者**（默认↔显式 0，6 击逐位同）；反向 4 处（摘阻断/摘谢幕清/摘到期清/摘 a11 设定音）全还原 |
| **C802 西格莉卡** | 声明 `专注/回声 [1e9,-1]`、`凝语 ["chain>=1?3:2", 同式]`、轴行 `["xgNy",3,3]`；初始 0 链 2 / 1 链 3 / 显式 0 0；窗 r1→专注 21、变1→回声 21；凝语 延1 2/3、窗 31、声骸 −1、到期 0；符文 +1：回声 2（窗 −1）/ 专注 2（窗 −1）/ 两者 2（回声 −1、专注 21.5）/ 句点 100 **1**（窗 21）；反向 5 处全还原 |
| **C803 露帕** | 声明 `追杀[true,false]`／`追杀Used[1,0]`；满档 lv3 ⇒ true（used 1）、**未满档 lv2 ⇒ false**；r21 后再变奏 ⇒ false；新追猎重置 ⇒ true；r21 清追猎/荣光 **0 链 [-1,-1] / 6 链 [36,36]**；到期 t=40 false（窗 36）；账本 r21 后 0 链 `[]`、6 链 `["lp_hunt_atk","lp_hunt_elem"]`；反向 3 处全还原 |
| **C804 心** | 统御 13s：e03 → true（窗 14）、**t=13.9 仍开 / t=15 退出**且照世心 0；z06／z07 都能提前退出；了尘愿 获得 true（冷却 25）→ z05 消耗 → 冷却内不得 → t=26 再得；承天则同形；C2 进战重置（chain2/t=13 得 true、0 链同时刻 false）；反向 3 处（摘 13s 到期 / 13s 窗拉到 999 / 摘 C2 重置）全还原 |

### 6.2 覆盖面 vs 鉴别力（如实）

- **`baseline` / 指纹看不见的**：12 条无读者资源（乐声/定音/专注/回声/凝语/统御窗/了尘愿/承天则）——只能靠 `test-engine` 断言点名（113 §7 的覆盖面缺口型）；**唯一进账本的是露帕追杀**，由 `rotationBuffIds` 支路吃到（本轮确实被抓到，见 §5.1）。
- **`schema-check` 看不见行为**：S5 只守轴行字段/资源声明的形状；「定音阻断乐声」这类语义只由 C801 守。
- **`phase-fields` 是必要的第三只眼**：新增 22 条规则全部落在「该档真的读」的格子上（踩点 0）；`hit/pre anyChr` 的 `set`、`hit/after` 的 `take`/`clear` 都有矩阵背书。

---

## 7. 九闸与构建

### 7.1 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-r5-system-b-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

显式对拍存档：`C:\002START\鸣潮伤害模拟器2\_scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json`，SHA-256 `1f9289ade809a0986a0b9e5a0a0498b8dce4d2c16aa67509b9f20238805e285d`（与 R3 交付时同一档；本批无伤害变化 ⇒ **不新建指纹档、不重锁**）。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜60 角色 / 236 段轴 / 4253 行逐行比对；差异行 0（登记 0 / 未登记 0）、硬失败 0 / exit 0 |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜796 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜199.3 s**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-r5-system-b-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

两轮均 **9/0/0**、门内项数完全相同：**首轮 199.3 s**（实现提交 `2dab52e9`＋`97b1962b` 之后）、**末轮 224.2 s**（`ddb1aabe` 收尾提交后的树上复跑；此后文档未再改动，`_work/`／`_memory/` 均不在任何闸的输入里）。首轮日志另存 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-r5-system-b-integration\verify-run1\`。

### 7.2 交付构建与 dist 差额归因

| 项 | 值 |
|---|---|
| 构建 | `cd C:\002START\鸣潮伤害模拟器2\ui-v2 && npm run build` → **229 modules / exit 0**（vite 6.4.6 + singlefile，2.86 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **4,083,006 B** |
| SHA-256 | `5c26f5ebfdb7f8df7d715ed0b0adfdb31f05c2374fb31eb95fb8f71a439105eb` |
| SW `CACHE_VERSION` | `5c26f5ebfdb7`（= dist SHA-256 前 12 位） |
| 其它产物 | `manifest.webmanifest` 564 B（SHA `4b726087…56db`，与 R3 逐字节相同）、`sw.js` 2,121 B（SHA `3be36c84…2a96`） |
| 可复现 | 同一轮内 A/B 还原后的 B 点重建，字节与 SHA 完全相同 |

dist 差额归因（A/B 实测，可加性成立）：

| 点 | 输入（`data/机制-状态.js` / 内联包） | dist 字节 | SHA-256 前 16 | 差额 |
|---|---|---:|---|---:|
| A | 均为 `6752b3e7`（批前） | **4,039,610** | `e701643631a7a9ad` | —（与 R3 交付值逐字节相同 ⇒ 无外来漂移） |
| D | 本批 `data/` ＋ 批前内联包 | **4,055,988** | `38c04439b72f12b2` | **+16,378**（`data/` 输入贡献） |
| P | 批前 `data/` ＋ 本批内联包 | **4,066,628** | `0d565980a383c5d3` | **+27,018**（内联包输入贡献） |
| B | 均为本批 | **4,083,006** | `5c26f5ebfdb7f8df` | **+43,396** |

- `16,378 + 27,018 = 43,396` **恰等于** A→B 的总差 ⇒ 两件输入线性贡献，无交互项、无其它路径漂移（引擎 HTML 与 `_scripts/_inline.js` 本批未改）。

### 7.3 8787 双地址核验

| 项 | 值 |
|---|---|
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`（`0.0.0.0:8787` LISTENING；`serveStatic` 每请求现读 `dist/index.html`，重建后即时生效，**未重启**） |
| 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，4,083,006 B，SHA-256 `5c26f5eb…05eb` |
| 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，4,083,006 B，SHA-256 `5c26f5eb…05eb` |
| 逐字节核验 | `[Linq.Enumerable]::SequenceEqual` 三对比：`dist==local` / `dist==lan` / `local==lan` **全 True**；另以 `fc.exe /b` 复核 `dist↔local`、`dist↔lan` 均 `FC: no differences encountered`（exit 0）；下载件与 dist 均 4,083,006 B、SHA-256 相同 |

> 说明：该服务是**单文件托管**（对任何非 `/api/*` 路径返回同一个 `dist/index.html`），所以 `http://…/sw.js` 取回的也是 index.html；**SW 版本以磁盘 `ui-v2\dist\sw.js` 的 `CACHE_VERSION` 为准**（`5c26f5ebfdb7`）。

---

## 8. 工作树与提交

- 实现提交 `2dab52e9` 已包含来源 12 文件（`data/机制-状态.js`、`_scripts/test-engine.mjs`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/resource-model-runtime-selftest.mjs`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`、`_scripts/baseline/manifest.json`、3 张露帕 rotation 卡、来源报告 `_work/dmg-r5-system-b.md`）。
- 收尾只用 `git add` 加两条显式路径并提交为 **`ddb1aabe`**（`git diff --cached --name-only` 恰为下面两行，`git diff --cached --check` exit 0）；其后一条 docs 补记提交只补收尾提交号与末轮九闸读数（本报告措辞），**不涉任何生产件**，故九闸读数与 dist 哈希均不受影响：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-r5-system-b-integration.md`（`_work/` 在 `.gitignore`，用 `git add -f -- <显式路径>`）
- WORKLOG 限额：合并前 **29,608 B**（上限 30,720 B）。为容纳本批集成本行与 §4 摘要，把 4 条已完成的 lane 行（`dmg-r1-followup`／`dmg-r2-qiuluo`／`dmg-g5-readers`／`dmg-g6-readers`）与 3 条已完成集成行（`dmg-g5-readers-integration`／`dmg-res-g6-integration`／`fix-t3-t4-followup-integration`）压成指针（**保留认领行与报告路径**）；终态 **30,372 B**，`agent-text-lint --json` 复跑 **ok=true／0 errors／0 warnings／29 passedChecks**（`--strict-path-refs` 同批 0 违规）。
- 既有未跟踪项保持不动、不入库：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、`.jxai/tmp/…`、`_work/verify/…`。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`；全程**未使用 `git add -A`**。
- 全程**未推送**。

---

## 9. 剩余边界与下一批建议

1. **本批只接资源账与窗口，未接乘区读者**：弗洛洛乐声/定音、西格莉卡专注/回声、心统御众机都不改任何乘区 ⇒ 读者侧仍需单开批（会动数字，须 baseline 归因 + 重锁）。
2. **牌型/队列原语（`QueueDef`，K1）仍是最大缺口**：弗洛洛乐声（弦/管/彩三色、「最左侧被移除」、C3 依次转彩）、西格莉卡符文（「额外一枚不同的 / 相同的」）、卜灵卦象三处都只计枚数。建一个「带顺序的队列」原语可一次性解锁三条资源——**建议下一批优先做它**。
3. **弗洛洛 C2「+14 层余响」未接**（原文给数、无未知）：接上会改余响层数 ⇒ 需单批 + 重锁。
4. **缺事件源因而未建的**：西格莉卡 C2 脱战获得专注、凝语「移出编队清空」、露帕追猎「受击自动脱离 3 次」——与绯雪/丽贝卡脱战族一起等「脱离战斗 / 受击」事件源。
5. **心 C2「额外回复 100 点应世心」未接**（一行 `gain:{ying:100}`，无乘区读者 ⇒ 0 数字变化）——建议随下一批补；统御众机的同奏入口（变5/变6）属 `DATA_DUET` 一侧，建议与同奏系统批次一起收。
6. **待 Wu 一句裁定仍挂着**：心「退出心相心生或切换模态时移除霆霓/疾霆」（上一批按「疾霆/目标侧」解释、不清霆霓）。
7. **受限档未跑**：按派单「无需受限档」，`test-engine@sandbox` 记 SKIP（`skipLedger 1`），跳过 ≠ 通过。若要当「可发布级」证据，需另派受限令牌子会话复跑同批路径与同哈希的 `node _scripts/test-engine.mjs`，末行须同为 **796**。
8. **指纹看不见本批 12 条无读者资源** ⇒ 守门人是 C801–C804 的声明层 + 成对臂 + 生成/消耗/窗口读数 + W-01 + 反向 4/5/3/3 层判据；给它们接读者时必须新建指纹档并重锁受影响基准卡。
9. **下一批建议排序**：① 牌型/队列原语（K1）→ ② 弗洛洛 C2 余响（会动数字，单批 + 归因）→ ③ 心 C2 100 点应世心（0 漂移）→ ④ 资源缺口批次继续按组推进（每批 ≤6 角色）→ ⑤ 露帕 r21 替换可得性若要建门，需先拍 W-01 例外口径。
