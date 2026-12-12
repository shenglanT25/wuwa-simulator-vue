# dmg-res-g3-integration · 组3 剩余资源批集成验收

> 日期：2026-12-12（派单 11:16，数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`e3323560`（`docs(dmg-g6-readers-integration)`）
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-res-g3`（分支 `parallel/dmg-res-g3`，起点 `668063a3`）
>
> 来源提交：`fab43686`（实现，7 文件 +1038/−86）／`e392e429`（报告补登记），基于 `668063a3`
>
> 派单口径：按序 cherry-pick、冲突停止；G3 `C780/C781/C782/C783` 顺延 **C783/C784/C785/C786**；
> `data/机制-状态.js` 按角色块合并；包/准入/runtime verify/selftest 从合并后数据重算；`WORKLOG` 保留主库历史；
> **本批 0 数字漂移、不重锁 baseline**；指定检查 + 九闸 + build + 8787 双地址字节核验；只提交必要文件、禁 `git add -A`、不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `e3323560`（主库起点）→ `fab43686` = **`dee63674`**（7 文件，+1043 −90）、`e392e429` = **`873130ed`**（1 文件，+7 −6） |
| 冲突 | **23 处带标记冲突 + 2 个生成件整文件冲突**，全部落在生成件/计数面：`test-engine.mjs` 13 处、`ui-v2/tests/resourceModelRuntime.test.js` 6 处、`resource-model-runtime-selftest.mjs` 3 处、`resource-model-runtime-verify.mjs` 1 处、`resource-model-admission.json` 与 `ui-v2/build/resourceModelPackagesData.js` 各 1（重算接管）。**数据/引擎语义层零冲突**（`data/机制-状态.js` 自动合并成功） |
| C 号 | G3 的 `C780/C781/C782/C783` 与主库 G6 批次撞号 ⇒ 顺延 **C783/C784/C785/C786**（断言体、`c/n` 变量名同步改名，判据一字未改） |
| 新增资源 | **9 条**：凌阳【狮魂 100】、守岸人【实论数据 5 段】、折枝【灵韵 90】/【鹤影 3 幅·15s】/【极意 2 层·8s】、散华【冰棱 1·5s】/【冰棘 1·8s】/【冰川 1·5s】/【透视 2·5s】 |
| 新增规则 | `data/机制-状态.js` +19 条（`phase-fields` 口径 676 → **695** 条 rules，含通用块 14 条）；其中 1 条为**改写**（凌阳 `res.xing` 开窗表达式） |
| 新建 DATA_STATES 块 | **1 个**（守岸人；`schema-check` 的 `DATA_STATES` 57 → **58**） |
| 轴级输入 | **2 条**（默认 0，原文未给量）：`lyShihunGain`、`zzLyGain`；轴行起始值 **3 条**：`lySh`(100)/`shSh`(5)/`zzLy`(90) |
| 资源模型 | 56 包 / **320 资源** / 准入 **320 supported / 0 blocked**（sha256 `7c5def1150ffa83ff2d97a095642b0d896c958b6407d1043dbf7f7c350da04cc`）；内联包 **748,814 B**（`--write` 后 `--check` PASS） |
| 核心读数 | test-engine **778**（+4）｜baseline **1254/1254**（漂移 0、**无重锁**）｜ui-v2 **462/462**｜runtime **425 轴 0 差**｜默认=显式关闭 **425/0**｜selftest **7/7/265**｜schema **H=0/W=72**｜phase-fields **695 条 0 踩点**｜lint **0/0/0**｜文档 **11/0**｜路径 **350/0** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（`skipLedger 1` = 按派单「无需受限档」未跑 `test-engine@sandbox`，跳过 ≠ 通过），耗时 119.2 s |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,932,141 B**（G6 readers 档 3,896,755，**+35,386 B**） |
| dist SHA-256 | `20d553cc521793c4544fd15df48b1c906383cad51e784b1296d075d149c3088c` |
| SW 版本 | `20d553cc5217`（= dist sha256 前 12 位，`dist/sw.js` 的 `CACHE_VERSION`） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,932,141 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额（同一份最终生产件）

| 指标 | 主库起点 `e3323560` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 774 | **778** | **+4** | 来源新增 C783/C784/C785/C786 四条断言（断言体一字未改，只改号） |
| `baseline-run` 卡 | 1254/1254 | **1254/1254** | 0 | 9 条资源均无乘区读者；默认满值/0 起 ⇒ 逐位不变；`_scripts/baseline` 与 `manifest.relock` **未动** |
| `ui-v2` 测试 | 462/462 | **462/462** | 0 | 只改 `resourceModelRuntime.test.js` 的计数口径（311→320、55→56） |
| runtime 轴 / 准入 | 425 / 311 | **425 / 320** | 0 / **+9** | 9 条新资源全部 supported |
| 角色包 | 55 | **56** | **+1** | 守岸人首次出包（此前无 DATA_STATES 声明） |
| 内联包 | 725,058 B | **748,814 B** | **+23,756 B** | = 来源 lane 自身增量（713,876 → 737,632）逐字节相同 |
| 准入冻结件 sha256 | `ddc21e29…` | **`7c5def11…`** | 哈希变 | 合并后 `source.data`/`source.engine` bytes+sha 随合并树变化，计数仍 320/320/0 |
| `DATA_STATES` | 57 | **58** | +1 | 守岸人块 |
| phase-fields rules | 676 | **695** | **+19** | 9 资源 + 生成/消耗/门规则（含凌阳开窗表达式改写） |
| 指纹 `rebaselined` | 104 | **104** | 0 | 0 漂移 ⇒ 没有任何一段需要重录 |
| `dist/index.html` | 3,896,755 B | **3,932,141 B** | **+35,386 B** | 内联包 +23,756 B（数据面）+ UI 侧随合并树重打 |

---

## 2. 提交映射与工作区

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `e3323560` | 主库起点（`dmg-g6-readers-integration` 收尾） |
| `fab43686` | **`dee63674`** | `feat(res-g3)`：凌阳【狮魂 100】/守岸人【实论数据 5 段】/折枝【灵韵·鹤影·极意】/散华【冰棱·冰棘·冰川·透视】接真（7 文件，+1043 −90，含 C783–C786、准入与内联包重算） |
| `e392e429` | **`873130ed`** | `docs(dmg-res-g3)`：报告补登记 + WORKLOG 认领行（1 文件，+7 −6） |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 集成登记（`_work/` 用 `git add -f`） |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-res-g3 parallel/dmg-res-g3`（lane 为 `--no-hardlinks` 独立 `.git`，无 alternates），再按序 cherry-pick；fetch 只把提交对象带进主库对象库，不推不改来源分支。
- 起点 `git status --short`：4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`）；tracked 全干净。

### 2.1 冲突与处理口径

| 文件 | 冲突形态 | 处理 | 结果 |
|---|---|---|---|
| `_scripts/test-engine.mjs` | 13 处：C416 轴表键序/默认值断言（两侧各加自己的键）、C660 层数容器计数、C743/C744 包与资源计数、尾部断言块（主库 C780–C782 vs 来源 C780–C783） | 键序按**合并后 `DATA_AXIS_FIELDS._axis` 实际声明顺序**求并集；容器计数按合并后实测（36 条 / refresh 24 / layer 6）；包与资源 56/320；尾部**保留主库 C780–C782，来源四块整块后置并顺延 C783–C786** | 778 项全过；C416/C660/C743/C744 全绿 |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 处：包/资源/准入计数注释与断言（311 vs 318、55 vs 56） | 取并集后按合并后数据改 **56 包 / 320 资源 / 320 准入** | 462/462 |
| `_scripts/resource-model-runtime-selftest.mjs` | 3 处：默认 `expectedSupported`（311 vs 318）与两侧兜底值 | 改 **320**，注释按批次链并集 | selftest 7/7/265 |
| `_scripts/resource-model-runtime-verify.mjs` | 1 处：`ADMISSION_POLICY`（311 vs 318） | 取主库注释 + 追加 g3 行 ⇒ **320** | `--admission --check` PASS |
| `_scripts/resource-model-admission.json` | 整文件（`source.data`/`source.engine` 两侧不同） | 取主库侧后 `node _scripts/resource-model-runtime-verify.mjs --admission --write` 按合并后数据重冻结 | 320/320/0、`7c5def11…` |
| `ui-v2/build/resourceModelPackagesData.js` | 整文件（生成件） | `node ui-v2/build/resourceModelPackages.js --write` 重生成（`changed=true bytes=748814`），随后 `--check` PASS | 与现编投影逐字节一致 |

- 自动合并成功且逐块核对：`data/机制-状态.js`（来源 +316/−14 落在 凌阳/守岸人/折枝/散华 四块 + 三条轴行入口 + `_axis` 两条输入；主库 G6 readers 的 清宵/炽霞 块与 H3/N3 文案互不重叠 ⇒ 并集）。CRLF 保持（13,585 CRLF / 0 bare-LF / 1,251,935 B）。
- 语义等价自证：`git diff dee63674 -- data/机制-状态.js`（对来源提交）只剩主库侧新增（178 插入 / 51 删除）；`--write` 重算内联包与来源 lane 的增量逐字节相同（+23,756 B）；`--admission --write` 后 `--check` PASS。

---

## 3. 9 条资源与入口（合并后逐条）

| # | 角色 | 资源 | 声明（合并后实测） | 生成 / 消耗 | 读者（Wu 四类） | 入口 |
|---:|---|---|---|---|---|---|
| 1 | 凌阳 | 【狮魂 100】 | `max:100, init:100, gen:"unknown"` + `genWhy` | e11/变1/r1 施放按 `axisVal('lyShihunGain')`（默认 0）；z11 进【行狮】`take all` | **C 类**：行狮窗长 `res.xing = t + min(奋迅?10:5, 狮魂/(奋迅?10:20))`（速率 20/10 点每秒 = **approx 推导**） | 轴行 `lySh`（默认 100）/ 轴级 `lyShihunGain` |
| 2 | 守岸人 | 【实论数据 5 段】 | `max:5, init:5`（**新建 DATA_STATES 块**） | a1/a2/a4 +1、a3 +2、空1 +1、s1 +1（夹上限）；e21 演绎 / e31 衍变 `take all` | **B 类**门槛（5 段 ⇒ 演绎/衍变可用） | 轴行 `shSh`（默认 5） |
| 3 | 折枝 | 【灵韵 90】 | `max:90, init:90, gen:"unknown"` | 常态攻击族 + 变1 按 `axisVal('zzLyGain')`（默认 0）；以形写神 −60（≥60 才扣）、构形 −30（≥30 才扣） | **B 类**门槛（鹤影可得性前提） | 轴行 `zzLy`（默认 90）/ 轴级 `zzLyGain` |
| 4 | 折枝 | 【鹤影 3 幅·15s】 | `stack`：`max:3, dur:15, decay:"layer"` | 以形写神 +2（左+右）、构形 +1（中）；e11/e21 −1 | **C 类**存在性 | 无起始值（0 起） |
| 5 | 折枝 | 【极意 2 层·8s】 | `stack`：`max:2, dur:8, decay:"layer"` | e11 +1；e21 `take all` | **B 类**（2 层 ⇒ e21 可用） | 无起始值 |
| 6 | 散华 | 【冰棱 1·5s】 | `stack`：`max:1, dur:5, decay:"refresh"` | e1 +1；z11 `clear` | **C 类**存在性（z22 爆炸 79.53%，W-38 只诊断） | 无起始值 |
| 7 | 散华 | 【冰棘 1·8s】 | `stack`：`max:1, dur:8, decay:"refresh"` | 变1 +1；z11 `clear` | **C 类**（z23 59.65%） | 无起始值 |
| 8 | 散华 | 【冰川 1·5s】 | `stack`：`max:1, dur:5, decay:"refresh"` | r1 +1；z11 `clear` | **C 类**（z21 139.17%） | 无起始值 |
| 9 | 散华 | 【透视 2·5s】 | `stack`：`max:2, dur:5, decay:"layer"` | a5 +1、变1 +1、e1 +1、r1 +2；z11 `clear` | **B/C 类**区域判定（冰痕扩大，P2 待裁） | 无起始值 |

- 「先判后扣」口径：`_steps` 固定次序是 `take → gain → set → clear`，同一条规则里 `take` 会先扣掉资源 ⇒ 门槛 `if:"res.灵韵 >= 60"` 再也不成立；因此**召（gain）与扣（take）拆两条规则、召在前**（C785 的 90⇒30/鹤影 2 与恰好 60⇒0/鹤影 2 两组读数钉住）。
- 未知量显式登记、不猜：`gen:"unknown"` + `genWhy` 两条（狮魂 / 灵韵）；速率 20/10 为 approx（W-41 ② 口径）。

---

## 4. 数字归因：本批为什么 0 漂移（不需要重锁）

| 事实 | 证据 |
|---|---|
| 9 条资源**都没有乘区读者**（只 `gain/take/clear/set` 资源状态，不写 `add/buff/vuln/mult`） | adapter 逐资源 `readers` 为空；新增规则的 `why` 与 `res.*.note`；C783–C786 的 W-01 分支全部 `伤害逐位同 true` |
| 凌阳行狮窗**默认满值下逐位不变**：`min(5,100/20)=5`、`min(10,100/10)=10` | C783 逐档读数：满值 5s / 奋迅 10s / 40 点 2s / 奋迅+40 点 4s / 显式 0 ⇒ 0s；`baseline-run` 凌阳 20 张卡逐位不动 |
| 没有一张卡把 z11 打两次（否则第二次窗会因池空变 0） | 逐个扫描 `_scripts/baseline/rotations/凌阳*`：`z11` 计数 ∈ {0,1} |
| 守岸人实论数据：既有卡生成 ≤ 上限 5、卡里都不打 e21/e31 | `守岸人@c0/c1/c3/c6` 行 = a1/a2/a3/z1/r01/e01/e41/r1/延1；`baseline-run` 0 漂移 |
| 折枝/散华：鹤影/极意/冰棱/冰棘/冰川/透视**全无乘区读者**；C6 曙色触发面未改 | `折枝@c0/c1/c3/c6`、`散华@c0/c1/c3/c6` 0 漂移；C786 逐条读数 |
| 数据侧未动任何乘区/buff/窗口时长常量 | `git show dee63674 -- data/机制-状态.js`：新增只有 `res`/`stack` 声明 + `gain/take/clear` + 1 条开窗表达式改写 |
| 因此 | `baseline-run` **1254/1254**（权威 0 / 未核 0 / exempt 1）；425 轴 flag 关=开 **0 差异**；默认臂=显式关闭 **0 差异**；指纹 4,253 行对 G6 档 **0 差异**；`manifest.relock` **未动**、无卡重锁 |

> 本批唯一「会动数字」的接口是**显式通道**：轴行 `lySh`/`shSh`/`zzLy` 填 0（或轴级输入填值）。

---

## 5. 指定检查（全部在合并后最终件实跑）

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过 (778 项)**（C743 56 包/320 资源；C745 425 轴/差异 0/320 准入；新增 C783–C786） |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1254/1254**；权威 0 / 未核 0 / exempt 1；闸0 ✓（60 角色卡 / 429 轴卡 / 输出轴 425 / 预设 4）、闸1b ✓ 三方逐字相等、闸1c verified 144 张、闸2 19/19 |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；**W=72**（S3 71 / S4 1，与起点同）；`DATA_STATES` **58** |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **425** ｜与 legacy 逐位一致 **425** ｜差异 **0** ｜准入 **320/320** |
| 5 | `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | 425 / 425 / 差异 **0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **320/320/0**；sha256 `7c5def11…` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 462 / pass 462 / fail 0 / skipped 0** |
| 9 | `node _scripts/agent-text-lint.mjs --json` | 0 | ok=true / errors **0** / warnings **0** / failedChecks **0** |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| 12 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（`data/机制-状态.js` 仍 CRLF，未改行尾；113 §8） |
| 13 | `node _scripts/resource-model-compile.mjs --no-write` | 0 | 角色包 61（角色 57，N/A 1；通用 4，面外 3）／resources **327**／windows 60（partial 0）／blocksB1c 0／errors 0／violations 0／reconcile ok(0) |
| 14 | `node _scripts/phase-fields.mjs` | 0 | **695 条 rules 踩点 0 条**、登记例外 0 条 |

