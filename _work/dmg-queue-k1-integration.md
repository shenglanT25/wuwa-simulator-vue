# K1 队列原语 · 试点批 集成验收报告（`dmg-queue-k1-integration`）

> 派单：数字助理 2026-12-12 18:12（「把 K1 队列原语试点合入主库，完成验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-system-b`（分支 `parallel/dmg-queue-k1-pilot`，起点 `acbaffcd`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `_work/dmg-queue-k1-pilot.md`、绯雪批报告 `_work/feixue-hy-gain-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `1ac6d9d9` 已 cherry-pick 为主库 **`dbb5855d`**（**2 个生成件冲突**：`admission.json` / `resourceModelPackagesData.js` 取主库后从合并后数据重算；**1 个语义冲突**：K1 的 `C822` 与主库绯雪批 `C822` 重号 ⇒ **顺延 C823**；`data/机制-状态.js` 按角色块自动合并，弗洛洛（K1）与绯雪（主库 405）两块并存）。K1 **新增 0 资源** ⇒ 主库 **405 资源不变**、准入 **405/405/0** 重冻结；`test-engine` **814→815**、`ui-v2` **478→482**、基线 **1255/1255**、runtime **426 轴 0 差**；**0 数字漂移、未重锁 baseline、指纹不变**；**九闸 9/0/0**；dist **4,259,543 B** / SHA-256 `9ccb4eab…3c3bc` / SW `9ccb4eab2328`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `e8a49552` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 405 / 405 / 0 | **405 / 405 / 0** | **0** | `_scripts/resource-model-admission.json` → `summary`（**328,810 B**；sha256 `236aba30…fb3f09`；旧 `7ad3efa4…`） |
| 角色模型包（角色包 / 资源） | 60 / 405 | **60 / 405** | 0 / 0 | `node ui-v2/build/resourceModelPackages.js --write`（**956,603 B**，`changed=true`） |
| `DATA_STATES` 规则总数（含通用块） | 854 | **855** | **+1** | `node _scripts/phase-fields.mjs` 首行「实测：855 条 rules（其中通用块 14 条）」 |
| `phase-fields` 字段口径 | 45 字段 | **46 字段** | **+1**（`seqConvert`） | 同上首行「26 个档位 ／ 46 个字段」 |
| `test-engine` | 814 | **815** | **+1**（C823） | 末行「全部通过 (815 项)」 |
| `baseline-run` | 1255/1255 | **1255/1255** | **0** | 汇总行（权威 144 / 未核 0 / exempt 1）；**未重锁** |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | `[res-runtime-verify]` 末行；supported **405/405** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | `[res-runtime-default-vs-off]`（compiled=1/effective=1 vs 1/0） |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 478/478 | **482/482** | **+4**（`queueView.test.js`） | `cd ui-v2 && npm test` |
| 指纹（`fingerprint`） | 4253 行 | **4253 行 / 差异 0** | 0 | `[PASS] fingerprint` |
| `data/机制-状态.js` | 1,501,637 B | **1,505,305 B** | **+3,668 B** | 16,282 行（CRLF 16,279 ＋ bare-LF **3**，与起点同数）/ UTF-8 无 BOM / sha256 `ea0df6e9…` |
| `dist/index.html` | 4,254,148 B | **4,259,543 B** | **+5,395 B** | 见 §7 的两因数分解 |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`e8a49552`**（`fix(res): 绯雪寒意满值门槛 295 -> 285`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r5-system-b`，提交 **`1ac6d9d9`**（基于 **`acbaffcd`**） |
| 取对象方式 | 主库无该对象 ⇒ `git fetch --no-tags "C:\002START\ww-parallel\lane-dmg-r5-system-b" parallel/dmg-queue-k1-pilot:refs/tmp/k1-pilot`（本地路径 fetch，`cat-file -t` = commit） |
| cherry-pick | `git cherry-pick -x 1ac6d9d9` ⇒ **2 文件 UU**（`_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js`），其余 12 文件自动合并 |
| 落地提交 | **`dbb5855d`**　`feat(engine): K1 队列原语（seq 牌型化）+ 首个试点 弗洛洛【乐声】弦/管/彩（0 数字漂移）` |
| 提交范围 | `git show --numstat` = **14 文件 +700 / −67**（与来源 `1ac6d9d9` 的 +700/−67 **逐文件相同**） |
| 逐文件 diff | `data/机制-状态.js` +47/−12｜`鸣潮伤害模拟器.html` +88/−5｜`test-engine` +85/0｜`schema-check` +76/−7｜admission +37/−37｜`_work/dmg-queue-k1-pilot.md` +176/0（来源报告随提交入库）｜`queueView.test.js` +106/0｜`resourceFlow.js` +40/0｜`ResourceFlowSection.vue` +30/−1｜`resource-model-adapter` +5/−2｜`phase-fields` +2/−2｜`factorySource` +3/0｜`rowOverridesSource` +4/0｜内联包 +1/−1 |
| 提交信息修正 | 来源单行主题；落地补正文：**C822→C823**、角色块合并、admission 重冻结 405/405/0、包/runtime/selftest 重算、读数 815/1255/482/426 |

> 起点 `e8a49552` 距来源基点 `acbaffcd` 有两个**绯雪**提交（`50eeeb34` → `e8a49552`，404→**405 资源**、C822 归绯雪），因此本批的冲突面比「零冲突」批大：**唯一需要改号的是 K1 的 C822**。

---

## 2. 冲突与合并口径（逐文件）

| 文件 | 冲突 | 处理 |
|---|---|---|
| `_scripts/resource-model-admission.json` | UU（内容冲突） | **取主库（405 口径）后从合并后数据重算**：`node _scripts/resource-model-runtime-verify.mjs --admission --write` ⇒ **405 / 405 / 0**，sha256 `236aba303081ef84e1a7b9f4f0e9e140db93fea90278e2dc457b355c33fb3f09`（328,810 B）。来源侧是 404 口径，不可直落 |
| `ui-v2/build/resourceModelPackagesData.js` | UU（内容冲突） | **取主库后重生成**：`node ui-v2/build/resourceModelPackages.js --write` ⇒ `bytes=956603 changed=true`（字节数不变，单行内容随 `seq`/admission 视图变） |
| `_scripts/test-engine.mjs` | **文本自动合并、语义重号** | 主库已有 `add("C822", 绯雪寒意…)`；K1 块也写 `C822`。落地把 **K1 块整体改号 C823**（`let c822/n822` → `c823/n823`、`add("C822"…)` → `add("C823"…)`，K1 注释里的「⑨」编号不变），**断言体一字未改**。末行 815 项、编号 C821→C822→C823 连续 |
| `data/机制-状态.js` | 无（自动合并） | 按角色块天然分离：**弗洛洛**块（K1：`seq.乐声` 声明、①②`seqPush.type`、⑤⑥/两条 J-130 `seqClear`、新增 ⑦ `seqConvert`）与 **绯雪**块（主库 405：`hyFull`/`jhBlocked`/居合架势）无交叉行；逐块 grep 复核 `hyFull`、`jhBlocked`、`居合架势` 与 `seq: { 乐声: …}` 同时在场 |
| `鸣潮伤害模拟器.html` | 无 | 与来源提交**逐字节相同**（`git diff 1ac6d9d9 -- 鸣潮伤害模拟器.html` 空）：`_seqOf`（types/front/back/at/has）、`_seqInit(def,res)`、`_seqPush{type}`、`_seqConvert`、`steps` 接线、`seedAxis` 重铺、结果 `seq` 只读视图 |
| `_scripts/schema-check.mjs` / `phase-fields.mjs` / `resource-model-adapter.mjs` | 无 | 原样落地：S5 K1 契约（`types`/`unknown`/`count` 三条硬错误 + `seqPush.type`/`seqConvert` 枚举校验）、`SEQ_API` +5 成员、`STEPS` 加 `seqConvert`、面外原语清单加 `seqConvert`、`_consumeArm` 证据行号 **11869→11927**（html +58 行）。C743「锚点唯一/注入顺序」本轮 **PASS**，证明行号与合并后 html 相符 |
| `_memory/WORKLOG.md` | 本批**不在** cherry-pick 内 | 来源提交不含 WORKLOG 改动 ⇒ 无 WORKLOG 冲突；集成行由本报告收尾提交追加（见 §9） |
| 生成件与计数 | — | `runtime verify` / `selftest` / `ui` 计数**无需改号**：主库已是 405，K1 新增 0 资源；三臂重跑实测 405/405/0（不是「跳过」） |

---

## 3. K1 原语（本批进主库的最小通用面）

> 规格全文与原文对照见来源报告 `_work/dmg-queue-k1-pilot.md` §1/§2。要点：

| 面 | 内容 |
|---|---|
| 声明 | `DATA_STATES.<角色>.seq.<名单>.{ max, types, unknown, count }`：`types`=牌型枚举（≥2、不重复）、`unknown`=牌型未知占位、`count`=配对计数资源（须数字资源，且 `max` 与该资源 `max` 同值，S5 硬错误） |
| 规则动作 | `seqPush{ list, type }`（右进；超 `max` ⇒ **左移一格**，最左被移除）；`seqConvert{ list, to }`（**新 op**，整队改写牌型）；`seqClear[名单]`（既有） |
| 表达式读法 | `seq.<名单>`：`n`/`max`/`pairs`/`codes`/`count(x)` + **`types`/`front`/`back`/`at(i)`/`has(t)`**；短名同步带新成员 |
| 结果视图 | `result.seq[角色][名单] = { max, types, unknown, entries }`，**只含声明了 `types` 的队列** ⇒ 釉瑚等老 `seq` 用户结果里没有该字段（C823 ⑨ 守「形状隔离」） |
| 账目同步口径 | 枚数账 `res.乐声`（不变）＋ 牌型账 `seq.乐声`（新增）由**同一批规则同拍写**：gain↔seqPush 同条、clear↔seqClear 同条、轴行初值 `fllLs`↔`seedAxis` 重铺。C823 逐项守「两条账恒等」 |

---

## 4. 试点：弗洛洛【乐声】（弦/管/彩）

| 原文（`_scripts/_appfeng-cache/1608.json`） | 落点 |
|---|---|
| 「【乐声】上限6枚」 | `seq.乐声.max = 6` + `res.乐声.max = 6`（S5 强制同值） |
| 「普攻第3段、亡与死的乐章命中目标时，可获取1枚【乐声·弦乐】」 | 规则 ①（`a03`/`a21`）`gain + seqPush{type:"弦乐"}` |
| 「共鸣技能稍纵即逝的梦呓、永不消逝的梦呓命中目标时…【乐声·管乐】」 | 规则 ②（`e01`/`e11`）`gain + seqPush{type:"管乐"}` |
| 「达上限时…所有【乐声】将左移1格，最左侧…将被移除」 | `_seqPush` 的 FIFO 溢出（枚数由 `res.max` 夹 ⇒ 恒等） |
| 「处于【定音】状态时，无法获取【乐声】」 | 规则 ①② 的 `if:"!res.定音"`（两账同门） |
| mingzuo[2] C3「施放谱曲终末期间，所有【乐声】将依次转化为【乐声·彩乐】」 | **新增规则 ⑦**（`a11` + `chainMin:3`）`seqConvert{to:"彩乐"}`（只改牌型、不改倍率） |
| 「结束指挥状态时，清除所有【乐声】」 | 三条出口（谢幕 `r1` / 切回 `fieldEnter` / 24 秒到期）`clear + seqClear` 同拍 |

**初始牌型不猜**：原文没给开场 6 枚的构成 ⇒ 队列初值 = 6 张 `?`（`unknown` 占位），界面照实显示 `?`。轴行填 0（`fllLs:0`）⇒ 队列同拍清空（C823 ③）。

**为什么 0 数字漂移**：`res.乐声` 的唯一读者是它自己的 `max` 夹取与定音门；`seq` 是**只读视图**，全库没有任何乘区读者。证据：`baseline-run` 1255/1255、`fingerprint` 4253 行差异 **0**、`vs-archive` 差异 **0**、`admission` 数字不变；C823 与 C821/C822（绯雪）同轮全绿。

---

## 5. 界面入口（UI）

| 项 | 位置 | 说明 |
|---|---|---|
| 入口 | 轮次表 → 某一行 → **行检查器 → 资源流转**（`ResourceFlowSection`，`data-resource-flow` 区块内） | **只在当前行角色是弗洛洛**（该角色声明了 `types`）时出现 |
| 显示 | 区块内「**牌型队列（轴末终态）· 乐声 n/6**」段（`data-queue-flow` / `data-queue-scope="end"` / `data-queue`） | 每张牌一格（`data-queue-cell`）；`?` = 牌型未知（虚线框 + 「其中 N 张牌型未知」，`data-unknown`） |
| 输入 | **无（只读）** | 队列不进 `resourceStateOverrides` 覆盖面；初始**枚数**仍用既有轴行「乐声」（`fllLs`），牌型一律从 `?` 起 |
| 联动 | 改轴 → 重算 → 随 `result.seq` 刷新 | 口径 = **轴末终态**（引擎只给终态；逐行快照见 §10-3） |
| 老界面 | 没有 K1 队列的角色/队友 | 整段**不渲染**（`queueView.test.js` 反向守） |

`ui-v2` 新增 4 条测试（478→**482**）：① `selectQueueFlow` 纯选择器（最左=最早、`?` 未知、摘要/计数/空）；② `getRowSettings` 原样带出 `result.seq`（无 K1 队列 ⇒ `null`）；③ `ResourceFlowSection` 真的渲染（SSR 断言 `data-queue-flow`/`data-queue-n`/标题逐字，队友不渲染）；④ 界面读数与引擎读数同源（不在界面二次推导）。

---

## 6. 指定检查与九闸（本批实测末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/test-engine.mjs` | **全部通过 (815 项)**，C823 九条子断言全绿（含 ⑨ 形状隔离与逐字节还原） |
| `node _scripts/baseline-run.mjs` | **1255/1255 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等 ✓｜闸1c 144 张/棘轮 140｜闸2 19/19｜exit 0（**未重锁**） |
| `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71 / S4 1）｜结论：结构契约通过 |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **426**｜逐位一致 426｜**差异 0**｜准入 supported **405/405** |
| `… --default-vs-explicit-off` | 轴 426｜**差异 0**｜默认臂 compiled=1/effective=1｜关闭臂 compiled=1/effective=0 |
| `… --admission --check` | **CHECK PASS** resources=405 supported=405 blocked=0，sha256 `236aba30…fb3f09`（`--write` 同值） |
| `node _scripts/resource-model-runtime-selftest.mjs` | classes=7 **passed=7** failed=0 axes=265｜包与结果逐字节还原 |
| `cd ui-v2 && npm test` | **tests 482 / pass 482 / fail 0**（duration 30.5 s） |
| `node _scripts/agent-text-lint.mjs --json` | **PASS** errors=0 warnings=0 failedChecks=0 |
| `node _scripts/doc-code-drift-check.mjs --json` | 检查 **11** 份文档｜违规 **0** |
| `node _scripts/check-paths.mjs --json` | 扫描 **352** 个代码文件｜违规 **0** 处 |
| `git -c core.whitespace=cr-at-eol diff --check` | exit **0**（无输出） |

**九闸**（`--final --metrics --tag dmg-queue-k1-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json`，18:19:35 起，耗时 150.7 s）：

```
[PASS] fingerprint          4253 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1255/1255 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          815 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 72（S3 71 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 150.7s
```

明细与 `summary.json`/`metrics.json`：`_work\verify\dmg-queue-k1-integration\`。**按派单未跑受限档**（`test-engine@sandbox` 固定 SKIP）；**跳过 ≠ 通过**，如实登记。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2; npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,259,543 B**（4,259.54 kB / gzip 846.01 kB） |
| SHA-256 | `9ccb4eab2328f38c5368c7f8ccacf7dfb23142a34f7a01dc7a3e11fd1b3dc3bc` |
| SW 版本 | `CACHE_VERSION = '9ccb4eab2328'`（= dist SHA 前 12 位，构建期自动跟随） |
| 8787 本机 | `http://127.0.0.1:8787/` → **HTTP 200** / 4,259,543 B / SHA 同上 / **byteEqual=true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **HTTP 200** / 4,259,543 B / SHA 同上 / **byteEqual=true** |
| 服务 | PID **15220** `node server/serve.mjs --port 8787`（服务 `ui-v2/dist`，每次请求读文件 ⇒ **无需重启**） |

