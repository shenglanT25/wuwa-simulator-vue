# 三角色机制修复批（爱弥斯 / 莫宁 / 琳奈）· 2026-12-15

> 目标：修复只读核对中确认的 P0/P1 机制缺口（原文依据：`_scripts\_appfeng-cache\1210.json` 爱弥斯、`1209.json` 莫宁、`1509.json` 琳奈）。
> 范围：数据 + 引擎 + 断言 + 受影响基线与指纹重录；不改用户存档、不提交、不构建 dist。

## 1. 已落地修复

### 莫宁
| 项 | 修复 | 落点 |
|---|---|---|
| 无原文常驻全队攻击 +10% | 删除 `mo_echo_atk`（1209.json 无出处；旧 `dur:999+skill:"任意"` 被 t=0 预加载全队） | `data\增益-BUFFS.js` |
| `e11` 分布式阵列治疗缺失 | 补 `heal:{flat:427, defPct:1.134}`（原文 Lv10 `427+113.40%防御`，unit=防御）；实测可触发宙算仪轨暴伤与星构寻辉攻击窗 | `data\角色-技能.js` 莫宁 e11 |
| C5 震谐响应倍率 +160% 不作用于自动响应 | `harmResp` 增 `multSkill:"e21"`；`TL.harmStep` 新增通用「响应技能的 `zone:"mult"` + `onlySkills` 匹配响应技能码」倍率读取 | `data\角色-面板.js`、`鸣潮伤害模拟器.html` |
| 强谐振场防御 +20% 无落点 | 读取 `r11` 时开 `mo_strong_def`（`defPct 0.20`, 25s, 全队）；新增 `res.moFieldUntil` 谐振场窗口：变1/z11/r01 开窗、`r11` 仅在已有谐振场时展开强谐振场并关窗（哨兵 -1） | `data\机制-状态.js` |
| 强谐振场治疗只有 1 跳 | `r11.heal` 补 `per:3, ticks:8`（继承谐振场每 3 秒 1 跳 × 8 跳，倍率 ×1.4 已含） | `data\角色-技能.js` 莫宁 r11 |
| C3 分布式阵列 +100 相对动能未接 | 新增 pre 规则：`chainMin:3, when:{skill:"e11"}, icd:25, gain.xiang:+100` | `data\机制-状态.js` |

### 琳奈
| 项 | 修复 | 落点 |
|---|---|---|
| 延奏 / C2「下一位登场」buff 未随切人结束 | `lin_outro_deep`、`lin_outro_lib`、`lin_c2_next` 补 `offOnLeave:"afterEnter"`（原文「若切换至其他角色则该效果提前结束」） | `data\增益-BUFFS.js` |

### 爱弥斯
| 项 | 修复 | 落点 |
|---|---|---|
| C4 触发面只有 `变01` | `ams_c4_elem` 改为 `skills:["变01","变11","r01","r11","e01","e11"]`（原文 6 个技能） | `data\增益-BUFFS.js` |
| clqz p5 缺热熔 +20% 半条 | 在 `clqz_p5c` 同一规则补 `clqz_p5e`（`zone:"elem", elemType:"热熔", value:0.20`, 8s, `thisHit:true`） | `data\机制-状态.js` |
| 延1 震谐升级臂不认 `offsetMode` | 升级规则改为 `phase:"after"` + `when:{appliedReal:["震谐·偏移"]}`（真实落到目标状态才算）；琳奈 a51 等 `offsetMode` 附加现在能升到 20% | `data\机制-状态.js` |

### 跨角色
| 项 | 修复 | 落点 |
|---|---|---|
| 集谐·干涉最终伤害 / `hbAdd` 不吃作战中 `zone:"harm"` buff | `Engine.Damage.hit` 的 `_hbOf(c)` 在静态 `ECHO_CONFIG.harmBoost` 基础上累加 `activeBuffs` 中受益于 `c` 的 `zone:"harm"` 条目（含角色专属门 + `onlySkills`） | `鸣潮伤害模拟器.html` |

## 2. 断言、基线与生成件

