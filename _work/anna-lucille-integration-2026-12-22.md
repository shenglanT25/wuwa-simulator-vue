# 4.0 新角色接入：安娜（1213）/ 露希尔（1513）· 2026-12-22

## 来源与落盘
- 原文：`https://mc.appfeng.com/json/avatar/1213.json`（84807 B）、`1513.json`（82609 B），已落 `_scripts/_appfeng-cache/` 并登记 `_list.json`（67 条）。
- 复核字段：`skill[]`（10 桶）、`mingzuo[]`（6 链）、`skillprop[]`、`official.weapon/echo`；术语来自 `https://mc.appfeng.com/json/term.json`（恒谐·干涉上限 5 层/30 秒、恒谐伤害无视防御；塑心/黑石塑能/小莫比守望等）。
- 专武：`魇欲`（21050126，5★音感仪，587/暴击 24.3%）、`喵呜`（21030086，5★佩枪，412/共鸣效率 77.04%）。
- 套装：`血棘权欲之路`（`xjqyzl`，热熔+10%；自身治疗→止战 10s、添加恒谐偏移→强欲 10s，同时持有后延奏→下一位变奏登场角色攻击+40% 15s）、`心怀明日之誓`（`xhmrzs`，治疗+10%；治疗→薄暮 3s、扣血→破晓 3s，同时持有→按 ER 每 0.1% 给全队全属性伤害+0.01%，上限 25% 30s）。
- 4C/3C 声骸池与描述：`_tmp/new-echo-details.json`（appfeng monster JSON 生成），新增 3 个 4C、12 个 3C 到 `data/声骸-首位.js`。

## 数据层
- 面板：`data/角色-面板.js`（DATA_CHAR_DB 安娜/露希尔 + 突破 + harmResp/hengResp；DATA_DEFAULT_WEAPON 魇欲/喵呜；DATA_CHAR_MODES 安娜 `["震谐","恒谐"]`）；`data/角色-官方面板.js`（安娜 12237/375/1197、露希尔 16712/287/1099）。
- 技能：`data/角色-技能.js` 新增 安娜 25 条（e12/e13 为「视为普攻」type=普攻、castTypes=共鸣技能；月蚀/永夜/爆发段均按官方 Lv10 逐段 hits）、露希尔 20 条（逐浪同行 3 段与钓个大的 scale=life；a03/e01 heal；延2 小莫比的协助）；含 `DATA_SKILL_BRANCH`、`DATA_CHAR_ENERGY`（125/175）。
- 武器：`data/武器-数据.js` 新增魇欲（音感仪）/喵呜（佩枪）五阶谐振；`_scripts/data/武器_Weapons.json` 加武器描述供 Vue 弹窗。
- 套装/推荐/配装/索引：`data/声骸-套装.js`、`data/声骸-首位.js`、`data/声骸-推荐.js`（67 条，`_meta.count=67`）、`data/方案-配装.js`、`ui-v2/src/team/echoImageData.js`、`ui-v2/src/team/namePinyin.js`、`ui-v2/src/analysis/skillCodexData.js`（63 角色，已由脚本重生成）。
- `data/枚举-效应.js`：`DATA_EFFECTS` 与 `DATA_OFFSET_MECH` 新增恒谐·偏移（→恒谐·干涉，dur30、offsetDur25、resp true）。

## 引擎层（`鸣潮伤害模拟器.html`）
- 恒谐体系（通用，不按角色名）：`TL.harmStep` 支持恒谐偏移→恒谐干涉 5 层/30 秒；新增 `TL.hengStep`：拥有恒谐响应能力者命中带恒谐干涉目标时移除 1 层（同一目标 1 秒 ICD），附近队伍响应者施放恒谐响应，伤害走 `harmResponseDamage(..., ignoreDef=true)`（defF=1，恒谐伤害无视防御），响应伤害不触发移除。`skillEffectNames`/applyEffects 的 offsetMode 支持恒谐模式。
- 安娜：`_annaState` + `_annaLuPrep/_annaEventEnd`；欲壑/血狂/嗜血记账；C1/C3/C4/C5 静态倍率/攻击，C1 通过 onlySkills；生花（r1→8 秒内首次 e02 触发 hb+40/普攻伤害+40%）；浴血（a14 消耗至多 40 层 → 延 1 给下一位 +1%/层 dmg、C2 震谐额外 +1%/层上限 40%、C6 deep+25%；浴血持有者首次附加对应偏移按 ER 转 hb，C2 恒谐额外 +12/10%上限60）；延奏恒谐/震谐静态 buff（onlyMode+modeWin+forNext+offOnLeave）与震谐附加后升级 15%→40%；月蚀消耗嗜血 +2%/层（C6 额外 +2%/层）；e02 触发 C6 cdm+300%/8s（25 秒 CD）；血棘套 p5（止战+强欲→延奏下一位 atk+40%/15s）；魇欲（数据侧 trigKind cast + 偏移 on 触发）。
- 露希尔：`_luState`；r1 ER 转暴击/衍射增伤/C6 暴伤；C5 逐浪同行 ER 转暴击/衍射；收杆准备（r1 时塑心满 4 层）；塑心同调/追缉（队友附加恒谐/震谐偏移，恒谐给全队；有收杆准备时按露希尔 ER 给攻击，0.1%/0.8% 上限 20%）；C2 奇袭（持有收杆准备时 ER 转暴伤 0.25%/1% 上限 40%）；延奏路见不平团队全伤+25%/30s + 小莫比的协助（延2，19.89%，除露希尔外角色伤害触发，4 秒间隔、8 次上限、30 秒窗）；喵呜残耀（三次 ≥10% 扣血→全队攻击+20~40%/30s）；心怀明日之誓 p5（治疗/扣血标记相遇→全队全属性增伤按 ER 换算上限25%/30s）。
- `data/增益-BUFFS.js` 新增 安娜 7 条（C1/C3/C4/C5/延奏 3 条）+ 露希尔 2 条（延奏 deep、C6 倍率）；`_scripts/resource-model-adapter.mjs` 证据行同步 12143→12215。