> 说明：`server/serve.mjs` 按「单文件成品」设计，**任何非 `/api/` 路径都返回同一个 `index.html`**（`sw.js`/`manifest.webmanifest` 亦然）⇒ 页面会提示「PWA 注册失败，网页仍可正常使用」。属**既有服务端设计**（本批未改 `serve.mjs`），不影响页面功能与 8787 的字节核验。
>
> 浏览器实测（右栏浏览器面板打开 `http://127.0.0.1:8787/`）：标题「鸣潮伤害模拟器 · UI v2」、`#app` 已渲染、方案列表（含 `01弗洛洛`「01弗坎洛」）与总伤害（5,612,6xx）可见、无白屏。

**字节差两因数分解**（真跑两次构建，不是估算）：以「只把 `data/机制-状态.js` 退回 `e8a49552`」重建 ⇒ dist **4,258,303 B**；
- **UI/引擎手写源**（`resourceFlow.js` +40、`ResourceFlowSection.vue` +30/−1、`factorySource` +3、`rowOverridesSource` +4）：4,254,148 → 4,258,303 = **+4,155 B**
- **`data/` 内联**（+47/−12 行，序列化时注释不进包）：4,258,303 → 4,259,543 = **+1,240 B**
- 相加 **+5,395 B** = 实测总差，无交互项。还原后重build，dist SHA 与首建**逐位相同**；`data/机制-状态.js` 还原后 sha256 `ea0df6e9…` 与 A/B 前一致，工作树复归干净。

