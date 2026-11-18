# 91 · 迁移批 4-5：UI 字段 schema + 两个状态机对象（引擎按角色名分支清零）

> 版本 **v419**（2026-11-19）｜提交 **`e6614fc`**｜性质：**等价迁移 + 一处「死代码删除」**（一位数字没动）
> 依据：数字助理 2026-11-19 04:34 派单（`机制交流\64-引擎角色分支盘点与迁移方案.md` §6.1「清零剩余 4 项」的第 1、2 项）
> 前序：`机制交流\90-迁移批4-4声明式效应结算.md`（v418，心的电磁侧四件事）
> 纪律登记：`机制交流\26-声明化迁移台账.md` **§4.29 D104~D107**

---

## 0. 结论（先看这段）

| 问题 | 答案 |
|---|---|
| UI 菲比输入块（`chrCN(row.chr) === "菲比"`） | **搬完**。改成「`DATA_AXIS_FIELDS` 声明 + `AxisFieldsHtml` 渲染 + `AxisFieldsApply` 写回」；UI 里运行时零角色名；加字段只改数据（C384 用**合成声明**现场证明） |
| 莫宁 `hg`（偏谐值槽） | **参数下沉、宿主保留**：5 个数字（max/gain/lockout/谐振场 +50%·25s）搬进 `DATA_HARM_GAUGE`，引擎只剩纯函数 `harmGaugeDefaults()`；宿主 `hg`（目标级共享状态）**必须留引擎**，理由见 §3.2。顺带删掉两个死代码：`MONING`（自 v401 起无人读）、`moFieldBuffs()`（条目 v366 已删） |
| 丹瑾 `resLayers`（轴行资源列） | **本来就 0 处角色名**（引擎只传参、`DATA_MODS` 判门槛）→ 本批做的是把「这一列填的是什么」**命名**下沉：`DATA_AXIS_RES_COL`（7 角色：丹瑾 彤华 / 赞妮 焰光 / 达妮娅 黯核 / 心 霆心域 / 景燃 命火 / 爱弥斯 即刻响应 / 陆·赫斯 日髓能流） |
| **「执行代码里按角色名的机制分支」** | **0 处**（B1 机制分支 0 / B2 额外命中族 0 / B3 角色查找族 0 / B4 `axisChrs.has` 0）。原始文本口径还有 5 处，**全部落在注释里**，逐条列出（§5） |
| 逐位等价 | 指纹 **2928 行、差异 0**，迁前/迁后存档 **逐字节相同**（SHA256 `D795ADDA…`）；两条基线 **一位没动**（1,091,342 ｜ 2,392,877）；基准卡 **860/860 零重锁** |
| 测试 | **388 项全绿**（386 → 388：+C384 轴行字段 schema / +C385 偏谐槽参数下沉+分支清零；改写 C37 / C201 / C367） |
| 数据契约 | `schema-check` **S0~S5 全 H=0**（S3 W74 / S4 W1 / S5 W0，**W 未新增**）；**6 条新契约反向实测全部退出码 1** |
| 27 号 | 执行代码·按角色名机制分支 **0 处**；状态机（引擎）**0 角色 / 0 个对象**；`buffMap.set` 26 → 25（删掉死代码里的那一行） |
| **能不能宣布「引擎里按角色名的机制分支清零」** | **能**（口径见 §5.1，可复现命令 `node _scripts\audit-role-branches.mjs`，退出码 0）。但「以后改角色只动 `data\`」**还差 2 项半**：同奏系统 10 处链数门槛、6 处 `_mech.get("<字面量>")` 只读视图、29 处槽位派生常量（§7） |

---

## 1. 本批做了什么（三件事）

| # | 对象 | 旧形状 | 新形状 |
|---|---|---|---|
| 1 | **UI 菲比输入块**（64 号 §6.1 剩余 ①） | `const feiHtml = chrCN(row.chr) === "菲比" ? \`…两个 input id=manFeiQy/manFeiFy…\` : "";` + `applyManualModal()` 里 `if (_fq) row.qy=…; if (_ff) row.fy=…;` + `currentAxis()` 里写死 `qy:` / `fy:` 两个键 | 数据表 `DATA_AXIS_FIELDS` + 三个纯函数（`axisFieldsDecl` / `AxisFieldsHtml` / `AxisFieldsApply`）；`currentAxis()` 按声明通用拷贝 |
| 2 | **莫宁 `hg`**（偏谐值槽·谐振场，§6.1 剩余 ②） | `const HARM_GAUGE = { max:100, gain:3.2, lockout:5, fieldBoost:0.5, fieldDur:25 }` 5 个数字写死在引擎；另有两个死常量对象 | `window.DATA_HARM_GAUGE`（含 `field:{owner:"莫宁", boost:0.5, dur:25, why}`）+ 引擎纯函数 `harmGaugeDefaults(def)` 拷贝成运行时对象；`MONING` / `moFieldBuffs()` **物理删除** |
| 3 | **丹瑾 `resLayers`**（轴行资源列，§6.1 剩余 ②） | 引擎传参（本来就没有角色名），但「这一列对这个角色是什么」只有今汐写过（`DATA_RES_GAIN.今汐.resName`），其余角色在界面上全叫「资源」 | 新表 `window.DATA_AXIS_RES_COL`（7 角色命名 + 原文出处）；`resNameOfChr()` 按「技能 resName > 获取侧 resName > 本表 > 『资源』」取值 |

