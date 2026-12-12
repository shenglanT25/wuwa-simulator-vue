# dmg-res-g5 · 高影响五角色资源批（露帕狼焰/狼魂 · 露西传输协议/根权限 · 心霆霓 · 吟霖审判值/审判之雷 · 尤诺灵性）集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`24b04115`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-g5`（分支 `parallel/dmg-res-g5`，起点 `45b80eac`）
>
> 来源提交：`22cdaf2c`（实现 + 来源报告，单提交；12 文件，+1793 −1279）
>
> 派单（2026-12-12 09:22）：cherry-pick `22cdaf2c`，冲突停止；G5 `C767–C771` 顺延 **C773–C777**；
> `data/机制-状态.js` 按角色块合并；`resourceModelPackagesData.js` / admission / runtime verify / selftest 从**合并后数据重算**；
> WORKLOG 保留主库历史；心 `chilingExpire` 只改效应账 0→3409.061（cum 不变），按来源重锁保留。
> 验收 + 构建 + 更新 8787，只提交必要 WORKLOG/报告，禁止 `git add -A`，不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | 主库起点 `24b04115` → `22cdaf2c` cherry-pick 为 **`e75e82fc`**（12 文件，+1797 −833）；随后 `21261ca1`（测试计数量纲同步 16→17） |
| 合并结果 | `data/机制-状态.js` **按角色块自动合并、零冲突**：露帕 rules 6→14、露西 6→12、心 25→30、吟霖 2→8、尤诺 7→13；景燃/琳奈/莫特斐/清宵/炽霞/丹瑾/夏空块逐字未动 |
| 断言改号 | 来源 `C767/C768/C769/C770/C771` → **`C773/C774/C775/C776/C777`**（主库已占 C767 琳奈 C3、C768 莫特斐 songLayers、C770–C772 组6 三资源）；断言体、反向臂、正文字样**一字未改** |
| 13 条资源 | 露帕【狼焰 100】/【狼魂 2】/`soulUntil`、露西【传输协议 100】/【根权限 100】/`tpBonus`、心【霆霓 10】/`xxUntil`、吟霖【审判值 100】/`ylBind`/`punishUntil`/`punishNext`、尤诺【灵性 100】 |
| 31 条规则 | 露帕 +8、露西 +6、心 +5、吟霖 +6、尤诺 +6；7 个轴行字段 + 6 个轴级输入（未知量默认 0） |
| 资源 / 准入 | 包 **55 不变**；资源 **296 → 309 supported / 0 blocked**；冻结件 sha256 `7e7c18ed…92c219`；`--check` PASS |
| 心效应账 | `rotation/心@c0.chilingExpire` 整轴效应伤害 **0 → 3,409.061**（t=50 疾霆补到 10 层后的一跳）；**cum 不变（57380）**；`manifest.relock.oldValues` 记 `expect.effTotal 0 → 3409.061`，history 保留主库 10 条 |
| 数字漂移 | **0**：baseline **1254/1254**、指纹 4,253 行差异 0、vs-archive 差异 0、425 轴 flag 关=开差异 0、默认臂=显式关闭臂差异 0 |
| 核心读数 | `test-engine` **770**；`baseline-run` **1254/1254**（闸0 ✓、闸2 19/19）；`ui-v2` **456/456**；runtime **425 轴 0 差异 / 309 准入**；selftest 7/7/265；schema H=0/W=72 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（116.3 s）；`skipLedger 1` = 按派单未跑 `test-engine@sandbox`（跳过 ≠ 通过） |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,877,697 B**（上一批 3,824,632，**+53,065 B**） |
| dist SHA-256 | `d2f5ee849d8f9550ecd5340e5af5971001ecda0bad358d96a6ce1a211ae20b12` |
| SW 版本 | `d2f5ee849d8f`（`dist/sw.js` 随 sha256 前 12 位重写） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,877,697 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `24b04115` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 765 | **770** | +5 | 新增 C773–C777（来源 C767–C771 顺延） |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 不新增卡；唯一数字变化是 1 张卡的效果账，已按来源重锁 |
| `ui-v2` 测试 | 456/456 | **456/456** | 0 | 只改 `resourceModelRuntime.test.js` 的计数与注释（296→309） |
| runtime 轴 | 425 | **425** | 0 | 与 baseline 同源；不新增轴卡 |
| 角色包 | 55 | **55** | 0 | 五人原本都已出包 |
| 资源条目 | 296 | **309** | **+13** | 露帕 3 / 露西 3 / 心 2 / 吟霖 4 / 尤诺 1 |
| 准入 supported | 296/296/0 | **309/309/0** | +13 | 六维全部 supported；sha256 `0642a9c9…` → `7e7c18ed…` |
| 模型实体 | sources 192 / consumers 120 / writes 386 / anomalies 21 / windows 57 | **205 / 127 / 390 / 26 / 60** | +13 / +7 / +4 / +5 / +3 | 13 源、4 窗（`soulUntil`/`xxUntil`/`punishUntil`/`punishNext` 记 form 戳）+ 消耗侧 |
| 角色规则（phase-fields 口径） | 639（含通用 14） | **670**（含通用 14） | +31 | 露帕 8、露西 6、心 5、吟霖 6、尤诺 6 |
| 轴级输入 | 53 | **59** | +6 | `lpHitFlame`/`lxTpHit`/`lxRqHit`/`ylJdGain`/`ynLxHit`/`ynLxUse`（默认 0） |
| 内联包 | 678,620 B | **713,876 B** | +35,256 B | 13 资源 + 31 规则 + 7 轴行 + 6 轴级输入随投影内联 |
| `dist/index.html` | 3,824,632 B | **3,877,697 B** | **+53,065 B** | 引擎内数据块与内联包同步增长；UI 源码本批未改 |
| SW 版本 | `9e61867a2df2` | **`d2f5ee849d8f`** | — | 随新 dist sha256 前 12 位重写 |

