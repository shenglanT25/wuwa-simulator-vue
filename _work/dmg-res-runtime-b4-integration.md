# B4 · 伤害资源统一模型生产包全覆盖集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 主库起点 HEAD：`7523e2cbf27187bd424f12436541d342f54e4201`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b4`｜来源分支：`parallel/dmg-res-runtime-b4`
> 来源报告：`C:\002START\ww-parallel\lane-dmg-res-runtime-b4\_work\dmg-res-runtime-b4.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| 提交映射 | `56628dac`→`d699e61f`；`f639cdc0`→`39196aa4`；`706f9483`→`874bf222`；`1b0a36f7`→`ac81a710`；四次 cherry-pick 均无冲突 |
| 生产包覆盖 | 编译产物 **55 个角色包**；其中 4 个无资源角色为 N/A，**51 个有偿出包 / 264 条资源**全部内联 |
| 运行时准入 | **supported 227 / blocked 37**；未准入资源 fail-closed，`steps=0/writes=0`，数字回 legacy |
| 规则门 threshold | **16 条**只读镜像，全部 `enforcedBy:'ruleGate'`、`applied:false`，与引擎 `if` 门二选一 |
| 千咲规则 ⑥ | 正式卡 `千咲.qxRule6@c6`：9 步 / 链 6 / 双怪 / `cum 375489`；台账 `rule 6, t=8, 34→38` |
| 全库等价 | **417 条基线轴** flag 关/开双跑，逐击、总伤、资源账与整份结果（除只读读数）**差异 0** |
| runtime / UI / 全量 | runtime 专项 **19/19**；UI 专项 **7/7**；`ui-v2 npm test` **449/449** |
| 引擎 / 基线 | `test-engine` **742/742**；`baseline-run` **1246/1246**，权威漂移 0、未核漂移 0、exempt 1、闸2 19/19 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 | `npm run build` exit 0，**226 modules transformed**；`dist/index.html` **3,681,163 B** |
| dist SHA-256 | **`5e16a5f8addc48aaddf33748280c125d7c9d1c402b680bcc3edeed6cae09bd84`** |
| SW | cache 版本 **`5e16a5f8addc`**（index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,681,163 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `56628dac218977e7b02998a5cdf3d22c38060b45` | `d699e61fbfa81e9a39f966d10c8ab8c176071ae1` | B4 生产包全覆盖、逐资源准入、规则门镜像、千咲⑥卡、只读 UI；16 文件 |
| `f639cdc03801d24780d123575de9a1f3735b3b6d` | `39196aa41f12925e3078243e510ea485c3e299b0` | B4 报告与 WORKLOG；2 文件 |
| `706f9483f8e2affd818baf731fd6b4750bfe31e0` | `874bf222983f6acf44f56ee8aec1576efe114b65` | 修正报告 C743 子进程读数；1 文件 |
| `1b0a36f7b4294b473243b71e480acf938d40af87` | `ac81a7101828dbbdf1d32a628834c79a5660fbc4` | UI SSR 组件宿主显式挂 Vue 插件；2 文件 |

- 主库起初没有来源对象；从本地来源克隆 fetch `parallel/dmg-res-runtime-b4` 后按实际父链顺序 cherry-pick。
- 四次均一次成功，无冲突、无手工解冲突。
- 保护面：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html` 未进入本批 diff；构建产物 `ui-v2/dist/` 被忽略，不提交。

---

## 3. 55 包准入矩阵

> 口径：55 个编译角色包 = 51 个有资源角色包 + 4 个 N/A 包。51 个角色包共 **264 条资源**，其中 **supported 227 / blocked 37**。4 个通用块（`nybs_p5`/`xlls_p5`/`xjtdzl_p3b`/`suisui_cs`）在编译器出包，但不属角色生产包，不进入浏览器内联件。

