# dmg-r5-guanzhu-card · C2【贯珠】输出轴基准卡（守住新接的 337.98% 追加段）

> 日期：2026-12-12｜lane：`C:\002START\ww-parallel\lane-dmg-r5-form-c`
> 分支：`parallel/dmg-r5-guanzhu-card`（先 `fetch` 主库到 `f29e4198` 再 checkout；主库工作树未碰）
> 克隆：沿用 `--no-hardlinks` 的独立 `.git`（无 alternates）；`.git` 的 `--git-common-dir` = `.git`
> 依据：`机制交流/113-新测试编写规范.md`（§4「卡必须落在能表达该行为的卡型上；单技能卡表达不了 append 时，用输出轴卡守」）、
> `_scripts/_appfeng-cache/1610.json` mingzuo[1]【戛剑棹歌而远】C2 段原文逐字
> 边界（按派单）：**只补基准卡 / manifest / 指纹档**；`data/` 一位未动、准入 JSON 未重写、**未改任何生产机制**；不跑九闸/build/8787；不推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 新卡 | **`_scripts/baseline/rotations/秧秧·玄翎.guanzhu@c3.json`**（id `rotation/秧秧·玄翎@c3.guanzhu`，链 3，extra 机制卡，`verified: pending`，5,092 B，sha256 `2adf516c…`） |
| 卡真的触发了追加段 | `expect.hits` = **5 击**，其中 **2 发 `z52`**（337.98% / 重击 / 湮灭）：`a01` 后一发、`a11` 后一发；中间的 `a04` **没有** z52（貫珠已被「召唤后移除」）⇒ 同一张卡里自带对照 |
| 轴数 | **426 → 427**（输出轴）；轴卡 **430 → 431**（其中预设方案 4 张不变）；`manifest.files` **491 → 492** |
| baseline-run | **1255 → 1256/1256 通过**，权威(verified) 漂移 **0**、未核(pending) 漂移 **0**、exempt 1 |
| test-engine | **821/821 通过**（`C745` 已同步为 **轴 427**；`C247` 轴卡链号口径：431 张 / 问题 0） |
| fingerprint | 新档 `_scripts/fingerprint/archive/fp-archive-dmg-r5-guanzhu-card.json`（3,027,755 B，tag `dmg-r5-guanzhu-card`）；**4253 行 0 差异**；`--vs-archive` 新档 **0**；对上一档（`fp-archive-dmg-r5-readers.json`）**0 差异** ⇒ 本批**没动任何角色行为**，只动了卡网 |
| admission check | **PASS**（`resources=412 supported=412 blocked=0`，sha256 `db060206…`）—— 与起点同一份，本批没碰资源 |
| runtime verify | 轴 **427** 条 / 与 legacy 逐位一致 **427** / 差异 **0**；默认=显式关闭 **427/0** |
| 生产机制 | **0 改动**（`data/机制-状态.js`、`data/角色-技能.js` 均未出现在 diff 里） |

---

## 1. 为什么必须是「输出轴卡」

| 卡型 | 能不能看见 C2 贯珠的 337.98% | 依据 |
|---|---|---|
| 单技能卡（`case/…`） | **不能** | 单技能卡走「一键一算」通路；C2 的伤害是 `DATA_STATES['秧秧·玄翎'].rules` 里的 **`append`** 规则，只在 `runSimulation` 里追加。与 C1【抗坠】同一格（`baseline-gen.mjs` 里 v453 的注释已先例说明） |
| 输出轴卡（`rotation/…`） | **能** | 输出轴真跑 `runSimulation`，追加段作为独立命中行进 `expect.hits`（`sid: "z52"`） |

`113 §4`：「卡必须落在能表达该行为的卡型上；单技能卡表达不了 `append` 时，用输出轴卡守。」

---

## 2. 卡面（逐行）

原文（`1610.json` mingzuo[1]【戛剑棹歌而远】C2 段，逐字）：
> 「秧秧·玄翎每次脱离战斗状态或恢复意识后，处于非战斗状态达到4秒时，触发一次以下效果：
> ·获得贯珠，上限1层，施放普攻·苍剑式、普攻·羽剑式时，召唤玄翎之影·贯珠攻击目标，
> 造成秧秧·玄翎攻击337.98%的湮灭伤害，此次伤害为重击伤害。召唤玄翎之影·贯珠后移除贯珠。
> ·回复2点【苍翎】。·重置【绝息】、【流岚】的获取冷却时间。」

