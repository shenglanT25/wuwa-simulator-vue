---
name: ww-change-acceptance
displayName: 鸣潮模拟器·改后验收与审计
description: 鸣潮伤害模拟器（C:\002START\鸣潮伤害模拟器2）任何改动的收尾标准动作：跑 test-engine.mjs（项数以最后一行「全部通过（N 项）」实测为准，含基线断言 C5）与 audit-duplicates.mjs（7 段）、基线不符时用拆分法自证、判断哪些审计条目是真问题哪些是启发式误报、文档/MEMORY 同步、备份快照与 git 提交。用户说「改完了跑一下测试」「验收一下」「基线对不上」「这轮能不能提交」「帮我提交 vNNN」「audit 报错了怎么读」「①③④ 那几条是不是双算」「serve.py 保存的源数据对不对」时用这个技能。
---

# 改后验收与审计

## 0. 验收的定义

一个改动"通过验收"= 下面 6 件事**全部成立**，不是"测试不红"就算完：

1. **结构审计**：`audit-duplicates.mjs` 的 ⑥ 段为 0、⑦ 段只留白名单条目，①~⑤ 与上一次输出相比**没有新增**（①③④ 常年非空，见 §3，别当新 bug）。
2. **全量测试**：`test-engine.mjs` 全绿——**项数以最后一行「全部通过（N 项）」实测为准，不预设固定数字**（加减测试不用回来改技能）。
3. **基线**（含在 ② 里，不是独立一步）：C5 两条断言 PASS；不 PASS 时差额能被逐条解释成"修正"。
4. **文档与记忆同步**：改动落在 23/22/24/14/16、AGENTS.md、MEMORY.md、WORKLOG.md 该落的地方。
5. **备份**：`_backup\vNNN-*.html` + `LATEST.html` 指向它；改过 `data\` 的话另有 `_backup\data历史\*.bak-vNNN-pre`。
6. **提交**：`git add -A` + `git commit -m "vNNN: 说明"`，提交信息能让人看懂改了什么、数字为什么变。

> **收尾到此为止（2026-11-21 v434.2 · 用户决定，不要再确认一次）**：**收尾只做到「验收全绿 + git 提交」为止；zip 打包与手机版重建已停用**（电脑版 UI 还没稳定，手机版是否适合用 html 传播等电脑版稳定后再评估）。`_scripts\pack.mjs` 文件保留、逻辑没改，但它**不是验收步骤**：不要跑它、不要重建 `_export\` 手机版、也不要为「要不要打包」回头问用户。

### 数字口径（技能里出现的所有具体数字都是快照，不是权威）

| 技能里写的 | 快照 | 权威来源（要核就核这里） |
|---|---|---|
| 测试项数：**不写死**，跑一遍看最后一行「全部通过（N 项）」 | —— | `node _scripts\test-engine.mjs` 的实测输出（`print()` 里 `report.checks.length`） |
| 基线 今折守 1,190,900 ／ 赞菲光 2,334,779（v367 折枝武器/莫宁/琳奈修正后重定；旧 1,205,425（v361）、1,228,397 / 2,336,010、1,293,924 / 2,429,079 均作废） | v367（2026-11-15 实测） | `_scripts\test-engine.mjs` 的 `BASELINE` 常量；`_memory\MEMORY.md` 一.dt（逐命中行归因）；`AGENTS.md` 进度表的「基线（测试 C5）」行 |
| audit 7 段、①②③④⑤⑥⑦ 各段常态条数 | v357（2026-11-08 实测） | `_scripts\audit-duplicates.mjs` 当前输出（段结构由脚本里的 `rep` 字段决定） |
| `node` = `C:\Program Files\nodejs\node.exe`，实测 v26.13.0；git = `C:\002START\_tools\Git\cmd\git.exe`；python = `D:\2.pyexe\python.exe` | 2026-11-08 | 当场 `(Get-Command node).Source` / `Test-Path` 确认，别照抄 |

## 1. 验收就两条命令，第三条是条件动作

```powershell
# ① 结构审计（不跑引擎，几秒，先跑：便宜且能挡住一半问题）
node _scripts\audit-duplicates.mjs

