# fix-t2-t5-integration · T2 官方面板爆伤生成 / T5 负零显示集成验收

> 日期：2026-12-12（数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`74669ae494b383234c898d1dfea8097717ded246`
>
> 来源克隆：`C:\002START\ww-parallel\lane-fix-t2-t5`（分支 `parallel/fix-t2-t5`，起点 `213a3697`）
>
> 来源提交：`e0518861e636f0193b28115dee27ecb0dc7e84b6`
>
> 派单口径：cherry-pick、冲突停止；不得运行 `gen_official_panel.py main()`，不改生产 `data/角色-面板.js`／`data/角色-官方面板.js`；只合生成器、`check_panel_wiki`、`damage.js`、测试与报告；WORKLOG 保留主库历史；指定检查、九闸、build、8787 双地址字节核验；只提交必要 WORKLOG/报告，不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `74669ae4`（主库起点）→ `e0518861` = **`be339491`**（7 文件，+363/−69） |
| 冲突 | **仅 `_memory/WORKLOG.md` 1 处内容冲突**；来源新增 lane 行与主库已重排历史撞位。经 Wu 授权按“保留主库全部历史 + 来源 lane 行 + 本次集成行”的并集解决；其余 6 文件与来源提交逐字一致 |
| T2 保护面 | **未运行生成器 `main()`**；生产 `data/角色-面板.js`、`data/角色-官方面板.js` 改前改后字节数/SHA-256 完全一致 |
| T2 定向测试 | **6/6 OK**（真实九人 16% 官方推导、真实缓存兜底、歧义多条不求和、缺失 vs 显式 0、无生产写副作用、旧行为改坏必红） |
| T5 边界 | `-0`、`-Number.MIN_VALUE`、`(-0.5,0)` 统一显示 `0`；恰好 `-0.5` 仍为 `-1`；`formatDamage`/`formatDps` 同口径；引擎、缓存、排序、CSV/JSON 精度不变 |
| 核心读数 | Python **6/6**｜ui-v2 **463/463**｜test-engine **783**｜baseline **1255/1255**｜runtime **426 轴 0 差异 / 327 准入** |
| 结构/文本 | schema **H=0/W=72**｜admission **327/327/0**｜lint **0/0/29**｜文档 **11/0**｜路径 **351/0**｜`git diff --check` 无输出 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger 1`（按派单未跑受限档，跳过 ≠ 通过）；耗时 117.1 s |
| 构建 | 226 modules / exit 0；`ui-v2/dist/index.html` **3,958,443 B**（较 G5 档 3,958,402 B，**+41 B**） |
| dist SHA-256 | `aab154f2ecbcc2eb96ae13feb30605c1b1e50e0a93aa05afd7042ead45ca6a05` |
| SW 版本 | `aab154f2ecbc`（`dist/sw.js` 的 `CACHE_VERSION`，= SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,958,443 B / SHA-256 同 dist**；`fc /b` 三方逐字节一致 |
| 推送 | **未推送** |

### 1.1 数字变动

| 指标 | G5 集成后 | 本批 | 差额 | 原因 |
|---|---:|---:|---:|---|
| Python 生成器测试 | 0（本批新增） | **6** | **+6** | 新增 T2 纯函数回归 |
| ui-v2 测试 | 462 | **463** | **+1** | 新增 T5 负零/四舍五入边界测试 |
| test-engine | 783 | **783** | 0 | 本批不改引擎/数据/断言 |
| baseline-run | 1255/1255 | **1255/1255** | 0 | 无卡重锁、无数字漂移 |
| runtime 轴 / 准入 | 426 / 327 | **426 / 327** | 0 | 资源模型未改 |
| `dist/index.html` | 3,958,402 B | **3,958,443 B** | **+41 B** | T5 显示层归一化代码进入 UI bundle；T2 生成器不进入运行时 bundle |

---

## 2. 提交映射与冲突处理

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `74669ae4` | 主库起点（G5 readers 集成报告与指纹新档） |
| `e0518861` | **`be339491`** | `fix: derive official panel crit damage and normalize negative zero display`；7 文件，+363/−69 |
| — | 收尾 docs 提交 | 本报告 + `_memory/WORKLOG.md` 最终登记；哈希见最终 `git log`，未推送 |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-fix-t2-t5 parallel/fix-t2-t5`，只引入提交对象，不推不改来源分支。
- 冲突文件：`_memory/WORKLOG.md`。来源在表头插入 `fix-t2-t5` lane 行；主库自 `213a3697` 后已重排并新增 G5/G3/G6 等历史行。
- 处理：先按派单停止；Wu 授权后保留主库全部历史，加入来源 lane 行与本次集成行，`git add -- _memory/WORKLOG.md` 后 `git cherry-pick --continue`。
- 其余 6 文件：`git diff --cached e0518861 -- _scripts/check_panel_wiki.py _scripts/gen_official_panel.py _scripts/test_gen_official_panel.py _work/fix-t2-t5.md ui-v2/src/format/damage.js ui-v2/tests/damageIntegerDisplay.test.js` **无输出**，即与来源提交逐字一致。
- WORKLOG 体积：加入两行后首次 lint 报 `30780 B > 30720 B`；按既有 ACTIVE-SIZE 口径把更早的“高影响五角色资源批”长摘要压成 Git/报告归档指针（保留提交映射与报告路径），最终 **30,027 B**，lint 复绿。主库历史未删除。

