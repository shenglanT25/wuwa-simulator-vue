# R5 形态段位收尾批 · 集成验收报告（`dmg-r5-form-followup-integration`）

> 派单：数字助理 2026-12-12 19:44（「把 R5 形态段位收尾批合入主库，完成验收、构建并更新 8787」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。来源克隆：`C:\002START\ww-parallel\lane-dmg-r5-form-c`（分支 `parallel/dmg-r5-form-followup`）。
> 依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、`机制交流/113-新测试编写规范.md`、`ww-change-acceptance` 技能、来源报告 `C:\002START\ww-parallel\lane-dmg-r5-form-c\_work\dmg-r5-form-followup.md`、上一批集成报告 `_work/dmg-r5-readers-integration.md`。

---

## 0. 结论先行

### 0.1 一句话

来源 `c91f2078` 已 cherry-pick 为主库 **`0eeb6f21`**（**6 处冲突**：断言块**不新增 C 号**、`C818/C820` 就地扩容；`admission.json` 与内联包取主库后**从合并后数据重算**；`runtime-verify` / `selftest` / `ui-v2` 测试三处计数按合并后数据从 405/404 口径重算为 **412**）；`data/机制-状态.js` 按角色块**自动合并**、逐块 JSON 深比对通过。资源 **411 → 412（+1）**、准入 **412/412/0**；`test-engine` **821**（项数不变）、`baseline-run` **1255/1255**、`ui-v2` **482**、runtime **426 轴 0 差**；本批**全部新资源无乘区读者** ⇒ **0 数字漂移、不重锁、指纹不变**；**九闸 9/0/0**；dist **4,288,510 B**／SHA-256 `09465fe1…647d`／SW `09465fe19514`；8787 双地址 200 且逐字节等于 dist。未推送。

### 0.2 机器读数（起点 `e9c88997` → 本批末）

| 维度 | 起点 | 本批 | 差额 | 出处 |
|---|---:|---:|---:|---|
| 准入资源（`--admission --check`） | 411 / 411 / 0 | **412 / 412 / 0** | **+1** | `_scripts/resource-model-admission.json`（**334,832 B**；sha256 `db060206…0efef5`；旧 `5d259f51…`） |
| 角色模型包（角色包 / 资源） | 60 / 411 | **60 / 412** | 0 / **+1** | `node ui-v2/build/resourceModelPackages.js --write`（**975,585 B**，旧 972,287，`changed=true`） |
| `DATA_STATES` 角色块规则 | 850 | **852** | **+2** | 脚本实数（千咲 ⑱⑲；秧秧·玄翎那条就地升级，条数不变） |
| `DATA_STATES` `res` 键（角色块） | 381 | **382** | **+1** | 千咲【电锯模式】 |
| 技能库（`DATA_SKILLS_DB`） | 1,353 | **1,354** | **+1** | 千咲 `s31`【命弦·掠行（移动·无伤害）】 |
| 轴行字段（`DATA_AXIS_FIELDS.*.fields`） | 205 | **206** | **+1** | 千咲【电锯模式】（`qxSaw`） |
| 千咲 `initFromAxis` | 3 条（`锯环残响`） | **4 条** | **+1…见 §2.4** | 补 `qxHeat`/`qxMx`/`qxSaw`（上一批只登记轴行未写映射表） |
| `test-engine` | 821 | **821** | **0** | 末行「全部通过 (821 项)」——**就地扩容不改项数** |
| `baseline-run` | 1255/1255 | **1255/1255** | 0 | 汇总行（权威 144 / 未核 0 / exempt 1）；**未重锁任何卡** |
| `resource-model-runtime-verify` | 426 轴 0 差 | **426 轴 0 差** | 0 | 末行 supported **412/412** |
| `--default-vs-explicit-off` | 426 / 0 差 | **426 / 0 差** | 0 | compiled=1/effective=1 vs 1/0 |
| `resource-model-runtime-selftest` | 7/7/265 | **7/7/265** | 0 | `classes=7 passed=7 failed=0 axes=265` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 |
| `ui-v2` 测试 | 482/482 | **482/482** | 0 | `cd ui-v2 && npm test`（只改资源计数，不新增用例） |
| 指纹（`fingerprint`） | 4253 行 | **4253 行 / 差异 0** | 0 | `[PASS] fingerprint` |
| `data/机制-状态.js` | 1,525,092 B | **1,534,594 B** | **+9,502 B** | 16,555 行（CRLF **16,554** / bare-LF 0）/ UTF-8 无 BOM / sha256 `d758de6e…1eaaf` |
| `dist/index.html` | 4,281,253 B | **4,288,510 B** | **+7,257 B** | 见 §6 的两因数分解 |