# ② 全量测试（20~40 秒，基线也在这一步）
node _scripts\test-engine.mjs ; echo EXIT=$LASTEXITCODE
```

为什么先跑 ①：结构问题（死引用、`zone` 拼错、双份）会让 ② 的数字莫名其妙地不涨或涨错，先排除它，② 的失败才有意义。

**基线不是独立一步。** `BASELINE` 常量（当前 `plan_jin: 1190900` / `plan_zanfei: 2334779`）由 `test-engine.mjs` 里 C5 的断言逐个核对（`for (const [id, want] of Object.entries(BASELINE)) add("C5", ...)`），跑 ② 就已经验完，输出里能直接看到 `PASS C5 KPI plan_jin = 1190900`。所以流程里**没有"第三步跑基线"**这种命令；真正的第三步是条件动作：

> **③ 只在 ② 的 C5 报基线不符时才做**：拆分法 / 定向探针自证（§2）。C5 两条都 PASS 就跳过，别为了"稳一下"再多跑一遍。

**`_scripts\回归探针.mjs` 不是检查脚本，别拿它当验收步骤。** 它只有一句 `export async function boot(file = "鸣潮伤害模拟器.html")`（约 96 行、无 main、无 `console.log`），直接 `node _scripts\回归探针.mjs` 会**静默 exit 0、零输出**——看着像"通过"，实际什么也没验。它是给 `test-engine.mjs` / `audit-duplicates.mjs` / 你自己的临时脚本 `import { boot }` 用的库。需要定向检查就另写一个脚本（§2 b），不要跑它本体。

`node` 在 `C:\Program Files\nodejs\node.exe`（PATH 里有裸 `node`）。测试跑不通先怀疑环境（§7），不是代码。

### 1.5 DOM 级第四件套（v438 复活、v439 入库，改 UI / 改 `DATA_FILES` 就跑）

```powershell
node _vendor\domtest\run-all.mjs        # 9 支一套约 10 秒；静态对账一红立刻停
```

它管的是桩里看不见的东西：**数据清单四处对账**（磁盘 / `_manifest.js` / html `<script src>` / 引擎 `DATA_FILES`）、装载无异常、曲线**真的画了几个点且逐点 == `LAST_RES.cumSeries`**、改一格只等 rAF 帧 KPI 当场变、改回逐位还原、三个弹窗入口、带档重启与原样写回。**v439 又加了 ⑧ 序列化护栏**（登记的表必须真被加载；造「登记了但全局缺失」的模拟 → 必须抛错，smoke 16 → 19 项）。

- 它是**常驻**的，不能拿「脚本已改好」代替「跑通了」——收尾要交 `RESULT: PASS` 原文（D164）。
- ⚠ jsdom 有两条固有失真（`file://` 的 `localStorage`、`<template>` 解析出的元素不初始化内联 `onclick`），**别把 jsdom 的失败直接写成页面缺陷**，先与真浏览器同状态对拍（D163）。
- **v439 起这套代码本身在版本控制里**（`.gitignore` 只放行 `_vendor/domtest/`）——以前 0 文件入库、机器一坏就全没（D170）。

## 2. 基线变了怎么自证（最重要的一节）

项目纪律：**KPI 变动必须解释，不能默默改 `BASELINE`**。判定"修正"还是"回归"，用这三种手段，从便宜到贵：

**a) 拆分法（首选，几分钟）**
把你这次加的每一条效果单独移除，看数字回不回到旧值：
- 移除全部新 buff → 回到旧基线 ⇒ 差额＝新增效果，金额可逐项归因（v224 就是这么拆出 `+52,456 / +23,600 / +4,513` 的）。
- 移除后仍不到旧值 ⇒ 说明还有别的路径（`echoBonus` / `preloadBuffs` / 乘区顺序）被动过，继续拆。