---

## 3. T2：生成器 `bCdm` 修复与保护面

### 3.1 实现

1. `gen_official_panel.py` 拆出纯函数 `build_official_panel`、`render_official_panel`、`sync_panel_source`；import 不再要求 `WW_EXT_ROOT`，也不读写数据；只有 `__main__` 进入写盘入口。
2. 官方 90 级 tab 的“暴击伤害”是**总爆伤**：`bCdm = round(total_cdm - 1.5, 4)`。例如 `150%（166％）` → `0.16`，`150%` → `0.0`。
3. `check_panel_wiki.pct_of` 增加全角百分号归一：`166％` 不再漏取括号值。
4. 官方缺爆伤单元格时才读 `_scripts/_appfeng-cache`：单条直用；真实九人的 `2.40%×2 + 5.60%×2` 成对结构可加；同名多 id、缺值、其它多条结构跳过，不静默求和。
5. 两源都缺时省略 `bCdm`，同步保留 `DATA_CHAR_DB` 原值；显式官方 0 与缺失严格区分。

### 3.2 生产保护面实测

| 文件 | 改前字节 | 改前 SHA-256 | 改后字节 | 改后 SHA-256 | 结果 |
|---|---:|---|---:|---|---|
| `C:\002START\鸣潮伤害模拟器2\data\角色-面板.js` | 22,271 | `f8b99d4525408cb50b92654767b462b8ce1ae60a64360637041a560a46217ca5` | 22,271 | `f8b99d4525408cb50b92654767b462b8ce1ae60a64360637041a560a46217ca5` | 逐字节不变 |
| `C:\002START\鸣潮伤害模拟器2\data\角色-官方面板.js` | 9,644 | `ec5ac62da3d620d19dda052b31993b4a99b2882ee7f6830cfe0d3adee64f478e` | 9,644 | `ec5ac62da3d620d19dda052b31993b4a99b2882ee7f6830cfe0d3adee64f478e` | 逐字节不变 |

`git diff 74669ae4 -- data/角色-面板.js data/角色-官方面板.js` 无输出。未运行 `gen_official_panel.py main()`，未重生成生产官方面板。

### 3.3 6 条测试

命令：

```powershell
C:\002START\jx-assistant\jxai\技能\_runtime\python\python.exe -m unittest discover -s _scripts -p test_gen_official_panel.py -v
```

结果：`Ran 6 tests in 0.057s` / `OK`。

| 测试 | 证明 |
|---|---|
| 真实九人 16% 官方推导 | 九名真实缓存角色逐一构造 `150%（166％）`，生成与生产 DB 全相等；同步后仍 `0.16` |
| 真实缓存兜底 | 官方缺爆伤单元格时，真实九人缓存仍全部得到 `0.16` |
| 歧义多条不静默求和 | `2.40/2.40/5.60` 三条不完整结构与 `2.40%×4` 同值重复均跳过；输出省略且保留 DB `0.16` |
| 缺失 vs 显式 0 | 两源缺失不写字段；官方明确 `150%` 写 `0.0` |
| 无生产写副作用 | import/render 前后两份生产 data 字节相同 |
| 旧行为改坏必红 | 临时恢复官方分支 `bCdm=0.0`，九人测试 FAIL；还原后 6/6 复绿（来源 lane 已实测，合并后常驻测试复验） |

> 执行备注：派单所写 `python -m unittest _scripts/test_gen_official_panel.py` 在当前便携 Python 下报 `ModuleNotFoundError: No module named '_scripts'`（`_scripts` 不是包），未作为通过证据；改用来源报告同款 `unittest discover -s _scripts -p test_gen_official_panel.py -v`，实测 6/6 OK。

---

## 4. T5：负零显示边界

实现：`ui-v2/src/format/damage.js` 新增共用 `normalizeIntegerZero`，`formatDamage` 与 `formatDps` 都先归一化再交给 `Intl.NumberFormat`。

| 输入 | 输出 | 口径 |
|---|---|---|
| `-0.4` / `-0.49` / `-0` / `-Number.MIN_VALUE` | `0` | 负数四舍五入到 0 时不保留负号 |
| `-0.5` / `-0.500001` | `-1` | 恰好半整数仍按既有四舍五入 |
| `0.4` / `0.49` | `0` | 正数边界不变 |
| `0.5` | `1` | 正数半整数不变 |
| `-1.4` / `-1.5` / `-1234.5` | `-1` / `-2` / `-1,235` | 千分位与负数四舍五入口径不变 |

