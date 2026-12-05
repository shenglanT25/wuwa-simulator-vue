# parallel/ev1 · 通用事件框架（轴级非伤害事件契约 + 模式时间线）

- 工作区 `C:\002START\ww-parallel\lane-ev1` ｜ 分支 `parallel/ev1` ｜ 基线 `5d4a075`（wave6 集成回执）
- 派单：数字助理 2026-12-05 17:49 ｜ 追加确认（EV2 回传）17:52：统一轴行契约 `{t, chr, event, mode?, target?, hpAfter?, note?}`，
  event 行无 `skill`、不显示伤害、不产生命中、**随保存/导入导出保留**，请 EV1 在 `currentAxis`/`runSimulation` 中原样保留。
- 范围（派单逐条对应）：统一契约 + `Mech.damaged/revive/fieldEnter/modeSwitch/lockOn`（= 一个通用派发器 `Mech.eventStep`）
  + 同刻按轴序 + 事件早于该刻命中 + 不产生伤害/命中/资源消耗 + `modeAt(chr,t)` 模式时间线
  + schema-check S5c 事件类型×派发点硬校验 + phase-fields 支持矩阵 + C666/C667。
- **不做**：`verify-all`、两档串行回归、`dist` 构建、Vue UI（`ui-v2`）改动。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 统一事件契约 | 轴行 `{t, chr, event, mode?, target?, hpAfter?, note?}`，**没有 skill**；五类 `damaged / revive / fieldEnter / modeSwitch / lockOn` |
| 派发器 | **一个**通用派发器 `Mech.eventStep(map, evt, t, targetState, hooks)` + `Mech.eventKinds` + `Mech.modeAt/modeBefore` 导出；不按类型写五个函数（同一套原语，避免五份副本） |
| 派发时机 | `runSimulation` 主循环**每行开头**先把「时刻 ≤ 本行时刻」的事件全部派发 ⇒ **同刻事件早于该刻任何命中**；同刻多条按**轴序**（`(t, 轴下标)` 双键排序，不依赖 sort 稳定性） |
| 不产生副作用 | 事件行在 `_axisPlay` 建立时**摘掉**（唯一摘除点）⇒ 不命中、不计伤害、不吃资源自动消耗；实测「原轴 + 5 条事件行」KPI/命中数逐位相同（`2319469 / 67 命中` → `2319469 / 67 命中`） |
| 模式时间线 | `modeAt(chr,t)` / `modeBefore(chr,t)`；`modeOfChr` / `_modeOf` / `onlyMode` / `effectMode` 全按**事件时刻**读；无 `modeSwitch` 行 ⇒ `__MODE_TL=null` ⇒ 走原 `_modeBaseOf`（逐字不变） |
| 切模态 | 声明驱动：`stack.<id>.mode` 清层（J-127「窗口提前结束」）＋ `DATA_BUFFS.modeWin:true` 删持续窗（**切回不复活**）；同模态切换只派规则不清层 |
| 初始编队 | **不**自动派发 `fieldEnter`（`initTeam` 里没有任何事件调用；t=0 行为逐位不变，C666 的「无事件轴 juan=4」守着） |
| 测试 | C666（六组）／C667（六组）**全绿**；`test-engine` **663 项全通过**（基线 661 + 2） |
| 闸 | `test-engine` 663/663 ｜ `baseline-run` 1200/1200·漂移 0/0·exempt 1（闸0 60/374/29＋单技能 296/对比 181/注入 288）｜ `schema-check` H=0（S3 W72 / S4 W1 / **S5 W0**）｜ `migrate-fingerprint` 4067 行·差异 0 ｜ `phase-fields` exit 0（**22 档位**，此前 17） |
| 判据边界推进 | C427 的 `stack` 键白名单补一档 `mode`；C655 的 G 组 `juanKeys` 期望补 `mode`（v596「切模态不可达」的判决由本批**解除**）。两处都是**键集合逐个列出**，多一个少一个仍红 —— 不是放宽 |

## 1. 契约（EV2 同一份行形状）

```js
{ t: 2.5, chr: "洛瑟菈", event: "modeSwitch", mode: "声骸", note: "切声骸" }
{ t: 4.0, chr: "赞妮",   event: "damaged",    target: "怪", hpAfter: 5000 }
{ t: 6.0, chr: "守岸人", event: "fieldEnter" }
```

