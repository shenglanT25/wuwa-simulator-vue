# B1b 统一资源模型迁移适配器集成验收报告

> 执行日期：2026-12-11
>
> 集成会话：`dmg-res-model-b1b-integration`
>
> 主库：`C:\002START\鸣潮伤害模拟器2`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1b`

## 1. 结论

| 项目 | 结果 |
|---|---|
| 主库起点 HEAD | `7bec784d7ee6a1cf6319cc518604f60110c0b3d7` |
| 来源分支 / 基点 | `parallel/dmg-res-model-b1b` / `e5d37e324a0d8254441be4e457bed8a9d58e1206` |
| 合入方式 | 从本地来源克隆 fetch 对象后，按 `git log --reverse` 的实际顺序逐笔 cherry-pick |
| cherry-pick | 4/4 成功；无冲突 |
| 适配器自检 | **24/24**，`failed=0` |
| 适配器单测 | **20/20**，`fail=0` |
| dry-run | **预期 exit 1**；`errors=0`、`violations=3`，唯一失败源为景燃 `lx` 的 F4 数值写 |
| 双向对账 | `ok=true`、`mismatches=0`，8 项检查 diff 全 0 |
| 只读保护 | `data/机制-状态.js`、`data/枚举-乘区.js` dry-run 前后 SHA-256 均不变 |
| 九闸终验 | **9 通过 / 0 失败 / 0 跳过**，总 exit 0 |
| build / 受限档 | 按派单未运行 |
| 推送 | 未推送 |

## 2. 提交核对与映射

### 2.1 实际顺序

派单预填顺序为 `7a37183d → aed46f70 → 940b51d5 → f1fc4599`；实际 `git log --reverse e5d37e32..parallel/dmg-res-model-b1b` 为：

```text
7a37183d feat(res-model): B1b read-only migration adapter + dry-run
940b51d5 docs(res-model): B1b dry-run report
aed46f70 fix(res-model): B1b dry-run clears stale model bundles before writing
f1fc4599 docs(res-model): B1b report final readings and fingerprints
```

本次按实际父链顺序合入，没有重排提交。

### 2.2 提交映射与文件清单

| 来源提交 | 主库提交 | 文件清单 |
|---|---|---|
| `7a37183d3a31a2c182f8a3d30e99e75429a34c80` | `3c598dcfc696270721fe269b924c6489b0f6378b` | 新增 `_scripts/resource-model-adapter.mjs`、`_scripts/resource-model-adapter.test.mjs` |
| `940b51d58c210cea9878b1ccb8cc86f7eff5a2bf` | `5037471574e85e0babb06522af6e5c0092a38434` | 新增 `_work/dmg-res-model-b1b.md` |
| `aed46f70e8373f3910fb759351ba143ce4524888` | `23299ac2104e9aea42350f8d925021a8a3089193` | 修改 `_scripts/resource-model-adapter.mjs`（4 insertions / 1 deletion） |
| `f1fc45992d4995acb2b19931f849edbba849f3a1` | `9c11bb061b26a12ac452a46c11985f4527da5ecc` | 修改 `_work/dmg-res-model-b1b.md`（4 insertions / 3 deletions） |

合入后生产件文件指纹：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-adapter.mjs` | 111,285 | `31127B9991569C5783F3BD856EA4CF18B86398C6366A5AE7037F5707CC80F10E` |
| `C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-adapter.test.mjs` | 21,426 | `D63CD526F899E047E883CE91B2040138FB2E36CD8A84A36CFC7243DB45CD1233` |
| `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1b.md` | 30,218 | `CF1546B77C43B9AF73C58DFB98ADF7BC6FECB976EBA550395C74D113EC3C4243` |

## 3. 指定检查

| 命令 | exit | 实测读数 |
|---|---:|---|
| `node --check _scripts/resource-model-adapter.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `[resource-model-adapter:selftest] PASS cases=24 failed=0` |
| `node --test _scripts/resource-model-adapter.test.mjs` | 0 | `tests 20 / pass 20 / fail 0 / skipped 0` |
| `node _scripts/schema-check.mjs` | 0 | `H=0`；`W=72`（S3 71 / S4 1）；`结论：结构契约通过` |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`；errors=0；warnings=0；passedChecks=29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents=11；violations=0 |
| `git diff --check` | 0 | 无 whitespace 错误 |

## 4. dry-run 预期失败与只读验收

执行：

```powershell
node _scripts/resource-model-adapter.mjs --dry-run
```

实测 exit **1**，末行：

```text
[resource-model-adapter] FAIL 角色 55（失败 0）resources=264 sources=149 consumers=93 passives=17 anomalies=11 windows=4 axisInputs=20 kinds=count:106/energy:3/flag:34/form:77/internal:3/stack:37/window:4 unmapped=1016 errors=0 violations=3
```

### 4.1 唯一失败源：3 条 F4 违规

| 规则 | 旧值 | 判定 |
|---|---:|---|
| 景燃 `lx` `rules[11].set` | `1` | `ADAPTER.FLAG_NUMERIC_WRITE`；flag 只允许布尔写 |
| 景燃 `lx` `rules[12].set` | `1` | `ADAPTER.FLAG_NUMERIC_WRITE`；flag 只允许布尔写 |
| 景燃 `lx` `rules[15].set` | `0` | `ADAPTER.FLAG_NUMERIC_WRITE`；flag 只允许布尔写 |

