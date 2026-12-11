# dmg-res-p0-integration · 四角色资源接真 · 主库集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点：`033da3441febc9420370c8f23ed1b0b9c9c3781b`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-p0-integrate`
> 来源分支：`parallel/dmg-res-p0-integrate`｜来源提交：`361d0e476f26c36c11af764f2fe44a247d1a03f7`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-p0-integrate\_work\dmg-res-p0-integrate.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | `361d0e47` → `e46ae351dc8ebeee02f6b8c270f9ab7e558a8b09`；cherry-pick 一次成功、无冲突 |
| 四角色增量 | **9 资源 / 16 规则**；数据侧资源 **242→251**、规则 **552→568** |
| 新断言 | **C746–C749 全 PASS**；均含生产调用、成对臂、改坏必红、逐字节还原 |
| C25 复核 | `role="open"` 或 `role="refresh"` 均算开窗写原语；原红例保留，新增保留式续期正例；schema selftest **91/91** |
| 模型包 | **51→52 个角色包**；资源 **264→273**；通用包总数仍为 59 |
| 准入 | **273 supported / 0 blocked**；SHA-256 `e8fb7c8e9a18c1dc4f2072f290f58d67bca90f84511334d8d2323bc76c300a2c` |
| 417 轴 | flag 关=开 **417/417、差异 0**；默认臂=显式关闭臂 **417/417、差异 0** |
| test-engine | **全部通过（746 项）** |
| baseline-run | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| ui-v2 | **451 tests / 451 pass / 0 fail / 0 skipped** |
| 七类自证 | **7/7 类、264 轴**；七项改坏必红，包与结果逐字节还原 |
| schema-check | **H=0 / W=72**（S3 71 / S4 1） |
| lint / 文档 / 路径 | lint **0/0/29**；文档漂移 **11 份/0 违规**；路径 **350 文件/0 违规** |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅固定 `test-engine@sandbox`，按派单不跑受限档且不计 PASS |
| 构建 | `npm run build` exit 0；Vite 6.4.6；**226 modules transformed** |
| dist | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,715,365 B** |
| dist SHA-256 | **`725d07b86f2ffea44cc4051d7f478103f237b704e2188878f503eb05c0c17865`** |
| SW 版本 | **`725d07b86f2f`**（`dist/sw.js` 的 `CACHE_VERSION`，等于 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,715,365 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `361d0e476f26c36c11af764f2fe44a247d1a03f7` | `e46ae351dc8ebeee02f6b8c270f9ab7e558a8b09` | 四角色 9 资源/16 规则、C746–C749、C25/adapter 支持、52 包/273 资源冻结、来源报告；11 文件 |

- 来源提交父提交正是主库起点 `033da344`。主库起初无该对象，从指定本地克隆 fetch 后按原哈希 cherry-pick；未改来源克隆、未推送远程。
- cherry-pick 无冲突、无手工解冲突。
- 本批生产数字逐位不动：新增资源只进统一运行时账本与诊断，不接乘区读者（W-01：资源不足不抹技能其他后果）。
- 集成收尾只提交必要的 `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md` 与本报告；未使用 `git add -A`。

---

## 3. 四角色 9 资源 / 16 规则

