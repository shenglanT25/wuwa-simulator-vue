# parallel/j71 · J-71 四张基准卡人工核验与销账

- 工作区：`C:\002START\ww-parallel\lane-j71`
- 分支：`parallel/j71`
- 基线：`e514a8a52f8874a59b81423aa7b449c6c5aacc97`
- 派单时间：2026-12-06 16:14
- 范围：四张既有基准卡的人工核验、状态销账、manifest/112号P3-3/相关文档回写；不改引擎、机制数据或轴。

## 1. 结论

**四卡全部核验通过，J-71 销账。** 四卡均已通过项目唯一入口 `_scripts\baseline-verify.mjs` 置为 `verified`，并登记 `verifiedBy` / `verifiedAt` / `verifiedRef`。没有发现需要保留 `pending` 的机制错误。

## 2. 逐卡核验

| 卡 | 预期 | 生产件实际 | 证明点 | 结论 |
|---|---|---|---|---|
| `rotation/穗穗@c1.feiC2` | 1 链不吃穗穗 C2 | raw `38822.147399752634`；round `38822`；菲比 `a01=1261.5767540843597`；`ss_c2_cdm=0` | 菲比 z11 声明附加光噪；穗穗 C2 `chainMin:2`，1 链不应触发 | 通过 |
| `rotation/穗穗@c3.feiC2` | 3 链吃穗穗 C2，归属触发者菲比 | raw `39034.534058689394`；round `39035`；菲比 `a01=1473.9634130211207`；`ss_c2_cdm=1`，`[1,31]`、`0.5`、`forChr=["菲比"]` | 与 1 链相比，仅菲比 a01 多 `ss_c2_cdm` 且伤害升高；穗穗自己的 a01 不变 | 通过 |
| `rotation/秧秧·玄翎@c0.multiKill` | A=75738，两次 a04 后存活，z51 击杀并转火 B；B 层数 reset | raw `235324.97995074897`；round `235325`；`kill/switch/clear=1/1/1`；`idx=1`；B 的 a04 虚湮层数 `1`、伤害 `10127.57985362555` | `expect.mon` 同时守队列、击杀、转火、清层；末击层数证明 A 的 3 层没有带给 B | 通过 |
| `rotation/秧秧·玄翎@c0.multiNoKill` | A=1e9，不击杀、不转火、不清层；末击仍吃 3 层 | raw `237419.03117058598`；round `237419`；`kill/switch/clear=0/0/0`；`idx=0`；末击虚湮层数 `3`、伤害 `12221.631073462582` | 与转火臂逐行相同，只改 A 血量；差值只能来自转火清层 | 通过 |

### 2.1 穗穗 C2 的归属与时序

3 链卡中 `ss_c2_cdm` 为：

```text
start=1, end=31, value=0.5, forChr=["菲比"]
```

菲比 z11@1 触发，菲比 a01@2 吃到；穗穗 a01@3 不带这条 buff。两卡除链号导致的 C2 差异外，其余命中与账本一致。

### 2.2 多怪清层字段的量纲

`multiKill.expect.mon.clears = [[2.5,1]]` 中的 `1` 是 `targetState` 被删除的**条目数**：本次只有 `虚湮效应` 一个目标状态条目。它不是虚湮层数。虚湮层数由末击 `stateSnap` 证明：转火后 B 为 1 层，不转火臂 A 为 3 层。

### 2.3 两臂差值归因

`multiKill` 与 `multiNoKill` 前三击完全一致；末击：

```text
10127.57985362555 - 12221.631073462582 = -2094.0512198370325
```

整轴累计差：

```text
235324.97995074897 - 237419.03117058598 = -2094.0512198370125
```

二者残差约 `2e-11`，差异全部来自转火后的层数 reset。

## 3. 反向自证

探针：`C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\probe.mjs`

原始结果：`C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\probe.json`

### 3.1 穗穗 C2

只在内存摘掉穗穗 C2 的「附加」触发规则，保留菲比声明式附加：

| 指标 | 正常 | 反向 | 还原 |
|---|---:|---:|---|
| `ss_c2_cdm` | 1 | 0 | 1 |
| 菲比 a01 | 1473.9634130211207 | 1261.5767540843597 | 1473.9634130211207 |
| 其余命中/账本 | — | 与正常逐位相同 | 与正常逐位相同 |
| 完整结果 JSON | — | — | 与正常逐位相同 |

### 3.2 多怪转火清层

只在内存令 `Mon.takeSwitches` 不消费、不清目标状态：

