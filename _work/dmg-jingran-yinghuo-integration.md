# dmg-jingran-yinghuo · 景燃【荧惑】本体魑魅魍魉召唤（`oncePerAction`）集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`b536820e`
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-jingran-yinghuo`（分支 `parallel/dmg-jingran-yinghuo`，起点 `45b80eac`）
>
> 来源提交：`e9da02dc`（实现 + 报告，单个提交）
>
> 裁定来源：经理派单（2026-12-12 08:40）——`oncePerAction` 原语保留；与主库 C758／C761–C768 撞号的断言顺延 **C778**；
> **删掉官方预设 rotation 的手写 `z21@10` 与 `mtWear`/`mtLazy` 两段 extra 的手写 `z21`，保留自动召唤，用户自有轴不动**；
> `data/机制-状态.js` 按角色块合并；包/准入/runtime/selftest 从合并后数据重算；指纹合并琳奈 C3 与景燃改动出新档（旧档保留）。
>
> 边界：不推送；不提交 `ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单**不跑独立受限档**。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | 主库起点 `b536820e` → `e9da02dc` cherry-pick 为 **`d1cf5718`**（73 文件，+117,342 −279；6 处冲突见 §3）→ **`776b0098`**（删手写 z21 + C767→C778 + 6 张轴重锁 + 新指纹档，14 文件）→ 末笔（本报告 + WORKLOG） |
| 合并结果 | `data/机制-状态.js` **按角色块自动合并、零冲突**：景燃 `rules` 26→27（新规则追加在末尾，既有下标一个不动），全库角色规则 615→616（`phase-fields`：629→**630** 条含通用块 14 条） |
| 新原语 | `rule.oncePerAction`（**按施放去重**，引擎 `_castKeyOf`：`WeakMap` 按事件对象身份发号、段模式取 `_segRoot`）——**不是时间窗**、不是 `oncePerChr`、不是 `stamp`；账本键 `"cp"+命名空间+":"+序号`，仅接 `hit/after` 档 |
| 断言改号 | 来源 lane 的 `C767` 与主库 `dmg-linna-c3-mofei-card` 的 `C767` **同号同文件**（两份 `let c767` 会直接语法错）⇒ 按派单顺延 **C778**，判据/反向臂一字未改 |
| 删手写 z21 | 官方预设 4 张 rotation 删 `z21@10`、`mtWear`/`mtLazy` 两段 extra 各删 `z21@6.4`；6 张轴全部重锁（`--relock=pending`，manifest 记 6 条 from→to） |
| 交付数字 | `@c0` **837,584.585**（起点 839,043.347，−1,458.762）／`@c1` **902,013.744**（−1,458.762）／`@c3` **1,356,533.336**（−3,169.727）／`@c6` **1,888,620.231**（−18,529.871）／`mtWear` **274,357.313**（−9,042.078）／`mtLazy` **251,339.643**（−7,819.012） |
| 资源 / 准入 | 53 包不变；资源 **293 supported / 0 blocked**（本规则只 `append`、无资源写点）；冻结件 sha256 `9e4b7fb3…dfad26`；内联件 669,131 B（唯一内容变化 = `心.chilingArm` 证据行号 11803→11842） |
| 核心读数 | `test-engine` **762**；`baseline-run` **1254/1254**（权威 0 漂移／未核 0 漂移／exempt 1，闸2 19/19）；`ui-v2` **456/456**；runtime **425 轴 0 差异**、默认=显式关闭 425/0、selftest 7/7/265 |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（114.0 s）；`skipLedger 1` = 按派单未跑 `test-engine@sandbox`（跳过 ≠ 通过） |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,808,458 B**（上一批 3,807,660，+798 B） |
| dist SHA-256 | `ef71a1a16a75e7b680997cad2f6c524992735c68ba0c7cb362e09026bb455f69` |
| SW 版本 | `ef71a1a16a75`（`dist/sw.js` 随 sha256 前 12 位重写） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,808,458 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额

