# dmg-cardo-c3 · 卡卡罗 C3 真窗口读者 + 覆盖卡批

> 日期：2026-12-12｜独立克隆：`C:\002START\ww-parallel\lane-dmg-cardo-c3`
> 分支：`parallel/dmg-cardo-c3`｜起点：`57c264cc37cef9b25ea72e6c2478f91f7b143436`
> 克隆：`git clone --no-hardlinks`；`.git` 为独立目录，`objects/info/alternates` 不存在。
> 边界：不推送；不跑九闸、build、8787；不改主库。

---

## 1. 结论先行

| 项 | 实测结果 |
|---|---|
| C3 读者 | `kk_c3_elem` 从静态 `needFlag + cond.杀戮武装` 改为 `DATA_STATES.卡卡罗.rules[]` 真窗口读者：`chainMin:3` + `if:"t <= res.kkSAUntil"` |
| 防双算 | 静态同 id 条目数 **0**；旧条件术语 `杀戮武装` 标 `_deprecated`，窗外手填不产生增益 |
| 新增覆盖卡 | **5 张**：卡卡罗 C3 窗内/窗外 2 张；坎特蕾拉 z11、蜃境窗内、蜃景窗外 3 张 |
| 基准规模 | **1246 → 1251**；轴卡 **421 → 426**，真轴 **417 → 422** |
| 受影响旧卡 | `rotation/卡卡罗@c3`、`rotation/卡卡罗@c6` 各重锁 **+3,684.060**；`manifest.relock.history` 保留 `oldValues` 与 reason |
| 新断言 | **C750/C751 PASS**；`test-engine` **748/748** |
| 模型包 | 52 包 / 273 资源；新增 `卡卡罗.kkSAUntil#pas1` 窗口条件读者；内联件 **609,228 B** |
| 准入 | **273 supported / 0 blocked**；SHA-256 `ddd9b1496a567b72e586a8f5b6d46045972071663df3add032dafcbd1806097d` |
| 全库对拍 | flag 关=开 **422/422、差异 0**；默认臂=显式关闭 **422/422、差异 0** |
| baseline-run | **1251/1251**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1b ✓、闸2 19/19 |
| ui-v2 | **452/452**；runtime 专项 **21/21** |
| schema / 自检 | schema **H=0/W=72**；schema 自检 91/91、adapter 45/45、compile 9/9 |
| lint / 文档 / 路径 | lint **0/0/29**；文档漂移 **11/0**；路径 **350/0** |
| 未执行 | 九闸、build、8787、推送 |

---

## 2. 读者改法与防双算

### 2.1 原文与实现

原文（`_scripts/_appfeng-cache/1301.json` `mingzuo[2]`）：

> 共鸣解放杀戮武装状态持续期间，卡卡罗的导电伤害加成提升25%。

生产件改法：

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
- `thisHit:true` 保证 `t === kkSAUntil` 的边界命中仍按原文“持续期间”吃到增益。
- 静态 `data/增益-BUFFS.js` 同 id 条目已删除；`DATA_COND_TERMS.杀戮武装` 仅保留旧存档文本兼容并标 `_deprecated`。

### 2.2 防双算证据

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

---

## 3. 新增覆盖卡

| 卡 | 链 | 轴行 | cum | 作用 |
|---|---:|---|---:|---|
| `rotation/卡卡罗@c3.kkC3In` | 3 | 变01@1 → z11@5 → z11@12 | **81,671** | 窗内与边界均带 `kk_c3_elem` |
| `rotation/卡卡罗@c3.kkC3Out` | 3 | 变01@1 → z11@5 → z11@12.001（手填旧 cond） | **79,220** | 窗外不带 `kk_c3_elem`，旧 cond 不双算 |
| `rotation/坎特蕾拉@c1.ktlZ11` | 1 | z11@1 → a31@5 → a31@10 | **256,443** | 让 z11 开窗行进入 baseline/指纹口径 |
| `rotation/坎特蕾拉@c1.ktlShelIn` | 1 | a01@0.5 → z11@1 → a31@5 | **134,933** | 蜃境窗内观测 |
| `rotation/坎特蕾拉@c1.ktlShelOut` | 1 | a01@0.5 → z11@1 → a31@10 | **134,933** | 蜃境窗外观测 |

坎特蕾拉两臂窗真值均为 `ktlShelUntil=9`、`迷离=5`。蜃境窗当前没有乘区读者，因此两臂伤害相同是预期；窗口真值由 C748/C751 的生产 `mech` 读数守，不用伤害差冒充窗口证据。

---

## 4. 数字变化逐行归因

### 4.1 受影响旧基准卡

