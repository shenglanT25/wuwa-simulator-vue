# AGENTS.md — 鸣潮伤害模拟器

> **工作区（2026-11-08 起）**：`C:\002START\鸣朝伤害模拟器2`。
> 旧目录 `C:\001STAR\鸣朝伤害模拟器2` 已停用，**任何会话都不要再去读或写它**；
> 本目录内残留的旧路径引用只出现在 `_backup\`、`_tmp\`、`_work\` 的历史产物里，属历史记录，不改；
> `_scripts\` 的一次性历史脚本已于 2026-11-08 全部改成**按脚本位置自推导项目根**（不再写死盘符，
> `grep -r "001STAR" _scripts` 应为空）。新写脚本请照 `_scripts\回归探针.mjs` 的写法：ESM 用
> `path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')`，`_scripts\afyg\` 往上两级，CJS 用 `__dirname`。

## 工作区记忆（跨会话 · 本工作区生效）

> **每个会话开工第一件事：读 `_memory\MEMORY.md`。**
> 那里有：当前基线数字、数据权威优先级、已知例外、环境坑、变更日志。
> 有重大变更时：**先在 MEMORY.md 追加一条**，再动代码。
> **多个会话并行改本工作区** → 动手前读 `_memory\WORKLOG.md`，开工先认领，别撞车。

---

## 最新进度（2026-11-15 · v362）

| 阶段 | 状态 | 说明 |
|---|---|---|
| P0 测试脚手架 | OK | _scripts/test-engine.mjs，跑法：node _scripts/test-engine.mjs（**项数以最后一行「全部通过（N 项）」实测为准**，v362 是 183 项） |
| P1 引擎抽离 | OK | Engine.Damage / Engine.Harm / Engine.Buff |
| P2 数据契约 | OK | BUFFS 外置（**445 条**，生效条目/唯一 id；口径见 `_memory\MEMORY.md` 一.dj，旧写 460/323 均作废）、6 处数据修复、hits/concerto/unlock、双类型 8 条（`types` 数组）、属性过滤 58 条（v361） |
| P3a~P3d 时间轴 | OK | TL.preloadBuffs / triggerBuffs / dotStep / harmStep / applyEffects / record |
| P8 可视化 | OK | 伤害点带、过滤（直伤/协同/主C/副C）、点与色带联动、按号位分道 |
| P9 源数据写回 | OK | serve.py + POST /api/save，保存直接落盘并自动备份 |
| P10 收尾 | OK | computeHit 适配器已物理删除（grep=0）；60 角色 1343 条技能全部可算 |
| **B0 声明化** | OK v362 | `FEATURES.legacyRoleBranches` 接线 + `window.Mech` 解释器；清宵/炽霞 已声明化，**225 行命中 0 差异**（`_scripts/migrate-fingerprint.mjs`），基线不动 |

**基线（测试 C5）**：今折守 **1,205,425** ｜ 赞菲光 **2,334,779**（**v361：修属性过滤后重定**；旧 1,228,397 / 2,336,010 与更早的 1,293,924 / 2,429,079 均作废，逐条归因见 `_memory\MEMORY.md` 一.dn）

**当前两个方案**：今折守 / 赞菲光（帧轴实测）。

**跑法**
    node _scripts/test-engine.mjs        # 或 pwsh 起 node（项数以最后一行实测为准）
    node _scripts/migrate-fingerprint.mjs # 声明化等价指纹（legacy on/off 逐位比对，退出码 1=有差异）
    python serve.py                      # 再打开 http://127.0.0.1:8777/
    （file:// 直接打开也能用，只是保存会退回"下载文件"）

**v362 本轮改动（2026-11-15）—— B0 下半：声明化开关接线 + 清宵/炽霞 等价迁移（数字未动）**
- **开关**：`window.FEATURES.legacyRoleBranches`（缺省/未声明 = `true` = 旧内联分支；`false` = 走声明 + `window.Mech`）。
  当前只有 **清宵 / 炽霞** 是 `false`。**回退 = 改回 true（一行），旧代码一段没删**；声明缺失时自动回退（失败安全，C181 守）。
- **清宵**：`qingState/qingRes/QING_JE_TRIGGER` + `hit()` 4 块内联 + 阶段7 三块 → `data\机制-状态.js`（9 资源 / 7 条规则）。
  `_scripts\migrate-fingerprint.mjs` 实测：**5 条链 140 行命中，sid/dmg/mult/types/castTypes/buffs 差异 0 行**。
