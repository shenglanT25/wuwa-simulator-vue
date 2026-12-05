# parallel/evwrite · 五类事件 write/addEnergy 通路（C675）

- 工作区：`C:\002START\ww-parallel\lane-evwrite`
- 分支：`parallel/evwrite`
- 基线：`74f81a09`
- 派单：数字助理 2026-12-05 21:10
- 范围：只跑指定四闸 + `phase-fields`；不跑 `verify-all`、两档串行、`domtest`，不构建 `ui-v2/dist`。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 事件写通路 | 五类 `damaged/revive/fieldEnter/modeSwitch/lockOn` 共用 `eventStep → _writeDo`，开放 `harmGauge`、`harmGaugeAdd`、`concerto`、`targetClear` |
| 真实 hooks | `_fireEvent` 补 `addEnergy`；事件主体中文键写入 `hooks.evChr`；偏谐槽写值记入事件账后夹 `0..HARM_GAUGE.max` 并更新 `peak` |
| 能量归属 | 记在**事件主体**头上，不是 `anyChr` 规则声明者头上；与命中档 `evChr = 本拍施放者` 同口径 |
| 目标写入 | `targetClear` 只写当前目标；显式异目标连同该规则整条 fail-closed。当前目标 id 的数字/字符串形态按 `String(...)` 归一比较 |
| 不变式 | 事件仍无 skill、零命中、零伤害；同刻按轴序、事件早于命中；不改资源自动消耗 |
| 静态契约 | `phase-fields` 五档开放 `write`；`schema-check` 限定四个写目标并检查真实 hooks 接线；`add/use/field/block/settle*/append/emit/log/logEff/dmgMult/tick/say` 仍拒绝 |
| 测试 | 新增 **C675** 五组全绿；`test-engine` **669/669**（668→669） |
| 四闸 + 矩阵 | `baseline-run` **1208/1208·漂移 0/0·exempt 1**；schema **H=0 W73**；指纹 **4156 行·差异 0**；`phase-fields` **444 rules·踩点 0** |
| 数值面 | 四条 KPI 一位未动；无基准卡重锁、无生成件改动 |

## 1. 改前缺口

EV1 报告已明确：`eventStep` 不调用 `_writeDo`，`_fireEvent` 也没有 `addEnergy + evChr`。因此事件规则写 `write` 会进 `__WRITE_MISS`，静态矩阵则直接判红。C670 虽已引入目标作用域资源，但 `targetState` 仍只代表当前目标，异目标保护原先只检查 `target/targets`，没有覆盖 `write.targetClear`。

## 2. 生产件实现

### 2.1 `鸣潮伤害模拟器.html`

| 位置 | 改动 |
|---|---|
| `eventStep` 的 `eh` | 增加 `evChr: subjCN`，保证任何 `anyChr` 事件规则的回能都记在事件主体上 |
| 异目标门 | 增加 `_writesTarget = write.targetClear != null`；异目标且含普通 `target/targets` 或 `targetClear` 时整条跳过并记 `log.targetMiss` |
| 目标身份比较 | `String(targetKey) !== String(currentTargetKey())`，允许显式当前目标 id 的数字/字符串等价写法，不放宽异目标拒绝 |
| 规则末尾 | 复用 `_writeDo(rule, env, eh, sink)`；`sink` 带本事件 `harm/harmAdd` 数组与真实 `targetState` |
| 事件旁路账 | 增加 `writeKeys`、`harm`、`harmAdd`，便于取证；仍不进伤害、命中或指纹 |
| `_fireEvent` | 补 `addEnergy(c,v)` 写 `energyState`；事件返回后按数组顺序写共享 `hg.v`，每次夹 `0..max`，最后更新 `hg.peak` |
| 文档注释 | `_writeDo` 注释同步四键与事件档支持范围 |

顺序保持：`_writeBuffs → _steps → _writeDo → 事件账`。因此 `write` 表达式能读到本规则 `set/gain/take` 后的资源；`targetClear` 与协奏能量立即写真实系统，偏谐槽在一条事件的所有规则结束后统一夹限写回。

### 2.2 `_scripts/phase-fields.mjs`

- `EVENT_READS` 增加 `write`，五档共用同一份表。
- 注释明确只开放四个写目标；命中/技能上下文字段仍不在表内。

### 2.3 `_scripts/schema-check.mjs`

- `WRITE_ALLOWED` 按“是否五类事件档”开放四键；命中档原有允许范围不变。
- `write.targetClear` 的独立档位检查同步允许五类事件。
- 事件规则使用 `write` 时，静态检查 `evChr: subjCN`、`addEnergy`、`_evLog.harmAdd` 与 `_writeDo` 接线，避免“矩阵开放但引擎没接”。
- 未知写目标仍硬错误；非白名单命中上下文字段由共用矩阵硬错误。

