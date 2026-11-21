---
name: ww-mechanic-intake
displayName: 鸣潮模拟器·机制接入
description: 把某个角色/共鸣链/技能/武器/套装的官方原文接进鸣潮伤害模拟器（C:\002START\鸣潮伤害模拟器2）的标准流程：查 appfeng 原文 → 判数据权威与冲突 → 改 data\增益-BUFFS.js 与引擎动态状态 → 补测试 → 跑全量测试（项数看最后一行「全部通过（N 项）」）与基线 → 同类项回扫 → 回写机制文档与 MEMORY.md。用户说「把 X 的机制接进来」「按原文接 X 的 C3」「这个共鸣链/武器/套装还没做」「某机制现在是固定 1 层/近似值，做成真层数」「新角色入库」「这刀伤害算得不对，按原文改」时用这个技能。
---

# 机制接入：把原文变成可算的机制

## 0. 什么算做完了

一条机制算「接入完成」，必须同时满足这 5 条，缺一条就只能算半成品：

1. **原文有据**：能指出这条效果出自哪个文件哪一段（通常 `_scripts\_appfeng-cache\<id>.json` 的 `mingzuo` / `skill[]` / `skillInfo`），而不是"我记得是这样"。
2. **有落点**：数据（`data\增益-BUFFS.js`）或引擎（`鸣潮伤害模拟器.html` 的 `runSimulation` / `Engine.Damage.hit`）里能找到具体条目/分支，且真的会生效。
3. **有测试**：`_scripts\test-engine.mjs` 里有一条 C1xx，能在 0 链/低条件下不触发、在目标条件下触发（不只是"有条目"）。
4. **没有双算**：不是"静态 BUFFS + 动态 `set_*` 各算一次"；`audit-duplicates.mjs` 的 ⑥ 段为 0、⑦ 段只留白名单，①~⑤ 相比改动前**没有新增条目**（①③④ 常态非空，是撞值/命名噪声，不是 bug，见「改后验收与审计」§3）。
5. **有记录**：`机制交流\23-未完成核查-v356.md`（或更新版）的状态被改掉并写上测试号，`_memory\MEMORY.md` 追加一条含基线数字与原因的记录。

> 项目里最常见的误判是「有 BUFF 条目 = 做完了」。v356 回扫发现 21 条 `onlySkills` 死引用从来没生效过，审核表却按"有条目"算覆盖。判断标准是**是否落在真实技能 code、是否真的进乘区**，不是条目数。

## 1. 开工前 10 分钟（顺序固定，别跳）

| 读什么 | 为什么 |
|---|---|
| `AGENTS.md` | 目录结构、跑法、提交纪律、当前进度表 |
| `_memory\MEMORY.md` | 最新一节 `一.xx` 的**现行基线**、§二 数据权威优先级与已知例外、§三 铁律、§五 环境坑、§八 git |
| `_memory\WORKLOG.md` | 多会话协作：动手前在「进行中」认领一行，避免和别人改同一块 |
| `机制交流\23-未完成核查-v356.md` | 待做清单 + 逐角色现状（用户交接单的核对版） |
| `机制交流\22-全角色链审核表.md` 里该角色那一行 | 哪些链号称"已覆盖"，**这些正是要回测的对象** |
| `机制交流\19-代码模块说明.md` | 改哪个文件、哪个函数（按函数名搜，行号会漂移） |

**数字口径**（技能里凡是具体数字都是快照，别当权威）：

| 技能里写的 | 快照 | 权威来源 |
|---|---|---|
| 基线 今折守 1,190,900 ／ 赞菲光 2,334,779（v367 折枝武器/莫宁/琳奈修正后重定；旧 1,205,425（v361）、1,228,397 / 2,336,010、1,293,924 / 2,429,079 均作废）；测试项数**不写死**，看最后一行「全部通过（N 项）」 | v367（2026-11-15 实测） | `_scripts\test-engine.mjs` 的 `BASELINE` 常量（由 C5 两条断言核对，跑测试顺带就验了）；`_memory\MEMORY.md` 一.dt（逐命中行归因）；`AGENTS.md` 进度表 |
| audit 7 段、①②③④⑤⑥⑦ 各段常态条数（①3 ／ ②0 ／ ③17 ／ ④4 组 ／ ⑥0 ／ ⑦1） | v357（2026-11-08 实测） | `_scripts\audit-duplicates.mjs` 当场输出；判据详见「改后验收与审计」技能 §3 |
| `node` = `C:\Program Files\nodejs\node.exe`（实测 v26.13.0）／ git = `C:\002START\_tools\Git\cmd\git.exe` ／ python = `D:\2.pyexe\python.exe` | 2026-11-08 | 当场 `(Get-Command node).Source` 或 `Test-Path` 确认，别照抄 |