- **炽霞**：无状态机、无引擎分支 → 声明为空（正确结果）+ `chainRefs` 6 条契约（schema-check S2 + C179 守）；
  legacy on/off **85 行命中 0 差异**。
- **解释器** `window.Mech`：`initTeam/manual/pre/hitAdds/modSets/post/harm/audit`；新增原语 `target` 与事件 `on:"manual"`。
- 新增测试 **C178**（清宵逐位等价）/ **C179**（炽霞纯声明 + 契约）/ **C180**（开关语义与一键回退）/ **C181**（反向自证 + 失败安全）。
  实测 **183 项全绿**、**基线 1,205,425 / 2,334,779 一位没动**；`schema-check` H=0 / W=67；`audit-duplicates` ⑦ 仅 `qs_c6_heavy`。
- 文档：`机制交流\26-声明化迁移台账.md`（逐位证据 + §5 样板发现的问题清单）、`25` 号 §2.2 原语表按实测重写、
  `27-覆盖矩阵.md` 重新生成。备份 `_backup/v362-pre-mech-b0.html` / `v362-mech-b0.html` + `LATEST.html`。

**v361 本轮改动（2026-11-15）—— 修属性增伤的属性过滤失效（52 条逐条定性）**
- **根因**：引擎判「这条属性增伤该不该给本次命中」只读 `elemType`（`case "elem"`/`"elemdeep"`/`"res"` 三处），
  而数据里 `elemType` **0 条**：15 条把属性写在 `type`（elem 分支不读 `type`）、37 条属性只写在中文 `name` 里
  → 一律退化成「全属性增伤」，跨属性配队会多算且静默无提示。
- **修法（逐条定性，不批量替换）**：依据 `_scripts\_appfeng-cache` 的共鸣链/固有技能原文 ＋ `data\声骸-套装.js` 的 p2/p5，
  补 **58 条** `elemType`（elem 52 ＋ res 5 ＋ elemdeep 1）：50 条具体属性（衍射 16 / 气动 8 / 热熔 8 / 导电 6 / 湮灭 7 / 冷凝 5）、
  8 条原文确认「全属性」写 `"ALL"`（引擎按不过滤处理，数字零变化）；15 条 `type` 上的属性名清空。
- **待核原文 2 条**（**不改**，清单见 `机制交流\24-去双算与死引用审计.md` §3/§4.1）：`shou_edeep`（守岸人「衍射加深15%」，
  原文只有延奏「全伤害加深15%」）、`ls_c2_gndeep`（洛瑟菈「【霜渐效应】伤害加深80%」，应属 `effectdeep`）。
- **武器侧**：`wp:*:top:elem*` 的 `elemType` 是现成的（取自 `reso.elem` 的键，只有 `ALL` 与 `导电`），55 条 eff 全带 `k` → 无需改。
- **基线**：今折守 1,228,397 → **1,205,425**（−22,972＝折枝 7 行冷凝不再吃今汐「浮星祛暗5件套·衍射+30%」，该条带 `team:true`）；
  赞菲光 2,336,010 → **2,334,779**（−1,231＝漂泊者-衍射的**声骸技能 q 是热熔**，不再吃 3 条衍射增伤/减抗）。
- 新增测试 **C175**（属性过滤三区）/ **C176**（属性增伤必须写明 elemType，待核 2 例外）/ **C177**（15 条定性抽样）。
  `schema-check` 白名单 `ALLOW["elem:typeField"]` **清零**，S3 规则扩到 `res` 并新增「elemType 必须是 7 属性/ALL」硬错误；H=0 / W=67。
- 扫出未修的 5 条（登记在 24 号 §4）：`jin_set5`/`xmzs_p5b` 的「自身 vs 队伍」、`suo_outro_elem` 增伤/加深、`qing_4c_trig` 疑似双算、千咲 C2 缺湮灭减抗。

**v360 本轮改动（2026-11-15）—— 修武器谐振顶层属性双算 + 基线重定 + 逐人归因**
- **根因**：`reso[阶]` 的顶层属性（`atk/crit/cdm/elem/skill/deep/defIgnore/er/...`）自 v224 起被算两遍——
  `echoBonus()` 早就算过一遍，`weaponResoBuffs()` 的 `_pushTop()` 又生成同值 buff 再算一遍。
- **修法（单一口径）**：顶层属性只由 `weaponResoBuffs()` 产出；`echoBonus()` 只留武器**副词条**
  （`wp.crit/cdm/atkPct`）。`echoBonus` 的 `gndeep`/`defIgnore` 随之无来源，`hit()` 里那两行并入已删。
