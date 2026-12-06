# fieldpos 集成 —— **穗穗 C2 第三句「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果暂时失效」＝ buff 逐击挂起（`buff[].suspendIf`）＋ 三个轴级输入（C695）合入主库 ＋ 全量重生成 ＋ 两档验收**

> 派单：数字助理 2026-12-06 10:47（本会话为 **fieldpos 唯一集成会话**）｜**离场语义按推荐 A 口径（逐击全局判定）集成、A 口径保持不变**
> 主库起点 **`8bc8ef4c9de1174177249f848c3cf8cb1bc52087`**｜lane 分支 **`parallel/fieldpos`** tip **`e94c866438c0759d9f0a4544df893722428c6ba3`**｜**merge-base = `2ad660adab90941b9c7bc1caddff5226c2f5829f`**
> 结论：C695 一字未改入库；**全量重生成 413 轴 / 60 卡仅戳记**；**九闸 9 通过 / 0 失败 / 0 跳过 · 61.1s**；**受限令牌档四闸 exit 0、受测件 631 件哈希 0 变动**；**未构建 dist、未推送**。

---

## 1. 起点 / 分支 / 取回方式

| 项 | 值 |
|---|---|
| 主库起点 | `8bc8ef4c9de1174177249f848c3cf8cb1bc52087`（`fix(ui-v2): 更新 C694 stackAdd 观测锚点并交付最终离线 HTML`） |
| lane 克隆 | `C:\002START\ww-parallel\lane-fieldpos` |
| lane 分支 / tip | `parallel/fieldpos` / `e94c866438c0759d9f0a4544df893722428c6ba3`（两笔：`31a2acf` C695 实现 ＋ `e94c866` 标题去嵌套粗体） |
| merge-base | `2ad660adab90941b9c7bc1caddff5226c2f5829f`（主库其后一笔 `8bc8ef4` 只动 `ui-v2/build/spectroTraceSource.js`／`_memory\WORKLOG.md`／`_work\ui-final-dotowner-dist.md`） |
| 取回方式 | `git fetch C:\002START\ww-parallel\lane-fieldpos refs/heads/parallel/fieldpos:refs/remotes/lane/fieldpos` → **逐笔 cherry-pick** `31a2acf`、`e94c866` |
| 仓库远程 | 无（`git remote -v` 空）⇒ **未推送** |

---

## 2. 提交序列（本会话，全部显式路径）

| 提交 | 内容 | 规模 / 冲突 |
|---|---|---|
| `d81fc29` | 认领（`_memory\WORKLOG.md` 进行中表首行） | 1 文件 |
| **`e9c5d56`** | **C695**（`feat(fieldpos)`） | **14 文件 +1144 −71**；**唯一冲突 = `_memory\WORKLOG.md`**（认领行 / lane 完成行 / ui-final 行**三行全留**，按时间倒序排：认领 → lane 完成 → ui-final） |
| `4c5d065` | lane docs（`docs(fieldpos)`：去标题嵌套粗体，98 §69 + MEMORY 各 1 行） | 2 文件 +2 −2，**0 冲突** |
| **`73dabde`** | **全量重生成**（`chore(baseline)`） | **62 文件 +251 −1228**（60 卡仅戳记 ＋ `manifest.json` ＋ `report\manual-checklist.md`） |
| （末位） | 本报告 ＋ AGENTS/MEMORY/WORKLOG/112 §7.159/98 §70 | Markdown only |

**合并树对 lane tip 的差异（`git diff --name-status e94c866 HEAD`）只有三项**：`_memory/WORKLOG.md`（认领行）、`_work/ui-final-dotowner-dist.md`（主库侧既有产物）、`ui-v2/build/spectroTraceSource.js`（主库侧既有修复）⇒ **C695 的六个实现/测试/数据/文档文件与 lane 逐字节相同**：

```
git diff e94c866 HEAD -- 鸣潮伤害模拟器.html data/机制-状态.js _scripts/test-engine.mjs \
    _scripts/baseline-gen.mjs _scripts/baseline/rotations/穗穗.ssFieldOutOn@c3.json \
    _scripts/baseline/rotations/穗穗.ssFieldOutOff@c3.json
→ （空）
```

