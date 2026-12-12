# dmg-g6-readers-integration · 组6 剩余读者 + 清宵 W-27 集成验收

> 日期：2026-12-12
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`213a3697`（`docs(fix-h3-n3-integration)`）
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-g6-readers`（分支 `parallel/dmg-g6-readers`，起点 `668063a3`）
>
> 来源提交：`d3efe475`（实现，81 文件）／`861debdb`、`7b1497f4`（报告补正），基于 `668063a3`
>
> 派单（2026-12-12 10:58）：按序 cherry-pick、冲突停止；保留逐层 `deep`、删除静态 `qing_lock`；C780/C781/C782 保留；
> `data` 按角色块合并；包/准入/runtime verify/selftest 从合并后数据重算；98 清单同步哈希并跑 lint；指纹合并 10 段生成新档（旧档保留）；
> WORKLOG 保留主库历史；指定检查 + 九闸 + build + 8787 双地址字节核验；只提交必要文件、禁 `git add -A`、不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `213a3697`（主库起点）→ `d3efe475` = **`66374b32`**（80 文件，+1369 −1506）、`861debdb` = **`696a64db`**（1 文件，+3 −2）、`7b1497f4` = **`ab771b49`**（1 文件，+2） |
| 冲突 | **2 处，均在派单预授权范围**：`_memory/WORKLOG.md`（认领表，取主库历史 + 追加 lane 认领行）、`_scripts/resource-model-admission.json`（生成件，取主库后 `--admission --write` 按合并后数据重算）；**代码/数据/引擎语义层零冲突**（`data/机制-状态.js`、`鸣潮伤害模拟器.html` 自动合并成功） |
| W-27（ADR-10） | **保留逐层 `deep`（`rules[10]`，8 个 code）＋删除静态 `qing_lock`**；`comp/清宵~赞妮` 两张卡由 ×1.433333 → **×1.000000**（`expectRange [1,1]`），守「队友一口都不吃」；C782 反向：塞回旧条目必 ×1.433333 |
| 炽霞【加麻加辣】 | `stack.加麻加辣`（0~30 层 / 逐层 10s / 每层 atk +1%），e11 每发命中 +1 层（有弹才叠），C5 改 `resGate:{res:"加麻加辣",min:30}`；官方轴 @c5 只有 1 层 ⇒ C5 不成立 |
| 清宵三资源 | 【琴心】/【剑韵】/【心剑意】`gen:"unknown"` + `genWhy`，生成量走轴级输入 `qingQinHit`/`qingJianHit`/`qingXinHit`（默认 0，不猜数）；天心空明 ×2 拆两条纯 `axisVal`；新增 `res.tantai`（昙体仙身）门 |
| 引擎缺口（同批） | `TL.preloadBuffs` 补 `if (b.resGate) continue;`（状态门条目不许 t=0 预加载）；`ENGINE_OPEN_BRIDGES.source.line` 11861 → **11868**，合并后引擎实测仍为 11868 ✓ |
| 资源模型 | 55 包 / **311 资源** / 准入 **311 supported / 0 blocked**（sha256 `ddc21e29…`）；内联包 **725,058 B**（`--write` 报 `changed=false`，与来源一致） |
| 核心读数 | test-engine **774**（+3）｜baseline **1254/1254**（漂移 0）｜ui-v2 **462/462**｜runtime **425 轴 0 差**｜默认=显式关闭 **425/0**｜selftest **7/7/265**｜schema **H=0/W=72**｜phase-fields **676 条 0 踩点**｜lint **0/0/29**｜文档 **11/0**｜路径 **350/0** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（`skipLedger 1` = 按派单「无需受限档」未跑 `test-engine@sandbox`，跳过 ≠ 通过），耗时 121.7 s |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,896,755 B**（H3/N3 档 3,880,752，**+16,003 B**） |
| dist SHA-256 | `e192c6f748198cab2e60fc9d353203ff539b61aeef29fa09399c55e656dc8596` |
| SW 版本 | `e192c6f74819`（= dist sha256 前 12 位，`dist/sw.js` 的 `CACHE_VERSION`） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,896,755 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额（同一份最终生产件）

| 指标 | 主库起点 `213a3697` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 771 | **774** | **+3** | 来源新增 C780（炽霞层数）/C781（清宵三资源）/C782（W-27 去双算），断言体一字未改 |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 只有 `comp/清宵~赞妮` 两张改口（重锁留痕），其余 1252 张逐位不动 |
| `ui-v2` 测试 | 462/462 | **462/462** | 0 | 来源只改 `resourceModelRuntime.test.js` 的计数口径（309→311），未增支 |
| runtime 轴 / 准入 | 425 / 309 | **425 / 311** | 0 / **+2** | 清宵 `tantai`（flag）+ 炽霞 `加麻加辣`（stack） |
| 角色资源总量（含通用块） | 316 | **318** | +2 | 同上 |
| 内联包 | 713,876 B | **725,058 B** | **+11,182 B** | 2 条资源 + 6 条规则 + 3 条轴级输入 + 新 stack 投影 |
| 准入冻结件 sha256 | `d61f6b2d…` | **`ddc21e29…`** | 哈希变 | 合并后 `source.data`/`source.engine` bytes+sha 随合并树变化，计数仍 311/311/0 |
| 指纹 `rebaselined` | 94 | **104** | **+10** | 清宵 @0/@1/@2/@3/@6 ＋ 炽霞 @0/@1/@3/@5/@6 |
| `dist/index.html` | 3,880,752 B | **3,896,755 B** | **+16,003 B** | 数据/引擎/测试外的 UI 与内联包随合并树重打 |

---

## 2. 提交映射与工作区

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `213a3697` | 主库起点（`fix-h3-n3-integration` 收尾） |
| `d3efe475` | **`66374b32`** | `feat(dmg-g6-readers)`：炽霞【加麻加辣】真层数 + 清宵三资源未知生成 + W-27 删静态 `qing_lock`（ADR-10）+ `TL.preloadBuffs` 补 `resGate` 门（80 文件，+1369 −1506，含 C780/C781/C782、98/103 清单、ADR-10、指纹 10 段重锁、准入与内联包重算） |
| `861debdb` | **`696a64db`** | `docs(dmg-g6-readers)`：报告补提交号与提交后复跑读数 |
| `7b1497f4` | **`ab771b49`** | `docs(dmg-g6-readers)`：报告补前提（`node_modules` / `echo_final2.json` 不入库） |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 集成登记（`_work/` 用 `git add -f`） |

- 拉取方式：主库 `git fetch` 本地路径 `C:\002START\ww-parallel\lane-dmg-g6-readers`（lane 为 `--no-hardlinks` 独立 `.git`，无 alternates），再按序 cherry-pick；fetch 只用于把提交对象带进主库对象库，不推不改来源分支。
- 起点 `git status --short`：4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`）；tracked 全干净。

