# parallel/u · 漂电【电髓】实际持有人与切人闭合（C656）

- 工作区：`C:\002START\ww-parallel\lane-u`
- 分支：`parallel/u`
- 基线 HEAD：`36a90cce470a1c53abad5eebb21bdd7b642558ad`
- 结论：**已完成**；指定四闸全绿，另跑矩阵闸通过。未跑 `verify-all`/两档，未构建 `ui-v2/dist`，未写主仓库。

## 1. 原文与裁定

来源：`C:\002START\ww-parallel\lane-u\_scripts\_appfeng-cache\1309.json` skill[5]（漂泊者·导电延奏【殷殷其雷】）：

> 下一位登场角色获得【电髓】，持续20秒，切换至其他角色时，移除【电髓】；持有【电髓】的角色附加异常效应后，消耗【电髓】并获得全伤害加深25%，持续14秒，切换至其他角色时，该效果提前结束。

裁定：

1. **实际持有人**是 `forNext` 实例的 `forChr`，不是「延奏后第一个非授予者」。
2. **触发者**必须是持有人本人真实附加六种异常效应（光噪／聚爆／霜渐／风蚀／电磁／虚湮）；`effectNotice` 的 `evChr` 是附加者。
3. **电髓 20 秒窗**与**14 秒加深窗**都在切人时真正删除；返回原持有人不复活。
4. 加深只受「切人提前结束」限制，**不写 `scope:"onfield"`**：持有人仍在场时，其后台命中可享受；切人后的后台命中由离场删窗拦截。
5. 轴级最小判据：普通手写行施放者就是在场者；自动行沿用上一行动行人；延奏行之后在场者为 `null`。不新增切人动作。

## 2. 改动点

| 文件 | 改动 |
|---|---|
| `鸣潮伤害模拟器.html` | 新增 `buffOnFor(id,chr)`：同时检查 `start/end` 与实例 `forChr`；新增 `TL.offOnLeaveStep`：每事件命中前按轴级在场者删除 `offOnLeave:true` 的窗；`_mkBuff` 透传 `offOnLeave`。 |
| `data\增益-BUFFS.js` | `mce_yy_diemi` 标记加 `offOnLeave:true`。 |
| `data\机制-状态.js` | 删除 `res.dmUntil` 与延1 pre 规则；转化条件改为 `buffOnFor('mce_yy_diemi', evChr)`；加深窗加 `offOnLeave:true`  ｜ 去掉 `scope:"onfield"`。 |
| `_scripts\schema-check.mjs` | S3/S5 新增硬契约：`offOnLeave` 必须与 `forChr` / `forNext` 同用，避免离场判据不知道删谁的窗。 |
| `_scripts\test-engine.mjs` | 新增 **C656**；C432 ④ 按「切人后加深提前结束」改口。 |
| `_scripts\baseline-gen.mjs` | 新增 `diemiSwitch` / `diemiExpire` 两张负向对比卡。 |
| `_scripts\baseline\cards\漂泊者-导电.json`、`manifest.json` | 重生成漂泊者-导电卡与 manifest；对比卡 179→181。 |
| `机制交流\98-近似机制清单.md` | 新增 §38：漂电切人近似退出。 |
| `机制交流\112-机制层完善_待你评判.md` | P3-2 移除「漂电切人」；新增 §7.123 回执。 |
| `机制交流\26-声明化迁移台账.md` | 新增 §4.144 / D465~D466。 |
| `_memory\MEMORY.md`、`_memory\WORKLOG.md` | 开工与完成留痕。 |

## 3. C656 覆盖与实测

固定编号 **C656**，一组断言内含：

1. **实际持有人**：延1→菲比 z11 附加光噪→窗 `[2,16]`、`forChr=菲比`、e11 `deepMult=1.25`、伤害比 `1.250000`。
2. **授予者自己 / 非持有人**：漂泊者自己附加不得益；非持有人后台命中不消耗电髓。
3. **切人闭合**：菲比获得加深后切绯雪再切回，电髓与加深均从表删除，返回不复活；持有人直接施放延奏离场也删除。
4. **到期与边界**：25 秒才附加不得开窗；14 秒窗在 `t=16` 仍吃、`t=16.1` 不吃。
5. **刷新**：第一次延1后切回漂泊者再延1，新电髓窗使 22 秒附加成功，加深窗 `[22,36]`。
6. **后台命中**：折枝 `a11` 自动命中不替在场持有人菲比消耗电髓；随后菲比本人才开窗。
7. **反向自证**：
   - 关掉静态/动态 `offOnLeave` ⇒ 切人旧窗复活，两臂均判红；
   - 条件退回 `hasBuff + evChr !== self` ⇒ 绯雪自动附加误消耗电髓，判红；
   - 还原后配置、数据与正常臂逐位恢复。
8. **卡网**：正常 `withOutro` ×1.25；`diemiSwitch` / `diemiExpire` 与无延奏臂均 ×1，且负向卡 `targetBuffIds` 不含 `mce_yy_diemi_deep`。

原始末行：