| 卡 / 行 | oldValues | 新值 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `rotation/卡卡罗@c3` 整轴 | 192,028.592 | 195,712.652 | **+3,684.060** | 5.0s 延1 在杀戮武装窗内，新增导电+25% |
| `rotation/卡卡罗@c3` hits[7] 延1 | 31,240.833 | 34,924.893 | **+3,684.060** | `buffIds` 增 `kk_c3_elem` |
| `rotation/卡卡罗@c6` 整轴 | 219,614.569 | 223,298.629 | **+3,684.060** | 同一 5.0s 延1 命中 |
| `rotation/卡卡罗@c6` hits[9] 延1 | 34,188.081 | 37,872.141 | **+3,684.060** | `buffIds` 增 `kk_c3_elem` |

两卡其余命中行逐位不变；累计差=唯一变化行差额，无乘区交织残差。

### 4.2 指纹旧轴

| 轴 | fpFrom → fpTo | cumFrom → cumTo | 差额 |
|---|---|---|---:|
| 卡卡罗@3 | `7a8118bb → 5d5f3da8` | 68,167.993139 → 69,694.086406 | **+1,526.093267** |
| 卡卡罗@6 | `cd3bf54d → b0618501` | 78,972.309853 → 80,498.403119 | **+1,526.093266** |

`_scripts/fingerprint/evcov-pre.json` 已更新这两段并加入 `rebaselined`（84 → 86），C672/C678 旧轴漂移归零。

### 4.3 重锁留痕

- 首次 `baseline-gen --chars=卡卡罗,坎特蕾拉` 的 `manifest.relock.history` 保留卡卡罗两卡 `oldValues`，reason 点名 C3 改读 `kkSAUntil`。
- 第二次仅补坎特蕾拉对照卡 3 步结构门槛；当前 `manifest.relock.oldValues` 保留这两张新卡从 2 步到 3 步的旧值，history 同时保留首次原因。
- 未用新档覆盖旧证据，未放宽比较器或阈值。

---

## 5. 模型包与准入

- adapter 新增窄形状 `windowBuffReadersOf`：只认 `rules[].buff + if:"t <= res.<window>" + start:"t" + end:"res.<window>"`，产出 `kind:"conditional"`、`rule:"windowBuff"`、真实 `legacyRule`。
- schema 新增 `rule:"windowBuff"` 契约；loader 新增窗口规则读者分支，所有读数 `applied:false`。
- 窗口读者是固定值：`value=0.25`，**不乘截止时刻**；`active` 只由窗口门决定，`until` 读实时 `kkSAUntil`。
- `reconcile` 新增“窗口规则 buff ↔ 条件读者”一对，stack.buff 对账剔除该类，避免把新读者误报成多出一条。
- 生成件：`ui-v2/build/resourceModelPackagesData.js` **609,228 B**；`--check` PASS。
- 准入冻结：`_scripts/resource-model-admission.json` **273/273/0**，`--check` PASS。

---

## 6. 测试读数

| 命令 | exit | 实测 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过（748 项）**；C743 runtime 21/21；C744 609,228 B；C745 422 轴/0 差异；C750/C751 PASS |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251**；闸0 60 角色/426 轴；闸1b ✓；闸2 19/19 |
| `node _scripts/schema-check.mjs` | 0 | **H=0/W=72**（S3 71/S4 1） |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **422 轴 / 逐位一致 422 / 差异 0 / 273 准入** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **422 轴 / 差异 0**；effective 1/0 |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **273/273/0**；sha256 `ddd9b149…097d` |
| `node ui-v2/build/resourceModelPackages.js --check` | 0 | PASS，609,228 B |
| `cd ui-v2 && npm test` | 0 | **452 tests / 452 pass / 0 fail / 0 skipped** |
| `node _scripts/resource-model-schema.mjs --selftest` | 0 | **91/91** |
| `node _scripts/resource-model-adapter.mjs --selftest` | 0 | **45/45** |
| `node _scripts/resource-model-compile.mjs --selftest` | 0 | **9/9** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | errors 0 / warnings 0 / failedChecks 0 / passedChecks 29 |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents 11 / violations 0 |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned 350 / violations 0 |
| `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（仓库既有 CRLF 文件保留原行尾） |

原始日志：`C:\002START\ww-parallel\lane-dmg-cardo-c3\_work\verify\dmg-cardo-c3\`。

---

## 7. 剩余待裁与边界

1. **无待裁数值口径**：C3 的 25%、11 秒窗、链 3 门与导电增伤区均已按原文落地。
2. **旧手动入口已退出**：`cond.杀戮武装` 不再影响任何条目；如未来确需“手动覆盖”，必须另建成单入口覆盖并证明不与真窗口双算，本批不保留该入口。
3. **蜃境窗覆盖性质**：坎特蕾拉窗内外卡证明 z11 开窗行与观测时刻进入基准/指纹口径；窗口状态由 C748/C751 守。当前窗无乘区读者，故两臂 cum 相同不是漏接。
4. **未跑项**：按派单未跑九闸、build、8787；未推送。最终集成侧需在主库串行复验。
