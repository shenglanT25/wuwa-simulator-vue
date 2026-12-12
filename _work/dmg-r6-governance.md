# dmg-r6-governance · R6 治理收尾报告

> 日期：2026-12-12｜工作区：`C:\002START\ww-parallel\lane-dmg-r6-governance`
> 分支：`parallel/dmg-r6-governance`｜起点：`a8f534318f8a153299b8c0a68743ff2c1ea6a887`
> 来源主库：`C:\002START\鸣潮伤害模拟器2`｜边界：不跑九闸／build／8787，不推送；只提交本批显式路径。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 独立克隆 | `git clone --no-hardlinks --no-checkout` 后切到 `a8f53431` 再建分支；`.git/objects/info/alternates` **不存在** |
| S2 | ✅ 资源流转列头／aria／说明由「本行后」改为「下一事件前」；`after` 存储键、写入时刻与时间戳语义不变 |
| H4 | ✅ 响应派生分支保留 `oneHit`，只清 `dmgVal`；`monAbsorbHit` 增加 `dmgVal>0` 守卫；新增 **C792** 新链路断言 |
| 审计更正 | ✅ `all-character-resource-mechanics-audit.md` 保留 2026-12-10 原文，追加 §10 的 **67 行**更正；机器复核编号 1–67 无缺号、无重复 |
| master | ✅ `resource-mechanics-unified-master-2026-12-11.md` 增加 §0.4 R6 状态增量，原 12-11 合成口径保留 |
| 数字面 | **0 漂移**：baseline **1255/1255**；C5 仍为 `plan_jin=1134033`、`plan_zanfei=2496994`；无卡重锁 |
| 指定检查 | ui-v2 **478/478**；test-engine **784**；runtime **426 轴 0 差／默认=显式关闭 426/0**；schema **H=0/W=72**；lint **0/0/29**；文档 **11/0**；路径 **352/0** |
| 提交 | ✅ 已按显式路径提交；**未推送**（最终哈希见 `git log -1`） |

---

## 2. 现场与依据

### 2.1 克隆与独立性

```powershell
git clone --no-hardlinks --no-checkout C:\002START\鸣潮伤害模拟器2 C:\002START\ww-parallel\lane-dmg-r6-governance
git -C C:\002START\ww-parallel\lane-dmg-r6-governance checkout --detach a8f534318f8a153299b8c0a68743ff2c1ea6a887
git -C C:\002START\ww-parallel\lane-dmg-r6-governance checkout -b parallel/dmg-r6-governance
```

实测：

```text
HEAD=a8f534318f8a153299b8c0a68743ff2c1ea6a887
branch=parallel/dmg-r6-governance
alternates=ABSENT
```

### 2.2 必读与证据

已读：

- `C:\002START\ww-parallel\lane-dmg-r6-governance\AGENTS.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_memory\MEMORY.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_memory\WORKLOG.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\机制交流\113-新测试编写规范.md`

本批依据：

- `_work/resource-gap-reaudit-2026-12-12.md` §6／§7
- `_work/all-character-resource-mechanics-audit.md`
- `_work/resource-master-group1-2026-12-11.md` ～ `group6-2026-12-11.md`
- `_work/resource-p0-batch2-handover-2026-12-11.md`
- `_work/dmg-res-{p0,g3,g4,g5,g6}-integration.md`
- `_work/dmg-g5-readers-integration.md`、`_work/dmg-g6-readers-integration.md`
- `_work/fix-{append-beforehit,h3-n3,t2-t5,t3-t4,t3-t4-followup}-integration.md`
- `_work/defect-hunt-2026-12-10-0507.md`（S2）、`_work/defect-hunt-2026-12-10-0545.md`（H4）

主库 `_work/` 被 `.gitignore` 忽略，上述只读依据已按原字节复制到本 lane 的 `_work/` 供本地复核；本批只把修改后的审计、master 与本报告纳入提交，不把六组原始依据全部强塞进版本库。

