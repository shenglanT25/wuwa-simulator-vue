# dmg-g5-readers-integration · G5 剩余 A 类读者批集成验收

> 日期：2026-12-12（派单 11:33，数字助理）
>
> 主库：`C:\002START\鸣潮伤害模拟器2`　主库起点：`00960e70`（`docs(dmg-res-g3-integration)`）
>
> 来源克隆：`C:\002START\ww-parallel\lane-dmg-g5-readers`（分支 `parallel/dmg-g5-readers`，起点 `668063a3`）
>
> 来源提交：`f08d10a7`（实现，24 文件 +2791/−1958）／`e546a54b`（报告补记）
>
> 派单口径：按序 cherry-pick、冲突停止；G5 `C780/C781/C782/C783/C784` 顺延 **C787/C788/C789/C790/C791**；
> `data/机制-状态.js` 按角色块合并；`resourceModelPackagesData.js`/admission/runtime verify/selftest 从合并后数据重算；
> 新增菲比 C6 卡；露西/尤诺数字按来源归因重锁并保留 `oldValues`/`reason`；指纹合并 G5 readers 改动与主库现有 post-G6 档、
> 生成新档（旧档保留）；WORKLOG 保留主库历史；指定检查＋九闸＋build＋8787 双地址字节核验；只提交必要文件、禁 `git add -A`、不推送。

---

## 1. 结论先行

| 项 | 结果 |
|---|---|
| 提交映射 | `00960e70`（主库起点）→ `f08d10a7` = **`22f68be6`**（80 文件，+2208/−582）、`e546a54b` = **`7c509b29`**（1 文件，+2/−1）、末笔 `6c61072c`（最终重生成：60 卡戳记＋`manifest.relock` 留痕） |
| 冲突 | **25 处带标记冲突 + 9 个生成件整文件冲突**，全部落在生成件/计数面：`test-engine.mjs` 13、`ui-v2/tests/resourceModelRuntime.test.js` 8、`resource-model-runtime-selftest.mjs` 3、`resource-model-runtime-verify.mjs` 1，以及 `manifest.json`／`manual-checklist.md`／`evcov-pre.json`／`resource-model-admission.json`／`resourceModelPackagesData.js`／`_memory/WORKLOG.md`／3 张角色卡（重算或取主库）。**数据层与引擎语义层零冲突**（`data/机制-状态.js`、`data/增益-BUFFS.js` 自动合并成功） |
| C 号 | G5 的 `C780–C784` 与主库 `C780`（炽霞）、`C781/C782`（清宵）、`C783–C786`（组3）撞号 ⇒ 顺延 **C787–C791**（断言体一字未改，只改号与变量名） |
| 五条读者 | 露西【算法压缩】65% 衍射/8s（状态位＋两条退出路径）· 露帕【赛点沸腾】12s 窗 · 心【疾霆】「至多 16 层」硬顶（数据 0 变化，只补断言）· 尤诺【月相流转】15s＋弦月/新月两态（C1/C3 从静态条目改真窗）· 菲比 C6【额外星辉】新增输出轴卡 |
| 新增资源 | **7 条**：露西 `algoOn`/`algoStart`/`algoBuffUntil`/`algoGrace`、露帕 `spUntil`、尤诺 `moonUntil`/`moonForm` |
| 新增规则 | `data/机制-状态.js` +18 条（露西 7 / 露帕 3 / 尤诺 8）；`data/增益-BUFFS.js` 删 2 条静态条目（`ch__1_atk_15`／`ch__3_deep_16`） |
| 新卡 | `rotation/菲比@c6.c6extra`（链 6，5 行轴 / 6 命中，cum **285,558.136**） |
| 资源模型 | 56 包 / **327 资源** / 准入 **327 supported / 0 blocked**（sha256 `9ae4ae3514da5dd96f6e93723f322b373a453b83c0094e7e018f1f604609332f`）；内联包 **767,857 B**（`--write` 后 `--check` PASS） |
| 核心读数 | test-engine **783**（+5）｜baseline **1255/1255**｜ui-v2 **462/462**｜runtime **426 轴 0 差异 / 327 准入**｜默认=显式关闭 **426/0**｜selftest **7/7/265**｜schema **H=0/W=72**｜phase-fields **713 条 0 踩点**｜lint **0/0**｜文档 **11/0**｜路径 **350/0** |
| 九闸 | **9 通过 / 0 失败 / 0 跳过**（`skipLedger 1` = 按派单「无需受限档」未跑 `test-engine@sandbox`，跳过 ≠ 通过），耗时 118.6 s |
| 构建 | 226 modules / exit 0；`dist/index.html` **3,958,402 B**（组3 档 3,932,141，**+26,261 B**） |
| dist SHA-256 | `3d070d9ac7dc1c26f066e39bf81bafbc855fb0c5e8a05287c1f3ab71d02b7a6c` |
| SW 版本 | `3d070d9ac7dc`（= dist sha256 前 12 位，`dist/sw.js` 的 `CACHE_VERSION`） |
| 8787 | `http://127.0.0.1:8787/` 与 `http://10.114.48.130:8787/` 均 **HTTP 200 / 3,958,402 B / SHA-256 同 dist / 逐字节相等** |
| 推送 | **未推送** |

