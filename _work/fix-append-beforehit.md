# fix-append-beforehit · append 派生段消费 `beforeHit` 的 `add`（与手写轴行同口径）

> 日期：2026-12-12
>
> 独立克隆：`C:\002START\ww-parallel\lane-fix-append-beforehit`（`--no-hardlinks`、`.git` 独立无 `alternates`）
>
> 分支：`parallel/fix-append-beforehit`　起点：主库 `54604bc0`（`main`）
>
> 缺口出处：`_work\dmg-jingran-yinghuo-integration.md` §14.1-2（`_work\dmg-jingran-yinghuo.md` §14 同一条）
>
> 边界：不推送；不跑九闸／build／8787（按派单）；未重切指纹档案（留集成会话）。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 根因 | `鸣潮伤害模拟器.html` 的 `Mech.hitAdds` 把「数值贡献（`add`/`use`）」与「结算与簿记（`take`/`gain`/`set`/`icd` 记账/`buff` 诊断账本）」**一起**锁在 `if (!token.bhDone)` = 每个事件一次 ⇒ 复用同一 token 的**派生段**（append / 协同 / attach / 段模式拆分）一条 `beforeHit` 的 `add` 都拿不到 |
| 修法 | `hitAdds` 拆两截：`add`/`use` **按每一次命中**各求一遍；`take`/`gain`/`set`/`clear`、`icd` 记账、`buff` 账本仍按**事件**只跑一次。派生段无自己的轴行 ⇒ `spend` = `null`、`resCol` 用调用方给的 0、`icd` 只读判据不记账 |
| 景燃 z21（派单重点） | 空面板 @c0：追加段 **1,472.4521080115712 → 2,742.7833270935234**，与同一刻手写 `z21` 轴行**逐位相同**（`===`，不是容差）；官方 4 张 rotation 卡的 z21 行 3,791.658 → **9,042.079**（@c0/@c1），= 上一批删掉的手写行同一数值 |
| 其他 append 用户（实动数字） | 奥古斯塔 C6【怒霆】、弗洛洛 C6【重世幻象·赫卡忒】、秧秧·玄翎 6 链【止如槁木】、菲比 C6【额外星辉】；另有 25 条「纯 add」`beforeHit` 规则 + 1 个通用块（`sxbazm` 3 件套）现在对派生段生效 |
| 触发粒度 | **不放大**：结算步仍每事件一次（C779 ③ 实测 命火 100 → 55 → 55）；`icd` 只读判据 ⇒ 同一刻已由主命中占用窗的规则不重复触发；不递归（派生段不跑 `_steps`，而 `append`/`emit` 只活在 `_steps`/`post` 里） |
| 断言 | 新增 **C779**（端到端成对 + 生产入口 `hitAdds` 成对 + 结算不放大 + 反向自证 + 逐字节还原），`test-engine` **763/763** |
| 基准重锁 | **12 张卡**（`--relock=pending`，manifest 记 10 个文件的 `oldValues` from→to + reason）；`baseline-run` **1254/1254**（漂移 0） |
| 指纹重录 | `evcov-pre.json`：234 段 `axes` 里 5 段更新（景燃 @0/@1/@3/@6 + 菲比 @6）、`rebaselined` **93 → 94**（4 条同键替换 + 1 条新键，逐条 `why`） |
| 模型包 / 准入 | 内联包 669,131 B（唯一内容差异 = `心.chilingArm` 开窗证据行号 11842 → **11861**）；准入重冻结 **293/293/0**，sha256 `b28970226c14fbc26b8b732a5581380519b819c5eecccc0df108e3ec5d8bc09` |
| 核心读数 | test-engine **763**；baseline **1254/1254**（闸0 ✓／闸1b ✓／闸1c 144／闸2 19/19）；schema **H=0 / W=72**；runtime **425 轴 0 差异**、默认=显式关闭 425/0、selftest 7/7/265；ui-v2 **456/456**；lint 0/0；文档 11/0；路径 350/0；phase-fields PASS（630 条，踩点 0） |
| 提交 | 显式路径，**未推送** |

---

## 2. 根因（代码级）