边界：只修伤害/DPS 显示；倍率、时间、资源、属性面板及 CSV/JSON 导出不在本次取整范围；非有限数等既有 `Intl` 行为未扩展。反向自证：直接调用 `integer.format(value)` 时新增测试报 `actual '-0' / expected '0'`；还原后复绿。

---

## 5. 指定检查（合并后最终件实跑）

| # | 命令 | exit | 实测 |
|---:|---|---:|---|
| 1 | Python `unittest discover ... test_gen_official_panel.py` | 0 | **6/6 OK** |
| 2 | `cd ui-v2 && npm test` | 0 | **tests 463 / pass 463 / fail 0 / skipped 0** |
| 3 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (783 项)** |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255**；权威漂移 0 / 未核漂移 0 / exempt 1；闸0 ✓；闸1b 三方逐字相等；闸2 **19/19** |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1，既有警告）；DATA_STATES 58 / BUFFS 525 |
| 6 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426**｜与 legacy 逐位一致 **426**｜差异 **0**｜准入 supported **327/327** |
| 7 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources **327** / supported **327** / blocked **0**；sha256 `9ae4ae3514da5dd96f6e93723f322b373a453b83c0094e7e018f1f604609332f` |
| 8 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true / errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| 9 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 10 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **351** / violations **0** |
| 11 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出 |

日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\fix-t2-t5-integration\`。`npm test` 有既有 Vite HMR `Port 24678 is already in use` 警告，但 463/463 通过、fail 0；未影响结果。

---

## 6. 九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag fix-t2-t5-integration `
  --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（显式指定当前 post-G5-readers 档） |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜783 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单“无需受限档”，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0 / W=72 / exit 0 |
| audit-duplicates | PASS｜⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | PASS｜真分支 0 处 / exit 0 |
| phase-fields | PASS｜踩点 0 条 / exit 0 |
| domtest | PASS｜9/9 支 / 失败 0 / exit 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 117.1 s**。明细：`C:\002START\鸣潮伤害模拟器2\_work\verify\fix-t2-t5-integration\summary.json`、`metrics.json` 与同目录 `*.log`。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2 && npm run build` → **226 modules / exit 0**（vite 6.4.6 + singlefile，1.86 s） |
| `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` | **3,958,443 B** |
| SHA-256 | `aab154f2ecbcc2eb96ae13feb30605c1b1e50e0a93aa05afd7042ead45ca6a05` |
| SW `CACHE_VERSION` | `aab154f2ecbc` |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **HTTP 200**，3,958,443 B，sha256 同 dist |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **HTTP 200**，3,958,443 B，sha256 同 dist |
| 逐字节核验 | `fc /b dist 127`、`fc /b dist lan`、`fc /b 127 lan` 均 **`FC: no differences encountered` / exit 0** |
| 服务进程 | PID **15220**：`node server/serve.mjs --port 8787`；服务每次请求读取 `dist/index.html`，构建后即时生效，未重启 |

`dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 均未入库。

---

## 8. 工作树与提交

- 实现提交 `be339491` 已包含来源 7 文件；收尾只提交：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\fix-t2-t5-integration.md`（`_work/` 在 `.gitignore`，使用 `git add -f -- <显式路径>`）
- 既有未跟踪项保持不动：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未提交：`ui-v2/dist/`、上述 4 项既有未跟踪；**未推送**。
- 提交前核 `git diff --cached --name-only` 与 `git diff --cached --check`，禁止 `git add -A`。

---

## 9. 剩余边界与下一批建议

1. **T2 官方源冲突**：当前官方源优先；未来官方与缓存冲突不会自动告警。建议下一小批增加“官方/缓存不一致”显式诊断，仍不静默覆盖。
2. **T2 生产重生成**：本批按保护面未运行 `main()`，磁盘 `data/角色-官方面板.js` 旧 `bCdm:0` 仍在；只在另行明确授权后重生成，并先做两份 data 的字节快照与回归。
3. **T2 缓存结构变化**：保守兜底只接受真实九人的成对结构；未来缓存结构变化会跳过并保留 DB，需要人工复核。
4. **T5 显示范围**：只覆盖伤害/DPS；倍率、时间、资源、属性面板及导出格式不在本批。若需要统一“其它数值负零”，另立显示口径批，避免误改非伤害字段。
5. **G5 后续建议**：心「疾霆持续期间上限变化再补」＋露西「非正式握手每秒生成」可合成“事件源扩展”小批；资源语义文案批可更正 `_work/all-character-resource-mechanics-audit.md` 的 G3/G5 条目并同步 112 号；`机制交流/117`、`_export/`、`ui-v2.zip` 的归档/清理口径仍需单独拍板，本批未动。