### 1.1 数字变动与差额（同一份最终生产件）

| 指标 | 主库起点 `00960e70` | 合入后 | 差额 | 原因 |
|---|---:|---:|---:|---|
| `test-engine` 项数 | 778 | **783** | **+5** | 来源新增 C787–C791 五条断言（断言体一字未改，只改号） |
| `baseline-run` 卡 | 1254/1254 | **1255/1255** | **+1** | 菲比 C6 新卡 `rotation/菲比@c6.c6extra`；其余 1254 张逐位不变（漂移 0、闸0 ✓、闸2 19/19） |
| `ui-v2` 测试 | 462/462 | **462/462** | 0 | 只改 `resourceModelRuntime.test.js` 的计数口径（320→327、注释链补 g5-readers 行） |
| runtime 轴 / 准入 | 425 / 320 | **426 / 327** | **+1 / +7** | 1 张新轴卡 + 7 条新资源全部 supported |
| 角色包 | 56 | **56** | 0 | 露西/露帕/尤诺原本都已出包 |
| 内联包 | 748,814 B | **767,857 B** | **+19,043 B** | = 来源 lane 自身增量（713,876 → 732,919）逐字节相同 |
| 准入冻结件 sha256 | `7c5def11…` | **`9ae4ae35…`** | 哈希变 | 合并后 `source.data`/`source.engine` bytes+sha 随合并树变化，计数 327/327/0 |
| phase-fields rules | 695 | **713** | **+18** | 露西 7 / 露帕 3 / 尤诺 8 |
| 静态 BUFFS 条数 | 527 | **525** | **−2** | `ch__1_atk_15`（尤诺 C1 手填条件）／`ch__3_deep_16`（C3 常驻）删除 |
| 指纹 `rebaselined` | 104 | **108** | **+4** | 露西 @0/@1/@3/@6 四条新键；尤诺 @6 为同键替换（fpTo/cum 更新） |
| `dist/index.html` | 3,932,141 B | **3,958,402 B** | **+26,261 B** | 内联包 +19,043 B（数据面）+ UI 侧随合并树重打 |

---

## 2. 提交映射与工作区

| 来源 | 主库 | 内容 |
|---|---|---|
| — | `00960e70` | 主库起点（`dmg-res-g3-integration` 收尾） |
| `f08d10a7` | **`22f68be6`** | `feat(dmg-g5-readers)`：五条读者接真＋菲比 C6 新卡＋C787–C791＋包/准入/指纹重算（80 文件） |
| `e546a54b` | **`7c509b29`** | `docs(dmg-g5-readers)`：报告补记（1 文件） |
| — | **`6c61072c`** | `chore(baseline)`：合并后最终一次重生成 —— 60 卡戳记刷新、`manifest.relock.oldValues` 记 露西 5 卡、人工抽查清单 |
| — | 末笔 docs | 本报告 + `_memory/WORKLOG.md` 集成登记（`_work/` 用 `git add -f`） |

