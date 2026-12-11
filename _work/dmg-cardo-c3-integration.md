# dmg-cardo-c3-integration · 卡卡罗 C3 读者与覆盖卡批集成验收

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-cardo-c3`
> 边界：不推送；不提交 `dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| 提交映射 | 主库起点 `57c264cc37cef9b25ea72e6c2478f91f7b143436`；来源 `347964adff575b12491ec0814659ec04ee2aea87` → 主库 `ac63fe592b4cf6a1aaa350c76736c8d27d1b0de3`，无冲突 |
| C3 读者 | `kk_c3_elem` 从静态手动门改为 `DATA_STATES.卡卡罗.rules[]` 真窗口读者：`chainMin:3` + `if:"t <= res.kkSAUntil"` |
| 防双算 | 静态同 id 条目 **0**；旧 `cond.杀戮武装` 仅保留文本兼容并标 `_deprecated`，窗外手填不产生增益 |
| 新增覆盖卡 | **5 张**：卡卡罗 C3 窗内/窗外 2 张；坎特蕾拉 z11、蜃境窗内、蜃景窗外 3 张 |
| 基准规模 | **1251**；轴卡 **426**，真轴 **422** |
| 受影响旧卡 | `卡卡罗@c3`、`卡卡罗@c6` 各重锁 **+3,684.060**；`manifest.relock.history` 保留 `oldValues` 与 reason |
| 指定检查 | `test-engine` **748/748**；`baseline-run` **1251/1251**；`ui-v2 npm test` **452/452**；schema **H=0/W=72** |
| 资源模型 | 422 轴 flag 关=开 **0 差异**；默认臂=显式关闭 **0 差异**；准入 **273/273/0** |
| 九闸 | **9/0/0**；fingerprint 4233/0、vs-archive 0、⑥⑦=0、真分支 0、踩点 0、domtest 9/9 |
| dist | `ui-v2/dist/index.html`：**3,718,096 B**／SHA-256 `0ca45544cd52cc9e151ba60fbcdc34ddb921311296708a1749f55f026720cce1`／SW `0ca45544cd52` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,718,096 B / SHA-256 与 dist 相同 / 逐字节相等** |

## 2. 提交映射与现场

| 阶段 | 提交/状态 |
|---|---|
| 主库起点 | `57c264cc37cef9b25ea72e6c2478f91f7b143436` |
| 来源提交 | `347964adff575b12491ec0814659ec04ee2aea87` |
| cherry-pick 结果 | `ac63fe592b4cf6a1aaa350c76736c8d27d1b0de3` |
| 冲突 | 无 |
| 推送 | 未推送 |

主库最初没有来源对象，先从本地克隆 `fetch` 该提交再 cherry-pick；未改动来源克隆。

## 3. C3 真窗口读者与防双算

### 3.1 实现

原文（`_scripts/_appfeng-cache/1301.json` `mingzuo[2]`）：

> 共鸣解放杀戮武装状态持续期间，卡卡罗的导电伤害加成提升25%。

生产件规则：

```js
{
  on: "hit", phase: "pre", chainMin: 3, if: "t <= res.kkSAUntil",
  buff: [{
    id: "kk_c3_elem", zone: "elem", elemType: "导电", value: 0.25,
    forChr: ["卡卡罗"], scope: "self",
    start: "t", end: "res.kkSAUntil", thisHit: true,
    name: "卡卡罗3链·杀戮武装期间导电+25%"
  }]
}
```

- 窗口唯一真值：`res.kkSAUntil`，由 `变01` 幻影蚀刻命中后写 `t + 11`。
- `chainMin:3` 守共鸣链；`if` 每击重判，窗外不生成、不保留。
- `thisHit:true` 保证 `t === kkSAUntil` 的边界命中仍按“持续期间”吃到增益。
- 静态 `data/增益-BUFFS.js` 同 id 条目已删除；`DATA_COND_TERMS.杀戮武装` 仅保留旧存档文本兼容并标 `_deprecated`。

### 3.2 防双算证据

