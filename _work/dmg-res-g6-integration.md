# dmg-res-g6 · 组6 剩余资源批（炽霞热压弹 / 丹瑾彤华 / 夏空音律 / 清宵凝识）集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`54604bc0`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-g6`（分支 `parallel/dmg-res-g6`，起点 `ae711757`）
>
> 来源提交：`d2e74c2f`（实现 + 报告，单提交；7 文件，+594 −72）
>
> 派单（2026-12-12 09:04）：cherry-pick `d2e74c2f`，冲突停止；G6 的 `C767/C768/C769` 顺延 **C770/C771/C772**；
> `data/机制-状态.js` 按角色块合并；`resourceModelPackagesData.js` / admission / runtime verify / selftest 从**合并后数据重算**；
> WORKLOG 保留主库历史；清宵 `qing_lock`（W-27）本批不改。验收 + 构建 + 更新 8787，只提交必要 WORKLOG/报告，禁止 `git add -A`，不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | 主库起点 `54604bc0` → `d2e74c2f` cherry-pick 为 **`20ab3e5a`**（7 文件，+598 −74；6 处冲突全在生成件/计数，见 §3） |
| 合并结果 | `data/机制-状态.js` **按角色块自动合并、零冲突**：炽霞 `res {} → 热压弹`（rules 0→3）、丹瑾 rules 4→7、夏空 `res {} → 音律`（rules 1→4）；景燃/琳奈/莫特斐/清宵块逐字未动 |
| 断言改号 | 来源 `C767/C768/C769` → **`C770/C771/C772`**（主库已占 `C767` 琳奈 C3、`C768` 莫特斐 songLayers）；断言体、反向臂、正文字样**一字未改**（只改编号与注释里的批次说明） |
| 三资源 | 炽霞【热压弹 70】、丹瑾【彤华 120】、夏空【音律 3 格】全部建真池；两条「单次量原文未给」⇒ `gen:"unknown"` + 轴级输入默认 0（`chxHeatHit` / `djThGain`） |
| 清宵【凝识】 | **本批只核不改**：`data/机制-状态.js` 的 `清宵` 块 0 行改动；C571/C657/C682 全 PASS；`qing_lock`（W-27）未动 |
| 资源 / 准入 | 包 **53 → 55**（炽霞、夏空首次出包）；资源 **293 → 296 supported / 0 blocked**；冻结件 sha256 `0642a9c9…1ef2ef0`；`--check` PASS |
| 数字漂移 | **0**：1254/1254 无漂移、指纹 4,253 行差异 0、vs-archive 差异 0、425 轴 flag 关=开差异 0、默认臂=显式关闭臂差异 0 |
| 核心读数 | `test-engine` **765**；`baseline-run` **1254/1254**（权威 0 / 未核 0 / exempt 1，闸2 19/19）；`ui-v2` **456/456**；runtime **425 轴 0 差异 / 296 准入**；selftest 7/7/265 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（114.3 s）；`skipLedger 1` = 按派单未跑 `test-engine@sandbox`（跳过 ≠ 通过） |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,824,632 B**（上一批 3,808,458，+16,174 B） |
| dist SHA-256 | `9e61867a2df2a9d4a5c45bf4b8ea39cd6f5d67edf32fce30a4106ba3d1739e3b` |
| SW 版本 | `9e61867a2df2`（`dist/sw.js` 随 sha256 前 12 位重写） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,824,632 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `54604bc0` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 762 | **765** | +3 | 新增 C770/C771/C772（来源 C767–C769 顺延） |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 本批不新增/不改基准卡；三资源无乘区读者 ⇒ 0 漂移 |
| `ui-v2` 测试 | 456/456 | **456/456** | 0 | 只改 `resourceModelRuntime.test.js` 的计数与注释（293→296、53→55） |
| runtime 轴 | 425 | **425** | 0 | 与 baseline 同源；本批不新增轴卡 |
| 角色包 | 53 | **55** | +2 | 炽霞【热压弹】、夏空【音律】首次出包（丹瑾原本有包） |
| 资源条目 | 293 | **296** | +3 | 炽霞 `热压弹` / 丹瑾 `彤华` / 夏空 `音律` |
| 准入 supported | 293/293/0 | **296/296/0** | +3 | 三条资源六维全部 supported；sha256 `9e4b7fb3…` → `0642a9c9…` |
| 模型实体 | sources 187 / consumers 116 / anomalies 19 / axisInputs 50 | **192 / 120 / 21 / 52** | +5 / +4 / +2 / +2 | 炽霞 2 源（未知积攒 + C4 60）1 消耗（e11）、丹瑾 1 源 2 消耗、夏空 2 源 1 消耗；未知生成 +2、轴级输入 +2 |
| 角色规则 | 616 | **625** | +9（全库 630 → **639**，含通用 14） | 炽霞 3、丹瑾 3、夏空 3 |
| 内联包 | 669,131 B | **678,620 B** | +9,489 B | 3 条资源 + 9 条规则 + 15 条轴行/输入元数据随投影内联 |
| `dist/index.html` | 3,808,458 B | **3,824,632 B** | **+16,174 B** | 引擎内数据块（3 角色 res/rules/轴行/轴输入）+ 内联包增长；UI 源码本批未改 |
| SW 版本 | `ef71a1a16a75` | **`9e61867a2df2`** | — | 随新 dist sha256 前 12 位重写 |

