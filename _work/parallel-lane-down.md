# parallel/down · 第六个轴行事件 `down`（失去意识）＋清宵【凝识】改成「按事件停止获取 / 当拍清层」（C682）

- 工作区：`C:\002START\ww-parallel\lane-down`（独立克隆）
- 分支：`parallel/down`
- 基线：`2e323095`（`docs(ui-v2): final event offline build`）
- 派单：数字助理 2026-12-05 23:29（lane-down 收尾）
- 边界（派单原文）：**不跑** `verify-all`、**不跑**两档串行回归、**不构建** `ui-v2/dist`；
  四闸 = `test-engine` / `baseline-run` / `schema-check` / `migrate-fingerprint`，另跑 `phase-fields`；只在本克隆、不碰主仓库、未推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 新事件类型 | 引擎 `EVENT_KINDS` 从五类扩到**六类**：`damaged / revive / fieldEnter / modeSwitch / lockOn / **down**`（派单称「第七类事件」= 把已有的 `defeat` 声明触发器算作第六类、轴行事件表里 `down` 是新的第 6 项） |
| 引擎改动 | **2 处 / +7 −2 行**：`EVENT_KINDS` 加 `down`（同一个 `Mech.eventStep` 派发器，**不新增分支、不认角色名**）；原版 UI 的 `EVENT_KIND_META` 加一行「失去意识」行模板。事件仍**零命中零伤**、同刻早于命中（沿用 EV1 排程） |
| 清宵（数据） | 新增状态量 `res.downed`（`max:1`，**初值 = `axisVal('qingDown') > 0 ? 1 : 0`**）＋三条规则：`on:"down"`（置 1 + 清 `ningshi`）、`on:"revive"` / `on:"fieldEnter"`（置回 0）；三道获取门（`enter` 开战 1 层 / `defeat` 击败）与常驻清层 pre 规则一律改读 `res.downed`。**`qingDown` 轴级输入保留**（默认 0），降级为「初值 / 旧档兼容」 |
| Vue | `ui-v2/src/rotation/axisEvent.js` 的 `EVENT_TYPES` 加 `down: '失去意识'`（编辑器下拉、行摘要、轴卡/方案导入导出、`normalizeEventRow` 全部自动覆盖）；新增**零依赖**定向测试 `ui-v2/tests/axisEventDown.test.js`（2/2 通过） |
| 静态闸 | `phase-fields` 新增 `down/pre` 档（字段表与其余五档同一份 `EVENT_READS`）；`schema-check` 的 `EV_KINDS` / 事件 `write` 白名单 / `targetClear` 档位名单同步加 `down` |
| 测试 | 新增 **C682**（七组：形状 / 当拍清层 / 之后不获得 / 复活恢复 / 旧轴 0 漂移+零伤 / 同刻轴序 / 反向）；改口 4 处（C666① 六类名单、C638 失去意识规则 0→1 条、C571 三处形状判据、C657 四处判据改读 `downed`），**判据一律不放宽**。`test-engine` **674 → 675 项全通过** |
| 四闸 + 矩阵 | `test-engine` **675 / exit 0**｜`baseline-run` **1217/1217 · 漂移 0/0 · exempt 1**（闸0 60/391/296/181/288/1、闸1b 三处逐字、闸2 19/19）｜`schema-check` **H=0 · W=73（S3 72 / S4 1，未新增）**｜`migrate-fingerprint --vs-archive` 改前档 **60 角色 / 236 段 / 4229 行 / 事件 27 · 差异 0 / 硬失败 0**｜`phase-fields` **PASS · 踩点 0（450 rules / 23 档位 / 43 字段）** |
| 数值面 | **无基准卡重锁、无生成件改动**；四条 KPI 一位未动：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** |

---

## 1. 派单口径与原文