| 角色 | 资源 | supported | blocked | blocked 维度 |
|---|---:|---:|---:|---|
| 丹瑾 | 1 | 1 | 0 | — |
| 丽贝卡 | 6 | 6 | 0 | — |
| 仇远 | 9 | 7 | 2 | write×2 |
| 今汐 | 5 | 4 | 1 | write×1 |
| 凌阳 | 3 | 2 | 1 | window×1 |
| 千咲 | 6 | 5 | 1 | write×1 |
| 卜灵 | 6 | 6 | 0 | — |
| 卡提希娅 | 5 | 4 | 1 | kind×1 |
| 吟霖 | 2 | 2 | 0 | — |
| 嘉贝莉娜 | 4 | 3 | 1 | write×1 |
| 坎特蕾拉 | 3 | 3 | 0 | — |
| 奥古斯塔 | 2 | 2 | 0 | — |
| 安可 | 5 | 4 | 1 | kind×1 |
| 尤诺 | 5 | 4 | 1 | kind×1 |
| 布兰特 | 2 | 2 | 0 | — |
| 弗洛洛 | 6 | 5 | 1 | write×1 |
| 心 | 12 | 11 | 1 | write×1 |
| 忌炎 | 3 | 3 | 0 | — |
| 折枝 | 2 | 2 | 0 | — |
| 散华 | 1 | 1 | 0 | — |
| 景燃 | 10 | 7 | 3 | write×2 / kind×1 |
| 椿 | 4 | 3 | 1 | write×1 |
| 洛可可 | 1 | 1 | 0 | — |
| 洛瑟菈 | 5 | 5 | 0 | — |
| 清宵 | 12 | 12 | 0 | — |
| 漂泊者-导电 | 4 | 4 | 0 | — |
| 漂泊者-气动 | 2 | 2 | 0 | — |
| 漂泊者-湮灭 | 2 | 2 | 0 | — |
| 漂泊者-衍射 | 1 | 1 | 0 | — |
| 爱弥斯 | 15 | 12 | 3 | kind×3 |
| 珂莱塔 | 2 | 2 | 0 | — |
| 琳奈 | 2 | 2 | 0 | — |
| 白芷 | 1 | 1 | 0 | — |
| 相里要 | 5 | 4 | 1 | write×1 |
| 秋水 | 1 | 1 | 0 | — |
| 秧秧·玄翎 | 13 | 11 | 2 | kind×1 / write×1 |
| 穗穗 | 12 | 10 | 2 | write×1 / kind×1 |
| 绯雪 | 14 | 11 | 3 | kind×2 / write×1 |
| 莫宁 | 10 | 6 | 4 | write×4 |
| 莫特斐 | 2 | 1 | 1 | window×1 |
| 菲比 | 4 | 4 | 0 | — |
| 西格莉卡 | 5 | 5 | 0 | — |
| 赞妮 | 8 | 7 | 1 | kind×1 |
| 达妮娅 | 19 | 14 | 5 | write×5 / window×1 |
| 釉瑚 | 1 | 1 | 0 | — |
| 鉴心 | 2 | 2 | 0 | — |
| 锁暝 | 5 | 5 | 0 | — |
| 长离 | 3 | 3 | 0 | — |
| 陆·赫斯 | 4 | 4 | 0 | — |
| 露帕 | 4 | 4 | 0 | — |
| 露西 | 3 | 3 | 0 | — |
| 卡卡罗（N/A） | 0 | 0 | 0 | 无资源包 |
| 夏空（N/A） | 0 | 0 | 0 | 无资源包 |
| 炽霞（N/A） | 0 | 0 | 0 | 无资源包 |
| 维里奈（N/A） | 0 | 0 | 0 | 无资源包 |
| **合计** | **264** | **227** | **37** | — |

### 3.1 六维汇总