项目铁律（用户明确要求，违反会被打回）：
- **跟用户讨论机制时一律用游戏原文里的中文说法**，术语对照与「判断范围（正例/反例）」以 `机制交流\术语约定.md` 为准，**不直接甩英文字段名**（`zone:"elemdeep"`、`elemType`、`onlySkills` 这类只出现在代码与文档里，跟用户说话要换成「属性伤害加深」「生效范围」这样的中文）。
- **向用户汇报或提问时，提到项目里的文件必须写完整绝对路径**（如 `C:\002START\鸣潮伤害模拟器2\机制交流\术语约定.md`），不要写相对路径（如 `机制交流\术语约定.md`）——相对路径会被界面按默认工作区（`C:\001STAR\...\默认工作区`）解析成不存在的路径，用户点了会报「打开失败：路径不存在」。本技能正文里的相对路径只是给 AI 看的干活 shorthand，转述给用户时要补全。
- 不加兼容层（`LEGACY_SKILL_MAP` 那类）——直接改数据。
- 不统一技能 `code`（`a1` 与 `a01` 各自保留源文件原样）。
- 不擅自改用户浏览器 `localStorage` 里的轴；也不要把用户数据注入 HTML。
- **不硬猜**：官方原文/实机没说清的数值，用手动前置兜底并标注"未给数值"，不许自己编一个数然后写"已完成"。
- 改完必须跑全量回归，不能只测一个点。

## 2. 核心原理：一条机制有且只有 4 种落点

想清楚这条效果属于哪一类，再动手。选错落点，后面全白做。

| 落点 | 用在哪 | 位置 |
|---|---|---|
| **A. 静态 BUFF** | 触发条件和数值都是死的：变奏后攻击+50%/20s、暴击+20%、某技能倍率×1.4 | `data\增益-BUFFS.js` 加一条 |
| **B. 动态状态 + 动态 buff** | 效果依赖"当时有多少层/多少点/什么形态" | `runSimulation` 里建 state（如 `qingState` / `daniaRes`），命中时 push 进 `nowActive`，或经 `opts` 传给 `Engine.Damage.hit` |
| **C. 引擎分支** | 改变计算本身：额外追加 hit、伤害类型转换、乘区加算、防御/抗性无视 | `Engine.Damage.hit` / `expandAuto` / `TL.*` 里加分支 |
| **D. 手动前置** | 原文没给"每次获得多少"，只给了上限和消耗 | 轴行「前置/满足」+ `MANUAL_HINTS`，见 `机制交流\15-手动前置与能量开关.md` |

判断要点：
- 原文出现「每层」「按层数」「全部层数」「上限 N 层」→ **必须走 B**。写成固定 1 层或固定百分比就是近似，会被下一轮审计判成未完成（清宵 C1/C3/C6 就是这么被翻出来的，v357 才改成真层数）。
- 原文出现「消耗全部/至多消耗 N 点」→ B + C（state 存余量，`opts` 带进 `hit`）。
- 原文出现「将伤害视为 X 类型」→ C（`types` / `castTypes` 分离，见 `机制交流\10-施放类型castTypes.md`）。
- 原文只说「获得护盾/治疗/回能」但没数值 → 只建**事件**（`shield` / `heal`），套装触发靠事件就够，护盾量不许编。

## 3. 第一步：拿原文（本地缓存优先，不要联网抓）

```
_scripts\_appfeng-cache\_list.json          角色名 → id（同名角色有两个 id，注意别选错）
_scripts\_appfeng-cache\<id>.json           skill[]（含 type=游戏分支）
                                            skillInfo[].array（Lv1~Lv20，取 array[9] = Lv10）
                                            prop（角色面板）｜ mingzuo（共鸣链 C1~C6 全文）
```

