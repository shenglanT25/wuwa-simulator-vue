# dmg-dengdeng-light · 灯灯强光穿射段数 / 聚光退出计数 / 满光能替换门（只诊断）

> 日期：2026-12-12｜lane 克隆：`C:\002START\ww-parallel\lane-dmg-dengdeng-light`（分支 `parallel/dmg-dengdeng-light`，起点 `bbca9f36`）
> 主库：`C:\002START\鸣潮伤害模拟器2`（读原文与 group4 梳理只读引用，未在其中写文件）
> 边界：**未跑九闸 / 未 build / 未跑 8787 / 未推送**；未改引擎 `鸣潮伤害模拟器.html`（0 行）；未改 `_memory/WORKLOG.md`（沿用 lane 不改、由集成会话登记的惯例）。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 克隆独立性 | `git clone --no-hardlinks` → `.git/objects/info/alternates` **不存在**、无 `commondir`；分支 `parallel/dmg-dengdeng-light`，起点 `bbca9f36` |
| 接入内容 | ① **强光穿射段数**（读延奏**真消耗量**派生 `min(4, floor(消耗/25))`，轴行 `a32` 追加 `ddSeg-1` 段）② **聚光退出计数**（红 4 / 黄 6，到 0 退出；只记账）③ **满光能替换门**（只做可得性诊断 `res.blocked`，不吞技能） |
| 资源 / 规则 / 读者 | 新增 3 条（`ddSeg` / `ddJgLeft` / `blocked`）、新增 7 条规则（灯灯 rules 8→15，全库规则 590→597）；三条**都不是乘区读者**（A 类 0 条），`a32` 追加段是**伤害写口**（append），不是乘区 |
| 数字变化 | **4 条 rotation 卡**（灯灯 @c0/@c1/@c3/@c6）cum 与命中行数重锁；单技能/面板/对比/注入卡 **0 漂移**。逐行归因见 §4 |
| 模型包 / 准入 | 角色包 53（不变）、资源 **282→285**、StateWriteDef 359→365、SourceDef 170→172；内联包 **642,179 B**；准入 **285 supported / 0 blocked**，冻结件 sha256 `402ef9b3…9e0b`，`--check` PASS |
| 关键检查 | `test-engine` **755/755**（+C758/C759/C760）；`baseline-run` **1251/1251**（漂移 0）；schema **H=0/W=72**；runtime **422 轴 / 差异 0 / 285 准入**；默认臂=显式关闭臂 **422 / 0 差异**；selftest **7/7 / 264 轴**；`ui-v2 npm test` **452/452**；lint **0/0（29 项）**；文档漂移 **11 份 / 0**；路径 **350 / 0** |
| 指纹 | `migrate-fingerprint` **4245 行 / 差异 0**（4233 + 灯灯 4 链各 +3 行）；灯灯改判「只跑声明侧」（`DECL_ONLY`）；**新档** `fp-archive-dengdeng-light.json`（3,028,215 B / sha256 `db9f5072…0407`），旧档 `fp-archive-agent-text-final.json` **原样保留** |
| 提交 | 显式路径提交，**未推送** |

---

## 2. 原文依据（逐字，`_scripts/_appfeng-cache/1504.json` skill[2]「信号闪耀」）

```
强光穿射
灯灯施放延奏技能时，消耗当前模式的全部【光能】。
消耗的【光能】大于等于25点时，可施放强光穿射，造成导电伤害，此次伤害为普攻伤害。
每25点【光能】可使强光穿射的伤害段数加1，最多4段。

强化·前扑
当【黄灯光能】满时，共鸣技能替换为强化·前扑，造成导电伤害，并进入红灯聚光模式，此次伤害为普攻伤害。
红灯聚光模式期间，红灯·普攻和红灯·重击造成伤害的倍率提升，回复的【光能】增加。
施放4次普攻或重击后，退出红灯聚光模式。

强化·后撤
当【红灯光能】满时，共鸣技能替换为强化·后撤，造成导电伤害，并进入黄灯聚光模式，此次伤害为普攻伤害。
黄灯聚光模式期间，飞星替换为强光，造成伤害的倍率提升，回复的【光能】增加。
施放6次强光后，退出黄灯聚光模式。
```

口径（Wu 已拍，沿用）：**W-01 资源不足不抹技能其他后果**；「替换门」只做诊断/可得性；未知量不猜。

---

