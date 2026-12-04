# 并行第二波集成 · 五路合入（lane-h/i/j/k/l）＋ 全量重生成 ＋ 两档验收

> 派单：数字助理 2026-12-05 05:16（Wu 已授权并行第二波；本会话为**唯一集成会话**）。
> 主仓库 `C:\002START\鸣潮伤害模拟器2`，起点 HEAD `eaa36b11a80c8ee06cea62851de5a1891251b02a`（v593 docs）。
> 五路独立克隆在 `C:\002START\ww-parallel\lane-{h,i,j,k,l}`，共同基点 = `eaa36b1`。
> 只在主仓库操作：从各克隆 `git fetch` 后**逐层 cherry-pick（h→i→j→k→l）**，每层先跑 `test-engine` / `baseline-run` / `schema-check` 再合下一层。
> **不动** `_export/`、`ui-v2.zip`、`ui-v2/dist`（本批**不构建** dist）；仓库无远程，未推送。

## 0. 结论（先看这张）

| 项 | 结果 |
|---|---|
| 合入顺序与提交 | `5e239e5`(h feat) → `0bada21`(h docs) → `b3e77a1`(i) → `8db8177`(j) → `9465590`(k-1) → `252b7dd`(k-2) → `fabd2e5`(l) → **`05d24cd`(全量重生成)** |
| `test-engine` | 638 → **644 项**（+C642/J-114、+C643/J-116、+C644/P0-1b、+C645/J-47、+C646/J-117、+C647/zan_set5_crit），**编号一位未改** |
| `baseline-run` | 1187 → **1189/1189 · 权威漂移 0 / 未核漂移 0 / exempt 1**（闸0 ✓ 60/365/296/**179**/288/1｜闸1b 三处逐字｜闸2 19/19） |
| `schema-check` | **S0~S5 H=0**（W 73 = S3 72 / S4 1），`结论：结构契约通过` |
| 指纹 | **4025 行**；新存档 `_backup\wave2\post\fp-archive-wave2.json`（tag `wave2`），对自身 **差异 0**；对 wave1 旧档 **113 行 / 128 硬失败**（**全部**归因于 lane-l 的 `zan_set5_crit`，逐行见 §6） |
| `verify-all` | `--tag wave2-final --vs-archive _backup\wave2\post\fp-archive-wave2.json` ⇒ **9 通过 / 0 失败 / 0 跳过 · 40.6s**（唯一缺项 = `test-engine@sandbox` 固定 `[SKIP]`，由受限令牌档补齐，见 §7） |
| 预设 KPI | **`plan_jin` 1,091,341 一位未动**；`plan_zanfei` **2,291,162 → 2,294,977**（lane-l 有意机制差）；参考轴 `plan_zanfei_50s_ref` **5,279,478 → 5,283,294**、`plan_jin_60s_ref` 3,777,087 未动 |
| 冲突 | 4 处真冲突（`test-engine.mjs` 尾块 ×4、`_memory/WORKLOG.md` ×1、`鸣潮伤害模拟器.html` onlyCoop 判据 ×1、生成件 3 个）——全部按语义解，无「选边」；另加 **1 处集成胶水**（`TL.record` 的 `coop` 认 `coopOverride`，见 §4.3） |
| 编号说明 | 派单写「112 号新增 §7.116」，但 **§7.116 已被 lane-l 自己占用**（赞妮回执，随 `fabd2e5` 入库）⇒ 集成回执落 **§7.117**，§7.116 保留原样（不重排，避免与 lane-l 的提交/报告交叉失效） |

## 1. 五路内容与各自的「自家闸」（集成前，克隆内）

