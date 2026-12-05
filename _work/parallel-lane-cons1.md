# parallel/cons1 · 丹瑾 C1 受击掉层（C668）

- 工作区：`C:\002START\ww-parallel\lane-cons1`
- 分支：`parallel/cons1`
- 基线：`9b39cb0`
- 派单：数字助理 2026-12-05 18:53
- 范围：只在本克隆实现丹瑾 C1 受击掉层，新增 C668 与必要基准卡/探针，跑四闸 + `phase-fields`，显式路径提交。
- 明确未做：`verify-all`、两档串行回归、`domtest`、`ui-v2/dist` 构建、主仓库改动、推送。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 机制 | 丹瑾 C1「每次受到伤害时减少 1 层」已接 EV1 通用 `damaged` 事件 |
| 引擎 | `鸣潮伤害模拟器.html` **0 行**；纯数据消费者 |
| 数据规则 | `{ on:"damaged", chainMin:1, if:"res.朱蚀 > 0", take:{朱蚀:1} }` |
| 测试 | 新增 **C668**；`test-engine` **663 → 664** |
| 基准卡 | 新增无受击/受击成对轴 2 张；轴卡 **374 → 376** |
| 四闸 + 矩阵 | **664 / 1202·漂移0-0 / H=0·W73 / 4067·差0 / 踩点0** |
| 基线 | 四条 KPI 一位未动 |
| 反向 | 文件级 `take:1→0` ⇒ `baseline-run` **1201/1202**，唯一红 = 新受击卡；还原后复绿 |

## 1. 原文与现状

原文（`_docs\共鸣链原文汇总.md` 丹瑾 C1，`_scripts\_appfeng-cache\1602.json`）：

> 丹瑾攻击携带共鸣技能朱蚀之刻的目标时，自身的攻击提升5%，持续6秒，可叠加6层，每次受到伤害时减少1层。

改前 `DATA_STATES.丹瑾` 已有：

- `stack.朱蚀`：`max:"chain >= 1 ? 6 : 0"`、`dur:6`、`decay:"refresh"`、每层 `atk +5%`；
- `hit/pre` 获取规则：条件成立 `gain:{朱蚀:1}`；
- 缺的只有「受到伤害」事件消费者。

EV1 已提供统一事件契约与派发器：

- 事件行 `{t, chr, event, mode?, target?, hpAfter?, note?}` 没有 `skill`；
- `Mech.eventStep` 统一派发；
- 同刻按轴序，事件早于该刻命中；
- 事件行在 `_axisPlay` 建立时摘除，不产伤、不产命中、不吃资源自动消耗。

## 2. 实现

### 2.1 数据规则

`data\机制-状态.js`：

```js
{
  on: "damaged", chainMin: 1, if: "res.朱蚀 > 0", take: { 朱蚀: 1 },
  why: "mingzuo C1 ——「每次受到伤害时减少1层」。0 层门必须有：`take` 走 `_set`，只夹上限不夹下限；"
    + "窗外由 `stackStep` 先清层，门内每次受击连续扣 1，窗外/0 层不复活也不变负。",
}
```

### 2.2 为什么 0 层门不可省

现有 `take` 走 `_steps → _set`，`_set` 当前是：

```js
st.res[rid] = Math.min(_max(st, rid, env), Number(v) || 0);
```

它只夹上限，不夹下界。因此 0 层直接 `take 1` 会写成 `-1`。本批**没有顺手改全局 `_set` 语义**，而是用 `if:"res.朱蚀 > 0"` 在丹瑾这条规则上局部守住，避免影响所有既有负向 `set`/表达式路径。

### 2.3 6 秒窗内/外

- 窗内：每次 `damaged` 连续 `take 1`，不刷新 6 秒窗（`decay:"refresh"` 只在 `gain` 时刷新）；
- 窗外：`_fireEvent` 先推进 `stateTick`、再 `stackStep` 清过期层，随后才派发事件 ⇒ 规则看到 0 层，0 层门挡住；
- 边界：末次获得 `t=0.6`，窗口 `until=6.6`；`t=6.6` 仍有效，`t=6.6001` 已清层。

### 2.4 事件行进入基准卡的形状

`_scripts\baseline-gen.mjs` 与 `_scripts\baseline\comparators.mjs` 的 `fullRow` 同批增加事件行透传分支：

```js
if (r && r.event) return { ...r };
```

事件行不再补 `mult/times/res/note`，更不会补 `skill`，保持 EV1 七字段契约。技能行仍走原默认值，行为不变。

## 3. C668

新增固定 **C668**，六组：

1. **形状/单一消费者**：丹瑾只有一条 `damaged` 规则，`chainMin=1`、`if="res.朱蚀 > 0"`、`take.朱蚀=1`；层数规格仍为 6 层 / 6 秒 / refresh / 每层 5%。
2. **链门与真实叠层**：1 链 6 次命中后朱蚀 6；0 链不获取。
3. **6 秒窗内连续受击**：6 层后三次受击，观测 `z11` 吃 3 层攻击（`atk = 0层atk + 3×每层增量`），最终因观测命中再 `gain 1` 回到 4。
4. **同刻顺序**：同刻两次受击连续扣 2；把命中行写在事件行前，事件仍先派发，命中吃扣后的 5 层。
5. **0 层/扣干/边界/零伤**：0 层双受击规则 `[0,0]`；2 层连受 4 次规则 `[1,1,0,0] → 0`；6.6s 边界扣、6.6001s 窗外不扣；纯事件轴 0 命中/0 伤害。
6. **反向**：现场摘掉 `damaged` 规则 ⇒ 三次受击全部规则 0、朱蚀保持 6；还原后层数/伤害/命中逐位回来。

真实输出：