- **逐字段核对（不是一刀删）**：`atk/crit/cdm/defIgnore/er/elem/skill` 两边等价 → 删 `echoBonus` 那份；
  `res`（减抗）/`hp`（生命%）/`def`（防御%）**只有 `_pushTop` 处理** → 必须留（守岸人 r1 就吃这条）；
  `gndeep`（旧字段）/`skillE` **只有 `echoBonus` 处理** → 挪进 `_pushTop` 保留通路；
  `deep` 两边**不等价**（旧路塞进只对光噪生效的 `gndeep`，新路进全伤 `deep`）→ 按
  `_docs\数据结构与zone说明.md`「造成的伤害加深 → deep」保留 `deep`，一处武器（不屈命定之冠 20~40%）受影响。
- **等价性证明**（探针 `.jxai/tmp/probe-verify.mjs`，逐命中行比对）：修完 = 「旧引擎只保留 `hpPct/defPct`」
  **逐位相同（0 行不一致）**；与「v223 武器逻辑」比，赞菲光逐位相同、今折守只差守岸人 2 行（= 生命% 的真实补算）。
- **基线**：今折守 1,293,924 → **1,228,397**（−65,527）｜赞菲光 2,429,079 → **2,336,010**（−93,069）。
  逐人：今汐 −46,404（时和岁稔 衍射+12%，逐条相加 66,003 与总差 65,527 的 476 = 乘区交织）、
  折枝 −19,599（掣傀之手 攻击+12% −8,733 / 衍射+12% −10,866）、赞妮 −85,789（焰光裁定 攻击+12%）、
  菲比 −7,280（和光回唱 攻击+12%）、漂泊者-衍射 0（千古洑流 共鸣效率不进伤害）、守岸人 **+2,217 保留**。
- 新增测试 **C173**（echoBonus 不再算谐振顶层：换阶只改 buff 值）、**C174**（生命%/防御% 通路保留：
  守岸人 r1 带/不带 12% 生命 ×1.120、a1 不受影响）。**176 项全绿**；`audit-duplicates` ⑥=0 / ⑦ 仅 `qs_c6_heavy`；
  `schema-check` H=0 / W=65（与改前逐行一致）。
- **同步登记两条长期待办（只登记不实施）**：`gndeep`→`effectdeep` 逐角色合并、面板与声骸补「共鸣效率/生命/防御」建模
  —— 见 `机制交流\术语约定.md` §9.5.1 / §9.5.2，`机制交流\25-全角色收口计划.md` §8 待办段。
- 顺带核出的新不一致（本轮不修，已写进 `术语约定.md` §10-22~24）：`effectdeep` 2 条 `effect` 为空（千咲6链）静默失效；
  武器顶层 `heal/concerto/encore/healBonus` 两条路都不处理；武器 `reso.er` 没进 `echoBonus().erPct`（莫宁拿不到）。

**v357 改动（2026-11-08）**
- **清宵层数状态（原 P0 托底项）**：按 `_scripts/_appfeng-cache/1413.json` 的 mingzuo 原文，把 C1/C3/C6 的
  「固定 1 层」全部换成真层数：
  - C1 `qingState.jue`：进战斗 25 层/上限 25，普攻·弦剑/空中·弦剑/昙体普攻后**移除全部**并追加 a9 巨阙灭迹
    （400% 气动、普攻伤害、每秒最多 1 次），按移除层数给 a9 +4%/层 2s（`qing_c1_vuln_dyn`）；
  - C3 `qingState.wanwu`：施放 z01 时取心识锁定层数 → z11 倍率 +3%/层，施放后清零；
  - C6 `qing_c6_vuln2_dyn`：每次灭迹按锁定层数 2%+前 7 层额外 5%；并接上「施放弦剑按锁定层数获得清邪剑诀」；
  - 心识锁定上限 15→25（2 链）、弦剑附加 3→6 层（2 链）、凝识集谐干涉 +1→+2 层（3 链）。
  - 删掉三条静态近似 `qing_c1_vuln` / `qing_c3_mult` / `qing_c6_vuln2`，避免与动态双算。
  - 新测试 C169~C172；C137 的 a9 作用域改挂 `qing_c6_vuln`。
- 基线数字未动（清宵不在两个预设队），174 项全绿，审计 ⑥⑦ 仍只有 `qs_c6_heavy` 已知例外。
- `_scripts/回归探针.mjs` / `test-engine.mjs` 的 `WS` 改为按 `import.meta.url` 自推导（搬迁不再断）。