---

## 2. 界面入口、输入与输出

### 2.1 入口

- **轴表「资源起始值」列**（`DATA_AXIS_FIELDS` 通用渲染）：露帕「狼焰」(默认 100)、「狼魂」(2)；露西「传输协议」(100)、「根权限」(100)；
  心「霆霓」(10，仅电磁模态)；吟霖「审判值」(100)；尤诺「灵性」(100)。填 0 = 显式从 0 起，留空 = 声明初值。
- **轴级输入条**（轴表上方 `_axis`）：新增 6 个输入——露帕·常态攻击回狼焰、露西·传输协议/根权限每次获得、吟霖·审判值每次回复、尤诺·月环获得/月弓消耗，默认 0。
- **行检查器 →「资源流转」**：13 条资源逐行显示命中前后值/差值；`soulUntil`/`xxUntil`/`punishUntil` 显示时刻（−1/−99 = 窗关闭）。
- **资源异常**：露帕狼焰、露西传输协议/根权限、吟霖审判值、尤诺灵性显示「生成未知」+ `genWhy`；霆霓是**已知**生成，不标异常。
- **审判之雷取证**：账本 `hits[]` 的 `chainHit.tag = "吟霖·审判之雷"`（`by:"owner"` ⇒ `chr` 恒为吟霖）。

### 2.2 输入

| 输入 | 位置 | 取值 / 默认 | 输入后行为 |
|---|---|---|---|
| 轴行 `lpFl` / `lpSoul` | 轴表（露帕） | 0–100 / 0–2，默认 100 / 2 | 起点池；e01/e11 +15、r01 +100、C6 e11 +100（20 s ICD）、狼魂到期 50/点返还、z11/z21/空11 −50 +1 狼魂并刷新 10 s 窗 |
| 轴行 `lxTp` / `lxRq` | 轴表（露西） | 0–100，默认 100 | 起点池；命中按 `lxTpHit`/`lxRqHit` 获得；变奏后下一次 e11 +20；r01/r11 清空传输协议、z21 消耗全部根权限 |
| 轴行 `tn` | 轴表（心，仅电磁） | 0–10，默认 10 | 起点池；队友附加电磁效应每层 +1（心相心生期间不给）；满 10 且目标归零 ⇒ 疾霆补到上限 |
| 轴行 `ylJd` | 轴表（吟霖） | 0–100，默认 100 | 起点池；命中按 `ylJdGain` 回复、C2 起 e21 再 +5；e31 消耗全部并建 18 s 惩罚印记 |
| 轴行 `ynLx` | 轴表（尤诺） | 0–100，默认 100 | 起点池；变奏 +40、解放 +60、告终/未终 +25、C6 e4 +100；月弓三技按 `ynLxUse` 扣 |
| 轴级 6 输入 | 轴表上方输入条 | number，默认 **0** | 「单次量原文未给」一律不猜：填了才按填的算（夹各自上限） |