`node --check` 两脚本 exit 0（`test-engine.mjs` / `baseline-gen.mjs`）。**无 98/112 撞号**：lane 占 98 **§69**、112 **§7.158**（主库此前最高 98 §68 / 112 §7.157）⇒ 本会话落 98 **§70**、112 **§7.159**。

---

## 3. C695 是什么（与 lane 逐字节一致，不改一字）

### 3.1 引擎 `鸣潮伤害模拟器.html`（+34 −0）

| # | 位置（实测行号） | 做了什么 |
|---|---|---|
| 1 | `_mkBuff` | 白名单透传 `if (bf.suspendIf) o.suspendIf = String(bf.suspendIf);` |
| 2 | **`buffSuspend(b, t, map)`（L5173）** | **逐击挂起唯一读口**：按受益者（`forChr[0]` → `chr` → `who`）取状态、用**受益者自己的声明环境**求值（`res`/`chain`/`mode`/`t`/`axisVal()`/`field.<场地>` 全在）；没有该角色时退化成空 env（只为求值不炸） |
| 3 | `Mech` 返回值（L8567） | `buffSuspend: buffSuspend`（与 `fieldView` / `stackStep` 并列，测试可读） |
| 4 | **`runSimulation` 的 `nowActive` 过滤（L12151）** | `&& !(b.suspendIf && Mech.buffSuspend && Mech.buffSuspend(b, ev.t, _mech))` |
| 5 | **`_pushThisHitNow` 的 `thisHit` 补表（L12165）** | 同一条判据 ⇒ **`thisHit` 不许绕过「暂时失效」** |

语义边界（写进注释）：`if` = **写窗那一刻**判一次（不成立 ⇒ 整条窗口不开）；`suspendIf` = 窗口**已经开着**、在**本击**判一次（成立 ⇒ 本击不吃这条）。**窗口 / 账本 / `end` / 诊断面板一字不动** ⇒ 回场**自然恢复**，不需要第二套状态。

`htmlSha` **`3F3576AED7DECBC32A84332C43E94A5E6EAA75FF7ADE2F8DB0102BF42F89E684`**（**1,365,417 B** / CRLF **0**）。

### 3.2 数据 `data\机制-状态.js`（+58 −31）

- **一份判据表达式**（L497，全库唯一，三条 C2 规则共用）：

  ```js
  var SS_C2_SUSPEND = "axisVal('ssC2Pos') > 0"
    + " && (!field.山河水境.open"
    + " || (axisVal('ssOutFrom') >= 0 && t >= axisVal('ssOutFrom') && t < axisVal('ssOutTo')))";
  ```

- 三条 C2 规则（`on:"hit"` 附加 / `on:"effectDamage"` / `on:"effectConsume"`）的 `ss_c2_cdm` **各自** `suspendIf: SS_C2_SUSPEND`（id / zone / value / dur / forChr / name 一字未动）。
- **三个轴级输入**（`DATA_AXIS_FIELDS._axis`，紧接 `ssC2Src` 之后）：
  `ssC2Pos`（select，**def 0** = 不判位置 = v694 旧口径 / 1 = 按原文判）｜`ssOutFrom`·`ssOutTo`（number，**def -1 / -1** = 本轴不离界，半开区间 `[起, 止)`，起含止不含）。
- `DATA_APPROX.suisui_field` **整条移出**（与 `feixue_onfield` 同一处置）：条数 **28 → 27**、`wired` **13 不变**。

`data` `sha256 81003D38F43527801CFEA0B8F9AEEFC6B2B821822A997FB5C164EB577DB62772`（**857,192 B** / CRLF **9,439**）。

### 3.3 口径（**A ＝ 逐击全局判定**，Wu 已批准，本会话保持不变）

「不处于山河水境内」取**两条都算**：① **场地本身不在**（`!field.山河水境.open`，含 30 秒到期 / 未展开）② **人在离界时段**（`[ssOutFrom, ssOutTo)`）。判据**逐击全局**：场上角色不在境内时，这条增益对**所有**受益者都暂时不生效 —— 依据 = 原文主语「**队伍中登场角色**」（不是「持有该增益的角色」）。备选读法（只卡持有者 `onfieldIs(self)`）**未采用**；切换成本 = 改 `SS_C2_SUSPEND` 一行（C695 ⑤ 会立刻判红）。

---

## 4. 五闸（合并树，重生成后；日志 `.jxai\tmp\fieldpos\*`）

