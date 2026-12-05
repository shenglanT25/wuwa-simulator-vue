# parallel/hp · 角色当前 HP 简单状态（C677）

- 工作区：`C:\002START\ww-parallel\lane-hp`
- 分支：`parallel/hp`
- 基线：`2dfd1e35`（`docs: record ui-v2 remaining-event offline build`）
- 派单：数字助理 2026-12-05 22:31
- 范围：只跑指定四闸 + `phase-fields`；不跑 `verify-all`、两档串行回归、`domtest`，不构建 `ui-v2/dist`。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 当前 HP 状态 | **每角色一条** `{now, max}`（不建完整战斗血量系统：无掉落/死亡/护盾/治疗/受击伤害换算） |
| 写点 | **唯一一处** = `runSimulation` 的 `_fireEvent`（`Mech.hpEvent` → `_hpEventWrite`），只有 `damaged` / `revive` 两档 |
| `damaged` + `hpAfter` | 写 `clamp(hpAfter, 0, 上限)`；**不带 `hpAfter` ⇒ 一个字都不改**（不猜掉多少血） |
| `revive` | 带 `hpAfter` ⇒ 按填的值写；**不带 ⇒ 恢复到上限**（「复活」默认满血） |
| 其它三类事件 | `fieldEnter` / `modeSwitch` / `lockOn` 带 `hpAfter` **不写**（避免把参考值当状态变更） |
| 轴级输入 | `_axis.hpInit`（初始当前HP）/ `_axis.hpCap`（生命上限），**默认 100 / 100 = 满血**；`initTeam` 按轴里的全部角色建账 |
| 表达式读口 | `hpNow` / `hpMax` / `hpPct`（`_env` 按声明者取；上限 0 时 `hpPct` 恒 0）；诊断读 `runSimulation().hp` |
| 事件零伤 | 事件行仍不产生命中、不进 `cum` / `effTotal`（C677 ⑧ 逐位相等，且 `hits` 相同） |
| 测试 | 新增 **C677** 八判据组全绿；`test-engine` **671 → 672 项** |
| 四闸 + 矩阵 | `test-engine` **672** / `baseline-run` **1216/1216·漂移 0/0·exempt 1** / `schema-check` **H=0 W73** / `migrate-fingerprint` **4156 行·差异 0** / `phase-fields` **447 rules·踩点 0** |
| 数值面 | 四条 KPI **一位未动**；无基准卡重锁、无生成件改动、无指纹差异 |

## 1. 为什么是「简单状态」

派单原文：「为角色增加**简单**当前HP状态（**不建完整战斗血量系统**）」。据此划三条线：

1. **只记一个量**：每个角色此刻还剩多少 HP。它唯一的用途是让声明侧按**比例**判断（`hpPct`）。
2. **不做战斗血量系统**：没有受击伤害换算、没有死亡判定、没有护盾/治疗/减伤、没有多人血条。
   `hpAfter` 是**玩家在事件行上填的观测值**，不是引擎算出来的伤害结果 —— 所以事件行仍**零伤**。
3. **不读角色面板生命**：`panel.life` 只在 `Engine.Damage.hit` 内部有真值（且它一动就动乘区），
   拿它当 HP 上限会让「读 HP」变成「读面板」。⇒ HP 是**比例量**，绝对值上限由轴级输入 `hpCap` 给，
   默认 100 是一条干净的「满血」基准（`hpPct` 直接可读）。要按真实面板生命看比例，把生命上限填进去。

## 2. 契约（引擎唯一实现）

### 2.1 建账（`initTeam`）

```
max = axisVal('hpCap')                        // 上限（默认 100）
now = clamp(axisVal('hpInit'), 0, max)        // 初始当前HP（默认 100 ⇒ 满血）
账户挂在 `_TEAM_KEYS`（= 本场轴里出现的全部角色，含**没有** `DATA_STATES` 声明的旧角色）
```

- 每一场 `runSimulation` 都**重建**一次 ⇒ 不继承上一场的终值（C677 ⑦ 用「`read25` 结束 25、`read80` 写账起点仍是 100」钉住）。
- 账户键 = `chrCN(角色键)`（与全库同一套归一）。

### 2.2 写账（`_fireEvent` → `Mech.hpEvent` → `_hpEventWrite`）