**v356 本轮改动（2026-11-08）**
- 轴行 ⚙ 逐条 buff → **三态**：强制生效 / 自动 / 强制不触发（`row.buffStates`，C157~C161）。
- ⚙ 列表按当前配队过滤 + 分组；不在配队的角色/套装/武器折叠并提示（C160）。
- 隐世回光「1.6s 治疗却从 0s 起算」修掉：动态 buff `start` 改为治疗时刻；续触发保留首次 start（C157）。
- 去双算：隐世 p5 静态副本、星序/和光静态武器副本、6 条 2 件套属性；此间永驻之光 5 件套只给装备者（C153/C162）。
- 武器「治疗时/延奏后」触发修复（此前 triggerTypes 永远匹配不上）。
- **回扫修掉 21 条 `onlySkills` 死引用**（`mu_*` 用旧 sNN 编号、`lx_c3_*` 用 r1、`ags_c3_mult` 用 z22…），
  按 chain 原文映射到真实 code；另修 2 条 `zone:"defIgnore"`（引擎只认 `def`）、丽贝卡 `reb_*` 5 条重复。
- **`TL.record` 的 `appliedBuffIds` 空数组不再回退 `nowActive`**：谐1/处决不再把「全部生效 buff」显示成吃到的（⚙ 灯不骗人）。
- 新增审计工具 `_scripts/audit-duplicates.mjs`（7 段）与文档 `机制交流/24-去双算与死引用审计.md`；
  测试 170 项（C163 守死引用、C164 守映射）；v357 起 174 项（C169~C172 守清宵层数）。
- **达妮娅 P0 第一批**：r21=布景30s / r31=幻灭12s（旧版写反）；C3 黯核上限5/6s、虚质4/s、r31+30协奏、
  满核 a04/e01 +1200% 且转共鸣解放；C4 蚀域 3s；C5 r21 +100%；C6 熵变 atk/elem 动态；C2 集谐 harm+20/偏谐顶满。
  C165~C168 守。**缺口：全库没有【聚爆效应】来源**，C2 聚爆/简并、C6 引爆 +200% 等输入。

**复核纪律（用户 2026-11-08 明确要求）**
1. 发现一个新问题 → **全库扫同一类**（静态 BUFFS / 动态 `set_*` / 武器 `wp:*` / 套装 / `onlySkills` / `zone`）。
2. **回测之前判成「已做/已核」的条目**，不能只修眼前这一条。
3. 写进 `机制交流/24-去双算与死引用审计.md` 的「复核记录」，并加测试；跑 `audit-duplicates.mjs` + `test-engine.mjs`。

**已知待办（v356 核对版，详见 `机制交流/23-未完成核查-v356.md`）**
- **P0 达妮娅**：C2 集谐/C3/C4/C5/C6 熵变已完成（C165~C168）；剩 **C2 聚爆/简并**（全库无【聚爆效应】来源）与 **C6 引爆+200%/额外干涉**。
- **~~P0 清宵~~ ✅ v357**：清邪剑诀/心识锁定层数状态已完成（C169~C172），不再固定 1 层。
- P1 嘉贝莉娜 C2；C1/C6 自动余火层数。丽贝卡 C4/C6（`lbk_*`/`reb_*` 双份已删；C6 仍是固定 +40% 近似）。
- P1 卡提希娅 C6 形态区分；白芷治疗次数/治疗量（需要引擎 `healTotal` 字段）。
- P2 琳奈 C3 逐层/C6 心之彩；洛可可 C1、西格莉卡 C3、露西 C2/C5、穗穗 C1/C3/C4、秧秧·玄翎 C1/C5。
- P2 心 C4 分支需要【电磁效应】来源，C5 免死只有 utility；62 条功能链无数值（`11-护盾与功能buff.md`）。
- 千咲 C4 已在 v232 完成，v350 审核表漏记，v356 已改正。
- 武器：`ly` 已按最大层计入；剩余只是蜃影/东落/骇行的动态层数精度（`机制交流/09-武器谐振审计.md`）。
- castTypes：赞妮重斩=普攻施放/重击伤害；今汐/相里要/仇远/嘉贝莉娜已标注（`机制交流/10-施放类型castTypes.md`）。
- P3e 事件队列（DOT 到点事件独立排队）：仅影响有异常效应的队伍，今折守效应伤害为 0，暂不影响数字。
- P4 能量：协奏能量 809/1343 条已累计到 `runSimulation.energy`；共鸣能量/上限未做。
- 机制总览：`机制交流/14-机制实现总览.md`；剩余清单：`16-剩余机制与原因.md`；验收：`17-验收报告.md`。
- 去重：BUFFS id 唯一校验（C139）；本轮新增「静态/动态同源双算」人工核查（C141 只查同值重复，查不出跨来源）。
- 条件链：`needFlag`，轴行「满足」勾选后进增伤乘区（C138）。
- 代码模块说明：`机制交流/19-代码模块说明.md`；函数索引：`20-函数与字段索引.md`；轴行诊断：`18-轴行诊断与验证方法.md`。