| 路 | 内容 | 自家四闸 | 自家指纹 |
|---|---|---|---|
| **lane-h** | **J-114** 今汐【韶华共济】协同桶判据 `h.auto` → `h.coop`（账本行新增 `coop: sd.coop \|\| ev.coop`）；**J-116** 卡卡罗 C6 猎杀影**段级** `append.coop:true`（`onlyCoop` 改读 `_coopHit`） | 640 / 1187 / H=0 | 4025 / 差 0 |
| **lane-i** | **P0-1b** 千咲 6 链【虚无绞痕·终焉】两半从「`chain:6` 整场常驻」收成**真窗口**（规则 ⑥b：`pre` + `anyChr` + `if:"!auto && t <= res.jiaoUntil"` + `thisHit`）；静态 2 条删（539→537）；新增成对卡 `c6win`/`c6expire` | 639 / **1189** / H=0 | 4025 / 差 0 |
| **lane-j** | **J-47** `forNext.requireSkill`（技能码 glob，先用于 `ygyczy_p5_next_{chr}` = `"变*"`）；`schema-check` S3/S5 新硬契约 | 639 / 1187 / H=0 | 4025 / 差 0 |
| **lane-k** | **J-117** 坎特蕾拉 `a23` 额外 3 协同（`followUp` + `coopMult` 手填）+ 变11 前 3 段协同（`coopSegments` + 逐段结算 + `coopOverride`）；**J-120** 最小修复（`ui-v2\build\autoSourceTrace.js` 的 `srcSkill` 锚点 1→2 处，改 `replaceAll`） | 639 / 1187 / H=0 | 4025 / 差 0 |
| **lane-l** | **zan_set5_crit** 改按【烈阳余烬】触发/刷新（删静态技能白名单，`DATA_STATES_GENERIC.yongzhu_p5_crit_ember`，`afterEffects` + `res.ember>0` + `thisHit`）；引擎 0 行 | 639 / 1187 / H=0 | 4025 / 113 行有意差 |

## 2. 逐层合入回执（每层三闸，全部实跑）

| 层 | 提交 | `test-engine` | `baseline-run` | `schema-check` |
|---|---|---|---|---|
| **h** | `5e239e5` (+`0bada21` docs) | **640** exit 0 | **1187/1187** · 漂移 0/0 · exempt 1 · exit 0（闸0 60/365/296/**177**/288/1｜闸1b ✓｜闸2 19/19） | 结构契约通过 exit 0 |
| **i** | `b3e77a1` | **641** exit 0 | **1189/1189** · 漂移 0/0 · exit 0（对比 **179**） | 结构契约通过 exit 0 |
| **j** | `8db8177` | **642** exit 0 | **1189/1189** · 漂移 0/0 · exit 0 | 结构契约通过 exit 0 |
| **k** | `9465590` + `252b7dd` | **643** exit 0 | **1189/1189** · 漂移 0/0 · exit 0 | 结构契约通过 exit 0 |
| **l** | `fabd2e5` + `05d24cd`（重生成） | **644** exit 0 | **1189/1189** · 漂移 0/0 · exit 0 | 结构契约通过 exit 0 |

日志：`.jxai\tmp\wave2\L-{h,i,j,k,l}-{te,base,schema}.txt`、`gen-full.txt`、`verify-wave2-final.txt`。
每层判据都是「**上一层绿 → 再合下一层**」；k 的两笔提交是同一路的两个阶段（`a23` 先、`变11` 后），两笔合完后才跑闸。

## 3. 冲突清单与语义解法（不选边）