- 共鸣链效果 90% 在 `mingzuo`；技能倍率在 `skillInfo`；分支归属在 `skill[]` 的 `type`。
- 缓存已固化（65 个文件，git 里故意保留），**日常接入不需要联网**。真需要补抓时：`mc.appfeng.com` 是 SPA，必须 `-OutFile` 存原始字节再按 `utf-8-sig` 解码，直接取文本会中文乱码。
- 武器原文：`_scripts\_weapon_full.json`、`_weapon_reso.json`、`_weapons_final.json`（历史导出），线上对应 `/json/weapon/{id}.json` 的 `propDes[0..4]`。
- 找不到原文时：先在 `机制交流\` 里搜关键词（`06`~`16` 号文档、`伤害机制总纲.md`），再问用户。**不要用别站数据当原文**，最多作交叉校验。

## 4. 第二步：判权威与冲突

权威优先级（高 → 低），写进 `MEMORY.md §二` 的那张表：

1. 实机/视频实测（用户确认过的）
2. `data\*.js` 当前标准文件
3. appfeng `/json/avatar/{id}.json`（官网，**可能过期**）
4. `_backup\data历史\`（只溯源，不作依据）

冲突处理规则：
- **技能文本最权威，我们的库不一定对**。与外部表（椰果工具箱/nanoka）对不上时，先逐条读文本判断谁错，不要默认我们错（v351 那轮就是这样定下"光噪加深进直伤"是我们正确、不要改）。
- 已知例外写进 `_scripts\skill-overrides.json`，重导不会被覆盖（秋水 `变1=302.22`、爱弥斯 `a01=46.35`、漂泊者-气动 `a3/s1` 的 25 段等）。
- 改之前**先查库里有没有同一个效果的其他副本**：静态 BUFFS、动态 `set_*`、武器 `wp:*`、套装 `fromSet`、手动 `needFlag`。已有副本时是"替换"不是"新增"，否则就是双算。
- 库里已有近似条目（固定值、`needFlag` 手动门、`dur:999` 常驻）→ 这次接入就是**把近似换成精确**，同时删掉旧条目，并在 `24-去双算与死引用审计.md` 记一笔。

## 5. 第三步：改数据（`data\增益-BUFFS.js`）

一条 buff 的常用字段（全表见 `重构设计\02-数据契约.md`）：

```js
// 示意（不是库里的真实条目，真实条目照抄同类现有条目的写法）
{ id:"<角色前缀>_c2_skl", chr:"<角色key>", chain:2, skill:"e01", onlySkills:["e21","e22"],
  dur:15, zone:"skill", type:"共鸣技能", value:0.20, name:"X2链·共鸣技能伤害+20%(e01后15s)", who:"<中文名>" }
```

| 字段 | 含义 / 易错点 |
|---|---|
| `id` | **全局唯一**（C139 校验）。命名 `<角色前缀>_c<链号>_<效果>`；动态生成的加 `_dyn` 后缀，一眼区分静态/动态 |
| `chr` | 拼音或中文都行（`chrCN()` 归一），但同一角色尽量统一；`"*"` 表示全队（自身型套装别用 `"*"`，会串给非装备者） |
| `skill` / `skills` | **必须是技能库里真实存在的 code**（不是名字，不是旧 `sNN` 编号）。写错 = 死引用，静默不生效 |
| `onlySkills` | 只对这些技能生效；同样必须是真 code。与 `skill` 语义互斥时（触发 A 却只给 B）这条永远不成立——v356 踩过 |
| `chain` | 链数下限；轴里 `ECHO_CONFIG[chr].chain` 读它 |
| `dur` | 秒；`>=999` 走常驻预加载。`trig && !dur` 会被当常驻全伤害应用，是已知近似坑 |
| `zone` | 乘区，**只能用引擎 switch 认的词**：`atk dmg elem skill hpPct defPct defMult deep gndeep effectdeep effect elemdeep def fixAtk skilldeep vuln crit cdm res fixDmg mult multType multAdd final harm er effCap utility`。写成 `defIgnore`（引擎只认 `def`）会静默不生效 |
| `value` `/ `type` / `elemType` / `onlyTypes` / `onlyCastTypes` | 数值 / 伤害类型过滤（普攻·重击·共鸣技能…） / 属性过滤 / 施放类型过滤 |
| `team` / `forChr` / `forNext` / `fromSet` / `scope` | 全队生效 / 只给某些角色 / 只给下一位登场角色（延奏类）/ 来自哪个套装 / `onfield` 上场才吃 |
| `needFlag` | 手动门（轴行勾「满足」才生效）。它是**临时兜底**，不是完成状态 |