- 拉取方式：主库 `git fetch C:\002START\ww-parallel\lane-dmg-g5-readers parallel/dmg-g5-readers`（lane 为独立 `.git`），再按序 cherry-pick；fetch 只把提交对象带进主库对象库，不推不改来源分支。
- 起点 `git status --short`：4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`）；tracked 全干净。

### 2.1 冲突与处理口径

| 文件 | 冲突形态 | 处理 | 结果 |
|---|---|---|---|
| `_scripts/test-engine.mjs` | 13 处：C317 条件项计数（主库已因炽霞 19→18）、C672/C678 `rebaselined` 计数（104 vs 98）、C711 死术语清单、C743/C744 包与资源计数、C745 轴数注释、C337 尤诺规则数、尾部断言块（主库 C780–C786 vs 来源 C780–C784） | 计数按合并后实测：C317 **17**、C672/C678 **108**、C711 死术语并入 `月相流转`、C743/C744 **56 包 / 327 资源**、C745 **426 轴**；尾部**保留主库 C780–C786，来源四块整块后置并顺延 C787–C791** | 783 项全过；C316/C317/C672/C678/C711/C743/C744/C745 全绿 |
| `ui-v2/tests/resourceModelRuntime.test.js` | 8 处：包/资源/准入计数注释与断言（320 vs 316）、以及主库遗留的两处旧注释（"57 角色 / 318 条"、"55 包全覆盖"） | 取并集后按合并后数据改 **56 包 / 327 资源 / 327 准入**，并顺手把主库两处过期注释改对（只改注释，不改断言） | 462/462 |
| `_scripts/resource-model-runtime-selftest.mjs` | 3 处：默认 `expectedSupported`（320 vs 316）与两侧兜底值 | 改 **327**，注释按批次链并集 | selftest 7/7/265 |
| `_scripts/resource-model-runtime-verify.mjs` | 1 处：`ADMISSION_POLICY`（320 vs 316） | 取主库注释 + 追加 g5-readers 行 ⇒ **327** | `--admission --check` PASS |
| `_scripts/resource-model-admission.json` | 整文件（`source.data`/`source.engine` 两侧不同） | 取主库侧后 `node _scripts/resource-model-runtime-verify.mjs --admission --write` 按合并后数据重冻结 | 327/327/0、`9ae4ae35…` |
| `ui-v2/build/resourceModelPackagesData.js` | 整文件（生成件） | `node ui-v2/build/resourceModelPackages.js --write` 重生成（`changed=true bytes=767857`），随后 `--check` PASS | 与现编投影逐字节一致 |
| `_scripts/baseline/manifest.json`／`report/manual-checklist.md`／`cards/{尤诺,菲比,露西}.json` | 整文件（生成件） | 取主库侧，再 `node _scripts/baseline-gen.mjs --relock=pending --reason=…` 按合并后数据重生成 | 430 轴卡、`relock.oldValues` 记 尤诺 panel（54 处）+ 露西 5 卡（各 4 处） |
| `_scripts/fingerprint/evcov-pre.json` | 整文件（fixture） | 取主库 104 段，按合并后实测补 露西 4 段、更新 尤诺 @6 段（`rebaselined` 108） | C672/C678 全绿 |
| `_memory/WORKLOG.md` | 内容冲突（来源基于 `668063a3` 的列版本） | 取主库历史 + 本批集成/来源 lane 两行 + 摘要 + 按 ACTIVE-SIZE 把 4 条更早摘要压成归档指针 | lint 0/0 |

- 自动合并成功且逐块核对：`data/机制-状态.js`（来源 +293/−? 全部落在 露西/露帕/心/尤诺 四块 + 条件术语表；主库 组3 的 凌阳/守岸人/折枝/散华 块与 组6 的 清宵/炽霞 块逐字未动）与 `data/增益-BUFFS.js`（只删尤诺两条静态条目）。CRLF 保持：**13,836 CRLF / 0 bare-LF / 1,274,520 B**。
- 语义等价自证：`git diff 22f68be6 -- data/机制-状态.js` 对来源提交只剩主库侧新增（组3/组6 块）；`--write` 重算内联包与来源 lane 的增量逐字节相同（+19,043 B）；`--admission --write` 后 `--check` PASS。

---

## 3. 五条读者与入口（合并后逐条）

| # | 角色 | 机制 | 声明（合并后实测） | 读者 / 门 | 断言 |
|---:|---|---|---|---|---|
| 1 | 露西 | 【算法压缩】65% 衍射/8s | `algoOn`（flag，init false）／`algoStart`／`algoBuffUntil`／`algoGrace`（时刻类，init −1） | **A 类**增伤区：`lx_algo_elem`（zone elem / 衍射 / 0.65 / forChr 露西），窗 = `[algoStart, algoBuffUntil]`；退出 r01/r11（同时 `buff.off`）、z31 后 8s 宽限（指定技能刷新）、重复死锁不给 SQL 不刷窗 | **C787** |
| 2 | 露帕 | 【赛点沸腾】12s | `spUntil`（init −1） | **C 类**窗 + 常攻【狼焰】获取 ×6（⑧ 原值 + ⑧b `*5` 两条规则，互不重叠）；e31 开 / e22 失去 | **C788** |
| 3 | 心 | 【疾霆】至其层数上限 / 至多 16 | 数据 0 变化（`target.add:16` 原样） | 硬顶由 `effectMaxStacks` 夹取 + 「触发时必为 0 层」⇒ 上限抬到 20 也只补 16；不溢出【电磁爆发】 | **C789**（四档 10/13/16/20） |
| 4 | 尤诺 | 【月相流转】15s＋弦月/新月 | `moonUntil`（init −1）／`moonForm`（0 弦月 / 1 新月） | 进入 r11/r01/r41、C6 e4 再入新月、e1/e2 切换；**C1** `yn_moon_atk`（atk 0.40）、**C3** `yn_moon_deep`（deep 0.65，onlySkills 与旧静态条目逐字同源）；术语「月相流转」`_deprecated` | **C790** |
| 5 | 菲比 | C6【额外星辉】 | 卡 `rotation/菲比@c6.c6extra`（5 行 / 6 命中） | e11 进告解 → e01 召唤镜之环（C6 派生 z21 一行）→ r1 → z21 本体 → 延1；派生段吃 `beforeHit` 的 `add`（C3 +249% / 启示 +12%） | **C791** |

- **W-01（技能已进轴即按释放结算）**：露帕 e31/e22 有「资源满 vs 显式 0 伤害逐位同」的显式成对臂（C788）；露西（C787 退出/宽限后仍结算）、心（C789 上限 20 仍照打）、尤诺（C790 窗外 e1 不变、月弓在窗外照打）、菲比（C791 摘 append 只少一行、结算不塌）各有「门不成立也不吞技能」的反向组。
- **未知量不猜**：露西指定技能映射（靶定线程 a01~a04 / 协议突破 e01/e02/e11 / 过时幻觉 变1 / 数据崩解 c01+谐1）、露帕 `lpHitFlame`、尤诺 `ynLxHit`/`ynLxUse` 都保持轴级输入默认 0；心「上限变化再补」与尤诺「场景交互退出」登记未接（见 §10）。

---

## 4. 资源模型 / 准入 / runtime

| 项 | 组3 合入后（起点） | 本批 | 差 |
|---|---:|---:|---:|
| 角色包 | 56 | **56** | 0 |
| 资源条目 | 320 | **327** | **+7**（露西 4 / 露帕 1 / 尤诺 2） |
| 准入 supported | 320/320/0 | **327/327/0** | +7；冻结 sha256 `7c5def11…` → **`9ae4ae35…`** |
| 内联包 | 748,814 B | **767,857 B** | **+19,043 B** |
| 模型实体（compile） | windows 60 / rules 695 | **windows 64 / rules 713** | +4 窗（algoBuffUntil / algoGrace / spUntil / moonUntil）/ +18 规则 |
| runtime 轴 | 425 | **426** | +1（菲比 c6extra 卡） |
| 默认臂 = 显式关闭臂 | 425/0 | **426/0** | +1 轴 |

`resource-model-compile --no-write`：角色包 61（角色 57，N/A 1；通用 4，面外 3）／resources **334**（含通用/面外口径）／blocksB1c 0／errors 0／reconcile ok。
> 露帕【狼焰】的 `gen:"unknown"` 仍成立：赛点沸腾的「×6」拆成**独立规则**（⑧b），主规则的 `axisVal('lpHitFlame')` 仍单独成值 —— 否则 `GEN_UNKNOWN_WITHOUT_UNKNOWN_SOURCE` 判红（来源 lane 第一版踩过，本批沿用拆分）。

---

## 5. 数字归因（逐行，保留 oldValues / reason）

`manifest.relock.mode = pending`（机器生成一律 pending），`reason`：

> dmg-g5-readers 集成（2026-12-12）：露西【算法压缩】65% 衍射/8s 真窗（退出 r01/r11 同时撤 lx_algo_elem ⇒ z41@8 回基）· 尤诺【月相流转】15s 窗 + 弦月/新月（C1/C3 从静态条目改真窗：panel a11/a13/r31 链 3~6 行不再常驻吃 65%、@c6 窗内补 C1 攻击 +40%）· 菲比 C6【额外星辉】新增输出轴卡 rotation/菲比.c6extra@c6

`oldValues` = **6 张卡**：`panel/尤诺`（54 处，含 2 条 comp 的区间与账本）、`rotation/露西@c0`、`@c1`、`@c3`、`@c6`、`@c0.smLazy`（各 4 处）。

### 5.1 露西（5 张 rotation，各 1 行）

| 卡 | 行 | 旧 cum | 新 cum | Δ | 变化行 |
|---|---|---:|---:|---:|---|
| @c0 | hits[10] r01 | 450,106.934 | **470,263.463** | +20,156.529 | 93,898.417 → **114,054.946**（+`lx_algo_elem`） |
| @c1 | hits[10] r01 | 450,744.870 | **470,901.400** | +20,156.530 | 同上 |
| @c3 | hits[11] r01 | 801,260.758 | **841,125.396** | +39,864.638 | 185,707.885 → **225,572.523** |
| @c6 | hits[11] r01 | 1,574,518.079 | **1,654,247.355** | +79,729.276 | 395,947.855 → **475,677.132** |
| smLazy@c0 | hits[10] r01 | 423,865.517 | **444,022.046** | +20,156.529 | 83,044.901 → **103,201.430** |

- 为什么只有 r01：引擎口径「`pre` 写的 buff 只对**后续命中**生效」⇒ e21@5 进入后 z31@6 本击不吃、r01@7 吃；r01 的 after 退出并 `buff.off` ⇒ z41@8 起回基（这一条是来源 lane 的实施中修正：只清窗不清 buff 会让 z41@8 多吃一拍，实测 472,055.280 vs 470,263.463）。
- 逐行和 = 整轴差（每卡只有 1 行变化），无乘区交织。

### 5.2 尤诺（panel 卡 3 张 case + 2 条 comp）

| case | 链 | 旧 | 新 | Δ |
|---|---:|---:|---:|---:|
| a11 | 3 / 4 | 13,517.037 | **8,192.144** | −5,324.893 |
| a11 | 5 / 6 | 14,925.062 | **9,045.492** | −5,879.570 |
| a13 | 3 / 4 | 35,705.502 | **21,639.698** | −14,065.804 |
| a13 | 5 / 6 | 39,424.825 | **23,893.833** | −15,530.992 |
| r31 | 3 / 4 | 46,989.475 | **28,478.470** | −18,511.005 |
| r31 | 5 / 6 | 51,884.212 | **31,444.977** | −20,439.235 |

- 机制：旧 `ch__3_deep_16`（dur:999 **常驻**）在链 ≥3 时对 a11/a13/r31 常驻 +65%；新 `yn_moon_deep` 要求 `t <= moonUntil`，单技能卡没有进入事件 ⇒ 不再吃。原文 C3 的前提就是「**处于月相流转状态时**」⇒ 这是**按原文修正**，不是回退。账本：旧行带 `ch__3_deep_16`，新行不带。
- `rotation/尤诺`（@c0）**0 变化**（0 链无 C1/C3）。
- 2 条 comp 区间按原文推导重定（旧口径作废）：`comp/尤诺/a11/afterSelf-pledge` `[1.10,1.14]` → **[1.19,1.21]**（5 层 ×4% = +20% ⇒ 1.20；对照轴改用 `变1` 开祝颂，不再开月相窗，回到单变量）；`comp/尤诺/r31/afterSelf-pledge` `[1.15,1.18]` → **[1.235,1.255]**（1.20 × 护盾因子 1.03838 = 1.2461）。

### 5.3 指纹（`_scripts/fingerprint/evcov-pre.json`）

| 项 | 值 |
|---|---|
| `rebaselined` | 104 → **108**（露西 @0/@1/@3/@6 四条新键；尤诺 @6 同键替换） |
| 各段 fpFrom → fpTo | 露西 @0 `bbbaf3c5`→`006f20f1`／@1 `4dfe6916`→`a2e6839a`／@3 `99a611d5`→`e3ddbb17`／@6 `e3928304`→`918de46e`；尤诺 @6 `c93e4fb1`→`39c27b6f`（`fpTo` 由 `e3d82f48` 替换） |
| cum | 露西 155,585.075→**173,467.831**／155,908.838→**173,791.594**／252,618.326→**286,090.929**／492,585.208→**558,707.104**；尤诺 @6 220,822.612→**233,074.237** |
| rows | 17 / 17 / 18 / 18 / 20（全不变） |
| 其余 229 段 | **严格相等**（C672/C678 全绿） |
| 新档 | `_scripts/fingerprint/archive/fp-archive-dmg-g5-readers-integration.json`（4,253 行 / 60 角色 / 236 段轴，旧档全部保留） |
| 对旧档（`fp-archive-dmg-g6-readers-integration.json`） | **23 行差异 / 28 条硬失败**，全在 露西 @0/@1/@3/@6（各 3~4 行 + CUM_DIFF）与 尤诺 @6（9 行 + CUM_DIFF）——即本批的 5 段，无第三处 |
| 尤诺 @6 归因 | C6 的 e4@1.5「再次进入新月」⇒ 窗 1.5~16.5 内的 a12@2.7 / a13@3.3 / a11@3.9 / a11@4.5 / r01@15 吃 C1 攻击 +40%（旧实现靠手填 cond、官方轴没勾 ⇒ 旧值少这 40%）；t=31.6 与 t=44 两行**退出窗后不再吃** C3 的 65% |

---

## 6. 指定检查（全部在合并后最终件实跑）

| # | 命令 | exit | 末行 / 关键读数 |
|---:|---|---:|---|
| 1 | `node _scripts/test-engine.mjs` | 0 | **全部通过（783 项）**；C787–C791 全 PASS；C316 17 条条件门、C317 17 个条件项、C672/C678 108 段、C743 56 包/327 资源、C745 426 轴 |
| 2 | `node _scripts/baseline-run.mjs` | 0 | **1255/1255**（权威 0 / 未核 0 / exempt 1）；闸0 ✓（60 角色卡 / 430 轴卡 / 输出轴 426 / 预设 4）；闸1b 三方逐字相等；闸1c verified 144 张；闸2 **19/19** |
| 3 | `node _scripts/schema-check.mjs` | 0 | **S0~S5 H=0**；**W=72**（S3 71 / S4 1，与起点同）；`DATA_STATES` **58**；BUFFS 525 |
| 4 | `node _scripts/resource-model-runtime-verify.mjs` | 0 | 轴 **426** ｜与 legacy 逐位一致 426 ｜差异 **0** ｜准入 **327/327** |
| 5 | `… --default-vs-explicit-off` | 0 | 426 / 426 / 差异 **0**；默认臂 `compiled=1/effective=1`、关闭臂 `compiled=1/effective=0` |
| 6 | `… --admission --check` | 0 | **CHECK PASS**；resources=327、supported=327、blocked=0、sha256 `9ae4ae35…` |
| 7 | `node _scripts/resource-model-runtime-selftest.mjs` | 0 | **classes=7 passed=7 failed=0 axes=265**；七项改坏必红、包与结果逐字节还原 |
| 8 | `cd ui-v2 && npm test` | 0 | **tests 462 / pass 462 / fail 0 / skipped 0** |
| 9 | `node _scripts/agent-text-lint.mjs --json --strict-path-refs` | 0 | ok=true / errors **0** / warnings **0** |
| 10 | `node _scripts/doc-code-drift-check.mjs --json` | 0 | documents **11** / violations **0** |
| 11 | `node _scripts/check-paths.mjs --json` | 0 | filesScanned **350** / violations **0** |
| 12 | `git -c core.whitespace=cr-at-eol diff --check` | 0 | 无输出（`data/机制-状态.js` 仍 CRLF，未改行尾；113 §8） |
| 13 | `node _scripts/baseline-gen.mjs --relock=pending --reason=…` | 0 | 430 轴 / 295 单技能 / 181 对比 / 288 注入；`relock.oldValues` 6 张卡 |
| 14 | `node _scripts/resource-model-compile.mjs --no-write` | 0 | 角色包 61（角色 57，N/A 1）／resources 334／windows 64／blocksB1c 0／errors 0 |

### 6.1 C787–C791 关键判据（末行节选）

| 断言 | 关键读数 |
|---|---|
| **C787 露西算法压缩** | 进入 e21 `{on:true,start:1,until:9}`、死锁本击不吃；65% 账本 `value 0.65`，r01 伤害 ×**2.665**；边界 t=9 吃 / t=9.001 不吃；重复死锁 `{sql:0,until:9}`（不给 SQL、不刷窗）；退出① r01 后 `{on:false,until:-1}`、重进 `{on:true,until:12}`；退出清账 z41 不带 65%；宽限 11s 退出 / 9s 刷新后 17.5s 退出 / 9s 仍开；反向四组（摘进入/摘 buff/摘状态清/摘 buff off）+ 逐字节还原 ✓ |
| **C788 露帕赛点沸腾** | e31 开 13、e22 失去 −1、14s 仍开 13；常攻狼焰 ×6：窗外 7 / 窗内 42 / 12.5s 42 / 12.6s 7；W-01 e31/e22 逐位同；反向三组 + 逐字节还原 ✓ |
| **C789 心疾霆** | 上限 10 ⇒ 10 层、13 ⇒ 13、16 ⇒ 16、**20 ⇒ 16（硬顶）**；四档【电磁爆发】0 层；反向摘 `target` ⇒ 0 + 逐字节还原 ✓ |
| **C790 尤诺月相** | 静态条目剩 0 条、术语 `_deprecated`；进入 r11/r01/r41 = `[16,0]`（变1 −1）；e1→新月、e2→弦月、窗外 e1 不变；C1 窗内✓/窗外✗/链0✗/本击不吃；C3 窗内✓/链2✗/窗外✗；C6 e4 `[16,1]`、链5 −1；反向三组 + 逐字节还原 ✓ |
| **C791 菲比 C6 卡** | 卡 `rotation/菲比@c6.c6extra` 链 6／轴 5 行／命中 6；e01 之后派生 z21@1.2；replay cum **285,558.136** = 卡值；反向 A 摘 append ⇒ 5 行（还原逐位同）；反向 B 摘 C3 `add` ⇒ 派生行 **64,600.058 < 110,690.071**（还原逐位同） |

---

## 7. 九闸

```powershell
node _scripts\verify-all.mjs --final --metrics --tag dmg-g5-readers-integration `
  --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json --json
```

