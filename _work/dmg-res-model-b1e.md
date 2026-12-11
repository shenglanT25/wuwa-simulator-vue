# B1e 伤害资源统一模型 · 模型覆盖收口 + 可迁移包

> 执行日期：2026-12-11 ｜ 派发：数字助理（Wu 23:43）
> 克隆：`C:\002START\ww-parallel\lane-dmg-res-model-b1e`（`git clone --no-hardlinks`，分支 `parallel/dmg-res-model-b1e`，起点 `eb51e621`）
> 本报告：`C:\002START\ww-parallel\lane-dmg-res-model-b1e\_work\dmg-res-model-b1e.md`
> 边界：**只跑模型层检查**——未跑九闸、未 build、未跑 `test-engine` / `baseline-run`、未推送。

---

## 1. 结论

| 项目 | 结果 |
|---|---|
| 克隆独立性 | `.git/objects/info/alternates` **不存在**；`git worktree list` 只有本路径；`origin` 指主库（只用于 clone，未 fetch/push） |
| 起点 | `eb51e621 docs(res-model): record B1d integration acceptance` |
| `心.chilingArm` 处置 | **typed 桥接** `open.fromEngine`（hook `_consumeArm` + 来源行 `11803` + writes + notModeled），**不是**把开窗搬到数据规则 |
| 16 条 `legacy init:0` | 模型包内**仍是 -99**（读数 16，含 `秋水.mist`、`莫特斐.mtWin`）；生产 `data/` 未改（仍 0） |
| t=0 首拍测试 | 秋水 `mist` / 莫特斐 `mtWin` 各一对（-99 ⇒ 首拍不在窗内；改回 0 ⇒ 立刻变红；开窗后在窗内） |
| 弗洛洛 `cmdUntil` | `open.fromInit` + **两条**提前结束（谢幕 `r1` / 切回 `fieldEnter`）成对，含「摘掉关窗写点 ⇒ 退回 form」反向自证 |
| 新入口 | `_scripts/resource-model-compile.mjs`：55 角色包 + 4 通用包 validate + 确定性编译 → `.jxai/tmp/resource-model-compiled/` |
| `node --test`（两文件） | **54/54**（schema 17 + adapter 37） |
| schema / adapter / compile 自检 | **90/90**、**45/45**（B1d 为 79/41）、**9/9** |
| adapter `--dry-run` | **exit 0**；`errors=0`、`violations=0`、`blocksB1c=0`、`windows.partial=0`、`reconcile mismatches=0`、`unmapped=453` |
| 编译 | **59 包**（55 角色，含 4 N/A；4 通用；3 面外块）；9 项门槛全过；两次编译逐字节相同 |
| `schema-check` | exit 0，`结论：结构契约通过`（`data/` 未改，H=0 不变） |
| 真歧义 | **0 条阻塞**；剩 1 条非阻塞 `determinism.inferred`（忌炎·破阵值）与 1 条 `passive.legacyProse`（卡提希娅·决意），均不 blocksB1c |
| 提交 | 显式路径，未推送（见 §10） |

一句话：B1d 剩下的唯一一条（`心.chilingArm`）不是「搬不动」而是「不该硬搬」——它的开窗判据里有两个字段只有引擎看得见，且与首次消费排程同一处原子完成；B1e 把它登记成**可校验的 typed 桥接**（hook + 来源行 + 读源码证据 + 不建模点名），dry-run 因此转 exit 0，`windows.partial`、`blocksB1c` 同时归 0，并交付了 55 包的可迁移编译产物。

---

## 2. 边界与依据

