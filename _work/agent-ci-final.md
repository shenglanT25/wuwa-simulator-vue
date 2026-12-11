# agent-ci-final：智能体审核 CI 强制缺口收尾

## 1. 结论

- 独立克隆：`C:\002START\ww-parallel\lane-agent-ci-final`
- 分支：`parallel/agent-ci-final`
- 起点：主库 `7bec784d7ee6a1cf6319cc518604f60110c0b3d7`
- 来源收尾批：`706022ba743151f11768e34ccecbcaad39c764f8`
- cherry-pick 后 HEAD：`f6869d78`，无冲突
- 本批只改 CI／验收资产：3 份 workflow、1 份可跟踪指纹存档、本报告
- 本地最终 `verify-all --final --metrics`：**9 通过／0 失败／0 跳过**；固定 `test-engine@sandbox` 项仍记入 `skipLedger`，不计 PASS
- 未 build、未跑受限档、未推送

## 2. CI 改动

| 文件 | 改动 |
|---|---|
| `C:\002START\ww-parallel\lane-agent-ci-final\.github\workflows\agent-text-lint.yml` | 新增 `node --test _scripts/resource-model-schema.test.mjs` 与 `node _scripts/resource-model-schema.mjs --selftest`；`assertion-contract-lint` 改为 `--strict`；`active-doc-duplication-lint` 改为 `--strict` |
| `C:\002START\ww-parallel\lane-agent-ci-final\.github\workflows\ci-gates.yml` | 新增 resource-model-schema 单测／自测；两个 lint 改 `--strict`；新增 `npm --prefix _vendor/domtest ci`；新增 `node _scripts/verify-all.mjs --final --metrics --tag ci --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json`。新增步骤均先保存真实退出码再 `exit "$code"` |
| `C:\002START\ww-parallel\lane-agent-ci-final\.github\workflows\deploy-pages.yml` | `assertion-contract-lint` 与 `active-doc-duplication-lint` 改 `--strict`；`test → build → deploy` 依赖保持不变 |

所有 checkout 仍为 `fetch-depth: 0`；无 `continue-on-error`、无 `|| true`。PyYAML 结构校验确认 deploy 依赖为 `build.needs=test`、`deploy.needs=build`。

## 3. 指纹存档来源与 reason

### 3.1 旧存档核查

- 路径：`C:\002START\鸣潮伤害模拟器2\_backup\datagen\post\fp-archive-datagen.json`
- SHA-256：`f35ba930deca339fcdfb419874c15b8d244f271cf0ba601cd5b90f1690eb52f9`
- 存档标记：`tag=datagen`、`git=e00a7c9`、`at=2026-12-06T09:23:24.442Z`
- 规模：60 角色／236 段轴／4233 行
- 实测对当前生产件：**差异 535 行（登记 0／未登记 535）／硬失败 611**，退出码 1
- 该路径被 `.gitignore` 的 `_backup/` 规则排除，干净克隆不可用

### 3.2 新存档

使用项目迁移工具生成：

```powershell
node _scripts/migrate-fingerprint.mjs --archive-out _scripts/fingerprint/archive/fp-archive-agent-text-final.json --archive-tag agent-text-final
```

- 路径：`C:\002START\ww-parallel\lane-agent-ci-final\_scripts\fingerprint\archive\fp-archive-agent-text-final.json`
- SHA-256：`efcbdb109f98af03b86f4cbd2516f1bc828fd5614ee4c028132c34a439abb2a6`
- 字节数：3,018,766
- 存档标记：`schema=ww-fp-archive/1`、`tag=agent-text-final`、`git=f6869d7`、`at=2026-12-11T14:42:23.880Z`
- HTML SHA-256：`09bc62579b33a977fe08d7d8b8f8c7e0dea891c9fef9e686901fef06099e5750`
- 规模：60 角色／236 段轴／4233 行
- 生成时同轮 legacy on/off：4233 行／差异 0

**reason**：旧 `datagen` 存档虽同为 4233 行，但内容已与当前生产件不一致，且位于被忽略、干净克隆不可用的 `_backup/`。为使 CI 的 `--vs-archive` 可复现且存档受版本控制，按派单在 CI 改动前从当前 `f6869d7` 重新生成并显式提交。CI／报告改动不改变生产 HTML 或引擎数值，新存档在最终九闸中仍为差异 0。