**没有动的**：引擎的机制解释器（`window.Mech`）、`DATA_STATES` 的任何规则、任何技能倍率/资源数值、两条预设轴。

---

## 2. 字段 schema 的设计与用法（`DATA_AXIS_FIELDS`）

### 2.1 声明形状

```js
// data\机制-状态.js
window.DATA_AXIS_FIELDS = {
  "菲比": {
    title: "菲比资源（本行起始值；进入赦罪/告解会消耗祈愿）",
    hint:  "祈愿：普攻/闪避反击/共鸣技能命中获取；福音：共鸣解放回复；z21 消耗 30（赦罪 15）。",
    fields: [
      { key:"qy", row:"qy", label:"祈愿", type:"int", min:0, max:100, def:100, note:"…（★待拍板 Q6-1：原文 120）" },
      { key:"fy", row:"fy", label:"福音", type:"int", min:0, max:100, def:0,   note:"…（★待拍板 Q6-2：原文 60）"  },
    ],
  },
};
```

| 字段 | 含义 | 与谁对齐（**机检**，不是自觉） |
|---|---|---|
| `key` | 字段名 = 资源键 | 必须是 `DATA_STATES[角色].res` 的键（拼错 = 取不到初值） |
| `row` | 写回哪个**轴行属性** | 必须等于 `DATA_STATES[角色].initFromAxis[key]`（引擎 `Mech.seedAxis` 按同一张映射取初值 → 两处必须同一个键） |
| `label` | 中文标签（游戏术语） | 若 `res[key].label` 存在则必须逐字相同 |
| `type` | `"int"`（步进 1）｜`"number"` | 枚举 |
| `min` / `max` | 取值范围 | `max` 必须等于 `res[key].max`；且 `min ≤ def ≤ max` |
| `def` | 默认值（轴行没填时输入框显示的初值） | 必须等于 `res[key].init`（数字时） |
| `note` | 备注（待拍板 / 原文出处） | 自由文本 |

> **为什么要有这张表，而不是直接从 `DATA_STATES.res` 推出来**：
> 「哪些资源**允许在轴行手填**」是**编辑面**的决定，不是资源本身的属性（菲比的赦罪/告解也是资源，但它们是状态、不该有输入框）。
> 表里只放「可编辑的那几个」，其余数字**与 `res` 机检对齐** → 既能一眼看出编辑面，又不会出现两份不一致的数字（26 号 **D98**）。

### 2.2 三个纯函数（引擎/UI 侧，`鸣潮伤害模拟器.html`）