| 事件类型 | 行上 `hpAfter` | 结果 |
|---|---|---|
| `damaged` | 有（含 `0`） | `now = clamp(hpAfter, 0, max)` |
| `damaged` | 无 / 空串 / 非数字 | **不变**（`from == to`、`wrote:false`） |
| `revive` | 有 | `now = clamp(hpAfter, 0, max)` |
| `revive` | 无 / 空串 | `now = max`（回满） |
| `fieldEnter` / `modeSwitch` / `lockOn` | 任意 | **不写**（返回 null，什么都不留） |
| 角色不在本场轴上 | — | `{chr, t, miss:true}`（不抛错；`now` 不动） |

写账发生在**派发规则之前** ⇒ 同一条事件里的规则读到的就是「受击后 / 复活后」的值（C677 ⑦）。

### 2.3 读口

| 读口 | 说明 |
|---|---|
| 表达式 `hpNow` / `hpMax` / `hpPct` | `_env` 按**声明者**取（`_hpOf(st)`）；任何档都能读；没有账户时 `0 / 0 / 0`（fail-closed，不凭空当满血） |
| `runSimulation().hp` | `{<角色中文名>: {now, max, pct}}`（诊断/测试；不进 `ledger.cum` / `effTotal` / `hits[]`） |
| `window.__HP_LOG` | 写账取证账（限 200 条，`{chr,t,from,to,max,wrote}`） |

### 2.4 取证账为什么**不**进 `__EV_LOG`

第一版把写账记录挂进事件旁路账（`log.hp`）。实测 **C672（事件长轴与指纹覆盖）/ C457（卡记账本 buffIds 闸）/ C455（常驻反向自证）当场判红**：
事件账是 evcov/cons 批的**逐字判据**（比较器按字段比 `rules/cleared/windows/attached/targetRes`，C672 还要求「正例=true」），
多一个 `hp` 键就是「事件账变了」。⇒ 改成独立账 `window.__HP_LOG`，事件账一字未动，三处复绿。
教训已写进报告 §7（新增旁路状态时，先看它落不落在既有闸的逐字判据面上）。

## 3. 数据侧（`data\机制-状态.js`）

`DATA_AXIS_FIELDS._axis.fields` 追加两项（追加在末尾，键序 `…resEnergy, hpInit, hpCap`）：

```js
{ key: "hpInit", label: "角色·初始当前HP", type: "int", min: 0, max: 999999, def: 100, unit: "点" }
{ key: "hpCap",  label: "角色·生命上限",   type: "int", min: 0, max: 999999, def: 100, unit: "点" }
```

- 界面自动跟随（`AxisIn.html()` 按声明渲染行内输入，改完立即重算 + 落存档 `AXISIN`，`SAVE_VER` 不升）。
- `schema-check` 的轴级输入契约（S5）**双向对账**已自动覆盖：引擎里有 `axisVal("hpInit")` / `axisVal("hpCap")` 的读取点
  （`_mkHpLedger`），声明也在 —— 不需要新增契约代码，`H=0` 实测。
- `def = 100` 的含义：**默认值 = 现状**（现有数据里没有任何 `hpAfter` 消费者 ⇒ 读它的人拿到 100/100 满血，且没人读）。

## 4. C677 · 八判据组

