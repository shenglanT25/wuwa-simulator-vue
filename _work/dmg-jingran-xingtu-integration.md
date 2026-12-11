# dmg-jingran-xingtu-integration · 景燃【行途】+【炁】联动集成验收

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-jingran-xingtu`（分支 `parallel/dmg-jingran-xingtu`）
> 主库起点：`bbca9f36ec78164f3179eec51eac9a86c247472d`
> 来源提交：`1ddf5aa04dbb4ee8f8bc08cdeb5116f0159a10f8`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 提交映射 | `1ddf5aa04dbb4ee8f8bc08cdeb5116f0159a10f8` → **`a30b9d58398a0a29af85fb1b4ecb270b1a7b626b`**；无冲突 |
| 机制增量 | 景燃新增 **2 资源**（`行途` 3 层 / `xtUntil` 15 秒窗）、**3 规则**、**1 轴行字段** `xt`；规则 23→26，全库 590→593 |
| 行途 / 炁联动 | `r1` 得满 3 层并开 15 秒窗；`z01/z11` 持有行途时 **−1 层且 +200 炁**；到期 `pre` 清零；0 层不吞重击（W-01） |
| 模型 / 准入 | 角色包 **53（不变）**；资源 **282→284**；准入 **284 supported / 0 blocked**，冻结件 sha256 `03d4fb352d9c102d0dbf86a0a19d67787916370ab429a068d219037830d7b714` |
| 伤害漂移 | `baseline-run` **1251/1251**；verified 漂移 **0**、pending 漂移 **0**、exempt **1**；无需重锁 baseline 卡 |
| 核心读数 | `test-engine` **753/753**；`ui-v2 npm test` **452/452**；runtime **422 轴 / 差异 0**；默认臂=显式关闭 **422 / 0** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 为派单不跑的 `test-engine@sandbox`，不计 PASS |
| dist | `ui-v2/dist/index.html`：**3,765,005 B**／SHA-256 `6fd3f5baa1c76a37c62b01681952579fb06c6d54740de53570f878225d63fecc`／SW `6fd3f5baa1c7` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,765,005 B / SHA-256 同 dist / 逐字节相等** |
| 提交 / 推送 | cherry-pick 已生成 `a30b9d58`；本报告与 WORKLOG 作为第二笔显式路径提交；**未推送** |

---

## 2. 提交映射与合入过程

| 阶段 | 提交 | 说明 |
|---|---|---|
| 主库起点 | `bbca9f36ec78164f3179eec51eac9a86c247472d` | `docs(res-g4): record integration acceptance and 8787 bytes` |
| 来源 lane | `1ddf5aa04dbb4ee8f8bc08cdeb5116f0159a10f8` | `feat(jingran-xingtu): 景燃【行途】3层/15秒接真 + 【炁】+200 联动` |
| 主库合入 | **`a30b9d58398a0a29af85fb1b4ecb270b1a7b626b`** | 同题 cherry-pick；8 文件，+560/−85；**无冲突** |

主库对象库最初没有来源短哈希，先从来源克隆本地抓取 `parallel/dmg-jingran-xingtu`，再 cherry-pick `FETCH_HEAD`；未访问远程、未推送。来源报告随提交进入主库：`C:\002START\鸣潮伤害模拟器2\_work\dmg-jingran-xingtu.md`。

合入的 8 个显式路径：

1. `data/机制-状态.js`
2. `_scripts/test-engine.mjs`
3. `_scripts/resource-model-runtime-verify.mjs`
4. `_scripts/resource-model-runtime-selftest.mjs`
5. `_scripts/resource-model-admission.json`
6. `ui-v2/build/resourceModelPackagesData.js`
7. `ui-v2/tests/resourceModelRuntime.test.js`
8. `_work/dmg-jingran-xingtu.md`

---

## 3. 行途 / 炁联动验收

### 3.1 资源与轴行字段

| 键 | 声明 | 默认 / 哨兵 | 轴行字段 |
|---|---|---|---|
| `行途` | `max:3` | `init:3`（明确上限且已解锁，按默认满值口径） | `xt`；填 0 = 显式从 0 起 |
| `xtUntil` | 内部窗口 | `init:-1`（未开窗） | 无输入口 |

### 3.2 三条规则（数组顺序即执行序）

| 景燃 rules 下标 | 触发 | 写点 | 语义 |
|---:|---|---|---|
| **5（⑤b）** | `hit / pre`，`res.xtUntil >= 0 && t > res.xtUntil` | `xtUntil=-1` + `clear:["行途"]` | 15 秒到期，先于本击 `beforeHit` 清零 |
| **10（⑧b）** | `hit / after`，`skill:"r1"` | `gain:{行途:3}` + `xtUntil=t+15` | r1 给满 3 层并开窗；`gain` 受上限夹取 |
| **25（⑨b）** | `hit / beforeHit`，`skills:["z01","z11"]`，`res.行途 > 0` | `gain:{炁:200}` + `take:{行途:1}` | 持有行途时 +200 炁并 −1 层；排在 `炁 −300` 后，先付门票再返还 |

判定要点：

- 原文「获得200点【炁】，并减少1层行途，持续15秒」按**一条规则**落地，门槛只读一次；只剩 1 层时仍同时完成 `+200` 与 `−1`。
- 「持续15秒」判给【行途】池：r1 开 `t+15` 窗，窗内逐层消耗，到期未用完的层数作废。
- 0 层只是拿不到 200 点炁，重击照常结算（W-01）；不新增吞技能门。
- `行途`、`xtUntil`、`炁` 本批只有资源账读者，**无 `add/buff/vuln/mult` 乘区读者**，所以伤害面结构上不变。

### 3.3 断言与反向自证

`test-engine` 新增 **C758**，覆盖：

- 声明 `行途/窗 [[3,3],[1e9,-1]]`、轴行 `["xt",3,3]`；
- 默认满值 3 ↔ 显式 `xt:0`；
- r1 后 3 层 / 窗 16 / 炁 200；r1 两连仍 3 层、窗 17；
- 重击 1 发 → 2 层/炁 200；4 发 → 0 层/炁 0；
- 窗边界 `t=16` 有 / `t=16.001` 无；
- W-01 伤害逐位相同；
- 三处改坏必红：摘 r1 `gain`、摘到期 `clear`、摘 `+200` `gain`；还原后 `DATA_STATES['景燃']` 逐字节复绿。

C754 原两臂显式补 `xt:0`，只隔离既有「炁 −300」支路；期望值未改。ui-v2 景燃命火账本规则下标随插规则后移（7/8→8/9），判据与期望账本值未改。

---

## 4. 指定检查（逐条实测）

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（753 项）**；C754、C758 全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**｜verified 漂移 0｜pending 漂移 0｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等｜闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0/S0b/S1/S2/S3/S4/S5 **H=0**；**W=72**（S3 71 / S4 1）；结构契约通过 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422｜与 legacy 逐位一致 422｜差异 0｜supported 284/284** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **轴 422｜默认臂=显式关闭臂逐位一致 422｜差异 0**；flag `compiled=1/effective=1` vs `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources=284 supported=284 blocked=0；sha256 `03d4fb35…d7b714` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **tests 452 / pass 452 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | 最终 `ok:true`；errors **0** / warnings **0** / passedChecks **29** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `git diff --check` | 0 | 无输出 |