**b) 定向探针**：只跑受影响的技能，看单刀差异，而不是看总伤。
```js
// 写到 .jxai\tmp\probe-xxx.mjs（.jxai/ 已 gitignore），用 node 跑
import { boot } from "file:///C:/002START/鸣潮伤害模拟器2/_scripts/回归探针.mjs";
const { run, errs } = await boot();          // boot("候选.html") 可跑候选文件，不动原件
const o = JSON.parse(run(`(function(){
  ensureChar('zan');
  var cfg = ECHO_CONFIG['zan'] = ECHO_CONFIG['zan'] || {};
  function one(chain){ cfg.chain = chain; var r = runSimulation([{t:1,chr:'zan',skill:'z13',mult:null,times:1,res:40,note:''}]);
    return Math.round(r.hits.filter(function(h){return h.sid==='z13';})[0].dmg); }
  return JSON.stringify({ c5: one(5), c6: one(6) });
})()`));
console.log(errs, o);   // 例：5链→6链 ×1.9x 附近才叫修对
```

**c) 历史对照**：翻 `MEMORY.md` 的 `一.*` 节里的"历史数量级"（v355 1,361,450 / 2,692,615、v163 1,225,406 / 1,420,258 等），确认新数字落在合理区间，而不是差一个量级。

**判定标准**：
- 差额能逐条说清来源，且每条都有原文依据 → **修正**，写进 MEMORY 的"为什么数字变了"。
- 差额来自"某个效果算了两次/没算/串给了别人" → **修正**（v356 的 −67,526 / −263,536 就是去双算）。
- 差额来自代码路径被改坏、数据写错 → **回归**，回滚再改。

## 3. `audit-duplicates.mjs` 的 7 段怎么读

**判据不是"空不空"，而是「与上一次输出的差异」。** 只有 ⑥ 必须恒为 0、⑦ 只允许白名单；①③④ 是启发式的撞值/命名噪声，**设计上就常年非空**（v357 实测条数见下表），每次验收只要确认"没新增"即可，别逐条重核，更别把它们当 bug 去删——删了会掉伤害。

| 段 | 查什么 | v357 实测（2026-11-08） | 合格判据 | 出现**新**条目怎么办 |
|---|---|---|---|---|
| ① 静态 BUFFS vs 武器 `wp:*` | 同角色 + 同乘区 + 同值 | **3 条**：`zan_bp` / `qing_bp` / `da_bp` ↔ `wp:*:top:atk`（都 atk 0.12） | 常态非空，只看新增 | 先按下方「①③④ 为什么常年不空」判断，多半又是撞值 |
| ② 静态套装 buff（`fromSet:yinshi/xgxhz`） | 隐世回光 / 星构寻辉曾被写成静态副本 | 无 | **必须为 0** | 静态副本必须删，改由 `sd.heal` 动态生成 `set_yin_atk_*` |
| ③ `chr:"*"` 自身型套装 buff | 会不会加给没穿这套的角色（串队） | **17 条**（全是 `chr:"*" + fromSet` 套装条目） | 常态非空、**永远不会空**（设计如此） | 只需确认 `chr:"*"` + `fromSet` + 没有 `team/forChr/scope` 三个字段之一 |
| ④ 同角色 id 前缀成对 | 同一链被写成两份（`lbk_`/`reb_` 这类） | **4 组**：`*\|p2`、`*\|p5a`、`*\|p5b`、`*\|p5c` | 常态非空，只看新增 | key 以 `*\|` 开头 → 整组跳过（套装同名尾巴，见下） |
| ⑤ 同角色同链多条 | 同一条链有多个条目 | 数十条 | 一律人工看语义 | 大多合法（不同技能/不同乘区），逐条对原文；对不上的才是真问题 |
| ⑥ zone 未被引擎处理 | 乘区名拼错 → 静默不生效 | 无 | **必须为 0（唯一硬指标）** | 改成引擎认的词（`defIgnore` → `def` 是踩过的典型） |
| ⑦ `onlySkills`/`skills` 引用不存在的 code | 死 buff，从来没生效 | **1 条**：`qs_c6_heavy` | 仅白名单内条目 | 按 `mingzuo` 原文映射到真实 code；映射不到才进白名单并记 23 文档 |

