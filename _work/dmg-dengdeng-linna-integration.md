# dmg-dengdeng-linna-integration · 灯灯强光穿射 ＋ 琳奈绮彩巡游 双批合入

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`（分支 `main`）
> 主库起点：`0798eecd`（`docs(jingran-xingtu): record integration acceptance and 8787 bytes`）
> 来源 lane A：`C:\002START\ww-parallel\lane-dmg-dengdeng-light`（分支 `parallel/dmg-dengdeng-light`）提交 `ec1ba73d`（基于 `bbca9f36`）
> 来源 lane B：`C:\002START\ww-parallel\lane-dmg-linna-patrol`（分支 `parallel/dmg-linna-patrol`）提交 `c0034858`（基于 `bbca9f36`）
> 边界：不推送；不提交 `ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 提交映射 | `ec1ba73d` → **`9a5ee188`**（灯灯，18 文件 / +117,322 −194）；`c0034858` → **`308f6dfe`**（琳奈，9 文件 / +674 −78）；两笔均按序 cherry-pick，冲突按派单口径解决 |
| C 号重映射 | 主库 `C758`（景燃行途）保留；灯灯 lane 的 `C758/C759/C760` → **`C761/C762/C763`**；琳奈 lane 的 `C758/C759` → **`C764/C765`** |
| 机制增量 | 灯灯：3 资源（`ddSeg` / `ddJgLeft` / `blocked`）+ 7 规则（rules 8→15）；琳奈：2 资源（`linPatrol` / `linLgLast`）+ 7 规则（rules 11→18）+ `_axis` 2 输入；全库规则 **590→607** |
| 伤害漂移 | 灯灯 **4 条 rotation 卡重锁**（命中 12→15 行，`+11,005.433 / +11,005.433 / +11,005.433 / +26,981.349`）；琳奈 **0 数字变动**。`baseline-run` **1251/1251**（verified 漂移 0 / pending 漂移 0 / exempt 1） |
| 模型 / 准入 | 角色包 **53**（不变）；资源 **284→289**（+3 灯灯 +2 琳奈）；准入 **289 supported / 0 blocked**，冻结件 sha256 `d6609b27…4fe580b`；内联包 **655,331 B** |
| 核心读数 | `test-engine` **758/758**；`ui-v2 npm test` **452/452**；runtime **422 轴 / 差异 0**；默认臂=显式关闭 **422 / 0 差异**；selftest **7/7 / 264 轴** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 为派单不跑的 `test-engine@sandbox`，不计 PASS |
| 指纹 | 采用 **新档** `fp-archive-dengdeng-light.json`（**4,245 行**）；旧档 `fp-archive-agent-text-final.json` 原样保留；`--vs-archive` **差异 0** |
| dist | `ui-v2/dist/index.html`：**3,789,015 B**／SHA-256 `8097a68c514a0f56c758081e35d6d62843cc3993c244970bd4329e5b47bc87d7`／SW `8097a68c514a` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,789,015 B / SHA-256 同 dist / 逐字节相等** |
| 提交 / 推送 | 两笔 cherry-pick 已生成 `9a5ee188` / `308f6dfe`；本报告与 WORKLOG 作为第三笔显式路径提交；**未推送** |

---

## 2. 提交映射与合入过程

| 阶段 | 提交 | 说明 |
|---|---|---|
| 主库起点 | `0798eecd` | 景燃集成验收（`a30b9d58`）之后 |
| 来源 A | `ec1ba73d` | 灯灯强光穿射段数 / 聚光退出计数 / 替换门可得性诊断（基于 `bbca9f36`） |
| 合入 A | **`9a5ee188`** | 同题 cherry-pick；18 文件；6 处冲突按下表解决 |
| 来源 B | `c0034858` | 琳奈绮彩巡游状态位 / 流光每秒 ±20% / 退出清空 / C6 变奏 +120 / 蓄力转换（基于 `bbca9f36`） |
| 合入 B | **`308f6dfe`** | 同题 cherry-pick；9 文件；7 处冲突按下表解决 |

