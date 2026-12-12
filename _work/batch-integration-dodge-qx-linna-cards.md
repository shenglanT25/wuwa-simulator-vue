# 批量集成报告 · dodgeSuccess + 千咲公式 + 琳奈溢彩 + 三张/四张鉴别卡（`batch-integration-dodge-qx-linna-cards`）

> 派单：数字助理 2026-12-12 22:15（「把以下已完成 lane 按顺序合入，最后只做一次全量九闸、一次 build、一次 8787 交付」）。
> 主库：`C:\002START\鸣潮伤害模拟器2`（唯一写者）。依据：`AGENTS.md`、`_memory/MEMORY.md`、`_memory/WORKLOG.md`、
> `机制交流/113-新测试编写规范.md`、`机制交流/118-协作与交付规则-v2.1.md`、来源报告 6 份（见 §1 表）。
> 所有命令均在主库根目录实跑；每条读数都给了来源行。

---

## 0. 结论先行

| 项 | 结果 |
|---|---|
| 起点 | 主库 HEAD **`10a0b076`**（`feat(res): 穗穗两条形态能量改倍率公式 + 绯雪 s11 自动 163.54/4.7306`）；工作区除 4 个长期未跟踪项外干净 |
| 合入 | **7 个来源提交 → 7 个主库提交**，全部零丢失（逐个 `cherry-pick -x`，保留来源主题与 `cherry picked from` 行） |
| C 号 | 新增 **C832 / C833 / C834 / C835 / C836**（5 条）；**三批卡不新增 C 号**（只把 C745 的轴数 426→430、C744 的资源数 414→416 跟着重算） |
| 资源 | 准入 **412 → 416（+4）**：秧秧·玄翎 `dodgeWin`、丹瑾 `djDodge`（stack 容器）、千咲 `sawUntil`、千咲 `qxMxBan` |
| 规则 | `DATA_STATES` 角色块 rules **852 → 860（+8）**：穗穗 +2 / 秧秧·玄翎 +2 / 丹瑾 +1 / 千咲 +3 |
| 测试 | `test-engine` **823 → 828 项**（+C832…C836）｜`ui-v2` **482/482**｜`domtest` 9/9 |
| 基线 | 基准卡 **1255 → 1259 张**（+4 张输出轴卡）；输出轴 **426 → 430**；轴卡 **430 → 434**；`baseline-run` **1259/1259**，权威/未核漂移 **0** |
| 指纹 | **4253 行 / 差异 0**（对 R5-readers 旧档与新档都是 0）⇒ 本批对 56 个指纹角色**零行为变化** |
| 数字 | **本批唯一有意变更 = 丹瑾两张成对卡**（绯光门从「轴行手填」改真事件 ⇒ 两臂各补一条 `s1` 行），按 113 逐行归因重锁（`relock=verified`，`oldValues` 2 文件） |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（skipLedger 1：`test-engine@sandbox` 需受限子会话；**跳过 ≠ 通过**） |
| dist | **4,310,607 B** ／ SHA-256 `61a5513d63c40afb3ea29a3748c15d22eb1a03eab970404a78047a4bcc846317` ／ SW `61a5513d63c4` |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **200 / 4,310,607 B / 同一 SHA / byteEqual=true** |
| 推送 | **未推送**（按派单） |

---

## 1. 起点与提交映射（来源哈希 → 主库哈希）