---

## 8. 工作树与提交

**提交（显式路径，禁 `git add -A`，不推送）**

```
# ① 实现（cherry-pick 落地）
git cherry-pick -x 1ac6d9d9 → dbb5855d   14 文件 +700/−67
  _scripts/phase-fields.mjs
  _scripts/resource-model-adapter.mjs
  _scripts/resource-model-admission.json
  _scripts/schema-check.mjs
  _scripts/test-engine.mjs
  _work/dmg-queue-k1-pilot.md          ← 来源侧报告（随 cherry-pick 入库）
  data/机制-状态.js
  ui-v2/build/factorySource.js
  ui-v2/build/resourceModelPackagesData.js
  ui-v2/build/rowOverridesSource.js
  ui-v2/src/rotation/ResourceFlowSection.vue
  ui-v2/src/rotation/resourceFlow.js
  ui-v2/tests/queueView.test.js
  鸣潮伤害模拟器.html

# ② 收尾（本报告 + WORKLOG 集成行）→ 6eb0a6d3
  _work/dmg-queue-k1-integration.md
  _memory/WORKLOG.md
```

（`_work/` 在 `.gitignore` 内 ⇒ 本报告用 `git add -f -- _work/dmg-queue-k1-integration.md` 显式路径入库；WORKLOG 按 ACTIVE-SIZE 限额把 `dmg-r5-form-c` lane 行压缩为指针，腾出空间后 **29,852 B < 30,720 B**，lint PASS。）