| # | 文件 | 冲突性质 | 解法（按语义） |
|---|---|---|---|
| 1 | `_scripts\test-engine.mjs` | **4 次**（h/i/j/l 各自在文件尾追加测试块；k 的追加由 second commit 叠加） | 按「分段拼接」解：`C641` 之后依次 **C642 → C643 → C644 → C645 → C646 → C647**，每块自带 `let cXXX`/`try`/`add()`，块间无共享变量 ⇒ 顺序拼接语义等价；`node --check` + 全量 644 项实证。**编号一字未改**（派单指定） |
| 2 | `_memory\WORKLOG.md` | j 与 l 各自在「进行中」表加一行（都带表头副本） | 只留**一份**表头 + `lane-j` 行 + `parallel/l` 行（两行都是「✅ 完」），历史行不动 |
| 3 | `鸣潮伤害模拟器.html`（`Engine.Buff` 的 `onlyCoop` 消费点） | h 写 `_coopHit`（`sd.coop \|\| opts.coop`）；k 写 `opts.coopOverride != null ? opts.coopOverride : sd.coop` | **合成一个判据**（唯一出处）：`_coopHit = opts.coopOverride != null ? opts.coopOverride : (sd.coop \|\| opts.coop)` —— 三个来源的优先级：**逐段覆盖 > 段级 append > 技能条**；消费点只写 `if (b.onlyCoop && !_coopHit) continue;`（不许在消费点再写一遍，否则两处判据分叉） |
| 4 | `_scripts\baseline\cards\千咲.json` · `manifest.json` · `report\manual-checklist.md` | i 与 l 都重生成过（i 加 2 张成对卡、l 改赞妮口径） | **取 HEAD（lane-i）版 → 再全量重生成**：生成器 `_scripts\baseline-gen.mjs` 已自动合入两路 spec（`c6win/c6expire` + lane-l 的赞妮改动）⇒ 由生成器一次产出两半，避免手拼 JSON。同理 `rotations\*`、其余 20 张 comp 卡也先回 HEAD 再重生成（**这样 `manifest.relock.oldValues` 的 from 才是「改前真值」**，见 §5） |
| — | `data\机制-状态.js` | 自动合并（h 的 `append.coop`、i 的规则 ⑥b、l 的 `yongzhu_p5_crit_ember` 三处相隔） | 核过三处都在（`append.coop:true` / `ch__6_effectdeep_8`+`ch__6_vuln_9` 规则侧 / `yongzhu_p5_crit_ember`） |
| — | `data\增益-BUFFS.js` | 自动合并（i 删两条静态、j 加 `requireSkill`、l 删赞妮白名单） | 核过：静态表 `ch__6_effectdeep_*` 0 条、`requireSkill:"变*"` 在、`zan_set5_crit` 无技能白名单 |

## 4. 集成胶水（本批唯一的「额外代码」，1 处 3 行）

### 4.1 为什么需要

`coop` 现在有**三个消费点**，两路各自只改了自己那一个：

| 消费点 | 读什么 | 来自 |
|---|---|---|
| `Engine.Damage.hit` 的 `onlyCoop`（协同伤害 +80%） | `_coopHit`（`sd.coop` / `opts.coop` / `opts.coopOverride`） | lane-h + lane-k |
| `TL.triggerBuffs` 的 `_evCoop`（协同命中触发 `onCoopHit`） | `ev.coopOverride` → `sd.coop` | lane-k |
| `TL.record` 的账本 `coop`（**韶光协同桶** + 测试取证 `hits[].coop`） | `sd.coop \|\| ev.coop` | lane-h |

若不补，`变11` 前 3 段在**损伤侧**是协同（吃 +80%）、在**账本侧**不是（不计韶光）—— 同一份原文两种判据。

### 4.2 改法

```js
// TL.record（账本唯一落账点）
coop: !!(ev.coopOverride != null ? ev.coopOverride : (sd.coop || ev.coop)),
```

与 `_coopHit`、`_evCoop` **同一优先级**（逐段覆盖 > 段级 append > 技能条），三处不许分叉。

### 4.3 实测影响

`baseline-run` **1189/1189 · 漂移 0/0**、`test-engine` **644** 全绿、指纹 **差 0**（对 wave2 新档）—— 现有卡网没有「坎特蕾拉 + 今汐」的轴，本胶水**结构性不可达**，只保证语义一致（属 D396「条件不达 ≠ 没改」）。

## 5. 全量重生成与基线归因

### 5.1 重生成

```
node _scripts\baseline-gen.mjs --relock=verified --reason="wave2 集成：…（五路）"
```

- **生成器输出**：60 角色 / 296 单技能 / **179 对比** / 288 注入 / **365 轴**；`plan_jin 1091341`｜`plan_zanfei 2294977`｜`plan_zanfei_50s_ref 5283294`｜`plan_jin_60s_ref 3777087`。
- **数字变化 = 17 个文件**（其余 49 个仅 `generatedAt` / `engine` 刷新）：
  - 11 张卡：`丽贝卡 / 千咲 / 嘉贝莉娜 / 奥古斯塔 / 椿 / 清宵 / 菲比 / 赞妮 / 达妮娅 / 锁暝 / 露西`（含赞妮的 comp 卡 target/solo 绝对数 + 千咲的 `c6win/c6expire` 新卡）
  - 6 条轴：`rotation/赞妮@c0/c1/c3/c6`、`plan_zanfei`、`plan_zanfei_50s_ref`