### 5.1 C783–C786 关键判据（末行节选）

| 断言 | 关键读数 |
|---|---|
| **C783 凌阳·狮魂** | 声明 `[100,100,"unknown"]`、轴行 `["lySh",100,100]`；生成默认 0/0/0、填 7 ⇒ 7、三连 60 ⇒ 夹 100；行狮窗（t=1）：满值 **5s**、显式 0 **0s**、40 点 **2s**、奋迅期 40 点 **4s**、奋迅期满值 **10s**；W-01 z11 伤害逐位同 ✓；反向：摘 take ⇒ 100（还原 0）、摘 gain ⇒ 0（还原 7）；逐字节还原 ✓ |
| **C784 守岸人·实论数据** | 新建块 `[5,5]`、轴行 `["shSh",5,5]`；生成 a1 +1、a3 +2、空1 +1、s1 +1、三连 a3 夹 **5**；e21/e31 消耗所有 ⇒ 0；W-01 e21 伤害逐位同 ✓；反向：摘 a3 gain ⇒ 0（还原 2）、摘 e21 take ⇒ 5（还原 0）；逐字节还原 ✓ |
| **C785 折枝·三资源** | 灵韵 `[90,90,"unknown"]`、鹤影 `[3,15,"layer"]`、极意 `[2,8,"layer"]`；以形写神：90 ⇒ 灵韵 **30**/鹤影 **2**、恰好 60 ⇒ 0/2、0 ⇒ **0/0**；构形：90 ⇒ 60/1、0 ⇒ 0/0；e11 ⇒ 鹤影 1/极意 1；e21 ⇒ 0/0；W-01 ✓；三条反向 + 逐字节还原 ✓ |
| **C786 散华·四造物** | `res` 空；冰棱 `[1,5,"refresh"]`／冰棘 `[1,8,"refresh"]`／冰川 `[1,5,"refresh"]`／透视 `[2,5,"layer"]`；生成 e1/变1/r1/a5 逐条；上限：双 e1 冰棱 1、三连透视 2；持续窗：冰棱 t6 **0**、冰棘 t7 **1**／t9 **0**、透视 t6 **1**；z11 引爆清空 `{0,0,0,0}`；W-01：z11 规则 if 门命中 **0** 处、无造物照常结算 1 行（2,030.408）；两条反向 + 逐字节还原 ✓ |

