# parallel/dodge-consumers · 通用「成功闪避」事件的前两名消费者

- 工作区：`C:\002START\ww-parallel\lane-event-dodge-success`（独立克隆，独立 `.git`）
- 分支：`parallel/dodge-consumers`　起点：`6c38fdeb`（上一批 `parallel/event-dodge-success` 的提交）
- 日期：2026-12-12　｜　**不推送、不碰主库、不改 `dodgeSuccess` 引擎入口**
- 派单口径：
  - ① 秧秧·玄翎原文「施放 z01/z11/e01/e11 **一定时间内**可以触发成功闪避，触发成功闪避时**消耗 50 点【流响】**」——按原文建窗口/标记，`dodgeSuccess` 时 `take` 流响 50（资源不足按 **W-01 不吞事件**，只消耗现有）；
  - ② 丹瑾闪避反击·逐影触发朱蚀，由**轴级手填**改**真实 `dodgeSuccess` 判据**；
  - ③ 琳奈 +20%/秒持续计时窗**本批不做**（留下批）；
  - ④ 不得写角色代理、不得改 `dodgeSuccess` 引擎入口；补专项断言与反向自证；数字漂移逐行归因，必要时按 113 重锁。

---

## 0. 结论

| 项 | 结果 |
|---|---|
| 引擎改动 | **零行**。`EVENT_KINDS` / `ACTION_PRE_EVENTS` / `actionEvents` / 唯一调用点一位未动（C830 仍绿，且它的形状判据自己会抓引擎被动） |
| 秧秧·玄翎 | 新增 `res.dodgeWin`（窗口）＋ 2 条规则（开窗 / `on:"dodgeSuccess"` 消耗 50）＋ 轴级输入 `yyDodgeWin`（默认 0） |
| 丹瑾 | 新增 `stack.djDodge`（`dur:"axisVal('djDodgeWin')"`、`decay:"refresh"`）＋ 1 条 `on:"dodgeSuccess"` 规则；静态条目 `dj_pass_gz` 的门 `needFlag+cond{闪避反击}` → `resGate:{res:"djDodge",min:1}`；术语 `闪避反击` → `_deprecated` |
| 数字漂移 | **0**：baseline 1255/1255、runtime 426 轴 0 差、指纹 4253 行差异 0；丹瑾两张成对卡按 113 重锁（`--relock=verified` 留痕） |
| 新测试 | **C831**（秧秧）+ **C832**（丹瑾），test-engine 822 → **824** 项全绿 |
| 未做 | 琳奈 +20%/秒 计时窗（下批）；丹瑾「生命值消耗/彤华回复翻倍」（量侧 0 伤害读者，仍按 J-19 口径登记） |

---

## 1. 秧秧·玄翎：成功闪避 ⇒ 消耗 50【流响】

### 1.1 原文与映射（不猜数字）

`_scripts/_appfeng-cache/1610.json` skill[2]（万声浮道）→ 【流响】获取规则，逐字：

> 施放**共鸣技能·剑式切换·苍、共鸣技能·剑式切换·羽、共鸣技能·剑式流转·苍、共鸣技能·剑式流转·羽**
> **一定时间内可以触发成功闪避**，触发成功闪避时**消耗 50 点【流响】**。

- code 映射（`data/角色-技能.js`）：`z01` = 剑式切换·苍、`z11` = 剑式切换·羽、`e01` = 剑式流转·苍、`e11` = 剑式流转·羽；
  `e12` = 声之幻身（剑式流转打断普攻连段时的追加段，属**同一次施放**的延续）⇒ 一并开窗。
- **窗口长度原文没给**（只写「一定时间内」）⇒ 轴级输入 `yyDodgeWin`，默认 **0 = 窗不开**（不凭空造数字，与改前「条件不达」等价）。

### 1.2 两件接线（缺一不可）

| 件 | 位置（`data/机制-状态.js`） | 内容 |
|---|---|---|
| 窗口 | `DATA_STATES['秧秧·玄翎'].res.dodgeWin` | `init:-99`、`max:1e9`（截止时刻语义） |
| 开窗 | `rules[+0]`：`on:"hit"` `phase:"pre"` `when.skills=[z01,z11,e01,e11,e12]` `if: axisVal('yyDodgeWin') > 0` | `set:{dodgeWin:"t + (axisVal('yyDodgeWin'))"}` |
| 消耗 | `rules[+1]`：`on:"dodgeSuccess"` `if:"res.流响 > 0 && t <= res.dodgeWin"` | `take:{流响:"min(50, res.流响)"}` |
| 轴级输入 | `DATA_AXIS_FIELDS._axis.fields` | `yyDodgeWin`（number / 0–30 秒 / def **0**） |