| 函数 | 作用 | 边界 |
|---|---|---|
| `axisFieldsDecl(chr)` | 取该角色的字段声明（没有 = `null`） | 按 `chrCN(chr)` 精确匹配；不认识任何角色名 |
| `AxisFieldsHtml(row)` | 按声明渲染输入块（`id="axf_<row>"`、`min/max/step` 全部来自声明） | 轴行没值 → 用 `def`；没有声明 → 返回 `""`（不渲染） |
| `AxisFieldsApply(row, get)` | 按声明写回轴行：`get(f)` 取输入框原值，夹到 `[min,max]`、`int` 取整 | `get` 返回 `null/undefined` = **本字段不改**（= 旧代码 `if (_fq)`）；`NaN`/空串 = **0**（= 旧代码 `parseFloat(v) \|\| 0`，**不要**改成「回落默认值」） |

另外 `currentAxis()` 里加了 `_axisRowFieldValues(row)`：把声明里的 `row` 键从 UI 轴行原样带到引擎轴行（旧写法是写死 `qy`/`fy` 两行）。

### 2.3 以后加一个手填字段要做什么（**只改数据**）

1. `DATA_STATES.<角色>.res.<新键>` 写资源（`label / max / init / note`）；
2. `DATA_STATES.<角色>.initFromAxis.<新键>` 写「取轴行哪一列」；
3. `DATA_AXIS_FIELDS.<角色>.fields` 加一条（`key/row/label/type/min/max/def`）；
4. `node _scripts\schema-check.mjs`（对账）+ `node _scripts\test-engine.mjs`（C384 会盯着通用路径）。

**HTML 一行不用改**。C384 的第 ⑤ 组断言就是现场造一份**合成声明**（`{chr:"测试轴字段", fields:[{key:"k1",row:"r1",...}]}`）→ 立刻能渲染、能写回、删掉即消失。

### 2.4 等价性怎么证明（这一项改的是 UI，动不到数字，但必须证明「动不到」）

| 层 | 证据 |
|---|---|
| 引擎 | `migrate-fingerprint --rows` **2928 行 0 差异**（迁前/迁后存档逐字节相同，§4） |
| UI 轴 → 引擎轴（`currentAxis()`） | 两条预设基线的 `C5` **一位没动**（`recalc()` 走的就是 `currentAxis()`，见引擎 13000 行的 `const axis = currentAxis()`）；另外 C384 直接断言「轴行 `qy:77, fy:3` → `currentAxis()` 带出 `77/3`」 |
| 渲染/写回 | C384 的 ①~④：声明形状、与 `DATA_STATES` 对账、渲染（含默认值）、写回（夹区间 / 清空=0 / 输入框不在=不改 / 没声明=一个字段也不碰） |
| 真实弹窗 | 手工跑 `applyPlan('plan_zanfei') → openManualModal(菲比行)`：`manualBody` 里出现 `axf_qy` / `axf_fy` / 「祈愿」「福音」，旧 id `manFeiQy` **0 命中** |

---

## 3. 两个状态机对象的处置

### 3.1 处置表

| 对象 | 能迁的（→ 数据） | 必须留引擎的 | 为什么必须留 / 去名后的形状 |
|---|---|---|---|
| **莫宁 `hg`**（偏谐值槽） | `max` / `gain` / `lockout` / 谐振场 `boost 0.5` / `dur 25` → `DATA_HARM_GAUGE`（含 `field.owner="莫宁"` 归属登记与原文出处） | 宿主对象 `hg = {v, lockUntil, fieldUntil, exec, blocked, peak}` + 三处写入（处决清零+锁定、声明侧 `field:{harm}` 开窗、`write.harmGauge` 写满） | 槽是**目标级共享状态**：处决合法性要逐击判定、处决后进 5 秒真空、`write.harmGauge` 要跨系统写、面板/存档要能改回。声明侧只该给**参数**（本表）与**开窗时机**（`DATA_STATES.莫宁` 的 `field:{harm:"t + 25"}`）。**引擎里 0 处角色名**（`owner` 只在数据里，schema S5 校验它「必须有对应的 `field:{harm}` 规则」） |
| **丹瑾 `resLayers`**（轴行资源列） | 「这一列是什么」→ `DATA_AXIS_RES_COL`（7 角色；纯展示，不进计算） | `resLayers` 参数本身（`Engine.Damage.hit` 第 6 参 → 声明侧 `resCol`） | 它是**行级输入**（同一条轴里每行可以填不同层数），而 `Mech.seedAxis` 只按「该角色的第一行」给**状态**赋初值 —— 两者语义不同，不能互相替代（26 号 D86 的同类坑）。所以列只能是引擎输入，命名放数据 |