---

## 3. S2：资源覆盖文案收口

### 3.1 改动

文件：`C:\002START\ww-parallel\lane-dmg-r6-governance\ui-v2\src\rotation\ResourceFlowSection.vue`

- 列头：`本行后` → **`下一事件前`**
- aria：`${row.label} 本行后值` → **`${row.label} 下一事件前值`**
- 说明：明确「本行前」在本行开始前写入；「下一事件前」在下一事件边界写入，时间戳记在本行起点。
- 存储字段仍为 `row.resourceStateOverrides.after`，避免破坏旧方案与导入格式。

同步测试：`ui-v2/tests/resourceStateFlow.test.js`

- 用例名改为「下一事件前值覆盖」。
- 组件 SSR 断言要求出现 `下一事件前`，并明确禁止再出现 `本行后`。

### 3.2 界面入口与输入输出

- **入口**：输出轴 → 点轴行「检查」→ 抽屉「资源流转 · <角色>」。
- **输入**：每行资源两个数字框「本行前／下一事件前」；留空＝不覆盖。
- **输出**：保存后整轴重算，本区与伤害一起刷新；只读「前值／后值／差值」仍表示本行处理前后的引擎读数。

### 3.3 边界

S2 只修正**可读性与 aria 语义**，不改变 `after` 的实际写入时刻、时间戳或任何伤害数字。

---

## 4. H4：响应派生行 `oneHit` 保真

### 4.1 根因复核

`resource-gap-reaudit` 曾因 `computeHit` 已删除而判 H4「闭合」，但磁盘生产件仍有等价分支：

```js
const _rDer = _respDerivedOf(ev.chr, sd);
if (_rDer) { r.dmgVal = 0; r.oneHit = 0; r.respDerived = _rDer; }
```

它位于 `鸣潮伤害模拟器.html` 与 `_scripts/_inline.js` 的 `runSimulation` 链路。`rowBreakdown.js` 的「单次伤害」直接读 `detail.oneHit`，所以响应派生行会显示 0，与同屏倍率／攻击力自相矛盾。

### 4.2 修复

两处生产源同步修改：

```js
if (_rDer) { r.dmgVal = 0; r.respDerived = _rDer; }
```

并在唯一扣血口增加前置守卫：

```js
if (!(Number(r && r.dmgVal) > 0)) return null;
```

语义：

- `dmgVal=0`：响应派生行仍不计轴行直伤，防双算不变。
- `oneHit>0`：保留「若按直伤结算会是多少」的诊断真值。
- `dmgVal>0` 守卫：保留 `oneHit` 后，有限血目标也不会被响应派生行误扣血。

### 4.3 新断言 C792

文件：`C:\002START\ww-parallel\lane-dmg-r6-governance\_scripts\test-engine.mjs`

C792 打在生产 `runSimulation` 上，守四层：

1. 露西手动 `c01` 响应派生行：`dmg=0`、`detail.oneHit>0`、`respDerived.owner/skill` 正确。
2. 有限血 `1e9`：`Mon.book().hit=0`、`hpCur=1e9`，不误扣血。
3. 反向：摘掉 `harmResp.respSkill`，同一行变成真直伤并扣血；插回后 `oneHit` 逐位复原。
4. 源码锚：HTML／`_inline.js` 都不再在 `_rDer` 分支清 `oneHit`，且都有扣血守卫；`rowBreakdown.js` 仍映射「单次伤害」。

实测原文：

```text
PASS C792 H4响应派生行oneHit保真(dmg0/oneHit>0/有限血不扣血/摘respSkill直伤反向/还原)
①响应派生 c01：dmg=0、oneHit=11916.860686890976、respDerived={owner:"露西",skill:"c01",...}
②有限血 book.hit=0、hp=1000000000
③摘 respSkill ⇒ dmg=23833.72137378195、oneHit=11916.860686890976、book.hit=23833.72137378195、hp=999976166.2786262
  插回 ⇒ dmg=0、oneHit=11916.860686890976（逐位同 true）
④源码/扣血守卫=true、rowBreakdown 单次伤害映射=true
```