**W-01（不吞事件）**：消耗侧写成 `min(50, res.流响)` —— 有多少扣多少，**事件照常派发**（其它监听者不受影响），
`if` 里 `res.流响 > 0` 只是省掉一次零操作；`_set` 只夹上限不夹下限，所以下限夹取必须写在表达式里（否则会写成负数）。

### 1.3 C831 读数（`_scripts/test-engine.mjs`）

```
①形状：res.dodgeWin init/max={"init":-99,"max":1000000000}、规则 2 条（开窗 when=[z01,z11,e01,e11,e12]
  set=t + (axisVal('yyDodgeWin'))、消耗 take={"流响":"min(50, res.流响)"}
  if=res.流响 > 0 && t <= res.dodgeWin）、轴级输入 {"key":"yyDodgeWin","def":0,"min":0,"max":30}
②窗内两次闪避：流响=0、emit=2（100→50→0）
③默认0 流响=100/emit=1、窗外 流响=100/emit=1、非白名单(a01)开窗 流响=100/emit=1
④窗内第三次（已 0）：流响=0、emit=3        ← W-01 正面证据：事件照发，资源不为负
⑤反向 摘消耗 流响=100/emit=1、摘开窗 流响=100/emit=1、还原 流响=50/emit=1、逐位还原=true
⑥丹瑾 s1 不扣秧秧：流响=100/emit=1         ← 「不认角色名」的反向自证
```

（`emit` 计的是**真 emit**：包 `Mech.actionEvents` 只在返回非空时记账；`流响` 默认满值 100 = 声明上限。）

---

## 2. 丹瑾：绯光「逐影触发」由手填改真事件

### 2.1 原文（`_scripts/_appfeng-cache/1602.json`）

- skill[0]「闪避反击·逐影」：**闪避反击成功后**，丹瑾可使用共鸣技能朱华残章，施放共鸣技能朱蚀。
- skill[1]「朱蚀」：在**第 2 段普攻、闪避反击**或变奏技能击雠施放后，短按共鸣技能，可进行**最多 2 段**的连续攻击。
- skill[6] 固有【绯光】：**以闪避反击·逐影触发的共鸣技能朱蚀**伤害提升 20%，且其消耗的生命值和回复的【彤华】翻倍。

### 2.2 改法（一处开窗 + 一个读值口）

| 件 | 位置 | 内容 |
|---|---|---|
| 开窗（真事件） | `DATA_STATES.丹瑾.rules[+0]` | `on:"dodgeSuccess"` `if:"axisVal('djDodgeWin') > 0"` → `take:{djDodge:"all"}` + `gain:{djDodge:1}`（清 + 置 = **每次成功闪避都刷新窗口**） |
| 窗口资源 | `DATA_STATES.丹瑾.stack.djDodge` | `max:1`、`dur:"axisVal('djDodgeWin')"`、`decay:"refresh"` |
| 读值口 | `DATA_BUFFS` 条目 `dj_pass_gz` | `needFlag + cond{闪避反击}` → **`resGate:{res:"djDodge",min:1}`**（`condText` 保留原句） |
| 术语 | `DATA_COND_TERMS.闪避反击` | 0 消费者 ⇒ `_deprecated: true` + `_deprecatedWhy`（C711 死术语集合 +1） |
| 轴级输入 | `DATA_AXIS_FIELDS._axis.fields` | `djDodgeWin`（number / 0–30 秒 / def **0**） |

**为什么是 `stack` 而不是「普通 res + 每击 pre 现算」（实测踩到的坑，留在代码注释里）**：
静态条目的触发判定 `TL.triggerBuffs` 在**同一行**里跑在 `Mech.pre` **之前**，所以「本击 pre 写值、本击 buff 读值」差一拍 ——
第一版按这个写法实测：朱蚀**第 1 段吃不到、第 2 段才吃到**。`stack` 的读值口 `_liveN` **自带时间语义**
（`dur` 可写表达式，到期自动读回 0）⇒「开窗一次 + 逐击按时间判」，两段都正确。这条差异写在 `data/机制-状态.js` 的注释里，避免下批再踩。

### 2.3 C832 读数

```
①形状：dj_pass_gz gate={"res":"djDodge","min":1}（needFlag/cond 均已摘=true）、
  stack.djDodge={"max":1,"dur":"axisVal('djDodgeWin')","decay":"refresh"}、术语闪避反击 已废弃=true
②窗内 e11=2517.504 vs 2270.69、e12=2331.095 vs 2102.556、两段都带=true/true、emit=1
③默认0 全不带=true、窗外=false、无闪避=false、
  零伤（摘标记臂 vs 摘规则臂）cum 6980.203768631694 vs 6980.203768631694（hit 3 vs 3）
④旧手填已失效：cum=3616.466730604514（= 无闪避臂）        ← 「条件列填 闪避反击=1」不再改变任何门
⑤刷新（s1@0.5 / s1@2.0 → e11@4.5）带=true、emit=2
⑥反向 摘事件规则 带=false、摘标记 带=false/emit=0、还原 带=true、逐位还原=true
```

