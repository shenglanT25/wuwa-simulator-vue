# Buff P3/P4 审计整改与定向验收报告

- 工作区：`C:\002START\ww-parallel\lane-buff-model-v4`
- 分支：`parallel/buff-model`
- 起点：`818ab384415633811d97a7e496064775262214d9`
- 续接会话：`01a26e55-7eda-7e98-8cff-40f96de2b698`（用户明确授权的新会话）
- 范围：B1–B4 实例/消费边界、C1–C3 逐击累积点、D1–D3 中文可见语义、E1–E3 常驻闸，以及 P3/P4 引起的资源模型证据行同步。
- 保护面：未修改主库、v3、用户存档；未推送；未构建 dist；未跑正式九闸/全量 UI/全库 baseline。

## 1. 接手快照核对

只读核对结果与交接一致：

- 主库 `main` / `d3763b1397439a45abe512386bafa7b3e303a4fd`，仅两项 tracked 集成修复和四项未跟踪保护项。
- Buff lane `parallel/buff-model` / `818ab384415633811d97a7e496064775262214d9`，13 个 tracked 文件未提交。
- C691 lane `parallel/c691-void-expiry` / `1050a16f13f1d49499d3e13219f937467539c29f`，工作树干净。
- 引擎治理 `fix/gpt-thinking-level` / `e4212f0705a93d41f220311bfbcd848fdad58d39`，4 个文件未提交。
- 用户存档 SHA-256：`9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf`，验收后复核仍一致。

## 2. 根因与修复

### 2.1 C844：还原锚点保留摘除后的空格

C844 的行为断言原本已满足，唯一失败是生产观测源改坏/还原逐位比较。实际摘除 `healHook` 后，源码行尾留下 `'_stP.b = ...; '`，旧锚点却按 `''` 匹配，替换未发生。

修复：锚点改为保留该空格的破损行，再用模板字面量内嵌原始 `healHook`。现 `broken !== bwSource`、`!broken.includes(healHook)`、`restored === bwSource` 同时为 true。

### 2.2 C848：生产流向图补齐逐击贡献与未知来源投影

生产 SSR 调试确认三处问题：

1. 夹具未传 `rowIndex: 2` 与生产 `zoneLabels`，导致来源步号、候选窗口和中文乘区投影不完整。
2. 四个合成窗口共用同一 Buff ID，被流向图按 ID 合并为最后一个实例；夹具改为四个独立实例 ID。
3. 生产 `BuffFlowGraph` 只汇总命中状态，没有渲染 `contribution`；空来源角色被 `??` 保留为空串。

修复：

- `buffFlowGraph.js` 汇总并去重逐击贡献，统一经 `buffContributionText` 投影；空来源角色/技能回落到「来源角色未记录／技能未记录」。
- `BuffFlowGraph.vue` 显示中文「乘区贡献」。
- C848 按生产调用方式传入 `rowIndex` 与 `createZoneLabels(getZoneCatalog())`，并强化 forbidden 扫描，禁止 `atk/elemdeep/vuln/fixDmg/fixAtk` 等原始键回显。

### 2.3 C743/C744：同步 P3/P4 引起的 adapter 证据行

Buff lane HTML 已包含 P3/P4 的 13 行命中管线插入，`_consumeArm` 实际位于第 12051 行，但 adapter 仍登记 12038，导致资源模型编译门槛失败。

修复：仅将 `ENGINE_OPEN_BRIDGES.source.line` 从 12038 更新为 12051，并保留 CRLF；桥接语义不变。运行生产生成器重建 `ui-v2/build/resourceModelPackagesData.js`，与主库冻结态生成件 SHA-256 均为 `1d9fa06099f15d58e930e2bf4c520086cc9f966eb33af4a945b8304f54477146`。

## 3. 审计项闭环