## 3. 资源 / 规则 / 读者（按 Wu 四类）

### 3.1 新增资源（`data/机制-状态.js` → `DATA_STATES.灯灯.res`）

| 资源 | 声明 | 类型 | 生成/写入 | 读者（四类） | 入口 |
|---|---|---|---|---:|---|
| `ddSeg` | `max:4`、`init:0`、`internal:true` | 段数（内部簿记） | 延1 的 take **之后** `set: min(4, floor(removed/25))`（`removed` = 本次实消，夹上限后） | **B 段数派生**（`a32` 追加段） | 资源账本/逐行账本（只读）；无轴行字段 |
| `ddJgLeft` | `max:6`、`init:0`、`internal:true` | 计数（内部簿记） | a41 → 4；a51 → 6；红灯侧 a14/a15/a16/z11 各 −1；黄灯侧 a31 各 −1（`max(0, …)`） | **C 形态窗**（退出计数，只记账） | 资源账本/逐行账本（只读） |
| `blocked` | `max:999`、`init:0` | 计数（可得性诊断） | a41 时 `黄灯光能<100` +1；a51 时 `红灯光能<100` +1 | **B 门槛·诊断**（不建吞技能门） | 资源账本/逐行账本（只读） |

> 三者**均无乘区读者**（不写 `add/buff/vuln/mult`）：`ddSeg` 读给 `append.times`、`ddJgLeft` 读给自己的 −1 与守卫、`blocked` 只进账本。

### 3.2 新增 7 条规则（灯灯 rules 8 → 15）

| # | 规则 | 原文锚 | 说明 |
|---:|---|---|---|
| ① | `hit/pre` `when:{skill:"a32"}` `if:"res.ddSeg > 1"` → `append:{skill:"a32", times:"res.ddSeg - 1", split:true}` | 「每25点…段数加1，最多4段」 | 轴行 `a32` = 施放这一刀（第 1 段），追加 `ddSeg-1` 段；`split:true` ⇒ 每段一条命中行 |
| ② | `hit/pre` `when:{skill:"a41"}` → `set:{ddJgLeft:4}` | 「强化·前扑…进入红灯聚光模式」「施放4次普攻或重击后退出」 | 进入红灯聚光时置 4 |
| ③ | `hit/pre` `when:{skill:"a51"}` → `set:{ddJgLeft:6}` | 「强化·后撤…进入黄灯聚光模式」「施放6次强光后退出」 | 进入黄灯聚光时置 6 |
| ④ | `hit/after` `when:{skills:[a14,a15,a16,z11]}` `if:"res.ddRed && res.ddJgLeft > 0"` → `set:{ddJgLeft:"max(0, res.ddJgLeft - 1)"}` | 红灯聚光侧「普攻或重击」 | 红灯侧 4 次 |
| ⑤ | `hit/after` `when:{skill:"a31"}` `if:"!res.ddRed && res.ddJgLeft > 0"` → 同上 | 黄灯聚光侧「强光」 | 黄灯侧 6 次 |
| ⑥ | `hit/pre` `when:{skill:"a41"}` `if:"res.黄灯光能 < 100"` → `gain:{blocked:1}` | 「当【黄灯光能】满时，共鸣技能替换为强化·前扑」 | 可得性未达 +1，**伤害照算** |
| ⑦ | `hit/pre` `when:{skill:"a51"}` `if:"res.红灯光能 < 100"` → `gain:{blocked:1}` | 「当【红灯光能】满时…强化·后撤」 | 同上 |

另：延1 的两条 take 规则各补 `set:{ddSeg:"min(4, floor(removed / 25))"}`（第 2 条规则体，不新增规则）。

### 3.3 关键取舍（写进声明注释，防后人改回）

1. **段数读真消耗量，不读轴级输入**：`removed` 来自引擎 `_steps` 的 take 实扣量（夹上限后），`set` 按 take→gain→set 固定序求值。
2. **`times` 不能写 0**：引擎 `Number(_num(...)) || 1` 会把 0 当 1 ⇒ 用 `if: res.ddSeg > 1` 门 + `times = ddSeg - 1`；`ddSeg ≤ 1` 时一条都不追加。
3. **W-01**：实消 <25（`ddSeg=0`，原文「不可施放」）时**不吞技能** —— 轴行 `a32` 仍按 1 段结算，差异由 `ddSeg=0` 可判（C758 ⑥ 守着）。
4. **聚光退出只记账**：聚光倍率在独立技能条目（a14~a16/z11/a31），退出**不清池子、不吞技能**；`ddJgLeft` 兼作「在不在聚光」位（0 = 不在/已退出）。
5. **侧别门**：黄灯聚光里施放红灯聚光技能 `a14` **不**扣黄灯计数（C759 ④ 守着）。