---

## 2. 界面入口、输入与输出

### 2.1 入口

- **轴表「资源起始值」列**（`DATA_AXIS_FIELDS` 通用渲染）：炽霞「热压弹」（默认 70）、丹瑾「彤华」（默认 120）、夏空「音律」（默认 3）。
  填 0 = 显式从 0 起；留空 = 用声明初值。丹瑾原有的「资源」列（`DATA_AXIS_RES_COL`）继续作 C4「彤华 ≥60」的数值入口（兼容旧档），
  hint 已注明与真资源池各管一段。
- **轴级输入条**（轴表上方 `_axis`）：新增 2 个输入——「炽霞·每次积攒【热压弹】」「丹瑾·每次回复【彤华】」，默认 0。
- **行检查器 →「资源流转」**：三条资源逐行显示命中前后值/差值（炽霞 e11 每发 −1、丹瑾 z12 按实际扣、夏空 z21 清空）。
- **资源异常**：炽霞【热压弹】、丹瑾【彤华】在行检查器/轴行徽章显示「生成未知」+ `genWhy`（异常只作元数据，不改伤害）。

### 2.2 输入

| 输入 | 位置 | 取值 / 默认 | 输入后行为 |
|---|---|---|---|
| 轴行 `ryd`（热压弹） | 轴表（炽霞） | int 0–70，默认 70 | 起点池；后续 a1~a4/变1/e01 命中按 `chxHeatHit` 积攒（夹 70）、C4 起 r1 +60、e11 每发 −1 |
| 轴行 `th`（彤华） | 轴表（丹瑾） | int 0–120，默认 120 | 起点池；e01 按 `djThGain` 回复（夹 120）、z11 清空、z12 扣 120（不足按实际） |
| 轴行 `yl`（音律） | 轴表（夏空） | int 0–3，默认 3 | 起点池；a4 +1（3 链起 +2）、变1 +1（夹 3）、z21 清空 |
| 轴级 `chxHeatHit` | 轴表上方输入条 | number 0–70，默认 **0** | 每次「砰砰/堂堂登场/咻咻斗意」命中实际积攒的发数（原文未给单次量 ⇒ 不猜） |
| 轴级 `djThGain` | 轴表上方输入条 | number 0–120，默认 **0** | 每次「朱华残章」实际回复点数（原文未给单次量 ⇒ 不猜） |

### 2.3 输出

