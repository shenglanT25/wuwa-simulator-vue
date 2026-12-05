# parallel/s · 13 条老通配触发遍 `wear:true` 收口

- 工作区：`C:\002START\ww-parallel\lane-s`
- 分支：`parallel/s`
- 基线：`36a90cce470a1c53abad5eebb21bdd7b642558ad`
- 派单：2026-12-05 14:47
- 范围：`data\增益-BUFFS.js`、`_scripts\test-engine.mjs`、受影响基准卡与 `manifest.json`、pre/post 指纹、112/MEMORY/WORKLOG 与本报告。

## 1. 原文与受益面

13 条候选均由结构化读取得到：当前 `chr:"*" + fromSet` 且无 `wear`。逐条回核 `data\声骸-套装.js` 后，全部是自身型套装效果。

| 类型 | 条目 | 原文要点 | 本批处理 |
|---|---|---|---|
| 静态常驻 | `ylhc_p2` | 共鸣效率提升 10% | 只补 `wear:true`，保留 id |
| 静态常驻 | `wjltzy_p2` | 共鸣效率提升 10% | 只补 `wear:true`，保留 id |
| 静态常驻 | `wjltzy_p5a` | 角色攻击提升 15% | 只补 `wear:true`，保留 id |
| 静态常驻 | `wjltzy_p5b` | ER 达到 250% 后当前角色全属性伤害提升 30% | 只补 `wear:true`，保留 id；换算主体仍是命中遍受益者本人 |
| 静态常驻 | `lljdzx_p2` | 共鸣技能伤害提升 12% | 只补 `wear:true`，保留 id |
| 静态常驻 | `qingyun_p2` | 共鸣效率提升 10% | 只补 `wear:true`，保留 id |
| 静态常驻 | `gtgzzq_p2` | 共鸣效率提升 10% | 只补 `wear:true`，保留 id |
| 持续窗 | `lljdzx_p5a` | 施放共鸣技能时，自身冷凝伤害提升 22.5%，15 秒 | 补 `wear:true`，id 改 `lljdzx_p5a_{chr}` |
| 持续窗 | `lljdzx_p5b` | 施放共鸣解放时，自身共鸣技能伤害提升 18%，5 秒，可叠 2 层 | 补 `wear:true`，id 改 `lljdzx_p5b_{chr}` |
| 持续窗 | `thyyzy_p5a` | 造成声骸技能伤害时，声骸技能伤害暴击提升 20%，自身气动伤害提升 15%，5 秒 | 补 `wear:true`，id 改 `thyyzy_p5a_{chr}` |
| 持续窗 | `thyyzy_p5b` | 同上，自身气动伤害半条 | 补 `wear:true`，id 改 `thyyzy_p5b_{chr}` |
| 持续窗 | `ydrgzl_p5a` | 攻击命中风蚀目标时，自身暴击提升 10%，10 秒 | 补 `wear:true`，id 改 `ydrgzl_p5a_{chr}` |
| 持续窗 | `ydrgzl_p5b` | 同上，自身气动伤害额外提升 30% | 补 `wear:true`，id 改 `ydrgzl_p5b_{chr}` |

静态 7 条不硬套 `{chr}`：它们的窗口长期存在、数值按受益者现算，模板只会无谓改账本 id。6 条持续窗必须模板化，否则双穿戴者会共用 `buffMap` 键、互相刷新或串窗。

## 2. 生产件测试 C654

`test-engine` 650 → 651，新增固定 C654，覆盖：

1. 13 条形状逐字段核对；全库 30 条通配套装条目全部 `wear:true`。
2. 直调生产件 `Engine.Buff.isActive`：队友施放 13 条全部 off，穿戴者本人施放全部 on；摘掉 `lljdzx_p5a_{chr}.wear` 后队友立即 on，还原后回 off。
3. 六族双穿戴者真路径：
   - `lljdzx_p5a/p5b`
   - `thyyzy_p5a/p5b`
   - `ydrgzl_p5a/p5b`

   两条窗各自实名、`instOf` 各归各人，观测击只带自己的 id；队友单独触发时窗空。
4. 模板反向：把 `lljdzx_p5a_{chr}` 的 id 改成常量 `lljdzx_p5a`，双穿戴者合成一条窗、四击都带同一 id；还原后两条实名窗与每击 id 逐位回来。

C654 末行关键读数：

```text
①形状 13/13=true、通配=30/wear=30/缺=0
②直调 队友off=true 本人on=true REV摘wear队友on=true 还原off=true
③双穿戴者 6/6 ok=true，mateN 全部 0
④REV常量id 窗=[["lljdzx_p5a",1,17,null]] 四击同id=true 还原逐位=true
```

