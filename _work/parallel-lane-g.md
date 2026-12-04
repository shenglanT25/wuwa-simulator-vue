# parallel/g · lane-g 工作记录

- 工作区：`C:\002START\ww-parallel\lane-g`
- 分支：`parallel/g`
- 起点 HEAD：`5b1b8d5`
- 范围：规则侧 `buff:[…]` 字段透传契约 + `liujin_p5b` 自动命中拦截
- 边界：未改主仓库或其他 lane；未改 `AGENTS.md`、`_memory\MEMORY.md`、`_memory\WORKLOG.md`、`机制交流\112-机制层完善_待你评判.md`、98 号等共享文档；未改 `ui-v2/dist`、`_export`、`ui-v2.zip`；未跑完整 `verify-all` 或两档验收。

## 改动

| 文件 | 改动 | 目的 |
|---|---|---|
| `C:\002START\ww-parallel\lane-g\鸣潮伤害模拟器.html` | `_mkBuff` 白名单新增 `onCoopHit`、`probWin`、`approxGate`、`onlyCoop` 四个字段拷贝 | 规则侧生成的 buff 实例不再静默丢失 v585/v589 新增字段 |
| `C:\002START\ww-parallel\lane-g\data\机制-状态.js` | `liujin_p5b` 规则 `if` 增加 `!auto &&` | 自动派命中继承的“共鸣解放”施放类型不再误触发该窗；手写共鸣解放仍正常触发 |
| `C:\002START\ww-parallel\lane-g\_scripts\test-engine.mjs` | 新增 C633、C634 | C633 守四字段生产实例透传，并验证 `onlyCoop`/`probWin` 消费；C634 守 `liujin_p5b` auto 拦截与手写正例 |

## 定向测试与反向

- C633：生产引擎临时注入规则，生成实例实测包含：
  `onCoopHit:true`、`probWin:{dur:4}`、`approxGate:"gtgzzq_p5b_onfield"`、`onlyCoop:true`。
  - `onlyCoop`：a11 带、a01 不带；摘掉 `onlyCoop` 后 a01 也带。
  - `probWin`：同轴满额臂伤害高于概率折算臂。
- C634：临时给陆·赫斯 `e01` 配 auto 派发 `r1`，3 层状态下：
  - 新守卫：auto `r1@5.1` 不开 `liujin_p5b`，伤害 `13272.481426`。
  - 测试内摘掉 `!auto`：auto `r1@5.1` 开窗，伤害 `16590.601783`。
  - 手写 `r1@4`：仍开窗，证明只拦 auto，没有关掉机制。
- C633 文件级反向：移除 `_mkBuff` 的四字段拷贝块后，C633 实测失败（生成实例只剩基础字段，`onlyCoop`/`probWin` 行为同时消失）；还原后 HTML SHA-256 恢复为 `7C90F1CEDA3D6B756994CBAA063DD6BD826C276DC9A5D5BD3BBFA7112C806F51`。

## 指定命令实测

| 命令 | 退出码 | 末行/关键结果 | 日志 |
|---|---:|---|---|
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (631 项)` | `C:\002START\ww-parallel\lane-g\.jxai\tmp\lane-g\test-engine.log` |
| `node _scripts\baseline-run.mjs` | 0 | `汇总：1177/1177 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；`结论：✓ 全绿（退出码 0）` | `C:\002START\ww-parallel\lane-g\.jxai\tmp\lane-g\baseline-run.log` |
| `node _scripts\schema-check.mjs` | 0 | `S0~S5 H=0`（S3 W74 / S4 W1）；`结论：结构契约通过` | `C:\002START\ww-parallel\lane-g\.jxai\tmp\lane-g\schema-check.log` |
| `node _scripts\migrate-fingerprint.mjs` | 0 | `合计：命中 4023 行（阈值 \|Δ\| < 1e-9）｜差异 0 行`；`结论：逐位等价 ✅` | `C:\002START\ww-parallel\lane-g\.jxai\tmp\lane-g\migrate-fingerprint.log` |

## 基线变化

- 卡网：`1177/1177`，verified/pending 漂移均 `0`。
- 两条预设：`plan_jin=1091341`、`plan_zanfei=2291162`，闸1b 三处逐字相等。
- 指纹：`4023` 行，差异 `0`。
- 本批无数字变化，无需重锁基准卡。

## 仍挂项

- 派单参考的 `_work\v585-高天共奏p5后半.md`、`_work\v589-协同标注补齐.md` 在本克隆中不存在；本批改用克隆内 `AGENTS.md`、`_memory\MEMORY.md` 与 `机制交流\112-机制层完善_待你评判.md` 的 v585/v589 回执段核对。
- 规则侧 `approxGate` 本批只完成“字段透传”契约；动态窗的开关消费语义未扩展。规则自身若要在触发前按近似开关门，仍应在 `rule.if` 使用 `approx(...)`。
