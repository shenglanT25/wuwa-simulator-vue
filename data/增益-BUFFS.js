// 增益数据 BUFFS（P2c：从 鸣潮伤害模拟器.html 搬出，纯数据，无逻辑）
// 字段说明见 重构设计\02-数据契约.md 第 2 节
//
// ★ v458（M2d 乘区族回扫）：**「伤害提升/伤害加成提升」≠「倍率提升」**，两批条目一起改正。
//   判据（项目已成文，三处，不是本批新发明的口径）：
//     · `机制交流\术语约定.md` §3.3 正例「造成的伤害提高 10%」／反例「衍射伤害提高」（要属性）；
//       §3.4 反例明写「共鸣解放**倍率** +130%（倍率）」；§5「倍率提升·乘性 → zone:"mult"」正例只有一条
//       「该技能**倍率**提高 50%」；
//     · `_scripts\dump_chains.py:40`（每条共鸣链接入都跑过的生成器口径）＋产物
//       `_docs\共鸣链原文汇总.md:6`：「伤害提升/加成→增伤 · **倍率提升→倍率**」。
//   落点选择沿用既有写法（**增伤侧按限定语选区**，D156 判据同源）：
//     点名具体技能 → `zone:"dmg"` + `onlySkills`（先例 `xk_talent_z21`/`ch__3_deep_37`/`mo_c6_dmg`/
//     `ls_c6_dmg`/`da_c5_dmg`/`yy_c2_dmg`）；技能类型名 → `zone:"skill"`+`type`（先例 `ch__3_skill_55/56`
//     凌阳 C3 同角色同措辞、`ch__5_skill_33` 布兰特 C5、`chun_t_skill` 椿固有）；属性名 → `zone:"elem"`+`elemType`
//     （先例 `chun_t_elem`、`suo_gy_elem`）。本批 14 条全部是**点名具体技能**那一型，故一律 `zone:"dmg"`。
//   ⚠ 这批条目的 `name` 原先被改写成「倍率+X%」（例：原文「的伤害提升95%」→ name「释羽倍率+95%」），
//     所以「按名字回查原文」必然看不见 —— 与 v454 §0 盲区 7 同一失效模式。本批 name 一并改回原文措辞。
//   改动清单（13 静态 + 1 动态 `yh_combo` 在 `data\机制-状态.js`）、逐条原文与数字差见
//   `_work\v458-乘区族回扫.md`；反向自证与断言 = `_scripts\test-engine.mjs` **C481**。
window.DATA_BUFFS = [
  // —— 赞妮自身 ——
  // ★ v390 B12：`zan_bp`（攻击+12%）/ `zan_bc`（暴击+8%）已删 —— 突破属性改由引擎 `brkOf()` 统一读
  //   `data\角色-面板.js` 的 `CHAR_DB`（bAtk/bCrit/bCdm/bEl/bLife/bDef），不再按角色写增益（否则双算）。
  { id:"zan_dmg", chr:"zan", chain:1, skills:["e11", "e12"], forChr:["zan"], dur:14, zone:"elem", elemType:"衍射", value:0.50, name:"赞妮1链·衍射+50%(集中压制/破袭反击后14s)", who:"赞妮" },
  // ★ v427（D2 · gndeep 旧字段下线）：`zone:"gndeep"` → `zone:"effectdeep"` + `effect:"光噪效应"`（新写法，
  //   与 `ls_c2_gndeep`/`ls_yy_gndeep` 同一套；旧字段只对 `sd.effect === "光噪效应"` 的命中有意义，新写法把效应名写成同一个全名 → 等价）。
  { id:"zan_deep",chr:"zan", skills:["e11"], dur:14, zone:"effectdeep", effect:"光噪效应", value:0.20, name:"赞妮斩棘·光噪加深20%(仅光噪效应,集中压制后14s)", who:"赞妮" },
  { id:"zan_aa",  chr:"zan", chain:2, skill:"任意", forChr:["zan"], dur:999, zone:"crit", value:0.20, name:"赞妮2链·暴击+20%", who:"赞妮" },
  { id:"zan_atk", chr:"zan", chain:4, skill:"变1",     dur:30,  zone:"atk",  value:0.20, team:true, name:"赞妮4链·全队攻击+20%(变奏后30s)", who:"赞妮" },
  // —— 赞妮倍率类共鸣链（按角色档案）——
  { id:"zan_c2_mult", chr:"zan", chain:2, skills:["e11","e12"], onlySkills:["e11","e12"], dur:999, zone:"mult", value:0.80, name:"赞妮2链·集中压制/破袭反击倍率+80%", who:"赞妮" },
  { id:"zan_c5_mult", chr:"zan", chain:5, skill:"r01", onlySkills:["r01"], dur:999, zone:"mult", value:1.20, name:"赞妮5链·重燃(解放第一段)倍率+120%（乘算 → 318.52×2.2=700.74）", who:"赞妮" },
  { id:"zan_c6",  chr:"zan", chain:6, skill:"z11", onlySkills:["z11", "z12", "z13", "z15"], dur:999, zone:"mult", value:0.40, name:"赞妮6链·重斩四技能倍率+40%", who:"赞妮" },
  // —— 菲比（辅助·告解）——
  { id:"fei_res", chr:"fei", skill:"延1",     dur:30,  zone:"res", elemType:"衍射",  value:-0.10,team:true,name:"菲比告解延奏·衍射抗-10%(30s)", who:"菲比" },
  { id:"fei_deep",chr:"fei", skill:"延1",     dur:30,  zone:"effectdeep", effect:"光噪效应", value:1.00, team:true,name:"菲比告解延奏·光噪加深100%(仅光噪效应,30s)", who:"菲比" },
  { id:"fei_elem",chr:"fei", chain:5, skill:"变1",     dur:15,  zone:"elem", elemType:"衍射", value:0.12, name:"菲比5链·衍射+12%(变奏后15s)", who:"菲比" },
  // —— 守岸人 ——
  // ★ v381（50 号 P1，用户 2026-11-17 拍板「按原文」）：星域双暴改为**按共鸣效率换算**，不再直接给上限。
  //   原文逐字（_scripts\_appfeng-cache\1505.json skill[3] 共鸣解放·终末回环）：
  //     深潜星域：「…附近队伍中所有角色暴击提升：守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%。」
  //     解限星域：「…附近队伍中所有角色暴击伤害提升：守岸人自身每0.1%共鸣效率计算为0.01%暴击伤害提升，上限25%。」
  //   换算方向 = 越高越好：暴击% = ER%/0.2×0.01 = ER%×0.05（上面两个上限在 ER=250% 时才打满）；
  //     爆伤% = ER%/0.1×0.01 = ER%×0.1（同样 ER=250% 打满）。
  //   → 数值不写死：引擎（TL.triggerBuffs 的 erConv 分支）在触发时刻读 panelEROf() 换算并 min(上限)，
  //     口径 = 基础100% + 武器副词条 + 声骸副词条 + 套装/`zone:"er"` 增益（含下面那条【自我引力】）+ 手动值。
  // ★ v382：**三段递进**（浅析 → 深潜 → 解限）落地，`starStage` = 「要第几段才生效」：
  //   原文 ②深潜「…所有角色**暴击**提升…」／③解限「…所有角色**暴击伤害**提升…」，且③继承①②
  //   ⇒ 暴击要第 2 段（1 次队伍变奏）、爆伤要第 3 段（2 次队伍变奏），不再由共鸣解放一步给满。
  //   窗口不再由本条目自己的 dur 决定 —— 引擎把它们绑在星域窗口上（r01 展开，30 秒；1 链 +10 秒 = 40 秒），
  //   段位不到则「挂着但不生效」（gated），详见引擎 v382 段与 机制交流\52 号。
  //   ★ v415 迁移批 4-1：**段位门槛已从本文件搬走**（条目不再带 `starStage`）——
  //     现在由 `data\机制-状态.js` 的 `window.DATA_FIELDS` 声明（`gate:{shou_crit:2, shou_cdm:3, …, shou_c2_atk:1}`），
  //     引擎 = `Mech.fieldGate()`（窗口改写 + gated）。本文件只剩「数值 + 触发技能」（`erConv` 的换算也在这里）。
  //     为什么要搬：门槛是**队伍场地的属性**，不是这条 buff 的属性（80 号 §4 的 D65/D67）。
  //   ★ 触发点只留 `r01`（共鸣解放·终末回环）：原文星域**只**由共鸣解放展开，延奏（延1 双联合相）
  //     不展开星域（它的「全伤害加深15%」是另一条 `shou_deep`）→ v382 起延1 不再触发这几条。
  { id:"shou_crit",chr:"shou",skill:"r01", dur:30, zone:"crit", value:0, erConv:{per:0.2, gain:0.01, cap:12.5},team:true,name:"守岸人星域(深潜)·全队暴击+{v}%(每0.2%ER→0.01%,上限12.5%;守岸人ER{er}%)",nameTpl:"守岸人星域(深潜)·全队暴击+{v}%(每0.2%ER→0.01%,上限12.5%;守岸人ER{er}%)", who:"守岸人" },
  { id:"shou_cdm", chr:"shou",skill:"r01", dur:30, zone:"cdm", value:0, erConv:{per:0.1, gain:0.01, cap:25}, team:true,name:"守岸人星域(解限)·全队爆伤+{v}%(每0.1%ER→0.01%,上限25%;守岸人ER{er}%)",nameTpl:"守岸人星域(解限)·全队爆伤+{v}%(每0.1%ER→0.01%,上限25%;守岸人ER{er}%)", who:"守岸人" },
  // 固有【自我引力】（1505.json skill[7]）：「队伍中登场角色处于星域生效范围内时，守岸人共鸣效率提升10%，
  //   若漂泊者处于同一编队中，漂泊者共鸣效率提升10%。」→ 只记守岸人自己那条（漂泊者那条只影响漂泊者，不进本模型伤害）；
  //   走 zone:"er"（面板 ER 专用，不进直伤乘区），窗口与星域一致（r01 展开 30 秒，1 链 40 秒）——
  //   深潜/解限 只存在于星域期间，所以换算时这条必然同时在生效列表里。49 号 §6 P1「算不算自我引力」的分歧：
  //   按原文「守岸人自身每 0.2% 共鸣效率」= 当时的实际面板 ER → **算**。星域第一段（浅析）就已生效 → starStage:1。
  //   ★ 段位门槛（原 `starStage:1`）v415 起在 `window.DATA_FIELDS` 的 `gate` 里声明。
  { id:"shou_pass_er", chr:"shou", skill:"r01", dur:30, zone:"er", value:0.10, name:"守岸人固有·自我引力 星域内共鸣效率+10%", who:"守岸人" },
  { id:"shou_deep",chr:"shou",skill:"延1",    dur:30,  zone:"deep", value:0.15, team:true,name:"守岸人延奏·全队全伤加深15%(30s)", who:"守岸人" },
  // 穗穗延奏【渌水盈盈】（_scripts/_appfeng-cache/1110.json /skill/5/des）：
  // 原文「队伍中的角色全伤害加深25%，持续30秒。」；与 shou_deep 同型，zone 为 deep。
  { id:"ss_yanzou_deep",chr:"穗穗",skill:"延1", dur:30, zone:"deep", value:0.25, team:true,name:"穗穗延奏·全队全伤加深25%(30s)", who:"穗穗" },
  // —— 菲比共鸣链（对齐 Excel 3号位链数加成：2链加深+120%、4链减抗+10%）——
  { id:"fei_c2_deep", chr:"fei", chain:2, skill:"延1", dur:30, zone:"effectdeep", effect:"光噪效应", value:1.20, team:true, name:"菲比2链·光噪效应伤害加深额外+120%(30s)", who:"菲比" },
  { id:"fei_c4_res",  chr:"fei", chain:4, skills:["a01", "a02", "a03", "a11", "a12", "a13", "a14", "s1", "s2", "z01"], dur:30, zone:"res", elemType:"衍射", value:-0.10, name:"菲比4链·普攻/闪避命中衍射抗-10%(30s)", who:"菲比" },
  { id:"fei_c6_atk",  chr:"fei", chain:6, skill:"e01", dur:20, zone:"atk", value:0.10, name:"菲比6链·召唤镜之环时攻击+10%(20s)", who:"菲比" },
  // —— 套装 / 天赋 / 队友加成（逐条对齐 Excel《赞菲守（赞）》第4~19行来源表）——
  { id:"zan_talent_elem", chr:"zan",  skill:"任意", dur:999, zone:"elem", elemType:"衍射",  value:0.12,  name:"赞妮天赋重击页·衍射+12%(常驻)", who:"赞妮" },
  // ★ v469（经理派单 A-1）：此间永驻之光 p5 的**第二半**逐字（`data\声骸-套装.js:26`）：
  //   「攻击**存在10层**【光噪效应】的敌人时，自身衍射伤害加成提升15%，持续15秒。」
  //   v468 及以前这条写成「技能白名单触发即给」（`skills:[z11,z12,z13,z15,e11,延1]`），**不判目标层数**
  //   ⇒ 目标身上 0 层也白吃 15%（与 v468 ⑤ 给菲比修的是同一句话、同一个病灶，派单 A 就是把这条同族补齐）。
  //   本批改成 `onStack:{ effect:"光噪效应", min:10 }`（与 `yongzhu_p5b_菲比`／`ydrgzl_p5b` 读层数**同一原语**，
  //   D156 判据同源）—— 原文那半句**没点名技能**（「攻击存在10层的敌人时」）⇒ 判据只有层数这一条。
  //   ⚠ **必须删掉 `skills`**：`Engine.Buff.isActive` 的非通配分支顺序是
  //     `if (b.onEffect) return …` → `if (b.onStack) return …` → `return hitSkill…`
  //   ⇒ 留着 `skills` 就是「存而不读」的死字段（D247 / v468 实测陷阱）。
  //   ★ 语义仍是「**触发即开 15 秒窗**」（`dur:15` 窗口，不是逐击过滤）：窗口一旦被满足层数的那一击打开，
  //     之后 15 秒内的所有命中都吃 —— 与 p5 另一半（crit）同一套窗口语义。
  // ★ v474（112 号 J-30 · 经理裁决 A）：本条的 **elem 半条**已收敛为通用条目 `yongzhu_p5b_{chr}`
  //   （`chr:"*"` + `wear:true` + id 模板；触发判据 `onStack:{光噪效应,min:10}` 一字未动，v469 的读法保留）。
  //   收敛前是三条逐穿戴者复制：`zan_set5_elem`（赞妮）／`cjyd_p5b`（漂泊者-衍射）／`yongzhu_p5b_菲比`（菲比），
  //   三者的 `fromSet/onStack/dur/zone/elemType/value/name` 逐字相同，只有 `chr` 与历史 id 不同。
  //   ⚠ 账本 id 因此改名（`zan_set5_elem`／`cjyd_p5b` 是历史命名，模板逐字复现不出来）⇒ 重锁留痕、数字一位不动。
  //   ⚠ crit 半条（`zan_set5_crit`／`cjyd_p5a`／`yongzhu_p5a_菲比`）**不合并**：三个白名单逐角色不同
  //     （赞妮 6 条／光主 3 条／菲比 3 条，无法用类型词表达）⇒ 按经理裁决「保留逐角色条目」。
  // ★ parallel/l（2026-12-05）：`zan_set5_crit` 的旧技能白名单已删除，改由
  //   `DATA_STATES_GENERIC` 的 `yongzhu_p5_crit_ember` 按【烈阳余烬】层数开/刷新 15 秒窗。
  //   读点 = `hit/afterEffects`：逐层 6 秒衰减之后、队友光噪转化之后、主伤害之前；
  //   触发后本击即吃，后续仍有余烬的命中刷新到 t+15，余烬归零后不再刷新。
  //   赞妮本人没有附加光噪的通路 ⇒ 不能把她自己的技能施放当触发条件。
  { id:"shou_echo_atk",   chr:"shou", skill:"任意", dur:999, zone:"atk",   value:0.10, team:true, name:"守岸人声骸·全队攻击+10%(常驻)", who:"守岸人" },
  { id:"shou_c2_atk",     chr:"shou", chain:2, skill:"r01", dur:30, zone:"atk", value:0.40, team:true, name:"守岸人2链·浅析星域内全队攻击+40%", who:"守岸人" },
  // v356 去双算：隐世回光 p5 / 星序协响「治疗时」由 ①sd.heal 动态 set_yin_atk_*（全治疗技能）
  // 与 ②weaponResoBuffs() 的 wp:shou:0 统一产生；这两条静态副本会各多算一次，已删除。
  // v380 B7 **删除** `shou_edeep`（原名「守岸人天赋·衍射加深15%(常驻)」）—— 24 号 §3 的待核疑点结案：
  //   逐字核 _scripts\_appfeng-cache\1505.json 全部 16 条技能 + mingzuo C1~C6 + 3 条固有，
  //   **没有任何一条写「衍射伤害加深」**；唯一带「加深」的是延奏技能 双联合相：
  //   「队伍中的角色全伤害加深15%」→ 那条已由 `shou_deep`（zone:"deep"，team）实现。
  //   → 本条既无原文依据、又把「全伤害加深」重复算了第二次、属性还写成了衍射（elemdeep 且无 elemType 过滤，等于全属性）。
  //   实测：今折守 1,190,900 → 1,186,847（−4,052.642），只有守岸人自己 8 行变（逐条见 49 号 §3）。
  //   详见 机制交流\49-B7收口报告.md §3 与 24 号 §3。
  { id:"fei_echo_elem",   chr:"fei",  skill:"任意", dur:999, zone:"elem", elemType:"衍射",  value:0.10,  name:"菲比声骸·衍射+10%(常驻)", who:"菲比" },
  { id:"fei_set_atk",     chr:"fei",  fromSet:"qingyun", skill:"延1",   dur:15,  zone:"atk",   value:0.225, forNext:true, name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"菲比", scope:"onfield"},
  // v356 去双算：和光回唱「延奏后光噪加深」由 weaponResoBuffs() 的 wp:fei:1 产生，静态副本已删。
  // —— 椿（湮灭主C，固有技能 + 套装 + 武器）——
  { id:"chun_t_elem",  chr:"chun", skill:"任意", dur:999, zone:"elem", elemType:"湮灭",  value:0.15, name:"椿固有·温床 湮灭+15%(常驻)", who:"椿" },
  { id:"chun_t_skill", chr:"chun", skill:"任意", dur:999, zone:"skill", type:"普攻", value:0.15, name:"椿固有·侵占 普攻+15%(常驻)", who:"椿" },
  // ★ v474（112 号 J-30 · 经理裁决 A「接受账本 id 改名 + 重锁」）：沉日劫明 5 件套 **2 条 → 1 条通用条目**。
  //   原两条（v467 逐穿戴者复制）：`chun_set5`（chr:"chun"，19 条技能白名单）／`chenri_p5_丹瑾`（chr:"丹瑾"，10 条）。
  //   原文 p5 逐字（`data\声骸-套装.js`）：「使用**普攻或重击**时，湮灭伤害提升7.5%，该效果可叠加4层，持续15秒。」
  //   ⇒ 触发面**没有点名技能**，只有「普攻或重击」这一条类型词 ⇒ 用类型词表达是**原文口径更近**的写法。
  //   等价性（枚举实测，v474 §2.1）：`DATA_SKILLS_DB` 里两角色的
  //     「伤害类型 ∪ 施放类型」命中 {普攻,重击} 的技能集合 = 各自白名单
  //     —— 椿 **19/19**、丹瑾 **10/10**（双向差集都是空；含 椿 a11/a26/a31/a32 是 `type:普攻`+`castTypes:共鸣技能`、
  //       丹瑾 z11/z12/z21/z22 是 `重击`+`castTypes:重击`、椿 z1 是 `type:普攻`+`castTypes:重击`）。
  //   ⚠ 账本 id **必变**（`chun_set5` 是历史命名，模板逐字复现不出来）⇒ 12 张卡账本漂、**数字一位不动**
  //     （v474 §3 实测）；按经理裁决走 `--relock=pending --reason=账本id改名（J-30/J-31）` + `oldValues` 留痕。
  //   ⚠ 为什么用 `wear:true` 而不是裸 `chr:"*"`：裸通配的触发退化成「队里有人穿」（v465 实测白吃），
  //     `wear` 把它收成「**本次施放者本人穿**」（v472）；命中遍再由 `selfSetOnly()` + 实例归属
  //     （`Engine.Buff.selfSetOwnedBy`，v474 J-31）挡非本人。
  { id:"chenri_p5_{chr}", chr:"*", wear:true, fromSet:"chenri", skill:"普攻", triggerTypes:["普攻", "重击"], dur:15, zone:"elem", elemType:"湮灭", value:0.30, name:"沉日劫明5件套·湮灭+30%(普攻/重击后15s)", who:"套装"},
  // v356 去双算：裁春「普攻+10%/层×3 + 顶层普攻+40%」由 weaponResoBuffs() 生成，静态 70% 副本已删。
  // —— 椿共鸣链（对齐 Excel 主C链数加成：1链爆伤+28%、3链攻击+58%、4链普攻+25%）——
  { id:"chun_c1_cdm", chr:"chun", chain:1, skill:"变1", dur:18, zone:"cdm", value:0.28, name:"椿1链·变奏后暴击伤害+28%(18s)", who:"椿" },
  // ★ B0（2026-12-11 · W-06）：`chun_c3_atk`（dur:999 常驻 +58%）与 `chun_c6_mult`（酣梦额外 +150%）
  //   两条静态条目已删 —— 现在由 `DATA_STATES.椿` 的声明式窗口唯一提供：
  //     · C3 的 +58% = 含苞窗内 buff（id 仍叫 `chun_c3_atk`，**只有**含苞期间存在）
  //     · C6 的「酣梦提升至250%」= 含苞 buff 的 base 2.5（改前 50% 基础完全没建、静态只补了 150%）
  { id:"chun_c4_skl", chr:"chun", chain:4, skill:"变1", dur:30, zone:"skill", type:"普攻", value:0.25, team:true, name:"椿4链·变奏后全队普攻伤害+25%(30s)", who:"椿" },
  { id:"chun_c2_mult",chr:"chun", chain:2, skill:"a31", onlySkills:["a31"], dur:999, zone:"mult", value:1.20, name:"椿2链·一日花倍率+120%（乘算 → 1262.45×2.2=2777.39）", who:"椿" },
  { id:"chun_c5_mult",chr:"chun", chain:5, skill:"变1", onlySkills:["变1"], dur:999, zone:"mult", value:3.03, name:"椿5链·变奏倍率+303%（乘算 → 198.81×4.03=801.24）", who:"椿" },
  // ★ B0（2026-12-11 · W-06）：`chun_c6_mult`（酣梦额外 +150%）已删 —— 酣梦的 250% 由
  //   `DATA_STATES.椿` 的含苞 buff 唯一提供（改前 50% 基础没建，静态只按「额外 +150%」近似；本批按原文「提升至250%」）。
  // —— v380 B7：椿 C3 / C5 按 1603.json mingzuo 原文补齐「倍率」那半 ——
  //   C3「一根荆棘胜过千颗花种」：「共鸣解放**芳华绽烬**伤害倍率提升50%；含苞状态期间，椿的攻击提升58%」
  //     攻击那半早就有（chun_c3_atk 0.58），**芳华绽烬（r1）倍率 +50% 一直缺**。
  { id:"chun_c3_mult",chr:"chun", chain:3, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:0.50, name:"椿3链·共鸣解放芳华绽烬倍率+50%（r1）", who:"椿" },
  //   C5「将那无限置于你的手掌」：「变奏技能八千春秋伤害倍率提升303%；**延奏技能缠绕伤害倍率提升68%**」
  //     变奏那半早就有（chun_c5_mult），延奏缠绕 +68% 缺（延1 基础 329% → 552.72%）。
  { id:"chun_c5_out", chr:"chun", chain:5, skill:"任意", onlySkills:["延1"], dur:999, zone:"mult", value:0.68, name:"椿5链·延奏缠绕倍率+68%（延1 329→552.72）", who:"椿" },
  // ⚠ 仍未建模（拍板项 P4/P5，见 49 号 §6）：①【含苞状态】酣梦「常态攻击/蔓舞/烬华/旋舞/偿赎/红椿盛绽/黯蕊猎心
  //   伤害倍率提升50%，红椿·蕾每层再+5%（上限+50%）」—— 数据里没有这条基础 50%，6 链的 +150% 只覆盖「额外」那半；
  //   ②C6 永生花之后「酣梦提升至250%」的抬升未建（同样缺含苞状态窗口 + 蕾层数）。
  // —— 洛可可（湮灭副C：全队固定攻击 + 延奏加深）——
  { id:"lok_q_atkfix", chr:"lok",  skill:"r1", dur:30, zone:"fixAtk", value:200, team:true, name:"洛可可解放·全队+200固定攻击(30s)", who:"洛可可" },
  { id:"lok_yy_deep",  chr:"lok",  skill:"延1", dur:14, zone:"elemdeep", elemType:"湮灭", value:0.20, forNext:true, offOnLeave:"afterEnter", name:"洛可可延奏·湮灭加深20%(14s)", who:"洛可可" , scope:"onfield"},
  { id:"lok_yy_skdeep",chr:"lok",  skill:"延1", dur:14, zone:"skilldeep", type:"普攻", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"洛可可延奏·普攻加深25%(14s)", who:"洛可可" , scope:"onfield"},
  { id:"lok_set_atk",  chr:"lok",  fromSet:"qingyun", skill:"延1", dur:15, zone:"atk",   value:0.225, forNext:true, name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"洛可可" , scope:"onfield"},
  // ★ v378 B6：C1 全条**没有伤害数值**（回 100 点【想象力】/ 回 10 点协奏能量 / 免疫打断）——
  //   只登记「免疫打断」，且只能用 utility+state（引擎在 onlySkills 过滤**之前**收 utility state，
  //   写 onlySkills 完全无效，别加）。另两项没有任何通道：想象力未建模、BUFFS 无协奏能量乘区 → 登记未建模。
  { id:"lok_c1_interrupt", chr:"lok", chain:1, skill:"e1", dur:999, zone:"utility", state:"interrupt", who:"洛可可",
    name:"洛可可1链·共鸣技能后普攻幻想照进现实免疫打断(原文未给时长，常驻近似)" },
  // —— 今汐（衍射主C·共鸣技能）——
  // ★ v384 B9：逐条对 1304.json 原文核（见 机制交流\54-B9收口报告.md §2）
  //   · C5「共鸣解放移岁诛邪伤害倍率提升120%」→ 原文指的是**移岁诛邪 r1**，
  //     旧条目挂在 e41（惊龙破空·熠日 = 共鸣技能）上 ⇒ 挂错技能（本批改正，行为无变化：链 5 起才生效，
  //     预设队 chain=0）; zone:"mult" = mult ×(1+1.2) = ×2.2（「倍率提升120%」的正确语义）
  //   · C4「施放共鸣解放移岁诛邪**或**共鸣技能惊龙破空时，附近队伍中所有角色全属性伤害加成提升20%」
  //     → 触发点补 r1；「全属性伤害加成」是属性增伤（不是全伤），按 elemType:"ALL" 写（加算池同一格，数字不变）
  //   · C6「共鸣技能惊龙破空伤害倍率提升45%，**消耗【韶光】时带来的倍率增加效果额外提升45%**」
  //     → 拆两条：e41/e42 的 mult +45%；`resBoost` 0.45 把「每点韶光 +44.54%」整体 ×1.45
  { id:"jin_t_elem",  chr:"jin", skill:"任意", dur:999, zone:"elem", elemType:"衍射",  value:0.20, name:"今汐固有·沐光 衍射+20%(常驻)", who:"今汐" },
  { id:"jin_pass_ning", chr:"jin", skill:"变1", onlySkills:["变1"], dur:999, zone:"mult", value:0.50, name:"今汐固有·凝神 变奏·蟠龙清辉伤害倍率+50%(常驻)", who:"今汐" },
  { id:"jin_c4_dmg",  chr:"jin", chain:4, skills:["e41","r1"], dur:20, zone:"elem", elemType:"ALL", value:0.20, team:true, name:"今汐4链·移岁诛邪/惊龙破空后全队全属性伤害加成+20%(20s)", who:"今汐" },
  { id:"jin_c5_mult", chr:"jin", chain:5, skill:"r1", onlySkills:["r1"], dur:999, zone:"mult", value:1.20, name:"今汐5链·移岁诛邪伤害倍率+120%（×2.2）", who:"今汐" },
  { id:"jin_c6_mult", chr:"jin", chain:6, skills:["e41","e42"], onlySkills:["e41","e42"], dur:999, zone:"mult", value:0.45, name:"今汐6链·惊龙破空(熠日/炳星)伤害倍率+45%（×1.45）", who:"今汐" },
  { id:"jin_c6_res",  chr:"jin", chain:6, skills:["e41","e42"], onlySkills:["e41","e42"], dur:999, zone:"resBoost", value:0.45, name:"今汐6链·消耗韶光的每点倍率加成额外+45%", who:"今汐" },
  // C2「绒雪凝屏息：处于非战斗状态大于4秒时，回复50点【韶光】，每4秒只生效1次」——**非战斗**回复，
  //   不进任何伤害乘区（与洛可可 C1 同口径：登记 utility，matrix 里 C2 由「缺」变「条」）
  { id:"jin_c2_util", chr:"jin", chain:2, skill:"任意", dur:999, zone:"utility", state:"resource", who:"今汐",
    name:"今汐2链·非战斗>4秒回50点韶光(不进伤害)" },
  // ★ v390 B12：`jin_bp_atk` / `jin_bp_crit`（今汐突破·攻击+12%/暴击+8%）已删 → 引擎 `brkOf()` 统一接线
  // ★ v468（112 号 §7.3-① 经理裁决 = 修）：原文（`data\声骸-套装.js:10`，来源 = 库街区官方 WIKI 合鸣 `catalogueId=1219`，
  //   抓取时间未记）p5 逐字：「使用变奏技能登场时，衍射伤害提升30%，持续15秒。」
  //   —— **没有「队伍中角色」这半句**（对照同族 `shou_c2_atk`「浅析星域内**全队**攻击+40%」/`zhe_c4_atk`「**全队**攻击+20%」
  //   都明文写了队伍）⇒ 主语是**使用者自己**。v467 登记项：这里挂了 `team:true`（今汐变1 之后整队吃 30%），
  //   属「按原文收窄、撤销虚高」，不是削弱角色。判据同源 D214（措辞↔落区）＋ D243（成对卡鉴别点是绝对值）。
  { id:"jin_set5",    chr:"jin", fromSet:"fuxing", skill:"变1", dur:15, zone:"elem", elemType:"衍射", value:0.30, name:"浮星祛暗5件套·变奏登场衍射+30%(15s)", who:"今汐" },
  // —— 漂泊者-衍射（光主）· B11 收口 v389 ——
  //   原文（_scripts\_appfeng-cache\1501.json）：
  //     C1【始源纪行】「施放共鸣技能**浮声千斩**或共鸣技能**浮声千斩·旋音**时，漂泊者的暴击提升15%，持续7秒。」
  //     C6【长路归鸣】「共鸣技能**浮声千斩**或共鸣技能**浮声千斩·旋音**命中目标时，目标衍射伤害抗性降低10%，持续20秒。」
  //   ★ 两条原文都点名两个技能：浮声千斩 = e01（共鸣技能本体）；浮声千斩·旋音 = e11（旋音本体）+ e12（旋音飞轮·
  //     同一次施放的两跳）。旧条目只写 e11/e12 → **e01 从来没吃到过**（B11 补）。
  { id:"lum_c1_crit", chr:"漂泊者-衍射", chain:1, skills:["e01","e11","e12"], dur:7, zone:"crit", value:0.15, name:"光主1链·始源纪行·暴击+15%(7s)", who:"漂泊者-衍射" },
  { id:"lum_c6_res", chr:"漂泊者-衍射", chain:6, skills:["e01","e11","e12"], dur:20, zone:"res", elemType:"衍射", value:-0.10, team:true, name:"光主6链·长路归鸣·衍射抗-10%(20s)", who:"漂泊者-衍射" },
  //   固有【屏息】「普攻**浮声千斩·回声**的伤害提升60%」→ 回声两段 a11/a12 ×1.6（此前全库 0 条目）
  // ★ v458 M2d A-01｜原文逐字（1501.json skill[6] 固有【屏息】）「普攻浮声千斩·回声的**伤害提升**60%。」
  //   原文没有「倍率」二字 → 增伤侧；点名具体技能（浮声千斩·回声 = a11/a12）→ `zone:"dmg"` + `onlySkills`。
  //   ⚠ 她**在** 赞菲光 预设队（sub2）⇒ 本条改落区会动 plan_zanfei 基线（Wu 2026-11-23 拍板「按原文修正 + 重定基线常量」）。
  { id:"lum_pass_pingxi", chr:"漂泊者-衍射", skill:"任意", dur:999, zone:"dmg", value:0.60, onlySkills:["a11","a12"], name:"光主固有·屏息·浮声千斩·回声伤害提升60%", who:"漂泊者-衍射" },
  //   固有【静聆】「施放重击**鸣奏**后，漂泊者的攻击提升15%，持续5秒。」→ 触发点 z11（重击·鸣奏）
  { id:"lum_pass_jingling", chr:"漂泊者-衍射", skill:"z11", dur:5, zone:"atk", value:0.15, name:"光主固有·静聆·鸣奏后攻击+15%(5s)", who:"漂泊者-衍射" },
  // —— v311：光主6链 ——

  // —— 守岸人（共用，见上方 shou_* 条目）——
  // —— 折枝（副C2·协同辅助）——
  { id:"zhe_set_atk", chr:"zhe", fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"折枝" , scope:"onfield"},
  { id:"zhe_yy_skdeep", chr:"zhe", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣技能", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"折枝延奏·主C共鸣技能伤害加深+25%(14s)", who:"折枝" , scope:"onfield"},
  { id:"zhe_c4_atk",  chr:"zhe", chain:4, skill:"r1", dur:30, zone:"atk", value:0.20, team:true, name:"折枝4链·虚实境趣后全队攻击+20%(30s)", who:"折枝" },
  // ★ Q-12/C653：旧 `zhe_c6_atk`（变1 后全队攻击+20%/20s）无原文依据，已删。
  // 1105.json C6【传移摹写】只有「神来之笔/极意·神来之笔 → 额外白鹤，120% 神来之笔伤害，此次为普攻伤害」；
  // 真 C6 由 DATA_STATES.折枝 rules 的 append（e11 / 357.864%）实现，不在静态 BUFFS 重复加攻。
  // ============================================================
  //  效应触发型套装（chr:"*" = 装备该套装的任意角色；靠 fromSet 过滤）
  // ============================================================
  // 此间永驻之光（光噪）—— v447（D03 套装 id 双轨收敛）：fromSet 一律用套装表真实 id yongzhu（原 cjyd 是孤儿）
  //   · 2件套「衍射+10%」原 cjyd_p2 已删：与长路启航之星同口径（v356 先例，见下方 clqz 注释），
  //     由 echoBonus() 通用通道按装备者属性统一加（set.p2 含角色属性 → +0.10），手写常驻条会双算。
  //   · 5件套两条保留、锁 chr:"漂泊者-衍射"（光噪效应触发）；赞妮的同套装 5件套走 zan_set5_elem/crit
  //     （技能白名单触发，fromSet 本就是 yongzhu）——两条通路触发判据不同，不合并、不互串（C461 守）。
  //   · id 前缀 cjyd_ 是历史命名（进账本 buffIds，改名会动指纹账本），保留；旧存档 cjyd 由引擎 SET_ID_ALIAS 归一。
  // ★ v468（112 号 §7.3-② 经理裁决 = 修）：触发判据从 `onEffect:"光噪效应"` 粗判据改成**技能白名单**。
  //   原文（同 `data\声骸-套装.js:26` p5）那半句是「**角色**为敌人添加【光噪效应】时，自身暴击提升20%」——
  //   主语是**使用者自己**；而 `onEffect` 的判据（`html:3155`）写的是
  //   `chrSame(b.chr, ev.chr) && (canApplyEffect(ev.chr, 效应) || ctx.appliedEffects.has(效应))`，
  //   后半句 = 「本场战斗里**任何人**施加过这个效应」⇒ **队友（赞妮）施加的光噪替光主开门**，
  //   光主随后任何技能都白吃 +20% 暴击/+15% 衍射（v467 §7 登记项②，判据同源 D242）。
  //   白名单来源 = 逐字核 `_scripts\_appfeng-cache\1501.json`（光主真正施加光噪的两个技能）：
  //     · skill[2] 万物微尘／共鸣技能·浮声千斩·旋音「…造成衍射伤害，此次伤害为共鸣技能伤害，
  //       **并附加2层【光噪效应】**」→ `e11`（旋音本体）＋ `e12`（旋音飞轮，同一次施放的另一跳）
  //     · skill[3] 回响奏鸣／共鸣解放「…造成衍射伤害，**附加6层【光噪效应】**」→ `r1`
  //   ★ 实测**数字影响 0**（plan_zanfei 逐位相同）：不是结构性 0，而是**窗口覆盖** ——
  //     赞菲光轴里光主的每一击都落在最近一次 e11/e12/r1 的 15 秒窗内（逐击核过，见报告 §3）。
  //   ★ 判据卡：`comp/赞妮~漂泊者-衍射/a02/mateNoise`（赞妮 z11 施加光噪 → 光主 a02 必须**不吃**，
  //     吃/中侧 == 对照侧、精确 ×1；退回粗判据会变 ×1.114692 ⇒ 卡判红）。
  { id:"cjyd_p5a", chr:"漂泊者-衍射", fromSet:"yongzhu", onEffect:"光噪效应", realAttach:"self", dur:15, zone:"crit", value:0.20, name:"此间永驻之光5件套·暴击+20%(添加光噪效应15s)", who:"套装" },
  // ★ v469（经理派单 A-2）：p5 的**第二半**（与赞妮 `zan_set5_elem`、菲比 `yongzhu_p5b_菲比` **同一条原文**）逐字：
  //   「攻击**存在10层**【光噪效应】的敌人时，自身衍射伤害加成提升15%，持续15秒。」
  //   v468 及以前这条也只写「技能白名单触发即给」⇒ 目标 0 层也白吃 15%。
  //   本批改 `onStack:{ effect:"光噪效应", min:10 }`（与 ⑤/A-1 **同一原语**，D156 判据同源）；
  //   ⚠ **必须删掉 `skills`**：`isActive` 的 onStack 分支直接 return（D247），留着就是「存而不读」。
  //   ★ 与 p5 第一半（`cjyd_p5a`，暴击）分家：那一半的原文是「**角色**为敌人添加【光噪效应】时」，
  //     主语是施加者自己 ⇒ 保留 v468 的技能白名单（`e11`/`e12`/`r1`），本批**不动它**。
  // ★ v474（112 号 J-30）：本条的 **elem 半条**已收敛为通用条目 `yongzhu_p5b_{chr}`（见菲比那一段的落地行）——
  //   `cjyd_p5b` 是历史 id（模板逐字复现不出来）⇒ 改名 + 重锁留痕，数字一位不动（§3 实测）。
  //   `onStack:{光噪效应,min:10}` 判据因收敛而**移交给通用条目**，读法一字未改（v469 A-2 的口径原样保留）。
  // ★ v467（112 号 J-28）：此间永驻之光 5 件套**逐穿戴者解绑** —— 原文 p5 两半：
  //   ① 「角色为敌人添加【光噪效应】时，自身暴击提升20%，持续15秒」→ zone:"crit" 0.20
  //   ② 「攻击存在10层【光噪效应】的敌人时，自身衍射伤害加成提升15%，持续15秒」→ zone:"elem" 衍射 0.15
  //   为什么只给菲比复制条目（穿戴者枚举见报告 §2）：
  //     · 卡网 `spec.set`：赞妮／**菲比**；手写配装表：赞妮／漂泊者-衍射（这两位的条目本来就在，未改）；
  //     · `SET_BY_ELEM` 衍射→yongzhu：琳奈／维里奈／陆·赫斯／露西（只在「无显式配装」的默认态才穿）。
  //   ⇒ **菲比是唯一「穿了但一条都没给」的穿戴者**（她的 6 张轴 + 5 张对比卡整轴都在此列）。
  //   为什么**不**给琳奈/维里奈/陆·赫斯/露西复制：本套 p5 的触发主语是「**角色为敌人添加光噪效应**」，
  //     而这四人**都不能施加光噪**（`CHARS.effects` 不含光噪、`DATA_STATES` 里 0 条光噪规则）⇒
  //     给她们写条目 = 恒 0 的死条目（结构性 0），且只能靠「队里别人施加过光噪」这条**既有粗模型**混过去
  //     （= 把近似再往外推一格，D237：能让数字动不是接线证据）。⇒ 不写、登记在报告 §7。
  //   为什么用「技能白名单」而不是 cjyd 那种 `onEffect`：`onEffect` 对 `chr≠"*"` 的判据是
  //     `chrSame(b.chr, ev.chr) && (canApplyEffect(ev.chr, 效应) || ctx.appliedEffects.has(效应))` ——
  //     后半句是「本场战斗里**任何人**施加过这个效应」⇒ 拿它写菲比会让队友的光噪替她开门
  //     （实测：`comp/菲比~赞妮/z11/withMate-c0` 那张「×1 对照卡」会变成 ×1.196664）。
  //     菲比的原文落点是**她自己**的三个技能（`DATA_STATES.菲比` rules[10]/[11]：z11／e11 各 1 层、
  //     告解态 z21 各 5 层）⇒ 写法照 `zan_set5_elem/crit` 的**同一通道**（技能白名单），不新造第二套。
  //   ★ P1-3 回扫（lane-a）：`yongzhu_p5a_菲比` / `cjyd_p5a` 两条改成 **`onEffect:"光噪效应"` + `realAttach:"self"`**
  //     —— v467 的 D242 顾虑（「`onEffect` 会被队友的光噪替她开门」）在 v569 的 `realAttach` 原语下**不再成立**：
  //     判据换成「**本事件真的附加了光噪，且那一笔的声明者就是本次施放者**」。收益：
  //       · 菲比的 `r1`（告解态 say 8 层 / `target` 步至 10 层）**能开窗了**（白名单里没有 r1 ⇒ 改前漏算）；
  //       · 漂泊者-衍射的 `e12`（旋音飞轮，**没有**附加声明）**不再开窗**（白名单里有 ⇒ 改前虚开）。
  //     ⚠ `zan_set5_crit`（赞妮）**本批不动**：她的 skill 表 0 条 `applyEffect`、`DATA_STATES` 里只有
  //       「附加光噪 → 转烈阳余烬」的消费规则 ⇒ 她的白名单**不是声明腿**（z11/z12/z13/z15/e11/延1 一条都不附加光噪）。
  //       改成真附加 = 这条对她**结构性 0**（−20% 暴击窗），是语义裁决（「角色」= 穿戴者 还是 队伍中任一角色）
  //       而不是判据收口 ⇒ 挂 112 号交 Wu，本批保留旧写法并留红线（C635 ⑩）。
  { id:"yongzhu_p5a_菲比", chr:"菲比", fromSet:"yongzhu", onEffect:"光噪效应", realAttach:"self", dur:15, zone:"crit", value:0.20, name:"此间永驻之光5件套·暴击+20%(添加光噪效应15s)", who:"菲比" },
  // ★ v468（112 号 §7.3-⑤ 经理裁决 = 修）：p5 的**第二半**逐字「攻击**存在10层**【光噪效应】的敌人时，
  //   自身衍射伤害加成提升15%，持续15秒。」—— v467 把这一半写成「技能白名单触发即给」，
  //   **不判目标层数** ⇒ 目标只有 1 层时也白吃 15%（`case/菲比/z11` 实测多算 2,840.069 = 6.44%）。
  //   本批改成 `onStack:{ effect:"光噪效应", min:10 }`（与 `ydrgzl_p5b` 读风蚀层数**同一原语**，D156 判据同源；
  //   `Engine.Buff.isActive`（`html:3158`）的 onStack 分支读的就是 `ctx.targetState` 的层数）。
  //   ⚠ **不能同时留 `skills`**：`isActive` 对非通配条目是 `if (b.onEffect) … if (b.onStack) return …` ——
  //   onStack 分支**直接 return**、后面的 `hitSkill` 判据根本走不到 ⇒ 留着 `skills` 就是「存而不读」的死字段
  //   （D177 三不管）。原文那半句也确实**没点名技能**（「攻击存在10层的敌人时」）⇒ 判据只有层数这一条。
  //   ★ 数字（按原文收窄，撤销虚高）：菲比 6 张输出轴 + 3 张单技能卡 + 5 张对比卡变，见报告 §4；
  //     成对卡 = `rotation/菲比.ln9@c0`（目标 9 层 → 不吃）／`rotation/菲比.ln10@c0`（10 层 → 吃）。
  // ★ v474（112 号 J-30 · 经理裁决 A）：elem 半条 **3 条 → 1 条通用条目**（落地行就是下面这条）。
  //   三条原样：`zan_set5_elem`（赞妮）／`cjyd_p5b`（漂泊者-衍射）／`yongzhu_p5b_菲比`（菲比）——
  //   `fromSet/onStack/dur/zone/elemType/value/name` 逐字相同，只有 `chr` 与历史 id 不同 ⇒ 收敛 = **只改名、不改判据**。
  //   为什么现在能收敛：v472 的 `wear:true` 把触发遍收成「**本次施放者本人穿**」（裸 `chr:"*"` 是「队里有人穿」= 白吃），
  //   v474 的 J-31 又给命中遍补了**实例归属**（`Engine.Buff.selfSetOwnedBy`）⇒ 「同队两人穿同一套」时
  //   各吃各的窗（收敛前是复制条目、天然各吃各的；收敛后靠这两半判据守住，实测逐位等价）。
  //   `{chr}` 实例 id 对菲比那条**逐字就是原名**（`yongzhu_p5b_菲比`）⇒ 她的卡一位不动。
  { id:"yongzhu_p5b_{chr}", chr:"*", wear:true, fromSet:"yongzhu", onStack:{ effect:"光噪效应", min:10 }, dur:15, zone:"elem", elemType:"衍射", value:0.15, name:"此间永驻之光5件套·衍射+15%(10层光噪15s)", who:"套装" },
  // 长路启航之星（聚爆/震谐）
  // v356：2 件套的属性+10% 由 echoBonus() 按「装备者属性」统一加，这里不再重复挂（原来会双算）
  // ═══════════════════════════════════════════════════════════════════════════════
  // ★ v477（26 号 §4.80 / D279~D281）：**同形套装条目的 `onEffect` 主语回扫**
  //   口径：这 13 条原文的主语都是「**角色**（= 穿戴者）为敌人添加【X】时，**自身**…」或省略主语（承前 = 穿戴者），
  //     而旧写法一律是 `chr:"*"` + `onEffect:"X"` —— `isActive` 对通配条目的 `onEffect` 判据是
  //     `canApplyEffect(施放者) || appliedEffects.has(X)`，**`appliedEffects` 是本场共享的 Set** ⇒
  //     ① 队里**别人**施加过，穿戴者自己也吃（白吃）；② 「谁在吃」也不问是不是本人（通配 + `scope:team` 会发给全队）。
  //   落法（与 v467 菲比 / v468 ② 光主 / v476 `smwgzy` 同一范式，v476 J-33 经理裁决）：
  //     **逐穿戴者（`chr` 实名）+ 技能白名单（`skills`）**，白名单**从 `data\角色-技能.js` 现推**
  //     （`applyEffect === 该效应` 的技能码），不手抄。
  //   ⚠ 为什么不能「`chr:"*"` + `skills` 白名单」：技能 id 跨角色重名（`a01`/`变1`/`z21`/`a14` 满街都是），
  //     通配条目会拿别人同码的技能替自己开门 —— 与 v476 J-33 同一条坑，**不要试这条路**。
  //   ⚠ 谁能穿（D194 三条通路都查过）＝ 卡网 `panels[].spec.set` ∪ 手写配装 `DATA_ECHO_CONFIG` ∪ `SET_BY_ELEM`；
  //     但**只有能自己施加该效应的穿戴者**才留下条目（不能施加的按原文本就是 0，修后是**结构性 0**）。
  //   ⚠ id 约定：**卡网里穿戴卡最多的那位保留原 id**（⇒ 账本 `buffIds` 零漂移、指纹只差数字），
  //     其余穿戴者用 `_角色` 后缀。分不出主次的按「施加者」定，理据写在各自行尾注释里。
  //   ⚠ v477 登记的两条已**全部收口**：`xlls_p5b` 由 v480 接入（【落雪】状态机 + 共鸣解放伤害 + 6 秒），
  //     `jyld_p5a` 0 人穿戴（改不改都是 0）。
  // ═══════════════════════════════════════════════════════════════════════════════
  // v477：原文「角色为敌人添加【聚爆效应】或【震谐·偏移】时，**自身**暴击提升20%，热熔伤害提升20%，持续8秒」⇒ 逐穿戴者 + 白名单。
  //   聚爆那半 = 达妮娅（全库唯一能施加聚爆的人）；震谐那半 = 爱弥斯（`applyOffset:"震谐·偏移"` 的 4 个技能）。
  //   本批实测：p5a/p5b **Δ0**（达妮娅在卡网里不穿 clqz；clqz 只当惰性对照套装）⇒ 结构性 0，改动只为判据正确。
  // ★ v528（J-94-d）：`clqz_p5c`（爱弥斯）的**静态条目已删** —— 它原来靠 `skills:["z01","z02","z11","z12"]` 白名单开窗，
  //   而 C3 原文的四条重击技能带「即刻响应 + 模态 + 3 链」三重条件（v528 已按原文改口），白名单对**没真正附加**的
  //   施放照样开窗 ⇒ 虚开暴击。现在改由 `DATA_STATES.爱弥斯` 的一条 `phase:"afterEffects"` 规则产出（`when.appliedReal`
  //   + `wears('clqz')` + `thisHit`），id 仍是 `clqz_p5c`（账本 `buffIds` 的名字不变）⇒ 静态表 530 → 529。
  // 雪落无声之愿（霜渐）
  // v477：原文「角色为敌人添加【霜渐效应】时，冷凝伤害提升10%，持续15秒」⇒ 逐穿戴者 + 白名单（`applyEffect:"霜渐效应"`）。
  //   洛瑟菈（保留原 id：她 7 张卡）／绯雪（4 张）／穗穗（0 张卡，只在 `SET_BY_ELEM` 冷凝→xlls 的默认通路里，D194 第三条通路）。
  //   ⚠ 洛瑟菈的 `e21`/`a11` 带 `effectMode:"霜渐"`、`变01`/`变11` 不带 ⇒ 不加 `onlyMode`（声骸模态下经 变01/变11 仍能施加，加了会少算）。
  // ★ P1-3 回扫（lane-a）：同上（`smwgzy`）—— 白名单 4/9/3 条**全部**是 `applyEffect:"霜渐效应"` 的施放 ⇒ 正常路径
  //   同拍同窗；改成 `onEffect:"霜渐效应"` + `realAttach:"self"` 后，被门挡掉（`skipEffects` / 效果模态外的
  //   `e21`/`a11`? 见下）与规则式附加都按「本事件真的落层」判。
  //   ⚠ 洛瑟菈的 `e21`/`a11` 带 `effectMode:"霜渐"`：白名单不看模态（声骸模态下照样开窗），
  //     而 `skipEffects` 之外的模态门由 `TL.applyEffects` 自己挡 ⇒ 改后同样不会虚开（实测见 C635）。
  //   ⚠ `xlls_p5a_穗穗` 起点是 v482 的「穗穗能自己施加霜渐的技能 = a14（静态白名单就是它）」；本批把
  //     `e11`/`变1`（v506 补的两条附加）一并收进真附加面 —— 三条本来就都写了 `applyEffect:"霜渐效应"`。
  { id:"xlls_p5a", chr:"洛瑟菈", fromSet:"xlls", onEffect:"霜渐效应", realAttach:"self", dur:15, zone:"elem", elemType:"冷凝", value:0.10, name:"雪落无声之愿5件套·冷凝+10%(添加霜渐15s)", who:"套装" },
  { id:"xlls_p5a_绯雪", chr:"绯雪", fromSet:"xlls", onEffect:"霜渐效应", realAttach:"self", dur:15, zone:"elem", elemType:"冷凝", value:0.10, name:"雪落无声之愿5件套·冷凝+10%(添加霜渐15s)", who:"套装" },
  { id:"xlls_p5a_穗穗", chr:"穗穗", fromSet:"xlls", onEffect:"霜渐效应", realAttach:"self", dur:15, zone:"elem", elemType:"冷凝", value:0.10, name:"雪落无声之愿5件套·冷凝+10%(添加霜渐15s)", who:"套装" },
  // ★ v480（112 号 J-36）：p5 的两半都要「**拥有【落雪】时**」才生效，而 v479 实测引擎缺那一格
  //   （静态条目的 `isActive` ctx 拿不到 `st.res`、`gate:{res}` 只在 rules 上、`_mkBuff` 不支持 `fromSet`）。
  //   本批补的新原语 = `resGate:{res,min,max,eq}`（判定唯一出处 `Engine.Buff.resGateFail`，
  //   读值口 `Mech.stackLive` ⇒ 只读、衰减已计入；状态机在 `data\机制-状态.js` 的 `stack.落雪`）。
  //   同批按原文收窄两处：① 触发面「**角色造成共鸣解放伤害时**」（伤害类型 ∪ 施放类型，D233）；
  //   ② `dur` 15 → **6**（原文「持续6秒」；旧的 15 是 v477 登记的错值）。
  //   `wear:true` = 「本次施放者本人穿」（v472），id 模板 `{chr}` = 按受益者实例化（v472）+ 实例归属（v474）。
  //   ★ v482（112 号 J-37）：补齐原文最后半句「该效果持续期间…将**延长4秒**，每0.5秒可触发1次，
  //     每次清除【落雪】后该效果至多触发**6次**」—— 上面那条 `ext` 就是它（v433 原语 + 本批三个 opt-in 收窄）。
  //     v480 宁缺的原因照实保留在 112 号 J-37：那时 `ext` 会**自延长开窗那一击**（6 秒 → 10 秒 = 多算）。
  { id:"xlls_p5b_{chr}", chr:"*", fromSet:"xlls", wear:true, resGate:{ res:"落雪", min:1 }, skill:"共鸣解放", dur:6,
    // ★ v482（112 号 J-37）：原文「该效果持续期间角色造成共鸣解放伤害时，将**延长4秒**的持续时间，
    //   每0.5秒可触发1次，每次清除【落雪】后该效果至多触发**6次**」⇒ 窗口上限 6 + 6×4 = **30 秒**。
    //   `ext` 是 v433 的「窗口延长」原语；本批给它补了三个 opt-in 收窄（`own`/`noSelf`/`icd`）与
    //   `kind:"dmg"`（触发面与上面 `skill:"共鸣解放"` **同一判据**：伤害类型 ∪ 施放类型，D233）：
    //   · `noSelf` = **开窗那一击不自延长**（否则 6 秒立刻变 10 秒 = 多算，v480 就是因为没有它才宁缺未建模）；
    //   · `max:6` = 原文「至多触发 6 次」；`icd:0.5` = 原文「每0.5秒可触发1次」；
    //   · `own` = 只有**受益者本人**的共鸣解放伤害才延长（原文主语是持有【落雪】的角色）。
    ext: { kind:"dmg", cast:"共鸣解放", plus:4, max:6, icd:0.5, noSelf:true, own:true },
    zone:"crit", value:0.25, name:"雪落无声之愿5件套·【落雪】共鸣解放暴击+25%(6s)", who:"套装" },
  { id:"xlls_p5c", chr:"*", fromSet:"xlls", wear:true, resGate:{ res:"落雪", min:1 }, skill:"延1",
    dur:15, zone:"elem", elemType:"冷凝", value:0.25, forNext:true, requireSkill:"变*",
    name:"雪落无声之愿5件套·【落雪】延奏后下一个变奏登场冷凝+25%", who:"套装" },
  // 命理崩毁之弦（虚湮，3件套）
  // v477：原文（3 件套）「为敌人添加【虚湮效应】时，攻击提升20%、共鸣解放伤害提升30%，持续5秒」——承前主语 = 穿戴者
  //   ⇒ 逐穿戴者 + 白名单（虚湮只有 秧秧·玄翎 能施加）。千咲（卡网 2 张卡）施加不了虚湮 ⇒ 修后**结构性 0**（`rotation/千咲` 漂移 = 撤销白吃）。
  // v477 独立复核追加：**千咲也能施加虚湮**（`DATA_STATES.千咲.rules[1]` 的声明式附加：
  //   `target:{name:"虚湮效应", add:1, effect:true}`，「拥有虚无绞痕的目标受到角色直接造成的伤害时…附加 1 层」，
  //   anyChr + ICD 2/1 秒）⇒ 她是**任意命中即可施加**型，白名单表达不了 ⇒ 保留 `onEffect`（只把 `chr` 收到实名）。
  //   ⚠ 这一条是「白名单漏通路」的实证：只按 `applyEffect`/`applyOffset` 现推会把千咲判成「不能施加」，
  //     实测 `rotation/千咲` 白名单档 **99,711→75,158（−24.62%）** = 把真收益删掉了（少算）。
  { id:"mlhy_p3a_千咲", chr:"千咲", fromSet:"mlhy", onEffect:"虚湮效应", realAttach:"owner", dur:5, zone:"atk", value:0.20, name:"命理崩毁之弦3件套·攻击+20%(添加虚湮效应5s)", who:"套装" },
  // ★ v580（J-73 套装 `onEffect` 批 12）：秧秧·玄翎两条从**技能白名单**改成「**本人（条目归属角色）真的添加了虚湮**」那一拍
  //   —— `onEffect:"虚湮效应"` + `realAttach:"owner"`（v579 的原语，同一条套装原文、与千咲两条同族），**删掉 `skills`**。
  //   三条证据（探针 `.jxai\tmp\v580\probe-mlhy.mjs`，改前/改后同臂）：
  //   ① 白名单 = **声明腿**：`a04` 带轴行 `skipEffects`（目标 0 层）时窗照样开 `1-6`、`a04` 还多算 278.638 ⇒ 改后 `[]`；
  //   ② 白名单**漏掉规则式附加**：风我同频（`DATA_STATES.秧秧·玄翎.rules` 的 `pre` 步）在 `e01/e11` 发 6 层，
  //      这四个技能不在名单里 ⇒ 改前 `e01@20` 目标 6 层却**无窗**，改后 `20-25`；
  //   ③ 队友附加：千咲规则（`by:"千咲"`，v579）在秧秧自己的 `a01` 上附加 ⇒ 白名单本来就不认（`a01` 不在名单），
  //      改后按**归属**判（`by` ≠ 秧秧·玄翎 ⇒ 不算）⇒ 行为不变、判据换成原文主语。
  //   ⚠ 仍读不到的一格（登记 112 号）：`z51` 的「至上限」写在 `phase:"beforeHit"`（v509 的选择，为了【恒守之誓】本击 deep
  //      读**附加前**层数）⇒ 晚判 `TL.lateTrig` 已在命中之前跑完 ⇒ z51 自己那一拍开的窗读不到（白名单时代同样不开）。
  { id:"mlhy_p3a", chr:"秧秧·玄翎", fromSet:"mlhy", onEffect:"虚湮效应", realAttach:"owner", dur:5, zone:"atk", value:0.20, name:"命理崩毁之弦3件套·攻击+20%(添加虚湮效应5s)", who:"套装" },
  { id:"mlhy_p3b_千咲", chr:"千咲", fromSet:"mlhy", onEffect:"虚湮效应", realAttach:"owner", dur:5, zone:"skilldeep", type:"共鸣解放", value:0.30, name:"命理崩毁之弦3件套·共鸣解放+30%(5s)", who:"套装" },
  { id:"mlhy_p3b", chr:"秧秧·玄翎", fromSet:"mlhy", onEffect:"虚湮效应", realAttach:"owner", dur:5, zone:"skilldeep", type:"共鸣解放", value:0.30, name:"命理崩毁之弦3件套·共鸣解放+30%(5s)", who:"套装" },
  // 羽落空尘之歌（虚湮/霜渐）
  // ★ parallel/s（C654）：老通配条目补「触发遍 = 穿戴者本人」。静态常驻条目不套 `{chr}` 模板，
  //   避免无谓改账本 id；有持续窗的 5 件套条目才用模板把双穿戴者的窗口分开。
  { id:"ylhc_p2", chr:"*", wear:true, fromSet:"ylhc", skill:"任意", dur:999, zone:"er", value:0.10, name:"羽落空尘之歌2件套·共鸣效率+10%", who:"套装" },
  // v477：原文「角色为敌人添加【虚湮效应】时，获得【玄翎之羽】：**自身**暴击提升20%、重击伤害加成提升35%，持续15秒。」
  //   ⇒ 触发 = **穿戴者（条目归属角色）自己**添加虚湮那一拍；受益 = 自身（原文写「自身」）。
  // ★ v591（J-73 套装 `onEffect` 批 13，P1-3a）：两条从**技能白名单**改成「**本人真的添加了虚湮**」那一拍
  //   —— `onEffect:"虚湮效应"` + `realAttach:"owner"`（v579 原语，与千咲 / 秧秧 `mlhy_p3a/b` 同一条原文句式）+ **删 `skills`**。
  //   三条证据（探针 `.jxai\tmp\v591\probe-arms.mjs`，改前/改后同臂）：
  //   ① 白名单 = **声明腿**：`a04` 带轴行 `skipEffects`（目标 0 层）时窗照样开 `1-16`、`a04` 还多算 383.516 ⇒ 改后窗空且与「摘条目臂」逐位相同；
  //   ② 白名单**漏掉规则式附加**：风我同频（`DATA_STATES.秧秧·玄翎.rules` 的 `pre` 步）在 `e01` 发 6 层，`e01` 不在名单
  //      ⇒ 改前 `e01@30` 目标 6 层却无窗（窗停在 `1-26`），改后 `30-45`；
  //   ③ v590 把「`z51` 附加至上限」挪到 `afterEffects`（早判与晚判之间）⇒ 改后 `z51` 那一拍**也能开窗**（改前 `z51` 不在名单、窗空）。
  //   ⚠ 仍是 `chr:"秧秧·玄翎"` 实名（不改 `chr:"*"` + `wear`）：穗穗穿 ylhc 时**不吃**这两半 —— 她的 kit 只有【霜渐效应】
  //     （`ylhc_p5c`【重明之羽】那一句），0 条虚湮通路 ⇒ 这两条对她结构性不可达（改通配会是空档，且原文「角色」= 穿戴者）。
  { id:"ylhc_p5a", chr:"秧秧·玄翎", fromSet:"ylhc", onEffect:"虚湮效应", realAttach:"owner", dur:15, zone:"crit", value:0.20, name:"羽落空尘之歌5件套·【玄翎之羽】暴击+20%(15s)", who:"套装" },
  { id:"ylhc_p5b", chr:"秧秧·玄翎", fromSet:"ylhc", onEffect:"虚湮效应", realAttach:"owner", dur:15, zone:"skilldeep", type:"重击", value:0.35, name:"羽落空尘之歌5件套·【玄翎之羽】重击+35%(15s)", who:"套装" },
  // v477：原文「角色为敌人添加【霜渐效应】时，获得【重明之羽】：自身每1%共鸣效率使**队伍中角色**攻击提升0.1%，上限25%」
  //   ⇒ 触发主语 = 穿戴者（白名单 = `applyEffect:"霜渐效应"`；卡网里只有 穗穗 用 a14 施加）、受益 = 全队（`scope:"team"` 保留）。
  //   ★ P1-3 回扫（lane-a，C635）：白名单 `["a14","e11","变1"]` → **删白名单**，改 `onEffect:"霜渐效应"` + `realAttach:"self"`。
  //     三条技能**全部**写了 `applyEffect:"霜渐效应"`（v506 补 `e11`/`变1`）⇒ 正常路径同拍同窗；
  //     改后 `skipEffects`（关掉附加）不再开窗（v591 C632 ⑪ 的红线按 D389 转正例）。
  //     `chr:"穗穗"` + `forChr` 无 ⇒ 受益仍是「她自己穿这套」；受益面 `scope:"team"` 一字未动。
  //   parallel/b（C636）：「每 1% 共鸣效率 → 0.1%、上限 25%」这一半从写死常量 0.25 改成 `erConv` 换算 ——
  //     换算主体 = 穗穗本人（静态角色条目触发遍的既有语义 `erConvOwner`），不是受益队友；
  //     原文没有「超过100%」门槛 ⇒ `base:0`，ER 100% 即 +10%，250% 起达到 +25% 上限（`value:0` = 只用换算值）。
  { id:"ylhc_p5c", chr:"穗穗", fromSet:"ylhc", onEffect:"霜渐效应", realAttach:"self", dur:10, zone:"atk", value:0,
    erConv:{ base:0, per:1, gain:0.1, cap:25 }, erConvOwner:"穗穗",
    name:"羽落空尘之歌5件套·【重明之羽】全队攻击+0.1%/1%ER(上限25%,10s)", scope:"team", who:"套装" },
  // parallel/b（原始接线）/ feixue-suisui-buff-gates：穗穗【山河水境】延奏 ≥400 芳菲信 + 仙游碧落 + 持重明照影时的全队额外伤害。
  //   旧实现是 `needFlag + cond` 人工开 30 秒；现按 1110 原文改为 DATA_STATES.穗穗 的声明规则：
  //   每次【翾舞】开 6 秒【重明照影】，只有窗内命中才写 `ss_shanhe_er_dmg`（ER 换算主体仍为穗穗）。
  // ss_shanhe_er_dmg 已移到 DATA_STATES.穗穗.rules：每次翾舞开 6 秒重明照影，窗内命中才生效。
  // ★ parallel/ssrest（C690）：**穗穗【烟岚】的攻击提升已搬到声明侧** ——
  //   原静态条目 `ss_yanlan_er_atk`（`chr:"*"` + `cond:{"烟岚攻击提升"}` = 轴行条件列手填确认）
  //   是「没有事件源」时代的手工入口；现在有了真实的「消耗效应层数」事件源（`on:"effectConsume"`）
  //   ⇒ 整条移到 `data\机制-状态.js` 的 `DATA_STATES.穗穗.rules`（同 id `ss_yanlan_er_atk`，
  //   zone/value/dur/erConv/erConvOwner **逐字保留**，只把触发面从「命中时看条件列」换成「真的消耗了才开窗」）。
  //   为什么必须**删除**而不是并存：同 id 两条（静态 + 声明）会互相覆盖窗口，且 `_noteIdCollide` 会记一次撞名。
  //   语义差别（如实登记）：旧入口 = 用户自己按 6 秒窗手填；新入口 = 真实消耗事件自动开窗（烟岚授予时刻走
  //   轴级输入 `ssYanlan`，默认 -1 = 不建模 ⇒ **默认读数与旧口径一致 = 0**）。
  // 流云逝尽之空（风蚀）
  // v477：原文「角色为敌人添加【风蚀效应】时，**队伍中角色**气动伤害提升15%，**自身**气动伤害额外提升15%，持续20秒」
  //   ⇒ 两半的**触发主语都是穿戴者**（受益者：p5a = 全队、p5b = 本人），所以两半都要逐穿戴者 + 白名单。
  //   夏空（保留原 id：7 张卡）／卡提希娅（0 张卡，走 `SET_BY_ELEM` 气动→lyjs 默认通路）。
  //   ★ P1-3 回扫（lane-a）：白名单 → **真附加**。夏空那 5 条 `a4/e1/z21/r11/变1` **全部**写 `applyEffect:"风蚀效应"`
  //     ⇒ 正常路径同拍同窗；改后 `skipEffects` 不再开窗。原文主语仍是「角色（= 穿戴者）为敌人添加【风蚀效应】时」
  //     ⇒ `realAttach:"self"`（声明者 == 本次施放者）。
  //   ⚠ 链门下的技能（`a15`/`z21`? 见上、`空22`/`e31`、`r1`）仍**不收**：`realAttach` 面本来就只认
  //     `TL.applyEffects` **实跑后真落层**的那一份 ⇒ 被 `applyChainMin` 挡掉的施放连账都不记（比白名单更准）。
  { id:"lyjs_p5a", chr:"夏空", fromSet:"lyjs", onEffect:"风蚀效应", realAttach:"self", dur:20, zone:"elem", elemType:"气动", value:0.15, name:"流云逝尽之空5件套·全队气动+15%(20s)", scope:"team", who:"套装" },
  // v477 独立复核追加：**风主也能施加风蚀**（`DATA_STATES.漂泊者-气动.rules[1]`：延1 → 蚀境象 30 秒内
  //   `anyChr` + `mainMult > 0` 的命中即附加；`rules[2]`：e11 直接 `target:{add, effect:true}`）⇒ 同样是「任意命中」型，
  //   白名单表达不了 ⇒ 保留 `onEffect`（`chr` 收成实名）。他是 气动 ⇒ `SET_BY_ELEM` 默认穿 lyjs（第三条通路）。
  //   ★ 实测 Δ0：他的轴（`@c0`、`xgLazy`、`xgWear`）里 `延1` 都在**最后一行** ⇒ 之后没有命中，`appliedEffects` 永远不会被写上
  //     ⇒ 「对照套装完整惰性」的前提（D258/D272）在这张卡上**仍然是成立的**（`xgLazy` 74,888.796 一位不动）。
  //   ★ P1-3 回扫（lane-a）：裸 `onEffect` → 补 **`realAttach:"self"`**（原文「角色为敌人添加…时」= 本人）。
  //     改前读「本场任何人施加过即长期成立」⇒ 队友（夏空 `a4`）开门、他在 5 秒后白吃 20 秒窗并一路续开（实测
  //     `.jxai\tmp\p13`：`ly_xg_mate` 臂窗 `5-45`、他自己一次都没附加）；改后队友附加不开他的窗，
  //     他自己 `e11`（规则式 `target` 步，`by` 空 ⇒ 归施放者）真附加时才开。
  { id:"lyjs_p5a_漂泊者-气动", chr:"漂泊者-气动", fromSet:"lyjs", onEffect:"风蚀效应", realAttach:"self", dur:20, zone:"elem", elemType:"气动", value:0.15, name:"流云逝尽之空5件套·全队气动+15%(20s)", scope:"team", who:"套装" },
  // ★ v557（J-110 套装部分）：卡提希娅那两条（原 `skills:["a04","e01","变01"]`）**移出静态表**，改由
  //   `DATA_STATES.卡提希娅.rules` 末尾的套装规则按 `when.appliedReal:["风蚀效应"]` 逐事件真附加触发
  //   （id / 数值 / 时长 / 受益面逐字保留）。原因：白名单看不见 C1【集意】的转移附加（`target` 步、无技能名），
  //   也收不进带链门的 `a15`/`z21`/`空22`/`e31`/`r1`。夏空 / 漂泊者-气动 两条**本批不动**。
  { id:"lyjs_p5b", chr:"夏空", fromSet:"lyjs", onEffect:"风蚀效应", realAttach:"self", dur:20, zone:"elem", elemType:"气动", value:0.15, name:"流云逝尽之空5件套·自身气动额外+15%(20s)", who:"套装" },
  { id:"lyjs_p5b_漂泊者-气动", chr:"漂泊者-气动", fromSet:"lyjs", onEffect:"风蚀效应", realAttach:"self", dur:20, zone:"elem", elemType:"气动", value:0.15, name:"流云逝尽之空5件套·自身气动额外+15%(20s)", who:"套装" },
  // 衔梦照世之心（电磁/同奏）
  // v477：原文「为敌人添加【电磁效应】或触发同奏时，**自身**暴击提升15%、**自身**导电伤害提升22.5%，持续30秒」
  //   ⇒ 两句都是「自身」⇒ 逐穿戴者 + 白名单；⚠ **p5b 原来挂 `scope:"team"`（把「自身导电」发给了全队 = 白吃）本批摘掉**。
  //   心（保留原 id：8 张卡）／漂泊者-导电（1 张卡 `ckLazy`）。其余 导电 角色（卡卡罗/锁暝/相里要/灯灯/渊武/吟霖/奥古斯塔/丽贝卡/卜灵）
  //   一个都施加不了电磁 ⇒ 修后**结构性 0**（原文口径正确）。
  //   ⚠ 心的 5 个技能全带 `effectMode:"电磁"`，而引擎的 `skills` 触发面**不看模态**（她的指纹轴同奏模态也跑同样 5 行）
  //     ⇒ 用 `onlyMode:"电磁"` 把「同奏模态下白开的窗」那一半挡住（实测见报告 §5）。
  //   ⚠ 「或**触发同奏**时」这第二个触发词**没建模**（旧写法也没有），登记报告 §6（本批不碰）。
  //   ★ P1-3 回扫（lane-a）：白名单 → **真附加**。三人的白名单技能**全部**在本事件真的落了电磁层
  //     （心 = 技能字段 5 条各带 `effectMode:"电磁"`；卜灵 = `rules[3]/[5]` 的 `target` 步；漂泊者-导电 = `e11`）
  //     ⇒ `onEffect:"电磁效应"` + `realAttach:"self"` 后正常路径同拍同窗；`skipEffects`/模态外/链门挡掉的施放不再开窗。
  //   ⚠ `onlyMode:"电磁"`（心）保留：它卡的是**消费面**（`Engine.Damage.hit` / `effBoostOf`），不是触发面 —— 一字未动。
  //   ⚠ 漂泊者-导电的 `r1` 带 `applyChainMin:2`：真附加面本来就只认实跑落层 ⇒ 低链不会白开（比白名单更准），
  //     与 v477「不收 r1」的结论**同向**、不用再靠名单绕。
  { id:"xmzs_p5a", chr:"心", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", onlyMode:"电磁", dur:30, zone:"crit", value:0.15, name:"衔梦照世之心5件套·暴击+15%(30s)", who:"套装" },
  // v477 独立复核追加：**卜灵也能施加电磁**（`DATA_STATES.卜灵.rules[3]/[5]`：`e11`（afterEffects）与 `变1`（ICD 10 秒）
  //   各自 `target:{name:"电磁效应", effect:true}`）⇒ 声明式也带技能门，白名单可表达 ⇒ `skills:["e11","变1"]`。
  //   她是 导电 ⇒ `SET_BY_ELEM` 默认穿 xmzs（D194 第三条通路），指纹轴里就是这么穿的。
  //   ★ P1-3 回扫（lane-a）：改真附加 —— 声明式 `target` 步那条走 `_evAttach`（`by` 空 ⇒ 施放者本人），
  //     所以 `realAttach:"self"` 对她是**逐笔等价**（实测窗 `1-31` 不变）。
  { id:"xmzs_p5a_卜灵", chr:"卜灵", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", dur:30, zone:"crit", value:0.15, name:"衔梦照世之心5件套·暴击+15%(30s)", who:"套装" },
  { id:"xmzs_p5a_漂泊者-导电", chr:"漂泊者-导电", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", dur:30, zone:"crit", value:0.15, name:"衔梦照世之心5件套·暴击+15%(30s)", who:"套装" },
  { id:"xmzs_p5b", chr:"心", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", onlyMode:"电磁", dur:30, zone:"elem", elemType:"导电", value:0.225, name:"衔梦照世之心5件套·导电+22.5%(30s)", who:"套装" },
  { id:"xmzs_p5b_卜灵", chr:"卜灵", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", dur:30, zone:"elem", elemType:"导电", value:0.225, name:"衔梦照世之心5件套·导电+22.5%(30s)", who:"套装" },
  { id:"xmzs_p5b_漂泊者-导电", chr:"漂泊者-导电", fromSet:"xmzs", onEffect:"电磁效应", realAttach:"self", dur:30, zone:"elem", elemType:"导电", value:0.225, name:"衔梦照世之心5件套·导电+22.5%(30s)", who:"套装" },
  // 镜影流电之瞬（电磁）
  // ★ v574（J-73 · 套装 `onEffect` 批 6；112 号 §7.95）：`jyld_p5a` 触发面按原文收口。
  //   原文（`data\声骸-套装.js` `jyld` p5，逐字）：「**施加【电磁效应】后自身导电伤害提升**；
  //   施放延奏技能时为下一个登场角色提供导电伤害加成。」⇒ 前半句 ① 触发 = **穿戴者本人**的施加；
  //   ② 受益 = 本人（「自身」）；后半句是 `jyld_p5b`（`skill:"延1"` + `scope:"onfield"`），**本批不动**。
  //   旧写法 `chr:"*"` + `fromSet` + `onEffect`（无 `wear`）= 触发读**整场单调集**：
  //   · 队友施加也算（实测：漂泊者-导电 `e11@1` 附加电磁 ⇒ 穿 jyld 的心在 `a01@5` 就吃到 +15%）；
  //   · 滞后一拍 + 永不闭合（15s 窗被后续每一击续开，实测窗末段 `25-40`）。
  //   改法 = `wear:true`（施放者本人必须穿着这套）+ `realAttach:"self"`（那一笔的**声明者**必须是他本人）
  //   + id 模板 `{chr}`（两名穿戴者各开各窗、互不刷新 —— v472 对 `wear:true` 条目的既定写法）。
  //   ★ 穿戴者现状（三通路都查过，v477 同一结论）：卡网 `panels[].spec.set` **0 人** ／ 手写配装
  //     `DATA_ECHO_CONFIG` **0 人** ／ `SET_BY_ELEM["导电"] = "xmzs"`（默认导电套是衔梦照世，不是本套）
  //     ⇒ **当前 0 穿戴者**，本批改前改后数字均为**结构性 0**（baseline 1173/1173、指纹差 0）。
  //   ⚠ 受益面仍是既有 `selfSetOnly` 口径（只给穿这套的人；两名穿戴者同时在场时两人都会吃到任一方的窗，
  //     属该判据的既有近似，本批不改 —— 要按实例分账需动 `Engine.Damage.hit`，另批）。
  { id:"jyld_p5a_{chr}", chr:"*", fromSet:"jyld", wear:true, onEffect:"电磁效应", realAttach:"self", dur:15, zone:"elem", elemType:"导电", value:0.15, name:"镜影流电之瞬5件套·自身导电+15%(15s)", who:"套装" },
  // ★ v576（J-73 · 套装 `onEffect` 批 8；112 号 §7.97）：`jyld_p5b`（同一条套装原文的**后半句**）按原文收口。
  //   原文（`data\声骸-套装.js` `jyld` p5）：「…；**施放延奏技能时为下一个登场角色提供导电伤害加成**。」
  //   ⇒ ① 触发 = **穿戴者本人**施放延奏（同句主语承前是穿戴者）；② 受益 = **下一个登场角色**（不是全队、也不是施放者）。
  //   旧写法 `chr:"*"` + `fromSet` + `skill:"延1"` + **`scope:"onfield"`**（无 `wear`、无 `forNext`）：
  //   · 谁施放都算（实测：没穿 jyld 的漂泊者-导电施放 `延1` ⇒ 窗照开、心/赞妮都吃）；
  //   · 受益面是「**在场**的所有伤害」⇒ 实测施放者心、下一位漂泊者、第三位赞妮**全都带** `jyld_p5b`，
  //     而原文只给「下一个登场角色」那一位。
  //   改法 = `wear:true`（施放者本人穿）+ `forNext:true`（受益 = 轴上的下一名不同角色，`nextChrMap` 唯一出处）
  //   + id 模板 `{chr}`（两名穿戴者各开各窗；否则 A 的窗会被 B 的 `forChr` 覆盖，A 的下一位就丢 buff）。
  //   `scope:"onfield"` **保留**：受益者必须是「登场的」那一位，其协同/后台伤害不该吃（与 qingyun_atk_* 同口径）。
  //   ★ 与 `yyynzw_p5_next`/`ygyczy_p5_next_{chr}` 同一结构（`wear:true` + `forNext`）—— 命中遍不会进 `selfSetOnly`
  //     的自身型分支（实例被 `triggerBuffs` 打上 `forChr` ⇒ `selfSetOnly` 恒 false），受益面由 `benefitOf` 的 `forChr` 判。
  { id:"jyld_p5b_{chr}", chr:"*", fromSet:"jyld", wear:true, skill:"延1", forNext:true, dur:15, zone:"elem", elemType:"导电", value:0.15, name:"镜影流电之瞬5件套·延奏后下一位登场导电+15%", who:"套装", scope:"onfield" },
  // 斑驳粉饰之沫（聚爆）
  // v477：原文「角色为敌人添加【聚爆效应】时，**自身**获得下述效果：热熔伤害提升10%，持续15秒」（`:17`）
  //   ⇒ 逐穿戴者 + 白名单（`applyEffect:"聚爆效应"` 全库只有达妮娅的 11 条）。⚠ 她是**多张卡的对照套装**（`bbfs` 也被当惰性对照），
  //   改后必须扫一遍所有拿 bbfs 当对照的卡（报告 §4）：本批实测它们一位没动（更惰性了）。
  //   ⚠ 后一半「持续期间内施放延奏技能后，下一个变奏技能登场的角色热熔伤害提升25%」由 `bbfs_p5b` 承担，本批不动。
  // 无惧浪涛之勇（布兰特推荐套装，`data\声骸-套装.js:28`）
  // ★ v463（M3c）：原文逐字 —— p2「共鸣效率提升10%」｜p5「角色攻击提升15%，共鸣效率达到250%后，当前角色全属性伤害提升30%。」
  //   在此之前 `wjltzy` 在 `鸣潮伤害模拟器.html` 与 BUFFS 里**都是 0 命中**（套装表里有条目、没有任何读者）
  //   ⇒ 布兰特 4 张输出轴卡（spec.set = wjltzy）实打实少算了整条套装。落到三处既有通道，不新造判据：
  //     · 2 件套「共鸣效率提升10%」→ `zone:"er"`（与 ylhc_p2 逐字同源；ER 不进伤害乘区，只喂 ER 换算类条目）
  //     · 5 件套「攻击提升15%」→ `zone:"atk"`（面板攻击区，不是增伤区）
  //     · 5 件套「全属性伤害提升30%」→ `zone:"elem"` + `elemType:"ALL"`（全属性；原文无「倍率」二字 ⇒ 不是 mult，v458 判据）
  //   ⚠ ER 门槛为什么这样写（三条都有实测依据，别改成"看起来更整齐"的写法）：
  //     ① 静态条目**没有 `if` 表达式**；`cond` 是轴行手填术语（要每张卡填数，且不填默认生效）——
  //        唯一能「自动读穿戴者面板 ER」的既有通路是 `erConv`（v401 的 base/cap 就是为 ER 门槛加的）。
  //     ② ★ **v466（112 号 J-25）已解除「必须绑死角色」这条限制**，本条现在是**通配写法**
  //        （`chr:"*" + fromSet:"wjltzy"`）：换算主体改由 `Engine.Damage.hit` 按**受益者本人**读
  //        `panelEROf()`（`selfSetOnly()` + `erConvValue()`，与触发遍同一份公式）。
  //        v463 当时的写法是 `chr:"布兰特"`，原因是当时的换算主体 `who || chr` 在 `chr:"*"` 下
  //        `panelEROf("*")` 恒返回 100%（`cfg.set` 是 undefined）⇒ 门槛永远不成立；代价 = 换别人穿这套
  //        且 ER≥250% 时漏算 30%（当时登记为 98 号 §24 的已知漏算面，v466 起不再成立）。
  //        为什么不在触发遍拿「施放者」凑：非穿戴者一施放就会把值冲成他/她的，穿戴者反而丢掉这 30%
  //        ⇒ 通配条目的主体只能在「受益者确定」的命中时刻算（见 html 的 `erConvValue` 注释块）。
  //     ③ `gain:1e9` = 把线性换算**退化成阶跃**（原文是「达到250%后」的门槛，不是「每 1% ER → X%」）：
  //        饱和窗口 = cap/gain = 3e-8 个百分点，远小于面板 ER 的精度 ⇒ 等价于「ER > 250% 给满 30%」。
  //        ⚠ 已知边界（登记 98 号 §24）：ER **恰为** 250.00% 时给 0（erConv 语义是「超过 base 才起算」）；
  //        ✅ v466：原「非布兰特角色穿这套漏算 30%」的已知漏算面**已闭**（通配写法 + 命中时按受益者换算，
  //           有成对卡 `rotation/布兰特.erLow@c6` / `erHigh@c6` 与 C492/C493 守）。
  { id:"wjltzy_p2",  chr:"*", wear:true, fromSet:"wjltzy", skill:"任意", dur:999, zone:"er",   value:0.10, name:"无惧浪涛之勇2件套·共鸣效率+10%", who:"套装" },
  { id:"wjltzy_p5a", chr:"*", wear:true, fromSet:"wjltzy", skill:"任意", dur:999, zone:"atk",  value:0.15, name:"无惧浪涛之勇5件套·攻击+15%", who:"套装" },
  // ★ v466（112 号 J-25）：本条从「绑死布兰特」改成**通配 + fromSet**（通用写法）——
  //   换算主体由 `Engine.Damage.hit` 按受益者本人（= 穿这套的那个人）读 `panelEROf()`。
  //   触发遍那边对这类条目**跳过**（`selfSetOnly`），所以本条没有 `nameTpl`：
  //   名字里不再嵌 ER 数值（一个队里两个穿戴者时名字只能是其中一人的，写死反而误导）；
  //   UI/账本显示的是这条静态 `name`，数值由命中时按受益者算。
  { id:"wjltzy_p5b", chr:"*", wear:true, fromSet:"wjltzy", skill:"任意", dur:999, zone:"elem", elemType:"ALL", value:0,
    name:"无惧浪涛之勇5件套·全属性伤害+30%(穿戴者共鸣效率达到250%)",
    erConv: { base:250, per:1, gain:1e9, cap:30, inclusiveBase:true }, who:"套装" },
  // ══════ v464（M3d）：声骸套装通道全库回扫后按量级接的前 3 套 ＋ 同型未接 2 件套 ══════
  // 原文见 `data\声骸-套装.js`（逐字抄在每条的 name 里，行号写在报告 §1 表里）。
  // 落区一律 v458 判据：属性名 → `elem`+`elemType`；「伤害加成/伤害提升」+ 限定语 → `skill`+`type`；
  //   「暴击」→ `crit`；「共鸣效率」→ `er`（ER 不进伤害乘区，只喂 erConv/panelEROf 类条目）。
  // ⚠ 触发词用**类型词**（`skill:"共鸣技能"/"共鸣解放"/"声骸"`）而不是技能 code：
  //   `Engine.Buff.isActive`（html:3096）的 `SKILL_TRIG_TYPES` 就是这套词表，判据同源、不新造第二套。
  //   ⚠ 已知边界（D133 家族）：类型词的匹配是「伤害类型 ∪ 施放类型」（html:3104），不是只认施放类型。
  // —— 凌冽决断之心（lljdzx，`声骸-套装.js:19`）：p2「共鸣技能伤害提升12%。」
  //    p5「施放共鸣技能时，自身冷凝伤害提升22.5%，持续15秒；施放共鸣解放时，自身共鸣技能伤害提升18%，持续5秒，可叠加2层。」
  { id:"lljdzx_p2",  chr:"*", wear:true, fromSet:"lljdzx", skill:"任意", dur:999, zone:"skill", type:"共鸣技能", value:0.12,
    name:"凌冽决断之心2件套·共鸣技能伤害+12%", who:"套装" },
  { id:"lljdzx_p5a_{chr}", chr:"*", wear:true, fromSet:"lljdzx", skill:"共鸣技能", dur:15, zone:"elem", elemType:"冷凝", value:0.225,
    name:"凌冽决断之心5件套·冷凝伤害+22.5%(施放共鸣技能15s)", who:"套装" },
  // ★ 5 秒窗内可叠 2 层 ⇒ 按**满层** 0.36 落一条（与 chun_set5「4 层满 0.30」同口径，静态条目没有叠层原语）
  { id:"lljdzx_p5b_{chr}", chr:"*", wear:true, fromSet:"lljdzx", skill:"共鸣解放", dur:5, zone:"skill", type:"共鸣技能", value:0.36,
    name:"凌冽决断之心5件套·共鸣技能伤害+36%(2层满·施放共鸣解放5s)", who:"套装" },
  // —— 听唤语义之愿（thyyzy，`声骸-套装.js:14`）：p2「气动伤害提升10%」走 echoBonus 属性通道（本来就生效）；
  //    p5「角色造成声骸技能伤害时，声骸技能伤害的暴击提升20%，自身气动伤害提升15%，持续5秒。」
  //    ★「声骸技能伤害的暴击」用 `onlyTypes:["声骸"]` 收窄（html:5820 的按技能类型过滤，对 crit 同样生效），
  //      否则会变成「全伤害暴击+20%」= 把限定语丢了（v458 D214 措辞↔落区同一条纪律）。
  { id:"thyyzy_p5a_{chr}", chr:"*", wear:true, fromSet:"thyyzy", skill:"声骸", dur:5, zone:"crit", onlyTypes:["声骸"], value:0.20,
    name:"听唤语义之愿5件套·声骸技能伤害暴击+20%(5s)", who:"套装" },
  { id:"thyyzy_p5b_{chr}", chr:"*", wear:true, fromSet:"thyyzy", skill:"声骸", dur:5, zone:"elem", elemType:"气动", value:0.15,
    name:"听唤语义之愿5件套·气动伤害+15%(5s)", who:"套装" },
  // —— 愿戴荣光之旅（ydrgzl，`声骸-套装.js:27`）：p2「气动伤害提升10%」同理走 echoBonus；
  //    p5「攻击命中存在【风蚀效应】的敌人时，自身暴击提升10%，气动伤害额外提升30%，持续10秒。」
  //    ★「命中存在【风蚀效应】的敌人」用既有 `onStack:{effect:"风蚀效应",min:1}`（`Engine.Buff.isActive` html:3128），
  //      读的是**目标状态快照**（`stateStacks(targetState, effect)`），不新造判据。
  { id:"ydrgzl_p5a_{chr}", chr:"*", wear:true, fromSet:"ydrgzl", skill:"任意", onStack:{ effect:"风蚀效应", min:1 }, dur:10, zone:"crit", value:0.10,
    name:"愿戴荣光之旅5件套·暴击+10%(命中风蚀目标10s)", who:"套装" },
  { id:"ydrgzl_p5b_{chr}", chr:"*", wear:true, fromSet:"ydrgzl", skill:"任意", onStack:{ effect:"风蚀效应", min:1 }, dur:10, zone:"elem", elemType:"气动", value:0.30,
    name:"愿戴荣光之旅5件套·气动伤害+30%(命中风蚀目标10s)", who:"套装" },
  // —— 同型未接的 2 件套（v463 §8-2 登记的缺口；`p2` 是「共鸣效率提升10%」不含属性名 ⇒ 走不到 echoBonus 属性通道）
  //    qingyun（轻云出月 `:8`）／gtgzzq（高天共奏之曲 `:21`）／wjltzy（v463 已接）／ylhc（早已在位）四套同源，本条补齐前两套。
  //    ER 不进伤害乘区 ⇒ 只有在穿戴者本来就有 ER 换算类条目时才会动数字（实测 0 漂移，见报告 §3.2）。
  { id:"qingyun_p2", chr:"*", wear:true, fromSet:"qingyun", skill:"任意", dur:999, zone:"er", value:0.10,
    name:"轻云出月2件套·共鸣效率+10%", who:"套装" },
  { id:"gtgzzq_p2",  chr:"*", wear:true, fromSet:"gtgzzq",  skill:"任意", dur:999, zone:"er", value:0.10,
    name:"高天共奏之曲2件套·共鸣效率+10%", who:"套装" },
  // ★ v582（112 号 J-111）：高天共奏之曲 p5 **前半句**「当前角色**协同攻击**造成的伤害提升80%」。
  //   · 触/受益面：`chr:"*"` + `fromSet` + `wear:true` ⇒ 只有**穿戴者本人**的命中吃（`selfSetOnly` + `setSelfOwnedBy` 两半同源）；
  //   · 落区：原文「伤害提升」⇒ **增伤区**（`zone:"dmg"`，与 elem/skill 加算：`dmgMult = 1 + dmg + elem + skillType`），
  //     **不是**独立乘区（Wu 明确「不能把 80% 当独立乘区直接乘 1.8」）；
  //   · 受益对象：只有**原文逐字写了「协同攻击」**的技能（数据 `coop:true`，目前 = 折枝 `a11` 墨鹤）
  //     —— 判据 `onlyCoop` 在 `Engine.Damage.hit` 主循环里，与 `onlyTypes` 同处；
  //     **不拿 `backstage`/`auto` 泛化**：那两枚的语义分别是「后台/不在场」与「自动派生命中」。
  //   · ⚠ 后半句「协同攻击命中敌人且暴击时，队伍中登场角色攻击力提升20%(4s)」**本批不接**（下一小批，Wu 明确先不猜期望暴击模式怎样触发）。
  { id:"gtgzzq_p5a", chr:"*", fromSet:"gtgzzq", wear:true, skill:"任意", dur:999, zone:"dmg", value:0.80, onlyCoop:true,
    name:"高天共奏之曲5件套·协同攻击伤害+80%", who:"套装" },
  // ★ v585（112 号 J-112）：高天共奏之曲 p5 **后半句**「协同攻击命中敌人且**暴击**时，队伍中登场角色攻击力提升20%，
  //   持续4秒。」—— 四件判据都是**原文/已裁口径**，没有一处新假设：
  //   ① **触发面** `onCoopHit:true` = 「协同攻击**命中**」这一拍（v585 新原语）：只有 `sd.coop` 的 auto 事件
  //      能驱动它，其余 auto 命中照旧不触发（`TL.triggerBuffs` 的守卫只针对声明了本字段的条目开一个口）；
  //      配合 `wear:true` ⇒ **只有穿戴者本人**的协同命中算（原文「**当前角色**协同攻击」，队友的墨鹤不算）。
  //   ② **暴击口径** `probWin:{dur:4}` = 引擎没有「这一击暴没暴」（`CRIT_MODE` 唯一读点 = `critExp`）⇒
  //      按「窗开着概率」折算：`P = 1 − Π(1 − p_i)`，`p_i` = 窗期内**更早事件**的协同命中当拍暴击率；
  //      `crit` 模式 `p≡1 ⇒ P=1`（同一支代码，不分叉）。**Wu 2026-12-04 拍板：期望模式按概率折算**。
  //   ③ **本击不吃自己新开的窗**（同一句拍板）：`_coopHist` 在**本拍命中之后**才入账 ⇒ 触发那一击只可能吃到
  //      更早协同命中开的旧窗（旧窗照原值/原概率参与）；实测 c0 首只墨鹤 `4135.256` 一位不动。
  //   ④ **受益面** `team:true` + `scope:"onfield"` = 「队伍中登场角色」的**真判**（parallel/ab · C664）：
  //      受益者必须是**本拍在场者**（判据唯一出处 = `Engine.Damage.hit` 的 `_onFieldNow`，在场者取
  //      `opts.onfieldChr`）；v585~v596 期间按**在队近似**（`approxGate:"gtgzzq_p5b_onfield"`，98 号 §31），
  //      近似项已随本批删除。四件判据的处置：触发面/暴击口径/本击不吃新窗三条一字未动。
  { id:"gtgzzq_p5b", chr:"*", fromSet:"gtgzzq", wear:true, team:true, skill:"任意", dur:4, zone:"atk", value:0.20,
    onCoopHit:true, probWin:{ dur:4 }, scope:"onfield",
    name:"高天共奏之曲5件套·协同暴击→队伍中登场角色攻击+20%(4s·期望口径)", who:"套装" },
  // ============================================================
  // ★ v470：v464 §2 上界排名 #4/#5/#6 的三套剩余未接套装 —— 焚羽猎魔之影 / 流金溯真之式 / 奔狼燎原之焰
  // ------------------------------------------------------------
  // 原文来源：`data\声骸-套装.js`（由 `_scripts\gen_echo_set.py` 从库街区官方 WIKI 合鸣 `catalogueId=1219` 生成；
  //   **生成器与文件头都没记抓取时间 ⇒ 如实登记「未记」**，与 v464/v467/v468/v469 同）。
  // ★ 三套的 `chr` 一律**绑到实际穿戴者**、不写 `chr:"*"`：v465 实测 `chr:"*"`+`fromSet` 的语义是「队里有人穿」
  //   ⇒ 没穿的人也会白吃（D236/D242）；v467/v469 的写法是「逐穿戴者复制条目」，三套各只有 1 个穿戴者
  //   （`_scripts\baseline\` 的 `spec.set` ∪ 手写配装表 `data\方案-配装.js` ∪ `SET_BY_ELEM` **三条通路都查过**）：
  //   `fylmzy`→嘉贝莉娜、`liujin`→陆·赫斯、`bllyzy`→露帕。
  //   前两套的 p2 都是「<属性>伤害提升10%」⇒ 走 `echoBonus()` 的 `set.p2.includes(elem)` 属性通道（本来就生效），
  //   **不重复落条目**；`fylmzy` 是 3 件套（原件套只有 p3，没有 p2）。
  // —— 焚羽猎魔之影（fylmzy，`声骸-套装.js:30`）p3 逐字：
  //   「角色造成声骸技能伤害时，重击伤害的暴击提升20%，持续6秒；造成重击伤害时，声骸技能伤害的暴击提升20%，持续6秒。
  //     同时拥有两种效果时，自身热熔伤害提升16%。」
  //   ① ② 两句 = 静态条目（落区 `crit`；「重击/声骸技能**伤害的**暴击」用既有 `onlyTypes` 收窄限定语 ——
  //      D214/D233：丢了限定语就变成「全伤害暴击+20%」。触发词原文是「**造成**…伤害时」= 伤害类型口径，非「施放」⇒
  //      不加 `castOnly`（v449 的口径）。
  //   ③ 句要「两条窗口同时开着」的判据 ⇒ 落 `DATA_STATES.嘉贝莉娜` 的一条规则（表达式侧 `hasBuff(id)` 双窗口，
  //      与引擎里武器「双条件窗口」`_wpPairList` 同一语义）。
  { id:"fylmzy_p3a", chr:"嘉贝莉娜", fromSet:"fylmzy", skill:"声骸", dur:6, zone:"crit", onlyTypes:["重击"], value:0.20,
    name:"焚羽猎魔之影3件套·重击伤害暴击+20%(造成声骸技能伤害后6s)", who:"嘉贝莉娜" },
  { id:"fylmzy_p3b", chr:"嘉贝莉娜", fromSet:"fylmzy", skill:"重击", dur:6, zone:"crit", onlyTypes:["声骸"], value:0.20,
    name:"焚羽猎魔之影3件套·声骸技能伤害暴击+20%(造成重击伤害后6s)", who:"嘉贝莉娜" },
  // —— 流金溯真之式（liujin，`声骸-套装.js:23`）p5 逐字：
  //   「角色造成普攻伤害时，自身衍射伤害提升10%，该效果可叠加3层，持续5秒。叠至3层时，施放共鸣解放时，普攻伤害加成提升40%。」
  //   ① 前半段（每层 10%、3 层、5 秒）→ `DATA_STATES.陆·赫斯` 的 `stack.流金层`（v432 原语：真层数 + 每层 buff），
  //      **不按满层写死**（按满层写会让「没攒满」的轴系统性偏大，109 号 §2）。
  //   ② 后半段要「3 层」这个状态门 ⇒ 同一条声明里的规则（`if:"res.流金层 >= 3"`）。
  //   ③ 两句都只该对**穿了这套的人**成立；声明侧的 `stack.buff` / 规则 buff 没有 `fromSet` 字段 ⇒
  //      用一条 `zone:"utility"` 的静态门条目 `liujin_own`（`fromSet:"liujin"` + 绑穿戴者）当**套装门**，
  //      规则里用 `hasBuff('liujin_own')` 判它（同一件事只写一份判据，D156；`fromSet` 的判定仍在 `Engine.Buff.isActive`）。
  { id:"liujin_own", chr:"陆·赫斯", fromSet:"liujin", skill:"任意", dur:999, zone:"utility", value:0,
    name:"流金溯真之式·穿着中（声明侧套装门）", who:"陆·赫斯" },
  // —— 奔狼燎原之焰（bllyzy，`声骸-套装.js:29`）p5 逐字：
  //   「施放共鸣解放时，队伍中角色热熔伤害提升15%，自身共鸣解放伤害提升20%，持续35秒。」
  //   ★ 前半句原文写了「**队伍中角色**」⇒ `team:true` 是判据要求的（D246：原文没写「队伍中角色」**不许**挂 team，
  //     反过来写了就必须挂，否则队友那 15% 会漏）。后半句写「**自身**」⇒ 不挂 team，只给露帕自己。
  { id:"bllyzy_p5a", chr:"露帕", fromSet:"bllyzy", skill:"共鸣解放", dur:35, zone:"elem", elemType:"热熔", value:0.15, team:true,
    name:"奔狼燎原之焰5件套·队伍中角色热熔+15%(施放共鸣解放35s)", who:"露帕" },
  { id:"bllyzy_p5b", chr:"露帕", fromSet:"bllyzy", skill:"共鸣解放", dur:35, zone:"skill", type:"共鸣解放", value:0.20,
    name:"奔狼燎原之焰5件套·自身共鸣解放伤害+20%(35s)", who:"露帕" },
  // ============================================================
  // ★ v471：v464 §2 上界排名 #7/#8/#9 的三套剩余未接套装 —— 彻空冥雷 / 熔山裂谷 / 啸谷长风
  // ------------------------------------------------------------
  // 原文来源：`data\声骸-套装.js`（由 `_scripts\gen_echo_set.py` 从库街区官方 WIKI 合鸣 `catalogueId=1219` 生成；
  //   **生成器与文件头都没记抓取时间 ⇒ 如实登记「未记」**，与 v463/v464/v467~v470 同）。
  // 三条 p5 逐字：
  //   `ckml`（`声骸-套装.js:8`，彻空冥雷）「使用重击或共鸣技能时，各获得一层导电伤害提升15%的效果，
  //     该效果可叠加两层，每层各持续15秒。」
  //   `rslg`（`声骸-套装.js:7`，熔山裂谷）「使用共鸣技能时，热熔伤害提升30%，持续15秒。」
  //   `xgcf`（`声骸-套装.js:9`，啸谷长风）「使用变奏技能登场时，气动伤害提升30%，持续15秒。」
  // ★ 三套的 p2 都是「<属性>伤害提升10%」⇒ 走 `echoBonus()` 的 `set.p2.includes(elem)` 属性通道（本来就生效），
  //   **不重复落 p2 条目**（C503~C505 ① 各自钉了「本套装的条目里没有 p2」）。
  // ★ 判据（v458 落区族）：三句都是「伤害提升 N%」⇒ 属性增伤区 `zone:"elem"` + `elemType`
  //   （**不是 `mult`**：原文没有「倍率」二字；也不是 `skillBoostMult` 那一族）。
  //   触发词都写「**使用** X 时」= 施放口径，但**按项目既有口径走「伤害类型 ∪ 施放类型」并集**
  //   （D233；`skill:"重击"`/`"共鸣技能"` 在实测三条轴上并集 ≡ 施放口径 —— 报告 §3 逐角色核过：
  //    长离 a11/a21/z21 是「伤害类型=共鸣技能、施放=普攻」，但它们都排在 e1 之后、窗已开 ⇒ 并集不白给）。
  // ★ `ckml` 的「两层」怎么落：原文「**各**获得一层…该效果可叠加两层，**每层各持续**15秒」
  //   ⇒ 重击 与 共鸣技能 **各对应一层**、两层上限、两层**独立计时** ⇒ 落**两条静态条目**
  //   （触发词不同、窗口各自刷新）。两条同时在 = 2 层 = 30%；只用一个触发词的真实情况 = 1 层 = 15%
  //   （**不把 30% 写死成一条** —— 那等于永远按满层算，是上界口径不是真实值，109 号 §2 / D234）。
  // ★ `chr` 一律**绑到实际穿戴者**、不写 `chr:"*"`（v465 实测 `chr:"*"`+`fromSet` 的语义是「队里有人穿」
  //   ⇒ 没穿的人白吃，D236/D242）。穿戴者枚举口径（`spec.set` ∪ 手写配装表 `data\方案-配装.js` ∪
  //   `SET_BY_ELEM`，三条通路都查过，D194）：
  //   ckml → 卡卡罗／渊武／灯灯／相里要（导电）｜xgcf → 忌炎／秧秧（气动）。
  //   ⚠ 声明侧「逐穿戴者复制」的**已知代价**（同 112 号 J-28 家族）：换别人穿这套不给收益。
  //     v472 已把 `rslg`（熔山裂谷）**通用化**成一条 `wear:true` + id 模板的条目（见下方 rslg 那段）：
  //     通用化之后 rslg 对**任何**穿它的角色都生效 ⇒ `rotation/露帕.blOff@c0`（v470 的 bllyzy 套装门对照卡）
  //     的替代套装必须从 `rslg` 换成 `clqz`，否则对照侧不再「一条都不给」（D258，v472 报告 §3.2）。
  // ★ v473（112 号 J-29 家族 · 复制条目收敛）：`ckml` **8 条 → 2 条**（两层各一条通用条目，D257 的两层读法一字未动）。
  //   原文 p5「使用重击或共鸣技能时，**各**获得一层导电伤害提升15%的效果，该效果可叠加两层，每层各持续15秒」
  //   ⇒ 「两层 = 重击一层 + 共鸣技能一层、各自独立计时」这条口径**不动**，只把「逐穿戴者复制」换成
  //     `chr:"*"` + **`wear:true`**（归属 = 本次施放者本人穿，v472 机制）+ **id 模板 `{chr}`**
  //     ⇒ 实例 id 仍是 `ckml_p5a_卡卡罗` / `ckml_p5b_渊武` …**逐字相同**，卡网 `buffIds` / 窗口各自独立
  //     ⇒ 与复制写法**逐位等价**（等价证明见报告 §2；卡网零漂移零重锁）。
  //   ★ **不许把两层合成一条写死 30%**（D257①）：抄不到的那一层是真值还是上界，取决于该角色轴里有没有那种施放。
  { id:"ckml_p5a_{chr}", chr:"*", wear:true, fromSet:"ckml", skill:"重击", dur:15, zone:"elem", elemType:"导电", value:0.15,
    name:"彻空冥雷5件套·导电+15%(使用重击后15s·第1层)", who:"套装" },
  { id:"ckml_p5b_{chr}", chr:"*", wear:true, fromSet:"ckml", skill:"共鸣技能", dur:15, zone:"elem", elemType:"导电", value:0.15,
    name:"彻空冥雷5件套·导电+15%(使用共鸣技能后15s·第2层)", who:"套装" },
  // ★ v472（112 号 J-29 家族 · 本批试点）：`rslg` 熔山裂谷 5 件套改成**一条通用条目**（不绑角色、只给本人穿）
  //   —— 替代 v471 的 `rslg_p5_安可/炽霞/长离` 三条复制。
  //   原文（`data\声骸-套装.js:7`）p5：「使用共鸣技能时，热熔伤害提升30%，持续15秒。」主语 = 穿戴者自己。
  //   机制（html v472）：`wear:true` ⇒ `isActive` 的归属从「队里有人穿」收成「**本次施放者本人穿**」；
  //     命中遍仍由 `selfSetOnly()` 挡非穿戴者（v356 起既有行为，一字未改）。
  //   id 模板 `{chr}`（`buffIdOf()`）⇒ 实例 id = `rslg_p5_安可` / `_炽霞` / `_长离` **逐字相同**
  //     ⇒ 卡网 `buffIds`、窗口各自独立 ⇒ 与复制写法**逐位等价**（等价的实测见报告 §3）。
  //   ★ 收益：名单外的角色穿上这套（卡网 `setOverride` / 用户手动换配装）**也能吃到**（复制写法吃不到）。
  { id:"rslg_p5_{chr}", chr:"*", wear:true, fromSet:"rslg", skill:"共鸣技能", dur:15, zone:"elem", elemType:"热熔", value:0.30,
    name:"熔山裂谷5件套·热熔+30%(使用共鸣技能后15s)", who:"套装" },
  // ★ v473（复制条目收敛）：`xgcf` **2 条 → 1 条** —— `chr:"*"` + `wear:true` + id 模板 `{chr}`，
  //   实例 id 仍是 `xgcf_p5_忌炎` / `xgcf_p5_秧秧`（账本逐字相同），只把「逐穿戴者复制」换成通用条目。
  //   原文 p5「使用变奏技能登场时，气动伤害提升30%，持续15秒。」主语 = 穿戴者自己 ⇒ 判据照旧是 `skill:"变1"`。
  { id:"xgcf_p5_{chr}", chr:"*", wear:true, fromSet:"xgcf", skill:"变1", dur:15, zone:"elem", elemType:"气动", value:0.30,
    name:"啸谷长风5件套·气动+30%(变奏技能登场后15s)", who:"套装" },
  // ============================================================
  // ★ v475：**第一次用「通用写法」接新套装**（不再逐穿戴者复制）—— `nybs` 凝夜白霜。
  // ------------------------------------------------------------
  // 原文（`data\声骸-套装.js:6`，来源 = 库街区官方 WIKI 合鸣 `catalogueId=1219`，**抓取时间未记**）：
  //   p2「冷凝伤害提升10%」→ 走 `echoBonus()` 的 `set.p2.includes(elem)` 属性通道（本来就生效，**不重复落条目**）
  //   p5「使用**普攻或重击**后，冷凝伤害提升10%，该效果**可叠加3层**，持续15秒。」
  // 落区（v458 落区族）：「冷凝伤害提升」⇒ 属性增伤区 `zone:"elem"` + `elemType:"冷凝"`（**无「倍率」二字 ⇒ 不是 `mult`**）。
  // 触发面：原文只给类型词「普攻或重击」、不点名技能 ⇒ `skill:"普攻"` + `triggerTypes:["普攻","重击"]`
  //   （与 `chenri_p5_{chr}` 同一写法；判据仍是 `isActive` 的「伤害类型 ∪ 施放类型」并集，D233）。
  // ★ v476（112 号 **J-32** 经理裁决 = **改真层数**）：v475 落的是「满 3 层 = 0.30 一条」，虚高已撤。
  //   原文（WIKI 合鸣页逐字复核，`C:\001-game-ww\鸣潮Wiki数据\合鸣效果_Resonance.json`
  //     → `1212037090995421184` 的 5 件套单元格）：「使用普攻或重击后，冷凝伤害提升10%，该效果可叠加3层，持续15秒。」
  //   「**该效果可叠加3层**」= 每次普攻/重击 +1 层、最多 3 层（没有「触发时获得 3 层」这种读法）
  //   ⇒ 与 `liujin`（「可叠加3层，持续5秒」）**同形**，照 `liujin` 的既有范式落**真层数**：
  //     `DATA_STATES.<穿戴者>.stack.霜层`（每层 10%、3 层封顶、15 秒整窗刷新）+ `hit/after` 叠层规则。
  //   ★ 为什么**不能**照 `ckml` 落「3 条独立窗口」（D257 的另一半情形）：`ckml` 是「重击一层 + **共鸣技能**一层」
  //     = 两个**不同的**触发词各开一条；本套只有一个触发词，3 条窗会**在同一击里全部打开** ⇒ 与写死 0.30 等价。
  //   ★ 代价（v476 当时登记的选项 C）—— **v481 已收口**：`stack` 只能逐角色声明导致
  //     v475 的「名单外角色穿上也能吃」一度被撤销（`心`/`珂莱塔` 这类未登记者穿上 = 0）。
  //     v481 新增通用声明块 `window.DATA_STATES_GENERIC`（按受益者实例化）⇒ 真层数与通用化不再二选一，
  //     `珂莱塔.nyWear` 从结构性 0 恢复真层数收益（卡片在 v481 重新生成并留 `relock` 痕迹）。
  //   ★ 套装门用 `zone:"utility"` 的静态条目（`liujin_own` 同形）：`stack.buff` / 规则 buff 没有 `fromSet` 字段 ⇒
  //     套装归属只能由静态条目给一次，规则里用 `hasBuff()` 判（D156 同一件事只写一份判据）。
  //   ★ **v481（112 号 D276）**：这三条**逐穿戴者复制**的门（`nybs_own_凌阳/釉瑚/折枝`）收成**一条通配门** ——
  //     凝夜白霜的 `stack` 与叠层规则已迁到 `window.DATA_STATES_GENERIC`（`id:"nybs_p5"`，`whenSet:"nybs"`），
  //     门也必须跟着通用化，否则名单外角色穿上这套拿不到门 ⇒ `hasBuff` 恒 false ⇒ 仍然结构性 0。
  //     写法 = `chr:"*"` + `wear:true`（= 本次施放者**本人**穿这套，v472）+ **id 模板 `{chr}`**（v472）⇒
  //     实例 id 仍是 `nybs_own_凌阳 / _釉瑚 / _折枝`（与复制写法**逐字相同**，卡网 `buffIds` 零漂移），
  //     新的穿戴者（如珂莱塔）自动得到 `nybs_own_珂莱塔`。声明侧用 `hasBuff('nybs_own_' + selfCN)` 读它。
  { id:"nybs_own_{chr}", chr:"*", wear:true, fromSet:"nybs", skill:"任意", dur:999, zone:"utility", value:0,
    name:"凝夜白霜·穿着中（声明侧套装门·{chr}）", who:"套装" },
  // ★ v475：`smwgzy` 碎梦亡鬼之魇 —— **p1（1 件套）是它唯一的一段**，拆成两条（普攻 / 重击两个增伤桶）。
  //   原文（`data\声骸-套装.js:15`，同源）p1：
  //     「角色为敌人添加【骇破·偏移】时，自身普攻伤害加成和重击伤害加成提升35%，持续15秒。」
  //   ★ 「到底哪几段没接」（派单点名）：本套在数据里**只有 p1** —— 没有 p2、没有 p3、没有 p5
  //     （`gen_echo_set.py` 按官方「N件套」小节切段，官方这句就挂在 1 件套下）⇒ 所谓「2 件套通道不含属性名」
  //     在本套**结构性不存在**（`set.p2` 是 undefined，`echoBonus()` 那一行直接跳过）；v464 记的
  //     「5/3 件套 0 读点」与「p3 型 0 读点」指的是**同一段**（唯一那一段），不是两段。
  //   落区（v458 落区族）：「普攻伤害加成 / 重击伤害加成」⇒ 增伤区 `zone:"skill"` + `type`（限定语 = 类型词；
  //     `case "skill"` 按**伤害类型** `sdTypes` 过滤 ⇒ 「普攻伤害加成」不会给到「普攻施放、重击伤害」那种技能）。
  //   触发面：「为敌人添加【骇破·偏移】时」—— v475 用的是 `onEffect:"骇破·偏移"`（同句先例 4 条：`lx_c4_elem` /
  //     `lbk_c2_deep` / `lbk_c5_skl` / `lbk_hb30`；偏移不是异常效应，不能混进「附加效应」通路，见 32 号 §2）；
  //     **v476 起改成技能白名单**（理由见下）。
  //   ★ v476（112 号 **J-33** 经理裁决 = 修「自身施加」）：判据从 `onEffect:"骇破·偏移"` 改成**技能白名单**
  //     ＝「**她自己**施加骇破·偏移的那几个技能」（与 v467 菲比 / v468 ② 同一写法，D182/D156 同源，**没有新造第二套**）。
  //   为什么必须换：`isActive` 的 `onEffect` 分支 = `canApplyEffect(ev.chr, eff) || appliedEffects.has(eff)`，
  //     而全库 `CHARS[].effects` 都是空数组 ⇒ 实际只剩「本场战斗里**任何人**施加过即长期成立」
  //     ⇒ 队友（露西）开门、穿戴者（**心**自己一次都没施加）也吃 35%（v475 的 `rotation/心@c0.smWear`
  //     就是这么来的 —— 那张卡当时已在 note 里标了「按已实现口径」）。原文主语是**穿戴者自己**
  //     （「角色为敌人添加…时，**自身**…」）⇒ 判据必须「本人施加」。
  //   ★ 为什么**不能**保留 `chr:"*"`+`wear`+`skills`（那样还能保住通用化）：技能 id 跨角色重名 ——
  //     `心` 也有 `e01`/`z31`，而「施加骇破的是露西的 e01/z31」⇒ 通配条目会给心假开窗。
  //     ⇒ 退回**逐穿戴者**（与 v467 菲比同一处理）。白名单不是手抄：取自 `data\角色-技能.js` 里
  //     `applyOffset === "骇破·偏移"` 的技能码 —— 全库只有 丽贝卡（z31/z41/r02/变01/变11）与 露西（z31/e01/e21），
  //     `心` 一个都没有 ⇒ 她穿上这套 **结构性 0**（与原文一致：她不施加骇破，就不该有这 35%）。
  // ★ P1-3 回扫（lane-a）：**白名单 → 真附加**。原文主语 = **穿戴者本人**（「角色为敌人添加…时，**自身**…」，
  //   与 `qing_set5` / `lx_c4_elem` 同句式）；v476 之所以退回技能白名单，是因为当时的 `onEffect` 裸判据读
  //   「本场**任何人**施加过即长期成立」（队友开门）。v569 起有 `realAttach` 原语 ⇒ 白名单可以拆掉：
  //   `realAttach:"self"` = 那一笔的**声明者**必须 == 本次施放者（`by` 空 ⇒ 施放者本人），
  //   恰好就是「本人添加」；`skipEffects` / ICD / 链门挡掉的施放**什么都不记** ⇒ 不再虚开窗。
  //   ⚠ 与 v477 白名单的差别只在判据面：白名单里的 5 条/3 条技能**全部**是真附加面（`applyOffset:"骇破·偏移"`），
  //     所以正常路径同拍同窗；差别出现在「被门挡掉」（改后不开）与「规则式附加」（改后也算）。
  { id:"smwgzy_p1a_丽贝卡", chr:"丽贝卡", fromSet:"smwgzy", onEffect:"骇破·偏移", realAttach:"self", dur:15,
    zone:"skill", type:"普攻", value:0.35,
    name:"碎梦亡鬼之魇·普攻伤害加成+35%(本人添加骇破·偏移后15s)", who:"套装" },
  { id:"smwgzy_p1b_丽贝卡", chr:"丽贝卡", fromSet:"smwgzy", onEffect:"骇破·偏移", realAttach:"self", dur:15,
    zone:"skill", type:"重击", value:0.35,
    name:"碎梦亡鬼之魇·重击伤害加成+35%(本人添加骇破·偏移后15s)", who:"套装" },
  { id:"smwgzy_p1a_露西", chr:"露西", fromSet:"smwgzy", onEffect:"骇破·偏移", realAttach:"self", dur:15,
    zone:"skill", type:"普攻", value:0.35,
    name:"碎梦亡鬼之魇·普攻伤害加成+35%(本人添加骇破·偏移后15s)", who:"套装" },
  { id:"smwgzy_p1b_露西", chr:"露西", fromSet:"smwgzy", onEffect:"骇破·偏移", realAttach:"self", dur:15,
    zone:"skill", type:"重击", value:0.35,
    name:"碎梦亡鬼之魇·重击伤害加成+35%(本人添加骇破·偏移后15s)", who:"套装" },
  // ============================================================
  // ★ v465：**轻云出月 5 件套铺开到全部穿戴者**（112 号 J-26 经理裁决 = 接受「撤销低估」）
  // ------------------------------------------------------------
  // 原文（`data\声骸-套装.js:13`，来源 = 库街区官方 WIKI 合鸣 `catalogueId=1219`，**抓取时间未记**）：
  //   p2「共鸣效率提升10%」 → `qingyun_p2`（v464 已接，ER 不进伤害乘区）
  //   p5「使用延奏技能后，**下一个登场的共鸣者**攻击力提升22.5%，持续15秒。」
  // 判据（v458 落区族）：攻击提升 → `zone:"atk"`；「下一个登场的」→ 既有 `forNext:true`
  //   （`html:6429` 把 `forChr` 定向成 `ctx.nextChr`，与 `fei_set_atk` 同一套判据 —— **没有新造第二套**）。
  // 为什么逐穿戴者写 19 条、而不是一条 `chr:"*"+fromSet`：
  //   ① 静态条目读不到「本次施放者」——`chr:"*"` 的 `fromSet` 判定是 `axisChrs.some(...)`
  //      （`html:3071`），即「**队里有人穿**」就成立，不是「**这一下施放的人穿**」；
  //   ② 实测（本批 `.jxai\tmp\v465\A.json`，同一份卡网）：一条 `chr:"*"` 的通用写法会把 22.5% 发给
  //      **没穿这套的人** —— `plan_jin` 里折枝穿这套，但 今汐的延1@0 把 buff 发给了**守岸人**
  //      （+1,060.093 = 守岸人 10 行之和）、`plan_zanfei` 里 赞妮自己的延1@19.27 把窗口续到 34.27
  //      （+40,826.569）⇒ 这不是「撤销低估」，是**新造伤害**。改成逐穿戴者绑 `chr` 后两条基线
  //      **一位不动**（本批 §4 逐行归因）。
  //   ③ 逐穿戴者绑 `chr` 也是本套的**历史写法**（`fei_set_atk`／`lok_set_atk`／`zhe_set_atk` 三条），
  //      本批只是把它铺满 19 个穿戴者；3 条历史 id **保持原样不改名**（纯账本改名会让 22 张卡无谓重锁）。
  // 19 个穿戴者的枚举口径（两条通路都查过，见报告 §2）：
  //   · 卡网 `spec.set`（含 comp 侧面板）：17 人 —— 丹瑾/凌阳/卡卡罗/吟霖/安可/忌炎/散华/桃祈/洛可可/
  //     渊武/珂莱塔/白芷/秋水/秧秧/维里奈/莫特斐/鉴心
  //   · 手写配装表 `data\方案-配装.js`（`DATA_ECHO_CONFIG`）：菲比／洛可可／折枝 —— 多出 菲比、折枝
  //   · `SET_BY_ELEM`（`buildDefaultEchoConfig`）：**0 人** —— 六个属性没有一个映射到 `qingyun`
  //   ⇒ 17 ∪ {菲比, 折枝} = **19 人**。
  { id:"qingyun_atk_丹瑾",   chr:"丹瑾",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"丹瑾" },
  { id:"qingyun_atk_凌阳",   chr:"凌阳",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"凌阳" },
  { id:"qingyun_atk_卡卡罗", chr:"卡卡罗", fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"卡卡罗" },
  { id:"qingyun_atk_吟霖",   chr:"吟霖",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"吟霖" },
  { id:"qingyun_atk_安可",   chr:"安可",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"安可" },
  { id:"qingyun_atk_忌炎",   chr:"忌炎",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"忌炎" },
  { id:"qingyun_atk_散华",   chr:"散华",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"散华" },
  { id:"qingyun_atk_桃祈",   chr:"桃祈",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"桃祈" },
  { id:"qingyun_atk_渊武",   chr:"渊武",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"渊武" },
  { id:"qingyun_atk_珂莱塔", chr:"珂莱塔", fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"珂莱塔" },
  { id:"qingyun_atk_白芷",   chr:"白芷",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"白芷" },
  { id:"qingyun_atk_秋水",   chr:"秋水",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"秋水" },
  { id:"qingyun_atk_秧秧",   chr:"秧秧",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"秧秧" },
  { id:"qingyun_atk_维里奈", chr:"维里奈", fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"维里奈" },
  { id:"qingyun_atk_莫特斐", chr:"莫特斐", fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"莫特斐" },
  { id:"qingyun_atk_鉴心",   chr:"鉴心",   fromSet:"qingyun", skill:"延1", dur:15, zone:"atk", value:0.225, forNext:true, scope:"onfield",
    name:"轻云出月5件套·延奏后登场角色攻击+22.5%(15s)", who:"鉴心" },
  // —— 清宵/达妮娅/莫宁 突破加成（此前漏加）——
  // ★ v390 B12：这四人（清宵/达妮娅 及上面的赞妮/今汐）的突破已改由引擎 `brkOf()` 统一读 CHAR_DB，四条手工增益删除。
  //   ⚠ 顺带改正一处原文错：达妮娅真突破是「攻击 12% + **暴击伤害 16%**」（1211.json skillprop =
  //     暴击伤害提升 2.40%+2.40%+5.60%+5.60%），旧增益 `da_bc` 写成了「暴击+8%」→ 已按原文换掉。
  //   ⚠ 清宵的爆伤 16% 原本只在这里，现在写在 CHAR_DB 的 `bCdm`（数据补回），数字不变。
  // —— 清宵 4C 天傀劫煞首位触发（附加集谐偏移后气动+10%，15s）——
  // ★ v577（J-73 · 套装 `onEffect` 批 9；112 号 §7.98）：按原文收成「**本人真附加那一拍**」。
  //   原文（`data\声骸-首位.js` `qing`（天傀劫煞）逐字，v568 §行 50 已摘全）：
  //   「…在首位装配该声骸技能时，自身气动伤害加成提升10.00%；**为目标附加【集谐·偏移】时**，
  //    自身气动伤害加成**额外**提升10.00%，持续15秒。」
  //   ⇒ ① 触发 = **清宵本人真附加**集谐·偏移那一拍（不是"她会附加"这个静态事实）；
  //     ② 受益 = **自身**（`chr:"qing"` + 无 team/forChr ⇒ 命中遍只作用于清宵本人，原样）；
  //     ③ 刷新 = **每次真附加**各刷 15s（不是每击）。
  //   旧写法 `chr:"qing"` + `onEffect`（无 `realAttach`）= 读 `canApplyEffect(清宵,"集谐·偏移")`，
  //   而清宵 `CHARS.effects=["集谐·偏移"]` **恒真** ⇒ 她**每一击**都开窗/续窗，连带「声明≠附加」：
  //   实测 `skipEffects` 关掉附加（目标身上 0 层集谐·偏移）时窗照开、`a01` 仍吃 8381.569（无 buff 7966.64）。
  //   与首位面板那 +10% **不是双算**：面板 `ECHO_4C['qing'].first.elem=0.10` 是前半句（装配即得），
  //   本条是后半句「附加时**额外**+10%」（v568 行 50 已核过原文全文，MEMORY 第 3443 行那条「疑似双算」据此关闭）。
  //   改法 = `realAttach:"self"`（v569 起原语：那一笔的**声明者**必须是本次施放者）—— 引擎 0 行。
  { id:"qing_4c_trig", chr:"qing", onEffect:"集谐·偏移", realAttach:"self", dur:15, zone:"elem", elemType:"气动", value:0.10,
    name:"天傀劫煞首位触发·气动+10%(附加集谐偏移后15s)", who:"清宵" },
  // —— 清宵（气动·集谐主C）——
  // ★ v578（J-73 · 套装 `onEffect` 批 10；112 号 §7.99）：`qing_set5`/`qing_set5c` 触发面按原文收成「**穿戴者本人真附加那一拍**」。
  //   原文（`data\声骸-套装.js` `qingxie` p5，逐字）：「**角色**为敌人添加【集谐·偏移】**时**，
  //   自身暴击伤害提升20%，气动伤害提升30%，持续15秒。」
  //   ⇒ ① 触发 = **穿戴者（清宵）本人真附加**那一拍；② 受益 = **自身**（`chr:"qing"` + 无 team/forChr，
  //     命中遍「角色专属」分支只给清宵）；③ 刷新 = **每次真附加**各刷 15s。
  //   「角色…时，自身…」在这套里 = **穿戴者本人**（不是"队伍中的任意角色"）—— 同句式在本库的既定口径有先例：
  //     `xjtdzl` p3「**角色**施放声骸技能时，**自身**重击伤害加成…」= `wear:true` + 自身受益（v483 批，
  //     `baseline-gen.mjs` 该处注释原话「主语是**穿戴者本人**」）；`rdzfzg`「角色获得护盾时，自身…」、
  //     `mtyxzd`「角色获得护盾时，自身…」、`sxbazm`「角色共鸣能量为0时，自身…」同族。
  //     ⚠ 与此对照：同角色的 `qing_c4_atk` 原文写的是「**队伍中的角色**附加…**该角色**攻击提升」（v571 = 跨角色 + 附加者本人），
  //     `qing_4c_trig`（天傀劫煞）写的是「**自身**…为目标附加…时」（v577 = 本人）—— 三处原文主语不同，不可互抄。
  //   旧写法 `onEffect` 无 `realAttach` ⇒ 读 `canApplyEffect(清宵,"集谐·偏移")` 恒真（`CHARS.effects` 就带它）
  //     ⇒ **每一击**都开窗/续窗 + 「声明≠附加」（`skipEffects` 关掉附加时窗照开）。改法 = `realAttach:"self"`（v569 原语，引擎 0 行）。
  { id:"qing_set5",   chr:"qing", fromSet:"qingxie", onEffect:"集谐·偏移", realAttach:"self", dur:15, zone:"elem", elemType:"气动", value:0.30, name:"清邪荡煞之心5件套·气动+30%(集谐偏移后15s)", who:"清宵" },
  { id:"qing_set5c",  chr:"qing", fromSet:"qingxie", onEffect:"集谐·偏移", realAttach:"self", dur:15, zone:"cdm",  value:0.20, name:"清邪荡煞之心5件套·爆伤+20%(集谐偏移后15s)", who:"清宵" },
  // ★ dmg-g6-readers（2026-12-12 · W-27 裁定 · ADR-10）：**删除静态 `qing_lock`**（原：
  //   `{ chr:"qing", skill:"a01", dur:15, zone:"deep", value:0.65, team:true }` —— 「心识锁定 15 层·伤害加深 +65%·全队」）。
  //   原文（1413.json skill[2]/skill[7] 逐字）：「目标每拥有 1 层【心识锁定】，受到**清宵**以下技能伤害加深 2%，
  //   前 7 层每层额外加深 5%。· 重击·弦剑、普攻·昙体仙身、闪避反击·昙体仙身、重击·天钧荡煞·昙体仙身、共鸣解放
  //   天光云影沧澜兴。」⇒ ①范围=**只有清宵的 5 类技能**（不发给队友、也不放大别的技能）
  //   ②数值=**按真实层数逐层算**（0~15/25 层），不是「恒 15 层 = +65%」。
  //   逐层那一半已由 `DATA_STATES.清宵.rules` 的 `add:{deep:"0.02*心识锁定+0.05*min(7,心识锁定)"}` 按原文接全；
  //   本条静态条目与它**并存 ⇒ 清宵本人双算、队友白吃 65%**。裁定：保留逐层、删除本静态条目（依据见 ADR-10）。
  //   ⚠ 别再按旧写法复活它：`qing_lock` 的 65% 恰好等于「15 层满配」的 0.02×15+0.05×7，容易被误当成另一条机制。
  // v356 去双算：云琅「附加效应后气动+56%(2s)」由 weaponResoBuffs() 的 wp:qing:0 产生，
  //            「无视防御10%」由 wp:qing:top:def 产生；静态常驻副本（qing_wp/qing_wpdef）已删。
  // —— 达妮娅（集谐核心副C）——
  // 剪心辑梦之影5件套（官方）：添加【震谐·偏移】或【集谐·偏移】时，队伍中角色谐度破坏增幅+20点(30s)
  //   ⚠️「谐度破坏增幅」不是伤害加成 -> 不计入伤害（以官方为准，已从伤害 buff 中剔除）
  // { id:"da_set_atk", chr:"da", fromSet:"jianxin", skill:"变1", dur:20, zone:"atk", value:0.20, name:"剪心辑梦之影5件套·谐度破坏增幅+20点(30s)", who:"达妮娅" },
  { id:"da_echo_atk", chr:"da", skill:"任意", dur:999, zone:"atk", value:0.10, name:"剪心辑梦之影2件套·攻击+10%(常驻)", who:"达妮娅" },
  // ══════ 第 4 批：陆·赫斯 / 爱弥斯 ══════
  // v365 B3：C1 原文只给「空中攻击伤害加成提升150%」，原来只写 type:"普攻" → 全部普攻类（a01/空01/a21/r1…）齐吃 +150%（实测各 +82%）。
  //   收窄到 onlySkills（空01~空06 = 空中攻击各段；空11 = 空中重击若存在）。
  // v370：原文「空中攻击伤害加成提升150%」——「空中攻击」是**施放类型**（用户 2026-11-15 拍板：空中攻击/闪避反击 一律算普攻），
  //   原来写的 type:"普攻" 是按**伤害类型**过滤（碰巧这 6 条空中攻击的伤害类型都是普攻），口径不对 → 改成 onlyCastTypes。
  { id:"lh_c1_skl",  chr:"陆·赫斯", chain:1, skill:"任意", onlySkills:["空01","空02","空03","空04","空05","空06"], onlyCastTypes:["普攻"], dur:999, zone:"skill", value:1.50, name:"陆·赫斯1链·空中攻击伤害加成提升150%", who:"陆·赫斯" },
  { id:"lh_c2_mult", chr:"陆·赫斯", chain:2, skill:"s1", onlySkills:["r1"], dur:999, zone:"mult", value:0.60, name:"陆·赫斯2链·共鸣解放于永冻中释义倍率+60%", who:"陆·赫斯" },
  { id:"lh_c3_mult", chr:"陆·赫斯", chain:3, skill:"s1", onlySkills:["e11","e21","e31","空11","a21"], dur:999, zone:"mult", value:1.36, name:"陆·赫斯3链·斩杀日冕系/判决大地裂响/日髓阵列倍率+136%", who:"陆·赫斯" },
  // v365 B3：原 onlySkills:["谐1"] 把 +20% 只挂在谐度破坏那一次命中上（而谐1 是固定公式伤害、不吃增伤）→ 实际等于没生效，已删 onlySkills。
  //   残余缺口：触发仍限「陆·赫斯本人造成谐度破坏」（chr 门），原文是「队伍中的角色」——改为 chr:"*" 会撞引擎的链数门（ECHO_CONFIG["*"] 不存在 → 4 链判不通过），已记入 23 号欠账。
  { id:"lh_c4_dmg",  chr:"陆·赫斯", chain:4, skill:"谐1", dur:20, zone:"dmg", value:0.20, name:"陆·赫斯4链·造成谐度破坏后全队伤害+20%(20s)", who:"陆·赫斯", scope:"team" },
  { id:"lh_c5_skl",  chr:"陆·赫斯", chain:5, skill:"s1", onlySkills:["变1","延1"], dur:999, zone:"skill", value:0.80, name:"陆·赫斯5链·变奏注入黎明以前/延奏致濒死以答伤害加成+80%", who:"陆·赫斯" },
  { id:"lh_c5_mult", chr:"陆·赫斯", chain:5, skill:"s1", onlySkills:["e01"], dur:999, zone:"mult", value:0.50, name:"陆·赫斯5链·共鸣技能流金回潮倍率+50%", who:"陆·赫斯" },
  { id:"lh_c6_vuln", chr:"陆·赫斯", chain:6, skill:"谐1", onlySkills:["e11","e21","e31","a21","空11"], dur:25, zone:"vuln", value:0.30, name:"陆·赫斯6链·造成谐度破坏后目标受斩杀日冕系伤害+30%(25s)", who:"陆·赫斯" },
  // v365 B3：原 lh_c6_dmg（zone dmg +120%，按满 3 层常驻）与 机制-修正.js 的「0.40×层」双算（3 层时 r1 倍率 3529.02，原文只该 2336）。
  //   已删除本条，C6 的「每层 +40%、上限 120%」改由 机制-修正.js 一条动态条目放在**增伤区**（按实际层数、min(3,层)）。

  // 爱弥斯
  // v365 B3：原 ams_c1_cdm（C1 即刻响应下重击暴伤 +300%，chain:1、常驻、不看即刻响应）已删除 ——
  //   它与 机制-修正.js 里同一条 MODS（z02/z12 + 轴行资源>0）同时在跑 → 双算 +600%，0 链也白拿。
  //   现在只留 MODS，并补上 chainMin:1 与四个重击技能（z01/z02/z11/z12），见 机制-修正.js。
  { id:"ams_c2_mult",chr:"爱弥斯", chain:2, skill:"任意", onlySkills:["e01","e11"], dur:999, zone:"mult", value:1.00, name:"爱弥斯2链·光翼共奏·登台/降临倍率+100%", who:"爱弥斯" },
  { id:"ams_c3_mult",chr:"爱弥斯", chain:3, skill:"任意", onlySkills:["r31"], dur:999, zone:"mult", value:1.00, name:"爱弥斯3链·星辉破界而来·终结倍率+100%", who:"爱弥斯" },
  { id:"ams_c3_m2",  chr:"爱弥斯", chain:3, skill:"任意", onlySkills:["r21"], dur:999, zone:"mult", value:0.40, name:"爱弥斯3链·星辉破界而来·过载倍率+40%", who:"爱弥斯" },
  // ★ 2026-12-15 机制修复批：触发面按原文补全 6 个技能（变奏两种 + 合击·突刺 2 + 光翼共奏 2）
  //   原文 C4：「施放变奏技能以旋律穿越长空、变奏技能携星辉降临于此、共鸣技能合击·突刺、
  //   共鸣技能光翼共奏时，队伍中的角色全属性伤害加成提升 20%，持续 30 秒。」
  { id:"ams_c4_elem",chr:"爱弥斯", chain:4, skills:["变01","变11","r01","r11","e01","e11"], dur:30, zone:"elem", elemType:"ALL", value:0.20, name:"爱弥斯4链·变奏/合击/光翼后全队全属性+20%(30s)", who:"爱弥斯", scope:"team" },
  { id:"ams_c6_vuln",chr:"爱弥斯", chain:6, skill:"任意", type:"共鸣解放", dur:999, zone:"vuln", value:0.40, name:"爱弥斯6链·目标受到其共鸣解放伤害提升40%", who:"爱弥斯" },
  // ══════ 珂莱塔（技能 id 已查实）══════
  { id:"kl_c1_crit", chr:"珂莱塔", chain:1, skill:"任意", dur:999, needFlag:true, zone:"crit", value:0.125, name:"珂莱塔1链·对解离目标暴击+12.5%(条件)", cond:{"解离":{op:">=",v:1}}, condText:"目标拥有【解离】效果", who:"珂莱塔" },
  { id:"kl_c2_mult", chr:"珂莱塔", chain:2, skill:"s1", onlySkills:["e22"], dur:999, zone:"mult", value:1.26, name:"珂莱塔2链·共鸣解放致死以终倍率+126%", who:"珂莱塔" },
  { id:"kl_c3_mult", chr:"珂莱塔", chain:3, skill:"s1", onlySkills:["e01","e11"], dur:999, zone:"mult", value:0.93, name:"珂莱塔3链·暴力美学/示我璀璨倍率+93%", who:"珂莱塔" },
  // ★ v379 B6 补丁批：C4 两处按原文改正 —— ①触发是**三条**重击系（z01 重击 / z11 限制性策略 / z21 末路见行），
  //   原来只写 skill:"z01"；②原文是「**队伍中的角色**共鸣技能伤害加成提升25%」，原来的 onlySkills 把队伍加成
  //   锁成她自己那 3 条技能（队友 0 收益，实测菲比 e01 加不加都是 1.877）→ 删掉 onlySkills，只留 scope:"team"。
  { id:"kl_c4_skl",  chr:"珂莱塔", chain:4, skills:["z01","z11","z21"], dur:30, zone:"skill", type:"共鸣技能", value:0.25, name:"珂莱塔4链·重击/限制性策略/末路见行→全队共鸣技能伤害+25%(30s)", who:"珂莱塔", scope:"team" },
  { id:"kl_c5_mult", chr:"珂莱塔", chain:5, skill:"s1", onlySkills:["z21"], dur:999, zone:"mult", value:0.47, name:"珂莱塔5链·重击末路见行倍率+47%", who:"珂莱塔" },
  { id:"kl_c6_mult", chr:"珂莱塔", chain:6, skill:"s1", onlySkills:["e31"], dur:999, zone:"mult", value:1.866, name:"珂莱塔6链·共鸣解放死兆倍率+186.6%", who:"珂莱塔" },
  // ★ v379 B6 补丁批：两条「原文数值齐全、此前全库 0 条目」的固有按原文接上（47 号报告 §7 Q6-10 / 审计 KL-3、KL-4）
  //   ① 共鸣回路【揭幕者】「【灵萃】达到上限时，获得揭幕者效果。共鸣解放新浪潮时代、共鸣解放死兆、
  //      共鸣解放致死以终的伤害倍率提升80%，枪花轮舞状态时若切换至其他角色或枪花轮舞状态结束时，效果结束。」
  //      → 三条共鸣解放（e21 新浪潮时代 / e31 死兆 / e22 致死以终）各 +80% 倍率。
  //      ★ threshold-resource-buffs（2026-12-10）：**近似下线，改读真资源** —— `resGate:{res:"灵萃",min:120}`
  //        （读值口 = `Mech.stackLive` → `DATA_STATES.珂莱塔.res.灵萃`，与 1 链/2 链那套「读真状态」同一原语）。
  //        语义：灵萃满 ⇒ 揭幕者成立；退出枪花轮舞（e22 致死以终）由规则清空灵萃 ⇒ 本条自动失效。
  //        ⚠ **必须同时带 `skills` 与短 `dur`**：`TL.preloadBuffs` 只预加载 `dur>=999 && !b.skills` 的条目、
  //        且**预加载不查 `resGate`**；命中遍也不复查它 ⇒ 若沿用 `dur:999` 无 `skills`，本批一改就会在 t=0
  //        被无条件挂上（实测：单技能卡 +8.31%、整轴 68 张全漂）。带 `skills`（= 触发名单）后走每事件
  //        `triggerBuffs`，`resGate` 那一刻真读资源；`dur:0.05` = 窗口只覆盖本次命中（下一击重判）。
  { id:"kl_pass_mult", chr:"珂莱塔", skills:["e21","e31","e22"], dur:0.05, zone:"mult", value:0.80, onlySkills:["e21","e31","e22"],
    resGate:{ res:"灵萃", min:120 },
    name:"珂莱塔固有·揭幕者：共鸣解放新浪潮时代/死兆/致死以终倍率+80%(灵萃满)", who:"珂莱塔" },
  //   ② 固有【艺术至上】+【解离】「变奏技能入冬叹调、共鸣技能示我璀璨、共鸣解放死兆、重击末路见行可以为命中的目标
  //      附加解离效果。」／「解离：珂莱塔攻击携带解离效果的目标，造成伤害时忽视目标18%防御。」
  //      解离由她自己 4 条技能施加（变1 / e11 / e31 / z21）→ 按常驻近似（她自己的账，不给队伍）。
  { id:"kl_jl_def",   chr:"珂莱塔", dur:999, zone:"def", value:0.18,
    name:"珂莱塔固有·解离：攻击携带解离的目标时忽视18%防御(自身·常驻近似)", who:"珂莱塔" },
  // ══════ 第 3 批：露西 / 丽贝卡 / 西格莉卡 ══════
  // 露西1链：变奏后攻击+20%(14s)
  { id:"lx_c1_atk",  chr:"露西", chain:1, skill:"变1", dur:14, zone:"atk", value:0.20, name:"露西1链·变奏·过时幻觉后攻击+20%(14s)", who:"露西" },
  // 露西3链：覆写篡改倍率+50%/爆伤+100%；运动失能倍率+65%；数据崩解倍率+65%
  { id:"lx_c3_mult", chr:"露西", chain:3, skill:"任意", onlySkills:["r01","r11"], dur:999, zone:"mult", value:0.50, name:"露西3链·覆写篡改倍率+50%", who:"露西" },
  { id:"lx_c3_cdm",  chr:"露西", chain:3, skill:"任意", onlySkills:["r01","r11"], dur:999, zone:"cdm", value:1.00, name:"露西3链·覆写篡改暴击伤害+100%", who:"露西" },
  // v364 B2：3链第三条「欺骗程式·运动失能的伤害倍率提升65%」此前漏条目（r11b = 运动失能伤害）
  { id:"lx_c3_r11b", chr:"露西", chain:3, skill:"任意", onlySkills:["r11b"], dur:999, zone:"mult", value:0.65, name:"露西3链·欺骗程式·运动失能倍率+65%", who:"露西" },
  // v364 B2：5链 = 光学欺骗层数上限 1→2 + 受击获得 1 层（180s 冷却）+ 触发时获得 150% 攻击力护盾（10s）。
  //   三条都不产生伤害 → 只登记为 utility「不进伤害」（1511.json C5 原文）
  { id:"lx_c5_util", chr:"露西", chain:5, skill:"任意", dur:999, zone:"utility", value:0, name:"露西5链·光学欺骗上限2层/受击获得/触发时护盾（不进伤害，手动标记）", who:"露西" },
  // 露西4链：附加骇破偏移后 全队全属性+20%(20s)
  //   ★ v478（112 号 **J-35**）：原文逐字（`_appfeng-cache\1511.json` mingzuo[3]「夜之城没有活着的传奇」）——
  //     「**队伍中的角色**附加【骇破·偏移】**后**，使**队伍中的角色**全属性伤害加成提升20%，持续20秒。」
  //     ⇒ 触发主语 = **队伍中的角色**（任何队友施加都算），受益 = **队伍中的角色**（全队）。
  //     旧写法 `chr:"露西"` ⇒ `isActive` 先过 `chrSame(b.chr, ev.chr)` ⇒ **只有露西自己的事件能开窗**，
  //     队友（丽贝卡）施加骇破不会给她开窗 = **少算**（v477 §7-1 登记）。
  //     改通配后**必须**声明 `chainOf:"露西"`：本条目是**露西的**共鸣链 C4 条款，链门要读**她**的链数 ——
  //     读 `b.chr`（`"*"`）会得到 `cfg("*") = {}` ⇒ `0 < 4` 恒假 ⇒ 条目**直接失效**（第三层坑，v478 J-35）。
  //   ★ v569（J-73 · 套装 `onEffect` 批 1）：本条打 `realAttach:true`（v570 起同类共 **3** 条：本条 + 丽贝卡
  //     `lbk_c2_deep`/`lbk_hb30`，三条原文都是「**队伍中的角色**附加【骇破·偏移】时/后」）——
  //     `onEffect` 改为只认「**本事件真的附加了【骇破·偏移】**」（引擎 `Engine.Buff.realAttachHit`，
  //     由晚判 pass `TL.lateTrig` 供 `ctx.evAttach`；早判恒 false ⇒ 不会用整场单调集开窗）。
  //     病根（v568 §4.1 实测）：旧读法 = `appliedEffects.has("骇破·偏移")`（本场有人附加过一次就永久为真）
  //     ⇒ ① 滞后一拍（施加那一击自己吃不到，实测 start=12）；② 永不闭合（20s 窗被后续每一击续到 45）。
  //     本批口径：**只改这一条**；其余 12 条 `onEffect`（丽贝卡 C2/`lbk_hb30` 等）一字不动，
  //     "全局切换读法"留给各自的批（112 号 §7.89 分类表）。
  { id:"lx_c4_elem", chr:"*", chainOf:"露西", chain:4, onEffect:"骇破·偏移", realAttach:true, dur:20, zone:"elem", elemType:"ALL", value:0.20, name:"露西4链·附加骇破偏移后全队全属性伤害+20%(20s)", who:"露西", scope:"team" },
  // 露西6链：目标（有骇破偏移/干涉）受到重击伤害+40%、骇破伤害+60%
  { id:"lx_c6_vulnZ",chr:"露西", chain:6, skill:"任意", type:"重击", dur:999, zone:"vuln", value:0.40, name:"露西6链·目标受到重击伤害提升40%", who:"露西" },
  { id:"lx_c6_vulnH",chr:"露西", chain:6, skill:"任意", dur:999, zone:"vuln", value:0.60, name:"露西6链·目标受到骇破伤害提升60%", who:"露西" },
  // 丽贝卡1链：猎手/铁胆系技能倍率+50%
  //   v364 B2：按 1308.json C1 原文收窄——只列「普攻·猎手/重击·猎手/战术闪避·猎手/闪避反击·猎手」
  //   与「普攻·铁胆/战术闪避·铁胆/闪避反击·铁胆」。旧表多算了 z21（重击·铁胆）、空01/空11（空中攻击），
  //   原文 C1 没有这两个（空中攻击不在四条里）。
  { id:"lbk_c1_mult",chr:"丽贝卡", chain:1, skill:"任意", onlySkills:["a01","a02","a03","z01","s11","s12","s01","a11","a12","a13","s31","s32","s21"], dur:999, zone:"mult", value:0.50, name:"丽贝卡1链·猎手/铁胆系技能倍率+50%", who:"丽贝卡" },
  // 丽贝卡·共鸣回路（非链，按模式）：猎手模式暴击伤害+30%；铁胆模式造成伤害无视15%防御。
  //   原文两种模式互斥，而技能本身决定模式（猎手系技能只能在猎手模式施放）→ 直接按技能列表挂，
  //   不需要状态机。共鸣技能/变奏「同时用两把枪」（e01/e11/变01/变11）→ 两把加成一起给。
  //   ★ 空中攻击/哒哒哒/砰砰砰 也补进来（原文是「造成伤害」= 该模式下的一切伤害）：
  //     空01 + z31 归猎手、空11 + z21 + z41 归铁胆。
  //   近似点：共鸣解放（r01/r02，机枪模式）与处决/骇破响应不分模式 → 不给模式加成；
  //           共鸣技能中途切模式的瞬时性未区分（29 号报告 §1.2）。
  { id:"lbk_mod_cdm", chr:"丽贝卡", skill:"任意", onlySkills:["a01","a02","a03","z01","s11","s12","s01","空01","z31","e01","e11","变01","变11"], dur:999, zone:"cdm", value:0.30, name:"丽贝卡·共鸣回路猎手模式暴击伤害+30%", who:"丽贝卡" },
  { id:"lbk_mod_def", chr:"丽贝卡", skill:"任意", onlySkills:["a11","a12","a13","z21","s31","s32","s21","空11","z41","e01","e11","变01","变11"], dur:999, zone:"def", value:0.15, name:"丽贝卡·共鸣回路铁胆模式无视15%防御", who:"丽贝卡" },
  // 丽贝卡2链：全队全属性+20%(30s)；附加骇破偏移后全伤害加深15%(30s)
  //   v364 B2：触发技能按原文补齐——「施放变奏技能·呜呼，来发大的！/蠢货，有本事来抓我！或共鸣解放·狂欢时间！」= 变01/变11/r01
  //   （旧条只挂了 变01 一个）
  { id:"lbk_c2_elem",chr:"丽贝卡", chain:2, skills:["变01","变11","r01"], dur:30, zone:"elem", elemType:"ALL", value:0.20, name:"丽贝卡2链·变奏/解放后全队全属性+20%(30s)", who:"丽贝卡", scope:"team" },
  //   ★ v478（112 号 **J-35**）：C2 第二句原文逐字（`1308.json` mingzuo[1]「哦，原来是你啊！」）——
  //     「**队伍中的角色**附加【骇破·偏移】时，全伤害加深15%，持续30秒。」⇒ 触发主语 = 队伍中的角色（队伍型）。
  //     旧写法 `chr:"丽贝卡"` ⇒ 只有丽贝卡自己的事件能开窗（队友施加 = 少算）。
  //     改通配后必须声明 `chainOf:"丽贝卡"`（C2 是她的链；读 `cfg("*")` 会让 `0 < 2` 恒假 ⇒ 条目失效）。
  //   ★ v570（J-73 · 套装 `onEffect` 批 2）：打 `realAttach:true` —— `onEffect` 改为只认「**本事件真的附加了
  //     【骇破·偏移】**」（引擎 `Engine.Buff.realAttachHit`，由晚判 pass `TL.lateTrig` 供 `ctx.evAttach`）。
  //     原文（`_appfeng-cache\1308.json` mingzuo[1]「哦，原来是你啊！」第二句，逐字）：「**队伍中的角色**附加
  //     【骇破·偏移】**时**，全伤害加深15%，持续30秒。」⇒ ① 触发 = 本事件真附加（跨角色，任何队友都算）；
  //     ② 受益 = **全队**（「全伤害加深」是目标承伤面，主语没再限定人 ⇒ `scope:"team"` 维持原样）。
  //     病根（v568 §4.1 实测）：旧读法 `appliedEffects.has("骇破·偏移")` = 本场有人附加过一次就**永久为真**
  //     ⇒ ① 滞后一拍（施加那一击自己吃不到，实测 `start=10`）；② 永不闭合（30s 窗被后续每一击续到 70）。
  { id:"lbk_c2_deep",chr:"*", chainOf:"丽贝卡", chain:2, onEffect:"骇破·偏移", realAttach:true, dur:30, zone:"deep", value:0.15, name:"丽贝卡2链·附加骇破偏移后全伤害加深15%(30s)", who:"丽贝卡", scope:"team" },
  // 丽贝卡3链：狂欢时间/大烟花 倍率+60%
  // v356 去重：原 lbk_c3_mult 用 onlySkills ["r1","r2"]，但丽贝卡没有 r1/r2（实际是 r01/r02），
  //            该条从未生效；保留下面的 reb_c3_mult（r01/r02）。
  // 丽贝卡5链：附加骇破偏移后 自身普攻伤害加成+20%(8s)
  //   ★ v573（J-73 · 套装 `onEffect` 批 5；112 号 §7.94）：**触发面从「技能白名单」改成「本事件真的附加了」**。
  //     原文（`_appfeng-cache\1308.json` mingzuo[4]「边缘幻梦」，逐字）：「**丽贝卡**附加【骇破·偏移】**时**，
  //     自身普攻伤害加成提升20%，持续8秒。」⇒ ① 触发主语 = **丽贝卡本人**（`realAttach:"self"`：本事件真附加，
  //     且那一笔的**声明者**必须是她自己 —— 队友/环境补层替她附加不算）；② 受益 = **她自己**（「自身」）。
  //     旧写法 `skills:["z31","z41","r02","变01","变11"]` = **声明腿**：这五条技能都声明了 `applyOffset:"骇破·偏移"`，
  //     但「声明」≠「真的附加」—— 被轴行 `skipEffects` 关掉、被 `applyChainMin/applyResMin`/模态门拦下的施放
  //     照样开窗（v568 §0 实测：`z31` 关效应后目标身上 0 层偏移，窗仍 `1-9`、普攻拿到 +20% = **凭空点亮**）。
  //     五条技能正是她全部的偏移技能（`DATA_SKILLS_DB` 里 `applyOffset` 只有这 5 条）⇒ 触发集合不变、只是加上「真附加」。
  { id:"lbk_c5_skl", chr:"丽贝卡", chain:5, onEffect:"骇破·偏移", realAttach:"self", dur:8, zone:"skill", type:"普攻", value:0.20, name:"丽贝卡5链·附加骇破偏移后普攻伤害加成+20%(8s)", who:"丽贝卡" },
  // 丽贝卡：队伍附加【骇破·偏移】时 谐度破坏增幅 +30 点(30s)（非链，角色固有）
  //   ★ v478（112 号 **J-35** / v477 §7-3 的方案落地）：原文逐字（`1308.json` skill[6]「该你了！」第二句）——
  //     「**队伍中的角色**附加【骇破·偏移】时，谐度破坏增幅提升30点，持续30秒。」
  //     ⇒ 触发主语 = 队伍中的角色（队友施加也算）；受益主语**没写**，承前主语是丽贝卡自己的固有技能
  //     （同段第一句「每次获得小孩子才做选择！…时，**攻击提升10%**」是她自己的攻击）⇒ 受益 = **丽贝卡本人**。
  //     旧写法 `chr:"丽贝卡"` 且无 team/scope ⇒ `isActive` 要求施放者 = 她本人 ⇒ 队友施加时不开窗（少算）。
  //     改法（**纯数据、不动 html**）：`chr:"*"` 把触发面放宽到「队伍中的角色」（`onEffect` 分支），
  //     再用 **`forChr:["丽贝卡"]`** 把受益面钉死（命中遍 `forChr` 过滤）—— 否则通配条目会作用于全队。
  //     本条目**无链门**，所以不需要 `chainOf`（schema 契约只要求「通配 + chain」必写）。
  //   ★ v570（J-73 · 套装 `onEffect` 批 2）：打 `realAttach:true` —— 触发面与上一条同一份口径
  //     （只认「本事件真的附加了【骇破·偏移】」，晚判 `TL.lateTrig` 供账）。
  //     原文（`_appfeng-cache\1308.json` **skill[6]「该你了！」** 第二句，逐字）：「**队伍中的角色**附加
  //     【骇破·偏移】**时**，谐度破坏增幅提升30点，持续30秒。」⇒ ① 触发 = 本事件真附加（跨角色）；
  //     ② 受益主语**没写**，承前主语仍是丽贝卡（同段第一句「每次获得【小孩子才做选择！】…时，**攻击提升10%**」
  //     是她自己的面板）＋【谐度破坏增幅】是她本人的面板属性 ⇒ 受益 = **丽贝卡本人**（`forChr` 维持原样，
  //     改动只碰触发面）。本批实测：丽贝卡吃 +30（×1.4/1.1）、赞妮一位不变（C514⑤ 同一条判据）。
  { id:"lbk_hb30",  chr:"*", forChr:["丽贝卡"], onEffect:"骇破·偏移", realAttach:true, dur:30, zone:"harm", value:30, name:"丽贝卡·附加骇破偏移后谐度破坏增幅+30点(30s)", who:"丽贝卡" },
  // 丽贝卡6链：普攻伤害加成数值提升40%；重击期间额外900%导电伤害(普攻)
  //   v364 B2：原文「从所有来源中获得的普攻伤害加成数值提升40%」= **乘算**（其它来源之和 ×1.4），
  //   旧条目是「固定 +0.40」的加算近似。改成新乘区 skillBoostMult：引擎把「普攻技能增伤」这一桶 ×1.4
  //   （加成来源含套装/武器/队友，必须命中时才算得出来，所以给的是乘区声明而不是静态值）。
  { id:"lbk_c6_skl", chr:"丽贝卡", chain:6, skill:"任意", dur:999, zone:"skillBoostMult", type:"普攻", value:0.40, name:"丽贝卡6链·所有来源的普攻伤害加成数值×1.4（乘算）", who:"丽贝卡" },
  // 丽贝卡4链：小孩子才做选择！的属性加成效果额外提升60%（共鸣回路 30%→48% / 15%→24%）
  //   做法：C4 = 在两条回路的数值上再 +60%（18% / 9%），与基础条同技能表 → 合计 48% / 24%。
  { id:"lbk_c4_cdm", chr:"丽贝卡", chain:4, skill:"任意", onlySkills:["a01","a02","a03","z01","s11","s12","s01","空01","z31","e01","e11","变01","变11"], dur:999, zone:"cdm", value:0.18, name:"丽贝卡4链·猎手模式暴伤+30%×1.6 的增量+18%", who:"丽贝卡" },
  { id:"lbk_c4_def", chr:"丽贝卡", chain:4, skill:"任意", onlySkills:["a11","a12","a13","z21","s31","s32","s21","空11","z41","e01","e11","变01","变11"], dur:999, zone:"def", value:0.09, name:"丽贝卡4链·铁胆模式无视防御15%×1.6 的增量+9%", who:"丽贝卡" },
  // 丽贝卡·小孩子才做选择！窗口（12s，手感火热 120 点触发）：「无论哪种模式，同时获得猎手与铁胆的属性加成」
  //   窗口内 猎手技能 额外吃到铁胆的回无视防御、铁胆技能 额外吃到猎手的暴伤；C4 再多 60%。
  //   ★ threshold-resource-buffs（2026-12-10）：**手动门下线，改读真资源** —— `resGate:{res:"xhzx",min:1}`。
  //     `xhzx` 是 `DATA_STATES.丽贝卡` 的声明资源（flag），由引擎规则在「`res.rq`（手感火热）≥120 且施放
  //     变奏 变01/变11 / 共鸣技能 e01/e11」时写 true、12 秒后清掉（旧写法 `needFlag + cond:{"小孩子才做选择"}`
  //     读的是轴行「条件」列的手填值 = 手动 flag，Wu 口径不允许代替资源阈值）。
  //     ⚠ 与 `kl_pass_mult` 同一条引擎约束：`TL.preloadBuffs` 只预加载 `dur>=999 && !b.skills` 且不查 `resGate`
  //     ⇒ 这四条必须带 `skills`（触发名单）与短 `dur`，否则会在 t=0 无条件挂上（实测 +8.31% 全卡漂）。
  //     ★ 名单口径（本批对齐）：`def` 组 = **猎手专属**技能集 = `lbk_mod_cdm` 名单 **减去** `lbk_mod_def` 名单
  //       （`a01/a02/a03/z01/s11/s12/s01/空01/z31`）；`cdm` 组 = **铁胆专属** = 反之
  //       （`a11/a12/a13/z21/s31/s32/s21/空11/z41`）。双模态技能（`e01/e11/变01/变11`）两条本体条目已经同时给了
  //       cdm 与 def ⇒ 这里**不再重复给**（旧条目名单漏了 空01/z31/z21/空11/z41，本批补全，避免「窗口开着但半条不给」）。
  { id:"lbk_xhzx_def",    chr:"丽贝卡", skills:["a01","a02","a03","z01","s11","s12","s01","空01","z31"], resGate:{ res:"xhzx", min:1 }, onlySkills:["a01","a02","a03","z01","s11","s12","s01","空01","z31"], dur:0.05, zone:"def", value:0.15, name:"丽贝卡·小孩子才做选择：猎手技能额外无视15%防御", who:"丽贝卡" },
  { id:"lbk_xhzx_cdm",    chr:"丽贝卡", skills:["a11","a12","a13","z21","s31","s32","s21","空11","z41"], resGate:{ res:"xhzx", min:1 }, onlySkills:["a11","a12","a13","z21","s31","s32","s21","空11","z41"], dur:0.05, zone:"cdm", value:0.30, name:"丽贝卡·小孩子才做选择：铁胆技能额外暴伤+30%", who:"丽贝卡" },
  { id:"lbk_xhzx_c4_def", chr:"丽贝卡", chain:4, skills:["a01","a02","a03","z01","s11","s12","s01","空01","z31"], resGate:{ res:"xhzx", min:1 }, onlySkills:["a01","a02","a03","z01","s11","s12","s01","空01","z31"], dur:0.05, zone:"def", value:0.09, name:"丽贝卡4链·小孩子才做选择：猎手技能额外无视9%防御", who:"丽贝卡" },
  { id:"lbk_xhzx_c4_cdm", chr:"丽贝卡", chain:4, skills:["a11","a12","a13","z21","s31","s32","s21","空11","z41"], resGate:{ res:"xhzx", min:1 }, onlySkills:["a11","a12","a13","z21","s31","s32","s21","空11","z41"], dur:0.05, zone:"cdm", value:0.18, name:"丽贝卡4链·小孩子才做选择：铁胆技能额外暴伤+18%", who:"丽贝卡" },
  // 丽贝卡·固有【该你了！】：获得小孩子才做选择 或 施放哒哒哒/砰砰砰 → 攻击+10%/12s，可叠2层
  //   v432 已改成 `stack.该你了` 真层数；本批补上「获得小孩子才做选择」那一路的层数来源（规则写在
  //   `DATA_STATES.丽贝卡.rules` 的阈值规则里：`gain:{该你了:1}`），静态条目 `lbk_gy_atk` 由 stack 逐层写。
  // 丽贝卡·固有【有破绽！】：施放共鸣解放·狂欢时间（r01）→ 附近队伍角色攻击+20%/30s
  { id:"lbk_gy_atk2", chr:"丽贝卡", skill:"r01", dur:30, zone:"atk", value:0.20, name:"丽贝卡固有·有破绽！解放后全队攻击+20%(30s)", who:"丽贝卡", scope:"team" },
  // 西格莉卡1链：明悟/解读/大嘭嘭/日灵帮帮忙 倍率+70%
  { id:"xg_c1_mult", chr:"西格莉卡", chain:1, skill:"任意", onlySkills:["a11","s21","q01","q11"], dur:999, zone:"mult", value:0.70, name:"西格莉卡1链·明悟/解读/大嘭嘭/日灵帮帮忙倍率+70%", who:"西格莉卡" },
  // 西格莉卡2链：共鸣回路·我即语义倍率+120%
  //   v364 B2 修：旧条 onlySkills 写的是 e11（符语爆破），而原文这条是「共鸣回路·我即语义」= q21 → 改 q21
  { id:"xg_c2_mult", chr:"西格莉卡", chain:2, skill:"任意", onlySkills:["q21"], dur:999, zone:"mult", value:1.20, name:"西格莉卡2链·共鸣回路·我即语义倍率+120%", who:"西格莉卡" },
  // 西格莉卡4链：声骸技能后 全队攻击+20%(20s)
  { id:"xg_c4_atk",  chr:"西格莉卡", chain:4, skill:"q", dur:20, zone:"atk", value:0.20, name:"西格莉卡4链·声骸技能后全队攻击+20%(20s)", who:"西格莉卡", scope:"team" },
  // 西格莉卡5链：共鸣解放如那期望般 倍率+30%
  { id:"xg_c5_mult", chr:"西格莉卡", chain:5, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:0.30, name:"西格莉卡5链·共鸣解放如那期望般倍率+30%", who:"西格莉卡" },
  // 西格莉卡6链：目标受其伤害+30%；符语系伤害加深15%×层、无视防御7.5%×层
  //   v364 B2：后两条改成随「天赋？」层数逐层计算（DATA_STATES.西格莉卡），旧条目固定按 4 层记，
  //   而 4 层需要 3 链才开放 → 0~2 链时会多算。这里只保留「目标受到伤害+30%」这条与层数无关的。
  { id:"xg_c6_vuln", chr:"西格莉卡", chain:6, skill:"任意", dur:999, zone:"vuln", value:0.30, name:"西格莉卡6链·目标受到西格莉卡的伤害提升30%", who:"西格莉卡" },
  // ★ v462（M3b）：西格莉卡固有【语义共鸣】第三段 —— 共鸣效率换算（112 号 §1.12 J-12）
  //   原文（`_scripts\_appfeng-cache\1412.json` skill[7] 末句，逐字）：
  //     「西格莉卡自身的共鸣效率大于125%时，每超过1%的共鸣效率使自身声骸技能伤害加成提升2%，上限50%。」
  //   落静态条目而不是 `DATA_STATES` 规则的三个理由（判据同源，不新造原语）：
  //     ① `erConv` 是 `TL.triggerBuffs` 里的**第二遍换算**，只对「静态条目被触发/预加载」的那些 id 求值
  //        （`_erConvIds`）；规则侧 `buff` 由 `_writeBuffs` 直接进 buffMap，**不经过那一遍** ⇒ 写了也是死的。
  //     ② 它要「只作用于声骸技能」 ⇒ 必须 `zone:"skill" + type:"声骸"`（带类型过滤的桶）；
  //        加算侧 `add`（`rules[].add`）的 `skill` 没有类型过滤，写进去会连普攻/重击一起加成。
  //     ③ ER 口径唯一来源 = `panelEROf()`（基础 100 + 武器/声骸副词条 + 套装 + 手动值），
  //        与守岸人星域双暴、莫宁临界协议同一条通路（`erConv.per/gain/cap` 是**百分数**口径，cap 不是小数）。
  //   ★ `skill:"任意" + dur:999` = 常驻：`TL.preloadBuffs` 从 t=0 挂上，每个事件 `isActive` 判 `sk==='任意'` 成立
  //     ⇒ `_erConvIds` 每轮都会收到它、value 按当刻面板 ER 重算（`value` 只占位，实际值由换算写入）。
  { id:"xg_pass_er", chr:"西格莉卡", skill:"任意", dur:999, zone:"skill", type:"声骸", value:0,
    erConv:{ base:125, per:1, gain:2, cap:50 },
    nameTpl:"西格莉卡固有·语义共鸣 声骸技能增伤+{v}%(每1%ER→2%,上限50%;西格莉卡ER{er}%)",
    name:"西格莉卡固有·语义共鸣 声骸技能增伤(按ER换算)", who:"西格莉卡" },
  // ══════ 第 2 批：秧秧·玄翎 / 洛瑟菈 ══════
  // 秧秧·玄翎2链：苍剑式/羽剑式/释羽风落/湮象风华 伤害+100%
  { id:"yy_c2_dmg",  chr:"秧秧·玄翎", chain:2, skill:"任意", onlySkills:["z21","z31","空21","z41","z42","z43","z44","z45","z46"], dur:999, zone:"dmg", value:1.00, name:"秧秧·玄翎2链·苍剑式/羽剑式等伤害提升100%", who:"秧秧·玄翎" },
  // 秧秧·玄翎3链：共鸣解放裁羽寂万音 伤害加深175%
  { id:"yy_c3_deep", chr:"秧秧·玄翎", chain:3, skill:"任意", onlySkills:["z51"], dur:999, zone:"deep", value:1.75, name:"秧秧·玄翎3链·共鸣解放裁羽寂万音伤害加深175%", who:"秧秧·玄翎" },
  // 秧秧·玄翎4链：变奏/共鸣技能后 全队攻击+20%(20s)
  // 秧秧·玄翎4链：原文 5 个技能（变奏·羽挟苍空 / 剑式切换·苍·羽 / 剑式流转·苍·羽）都会触发
  { id:"yy_c4_atk",  chr:"秧秧·玄翎", chain:4, skills:["变1","z01","z11","e01","e11"], dur:20, zone:"atk", value:0.20, name:"秧秧·玄翎4链·技能后全队攻击+20%(20s)", who:"秧秧·玄翎", scope:"team" },
  // 秧秧·玄翎6链：目标受到其重击伤害+40%
  { id:"yy_c6_vuln", chr:"秧秧·玄翎", chain:6, skill:"任意", type:"重击", dur:999, zone:"vuln", value:0.40, name:"秧秧·玄翎6链·目标受到其重击伤害提升40%", who:"秧秧·玄翎" },
  // 洛瑟菈1链：追光后暴击+20%(10s)
  //   v364 B2 修：旧条多写了 onlySkills:["e21"]，把 10 秒暴击只锁在「追光」这一击上；
  //   原文是「施放追光时，洛瑟菈的暴击提升20%，持续10秒」→ 10 秒内所有伤害都吃，去掉 onlySkills。
  { id:"ls_c1_crit", chr:"洛瑟菈", chain:1, skill:"e21", dur:10, zone:"crit", value:0.20, name:"洛瑟菈1链·施放追光后暴击+20%(10s)", who:"洛瑟菈" },
  // 洛瑟菈2链：霜渐模态→目标受到霜渐效应伤害加深80%；声骸模态→声骸技能伤害加成+40%
  //   v364 B2：删掉旧的 `ls_c2_gndeep`（zone:elemdeep + onlySkills:["a21"]）。原文这条是「目标受到
  //   【霜渐效应】伤害加深80%」= 异常效应本体加深，而 a21（历历在目）不是霜渐伤害，旧条属误挂。
  //   v393（B12-D）：【霜渐效应】本体伤害已按官方原文接通（引擎「附加时造成冷凝伤害」，开关
  //     `FEATURES.xiangjianBody`，默认关）→ 本条**现在有落点**了，按原文恢复成
  //     `zone:"effectdeep"` + `effect:"霜渐效应"`（只放大霜渐本体伤害，不碰任何直伤乘区）。
  //   原文全文（1109.json mingzuo[1] 酣睡的月光）：「施放共鸣解放·历历在目时…处于共鸣模态·霜渐时，
  //     队伍中登场角色一定范围内的目标受到【霜渐效应】的伤害加深80%…追忆状态持续期间，上述效果
  //     持续存在。退出追忆状态后，上述效果保留30秒。洛瑟菈切换模态时，上述效果提前结束。」
  //   ★ parallel/ls2（C673）：**两条已搬进 `data\机制-状态.js` 的 `DATA_STATES.洛瑟菈.stack.c2win.buff`**
  //     （id 一字未改：`ls_c2_gndeep` / `ls_c2_skl`）—— 搬家的原因只有一个：
  //     原文「追忆状态持续期间…退出后保留30秒」是**时刻/窗口判据**，而静态条目最长的 `dur:999` 会从 t=0
  //     就预加载（`TL.preloadBuffs` 不看 `resGate`），且「30 秒到点」需要一个**在 `nowActive` 快照之前**
  //     执行的删除点 —— 静态条目没有这种钩子。`stack.c2win` 的 `buff[]` 由 `stackStep` 每事件重写
  //     （层数 0 ⇒ 删窗），正好是那个钩子；模态互斥也从 `onlyMode` 换成同一句话的 `if: mode === ...`。
  //   ⚠ **本表里不许再补这两个 id**（会与 `stack.c2win.buff` 双算；C673 ① 硬断言静态表同 id 条数 = 0）。
  //   洛瑟菈·延奏【蒙太奇】（v393 B12-D 补，原文见 1109.json skill「蒙太奇」）：
  //   「处于共鸣模态·霜渐时，队伍中登场角色一定范围内的目标受到【霜渐效应】的伤害加深60%，持续30秒。
  //     洛瑟菈切换模态时，该效果提前结束。」
  //   旧版全库无此条（霜渐本体不结算伤害 ⇒ 无落点）；本体接通后按 `effectdeep` 落地（只放霜渐伤害）。
  { id:"ls_yy_gndeep", chr:"洛瑟菈", skill:"延1", dur:30, zone:"effectdeep", effect:"霜渐效应", value:0.60, onlyMode:"霜渐", modeWin:true, scope:"team", name:"洛瑟菈延奏·蒙太奇：霜渐模态下目标受霜渐效应伤害加深60%(30s)", who:"洛瑟菈" },
  //   ★ parallel/ls2（C673）：**声骸半边**（上一行同一条原文的第二段，此前一直缺窗口本体）：
  //     「处于共鸣模态·声骸时，**下一个登场角色声骸技能伤害加深50%，持续14秒**。
  //       切换至其他角色或洛瑟菈切换模态时，该效果提前结束。」
  //     落地：`forNext`（收件人 = 下一位登场角色，与 琳奈 C2 / 菲比 青云 5 件套同一原语）
  //     ＋ `zone:"skilldeep"` + `type:"声骸"`（「声骸技能伤害**加深**」= 技能加深区，与洛瑟菈 2 链 / 慢镜头
  //       那两条 `zone:"skill"` 的「**加成**」分开：术语约定 §3「伤害提升→增伤区，伤害加深→加深区」）。
  //     ＋ `onlyMode:"声骸"`（开窗门：霜渐模态施放延1 不建这扇窗）
  //     ＋ `modeWin:true`（洛瑟菈切换模态 ⇒ 提前结束；`dur 14 < 999`，不触 S5 ⑤ 的常驻禁令）
  //     ＋ `offOnLeave:"afterEnter"`（切换至其他角色 ⇒ 提前结束；**收件人登场之前授权者留在场上不算离场**，
  //       见 `TL.offOnLeaveStep` 的同批注释 —— 布尔档会在「延1 之后洛瑟菈还有自己的行」的轴上立刻删窗）
  { id:"ls_yy_skdeep", chr:"洛瑟菈", skill:"延1", dur:14, zone:"skilldeep", type:"声骸", value:0.50,
    onlyMode:"声骸", modeWin:true, forNext:true, offOnLeave:"afterEnter",
    name:"洛瑟菈延奏·蒙太奇：下一个登场角色声骸技能伤害加深50%(14s)", who:"洛瑟菈" },
  //   ★ lane-ev1（EV-1）：`modeWin:true` = 「切出这个模态，这扇窗提前结束」——原文「洛瑟菈切换模态时，
  //     该效果提前结束」。派发点在 `Mech.eventStep`（轴级 `event:"modeSwitch"`）；没有这种行的轴一位不变。
  // 洛瑟菈·固有【慢镜头】（v364 B2 补，原文全文见 1109.json 固有技能）：
  //   施放共鸣技能·追光(e21) 后按模态二选一 —— 霜渐模态：范围内目标冷凝抗性降低 8%/30s；
  //   声骸模态：队伍中角色声骸技能伤害加成 +25%/30s。两条互斥 → 用 onlyMode 卡。
  //   ★ lane-ev1：原文同一段末句「洛瑟菈切换模态时，上述效果提前结束」⇒ 两条都挂 `modeWin:true`。
  { id:"ls_gy_res", chr:"洛瑟菈", skill:"e21", dur:30, zone:"res", elemType:"冷凝", value:-0.08, onlyMode:"霜渐", modeWin:true, scope:"team", name:"洛瑟菈固有·慢镜头：霜渐模态下冷凝抗性-8%(30s)", who:"洛瑟菈" },
  { id:"ls_gy_skl", chr:"洛瑟菈", skill:"e21", dur:30, zone:"skill", type:"声骸", value:0.25, onlyMode:"声骸", modeWin:true, scope:"team", name:"洛瑟菈固有·慢镜头：声骸模态下声骸技能伤害+25%(30s)", who:"洛瑟菈" },
  // 洛瑟菈3链：断舍离倍率+100%
  { id:"ls_c3_mult", chr:"洛瑟菈", chain:3, skill:"任意", onlySkills:["a41"], dur:999, zone:"mult", value:1.00, name:"洛瑟菈3链·断舍离伤害倍率提升100%", who:"洛瑟菈" },
  // 洛瑟菈4链：遗忘后攻击+10%×3层(6s)
  //   v364 B2 修：旧条多写了 onlySkills:["a11"]，把 6 秒攻击加成只锁在「遗忘」那一击上；
  //   原文是攻击提升（叠 3 层、6 秒后清零）→ 去掉 onlySkills（满层 +30% 的近似保留）。
  { id:"ls_c4_atk",  chr:"洛瑟菈", chain:4, skill:"a11", dur:6, zone:"atk", value:0.30, name:"洛瑟菈4链·遗忘后攻击+10%×3层(6s)", who:"洛瑟菈" },
  // 洛瑟菈5链：遗忘倍率+50%
  { id:"ls_c5_mult", chr:"洛瑟菈", chain:5, skill:"任意", onlySkills:["a11"], dur:999, zone:"mult", value:0.50, name:"洛瑟菈5链·遗忘伤害倍率提升50%", who:"洛瑟菈" },
  // 洛瑟菈6链：每层铭记使断舍离伤害+200%(至多600%)
  // ★ dmg-r5-readers（2026-12-12）：**条目迁走** —— 旧写法是 `dur:999` 常驻 +600%（按满 3 层写死），
  //   与原文「每层…提升200%，至多提升600%」「施放断舍离后清除全部的铭记层数」都对不上：
  //   ① 常驻项在 `TL.preloadBuffs` 里从 t=0 就挂上、命中遍不复查任何资源 ⇒ 铭记 0 层也是 +600%；
  //   ② 层数根本没有读者。
  //   现在由 `DATA_STATES.洛瑟菈.rules` 里那条 `hit/beforeHit · a41` 规则按 `res.铭记` 逐层给
  //   （`add:{dmg:"2.00 * res.铭记"}` + 同名账本 buff），**id 仍叫 `ls_c6_dmg`**（buffIds 对得上）。
  //   所以这里只留注释、不再有静态条目 —— 删条目是本次唯一「既有条目下线」，见报告 §4。
  // { id:"ls_c6_dmg",  chr:"洛瑟菈", chain:6, skill:"任意", onlySkills:["a41"], dur:999, zone:"dmg", value:6.00, name:"洛瑟菈6链·3层铭记使断舍离伤害+600%", who:"洛瑟菈" },
  // ══════ 第 1 批：景燃 / 绯雪（技能 id 已查实）══════
  // 景燃1链：撞煞四技能倍率+80%
  { id:"jr_c1_mult", chr:"景燃", chain:1, skill:"任意", onlySkills:["e01","e11","e21","e31"], dur:999, zone:"mult", value:0.80, name:"景燃1链·阴蚀骨/黄泉渡/阳焚身/往生送倍率+80%", who:"景燃" },
  // 景燃2链：劫魄/踏罡倍率+46%；通幽后 4s 内二者伤害加深180%
  { id:"jr_c2_mult", chr:"景燃", chain:2, skill:"任意", onlySkills:["z02","z12"], dur:999, zone:"mult", value:0.46, name:"景燃2链·重击·劫魄/踏罡倍率+46%", who:"景燃" },
  { id:"jr_c2_deep", chr:"景燃", chain:2, skills:["z02","z12"], onlySkills:["z02","z12"], dur:4, zone:"deep", value:1.80, name:"景燃2链·通幽后劫魄/踏罡伤害加深180%(4s)", who:"景燃" },   // v363：触发从 s01（闪避反击误挂）改为 z02/z12 —— 原文是「施放重击·劫魄/踏罡时」
  // 景燃3链：阴阳交错 每1000生命上限+50攻击(上限2500)
  // 景燃3链【阴阳交错】：每 1000 生命上限 +50 攻击（上限 2500），且只在施放共鸣解放·万鬼同葬后 15s 内生效
  //   → v363 B1 改成引擎按实际生命算（旧条目是固定 +2500、无窗口，见 鸣潮伤害模拟器.html 的 hit() 景燃块）
  // 景燃4链：获护盾时全队全属性伤害+20%(30s)
  { id:"jr_c4_elem", chr:"景燃", chain:4, skill:"任意", dur:30, requires:"shield", zone:"elem", elemType:"ALL", value:0.20, name:"景燃4链·获护盾时全队全属性伤害+20%(30s)", who:"景燃", scope:"team" },
  // 景燃6链：目标受到重击伤害+40%；魑魅魍魉倍率+80%
  { id:"jr_c6_vuln", chr:"景燃", chain:6, skill:"任意", type:"重击", dur:999, zone:"vuln", value:0.40, name:"景燃6链·目标受到重击伤害提升40%", who:"景燃" },
  { id:"jr_c6_mult", chr:"景燃", chain:6, skill:"任意", onlySkills:["z21"], dur:999, zone:"mult", value:0.80, name:"景燃6链·魑魅魍魉伤害倍率+80%", who:"景燃" },
  // 绯雪1链：预求身系技能倍率+120%
  { id:"bx_c1_mult", chr:"绯雪", chain:1, skill:"任意", onlySkills:["a11","a12","a13","a14","a15","z11","空11","空12","空13","s11"], dur:999, zone:"mult", value:1.20, name:"绯雪1链·预求身系技能倍率+120%", who:"绯雪" },
  // 绯雪2链：普攻·居合倍率+125%
  { id:"bx_c2_mult", chr:"绯雪", chain:2, skill:"任意", onlySkills:["a21"], dur:999, zone:"mult", value:1.25, name:"绯雪2链·普攻·居合倍率+125%", who:"绯雪" },
  // 绯雪3链：寒簇常世身/枯霜预求身倍率+160%
  { id:"bx_c3_mult", chr:"绯雪", chain:3, skill:"任意", onlySkills:["z01","z21"], dur:999, zone:"mult", value:1.60, name:"绯雪3链·重击·寒簇常世身/枯霜预求身倍率+160%", who:"绯雪" },
  // 绯雪4链：技能后全队伤害+20%(30s)
  { id:"bx_c4_dmg",  chr:"绯雪", chain:4, skills:["e01","e11","e21"], dur:30, zone:"dmg", value:0.20, name:"绯雪4链·技能后全队伤害+20%(30s)", who:"绯雪", scope:"team" },
  // 延奏【挽雪照身】（1108.json /skill/5/des）：附近队伍中除绯雪外的角色对拥有霜渐效应的敌人造成冷凝伤害加深20%/20s。
  { id:"bx_outro_cond_deep", chr:"绯雪", skill:"延1", dur:20, zone:"elemdeep", elemType:"冷凝", value:0.20, team:true, excludeChr:["绯雪"], targetEffect:"霜渐效应", name:"绯雪延奏·对霜渐目标冷凝伤害加深20%(20s)", who:"绯雪" },
  // 绯雪5链：霜罚系技能倍率+80%
  { id:"bx_c5_mult", chr:"绯雪", chain:5, skill:"任意", onlySkills:["e01","e11","e21"], dur:999, zone:"mult", value:0.80, name:"绯雪5链·常世身/白玉切/落华倍率+80%", who:"绯雪" },
  // 绯雪6链：见心/归刃爆伤+500%；持2层雪锈时自身爆伤+40%
  { id:"bx_c6_cdm",  chr:"绯雪", chain:6, skill:"任意", onlySkills:["r01","r11"], dur:999, zone:"cdm", value:5.00, name:"绯雪6链·见心/归刃暴击伤害+500%", who:"绯雪" },
  { id:"bx_c6_cdm2", chr:"绯雪", chain:6, skill:"任意", dur:999, needFlag:true, zone:"cdm", value:0.40, name:"绯雪6链·持2层雪锈时爆伤+40%(条件)", cond:{"雪锈":{op:">=",v:2}}, condText:"持有 2 层【雪锈】", who:"绯雪" },
  // 绯雪·固有【细雪】1层【雪锈】：自身为队伍中登场角色时，一定范围内目标受到【霜冻效应】伤害加深30%；
  //   绯雪的暴击伤害提升40%。→ 爆伤这条有落点（雪锈 1 层即生效，每名角色只能贡献 1 层，最多 3 层）。
  //   近似：「霜冻效应伤害加深30%」与 3 层的额外加深需要【霜冻效应】本体（引擎未建）→ 未建模。
  { id:"bx_gy_cdm1", chr:"绯雪", skill:"任意", dur:999, resGate:{who:"绯雪",res:"雪锈",min:1}, zone:"cdm", value:0.40, name:"绯雪固有·细雪：雪锈≥1时爆伤+40%", who:"绯雪" },
  // 穗穗2链：山水境内触发异常效应后 爆伤+50%(30s)
  // 穗穗2链：v363 改成引擎按「触发该效果的角色」给（原条目 scope:team 会把爆伤串给全队）
  //   → 见 鸣潮伤害模拟器.html 里 ssChain 那段；原文见 1110.json 的 mingzuo C2

  // —— 菲比 / 守岸人 / 洛可可 / 折枝 的缺失链 buff（技能 id 已查实）——
  { id:"fei_c1_mult", chr:"fei", chain:1, skill:"延1", onlySkills:["r1"], dur:999, zone:"mult", value:0.90, name:"菲比1链·启明之誓愿倍率提升90%(赦罪态 255%→480%)", who:"菲比" },
  { id:"fei_c3_mult", chr:"fei", chain:3, skill:"任意", onlySkills:["z21"], dur:999, zone:"mult", value:2.49, name:"菲比3链·重击星辉倍率提升249%(告解态;赦罪态91%)", who:"菲比" },
  // v380 B7 修正（挂错技能）：原文 1505.json mingzuo C6 ——「变奏技能**洞悉**伤害倍率提升42%。施放变奏技能**洞悉**时，
  //   守岸人的暴击伤害提升500%。」数据里 洞悉 = `r1`（名称「洞悉伤害」，type 共鸣解放），`e41` 是**启迪**
  //   （普攻/共鸣技能 分支里的「启迪伤害」，洞悉在解限星域内**替换**启迪）→ 两条一直挂在 e41 上，从没在洞悉上生效过。
  { id:"shou_c6_mult",chr:"shou", chain:6, skill:"r1", onlySkills:["r1"], dur:999, zone:"mult", value:0.42, name:"守岸人6链·变奏技能洞悉倍率提升42%（r1=洞悉）", who:"守岸人" },
  { id:"shou_c6_cdm", chr:"shou", chain:6, skill:"r1", dur:15, zone:"cdm", value:5.00, name:"守岸人6链·施放洞悉时爆伤提升500%（触发 r1）", who:"守岸人" },
  { id:"lok_c3_crit", chr:"lok", chain:3, skill:"变1", dur:15, zone:"crit", value:0.10, name:"洛可可3链·变奏后暴击+10%(15s)", who:"洛可可" },
  { id:"lok_c3_cdm",  chr:"lok", chain:3, skill:"变1", dur:15, zone:"cdm",  value:0.30, name:"洛可可3链·变奏后爆伤+30%(15s)", who:"洛可可" },
  { id:"lok_c4_mult", chr:"lok", chain:4, skill:"e1", onlySkills:["z11", "z12", "z13"], dur:12, zone:"mult", value:0.60, name:"洛可可4链·共鸣技能后普攻幻想照进现实倍率+60%(12s)", who:"洛可可" },
  { id:"lok_c5_mult", chr:"lok", chain:5, skill:"r1", onlySkills:["r1"], dur:999, zone:"mult", value:0.20, name:"洛可可5链·共鸣解放即兴喜剧开场倍率+20%", who:"洛可可" },
  // ★ v379 B6 补丁批：C5「重击伤害倍率提升80%」的**指代**按原文＋项目口径定死（47 号 §7 Q6-18 的歧义销账）
  //   原文（1606.json mingzuo C5）「共鸣解放即兴喜剧，开场伤害倍率提升20%，重击伤害倍率提升80%。」
  //   判据（不是猜）：
  //     ① `机制交流\术语约定.md` §6.15 口径：「重击伤害」= **伤害类型 `type:"重击"`**（190 条同口径），
  //        与「施放重击」（castTypes）严格分开；
  //     ② 她自己的技能文案把「此次伤害为重击伤害」明写了三处：普攻·幻想照进现实（z11~z13）、
  //        普攻·构筑现实（a32）、共鸣解放·即兴喜剧开场（r1）；
  //     ③ 常态攻击·重击（z01）本身就是重击伤害。
  //   → 因此 80% 覆盖 z01 / z11 / z12 / z13 / r1 / a32 六条（= 她全部「重击伤害」落点）。
  //   ★ 唯一有争议的子项：r1 同时吃 前半 +20% 与 后半 +80%（合计 +100%），因为它既是「开场」又是「重击伤害」。
  //     若用户认为两句互斥（开场不再吃重击那半），把 "r1" 从下面 onlySkills 里删掉即可（一行），报告 §3.4 已列。
  //   · 触发：C5 是**常驻倍率**（不是窗口），因此不带 skill 触发 → dur:999 由 preloadBuffs 从轴起点生效。
  { id:"lok_c5_z",    chr:"lok", chain:5, onlySkills:["z01","z11","z12","z13","r1","a32"], dur:999, zone:"mult", value:0.80, name:"洛可可5链·重击类伤害倍率+80%(幻想照进现实/构筑现实/常态重击/开场)", who:"洛可可" },
  { id:"lok_c6_def",  chr:"lok", chain:6, skill:"r1", dur:12, zone:"def", value:0.60, onlySkills:["z11","z12","z13"], name:"洛可可6链·解放开场12s内普攻幻想照进现实无视60%防御", who:"洛可可" },
  // ★ v383 B8：折枝 1/3/5/6 链 + 固有【挥毫】+ 延奏【提白】逐条按 1105.json 原文核（见 机制交流\53-B8收口报告.md §1）
  //   · C1「折枝施放共鸣技能【极意·神来之笔】时，回复15点共鸣能量，且自身暴击提升10%，持续27秒」
  //     → 触发点由 e01（以形写神）改成 **e21（极意·神来之笔）**；回 15 点能量属 utility，不进伤害（登记）。
  { id:"zhe_c1_crit", chr:"zhe", chain:1, skill:"e21", dur:27, zone:"crit", value:0.10, name:"折枝1链·极意·神来之笔后暴击+10%(27s)", who:"折枝" },
  //   · C3「施放共鸣技能【以形写神】、共鸣技能【神来之笔】或共鸣技能【极意·神来之笔】时，攻击提升15%，可叠加3层，持续27秒」
  //     → 触发点由「只 e01」改成**按施放类型「共鸣技能」**（e01/e02/空2/e11/e21 全命中，墨鹤 a11 是共鸣解放施放不会误吃）；
  //       3 层 × 15% 按项目口径取满层 **0.45**（与武器 eff 的 `ly` 同口径：满层近似）。
  //   · 固有【挥毫】「施放共鸣技能【神来之笔】或共鸣技能【极意·神来之笔】时，攻击提升6%，可叠加3层，持续27秒」
  //     → 此前全库 0 条目（真缺口）；3 层 × 6% = 满层 0.18。
  //     ★ 触发点只到 **e11 / e21**（原文只写「神来之笔」与「极意·神来之笔」，**不含**以形写神 e01/e02）——
  //       与 C3【应物象形】不同，别写成「施放类型共鸣技能」，否则 e01 白吃 18% 攻击。
  //   · 共鸣回路·极意·神来之笔（1105.json skill「妙笔丹青」原文）「…并且让折枝的**普攻伤害加成提升18%，持续27秒**」
  //     → 此前全库 0 条目（真缺口）。这是**普攻伤害加成**（zone:"skill"+type 普攻），不是攻击%，与挥毫分开计。
  { id:"zhe_e21_pugong", chr:"zhe", skill:"e21", dur:27, zone:"skill", type:"普攻", value:0.18, name:"折枝·极意·神来之笔后自身普攻伤害加成+18%(27s)", who:"折枝" },
  //   · 延奏【提白】「下一位登场角色冷凝伤害加深20%，共鸣技能伤害加深25%，持续14秒」
  //     → 25% 那条早就在（`zhe_yy_skdeep`），**20% 冷凝加深此前缺条目**（真缺口）；同上给「下一位登场角色」。
  { id:"zhe_yy_deep", chr:"zhe", skill:"延1", dur:14, zone:"elemdeep", elemType:"冷凝", value:0.20, forNext:true, offOnLeave:"afterEnter", scope:"onfield", name:"折枝延奏·下一位登场角色冷凝加深+20%(14s)", who:"折枝" },
  //   · C5「共鸣解放虚实境趣持续期间，每召唤3只墨鹤，会额外召唤1只墨鹤进行协同攻击，能造成等同于墨鹤140%的伤害」
  //     → 旧条目挂在 `onlySkills:["r1"]` 上，而 r1 的倍率是 0（只开状态）⇒ **从来没生效过**（静默失效）。
  //       改成挂**墨鹤 a11**：21 只里每 3 只多 1 只 ×140% = 7×1.4 = 9.8 只 ⇒ 等效 +9.8/21 = **+46.67% 墨鹤伤害**
  //       （2 链 27 只时 9×1.4/27 = 46.67% 同值）。召唤**只数与排程不变**（B8 完成标志），只放大单只伤害。
  //       ★ v592：**这一段是 v383 的折算口径，已作废**（见下条）—— 现按原文真派发额外墨鹤（命中行数也变）。
  // ★ v592（112 号 J-119）：C5【经营位置】**从「等比折算进 a11 倍率」改成真派发**（见下）。
  //   旧写法（v383 B8 起，本批删除）：`{ id:"zhe_c5_mh", chr:"zhe", chain:5, skill:"r1", onlySkills:["a11"],
  //   zone:"mult", value:0.4667 }` = 「每 3 只额外 1 只(140%) ⇒ 墨鹤伤害 +46.67%」的**加权平均近似**。
  //   它总量对得上（N×1.4667 ≈ N + N/3×1.4，与 N 无关），但三件事做不到：
  //     ① 命中行数（账本/诊断）永远 = 基础召唤数，额外那些「不存在」；
  //     ② 派发时刻丢失（原文是「每召唤3只 ⇒ 1 只」，落在第 3/6/9… 只的同一秒）；
  //     ③ 逐击机制（今汐【韶华共济】协同桶按 3 秒 ICD 计次、任何 per-hit 判据）看不见它们。
  //   新写法：`auto.extra`（引擎原语）+ 伤害条 `a12`（65.21% × 140% = 91.294%，coop:true/backstage:true/普攻）
  //   ⇒ 命中数 = N + floor(N/3)（21⇒28、27⇒36），逐击倍率 65.21 / 91.294，总量与旧写法同量（差额 < 3e-5 相对）。
  //   卡网落点：`rotation/折枝@c6`（链 6 ≥ 5）与 `.c3`（链 3 < 5）成对；测试 = C266 改口。
  //   · C6「施放共鸣技能【神来之笔】或【极意·神来之笔】时，会额外召唤一只【白鹤】，能造成等同于共鸣技能
  //     【神来之笔】120%的伤害，此次伤害为普攻伤害」→ 旧条目（触发 e01、把 e01 乘 2.2）整条**删除**，
  //     改为引擎的独立追加命中（`_mkE("e11", 357.864, …)`：神来之笔 lv10 298.22% × 120%）。
  // —— 达妮娅共鸣链（官方 6 链）——
  { id:"da_c1_cdm",   chr:"da", chain:1, skill:"任意", dur:999, zone:"cdm",  value:0.30, name:"达妮娅1链·暴击伤害提升30%", who:"达妮娅" },
  // v356：C2 聚爆 +50% 改由 runSimulation 动态挂给「施加聚爆的角色」（原静态只给达妮娅自己）；
  //        C3 +80% 只对 r31；C5 +100% 只对 r21；C6 攻击/热熔只在熵变强化窗口内由动态 buff 给。
  { id:"da_c5_dmg",   chr:"da", chain:5, skill:"r21", onlySkills:["r21"], dur:999, zone:"dmg",  value:1.00, name:"达妮娅5链·帷幕终景·布景之形伤害提升100%", who:"达妮娅" },
  // —— 莫宁共鸣链（官方 6 链）——
  // ★ v366 §32 批（B3 报告 Q7）：删掉 mo_c2_cdm 的「常驻 +32% 暴伤」——
  //   原文 C2【熵增的启明星】是「附近队伍中所有角色对拥有**干涉标记**的目标造成的暴击伤害提升：
  //   莫宁自身共鸣效率大于 100% 时，每超过 1% 计算为 0.2%，上限 32%」：
  //   ① 必须目标有【干涉标记】；② 数值由 ER 换算（不是满值 32%）；③ 队伍向。
  //   现改由 runSimulation 的莫宁段按 panelEROf() 动态生成（mo_interfere_cdm），静态条目删除以免白送 32%。
  // ★ v401 迁移批 2-4（D2 2c「残余搬净」）：临界协议（r11）的两条「按共鸣效率换算」从引擎内联搬进本表。
  //   原文（_scripts\_appfeng-cache\1209.json skill[3] 共识共鸣解放·临界协议）：
  //   「莫宁自身共鸣效率大于 100% 时，每超过 1% 的共鸣效率使该技能造成伤害的暴击提升 0.5%（上限 80%），
  //     并使造成的暴击伤害提升 1%（上限 160%）」
  //   → erConv.base = 100（「大于 100% 的部分才算」，v401 新增的可选门槛）、per = 1（每 1%）、
  //     gain = 0.5 / 1、cap = 80 / 160 —— ★ 注意 erConv 的 per/gain/cap 全是**百分数口径**（cap 不是小数！
  //     守岸人那两条是 cap:12.5 / cap:25），最终 value 由引擎除以 100 变成小数。
  //   `dur:0` = 只作用于**这一次 r11 自己的命中**（旧内联是把两条 push 进本次命中的 nowActive，不写 buffMap）。
  //   nameTpl 的 `{v:1}` / `{er:0}` = 与旧内联 `toFixed(1)` / `toFixed(0)` 逐字同名（指纹行会比 buff 名）。
  { id:"mo_crit_proto", chr:"mo", skill:"r11", dur:0, zone:"crit", value:0.005,
    erConv:{ base:100, per:1, gain:0.5, cap:80 },
    nameTpl:"莫宁·临界协议·暴击+{v:1}%(ER{er:0}%)", name:"莫宁·临界协议·暴击(按ER换算)", who:"莫宁" },
  { id:"mo_cdm_proto",  chr:"mo", skill:"r11", dur:0, zone:"cdm", value:0.01,
    erConv:{ base:100, per:1, gain:1, cap:160 },
    nameTpl:"莫宁·临界协议·暴伤+{v:1}%", name:"莫宁·临界协议·暴伤(按ER换算)", who:"莫宁" },
  { id:"mo_c5_mult",  chr:"mo", chain:5, skill:"a01", onlySkills:["r11"], dur:999, zone:"mult", value:0.40, name:"莫宁5链·共鸣解放·临界协议倍率提升40%", who:"莫宁" },
  { id:"mo_c6_dmg",   chr:"mo", chain:6, skill:"a01", onlySkills:["r11"], dur:999, zone:"dmg",  value:4.00, name:"莫宁6链·共鸣解放·临界协议造成的伤害提升400%", who:"莫宁" },
  // —— 清宵共鸣链（官方 6 链，逐条判读）——
  { id:"qing_c1_crit",  chr:"qing", chain:1, skill:"任意", dur:999, zone:"crit", value:0.16, name:"清宵1链·暴击提升16%", who:"清宵" },
  // v357：qing_c1_vuln（巨阙灭迹 +4%/每层清邪剑诀,2s）原来是「固定 1 层」的静态近似，
  //       已改为随移除层数动态生成（runSimulation 的 qing_c1_vuln_dyn），此处删除以免双算。
  { id:"qing_c2_mult",  chr:"qing", chain:2, skill:"a01", onlySkills:["z01"], dur:999, zone:"mult", value:0.40, name:"清宵2链·重击·弦剑倍率提升40%", who:"清宵" },
  { id:"qing_c3_cdm",   chr:"qing", chain:3, skill:"a01", onlySkills:["r1"], dur:999, zone:"cdm", value:1.00, name:"清宵3链·天光云影沧澜兴爆伤提升100%", who:"清宵" },
  // v357：qing_c3_mult（万物和鸣每层 +3%）原来固定按 1 层估，已改为按心识锁定层数动态计算
  //       （opts.qingWanwu，见 Engine.Damage.hit 的清宵段），此处删除以免双算。
  // ★ v571（J-73 · 套装 `onEffect` 批 3；112 号 §7.92）：清宵 C4 改为**按原文**的「附加者本人」——
  //   原文（`_appfeng-cache\1413.json` mingzuo[3]「红尘杳渺且偕行」，逐字）：「**队伍中的角色**附加
  //   【集谐·偏移】**后，该角色**攻击提升20%，持续8秒。」⇒ ① 触发 = 本事件真的附加了（跨角色，v570 同口径
  //   `realAttach:true`）；② 受益 = **附加者本人**（不是全队、也不是条目归属者清宵）。
  //   旧写法 `chr:"qing" + team:true`：`canApplyEffect(清宵)` 恒真 ⇒ 她的**每一击**都开窗，且 `team:true`
  //   把 +20% 攻击发给全队（v568 §4.2 判为受益面错）。改法（数据 + 两条引擎受益面判据）：
  //     · `chr:"*" + chainOf:"清宵" + chain:4`（C4 是她的链，链门读她的链数 —— v478 J-35 同一坑）；
  //     · id 带 `{chr}` 模板 ⇒ **每个附加者一份独立窗**（否则两人互刷窗口，`buffIdOf` 唯一出处会展开成
  //       施放者中文名，如 `qing_c4_atk_达妮娅`）；
  //     · `forCaster:true` ⇒ `Engine.Buff.benefitOf` 只放行「窗的 `instOf` == 当前受益者」的那一位（v571 新原语）。
  { id:"qing_c4_atk_{chr}", chr:"*", chainOf:"清宵", chain:4, onEffect:"集谐·偏移", realAttach:true, forCaster:true, dur:8, zone:"atk", value:0.20, name:"清宵4链·附加集谐偏移后该角色攻击提升20%(8s)", who:"清宵" },
  { id:"qing_c5_mult",  chr:"qing", chain:5, skill:"a01", onlySkills:["e01"], dur:999, zone:"mult", value:1.00, name:"清宵5链·浮声一刹·行罚倍率提升100%", who:"清宵" },
  { id:"qing_c6_vuln",  chr:"qing", chain:6, onlySkills:["z01","z11","r1","a9"], dur:999, zone:"vuln", value:0.40, name:"清宵6链·目标受到清宵重击/天钧荡煞/解放/巨阙灭迹伤害提升40%", who:"清宵" },
  // v357：qing_c6_vuln2（每层心识锁定 +2%，前 7 层额外 +5%）原来固定按 1 层算，
  //       已改为每次巨阙灭迹按当时锁定层数动态生成（qing_c6_vuln2_dyn），此处删除以免双算。
  { id:"qing_c6_deep",  chr:"qing", chain:6, skill:"任意", dur:999, zone:"deep", value:0.20, name:"清宵6链·响应【集谐·干涉】效果提升20%", who:"清宵" },
  // —— 莫宁（偏谐加速奶妈）——
  // ★ 2026-12-15 机制修复批：删除 `mo_echo_atk`（全队攻击 +10% 常驻）——
  //   1209.json 查无原文依据（固有【蓝图】给的是自身共鸣效率 +10%，不是全队攻击），
  //   该条 `dur:999 + skill:"任意"` 会被 TL.preloadBuffs 从 t=0 预加载给全队 ⇒ 凭空 +10% 攻击。
  // v356 去双算：隐世回光 p5 由 sd.heal 动态 set_yin_atk_* 统一产生，静态副本已删。
  // ★ v366 §32 批（B3 报告 Q8）：删除 mo_r1_crit / mo_r1_cdm / mo_r1_fix 三条。
  //   核对原文（_scripts\_appfeng-cache\1209.json「谐振场」段）：谐振场只有 5 条效果 ——
  //   ① 持续 25 秒 ② 展开时造成热熔伤害（共鸣解放伤害）③ 每 3 秒回复范围内登场角色生命
  //   ④ 范围内所有角色偏谐值累积效率 +50% ⑤ 范围内登场角色抗打断提升。
  //   **没有**「全队暴击 +12.5% / 爆伤 +25% / +200 固定攻击」——这三条在原文里查无出处（且 dur 30 与 25s 也对不上），
  //   此前每次进广域都白送，现删除。偏谐值累积 +50%/25s 走 `field:{harm:"t+25"}` 那条（C201 守），不受影响。
  //   v367（用户拍板 Q9）：数值按原文更正 15% → **25%**（1209.json 延奏「递归」：队伍中的角色全伤害加深25%，持续30秒）。
  { id:"mo_yy_deep",  chr:"mo", skill:"延1", dur:30, zone:"deep", value:0.25, name:"莫宁延奏·全队全伤加深25%(30s)", who:"莫宁", scope:"team" },
  // v366（B3 报告 Q10）：固有【蓝图】「莫宁的共鸣效率提升 10%」→ 面板 ER 的来源之一
  //   （panelEROf 汇总 zone:"er"；ER 本身不进直伤乘区，只喂「按共鸣效率换算」的效果）
  { id:"mo_passive_er", chr:"mo", skill:"任意", dur:999, zone:"er", value:0.10, name:"莫宁固有·蓝图·共鸣效率+10%", who:"莫宁" },
  // ===== P6：共鸣链 buff（自动解析 + 人工复核，非 mult 类 87 条）=====
  // ★ v389 B11：漂泊者-导电 C5「**临界共鸣**状态期间暴击伤害提升20%」——
  //   临界共鸣 = 长按施放共鸣技能【超负荷】(e11) 进入；「处于战斗状态时每秒消耗10%上限的【霆怒】」，
  //   霆怒上限 100 点 ⇒ 至少 10 秒（原文未给千声翻涌的霆怒回复量，故取 10 秒窗，见 59 号 §6 待拍板）。
  //   旧条目是 needFlag 常驻手动门 → 去门 + 收窗。
  { id:"ch__5_cdm_1", chr:"漂泊者-导电", chain:5, skill:"e11", dur:10, zone:"cdm", value:0.2, name:"漂泊者-导电5链·临界共鸣爆伤+20%(超负荷后10s)", who:"漂泊者-导电" },
  //   固有【归枢】「长按施放共鸣技能**超负荷**后，自身共鸣技能伤害加成提升20%，持续20秒，若切换至其他角色则该效果提前结束。」
  //   ★ 「切换则提前结束」没有对应原语（`scope:"onfield"` 只挡后台伤害、不关窗）→ 用 20 秒窗近似，已登记待拍板。
  // ★ v431 未建模批 1c（103 号 A43）：固有【归枢】原文（1309.json skill[7]）逐字 ——
  //   「长按施放共鸣技能超负荷后，自身共鸣技能伤害加成提升20%，持续20秒，**若切换至其他角色则该效果提前结束**」
  //   → 补 `untilLeave:true`（引擎 v376 起支持「声明者离场即关窗」，第二个用户是夏空 C2）。
  { id:"mce_pass_guishu", chr:"漂泊者-导电", skill:"e11", dur:20, untilLeave:true, zone:"skill", value:0.20, type:"共鸣技能", name:"漂电固有·归枢·超负荷后共鸣技能增伤+20%(20s)", who:"漂泊者-导电" },
  //   延奏【殷殷其雷】「下一位登场角色获得**电髓**…持有电髓的角色**附加异常效应**后，消耗电髓并获得**全伤害加深25%**，
  //   持续14秒，切换至其他角色时该效果提前结束。」
  //   ★ v431 及以前：引擎的 forNext 条目只能在**施放者自己的事件**上触发（isActive 先判 chrSame）→ 取「延奏时刻起 14 秒窗」，
  //     「要等下一名角色真的附加了异常效应才开始」这一层未建模（59 号 §6 Q4）。
  //   ★ v433 未建模批 4（103 号 A44）：拆成**标记 + 条件转化**两段 ——
  //     ① 本条 = 20 秒的【电髓】**标记**（`zone:"utility"` 不进伤害；原文「持续20秒」）；
  //     ② 真正的 +25% 由 `DATA_STATES.漂泊者-导电` 的规则在「有人附加异常效应」那一刻开 14 秒窗（给事件触发者）。
  //   ★ parallel/u（C656）：`forNext` 实例化时 `forChr` 已记录实际持有人；`offOnLeave:true` 用轴级在场/离场
  //     判据在切人时真正删窗，不再让 20 秒时间窗代替「切换至其他角色时移除」。
  { id:"mce_yy_diemi", chr:"漂泊者-导电", skill:"延1", forNext:true, dur:20, zone:"utility", value:0, offOnLeave:"afterEnter",
    name:"漂电延奏·电髓标记(20s)", who:"漂泊者-导电" },
  { id:"ch__2_deep_2", chr:"琳奈", chain:2, dur:999, zone:"deep", value:0.25, name:"琳奈2链·全伤加深+25.0%", who:"琳奈" },
  // v365 B3：C3 的预调色改为**逐层**（原 ch__3_elem_3 是「25 层满层 +1375%」的 needFlag 手动门，且没锁技能，
  //   1375% 会加到琳奈**所有**衍射技能上；原文只管「加色混合 e11」）→ 该条已删除，改由 DATA_STATES.琳奈 驱动：
  //   dmg-linna-c3-mofei-card 起按原文时间门生成（战斗/非战斗 × 流光高/低），轴行 yd 只作显式起始量；每层 55% 只给 e11，e11 打完清零。
  { id:"ch__4_atk_4", chr:"琳奈", chain:4, dur:999, zone:"atk", value:0.2, name:"琳奈4链·攻击+20.0%", who:"琳奈" },
  // v365 B3：C6 的「易伤 30%」原文是「每层心之彩使目标受到 a31/a41 的伤害提升 30%，至多 3 层」，
  //   原 ch__6_vuln_5 是「全技能常驻 +30%」→ 已删除，改由 DATA_STATES.琳奈 逐层驱动（C200 守）。
  // v365 B3：C2 的「施放延奏技能时，使下一个登场的角色全伤害加深 25%，持续 14 秒」
  // ★ 2026-12-15 机制修复批：补 `offOnLeave:"afterEnter"` —— 原文 C2「若切换至其他角色则该效果提前结束」。
  { id:"lin_c2_next", chr:"琳奈", chain:2, skill:"延1", dur:14, zone:"deep", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"琳奈2链·下一位登场角色全伤害加深25%(14s)", who:"琳奈" },
  // v356 修：zone 必须写 "def"（引擎 switch 只认 def）；"defIgnore" 会静默不生效
  { id:"ch__2_defIgnore_6", chr:"千咲", chain:2, dur:999, zone:"def", value:0.1, name:"千咲2链·破防+10.0%", who:"千咲" },
  // ★ parallel/w（J-122）：C1 两半已搬到 DATA_STATES.千咲.rules ⑥a。
  //   旧静态 `qx_c1_fix` 是 `once + skill:"任意"`（首次任意命中触发），现改为真实附加虚无绞痕那一拍；
  //   同时补回原文已有、但旧生产件缺失的 `qx_c1_atk`（攻击+30%/15s）。本表不再保留同 id 静态副本。
  { id:"ch__2_elem_7", chr:"千咲", chain:2, dur:999, zone:"elem", elemType:"ALL", value:0.5, team:1, name:"千咲2链·属性增伤+50.0%", who:"千咲" },
  // ★ v587（112 号 §7.108 P0-1；术语约定 §10-22 收口）：千咲 6 链两半按原文拆开，此前**两条都写错**：
  //   原文（`_scripts\_appfeng-cache\1508.json` `mingzuo[5]` 逐字）：「虚无绞痕 强化为 虚无绞痕·终焉…
  //     ·拥有【虚无绞痕·终焉】的目标**受到异常效应伤害加深30%**。
  //     ·拥有【虚无绞痕·终焉】的目标**受到千咲伤害提升40%**。」
  //   ① 前半 = **异常效应伤害（类别）加深** ⇒ `zone:"effectdeep"` + `effect:"*"`（v587 起 `effect:"*"` 在
  //      `effect`/`effectdeep` 两个桶也认「全部异常效应」，与 `effCap` 的 v403 通配同义；三个消费者：
  //      `Engine.Damage.hit` 的 effectDmg / effectDeep、`effBoostOf` 的结算加成）。
  //      受益面 = **目标身上的 debuff**（谁的效应伤害都吃）⇒ `team:true`。
  //   ② 后半 = 「目标受到**千咲**伤害提升40%」= **易伤区**（不写 `type` ⇒ 她的全部伤害），
  //      写法与 `xg_c6_vuln`（西格莉卡「目标受到西格莉卡的伤害提升30%」）**同形**；
  //      **不是** `effectdeep`（旧 id `ch__6_effectdeep_9` 名不副实，本批一并改名 `ch__6_vuln_9`）。
  //   ★ P0-1b（v594）：**两半已搬到 `data\机制-状态.js` 的 `DATA_STATES.千咲.rules`**（id 一位不改：
  //     `ch__6_effectdeep_8` / `ch__6_vuln_9`，账本 id 逐字相同），搬家的唯一原因：
  //     原文的前提「**拥有【虚无绞痕·终焉】的目标**」是**时刻**判据（`t <= res.jiaoUntil`，绞痕 30 秒窗），
  //     而静态条目的状态门 `resGate`（v480）只有 min/max/eq 三分支、读的是**数值**，读不到「时刻」⇒ 表达不了
  //     （**D319**；同族先例 = 凌阳 C3 `ch__3_skill_55/56`、露西 C3 两条、露西 `lx_sfx_elem` 那一族）。
  //     改前口径 = 按 `chain:6` **整场常驻**（P0-1 时的明确登记项，见 112 号 §7.108）；改后 = 绞痕窗内才生效。
  //   ⇒ **本表里没有这两个 id**，别在这儿再补一条（会与规则侧的窗**双算**；C644 ① 硬断言静态表同 id 条数 = 0）。
  { id:"ch__2_skilldeep_10", chr:"仇远", chain:2, dur:999, zone:"skilldeep", value:0.3, type:"声骸技能", team:1, name:"仇远2链·声骸技能 技能加深+30.0%", who:"仇远" },
  { id:"ch__4_atk_11", chr:"仇远", chain:4, dur:999, zone:"atk", value:0.2, name:"仇远4链·攻击+20%", who:"仇远" },
  { id:"cy_c1_crit", chr:"仇远", chain:1, dur:999, zone:"crit", value:0.20, name:"仇远1链·暴击+20%", who:"仇远" },
  { id:"cy_c3_r1", chr:"仇远", chain:3, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:5.00, name:"仇远3链·万钧一断倍率+500%", who:"仇远" },
  { id:"cy_c3_an", chr:"仇远", chain:3, skill:"任意", onlySkills:["z11","z21","e1"], dur:999, needFlag:true, zone:"mult", value:6.00, name:"仇远3链·荷蓑后答剑倍率+600%(条件)", cond:{"荷蓑出林":{op:">=",v:1}}, condText:"已施放共鸣技能【荷蓑出林】", who:"仇远" },
  { id:"cy_c6_cdm", chr:"仇远", chain:6, skill:"e11", dur:6, zone:"cdm", value:1.00, name:"仇远6链·荷蓑出林后暴伤+100%(6s)", who:"仇远" },
  // ★ v374 B4：延1【出其不趋】的「下一个登场角色声骸技能伤害加深50%(14s)」原来整条缺失（技能倍率那条在技能库里，队伍增益没落点）
  { id:"cy_outro_skilldeep", chr:"仇远", skill:"延1", dur:14, zone:"skilldeep", type:"声骸技能", value:0.50, forNext:true, offOnLeave:"afterEnter",
    name:"仇远延奏·下一位登场角色声骸技能伤害加深50%(14s)", who:"仇远" },
  // v356 去双算：丽贝卡 C1/C2/C5 的 `lbk_*` 动态条目已覆盖同一效果，`reb_*` 手动副本删除。
  //             C3 保留 reb_c3_mult（onlySkills r01/r02 是真实技能；lbk_c3_mult 的 r1/r2 不存在）。
  { id:"reb_c3_mult", chr:"丽贝卡", chain:3, skill:"任意", onlySkills:["r01","r02"], dur:999, zone:"mult", value:0.60, name:"丽贝卡3链·狂欢时间/大烟花倍率+60%", who:"丽贝卡" },
  { id:"ch__5_defIgnore_12", chr:"仇远", chain:5, dur:999, zone:"def", value:0.15, name:"仇远5链·破防+15.0%", who:"仇远" },
  { id:"ch__4_elem_13", chr:"嘉贝莉娜", chain:4, skill:"q", dur:20, zone:"elem", elemType:"ALL", value:0.2, team:1, name:"嘉贝莉娜4链·声骸技能后全队全属性+20%(20s)", who:"嘉贝莉娜" },
  // ★ v374 B4：嘉贝莉娜 1 链 / 6 链的【余火】两条从 needFlag 手动门改成**逐点动态**（data\机制-状态.js 的 e11 规则写 buff），
  //   顺带删掉 6 链热熔加深的重复条目 ch__6_elemdeep_14（与 gbl_c6_deep 同值 35%，同时生效就是双算）：
  //   · C1：gbl_c1_cdm_dyn（cdm 0.02×余火，至多 80%）
  //   · C6：gbl_c6_deep_dyn（elemdeep 热熔 0.00875×余火，至多 35%）
  // ★ dmg-g5-readers（2026-12-12）：尤诺 C1（攻击+40%）与 C3（月弓系加深65%）从静态条目迁到
  //   `data\机制-状态.js` 的 **真窗规则**（窗 = `res.moonUntil`，技能序列自动推导）：
  //   · C1 → `yn_moon_atk`（zone atk 0.40，forChr 尤诺）
  //   · C3 → `yn_moon_deep`（zone deep 0.65，onlySkills 与下面这条逐字同源）
  //   ⇒ 原来的两条静态条目已删除：`ch__1_atk_15` 靠 `needFlag + cond{"月相流转"}` 手填（术语已标 `_deprecated`），
  //     `ch__3_deep_16` 是 dur:999 **常驻**（原文要求在月相流转状态内）。删除后由 C783 守窗内/窗外两态。
  { id:"ch__5_skill_17", chr:"尤诺", chain:5, dur:999, zone:"skill", value:0.2, type:"共鸣解放", name:"尤诺5链·共鸣解放 技能增伤+20.0%", who:"尤诺" },
  // —— 奥古斯塔（按官方原文手写，2026 重做）——
  // 1链：以众愿为冕 上限2层，每层爆伤+15%
  // 6链：上限提到4层 -> 增量再 +30%（6链合计 +60%）
  // 2链：每层暴击+20%，2层 = +40%
  // 6链：4层 = +80% -> 增量 +40%
  // 2链：暴击>100% 每多1% -> 爆伤+2%，最高+100%
  // 6链：暴击>150% 每多1% -> 爆伤+2%，最高+50%
  // 3链：以下技能倍率+25%（官方清单）
  { id:"ags_c3_mult", chr:"奥古斯塔", chain:3, dur:999, zone:"mult", value:0.25,
    onlySkills:["z11","s31","z21","z31","e31","z41","z51"], name:"奥古斯塔3链·烁雷系/不败恒阳·落袭/赫日威临系倍率+25%", who:"奥古斯塔" },
  // 6链：额外【怒霆】2段×100%（视为重击）
  //   ★ v374 B4：原来写的是 zone:"multType" +100% skillTypes:["重击"] —— 等于**所有重击技能倍率 +100%**，
  //     与原文「施放旋切/升拳时额外引发怒霆，造成两次 100% 导电伤害（重击伤害）」不符（会波及 r1/z01/e31 等一切重击）。
  //     已改成 data\机制-状态.js 里奥古斯塔的 append 规则（z21/z31 各追加 2 段 100%，沿用原技能的伤害类型/属性）。
  // 以众愿为冕：每层导电伤害加成 +15%（基础 1 层；C1 上限 2 层；C6 上限 4 层）
  { id:"ags_outro_deep", chr:"奥古斯塔", skill:"延1", dur:14, zone:"deep", value:0.15, forNext:true, offOnLeave:"afterEnter",
    name:"奥古斯塔延奏·下一位登场角色全伤害加深15%(14s)", who:"奥古斯塔" },
  { id:"ch__4_atk_20", chr:"奥古斯塔", chain:4, skill:"变1", dur:30, zone:"atk", value:0.2, team:1, name:"奥古斯塔4链·变奏后全队攻击+20%(30s)", who:"奥古斯塔" },
  { id:"ch__3_skilldeep_23", chr:"弗洛洛", chain:3, skill:"任意", dur:999, zone:"skilldeep", value:0.8, type:"声骸技能", name:"弗洛洛3链·声骸技能加深+80%", who:"弗洛洛" },
  { id:"ch__4_elem_24", chr:"弗洛洛", chain:4, skill:"q", dur:30, zone:"elem", elemType:"ALL", value:0.2, team:1, name:"弗洛洛4链·声骸技能后全队全属性+20%(30s)", who:"弗洛洛" },
  // ★ parallel/j130（C685 · J-130）：弗洛洛 C6 的两条**互斥形态**已从静态表搬进
  //   `data\机制-状态.js` 的 `DATA_STATES.弗洛洛.stack.cmdEff.buff[]`（id / name / 乘区 / 数值一字未改）——
  //   理由与 C673 搬洛瑟菈两条 2 链窗**同一形状**：静态条目 `dur:999` 由 `TL.preloadBuffs` 在 t=0 挂上、
  //   之后**没有任何逐事件重判点**（`resGate` 只在开窗那一刻判、命中遍不复查）⇒ 表达不了
  //   「指挥状态 24 秒窗口 + 漂浮期间谁算登场」这两个**每事件变**的门。
  //   搬进 `stack[].buff[]` 后由 `stackStep`（在 `nowActive` 快照之前）按 `if` 每事件重判：
  //     · 未声明窗口（`res.cmdAt < 0`，轴级输入 `fllCmdAt` 默认 -1）⇒ 仍用原 id 的两条，**旧轴一位不动**；
  //     · 声明了窗口 ⇒ 换成 `_cmd` 后缀的两条（原文口径：40% 只在「不为登场角色」、60% 只在「为登场角色」）。
  //   详见 `_work\parallel-lane-j130.md` 与 98 号 §9.12。
  { id:"ch__2_elem_27", chr:"露帕", chain:2, skill:"r01", dur:30, zone:"elem", elemType:"热熔", value:0.4, team:1, name:"露帕2链·荣光后全队热熔+20%(2层,30s)", who:"露帕" },
  // ★ v376 Q2（用户 2026-11-16 拍板）：夏空 2 链【四季的连奏之音】——原文「共鸣解放歌者的三重华彩**持续期间**
  //   队伍中的角色气动伤害加成提升 40%」→ 窗口只跟「歌者的三重华彩（r01）」走。
  //   用户原话：「只要夏空切到其他角色、没切回夏空，就可以视为一直在这个状态」
  //   → 引擎原语 `untilLeave:true`：r01 施放时开窗，**别的角色登场 = 夏空离场**（窗口继续），
  //     夏空自己再次登场的那一刻**闭合**（`end` 由 triggerBuffs 按事件算，不再用固定 dur）。
  //   原实现是 dur:999 常驻（44 号报告 §7-Q2 的近似项），本轮改成真实窗口。
  { id:"ch__2_elem_28", chr:"夏空", chain:2, skills:["r01"], untilLeave:true, dur:999, zone:"elem", elemType:"气动", value:0.4, team:1,
    name:"夏空2链·歌者的三重华彩期间 全队气动+40%（到夏空下次登场为止）", who:"夏空" },
  { id:"ch__5_skill_29", chr:"夏空", chain:5, dur:999, zone:"skill", value:0.4, type:"共鸣解放", name:"夏空5链·共鸣解放 技能增伤+40.0%", who:"夏空" },
  // ★ v572（J-73 · 套装 `onEffect` 批 4；112 号 §7.93）：卡提希娅 C4 按原文收口。
  //   原文（`_appfeng-cache\1409.json` mingzuo[3]「为拯救舍弃其身」，逐字）：「**队伍中的角色**为目标附加
  //   【虚湮效应】、【聚爆效应】、【光噪效应】、【电磁效应】、【霜渐效应】、【风蚀效应】**后，使队伍中所有角色
  //   全属性伤害加成提升20%**，持续20秒。」
  //   ⇒ ① 触发 = **本事件真的附加了这六个之一**（`realAttach:true` + `onEffect` 数组，v572 起引擎认数组）；
  //     ② 跨角色（「队伍中的角色」，任何队友都算 ⇒ `chr:"*"` + `chainOf:"卡提希娅"` 守 C4 链门）；
  //     ③ 受益 = **全队全属性**（`team:1` + `elemType:"ALL"`，维持原样）。
  //   旧写法三处错（v568 §1 第 13 行 + §0 ④）：`chr:"卡提希娅"` 只认她自己 ⇒ **漏队友附加**（达妮娅附加聚爆窗不开）；
  //   `onEffect:"*"` 比原文的六效应枚举宽 ⇒ **偏移也算**（露西附加骇破·偏移后她一出击就开窗）；
  //   且读 `appliedEffects` 整场单调集 ⇒ 滞后一拍（start=5）+ 永不闭合（20s 窗被续到 45）。
  { id:"ch__4_elem_31", chr:"*", chainOf:"卡提希娅", chain:4, realAttach:true,
    onEffect:["虚湮效应","聚爆效应","光噪效应","电磁效应","霜渐效应","风蚀效应"],
    dur:20, zone:"elem", elemType:"ALL", value:0.2, team:1, name:"卡提希娅4链·队友附加六种异常效应后全队全属性+20%(20s)", who:"卡提希娅" },
  // ★ v375 B5：卡提希娅 C6 的「目标受到【芙露德莉斯】的伤害提升 40%」是**形态相关**的，不是通用易伤
  //   —— 按原文改成「只看芙露德莉斯形态的 16 条技能」（这 16 条只能在芙露德莉斯形态下使用，
  //      所以「按形态门」与「按技能门」在这里完全等价，也避免把 卡提希娅 形态的 12 条技能算进去）
  //   原文（1409.json mingzuo C6）：「目标受到【芙露德莉斯】的伤害提升 40%」
  { id:"ch__6_vuln_32", chr:"卡提希娅", chain:6, dur:999, zone:"vuln", value:0.4,
    onlySkills:["a11","a12","a13","a14","a15","s11","z11","z21","e11","空21","空22","空23","e21","e31","r1","变11"],
    name:"卡提希娅6链·目标受到【芙露德莉斯】的伤害提升40%", who:"卡提希娅" },
  { id:"ch__5_skill_33", chr:"布兰特", chain:5, dur:10, zone:"skill", value:0.15, type:"普攻", name:"布兰特5链·普攻 技能增伤+15.0%", who:"布兰特" },
  // ★ v383 B8：相里要 C1~C6 逐条按 1305.json mingzuo 原文核（见 机制交流\53-B8收口报告.md §2）
  //   · C2【前人的行迹】「施放**共鸣技能**或共鸣解放【思维矩阵】时，自身暴击伤害提升30%，持续8秒」
  //     → 触发点补 e01（基本推衍）与 r5（一相万殊，施放类型=共鸣技能）：原文是「施放共鸣技能」，四条共鸣技能 + 思维矩阵全算。
  { id:"ch__2_cdm_34", chr:"相里要", chain:2, skills:["e01","e11","e21","r5","r1"], dur:8, zone:"cdm", value:0.3, name:"相里要2链·共鸣技能/思维矩阵后爆伤+30%(8s)", who:"相里要" },
  { id:"ch__4_skill_35", chr:"相里要", chain:4, skill:"r1", dur:30, zone:"skill", value:0.25, type:"共鸣解放", team:1, name:"相里要4链·思维矩阵后全队共鸣解放+25%(30s)", who:"相里要" },
  // ★ v384 B9：长离 C1/C2 触发点 + 延奏【奇正相生】+ 焰羽，逐条对 1205.json 原文核（见 54 号报告 §3）
  //   · C1「施放共鸣技能【赫羽三相】或重击【焚身以火】时…造成的伤害提升10%」
  //     赫羽三相 = 心眼·劫 e1 + 普攻·心眼·征 a11 + 普攻·心眼·冲 a21（原文 skill[1] 三段同属一个技能）
  //     → onlySkills 由 ["e1","z21"] 补成 ["e1","a11","a21","z21"]（旧写法漏了征/冲两条）
  //   · C2「获得【离火】时暴击提升25%/8秒」→ 离火来源 = 心眼·征 a11 / 心眼·冲 a21 / 共鸣解放 r1（+4 层）；
  //     e1（心眼·劫）**不给离火**（原文只写征/冲/解放）→ 触发点由 ["e1","a11","a21"] 改成 ["a11","a21","r1"]
  { id:"ch__1_deep_36", chr:"长离", chain:1, onlySkills:["e1","a11","a21","z21"], dur:999, zone:"dmg", value:0.1, name:"长离1链·赫羽三相(劫/征/冲)/焚身以火伤害+10%", who:"长离" },
  { id:"ch__3_deep_37", chr:"长离", chain:3, onlySkills:["r1"], dur:999, zone:"dmg", value:0.8, name:"长离3链·离火照丹心伤害+80%", who:"长离" },
  { id:"ch__4_atk_38", chr:"长离", chain:4, skill:"变1", dur:30, zone:"atk", value:0.2, team:1, name:"长离4链·变奏后全队攻击+20%(30s)", who:"长离" },
  { id:"ch__5_deep_39", chr:"长离", chain:5, onlySkills:["z21"], dur:999, zone:"mult", value:0.5, name:"长离5链·焚身以火倍率+50%(伤害+50%另计)", who:"长离" },
  { id:"cl_c5_dmg", chr:"长离", chain:5, onlySkills:["z21"], dur:999, zone:"dmg", value:0.5, name:"长离5链·焚身以火伤害+50%", who:"长离" },
  // 延奏【奇正相生】原文：「下一位登场角色热熔伤害加深20%，共鸣解放伤害加深25%，效果持续10秒，
  //   若切换至其他角色则该效果提前结束」→ 加深区（elemdeep/skilldeep）+ scope:"onfield"（= 只给登场那位）
  { id:"cl_yy_elemdeep", chr:"长离", skill:"延1", dur:10, zone:"elemdeep", elemType:"热熔", value:0.20, forNext:true, offOnLeave:"afterEnter", scope:"onfield", name:"长离延奏·奇正相生 下一位热熔伤害加深20%(10s)", who:"长离" },
  { id:"cl_yy_skdeep", chr:"长离", skill:"延1", dur:10, zone:"skilldeep", type:"共鸣解放", value:0.25, forNext:true, offOnLeave:"afterEnter", scope:"onfield", name:"长离延奏·奇正相生 下一位共鸣解放伤害加深25%(10s)", who:"长离" },
  // 焰羽（共鸣解放 r1 附带）：「10秒内施放重击焚身以火时攻击提升25%，施放后效果提前结束」
  //   → 攻击 +25%/10s，且只挂在焚身以火 z21 上（「施放后提前结束」= 它就是被它自己消耗掉的，故只锁 z21）
  { id:"cl_r1_yanfei", chr:"长离", skill:"r1", onlySkills:["z21"], dur:10, zone:"atk", value:0.25, name:"长离焰羽·10秒内焚身以火攻击+25%", who:"长离" },
  { id:"ch__4_atk_40", chr:"吟霖", chain:4, skill:"e41", dur:12, zone:"atk", value:0.2, team:1, name:"吟霖4链·审判之雷后全队攻击+20%(12s)", who:"吟霖" },
  { id:"ch__2_atk_41", chr:"忌炎", chain:2, skill:"变1", dur:15, zone:"atk", value:0.28, name:"忌炎2链·变奏后攻击+28%(15s)", who:"忌炎" },
  { id:"ch__3_cdm_42", chr:"忌炎", chain:3, skills:["e1","r1","变1"], dur:8, zone:"cdm", value:0.32, name:"忌炎3链·技能后爆伤+32%(8s)", who:"忌炎" },
  { id:"jy_c3_crit", chr:"忌炎", chain:3, skills:["e1","r1","变1"], dur:8, zone:"crit", value:0.16, name:"忌炎3链·技能后暴击+16%(8s)", who:"忌炎" },
  { id:"ch__4_skill_43", chr:"忌炎", chain:4, skill:"r1", dur:30, zone:"skill", value:0.25, type:"重击", team:1, name:"忌炎4链·解放后全队重击+25%(30s)", who:"忌炎" },
  { id:"ch__3_elem_45", chr:"漂泊者-气动", chain:3, dur:999, zone:"elem", elemType:"气动", value:0.15, name:"漂泊者-气动3链·气动 属性增伤+15.0%", who:"漂泊者-气动" },
  // ★ v389 B11：漂泊者-气动 C4 原文「施放空中攻击**抃风儛润**时，共鸣技能伤害加成提升15%，持续5秒。」
  //   旧条目没有触发技能 → 引擎按 `skill:"任意"` 处理 = 第一次命中后就一直挂着（近似成常驻）。
  //   按原文收窄到 空11/空12（抃风儛润两段）。
  { id:"ch__4_skill_46", chr:"漂泊者-气动", chain:4, skills:["空11","空12"], dur:5, zone:"skill", value:0.15, type:"共鸣技能", name:"漂泊者-气动4链·抃风儛润后共鸣技能+15%(5s)", who:"漂泊者-气动" },
  //   固有【空渡浮尘】「施放变奏技能**狂岚未尽**时，攻击提升20%，持续10秒。」→ 此前全库 0 条目
  { id:"mca_pass_kongdu", chr:"漂泊者-气动", skill:"变1", dur:10, zone:"atk", value:0.20, name:"漂气固有·空渡浮尘·变奏后攻击+20%(10s)", who:"漂泊者-气动" },
  // 鉴心4链为涤净力场范围+33%，无伤害倍率，不再保留占位增伤
  // 卡卡罗2/4链由 kk_c2_skill / kk_c4_team 承担（带触发）
  // v356 去双算：删掉无条件同值副本 ch__3_elem_49；手动门 kk_c3_elem 也已移除，
  //   C3 现由 data\机制-状态.js 的 res.kkSAUntil 真窗口读者承担（窗外不生效，无双入口）。
  // 卡卡罗4链见 kk_c4_team（延1触发）
  { id:"ch__4_elem_51", chr:"安可", chain:4, skill:"r11", dur:30, zone:"elem", elemType:"热熔", value:0.2, team:1, name:"安可4链·黑咩暴走之炎后全队热熔+20%(30s)", who:"安可" },
  { id:"ch__5_skill_52", chr:"安可", chain:5, dur:999, zone:"skill", value:0.35, type:"共鸣技能", name:"安可5链·共鸣技能 技能增伤+35.0%", who:"安可" },
  { id:"ake_c1_elem", chr:"安可", chain:1, dur:6, needFlag:true, zone:"elem", elemType:"热熔", value:0.12, name:"安可1链·普攻4层热熔+12%(条件)", cond:{"普攻叠层":{op:">=",v:4}}, condText:"普攻命中叠满 4 层", who:"安可" },
  { id:"ch__4_elem_54", chr:"维里奈", chain:4, dur:24, zone:"elem", elemType:"衍射", value:0.15, team:1, name:"维里奈4链·衍射 属性增伤+15.0%", who:"维里奈" },
  // ★ v494（112 号 **J-56**）：凌阳 **C3** 两条 `ch__3_skill_55/56` **搬到 `机制-状态` 规则侧**（id 一位不改，
  //   账本 id 逐字相同）。原文逐字（`1104.json` `mingzuo[2]` = C3，name「瞠目顾盼，其声昂昂」）：
  //     「共鸣解放**狮子奋迅**持续期间，凌阳的**普攻伤害加成提升20%，共鸣技能伤害加成提升10%**。」
  //   · 旧写法 = 静态条目 + `cond:{"狮子奋迅":{op:">=",v:1}}` + `needFlag`（**轴行条件列手填、`dur:999` 整轴常驻**）
  //     —— 也就是说「狮子奋迅期间」这个窗口**根本没有被判**，勾了就整场吃（口径错、且与 v488 建出的 `res.sfx` 14 秒窗脱钩）。
  //   · 新写法 = `DATA_STATES.凌阳.rules` 里一条规则（`when:{skill:"r1"}` + `chainMin:3`），buff 的窗口
  //     `start:"t"` / `end:"res.sfx"` —— **窗口终点就是狮子奋迅窗终点**（`res.sfx` = r1 后 14 秒，
  //     出处 = 同一条 `skill[3].skillInfo`「狮子奋迅持续时间 14」，与 `lx_sfx_elem` 的 `dur:14` 同一个数）。
  //   · 为什么搬家：窗口是「时刻」判据，静态条目的 `resGate`（v480）只有 min/max/eq 读数值 ⇒ 表达不了（D319）；
  //     为什么不写 `if`：C3 的窗口**就是 buff 的持续期本身**（不像 C6 那样「形态门 + 3 秒窗」两层），
  //     用 `end:"res.sfx"` 直接钉住窗尾；若改成「每击 `if` 重建 + `dur:14`」，窗内第 13 秒那一击会把窗拉到 27 秒 = 多算。
  //   ⇒ **本表里没有 `ch__3_skill_55/56`**，别在这儿再补一条（会双算；C539 ① 硬断言静态表同 id 条数 = 0）。
  { id:"ch__4_elem_57", chr:"凌阳", chain:4, skill:"延1", dur:30, zone:"elem", elemType:"冷凝", value:0.2, team:1, name:"凌阳4链·延奏后全队冷凝+20%(30s)", who:"凌阳" },
  // ★ v386 B10：凌阳 C6 原文「处于行狮状态时，每次施放共鸣技能**飞身式·翻山越涧**（z14）后 **3 秒内**，
  //   下 1 次普攻的普攻伤害加成提升100%」→ 原来是无条件的手动门，改成 z14 触发的 3 秒窗口（去掉 needFlag）。
  // ★ v491（112 号 J-54）：**C6 条目从本表移到 `data\机制-状态.js` 的 `DATA_STATES.凌阳.rules` ⑥** ——
  //   原文前半句「**处于共鸣回路行狮状态时**」是**形态门**，而静态条目只能读数值型 `resGate`
  //   （`res.xing` 是**时刻**，"在不在窗口内" 要拿 `t` 比 ⇒ 静态条目表达不了，v480 原语形状固定三分支 min/max/eq）。
  //   按本文件头「依赖存量/形态的写 `机制-状态`」的口径搬过去，id 仍叫 `ch__6_skill_58`（账本 id 不变）。
  //   ⇒ **本表里没有 `ch__6_skill_58`**，别在这儿再补一条（会双算）。
  // ★ v491（112 号 **J-53**）：凌阳 共鸣解放 `r1`【狮子奋迅】逐字（`_scripts\_appfeng-cache\1104.json` `skill[3]`）：
  //   「攻击目标，造成冷凝伤害，并受到**狮子奋迅**祝福。…【狮子奋迅】凌阳的**冷凝伤害加成提升50%**。」
  //   · 落区：「伤害加成」→ **增伤区**（`zone:"elem"` + `elemType:"冷凝"`）；原文**没有「倍率」二字** ⇒ 不是 `mult`
  //     （v458 M2d 判据；同族先例 `ch__4_elem_57` 是同角色 C4 的「全队冷凝+20%」）。
  //   · 主语：「**凌阳的**冷凝伤害加成」⇒ **只给自己**，不挂 `team`、不挂 `scope`（D246：原文没写队伍/附近角色）。
  //   · 时长 **14 秒** = 同一条 `skill[3].skillInfo` 的「狮子奋迅持续时间」列（首档到 10 级全是 `14`，单位秒）——
  //     与 v488 给 `res.sfx` 打的那个 14 秒时间戳**同一个数**（两处不冲突：那一处是给「行狮能否延到 10 秒」判档用的）。
  //   · 触发面 `skill:"r1"`（`data\角色-技能.js`：r1 = 奋进·狮子奋迅，俱足万行）。
  //   · ★ 口径（照实写）：静态条目的窗口从**施放那一刻**开（`TL.triggerBuffs` 的 `_winS = ev.t`）⇒ `r1` **自身那一击**
  //     也在窗内。同族先例 = `qx_pass_elem`（千咲「施放…时」）、`bllyzy_p5b`（露帕「施放共鸣解放时」）都是自含口径；
  //     若按「先造成伤害、再受祝福」把 `r1` 那一击排除，得改成规则 + `phase:"after"`（本批不做，差额已量化在报告 §3）。
  { id:"lx_sfx_elem", chr:"凌阳", skill:"r1", dur:14, zone:"elem", elemType:"冷凝", value:0.50,
    name:"凌阳·狮子奋迅 冷凝伤害加成+50%(14s)", who:"凌阳" },
  { id:"ch__2_elem_59", chr:"漂泊者-衍射", chain:2, dur:999, zone:"elem", elemType:"衍射", value:0.2, name:"漂泊者-衍射2链·衍射 属性增伤+20.0%", who:"漂泊者-衍射" },
  { id:"ch__3_er_60", chr:"漂泊者-衍射", chain:3, dur:999, zone:"er", value:0.2, name:"漂泊者-衍射3链·共鸣效率+20.0%", who:"漂泊者-衍射" },
  { id:"ch__5_skill_61", chr:"漂泊者-衍射", chain:5, dur:999, zone:"skill", value:0.4, type:"共鸣解放", name:"漂泊者-衍射5链·共鸣解放 技能增伤+40.0%", who:"漂泊者-衍射" },
  { id:"ch__1_skill_62", chr:"漂泊者-湮灭", chain:1, dur:999, zone:"skill", value:0.3, type:"共鸣技能", name:"漂泊者-湮灭1链·共鸣技能 技能增伤+30.0%", who:"漂泊者-湮灭" },
  { id:"mch_c4_res", chr:"漂泊者-湮灭", chain:4, skills:["z11","r1"], dur:20, zone:"res", elemType:"湮灭", value:-0.10, team:true, name:"漂泊者-湮灭4链·灭音/临渊死寂后湮灭抗-10%(20s)", who:"漂泊者-湮灭" },
  { id:"mch_c6_crit", chr:"漂泊者-湮灭", chain:6, skill:"z11", dur:600, untilLeave:true, zone:"crit", value:0.25, name:"漂泊者-湮灭6链·暗涌状态暴击+25%", who:"漂泊者-湮灭" },
  // ★ v389 B11：漂泊者-湮灭 的【暗涌】三条（C6 暴击 / 固有【变格】湮灭+20%）统一用 `untilLeave` 窗口表达：
  //   触发 = z11（重击·灭音「施放灭音后，进入暗涌状态」原文 1001707 skill）；
  //   闭合 = 他离场后再登场（引擎 v376 原语）。**原文未给暗涌的结束条件**（只写「施放灭音后进入暗涌状态」），
  //   所以这是近似，已登记 23 号 §12 待拍板；去掉了旧条目的 needFlag 手动门。
  //   ★ `dur` 必须 **< 999**：`TL.preloadBuffs` 只放过带 `skills`（数组）的条目，写 `skill:"z11" + dur:999`
  //     会被当成常驻 buff 从 0 秒预加载（= 暗涌永远生效），这也是本批踩到并修掉的坑。
  { id:"mch_pass_biange", chr:"漂泊者-湮灭", skill:"z11", dur:600, untilLeave:true, zone:"elem", elemType:"湮灭", value:0.20, name:"漂泊者-湮灭固有·变格·暗涌状态湮灭伤害+20%", who:"漂泊者-湮灭" },
  { id:"ch__3_deep_63", chr:"灯灯", chain:3, onlySkills:["r1"], zone:"deep", value:0.3, dur:999, name:"灯灯3链·共鸣解放啾啾专送 全伤加深+30%", who:"灯灯" },
  // ★ v380 B7 修正：原文（1504.json mingzuo C3）「**共鸣解放啾啾专送**造成的伤害提升30%」—— 原条目没有 onlySkills，
  //   等于把她**全部技能**都 +30% 加深（偏高）。按原文收窄到 `r1`（共鸣解放·啾啾专送）。灯灯不在预设两队，基线 0 变化。
  { id:"ch__4_skill_64", chr:"灯灯", chain:4, dur:999, zone:"skill", value:0.3, type:"普攻", name:"灯灯4链·普攻 技能增伤+30.0%", who:"灯灯" },
  { id:"ch__6_atk_65", chr:"灯灯", chain:6, dur:20, zone:"atk", value:0.2, team:1, name:"灯灯6链·攻击+20.0%", who:"灯灯" },
  { id:"ch__3_skill_66", chr:"秧秧", chain:3, dur:999, zone:"skill", value:0.4, type:"共鸣技能", name:"秧秧3链·共鸣技能 技能增伤+40.0%", who:"秧秧" },
  { id:"ch__6_atk_68", chr:"秧秧", chain:6, skill:"空11", dur:20, zone:"atk", value:0.2, team:1, name:"秧秧6链·释羽后全队攻击+20%(20s)", who:"秧秧" },
  { id:"ch__3_atk_69", chr:"釉瑚", chain:3, dur:999, zone:"atk", value:0.2, name:"釉瑚3链·攻击+20.0%", who:"釉瑚" },
  // ★ v380 B7：釉瑚 6 链「千秋一枕」——原文（1106.json mingzuo C6）「施放共鸣技能**奇珍赏**时，获得 1 层霁青效果，
  //   最多可叠加 4 层，持续 7 秒，每层霁青使釉瑚的暴击伤害提升 15%」。
  //   去手动门：奇珍赏 = `e02` 编钟 / `e03` 如意 / `e04` 鼎 / `e05` 面具（原文 共鸣技能·奇珍赏 四式）→ 触发可自动判定。
  //   仍保留的近似：引擎没有「按层计时衰减」的资源原语 → 取**满 4 层**（4×15% = 60%，全部数值来自原文），
  //   写法与布兰特 C1（v379 满层近似）一致；层数逐增那一档已登记 23 号 §6 与 49 号 §6 拍板项 P3。
  { id:"ch__2_elem_71", chr:"白芷", chain:2, dur:12, needFlag:true, zone:"elem", elemType:"冷凝", value:0.15, name:"白芷2链·4念意冷凝+15%(条件)", cond:{"念意":{op:">=",v:4}}, condText:"施放时有 4 点【念意】", who:"白芷" },
  { id:"ch__6_elem_72", chr:"白芷", chain:6, dur:20, needFlag:true, zone:"elem", elemType:"冷凝", value:0.12, team:1, name:"白芷6链·拾取天籁后全队冷凝+12%(条件)", cond:{"天籁":{op:">=",v:1}}, condText:"拾取固有【天籁】后", who:"白芷" },
  // ★ v494（M3 剩余 · 纯接线收尾 · **B-30**）：白芷 固有【泛音区间】—— 原文逐字
  //   （`_scripts\_appfeng-cache\1103.json` `skill[6]`，type=固有技能，name=泛音区间）：
  //     「施放共鸣技能**应急预案**时，忧昙会留下一片**天籁**，存在时间15秒。
  //       **拾取天籁的角色攻击提升15%，持续20秒。**」
  //   · 落区：原文写「**攻击**提升15%」⇒ `zone:"atk"`（不是任何增伤区）；无「倍率」二字 ⇒ 不是 `mult`。
  //   · 受益面：「**拾取天籁的角色**」= 队伍里任何人拾到谁就吃（天籁是地面掉落物）⇒ `team:true`
  //     （同角色 C6 的 `ch__6_elem_72` 就是 `team:1` + 同一个 `天籁` 门；D246 在这里**成立**，原文确有队伍语义）。
  //   · 触发面 `skill:"e1"`（`data\角色-技能.js`：白芷 e1 = 共鸣技能·应急预案）；`dur:20` = 原文「持续20秒」。
  //   · 条件门：原文的生效前提是「**拾取**天籁」，而引擎没有「拾取地面掉落物」这个事件源 ⇒ 走**条件列手填**
  //     （`cond:{"天籁":{op:">=",v:1}}` + `needFlag`，术语 `天籁` 早在 `DATA_COND_TERMS` 里，先例 `ch__6_elem_72`）。
  //     ⚠ 官方轴不填 ⇒ **门关 ⇒ Δ0（可解释的 0 = 条件不达）**；门开档的增量在成对卡上给（v494 报告 §4）。
  { id:"bz_pass_harmony", chr:"白芷", skill:"e1", dur:20, needFlag:true, zone:"atk", value:0.15, team:true,
    name:"白芷固有·泛音区间·拾取天籁后攻击+15%(20s)", cond:{"天籁":{op:">=",v:1}},
    condText:"拾取固有【天籁】后（天籁存在 15 秒，本效果 20 秒）", who:"白芷" },
  { id:"ch__6_skill_73", chr:"炽霞", chain:6, skill:"e21", dur:15, zone:"skill", value:0.25, type:"普攻", team:1, name:"炽霞6链·轰轰后全队普攻+25%(15s)", who:"炽霞" },
  // ★ v386 B10：散华 3 链原有一条「全伤加深+35%（常驻）」，与同链的 `sh_c3_dmg`（dmg+0.35，手动门）**叠着算**。
  //   原文（1102.json mingzuo C3）：「散华攻击**生命低于70%的目标**时，造成的伤害提升35%」——是**条件**加成，
  //   目标血量在本模拟器里没有输入通路 → 只能走手动门。常驻那条等于「无条件白吃 35%」，属口径错误 → 删
  //   （那一条本身保留在下面的 `sh_c3_dmg`：dmg+0.35 + needFlag，audit ④ 该组随之结案）。
  { id:"ch__5_cdm_75", chr:"散华", chain:5, dur:999, zone:"cdm", value:1.0, name:"散华5链·爆伤+100.0%", who:"散华" },
  // ★ v386 B10：散华 C6 原文「**引爆【冰棱】或【冰川】后**，队伍中的角色攻击提升10%，持续20秒，可叠加2层」
  //   → 触发点按原文补上（冰棱爆 z22 / 冰川爆 z21 / 冰棘爆 z23 是同族，原文只点前两个，按原文锁 z21/z22）；
  //   2 层满层近似 20%（旧条目就是 0.2，数字不变，只是把「无条件常驻」改成「引爆后 20 秒窗口」）。
  { id:"ch__2_atk_77", chr:"秋水", chain:2, dur:999, zone:"atk", value:0.15, name:"秋水2链·攻击+15.0%", who:"秋水" },
  { id:"ch__5_elem_78", chr:"秋水", chain:5, dur:6, zone:"elem", elemType:"气动", value:0.25, name:"秋水5链·气动 属性增伤+25.0%", who:"秋水" },
  { id:"ch__3_skill_80", chr:"丹瑾", chain:3, dur:999, zone:"skill", value:0.3, type:"共鸣解放", name:"丹瑾3链·共鸣解放 技能增伤+30.0%", who:"丹瑾" },
  { id:"ch__5_elem_81", chr:"丹瑾", chain:5, dur:999, zone:"elem", elemType:"湮灭", value:0.15, name:"丹瑾5链·湮灭+15%", who:"丹瑾" },
  { id:"dj_c5_low", chr:"丹瑾", chain:5, dur:999, needFlag:true, zone:"elem", elemType:"湮灭", value:0.15, name:"丹瑾5链·生命<60%湮灭再+15%(条件)", cond:{"自身生命":{op:"<",v:60}}, condText:"自身生命低于 60%", who:"丹瑾" },
  // ★ B0（2026-12-11 · W-26）：静态条目 `dj_c4_crit`（`cond:彤华>=60` + 条件列手填）已删除 ——
  //   它与 `DATA_MODS` 的 C4（`when:{skills:["z11","z12"], resLayers:">=60"}, add:{crit:0.15}`）是
  //   同一条原文的**两套入口**，同时满足时 +30% 暴击。保留资源列（数值入口），条件列不再复制一份。
  { id:"dj_c2_dmg", chr:"丹瑾", chain:2, dur:999, needFlag:true, zone:"dmg", value:0.20, name:"丹瑾2链·攻击朱蚀之刻目标伤害+20%(条件)", cond:{"朱蚀之刻":{op:">=",v:1}}, condText:"目标携带【朱蚀之刻】", who:"丹瑾" },
  // ★ v386 B10：丹瑾 C6 原文「施放**重击缭乱**时，队伍中的角色的攻击提升20%，持续20秒」
  //   → 触发点补上（缭乱 z11 / 满能缭乱 z12），去掉手动门（旧条目是「无条件常驻」的手动门，等于白吃）。
  { id:"ch__6_atk_83", chr:"丹瑾", chain:6, skills:["z11","z12"], dur:20, zone:"atk", value:0.2, team:1, name:"丹瑾6链·重击缭乱后全队攻击+20%(20s)", who:"丹瑾" },
  { id:"ch__3_cdm_84", chr:"莫特斐", chain:3, skill:"r01", dur:20, zone:"cdm", value:0.3, name:"莫特斐3链·浮翼狂想期间加强音爆伤+30%", who:"莫特斐" },
  { id:"ch__6_atk_85", chr:"莫特斐", chain:6, skill:"r01", dur:20, zone:"atk", value:0.2, team:1, name:"莫特斐6链·暴烈终曲后全队攻击+20%(20s)", who:"莫特斐" },
  { id:"ch__5_skill_86", chr:"渊武", chain:5, skill:"e01", dur:12, zone:"skill", value:0.5, type:"共鸣解放", name:"渊武5链·雷之楔在场时共鸣解放+50%(12s)", who:"渊武" },
  { id:"ch__2_cdm_87", chr:"桃祈", chain:2, skill:"r1", dur:999, zone:"cdm", value:0.2, name:"桃祈2链·不动如山爆伤+20%", who:"桃祈" },
  { id:"tq_c2_crit", chr:"桃祈", chain:2, skill:"r1", dur:999, zone:"crit", value:0.2, name:"桃祈2链·不动如山暴击+20%", who:"桃祈" },
  { id:"tq_c6_na", chr:"桃祈", chain:6, dur:999, requires:"shield", zone:"skill", type:"普攻", value:0.40, name:"桃祈6链·护盾期间普攻+40%", who:"桃祈" },
  { id:"tq_c6_hv", chr:"桃祈", chain:6, dur:999, requires:"shield", zone:"skill", type:"重击", value:0.40, name:"桃祈6链·护盾期间重击+40%", who:"桃祈" },
  // ★ v458 M2d A-02｜原文逐字（1601.json mingzuo[4] 桃祈 C5【解市井民忧】）「共鸣回路攻防转换的**伤害提升**50%…」
  //   点名具体技能（攻防转换 = a21/a22/a23）→ `zone:"dmg"` + `onlySkills`；原文无「倍率」二字。
  { id:"tq_c5_mult", chr:"桃祈", chain:5, skill:"任意", onlySkills:["a21","a22","a23"], dur:999, zone:"dmg", value:0.50, name:"桃祈5链·攻防转换伤害提升50%", who:"桃祈" },

  // ===== P6b：共鸣链·倍率类（mult / multType，25 条）=====
  { id:"mu_2", chr:"漂泊者-导电", chain:3, dur:999, zone:"mult", value:0.2, onlySkills:["e11"], name:"漂泊者-导电3链·倍率+20%(s16)", who:"漂泊者-导电" },
  { id:"mu_3", chr:"漂泊者-导电", chain:4, dur:999, zone:"multType", value:0.2, skillTypes:["共鸣解放"], name:"漂泊者-导电4链·共鸣解放倍率+20%", who:"漂泊者-导电" },
  { id:"mu_4", chr:"漂泊者-导电", chain:6, dur:999, zone:"mult", value:0.2, onlySkills:["e21","e22","e23","e24","e25","e26","e27","e28","e29","e210","e211","e212","e213","e214","e215","空12","空13","空14","空15"], name:"漂泊者-导电6链·倍率+20%(s17,s31)", who:"漂泊者-导电" },
  { id:"mu_5", chr:"琳奈", chain:1, dur:999, zone:"mult", value:1.2, onlySkills:["a51","a52","a53"], name:"琳奈1链·倍率+120%(s24)", who:"琳奈" },
  { id:"mu_6", chr:"琳奈", chain:3, dur:999, zone:"mult", value:0.9, onlySkills:["a31","a41"], name:"琳奈3链·倍率+90%(s22,s23)", who:"琳奈" },
  { id:"mu_7", chr:"琳奈", chain:5, dur:999, zone:"mult", value:0.7, onlySkills:["a61"], name:"琳奈5链·倍率+70%(s28)", who:"琳奈" },
  { id:"mu_8", chr:"千咲", chain:3, dur:999, zone:"mult", value:1.2, onlySkills:["e21","e22","e23","e24","e25","e26","s21","s22","r21"], name:"千咲3链·倍率+120%(s20)", who:"千咲" },
  // ===== P6c：异常效应层数上限提升（zone:"effCap"）=====
  // 秧秧·玄翎：施放变奏/共鸣技能时，目标【虚湮效应】层数上限+3层(20s)
  { id:"effcap_yyxl", chr:"秧秧·玄翎", skills:["变1","e01","e11"], dur:20, zone:"effCap", effect:"虚湮效应", value:3,
    name:"秧秧·玄翎·【虚湮效应】层数上限+3层(20s)", who:"秧秧·玄翎" },
  // ★ v376 Q4（用户 2026-11-16 拍板「做」）：卡提希娅 C2 的第二半 ——
  //   原文（1409.json mingzuo C2）：「施放共鸣解放·听骑士从心祈愿后，使自身一定范围内的目标【风蚀效应】层数上限提升3层，
  //     **自身技能下一次直接造成伤害后**，对自身一定范围内的目标**附加3层【风蚀效应】**，并**立刻结算1次**目标身上的
  //     【风蚀效应】效果，**此次结算不消耗【风蚀效应】层数**。」
  //   → 新原语 `zone:"effectSettleOnce"`（与 C6 的 `zone:"effectSettle"`「满层再附加才结算」严格区分）：
  //     `skills` = 布防技能（施放后挂上「待命中」），`stacks` = 下一次直接伤害后附加的层数；
  //     下一次**自身技能直接造成伤害**后消费一次：先 +stacks 层，再按当前层数结算 1 次、不移除层数。
  //   触发点「听骑士从心祈愿」在 data 里没有伤害条（r1 看潮怒风哮之刃是它的替换形态，同一 event 位）→ 用 r1 布防，同 C6 口径。
  { id:"kty_c2_settleOnce", chr:"卡提希娅", chain:2, skills:["r1"], dur:999, zone:"effectSettleOnce",
    effect:"风蚀效应", stacks:3, team:true,
    name:"卡提希娅2链·下一次直接伤害后 附加3层风蚀+立刻结算1次(不消耗层数)", who:"卡提希娅" },
  // 卡提希娅：施放共鸣解放·听骑士从心祈愿后，目标【风蚀效应】层数上限+3层
  //   ★ v375 B5：原文这句在 **mingzuo C2**（「施放共鸣解放·听骑士从心祈愿后，使自身一定范围内的目标
  //     【风蚀效应】层数上限提升 3 层」）→ 补 chain:2（原来是无链常驻，0 链也会 +3，多算）。
  //     触发点「听骑士从心祈愿」在 data 里没有伤害条（mult:0 空壳也没有）→ 按 2 链常驻近似，登记 44 号 §4。
  //   ★ v376 Q4 复核后**故意不改**：C2 这一半仍按「2 链常驻」近似 —— 因为风蚀的基础上限 3 层本身就是
  //     项目假设（40 号 §6.2：官方没给风蚀上限），若再把这 +3 改成「r01 之后才给」，会让 0~5 秒的
  //     「满层再附加」提前触发（C6 结算次数 1 → 3），等于用一个假设去乘另一个假设，数字不可辩护。
  //     本轮只把 C2 的另一半（下一次直接伤害后 +3 层并结算 1 次）做成真窗口，见下面 kty_c2_settleOnce。
  { id:"effcap_ktxy", chr:"卡提希娅", chain:2, dur:999, zone:"effCap", effect:"风蚀效应", value:3,
    name:"卡提希娅2链·【风蚀效应】层数上限+3层", who:"卡提希娅" },
  // ★ v403（机制欠账批）**已删除**——原 v395 的静态条目 `effcap_yzz`（`skill:"延1", dur:30` = 蚀境象窗口内**无条件**
  //   +3）被「延奏窗口内、攻击命中后才给 10 秒」的声明取代（`DATA_STATES.漂泊者-气动` 两条规则，同 id `effcap_yzz`
  //   由 `_writeBuffs` 动态写入 buffMap）。为什么必须改：原文是「**攻击命中后**，使目标【风蚀效应】层数上限增加3层，
  //   持续10秒。该效果无法叠加」——30 秒里没打中过的时段不该有 +3。
  // ★ v375 B5：卡提希娅 C6 第二条 ——「施放变奏技能·此剑，为潮水的过去/此剑，为自由的未来、共鸣解放·听骑士从心祈愿、
  //   共鸣解放·看潮怒风哮之刃后，30 秒内，队伍中的角色对【风蚀效应】层数到达上限的目标再次附加【风蚀效应】时，
  //   立即结算一次【风蚀效应】」
  //   引擎口径（v375 新增，通用）：`zone:"effectSettle"` + `effect` = 附加前已在上限 → 立刻按当前层数结算一次、不移除层数。
  //   ★ 触发点缺「听骑士从心祈愿」（无伤害条），其余 3 个技能都在 → 用 skills 三个 code 触发。
  { id:"kty_c6_fsSettle", chr:"卡提希娅", chain:6, skills:["变01","变11","r1"], dur:30, zone:"effectSettle",
    effect:"风蚀效应", team:true, name:"卡提希娅6链·满层风蚀再附加→立即结算一次(30s)", who:"卡提希娅" },
  { id:"mu_9", chr:"嘉贝莉娜", chain:3, dur:999, zone:"multType", value:1.3, skillTypes:["共鸣解放"], name:"嘉贝莉娜3链·共鸣解放倍率+130%", who:"嘉贝莉娜" },
  { id:"mu_10", chr:"嘉贝莉娜", chain:5, dur:999, zone:"mult", value:1.5, onlySkills:["e01","e11","e21"], name:"嘉贝莉娜5链·倍率+150%(s26)", who:"嘉贝莉娜" },
  { id:"mu_11", chr:"嘉贝莉娜", chain:6, dur:999, zone:"mult", value:0.6, onlySkills:["a21","a22","a23","a24","a25","z11","z12","z13","空11","空12","s11"], name:"嘉贝莉娜6链·倍率+60%(s23)", who:"嘉贝莉娜" },
  { id:"mu_12", chr:"弗洛洛", chain:1, dur:999, zone:"mult", value:0.8, onlySkills:["a21"], name:"弗洛洛1链·倍率+80%(s11)", who:"弗洛洛" },
  { id:"mu_13", chr:"弗洛洛", chain:1, dur:999, zone:"mult", value:0.8, onlySkills:["e11"], name:"弗洛洛1链·倍率+80%(s12)", who:"弗洛洛" },
  { id:"mu_14", chr:"弗洛洛", chain:2, dur:999, zone:"mult", value:0.75, onlySkills:["a11"], name:"弗洛洛2链·倍率+75%(s6)", who:"弗洛洛" },
  { id:"mu_26", chr:"弗洛洛", chain:6, dur:999, zone:"mult", value:0.24, onlySkills:["a33","a34","a35"], name:"弗洛洛6链·强化攻击赫卡忒倍率+24%(s15,s16,s17)", who:"弗洛洛" },
  { id:"mu_15", chr:"露帕", chain:4, dur:999, zone:"mult", value:1.25, onlySkills:["e22"], name:"露帕4链·倍率+125%(s19)", who:"露帕" },
  { id:"kty_c3_r1", chr:"卡提希娅", chain:3, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:1.00, name:"卡提希娅3链·看潮怒风哮之刃倍率+100%", who:"卡提希娅" },
  { id:"kty_c2_ground", chr:"卡提希娅", chain:2, skill:"任意", onlySkills:["a01","a02","a03","a04","a15","z01","z11","z21","s01","s11","变01","变11"], dur:999, zone:"mult", value:0.50, name:"卡提希娅2链·普攻/重击/闪避/变奏倍率+50%", who:"卡提希娅" },
  { id:"kty_c2_air", chr:"卡提希娅", chain:2, skill:"任意", onlySkills:["空01","空11","空12","空13","空21","空22","空23"], dur:999, zone:"mult", value:2.00, name:"卡提希娅2链·空中攻击倍率+200%", who:"卡提希娅" },
  { id:"mu_17", chr:"布兰特", chain:3, dur:999, zone:"mult", value:0.42, onlySkills:["a11"], name:"布兰特3链·倍率+42%(s21)", who:"布兰特" },
  // ★ v383 B8：相里要 5/6 链（原文 1305.json mingzuo C5「群星的止境」「延奏技能【链式】伤害倍率增加222%，
  //   共鸣解放【思维矩阵】伤害倍率提升100%」／C6「坊市的烟火」「强化…获得的幻方，使共鸣技能【万方法则】伤害倍率提升76%」）
  //   → 数值与挂点都对，只把名字从旧的自动提取串（"(s1)/(s14)/(s12)"）改成原文说法，便于核对。
  { id:"mu_18", chr:"相里要", chain:5, dur:999, zone:"mult", value:2.22, onlySkills:["延1"], name:"相里要5链·延奏【链式】倍率+222%", who:"相里要" },
  { id:"mu_19", chr:"相里要", chain:5, dur:999, zone:"mult", value:1.0, onlySkills:["r1"], name:"相里要5链·共鸣解放【思维矩阵】倍率+100%", who:"相里要" },
  { id:"mu_20", chr:"相里要", chain:6, dur:999, zone:"mult", value:0.76, onlySkills:["e21"], name:"相里要6链·共鸣技能【万方法则】倍率+76%", who:"相里要" },
  // ★ v383 B8：相里要 固有【睿知】「施放共鸣技能时，导电伤害加成提升5%，持续8秒，可叠加4层」→ 此前**全库 0 条目**（真缺口）。
  //   4 层 × 5% = 满层 0.20（同项目满层近似口径）；触发按原文「施放共鸣技能」→ 用施放类型（e01/e11/e21/r5 都算）。
  { id:"yl_c3_mult", chr:"吟霖", chain:3, skill:"任意", onlySkills:["e41"], dur:999, zone:"mult", value:0.55, name:"吟霖3链·审判之雷倍率+55%", who:"吟霖" },
  { id:"mu_22", chr:"漂泊者-气动", chain:5, dur:999, zone:"multType", value:0.2, skillTypes:["共鸣解放"], name:"漂泊者-气动5链·共鸣解放倍率+20%", who:"漂泊者-气动" },
  { id:"mu_23", chr:"漂泊者-气动", chain:6, dur:999, zone:"mult", value:0.3, onlySkills:["e21","e22"], name:"漂泊者-气动6链·缥缈无相倍率+30%", who:"漂泊者-气动" },
  { id:"ake_c3_hv", chr:"安可", chain:3, dur:999, zone:"multType", skillTypes:["重击"], value:0.40, name:"安可3链·白咩/黑咩重击倍率+40%", who:"安可" },
  { id:"mu_25", chr:"灯灯", chain:5, dur:999, zone:"mult", value:1.0, onlySkills:["a32"], name:"灯灯5链·倍率+100%(s13)", who:"灯灯" },
  // —— v380 B7：灯灯 两条固有 + C2 + 延奏 按 1504.json 原文补齐（此前全库 0 条）——
  //   固有【寻路】（skill 1002604）：「**红灯模式期间**，灯灯导电伤害加成提升10%」→ 无形态状态可用，
  //     用「红灯族技能」当作用域（红灯普攻 a21/a22/a23、红灯重击 z01、红灯下落 a13、红灯闪避反击 s1、
  //     红灯聚光 a14/a15/a16/z11 —— 聚光模式本身就是红灯模式的加强态，同样属红灯）。
  { id:"dd_t_elem", chr:"灯灯", dur:999, zone:"elem", elemType:"导电", value:0.10,
    skills:["a21","a22","a23","z01","a13","s1","a14","a15","a16","z11"],
    name:"灯灯固有·寻路 红灯模式导电伤害加成+10%(按红灯族技能)", who:"灯灯" },
  //   固有【奔赴】（skill 1002605）：「施放强化·前扑或强化·后撤时，5秒内灯灯攻击力提升10%」→ a41/a51。
  { id:"dd_t_atk", chr:"灯灯", dur:5, zone:"atk", value:0.10, skills:["a41","a51"],
    name:"灯灯固有·奔赴 强化前扑/后撤后攻击+10%(5s)", who:"灯灯" },
  //   C2「呜呜物流已收件」：「强化·前扑和强化·后撤攻击敌人时，无视对方20%的防御」→ a41/a51 上挂 def 20%。
  { id:"dd_c2_def", chr:"灯灯", chain:2, skill:"任意", dur:999, zone:"def", value:0.20, onlySkills:["a41","a51"],
    name:"灯灯2链·强化前扑/后撤 无视20%防御", who:"灯灯" },
  //   延奏【护航】（skill 1002609）：「下一位登场角色**共鸣技能**伤害加深38%，效果持续10秒」→ 加深区按技能类型
  //     （引擎里「按伤害类型加深」走 zone:"skilldeep"，deep 本身不吃 type 过滤，别写成 deep）。
  { id:"dd_out_deep", chr:"灯灯", skill:"延1", dur:10, zone:"skilldeep", type:"共鸣技能", value:0.38, forNext:true, offOnLeave:"afterEnter",
    name:"灯灯延奏·下一位登场角色共鸣技能加深38%(10s)", who:"灯灯" },
  //   C1「包裹正等待揽收」（mingzuo C1）：「施放强化·后撤后3秒内，逐渐回复60点耐力」→ 耐力不进伤害（「无」标注）。
  { id:"st_dd_c1", chr:"灯灯", chain:1, skill:"任意", dur:3, zone:"utility",
    name:"灯灯1链·强化后撤后3秒回60点耐力（无伤害数值）", who:"灯灯" },

  // —— 延奏「下一位登场角色」类（v216：forNext 由 runSimulation 的 nextChrMap 定位）——
  // ★ 2026-12-15 机制修复批：补 `offOnLeave:"afterEnter"` —— 原文 skill[5]「若切换至其他角色则该效果提前结束」。
  { id:"lin_outro_deep", chr:"琳奈", skill:"延1", dur:14, zone:"deep", value:0.15, forNext:true, offOnLeave:"afterEnter", name:"琳奈延奏·下一位登场角色全伤害加深15%(14s)", who:"琳奈" },
  { id:"lin_outro_lib", chr:"琳奈", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣解放", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"琳奈延奏·下一位登场角色共鸣解放伤害加深25%(14s)", who:"琳奈" },
  { id:"lin_r1_dmg", chr:"琳奈", skill:"a61", dur:30, zone:"dmg", value:0.24, name:"琳奈共鸣解放·全队伤害+24%(30s)", who:"琳奈", scope:"team" },
  { id:"lin_var_elem", chr:"琳奈", skill:"变1", dur:9, zone:"elem", elemType:"衍射", value:0.25, name:"琳奈固有·变奏后自身衍射伤害+25%(9s)", who:"琳奈" },
  { id:"lin_a41_harm", chr:"琳奈", skill:"a41", dur:30, zone:"harm", value:40, name:"琳奈视觉冲击·全队谐度破坏增幅+40(30s)", who:"琳奈", scope:"team" },
  { id:"suo_outro_elem", chr:"锁暝", skill:"延1", dur:8, zone:"elem", elemType:"导电", value:0.20, forNext:true, offOnLeave:"afterEnter", name:"锁暝延奏·下一位登场角色导电伤害加深20%(8s)", who:"锁暝" },
  // 锁暝固有【雨浸旧契】：施放变奏技能·闪裂/碎霆/锁妄念·同奏/旋雷破·同奏 → 导电伤害加成+50%，15 秒
  //   （v363 B1 核对时补：此前 BUFFS 里没有这条，正文见 1312.json 的固有技能）
  { id:"suo_gy_elem", chr:"锁暝", skills:["变1","变2","变3","变4"], dur:15,
    zone:"elem", elemType:"导电", value:0.50, forChr:["锁暝"], name:"锁暝固有·雨浸旧契 导电伤害加成+50%(15s)", who:"锁暝" },
  // —— 心 / 锁暝 共鸣链（v220）——
  // ★ v424 批 5-2（A4 · 97 号 §A4）：补 `onlyMode:"同奏"` 门 —— 原文（1311.json mingzuo[0]【授以舟楫渡潮生】·
  //   共鸣模态·**同奏**）：「变奏技能·应世相·诸相同奏、变奏技能·照世相·诸相同奏的伤害倍率提升 15%」。
  //   本条从 v220 起就在位，但**没有模态门** → 电磁模态下打 变3/变6 也会白给 15%（实战里「诸相同奏」只存在于同奏模态，
  //   出数字的地方只有指纹轴与输出轴卡把这两行硬塞进电磁档）。加门后：
  //   心指纹轴电磁档 c1 −5,943.432 / c3 −5,943.431 / c6 −6,492.478（变3 ÷1.15、变6 ÷1.15 两行），c0 与同奏 4 档全 0。
  { id:"xin_c1_same", chr:"心", chain:1, skills:["变3","变6"], onlySkills:["变3","变6"], onlyMode:"同奏", dur:999, zone:"mult", value:0.15, name:"心1链·诸相同奏倍率+15%", who:"心" },
  { id:"xin_c2_heavy", chr:"心", chain:2, skills:["z04","z05","z06","z07"], onlySkills:["z04","z05","z06","z07"], dur:999, zone:"mult", value:0.60, name:"心2链·重击四技能倍率+60%", who:"心" },
  { id:"xin_c3_burst", chr:"心", chain:3, skill:"r01", onlySkills:["r01"], dur:999, zone:"mult", value:0.70, name:"心3链·万阙垂天倍率+70%", who:"心" },
  { id:"xin_c6_vuln", chr:"心", chain:6, skill:"任意", forChr:["心"], dur:999, zone:"vuln", type:"共鸣技能", value:0.40, name:"心6链·目标受心共鸣技能伤害+40%", who:"心" },
  { id:"xin_c6_def", chr:"心", chain:6, skill:"任意", forChr:["心"], onlyTypes:["共鸣技能"], dur:999, zone:"def", value:0.20, name:"心6链·共鸣技能伤害无视20%防御", who:"心" },
  { id:"suo_c1_mult", chr:"锁暝", chain:1, skills:["变1","变2","变3","变4"], onlySkills:["变1","变2","变3","变4"], dur:999, zone:"mult", value:0.60, name:"锁暝1链·变奏四技能倍率+60%", who:"锁暝" },
  { id:"suo_c2_cdm", chr:"锁暝", chain:2, skill:"任意", forChr:["锁暝"], dur:999, zone:"cdm", value:0.40, name:"锁暝2链·暴击伤害+40%", who:"锁暝" },
  { id:"suo_c3_deep", chr:"锁暝", chain:3, skill:"r01", forChr:["锁暝"], dur:25, zone:"skilldeep", type:"普攻", value:0.30, name:"锁暝3链·共鸣解放后普攻加深30%(25s)", who:"锁暝" },
  { id:"suo_c4_atk", chr:"锁暝", chain:4, skill:"任意", forChr:["锁暝"], dur:999, zone:"atk", value:0.20, name:"锁暝4链·攻击+20%", who:"锁暝" },
  { id:"suo_c5_mult", chr:"锁暝", chain:5, skill:"r01", onlySkills:["r01"], dur:999, zone:"mult", value:0.40, name:"锁暝5链·重锁狱瘴倍率+40%", who:"锁暝" },
  { id:"suo_c6_a10", chr:"锁暝", chain:6, skills:["a10","a11"], onlySkills:["a10","a11"], dur:999, zone:"mult", value:0.50, name:"锁暝6链·刻心念倍率+50%", who:"锁暝" },
  // —— v221：长离/吟霖/相里要/秋水/露帕/穗穗/尤诺/炽霞/秧秧/釉瑚 共鸣链 ——
  // ★ v384 B9：C2 触发点按离火来源改（原文只写 心眼·征 / 心眼·冲 / 共鸣解放）
  { id:"cl_c2_crit", chr:"长离", chain:2, skills:["a11","a21","r1"], forChr:["长离"], dur:8, zone:"crit", value:0.25, name:"长离2链·获得离火时暴击+25%(8s)", who:"长离" },
  { id:"cl_c6_def", chr:"长离", chain:6, skill:"任意", forChr:["长离"], dur:999, zone:"def", value:0.40, onlySkills:["e1","a11","a21","z21","r1"], name:"长离6链·赫羽/焚身/离火无视40%防御", who:"长离" },
  // ★ v458 M2d A-04｜原文逐字（1302.json mingzuo[0] C1【矛盾的抉择】）「共鸣技能磁殛咆哮和召雷磁爆**伤害提升**70%。」
  //   类型词「共鸣技能」+ 点名具体技能（e01/e11）⇒ 按「点名具体技能」那一档落 `dmg`+`onlySkills`（同构先例 ch__3_deep_37 长离）。
  { id:"yl_c1_mult", chr:"吟霖", chain:1, skills:["e01","e11"], onlySkills:["e01","e11"], dur:999, zone:"dmg", value:0.70, name:"吟霖1链·磁殛咆哮/召雷磁爆伤害提升70%", who:"吟霖" },
  // ★ v383 B8：相里要 3 链【邃古的遗墟】「施放共鸣解放【思维矩阵】后，获得效果：共鸣技能【应刃】、【基本推衍】、
  //   【一相万殊】或【万方法则】伤害提升63%，持续24秒，该效果最多可触发5次」→ 旧条目 `skill:"任意"`（常驻，没有窗口）
  //   与原文不符（23 号 P2 挂着的欠账）：改成 **r1 触发 + 24 秒窗口**，并把漏掉的【基本推衍】e01 补进 onlySkills。
  //   「最多可触发5次」是否=可叠 5 层 63%（上限 315%）原文没写清 → **列待拍板（Q4）**，当前仍按单层 0.63。
  // ★ v458 M2d A-05｜原文逐字（1305.json mingzuo[2] C3【邃古的遗墟】）「…共鸣技能应刃、共鸣技能基本推衍、共鸣技能一相万殊或共鸣技能万方法则**伤害提升**63%，持续24秒…」
  //   点名具体技能（e01/e11/e21/r5）→ `zone:"dmg"`；触发窗（skill:"r1" + dur:24 + 最多 5 次由旧实现沿用）一字未动。⚠ 她在 AXES 里 ⇒ --vs-archive 必报。
  { id:"xly_c3_mult", chr:"相里要", chain:3, skill:"r1", onlySkills:["e01","e11","e21","r5"], dur:24, zone:"dmg", value:0.63, name:"相里要3链·应刃/基本推衍/一相万殊/万方法则伤害提升63%(思维矩阵后24s)", who:"相里要" },
  // ★ v458 M2d A-06｜原文逐字（1403.json mingzuo[3] C4【终幕的黑花】）「共鸣技能雾化子弹**伤害提升**30%，共鸣回路迷雾潜行状态下秋水受到的伤害降低30%。」
  //   前半＝点名具体技能 → `dmg`；后半＝受到的伤害降低 → 防御区（另一条 ch__*，与本条无关）。
  { id:"qs_c4_mult", chr:"秋水", chain:4, skill:"任意", onlySkills:["e11"], dur:999, zone:"dmg", value:0.30, name:"秋水4链·雾化子弹伤害提升30%", who:"秋水" },
  // ★ v386 B10：秋水 6 链两条按原文重写（1403.json mingzuo C6：「共鸣解放雾里观花的效果会使暴击额外提升8%，
  //   秋水的**重击**穿过【虚实之门】时，伤害额外提升50%」）：
  //   ① `qs_c6_crit` 的 30 秒是旧近似 → 按原文 r1 的【虚实之门】「持续10秒」收成 10 秒窗口；
  //   ② `qs_c6_heavy` 原来挂 `onlySkills:["z01"]` —— 秋水**没有 z01 这条技能**（全库最后一条 audit ⑦ 白名单就是它）。
  //      核原文 + `skillInfo`：「瞄准伤害 / 瞄准完全蓄力伤害」属于**重击**（常态攻击里「重击 进入瞄准状态…蓄力完成后攻击目标」）
  //      → 本批把 `a6`/`a7` 的伤害类型改成「重击」（见 data\角色-技能.js），本条改挂 a6/a7 + r1 触发的 10 秒窗口。
  { id:"qs_c6_crit", chr:"秋水", chain:6, skill:"r1", forChr:["秋水"], dur:10, zone:"crit", value:0.08, name:"秋水6链·雾里观花(虚实之门)暴击+8%(10s)", who:"秋水" },
  { id:"qs_c6_heavy", chr:"秋水", chain:6, skill:"r1", onlySkills:["a6","a7"], dur:10, zone:"dmg", value:0.50, name:"秋水6链·重击(瞄准/完全蓄力)穿过虚实之门伤害+50%(10s)", who:"秋水" },
  { id:"lupa_c3_mult", chr:"露帕", chain:3, skill:"任意", onlySkills:["r21"], dur:999, zone:"mult", value:1.00, name:"露帕3链·你无法逃离！倍率+100%", who:"露帕" },
  { id:"ss_c5_mult", chr:"穗穗", chain:5, skill:"任意", onlySkills:["a11","a12","a13","a14","z1"], dur:999, zone:"mult", value:1.00, name:"穗穗5链·濯雨普攻/重击倍率+100%", who:"穗穗" },
  { id:"ss_c6_cdm", chr:"穗穗", chain:6, skill:"任意", forChr:["穗穗"], onlySkills:["变1","e11"], dur:999, zone:"cdm", value:5.00, name:"穗穗6链·泠泠/醒春潮爆伤+500%", who:"穗穗" },
  { id:"yn_c6_mult", chr:"尤诺", chain:6, skill:"任意", onlySkills:["e4"], dur:999, zone:"multAdd", value:1600, name:"尤诺6链·至臻的完满倍率+1600%", who:"尤诺" },
  { id:"chx_c1_crit", chr:"炽霞", chain:1, skill:"任意", onlySkills:["e21"], dur:999, zone:"crit", value:1.00, name:"炽霞1链·轰轰必定暴击", who:"炽霞" },
  { id:"yy_c1_elem", chr:"秧秧", chain:1, skill:"变1", forChr:["秧秧"], dur:8, zone:"elem", elemType:"气动", value:0.15, name:"秧秧1链·湛蓝礼赞后气动+15%(8s)", who:"秧秧" },
  // ★ v494（M3 剩余 · 纯接线收尾 · **B-32**）：秧秧 固有【怀悯】—— 原文逐字
  //   （`_scripts\_appfeng-cache\1402.json` `skill[7]`，type=固有技能，name=怀悯）：
  //     「施放变奏技能**湛蓝礼赞**后，秧秧的**气动伤害加成提升8%**，效果持续8秒。」
  //   · 落区：「气动伤害加成」⇒ `zone:"elem"` + `elemType:"气动"`（不是 `dmg`、不是 `mult`）；
  //   · 主语「**秧秧的**」⇒ 只给自己（`forChr:["秧秧"]`，与同形先例 `yy_c1_elem` 逐字同形、只差 value/无链门）；
  //   · 触发面 `skill:"变1"`（湛蓝礼赞 = 变奏）；`dur:8` = 原文「持续8秒」；
  //   · **无条件门**（原文没有任何「若/带有/层数」限定）⇒ 官方轴上直接生效（见 v494 报告 §4 的逐行归因）。
  { id:"yy_pass_huaimin", chr:"秧秧", skill:"变1", forChr:["秧秧"], dur:8, zone:"elem", elemType:"气动", value:0.08,
    name:"秧秧固有·怀悯·湛蓝礼赞后气动+8%(8s)", who:"秧秧" },
  // ★ v458 M2d A-07｜原文逐字（1402.json mingzuo[3] C4【若可侧耳倾听】）「空中攻击释羽的**伤害提升**95%。」
  { id:"yy_c4_mult", chr:"秧秧", chain:4, skill:"任意", onlySkills:["空11"], dur:999, zone:"dmg", value:0.95, name:"秧秧4链·释羽伤害提升95%", who:"秧秧" },
  // ★ v458 M2d A-08｜原文逐字（1402.json mingzuo[4] C5【绪风于此响彻】）「共鸣解放朔风旋涌的**伤害提升**85%。」
  { id:"yy_c5_mult", chr:"秧秧", chain:5, skill:"任意", onlySkills:["r1"], dur:999, zone:"dmg", value:0.85, name:"秧秧5链·朔风旋涌伤害提升85%", who:"秧秧" },
  { id:"yh_c5_crit", chr:"釉瑚", chain:5, skill:"变1", forChr:["釉瑚"], dur:14, zone:"crit", value:0.15, name:"釉瑚5链·遂心匣后暴击+15%(14s)", who:"釉瑚" },
  // —— v380 B7：釉瑚固有【珠玑】——原文（1106.json skill 1002405）「施放变奏技能遂心匣时，釉瑚的冷凝伤害加成提升15%，
  //   持续14秒」。此前**全库没有这条**（她的冷凝直伤一直少算 15%）→ 按原文补，触发 = 变1（遂心匣）。
  { id:"yh_t_elem", chr:"釉瑚", skill:"变1", dur:14, zone:"elem", elemType:"冷凝", value:0.15,
    name:"釉瑚固有·珠玑 冷凝+15%(变奏遂心匣后14s)", who:"釉瑚" },
  // ★ v592（112 号 J-118）｜原文逐字（`_appfeng-cache\1106.json` skill[5] 延奏【鉴珍】）「下一位登场角色的协同攻击
  //   伤害加深100%，效果持续28秒。」⇒ 触发 = 釉瑚延奏 延1；受益 = **下一位登场角色**（`forNext:true`，与轻云
  //   `qingyun_atk_*` / `ygyczy_p5_next` 同一原语）；只对**协同攻击**生效（`onlyCoop`，判据 = 数据侧 `sd.coop`，
  //   v582/v589 口径，**不拿 backstage/auto 泛化**）；落**增伤区**（「伤害加深」是增伤侧措辞，不是 mult）；28 秒。
  //   ⚠ 故意**不写** `scope:"onfield"`：协同伤害本身多半是后台派生（折枝墨鹤 `backstage:true`、锁暝雷痕 auto），
  //   原文限制的是「**谁的**协同攻击」（受益面 = 下一位登场角色），不是「这一击是否在场」——写了会把墨鹤整类挡掉。
  //   旧缺口：全库 0 条目 ⇒ 协同维度此前只有 `gtgzzq_p5a` 一个消费方（v582）。
  { id:"yh_yy_coopdeep_next", chr:"釉瑚", skill:"延1", forNext:true, dur:28, zone:"dmg", value:1.00, onlyCoop:true,
    name:"釉瑚延奏·鉴珍 下一位登场角色协同攻击伤害加深100%(28s)", who:"釉瑚" },
  // —— v222：千咲/坎特蕾拉/卡卡罗/布兰特/露帕/忌炎 共鸣链 ——
  // ★ v458 M2d A-09｜原文逐字（1508.json mingzuo[4] C5）「共鸣解放即刻·归无的**伤害加成提升**100%。」
  //   「伤害加成提升」= 增伤侧措辞（术语约定 §3.3 正例「伤害加成 12%」），点名具体技能 r31 → `dmg`。⚠ 她在 AXES 里 ⇒ --vs-archive 必报。
  { id:"qx_c5_mult", chr:"千咲", chain:5, skill:"任意", onlySkills:["r31"], dur:999, zone:"dmg", value:1.00, name:"千咲5链·即刻·归无伤害加成提升100%", who:"千咲" },
  { id:"ktrl_c2_mult", chr:"坎特蕾拉", chain:2, skill:"a41", onlySkills:["a11"], dur:999, zone:"mult", value:2.45, name:"坎特蕾拉2链·惊醒倍率+245%(陷溺后)", who:"坎特蕾拉" },
  { id:"ktrl_c1_mult", chr:"坎特蕾拉", chain:1, skill:"任意", onlySkills:["e01","e11","a31"], dur:999, zone:"mult", value:0.50, name:"坎特蕾拉1链·翩跹/斑驳/感知汲取倍率+50%", who:"坎特蕾拉" },
  { id:"ktrl_c3_mult", chr:"坎特蕾拉", chain:3, skill:"任意", onlySkills:["a41"], dur:999, zone:"mult", value:3.70, name:"坎特蕾拉3链·陷溺倍率+370%", who:"坎特蕾拉" },
  { id:"ktrl_c6_mult", chr:"坎特蕾拉", chain:6, skill:"任意", onlySkills:["a21","a22","a23"], dur:999, zone:"mult", value:0.80, name:"坎特蕾拉6链·蛰幻三段倍率+80%", who:"坎特蕾拉" },
  { id:"ktrl_c6_def", chr:"坎特蕾拉", chain:6, skill:"a41", forChr:["坎特蕾拉"], dur:10, zone:"def", value:0.30, name:"坎特蕾拉6链·陷溺后无视30%防御(10s)", who:"坎特蕾拉" },
  // ★ v458 M2d A-03｜原文逐字（1301.json mingzuo[4] C5【替代协议】）「变奏技能全境通缉及变奏技能「必要的手段」的**伤害提升**50%。」
  //   点名具体技能（变01/变02）→ `zone:"dmg"` + `onlySkills`；原文无「倍率」二字。
  { id:"kkr_c5_mult", chr:"卡卡罗", chain:5, skill:"任意", onlySkills:["变01","变02"], dur:999, zone:"dmg", value:0.50, name:"卡卡罗5链·全境通缉/必要的手段伤害提升50%", who:"卡卡罗" },
  // ★ v379 B6 补丁批：C2 原文「施放空中攻击**和火焰归亡曲**时暴击提升30%」→ 原 onlySkills 只有 空1~空10，
  //   漏了 a11（火焰归亡曲），实测 a11 加不加暴击都一样（47 号 §7 Q6-14）。此处补上 "a11"。
  { id:"blt_c2_crit", chr:"布兰特", chain:2, skill:"任意", forChr:["布兰特"], onlySkills:["a11","空1","空2","空3","空4","空5","空6","空7","空8","空9","空10"], dur:999, zone:"crit", value:0.30, name:"布兰特2链·空中攻击/火焰归亡曲暴击+30%", who:"布兰特" },
  { id:"blt_c6_mult", chr:"布兰特", chain:6, skill:"任意", forChr:["布兰特"], onlySkills:["空1","空2","空3","空4","空5","空6","空7","空8","空9","空10"], dur:999, zone:"mult", value:0.30, name:"布兰特6链·空中攻击倍率+30%", who:"布兰特" },
  { id:"blt_c6_ignite", chr:"布兰特", chain:6, skill:"a11", forChr:["布兰特"], onlySkills:["a11"], dur:999, zone:"mult", value:0.30, name:"布兰特6链·火焰归亡曲再燃(+30%倍率)", who:"布兰特" },
  // ★ v379 B6 补丁批：C1 整条此前**全库 0 条目**（47 号 §7 Q6-13）。
  //   原文（1206.json mingzuo C1）「施放变奏技能为我！后**或**每次空中攻击空翻时，布兰特造成伤害提升20%，
  //   持续5秒，**可叠加3层**。」
  //   · 触发 = 变1（为我！）／空3、空7、空9（三段空翻伤害，原文「空中攻击每次空翻」）
  //   · 「造成伤害提升」= 全伤害区 → zone:"dmg"
  //   · 层数：引擎没有「自己身上的层数」原语（DATA_STATES 也没有层衰减）→ 按**满层近似 0.60**（20%×3），
  //     窗口 5 秒并随每次空翻/变奏刷新。保守替代：把 value 改成 0.20（按 1 层算）或改 needFlag 手动门。
  { id:"lp_c5_skdeep", chr:"露帕", chain:5, skills:["r11","r21"], dur:10, zone:"skilldeep", type:"共鸣解放", value:0.15, name:"露帕5链·变奏后共鸣解放加深+15%(10s)", who:"露帕" },
  { id:"lupa_c1_crit", chr:"露帕", chain:1, skill:"r01", dur:10, zone:"crit", value:0.20, name:"露帕1链·荣光后暴击+20%(10s)", who:"露帕" },
  { id:"lupa_c3_res", chr:"露帕", chain:3, skill:"r01", dur:35, zone:"res", elemType:"热熔", value:-0.15, team:true, name:"露帕3链·荣光期间全队无视15%热熔抗(35s)", who:"露帕" },
  { id:"lupa_c6_def", chr:"露帕", chain:6, skill:"任意", onlySkills:["e22","r01","r21"], dur:999, zone:"def", value:0.30, name:"露帕6链·狼舞极/荣光/你无法逃离忽视30%防御", who:"露帕" },
  // —— v223：夏空/散华/卜灵 共鸣链（额外命中类见引擎）——
  { id:"xk_c4_def", chr:"夏空", chain:4, skill:"任意", forChr:["夏空"], onlySkills:["z21","r01","r11"], dur:999, zone:"def", value:0.45, name:"夏空4链·四拍重奏/共鸣解放无视45%防御", who:"夏空" },
  { id:"sh_c1_crit", chr:"散华", chain:1, skill:"a5", forChr:["散华"], dur:10, zone:"crit", value:0.15, name:"散华1链·第五段普攻后暴击+15%(10s)", who:"散华" },
  { id:"bl_c1_crit", chr:"卜灵", chain:1, skill:"任意", forChr:["卜灵"], onlySkills:["e11"], dur:999, zone:"crit", value:0.20, name:"卜灵1链·飞雷诀·归一暴击+20%", who:"卜灵" },
  // ★ v375 B5：卜灵 延奏技能【役将驱邪】——「附近队伍中所有角色全伤害加深 15%，持续 30 秒」
  //   （原文 1307.json skill[1004309]；同一条里的回血「每秒 18% 攻击、16 秒」不进伤害模型）
  { id:"bl_outro_deep", chr:"卜灵", skill:"延1", dur:30, zone:"deep", value:0.15, team:true,
    name:"卜灵延奏·全队伤害加深15%(30s)", who:"卜灵" },
  // ★ v375 B5：`bl_c6_skl`（"卜灵6链·三才合一期间共鸣技能加成提升至50%(+25%,勾选满足)"）已删 ——
  //   引擎里 blState 的 `_blVal` 已经在三才合一 + 6 链时给 0.50 / 否则 0.25（把加成**提升至**50%，不是再加 25%），
  //   这条 needFlag 手动条目一旦被勾上就是**双算**，属 D10「静态条目与引擎重复」类，按原文删掉
  // ★ v458 M2d A-10｜原文逐字（1302.json mingzuo[4] C5【决意的回响】）「共鸣解放破天雷灭击命中带有共鸣回路缚罪标记、惩罚印记的目标时，**伤害提升**100%。」
  //   点名具体技能 r1 + 条件门（needFlag/cond 一字未动）→ `zone:"dmg"`。
  { id:"yl_c5_mult", chr:"吟霖", chain:5, skill:"任意", onlySkills:["r1"], dur:999, needFlag:true, zone:"dmg", value:1.00, name:"吟霖5链·破天雷灭击伤害提升100%(条件：目标带印记)", cond:{"缚罪标记":{op:">=",v:1}}, condText:"目标带【缚罪标记】或【惩罚印记】", who:"吟霖" },
  { id:"wy_c3_def", chr:"渊武", chain:3, skill:"任意", forChr:["渊武"], onlySkills:["e11"], dur:999, zone:"defMult", value:0.20, name:"渊武3链·雷之楔协同+20%防御", who:"渊武" },
  // —— v316：达妮娅2/莫宁5/散华4 明确倍率 ——
  { id:"da_c2_r01", chr:"da", chain:2, skill:"任意", onlySkills:["r01","r02"], dur:999, zone:"mult", value:0.40, name:"达妮娅2链·放逐·幻灭之形倍率+40%", who:"达妮娅" },
  { id:"da_c3_r31", chr:"da", chain:3, skill:"r31", onlySkills:["r31"], dur:999, zone:"mult", value:0.80, name:"达妮娅3链·帷幕终景·幻灭之形倍率+80%", who:"达妮娅" },
  { id:"mo_c5_jet", chr:"mo", chain:5, skill:"任意", onlySkills:["e21"], dur:999, zone:"mult", value:1.60, name:"莫宁5链·震谐响应·粒子射流倍率+160%", who:"莫宁" },
  // ★ v458 M2d A-11｜原文逐字（1102.json mingzuo[3] C4【剑修五蕴】）「并且5秒内的下次重击爆裂**伤害提升**120%。」
  //   点名具体技能 z11（爆裂）→ `zone:"dmg"`；5 秒窗（skill:"r1" + dur:5）一字未动。
  //   ⚠ **本条在 1,008 张卡上 0 数字差**（轴里 5 秒窗内打不到 z11）⇒ 由 C481 的「同击双跑」判据 + 新造轴 `rotation/散华@c4.z11win`/`@c6.z11win` 补守（D209）。
  { id:"sh_c4_mult", chr:"散华", chain:4, skill:"r1", onlySkills:["z11"], dur:5, zone:"dmg", value:1.20, name:"散华4链·下次重击爆裂伤害提升120%(5s)", who:"散华" },
  { id:"kk_c2_skill", chr:"卡卡罗", chain:2, skills:["变01","变02"], dur:15, zone:"skill", type:"共鸣技能", value:0.30, name:"卡卡罗2链·变奏后共鸣技能伤害+30%(15s)", who:"卡卡罗" },
  { id:"kk_c4_team", chr:"卡卡罗", chain:4, skill:"延1", dur:30, zone:"elem", elemType:"导电", value:0.20, team:true, name:"卡卡罗4链·延奏后全队导电+20%(30s)", who:"卡卡罗" },
  // ★ v386 B10：卡卡罗 C5 原文只有一句「变奏技能全境通缉及变奏技能「必要的手段」的**伤害提升50%**」
  //   → 原来同时挂了 `kkr_c5_mult`（mult+0.5）与 `kk_c5_skill`（skill 类型变奏 +0.5）**两条**，属双算
  //   （audit ④ 报的就是这一组）。按「倍率类统一走 mult」（与吟霖 C5、相里要 C5 同口径）保留 mult 那条，删本条。
  // —— v318：吟霖/卡提希娅3链已在旧条目，避免双算 ——
  // —— v321：条件链（勾选本行「满足」才生效） ——
  { id:"sh_c3_dmg", chr:"散华", chain:3, skill:"任意", dur:999, needFlag:true, zone:"dmg", value:0.35, name:"散华3链·目标<70%生命伤害+35%(条件)", cond:{"目标生命":{op:"<",v:70}}, condText:"目标生命低于 70%", who:"散华" },
  { id:"chx_c3_dmg", chr:"炽霞", chain:3, skill:"任意", dur:999, needFlag:true, zone:"dmg", value:0.40, name:"炽霞3链·目标<50%生命伤害+40%(条件)", cond:{"目标生命":{op:"<",v:50}}, condText:"目标生命低于 50%", who:"炽霞" },
  // ★ dmg-g6-readers（2026-12-12）：C5「固有技能加麻加辣叠加至满层时，攻击额外提升30%」改读**真层数**
  //   （`stack.加麻加辣`，0~30 层、每层攻击 +1%）。原来挂的是 `needFlag:true + cond:{"加麻加辣":{op:">=",v:30}}`
  //   手工条件列 —— 层数接真后手工门与真层数会形成两套入口（同时满足时容易重复表态），故改为
  //   `resGate:{res:"加麻加辣",min:30}`（读值口 = `Mech.stackLive`，衰减已计入；用户 2026-12-12 裁定：
  //   W-27 同批的「单一入口」口径）。条件列术语「加麻加辣」随之标 `_deprecated`（见 DATA_COND_TERMS）。
  { id:"chx_c5_atk", chr:"炽霞", chain:5, skill:"任意", dur:999, zone:"atk", value:0.30, resGate:{res:"加麻加辣",min:30}, name:"炽霞5链·加麻加辣满层攻击+30%(真层数)", who:"炽霞" },
  // —— v322：属性过滤、夏空/凌阳 ——
  // ★ v375 B5：夏空 C1「施放普攻时，夏空的攻击提升 35%，持续 10 秒」——原文是「施放**普攻**」而不是「普攻第 1 段」，
  //   原来写成 skill:"a1"（只有第一段能触发）→ 改成按技能类型触发（引擎 SKILL_TRIG_TYPES 认「普攻」，
  //   并且把 castTypes 也算进触发类型：瞄准攻击 z11 是「按普攻键施放」→ 同样吃）
  { id:"xk_c1_atk", chr:"夏空", chain:1, skill:"普攻", dur:10, zone:"atk", value:0.35, name:"夏空1链·施放普攻后攻击+35%(10s)", who:"夏空" },
  // ★ v375 B5：夏空 延奏技能【和声引风】——「队伍中登场角色周围的目标受到【风蚀效应】的伤害加深 100%，持续 30 秒」
  //   → 效应加深（effectdeep + effect:"风蚀效应"），作用对象是「目标」，所以对全队（team）生效
  { id:"xk_outro_fsdeep", chr:"夏空", skill:"延1", dur:30, zone:"effectdeep", effect:"风蚀效应", value:1.0, team:true,
    name:"夏空延奏·【风蚀效应】伤害加深100%(30s)", who:"夏空" },
  // ★ v375 B5：夏空 普攻第 4 段的【音律独奏】——「夏空或合奏音影进入音律独奏状态时，使附近队伍中所有角色的
  //   气动伤害加成提升 24%，该效果不可叠加」（原文 1407.json skill[1003401]）
  //   ★ 触发点只有 a4：原文「通过共鸣技能生成合奏音影时…**不进入**音律独奏状态」→ 共鸣技能 e1 不该触发。
  //   ★ 持续时间：**用户 2026-11-16 确认 = 常驻**（原话「音律独奏 时长 = 999（常驻）」；44 号 §7-Q1 结案）
  //     → `dur:999` 保持不变，不再当「待核近似项」；测试 C239 冻结这两个字段（skills 只 a4 / dur=999），改了就 FAIL。
  { id:"xk_yinlv_elem", chr:"夏空", skills:["a4"], dur:999, zone:"elem", elemType:"气动", value:0.24, team:true,
    name:"夏空·音律独奏 全队气动+24%(常驻·用户2026-11-16确认，不可叠加)", who:"夏空" },
  // ★ v375 B5：夏空 固有技能【黎那汐塔之风】——「重击·四拍重奏造成的伤害提升 30%」（原文 skill[1003405]）
  { id:"xk_talent_z21", chr:"夏空", onlySkills:["z21"], dur:999, zone:"dmg", value:0.30,
    name:"夏空固有·四拍重奏伤害+30%", who:"夏空" },
  // ★ v375 B5：露帕 延1（搭档啊，与我并肩）——「下一位登场角色热熔伤害加深 20%，普攻伤害加深 25%，持续 14 秒，
  //   若切换至其他角色则该效果提前结束」→ 两条 forNext（热熔走 elemdeep、普攻走 skilldeep）
  { id:"lp_outro_firedeep", chr:"露帕", skill:"延1", dur:14, zone:"elemdeep", elemType:"热熔", value:0.20, forNext:true, offOnLeave:"afterEnter",
    name:"露帕延奏·下一位登场角色热熔加深20%(14s)", who:"露帕" },
  { id:"lp_outro_nadeep", chr:"露帕", skill:"延1", dur:14, zone:"skilldeep", type:"普攻", value:0.25, forNext:true, offOnLeave:"afterEnter",
    name:"露帕延奏·下一位登场角色普攻加深25%(14s)", who:"露帕" },
  // —— v351：功能链状态记录（只做开关/生效/失效，不进伤害乘区）——
  // ★ v382：守岸人 1 链【不语者假想】的三条里，**持续时间 +10 秒**与**「洞悉后不再结束星域」**
  //   已在引擎里真实生效（见 `shouXY.dur` / `chain < 1` 分支），本条目只留「治疗/增益生效范围 +150%」
  //   （范围不进伤害模型）——所以名字从「星域时长/范围」改成「生效范围」。
  { id:"st_shou_c1", chr:"守岸人", chain:1, skill:"任意", dur:25, needFlag:true, zone:"utility", name:"守岸人1链·星域生效范围+150%（时长+10秒与「洞悉不结束星域」已由引擎实算）", who:"守岸人" },
  { id:"st_shou_c3", chr:"守岸人", chain:3, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"守岸人3链·回能（手动）", who:"守岸人" },
  { id:"st_shou_c4", chr:"守岸人", chain:4, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"守岸人4链·治疗（手动）", who:"守岸人" },
  { id:"st_shou_c5", chr:"守岸人", chain:5, skill:"任意", dur:12, needFlag:true, zone:"utility", name:"守岸人5链·牵引（手动）", who:"守岸人" },
  // v380 B7：固有技能 死生流溢（1505.json skill 1002504）——「队伍中有守岸人自身以外的角色受到致死伤害时，
  //   此次伤害不会使该角色倒下并获得守岸人当前 50% 生命值…每 10 分钟 1 次」→ 免死，**不进伤害**（「无」标注）。
  //   同批：固有 自我引力（星域内守岸人共鸣效率 +10%）只影响面板 ER，星域暴击/爆伤已按上限取值（见 49 号 §6 拍板项 P1）；
  //         固有 巧手烹调 是烹饪，非战斗 → 两者都不建条目。
  { id:"st_shou_pass1", chr:"守岸人", skill:"任意", dur:999, zone:"utility", name:"守岸人固有·死生流溢 免死（无伤害数值）", who:"守岸人" },
  // ★ v383 B8：折枝 / 相里要 的「有原文、但数值不进伤害乘区」条目（只做事件/状态登记，不计 KPI）
  //   折枝 固有【点睛】「施放延奏技能后，为下一位登场角色回复15点共鸣能量」→ 回能，不进伤害；
  //   折枝 1 链「回复15点共鸣能量」同上（暴击那半在 zhe_c1_crit）；
  //   相里要 固有【潜心】「共鸣解放【洞见】期间抗打断能力提升」→ 无伤害数值。
  { id:"st_zhe_pass2", chr:"zhe", skill:"任意", dur:999, zone:"utility", name:"折枝固有·点睛 延奏后为下一位回15共鸣能量（无伤害数值）", who:"折枝" },
  { id:"st_zhe_c1", chr:"zhe", chain:1, skill:"e21", dur:1, zone:"utility", name:"折枝1链·极意·神来之笔后回15共鸣能量（无伤害数值）", who:"折枝" },
  { id:"st_xly_pass2", chr:"相里要", skill:"任意", dur:999, zone:"utility", name:"相里要固有·潜心 洞见期间抗打断（无伤害数值）", who:"相里要" },
  { id:"st_bl_c2", chr:"卜灵", chain:2, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"卜灵2链·回能（手动）", who:"卜灵" },
  { id:"st_bl_c3", chr:"卜灵", chain:3, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"卜灵3链·治疗（手动）", who:"卜灵" },
  { id:"st_bl_c4", chr:"卜灵", chain:4, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"卜灵4链·治疗加成（手动）", who:"卜灵" },
  // ★ v375 B5：`st_bl_c5`（"卜灵5链·6层电磁（手动）"）已删 —— 电磁来源按原文接进引擎
  //   （五雷荡煞阵生成时立即 6 层，见 1307.json mingzuo C5），不再需要手动勾选；留着会与自动口径**双算**
  // ============================================================
  // v386 B10（桃祈 / 渊武）——防御倍率二人组
  //   ① 突破防御 +15.2%：v386 曾补成常驻增益 `tq_bp_def`/`wy_bp_def`，**v390 B12 已删** ——
  //      六项突破改由引擎 `brkOf()` 统一读 `CHAR_DB.bDef`（单一口径，避免逐角色硬编码与双算）。
  //   ② 去手动门：护盾量/护盾时长/回血/攻速/回能这些**不进伤害**的，改成普通 utility（原文无伤害数值），
  //      不再需要勾「满足」；真正给防御的（桃祈 C4 +50%、渊武 C6 +32%）改成 `zone:"defPct"` 的窗口。
  // ============================================================
  { id:"tq_c4_def", chr:"桃祈", chain:4, skill:"a11", forChr:["桃祈"], dur:5, zone:"defPct", value:0.50, name:"桃祈4链·后发制人后防御+50%(5s)", who:"桃祈" },
  { id:"wy_c6_def", chr:"渊武", chain:6, skill:"e01", dur:12, zone:"defPct", value:0.32, team:1, name:"渊武6链·雷之楔范围内全队防御+32%(12s)", who:"渊武" },
  { id:"wy_pass_jd", chr:"渊武", skill:"任意", onlySkills:["e21"], dur:999, zone:"mult", value:0.40, name:"渊武固有·决电 掀雷倍率+40%", who:"渊武" },
  //   ★ v486（112 号 J-4 落地 · 护盾供体）：`st_tq_c1` 的 `state:"shield"` **已摘掉**。
  //     原文（1601.json mingzuo[0]）「共鸣回路<攻防转换>获得的护盾量提升40%」—— 这是**盾量**（量侧，全库 0 读者），
  //     并**不是**一个护盾事件。旧写法 `skill:"任意" + dur:999 + state:"shield"` 等于「桃祈 1 链起永久有盾」⇒
  //     把 6 链的 `tq_c6_na/hv`（requires:"shield"）从「磐岩护壁持续期间」放大成「永久生效」（虚高）。
  //     真供体查清了 = **e1【固若金汤】生成的【磐岩护壁】**（原文：「当队伍中登场角色受到攻击时，消耗1个【磐岩护壁】」，
  //     C3 把它的持续时间延长至 30 秒）⇒ 由下面 `st_tq_c3`（`skill:"e1" dur:30 chain:3`）承担；
  //     C6 要 6 链 ⇒ 必然已解锁 C3 ⇒ 6 链那档的窗口有原文依据（30 秒）。
  //     0~2 链的**基础时长**原文未给（112 号 D-3 / J-7，Wu 判「做手填入口」；它今天是 0 读者 ——
  //     磐岩护壁驱动的另一条【护心】防御+15% 尚未接线 ⇒ 无数字后果）。
  { id:"st_tq_c1", chr:"桃祈", chain:1, skill:"任意", dur:999, zone:"utility", name:"桃祈1链·攻防转换护盾量+40%（量侧无读者；v486 起不再冒充护盾窗口）", who:"桃祈" },
  { id:"st_tq_c3", chr:"桃祈", chain:3, skill:"e1", dur:30, state:"shield", zone:"utility", name:"桃祈3链·磐岩护壁持续时间30秒（无伤害数值）", who:"桃祈" },
  { id:"st_tq_c4", chr:"桃祈", chain:4, skill:"a11", dur:5, zone:"utility", name:"桃祈4链·后发制人回25%生命（防御+50%已由 tq_c4_def 实算）", who:"桃祈" },
  { id:"st_yw_c1", chr:"渊武", chain:1, skill:"任意", dur:10, zone:"utility", name:"渊武1链·雷厉风行期间普攻/重击攻速+20%（无伤害数值）", who:"渊武" },
  { id:"st_yw_c2", chr:"渊武", chain:2, skill:"变1", dur:1, zone:"utility", name:"渊武2链·轰雷后回15共鸣能量（无伤害数值）", who:"渊武" },
  { id:"st_yw_c4", chr:"渊武", chain:4, skill:"r1", dur:10, state:"shield", zone:"utility", name:"渊武4链·寂土重明给200%防御护盾(10s)（无伤害数值）", who:"渊武" },
  { id:"st_yw_c6", chr:"渊武", chain:6, skill:"e01", dur:12, zone:"utility", name:"渊武6链·防御+32%已由 wy_c6_def 实算（本条仅记录原文）", who:"渊武" },
  // ============================================================
  // v386 B10（白芷）——治疗字段 + 突破生命 12% 接线
  //   ① 突破生命 +12%：v386 曾补成 `bz_bp_life` 常驻增益，**v390 B12 已删** —— 六项突破改由引擎
  //      `brkOf()` 统一读 `CHAR_DB.bLife`（单一口径，避免逐角色硬编码与双算）。
  //   ② C3 原文「施放变奏技能覆雪流盈时，白芷的**生命上限提升12%**，持续10秒」——原来只是 utility 手动门，
  //      现在按原文做成 10 秒窗口的 hpPct（会进 e1/r1 的生命基准）。
  //   ③ C1/C5 是纯回能/免死（原文无伤害数值）→ 去掉 needFlag，保留 utility 记录。
  //   ④ C2 的「4 点【念意】」条件依赖资源层数（念意 上限4/普攻命中+1），本轮未建模 → 保留手动门（已登记报告）。
  // ============================================================
  { id:"bz_c3_life", chr:"白芷", chain:3, skill:"变1", forChr:["白芷"], dur:10, zone:"hpPct", value:0.12, name:"白芷3链·覆雪流盈后生命上限+12%(10s)", who:"白芷" },
  { id:"st_bz_c1", chr:"白芷", chain:1, skill:"e1", dur:1, zone:"utility", name:"白芷1链·每消耗1点念意回2.5共鸣能量（无伤害数值）", who:"白芷" },
  { id:"st_bz_c3", chr:"白芷", chain:3, skill:"变1", dur:10, zone:"utility", name:"白芷3链·生命上限+12%已由 bz_c3_life 实算（本条仅记录原文）", who:"白芷" },
  { id:"st_bz_c5", chr:"白芷", chain:5, skill:"任意", dur:999, zone:"utility", name:"白芷5链·队友失去意识时立刻救回（10 分钟一次，无伤害数值）", who:"白芷" },
  // ★ v386 B10：白芷 C4 原文（1103.json mingzuo C4）「施放共鸣解放刹那合弥时，频隙回响获得强化：
  //   ·增加2段（引擎 expandAuto 已按 chain>=4 做，4→6 段）·治疗倍率提升20%（数据 r1.healChain，配 C283 守）
  //   ·额外造成白芷 1.20% 生命值上限的冷凝伤害」→ 第三条用 multAdd 表示（r1 是 scale:"life"，
  //   倍率单位就是「生命上限的百分比」，加 1.2 即每段多 1.2% 生命）。
  { id:"bz_c4_multadd", chr:"白芷", chain:4, dur:999, zone:"multAdd", value:1.2, onlySkills:["r1"], name:"白芷4链·频隙回响额外造成1.2%生命冷凝伤害(每段)", who:"白芷" },
  // v380 B7 核过：釉瑚 C2 与「诗中物组合」**引擎里已经真算**（`yhState`：凑满 4 个吉兆判 对偶+70%／联珠+175%／合说=联珠，
  //   `chain>=2` 时 ×2 = 「额外生效一次」，只作用于 e11）→ 本条只是手册记录，**不带数值也不双算**（utility 不进乘区）。
  { id:"st_yh_c1", chr:"釉瑚", chain:1, skill:"任意", dur:5, needFlag:true, zone:"utility", name:"釉瑚1链·免伤5s（手动）", who:"釉瑚" },
  { id:"st_yh_c2", chr:"釉瑚", chain:2, skill:"任意", dur:10, needFlag:true, zone:"utility", name:"釉瑚2链·对偶/联珠/合说额外生效一次（引擎 yhState 已动态实现，本条仅记录）", who:"釉瑚" },
  // v380 B7：釉瑚固有【片玉】（1106.json skill 1002404）——「施放共鸣技能奇珍赏时，回复附近队伍中所有角色的生命值，
  //   回复量为共鸣技能匣中问祯治疗量的 30%」→ 纯治疗，不进伤害（「无」标注）。
  { id:"st_yh_pass1", chr:"釉瑚", skill:"任意", dur:999, zone:"utility", name:"釉瑚固有·片玉 奇珍赏治疗30%（无伤害数值）", who:"釉瑚" },
  { id:"st_yh_c4", chr:"釉瑚", chain:4, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"釉瑚4链·冷却（手动）", who:"釉瑚" },
  { id:"st_ktrl_c4", chr:"坎特蕾拉", chain:4, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"坎特蕾拉4链·治疗加成（手动）", who:"坎特蕾拉" },
  // ★ v379 B6 补丁批：C5「共鸣解放弥漫的织梦水母的最大召唤数增加5」**已在引擎落地**
  //   → `expandAuto()` 里按 `chain>=5` 给 a41.auto.times 21 → 26（与折枝 2 链 +6 同一处写法）。
  //   原占位条目 st_ktrl_c5（utility + needFlag，「召唤数（手动）」）删除：它从来不影响任何数字，留着只会误导。
  { id:"st_chx_c2", chr:"炽霞", chain:2, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"炽霞2链·回能（手动）", who:"炽霞" },
  { id:"st_chx_c4", chr:"炽霞", chain:4, skill:"任意", dur:10, needFlag:true, zone:"utility", name:"炽霞4链·热压弹（手动）", who:"炽霞" },
  // ★ v386 B10：散华 C2（净雪明心）原文「重击爆裂耐力-10；施放共鸣技能朔雪永冻时抗打断 5 秒」—— 纯无伤害 → 去门
  { id:"st_sh_c2", chr:"散华", chain:2, skill:"e1", dur:5, zone:"utility", name:"散华2链·朔雪永冻后抗打断5秒/爆裂耐力-10（无伤害数值）", who:"散华" },
  { id:"st_mu_c5", chr:"弗洛洛", chain:5, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"弗洛洛5链·领域停滞/减伤（手动）", who:"弗洛洛" },
  // ============================================================
  // v386 B10：忌炎 / 吟霖 / 卡卡罗 / 凌阳 —— 补漏 + 去手动门
  //   忌炎 C5 前半（延奏克己「伤害倍率增加120%」）**全库一直 0 条目** → 补 `jy_c5_mult`（走 mult，与今汐 C5 同一口径 ×2.2）；
  //   吟霖 C2 / 卡卡罗 C1 / 凌阳 C1+C2 / 安可 C2 / 维里奈 C1~C5 / 鉴心 C1~C3+C5 / 秧秧 C2 / 莫特斐 C2+C4 / 秋水 C1
  //     —— 原文都是回能·回资源·抗打断·冷却·护盾，**不带任何伤害数字** → 去掉 needFlag，改普通 utility 记录；
  //   凌阳 C6（翻山越涧后 3 秒内下一次普攻 +100%）原来也是手动门 → 按原文改成 z14 触发的 3 秒窗口；
  //   鉴心 C4（涤净力场 +80%/14s）与维里奈 C6（星星花绽放 +20%）是**真数值**，此前只有 utility 占位 → 补 mult 条目。
  // ============================================================
  { id:"jy_c5_mult", chr:"忌炎", chain:5, skill:"任意", onlySkills:["延1"], dur:999, zone:"mult", value:1.20, name:"忌炎5链·延奏克己倍率+120%", who:"忌炎" },
  // ★ v458 M2d A-12｜原文逐字（1405.json mingzuo[3] C4【十问之思】）「施放共鸣回路重击·混元气旋时，鉴心共鸣解放涤净力场**伤害提升**80%，持续14秒。」
  //   点名具体技能（涤净力场 = r1/r2）→ `zone:"dmg"`；触发（skill:"z1"）与 14 秒窗一字未动。
  { id:"jx_c4_mult", chr:"鉴心", chain:4, skill:"z1", onlySkills:["r1","r2"], dur:14, zone:"dmg", value:0.80, name:"鉴心4链·混元气旋后涤净力场伤害提升80%(14s)", who:"鉴心" },
  // ★ v458 M2d A-13｜原文逐字（1503.json mingzuo[5] C6【丰收的喜悦】）「重击星星花绽放及空中攻击星星花绽放的**伤害提升**20%，命中目标时触发1次协同攻击…」
  //   点名具体技能（z11/空11~13）→ `zone:"dmg"`；后半「协同攻击等同于共鸣解放光合标记」由 wln_c6_append 承担（与本条无关）。
  { id:"wln_c6_mult", chr:"维里奈", chain:6, skill:"任意", onlySkills:["z11","空11","空12","空13"], dur:999, zone:"dmg", value:0.20, name:"维里奈6链·星星花绽放(重击/空中)伤害提升20%", who:"维里奈" },
  { id:"mtf_outro_hv", chr:"莫特斐", skill:"延1", dur:14, zone:"skilldeep", type:"重击", value:0.38, forNext:true, offOnLeave:"afterEnter", scope:"onfield", name:"莫特斐延奏·怒意移调 下一位重击伤害加深38%(14s)", who:"莫特斐" },
  { id:"st_jy_c1", chr:"忌炎", chain:1, skill:"e1", dur:999, zone:"utility", name:"忌炎1链·枪扫风定次数+1/破阵值消耗-15（无伤害数值）", who:"忌炎" },
  { id:"st_yl_c2", chr:"吟霖", chain:2, skill:"e21", dur:1, zone:"utility", name:"吟霖2链·磁殛爆发命中额外回5审判值+5共鸣能量（无伤害数值）", who:"吟霖" },
  { id:"st_kk_c1", chr:"卡卡罗", chain:1, skill:"e1", dur:1, zone:"utility", name:"卡卡罗1链·灭杀指令命中额外回10共鸣能量(20s ICD)（无伤害数值）", who:"卡卡罗" },
  { id:"st_ly_c1", chr:"凌阳", chain:1, skill:"r1", dur:999, zone:"utility", name:"凌阳1链·狮子奋迅期间抗打断（无伤害数值）", who:"凌阳" },
  { id:"st_ly_c2", chr:"凌阳", chain:2, skill:"变1", dur:1, zone:"utility", name:"凌阳2链·出洞·睡狮蛰醒额外回10共鸣能量(20s ICD)（无伤害数值）", who:"凌阳" },
  { id:"st_ake_c2", chr:"安可", chain:2, skill:"e11", dur:1, zone:"utility", name:"安可2链·咩咩/热情欢迎式额外回10共鸣能量(10s ICD)（无伤害数值）", who:"安可" },
  { id:"st_wln_c1", chr:"维里奈", chain:1, skill:"延1", dur:30, zone:"utility", name:"维里奈1链·延奏后每5秒回生命(30s)（无伤害数值）", who:"维里奈" },
  { id:"st_wln_c2", chr:"维里奈", chain:2, skill:"e1", dur:1, zone:"utility", name:"维里奈2链·扩繁试验额外+1光合能量+10协奏（无伤害数值）", who:"维里奈" },
  { id:"st_wln_c3", chr:"维里奈", chain:3, skill:"r1", dur:999, zone:"utility", name:"维里奈3链·光合标记治疗加成+12%（无伤害数值）", who:"维里奈" },
  { id:"st_wln_c5", chr:"维里奈", chain:5, skill:"任意", dur:999, zone:"utility", name:"维里奈5链·治疗<50%生命角色时治疗加成+20%（无伤害数值）", who:"维里奈" },
  { id:"st_jx_c1", chr:"鉴心", chain:1, skill:"变1", dur:10, zone:"utility", name:"鉴心1链·变奏后普攻获得【气】+100%(10s)（无伤害数值）", who:"鉴心" },
  { id:"st_jx_c2", chr:"鉴心", chain:2, skill:"任意", dur:999, zone:"utility", name:"鉴心2链·静气循行次数+1（无伤害数值）", who:"鉴心" },
  { id:"st_jx_c3", chr:"鉴心", chain:3, skill:"任意", dur:999, zone:"utility", name:"鉴心3链·架势2.5秒后可直接行气反击（无伤害数值）", who:"鉴心" },
  { id:"st_jx_c4", chr:"鉴心", chain:4, skill:"z1", dur:14, zone:"utility", name:"鉴心4链·涤净力场+80%已由 jx_c4_mult 实算（本条仅记录原文）", who:"鉴心" },
  { id:"st_jx_c5", chr:"鉴心", chain:5, skill:"任意", dur:999, zone:"utility", name:"鉴心5链·涤净力场范围+33%（无伤害数值）", who:"鉴心" },
  { id:"st_yy_c2", chr:"秧秧", chain:2, skill:"z01", dur:1, zone:"utility", name:"秧秧2链·重击命中额外回10共鸣能量(20s ICD)（无伤害数值）", who:"秧秧" },
  { id:"st_mtf_c2", chr:"莫特斐", chain:2, skill:"任意", dur:1, zone:"utility", name:"莫特斐2链·声骸技能后额外回10共鸣能量(20s ICD)（无伤害数值）", who:"莫特斐" },
  { id:"st_mtf_c4", chr:"莫特斐", chain:4, skill:"r01", dur:27, zone:"utility", name:"莫特斐4链·浮翼狂想持续时间+7秒（无伤害数值）", who:"莫特斐" },
  { id:"st_qs_c1", chr:"秋水", chain:1, skill:"任意", dur:999, zone:"utility", name:"秋水1链·移位戏法冷却-4秒（无伤害数值）", who:"秋水" },
  // ===== v389 B11：漂泊者四形态的 utility 条目（原文条件明确 → 去掉 needFlag 手动门）=====
  //   漂气 C1「施放空中攻击**抃风儛润**时，获得抗打断提升效果，持续3秒」→ 触发 空11/空12、3 秒
  { id:"st_mca_c1", chr:"漂泊者-气动", chain:1, skills:["空11","空12"], dur:3, zone:"utility", name:"漂气1链·抃风儛润抗打断3秒（进伤害=无）", who:"漂泊者-气动" },
  //   漂气 C2「施放共鸣技能**缥缈无相**时，队伍中登场角色获得持续回复生命效果，每3秒回复漂泊者20%攻击的生命值，持续30秒…」
  //   → 治疗量按**攻击**结算，引擎 heal 字段只支持生命%（见 23 号 §2），故只登记事件不写数值
  { id:"st_mca_c2", chr:"漂泊者-气动", chain:2, skills:["e21","e22"], dur:30, zone:"utility", name:"漂气2链·缥缈无相后登场角色每3秒回20%攻击(30s)（治疗不进伤害）", who:"漂泊者-气动" },
  //   漂湮 C2「施放重击**灭音**进入暗涌状态时，重置共鸣技能的冷却时间」→ 触发 z11（无伤害数值）
  { id:"st_mch_c2", chr:"漂泊者-湮灭", chain:2, skill:"z11", dur:1, zone:"utility", name:"漂湮2链·灭音后重置共鸣技能冷却（无伤害数值）", who:"漂泊者-湮灭" },
  //   漂湮 C3「暗涌状态时，**第5段普攻**命中敌人时，可回复已损失生命值10%」→ 触发 a10
  { id:"st_mch_c3", chr:"漂泊者-湮灭", chain:3, skills:["a10"], dur:1, zone:"utility", name:"漂湮3链·暗涌第5段普攻回血10%已损失（治疗不进伤害）", who:"漂泊者-湮灭" },
  //   漂湮 固有【拢音】「暗涌状态时，**普攻**命中目标时额外回复1点共鸣能量，该效果每秒可触发1次」→ 此前全库 0 条目
  { id:"st_mch_longyin", chr:"漂泊者-湮灭", skills:["a6","a7","a8","a9","a10"], dur:999, zone:"utility", name:"漂湮固有·拢音·暗涌普攻命中+1共鸣能量(1s ICD)（回能不建模）", who:"漂泊者-湮灭" },
  //   漂衍 C3 的 `st_mcs_c3` **已删**（v389 B11）：它与 `ch__3_er_60`（共鸣效率+20%）完全重复，
  //     且 er 不进直伤乘区 → 原来在 audit ⑤ 里一直挂着「同角色同链两条」。原文「漂泊者的共鸣效率提升20%」只有一条。
  //   漂衍 C4「施放共鸣解放**回响奏鸣**时，为队伍中的角色持续回复生命值，每秒回复量相当于自身攻击的20%，持续5秒」→ 触发 r1
  { id:"st_mcs_c4", chr:"漂泊者-衍射", chain:4, skill:"r1", dur:5, zone:"utility", name:"漂衍4链·回响奏鸣后每秒回20%攻击(5s)（治疗不进伤害）", who:"漂泊者-衍射" },
  //   漂电 C1「施放**常态攻击**和共鸣技能**千声翻涌**时，获得抗打断提升效果，持续0.5秒」→ 按原文两支收窄（e01/r1 不吃）
  { id:"st_mce_c1", chr:"漂泊者-导电", chain:1,
    skills:["a01","a02","a03","a04","a05","a11","a12","空01","空02","空03","空11","s1","s2",
            "e21","e22","e23","e24","e25","e26","e27","e28","e29","e210","e211","e212","e213","e214","e215",
            "空12","空13","空14","空15","空16"],
    dur:0.5, zone:"utility", name:"漂电1链·常态攻击/千声翻涌抗打断0.5秒（进伤害=无）", who:"漂泊者-导电" },
  //   漂电 C2 的 `st_mce_c2`（"5层电磁（手动）"）**已删**（v389 B11）：电磁来源改成 r1 的真实 `applyEffect`
  //     （原文 mingzuo C2「共鸣解放**最终战略**造成伤害后给目标附加5层【电磁效应】」）。
  { id:"st_mn_c1", chr:"莫宁", chain:1, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"莫宁1链·标记（手动）", who:"莫宁" },
  { id:"st_mn_c3", chr:"莫宁", chain:3, skill:"任意", dur:1, needFlag:true, zone:"utility", name:"莫宁3链·回能（手动）", who:"莫宁" },
  { id:"st_mn_c4", chr:"莫宁", chain:4, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"莫宁4链·治疗（手动）", who:"莫宁" },
  { id:"st_xin_c5", chr:"心", chain:5, skill:"任意", dur:600, needFlag:true, zone:"utility", name:"心5链·照世相受伤-20%/免死（不进伤害，手动标记）", who:"心" },
  // 秧秧·玄翎1链：伤害部分（【玄翎之影】337.98%）已由 DATA_STATES 的 append 规则接管（v363），
  //   「停滞周围目标 / 免疫打断」不产生伤害 → 不再挂 utility 占位（27 号矩阵该链显示「擎」）
  { id:"st_xy_c5", chr:"秧秧·玄翎", chain:5, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"秧秧·玄翎5链·免死+回50%生命（不进伤害，手动标记）", who:"秧秧·玄翎" },
  { id:"st_ss_c1", chr:"穗穗", chain:1, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"穗穗1链·烟岚攻击提升/重明照影延时（不进伤害，手动标记）", who:"穗穗" },
  { id:"st_ss_c3", chr:"穗穗", chain:3, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"穗穗3链·点翠回协奏/芳菲信（不进伤害，手动标记）", who:"穗穗" },
  { id:"st_ss_c4", chr:"穗穗", chain:4, skill:"任意", dur:20, needFlag:true, zone:"utility", name:"穗穗4链·润物/春生治疗量+50%（不进伤害，手动标记）", who:"穗穗" },

  // —— C851：官方延奏「下一位登场＋切人结束」全角色准入补漏 ——
  { id:"sh_yy_na", chr:"散华", skill:"延1", dur:14, zone:"skilldeep", type:"普攻", value:0.38, forNext:true, offOnLeave:"afterEnter", name:"散华延奏·下一位登场角色普攻伤害加深38%(14s)", who:"散华" },
  { id:"blt_yy_firedeep", chr:"布兰特", skill:"延1", dur:14, zone:"elemdeep", elemType:"热熔", value:0.20, forNext:true, offOnLeave:"afterEnter", name:"布兰特延奏·下一位登场角色热熔伤害加深20%(14s)", who:"布兰特" },
  { id:"blt_yy_skdeep", chr:"布兰特", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣技能", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"布兰特延奏·下一位登场角色共鸣技能伤害加深25%(14s)", who:"布兰特" },
  { id:"yl_yy_elemdeep", chr:"吟霖", skill:"延1", dur:14, zone:"elemdeep", elemType:"导电", value:0.20, forNext:true, offOnLeave:"afterEnter", name:"吟霖延奏·下一位登场角色导电伤害加深20%(14s)", who:"吟霖" },
  { id:"yl_yy_libdeep", chr:"吟霖", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣解放", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"吟霖延奏·下一位登场角色共鸣解放伤害加深25%(14s)", who:"吟霖" },
  { id:"lbk_yy_deep", chr:"丽贝卡", skill:"延1", dur:14, zone:"deep", value:0.15, forNext:true, offOnLeave:"afterEnter", name:"丽贝卡延奏·下一位登场角色全伤害加深15%(14s)", who:"丽贝卡" },
  { id:"qs_yy_elemdeep", chr:"秋水", skill:"延1", dur:14, zone:"elemdeep", elemType:"气动", value:0.23, forNext:true, offOnLeave:"afterEnter", name:"秋水延奏·下一位登场角色气动伤害加深23%(14s)", who:"秋水" },
  { id:"jx_yy_libdeep", chr:"鉴心", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣解放", value:0.38, forNext:true, offOnLeave:"afterEnter", name:"鉴心延奏·下一位登场角色共鸣解放伤害加深38%(14s)", who:"鉴心" },
  { id:"yn_yy_hvdeep", chr:"尤诺", skill:"延1", dur:14, zone:"skilldeep", type:"重击", value:0.50, forNext:true, offOnLeave:"afterEnter", name:"尤诺延奏·下一位登场角色重击伤害加深50%(14s)", who:"尤诺" },
  { id:"lx_yy_na", chr:"露西", skill:"延1", dur:14, zone:"skilldeep", type:"普攻", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"露西延奏·下一名登场角色普攻伤害加深25%(14s)", who:"露西" },
  { id:"tq_yy_skdeep", chr:"桃祈", skill:"延1", dur:14, zone:"skilldeep", type:"共鸣技能", value:0.38, forNext:true, offOnLeave:"afterEnter", name:"桃祈延奏·下一位登场角色共鸣技能伤害加深38%(14s)", who:"桃祈" },
  { id:"dj_yy_elemdeep", chr:"丹瑾", skill:"延1", dur:14, zone:"elemdeep", elemType:"湮灭", value:0.23, forNext:true, offOnLeave:"afterEnter", name:"丹瑾延奏·下一位登场角色湮灭伤害加深23%(14s)", who:"丹瑾" },
  { id:"fll_yy_elemdeep", chr:"弗洛洛", skill:"延1", dur:14, zone:"elemdeep", elemType:"湮灭", value:0.20, forNext:true, offOnLeave:"afterEnter", name:"弗洛洛延奏·下一位登场角色湮灭伤害加深20%(14s)", who:"弗洛洛" },
  { id:"fll_yy_hvdeep", chr:"弗洛洛", skill:"延1", dur:14, zone:"skilldeep", type:"重击", value:0.25, forNext:true, offOnLeave:"afterEnter", name:"弗洛洛延奏·下一位登场角色重击伤害加深25%(14s)", who:"弗洛洛" },

  // ══════════════════════════════════════════════════════════════════════════════
  //  ★ v428 · 未建模机制批 1a（103 号 §9.1「静态条目补漏」）—— **零新原语、纯数据**
  //     特征：原文数值齐全 + 全库此前 0 条目 + 涉及角色都不在预设两队（→ 两条基线必须一位不动）。
  //     原文出处一律 `_scripts\_appfeng-cache\<角色id>.json`，逐字引在每条的注释里。
  //     本批只补「静态条目」这一档；层数/资源/追加命中那几档在 `机制-状态.js` 的 DATA_STATES 里
  //     （仇远两条固有 + 秧秧·玄翎 C6），见同文件的 v428 区块。
  // ══════════════════════════════════════════════════════════════════════════════
  // —— 坎特蕾拉（1607.json）——
  //   固有「毒」skill[7] 逐字：「施放<声骸>技能时，自身的湮灭伤害加成提升6%，持续10秒，可叠加2层。」
  //   ★ 触发 = **施放类型含「声骸」**（她实战里 e11 斑驳幻梦 / a31 感知汲取 / a41 陷溺 三条 castTypes 都含声骸）；
  //     写法用类型词 `skill:"声骸"`（与折枝/相里要的 `skill:"共鸣技能"` 同一套，术语约定 §6.1/§6.3）。
  //   ★ 「可叠加2层」= 层数原语（103 号 G1 / 批 3）才能精确 → 本批按**满层 12%** 记账，
  //     归全局近似项 `stack_max`（98 号 §10.1 的「满层/固定层记账」族），不单独登记。
  //   延奏技能·柔软触手 skill[5] 逐字：「下一位登场角色湮灭伤害加深20%，共鸣技能伤害加深25%，效果持续14秒，
  //   若切换至其他角色则该效果提前结束。」
  //   ★ 「湮灭伤害加深」= **属性加深**（elemdeep + elemType）—— 不能写成通用 `deep`（v361 纪律：属性只写名字里 = 全属性）。
  //   ★ 「切换至其他角色则该效果提前结束」⇒ `offOnLeave:"afterEnter"`：收件人登场前的自动行/空档不删窗，
  //     收件人登场后切到任何其他角色才删；返回不复活。
  { id:"ktrl_yy_deep", chr:"坎特蕾拉", skill:"延1", dur:14, forNext:true, offOnLeave:"afterEnter",
    zone:"elemdeep", elemType:"湮灭", value:0.20,
    name:"坎特蕾拉延奏·下一位登场角色湮灭伤害加深20%(14s，切其他角色提前结束)", who:"坎特蕾拉" },
  { id:"ktrl_yy_skdeep", chr:"坎特蕾拉", skill:"延1", dur:14, forNext:true, offOnLeave:"afterEnter",
    zone:"skilldeep", type:"共鸣技能", value:0.25,
    name:"坎特蕾拉延奏·下一位登场角色共鸣技能伤害加深25%(14s，切其他角色提前结束)", who:"坎特蕾拉" },
  // —— 洛可可（1606.json）——
  //   固有「沉浸式演出」skill[6] 逐字：「施放共鸣技能或重击时，洛可可攻击提升20%，持续12秒。」
  //   ★ 触发口径按**施放类型**（不是伤害类型）：她的「共鸣技能」= e1（高难度设计）、「重击」= z01（常态重击）。
  //     幻想照进现实 z11~z13 与构筑现实 a32 的施放类型是**普攻**、r1 是**共鸣解放** → 不算「施放…重击」
  //     （它们的伤害类型虽是重击，但原文写的是「施放…时」）。★ 这一条与 103 号 §9.1 建议的
  //     `["e1","z11","z12","z13","r1"]` 不同：那个名单混用了两套口径（且漏了 z01），见 104 号 §7 的更正。
  { id:"lok_pass_atk", chr:"lok", skills:["e1","z01"], dur:12, zone:"atk", value:0.20,
    name:"洛可可固有·沉浸式演出·攻击+20%(12s，施放共鸣技能/重击后)", who:"洛可可" },

  // ══════════════════════════════════════════════════════════════════════════════
  //  ★ v483 · **套装线收口**（v464 §2 盘点的最后 3 套：`xjtdzl` / `yyynzw` / `mtyxzd`）
  //    —— 本批只接其中**自身型**的那几段；两处**队伍型**（`team` / `forNext`）按派单硬约束
  //       **停下报经理**（`机制交流\112-机制层完善_待你评判.md` 的 J-43 / J-44），
  //       不在这里落半条写死的近似、也不用 `team:true` 顶替（D246）。
  //  原文出处一律 `data\声骸-套装.js`（由 `_scripts\gen_echo_set.py` 从库街区官方 WIKI 生成，
  //  合鸣 `catalogueId=1219`；**抓取时间未记**，如实登记）。`name` 字段不可信，只用来对照。
  // ══════════════════════════════════════════════════════════════════════════════
  // —— `xjtdzl` 息界同调之律（**只有 p3**，没有 p2 / p5 —— 官方那句就挂在 3 件套下）——
  //   p3 前半逐字（`data\声骸-套装.js:32`）：
  //     「角色**施放声骸技能**时，**自身重击伤害加成提升30%，持续4秒**；」
  //   落区（v458 落区族）：「重击伤害加成」= 增伤区按限定语分桶 ⇒ `zone:"skill"` + `type:"重击"`
  //     （与 `smwgzy_p1b`「重击伤害加成提升35%」同一写法；`case "skill"` 按**伤害类型** `sdTypes` 过滤）。
  //     **不是** `skilldeep`（那是「伤害加深」；原文写的是「加成」，术语约定 §3.3/§3.4）。
  //   触发面 = 原文的类型词「声骸技能」⇒ `skill:"声骸"`（判据仍是 `isActive` 的「伤害类型 ∪ 施放类型」并集，
  //     D233）⇒ 仇远的 z11（伤害类型 重击 / 施放类型含声骸）既是触发者也是受益者，z21 同理。
  //   ★ 通用写法：`chr:"*"` + `wear:true`（v472：归属 = **本次施放者本人穿**）+ id 模板 `{chr}`
  //     ⇒ 任何**本人穿**这套的角色，施放声骸技能后都有 4 秒重击增伤窗；实例 id = `xjtdzl_p3a_<受益者>`、
  //     窗口各自独立（同队两人穿同一套时各开各的，v474 的 `selfSetOwnedBy` 管「自己的窗只能自己吃」）。
  //   ⚠ **p3 后半不接**：「队伍中角色声骸技能伤害加成提升4%，该效果可叠加4层，持续30秒，
  //     同名声骸仅可触发1次该效果…4层时施放声骸技能可刷新持续时间」—— 主语是「**队伍中**角色」
  //     且层数记在「同名声骸」上（要一份去重账本）⇒ 队伍型 + 去重两件事 ⇒ **停下报经理（J-43）**。
  { id:"xjtdzl_p3a_{chr}", chr:"*", wear:true, fromSet:"xjtdzl", skill:"声骸", dur:4, zone:"skill", type:"重击", value:0.30,
    name:"息界同调之律3件套·重击伤害+30%(施放声骸技能后4s)", who:"套装" },
  // —— `yyynzw` 幽夜隐匿之帷 p5 **后半**（队伍型 `forNext`，v485 / 112 号 **J-44**）——
  //   p5 后半逐字（`data\声骸-套装.js:27`）：「**并使下一个登场角色湮灭属性伤害加成提升15%，持续15秒。**」
  //   （前半「延奏离场追加 480% 湮灭」= 通用声明块 `DATA_STATES_GENERIC` 的 `id:"yyynzw_p5"`，v483 已接。）
  //   落区（v458 落区族）：「湮灭属性**伤害加成**」= 增伤区按属性分桶 ⇒ `zone:"elem"` + `elemType:"湮灭"`；
  //     **不是** `mult`（原文没有「倍率」二字）、**不是** `elemdeep`（原文写的是「加成」不是「加深」）。
  //   受益面 = 原文「**下一个登场角色**」⇒ 既有 `forNext:true`（引擎 `tl.triggerBuffs` 用 `ctx.nextChr` 把
  //     `forChr` 定向成下一位；v465 的 `qingyun_atk_*` 是最近用例，全库 19 条在用）。
  //   ★ 为什么必须 `wear:true`（D236 的实证陷阱）：`chr:"*"` + `fromSet` 在 `Engine.Buff.isActive` 里判的是
  //     「**队里有人穿**」，不是「**本次施放者本人穿**」⇒ 队友穿这套、施放者没穿时窗口照样开 = 把 +15%
  //     发给不该拿的人（= 新造伤害，v465 实测同族写法让 plan_jin +1,060 / plan_zanfei +40,826）。
  //     `wear:true` 把**触发面**收成「本次施放者本人穿」，**受益面**仍由 `forNext` 钉成「下一位登场」。
  //     ⇒ `comp/丹瑾~散华/z11/mateWearsMeNot` 那张反向卡守的就是这一半（队里有人穿、施放者没穿 ⇒ 精确 ×1）。
  //   ⚠ `forNext` 条目**不进** `selfSetOnly` 的自身型分支（它带 `forChr`）⇒ 命中遍由 `benefitOf` 的 `forChr`
  //     判受益者，不新造第二套判据（D156/D182）。
  { id:"yyynzw_p5_next", chr:"*", wear:true, fromSet:"yyynzw", skill:"延1", dur:15, zone:"elem", elemType:"湮灭",
    value:0.15, forNext:true,
    name:"幽夜隐匿之帷5件套·下一位登场角色湮灭伤害加成+15%(15s)", who:"套装" },
  // —— `ygyczy` 逆光跃彩之约 p5（队伍型 `forNext` + 受益者面板量 + 换人即结束，v485 / 112 号 **J-34**）——
  //   p5 逐字（`data\声骸-套装.js:28`）：「角色**施放延奏技能后**，下一个**变奏技能登场**的角色**攻击提升15%**，
  //     其**每点谐度破坏增幅**还会使攻击**额外提升0.3%**，**上限15%**，**持续15秒**，
  //     若**切换至其他角色则该效果提前结束**。」
  //   落区：「攻击提升 / 攻击额外提升」= 攻击桶 ⇒ `zone:"atk"`（与 `qingyun_atk_*` 的 22.5% 同一族）。
  //   三件事：
  //     ① 受益面 = 「下一个变奏技能登场的角色」⇒ `forNext:true` + **`requireSkill:"变*"`**（J-47）。
  //        未写 requireSkill 的 forNext 仍是「下一条不同角色轴行」；本条只把**往后第一条不同角色、
  //        技能码匹配 `变*` 的手写轴行**当收件人，窗口从那次变奏登场时刻起算。
  //        因此同一角色先普通上场、后变奏时，普通上场行不得提前吃窗；没有匹配变奏 = 整条不开。
  //     ② 数值 = 15% + **受益者本人**每点【谐度破坏增幅】× 0.3%（上限 15%）：
  //        `hbAdd:{ per:0.003, cap:0.15 }` —— 换算发生在**命中遍**（`Engine.Damage.hit` 的 `zoneValOf`），
  //        主语是**当时吃这条窗的那一位**（`chr`），不是施放者（v466 `erConv` 的双半形状、D156 同源）。
  //        ⚠ 术语铁律：「谐度破坏增幅」= `ECHO_CONFIG[chr].harmBoost`（缺省 10，UI 可编辑）；
  //        **不是**「偏谐值累积效率」（那是 `DataJx` 的轴级输入，v466 J-27 踩过的坑）。
  //        ⇒ 默认 hb=10 时 = 15% + 3% = **18%**；hb ≥ 50 时额外那半封顶 15% ⇒ 最高 30%（且不再随 hb 涨）。
  //     ③ 「切换至其他角色则该效果提前结束」⇒ `offOnLeave:"afterEnter"` + **`{chr}` id 模板**。
  //        收件人变奏登场后，切到任何其他角色都关窗；返回不复活。
  { id:"ygyczy_p5_next_{chr}", chr:"*", wear:true, fromSet:"ygyczy", skill:"延1", dur:15, offOnLeave:"afterEnter",
    zone:"atk", value:0.15, hbAdd:{ per:0.003, cap:0.15 }, forNext:true, requireSkill:"变*",
    name:"逆光跃彩之约5件套·下一变奏登场角色攻击+15%(+谐度破坏增幅×0.3%,上限15%)/15s", who:"套装" },
  // —— `mtyxzd` 冥途夜行之灯（p2 + p5）——
  //   p2 逐字（`data\声骸-套装.js:35`）：「生命提升10%」
  //   ★ 为什么必须落条目：2 件套的通用通道 `echoBonus()` 是「`set.p2.includes(elem)`」（**按属性名**匹配）
  //     —— 本套 `p2` 里**没有属性名**（写的是「生命提升」）⇒ 那条通路结构性走不到
  //     （v464 §1 记的「2 件套通道失效」，10 套同形之一；D232）。
  //   落区：「生命（上限）提升」= `zone:"hpPct"` —— `case "hpPct"` 加进 `hpPct`，它同时进
  //     `panel.life`（表达式 `panel.life` 的面板快照，写于 buff 循环**之后**）与 `scale:"life"` 的基础值算式；
  //     白芷 3 链 `bz_c3_life` 是同类先例（那条用的是 `forChr`，本套用 `fromSet` + `wear`，判据同源）。
  //   ★ p5 不在这里：「角色获得护盾时，自身暴击提升5%，该效果可叠加4层，持续5秒，每0.5秒可触发一次。
  //     叠至满层时，自身造成的热熔伤害提升15%」**早已由引擎侧承担**（`applyShieldSets()`，v356 起；
  //     v464 记的「1 读点」就是它）⇒ 本批**不改 html**、只补一张成对卡把那条通路钉住
  //     （`comp/景燃~布兰特/z02/mtShield` ＋ `mtShieldOff`：布兰特 a11 给队伍护盾 → 景燃满 4 层）。
  { id:"mtyxzd_p2_{chr}", chr:"*", wear:true, fromSet:"mtyxzd", skill:"任意", dur:999, zone:"hpPct", value:0.10,
    name:"冥途夜行之灯2件套·生命上限+10%(2件通道兜底：p2 不含属性名)", who:"套装" },

  // ============================================================
  // ★ v487（M3 剩余 A 类 · 批 3 条，按 v454 §2 的编号）
  // ------------------------------------------------------------
  // ① 千咲 固有【终点在此处】（`_scripts\_appfeng-cache\1508.json` skill[7]）逐字：
  //    「施放变奏技能**鸣响·再临**或共鸣解放**即刻·归无**时，湮灭伤害加成提升20%，治疗加成提升20%，持续12秒。
  //      队伍中拥有虚湮之线的角色击败拥有虚无绞痕的目标时，千咲获得解弦视界，持续3秒。…」
  //    · 落区：「伤害加成」→ **增伤区**（`zone:"elem"`+`elemType:"湮灭"`）；原文**没有「倍率」二字** ⇒ 不是 `mult`
  //      （v458 M2d 判据；同族先例 `chun_t_elem`／`jin_t_elem`／`lbk_gy_atk2`）。
  //    · 主语：原文这一句**没写「队伍中的角色 / 附近队伍中所有角色」** ⇒ 只给千咲自己（D246：`team` 不是风格开关；
  //      v463 的 `wjltzy_p5a`、v470 的 `bllyzy_p5a` 都是原文写了队伍才挂 `team/scope`）。
  //    · 触发：`变1` = 变奏技能·鸣响·再临、`r31` = 共鸣解放·即刻·归无（两个 code 与 `data\角色-技能.js` 的
  //      `type` 逐字对应：变奏／共鸣解放）。
  //    · 「治疗加成提升20%」= 量侧：全库唯一的治疗量区 `healBonus`，读者只有 `healTotal` 展示（v459 §4.2 逐面 0 引用）
  //      ⇒ **不建**（判据第二条「护盾和治疗…会影响到某个 buff 是否触发」讲的是**事件**，不是量；事件侧 v486 已落地）。
  //    · 后半条「击败拥有虚无绞痕的目标 → 解弦视界」不建：全库「击败」0 原语（112 号 J-8 同族，B-43 露西进程破解同因）。
  { id:"qx_pass_elem", chr:"千咲", skills:["变1","r31"], dur:12, zone:"elem", elemType:"湮灭", value:0.20,
    name:"千咲固有·终点在此处 湮灭伤害+20%(鸣响·再临/即刻·归无后12s)", who:"千咲" },

  // ② 桃祈 固有【护心】（`1601.json` skill[6]）逐字：「共鸣技能磐岩护壁持续期间，角色的防御提升15%。」
  //    · 落区：「防御提升」→ `zone:"defPct"`。桃祈 6 条技能全是 `scale:"def"`（a11/e1/a21/a22/a23/r1）⇒ 防御换伤害
  //      的通路**本来就在**（`tq_c4_def` 4 链「后发制人后防御+50%」是同一族的先例）。
  //    · 窗口：「磐岩护壁持续期间」= **有盾期间** ⇒ 用引擎唯一的护盾窗口判据 `requires:"shield"`
  //      （与 C6 `tq_c6_na`／`tq_c6_hv`、景燃 4 链 `jr_c4_elem` **同一判据**，不新造第二套）。
  //    · ★ 口径边界（照实写，不假装完整）：
  //      ① 3 链起窗口由 `st_tq_c3`（`skill:"e1" dur:30 state:"shield"`，v486 查明的真供体）供给 ⇒ 真「磐岩护壁持续期间」；
  //      ② **0~2 链**磐岩护壁的基础时长原文没给（`1601.json` skillInfo 只有御反之隙护盾 18 秒），此时窗口由
  //         `DATA_SHIELD_GRANT.桃祈` 的 a21~a23（御反之隙三段护盾 18 秒）点亮 —— 同一角色给的盾、但不是磐岩护壁
  //         ⇒ 0~2 链属**已知口径差**；112 号 J-7 / J-50 维持待评判（本批不擅定基础时长，不编一个数）。
  //      ③ `requires:"shield"` **不区分是谁的盾**（引擎 `activeStates` 全队共享，89 号 §5-Q3 既有口径；
  //         v486 刚把冒充供体的 `st_tq_c1` 摘掉，本条是**消费者**、不冒充任何供体，D305 不犯）。
  { id:"tq_pass_def", chr:"桃祈", dur:999, requires:"shield", zone:"defPct", value:0.15,
    name:"桃祈固有·护心 防御+15%(磐岩护壁持续期间)", who:"桃祈" },

  // ============================================================
  // ★ v488（M3 剩余 A 类 · v454 §2 **B-20**）：布兰特 固有【迎海投火的决意】
  // ------------------------------------------------------------
  // 原文逐字（`_scripts\_appfeng-cache\1206.json` skill[7]；★ 按 `des` 核，`name` 字段不可信）：
  //    「布兰特**空中攻击**抗打断提升，**热熔伤害加成**提升15%。」
  //  · 读法口径 = **无条件常驻**（112 号 **J-9 已判**：v457 §2 判据链 + 2026-11-23 经理追认）：
  //    判据 = **范围词的位置** —— 项目里「只在某范围成立」的原文一律把范围词写在**伤害短语前**
  //    （同角色三条对照：C5「造成普攻伤害时，普攻伤害加成提升15%」→ `ch__5_skill_33` 用 `type:"普攻"`；
  //     C6「空中攻击的倍率提升30%」→ `blt_c6_mult` 锁 `onlySkills:["空1"…"空10"]`；
  //     椿固有【侵占】→ `chun_t_skill`）。本句的「空中攻击」只修饰**抗打断**那半句的主语，
  //    伤害半句是裸的「热熔伤害加成提升15%」⇒ 与无条件属性增伤同构
  //    （先例 `chun_t_elem` 湮灭+15% 常驻、`dd_t_elem` 红灯导电+10% 常驻、`fei_echo_elem` 衍射+10% 常驻）。
  //    ⇒ `dur:999` + `skill:"任意"`，**不锁** `onlySkills`（那是另一条读法；v457 §2.3 记「查不到任何『只在空中』的依据」）。
  //  · 落区：「热熔伤害加成」→ **属性增伤区** `zone:"elem"` + `elemType:"热熔"`；
  //    原文**没有「倍率」二字** ⇒ 不是 `mult`（v457 §1 / v458 M2d 落区判据）。
  //  · 主语：两句的主语都是布兰特本人 ⇒ **不挂 `team`/`scope`/`forChr`**（D246：`team` 不是风格开关；
  //    同族对照 = 原文写「队伍中角色」才挂，见 `bllyzy_p5a`（v470）、`wjltzy_p5a`（v463））。
  //  · 抗打断那半句：量侧 0 伤害读者（`zone:"utility"` 只进账本、不进任何乘区）⇒ **不建**，
  //    为免给布兰特每一行都塞一个账本 id（会让 20 余张卡的 `buffIds` 无谓漂移），只登记 98 号。
  { id:"blt_pass_melt", chr:"布兰特", skill:"任意", dur:999, zone:"elem", elemType:"热熔", value:0.15,
    name:"布兰特固有·迎海投火的决意 热熔伤害+15%(常驻)", who:"布兰特" },

  // ★ B0（2026-12-11 · W-23）：布兰特【戏中人生】/「我」的人生 —— 共鸣效率 → **固定攻击**（`zone:"fixAtk"`）
  // ------------------------------------------------------------
  //  原文（`_scripts\_appfeng-cache\1206.json` skill[2] 共鸣回路「海中戏剧」，逐字）：
  //    「【戏中人生】布兰特基于共鸣效率获得额外攻击：当自身共鸣效率大于150%时，每超过1%的共鸣效率
  //      计算为 **12 点**攻击提升，上限为 **1560**。」
  //    skill[3] 共鸣解放 · 燃焰段：「【燃焰】…共鸣回路【戏中人生】替换为「我」的人生。」
  //    「『我』的人生：…每超过1%的共鸣效率计算为 **20 点**攻击提升，上限为 **2600**。」
  //  为什么用 `erConv`：引擎唯一「按面板共鸣效率换算」的入口就是 `erConvValue`（`{base,per,gain,cap}`）——
  //    value = min(cap, (ER% − base)/per × gain) / 100。取 `per:1`、`gain:1200` ⇒ (ER−150)×1200/100 = (ER−150)×12
  //    = 原文的「12 点攻击/1%」，`cap:156000` ⇒ 除以 100 后正好 1560。燃焰版同法（2000 / 260000 ⇒ 20/%、2600）。
  //  `erConvOwner:"布兰特"`：换算主体恒为布兰特本人（原文主语「布兰特基于共鸣效率」/「自身共鸣效率」）。
  //  两条互斥由 `resGate` 判：`DATA_STATES.布兰特.stack.燃焰`（r1 施放 → 12 秒）在场时用 2600 那条，
  //  否则用 1560 那条 —— 原文是「**替换**」而不是叠加。
  //  ★★ `dur: 0`（不是 999）—— **B0-b 复核抓到的真缺陷**：`TL.preloadBuffs` 会把 `dur>=999 && !skills` 的静态条目
  //     在 t=0 **无条件**预加载进 buffMap（**不查 `resGate`**，见 html `preloadBuffs` 与 112 号 threshold-resource-buffs
  //     的同一处坑），而 `nowActive`/命中遍**不复查** resGate ⇒ 开窗后它一直是「生效」。
  //     实测（探针 `.jxai\tmp\b0b\probe4.mjs`，改前）：燃焰臂里 `blt_xzrs_atk` 仍带着 t=1 开出的 324.48 固定攻击
  //     ⇒ 与 2600 那条**叠算**（1550.906 → 摘掉 xzrs 后 1339.465，Δ211.44 = +13.6% 虚高）。
  //     改 `dur:0` + `skill:"任意"` = 每个事件现开现关（等价「施放者此刻在不在燃焰里」），与 `kl_pass_mult`
  //     /`lbk_xhzx_*` 同一写法（resGate 类条目一律 dur 0 + 触发名单，不许走预加载）。
  { id:"blt_xzrs_atk", chr:"布兰特", skill:"任意", dur:0, zone:"fixAtk",
    erConv:{ base:150, per:1, gain:1200, cap:156000 }, erConvOwner:"布兰特",
    resGate:{ res:"燃焰", max:0 },
    name:"布兰特·戏中人生：共鸣效率>150% 每1%→固定攻击12(上限1560)", who:"布兰特" },
  { id:"blt_wdrs_atk", chr:"布兰特", skill:"任意", dur:0, zone:"fixAtk",
    erConv:{ base:150, per:1, gain:2000, cap:260000 }, erConvOwner:"布兰特",
    resGate:{ res:"燃焰", min:1 },
    name:"布兰特·「我」的人生(燃焰)：共鸣效率>150% 每1%→固定攻击20(上限2600)", who:"布兰特" },

  // ============================================================
  // ★ v492（M3 剩余 · 纯接线批，v491 §6 清单 B-36/B-10/B-17/B-02/B-37 五条）
  //   五条全是**固有技能**、原文都给全了「数值 + 时长 + 触发技能」，无口径题 ⇒ 一律纯静态条目、不碰 html。
  //   落区判据统一沿用 v458 M2d：原文写「伤害加成/伤害提升」且**没有「倍率」二字** ⇒ 增伤区，不是 `mult`；
  //   主语判据统一沿用 D246：原文写「队伍中的角色/附近队伍」才挂 `team`，写「某人的…」= 自身型。
  // ------------------------------------------------------------
  // ① B-36 维里奈 固有【自然的献礼】（`_scripts\_appfeng-cache\1503.json` skill[7] 逐字）：
  //    「施放重击**星星花绽放**、空中攻击**星星花绽放**、共鸣解放**草木生长**或延奏技能**盛放**时，
  //      **队伍中的角色攻击提升20%**，持续**20**秒。」
  //    · 触发面 = 原文点名的四处：`z11`（重击·星星花绽放）／`空11~空13`（空中攻击·星星花绽放，原文「空中攻击」= 整套三段，
  //      每段都是「施放该技能」⇒ 三段都写进白名单）／`r1`（共鸣解放·草木生长）／`延1`（延奏·盛放）。
  //      四个名字与 `data\角色-技能.js` 的 `sname` 逐个对上，不写 `skill:"任意"`。
  //    · 主语「**队伍中的角色**」⇒ `team:true`（同族先例 `ch__4_atk_40` 吟霖 C4「全队攻击+20%」、`ch__6_atk_83` 丹瑾 C6）。
  //    · 落区「攻击提升」⇒ `zone:"atk"`；`dur:20` 原文给的数。
  { id:"wln_pass_atk", chr:"维里奈", skills:["z11","空11","空12","空13","r1","延1"], dur:20, zone:"atk", value:0.20, team:true,
    name:"维里奈固有·自然的献礼 全队攻击+20%(重击/空中攻击星星花绽放·草木生长·盛放后20s)", who:"维里奈" },

  // ② B-10 吟霖 固有【浸渍痛楚】（`1302.json` skill[6] 逐字）：
  //    「使用共鸣技能**磁殛咆哮**后，**暴击提升15%**，持续**5**秒。」
  //    · 落区「暴击提升」⇒ `zone:"crit"`（先例 `dj_c4_crit` 丹瑾 C4 暴击+15%、`mch_c6_crit`）。
  //    · 触发面 = `e01`（共鸣技能·磁殛咆哮，`sname` 逐字对上）。
  //    · 主语是吟霖自己（原文没有「队伍」）⇒ **不挂 `team`/`scope`**（D246）。
  //    · ★ 口径（照实写，别当没这回事）：静态条目的窗从**施放那一刻**开（`TL.triggerBuffs` 的 `_winS = ev.t`），
  //      而原文写的是「使用…**后**」⇒ `e01` **自身那一击**也吃到了这 15% 暴击。与 v491 的 `lx_sfx_elem` 同族
  //      （那一处原文写「并受到祝福」、也按自含接的）。差额已量化并登记 **J-58**（要改成「施放后起算」得搬规则 + `phase:"after"`）。
  { id:"yl_pass_crit", chr:"吟霖", skill:"e01", dur:5, zone:"crit", value:0.15,
    name:"吟霖固有·浸渍痛楚 暴击+15%(磁殛咆哮后5s)", who:"吟霖" },

  // ③ B-17 安可 固有【咩咩加油歌】（`1203.json` skill[7] 逐字）：
  //    「施放共鸣技能**热力羊咩**或共鸣技能**黑咩·狂热**时，**安可的热熔伤害加成提升10%**，效果持续**10**秒。」
  //    · 触发面 = `e01`（热力羊咩）／`e21`（共鸣技能·黑咩·狂热，`sname` 逐字对上）——原文只这两个，
  //      不含 `r11`（共鸣解放·黑咩暴走之炎）也不含 `e11`（热情欢迎式）。
  //    · 落区「热熔伤害加成」⇒ `zone:"elem"` + `elemType:"热熔"`；主语「安可的…」= 自身型 ⇒ 不挂 `team`。
  { id:"ake_pass_melt", chr:"安可", skills:["e01","e21"], dur:10, zone:"elem", elemType:"热熔", value:0.10,
    name:"安可固有·咩咩加油歌 热熔伤害+10%(热力羊咩/黑咩·狂热后10s)", who:"安可" },

  // ④ B-02 丹瑾 固有【盈溢】（`1602.json` skill[7] 逐字）：
  //    「施放共鸣技能**烬灭**后，**丹瑾的重击伤害提升30%**，效果持续**5**秒。」
  //    · 触发面 = `e21`/`e22`/`e23`（共鸣技能·烬灭三段，与 `data\角色-技能.js` 的 `sname:"烬灭"` 三段逐字对上）。
  //    · 落区「重击伤害提升」= **技能增伤区 + 类型限定** ⇒ `zone:"skill"` + `type:"重击"`
  //      （先例 `ch__5_skill_33` 布兰特 C5「普攻伤害加成」同形）；原文无「倍率」⇒ 不是 `multType`。
  //    · 自己那一击的边界在这里**天然不存在**：烬灭是共鸣技能、本条只给重击 ⇒ 无论自含与否数字同一份。
  { id:"dj_pass_hv", chr:"丹瑾", skills:["e21","e22","e23"], dur:5, zone:"skill", type:"重击", value:0.30,
    name:"丹瑾固有·盈溢 重击伤害+30%(烬灭后5s)", who:"丹瑾" },

  // ⑤ B-37 莫特斐 固有【密接和应】（`1204.json` skill[6] 逐字）：
  //    「施放共鸣技能**激昂变奏**后**8**秒内，共鸣技能**怒火赋格**的伤害提升**25%**。」
  //    · 触发面 = `e01`（共鸣技能·激昂变奏，`1204.json` skill[1] 的 `name`）；受益面 = 原文**点名的一个技能**
  //      `e11`（共鸣技能·怒火赋格，`1204.json` skill[2] 的 `name`「怒火赋格」= 共鸣回路，在 `data` 里是 `e11`）
  //      ⇒ `skill:"e01"`（触发）+ `onlySkills:["e11"]`（受益），与 `xly_c3_mult`（相里要 C3：r1 触发、onlySkills 另一组）同形。
  //    · 落区「伤害提升」点名具体技能 ⇒ `zone:"dmg"` + `onlySkills`（v458 M2d 那一型）；无「倍率」⇒ 不是 `mult`。
  { id:"mtf_pass_dmg", chr:"莫特斐", skill:"e01", onlySkills:["e11"], dur:8, zone:"dmg", value:0.25,
    name:"莫特斐固有·密接和应 怒火赋格伤害+25%(激昂变奏后8s)", who:"莫特斐" },

  // ============================================================
  // ★ v493（M3 剩余 · 纯接线批第 2 批，v492 §10「未做交接」清单 B-23/B-06/B-03/B-11/B-22/B-01 六条）
  //   六条全部 = `skill[]` 里 `type:"固有技能"` 那一条，原文逐字见各条上方注释；
  //   落区判据沿用 v458 M2d / 112 号 J-5 已判口径：「伤害加成/伤害提升/暴击伤害提升」⇒ 增伤区（按限定语选
  //   `dmg`/`skill`/`elem`/`cdm`），**无「倍率」二字就不是 `mult`**。七条静态条目、`机制-状态.js` 只多 1 个条件术语。

  // ① B-23 忌炎 固有【蕴风集流】（`1404.json` skill[7] 逐字）：
  //    「攻击命中目标时，忌炎的**暴击伤害**提升12%，持续8秒。」
  //    · 落区「暴击伤害提升」⇒ **`zone:"cdm"`**（爆伤区，走 `critExp = 1 + min(1,crit) × (cdm − 1)` 的 `critDmg` 项）；
  //      不是 `crit`（暴击率）—— 先例 `bx_gy_cdm1`/`lbk_xhzx_cdm`/`ch__5_cdm_1` 同形。
  //    · 触发面「**攻击命中目标**」= 任意一次带伤害的命中 ⇒ `skill:"任意"`；原文「持续8秒」且每次命中都重开窗
  //      ⇒ `dur:8` 由 `TL.triggerBuffs` 的「已存在则 `end = max(end, t+dur)`」自然做成**命中刷新**（不新造原语）。
  //    · 自含那一击：窗口起点 = `ev.t`（`_winS = ev.t`）⇒ 触发它的那一击自己也吃 12%（同族 `lx_sfx_elem` 口径）。
  //    · ★ 实测口径（本批登记）：**这种「任意命中刷新」的条目对 `dur` 结构性不敏感** —— 任何一击都会自己开/续窗，
  //      所以 `dur:8` 与 `dur:999` 在卡网里逐位同值（反向自证只能改 `value`/摘条目，改 `dur` 不会红）。
  { id:"jy_pass_cdm", chr:"忌炎", skill:"任意", dur:8, zone:"cdm", value:0.12,
    name:"忌炎固有·蕴风集流 暴击伤害+12%(命中刷新·8s)", who:"忌炎" },

  // ② B-22 忌炎 固有【垂天平澜】（`1404.json` skill[6] 逐字）：
  //    「施放变奏技能**攻其不备**后，**忌炎的攻击提升10%**，持续15秒。」
  //    · 落区「攻击提升」⇒ `zone:"atk"`（进攻击桶 ⇒ Δatk = 0.10 × 白字攻击，可自算，D187）；原文没写队伍 ⇒ 自身型（D246）。
  //    · 触发面 = `变1`（变奏技能·攻其不备，`1404.json` skill[4] 的 `name` 逐字对上）。
  { id:"jy_pass_atk", chr:"忌炎", skill:"变1", dur:15, zone:"atk", value:0.10,
    name:"忌炎固有·垂天平澜 攻击+10%(攻其不备后15s)", who:"忌炎" },

  // ③ B-06 卡卡罗 固有【喋血觉悟】（`1301.json` skill[6] 逐字）：
  //    「施放重击**「仁慈」**时，卡卡罗的**共鸣解放伤害加成**提升10%，持续15秒。」
  //    · 触发面 = `z11`（重击·「仁慈」，`1301.json` skill[2] 的 `sname:"重击·「仁慈」"` + 那一条 `info[0].name:"「仁慈」伤害"`）。
  //    · 落区「共鸣解放伤害加成」= **技能增伤区 + 类型限定** ⇒ `zone:"skill"` + `type:"共鸣解放"`
  //      （先例 `ch__3_skill_56` 凌阳 C3「共鸣技能 +10%」同形）。**不是 `multType`**（J-5 已判：无「倍率」二字）。
  //    · 受益面 = 卡卡罗身上**伤害类型为共鸣解放**的条目（`z21`「死告」/`变01`幻影蚀刻/`z02`/`s2`），
  //      不含 `z11` 自己（它是重击）⇒ 触发那一击不吃是原文正常结果，不是漏接。
  { id:"kk_pass_skill", chr:"卡卡罗", skill:"z11", dur:15, zone:"skill", type:"共鸣解放", value:0.10,
    name:"卡卡罗固有·喋血觉悟 共鸣解放伤害加成+10%(重击·「仁慈」后15s)", who:"卡卡罗" },

  // ④ B-03 凌阳 固有【狮班免掠，逢场避让】（`1104.json` skill[6] 逐字）：
  //    「变奏技能**出洞·睡狮蛰醒**的伤害提升50%。」
  //    · 落区「伤害提升」**点名一个具体技能** ⇒ `zone:"dmg"` + `onlySkills:["变1"]`（先例 `mtf_pass_dmg`/`xk_talent_z21`）；
  //      无「倍率」⇒ 不是 `mult`（J-5 已判；`mult` 口径会 +4.54%，是 `dmg` 的两倍）。
  //    · **原文没有任何条件与时长** ⇒ 无条件常驻 `dur:999` + `skill:"任意"`（与 `blt_pass_melt` 同一形状）
  //      ⇒ 被 `TL.preloadBuffs` 从 0 秒预加载，`onlySkills` 再把它收窄到 `变1`。
  { id:"ly_pass_dmg", chr:"凌阳", skill:"任意", onlySkills:["变1"], dur:999, zone:"dmg", value:0.50,
    name:"凌阳固有·狮班免掠 变奏技能出洞·睡狮醒伤害+50%(常驻·仅变1)", who:"凌阳" },

  // ⑤ B-11 吟霖 固有【目标专注】（`1302.json` skill[7] 逐字，一句话两个效果）：
  //    「共鸣技能**召雷磁爆**命中带有<缚罪标记>的目标**伤害提升10%**，并且**触发该效果时攻击提升10%，持续4秒**。」
  //    · 触发面 = `e11`（共鸣技能·召雷磁爆，`1302.json` skill[1] 的 `info[1].name:"召雷磁爆伤害"`）。
  //    · 条件门 = **目标带【缚罪标记】/【惩罚印记】** ⇒ `cond:{"缚罪标记":{op:">=",v:1}}` + `needFlag:true`
  //      （术语表里早有这一格；先例 `yl_c5_mult` 吟霖 C5 同一条件、同一 `onlySkills` 形状）。
  //    · 前半「伤害提升10%」= `zone:"dmg"` + `onlySkills:["e11"]`，`dur:0` = **只作用于这一次召雷磁爆自己的命中**
  //      （与 `mo_crit_proto`/`mo_cdm_proto` 的 `dur:0` 同一语义，不编窗口）。
  //    · 后半「触发该效果时攻击提升10%持续4秒」= `zone:"atk"` + `dur:4`（Δatk = 0.10 × 白字，可自算）。
  //    · ★ 条件门默认**关**（轴行条件列不填 ⇒ `Engine.Cond.gate` 返回 null ⇒ `needFlag` 挡住）
  //      ⇒ 官方轴 `rotation/吟霖@c0` 上 **Δ0 属「条件不达」**（不是结构性 0）；门开档由本批成对卡
  //      `rotation/吟霖@c0.ylFocusOn` 证（门关 = `rotation/吟霖@c0.ylFocusOff`，同一批轴行只差条件列）。
  { id:"yl_pass_focus_dmg", chr:"吟霖", skill:"e11", onlySkills:["e11"], dur:0, zone:"dmg", value:0.10,
    needFlag:true, cond:{"缚罪标记":{op:">=",v:1}},
    condText:"共鸣技能召雷磁爆命中带有【缚罪标记】的目标",
    name:"吟霖固有·目标专注 召雷磁爆伤害+10%(目标带缚罪标记·条件)", who:"吟霖" },
  { id:"yl_pass_focus_atk", chr:"吟霖", skill:"e11", dur:4, zone:"atk", value:0.10,
    needFlag:true, cond:{"缚罪标记":{op:">=",v:1}},
    condText:"共鸣技能召雷磁爆命中带有【缚罪标记】的目标",
    name:"吟霖固有·目标专注 攻击+10%(触发后4s·条件)", who:"吟霖" },

  // ⑥ B-01 丹瑾 固有【绯光】（`1602.json` skill[6] 逐字，**只做前半**）：
  //    「以**闪避反击·逐影**触发的共鸣技能**朱蚀**伤害提升20%，且其消耗的生命值和回复的【彤华】翻倍。」
  //    · 前半：落区「伤害提升」点名一个技能 ⇒ `zone:"dmg"` + `onlySkills:["e11","e12"]`（朱蚀两段）。
  //    · 条件 = 「以闪避反击·逐影触发的」那一击 —— 引擎**没有「闪避反击动作触发」事件源**（`s1` 是技能、不是触发器，
  //      `data` 里也没有「本次朱蚀由谁触发」的字段）⇒ 只能走条件列手填：
  //      **新增术语 `闪避反击`**（`机制-状态.js` 的 `DATA_COND_TERMS`，1 = 这一击朱蚀由闪避反击·逐影触发）。
  //      ⇒ 门默认**关**（轴行不填 ⇒ null ⇒ `needFlag` 挡住），官方轴 Δ0 属「条件不达」；
  //      门开档 = 本批成对卡 `rotation/丹瑾@c0.djGzOn`／`.djGzOff`。
  //    · 后半「消耗的生命值和回复的彤华翻倍」= **量侧 0 伤害读者**（库内没有扣血账、彤华只有轴行手填）⇒ 不建，
  //      按 112 号 **J-19 已判**（「做 = 手填值 ×2」）在 98 号登记口径。
  //  ★ parallel/dodge-consumers（2026-12-12）：**条件门从「轴行手填」改成「真 dodgeSuccess」**。
  //    · 改前（v493）：`needFlag:true, cond:{"闪避反击":{op:">=",v:1}}` —— 轴行条件列填 1 才算「逐影那一发」，
  //      因为当时引擎没有「闪避反击动作」这个事件源（`condText` 那句话就是这么来的）。
  //    · 改后：通用 `dodgeSuccess`（技能带「闪避反击」标记 ⇒ 引擎在该技能首个 hit 之前自动 emit 一次）
  //      刷新窗 `DATA_STATES.丹瑾.stack.djDodge`（`max:1`、`dur:"axisVal('djDodgeWin')"`、`decay:"refresh"`；
  //      事件规则 `take all` + `gain 1` = 每次成功闪避都重开窗），本条目用 `resGate` 读它的**活层数**（0/1）。
  //      ⇒ 轴里**真的施放一次闪避反击**就会生效，不需要（也不再理会）条件列手填；
  //      窗长 = 轴级 `djDodgeWin`（原文没给秒数 ⇒ 默认 0 = 不开窗 = 与改前「条件门关」等价）。
  //    · `DATA_COND_TERMS.闪避反击` 随之标 `_deprecated`（0 消费者，保留键只为旧存档条件文本兼容）。
  //    · 成对基准卡 `rotation/丹瑾@c0.djGzOn` / `.djGzOff` 已按新机制重写（见 manifest.relock 留痕）。
  { id:"dj_pass_gz", chr:"丹瑾", skill:"任意", onlySkills:["e11","e12"], dur:999, zone:"dmg", value:0.20,
    resGate:{ res:"djDodge", min:1 },
    condText:"以闪避反击·逐影触发的共鸣技能朱蚀",
    name:"丹瑾固有·绯光 朱蚀伤害+20%(闪避反击·逐影触发·条件)", who:"丹瑾" },

  // —— 莉莉（appfeng 1512 · 3.8 新角色，衍射·佩枪·治疗辅助）——
  // 延奏【熏香绽放】原文（1512.json skill[5]）：「队伍中的角色全伤害加深25%，持续30秒。」
  { id:"lili_outro_deep", chr:"莉莉", skill:"延1", dur:30, zone:"deep", value:0.25, team:true,
    name:"莉莉延奏·熏香绽放 全队全伤害加深25%(30s)", who:"莉莉", scope:"team" },
  // 永绽 / 梦之童话落幕 / 梦之魇影终结 原文：
  // 「莉莉自身共鸣效率大于100%时，每超过1%的共鸣效率使该技能造成伤害的暴击提升0.5%，上限80%，
  //   并使造成的暴击伤害提升1%，上限160%。」→ 命中时按莉莉面板 ER 现算（erConv）。
  { id:"lili_er_crit", chr:"莉莉", skills:["变2","z2","z4"], onlySkills:["变2","z2","z4"], dur:0, zone:"crit", value:0,
    erConv:{ base:100, per:1, gain:0.5, cap:80 },
    name:"莉莉·共鸣效率转暴击(每超1%ER→+0.5%暴击,上限80%)", who:"莉莉" },
  { id:"lili_er_cdm", chr:"莉莉", skills:["变2","z2","z4"], onlySkills:["变2","z2","z4"], dur:0, zone:"cdm", value:0,
    erConv:{ base:100, per:1, gain:1, cap:160 },
    name:"莉莉·共鸣效率转暴伤(每超1%ER→+1%暴伤,上限160%)", who:"莉莉" },
  // 6链【愿我的美梦永不落幕】：「重击·梦之童话的落幕、重击·梦之魇影的终结造成的衍射伤害额外提升100%，
  //   变奏技能·永绽造成的衍射伤害额外提升700%。」
  { id:"lili_c6_z_elem", chr:"莉莉", chain:6, skills:["z2","z4"], onlySkills:["z2","z4"], dur:999, zone:"elem", elemType:"衍射", value:1.0,
    name:"莉莉6链·梦之童话落幕/梦之魇影终结 衍射伤害+100%", who:"莉莉" },
  { id:"lili_c6_bian_elem", chr:"莉莉", chain:6, skills:["变2"], onlySkills:["变2"], dur:999, zone:"elem", elemType:"衍射", value:7.0,
    name:"莉莉6链·变奏技能永绽 衍射伤害+700%", who:"莉莉" },

  // —— 安娜（appfeng 1213 · 4.0 新角色，热熔·音感仪·震谐/恒谐双模态）——
  // 1链【猩红裁断】：「普攻·黯月轮舞伤害倍率提升100%。」（a11~a16 全部黯月轮舞）
  { id:"anna_c1_mult", chr:"安娜", chain:1, skill:"任意", onlySkills:["a11","a12","a13","a14","a15","a16"], dur:999, zone:"mult", value:1.00,
    name:"安娜1链·普攻·黯月轮舞倍率+100%", who:"安娜" },
  // 3链【满月加冕】：「共鸣技能·妄欲·月蚀、共鸣技能·妄欲·永夜的伤害倍率提升80%。」
  { id:"anna_c3_mult", chr:"安娜", chain:3, skill:"任意", onlySkills:["e12","e13"], dur:999, zone:"mult", value:0.80,
    name:"安娜3链·妄欲·月蚀/永夜倍率+80%", who:"安娜" },
  // 4链【艳阳外，阴影中】：「安娜攻击提升20%。」
  { id:"anna_c4_atk", chr:"安娜", chain:4, dur:999, zone:"atk", value:0.20,
    name:"安娜4链·攻击+20%", who:"安娜" },
  // 5链【有瑕的正义】：「共鸣解放·吻以月色的伤害倍率提升50%。」
  { id:"anna_c5_mult", chr:"安娜", chain:5, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:0.50,
    name:"安娜5链·吻以月色倍率+50%", who:"安娜" },
  // 延奏【残香】恒谐：下一位登场角色全伤害加深15%、普攻伤害加深25%，16秒；切换角色或安娜切换模态提前结束
  { id:"anna_outro_heng_deep", chr:"安娜", skill:"延1", dur:16, zone:"deep", value:0.15, onlyMode:"恒谐", modeWin:true, forNext:true, offOnLeave:"afterEnter",
    name:"安娜延奏·残香(恒谐)·下一位登场角色全伤害加深15%(16s)", who:"安娜" },
  { id:"anna_outro_heng_ba", chr:"安娜", skill:"延1", dur:16, zone:"skilldeep", type:"普攻", value:0.25, onlyMode:"恒谐", modeWin:true, forNext:true, offOnLeave:"afterEnter",
    name:"安娜延奏·残香(恒谐)·下一位登场角色普攻伤害加深25%(16s)", who:"安娜" },
  // 延奏【残香】震谐：下一位登场角色全伤害加深15%，16秒；附加【震谐·偏移】后提升至40%（+25% 动态补，见引擎 _annaLuPrep）
  { id:"anna_outro_zhen_deep", chr:"安娜", skill:"延1", dur:16, zone:"deep", value:0.15, onlyMode:"震谐", modeWin:true, forNext:true, offOnLeave:"afterEnter",
    name:"安娜延奏·残香(震谐)·下一位登场角色全伤害加深15%(16s)", who:"安娜" },

  // —— 露希尔（appfeng 1513 · 4.0 新角色，衍射·佩枪·生存治疗/偏谐双响应）——
  // 延奏【路见不平】：「队伍中的角色全伤害加深25%，持续30秒。」
  { id:"lu_outro_deep", chr:"露希尔", skill:"延1", dur:30, zone:"deep", value:0.25, team:true, scope:"team",
    name:"露希尔延奏·路见不平 队伍全伤害加深25%(30s)", who:"露希尔" },
  // 6链【我所坚信的】：「共鸣解放·钓个大的的伤害倍率提升40%。」
  { id:"lu_c6_mult", chr:"露希尔", chain:6, skill:"任意", onlySkills:["r1"], dur:999, zone:"mult", value:0.40,
    name:"露希尔6链·钓个大的倍率+40%", who:"露希尔" },
];
