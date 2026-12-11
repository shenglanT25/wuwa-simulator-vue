# B2c · 伤害资源统一模型运行时扩展集成验收报告

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`｜主库起点 HEAD：`17d0787a62259061df805038b8397ec456d66ed4`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2c`｜来源分支：`parallel/dmg-res-runtime-b2c`
> 来源实现：`0da9b1195b85e57ef40b158d69f8548da9597985`｜来源报告：`861f80254ee543973610395a1402623ac10a51d9`
> 来源报告原文：`C:\002START\ww-parallel\lane-dmg-res-runtime-b2c\_work\dmg-res-runtime-b2c.md`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论

| 项 | 实测结果 |
|---|---|
| 提交映射 | 来源 `0da9b119` → 主库 `1babef52`；来源 `861f8025` → `a3176bdb`；按序 cherry-pick，无冲突 |
| 合入内容 | 实现 5 文件（+871/−241）；来源报告 2 文件（+216）；未改 `data/`、原版 HTML、基准卡、指纹与编译器/校验器 |
| pilot | **5 → 13 条**，覆盖 7 个角色；kind 覆盖 count / stack / flag / window / form |
| runtime / UI | runtime 专项 **14/14**；`ui-v2 npm test` **437/437**，fail 0 / skipped 0 |
| 引擎 / 基线 | `test-engine` **741/741**；`baseline-run` **1245/1245**，权威漂移 0、未核漂移 0、exempt 1；闸2 19/19 |
| 结构 / 文本 | schema **H=0 / W=72**（S3 71 / S4 1）；lint **0 errors / 0 warnings / 29 checks**；文档漂移 0；路径违规 0 |
| 最终九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 仅 `test-engine@sandbox`，按派单不跑受限档 |
| 构建 | `npm run build` exit 0，223 modules；`dist/index.html` **3,202,915 B**，较 B2b **+52,594 B** |
| dist SHA-256 | **`4709089179ab5591a5e4ca27c8620a4a4a7af975931c946397dca24072507bec`** |
| SW | cache 版本 **`4709089179ab`**（新 index SHA-256 前 12 位） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,202,915 B / SHA-256 与 dist 相同 / 逐字节相等** |
| 工作树 | 最终仅 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动 |
| 推送 | **未推送** |

---

## 2. 提交映射与保护面

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `0da9b119` | `1babef52` | `feat(res-runtime): B2c loader (multi-pilot, ordered take-gain, target steps, passive reads, unknown/param)`；5 文件，+871/−241 |
| `861f8025` | `a3176bdb` | `docs(res-runtime): record B2c acceptance and worklog`；2 文件，+216 |

主库起初没有来源对象，先从本地来源克隆 fetch `parallel/dmg-res-runtime-b2c`，再按 `0da9b119`、`861f8025` 顺序 cherry-pick。开工认领的 WORKLOG 行在第二笔前临时 stash，cherry-pick 后自动恢复并合入同一文件；两笔均无合并冲突、无手工解冲突。

保护面核对：`data/`、`C:\002START\鸣潮伤害模拟器2\鸣潮伤害模拟器.html`、`_scripts/baseline/`、`_scripts/fingerprint/`、`_scripts/resource-model-*.mjs` 均未进入本批 diff；构建产物 `ui-v2/dist/` 被忽略，不提交。

---

## 3. 13 个 pilot

| # | pilot | kind / scope | 引擎写点（规则下标） | 本批证明 |
|---:|---|---|---|---|
| 1 | 长离·离火 `lihuo` | count / self | 0,1,2 | B2b count 基准原样保留 |
| 2 | 忌炎·锐意 `锐意` | stack / self | 0,1,2,4 | stack 基准 + 多 pilot |
| 3 | 忌炎·破阵值 `破阵值` | count / self | 7,8,9,10 | unknown 生成 + anomaly |
| 4 | 忌炎·破阵 `破阵` | stack / self | 5,6 | C5 线性 passive 读者 |
| 5 | 菲比·告解 `gaojie` | flag / self | 2,3 | flag 基准 + 多 pilot |
| 6 | 菲比·福音 `fy` | count / self | 4,5 | 与告解同角色多 pilot 不串 |
| 7 | 景燃·阴阳交错 `yinYangUntil` | window / self | 0 | window 基准 |
| 8 | 景燃·命火 `命火` | count / self | 4,7,8 | 跨规则扣点/生成/清空三写点 |
| 9 | 千咲·C1 待结算 `c1FixAt` | form / target | 9,10 | form + targetScoped 基准 |
| 10 | 千咲·虚无绞痕 `jiaoUntil` | window / target | 0,1,6 | 三处带 target 步写点 |
| 11 | 珂莱塔·灵萃 `灵萃` | count / self | 1,2,3,4,6,7 | 同规则 take→gain 有序 |
| 12 | 珂莱塔·可塑晶质 `ksz` | count / self | 2,3,4,5 | 同规则扣点端 + 多 pilot |
| 13 | 卡提希娅·决意 `决意` | count / self | 0,9,10 | unknown 生成 + anomaly |