## 3. C675 五组

| 组 | 判据 | 实测 |
|---|---|---|
| ① 切模态回能 | `modeSwitch` 从霜渐切声骸，事件独跑零命中零伤；回能只记事件主体；事件行写在命中前/后日志与能量相同 | `hits=0/cum=0/energy={洛瑟菈:30}`；两轴序日志相同 |
| ② lockOn 写目标状态 | 生产命中先附加电磁爆发，再由 lockOn `write.targetClear` 清当前目标并写标记 | 电磁层 `2→0`，`qxC675=1` |
| ③ damaged 写资源 | `harmGauge:40 + harmGaugeAdd:10 + concerto:7`，种子 90；验证夹上限与两次累计 | `hg/peak=50/50`、能量 `7`；两次能量 `14`、槽仍 `50` |
| ④ 异目标拒绝 | 显式 B 的 damaged 带 `targetClear` 必须整条拒绝；显式当前目标 id 必须允许 | B：层 `4` 保留、marker 不写、`targetMiss=["千咲:14"]`；当前目标：层 `0`、marker `1` |
| ⑤ 反向与矩阵 | 摘掉规则 `write` 回到种子值，恢复后逐位相同；五档均含 `write`，`add/field` 必须判违规 | 摘后 `hg=90/energy=undefined`；还原相同；`add/field` 拒绝=true |

## 4. 反向自证

### 4.1 文件级：摘事件 `_writeDo` 调用

对生产 HTML 按字节临时替换唯一调用点为注释，跑完整 `test-engine`：

- exit 1，**失败 1 项 / 共 669**，唯一红项 = **C675**。
- 五组全部转红：能量 `{}`、lockOn 后电磁层 `2`、damaged `hg=90` 且无能量、当前目标未清。
- 按字节还原后最终四闸复绿；HTML 最终 **1,269,973 B / SHA-256 `5E2B2289B77384D3C7EFDBBC2CEBE76B5A694B91171EB82AEFDCB056A9CC4496` / CRLF 0**。

日志：`.jxai\tmp\evwrite\reverse-off-test.txt`。

### 4.2 schema 正反

临时向丹瑾规则注入两条合成规则（随后按字节还原，`data\机制-状态.js` 最终 769,428 B）：

1. 合法事件规则：四键全写；
2. 非法事件规则：`field:{harm:1}`。

`schema-check` exit 1，**恰好 1 条硬错误**：

```text
[H/S5] DATA_STATES.丹瑾.rules[1] 的 `field` 写在「damaged/pre」档 —— 该档循环体不读这个字段……
```

合法四键没有报错；还原后 H=0。日志：`.jxai\tmp\evwrite\schema-red.txt`。

## 5. 四闸 + phase-fields 原文

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | `全部通过 (669 项)`，exit 0 |
| `node _scripts\baseline-run.mjs` | `1208/1208 通过`；权威漂移 0、未核漂移 0、exempt 1；exit 0 |
| `node _scripts\schema-check.mjs` | `结论：结构契约通过`；H=0，W=S3 72 + S4 1 = 73；exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\evwrite\pre\fp-archive-pre.json` | `合计：命中 4156 行｜差异 0 行`；exit 0 |
| `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；444 条 rules / 22 档位；exit 0 |

四条 KPI：`plan_jin 1,091,341`／`plan_zanfei 2,319,469`／50s `5,495,161`／60s `3,761,131`，一位未动。

指纹 0 差异是**条件不达**：本批没有给现有数据规则新增事件 `write`，既有指纹轴也没有这类消费者；不能拿 0 差异替代行为证明。守门人是 C675 与文件级反向。

## 6. 边界

1. 本批只补**引擎能力与静态契约**，没有给任何角色新增无原文依据的事件写规则。
2. `targetClear` 仍只支持当前目标单表；异目标不是“排队待结算”，而是 fail-closed。
3. 非 lockOn 事件保留 EV1 原样字符串 `target` 语义；只有与当前目标比较时做字符串归一。
4. 事件 `write` 不产生命中、伤害或效应结算；`concerto` 不引入新的上限规则，沿用既有能量通路。
5. 未跑 `verify-all`、两档串行、`domtest`；未构建 `ui-v2/dist`；未碰主仓库、未推送。

## 7. 文件与提交

- `鸣潮伤害模拟器.html`
- `_scripts/test-engine.mjs`
- `_scripts/schema-check.mjs`
- `_scripts/phase-fields.mjs`
- `_memory/MEMORY.md`
- `_memory/WORKLOG.md`
- `_work/parallel-lane-evwrite.md`

提交分支：`parallel/evwrite`，使用显式路径 `git add -- …`。