- **`manifest.relock.oldValues` 逐项留痕**（from = 重生成前的真值，to = 现值），例：
  - `rotation/赞妮@c0`：`expect.cum 284892 → 250935`、`hits[2].dmg 22935.018 → 19912.864`（12 项）
  - `rotation/plan_zanfei`：`expect.kpi 2291162 → 2294977`
  - `rotation/plan_zanfei_50s_ref`：`expect.kpi 5279478 → 5283294`
  - `cards/赞妮`：102 项（含 `buffIds` 移除 `zan_set5_crit`）
  - 共 **17 个文件、`relock.mode=verified`、`history` 保留 10 条**。
- **与 lane-l 自己的重生成逐值对拍**：`cards/千咲` 除 lane-i 的 2 张新卡（`c6win`/`c6expire`）外**同 id 0 差异**（4 张 vs 2 张，common id = 2 张，diffs = 0）；其余 10 张卡 + 4 条轴**数值 0 差异** ⇒ 两路语义在生成器层面确实可叠加。
- **★ 两张新卡的绝对值被 lane-l 影响、比值不动**（可叠加性的第二个证据）：`comp/千咲~赞妮/z13/c6win` 在 lane-i 单路是 `67337.673 / 45871.189`，合并后是 `58464.57 / 39826.73`（两边同除 `1.151768893` = lane-l 撤掉的暴击期望因子），**比值 1.467973143 与单路 1.467973132 到 1e-8 一致**；`c6expire` 同理（`55516.098 → 48200.727`，比值 1.210260722）。⇒ 赞妮的暴击窗口径与千咲的终焉窗**正交**，只等比缩放不改判据。

### 5.2 为什么「先回 HEAD 再重生成」

`RELOCK_OLD` 是在生成**之前**对磁盘旧卡做的快照（`baseline-gen.mjs:5594`）。若先把 lane-l 的成品 JSON 合进来，`relockDiff` 会认为「没变化」⇒ `oldValues` 空（lane-l 自己那版只剩 2 条，就是这个原因）。先回 HEAD 再重生成，`oldValues` 才是逐项 from→to（本批 **17 条**）。

## 6. 指纹归因：vs wave1 旧档 **113 行 / 128 硬失败**（全部有意）

判据：`migrate-fingerprint --vs-archive _backup\wave1\post\fp-archive-wave1.json`；日志 `.jxai\tmp\wave2\fp-vs-wave1.txt`。

| 维度 | 数字 |
|---|---|
| 差异行 | **113**（登记 0 / 未登记 113） |
| 硬失败 | **128** = 113 行 + **15 条轴累计**不等式 ⇒ 无额外隐性失败 |
| 命中轴 | **15 段**：`千咲` 链 0/4/6（各 7 行）、`赞妮` 链 0/1/3/6（各 21 行）、`达妮娅（聚爆）` 链 0/1/3/6（各 1 行）、`达妮娅（集谐）` 链 0/1/3/6（各 1 行） |
| 归因（唯一根因） | **lane-l 的 `zan_set5_crit`**：33 行**移除**该条（`buffIds` 少 `zan_set5_crit`）＋ 80 行**只改显示名**（`暴击+20%(附加光噪后15s)` → `烈阳余烬触发暴击+20%(15s)`，id 与数字一位不动） |
| 伤害方向 | **0 行升 / 30 行降**；降的两档比值**恰为两个常数**：**20 行 × `1.151768893`**（= C647 记的暴击期望比 `1.151768892610425`，即整段失去 +20% 暴击窗）、**10 行 × `1.013835878`**（暴击已被基值抬高后的稀释比） |
| 无暗行 | **15/15 轴**都满足 `Σ(逐行 dmg 差) == Δ累计`（|残差| < 1e-6） |
| 千咲那 21 行**不是** lane-i 的 | 千咲轴的攻击者是**赞妮 `z13`**（`wp:zan:*`），lane-i 的终焉窗口只作用于**千咲自己**的命中 ⇒ 该轴结构性看不见；21 行全是「赞妮旧白名单窗被撤」 |
| 0 行的三路 | lane-h（今汐/卡卡罗）、lane-j（forNext）、lane-k（坎特蕾拉）在指纹轴里**条件不达**（无对应队伍），鉴别力由 C642~C646 承担 |

