# dmg-res-g5 · 高影响缺失资源批（露帕狼焰/狼魂 · 露西传输协议/根权限 · 心霆霓 · 吟霖审判值/审判之雷 · 尤诺灵性）

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-res-g5`
> 分支：`parallel/dmg-res-g5`｜起点：`45b80eaca8681631be5183fdf3a5de7d679d0927`（主库 `C:\002START\鸣潮伤害模拟器2` 当前 HEAD）
> 克隆方式：`git clone --no-hardlinks`；`.git` 独立（`objects/info/alternates` **不存在**，`objects/pack` 3 个全量 pack）
> 依据（主库 / `_work` 只读参考）：`_work\resource-master-group5-2026-12-11.md`、`_work\all-character-resource-mechanics-audit.md`、`_work\resource-mechanics-unified-master-2026-12-11.md`、`_scripts\_appfeng-cache\<id>.json` 原文缓存、`机制交流/119` 统一模型草案、`_memory/MEMORY.md` + `机制交流/113`。
> 边界：只接**原文数值齐全**的部分；未知生成量 = 轴级输入默认 0 + `gen:"unknown"`；W-01 不吞技能；默认满值只是初始值；**未跑九闸 / build / 8787**；**未推送**。

---

## 0. 结论先行

| 项 | 实测结果 |
|---|---|
| 新增资源 | **13 条**：露帕【狼焰 100】/【狼魂 2】/`soulUntil`、露西【传输协议 100】/【根权限 100】/`tpBonus`、心【霆霓 10】/`xxUntil`（心相心生 45 秒）、吟霖【审判值 100】/`ylBind`/`punishUntil`/`punishNext`、尤诺【灵性 100】 |
| 新增规则 | **31 条**（`data/机制-状态.js`）：露帕 +8（生成 5 / 消耗 2 / 到期返还 1）、露西 +6、心 +5（心相心生开·关 + 霆霓生成 + 疾霆两支）、吟霖 +6、尤诺 +6 |
| 轴行字段（资源起始值 / 显式 0 通道） | **7 个**：`lpFl` 狼焰 100、`lpSoul` 狼魂 2、`lxTp` 传输协议 100、`lxRq` 根权限 100、`tn` 霆霓 10、`ylJd` 审判值 100、`ynLx` 灵性 100 |
| 轴级输入（未知量，默认 0） | **6 个**：`lpHitFlame`、`lxTpHit`、`lxRqHit`、`ylJdGain`、`ynLxHit`、`ynLxUse` |
| 模型包 | 53 包 / 资源 **291 → 304**；`ui-v2/build/resourceModelPackagesData.js` 698,546 B（`--write` 幂等，`--check` PASS） |
| 准入冻结 | **304 supported / 0 blocked**；SHA-256 `025b5c6ba11a437f096b405897845d5bfc606bea1b2c8272d63593f32c9606dd`；`--check` PASS |
| 422 轴对拍 | flag 关=开 **422/422 逐位一致 / 差异 0**；默认臂=显式关闭臂 **422/422 / 差异 0** |
| test-engine | **全部通过（764 项）**（新增 C767–C771；C314/C337/C357/C416/C743/C744 计数同步） |
| baseline-run | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19 类 |
| 数字变动 | **1 张卡**：`rotation/心@c0.chilingExpire` 整轴效应伤害 **0 → 3,409.061**（疾霆把目标【电磁效应】补到 10 层后的一跳）—— 已按 `--reason` 重锁并进 `manifest.relock`（oldValues 留痕）；**直伤累计（cum）一位不动** |
| schema-check | **H=0 / W=72**（S3 71 / S4 1）；`DATA_STATES` 57 |
| ui-v2 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| lint / 文档 / 路径 | lint **0 errors / 0 warnings / 0 failedChecks**；文档漂移 **11 份 / 0 违规**；路径 **350 文件 / 0 违规** |
| 推送 | **未推送**（按派单） |

---

## 1. 克隆与环境

| 项 | 值 |
|---|---|
| 克隆命令 | `git clone --no-hardlinks C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-res-g5` |
| 分支创建 | `git checkout -b parallel/dmg-res-g5 45b80eaca8681631be5183fdf3a5de7d679d0927` |
| `.git` 独立性 | `objects/info/alternates` 不存在；`objects/pack` 3 个全量 pack |
| 依赖 | 从主库复制 `ui-v2/node_modules`（未跟踪产物；不进入提交）；`baseline-gen` 需要的 `.jxai/tmp/echo_final2.json` 也从主库复制（未跟踪） |
| 未跟踪项 | 无（clone 后 `git status` 干净） |

---

## 2. 逐角色资源（资源 / 生成 / 消耗 / 读者 / 入口）

> 代码 = `data/角色-技能.js` 的 `code`；原文一律 `_scripts/_appfeng-cache/<id>.json`。
> 「读者」= Wu 四类（A 数值 / B 门槛替换 / C 形态窗口 / D 段位）。

### 2.1 露帕 ·【狼焰 100】/【狼魂 2】（`1207.json` skill[0]/[1]/[2]/[3] + mingzuo C6）

| 项 | 内容 |
|---|---|
| 声明 | `狼焰`：max 100 / init 100 / `gen:"unknown"`；`狼魂`：max 2 / init 2；`soulUntil`：max 1e9 / init 0（到期时刻） |
| 生成（已知，按数接） | 围猎 `e01` / 凶噬 `e11` 施放期间 **+15**；荣光 `r01` **+100**；C6 凶噬 `e11` **+100，20 秒 ICD**（`icd:20`）；狼魂到期**每点返还 50**（`gain:{狼焰:"50 * res.狼魂"}` + `clear:[狼魂]`） |
| 生成（未知） | 常态攻击命中回复【狼焰】—— 单次量原文未给 ⇒ `gen:"unknown"` + 轴级 `lpHitFlame`（默认 0）；触发面 a01~a04 / 空01~空04 / a11（星灭）/ s1 / z01（**不含**三条替换技：原文对它们明写「无法回复【狼焰】」） |
| 消耗 | 狼咬 `z11` / 锐爪 `z21` / 焰袭 `空11`：`take:{狼焰:"min(50, res.狼焰)"}` + `gain:{狼魂:1}` + `soulUntil:"t + 10"`；破敌 `e31`：`take:{狼焰:"all"}`；狼舞的决意 `e21` / ·极 `e22`：`take:{狼魂:"all"}` |
| 读者 | **无乘区读者**（B 类门槛：狼焰 50 → 狼咬/锐爪/焰袭；狼魂 2 → 狼舞的决意）。W-01：**不建吞技能的门**，替换由玩家选技能表达 |
| 入口 | 轴行「狼焰」`lpFl`（默认 100）/「狼魂」`lpSoul`（默认 2），填 0 = 显式从 0 起；轴级 `lpHitFlame`；资源流转台账 |
| 默认值口径 | 有明确上限 + 0 链解锁 ⇒ 满值（Wu 2026-12-10）；`soulUntil` init 0 = 开场这 2 点「已到期」，首个事件按原文返还成 +100 狼焰（与尤诺【祝颂】同一处理：账本看得到初值） |

### 2.2 露西 ·【传输协议 100】/【根权限 100】（`1511.json` skill[0]/[2]）

| 项 | 内容 |
|---|---|
| 声明 | 两条均 max 100 / init 100 / `gen:"unknown"`；`tpBonus`：max 1 / init 0（「过时幻觉后下一次脉冲干扰 +20」的一次性标记） |
| 生成（未知量 + 已知量） | 传输协议：普攻/重击/空中/闪避反击命中（a01~a04 / z01 / z02 / 空01 / s01）+ 有效载荷 e01/e02 + 脉冲干扰 e11 ⇒ `+axisVal('lxTpHit')`（默认 0）；**变1（过时幻觉）后下一次 e11 额外 +20（已知）**。根权限：线程撕裂 a11~a14 / 单线程 z11 / 空中·算法压缩 空11 / 闪避反击·算法压缩 s11 ⇒ `+axisVal('lxRqHit')`（默认 0） |
| 消耗 / 清空 | 根权限：双线程 `z21` `take:{根权限:"all"}`；传输协议：网络行者 `r01` / 暗网深潜 `r11` `clear:["传输协议"]` |
| 读者 | **无乘区读者**（B 类门槛：100 → 死锁 / 双线程）；W-01 不建门 |
| 入口 | 轴行「传输协议」`lxTp` /「根权限」`lxRq`（默认 100）；轴级 `lxTpHit` / `lxRqHit`；资源流转台账 |
| 原文边界 | 「未处于算法压缩状态时攻击命中才获得传输协议」⇒ 三条替换技不计入传输协议获取面（它们只在压缩态出现） |

### 2.3 心 ·【霆霓 10】+【心相心生 45 秒】（`1311.json` skill[3] + skill[7] 共鸣模态·电磁）

| 项 | 内容 |
|---|---|
| 声明 | `tn`：max 10 / `init:"(mode === '电磁') ? 10 : 0"` / `onlyMode:"电磁"`；`xxUntil`：max 1e9 / init -1（心相心生截止） |
| 窗（C 类） | 转相（`转相`，同一道 `res.zxReady` 解锁门）⇒ `xxUntil = t + 45`；万阙垂天 `r01` ⇒ `xxUntil = -1` |
| 生成（已知） | **队友**（`evChr !== self`）附加【电磁效应】时，每 1 层 +1 层霆霓（`gain:{tn:"effStacks"}`，`on:"effectNotice"` + `anyChr`）；条件 = **不在心相心生期间**（`!(t <= res.xxUntil)`）；模态门由 `res.tn.onlyMode` 的 `_resLocked` 兜（该档 env 无 `mode`） |
| 读者（A 类） | 霆霓满 10 层 + 心相心生期间 + 目标【电磁效应】= 0 ⇒ **疾霆**：`target:{name:"电磁效应", add:16, effect:true}`（引擎按 `effectMaxStacks` 夹到层数上限，当前全库 ≤ 13 < 16）；未满 10 层 ⇒ 只附加 1 层 |
| 档位 | 两条疾霆规则都在 `phase:"afterEffects"`（**先让本击自己附加的层数落下再判「是否 0」**）—— 否则「转相」这类「先查后加」的事件会在目标本来是 0 时先补 1 层、再叠自己的 5 层（实测 6/5） |
| 入口 | 轴行「霆霓」`tn`（默认 10，仅电磁模态）；资源流转台账；异常视图（生成量**已知**，不标 unknown） |
| 默认值口径 | 有明确上限 + 模态已解锁 ⇒ 满值 10。**满值只是初始值**：疾霆能否触发仍取决于「心相心生是否开着 + 目标是否为 0」 |

### 2.4 吟霖 ·【审判值 100】+【缚罪标记 → 惩罚印记 18 秒 → 审判之雷】（`1302.json` skill[2] + mingzuo C2/C3/C4）

| 项 | 内容 |
|---|---|
| 声明 | `审判值`：max 100 / init 100 / `gen:"unknown"`；`ylBind`（flag）、`punishUntil`、`punishNext`（窗口与 1 秒记账） |
| 生成 | 变1 / a1~a4 / e01（磁殛咆哮）/ e11（召雷磁爆）/ e21（磁殛爆发）命中 ⇒ `+axisVal('ylJdGain')`（默认 0，原文五条来源都没给数）；**C2 起 e21 命中再 +5（已知）** |
| 消耗 | 千面魅影 `e31` `take:{审判值:"all"}`（W-01：不满 100 也照打） |
| 缚罪标记 | a1~a4 / r1 / 变1 命中 ⇒ `ylBind = true`；`e31` 命中带标记的目标 ⇒ 标记被**替换**为惩罚印记（`punishUntil = t + 18`、`punishNext = t + 1`、`clear:["ylBind"]`） |
| 审判之雷（A 类） | `on:"hit", phase:"after", anyChr:true`：`t <= punishUntil && t >= punishNext && code !== 'e41' && mainMult > 0` ⇒ `append:{skill:"e41", by:"owner"}` + `punishNext = t + 1`（原文「每秒最多可触发1次」；W-30 已拍「全目标合计 1 次/秒」） |
| C4 联动 | 同一条规则带 `buff:{id:"yl_c4_atk_auto", value:0.20, dur:12, team:true, if:"chain >= 4"}` —— **追加段不重跑静态条目触发**（`ch__4_atk_40` 只吃手填 e41 行），所以 C4 那 20% 用声明侧补；`code !== 'e41'` 保证两处不同时命中 |
| 入口 | 轴行「审判值」`ylJd`（默认 100）；轴级 `ylJdGain`；资源流转台账 + 账本 `hits[]` 的 `chainHit.tag = "吟霖·审判之雷"` |
| 数字实测 | 审判之雷行（c0）**1,964.961**；c3 ⇒ **3,045.690**（×1.55 = 静态条目 `yl_c3_mult` 从此有读者）；C4 的 `yl_c4_atk_auto` 落在**下一击**的 `buffIds` |

### 2.5 尤诺 ·【灵性 100】（`1410.json` skill[2] + mingzuo C6）

| 项 | 内容 |
|---|---|
| 声明 | `灵性`：max 100 / init 100 / `gen:"unknown"` |
| 生成（已知） | 变奏（变1）**+40**；共鸣解放 `r01` **+60**；告终的喧响 `r11` / 未终的喧响 `r21` **+25**；C6 至臻的完满 `e4` **+100**（`chainMin:6`） |
| 生成（未知） | 月相流转期间月环·普攻 a01~a03 / 月环·闪避反击 s01 / 空中攻击 空1 命中 ⇒ `+axisVal('ynLxHit')`（默认 0）。原文的「处于月相流转状态时」限定**未设门**（形态位未建模，见 §8） |
| 消耗 | 月弓·普攻 a11~a13 / 越限的弦引 r31 / 月弓·闪避反击 s11 ⇒ `take:{灵性:"min(res.灵性, axisVal('ynLxUse'))"}`（消耗量原文未给，默认 0；W-01 按实际扣、扣不满也照打） |
| 读者 | **A 类但参数未知**：「消耗灵性 → 提升该次技能倍率」，**每点换算原文未给** ⇒ 不编；强化版定值行走 `a21/a22/a23/s21/e3`（玩家选哪行就是「消耗后的那一击」） |
| 入口 | 轴行「灵性」`ynLx`（默认 100）；轴级 `ynLxHit` / `ynLxUse`；资源流转台账 |

---

## 3. 未知量（全部走轴级输入、默认 0，不猜）

| 轴级输入 | 归属 | 语义 | 默认 | 接通点 |
|---|---|---|---:|---|
| `lpHitFlame` | 露帕 | 【狼焰】常态攻击每次回复（10 个 code） | 0 | 狼焰 gain |
| `lxTpHit` | 露西 | 【传输协议】每次获得（11 个 code） | 0 | 传输协议 gain |
| `lxRqHit` | 露西 | 【根权限】每次获得（7 个 code） | 0 | 根权限 gain |
| `ylJdGain` | 吟霖 | 【审判值】每次回复（8 个 code） | 0 | 审判值 gain |
| `ynLxHit` | 尤诺 | 【灵性】月环/空中命中每次获得（5 个 code） | 0 | 灵性 gain |
| `ynLxUse` | 尤诺 | 【灵性】月弓三技每次消耗（5 个 code） | 0 | 灵性 take |

> 全部在 `DATA_AXIS_FIELDS._axis.fields` 声明（`schema-check` 双向对账：声明 ↔ 数据里的 `axisVal` 读取点）。
> **未接入的未知**：露西【非正式握手】每秒持续获得（每秒量原文未给 + 缺「在场/未处于算法压缩」状态位，见 §8）。

---

## 4. 模型包 / 准入 / 运行时

| 指标 | 起点 `45b80eac` | 本 lane | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0（五人都已有包） |
| 资源条目 | 291 | **304** | **+13** |
| `modelWin`（窗） | 57 | **60** | +3（`soulUntil` / `xxUntil` / `punishUntil`；`punishNext` 记 form/icd 戳） |
| SourceDef（`modelSrc`） | 186 | **203** | +17 |
| ConsumerDef（`modelUse`） | 115 | **126** | +11 |
| StateWriteDef（`modelWrites`） | 382 | **390** | +8 |
| AnomalyDef（`modelAnm`，生成未知） | 19 | **24** | +5（狼焰 / 传输协议 / 根权限 / 审判值 / 灵性） |
| 轴级输入（`_axis.fields` 里被 `axisVal` 读到的唯一键） | 43 | **49** | +6 |
| `gatesLegacy` / `anyChrModel` | 54 / 37 | **57 / 40** | +3 / +3 |
| `windows.partial` / `blocksB1c` / adapter errors / violations | 0 | **0 / 0 / 0 / 0** | 0 |
| 准入 | 291/291/0 | **304/304/0** | +13 supported |

- 生成件 `ui-v2/build/resourceModelPackagesData.js`：**698,546 B**（canonical JSON，`--write` 幂等，第二次 `changed=false`）。
- 准入冻结件 `_scripts/resource-model-admission.json`：`--admission --write` 重冻结；**SHA-256 `025b5c6…606dd`**，`--check` PASS。
- 运行时 loader **无需改代码**：本批只用既有能力（`unknown`+`axisVal`、`take all/min(expr)`、`window`、`flag`、`max` 表达式、`effectNotice` + `effStacks`、`target add`、`append by:"owner"`、`clear`）；`resourceModelRuntimeSource.js` 0 行改动。
- 逐资源准入：13 条全部 `supported`（审核：kind / 写口 / 读者 / unknown / target / window 六维）。

---

## 5. 数字归因（为什么只有 1 张卡变）

| 事实 | 证据 |
|---|---|
| 露帕 / 露西 / 尤诺的 9 条资源**都没有乘区读者**（只 `gain/take/clear/set`） | 新增规则的 `why` + adapter 逐资源 `readers=[]`；baseline 三人全部 0 漂移 |
| 吟霖【审判之雷】是 A 类，但**入口被原文锁在「千面魅影命中带缚罪标记的目标」**：基线 8 张卡都没有 `e31`（`吟霖@c0/c1/c3/c6` = e01 e11 e21 z1 e41 r1 a1~a4 变1 延1） | 基线 0 漂移；定向探针：e41 行 c0 1,964.961 / c3 3,045.690（×1.55） |
| 心【霆霓】是 A 类，触发面 = 心相心生（转相开）+ 目标电磁效应为 0 + 霆霓满 10 | 只有 `心@c0.chilingExpire`（z04@0.2 → 转相@1 → a01@20/44/46.5/50）命中：t=20、t=44 两次疾霆把目标补到 10 层，t=50 一跳电磁效应 **3,409.061** |
| 该卡的**直伤累计不变**（效应伤害走 `effTotal` 独立账） | `manifest.relock.oldValues` 只有一条：`expect.effTotal` 0 → 3409.061；`cum` 未变 |
| 其余 15 张心卡（含 4 张官方轴）0 漂移 | `baseline-run` 1251/1251、权威/未核漂移 0/0 |
| `心.elec35@c0/c1` 不受影响（没有转相，心相心生不开） | 同上 |
| 现有测试夹具 `FULL_KEYS` 把新默认满值资源归零 ⇒ 机制断言口径不变 | `FULL_KEYS` +C767–C771 全部从 0 起做生成/消耗；产品默认值用 `runFull()` |

> 净效果：本批把「资源账」接真（生成/消耗/窗/未知量），**唯一会动数字的是「审判之雷」与「疾霆」两条原文机制**，而它们在基线卡上的入口都极窄（0 张 / 1 张）。

---

## 6. 测试读数

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（764 项）**；C743 53 包/304 资源；C745 422 轴/差异 0/304 准入；C767–C771 全 PASS |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓（60 角色卡/426 轴卡/422 输出轴）、闸1b ✓、闸2 19 类 |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`DATA_STATES` 57 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 / 逐位一致 422 / 差异 0 / 准入 supported 304/304** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 / 422 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **304/304/0**；SHA-256 `025b5c6…606dd` |
| 7 | `cd ui-v2 && npm test` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| 8 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**；七项改坏必红、包与结果逐字节还原 |
| 9 | `node _scripts/agent-text-lint.mjs --root . --strict-path-refs` | 0 | `RESULT: PASS | errors=0 warnings=0 failedChecks=0` |
| 10 | `node _scripts/doc-code-drift-check.mjs` | 0 | 检查 11 份文档；违规 0 处 |
| 11 | `node _scripts/check-paths.mjs` | 0 | 扫描 350 个代码文件；违规 0 处 |
| 12 | `node _scripts/resource-model-adapter.mjs --dry-run --json` | 0 | errors 0 / violations 0 / blocksB1c 0 / failed false |

### 6.1 C767–C771 关键判据（节选 test-engine 末行）

| 断言 | 关键读数 |
|---|---|
| **C767 露帕·狼焰/狼魂** | 声明 `[100,100,"unknown"]` / `[2,2]`、轴行 `["lpFl",100,100]`/`["lpSoul",2,2]`；满值 `{fl:100,soul:2}` / 显式 0 `{fl:0,soul:0}`；生成 e01/e11 15/15、r01 100、未知量 0→填 7 = 7；狼咬 −50/+1 狼魂/窗 11；到期返还 50→100；破敌清空 0、狼舞清空狼魂 0；W-01 伤害逐位同 ✓；反向：摘 take ⇒ 100（还原 50）、摘返还 ⇒ 50（还原 100）、摘 +15 ⇒ 0（还原 15）；逐字节还原 ✓ |
| **C768 露西·传输协议/根权限** | 声明两条 `[100,100,"unknown"]`；未知量 0/0、填 7/9 ⇒ 7/9；变奏后下一次 e11 +20（第二次回 0 起点）；r01/r11 清空 0；双线程消耗全部；W-01 逐位同 ✓；反向：摘 take ⇒ 100、摘 clear ⇒ 100、摘 +20 ⇒ 0（全部还原）；逐字节还原 ✓ |
| **C769 心·霆霓/心相心生** | 霆霓 `[10,"(mode === '电磁') ? 10 : 0","电磁"]`、轴行 `["tn",10,10]`；满值 电磁 10 / 同奏 0 / 显式 0；窗 转相开 46、r01 关 −1；生成 队友 5 层 ⇒ 5、心相心生期间 ⇒ 0、心自己附加 ⇒ 0；疾霆（目标归零）满层 ⇒ 10 层、霆霓 0 ⇒ 1 层；反向：摘疾霆 target ⇒ 0、摘生成 ⇒ 0、摘开窗 ⇒ −1（全部还原）；逐字节还原 ✓ |
| **C770 吟霖·审判值/惩罚印记/审判之雷** | 审判值 `[100,100,"unknown"]`、轴行 `["ylJd",100,100]`；缚罪 a1 true / e01 false；e31 后审判值 0、印记到 20、缚罪被替换；未知量填 8 ⇒ 8、C2 e21 ⇒ 5；审判之雷 **2 次**（t=3 / 4.1，1 秒内第二击被挡）、归属 `["吟霖","吟霖"]`（by owner）；无缚罪 ⇒ 无印记无雷；C4 buff 下一击在位、0 链不给；W-01 逐位同 ✓；反向：摘印记 ⇒ 雷 0、摘 append ⇒ 0、摘缚罪 ⇒ false（全部还原）；逐字节还原 ✓ |
| **C771 尤诺·灵性** | 灵性 `[100,100,"unknown"]`、轴行 `["ynLx",100,100]`；生成 变奏 40 / 解放 60 / 告终 25 / 未终 25 / C6 e4 100（0 链 0）、月环未知量 0→填 7 = 7；月弓三技消耗 30 ⇒ 70/70/70、不填 ⇒ 100；W-01 逐月弓伤害逐位同 ✓；反向：摘变奏 gain ⇒ 0（还原 40）、摘 take ⇒ 100（还原 70）；逐字节还原 ✓ |

> `git diff --check` 说明：`data/机制-状态.js` 是 **索引内 CRLF**，`core.autocrlf=false` 且无 `core.whitespace=cr-at-eol` 时会把每行新增的 CR 报成 trailing whitespace（既有事实）。本批**未改行尾**（过程中一次脚本写入曾把该文件转成 LF，已按 113 §8 逐位还原成 CRLF：12,908 CRLF / 0 bare LF / 1,190,200 B，`git diff --stat` 回到 509 insertions / 8 deletions）；用 `git -c core.whitespace=cr-at-eol diff --check` 复核 **exit 0 无输出**。

---

## 7. UI 入口与交互

| 入口 | 位置 | 输入 → 输出 |
|---|---|---|
| 轴行「资源起始值」 | 轴表资源列（通用 `DATA_AXIS_FIELDS` 渲染） | 露帕「狼焰」(100)、「狼魂」(2)；露西「传输协议」(100)、「根权限」(100)；心「霆霓」(10，仅电磁模态)；吟霖「审判值」(100)；尤诺「灵性」(100)。填 0 = 显式从 0 起，留空 = 声明初值 |
| 轴级输入条 | 轴表上方（`_axis`，整条轴共用） | 6 个输入：露帕常态攻击回狼焰、露西传输协议/根权限每次获得、吟霖审判值每次回复、尤诺月环获得/月弓消耗；默认 0，填了立即重算 |
| 资源流转台账 | 「资源流转」面板 | 13 条资源逐行显示前后值/差值；`soulUntil`/`xxUntil`/`punishUntil`/`punishNext` 显示时刻（−1/−99 = 窗关闭） |
| 资源异常 | 行检查器 / 轴行徽章 | 露帕狼焰、露西传输协议/根权限、吟霖审判值、尤诺灵性显示「生成未知」+ `genWhy`；霆霓是**已知**生成，不标异常 |
| 审判之雷取证 | 账本 / 🔍 诊断 | 追加段带 `chainHit.tag = "吟霖·审判之雷"`（`by:"owner"` ⇒ 账本 `chr` 恒为吟霖） |

> 未新增 UI 组件；全部由既有数据驱动渲染器承接（`DATA_AXIS_FIELDS` / 资源流转 / 异常视图）。

---

## 8. 剩余待裁 / 本批未接（如实记录）

| # | 项 | 现状 | 建议 |
|---|---|---|---|
| 1 | 露西【非正式握手】每秒持续获得【传输协议】 | **未接**（每秒量原文未给；且缺「在场 / 未处于算法压缩」状态位） | 若要做：补「非正式握手」flag + 每秒补账（与尤诺 0.5 秒近似同族），并登记 `DATA_APPROX` |
| 2 | 露西【算法压缩】8 秒窗的 65% 衍射加成 | **未接**（A 类：补了会改数字，需单独成批 + 重锁） | 单开「算法压缩」批（含退出条件四技能） |
| 3 | 心的「疾霆持续期间，若目标【电磁效应】层数上限增加，则再次补到上限」 | **未接**（缺「上限变化」事件源） | 若要做：需要 effectCap 变化事件；当前登记 |
| 4 | 心「目标离开范围移除疾霆」/「退出心相心生或切换模态移除上述效果」 | 无距离输入；**按疾霆/目标侧解释、不清霆霓**（若原文指霆霓本身，去掉一行 `clear` 即可） | 交 Wu 裁定语义 |
| 5 | 心相心生「进入时重置心的照世相」 | **未接**（照世相形态位未建模） | 与「借相·应世/照世」同批 |
| 6 | 露帕【赛点沸腾 12 秒窗】/【追杀】、`r21` 的「清除追猎与荣光」（C6 起不清） | **未接**（C 类，不改单条伤害） | 单开「赛点沸腾/追杀」小批（`e31` 开、`e22` 关、`r21` 消费） |
| 7 | 吟霖【缚罪标记】「离场时消失」 | 未建模（无离场事件源；`ylBind` 一旦置位只有 e31 会清） | 若要：接 `fieldEnter` 事件清 `ylBind` |
| 8 | 吟霖【审判之雷】的多目标形态 | 按 W-30「全目标合计 1 次/秒」建模（单目标 1 行/秒） | 若将来做多怪队列，需按「一次打全部」扩展 |
| 9 | 尤诺月相流转 15 秒窗 / 弦月·新月两态 | **未接**（形态位；`ynLxHit` 因此不设状态门，默认 0 保证不凭空造数字） | 与「重击·流变」「越限的弦引 2 次」同批 |
| 10 | 尤诺【灵性】每点换算 | **参数未知**（原文未给）；强化倍率走 `a21/a22/a23/s21/e3` | 交 Wu 给换算或实机读数 |
| 11 | 尤诺【满月领域】实现 `t+25` vs skillInfo「持续 30 秒」 | 维持现状（`DATA_APPROX.younuo_domain` 已登记；差 5 秒只影响 0.5 秒涨层尾部） | 若要改：`t+30` + 保留 25 秒 ICD 作为另一条判据，需重锁 2 张卡 |
| 12 | 露帕【狼焰】到期返还与 `r01` 清除的**同一事件**次序 | 现为「r01 自己的 pre 规则先清狼魂、preAny 的到期规则后跑」⇒ 恰好同拍到期时按 r01 的「清除（不返还）」结算 | 0 伤害影响（狼焰无乘区读者）；若要求严格按时间先后，需在 preAny 里加一条「先到期再执行本事件」的前置规则 |
| 13 | `心.txy` 是否要补 `chainMin:1`（总账 §8.10 记为 0 链残留） | **未改**：`data/机制-状态.js` 有逐字依据说明 0 链 35%/层是本体条款（补 `chainMin` 会把 0 链整条抹掉） | 请集成会话按该注释口径收口总账 |

---

## 9. 工作树与提交边界

- 改动文件（11 个 + 1 新增报告）：
  - `C:\002START\ww-parallel\lane-dmg-res-g5\data\机制-状态.js`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\test-engine.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\resource-model-runtime-verify.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\resource-model-runtime-selftest.mjs`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\resource-model-admission.json`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\ui-v2\build\resourceModelPackagesData.js`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\ui-v2\tests\resourceModelRuntime.test.js`
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\baseline\cards\心.json`（只戳记：generatedAt/git）
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\baseline\rotations\心.chilingExpire@c0.json`（`effTotal` 0 → 3409.061 + 戳记）
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\baseline\manifest.json`（relock 留痕 + 计数）
  - `C:\002START\ww-parallel\lane-dmg-res-g5\_scripts\baseline\report\manual-checklist.md`（重生成）
  - 新增：`C:\002START\ww-parallel\lane-dmg-res-g5\_work\dmg-res-g5.md`（本报告）