| 组 | 判据 | 实测 |
|---|---|---|
| ① 形状/契约 | 轴级两项（`hpInit`/`hpCap`，`type=int`、`def=100`、`min=0`）＋ 键序在 `resEnergy` 之后；data 源里有声明；引擎里有 `axisVal("hpInit"/"hpCap")` 读取点、`_fn` 三个绑定、`_env` 三个字段、`initTeam` 建账行、`_fireEvent` 写点、`runSimulation().hp`、`__HP_LOG`、`_hpEventWrite` 的两道门（`kind !== "damaged" && kind !== "revive"` / `kind === "revive"`） | 全 ✓ |
| ② hpAfter 写入 | 默认满血 100/100/1；`hpAfter 30 ⇒ 30（pct 0.3）`、`0 ⇒ 0`；日志 `from→to / wrote` | 100→30 / 100→0 |
| ③ 上下限夹限 | `250 ⇒ 100`、`-5 ⇒ 0`；轴级上限 200 时 `260 ⇒ 200`、`50 ⇒ 50（pct 0.25）`、上限 0 ⇒ `0/0/0`、初值 `-50 ⇒ 0` | 全 ✓ |
| ④ revive | 不带 ⇒ 回满（日志 `30→100`）；带 40 ⇒ 40；满血时复活到 0 也照写 | 100 / 40 / 0 |
| ⑤ 无 hpAfter 不变 | `damaged` 不带 ⇒ 停在 30（日志第二条第 `30→30 wrote:false`）；`fieldEnter`/`modeSwitch`/`lockOn` 各带 `hpAfter 5` ⇒ 仍 100、写账 **0 条**、事件账仍 3 条 | 全 ✓ |
| ⑥ 同刻顺序 | 同 t 两条事件按**轴序**叠加：`damaged(30) → revive` = **100**；`revive → damaged(30)` = **30**；两条写账记录顺序与轴序一致 | 100 / 30 |
| ⑦ 读口 | 事件档：`hpSeen/hppSeen/hpMaxSeen` = 25/0.25/100；比例门 `hpPct < 0.5` 在 25 时成立、80 时不成立；无 `hpAfter` 时读到 100/1；**命中档**同刻读到受击后的 20（无事件时 100）；每场模拟重建（`read80` 写账起点仍 100） | 全 ✓ |
| ⑧ 零伤 + 反向 | `[受击+复活+命中]` 与 `[命中]` 的 `cum`/`hits`/`effTotal` 逐位相等；in-test 摘掉 `Mech.hpEvent` ⇒ HP 停在 100、写账 0 条；还原后与首次逐位相同 | ✓ |

## 5. 反向自证

### 5.1 文件级（独占窗口，D203）

把 `_fireEvent` 里的 `if (window.Mech && Mech.hpEvent) {` 临时改成 `if (false && …)`，跑完整 `test-engine`：

- exit 1，**失败 1 项 / 共 672**，唯一红项 = **C677**（形状 + 全部写入组同时红）。
- 按字节还原：`sha256 0415B30868407E93…` / **1,281,681 B** / CRLF **0**，复跑 **672 项全通过**。
- 日志：`.jxai\tmp\hp\gate\te-rev.txt`（首轮，注释修订前）/ `te-rev2.txt`（**终稿**，交付件逐字节对应）/ `te-9.txt`（还原后复绿）。

### 5.2 in-test（C677 ⑧）

`Mech.hpEvent = null` ⇒ 受击后 HP 仍 100、`__HP_LOG` 0 条；`finally` 还原后与首次逐位相同。
**归属判据**：只有 HP 停住、其它组一项不受影响（说明差异确实来自那一条支路）。

## 6. 四闸 + phase-fields 原文

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **`全部通过 (672 项)`**，exit 0（基线 671 + C677） |
| `node _scripts\baseline-run.mjs` | **`1216/1216 通过`**｜权威漂移 0｜未核漂移 0｜exempt 1｜exit 0；闸0 = 60 角色卡 / **390 轴卡（预设 4）** / 单技能 296 / 对比 181 / 注入 288 / exempt 1（与 `manifest.counts` 六项逐项相等）；闸1b 三处逐字相等；闸1c verified 140 未动；闸2 反向自证 19 类全部判红 |
| `node _scripts\schema-check.mjs` | **`结论：结构契约通过`**，exit 0；H=0（S0/S0b/S1/S2/S3/S4/S5 全 0），W = S3 72 / S4 1 = **73**（与本批前一致，未新增告警） |
| `node _scripts\migrate-fingerprint.mjs` | **`合计：命中 4156 行｜差异 0 行`**，exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\hp\pre\fp-archive-pre.json` | **`差异 0 行`**，exit 0（pre 档 = 本批改动前的 HEAD，tag `hp-pre`；做法见下） |
| `node _scripts\phase-fields.mjs` | **`RESULT: PASS —— 踩点 0 条`**；**447 条 rules / 53 角色 / 22 档位 / 43 字段**，exit 0（本批没有新增 rule 字段 ⇒ 矩阵不变） |

**pre 存档怎么拍的**：把两个改动文件按字节另存 → `git checkout --` 回到 HEAD → `--archive-out` 拍档 →
按字节写回（`sha256 0415B308…` / `8A907E00…` 与改动后一致）→ 再跑 `--vs-archive`。参数、顺序与还原证据都在
`.jxai\tmp\hp\gate\fp-pre.txt`、`fp-vsarch.txt`。

四条 KPI（`applyPlan + recalc`，实测）：`plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜
50s 参考轴 **5,495,161**｜60s 参考轴 **3,761,131** —— **一位未动**。

