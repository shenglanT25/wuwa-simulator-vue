# Buff 模型 P1/P2 交付报告

- 工作区：`C:\002START\ww-parallel\lane-buff-model-v4`
- 分支：`parallel/buff-model`
- 基线：`f83cdea2abf43a6bdd24c75e0859929cc68164e8`
- 范围：canonical schema、adapter、当前队伍 admission、compiler/gap-report、穗穗延奏与伤害类型语义修复、C839–C843 常驻闸。
- 未做：主库修改、推送、dist 构建、全量九闸、全量 UI、用户存档修改。

## 1. 交付物

| 文件 | 作用 |
|---|---|
| `_scripts/buff-model-schema.mjs` | canonical schema；来源/效果/目标/触发/窗口/适用性校验；禁止 canonical `onlyTypes`/`onlyCastTypes`；`--selftest/--file/--json` |
| `_scripts/buff-model-schema.test.mjs` | 5 项合法/非法/来源解析/别名反向自证 |
| `_scripts/buff-model-adapter.mjs` | `DATA_BUFFS` 与武器 `eff` 转 canonical；legacy `onlyTypes` 仅映射伤害类型，cast 仅读显式字段 |
| `_scripts/buff-model-admission.json` | 绯雪／穗穗／洛瑟菈 12 条应有项：7 supported、5 pending |
| `_scripts/buff-model-compile.mjs` | 来源→声明→IR→消费点映射；`--gap-report`；导出 `compileBuffModel/gapReport` |
| `_scripts/buff-model-adapter.test.mjs` | 4 项 adapter/compiler 测试，含生产 JS 文本锚点、乘区原词、摘准入反向 |
| `data/增益-BUFFS.js` | 新增 `ss_yanzou_deep`：穗穗延奏全队全伤加深 25%/30 秒 |
| `鸣潮伤害模拟器.html` | 武器 `onlyTypes` 始终作为伤害类型；`onlyCastTypes` 只接受显式数据字段 |
| `_scripts/test-engine.mjs` | 新增 C839–C843；更新 C49/C89/C214/C565/C610 受语义修复影响的精确断言；新增 `--only=` 定向入口 |
| `_work/buff-model-gap-report.md` | 全库 524 条静态声明、7 条已准入、518 条缺口 |

## 2. 已确认生产修复

### 穗穗延奏

官方缓存 `_scripts/_appfeng-cache/1110.json` 的 `/skill/5/des`：「队伍中的角色全伤害加深25%，持续30秒。」

新增声明与 `shou_deep` 同型：`chr:"穗穗"`、`skill:"延1"`、`dur:30`、`zone:"deep"`、`value:0.25`、`team:true`。

- 最小同轴成对臂（C841）：无穗穗延奏 `deepMult=1.0`；有延奏 `deepMult=1.25`；差 `+0.25`，且 `appliedBuffIds` 含 `ss_yanzou_deep`。
- 一次性完整 version 690 全轴探针（只读用户存档）：第 56 步 `27.94s r11` 的 `deepMult=1.53`，与任务书目标一致；`ss_yanzou_deep` 在实际生效清单中。
- 完整存档未嵌入常驻测试；常驻 C841 守最小可复现支路，避免依赖外部存档。

### 伤害类型与施放类型

旧编译把武器 `defIgnore.onlyTypes` 写入 `onlyCastTypes`，导致「普攻施放、共鸣解放伤害」的绯雪 a21 被漏筛。现生产编译：

- `onlyTypes` → 运行时伤害类型过滤；
- `onlyCastTypes` ← 仅显式 `e.onlyCastTypes`；
- canonical 分别使用 `appliesToDamageTypes` / `appliesToCastTypes`，禁止旧别名。

**防御期望方向纠正（实测公式）**：`defF = 1520 / (1592 × (1 − defIgn) + 1520)`。

| 臂 | defIgn | defF |
|---|---:|---:|
| 无灼霜穿防 | 0 | 0.4884318766066838 |
| 有灼霜一阶 10% 穿防 | 0.1 | 0.5147656461663506 |