`鸣潮伤害模拟器.html` → `Mech.hitAdds(token, chr, sd, targetState, resLayers)`（改前 html:7515 区）：

```js
// 改前
if (!token.bhDone) {
  token.bhDone = true;                      // ← 事件级闸门
  const envB = _env(st.res, …, { chain, spend: token.spend, resCol: resLayers || 0 }, st);
  for (…) {                                  // ← add/use 与 take/gain/set/buff/_steps 混在同一循环里
    …
    if (rule.add) …
    if (rule.use) …
    if (rule.buff …) token.nowActive.push(…)
    _steps(st, rule, envB, token.t, targetState, token.hooks);
  }
}
```

- `token` 由 `Mech.pre` **每个事件**造一份，append / 协同 / attach / 段模式拆分**复用同一 token**。
- 第一条命中（主命中）把 `bhDone` 置 `true` ⇒ 后面所有派生段整块跳过 ⇒ **`add` 也一起被跳过**。
- `before`（命中前快照档）与 `DATA_MODS` 的 `add` 都在闸门**之外**，所以只有 `beforeHit` 这一档的贡献在派生段上**系统性缺失** —— 这是「同一件事两种口径」的错位。

实证（空面板、`r1@1 + z01@2`、链 0）：

| 对象 | 改前 | 改后 |
|---|---:|---:|
| 追加段 `z21`（荧惑本体，`mechAppend`） | **1,472.4521080115712** | **2,742.7833270935234** |
| 同一刻手写 `z21` 轴行 | 2,742.7833270935234 | 2,742.7833270935234 |

差的 1,270.3312191 正是景燃 `DATA_STATES.景燃.rules[2]`（窗口外分支）的 `add:{ fixAtk: min(1800, 36×life/1000), elem: min(0.75, 0.015×life/1000) }`。

---

## 3. 修法

`Mech.hitAdds`（html：`_bhSettle` 两截，+23 −4 行）：

```js
const _bhSettle = !token.bhDone;        // 结算/簿记档：同一事件的后续命中不再重放
if (_bhSettle) token.bhDone = true;
{
  const envB = _env(st.res, targetState, token.t, {
    chain: st.chain, spend: _bhSettle ? token.spend : null, resCol: resLayers || 0,
  }, st);
  for (…) {
    …on/phase/_match/if/gate…
    if (rule.icd) { …判…; if (_bhSettle) st.last["bh" + i] = token.t; }   // ★ 派生段只读判据、不记账
    if (rule.add) …
    if (rule.use) …
    if (!_bhSettle) continue;            // ★ 数值已取；结算与 buff 账本只在主命中那一次写
    if (rule.buff && token.nowActive) { … }
    _steps(st, rule, envB, token.t, targetState, token.hooks);
  }
}
```

口径（写进代码注释，判据可追）：

| 问题 | 处置 | 理由 |
|---|---|---|
| 数值贡献给谁 | **每一次命中**各一份 `out`（主命中 / 每条 append / 协同段 / attach 段 / 段模式每段） | `add` 是「这一击的乘区」，与手写轴行同口径（同 buff、同刻 ⇒ 同数字）；`DATA_MODS` 的 `add` 本来就是这个粒度 |
| 结算给谁 | **每事件一次**（`bhDone`） | `take`/`gain`/`set` 是「触发一次结算一次」；派生段重放会把「消耗一次」变成「每段消耗一次」 |
| `icd` 记账 | 派生段**只读不写** | 触发粒度仍是「一次触发」：同一刻已由主命中占用窗的规则，派生段不重复触发（保守方向） |
| 派生段的 `spend` | `null` | 派生段没有自己的轴行「消耗」列 ⇒ 与「手写行不填消耗列」同口径 |
| 派生段的 `resCol` | 调用方给的 `0` | append 调用点本来就是 `…, 0, _apOpts` |
| `buff` 诊断账本 | 派生段不写 | 一条诊断账不该记成 N 条（数值已由 `add` 承担） |
| 来源归属 | 不动 | `hitAdds` 的 `token.cn !== chrCN(chr)` 早退保持原样（`by:"owner"` 的跨角色追加段照旧不串乘区） |

---

## 4. 影响面清点（全库，静态 + 运行时双口径）