结构化加载 `033da344:data/机制-状态.js` 与当前生产件对比，证据：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\data-counts.json`。

| 角色 | 新增资源 | 新增规则 | 关键落地 |
|---|---:|---:|---|
| 卡卡罗 | +3 | +5 | 残忍 3、杀意 5、杀戮武装 11 秒窗；窗内禁获残忍、窗内生成杀意；z11/z21 按实际存量消耗 |
| 卜灵 | +2 | +3 | 卦象 4 枚、阴阳相生派生 flag；z01/z11 各消耗至多 2；a2/a4/空1/e01 生成 |
| 坎特蕾拉 | +2 | +3 | 蜃境 8 秒保留式续期窗、水中回数内部簿记；迷离归 0 即关窗；`ktlWater5` 默认 0、只补一次 |
| 西格莉卡 | +2 | +5 | 句点 100、符文上限随句点（2/4）；z11 生成句点并消耗符文；q21 清空句点 |
| **合计** | **+9** | **+16** | 资源 **242→251**；规则 **552→568** |

轴行/轴级字段同步增加 6 项：卡卡罗 `kkCr`/`kkSy`、卜灵 `blGx`、西格莉卡 `xgFw`/`xgJd`，以及坎特蕾拉轴级输入 `ktlWater5`。填 0 为显式从 0 起；留空保留声明初值。

| 断言 | 实测关键读数 |
|---|---|
| C746 卡卡罗 | 残忍 `[3,3]`、杀意 `[5,5]`、窗 `[9999,-99]`；变01@2 ⇒ 窗 13；残忍窗内 0/窗外 1，杀意窗内 1/窗外 0；z11 −3、z21 −5；W-01 伤害逐位同 |
| C747 卜灵 | 卦象 `[4,4]`；z01/z11 各 −2；a2/a4/空1/e01 各 +1；只少阳不派生阴阳相生，少阳+手填少阴才派生；伤害逐位同 |
| C748 坎特蕾拉 | 迷离 `[5,5]`、颤栗 `[3,3]`、窗 `[9999,-99]`；z11@2 ⇒ 10，z11@5 ⇒ 10（不刷新），z11@11 ⇒ 19；迷离归 0 ⇒ 窗 −99；水中回数默认 0/填 2 只补一次 |
| C749 西格莉卡 | 句点 `[100,100]`、符文上限 `res.句点 >= 50 ? 4 : 2`；z11 后句点 100、符文 2；句点 0 起 ⇒ 50；q21 清空句点 ⇒ 0；伤害逐位同 |

四条断言均完成现场改坏必红与逐字节还原；`test-engine` 末行：**全部通过（746 项）**。

---

## 4. C25 与 adapter 复核

`C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-schema.mjs:1428` 现在将开窗写点定义为：

```js
const openWrites = writes.filter((w) => w.role === 'open' || w.role === 'refresh');
```

判定理由：保留式/条件式续期（`t <= res.k ? res.k : t + N`）在窗已过期时同样能开窗，且写点仍带 `on/phase/when`，引擎有事件可挂。原反例「有 `opens[]` 但没有任何 `role="open"` 写点」仍保留；新增正例「只有 `role="refresh"` + 条件式 keep 也算开窗写原语」。

```powershell
node _scripts/resource-model-schema.mjs --selftest
```

实测末行：**`[resource-model-schema:selftest] PASS cases=91 failed=0`**。日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\15-schema-selftest-c25.log`。

`C:\002START\鸣潮伤害模拟器2\_scripts\resource-model-adapter.mjs` 新增 `KEEP_TERNARY`，与运行时 `_rmOpenSpecOf` 对齐，并要求条件式 keep 引用的就是被写资源键自身。由此 `windows.partial` 与 `blocksB1c` 均保持 0，52 个角色包可正常内联。

---

## 5. 模型包、准入与全库对拍

| 指标 | 前置 `033da344` | 当前 | 差额 |
|---|---:|---:|---:|
| 编译角色包 | 51 | **52** | +1（卡卡罗从无资源变为有包） |
| 资源条目 | 264 | **273** | +9 |
| 准入 supported | 264 | **273** | +9 |
| 准入 blocked | 0 | **0** | 0 |
| `windows.partial` | 0 | **0** | 0 |
| `blocksB1c` | 0 | **0** | 0 |

```text
node _scripts/resource-model-runtime-verify.mjs
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 273/273

node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off
[res-runtime-default-vs-off] 轴 417 条 ｜ 默认臂（构建期 1）与显式关闭臂（0）逐位一致 417 ｜ 差异 0 ｜ 默认臂 flag compiled=1/effective=1 ｜ 关闭臂 flag compiled=1/effective=0

node _scripts/resource-model-runtime-verify.mjs --admission --check
[admission] CHECK PASS ... resources=273 supported=273 blocked=0 sha256=e8fb7c8e9a18c1dc4f2072f290f58d67bca90f84511334d8d2323bc76c300a2c
```

七类自证：**classes=7 passed=7 failed=0 axes=264**；七项改坏全部报红，包与结果均逐字节还原。

---

## 6. 指定检查

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（746 项）**；C743 `52 包/273 资源`、runtime 子进程 `pass=20 fail=0`；C745 417 轴/差异 0/273 准入 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| 3 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **417 轴 / 逐位一致 417 / 差异 0 / 准入 273/273** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **417 轴 / 逐位一致 417 / 差异 0**；两臂 effective 1/0 |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **273/273/0**；SHA-256 `e8fb7c8e…300a2c` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **7/7 类、264 轴**；七项改坏必红；逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **451 / 451 / 0 / skipped 0** |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| 12 | `git diff --check` | 0 | 无输出 |