- 伤害/倍率：**本批不改任何乘区**——三条资源只进资源账本/诊断（admission `reader: na`），1254 张基准卡与 425 条轴逐位不变。
- 资源流转台账：命中行后可见「前值 → 后值（−1 / −120 / 清空）」；e11 另写 `concerto:0.5`（只进协奏能量账，不进伤害 KPI）。
- 默认起手：三个池子从「没有池子」变成「满值起手、按原文流转」；机制断言一律走 `FULL_KEYS` 从 0 起（`runFull()` 才看产品默认值）。

---

## 3. 提交映射与冲突处置

| 来源 | 主库 | 说明 |
|---|---|---|
| — | `54604bc0` | 主库起点（`dmg-jingran-yinghuo-integration` 收尾） |
| `d2e74c2f` | **`20ab3e5a`** | `feat(res-g6)`：3 角色资源块 + C770–C772 + 包/准入/计数重算（7 文件） |

### 3.1 cherry-pick 的 6 处冲突（全部是生成件/计数，零语义冲突）

| 文件 | 冲突内容 | 处置 |
|---|---|---|
| `_scripts/resource-model-admission.json` | 冻结件（来源 294 条 vs 主库 293 条） | 取主库 → `--admission --write` 按合并后数据重冻结（**296/296/0**） |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件（单行 JSON 文本） | 取主库 → `resourceModelPackages --write` 重生成（678,620 B，`--check` PASS） |
| `_scripts/resource-model-runtime-verify.mjs` | 文档/退出码/`ADMISSION_POLICY` 的 293 vs 294 | 合并为 **296**（`total/supported/blocked = 296/296/0`），并把 G6 的注释链写成「293 → 296」 |
| `_scripts/resource-model-runtime-selftest.mjs` | 文档读数与 `expectedSupported` 默认 293 vs 294 | 合并为 **296** |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 处计数（293 vs 294 / 53 vs 55） | 合并为 **296 资源 / 55 包**，准入与指纹计数同步；`dmg-linna-c3` 与 `res-g6` 两段历史并集保留 |
| `_scripts/test-engine.mjs` | ① C416 轴输入清单 ② C743/C744 的包/资源计数与注释 ③ 文件尾部新增断言块位置（两边都追加在 C766 之后） | ① 主库清单 + `chxHeatHit,djThGain`（保留 `linCombat`）② 55 包 / 296 资源 ③ 保留主库 C767（琳奈）/C768（莫特斐）块，其后接来源三个块并顺延 **C770/C771/C772**（`let c770/n770` …） |

> 派单写的是「冲突停止」。实测 6 处**都不是语义冲突**，且派单的处理口径已逐条点名这四类文件「从合并后数据重算」、
> 并给出 C 号顺延表——故按口径确定性解决，无一处需要自行取舍语义。若遇到**代码/数据语义层**冲突，仍按派单停止上报。

### 3.2 自动合并（零冲突）

- `data/机制-状态.js`：炽霞块（`res {}` → 【热压弹】+3 规则 + `initFromAxis`）、丹瑾块（`res` +3 规则）、夏空块（`res {}` → 【音律】+3 规则）
  按**角色块**落在各自位置；景燃（`oncePerAction`/荧惑窗）、琳奈（`linYd*`）、莫特斐（`加强音`/`songLayers`）、清宵（`ningshi`）块**逐字未动**。
- 行尾：`data/机制-状态.js` 保持 **CRLF**（12,655 处，未做行尾转换）；`*.mjs`/`*.js` 保持原 LF。

### 3.3 契约计数同步（随数据变动，非本批语义新增）

| 断言 | 变更 | 判据形状 |
|---|---|---|
| C179（炽霞纯声明样板） | `rules 0→3`、`res 0→1` | 仍要求「引擎内联 0 处」（`hasEngineBranch === false`）+ 6 条 chainRefs 契约全对 |
| C350（丹瑾 C2 写/撤） | `rules 4→7` | 仍按 buff id 找 C2 写规则，不靠下标 |
| C416（轴级输入清单） | 追加 `chxHeatHit,djThGain` | 顺序敏感清单；默认值必须为 0 |
| C743/C744（loader/内联包） | 53 包 293 资源 → **55 包 296 资源** | 逐条 rid 内联 + 跨进程逐字节可复现 + 七种 kind 覆盖 |
| ui `resourceModelRuntime.test.js` | 293→296、53→55 | 生产包全覆盖、指纹计数、准入读数三处同源 |