**备份**：`_backup/LATEST.html`（v362-mech-b0.html）
**版本控制（2026-11-08 起）**：本地 git 仓库，分支 `main`，初始提交 `596bda4`。
git 在 `C:\002START\_tools\Git\cmd\git.exe`（便携版，尚未进 PATH → 目前用全路径调用）。
忽略规则见 `.gitignore`；为什么这么装、哪些目录不入库见 `_memory\MEMORY.md` §八。
**提交纪律**：改完跑绿 `node _scripts/test-engine.mjs` + 回归探针、基线对得上，再 `git add -A && git commit -m "vNNN: 说明"`。
**手动前置**：`机制交流/15-手动前置与能量开关.md`

---
## 项目是什么

单文件 HTML 伤害模拟器（`鸣潮伤害模拟器.html`，约 340 KB）+ `data/` 下 8 个 JS 数据源。
纯前端，无构建、无依赖（除 CDN 的 ECharts）。直接双击 HTML 即可运行。

**目标**：按「输出轴」（时间顺序的技能序列）逐条计算伤害，汇总总伤。

---

## 目录

```
C:\002START\鸣朝伤害模拟器2\
  鸣潮伤害模拟器.html      主文件（340 KB，含引擎 + UI）
  data\                   数据源（8 个 .js，挂 window.DATA_*）
    角色-技能.js            DATA_SKILLS_DB（58 角色技能）+ DATA_SKILL_BRANCH（分支映射）
    武器-数据.js            DATA_WEAPON_DB（124 把）+ DATA_WEAPON_DB2
    角色-面板.js            DATA_CHARS / DATA_CHAR_DB（58 角色面板）
    角色-官方面板.js         OFFICIAL_CHAR_PANEL（比对源）
    声骸-套装.js            DATA_ECHOES
    声骸-首位.js            DATA_ECHO_4C / 4C_DB / 3C_DB / SET_4C / SET_3C
    枚举-声骸.js            DATA_ECHO_MAIN / SUB_TIERS / ECHO_SUB 等
    枚举-效应.js            DATA_EFFECTS
  _docs\                  14 篇文档（必读：数据源核对与踩坑记录.md）
  _scripts\               64 个历史脚本（多为一次性，慎用）
  _backup\                版本备份（v1xx-*.html，LATEST.html 指向最新）
                          data历史\   data 下全部 .bak 已归档到这里（137 个，2026-11-03）
  _shots\                 截图
  机制交流\               机制文档（先看 00-机制速查.md）
                            00-机制速查.md      场景索引/公式卡/归属判定/代码地图/差异清单
                            伤害机制总纲.md     用户手写 9 点 + 补完（§1~§14）
                            05-段数与能量.md    段数三种类型 + 共鸣/协奏/特殊资源 + 58 角色能量表
                            字段对照-模拟器.md  记号 ↔ 代码字段
                            段数与能量-全角色.json  58 角色 hits[]/concerto/_resCost（机器可读）
                            —— 改公式/查机制前先读 00，再进分册
  重构设计\               架构与施工方案（v2 定稿，**动代码前先读**）
                            README.md                 索引 + 已定稿决策摘要 + 工期
                            01-架构设计.md            四层架构 / 模块职责 / 模拟时序
                            02-数据契约.md            技能·buff·效应·配装 的字段设计
                            03-实施步骤.md            P0~P10 阶段与验收
                            04-决策定稿.md            **13 条决定 = 施工依据**
                            05-PC写回与特性开关.md     本地服务直写 + FEATURES 开关
```

---

## 运行 / 调试

```powershell
# 打开
start "C:\002START\鸣朝伤害模拟器2\鸣潮伤害模拟器.html"
```

### 探针方式（DSH 会话下只能用第 2 种）

1. **原方案：Edge headless**（Reasonix 时代可用，**DSH 沙箱下不可用**）
   `msedge.exe` 在 DSH 沙箱里被拒绝启动（`Access is denied` / 静默退出、0 字节输出，full-access 也一样）。
   若在沙箱外运行，旧写法仍有效：`--headless=new --dump-dom` + `document.title = "PROBE::..."`。