---

## 1. 现场与提交映射

| 项 | 值 |
|---|---|
| 主库起点 HEAD | **`e9c88997`**（`docs(dmg-r5-readers-integration): 报告补记…`；工作区除 4 个长期未跟踪项外干净） |
| 来源 | `C:\002START\ww-parallel\lane-dmg-r5-form-c`，提交 **`c91f2078`**（基于 **`acbaffcd`**，该提交是主库历史里的祖先） |
| 取对象方式 | `git fetch --no-tags "C:\002START\ww-parallel\lane-dmg-r5-form-c" parallel/dmg-r5-form-followup:refs/tmp/r5fu`（本地路径 fetch；`cat-file -t` = commit；`merge-base` = `acbaffcd`） |
| cherry-pick | `git cherry-pick -x c91f2078` ⇒ **6 文件 UU**（`_memory/WORKLOG.md`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-runtime-selftest.mjs`、`_scripts/resource-model-runtime-verify.mjs`、`_scripts/test-engine.mjs`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/tests/resourceModelRuntime.test.js`）；`data/机制-状态.js` 与 `data/角色-技能.js` **自动合并** |
| 落地提交 | **`0eeb6f21`**　`feat(res): R5 收尾批——贯珠追加段独立tag / 千咲掠行+电锯模式 / 釉瑚飞白待裁` |
| 提交范围 | `git show --stat` = **9 文件 +562 / −152**（其中 `_work/dmg-r5-form-followup.md` 为新文件 222 行） |
| 逐文件 diff | `data/机制-状态.js` +154/−27｜`data/角色-技能.js` +1/−1｜`test-engine` +151/−47｜`admission.json` +83/−49｜`runtime-verify` +9/−5｜`selftest` +4/−4｜`ui test` +10/−10｜内联包 +1/−1｜来源报告 +222 |
| 来源侧报告 | 来源 `c91f2078` **含** `_work/dmg-r5-form-followup.md`，随 cherry-pick 一并入库 |
| 提交信息 | 保留来源主题与正文三段（①②③），正文补记本批集成口径（不新增 C 号、角色块合并、准入重算 412、读数），并保留 `(cherry picked from commit c91f2078…)` |
| WORKLOG | 来源侧对 WORKLOG 的改动**不随实现提交落地**（`git checkout HEAD -- _memory/WORKLOG.md`），改由本报告收尾提交按「主库历史＋来源 lane 行＋集成行」并集写入（口径见 §8） |

> 起点 `e9c88997` 距来源基点 `acbaffcd` 有 10 个提交（`74bd98e6` R5 数值读者 410→**411** + C827–C829、两份文档补记等），所以本批不是「零冲突」：需要重算的是 **404/405 → 412** 这一整套计数。**C 号无需顺延**——主库自 `acbaffcd` 起从未改动 `C818/C820` 这两块，来源的「就地扩容」直接落位。

---

## 2. 冲突与合并口径（逐文件）

