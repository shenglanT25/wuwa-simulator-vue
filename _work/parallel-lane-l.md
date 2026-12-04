# parallel/l · 赞妮 `zan_set5_crit` 烈阳余烬触发口径

- 工作区：`C:\002START\ww-parallel\lane-l`
- 分支：`parallel/l`
- 起点：`eaa36b11a80c8ee06cea62851de5a1891251b02a`
- 范围：只改本克隆；未碰主仓库或其他 lane；未构建 `ui-v2/dist`。

## 1. 原文与判定

Wu 提供原文：

> 【烈阳余烬】层数上限60层，每层持续6秒，该层数可触发【此间永驻之光】合鸣效果。

判定：

1. 触发面是**目标身上的烈阳余烬层数**，不是赞妮施放某几个技能。
2. 赞妮本人没有附加【光噪效应】的通路；她的 `effectConvert` 是消费队友光噪并转成余烬。因此不能把“赞妮本人附加光噪”当触发条件。
3. 余烬已有逐层 6 秒生命周期：`stack.ember` 在 `stackStep` 按 `t > ts + 6` 逐层剔除；上限 60；延1 一次清空。
4. 15 秒暴击 +20% 是**触发窗口**：触发当击生效，后续仍有余烬的命中刷新；余烬自然到期或延1 清层后不再刷新，但已开窗口继续到自身 15 秒结束。

## 2. 触发读点与刷新语义

读点固定在 `hit/afterEffects`，原因：

- `stackStep` 已执行，本拍自然到期的余烬不会误触发。
- `effectConvert` 已执行，队友附加光噪→转余烬在同一拍可读。
- 主伤害尚未执行，规则写出的 `thisHit:true` 窗口本击可吃。
- 赞妮本人 e11/e12 的直接 +1 层在 `hit/after`，所以那一拍不读新层；从下一次仍有余烬的命中起刷新。这是生命周期顺序，不是技能白名单。

实现：

- 删除 `data\增益-BUFFS.js` 中 `zan_set5_crit` 的旧 `skills:["z11","z12","z13","z15","e11","延1"]`。
- 在 `data\机制-状态.js` 的 `DATA_STATES_GENERIC` 新增 `yongzhu_p5_crit_ember`：`whenSet:"yongzhu"`，`if:"(res.ember || 0) > 0"`，生成 `zan_set5_crit`（crit +0.20 / 15s / `thisHit:true` / 只给赞妮）。
- 引擎 0 行改动。

## 3. C647 六组逐击证据

| 组 | 场景 | 实测 |
|---|---|---|
| ① | 形状 | 静态白名单 0 条；通用块 `yongzhu_p5_crit_ember` / `afterEffects` / crit +0.20 / 15s / `thisHit:true` |
| ② | 无余烬 | `z11@1 → e01@2`：窗空，余烬 0 |
| ③ | 本人直接附加 | `e11@1 → e01@2`：e11 本击不吃，e01 开 `2-17` 且吃窗 |
| ④ | 层数变化/到期 | `e11@1 → e12@2 → e01@3` 开 `3-18`；余烬 7.1s 到期后不刷新，旧窗仍有效至 17.1s；8s 新层把窗刷新为 `8-23`，23.1s 不吃 |
| ⑤ | 队友光噪转化 | `菲比 z11@1 → 赞妮 e01@1`：conv=1、余烬=1、窗 `1-16`、同拍吃窗 |
| ⑥ | 正常 vs skipEffects | 正常 e01 伤害 `4004.230429`；skipEffects `3476.591923`，窗空、conv=0；不穿套装窗空；测试内把规则 `if` 改 false 后窗空，还原后伤害逐位回来 |

## 4. 基线与指纹变化

| 项目 | 改前 | 改后 | 差额 |
|---|---:|---:|---:|
| `plan_zanfei` | 2,291,162 | 2,294,977 | +3,815 |
| `plan_zanfei_50s_ref` | 5,279,478 | 5,283,294 | +3,816 |
| `plan_jin` | 1,091,341 | 1,091,341 | 0 |
| `rotation/赞妮@c0` | 284,892 | 250,935 | −33,957 |
| lightNoise 比值（两张） | 1.125116312 | 1.295873977 | +0.170757665 |

说明：

- 赞妮纯轴原先无余烬也按技能白名单开窗，新口径撤销后下降。
- 20 张含赞妮的 comp 卡 target/solo 绝对数同降、比值不变，主要账本变化是移除旧 `zan_set5_crit`。
- 2 张 lightNoise 卡因 target 获得新余烬窗、solo 失去旧白名单窗，比值上升；人工区间按 C647 实测暴击期望比 `1.151768892610425` 重算。
- `manifest.relock.oldValues` 已留痕；`baseline-run` 最终 1187/1187、漂移 0/0。
- 指纹对改前存档为 113 行有意差异 / 128 硬失败，均为旧窗移除或被余烬新窗替代。新存档：`C:\002START\ww-parallel\lane-l\_backup\parallel-l\post\fp-archive-parallel-l.json`；对 post 档 4025 行、差异 0、exit 0。

## 5. 指定四闸结果

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | `全部通过 (639 项)`，exit 0 |
| `node _scripts\baseline-run.mjs` | `1187/1187 通过`，漂移 0/0，exit 0；闸0 ✓、闸1b 三处逐字、闸2 19/19 |
| `node _scripts\schema-check.mjs` | S0~S5 `H=0`，W 72+1，exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\parallel-l\post\fp-archive-parallel-l.json` | 命中 4025 行、差异 0，exit 0 |

日志目录：`C:\002START\ww-parallel\lane-l\.jxai\tmp\parallel-l\`

## 6. 仍挂项

- 按派单**未跑** `verify-all`，未做两档串行。
- 按派单**未构建** `ui-v2/dist`。
- 其余 J-114、J-115b、J-119b、J-87、J-89 等不在本批范围。
- 本报告与 `_backup` 被仓库 `.gitignore` 排除；代码、测试、基准卡和台账按显式路径提交。

## 7. 提交

- 分支：`parallel/l`
- 提交：`9629afa fix(zan): trigger set5 crit by ember stacks`
- 提交文件：26 个显式路径；未推送远程。