### 4.4 生成件同步

H4 在引擎插入 1 行，导致 `_consumeArm` 证据行号 `11868 → 11869`。已同步：

- `_scripts/resource-model-adapter.mjs`：`ENGINE_OPEN_BRIDGES.source.line` 更新为 11869，并追加批次说明。
- `ui-v2/build/resourceModelPackagesData.js`：从合并后生产件重生成，字节数仍 767,857 B，内容哈希更新。
- `_scripts/resource-model-admission.json`：从合并后生产件重冻结，**327 supported／0 blocked**，SHA-256 `515a1aacec448b792c96af8d5521c836d59a4767834198182312c671a10bf8e6`。

---

## 5. 审计 67 处回写与 master 同步

### 5.1 审计更正

文件：`C:\002START\ww-parallel\lane-dmg-r6-governance\_work\all-character-resource-mechanics-audit.md`

- 保留原标题、`生成日期：2026-12-10` 与 §0–§9 全部历史原文。
- 文首追加 R6 更正说明，明确 §0–§9 不再代表当前实现。
- 新增 §10：
  - §10.1 去重口径：六组自报 69，扣 g4 一条前批已修复核、g6 一条确认正确，得 **67**。
  - §10.2 逐条更正：g1 9＋g2 12＋g3 15＋g4 17＋g5 5＋g6 9＝**67 行**。
  - §10.3 当前生产回写摘要：57 个角色块（含 `_meta` 共 58 键）、`res=297/stack=36/rules=699`、准入 327/327/0、54 条仍缺、15 条待裁。

机器复核：

```text
rows=67 min=1 max=67 unique=67
missing=[] duplicates=[]
```

### 5.2 master 状态增量

文件：`C:\002START\ww-parallel\lane-dmg-r6-governance\_work\resource-mechanics-unified-master-2026-12-11.md`

新增 §0.4「R6 治理收尾（2026-12-12 · 起点 a8f53431）」：

- S2／H4／审计 67 处状态。
- 当前资源面、缺口与待裁数。
- 本批不做项（九闸／build／8787／推送／W-20）。
- 指定验收最终读数。

原 §0.1–§0.3、§8.6–§8.10 保留，不回改 12-11 历史合成。

---

## 6. 测试与静态检查