| 文件 | 冲突 | 处理 |
|---|---|---|
| `data/机制-状态.js` | 无（自动合并） | **按角色块天然分离**：来源改 秧秧·玄翎 / 千咲；主库改 洛瑟菈 / 陆·赫斯 / 卡提希娅（读者批）、安可 / 爱弥斯 / 守岸人（R4 收尾）、弗洛洛（K1）、绯雪（寒意）。落地后逐块 **JSON 深比对**（脚本见 §11-①）：`千咲` / `秧秧·玄翎` 与来源 `c91f2078` **完全相等**；`洛瑟菈`/`陆·赫斯`/`卡提希娅`/`安可`/`爱弥斯`/`守岸人`/`弗洛洛`/`绯雪` **与主库 `HEAD` 完全相等**；61 块中变化集合**恰为那两个**。文件 16,555 行 / CRLF 16,554 / 无 BOM（编码与行尾未变） |
| `data/角色-技能.js` | 无（自动合并） | 落地与来源 `c91f2078` 的 `DATA_SKILLS_DB` 载荷**逐字符相同**（1,035,012 B；技能 1,354 条）；`s31` 在位（`mult 0` / `hits [0]` / `noBuff` / `castTypes` 缺省） |
| `_scripts/test-engine.mjs` | **5 处计数冲突**（`pilotsOk` / `n743` / `add("C743"…)` / C744 注释③④ / `kindsOk`） | **断言体零改写**：来源在 lane 侧就是 `C818/C820` **就地扩容**，主库这两块自 `acbaffcd` 未动 ⇒ 整块无冲突直落。5 处计数冲突按合并后数据重算为 **412**，并把主库历史链（`dmg-r4-followup：405→410`、`dmg-r5-readers：410→411`）与来源行（`dmg-r5-form-followup：411→412`）**并集保留**；C744 的准入构成式尾部接「dmg-r5-form-followup 合入起 412」 |
| `_scripts/resource-model-admission.json` | UU（内容冲突） | **先重生成内联包**（`node ui-v2/build/resourceModelPackages.js --write` ⇒ 975,585 B）——该脚本从 `ui-v2/build/resourceModelPackagesData.js` 读 `RESOURCE_MODEL_PACKAGE_TEXT`，包不先刷会把旧 411 包判成 4 条 blocked（旧规则下标错位）——再 `node _scripts/resource-model-runtime-verify.mjs --admission --write` ⇒ **412 / 412 / 0**，sha256 `db060206633a2ecc8391f823a7c1b2ccd2024bd113b88222a568e401d01e0ef5`（334,832 B） |
| `ui-v2/build/resourceModelPackagesData.js` | UU（内容冲突） | 取主库后从合并后 `data/` 重生成：`changed=true bytes=975585`（sha256 `af76031a…427ef`） |
| `_scripts/resource-model-runtime-verify.mjs` | UU（`ADMISSION_POLICY`） | 保留主库历史注释（…`dmg-r5-form-c` 404、`feixue-hy-gain` 405、`dmg-r4-followup` 410、`dmg-r5-readers` 411）后接本批行，值改 **`{ total: 412, supported: 412, blocked: 0 }`** |
| `_scripts/resource-model-runtime-selftest.mjs` | UU（3 处） | 首屏注释计数改 **412/412** 并补本批 1 条构成；`assertGreen(..., expectedSupported = 411)` ⇒ **412**；`restored-subset` 非目标角色期望 `411` ⇒ **412** |
| `ui-v2/tests/resourceModelRuntime.test.js` | UU（5 处） | 全部按 **412** 落地并保留可核对构成式：首屏「…dmg-r5-readers 合入起 411；dmg-r5-form-followup 合入起 412」；两处 `reduce(...pilots.length)` 与 `fp.packages/counts` 构成长句尾部接「+ dmg-r5-form-followup 千咲电锯模式 1」；`adm.total` 注释改「dmg-r5-form-c：393 + 11；dmg-feixue-hy-gain：404 + 1；dmg-r4-followup：405 + 5；dmg-r5-readers：410 + 1；dmg-r5-form-followup：411 + 1」 |
| `_memory/WORKLOG.md` | UU（3 处） | 实现提交**不带 WORKLOG**（还原为主库 HEAD）；收尾提交按派单口径并集写入：保留主库历史行 + 来源 lane 行 + 本批集成行（§8） |

---

## 3. C818 / C820 就地扩容（本批**不新增 C 号**）

| C 号 | 主库扩容前 | 本批扩容后（与来源断言体逐字一致） |
|---|---|---|
| **C818** 秧秧·玄翎贯珠C2 | 「进战/恢复意识·+苍翎2·ICD重置·普攻移除·**z52未接**·无读者·反向」 | 「…·**z52追加独立tag·不含0链**…」：③`if` 门（无贯珠不追加）④C2 `a01` 两击、tag=`秧秧·玄翎C2·玄翎之影·贯珠(a01)`、多段 `times:3` 仍 **1 发**、0 链 **1 击**、显式 0 层 2 击（t=0 进战重新给层）、`e01` 一链那发 `tag=null`（与 C2 **同 code 同伤害 17,370.167376980855** ⇒ 靠 tag 拆账）⑤反向：摘 `enter`⇒0 层/1 击、摘 `revive`⇒0、摘普攻 `take`⇒1、**摘 `append`⇒1 击**（还原 2 击）⑥逐字节还原 |
| **C820** 千咲电锯热力/命弦本流 | 「重置·击败+100·按秒qxMxPerSec·**掠行消耗未接**·无读者·反向」 | 「…·**电锯模式**·**重置前提**·**模式内不获得**·**掠行扣50/25**…」：③电锯热力 `{"afterHitNoMode":0,"afterHit":100,"zeroMult":0}`（**不在模式内不重置**）④电锯模式 `{"e11":1,"e12":1,"exit":0,"noE01":0}`⑤命弦本流 r21 重置 100 / 击败 100 / 按秒 9 / **模式内不获得 0**⑥掠行 `s31` 扣 `{"c0":50,"c5":75,"c4":50,"empty":0}`（C5 降 50% ⇒ 25；池空不透支）⑧反向：摘 电锯热力 `set`⇒0、摘 r21 重置⇒0、摘 按秒 `gain`⇒0、摘 进入⇒0、摘 掠行 `take`⇒100，均逐位还原 |