| 字段 | 必填 | 语义 | 引擎读口 |
|---|---|---|---|
| `t` | ✓ | 时刻 | 派发调度键 |
| `chr` | ✓ | 事件主体（拼音/中文都行，`chrCN` 归一） | 主体规则必然派发；`anyChr` 规则按主体集合派发 |
| `event` | ✓ | 五类之一 | `EVENT_KINDS` 之外**拒收**并记 `window.__EV_MISS`（不猜） |
| `mode` | `modeSwitch` 必填 | 切到哪个模态；别的类型带上时只作「在哪个模态下发生」的参考值（表达式 `evMode`） | `modeTLInit` 建时间线 / `evMode` |
| `target` | ✗ | 受击/复活/锁定的对象名（原样字符串，**不参与判定**） | `evTarget` |
| `hpAfter` | ✗ | 事发后的血量（没填 = `null`，表达式用 `hpAfter != null` 判「玩家填了」） | `hpAfter` |
| `note` | ✗ | 只做表达（既不进数字也不进指纹） | `evNote` |

**硬口径**（派单原文逐条）：

1. 事件行**没有 `skill`**：不产生命中、不显示伤害、不吃「资源自动消耗」、不进伤害账本。
   ⇒ `runSimulation` 建 `_axisPlay` 时把它们摘掉（**唯一摘除点**）；`currentAxis` 桥把 `event/mode/target/hpAfter` 原样送到引擎。
2. 只派发规则：`DATA_STATES[<角色>].rules` 里 `on:"<事件类型>"` 的条目，与 `defeat` 档同一套原语
   （`chainMin` / `anyChr` / `excludeSelf` / `if` / `gate` / `icd` / `buff` / `_steps` 全可用）。
3. **同刻按轴序**；**事件发生在该时刻技能命中之前**。
4. 初始编队**不**自动派发 `fieldEnter`。

**表达式侧新增六个变量**（`_fn` 绑定表与 schema-check `ID_TPL_VARS` 同步登记）：
`evKind`（事件类型）｜`evMode`｜`evTarget`｜`hpAfter`（没填 = null）｜`evNote`｜`evSelf`（本规则声明者是不是事件主体）。
非事件档这些值一律缺省（`""`/`null`/`false`）⇒ 既有声明一位不变。

## 2. 引擎实现点（`鸣潮伤害模拟器.html`）

| 位置 | 内容 | 为什么这样做 |
|---|---|---|
| `_fn` 绑定表 | 追加 `evKind/evMode/evTarget/evNote/hpAfter/evSelf` | 事件规则要在 `if`/`gate`/`gain` 里读事件字段；不登记 = ReferenceError = 整条规则静默失效 |
| `EVENT_KINDS` + `Mech.eventStep`（约 6505 行） | **一个**通用派发器，五类共享；规则循环体与 `defeat` 档同构 | 五类各写一份 = 五份会漂的副本（D173 的教训）；类型表是 schema-check 的静态锚点 |
| `Mech` 导出 | `eventStep` / `eventKinds` / `modeAt` / `modeBefore` | 测试与诊断要能问「第 8 秒是什么模态」「这一拍派发了什么」 |
| `runSimulation` 建 `_axisPlay` | `_enterRows`/`_eventRows` 两把筛子，事件行**摘掉** | 事件行一旦进入播放表，就会被当成技能行（命中/资源/账本全错）——摘除点只有一个 |
| `runSimulation` 主循环开头 | `_fireEvent`：把「时刻 ≤ 本行时刻」的事件按序派发完，再处理本行 | 「同刻先于命中」只在**每行开头**成立；写在行尾就成了「排它后面那几条才晚」 |
| `runSimulation` 循环末尾 | 轴末尾之后剩余事件**补派**一次 + `modeTLEnd()` | 事件是最后几行时不能丢；跑完必须清时间线（面板/覆盖率/单技能预览要回到配置口径） |
| `_fireEvent` | 推进 `stateTick` → `stackStep` → `modeTLCursor(t)` → `Mech.eventStep` | 时间先到位，规则里的 `res.*` 才是「t 这一拍该有的层数」（不会读到刚过期还没清的层） |
| `modeTLInit / modeTLCursor / modeTLEnd / _modeAtX / modeAt / modeBefore` | 每场重建的时间线；`(t,轴下标)` 双键 | 没有 `modeSwitch` 行 ⇒ `null` ⇒ 所有读点走原路径（逐字不变） |
| `modeOfChr(chr, t?)` | 第二参可选，缺省 = 游标；`__MODE_TL` 为 null 走 `_modeBaseOf` | 一处改口径，`_modeOf` / `onlyMode` / `effectMode` 自动跟上（不另写三份） |

### 2.1 `modeSwitch` 的两件引擎侧副作用（只认时间线事实，不认角色名）