对象库取源：`git fetch C:\002START\ww-parallel\lane-dmg-dengdeng-light parallel/dmg-dengdeng-light`、`git fetch C:\002START\ww-parallel\lane-dmg-linna-patrol parallel/dmg-linna-patrol`（本地路径抓取，未访问远程、未推送）。

### 2.1 冲突与处置

| 轮次 | 文件 | 冲突性质 | 处置 |
|---|---|---|---|
| A | `data/机制-状态.js` | 自动合并（灯灯块 vs 主库景燃块，不同角色块） | 保留合并结果；实测灯灯 15 规则/6 资源、景燃 26 规则/13 资源 |
| A | `_scripts/test-engine.mjs` | C 号（两 lane 都占 C758）+ 资源计数 284 vs 285 | 景燃 C758 保留；灯灯整块改号 C761–C763；计数按主库增量取 **287**（284+3） |
| A | `_scripts/resource-model-runtime-verify.mjs` / `-selftest.mjs` / `ui-v2/tests/resourceModelRuntime.test.js` | 冻结策略与期望计数 282→284/285 | 统一改 **287**，并在注释写清「284 = jingran 收口；+3 = 灯灯」 |
| A | `_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js` | 生成物，两侧各自重算 | **不合并文本**，按合并后 `data/` 重算（`--write` / `--admission --write`） |
| B | `_memory/WORKLOG.md` | 两 lane 都改认领表 | 保留主库全文（lane 认领行不并入），由本会话统一登记 |
| B | `_scripts/test-engine.mjs` | C 号（琳奈 lane 也占 C758/C759）+ 计数 | 琳奈整块改号 **C764/C765**；计数取最终 **289**（287+2） |
| B | 同 A 的三处计数文件 | 282→284 与主库 287 | 统一改 **289**，注释写清三段增量 |
| B | 两件生成物 | 同 A | 重算，不合并 |

生成物一律重算、未手改数字：

| 生成件 | 命令 | 结果 |
|---|---|---|
| `ui-v2/build/resourceModelPackagesData.js` | `node ui-v2/build/resourceModelPackages.js --write` | 655,331 B（C744 `--check` 守漂移） |
| `_scripts/resource-model-admission.json` | `node _scripts/resource-model-runtime-verify.mjs --admission --write` | 289 / 289 / 0，sha256 `d6609b2744e7ed734ba0fc89e694a8b531072b85da3347cf2e0a592fe4fe580b` |

---

## 3. C 号重映射

| 来源 lane | lane 内编号 | 主库编号 | 断言名 | 覆盖 |
|---|---|---|---|---|
| 灯灯 | C758 | **C761** | 灯灯强光穿射段数(读真消耗量·每25+1·≤4·W-01·反向) | 延1 真消耗 → `ddSeg`；`a32` 追加 `ddSeg-1` 段 |
| 灯灯 | C759 | **C762** | 灯灯聚光退出计数(红4/黄6·到0退出·只记账·反向) | 红灯 4 / 黄灯 6、逐次递减、侧别门 |
| 灯灯 | C760 | **C763** | 灯灯满光能替换门(可得性诊断·不吞技能·反向) | `blocked` 0↔1，未满时伤害逐位相同 |
| 琳奈 | C758 | **C764** | 琳奈绮彩巡游状态位(流光每秒±20%·退出清空·C6变奏+120·反向) | 进/出巡游、整秒补齐、上限夹取、C6 分支 |
| 琳奈 | C759 | **C765** | 琳奈蓄力转换(15溢彩→12.5%流光/0.2秒·a13=8拍·按实际扣·反向) | 蓄力节拍转换、按实扣、反向 |
| 景燃（既有） | C758 | **C758（不变）** | 景燃行途3层15秒(r1+3·重击−1并+200炁·到期清空·W-01·反向) | 主库已合入，编号保留 |

`test-engine` 项数：**753 → 758**（+3 灯灯 +2 琳奈），实测末行 `全部通过 (758 项)`；C761–C765 五条全 PASS，首行读数见 §5。

---

## 4. 灯灯数字归因（重锁 4 张 rotation 卡）