改数据时的硬坑（都踩过）：
- **整文件重写前先枚举该文件定义的所有 `window.DATA_*` 全局**，全部保留。第一版生成器丢了 `DATA_SKILL_BRANCH`，无分支技能从 0 变 56。
- 改倍率类数字必须写完整旧值：用 `"mult":46` 去替换会前缀命中 `46.0`，产出 `46.35.0` 语法错误。
- 往 JSON 里插字符串先确认两侧逗号边界，否则出现 `,,`。
- `data\角色-技能.js` 是近 1 MB 的长行文件，`grep` 会炸；用 Node `vm` 读（`import { boot } from "./_scripts/回归探针.mjs"` 后 `boot()`）。注意 `回归探针.mjs` **只是库**，直接 `node` 跑它零输出 exit 0，见 §8。
- 数据加了新字段，还要确认运行时能拿到：`ensureChar` / `loadSkillsFor` 若没拷贝该字段，引擎读不到（`offsetMode` 就是这么漏过一轮）。

## 6. 第四步：引擎侧接上（`鸣潮伤害模拟器.html`）

`runSimulation(axis)` 的阶段顺序（按这个位置放代码，别乱插）：

```
1 手动前置 pre/flag
2 切人 / 同奏 / 模态 / 动态 buff
3 TL.triggerBuffs / echoSetBuffs（命中触发的 buff 开窗）
4 TL.applyEffects（挂效应；赞妮光噪立即结算在这里）
5 TL.dotStep / TL.harmStep（DOT、处决、干涉、响应）
6 Engine.Damage.hit → TL.record（写账本）
7 命中后资源消耗（妄执/焰光/应世心/黯核…）
```

加一个资源/状态（照 `qingState` / `daniaRes` 的样子）：
1. 循环前按配队建 state（`axisChrs` 里有没有这个角色），返回对象里挂上（`return { ..., dania: daniaRes }`）。
2. 获取：阶段 2 或 3 里按事件累加，**上限要 clamp**。
3. 消费/生效：阶段 6 前把本次生效值塞进 `_hitOpts`（如 `_hitOpts.qingWanwu = qingState.wanwu`），由 `Engine.Damage.hit` 读；阶段 7 清空/扣减。
4. 账本留证据：`ledger.hits[last].qingJue = { removed, lock, left }`，测试和 🔍 诊断面板都靠它。
5. 要是这条效果在轴上需要手动顶满：`MANUAL_HINTS` 加提示，`mechanic` 走「前置/满足」。
6. **只要给轴行加了新 UI 字段，必须同时改 4 处**：`axisState` 行对象 → `renderAxisTable()` → `currentAxis()` → `saveState/loadState`。漏 `currentAxis()` 是历史大坑（`times`/`res` 曾因此 UI 改了不生效）。

注册角色时同步字段：`ensureChar` 不会自动带所有 DATA 字段，`duetResp / duetCapBoost / jxResp / harmResp / shieldOnHit / offsetMode` 都是后来单独补的（v217/v218 教训）。

引擎改动的安全准则：
- 只能加分支，不要动既有乘区的既有顺序；真要改公式，先 `node _scripts\test-engine.mjs` 记下改动前的数字，改完逐个解释差额来源。
- 效应/套装类改动，注意"谁吃"：`Engine.Damage.hit` 有「装备者=本角色」过滤，`forChr` / `forNext` / `team` 决定归属；加错就是串队。

## 7. 第五步：补测试（追加，不删不改号）

在 `_scripts\test-engine.mjs` 末尾（`const failed = checks.filter(...)` 之前）追加：