因此原任务书把 `0.4884` 写成“已穿防后的值”方向写反；C842 使用生产公式与成对臂，不沿用该倒置。C842 同时验证 a21 `types=[共鸣解放]`、`castTypes=[普攻]`；回退旧 `onlyCastTypes` 语义时 a21 掉回 `0.4884318766066838`，还原后恢复 `0.5147656461663506`。

## 3. 反向自证

| 闸 | 改坏 | 结果 | 还原 |
|---|---|---|---|
| C839 | supported 声明 id 改不存在 | declaration not found / missing supported declaration | 原账本 compile ok |
| C839 | 官方 source.quote 改坏 | source quote not found at pointer | 原锚点 ok |
| C840 | 检查生产旧隐式转换 | 旧字符串出现即红 | 新源码通过 |
| C841 | 同轴摘掉穗穗延奏行 | deep 1.25→1.0，声明 id 消失 | 1.25 |
| C842 | 武器 `onlyTypes` 退回 `onlyCastTypes` | a21 defF 0.5147656462→0.4884318766 | 0.5147656462 |
| C843 | 摘 `ss-outro-deep` 准入 | mapped 7→6、gaps 518→519、SHA 改变 | SHA 逐位恢复 |

## 4. 验证读数

### 通过

- `node _scripts/buff-model-schema.mjs --selftest`：`ok=true`。
- `node --test _scripts/buff-model-schema.test.mjs _scripts/buff-model-adapter.test.mjs`：**9/9**。
- `node _scripts/test-engine.mjs --only=C49,C89,C214,C565,C610,C839,C840,C841,C842,C843`：**10/10**。
- compile：`ok=true`，7 条 supported 映射；gap-report 两次 SHA 相同：`fae928883a6cc5c7b8ff3ec75662cf9773f41f8028c92cfd56925e1d2dba13bb`。

### 受影响 baseline（未重锁）

命令：`node _scripts/baseline-run.mjs --chars=绯雪,穗穗,洛瑟菈,陆·赫斯,爱弥斯`

- 汇总 **124/135**；verified 漂移 **0**；pending 漂移 **11**。
- 穗穗 5 张窗口卡累计约 **+25%**，均新增 `ss_yanzou_deep` 账本；其余 4 张穗穗轴仅账本新增。
- 爱弥斯 `case/z02` c3–c6：**+19.57%**，新增 `wp:爱弥斯:0`；永远的启明星 `onlyTypes` 现按伤害类型读取。
- 陆·赫斯 `rotation/@c6.xwXfer`：**+4.39%**，第 5 行 r1 `275677.594→290540.732`；白昼之脊穿防按伤害类型生效。
- 这些是已确认语义变化的预期漂移，**未静默重锁任何基准卡**，留待唯一集成会话逐行归因与 relock。
- baseline 副产物 `_scripts/baseline/report/manual-checklist.md` 已还原到 HEAD，不提交。

### 全量 test-engine 失败分类

主库 `C:\002START\鸣潮伤害模拟器2` 同命令基线：**829/830，仅 C485 失败**。lane 最终全量：**826/835，9 项失败**，剩余分类：

| 项目 | 分类 | 处置 |
|---|---|---|
| C485；schema-check `[H/S5] 穗穗.rules[9] observeBuffWindow` | 主库既有基线问题 | 不改，单列 |
| C743/C744/C745 | lane 缺 `acorn`／资源运行包，环境差异 | 不装依赖、不改主库 |
| C469/C512 | 卡片复跑漂移，含本次穿防语义变化 | 不静默改期望／重锁，交集成评审 |
| C672/C678 | 旧轴签名漂移，含本次伤害类型语义变化 | 不重锁指纹，交集成评审 |
| C691 | 到期清零臂失败；主库通过，尚未证明与本次改动相关 | 不改，保留待查 |
| C565/C610 | 已确认受 `onlyTypes` 修复影响 | 已按生产乘区公式更新精确断言并通过 |

## 5. 待裁与后续

- admission 的 5 条 pending 均写有理由：重明照影实例边界、穗穗固有双乘区、绯雪延奏目标条件、洛瑟菈 C4 真实层数、穗穗规则内声明迁移。
- P1/P2 已形成最小闭环；P3 运行时实例生命周期与 P4 逐击贡献回读不在本批范围。
- 全库 518 条未准入声明不是 518 个已确认缺陷，只表示尚未逐项准入。