新存档：`_backup\wave2\post\fp-archive-wave2.json`（tag `wave2`，60 角色 / 234 段轴 / **4025 行**）。wave1 旧档保留不动。

## 7. 验收（两档串行）

### 7.1 完全访问档

```
node _scripts\verify-all.mjs --tag wave2-final --vs-archive _backup\wave2\post\fp-archive-wave2.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **4025 行 / 差异 0** / exit 0 |
| vs-archive | **差异 0** / exit 0 |
| baseline-run | **1189/1189** / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | **644 项** / exit 0 |
| test-engine@sandbox | `[SKIP]`（需独立受限令牌子会话，跳过≠通过） |
| schema-check | **H=0**｜W 73（S3 72 / S4 1）/ exit 0 |
| audit-duplicates | ⑥=0 ｜ ⑦=0 / exit 0 |
| audit-role-branches | 真分支 0 处 / exit 0 |
| phase-fields | 踩点 0 条 / PASS / exit 0 |
| domtest | 9/9 支 / 失败 0 / exit 0 |

⇒ **9 项：9 通过 / 0 失败 / 0 跳过｜40.6s**；明细 `_work\verify\wave2-final\*`。
**提交后复跑** `--tag wave2-final-commit` ⇒ **同为 9 通过 / 0 失败 / 0 跳过 · 40.6s**（`git status` 除既有未跟踪 `_export/`、`ui-v2.zip` 外干净）⇒ 入库的是绿树。

### 7.2 受限令牌档（workspace-write，工作区 = 项目根）

见 §8（子会话回执，四道闸 + 11 件受测文件哈希跑前/跑后逐位比对）。

## 8. 受限令牌档回执（子会话 `e68cbf3064ac0c69b1`，`workspace-write`，工作区 = 项目根，HEAD `05d24cd`）

| 闸 | 退出码 | 末行 / 结论 | 与期望 |
|---|---|---|---|
| `node _scripts\test-engine.mjs` | **0** | `全部通过 (644 项)`，FAIL 0 | ✅ |
| `node _scripts\baseline-run.mjs` | **0** | `汇总：1189/1189 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条 ｜ 用时 5260 ms` / `结论：✓ 全绿（退出码 0）`；闸0 六项逐项相等、闸1b 三处逐字、闸2 19/19 | ✅ |
| `node _scripts\schema-check.mjs` | **0** | `结论：结构契约通过`（S0~S5 H=0） | ✅ |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\wave2\post\fp-archive-wave2.json` | **0** | `合计：命中 4025 行（阈值 \|Δ\| < 1e-9）｜差异 0 行` / `结论：✓ 与存档逐行等价（差异行 0 == 登记行 0）` / `逐位等价 ✅` | ✅ |

**11 件受测文件 sha256 跑前 / 跑后逐位相同（11/11）**；日志 `.jxai\tmp\wave2-sandbox\{te,base,schema,fp,pre-hash,post-hash}.json`：

