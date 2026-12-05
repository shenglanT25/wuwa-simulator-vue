# parallel/z · applyPlan 声骸配置隔离修复

- 工作区：`C:\002START\ww-parallel\lane-z`
- 分支：`parallel/z`
- 基线：`cf05870`
- 报告：`C:\002START\ww-parallel\lane-z\_work\parallel-lane-z.md`
- 范围：原版方案应用逻辑、方案 schema 注释、C661 与两处受替换语义影响的旧测试、WORKLOG/MEMORY
- 明确未做：`verify-all`、两档串行、`ui-v2/dist` 构建、远程推送

## 1. 结论

| 项 | 结果 |
|---|---|
| 复现 | `plan_jin_60s_ref → plan_jin` 改前为 `3,777,087 → 1,452,671 → 1,452,671` |
| 修复 | 同序列改为 `3,777,087 → 1,091,341 → 1,091,341` |
| 根因 | `applyPlanEcho()` 在 `p.echo` 为空时直接返回，未复位上一方案的 `ECHO_CONFIG` |
| 修复口径 | 每次切方案先将当前队三人复位到启动时冻结的仓库默认，再应用方案 `echo` |
| 完整/部分快照 | 含 `slots` 或旧 `c1a/subsEcho` 字段视为完整快照；少数字段合并到默认 |
| 默认不回写 | 无 `echo` 方案保持 `echo:null`；`ECHO_CONFIG_DEFAULT` 逐位不变 |
| 基线重锁 | 不需要；`baseline-run` 1199/1199，权威/未核漂移均 0 |
| 提交 | 见本轮最终回执；仅提交 `parallel/z` 显式路径 |

## 2. 方案 schema 与调用普查

### 2.1 schema

`data\方案-预设.js` 的 `window.DATA_PLANS[]` 当前形态：

| 字段 | 语义 |
|---|---|
| `id` / `name` | 方案主键与显示名 |
| `team` | `{main, sub1, sub2}` |
| `axisFrom` 或 `axis` | 预设轴来源或已固化轴；两者都有时 `axis` 优先 |
| `hidden` | 只控制原版下拉与 Vue `catalog().presets` 可见性；引擎/基准仍可按 id 调用 |
| `echo` | `null`/缺省表示回仓库默认；对象按角色覆盖声骸配置 |

`echo` 的角色值兼容三种形态：

1. 当前完整快照：含 `slots`，整份替换默认配置。
2. 旧存档完整快照：含 `c1a/c1b/c3a/c3b/c4/subsEcho/subMode`，先由 `migrateEchoCfg()` 迁成 `slots`。
3. 手工/旧方案的部分字段：如 `{chain:6}`、`{set:"none"}`，合并到默认配置，缺字段保持可用。

角色键按 `chrSame()` 归一，因此 `jin` 与 `今汐` 可互相命中；只应用当前队成员，旧方案中多余角色快照不污染队外配置。

### 2.2 调用点

| 入口 | 路径 | 结论 |
|---|---|---|
| 原版下拉 | `鸣潮伤害模拟器.html` → `applyPlan(id)` → `applyPlanEcho(p)` | 中央修复点 |
| 原版默认载入 | `loadDefaultAxis()` → `applyPlan(CUR_PLAN)` | 同一路径 |
| 基准 KPI | `_scripts\baseline\core.mjs` → `planKpi()` → `applyPlan(id)` | 同一路径 |
| Vue 计算 | `ui-v2\build\factorySource.js` → `applyInput()` → `applyPlan(input.presetId)` | 同一路径 |
| Vue `preset(id)` | 只返回 `{version,presetId,rows}`，不单独应用 echo | 计算时仍走 `applyPlan` |
| Vue `catalog()` | `PLANS.filter(plan => !plan.hidden)` | 未改 |
| Vue `teamAxis()` | `PLANS.find(p => !p.hidden && 同队)` | 未改 |
| 隐藏方案读档 | `withHiddenPlans()` 补回数据侧 hidden 条目并保留 echo | 未改 |

## 3. 实现

### 3.1 冻结仓库默认

在 `DATA_DEFAULT_WEAPON_LEVEL` 写入后、任何方案/UI 操作前：

```js
const ECHO_CONFIG_DEFAULT = JSON.parse(JSON.stringify(ECHO_CONFIG_SRC));
```

原因：`ECHO_CONFIG` 是指向 `DATA_ECHO_CONFIG` 的 Proxy，应用方案快照会改写运行时对象；若直接拿它当“默认”，无 echo 的方案永远回不到干净状态。自动生成的空壳角色不在冻结表内，由 `buildDefaultEchoConfig()` 按元素/武器类型现造。

### 3.2 应用方案

`applyPlanEcho(p)` 现在：

1. 取 `p.team` 三人并 `ensureChar()`。
2. 三人全部复位到 `defaultPlanEcho()`。
3. 若 `p.echo` 为空，结束。
4. 对当前队匹配的 echo 键：
   - 完整/旧格式快照整份应用；
   - 部分字段 `Object.assign(defaultPlanEcho(target), patch)`。

