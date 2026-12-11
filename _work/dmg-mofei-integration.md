# dmg-mofei-layers-integration · 莫特斐【节奏自由】加强音层数 合入

> 日期：2026-12-12｜主库：`C:\002START\鸣潮伤害模拟器2`（分支 `main`）
> 主库起点：`ba19aac5`（`docs(dengdeng-linna): record integration acceptance and 8787 bytes`）
> 来源 lane：`C:\002START\ww-parallel\lane-dmg-mofei-layers`（分支 `parallel/dmg-mofei-layers`）
> 来源提交：`cab039cc`、`855433fd`、`57783ef8`（基于 `bbca9f36`）
> 边界：不推送；不提交 `ui-v2/dist/`、`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-*`；按派单不跑独立受限档。

---

## 1. 结论先行

| 项 | 实测 |
|---|---|
| 提交映射 | `cab039cc` → **`fa2e36ba`**（7 文件 / +378 −60）；`855433fd` → **`6bca3e1d`**（66 文件 / +116,748 −274）；`57783ef8`（lane 报告 + WORKLOG 认领）→ 本报告与 WORKLOG 作为第三笔显式路径提交，lane 报告的正文事实并入本报告 |
| C 号 | 主库 `C758`（景燃）/ `C761–C763`（灯灯）/ `C764–C765`（琳奈）保留；lane 的 `C758` → **`C766`** |
| 机制 | 固有【节奏自由】的**加强音层数**接成真层数：`stack.加强音`（0~50）+ 每层 `dmg` 增伤区 +1.5%（`onlySkills:["r11"]`）+ 0.35 秒叠层 ICD（`res.mtSongIcd`）+ 浮翼狂想结束重置 |
| 数字 | 3 张 rotation 重锁：`@c1 +19.375`、`@c3 +21.765`、`@c6 +47.144`；指纹三段 `+8.500470 / +9.086310 / +20.087381`（逐行 Δ 合计 = 整轴差） |
| 模型 / 准入 | 角色包 **53**（不变）、资源 **289 → 291**（`莫特斐.加强音` stack + `莫特斐.mtSongIcd` form）、准入 **291 supported / 0 blocked**、内联包 **663,290 B** |
| 核心读数 | `test-engine` **759/759**、`baseline-run` **1251/1251**、`ui-v2 npm test` **452/452**、runtime **422 轴 / 差异 0 / 291 准入**、默认臂=显式关闭 **422 / 0**、selftest **7/7 / 264 轴**、schema **H=0 / W=72** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**；`skipLedger=1` 为派单不跑的 `test-engine@sandbox`，不计 PASS |
| 指纹 | 新档 `_scripts/fingerprint/archive/fp-archive-mofei-layers.json`（**4,245 行**、3,029,251 B、tag `dmg-mofei-integration`）；旧档两份原样保留；`--vs-archive` 差异 **0** |
| dist | `ui-v2/dist/index.html`：**3,799,191 B**／SHA-256 `5fea15e3d4fd0178a3edc83585017df1d30cffa00e3ad0bcfa128368a2f38a76`／SW `5fea15e3d4fd` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,799,191 B / SHA-256 同 dist / 逐字节相等** |
| 提交 / 推送 | 四笔：`fa2e36ba`、`6bca3e1d`、`9a11312f`（计数同步）、本报告+WORKLOG（末笔）；**未推送** |

---

## 2. 提交映射与合入过程

