# K1 队列原语 · 试点批（弗洛洛【乐声】牌型/顺序）

> 派单：数字助理 2026-12-12 17:44（「继续队列原语 K1 试点…在你的现有克隆内从 acbaffcd 新建分支 parallel/dmg-queue-k1-pilot」）。
> 工作区：`C:\002START\ww-parallel\lane-dmg-r5-system-b`（分支 `parallel/dmg-queue-k1-pilot`，起点 `acbaffcd`，`git fetch` 主库后建；`.git` 独立，无 `alternates`；**主库未动**）。
> 依据：`_work/resource-mechanics-unified-master-2026-12-11.md` §3.16/§3.17 K1（「新增 `QueueDef`：元素类型 + FIFO + 左移/右移 + 组合判定」）、`_work/resource-gap-reaudit-2026-12-12.md`、`_scripts/_appfeng-cache/1608.json`（乐声原文）、本 lane 上一批 `_work/dmg-r5-system-b.md` §9-1/§9-4。
> **范围**：只做**最小通用原语 + 首个试点**（弗洛洛【乐声】弦/管/彩）；西格莉卡【符文】、卜灵【卦象】**只登记扩展点**，不铺开。

---

## 0. 结论先行

| 问题 | 结论 |
|---|---|
| K1 要不要新造存储？ | **不用**。既有 `seq` 有序窗口（釉瑚【诗中物】在用）本身就是「带顺序的字符串 FIFO + 满则左移」，缺的只是**牌型枚举**、**与计数资源配对**、**牌型改写**、**牌型读法**。本批把它**加厚成 K1 队列**，不新增第二套状态、不改任何旧 `seq` 用户的语义。 |
| 改了多少引擎面？ | **5 处扩写 + 1 个新 op + 1 个结果字段**，全部通用（不认角色名）：`_seqOf`（新增 `types/front/back/at/has`）、`_seqInit`（`count` 配对铺种子）、`_seqPush`（新增 `type`）、`_seqConvert`（新）、`seedAxis`（轴行初值同步重铺）、结果新增 `seq` 只读视图。**没有大改引擎**，属「最小可运行试点」。 |
| 数字动了吗？ | **0 漂移**。乐声/牌型在原库里**没有任何乘区读者**（`res.乐声` 的唯一读者是它自己的 `max` 夹取与定音门）。`baseline-run` 1255/1255、`runtime-verify` 426/426 逐位一致、`admission` 404/404 不变。 |
| 未知项编了吗？ | **没编**。初始 6 枚的牌型构成原文没给 ⇒ 队列初值是 6 张 `?`（`unknown` 占位符），界面也照实显示 `?`。 |
| 吞技能了吗？ | **没有**。C3 的「依次转化」按整队一次性改写；「下一枚变彩乐」（变音符）需要 pending 标记，**本批不建**（登记）；所有替换/可得性门一律不建（W-01）。 |

---

## 1. 原语规格（K1 · 最小通用面）

### 1.1 声明（`DATA_STATES.<角色>.seq.<名单>`，新增 3 个字段）

```js
seq: {
  乐声: { max: 6, types: ["弦乐", "管乐", "彩乐"], unknown: "?", count: "乐声" }
}
```

| 字段 | 含义 | 约束（schema S5 硬错误） |
|---|---|---|
| `max` | 队列长度上限（既有字段） | ≥1 整数；声明 `count` 时**必须等于**配对资源的 `max` |
| `types` | **牌型枚举**（≥2 项、不重复、非空串） | 不声明 = 旧口径（纯字符串窗口，釉瑚那样） |
| `unknown` | 「牌型未知」的占位符 | 不能是真牌型；只在声明了 `types` 时有意义 |
| `count` | **配对计数资源**（res/stack 键名） | 必须是数字资源（不能配 flag）；开场按它的值铺 `min(max, 值)` 张 `unknown` |

### 1.2 规则动作（`_steps` 同一档次，与 `take/gain/set/clear` 同序）

| op | 形状 | 语义 |
|---|---|---|
| `seqPush`（既有，**新增 `type`**） | `{ list, type }` / `{ list, value }` | 右端进一张；超过 `max` ⇒ **左移一格**（最左被移除）。`type` 是字面量牌型（必须在 `types` 里） |
| `seqConvert`（**新增**） | `{ list, to }` | 把队列里**所有**元素的牌型改写为 `to`（含 `?` 占位——原文「所有【乐声】」没有例外） |
| `seqClear`（既有） | `["名单", …]` | 清空 |

### 1.3 表达式读法（`seq.<名单>`，新增 5 个成员）