| 项 | 说明 |
|---|---|
| 依据（已读） | `AGENTS.md`（140 行）、`_memory/MEMORY.md`、`_memory/ADR.md`（资源模型段）、`机制交流/113-新测试编写规范.md`、`机制交流/119-资源机制统一模型（草案）.md`、`_work/dmg-res-model-b1d-integration.md`、`_scripts/resource-model-schema.mjs`、`_scripts/resource-model-adapter.mjs` |
| 总账在克隆里**不存在** | `_work/resource-mechanics-unified-master-2026-12-11.md` 被 `.gitignore:23 _work/` 忽略（未 tracked）⇒ 克隆里没有它；本批按只读方式从主库 `C:\002START\鸣潮伤害模拟器2\_work\` 读其 §0–§3 口径（未改动、未搬运） |
| 引擎证据源 | `鸣潮伤害模拟器.html`（生产件）。`_scripts/_inline.js` 是它的**旧摘录**（同一钩子在其 9575 行，行号已漂移；除 `_extract.mjs` 外无引用）⇒ **不作证据** |
| 不碰的东西 | `data/`、`鸣潮伤害模拟器.html`、`ui-v2/`、基准卡、指纹、`_scripts/verify-all.mjs` 的九闸口径 |

---

## 3. `心.chilingArm`：为什么是桥接，而不是「声明化」

### 3.1 现状（引擎内联，`鸣潮伤害模拟器.html:11803`）

```js
const _consumeArm = function (ev, t) {          // 11803
  for (const sp of _consumeSpecs) {
    if (!ev || ev.auto || ev.consumeTick || ev.seqTick) continue;   // ① 真实正伤才行
    if (sp.excludeSelf && _isEmitRow(sp, ev)) continue;             // ② 飞阙自己的行不开窗
    if (!(_cres(sp, "chiling") > 0)) continue;                      // ③ 层数 > 0
    if (!(t <= _cres(sp, "chilingUntil") + 1e-9)) continue;          // ④ 45 秒未到期
    const bk = Math.floor(t / sp.bucket + 1e-9);                     // ⑤ 固定秒桶
    if (last >= 0 && bk <= last + 1e-9) continue;                    // ⑥ 同桶只刷一次
    _cset(sp, "chilingArm", t + sp.armWin, t);                       // ⑦ 开窗 = t + 3
    _cset(sp, "chilingGainSec", bk, t);                              // ⑧ 记桶
    if (!(_cres(sp, "chilingNext") >= 0)) { … _consumePush(sp, nt, ev); }  // ⑨ 首次消费排程
  }
};
```

### 3.2 可表达性表（逐条对引擎 `_fn` 的 env 口径核）

引擎规则表达式可用变量见 `鸣潮伤害模拟器.html:4651` 起的 `_fn` 前缀（`res / target / chain / removed / pre / flag / t / duet / min / max / floor / … / auto / stype / cast / code`）。

| # | 判据 | 能写成数据规则吗 | 依据 |
|---|---|---|---|
| ① | `!ev.auto` | ✅（有 `auto`） | `_fn` 暴露 `auto` |
| ① | `!ev.consumeTick` / `!ev.seqTick` | ❌ **看不见** | `_fn` 的 env **没有**这两个字段（只有 `auto`） |
| ② | 飞阙自身行排除 | ⚠️ 只能一半（`code === 'r02'`），tick 行仍看不见 | 同上 |
| ③④ | 层数 > 0、未到期 | ✅（`res.chiling > 0 && t <= res.chilingUntil`） | — |
| ⑤⑥ | 固定秒桶 | ⚠️ 算术上可写（`floor` + `res.chilingGainSec`），但桶宽来自 `autoConsume.bucket`，写进规则等于**在规则里再抄一份桶宽** | — |
| ⑦⑧ | 开窗写 / 记桶 | ✅ | `set` 支持表达式 |
| ⑨ | **首次消费排程** | ❌ **模型无运行时排程原语** | `_consumePush` → `spliceRuntimeEvents`（往同一遍遍历插回运行时行） |

结论：**不能整体声明化**。若只把 ⑦⑧ 搬进数据规则、把 ⑨ 留给引擎，会得到两个真相——
手写 `r02` 轴行 / tick 行在数据规则侧**能开窗**（没有 `consumeTick` 判据），而引擎侧不该开。
这属于**改引擎语义**（且要 `test-engine` + `baseline-run` 才能证伪），本批明令不做。故取**桥接**。

### 3.3 契约（schema C26）

`open.fromEngine` 只允许写四件事，**全部是「事实」而不是「推断」**：

```jsonc
"open": { "fromEngine": {
  "hook": "_consumeArm",                                  // 引擎具名钩子（标识符，按它在源码里定位）
  "source": { "file": "鸣潮伤害模拟器.html", "line": 11803 }, // 1 基行号（证据，不是描述）
  "writes": ["chilingArm"],                               // 钩子真正写入的资源键（必须含本资源键）
  "notModeled": ["bucket", "schedule", "emitRow"],        // 模型**不建模**的行为（词表内逐项点名）
  "note": "…"                                              // 散文
} }
```

审核点（都在生产件上执行，不只写在文档里）：

| 规则 | 判据 | 违规表现 |
|---|---|---|
| C26 形状 | `hook` 必须是标识符；`source.line` 必须正整数；`source.file` 不得绝对路径/含 `..` | 逐字段报错 |
| C26 不猜 | `bucket / interval / armWindow / period / dur / next / schedule / firstTick` **禁写**（写了就报「不许写 X：桶宽/排程不在模型侧建模」） | 点名 + 解释「猜出来的值会被当成已核事实」 |
| C26 归属 | `writes` 必须含**本资源键**；`notModeled` 必须非空且在词表内（`bucket/schedule/generation/expiry/emitRow`） | 漏项/自造词都判红 |
| C26 互斥 | 与 `open.fromInit` 互斥；`opens[]` 必须为空（数据层已有开窗就不再缺来源，不许两头都算） | 判红 |
| C16 继承 | 窗口 `init` 仍是常量负哨兵（-1） | 判红 |

`ENGINE_OPEN_NOT_MODELED` 词表把「不建模」变成**可审计**的承诺：`bucket`（固定秒桶）、`schedule`（首次消费排程）、`generation`（排程世代票）、`expiry`（到期清理）、`emitRow`（自伤行排除）。

### 3.4 证据校验（读引擎源码，三件事）

`verifyEngineOpen(engine, bridge)`（adapter 导出）：

1. **定义行在**：`hookDefLines()` 找 `const x = function` / `function x(` / `x = (` 形状的定义行；登记行不在其中 ⇒ `ADAPTER.ENGINE_OPEN_DRIFT`，**消息直接给出实际行号**（「现在在第 N 行，登记写的是第 11803 行 —— 请更新 source.line」），不留旧行号。
2. **开窗写真在**：钩子正文（花括号配平，跳过字符串/模板/注释）里必须出现 `"chilingArm" … t + …` 形状的**开窗**写；只有 `-1` 关窗不算。
3. **不建模标记真在**：`notModeled` 每项在正文里必须有对应标记（`bucket → Math.floor(t / …)|bucket`、`schedule → _consumePush|spliceRuntimeEvents`、`emitRow → consumeTick|excludeSelf|_isEmitRow`…）。

校验在**转换期**执行（不是事后报告）：`assertEngineOpen` 不过就 `throw ADAPTER.ENGINE_OPEN_DRIFT`，**不带病产出包**。

> 自证过程的一个真实收获：我最初把 `generation`/`expiry` 也写进 `notModeled`，被自己的校验抓红——世代票与到期清层在 `_consumeExpire` 等**别的钩子**里，不属于本开窗点。词表只收「这个钩子里真的做了、模型表达不了」的三件。

### 3.5 fail-closed：桥接带**数据前提**

桥接只在下列前提全成立时生效（`bridgeApplies`）：

- `DATA_STATES.心.autoConsume.stack === 'chiling'`（引擎侧执行器靠它才启用）；
- `res.chiling / chilingUntil / chilingGainSec / chilingNext / chilingGen` 五件都在；
- `res.chilingArm.init` 是常量负哨兵（`< 0`）。

任一不成立 ⇒ 不桥接，窗口**退回 `window.partial`**（不静默留一个假开窗点）。这一条有专项自检：撤掉 `autoConsume` ⇒ `kind` 回 `form`、`partial=1`；还原即恢复。

### 3.6 读数（dry-run 前后）

| 指标 | B1d（before） | B1e（after） | 差 |
|---|---:|---:|---:|
| exit | 1 | **0** | — |
| `blocksB1c` | 1 | **0** | **-1**（`心.chilingArm`） |
| `windows.partial` | 1 | **0** | **-1** |
| `unmapped` | 454 | 453 | **-1** |
| `windows`（角色包） | 51 | 52 | **+1** |
| `kinds` `window` / `form` | 52 / 34 | 53 / 33 | **+1 / -1** |
| 对账 15 项 | 全 diff=0 | 全 diff=0 | 0 |
| 窗口对账白名单 | `initOpened=[弗洛洛.cmdUntil]` | `initOpened=[弗洛洛.cmdUntil]`、`engineOpened=[心.chilingArm]` | +1 |

`windows.json.summary`：`candidates=53 / promoted=52 / partial=1 / fromInit=1 / exprDur=2 / normalizedInit=16`
→ `candidates=53 / promoted=53 / partial=0 / fromInit=1 / **fromEngine=1** / exprDur=2 / normalizedInit=16 / closeCond=9`。

---

## 4. 16 条 `legacy init:0` 在模型包继续归一 -99 + t=0 首拍

### 4.1 名单（模型层归一，生产数据未改）

`吟霖.c6win`、`安可.winUntil`、`尤诺.until`、`尤诺.domain`、`心.chilingUntil`、`爱弥斯.aimUntil`、**`秋水.mist`**、`穗穗.xwUntil`、**`莫特斐.mtWin`**、`达妮娅.bbfsUntil`、`达妮娅.entropyUntil`、`达妮娅.jxUntil`、`达妮娅.jianUntil`、`锁暝.jinsuo`、`锁暝.xieqi`、`锁暝.outroWin` = **16**（编译读数 `windowsNormalizedFromZero=16`；`init` 为 -99 的窗口另有 21 条是旧数据本来就写的哨兵，合计 `windowsInitNeverOpen=37`，两个量纲分开报）。

### 4.2 t=0 首拍（秋水 `mist` / 莫特斐 `mtWin`）

| 角色.键 | 生产读者（原文出处） | 首拍（t=0，init=-99） | 若 init=0（反向） | 开窗后 |
|---|---|---|---|---|
| 秋水.`mist` | `if: "t <= res.mist"`（C3 普攻/空攻穿雾追加 2 弹） | **false**（不在窗内） | true（**误判在窗内**） | `a4` 写 `t+1.5` / `e01,e11` 写 `t+8` ⇒ 窗内 |
| 莫特斐.`mtWin` | `if: "t <= res.mtWin"`（C1 协同攻击） | **false** | true | `r01` 写 `t + (chain>=4 ? 17 : 10)`；链 4 实测 17 秒 |

测试做法（`node --test`，不打引擎、不跑九闸）：

- 读者表达式**取自生产数据**（`legacy.states[chr].rules[].if`），不是测试自造；
- 评测器只搬引擎 `Mech._fn` 的变量前缀（`var res=env.res,…,t=env.t,…`），并且**先把这段前缀锚在引擎源码上**：`鸣潮伤害模拟器.html` 里一旦改口径，先红的是一条独立断言（`B1e：表达式评测器与引擎 _fn 的变量口径同源`），不是悄悄放宽；
- 三档断言：`-99 ⇒ false`、`0 ⇒ true`（反向自证为什么要归一）、`真开窗后 ⇒ true`（判据不是恒假）。

---

## 5. 弗洛洛 `cmdUntil`：`open.fromInit` + 提前结束成对

| 面 | 模型里的落点 | 断言 |
|---|---|---|
| 起点 | `init = {mode:"expr", value:"axisVal('fllCmdAt') >= 0 ? axisVal('fllCmdAt') + 24 : -1"}` + `open.fromInit:true` | 轴级输入 **-1 ⇒ -1**（不建模）；**40 ⇒ 64**（40+24） |
| 提前结束①: 谢幕 | `stateWrites["弗洛洛.cmdUntil#set1"]`：`role=close`、`on=hit`、`when={skill:'r1'}`、`gate=['res.cmdUntil > 0']` | 写点存在且触发信息完整 |
| 提前结束②: 切回 | `… #set2`：`role=close`、`on=fieldEnter`、`gate=['res.cmdUntil > 0']` | 同上 |
| 成对 | 同一读者 `t <= res.cmdUntil` | 未结束（64）@t=50 ⇒ **true**；谢幕/切回后（-1）@t=50 ⇒ **false** |
| 反向自证 | 删掉两条 `set.cmdUntil:-1` 规则（仅内存） | `role=close` 写点 **0** 条；资源**退回 `form`**（连窗都表达不了 —— 没有终点就不许叫窗）；还原后 `close.when='cond'` 复绿 |

---

## 6. 55 包可迁移编译（新入口）

```
node _scripts/resource-model-compile.mjs [--ws <仓库根>] [--out <目录>] [--json] [--no-write]
node _scripts/resource-model-compile.mjs --selftest [--json]
```

| 项 | 实测 |
|---|---|
| 产物目录 | `.jxai\tmp\resource-model-compiled\`（`guardOut` 与 dry-run 同一份：拒绝写 `data/` 与仓库根） |
| 包数 | **59** = 55 角色（含 4 个 N/A：`卡卡罗`、`夏空`、`炽霞`、`维里奈`）+ 4 通用（`nybs_p5`、`suisui_cs`、`xjtdzl_p3b`、`xlls_p5`）；另 3 个只有乘区规则的块登记为面外（`sxbazm_p3`、`yongzhu_p5_crit_ember`、`yyynzw_p5`） |
| 包结构 | `{format:"ww-resource-model-package/1", chr, scope, schemaVersion:2, na, bundle, migration{legacy, windows, engineOpens, unresolved, validated}}` ⇒ B2 直接读 `bundle`（`bundle` 本身过 `validateModel`） |
| 资源读数 | `resources=271`、`stateWrites=352`、`sources=153`、`consumers=97`、`passives=37`、`anomalies=11`、`windows=53` |
| 窗口读数 | `fromEngine=1`、`fromInit=1`、`init:0→-99=16`、`init:-99` 合计 37、`partial=0`、`closeGateOnly=1` |
| 门槛（9 项） | `errors=0`、`violations=0`、`blocksB1c=0`、`windows.partial=0`、`reconcile=ok(0/15)`、角色包 validate 全过、通用包 validate 全过、引擎桥接证据全过、编译错误 0 |
| 确定性 | canonical JSON（对象键递归排序、**数组保持生产序**）；同进程两次编译每个包文本相同，落盘重跑 `index.sha256` / `manifest.sha256` 相同 |
| 指纹 | `index.json sha256=3b2ffd91032b876793c1f11d6e77c28f7dbe984d247719c835533f9ffa20b83f`；`manifest.json sha256=9a8b3a2f833f7e26ef925b5315fcc4a793a8dde05e627fad41b62e77887de1ff` |
| 体量 | 59 包共 994,311 B；最大单包 `达妮娅` 74,072 B |
| 只读自证 | 编译前后 `data/机制-状态.js`、`枚举-乘区.js`、`角色-技能.js` 的 sha256 不变 |

自检 9 例（`--selftest` 全过）：canonical 口径本身、55+4 包全过生产校验器、门槛全 0、两次编译逐包相同、16 条 -99（含 `秋水.mist`/`莫特斐.mtWin`）、`心.chilingArm` 的 `fromEngine` 且**没有**桶宽/排程字段、拒写 `data/` 与仓库根、落盘往返（解析 + sha256 相等 + 包体过校验器 + 重跑逐字节相同）、只读性。

---

## 7. 指定检查（本克隆实跑）

| # | 命令 | exit | 末行/关键读数 |
|---:|---|---:|---|
| 1 | `node --check _scripts/resource-model-schema.mjs` | 0 | — |
| 2 | `node --check _scripts/resource-model-adapter.mjs` | 0 | — |
| 3 | `node --check _scripts/resource-model-compile.mjs` | 0 | — |
| 4 | `node --check` 两个 test 文件 | 0 | — |
| 5 | `node --test _scripts/resource-model-schema.test.mjs _scripts/resource-model-adapter.test.mjs` | 0 | `tests 54 / pass 54 / fail 0 / skipped 0` |
| 6 | `node _scripts/resource-model-schema.mjs --selftest` | 0 | `PASS cases=90 failed=0`（B1d 79） |
| 7 | `node _scripts/resource-model-adapter.mjs --selftest` | 0 | `PASS cases=45 failed=0`（B1d 41） |
| 8 | `node _scripts/resource-model-compile.mjs --selftest` | 0 | `PASS cases=9 failed=0` |
| 9 | `node _scripts/schema-check.mjs` | 0 | `结论：结构契约通过` |
| 10 | `node _scripts/resource-model-adapter.mjs --dry-run` | **0** | 见 §3.6 |
| 11 | `node _scripts/resource-model-compile.mjs` | 0 | `角色包 59（角色 55，N/A 4；通用 4，面外 3）… blocksB1c=0 errors=0 violations=0 reconcile=ok(0)` |
| 12 | `node _scripts/check-paths.mjs`（附加） | 0 | `扫描 344 个代码文件；违规 0 处` |
| 13 | `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs`（附加） | 0 | `ok=true / errors=0 / warnings=0` |

日志：`C:\002START\ww-parallel\lane-dmg-res-model-b1e\.jxai\tmp\b1e-checks\`（`01…12` 逐条 stdout/stderr/exit）。

---

## 8. `unmapped` 453 的构成（不是「清零」而是「分类收口」）

| class | n | nature | blocksB1c | 说明 |
|---|---:|---|---|---|
| `reader.expression` | 198 | out-of-scope | 否 | 资源在 `add/use/if/set` 表达式里被读，未抽成 PassiveDef（乘区面，B1d 已按表达式抽，B2 继续按表达式求值） |
| `rule.op.outOfResourceFace` | 113 | beyond-model | 否 | 乘区/Buff/追加段等非资源原语 |
| `res.max.dropped` | 89 | out-of-scope | 否 | C1 要求非数值资源不得有 max，旧哨兵值丢弃（值仍在 `legacy.notes`） |
| `axisInput.extraFields` | 42 | out-of-scope | 否 | AxisInputDef 无 `label/opts/unit`（UI 文案） |
| `condTerm.deprecated` | 5 | out-of-scope | 否 | 条件术语已 `_deprecated` |
| `genericRule.outOfFace` | 4 | beyond-model | 否 | 通用块里只有乘区规则（3 块 4 条） |
| `passive.legacyProse` | 1 | out-of-scope | 否 | 卡提希娅·决意：已机械核对出「由 rules/stack 完整表达」（threshold 30 / per 0.25 / zone cdm / cap 4 / dur 15 / decay layer） |
| `determinism.inferred` | 1 | ambiguous | 否 | 忌炎·破阵值：旧声明无 `gen`，但 1 条来源是 `axisVal` ⇒ 包内聚合 unknown（与旧库「缺省 known」矛盾，**保留**） |

---

## 9. 剩余边界（B2 运行时 loader 必读）

1. **`close.cond` 只是「门」，不是「触发」**。事件驱动的提前结束写在 `stateWrites[role="close"]` 的 `on` / `when` 上；拿 `close.cond` 当关窗判据会把窗立刻关掉。B1e 为此新增告警 `W_WINDOW_CLOSE_GATE_ONLY`（生产中命中 **1** 条：`弗洛洛.cmdUntil` 的 `res.cmdUntil > 0`；另有 8 条 `close.when='cond'` 的 cond 含真实条件/时刻判据，不告警但**同样不含触发**）。
2. **`open.fromEngine` 是「证据桥接」，不是运行时实现**。B2 两条路：① 引擎保留 `_consumeArm`，模型只用来记账/校验（推荐，零语义风险）；② 把钩子搬进数据 → 必须先给 `_fn` 的 env 补 `consumeTick` / `seqTick` 与「运行时行插入」原语，再删桥接（那时 C26 的 `notModeled` 才允许清空）。**不许**在引擎仍是内联实现时把桥接当成「已迁移」。
3. **行号耦合**。`source.line` 是硬证据：`鸣潮伤害模拟器.html` 在 11803 行之前增删行都会让 dry-run/compile **判红**（消息给出实际行号）。这是有意的——旧行号静默留着比红灯更危险。集成会话若在 B1e 之后改 HTML，必须同步改 `ENGINE_OPEN_BRIDGES[0].source.line`。
4. **16 条 `-99` 只在模型侧**。生产 `data/` 仍是 `init:0`；B2 切运行时的那一笔必须**同时**把数据的 `init` 与读者语义换成哨兵口径，否则「模型 -99 / 引擎 0」会变成双真相。切换那一批必须跑 `test-engine` + `baseline-run`（本批按派单未跑）。
5. **`reader.expression` 198 条**：资源被表达式读取但没有 PassiveDef 载体。B2 要么继续在引擎里按表达式求值（现状），要么为这 198 处补阈值/线性读者（属 B2 设计，不要在 loader 里"顺手"解析字符串）。
6. **N/A 4 角色 + 面外 3 块**：`卡卡罗 / 夏空 / 炽霞 / 维里奈` 的规则全在乘区面；`sxbazm_p3 / yongzhu_p5_crit_ember / yyynzw_p5` 只有乘区规则。loader 要按包名单对齐，不要把这些角色/块当成"丢包"。
7. **`determinism.inferred` 1 条（忌炎·破阵值）**：非阻塞但语义上仍待裁（旧库缺省 known vs 来源 axisVal）。B1e 不强行清零，保留登记。
8. **`_scripts/_inline.js` 已漂移**（同一钩子 9575 vs 11803），且除 `_extract.mjs` 外无人引用。B1e 没动它；若后续有人拿它当"引擎源码"做证据，会得到错误的行号 —— 建议另批删除或加 `_extract.mjs` 重生成校验（不在本批范围）。

---

## 10. 提交与文件清单

显式路径暂存（未 `git add -A`；`_work/` 被 `.gitignore` 忽略，报告用 `-f` 加入）：

| 文件 | 性质 |
|---|---|
| `_scripts/resource-model-schema.mjs` | C26 契约 + `ENGINE_OPEN_NOT_MODELED` 词表 + `W_WINDOW_CLOSE_GATE_ONLY` + `isCloseGateOnly` + 11 条自检用例 |
| `_scripts/resource-model-adapter.mjs` | `open.fromEngine` 桥接（registry / `verifyEngineOpen` / `assertEngineOpen` / `bridgeApplies`）+ 引擎源码载入 + 对账/读数 + 4 条自检 |
| `_scripts/resource-model-compile.mjs` | **新增**：55 包 validate + 确定性编译 + index/manifest + 自检 |
| `_scripts/resource-model-schema.test.mjs` | C26 正反例、`close` 告警用例、warn 元检查更新 |
| `_scripts/resource-model-adapter.test.mjs` | B1e 七条测试（评测器口径同源、桥接、漂移、fail-closed、t=0 首拍、cmdUntil 成对、编译） |
| `_memory/MEMORY.md` | 工具入口新增「资源模型可迁移包」一行 |
| `_memory/WORKLOG.md` | 本 lane 认领 + §4 摘要 |
| `_work/dmg-res-model-b1e.md` | 本报告（`-f` 显式加入） |

未做的事（按派单）：九闸、`build`、`test-engine`、`baseline-run`、受权档补验、推送。