---

## 4. 数字归因（逐行）

### 4.1 baseline rotation（重锁的 4 张卡）

变化来源**唯一**：`a32` 从「1 段」变「4 段」，追加 3 段由 `append` 逐段结算（`split:true`）。

| 卡 | 旧 cum | 新 cum | Δ | 旧命中 | 新命中 | 组成（追加 3 段） |
|---|---:|---:|---:|---:|---:|---|
| `rotation/灯灯@c0` | 129,531.248 | 140,536.681 | **+11,005.433** | 12 | 15 | 3 × 3,668.478（a32 单段） |
| `rotation/灯灯@c1` | 129,531.248 | 140,536.681 | **+11,005.433** | 12 | 15 | 3 × 3,668.478 |
| `rotation/灯灯@c3` | 148,513.430 | 159,518.863 | **+11,005.433** | 12 | 15 | 3 × 3,668.478（C2/C3 不作用 a32） |
| `rotation/灯灯@c6` | 175,421.745 | 202,403.094 | **+26,981.349** | 12 | 15 | 3 × 8,993.783（C5 `mu_25` 倍率 +100% ⇒ 149.12 基础，对追加段同源生效） |

**0 漂移的卡**：`panel/灯灯`、`case/灯灯/{a01,a21,a41,r1,a32}`、`comp/灯灯~菲比/*`、`comp/灯灯/a01/afterA41`、`unit/灯灯/a21/*`。
- `case/灯灯/a32` 是**单技能隔离卡**（轴里没有延1）⇒ `ddSeg=0` ⇒ 不追加，数字一位不动（这也是「段数不是凭空加」的旁证）。
- 其余 0 漂移的原因：三条新资源都无乘区读者，`blocked`/`ddJgLeft` 只记账。

### 4.2 指纹轴（`migrate-fingerprint` 内置轴，与 baseline rotation 不是同一套）

| 段 | 旧 cum | 新 cum | Δ | 行数 |
|---|---:|---:|---:|---|
| 灯灯@0 / @1 | 54,699.614 | 59,247.611 | +4,547.997 | 12 → 15 |
| 灯灯@3 | 62,590.139 | 67,138.136 | +4,547.997 | 12 → 15 |
| 灯灯@6 | 75,269.246 | 86,691.864 | +11,422.618 | 12 → 15 |

全库指纹：**4233 → 4245 行**（+12 = 4 链 × 3 段），**差异 0**。

---

## 5. 重锁与留痕

| 对象 | 处置 | 留痕 |
|---|---|---|
| `_scripts/baseline/rotations/灯灯@c{0,1,3,6}.json` + `cards/灯灯.json` + `manifest.json` | `baseline-gen --chars=灯灯 --relock=pending --reason="…"`（卡本是 pending，可重锁） | `manifest.relock.reason` + `manifest.relock.oldValues` 4 条（每张卡 `expect.cum` / `expect.cumRaw` / `expect.hitCount` 的 from→to，见 §4.1 数字） |
| `_scripts/fingerprint/evcov-pre.json`（旧轴 234 段签名 + `rebaselined` 86 条） | 灯灯 4 段 `axes` 签名改到新值，并各加一条 `rebaselined`（`fpFrom`/`fpTo`/`cum`/`rows`/`why`）⇒ **86 → 90** | C672/C678 的 `rebaselined.length === 90`；判据形状一字未改（`fpFrom ≠ fpTo`、当前值恰等于重录值、其余段严格相等） |
| 指纹存档 | **不覆盖历史证据**：新档 `_scripts/fingerprint/archive/fp-archive-dengdeng-light.json`（`--archive-tag dmg-dengdeng-light`，3,028,215 B / sha256 `db9f5072…0407`）；旧档 `fp-archive-agent-text-final.json` 原样保留（4d22d2e1…b589e2） | `--vs-archive` 新档：**4245 行 / 差异 0 / 硬失败 0**；对新档旧档：**8 硬失败**（灯灯 4 链 × ROWCOUNT+CUM），即本轮的有意改口，逐条可读 |
| `_scripts/migrate-fingerprint.mjs` | 灯灯补进 `DECL_ONLY`（只跑声明侧），并在名单注释与表头写明**事实与替代守卫** | 见 §7「覆盖面」 |
| `_scripts/resource-model-admission.json` | `--admission --write` 重冻结（不手改） | 285/285/0；`source.data.sha256 = 59b06af1…b9897`（= 当前 `data/机制-状态.js`） |