`n` / `max` / `pairs` / `codes` / `count(x)`（既有）＋ **`types`**（牌型枚举）/ **`front`**（最左）/ **`back`**（最右）/ **`at(i)`** / **`has(t)`**。
短名（`seq.n` 等 = 第一张名单）同步带上新成员，旧写法一位不变。

### 1.4 结果只读视图（`result.seq`）

```js
seq: { 弗洛洛: { 乐声: { max: 6, types: [...], unknown: "?", entries: ["?","?","?","?","?","弦乐"] } } }
```

**只含声明了 `types` 的队列** ⇒ 釉瑚等旧 `seq` 用户的结果里**没有这个字段**（形状逐位不变，C822 ⑨ 守）。

---

## 2. 试点：弗洛洛【乐声】（原文逐字对照）

| 原文（`1608.json`） | 落点 | 数字 |
|---|---|---|
| 「【乐声】上限6枚」 | `seq.乐声.max = 6` + `res.乐声.max = 6`（S5 强制同值） | — |
| 「普攻第3段、亡与死的乐章命中目标时，可获取1枚【乐声·弦乐】」 | 规则 ①（a03/a21）`gain + seqPush{type:"弦乐"}` | — |
| 「共鸣技能稍纵即逝的梦呓、永不消逝的梦呓命中目标时，可获取1枚【乐声·管乐】」 | 规则 ②（e01/e11）`gain + seqPush{type:"管乐"}` | — |
| 「达上限时，再次获取【乐声】，所有【乐声】将左移1格，最左侧…将被移除」 | `_seqPush` 的 FIFO 溢出（枚数由 `res.max` 夹 → 恒等） | — |
| 「处于【定音】状态时，无法获取【乐声】」 | 规则 ①② 的 `if:"!res.定音"`（两账同门，队列自然不长） | — |
| C3「施放谱曲终末期间，所有【乐声】将依次转化为【乐声·彩乐】」 | 规则 ⑦（a11 + `chainMin:3`）`seqConvert{to:"彩乐"}` | — |
| 「结束指挥状态时，清除所有【乐声】」 | 三条出口（谢幕 r1 / 切回 `fieldEnter` / 24 秒到期）`clear + seqClear` 同拍 | — |

**账目同步口径**（本批最关键的一条纪律）：
- 枚数账 = `res.乐声`（不变），牌型账 = `seq.乐声`（新增）。两者由**同一批规则**同拍写：gain 与 seqPush 同条、clear 与 seqClear 同条、轴行初值 `fllLs` 与队列重铺同处（`seedAxis`）。
- 实卡验证：**430 张轴卡里 6 张用到弗洛洛，终态 `res.乐声 === seq.entries.length` 全部一致**（0 漂移、0 缺视图）。

---

## 3. 改了什么（逐文件）

| 文件 | 改动 | 行数 |
|---|---|---|
| `鸣潮伤害模拟器.html` | `_seqOf`（+types/front/back/at/has）、`_seqInit(def,res)`（count 铺种子）、`_seqPush`（+type）、`_seqConvert`（新）、`_steps` 接 `seqConvert`、`seedAxis`（配对队列同步重铺）、结果 `seq` 视图 | +88 / −5 |
| `data/机制-状态.js` | 弗洛洛：`seq.乐声` 声明；规则 ①② 加 `seqPush.type`；规则 ⑤⑥（谢幕/到期）与 J-130 两条（r1/fieldEnter）加 `seqClear`；**新增规则 ⑦** = C3 转彩乐 | +47 / −12 |
| `_scripts/schema-check.mjs` | S5 新增 K1 契约（`types`/`unknown`/`count` 三条硬错误 + `seqPush.type` / `seqConvert` 的枚举校验）；`SEQ_API` 加 5 个成员；通用块死数据判据把 `seqConvert` 算作引用 | +76 / −7 |
| `_scripts/phase-fields.mjs` | `STEPS` / `STEPS_NO_TARGET` 加 `seqConvert`（档位矩阵同口径） | +2 / −2 |
| `_scripts/resource-model-adapter.mjs` | 面外原语清单加 `seqConvert`（不进模型面，与 `seqPush/seqClear` 同档）；`ENGINE_OPEN_BRIDGES` 的 `_consumeArm` 证据行号 11869 → **11927**（本批 +58 行） | +5 / −2 |
| `_scripts/test-engine.mjs` | **C822**（K1 牌型队列，9 条子断言 + 反向臂 + 逐字节还原） | +85 |
| `ui-v2/build/factorySource.js` | ui-v2 结果契约新增 `seq: res.seq ?? {}` | +3 |
| `ui-v2/build/rowOverridesSource.js` | `rowSettings` 带出 `seq`（无 K1 队列 ⇒ `null`） | +4 |
| `ui-v2/src/rotation/resourceFlow.js` | 新纯选择器 `selectQueueFlow` / `queueFlowSummary` | +40 |
| `ui-v2/src/rotation/ResourceFlowSection.vue` | 「资源流转」区新增只读「牌型队列（轴末终态）」段（`data-queue-flow`）+ 样式 | +30 / −1 |
| `ui-v2/tests/queueView.test.js` | 新增 4 条测试（选择器 / rowSettings 透传 / SSR 渲染 / 同源） | 新文件 105 行 |
| `ui-v2/build/resourceModelPackagesData.js` | 模型包重建（数据变了 ⇒ 内联包重算） | +1 / −1 |
| `_scripts/resource-model-admission.json` | 重新冻结（source 锚点随源码变；**资源数 404 不变**） | sha `bad5f0bf…` → **`90b2ad66…`** |