### 3.2 「为什么 `hg` 必须留引擎」展开（写清，避免下一批误删）

1. **处决是逐击事件**：`hg.v < max − 1e-9` 判「未满被挡」，`hg.lockUntil` 判真空期，`hg.exec / blocked / peak` 是账本 —— 这些都在事件循环里，声明侧只有「规则」而没有「事件计数器」原语。
2. **三个写入者属于三个系统**：引擎（谐度破坏命中）、声明侧（`field:{harm}` 开窗）、声明侧（`write:{harmGauge:"max"}` 写满）。声明侧能写的只有「参数化的那两件事」，剩下的必须在宿主里。
3. **面板与存档**：界面能直接改 `max/gain/lockout`，存档 `HG:{max,gain,lockout}` 要能还原 —— 数据表是**初值**，运行时对象必须可变（`harmGaugeDefaults` 拷贝一份，不回写数据）。
4. 因此本批只做「**参数下沉 + 去名**」，并把「谁的效果开这个窗口」登记进数据（`field.owner`），没有硬造一个「偏谐槽原语」。

### 3.3 顺带删掉的两个死代码（属于同一批「清干净」）

| 死代码 | 证据 | 处理 |
|---|---|---|
| `MONING = { jingMax, xiangMax, gain, wideDur, fieldDur, jingSkills, xiangSkills }` | 自 v401 起**无人读**（莫宁的每段回复量早在 `DATA_STATES.莫宁.res.jingGain / xiangGain`） | 物理删除；测试 C37 / C201 里那句「顺手把 `MONING.gain` 也改一下」的防御性写法一并删掉（真旋钮一直是 `res.*Gain.init`） |
| `moFieldBuffs(buffMap, t)`（3 条 `mo_r1_*`） | 条目在 v366 已删（v402 已判明无用途），函数从此无人调用 | 物理删除 |

> `buffMap.set` 计数 26 → 25 就是这两处之一留下的（27 号会自动跟着变）。

---

## 4. 逐位等价证据

| 项 | 迁前存档 | 迁后存档 | 结论 |
|---|---|---|---|
| `migrate-fingerprint --rows`（全库 13 条等价轴） | `_backup\v419-迁移批4-5UI字段schema与状态机收尾\fp\fp-pre.txt`（3120 行，其中**命中行 2928**） | `…\fp\fp-post.txt`（同 3120 行 / 2928 命中） | **逐字节相同**：两边 SHA256 都是 `D795ADDAC2588BC96A36BA07056684414A49AF6ABC86204F462BCD7E03CF7BC5`；`Compare-Object` 差异 **0** |
| `baseline-run.mjs`（51 角色 / 860 张卡） | `…\fp\baseline-pre.txt` | `…\fp\baseline-post.txt` | **860/860 通过、漂移 0 条、零重锁**；两文件只有「生成时间/用时」两行不同，**860 张卡的数值行一行不差** |
| `C5` 两条预设基线 | — | — | **今折守 1,091,342 ｜ 赞菲光 2,392,877 一位没动** |

> 为什么这一批「应该 0 差异」：三件事全是「把参数/文案/渲染搬位置」，没有一处改数值或改结算顺序。
> `HARM_GAUGE` 的 5 个数字搬进数据后**数值相同**（C385 断言 `HARM_GAUGE.* === harmGaugeDefaults(DATA_HARM_GAUGE).*`），
> 谐振场那条 `field:{harm}` 规则一行未动（只把 `boost` 从引擎常量改成数据字段）。

---

## 5. 真实扫描口径下的清零结论

### 5.1 口径（可复现，不靠「看着像」）