原文（`_scripts/_appfeng-cache/1504.json` skill[2]「信号闪耀」）：「每25点【光能】可使强光穿射的伤害段数加1，最多4段。」
落地：延1 的 take **之后**按**真消耗量**派生 `ddSeg = min(4, floor(removed/25))`（不读轴级输入）；轴行 `a32` 计第 1 段，`if res.ddSeg > 1` 时 `append` `ddSeg-1` 段（`split:true` 逐段记账）。

| 卡 | 旧 cum | 新 cum | Δ | 命中行 | 组成 |
|---|---:|---:|---:|---:|---|
| `rotation/灯灯@c0` | 129,531.248 | 140,536.681 | **+11,005.433** | 12→15 | 3 × 3,668.478（a32 单段） |
| `rotation/灯灯@c1` | 129,531.248 | 140,536.681 | **+11,005.433** | 12→15 | 3 × 3,668.478 |
| `rotation/灯灯@c3` | 148,513.430 | 159,518.863 | **+11,005.433** | 12→15 | 3 × 3,668.478（C2/C3 不作用 a32） |
| `rotation/灯灯@c6` | 175,421.745 | 202,403.094 | **+26,981.349** | 12→15 | 3 × 8,993.783（C5 `mu_25` 对追加段同源生效） |

- 留痕：`_scripts/baseline/manifest.json` 的 `relock.reason` + `oldValues`（4 卡 × `expect.cum` / `expect.cumRaw` / `expect.hitCount`），`history` 记录同批。
- **0 漂移**：`panel/灯灯`、`case/灯灯/{a01,a21,a41,r1,a32}`、`comp/灯灯~菲比/*`、`comp/灯灯/a01/afterA41`、`unit/灯灯/a21/*` —— 三条新资源没有乘区读者（`ddSeg` 只读给 `append.times`、`ddJgLeft` 只给自己的 −1 与守卫、`blocked` 只进账本）；`case/灯灯/a32` 是单技能隔离卡（无延1 ⇒ `ddSeg=0` ⇒ 不追加），是该段数「不凭空加」的旁证。
- 指纹轴（`migrate-fingerprint` 内置 12 行轴）：灯灯 @0/@1 **59,247.611**、@3 **67,138.136**、@6 **86,691.864**，各 15 行；全库 **4,233 → 4,245 行**（+12 = 4 链 × 3 段）。
- 同轴基准卡与指纹轴是两套口径（前者 129,531→140,537 量级），不互相代替。

---

## 5. 琳奈 0 漂移

| 事实 | 证据 |
|---|---|
| 7 条新规则只写资源账/状态位 | 动作只有 `take/gain/set/clear`；`DATA_STATES.琳奈` 里写乘区的仍是既有 `rules[1]`（`add elem = 0.55×yudiao`）与 `rules[4]`（`add vuln = 0.30×xzcai`），本批一条未碰 |
| 基准卡不进巡游 | 4 张 `琳奈@c0/c1/c3/c6` rotation 的技能序列 = `a41, e21, a61, 变1`（无 `a11/a12/a13`）⇒ `linPatrol` 恒 false ⇒ 每秒结算与蓄力转换都不触发；`变1` 在 6 链也因 `if res.linPatrol` 而不给 +120 |
| 全库数字面 | `baseline-run` **1251/1251**（权威 0 / 未核 0 / exempt 1 / 闸0 ✓ / 闸1b ✓ / 闸2 19/19）；runtime **422 轴 / 差异 0**；默认臂=显式关闭 **422 / 0** |
| 相邻批次回归 | C704 回归四角色（丽贝卡 114371.521456／爱弥斯 28918.095605／琳奈 91188.753600／莫宁 14459.290229）逐位不变；C756（G4 琳奈资源断言）仍绿 |
| 重锁 | **无**（0 卡数字变化）；未改 `_scripts/baseline/**`，未新增 `oldValues`/`reason` |

---

## 6. 资源 / 准入 / 运行时（289）