---

## 4. 界面入口（UI）

> 用户口径要求：说明界面入口、输入项与输出显示处。

| 项 | 位置 | 说明 |
|---|---|---|
| 入口 | 轮次表 → 某一行 → **行检查器 → 资源流转**（`ResourceFlowSection`，`data-resource-flow` 区块内） | 只在**本行角色是弗洛洛**时出现 |
| 显示 | 表格下方新增 **「牌型队列（轴末终态）· 乐声 6/6」** 段（`data-queue-flow`） | 每张牌一格（`data-queue-cell`）；`?` = 牌型未知（虚线框 + 「其中 N 张牌型未知」提示）；标题摘要 = `乐声 n/max` |
| 输入 | **无**（只读） | 队列不进 `resourceStateOverrides` 覆盖面；初始牌型仍用既有的行输入 `乐声`（`fllLs`）控制枚数，牌型一律从 `?` 起 |
| 联动 | 改轴 → 重算 → 这一段随 `result.seq` 刷新 | 口径 = **轴末终态**（引擎只给终态；逐行快照见 §6-③） |

没有 K1 队列的角色：整段**不渲染**（老界面零变化，`queueView.test.js` 反向守）。

---

## 5. 测试读数（本批末）

| 闸 | 读数 |
|---|---|
| `test-engine` | **814 项全通过**（HEAD 813 ⇒ **+C822**）；C822 九条子断言全绿、C743 60 包/**404** 资源、C744 生成件==现编（953,553B）、C745 426 轴逐位一致 |
| `baseline-run` | **1255/1255**（verified 144 / pending 漂移 0 / exempt 1） |
| `schema-check` | **H=0 / W=72**（W 与本批无关，逐条为既有近似源） |
| `phase-fields` | **PASS**（852 条 rules / 26 档 / 46 字段，踩点 0） |
| `resource-model-runtime-verify` | **426/426 轴逐位一致**；`--default-vs-explicit-off` 同轮 |
| `admission --check` | **PASS 404 / 404 / 0**，sha `90b2ad66…` |
| `resource-model-compile` | **PASS**（64 包 / 411 资源 / 82 窗 / reconcile 0） |
| `ui-v2 npm test` | **482/482**（HEAD 478 ⇒ **+4**：`queueView.test.js`） |
| `resource-invariant-runner --check` | PASS（7 covered / 11 partial / 0 missing） |
| `check-paths` | 352 文件 / **0 违规** |
| `doc-code-drift-check` | 11 份文档 / **0 违规** |
| `agent-text-lint --json --strict-path-refs` | **29 通过 / 0 error / 0 warning** |
| 队列账漂移扫描（一次性） | 430 轴卡 → 6 张含弗洛洛 → **终态枚数==队列长度 6/6 一致** |

> 未跑（按派单）：九闸、`build`（vite build / 页面重建）、8787 服务。

---

## 6. 待裁 / 未建（逐条给原文依据与原因）

| # | 项 | 原文 | 现状 | 待裁点 |
|---|---|---|---|---|
| 1 | **「最左侧【乐声·弦乐】、【乐声·管乐】将被移除」的字面约束** | skill[2]「达上限时…最左侧【乐声·弦乐】、【乐声·管乐】将被移除」 | 实现为**通用 FIFO**：最左是哪张就移哪张（含 `?`、含 C3 之后的彩乐） | 字面读法 = 「只移弦/管」；但队列里可以有彩乐（C3 转化后）⇒ 字面读法要求「跳过彩乐找第一张弦/管」，原文没写这种选择性。**默认按 FIFO**，请拍板 |
| 2 | **变音符「下一枚获得变彩乐」** | skill[2]「激活固有技能·变音符后，施放致命组歌、永生组歌、声骸技能时，下一枚获得的乐声会变为【乐声·彩乐】」 | **未接**（要一条 pending 牌型标记：`e21/e31/q` 置位、下一次乐声获取消费并改推彩乐） | 需要新增 1 条资源（`乐声彩Next` flag ⇒ 准入 405）。本批按「不扩面」不做 |
| 3 | **逐行队列快照** | — | 界面读的是**轴末终态**（`result.seq`） | 要在 `resourceStateLedger` 里带 `seqBefore/seqAfter`（`ui-v2/build/resourceStateSource.js` 的 `_rsSnap/_rsBoundary`），属界面契约扩展，下一批 |
| 4 | **「每枚演奏 4 秒」节拍** | skill[3]「期间按获取顺序演奏【乐声】，每枚【乐声】演奏4秒」 | **不建**（W-01：它决定的是强化攻击 a33/a34/a35 的**可得性**，由玩家在轴里选技能表达） | 若要做「自动按队列推技能」，需要轴级输入 + 节拍推进，属引擎大改 |
| 5 | **C3「依次」的逐枚节拍** | mingzuo[2]「将依次转化为【乐声·彩乐】」 | 整队**一次性**改写 | 「依次」若指「每 4 秒转一张」，需要 §6-4 的节拍；当前一次性等价于「转完为止」 |
| 6 | **队列与计数资源的运行时不变量** | — | 靠**同一批规则**同拍写两条账 + schema 静态配对（`count`）；C822 与 430 卡扫描守当前实现 | 可加一条运行时断言（每个事件后 `res.乐声 === entries.length`，不一致就抛），能防未来规则只 gain 不 push；代价是每事件 O(1) 检查 |
| 7 | **西格莉卡【符文】扩展** | 1412.json skill[3]/skill[6]「额外获取一枚**不同的**/ **相同的**【符文】」 | **未接**（符文仍只计枚数） | K1 已具备落点：`types: ["期望","答问"]`（原文牌型名）+ 专注/回声的消费规则里各 push 对应牌型；**「不同的」需要读 `seq.防.different` 这种组合判定**（本批未实现 `different` 原语）⇒ 扩展时先补一个「取不在队列里的牌型」原语 |
| 8 | **卜灵【卦象】扩展** | 卜灵原文（艮/震牌型） | **未接**（只计枚数） | 同上：`types: ["艮","震"]` + push 时按原文判定牌型；组合判定（两枚同型 → 爆破/链刃）可用既有 `seq.count(x) >= 2` 表达 |
| 9 | **`seqShift`（显式左移 N 张）** | 总账 K1 草案里的「左移/右移」 | **未实现**（FIFO 溢出已覆盖乐声；没有第二个用户） | 等第二个真实用例再补，避免空 API |