| 文件 | sha256 | 字节 |
|---|---|---|
| `data\机制-状态.js` | `36476E2C00E08E803DA309502688FC09A9DD4656ED01553D200BE070DDC503B8` | 739,275 |
| `data\增益-BUFFS.js` | `057CFCE200035175CE15A09509908B11655E6198DC31D80053BFC734DA62C96C` | 305,908 |
| `data\角色-技能.js` | `BAEC294EC3E5960B70C6C73D51B4AB1D1BF4AEAE70FDECC0F9D10AB279E1F700` | 1,004,560 |
| `鸣潮伤害模拟器.html` | `8D160C4262BB7B689FBB175EC25028B37AB223027CD998D38CC1AF1CD4B09ECD` | 1,180,458 |
| `_scripts\test-engine.mjs` | `4B9720133CA5693738EBD5A9C68C0324A32641C884A050E02CE6C34268C589E4` | 3,039,487 |
| `_scripts\schema-check.mjs` | `DF06E3CDBEEBBB80AB9F6DD94197EF0B5526565A9032F8B8F2B801A8887E4137` | 166,436 |
| `_scripts\baseline-gen.mjs` | `E5FA38BE87D04E208B9D47DB4CBF617392B2C8E76E53B5CE4B1A912213E58176` | 499,884 |
| `_scripts\baseline\manifest.json` | `0499207ADAFFA4A9E6A1A361E88122C79F64AB9255B5962AE2BC994C0429E4E5` | 512,987 |
| `_scripts\baseline\cards\千咲.json` | `E085D34F52B470EBF88F039044BEAE53D494779EF735BDE02A100B2B6D4E2C4F` | 60,168 |
| `_scripts\baseline\cards\赞妮.json` | `3F9993B6CB74CD45C4E285199FE0FF9EECD6FEFEDFFF31EF3C24F671E4F151F6` | 87,039 |
| `_scripts\baseline\rotations\plan_zanfei.json` | `715DACBA99D4E16623C47720AC83E91C316778DCF53106FA366A06D4764E54A1` | 438 |

- **唯一跳过项**：**C454 的「CLI 退出码」子判据** —— 受限令牌下 `spawnSync` 被拒（`EPERM spawnSync C:\Program Files\nodejs\node.exe`），该子判据**跳过 ≠ 通过**；三条拒绝路径（缺 `--by` / 缺 `--ref` / 空话 `ref`）的**函数级**判据仍逐条硬判并通过，本项总判 `PASS`。CLI 层已由完全访问档补齐（三条 `退出码=2`）。
- `te.err.txt` 里的 `[bundle] 整包快照有 1 个文件被序列化护栏拒绝：__测试-缺全局.js` 是**预期的负向夹具**（护栏按契约拒绝），与本批无关。
- 与完全访问档**项数一致**：644 / 644；baseline **1189 / 1189**。
- **跑测窗口内 HEAD 变过一次**（本会话的 docs-only 提交）：`05d24cd` → 本会话的 docs-only 提交（amend 前身不留在祖先链上，按 05d24cd 说）。判据有效性：① 11 件受测文件跑前/跑后**逐位相同**（5:32 再核一次仍相同）；② 五道闸**不读**这些文档（全库只有 `pack.mjs` / `afyg/*` / `gen_set_recommend.py` 等生成器读 AGENTS/MEMORY，均不在闸路径上）；③ `baseline-run` 按设计重写 `_scripts\baseline\report\manual-checklist.md`，`git hash-object` 与 `HEAD:` 比对为**同一 blob**（`8d98098c…`）⇒ 无实质变化。收尾 `git status` 干净，只剩未跟踪 `_export/`、`ui-v2.zip`。

### 8.1 顺带核对（**不属本批闸**，如实记）