| # | 来源仓库（lane） | 来源提交 | 落地主库提交 | 文件数 | 内容 |
|---|---|---|---|---|---|
| ① | `C:\002START\ww-parallel\lane-event-dodge-success`（分支 `parallel/event-dodge-success`，基 `f29e4198`） | **`6c38fdeb`** | **`afe60ada`** | 12 | 通用「成功闪避」派生前置事件 `dodgeSuccess`（引擎五件 + `ACTION_PRE_EVENTS` 登记表 + 99 条标记）+ 穗穗两条 `on:"dodgeSuccess"` 规则 ⇒ **C830→C832** |
| ② | 同 lane（分支 `parallel/dodge-consumers`，基 `6c38fdeb`） | **`f757540e`** | **`c37cfee8`** | 18 | 前两名消费者：秧秧·玄翎「成功闪避消耗 50 流响」+ 丹瑾绯光改真事件 ⇒ **C831/C832→C833/C834**；丹瑾两卡重锁 |
| ③ | `C:\002START\ww-parallel\lane-dmg-r5-form-c`（分支 `parallel/qx-energy-formula`，基 `10a0b076`） | **`98c9db5d`** | **`848ce45a`** | 11 | 千咲【锯环残响】生成/消耗倍率公式 +【电锯热力】6 秒窗 + 掠行禁秒 ⇒ **C832→C835** |
| ④ | `C:\002START\ww-parallel\lane-dmg-r5-scatter-a`（分支 `parallel/linna-energy-formula`，基 `10a0b076`） | **`a05f5fb0`** | **`02d4ad6f`** | 6 | 琳奈【溢彩】命中回复 = 技能 Lv10 总倍率 / 8.8、删 `linYcHit` ⇒ **C832→C836** |
| ⑤ | `C:\002START\ww-parallel\lane-dmg-r4-windows`（分支 `parallel/dmg-r4-shouan-card`，基 `f29e4198`） | **`243fc2c6`** | **`506a5618`** | 7 | 守岸人坍缩核演化输出轴卡 `rotation/守岸人@c0.tshEvo`（轴 426→427） |
| ⑥ | `C:\002START\ww-parallel\lane-dmg-r5-scatter-a`（分支 `parallel/dmg-r5-reader-cards`，基 `f29e4198`） | **`b3d347db`** | **`7f5e43fb`** | 13 | 陆·赫斯 `xwXfer` / 卡提希娅 `fzDeep` 两张读者鉴别卡 + `hgV` 透传三处（427→429） |
| ⑦ | `C:\002START\ww-parallel\lane-dmg-r5-form-c`（分支 `parallel/dmg-r5-guanzhu-card`，基 `f29e4198`） | **`961755b3`** | **`dd7eaee5`** | 9 | 秧秧·玄翎 C2【贯珠】输出轴卡 `rotation/秧秧·玄翎@c3.guanzhu`（429→430） |
| 收尾 | — | — | 本报告 + WORKLOG + 指纹新档 + 1 处注释校正（见 §8） | — | 文档提交 |

**取对象方式（沙箱限制的替代路径）**：`git fetch <本地路径>` 在本机受限令牌子进程里起不来
（`sh.exe: couldn't create signal pipe, Win32 error 5` ⇒ `Could not read from remote repository`），
改用 **bundle 搬运**：`git -C <lane> bundle create <主库 .jxai\tmp\bundle\*.bundle> ^f29e4198 <分支…>` →
主库 `git bundle unbundle` ⇒ 7 个提交对象全部到位（`cat-file -t` 全为 commit），再逐个 `cherry-pick -x`。

---

## 2. 冲突与解法（逐文件）

> 冲突总数 **18 处**：`test-engine.mjs` 6、`data/机制-状态.js` 1、`resource-model-adapter.mjs` 1、
> `resource-model-runtime-verify.mjs` 1、`resource-model-admission.json` 5、`ui-v2/build/resourceModelPackagesData.js` 5、
> `ui-v2/tests/resourceModelRuntime.test.js` 2、`baseline/manifest.json` 3、`baseline/report/manual-checklist.md` 3、
> `_memory/WORKLOG.md` 3。生成件（admission / 内联包 / manifest / manual-checklist）一律**取主库后从合并后数据重算**。

### 2.1 `data/机制-状态.js`（1 处，①）

| 冲突 | 解法 |
|---|---|
| 穗穗块的注释 + `res.syx/ffx` | 主库（`suisui-energy-formula`：`gen:"known"`、`mainMult / 3.579`、`/ 0.94`）**保留**；来源（dodgeSuccess）只贡献两条 `on:"dodgeSuccess"` 规则 + 「已接真」改口。落地后 `res.syx/ffx` 的 note 由「待通用事件接入」改成「★ 走通用 `dodgeSuccess` 事件，见下方两条规则」；轴级字段注释同步 |

