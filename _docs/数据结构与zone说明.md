# 数据结构 & `zone` 语义说明

> 用途：理清 HTML 内各数据模块的结构与 `zone`（乘区）含义。
> 权威依据：`鸣潮伤害模拟器.html` 的 `switch(b.zone)` 与各 `const` 定义。
> 生成：`_scripts/` 提取 + 人工整理。

---

# 一、`zone` 关键词全表（乘区归属）

`zone` 只出现在 **`BUFFS`** 条目里，决定这条 buff 加到**哪个乘区**。
对应代码：`computeHit()` 内的 `switch(b.zone){ ... }`。

## 1.1 乘区类（进入最终公式）

| zone | 含义 | 累加变量 | 最终进入 |
|---|---|---|---|
| `atk` | **攻击力%** | `atkPct` | `atk = 白值 × (1+atkPct) + 固定攻击` |
| `fixAtk` | **固定攻击**（点数） | `fixAtkBuff` | 同上，直接加 |
| `dmg` | **通用伤害提升**（全伤） | `dmg` | `dmgMult = 1 + dmg + elem + skillType` |
| `elem` | **属性伤害加成**（衍射/热熔/…） | `elem` | 同上 |
| `skill` | **技能类型伤害加成**（普攻/重击/…）**需配 `type` 字段** | `skillType` | 同上 |
| `deep` | **伤害加深**（延奏/领域等） | `deep` | `deepMult = 1 + deep (+effectdeep 或 elemdeep) + Σskilldeep` |
| ~~`gndeep`~~ | ~~**光噪效应加深**（仅光噪技能，`sd.gn`）~~ **★ v427 已下线** → 用 `effectdeep` + `effect:"光噪效应"` | — | — |
| `effectdeep` | **效应加深**（按效应名分桶；`effect` 写效应全名） | `elemAcc.effectdeep[effect]` | 仅「技能本身带该效应」的命中并入 `deepMult` |
| `elemdeep` | **属性加深**（非光噪分支） | `elemdeep` | 同上 |
| `skilldeep` | **技能类型加深** **需配 `type`** | `skilldeep` | 同上，按类型匹配 |
| `vuln` | **易伤区**「目标受到…伤害提升/加深」**可配 `type` 限定技能类型** | `vuln` | `vulnMult = 1 + vuln` |
| `final` | **最终伤害区**（集谐干涉） | `fin` | `finalMult = 1 + fin` |
| `crit` | **暴击率** | `crit` | `critExp = 1 + 暴击率×(爆伤−1)` |
| `cdm` | **暴击伤害** | `cdm` | 同上 |
| `res` | **抗性**（减抗填负数，如 `-0.10`） | `res` | `resF = max(0.1, 1 − (0.1 + res))` |
| `def` | **无视防御** | `defIgn` | `defF = 900 / (1592×(1−defIgn) + 900)` |
| `mult` | **倍率提升（乘算）** ⚠️ **必须 `onlySkills` 锁定** | `multBoost` | `mult = 倍率 × (1+multBoost) + multAdd` |
| `multAdd` | **倍率追加（加算，百分点）** ⚠️ 同上 | `multAdd` | 同上 |
| `harm` | **谐度破坏增幅（点数）** | `harm` | 处决/震谐/集谐用 |
| `er` | **共鸣效率** —— **不进伤害**（仅手感） | — | `break`（空操作） |

> ⚠️ **易踩坑**：`zone:"mult"` / 大数值 `zone:"dmg"` 若是 `skill:"任意"`，会变成**全技能**加成，
> 导致数值暴涨 10 倍。**倍率/特定技能加成必须写 `onlySkills:[技能id]`**。

## 1.2 非乘区字段（触发条件，不是 zone）

| 字段 | 含义 |
|---|---|
| `skill:"任意"` | 任意技能命中即触发 |
| `skill:"<id>"` | 指定技能命中时触发（如 `"r1"` / `"bw"`） |
| `skills:["a1","a2"]` | 多个技能任一命中时触发 |
| `onlySkills:["r31"]` | **限定该 buff 只对这几个技能生效**（与触发是两回事）|
| `onEffect:"集谐·偏移"` | 目标被附加该效应时触发 |
| `fromSet:"qingxie"` | 需装备该套装才生效 |
| `chain:6` | 需 ≥N 链才生效 |
| `dur:999` | 常驻（推演开始前预加载）；其他值为持续秒数 |
| `scope:"team"` | 全队生效（默认自身） |
| `scope:"onfield"` | 仅登场角色吃（后台协同攻击吃不到）|