### ①③④ 为什么常年不空（照着这三条判断，省掉一轮白核）

- **① 撞值误报**：`wp:<chr>:top:atk` 是**武器自带**的顶层属性（武器攻击%），`zan_bp`/`qing_bp`/`da_bp` 是**角色突破**的常驻「攻击+12%」。两个不同来源、本就该各算一次，只是数值恰好都是 `atk 0.12`；审计只比 `chr|zone|value` 三元组，于是撞在一起。所以这三条**永远在**，删掉任何一条都会少算一次攻击%。
- **③ 设计如此，且被运行时挡住了**：套装效果统一写成 `chr:"*" + fromSet`（2 件套 `cjyd_p2`/`ylhc_p2`、3 件套 `mlhy_p3a/b`、其余 5 件套 `onEffect` 条目，共 17 条）。真正防串队的是 `Engine.Damage.hit` 里那段自身型套装判断——`b.fromSet && b.chr === "*" && !b.team && !b.forChr && b.scope !== "team" && b.scope !== "onfield"` 时要求 `ECHO_CONFIG[当前角色].set === b.fromSet` 才继续（v356 加的，此前「此间永驻之光 5 件套」会加到没穿这套的赞妮/菲比身上）。条目保留是设计如此，**这个段位永远不可能空**，别把 17 条当 17 个 bug。
- **④ 命名撞尾**：审计用 `/^([a-z]+)_(.+)$/` 剥掉 id 前缀，套装 id `<套>_p5a` 剥完只剩 `p5a`，于是 `cjyd_p5a / clqz_p5a / xlls_p5a / …` 全被归进同一个 `*|p5a` 组。这一段本意是查「同一角色被写成 `lbk_` / `reb_` 两份」，对 `chr:"*"` 的套装条目没有意义 → **看 ④ 先看 key 是不是 `*|` 开头，是就整组跳过**。

引擎认的 `zone` 词表（审计第⑥段用的就是这张）：
`atk dmg elem skill hpPct utility defPct defMult deep gndeep effectdeep effect elemdeep def fixAtk skilldeep vuln crit cdm res fixDmg mult multType multAdd final harm er effCap`

**已知例外白名单（不要当 bug 修）**：

| 条目 | 为什么留着 |
|---|---|
| 秋水 `qs_c6_heavy` | 数据里没有「重击」技能，无法映射；等补技能数据（C163 白名单） |
| `cjyd_p2` / `ylhc_p2` | `cjyd` 不在 `DATA_ECHOES`（`echoBonus` 不认这个 id）；`ylhc` 是共鸣效率，不进伤害 |
| 丹瑾 C5 `ch__5_elem_81` + `dj_c5_low` | 基础 +15% 与「生命<60% 再 +15%」两条，后者是 `needFlag`，不是重复 |
| 桃祈 C6 `tq_c6_na` / `tq_c6_hv` | 分别普攻 / 重击，不是重复 |
| 布兰特 C6 `blt_c6_mult` / `blt_c6_ignite` | 分别只给空中攻击 / 只给 a11 |
| 弗洛洛 C1 `mu_12/mu_13`、相里要 C5 `mu_18/mu_19` | 不同技能，不是重复 |

发现**新**的双算/死引用 → 先修，再把它加进 `机制交流\24-去双算与死引用审计.md` 的类别表和复核记录，并加测试守住。只修眼前一条是违规的（用户明确要求"发现一个 → 全库扫同类"）。

