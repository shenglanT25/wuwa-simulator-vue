# parallel/cons3 · 千咲 lockOn 非伤害事件消费者（C670）

- 工作区：`C:\002START\ww-parallel\lane-cons3`
- 分支：`parallel/cons3`
- 基线：`9b39cb0`
- 派单：2026-12-05 18:53
- 范围：只跑指定四闸 + `phase-fields`；不跑 `verify-all`、两档串行、`domtest`，不构建 `ui-v2/dist`。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| lockOn 消费者 | 新增千咲规则 ①b `on:"lockOn"`，写 30 秒虚无绞痕窗口与真实附加账；事件行无 skill，独跑 `hits=0/cum=0` |
| target | `jiaoUntil` / `c1FixDone` 按 `targetScoped` 分目标记账；缺省 target 用当前目标，显式 name/id 归一，异目标不污染当前目标 |
| C1 | 新增 ⑥a-lock，只消费同一 lockOn 事件的 `effAny:["虚无绞痕"]` 真实附加账；`qx_c1_atk` 开 15 秒，`qx_c1_fix` 写 target 绑定同刻窗，由同刻真实命中消费 |
| 终焉 | 同刻真实命中按目标作用域的 `res.jiaoUntil` 进入 ⑥b，`ch__6_effectdeep_8/ch__6_vuln_9` 正常出现 |
| 普通命中 | 不能替代 lockOn；`a01` 无 lockOn 时 `jiaoUntil=-99`、C1 两半都不触发 |
| 测试 | 新增 C670 六组；`test-engine` **664 项全通过**（663→664） |
| 四闸 + phase-fields | 全绿：`1200/1200`、`H=0 W73`、指纹 `4067/差异0`、`phase-fields` 踩点 0 |

## 1. 原文与裁定

`1508.json` skill[2]【解弦视界·万理归尘】逐字：

> 进行下述4种操作时，可为目标附加【虚无绞痕】，持续30秒。·共鸣技能命中目标。·施放齿轨轮回一定时间内，命中目标。·闪避反击·解弦之眼·收弦命中目标。·锁定目标。

C1（`mingzuo[1]`）：

> 千咲施加虚无绞痕时……自身攻击提升30%，持续15秒；对目标造成61803点固定湮灭伤害……同一目标最多可受到1次该伤害。

本批只补「锁定目标」：它是轴级非伤害事件，不是任何普通命中。事件本身不造技能命中/伤害；C1 固定伤害写成 **target 绑定 + 同刻窗口** 的 buff，只有同刻真实命中且目标相符时才消费。

## 2. 生产件改动

### 2.1 引擎 `鸣潮伤害模拟器.html`

| 位置 | 改动 |
|---|---|
| 目标身份 | 新增 `monTargetKey/currentTargetKey/canonTargetKey`；单怪用 monId（名字兜底），队列用 `id#下标` 稳定键；显式 name/id/内部键归一，同名怪不合并；`__targetKey` 非枚举，不进存档/诊断 JSON |
| 目标作用域资源 | `st.tres[targetKey]` 分目标记账，`st.tresInit` 保存新目标初值；`st.res` 始终是当前目标镜像；`_env` 对 targetScoped 资源提供只读视图，`_set` 写目标袋 |
| 同步点 | 模拟开始、每个事件开始/结束、每个真实命中开始、转火清层后、模拟结束同步当前目标镜像 |
| 事件真实附加账 | `eventStep` 每条事件先 `attachClear()`；`_applyTargetStep` 正向附加写 `{t,target,name,add,by}` 到 `hooks.attachLog`；旁路账输出 `target/attached/targetRes` |
| 事件 when 窄门 | 新增 `_eventWhen`，事件档只认 `effAny` / `attachedReal` 的**本事件真实附加账**，不读技能声明、`CHARS[].effects` 或上一命中残留 |
| lockOn target | 显式 target 归一；缺省回落 `currentTargetKey()`；其它事件保留 EV1 原样字符串语义 |
| C1 固定伤害收件人 | `_mkBuff` 透传 `buff.target`；`nowActive` 与 `thisHit` 补表都按当前目标过滤，异目标不串；终焉 `_8/_9` 与虚湮之线 `qx_line_*` 同样绑定 `target:"{evTarget}"`，转火后旧目标窗不继续命中新目标 |

