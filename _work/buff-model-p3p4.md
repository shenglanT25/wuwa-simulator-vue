# Buff 统一模型 P3/P4 交付报告

- 工作区：`C:\002START\ww-parallel\lane-buff-model-v4`
- 分支：`parallel/buff-model`
- 起点：`a97ca20ad8163d730512ae0fa67a489d70d44782`
- 范围：Buff 运行时实例账本、逐击贡献/排除回读、双条件窗根因、绯雪延奏目标条件、admission 收敛、C844–C848。
- 保护面：未修改主库/v3/用户存档；未构建 dist；未跑全量九闸/UI；不推送。

## 1. 实例账本字段

在既有 `buffWindowHistory` 上增量增加，不另建第二真相：

| 字段 | 含义 |
|---|---|
| `instanceId` | 稳定实例标识：`<buffId>#<sequence>` |
| `lifecycle` | 按实际证据追加 `candidate/triggered/active/consumed/expired/cleared/overwritten` |
| `status` | 当前终态；未确认触发保持 candidate，不冒充 active |
| `conditions` | 双条件窗的染雪色/生漪来源时刻、到期、角色、技能、行号 |
| `consumedHits` | 实际读取该实例的命中时刻、行号、乘区、数值 |
| `refreshCount/overwriteCount` | 真正刷新与覆盖次数；同窗重算不计刷新 |
| `zone/value` | 窗口声明乘区与数值，供只读回读 |

原有 `triggerConfirmed/rowHits/closeReason/closeKnown/source*` 全部保留。候选窗仍不会因“存在历史”而被视为生效。

## 2. 逐击贡献字段

`hit.buffTrace` 每条新增：

- `instanceId`：实际读取实例；无法定位时为空。
- `zone/value`：本次命中真正读到的乘区与数值。
- `matched`：是否通过资格条件。
- `exclusionReason`：中文原因，覆盖技能、目标/归属、套装、伤害类型、施放类型、所需状态、窗口未开始/已到期、目标不匹配、本行关闭、前置未满足、本击挂起等真实分支。
- `contribution`：仅实际进入伤害时给出 `{instanceId, zone, value}`，否则 `null`。

`appliedBuffIds/buffIds/effectBuffIds` 兼容保留。UI 只显示中文状态、条件、贡献与原因，不暴露内部字段；固定伤害/固定攻击不按百分比显示。

## 3. 栖霞饮露精确断点结论

对 version 690 用户存档做只读完整轴探针：

- `wp:穗穗:0` 在 **7.58–8.74 秒**真实激活，`triggerConfirmed=true`。
- 染雪色：2.74 秒穗穗【醒春潮】，6 秒，至 8.74 秒。
- 生漪：7.58 秒穗穗延奏治疗，6 秒，至 13.58 秒。
- 窗口由较晚条件 7.58 秒开始，由较早条件 8.74 秒结束。
- 第 18 步（7.60 秒）与第 19 步（8.33 秒）实际读取攻击 +20%，`consumedHits` 共 2 次。
- 第 56 步（27.94 秒）两个条件均已过期，`exclusionReason="窗口已到期"`，攻击仍为 2993.48。

**根因不是漏接 +20%，而是旧观测把每个事件重算同一双条件窗误记成 refresh，且没有记录真实条件来源与消费。** 本批合并同窗重复 set，未改变任何数值语义，也未为第 56 步硬开窗。

## 4. 第 56 步乘区来源

完整轴探针记录 11 条实际贡献：

| 来源 | 乘区 | 数值 |
|---|---|---:|
| 灼霜顶层 | 攻击 | +12% |
| 存帧顶层 | 攻击 | +24% |
| 羽落空尘之歌 | 攻击 | +25% |
| 细雪 | 暴伤 | +40% |
| 雪落无声之愿 | 冷凝增伤 | +10% |
| 灼霜附加 | 冷凝加深 | +28% |
| 灼霜附加 | 无视防御 | +10% |
| 雪落无声之愿 | 暴击 | +25% |
| 穗穗延奏 | 全伤加深 | +25% |
| 洛瑟菈慢镜头 | 冷凝抗性 | −8% |
| 穗穗山河水境 | 增伤 | +12% |