| # | t | 行 | 触发的东西 | 读数（`expect.hits`） |
|---:|---:|---|---|---|
| 1 | 0.5 | `a01`（普攻·苍剑式） | 进战那拍（`on:"enter"` 规则）已给 1 层贯珠 ⇒ 召唤玄翎之影·贯珠 | `a01` **2157.454** ＋ `z52` **19914.231** |
| 2 | 1.5 | `a04`（普攻·苍剑式第 4 段） | 贯珠已被上一行「召唤后移除」⇒ **不召唤**（对照行） | `a04` **10281.338**（只有主体） |
| 3 | 2.5 | `event: revive`（恢复意识） | 同一条 C2 规则的第二个入口 ⇒ 再得 1 层（顺带 +2 苍翎、重置绝息/流岚 ICD） | 事件行，0 命中（`expect.events` 记 1 条） |
| 4 | 3.5 | `a11`（普攻·羽剑式） | `when.skills` 的另一半（羽剑式那一家）⇒ 再召唤一次 | `a11` **4405.417** ＋ `z52` **38830.765** |

| 汇总字段 | 值 |
|---|---|
| `expect.cum` | **75589** |
| `expect.cumRaw` | **75589.207** |
| `expect.hitCount` | **5** |
| `expect.eventCount` | **1** |
| `expect.effTotal` | 0 |
| 面板 | `ylhc`（羽落空尘之歌）+ 专武「天之苍苍」，与她的其余 13 条轴同一套 |
| `verified` | **pending**（`baseline-gen` 只能产出 pending；置位只走 `baseline-verify.mjs` 登记入口，本批不做） |

---

## 3. 这张卡的牙齿（反向自证，引擎级实测）

同一组 4 行、同一链，**逐处改坏 → 判红 → 还原**（探针 `.jxai\tmp\r5c\probe_gz.mjs` / `probe_gz2.mjs`，裸面板 ⇒ 绝对值与卡面不同，只比结构与命中数）：

| 改坏处 | 命中数 | 结构 | 结论 |
|---|---:|---|---|
| **不动**（@c3） | **5** | main,z52,main,main,z52 | 卡面 |
| 摘 `append` | **3** | main,main,main | 追加两发消失 ⇒ `hitCount` 与 `cum` 双红 |
| 摘 `take: { 贯珠: all }` | **6** | main,z52,main,**z52**,main,z52 | 贯珠不被移除 ⇒ `a04` 也多一发（对照行失效） |
| 摘 `if: res.贯珠 > 0` | **6** | 同上 | 没贯珠也召唤 |
| 摘 `chainMin` 并跑 **@c0** | **3** | main,main,main | 0 链白吃 ⇒ 链门被摘会被抓到 |
| **还原** | **5** | 与起点**逐位相同**（`cum` 26268.922220335608 两遍一致） | 复绿 |

> ⚠ **本卡的鉴别力缺口（如实登记）**：卡落在 **@c3**，所以**对 `chainMin:2` 这道链门本身没有鉴别力**（3 链满足门）。
> 0 链那半边由 `test-engine C818` 的「摘 enter ⇒ 0 层 ⇒ 1 击（不追加）」反向臂守；本卡只守「C2 条款成立时**真的追加、且只追加一次**、且 `a04` 那一行**不追加**」。

---

## 4. 为什么是 `@c3` 而不是派单字面的 `@c2`

| 依据 | 内容 |
|---|---|
| 派单原文 | 「新增 `rotation/秧秧·玄翎.guanzhu@c2`（**或项目现有等价命名**）」 |
| 项目口径 `C247` | 「轴卡链号口径（主卡 0/1/3/6·extra 可 4·不重复）」：**extra 机制卡的链号只准 0/1/3/4/6**。首版按字面做了 `@c2`，`C247` 当场判红（`秧秧·玄翎.guanzhu@c2.json 链不在 0/1/3/4/6 里`） |
| 为什么不放宽 C247 | 那是验收口径（`113 §5`：不为变绿放宽），改它等于给所有卡网开口子 |
| 换 3 链的代价 | **零**：C2 条款是 `chainMin:2`，3 链同样成立；C3「额外附加 1 层虚湮」只体现在目标层数与 `buffIds`（本例两行 `z52` 的 `buffIds` 里都没有 `yy_c3_deep`），**不碰贯珠那条规则**；实测卡面 5 击结构与 @c2 一致（只有绝对值随链变） |