| 闸 | 读数（原始末行） |
|---|---|
| `test-engine` | **`全部通过 (691 项)`**、exit 0（690 → 691 只 +C695；改口 **C416**（轴级清单 +3 并补 `def` 判据 0 / -1 / -1）、**C434**（近似清单 28 → 27，wired 13 不变）、**C401**（下界 28 → 27），判据未放宽） |
| `baseline-run` | **`汇总：1239/1239 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`**、`结论：✓ 全绿`、exit 0 —— 闸0 `60 角色卡 / 413 轴卡（输出轴 409 / 预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、**文件面 473**；**闸1b 三处逐字**（`plan_jin 1091341` / `plan_zanfei 2319469`）；闸1c verified 140 张；闸2 **19/19** |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过`**、exit 0（未新增 H/W） |
| `phase-fields` | **`463 条 rules（通用块 14 条 / 7 块）`／26 档位／44 字段／踩点 0**、`RESULT: PASS`（本批不新增规则 ⇒ 与 HEAD 同数） |
| `migrate-fingerprint --vs-archive _backup\dotowner\post\fp-archive-dotowner.json` | **`60 角色 / 236 段轴 / 4233 行 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`**、`结论：✓ 与存档逐行等价`、exit 0 |

---

## 5. 全量重生成

* 命令：`node _scripts\baseline-gen.mjs --relock=verified --reason="fieldpos 集成：C695 离穗C2第三句离场语义（逐击挂起 buffSuspend），默认 ssC2Pos=0 = v694 旧口径 ⇒ 60 卡数值 0 变动、仅戳记重生；新增成对轴 ssFieldOutOn/Off"`（**等号形式**，一次到位）
* 计数：**60 角色 / 296 单技能 / 181 对比 / 288 注入 / 413 轴**（输出轴 409 ＋ 预设 4）
* 变更面：**62 文件 +251 −1228** = **60 张角色卡仅戳记**（`generatedAt` / `engine.git 4c5d065` / `engine.htmlSha 3f3576ae…`）＋ `manifest.json` ＋ `report\manual-checklist.md`（抬头随重生成刷新为「基准生成时间 `2026-12-06T02:50:55.571Z` ｜ 引擎 `4c5d065`」）
* **核验（三项，脚本实测）**：
  - **60 卡去戳记 0 内容差异**（剥 `generatedAt` ＋ `engine` 整块后逐卡比 JSON）
  - **413 张轴卡（含两张新卡）逐字节不变**（`git status` 里 rotations **0 项**）
  - `manifest.relock.oldValues` **0 条**；`history` **10 条**（新条 `mode:verified`、`reason` 非空、`oldValues:[]`）
  - ★ **如实记**：`manifest.json` 的 `+72 −1049` 主要来自 **history 滚动 10 条**把 `parallel/sf` 的两条旧条（各带大 `oldValues`）挤出队列 —— 这是 `baseline-gen` 的既定行为（history 上限 10），不是本批新增的删改；本轮**没有**任何数值被重锁
* 四条 KPI **一位未动**：**1,091,341 / 2,319,469 / 5,495,161 / 3,761,131**（`plan_jin` / `plan_zanfei` / `plan_zanfei_50s_ref` / `plan_jin_60s_ref`）

---

## 6. 指纹归因（vs dotowner 档 ＝ `_backup\dotowner\post\fp-archive-dotowner.json`）

**`60 角色 / 236 段轴 / 4233 行 · 差异 0（登记 0 / 未登记 0）· 硬失败 0` ⇒ 条件不达（D396）**，三条可复验证据：

1. **默认即旧口径**：`SS_C2_SUSPEND` 首项 `axisVal('ssC2Pos') > 0`，而 **409 张既有输出轴上没有任何一行设置 `ssC2Pos`**（`Select-String rotations\*.json -Pattern ssC2Pos` 只命中两张新卡及其 `why` 说明文本）⇒ 既有轴全部走 `def 0` ⇒ `suspendIf` **恒 false**，两处读口形同不存在。
2. **新卡不进指纹**：`migrate-fingerprint.mjs` 的 `AXES` 是每角色的**固定 build 序列**（穗穗 4 链），`ssFieldOutOn/Off` 只进 `baseline-run`（413 轴），`grep ssFieldOut _scripts\migrate-fingerprint.mjs` = **0 命中**。
3. **C695 ⑦ 常驻守**：默认臂 vs「把三条 `suspendIf` 全摘掉」两臂**逐位相同**（含 `[30,35)` 场地空档那一击）；C695 ⑥ 反向三发（摘 `suspendIf` / 摘读口 / 摘 buff）分别钉住「唯一读口」「挂起不是删除」。