---

## 3. 数字漂移：逐行归因（0 条未归因）

### 3.1 baseline-run：1255/1255 通过，权威 0 / 未核 0 漂移

唯二数值变动 = **丹瑾两张成对卡**（旧卡的门是手填，机制换了必须重锁）：

| 卡 | 旧 cum | 新 cum | 行级归因 |
|---|---|---|---|
| `rotation/丹瑾@c0.djGzOn` | 34684 | **44736** | ①两臂各补一条 `s1`（闪避反击）行 ⇒ 多一条技能伤害；②旧卡的 +20% 由「手填条件」承担，新卡由**事件窗**承担（`djDodgeWin=3`，窗 [1,4] 覆盖 e11@2.0） |
| `rotation/丹瑾@c0.djGzOff` | 34128 | **44181** | 同上补 `s1` 行；`djDodgeWin=0` ⇒ 窗不开 ⇒ 绯光不生效（与旧「条件不达」等价） |

> 两卡差 `44736/44181 = 1.012562…`，与「e11 那一段 +20%」在同一分母下逐位一致（C832 ② 用内存臂独立核过 2517.504 vs 2270.69）。
> 其余 428 张轴卡、295 单技能、181 对比、288 注入卡：**逐位不变**（baseline-run 0 漂移；fingerprint 4253 行差异 0）。

重锁留痕（113 号规范「**存 / 判 / 记**三处同批」）：

- `manifest.relock.mode = "verified"`、`reason` 写人话（含旧值→新值）；
- `manifest.relock.oldValues`（逐字段 from→to，共 2 张卡 / 10 + 8 处）：
  `djGzOn`：`expect.cum 34684 → 44736`、`rows[1].t 2 → 1`、`rows[2].t 3 → 2`、`expect.hits[1].dmg 6165.183 → 9219.363`（第 1 行换成 `s1`）、`expect.hits[1].buffIds` 由 `dj_pass_gz/…` 变 `chenri_p5_丹瑾/…`；
  `djGzOff`：`expect.cum 34128 → 44181`，其余同型 8 处；
- `manifest.relock.history` 追加一条（保留最近 10 条，历史未丢）；
- `manifest.engine.git = 6c38fde`（= 本批提交的**父提交**，符合 `gitNote`「manifest 里的 commit 比装了基准的 HEAD 早一格」的口径；真正的数字指纹是 `engine.htmlSha`）。

生成命令：`node _scripts/baseline-gen.mjs --chars=丹瑾 --relock=verified --reason="…"`（生成后立刻 `baseline-run` 复核：1255/1255、漂移 0）。

### 3.2 资源模型：412 → **414**（+2），全库 0 差

| 新增资源 | 角色 | kind | 谁写 / 谁读 |
|---|---|---|---|
| `秧秧·玄翎.dodgeWin` | 秧秧·玄翎 | window | 写：`hit/pre` 开窗规则；读：`on:"dodgeSuccess"` 消耗规则的 `if` |
| `丹瑾.djDodge` | 丹瑾 | stack | 写：`on:"dodgeSuccess"` 规则（`take all` + `gain 1`）；读：`dj_pass_gz.resGate` |

- `resource-model-runtime-verify`：轴 **426** 条与 legacy **逐位一致**、差异 **0**、准入 supported **414/414**；
  额外再跑「默认臂 vs 显式关闭臂」：426 轴 / 0 差（`compiled=1/effective=1` vs `1/0`）。
- `--admission --check`：`CHECK PASS … resources=414 supported=414 blocked=0 sha256=9ac4a50f7910e35d…`（冻结策略 412 → 414，理由写进 `resource-model-runtime-verify.mjs` 的注释）。

---

## 4. 涉及文件（全部显式路径提交）

