# B1a 统一资源模型 schema 集成验收报告

> 执行日期：2026-12-11
>
> 集成会话：`dmg-res-model-b1a-integration`
>
> 主库：`C:\002START\鸣潮伤害模拟器2`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1a`

## 1. 结论

| 项目 | 结果 |
|---|---|
| 主库起点 HEAD | `5573e1332d6af3a4590eb4cc68d78d550cc05c6b` |
| 来源提交 | `3271d9e0793ad7633dfe8c8638f971f6937a60cd` |
| 主库合入提交 | `9ffa100a0831f14f08dbc0f9e6a660c102cb9cf9` |
| cherry-pick | 成功；无冲突；仅新增两个脚本与来源报告，共 3 文件 / 2,065 insertions |
| 硬规则 / 告警 | **11 条硬规则 / 4 条告警**，均有单测真打到 |
| 自证 | **28/28**，`failed=0` |
| 单测 | **14/14**，`fail=0` |
| 指定检查 | 7 项全部 exit 0 |
| 九闸终验 | **9 通过 / 0 失败 / 0 跳过**，总 exit 0 |
| build / 受限档 | 按派单未运行 |
| 推送 | 未推送 |

## 2. 来源、主库与合入

| 项目 | 值 |
|---|---|
| 来源分支 | `parallel/dmg-res-model-b1a` |
| 来源提交标题 | `feat(res-model): B1a unified resource model schema + validator` |
| 主库起点 | `5573e1332d6af3a4590eb4cc68d78d550cc05c6b` |
| 主库合入 | `9ffa100a0831f14f08dbc0f9e6a660c102cb9cf9` |
| 合入方式 | 主库最初没有来源提交对象；从本地来源克隆 fetch 分支对象后执行 `git cherry-pick 3271d9e0`，未访问远程 |
| 冲突 | 无 |

提交映射：

| 来源提交 | 主库提交 | 实际范围 |
|---|---|---|
| `3271d9e0793ad7633dfe8c8638f971f6937a60cd` | `9ffa100a0831f14f08dbc0f9e6a660c102cb9cf9` | 新增 `_scripts/resource-model-schema.mjs`、`_scripts/resource-model-schema.test.mjs`、`_work/dmg-res-model-b1a.md` |

合入文件指纹：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-schema.mjs` | 72,098 | `3734C22F42C1B2216A88964750C2D9C49E45D7A33F3C6D921163D4A7E608D08B` |
| `C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-schema.test.mjs` | 14,366 | `56900648F6B00B57141D75DF577C44A95630498FA93D7AE0FE26F4E1409F93A9` |
| `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1a.md` | 26,009 | `775A9AABB308A49C8B4641BC24BA9B4DF806689CC08E634CEED02B34744F8308` |

## 3. 规则、自证与单测

### 3.1 11 条硬规则 / 4 条告警

| 类别 | 数量 | 代码 |
|---|---:|---|
| 硬规则 | 11 | `SCHEMA`、`REF`、`C1`、`C2`、`C4`、`C8`、`C9`、`C13`、`C14`、`C15`、`C16` |
| 告警 | 4 | `C7`、`W14`、`W_UI_ENTRY`、`W_SIG` |

单测中的元检查要求：`HARD_RULES` 与 `WARN_RULES` 的每个码都必须至少被一条用例真实命中，防止“规则写着但不判”。

### 3.2 自证与单测读数

| 命令 | exit | 实测末行 / 读数 |
|---|---:|---|
| `node --check _scripts/resource-model-schema.mjs` | 0 | 无语法错误 |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `[resource-model-schema:selftest] PASS cases=28 failed=0` |
| `node --test _scripts/resource-model-schema.test.mjs` | 0 | `tests 14 / pass 14 / fail 0 / skipped 0` |
| `node _scripts/schema-check.mjs` | 0 | `S0~S5` 全部 `H=0`；`W=72`（S3 71 / S4 1）；`结论：结构契约通过` |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`；errors=0；warnings=0；passedChecks=29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents=11；violations=0 |
| `git diff --check` | 0 | 无 whitespace 错误 |
| `git show --check --oneline 9ffa100a` | 0 | 合入提交范围无 whitespace 错误 |

本批自证覆盖 28 个用例（23 个负例 + 5 个正例）；14 项单测覆盖合法样例、逐码负例、C13/C14/C15/C16 反向自证、告警非哑、元检查、CLI 三种退出码与扫描器防误报。来源 lane 的摘判据实验记录见 `C:\002START\ww-parallel\lane-dmg-res-model-b1a\_work\dmg-res-model-b1a.md` §5.3。

## 4. 九闸终验

执行命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-model-b1a-integration --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json
```

证据目录：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1a-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1a-integration\metrics.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-model-b1a-integration\*.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-model-b1a-integration\verify-all.log`

| 闸 | 结果 | 明细 |
|---|---|---|
| fingerprint | PASS | 4,233 行 / 差异 0 / exit 0 |
| vs-archive | PASS | 差异 0 / exit 0；显式存档 `.jxai/tmp/b0int/fp-archive-b0.json` |
| baseline-run | PASS | 1245/1245；闸0 ✓；闸2 19/19；exit 0 |
| test-engine | PASS | 739 项 / exit 0 |
| schema-check | PASS | H=0；W=72（S3 71 / S4 1）；exit 0 |
| audit-duplicates | PASS | ⑥=0；⑦=0；exit 0 |
| audit-role-branches | PASS | 真分支 0 处 / exit 0 |
| phase-fields | PASS | 踩点 0 条 / exit 0 |
| domtest | PASS | 9/9 支 / 失败 0 / exit 0 |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过**，总 exit 0，耗时 73,967 ms。`test-engine@sandbox` 按派单不跑受限档，保留固定 SKIP 记录；`countsAsPass=false`，不计入 9/0/0。

## 5. 工作树与提交边界

验收后、文档收尾提交前实测：

```text
 M _memory/WORKLOG.md
?? _export/
?? ui-v2.zip
?? 技能草稿/
?? 机制交流/117-爱弥斯机制全覆盖描述.md
```

本报告：`C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1a-integration.md`。

收尾提交只显式加入：

- `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
- `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-model-b1a-integration.md`

不使用 `git add -A`；不提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿或机制交流 117；不推送。

## 6. B1b 下一步

B1b 的目标是把现有声明搬进新模型且不动一位数字（INV-07），建议顺序：

1. **先冻结待裁口径**：`on` 事件枚举、`zone` 词表、`scope:"target"` 与 `stack` 搭配、flag 写原语、`gen:"param"/"na"` 是否放行、`gate` 表达式语法。
2. 写只读 dry-run 适配器 `_scripts/resource-model-from-state.mjs`，为 60 个角色生成模型包，不写 `data/`。
3. 将旧 `rules[]` 拆成 `SourceDef` / `ConsumerDef`，逐条对账资源键、`max/init`、`gen/genWhy`、`axisVal` 与轴级输入。
4. 同时跑旧 `schema-check` S5 与新 `validateModel`，差异为 0 或逐条归因；迁移完成前不得删除旧 S5 两段。
5. 与 UI 入口对账 `rowField` / `resCol` / `axisInputs`，把 `validateModel` 接入迁移脚本 fail-fast，并保留 `--json` 读数。
6. 最后全部迁完、`DATA_STATES.res` 退化为模型包生成物后，才把 S5 换成“读模型包 + 断言等价”的薄壳。