2. **现方案：Node 桩 DOM 跑引擎（推荐，已固化）**

   `_scripts\回归探针.mjs` 用 `node:vm` 建一个桩 `document`/`echarts`，把 `data\*.js` + 主文件内联脚本喂进去，
   然后在同一 realm 里调 `applyPlan` / `recalc` / `LAST_RES` / `SKILLS` / `BUFFS`。
   **它不需要浏览器，也不需要装 node** —— 直接在 DSH 的 `run_code` 里 `await import` 即可：

   ```ts
   const { boot } = await import("file:///C:/002START/%E9%B8%A3%E6%9C%9D%E4%BC%A4%E5%AE%B3%E6%A8%A1%E6%8B%9F%E5%99%A82/_scripts/%E5%9B%9E%E5%BD%92%E6%8E%A2%E9%92%88.mjs");
   const { run, errs } = await boot();          // boot("__p2.html") 可跑候选文件，不覆盖原件
   console.log(run("PLANS.map(p=>p.id).join(',')"));
   ```

   **可信度**：修复前它跑出的 4 方案 = 69,841 / 273,211 / 190,362 / 128,344，与浏览器实测逐位一致 → 可当回归基准。
   桩 DOM 只保证"计算链路"，不渲染 UI；纯视觉问题仍需人工在浏览器里看。

3. 需要调试 UI/样式时：让用户本人在浏览器里开着看，agent 不要试图起无头浏览器。

---

## 数据源（权威）

**`https://mc.appfeng.com`**（用户指定）

| 端点 | 内容 |
|---|---|
| `/json/avatar.json` | 64 角色列表（name/id/star/weaponType）|
| `/json/avatar/{id}.json` | 单角色详情：`skill[]`（含 **`type` = 游戏分支**）、`skillInfo[].array`（Lv1~Lv20）、`prop` |
| `/json/weapon.json` | 124 把武器列表 |
| `/json/weapon/{id}.json` | 单武器详情：`prop[0]`=基础攻击 Lv1，`prop[1]`=主词条 Lv1，`propDes[0..4]`=谐振 5 阶原文 |
| `/json/weaponpropertygrowth.json` | 成长曲线：`CurveId=1`（基础攻击 Lv90=×12.5）、`CurveId=2`（主词条 Lv90=×4.5）|

**抓取注意**：SPA，必须 `-OutFile` 存原始字节后用 `utf-8-sig` 解码，否则中文乱码。

---

## 核心概念（务必先理解，否则会重踩坑）

### 1. 技能的两套命名

- **`code`**：源文件里的标识，**各角色风格不同**（`a1` vs `a01`；`z11` vs `z1`）。**不要统一**，用户明确要求按源文件原样。
- **`id`**：引擎内部 id。`ensureChar()` 里 `id = code`。
- **`branch`**：游戏技能页分支（常态攻击/共鸣技能/共鸣回路/共鸣解放/变奏技能/延奏技能/谐度破坏），来自 appfeng `skill[].type`，存在 `DATA_SKILL_BRANCH`。

### 2. 角色 key 的两套命名

- **`CHARS`** 的 key 可能是**拼音**（`zan`/`shou`/`chun`）——来自 `DATA_CHARS`
- **`SKILLS_DB`** 的 key 是**中文名**（`赞妮`/`守岸人`）
- **`CHAR_DB`** 的 `k` 是**中文名**
- **引擎已加归一化**：`chrCN()` / `chrSame()`，匹配时统一取中文名

### 3. 计算链路（改 UI 时必查）

```
recalc()
  -> currentAxis()      ★★ 必须把 UI 所有影响计算的字段都带过去（times/res）
  -> runSimulation(axis)
     -> expandAuto()    后台协同展开
     -> 每条 hit: computeHit(chr, sid, activeBuffs, whiteAtk, multOverride, times, resLayers)
```

**历史大坑**：`currentAxis()` 曾只映射 `{t,chr,skill,mult,note}`，**丢了 `times`/`res`** → UI 上改了也不生效。

### 4. buff 生效的 4 个必要条件

1. **技能存在于 `SKILLS[chr]`**（否则轴里放不了）
2. **`b.skill` / `b.skills` 的值必须是技能库里真实存在的 code**
3. **`b.chr` 与轴的 `chr` 命名能匹配**（拼音↔中文）
4. **`b.skill` 为空时要有兜底**（现视为「任意」）

### 5. 资源层数机制（今汐韶光等）

技能字段：
```js
{ code:"e42", mult:347.92, resPerPoint:44.54, resName:"韶光", resMax:50 }
```
**最终倍率 = mult + resPerPoint × 资源层数**（轴行「资源」列填写）