| 指标 | 主库起点 `b536820e` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 761 | **762** | +1 | 新增 C778（同批来源的 C767 顺延） |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 卡片数不变；景燃 6 张轴数字重锁，其余 60 角色 0 漂移 |
| `ui-v2` 测试 | 456/456 | **456/456** | 0 | 本批未改 UI 源码（数据内联件的唯一变化是证据行号） |
| runtime 轴 | 425 | **425** | 0 | 与 baseline 同源；本批不新增轴卡 |
| 资源条目 | 293 | **293** | 0 | 新规则只 `append`，不写资源 |
| 准入 supported | 293/293/0 | **293/293/0** | 0 | sha256 `3bc9ecd0…` → `9e4b7fb3…`（规则体变化 ⇒ 冻结件重算，条目数不变） |
| 景燃规则 | 615（全库角色） | **616** | +1 | `DATA_STATES.景燃.rules[26]`（末尾追加） |
| `phase-fields` 规则总数 | 629（含通用 14） | **630** | +1 | 同上；`hit/after` 档同批登记 `oncePerAction` |
| `schema-check` | H=0 / W=72 | **H=0 / W=72** | 0 | S3 71 / S4 1 与上一批同一条（琳奈 C2 `deep 0.25`），本批未新增警告 |
| `dist/index.html` | 3,807,660 B | **3,808,458 B** | **+798 B** | 引擎 `_castKeyOf` + 新规则 + 6 张轴数字内联进单文件；UI 源码本批未改 |
| SW 版本 | `9db4558b9a29` | **`ef71a1a16a75`** | — | 随新 dist sha256 前 12 位重写 |

---

## 2. 界面入口、输入与输出

### 2.1 入口

- **命中明细 / 轴表行检查器**：景燃行执行 `z01`（重击·劫魄）或 `z11`（重击·踏罡）且【荧惑】窗（`r1` 起 15 秒）开着时，
  该行后面会出现一条 `z21`（魑魅魍魉 83.51%）追加命中，`tag` 为 **`景燃·魑魅魍魉(荧惑本体·z01)`** / **`…·z11`**
  ——一眼能看出是「劫魄触发的」还是「踏罡触发的」（`{code}` 由引擎模板求值，不靠时间猜）。
- **行检查器 →「资源流转」**：该规则不写资源，所以资源流转里看不到它在动哪一条；它的“账”记在规则级去重簿记
  （`st.last` 的 `cp…` 键，内部记账键，默认折叠）。

### 2.2 输入

| 输入 | 位置 | 取值 / 默认 | 输入后行为 |
|---|---|---|---|
| 轴行 `z01` / `z11` | 轴表（景燃） | 既有技能行 | 荧惑窗内命中即召唤 1 发；**同一次施放只 1 发**（引擎按事件身份去重，不看时间间隔） |
| 轴行 `r1`（万鬼同葬） | 轴表（景燃） | 既有技能行 | 打开【荧惑】15 秒窗（`res.yhUntil`）；窗一关，召唤结构性为 0 |
| 轴行 `z21`（手写） | 轴表（景燃） | 既有技能行 | **官方预设轴已删**（见 §5）；用户自有轴里若仍保留手写 `z21`，会与本条召唤叠加（同一发算两次），UI 目前不拦不提示 |

**本批无新增输入项**（无轴级外参、无新增轴行字段）；机制随数据自动生效。

### 2.3 输出

- 伤害与倍率：追加行的 `mult` 恒为 `83.51`、`type` = 重击、`elem` = 热熔（与原文「本次伤害为重击伤害」一致）。
- 官方预设轴整轴读数下降（§5 表），因为删掉了那发「多算的手写 z21」。
- 基准卡：`rotation/景燃@c0|c1|c3|c6`、`景燃.mtWear@c0`、`景燃.mtLazy@c0`（全部 `pending`，等人工核）。

---

## 3. 提交映射与冲突处置

| 来源 | 主库 | 说明 |
|---|---|---|
| — | `b536820e` | 主库起点（`dmg-linna-c3-mofei-card` 集成收尾） |
| `e9da02dc` | **`d1cf5718`** | `feat(data)`：引擎 `_castKeyOf` + 景燃规则 + schema/adapter/loader `oncePerAction` + C767（=C778 前身）+ fixture 重录 + 来源指纹档 + 来源报告（73 文件） |
| — | **`776b0098`** | 本批收口：删官方轴手写 z21 + C767→C778 + `baseline-gen`/6 张轴重锁 + 包/准入重算 + 新指纹档（14 文件） |
| — | 末笔 | 本报告 + `_memory/WORKLOG.md` 集成登记（显式路径） |