过程说明：`agent-text-lint` 首轮因新增认领行使 `_memory/WORKLOG.md` 达到 **30,743 B > 30,720 B** 而 exit 1；压缩本次认领行后复跑 exit 0、0/0。未改生产代码或测试期望。

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-jingran-xingtu-integration\`。

---

## 5. 九闸终验

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-jingran-xingtu-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**：4233 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**：差异 0 / exit 0；旧档未重写 |
| baseline-run | **PASS**：1251/1251 / 闸0 ✓ / 闸2 19/19 |
| test-engine | **PASS**：753 项 / exit 0 |
| schema-check | **PASS**：H=0 / W=72 |
| audit-duplicates | **PASS**：⑥=0 / ⑦=0 |
| audit-role-branches | **PASS**：真分支 0 |
| phase-fields | **PASS**：踩点 0 |
| domtest | **PASS**：9/9 支 / 失败 0 |

汇总原文：

```text
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 114.1s
```

`test-engine@sandbox` 按派单不跑独立受限档，记入 `skipLedger=1`，**不计 PASS**；完全访问档的 `test-engine` 已实际执行 753/753。机器证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-jingran-xingtu-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-jingran-xingtu-integration\metrics.json`
- 同目录九闸原始 `*.log`

---

## 6. 0 漂移与基线归因