---

# 二、各数据模块结构

## 2.1 `CHARS` —— 已接入角色（拼音 key，10 个手写）

```js
const CHARS = window.DATA_CHARS || {
  zan: { name:"赞妮", atk:438, crit:0.05, cdm:1.5, multi:"普攻/重击",
         elem:"衍射", role:"主C", wtype:"臂铠", effects:["光噪效应"] },
```
| 字段 | 说明 |
|---|---|
| `name` | 中文名 |
| `atk` / `crit` / `cdm` | 90 级基础攻击 / 暴击率 / 暴击伤害 |
| `multi` | 输出手段标签（展示用）|
| `elem` | 属性（衍射/热熔/冷凝/导电/湮灭/气动）|
| `role` | 定位（主C/副C/辅助）|
| `wtype` | 武器类型（臂铠/迅刀/长刃/音感仪/佩枪）|
| `effects` | 可施加的效应（供 `runSimulation` 登记）|

## 2.2 `CHAR_DB` —— 全角色面板（**数组**，中文名 key）

```js
const CHAR_DB = window.DATA_CHAR_DB || [
  {"k":"丹瑾","elem":"湮灭","wt":"迅刀","role":"主C（…）","atk":262,"crit":0.05,"cdm":1.5,
   "bAtk":0.12,"bEl":0.12,"bCrit":0,"bCdm":0,"life":9437,"def":1148},
```
`k`=中文名 · `bXxx`=突破加成 · `life`/`def`=生命/防御（供 hp/def 缩放的技能用）

`wt` 的合法值只有 **臂铠 / 迅刀 / 长刃 / 音感仪 / 佩枪**。历史上的 `长剑` 应改为 **迅刀**，`handgun` 应改为 **佩枪**；`长刀` 也不是合法值（长刃类武器类型写作 `长刃`）。非法 `wt` 会让 `WEAPON_DB[wt]` 查空，角色因此拿不到武器。现状以 `data/角色-面板.js` 为准；丹瑾当前为 `wt:"迅刀"`。

## 2.3 `WEAPONS` / `WEAPON_DB` / `WEAPON_DB2` —— 武器

> 现状以起点 `5573e133` 的 `data/武器-数据.js` 实测为准：引擎唯一武器权威是 **`DATA_WEAPON_DB`（124 把）**；`DATA_WEAPONS` 已废弃为空对象，`DATA_WEAPON_DB2` 已归档清空为 `[]`。历史踩坑与换算规则出自 `git show 5573e133:_docs/数据源核对与踩坑记录.md` §一~§四。

```js
// ① 旧手写专武库：已废弃，保留空变量名
DATA_WEAPONS = {};

// ② 现行权威：按武器类型分组，共 124 把
DATA_WEAPON_DB = {
  "臂铠":[ /* 22 把 */ ],
  "迅刀":[ /* 28 把 */ ],
  "长刃":[ /* 24 把 */ ],
  "音感仪":[ /* 28 把 */ ],
  "佩枪":[ /* 22 把 */ ],
};
// 星级分布：5★50 / 4★43 / 3★21 / 2★5 / 1★5

// ③ 旧扁平全库：84 把死数据已归档，当前变量保留为空
DATA_WEAPON_DB2 = [];
```

`DATA_WEAPON_DB` 条目字段：`n`=名称 · `s`=星级 · `w`=Lv90 白值 · `k`=副词条英文 key · `v`=副词条值 · `reso`=谐振阶效果。旧 `DATA_WEAPON_DB2` 还曾有 `t`=武器类型；其 84 把原始载荷见 `_docs/archive/武器DB2-84把-归档.json`，**不再是当前数据源**。

### 2.3.1 数据源硬规则

