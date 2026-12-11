# 历史路径清理 · 批2＋批3 主库最终集成报告

## 1. 结论

- 已按派单顺序、无冲突合入批2与批3：来源 `29e0e2bf` → 主库 `e99513e7`，来源 `e0100ef6` → 主库 `d4a2ee45`。
- 历史路径 allowlist 精确对账为 **79 → 26 → 3 → 0**；当前 `_scripts/check-paths.historical.json` 的 `allowlist` 为 `[]`。
- plain 与显式 allowlist 两种扫描均为 **0 违规 / 0 文件 / rc0**；路径单测 **6/6**；lint **0 errors / 0 warnings**；文档漂移 **0 violations**。
- 11 个改动 Python 文件 `py_compile` 全部 rc0；3 个改动 MJS 文件 `node --check` 全部 rc0。
- `ui-v2` 测试 **423/423 / rc0**，`ui-v2/package-lock.json` 前后 SHA-256 均为 `9db19c9b5a1993e6ed3f4e7127aa731e091bde0ab61b1d31cd8e35f7e41664b2`，未变化。
- 最终完整九闸 **9 通过 / 0 失败 / 0 跳过 / rc0**。固定 `skipLedger` 另有 `test-engine@sandbox` 1 项，按派单不跑受限档，且不计 PASS。
- 未执行任何生成器、未 build、未跑受限档、未推送；未提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿或机制交流 117。

## 2. 来源与提交映射

| 角色 | 提交 | 说明 |
|---|---|---|
| 主库起点 | `d8961e00a7aab4f3b014e9d403724998e6872348` | 派单指定 HEAD；合入前仅有四个既有未跟踪项 |
| 批2来源 | `29e0e2bfa9e6c018c48d9fa87457db23a22d6d42` | 23 条 / 11 个 `.py`；来源 `C:\002START\ww-parallel\lane-agent-paths-2` |
| 批2主库合入 | `e99513e7f63771f2f36f81f3ea4a8154368b2090` | 第一笔 cherry-pick，无冲突 |
| 批3来源 | `e0100ef63c295a1e819e63b0ee8de971d764f1ee` | 最后 3 条 / 3 个 `.mjs`；基于批2；来源 `C:\002START\ww-parallel\lane-agent-paths-3` |
| 批3主库合入 | `d4a2ee45af8679fec34581a5d21fdf2d71179e03` | 第二笔 cherry-pick，无冲突；最终九闸时 HEAD |

来源报告：

- `C:\002START\ww-parallel\lane-agent-paths-2\_work\agent-paths-batch2.md`
- `C:\002START\ww-parallel\lane-agent-paths-3\_work\agent-paths-batch3.md`

## 3. 合入过程

主库最初没有来源对象，首次直接 cherry-pick 返回 `fatal: bad object 29e0e2bf...`；这不是代码冲突。随后从指定本地来源仓库 fetch 两个提交到主库对象库，再按序 cherry-pick。

| 步骤 | 命令 | 退出码 | 结果 |
|---:|---|---:|---|
| 1 | `git fetch --no-tags C:\002START\ww-parallel\lane-agent-paths-2 29e0e2bfa9e6c018c48d9fa87457db23a22d6d42` | 0 | 对象入库 |
| 2 | `git fetch --no-tags C:\002START\ww-parallel\lane-agent-paths-3 e0100ef63c295a1e819e63b0ee8de971d764f1ee` | 0 | 对象入库 |
| 3 | `git cherry-pick 29e0e2bfa9e6c018c48d9fa87457db23a22d6d42` | 0 | 主库 `e99513e7`；12 files changed |
| 4 | `git cherry-pick e0100ef63c295a1e819e63b0ee8de971d764f1ee` | 0 | 主库 `d4a2ee45`；4 files changed |

两笔 cherry-pick 均无冲突、无手工解冲突、无额外生成器执行。

## 4. `apply_char.py` 行为变化

| 维度 | 改前 | 改后 |
|---|---|---|
| 写回目标数 | 2 个 | 1 个 |
| 外部 `C:\001-game-ww\数据-新\角色-技能.js` | 会写回 | **不再写回** |
| 旧镜像 `...\new-chat-2\...\data\角色-技能.js` | 会写回 | **不再写回** |
| 当前仓库 `data\角色-技能.js` | 不写 | **唯一写回目标** |
| 缺文件 / 缺 key | 分别跳过并提示 | 对唯一目标保留原有跳过与提示逻辑 |

本批仅对 `_scripts/apply_char.py` 做 `py_compile`，**未执行该生成器**。

## 5. 历史路径 79 → 0 对账

| 阶段 | 本批精确删除 | allowlist 剩余 | plain 违规 | 依据 |
|---|---:|---:|---:|---|
| 初始历史基线 | — | 79 | 79 | 第一批检查器基线 |
| 批1b 后 | 53 | 26 | 26 | 批1b 集成报告 |
| 批2 后 | 23 | 3 | 3 | 批2 来源报告 |
| 批3 后 | 3 | **0** | **0** | 批3 来源报告与主库实测 |

当前结构化读数：

- `_scripts/check-paths.historical.json`：`"allowlist": []`
- `node _scripts/check-paths.mjs`：扫描 339 个代码文件；违规 0 处，涉及 0 个文件；`RESULT: PASS`
- `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json`：扫描 339 个代码文件；违规 0 处，涉及 0 个文件；`RESULT: PASS`

## 6. 指定检查与退出码