> 想彻底消掉 ①②③④ 的噪声，需要改审计脚本本身（①排除 `*_bp` 与 `top:atk` 组合、③④ 跳过 `chr:"*"`）。那是改代码，要单独走一遍本技能的验收，**不要顺手在验收时改脚本**。

## 4. 文档与 MEMORY 要不要同步

| 改了什么 | 必须更新 |
|---|---|
| 任何机制实现/修正 | `机制交流\23-未完成核查-*.md` 状态 + 测试号；`24-…审计.md` 复核记录加一行 |
| 共鸣链 | `机制交流\22-全角色链审核表.md` 对应行 |
| 新增 state/函数/字段 | `机制交流\14-机制实现总览.md`、`20-函数与字段索引.md` |
| 改了数据口径 / 基线数字 | `_memory\MEMORY.md` 追加一节：基线（含是否变化）+ 变化原因 + 测试号 + 备份名 |
| 版本推进 | `AGENTS.md`「最新进度」+「已知待办」+ 版本号 |
| 每个任务 | `_memory\WORKLOG.md` 认领行 → 已完成 + 一句结果 |
| 只是测试/文档、HTML 未变 | 记录里写明"HTML 与 vNNN 同哈希"，别让人以为代码改了 |

规矩：**追加不覆盖**（MEMORY/WORKLOG 是台账）；数字变了必须写原因；近似/未验证要写"近似/未验证"，不许写"已完成"。
**跟用户汇报机制或提问时，一律按 `机制交流\术语约定.md` 的中文说法**，不直接甩英文字段名（要提字段就同时给中文叫法，如「属性伤害加深（`elemdeep`）」）。
**汇报/提问里提到的项目文件一律写完整绝对路径**（如 `C:\002START\鸣潮伤害模拟器2\机制交流\23-未完成核查-v356.md`）——相对路径会被界面按默认工作区解析，点了必报「路径不存在」。

## 5. 备份与提交

**版本号**：取 `AGENTS.md` 进度表与 `_backup` 里最新 `vNNN-*.html` 的较大者 +1。

```powershell
# 备份主文件（vNNN = 新版本号）
Copy-Item "鸣潮伤害模拟器.html" "_backup\vNNN-<短说明>.html"
Copy-Item "_backup\vNNN-<短说明>.html" "_backup\LATEST.html"     # LATEST 必须是副本，不是改名
# 改过 data\ 的话，改之前应已有 _backup\data历史\<文件>.bak-vNNN-pre（没有就补一份当前状态）
```

**提交**（git 在本机是便携版、没进 PATH，脚本里一律写全路径）：

```powershell
& "C:\002START\_tools\Git\cmd\git.exe" status --short
& "C:\002START\_tools\Git\cmd\git.exe" add -A
& "C:\002START\_tools\Git\cmd\git.exe" commit -m "vNNN: 一句话说明（含基线是否变化的原因）"
```