---

## 7. 复现命令

```powershell
cd C:\002START\ww-parallel\lane-dmg-r5-system-b
node _scripts\test-engine.mjs                                   # 814 项
node _scripts\baseline-run.mjs                                  # 1255/1255
node _scripts\schema-check.mjs                                  # 结论：结构契约通过（H=0 / W=72）
node _scripts\phase-fields.mjs                                  # RESULT: PASS（踩点 0）
node _scripts\resource-model-runtime-verify.mjs                 # 426/426
node _scripts\resource-model-runtime-verify.mjs --admission --check   # 404/404/0
node _scripts\resource-model-compile.mjs                        # PASS（64 包 / 411 资源）
node _scripts\resource-invariant-runner.mjs --check
node _scripts\check-paths.mjs
node _scripts\doc-code-drift-check.mjs
node _scripts\agent-text-lint.mjs --root . --json --strict-path-refs
cd ui-v2; npm test                                              # 482/482
```

## 8. 边界声明

1. **主库未动**：`C:\002START\鸣潮伤害模拟器2` 只做了 `git fetch` 的**接收方**（fetch 由克隆发起，主库工作区/索引/分支零改动）；绯雪任务文件未触碰。
2. **`.git` 独立**：克隆为 `--no-hardlinks`，`.git/objects/info/alternates` 不存在；本批只提交到 `parallel/dmg-queue-k1-pilot`，**不推送**。
3. **没跑 build**：`ui-v2` 的 `factorySource.js` / `rowOverridesSource.js` 是 ui-v2 应用的内联源（页面 `鸣潮伤害模拟器.html` 不含它们），测试直接读源码；**没有运行 `vite build`，也没有重建页面**。
4. **没跑九闸/8787**：按派单，只跑上面列的那一组。