多 pilot 角色：忌炎（3）、菲比（2）、景燃（2）、千咲（2）、珂莱塔（2）。派单原列的 take→gain 样板经全库核对，实际唯一 `gain:"10 * removed"` 形状在珂莱塔【灵萃】/【可塑晶质】；卡提希娅【决意】与景燃【命火】也已接入，分别守 unknown 与跨规则写点。

---

## 4. ordered write / target / passive / anomaly / unknown

### 4.1 同规则 take→gain 有序

- loader 在 take 块尾先落模型扣点并回填**模型的** `env.removed`，再让引擎自己的 `gain:"10 * removed"` 与同规则后续 set/target 步读取模型量。
- 求值使用规则头 res 快照 + 模型已写入值，不读 `env.res` 的规则末态。
- 珂莱塔两行实测：legacy `6 → 0`、removed 6、灵萃 gained 60；扣点变异 `all → upTo 2` 后 after 4、removed 2、gained 20，严格满足 `gained = 10 × removed`；生成变异 `10 → 120` 后 e21 伤害 **31,950 → 57,510**，揭幕者 120 门槛被打开。

### 4.2 带 target 步的写点

- 千咲【虚无绞痕】规则 0/1/6 均为 `role:'open'`，在 `rule.target` / `rule.targets` 早退分支内、`return removed` 前落账；`targetScoped` 仍由 `st.tres` 分桶。
- 多怪 A/B/A/B：两个 lockOn 各自成桶，after 分别为 32（t=2）/ 34（t=4），后写不覆盖前写；C1 待结算保持 `[1,0,1]`。
- 窗长 30→5 变异：t=12 逐击 **3,824 → 2,701**，总伤 **88,165.10 → 87,042.46**。
- 规则 ⑥ 的“击败带绞痕目标 → 解弦视界 → 队友命中”路径不在现有 7 张千咲 rotation 中；本批由包校验（每条写规则必须有条目）和专项结构断言（三处写点一条不漏）守认领面，行为覆盖留 B3。

### 4.3 passives 读者

- 只接 `stack.buff` 的 linear（每层系数），逐项对拍 buffRef / zone / per / dur / readers 引用完整性。
- 忌炎【破阵】C5：`zone:'atk'`、`per:0.03`、`buffRef:'ch__5_atk_44'`；`忌炎@c6` 读数 **layers 15 / value 0.45 / active true / known true**。
- 本批读者只进 result，不改伤害；条件读者、阈值读者一律 fail-closed，留 B3。

### 4.4 anomalies 异常读数

- 异常 = 声明 + 事件派生视图（事件数、实际生成量、输入是否手填），**不产伤害**。
- 忌炎【破阵值】默认轴级输入 0：`events>0`、`gained 0`、`known false`、`input{key:'jyPzGain', value:0, def:0, provided:false}`；手填 10 时 gained 与来源规则 7 的逐条台账合计逐位相等、`known true`。
- 卡提希娅【决意】默认 0：规则 9 每条 gained 0，不伪造生成量；`input.key='ktyJdGain'`、`known false`。
- 异常来源不是本资源未知来源、reader 指向不存在 PassiveDef、per/buffRef 与生产声明不一致均拒绝接管。

### 4.5 unknown / param 轴级输入

- `unknown` 只允许引擎规则 `gain` 逐字等于 `axisVal('<同键>')`；`param` 只允许已声明的 `paramKeys`，否则 fail-closed。
- 取值走 `window.AxisIn.val`，缺省取声明 def；未手填时 `known:false`、实际生成量 0，不伪造 gained；超上限照实夹取。
- 忌炎【破阵值】三行 `a1 · a1 · e1`：输入 0 时 gained `[0,0]`、≥30 门关；输入 15 时 after `[15,30]`、门开且伤害上升；输入 60 时 after `[60,60]`。
- `param` 同键 `jyPzGain` 允许接管；改成未声明的 `lifeMaxPct` 被拒且数字回到 legacy。

---

## 5. 0 漂移、变异与 fail-closed

- 7 个角色 × 25 条真基准 rotation：flag off 总伤、逐击、逐行资源账与整份结果逐位相同，`steps=0`；flag on 逐击一致。
- 未变异时 13 pilot 全部 `writes=0`，即连正式 `_set` 都不进，强于单纯数字相同。
- count / stack / flag / window / form 五种形状均有“变异必变、还原逐位复绿”；另覆盖 take→gain、多 pilot 不串、命火三写点、target 窗、unknown 门。
- fail-closed：**29 例包变异 + 1 例重复 pilot 键**；每例均 `enabled=true`、`ok=false`、errors 非空、该 pilot `steps=0`，总伤/逐击/资源账回到 legacy。

---

## 6. 指定检查（按派单顺序）