---

## 4. 机制与原值（三条资源）

原文一律 `_scripts/_appfeng-cache/<id>.json`；口径：只接**原文数值齐全**的部分；「单次量原文未给」⇒ `gen:"unknown"` + 轴级输入默认 0；W-01 不吞技能。

| 资源 | 声明 | 生成 | 消耗 | 读者 |
|---|---|---|---|---|
| 炽霞【热压弹】`1202.json` | `max 70 / init 70`（容量 60 + 固有【灼热弹匣】10，0 链即解锁）；轴行 `ryd` | `a1~a4/变1/e01` 命中按 `chxHeatHit`（原文「可积攒」未给量 ⇒ 默认 0）；C4 `r1` **+60**（`chainMin:4`，原文给数） | `e11` 每发 `min(1, res)`；另 `write:{concerto:0.5}`（skillInfo「每发热压弹回复协奏能量 0.5」）；「累计消耗 30 发 ⇒ 轰轰」按 W-01 **不建吞技能门** | **无**（不写乘区） |
| 丹瑾【彤华】`1602.json` | `max 120 / init 120`；轴行 `th` | `e01` 按 `djThGain`（原文只写「回复」⇒ 默认 0） | `z11 take all`；`z12 take min(120,res)`（W-01：不足也照打，按实际扣） | 无新增；C4「≥60 ⇒ 暴击 +15%」仍读**轴行「资源」列**（`resLayers:">=60"`，兼容旧档） |
| 夏空【音律】`1407.json` | `max 3 / init 3`；轴行 `yl` | `a4` `chain >= 3 ? 2 : 1`（C3 起额外 +1）；`变1` +1 | `z21 take all`（四拍重奏消耗所有） | **无**（「持有 3 格 ⇒ 替换」按 W-01 不建门，玩家直接排 z21） |

**为什么 0 漂移**：三条资源都不写 `add/buff/vuln/mult`，只 `gain/take/write(concerto)`；丹瑾 C4 仍走旧「资源」列；
e11 的 0.5 只进 `energyState`。⇒ baseline 1254/1254 零漂移、指纹 4,253 行差异 0、425 轴双跑差异 0。

### 4.1 清宵【凝识】核对（按派单「单独核、不改」）

| 项 | 实测 |
|---|---|
| 声明 | `res.ningshi`：`max:"chain >= 2 ? 25 : 15"`、`init:0` + `enter` 置 1、`ningshiUntil` 30 秒窗；`target.心识锁定` 两处上限同式 |
| 生成/消耗 | 进战 +1（失去意识不给）；直接伤害击败带心识锁定目标 ⇒ 层数 = 锁定层数（刷新 30s）；到期整块清、失去意识清空 |
| 本批改动 | `git diff 54604bc0 HEAD -- data/机制-状态.js` 命中 `清宵|ningshi|qing_lock` **0 行** |
| 既有断言 | C571（首击联动心识锁定）、C657（按目标记账/失去意识）、C682（down 事件/当拍清层/复活恢复/反向）**全 PASS** |
| `qing_lock` 双算（W-27） | **未改**：`data/增益-BUFFS.js` 静态条目（`team:true` 含本人，+65% deep）与逐层 `deep` 的叠加仍成立（来源实测 +50.78%）；等 Wu 拍 B/C，本批不擅自改 |

---

## 5. C 号与测试

