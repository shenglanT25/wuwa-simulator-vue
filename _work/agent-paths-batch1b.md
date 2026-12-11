# 历史路径清理 · 批1b 报告

## 1. 结论

- 批1b 已完成：**35 条 / 17 个 Python 文件**，并同步从 `_scripts/check-paths.historical.json` 精确删除 35 条。
- 来源 HEAD：`7d0bc2eb87317571a7580f33cd97e8c74162da04`。
- 独立克隆：`C:\002START\ww-parallel\lane-agent-paths-1b`。
- 分支：`parallel/agent-paths-1b`。
- 实现提交：`517f90ff18bcc73ab140e40b224e55adf7739da1`（`refactor(scripts): parameterize batch1b historical paths`）。
- 克隆使用 `--no-hardlinks`；`.git` 为独立目录，`objects/info/alternates` 不存在。
- 指定检查全部符合预期：plain **26 条 / rc1**；allowlist **PASS / rc0**；路径单测 **6/6**；lint **0 errors / 0 warnings**；文档漂移 **0 violations**；17 个改动 Python 文件 `py_compile` 全过。
- 未执行生成器、九闸、`ui-v2`、build；未推送；未提交 `dist/`、`_export/`、`ui-v2.zip`。

## 2. 逐文件改动

| 文件 | 改动 |
|---|---|
| `_scripts/audit_unres.py` | T1：`MD` 改为 `ROOT/_docs/技能简写归纳表.md`；T2：`JSONF` 改由 `WW_EXT_ROOT/鸣潮Wiki数据` 推导。 |
| `_scripts/check_panel.py` | T2：`MD` 改由 `WW_EXT_ROOT/鸣潮wiki目录/鸣潮/鸣潮角色` 推导；T1：`JS` 改为 `ROOT/data/角色-面板.js`。 |
| `_scripts/check_panel_all.py` | T1b：`sys.path` 改为脚本所在目录；T2：`JP` 改由 `WW_EXT_ROOT` 推导。 |
| `_scripts/check_panel_wiki.py` | T1：`JS` 改为仓库 `data`；T2：外部 JSON 路径下沉到 `main()` 实际使用点，import 不因缺 `WW_EXT_ROOT` 失败。 |
| `_scripts/cmp_skills.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/dump_chains.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/emit_table.py` | T3：`OUT` 改为 `tempfile.gettempdir()/table_out.txt`；T1：`CUR_DB2` 改为仓库 `data`；T2：外部技能库与 Wiki JSON 在实际读取点惰性推导，import 安全。 |
| `_scripts/extract_official_type.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/gen_weapons.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；按施工单直接删除死变量 `D`。 |
| `_scripts/parse_chains.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/parse_skills.py` | T2：删除模块级外部 `DB` 常量，`load_db()` 在实际读取点推导路径；import 安全。 |
| `_scripts/parse_weapon_reso.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/rebuild_weapons.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/review_md_vs_db.py` | T2：`D` 改由 `WW_EXT_ROOT` 推导；T1：`HTML` 改为仓库根 HTML。 |
| `_scripts/scan_chain_skills.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/scan_diff.py` | T2：`W` 改由 `WW_EXT_ROOT` 推导；T1：`D = ROOT`。 |
| `_scripts/scan_type_mismatch.py` | T1：`D = ROOT`；T2：`W` 改由 `WW_EXT_ROOT` 推导。 |
| `_scripts/check-paths.historical.json` | 从 61 条精确删除上述 17 文件对应的 35 条，剩余 26 条；规则、reviewPolicy、其余条目与 CRLF 行尾均未放宽或改写。 |

四个会被 import 的模块中，本批涉及 `emit_table.py`、`parse_skills.py`、`check_panel_wiki.py`：模块级仅读取 `os.environ.get("WW_EXT_ROOT")`，缺失时报错下沉到 `load_db()` / `cur_of()` / `main()` 等实际使用点。`gen_echo_4c.py` 属批2，本批未触碰。

## 3. 剩余 26 条分布

### 3.1 批2：23 条 / 11 文件（未完成，未触碰）

| 文件 | 条数 |
|---|---:|
| `_scripts/add_extra_echoes.py` | 1 |
| `_scripts/apply_char.py` | 2 |
| `_scripts/build_final.py` | 4 |
| `_scripts/gen_echo_3c.py` | 3 |
| `_scripts/gen_echo_4c.py` | 2 |
| `_scripts/gen_echo_set.py` | 2 |
| `_scripts/gen_official_panel.py` | 3 |
| `_scripts/inject_chain.py` | 2 |
| `_scripts/sync_chars_panel.py` | 2 |
| `_scripts/sync_skills.py` | 1 |
| `_scripts/write_weapon_full.py` | 1 |
| **小计** | **23** |

### 3.2 批3：3 条 / 3 文件（未完成，未触碰）

| 文件 | 条数 |
|---|---:|
| `_scripts/segments/extract-frames.mjs` | 1 |
| `_scripts/segments/seg-lazy-probe.mjs` | 1 |
| `_scripts/回归探针.mjs` | 1 |
| **小计** | **3** |

**合计：26 条 / 14 文件。** plain 红点集合与 allowlist 集合逐条精确相等：`MISSING_FROM_ALLOWLIST=0`、`DEAD_ALLOWLIST=0`。

## 4. 验证命令、退出码与末行

> “末行”取程序输出的最后一行，不含为记录退出码追加的 `RC=` 标记。

| 命令 | 退出码 | 末行 / 结果 |
|---|---:|---|
| `git clone --no-hardlinks --branch parallel/agent-paths-1b <主库> <克隆>`（首次） | 1 | `fatal: Remote branch parallel/agent-paths-1b not found in upstream origin` |
| `git clone --no-hardlinks <主库> <克隆>` + `git checkout -b parallel/agent-paths-1b 7d0bc2eb...` | 0 | `Switched to a new branch 'parallel/agent-paths-1b'` |
| `git rev-parse HEAD` / `git branch --show-current` / `.git` 与 alternates 核验 | 0 | `ALTERNATES_EXISTS=False` |
| 基线 `node _scripts/check-paths.mjs` | 1 | `RESULT: FAIL`（61 条） |
| 基线 `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json` | 0 | `RESULT: PASS` |
| `node _scripts/check-paths.mjs` | 1 | `RESULT: FAIL`（26 条，批2/3 历史红） |
| `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json` | 0 | `RESULT: PASS` |
| `node --test _scripts/check-paths.test.mjs` | 0 | `ℹ duration_ms 193.9487`（tests 6 / pass 6 / fail 0） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `}`（errors 0 / warnings 0 / passedChecks 29） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | `}`（documents 11 / violations 0） |
| 便携 Python 对 17 个改动 `.py` 执行 `-m py_compile` | 0 | `PY_COMPILE_FILES=17 FAILED=0` |
| 缺 `WW_EXT_ROOT` 时的 import 与使用点守卫探针 | 0 | `MISSING_EXT_GUARD=1` |
| plain JSON 红点与 allowlist 双向对账 | 1（plain 预期） | `EXACT_MATCH=True MISSING_FROM_ALLOWLIST=0 DEAD_ALLOWLIST=0` |
| `git diff --check` | 0 | 无输出 |
| `git add <18 个显式路径>` + `git commit -m 'refactor(scripts): parameterize batch1b historical paths'` | 0 | `517f90ff18bcc73ab140e40b224e55adf7739da1` |
| `git add -- _work/agent-paths-batch1b.md`（首次） | 1 | `The following paths are ignored by one of your .gitignore files: _work` |
| `git add -f -- _work/agent-paths-batch1b.md` + `git commit -m 'docs: record agent paths batch1b report'` | 0 | 报告提交（哈希见 `git log -1`） |
| `node --check` | — | 本批无 JS/mjs 改动，未执行。 |

补充：一次 PowerShell 计数命令因 `Select-String -LiteralPath` 不接受通配符而报“路径中具有非法字符”，未产出计数；随后改用 `git grep` 按 `*.py` / `*.mjs` 代码文件口径复核，结果如下。

## 5. 计数与文件安全

| 指标 | 起点 | 终点 | 口径 |
|---|---:|---:|---|
| `_scripts` 代码文件含 `new-chat-2` 的行 | 32 | 16 | `git grep HEAD -- '_scripts/*.py' '_scripts/*.mjs'` 对工作区同口径 |
| `_scripts` 代码文件含 `001-game-ww` 的行 | 26 | 8 | 同上；包含 `test-engine.mjs` 的 1 行注释 |
| allowlist 条数 | 61 | 26 | 精确删除 35 条 |
| plain 违规数 | 61 | 26 | `check-paths.mjs` |
| 改动 Python 文件 | — | 17 | `py_compile` 17/17 |
| 改动 JS/mjs 文件 | — | 0 | 无需 `node --check` |

编码与行尾复核：17 个 Python 文件保持 **UTF-8 无 BOM / 纯 LF**；`check-paths.historical.json` 保持 **UTF-8 无 BOM / CRLF**（删除 35 行后 35 个 CRLF）。`git diff --check` 通过。

## 6. 边界与未完成批次

- 批0、批1a 已在来源 HEAD 中，本批起点 allowlist 为 61 条。
- **批2（23 条 / 11 文件）未完成**：均未修改、未执行。
- **批3（3 条 / 3 文件）未完成**：均未修改、未执行。
- 未执行任何生成器；未跑九闸、`ui-v2`、build；未推送；未提交 `dist/`、`_export/`、`ui-v2.zip`。
- 按派单限定范围，本批只改 17 个源码文件、1 个 allowlist 和本报告；认领信息记录在本报告，未扩改 `_memory/WORKLOG.md`。
- `_work/` 整体被忽略以排除大型中间产物，但仓库已有 130 个受跟踪的 `_work` 文件；本报告沿用既有报告惯例，仅对 `_work/agent-paths-batch1b.md` 这一个显式路径使用 `git add -f`，未夹带其他 `_work` 产物。