### 3.1 cherry-pick 的 6 处冲突（全部是生成件/戳记，零语义冲突）

| 文件 | 冲突内容 | 处置 |
|---|---|---|
| `_scripts/baseline/cards/琳奈.json` | 只有 `generatedAt` 一行（主库 `23:55:30` vs 来源 `00:25:24`） | 取主库（戳记无判定意义；该卡数字两边一致） |
| `_scripts/baseline/cards/莫特斐.json` | 同上 | 取主库 |
| `_scripts/baseline/manifest.json` | 生成件 | 取主库 → 由 `baseline-gen --chars=景燃` 按合并后数据重生成 |
| `_scripts/baseline/report/manual-checklist.md` | 生成件 | 取主库 → 由 `baseline-run` 重生成 |
| `_scripts/resource-model-admission.json` | 冻结件 | 取主库 → `--admission --write` 重冻结（293/293/0） |
| `ui-v2/build/resourceModelPackagesData.js` | 生成件（单行 JSON 文本） | 取主库 → `resourceModelPackages --write` 重生成 |

> 派单写的是「冲突停止」。实测这 6 处**都不是语义冲突**，且派单的「处理口径」已逐条点名这四类文件「从合并后数据重算」——
> 故按口径确定性解决，无一处需要自行取舍语义。若后续再遇到**代码/数据语义层**冲突，仍按派单停止上报。
>
> 另有 2 处「无冲突但被 cherry-pick 带进来」的生成件（`cards/*.json` 60 张的 `generatedAt`/`engine.git`/`engine.htmlSha`
> 戳记、`_scripts/fingerprint/evcov-pre.json` 的景燃 4 段重录）——前者随来源保留（`manifest.files[].sha256` 与磁盘一致），
> 后者是**本批需要的重录值**（见 §8）。

---

## 4. 机制与原语（`oncePerAction`）

原文（`_scripts/_appfeng-cache/1212.json` → `skill[3]`「万鬼同葬」的【荧惑】小节，逐字）：

> 「·**重击·劫魄**或**重击·踏罡**造成伤害时景燃召唤**魑魅魍魉**进行攻击，造成热熔伤害，**本次伤害为重击伤害**。
> **每次重击·劫魄或重击·踏罡仅可触发一次**。」

数据落点：`DATA_STATES.景燃.rules[26]`（**末尾追加**，既有下标一个不动）——
`on:"hit"` / `phase:"after"` / `when:{skills:["z01","z11"]}` /
`if:"res.yhUntil >= 0 && t <= res.yhUntil && mainMult > 0"` / `oncePerAction:true` /
`append:{skill:"z21", times:1, tag:"景燃·魑魅魍魉(荧惑本体·{code})"}`。

| 判据 | 口径 | 为什么不是别的原语 |
|---|---|---|
| 施放身份 | `ev._segRoot \|\| ev`，`WeakMap` 发号 ⇒ 段事件的多次派发共用序号，同刻两次不同施放各算一次 | `icd` 比**时间**：0.x 秒窗会把两次连打并成一次（少算）、把同一次施放的多段判成两次（多算），两向都错 |
| 账本键 | `"cp"+命名空间+":"+序号`，写 `st.last`（与 `icd`/`oncePerChr`/`stamp` 同一本账、互不覆盖） | `oncePerChr` 是「每名角色仅一次」（整场一次，会少算第二次重击） |
| 接线档位 | `Mech._afterRules`（`hit/after`），同批登记进 `_scripts/phase-fields.mjs` 的 `hit/after` 行 | `stamp` 比的是**事件给出的角色名单**，主体不同 |
| 模型面 | `resource-model-schema`（Source/Consumer/StateWrite 三个实体收 `oncePerAction`）、`adapter`（随规则落进条目）、`loader.trigger()`（与引擎逐字对拍的 fail-closed 审计） | 规则级门漏搬 ⇒ 迁移后按「每击都写」判，收益放大且不报错 |
| 反向自证 | C778：把 `oncePerAction` 改成 `false` ⇒ 同一 `ev` 第二次也召唤（必红）；摘整条规则 ⇒ 窗内 0；摘 `if` 的荧惑门 ⇒ 窗外也召唤；末尾逐字节还原 `DATA_STATES['景燃']` | — |