### 2.1 冲突与处理口径

| 文件 | 冲突形态 | 处理 | 结果 |
|---|---|---|---|
| `_memory/WORKLOG.md` | 认领表：主库有 `fix-h3-n3-integration` 及更早集成行，来源侧是 `668063a3` 的旧表 | `git checkout --ours` 取主库 → 追加来源 lane 认领行（`dmg-g6-readers`） | 主库历史逐字保留 |
| `_scripts/resource-model-admission.json` | 生成件：`source.data`/`source.engine` 的 bytes/sha256 两侧不同 | `--ours` 取主库 → `node _scripts/resource-model-runtime-verify.mjs --admission --write` 按合并后数据重算 | 311/311/0、sha256 `ddc21e29…`、`--check` PASS |

- 自动合并成功且逐块核对：`data/机制-状态.js`（来源 +195 行落在 炽霞 `res`→`stack`、清宵 `res`/`rules`/`hint`；主库 H3/N3 的 34 行纯文案改口两者互不重叠 ⇒ 并集）、`鸣潮伤害模拟器.html`（来源 `TL.preloadBuffs` 的 `resGate` 跳预加载与主库 `attach` 的 `srcRow` 分处 10016 与 13925 行，互不重叠）。
- 语义等价自证：`git diff lane-tip..HEAD -- data/机制-状态.js` = **34 行**，全部是 H3/N3 的标题/提示文案；`--write` 重算内联包报 `changed=false`、`--admission --write` 后 `--check` PASS ⇒ 合并树与来源树在资源模型面上等价。