| 阶段 | 提交 | 说明 |
|---|---|---|
| 主库起点 | `ba19aac5` | 灯灯+琳奈集成验收之后 |
| 来源 1 | `cab039cc` | `feat(data)`：`data/机制-状态.js`（stack + ICD + 5 条叠层写点）、`test-engine`（C758 + 计数）、`runtime-verify`（policy 284）、`resource-model-admission.json`、`resourceModelPackagesData.js`、`resourceModelRuntime.test.js`、`evcov-pre.json` |
| 合入 1 | **`fa2e36ba`** | 7 文件；**6 处冲突**按下表解决 |
| 来源 2 | `855433fd` | `chore(baseline)`：莫特斐三张 rotation + manifest relock + 57 张仅戳记 + checklist + 指纹档重生成 |
| 合入 2 | **`6bca3e1d`** | 66 文件；按主库口径**用 `baseline-gen` 现算重锁**（不合并来源文本），指纹档按合并后数据重生成 |
| 来源 3 | `57783ef8` | `docs(dmg-mofei-layers)`：lane 内报告 `ww-parallel\lane-dmg-mofei-layers\_work\dmg-mofei-layers.md` + `_memory/WORKLOG.md` 认领 |
| 合入 3 | **`9a11312f`** + 本报告 | `9a11312f` 只做合并后计数同步（`resource-model-runtime-selftest` 默认期望 289→291、C672 归因引用改指本报告）；末笔写 `_work/dmg-mofei-integration.md` 与 `_memory/WORKLOG.md`（lane 报告不并入主库，事实进本报告） |

对象库取源：`git fetch C:\002START\ww-parallel\lane-dmg-mofei-layers parallel/dmg-mofei-layers`（本地路径抓取，未访问远程、未推送）；`merge-base = bbca9f36`。

### 2.1 冲突与处置（第一笔 6 处）

| 文件 | 冲突性质 | 处置 |
|---|---|---|
| `data/机制-状态.js` | 自动合并（莫特斐块 vs 主库其他角色块） | 保留合并结果：`git diff` 只有莫特斐 4 个 hunk（75 行）；其余 59 角色一位未动 |
| `_scripts/fingerprint/evcov-pre.json` | `rebaselined` 尾部：主库灯灯 4 段 vs lane 莫特斐 3 段 | **两边都保留**：`86 + 4（灯灯） + 3（莫特斐） = 93` 条；`axes` 仍 234 段 |
| `_scripts/test-engine.mjs` | C 号（两边都占 C758）+ 资源计数 289 vs 284 + rebaselined 90 vs 89 | 景燃 C758 保留；莫特斐整段改号 **C766**（`c758/n758` → `c766/n766`）；计数统一 **291**；rebaselined **93** |
| `_scripts/resource-model-runtime-verify.mjs` | `ADMISSION_POLICY` 289 vs 284 | 统一 **291**，注释写清三段增量（+3 灯灯 / +2 琳奈 / +2 莫特斐） |
| `ui-v2/tests/resourceModelRuntime.test.js` | 6 处计数 289 vs 284 | 统一 **291**（含包/飞行员/准入/指纹读数四类），注释补莫特斐一段 |
| `_scripts/resource-model-admission.json`、`ui-v2/build/resourceModelPackagesData.js` | 生成物，两侧各自重算 | **不合并文本**：取主库版后按合并后 `data/` 重算（`--write` / `--admission --write`） |

### 2.2 第二笔的做法（不复用来源文本）

来源 `855433fd` 的 `manifest.json` 基于 `bbca9f36`，直接采用会**丢掉主库灯灯/景燃/G4/琳奈的 relock 历史**。因此：

```powershell
node _scripts/baseline-gen.mjs --relock=pending --reason="parallel/dmg-mofei-layers: 莫特斐固有【节奏自由】加强音层数接成真层数（…）⇒ 加强音伤害进增伤区；莫特斐@c1/c3/c6 三张 rotation 卡重锁（oldValues 记 from→to）"
```

- 三张卡的数字由生产比较器**现算**（未手改字面量），与来源实测逐位一致（§4）。
- `manifest.relock.oldValues` 实测 **6 / 6 / 14** 处 from→to（含 `buffIds` 新增 `mtf_song_dmg`），`mode=pending`（三张卡仍是未核卡，不升格），`history` 保留最近 10 次（主库历史仍在）。
- 其余 57 张角色卡与 checklist 只有 `generatedAt` / `engine.git` / 生成时间戳，数字一位未动。
- manifest counts：`panels 60 ｜ cases 295 ｜ comps 181 ｜ units 288 ｜ exempt 1 ｜ rotations 426`。