## 4. C661 覆盖

新增固定 `C661`，`test-engine` 657 → 658：

| 组 | 覆盖 |
|---|---|
| ① 切换顺序 | 今折守参考→预设、赞菲光参考→预设，两个方向 |
| ② 重复切换 | 同方案重复应用 KPI 与整队配置逐位稳定 |
| ③ 默认复位 | 无 echo 的 jin/shou/zhe 精确等于冻结默认；zanfei 参考只覆盖光主时 zan/fei 回默认 |
| ④ 旧存档 | `c1a/subsEcho` 完整迁移；`{chain:6}` 部分字段保留默认 slots/set/subTier；中文别名键命中 |
| ⑤ 默认不回写 | 运行时与数据侧 `plan_jin.echo` 均为 `null`；`ECHO_CONFIG_DEFAULT` 逐位不变 |
| ⑥ 反向自证 | 现场换回旧 `applyPlanEcho` 必须复现 `1,452,671`，还原后回 `1,091,341` |
| ⑦ Vue | 断言工厂仍调用 `applyPlan(input.presetId)`，`catalog`/`teamAxis` hidden 过滤不变 |

两处旧测试按新对象替换语义调整，断言未放宽：

- `C40`：先 `applyPlan('plan_zanfei')`，再重新取得 `ECHO_CONFIG.zan` 后设 5/6 链。
- `C123`：同样先应用方案，再取得当前配置对象设 5/6 链。

## 5. 验证

### 5.1 四闸

| 闸 | 命令 | 原始结果 |
|---|---|---|
| test-engine | `node _scripts\test-engine.mjs` | `全部通过 (658 项)`，exit 0 |
| baseline-run | `node _scripts\baseline-run.mjs` | `1199/1199 通过`，权威漂移 0、未核漂移 0、exempt 1，exit 0 |
| schema-check | `node _scripts\schema-check.mjs` | `S0~S5 H=0`，W73（S3 72 + S4 1），exit 0 |
| fingerprint | `node _scripts\migrate-fingerprint.mjs --vs-archive C:\002START\鸣潮伤害模拟器2\_backup\wave5\post\fp-archive-wave5.json` | 60 角色 / 234 段轴 / 4025 行，差异 0、未登记 0、硬失败 0，exit 0 |

基线四条 KPI 均未变：

| 方案 | KPI |
|---|---:|
| `plan_jin` | 1,091,341 |
| `plan_jin_60s_ref` | 3,777,087 |
| `plan_zanfei` | 2,319,469 |
| `plan_zanfei_50s_ref` | 5,495,161 |

### 5.2 Vue

- 定向测试：`node --test tests/bridge.test.js tests/planStore.test.js` → **10/10 通过，0 失败，0 跳过**。
- 直接工厂探针：同一 `createLegacy()` 实例先算 `plan_jin_60s_ref` 再算 `plan_jin`：
  - `catalog.presets` 仍只有 `plan_jin` / `plan_zanfei`；
  - 参考轴 112 行、总伤 `3,777,087`；
  - 预设 48 行、总伤 `1,091,341`；
  - `teamAxis()` 仍返回 48 行可见预设轴。
- 全量 `node --test tests/*.test.js` 已尝试，但环境缺 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json`，Vite SSR 在装备文本模块报 `ENOENT`，该全量结果不计为通过；上述定向 10 项与工厂探针均真实通过。

### 5.3 日志

- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\test-engine.log`
- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\baseline-run.log`
- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\schema-check.log`
- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\fingerprint-vs-wave5.log`
- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\ui-v2-targeted.log`
- `C:\002START\ww-parallel\lane-z\.jxai\tmp\lane-z\ui-v2-tests.log`（全量环境失败原文）

## 6. 受测文件哈希

| 文件 | SHA-256 |
|---|---|
| `C:\002START\ww-parallel\lane-z\鸣潮伤害模拟器.html` | `35BE1F5D97C17422ACA439CF30E465DD28F9D36F84F7544850D6F1276FBDE466` |
| `C:\002START\ww-parallel\lane-z\data\方案-预设.js` | `3C420B6B510E12515FF6932ADC60860B4044C862C0F359BB90C63EE1550E5E27` |
| `C:\002START\ww-parallel\lane-z\_scripts\test-engine.mjs` | `FEF292968CCB3EF2759F5D7B5FE471DD20DB1D7D353CCE7BC7BF7721F7E742B1` |

## 7. 变更文件

- `鸣潮伤害模拟器.html`
- `data\方案-预设.js`
- `_scripts\test-engine.mjs`
- `_memory\WORKLOG.md`
- `_memory\MEMORY.md`
- `_work\parallel-lane-z.md`

未修改任何基准卡或 manifest；未构建 dist；未推送远程。