第 56 步实测：攻击 2993.48、增伤 2.16、加深 1.53、防御因子 0.5147656462、抗性因子 0.98。栖霞饮露以“窗口已到期”单独排除，不再混入最终攻击来源。

## 5. 绯雪延奏通用目标条件

新增 `bx_outro_cond_deep`：对拥有霜渐效应的敌人，绯雪本人以外角色冷凝伤害加深 20%/20 秒。

- `targetEffect` 按本击真实目标层数判定；通用别名规则允许“霜冻效应”满足“霜渐效应”（原文霜冻可同时视为霜渐）。
- `excludeChr` 进入统一 `Engine.Buff.benefitOf`，绯雪本人不享受。
- 无目标效应时明确排除；不靠名称或静态常驻近似。

## 6. admission 收敛

| 项 | 结果 |
|---|---|
| `ss-passive-crit-dmg` | supported：compiler 最小纳入 `DATA_STATES` 规则声明 `ss_pass_crit_dyn` |
| `bx-outro-cond-deep` | supported：新增独立声明与通用目标条件 |
| `ls-c4-stack-atk` | supported：沿用 `ls_c4_atk`，P3 实例账本可对账 |
| `ss-outro-heal` | 仍 pending：重明照影与现有 6 秒窗的原文身份需单独裁定 |
| `ss-shanhe-extra` | 仍 pending：规则内声明迁移与本批最小 compiler 边界需后续统一 |

当前 supported **10 条**；全库静态声明 **525 条**，缺口 **517 条**。compile `ok=true`。adapter 缓存生产源码正文/SHA 与 admission 内容键，compile+gap 从重复全量读盘降到约 **31ms**。

## 7. 常驻闸与反向自证

| 闸 | 覆盖 | 改坏必红 |
|---|---|---|
| C844 | 双条件窗 1 条实例、真实条件、2 次消费、无假刷新 | 摘治疗标记后窗口 0 |
| C845 | 实例/乘区/数值贡献、到期与关闭排除 | 强制关闭后伤害下降且原因变为本行强制关闭 |
| C846 | 霜冻别名满足霜渐、绯雪本人排除 | 无目标效应时目标效应条件不满足 |
| C847 | 10 条准入含规则声明 | 摘规则声明 compile 红 |
| C848 | UI 中文生命周期/贡献，不暴露内部 id | 文案契约断言 |
| C485 | `observeBuffWindow` 为 hit/pre 与 preAny 的 UI 观测契约 | 原矩阵反向自证仍通过 |

## 8. 验证读数

- `node _scripts/test-engine.mjs --only=C839,C843,C844,C845,C846,C847,C848`：**7/7**。
- `node _scripts/test-engine.mjs --only=C485`：**1/1**。
- UI 五文件定向（buffFlowGraph/buffRowTracking/axisHealth/buffWindowTrace/buffTrace）：**29/29**。
- schema/adapter 单测：**9/9**。
- `node _scripts/schema-check.mjs`：**H=0，结构契约通过**（W71/W1 为既有警告）。
- 受影响 baseline：`node _scripts/baseline-run.mjs --chars=绯雪,穗穗,洛瑟菈`：**92/101**，verified 漂移 **0**，pending 漂移 **9**。9 条均为 P1/P2 已登记的穗穗延奏 +25% 账本/数字变化；本批 P3/P4 未新增基准数字漂移。未重锁基准卡。
- baseline 副产物 `_scripts/baseline/report/manual-checklist.md` 已还原到 HEAD，不提交。

## 9. 边界

- 本批完成 P3/P4 的通用实例与贡献证据闭环，不宣称全库 517 条缺口已修复。
- 未构建 dist、未跑全量九闸/全量 UI、未推送。
- 临时 `ui-v2/node_modules` junction 在验收后删除，不写入主库依赖。