---

## 3. C 号重映射

| 来源 lane | lane 编号 | 主库编号 | 断言名 | 覆盖 |
|---|---|---|---|---|
| dmg-mofei-layers | C758 | **C766** | 莫特斐加强音层数(1.5%/层·≤50·0.35s·窗末重置·下次语义·W-01·反向) | 形状 / 初始 0 / 窗内叠层 / 0.35s ICD / 窗外清零 / buff 值与窗口 / 下次语义 / 上限 50 夹取 / 队友触发面 / W-01 / 三处改坏必红 / 逐字节还原 |
| 景燃（既有） | C758 | **C758（不变）** | 景燃行途3层15秒 | 主库已合入，编号保留 |
| 灯灯（既有） | C758/759/760 | **C761/C762/C763** | 强光穿射段数 / 聚光退出计数 / 满光能替换门 | 上一批已重映射，本批未动 |
| 琳奈（既有） | C758/759 | **C764/C765** | 绮彩巡游状态位 / 蓄力转换 | 上一批已重映射，本批未动 |

`test-engine` 项数：**758 → 759**（+1），实测末行 `全部通过 (759 项)`；C766 全 PASS，首行读数：
`分组[形状/初始/叠层/窗外/buff/下次/上限/W-01/队友/反向]=[true×10]｜①声明 [50,"refresh","res.mtWin - t","dmg",0.015,"r11",-99]｜…｜⑩逐字节还原 ✓`。

---

## 4. 莫特斐数字归因

### 4.1 变动面：为什么只有 `e11@3.8` 那批加强音

三条官方轴的轴行相同：

```
a1@0.4 → e01@0.9 → a5@1.4 → r01@2（开窗 10s；4 链 +7s）→ r11@3 → e11@3.8 → 变1@4.4 → 延1@5.2
```

- `a1@0.4` / `e01@0.9` / `a5@1.4` 都在**开窗前**（窗从 t=2 起）⇒ 普攻/重击不产生加强音；5/6 链的 e01 虽打 4 发，但那时 **0 层** ⇒ 不读该 buff。
- `r11@3` 叠出**第 1 层**（原文「使**下次**的…提升」⇒ 本击不吃，见 C766 判据 ④）。
- `e11@3.8` 的加强音（C1 两发 31.81%；6 链再叠 C5 四发 15.905%）全部吃 **1 层** = 增伤区 `+0.015` ⇒ **唯一**变动面。
- `变1@4.4` / `延1@5.2` 不产生加强音 ⇒ 不动。

### 4.2 三张 `rotation` 卡（同轴基准卡口径）

| 卡 | `cum` 改前（卡面） | `cum` 改后（实测） | Δ（实测 − 旧卡面） | 变动行（`r11` 的 `idx`） | 逐行 Δ |
|---|---:|---:|---:|---|---|
| `rotation/莫特斐@c1` | 44,871.405 | **44,890.779833** | **+19.374833** | 7 / 8（1188.306767 → 1197.994050） | +9.687283 ×2 |
| `rotation/莫特斐@c3` | 48,594.579 | **48,616.344154** | **+21.765154** | 7 / 8（1334.916515 → 1345.798987） | +10.882472 ×2 |
| `rotation/莫特斐@c6` | 56,677.155 | **56,724.298963** | **+47.143963** | 11–14（728.764900）、15–16（1457.529800） | +5.892977 ×4、+11.785955 ×2 |

> 旧卡面 `cumRaw` 只存 3 位小数。用来源 lane 实测的精确旧值（44,871.405267 / 48,594.579211 / 56,677.155142）则
> Δ = **+19.374567 / +21.764943 / +47.143821**，与本批 lane 报告 §4.2 逐位相同；`Σ逐行 = 整轴差` 在这组旧值下逐位成立。
> 卡面 `expect.cum`（整数）为 44,891 / 48,616 / 56,724，`hitCount` 10/10/18 不变。