---

## 6. 模型包 / 准入 / 运行时

| 指标 | 起点 `bbca9f36` | 本 lane | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0（灯灯 g4 已出包） |
| 资源条目 | 282 | **285** | **+3**（`ddSeg` / `ddJgLeft` / `blocked`） |
| StateWriteDef | 359 | **365** | +6（2 条 `ddSeg`、4 条 `ddJgLeft`；`blocked` 走 SourceDef） |
| SourceDef | 170 | **172** | +2（两条 `blocked` 的 `gain`） |
| ConsumerDef / PassiveDef / AnomalyDef / WindowDef / AxisInputDef | 105 / 50 / 19 / 55 / 28 | **同** | 0（本批不加未知量、不加窗、不加读者形态） |
| kind 分布 | internal 3 / count 126 | **internal 5 / count 127** | +2 / +1 |
| unmapped | 458 | **463** | +5（append 与两条「写读同资源」的守卫规则不进模型面） |
| adapter dry-run | — | **PASS**：errors 0 / violations 0 / blocksB1c 0 / windows.partial 0 | — |
| 内联包 `ui-v2/build/resourceModelPackagesData.js` | 635,644 B | **642,179 B**（sha256 `5b42654c…3c32`） | +6,535 B（`--write` 幂等，`--check` 守漂移） |
| 准入 | 282/282/0 | **285/285/0**（sha256 `402ef9b3696099ae3fc919c99e49a1be27e60e1c90a1ca7a5c6070a7d8cf9e0b`） | +3 supported |
| 灯灯逐资源准入 | — | `blocked`(count)/`ddJgLeft`(internal)/`ddRed`(flag)/`ddSeg`(internal)/`红灯光能`/`黄灯光能` 全 `supported` | `unknown` 维 supported 2（两条光能），其余 `na` |
| 运行时 loader | — | **0 行改动**（本批只用既有能力：`set` 表达式 + `removed` + `append`） | — |

> `append` 属**伤害写口**、不在资源模型面内（`OUT_OF_FACE_OPS`）：loader 只接管资源写入，`a32` 追加段由引擎同一条规则产出 ⇒ 两臂（flag 关/开）逐位一致。

---

## 7. 覆盖面 vs 鉴别力（113 §7）

| 项 | 说明 |
|---|---|
| 新守的闸 | C758（段数派生：读真消耗量 / 4↔1 段 / 25·75 档 / 黄红两侧 / W-01 实消 0 仍 1 段 / 摘 append 与摘派生都必红 / 逐字节还原）；C759（聚光计数：4↔6、逐次 3·2·1·0、7 次后不再减、侧别门、摘写点必红）；C760（替换门：满↔显式 0 的 blocked 0↔1、**未满时伤害与满时逐位相同**、摘诊断必红） |
| 改判的闸 | `migrate-fingerprint` 的灯灯从「两档对拍」改成「只跑声明侧」（`DECL_ONLY`）——旧口径下 on/off 是**空转等价**（灯灯从来没有旧内联实现，g4 前连 `DATA_STATES` 都没有；g4 后也只有账本），本批一有真伤害写口就结构性必差（实测 4 链「12→15 行、+8.5%」）。**这条只跑声明侧 = 放弃 on/off 等价这一口径**，是否放过要集成会话/集成验收知悉 |
| 替代守卫 | ① C758 反向自证（摘 `append` ⇒ 4 段回 1 段；摘派生 ⇒ `ddSeg=0`）——「声明在驱动数字」这半条仍被守；② 4 条 rotation 卡 + relock `oldValues` 逐行数字；③ 新指纹档 `--vs-archive` 逐行承担等价性 |
| 看不见的地方 | ① `case/灯灯/a32` 隔离卡**结构性看不见**段数（没有延1）；② 指纹 `AXES` 只跑 12 行内置轴，**看不见** `a14~a16/z11/a31` 的聚光计数与 `blocked`（两者本来就只记账、不动数字，由 C759/C760 的现场臂守）；③ UI 渲染层 0 改动（新资源 `internal:true` 不进「满值/异常」面） |