| 项 | 说明 |
|---|---|
| 撞号 | 来源 lane 用 `C767/C768/C769`；主库同文件已存在 `C767`（琳奈 C3 时间门）、`C768`（莫特斐 songLayers）——两份 `let c767` ⇒ SyntaxError |
| 处置 | 顺延 **C770/C771/C772**（`let c770/n770` + `add("C770", …)`），断言体、反向臂、正文字样**一字未改**；注释写明改号理由 |
| 结果 | `test-engine` **765 项全部通过**；C770/C771/C772 全 PASS（正文见 §5.1） |
| 既有红（非本批引入） | `node --test _scripts/resource-model-adapter.test.mjs` 的 `B1e：可迁移包编译` 断言 `readings.characters === 55`、实际 **56**（编译器把 1 个 N/A 角色也计入 `characters`，UI 包则是 55）；`54604bc0` 上同红（上一批报告已登记），本批未动该断言（量纲归位列入 §10） |

### 5.1 C770–C772 关键判据（实测末行节选）

| 断言 | 关键读数 |
|---|---|
| **C770 炽霞·热压弹** | 声明 `[70,70] gen=unknown`／轴行 `["ryd",70,70]`／map `ryd`｜满值 70、显式 0 ⇒ 0｜生成默认 `{a1:0,e01:0,bian:0}`、填 5 ⇒ 全 5、两次 +50 夹 70｜C4 r1：0 链 0 / 4 链 60｜e11 满→69、0→0（W-01 伤害逐位同 true）｜协奏 开 10.5 / 摘 write 10（差 0.5）｜反向摘 gain ⇒ 0（还原 5）、摘 take ⇒ 70（还原 69）、摘 r1 +60 ⇒ 0（还原 60）｜逐字节还原 ✓ |
| **C771 丹瑾·彤华** | 声明 `[120,120] gen=unknown`／轴行 `["th",120,120]`｜满值 120、显式 0 ⇒ 0｜生成默认 0、填 30 ⇒ 30、五连 e01 夹 120｜z11 满→0 / 0→0；z12 满→0 / 60→0（W-01 伤害逐位同 true）｜C4 `mod=true gate=">=60" col=true`｜反向摘 e01/z11/z12 全红并还原｜逐字节还原 ✓ |
| **C772 夏空·音律** | 声明 `[3,3]`／轴行 `["yl",3,3]`｜满值 3、显式 0 ⇒ 0｜a4 +1、C3 a4 +2、变1 +1、三连 a4 夹 3｜z21 满→0 / 0→0（W-01 伤害逐位同 true）｜反向摘 a4/变1/z21 全红并还原｜逐字节还原 ✓ |

---

## 6. 资源模型（296）与准入

| 项 | 实测 |
|---|---|
| 角色包 | **55**（炽霞、夏空首次出包） |
| 资源条目 | **296 supported / 0 blocked** |
| 准入冻结件 | `_scripts/resource-model-admission.json`，sha256 `0642a9c9e737141832f514d52dc8a587813ecd59bb97b7f5ac1aa68151ef2ef0`；`--admission --check` **PASS** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **678,620 B**（53→55 包）；`--check` **PASS** |
| 模型实体 | sources 192 / consumers 120 / stateWrites 386 / passives 56 / anomalies 21 / axisInputs 52；`windows.partial` `blocksB1c` adapter errors violations 全 0；reconcile 17 检查 0 不符 |
| 运行时 | `resource-model-runtime-verify`：**轴 425 / 逐位一致 425 / 差异 0 / 准入 296**；`--default-vs-explicit-off`：**425 / 差异 0**（默认臂 `compiled=1/effective=1`、关闭臂 `1/0`）；`selftest`：**classes=7 passed=7 failed=0 axes=265**（七项改坏必红、包与结果逐字节还原） |
| 逐资源准入 | 炽霞.热压弹 supported（write supported / reader na / unknown supported）｜丹瑾.彤华 supported（unknown supported）｜夏空.音律 supported（unknown na，生成量已知） |

---