`summary.json` 实测：`errors=[]`、`violations` 恰为上述 3 条、`failed=true`。因此 exit 1 是派单要求的预期结果，不记作通过，也未擅自修改数据。

### 4.2 对账与只读保护

`reconcile.json`：`ok=true`、`mismatches=0`；res、stack、gain、take+clear、未知 gain、stack.buff、窗口、逐角色一一对应 8 项 `diff` 均为 0。

| 数据文件 | dry-run 前 SHA-256 | dry-run 后 SHA-256 | 结果 |
|---|---|---|---|
| `C:\002START\鸣潮伤害模拟器2\data\机制-状态.js` | `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8` | `5308A424948885DBEA7A822169EB75AFB5D06C00C31AA046112F473B1E037CF8` | 不变 |
| `C:\002START\鸣潮伤害模拟器2\data\枚举-乘区.js` | `1967B8BCE4D98A25BB3032A2BB537D1FCF6D2A0CB22C988A7882C632A46EAB8B` | `1967B8BCE4D98A25BB3032A2BB537D1FCF6D2A0CB22C988A7882C632A46EAB8B` | 不变 |

dry-run 产物：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\resource-model-dryrun`。

## 5. 九闸终验

执行：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-model-b1b-integration --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json
```

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1b-integration`。

| 闸 | 结果 | 明细 |
|---|---|---|
| fingerprint | PASS | 4,233 行 / 差异 0 / exit 0 |
| vs-archive | PASS | 60 角色 / 236 段轴 / 4,233 行；差异 0 / 硬失败 0 / exit 0 |
| baseline-run | PASS | 1245/1245；闸0 ✓；闸2 19/19；exit 0 |
| test-engine | PASS | `全部通过 (739 项)` / exit 0 |
| schema-check | PASS | H=0；W=72（S3 71 / S4 1）；exit 0 |
| audit-duplicates | PASS | ⑥=0；⑦=0；exit 0 |
| audit-role-branches | PASS | 真分支 0 处 / exit 0 |
| phase-fields | PASS | 踩点 0 条 / exit 0 |
| domtest | PASS | 9/9 支 / 失败 0 / `RESULT: PASS` / exit 0 |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过**，总 exit 0，耗时 74,646 ms。`test-engine@sandbox` 按派单不跑受限档，保留固定 SKIP 记录；`countsAsPass=false`，不计入 9/0/0。

## 6. B1c 必修缺口

当前 `unmapped=1016`，其中 `blocksB1c=true` 共 **576** 条。按依赖顺序，B1c 至少必须处理：

| # | 缺口 | 证据量 | 不处理的后果 |
|---|---|---:|---|
| 1 | **StateWriteDef / 写原语缺失** | `stateWrite.numeric` 153 + `stateWrite.form` 122 + `stateWrite.flag` 66 = 341；348 条 `set` 仅 4 条升窗 | 资源状态机无法迁移 |
| 2 | **ConsumerDef 缺 `gate`** | 43 | 消耗会在不满足条件的行发生 |
| 3 | **ConsumerDef 缺 `icd`** | 1 | 清宵 `rules[12].take.jue` 的 1 秒 ICD 丢失 |
| 4 | **stack 的 `dur/decay` 无字段** | 28 | 层数时长、刷新、衰减语义丢失 |
| 5 | **stack.buff 仅支持纯线性形** | 18/35 未映射 | 动态 buff 与条件/门槛型每层 buff 漏迁 |
| 6 | **DATA_RES_GAIN 无对应实体** | 1（今汐韶光 normal/coop 两支） | 韶光生成链断链 |
| 7 | **DATA_STATES_GENERIC 无归属** | 7 块 | 7 套套装条件包无法实例化 |
| 8 | **anyChr 无字段** | 74 条 / 21 角色 | 逐角色实例化与受益归属丢失 |
| 9 | **窗口候选拒绝规则需收窄** | 54 | 带 if、多开窗、哨兵等窗口只能降级 form |
| 10 | **targetScoped 非数值资源口径待裁** | 3（千咲） | 模型不分桶与引擎现状不一致 |
| 11 | **flag 数值写数据卫生** | 3（景燃 `lx`） | F4 持续拒绝 dry-run；应改布尔并全库回扫 |
| 12 | **resCol 与资源实体不对齐** | 2（丹瑾彤华、爱弥斯即刻响应） | UI 资源列无唯一资源真值 |
| 13 | **旧 passive 仅散文** | 1（卡提希娅决意） | 无法构造 threshold/per/zone 读者 |

另需在写原语落地后抽取 `reader.expression` 198 条读取点，并据实测下降 C7 死资源告警；当前 C7=147、W_UI_ENTRY=8。

## 7. 工作树与提交边界

九闸后、文档收尾提交前实测：

```text
## main
 M _memory/WORKLOG.md
?? _export/
?? ui-v2.zip
?? 技能草稿/
?? 机制交流/117-爱弥斯机制全覆盖描述.md
```

本报告：`C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1b-integration.md`。

收尾提交只显式加入：

- `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
- `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1b-integration.md`

`_work/` 为既有忽略目录，报告按惯例使用 `git add -f -- <显式路径>`。不使用 `git add -A`；不提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿或机制交流 117；不推送。
