# UI 修复集成验收报告

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 起点：`43e5336f0065b00a2ed4eca57efac63bd13c0d33`
- 来源：`C:\002START\ww-parallel\lane-event-dodge-success`
- 集成方式：先 `fetch` 来源，再按派单顺序 `cherry-pick -x`
- 结论：两项 UI／文案修复已合入；UI 专项全绿，build 与 8787 双地址逐字节一致；未推送。

## 1. 来源与落地提交

| 顺序 | 来源提交 | 内容 | 主库提交 |
|---|---|---|---|
| 1 | `0f174f16c1f4bf1470cf32f99573311b382ebb99` | 资源异常按当前轴角色集合与所有者归属过滤，修「穗穗延奏行显示千咲【命弦·本流】」串台 | `9b3a11b7ae6fe11109275638f473c5a1cc212d72` |
| 2 | `ca0386987601974c2c0c9ba3ac07f266f6129240` | 穗穗延奏「手改」死字段可清；`AXIS_HINTS` 改指真实轴级输入 `ssXwFfx` | `d8e34aa8` |

来源两个提交同父 `10a0b076`，按上述顺序落地。首次 `fetch` 在受限令牌档被 ACL 拒绝（`couldn't create signal pipe, Win32 error 5`），申请一次完全访问后成功 fetch；后续按常设「允许工作区外执行命令」执行。

## 2. 冲突处理与生成件

### 2.1 冲突

| 文件 | 处理 |
|---|---|
| `_memory/WORKLOG.md` | 保留主库历史，加入来源 lane 行与本批认领行。为满足 `ACTIVE-SIZE` 30 KiB 上限，将 4 条已归档集成批压缩为指向 §4 与 `_work/<批次>-integration.md` 的历史指针，未删除历史事实。 |
| `ui-v2/tests/resourceAnomaly.test.js` | 保留主库布兰特历史用例，不再回退成来源旧版的千咲用例；按修后语义断言千咲不在当前轴角色集合时不贴【命弦·本流】。新增 `QX_OWNER` 测试队伍，并按主库 `qx-energy-formula` 后【锯环残响】已是已知生成的事实，只断言【命弦·本流】的未知生成归因。 |
| `data/机制-状态.js` | 第二提交自动合并，无冲突；主库既有穗穗能量公式与其他角色块均保留。 |

### 2.2 生成件重算

| 命令 | 结果 |
|---|---|
| `node ui-v2/build/resourceModelPackages.js --write` | `changed=false bytes=984712`；本批只改提示文案，不改变资源模型投影。 |
| `node ui-v2/build/resourceModelPackages.js --check` | PASS，`984712 B`。 |
| `node _scripts/resource-model-runtime-verify.mjs --admission --write` | 从合并后 `data/` 重冻结：**416 / 416 / 0**，SHA-256 `e9c98602af4155c693356677f86450882754f1429eb2aabd86edda13b474c7a9`。 |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | PASS，**416 / 416 / 0**。 |

准入冻结件只有 `source.data` 锚点变化：`data/机制-状态.js` 从 `1,569,395 B / 6591bb69…` 变为 `1,570,405 B / 4728bb7e…`；资源数、supported、blocked 均不变。

## 3. UI 专项验收

| 检查 | 命令 | 实测结果 | 日志 |
|---|---|---|---|
| ui-v2 全量 | `npm --prefix ui-v2 test` | **489/489**，fail 0，skip 0；31.135 s | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\ui-v2.log` |
| 引擎全量 | `node _scripts/test-engine.mjs` | **全部通过（828 项）**，exit 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\test-engine.log` |
| 基线 | `node _scripts/baseline-run.mjs` | **1259/1259**；权威漂移 0、未核漂移 0、不适用 1；exit 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\baseline-run.log` |
| 结构契约 | `node _scripts/schema-check.mjs` | **H=0 / W=72**（S3 71、S4 1），结论通过 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\schema-check.log` |
| 文本／路径 lint | `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | ok=true，errors 0，warnings 0；WORKLOG 30,159 B | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\agent-text-lint.log` |
| 断言契约提示 | `node _scripts/assertion-contract-lint.mjs --base 43e5336f --json --strict` | 相对起点新增 C 号 0，findings 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\assertion-contract-lint.log` |
| active 文档重复 | `node _scripts/active-doc-duplication-lint.mjs --root . --json --strict` | 4 文档、47 段、重复组 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\active-doc-duplication-lint.log` |
| 文档漂移 | `node _scripts/doc-code-drift-check.mjs --root . --json` | 11 文档、violations 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\doc-code-drift-check.log` |
| 代码路径 | `node _scripts/check-paths.mjs --root . --json` | 352 文件、violations 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\check-paths.log` |
| build | `npm --prefix ui-v2 run build` | 229 modules，exit 0 | `C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\build.log` |