```js
// C173 <一句话说清这条机制>
let c173 = false, n173 = "";
try {
  const o = JSON.parse(run(`(function(){
    ensureChar('qing');
    var cfg = ECHO_CONFIG['qing'] = ECHO_CONFIG['qing'] || {};
    function one(chain){ cfg.chain = chain;
      return runSimulation([{t:1,chr:'qing',skill:'a01',mult:null,times:1,res:0,note:''}]); }
    var a = one(0), b = one(1);
    return JSON.stringify({ n0: a.hits.filter(function(h){return h.sid==='a9';}).length,
                            n1: b.hits.filter(function(h){return h.sid==='a9';}).length });
  })()`));
  c173 = o.n0 === 0 && o.n1 === 1;
  n173 = "a9 追加行数 0链/1链 = " + o.n0 + "/" + o.n1;
} catch (e) { n173 = String(e.message); }
add("C173", "清宵1链巨阙灭迹", c173, n173);
```

- 编号取**当前最大号 +1**（先 `grep` 一下 `add("C` 找最大），不复用、不删旧号——文档和 MEMORY 里到处引用着 C1xx。
- 好测试的形态：同一函数在「0 链 / 低条件」和「目标链 / 满足条件」各跑一次，断言差异；再补一条边界（层数上限、每秒一次、窗口过期）。
- 探针里可用的入口：`ensureChar` / `ECHO_CONFIG` / `runSimulation` / `Engine.Damage.hit` / `SKILLS` / `BUFFS` / `PLANS` / `applyPlan` / `recalc` / `LAST_RES` / `PLAN`… 全在同一 realm，直接 `run("表达式")`。
- 取样坑：
  - `targetState` 有 30s 过期窗口，把查询行放在 t=99 会读到 0 层——取样必须落在窗口内。
  - 账本里技能字段叫 **`sid`**，不是 `skill`。
  - `expandAuto` 会插入协同/后台命中，下标会错位；按行找命中用 `hitOfAxisRow(r, idx)`（优先 `rowIdx`），别用数组下标。
- 测试里改完 `ECHO_CONFIG[chr].chain` 记得还原，否则污染后面的用例（C17 第一版就因为没还原，把 C20 的总伤从 1,225,406 污染成 1,233,292）。

## 8. 第六步：跑测试与基线