全库 `on:"hit" && phase:"beforeHit"` 规则 **37 条**：**25 条纯 `add`/`use`**、**0 条带 `icd`**、**8 条带结算步**（仇远 1 `set`／赞妮 5 `set`/`take`/`gain`／景燃 3 `take`，全部另有 `when.skills` 门，派生段本就不命中）。

会吃到本次修复的**派生段**（静态清点 + 运行时抽查一致）：

| 来源 | 规则 | 派生条 | `add` 内容 |
|---|---|---|---|
| 角色内 | `DATA_STATES.景燃.rules[1]/[2]`（面板生命 → 攻击/热熔）、`rules[20]`（祸兮福兮 → 热熔） | `append z21` 两条（`rules[11]` C6【万鬼同行】、`rules[26]` 荧惑本体） | `fixAtk` / `elem` |
| 角色内 | `DATA_STATES.奥古斯塔.rules[0]/[1]`（面板暴击 → 爆伤） | `append z21/z31`（`rules[2]` C6【怒霆】`times:2`） | `cdm` |
| 角色内 | `DATA_STATES.秧秧·玄翎.rules[5]`（行响层 → 加深） | `append z52`（`rules[1]` 1 链、`rules[3]` 6 链） | `deep` |
| 角色内 | `DATA_STATES.菲比.rules[9]/[15]`（赦罪/告解 → 倍率 + 热熔） | `append z21`（`rules[14]` C6【额外星辉】） | `mult` / `elem` |
| 通用块 | `DATA_STATES_GENERIC.sxbazm_p3`（失序彼岸之梦 3 件套）三条 | **任意穿戴者的任意派生段** | `crit 0.20` / `skill 0.35`（声骸） |

> 通用块只有在**穿戴者**身上实例化，所以它在基线上只体现在「穿 `sxbazm` 的弗洛洛」。另外 6 个通用块（`nybs_p5`/`xlls_p5`/`yyynzw_p5`/`xjtdzl_p3b`/`yongzhu_p5_crit_ember`/`suisui_cs`）的 `beforeHit` 规则数 = **0** ⇒ 不受影响。

同族受益（同一个 `token` 复用的语义，一并修好）：段模式拆分的**第 2..N 段**、`sd.attach` 追加段、协同段 —— 改前它们同样只拿主命中那一份 `beforeHit` `add`。基线卡里没有一例受此影响（`hitMults` 单独存在不会拆分，只有显式段计划/协同段才拆）。

---

## 5. 数字归因

> 口径：逐行 `ΣΔ = 整轴 Δ`；单因子自证 = 只摘那一条 `add` 规则 → 派生段回落、还原 → 逐位复绿（探针 `.jxai\tmp\fix-append-beforehit\probe9/10/18.mjs`）。

### 5.1 官方 rotation / case / comp 卡（重锁 12 张）