## 未建模 / 近似（登记）
- 安娜：欲壑中「普攻·荆玫序曲/闪避反击·瑰染银棘/开幕命中获得欲壑」原文未给单次获得量（不猜）；欲壑→血狂按 1:1 转移（原文只说“转化”，比率未给）；固有初拥治疗/免死为 utility 未进伤害；技能可用性门按 W-01 不做（资源默认满/流程不挡轴）。
- 露希尔：C1 非战斗 4 秒后下一次拔枪·完美附加 1450% 偏谐系数震谐伤害、C4 该伤害倍率+30%/快蓄、C3 非战斗后 r1 回协奏/守望/塑心、C6 非战斗回能、固有第二次心跳复活、回音庇护减伤、小莫比的守望承伤/治疗数值：均为离战条件或 utility/生存项，未自动建模；黑石塑能/塑心仅跟踪状态，暴雨季/逐浪同行不挡技能（W-01）。C1/C4 该 1450% 条件伤害未纳入自动轮转口径。
- 心怀明日之誓薄暮来源按露希尔 a03/e01/变1（带 heal 字段）触发，破晓按 a11/a12/a13 扣血事件触发；覆盖主要循环。

## 验收读数
- `node _scripts/schema-check.mjs` → 结论：结构契约通过（H=0）。
- `node _scripts/test-engine.mjs` 全量：852 项，剩余 12 项失败均为既有硬编码计数类（C2/C215/C216/C219/C224/C301/C305/C379/C387/C696/C700/C832，来自 60 角色旧计数；本批新增 C857–C860 全通过，C30/C400/C463/C545/C713/C839/C847 已按新内容同步断言并通过）。
- `node _scripts/test-engine.mjs --only=C857,C858,C859,C860` → 全部通过 (4 项)。
- `node _scripts/baseline-run.mjs` → 1258/1259 通过｜verified 漂移 0、pending 漂移 1（既有 `rotation/锁暝@c0.jzWin`）。
- `node _scripts/resource-model-compile.mjs --no-write --json` → 9 闸全过（errors 0）。
- `node ui-v2/build/resourceModelPackages.js --write/--check` → PASS，992989 B。
- `node _scripts/resource-model-runtime-verify.mjs --admission --write/--check` → PASS 419/419，sha256=aa4ce966c3625d5713d574b13416333076dfc33dc424976308f2c3c578e27bc2；`_scripts/buff-model-admission.json` 同步 `data/武器-数据.js` sha256=f6490d60…。
- `cd ui-v2 && npm test` → 587/587 pass；`npm run build` → 通过（dist/index.html 5,427.33 kB）。
- `node _scripts/check-paths.mjs` → PASS（390 文件，违规 0）；`doc-code-drift-check.mjs` → PASS；`agent-text-lint.mjs --root . --json --strict-path-refs` → ok true（29 checks 全过）。

## 变更文件
`data/角色-面板.js`、`data/角色-官方面板.js`、`data/角色-技能.js`、`data/武器-数据.js`、`data/声骸-套装.js`、`data/声骸-首位.js`、`data/声骸-推荐.js`、`data/方案-配装.js`、`data/枚举-效应.js`、`data/增益-BUFFS.js`、`_scripts/data/武器_Weapons.json`、`_scripts/_appfeng-cache/{1213,1513}.json`、`_scripts/_appfeng-cache/_list.json`、`_scripts/buff-model-admission.json`、`_scripts/resource-model-admission.json`、`_scripts/resource-model-adapter.mjs`、`_scripts/test-engine.mjs`、`鸣潮伤害模拟器.html`、`ui-v2/src/team/echoImageData.js`、`ui-v2/src/team/namePinyin.js`、`ui-v2/src/analysis/skillCodexData.js`、`ui-v2/build/resourceModelPackagesData.js`、`ui-v2/dist/index.html`、`_tmp/*`（探针/缓存）。