其余批次 `data/` **全部自动合并**，逐块深比对（`vm` 载入三份文件、按角色块 `JSON.stringify` 比对）：

| 批次 | 与来源的差异块 | 与合入前主库的差异块 | 结论 |
|---|---|---|---|
| ② | `绯雪`、`穗穗` | `秧秧·玄翎`、`丹瑾` | 只并入本批两块，未回退主库新口径 |
| ③ | `秧秧·玄翎`、`丹瑾`、`穗穗` | `千咲` | 同上 |
| ④ | （琳奈块全等） | `琳奈` | 同上 |

### 2.2 `_scripts/test-engine.mjs`（6 处）

| 处 | 冲突 | 解法 |
|---|---|---|
| ① | 断言块重号：来源 C830（dodgeSuccess）与主库 C830（穗穗公式）撞车 | 来源块整体顺延 **C832**，变量 `c830/n830/o830/html830/schemaSrc830/…` 同步改 `832`（单遍替换，块内无独立数字 830 被误改）；**断言体一字未改** |
| ② | 主库 C830 的 s1 期望被新事件污染（s1 = 闪避反击 ⇒ 同时命中又 emit） | C830 对 s1 期望补 **+35**（`GEN_EXTRA = { s1: 35 }`，公式坏或事件坏都会红）；C832 的探针用**生产口径**把公式臂压 0（`AxisIn.set('ssSyxHit',0)/('ssFfxHit',0)`，`axisProvided` 为真即覆盖），读数隔离成事件贡献 **35 / 102** |
| ③ | 来源 C831/C832（dodge 消费者）与主库 C831/C832 撞车 | 顺延 **C833/C834**；C832 块先改号后与 C833/C834 顺序保持（`let c831→c833`、`S831→S833`…） |
| ④ | C416 轴级键表（4 次冲突） | 每批**并集**：+`yyDodgeWin`/`djDodgeWin`（②）；−`qxSawHit`/`qxSawUse`（③，删输入）；−`linYcHit`（④）。全程保留主库已删的 `fxHyHit` **不复活** |
| ⑤ | C743/C744 资源计数 | 414（dodge）→ **416**（qx）；`pilotsOk/kindsOk/n743` 与注释链同步 |
| ⑥ | C745 轴数 + 注释链（⑤⑥⑦ 各一次） | 426→427（守岸人）→429（两张读者卡）→**430**（贯珠卡）；`sum.rotations`/`defOff.rotations`/`add("C745"…)` 名称与「434 张轴卡 − 4」同步 |

### 2.3 其余

| 文件 | 解法 |
|---|---|
| `_scripts/resource-model-adapter.mjs`（①） | 两侧都从 11927 起算行号：主库 +30（`AxisIn.provided`）、来源 +81（`Mech.actionEvents` 调用点）⇒ 证据行号 **11957 → 12038**（实测 `const _consumeArm = function` 在 `鸣潮伤害模拟器.html` **12038 行**），两段注释都保留 |
| `_scripts/resource-model-runtime-verify.mjs`（③） | `ADMISSION_POLICY` 取 **416/416/0**，两侧构成注释都保留；夹带修正一处来源笔误（`--relock=pending` → `verified`，与 manifest 实际一致） |
| `_scripts/resource-model-runtime-selftest.mjs`（③） | `expectedSupported` / `restored-subset` 兜底 412→**416**；首屏构成式重写成「411→412（r5-form-followup）→414（dodge-consumers）→416（qx）」 |
| `_scripts/resource-model-admission.json`（①③④） | 取主库后 `--admission --write`：**416 / 416 / 0**，sha256 `eef07b5db0fecbd324eaf1180c70d42ac365f0bb1baf2f28e605a8aa17a3dabb`（338,271 B） |
| `ui-v2/build/resourceModelPackagesData.js`（①③④） | 取主库后 `node ui-v2/build/resourceModelPackages.js --write`：**984,712 B**，60 包 / **416 资源** |
| `ui-v2/tests/resourceModelRuntime.test.js`（③⑥） | 计数断言全部取 **416**（`fp.packages/pilots/admitted/adm.total/adm.supported`），来源侧 412 口径不回流；⑥ 的 `412` 段整体让位主库 |
| `_scripts/baseline/manifest.json` + `report/manual-checklist.md`（⑤⑥⑦） | 取主库后 `baseline-gen --chars=<该卡角色>` 重生成：轴卡 430→431→433→**434**、基准卡 1255→1256→1258→**1259** |
| `_memory/WORKLOG.md`（③⑦） | 并集：来源 lane 行保留；⑦ 的历史压缩段取主库（来源基 `f29e4198` 更旧） |

