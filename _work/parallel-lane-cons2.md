# parallel/cons2 · 绯雪 C3 接入 fieldEnter / revive 真事件源

- 工作区：`C:\002START\ww-parallel\lane-cons2`
- 分支：`parallel/cons2`
- 基线：`9b39cb0`
- 派单：数字助理 2026-12-05 18:53
- 边界：不跑 `verify-all`、不跑两档串行验收、不构建 `ui-v2/dist`、不碰主仓库。

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 真事件源 | 新增 `on:"fieldEnter" set:{fxJoinAt:"t"}` 与 `on:"revive" set:{fxReviveAt:"t"}` |
| 两秒轮询 | 保留 C665 的 `hit/preAny + chainMin:3` 判据与 `fxJoinDone` 共用逻辑；仅把读口从轴级输入换成角色时间戳资源 |
| 默认行为 | 角色时间戳初值仍取轴级 `fxJoinAt=0` / `fxReviveAt=-1`；无事件轴旧行为一位不变 |
| 初始编队 | **不自动派发 `fieldEnter`**；C669 实测无事件轴事件日志为 0 |
| 中途编入 / 恢复 | 先把对应轴级时间戳设为 `-1`，再在轴里插入 `fieldEnter` / `revive`；事件时刻覆盖角色时间戳 |
| 引擎 HTML | **0 行改动**（复用 EV1 通用事件派发器） |
| 新测试 | **C669** 五组全绿；`test-engine` 663 → **664 项** |
| 四闸 + 矩阵 | test-engine **664**｜baseline **1200/1200·漂移0/0**｜schema **H=0 W73**｜指纹 **4067 行·差异0**｜phase-fields **440 rules·踩点0** |
| 基线 | `plan_jin=1,091,341`、`plan_zanfei=2,319,469` 一位未动；无需重锁 |

## 1. 原文与实现

官方缓存 `_scripts\_appfeng-cache\1108.json` `mingzuo[2]`：

> 当角色编入队伍或绯雪恢复意识，2 秒后绯雪获得1层【雪锈】，最多通过该方式获取1层。

C665 已实现两秒轮询与一次性标志，但时间戳只能手填。本批接入 EV1 的真事件源：

```js
// DATA_STATES.绯雪.res：初值保留 C665 的轴级输入口径
fxJoinAt:   { max: 9999, init: "axisVal('fxJoinAt')" },
fxReviveAt: { max: 9999, init: "axisVal('fxReviveAt')" },

// 真事件源：事件时刻写角色时间戳
{ on: "fieldEnter", chainMin: 3, set: { fxJoinAt: "t" } },
{ on: "revive",     chainMin: 3, set: { fxReviveAt: "t" } },

// 原有两秒轮询：判据不变，只读角色时间戳
{
  on: "hit", phase: "pre", anyChr: true, chainMin: 3,
  if: "!res.fxJoinDone && ((res.fxJoinAt >= 0 && t >= res.fxJoinAt + 2) || (res.fxReviveAt >= 0 && t >= res.fxReviveAt + 2))",
  gain: { 雪锈: 1 },
  set: { fxJoinDone: true },
}
```

### 1.1 使用形状

默认旧行为（开战即已编入）：

```js
{ t: 2.0, chr: "绯雪", skill: "a01" }
```

中途才编入队伍：

```js
// 轴级输入先设 fxJoinAt=-1，关闭“开战即编入”的默认来源
{ t: 5.0, chr: "绯雪", event: "fieldEnter" }
{ t: 7.0, chr: "绯雪", skill: "a01" }   // 恰好 2.0s：轮询补 1 层
```

中途恢复意识：

```js
// 轴级输入设 fxJoinAt=-1、fxReviveAt=-1
{ t: 5.0, chr: "绯雪", event: "revive" }
{ t: 7.0, chr: "绯雪", skill: "a01" }
```

两个来源继续共用 `fxJoinDone`：先满足的一来源补 1 层后，另一来源不会重复给。

## 2. C669 覆盖与实测