**留在工作区未提交（按派单）**：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 在 `.gitignore` 内，**不提交**。提交后 `git status --short` 只剩上述 4 项。

---

## 9. 待裁 / 未建（如实，逐条给依据）

| # | 项 | 现状 | 待裁点 |
|---|---|---|---|
| 1 | 「最左侧【乐声·弦乐】、【乐声·管乐】将被移除」的字面约束 | 实现为**通用 FIFO**：最左是哪张就移哪张（含 `?`、含 C3 之后的彩乐） | 字面读法要求「跳过彩乐、只移弦/管」，原文没写这种选择性 ⇒ 默认 FIFO，请拍板 |
| 2 | 变音符「下一枚获得变彩乐」 | **未接** | 需要 1 条 pending 牌型标记 ⇒ **新增 1 资源（准入 406）**，本批按「不扩面」不做 |
| 3 | 逐行队列快照 | 界面读的是**轴末终态**（`result.seq`） | 要进 `resourceStateLedger`（`seqBefore/seqAfter`），属界面契约扩展 |
| 4 | 「每枚演奏 4 秒」节拍 | **不建**（W-01：它决定强化攻击 `a33/a34/a35` 的**可得性**，由玩家在轴里选技能表达） | 自动按队列推技能需轴级输入 + 节拍推进，属引擎大改 |
| 5 | C3「依次」的逐枚节拍 | 整队**一次性**改写 | 「依次」若指每 4 秒转一张，需要 §9-4 的节拍 |
| 6 | 队列与计数资源的**运行时不变式** | 靠同一批规则同拍写两条账 + schema 静态配对；C823 与 6 张弗洛洛卡实测终态一致 | 可加「每事件后 `res.乐声 === entries.length`」断言（O(1)/事件），能防未来只 gain 不 push |
| 7 | 西格莉卡【符文】扩展 | **未接**（仍只计枚数） | K1 已有落点：`types:["期望","答问"]`；「不同的」需补一个「取不在队列里的牌型」原语 |
| 8 | 卜灵【卦象】扩展 | **未接**（只计枚数） | `types:["艮","震"]` + 组合判定可用既有 `seq.count(x) >= 2` |
| 9 | `seqShift`（显式左移 N 张） | **未实现** | FIFO 溢出已覆盖乐声；等第二个真实用例再补，避免空 API |