| 检查 | 实测 |
|---|---|
| 静态 `BUFFS` 同 id 条数 | **0** |
| C3 窗内 `z11` | 3,374.619550，`buffIds` 含 `kk_c3_elem` |
| C3 边界 `t=12` | 3,374.619550，含 `kk_c3_elem` |
| C3 窗外 `t=12.001` | 2,699.695640，不含 `kk_c3_elem` |
| 0 链同轴 | 三行均 2,699.695640，不含 `kk_c3_elem` |
| 窗外手填 `cond.杀戮武装=1` | 2,699.695640，不含 `kk_c3_elem` |
| 中性面板比值 | 3,374.619550 / 2,699.695640 = **1.25** |
| 反向：摘 `rules[].buff` | 窗内 `has=false`，还原 `true` |
| 反向：`chainMin:3 → 0` | 0 链窗内 `has=true`，还原 `false` |
| 声明逐字节还原 | `JSON.stringify(DATA_STATES.卡卡罗)` 改前=改后 |

## 4. 新增 5 张覆盖卡

| 卡 | 链 | 轴行 | cum | 作用 |
|---|---:|---|---:|---|
| `rotation/卡卡罗@c3.kkC3In` | 3 | 变01@1 → z11@5 → z11@12 | **81,671** | 窗内与边界均带 `kk_c3_elem` |
| `rotation/卡卡罗@c3.kkC3Out` | 3 | 变01@1 → z11@5 → z11@12.001（手填旧 cond） | **79,220** | 窗外不带 `kk_c3_elem`，旧 cond 不双算 |
| `rotation/坎特蕾拉@c1.ktlZ11` | 1 | z11@1 → a31@5 → a31@10 | **256,443** | 让 z11 开窗行进入 baseline/指纹口径 |
| `rotation/坎特蕾拉@c1.ktlShelIn` | 1 | a01@0.5 → z11@1 → a31@5 | **134,933** | 蜃境窗内观测 |
| `rotation/坎特蕾拉@c1.ktlShelOut` | 1 | a01@0.5 → z11@1 → a31@10 | **134,933** | 蜃境窗外观测 |

坎特蕾拉两臂窗真值均为 `ktlShelUntil=9`、`迷离=5`。蜃境窗当前没有乘区读者，因此两臂伤害相同是预期；窗口真值由 C748/C751 的生产 `mech` 读数守，不用伤害差冒充窗口证据。

## 5. 旧值重锁与逐行归因

### 5.1 受影响旧基准卡

| 卡 / 行 | oldValues | 新值 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `rotation/卡卡罗@c3` 整轴 | 192,028.592 | 195,712.652 | **+3,684.060** | 5.0s 延1 在杀戮武装窗内，新增导电+25% |
| `rotation/卡卡罗@c3` hits[7] 延1 | 31,240.833 | 34,924.893 | **+3,684.060** | `buffIds` 增 `kk_c3_elem` |
| `rotation/卡卡罗@c6` 整轴 | 219,614.569 | 223,298.629 | **+3,684.060** | 同一 5.0s 延1 命中 |
| `rotation/卡卡罗@c6` hits[9] 延1 | 34,188.081 | 37,872.141 | **+3,684.060** | `buffIds` 增 `kk_c3_elem` |

两卡其余命中行逐位不变；累计差=唯一变化行差额，无乘区交织残差。

### 5.2 指纹旧轴

| 轴 | fpFrom → fpTo | cumFrom → cumTo | 差额 |
|---|---|---|---:|
| 卡卡罗@3 | `7a8118bb → 5d5f3da8` | 68,167.993139 → 69,694.086406 | **+1,526.093267** |
| 卡卡罗@6 | `cd3bf54d → b0618501` | 78,972.309853 → 80,498.403119 | **+1,526.093266** |

### 5.3 重锁留痕

- `manifest.relock.history` 保留卡卡罗两卡 `oldValues`，reason 点名 C3 改读 `kkSAUntil`。
- 新卡从 2 步补到 3 步的旧值也保留在 history/oldValues。
- 未用新档覆盖旧证据，未放宽比较器或阈值。

## 6. 指定检查结果