| 闸 | 结果 |
|---|---|
| fingerprint | PASS｜4253 行 / 差异 0 / exit 0 |
| vs-archive | PASS｜差异 0 / exit 0（指定本批新档；对旧档的 23 行/28 硬失败见 §5.3） |
| baseline-run | PASS｜1255/1255 / exit 0｜闸0 ✓｜闸2 19/19 |
| test-engine | PASS｜783 项 / exit 0 |
| test-engine@sandbox | **SKIP**（按派单「无需受限档」，`skipLedger 1`，跳过 ≠ 通过） |
| schema-check | PASS｜H=0｜W 72（S3 71 / S4 1） |
| audit-duplicates | PASS｜⑥=0 ｜ ⑦=0 |
| audit-role-branches | PASS｜真分支 0 处 |
| phase-fields | PASS｜踩点 0 条（713 条 rules，含通用块 14） |
| domtest | PASS｜9/9 支 / 失败 0 |

**9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 118.6 s**；明细 `_work\verify\dmg-g5-readers-integration\*.log`（含 `summary.json`、`metrics.json`）。

---

## 8. 构建与 8787

| 项 | 值 |
|---|---|
| 构建 | `cd ui-v2 && npm run build` → **226 modules / exit 0**（vite 6.4.6 + singlefile，1.85 s） |
| `ui-v2/dist/index.html` | **3,958,402 B** |
| SHA-256 | `3d070d9ac7dc1c26f066e39bf81bafbc855fb0c5e8a05287c1f3ab71d02b7a6c` |
| SW `CACHE_VERSION` | `3d070d9ac7dc`（`dist/sw.js`，= sha256 前 12 位） |
| 8787 地址 1 | `http://127.0.0.1:8787/` → **200**，3,958,402 B，sha256 同 dist，**逐字节相等** |
| 8787 地址 2 | `http://10.114.48.130:8787/` → **200**，同字节 / 同哈希 |
| 服务进程 | `node server/serve.mjs --port 8787`（PID 15220）读 `ui-v2/dist/index.html`，构建后即时生效，未重启 |