| # | 命令 | exit | 实测读数 |
|---:|---|---:|---|
| 1 | `node --test ui-v2/tests/resourceModelRuntime.test.js` | 0 | **14/14**，fail 0 / skipped 0 |
| 2 | `cd ui-v2 && npm test` | 0 | **437/437**，fail 0 / skipped 0 |
| 3 | `node _scripts/test-engine.mjs` | 0 | **741 项全部通过**；C743（13 pilot、六锚点、rest 落账 3 处、多 pilot 门槛）与 C744（13 pilot / kind 矩阵 / 跨进程确定性）通过 |
| 4 | `node _scripts/baseline-run.mjs` | 0 | **1245/1245**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字相等；闸2 19/19 |
| 5 | `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；结构契约通过 |
| 6 | `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| 7 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| 8 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned 347 / violations 0 / files 0 |
| 9 | `git diff --check` | 0 | 无输出 |

日志目录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b2c-integration\`。

---

## 7. 最终九闸

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-runtime-b2c-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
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

汇总：**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜102.4s**。`test-engine@sandbox` 按派单不跑，固定 SKIP 且不计 PASS；本报告不把受限档写成通过。

证据目录：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-runtime-b2c-integration\`（`summary.json`、`metrics.json` 与各闸原始日志）。

---

## 8. 构建、dist 与 8787

### 8.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**223 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,202,915 B**。
- SHA-256：**`4709089179ab5591a5e4ca27c8620a4a4a7af975931c946397dca24072507bec`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`4709089179ab`**。
- B2b dist 为 3,150,321 B；本批增加 **52,594 B**。`dist/` 被忽略，不提交。
- 构建期内联包 `ui-v2/build/resourceModelPackagesData.js`：**69,914 B**，SHA-256 `d53d5f63c086ac4f37b6d20a340a5745c4a0ca3e7c9f007d9969c102c12a1a32`。

### 8.2 8787 逐字节核验

8787 既有服务进程 PID `15220` 持续托管 `ui-v2/dist`，每次请求读取当前 `dist/index.html`；构建后对两个地址执行完整 HTTP GET，并与本地 dist 做逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,202,915 | `4709089179ab5591a5e4ca27c8620a4a4a7af975931c946397dca24072507bec` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,202,915 | `4709089179ab5591a5e4ca27c8620a4a4a7af975931c946397dca24072507bec` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-runtime-b2c-integration\8787-verification.json`。

---

## 9. 提交与工作树

- 实现提交：**`1babef52`**（来源 `0da9b119` 的 cherry-pick）。
- 来源报告提交：**`a3176bdb`**（来源 `861f8025` 的 cherry-pick）。
- 最终文档提交仅包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-res-runtime-b2c-integration.md`（`_work/` 被忽略，显式 `git add -f`）
- 未使用 `git add -A`；未提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`。
- 提交后工作树仅保留 4 个既有未跟踪项：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；无 tracked 改动。
- 未推送远程；按派单未跑独立受限档。

---

## 10. B3 建议

| # | 事项 | 现状 | B3 建议 |
|---:|---|---|---|
| 1 | 条件读者 / 阈值读者 | 只接 `stack.buff` linear；带 min/gate/onlySkills/forChr/effect 的读者拒绝 | 接 conditional（value）与 min 门：读数进 result 但不受益者重算；阈值读者乘区改写用模型表达式替换 res.x 读法，先在 C5/C1 单 buff 上做 |
| 2 | 千咲解弦视界路径 | 规则 ⑥ 行为未被现有 rotation 覆盖 | 补“击败带绞痕目标 → 解弦视界 → 队友命中”的 6 链 rotation/基准卡，把 ⑥ 的 anyChr 写点纳入 0 漂移集 |
| 3 | 同规则多取 | `env.removed` 按最后一键胜（引擎语义） | 若出现多键 take 依赖，改成按 key 的 removed 表；模型已按 key 记账，只差回填口径 |
| 4 | 未知量手填识别 | `provided = val !== def`，显式 0 与未填不可区分 | 给 `AxisIn` 加 `provided(key)`（`FEATURES.axisIn` 有键即手填），异常视图改读它 |
| 5 | 多 pilot 投影粒度 | 一资源一包，共 13 包 | 投影改 `migration.pilots[]` 单包多资源；passives/anomalies 提到角色级，减少内联体积 |
| 6 | 读者读数时间口径 | 读最近一次落账时刻的实时层数 | UI 若要逐行读数，把读数挂到 `resourceStateLedger` 行上，同一份状态，不建第二本账 |
| 7 | 正式切换 | flag 默认关闭，读数只进 `result.resourceModelRuntime` | 切换前把 flag 做成可审计设置项并纳入指纹；先跑“flag on 全库 0 漂移”准入 |
| 8 | 覆盖缺口登记 | 千咲 ⑥、菲比 fy 伤害面未覆盖 | 写入报告与 112 待裁表；不要用“无伤害变化”当作“没生效” |