```
① 清层：stack.<id>.mode === 旧模态 的层数 → 0
   出口与 stack.decay 的「到点清层」同一个：_set(...,0) → _stackSync(until=-1) → stackStep 重写每层 buff
   ⇒ J-127「切换模态时，上述效果提前结束」落地 = 窗口提前终止
② 删窗：DATA_BUFFS 条目上声明了 modeWin:true 且 onlyMode === 旧模态 ⇒ 从 buffMap 删掉
   ⇒ 切回旧模态**不复活**（要重新施放才有）
   紧接着 stackStep 一次：当刻按新层数重写「每层 buff」
```

**为什么②要数据声明而不是按 `onlyMode` 一刀切**：`onlyMode` 只说明「在哪个模态下生效」；原文里
「切换模态时…提前结束」只写在延奏【蒙太奇】与固有【慢镜头】三段（1109.json），而心 衔梦照世之心的 30 秒窗、
洛瑟菈 2 链的 `dur:999` 常驻近似都**没有**这句 —— 它们的窗切回来时若仍在自己的时长内就该照样有效。
⇒ 三条挂 `modeWin:true`：

| 条目 | 模态 | 时长 | 原文 |
|---|---|---|---|
| `ls_yy_gndeep` 延奏·蒙太奇 霜渐加深 60% | 霜渐 | 30s | 「洛瑟菈切换模态时，该效果提前结束」 |
| `ls_gy_res` 固有·慢镜头 冷凝抗 −8% | 霜渐 | 30s | 同上（同段末句） |
| `ls_gy_skl` 固有·慢镜头 声骸技能 +25% | 声骸 | 30s | 同上 |
| `ls_c2_gndeep` / `ls_c2_skl` | — | 999 | **不挂**（常驻近似、逐刻 `onlyMode` 门控；删了不会回来） |

`schema-check` 与 `phase-fields` 双向守着：`modeWin` 挂在没有 `onlyMode` 或 `dur>=999` 的条目上 = 硬错误。

## 3. 数据侧（`data\机制-状态.js` / `data\增益-BUFFS.js`）

- `DATA_STATES.洛瑟菈.stack.juan.mode = "霜渐"`、`stack.jiao.mode = "声骸"`（「这扇 30 秒窗属于哪个模态」）。
- 上方 D396「结构性不可达」的判决**改写为已解除**，并留下落地形状与判据出处（不再写「本批不新建假事件源」）。
- `data\增益-BUFFS.js`：三条 `modeWin:true`（见上表）。
- 行尾：本文件是 CRLF 仓库文件，改动**保持 CRLF**；顺带清掉原文件 11 处 `\r\r\n`（多余 CR，纯空白噪声）——
  真实改动看 `git diff -w`：27 行增 / 6 行删。

## 4. 原版 UI（页面不死、存档不丢）

事件行**没有 `skill`**，`skillDef()` 返回 null。若不处理，打开含事件行的方案会 `sd.followUp` 抛错 → 整张轴表白屏。

| 位置 | 处理 |
|---|---|
| `eventRowHtml` + `EVENT_KIND_META` | 五类各有专用行模板（标签/提示；`modeSwitch` 给模态下拉），不显示伤害/倍率/资源 |
| `axisRowHtml` | 事件行前置分支 |
| `axisRowsSigOf` | 事件类型进签名（把「受击」改成「切模态」这一行要重建模板） |
| `evByT`（伤害柱悬停） | 跳过事件行（没有技能，不该出现在伤害明细里） |
| `repairStaleAxis` | 事件行不算「技能库里找不到的旧存档」（否则事件行多了会误判整轴、被整条替换） |
| 资源列自动/手填批量换算 | 跳过事件行 |
| `currentAxis()` 桥 | `event/mode/target/hpAfter` 原样保留；**没有 `event` 的行一个键都不加**（存档/指纹/渲染比较都不许有噪音） |
| `saveState` / `loadState` / `PLANS[].axis` | 整份 `axisState` 浅拷贝往返 ⇒ 事件行与四字段原样保留（实测往返一致） |

## 5. 测试

### 5.1 C666 · 轴级非伤害事件契约（六组）