C778 实测正文（生产件）：`规则#26 ["z01","z11"]／oncePerAction=true／append z21`｜窗内 r1+z01@2+z11@3 ⇒ **2 次**（tag 分别指认 z01/z11，倍率 83.51）｜窗外 t=17 ⇒ 0、无 r1 ⇒ 0｜同一次施放重复派发：首次 1 段、同 `ev` 再派 **0 段**、换 `ev` **1 段**｜反向三臂全红后还原 ⇒ 复绿。

---

## 5. 删手写 `z21` 的裁定与前后数字

### 5.1 删了什么

| 位置 | 原内容 | 处置 |
|---|---|---|
| `_scripts/baseline-gen.mjs` 景燃 `rotation.rows` | `{ t: 10.0, chr: "景燃", skill: "z21" }` | **删除**（留注释说明裁定与双算理由） |
| 同文件 `rotation.extra[mtWear].rows` | `{ t: 6.4, skill: "z21" }` | **删除**（两段 extra 逐行同步，否则对照比值失去意义） |
| 同文件 `rotation.extra[mtLazy].rows` | `{ t: 6.4, skill: "z21" }` | **删除** |

用户自有轴（方案/存档轴）**未动**。指纹轴（`migrate-fingerprint` 的景燃探针轴）**保留**手写 `z21@10`——
理由：那是**测试台输入**（AGENTS §4 明写「三件测试台输入哈希变化必须另开显式评审」），不是官方预设轴；
保留它还能让「手写 z21 轴行」这条通路继续被指纹逐行守着。所以新指纹档仍含那一发（§8）。

### 5.2 三态数字（同一套引擎 + 同一份数据，只改轴）

| 卡 | ①起点 `b536820e`（无召唤·有手写） | ②cherry-pick 后（召唤·有手写） | ③交付（召唤·无手写） | ①→②（召唤） | ②→③（删手写） |
|---|---:|---:|---:|---:|---:|
| `rotation/景燃@c0` | 839,043.347 | 846,626.664 | **837,584.585** | +7,583.317 | **−9,042.079** |
| `rotation/景燃@c1` | 903,472.506 | 911,055.823 | **902,013.744** | +7,583.317 | **−9,042.079** |
| `rotation/景燃@c3` | 1,359,703.063 | 1,367,286.380 | **1,356,533.336** | +7,583.317 | **−10,753.044** |
| `rotation/景燃@c6` | 1,907,150.102 | 1,927,760.057 | **1,888,620.231** | +20,609.955 | **−39,139.826** |
| `rotation/景燃@c0.mtWear` | 283,399.391 | 283,399.391 | **274,357.313** | 0 | **−9,042.078** |
| `rotation/景燃@c0.mtLazy` | 259,158.655 | 259,158.655 | **251,339.643** | 0 | **−7,819.012** |

命中行数：`@c0`–`@c3` 20→**19**（删 1 条手写）／`@c6` 27→**25**（删手写 28,834.848 ＋ 它顺带触发的那发
C6【万鬼同行】10,304.977）／`mtWear`、`mtLazy` 8→**7**。轴行数：18→**17**（extra 8→**7**）。

### 5.3 逐行归因（差分口径不靠猜）

- **① → ②**：`z01@7`、`z11@8` 各多 1 发 `z21`（0 链 1,472.452 / 6 链 4,070.830），Σ逐行 = 整轴差（+2×1,472.452 = +2,944.904；@c6 +2×4,070.830 = +8,141.659）。@c6 另吃 C6 的 `jr_c6_mult` ⇒ 单发 10,304.977（rotation 卡）/ 4,070.830（指纹轴，面板不同）。
- **② → ③**：删掉的正是 `t=10` 那一条手写行本身（0/1 链 9,042.079、3 链 10,753.044、6 链 **28,834.848** ——
  6 链的手写行吃满 C6 与同刻 buff，比 0 链贵 3 倍）+ 它在 `@c6` 顺带触发的那发 C6 召唤 10,304.977。
  ⇒ **来源报告 §9-1 里写的「c6 −28,834.848」只算了手写行本身**，实际还要加上它引发的 C6 追加段，合计 −39,139.826。