**逐行定律**：每一处 `detail.dmgMult` 从 **1.84 → 1.855**（正好 1 层 × 0.015），且变动行的 `buffIds` 新增 `mtf_song_dmg`；
`Δ = 该击伤害 × 0.015 / 1.84`（实测与理论差 < 1e-9）。`@c0` 一位未动（42,494.791733，8 行）。

### 4.3 指纹旧轴三段（`migrate-fingerprint` 官方轴，行数不变）

| 段 | `cum` 改前 | `cum` 改后 | Δ | `fp` |
|---|---|---:|---:|---|
| `莫特斐@c1` | 19,913.170663 | 19,921.671134 | **+8.500470** | `7e61c935` → `a59cbc15` |
| `莫特斐@c3` | 20,855.855445 | 20,864.941755 | **+9.086310** | `1cdb90e5` → `caee3781` |
| `莫特斐@c6` | 24,794.772163 | 24,814.859544 | **+20.087381** | `07e2c141` → `270f7f01` |

同一现场：`dmgMult` **1.94 → 1.955**；c1/c3 各 2 击（+4.250235 / +4.543155），c6 共 6 击（+2.510923 ×4、+5.021845 ×2），
`Σ逐行 = 整轴差` 逐位相等；行数 10/10/18 不变；`莫特斐@c0` 0 漂移（`27bfb275` 不变）。全库 **4,245 行**。

> 两套口径不互相代替：`rotation` 卡是官方面板 8 步轴（44,871 量级），指纹轴是 12 行内置轴（19,913 量级）。

---

## 5. 资源 / 准入 / 运行时（291）

| 指标 | 主库起点 `ba19aac5` | 合并后 | 差额 |
|---|---:|---:|---:|
| 角色包（有资源） | 53 | **53** | 0 |
| 资源条目 | 289 | **291** | **+2**（`莫特斐.加强音` stack + `莫特斐.mtSongIcd` form） |
| reader 维 supported | — | **38**（na 253） | +莫特斐 `mtf_song_dmg`（linear：`zone=dmg`、`per=0.015`、`onlySkills=[r11]`） |
| 准入 | 289/289/0 | **291/291/0** | +2 supported |
| 冻结件 sha256 | — | `b69de9e414138ce75a6cc29f19f7954fe02d41f6496a492b0ccbd05c03be4fe0` | `--admission --write` |
| 内联包 | 655,331 B | **663,290 B** | 重生成（`node ui-v2/build/resourceModelPackages.js --write`；`--check` PASS） |

准入矩阵（291 条）：`kind` 全 supported（count 127 / stack 29 / form 33 / flag 38 / window 56 / internal 5 / energy 3）、
`write` 285 + na 6、`reader` 38 + na 253、`unknown` 16 + na 275、`target` 3 + na 288、`window` 56 + na 235。

运行时不变量：**422 轴 flag 关 = flag 开逐位一致（差异 0）**；默认臂（构建期 1）= 显式关闭臂（0）**422 / 0**。
⇒ 统一资源模型对两条新资源的接管与 legacy 逐位等价（5 条叠层写的 `gate/icd` 镜像都能对上）。
计数写死处同步：`runtime-verify` 的 `ADMISSION_POLICY`、`test-engine` C743/C744、`resource-model-runtime-selftest` 默认期望、
`ui-v2/tests/resourceModelRuntime.test.js` —— 一律 **291**。

---

## 6. 指定检查（逐条实测）

