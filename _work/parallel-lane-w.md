# parallel/w · J-121 追加段真实附加晚判 + J-122 千咲 C1 真附加触发

> 工作区：`C:\002START\ww-parallel\lane-w`
> 分支：`parallel/w`
> 基线：`36a90cce470a1c53abad5eebb21bdd7b642558ad`
> 派单：数字助理 2026-12-05 14:47
> 新测试编号：**C658**
> 边界：只跑 `test-engine` / `baseline-run` / `schema-check` / `migrate-fingerprint`；不跑 `verify-all`、不跑两档、不构建 `ui-v2/dist`、不推送、不修改主仓库。

## 0. 结论

| 项 | 结果 |
|---|---|
| **J-121** | `append` 段不重跑完整事件；在段结算前补一次 `realAttach` 窄晚判，用附加账游标只读 post 新增附加，与主晚判共用 `realAttachDone`，新窗从下一段/下一事件起生效。无递归、无重复开窗。 |
| **J-122** | 千咲 C1 两半改到真实附加虚无绞痕那一拍：`qx_c1_atk` 每次附加刷新 30% 攻击/15s；`qx_c1_fix` 每战一次 61803。静态 `qx_c1_fix` 删除；磁盘原本缺失的 `qx_c1_atk` 按原文补回。 |
| **测试** | `test-engine` **650 → 651 项，全部通过**；新增 C658，改口 C610 源码锚与 C614 追加段“下一击”断言。 |
| **基准** | 重锁 3 个文件：`cards/千咲.json`、`cards/丽贝卡.json`、`rotations/丽贝卡@c6.json`；`baseline-run` **1193/1193，漂移 0/0，exempt 1**。 |
| **指纹** | 改前对比 **8 行 / 12 硬失败**，全部有意；四轴逐行差求和等于累计差（最大误差 `1.91e-11`）。最终 post 档自比 **4025 行 / 差异 0**。 |
| **结构** | `schema-check` **H=0 / W73（S3 72 + S4 1）**。 |

## 1. 原文与改前缺陷

### J-121：追加段没有完整事件

- `append` 是同一次施放里的后续命中，不是独立事件。
- lane-m 已补 `onCoopHit` / `probWin`，但 `TL.lateTrig` 仍在主命中前运行，post 里的 `target` 真实附加账追加段看不到。
- 不能把追加段送回完整事件循环：`Mech.post` 会再次生成同一条 `append`，形成递归。

### J-122：千咲 C1

`_scripts/_appfeng-cache/1508.json` `mingzuo[1]`：

> 千咲施加虚无绞痕时，触发下述效果：·自身攻击提升30%，持续15秒。·对目标造成61803点固定湮灭伤害，最多可将目标生命扣除至61.80%，同一目标最多可受到1次该伤害。此次伤害为普攻伤害，不受伤害加成影响。

改前磁盘事实：

- `qx_c1_fix` 是静态 `once + skill:"任意"`，按千咲首次任意命中触发。
- 全库没有 `qx_c1_atk`，只有文档提到它；即 30% 攻击/15s 半边实际缺失。
- 因此轴首不是共鸣技能/收弦时，61803 会错拍；攻击窗则完全没有。

## 2. 生产实现

### 2.1 引擎：`鸣潮伤害模拟器.html`

1. `Mech.attachOf(from)` 增加可选游标；不传参数保持旧口径。
2. `TL.lateTrig` 支持 `ctx.attachFrom` / `ctx.appliedFrom`，只读指定区间后的真实附加账。
3. `target.ledgerOnly:true`：只写真实附加账与 `appliedEffects`，不新建第二份 `targetState`。
4. `runSimulation` 在 `Mech.post` 前记录 `_postAttachFrom` / `_postAppliedFrom`。
5. 新增 `_appendSegActive(base,t,evt)`：
   - 先把已存在的 `onEffect + realAttach` 窗并入本段生效表；
   - 再调用一次 `TL.lateTrig({realAttachOnly:true, deferNow:true})`；
   - 新窗不加入当前段，只供下一段/下一事件；
   - 与主晚判共用 `realAttachDone`，同一事件不重复开窗。