**新档**：`_backup\fieldpos\post\fp-archive-fieldpos.json`（tag **`fieldpos`**、git **`73dabde`**、htmlSha `3f3576ae…`、**60 角色 / 236 段轴 / 4233 行 / 事件 27**、**2,735,883 B**）。

| 交叉核对 | 结果 |
|---|---|
| 新档 vs **dotowner 档**（排除 `tag`/`at`/`git`） | **唯一**顶层差异 = **`htmlSha`**（本批引擎 +34 行）；**`axes` 逐字节相同** ⇒ 对既有指纹轴 **0 影响** |
| 新档 vs **lane post 档**（`lane-fieldpos\_backup\fieldpos\post\…`） | 排除 `tag`/`at`/`git` 后 **完全一致**（`htmlSha` 同为 `3f3576ae…`、`axes` 相同、字节同为 2,735,883） |
| lane **pre 档**（`2ad660a` 现跑） | `htmlSha = a96e3d2a…`（＝ dotowner 档）、`axes` 与 post **逐字节相同** ⇒ 引擎 +34 行对既有指纹轴 0 影响（lane 侧独立证据） |
| `_backup` 归属 | 被 `.gitignore` ⇒ 指纹档**只落盘、不入库** |

**卡网（轴卡 411 → 413）**：`rotation/穗穗@c3.ssFieldOutOn`（`axisIn {ssC2Pos:1, ssOutFrom:2, ssOutTo:6}`）**cum 6,355 / raw 6,355.185 / 5 命中** ↔ `ssFieldOutOff`（`{ssC2Pos:0}`）**6,502 / 6,501.559 / 5 命中**：两臂逐行对齐、**只差 `ssC2Pos`**，t=2 那行 **1,012.226 vs 1,158.600**（差 **146.374** = 该击 +50% 爆伤；On 臂 `buffIds` 不带 `ss_c2_cdm`），t=7/t=8 两臂逐位相同 ⇒ **真闸**（不是 D205 的假闸）。

---

## 7. 九闸（`verify-all`）

```
node _scripts\verify-all.mjs --tag fieldpos-final --vs-archive _backup\fieldpos\post\fp-archive-fieldpos.json --json
```

**`9 项：9 通过 / 0 失败 / 0 跳过｜耗时 61.1s`**（明细 `_work\verify\fieldpos-final\*`，含 `summary.json`）：

| 闸 | 读数 |
|---|---|
| `fingerprint` | 4233 行 / **差异 0** / exit 0 |
| `vs-archive` | **差异 0** / exit 0 |
| `baseline-run` | **1239/1239** / exit 0｜闸0 ✓｜闸2 **19/19** |
| `test-engine` | **691 项** / exit 0 |
| `test-engine@sandbox` | `[SKIP]`（需独立受限令牌子会话，**跳过 ≠ 通过** —— 见 §8） |
| `schema-check` | **H=0｜W 73（S3 72 / S4 1）** / exit 0 |
| `audit-duplicates` | **⑥=0 ｜ ⑦=0** / exit 0 |
| `audit-role-branches` | **真分支 0 处** / exit 0 |
| `phase-fields` | **踩点 0 条 / PASS** / exit 0 |
| `domtest` | **9/9 支 / 失败 0 / RESULT: PASS** / exit 0 |

跑后 `git status --short` 只剩两个既有未跟踪项（`_export/`、`ui-v2.zip`）⇒ **受测件 0 变动**（与受测 HEAD `73dabde` 一致）。

**交付 HEAD 复跑**（docs 提交 `99b84a9` 之后；相对受测件只多 6 个 Markdown）：

```
node _scripts\verify-all.mjs --tag fieldpos-final-head --vs-archive _backup\fieldpos\post\fp-archive-fieldpos.json --json
→ 9 项：9 通过 / 0 失败 / 0 跳过｜耗时 61.3s
```