> 顺带：`BLANK` 白名单（`castTypes` 留空）**8 → 9**（`s31`），`withCast` 覆盖数不变。

---

## 4. 本批进主库的机制（口径与落点）

> 原文逐字引文、三个词（施放者/受益者/阈值）的边界、未接项与不可观测项见来源报告（已随批入库为 `_work/dmg-r5-form-followup.md` §1–§5）；本节只记**主库落点**与「为什么不动数字」。

### 4.1 秧秧·玄翎 C2【贯珠】337.98% 追加段（`1610.json` mingzuo[1] C2）

| 面 | 落点（主库 `data/机制-状态.js`） |
|---|---|
| 规则 | `DATA_STATES['秧秧·玄翎'].rules` 末条由「`hit/pre` 只扣层」升级为「`hit/after` + `chainMin:2` + `if:"res.贯珠 > 0"` → `take all` → `append { skill:"z52", times:1, tag:"秧秧·玄翎C2·玄翎之影·贯珠({code})" }`」 |
| 技能 code | **不新增**：复用技能库既有 `z52`（337.98% / 重击 / 湮灭）。原文两处**倍率与伤害类型逐字相同**，差别只在归属条款 ⇒ 用 `append.tag`（`hits[].chainHit.tag`）在账本里拆账 |
| 顺序 | `if` 在 `_steps` 之前求值（读扣前层数）；`take` 扣层；`append` 在 `after` 桶追加 ⇒ 同一规则内「先判有、再扣、再打」 |
| 不写 `oncePerAction` | `append` 按**事件**处理（一条轴行 = 一个事件，实测 `times:3` 仍只 1 发）；写了会与资源模型侧 `ConsumerDef` 对不上 ⇒ 准入矩阵 fail-closed |
| 0 链 / 无层数 | `chainMin:2` + `if` 双门；**W-01：没有贯珠时普攻照打、伤害照算**（不吞技能） |
| 为什么不动 baseline 数字 | 她的 13 条 rotation **全部 chain 0/1**（贯珠 `init = chain>=2?1:0` ⇒ 0 层 ⇒ `if` 不成立）；3 张 `case` 是 `e12`/`z51`/`变1`，都不在 `when.skills` 名单 ⇒ 卡级 0 漂移 |

### 4.2 千咲【命弦·掠行】消耗 + 【电锯模式】形态位（`1508.json` skill[1]/skill[2] + mingzuo[4] C5）

| 面 | 落点 |
|---|---|
| 非伤害技能行 | `data/角色-技能.js` 千咲 `s31`【命弦·掠行（移动·无伤害）】：`mult 0` / `hits [0]` / `noBuff` / **`castTypes` 刻意缺省**（由「短按闪避」触发，不冒充 普攻/重击/共鸣技能，避免被别人的「施放类型」规则误吃）。写法与景燃 `s21` 同族，库里 `mult 0` 承载行已有 110 条先例 |
| 消耗规则 | 千咲 ⑲：`on:"hit"/phase:"pre"/when{skill:"s31"}` → `take:{ 命弦本流: "min(chain >= 5 ? 25 : 50, res.命弦本流)" }`。`min(…,res)` = 池空不透支（引擎 `_set` **只夹上限、不夹下限**；同族写法见【热压弹】/【符文】） |
| 形态位 | **新增资源** `res.电锯模式`（`max 1 / init 0`；轴行 `qxSaw`）：进入 = `e11`/`e12`（齿轨轮回，`phase:"after"` = 「施放后」）、退出 = `r21`（锯环·终结，同时把 `命弦本流` 重置 100、`qxMxLast` 归位） |
| 形态位的读者**只有资源账** | ①【命弦·本流】按秒获得的两条规则都加 `!(res.电锯模式 > 0)`（原文「处于电锯模式时，【命弦·本流】条替换为【电锯热力】条」）；②【电锯热力】重置加前提 `res.电锯模式 > 0`（原文「**处于电锯模式时**…可重置」）。**两条都不是乘区读者** ⇒ 逐击伤害一位不动 |
| 未建（登记） | 「电锯热力衰减 → 熄火 → 退出模式」「锯环残响熄火快速衰减」「掠行后一定时间内不随时间获得」（三个数原文都没给）；「不处于电锯模式且 >10 才可掠行」按 **W-01 不建吞技能门** |
| UI | **无新增界面入口**：`qxSaw` 是轴行「电锯模式」下拉/输入（0 = 未进入 / 1 = 处于），填 1 表示「起手已在电锯模式」；结果仍从既有伤害列与「资源异常」诊断面板读 |