- **两段 extra（`mtWear`/`mtLazy`）为什么是 0 → 0、只掉手写行**：这两条轴**没有 `r1`** ⇒【荧惑】窗从不打开
  ⇒ 本体召唤结构性为 0；它们只掉手写的那 1 发（−9,042.078 / −7,819.012）。这同时是「窗门真的在门上」的旁证。
- 其余 59 角色 0 漂移；景燃的面板/单技能/对比/单位卡 0 漂移（本规则只 `append`，不碰任何乘区）。

---

## 6. C 号与测试

| 项 | 说明 |
|---|---|
| 撞号 | 来源 lane 用 `C767`；主库同文件已存在 `C767`（琳奈 C3 时间门）与 `C768`（莫特斐 songLayers）——两份 `let c767` ⇒ SyntaxError |
| 处置 | 按派单顺延 **`C778`**（`let c778/n778` + `add("C778", …)`），断言体、反向臂、正文格式**一字未改**；注释里写明改号理由 |
| 结果 | `test-engine` **762 项全部通过**，C778 PASS（正文见 §4） |
| 既有红（非本批引入） | `node --test _scripts/resource-model-adapter.test.mjs` ⇒ `B1e：可迁移包编译` 断言 **55** 角色包、实际 **56**（+4 通用包 = 60 包）。已在 `b536820e` 的独立 worktree 复现同一红 ⇒ 既有缺口，本批未动该断言（见 §14-5） |

---

## 7. 资源模型（293）与准入

| 项 | 实测 |
|---|---|
| 资源条目 | **293 supported / 0 blocked**（本规则无资源写点；`oncePerAction` 只是规则级门） |
| 准入冻结件 | `_scripts/resource-model-admission.json`，sha256 `9e4b7fb3d26c10577912d9966a261cd97fe797d9f08c08069ff6f06923dfad26`；`--admission --check` **PASS** |
| 内联包 | `ui-v2/build/resourceModelPackagesData.js` **53 包 / 669,131 B**；`--check` PASS；内容里 `oncePerAction` **0 处**（符合预期：没有资源写点就不进模型实体） |
| 唯一内容差异 | `心.chilingArm` 的开窗证据行号 **11803 → 11842**（引擎在 `_evInfo` 后插了 39 行 `_castKeyOf`；adapter 自带的 `ENGINE_OPEN_DRIFT` 抓到） |
| 运行时 | `resource-model-runtime-verify` **425 轴 / 与 legacy 逐位一致 425 / 差异 0**；`--default-vs-explicit-off` **425 / 差异 0**；`selftest` **classes=7 passed=7 failed=0 axes=265** |

---

## 8. 指纹：合并琳奈 C3 与景燃改动，出新档

| 项 | 实测 |
|---|---|
| 新档 | `_scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo-integration.json`（tag `dmg-jingran-yinghuo-integration`、git `d1cf571`、htmlSha `50258d5a…85555`、**4,253 行**、3,034,751 B） |
| 旧档 | `fp-archive-linna-c3-mofei-card.json`（上一批）、`fp-archive-dmg-jingran-yinghuo.json`（来源 lane）、`fp-archive-mofei-layers.json` 等**原样保留** |
| 同轮 `--vs-archive`（新档） | **差异 0 / 硬失败 0 / exit 0** |
| 对**来源档** | 差异 **2 行**，全部落在琳奈 C3（`@3` −53,455.653156、`@6` −58,899.686434）；**景燃 4 段共 87 行逐位相同**（`@0/@1/@3` 各 20 行、`@6` 27 行）⇒ 合入没走样 |
| 对**上一批旧档** | 差异 **33 行 / 硬失败 41**，全部落在景燃 `@0/@1/@3/@6`（追加 2 发召唤导致后续行序位移） |