派单四条：① 新增第七类事件 `down`；② 清宵改用 `on:"down"` 停止获得凝识并清已有层，**保留 `qingDown` 轴级输入作为旧档兼容/默认**；
③ Vue 事件编辑器加入 `down`；④ 事件零伤、同刻轴序；新增 C682 覆盖「down 当拍清层 / 之后不获得 / 复活·重新入场恢复 / 旧轴 0 漂移 / 反向」。

原文（`1413.json` skill[6]【识海浩渺，尘世万千】，逐字）：

> 「清宵**失去意识**时，不会继续获得【凝识】效果，同时已有的【凝识】效果失效。」

v596（J-89）当时引擎里**没有**「角色倒地」事件源，只能用轴级输入 `qingDown`（整条轴一个值，表达不了「打一半倒地」）；
本批把「倒地」做成真事件源，并把轴级输入降级成状态量的**初值**——与绯雪的 `fxJoinAt` / `fxReviveAt`（轴级输入初始化、事件覆盖）同一原语形状。

---

## 2. 落地

### 2.1 引擎（`鸣潮伤害模拟器.html`，+7 / −2）

| 位置 | 改动 | 为什么 |
|---|---|---|
| `EVENT_KINDS`（约 6722 行） | `{ damaged, revive, fieldEnter, modeSwitch, lockOn, **down** }` | 事件类型是**声明式**的：语义全在 `DATA_STATES[*].rules` 的 `on:"down"` 条目里，引擎只多认一个类型名 ⇒ 不按角色名分叉、不写第 7 个函数 |
| `EVENT_KIND_META`（原版 UI 行模板） | 新增 `down: { label: "失去意识", tip: … }` | 方案/存档里一旦有 `down` 行，**原版页面**打开时也要画得出来（否则 `skillDef()` 返回 null → 整表白屏，EV1 已踩过） |

事件行仍然：没有 `skill` → 不命中/不显示伤害/不吃资源自动消耗/不进伤害账本（`_axisPlay` 摘除点未动）；
派发时机未动（主循环每行开头先派发「时刻 ≤ 本行时刻」的事件 ⇒ **同刻恒早于该刻任何命中**）。

### 2.2 数据（`data\机制-状态.js`，+51 / −11，**引擎 0 行**）

```js
// res（清宵）
downed: { label: "失去意识（1 = 已失去意识）", max: 1,
          init: "axisVal('qingDown') > 0 ? 1 : 0", … }

// rules（清宵）
{ on:"down",       set:{ downed: 1 }, clear:["ningshi"], … }   // 倒地那一拍：已有凝识失效
{ on:"revive",     set:{ downed: 0 }, … }                       // 恢复意识：只开门、不补层
{ on:"fieldEnter", set:{ downed: 0 }, … }                       // 重新入场：同上
```

三道门与常驻护栏（**判据从轴级输入换成一个状态量**，读数与旧档逐位不变）：

| 规则 | 改前 | 改后 |
|---|---|---|
| `on:"enter"` 开战 1 层 | `axisVal('qingDown') <= 0` | `res.downed < 1` |
| `on:"defeat"` 击败获取 | `… && axisVal('qingDown') <= 0` | `… && res.downed < 1` |
| `on:"hit"/pre` 常驻清层（任何角色出手前） | `axisVal('qingDown') > 0 && res.ningshi > 0` | `res.downed > 0 && res.ningshi > 0` |
| 首击（`hit/after`） | `res.ningshi > 0 && …` | **未动**（凝识为 0 时天然不挂层） |

`DATA_AXIS_FIELDS._axis.qingDown` 保留（`select 0/1`、默认 0），label 改为「清宵·失去意识（初值）」，note 写明「倒一半再醒请插轴行事件 down / revive」。

### 2.3 静态契约

- `_scripts/phase-fields.mjs`：`PHASE_READS` 新增 `"down/pre": EVENT_READS`（与其余五档**同一份数组**，17 字段）、`WHEN_SUBKEY_ONLY` 加 `down/pre`、矩阵短名 `down`。
- `_scripts/schema-check.mjs`：`EV_KINDS` 加 `"down"`；事件 `write` 白名单（`_eventWrite`）与 `write.targetClear` 的事件档名单各加 `down`；提示文案同步。