```powershell
cd C:\002START\鸣朝伤害模拟器2
node _scripts\audit-role-branches.mjs          # 退出码 0 = B1~B4 全 0；--json 机器可读；--strict 连 N1 也要求 0
```

口径三条（写在 `_scripts\role-branch-scan.mjs` 的文件头，测试 C385 用**同一个函数**，所以「报告里的数字」= 「测试守的数字」）：

1. **只扫内联 `<script>` 块** —— 引擎与 UI 的执行代码都在里面；HTML/CSS 正文不参与（正文里一句 `don't` 就足以把「剥注释」的写法带进未闭合字符串，本批实测踩过）。
2. **注释按行判定**：行首（trim 后）以 `//`、`/*` 开头的行，以及 `/* … */` 块内的行 = 注释，不计；代码行行尾的注释**保守算作代码**（宁可多算，不少算）。
3. **raw 与 code 双计**：`raw − code` = 「只在注释里出现」的条目，脚本会把行号与原文摘出来 —— 换口径不会让差异悄悄消失。

### 5.2 旧值 → 新值（v418 → v419）

| 口径 | 是什么 | 迁前 | 迁后 |
|---|---|---:|---:|
| **B1** `chrCN(…) === "角色"`（执行代码） | 按角色名的机制分支（主力口径） | **1**（UI 菲比输入块） | **0** |
| B1（原始文本，含注释） | 同上，但连注释一起数 | 3 | 5（+2 = 本批新增的两行**说明性注释**：一处写「旧代码长什么样」、一处写「这里以前是菲比专用块」） |
| **B2** `_cnE === "角色"`（额外命中族） | v398 起单列 | 0 | 0 |
| **B3** 角色查找族 `.find(function … chrCN(…) === "角色")` | 跨系统桥取槽位；v416 起改读 `DATA_BRIDGES.slots` | 0 | 0 |
| **B4** `axisChrs.has("角色")` | 轴内「有没有我」的硬编码 | 0 | 0 |
| **N1** `_mech.get("<字面量>")` | **数据键只读视图**（不是分支） | 6 | **6**（陆·赫斯 / 爱弥斯 / 莫宁 / 锁暝 / 清宵 / 达妮娅）— 登记为剩余项 ④ |
| **N2** 槽位派生常量 `xinKey/xinName/xinChain/suoKey/suoName/suoChain` | 由 `DATA_BRIDGES.slots` 驱动 | 29 | 29 |
| 引擎状态对象（27 号人工表 `STATES`） | 角色专属状态机 | 2 角色 / 2 个（莫宁 `hg`、丹瑾 `resLayers`） | **0 / 0** |
| UI 层角色名分支 | 64 号 §6 的「UI 3 处」 | 1（菲比） | **0** |

### 5.3 能宣布什么、还剩什么

**能宣布**（并且现在有两条独立守门：`audit-role-branches.mjs` 退出码 + 测试 C385）：

> 引擎与 UI 的**执行代码**里，**没有一处**「按角色名的机制分支」（B1~B4 = 0）。
> 角色名只出现在三类**数据**里：`DATA_STATES / DATA_MODS / DATA_BRIDGES / DATA_FIELDS / DATA_AXIS_*`、
> 技能面板与技能库（`CHARS` / `SKILLS` / `CHAR_DB`）、以及注释。

**还剩**（不是分支，但确实是「改角色还要动 HTML/引擎」的地方，见 §7）：

1. 同奏系统 **10 处链数门槛**；
2. 6 处 `_mech.get("<字面量>")` 只读视图；
3. 29 处槽位派生常量（读的是 `DATA_BRIDGES` 的槽位，但门槛判断仍在引擎）。

---

## 6. 校验结果