6. append 消费点统一构造 `_apEv`（含 `mechAppend:true`、真实 `chr/skill/coop`），协同段继续复用 `_coopSegActive`。

### 2.2 千咲：`data/机制-状态.js`

- 新增 `res.c1FixDone` 标志。
- 规则 ①/⑥ 在刷新 `jiaoUntil` 后写 `target:{name:"虚无绞痕", add:1, effect:false, ledgerOnly:true, by:"千咲"}`。
- 新增规则 ⑥a：
  - `on:"hit", phase:"pre", anyChr:true, chainMin:1, if:"!auto", when:{effAny:["虚无绞痕"]}`；
  - `qx_c1_atk`：`zone:"atk"`、`0.30`、`dur:15`、`thisHit:true`、`forChr:["千咲"]`；
  - `qx_c1_fix`：`zone:"fixDmg"`、`61803`、`start/end:"t"`、`thisHit:true`、`forChr:["千咲"]`、`if:"!res.c1FixDone"`；
  - `set:{c1FixDone:true}`。

### 2.3 静态表：`data/增益-BUFFS.js`

删除静态 `qx_c1_fix`，避免与规则 ⑥a 双算。`qx_c1_atk` 不存在静态副本。

## 3. C658 覆盖

C658 使用生产引擎 + 现场注入的真实附加/追加规则，覆盖：

1. 源码游标、窄晚判、`deferNow` 与共享去重锚。
2. append：主命中不吃新窗，第一追加段不吃，第二追加段与下一事件吃；全程只一条窗。
3. 非 append：原 `pre target → 原晚判` 路径行为不变。
4. 队友：队友事件驱动、`by:"owner"` 归属的追加段也能开窗，受益者仍是声明者。
5. 反向：停用 `mechAppend` 晚判后窗消失，还原后逐位回来。
6. 千咲 C1：普攻不触发；e01 同拍吃 61803 + 攻击窗；后续附加只刷攻击窗；到期消失；反向改触发名单后两半都消失。

运行原文（末行细节）：

```text
PASS C658 ... ①源码游标/窄晚判/去重=true｜②append 窗=[[1,6,0.2]]、本击/下一段/下一事件=false,true,true｜③非append 本击/下一击=false/true｜④队友 append 归属=[["卡卡罗",false]]、下一击=true｜⑤REV 停用append晚判窗=[]、还原逐位=true｜⑥千咲C1 静态=0/0、ledgerOnly=2、窗=[["qx_c1_atk",0.3,20,35],["qx_c1_fix",61803,2,2]]、fix逐击=0/61803/0/0/0 ... ｜C1 REV 窗=[]、还原逐位=true
全部通过 (651 项)
```

## 4. 重锁与基线数字

生成命令：

```powershell
node _scripts\baseline-gen.mjs --chars='千咲,丽贝卡' --relock=pending --reason='parallel/w J-121/J-122：追加段真实附加晚判生效；千咲C1改真实附加虚无绞痕触发（61803每战一次+攻击30%/15s），重锁千咲与丽贝卡受影响卡'
```

`manifest.relock.oldValues` 3 条：

- `_scripts/baseline/cards/千咲.json`
- `_scripts/baseline/cards/丽贝卡.json`
- `_scripts/baseline/rotations/丽贝卡@c6.json`

代表读数：

| 卡/链 | 改前 | 改后 | 差 | 原因 |
|---|---:|---:|---:|---|
| `case/千咲/r31` c1 | 117895.256 | 56092.256 | -61803.000 | 首击 r31 不附加绞痕，不再错吃 61803 |
| `case/千咲/r21` c1 | 75546.227 | 13743.227 | -61803.000 | 同上 |
| `case/千咲/e11` c1 | 69628.962 | 70575.441 | +946.479 | e11 真实附加，同拍 +30% 攻与 61803 |
| `case/千咲/e21` c1 | 65628.228 | 3825.228 | -61803.000 | e21 不附加绞痕 |
| `case/千咲/a01` c1 | 63585.507 | 1782.507 | -61803.000 | 普攻不附加绞痕 |
| `case/丽贝卡/z31` c6 | 79648.392 | 113843.159 | +34194.767 | 主命中附加骇破偏移后，追加段开始吃真实附加窗 |
| `case/丽贝卡/z41` c6 | 72178.008 | 106303.415 | +34125.407 | 同上 |
| `rotation/丽贝卡@c6` | 395758 | 429953 | +34195 | 同一机制在整轴上的累计 |

