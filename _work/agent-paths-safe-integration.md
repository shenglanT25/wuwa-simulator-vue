# 历史路径安全批 0＋1a 主库集成报告

## 1. 结论

- 来源安全批 0＋1a 已按序、无冲突合入主库；代码与来源报告分别落为主库提交 `963e865fe47110c09c56e65b81b17460327bc4a3`、`77c6507641e7ad4c08797fb082b605e1f179a506`。
- allowlist 由 79 条降为 61 条，精确删除 18 条，无新增、无放宽匹配规则。
- 指定检查全部符合预期：plain 扫描 61 条 / 31 文件 / rc1；allowlist 扫描 0 违规 / rc0；单测 6/6；lint 与文档漂移均 0 违规；11 个 Python 文件编译通过；`git diff --check` rc0。
- 最终完整九闸：**9 通过 / 0 失败 / 0 跳过，rc0**。固定 `skipLedger` 另有 `test-engine@sandbox` 1 项，按派单不跑受限档，且不计 PASS。
- 未改引擎、data、UI；未执行 `ui-v2/build`、受限档或推送；未提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿、机制交流 117。

## 2. 来源与主库提交

| 角色 | 提交 | 说明 |
|---|---|---|
| 主库起点 | `8752ce27e4fbf07a4e193560f096077b4c79e617` | 派单指定 HEAD；合入前 tracked 工作树干净 |
| 来源代码 | `5c1262d6cbc8acc60c6b4b43b0989e59fb9a1077` | `refactor: clear historical paths batch 0 and 1a` |
| 主库代码合入 | `963e865fe47110c09c56e65b81b17460327bc4a3` | 第一笔 cherry-pick，无冲突 |
| 来源报告 | `47cc972435c10c8bccf4cc703eb9af7f4d42037e` | `docs: record safe path cleanup batch 0 and 1a` |
| 主库报告合入 | `77c6507641e7ad4c08797fb082b605e1f179a506` | 第二笔 cherry-pick，无冲突；九闸验收时 HEAD |

来源克隆：`C:\002START\ww-parallel\lane-agent-paths-safe`。本地 fetch 后核对父链：代码提交父提交为主库起点，报告提交父提交为来源代码提交。

## 3. 合入过程

```text
git fetch --no-tags C:\002START\ww-parallel\lane-agent-paths-safe parallel/agent-paths-safe
git cherry-pick 5c1262d6cbc8acc60c6b4b43b0989e59fb9a1077
git cherry-pick 47cc972435c10c8bccf4cc703eb9af7f4d42037e
```

两笔均 rc0，无冲突、无手工解冲突、无额外生成器执行。

