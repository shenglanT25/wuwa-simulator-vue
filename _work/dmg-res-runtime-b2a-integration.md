# B2a · 伤害资源统一模型运行时 loader 与试点集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`｜起点 HEAD：`1aef84e0584536cb6f8b31e5bdb7ace111da4f3d`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2a`｜来源提交：`281b9e3e9223d3b0f87056c339fa37b3de84c7c4`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑受限档。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| 提交映射 | 来源 `281b9e3e` → 主库 `f3a98a68`（`feat(res-runtime): B2a browser-safe resource model runtime loader (pilot changli.lihuo, default off)`），无冲突 |
| 合入内容 | 6 文件、814 行新增：loader 源码、工厂注入、runtime 专项、C743、来源 WORKLOG/报告 |
| 专项 / UI | runtime 专项 **8/8**；`ui-v2 npm test` **431/431**，fail 0 / skipped 0 |
| 引擎 / 基线 | `test-engine` **740/740**；`baseline-run` **1245/1245**，权威漂移 0、未核漂移 0、exempt 1 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；agent-text-lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，派单明确无需受限档 |
| 构建 | `npm run build` exit 0，223 modules；`dist/index.html` **3,124,130 B**，SHA-256 `a5d27c56f0ef205679fda250f38189d88f47eb49c7f6cbdeb2ac05ea7af567bf` |
| SW | cache 版本 **`a5d27c56f0ef`**（新 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,124,130 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 工作树 | 文档提交后仅保留 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动 |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

主库对象库最初没有来源提交，先从本地来源克隆执行 `git fetch --no-tags <来源克隆> 281b9e3e…`，再执行 `git cherry-pick 281b9e3e…`。首次直接 cherry-pick 报 `fatal: bad revision '281b9e3e'`，属于对象尚未入主库，不是冲突；fetch 后 cherry-pick 一次成功。

| 来源 | 主库 | 说明 |
|---|---|---|
| `281b9e3e9223d3b0f87056c339fa37b3de84c7c4` | `f3a98a68` | 6 文件 / +814；父提交与主库起点一致 |

`git diff --name-only 1aef84e0 f3a98a68` 仅列出：

- `_memory/WORKLOG.md`
- `_scripts/test-engine.mjs`
- `_work/dmg-res-runtime-b2a.md`
- `ui-v2/build/factorySource.js`
- `ui-v2/build/resourceModelRuntimeSource.js`
- `ui-v2/tests/resourceModelRuntime.test.js`

原版 `C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html` 未改：**1,424,107 B**，SHA-256 `09bc62579b33a977fe08d7d8b8f8c7e0dea891c9fef9e686901fef06099e5750`，与 baseline manifest 的 `engine.htmlSha` 一致；`data/` 与基准/指纹文件均未进入本提交。

---

## 3. loader / flag / pilot

| 项 | 实现与验收口径 |
|---|---|
| loader 入口 | 新增 `C:\002START\鸣潮伤害模拟器2\ui-v2\build\resourceModelRuntimeSource.js`，导出浏览器兼容源码字符串与锚点；由 `ui-v2/build/factorySource.js` 注入所有 ui-v2/浏览器构建共用的引擎工厂 |
| 接管点 | 唯一接管点为引擎 `_steps()` 的单条规则资源写入：先捕获规则执行前值，再在普通返回路径按模型条目同刻覆盖；规则触发时机仍由引擎判定，loader 只替换“写多少” |
| 映射 | 模型条目按 `legacyRule` 映射到同一条引擎规则；校验要求映射完备，漏映射或指向不写该资源的规则即整体 fail-closed |
| flag | 构建期环境变量 `RESOURCE_MODEL_RUNTIME` 缺省 **0**；运行期 `input.resourceModelRuntime` 可覆盖；必须同时满足开关为 1 且传入 `input.resourceModel` 才接管。只给包不给开关保持 legacy |
| 诊断 | 计算结果新增只读 `resourceModelRuntime`：`enabled/ok/errors/steps/ledger`；flag 关闭或坏包均 `steps=0`，不写资源 |
| pilot | 长离·离火 `长离.lihuo`，`kind=count`、`scope=self`、max 4；生成 `a11/a21 +1`、`r1 +4`，消耗 `z21 clear`；无窗口、链门、anyChr、ICD、target 步 |
| 读者 | 引擎表达式 `0.05 * res.lihuo`（每层离火热熔增伤），所以模型数值变异会直接改变伤害 |
| fail-closed | 只接受本试点子集；格式、scope、资源、kind、max、常量生成、链门、anyChr、gate、映射完备、消耗方式等任一不合规均不接管，数字与 legacy 逐位相同 |