### 4.3 千咲 `initFromAxis` 缺陷修复（轴行填 0 此前形同没填）

上一批（`dmg-r5-form-c`）只登记了轴行（`DATA_AXIS_FIELDS` / `DATA_APPROX`），**没写 `initFromAxis`**；而 `Mech.seedAxis` 只认 `st.def.initFromAxis` ⇒ 轴行 `qxHeat`/`qxMx` 填 0 **不生效**（资源仍按 `init` 满值起跑）。本批补 `initFromAxis: { 电锯热力:"qxHeat", 命弦本流:"qxMx", 电锯模式:"qxSaw" }`（与既有 `锯环残响:"jh"` 并存，共 4 条）。

- **口径说明（与派单措辞的差异）**：派单写「轴行 0 映射修复」；源报告口径是「缺 3 条映射、补上后轴行填 0 生效」。落地后千咲 `initFromAxis` = **4 条**（原 1 + 新增 3），来源报告写的是 0→3（它把 `锯环残响` 算在更早批次）。两条口径不矛盾，本节按实际条数登记。
- **可观测影响**：C820 ② 的「显式 0」臂与「起手模式 1」臂现在真读到轴行值（`{"afterHitNoMode":0}`、`{"e11":1}`），改前这两条读不到。

### 4.4 釉瑚【飞白】额外共振值伤害 —— 留待裁（证据链完整，未接）

| 证据 | 内容 |
|---|---|
| 原文（`1106.json` skill[2]「诗中物」） | 「·飞白：每种【吉兆】都拥有时。对命中的敌人造成额外共振值伤害。」——**只写效果，不写数值、不写段数、不写是否算 HP 伤害** |
| 原始数据 | appfeng 原始 JSON **没有**「共振度/共振值/削韧」数值字段；唯一相关是 `tag[2]` 的文字（连数字都没有） |
| 引擎现状 | 偏谐槽是**归一化近似**（`DATA_HARM_GAUGE.gain = 1.4`，由实测轴反推）⇒ 没有逐技能「共振值伤害」入口 |
| 结论 | 接它要**新原语 + 一个可核的数**，两者缺一不接（「未知不编」）；`res.飞白` 的 `note` 保留该登记，本报告升级为显式待裁项（§9-A） |

---

## 5. 数字归因：**0 漂移**

| 检查 | 证据 |
|---|---|
| `baseline-run` | **1255/1255 通过**｜权威(verified) 漂移 **0**｜未核(pending) 漂移 **0**｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等 ✓｜闸1c 144 张（人工 4 + 自动升格 140）｜闸2 **19/19**｜退出码 0 |
| 指纹 | `[PASS] fingerprint 4253 行 / 差异 0`；`--vs-archive` 用 **`fp-archive-dmg-r5-readers.json`**（派单指定）⇒ **差异 0** |
| 为什么 0 漂移 | 唯一新资源 `电锯模式` 的读者是**资源账**（命弦本流按秒 / 电锯热力重置），不是乘区读者；`s31` 是**新 code**（任何既有轴都不可能引用）；秧秧·玄翎的追加段被 `chainMin:2 + if` 双门挡住（全部既有轴 chain ≤ 1 且无 `a01~a14/a11~a14` 命中组合） |
| 为什么**不重锁、不新建指纹档** | 派单口径与来源报告同：**只有会动数字才需重锁 + 新建档**；本批 0 变动 ⇒ 条件不成立。旧档 `fp-archive-dmg-r5-readers.json` 继续作为 `--vs-archive` 基准（对本批差异 0） |
| **鉴别力缺口（113 §7，必须点名）** | baseline/指纹**看不见**这两条行为：库里**没有**一条 `秧秧·玄翎@C2+` 且打苍/羽剑式的输出轴（来源报告 §3.2 已提醒）⇒ 追加段只由 **C818** 与引擎级实测守住；千咲的三条资源同样只由 **C820** 守住。要不要补 `秧秧·玄翎.guanzhu@c2` 输出轴（会把 426 → 427 并需重生成基线/准入/指纹档）**请 Wu 拍板**（§9-G） |

---