| 指标 | 主库起点 `0798eecd` | 合并后 | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0 |
| 资源条目 | 284 | **289** | **+5**（灯灯 `ddSeg`/`ddJgLeft`/`blocked` + 琳奈 `linPatrol`/`linLgLast`） |
| 准入 | 284/284/0 | **289/289/0** | +5 supported |
| 内联包 | — | **655,331 B** | 重生成（`--write`，`--check` 守漂移） |
| 冻结件 sha256 | — | `d6609b27…4fe580b` | `--admission --write` |
| adapter dry-run | — | `resources=289+7 stateWrites=373+4 sources=177 consumers=111 passives=51 anomalies=19 windows=56 axisInputs=30 unmapped=471`，**errors 0 / violations 0 / blocksB1c 0** | 只读核对，未改生产件 |
| 运行时 loader | — | **0 行改动**（两批都只用既有能力：`set` 表达式 + `removed` + `append` + `floor(t−last)` 补齐范式） | 两臂（flag 关/开）逐位一致 |

---

## 7. 指定检查（逐条实测）

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (758 项)**；C761/C762/C763/C764/C765 全 PASS；C743 53 包/289 资源 |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0/S0b/S1/S2/S3/S4/S5 **H=0**；**W=72**（S3 71 / S4 1）；结构契约通过 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422｜逐位一致 422｜差异 0｜准入 supported 289/289** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **轴 422｜默认臂=显式关闭臂逐位一致 422｜差异 0**；flag `compiled=1/effective=1` vs `compiled=1/effective=0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources=289 supported=289 blocked=0；sha256 `d6609b27…4fe580b` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| `cd ui-v2 && npm test` | 0 | **tests 452 / pass 452 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0** / passedChecks **29** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `git diff --check` | 0 | 无输出 |
| `node _scripts/resource-model-adapter.mjs --dry-run`（附加） | 0 | 角色 56 失败 0；resources=289+7；errors 0 / violations 0 / blocksB1c 0 |

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dengdeng-linna\`。

---

## 8. 九闸终验

命令：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-dengdeng-linna-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dengdeng-light.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**：4,245 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**：差异 0 / exit 0；旧档未重写 |
| baseline-run | **PASS**：1251/1251 / 闸0 ✓ / 闸2 19/19 |
| test-engine | **PASS**：758 项 / exit 0 |
| schema-check | **PASS**：H=0 / W=72 |
| audit-duplicates | **PASS**：⑥=0 / ⑦=0 |
| audit-role-branches | **PASS**：真分支 0 |
| phase-fields | **PASS**：踩点 0 |
| domtest | **PASS**：9/9 支 / 失败 0 |

汇总原文：

```text
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 113.1s
```

`test-engine@sandbox` 按派单不跑独立受限档，记入 `skipLedger=1`，**不计 PASS**；完全访问档的 `test-engine` 已实际执行 758/758。机器证据：

- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-dengdeng-linna-integration\summary.json`
- `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-dengdeng-linna-integration\metrics.json`
- 同目录九闸原始 `*.log`

---

## 9. 指纹存档

| 项 | 处置 |
|---|---|
| `_scripts/fingerprint/evcov-pre.json` | 灯灯 @0/@1/@3/@6 四段签名改到新值，并各加一条 `rebaselined`（`fpFrom`/`fpTo`/`cum`/`rows`/`why`）⇒ **86 → 90**；C672/C678 判据形状未改 |
| `_scripts/migrate-fingerprint.mjs` | 灯灯进 `DECL_ONLY`（只跑声明侧），名单注释写明事实与替代守卫（lane 口径原样带入，见 §11 待裁 1） |
| 新档 | `_scripts/fingerprint/archive/fp-archive-dengdeng-light.json`（4,245 行）；本轮 `--vs-archive` 差异 **0** |
| 旧档 | `_scripts/fingerprint/archive/fp-archive-agent-text-final.json` **原样保留**（未跟踪变更） |

---

## 10. 构建、dist 与 8787