| 组 | 断言 | 实测 |
|---|---|---|
| ① 形状 | 五类注册齐全 / `Mech.eventStep` 是函数 / `modeAt`+`modeBefore` 在 / 源码里有 `_eventRows` 筛子 + `Mech.eventStep` 调用 + `_fireEvent` | 五类 `["damaged","fieldEnter","lockOn","modeSwitch","revive"]` 全在 |
| ② 五类都真的派发 | 注入 5 条规则（各读 `evSelf`/`hpAfter`/`evTarget`/`evNote`/`evMode`）：`juan=6`、`jiao=2`、命中=1 | 6 / 2 / 1 ✓ |
| ③ `anyChr`+`excludeSelf` | 主体换成守岸人受击：`evSelf` 四条不成立（+0）、`anyChr+excludeSelf` 成立（+5）⇒ `juan=9` | 9 / 0 ✓ |
| ④ 同刻顺序 | 规则把胶卷**覆盖**成 3：事件先 ⇒ 3+4=7；命中先 ⇒ 4 再被覆盖成 3。轴序刷两次（事件行在前/在后）都得 7 | 7 / 7 ✓ |
| ⑤ 不产生命中/伤害/资源 | 真轴（`plan_zanfei` 67 行）**追加** 4 条事件行：KPI 与命中数逐位相同；反向把一行换成真的会打伤害的技能行 ⇒ 命中 +1、KPI 必须变；事件行的 `hpAfter` 原样留在轴上 | 相同 ✓ / +1 且 KPI 变 ✓ |
| ⑥ 未知类型 | `event:"nonsense"` 不派发（规则 0 条）、只记 `__EV_MISS`、命中仍 1 | ✓（反向：`__EV_LOG` 长度 0） |

### 5.2 C667 · 模式时间线 / 切模态（六组）

| 组 | 断言 | 实测 |
|---|---|---|
| ① 声明形状 | `stack.juan.mode=霜渐`、`stack.jiao.mode=声骸`；时间线函数在；`modeOfChr.length>=2`；引擎读 `modeWin`；三条窗 `modeWin=true`、两条 2 链条目 `false` | ✓ |
| ② 时间线读口 | 轴 `0:a21 / 2→声骸 / 4→霜渐 / 6→声骸`：`modeAt` 在 `0/1.999/2/3.999/4/5.9/6/99` = 霜渐/霜渐/声骸/声骸/霜渐/霜渐/霜渐/霜渐；`modeBefore` 2/4/7 = 霜渐/声骸/霜渐；游标 3 = 声骸；清表后回落配置 | ✓ |
| ③ 清层 + 切回不复活 | 切前胶卷=4 → 切走=0；切回声骸后 胶卷/变焦 = 0/1（旧层没回来、新模态层照拿）；往返后 = 4/0（重新获取才算）；**同模态切换 = 8**（只派规则不清层，走的是 4+4） | ✓ |
| ④ 旧窗不复活 + 永久条目仍在 | 延1/e21 的 30 秒窗：没切 → `[true,true]`；切了 → `[false,false]`；2 链常驻条目 → `[true,true]`（不该被删） | ✓ |
| ⑤ 新模态生效 | `effectMode` 读口：霜渐下 a11 附加霜渐 = 2 层（>0），声骸下 = 0 层 | ✓ |
| ⑥ 反向 | 删掉 `stack.juan.mode` 再切走：胶卷 = 4（**清不动**，声明即判据）；还原后恢复 | ✓ |

## 6. 静态闸（schema-check S5c-2 + phase-fields）

### 6.1 `schema-check.mjs` 新增 S5c-2「轴级事件契约」（六条硬校验）

1. 五类事件在引擎 `EVENT_KINDS` 里**逐个**有派发点，且四件接线齐全（派发器 / 导出 / 唯一调用点 / 事件行摘除点 / 同刻排序）；
2. 数据侧所有轴行（`DATA_PRESET_AXES.*` + `DATA_PLANS[].axis`）逐行查：`event` 值必须在表里、字段只许七个、
   **事件行带 `skill` 判红**（该行已被摘出播放表 ⇒ 这个技能不会命中，属于「以为多打一下实际少打」）、
   `modeSwitch` 必须有 `mode`；
3. 数据里用了 `on:"<事件类型>"` 规则 ⇒ 引擎接线必须齐（缺一件判红，与 v489 的 `shieldSelf` 同款语义）；
   反过来「轴里有事件行、却一条规则接它」→ 告警（事件只进旁路账，等于白写）；
4. `stack.<id>.mode` 必须是该角色 `CHAR_MODES` 里真有的模态名（拼错 = 永远清不到层，死字段）；
   通用块 `DATA_STATES_GENERIC[].stack.*.mode` → 告警（按受益者实例化，写死模态必错）；
5. `modeWin:true` 必须同时有 `onlyMode` 与有限 `dur`（否则永远删不到 / 删了不回来）；
6. 三处共用一份判据：本文件、`phase-fields.mjs`、`test-engine.mjs`（C666①/C667①）。