## 7. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (765 项)**；C770/C771/C772（新）PASS；C179/C350/C416/C743/C744 同步计数后 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威(verified) 漂移 0／未核(pending) 漂移 0／exempt 1；闸0 ✓、闸1b 三处逐字相等、闸1c verified 144、闸2 **19/19**；7,847 ms |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`DATA_STATES` 57；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425｜逐位一致 425｜差异 0｜准入 296/296** |
| `… --default-vs-explicit-off` | 0 | **425｜差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `… --admission --check` | 0 | **CHECK PASS**；resources=296、supported=296、blocked=0、sha256 `0642a9c9…` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、逐字节还原 |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；bytes=678620 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（23,770 ms） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0** / 检查项 **29/29** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（**639** 条 rules，含通用块 14 条） |
| `node --test _scripts/resource-model-adapter.test.mjs` | 1 | `B1e：可迁移包编译` **既有红**（`readings.characters` 56 vs 断言 55；`54604bc0` 同红）；其余用例 PASS |
| `git diff --check` | 0 | 工作树无输出 |

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-res-g6-integration\`
（`build.log`、`schema-check.log`、`lint.json`、`doc-drift.json`、`check-paths.json`、`8787-verification.json`、`verify-all-1.log`）
与 `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-res-g6-integration\*.log`（含 `summary.json` / `metrics.json`）。

---

## 8. 九闸终验

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-g6-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4,253 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 `fp-archive-dmg-jingran-yinghuo-integration.json` / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；765 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条 / exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；114.3 s |

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false`。**跳过 ≠ 通过**，本批不以完全访问档结果冒充受限档。

两轮一致：
① `verify-all-1.log` —— 实现提交 `20ab3e5a` 的干净工作树：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 114.3s`；
② `verify-all-2.log` —— 末笔文档提交后的干净工作树（最终件）：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 113.4s`，逐项结果与①相同。
生产件两轮相同（同一份代码/数据/基准/指纹）；末笔文档提交只含本报告与 `_memory/WORKLOG.md`（不参与任何闸的判定）。
③ `verify-all-3.log` —— 收尾后最终树复跑：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 114.2s`（与①②逐项相同）。

机器证据：`_work\verify\dmg-res-g6-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 765）。

---

## 9. 构建、dist 与 8787

### 9.1 构建

`cd ui-v2 && npm run build`：exit 0，**226 modules transformed**（Vite 单文件，gzip 771.25 kB）。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,824,632 B**（上一批 3,808,458 B，+16,174 B） |
| SHA-256 | `9e61867a2df2a9d4a5c45bf4b8ea39cd6f5d67edf32fce30a4106ba3d1739e3b` |
| SW `CACHE_VERSION`（`dist/sw.js`） | `9e61867a2df2` |
| 产物内含本批内容 | `热压弹` ×63、`chxHeatHit` ×9（新资源与轴级输入随 dist 出厂） |
| 构建日志 | `.jxai\tmp\dmg-res-g6-integration\build.log` |

### 9.2 8787 逐字节核验

8787 既有服务（PID 15220，托管 `ui-v2\dist`，`cache-control: no-cache`）重建后直接提供新产物；两个根地址完整 HTTP GET 并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,824,632 | `9e61867a2df2a9d4a5c45bf4b8ea39cd6f5d67edf32fce30a4106ba3d1739e3b` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,824,632 | `9e61867a2df2a9d4a5c45bf4b8ea39cd6f5d67edf32fce30a4106ba3d1739e3b` | **是** |

机器证据：`.jxai\tmp\dmg-res-g6-integration\8787-verification.json`（`crossIdentical=true`、`bothEqualToDist=true`）。

---

## 10. 提交与工作树

- 提交：**`20ab3e5a`**（cherry-pick 合并件，7 文件，+598 −74）+ 末笔 **`docs(dmg-res-g6-integration)`**（本报告 + `_memory/WORKLOG.md` 登记，2 文件 +313）。
  全部**显式路径 `git add -- <path>`**（`_work/` 为 ignore 目录，报告用 `git add -f`，与既有人工报告同例），无 `git add -A`。
- 未入库（按派单）：`ui-v2/dist/`（构建产物）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；未打包 zip；**未推送**。
- 工作树：`git status --short` 仅剩上述 4 个既有未跟踪项；tracked 全干净。
- 行尾：`data/机制-状态.js` 保持 **CRLF**；`*.mjs`/`*.js`（含 ui-v2）保持原 LF；`resource-model-admission.json` / 内联包保持单行生成格式。