| 指标 | 正常 | 反向 | 还原 |
|---|---:|---:|---:|
| kill | 1 | 1 | 1 |
| switch | 1 | 1 | 1 |
| clear | 1 | 0 | 1 |
| 末击虚湮层数 | 1 | 3 | 1 |
| 末击伤害 | 10127.57985362555 | 12221.631073462582 | 10127.57985362555 |
| 完整结果 JSON | — | — | 与正常逐位相同 |

两发反向均未写磁盘引擎或数据。

## 4. C637 / C638 覆盖核对

- **C637**：直接调用生产比较器，验证 `multiKill` 删除 `expect.mon` 必报「多怪证明缺失」，把 A 血量改成 1e9 必报「多怪证明」差异。
- **C638**：守 J-71 两臂 `kill/switch/clear`、B 首层与不转火层数、末击大小关系、羽誓，以及「摘转火清层」反向。
- 四卡本次是把既有生产覆盖提升为**人工权威基准**，没有新增机制或新卡。

## 5. 状态与文档更新

- 四卡：`verified: "pending"` → `"verified"`，并写三项人工登记。
- `_scripts\baseline\manifest.json`：同步四卡 SHA-256。
- `_scripts\baseline\report\manual-checklist.md`：四卡显示 `verified`；verified 合计 `140 → 144`，人工登记 `0 → 4`。
- `机制交流\112-机制层完善_待你评判.md`：P3-3 标记 J-71 已结，新增 §7.160。
- `_memory\WORKLOG.md`：认领行移至已完成并记录结果。
- `_memory\MEMORY.md`：追加 J-71 结案事实。

四卡新 SHA-256：

```text
穗穗.feiC2@c1.json        75331c071b10096471d9b2644fac9583b559d1ca5e6be814dbf2f6d997f253b5
穗穗.feiC2@c3.json        be039243eaa09e4e0bd76fa68e27efd5917fffe129d799235fb6b3791a1fe0d0
秧秧·玄翎.multiKill@c0.json   57eb5a6a681a8a765767e7b334c70a1f56e2cdf1bf084b5caf1f33763a015604
秧秧·玄翎.multiNoKill@c0.json bcf75dd2da0cb68ff63782b74e6a6aa0497070ee389f6743b7a53b40714482e5
```

## 6. 测试读数

| 命令 | 退出码 | 原始结果 | 日志 |
|---|---:|---|---|
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (691 项)` | `C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\test-engine-final.log` |
| `node _scripts\baseline-run.mjs` | 0 | `1239/1239 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条` | `C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\baseline-run.log` |
| `node _scripts\schema-check.mjs` | 0 | `结论：结构契约通过`；H=0，W73（S3 72 / S4 1 / S5 0） | `C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\schema-check.log` |

`baseline-run` 附加读数：

- 闸0：60 角色卡 / 413 轴卡（输出轴 409 + 预设 4）/ 296 单技能 / 181 对比 / 288 注入 / exempt 1；文件面 473。
- 闸1b：`plan_jin=1091341`、`plan_zanfei=2319469` 三处逐字相等。
- 闸1c：verified 144 = 人工登记齐全 4 + v443 前自动升格 140。
- 闸2：19/19。
- 四条 KPI：`1,091,341 / 2,319,469 / 5,495,161 / 3,761,131` 一位未动。

### 6.1 基线既有 C680 失败与必要测试维修

首跑 `test-engine` 为 **690/691**，唯一失败是 C680 的「组件+store+CSS 源码锚=false」。原因是上游 UI 已把 `card-mode-tag` 从 `RotationView.vue` 抽到 `AxisRowCard.vue`，而 C680 仍读旧组件。

改前实证：

```text
git diff --exit-code e514a8a -- ui-v2 _scripts/test-engine.mjs data 鸣潮伤害模拟器.html
# exit 0
```

因此该失败不是本批引入。维修仅把同一语义锚点从 `viewSrc.includes("card-mode-tag")` 改为 `rowCardSrc.includes("card-mode-tag")`，并新增读取 `AxisRowCard.vue`；没有改判据、没有改 UI、引擎或机制。`node --check` 与最终 691 项全量均通过。

首跑失败日志保留在：`C:\002START\ww-parallel\lane-j71\.jxai\tmp\j71\test-engine.log`。

## 7. 无漂移与边界

- 引擎 HTML、`data/`、`ui-v2/` 对基线 `e514a8a` 均为 0 改动。
- 四卡数值字段 0 改动；只改状态/登记字段。
- 没有新增卡、没有重锁 KPI、没有改 manifest.counts。
- 按派单只跑 `test-engine` / `baseline-run` / `schema-check` 三闸；未跑 verify-all、两档或 domtest。
- 未构建 dist，未触碰 `_export/` 与 `ui-v2.zip`，未推送，未碰主仓库。