### 2.4 Vue（`ui-v2`）

| 文件 | 改动 |
|---|---|
| `src/rotation/axisEvent.js` | `EVENT_TYPES` 加 `down: '失去意识'`（`normalizeEventRow` 的合法性判据、`eventLabel`、`eventSummary`、`AxisEventDialog` 下拉、`AxisRowFields` 行显示、`importAxisCard` 轴卡导入全部走这一份表 ⇒ 一处改动全链生效） |
| `tests/axisEvent.test.js` | 测试名「五类」→「六类」（选项断言本来就按 `Object.keys(EVENT_TYPES)` 逐个比，未放宽） |
| `tests/axisEventDown.test.js`（新增） | **零依赖**（不 import vue/vite ⇒ 无 `node_modules` 也能真跑）：⑴ `down` 的行契约（可选 target/note/hpAfter、拒收拼错/带 skill/负时间）；⑵ 生产件源码锚：引擎 `EVENT_KINDS` 恰好六类且末位是 `down`、原版 UI 有「失去意识」行模板 |

**实测**：`cd ui-v2 && node --test tests/axisEventDown.test.js` ⇒ `tests 2 / pass 2 / fail 0`（原文见 §9）。
⚠ `ui-v2` 全量测试本克隆**跑不了**：缺 `ui-v2/node_modules`（`vite`/`vue` 未安装）。按派单本批**不构建** dist、不跑 ui-v2 全量 ⇒ 只跑上面这支零依赖定向测试 + C682 的 Vue 源码锚。

---

## 3. 实测（C682 七组，全部来自生产件）

| 组 | 判据 | 实测 |
|---|---|---|
| ① 形状 | 类型表/状态量/三条规则/三道门/轴级输入/矩阵档位/三处源码锚 | 类型表 `["damaged","revive","fieldEnter","modeSwitch","lockOn","down"]`；`downed` `max=1`、`init="axisVal('qingDown') > 0 ? 1 : 0"`；`down` 规则 `set{downed:1}+clear["ningshi"]`、`revive`/`fieldEnter` 各 `set{downed:0}`；门 `enter=res.downed < 1`、`defeat=… && res.downed < 1`、`pre=res.downed > 0 && res.ningshi > 0`；`down/pre` 档 17 字段；`schema-check` 的 `EV_KINDS` 与 Vue 的 `EVENT_TYPES` 都含 `down` |
| ② **当拍清层** | 直接调 `Mech.eventStep`（不经模拟尾部读数） | `{n:1,d:0,u:30}` → `{n:0,d:1,u:30}`：凝识**在倒地那一拍**清 0、`downed` 置 1、**到期时刻不重置**、事件账 `kind:"down"` `rules:1` |
| ③ **之后不获得** | 击败路径（`Mech.onDefeat`）+ 真轴首击臂 | 倒地后击败 ⇒ 凝识仍 **0**；首击臂 `锁定/标记/凝识`：无倒地 `4,1,1` vs 倒地后 `3,0,0`（只剩余弦剑 3 层）；**主体换成丹瑾** ⇒ 清宵不受影响 `4,1`（事件按主体派发） |
| ④ **复活 / 重新入场恢复** | `revive` 与 `fieldEnter` 两臂 | 两臂 `{d:0,n:0}` → 击败路径重新给 **9** 层（`until 34`）：恢复的是**获取资格**，恢复瞬间**不凭空补层**（原文只给「失去意识」这一向） |
| ⑤ **旧轴 0 漂移 + 零伤** | 无事件旧轴 / `qingDown=1` 旧口径 / 纯事件轴 / 真轴插两行 | 旧轴 `凝识/锁定/首击标记/downed = 1,4,1,0`、`hits 3`、`until 30`（v596 读数逐位不变）；`qingDown=1` ⇒ `0,3,0`；纯事件轴 `hits 0 / cum 0 / eff 0`；真轴插 `down`+`revive` 两行 ⇒ 命中 `3→3`、累计 `6011.51894231912 → 6011.51894231912`（逐位相同） |
| ⑥ **同刻轴序** | 同一刻的 `down` 写在命中行**前** vs **后** | 两臂 `锁定 3 / 凝识 0`、累计 `3386.3419467712565` 逐位相同、事件账相同 ⇒ **事件恒早于同刻命中**，与轴序无关 |
| ⑦ 反向（内存改声明、跑完逐位还原） | 三臂 | 摘 `on:"down"` ⇒ `{n:1,d:0,rules:0}`（不清层）；摘 `revive`/`fieldEnter` ⇒ 倒地不复位（击败 `{d:1,n:0}`）；摘 `defeat` 的 `res.downed < 1` ⇒ 倒地照给 `{d:1,n:9}`；还原 `JSON 逐位相同=true`；未知类型 `downn` ⇒ `__EV_MISS=["downn"]`、不派发 |