- `dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md` **均未入库**（与既有批次一致）。

---

## 9. 覆盖面与鉴别力（113 §7）

| 层 | 守什么 | 看不见什么 |
|---|---|---|
| **C787**（露西算法压缩） | 声明形状、进入 after 档、8 秒窗边界（9 / 9.001）、重复死锁不刷窗、两条退出路径、退出清账、宽限与指定技能刷新、W-01、四组反向 + 逐字节还原 | 「谐度破坏·数据崩解」的 code 映射（技能库拆 谐1/c01，本批按字面两个都算） |
| **C788**（露帕赛点沸腾） | 12 秒窗边界（12.5 / 12.6）、e31 开/e22 失去、常攻获取 ×6 拆分、W-01、三组反向 | 「无法施放围猎/凶噬」的可得性（W-01 不建吞技能门） |
| **C789**（心疾霆） | 四档上限的硬顶、不溢出爆发、摘 `target` 反向 | 「疾霆持续期间上限增加再补」（缺 effCap 差分事件源） |
| **C790**（尤诺月相） | 三处进入、e1/e2 切换、C1/C3 链门与窗门、C6 再入、静态条目清零与术语废弃、三组反向 | 「场景交互/长按跳跃退出」（轴内无此事件）、每点灵性→倍率换算（原文未给） |
| **C791**（菲比 C6 卡） | 新卡 id/链/行数/命中数、派生行的 `beforeHit` 乘区、摘 append 与摘 add 两组反向 | 「攻击提升 10%/20 秒」与 `fei_c6_atk` 静态条目（旧账，未在本卡单列） |
| **1255 张基准卡** | 露西 5 张 r01 行 +65%、尤诺 panel 三 case 链 3~6 行 −C3、菲比新卡派生行；其余逐位不变 | 赛点沸腾/疾霆在基线上不产生伤害行（只由断言守） |
| **指纹 108 段 / 4,253 行** | 露西 4 段与尤诺 @6 的逐行账本与累计；其余 229 段严格相等 | 菲比 c6extra 是独立卡、不进默认轴指纹 |
| **runtime 426 轴双跑** | 7 条新资源与 legacy 逐位一致；默认=显式关闭 | 「资源该不该从满值起」是产品默认值（本批 7 条都没有满值） |
| **domtest 9/9 支** | UI 侧生产件行为 | 单点数值差（由 baseline/指纹守） |