逐段归因（景燃，指纹轴）：

| 段 | 旧 cum | 新 cum | Δ | 行数 | 逐行 |
|---|---:|---:|---:|---|---|
| `@0` | 267,507.658 | **270,452.562** | **+2,944.904** | 18→**20** | `2 × 1,472.452`（`z01@7`、`z11@8` 各 1 发，tag `荧惑本体·z01/z11`） |
| `@1` | 289,410.279 | **292,355.183** | **+2,944.904** | 18→**20** | 同上 |
| `@3` | 419,883.667 | **422,828.571** | **+2,944.904** | 18→**20** | 同上（C3 只改 z01/z11 的 `fixAtk`/`elem`，召唤行是 `append` 段不吃 `beforeHit`） |
| `@6` | 587,673.356 | **595,815.015** | **+8,141.659** | 25→**27** | `2 × 4,070.830`（C6 +80% 与同刻 buff 生效） |

`Σ逐行 Δ = 整轴 Δ`（`2×1,472.4521080115712 = 2,944.9042160231424`；`2×4,070.8295 = 8,141.659`），
其余 4,2xx 行与另外 59 角色 232 段逐位不变。

> 注：**新档仍含手写 `z21@10`**（`t=10, z21, 2,742.783`）—— 因为指纹轴是测试台输入、按纪律不动（§5.1）；
> 官方预设 4 张 rotation 的手写行已在 §5 删除。两者不矛盾：指纹轴守的是「手写 z21 通路 + 召唤通路都还在」。

`evcov-pre.json`：景燃 `@0/@1/@3/@6` 四段按「**同键替换**」重录（`fpFrom → fpTo`、`cum`、`rows`），
总数仍 **93**；`C672/C678` 的判据形状（`fpFrom ≠ fpTo`、当前值恰等于重录值、其余段严格相等）**一字未改**，本批两处均 PASS。

---

## 9. 指定检查读数

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (762 项)**；C778（新）PASS；C758、C761–C768 全 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威(verified) 漂移 0／未核(pending) 漂移 0／exempt 1；闸0 ✓、闸1b 三处逐字相等、闸1c verified 144、闸2 **19/19**；7,821 ms |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425｜逐位一致 425｜差异 0｜准入 293/293** |
| `… --default-vs-explicit-off` | 0 | **425｜差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `… --admission --check` | 0 | **CHECK PASS**；resources=293、supported=293、blocked=0、sha256 `9e4b7fb3…dfad26` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、逐字节还原 |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；bytes=669131 |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（23,200 ms） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0** / 检查项 **29/29** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（630 条 rules，含通用块 14 条） |
| `node _scripts/migrate-fingerprint.mjs` | 0 | 合计 **4,253 行** / 差异 **0** |
| `… --vs-archive <新档>` | 0 | 差异 **0** |
| `git diff --check` | 0 | 工作树无输出（`data/机制-状态.js` 保持 CRLF，未做行尾转换） |
| `node --test _scripts/resource-model-adapter.test.mjs` | 1 | 本批新增的 `oncePerAction` 三臂用例 **PASS**；**1 红为既有** `B1e`（55 vs 56 包，`b536820e` 同红） |

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-jingran-yinghuo-integration\`
（`build.log`、`vs-source-archive.log`、`vs-old-archive.log`、`archive-out.log`、`schema-check.log`、`default-vs-explicit-off.log`、`8787-verification.json`、`verify-all-1.log`、`verify-all-2.log`）
与 `C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-jingran-yinghuo-integration\*.log`（含 `summary.json` / `metrics.json`）。

---

## 10. 九闸终验

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-jingran-yinghuo-integration --vs-archive _scripts/fingerprint/archive/fp-archive-dmg-jingran-yinghuo-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**；4,253 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**；显式存档 `fp-archive-dmg-jingran-yinghuo-integration.json` / 差异 0 / exit 0 |
| baseline-run | **PASS**；1254/1254 / 闸0 ✓ / 闸2 19/19 / exit 0 |
| test-engine | **PASS**；762 项 / exit 0 |
| schema-check | **PASS**；H=0 / W=72（S3 71 / S4 1）/ exit 0 |
| audit-duplicates | **PASS**；⑥=0 / ⑦=0 / exit 0 |
| audit-role-branches | **PASS**；真分支 0 处 / exit 0 |
| phase-fields | **PASS**；踩点 0 条 / exit 0 |
| domtest | **PASS**；9/9 支 / 失败 0 / exit 0 |
| 汇总 | **9 通过 / 0 失败 / 0 跳过**；114.0 s |

三轮一致：
① `verify-all-1.log` —— 提交前预跑（工作树有本批改动）；
② `verify-all-2.log` —— 实现提交 `776b0098` 的**干净工作树**复跑：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 114.0s`；
③ `verify-all-3.log` / `verify-all-4.log` —— 文档提交后的**干净工作树**再跑：`9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 113.5 s / 114.4 s`（与②逐项相同，只差文档行）。
生产件三份完全相同（同一 `776b0098` 的代码/数据/基准/指纹）；末笔文档提交只含本报告与 `_memory/WORKLOG.md`（文档行，不参与任何闸的判定）。