| 组 | 判据 | 实测 |
|---|---|---|
| ① 事件写时 | 纯事件轴也要派发并写时刻，不产生命中 | `fieldEnter@5` / `revive@8` ⇒ `fxJoinAt=5` / `fxReviveAt=8`，命中 0，日志 `["fieldEnter@5","revive@8"]` |
| ② 两秒边界 | join 与 revive 各测 1.9s / 2.0s | join：6.9=0、7.0=1；revive：6.9=0、7.0=1 |
| ③ 两来源共用一次 | 先后触发与同刻触发都只给 1 层 | join@1 + revive@5 ⇒ 1 层；同刻 join/revive@5 ⇒ 1 层 |
| ④ 默认不变 | 无事件轴仍按默认 join=0；初始编队不自动派发 | 1.9=0、2.0=1；事件日志 0 |
| ⑤ 反向 | 摘掉两条事件规则后，两条真事件路径都必须失效；还原后复绿 | 摘规则后 join/revive 均 0；还原后均 1，规则 JSON 逐位复位 |

同步改口：

- **C665**：形状断言从 `axisVal('fxJoinAt')` 改为 `res.fxJoinAt`（行为用例仍覆盖轴级手填 5 秒与 revive 5 秒）。
- **C655**：绯雪规则索引因 C669 两条事件规则插入而顺延，`sfRule` 3→5、`c6Rule` 4→6；断言内容未放宽。

## 3. 四闸 + phase-fields

所有日志均在 `C:\002START\ww-parallel\lane-cons2\.jxai\tmp\lane-cons2\`，只摘录末行与关键判据。

| 闸 | 命令 | 真实结果 |
|---|---|---|
| test-engine | `node _scripts\test-engine.mjs` | `全部通过 (664 项)`，exit 0；C665、C669 均 PASS |
| baseline-run | `node _scripts\baseline-run.mjs` | `汇总：1200/1200 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；闸1b 三处逐字；闸2 19/19；exit 0 |
| schema-check | `node _scripts\schema-check.mjs` | `结论：结构契约通过`；S0~S5 **H=0**，W = S3 72 / S4 1；exit 0 |
| migrate-fingerprint | `node _scripts\migrate-fingerprint.mjs --vs-archive .jxai\tmp\lane-cons2\pre\fp-archive-pre.json` | `合计：命中 4067 行（阈值 \|Δ\| < 1e-9）｜差异 0 行`；exit 0 |
| phase-fields | `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；现有 **440 条 rules**；exit 0 |

pre 指纹：`.jxai\tmp\lane-cons2\pre\fp-archive-pre.json`（tag `lane-cons2-pre`，4067 行）。

### 3.1 基线与覆盖面

- `plan_jin` **1,091,341**、`plan_zanfei` **2,319,469** 一位未动。
- 既有基准卡 0 漂移，`manifest.relock.oldValues` 未改，**无需重锁**。
- 绯雪不在 `migrate-fingerprint` 的 `AXES` 中，因此指纹 0 差异是**覆盖面缺口**，不能单独证明真事件路径；本批由 **C669** 守事件接线，由 **C665 + `rotation/绯雪@c3.fxC3JoinBoundary`** 守两秒窗口。

## 4. 文件清单

| 文件 | 改动 |
|---|---|
| `data\机制-状态.js` | 新增两个角色时间戳资源、两条事件规则；轮询读口改为角色资源；注释与轴级输入说明同步（CRLF 保持） |
| `_scripts\test-engine.mjs` | 新增 C669；C665 形状改口；C655 规则索引顺延 |
| `机制交流\98-近似机制清单.md` | §9.9 升级为「C665 轮询 + C669 真事件源」，索引同步 |
| `机制交流\112-机制层完善_待你评判.md` | 新增 §7.134 落地回执（与 lane-cons1 撞号，集成时顺延 **§7.135**） |
| `_memory\MEMORY.md` | 开工记录与结案结果 |
| `_memory\WORKLOG.md` | 认领行更新为完成 |
| `_work\parallel-lane-cons2.md` | 本报告 |

## 5. 未执行

- 未跑 `verify-all`。
- 未跑两档串行验收。
- 未构建 `ui-v2/dist`。
- 未修改引擎 HTML、基准卡或 `ui-v2`。
- 未推送远程（本克隆仓库无远程）。