| 维度 | supported | blocked | na | 判据 |
|---|---:|---:|---:|---|
| kind | 252 | 12 | 0 | kind 在支持集；flag 与生产数据自洽；max、chainMin、onlyMode 与数据一致 |
| write | 240 | 23 | 1 | 写点映射到真实规则；gate/on/phase/when/icd/anyChr 同源；amount 只认 const/expr/unknown/param |
| reader | 35 | 0 | 229 | linear/conditional/threshold 与 `stack.buff`/规则门对拍；只读 |
| unknown | 11 | 0 | 253 | unknown/param 落到引擎既有 `axisVal('<同键>')`，键已在 `DATA_AXIS_FIELDS._axis` 声明 |
| target | 3 | 0 | 261 | `scope='target'` 与生产 `targetScoped` 一致；写点按目标分桶 |
| window | 49 | 3 | 212 | 开窗只认 `t + N` 与 keep；dur/refresh/close 与规则对拍 |
| admission | 0 | 0 | 264 | 构建期 deny 名单当前为空；全库双跑 0 差异 |

---

## 4. 16 条规则门 threshold 镜像

| # | 资源 | cmp | 阈值 | 锚定规则 |
|---:|---|---|---:|---|
| 1 | 丹瑾.朱蚀 | > | 0 | rules[1] |
| 2 | 坎特蕾拉.迷离 | > | 0 | rules[1] |
| 3 | 布兰特.燃焰 | > | 0 | rules[2] |
| 4 | 心.zx5Left | > | 0 | rules[24] |
| 5 | 忌炎.破阵值 | >= | 30 | rules[9] |
| 6 | 洛瑟菈.juan | >= | 1 | rules[2] |
| 7 | 洛瑟菈.recall | >= | 1 | rules[3] |
| 8 | 漂泊者-衍射.cw | > | 50 | rules[4] |
| 9 | 珂莱塔.灵萃 | >= | 120 | rules[6] |
| 10 | 秧秧·玄翎.fengxi | >= | 6 | rules[10] |
| 11 | 绯雪.ws | > | 0 | rules[20] |
| 12 | 绯雪.ch | >= | 3 | rules[21] |
| 13 | 绯雪.dg | >= | 3 | rules[15] |
| 14 | 达妮娅.conformal | >= | 100 | rules[4] |
| 15 | 通用 xlls_p5.落雪 | >= | 1 | rules[2] |
| 16 | 通用 suisui_cs.润物 | >= | 1 | rules[1] |

机器判据：schema 只许 `kind:'threshold'` 且禁 `per/value/buffRef`；adapter 对账“规则门 ↔ 镜像”不多不少；loader 只读且阈值必须锚定到生产规则 `if`，找不到锚即 fail-closed。

---

## 5. 千咲规则 ⑥ 正式基准卡

文件：`C:\002START\鸣潮伤害模拟器2\_scripts\baseline\rotations\千咲.qxRule6@c6.json`

| 项 | 值 |
|---|---|
| 状态 | `verified: "pending"`（机器生成卡按规范保持 pending） |
| 轴 | 9 步：千咲延1 → e11（A 绞痕）→ 切 B → e11（B 绞痕）→ 菲比 z11（B 光噪→虚湮之线）→ 切 A → 菲比 z11（击杀 A、溢出转 B）→ 菲比 z11（规则 ⑥）→ t=20 菲比 z11（窗内/窗外对照） |
| 面板 / 链 | 千咲 `千咲.lockFix@c1` + 菲比 `菲比.confess@c1`；千咲链 6 |
| 多怪 | A `hp=104692`；B `1e8`；`monMode=0` |
| expect | `cum 375489`；7 条命中；`eventCount 2`；`effTotal 0` |
| 关键台账 | flag 开时 `rule 6, t=8, before 34 → after 38` |
| 守什么 | 规则 ⑥ 的 anyChr/target 写点进入正式基线网；窗长 30→5 时 t=20 末击 46,294→41,508，总伤必降 |

`baseline-run` 因此由 1245 增至 **1246/1246**。

---

## 6. UI 入口、输入与输出