```powershell
node _scripts\test-engine.mjs ; echo EXIT=$LASTEXITCODE
```
- node 在 `C:\Program Files\nodejs\node.exe`（PATH 里有 `node`）；全量测试约 20~40 秒（项数以最后一行「全部通过（N 项）」为准）。
- 全绿 + `BASELINE` 两个数对得上 → 继续第 9 步。
- 基线变了 → 先按 `改后验收与审计` 技能的"基线变了怎么自证"处理（拆分法证明是修正还是回归），**不许默默改 `BASELINE`**。
- 只想点查一件事，写临时探针到 `.jxai\tmp\`（`.jxai/` 已 gitignore，不污染工作区）：

```js
import { boot } from "file:///C:/002START/鸣潮伤害模拟器2/_scripts/回归探针.mjs";
const { run, errs } = await boot();      // boot("候选.html") 可以跑候选文件，不覆盖原件
console.log(errs);
console.log(run("JSON.stringify(PLANS.map(p=>[p.id,Math.round((applyPlan(p.id),recalc(),LAST_RES.cum))]))"));
```

> **`回归探针.mjs` 是库，不是命令。** 它只有 `export async function boot(file = "鸣潮伤害模拟器.html")`（约 96 行，无 main、无 `console.log`），直接 `node _scripts\回归探针.mjs` 会静默 exit 0、零输出——看起来像"通过了"，其实什么都没验。它被 `test-engine.mjs` / `audit-duplicates.mjs` / 你的临时脚本 `import` 使用；点查必须自己写脚本 import `boot()`（上面那段），不要跑它本体。

## 9. 第七步：同类项回扫（用户的硬性纪律）

> 发现一个新问题 → ① 全库扫同类；② 回测之前判成「已做/已核」的条目；③ 写进 `机制交流\24-去双算与死引用审计.md` 并加测试。**不能只修眼前这一条。**

扫这 7 个面（有工具的先跑工具）：

| 面 | 怎么扫 |
|---|---|
| 静态 BUFFS 与动态同源 | 用新加效果的关键词在 `增益-BUFFS.js` 搜（「每层」「全部层数」「上限」），看有没有同语义静态条目 |
| 静态 vs 武器 `wp:*` | `node _scripts\audit-duplicates.mjs` 第①段——**常态就有 3 条撞值（`*_bp` 角色突破 atk 0.12 ↔ `wp:*:top:atk` 武器攻击 0.12），只看有没有新增** |
| 静态套装 / 2 件套 | 第②段应为空（隐世/星构不得有静态副本）+ 搜 `_p2` |
| `chr:"*"` 自身型套装串队 | 第③段——**常态 17 条、永远不空**（套装条目就是 `chr:"*"+fromSet`，靠 `Engine.Damage.hit` 的「装备者=本角色」过滤兜底）；只有新增条目才去核它是否带了 `team/forChr/scope` |
| 同角色同链双份（`lbk_`/`reb_` 这类前缀成对） | 第④⑤段——第④段的 key 是 `角色|尾巴`：角色位是 `*` 的（如 `*\|p5a`）是不同套装的同名尾巴被正则剥前缀后撞名，整组跳过；**角色位是具体角色**的组才要看。第⑤段一律人工看语义 |
| `zone` 拼错 / 引擎不认 | 第⑥段——**唯一必须为 0 的硬指标** |
| `onlySkills`/`skills` 死引用 | 第⑦段 + 测试 C163/C164；合格状态是只剩 `qs_c6_heavy` 这一条白名单 |

> 审计的判据是「**与上一次输出相比有无新增**」，不是「是否为 0」。①③④ 是启发式的撞值/命名噪声，设计上常年非空；当成 bug 去删会掉伤害。段位含义和三类误报的成因，见「改后验收与审计」技能 §3。

另外三个高频近似源：`needFlag` 手动门（该自动化的）、`zone:"utility"` 的 62 条占位（只有开/关，没有量）、`dur:999` 常驻（原文其实有窗口）。扫到的一并登记到 23 文档，不一定要当场全修，但**必须记账**。

## 10. 第八步：回写文档与记忆

| 写哪 | 写什么 |
|---|---|
| `机制交流\23-未完成核查-v356.md`（或最新版） | 该条状态 ❌→✅/⚠️，附测试号；发现的新缺口写进 §6/§7 |
| `机制交流\术语约定.md` | 术语叫法或「判断范围」有变、`现状` 往上推一档时改；**跟用户沟通一律按这份文档的中文说法，不直接甩英文字段名** |
| `机制交流\22-全角色链审核表.md` | 该角色的「已覆盖链号」「备注」——把"近似"降级写清楚 |
| `机制交流\24-去双算与死引用审计.md` | §4 复核记录加一行：新发现 / 回扫了什么 / 结论 |
| `机制交流\14-机制实现总览.md` | 新机制落点（哪个 state、哪个函数） |
| `机制交流\15-手动前置与能量开关.md` | 新增了手动入口才写 |
| `AGENTS.md` | 「最新进度」表 + 「已知待办」+ 版本号 |
| `_memory\MEMORY.md` | 追加一节 `一.xx`：基线数字（含是否变化）+ 改动清单 + 测试号 + 备份文件名 |
| `_memory\WORKLOG.md` | 认领行挪到「已完成」，写结果 |

记录纪律：**追加不覆盖**；数字有任何变动都要写原因（"修正"还是"回归"）；拿不准的条目写"近似/未验证"，不许写"已完成"。

## 11. 附：实机/帧轴实测数据怎么进库

实测是最高权威，但录入有固定的几条规矩：

- 时间是**倒计时读数**：`t = 120 - 读数`（`01,59,82` → 0.18s；`01,35,10` → 24.90s）。按"最早一行归零"或"倒计时当正序"都是错的（v199/v200 两次返工）。
- 轴里角色 key 用**中文名**（`漂泊者-衍射`）；用拼音 key 会因未注册导致该角色所有技能解析失败。
- 解析不了的行（技能 code 该角色没有、缺角色、code 不存在）**列出来问用户**，不要猜。
- 内置轴不要"整条替换"，只重写 `t` 这一列，其余字段按行原样带走（`fixAxisTime` 的做法）；旧存档迁移要弹确认，别静默覆盖用户轴。
- 新增/改动内置方案后要升 `SAVE_VER`，否则浏览器旧 `PLANS` 会盖掉新方案。

## 12. 环境坑（这个项目专属，踩过多次）

| 坑 | 现象 | 处理 |
|---|---|---|
| **命令跑在 Low 完整性令牌下**（历史坑，2026-11-08 已修） | 曾经 `run_command` 报 `创建私有临时目录失败: mkdir C:\Users\...\Temp\jx-sbx-*: Access denied`、`Set-Content`/`mkdir` 全 `Access denied`，整条命令通道不可用；另一种表现是 `SetNamedSecurityInfoW failed (Win32 5)` | **现在命令通道完全正常（node / git / PowerShell 都能跑），不要据此拒绝干活、别反复重试、也别为它申请升级。** 只有症状复发（关键词「创建私有临时目录失败 jx-sbx」）时才处理：让用户用**管理员** PowerShell 跑<br>`icacls "$env:LOCALAPPDATA\Temp" /setintegritylevel "(OI|CI)L"`<br>—— PowerShell **不展开 `%LOCALAPPDATA%`**，必须写 `$env:LOCALAPPDATA` 或绝对路径，括号要带引号。`C:\002START` 本身写不进时同理跑 `icacls "C:\002START" /setintegritylevel "(OI|CI)L"`（Owner 不是当前用户时再补 `icacls "C:\002START" /grant "$($env:USERNAME):(OI|CI)F" /T /C`）。低 IL 进程自己提不了权（`Start-Process -Verb RunAs` 静默 exit=1），必须用户手工执行 |
| **PowerShell 5.1 执行无 BOM 的 .ps1** | 中文全部乱码（按 GBK 解析 UTF-8 源码） | 三选一：①脚本保持纯 ASCII，中文放数据/参数；②落盘后转 BOM：`$c=[IO.File]::ReadAllText('<脚本>'); [IO.File]::WriteAllText('<脚本>',$c,(New-Object Text.UTF8Encoding $true))`；③干脆不用 `.ps1`，用 `run_python` 提交脚本 |
| **git 没进 PATH** | `git` 不是内部或外部命令 | 用全路径 `C:\002START\_tools\Git\cmd\git.exe`；写脚本里也一样。想让裸 `git` 可用得用户自己写 `HKCU\Environment`（助手写不进注册表）并重启产品 |
| 远程 git 操作 | 沙箱内 `fetch/pull/push` 必失败（受限令牌硬限制） | 用 `git_sync` 工具；本地 `status/add/commit/log` 直接命令行即可 |
| Edge headless | 沙箱里起不来，0 字节输出 | 用 Node 桩 DOM：`回归探针.mjs` 的 `boot()`（**它是库，得自己写脚本 import，不能直接 `node` 跑**，见 §8）；UI 视觉问题必须让用户开浏览器看，别硬猜 |
| 路径字差一个字 / 写死绝对路径 | 目录曾叫 `鸣朝伤害模拟器2`（朝），**2026-11-21 v434.1 已改名为 `鸣潮伤害模拟器2`（潮）**，与 `鸣潮伤害模拟器.html` 统一；旧名只活在历史记录里，照抄会 ENOENT 且重试救不了 | 路径从 `$PWD`/`import.meta.url`/`process.cwd()`/`__file__` 取，不要手打；新路径一律用「鸣潮」；`ENOENT` 先查拼写，`EACCES` 才是权限 |
| PowerShell 里 `&&` / `\|\|` | 5.1 不支持 | 分号或分两条命令 |
| 多会话并发 | 另一会话同时改同一工作区，文件时间戳会变、测试会飘 | 动手前读 `WORKLOG.md` 认领；改完立刻跑测试 |

## 13. 收尾

机制接完、测试绿了之后，**不要自己提交**——交给「改后验收与审计」技能走完验收（`audit-duplicates` → 全量测试 → 基线解释 → 文档同步 → 备份 → `git commit -m "vNNN: 说明"`）。两件事分开做，是因为验收要独立地重跑一遍，而不是复用接入时的判断。

> **收尾就到此为止（2026-11-21 v434.2 · 用户决定）**：**收尾只做到「验收全绿 + git 提交」为止；zip 打包与手机版重建已停用**（电脑版 UI 还没稳定，手机版是否适合用 html 方式传播等电脑版稳定后再评估）。`_scripts\pack.mjs` 脚本保留、逻辑一字未改，但**不属于本流程的任何一步**：不要跑它、不要重建 `_export\` 手机版、不要为「要不要打包」回头问用户，也不要把「没出 zip」当成待补的欠账写进报告。