---

## 3. C 号与判据（新增 5 条，全部带反向自证）

| 号 | 名称 | 关键读数（`test-engine` 明细行） |
|---|---|---|
| **C832** | 通用成功闪避事件 `dodgeSuccess` | 类型 7 轴行 + 1 自动；登记表 `["闪避反击>dodgeSuccess>dodgeCounter"]`；99 条标记（名称命中 98、偏差 0）；② a01 emit=0；③ s1 emit=1 且 `ORD[0]={"tag":"emit","hitsBefore":0}`；④ 3 段注入 hit 调用 4、emit=1；⑤ 形态 0 ⇒ syx **35**、形态 1 ⇒ ffx **102**；⑥ 丹瑾 rules=0、摘穗穗规则 `cum` 逐位同；⑦ 摘标记 emit=0 / 还原 35、逐字节还原 ✓ |
| **C833** | 秧秧·玄翎成功闪避消耗 50 流响 | 窗口 `res.dodgeWin` + 两条规则（`set:"t + (axisVal('yyDodgeWin'))"`、`take:"min(50, res.流响)"`）；② 窗内两次 100→50→0、emit=2；③ 默认 0/窗外/非白名单 均 100；④ 第三次仍 emit=3 且不为负（W-01）；⑤ 反向摘消耗/摘开窗必红；⑥ 丹瑾 s1 不扣秧秧 |
| **C834** | 丹瑾绯光改真 `dodgeSuccess` | `stack.djDodge`（`max 1` / `dur:"axisVal('djDodgeWin')"` / `decay:"refresh"`）、`dj_pass_gz.resGate:{djDodge,min:1}`、术语「闪避反击」已废弃；② 窗内 e11 2517.504 vs 2270.69、e12 2331.095 vs 2102.556；③ 默认 0 / 窗外 / 无闪避均不带，零伤；④ 旧手填失效（cum 3616.4667…）；⑤ 刷新（两发 s1 ⇒ e11 仍带）；⑥ 反向必红 |
| **C835** | 千咲锯环残响公式 + 电锯热力 6 秒窗 + 掠行 | 生成 `÷8.3`（a01 4.026506 / a02 11.5）、`÷5.8`（13 条）；消耗 `÷0.67`（e21 102.895522 ⇒ 只扣现有 100）、`÷1.8`（8 条）；③ oncePerAction；④ W-01 伤害逐位同；⑤ 模式进入 1 / until 7 / 超时 0；⑥ 热力回满 100（until 9）、超时那击不续命；⑦ 掠行 50/75/0、按秒 ban 内 0；⑧ 反向 4 处必红；⑨ 逐字节还原 ✓ |
| **C836** | 琳奈溢彩命中回复 = 总倍率/8.8 | 六动作 `a01 9.794318｜a02 17.860227｜a03 14.019318｜s01 27.269318｜空01 16.323863｜e01 31.6625`；③ 变 1 +100 不动、110+e01 ⇒ 夹 120；④ a02×3 / e01×4 只一次；⑤ 反向（摘 gain / 除数改 4.4 / 摘 oncePerAction）必红；⑥ 填已删除的 `linYcHit` 无效 |

---

## 4. 资源 / 规则 / 输入 / 容器（逐角色）