| 项 | 必须遵守的口径 |
|---|---|
| 稀有度 | **只信官方「稀有度」字段**（`★` 数量）；禁止用白值反推品质。官方字段缺失时先补全数据源，再消费。 |
| 数值等级 | 「详细面板」统一存 **Lv90**；需要 Lv1 时另开字段，不混用同一字段。 |
| Lv1→Lv90 换算 | 历史官方 JSON 混用口径时：白值 `47 ×12.5 → 587/588`、`40 ×12.5 → 500`、`33 ×12.5 → 412`；副词条 `×4.5`。换算是数据规范化规则，不替代稀有度字段。 |
| 武器类型 | 合法值仅 **臂铠 / 迅刀 / 长刃 / 音感仪 / 佩枪**。`长剑`→`迅刀`，`handgun`→`佩枪`；`长刀` 非法，长刃类写作 `长刃`。 |
| 枚举 key | `k` 等字段用英文 key（如 `crit` / `cdm` / `atkStat` / `er` / `hp` / `def`），显示层再翻译；中文 key 会让 `wpOf()` 等判断读不到。 |

> 历史「重建得到 84 把」只对应后来归档的 `DATA_WEAPON_DB2`，不是现行规模；现行 `DATA_WEAPON_DB` 为 **124 把**。二者不得混称。

## 2.4 `ECHOES` / `SET_DB` —— 声骸套装

```js
ECHOES = window.DATA_ECHOES || [
  { id:"yongzhu", name:"此间永驻之光",
    p2:"衍射伤害+10%", p5:"添加光噪效应时暴击+20%持续15s；…",
    zones:["光噪适用"] },
```
| 字段 | 说明 |
|---|---|
| `id` | **拼音 id**（存档兼容，`SET_4C`/`SET_3C` 用此做 key）|
| `name` | 合鸣名（**不可重复**，HTML 靠它去重）|
| `p1/p2/p3/p5` | 1/2/3/5 件套**原文** |
| `zones` | 适用标注 |

> ⚠️ `p2` **必须含属性名**（如「冷凝伤害提升10%」）—— HTML 用 `set.p2.includes(elem)` 判属性加成。

## 2.5 `ECHO_CONFIG` —— 每角色声骸配置

```js
ECHO_CONFIG = {
  zan: { set:"yongzhu",
         c1a:"攻击%", c1b:"攻击%", c3a:"衍射增伤", c3b:"衍射增伤", c4:"暴击伤害",
         subsEcho:{ c1:["暴击率","暴击伤害","暴击率","暴击伤害"], c2:[...],
                    c3a:[...], c3b:[...], c4:[...] },
         fixedAtk:true, weapon:1, echo4c:true, chain:0,
         // 偏谐体系（3.0+）
         harmBoost:10, jxLayers:0, harmCount:0, harmCost:4,
         // 可选：first4c（首位声骸名，4C/3C 都存这里）
       },
```
| 字段 | 说明 |
|---|---|
| `set` | 套装 id（对应 `ECHOES[].id`）|
| `c1a/c1b/c3a/c3b/c4` | 5 个部位的主词条 |
| `subsEcho` | 每部位副词条数组（4 条/部位）|
| `fixedAtk` | 声骸固定攻击 350 是否启用 |
| `weapon` | 武器谐振阶 1-5 |
| `weaponName` | 切换的非专武名（可选）|
| `echo4c` | 是否计入首位声骸加成 |
| `chain` | **共鸣链数 0-6** |
| `first4c` | 首位声骸名（4C 或 3C）|
| `harmBoost` / `jxLayers` / `harmCount` / `harmCost` | 偏谐体系参数 |

## 2.6 `SKILLS_DB` / `SKILLS` —— 技能库

```js
// ① 自动生成（中文名 key，64 角色）
SKILLS_DB = window.DATA_SKILLS_DB || {
  "绯雪":[ {"code":"a1","name":"普攻·常世身第一段伤害","type":"普攻","mult":75.44,
            "group":"化弦为剑","sname":"普攻·常世身","elem":"气动","chain":0,
            "desc":"…","noBuff":false,"scale":"","harmBase":0,"cost":0} ] }

// ② 手写库（拼音 key，10 角色）
SKILLS = window.DATA_SKILLS || {
  zan: [ { id:"a1", code:"a1", name:"普攻段1", type:"普攻", elem:"衍射",
           mult:29.6, tag:"例行交涉" } ] }
```
| 字段 | 说明 |
|---|---|
| `id` | 输出轴里引用的 id（手写库有；自动库为 `s1`…）|
| `code` | **段位简写**（`a1`/`Z1`/`空1`/`谐1`…），见「技能简写对照」|
| `name` | 行名（官方技能数据表行名）|
| `group` | **分支名**（技能模板级，如 `天光云影沧澜兴`）|
| `sname` | 技能名（如 `普攻·弦剑`）|
| `type` | **伤害类型**（普攻/重击/共鸣技能/共鸣解放/变奏/协奏/声骸/谐度破坏）|
| `elem` | 属性 |
| `mult` | Lv10 倍率 % |
| `chain` | **该技能由第几链解锁**（0=自带）|
| `tag` | 备注（手写库）|
| `noBuff` | 是否「不受伤害加成影响」|
| `scale` | `life`/`def`（倍率基准替换）|
| `harmBase` / `cost` | 谐度破坏用（基础值/Cost）|