## 6. 指定检查（逐条实测末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/test-engine.mjs` | **全部通过 (821 项)**（末行原文）｜C818/C820 就地扩容后**项数不变**；C827–C829 等主库新块全绿 |
| `node _scripts/baseline-run.mjs` | **1255/1255 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓｜闸1b ✓｜闸1c 144/140｜闸2 19/19｜退出码 0 |
| `node _scripts/schema-check.mjs` | S0/S0b/S1/S2 **H0 W0**；S3 **H0 W71**；S4 **H0 W1** ⇒ **H=0 / W=72**｜「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **426**｜与 legacy 逐位一致 **426**｜**差异 0**｜准入 supported **412/412** |
| `… --default-vs-explicit-off` | 轴 426｜**差异 0**｜默认臂 `compiled=1/effective=1`｜关闭臂 `compiled=1/effective=0` |
| `… --admission --check` | **CHECK PASS** resources=412 supported=412 blocked=0，sha256 `db060206…0efef5`（`--write` 同值） |
| `node _scripts/resource-model-runtime-selftest.mjs` | classes=7 **passed=7** failed=0 axes=265｜七项改坏必红（如 `first-red: 写点 达妮娅.entropyUntil#set4 opens.gate 与引擎规则不一致`）｜包与结果逐字节还原 |
| `cd ui-v2 && npm test` | **tests 482 / pass 482 / fail 0**（duration 38.1 s） |
| `node _scripts/agent-text-lint.mjs --json` | **PASS** errors=0 warnings=0 failedChecks=0（passedChecks 29；`_memory/WORKLOG.md` **30,248 B ≤ 30,720 B**） |
| `node _scripts/doc-code-drift-check.mjs --json` | 检查 **11** 份文档｜违规 **0** |
| `node _scripts/check-paths.mjs --json` | 扫描 **352** 个代码文件｜违规 **0** 处 |
| `git -c core.whitespace=cr-at-eol diff --check` | exit **0**（无输出） |

> 另跑 `node _scripts/resource-model-compile.mjs --no-write` 佐证模型面：`PASS 角色包 64（角色 60）resources=419 windows=82 errors=0 violations=0 reconcile=ok(0)`。

---

## 7. 九闸

**轮次 1（实现提交 `0eeb6f21` 之后）**：tag `dmg-r5-form-followup-integration-r1`

```
═══ verify-all · dmg-r5-form-followup-integration-r1 · 2026-12-12 19:54:59 ═══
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
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 169.8s
```

`--vs-archive` 用 `_scripts/fingerprint/archive/fp-archive-dmg-r5-readers.json`（派单指定）。**按派单未跑受限档**（`test-engine@sandbox` 固定 SKIP）；**跳过 ≠ 通过**，如实登记。终态轮次（报告与 WORKLOG 入库后）见 §12。

---

## 8. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2; npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,288,510 B**（4,288.51 kB / gzip 851.72 kB） |
| SHA-256 | `09465fe195141400c9db2b084fbd9f8805d9ef5c4d370c9dd8035552bd30647d` |
| SW 版本 | `CACHE_VERSION = '09465fe19514'`（= dist SHA 前 12 位，构建期自动跟随；`ui-v2/dist/sw.js`） |
| 8787 本机 | `http://127.0.0.1:8787/` → **HTTP 200** / 4,288,510 B / SHA 同上 / **byteEqual=true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **HTTP 200** / 4,288,510 B / SHA 同上 / **byteEqual=true** |
| 服务 | PID **15220** `node server/serve.mjs --port 8787`（监听 `0.0.0.0:8787`，服务 `ui-v2/dist`，每次请求读文件 ⇒ **无需重启**；构建后两地址即返回新字节） |

**字节差两因数分解**（真跑三次构建，不是估算）：

| 臂 | `data/`（机制-状态 + 角色-技能） | 内联包 `resourceModelPackagesData.js` | dist 字节 |
|---|---|---|---:|
| B2 两者都退回主库 `0eeb6f21^`（= `e9c88997`） | 旧 | 旧（972,287） | **4,281,253 B**（＝**与合入前 dist 逐位相同**，SHA `8859b7f3…b4946`） |
| B1 只把内联包退回 | 新 | 旧 | 4,285,591 B（SHA `73b90aa9…af762`） |
| A 终态 | 新（1,534,594 + 1,035,012） | 新（975,585） | **4,288,510 B** |

- **UI/引擎手写源 = 0 B**（B2 与合入前 dist 逐位相同 ⇒ 本批没改任何进产物的 UI 源；`git show --stat` 也确认无 `ui-v2/src`/`index.html` 改动）
- **内联包 +2,919 B**（A − B1：972,287 → 975,585 的序列化结果）
- **`data/` +4,338 B**（B1 − B2：原始 +10,183 B；构建期压缩会剥大段中文注释与空白，故不是线性）
- 相加 **+7,257 B** = 实测总差（4,288,510 − 4,281,253），**无交互项**。三臂测完把两类文件 `git checkout 0eeb6f21 --` 还原后重 build，dist SHA 与首建**逐位相同**，工作树复归干净（§10）

---

## 9. 待裁 / 未建（如实登记）

