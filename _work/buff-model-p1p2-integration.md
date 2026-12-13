# Buff 模型 P1/P2 主库集成报告

- 日期：2026-12-13
- 主库：`C:\002START\鸣潮伤害模拟器2`
- 来源车道：`C:\002START\ww-parallel\lane-buff-model-v4`
- 来源提交：`a97ca20ad8163d730512ae0fa67a489d70d44782`（`parallel/buff-model`）
- 派单起点：`f83cdea2abf43a6bdd24c75e0859929cc68164e8`
- 集成映射：`a97ca20a` → **`065135af`**（`feat: add buff model admission and preserve damage type semantics`）
- 认领提交：`d1492e44`（仅为解除 WORKLOG 本地改动阻挡，未混入生产代码）

## 1. 集成过程与冲突

1. 开工读取 AGENTS、MEMORY、WORKLOG、113、118，并在 WORKLOG 登记唯一集成会话。
2. 主库 HEAD 确认为 `f83cdea2`；tracked 工作树干净，既有未跟踪项为：
   - `_export/`
   - `ui-v2.zip`
   - `技能草稿/`
   - `机制交流/117-爱弥斯机制全覆盖描述.md`
3. 按本地车道 fetch `parallel/buff-model`，未改远程配置、未推送。
4. 首次 cherry-pick 被尚未提交的 WORKLOG 认领改动阻挡；将认领单独提交为 `d1492e44` 后重试。
5. cherry-pick 仅 `_memory/WORKLOG.md` 一处内容冲突：按主库认领行与来源 lane 完成行并集解决，无生产代码冲突。
6. 保留 cherry-pick 提交 `065135af`；来源 12 文件变更完整落入主库。

canonical 语义保持 v4 口径：`appliesToDamageTypes` / `appliesToCastTypes` 分立；legacy `onlyTypes` 只映射伤害类型，`onlyCastTypes` 只接受显式字段，未回退为隐式施放类型转换。

## 2. 定向验收

| 命令 | 结果末行 / 关键读数 |
|---|---|
| `node --test _scripts/buff-model-schema.test.mjs _scripts/buff-model-adapter.test.mjs` | `tests 9` / `pass 9` / `fail 0` |
| `node _scripts/buff-model-compile.mjs` | `"ok": true`；7 条 supported 映射；`errors: []` |
| `node _scripts/test-engine.mjs --only=C49,C89,C214,C565,C610,C839,C840,C841,C842,C843` | `全部通过 (10 项)` |

关键语义读数：

- C839：supported 映射 7；摘声明、改官方来源 quote 均能被生产校验器抓到。
- C840：生产编译不再把 defIgnore 的 `onlyTypes` 写入 `onlyCastTypes`；canonical 无旧别名。
- C841：同轴无穗穗延奏 `deep=1`，有延奏 `deep=1.25`，差 `0.25`，账本含 `ss_yanzou_deep`。
- C842：绯雪 a21 伤害类型为 `共鸣解放`、施放类型为 `普攻`；无穿防 `defF=0.4884318766066838`，有穿防 `defF=0.5147656461663506`；回退旧语义必红。
- C843：声明 524、已准入 7、缺口 518；gap-report SHA-256 `fae928883a6cc5c7b8ff3ec75662cf9773f41f8028c92cfd56925e1d2dba13bb`；摘准入后 6/519 且 SHA 改变，还原逐位复绿。

## 3. 受影响 baseline 与预期漂移

命令：

```powershell
node _scripts/baseline-run.mjs --chars=绯雪,穗穗,洛瑟菈,陆·赫斯,爱弥斯
```

末行：

```text
汇总：124/135 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 11 条 ｜ 不适用(exempt) 0 条 ｜ 用时 2080 ms
结论：✗ 有漂移（退出码 1）
```

| 范围 | 实测漂移 | 归因 |
|---|---|---|
| 穗穗 5 张窗口输出轴 | 累计 +25.00% / +24.99% / +25.01%（四舍五入） | 新增延奏【渌水盈盈】全队全伤加深 25%，账本新增 `ss_yanzou_deep` |
| 穗穗另 4 张输出轴 | 数字不变，账本新增 | 第 18 行延奏新增 `ss_yanzou_deep`，不改既有数字 |
| 爱弥斯 `case/z02` c3–c6 | 每臂 +19.57% | 永远的启明星 `onlyTypes` 按伤害类型生效，账本新增 `wp:爱弥斯:0`；c3–c5 期望 83525.247 → 99874.957，c6 期望 116935.346 → 139824.940 |
| 陆·赫斯 `rotation/@c6.xwXfer` | 累计 +4.39% | 第 5 行 r1 `275677.594 → 290540.732`；白昼之脊穿防按伤害类型生效 |
| 洛瑟菈、绯雪 | 本子集无额外数值漂移 | — |

以上均为派单已确认的语义变化。**未修改任何基准卡、未执行 relock、未改 manifest 指纹、未重锁 verified 卡。** baseline 自动生成的 `_scripts/baseline/report/manual-checklist.md` 已恢复到 HEAD，不纳入提交。

baseline 同时提示 `cards/丹瑾.json`、`cards/洛瑟菈.json`、`cards/穗穗.json` 的内容 SHA 与 manifest 不符；这三个卡文件与 manifest 均不在本提交改动清单中，属于集成前既有 `CONTENT_DRIFT`，本批未重生成、未静默修复。

## 4. 已知失败与验收边界

- 主库既有 **C485** 失败按派单单列，不扩大修复；本次未跑全量 test-engine，因此未把其他历史失败混入本报告。
- 未执行全量九闸、全量 UI、双档串行、dist 构建、8787 发布或任何远程推送。
- 未访问 v3 车道。
- 未修改 `_export/`、`ui-v2.zip` 或任何用户存档。

## 5. 用户存档哈希

文件：`C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json`

| 时点 | SHA-256 |
|---|---|
| cherry-pick 前 | `9FD5EE73AEE23B5084BEF9072C6D2371A110CE535A0CD36AC3322449900BF3CF` |
| 集成与验收后 | `9FD5EE73AEE23B5084BEF9072C6D2371A110CE535A0CD36AC3322449900BF3CF` |

结论：用户存档哈希前后完全一致。

## 6. 收尾

- 集成提交：`065135af`。
- 收尾仅显式提交本报告与 WORKLOG，不暂存既有未跟踪项、不提交 dist。
- 最终状态：定向验收通过；baseline 11 条预期漂移已逐项留痕；存档未变；未推送。