逐项读数与上表**逐字相同**（指纹 4233/差 0｜vs-archive 差 0｜baseline **1239**·闸0 ✓·闸2 19/19｜test-engine **691**｜schema H=0 W73｜⑥⑦ 0｜真分支 0｜踩点 0｜domtest 9/9）；跑后 `git status` 仍只剩两个既有未跟踪项 ⇒ **受测件 0 变动**；明细 `_work\verify\fieldpos-final-head\*`。其后若再加 Markdown 提交（报告回填），**不另复跑**（受测件不变）。

---

## 8. 受限令牌档（`workspace-write` 子会话 · 串行四闸 ＋ 受测件哈希）

* 子会话 **`c32f889a21f8baa868`**（权限档 `workspace-write`，工作区 = 项目根，**未申请提权**）
* **HEAD `73dabde6c675c49198e3143cb624541809d8591e` 跑前 = 跑后**；`git status --porcelain` 跑前 = 跑后 = `?? _export/` ＋ `?? ui-v2.zip`（`Compare-Object` 实测 `IDENTICAL`）
* **四闸串行，全 exit 0**：

| 闸 | 读数（原始末行） |
|---|---|
| `test-engine` | **`全部通过 (691 项)`**、行首 `FAIL ` **0** |
| `baseline-run` | **`1239/1239 通过 ｜ 权威 漂移 0 ｜ 未核 漂移 0 ｜ 不适用 1`**、`结论：✓ 全绿`（闸0 60 / 413（409＋4）/ 296 / 181 / 288 / 1、文件面 473；闸1b 三处逐字；闸1c 140；闸2 19 类） |
| `schema-check` | **`S3：H 0 ｜ W 72`、`S4：H 0 ｜ W 1`、`S5：H 0 ｜ W 0`、`结论：结构契约通过`** |
| `migrate-fingerprint --vs-archive <新档>` | **`60 角色 / 236 段轴 / 4233 行 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0`** |