| 命令 | exit | 实测末行 / 关键读数 |
|---|---:|---|
| `node _scripts/test-engine.mjs` | 0 | **全部通过 (759 项)**；C766 全 PASS；C743 53 包/291 资源 |
| `node _scripts/baseline-run.mjs` | 0 | **1251/1251 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓（60 角色/426 轴）｜闸1b 三处逐字相等｜闸1c verified 144 张｜闸2 **19/19** |
| `node _scripts/schema-check.mjs` | 0 | S0–S5 **H=0**；**W=72**（S3 71 / S4 1）；`BUFFS 528 / 角色 60 / DATA_STATES 57 / DATA_MODS 11` |
| `node _scripts/resource-model-runtime-verify.mjs` | 0 | **轴 422｜逐位一致 422｜差异 0｜准入 supported 291/291** |
| `node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off` | 0 | **轴 422｜默认臂=显式关闭臂逐位一致 422｜差异 0**；`compiled=1/effective=1` vs `1/0` |
| `node _scripts/resource-model-runtime-verify.mjs --admission --check` | 0 | **CHECK PASS**；resources=291 supported=291 blocked=0；sha256 `b69de9e4…3be4fe0` |
| `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=264**（首跑因 `expectedSupported` 还写着 289 判红，已按合并后计数改 **291** 后复绿——这是本次唯一一个 lane 未覆盖的计数点） |
| `cd ui-v2 && npm test` | 0 | **tests 452 / pass 452 / fail 0 / skipped 0** |
| `node _scripts/agent-text-lint.mjs --json` | 0 | `errors 0 / warnings 0 / passedChecks 29` |
| `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| `git diff --check` | 0 | 无输出 |

原始日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\mofei\`。

---

## 7. 九闸终验

```powershell
node _scripts/verify-all.mjs --final --metrics --tag dmg-mofei-integration --vs-archive _scripts/fingerprint/archive/fp-archive-mofei-layers.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | **PASS**：4,245 行 / 差异 0 / exit 0 |
| vs-archive | **PASS**：差异 0 / exit 0 |
| baseline-run | **PASS**：1251/1251 / 闸0 ✓ / 闸2 19/19 |
| test-engine | **PASS**：759 项 / exit 0 |
| schema-check | **PASS**：H=0 / W=72（S3 71 / S4 1） |
| audit-duplicates | **PASS**：⑥=0 / ⑦=0 |
| audit-role-branches | **PASS**：真分支 0 |
| phase-fields | **PASS**：踩点 0 |
| domtest | **PASS**：9/9 支 / 失败 0 |

汇总原文：

```text
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 112.6s
```

`test-engine@sandbox` 按派单不跑独立受限档，记入 `skipLedger=1`，**不计 PASS**；完全访问档的 `test-engine` 已实际执行 759/759。
机器证据：`_work\verify\dmg-mofei-integration\summary.json`、`metrics.json`（M1 9/9、M2 漂移 0、M3 19、M4 759）与同目录九闸原始 `*.log`。
末笔提交（本报告 + WORKLOG）之后在干净工作树上**复跑同一条命令**：`9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 113.2s`，九闸与上表逐项一致。

---

## 8. 指纹存档

| 项 | 处置 |
|---|---|
| `_scripts/fingerprint/evcov-pre.json` | 灯灯 4 段（上一批）**原样保留** + 莫特斐 @1/@3/@6 三段改口并各加一条 `rebaselined`（`fpFrom`/`fpTo`/`cum`/`rows`/`why`）⇒ **90 → 93**；C672/C678 判据形状改为 `=== 93` |
| 新档 | `_scripts/fingerprint/archive/fp-archive-mofei-layers.json`（**4,245 行**、3,029,251 B、tag `dmg-mofei-integration`、git `fa2e36b`）；`--vs-archive` 差异 **0** |
| 旧档 | `fp-archive-agent-text-final.json`（4,233 行口径）与 `fp-archive-dengdeng-light.json`（4,245 行）**原样保留**，未重写 |

---

## 9. 构建、dist 与 8787

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- exit 0；Vite 6.4.6；**226 modules transformed**；单文件内联 JS/CSS（3,799.19 kB / gzip 766.60 kB）。
- `ui-v2/dist/index.html`：**3,799,191 B**。
- SHA-256：**`5fea15e3d4fd0178a3edc83585017df1d30cffa00e3ad0bcfa128368a2f38a76`**。
- `dist/sw.js` 的 `CACHE_VERSION`：**`5fea15e3d4fd`**。
- 相对上一批（3,789,015 B）**+10,176 B**：来自 `data/机制-状态.js`（莫特斐块 +73 行）与内联模型包（663,290 B，+7,959 B）。

