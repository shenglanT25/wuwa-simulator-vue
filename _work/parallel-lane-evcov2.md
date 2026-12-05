# parallel/evcov2 · 事件目标键修正与 modeSwitch 长轴指纹覆盖（C678）

- 工作区：`C:\002START\ww-parallel\lane-evcov2`
- 分支：`parallel/evcov2`
- 基线：`2dfd1e35bf35ac3d976c1b39bf3db13646e7f1a2`
- 派单：数字助理 2026-12-05 22:31
- 边界：只跑四闸 + `phase-fields`；不跑 `verify-all` / 两档 / `domtest`，不构建 `ui-v2/dist`，不推送。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 目标键死键 | 已修：`canonTargetKey("怪" / "默认怪")` 统一归到当前 `monId`；默认怪真名与 id 仍走精确匹配，未知目标仍 fail-closed |
| `evcovLong` | 官方面板累计 **1,041,303 → 1,176,792（+135,489）**；raw **1,041,302.911918 → 1,176,791.836155（+135,488.924237）**；89 命中 / 15 事件 / effTotal 35,895.817 不变 |
| 目标键影响面 | 58/89 命中行变化：首笔 `qx_c1_fix` 落地，随后真实【虚无绞痕】让规则 ② 的虚湮附加与 `mlhy_p3a/b` 真消费者进入当前目标；不是只多 61,803 |
| 新 modeSwitch 长轴 | `rotation/洛瑟菈@c3.lsModeLong`：**60.4 秒 / 85 行 / 12 条 modeSwitch / 73 命中 / 累计 3,226,529** |
| 指纹 | 新档 **60 角色 / 236 段轴 / 4229 hit 行 / 27 事件**；`--vs-archive` 新档 **差异 0 / 硬失败 0** |
| 旧轴 | 234 段默认轴签名漂移 **0**；显式重录 5 段仍逐位成立 |
| C678 | `test-engine` **671 → 672 项全绿**；目标键、长轴归因、去事件反向、窗口旁路账判差、旧轴 0 漂移均通过 |
| baseline | **1217/1217 · 权威漂移 0 · 未核漂移 0 · exempt 1 · 闸0 ✓ · 闸2 19/19** |
| schema / 矩阵 | **H=0 / W73（S3 72 + S4 1）**｜`phase-fields` **447 rules / 22 档位 / 踩点 0** |
| 四条 KPI | `plan_jin` **1,091,341**｜`plan_zanfei` **2,319,469**｜50s **5,495,161**｜60s **3,761,131** —— 一位未动 |
| 未做 | 未跑 `verify-all` / 两档 / `domtest`，未构建 dist，未推送；无新增 J，`DATA_APPROX` 未动 |

---

## 1. 目标键修正

### 1.1 根因

默认目标是 `340000331 天演溯心`。`evcovLong` 的 lockOn 轴行写的是通用别名 `target:"怪"`，而旧 `canonTargetKey` 只认：

- 队列内部键 `__targetKey`
- 怪物真名 `name`
- `monId`

因此 `"怪"` 被原样返回，写进一个永远不会成为当前目标的箱。改前实测：

```text
currentTargetKey = 340000331
canonTargetKey("怪") = 怪
canonTargetKey("默认怪") = 默认怪
canonTargetKey("天演溯心") = 340000331
canonTargetKey("340000331") = 340000331
```

后果是 `evcovLong` 上千咲的 targetScoped 状态（`jiaoUntil` / `c1FixDone` / `c1FixAt`、终焉两半、虚湮附加）在这张卡上结构性看不见。

### 1.2 改法

`鸣潮伤害模拟器.html` 的 `canonTargetKey` 增加通用别名归一口：

```js
if (s === "怪" || s === "默认怪") return currentTargetKey();
```

- 默认怪真名 `天演溯心` 与 `monId` 仍走原有精确匹配；
- `"怪" / "默认怪"` 表示“当前目标”，多怪队列下也归到当前目标；
- 未知名仍保留原串并 fail-closed，不会串到别的怪。

### 1.3 数字归因

同一条 `evcovLong`、同官方面板：

| 口径 | raw 累计 | 整数累计 | 命中 | effTotal |
|---|---:|---:|---:|---:|
| 改前（未知目标等价臂） | 1,041,302.911918 | 1,041,303 | 89 | 35,895.817 |
| 改后（`"怪"` 归当前目标） | 1,176,791.836155 | 1,176,792 | 89 | 35,895.817 |
| 差 | **+135,488.924237** | **+135,489** | **0** | **0** |

58/89 命中行变化，全部从 `t=20` 的首个千咲 `a01` 开始：

1. `t=20` 首个真实命中吃到 `qx_c1_fix`，该行 **1,998.085 → 63,821.740**；
2. 首个 lockOn 的 pending 从 `20` 在命中后清到 `-1`；`t=50` 第二次 lockOn 同目标不再欠账；
3. 当前目标真正拥有【虚无绞痕】后，规则 ② 开始附加虚湮，`mlhy_p3a_千咲 / mlhy_p3b_千咲` 进入真实消费，故后续 57 行也变；
4. C678 用 raw 命中逐行求和，**Σ命中差 = Δ累计**（≤1e-6），无暗行。