```text
PASS C668 丹瑾C1受击掉1层(0层门/6秒窗/同刻轴序/事件零伤/反向·lane-cons1)
分组 [形状/链门/窗内/同刻/0层/边界/零伤/反向]=[true,true,true,true,true,true,true,true]
```

既有 C350 的 `rules === 3` 按事实改为 **4**（C1 gain / C1 damaged take / C2 写 / C2 撤），判据未放宽。

## 4. 基准卡

新增两张同面板、同技能行、同链数卡，只差 3 条事件行：

| 卡 | 累计 | 命中 | 说明 |
|---|---:|---:|---|
| `rotation/丹瑾@c1.djC1NoDamaged` | **43,620** | 7 | 6 次 `a1` 叠满后 `z11` 吃 6 层 |
| `rotation/丹瑾@c1.djC1Damaged` | **42,122** | 7 | 同前，`z11` 前 3 条 `damaged`，吃 3 层 |

事件行不增加命中数；受击臂累计少 **1,498**。生成器只重生成丹瑾，`manifest.counts.rotations` **374 → 376**。

## 5. 四闸 + `phase-fields`

| 闸 | 真实结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **全部通过 (664 项)**，exit 0 |
| `node _scripts\baseline-run.mjs` | **1202/1202 通过**；权威漂移 0、未核漂移 0、exempt 1；闸0 60/376/296/181/288/1；闸1b 三处逐字；闸2 19/19 |
| `node _scripts\schema-check.mjs` | **结论：结构契约通过**；S0~S5 全 H=0；W = S3 72 / S4 1 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive ...\ev-final\post\fp-archive-ev-final.json` | **命中 4067 行｜差异 0 行**；逐位等价 |
| `node _scripts\phase-fields.mjs` | **RESULT: PASS —— 踩点 0 条**；现有 439 条 rules / 22 档位 |

四条 KPI：

```text
plan_jin             1,091,341
plan_zanfei         2,319,469
plan_zanfei_50s_ref 5,495,161
plan_jin_60s_ref    3,761,131
```

一位未动（默认轴没有 `damaged` 行）。

## 6. 文件级反向自证

把数据规则临时改为：

```js
take: { 朱蚀: 0 }
```

跑 `baseline-run`：

```text
✗ [未核] rotation/丹瑾@c1.djC1Damaged
整轴累计 期望 42122 实际 43620（差 1498 / 3.56%）
汇总：1201/1202 通过 ｜ 权威漂移 0 ｜ 未核漂移 1 ｜ exempt 1
结论：✗ 有漂移（退出码 1）
```

唯一红项正是新受击卡，证明卡网对这条机制有牙。随后逐位还原 `take:{朱蚀:1}`，最终五闸复绿（见 §5）。

## 7. 覆盖面与边界

- 指纹 `AXES` 仍没有事件行，因此 **4067 行差异 0 = 指纹看不见事件**，不是「事件机制被指纹证明」。本批由 **C668 + 两张事件基准卡** 守门。
- EV1 的通用性质（同刻轴序、事件早于命中、事件零伤）仍由 C666 守；C668 守丹瑾消费后的层数与伤害结果。
- `hpAfter` / `target` 仍只作表达式与旁路账；本批不接扣血/死亡判定。
- 未新增近似项：`DATA_APPROX` 仍 **28 条 / wired 13**。

## 8. 文件清单

| 文件 | 改动 |
|---|---|
| `data\机制-状态.js` | +1 条 `damaged` 规则；状态/注释/note 更新 |
| `_scripts\test-engine.mjs` | +C668；C350 条数 3→4 |
| `_scripts\baseline-gen.mjs` | +2 条丹瑾附加轴；`fullRow` 事件行透传 |
| `_scripts\baseline\comparators.mjs` | `fullRow` 事件行透传（生成/复跑同形状） |
| `_scripts\baseline\cards\丹瑾.json` | 重生成戳记/引擎信息，数值 0 漂移 |
| `_scripts\baseline\rotations\丹瑾.djC1NoDamaged@c1.json` | 新卡 |
| `_scripts\baseline\rotations\丹瑾.djC1Damaged@c1.json` | 新卡 |
| `_scripts\baseline\manifest.json` | 轴卡 374→376、文件指纹、重锁历史 |
| `_scripts\baseline\report\manual-checklist.md` | 新增 2 条待核卡 |
| `机制交流\98-近似机制清单.md` | §17.1 受击掉层改已接线；+§46 |
| `机制交流\112-机制层完善_待你评判.md` | +§7.134 |
| `机制交流\26-声明化迁移台账.md` | +§4.147 / D475~D476 |
| `_memory\MEMORY.md`、`_memory\WORKLOG.md`、`AGENTS.md` | 本批记录 |
| `_work\parallel-lane-cons1.md` | 本报告 |

## 9. 提交

分支：`parallel/cons1`

显式路径提交：

```powershell
git add -- "data/机制-状态.js" "_scripts/test-engine.mjs" "_scripts/baseline-gen.mjs" "_scripts/baseline/comparators.mjs" "_scripts/baseline/cards/丹瑾.json" "_scripts/baseline/rotations/丹瑾.djC1NoDamaged@c1.json" "_scripts/baseline/rotations/丹瑾.djC1Damaged@c1.json" "_scripts/baseline/manifest.json" "_scripts/baseline/report/manual-checklist.md" "机制交流/98-近似机制清单.md" "机制交流/112-机制层完善_待你评判.md" "机制交流/26-声明化迁移台账.md" "_memory/MEMORY.md" "_memory/WORKLOG.md" "AGENTS.md"
git add -f -- "_work/parallel-lane-cons1.md"
git commit -m "feat(cons1): 丹瑾C1受击掉1层接damaged事件 -- C668+成对基准卡+四闸"
```

未推送（仓库无远程）。
