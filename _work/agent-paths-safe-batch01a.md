# 历史路径清理 · 安全批 0＋1a 报告

## 1. 结论

- 来源主库：`C:\002START\鸣潮伤害模拟器2`
- 来源 HEAD：`8752ce27e4fbf07a4e193560f096077b4c79e617`
- 独立克隆：`C:\002START\ww-parallel\lane-agent-paths-safe`
- 分支：`parallel/agent-paths-safe`
- 代码提交：`5c1262d6cbc8acc60c6b4b43b0989e59fb9a1077`
- 本报告通过后续显式路径文档提交加入克隆。
- 批0＋1a 共清理 **18 条 / 11 个源码文件**；allowlist 从 **79 条降为 61 条**。
- plain 扫描：**339 个代码文件 / 61 处违规 / 31 个文件 / rc=1**，符合预期。
- 带 allowlist 扫描：**0 处违规 / `RESULT: PASS` / rc=0**。
- 未执行任何生成器；未跑九闸、`ui-v2`、build；未推送；未提交 `dist/`、`_export/`、`ui-v2.zip`。

## 2. 克隆独立性核验

| 项 | 实测 |
|---|---|
| 克隆命令 | `git clone --no-hardlinks --no-checkout C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-agent-paths-safe` |
| 起点 | `git checkout -b parallel/agent-paths-safe 8752ce27` |
| 克隆 HEAD | `8752ce27e4fbf07a4e193560f096077b4c79e617` |
| `rev-parse --git-dir` | `.git` |
| `rev-parse --git-common-dir` | `.git` |
| `.git/objects/info/alternates` | 不存在 |
| `count-objects -v` | `count: 2010`；`in-pack: 17569`；`packs: 3` |

结论：`.git` 为克隆自带独立目录，无 alternates，未与主库共享 object 库。

## 3. 逐文件改动

| 文件 | 批 | 改动 | 删除 allowlist |
|---|---|---|---|
| `_scripts/_archive/build_final_v3.py` → `_docs/archive/scripts/build_final_v3.py` | 0 | 100% 原样迁出 `_scripts/` 扫描根；迁后 SHA-256 仍为 `f8fca5a3d444ad9a663ffd8a110dedc8d119f981bebd5dd58d5bd8ca6580c0a5` | 4 |
| `_scripts/build_weapon_full.py` | 1a | 引入 `os`；`ROOT = dirname(dirname(abspath(__file__)))`；`D = ROOT` | 1 |
| `_scripts/check_chars_vs_db.py` | 1a | 引入 `os`；推导 `ROOT`；`D = os.path.join(ROOT, "data")` | 1 |
| `_scripts/gen_chain_buffs.py` | 1a | 引入 `os`；推导 `ROOT`；`D = ROOT` | 1 |
| `_scripts/gen_chain_ok.py` | 1a | 引入 `os`；推导 `ROOT`；`D = ROOT` | 1 |
| `_scripts/list_all.py` | 1a | 引入 `os`/`tempfile`；`sys.path` 改为脚本所在目录；输出改到 `tempfile.gettempdir()/allchars.txt` | 2 |
| `_scripts/list_remaining.py` | 1a | 引入 `tempfile`；`sys.path` 改为脚本所在目录；输出改到 `tempfile.gettempdir()/remaining.txt` | 2 |
| `_scripts/map_mult.py` | 1a | 引入 `os`；推导 `ROOT`；`D = ROOT` | 1 |
| `_scripts/review_char.py` | 1a | 引入 `os`/`tempfile`；`OUT` 改到 `tempfile.gettempdir()/review_out.txt` | 1 |
| `_scripts/suspect_scan.py` | 1a | 引入 `os`/`tempfile`；`sys.path` 改为脚本所在目录；输出改到 `tempfile.gettempdir()/susp.txt` | 2 |
| `_scripts/type_pending.py` | 1a | 引入 `os`；推导 `ROOT`；`sys.path` 改为脚本所在目录；输出改到 `ROOT/_docs/type待核.md` | 2 |
| `_scripts/check-paths.historical.json` | 0＋1a | 精确删除上述 18 条；无新增、无放宽匹配规则 | 18 |