**正反自证**（改坏必须判红）：临时注入「未知类型 `damagedd`」「`modeSwitch` 缺 `mode`」「事件行带 `skill`」
「`stack.juan.mode="冰"`」「`ls_c2_gndeep` 挂 `modeWin`」⇒ schema-check **6 条硬错误、exit 1**；
还原后 `H=0`。日志 `.jxai\tmp\ev1\schema-red.txt`（临时改动已按字节还原，`git diff` 只剩本批真实改动）。

### 6.2 `phase-fields.mjs` 支持矩阵：17 → **22 档位**

新增五档 `damaged/pre`、`revive/pre`、`fieldEnter/pre`、`modeSwitch/pre`、`lockOn/pre`，字段表五档一致：
`chainMin / anyChr / excludeSelf / if / gate / icd / buff / take / gain / set / clear / seqPush / seqClear / target / targets`。
**不读**：`when`（事件没有技能上下文）、`add/use/write/field/block/settle*/append/emit/log/logEff/dmgMult/tick/say`
（都要「本次命中」上下文，写上去 = 静默丢弃 ⇒ 写了就判红）。矩阵实测：438 条 rules / 53 角色 / 22 档位 / 43 字段，exit 0。

## 7. 闸结果（逐条真实输出）

| 闸 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **全部通过（663 项）**，exit 0（基线 661 + C666 + C667） |
| `node _scripts\baseline-run.mjs` | **1200/1200 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜5262 ms；闸0 = 60 角色卡 / 374 轴卡（预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1；闸1b 三方交叉逐字相等；闸1c verified 140 张棘轮未动；闸2 反向自证 19 类全部判红 |
| `node _scripts\schema-check.mjs` | **结论：结构契约通过**，exit 0；H=0（S0/S0b/S1/S2/S3/S4/S5 全 0），W = S3 72 / S4 1（与本批前一致，未新增告警） |
| `node _scripts\migrate-fingerprint.mjs` | 命中 **4067 行**｜**差异 0 行**，exit 0；带 `--vs-archive` 再跑一次输出一致（该脚本在本仓库不打印独立 archive 段） |
| `node _scripts\phase-fields.mjs` | exit 0；22 档位 / 438 条 rules / 43 字段；**现存规则踩 ✗ 格 0 条** |

## 8. 边界与未做（明确写出来，避免被当成已完成）

1. **`fieldEnter` 不自动派发**：`initTeam` 里没有任何事件调用，t=0 行为逐位不变（派单要求）。
2. **事件规则不支持 `write`**：`write` 的四个键都要「本次命中」上下文（偏谐槽 / 目标状态 / 协奏能量回流），
   事件档一个都拿不到 ⇒ 本批不调用 `_writeDo`，写上去由 schema-check 判红。将来要支持（如「切模态回复协奏能量」）：
   `_fireEvent` 的 hooks 补 `addEnergy` + `evChr`，再把 `write` 加进五档，同一批做。
3. **没有「加事件行」按钮**：原版页面只负责「打开含事件行的方案/存档不崩、画得出来、存得住」；
   编辑入口与 Vue UI 按派单要求**不动**（EV2 侧负责 UI 写入）。
4. **`hpAfter` / `target` 目前只作表达式与旁路账**：本批没有「扣血 / 死亡判定」接线（属另一批）。
5. 未跑 `verify-all`、两档串行回归、`domtest`、`dist` 构建（派单明确不做）。
6. `__EV_LOG` / `__EV_MISS` 是旁路取证账（各限 200 / 64 条），不进任何数字、不进指纹。

## 9. 文件与提交

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | +399/-5：契约变量、派发器、时间线、播放表摘除、派发时机、UI 行模板与七处兼容 |
| `data\机制-状态.js` | +27/-6（`git diff -w`）：`stack.juan/jiao.mode`、D396 判决解除、落地形状与判据（CRLF 保持；顺带清 11 处 `\r\r\n`） |
| `data\增益-BUFFS.js` | +9/-2：三条 `modeWin:true` + 判据注释 |
| `_scripts\test-engine.mjs` | +261：C666 / C667；C427 白名单补 `mode`；C655 G 组键集合补 `mode` |
| `_scripts\schema-check.mjs` | +125：`ID_TPL_VARS` 六个事件变量 + S5c-2 六条硬校验 |
| `_scripts\phase-fields.mjs` | +20：五档字段表 + 短名 + 注释 |

提交：`parallel/ev1`，显式路径
`git add -- "鸣潮伤害模拟器.html" "data/机制-状态.js" "data/增益-BUFFS.js" "_scripts/test-engine.mjs" "_scripts/schema-check.mjs" "_scripts/phase-fields.mjs" "_work/parallel-lane-ev1.md"`