两条预设 KPI 未动：`plan_jin = 1091341`、`plan_zanfei = 2288638`。

## 5. 指纹逐行归因

改前存档：`.jxai/tmp/lane-w/fp-pre.json`。
改后存档：`.jxai/tmp/lane-w/fp-post-final.json`。

| 角色/链 | 行数 | 改前累计 | 改后累计 | Δ累计 | Σ逐行差 | 误差 |
|---|---:|---:|---:|---:|---:|---:|
| 千咲 4 | 3 | 370316.717747 | 370432.735029 | +116.017282 | +116.017282 | 1.91e-11 |
| 千咲 6 | 3 | 420113.680598 | 420276.104793 | +162.424195 | +162.424195 | 1.25e-11 |
| 丽贝卡 6 | 1 | 61038.896763 | 63665.706488 | +2626.809724 | +2626.809724 | 1.00e-11 |
| 夏空 6 | 1 | 174214.674746 | 175339.173702 | +1124.498955 | +1124.498955 | 9.09e-12 |

归因：

- 千咲：61803 从 `变1` 移到真正附加绞痕的 `e01`；攻击窗只给千咲。
- 丽贝卡：z31 主命中附加骇破偏移后，追加段吃 `lbk_c2_deep/lbk_c5_skl/lbk_hb30/smwgzy_p1a/b`。
- 夏空：r01 追加段吃主命中风蚀附加打开的 `lyjs_p5a/b`。

## 6. 四闸最终回执

| 闸 | 命令 | 结果 | 退出码 |
|---|---|---|---:|
| 引擎测试 | `node _scripts/test-engine.mjs` | `全部通过 (651 项)` | 0 |
| 基准卡 | `node _scripts/baseline-run.mjs` | `1193/1193 通过 ｜ 权威漂移0 ｜ 未核漂移0 ｜ exempt1`；闸0✓、闸1b✓、闸2 19/19 | 0 |
| 结构契约 | `node _scripts/schema-check.mjs` | `H=0 / W73（S3 72 + S4 1）`，`结论：结构契约通过` | 0 |
| 指纹 | `node _scripts/migrate-fingerprint.mjs --vs-archive .jxai\tmp\lane-w\fp-post.json` | `命中4025行｜差异0行｜结论：逐位等价 ✅` | 0 |

日志目录：`C:\002START\ww-parallel\lane-w\.jxai\tmp\lane-w\`。

## 7. 反向、边界与未做

- C658 内反向：停用 append 晚判、改坏千咲 C1 触发名单，均判红；还原后逐位恢复。
- 未跑 `verify-all`、未跑两档、未构建 dist、未推送。
- 齿轨轮回「一定时间内」缺时长、锁定目标无事件源仍挂。
- C1 三态关闭 `qx_c1_fix` 时会消耗一次性标志：表达式白名单没有 `offIds`，本批不扩原语，登记后续。
- 主仓库只读复制了 gitignored 物料 `.jxai/tmp/echo_final2.json` 供基准生成器使用；主仓库未修改。

## 8. 改动文件

- `鸣潮伤害模拟器.html`
- `data/机制-状态.js`
- `data/增益-BUFFS.js`
- `_scripts/test-engine.mjs`
- `_scripts/baseline/cards/千咲.json`
- `_scripts/baseline/cards/丽贝卡.json`
- `_scripts/baseline/rotations/丽贝卡@c6.json`
- `_scripts/baseline/manifest.json`
- `_scripts/baseline/report/manual-checklist.md`
- `机制交流/98-近似机制清单.md`
- `机制交流/112-机制层完善_待你评判.md`
- `_memory/MEMORY.md`
- `_memory/WORKLOG.md`
- `_work/parallel-lane-w.md`

提交使用逐个确认的显式路径；仓库无远程，未推送。