### 2.2 数据 `data\机制-状态.js`

| 规则 / 字段 | 结果 |
|---|---|
| `res.jiaoUntil` | `targetScoped:true`；来源 = 共鸣技能 `e01/e11/e12`、收弦 `s11`、lockOn |
| `res.c1FixDone` | `targetScoped:true`，落实原文「同一目标最多 1 次」 |
| ①b | `on:"lockOn" + if:"evSelf"`；`set.jiaoUntil=t+30`；`target.ledgerOnly` 写真实附加账 |
| ⑥a-lock | `on:"lockOn" + chainMin:1 + when.effAny:["虚无绞痕"]`；写 `qx_c1_atk/qx_c1_fix`，fix 带 `target:"{evTarget}"` |
| `qianxiao_void` | 从「剩两条」改为「只剩齿轨轮回一定时间内缺时长」；lockOn 已接 |

### 2.3 静态闸

- `phase-fields.mjs`：五档事件矩阵补 `when`；注释明确只认真实附加账子键。
- `schema-check.mjs`：
  - S2 校验 `targetScoped` 必须为布尔，且禁止与 `stack` 同用（层数计时尚未按目标分箱）；通用块同守；
  - S5c-2 事件规则 `when` 只允许 `effAny/attachedReal`，其它子键硬错误；事件规则用 `when` 时要求引擎存在 `_eventWhen` 判据与调用点；
  - lockOn 的 `target/targets` 必须 `ledgerOnly:true`，防止异目标事件写错当前目标状态表；运行时对所有事件类型的异目标非 ledgerOnly 写入 fail-closed；
  - `buff.target` 校验字符串/非空/模板变量，禁止与 `from`、`off:true`、`emit.target` 同用；`{evTarget}` 只许 hit/lockOn。

## 3. C670 覆盖

| 组 | 判据 | 实测 |
|---|---|---|
| ① 形状 | lockOn 规则、ledgerOnly、targetScoped、C1 when、phase-fields 接线 | 全通过 |
| ② 刷新 30 秒 | lockOn@1、lockOn@20 ⇒ 31/50；事件独跑零命中零伤 | `hits=0/cum=0`，31→50 |
| ③ C1 | atk 1–16；fix 61803 / target=当前目标；第二次只刷 atk | 两扇窗形状正确 |
| ④ 无 lockOn | 普通 `a01` 不触发 | `jiao=-99/fix=false/buffs=0` |
| ⑤ 同刻 + target | 事件行在前/在后都先事件后命中；同刻吃 fix 与终焉；缺省/实名/id 归一；异目标 B 不污染 A；多目标 A→B 转火后 A 的 fix/终焉/buffOn 不串，B 自己 lockOn 仍拿一次 fix 与终焉；同名怪用稳定键分箱；事件规则按显式 B 自读 buffOn | 两种轴序 `fixDmg=61803`；终焉两半出现；B 窗=31、A 窗=-99；转火三击 fix=`61803/0/61803`；旧目标 `buffOn` 泄漏=`-99`；事件 B 自读=777；同名键=`X#0/X#0/Y#1` |
| ⑥ 反向 | 30→1 秒、摘 C1 when、摘 fix target、预置残留附加账四发必须判红；还原逐位相同 | `jiao=2`、C1 窗=0、异目标开始吃 fix、残留账 C1=false、还原=true |

## 4. 四闸 + phase-fields 原文

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | `全部通过 (664 项)`，exit 0 |
| `node _scripts\baseline-run.mjs` | `1200/1200 通过`；权威漂移 0、未核漂移 0、exempt 1；闸0 60/374/296/181/288/1；闸1b 三处逐字；闸2 19/19；exit 0 |
| `node _scripts\schema-check.mjs` | `结论：结构契约通过`；S0~S5 H 全 0；W=S3 72 + S4 1 = 73；exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive C:\002START\鸣潮伤害模拟器2\_backup\ev-final\post\fp-archive-ev-final.json` | `合计：命中 4067 行｜差异 0 行`；exit 0 |
| `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；440 条 rules / 22 档位；exit 0 |