---

## 3. W-27 裁定（ADR-10）与落地

| 项 | 原文（`_scripts/_appfeng-cache/1413.json` skill[2]/skill[7]） | 改前引擎 | 判定 |
|---|---|---|---|
| 受益面 | 「受到**清宵**以下技能伤害加深 2% …」+ 5 类点名技能 | 静态 `qing_lock`：`skill:"a01"` / `zone:"deep"` / `team:true` / **无技能白名单** | 越界（发全队、放大全部技能） |
| 数值 | 按**真实层数**：每层 2%，前 7 层每层再 +5%（0 链 1 层 = 7%；2 链满 25 层 = 85%） | 静态 `value:0.65` = 「15 层满配」上限值 | 恒上限（低层偏大、2 链封顶） |
| 并存 | 只应有一份 | 逐层 `rules[10]` 与静态条目并存 ⇒ 清宵本人**双算**、队友白吃 65% | 不得继续双算 |

- 裁定：**保留逐层 `deep`，删除静态 `qing_lock`**（全文 `_memory/ADR.md` 的 ADR-10，随 `d3efe475` 落地）。
- 落地：`data/增益-BUFFS.js` 删条目并在原位留原文依据注释；`DATA_STATES.清宵.rules[10]` 的 `add:"0.02*target.心识锁定 + 0.05*min(7,target.心识锁定)"` 与 8 个 code（`z01/a11/a12/a13/a14/s11/z11/r1`）逐字未动。
- 基准改口：`comp/清宵~赞妮/z13/withMate`、`withMate-c4` → `expectRange [1,1]` + `expectExact 1`；`targetBuffIds` 少 `qing_lock`。
- 守门：C782 —— 全库 `qing_lock` 条数 **0**；逐层规则形状逐字；队友臂（清宵 `a01` vs `z11` → 赞妮）**逐位相同 12,335.689**；反向塞回旧条目 ⇒ 赞妮 **17,681.154 = ×1.433333**（被删掉的那份双算），摘掉后逐位复原。
- 未改：清宵本人逐层加深、凝识/清邪剑诀/万物和鸣/心识锁定上限（C73/C571/C657/C682 仍守）；`机制交流/112` 与旧报告里「W-27 未改」的记述属历史记录，按惯例不改，以 ADR-10 与本报告为准。

---

## 4. 数字归因（逐段 / 逐行）

### 4.1 官方轴（`migrate-fingerprint` 4253 行 / 差异 0）

**炽霞（`e11@7.0` 之后每层 atk +1%，官方轴只排 1 发 e11 ⇒ 1 层）**

| 段 | 改前 cum（旧指纹档） | 改后 cum | 差额 | 逐行归因 |
|---|---:|---:|---:|---|
| `炽霞@c0` | 83,263.446 | **83,588.332** | **+324.886** | e21@7.8 +42.198、空1@9 +3.108、s1@10 +32.799、e21@11 +42.198、r1@12 +153.450、延1@15 +51.133（谐1/q 无 dmg） |
| `炽霞@c1` | 91,507.179 | **91,876.042** | **+368.863** | 同上按 1 链 e21 必暴档放大 |
| `炽霞@c3` | 91,507.179 | **91,876.042** | **+368.863** | 与 c1 同值（该轴 C2/C3 无额外写口） |
| `炽霞@c5` | 91,507.179 | **91,876.042** | **+368.863** | 官方轴 1 层 ⇒ **C5「满 30 层 +30%」不成立**（改前 needFlag 手工门也是关的） |
| `炽霞@c6` | 92,374.585 | **92,748.075** | **+373.490** | C6「轰轰后全队普攻 +25%」t=7.8 已开，1 层 atk 摊到普攻行 |

**清宵（删 `qing_lock`：a01 之后 15 秒内、清宵全部技能 ×1/1.65）**

