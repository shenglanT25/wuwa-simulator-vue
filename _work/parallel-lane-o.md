# lane-o · J-123 `bbfs_p5b` 变奏登场门槛

- 工作区：`C:\002START\ww-parallel\lane-o`
- 分支：`parallel/o`
- 基线 HEAD：`3004b0b577bd30b013d1dcff31a9abc120d775a9`
- 派发时间：2026-12-05 13:35
- 范围：只在本克隆工作；未碰主仓库或其他 lane；未跑 `verify-all`/两档；未构建 `ui-v2/dist`。

## 1. 结论

`data\机制-状态.js` 的生产规则 `bbfs_p5b` 已补上 lane-j 建立的 `forNext.requireSkill:"变*"`。

- 收件人 = 延奏事件之后，往后第一条**不同角色、非 auto、技能码匹配 `变*`** 的手写轴行。
- 窗口从该变奏登场时刻起算，持续 15 秒。
- 同一角色先普通上场、后变奏时，普通上场不提前受益。
- 没有后续变奏 = 不开窗。
- 其他未写 `requireSkill` 的 `forNext` 语义不变。

原文依据：`data\声骸-套装.js:19` 的 `bbfs.p5`：

> 持续期间内施放延奏技能后，下一个变奏技能登场的角色热熔伤害提升25%，持续15秒。

## 2. 改动

| 文件 | 改动 |
|---|---|
| `data\机制-状态.js` | `bbfs_p5b` 增加 `requireSkill:"变*"`；名称/注释同步为“下一个变奏登场”。 |
| `_scripts\test-engine.mjs` | C583 陈旧断言改口；新增固定 **C650**。 |
| `_scripts\baseline-gen.mjs` | 达妮娅新增两张只差登场技能的 pending 成对轴卡。 |
| `_scripts\baseline\rotations\达妮娅.bbfsNextOrd@c0.json` | 普通下一位对照卡，累计 **9400**。 |
| `_scripts\baseline\rotations\达妮娅.bbfsNextVariation@c0.json` | 变奏登场收益卡，累计 **16195**。 |
| `_scripts\baseline\cards\达妮娅.json`、`manifest.json`、`report\manual-checklist.md` | 生成器派生刷新；轴数 365→367，待核 1189→1191。 |
| `_memory\MEMORY.md`、`_memory\WORKLOG.md` | 开工与完成留痕。 |

既有 4 张达妮娅输出轴卡最终无内容差异；新增面板只挂在两张新 extra 卡上，没有扩大旧卡配装。

## 3. C583 / C650 证据

### C583（陈旧断言同步）

- 窗内：达妮娅 `a03@1` → `延1@5` → 炽霞 `变1@6` → `a1@7`。
- `bbfs_p5b` = 0.25，窗 **`[6,21]`**，受益人 = 炽霞。
- 无窗、过期、不穿套装均无 `bbfs_p5b`。
- 数据面：静态同 id 0 条；动态规则 1 条；`requireSkill="变*"`。

### C650（新增，编号固定）

生产件实测：

1. 普通下一位 `a1` = **2734.211792**，与同技能 solo **逐位相同**，无 `bbfs_p5b`。
2. 变奏登场 `变1` = **9177.162668**，后续 `a1` = **3086.558672**；无窗同技能为 **2734.211792**。
3. 窗口 = `[[0.25,6,21,["炽霞"]]]`，变1与后续 a1 的 `buffIds` 都含 `bbfs_p5b`。
4. 同角色先普通 `a1@6`、后 `变1@6.5`：普通那击无 id 且伤害与 solo 逐位相同，变奏才带 id。
5. 测试内反向：摘掉 `requireSkill` 后普通上场立刻带 `bbfs_p5b`；还原后累计与伤害逐位回来。

## 4. 基准卡与反向自证

两张新卡同为 4 命中，只差炽霞首个登场技能：

| 卡 | 首登技能 | 累计 | `bbfs_p5b` 落点 |
|---|---|---:|---|
| `rotation/达妮娅@c0.bbfsNextOrd` | `a1` | **9400** | 无 |
| `rotation/达妮娅@c0.bbfsNextVariation` | `变1` | **16195** | 变1 与后续 a1 均有 |

文件级反向：临时摘掉 `bbfs_p5b.requireSkill` 后跑 `baseline-run`：

- **1190/1191 通过**，唯一未核漂移 = `rotation/达妮娅@c0.bbfsNextOrd`。
- 还原后复跑 **1191/1191 通过**，权威/未核漂移均 0。
- `data\机制-状态.js` SHA-256 反向前后均为 `1793CD89D9AC57E2AA26959C21C0A0D387CB47923A23C7C3942E5FF8764C2FEE`。

## 5. 全库同句回扫

结构化扫描生产件（脚本 `.jxai\tmp\J-123\audit-fornext.mjs`，结果 `.jxai\tmp\J-123\fornext-audit.json`）：

| 类别 | 数量 | 同句条目 |
|---|---:|---|
| 静态 `DATA_BUFFS.forNext` | 36 | `ygyczy_p5_next_{chr}` 已带 `requireSkill:"变*"` |
| `DATA_STATES.*.rules[].buff[].forNext` | 3 | `bbfs_p5b` 本批补 `requireSkill:"变*"`；另两条为锁暝协契、达妮娅集谐延奏，原文不是变奏门槛 |
| `DATA_STATES_GENERIC` / `DATA_DUET.gates[].buff.forNext` | 0 / 0 | 无 |

明确同句但**不是 `forNext`**，本批只列出、不扩改：

- `xlls_p5c`（雪落无声之愿）：注释/规则 `why` 明确写“下一个变奏技能登场”，但生产条目当前是 `scope:"onfield"`，没有 `forNext`；需另批按原文裁定受益面。
- `data\声骸-首位.js` 中“共鸣回响·达妮娅”“海维夏”“格洛犸图”“迷胧幻蛾”等首位声骸描述也含同句，但当前没有对应 `forNext` 生产条目；本批不新增机制。

## 6. 指定验收

| 闸 | 结果 | 原始日志 |
|---|---|---|
| `test-engine` | **全部通过 (645 项)**，exit 0；C583/C650 PASS | `.jxai\tmp\J-123\test-engine-final.txt` |
| `baseline-run` | **1191/1191 通过**；权威漂移 0、未核漂移 0、exempt 1；闸0/1b/2 通过；exit 0 | `.jxai\tmp\J-123\baseline-run-final3.txt` |
| `schema-check` | **H=0**（S3 W72 / S4 W1），结构契约通过；exit 0 | `.jxai\tmp\J-123\schema-check.txt` |
| `migrate-fingerprint` | 对 `_backup\wave2\post\fp-archive-wave2.json`：**4025 行 / 差异 0 行 / 逐位等价**；exit 0 | `.jxai\tmp\J-123\migrate-fingerprint.txt` |

两条预设基线仍为 **1,091,341 / 2,294,977**，一位未动。

环境说明：克隆缺少生成器所需 `.jxai\tmp\echo_final2.json` 与 wave2 指纹存档，均从主仓库对应路径**只读复制**到本克隆后使用；未写主仓库。

## 7. 提交

提交：**`1c1c47ce5123d5c847870f31b583621855f24c1c`**（`fix(J-123): gate bbfs_p5b next recipient by variation skill`），10 个显式路径文件。

报告 `_work\parallel-lane-o.md` 被仓库 `.gitignore` 的 `_work/` 规则排除，按 lane 惯例保留在工作区、不强行纳入提交。仓库无远程，未推送。