### 2.3 输出

- 伤害/倍率：唯一会动数字的两条机制是**吟霖·审判之雷**（A 类追加段，入口锁在「千面魅影打带缚罪标记的目标」，基线 0 张卡命中）与**心·疾霆**（A 类，入口锁在「心相心生开着 + 目标电磁效应为 0 + 霆霓满 10」，基线只有 `心@c0.chilingExpire` 命中）。
- 资源流转台账 / 异常视图 / 账本标签如上；其余 12 条资源**无乘区读者**，只进资源账。
- 默认起手：五个池子从「没有池子」变成「满值起手、按原文流转」；机制断言一律走 `FULL_KEYS` 从 0 起（`runFull()` 才看产品默认值）。

---

## 3. 提交映射与冲突处置

| 来源 | 主库 | 说明 |
|---|---|---|
| — | `24b04115` | 主库起点（`dmg-res-g6-integration` 收尾） |
| `22cdaf2c` | **`e75e82fc`** | `feat(res-g5)`：五角色资源块 + C773–C777 + 包/准入/基线重锁（12 文件） |
| — | **`21261ca1`** | `chore(test)`：`B1d→B1e` 窗口计数 16→17（露帕 `soulUntil`） |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 登记 |

### 3.1 cherry-pick 的 9 处冲突（全部是生成件/计数/戳记，零语义冲突）