---

## 2. 洛瑟菈 modeSwitch 真实长轴

新增共享契约 `buildModeSwitchCoverageRows()`，`baseline-gen` 与 `migrate-fingerprint` 共用同一份 85 行表：

- 6 轮，每轮 10 秒，末击 60.4 秒；
- 每轮霜渐模态先开 `ls_yy_gndeep / ls_gy_res / ls_c2_gndeep`，再切声骸；
- 切声骸当拍清胶卷、删霜渐窗；声骸模态重新开 `ls_gy_skl` 与变焦；
- 再切回霜渐，清变焦、删声骸窗；切回不复活；
- 12 条 `modeSwitch`（声骸 6 / 霜渐 6），事件行零命中。

事件旁路账实测（每轮同形）：

```text
切声骸：fromMode=霜渐，cleared=["juan:6"]，windows=["ls_yy_gndeep","ls_gy_res"]
切霜渐：fromMode=声骸，cleared=["jiao:2"]，windows=["ls_gy_skl"]
```

`migrate-fingerprint` 的 `OFFICIAL.洛瑟菈` 增加 `eventSegments:[{id:"lsModeLong", chains:[3], rows:buildModeSwitchCoverageRows}]`。既有 0/1/3/6 链默认轴一行不动，新段单独进入 FNV 与存档事件账。

---

## 3. C678 覆盖与反向自证

新增固定 **C678**（`test-engine` 671 → 672）：

| 组 | 判据 | 实测 |
|---|---|---|
| ① 目标键 | `"怪" / "默认怪" / 真名 / monId` 四口归一到 `340000331`；lockOn 日志与附加账 target 都是当前 id；别名臂与直接 monId 臂命中逐位相同；未知目标降伤且不吃 `qx_c1_fix` | 通过；未知目标 Δcum **135,488.924237**，Σ逐行=Δ累计 |
| ② 长轴形状/窗口 | 85 行 / 12 事件 / 两个方向各 6；切走当拍清层删窗；切回后旧模态窗与 2 链窗不复活 | 通过 |
| ③ 去事件归因 | 去全部事件、去切声骸、去切霜渐三臂命中数均为 73；每臂 Σ逐行命中差 = Δ累计；还原后逐位相同 | 通过 |
| ④ 指纹 | 洛瑟菈段 73 hit + 12 `EVENT|` 行；改窗口旁路账必须 `EVENT_DIFF`；旧 234 段漂移 0；事件段恰为丹瑾 `evcovLong` + 洛瑟菈 `lsModeLong` | 通过 |

去事件实测：

| 臂 | Δcum | ΔeffTotal |
|---|---:|---:|
| 保留全部 modeSwitch − 去全部事件 | **+107,869.605858** | **−323,997.532510** |
| 保留全部 − 去“切声骸” | **+107,869.605858** | **−323,997.532510** |
| 保留全部 − 去“切霜渐” | **−517,471.660335** | **+105,953.018288** |

“去切声骸”与“去全部事件”逐位相同：去掉离开霜渐的事件后，后面的“切霜渐”都变成同模态空操作，整条轴不再发生真实切换。该对照把数字变化明确归因到 modeSwitch，而不是技能行或面板。

C678 末行原文：

```text
PASS C678 事件目标键/modeSwitch长轴归因/去事件反向/旧轴0漂移(parallel-evcov2) ...
全部通过 (672 项)
```

---

## 4. 指纹归因

### 4.1 pre / post

| 存档 | 角色 | 段轴 | hit 行 | 事件 | 事件轴 |
|---|---:|---:|---:|---:|---|
| `_backup\evcov2\pre\fp-archive-evcov2-pre.json` | 60 | 235 | 4156 | 15 | 丹瑾 `evcovLong` |
| `_backup\evcov2\post\fp-archive-evcov2.json` | 60 | 236 | 4229 | 27 | 丹瑾 `evcovLong` + 洛瑟菈 `lsModeLong` |

新档自比：**60 角色 / 236 段轴 / 4229 行 / 事件 27 条 / 差异 0 / 硬失败 0**。

### 4.2 对 pre 的有意差异

`--vs-archive pre`：**58 行未登记差异 / 61 硬失败**，全部有意且已归因：

- **58 条 `ROW_DIFF`**：全在丹瑾 `evcovLong`，目标键修好后真实消费者进入当前目标；
- **1 条 `EVENT_DIFF`**：`lockOn@20` 的 `log.target` 与 `attached.target` 从 `"怪"` 变为 `340000331`；
- **1 条 `CUM_DIFF`**：丹瑾事件段默认面板累计 **127,252.812206 → 198,349.977122（+71,097.164916）**；
- **1 条 `AXIS_NEW`**：洛瑟菈 `lsModeLong@3` 新段。

其余 234 段默认轴签名、累计、行数漂移 **0**。默认面板与官方面板累计不同是既有口径，不横向混比。

---

## 5. 四闸 + phase-fields