---

## 6. 九闸

```powershell
node _scripts\verify-all.mjs --final --metrics --tag dmg-res-g3-integration `
  --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（指定 G6 readers 档；0 漂移 ⇒ 无需新档） |
| baseline-run | PASS｜1254/1254 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜778 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1） |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 |
| audit-role-branches | PASS｜真分支 0 处 |
| phase-fields | PASS｜踩点 0 条 |
| domtest | PASS｜9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 119.2 s**；明细 `_work\verify\dmg-res-g3-integration\*.log`（含 `summary.json`、`metrics.json`）。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2 && npm run build` → **226 modules / exit 0**（vite 6.4.6 + singlefile，1.88 s） |
| `ui-v2/dist/index.html` | **3,932,141 B** |
| SHA-256 | `20d553cc521793c4544fd15df48b1c906383cad51e784b1296d075d149c3088c` |
| SW `CACHE_VERSION` | `20d553cc5217`（`dist/sw.js`，= sha256 前 12 位） |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **200**，3,932,141 B，sha256 同 dist，**逐字节相等** |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **200**，同字节 / 同哈希 |
| 服务进程 | `node server/serve.mjs --port 8787`（PID 15220）读 `ui-v2/dist/index.html`，构建后即时生效，未重启 |

- `dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` **均未入库**（与既有批次一致）。

---

## 8. 覆盖面与鉴别力（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C783**（凌阳狮魂） | 声明形状（100/满值/`gen:"unknown"`）、两处入口、三条生成来源、行狮窗读真池五档（5/10/2/4/0 秒）、W-01 不吞技能、两条反向 + 逐字节还原 | 真实战斗中「狮魂消耗速率」本身（原文没给，approx 由上限÷时长反解） |
| **C784**（守岸人实论数据） | 新建块形状、六处生成、上限夹取、两条 `take all`、W-01、两条反向 | 重击**解限**转段（缺外参与形态位，登记待裁） |
| **C785**（折枝三资源） | 灵韵门槛三分支（90/恰好 60/0）、鹤影与极意层数窗、e11/e21 的消耗与移除、三条反向 | 「常态攻击」是否含重击 z01（沿用 g4 先例只看普攻族） |
| **C786**（散华四造物） | 四条容器形状、四处生成、上限、三条持续窗与逐层透视、z11 引爆清空、W-38 不改派生行（if 门命中 0 处）、两条反向 | 【冰痕】区域判定与「透视 ⇒ z11 可施放」（纯区域 P2） |
| **1254 张基准卡** | 既有卡零回退（0 漂移） | 新资源的**显式通道**（填 0 / 填值）在卡里结构性看不见，由 C783–C786 守 |
| **指纹 4253 行** | 逐行账本与 G6 档逐位一致 | 改动的 0 段（本批无需 `rebaselined`） |
| **runtime 425 轴双跑** | 已经准入资源与 legacy 逐位一致；默认开启 = 显式关闭 | 「层数/满值该不该起手」是产品口径（本批：3 条满值起手、6 条 0 起） |
| **domtest 9/9 支** | UI 侧生产件行为（含资源流转表对 `stack` 造物逐行显示） | 单点数值差（由 baseline/指纹守） |

改坏实测（来源批在 lane 上完成、合并后由常驻断言复验）：摘 e11 `gain` ⇒ 狮魂 0（C783 红）；摘 z11 `take` ⇒ 100（红）；摘 a3 `gain` ⇒ 0（C784 红）；摘以形写神 `take` ⇒ 灵韵 90（C785 红）；摘 e1 `gain` ⇒ 冰棱 0（C786 红）；摘 z11 `clear` ⇒ 冰棱 1/透视 1（红）。全部还原后逐字节复绿。

---

## 9. 工作树与提交

- 提交前 `git status --short`：待提交 2 项 + 4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117…`）。
- 显式路径提交（无 `git add -A`）：`_memory/WORKLOG.md`、`_work/dmg-res-g3-integration.md`（`_work/` 在 `.gitignore` ⇒ `git add -f`）。
- 未提交：`ui-v2/dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；**未推送**。
- 行尾/编码：`data/机制-状态.js` 保持 **CRLF**（13,585 CRLF / 0 bare-LF）；`*.mjs`/`*.js`（含 ui-v2）保持原 LF/BOM 习惯；`resource-model-admission.json`、内联包保持生成器单行格式。

---

## 10. 待裁 / 下一批建议

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 凌阳「消耗【狮魂】回复协奏能量 **35**」的**频次** | 未接（值给了、频次没给）。若按「每次进入行狮一次」⇒ z11 规则加 `write:{concerto:35}`（只进能量账）；若按「每段消耗」⇒ 需新原语（持续消耗按 tick 记账），单开小批 |
| 2 | 守岸人【坍缩核】（5 枚 / 6 秒演化耀星·蝶 / 满 5 枚催生） | 未建（场上造物 + 派生召唤排程）。参考「墨鹤 `auto{interval,times,win,burst,summon}`」，会动数字 ⇒ 需归因 + 重锁 |
| 3 | 守岸人重击**解限**「每 1 秒 1 段演算数据 → 转 1 段实论数据」 | 未建（缺「按住 N 秒」外参 + 解限态形态位） |
| 4 | 折枝「常态攻击」是否含重击 z01（灵韵获取口径） | 沿用 g4 莫特斐【怒气】先例（只看普攻族）；若确认含重击 ⇒ 加一条 `when:{skill:"z01"}` 的 gain（同一轴级输入） |
| 5 | 折枝【极意】8 秒是逐层独立还是整窗刷新 | 取保守解 `decay:"layer"`；若确认刷新 ⇒ 改 `refresh`（1 行） |
| 6 | 散华【冰痕】区域 / 【透视】区域判定 / 三造物是否带出派生行 | 按 **W-38** 只做存在性诊断、不改派生行（C786 守「规则 if 门命中 0 处」）；若要做需 `append` + 条件门，并重锁 `散华.z11win@c3/c6` |
| 7 | 层数容器「已达上限再获得**不刷新**计时」 | 冰棱/冰棘/冰川/透视/鹤影/极意 都受此限（`_stackSync` 只在 `nv>prev` 刷窗），与既有 曙色 同源；要改需引擎侧「重获即刷」语义，单批 |
| 8 | 审计文件更正（狮魂 100 / 实论数据 5 段 / 灵韵 90 / 鹤影 1 幅 / 冰棱·冰棘·冰川 1 道 / 透明化） | `_work/all-character-resource-mechanics-audit.md` 本批未改（只读）；随下个「文案批」一次性改，避免文档漂移 |
| 9 | 受限权限档复跑 | 本批按派单「无需受限档」未跑 `test-engine@sandbox`（`skipLedger 1`），需要时由 `workspace-write` 子会话只读复跑，项数应与 778 一致 |
| 10 | 下一批建议 | 组3 余下：守岸人【坍缩核】+ 解限（合并为一个「派生召唤 + 形态位」小批）；随后按机制总账选「资源语义文案批」（#8 审计更正 + 112 号登记同步）——两者都不碰乘区，风险低 |

---

## 11. 复现

```powershell
# 数据/引擎断言
node _scripts\test-engine.mjs

# 基准卡（本批 0 漂移、无重锁）
node _scripts\baseline-run.mjs

# 结构契约 / 近似项 / 轴级输入
node _scripts\schema-check.mjs
node _scripts\phase-fields.mjs

# 资源模型（生成件 → 准入 → 运行时）
node ui-v2\build\resourceModelPackages.js --check
node _scripts\resource-model-runtime-verify.mjs --admission --check
node _scripts\resource-model-runtime-verify.mjs
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off
node _scripts\resource-model-runtime-selftest.mjs

# 指纹（新档/旧档）
node _scripts\migrate-fingerprint.mjs
node _scripts\migrate-fingerprint.mjs --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json

# UI
cd ui-v2 ; npm test ; npm run build

# 文档/路径
node _scripts\agent-text-lint.mjs --root . --json --strict-path-refs
node _scripts\agent-text-lint.mjs --selftest
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json

# 九闸
node _scripts\verify-all.mjs --final --metrics --tag dmg-res-g3-integration --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json --json
```