| 卡 | 旧 → 新 | Δ | 逐行原因 |
|---|---:|---:|---|
| `rotation/景燃@c0` | 837,585 → **848,085** | +10,500 | 第 12/14 行 `z21` 3,791.658 → **9,042.079**（×2；= 上一批删掉的手写 `z21@10` 的同值）＝ 荧惑本体两发各吃回 `rules[1]/[2]` 的 `fixAtk`+`elem` |
| `rotation/景燃@c1` | 902,014 → **912,515** | +10,501 | 同上（链 1） |
| `rotation/景燃@c3` | 1,356,533 → **1,370,456** | +13,923 | 同上；C3【阴阳交错】把 `fixAtk` 换成 `min(2500, 50×单位)` ⇒ 每发 +6,961.386 |
| `rotation/景燃@c6` | 1,888,620 → **2,058,842** | +170,222 | 8 发 `z21`：6 发【万鬼同行】10,304.977 → **28,834.848**（+18,529.871×6）、2 发【荧惑本体】11,348.519 → **40,869.702**（+29,521.183×2）；合计 111,179.228 + 59,042.366 = 170,221.594 |
| `rotation/奥古斯塔`（=`.crownIcd@c6` = `.crownReset@c6`，三张同值） | 574,092 → **602,616** | +28,524 | 第 3 行 `z21` 30,300.703 → **44,404.119**（+14,103.416）、第 5 行 `z31` 31,393.537 → **45,813.978**（+14,420.441）＝ C6【怒霆】两段吃回 `rules[0]/[1]` 的 `cdm`（面板暴击 1.6 ⇒ `min(1.00,0.02×60)` + `min(0.50,0.02×10)` = 1.2） |
| `case/奥古斯塔/z21`（c6） | 123,908.758 → **135,811.266** | +11,902.508 | 同卡的追加段 `parts[1]` 25,232.297 → **37,134.805**（主行不动） |
| `case/奥古斯塔/z31`（c6） | 108,288.931 → **120,191.438** | +11,902.507 | 同上（`z31` 条） |
| `comp/奥古斯塔/z31/c6nuting` | 吃/中 108,288.931 → **120,191.438**；对照同额 | +11,902.507 | 同上（第 2 段 25,232.297 → 37,134.805） |
| `rotation/弗洛洛@c6` | 1,366,368 → **1,379,561** | +13,193 | 第 2 行 `a31`（C6【重世幻象·赫卡忒】）43,142.923 → **49,651.553**（+6,508.630）、第 8 行 44,305.022 → **50,988.969**（+6,683.947）＝ 穿 `sxbazm`（失序彼岸之梦 3 件套）的 `crit 0.20` + `skill 0.35` |
| `rotation/秧秧·玄翎.c1@c1` | 61,358 → **68,913** | +7,555 | 第 4 行 `z52`（止如槁木）28,333.673 → **35,889.319**（+7,555.646）＝ `rules[5]` 的 `deep`（= `res.xyPre` 3 以上的 0.36 档） |

### 5.2 单因子自证（探针实测）

| 角色/派生条 | 正常 | 只摘那条 `add` 规则 | 还原 |
|---|---:|---:|---|
| 景燃 荧惑本体 @c0 | 2,742.783327 | **1,472.452108**（= 改前） | 2,742.783327 ✓ |
| 景燃 C6 万鬼同行 + 本体 @c6 | 7,922.139904 ×3 | 3,710.579312 ×3 | 7,922.139904 ✓ |
| 奥古斯塔 C6 怒霆 @c6 | 15,692.943 | 15,081.375 | 15,692.943 ✓ |
| 秧秧·玄翎 止如槁木（真面板卡） | 35,889.319 | 28,333.673 | 35,889.319 ✓ |
| 菲比 C6 额外星辉（指纹轴 @c6） | 71,522.918（mult 1,091.508） | 摘 `rules[9]` → 56,730.678；摘 `rules[15]` → 65,052.695；两条同摘 → **51,598.615** | 71,522.918 ✓ |
| 弗洛洛 C6 重世幻象（真面板卡） | 49,651.553 / 50,988.969 | 43,142.923 / 44,305.022（= 改前） | 原值 ✓ |

### 5.3 指纹轴（`migrate-fingerprint` 探针轴，4,253 行）

对上一档 `fp-archive-dmg-jingran-yinghuo-integration.json`：差异 **16 行 / 21 硬失败**，全部落在下面 5 段（其余 231 段逐位不变）：

| 段 | 行 | 旧 → 新 | Δcum |
|---|---|---:|---:|
| 景燃 @0 | 12、14（t=7/8 `z21`） | 1,472.4521080115712 → **2,742.7833270935234** | 270,452.56191865343 → **272,993.2243568173**（+2,540.6624381639） |
| 景燃 @1 | 同 | 同 | 292,355.18274519814 → **294,895.845183362**（+2,540.6624381639） |
| 景燃 @3 | 同 | → **3,143.706311048005**（C3 阴阳交错档） | 422,828.5709583709 → **426,171.0793644438**（+3,342.5084060729） |
| 景燃 @6 | 11/13/14/16/17/19/21（万鬼同行）＋ 23/25（本体） | 4,070.830 → **8,583.722**（Δ4,512.892×7）；4,268.603 → **10,936.858**（Δ6,668.255×2） | 595,815.0151877525 → **640,741.7707056518**（+44,926.7555178993） |
| 菲比 @6 | 21（t=9.5 `z21`） | 54,164.64637299663 → **71,522.91755037113**（mult 865.7643 → 1,091.508） | 760,538.6912356222 → **777,896.9624129967**（+17,358.2711773745） |