---

## 10. 下一批建议

1. **K1 扩展点二选一**：① 变音符（`乐声彩Next` pending flag，+1 资源 ⇒ 406，同时把「下一枚变彩乐」写进准入）；② 逐行队列快照（`resourceStateLedger` 带 `seqBefore/seqAfter`，界面可看每一步的牌型变化）。
2. **补一个组合原语**：`seq.防.different`（西格莉卡「额外获取一枚**不同的**符文」）——这是 K1 目前唯一缺的判定种类，落地后西格莉卡/卜灵两条线可一起做。
3. 若继续资源批：优先**有乘区读者**的角色资源（本批与 R4/R5 连续多批「无读者 ⇒ 0 漂移」，鉴别力仍靠 C823 这类形状/账目断言，需开始给「真动数字」的资源补基准卡）。
4. 长期：把「枚数账 vs 队列账」的运行时不变式做成常驻检查（§9-6），避免未来某条规则只 `gain` 不 `seqPush`。

---

## 11. 复现命令

```powershell
cd C:\002START\鸣潮伤害模拟器2
node _scripts\test-engine.mjs                                             # 815 项
node _scripts\baseline-run.mjs                                            # 1255/1255
node _scripts\schema-check.mjs                                            # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                            # 426 轴 0 差
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off  # 426 / 0
node _scripts\resource-model-runtime-verify.mjs --admission --check        # 405/405/0
node _scripts\resource-model-runtime-selftest.mjs                         # 7/7/265
cd ui-v2; npm test                                                        # 482/482
cd ..; node _scripts\agent-text-lint.mjs --json
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json
git -c core.whitespace=cr-at-eol diff --check
node _scripts\verify-all.mjs --final --metrics --tag dmg-queue-k1-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
cd ui-v2; npm run build                                                   # dist 4,259,543 B
```