## 4. YAML 解析

使用 PyYAML `safe_load` 解析以下 3 份 workflow，全部通过：

| 文件 | 结果 |
|---|---|
| `.github/workflows/agent-text-lint.yml` | PASS |
| `.github/workflows/ci-gates.yml` | PASS |
| `.github/workflows/deploy-pages.yml` | PASS |

结构断言同时确认：resource-model-schema 步骤 4 处、strict lint 6 处、domtest `npm ci` 1 处、`verify-all` 1 处、deploy 依赖 `test→build→deploy`、`fetch-depth: 0`、无吞退出码配置。

## 5. 本地实跑读数

| 命令 | 退出码 | 实测读数 |
|---|---:|---|
| `node --test _scripts/resource-model-schema.test.mjs` | 0 | `tests 14 / pass 14 / fail 0 / skipped 0` |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | `PASS cases=28 failed=0` |
| `node _scripts/assertion-contract-lint.mjs --base f6869d7 --strict` | 0 | `mode=strict blocks=0 complete=0 incomplete=0` |
| `node _scripts/active-doc-duplication-lint.mjs --strict` | 0 | `mode=strict documents=4 paragraphs=21 duplicateGroups=0` |
| `node _vendor/domtest/run-all.mjs` | 0 | `9/9 支，失败 0；RESULT: PASS` |
| `node _scripts/verify-all.mjs --final --metrics --tag agent-ci-final --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json` | 0 | **9/0/0** |

最终九闸明细：

| 闸 | 结果 |
|---|---|
| fingerprint | PASS：4233 行／差异 0 |
| vs-archive | PASS：差异 0 |
| baseline-run | PASS：1245/1245；闸0 ✓；闸2 19/19 |
| test-engine | PASS：739 项 |
| schema-check | PASS：H=0／W=72（S3 71／S4 1） |
| audit-duplicates | PASS：⑥=0／⑦=0 |
| audit-role-branches | PASS：真分支 0 |
| phase-fields | PASS：踩点 0 |
| domtest | PASS：9/9 支／失败 0 |

日志与结构化证据：

- `C:\002START\ww-parallel\lane-agent-ci-final\_work\verify\agent-ci-final\summary.json`
- `C:\002START\ww-parallel\lane-agent-ci-final\_work\verify\agent-ci-final\metrics.json`
- `C:\002START\ww-parallel\lane-agent-ci-final\_work\verify\agent-ci-final\*.log`

### 环境准备与首轮失败记录

首次 `verify-all` 为 8/1/0，失败点是独立克隆缺少 domtest 依赖 `jsdom`（`ERR_MODULE_NOT_FOUND`）。执行 `npm --prefix _vendor/domtest ci` 后，domtest 又因默认基线 `_backup/v350-tq.html` 不存在而失败。该基线在主库存在但被忽略；将主库基线原样复制到克隆忽略目录后，domtest 9/9 通过，完整九闸复跑 9/0/0。基线复制哈希为 `8c2c7a583e2cc1c729e6b9cc53d5592e25118e1c91b811ea69efb0deacb023ce`，与主库逐字节一致。首轮失败摘要保存在 `.jxai/tmp/agent-ci-final/verify-first-fail-summary.json`。

## 6. 剩余限制

1. **受限档未跑**：按派单不跑受限档。`verify-all` 的固定 `test-engine@sandbox` 项仍为 SKIP 并记入 `skipLedger`，不计 PASS；不能表述为两档验收通过。
2. **DOM 基线仍未跟踪**：`_backup/v350-tq.html` 被 `.gitignore` 排除，干净 CI runner 仍需后续决定是否将该测试基线纳入受控 fixture 或提供恢复步骤。本次本地 9/0/0 使用了主库现有基线的逐字节副本。
3. **session-start／全局单写者锁未实现**：在 `_scripts` 与 `.github` 中未检索到 `session-start`、`single-writer`、`单写者`、`writer lock`、`global lock` 或 `workspace lock` 实现；当前仍依赖 AGENTS／118 的流程约定。
4. **未执行 GitHub Actions 远程运行**：本批验证为本地命令实跑与 PyYAML 静态解析，未推送、未触发远程 CI。
5. **未 build**：按派单未执行 UI build 或生成 dist。