日志：`.jxai\tmp\cons3\{test-engine,baseline-run,schema-check,fingerprint,phase-fields}.txt`。

受测件 SHA-256（最终代码）：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `鸣潮伤害模拟器.html` | 1262373 | `C5D65659586AC161CBAFCAAEC941EE70DB62A7950839668F4B136BAB50AF864F` |
| `data\机制-状态.js` | 761376 | `32CDFCE032D1A1122281FECF042CE3D4BFDE40EB470575196A488BE97CE27E10` |
| `_scripts\test-engine.mjs` | 3289921 | `68834C84470D198E45B819AB88217641D09DB00D3C16B488FBB8726507AD4611` |
| `_scripts\schema-check.mjs` | 180255 | `3E39230C70B4CAF3CC1BD7774EC2E49DEDAA2B5BD12FBFF099A1C6E7CAFC3D23` |
| `_scripts\phase-fields.mjs` | 25148 | `A16071DF4078EB619167CF160C47B571234312C53517BA5767D6220B9C36512E` |
| `_scripts\baseline\manifest.json` | 201879 | `771BA04DD663F527B5FD25F7FA25596A612076D83006B1BE74B63D0E62C6C0E2` |

## 5. 既有断言改口（不放宽）

| 断言 | 改口 | 原因 |
|---|---|---|
| C658 `ledgerTargets` 2→3 | 只改数量 | 新增 lockOn ledgerOnly 规则，真实附加账多一个合法来源 |
| C649 `apxLack` 判据 | 从「含锁定目标」改为「含一定时期内 + 已由 parallel/cons3 接入」 | lockOn 已实现，近似清单只剩缺时长 |

## 6. 边界与未做

1. 指纹差异 0 = **条件不达**：现有指纹轴没有 `event` 行，不能证明事件轴无害；行为由 C670 守。
2. `qx_c1_fix` 只在同刻真实命中消费；事件独跑不产伤。异目标 fix 不串到当前目标。
3. 仍未建「施放齿轨轮回一定时间内命中」：原文没给时长，继续登记 `qianxiao_void`。
4. 未跑 `verify-all`、两档串行、`domtest`；未构建 `ui-v2/dist`；未推送（仓库无远程）。
5. **C1 固定伤害边界**：`c1FixDone` 在 lockOn 事件即置位；`qx_c1_fix` 只对**同刻、目标匹配的真实命中**生效。若同刻无匹配命中（包括锁定的是队列中非当前目标），事件仍零伤，但该目标的一次性标志已消耗；三态关闭 `qx_c1_fix` 时也会消耗标志（沿用既有 112 号边界）。若后续要求跨刻待结算，需另案实现 pending fix，不能靠本批同刻窗模拟。
6. **多目标缺省 target**：本批选择与单目标一致——缺省即取当前目标；若后续要求多目标 fail-closed，需加队列长度门槛并补反例。
7. **同刻多个非当前目标 lockOn**：`qx_c1_fix` 仍用同一 id，可能后写覆盖前写；本批不支持该形状，若需要须改为 target 限定 id 或 pending fix 表。

## 7. 提交文件

- `鸣潮伤害模拟器.html`
- `data\机制-状态.js`
- `_scripts\test-engine.mjs`
- `_scripts\schema-check.mjs`
- `_scripts\phase-fields.mjs`
- `机制交流\98-近似机制清单.md`
- `机制交流\112-机制层完善_待你评判.md`
- `AGENTS.md`
- `_memory\MEMORY.md`
- `_memory\WORKLOG.md`
- `_work\parallel-lane-cons3.md`

## 8. 只读审查回执

- 子会话 `9d744063ff8b996e18`（step-5，read-only）结论：C670 生产逻辑未发现阻断问题；目标作用域资源、事件附加账清零、`qx_c1_fix` 目标过滤、同刻消费及反向/残留测试均已核对。
- 审查指出的报告/闸日志过期已在最终树复跑四闸 + `phase-fields` 并同步 SHA；非 lockOn 异目标非 ledger 写入已补运行时 fail-closed；多目标缺省 target 与同刻多非当前目标 fix 覆盖已写入边界。