| 段 | 改前 cum | 改后 cum | 差额 | 差异行数 |
|---|---:|---:|---:|---:|
| `清宵@c0` | 1,997,601.415 | **1,393,325.313** | **−604,276.102** | 23 |
| `清宵@c1` | 2,408,083.047 | **1,662,527.609** | **−745,555.438** | 24 |
| `清宵@c2` | 2,644,885.505 | **1,873,161.044** | **−771,724.461** | 24 |
| `清宵@c3` | 2,958,011.891 | **2,098,572.297** | **−859,439.594** | 24 |
| `清宵@c6` | 4,615,613.026 | **3,387,613.345** | **−1,227,999.681** | 25 |

- 逐行机制（生产 `runAxis` 探针）：`a01@5.0` 之后每一行（`a01/a02/a03/a04/a11~a14/空1~空4/s01/s11/z01/z11/r1/延1/q`）都恰好吃 ×1.65；0 链 `a01` 行 5,302.456 → 8,749.052、`z11@17` 207,929.137 → 298,636.479；链越高双算越重（c1 起 5.0 行的 `a9` 追加行 79,059.431 → 130,448.061）。差异只来自 `qing_lock` 这条支路，`buffIds` 逐行只少这一个 id（`buffs` 少「心识锁定15层·伤害加深+65%(队友集谐干涉)」），其余 id/时序/行数全同。
- 炽霞段差异行数：每段 **8 行**（6 条吃 atk 的伤害行 + 2 条只改 `buffIds` 的行）。

### 4.2 基准卡（`baseline-run` 1254/1254、权威漂移 0）

`manifest.relock.oldValues` 记 **1 个文件 / 12 个数值路径**（两张 comp 同属 `cards/清宵.json`）：

| 路径 | from | to |
|---|---:|---:|
| `comps[0].expect.targetDmg` / `targetParts[0].dmg` | 131,558.588 | **91,785.062** |
| `comps[0].expect.targetBuffIds` | `qing_lock/wp:zan:0/…` | `wp:zan:0/…`（少 `qing_lock`） |
| `comps[0].expect.ratio` / `expectRange[0..1]` | 1.433333 / [1.35, 1.55] | **1** / **[1, 1]** |
| `comps[1].expect.targetDmg` / `targetParts[0].dmg` | 131,558.588 | **91,785.062** |
| `comps[1].expect.targetBuffIds` | 同上 | 同上 |
| `comps[1].expect.ratio` / `expectRange[0..1]` | 1.433333 / [1.40, 1.47] | **1** / **[1, 1]** |

`reason`（写进 `manifest.relock.reason`）：「dmg-g6-readers（W-27·ADR-10）：删静态 qing_lock（a01 触发 / deep +65% / team:true）后，comp/清宵~赞妮 两张卡由 1.433333 回到 1.000000（原文只加深清宵本人 5 类技能）；炽霞【加麻加辣】接真层数但官方轴无 e11 行 ⇒ 0 漂移」；`relock.history` 保留最近 10 条（主库 9 条 + 本批 1 条，`mode=pending`）。

**重锁做法（避免把旧值写成「无漂移」）**：`git checkout 213a3697 -- _scripts/baseline/cards/清宵.json` 把该卡还原到改前值，再在合并后树上跑
`node _scripts/baseline-gen.mjs --chars=清宵 --relock=pending --reason="…"`
⇒ `oldValues` 由生产写方现算 from→to，`manifest.engine.htmlSha` = 合并后引擎 `3a753238…`、`engine.git` = `ab771b4`；其余 59 张卡不重生成（不刷 60 个 `generatedAt`/`engine` 戳记）。`testBaseline` 三处仍逐字相等（`plan_jin 1,134,033`、`plan_zanfei 2,496,994`）。

---

## 5. 资源模型 / 准入 / 运行时（从合并后数据重算）

| 项 | 主库起点 | 合入后 | 差额 |
|---|---:|---:|---:|
| 角色包 | 55 | **55** | 0 |
| 角色资源（admission） | 309 | **311** | **+2**（清宵 `tantai`、炽霞 `加麻加辣`） |
| 资源总量（含通用块） | 316 | **318** | +2 |
| 内联包 | 713,876 B | **725,058 B**（`--write` → `changed=false`） | +11,182 B |
| 准入冻结件 | `d61f6b2d…` | **`ddc21e29…`**（311/311/0） | 源锚随合并树刷新 |