- 全库 `baseline-run` **1251/1251**，verified / pending 漂移均 0；exempt 1 为 G4 既有豁免。
- 闸0：60 角色卡 / 426 轴卡（输出轴 422 + 预设方案 4）/ 单技能 295 / 对比 181 / 注入 288 / exempt 1，与 manifest 六项逐项相等。
- 闸1b：`plan_jin=1134033`、`plan_zanfei=2496994` 在 C5 常量、plan 卡、manifest 三处逐字相等。
- 闸2：**19/19** 类改坏全部被抓到。
- 来源 lane 的同轴 A/B（同一份 `bbca9f36` 代码，只换 `data/`）记录景燃四条官方 rotation 逐位相同：

| 轴 | cum（主库 = lane） |
|---|---:|
| `rotation/景燃@c0` | 839,043.3471067277 |
| `rotation/景燃@c1` | 903,472.5063125815 |
| `rotation/景燃@c3` | 1,359,703.0631951946 |
| `rotation/景燃@c6` | 1,907,150.1016577268 |

本批变化只在资源账（`行途` / `xtUntil` / `炁`），伤害列与主库逐位相同。**baseline 重锁 0 张**；`_scripts/fingerprint/archive/fp-archive-agent-text-final.json` 保持原档，本轮 `vs-archive` 0 差异，未覆盖历史证据。

---

## 7. 构建、dist 与 8787

### 7.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,765,005 B**。
- SHA-256：**`6fd3f5baa1c76a37c62b01681952579fb06c6d54740de53570f878225d63fecc`**。
- `dist/sw.js` 的 `CACHE_VERSION`：**`6fd3f5baa1c7`**。

### 7.2 8787 逐字节核验

8787 服务为 `ui-v2/server/serve.mjs --port 8787`，每次请求直接读取 `ui-v2/dist/index.html`；本轮 build 后两地址即时更新。

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,765,005 | `6fd3f5baa1c7…fecc` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,765,005 | `6fd3f5baa1c7…fecc` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-jingran-xingtu-integration\8787-verification.json`。

---

## 8. 工作树与提交边界

- cherry-pick：`a30b9d58398a0a29af85fb1b4ecb270b1a7b626b`，仅来源 8 文件。
- 本会话第二笔提交只包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`（认领状态、完成摘要；为守 ACTIVE-SIZE 上限，压缩本次认领行及 G4 行的重复流程套话，未删行或读数；最终 30,720 B）；
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-jingran-xingtu-integration.md`（本报告）。
- `ui-v2/dist/` 为构建产物，不提交；`ui-v2/node_modules` 未跟踪。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未执行 `git add -A`；未推送远程。

---

## 9. 下一批建议

1. **灯灯**：强光穿射段数（读延奏实际消耗量派生段数）、聚光退出计数（红 4 / 黄 6）、满光能替换门；需要模式 / 聚光状态位，建议与琳奈「绮彩巡游」状态位同批设计形态位原语。
2. **琳奈**：流光每秒 ±20%、退出巡游清空、C6 巡游中变奏 +120、蓄力转换（15 溢彩→12.5% 流光 / 0.2 s）；同一形态位 + 时间驱动原语，完成后可撤掉 `lg` 手填入口。
3. **莫特斐**：加强音层数（1.5%/层、≤50、窗结束重置）是 A 类读者，会动数字，需单独 baseline 逐行归因与必要重锁。
4. **景燃剩余**：荧惑本体「重击造成伤害时召唤魑魅魍魉（每次重击仅 1 次）」仍需「按技能去重」原语；`DATA_AXIS_RES_COL.景燃` 的旧「命火（C2 门槛）」文案可单开小批统一改口。
5. 后续批次如再撞 C 号，沿用本轮口径：保留已合入编号、把后到批次整块顺延重编号，并在集成报告写映射表；生成件一律重算、不手改。