| 文件 | 冲突内容 | 处置 |
|---|---|---|
| `_scripts/resource-model-admission.json` | 冻结件（来源 304 条 vs 主库 296 条） | 取主库 → `--admission --write` 按合并后数据重冻结（**309/309/0**） |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件（单行 JSON 文本） | 取主库 → `resourceModelPackages --write` 重生成（713,876 B，`--check` PASS） |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` 与文档读数的 296 vs 304 | 合并为 **309**，注释链写成「293 → 296 → 309」 |
| `_scripts/resource-model-runtime-selftest.mjs` | 文档读数与 `expectedSupported` 默认 296 vs 304 | 合并为 **309** |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 处计数（296 vs 304 / 注释链） | 合并为 **309 资源 / 56 角色**，历史链并集保留 |
| `_scripts/test-engine.mjs` | ① `FULL_KEYS` ② C416 轴输入清单 ③ C743/C744 的包/资源计数 ④ 文件尾部新增断言块位置 | ① 并集（露帕/露西/心/吟霖/尤诺，去重复键）② 主库清单 + 6 个新键（插在 `mtNuExtra` 后）③ 55 包 / **309** 资源 ④ 保留主库 C767/C768/C770–C772，其后接来源五块并顺延 **C773–C777** |
| `_scripts/baseline/cards/心.json` | 仅 `generatedAt` / `git` 戳记 | 由 `baseline-gen --chars=心` 重生成接管（数字字段无差异） |
| `_scripts/baseline/manifest.json` | relock 历史与计数 | 由重锁接管：top-level = 本批 reason + 1 条 oldValues，`history` 保留主库 10 条（其中 jingran-yinghuo 6 条 oldValues 不再重复存两份） |
| `_scripts/baseline/report/manual-checklist.md` | 生成戳记 | 由 `baseline-run` 重生成（1254 条 / verified 144） |

> 派单写的是「冲突停止」。实测 9 处**都不是语义冲突**，且派单的处理口径已逐条点名这四类文件「从合并后数据重算」、并给出 C 号顺延表
> —— 故按口径确定性解决，无一处需要自行取舍语义。若遇到**代码/数据语义层**冲突，仍按派单停止上报。

### 3.2 自动合并（零冲突）

- `data/机制-状态.js`：五个角色块按位置并入（共 19 个 hunk，纯新增 + 少量单行改 `res`/`DATA_APPROX`/`DATA_AXIS_RES_COL` 条目），
  其余角色块（景燃 `oncePerAction`、琳奈 `linYd*`/`linCombat`、莫特斐 `加强音`、清宵 `ningshi`、炽霞/丹瑾/夏空三条资源）**逐字未动**。
- 行尾：`data/机制-状态.js` 保持 **CRLF**（13,156 处 CRLF / 0 bare LF / 1,211,758 B）；`*.mjs`/`*.js`（含 ui-v2）保持原 LF。

### 3.3 契约计数同步（随数据变动，非本批语义新增）

| 断言 | 变更 | 判据形状 |
|---|---|---|
| C416（轴级输入清单） | 追加 `lpHitFlame,lxTpHit,lxRqHit,ylJdGain,ynLxHit,ynLxUse`（插在 `mtNuExtra` 后） | 顺序敏感清单；默认值必须全 0（成对臂 `o.defs.* === 0`） |
| C743/C744（loader/内联包） | 55 包 296 资源 → **55 包 309 资源** | 逐条 rid 内联 + 跨进程逐字节可复现 + 七种 kind 覆盖 |
| ui `resourceModelRuntime.test.js` | 296→309、指纹/准入/包数三处同源 | 生产包全覆盖 + 准入读数 |
| `resource-model-adapter.test.mjs` | `B1d→B1e` 的「init 0 归一 −99」窗口 **16 → 17** | 判据不变（仍要求全部归一 −99）；新增第 17 条 = 露帕.soulUntil |

---

## 4. 机制与原值（13 条资源）

原文一律 `_scripts/_appfeng-cache/<id>.json`；口径：只接**原文数值齐全**的部分；「单次量原文未给」⇒ `gen:"unknown"` + 轴级输入默认 0；W-01 不吞技能。

| 角色 | 资源 | 声明 | 生成 | 消耗 / 窗 | 读者 |
|---|---|---|---|---|---|
| 露帕 `1207` | 【狼焰 100】/【狼魂 2】/`soulUntil` | 100/100/unknown、2/2、0 | e01/e11 **+15**、r01 **+100**、C6 e11 **+100（20 s ICD）**、狼魂到期 **+50/点**、常态攻击 +`lpHitFlame`(0) | z11/z21/空11 −`min(50,res)` +1 狼魂 +10 s 窗；e31 清空狼焰；e21/e22 清空狼魂 | **无**（B 类门槛 50 / 2；W-01 不建吞技能门） |
| 露西 `1511` | 【传输协议 100】/【根权限 100】/`tpBonus` | 100/100/unknown ×2、0 | 命中 +`lxTpHit`/`lxRqHit`(0)；变奏后下一次 e11 **+20**（一次性） | r01/r11 清空传输协议；z21 消耗全部根权限 | 无（B 类门槛 100） |
| 心 `1311` | 【霆霓 10】/`xxUntil` | `max 10` / `init (mode==='电磁')?10:0` / `onlyMode 电磁`；`xxUntil` init −1 | 队友（`evChr !== self`）附加电磁效应 **每层 +1**（不在心相心生期间） | 转相 ⇒ `xxUntil = t+45`；r01 ⇒ −1；满 10 + 目标归零 ⇒ **疾霆**补到上限（`afterEffects` 档） | **A 类**：疾霆把目标补到 10 层（`target.add 16` 由引擎按 `effectMaxStacks` 夹） |
| 吟霖 `1302` | 【审判值 100】/`ylBind`/`punishUntil`/`punishNext` | 100/100/unknown | 变1/a1~a4/e01/e11/e21 +`ylJdGain`(0)；C2 起 e21 再 +5 | e31 消耗全部；带缚罪标记 ⇒ 印记 18 s（`punishNext` 1 秒记账） | **A 类**：审判之雷 `append e41 by owner`，`code!=='e41'` + 1 秒 1 次（W-30 全目标合计）；C4 的 20% 攻击走 `yl_c4_atk_auto`（下一击） |
| 尤诺 `1410` | 【灵性 100】 | 100/100/unknown | 变奏 **+40**、解放 **+60**、告终/未终 **+25**、C6 e4 **+100**、月环 +`ynLxHit`(0) | a11~a13/r31/s11 −`min(res, ynLxUse)`(0) | A 类但**每点换算原文未给** ⇒ 不编；强化倍率走 a21/a22/a23/s21/e3 行 |

**为什么只有 1 张卡变**：露帕/露西/尤诺的 11 条资源只 `gain/take/clear/set`（无乘区读者）；吟霖审判之雷入口锁在 e31+缚罪（基线 8 张吟霖卡都没有 e31）；
心的疾霆只在「心相心生开着 + 目标电磁效应为 0 + 霆霓满 10」时触发——基线只有 `心@c0.chilingExpire` 命中（t=20 / t=44 两次疾霆把目标补到 10 层，t=50 一跳 **3,409.061**）。

### 4.1 心 chilingExpire 重锁（唯一数字变化）

| 项 | 值 |
|---|---|
| 卡 | `rotation/心@c0.chilingExpire`（pending，机器生成不升 verified） |
| 变化 | `expect.effTotal` **0 → 3409.061** |
| 不变 | `expect.cum` 57380、`hitCount` 11、逐行直伤 |
| 留痕 | `manifest.relock.reason`（本批）+ `oldValues[0].changes = [{path:"expect.effTotal", from:0, to:3409.061}]`；`history` 10 条（含 jingran-yinghuo / linna-c3 / mofei-layers …） |
| 重锁命令 | `node _scripts\baseline-gen.mjs --chars=心 --reason="…"`（先按 `24b04115` 还原该卡，使 `from→to` 被真正记到） |

---

## 5. C 号与测试

| 项 | 说明 |
|---|---|
| 撞号 | 来源 lane 用 `C767–C771`；主库已占 `C767`（琳奈 C3）、`C768`（莫特斐 songLayers）、`C770/C771/C772`（组6 炽霞/丹瑾/夏空）——两份 `let c767` ⇒ SyntaxError |
| 处置 | 顺延 **C773–C777**（`let c773/n773` …），断言体、反向臂、正文字样**一字未改**；表头注释写明改号理由 |
| 结果 | `test-engine` **770 项全部通过**；C773–C777 全 PASS（C767/C768/C770–C772 保持通过） |

### 5.1 C773–C777 关键判据（实测末行节选）

| 断言 | 关键读数 |
|---|---|
| **C773 露帕·狼焰/狼魂** | 声明 `[100,100,"unknown"]` / `[2,2]`、轴行 `["lpFl",100,100]`/`["lpSoul",2,2]`；满值 `{fl:100,soul:2,until:0}` / 显式 0 `{0,0}`；生成 e01/e11 15/15、r01 100、未知量 0→7=7；狼咬 −50/+1 狼魂/窗 11；到期返还 → 100/0；破敌 0、狼舞狼魂 0；W-01 伤害逐位同 ✓；反向摘 take ⇒ 100（还原 50）、摘返还 ⇒ 50（还原 100）、摘 +15 ⇒ 0（还原 15）；逐字节还原 ✓ |
| **C774 露西·传输协议/根权限** | 两条 `[100,100,"unknown"]`；未知量 0/0 → 填 7/9；变奏后下一次 e11 +20（第二次回起点）；r01/r11 清空 0；双线程消耗全部；W-01 逐位同 ✓；反向摘 take ⇒ 100、摘 clear ⇒ 100、摘 +20 ⇒ 0（全部还原）；逐字节还原 ✓ |
| **C775 心·霆霓/心相心生** | 霆霓 `[10,"(mode === '电磁') ? 10 : 0","电磁"]`、`xxUntil` init −1、轴行 `["tn",10,10]`；满值 电磁 10 / 同奏 0 / 显式 0；窗 转相开 46、r01 关 −1；生成 队友 5 层 ⇒ 5、心相心生期间 ⇒ 0、心自己附加 ⇒ 0；疾霆 满层 ⇒ 10 层、霆霓 0 ⇒ 1 层；反向摘 target ⇒ 0、摘生成 ⇒ 0、摘开窗 ⇒ −1（全部还原）；逐字节还原 ✓ |
| **C776 吟霖·审判值/惩罚印记/审判之雷** | 审判值 `[100,100,"unknown"]`；缚罪 a1 true / e01 false；e31 后审判值 0、印记到 20、缚罪被替换 true；未知量填 8 ⇒ 8、C2 e21 ⇒ 5；审判之雷 **2 次**（t=3 / 4.1，1 秒内第二击被挡）、归属 `["吟霖","吟霖"]`；无缚罪 ⇒ 无印记无雷；C4 buff 下一击在位、0 链不给；W-01 逐位同 ✓；反向摘印记/append/缚罪全红并还原；逐字节还原 ✓ |
| **C777 尤诺·灵性** | 灵性 `[100,100,"unknown"]`、轴行 `["ynLx",100,100]`；生成 变奏 40 / 解放 60 / 告终 25 / 未终 25 / C6 e4 100（0 链 0）、月环 0→7；月弓三技消耗 30 ⇒ 70/70/70、不填 100；W-01 逐月弓伤害逐位同 ✓；反向摘变奏 gain ⇒ 0（还原 40）、摘 take ⇒ 100（还原 70）；逐字节还原 ✓ |

> `git diff --check`：exit 0（plain 与 `-c core.whitespace=cr-at-eol` 均为 0）；`data/机制-状态.js` 未做任何行尾转换。

---

## 6. 资源模型（309）与准入

| 项 | 实测 |
|---|---|
| 角色包 | **55**（本批五人都已有包，包数不变） |
| 资源条目 | **309 supported / 0 blocked** |
| 准入冻结件 | `_scripts/resource-model-admission.json`，sha256 `7e7c18edf30294657c248755841a2ae425a0265c7f1d8359f00c27a40d92c219`；`--admission --check` **PASS** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **713,876 B**；`--check` **PASS**（`--write` 幂等） |
| 模型实体（adapter dry-run） | characters 56（含 1 N/A）/ generics 7 / resources 309 / sources 205 / consumers 127 / passives 53 / anomalies 26 / windows 59（+通用 1 = 60）/ stateWrites 390 / axisInputs 39；`blocksB1c 0`、errors 0、violations 0、reconcile 17 检查 0 不符 |
| 运行时 | `resource-model-runtime-verify`：**轴 425 / 逐位一致 425 / 差异 0 / 准入 309/309**；`--default-vs-explicit-off`：**425 / 差异 0**（默认臂 `compiled=1/effective=1`、关闭臂 `1/0`）；`selftest`：**classes=7 passed=7 failed=0 axes=265** |
| 逐资源准入 | 13 条全部 supported（kind/写口/读者/unknown/target/window 六维）；12 条 `reader: na`（无乘区读者），霆霓/审判值 `reader: A` 且已由 C775/C776 守 |

---

## 7. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (770 项)**；C773–C777（新）PASS；C416/C743/C744 同步计数后 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威 0 / 未核 0 / exempt 1；闸0 ✓（60 角色卡 / **429 轴卡**（输出轴 425 + 预设 4） / 单技能 295 / 对比 181 / 注入 288）；闸1b 三处逐字相等；闸1c verified 144；闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`DATA_STATES` 57；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425｜逐位一致 425｜差异 0｜准入 309/309** |
| `… --default-vs-explicit-off` | 0 | **425｜差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `… --admission --check` | 0 | **CHECK PASS**；resources=309、supported=309、blocked=0、sha256 `7e7c18ed…` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、逐字节还原 |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；bytes=713876 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（24,057 ms） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0**；29 项检查全 pass（ACTIVE-SIZE-TOTAL 38,462/61,440 B） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（**670** 条 rules，含通用块 14 条） |
| `node _scripts/resource-model-adapter.mjs --dry-run --json` | 0 | errors 0 / violations 0 / blocksB1c 0 / failed false；reconcile 17 检查 0 不符；resources 309 |
| `node --test _scripts/resource-model-adapter.test.mjs` | 1 | **36/38 pass**；2 处**既有红**（见 §7.1） |
| `git diff --check` | 0 | 工作树无输出（CRLF 文件用 `-c core.whitespace=cr-at-eol` 同样 exit 0） |

### 7.1 既有红（非本批引入，已在 `24b04115` 隔离导出复核）

| 用例 | 现象 | 起源 |
|---|---|---|
| `v2 ManualFieldDef：两个「资源列无同名资源」进手工列（丹瑾/爱弥斯）` | 期望 `['丹瑾.resCol','爱弥斯.resCol']`，实际 `['爱弥斯.resCol']` | `dmg-res-g6` 给丹瑾接真【彤华】后，丹瑾「资源」列不再是「无同名资源」的手工列 |
| `B1e：可迁移包编译`（`readings.characters`） | 断言 55、实际 **56** | 编译器把 1 个 N/A 角色计入 `characters`；量纲问题（角色包 55 / N/A 1） |

两者在 `24b04115` 的隔离导出树（`git archive` → `.jxai/tmp/dmg-res-g5-integration/pre-tree`）上**同样红**；本批按派单未动这两处，已登记下一批。
本批唯一新增的 `B1d→B1e` 计数红（16→17）已按计数量纲同步（`21261ca1`），判据未放宽。

---

## 8. 九闸终验

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-res-g5-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4,253 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 `fp-archive-dmg-jingran-yinghuo-integration.json` / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；770 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条（670 rules）/ exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；116.3 s |

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false`。**跳过 ≠ 通过**，本批不以完全访问档结果冒充受限档。