| 角色 | rules | 新增资源（kind） | 说明 |
|---|---|---|---|
| 穗穗 | 19 → **21** | — | 两条 `on:"dodgeSuccess"`（`ssForm` 0/1 ⇒ syx +35 / ffx +102）；**主库「命中回复 = 总倍率/3.579、/0.94」一字未改** |
| 秧秧·玄翎 | 28 → **30** | `res.dodgeWin`（window） | 开窗（z01/z11/e01/e11/e12 + 轴级 `yyDodgeWin`，默认 0 = 不开窗）+ 消耗 50（`min(50,现有)`，W-01 不吞事件） |
| 丹瑾 | 7 → **8** | `stack.djDodge`（stack） | 事件开窗/刷新；`dj_pass_gz` 的门 `needFlag+cond` → `resGate`；`DATA_COND_TERMS.闪避反击` 标 `_deprecated` |
| 千咲 | 26 → **29** | `res.sawUntil`、`res.qxMxBan` | 生成/消耗公式（18 条读数见 C835）+ 6 秒窗（超时先退再结算）+ 掠行禁秒 |
| 琳奈 | 26（不变） | — | 溢彩 `gen unknown → known`（公式 = `mainMult / 8.8`、`oncePerAction`）；`linYcHit` **删除** |

合计：角色块 rules **852 → 860（+8）**；角色块 `res` 键 **382 → 385（+3）**；`stack` 容器 **40 → 41（+1）**；
轴级输入 **77 → 76**（+2 dodge 窗口、−2 qx 手填、−1 linYc）；技能表 **1354 条不变**；`DATA_BUFFS` **无增删**（`dj_pass_gz` 就地改门）。

> 准入 **412 → 416（+4）** = 3 个 `res` 键 + 1 个 stack 容器（`丹瑾.djDodge` 以资源身份进模型）。

---

## 5. 数字归因（113 §3/§7）

| 证据 | 读数 | 归因 |
|---|---|---|
| `baseline-run` | **1259/1259 通过**；权威(verified) 漂移 **0**、未核(pending) 漂移 **0**、exempt 1；闸0 ✓；闸1b 三方交叉 ✓；闸1c verified 144（人工 4 + 历史升格 140） | 118 张既有卡逐位不动（新增 4 张 pending 鉴别卡自证） |
| 指纹（对 `fp-archive-dmg-r5-readers.json`） | **4253 行 / 差异 0** | 56 个指纹角色零行为变化（本批改动落在 `s1`/`dodgeSuccess`/窗口资源上，指纹轴不含这些行） |
| 指纹（对**本批新档**） | 差异 0 | 新档 `_scripts/fingerprint/archive/fp-archive-batch-integration.json`（tag `batch-integration`）随批入库 |
| 丹瑾两张成对卡 | `djGzOn` cum **34,684 → 44,736**；`djGzOff` **34,128 → 44,181**；两卡 `axisIn` 只差 `djDodgeWin` 3 / 0 | **本批唯一有意变更**：门从「轴行手填 `闪避反击=1`」改真事件 ⇒ 两臂各补一条 `s1`（闪避反击）行（多一条技能伤害）；旧 +20% 由事件窗承担。差 55,132/… 见来源 `_work\dodge-consumers.md` §3.1 |
| 重锁留痕 | `manifest.relock.history` 内 `mode:"verified"`、`oldValues` **2 文件**（`djGzOn` 6 处 / `djGzOff` 4 处：`expect.cum`、`rows[*].t`、`hits[*].dmg`、`buffIds`）、`reason` 原文、`history` 10 条 | 按任务要求**原样保留**；顶层 `relock` 是后续三次 `baseline-gen` 的「pending/无差异」标记（生成器既有语义，`oldValues` 0），逐条见 §8-④ |

---

## 6. 最终读数（逐条命令 + 末行）