## 7. 覆盖面（照实登记）

1. **指纹 0 差异 = 条件不达（D396）**：HP 状态与 `__HP_LOG` 都**不在** `migrate-fingerprint` 的轴签名里，
   现有数据也没有任何规则读 `hpNow/hpMax/hpPct`、没有任何轴行带 `hpAfter` ⇒ 指纹看不见这批改动。
   守门人是 **C677** + **文件级反向**（摘写入口 ⇒ 唯一 C677 红），不是 0 差异。
2. **`baseline-run` 也看不见**：1216 张卡里没有 `hpAfter` 行 ⇒ 0 重锁、0 漂移（同上）。
3. **`schema-check` 只看见「输入口」**：轴级两项的声明↔读取点双向对账由既有契约自动覆盖（H=0 实测）；
   「`hpAfter` 写在 `fieldEnter` 上不生效」**没有**静态拦截 —— 今天靠运行时语义（不写）+ C677 ⑤ 守；
   将来若真需要「其它事件也能写 HP」，应当**改语义并补契约**，不要靠数据侧试。
4. **`ui-v2`**：Vue 的「计算设置」面板按 `catalog.axisInputs` **通用渲染**（未硬编码字段清单，实测 0 处
   `resEnergy/harmEff/fxJoinAt` 字面量）⇒ 这两项会自动出现；本批**没有**改 `ui-v2`、也未跑它的测试（派单不做）。

## 8. 边界（明确写出来，避免被当成已完成）

1. **不读角色面板生命**：`hpMax` = 轴级输入，不是 `panel.life`。要看真实比例就把角色生命上限填进 `hpCap`。
2. **没有死亡 / 倒地判定**：HP 到 0 只是数值 0，不触发任何规则、不影响后续命中（也没有 `on:"down"` 事件源）。
3. **没有受击伤害换算**：`hpAfter` 是玩家观测值；引擎**不**从伤害反推掉血（否则就要接「谁打的、打多少」）。
4. **`hpAfter` 只在 `damaged` / `revive` 生效**（其它三类事件带它不写）；两者都不带时状态恒定。
5. **写点不依附声明块**：`_fireEvent` 是唯一写点 ⇒ 「队伍里一条 `DATA_STATES` 声明都没有」时也照写
   （这正是把写点从 `eventStep` 挪出来的原因；实测 `[守岸人]` 单角色轴写账成功）。
6. **`__HP_LOG` 限 200 条**（与 `__EV_LOG` / `__EV_MISS` 同款取证账，不进任何数字、不进指纹）。
7. 未跑 `verify-all`、两档串行、`domtest`；未构建 `ui-v2/dist`；未碰主仓库、未推送（仓库无远程）。

## 9. 文件与提交

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | +116/−0：`_fn` 三个表达式绑定、`_env` 三个字段、`_HP_LEDGER/_mkHpLedger/_hpOf/_hpEventWrite`、`initTeam` 建账、`_fireEvent` 唯一写点、`Mech.hpEvent/hpView/hpOf` 导出、`runSimulation().hp` 视图 |
| `data\机制-状态.js` | +17/−0：`_axis` 追加 `hpInit` / `hpCap`（含判据注释；CRLF 保持，CRLF 8682 = 改前） |
| `_scripts\test-engine.mjs` | +C677（八判据组）；C416 的轴键清单按事实扩到 11 项（**仍是逐个全等**，不是放宽） |
| `_memory\MEMORY.md` / `_memory\WORKLOG.md` | 结案条目 / 认领行 |
| `_work\parallel-lane-hp.md` | 本报告 |

改后逐件自证：`鸣潮伤害模拟器.html` **1,281,681 B / `0415B30868407E93…` / CRLF 0**；
`data\机制-状态.js` **780,331 B / `8A907E008B608BFB…` / CRLF 8,682**。

提交分支：`parallel/hp`，显式路径 `git add -- …`。