---

## 4. 指定检查（按派单顺序）

| # | 命令 | exit | 实测读数 | 日志 |
|---:|---|---:|---|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | 0 | **8/8**，fail 0 / skipped 0 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\resourceModelRuntime.log` |
| 2 | `cd ui-v2 && npm test` | 0 | **431/431**，fail 0 / skipped 0 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\ui-v2-npm-test.log` |
| 3 | `node _scripts/test-engine.mjs` | 0 | **740 项全部通过**；C743 通过，runtime 子判据 8/8 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\test-engine.log` |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸2 19/19 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\baseline-run.log` |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\schema-check.log` |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / passedChecks 29 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\agent-text-lint.log` |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\doc-code-drift-check.log` |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 345 / violations 0 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\check-paths.log` |
| 9 | `git diff --check` | 0 | 无输出 | `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\git-diff-check.log` |

`npm test` 过程中出现既存 Vue 生命周期警告和 `WebSocket server error: Port 24678 is already in use` 提示；均为非失败输出，最终 `tests 431 / pass 431 / fail 0 / skipped 0`。

---

## 5. 最终九闸

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b2a-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0** |
| baseline-run | **1245/1245 / exit 0**；闸0 ✓；闸2 19/19 |
| test-engine | **740 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜73.6s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b2a-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。

---

## 6. 构建、dist 与 8787

### 6.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**223 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,124,130 B**
- SHA-256：**`a5d27c56f0ef205679fda250f38189d88f47eb49c7f6cbdeb2ac05ea7af567bf`**
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`a5d27c56f0ef`**
- 旧 dist index 为 3,116,622 B；本批增加 **7,508 B**。`dist/` 被 `ui-v2/.gitignore` 忽略，不提交。

### 6.2 8787 逐字节核验

构建后启动 `npm run serve -- --port 8787`，用 HTTP GET 读取完整响应字节，并与本地 `dist/index.html` 做 `bytes == local_bytes` 比对：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,124,130 | `a5d27c56f0ef205679fda250f38189d88f47eb49c7f6cbdeb2ac05ea7af567bf` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,124,130 | `a5d27c56f0ef205679fda250f38189d88f47eb49c7f6cbdeb2ac05ea7af567bf` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2a-integration-checks\8787-verification.json`。

---

## 7. 提交与工作树

- 实现提交：**`f3a98a68`**（来源 `281b9e3e` 的 cherry-pick）。
- 文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b2a-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 文档提交后复核工作树：仅上述 4 个既有未跟踪项，无 tracked 改动。
- **未推送远程**。

---

## 8. B2b 建议

1. **pilot 数据驱动**：把常量 `RESOURCE_MODEL_PILOT` 改为从包/manifest 读取，仍限制单试点，并按 `kind` 分派写回实现。
2. **包来源定死**：构建期把 `resource-model-compiled` 所需角色包内联进 `virtual:legacy-engine`，或按需 fetch；编译器留在 Node 侧，不在浏览器运行。
3. **写回升级到正式入口**：扩到 `stack` / `targetScoped` 前，给 `Mech` 增正式写口（`_set` / `stateSet`），并在同处回填 `env.removed` / `env.gained`，避免直写漏副作用。
4. **按风险递进**：`count+const`（本批）→ `energy+const` → `count/energy+expr` → `stack` → 窗口 → `targetScoped`；每扩一档重跑本批五条结构与变异自证。
5. **读侧一起迁**：`reader.expression` 仍是引擎表达式；模型只管写会让读者长期停在旧口径。先迁线性 `per` 读者，再迁阈值读者。
6. **双真相收口**：16 条模型侧 `init:0→-99` 与生产 `data/` 的 `init` 同步切换，不能只切模型。
7. **flag 落 UI**：正式切换应做成可审计设置项，并纳入指纹/验收口径；当前构建期常量 + 按次输入只适合诊断。
8. **清理旧内联副本**：`_scripts/_inline.js` 已漂移（钩子 9575 vs 生产 11803）；锚点越多越应清理，避免后续 loader 注入到错误副本。
