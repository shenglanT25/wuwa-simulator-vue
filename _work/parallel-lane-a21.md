# parallel/a21 · 洛瑟菈【历历在目】本体 a21 动态伤害类型（C676）

- 工作区：`C:\002START\ww-parallel\lane-a21`
- 分支：`parallel/a21`
- 基线：`2dfd1e35bf35ac3d976c1b39bf3db13646e7f1a2`
- 派单：数字助理 2026-12-05 22:31 —— 将 LS2 现有 `DATA_MODS.when.skills` 加入 `a21`；声骸模态为声骸技能伤害、霜渐模态为普攻；`castTypes` 不动。新增 C676 覆盖两模态、只影响 a21、旧轴 0 漂移与反向；四闸 + `phase-fields`；不跑 `verify-all`/两档，不构建 `dist`。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 原文 | `_scripts\_appfeng-cache\1109.json` `skill[3]`：【历历在目】本体明确「霜渐模态：此次伤害为普攻伤害；声骸模态：此次伤害为声骸技能伤害」 |
| 生产改动 | 只把 `a21` 加进 C673 现有 `DATA_MODS.when.skills`，变为 `["a11","a21","a41"]`；`set.types:["声骸"]` 与 `when.mode:"声骸"` 不变 |
| `castTypes` | 一字未动：`a11=["普攻","声骸"]`、`a21=["共鸣解放"]`、`a41=["共鸣解放"]` |
| 引擎 | **0 行改动**；复用 C673 的 `_modMatch.when.mode` / `_modeOf(st)` |
| 测试 | 新增 **C676** 四组；C673 形状期望同步为新技能清单（精确匹配，不是放宽） |
| `test-engine` | **全部通过 (672 项)**，exit 0 |
| 基准数字 | 390 张轴卡中 **388 张数值 0 漂移**；仅 `msSklKeep`、`msSklCut` 各 **+969**（同一发 a21：7055.99 → 8025.22） |
| 旧轴指纹 | 对主库 `evremain` 存档：**235 段 / 4156 行 / 事件 15，差异 0 / 硬失败 0** |
| 四条 KPI | 一位未动：`plan_jin 1,091,341`／`plan_zanfei 2,319,469`／50s `5,495,161`／60s `3,761,131` |
| 其他 | 无新增 J；`DATA_APPROX` 28 / wired 13 不变；未跑 `verify-all`、两档、`domtest`；未构建 `ui-v2/dist`；未推送 |

---

## 1. 原文与落地

`1109.json` `skill[3]`【历历在目】：

> 造成冷凝伤害并进入【追忆状态】：
> ·处于共鸣模态·霜渐时，此次伤害为**普攻伤害**。
> ·处于共鸣模态·声骸时，此次伤害为**声骸技能伤害**。

C673 已为同段的 `a11`（遗忘）与 `a41`（断舍离）建立通用动态类型入口。本批只扩展同一 `when.skills`：

```js
{
  chr: "洛瑟菈",
  when: { skills: ["a11", "a21", "a41"], mode: "声骸" },
  set: { types: ["声骸"] },
}
```

- 声骸模态：`a21` 的 `detail.types = ["声骸"]`。
- 霜渐模态：`when.mode` 不成立，保留数据原类型 `["普攻"]`。
- `castTypes` 不参与 `set.types`，因此 `a21` 的施放类型仍为 `["共鸣解放"]`。

---

## 2. C676：四组生产件断言

新增 `_scripts\test-engine.mjs` 尾项 **C676**：

1. **形状 / `castTypes`**：洛瑟菈仅一条动态类型 MOD；`when.skills` 精确为 `["a11","a21","a41"]`；`a11/a21/a41` 的 `castTypes` 逐字不变。
2. **两模态**：声骸模态 `a21@1/@3` 与首行 `a21@0.5` 均为 `["声骸"]`；霜渐模态均为 `["普攻"]`。
3. **只影响 a21**：现场把规则退回 LS2 旧清单 `["a11","a41"]` 对拍——`e21/a11/a41` 两模态逐位相同，霜渐 `a21` 逐位相同；只有声骸 `a21` 的类型、伤害与账本变化。
4. **反向 / 还原**：摘掉 `a21` 后恢复旧规则，再还原生产清单；两模态结果与首次逐位相同。