| 命令 | 读数 |
|---|---|
| `node _scripts/test-engine.mjs` | **全部通过（828 项）**（起点 823，+C832…C836） |
| `node _scripts/baseline-run.mjs` | **1259/1259 通过**｜权威漂移 0｜未核漂移 0｜exempt 1｜闸0 ✓｜闸1b ✓｜闸1c 144/棘轮 140 |
| `node _scripts/schema-check.mjs` | **结构契约通过** H=0｜W 72（S3 71 / S4 1）——与起点同数 |
| `node _scripts/resource-model-runtime-verify.mjs` | 轴 **430**｜与 legacy 逐位一致 430｜**差异 0**｜准入 supported **416/416** |
| `… --default-vs-explicit-off` | 轴 430｜差异 **0**｜默认臂 `compiled=1/effective=1`｜关闭臂 `1/0` |
| `… --admission --check` | **CHECK PASS** resources=416 supported=416 blocked=0，sha256 `eef07b5d…a17a3dabb` |
| `node _scripts/resource-model-runtime-selftest.mjs` | `classes=7 passed=7 failed=0 axes=**268**`｜七项改坏必红｜包与结果逐字节还原 |
| `cd ui-v2 && npm test` | **tests 482 / pass 482 / fail 0**（duration 33.4 s） |
| `node _scripts/migrate-fingerprint.mjs` | 命中 **4253 行**｜差异 **0 行**（新档落盘，tag `batch-integration`） |
| `node _scripts/agent-text-lint.mjs --root . --json --strict-path-refs` | 见 §8（收尾后复跑；正文改动前唯一红是 `ACTIVE-SIZE`，已按限额压缩） |
| `node _scripts/doc-code-drift-check.mjs --json` | 文档 **11** 份｜违规 **0** |
| `node _scripts/check-paths.mjs` | 扫描 **352** 个代码文件｜违规 **0** 处｜PASS |
| `git -c core.whitespace=cr-at-eol diff --check` | exit 0（无输出） |

**九闸（`--final --metrics --tag batch-integration --vs-archive _scripts\fingerprint\archive\fp-archive-batch-integration.json --json`）**

```
═══ verify-all · batch-integration · 2026-12-12 23:04:22 ═══
[PASS] fingerprint          4253 行 / 差异 0 / exit 0
[PASS] vs-archive           差异 0 / exit 0
[PASS] baseline-run         1259/1259 / exit 0｜闸0 ✓｜闸2 19/19
[PASS] test-engine          828 项 / exit 0
[SKIP] test-engine@sandbox  需独立受限令牌子会话（跳过≠通过）
[PASS] schema-check         H=0｜W 72（S3 71 / S4 1）/ exit 0
[PASS] audit-duplicates     ⑥=0 ｜ ⑦=0 / exit 0
[PASS] audit-role-branches  真分支 0 处 / exit 0
[PASS] phase-fields         踩点 0 条 / PASS / exit 0
[PASS] domtest              9/9 支 / 失败 0 / exit 0
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 176.1s
```

明细：`_work\verify\batch-integration\`（含 `summary.json` / `metrics.json`）。**未跑受限档**（`test-engine@sandbox` 固定 SKIP），按项目口径**跳过 ≠ 通过**，如实登记。

---

## 7. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2; npm run build`（vite v6.4.6，**229 modules**，singlefile 内联） |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` **4,310,607 B**（4,310.61 kB / gzip 857.22 kB） |
| SHA-256 | `61a5513d63c40afb3ea29a3748c15d22eb1a03eab970404a78047a4bcc846317` |
| SW | `CACHE_VERSION = '61a5513d63c4'`（构建期跟随 dist SHA 前 12 位） |
| 8787 本机 | `http://127.0.0.1:8787/` → **200 / 4,310,607 B / 同 SHA / byteEqual=true** |
| 8787 局域网 | `http://10.114.48.130:8787/` → **200 / 4,310,607 B / 同 SHA / byteEqual=true** |
| 服务 | PID **15220** `node server/serve.mjs --port 8787`（监听 `0.0.0.0:8787`，每次请求读文件 ⇒ 构建后即返回新字节，无需重启） |
| 差量成分 | `git diff --stat 10a0b076..HEAD -- ui-v2/src ui-v2/public ui-v2/index.html ui-v2/vite.config.js` = **空**（进 dist 的手写 UI 源零改动）；dist 增量只来自 `data/`（+403 行）与内联包（`resourceModelPackagesData.js` 972,966 → 984,712 B） |