> **`type` 不得按技能名猜**：技能名里的动作类别不等于伤害类型，必须先读官方「此次/本次伤害为 XX 伤害」明文。例如「共鸣技能·不败恒阳·落袭」是**重击伤害**，「普攻·爱弥斯第1段」是**共鸣解放伤害**。`castTypes`（施放类型）也不能替代 `type`（伤害类型）。
>
> **`mult` 的 Lv10 取第 10 行**：官方 `skillInfo.array` 是等级表时，Lv10 = `array[9]`，不是末位；nanoka 对应 `rate_lv[9]`。新条目先看该技能条目的 `max`，不能把第 20 行当 Lv10。出处：`git show 5573e133:_docs/数据源核对与踩坑记录.md` §四、§六。

## 2.7 `BUFFS` —— buff 库（139 条）

```js
BUFFS = [
  { id:"lok_c5_z", chr:"lok", chain:5, skill:"s1", onlySkills:["z"], dur:999,
    zone:"mult", value:0.80, name:"洛可可5链·重击伤害倍率+80%", who:"洛可可" },
  { id:"mo_r1_crit", chr:"mo", skill:"r1", dur:30, zone:"crit", value:0.125,
    name:"莫宁谐振场·全队暴击+12.5%(30s)", who:"莫宁", scope:"team" },
```
| 字段 | 出现数 | 说明 |
|---|---|---|
| `id` | 139 | 唯一标识 |
| `chr` | 139 | 所属角色（拼音 key；`"*"`=通用）|
| `zone` | 139 | **乘区**（见第一节）|
| `value` | 139 | 数值（百分比用小数；`harm` 用点数）|
| `dur` | 139 | 持续秒数（999=常驻）|
| `name` / `who` | 139 | 显示名 / 所属 |
| `skill` | 102 | 触发条件（技能 id 或 `"任意"`）|
| `chain` | 59 | 需 ≥N 链 |
| `fromSet` | 41 | 需装备该套装 |
| `onlySkills` | 25 | **限定只对这些技能生效** |
| `onEffect` | 23 | 目标效应触发 |
| `skills` | — | 多技能触发（数组）|
| `type` | — | 配 `zone:"skill"`/`"skilldeep"`/`"vuln"` 时限定技能类型 |
| `scope` | — | `"team"` 全队 / `"onfield"` 仅登场 |

## 2.8 `EFFECTS` —— 效应体系

```js
EFFECTS = window.DATA_EFFECTS || {
  "虚湮效应": { elem:"湮灭", sets:["命理崩毁之弦","羽落空尘之歌"], weapons:["天之苍苍"] },
```
`elem`属性 · `sets`可用该效应的套装 · `weapons`可用该效应的武器

## 2.9 `PLANS` —— 配队方案

```js
PLANS = [
  { id:"plan_zan", name:"赞菲守（赞妮主C）",
    team:{ main:"zan", sub1:"shou", sub2:"fei" },
    axis: DEFAULT_AXIS.map(r=>({...r})),   // 输出轴步骤
    echo: null } ]
```

## 2.10 声骸主副词条

```js
// 主词条候选（C1/C3/C4）
ECHO_MAIN = { c1:[{k:"攻击%",v:0.18}, {k:"生命%",v:0.18}],
              c3:[{k:"衍射增伤",v:0.30,elem:"衍射"}, …],      // 6 属性
              c4:[{k:"暴击率",v:0.22}, {k:"暴击伤害",v:0.44}] }

// 副词条种类（8 种）
ECHO_SUB = [ {k:"暴击率"}, {k:"暴击伤害"}, {k:"攻击%"}, {k:"攻击固定"},
             {k:"重击增伤"}, {k:"普攻增伤"}, {k:"共鸣技能增伤"}, {k:"共鸣解放增伤"} ]

// 副词条 8 档数值表 SUB_TIERS（同一档 攻击% 与 技能增伤 同步；暴击/爆伤独立成组）
```