- 重算命令链：`node ui-v2/build/resourceModelPackages.js --write` → `changed=false bytes=725058`；`node _scripts/resource-model-runtime-verify.mjs --admission --write` → `WROTE … resources=311 supported=311 blocked=0`；随后 `--check` **PASS**、`resourceModelPackages.js --check` **PASS**。
- 引擎桥接证据：`ENGINE_OPEN_BRIDGES` 的 `source.line` 11868 在合并后引擎上实测命中 `const _consumeArm = function (ev, t) {`（主库 H3/N3 的 `srcRow` 改动在 13925 行，不影响该行号）。

---

## 6. 指纹（合并 10 段，新档，旧档保留）

| 项 | 值 |
|---|---|
| fixture `_scripts/fingerprint/evcov-pre.json` | `rebaselined` **94 → 104**（+10：清宵 @0/@1/@2/@3/@6、炽霞 @0/@1/@3/@5/@6，每条带 `why` 与 `fpFrom/fpTo/cum/rows`） |
| 新档 | `_scripts/fingerprint/archive/fp-archive-dmg-g6-readers-integration.json`（3,026,713 B，tag `dmg-g6-readers-integration`） |
| 旧档 | `fp-archive-fix-append-beforehit-integration.json` 原样保留 |
| 自洽 | `node _scripts/migrate-fingerprint.mjs` ⇒ 命中 **4253 行 / 差异 0** |
| 对新档 `--vs-archive` | **差异 0 / exit 0**（九闸内） |
| 对旧档 `--vs-archive`（交付差异证据） | 未登记差异 **160 行** / 硬失败 **170 条**，全落在 10 段：清宵 c0/c1/c2/c3/c6（23/24/24/24/25 行）＋炽霞 c0/c1/c3/c5/c6（各 8 行）；其余 224 段逐位相等 |

---

## 7. 98 近似清单的 lint 测试台输入重锁（显式 review，不是「为绿灯改哈希」）

`机制交流/98-近似机制清单.md` 是 lint `harnessInputs` 之一（C401 按 id/name 与数据表对账）。本批按「缺口消失就删条目 / 现状改写」动了 28 行（`qing_xinjian` 整条移出 `DATA_APPROX`；`chx_heat` 现状改写），哈希必须同步。按配置 `reviewPolicy` 走三步：

1. **改测试**：C401 下界 `o.n >= 27` → **26**、C434 `o.n === 27` → **26**（与「条目移出」同批；判据本身没放宽，仍是「清单规模只许增不许被悄悄改小」的下界）。
2. **归因**：数据侧删除/改写理由见 §4 与 98 号 §9.1/§9.4；模型面 `anomalies 26→31`、`axisInputs 39→42`。
3. **重锁**：`_scripts/agent-text-lint.config.json` 的 `harnessInputs["机制交流/98-近似机制清单.md"]` = **383,560 B / `DECB2195CAA4819CBD99FB440422547051C20C8233B11D06BB847B7331E52704`**；实测文件 383,560 B，sha256 逐字相同（大写比对一致）。

---

