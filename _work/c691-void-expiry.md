# C691 穗穗消耗虚湮→湮灭穿透：到期清零臂定位报告

## 1. 结论

**引擎到期语义正常，失败是测试断言口径错。**

原测试用重击 `秧秧·玄翎 e01` 作为 t=27 观测行，并把 `defF` 与 t=0 基线比较。实际生产顺序是：

1. t=27 命中前 `stateTick` 已把【虚湮效应】从 2 层清为 0；
2. 没有产生 `noteEffConsume` / `effectConsume`，也没有穗穗穿透 Buff；
3. 但 `e01` 是重击，吃到天之苍苍 `wp:秧秧·玄翎:1` 的 **12% 无视防御**，因此 `defF=0.5203768624014022`。

这个 12% 穿防与“虚湮 2 层 × 2%”在防御公式上恰好同值，导致旧断言误判为虚湮未到期。

## 2. 原文与数据依据

- `_scripts/_appfeng-cache/1110.json` `skill[3]`：山河水境内「消耗目标【虚湮效应】层数后，使自身造成的湮灭伤害无视目标6%防御，且无视目标12%湮灭抗性，持续30秒，该效果无法叠加。」
- `_scripts/_appfeng-cache/1610.json` `skill[2]`：`e01/e11`「命中目标时，消耗目标1层【虚湮效应】」；同文件 `skill[2]` 重击「会为命中的目标附加2层【虚湮效应】」。
- `机制交流/40-电磁爆发与异常效应核对报告.md` §6：官方教程百科对虚湮给出「持续时目标防御降低」「基础上限3层，每层降低2%防御」；**官方未给持续时间**，引擎 `dur:25` 是项目值。
- `data/枚举-效应.js`：`虚湮效应 = { kind:"debuff", maxStacks:3, dur:25, defPerStack:0.02 }`。
- `data/角色-面板.js`：秧秧·玄翎默认武器为天之苍苍；`weaponResoBuffs()` 生成 `wp:秧秧·玄翎:1`，条件为附加虚湮，`zone:"def"`、`value:0.12`、`onlyTypes:["重击"]`、`dur:8`。

## 3. 最小隔离探针（仅 `.jxai/tmp/`）

探针：`C:\002START\ww-parallel\.jxai\tmp\c691-void-expiry-probe.mjs`  
原始输出：`C:\002START\ww-parallel\.jxai\tmp\c691-void-expiry-probe.json`

| 时刻 | 生产动作 | `targetState.虚湮效应` | `defF` | 穿透 Buff |
|---|---|---|---|---|
| t=0 | 穗穗 `r1` | 无 | 0.4884318766066838 | 无 |
| t=1 | 秧秧·玄翎 `z21` 附加 2 层 | `{stacks:2, until:26}` | 0.49863531387780813 | 无 |
| t=26 | 非重击 `a01` 观测 | `{stacks:2, until:26}`（`now > until` 不成立，含等） | 0.49863531387780813 | 无 |
| t=27 | `stateTick` 先清层，再命中 | `{stacks:0, until:26}` | 非重击 `a01`：0.4884318766066838 | 无 |
| t=27 | 原重击 `e01` 观测 | `{stacks:0, until:26}` | 0.5203768624014022（天之苍苍 +12% 穿防） | 无 |

探针同时确认：t=27 前后 `Mech.noteEffConsume` 与 `Mech.effectConsume` 均无调用；`write.targetClear` 夹具挂在千咲 `e01`，本轴没有该行，故与到期清理无关。

## 4. 修改点

仅改测试，不改生产到期机制：

- `_scripts/test-engine.mjs`
  - `arm()` 返回 `targetState` 快照 `ts`；
  - 到期臂观测行由重击 `e01` 改为非重击 `a01`，并补 t=26 含等 / t=27 到期两拍；
  - 直接断言 `ts['虚湮效应'].stacks === 0 && until === 26`；
  - 诊断串同步输出 t=26/t=27 与目标状态。

## 5. 验证

### C691

原始失败末行：

```text
失败 1 项 / 共 1
```

原始分组：

```text
[形状/源码锚/真实消耗/到期清零/满层不清/别的效应/落区/含等/刷新/归属/反向]
=[true,true,true,false,true,true,true,true,true,true,true]
```

修复后末行：

```text
全部通过 (1 项)
```

关键读数：

```text
t=26 defF 0.498635314（含等）/ t=27 0.488431877
目标状态 {"stacks":0,"until":26}
```

### 邻近闸

```text
node _scripts/test-engine.mjs --only=C690,C692,C693
全部通过 (3 项)
```

### schema-check

```text
node _scripts/schema-check.mjs
S5：H 1 / W 0
结论：存在 1 条硬错误
```

硬错误为基线既有问题：

```text
[H/S5] DATA_STATES.穗穗.rules[9] 的 observeBuffWindow 写在 hit/pre 档
```

本 lane 未改生产数据或 schema-check；该 H 不是本次测试修正引入。按“只完成 C691 收尾、不扩大范围”的要求，未处置此既有项。

### 反向自证

- 故意把 `exTs.stacks === 0` 改为 `=== 2`：C691 仅「到期清零」组变红，末行 `失败 1 项 / 共 1`；
- 原样还原后：C691 末行 `全部通过 (1 项)`。

### baseline / 数字漂移

未跑 baseline：本次仅改测试断言与测试夹具，不改任何生产数值路径，**0 数字漂移**。未构建 dist、未跑全量九闸、未推送。

## 6. 未做边界

- 未继续追 `wp:秧秧·玄翎:1` 在 t=27 的完整触发链；已确认其来源、条件、乘区与数值足以解释旧断言。
- 未修 schema-check 既有 `observeBuffWindow` 硬错误。
- 未跑 baseline、全量九闸、dist 构建或远程推送。
