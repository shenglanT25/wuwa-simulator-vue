// data\声骸-推荐.js —— 【官方推荐配装】只读展示表（v424 批 5-2 · D1 · 97 号 §D1）
// ---------------------------------------------------------------------------
// 为什么要有它：项目里只有一张套装表（`data\方案-配装.js` 的 `DATA_ECHO_CONFIG`），
//   而引擎直接拿它算 2 件套 / 5 件套 —— 「官方推荐」和「你实际穿的」是同一个字段，官方推荐根本看不见。
//   本表把**官方 WIKI 的当期推荐**单独存一份，只做展示：**不参与任何计算、不改配装、不动基线**。
//   （97 号 §D1 已量化：若真按官方改配装，菲比会让赞菲光 −108,397；折枝那条是「假 0」——
//    高天共奏之曲的 5 件套是「协同攻击 +80%」，引擎没有这个乘区，换了也不生效。所以本批只做只读展示。）
//
// 数据来源（逐字照录）：`机制交流\38-官方推荐配装抓取.md`
//   · 表 A（推荐套装 + 与本地 appfeng 缓存的核对）→ `sets` / `appfeng` / `match` / `pageType`
//   · 表 B（COST 分配 / COST4 / COST3 / COST1 / 推荐副词条）→ `cost` / `subs`
//   · 抓取口径：库街区鸣潮 WIKI 角色攻略页「声骸套装推荐」模块的**主流声骸**那一个 tab（38 号 §6.1）
//   · 重新生成：`python _scripts\gen_set_recommend.py`（只读源 md → 本文件）
//
// 字段：
//   source   official = 官方 WIKI 推荐；manual = WIKI 没有推荐模块时的兜底（见 manualWhy）
//   sets     推荐套装名（数组；官方「主流声骸」为主，备选在 38 号表 A 的括号里）
//   pageType new = 独立攻略页 / old = 老格式（图鉴页「角色养成推荐→声骸推荐」）/ none = 完全没有推荐模块
//   appfeng  本地 `_scripts\_appfeng-cache` 的 official.echo（用来对照，不是推荐本身）
//   match    与 appfeng 的核对结果：consistent / diverge / none
//   cost     { alloc, c4, c3, c1 }（官方原文，可能带 \\ 、/ 、*2 等原样符号）
//   subs     官方推荐副词条优先级原文
//
// ⚠ 本文件**刻意不进**引擎的 `DATA_FILES`：它是只读声明 + 注释密集，
//   「保存源数据」会把它 JSON 化（注释全丢），schema-check S5 会拦「出现在 DATA_FILES 里」。
window.DATA_SET_RECOMMEND = {
  _meta: {
    what: "官方推荐配装（只读展示）",
    source: "机制交流\\38-官方推荐配装抓取.md（库街区鸣潮 WIKI 角色攻略页，2026-11-15 抓取）",
    sourceEnum: ["official", "manual"],
    readOnly: true,
    note: "不参与计算；实际配装仍在 data\\方案-配装.js 的 DATA_ECHO_CONFIG（本表一个字都不改它）",
    regeneratedBy: "_scripts\\gen_set_recommend.py",
    count: 67,
    knownNew: {},
  },
  "莉莉": {"source": "official", "sets": ["茜染怀想之花"], "pageType": "new", "appfeng": ["茜染怀想之花"], "match": "consistent", "cost": {"alloc": "毕业：34311", "c4": "生命 \\ 治疗效果加成", "c3": "共鸣效率", "c1": "生命"}, "subs": "共鸣效率 > 生命 > 暴击 / 暴伤（推荐效率260%以上）"},
  "安娜": {"source": "official", "sets": ["血棘权欲之路", "剪心辑梦之影"], "pageType": "new", "appfeng": ["血棘权欲之路", "剪心辑梦之影"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "热熔伤害加成+攻击 \\ 双热熔伤害加成", "c1": "攻击"}, "subs": "暴击=暴击伤害 > 攻击 > 共鸣效率（推荐效率130%以上）"},
  "露希尔": {"source": "official", "sets": ["心怀明日之誓"], "pageType": "new", "appfeng": ["心怀明日之誓"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "治疗加成 \\ 生命", "c3": "共鸣效率+生命 \\ 双共鸣效率", "c1": "生命"}, "subs": "共鸣效率 > 生命 > 暴击 / 暴伤（推荐效率230%以上）"},
  "西格莉卡": {"source": "official", "sets": ["听唤语义之愿"], "pageType": "new", "appfeng": ["听唤语义之愿"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "气动伤害加成+共鸣效率 \\ 双气动伤害加成", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击> 共鸣效率（推荐效率150%以上）"},
  "仇远": {"source": "official", "sets": ["息界同调之律"], "pageType": "new", "appfeng": ["息界同调之律"], "match": "consistent", "cost": {"alloc": "毕业：43311（3息界+2愿戴/流云/啸谷，首位推荐芬莱克）", "c4": "暴击 \\ 暴击伤害", "c3": "双气动伤害加成 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>重击> 共鸣效率（推荐效率120%以上）"},
  "布兰特": {"source": "official", "sets": ["无惧浪涛之勇"], "pageType": "new", "appfeng": ["无惧浪涛之勇"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双共鸣效率 \\ 共鸣效率+热熔伤害加成", "c1": "攻击"}, "subs": "暴击=暴击伤害> 共鸣效率＞普攻伤害＞攻击（推荐效率250%-280%）"},
  "洛可可": {"source": "official", "sets": ["轻云出月"], "pageType": "new", "appfeng": ["幽夜隐匿之帷"], "match": "diverge", "cost": {"alloc": "毕业：43311 / 44111", "c4": "暴击 / 暴击伤害", "c3": "双湮灭伤害加成 / 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击>暴击伤害＞攻击>重击伤害>共鸣效率（推荐效率125%以上）"},
  "菲比": {"source": "official", "sets": ["此间永驻之光"], "pageType": "new", "appfeng": ["此间永驻之光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害", "c3": "双衍射伤害加成 > 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>重击>共鸣解放＞常态攻击（推荐效率120%以上）"},
  "椿": {"source": "official", "sets": ["沉日劫明"], "pageType": "new", "appfeng": ["沉日劫明"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双湮灭伤害加成 \\ 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害>共鸣解放（推荐效率100%以上）"},
  "锁暝": {"source": "official", "sets": ["衔梦照世之心"], "pageType": "new", "appfeng": ["衔梦照世之心"], "match": "consistent", "cost": {"alloc": "毕业：34311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害> 共鸣效率（推荐效率120%以上）"},
  "心": {"source": "official", "sets": ["衔梦照世之心"], "pageType": "new", "appfeng": ["衔梦照世之心"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣技能> 共鸣效率（推荐效率120%以上）"},
  "景燃": {"source": "official", "sets": ["冥途夜行之灯"], "pageType": "new", "appfeng": ["冥途夜行之灯"], "match": "consistent", "cost": {"alloc": "毕业：44111", "c4": "暴击 \\ 暴击伤害", "c3": "—（44111 无 COST3）", "c1": "生命"}, "subs": "暴击=暴击伤害>生命>重击伤害> 共鸣效率（推荐效率120%以上）"},
  "清宵": {"source": "official", "sets": ["清邪荡煞之心"], "pageType": "new", "appfeng": ["隐世回光"], "match": "diverge", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双攻击 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>共鸣效率（推荐效率120%以上）"},
  "穗穗": {"source": "official", "sets": ["羽落空尘之歌"], "pageType": "new", "appfeng": ["隐世回光"], "match": "diverge", "cost": {"alloc": "毕业：34311", "c4": "治疗效果加成", "c3": "双共鸣效率 \\ 共鸣效率+生命", "c1": "生命"}, "subs": "共鸣效率>生命（推荐效率250%%以上）"},
  "秧秧·玄翎": {"source": "official", "sets": ["羽落空尘之歌"], "pageType": "new", "appfeng": ["羽落空尘之歌"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双湮灭伤害加成 \\ 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>重击伤害> 共鸣效率（推荐效率120%以上）"},
  "漂泊者-女-导电": {"source": "official", "sets": ["彻空冥雷"], "pageType": "new", "appfeng": ["彻空冥雷", "轻云出月"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>共鸣技能> 共鸣效率（推荐效率120%以上）"},
  "漂泊者-男-导电": {"source": "official", "sets": ["彻空冥雷"], "pageType": "new", "appfeng": ["彻空冥雷", "轻云出月"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>共鸣技能> 共鸣效率（推荐效率120%以上）"},
  "露西": {"source": "manual", "sets": ["碎梦亡鬼之魇"], "pageType": "none", "appfeng": ["碎梦亡鬼之魇"], "match": "none", "cost": null, "subs": "", "manualWhy": "官方 WIKI 该角色页没有「声骸套装推荐」模块（38 号 §1.1）→ 兜底用 appfeng 缓存的 official.echo；这一条不是官方推荐，只作参考"},
  "丽贝卡": {"source": "manual", "sets": ["碎梦亡鬼之魇"], "pageType": "none", "appfeng": ["碎梦亡鬼之魇"], "match": "none", "cost": null, "subs": "", "manualWhy": "官方 WIKI 该角色页没有「声骸套装推荐」模块（38 号 §1.1）→ 兜底用 appfeng 缓存的 official.echo；这一条不是官方推荐，只作参考"},
  "洛瑟菈": {"source": "official", "sets": ["雪落无声之愿"], "pageType": "new", "appfeng": ["雪落无声之愿", "轻云出月"], "match": "consistent", "cost": {"alloc": "雪落套：34311", "c4": "暴击 \\ 暴击伤害", "c3": "双冷凝伤害加成 \\ 冷凝伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害"},
  "达妮娅": {"source": "official", "sets": ["斑驳粉饰之沫"], "pageType": "new", "appfeng": ["斑驳粉饰之沫", "剪心辑梦之影"], "match": "consistent", "cost": {"alloc": "斑驳套：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\ 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放> 共鸣效率（推荐效率120%以上）"},
  "绯雪": {"source": "official", "sets": ["雪落无声之愿"], "pageType": "new", "appfeng": ["雪落无声之愿"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双冷凝伤害加成 \\ 冷凝伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放> 共鸣效率（推荐效率125%以上）"},
  "陆·赫斯": {"source": "official", "sets": ["流金溯真之式"], "pageType": "new", "appfeng": ["流金溯真之式"], "match": "consistent", "cost": {"alloc": "毕业：34311", "c4": "暴击 \\ 暴击伤害", "c3": "双衍射伤害加成 \\ 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>普攻加成> 共鸣效率（推荐效率125%以上）"},
  "爱弥斯": {"source": "official", "sets": ["长路启航之星"], "pageType": "new", "appfeng": ["长路启航之星"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\ 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放> 共鸣效率（推荐效率120%以上）"},
  "莫宁": {"source": "official", "sets": ["星构寻辉之环"], "pageType": "new", "appfeng": ["星构寻辉之环"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "防御 \\ 治疗加成 \\ 暴击伤害", "c3": "双共鸣效率 \\ 共鸣效率+热熔伤害加成", "c1": "防御"}, "subs": "共鸣效率>暴击伤害>防御（共鸣效率260%）（其他词条可以考虑重击或共鸣解放）"},
  "琳奈": {"source": "official", "sets": ["逆光跃彩之约"], "pageType": "new", "appfeng": ["逆光跃彩之约"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双衍射伤害加成 \\ 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>普攻伤害> 共鸣效率（推荐效率125%-130%）"},
  "千咲": {"source": "official", "sets": ["命理崩毁之弦"], "pageType": "new", "appfeng": ["命理崩毁之弦"], "match": "consistent", "cost": {"alloc": "毕业：43311（3命理+2幽夜/沉日，首位推荐共鸣回响·鸣式·利维亚坦）", "c4": "暴击 \\ 暴击伤害", "c3": "双湮灭伤害加成 \\ 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>共鸣解放> 共鸣效率（推荐效率125%以上）"},
  "嘉贝莉娜": {"source": "official", "sets": ["焚羽猎魔之影"], "pageType": "new", "appfeng": ["焚羽猎魔之影"], "match": "consistent", "cost": {"alloc": "毕业：34311（3焚羽+2奔狼/熔山，声骸首位推荐选择蚀脊龙）", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>重击> 共鸣效率（推荐效率120%以上）"},
  "尤诺": {"source": "official", "sets": ["荣斗铸锋之冠"], "pageType": "new", "appfeng": ["荣斗铸锋之冠"], "match": "consistent", "cost": {"alloc": "毕业：43311（3荣斗+2啸谷/流云/愿戴，4C选海之女）", "c4": "暴击 \\ 暴击伤害", "c3": "双气动伤害加成 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击>共鸣解放> 共鸣效率（推荐效率120%以上）"},
  "奥古斯塔": {"source": "official", "sets": ["荣斗铸锋之冠"], "pageType": "new", "appfeng": ["荣斗铸锋之冠"], "match": "consistent", "cost": {"alloc": "毕业：43311（3荣斗+2彻空，4C选伪作的神王）", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击力百分比≈重击伤害>固定攻击力>共鸣效率（推荐效率130%）"},
  "弗洛洛": {"source": "official", "sets": ["失序彼岸之梦"], "pageType": "new", "appfeng": ["奔狼燎原之焰"], "match": "diverge", "cost": {"alloc": "毕业：43311（3失序+2幽夜，4C选择梦魇·赫卡忒）", "c4": "暴击 \\ 暴击伤害", "c3": "双湮灭伤害加成 \\ 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害 / 共鸣技能（推荐效率100%）"},
  "露帕": {"source": "official", "sets": ["奔狼燎原之焰"], "pageType": "new", "appfeng": ["奔狼燎原之焰"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\ 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放> 共鸣效率（推荐效率120%以上）"},
  "夏空": {"source": "official", "sets": ["流云逝尽之空"], "pageType": "new", "appfeng": ["流云逝尽之空"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双气动伤害加成 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放≈普攻≈重击> 共鸣效率（推荐效率120%以上）"},
  "卡提希娅": {"source": "official", "sets": ["愿戴荣光之旅"], "pageType": "new", "appfeng": ["愿戴荣光之旅"], "match": "consistent", "cost": {"alloc": "毕业：44111", "c4": "暴击 \\ 暴击伤害", "c3": "生命 \\ 气动伤害加成", "c1": "生命"}, "subs": "暴击=暴击伤害＞生命>共鸣解放≈普攻≈共鸣效率（推荐效率110%以上）"},
  "赞妮": {"source": "official", "sets": ["此间永驻之光"], "pageType": "new", "appfeng": ["此间永驻之光"], "match": "consistent", "cost": {"alloc": "毕业：34311", "c4": "暴击 \\ 暴击伤害", "c3": "双衍射伤害加成", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>重击伤害（推荐效率120%以上）"},
  "坎特蕾拉": {"source": "official", "sets": ["幽夜隐匿之帷"], "pageType": "new", "appfeng": ["幽夜隐匿之帷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害", "c3": "湮灭伤害加成 / 攻击 / 充能", "c1": "攻击"}, "subs": "暴击>暴击伤害＞充能≈攻击>普攻伤害>（推荐效率135%以上）"},
  "珂莱塔": {"source": "official", "sets": ["凌冽决断之心"], "pageType": "new", "appfeng": ["凌冽决断之心"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害（一链珂莱塔自带12.5%暴击）", "c3": "双冷凝伤害加成 / 冷凝伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>技能> 共鸣效率（推荐效率115%以上）"},
  "守岸人": {"source": "official", "sets": ["隐世回光"], "pageType": "new", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "生命 / 治疗加成", "c3": "共鸣效率 / 衍射伤害加成", "c1": "生命"}, "subs": "共鸣效率＞暴击伤害＞生命>共鸣解放 （共鸣效率必须达到250%，无需溢出）（纯奶妈可以不考虑暴伤，只做生命）"},
  "相里要": {"source": "official", "sets": ["彻空冥雷"], "pageType": "new", "appfeng": ["彻空冥雷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击&暴击伤害", "c3": "双导电伤害加成&导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击百分比>共鸣解放>固定攻击力>共鸣效率（推荐效率115%以上）"},
  "折枝": {"source": "official", "sets": ["高天共奏之曲"], "pageType": "new", "appfeng": ["高天共奏之曲"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害", "c3": "双冷凝伤害加成 / 冷凝伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击> 共鸣效率（推荐效率130%以上）>普攻"},
  "长离": {"source": "official", "sets": ["熔山裂谷"], "pageType": "new", "appfeng": ["熔山裂谷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害", "c3": "双热熔伤害加成 / 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣技能> 共鸣效率（推荐效率115%以上）"},
  "今汐": {"source": "official", "sets": ["浮星祛暗"], "pageType": "new", "appfeng": ["浮星祛暗"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 暴击伤害", "c3": "双衍射伤害加成 / 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞大攻击>共鸣技能伤害加成>小攻击>共鸣解放伤害（推荐共鸣效率110%以上）"},
  "吟霖": {"source": "official", "sets": ["高天共奏之曲"], "pageType": "new", "appfeng": ["高天共奏之曲"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "高天套：暴击＞暴击伤害＞攻击>共鸣技能> 共鸣效率（推荐效率130%以上）（暴击尽量100%） / 其余套：暴击= 暴击伤害＞攻击>共鸣技能> 共鸣效率（推荐效率130%以上）"},
  "忌炎": {"source": "official", "sets": ["啸谷长风"], "pageType": "new", "appfeng": ["啸谷长风"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双气动伤害加成 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>攻击≈重击> 共鸣效率（推荐效率125%以上）"},
  "漂泊者-女-气动": {"source": "official", "sets": ["隐世回光"], "pageType": "new", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 治疗效果加成", "c3": "双气动伤害 / 气动伤害+攻击", "c1": "攻击"}, "subs": "暴击 / 暴伤＞攻击＞共鸣效率>共鸣技能（推荐效率150%以上）"},
  "漂泊者-男-气动": {"source": "official", "sets": ["隐世回光"], "pageType": "new", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 / 治疗效果加成", "c3": "双气动伤害 / 气动伤害+攻击", "c1": "攻击"}, "subs": "暴击 / 暴伤＞攻击＞共鸣效率>共鸣技能（推荐效率150%以上）"},
  "鉴心": {"source": "official", "sets": ["轻云出月"], "pageType": "new", "appfeng": ["轻云出月"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双气动伤害加成 \\ 气动伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放=共鸣技能=重击加成> 共鸣效率（推荐效率120%以上）"},
  "卡卡罗": {"source": "official", "sets": ["彻空冥雷"], "pageType": "new", "appfeng": ["彻空冥雷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣解放> 共鸣效率（推荐效率130%以上）"},
  "安可": {"source": "official", "sets": ["熔山裂谷"], "pageType": "new", "appfeng": ["熔山裂谷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\ 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害>共鸣技能＞共鸣解放（推荐效率110%以上）"},
  "维里奈": {"source": "official", "sets": ["隐世回光"], "pageType": "new", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "治疗效果加成", "c3": "共鸣效率+攻击 / 攻击", "c1": "攻击"}, "subs": "共鸣效率＞攻击>重击>共鸣技能>共鸣解放 （推荐效率210%以上）"},
  "凌阳": {"source": "official", "sets": ["凝夜白霜"], "pageType": "new", "appfeng": ["凝夜白霜"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双冷凝伤害加成 \\ 冷凝伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>普攻伤害＞共鸣技能> 共鸣效率（推荐效率110%以上）"},
  "漂泊者-男-衍射": {"source": "official", "sets": ["此间永驻之光"], "pageType": "new", "appfeng": ["此间永驻之光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双衍射伤害加成 \\ 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣技能≈重击> 共鸣效率（推荐效率120%以上）"},
  "漂泊者-女-衍射": {"source": "official", "sets": ["此间永驻之光"], "pageType": "new", "appfeng": ["此间永驻之光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双衍射伤害加成 \\ 衍射伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>共鸣技能≈重击> 共鸣效率（推荐效率120%以上）"},
  "漂泊者-男-湮灭": {"source": "official", "sets": ["沉日劫明"], "pageType": "old", "appfeng": ["沉日劫明"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/暴伤", "c3": "湮灭+湮灭", "c1": "攻击+攻击"}, "subs": "副词条：暴击暴伤＞攻击＞重击≈普攻＞解放＞其他"},
  "漂泊者-女-湮灭": {"source": "official", "sets": ["沉日劫明"], "pageType": "old", "appfeng": ["沉日劫明"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/暴伤", "c3": "湮灭+湮灭", "c1": "攻击+攻击"}, "subs": "副词条：暴击暴伤＞攻击＞重击≈普攻＞解放＞其他"},
  "卜灵": {"source": "official", "sets": ["隐世回光"], "pageType": "new", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "治疗效果加成", "c3": "共鸣效率+攻击 / 攻击", "c1": "攻击"}, "subs": "共鸣效率>攻击（推荐效率200%以上）"},
  "灯灯": {"source": "official", "sets": ["彻空冥雷"], "pageType": "new", "appfeng": ["彻空冥雷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双导电伤害加成 \\ 导电伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击百分比>共鸣解放>固定攻击力>共鸣效率（推荐效率115%以上）"},
  "秧秧": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["啸谷长风"], "match": "diverge", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/暴伤", "c3": "气动伤害/攻击*2", "c1": "攻击+攻击"}, "subs": "副词条：保证共鸣效率170%，暴击/暴伤＞攻击＞大招＞其他"},
  "釉瑚": {"source": "official", "sets": ["隐世回光"], "pageType": "old", "appfeng": ["凝夜白霜"], "match": "diverge", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "治疗效果加成", "c3": "共鸣效率+共鸣效率/攻击", "c1": "攻击力＋攻击力"}, "subs": "副词条：共鸣效率＞攻击百分比＞攻击力＞共鸣技能伤害加成＞其他"},
  "白芷": {"source": "official", "sets": ["隐世回光"], "pageType": "old", "appfeng": ["隐世回光"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "治疗加成/生命", "c3": "共鸣效率/生命*2", "c1": "生命+生命"}, "subs": "副词条：推荐共鸣效率达到210%，共鸣效率＞生命＞其他"},
  "炽霞": {"source": "official", "sets": ["熔山裂谷"], "pageType": "new", "appfeng": ["熔山裂谷"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双热熔伤害加成 \\ 热熔伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害>共鸣技能≈共鸣解放> 共鸣效率（推荐效率110%以上）"},
  "散华": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["轻云出月"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/暴伤", "c3": "冰伤+冰伤/攻击", "c1": "攻击+攻击"}, "subs": "副词条：共鸣效率推荐达到130%，双暴＞攻击＞重击＞其他"},
  "秋水": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["轻云出月"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/暴伤", "c3": "共鸣效率+攻击", "c1": "攻击/任意"}, "subs": "副词条：推荐共鸣效率达到180%，共鸣效率180%>其他"},
  "丹瑾": {"source": "official", "sets": ["沉日劫明"], "pageType": "new", "appfeng": ["沉日劫明"], "match": "consistent", "cost": {"alloc": "毕业：43311", "c4": "暴击 \\ 暴击伤害", "c3": "双湮灭伤害加成 \\ 湮灭伤害加成+攻击", "c1": "攻击"}, "subs": "暴击=暴击伤害＞攻击>重击> 共鸣效率"},
  "莫特斐": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["轻云出月"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "暴击/攻击", "c3": "热熔/攻击+共鸣效率/热熔", "c1": "攻击/任意"}, "subs": "副词条：推荐共鸣效率达到160%，暴伤/暴击＞攻击＞其他"},
  "渊武": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["彻空冥雷"], "match": "diverge", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "防御力", "c3": "共鸣效率*2", "c1": "防御力/任意"}, "subs": "副词条：共鸣效率＞防御＞其他"},
  "桃祈": {"source": "official", "sets": ["轻云出月"], "pageType": "old", "appfeng": ["轻云出月"], "match": "consistent", "cost": {"alloc": "老格式（无「COST分配」行，见毕业配装）", "c4": "防御", "c3": "共鸣效率＞防御/湮灭", "c1": "防御/任意"}, "subs": "副词条：推荐共鸣效率达到230%，防御＞共鸣解放加成＞其他"},
};