`test-engine@sandbox` 按派单「无需受限档」未跑：`skipLedger 1`、`countsAsPass=false`、
`remediation=由独立受限令牌子会话补验`。**跳过 ≠ 通过**，本批不以完全访问档结果冒充受限档。

机器证据：`_work\verify\dmg-jingran-yinghuo-integration\summary.json`、`metrics.json`（M1 9/9、M3 19、M4 762）。

---

## 11. 构建、dist 与 8787

### 11.1 构建

`cd ui-v2 && npm run build`：exit 0，**226 modules transformed**，Vite 单文件构建（gzip 767.98 kB）。
两次构建（构建前/构建后各一次）**逐字节相同** ⇒ 产物可复现。

| 项 | 实测 |
|---|---|
| `dist/index.html` 字节 | **3,808,458 B**（上一批 3,807,660 B，+798 B） |
| SHA-256 | `ef71a1a16a75e7b680997cad2f6c524992735c68ba0c7cb362e09026bb455f69` |
| SW `CACHE_VERSION`（`dist/sw.js`） | `ef71a1a16a75` |
| 产物内含本批内容 | `oncePerAction` ×9、`荧惑本体` ×1（确认新原语与新规则随 dist 出厂）；`linYdMode` ×47、`linCombat` ×7（上一批仍在） |
| 构建日志 | `.jxai\tmp\dmg-jingran-yinghuo-integration\build.log` |

### 11.2 8787 逐字节核验

8787 既有服务（PID 15220，托管 `ui-v2\dist`，`cache-control: no-store`）重建后直接提供新产物；
对两个根地址执行完整 HTTP GET 并与本地 dist 逐字节比较：

| 地址 | HTTP | 字节 | SHA-256 | 等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,808,458 | `ef71a1a16a75e7b680997cad2f6c524992735c68ba0c7cb362e09026bb455f69` | **是** |
| `http://10.114.48.130:8787/` | 200 | 3,808,458 | `ef71a1a16a75e7b680997cad2f6c524992735c68ba0c7cb362e09026bb455f69` | **是** |

机器证据：`.jxai\tmp\dmg-jingran-yinghuo-integration\8787-verification.json`（`crossIdentical=true`、`bothEqualToDist=true`、`ok=true`）。

---

## 12. 提交与工作树

- 提交：**3 笔**（`d1cf5718` cherry-pick、`776b0098` 收口、末笔文档）；全部**显式路径 `git add -- <path>`**，无 `git add -A`。
- 未入库（按派单）：`ui-v2/dist/`（构建产物）、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；
  未打包 zip；**未推送**。
- 工作树：`git status --short` 仅剩上述 4 个既有未跟踪项；tracked 全干净。
- 行尾：`data/机制-状态.js` 保持 **CRLF**；`*.mjs`/`*.js`（含 ui-v2）保持原 LF；`evcov-pre.json` 保持 LF。
- 小注：cherry-pick 带来的来源注释里有多行「行尾空格」（`git diff --check b536820e..HEAD` 会点名 166 处，全部是注释/文本，
  不是代码语义）；本批按「不改来源格式」保留，**工作树 `git diff --check` 无输出**。