| # | 项 | 现状 | 需要什么才能接 |
|---|---|---|---|
| A | **釉瑚【飞白】额外共振值伤害** | 只登记（组合位在，数值通路未建） | ① 一个「逐技能 harmAdd」原语；② 一个可核的数（官方或 pending-video 逐帧）。**两者缺一不接** |
| B | 釉瑚【双关】额外治疗 | 未建 | 治疗通路目前只有白芷 `healExtra`，需要「治疗量 = f(资源)」的通用写口 |
| C | 千咲【电锯热力】衰减 → 熄火 → 退出模式 | 未建（形态位的**另一侧**） | 衰减速率 +「一定时间」两个数（原文未给） |
| D | 千咲【锯环残响】熄火状态下的快速衰减 | 未建 | 同上（速率未给） |
| E | 命弦·掠行「一定时间内无法随时间持续获得【命弦·本流】」 | 未建 | 「一定时间」的时长（原文未给）；有了它可在按秒规则加 `if: t > res.lxUntil` |
| F | 掠行「不处于电锯模式且【命弦·本流】>10 才可施放」 | **W-01 不建门**（照原样） | 若 Wu 要「吞技能」口径（与现行 W-01 相反），需另批统一裁决 |
| G | 秧秧·玄翎 C2 追加段的**卡级/轴级回归** | **缺**（§5 鉴别力缺口） | 拍板是否新增 `秧秧·玄翎.guanzhu@c2` 输出轴；新增会动 baseline/准入/指纹档计数（426 → 427） |
| H | `s31` 的 `castTypes` | 留空（已进 `BLANK` 白名单，8 → 9） | 若后续拿到「命弦·掠行算闪避动作」的原文/官方分类，再补 |

---

## 10. 工作树与提交

**提交（显式路径，禁 `git add -A`，不推送）**

```
# ① 实现（cherry-pick 落地）→ 0eeb6f21   9 文件 +562/−152
  _scripts/resource-model-admission.json          （重算 412/412/0）
  _scripts/resource-model-runtime-selftest.mjs    （412）
  _scripts/resource-model-runtime-verify.mjs      （ADMISSION_POLICY 412）
  _scripts/test-engine.mjs                        （C818/C820 就地扩容 + 计数 412）
  _work/dmg-r5-form-followup.md                   （来源报告）
  data/机制-状态.js                                （贯珠追加段 / 电锯模式 / 掠行消耗 / initFromAxis）
  data/角色-技能.js                                （千咲 s31）
  ui-v2/build/resourceModelPackagesData.js        （重生成 975,585 B）
  ui-v2/tests/resourceModelRuntime.test.js        （412）

# ② 收尾（本报告 + WORKLOG 集成行）→ 见 §12
  _work/dmg-r5-form-followup-integration.md   （`_work/` 在 .gitignore 内 ⇒ `git add -f` 显式路径）
  _memory/WORKLOG.md
```

**留在工作区未提交（按派单）**：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 在 `.gitignore` 内，**不提交**。

---

## 11. 复现命令

```powershell
cd C:\002START\鸣潮伤害模拟器2
node _scripts\test-engine.mjs                                             # 821 项
node _scripts\baseline-run.mjs                                            # 1255/1255
node _scripts\schema-check.mjs                                            # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                            # 426 轴 0 差 / 412
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off  # 426 / 0
node _scripts\resource-model-runtime-verify.mjs --admission --check        # 412/412/0
node _scripts\resource-model-runtime-selftest.mjs                         # 7/7/265
cd ui-v2; npm test                                                        # 482/482
cd ..; node _scripts\agent-text-lint.mjs --json
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json
git -c core.whitespace=cr-at-eol diff --check
node _scripts\verify-all.mjs --final --metrics --tag dmg-r5-form-followup-integration --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-r5-readers.json --json
cd ui-v2; npm run build                                                   # dist 4,288,510 B
```

**本报告用到的核对脚本**（都在 `.jxai/tmp/r5fu/`，只读、不改生产件）

1. 角色块深比对：`vm` 载入 `e9c88997` / `c91f2078` / 落地三份 `data/机制-状态.js`，逐角色 `JSON.stringify` 比对 ⇒ 落地与来源：`千咲 / 秧秧·玄翎` 全等；落地与主库：`洛瑟菈 / 陆·赫斯 / 卡提希娅 / 安可 / 爱弥斯 / 守岸人 / 弗洛洛 / 绯雪` 全等；差异角色集合恰为那两个。
2. 计数：`DATA_STATES` 角色块 `rules` 850→852、`res` 键 381→382、`DATA_AXIS_FIELDS.*.fields` 205→206、技能库 1,353→1,354。
3. 字节两因数分解：见 §8 三臂构建（B2/B1/A），三次都用 `npm run build`，A 臂 SHA 与首建逐位相同。