| 项 | 说明 |
|---|---|
| 入口 | 右侧栏「目标与计算口径」面板（`CalculationSettings.vue`）→「统一资源模型运行时（实验）」fieldset；手机端同一面板复用 |
| 输入项 | 下拉「运行期开关」：`关闭`（默认）/ `开启（实验）`；其余无输入，状态块纯只读 |
| 输入后交互 | 点「应用并重算」：开启时 patch 带 `resourceModelRuntime: 1` 并重算；关闭时 patch 带 `null`，`teamStore` 显式删键，旧输入逐位不变 |
| 输出显示处 | 同一 fieldset 内：状态（开/关、已接管/未接管）、主角色包 sha 前 12 位、资源 supported/blocked、指纹摘要、构建期/运行期开关、未准入原因前二项 |
| 默认关闭 | 构建期 `RESOURCE_MODEL_RUNTIME_DEFAULT = 0`；input 无该键走旧路径 |
| 小屏 | 换行流式布局、长 sha 自行折行，无固定宽度/绝对定位 |

UI 只读 `result.resourceModelRuntime`，不另算第二本账；旧结果或缺字段一律降级为「—」。

---

## 7. 417 轴 0 差异

```text
node _scripts/resource-model-runtime-verify.mjs
[res-runtime-verify] 轴 417 条 ｜ 与 legacy 逐位一致 417 ｜ 差异 0 ｜ 准入 supported 227/264
结论：✓ 已准入资源与 legacy 逐位一致（flag off = flag on）
```

- 417 = 421 张输出轴卡 − 4 张预设方案卡。
- 每条轴跑 `resourceModelRuntime:0/1` 两档，比 `total/direct/effect/hits[].dmg/resourceStateLedger` 与整份结果（除只读读数）。
- B4 全库准入暴露并修复一处真缺陷：同一规则多资源必须按引擎 op 序处理。卡提希娅规则 0 的“决意层 = min(4, floor(res.决意/30))”与“决意 = 0”若按包序先清后算，会把层数塌成 0；改为 `_rmRuleKeyOrder()` 后 3 条轴逐位归零。
- 37 条 blocked 资源逐条单包实测：`pack.ok=false`、`steps=0`、`writes=0`、总伤/逐击与 legacy 逐位相同。

---

## 8. 指定检查读数

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js ui-v2/tests/resourceModelRuntimeUi.test.js` | 0 | **tests 26 / pass 26 / fail 0**（runtime 19 + UI 7） |
| 2 | `cd ui-v2 && npm test` | 0 | **tests 449 / pass 449 / fail 0 / skipped 0** |
| 3 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (742 项)**；C743 子进程 pass=19；C744 生成件 587,669 B；C745 417 轴 / 差异 0 / 准入 227/264 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1246/1246**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1） |
| 6 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **417 轴 / 差异 0 / supported 227/264** |
| 7 | `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；587,669 B；SHA-256 `93cacde97fb5a09f698a1ab532221b028e3bbe96a72b164df60d8161b1f98fac` |
| 8 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 9 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 10 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 349 / violations 0 |
| 11 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b4-integration\`。`npm test` 中的 Vite HMR 端口占用与 Vue SSR 生命周期警告为既有非失败警告，本轮 tests 全绿、fail 0、skipped 0。

---

## 9. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b4-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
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

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜95.0s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 且不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b4-integration\`（含 `summary.json`、`metrics.json` 与各闸原始日志）。

---

## 10. 构建、dist 与 8787

### 10.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,681,163 B**。
- SHA-256：**`5e16a5f8addc48aaddf33748280c125d7c9d1c402b680bcc3edeed6cae09bd84`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`5e16a5f8addc`**。
- B3 dist 为 3,235,727 B；本轮增加 **445,436 B**。`dist/` 被忽略，不提交。

### 10.2 8787 逐字节核验

8787 既有服务进程 PID `15220`（`node server/serve.mjs --port 8787`）持续托管 `ui-v2/dist` 单文件成品；构建后对两个地址执行完整 HTTP GET，并与本地 dist 做逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,681,163 | `5e16a5f8addc48aaddf33748280c125d7c9d1c402b680bcc3edeed6cae09bd84` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,681,163 | `5e16a5f8addc48aaddf33748280c125d7c9d1c402b680bcc3edeed6cae09bd84` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b4-integration\8787-verification.json`。