---

## 11. 覆盖与鉴别力说明（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C770/C771/C772** | 声明形状（max/init/gen/轴行/map）、满值↔显式 0 成对臂、生成（含上限夹）、消耗（W-01 伤害逐位同）、协奏 0.5、C4 链门与「资源列兼容」、三处改坏必红 + 逐字节还原 | 具体伤害数额；也管不了「原文未给的单次量」到底填多少（那是玩家输入） |
| **基准卡 1254 张** | 既有 60 角色基准不回退（本批断言「0 漂移」就是它们给的证据） | 三条资源**不进**任何卡 ⇒ 池子行为只在 C770–C772 里守 |
| **指纹 4,253 行 / vs-archive** | 逐行账本与显式存档一致（差异 0） | 新增资源不在指纹轴口径（无乘区读者 ⇒ 结构性看不见，符合预期） |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启=显式关闭 | 「资源该不该从满值起」是产品默认值，双跑只证两条路径一致 |

改坏实测（本批）：摘 `gain` ⇒ 该资源不涨（C770/771/772 各自红）；摘 `take` ⇒ 消耗归零（红）；
摘 C4 的 `r1 +60` ⇒ 4 链无 +60（红）；摘 e11 的 `write` ⇒ 协奏恰少 0.5（红）；三处还原后逐字节复绿。

---

## 12. 待裁与下一批建议

### 12.1 待裁 / 本批未接（延续来源登记）

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 炽霞【加麻加辣】层数 + 每层攻击 +1% + C5 满层 +30% | **未接**（有攻击区读者、会动数字）→ 单开小批，需 baseline 归因与重锁 |
| 2 | 炽霞「累计消耗 30 发 ⇒ 轰轰」/「消耗完毕退出咔咔压制」 | 按 W-01 **不建门**（只作诊断） |
| 3 | 丹瑾 C4「效果延续至重击·纷落结束」 | 未建模；C4 仍只覆盖 z11/z12，会动 4+ 链 z21/z22，先裁 |
| 4 | 丹瑾 C4 真池读者（仍读轴行「资源」列） | 与 W-15 同族迁移时统一（需重锁） |
| 5 | 清宵【琴心】/【剑韵】/【心剑意】未知生成 + 【天心空明】效率 | 单开「清宵三资源生成」批；`心剑意 init:0` 与 W-28 一并裁 |
| 6 | 清宵 `qing_lock` 双算（W-27） | **本批只核不改**；等 Wu 拍 B/C（C 需引擎「静态只对队友」判据） |
| 7 | 夏空【音律独奏】合奏音影 | 无载体，登记；+24% 常驻已按用户拍的口径 |
| 8 | 炽霞 e11「每发扣 1 发」的原文口径 | 原文只写「持续消耗」；若实机是连发，只需改 `take` 系数 |
| 9 | `resource-model-adapter.test.mjs` 的 `B1e` 既有红 | 断言 55、实际 56（N/A 角色计入 `readings.characters`）→ 量纲归位（角色包 / N/A / 通用包分开写）单开小批 |

### 12.2 下一批建议

1. **`append` 不吃 `beforeHit`**（上一批 §14.1-2，9 角色受影响）仍是最大口径缺口，优先立项。
2. **清宵三资源生成（琴心/剑韵/心剑意）** 与 W-28 一起裁，本批已把清宵凝识核对干净、可直接接着做。
3. **炽霞【加麻加辣】**单开小批（有攻击区读者，需基准归因与重锁）。
4. **`B1e` 计数量纲归位**：把「角色包（含 N/A）/ 通用包 / 总数」三个量纲分开写，避免每次新增角色都被 +1 打红。
5. **受限档补验**：本批按派单未跑 `test-engine@sandbox`；若下一批走完整发布档，安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件 SHA-256。