---

## 12. 补记（收尾提交后追加）

| 项 | 值 |
|---|---|
| 实现提交 | **`0eeb6f21`**（cherry-pick 落地，9 文件 +562/−152） |
| 收尾提交 | **`f4cc5350`**　`docs(dmg-r5-form-followup-integration): R5 形态段位收尾批集成验收报告与 WORKLOG 登记`（2 文件 +311/−13） |
| 终态九闸（轮次 1，实现提交后 19:54:59，169.8 s，tag `…-r1`） | 9 项：**9 通过 / 0 失败 / 0 跳过｜skipLedger 1**（fingerprint 4253 行差异 0｜vs-archive 差异 0｜baseline 1255/1255｜test-engine **821**｜schema H=0/W=72｜audit ⑥0/⑦0｜role-branches 真分支 0｜phase-fields 踩点 0｜domtest 9/9） |
| 终态九闸（轮次 2，**报告与 WORKLOG 入库后** 20:01:14，152.6 s，tag `dmg-r5-form-followup-integration`） | 同上九行读数**逐行一致**：9 项：**9 通过 / 0 失败 / 0 跳过｜skipLedger 1**；日志 `_work\verify\dmg-r5-form-followup-integration\`（本轮覆盖为**终态**树，轮次 1 读数已在本节留档） |
| 8787 二次核验 | `127.0.0.1:8787` 与 `10.114.48.130:8787` 均 **200 / 4,288,510 B / SHA `09465fe1…647d` / byteEqual=true**（终态 dist，与首建 SHA 逐位相同） |
| docs 闸（终态） | `agent-text-lint` **PASS** errors=0 warnings=0（passedChecks 29；WORKLOG 30,715 B ≤ 30,720 B）｜`doc-code-drift` 11 份 / 0 违规｜`check-paths` 352 文件 / 0 违规｜`diff --check` exit 0 |
| 工作树 | 提交后 `git status --short` 仅 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 四项长期未跟踪；`ui-v2/dist/` 未提交 |
| 推送 | **未推送**（按派单） |

### 12.1 下一批建议

1. **给「只由 C 号守住」的两条行为补基准卡**：秧秧·玄翎 C2【贯珠】追加段与千咲【电锯模式】在本库**没有任何基准卡命中**（前者无 C2+ 贯珠轴、后者 `qxSaw` 全默认 0），鉴别力只落在 `C818/C820`。建议各补一张能表达行为的卡——秧秧·玄翎用「`guanzhu@c2` 输出轴（`a01` 起手带贯珠）」钉「1 击 vs 2 击 + tag」，千咲用「`qxSaw=1` + `e11` 起手」钉「模式内命弦本流不获得」，各配「摘 `append` / 摘 `!(电锯模式>0)` ⇒ 数字回退」的反向。**新增轴会让 426 → 427 并需重生成基线/准入/指纹档，须先拍板**（§9-G）。
2. **千咲形态位的另一半（衰减/熄火）缺的是「数」不是「形」**：`电锯热力` 衰减速率、`锯环残响` 熄火快速衰减、掠行后「一定时间」三处原文都没给数 ⇒ 建议按 W-43 的口径**一次性向 Wu 提请三个数**（或按 pending-video 逐帧反推），拿到后本批的形态位即可闭环。
3. **`s31` 这类「非伤害技能行」正在变成一族**（景燃 `s21`、千咲 `s31`、白芷 `c01`、延1/谐1）：建议把「`mult 0` 承载行」的登记与 `BLANK` 白名单汇成一处规范条目（113 或 119 草案），避免每批各自登记。
4. **釉瑚两条数值通路（飞白额外共振值 / 双关额外治疗）需要新原语而非新数据**：前者要「逐技能 harmAdd」，后者要「治疗量 = f(资源)」的通用写口。两者任一落地都会动数字（按 113 §3 走逐行归因 + 重锁），建议合并成一个「原语批」排期。
5. **队列原语第二扩展点仍未做**（承前两批建议）：K1 只有牌型队列，缺「多批独立计时」与 `seq.different`——守岸人坍缩核「并批」近似与西格莉卡「额外获取一枚**不同**的符文」都指着它。


**结论**：R5 形态段位收尾批已进主库（`0eeb6f21`），资源 **411 → 412**、本批 **0 数字漂移（不重锁、指纹不变）**；`821/1255/482`；426 轴 0 差、默认=显式关闭 426/0、准入 412/412/0、selftest 7/7/265；九闸 **9/0/0**；8787 双地址逐字节等于终态 dist；**未推送**。
