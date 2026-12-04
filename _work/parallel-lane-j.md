# lane-j · J-47 forNext 收件人口径

- 工作区：`C:\002START\ww-parallel\lane-j`
- 分支：`parallel/j`
- 基线 HEAD：`eaa36b11a80c8ee06cea62851de5a1891251b02a`
- 派发时间：2026-12-05 04:47
- 范围：只改本克隆；未碰主仓库或其他 lane；未跑 `verify-all`/两档；未构建 `ui-v2/dist`。

## 1. 结论

新增可选 `forNext.requireSkill`（技能 code/id glob，如 `"变*"`），并只在生产条目 `ygyczy_p5_next_{chr}` 上启用。

- 收件人 = 往后第一条**不同角色、非 auto、技能码匹配**的手写轴行。
- 窗口从该匹配行（变奏真正登场）起算；同一角色先普通上场、后变奏时，普通上场不提前吃窗。
- 没有匹配变奏 = 不开窗。
- 未写 `requireSkill` 的 `forNext` 继续走原 `nextChrMap`，普通“下一位登场角色”语义不变。
- 静态 `BUFFS` 与规则 `buff[].forNext` 共用判据；`DATA_DUET.gates[].buff` 本批未扩展该字段（无生产用户）。

## 2. 改动

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | 新增技能码 glob 匹配、按 `requireSkill` 解析后续匹配事件；静态与规则侧窗口从匹配登场时刻起算；补 schema 注释契约。 |
| `data\增益-BUFFS.js` | `ygyczy_p5_next_{chr}` 增加 `requireSkill:"变*"`；更新 J-47 旧边界注释。 |
| `_scripts\schema-check.mjs` | S3/S5 增加硬契约：`requireSkill` 必须是非空字符串且只能与 `forNext:true` 同用。 |
| `_scripts\test-engine.mjs` | 新增 **C645**。 |
| `_memory\WORKLOG.md` | 本任务认领与结果。 |

## 3. C645 覆盖

编号固定 **C645**，生产件实测：

1. 普通上场不得益：散华延1 → 丹瑾 a01 → z11，z11 **23,995.351 → 23,995.351**，无 `ygyczy_p5_next_散华`。
2. 变奏登场受益：散华延1 → 丹瑾变1 → z11，变1与后续 z11 均带窗；z11 **25,793.066**。
3. 非下一位不得益：丹瑾变1之后的忌炎 z01 不带窗。
4. 原有其他 forNext 不漂：琳奈延1 → 守岸人普通 a01，仍带 `lin_outro_deep`。
5. 测试内反向：摘掉 `requireSkill` 后，普通上场 z11 立刻带窗；还原后伤害逐位回到 **23,995.351**。
6. 规则侧直调：动态 `buff[].forNext + requireSkill` 同样拒绝普通上场、接受变奏。

## 4. 全库 forNext 评估

结构化扫描生产件（脚本 `.jxai\tmp\J-47\audit-fornext.mjs`，结果 `.jxai\tmp\J-47\fornext-audit.json`）：

| 类别 | 数量 | 本批处理 |
|---|---:|---|
| 静态 `DATA_BUFFS.forNext` | 36 | 仅 `ygyczy_p5_next_{chr}` 加 `requireSkill`。 |
| `DATA_STATES.*.rules[].buff[].forNext` | 3 | 引擎支持可选门槛；生产条目均未改。 |
| `DATA_DUET.gates[].buff.forNext` | 1 | 未扩展字段，保持原语义。 |

静态 36 条中：

- 轻云出月 19 条：原文为“下一个登场的共鸣者”，不是“变奏技能登场”，**不加门槛**。
- 其他普通“下一位登场角色”15 条（琳奈、仇远、奥古斯塔、灯灯、锁暝、釉瑚、露帕、莫特斐、坎特蕾拉、幽夜隐匿之帷、镜影流电等）：**不加门槛**。
- `ygyczy_p5_next_{chr}` 1 条：原文明确“下一个变奏技能登场的角色”，**加 `"变*"`**。

另发现动态 `bbfs_p5b` 的既有注释也写“下一个变奏技能登场”。本批按派单“**先在 ygyczy 上使用**”未扩改到它；其 C583 与现有卡网仍按普通下一位断言，启用前需单独更新断言并核对卡网影响，不能无依据全局切语义。

## 5. 指定验收（全部实跑）

| 闸 | 结果 | 原始日志 |
|---|---|---|
| `test-engine` | **全部通过 (639 项)**，exit 0；C645 PASS | `.jxai\tmp\J-47\test-engine-final.txt` |
| `baseline-run` | **1187/1187 通过**，权威漂移 0、未核漂移 0、exempt 1；闸1b 三处逐字相等；exit 0 | `.jxai\tmp\J-47\baseline-run.txt` |
| `schema-check` | **H=0**（S3 W72 / S4 W1），结构契约通过；exit 0 | `.jxai\tmp\J-47\schema-check.txt` |
| `migrate-fingerprint` | **4025 行 / 差异 0 行 / 逐位等价**；exit 0 | `.jxai\tmp\J-47\migrate-fingerprint.txt` |

两条预设基线仍为 **1,091,341 / 2,291,162**，一位未动。现有卡网无漂移，无需重锁；本批机制鉴别由 C645 承担。

未执行（按派单）：`verify-all`、两档串行、`ui-v2/dist` 构建。

## 6. 提交

提交：**`b63a709`**（`fix(J-47): gate forNext recipients by optional skill pattern`），5 个显式路径文件，+148/−22。报告 `_work\parallel-lane-j.md` 被仓库 `.gitignore` 的 `_work/` 规则排除，按约定保留在工作区、不强行纳入提交。仓库无远程，未推送。