## 3. 基线重锁与归因

首轮 `baseline-run` 为 1163/1193，30 张 pending 卡漂移；逐条看差异全部是账本 id 改名，例如：

```text
+[lljdzx_p5a_珂莱塔] −[lljdzx_p5a]
+[thyyzy_p5a_西格莉卡/thyyzy_p5b_西格莉卡] −[thyyzy_p5a/thyyzy_p5b]
+[ydrgzl_p5a_卡提希娅/ydrgzl_p5b_卡提希娅] −[ydrgzl_p5a/ydrgzl_p5b]
```

重锁命令：

```powershell
node _scripts\baseline-gen.mjs '--chars=珂莱塔,西格莉卡,卡提希娅,夏空,仇远,露帕' '--relock=verified' '--reason=parallel/s C654：13条老通配补wear；6条持续窗改{chr}实例id，30张卡仅buffIds改名、数值0漂移'
```

结果：

- `manifest.relock.oldValues`：24 个文件、98 处 from→to。
- 98 处全部是 `buffIds` / `targetBuffIds` / `soloBuffIds` 字符串；数值路径变化 0。
- 30 张卡重锁，`baseline-run` 1193/1193。
- `plan_jin = 1091341`、`plan_zanfei = 2288638`，一位未动。
- `manifest.counts` 仍为 60 / 296 / 179 / 288 / 369。

## 4. 四闸最终结果

| 闸 | 命令 | 结果 |
|---|---|---|
| 语法 | `node --check _scripts\test-engine.mjs` | exit 0 |
| test-engine | `node _scripts\test-engine.mjs` | `全部通过 (651 项)`，exit 0 |
| baseline-run | `node _scripts\baseline-run.mjs` | `1193/1193 通过`，权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b 三处逐字、闸2 19/19，exit 0 |
| schema-check | `node _scripts\schema-check.mjs` | `S0~S5 H=0`，W 73（S3 72 + S4 1），exit 0 |
| migrate-fingerprint | `node _scripts\migrate-fingerprint.mjs --vs-archive ...\post\fp-archive-post-lane-s.json` | 60 角色 / 234 段轴 / 4025 行，差异 0、硬失败 0，exit 0 |

指纹边界：pre/post 与 `--vs-archive` 都是差异 0，性质是默认配装下条件不达；真实覆盖由 C654 的六族双穿戴者/队友负向臂和 30 张重锁卡守。

## 5. 关键文件哈希

```text
d5f220c7abfe6818ec6d80aa93de3de214e0835a30d17e64b5a5ae56f46eae3b  data/增益-BUFFS.js  306515 B
9afcb484883834f3ff51c4edb7aa640932e0b9dd97b0549de6441e2a88e81c07  _scripts/test-engine.mjs  3108626 B
c3d7589045a6610366f7974437e8cb14a3794dced85f2f5f819f4b73a688bfa1  _scripts/baseline/manifest.json  293090 B
a75a3b24c4a354f1735511ff12c2383139be454e1d679531b5e3543a7215c44a  鸣潮伤害模拟器.html  1186590 B
35e4d0813db6989cc4e18a15ec6d1870cfcf858c6c186832efbcde03d4d7e3bb  _scripts/schema-check.mjs  167878 B
f2e376e2c0c79bd85567f53ad1a6db86eecfd6c97f304c85e497a81540eac214  _scripts/baseline-run.mjs  30433 B
71cf99c8d3459695a2f1982e0ea3c92b9b12d5a1605fe4439a4f172dd0d6124c  _scripts/migrate-fingerprint.mjs  95983 B
```

## 6. 材料与边界

- 报告：`C:\002START\ww-parallel\lane-s\_work\parallel-lane-s.md`
- pre 指纹：`C:\002START\ww-parallel\lane-s\_backup\parallel-s\pre\fp-archive-pre-lane-s.json`
- post 指纹：`C:\002START\ww-parallel\lane-s\_backup\parallel-s\post\fp-archive-post-lane-s.json`
- 日志：`C:\002START\ww-parallel\lane-s\.jxai\tmp\lane-s\`
- 112 号回执：`机制交流\112-机制层完善_待你评判.md` §7.121
- 本批不涉及近似，98 号未改。
- 未跑 `verify-all`、未跑两档、未构建 `ui-v2/dist`、未推送。
- 生成器所需 `.jxai\tmp\echo_final2.json` 在主仓库只读复制到本克隆，未修改主仓库。