**UI 汇报（按 Wu 口径：入口 / 输入项 / 输出处）**

- **入口**：右栏「轴」面板 → 行编辑器的**轴级输入**区（`DATA_AXIS_FIELDS._axis.fields` 驱动）。
  - **新增 2 项输入**：`yyDodgeWin`（秧秧·玄翎·成功闪避可触发窗口，秒，0–30，默认 **0 = 窗不开**）、
    `djDodgeWin`（丹瑾·绯光窗口，秒，0–30，默认 **0**）。填了秒数后：该角色施放闪避反击（`s1` 等带标记技能）当拍
    先扣/开窗，随后的 `e11/e12`（丹瑾）或任意命中（秧秧·玄翎的消耗规则）读到窗 ⇒ 行详情里的**资源流转**列会显示
    `流响 -50` / `绯光门 = 1`，伤害行末列（丹瑾 `e11/e12`）出现 +20% 增伤区。
  - **删除 3 项输入**：`qxSawHit`、`qxSawUse`（千咲改公式）、`linYcHit`（琳奈改公式）——面板不再出现这三行，
    旧存档里残留的键**无读者**（填了也不改变任何读数）。
- **无新增可见资源条**：`dodgeWin`/`sawUntil`/`qxMxBan` 为窗口/闸门类，`djDodge` 为 stack 容器，均不进资源条；
  读数在**机制状态诊断行**（窗是否开、剩余秒）与**行详情·资源流转**。
- **无新增页面/路由**（本批前端手写源零改动）。

---

## 8. 工作树、提交与收尾

**提交（显式路径，禁 `git add -A`，不推送）**

```
afe60ada  feat(parallel/event-dodge-success): 通用「成功闪避」派生前置事件 dodgeSuccess + 穗穗两条成功闪避规则   (12 文件)
c37cfee8  parallel/dodge-consumers：通用 dodgeSuccess 的前两名消费者（秧秧·玄翎消耗流响 / 丹瑾绯光改真事件）  (18 文件)
848ce45a  feat(res): 千咲【锯环残响】生成/消耗公式 + 【电锯热力】6 秒窗 + 掠行禁秒                            (11 文件)
02d4ad6f  feat(res): 琳奈【溢彩】命中回复 = 技能 Lv10 总倍率 / 8.8，删除 linYcHit 轴级输入                     ( 6 文件)
506a5618  test(baseline): 守岸人坍缩核演化输出轴卡 rotation/守岸人@c0.tshEvo                                    ( 7 文件)
7f5e43fb  test(baseline): R5 读者鉴别卡——陆·赫斯【集谐·干涉转移】/ 卡提希娅【神权之意×显化 风蚀加深】          (13 文件)
dd7eaee5  test(baseline): 新增 C2【贯珠】输出轴卡——实际触发 337.98% 追加段                                     ( 9 文件)
──────── 收尾提交（本报告 + WORKLOG + 指纹新档 + 1 处注释校正）──────────────────────────────────
_work/batch-integration-dodge-qx-linna-cards.md      （`_work/` 在 .gitignore 内 ⇒ `git add -f` 显式路径）
_memory/WORKLOG.md
_scripts/fingerprint/archive/fp-archive-batch-integration.json   （新档）
data/增益-BUFFS.js                                   （注释校正：丹瑾绯光的窗从「res.djDodgeUntil 现算」改成实装口径
                                                      「stack.djDodge + dur 表达式 + decay refresh + resGate 读活层数」）
```