改坏实测（来源 lane 完成、合并后由常驻断言复验）：摘 ⑬ 进入 ⇒ r01 掉回 10,133.317（C787 红）；摘 ⑭ 65% buff ⇒ 账本无 `lx_algo_elem`（红）；摘 ⑮ 状态清 ⇒ `algoOn` 仍 true（红）；摘 ⑮ `buff.off` ⇒ z41 仍带 65%（红）；摘 e31 开窗 ⇒ 狼焰 7（C788 红）；摘 ⑧b ×5 ⇒ 7（红）；摘 `target` ⇒ 电磁 0（C789 红）；摘 ⑭ 月相进入 ⇒ `moonUntil` −1（C790 红）；摘 C1/C3 buff ⇒ 账本无 `yn_moon_*`（红）；摘 菲比 append ⇒ 5 行（C791 红）；摘 C3 `add` ⇒ 派生行 64,600.058（红）。全部还原后逐字节复绿。

---

## 10. 工作树与提交

- 提交前 `git status --short`：待提交 2 项（本报告 + `_memory/WORKLOG.md`）+ 4 项既有未跟踪（`_export/`、`ui-v2.zip`、`技能草稿/`、`机制交流/117…`）；tracked 无其他脏项。
- 显式路径提交（无 `git add -A`）：`_memory/WORKLOG.md`、`_work/dmg-g5-readers-integration.md`（`_work/` 在 `.gitignore` ⇒ `git add -f`）；实现与生成件已在 `22f68be6`／`6c61072c` 显式路径提交。
- 未提交：`ui-v2/dist/`、`ui-v2.zip`、`_export/`、`技能草稿/`、`机制交流/117-爱弥斯机制全覆盖描述.md`；**未推送**。
- 行尾/编码：`data/机制-状态.js` 保持 **CRLF**（13,836 CRLF / 0 bare-LF）；`data/增益-BUFFS.js`、`*.mjs`、`ui-v2` 源文件保持原 LF/BOM 习惯；`resource-model-admission.json`、内联包保持生成器单行格式。
- 60 张基准卡在 `6c61072c` 里只有 3 行戳记变化（`generatedAt`/`engine.git`），数字逐位未动 —— 因为 `manifest.files[].sha256` 与磁盘双向校验，卡文件必须与 `manifest` 同一次生成落盘。