ui-v2 全量日志中的 Vite HMR `24678` 端口占用警告为既有环境噪声，未造成测试失败或跳过。

### 3.1 两项修复的常驻证据

- 资源异常归属过滤：`ui-v2/tests/resourceAnomaly.test.js` 现为 **19 项**，覆盖 off-team 不显示、同队不串队友、本人行仍显示、明确技能跨角色仍归因、通配来源只贴本人；`raScanHarness()` 直接求值生产判定源码，不复制判定逻辑。
- 穗穗死字段清除：`ui-v2/tests/rowDeadFieldCleanup.test.js` **3 项**全绿。清除 `pre` 后总伤仍为 `51189.51884853863`，翾舞命中时刻仍为 `8.5 / 14.5` 秒；有读者的前置与非法 `__clear` 入参均 fail-closed 拒绝。
- 最终 ui-v2 数量 **489 = 主库原有 482 + 归属过滤 4 + 死字段清除 3**。

## 4. build 与 8787 双地址核验

| 项目 | 实测 |
|---|---|
| `ui-v2/dist/index.html` | **4,313,079 B** |
| SHA-256 | `aa8339e871dba3f1c986374d73d977d62f6ca6dd8102b12c68c2ad8763ddfc96` |
| `ui-v2/dist/sw.js` | 2,121 B；缓存版本 `aa8339e871db`；SHA-256 `ce6226a3d13ba0b7139d69958f52ffa5696beb8b227c58effdfef0e6e1311dfe` |
| `http://127.0.0.1:8787/` | HTTP 200，4,313,079 B，同一 SHA，`byteEqualDist=true` |
| `http://10.114.48.130:8787/` | HTTP 200，4,313,079 B，同一 SHA，`byteEqualDist=true` |
| 两地址互相核验 | 字节数与 SHA 均相同，`localEqualsLan=true` |

结构化证据：`C:\002START\鸣潮伤害模拟器2\_work\verify\ui-fixes-integration\http-8787.json`。

## 5. 验收边界

按派单「本批纯 UI／文案可不跑九闸」执行，**未运行** `verify-all --final`，因此未跑指纹、`--vs-archive`、`audit-duplicates`、`audit-role-branches --strict`、`phase-fields`、`domtest` 等九闸专属项。本批以 ui-v2 全量、test-engine、baseline-run、schema/lint/doc-drift/check-paths、build、8787 双地址作为 UI 专项验收；`test-engine` 已覆盖 C744 生成件逐字节检查，`baseline-run` 已覆盖闸 0、闸 1b、闸 1c。

## 6. 提交范围与状态

- cherry-pick 已包含来源 9 个文件：`_work/resource-anomaly-owner-filter.md`、`_work/suisui-outro-ui-cleanup.md`、`ui-v2/build/resourceAnomalySource.js`、`ui-v2/tests/resourceAnomaly.test.js`、`data/机制-状态.js`、`ui-v2/build/rowOverridesSource.js`、`ui-v2/src/rotation/RowOverrideForm.vue`、`ui-v2/tests/rowDeadFieldCleanup.test.js`，以及第一提交的 `_memory/WORKLOG.md`。
- 收尾显式路径：`_memory/WORKLOG.md`、`_scripts/resource-model-admission.json`、`_work/ui-fixes-integration.md`。
- 不提交：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`、`ui-v2/dist/`、验收日志与其他未跟踪产物。
- 未推送远程。

验收收尾提交：`0f659e7fec9d3a8f59f7801b4965919cbefd6732`（`chore(ui): UI 修复集成验收收尾`）；本行补记提交见 Git 历史。