## 2.11 首位声骸（4C / 3C）

```js
// 手写精配（拼音 key，10 角色）
ECHO_4C = window.DATA_ECHO_4C || {
  da: { name:"共鸣回响·达妮娅", q:[273.60], pctQ:1.00, first:{},
        desc:"声骸273.6%热熔(召唤【骗术师】)；首位：无（改为——…）" } }

// 完整库（自动生成）
ECHO_4C_DB = [ {"name":"万囮牢·朽躯","elem":"热熔","q":10.2,"qKind":"hp",
                "first":{"elem":0.12,"skill":{"重击":0.12}},"desc":"…"} ]   // 43 条
ECHO_3C_DB = [ … ]                                                        // 53 条

// 套装 → 可用首位声骸（key = 合鸣拼音 id）
SET_4C = { "yongzhu":["梦魇·哀声鸷","哀声鸷"], … }
SET_3C = { "jianxin":["矿岩机麋","莳植机麋","迷胧幻蛾","重工铁蹄"], … }
```
`first` = `{elem:属性加成, skill:{技能类型:加成}}` —— 首位效果（**无效果时为 `{}`，但字段保留**）

---

# 三、一次伤害的完整公式（`computeHit`）

```
atk       = 白值 × (1 + atkPct) + 声骸固定攻击 + buff固定攻击
mult      = 倍率 × (1 + multBoost) + multAdd          （或轴里自定义倍率）
dmgMult   = 1 + dmg + elem + skillType
deepMult  = 1 + deep (+ gndeep 或 elemdeep) + Σ skilldeep(按类型)
vulnMult  = 1 + vuln(全局 + 按 type 匹配)
finalMult = 1 + fin(集谐干涉：增幅 × 0.12% × 层数)
critExp   = 1 + 暴击率 × (暴击伤害 − 1)
defF      = (800+720) / (1592 × (1 − 无视防御) + 800 + 720)
resF      = max(0.1, 1 − (0.10 + 抗性))

伤害 = atk × 倍率/100 × dmgMult × deepMult × vulnMult × finalMult × critExp × defF × resF
```

**谐度破坏（处决）走独立公式**（不吃攻击/增伤/加深/双暴）：
```
处决 = 基础值(1C=716/3C=2149/4C=10027) × 1600%(90级) × 抗性区 × 防御区 × (1 + 增幅/100) × 次数
```

---

# 四、几个易错点（血泪教训）

1. **`zone:"mult"` 必须配 `onlySkills`** —— 否则全技能倍率暴涨
2. **`p2` 必须含属性名** —— HTML 用 `includes(elem)` 判断属性加成
3. **`ECHOES[].name` 不能重复** —— HTML 靠它去重
4. **`SET_4C`/`SET_3C` 的 key 是拼音 id**，不是中文名
5. **`zone:"res"` 减抗填负数**（`-0.10`）
6. **`dur:999` = 常驻**；其余是持续秒数
7. **「目标受到…」→ `vuln`**；「造成的伤害加深」→ `deep`；两者别混
8. **`wt` 只用五个合法值**：臂铠/迅刀/长刃/音感仪/佩枪；`长剑`、`长刀`、`handgun` 都会让武器查询落空
9. **武器品质只信稀有度，面板统一 Lv90**；不要用白值猜星级，也不要把旧 DB2 的 84 把当现行 124 把
10. **技能名 ≠ 伤害类型**；`type` 必须读官方「为 XX 伤害」明文，不能按名称前缀推断
11. **Lv10 倍率取 `skillInfo.array[9]`**（nanoka `rate_lv[9]`），不是等级表末位

---

# 五、数据口径出处

| 口径 | 原文/现状出处 |
|---|---|
| 稀有度、Lv90、×12.5 / ×4.5、`wt`、`type`、`array[9]` | `git show 5573e133:_docs/数据源核对与踩坑记录.md` §一~§四、§六（原文件 6,155 B；本轮先吸收再归档） |
| 现行 124 把、类型/星级分布、DB2 为空 | `data/武器-数据.js`（起点 `5573e133` 实测） |
| 旧 DB2 84 把归档与清空理由 | `_docs/archive/武器DB2-归档说明.md`、`_docs/archive/武器DB2-84把-归档.json` |
| 角色 `wt` 现状（丹瑾=迅刀；全为五个合法值） | `data/角色-面板.js`（起点 `5573e133` 实测） |