## 8. 指定检查读数（合并后最终件）

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (774 项)**；C780/C781/C782 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威漂移 0 / 未核 0 / exempt 1；闸0 ✓ 60 卡 / 429 轴（425 输出轴 + 4 方案）/ 295 单技能 / 181 对比 / 288 注入；闸1b 三处逐字相等；闸1c verified 144（4 人工 + 140 legacy）；闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | **H=0 / W=72**（S3 71 / S4 1）；`BUFFS 527 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 425 ｜ 逐位一致 425 ｜ 差异 0 ｜ 准入 311/311** |
| `… --default-vs-explicit-off` | 0 | **425 ｜ 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `… --admission --check` | 0 | **CHECK PASS**；resources=311 / supported=311 / blocked=0 / sha256 `ddc21e29…` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | classes=7 passed=7 failed=0 axes=265；七项改坏必红、包与结果逐字节还原 |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | **PASS**；bytes=725,058 |
| `cd ui-v2 && npm test` | 0 | **tests 462 / pass 462 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0** / 检查项 **29/29**（`--strict-path-refs` 同绿） |
| `node _scripts/agent-text-lint.mjs --selftest` | 0 | **16/16 PASS, 0 FAIL** |
| `node --test _scripts/agent-text-lint.test.mjs` | 0 | 全通过（0 fail） |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（676 条 rules，含通用块 14 条） |
| `git diff --check` | 0 | 无输出（`-c core.whitespace=cr-at-eol` 同样 exit 0） |

**提交后复跑（提交树上，`cd5cd71c`）**：`test-engine` **774**、`baseline-run` **1254/1254**（权威 0 / 未核 0 / exempt 1）、`schema-check` **H=0 / W=72**（S3 71 / S4 1）、`agent-text-lint --strict-path-refs` **0/0/29** —— 与提交前逐项相同，判据未因提交动作漂移。

---

## 9. 九闸

```powershell
node _scripts\verify-all.mjs --final --metrics --tag dmg-g6-readers-integration `
  --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（指定新档） |
| baseline-run | PASS｜1254/1254 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜774 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1） |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 |
| audit-role-branches | PASS｜真分支 0 处 |
| phase-fields | PASS｜踩点 0 条 |
| domtest | PASS｜9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 121.7 s**；明细 `_work\verify\dmg-g6-readers-integration\*.log`（含 `summary.json`、`metrics.json`）。

---

## 10. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2 && npm run build` → **226 modules / exit 0**（vite 6.4.6 + singlefile） |
| `ui-v2/dist/index.html` | **3,896,755 B** |
| SHA-256 | `e192c6f748198cab2e60fc9d353203ff539b61aeef29fa09399c55e656dc8596` |
| SW `CACHE_VERSION` | `e192c6f74819`（`dist/sw.js`，= sha256 前 12 位） |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **200**，3,896,755 B，sha256 同 dist，**逐字节相等** |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **200**，同字节 / 同哈希 |

- `dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` **均未入库**（与既有批次一致）。

---

## 11. 覆盖面与鉴别力（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C780**（炽霞层数） | 声明形状（max 30 / dur 10 / `decay:"layer"` / 每层 0.01）、生成（+1 / 0 弹不叠 / 35 发夹 30）、逐层 atk（e21 ×1.008929）、11.1 s 到期回基、C5 阈值（29 层无 / 30 层有 / 0 链无）、三处反向（摘 gain / 摘 buff / 摘 resGate）+ 逐字节还原 | 满层 60% atk 在真实配装下的绝对值（由基准卡/指纹外推） |
| **C781**（清宵三资源） | `gen:"unknown"` + `genWhy`、默认 0、三组触发点、天心空明 ×2 / `z11` 后 ×1、昙体仙身门（琴心 0 / 剑韵 0 / 心剑意 10）、上限 100、五条 gain 全摘 ⇒ 0、还原逐位 | 「官方每次给多少点」本身（原文没给：不猜，玩家输入） |
| **C782**（W-27） | 全库 0 条 `qing_lock`、逐层规则形状（8 code + 表达式）、队友臂逐位相同、塞回旧条目必 ×1.433333 | 清宵本人层数加成（C73 另守） |
| **1254 张基准卡** | 既有卡不回退；两张 comp 改口后守「队友不吃」 | 炽霞官方轴无 e11 ⇒ 层数在卡里结构性看不见（由 C780 守） |
| **指纹 4253 行 / evcov fixture** | 逐行账本与重录值一致（224 段严格相等） | 改动的 10 段以 `rebaselined` 显式登记（不是静默放过） |
| **runtime 425 轴双跑** | 已准入资源与 legacy 逐位一致；默认开启 = 显式关闭 | 「层数该不该满值起手」是产品口径（本批默认 0） |
| **domtest 9/9 支** | UI 侧生产件行为（含 H3/N3 的台账来源行与轴起手值首行） | 单点数值差（由 baseline/指纹守） |

改坏实测（来源批已在 lane 上做完、合并后由 C780/C781/C782 常驻复验）：摘 e11 `gain` ⇒ 0 层（C780 红）；摘 `stack.加麻加辣.buff` ⇒ atk 不涨（红）；摘 C5 `resGate` ⇒ 29 层也 +30%（红）；摘清宵五条 `gain` ⇒ 三条资源全 0（C781 红）；把 `qing_lock` 塞回 ⇒ 队友 ×1.433333（C782 红）。全部还原后逐字节复绿。