过程日志与结构化摘要：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\`。

报告与 WORKLOG 回写后补跑文档闸：首次 lint 因 `WORKLOG.md` 31,725 B > 30,720 B 报 `ACTIVE-SIZE`；仅压缩本批认领行与完成摘要至 **30,710 B**，未删历史记录。复跑结果：lint **0/0/29**、文档漂移 **11/0**、路径 **350/0**、`git diff --check` exit 0。日志见同目录 `16-postdoc-*.log` 至 `19-postdoc-*.log`。

---

## 7. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-p0-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1246/1246 / exit 0**；闸0 ✓、闸1b ✓、闸2 19/19 |
| test-engine | **746 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 109.5s**。`test-engine@sandbox` 为固定 SKIP 且 `countsAsPass=false`；按派单不跑独立受限档，不把跳过写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。

---

## 8. 构建、dist 与 8787

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,715,365 B**。
- SHA-256：**`725d07b86f2ffea44cc4051d7f478103f237b704e2188878f503eb05c0c17865`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`725d07b86f2f`**。
- 构建日志与指纹：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\14-ui-v2-build.log`、`build-summary.json`。

8787 既有服务持续托管 `ui-v2/dist` 单文件成品；构建后对两个根地址执行完整 HTTP GET，并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,715,365 | `725d07b86f2ffea44cc4051d7f478103f237b704e2188878f503eb05c0c17865` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,715,365 | `725d07b86f2ffea44cc4051d7f478103f237b704e2188878f503eb05c0c17865` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-p0-integration\8787-verification.json`。

---

## 9. UI 入口、输入与输出

| 入口/输出 | 位置 | 说明 |
|---|---|---|
| 轴行资源起始值（5 个新输入） | 轴表「资源」列 | 卡卡罗 `kkCr`/`kkSy`、卜灵 `blGx`、西格莉卡 `xgFw`/`xgJd`；填 0 = 显式从 0 起，留空 = 声明初值 |
| 轴级输入（1 个新输入） | 轴表上方「轴级输入」条 | `ktlWater5`「坎特蕾拉·水中每 5 秒【迷离】回数」，默认 0；填 n 后轴内首次命中补 n，只补一次 |
| 资源流转台账 | 「资源流转」面板 | 9 条新资源与窗字段逐行显示前后值/差值；−99 表示窗关闭 |
| 资源异常 | 行检查器 / 轴行状态徽章 / 异常事件条 | 迷离 `gen:"unknown"` 显示「生成未知」与 `genWhy`；异常只作元数据，不改伤害 |
| 机制状态 | 计算卡「机制状态」区 | 窗与资源值按帧显示 |

本批没有新增 UI 组件或改布局，5+1 个字段由现有数据驱动渲染器承接。

---

## 10. 工作树与提交边界

- cherry-pick 后主库 HEAD：`e46ae351dc8ebeee02f6b8c270f9ab7e558a8b09`。
- 集成收尾 tracked 改动仅：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-p0-integrate.md`
- 未暂存、未提交既有未跟踪项：
  - `C:\002START\鸣潮伤害模拟器2\_export\`
  - `C:\002START\鸣潮伤害模拟器2\ui-v2.zip`
  - `C:\002START\鸣潮伤害模拟器2\技能草稿\`
  - `C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`
- 未提交 `ui-v2/dist/`；未跑独立受限档；未推送远程。
- 提交前核 `git diff --cached --name-only` 与暂存差异，提交后回核实际文件清单和提交哈希。

---

## 11. 下一批覆盖卡与读者建议

1. **补坎特蕾拉 z11 覆盖卡**：当前 417 条基准轴没有任何一条含坎特蕾拉 `z11`，因此蜃境窗在指纹/基准两道闸里看不见，只由 C748 与现场探针守。下一批补一条「浮潜幻海 → 蜃境窗」输出轴卡，让基准/指纹真正看见窗口。
2. **补卡卡罗窗内/窗外对照卡**：C746 已能鉴别，但指纹看不见；补同角色、同配装、同精度对照卡，只差窗内/窗外条件。
3. **卡卡罗 C3 读者单独立批**：`kk_c3_elem` 仍是条件术语，未读 `kkSAUntil`。若接读者，必须逐行归因、重锁受影响基准，不能与本批混。
4. **未知量转真值**：坎特蕾拉水中回数仍是 `ktlWater5` 一次性补记近似；环境态/区域内事件源是公共缺口，建议单开原语批，届时删除 `ktlWater` 近似簿记。
5. **有序队列原语**：卜灵卦象（艮/震）与西格莉卡符文（期望/答问）共用；做一次可解锁两人的牌型/顺序建模。
6. **卜灵无伤害重击事件源**：三条治疗型/失败型重击没有伤害条目，卦象消耗无法自动记账；可补技能条目，或新增「治疗型技能」事件源。
7. **C25/adapter 口径沉淀**：建议把「policy 数字随资源数变」与「open/refresh 均为开窗写原语」写入 B 系列说明，避免后续批次把合法演进误判为漂移。