- 不提交：`ui-v2/node_modules`（本地复制，未跟踪）、`.jxai/tmp`（探针/日志）、`ui-v2/dist`；**未跑 build / 8787 / 九闸**；**未推送**。
- `_memory/WORKLOG.md` **未改**：ACTIVE-SIZE 限额（30,720 B）已近满，按「唯一集成会话合入」由集成会话统一登记。
- 提交只加显式路径（不用 `git add -A`）；提交后回核文件清单与哈希。

---

## 10. 复现命令（本 lane 实测）

```powershell
$g = "C:\002START\_tools\Git\cmd\git.exe"
& $g -C C:\002START\ww-parallel\lane-dmg-res-g5 branch --show-current     # parallel/dmg-res-g5
& $g -C C:\002START\ww-parallel\lane-dmg-res-g5 rev-parse HEAD            # 起点 45b80eac…

cd C:\002START\ww-parallel\lane-dmg-res-g5
node _scripts\resource-model-adapter.mjs --dry-run --json                 # errors/violations/blocksB1c = 0
node ui-v2\build\resourceModelPackages.js --write                         # 53 包 / 304 资源
node _scripts\resource-model-runtime-verify.mjs --admission --write       # 重冻结 304/304/0
node _scripts\resource-model-runtime-verify.mjs --admission --check       # PASS
node _scripts\baseline-gen.mjs --chars=心 --reason="…"                     # 重锁 chilingExpire（effTotal）
node _scripts\test-engine.mjs                                             # 764 项
node _scripts\baseline-run.mjs                                            # 1251/1251
node _scripts\schema-check.mjs                                            # H=0 / W=72
node _scripts\resource-model-runtime-verify.mjs                           # 422 / 0 差异
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off # 422 / 0 差异
node _scripts\resource-model-runtime-selftest.mjs                         # 7/7 类 / 264 轴
cd ui-v2; npm test                                                        # 452/452
cd ..
node _scripts\agent-text-lint.mjs --root . --strict-path-refs
node _scripts\doc-code-drift-check.mjs
node _scripts\check-paths.mjs
```

---

## 11. 交接摘要（给集成会话）

1. **合入顺序**：本 lane 单提交；cherry-pick 后先跑 `resource-model-runtime-verify --admission --check`（应 304/304/0、sha `025b5c6…606dd`）与 `test-engine`（764 项）。
2. **准入 policy** 已改为 `{total:304, supported:304, blocked:0}`；若主库同时推进其他 lane，先确认 `ADMISSION_POLICY` 与 `resource-model-admission.json` 同源，再重算/重冻结。
3. **基线**：`心.chilingExpire@c0` 已重锁（`effTotal` 0 → 3409.061），`manifest.relock.history[0]` 有完整 oldValues；该卡仍为 **pending**（机器生成不升 verified）。
4. **WORKLOG** 未改（见 §9）；请在集成收尾统一登记本 batch。
5. **不要**把 `ui-v2/node_modules`、`dist`、`.jxai/tmp` 带进提交；本 lane 未跑 build/8787/九闸。