---

## 12. 工作树与提交

- 提交前 `git status --short`：待提交 7 项 + 4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117…`）。
- 显式路径提交（无 `git add -A`）：`_memory/WORKLOG.md`、`_work/dmg-g6-readers-integration.md`、`_scripts/baseline/cards/清宵.json`、`_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md`、`_scripts/resource-model-admission.json`、`_scripts/fingerprint/archive/fp-archive-dmg-g6-readers-integration.json`。
- 未提交：`ui-v2/dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；**未推送**。
- 行尾/编码：`data/机制-状态.js` 保持 **CRLF**（`git -c core.whitespace=cr-at-eol diff --check` 干净）；`*.mjs`/`*.js`（含 ui-v2）保持原 LF；`resource-model-admission.json`、内联包保持生成器单行格式。

---

## 13. 待裁 / 下一批建议

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 清宵【心剑意】`init:0`（W-28：是否默认满值） | **本批不动**。原文只给上限 100 与获取条件，没有「进战自带」；Wu 的「默认满值」口径是否扩到它仍未拍。现状：轴行「前置」+ 轴级 `qingXinHit` 两条入口并存。 |
| 2 | 清宵【天心空明】的「对目标额外累积偏谐值」与「切换角色提前结束强化」 | 本批只接「效率 +100%」（×2）；偏谐值累积与切人结束仍由既有 `z01Boost` 口径承担，未新增。 |
| 3 | 炽霞「累计消耗 30 发 ⇒ 轰轰」「消耗完毕退出咔咔压制」 | 按 W-01 不建吞技能门（只作诊断）；若要「自动替换 e21」需另拍。 |
| 4 | 炽霞【加麻加辣】的**轴行**起手入口 | 现在只能战斗内生成（排 30 发 e11 才能满层）。若 Wu 要「起手 30 层」做对比，需先拍「层数是否可手填」。 |
| 5 | 清宵【凝识】上限 C2 25 层 与逐层 deep 的联动 | 删静态条目后，2 链 25 层只会体现在逐层 deep（0.02×25 + 0.05×7 = 0.85）——与原文一致，但**高链清宵绝对值明显高于旧静态 65% 封顶**。 |
| 6 | `qing_lock` 历史文档残留 | `机制交流/112` §7.x 与 `_work/dmg-res-g6-integration.md` 仍按「未改」记述（历史记录，按惯例不改）；以 ADR-10 + 本报告为准。 |
| 7 | 受限权限档复跑 | 本批按派单「无需受限档」未跑 `test-engine@sandbox`（`skipLedger 1`），需要时由 `workspace-write` 子会话只读复跑，项数应与 774 一致。 |

---

## 14. 复现

```powershell
# 数据/引擎断言
node _scripts\test-engine.mjs

# 基准卡（含重锁留痕）
node _scripts\baseline-run.mjs

# 结构契约 / 近似项 / 轴级输入
node _scripts\schema-check.mjs
node _scripts\phase-fields.mjs

# 资源模型（生成件 → 准入 → 运行时）
node ui-v2\build\resourceModelPackages.js --check
node _scripts\resource-model-runtime-verify.mjs --admission --check
node _scripts\resource-model-runtime-verify.mjs
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off
node _scripts\resource-model-runtime-selftest.mjs

# 指纹（旧轴 + 事件轴；新档/旧档）
node _scripts\migrate-fingerprint.mjs
node _scripts\migrate-fingerprint.mjs --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json
node _scripts\migrate-fingerprint.mjs --vs-archive _scripts\fingerprint\archive\fp-archive-fix-append-beforehit-integration.json

# UI
cd ui-v2 ; npm test ; npm run build

# 文档/路径
node _scripts\agent-text-lint.mjs --root . --json --strict-path-refs
node _scripts\agent-text-lint.mjs --selftest
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json

# 九闸
node _scripts\verify-all.mjs --final --metrics --tag dmg-g6-readers-integration --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json --json
```