# B2b · 伤害资源统一模型运行时扩展集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`｜主库起点 HEAD：`2d3e6233e0003343071b545ccfbd8dfed6b07152`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2b`｜来源分支：`parallel/dmg-res-runtime-b2b`
> 来源实现：`24f477ce`｜来源报告：`21daad52`｜来源报告原文：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2b\_work\dmg-res-runtime-b2b.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| 提交映射 | 来源 `24f477ce` → 主库 `d9d2d281`；来源 `21daad52` → 主库 `f0b85b9a`；按序 cherry-pick，无冲突 |
| 合入内容 | 实现 6 文件（+937/−341）；来源报告 2 文件（+219）；未改 `data/`、原版 HTML、基准卡、指纹与编译器/校验器 |
| runtime / UI | runtime 专项 **8/8**；`ui-v2 npm test` **431/431**，fail 0 / skipped 0 |
| 引擎 / 基线 | `test-engine` **741/741**；`baseline-run` **1245/1245**，权威漂移 0、未核漂移 0、exempt 1；闸2 19/19 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 | `npm run build` exit 0，223 modules；`dist/index.html` **3,150,321 B**，较 B2a **+26,191 B** |
| dist SHA-256 | **`58a5270df574019c31c651e24416727f19fbc2af0fc340dec5f0e2436af873fe`** |
| SW | cache 版本 **`58a5270df574`**（新 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,150,321 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 工作树 | 文档提交前仅有 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动 |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `24f477ce` | `d9d2d281` | `feat(res-runtime): B2b loader extension (5 kinds, official _set write port, inlined packages, env backfill)`；6 文件，+937/−341 |
| `21daad52` | `f0b85b9a` | `docs(res-runtime): record B2b loader extension acceptance and worklog`；2 文件，+219 |

主库起初没有来源对象；先从本地来源克隆 fetch `parallel/dmg-res-runtime-b2b`，再按 `24f477ce`、`21daad52` 顺序 cherry-pick。两次均一次成功，无冲突、无手工解冲突。