---

## 5. 本次改动面（只动卡网，不动机制）

| 文件 | 性质 | 内容 |
|---|---|---|
| `_scripts/baseline-gen.mjs` | 声明 | 秧秧·玄翎 `rotationExtra` 末尾新增一条 `tag: "guanzhu"`（`chains:[3]`、4 行、逐字 `why`），+34 行 |
| `_scripts/baseline/rotations/秧秧·玄翎.guanzhu@c3.json` | **新卡** | 5,092 B，sha256 `2adf516ca3e47eba8823ec9939e9ccfd596104aaccb9ac2493c71cc64fd6fec2` |
| `_scripts/baseline/cards/秧秧·玄翎.json` | 重新生成 | **只变戳记**（`generatedAt` / `engine.git` / `engine.htmlSha`），**数字一位未动** |
| `_scripts/baseline/manifest.json` | 重新生成 | `counts.rotations` 430 → **431**、`files` +1（新卡 sha）、`秧秧卡`/`manifest` 自 sha 更新、`relock` 记一枚「pending/无差异」标记（上一枚 `dmg-r5-readers` 记录原样进 `history`，未丢） |
| `_scripts/baseline/report/manual-checklist.md` | 重新生成 | 待人工核 **1255 → 1256**，新增那一行就是本卡 |
| `_scripts/test-engine.mjs` | 判据同步 | `C745` 的轴数 426 → **427**、读数串「430 张轴卡」→「431 张轴卡」（+9 行注释说明） |
| `_scripts/fingerprint/archive/fp-archive-dmg-r5-guanzhu-card.json` | **新指纹档** | 3,027,755 B（tag `dmg-r5-guanzhu-card`） |
| **`data/**`** | **不动** | `git status` 里没有 `data/` 任何文件；`resource-model-admission.json` 亦未重写（check PASS 用起点那份） |

---

## 6. 测试读数（本 lane 实跑，命令 + 末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/baseline-run.mjs` | 闸0 **60 角色卡 / 431 轴卡（输出轴 427 + 预设方案 4）/ 单技能 295 / 对比 181 / 注入 288 / exempt 1**，`manifest.counts` 六项逐项相等、文件面 491 个全部在位并可解析；汇总 **1256/1256 通过**（权威漂移 0、pending 漂移 0、exempt 1）；闸1b 三方交叉 ✓、闸1c verified 144（人工 4 + 历史升格 140，棘轮未动） |
| `node _scripts/test-engine.mjs` | **全部通过（821 项）**；`C745`＝「轴 427（431 张轴卡 − 4 张无 rows 预设方案卡）｜差异 0｜准入 supported 412/412」；`C247`＝「轴卡 431 张 / 问题 0」 |
| `node _scripts/migrate-fingerprint.mjs --archive-out … --archive-tag dmg-r5-guanzhu-card` | 新档落盘 3,027,755 B；合计 **命中 4253 行 / 差异 0 行** |
| `… --vs-archive <新档>` | **差异行 0 == 登记行 0**，全部逐条打印，累计逐轴相等 |
| `… --vs-archive <上一档 fp-archive-dmg-r5-readers.json>` | **差异 0 行**（4253 行）⇒ 本批对 56 个指纹角色**零行为变化** |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **427** 条 / 逐位一致 427 / 差异 **0** / 准入 supported 412/412 |
| `… --default-vs-explicit-off` | 轴 427 / 差异 0（默认臂 compiled=1·effective=1；关闭臂 1·0） |
| `… --admission --check` | **CHECK PASS** `resources=412 supported=412 blocked=0 sha256=db060206…` |
| `node _scripts/schema-check.mjs` | S0/S0b/S1/S2/S5 **H0 W0**、S3 **H0 W71**、S4 **H0 W1** ⇒ 结构契约通过 |
| `node _scripts/agent-text-lint.mjs` | PASS（errors 0 / warnings 0 / failedChecks 0） |
| `node _scripts/doc-code-drift-check.mjs` | 检查 11 份文档，违规 0 |
| `node _scripts/check-paths.mjs` | 扫描 352 个代码文件，违规 0 |
| `cd ui-v2 && npm test` | **482/482 通过**（fail 0 / skipped 0 / todo 0，40.5 s）—— 起点 `f29e4198` 的基线套件数；本批没碰 `ui-v2/**` |

