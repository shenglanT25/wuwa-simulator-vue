# B5a · 伤害资源统一模型集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点 HEAD：`cba260cb47c3f7c173d05fd6d5086c82ab9cc372`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5a`｜来源分支：`parallel/dmg-res-runtime-b5a`
> 来源提交：`acb50bef52f5af444a0f76d266ebbb692464e350`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-runtime-b5a\_work\dmg-res-runtime-b5a.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | `acb50bef` → `c216168ecac932eeda580b97b916ad63aecb3c62`；cherry-pick 无冲突 |
| 37 条 blocked | B4 的 **37 条全部清零**；七类根因均有原文/引擎证据与机器判据，无真歧义 pending |
| 运行时准入 | **supported 264 / blocked 0**（264 条资源） |
| 全库等价 | **417 轴 flag 关/开双跑，逐位一致 417，差异 0** |
| `_rmRuleKeyOrder` | 新增 **⑬b 成对断言**：摘排序 ⇒ 卡提希娅 3 条轴必红；还原 ⇒ 逐位复绿 |
| runtime / UI / 全量 | runtime **20/20**；UI **7/7**；`ui-v2 npm test` **450/450** |
| 引擎 / 基线 | `test-engine` **742/742**；`baseline-run` **1246/1246**，权威漂移 0、未核漂移 0、exempt 1、闸2 19/19 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 | `npm run build` exit 0，**226 modules transformed**；`dist/index.html` **3,685,319 B** |
| dist SHA-256 | **`89b5b6e01d25b40af2bbc28f08dc554c2f771c7fbed468430a4cbb533752dc54`** |
| SW | cache 版本 **`89b5b6e01d25`**（index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,685,319 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `acb50bef52f5af444a0f76d266ebbb692464e350` | `c216168ecac932eeda580b97b916ad63aecb3c62` | B5a：清 37 条 blocked、`_rmRuleKeyOrder` 成对断言、adapter/schema/loader/测试/报告/WORKLOG；14 文件 |

- 主库起初没有来源对象；从指定本地克隆 fetch `acb50bef` 后按原哈希 cherry-pick，未改来源克隆、未推送远程。
- cherry-pick 一次成功，无冲突、无手工解冲突。
- 保护面：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html` 未进入本批 diff；`ui-v2/dist/` 被忽略，不提交。
- 本批代码提交后，仅追加本集成报告与 WORKLOG 收尾记录。

---

## 3. 37 条 blocked 清零

> 口径：B4 blocked 37 条；B5a 按七类根因清理。G 类与 #15 为同一资源，故分类计数相加为 38，去重后为 **37**。

| 根因 | B4 blocked | B5a blocked | 落地判据 |
|---|---:|---:|---|
| A `amount` 读轴级输入/外参 | 10 | **0** | expr 读外参必须声明 `amount.inputs[]`；纯 `axisVal` 与 `min(res.<本键>, axisVal)` 仍按 unknown；求值走引擎同源 `_num` |
| B 写点 icd 未同步 | 5 | **0** | `StateWriteDef.icd` 落规则 icd；schema 放行，loader 与引擎规则逐字对拍 |
| C kind 判 stack 但数据无 stack 宿 | 12 | **0** | 数据面优先：有 `stack.<键>` 才给 stack，否则 count；internal 保留 max |
| D flag 带数值写 | 3 | **0** | flag 的 `clear` 按 false；gain/take 仍硬拒 |
| E 资源没有任何写条目 | 5 | **0** | 只接受 `engineGain='DATA_RES_GAIN'`、`inputOnly:true`、`param:true` 三态；loader 验证据后放行，`steps=0/writes=0` |
| F 开窗写法不在支持集 | 2 | **0** | 支持 `t + (表达式)` 与 `max(res.k, t+N)` keep；dur 与写点表达式逐字对拍 |
| G `role:'refresh'` 未支持 | 1（与 #15 重叠） | **0** | refresh 与 open 共用 opens[] 对账；`max(...)` 保留原窗口，不缩短既有值 |
| **合计（去重）** | **37** | **0** | — |

七类定向复核（来源报告，集成侧全库复跑再次覆盖）：

| 类 | 角色子集 | 轴数 | 差异 |
|---|---|---:|---:|
| A amount 外参 | 千咲、嘉贝莉娜、椿、相里要、秧秧·玄翎、穗穗、莫宁、达妮娅 | 82 | 0 |
| B icd 同步 | 心、景燃、达妮娅 | 29 | 0 |
| C kind 数据面 | 卡提希娅、安可、尤诺、景燃、爱弥斯、秧秧·玄翎、赞妮、穗穗、绯雪 | 74 | 0 |
| D flag 数值写 | 仇远、达妮娅 | 19 | 0 |
| E 死资源三态 | 今汐、弗洛洛、绯雪、莫宁 | 27 | 0 |
| F 开窗写法 | 凌阳、莫特斐 | 25 | 0 |
| G refresh 续期 | 达妮娅 | 8 | 0 |

---

## 4. 264/264 准入矩阵

```text
[admission] 资源 264：supported 264 / blocked 0
  kind      supported 264  blocked   0  na   0
  write     supported 258  blocked   0  na   6
  reader    supported  35  blocked   0  na 229
  unknown   supported  11  blocked   0  na 253
  target    supported   3  blocked   0  na 261
  window    supported  52  blocked   0  na 212
  admission supported   0  blocked   0  na 264