| 闸 | 命令 | 结果 |
|---|---|---|
| test-engine | `node _scripts\test-engine.mjs` | `全部通过 (672 项)` / exit 0 |
| baseline-run | `node _scripts\baseline-run.mjs` | `1217/1217 通过 ｜ 权威漂移 0 ｜ 未核漂移 0 ｜ exempt 1` / exit 0；闸0 60/391/296/181/288/1，闸2 19/19 |
| schema-check | `node _scripts\schema-check.mjs` | `结论：结构契约通过`；S0~S5 H 全 0，W73（S3 72 / S4 1）/ exit 0 |
| migrate-fingerprint | `node _scripts\migrate-fingerprint.mjs --vs-archive _backup\evcov2\post\fp-archive-evcov2.json` | `60 角色 / 236 段轴 / 4229 行 ｜ 事件 27 条 ｜ 差异 0 ｜ 硬失败 0` / exit 0 |
| phase-fields | `node _scripts\phase-fields.mjs` | `RESULT: PASS —— 踩点 0 条`；447 rules / 22 档位 / exit 0 |

日志目录：`.jxai\tmp\evcov2\`。

---

## 6. 基线与卡网

- 轴卡 **390 → 391**，baseline **1216 → 1217**；
- 新卡 `rotation/洛瑟菈@c3.lsModeLong`：**3,226,529 / 73 命中 / 12 事件**；
- `rotation/丹瑾@c1.evcovLong`：**1,176,792 / 89 命中 / 15 事件**，effTotal 不变；
- 其余既有轴卡未改；四条 KPI 一位未动；
- `manifest.relock` 保留本批 from→to，`manual-checklist` 同步到 1217 条。

---

## 7. 边界与未做

1. `"怪" / "默认怪"` 的语义是“当前目标”；多怪队列下也归当前目标，不表示队列里所有怪；
2. 未知名仍 fail-closed，C678 用未知目标臂证明不会静默串怪；
3. 本批修的是目标键与覆盖面，不改千咲/洛瑟菈机制数值定义；
4. 无新增 J；`DATA_APPROX` 仍 28 / wired 13；
5. 未跑 `verify-all`、两档串行、`domtest`；
6. 未构建 `ui-v2/dist`，未触碰 `_export/`、`ui-v2.zip`；
7. 未推送远程。

---

## 8. 改动文件

- `鸣潮伤害模拟器.html`
- `_scripts\event-coverage.mjs`
- `_scripts\migrate-fingerprint.mjs`
- `_scripts\baseline-gen.mjs`
- `_scripts\test-engine.mjs`
- `_scripts\baseline\rotations\丹瑾.evcovLong@c1.json`
- `_scripts\baseline\rotations\洛瑟菈.lsModeLong@c3.json`（新）
- `_scripts\baseline\cards\丹瑾.json`
- `_scripts\baseline\cards\洛瑟菈.json`
- `_scripts\baseline\manifest.json`
- `_scripts\baseline\report\manual-checklist.md`
- `_memory\MEMORY.md`
- `_memory\WORKLOG.md`
- `_work\parallel-lane-evcov2.md`

---

## 9. 受测件 SHA-256

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `鸣潮伤害模拟器.html` | 1,272,625 | `88BC1CD2A55ADFE9F12F751D3F5B54B08485E0AE5202CB6373249861CE9937E9` |
| `_scripts\event-coverage.mjs` | 6,296 | `E1B7EC750FE28BCD06130521CB11DFC7CE680B1EC92CFA5D7A976AA189C8FEA5` |
| `_scripts\migrate-fingerprint.mjs` | 98,447 | `1B6AD89337C4DF11EAE31DFE3D3EF9D9E084680B3AB5FF4EDB4AFA66358F8B9B` |
| `_scripts\baseline-gen.mjs` | 532,633 | `2BF436F5CF4F2CE252A56D0A7F4123E8C69FACCC1EB23F0846771D88A631EE31` |
| `_scripts\test-engine.mjs` | 3,405,842 | `09E929466D881F2A0A410AA8E4DBDDE3217AA5F5F54583358783B548A76F4A09` |
| `_scripts\baseline\rotations\丹瑾.evcovLong@c1.json` | 39,023 | `B0302974A78340846317CA3761C15422FFB0AE73E29B03D6FF905970194C36C5` |
| `_scripts\baseline\rotations\洛瑟菈.lsModeLong@c3.json` | 33,477 | `B4F94B33B80C9C61A9CC7A2C9695F5516D65DB1A5E4176D4E62841DC44447BCF` |
| `_scripts\baseline\manifest.json` | 108,518 | `1B3346674EA3EB36CA3D684B53C73EFC0FE10139B41E7F3168720F78D99B0AAE` |
| `_scripts\schema-check.mjs` | 185,200 | `492A2FBBB0998F2C0C9224368FFFC0CBC326A449E830BD3841B478F80A487538` |
| `_scripts\phase-fields.mjs` | 25,404 | `7C6F616F0C9E4262EF68418DCE53587CC988EBABCBC7AF9772557C08F099FB1C` |