| # | 检查 | 退出码 | 实测结果 |
|---:|---|---:|---|
| 1 | `node _scripts/check-paths.mjs` | 0 | 339 文件；0 违规；`RESULT: PASS` |
| 2 | `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json` | 0 | 339 文件；0 违规；`RESULT: PASS` |
| 3 | `node --test _scripts/check-paths.test.mjs` | 0 | tests 6 / pass 6 / fail 0 / skipped 0 |
| 4 | `node _scripts/agent-text-lint.mjs --json` | 0 | `ok=true`；errors 0；warnings 0；failedChecks 0；passedChecks 29 |
| 5 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `ok=true`；documents 11；violations 0 |
| 6 | 11 个改动 `.py` 执行便携 Python `-m py_compile` | 0 | 11/11 通过；详见下表 |
| 7 | 3 个改动 `.mjs` 执行 `node --check` | 0 | 3/3 通过；详见下表 |
| 8 | `npm --prefix ui-v2 test` | 0 | tests 423 / pass 423 / fail 0 / skipped 0 |
| 9 | `git diff --check` | 0 | 无输出，无空白错误 |
| 10 | `node _scripts/verify-all.mjs --final --metrics --tag agent-paths-final-integration --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json` | 0 | 9/0/0；耗时 73.3s |

### 6.1 Python 编译明细

解释器：`C:\002START\jx-assistant\jxai\技能\_runtime\python\python.exe`；缓存重定向到 `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-paths-final-integration\pycache`。

| 文件 | 退出码 |
|---|---:|
| `_scripts/add_extra_echoes.py` | 0 |
| `_scripts/apply_char.py` | 0 |
| `_scripts/build_final.py` | 0 |
| `_scripts/gen_echo_3c.py` | 0 |
| `_scripts/gen_echo_4c.py` | 0 |
| `_scripts/gen_echo_set.py` | 0 |
| `_scripts/gen_official_panel.py` | 0 |
| `_scripts/inject_chain.py` | 0 |
| `_scripts/sync_chars_panel.py` | 0 |
| `_scripts/sync_skills.py` | 0 |
| `_scripts/write_weapon_full.py` | 0 |

`_scripts/inject_chain.py` 保留原有 `\c` 非法转义 `SyntaxWarning`，不影响退出码；本批未顺手修改该无关警告。

### 6.2 MJS 语法检查明细

| 文件 | 退出码 |
|---|---:|
| `_scripts/segments/extract-frames.mjs` | 0 |
| `_scripts/segments/seg-lazy-probe.mjs` | 0 |
| `_scripts/回归探针.mjs` | 0 |

## 7. `ui-v2` 与锁文件

| 指标 | 实测 |
|---|---|
| 命令 | `npm --prefix ui-v2 test` |
| tests | 423 |
| pass | 423 |
| fail / cancelled / skipped / todo | 0 / 0 / 0 / 0 |
| 退出码 | 0 |
| 锁文件改前 SHA-256 | `9db19c9b5a1993e6ed3f4e7127aa731e091bde0ab61b1d31cd8e35f7e41664b2` |
| 锁文件改后 SHA-256 | `9db19c9b5a1993e6ed3f4e7127aa731e091bde0ab61b1d31cd8e35f7e41664b2` |
| 锁文件是否变化 | 否 |

测试日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-paths-final-integration\ui-v2-test.log`。

## 8. 最终九闸

验收目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\agent-paths-final-integration\`。

| 闸 | 状态 | 退出码 | 实测明细 |
|---|---|---:|---|
| fingerprint | PASS | 0 | 4233 行 / 差异 0 |
| vs-archive | PASS | 0 | 差异 0；存档 `.jxai\tmp\b0int\fp-archive-b0.json` |
| baseline-run | PASS | 0 | 1245/1245；闸0 ✓；闸2 19/19 |
| test-engine | PASS | 0 | 739 项 |
| schema-check | PASS | 0 | H=0；W=72（S3 71 / S4 1） |
| audit-duplicates | PASS | 0 | ⑥=0；⑦=0 |
| audit-role-branches | PASS | 0 | 真分支 0 处 |
| phase-fields | PASS | 0 | 踩点 0 条 |
| domtest | PASS | 0 | 9/9 支；失败 0 |

汇总：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 73.3s`。

固定跳过项：`test-engine@sandbox`，理由为“需独立受限令牌子会话（跳过≠通过）”；派单明确无需受限档，因此未补跑，也未计为 PASS。

存档 SHA-256：`80e38b8362aafe7f05019cb8f3d0e494966adce8a1b76ae1d7d6de9e03285648`。

## 9. 工作树与提交纪律

合入前主库既有未跟踪项：

```text
?? _export/
?? ui-v2.zip
?? 技能草稿/
?? 机制交流/117-爱弥斯机制全覆盖描述.md
```

两笔 cherry-pick 后，tracked 工作树仅有本会话对 `_memory/WORKLOG.md` 的登记与完成回写；上述四个未跟踪项始终未暂存、未修改、未提交。

本报告与 WORKLOG 仅使用显式路径提交，不使用 `git add -A`。`_work/` 被 `.gitignore` 排除，报告使用 `git add -f -- _work/agent-paths-final-integration.md` 显式加入；WORKLOG 使用 `git add -- _memory/WORKLOG.md`。交付提交范围仅：

```text
_memory/WORKLOG.md
_work/agent-paths-final-integration.md
```

交付提交后工作树复核状态：

```text
## main
?? _export/
?? ui-v2.zip
?? 技能草稿/
?? 机制交流/117-爱弥斯机制全覆盖描述.md
```

未推送远程。

## 10. 未执行项

- 未执行任何生成器；11 个 Python 文件仅做 `py_compile`，3 个 MJS 文件仅做 `node --check`。
- 未执行 `ui-v2/build`，未生成或提交 `dist/`。
- 未执行受限档；固定 `skipLedger` 已如实保留。
- 未重打 zip，未提交 `_export/`、`ui-v2.zip`、技能草稿或机制交流 117。
- 未推送远程。