**计数口径（113 §10）**：
- 「轴 427」= `baseline-run` 闸0 输出轴计数，取自 `node _scripts/baseline-run.mjs` 的闸0 行，批次 `dmg-r5-guanzhu-card`（起点 `f29e4198`）；
- 「1256/1256」= 同一命令末行「汇总：」条数（卡数，含 1 张 exempt 计在「不适用」里）；
- 「821 项」= `test-engine` 末行「全部通过（N 项）」—— 起点 `f29e4198` 本身已是 821 项（主库并入的其它批次带来 8 项），**本批只把 `C745` 的 426 改成 427**，没有新增/删除 C 号；
- 「4253 行」= `migrate-fingerprint` 末行的指纹命中行数（56 个指纹角色 × 4 链的 hit 行），**不含**基准卡网。

---

## 7. 待裁 / 已知缺口

| # | 项 | 说明 |
|---|---|---|
| A | 要不要再补一条 **@c0 的无追加对照轴** | 现在是 427（用户指定）。严格成对（链 0 无 / 链 N 有）要再来一张 @c0 同轴卡 ⇒ 428。当前 0 链那半边由 `C818` 的摘 enter 臂守（断言级，不是卡级） |
| B | 「一定时间内短按普攻可再次施放」的多发连打 | 原文的连打窗口（时长未给）未建模，卡里用「a01 → a04（已无贯珠）→ revive → a11」表达「一次获得只能召唤一次」，不猜窗口 |
| C | 本卡 `verified` = pending | 机器生成只能 pending；要成权威须 `node _scripts\baseline-verify.mjs --card=rotation/秧秧·玄翎@c3.guanzhu --by=… --ref=…` 人工登记（本批不做） |
| D | `manifest.relock` 记了一枚空的 `pending` 标记 | 这是 `baseline-gen` 在「无 verified 数值变动」时的既有行为；上一枚 `dmg-r5-readers` 记录完整保留在 `history[1]`（`oldValues` 2 条未丢） |

---

## 8. 提交与边界

- 提交：`parallel/dmg-r5-guanzhu-card` 分支上的**唯一提交**（父 `f29e4198`；提交号见 `git log -1 --format=%H`—— 本报告随该提交入库，写死哈希会因为 amend 而自相矛盾），**未推送**。
- 提交方式：**显式路径** `git add -- <每个文件>`（`_work/` 被 `.gitignore` 忽略，报告用 `git add -f`）。
- 提交内容（9 个文件）：`_scripts/baseline-gen.mjs`、`_scripts/baseline/rotations/秧秧·玄翎.guanzhu@c3.json`（新增）、`_scripts/baseline/cards/秧秧·玄翎.json`、`_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md`、`_scripts/test-engine.mjs`、`_scripts/fingerprint/archive/fp-archive-dmg-r5-guanzhu-card.json`（新增）、`_memory/WORKLOG.md`、`_work/dmg-r5-guanzhu-card.md`。
- **没碰**：`data/**`（生产机制）、`ui-v2/**`、`_scripts/resource-model-admission.json`、主库工作树（主库 HEAD 仍是 `f29e4198`，它的 8 个未提交改动是别的会话的）。
- 工具输入：`baseline-gen` 要读 `<WS>/.jxai/tmp/echo_final2.json`（官方推荐json，gitignored）——本克隆没有，**从主库只读复制**了一份 73,553 B 到本 lane 的 `.jxai/tmp/`（不入库、不影响主库）。
- 起终点：`f29e4198`（主库 `main`，含收尾批集成 `0eeb6f21` / 报告 `f4cc5350`）→ 本分支提交。