## 4. 指定检查

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\agent-paths-safe-integration\`。

| # | 命令 | 退出码 | 末行 | 关键读数 |
|---:|---|---:|---|---|
| 1 | `node _scripts/check-paths.mjs` | 1 | `RESULT: FAIL` | 扫描 339 个代码文件；违规 61 处，涉及 31 个文件 |
| 2 | `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json` | 0 | `RESULT: PASS` | 扫描 339 个代码文件；违规 0 处，涉及 0 个文件 |
| 3 | `node --test _scripts/check-paths.test.mjs` | 0 | `ℹ duration_ms 209.9158` | tests 6 / pass 6 / fail 0 / skipped 0 |
| 4 | `node _scripts/agent-text-lint.mjs --json` | 0 | `}` | `ok=true`；errors=0；warnings=0；failedChecks=0；passedChecks=29 |
| 5 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `}` | `ok=true`；documents=11；violations=0 |
| 6 | 便携 Python `-m py_compile` + 下述 11 个文件 | 0 | （无输出） | 11 个文件全部编译通过 |
| 7 | `git diff --check` | 0 | （无输出） | 无空白错误 |
| 8 | `node _scripts/verify-all.mjs --final --metrics --tag agent-paths-safe-integration --vs-archive .jxai/tmp/b0int/fp-archive-b0.json --json` | 0 | `明细：_work\verify\agent-paths-safe-integration\*.log（含 summary.json）（含 metrics.json）` | 9/0/0；耗时 73.3s |

执行说明：首次临时 PowerShell 包装器因 UTF-8 无 BOM 在 PS5.1 下按 ANSI 解析，含中文的 Python 路径未实际执行；该次无效结果已作废。改为纯 ASCII 码点构造路径后整组重跑，上表均为第二次真实执行结果。

`py_compile` 文件清单：

```text
_docs/archive/scripts/build_final_v3.py
_scripts/build_weapon_full.py
_scripts/check_chars_vs_db.py
_scripts/gen_chain_buffs.py
_scripts/gen_chain_ok.py
_scripts/list_all.py
_scripts/list_remaining.py
_scripts/map_mult.py
_scripts/review_char.py
_scripts/suspect_scan.py
_scripts/type_pending.py
```

## 5. 九闸明细

验收目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\agent-paths-safe-integration\`。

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

固定跳过项：`test-engine@sandbox`，理由为“需独立受限令牌子会话（跳过≠通过）”；派单明确无需受限档，故未补跑，也未计为 PASS。

存档 SHA-256：`80e38b8362aafe7f05019cb8f3d0e494966adce8a1b76ae1d7d6de9e03285648`。

## 6. 剩余 61 条分布

### 6.1 按后续批次

| 批次 | 剩余条数 | 文件数 | 状态 |
|---|---:|---:|---|
| 批 1b | 35 | 17 | 未开始；外部数据根参数化 |
| 批 2 | 23 | 11 | 未开始；含会写生产数据/主 HTML 的生成器 |
| 批 3 | 3 | 3 | 未开始；ffmpeg、跨 lane import、DOM 夹具 |
| **合计** | **61** | **31** | 全部保留在 allowlist |

### 6.2 按当前文件

| 条数 | 文件 |
|---:|---|
| 4 | `_scripts/build_final.py` |
| 4 | `_scripts/emit_table.py` |
| 3 | `_scripts/gen_echo_3c.py` |
| 3 | `_scripts/gen_official_panel.py` |
| 2 | `_scripts/apply_char.py` |
| 2 | `_scripts/audit_unres.py` |
| 2 | `_scripts/check_panel.py` |
| 2 | `_scripts/check_panel_all.py` |
| 2 | `_scripts/check_panel_wiki.py` |
| 2 | `_scripts/cmp_skills.py` |
| 2 | `_scripts/dump_chains.py` |
| 2 | `_scripts/extract_official_type.py` |
| 2 | `_scripts/gen_echo_4c.py` |
| 2 | `_scripts/gen_echo_set.py` |
| 2 | `_scripts/gen_weapons.py` |
| 2 | `_scripts/inject_chain.py` |
| 2 | `_scripts/parse_chains.py` |
| 2 | `_scripts/parse_weapon_reso.py` |
| 2 | `_scripts/rebuild_weapons.py` |
| 2 | `_scripts/review_md_vs_db.py` |
| 2 | `_scripts/scan_chain_skills.py` |
| 2 | `_scripts/scan_diff.py` |
| 2 | `_scripts/scan_type_mismatch.py` |
| 2 | `_scripts/sync_chars_panel.py` |
| 1 | `_scripts/add_extra_echoes.py` |
| 1 | `_scripts/parse_skills.py` |
| 1 | `_scripts/segments/extract-frames.mjs` |
| 1 | `_scripts/segments/seg-lazy-probe.mjs` |
| 1 | `_scripts/sync_skills.py` |
| 1 | `_scripts/write_weapon_full.py` |
| 1 | `_scripts/回归探针.mjs` |

结构化复核：allowlist 共 61 条、31 个文件，规则均为 `ABS-DRIVE`。

## 7. 工作树与提交纪律

合入前主库仅有四个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。两笔 cherry-pick 后此外仅有本会话对 `_memory/WORKLOG.md` 的登记修改。

本报告与 WORKLOG 使用显式路径提交，不使用 `git add -A`；提交范围仅：

```text
_memory/WORKLOG.md
_work/agent-paths-safe-integration.md
```

交付提交后工作树复核状态：

```text
## main
?? _export/
?? ui-v2.zip
?? 技能草稿/
?? 机制交流/117-爱弥斯机制全覆盖描述.md
```

上述四个未跟踪项均保持未暂存、未提交。未推送远程。本报告与 WORKLOG 的交付提交哈希在提交后由最终回执给出。

## 8. 未执行项

- 未执行 `ui-v2/build`：本批未改 UI，且派单明确无需。
- 未执行受限档：派单明确无需；固定 skipLedger 已如实保留。
- 未执行生成器、未重打 zip、未构建 dist。
- 未修改引擎、data、UI 生产件。
- 未提交 `dist/`、`_export/`、`ui-v2.zip`、技能草稿、机制交流 117。
- 未推送远程。