---

## 11. 提交与工作树

- 四个来源提交已按序合入，主库 HEAD 为 `ac81a7101828dbbdf1d32a628834c79a5660fbc4`。
- 最终文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b4-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 提交前工作树仅保留 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动。
- 未推送远程；按派单未跑独立受限档。

---

## 12. B5 blocked 清理建议

37 条 blocked 全部是形状尚未进入 loader 支持集或数据面 kind 待收口，**没有一条是数字对不上**；全库双跑仍为 0 差异。

| 根因 | 条数 | 资源 | B5 动作 |
|---|---:|---|---|
| `amount` 表达式读轴级输入/外参（应写 unknown/param） | 10 | 千咲.锯环残响、嘉贝莉娜.ember、椿.蕊、相里要.yansuan、秧秧·玄翎.流响、穗穗.ffxSpent、莫宁.jing/xiang、达妮娅.vpor/vporHit | 正式写成 `amount.mode='unknown' + unknownInput`；引擎 gain 必须就是同键 `axisVal` |
| 写点/来源 icd 未随规则落进条目 | 5 | 心.txy、景燃.gh、景燃.lx、达妮娅.cores、达妮娅.entropyUntil | adapter 把 `rule.icd` 同步到 SourceDef/StateWriteDef；schema 放行这两类实体的 `icd` |
| 生产数据没有对应 `stack.<键>`，kind 被判成 stack | 12 | 卡提希娅.集意层、安可.stk、尤诺.stacks、景燃.ghx、爱弥斯.aimStar/aimBlast/trailSave、秧秧·玄翎.xyPre、赞妮.conv、穗穗.ssForm、绯雪.fxForm/fxHy2 | adapter 先看数据面，`stack` 存在才给 stack；`internal` 类补 `max` 或改 kind |
| flag 资源带数值写（C8） | 3 | 仇远.exitPend/jyyz、达妮娅.pbBurst | 按 C8 改成布尔写，或登记 `flag.numericWrite` 后按布尔接管 |
| 资源没有任何写条目 | 5 | 今汐.韶光、弗洛洛.cmdAt、绯雪.fxOutAt、莫宁.jingGain/xiangGain | 补写点，或确认纯读者后用 `readers[]` 接管 |
| 开窗写法不在支持集 | 2 | 凌阳.xing、莫特斐.mtWin | 先核原文，再写成 `t + dur` 或 keep |
| `role:'refresh'` 未支持 | 1 | 达妮娅.entropyUntil | loader 增 refresh 语义前保持 fail-closed；明确 reset 与保留旧值的口径 |

其他 B5 建议：

1. **默认值继续为 0**：等 blocked ≤5 且连续 3 批 417 轴 0 差异后，再评估把默认改 1；UI 实验开关保留。
2. **千咲⑥卡仍为 pending**：人工核轴是否正常打法后，用 `node _scripts/baseline-verify.mjs --card=rotation/千咲.qxRule6@c6 --by=… --ref=…` 升格。
3. **补 `_rmRuleKeyOrder` 直接反向自证**：摘掉排序必须让卡提希娅 3 条轴变红，避免只靠 C745 全库结果间接守。
4. **首屏体积**：内联包 587,669 B、dist 3,681,163 B；评估懒加载/拆包时保持构建期确定性与包 sha 不变。
5. **准入矩阵冻结**：若要防漂，可给 `--admission` 加 `--write/--check`，避免第二份手工权威。
6. **逐条原因展示**：UI 若要逐资源看 blocked 原因，直接读 `packages[].admission.reasons`，不另算第二本账。