---

## 4. 反向自证

### 4.1 文件级两发（独占窗口，跑完按字节还原）

| 发 | 改坏 | 结果 | 还原 |
|---|---|---|---|
| A | 引擎 `EVENT_KINDS` 摘掉 `down:` | `test-engine` **失败 2 项 / 675**：唯一两项 = **C666**（①类型表只剩五类）+ **C682**（②③④⑥⑦ 假：倒地拍 `{n:1,d:0,u:30}→1,0,30` 不清层，事件被拒收）；**旧轴臂仍 true** | `1282872 B / sha256 3AE239258B607E1B… / CRLF 0`（逐位还原） |
| B | `data\机制-状态.js` 删掉整条 `on:"down"` 规则 | `test-engine` **失败 2 项 / 675**：**C638**（`失去意识事件规则=0`）+ **C682**（②③④⑥⑦ 假）；旧轴臂仍 true | `784313 B / sha256 93E9B40F64C9C741… / CRLF 8722`（逐位还原） |
| C | `data\方案-预设.js` 往 `jin` 轴插一条 **合法** `{event:"down"}` 行 | `schema-check` **exit 0 / 结构契约通过**（`down` 已是合法类型、清宵有规则接它 ⇒ 不告警） | — |
| D | 同一行再加 `"skill":"a01"` | `schema-check` **exit 1**，恰好 2 条硬错误（同一注入的两个面）：`事件行有未知字段 "skill"` + `事件行同时写了 skill` | `41095 B`（与备份逐位一致） |

### 4.2 内存级三发（写在 C682 ⑦ 里，每次全量跑都会执行）

摘 `on:"down"` / 摘 `revive`+`fieldEnter` / 摘 `defeat` 的 `res.downed < 1` —— 见 §3 ⑦，读数与还原判据都进了常驻断言。

---

## 5. 四闸 + phase-fields 原文

| 闸 | 命令 | 结果 |
|---|---|---|
| 1 | `node _scripts\test-engine.mjs` | **`全部通过 (675 项)`** / exit 0（674 → 675 = +C682） |
| 2 | `node _scripts\baseline-run.mjs` | **`1217/1217 通过 ｜ 权威漂移 0 条 ｜ 未核漂移 0 条 ｜ exempt 1 条`** / exit 0（闸0 `60 角色卡 / 391 轴卡（预设 4）/ 单技能 296 / 对比 181 / 注入 288 / exempt 1`、闸1b 三处逐字 `1091341`·`2319469`、闸2 19/19） |
| 3 | `node _scripts\schema-check.mjs` | **`结论：结构契约通过`** / exit 0；`S0…S5` **H 全 0**，W = S3 72 / S4 1（与本批前一致） |
| 4 | `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\down\pre\fp-archive-down-pre.json` | **`结果：60 角色 / 236 段轴 / 4229 行逐行比对 ｜ 事件 27 条 ｜ 差异行 0（登记 0 / 未登记 0）｜ 硬失败 0`**；内部等价 `合计：命中 4229 行 ｜ 差异 0 行` |
| 附 | `node _scripts\phase-fields.mjs` | **`RESULT: PASS —— 踩点 0 条`**；`450 条 rules（通用块 12 条 / 6 个块）／ 53 个已声明角色 ／ 23 个档位 ／ 43 个字段` |