已实现的 5 个（**v163 已全部恢复**；此前 v160 回滚只剩今汐，现已补回）：
| 角色 | 技能 | resPerPoint | resMax |
|---|---|---|---|
| 今汐 | e42 惊龙破空·炳星 | 44.54 | 50 |
| 千咲 | r21 锯环·终结 | 2.59 | 100 |
| 弗洛洛 | a01/a02/a03 | 82.55 | 10 |
| 绯雪 | r11 预求我身·归刃 | 795.24 | 1 |
| 赞妮 | z13 重斩·终夜 | 9.95 | 150 |

---

## 历史：v163 接手修复（2026-11-01，仅作溯源；当前基线看 `MEMORY.md` 一.db）

### 已确认正常

- `errN: 0`，桩 DOM 全量启动无异常
- 58 角色 / 技能库 1278 条（运行时按 61 个键注册，含拼音+中文双键）/ 无分支 2 条
- BUFFS 323 条，**按角色过滤后失效 0 条**（通配 `chr:"*"` 的 3 条套装 buff 需按轴内角色判定，不算失效）
- 5 个资源机制全部在位（今汐 44.54/50、千咲 2.59/100、弗洛洛 82.55/10、绯雪 795.24/1、赞妮 9.95/150）
- 武器 124 把、5 阶谐振 100% 完整

### v163 修了什么

1. **预设轴旧 code → 新 code**（直接改 `DEFAULT_AXIS_*` 字面量，无兼容层）：4 个方案共 117 处
   - 映射依据：`_backup\v161-pre-fixplan.html` 里的 `LEGACY_SKILL_MAP`（仅作参考表，未进代码）
   - 逐条按技能库真实名称核对，修正了映射表本身的错：`折枝 a3→a03`、`莫宁 s14→e01 / s19→z21 / s21→r01`、`达妮娅 bw→变01`、`今汐 jlp→e42（炳星，吃韶光）`
2. **4 个资源机制补回数据**：千咲 r21、弗洛洛 a01/a02/a03、绯雪 r11、赞妮 z13（值取自 `_backup\data历史\角色-技能.js.bak-v159`，未采用 v159 里被误加给「漂泊者-导电/凌阳」的两条污染数据）
3. **删掉 5 个"每层倍率"伪技能**：今汐 e32、千咲 e31、弗洛洛 a04、绯雪 r12、赞妮 z14（它们是系数，改由 `resPerPoint` 承担）
4. **修好 9 条真失效的链 buff**（`dur<999` 且 trigger 是 `s1`/`e1`）：
   陆·赫斯 `lh_c4_dmg`/`lh_c6_vuln`→谐1，珂莱塔 `kl_c4_skl`→z01，秧秧 `yy_c4_atk`→e01，
   洛瑟菈 `ls_c1_crit`→e21 / `ls_c4_atk`→a11，景燃 `jr_c2_deep`→s01，绯雪 `bx_c4_dmg`→e01
   > 注：`dur>=999` 的链 buff 走 `runSimulation` 的"常驻预加载"分支（`b.dur>=999 && !b.skills`），
   > 本来就不依赖 trigger，所谓"37 条失效"里 28 条是**误报**。剩下无效 trigger 的已统一写成 `skill:"任意"`。

### 仍未解决 / 需要用户拍板（v163 当时；部分已过时，以 v356 待办为准）

| # | 事项 | 说明 |
|---|---|---|
| 1 | **焰光/韶光等资源值要不要写进预设轴** | 今汐 e42 已内置 `res:50`（用户验算过）。赞妮 z13 未填：填 150 会让赞菲守明显偏高，刻意留空 |
| 2 | **景燃 z01/z11"每1000最大生命增加…"** | 疑似同族伪技能（`每1000` 而非 `每层`），未删，等确认 |
| 3 | **UI 视觉 / 交互问题** | 桩 DOM 验不出，需人工在浏览器看 |
| 4 | **用户自己的轴** | 存在浏览器 localStorage，**不在这三个文件里**，动它会覆盖用户数据 —— 改前必须先问 |

### 用户明确要求（务必遵守）

- **不要加兼容层**（如 `LEGACY_SKILL_MAP`）—— 要**直接改数据**
- **不要擅自改用户的轴数据** —— 改动前先问
- **不要硬猜** —— 官方原文说什么就是什么
- **改代码后要跑全量回归** —— 不能只测一个点
- **技能 code 不要统一** —— 各角色按其源文件原样

---

## 验证清单（每次改代码后必跑）

```powershell
node _scripts/test-engine.mjs      # 全绿才算没退化（项数以最后一行「全部通过（N 项）」为准）
```