所有命令均从 `C:\002START\ww-parallel\lane-dmg-r6-governance` 运行；日志根目录：`C:\002START\ww-parallel\lane-dmg-r6-governance\.jxai\tmp\r6\`。

| 命令 | 退出码 | 实测读数 | 日志 |
|---|---:|---|---|
| `npm ci`（ui-v2） | 0 | 36 packages；0 vulnerabilities | 终端回执 |
| `npm test`（ui-v2） | 0 | **478 tests／478 pass／0 fail／0 skipped** | `.jxai/tmp/r6/ui-v2-test.log` |
| `node _scripts/test-engine.mjs` | 0 | **全部通过（784 项）**；C792 PASS | `.jxai/tmp/r6/test-engine.log` |
| `node _scripts/baseline-run.mjs` | 0 | **1255/1255**；权威漂移 0／未核漂移 0／exempt 1；闸0 60 角色／430 轴；闸1b 三处逐字相等；闸2 **19/19** | `.jxai/tmp/r6/baseline-run.log` |
| `node _scripts/schema-check.mjs` | 0 | **H=0／W=72**（S3 71／S4 1）；`DATA_STATES 58` 含 `_meta`，角色块 57 | `.jxai/tmp/r6/schema-check.log` |
| `node _scripts/resource-model-compile.mjs` | 0 | **PASS**；61 包；errors=0／violations=0／reconcile=ok(0) | `.jxai/tmp/r6/resource-model-compile.log` |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **426 轴逐位一致 426／差异 0**；默认臂=显式关闭臂 **426/0**；准入 327/327 | `.jxai/tmp/r6/resource-model-runtime-verify.log` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS 327/327/0**；SHA-256 `515a1aac…bf8e6` | `.jxai/tmp/r6/resource-model-admission-check.log` |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 0 | **errors 0／warnings 0／failedChecks 0／passedChecks 29** | `.jxai/tmp/r6/agent-text-lint.json` |
| `node _scripts/doc-code-drift-check.mjs` | 0 | **11 份文档／0 违规** | `.jxai/tmp/r6/doc-code-drift.log` |
| `node _scripts/check-paths.mjs` | 0 | **352 个代码文件／0 违规** | `.jxai/tmp/r6/check-paths.log` |

### 6.1 过程问题与处置（如实留痕）

| 问题 | 真实输出／原因 | 处置与复验 |
|---|---|---|
| 新克隆缺依赖 | 首轮 test-engine 的 C743–C745 报 `Cannot find package 'acorn'` | 在 `ui-v2/` 执行 `npm ci`；C745 后续通过 |
| H4 新增行使引擎证据行号漂移 | C743／C744 报 `ENGINE_OPEN_DRIFT 心: _consumeArm 11869，登记 11868` | 更新 adapter 证据行；重编包、重冻结准入；compile PASS，最终 test-engine 784 全绿 |
| WORKLOG 超 active-size | lint 报 `ACTIVE-SIZE 31033 B > 30720 B` | 压缩一条旧摘要为报告指针、精简本批认领行；最终 30,717 B，lint 0/0/29 |

---

## 7. 改动文件清单

### 7.1 生产／测试／生成件

- `C:\002START\ww-parallel\lane-dmg-r6-governance\鸣潮伤害模拟器.html`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_scripts\_inline.js`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_scripts\test-engine.mjs`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_scripts\resource-model-adapter.mjs`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_scripts\resource-model-admission.json`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\ui-v2\build\resourceModelPackagesData.js`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\ui-v2\src\rotation\ResourceFlowSection.vue`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\ui-v2\tests\resourceStateFlow.test.js`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\ui-v2\tests\respOnlyLabel.test.js`

### 7.2 文档／台账

- `C:\002START\ww-parallel\lane-dmg-r6-governance\_memory\WORKLOG.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_work\all-character-resource-mechanics-audit.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_work\resource-mechanics-unified-master-2026-12-11.md`
- `C:\002START\ww-parallel\lane-dmg-r6-governance\_work\dmg-r6-governance.md`

---

## 8. 剩余边界

1. **资源缺口仍在**：12-12 复账的 54 条完全缺失、12 条半接未因本批改变；15 条待裁仍等 Wu 拍板。
2. **W-20 未做**：赞妮【烈阳余烬】`targetScoped` 不在本批范围；多目标串账风险保留。
3. **S2 机制不变**：「下一事件前」仍沿用现有写入时刻／时间戳；本批只改文案与 aria。
4. **H4 只改诊断与守卫**：响应伤害本身、`dmgVal=0` 防双算、总伤与基准卡均不变。
5. **未跑项**：按派单未跑九闸、`npm run build`、8787；未做浏览器视觉／真机交互验收；未推送远程。
6. **只记账资源**：准入 `reader` 286 条 N/A，数值指纹仍结构性看不见，只能靠断言与资源台账守。

---

## 9. 提交与推送

- 提交方式：仅 `git add -- <显式路径>`；`_work/` 下本批修改文档使用 `git add -f -- <显式路径>`。
- 不使用 `git add -A`，不提交 `ui-v2/dist/`、`_export/`、`ui-v2.zip`、临时日志或其他会话文件。
- 提交回核：已用 `git show --stat --name-only` 核对 13 个显式路径；**未推送**。

*本报告随实现提交，最终提交哈希以 `git log -1` 为准。*