改前基线（同一克隆、同一命令）：`test-engine` **674**｜`baseline-run` **1217/1217**｜`schema-check` **H=0 W=73**｜指纹档 `down-pre`（420 之前拍：**60 角色 / 236 段 / 4229 行 / 事件 27**）｜`phase-fields` **447 rules / 22 档位**。

---

## 6. 旧轴 0 漂移与覆盖面（D205 三问）

1. **数学面上的 0 漂移**：`res.downed` 的初值只读 `axisVal('qingDown')`，而现有 391 张轴卡 / 预设 / 方案里 `qingDown` 全缺省（=0）⇒ `downed ≡ 0`，三道门与清层规则的布尔值与改前**逐位相同**。
2. **闸的实测**：`baseline-run` **1217/1217 · 漂移 0**（无重锁）；`migrate-fingerprint --vs-archive` **4229 行 · 差异 0 · 硬失败 0**（236 段含事件 27 条）；四条 KPI 一位未动。
3. **三条闸各吃到什么**（照 D205 逐条点名）：

| 闸 | 本批改动能被它看见吗 | 说明 |
|---|---|---|
| 指纹（4229 行） | **看不见数值变化**（0 差异 = 条件不达：现有指纹轴没有 `down` 事件、`qingDown` 全 0），但它守住了「**没被我改坏**」 | 事件行的逐字判据（`rules/cleared/windows/…`）由 evcov2 批的 236 段/27 事件承担 |
| 基准卡（1217） | **看不见**（没有含 `down` 的卡；本批**不新增卡**，派单未要求，且「事件行零伤」由 C682 ⑤ 用真轴插行逐位相等证明） | 若要卡网也吃到，需一条「清宵倒地→复活→击败」输出轴（下批候选） |
| 断言（C682） | **吃得到**：类型表/状态量/三条规则/三道门/当拍清层/之后不获得/复活恢复/同刻轴序/三臂反向 | 反向自证已实测：摘类型名 ⇒ C666+C682 红；摘规则 ⇒ C638+C682 红 |

---

## 7. 测试改动清单（判据一律未放宽）

| 测试 | 改什么 | 依据 |
|---|---|---|
| **C682（新增）** | 七组（见 §3）+ 三处源码锚 | 本批 |
| C666 ① | 类型表名单从「恰等于五类」改成「恰等于**六类**（末位 `down`）」；测试名「五类派发」→「六类派发」 | 类型表真的长了（多一个/少一个仍红） |
| C638 | 「失去意识事件规则 = **0** 条」→「= **1** 条且清 `ningshi` 的也是 1 条」 | C682 接上真事件源；判据从「缺失」翻成「恰一条且清层」 |
| C571 ⑦ | `enter` / `down`（清层）/ `defeat` 三处形状判据里的变量名 `qingDown` → `downed`（条数 1/1/1 不变） | 门改读单一状态量 |
| C657 ①⑦ | `downRule` / `defGate` / R-D 定位 / `hasDown` 四处定位串改成 `downed`；头注释补 C682 改口说明。**读数断言（0/3、1/4、锁定 7…）一字未动** | 同上 |

---

## 8. 边界与未做（如实登记）