---

## 8. 测试读数

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（755 项）**；新增 C758/C759/C760 全 PASS；C743 53 包/285 资源；C672/C678 旧轴 234 段 0 漂移 + 重录 90 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓ / 闸1b ✓ / 闸1c ✓ / 闸2 19 类 |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；W=72（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57`；规则 590→**597** |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422 / 逐位一致 422 / 差异 0 / 准入 supported 285/285** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 / 差异 0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **PASS**：resources 285 / supported 285 / blocked 0 / sha256 `402ef9b3…9e0b` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**（七项改坏必红、包与结果逐字节还原） |
| 8 | `cd ui-v2 && node --test tests/*.test.js` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| 9 | `node _scripts/agent-text-lint.mjs --root . --json`（另跑 `--strict-path-refs`） | 0 | `ok:true`，errors 0 / warnings 0 / 29 项全 pass |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | 检查 11 份文档 / 违规 0 处（PASS） |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| 12 | `node _scripts/migrate-fingerprint.mjs --json` | 0 | **合计 4245 行 / 差异 0**；29 角色旧内联已删 + 26 角色只跑声明侧 |
| 13 | `node _scripts/migrate-fingerprint.mjs --vs-archive _scripts/fingerprint/archive/fp-archive-dengdeng-light.json` | 0 | 60 角色 / 236 段 / **4245 行 / 差异行 0 / 硬失败 0** |
| 14 | `node _scripts/resource-model-adapter.mjs --dry-run` | 0 | 角色 56 失败 0；resources **285**+7、stateWrites **365**+4、sources **172**、unmapped **463**、errors 0 / violations 0 / blocksB1c 0 |
| 15 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（`data/机制-状态.js` 仍是 **CRLF**：12,147 行 CRLF / 0 bare-LF，未转行尾） |

> 环境说明：克隆里没有 `ui-v2/node_modules`（未跟踪）⇒ C743/C745/C672/C678 这些要 import `acorn` / 起子进程的项一开始红；从主库复制 `ui-v2/node_modules` 后全绿（不是代码问题）。`baseline-gen` 另需 `.jxai/tmp/echo_final2.json`（未跟踪的官方面板源），同样从主库复制。这两项都**没进提交**。

### 8.1 C758–C760 关键判据（原文照录）

- **C758**：`ddSeg[[4,0,true]]`｜只有 a32 ⇒ ddSeg 0、段数 1｜延1 实消 100 ⇒ ddSeg 4、段数 4（累计 1,915.200）｜实消 25/75 ⇒ ddSeg 1/3、段数 1/3｜黄灯分支（e11→延1）⇒ ddSeg 4、段数 4｜W-01 实消 0 ⇒ ddSeg 0、轴行仍 1 段（478.800）｜反向：摘 append ⇒ `{n:1,ddSeg:4}`（还原 `{n:4,ddSeg:4}`）、摘延1 派生 ⇒ `{n:1,ddSeg:0}`（还原 `{n:4,ddSeg:4}`）｜逐字节还原 ✓
- **C759**：a41 ⇒ 4、a51 ⇒ 6、无强化技 ⇒ 0｜红灯逐次 `[3,2,1,0,0]`｜黄灯逐次 `[5,4,3,2,1,0,0]`｜侧别门：黄灯聚光里 a14 ⇒ 6（不扣）｜反向：摘 a41 写 ⇒ 0（还原 2）｜逐字节还原 ✓
- **C760**：`blocked[[999,0]]`｜a41 满 ⇒ 0、显式 0 ⇒ 1（伤害 2,512.907 ↔ 2,512.907 逐位同）｜a51 满 ⇒ 0、显式 0 ⇒ 1（1,725.216 ↔ 1,725.216）｜反向：摘 a41 诊断 ⇒ 0（还原 1）｜逐字节还原 ✓

---

## 9. UI 入口（本批 0 行 UI 代码）

- **输入项**：无新增。轴行字段仍只有 g4 的 `ddH`（黄灯光能起手值）/ `ddR`（红灯光能起手值）；**没有**新增轴级输入。
- **输出显示处**：轴行「资源」列旁的逐行资源账本（`resourceStateLedger.before/after/delta`）与资源流转台账里可见 `ddSeg`（本次延奏派生段数）/ `ddJgLeft`（聚光剩余施放次数）/ `blocked`（替换未满次数）；`a32` 的追加段在**命中明细账本**里以独立行显示（`mechAppend:true`，时刻与主命中相同），伤害汇总、曲线与饼图自动包含。
- 三个新资源声明为 `internal:true`：显式不进「默认满值」与「异常」两面（与 `穗穗.ssForm` / `绯雪.fxForm` 同口径），避免误判「满值」。

---

## 10. 待裁（交 Wu / 集成会话）

| # | 事项 | 现状 | 选项 |
|---:|---|---|---|
| 1 | 「红灯聚光期间**回复的【光能】增加**」的增量 | **未接**（原文只说「增加」，无数值） | A 保持不猜（现状）；B 提供实测增量后按轴级输入接 |
| 2 | 强光穿射「**≥25 才可施放**」要不要做**硬门**（实消 <25 ⇒ 0 段） | 现按 W-01 **不吞**：轴行 a32 仍按 1 段结算，`ddSeg=0` 可判 | A 保持不吞（建议）；B 改成硬门（会让「少于 25 点仍排了 a32」的轴降数字） |
| 3 | 聚光计数的**计什么**：本批按「施放次数」，红灯侧名单 = a14/a15/a16/z11（红灯聚光四件） | 若实机把红灯·普攻 a21~a23 / a13 / s1 也算进「4 次」，需扩名单 | A 保持（数据里聚光是独立技能条目）；B 扩到整个红灯族普攻/重击 |
| 4 | 一次延奏后**第二个 a32** 会复用同一 `ddSeg`（不消费） | 与「一次延奏一次强光穿射」一致 | A 保持（建议）；B 改成消费一次性（第二个 a32 只剩 1 段） |
| 5 | 追加段是否算**协同**（`append.coop`）/ 是否逐段独立暴击 | 现与主命中同源（非协同、`split` 逐段独立结算） | A 保持（原文只说「此次伤害为普攻伤害」）；B 按协同处理（会改协同桶与 `probWin`） |
| 6 | C5【光能充满时强光穿射倍率 +100%】对**追加段**同源生效 | 是（`mu_25` 随 nowActive 快照进追加段，c6 每段 149.12） | A 保持；B 只加一段（需实机证据） |
| 7 | 灯灯改判 `DECL_ONLY`（只跑声明侧） | 已在 `migrate-fingerprint.mjs` 落注释 + 替代守卫 | 若集成方要求保留两档对拍，需要另设「有意差异」登记（现有 `--intent-diff` 只支持「累计严格相等」的纯账本差，容不下本批的 cum 变化） |

---

## 11. 工作树与提交边界

- 改动文件（显式路径提交，**未推送**）：
  - `data/机制-状态.js`（灯灯块：3 资源 / 7 规则 / 注释与 note）
  - `ui-v2/build/resourceModelPackagesData.js`（`--write` 重生成）
  - `_scripts/resource-model-admission.json`（`--admission --write` 重冻结）
  - `_scripts/resource-model-runtime-verify.mjs`（冻结策略 282→285）
  - `_scripts/resource-model-runtime-selftest.mjs`（期望 supported 285）
  - `_scripts/test-engine.mjs`（C743/C744 计数 282→285、C672/C678 重录 86→90、**新增 C758–C760**）
  - `_scripts/migrate-fingerprint.mjs`（灯灯进 `DECL_ONLY` + 表头/名单注释）
  - `_scripts/fingerprint/evcov-pre.json`（灯灯 4 段签名 + 4 条 `rebaselined`）
  - `_scripts/fingerprint/archive/fp-archive-dengdeng-light.json`（**新档**，旧档不动）
  - `_scripts/baseline/rotations/灯灯@c{0,1,3,6}.json`、`_scripts/baseline/cards/灯灯.json`、`_scripts/baseline/manifest.json`、`_scripts/baseline/report/manual-checklist.md`（重锁产物）
  - `ui-v2/tests/resourceModelRuntime.test.js`（计数 282→285）
  - `_work/dmg-dengdeng-light.md`（本报告）
- 未提交/未跟踪：`ui-v2/node_modules`（从主库复制，仅本机跑测用）、`.jxai/tmp/echo_final2.json`、探针脚本（`.jxai/tmp`）。
- 未做：`verify-all`（九闸）、`npm run build`、8787、受限权限档补验、推送。