| 项 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **388 项全绿**（386 → 388：+C384 / +C385；改写 C37 / C201（`MONING` 删除）、C367（菲比输入块改成断言「执行代码 0 命中」—— 原来那句裸正则靠注释里的字面量**恒真**，等于没守）） |
| 两条预设基线 | 今折守 **1,091,342** ｜ 赞菲光 **2,392,877** —— 一位没动 |
| `node _scripts\baseline-run.mjs` | **860/860 通过**，权威漂移 0 / 未核漂移 0 / 不适用 1，**零重锁** |
| `node _scripts\migrate-fingerprint.mjs` | **2928 行、差异 0 行**（行数只增不减：与 v418 持平，本批无新增轴） |
| `node _scripts\schema-check.mjs` | **S0 H0 W0 ／ S1 H0 W0 ／ S2 H0 W0 ／ S3 H0 W74 ／ S4 H0 W1 ／ S5 H0 W0**（**W 未新增**），退出码 0 |
| 6 条新契约反向实测 | ① 菲比 `qy.max` 改 120 → `H/S5 …max=120 与 res.qy.max=100 不一致`，退出码 **1**；② `row` 改 `qy2` → `…与 initFromAxis.qy="qy" 不一致`，**1**；③ `key` 改 `qyy` → `…不在 DATA_STATES.菲比.res 里（可用：qy/fy/shuzui/gaojie）`，**1**；④ 两个字段写同一个 `row` → `…与 initFromAxis.fy="fy" 不一致` + 重复 row，**1**；⑤ `DATA_HARM_GAUGE.field.dur = 0` → `…必须是正数（秒）`，**1**；⑥ `DATA_AXIS_RES_COL` 角色名写「丹谨」→ `…不是已知角色`，**1**。**全部还原后退出码 0、文件与迁前逐字节相同** |
| `node _scripts\audit-duplicates.mjs` | ⑥ = **0**（zone 未被引擎处理）｜⑦ = **0**（死引用技能 code） |
| `node _scripts\audit-scale-basis.mjs` | 退出码 0（「✓ 全部对上」） |
| `node _scripts\audit-coverage.mjs` | 已重生成 `机制交流\27-覆盖矩阵.md`（见下） |

**27 号的两处口径变化（都不是回归，要说清）**

| 行 | 迁前 | 迁后 | 说明 |
|---|---|---|---|
| 执行代码·按角色名机制分支 | 2 处（旧口径按字面量全文匹配） | **0 处** | 旧口径把 1 行历史注释算成 1 处分支（折枝那条「原来这里两行 … 已删」），所以「清零」永远差 1 |
| 状态机（引擎） | 2 角色 / 2 个对象 | **0 / 0** | 莫宁 `hg` 参数下沉、丹瑾 `resLayers` 命名下沉 |
| `buffMap.set` | 26 | 25 | 删掉 `moFieldBuffs()` 里那一行 |
| 折枝 / 菲比的「引擎分支」列 | Y | 空 | 同上：旧口径的假阳性来自注释 |
| 折枝 C2 的落点 | 擎（假阳性） | 擎（**真阳性**） | 改用执行代码口径后先掉成「缺」，本批顺手把 `chainStatus` 扩了一条：**技能级链门槛**（`auto.timesAdd[].chain` / `repeat[].byChain[].chain`）也算落点 —— 折枝 C2「墨鹤 +6 只」v383 就搬进 `data\角色-技能.js` 了 |

---

## 7. 清零之后，「以后改角色只动 `data\`、改 HTML 只剩 UI」还差什么