编码与行尾核验：

- `list_all.py`、`list_remaining.py` 改后仍为 **UTF-8(BOM)**。
- 两文件改后均仍为 **1 处 CRLF（末行）＋其余 bare LF**，与改前一致。
- 其余改动文件保持 UTF-8 无 BOM / LF。
- allowlist 改后仍为 UTF-8 无 BOM / CRLF（70 行 CRLF，0 行 bare LF）。

## 4. 指定命令与结果

完整日志目录：`C:\002START\ww-parallel\.jxai\tmp\paths-safe-validation\`

| # | 命令 | 退出码 | 末行 | 关键读数 |
|---|---|---:|---|---|
| 1 | `node _scripts/check-paths.mjs` | 1 | `RESULT: FAIL` | `扫描 339 个代码文件；违规 61 处，涉及 31 个文件` |
| 2 | `node _scripts/check-paths.mjs --allowlist _scripts/check-paths.historical.json` | 0 | `RESULT: PASS` | `扫描 339 个代码文件；违规 0 处，涉及 0 个文件` |
| 3 | `node --test _scripts/check-paths.test.mjs` | 0 | `ℹ duration_ms 201.4168` | `tests 6 / pass 6 / fail 0 / skipped 0` |
| 4 | `node _scripts/agent-text-lint.mjs --json` | 0 | `}` | `ok=true`；`errors=0`；`warnings=0`；`failedChecks=0`；`passedChecks=29` |
| 5 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | `}` | `ok=true`；`documents=11`；`violations=0` |
| 6 | `C:\002START\jx-assistant\jxai\技能\_runtime\python\python.exe -m py_compile` + 下述 11 个改动 `.py` | 0 | （无输出） | 11 个文件全部编译通过；生成的 `__pycache__` 已清理 |
| 7 | `node --check`（改动 `.mjs`/`.js`） | N/A | N/A | 本批改动 `.mjs`/`.js` 文件数为 0 |

py_compile 文件清单：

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

补充只读核对：

- `git diff --check`：rc=0。
- allowlist 双向对账：旧 79、新 61、删除 18、新增 0。
- `_scripts/*.py` 中 `new-chat-2` 行数：**32**（报告批1a预期值）。
- `_scripts/*.py` 中 `001-game-ww` 行数：**25**；另有 `_scripts/test-engine.mjs:25618` 注释 1 行，合计 **26**（报告预期值）。

## 5. 提交范围

代码提交 `5c1262d6cbc8acc60c6b4b43b0989e59fb9a1077` 的 staged 名称状态：

```text
R100 _scripts/_archive/build_final_v3.py -> _docs/archive/scripts/build_final_v3.py
M    _scripts/build_weapon_full.py
M    _scripts/check-paths.historical.json
M    _scripts/check_chars_vs_db.py
M    _scripts/gen_chain_buffs.py
M    _scripts/gen_chain_ok.py
M    _scripts/list_all.py
M    _scripts/list_remaining.py
M    _scripts/map_mult.py
M    _scripts/review_char.py
M    _scripts/suspect_scan.py
M    _scripts/type_pending.py
```

提交统计：`12 files changed, 30 insertions(+), 42 deletions(-)`；其中归档文件为 100% rename。

## 6. 未完成批次

| 批次 | 剩余条数 | 文件数 | 状态 |
|---|---:|---:|---|
| 批1b | 35 | 17 | 未开始；外部数据根参数化 |
| 批2 | 23 | 11 | 未开始；含会写生产数据/主 HTML 的生成器 |
| 批3 | 3 | 3 | 未开始；ffmpeg、跨 lane import、DOM 夹具 |
| **合计剩余** | **61** | — | 全部保留在 allowlist，plain 扫描仍按预期 rc=1 |

本报告未把批1b/2/3 纳入改动，也未运行报告明令禁止的生成器或全量验收闸。