* **受测件：631 件 / 18,224,963 B**，`sha256` ＋ `size` **changed 0 / missing 0 / added 0**；收尾重取 `hash-final.txt` 与 `hash-pre.txt` **差异 0 行**
* **3 条 EPERM 子判据跳过**（均整行前缀 `PASS`、`牙齿探针=true`，**跳过 ≠ 通过** —— 同一判据在完全访问档已真跑）：`C454` CLI 退出码层 / `C672` ④ 旧轴 / `C678` ④ 指纹
* 日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fieldpos-sandbox\`（`pre.txt`／`hash-pre.txt`／四闸日志／`post.txt`／`hash-post.txt`／`hash-diff.txt`／`eperm.txt`／`hash-final.txt`／`workspace-drift.txt`）
* ⚠ **一处插曲（已澄清，非第三方污染）**：子会话收尾复查时看到 **11:00:20–11:01** 工作区两笔「外来」改动（`latest.json` 被重写、`data\机制-状态.js` 被改后回滚）—— 那是**本集成会话的反向自证 B 发**（§9），**11:01 已逐字节还原**（`sha256 81003D38…`、857,192 B、CRLF 9,439），子会话 `hash-final` 复取证实 631 件差异 0 行。其「受测件 0 变化」结论覆盖 **10:55:39–10:58:32** 的复跑窗口；反向自证属有意的改坏—还原，证据见 §9。

---

## 9. 反向自证（两发，本会话在合并树上做，**都逐字节还原**）

| 发 | 改法（文件级） | 改后 sha256 | `test-engine` | `baseline-run` |
|---|---|---|---|---|
| **A 引擎侧** | `buffSuspend` 唯一返回行 `return !!_num(b.suspendIf, env);` → `return false;`（全库 1 处命中 ⇒ 两处读口同时恒 false） | `3F3576AE…E684` → `E34662B5…0DE5E`（−10 B） | **失败 1 项 / 共 691**，唯一 `FAIL C695`，分组 `[true,true,`**`false`**`,true,`**`false`**`,`**`false`**`,`**`false`**`,true]`（离场 / 多角色 / 反向 / 旧口径0漂移 转红）｜② `t=5` 离界 **true**（应 false）、边界 `2.9/3/10/10.5 → true/true/true/true` | **1238/1239**，唯一红 **`rotation/穗穗@c3.ssFieldOutOn`**（未核漂移 1 条） |
| **B 数据侧** | `var SS_C2_SUSPEND = "axisVal('ssC2Pos') > 0"` → `"> 9"`（恒 false） | `81003D38…2772` → `08D58917…216E`（字节不变 857,192） | **失败 1 项 / 共 691**，唯一 `FAIL C695`，分组 `[`**`false`**`,true,`**`false`**`,true,`**`false`**`,`**`false`**`,`**`false`**`,true]`（形状·源码锚也红） | **1238/1239**，唯一红 **`rotation/穗穗@c3.ssFieldOutOn`** |

**还原与复绿（实测）**：
* A 还原 → `sha256 3F3576AE…E684` / 1,365,417 B / CRLF 0（`REV-A` 残留 0 处）
* B 还原 → `sha256 81003D38…2772` / 857,192 B / CRLF 9,439（`"> 9"` 残留 0 处）
* 复跑：`test-engine` **691 全部通过**、`baseline-run` **1239/1239 · 漂移 0/0 · exempt 1 · ✓ 全绿**、`migrate-fingerprint --vs-archive <新档>` **4233 行 · 差异 0 · 硬失败 0**；`git status` 只剩两个既有未跟踪项

> 结论（牙齿分布）：**「正确口径」在既有轴上不产生数字**（默认 0 ⇒ 0 漂移，D396 条件不达），**「口径被拆掉」被两处同时抓住** —— C695（引擎/数据双向）＋ `baseline-run` 的 `ssFieldOutOn` 一张卡；这正是 D205④ 要求的「成对轴 + 判据分工」。

---

## 10. 卡网 / 登记 / 边界

* **轴卡 411 → 413**：两张成对卡是真闸（§6）。
* **`DATA_APPROX` 28 → 27**（`wired 13` 不变）：`suisui_field` **整条移出**（与 `feixue_onfield` 同一处置），98 §0.2 第 22 行划线、§9.10 改写、新增 **§69**（lane）＋ **§70**（集成）。
* **无新增 J**；`ui-v2` **0 行改动**（三个输入由 `DATA_AXIS_FIELDS` 数据驱动，原版面板自动出现）⇒ **未跑 UI 测试、未构建 `ui-v2/dist`**。
* 边界照 lane 七条（外参只能手填、单段离界、判据逐击全局 = A 口径、场地到期也算不在境内且再展开自动恢复、`suspendIf` 只对规则侧声明 buff 生效、同 id 单实例口径未动、ui-v2 0 行）+ 集成两条：
  1. **A 口径保持不变**（Wu 派单明令）；若改判「只卡持有者」，改 `SS_C2_SUSPEND` 一行并同步重锁两张卡（C695 ⑤ 立刻判红）。
  2. 指纹 0 差异属**条件不达**（D396），不是「没覆盖」的证据缺口 —— 三条独立证据见 §6。

---

## 11. 交付边界

* **不构建** `ui-v2/dist`（派单明令）；**不夹带** `_export/`、`ui-v2.zip`（仍为未跟踪项）
* 仓库无远程 ⇒ **未推送**
* 受测件最终态 = HEAD `73dabde`（后随仅 Markdown 提交，受测件 0 变动）

---

## 12. 材料（绝对路径）

| 类型 | 路径 |
|---|---|
| lane 报告 | `C:\002START\ww-parallel\lane-fieldpos\_work\parallel-lane-fieldpos.md`（已随 cherry-pick 入主库：`_work\parallel-lane-fieldpos.md`） |
| 本报告 | `C:\002START\鸣潮伤害模拟器2\_work\fieldpos-integration.md` |
| 九闸明细 | `C:\002START\鸣潮伤害模拟器2\_work\verify\fieldpos-final\*.log` ＋ `summary.json` |
| 交付指纹档 | `C:\002START\鸣潮伤害模拟器2\_backup\fieldpos\post\fp-archive-fieldpos.json`（tag `fieldpos` / git `73dabde` / 2,735,883 B） |
| 归因对照档 | `C:\002START\鸣潮伤害模拟器2\_backup\dotowner\post\fp-archive-dotowner.json` |
| 五闸 / 反向 / 复绿日志 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fieldpos\*.log` |
| 受限令牌档日志 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fieldpos-sandbox\*` |
| 反向改坏前的原字节备份 | `.jxai\tmp\fieldpos\revA-backup.html`（1,365,417 B）／`.jxai\tmp\fieldpos\revB-backup.js`（857,192 B） |