探针覆盖：引擎启动 errN=0 / 60 角色 1343 技能 / BUFFS 匹配与去重 / 两个方案 KPI /
资源与链触发 / 三态开关 / 隐世回光计时 / 武器治疗·延奏触发 / 武器顶层属性单口径（C173/C174）/
属性过滤三区与「属性增伤必须写明属性」（C175~C177）/ 护盾治疗 / 目标配置。

**当前基线（v361：修属性过滤后重定）**：
```
今折守 1,205,425 ｜ 赞菲光 2,334,779
```

历史数量级（仅作参照）：v357 1,293,924 / 2,429,079（含武器顶层双算）；
v355 1,361,450 / 2,692,615；v163 今折守 1,225,406 ｜ 赞菲守 1,420,258。

**KPI 变化纪律**：先定位是「修正」还是「回归」。v356 的 −67,526 / −263,536 与 v360 的 −65,527 / −93,069 都是去双算、
v361 的 −22,972 / −1,231 是属性过滤生效，都不是退化；必须在 MEMORY.md 写清原因
（v360 见 一.dl、v361 见 一.dn 的逐条／逐命中行归因），不能默默改基线。

---

## 下一步建议（给接手的 agent）

> **2026-11-15 v362 起：按 `机制交流\25-全角色收口计划.md` §4 的 B1~B12 分批推进。**
> 声明化迁移的施工依据 = `机制交流\26-声明化迁移台账.md` §5（v362 踩出来的 20 条 schema/解释器/命名/流程问题）。
> 已翻成声明式的角色只有 **清宵 / 炽霞**（`FEATURES.legacyRoleBranches`），另外 58 人仍是旧内联分支（缺省 true）。
> 每翻一个角色：`node _scripts/migrate-fingerprint.mjs <角色>` 必须「差异 0 行」+ 清空 rules 反向自证数字必变 + 基线不动。


1. **先跑 `node _scripts/test-engine.mjs`**，确认全绿（v362 是 183 项）、基线仍是 1,205,425 / 2,334,779（v361 重定）。
   声明化的角色再跑 `node _scripts/migrate-fingerprint.mjs`，必须「差异 0 行」。
2. **按 `机制交流/23-未完成核查-v356.md` 的待做清单做**：达妮娅剩 C2 聚爆/简并 + C6 引爆（缺【聚爆效应】来源）→
   嘉贝莉娜 C2/余火 → 丽贝卡 C6 → 卡提希娅 C6 → 白芷治疗量。清宵层数已在 v357 完成。
3. **改链前先查旧条目**：静态 BUFFS、武器 `wp:*`、动态 `set_*` 三处都可能同源；C141 只查同值重复，查不出跨来源双算。
4. **UI/交互问题**：只能由用户开浏览器复现，agent 别硬猜；桩 DOM 只验 HTML 片段。
5. **别碰 localStorage 里的用户轴**：要改就先让用户导出备着。
6. **每次改完必跑全量回归 + 备份到 `_backup\v1xx-*.html` 并更新 `LATEST.html`**。

---

## 环境

- Windows / PowerShell 5.1；DSH 会话的工作区就是本目录
- **`python`（非 `python3`）**：`D:\2.pyexe\python.exe`
- **禁用 `&&` / `||`** —— 含 `||` 或中文的脚本用 `write_file` 写 `.py` 再 `python` 执行
- **node 可用**：`C:\Program Files\nodejs\node.exe`（v26）；npm / git / rg 没有
- 跑测试：`node _scripts/test-engine.mjs`（约 20~40 秒；项数以最后一行实测为准）
- **`msedge.exe` 在 DSH 沙箱里起不来**（见"运行 / 调试"），探针改用 Node 桩 DOM
- 沙箱是 workspace-write：写工作区没问题，写系统目录/改 ACL 需要审批
- **起新会话时若 `SetNamedSecurityInfoW failed (Win32 5)` 或「文件写不进 / `mkdir` Access denied」**：
  工作区 ACL 与完整性标签丢了。**根因（2026-11-08 复现）**：本机助手命令跑在 **Low 完整性级别**，
  而 Medium IL 目录拒绝低 IL 写入（no-write-up）。用**管理员** PowerShell 两条命令修好：
  ```powershell
  icacls "C:\002START" /grant "$($env:USERNAME):(OI)(CI)F" /T /C
  icacls "C:\002START" /setintegritylevel "(OI)(CI)L"   # PowerShell 里括号必须加引号
  ```
  第二条是关键（低 IL 才能写）；`Get-Acl` 的 Owner 若不是当前用户，第一条也必需。