```

- 内联生成件：`C:\002START\鸣潮伤害模拟器2\ui-v2\build\resourceModelPackagesData.js`。
- 字节：**588,917 B**；SHA-256：**`9b9b02fc5ce4fcd62b7852f5984b7ffcc335f544339ba5e2f15223748eb12455`**。
- `node ui-v2/build/resourceModelPackages.js --check`：**PASS**，生成件与现编投影一致。
- 默认值未改：`RESOURCE_MODEL_RUNTIME_DEFAULT = 0`；运行期仍须显式 `resourceModelRuntime: 1`。

---

## 5. 417 轴 0 差异

```text
node _scripts/resource-model-runtime-verify.mjs
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 264/264
结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）
```

- 417 = 421 张输出轴卡 − 4 张预设方案卡。
- 每条轴跑 `resourceModelRuntime:0/1` 两档，比 `total/direct/effect/hits[].dmg/resourceStateLedger` 与整份结果（除只读读数）。
- B5a 过程中曾出现 4 条达妮娅差异，根因为 refresh 写点 `entry.set.value` 丢失导致 `entropyUntil` 被写成 0；补齐后 417 轴当场归零。该缺陷由全库双跑捕获并修复。

---

## 6. `_rmRuleKeyOrder` 成对断言（⑬b）

B4 只有 C745 全库结果间接守“同规则多资源必须按引擎 op 序处理”；B5a 新增直接反向自证：

1. 取生产 loader 源码，把 `_rmRuleKeyOrder(rule, key) {` 定点改为不排序；
2. 通过生产工厂注入改坏源码；
3. 对卡提希娅 3 条轴比较生产 loader、改坏 loader、还原 loader。

| 轴 | 摘掉排序后 Δtotal | 还原后 |
|---|---:|---|
| `rotation/卡提希娅@c6.feng1` | **−12,943.885** | total / hits / resourceStateLedger 逐位复绿 |
| `rotation/卡提希娅@c6.feng4` | **−30,474.447** | total / hits / resourceStateLedger 逐位复绿 |
| `rotation/卡提希娅` | **−220,323.886** | total / hits / resourceStateLedger 逐位复绿 |

结论：摘掉生产排序判据必红，还原逐位复绿；不是仅靠“条目存在”或全库间接结果放行。

---

## 7. 指定检查读数

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | **tests 27 / pass 27 / fail 0**（runtime 20 + UI 7） |
| 2 | `cd ui-v2 && npm test` | 0 | **tests 450 / pass 450 / fail 0 / skipped 0** |
| 3 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (742 项)**；C743 `pass=20 fail=0`；C744 生成件 588,917 B；C745 417 轴 / 差异 0 / 准入 264/264 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **417 轴 / 差异 0 / supported 264/264** |
| 7 | `node _scripts/resource-model-runtime-verify.mjs --admission` | 0 | **supported 264 / blocked 0**；六维 blocked 全 0 |
| 8 | `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；588,917 B；SHA-256 `9b9b02fc…eb12455` |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 349 / violations 0 |
| 12 | `git diff --check` | 0 | 无输出 |

过程记录：首次 lint 因新增认领行使 `_memory/WORKLOG.md` 达到 30,798 B，超过 30,720 B 上限 78 B 而失败；压缩本会话认领行后复跑为 0/0/29，未放宽阈值。

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5a-integration\`。

---

## 8. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b5a-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1246/1246 / exit 0**；闸0 ✓；闸2 19/19 |
| test-engine | **742 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜94.1s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 且不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b5a-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。

---

## 9. 构建、dist 与 8787

### 9.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,685,319 B**。
- SHA-256：**`89b5b6e01d25b40af2bbc28f08dc554c2f771c7fbed468430a4cbb533752dc54`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`89b5b6e01d25`**。
- B4 dist 为 3,681,163 B；本轮增加 **4,156 B**。`dist/` 被忽略，不提交。

### 9.2 8787 逐字节核验

8787 既有服务进程 PID `15220`（`node server/serve.mjs --port 8787`）持续托管 `ui-v2/dist` 单文件成品；构建后对两个地址执行完整 HTTP GET，并与本地 dist 做逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,685,319 | `89b5b6e01d25b40af2bbc28f08dc554c2f771c7fbed468430a4cbb533752dc54` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,685,319 | `89b5b6e01d25b40af2bbc28f08dc554c2f771c7fbed468430a4cbb533752dc54` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b5a-integration\15-8787-byte-verify.json`。

---

## 10. 提交与工作树

- 来源 `acb50bef` 已合入为主库 `c216168e`。
- 最终文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b5a-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 提交后工作树仅保留 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动。
- 未推送远程；按派单未跑独立受限档。

---

## 11. B5b 两批验证建议

B5a 已达成 blocked 0 与第 1 批 417 轴 0 差异；按 B4 门槛，默认值仍保持 0，建议 B5b 连续完成两批验证后再评估是否改 1。

| 批次 | 目标 | 必跑内容 | 通过标准 |
|---|---|---|---|
| **B5b-1** | 冻结准入矩阵并补常驻反向自证 | 给 `--admission` 增加 `--write/--check`，生成件与报告同源；把七类 `--chars` 定向复核入库为常驻反向自证；跑全库双跑、ui-v2、test-engine、baseline-run | 准入输出与冻结件逐字一致；七类摘判据必红、还原复绿；417 轴 0 差异；450/742/1246 全绿 |
| **B5b-2** | 在冻结矩阵上做第二轮独立完整验收 | 不改生产语义，重复全库双跑、准入检查、ui-v2、test-engine、baseline-run，并核生成件/准入摘要哈希与 B5b-1 一致 | 连续两批 417 轴 0 差异；准入 264/264、blocked 0；无新增漂移；九闸仍 9/0/0 |

其他并行建议：

1. **千咲⑥卡仍为 pending**：人工核轴后再决定是否升格，不因机器全绿自动升格。
2. **首屏体积**：内联包 588,917 B、dist 3,685,319 B；若评估懒加载/拆包，先做首屏与按角色两档体积读数，并保持构建期确定性和包 sha 不变。
3. **refresh 写法收窄**：后续若出现三元 keep 以外的新写法，必须同时补 adapter/loader/schema 三处对照与负例。
4. **默认开启**：只有 B5b-1、B5b-2 两批都通过后，才另行评审 `RESOURCE_MODEL_RUNTIME_DEFAULT` 是否从 0 改 1；本批不改。