---

## 12. 补记（18:27）：终态复跑、收尾提交号与 8787 二次核验

| 项 | 值 |
|---|---|
| 收尾提交 | **`6eb0a6d3`**　`docs(dmg-queue-k1-integration): K1 队列原语试点集成验收报告与 WORKLOG 登记`（2 文件 +248/−1） |
| 终态九闸 | 报告与 WORKLOG 入库后**再跑一次**（18:25:03 起，160.8 s）⇒ **9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1**（fingerprint 4253 行差异 0｜vs-archive 差异 0｜baseline 1255/1255｜test-engine 815｜schema H=0/W=72｜audit ⑥0/⑦0｜role-branches 真分支 0｜phase-fields 踩点 0｜domtest 9/9） |
| 日志 | `_work\verify\dmg-queue-k1-integration\`（本轮覆盖为**终态**树；旧一轮 18:19:35 读数已在 §6 留档） |
| 8787 二次核验 | `127.0.0.1:8787` 与 `10.114.48.130:8787` 均 **200 / 4,259,543 B / SHA `9ccb4eab…3c3bc` / byteEqual=true**（终态 dist，与首建 SHA 逐位相同） |
| 文档闸（终态） | `agent-text-lint` **PASS** errors=0 warnings=0｜`doc-code-drift` 11 份 / 0 违规｜`check-paths` 352 文件 / 0 违规｜`diff --check` exit 0 |
| 工作树 | 提交后 `git status --short` 仅 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 四项长期未跟踪；`ui-v2/dist/` 未提交 |

**结论不变**：K1 队列原语试点已进主库（`dbb5855d`），资源数 405 不变、0 数字漂移、不重锁 baseline、指纹不变；九闸 9/0/0；8787 双地址逐字节等于终态 dist；**未推送**。