```text
PASS C656 漂电电髓实际持有人/切人移除/到期刷新/后台命中(C656) ①持有人菲比窗[2,16]、e11×1.250000、授予者自己无=true｜②切人后电髓/加深均删且返回不复活=true｜③20s到期=true、14s边界=true、新延奏刷新=true｜④后台命中不替持有人消耗=true｜REV1关离场删除后旧窗复活=true、REV2退回hasBuff后队友auto误消耗=true｜源码/契约=true/true、配置与数据还原=true、成对卡=true、持有人延奏离场=true
全部通过 (651 项)
```

## 4. 指定四闸与矩阵闸

| 命令 | 原始结果 | 退出码 |
|---|---|---:|
| `node _scripts\test-engine.mjs` | `全部通过 (651 项)`；C656 PASS | 0 |
| `node _scripts\baseline-run.mjs` | `1195/1195 通过`；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓；闸1b 三处逐字；闸2 `19/19` | 0 |
| `node _scripts\schema-check.mjs` | S0~S5 `H=0`；W 73（S3 72 / S4 1）；`结论：结构契约通过` | 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive <post>` | 60 角色 / 234 段轴 / `4025 行`；差异 0、硬失败 0 | 0 |
| `node _scripts\phase-fields.mjs`（额外矩阵闸） | `RESULT: PASS —— 踩点 0 条` | 0 |

日志目录：`C:\002START\ww-parallel\lane-u\.jxai\tmp\parallel-u\`。

### 基线与重锁

- 卡网：**1193 → 1195**，只新增 2 张对比卡。
- 既有卡：**数字漂移 0**；正常 `withOutro` 仍为 `10583.665 / 8466.932 = 1.25`。
- 新卡：
  - `comp/漂泊者-导电~菲比/e11/diemiSwitch`：`8466.932 / 8466.932 = 1`
  - `comp/漂泊者-导电~菲比/e11/diemiExpire`：`8466.932 / 8466.932 = 1`
- `manifest.counts`：60 面板 / 296 单技能 / **181 对比** / 288 注入 / 369 轴 / exempt 1。
- `manifest.relock.mode=pending`，`oldValues=0`（只新增，既有卡数字未变）；历史记录保留。
- 两条预设 KPI 一位不动：
  - `plan_jin = 1091341`
  - `plan_zanfei = 2288638`

### 指纹

- pre：`C:\002START\ww-parallel\lane-u\_backup\parallel-u\pre\fp-archive-pre-36a90cc.json`
- post：`C:\002START\ww-parallel\lane-u\_backup\parallel-u\post\fp-archive-parallel-u.json`
- pre→post：**4025 行 / 差异 0**。
- post 自一致：**4025 行 / 差异 0 / 硬失败 0**。
- 0 行性质 = **条件不达**：指纹轴的单角色漂泊者-导电段以自身延1 结束，没有下一位角色；真实行为由 C656 与两张负向卡守。

## 5. 交付哈希

| 文件 | SHA-256 |
|---|---|
| `鸣潮伤害模拟器.html` | `C511481B258B9BDB36C8ACDB2A2D833A382373A4FD8E8797310F3482EF2C3EF0` |
| `data\增益-BUFFS.js` | `255ABF088D94D89FCCAC83826630774C811A76870714EAAAB1CC656FE6943423` |
| `data\机制-状态.js` | `CFF5C70BE9143160192B68787BFBBCC28395F627A13B4FC1A8A904CEA2ADEBD4` |
| `_scripts\test-engine.mjs` | `9C86E53BEE86FB2B373492AFF9A3176CE4C7C8C829FFC568D676C6DA9763341D` |
| `_scripts\schema-check.mjs` | `8E5FB1A960966419A2BA6AFF14466899BCCF0540C80BEBADB581911C80D6C4F2` |
| `_scripts\baseline-gen.mjs` | `309FAE2A0C28D39AF546C62528453FC807F145463181FDF1F1B3AF458D3CCF5D` |
| `_scripts\baseline\cards\漂泊者-导电.json` | `935E5E6742C9E64188E02800C9603C11299AC59D2E3FE70E950EC237E1AF068B` |
| `_scripts\baseline\manifest.json` | `BEF12F176F36CA7E93307D24AA305061A5C0E6B4A1099C9C834B8C14D0EE474C` |
| pre 指纹 | `BC8357A729EF704B78D86BCBD36513A371E1393D0D78DCEC0C241DA184F22949` |
| post 指纹 | `77E9DACE0C9C59A1CBB0DEB41BC283F97F553E5269F08F1560AA6CF18018D6B8` |

## 6. 环境与边界

- 克隆缺 `.jxai\tmp\echo_final2.json`；从主仓库**只读复制**该既有物料到本克隆后使用，未写主仓库。
- `baseline-gen.mjs --help` 并非帮助入口，首次误触发了全量生成；发现后已将全部生成卡与 manifest 恢复到 HEAD，打快照后改用 `--chars=漂泊者-导电 --relock=pending` 定点重生成。最终工作区无其他角色卡漂移。
- 按派单**未跑** `verify-all`、两档串行验收；**未构建** `ui-v2/dist`；未推送远程。
- 仍挂：本项无机制缺口；既有 `untilLeave` 的「归属者再次登场时闭合」口径本批未改。

## 7. 提交

- 分支：`parallel/u`
- 代码提交：`5d133c5`（`fix(parallel/u): 电髓按实际持有人与切人状态闭合`）
- 文档补记：本段由后续 docs-only 提交补入。
- 推送：未推送。