| # | 剩余项 | 量化（v419 实测） | 性质 / 建议 |
|---|---|---|---|
| 1 | **同奏系统按槽位取链数** | **10 处**：`xinChain >= 6`（同奏上限 +1）、`suoChain >= 6`（上限 max(4)）、`xinChain >= 4` ×2（C4 响应同奏）、`xinChain >= 6`（层数 +1）、`xinChain >= 1`（C1 诸相同奏）、`xinChain >= 3`（C3 爆伤）、`suoChain >= 3`（变1/变2 得分）、`suoChain >= 2`（延1 得分）、`suoChain >= 6`（每层 ×1.5） | **推荐下一批做**：把「门槛 → 效果」写成 `DATA_DUET` 的一族声明（`gain/gainOn/stackCap/perStackMul/responseOn`），引擎只留「同奏状态推进」（跨角色时序：谁持有/谁响应/ICD）。做完这一项，「改角色只动 data」才真成立 |
| 2 | **6 处 `_mech.get("<字面量>")` 只读视图** | 陆·赫斯 / 爱弥斯 / 莫宁 / 锁暝 / 清宵 / 达妮娅 | 纯美观（数据键读取，不是分支）。做的话形状与 v418 的心一致：再加 `DATA_BRIDGES.slots` 槽位 + `_mech.get(slot.cn)`；**顺手做，别单开批** |
| 3 | **29 处槽位派生常量** | `xinKey/xinName/xinChain/suoKey/suoName/suoChain`（owner 已在 `DATA_BRIDGES.slots`） | 与第 1 项同源：门槛那 10 处收掉后，剩下的只是「槽位 → 链数」的取值样板，可留 |
| 4 | UI 本体 | `鸣潮伤害模拟器.html` | **按用户口径允许**（「改 HTML 只剩 UI」）；本批之后 UI 里已经没有「按角色名」的渲染分支 |
| 5 | 数据侧 `DATA_STATES` 里的 `resCol` / `target.*` 表达式 | 5 角色读 `resCol`（赞妮/达妮娅/心/景燃/陆·赫斯）+ `DATA_MODS` 3 条 `when.resLayers` | 正常（那是数据在表达机制）；本批只补了它们的**命名** |

---

## 8. 登记（不是本批的问题，但要记着）

| # | 事项 | 处理 |
|---|---|---|
| Q1 | 菲比【祈愿】上限 100 vs 原文 120、【福音】100 vs 原文 60 | 仍按 v378 旧口径（**动会改基线**：菲比在预设队赞菲光里）→ `DATA_AXIS_FIELDS` 的 `note` 里标了 ★待拍板 Q6-1/Q6-2，指向 47 号 §7 |
| Q2 | `DATA_AXIS_RES_COL` 只覆盖 7 个角色 | schema-check 现在会给**警告**（读了 `resCol` 却没命名）→ 加角色时顺手补一行即可；本批实测 0 条警告 |
| Q3 | `hg.fieldDur` 目前只有兜底作用 | 莫宁自己把 `25` 写进了 `field:{harm:"t + 25"}` 表达式；将来若有第二个「开偏谐窗口」的效果只写 `field:{harm:true}`，才走 `fieldDur` |
| Q4 | 扫描口径是**行级**注释判定 | 代码行**行尾**的注释会被保守算作代码（多算不少算）；真要精确到字符，得引 JS 词法器（本批试过，模板串嵌套 `${}` 会误判，故放弃） |

---

## 9. 交付物 / 备份 / 提交

| 类别 | 内容 |
|---|---|
| 新增 | `_scripts\role-branch-scan.mjs`（扫描内核）｜`_scripts\audit-role-branches.mjs`（CLI，退出码 0/1）｜本报告 |
| 修改 | `鸣潮伤害模拟器.html`（HARM_GAUGE 参数化 + 删死代码 + 三个纯函数 + 菲比块替换 + `currentAxis` 通用拷贝 + `resNameOfChr`）｜`data\机制-状态.js`（+3 张表，+121 行）｜`_scripts\schema-check.mjs`（+6 条契约，+137 行）｜`_scripts\test-engine.mjs`（+C384/+C385，改 C37/C201/C367）｜`_scripts\audit-coverage.mjs`（口径换执行代码 + 3 行汇总 + 技能级链门槛）｜`机制交流\27-覆盖矩阵.md`（重生成）｜`AGENTS.md` / `_memory\MEMORY.md` / `26` / `27` / `25` / `64` / `术语约定.md` |
| 备份 | `_backup\v419-迁移批4-5UI字段schema与状态机收尾\pre\`（8 个迁前文件）｜`post\`（迁后同一批）｜`fp\fp-pre.txt` / `fp-post.txt` / `baseline-pre.txt` / `baseline-post.txt`（逐位等价存档） |
| 提交 | **`e6614fc`** —— `feat(engine): v419 迁移批 4-5 -- UI 字段 schema + 两个状态机对象（执行代码按角色名机制分支清零）`（15 files / +1205 −93） |
