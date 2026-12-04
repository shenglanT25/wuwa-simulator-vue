# parallel/b · 共鸣效率链专项报告

- 工作区：`C:\002START\ww-parallel\lane-b`
- 分支：`parallel/b`
- 起点：`5b1b8d5`
- 本报告只记录本 lane；未修改 AGENTS/MEMORY/WORKLOG/112/98 等共享文档。
- 提交：本文件与下列显式路径一起提交到 `parallel/b`，hash 见会话最终回报；未推送。

## 1. 逐条判定

| # | 机制 | 判定 | 落地与实测 |
|---|---|---|---|
| 1 | `ylhc_p5c` 每 1% ER → 0.1% 攻击、上限 25% | **完成** | 从写死 25% 改为 `erConv:{base:0,per:1,gain:0.1,cap:25}`；新增 `erConvOwner:"穗穗"`，队友命中不会把换算主体改成队友。C636 实测 ER 100/200/249.99/250/300 → 10%/20%/24.999%/25%/25%。 |
| 2 | `wjltzy_p5b` ER 恰好 250% | **完成** | `inclusiveBase:true`；`erConvValue` 对达到门槛的浮点尾差容忍 `1e-9`。C636 实测 249.99 → 0，250/250.01 → 30%；显示名同步改为“达到250%”。 |
| 3 | 穗穗·山河水境 ER 转换 | **公式完成，自动触发仍挂** | 原文：穗穗自身 ER >200%，每超 1% → 全队伤害 +0.2%，上限 12%。新增 `ss_shanhe_er_dmg`，`base:200/per:1/gain:0.2/cap:12`，owner 固定穗穗。C636 实测 200/250/260 → 0/10%/12%，队友命中吃同一值。 |
| 4 | 穗穗·烟岚 ER 转换 | **公式完成，自动触发仍挂** | 原文：穗穗自身 ER >200%，每超 0.12% → 攻击 +0.1%，上限 50%。新增 `ss_yanlan_er_atk`，`base:200/per:0.12/gain:0.1/cap:50`。C636 实测 200/230/260 → 0/25%/50%。**子会话摘要曾把封顶 ER 写成 700%，按原文复算应为 260%**（0.12×500=60 个 ER 百分点）。 |
| 5 | 布兰特 r1 ER 回血 | **完成** | 新增 `heal.erPoint`；r1 = `950 + 3.32 × ER百分点`。C636 实测 ER 100/200/250 → 1282/1614/1780；摘掉 `erPoint` 回到 950。布兰特不在七人治疗突破名单，故这些数**不再乘 1.12**。 |
| 6 | 秧秧·玄翎流响 ER +20% | **数值完成，资源生命周期仍挂** | 8 个地面苍/羽剑式普攻（a01–a04、a11–a14）在行级“流响”>0 时，本击 ER +0.20。新增只读 `Mech.hitErBonus` 预览，保证本击 `erConv` 能读到 +20%，且不写 buffMap、不泄漏下一击。C636 三击 ER 2.2/2.4/2.2，wjltzy 仅中间击 +30%。 |
| 7 | 角色突破治疗加成 12% | **完成** | 卜灵、守岸人、穗穗、莫宁、维里奈、白芷、漂泊者-气动七人加 `bHeal:0.12`；`brkOf().heal` 接入治疗乘区。C627 守岸人治疗两臂仍逐位相同，但数值已含 12%；4C 声骸“治疗加成”仍只展示、不乘治疗。 |

## 2. 仍挂项 / 未擅自近似