---

## 13. 覆盖与鉴别力说明（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C778** | 规则形状（`skills`/`if`/`oncePerAction`/`append`/`tag`）、窗内外、同 `ev` 不重派 / 换 `ev` 各 1 段、三处改坏必红、逐字节还原 | 具体伤害数额；也不管基准轴里手写行是否还在 |
| **6 张 rotation/extra 卡** | 官方轴的绝对实数（含 `@c6` 上「本体 + C6 两条来源各召唤各的」的 25 行账本） | 非官方轴组合；`mtWear`/`mtLazy` 之外的配装 |
| **指纹 4,253 行** | 既有 60 角色 236 段不回退；手写 `z21` 通路仍被逐行守（轴保留手写行） | 官方预设轴的手写行删除**在指纹里看不见**（指纹轴不是官方轴）——那条由 6 张卡守 |
| **baseline 闸0/1b/2** | 卡文件↔manifest 完整性、C5 三方交叉、19 条反向自证 | 不判「轴是否是角色的正常打法」（那是人工核） |

改坏实测（本批）：摘 `oncePerAction` ⇒ C778 红；摘整条规则 ⇒ 窗内 0；摘 `if` 的荧惑门 ⇒ 窗外 1；
删手写 `z21` ⇒ 6 张轴必然重锁（已按 `--relock=pending` 留痕 6 条 from→to）。

---

## 14. 待裁与下一批建议

### 14.1 待裁（Wu）

| # | 议题 | 现状 / 建议 |
|---:|---|---|
| 1 | **C6【万鬼同行】与本体是否同时召唤** | 两条原文都是「召唤魑魅魍魉」，本批按**独立条款**建模 ⇒ `@c6` 同一发重击出 2 发（本体 1 + C6 1）。若实机是 1 发，需要把两条来源改成互斥（会动 `@c6` 卡与指纹） |
| 2 | **`append` 段不吃 `beforeHit` 的 `add`（既有缺口）** | 同刻同 buff：召唤 `z21` = **1,472.452** vs 手写轴行 **2,742.783**（−46.3%），根因 `Mech.hitAdds` 的 `if (!token.bhDone)`。删掉手写行后，这条缺口从「被双算掩盖」变成「官方轴只按 54% 计」——数值系统性偏低。影响面：C6 万鬼同行、景燃本体、灯灯强光穿射段等 append 族（9 角色）。建议单开批，要么按段重算 `beforeHit`，要么显式裁定并写进 119 |
| 3 | `r1`（万鬼同葬）是否也算「重击」触发面 | 现按原文只认 `z01`/`z11`；若算，加一条 `when.skills` 即多 1 发/轴 |
| 4 | `DATA_AXIS_RES_COL.景燃` 旧文案 | 仍是「命火（C2 门槛）」，已被 `resource-master-group4` 登记过时 |
| 5 | `resource-model-adapter.test.mjs` 的 `B1e` 既有红 | 断言 55 角色包、现库 56（+4 通用包）；`b536820e` 同红，**非本批引入**。按「计数要有来源」改断言（先确认第 56 个包是谁加的） |

### 14.2 下一批建议

1. **`append` 不吃 `beforeHit`（14.1-2）** 是现在最贵的口径缺口：删掉手写行后它直接决定景燃官方轴的绝对水平，建议优先立项。
2. **受限档补验**：本批按派单未跑 `test-engine@sandbox`；若下一批走 D 档完整发布，安排独立 `workspace-write` 子会话串行复跑并核同一批受测文件 SHA-256。
3. **UI 提示**：用户自有轴若仍保留手写 `z21`，会与本条召唤叠加（同一发算两次），建议在轴编辑页对该行给一条「已由荧惑本体自动结算」的提示（不改数字，只提示）。
4. **`B1e` 计数量纲归位**（14.1-5）：把「角色包 / 通用包 / 总数」三个量纲分开写，避免下次再被 +1 打红。
5. **景燃的 `@c6` 双来源叠加**（14.1-1）如获实机证据，可与第 1 项同批处理（两者都影响 `@c6` 卡）。