1. **`down` 是「事件源」，不是「死亡系统」**：它只派发声明规则，不改 HP、不判死亡、不影响命中（HP 仍由 C677 的 `hpAfter` 旁路账表达，两者互不接线）。
2. **恢复只开门、不补层**：`revive` / `fieldEnter` 把 `downed` 置 0；凝识要重新获得只能走原文给的「击败带心识锁定的目标」那条路（不凭空给「进入战斗时」那 1 层）。
3. **★ 已知时序边界（本批不改，建议集成会话登记 J-131）**：`enter`（进战作用点）的**执行点**仍在主循环第一行的行首（`_combatAt=[0]`），而事件派发在那之前 ⇒ 若把 `down` / `revive` 写在**第一条命中行之前**：
   - 「先倒地、再开打」⇒ 压掉 t=0 的开战 1 层（与语义一致，可接受）；
   - 「先倒地、再**复活**、然后才开打」⇒ `enter` 反而在复活之后执行，会多给 1 层（语义上应为 0）。
   **本批不修**：改它要把 `Mech.enter` 整体前移到事件派发之前，会影响所有 `enter` 规则的相对次序（清宵 / 达妮娅 / 心 / 景燃 四家），与派单要求的「旧轴 0 漂移」冲突。C682 的所有臂都把 `down` 写在开战之后（真实战斗里倒地必然在开打之后），该边界未进断言、只在本节与 `data\机制-状态.js` 的 `downed` 注释里写明。
4. **事件只按主体派发**：`on:"down"` 没有 `anyChr` ⇒ 只有「清宵倒地」才清她的凝识；别的角色倒地（`chr` 非清宵）不会碰她（C682 ③「主体换成丹瑾」臂钉住）。
5. **`ui-v2` 全量测试未跑**（缺 `node_modules`，派单也不构建 dist），只跑了零依赖定向测试 2/2 + C682 的 Vue 源码锚。
6. 未跑 `verify-all`、未跑两档串行、未跑 `domtest`、未构建 `ui-v2/dist`、未碰主仓库、未推送。

---

## 9. 材料

- 日志（全部在 `.jxai\tmp\down\logs\`）：`te-pre.txt` / `te-final.txt` / `base-pre.txt` / `base-final.txt` / `schema-final.txt` / `phase-final.txt` / `fp-pre.txt` / `fp-final.txt`；反向 `rev-engine.txt` / `rev-data.txt` / `schema-rev-ok.txt` / `schema-rev-bad.txt`。
- 指纹档：改前 `--archive-out .jxai\tmp\down\pre\fp-archive-down-pre.json`（tag `down-pre` / git `2e32309` / 60 角色 / 236 段 / 4229 行 / 事件 27）。
- 探针：`.jxai\tmp\down\probe-down.mjs`（行为矩阵）、`probe-c682.mjs`（C682 预案逐组）、`probe-defeat.mjs`（击败派发的 `targetState` 归属，本批用来解释「多怪臂为什么不能靠第二只怪测击败」）。
- 还原备份：`.jxai\tmp\down\pre\{html-pre-rev.html, state-pre-rev.js, preset-pre-rev.js}`（反向自证现场，逐位还原用）。
- 新测试原文：`cd ui-v2 && node --test tests/axisEventDown.test.js` ⇒ `✔ 失去意识（down）是事件类型之一…` / `✔ 生产件源码锚…` / `tests 2 / pass 2 / fail 0`。
- 提交：`parallel/down`，显式路径（见 §10）。

## 10. 提交文件清单（显式路径）

```
git add -- "鸣潮伤害模拟器.html" "data/机制-状态.js" \
           "_scripts/test-engine.mjs" "_scripts/schema-check.mjs" "_scripts/phase-fields.mjs" \
           "ui-v2/src/rotation/axisEvent.js" "ui-v2/tests/axisEvent.test.js" "ui-v2/tests/axisEventDown.test.js" \
           "_memory/MEMORY.md" "_memory/WORKLOG.md" "_work/parallel-lane-down.md"
```