- `_scripts\test-engine.mjs`
  - 新增 **C852**（莫宁 删 `mo_echo_atk` / e11 治疗 / C5 响应倍率，含摘除→红→还原）、**C853**（强谐振场防御与存在门 / r11 8 跳 / C3 相对动能，含反向）、**C854**（琳奈三 buff `offOnLeave` 切人提前结束，含摘除反向）、**C855**（爱弥斯 C4 六技能 / `clqz_p5e` / 延1 升级，各含反向）、**C856**（集谐最终伤害读取 `zone:harm` 增幅，含改区反向）。
  - 改口：**C153**（r11 治疗按 8 跳，首跳 t+3 → 隐世窗 `start=4`、今汐命中挪到 4.5s 窗内）、**C469**（删除 `mo_echo_atk` 后莫宁拆账常数 `1787.674 → 1703.296`，恒等式不变：解挡 3818.160 − 换行 2114.864）。
  - C743/C744 资源包条数断言 `418 → 419`（新增 `莫宁.moFieldUntil`）。
- `_scripts\resource-model-adapter.mjs`：`ENGINE_OPEN_BRIDGES` 的 `_consumeArm` 证据行 `12110 → 12143`（+33 行，`_hbOf` + 响应倍率接线）。
- `ui-v2\build\resourceModelPackagesData.js`：`node ui-v2/build/resourceModelPackages.js --write` 重生成（`--check` PASS，992,989 B）。
- `ui-v2\tests\resourceModelRuntime.test.js`：资源条数断言 `418 → 419`（21/21 PASS）。
- `_scripts\resource-model-runtime-verify.mjs`：`ADMISSION_POLICY` `418 → 419`（莫宁 `moFieldUntil`）；`--admission --write` 重写 `_scripts\resource-model-admission.json`，`--admission --check` PASS（419/419、sha256 `13ff2189…5caa`）。
- 基准卡（`node _scripts\baseline-gen.mjs --chars=爱弥斯,莫宁 --relock=pending --reason=...`）：爱弥斯/莫宁受影响 pending 卡重锁 27 张；`baseline-run` 对这批 **0 漂移**（权威 verified 0 漂移）。
- 指纹 fixture `_scripts\fingerprint\evcov-pre.json`：8 段受影响旧轴按新值重录（爱弥斯@6；莫宁@0/@2/@6；达妮娅 集谐@0/@1/@3/@6），`rebaselined` 仍 115 条、同键替换；C672/C678 PASS。

## 3. 验证读数

| 检查 | 结果 |
|---|---|
| 定向 test-engine（C34…C767 + C340/C489/C493/C494/C524/C645/C657/C699 等 63 项 + 新 5 项） | 全 PASS |
| 全量 `test-engine` | 843→848 项；失败 13 项，**全部为莉莉集成遗留的 60→61 角色/1354→1372 技能等旧计数/旧基准断言**（C2/C215/C216/C219/C224/C301/C305/C379/C387/C452/C696/C700/C832），无本批新增失败 |
| `schema-check` | 通过（H=0） |
| `check-paths` | 390 文件 / 违规 0 |
| 资源模型编译 `resource-model-compile --no-write --json` | 9 项闸全过（errors/violations/blocksB1c/windows.partial/reconcile/validate/引擎证据/编译错误 = 0） |
| `resourceModelRuntime.test.js` | 21/21 PASS |
| `baseline-run` | 1258/1259；唯一未核漂移 `rotation/锁暝@c0.jzWin` **为本批前既有（lily 同奏改动，未触碰锁暝/心）**；本批涉及卡片 0 漂移 |
| C672 / C678 指纹 | PASS（234 段漂移 0、重录 115 段逐位一致） |

## 4. 仍未纳入本批（如实登记）

- 爱弥斯：同步率上限 200 与「变奏 +40 / r21 +30 / 二段蓄力 +200」口径（资源账/门槛，不改直伤，且 C1 辉芒未建模）；C2 震谐侧「追加伤害倍率 +20%×5 层」（与 J-95 裁定/待裁 #7 相关）；C5 二维电子幽灵 utility 登记；默认声骸 `方案-配装.js` 仍 `bbfs`（官方推荐/基线卡 `clqz`）。
- 莫宁：固有【有界】/视域/C4 治疗+30%/C6 非战斗回能/谐振场抗打断 utility 未登记；默认声骸 `yinshi`（官方推荐 `xgxhz`）。
- 琳奈：专武溢彩荧辉第三条按 `weaponLy` 满层常驻（通用近似）；颜料/光学迷彩/e01 长按退巡游未建模；默认声骸 `yongzhu`（官方推荐 `ygyczy`）。
- 既有未决漂移：`rotation/锁暝@c0.jzWin`（lily 改动前既有，未在本批范围）。