1. **山河水境自动生命周期**：缺穗穗共鸣解放 `r01`、【芳菲信】消耗输入、【翾舞】时间轴事件、【重明照影】6 秒刷新。当前 `ss_shanhe_er_dmg` 仅在穗穗延奏行满足条件时开 30 秒窗；条件名为“山河水境额外伤害”，用户填 1 或沿用勾选回落，表示已确认“400 芳菲信 + 仙游碧落 + 持重明照影”。未实现自动判定。
2. **烟岚自动触发**：原文未给第 1 次翾舞的“一定时间”间隔；引擎也没有通用“目标异常效应/电磁爆发层数被消耗”事件。当前 `ss_yanlan_er_atk` 使用**严格数值条件**“烟岚攻击提升≥1”，不接受通用 `flag` 误触发，不拿“附加效应”冒充“消耗效应”。
3. **流响生命周期**：原文只给上限 100、剑式流转回复 100、解放消耗全部、常态攻击消耗、成功闪避消耗 50；未给每次普攻具体消耗量与开场初始量。因此只提供行级“流响”输入，不自动扣数、不默认满值。
4. **群体治疗累计口径**：维持现有“每次治疗事件量”，不按附近队友人数乘 3；布兰特 r1 仍只累计一次事件量。
5. **治疗加成叠算**：保留既有 `healChain` 乘法；突破 12% 与链加成是否应加算合并，本轮未改口径。
6. **4C 声骸治疗加成**：按 v586 仍只展示，不进入 `_healMul`；C627 高低两臂治疗量继续相等。

## 3. 引擎最小改动

- `erConvOwner`：静态/声明条目的 ER 换算主体可显式固定；未声明时保持旧语义。
- `inclusiveBase`：仅“达到 X%”类门槛含等号；其余“大于/超过”仍严格。
- `heal.erPoint`：每 1 个 ER 百分点增加的固定治疗量。
- `brkOf().heal`：角色突破治疗加成进入治疗乘区。
- `Mech.hitErBonus`：只读预览 `beforeHit` 的 ER 加算，不执行资源副作用；真正 `hitAdds` 仍在原位置执行。
- 只有 `cond`、没有 `needFlag` 的条目走严格数值门，避免烟岚条件被其它机制的通用 `flag` 误触发。
- `Engine.Damage.hit` 的 detail 新增 `er`，用于诊断本击结算 ER。

## 4. 测试与日志

| 命令 | 退出码 | 日志末行 / 结论 |
|---|---:|---|
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (630 项)` |
| `node _scripts\baseline-run.mjs` | 0 | `汇总：1177/1177 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；`结论：✓ 全绿（退出码 0）` |
| `node _scripts\schema-check.mjs` | 0 | `结论：结构契约通过` |
| `node _scripts\migrate-fingerprint.mjs` | 0 | `合计：命中 4023 行（阈值 |Δ| < 1e-9）｜差异 0 行`；`结论：逐位等价 ✅` |

日志（UTF-16LE，由 PowerShell `Tee-Object` 生成）：

- `C:\002START\ww-parallel\lane-b\.jxai\tmp\lane-b-test-engine-final.txt`
- `C:\002START\ww-parallel\lane-b\.jxai\tmp\lane-b-baseline-run-final.txt`
- `C:\002START\ww-parallel\lane-b\.jxai\tmp\lane-b-schema-check-final.txt`
- `C:\002START\ww-parallel\lane-b\.jxai\tmp\lane-b-migrate-fingerprint-final.txt`

定向机制断言：`C636`。同时更新了 `C283`（白芷治疗突破期望）、`C492`（owner 新源码锚）、`C627`（治疗源码锚）、`C632`（p5c 的 ER 换算字段仍守；触发面由 lane-a 收口为真附加）。

## 5. 基线变化

- 两条预设 KPI 仍为 `plan_jin=1091341`、`plan_zanfei=2291162`，与 C5 / plan 卡 / manifest 三方逐字相等。
- 1177 条基准全部通过，verified 漂移 0、pending 漂移 0；**未重锁任何基准卡**。
- `C442` 轴表渲染 hash 因新增两个穗穗条件术语进入每行条件下拉而改变：
  - `plan_zanfei`：562040/330cb956 → 585078/a72e6d39
  - `plan_jin`：385493/0c6ba183 → 401995/09a6b69b
  - 两条 KPI 均不变；已在测试注释中登记原因。

## 6. 改动文件

- `data\增益-BUFFS.js`
- `data\机制-状态.js`
- `data\角色-技能.js`
- `data\角色-面板.js`
- `鸣潮伤害模拟器.html`
- `_scripts\test-engine.mjs`
- `_work\parallel-lane-b.md`

未改 `ui-v2/dist`、`_export`、`ui-v2.zip`。