`node --test --test-isolation=none ui-v2\tests\` ⇒ **89 项 / 75 通过 / 14 失败**。**不是本批引入**：同一批 7 个失败文件在 **lane-k 自己的克隆**（= `eaa36b1` + lane-k 单路）跑出**同样的 13 项失败**（`blaze` 4 + `bridge` 3 + `buffTrace` 1 + `followUps` 1 + `importAxisCard` 1 + `planStore` 2 + `rotationRender` 1，另 1 项在手机渲染文件）；其中 `planStore` 的期望值是**陈旧常量 1,089,427**（现 `plan_jin` = 1,091,341），`rotationRender` 报 `Cannot assign to read only property 'matchMedia'`（环境问题）。lane-k 的 **J-120 修复已把「全红」降到 14 红**（`replaceAll(...,2)`）。九道闸里**没有** ui-v2 测试（domtest 是 `_vendor\domtest` 另一套），故不影响本批 9/9；本批**未改** ui-v2 测试、**未构建** `dist`。

## 9. 待裁 / 新登记（本批**只登记不改**）

| 编号 | 内容 | 来源 |
|---|---|---|
| **J-121** | **追加段不驱动事件级协同触发**：`TL.triggerBuffs`/`lateTrig` 跑在命中之前且首行 `if (ev.auto) return`；append 段没有自己的事件 ⇒ 卡卡罗穿 `gtgzzq` 时两段猎杀影**不开** `gtgzzq_p5b` 的攻击窗、也不进 `_coopHist`（`probWin` 原料）。C643 ② 已把现状钉住 | lane-h §8-1 |
| **J-122** | **千咲绞痕「获得路径」仍是宽口径**：规则 ① 写「任意命中即刷新」（原文列 4 条来源）⇒ 终焉窗的**开窗时机**继承同一近似；且**未建**「绞痕 → 终焉」的强化两态 | lane-i §7-1/3 |
| **J-123** | **`bbfs_p5b` 的注释也写「下一个变奏技能登场」但未加 `requireSkill`**（C583 与现有卡网仍按普通「下一位」断言）；启用前需同批改断言 + 核卡网 | lane-j §4 |
| **J-124** | **坎特蕾拉 `a23` 单段 14.54% 是「玩家默认/可手填」，缺公开官方证据**（手填 0 有明确语义）；变11 的 `16.9%×3 + 118.3%` 按 Wu 口径 | lane-k 仍挂 |
| 参考 | **J-120** 已由 lane-k 在本批做掉（`replaceAll(...,2)`），92 号/112 号 §7.115 的旧登记可结案 | lane-k §「Vue 装载锚点修复」 |

98 号 **§36** 同步登记上述四条边界（`+0 / −0 条 DATA_APPROX`，全部是「缺陷/近似边界」，不是新增近似开关）。

## 10. 物料与环境

- **日志**：`.jxai\tmp\wave2\`（逐层三闸、`gen-full.txt`、`fp-wave2-archive.txt`、`fp-vs-wave1.txt`、`verify-wave2-final.txt`）。
- **指纹存档**：`_backup\wave2\post\fp-archive-wave2.json`；旧档 `_backup\wave1\post\fp-archive-wave1.json` 保留。
- **gitignored 物料**：`baseline-gen` 需要 `.jxai\tmp\echo_final2.json`（本仓已有，勿删）。
- **未做**：`ui-v2/dist` 构建（派单明确不做）、`node --test ui-v2/tests/*`（J-120 已修锚点但本批无 UI 授权；`rowOverrides.test.js` 由 lane-k 在自己克隆跑过 6/6）。
- **未改**：`_export/`、`ui-v2.zip`（全程未 add、未 commit）。

## 11. 提交清单

| 提交 | 内容 |
|---|---|
| `5e239e5` | lane-h feat：J-114 协同桶 + J-116 段级 coop（html / 机制-状态 / test-engine） |
| `0bada21` | lane-h docs：`_work\parallel-lane-h.md` |
| `b3e77a1` | lane-i：P0-1b 千咲终焉真窗口（机制-状态 / 增益-BUFFS / test-engine / baseline-gen / 千咲卡+manifest+checklist） |
| `8db8177` | lane-j：J-47 `requireSkill`（html / 增益-BUFFS / schema-check / test-engine / WORKLOG） |
| `9465590` | lane-k（1）：J-117 `a23` 3 协同 + `coopMult` 手填（角色-技能 / html / ui-v2 3 件 / test-engine） |
| `252b7dd` | lane-k（2）：变11 前 3 段协同 + 逐段结算 + `coopOverride`（8 文件） |
| `fabd2e5` | lane-l：`zan_set5_crit` 按余烬触发（机制-状态 / 增益-BUFFS / test-engine / baseline-gen / 112 号 / MEMORY / WORKLOG） |
| `05d24cd` | **全量重生成**（17 个卡/轴真实变化 + 49 个仅元数据；`relock.oldValues` 17 条） |
| 末位 docs 提交 | 本报告 + lane-i/j/k/l 报告入库 + AGENTS / MEMORY / WORKLOG / 112 §7.117 / 98 §36 |

`git add` 全程**显式路径**；仓库无远程，未推送。