| 项 | 结论 |
|---|---|
| A1 报告口径 | `bx_outro_cond_deep` 是真实 +20% 冷凝加深机制；C846 同轴伤害 `625.2026839997757 → 750.2432207997307`。观测整改不改变该数值语义。baseline 9 条 pending 漂移均为既有穗穗延奏 +25%，未新增 verified 漂移。 |
| B1 候选窗语义 | `windowConfirmed` 与 `triggerConfirmed` 分离；预加载常驻窗可真实存在和消费，已消费但来源未确认显示「命中实际吃到（开窗来源未确认）」。 |
| B2 消费身份 | 使用稳定 `hitId`，无 hitId 时单调序号兜底；同刻同行多段不再吞并。 |
| B3/B4 实例边界 | 先 expire，再按实例身份区分 refresh/overwrite；双条件窗合并键含 zone/value/target/who/instOf。 |
| C1–C3 逐击累积点 | defMult、skilldeep、typed vuln、skillBoostMult、wildcard effect 均在生产累积点记录；资格与使用分离；固定伤害/攻击按平数显示。 |
| D1–D3 中文投影 | 三个 Buff 视图共用投影；内部 ID/code 与 off/delete/expire/refresh/overwrite 等不再可见回显。 |
| E1 C844 反向自证 | 改坏必红、还原逐位复绿已通过。 |
| E2 C846/C847 | 霜冻状态、同轴冷凝 ×1.2、非冷凝对照、IR 目标条件与排除角色均通过。 |
| E3 C848 生产可见文本 | 生命周期、关闭原因、固定伤害/攻击、未知来源与内部键禁用全部通过。 |

## 4. 验证读数

| 命令 | 实际结果 |
|---|---|
| `node _scripts/test-engine.mjs --only=C844,C848` | **2/2** |
| `node _scripts/test-engine.mjs --only=C839,C843,C844,C845,C846,C847,C848,C485` | **8/8** |
| `node _scripts/test-engine.mjs --only=C743,C744,C745` | **3/3** |
| `node --test tests/buffFlowGraph.test.js tests/buffRowTracking.test.js tests/axisHealth.test.js tests/buffWindowTrace.test.js tests/buffTrace.test.js` | **35/35** |
| `node --test _scripts/buff-model-schema.test.mjs _scripts/buff-model-adapter.test.mjs` | **9/9** |
| `node _scripts/buff-model-compile.mjs` | `ok=true`，supported 10；C843 同轮读数：静态声明 525、缺口 517、SHA `fa97a2f8d7057329e6afd3546aece4b925376af10abd7b1988947e4b9e110d10` |
| `node _scripts/schema-check.mjs` | **H=0**；W71/W1 为既有警告 |
| `node ui-v2/build/resourceModelPackages.js --check` | PASS，987607 B |
| `node _scripts/baseline-run.mjs --chars=绯雪,穗穗,洛瑟菈` | **92/101**；verified 漂移 **0**；pending 漂移 **9**；命令因 pending 漂移按设计退出 1 |
| `git -c core.whitespace=cr-at-eol diff --check` | 通过 |

baseline 9 条 pending 漂移均为 `rotation/穗穗@c0/c1/c3/c6` 及 `ssXwExpire/ssXwOff/ssXwOn/ssXwReArm/ssXwStop` 的 `ss_yanzou_deep` +25%/账本变化，与 P1/P2 登记一致。`CONTENT_DRIFT` 的丹瑾、洛瑟菈、穗穗三卡为既有问题，未修复、未重锁。baseline 生成的 `manual-checklist.md` 已还原到 HEAD，不提交。

## 5. 边界与未执行项

- 未合入主库，未修改 C691 lane 或引擎治理工作区。
- 未构建 dist、未跑正式九闸、未跑全量 UI/全库 baseline、未推送。
- 未重锁任何基准卡或指纹。
- 全库 517 条 Buff admission 缺口仍需后续逐项迁移，不等于 517 个已确认缺陷。
- `ss-outro-heal`、`ss-shanhe-extra` 仍为 pending。

## 6. 本轮文件

- `_memory/WORKLOG.md`
- `_scripts/resource-model-adapter.mjs`
- `_scripts/test-engine.mjs`
- `ui-v2/build/buffTraceSource.js`
- `ui-v2/build/buffWindowTraceSource.js`
- `ui-v2/build/resourceModelPackagesData.js`
- `ui-v2/src/rotation/BuffFlowGraph.vue`
- `ui-v2/src/rotation/BuffFlowSection.vue`
- `ui-v2/src/rotation/buffDisplayText.js`
- `ui-v2/src/rotation/buffEvidenceText.js`
- `ui-v2/src/rotation/buffFlowGraph.js`
- `ui-v2/src/rotation/buffRowTracking.js`
- `ui-v2/src/rotation/resourceFlow.js`
- `ui-v2/tests/buffFlowGraph.test.js`
- `ui-v2/tests/buffRowTracking.test.js`
- `ui-v2/tests/buffTrace.test.js`
- `ui-v2/tests/buffWindowTrace.test.js`
- `_work/buff-model-p3p4-audit-fix.md`