---

## 11. 待裁 / 未接（登记，不猜）

| # | 项 | 现状 / 建议 |
|---:|---|---|
| 1 | 心「疾霆持续期间目标【电磁效应】**层数上限增加**则再次补至上限（至多 16）」 | 缺「上限变化」事件源（effCap 差分）＋目标离开范围移除疾霆缺距离输入；本批只守静态硬顶（C789 四档） |
| 2 | 露西「非正式握手」e11 后**每秒**持续获得【传输协议】 | 每秒量原文未给 ＋ 缺「在场/未处于压缩」状态位（延续 g5 登记） |
| 3 | 露西指定技能「谐度破坏·数据崩解」的 code 映射 | 技能库拆成 谐1（处决）/ c01（数据崩解），本批按字面**两个都算**；若实测只算其一，改 `when.skills` 一行 |
| 4 | 露帕「赛点沸腾期间无法施放围猎/凶噬」 | W-01 不建吞技能门；如要「可得性诊断」另立 `blocked` 资源（灯灯 C763 同款） |
| 5 | 尤诺「场景交互/探索工具/长按跳跃退出月相」 | 轴内无此事件；如需可加轴级开关（类似 `linCombat`） |
| 6 | 尤诺满月领域 25 秒（实现）vs skillInfo 30 秒 | 旧账未动（只影响 0.5 秒涨层的尾部 5 秒） |
| 7 | 露西「算法压缩」的多线程→双线程施放链 | 技能替换可得性，W-01 由玩家在轴里选技能表达；如要诊断同 #4 |
| 8 | 受限权限档复跑 | 本批按派单「无需受限档」未跑 `test-engine@sandbox`（`skipLedger 1`），需要时由 `workspace-write` 子会话只读复跑，项数应与 783 一致 |
| 9 | 下一批建议 | ①「塔模式/主库一致性」类小批：把 §10 的 `机制交流/117` 归档判定与 `_export/`、`ui-v2.zip` 清理口径拍死（本批未动）；②资源语义文案批：`_work/all-character-resource-mechanics-audit.md` 的 G3/G5 条目更正（狮魂/实论数据/灵韵/冰棱·冰棘·冰川/算法压缩/赛点沸腾/疾霆/月相）+ 112 号登记同步；③心「上限变化再补」＋露西「非正式握手」合成「事件源扩展」小批（两者都缺事件源，不碰乘区） |