> 行数全不变（20/20/20/27/24）⇒ 修复只改数值，不新增命中，也没有「每段多记一条」的账本膨胀。

---

## 6. 重锁（`--relock=pending`）

```powershell
node _scripts\baseline-gen.mjs --chars=景燃,奥古斯塔,弗洛洛,秧秧·玄翎 --relock=pending --reason="fix-append-beforehit：…"
```

- `manifest.relock`：`mode=pending`、`reason` 记本次口径、`at=2026-12-12T01:17:29.789Z`、**`oldValues` 10 个文件**（含 12 张卡的 `cum`/`cumRaw`/`hits[i].dmg`/`parts[i].dmg`/`targetDmg`/`soloDmg` from→to，见 §5.1），`history` 同步 10 条。
- 计数面不变：`60 角色 / 295 单技能 / 181 对比 / 288 注入 / 429 轴（425 输出轴 + 4 预设方案）`。
- 其余 48 角色 **0 漂移**（`baseline-run`：未核漂移 0）。

---

## 7. 断言（C779）

`_scripts/test-engine.mjs` 新增 `C779`（+169 行，含注释），五组臂：

| 组 | 判据 | 实测 |
|---|---|---|
| ① 端到端成对 | 景燃 @c0 一发、@c6 三发（本体 + C6 万鬼同行）与**同刻手写 `z21`** 逐位相同（`===`），且条数固定（1 / 3） | 2,742.7833270935234 = 手写；@c6 7,922.139903840974 ×3 = 手写 |
| ② 生产入口成对 | `Mech.hitAdds` 直调：派生段（同 token 第二次）与「全新 token（= 手写行）」的 `out` 逐位相同，且都非空 | 奥古斯塔 `{cdm:1.2}`｜弗洛洛（穿 `sxbazm`）`{cdm:0.6, crit:0.2, skill:0.35}`｜秧秧·玄翎 `{deep:0.36}`｜菲比 `{mult:2.49, elem:0.12}` |
| ③ 结算不放大 | 临时给「无 `when`」`beforeHit` 规则加 `take:{命火:20}` ⇒ 主命中扣一次、派生段不再扣；派生段 `add` 与手写 token 同值 | 命火 100 → **55** → **55**；派生段 `add = {fixAtk:720, elem:0.3}` = 手写 |
| ④ 反向自证 | 把 `Mech.hitAdds` 打回旧语义（派生段看不到任何 `beforeHit`）⇒ ① 的等值立破、② 的派生段变 `{}`；还原 ⇒ 逐位复绿 | 旧语义：追加 = **1,472.4521080115712**（手写仍 2,742.7833270935234）、派生段 `add = {}`；还原 2,742.7833270935234（逐位同 = true） |
| ⑤ 逐字节还原 | `DATA_STATES['景燃']/['奥古斯塔']/['菲比']`、`DATA_STATES_GENERIC`、`ECHO_CONFIG['弗洛洛'].set` 与改前逐字节相同 | true |

`assertion-contract-lint --base HEAD`：`C779 complete`（生产调用/成对臂/改坏/还原四类关键词齐）。

---

## 8. 指纹 fixture（`_scripts/fingerprint/evcov-pre.json`）

- `axes` 234 段：景燃 @0/@1/@3/@6 + 菲比 @6 的 `fp`/`cum` 更新到现状（行数不变）。
- `rebaselined` **93 → 94**：景燃 4 条**同键替换**（`fpFrom` = 上一批的 `fpTo`、`fpTo` = 现状）、菲比 @6 **新增**一条（`fpFrom 7a69e336 → fpTo c8e33711`），每条带 `why`（逐行原因见 §5.3）。
- 判据形状一字未改：`fpFrom ≠ fpTo`、当前 `fp/cum/rows` **恰等于**重录值、其余 233 段严格相等（`C672` / `C678` 两处计数 93 → 94，注释写明理由）。
- 文件保形：1 空格缩进 JSON、LF、无 BOM（写入前后 `json.dumps(indent=1)` 往返逐字节相同）。