保护面核对：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html`、`_scripts/baseline/`、`_scripts/fingerprint/`、`_scripts/resource-model-*.mjs` 均未进入本批 diff；构建产物 `ui-v2/dist/` 被忽略，不提交。

---

## 3. 支持矩阵

口径不变：**触发器仍归引擎**（when / if / chainMin / gate / icd / phase / anyChr 由 `_steps` 调用方判定），loader 只替换“写多少”；模型侧对这些字段逐字等价校验，不一致即 fail-closed。

| 模型结构 | 支持范围 | 边界 / 判据 |
|---|---|---|
| `ResourceDef.kind` | `count` / `energy` / `stack` / `flag` / `window` / `form` / `internal` | `flag` 与数据 `flag:true` 双向一致；`stack` 必须来自 `DATA_STATES.stack`，不得同时在 `res` |
| `scope` | `self` / `target` | `scope==='target'` ⟺ 数据 `targetScoped:true`；目标桶由 `_set` 的 `st.tres[key]` 承担 |
| `max` | const 数值 / expr 表达式 | 与生产数据逐位相同；数值类必须声明，flag 不得声明 |
| `init` | 不接管 | 起手值以引擎 `initTeam` / 轴行种子 / 行覆盖为准；模型只在第一次写规则时重同步 |
| `unlock.chainMin / onlyMode` | 接受 | 必须与数据一致；语义由 `_set` 的 `_resLocked` 承担，未解锁写 0/false |
| `SourceDef.amount` | const / expr | expr 交引擎 `_num` 求值；`unknown` / `param` 拒绝 |
| `ConsumerDef.mode` | `clear` / `all` / `upTo` / `fixed` | clear 必须指向引擎 `clear:[键]`；其余必须指向 `take[键]`；upTo 取 `min(当前,N)`，fixed 与引擎同口径 |
| `StateWrite` | `op:set` + `role:open\|close\|stamp` | open 只允许 window；只认 reset 与 keep 两种写法；`opens[].dur/refresh/gate/when` 必须与写法一致 |
| `gate[]` | 校验 | 与 `_rmRuleGateList(rule)` 同序逐字相同 |
| `icd` / `anyChr` / `on` / `phase` / `when` | 校验 | 与引擎规则逐项相同；when 用 canonical JSON 对拍 |
| `passives[]` / `anomalies[]` | 不接管 | 属乘区面；包内声明读者即 fail-closed |
| 带 `target`/`targets` 步的规则 | 不接管 | 引擎早退，落账点不到；含这类写点的包整体拒绝 |
| 同一角色多资源 | 一角色一 pilot | `migration.pilot` 单条；第二条同角色包被拒，诊断可见 |

正式写口只走引擎 `_set(st, rid, v, env)`；loader 不再出现 `st.res[...] = …`。模型值经 `_max` 预夹后若与引擎值相等，则连 `_set` 都不调用（`writes=0`），只有变异才进写口。

---

## 4. 五个 pilot

| # | pilot | kind / scope | 引擎写点 | 伤害读者 / 变异鉴别 | baseline 覆盖 |
|---:|---|---|---|---|---|
| 1 | 长离·离火 `lihuo` | count / self | `a11/a21 +1`、`r1 +4`、`z21 clear` | `0.05 * res.lihuo` 热熔每层增伤 | `长离@c0/c1/c3/c6` |
| 2 | 忌炎·锐意 `锐意` | stack / self，max 为链门表达式 | `重击/变1/e1 +1`（C6）、`r1 clear` | `multAdd: 120 * res.锐意` | `忌炎@c6`，+c0/c3 守门 |
| 3 | 菲比·告解 `gaojie` | flag / self | `z11 set false`、`e11 set true` | 告解态 r1 `mult: 0.90` | `菲比@c1`、`菲比.confess@c1` |
| 4 | 景燃·阴阳交错 `yinYangUntil` | window / self | C3 `r1` 开窗 `t+15` | 窗内 `fixAtk` / `elem` | `景燃@c3/@c6` |
| 5 | 千咲·C1 待结算 `c1FixAt` | form / target | `lockOn set t`、`hit set -1` | `res.c1FixAt >= 0` 门 61803 固定伤害 | `千咲.lockFix@c1`、`千咲.lockFixOff@c1` |

专项覆盖：5 pilot × 17 条真 rotation 的 flag off 0 漂移与 flag on 逐击一致；五种 kind 各有“变异必变、还原复绿”；20 例非法包 fail-closed；多怪轴守 targetScoped 分桶。

---

## 5. env 回填（实际量）

- `env.removed`：按条目累计 `前值 − 后值`；`clear` 不算 take，不写该字段（与引擎 clear 分支同口径）。
- `env.gained[键]`：按条目累计 `后值 − 前值`，每条先按 `_max` 夹取再算；被上限夹掉的部分不计。
- 实测：长离满值 4 时 `a11` 声明 +1 但夹在 cap，`ledger.gained=0`；`z21` 为 clear，`ledger.removed=null`；忌炎锐意 +1→+2 变异时 `ledger.gained=2`，行台账余量与模型一致。
- 已登记边界：同一规则内 `take → gain` 依赖（例如 `gain:"10 * removed"`）仍由 legacy 先写 gain，loader 在规则尾部接管；五个 pilot 不含该形状，B2c 接入前须前移落账点。

---

## 6. 指定检查（按派单顺序）

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | 0 | **8/8**，fail 0 / skipped 0 |
| 2 | `cd ui-v2 && npm test` | 0 | **431/431**，fail 0 / skipped 0 |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**；C743（五 pilot / 正式写口 / env 回填 / 四锚点）与 C744（构建期内联包跨进程确定性）通过 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；结构契约通过 |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 347 / violations 0 / files 0 |
| 9 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2b-integration-checks\`。

---

## 7. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b2b-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4233 行 / 差异 0 / exit 0** |
| vs-archive | **差异 0 / exit 0**；显式使用 `fp-archive-agent-text-final.json` |
| baseline-run | **1245/1245 / exit 0**；闸0 ✓；闸2 19/19 |
| test-engine | **741 项 / exit 0** |
| schema-check | **H=0 / W=72（S3 71 / S4 1）/ exit 0** |
| audit-duplicates | **⑥=0 / ⑦=0 / exit 0** |
| audit-role-branches | **真分支 0 处 / exit 0** |
| phase-fields | **踩点 0 条 / PASS / exit 0** |
| domtest | **9/9 支 / 失败 0 / exit 0** |

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜75.9s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 且不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b2b-integration\`（`summary.json`、`metrics.json` 与各闸原始日志）。

---

## 8. 构建、dist 与 8787

### 8.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**223 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,150,321 B**。
- SHA-256：**`58a5270df574019c31c651e24416727f19fbc2af0fc340dec5f0e2436af873fe`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`58a5270df574`**。
- B2a dist 为 3,124,130 B；本批增加 **26,191 B**。`dist/` 被忽略，不提交。

### 8.2 8787 逐字节核验

8787 既有服务进程 PID `15220` 持续托管 `ui-v2/dist`，每次请求读取当前 `dist/index.html`；构建后直接对两个地址执行完整 HTTP GET，并与本地 dist 做 `bytes == local_bytes`：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,150,321 | `58a5270df574019c31c651e24416727f19fbc2af0fc340dec5f0e2436af873fe` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,150,321 | `58a5270df574019c31c651e24416727f19fbc2af0fc340dec5f0e2436af873fe` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\b2b-integration-checks\8787-verification.json`。

---

## 9. 提交与工作树

- 实现提交：**`d9d2d281`**（来源 `24f477ce` 的 cherry-pick）。
- 来源报告提交：**`f0b85b9a`**（来源 `21daad52` 的 cherry-pick）。
- 最终文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b2b-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 未推送远程。

---

## 10. B2c 建议

| # | 事项 | 现状 | B2c 建议 |
|---:|---|---|---|
| 1 | 同规则 `take → gain` 依赖 | loader 在规则尾部接管，同规则下游 gain 仍按 legacy `removed` | 将落账点前移到 take 块之后，或改为 `_set` 前置判定；先接 `卡提希娅.灵萃` / `景燃.命火` 样本 |
| 2 | 一角色多 pilot | `migration.pilot` 单条 | 包内改 `migration.pilots[]`；loader 的 `byChr` 改“角色 → 多 pack”，`_rmCapture` 返回按 key 的值表 |
| 3 | 带 `target` 步的写点 | 引擎早退，fail-closed | 在 `_applyTargetStep` 前补第三个落账锚点，并让 `_rmSettle` 幂等；可开放 `千咲.jiaoUntil` |
| 4 | passives / anomalies | 不接管 | 先接线性读者（`per`）的 `res.x → 表达式` 改写；阈值读者留到 B3 |
| 5 | `unknown` / `param` 生成量 | 拒绝 | 与轴级输入 `unknownInput` 对齐后再接管，补“默认 0 + 手填”通道 |
| 6 | 多资源同包 | 投影只留 pilot 资源，其余仍 legacy | #2 落地后投影该角色全部可接管资源，并允许逐资源 fail-closed |
| 7 | flag 落 UI | 仍按次输入 + 构建期常量 | 正式切换前做成可审计设置项并纳入指纹；当前只适合诊断 |
| 8 | 构建验证 | 本批已补 build / 8787 | 后续每批继续记录 dist 字节、SHA-256、SW 版本与两地址逐字节核验 |