### 10.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS（3,789.02 kB / gzip 765.14 kB）。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,789,015 B**。
- SHA-256：**`8097a68c514a0f56c758081e35d6d62843cc3993c244970bd4329e5b47bc87d7`**。
- `dist/sw.js` 的 `CACHE_VERSION`：**`8097a68c514a`**。
- 相对上一批（3,765,005 B）**+24,010 B**：来自 `data/机制-状态.js`（两角色块）与内联模型包（655,331 B，+19,687 B）增长。

### 10.2 8787 逐字节核验

8787 服务为 `ui-v2/server/serve.mjs --port 8787`，每次请求直接读取 `ui-v2/dist/index.html`；本轮 build 后两地址即时更新。

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist | 两地址互相逐字节 |
|---|---:|---:|---|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,789,015 | `8097a68c514a…bc87d7` | 是 | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,789,015 | `8097a68c514a…bc87d7` | 是 | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dengdeng-linna\8787-verification.json`（含 `identicalToDist=true`、`crossIdentical=true`、`bothEqualToDist=true`）。

---

## 11. 待裁（继承两 lane 清单，本轮不裁）

| # | 事项 | 现状 |
|---:|---|---|
| 1 | 灯灯改判 `DECL_ONLY`（放弃 on/off 等价口径，改由 `--vs-archive` + C761 反向自证承担） | 已随 lane 落库，本会话沿用；如要求保留两档对拍，需另设「有意差异」登记 |
| 2 | 灯灯「≥25 才可施放」是否做硬门 | 现按 W-01 不吞（轴行 a32 仍 1 段，`ddSeg=0` 可判） |
| 3 | 灯灯聚光计数名单（红灯侧 a14/a15/a16/z11） | 现按数据里的独立技能条目；扩族会动账本 |
| 4 | 灯灯追加段是否算协同 / 逐段独立暴击 | 现与主命中同源（非协同、`split` 逐段） |
| 5 | 琳奈 `linFlowDir` 默认 = 1（每秒回复 20% 上限） | 轴级下拉，默认回复；换 0 需 UI 口径变更 |
| 6 | 琳奈蓄力拍数与档位自洽（a11 ≤3 / a12 4~7） | 现自由填 0~8，无一致性校验 |
| 7 | 琳奈 e01 长按退出巡游 / 切换角色退出巡游 | 未接（单角色轴无事件源） |
| 8 | 琳奈 C3 预调色「流光 ≥120 每秒 +1 层」门 | 未接（接门会动数字，需单独一批 + 重锁） |

---

## 12. 工作树与提交边界

- cherry-pick：`9a5ee188`（灯灯 18 文件）、`308f6dfe`（琳奈 9 文件）。
- 本会话第三笔提交只包含：
  - `C:\002START\鸣潮伤害模拟器2\_memory\WORKLOG.md`（认领状态、完成摘要；保持在 ACTIVE-SIZE 30,720 B 以内）
  - `C:\002START\鸣潮伤害模拟器2\_work\dmg-dengdeng-linna-integration.md`（本报告）
- `ui-v2/dist/` 为构建产物，不提交；`ui-v2/node_modules` 未跟踪。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未执行 `git add -A`；未推送远程。

---

## 13. 下一批建议

1. **莫特斐·加强音层数**（1.5%/层、≤50、窗结束重置）：A 类读者，**会动数字**，需单独一批做逐行归因 + baseline 重锁（沿用灯灯本轮的「重锁 → oldValues → 指纹重录」流程）。
2. **景燃·荧惑本体召唤去重**：「重击造成伤害时召唤魑魅魍魉（每次重击仅 1 次）」需要「按技能去重」原语，与灯灯 `append` 同族但方向相反（去重 vs 追加），建议一并设计。
3. **灯灯剩余两项**：「红灯聚光期间回复的【光能】增加」无原文数值（保持不猜，等实测）；强化·前扑/后撤的替换门若要做硬门，须先定 W-01 例外。
4. **琳奈剩余两项**：C3 预调色门（会动数字，优先级最高）与 `lg` 手填入口的退役；蓄力档位一致性提示可编入 UI 校验小批。
5. **C 号分配**：本轮已用至 C765。下批若多 lane 并行，建议派单时直接预留号段（如 A: C766–C775 / B: C776–C785），避免再靠集成改号。