---

## 9. 模型包 / 准入 / runtime

| 项 | 实测 |
|---|---|
| `_scripts/resource-model-adapter.mjs` | `ENGINE_OPEN_BRIDGES` 的 `心.chilingArm` 证据行号 **11842 → 11861**（`hitAdds` 处 +19 行，钩子定义整体下移；adapter 的 `ENGINE_OPEN_DRIFT` 会抓这一格，留旧行号 = 证据错位）|
| `resource-model-compile` | **PASS** 角色包 60（角色 56，N/A 3；通用 4，面外 3）／resources 300／windows 57／blocksB1c 0／errors 0／violations 0／reconcile ok(0) |
| 内联包 `ui-v2/build/resourceModelPackagesData.js` | 53 包 / **669,131 B**（`--write` 后 `--check` PASS）；与改前**唯一差异** = `心.chilingArm` 的 `note/source.line` 11842 → 11861（同长度 ⇒ 字节数不变） |
| 准入冻结件 | `--admission --write` 重冻结：**resources 293 / supported 293 / blocked 0**，sha256 `b28970226c14fbc26b8b732a5581380519b819c5eecccc0df108e3ec5d8bc09`；`--check` PASS。与改前的差异只有 `source.adapter.bytes/sha256`、三个 anchor 行号、`source.engine.bytes/sha256`、`source.packages.sha256` 与 `心` 那 12 条 `packageSha256` —— **无资源语义变化** |
| `resource-model-runtime-verify` | **425 轴｜逐位一致 425｜差异 0｜准入 293/293** |
| `… --default-vs-explicit-off` | **425｜差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `1/0` |
| `resource-model-runtime-selftest` | `classes=7 passed=7 failed=0 axes=265`（七项改坏必红、逐字节还原） |
| 说明 | 本批只动 `add` 的**求值粒度**，不产生任何资源写点 ⇒ 编译产物/准入条目数/运行时口径都不该变；上述读数与「只差证据行号」一致 |

---

## 10. 指定检查读数

| 命令 | exit | 末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (763 项)**（含新 C779） |
| `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威(verified) 漂移 0／未核(pending) 漂移 0／exempt 1；闸0 ✓（60 卡 / 429 轴 / 489 文件）、闸1b 逐字相等、闸1c verified 144、闸2 **19/19**；7,815 ms |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11`；结论「结构契约通过」 |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | 425 轴 / 逐位一致 425 / 差异 0 / 准入 293/293 |
| `… --default-vs-explicit-off` | 0 | 425 / 差异 0 |
| `… --admission --check` | 0 | `CHECK PASS` resources=293 supported=293 blocked=0 sha256 `b2897022…d8bc09` |
| `node _scripts/migrate-fingerprint.mjs --vs-archive <上一档>` | 1 | 4,253 行 / 差异 16 / 硬失败 21（全部落在 §5.3 那 5 段；**本档未重切指纹档案**） |
| `cd ui-v2 && npm test` | 0 | **tests 456 / pass 456 / fail 0 / skipped 0**（24.1 s） |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `ok:true`；errors **0** / warnings **0** |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `node _scripts/phase-fields.mjs` | 0 | `RESULT: PASS`；踩点 **0 条**（630 条 rules，含通用块 14 条） |
| `node _scripts/assertion-contract-lint.mjs --base HEAD` | 0 | `C779` complete（complete 1 / incomplete 0） |
| `node --test _scripts/resource-model-adapter.test.mjs` | 1 | **既有红，非本批引入**：`B1e` 断言 55 角色包、现库 56（`_work\dmg-jingran-yinghuo-integration.md` §14.1-5 已登记，在 `b536820e` 同红）；本批不动该断言 |
| `git -c core.whitespace=cr-at-eol diff --check` | 0 | 工作树无真实行尾空白（文件按仓库既有约定存 CRLF；`cr-at-eol` 只把 CR 从「行尾空白」里排除） |

