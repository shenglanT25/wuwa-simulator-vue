// 手写库原文备份（最终弃用前的完整内容）
window.DATA_SKILLS = {
  zan: [
    // —— 常态攻击（衍射）——
    { id:"a1",  code:"a1", name:"普攻段1",        type:"普攻",  elem:"衍射", mult:29.6,  tag:"例行交涉" },
    { id:"a2",  code:"a2", name:"普攻段2",        type:"普攻",  elem:"衍射", mult:40.0,  tag:"例行交涉" },
    { id:"a3",  code:"a3", name:"普攻段3(×3)",    type:"普攻",  elem:"衍射", mult:64.02, tag:"例行交涉" },
    { id:"a4",  code:"a4", name:"普攻段4(×4)",    type:"普攻",  elem:"衍射", mult:136.0, tag:"例行交涉" },
    { id:"tp",  code:"a5", name:"突破性进展",     type:"普攻",  elem:"衍射", mult:92.82, tag:"突破性进展(30.94+8.84×7)" },
    { id:"z",   code:"z1",  name:"重击(×4)",       type:"重击",  elem:"衍射", mult:82.64, tag:"20.66%×4" },
    { id:"kz",  code:"空1", name:"空中攻击",       type:"普攻",  elem:"衍射", mult:52.8,  tag:"空中下落" },
    // —— 重斩·灼焰（重击 + 光噪效应，核心输出）——
    { id:"zpx", code:"Z1", name:"重斩·破晓",      type:"重击",  elem:"衍射", gn:true, mult:198.81,tag:"灼焰·重击+光噪效应" , effect:"光噪效应" },
    { id:"zjm", code:"Z2", name:"重斩·将明",      type:"重击",  elem:"衍射", gn:true, mult:424.07,tag:"灼焰·重击+光噪效应" , effect:"光噪效应" },
    { id:"zzy", code:"Z3", name:"重斩·终夜",      type:"重击",  elem:"衍射", gn:true, mult:397.63,tag:"135.2+262.43·重击+光噪效应" , effect:"光噪效应" },
    { id:"zsl", code:"Z4", name:"重斩·闪裂(闪避反击·强化)", type:"重击", elem:"衍射", gn:true, mult:424.07,tag:"灼焰·闪避反击强化·重击+光噪" , effect:"光噪效应" },
    { id:"sb1", code:"s1", name:"闪避反击",        type:"重击",  elem:"衍射", mult:222.69, tag:"74.23×3·普通闪避反击" },
    { id:"dodge",code:"闪", name:"闪避(无伤害)",    type:"移动",  elem:"衍射", mult:0.0,    tag:"无实际倍率·仅占位/触发" },
    // —— 共鸣技能（衍射）——
    { id:"e1",  code:"e1",  name:"共鸣技能·标准防卫",type:"共鸣技能", elem:"衍射", mult:63.94, tag:"无眠守望·格挡" },
    { id:"e2",  code:"e2",  name:"共鸣技能·集中压制",type:"共鸣技能", elem:"衍射", gn:true, mult:287.29, tag:"86.19+28.73+172.37·+光噪效应" , effect:"光噪效应" },
    // —— 共鸣解放（衍射）——
    { id:"r1",  code:"r1",  name:"共鸣解放·重燃",   type:"共鸣解放", elem:"衍射", mult:318.52, tag:"进灼焰" },
    { id:"r2",  code:"R1",  name:"共鸣解放·终绝将至",type:"共鸣解放", elem:"衍射", mult:1274.08,tag:"191.12+1082.96·大数字" },
    // —— 变奏 / 延奏 / 声骸 ——
    { id:"bw",  code:"变", name:"变奏·即刻执行",   type:"变奏",  elem:"衍射", mult:202.0,  tag:"24.24×5+80.8" },
    { id:"yy",  code:"延", name:"延奏·来日道标",   type:"协奏",  elem:"衍射", gn:true, mult:150.0,  tag:"150%攻击·清烈阳余烬·+光噪效应" , effect:"光噪效应" },
    { id:"q",   code:"q",  name:"声骸技能",        type:"声骸",  elem:"衍射", mult:273.6,   tag:"声骸·梦魇哀声鸷" },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  fei: [
    // —— 常态攻击（衍射）——
    { id:"a1",  code:"a1", name:"普攻段1",        type:"普攻",  elem:"衍射", mult:29.53, tag:"敬请光辉降落" },
    { id:"a2",  code:"a2", name:"普攻段2",        type:"普攻",  elem:"衍射", mult:49.71, tag:"22.37+27.34" },
    { id:"a3",  code:"a3", name:"普攻段3(×8)",    type:"普攻",  elem:"衍射", mult:113.92, tag:"14.24×8" },
    { id:"z",   code:"z1",  name:"重击(×4)",       type:"重击",  elem:"衍射", mult:165.4,  tag:"41.35×4" },
    { id:"kz",  code:"空1", name:"空中攻击",       type:"普攻",  elem:"衍射", mult:46.23,  tag:"乘手杖俯冲" },
    { id:"zsd", code:"z2", name:"重击·圣祷赦罪",  type:"重击",  elem:"衍射", mult:638.19, tag:"长按普攻·附加1层光噪" },
    { id:"zx",  code:"z3", name:"重击·星辉(×3)",  type:"重击",  elem:"衍射", mult:248.07, tag:"82.69×3·告解附加5层光噪" },
    // —— 共鸣技能（衍射）——
    { id:"e1",  code:"e1",  name:"共鸣技能·镜之环", type:"共鸣技能", elem:"衍射", mult:125.26, tag:"62.63×2·召唤镜之环" },
    { id:"e2",  code:"e2",  name:"共鸣技能·显明告解",type:"共鸣技能", elem:"衍射", mult:187.88, tag:"衍射伤害·附加1层光噪" },
    // —— 共鸣解放（衍射）——
    { id:"r1",  code:"r1",  name:"共鸣解放·启明之誓愿",type:"共鸣解放", elem:"衍射", mult:401.60, tag:"破镜·告解+8层光噪" },
    // —— 变奏 / 延奏 / 声骸 ——
    { id:"bw",  code:"变", name:"变奏·金色恩典",   type:"变奏",  elem:"衍射", mult:198.81, tag:"击退" },
    { id:"yy",  code:"延", name:"延奏·倾听之心",   type:"协奏",  elem:"衍射", mult:528.41, tag:"告解·衍射抗-10%+光噪加深100%" },
    { id:"q",   code:"q",  name:"声骸技能",        type:"声骸",  elem:"衍射", mult:273.6,   tag:"声骸·梦魇哀声鸷" },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  chun: [
    // —— 常态攻击 · 育种（湮灭，Lv10 实测倍率）——
    { id:"a1", code:"a1", name:"普攻段1",        type:"普攻", elem:"湮灭", mult:62.53, tag:"育种" },
    { id:"a2", code:"a2", name:"普攻段2(×2)",    type:"普攻", elem:"湮灭", mult:92.96, tag:"46.48%×2" },
    { id:"a3", code:"a3", name:"普攻段3(×3)",    type:"普攻", elem:"湮灭", mult:152.10, tag:"50.70%×3" },
    { id:"a4", code:"a4", name:"普攻段4·转圈20转", type:"普攻", elem:"湮灭", mult:494.00, tag:"24.70%×20·可用自定义倍率改转数" },
    { id:"a5", code:"a5", name:"普攻段5(×4)",    type:"普攻", elem:"湮灭", mult:192.68, tag:"48.17%×4" },
    { id:"z",  code:"z1",  name:"重击·修枝(×3)",  type:"重击", elem:"湮灭", mult:264.42, tag:"88.14%×3·温床:视为普攻伤害" },
    { id:"kz", code:"空1", name:"下落攻击(×2)",   type:"普攻", elem:"湮灭", mult:131.22, tag:"65.61%×2" },
    { id:"s1", code:"s1", name:"闪避反击(×3)",   type:"普攻", elem:"湮灭", mult:298.20, tag:"99.40%×3" },
    // —— 共鸣技能 · 盛放与凋零的轮舞（盛绽状态技能均视为普攻伤害）——
    { id:"e1", code:"e1",  name:"共鸣技能·红椿盛绽(×2)", type:"普攻", elem:"湮灭", mult:227.24, tag:"113.62%×2·视为普攻伤害" },
    { id:"m1", code:"A1",name:"普攻蔓舞段1",    type:"普攻", elem:"湮灭", mult:96.33 },
    { id:"m2", code:"A2",name:"普攻蔓舞段2(×2)",type:"普攻", elem:"湮灭", mult:91.26, tag:"45.63%×2" },
    { id:"m3", code:"A3",name:"普攻蔓舞段3(×6)",type:"普攻", elem:"湮灭", mult:131.70, tag:"21.95%×6" },
    { id:"m4", code:"A4",name:"普攻蔓舞段4(×3)",type:"普攻", elem:"湮灭", mult:202.77, tag:"67.59%×3" },
    { id:"mj", code:"a6", name:"烬华蔓舞(×19)",  type:"普攻", elem:"湮灭", mult:417.05, tag:"21.95%×19" },
    { id:"ax", code:"E1", name:"共鸣技能·黯蕊猎心(×5)", type:"普攻", elem:"湮灭", mult:263.05, tag:"52.61%×5·视为普攻伤害" },
    { id:"xw", code:"A5", name:"普攻旋舞(×3)",   type:"普攻", elem:"湮灭", mult:158.85, tag:"52.95%×3" },
    { id:"cs", code:"S1", name:"闪避反击·偿赎(×2)", type:"普攻", elem:"湮灭", mult:226.66, tag:"113.33%×2" },
    // —— 共鸣回路 · 一日花 ——
    { id:"yr", code:"E2", name:"共鸣回路·一日花", type:"普攻", elem:"湮灭", mult:1262.45, tag:"视为普攻伤害" },
    // —— 共鸣解放 / 变奏 / 延奏 / 声骸 ——
    { id:"r1", code:"r1",  name:"共鸣解放·芳华绽烬", type:"共鸣解放", elem:"湮灭", mult:1202.81 },
    { id:"bw", code:"变", name:"变奏·八千春秋",  type:"变奏", elem:"湮灭", mult:198.81, tag:"回100红椿·蕊" },
    { id:"yy", code:"延", name:"延奏·缠绕",      type:"协奏", elem:"湮灭", mult:329.00, tag:"一日花后额外+459%" },
    { id:"q",  code:"q",  name:"声骸技能·梦魇无冠者", type:"声骸", elem:"湮灭", mult:264.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
    // —— 6链解锁：共鸣回路·永生花 ——
    { id:"a32", code:"a32", name:"永生花伤害", group:"植物性宇宙", sname:"永生花", type:"普攻", elem:"湮灭", mult:1262.45, chain:6, tag:"6链·一日花100%伤害(此伤害为普攻伤害)" },
  ],
  lok: [
    // —— 常态攻击 · 佩洛，悠着点（湮灭）——
    { id:"a1", code:"a1", name:"普攻段1",        type:"普攻", elem:"湮灭", mult:73.18 },
    { id:"a2", code:"a2", name:"普攻段2(×3)",    type:"普攻", elem:"湮灭", mult:114.42, tag:"38.14%×3" },
    { id:"a4", code:"a3", name:"普攻段4(×2)",    type:"普攻", elem:"湮灭", mult:208.38, tag:"104.19%×2" },
    { id:"z",  code:"z1",  name:"重击",           type:"重击", elem:"湮灭", mult:168.99 },
    { id:"kz", code:"空1", name:"空中攻击",       type:"普攻", elem:"湮灭", mult:104.78 },
    { id:"s1", code:"s1", name:"闪避反击(×3)",   type:"普攻", elem:"湮灭", mult:206.70, tag:"68.90%×3" },
    // —— 共鸣技能 / 回路 ——
    { id:"e1", code:"e1",  name:"共鸣技能·高难度设计(×8)", type:"共鸣技能", elem:"湮灭", mult:491.76, tag:"61.47%×8" },
    { id:"hx1",code:"a4",name:"普攻幻想段1",    type:"普攻", elem:"湮灭", mult:322.08, tag:"回路·飞跃幻想" },
    { id:"hx2",code:"a5",name:"普攻幻想段2",    type:"普攻", elem:"湮灭", mult:339.97 },
    { id:"hx3",code:"a6",name:"普攻幻想段3",    type:"普攻", elem:"湮灭", mult:357.86 },
    // —— 共鸣解放 / 变奏 / 延奏 ——
    { id:"r1", code:"r1",  name:"共鸣解放·即兴喜剧(×3)", type:"重击", elem:"湮灭", mult:835.02, tag:"278.34%×3·视为重击伤害·全队+最多200固定攻击" },
    { id:"bw", code:"变", name:"变奏·佩洛来帮忙", type:"变奏", elem:"湮灭", mult:168.99 },
    { id:"yy", code:"延", name:"延奏·掌声鼓励",  type:"协奏", elem:"湮灭", mult:0, tag:"主C湮灭加深20%+普攻加深25%(14s)" },
    { id:"q",  code:"q",  name:"声骸技能",       type:"声骸", elem:"湮灭", mult:264.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  jin: [
    // —— 常态攻击 · 浮光霁寒（衍射）Lv10 ——
    { id:"a1", code:"a1", name:"普攻段1",      type:"普攻", elem:"衍射", mult:66.47 },
    { id:"a2", code:"a2", name:"普攻段2",      type:"普攻", elem:"衍射", mult:97.49,  tag:"38.99+19.50×3" },
    { id:"a3", code:"a3", name:"普攻段3",      type:"普攻", elem:"衍射", mult:106.49, tag:"10.65×7+31.94" },
    { id:"a4", code:"a4", name:"普攻段4",      type:"普攻", elem:"衍射", mult:157.72, tag:"63.09+94.63" },
    { id:"z",  code:"z1",  name:"重击",         type:"重击", elem:"衍射", mult:238.60, tag:"23.86×5+35.79+83.51" },
    { id:"kz", code:"空1", name:"空中攻击",     type:"普攻", elem:"衍射", mult:123.28 },
    { id:"s1", code:"s1", name:"闪避反击",     type:"普攻", elem:"衍射", mult:146.78 },
    // —— 共鸣技能 ——
    { id:"e1", code:"e1",  name:"共鸣技能·流光夕影(×4)", type:"共鸣技能", elem:"衍射", mult:155.68, tag:"19.46×4+77.84" },
    { id:"e2", code:"e2",  name:"共鸣技能·神霓飞芒", type:"共鸣技能", elem:"衍射", mult:197.29, tag:"9.87×4+29.59×4+39.45·进入乘岁凌霄" },
    // —— 共鸣回路 · 乘岁凌霄（伤害视为共鸣技能伤害）——
    { id:"l1", code:"A1", name:"凌霄·普攻第1段", type:"共鸣技能", elem:"衍射", mult:88.62 },
    { id:"l2", code:"A2", name:"凌霄·普攻第2段", type:"共鸣技能", elem:"衍射", mult:129.95, tag:"77.97+25.99+25.99" },
    { id:"l3", code:"A3", name:"凌霄·普攻第3段", type:"共鸣技能", elem:"衍射", mult:165.74, tag:"99.44+66.30" },
    { id:"l4", code:"A4", name:"凌霄·普攻第4段", type:"共鸣技能", elem:"衍射", mult:186.69, tag:"18.67×6+74.67" },
    { id:"lz", code:"Z1", name:"凌霄·重击",    type:"重击", elem:"衍射", mult:159.06, tag:"47.72+111.34" },
    { id:"ls", code:"S1", name:"凌霄·闪避反击", type:"共鸣技能", elem:"衍射", mult:219.44 },
    { id:"zt", code:"e3", name:"共鸣技能·逐天取月", type:"共鸣技能", elem:"衍射", mult:503.80, tag:"100.76+75.57×2+251.90" },
    { id:"jlp",code:"e4", name:"惊龙破空·喷",  type:"共鸣技能", elem:"衍射", mult:2694.26, tag:"熠日19.89×6 + 炳星347.92 + 韶光44.54×50" },
    // —— 共鸣解放 / 变奏 / 延奏 / 声骸 ——
    { id:"r1", code:"r1",  name:"共鸣解放",     type:"共鸣解放", elem:"衍射", mult:838.00, tag:"251.40+586.60" },
    { id:"bw", code:"变", name:"变奏·蟠龙清辉", type:"变奏", elem:"衍射", mult:120.00, tag:"80×(1+固有凝神50%)" },
    { id:"yy", code:"延", name:"延奏",         type:"协奏", elem:"衍射", mult:0 },
    { id:"q",  code:"q",  name:"声骸技能",     type:"声骸", elem:"衍射", mult:273.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  zhe: [
    // —— 常态攻击（冷凝）——
    { id:"a1", code:"a1", name:"普攻段1(×2)",  type:"普攻", elem:"冷凝", mult:21.00 },
    { id:"a2", code:"a2", name:"普攻段2(×5)",  type:"普攻", elem:"冷凝", mult:55.90, tag:"11.18×5" },
    { id:"z",  code:"z1",  name:"重击",         type:"重击", elem:"冷凝", mult:78.23 },
    { id:"kz", code:"空1", name:"空中攻击",     type:"普攻", elem:"冷凝", mult:72.51 },
    { id:"z1", code:"z2", name:"重击·构形(×3)", type:"重击", elem:"冷凝", mult:125.25, tag:"41.75×3" },
    // —— 共鸣技能 ——
    { id:"e1", code:"e1",  name:"共鸣技能(×3)",  type:"共鸣技能", elem:"冷凝", mult:160.68, tag:"53.56×3" },
    { id:"e2", code:"e2",  name:"共鸣技能·进阶(×3)", type:"共鸣技能", elem:"冷凝", mult:172.86, tag:"57.62×3" },
    // —— 共鸣解放 / 变奏 / 延奏 ——
    { id:"r1", code:"r1",  name:"共鸣解放·墨鹤(召唤·后台协同)", type:"普攻", elem:"冷凝", mult:32.80,
      backstage:true, auto:{ interval:2.0, times:8 }, tag:"后台协同攻击·每2秒结算1次·共8次(16s)" },
    { id:"bw", code:"变", name:"变奏(×3)",      type:"变奏", elem:"冷凝", mult:130.02, tag:"43.34×3" },
    { id:"yy", code:"延", name:"延奏·协同",     type:"协奏", elem:"冷凝", mult:0, tag:"给主C共鸣技能加深+25%" },
    { id:"q",  code:"q",  name:"声骸技能",      type:"声骸", elem:"冷凝", mult:273.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  qing: [
    { id:"s1", code:"a1", name:"普攻·弦剑第一段伤害", type:"普攻", elem:"气动", mult:60.26 },
    { id:"s2", code:"a2", name:"普攻·弦剑第二段伤害", type:"普攻", elem:"气动", mult:74.18 },
    { id:"s3", code:"a3", name:"普攻·弦剑第三段伤害", type:"普攻", elem:"气动", mult:97.44 },
    { id:"s4", code:"a4", name:"普攻·弦剑第四段伤害", type:"普攻", elem:"气动", mult:108.45 },
    { id:"s5", code:"z1", name:"重击·弦剑伤害", type:"普攻", elem:"气动", mult:438.41 },
    { id:"s6", code:"空1", name:"空中攻击·弦剑第一段伤害", type:"普攻", elem:"气动", mult:90.48 },
    { id:"s7", code:"空2", name:"空中攻击·弦剑第二段伤害", type:"普攻", elem:"气动", mult:89.79 },
    { id:"s8", code:"空3", name:"空中攻击·弦剑第三段伤害", type:"普攻", elem:"气动", mult:139.21 },
    { id:"s9", code:"空4", name:"空中下落攻击伤害", type:"普攻", elem:"气动", mult:86.29 },
    { id:"s10", code:"s1", name:"闪避反击·弦剑伤害", type:"普攻", elem:"气动", mult:180.92 },
    { id:"s11", code:"e1", name:"浮声一刹·行罚伤害", type:"共鸣技能", elem:"气动", mult:139.18 },
    { id:"s12", code:"E1", name:"浮声一刹·凌霄伤害", type:"共鸣技能", elem:"气动", mult:94.66 },
    { id:"s13", code:"a5", name:"普攻·昙体仙身第一段伤害", type:"普攻", elem:"气动", mult:89.79 },
    { id:"s14", code:"a6", name:"普攻·昙体仙身第二段伤害", type:"普攻", elem:"气动", mult:115.55 },
    { id:"s15", code:"a7", name:"普攻·昙体仙身第三段伤害", type:"普攻", elem:"气动", mult:125.28 },
    { id:"s16", code:"a8", name:"普攻·昙体仙身第四段伤害", type:"普攻", elem:"气动", mult:180.96 },
    { id:"s17", code:"s2", name:"闪避反击·昙体仙身伤害", type:"普攻", elem:"气动", mult:264.46 },
    { id:"s18", code:"z2", name:"天钧荡煞·昙体仙身伤害", type:"重击", elem:"气动", mult:695.9 },
    { id:"s19", code:"r1", name:"技能伤害", type:"共鸣解放", elem:"气动", mult:1670.11 },
    { id:"s20", code:"变", name:"技能伤害", type:"变奏", elem:"气动", mult:132.63 },
    { id:"bw", code:"变2", name:"变奏技能", type:"变奏", elem:"气动", mult:0 },
    { id:"yy", code:"延", name:"延奏·弦歌不绝", type:"协奏", elem:"气动", mult:800.0, tag:"造成清宵800%攻击的气动伤害。" },
    { id:"q", code:"q", name:"声骸技能", type:"声骸", elem:"气动", mult:273.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  da: [
    { id:"s1", code:"a1", name:"普攻·布景之形第一段伤害", type:"普攻", elem:"热熔", mult:32.69 },
    { id:"s2", code:"a2", name:"普攻·布景之形第二段伤害", type:"普攻", elem:"热熔", mult:60.36 },
    { id:"s3", code:"a3", name:"普攻·布景之形第三段伤害", type:"普攻", elem:"热熔", mult:76.47 },
    { id:"s4", code:"a4", name:"普攻·布景之形第四段伤害", type:"普攻", elem:"热熔", mult:128 },
    { id:"s5", code:"z1", name:"重击·布景之形伤害", type:"普攻", elem:"热熔", mult:161.52 },
    { id:"s6", code:"空1", name:"空中攻击·布景之形伤害", type:"普攻", elem:"热熔", mult:73.97 },
    { id:"s7", code:"s1", name:"闪避反击·布景之形伤害", type:"普攻", elem:"热熔", mult:148.05 },
    { id:"s8", code:"a5", name:"普攻·幻灭之形第一段伤害", type:"普攻", elem:"热熔", mult:36.51 },
    { id:"s9", code:"a6", name:"普攻·幻灭之形第二段伤害", type:"普攻", elem:"热熔", mult:93.79 },
    { id:"s10", code:"a7", name:"普攻·幻灭之形第三段伤害", type:"普攻", elem:"热熔", mult:62.39 },
    { id:"s11", code:"a8", name:"普攻·幻灭之形第四段伤害", type:"普攻", elem:"热熔", mult:118.46 },
    { id:"s12", code:"z2", name:"重击·幻灭之形伤害", type:"普攻", elem:"热熔", mult:137.06 },
    { id:"s13", code:"空2", name:"空中攻击·幻灭之形第一段伤害", type:"普攻", elem:"热熔", mult:36.51 },
    { id:"s14", code:"空3", name:"空中攻击·幻灭之形第二段伤害", type:"普攻", elem:"热熔", mult:93.79 },
    { id:"s15", code:"空4", name:"空中攻击·幻灭之形第三段伤害", type:"普攻", elem:"热熔", mult:62.39 },
    { id:"s16", code:"空5", name:"空中攻击·幻灭之形第四段伤害", type:"普攻", elem:"热熔", mult:118.46 },
    { id:"s17", code:"空6", name:"空中重击·幻灭之形伤害", type:"普攻", elem:"热熔", mult:73.97 },
    { id:"s18", code:"s2", name:"闪避反击·幻灭之形伤害", type:"普攻", elem:"热熔", mult:108.08 },
    { id:"s19", code:"e1", name:"拟态泡泡·布景之形伤害", type:"共鸣技能", elem:"热熔", mult:104.51 },
    { id:"s20", code:"e2", name:"轻唤·幻灭之形伤害", type:"共鸣技能", elem:"热熔", mult:103.7 },
    { id:"s21", code:"e3", name:"放逐·幻灭之形第一段伤害", type:"共鸣技能", elem:"热熔", mult:104.04 },
    { id:"s22", code:"e4", name:"放逐·幻灭之形第二段伤害", type:"共鸣技能", elem:"热熔", mult:112.01 },
    { id:"s23", code:"r1", name:"蚀域每次伤害", type:"共鸣解放", elem:"热熔", mult:136.33 },
    { id:"s24", code:"r2", name:"帷幕终景·布景之形伤害", type:"共鸣解放", elem:"热熔", mult:397.62 },
    { id:"s25", code:"r3", name:"帷幕终景·幻灭之形伤害", type:"共鸣解放", elem:"热熔", mult:795.24 },
    { id:"s26", code:"变", name:"久疏问候！伤害", type:"变奏", elem:"热熔", mult:104.62 },
    { id:"s27", code:"变2", name:"轻叩门扉伤害", type:"变奏", elem:"热熔", mult:155.22 },
    { id:"bw", code:"变3", name:"变奏技能", type:"变奏", elem:"热熔", mult:0 },
    { id:"yy", code:"延", name:"延奏·递归", type:"协奏", elem:"热熔", mult:0, tag:"队伍中的角色全伤害加深25%，持续30秒。" },
    { id:"q", code:"q", name:"声骸技能", type:"声骸", elem:"热熔", mult:273.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  mo: [
    { id:"s1", code:"a1", name:"普攻第一段伤害", type:"普攻", elem:"热熔", mult:55.69 },
    { id:"s2", code:"a2", name:"普攻第二段伤害", type:"普攻", elem:"热熔", mult:119.32 },
    { id:"s3", code:"a3", name:"普攻第三段伤害", type:"普攻", elem:"热熔", mult:103.4 },
    { id:"s4", code:"a4", name:"普攻第四段伤害", type:"普攻", elem:"热熔", mult:135.2 },
    { id:"s5", code:"a5", name:"普攻·广域观测模式第一段伤害", type:"普攻", elem:"热熔", mult:55.68 },
    { id:"s6", code:"a6", name:"普攻·广域观测模式第二段伤害", type:"普攻", elem:"热熔", mult:103.4 },
    { id:"s7", code:"a7", name:"普攻·广域观测模式第三段伤害", type:"普攻", elem:"热熔", mult:103.42 },
    { id:"s8", code:"z1", name:"重击伤害", type:"普攻", elem:"热熔", mult:37 },
    { id:"s9", code:"空1", name:"空中攻击伤害", type:"普攻", elem:"热熔", mult:98.61 },
    { id:"s10", code:"s1", name:"闪避反击伤害", type:"普攻", elem:"热熔", mult:162.23 },
    { id:"s11", code:"s2", name:"闪避反击·广域观测模式伤害", type:"普攻", elem:"热熔", mult:103.4 },
    { id:"s12", code:"e1", name:"分布式阵列治疗量", type:"共鸣技能", elem:"热熔", mult:113.4 },
    { id:"s13", code:"e2", name:"期望误差治疗量", type:"共鸣技能", elem:"热熔", mult:24.94 },
    { id:"s14", code:"e3", name:"最优求解伤害", type:"共鸣技能", elem:"热熔", mult:179.73 },
    { id:"s15", code:"e4", name:"分布式阵列伤害", type:"共鸣技能", elem:"热熔", mult:159.08 },
    { id:"s16", code:"治", name:"谐振场治疗量", type:"治疗", elem:"热熔", mult:20.24 },
    { id:"s17", code:"e5", name:"谐振场伤害", type:"共鸣技能", elem:"热熔", mult:198.85 },
    { id:"s18", code:"z2", name:"重击·位势转换伤害", type:"重击", elem:"热熔", mult:143.16 },
    { id:"s19", code:"z3", name:"重击·反演伤害", type:"重击", elem:"热熔", mult:258.46 },
    { id:"s20", code:"谐", name:"震谐响应·粒子射流伤害", type:"共鸣解放", elem:"热熔", mult:298.22 },
    { id:"s21", code:"r1", name:"技能伤害", type:"共鸣解放", elem:"热熔", mult:522.33 },
    { id:"s22", code:"变", name:"技能伤害", type:"变奏", elem:"热熔", mult:202.79 },
    { id:"bw", code:"变2", name:"变奏技能", type:"变奏", elem:"热熔", mult:0 },
    { id:"yy", code:"延", name:"延奏·递归", type:"协奏", elem:"热熔", mult:0, tag:"队伍中的角色全伤害加深25%，持续30秒。" },
    { id:"q", code:"q", name:"声骸技能", type:"声骸", elem:"热熔", mult:273.60 },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ],
  shou: [
    // —— 常态攻击（衍射）——
    { id:"a1",  code:"a1", name:"普攻段1",        type:"普攻",  elem:"衍射", mult:31.78, tag:"真源构演" },
    { id:"a2",  code:"a2", name:"普攻段2(×2)",    type:"普攻",  elem:"衍射", mult:47.72, tag:"23.86×2" },
    { id:"a3",  code:"a3", name:"普攻段3(×3)",    type:"普攻",  elem:"衍射", mult:69.96, tag:"23.32×3" },
    { id:"a4",  code:"a4", name:"普攻段4",        type:"普攻",  elem:"衍射", mult:72.72, tag:"真源构演" },
    { id:"z",   code:"z1",  name:"重击·解限",      type:"重击",  elem:"衍射", mult:45.81, tag:"解限·实论数据" },
    { id:"yy1", code:"Z1", name:"重击·演绎",      type:"重击",  elem:"衍射", mult:94.85,  tag:"5段实论数据·强化重击(18.97×5)" },
    { id:"kz",  code:"空1", name:"空中攻击",       type:"普攻",  elem:"衍射", mult:73.96, tag:"下落" },
    // —— 共鸣技能（衍射）——
    { id:"e1",  code:"e1",  name:"共鸣技能·混沌理论",type:"共鸣技能", elem:"衍射", mult:31.31, tag:"黯星·蝶(召唤5只)" },
    // —— 共鸣解放（衍射·治疗）——
    { id:"r1",  code:"r1",  name:"共鸣解放·终末回环",type:"共鸣解放", elem:"衍射", mult:0.0,   tag:"浅析星域·治疗" },
    // —— 变奏 / 延奏 / 声骸 ——
    { id:"bw",  code:"变", name:"变奏·启迪",       type:"共鸣技能", elem:"衍射", mult:226.50, tag:"45.3×5·文本:此伤害为共鸣技能伤害" },
    { id:"yy",  code:"延", name:"延奏·双联合相",   type:"协奏",  elem:"衍射", mult:0.0,   tag:"全队全伤加深15%" },
    { id:"q",   code:"q",  name:"声骸技能",        type:"声骸",  elem:"衍射", mult:273.6,  tag:"声骸·梦魇哀声鸷" },
    // —— 谐度破坏（处决·通用）——
    { id:"hm", code:"谐1", name:"谐度破坏（处决）", group:"谐度破坏", sname:"谐度破坏", type:"谐度破坏", elem:"物理", mult:0, harmBase:10027, cost:4, tag:"偏谐值满时处决；不吃增伤/双暴" },
  ]
};