| 文件 | 改动 |
|---|---|
| `data/机制-状态.js` | 秧秧·玄翎：`res.dodgeWin` + 2 条规则 + `yyDodgeWin`；丹瑾：`stack.djDodge` + 1 条 `dodgeSuccess` 规则 + `djDodgeWin`；`DATA_COND_TERMS.闪避反击` 标 `_deprecated` |
| `data/增益-BUFFS.js` | `dj_pass_gz`：`needFlag+cond` → `resGate:{res:"djDodge",min:1}`（`condText` 保留） |
| `_scripts/baseline-gen.mjs` | 丹瑾成对卡 `djGzOn` / `djGzOff` 重写（同批行、只差 `axisIn.djDodgeWin`） |
| `_scripts/baseline/rotations/丹瑾.djGzOn@c0.json`、`…djGzOff@c0.json` | 按上重生成（`s1` 行 + `axisIn`） |
| `_scripts/baseline/cards/丹瑾.json`、`manifest.json`、`report/manual-checklist.md` | 生成器产物 + 重锁留痕（`relock.mode=verified`） |
| `_scripts/test-engine.mjs` | 新增 **C831/C832**；同步 C350（丹瑾 rules 7→8）、C416（+两个轴级输入）、C515（resGate 清单 10→11）、C537（⑦接线判据 + ⑧卡侧）、C660（stack 40→41 / refresh 24→25）、C711（死术语 +`闪避反击`）、C743/C744（414） |
| `_scripts/schema-check.mjs` | `W/S1`：`condText` 的「有机器门」判定加 `needFlag`/`resGate`（否则 `dj_pass_gz` 会多一条假告警） |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` 412 → 414（注释写清两条新资源） |
| `_scripts/resource-model-admission.json` | 重算（414 / sha256 `9ac4a50f…`） |
| `ui-v2/build/resourceModelPackagesData.js` | 按新数据重生成（构建期内联包） |
| `ui-v2/tests/calculationSettings.test.js`、`rowOverrides.test.js` | 载体从丹瑾换到吟霖（`缚罪标记`）：原用例借的是「闪避反击」手填门，门改成真事件后该术语退休 ⇒ 换同形活术语，判据一字未改 |
| `ui-v2/tests/resourceModelRuntime.test.js` | 412 → 414（新资源进包） |
| `_work/dodge-consumers.md` | 本报告 |
| `_memory/WORKLOG.md` | 本 lane 记一行 |

---

## 5. 测试读数汇总

| 闸 | 读数 |
|---|---|
| `test-engine` | **824/824**（改前 822，只加 C831/C832） |
| `baseline-run` | **1255/1255**，闸0 ✓，权威/未核漂移 **0** |
| `schema-check` | **H=0**，W=72（与改前同数：S3 71 / S4 1），无新增告警 |
| `resource-model-runtime-verify` | 轴 426 / 差异 **0** / 准入 **414/414**；默认臂 vs 显式关闭臂 426 / 0 差 |
| `admission --check` | `CHECK PASS resources=414 supported=414 blocked=0 sha256=9ac4a50f…` |
| `ui-v2 npm test` | **482/482**（含 `resourceModelRuntime.test.js` 的 414 断言） |
| `verify-all --final` | **8 通过 / 0 失败 / 1 跳过**（`vs-archive` 无存档；`test-engine@sandbox` 需受限子会话），skipLedger 2；`fingerprint` 4253 行差异 **0**；`domtest` 9/9；`audit-duplicates` ⑥=0 ⑦=0；`audit-role-branches` 真分支 0 处；`phase-fields` 踩点 0 |

> `verify-all --final` 的退出码是 **1**，来源是脚本第 686 行 `SKIP > 0 ⇒ 1`（跳过不算通过），不是失败 —— 与上一批同一读数口径。

---

## 6. 边界与下一步

1. **引擎零改动**：`parallel/event-dodge-success` 的入口（`EVENT_KINDS` / `ACTION_PRE_EVENTS` / `actionEvents` / 唯一调用点）未动一行；
   两条消费者都由**数据**声明（`res` / `stack` / `rules.on:"dodgeSuccess"` / `resGate`），没有任何角色名分支（`audit-role-branches` 真分支 0 处）。
2. **琳奈 +20%/秒 计时窗**：本批**未做**（派单明确留下批）。落点已在数据侧留好接口：与 `djDodgeWin`/`yyDodgeWin` 同形的轴级秒数输入 + `stack.dur` 表达式即可。
3. **旧口径残留（有意保留，均带说明）**：
   - `DATA_COND_TERMS.闪避反击` 保留键（`_deprecated`）：仅为旧存档条件文本可读入，读入后**不产生任何判定效果**；
   - 丹瑾【绯光】后半「消耗的生命值/回复的彤华翻倍」仍未建模（量侧 0 伤害读者，按 112 号 J-19 口径登记）。
4. **两张卡的 `s1` 行**：`djGzOn`/`djGzOff` 都补了闪避反击行 —— 这是「真事件」的前提（不施放闪避反击就没有 `dodgeSuccess`），
   两臂只差轴级 `djDodgeWin`（3 / 0），仍是**单变量成对**。
5. 提交：`8672296c`（单提交、显式路径 18 个文件，见 §4），**不推送**；分支 `parallel/dodge-consumers` 仍以 `6c38fdeb` 为父。