C676 实测摘要：

```text
分组[形状/两模态/只影响a21/反向]=[true,true,true,true]
声骸 a21@1/@3 types=[["声骸"],["声骸"]] 霜渐=[["普攻"],["普攻"]]
首行 a21 声骸/霜渐=[["声骸"],["普攻"]]
声骸 a21 伤害 新/旧=[[420.61812627609265,343.8629937439589],
                   [574.2127231597943,343.8629937439589]]
e21/a11/a41 与霜渐 a21 逐位相同=true
摘 a21 后还原=true、两模态逐位复绿=true
```

### 2.1 首行边界

`lsTypeSh` 的 `a21` 是全轴第一击。探针实测它的 `types` 已变为 `["声骸"]`，但此刻 2 链与慢镜头窗口尚未建立，因此伤害仍为 7055.990、账本不变。C676 专门补了首行两模态断言，避免「只有前置行存在时才正确」的假覆盖。

---

## 3. 基准影响与旧轴 0 漂移

局部重生成：

```powershell
node _scripts\baseline-gen.mjs --chars=洛瑟菈 --relock=verified `
  --reason="C676: 洛瑟菈 a21 按原文随模态动态声明伤害类型（声骸/普攻），castTypes 不变"
```

### 3.1 数值变动（2 张）

| 卡 | 前 | 后 | 差额 | 归因 |
|---|---:|---:|---:|---|
| `rotation/洛瑟菈@c3.msSklKeep` | 119,506 | 120,475 | +969 | `a21@2` 在 `e21` 后命中，类型变声骸后吃到 `ls_gy_skl`；该击 7055.99 → 8025.22 |
| `rotation/洛瑟菈@c3.msSklCut` | 75,367 | 76,336 | +969 | 同一发 a21、同一原因；两臂差额一致 |

`manifest.relock.oldValues` 记录 2 文件 / 每文件 3 条（`expect.cum`、`expect.cumRaw`、`expect.hits[2].dmg`），`history` 保持 10 条。

### 3.2 0 漂移

- 390 张轴卡中 **388 张 `expect` 数值 0 漂移**。
- 其中 `lsTypeSh`、`lsTypeSj` 仅更新说明文字，`expect` 逐字相同。
- 其余 **386 张轴卡字节不变**。
- 主库指纹存档 `C:\002START\鸣潮伤害模拟器2\_backup\evremain\post\fp-archive-evremain.json`：60 角色 / 235 段轴 / 4156 行 / 事件 15，**差异 0 / 硬失败 0**。

> 「旧轴 0 漂移」的口径是既有 390 张轴卡的数值面；2 张含「声骸模态 + 已有前置的 a21」的 LS2 轴按原文发生有意变化，不能为了 0 漂移保留旧错值。

---

## 4. 反向自证

文件级改坏：把生产件 `when.skills` 从 `["a11","a21","a41"]` 摘回 `["a11","a41"]`。

```text
REVERSE_EXIT=1
FAIL C673 ... 分组[形状/追忆/切模态/蒙太奇/类型/反向]=[false,true,true,true,true,true]
FAIL C676 ... 分组[形状/两模态/只影响a21/反向]=[false,false,false,true]
失败 2 项 / 共 672
```

还原后：

```text
RESTORED_SHA256=4E3E50E18FF22CEBDB83CC6B024EF604DFEF832770E0127D39415C7DEED2901C
RESTORED_EXIT=0
PASS C676 ...
全部通过 (672 项)
```

还原前后 `data\机制-修正.js` SHA-256 逐字相同。

---

## 5. 指定四闸 + `phase-fields`

| 闸 | 原始结果 | 日志 |
|---|---|---|
| `node _scripts\test-engine.mjs` | **全部通过 (672 项)**，exit 0 | `C:\002START\ww-parallel\lane-a21\.jxai\tmp\a21-final\test-engine.txt` |
| `node _scripts\baseline-run.mjs` | **1216/1216 通过**；权威漂移 0／未核漂移 0／exempt 1；闸0 60/390/296/181/288/1；闸1b 三处逐字；闸2 19/19，exit 0 | `C:\002START\ww-parallel\lane-a21\.jxai\tmp\a21-final\baseline-run.txt` |
| `node _scripts\schema-check.mjs` | **结构契约通过**；H=0；W=73（S3 72 / S4 1），exit 0 | `C:\002START\ww-parallel\lane-a21\.jxai\tmp\a21-final\schema-check.txt` |
| `node _scripts\migrate-fingerprint.mjs --vs-archive <evremain>` | **4156 行／差异 0／硬失败 0**；235 段／事件 15，exit 0 | `C:\002START\ww-parallel\lane-a21\.jxai\tmp\a21-final\fingerprint.txt` |
| `node _scripts\phase-fields.mjs` | **447 rules / 22 档位 / 踩点 0**，`RESULT: PASS`，exit 0 | `C:\002START\ww-parallel\lane-a21\.jxai\tmp\a21-final\phase-fields.txt` |

未运行 `verify-all`、受限令牌档、两档串行或 `domtest`；未构建 `ui-v2/dist`。

---

## 6. 文件与受测哈希

| 文件 | 改动 |
|---|---|
| `data\机制-修正.js` | 现有洛瑟菈 MOD 的 `when.skills` 加 `a21`；注释补原文第三处 |
| `_scripts\test-engine.mjs` | C673 形状期望同步；新增 C676 四组 |
| `_scripts\baseline-gen.mjs` | 更新 `lsTypeSh/Sj`、`msSklKeep` 说明，明确 a21 动态类型与首行边界 |
| `_scripts\baseline\cards\洛瑟菈.json` | 仅 `generatedAt` / `engine.git` 戳记 |
| `_scripts\baseline\rotations\洛瑟菈.lsTypeSh@c3.json` | 仅说明文字；数值 0 漂移 |
| `_scripts\baseline\rotations\洛瑟菈.lsTypeSj@c3.json` | 仅说明文字；数值 0 漂移 |
| `_scripts\baseline\rotations\洛瑟菈.msSklKeep@c3.json` | a21 与整轴有意 +969；说明同步 |
| `_scripts\baseline\rotations\洛瑟菈.msSklCut@c3.json` | a21 与整轴有意 +969 |
| `_scripts\baseline\manifest.json` | 2 文件重锁留痕 + 哈希/清单刷新 |
| `_scripts\baseline\report\manual-checklist.md` | 2 张有意数值变化与生成戳记同步 |
| `_memory\MEMORY.md` | 结案条目 |
| `_memory\WORKLOG.md` | 开工认领与结案回执 |
| `_work\parallel-lane-a21.md` | 本报告 |

受测哈希：

```text
data\机制-修正.js
4E3E50E18FF22CEBDB83CC6B024EF604DFEF832770E0127D39415C7DEED2901C

_scripts\test-engine.mjs
C8AE7042E81A86CDF76ABFFE60C0994EC2A8EC424C0291CEF2D728EB67821C63

_scripts\baseline-gen.mjs
30573D482854F11BFFF12BAB7C9ED8E026DBE9CB7999EE4040514295C9A5E2E8

_scripts\baseline\manifest.json
09C5247C0B82CE9BA1755CE01EC8C5CECA791346659A75F4B1152E3815108BF0
```

三个文本文件均为 LF（CRLF 0），未发生行尾事故。

---

## 7. 边界

- 本批只补 `a21` 的**伤害类型**，不替代追忆状态对普攻/闪反/空攻/变奏的技能替换。
- `castTypes` 与伤害类型是两套语义，本批只动后者。
- 未新增近似、未新增 J、未改引擎；`DATA_APPROX` 仍 28 / wired 13。
- 未推送远程；仓库无远程。