原始日志：`C:\002START\ww-parallel\lane-fix-append-beforehit\.jxai\tmp\fix-append-beforehit\`
（`probe*.mjs` 探针、`fp-current.json`、`head.html`、`fixed.html`）。

---

## 11. 界面入口与输出（无新增输入项）

- **命中明细 / 轴表**：景燃执行 `z01`/`z11` 后那条 `z21`（`景燃·魑魅魍魉(荧惑本体·z01)`）的伤害数字**变大**（空面板 @c0 1,472.452 → 2,742.783）；`tag`、命中行数、行序都不变。
- **行检查器 → 资源流转**：本批不写资源、不改资源流转；`take` 类规则的结算次序也没动（仍每事件一次）。
- **基准卡**：上面 12 张卡的「期望值」已按新口径重锁（`pending`，等人工核）。
- **本批无新增输入项**（无轴级外参、无新增轴行字段），也没有 UI 源码改动 ⇒ `ui-v2` 456 项照旧。

---

## 12. 剩余边界与待裁

| # | 事项 | 现状 / 建议 |
|---:|---|---|
| 1 | **`by:"owner"` 的跨角色追加段** | `hitAdds` 的 `token.cn !== chrCN(chr)` 早退仍在 ⇒ 声明者不是触发者时（如莫特斐 C1 协同）派生段拿不到任何 `add`（`before` 也没有）。本批**不动**：那需要为「声明者」单独建 token/面板，属机制面改动，先登记 |
| 2 | **`icd` 门控的 `beforeHit` 规则对派生段不触发** | 当前全库这类规则 **0 条**（本批实测）；将来若有人写，派生段会是「主命中那一份」而不是「每段一份」—— 这是刻意的触发粒度口径，需在 119/113 里写明 |
| 3 | **端到端不能逐位比的三种形态** | ①append 覆盖 `mult`（奥古斯塔 C6 100%、弗洛洛 C6 216.42%）；②触发那一击吃不到自己新开的窗（秧秧·玄翎 e11 窗、菲比 e01 窗）⇒ 这两类只能比 `hitAdds` 层（C779 ② 已覆盖）。**不要**为凑「端到端相等」去改窗语义 |
| 4 | 菲比 C6【额外星辉】没有基准卡 | 她只有 `case/菲比/z11`、`case/菲比/e11` 两张单技能卡，没有输出轴 ⇒ 本批的数字变化只有指纹轴守（`evcov-pre` 菲比 @6）。若要卡面覆盖，需新开菲比 rotation 卡（另批） |
| 5 | 指纹档案未重切 | `migrate-fingerprint --vs-archive <fp-archive-dmg-jingran-yinghuo-integration.json>` 会红 21 条（预期）。按派单未跑九闸，档案留给集成会话按合并后数据重切 |
| 6 | `B1e` 既有红（adapter.test 55 vs 56） | 与 `_work\dmg-jingran-yinghuo-integration.md` §14.1-5 同一条，本批未动（计数要有来源；先确认第 56 个包是谁加的） |
| 7 | 景燃 @c6 的「本体 + C6 万鬼同行」两条来源同刻各召唤 1 发 | 本批不改（§14.1-1 待裁）；只是两条现在**都**按手写口径计费（@c6 z21 行 10,304.977 → 28,834.848）。若实机是 1 发，那是另一条裁定 |
| 8 | 段模式拆分 / attach / 协同段 | 语义上同族修好（每段各吃一份 `add`），但**基线里没有一例受影响**（`hitMults` 单独存在不拆分）⇒ 现有卡/指纹对这几条的鉴别力 = 0，将来接新段计划时要用专项卡守 |

---

## 13. 提交与工作树

- 改动 21 个文件（+840 −736）：引擎 1（+23 −4）、`test-engine` 1（+169 −2）、adapter 1（+4 −1）、准入 1、内联包 1、基准卡/轴/清单/清单报告 15、指纹 fixture 1。
- 提交全部**显式路径 `git add -- <path>`**，无 `git add -A`；**未推送**。
- 未入库（按纪律）：`ui-v2/node_modules`（`npm install` 装出来的构建依赖）、`.jxai/tmp/**` 探针与临时件。
- 行尾：`data/机制-状态.js` **本批未改**；引擎/脚本保持原行尾（adapter 与 `evcov-pre.json` 各自原样：前者 CRLF、后者 LF）。