**留在工作区未提交（按派单）**：`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；`ui-v2/dist/` 在 `.gitignore` 内。

**收尾核验**：收尾提交后复跑九闸（见 §6 表下方读数一致）与 8787 双地址（§7）。

---

## 9. 未完成 / 待裁（如实登记）

| # | 项 | 现状 |
|---|---|---|
| 1 | `test-engine@sandbox`（受限子会话档） | 固定 **SKIP**（skipLedger 1）：需独立受限令牌子会话；**跳过 ≠ 通过**。本批的 `dist`/`8787`/`baseline`/`fingerprint` 四条独立证据不受影响 |
| 2 | 4 张新鉴别卡的 `verified` | 全部 **pending**（`baseline-gen` 只能产 pending；升格须走 `baseline-verify.mjs --card=… --by=… --ref=…` 人工登记） |
| 3 | 陆·赫斯 C5 臂 | 只体现为读数（`finalMult 1.024`、cum 428,664），**没有独立 @c5 卡**（来源 §6-① 待裁：`chains:[6]→[5,6]` 一句话即可，轴数会变 431） |
| 4 | `dodgeSuccess` 无轴行事件 | 用户不能手写 `event:"dodgeSuccess"` 行（schema 判红、UI 行类型表只 7 类）——按来源设计如此；要「手动标记一次成功闪避」需另开口径 |
| 5 | 琳奈「光学取样」阶段门 / e01 长按退巡游 / 风蚀间隔 −50% / 【集谐·干涉】上限 / 丹瑾绯光后半（生命值·彤华翻倍） | 均**未建模**（缺事件源或数值来源），沿用来源待裁清单：`_work/linna-energy-formula.md` §6、`_work/dmg-r5-reader-cards.md` §6、`_work/dodge-consumers.md` §6 |
| 6 | 千咲【电锯热力】自然衰减 | 未建（衰减速率原文未给；当前按 Wu 21:24 的 6 秒退出替代口径），`_work/qx-energy-formula.md` §9-A |
| 7 | `_scripts/_inline.js` | 未重生成（来源声明：旧摘录、无运行读者；dodge 批 +111 行偏移留给下次 chore） |
| 8 | WORKLOG 归档压力 | 本批后 `_memory/WORKLOG.md` 已按 ACTIVE-SIZE 限额压缩（把 3 条已完成 lane 行并入「历史 lane」指针），详见 §8 与 lint 复跑读数 |
| 9 | 推送 | **未推送**（按派单） |

---

## 10. 补记（收尾提交后追加）

| 项 | 值 |
|---|---|
| 收尾提交 | **`06c0ae46`**　`docs(batch-integration-dodge-qx-linna-cards): 批量集成验收报告、WORKLOG 登记与指纹新档`（4 文件 +116,600/−10；含 `fp-archive-batch-integration.json` 新档与 `data/增益-BUFFS.js` 注释校正） |
| 实现末提交 | **`dd7eaee5`**（第 7/7 批）；整批 `10a0b076` → `dd7eaee5` → `06c0ae46` |
| 终态九闸（轮次 2，收尾提交后 23:10:33，153.5 s） | 9 项：**9 通过 / 0 失败 / 0 跳过｜skipLedger 1**（fingerprint 4253 行差异 0｜vs-archive 差异 0｜baseline 1259/1259｜test-engine 828｜schema H=0/W=72｜audit ⑥0/⑦0｜role-branches 真分支 0｜phase-fields 踩点 0｜domtest 9/9）——与轮次 1（23:04:22，176.1 s）逐行一致 |
| 8787 二次核验（终态） | `127.0.0.1:8787` 与 `10.114.48.130:8787` 均 **200 / 4,310,607 B / SHA `61a5513d…6317` / byteEqual=true**；SW `61a5513d63c4`（与首建逐位相同） |
| docs 闸（终态） | `agent-text-lint` **PASS** errors=0 warnings=0 failedChecks=0（passedChecks 29；WORKLOG **30,092 B < 30,720 B**）｜`doc-code-drift` 11 份 / 0 违规｜`check-paths` 352 文件 / 0 违规｜`diff --check` exit 0 |
| 工作树 | `git status --short` 仅 `_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` 四项长期未跟踪；`ui-v2/dist/` 未提交 |