- 本地 `status/add/commit/log/diff` 在命令沙箱里能正常跑；**远程 `fetch/pull/push` 在沙箱内必失败**（受限令牌硬限制，与权限档无关）→ 用 `git_sync` 工具。
- 提交前确认 `.gitignore` 生效：`_backup/`、`_work/`、`_vendor/`、`伤害视频/`、`_tmp/`、`_shots/`、`.jxai/` 不入库（`_scripts\_appfeng-cache\` **故意入库**，是机制原文权威；`技能草稿\` 也入库，是技能源文件）。
- 提交信息格式 `vNNN: 说明`；数字有变动时把原因写进 commit 正文（例如 "去双算：删隐世静态副本 −67,526"）。
- 只想看改了哪些文件而还没准备提交：`git status --short` + `git diff --stat`，别 `reset --hard`（会丢别的会话的工作）。
- **`git commit` 之后收尾就完成了**：**不跑 `node _scripts\pack.mjs`、不重建 `_export\` 手机版**（2026-11-21 用户决定停用：电脑版 UI 未稳定，手机传播形态待评估）。根目录那些 `鸣潮伤害计算器-*.zip` 是停用前的历史派生产物：`.gitignore` 继续忽略、不入库、**不需要为它们补做验收、也不需要擅自删**（要删先问用户）。

## 6. serve.py 源数据写回（改数据的一条合法路径）

页面里「保存源数据」不是只改内存——它 POST 到本地服务直接写 `data\*.js` 并自动备份。要用它：

```powershell
python serve.py            # 默认 http://127.0.0.1:8777/ ；可 `python serve.py 9000`
```
- python 用项目指定的 `D:\2.pyexe\python.exe`（`python` 不是 `python3`）；PATH 里没有就写全路径。
- 只有 `data\` 下**已存在**的 `.js` 允许写；内容前 400 字符必须含 `window.`；写前自动备份到 `_backup\data历史\<文件名>.<时间戳>.bak`。
- 用 `file://` 直接打开 HTML 也能跑，但保存会退回"下载文件"——看着像保存成功、实际没落盘，是历史 bug 的根源（`saveSrcEdit` 曾经只改内存）。
- **写完必须**：`git status --short` 看 `data\` 哪些文件变了 → 跑 `test-engine.mjs` → 基线对得上才提交。UI 保存路径绕过你写的代码，最容易把 `DATA_SKILL_BRANCH` 之类全局丢掉（历史坑：整文件重写必须保留该文件定义的所有 `window.DATA_*`）。
- ★ **v439 起这条坑有机器闸了（D169）**：`serializeDataFile()` 遇到「`DATA_FILES` 登记了、但页面上没有对应全局」→ **抛错拒写**（改前是 `if (v === undefined) continue;` **静默跳过** → 一次「保存」就把整张表写成只剩注释头的空壳，且不报错；受害者实测 = `角色-官方面板.js`，65 角色 / 90 级 → **51 字符**）。所以：**判「某张表有没有登记」只能结构化认键定义行**（`^\s{6}"xxx.js":`），别对 `DATA_FILES` 整段做裸 `indexOf`（注释一点名就假红，v439 的 C400 就是这么红的）；**新加可保存的表 = 加载与登记两头一起加**，只读表（生成物 / 含函数或注释密集，如 `效应-倍率.js`／`声骸-推荐.js`／`角色-官方面板.js`）**两头都不留**。三处会拦你：`schema-check` S5（登记未加载 = 硬错误）、`_vendor\domtest\check-data-list.mjs` ⑤（同口径）、`test-engine` C451/C452（带「摘掉护栏就能写出空壳」的反向自证）。
- 端口被占：换端口，别 kill 别人的进程（可能是另一个会话）。

## 7. 环境坑（这个项目专属）

| 坑 | 现象 | 处理 |
|---|---|---|
| **命令跑在 Low 完整性令牌下**（历史，2026-11-08 已修） | 曾经 `run_command` 报 `创建私有临时目录失败: mkdir C:\Users\...\Temp\jx-sbx-*: Access denied`，`Set-Content`/`mkdir` 全 Access denied，整条命令通道不可用 | **现在命令通道完全正常（node / git / PowerShell 都能跑），不要据此拒绝干活或申请升级。** 只有症状复发（关键词「创建私有临时目录失败 jx-sbx」）时才处理：让用户用**管理员** PowerShell 跑<br>`icacls "$env:LOCALAPPDATA\Temp" /setintegritylevel "(OI|CI)L"`<br>——注意 PowerShell **不展开 `%LOCALAPPDATA%`**，必须写 `$env:LOCALAPPDATA` 或绝对路径；括号要带引号。`C:\002START` 本身写不进时同理跑 `icacls "C:\002START" /setintegritylevel "(OI|CI)L"`。低 IL 进程自己提不了权（`Start-Process -Verb RunAs` 静默 exit=1），必须用户手工执行 |
| **PowerShell 5.1 跑无 BOM 的 .ps1** | 中文乱码（按 GBK 解析 UTF-8 源码） | ①脚本纯 ASCII；②落盘后转 BOM：`$c=[IO.File]::ReadAllText('<脚本>'); [IO.File]::WriteAllText('<脚本>',$c,(New-Object Text.UTF8Encoding $true))`；③改用 `run_python` 提交脚本，不落 `.ps1` |
| **git 未进 PATH** | 裸 `git` 报"不是内部或外部命令" | 全路径 `C:\002START\_tools\Git\cmd\git.exe`；要裸 `git` 得用户自己写 `HKCU\Environment` 并重启产品（助手写不进注册表） |
| **路径差一个字 / 写死绝对路径** | 目录曾叫 `鸣朝伤害模拟器2`（朝），**2026-11-21 v434.1 已改名为 `鸣潮伤害模拟器2`（潮）**，与文件 `鸣潮伤害模拟器.html` 统一；历史文档里的旧名照抄必 ENOENT。★ 同一批改名里硬编码过绝对路径的文档/数据改了 **60 文件 279 处**，而按位置自推导的 `_scripts\*` 与 `serve.py` **一行没动** —— 这就是别写死路径的代价对比 | 路径不要手打，从 `$PWD` / `import.meta.url` / `process.cwd()` / `__file__` 推导；新写绝对路径一律用「鸣潮」；`ENOENT` 先查拼写，`EACCES` 才是权限 |
| Edge headless 起不来 | 0 字节输出 / `Access is denied` | 用 `回归探针.mjs` 的 `boot()` 在 Node 桩 DOM 里跑（**它是库，不能直接 `node` 跑**，见 §1）；需要看 UI 请用户开浏览器，别硬起无头浏览器 |
| 长行 data js | 单行近 1 MB，grep 会炸 | 用 Node `vm` / `boot()` 跑探针，不要 grep |
| 改 CSS 后弹窗点不开 | v336~v353 真凶：`<style>` 块丢了选择器（`.modal-mask {` 那行没了），弹窗全堆在页面底部 | 改样式块后跑 `node _scripts\afyg\scan-style-blocks.mjs`，它会找出"`<style>` 后第一行不是选择器"的块 |
| 多会话并发 | 同一工作区被两个会话改，ACL 互踢、文件"存在但读不到" | 动手前读 `WORKLOG.md` 认领；改完立刻跑测试；见 `_memory\协作约定.md` |
| PowerShell 的 `.Replace` 全量替换 | 曾把「和光回唱」写进 4 个角色配置，基线从 1,236,877 漂到 1,272,766 | 改配置用唯一锚点或点名赋值；改完必须跑测试对比 |

## 8. 提交前的最后一遍自检清单

- [ ] `audit-duplicates.mjs` 里 ⑥ = 0、⑦ 只有 `qs_c6_heavy`，①~⑤ 与上次输出相比没有新增条目
- [ ] `test-engine.mjs` 全绿，编号无重复、无删号
- [ ] C5 两条 `KPI … = …` PASS，或差额有逐条解释（写在 MEMORY + commit 正文）
- [ ] 23 / 22 / 24 文档状态已改；MEMORY 追加；AGENTS 进度表；WORKLOG 挪到已完成
- [ ] `_backup\vNNN-*.html` 已生成，`LATEST.html` 指向它
- [ ] `git status --short` 里没有不该入库的大目录（`_backup/ _work/ _vendor/ 伤害视频/ _tmp/ _shots/ .jxai/`）
- [ ] 已提交 `vNNN: 说明`
- [ ] **没有**多跑 `node _scripts\pack.mjs`、**没有**重建 `_export\` 手机版 —— 这两件 2026-11-21 起已停用，**做了才算错**，不是漏做（详见 §0 的「收尾到此为止」）

**什么时候不该提交**：测试红着、基线没解释、文档没跟上、或者改动包含别人的未完成工作（别的会话正在改同一个文件）。这四种情况先停下来说明，不要"先提交再补"。