| 地址 | HTTP | 字节 | SHA-256 | 逐字节等于 dist | 两地址互相逐字节 |
|---|---:|---:|---|---|---|
| `http://127.0.0.1:8787/` | 200 | 3,799,191 | `5fea15e3d4fd…2f38a76` | 是 | 是 |
| `http://10.114.48.130:8787/` | 200 | 3,799,191 | `5fea15e3d4fd…2f38a76` | 是 | 是 |

机器证据：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\mofei\8787-verification.json`（`identicalToDist=true`、`crossIdentical=true`、`bothEqualToDist=true`）。

---

## 10. 工作树与提交边界

- 四笔提交：`fa2e36ba`（机制 + 测试 + 生成物，7 文件）、`6bca3e1d`（baseline 重锁 66 文件 + 新指纹档）、
  `9a11312f`（合并后计数同步 291：`resource-model-runtime-selftest` 默认期望 + C672 归因引用）、
  末笔（本报告 + WORKLOG 登记）。
- 未跟踪且按派单排除：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 为构建产物，不提交。
- 未执行 `git add -A`；每笔都用显式路径；`git diff --cached --name-only` 逐笔核过（第一笔 7 个、第二笔 66 个全在 `_scripts/baseline/**`、`_scripts/fingerprint/archive/**` 内）。
- `_memory/WORKLOG.md` 按 ACTIVE-SIZE 限额（30,720 B）从 30,406 B 精简到 **12,344 B**：把 23 项已完成的历史认领长表与更早批次摘要压成两行归档指针（原文仍可从 Git 历史与 `_work/` 读取），本轮认领与摘要写在最前。
- 未推送远程。

---

## 11. 待裁（继承 lane 清单，本轮不裁）

| # | 事项 | 现状 |
|---:|---|---|
| 1 | 层数类默认值口径 | 本批按原文 `init = 0`（层数只能由窗内命中生成、窗末重置）。若要求「窗内累积层数」默认满值，则每次开窗第一击白吃 +75%，与原文「每次命中后使**下次**提升」冲突；建议保持 0。**请 Wu 确认。** |
| 2 | UI「资源流转」表是否纳入 `stack.*` | `加强音` 只在 `resourceStateLedger`（原始账）可见；行检查器「资源流转」表只列 `res` 声明。改 `ui-v2/build/resourceStateSource.js` 会同时影响霜层/胶卷/变焦/落雪等所有 stack 资源，属跨角色 UI 契约变更 ⇒ 本批不动。 |
| 3 | 专用多层轴 | 现只有 0/1/3/6 官方轴能看见「1 层」这一档；50 层钳位、多层曲线与「窗末重置」边界由 C766 探针守（`stateSet(80) ⇒ 50`、`dur=999` 必红）。建议后续补 `莫特斐.songLayers@c4` 输出轴。 |
| 4 | 50 层在 17 秒窗内不可达 | 0.35s × 49 = 17.15s > 17s ⇒ 上限只是钳位，不改任何可观测数字。 |

---

## 12. 下一批建议

1. **景燃·荧惑本体召唤去重**：「重击造成伤害时召唤魑魅魍魉（每次重击仅 1 次）」需要「按技能去重」原语，与灯灯 `append` 同族但方向相反（去重 vs 追加），建议单独一批设计。
2. **琳奈 C3 预调色门**（流光 ≥120 每秒 +1 层）：会动数字，需逐行归因 + baseline 重锁，优先级高。
3. **灯灯剩余两项**：「红灯聚光期间回复的【光能】增加」无原文数值（保持不猜，等实测）；强化·前扑/后撤的替换门若要做硬门，须先定 W-01 例外。
4. **UI 资源流转表纳入 stack**（上表 #2）：一次改 `resourceStateSource.js` 收益覆盖全部层数资源，但需按 UI 契约变更单独评审。
5. **C 号分配**：本轮已用至 **C766**。下批若多 lane 并行，建议派单时直接预留号段（如 A: C767–C776 / B: C777–C786），避免再靠集成改号。