---

## 12. 复现

```powershell
# 数据/引擎断言
node _scripts\test-engine.mjs

# 基准卡（本批 +1 张、6 卡重锁）
node _scripts\baseline-gen.mjs --relock=pending --reason="<见 §5>"
node _scripts\baseline-run.mjs

# 结构契约 / 近似项 / 轴级输入
node _scripts\schema-check.mjs
node _scripts\phase-fields.mjs

# 资源模型（生成件 → 准入 → 运行时）
node ui-v2\build\resourceModelPackages.js --write ; node ui-v2\build\resourceModelPackages.js --check
node _scripts\resource-model-runtime-verify.mjs --admission --write
node _scripts\resource-model-runtime-verify.mjs --admission --check
node _scripts\resource-model-runtime-verify.mjs
node _scripts\resource-model-runtime-verify.mjs --default-vs-explicit-off
node _scripts\resource-model-runtime-selftest.mjs

# 指纹（新档/旧档）
node _scripts\migrate-fingerprint.mjs --archive-out _scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json --archive-tag=dmg-g5-readers-integration
node _scripts\migrate-fingerprint.mjs --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g6-readers-integration.json

# UI
cd ui-v2 ; npm test ; npm run build

# 文档/路径
node _scripts\agent-text-lint.mjs --root . --json --strict-path-refs
node _scripts\agent-text-lint.mjs --selftest
node _scripts\doc-code-drift-check.mjs --json
node _scripts\check-paths.mjs --json

# 九闸
node _scripts\verify-all.mjs --final --metrics --tag dmg-g5-readers-integration --vs-archive _scripts\fingerprint\archive\fp-archive-dmg-g5-readers-integration.json --json
```