两轮一致：
① `_work\verify\dmg-res-g5-integration\` —— 实现提交 `e75e82fc` + 计数同步 `21261ca1` 的干净树：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 116.3s`；
② `_work\verify\dmg-res-g5-integration-final\` —— 末笔文档提交后的干净树（**最终件**）：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 115.4s`，逐项结果与①相同。
生产件两轮相同（同一份代码/数据/基准/指纹）；末笔文档提交只含本报告与 `_memory/WORKLOG.md`（不参与任何闸的判定）。

机器证据：`_work\verify\dmg-res-g5-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 770）与
`_work\verify\dmg-res-g5-integration-final\summary.json`、`metrics.json`。

---

## 9. 构建、dist 与 8787

### 9.1 构建

`cd ui-v2 && npm run build`：exit 0，**226 modules transformed**（Vite 单文件，gzip 779.72 kB）。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,877,697 B**（上一批 3,824,632 B，+53,065 B） |
| SHA-256 | `d2f5ee849d8f9550ecd5340e5af5971001ecda0bad358d96a6ce1a211ae20b12` |
| SW `CACHE_VERSION`（`dist/sw.js`） | `d2f5ee849d8f` |
| 产物内含本批内容 | `狼焰` ×132、`狼魂` ×82、`soulUntil` ×12、`传输协议` ×49、`根权限` ×39、`tpBonus` ×19、`霆霓` ×17、`xxUntil` ×16、`审判值` ×50、`ylBind` ×16、`punishUntil` ×10、`punishNext` ×13、`灵性` ×55、六个轴级输入各 5–8 处 |

### 9.2 8787 逐字节核验

8787 既有服务（PID 15220，托管 `ui-v2\dist`，`cache-control: no-cache`）重建后直接提供新产物；两个根地址完整 HTTP GET 并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,877,697 | `d2f5ee849d8f9550ecd5340e5af5971001ecda0bad358d96a6ce1a211ae20b12` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,877,697 | `d2f5ee849d8f9550ecd5340e5af5971001ecda0bad358d96a6ce1a211ae20b12` | **是** |

机器证据：`.jxai\tmp\dmg-res-g5-integration\8787-verification.json`（`crossIdentical` 等价字段 `bothEqualToDist=true`、两地址 sha 与 dist 相同）。

---

## 10. 提交与工作树

- 提交：**`e75e82fc`**（cherry-pick 合并件，12 文件，+1797 −833，含来源报告 `_work/dmg-res-g5.md`）+ **`21261ca1`**（测试计数 16→17，1 文件）+
  末笔 **`docs(dmg-res-g5-integration)`**（本报告 + `_memory/WORKLOG.md`）。
  全部**显式路径 `git add -- <path>`**（`_work/` 为 ignore 目录，cherry-pick 自带的报告与末笔报告用 `git add -f`，与既有报告同例），无 `git add -A`。
- 未入库（按派单）：`ui-v2/dist/`（构建产物）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；未打包 zip；**未推送**。
- 工作树：`git status --short` 仅剩上述 4 个既有未跟踪项；tracked 全干净。
- 行尾：`data/机制-状态.js` 保持 **CRLF**；`*.mjs`/`*.js`（含 ui-v2）保持原 LF；`resource-model-admission.json` / 内联包保持单行生成格式。

---

## 11. 覆盖与鉴别力说明（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C773–C777** | 声明形状（max/init/gen/onlyMode/轴行/map）、满值↔显式 0 成对臂、六条未知量输入（默认 0 / 填了才涨）、消耗与清空（W-01 伤害逐位同）、到期返还（+50/点）、变奏 +20 一次性、心相心生窗与疾霆两支、缚罪→印记→审判之雷（1 秒 1 次、`by owner`）、C4 攻击 buff 落下一击、C6/C2 链门、三处改坏必红 + 逐字节还原 | 具体伤害数额；「原文未给的单次量」到底填多少（玩家输入）；`append` 是否吃 `beforeHit`（上一批遗留缺口） |
| **基准卡 1254 张** | 既有 60 角色基准不回退；唯一数字变化（心 chilingExpire 效果账）按 oldValues 留痕重锁 | 13 条资源不进任何卡（12 条无乘区读者 + 审判之雷入口在基线上不可达）⇒ 池子行为只在 C773–C777 里守 |
| **指纹 4,253 行 / vs-archive** | 逐行账本与显式存档一致（差异 0） | 效果账只在 `effTotal` 层参与该卡比较；新增资源不在指纹轴口径 |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启=显式关闭 | 「资源该不该从满值起」是产品默认值，双跑只证两条路径一致 |

改坏实测（本批）：摘 `take` ⇒ 该资源不扣（C773/C774/C776 各自红）；摘 `gain` ⇒ 不涨（红）；摘到期返还 ⇒ 50（红）；摘疾霆 `target` ⇒ 目标 0 层（红）；摘心相心生开窗 ⇒ `xxUntil −1`（红）；摘印记 ⇒ 雷 0（红）；摘 `append` ⇒ 雷 0（红）；摘缚罪 ⇒ false（红）；摘变奏 gain ⇒ 0（红）；全部还原后逐字节复绿。

---

## 12. 待裁与下一批建议

### 12.1 待裁 / 本批未接（延续来源 §8）

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 露西【算法压缩】8 秒窗的 65% 衍射加成 | **未接**（A 类，会动数字）→ 单开小批 + 重锁 |
| 2 | 露西【非正式握手】每秒持续获得传输协议 | 未接（每秒量原文未给 + 缺「在场/压缩态」状态位）→ 与尤诺 0.5 秒近似同族 |
| 3 | 露帕【赛点沸腾 12 秒窗】/【追杀】、`r21` 不清追猎与荣光 | 未接（C 类）→ 单开小批（`e31` 开、`e22` 关、`r21` 消费） |
| 4 | 心「疾霆期间上限增加再补」「目标离开范围/退出心相心生移除」 | 未接（缺 effectCap 变化事件与距离输入）；当前按「目标侧解释、不清霆霓」→ 交 Wu 裁定 |
| 5 | 心相心生「进入时重置照世相」 | 未接（照世相形态位未建模）→ 与「借相·应世/照世」同批 |
| 6 | 吟霖缚罪标记「离场消失」/ 审判之雷多目标形态 | 未建模离场事件；多目标按 W-30「全目标合计 1 次/秒」 |
| 7 | 尤诺月相流转 15 秒窗 / 弦月·新月两态 / 灵性每点换算 / 满月领域 25 vs 30 秒 | 未接（形态位）；换算参数原文未给 → 交 Wu 给换算或实机读数 |
| 8 | 心 `txy` 是否补 `chainMin:1` | **未改**（数据里有逐字依据说明 0 链 35%/层是本体条款）→ 按该注释口径收口总账（文档层） |
| 9 | 露帕到期返还与 `r01` 同一事件的次序 | 0 伤害影响；若要求严格按时间先后，需在 `preAny` 加前置规则 |

### 12.2 下一批建议

1. **`append` 不吃 `beforeHit`**（组6 报告 §14.1-2，9 角色受影响）仍是最大口径缺口，优先立项。
2. **露西【算法压缩】8 秒窗 65%** 单开小批（有乘区读者，需基准归因与重锁）。
3. **组6 遗留**：炽霞【加麻加辣】、清宵三资源（琴心/剑韵/心剑意）、`qing_lock`（W-27，等 Wu 拍 B/C）。
4. **适配器计数量纲归位**（`B1e characters` 55 vs 56）与 **丹瑾 resCol 手工列**（组6 引入的两处既有红）合并成一个小批。
5. **受限档补验**：本批按派单未跑 `test-engine@sandbox`；若下一批走完整发布档，安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件 SHA-256。