| 命令 | exit | 实测 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（748 项）**；C750/C751 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；闸0 60 角色/426 轴；闸1b ✓；闸2 19/19；漂移 0 |
| `node _scripts/schema-check.mjs` | 0 | **H=0/W=72**（S3 71/S4 1） |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **422 轴 / 逐位一致 422 / 差异 0 / 273 准入** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 轴 / 差异 0**；effective 1/0 |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **273/273/0**；sha256 `ddd9b1496a567b72e586a8f5b6d46045972071663df3add032dafcbd1806097d` |
| `cd ui-v2 && npm test` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| `git diff --check` | 0 | 无输出 |

原始日志：`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-cardo-c3-integration\`。

## 7. 九闸终验

首次按派单原命令运行时为 **8/1/0**：唯一红项 `vs-archive` 对旧 CI 存档报卡卡罗 C3/C6 两行有意差异（各 `+1,526.093266`），其余八闸全过。失败原始回执保留在：

`C:\002START\鸣潮伤害模拟器2\_work\verify\dmg-cardo-c3-integration\first-fail\`

旧档已备份到：

`C:\002START\鸣潮伤害模拟器2\_backup\dmg-cardo-c3-integration\pre\fp-archive-agent-text-final.json`

- 旧档：3,018,766 B／SHA-256 `efcbdb109f98af03b86f4cbd2516f1bc828fd5614ee4c028132c34a439abb2a6`
- 新档：3,018,929 B／SHA-256 `4d22d2e143386547beab346207185872fa694dbd525a39aac5a7743995b589e2`
- 新档标记：`tag=dmg-cardo-c3-integration`、`git=ac63fe5`、60 角色／236 段轴／4233 行
- 新档自比：差异 0／硬失败 0

随后按派单原命令复验：

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-cardo-c3-integration --vs-archive _scripts/fingerprint/archive/fp-archive-agent-text-final.json --json
```

结果：**9 通过 / 0 失败 / 0 跳过**，`skipLedger=1` 为固定 `test-engine@sandbox`，按派单不跑独立受限档且不计 PASS。

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4233 行／差异 0 |
| vs-archive | PASS｜差异 0 |
| baseline-run | PASS｜1251/1251／闸0 ✓／闸2 19/19 |
| test-engine | PASS｜748 项 |
| schema-check | PASS｜H=0／W=72 |
| audit-duplicates | PASS｜⑥=0／⑦=0 |
| audit-role-branches | PASS｜真分支 0 |
| phase-fields | PASS｜踩点 0 |
| domtest | PASS｜9/9 支／失败 0 |

## 8. 构建、dist 与 8787

### 8.1 构建

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：**3,718,096 B**。
- SHA-256：**`0ca45544cd52cc9e151ba60fbcdc34ddb921311296708a1749f55f026720cce1`**。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\sw.js` cache 版本：**`0ca45544cd52`**。

### 8.2 8787 逐字节核验

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,718,096 | `0ca45544cd52cc9e151ba60fbcdc34ddb921311296708a1749f55f026720cce1` | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,718,096 | `0ca45544cd52cc9e151ba60fbcdc34ddb921311296708a1749f55f026720cce1` | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\dmg-cardo-c3-integration\8787-verification.json`。

## 9. 工作树与提交边界

- cherry-pick 提交：`ac63fe592b4cf6a1aaa350c76736c8d27d1b0de3`。
- 受控 CI 指纹档因本批真实数值变化已刷新；旧档保留在 `_backup/dmg-cardo-c3-integration/pre/`。
- `ui-v2/dist/` 为构建产物，不提交。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 未推送远程。

## 10. 下一批建议

1. 继续按机制总账派下一批；优先审计其他 `rules[].buff` 窗口读者，确认没有同类静态手动门残留或双算入口。
2. 对“窗口状态已建模但暂无乘区读者”的角色补观测卡时，继续用生产 `mech` 读数守窗口，不用伤害差代替状态证据。
3. 后续批次若再动指纹数字，集成侧继续采用“旧档保留 → 新档生成 → 原命令九闸复验”的流程，避免覆盖历史证据。
4. 本批无待裁数值口径；独立受限令牌档按派单未跑，如后续发布要求 D 档，再补独立 `workspace-write` 回执。
