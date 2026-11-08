
    // ============================================================
    // 一、数据层
    // ============================================================
    // 角色基础面板（90级，来自角色档案）
    const CHARS = window.DATA_CHARS;   // 只读源文件
    // 基础攻击 = 角色90级白值 + 武器90级白值（数据来源：鸣潮wiki目录 角色/武器档案）
    // zan 438+588=1026 ｜ fei 420+500=920 ｜ shou 350+412.5=762.5
    // 基础攻击改为动态计算：whiteAtkOf(chr) = CHARS[chr].atk + wpOf(chr).white（换武器实时变化）
    const CHAR_TAG = { zan: "rt-zan", fei: "rt-fei", shou: "rt-shou", chun: "rt-chun", lok: "rt-lok", jin: "rt-jin", zhe: "rt-zhe", qing: "rt-zan", da: "rt-fei", mo: "rt-shou" };

    // ============================================================
    // 配队槽位（可自由切换 主C / 副C1 / 副C2）
    // ============================================================
    const TEAM = { main: "zan", sub1: "shou", sub2: "fei" };
    const ROLE_LABEL = { main: "主C", sub1: "副C1", sub2: "副C2" };
    function teamKeys() {
      const k = [TEAM.main, TEAM.sub1, TEAM.sub2].filter(Boolean);
      k.forEach(ensureChar);      // 确保全部已注册（支持 CHAR_DB 全量角色）
      return k;
    }
    function teamLabel() { return teamKeys().map(k => (CHARS[k] || {}).name || k).join("+"); }
    // ============================================================
    // 声骸系统（主/副词条 + 套装效果），来自 合鸣效果_Resonance.json 与配装说明书
    // 常驻（装备即生效）：主词条、副词条、2件套；触发型（战斗内触发）：5件套/3件套
    // ============================================================
    // ============================================================
    // 声骸插槽制（2026-11-08 改造，取代旧的 c1a/c1b/c3a/c3b/c4 写死部位）
    //   5 个槽，每槽 { star, main, subs[] }，总星数 ≤ 12
    //   主词条池按星级取：1★ → ECHO_MAIN.c1 ｜ 3★ → ECHO_MAIN.c3 ｜ 4★ → ECHO_MAIN.c4
    //   每槽还有官方固定的「第二主条」：4★ +150 攻击 ｜ 3★ +100 攻击 ｜ 1★ +2280 生命
    //   （来源：官方「第二主音」规则——4C 必为 150 攻击、3C 必为 100 攻击、1C 必为 2280 生命；
    //     主词条数值见 data/枚举-声骸.js，可在「源数据修改」里改）
    // ============================================================
    const ECHO_MAIN = window.DATA_ECHO_MAIN;   // 只读源文件
    // 副词条 8 档数值表（来源：全品质声骸副词条档位表 / 17173 声骸基本知识讲解）
    // 同一档位的 攻击% 与 技能类型增伤 同步；暴击/爆伤 独立成组
    const SUB_TIERS = window.DATA_SUB_TIERS;   // 只读源文件
    const SUB_ATK_FLAT = window.DATA_SUB_ATK_FLAT || [60, 50, 40, 30];  // 固定攻击只有 4 档
    const SUB_DEFAULT_TIER = 7;  // 默认 ⑦档（对齐 Excel 口径：暴40 / 爆80 / 攻20 / 技能30）
    const SUB_FIX_ATK = 50;      // 固定攻击的旧口径默认值（老配置没写档位时按 50 算，保持数字不变）
    // 副词条种类（数值由档位决定）
    const ECHO_SUB = window.DATA_ECHO_SUB;   // 只读源文件

    const ECHO_SLOT_COUNT = 5;      // 固定 5 个声骸槽
    const ECHO_STAR_MAX = 12;      // 总星数上限
    const STAR_OPTIONS = [1, 3, 4];   // 游戏里没有 2C，只有 1/3/4
    const STAR_SECOND_MAIN = { 1: { atk: 0, hp: 2280 }, 3: { atk: 100, hp: 0 }, 4: { atk: 150, hp: 0 } };
    const STAR_LABEL = { 1: "1★", 3: "3★", 4: "4★" };

    function mainPoolOf(star) { return star === 4 ? ECHO_MAIN.c4 : (star === 3 ? ECHO_MAIN.c3 : ECHO_MAIN.c1); }
    function mainStatOf(star, key) { return (mainPoolOf(star) || []).find(x => x.k === key) || null; }
    function secondMainOf(star) { return STAR_SECOND_MAIN[star] || { atk: 0, hp: 0 }; }
    function cfgSlots(cfg) { return (cfg && Array.isArray(cfg.slots)) ? cfg.slots : []; }
    function totalStars(cfg) { return cfgSlots(cfg).reduce((a, s) => a + (s.star || 0), 0); }
    function slotFixAtkSum(cfg) { return cfgSlots(cfg).reduce((a, s) => a + (secondMainOf(s.star).atk || 0), 0); }
    function slotFlatLifeSum(cfg) { return cfgSlots(cfg).reduce((a, s) => a + (secondMainOf(s.star).hp || 0), 0); }

    // 默认 5 槽（1★×2 攻 + 3★×2 属性增伤 + 4★×1 爆伤；等价于改造前的标准配装）
    function defaultSlots(elem) {
      const e = elem || "衍射";
      return [
        { star: 1, main: "攻击%", subs: [] },
        { star: 1, main: "攻击%", subs: [] },
        { star: 3, main: e + "增伤", subs: [] },
        { star: 3, main: e + "增伤", subs: [] },
        { star: 4, main: "暴击伤害", subs: [] }
      ];
    }

    function subTierOf(chr, sk) {
      const cfg = ECHO_CONFIG[chr] || {};
      if (typeof sk === "object" && sk && sk.t) return sk.t;
      return cfg.subTier || SUB_DEFAULT_TIER;
    }
    function subKeyOf(sk) { return (typeof sk === "string") ? sk : (sk && sk.k); }
    // 设置第 si 槽第 i 条副词条的档位
    function setSubTier(si, i, t) {
      const cfg = ECHO_CONFIG[echoCur];
      const s = cfgSlots(cfg)[si]; if (!s) return;
      const arr = s.subs || (s.subs = []);
      const cur = arr[i]; if (cur === undefined) return;
      arr[i] = { k: subKeyOf(cur), t: parseInt(t) || (cfg.subTier || SUB_DEFAULT_TIER) };
      renderEchoPanel(); recalc();
    }
    // 删除第 si 槽第 i 条副词条
    function removeEchoSub(si, i) {
      const s = cfgSlots(ECHO_CONFIG[echoCur])[si]; if (!s) return;
      (s.subs || []).splice(i, 1);
      renderEchoPanel(); recalc();
    }
    // 换槽位星级（总星数超 12 时拒绝，并把下拉还原）
    function setSlotStar(si, star) {
      const cfg = ECHO_CONFIG[echoCur];
      const s = cfgSlots(cfg)[si]; if (!s) return;
      const st = parseInt(star) || 1;
      const tot = totalStars(cfg) - (s.star || 0) + st;
      if (tot > ECHO_STAR_MAX) {
        alert("总星数不能超过 " + ECHO_STAR_MAX + " ★（改这一槽会变成 " + tot + "★）");
        renderEchoPanel(); return;
      }
      s.star = st;
      if (!mainStatOf(st, s.main)) s.main = ((mainPoolOf(st) || [])[0] || {}).k || "";
      renderEchoPanel(); recalc();
    }
    // 换槽位主词条
    function setSlotMain(si, key) {
      const s = cfgSlots(ECHO_CONFIG[echoCur])[si]; if (!s) return;
      s.main = key;
      renderEchoPanel(); recalc();
    }

    // 取某副词条在指定档位下的数值
    //   攻击固定只有 4 档（60/50/40/30）；老配置没写档位（字符串）时按 50 算，保证历史数字不变
    function subValue(k, tier) {
      const T = SUB_TIERS[(tier || SUB_DEFAULT_TIER) - 1] || SUB_TIERS[SUB_DEFAULT_TIER - 1];
      if (k === "暴击率") return T.crit;
      if (k === "暴击伤害") return T.cdm;
      if (k === "攻击%") return T.atk;
      if (k === "生命%") return T.hp;
      if (k === "防御%") return T.def;
      if (k === "共鸣效率") return T.er;
      if (k === "生命固定") return T.hpFlat;
      if (k === "攻击固定") {
        const v = SUB_ATK_FLAT[(tier || 0) - 1];
        return (v === undefined) ? SUB_FIX_ATK : v;
      }
      if (k && k.endsWith("增伤")) return T.skill;
      return 0;
    }
    // 该词条有多少档（固定攻击 4 档，其余 8 档）
    function subTierCount(k) { return (k === "攻击固定") ? SUB_ATK_FLAT.length : SUB_TIERS.length; }
    // 某词条的档位显示文案
    function subTierLabel(k, n) {
      if (k === "攻击固定" || k === "生命固定") return "+" + subValue(k, n);
      const T = SUB_TIERS[n - 1];
      return T.n + " " + ((subValue(k, n) || 0) * 100).toFixed(1) + "%";
    }
    // 旧常量保留给「源数据修改」导出用；计算已改为按槽星级逐槽累加（见 echoBonus）
    const ECHO_FIX_ATK = 350; // 标准配装第二主条合计 = 4★150 + 3★100×2
    // 套装效果（真实，衍射相关为主）
    const ECHOES = window.DATA_ECHOES;   // 只读源文件
    // __DEL__
    // ============================================================
    // 武器库（自动解析自《鸣潮wiki目录/鸣潮武器/*.md》，48 把 5★；白值/副词条精确，谐振按档案数值列解析）
    // 字段：n名称 / s星级 / w白值 / k副词条类型 / v副词条数值 / r谐振{阶:{atk,crit,cdm,deep,defIgnore,elem{},skill{}}}
    // ============================================================
    const WEAPON_DB = window.DATA_WEAPON_DB;   // 只读源文件
    // ============================================================
    // 4C 首位声骸库（首位加成 + 声骸技能），与「套装 → 可用 4C」映射
    // 数据来源：声骸4c_Echoes_COST4.json（首位效果）+ 官方/社区 wiki（套装归属）
    // ============================================================
    const ECHO_4C_DB = window.DATA_ECHO_4C_DB;   // 只读源文件
    const ECHO_3C_DB = window.DATA_ECHO_3C_DB;   // 只读源文件
    const SET_4C = window.DATA_SET_4C;   // 只读源文件
    const SET_3C = window.DATA_SET_3C;   // 只读源文件

    // ============================================================
    //  【可折叠模块】点标题栏收起 / 展开，状态记忆在 localStorage
    // ============================================================
    const FOLD_KEY = "ww_fold_v1";
    function foldState() {
      try { return JSON.parse(localStorage.getItem(FOLD_KEY) || "{}"); } catch (e) { return {}; }
    }
    function applyFold() {
      const st = foldState();
      document.querySelectorAll(".card.collapsible").forEach(function (c) {
        if (!c.id) return;
        if (st[c.id]) c.classList.add("collapsed"); else c.classList.remove("collapsed");
      });
    }
    function toggleCard(id) {
      const c = document.getElementById(id);
      if (!c) return;
      const st = foldState();
      const now = !c.classList.contains("collapsed");
      c.classList.toggle("collapsed", now);
      st[id] = now;
      try { localStorage.setItem(FOLD_KEY, JSON.stringify(st)); } catch (e) { }
    }

    // 取当前角色实际使用的首位声骸（默认取专配；可用面板切换；列表按当前套装过滤）
    // 手写精配库 ECHO_4C 用拼音 key；中文名角色需先映射回拼音
    function echo4cKeyOf(chr) {
      if (ECHO_4C[chr]) return chr;                        // chr 本身就是拼音键
      for (const k in ECHO_4C) {                            // 用中文名反查（CHARS[k].name 是中文名）
        if (CHARS[k] && CHARS[k].name === chr) return k;
      }
      return null;
    }
    function first4cOf(chr) {
      const cfg = ECHO_CONFIG[chr] || {};
      const k = echo4cKeyOf(chr);
      const base = k ? ECHO_4C[k] : null;
      const nm = cfg.first4c;
      // 面板未显式切换时 → 用精校配置（含 skill 加成）
      if (!nm || (base && nm === base.name)) return base || ECHO_4C_DB[0];
      // 依次在 4C 库、3C 库查找（3C 也存进 cfg.first4c，调用点无需改动）
      const d = ECHO_4C_DB.find(x => x.name === nm) || ECHO_3C_DB.find(x => x.name === nm);
      return d || base || ECHO_4C_DB[0];
    }
    // 当前套装可用的 4C 列表（未定义则返回全部）
    function first4cList(chr) {
      const cfg = ECHO_CONFIG[chr] || {};
      const allow4 = SET_4C[cfg.set] || [];
      const allow3 = SET_3C[cfg.set] || [];
      const pick = (db, allow) => allow.map(n => db.find(x => x.name === n)).filter(Boolean);
      const l4 = allow4.length ? pick(ECHO_4C_DB, allow4) : ECHO_4C_DB.slice();
      const l3 = allow3.length ? pick(ECHO_3C_DB, allow3) : [];
      const list = l4.concat(l3);
      return list.length ? list : ECHO_4C_DB.slice();
    }

    // 取当前角色武器（默认专武；可在声骸面板切换为同类型任意 5★ 武器）
    function charWType(chr) { return (CHARS[chr] && CHARS[chr].wtype) || ""; }
    function wpOf(chr) {
      const cfg = ECHO_CONFIG[chr] || {};
      const base = WEAPONS[chr] || {};
      const wt = charWType(chr);
      const list = (typeof WEAPON_DB !== "undefined" && WEAPON_DB[wt]) || [];
      const nm = cfg && cfg.weaponName;
      if (!nm || nm === base.name || !list.length) return base;   // 默认专武
      const w = list.find(x => x.n === nm);
      if (!w) return base;
      const SUBNAME = { crit: "暴击率", cdm: "暴击伤害", atkStat: "攻击力%", er: "共鸣效率", hp: "生命值" };
      return {
        name: w.n, star: w.s, white: w.w,
        crit: w.k === "crit" ? w.v : 0,
        cdm: w.k === "cdm" ? w.v : 0,
        atkPct: w.k === "atkStat" ? w.v : 0,
        reso: w.reso || w.r || {},     // 新库字段 reso；兼容旧 r
        desc: `${w.s}★ ${wt} · 副词条 ${SUBNAME[w.k] || w.k} +${(w.v * 100).toFixed(1)}%（谐振按档案解析）`
      };
    }
    // 基础攻击 = 角色90级白值 + 当前武器90级白值（换武器实时变化）
    function whiteAtkOf(chr) {
      const c = CHARS[chr] || {}, w = wpOf(chr) || {};
      return (c.atk || 0) + (w.white || 0);
    }

    // 4C 声骸（只做用到的：梦魇·哀声鸷，赞菲守衍射/光噪适用）
    const ECHO_4C = window.DATA_ECHO_4C;   // 只读源文件
    // ============================================================
    // 每个角色的声骸配置（插槽制）
    //   slots: 5 个槽 [{star, main, subs:[词条 或 {k,t}]}...]，总星数 ≤ 12
    //   fixedAtk = 是否计入各槽「第二主条」（4★+150攻 / 3★+100攻 / 1★+2280生命）
    //   其余：set / first4c / echo4c / weaponName / weapon / chain / subTier / harm*
    // ============================================================
    const ECHO_CONFIG = {
      "漂泊者-衍射": {
        set: "cjyd",
        // 2026-11-08 按用户截图逐件录入：无归的谬误(4★) / 磐石守卫(3★) / 坚岩斗士(3★) / 呼咻咻(1★) / 鸣咻咻(1★)
        slots: [
          {
            star: 4, main: "暴击伤害", subs: [
              { k: "暴击率", t: 3 }, { k: "攻击%", t: 4 }, { k: "共鸣解放增伤", t: 5 }, { k: "防御%", t: 3 }, { k: "暴击伤害", t: 6 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "攻击%", t: 6 }, { k: "共鸣技能增伤", t: 4 }, { k: "暴击率", t: 8 }, { k: "暴击伤害", t: 5 }, { k: "攻击固定", t: 3 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "共鸣技能增伤", t: 5 }, { k: "暴击率", t: 3 }, { k: "防御%", t: 5 }, { k: "暴击伤害", t: 5 }, { k: "共鸣解放增伤", t: 5 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "攻击固定", t: 3 }, { k: "攻击%", t: 5 }, { k: "暴击率", t: 8 }, { k: "暴击伤害", t: 3 }, { k: "共鸣技能增伤", t: 6 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "攻击%", t: 5 }, { k: "生命固定", t: 4 }, { k: "暴击率", t: 3 }, { k: "暴击伤害", t: 7 }, { k: "攻击固定", t: 1 }]
          }
        ],
        fixedAtk: true, weaponName: "千古洑流", weapon: 5, echo4c: true, chain: 0
      },
      zan: {
        set: "yongzhu",
        // 2026-11-08 按用户截图逐件录入：荣光节使(3★) / 凝水贵胄(3★) / 梦魇·哀声鸷(4★) / 雷鬃狼(1★) / 幽翎火(1★)
        slots: [
          {
            star: 4, main: "暴击率", subs: [
              { k: "生命%", t: 3 }, { k: "重击增伤", t: 5 }, { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 2 }, { k: "攻击%", t: 5 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "攻击%", t: 5 }, { k: "暴击伤害", t: 1 }, { k: "暴击率", t: 3 }, { k: "生命%", t: 7 }, { k: "重击增伤", t: 4 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 1 }, { k: "生命%", t: 8 }, { k: "重击增伤", t: 3 }, { k: "攻击%", t: 3 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "重击增伤", t: 7 }, { k: "暴击率", t: 8 }, { k: "攻击%", t: 3 }, { k: "暴击伤害", t: 1 }, { k: "共鸣技能增伤", t: 6 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "攻击%", t: 3 }, { k: "攻击固定", t: 4 }, { k: "暴击伤害", t: 8 }, { k: "重击增伤", t: 5 }, { k: "暴击率", t: 7 }]
          }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      fei: {
        set: "qingyun",
        // 2026-11-08 按用户截图逐件录入：无常凶鹭(4★) / 雪鬃狼(3★) / 车刃镰(3★) / 冷凝棱镜(1★) / 呼咻咻(1★)
        slots: [
          {
            star: 4, main: "暴击伤害", subs: [
              { k: "共鸣技能增伤", t: 5 }, { k: "暴击率", t: 5 }, { k: "生命%", t: 6 }, { k: "共鸣解放增伤", t: 3 }, { k: "暴击伤害", t: 8 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "生命%", t: 7 }, { k: "暴击伤害", t: 1 }, { k: "暴击率", t: 2 }, { k: "共鸣技能增伤", t: 7 }, { k: "共鸣解放增伤", t: 5 }]
          },
          {
            star: 3, main: "衍射增伤", subs: [
              { k: "暴击伤害", t: 8 }, { k: "生命%", t: 5 }, { k: "共鸣效率", t: 4 }, { k: "攻击固定", t: 3 }, { k: "暴击率", t: 7 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "重击增伤", t: 4 }, { k: "暴击伤害", t: 6 }, { k: "暴击率", t: 6 }, { k: "攻击%", t: 5 }, { k: "生命固定", t: 8 }]
          },
          {
            star: 1, main: "攻击%", subs: [
              { k: "暴击伤害", t: 5 }, { k: "暴击率", t: 7 }, { k: "生命固定", t: 4 }, { k: "普攻增伤", t: 3 }, { k: "重击增伤", t: 6 }]
          }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      shou: {
        set: "yinshi",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      // 椿：按说明书 v3.2 规则（0链1阶·普攻主C）推得——沉日劫明 / 首位梦魇·无冠者 / 4★暴击 + 3★一攻一湮灭 + 1★双攻
      //     副词条 暴6 爆6 攻3 普攻4 固攻1（⑦档 → 暴41.4/爆82.8/攻21.3/普攻28.4/固攻50）
      chun: {
        set: "chenri",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
          { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "普攻增伤", "普攻增伤"] },
          { star: 3, main: "湮灭增伤", subs: ["暴击率", "暴击伤害", "普攻增伤", "普攻增伤"] },
          { star: 4, main: "暴击率", subs: ["攻击%", "攻击%", "攻击%", "攻击固定"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
      },
      // 洛可可：轻云出月（延奏给主C攻击+22.5%）/ 首位梦魇·无常凶鹭
      lok: {
        set: "qingyun",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "湮灭增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "湮灭增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      // 今汐：按 v3.2 规则（0链1阶·共鸣技能主C）—— 浮星祛暗 / 首位无归的谬误 / 4★爆伤 + 3★一攻一衍射 + 1★双攻
      //     副词条 暴6 爆6 攻3 技能4 固攻1（⑦档）
      jin: {
        set: "fuxing",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击率", "暴击伤害"] },
          { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "共鸣技能增伤", "共鸣技能增伤"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "共鸣技能增伤", "共鸣技能增伤"] },
          { star: 4, main: "暴击伤害", subs: ["攻击%", "攻击%", "攻击%", "攻击固定"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
      },
      // 折枝（副C2·协同/共鸣技能辅助）：轻云出月 + 首位鸣钟之龟
      zhe: {
        set: "qingyun",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "冷凝增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "冷凝增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      // 清宵（气动·集谐主C）：清邪荡煞之心 / 首位天傀劫煞 / 4★爆伤 + 3★一属一攻 + 1★双攻
      // 毕业面板配比（⑦档 暴击6.9%/爆伤13.8%/攻击7.1%）：暴击×6 + 爆伤×6 + 攻击%×12 + 攻击固定×1
      qing: {
        set: "qingxie",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
          { star: 3, main: "气动增伤", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
          { star: 3, main: "攻击%", subs: ["暴击率", "暴击伤害", "暴击伤害", "攻击%", "攻击%"] },
          { star: 4, main: "暴击伤害", subs: ["暴击率", "暴击率", "暴击伤害", "攻击%", "攻击固定"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
      },
      // 达妮娅（集谐核心副C）：剪心辑梦之影 / 首位共鸣回响·达妮娅（原写「迷胧幻蛾」，3C、无首位效果，已更正）
      da: {
        set: "jianxin",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "热熔增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "热熔增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
      },
      // 莫宁（偏谐加速奶妈）：隐世回光
      mo: {
        set: "yinshi",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "热熔增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "热熔增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, subTier: 7
      }
    };
    // 2026-11-08：三把武器按用户截图显式指定（literal 里批量替换会误伤，这里点名设置）

    ECHO_CONFIG.zan.weaponName = "焰光裁定";
    ECHO_CONFIG.zan.weapon = 1;
    ECHO_CONFIG.fei.weaponName = "和光回唱";
    ECHO_CONFIG.fei.weapon = 1;
    if (ECHO_CONFIG["漂泊者-衍射"]) { ECHO_CONFIG["漂泊者-衍射"].weaponName = "千古洑流"; ECHO_CONFIG["漂泊者-衍射"].weapon = 5; }
    // 角色的默认专武（只存名字，数据从 WEAPON_DB 取；不再手写数据）
    const WEAPONS = (function () {
      const DEF_WN = {
        zan: "焰光裁定", fei: "和光回唱", chun: "裁春", lok: "万物持存的注释", qing: "云琅",
        da: "赝作的矮星", mo: "宙算仪轨", jin: "时和岁稔", zhe: "掣傀之手", shou: "星序协响",
        "心": "玉阙玄华", xin: "玉阙玄华", "锁暝": "沉冥", suo: "沉冥"
      };
      const o = {};
      const pick = (nm) => {
        for (const t in WEAPON_DB) {
          const w = (WEAPON_DB[t] || []).find(x => x.n === nm);
          if (w) return {
            name: w.n, type: t, star: w.s, white: w.w,
            crit: w.k === "crit" ? w.v : 0,
            cdm: w.k === "cdm" ? w.v : 0,
            atkPct: w.k === "atkStat" ? w.v : 0,
            reso: w.reso || w.r || {}
          };
        }
        return null;
      };
      for (const k in DEF_WN) { const v = pick(DEF_WN[k]); if (v) o[k] = v; }
      return o;
    })();

    // ============================================================
    // 全量数据库（自动生成自 鸣潮wiki目录 + 鸣潮Wiki数据）
    //   CHAR_DB: 全部角色（白值/属性/武器类型/突破）
    //   WEAPON_DB: 全部武器（白值/副词条，按武器类型分 5 组）
    //   SET_DB: 全部声骸套装（2/5件效果）
    //   SKILLS_DB: 全部角色技能倍率（Lv10）
    // ============================================================
    const CHAR_DB = window.DATA_CHAR_DB;   // 只读源文件
    const SKILLS_DB = window.DATA_SKILLS_DB;   // 只读源文件
    // 预设声骸模板（下拉选择自动填入，可再手动修改；可增删自定义模板）
    // 基于《主C声骸配装计算说明书 v3.2》：1★×2=攻击%、3★×2=属性增伤、4★=暴击/爆伤、副词条按说明
    let ECHO_PRESETS = [
      {
        id: "preset_zanyongzhu", name: "赞妮·此间永驻之光(毕业推荐)", forChr: "zan",
        set: "yongzhu",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] },
          { star: 4, main: "暴击率", subs: ["暴击率", "暴击伤害", "攻击%", "重击增伤"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      {
        id: "preset_feiyongzhu", name: "菲比·轻云出月(辅助)", forChr: "fei",
        set: "qingyun",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击伤害", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      },
      {
        id: "preset_shouqingyun", name: "守岸人·隐世回光(辅助)", forChr: "shou",
        set: "yinshi",
        slots: [
          { star: 1, main: "攻击%", subs: ["暴击率", "暴击伤害"] },
          { star: 1, main: "攻击%", subs: ["暴击率", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击伤害", "攻击%"] },
          { star: 3, main: "衍射增伤", subs: ["暴击率"] },
          { star: 4, main: "暴击率", subs: ["暴击伤害"] }
        ],
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0
      }
    ]

    // ============================================================
    // 技能知识库（完整段位 · Lv10 真实倍率，来自鸣潮Wiki数据/角色_Characters.json）
    // 每项: id(下拉值) / code(段位简写) / name / type(伤害类型·按技能) / elem(属性·按属性) / mult(倍率%) / tag
    // ============================================================
    // ============================================================
    // 技能库：由 ensureChar() 从源文件 data/角色-技能.js（DATA_SKILLS_DB）动态填充
    // 不再手写；技能 id 直接使用源文件的 code（各角色按各自命名，不做统一）
    // ============================================================
    const DATA_SKILLS_RAW = window.DATA_SKILLS || {};   // 已弃用（保留引用兼容）
    const SKILLS = {};                                  // 由 ensureChar 填充

    // Buff 库：触发者(chr) + 触发技能(skill) + 持续时间(sec) + 乘区(zone) + 数值(value)
    // zone: atk(基础攻击%) dmg(增伤区-全伤) elem(增伤区-衍射) skill(增伤区-技能类型)
    //        deep(加深区) vuln(易伤区) crit(暴击率) cdm(爆伤) res(减抗/抗性) mult(倍率区)
    const BUFFS = window.DATA_BUFFS;   // P2c：数据已搬到 data\增益-BUFFS.js

    // 椿·循环轴 —— 源自《赞菲守_珂折守_椿洛守伤害对比.xlsx》「椿洛守(椿)」O21 单元格：
    //   6链椿循环轴：变奏，下落攻击，AAA转圈20转(无第五段)，Q闪E1，变奏，一日花，E1，R，AAA转圈15圈(无第5段)，E1，永生花，AAA转圈15圈(第五段)，E2，延奏
    // 说明：按【全0链】录入 —— 省略 6 链专属"永生花"；转圈段用自定义倍率列区分 20转/15转；
    //       并插入守岸人(星域/延奏)与洛可可(解放/延奏)技能，使队友 buff 按真实时序生效。
    // 今汐·循环轴 —— 源自《赞菲守_珂折守_椿洛守伤害对比.xlsx》「今折守(今)」Q3：
    //   #变奏，E2，AAAQ，E3，A，喷，变奏，E2，AAA，E3，A，R，喷。
    //   （原始描述：守AAA，折RAAA，守AZQR协奏，今变奏E2，折变奏EA，今AAAQE3,A喷，折E1E2，守E，折E3QEZ，今变奏E2AAAE3AR喷，守变奏，守AAA循环）
    // 清宵 + 达妮娅 + 莫宁 · 循环轴（源自库街区 wiki 官方定位轴）
    //   【莫宁】AAA-Z-EAAA-Z-R-Q ｜ 【达妮娅】A(变奏)-E-R-EE-AAAA-R-Q ｜ 【清宵】E-AA-E-跳E-F-Z-AAAA-Z-R-Q
    //   （A=普攻 E=共鸣技能 R=共鸣解放 Q=声骸 Z=重击 F=处决）


    const DEFAULT_AXIS_JIN = [
      // ===== 启动：守AAA → 折RAAA → 守AZQR协奏 =====
      { t: 0.0, chr: "shou", skill: "a1", note: "守岸人·普攻1" },
      { t: 0.4, chr: "shou", skill: "a2", note: "守岸人·普攻2" },
      { t: 0.8, chr: "shou", skill: "a3", note: "守岸人·普攻3" },
      { t: 1.4, chr: "zhe", skill: "r1", note: "折枝·共鸣解放·墨鹤(协同叠韶光)" },
      { t: 2.2, chr: "zhe", skill: "a01", note: "折枝·普攻1" },
      { t: 2.6, chr: "zhe", skill: "a02", note: "折枝·普攻2" },
      { t: 3.0, chr: "zhe", skill: "a03", note: "折枝·普攻3" },
      { t: 3.6, chr: "shou", skill: "z1", note: "守岸人·重击" },
      { t: 4.2, chr: "shou", skill: "q", note: "守岸人·声骸技能" },
      { t: 4.8, chr: "shou", skill: "r1", note: "守岸人·解放(星域:暴击+12.5/爆伤+25)" },
      { t: 5.8, chr: "shou", skill: "延1", note: "守岸人·协奏延奏(全伤加深15%·触发隐世回光+星序)" },
      // ===== 第一喷 =====
      { t: 6.4, chr: "jin", skill: "变1", note: "今汐·变奏·蟠龙清辉" },
      { t: 7.0, chr: "jin", skill: "e11", note: "今汐·E2 神霓飞芒(进乘岁凌霄)" },
      { t: 8.0, chr: "zhe", skill: "变1", note: "折枝·变奏" },
      { t: 8.6, chr: "zhe", skill: "e01", note: "折枝·共鸣技能" },
      { t: 9.2, chr: "zhe", skill: "a01", note: "折枝·普攻" },
      { t: 10.0, chr: "jin", skill: "e21", note: "今汐·凌霄普攻1" },
      { t: 10.4, chr: "jin", skill: "e22", note: "今汐·凌霄普攻2" },
      { t: 10.8, chr: "jin", skill: "e23", note: "今汐·凌霄普攻3" },
      { t: 11.4, chr: "jin", skill: "q", note: "今汐·声骸技能" },
      { t: 12.2, chr: "jin", skill: "e31", note: "今汐·E3 逐天取月" },
      { t: 13.2, chr: "jin", skill: "a1", note: "今汐·普攻" },
      { t: 13.8, chr: "jin", skill: "e42", res: 50, note: "今汐·E4 惊龙破空·喷①" },
      // ===== 过渡（折枝续协同 / 守岸人补治疗）=====
      { t: 15.4, chr: "zhe", skill: "e01", note: "折枝·共鸣技能" },
      { t: 16.0, chr: "zhe", skill: "e02", note: "折枝·共鸣技能·进阶" },
      { t: 16.8, chr: "shou", skill: "e01", note: "守岸人·共鸣技能(治疗·触发隐世回光+星序)" },
      { t: 17.6, chr: "zhe", skill: "e02", note: "折枝·E3" },
      { t: 18.4, chr: "zhe", skill: "q", note: "折枝·声骸技能" },
      { t: 19.2, chr: "zhe", skill: "e01", note: "折枝·E" },
      { t: 19.8, chr: "zhe", skill: "z01", note: "折枝·重击" },
      // ===== 第二喷 =====
      { t: 20.6, chr: "jin", skill: "变1", note: "今汐·变奏" },
      { t: 21.2, chr: "jin", skill: "e11", note: "今汐·E2 神霓飞芒" },
      { t: 22.2, chr: "jin", skill: "e21", note: "今汐·凌霄普攻1" },
      { t: 22.6, chr: "jin", skill: "e22", note: "今汐·凌霄普攻2" },
      { t: 23.0, chr: "jin", skill: "e23", note: "今汐·凌霄普攻3" },
      { t: 23.6, chr: "jin", skill: "e31", note: "今汐·E3 逐天取月" },
      { t: 24.6, chr: "jin", skill: "a1", note: "今汐·普攻" },
      { t: 25.2, chr: "jin", skill: "r1", note: "今汐·共鸣解放" },
      { t: 26.2, chr: "jin", skill: "e42", res: 50, note: "今汐·E4 惊龙破空·喷②" },
      { t: 27.8, chr: "shou", skill: "e41", note: "守岸人·变奏(回循环)" }
    ];



    // 默认输出轴：赞菲守 27 秒循环（时间坐标，秒）—— 赞妮终夜轴按真实前后摇填写
    // 赞妮终夜轴(取消下劈, 段长3.667s): Z1出伤+0.4s / Z2左抡+0.867s / Z3右抡+2.733s / Z3下劈出伤+3.667s


    // ============================================================
    // 二、计算引擎
    // ============================================================
    // 防御区公式已内联到 Engine.Damage.hit（含武器破防），参数：(800+8×90) / [1592×(1−破防) + 800+8×90]

    // 伤害模型：对每个技能命中，取当前时刻所有生效 buff，叠加各乘区，得期望伤害


    function skillDef(chr, sid) {
      const list = SKILLS[chr] || [];
      const found = list.find(s => s.id === sid) || list.find(s => s.code === sid);
      if (!found) return { id: sid, name: sid, type: "其他", elem: "衍射", mult: 0, tag: "" };
      // 声骸技能（q）= 当前首位声骸的技能：倍率/属性/基准(生命/防御)都随首位声骸走
      if (sid === "q" && typeof first4cOf === "function") {
        const fe = first4cOf(chr);
        if (fe) {
          const qv = Array.isArray(fe.q) ? (fe.q[0] || 0) : (fe.q || 0);
          const kind = fe.qKind || (fe.hpScale ? "hp" : "atk");
          return Object.assign({}, found, {
            name: "声骸技能 · " + (fe.name || ""),
            mult: qv,
            elem: fe.elem || found.elem,
            scale: (kind === "hp" ? "life" : (kind === "def" ? "def" : "")),
            qName: fe.name || "",
          });
        }
      }
      return found;
    }

    // 计算某时刻某角色技能的单段期望伤害
    // 声骸常驻加成（主词条 + 副词条 + 2件套），返回并入各乘区的值
    // 首位效果属性加成：兼容 数字(单属性) 与 {属性:值} 两种形式，多属性时按角色属性取
    function firstElemOf(first, elem) {
      if (!first || !first.elem) return 0;
      if (typeof first.elem === "number") return first.elem;
      return first.elem[elem] || 0;
    }
    /* ============================================================
       echoBonus(chr, elem, type) —— 面板派生加成（不产生伤害）
       ------------------------------------------------------------
       输入 elem/type 只为「属性增伤 / 技能类型增伤」选对词条。
       返回：
         { atkPct, lifePct, flatLife, defPct, elem, skill, crit, cdm,
           fixAtk, erPct, gndeep, ... }
       来源按顺序叠加：
         1. 5 个声骸槽主词条（mainStatOf）
         2. 每槽第二主条（STAR_SECOND_MAIN：4★150攻/3★100攻/1★2280生命）
         3. 副词条（subValue；档位 SUB_TIERS）
         4. 套装 2 件（ECHOES.effect2）
         5. 套装 5 件（ECHOES.effect5，触发型不在这里）
         6. 首位声骸被动（first4cOf）
         7. 武器白值/副词条（wpOf）
       ★ 这里的结果会进 Engine.Damage.hit 的攻击/增伤/暴击区；
         套装 5 件的「触发型」buff 在 runSimulation 的 echoSetBuffs 里。
       ============================================================ */
    function echoBonus(chr, elem, type) {
      const cfg = ECHO_CONFIG[chr] || {};
      const r = { atkPct: 0, lifePct: 0, flatLife: 0, defPct: 0, elem: 0, skill: 0, crit: 0, cdm: 0, fixAtk: 0, erPct: 0, gndeep: 0, defIgnore: 0 };
      const slots = cfgSlots(cfg);
      // 主词条：按槽星级决定进入哪个乘区；同时累加该槽「第二主条」的固定攻/生命
      let slotFixAtk = 0, slotFlatLife = 0;
      for (const s of slots) {
        const sec = secondMainOf(s.star);
        slotFixAtk += sec.atk;
        slotFlatLife += sec.hp;
        const m = mainStatOf(s.star, s.main);
        if (!m) continue;
        if (m.k === "攻击%") r.atkPct += m.v;
        else if (m.k === "生命%") r.lifePct += m.v;
        else if (m.k === "暴击率") r.crit += m.v;
        else if (m.k === "暴击伤害") r.cdm += m.v;
        else if (m.elem && m.elem === elem) r.elem += m.v;   // 属性增伤，属性不符不计
      }
      // 副词条（5 个槽各自独立）
      for (const s of slots) {
        for (const sk of (s.subs || [])) {
          const k = (typeof sk === "string") ? sk : (sk && sk.k);
          if (!ECHO_SUB.find(x => x.k === k)) continue;
          const v = subValue(k, (typeof sk === "object" && sk && sk.t) ? sk.t : cfg.subTier);
          if (k === "攻击%") r.atkPct += v;
          else if (k === "攻击固定") r.fixAtk += v;
          else if (k === "生命%") r.lifePct += v;
          else if (k === "生命固定") r.flatLife += v;
          else if (k === "防御%") r.defPct += v;
          else if (k === "共鸣效率") r.erPct += v;      // 只影响循环手感，不进伤害乘区
          else if (k === "暴击率") r.crit += v;
          else if (k === "暴击伤害") r.cdm += v;
          else if (k === "重击增伤" && type === "重击") r.skill += v;
          else if (k === "普攻增伤" && type === "普攻") r.skill += v;
          else if (k === "共鸣技能增伤" && type === "共鸣技能") r.skill += v;
          else if (k === "共鸣解放增伤" && type === "共鸣解放") r.skill += v;
        }
      }
      // 2件套：衍射相关套装 +10% 属性增伤（仅当套装属性=角色属性）
      const set = ECHOES.find(x => x.id === cfg.set);
      // 2件套：套装属性 +10%（按角色/技能属性匹配，原来写死"衍射"）
      if (set && set.id !== "none" && set.p2 && elem && set.p2.includes(elem)) r.elem += 0.10;
      // 第二主条（固定攻 / 固定生命）：4★150攻 ｜ 3★100攻 ｜ 1★2280生命
      if (cfg.fixedAtk) { r.fixAtk += slotFixAtk; r.flatLife += slotFlatLife; }
      // 武器：副词条（白值在基础攻击区）+ 谐振效果（按所选武器的阶数）
      const wp = (typeof wpOf === "function") ? wpOf(chr) : WEAPONS[chr];
      if (wp && cfg.weapon) {
        const reso = (wp.reso && (wp.reso[cfg.weapon] || wp.reso[1])) || {};
        if (wp.cdm) r.cdm += wp.cdm;                          // 副词条爆伤
        if (wp.crit) r.crit += wp.crit;                       // 副词条暴击
        if (wp.atkPct) r.atkPct += wp.atkPct;                 // 副词条攻击%
        if (reso.atk) r.atkPct += reso.atk;                   // 谐振攻击%
        if (reso.crit) r.crit += reso.crit;                   // 谐振暴击
        if (reso.cdm) r.cdm += reso.cdm;                      // 谐振爆伤
        if (reso.gndeep) r.gndeep += reso.gndeep;             // 光噪加深（旧字段）
        if (reso.deep) r.gndeep += reso.deep;                 // 加深（新字段）
        if (reso.defIgnore) r.defIgnore = (r.defIgnore || 0) + reso.defIgnore;  // 破防
        if (reso.er) r.er = (r.er || 0) + reso.er;                        // 共鸣效率（影响循环，不进伤害乘区）
        if (reso.elem) {
          if (reso.elem[elem]) r.elem += reso.elem[elem];
          if (reso.elem.ALL) r.elem += reso.elem.ALL;      // 全属性伤害加成
        }
        if (reso.skill) {
          if (reso.skill[type]) r.skill += reso.skill[type];
          if (reso.skill.ALL) r.skill += reso.skill.ALL;
          // 声骸技能：技能 type 常为"声骸"，兼容
          if (type === "声骸" && reso.skill["声骸技能"]) r.skill += reso.skill["声骸技能"];
        }
        if (reso.skillE && (type === "普攻" || type === "重击")) r.skill += reso.skillE[0];
      }
      // 4C 声骸首位：衍射伤害+12%
      const ec4 = (typeof first4cOf === "function") ? first4cOf(chr) : ECHO_4C[chr];
      if (ec4 && cfg.echo4c && ec4.first) {
        { const _fe = firstElemOf(ec4.first, elem); if (_fe) r.elem += _fe; }
        if (ec4.first.skill && ec4.first.skill[type]) r.skill += ec4.first.skill[type];
      }
      return r;
    }

    // ============================================================
    //  武器谐振 buff：wpOf(chr).reso[阶].eff[] -> buff 记录
    //    eff：{z:zone, v:值, k?:属性/技能类型, trig?:触发, dur?:持续, ly?:层数, team?:1}
    //    · team:1 -> 全队生效；否则仅 owner（装该武器的角色）生效
    //    · k=="ALL" -> type:null（全属性/全类型，复用现有 zone 逻辑）
    // ============================================================
    function trigToSkill(trig) {
      if (!trig) return "任意";
      if (/普攻/.test(trig)) return "普攻";
      if (/重击/.test(trig)) return "重击";
      if (/共鸣解放|解放/.test(trig)) return "共鸣解放";
      if (/共鸣技能/.test(trig)) return "共鸣技能";
      if (/声骸技能/.test(trig)) return "声骸";
      if (/变奏技能|变奏/.test(trig)) return "变奏";
      if (/延奏技能|延奏/.test(trig)) return "延奏";
      if (/治疗/.test(trig)) return "治疗";
      if (/附加效应/.test(trig)) return "效应";
      return "任意";
    }
    // 「变奏技能或普攻」这类复合触发 → ["变奏","普攻"]
    function trigToTypes(trig) {
      if (!trig) return [];
      return String(trig).split(/或|\//).map(function (s) { return trigToSkill(s); })
        .filter(function (t) { return t && t !== "任意" && t !== "治疗" && t !== "效应"; });
    }
    /* ============================================================
       weaponResoBuffs() —— 武器谐振 buff（S1~S5）
       ------------------------------------------------------------
       返回 buff 数组，每条形如
         { id, name, zone, value, skill?, onlySkills?, disc?, ... }
       调用点：runSimulation 预加载阶段（不是每次命中重算）
       已处理：
         - 焰光裁定 defIgnore（赞妮专武）
         - 玉阙玄华 / 沉冥（心/锁暝）
         - ly 层数按最大层计入（东落/蜃影/骇行仍未逐层 ramp）
       ★ 武器白值/副词条不在这里，在 wpOf()/echoBonus()；
         这里只放「谐振文本产生的 buff」。
       ============================================================ */
    function weaponResoBuffs() {
      const out = [];
      for (const chr of Object.keys(CHARS)) {
        const cfg = ECHO_CONFIG[chr] || {};
        const wp = (typeof wpOf === "function") ? wpOf(chr) : null;
        if (!wp || !wp.reso) continue;
        const reso = wp.reso[cfg.weapon || 1] || wp.reso[1] || {};
        const _effSeen = new Map();   // 同一效果的多个触发方式合并，避免重复叠层
        (reso.eff || []).forEach((e, i) => {
          const isTeam = !!e.team;
          const trig = e.trig || "";
          const mult = (e.ly || 1);
          const val = e.v * mult;
          if (!e.z) return;
          const keyOk = (e.k && e.k !== "ALL") ? e.k : null;
          const _sig = [e.z, val, e.k || "", e.dur || "", isTeam ? 1 : 0].join("|");
          const _prev = _effSeen.get(_sig);
          const _tt = trigToTypes(trig);
          if (_prev) {
            _prev.triggerTypes = Array.from(new Set((_prev.triggerTypes || []).concat(_tt)));
            return;
          }
          // 无 dur 的「普攻/重击」类：限制到该技能类型（如焰光裁定「普攻无视防御」）
          const _onlyTypes = (e.onlyTypes && e.onlyTypes.length) ? e.onlyTypes
            : ((!e.dur && (e.z === "defIgnore" || e.z === "skilldeep")) ? trigToTypes(trig) : null);
          out.push({
            id: "wp:" + chr + ":" + i,
            owner: chr, team: isTeam, chr: chr,
            skill: trigToSkill(trig),
            onEffect: (/附加效应/.test(trig)) ? "*" : null,
            dur: e.dur || 999,
            zone: (e.z === "defIgnore" ? "def" : (e.z === "def" ? "defPct" : (e.z === "hp" ? "hpPct" : e.z))),   // defIgnore=无视防御；def=防御%；hp=生命%
            value: val,
            type: keyOk,                       // null = 全属性/全类型（skilldeep/vuln 用）
            skillTypes: (e.z === "skill" && keyOk) ? [keyOk] : undefined,   // 技能类型过滤
            elemType: ((e.z === "elem" || e.z === "elemdeep") && keyOk) ? keyOk : undefined,        // 属性过滤
            onlyTypes: (e.z === "defIgnore" ? undefined : ((_onlyTypes && _onlyTypes.length) ? _onlyTypes : undefined)),
            onlyCastTypes: (e.z === "defIgnore" && _onlyTypes && _onlyTypes.length) ? _onlyTypes : undefined,
            triggerTypes: _tt.length ? _tt : undefined,
            effect: (e.z === "effect" || e.z === "effectdeep") ? (e.k || "") : null,
            name: "武器·" + (wp.name || "") + (trig ? "（" + trig + "）" : "（常驻）")
              + " " + (e.k && e.k !== "ALL" ? e.k : "") + " " + e.z + "+"
              + (e.v * 100).toFixed(1) + "%" + (mult > 1 ? "×" + mult + "层" : ""),
            who: (CHARS[chr] || {}).name || chr,
          });
          _effSeen.set(_sig, out[out.length - 1]);
        });
        // 顶层谐振属性：此前只处理了 reso.eff，武器自带的 atk/elem/skill/crit… 整块漏算
        const _pushTop = (zone, value, extra) => {
          if (value == null || value === 0 || !isFinite(value)) return;
          out.push(Object.assign({
            id: "wp:" + chr + ":top:" + zone
              + (extra && extra.elemType ? ":" + extra.elemType : "")
              + (extra && extra.skillTypes ? ":" + extra.skillTypes.join("/") : ""),
            owner: chr, team: false, chr: chr, skill: "任意", dur: 999, zone: zone, value: value,
            name: "武器·" + (wp.name || "") + " " + zone + "+" + (value * 100).toFixed(1) + "%",
            who: (CHARS[chr] || {}).name || chr,
          }, extra || {}));
        };
        _pushTop("atk", reso.atk);
        _pushTop("crit", reso.crit);
        _pushTop("cdm", reso.cdm);
        _pushTop("res", reso.res);
        _pushTop("deep", reso.deep);
        _pushTop("def", reso.defIgnore);
        _pushTop("er", reso.er);
        _pushTop("hpPct", reso.hp);
        _pushTop("defPct", reso.def);
        if (reso.elem) for (const _ek in reso.elem) _pushTop("elem", reso.elem[_ek], { elemType: _ek });
        if (reso.skill) for (const _sk in reso.skill) _pushTop("skill", reso.skill[_sk], { skillTypes: [_sk] });
      }
      return out;
    }

    // 双爆口径：expect=期望值（含双爆加权，默认）｜crit=全暴击（对齐实战伤害数字）
    var CRIT_MODE = "expect";

    // ===== Engine.Buff：buff 生效判定（P1c）=====
    // 五步短路：链数 → 套装 → 归属 → 触发条件；返回 {on, why}，why 给人看
    window.Engine = window.Engine || {};
    Engine.Buff = Engine.Buff || {};
    /* ============================================================
       Engine.Buff.isActive(b, ctx) —— 单个 buff 是否在「本次事件」生效
       ------------------------------------------------------------
       输入：
         b     : BUFFS 里的一条，或 runSimulation 动态生成的临时 buff
                 必读字段：chr / skill|skills / chain / fromSet / type|triggerTypes
                 选读：onlySkills（只对指定技能生效）、forChr、dur、once
         ctx   : { ev, axisChrs, targetState, appliedEffects, cfg }
                 ev = 当前轴事件 {t,chr,skill,...}
       输出：
         { on:boolean, why:string }  why 只用于 UI/调试，不参与伤害
       判定顺序（任一不满足立即返回 on:false）：
         1. 链数：b.chain > 当前角色 ECHO_CONFIG[chr].chain → 不生效
         2. 套装：b.fromSet 与当前角色套装不一致 → 不生效
         3. 归属：b.chr 不是本角色/队伍/通配 → 不生效
         4. 技能触发：b.skill / b.skills 必须匹配 ev.skill 或技能类型
         5. 条件：目标状态、已挂效应、forChr 等
       ★ 加新 buff 时优先只填数据字段；只有「条件」无法用数据表达时才改这里。
       ============================================================ */
    Engine.Buff.isActive = function (b, ctx) {
      const cfg = ctx.cfg || function () { return {}; };
      if (b.chain) {
        const c = cfg(b.chr) || {};
        if ((c.chain || 0) < b.chain) return { on: false, why: '链数不足 ' + (c.chain || 0) + '/' + b.chain };
      }
      if (b.fromSet) {
        if (b.chr === '*') {
          const anyEq = [...ctx.axisChrs].some(function (c) { return (cfg(c) || {}).set === b.fromSet; });
          if (!anyEq) return { on: false, why: '队伍中无人装备套装 ' + b.fromSet };
        } else {
          const c = cfg(b.chr) || {};
          if (c.set !== b.fromSet) return { on: false, why: '未装备套装 ' + b.fromSet };
        }
      }
      const ev = ctx.ev;
      if (!chrSame(b.chr, ev.chr)) return { on: false, why: '归属不符 ' + b.chr + ' ≠ ' + ev.chr };
      if (b.onEffect === "*") {        // 武器「附加效应」：任意效应已施加即可
        return (ctx.appliedEffects && ctx.appliedEffects.size) ? { on: true, why: '' } : { on: false, why: '尚未附加任何效应' };
      }
      const sk = (b.skill === undefined || b.skill === null || b.skill === '') ? '任意' : b.skill;
      const SKILL_TRIG_TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸", "效应", "治疗"];
      const _sdTrig = skillDef(ev.chr, ev.skill) || {};
      const _dmgTypes = _sdTrig.types || [_sdTrig.type];
      const _castTypes = (_sdTrig.castTypes && _sdTrig.castTypes.length) ? _sdTrig.castTypes : _dmgTypes;
      const _evTypes = Array.from(new Set(_dmgTypes.concat(_castTypes)));
      const _byType = SKILL_TRIG_TYPES.indexOf(sk) >= 0;
      const _trigTypes = (b.triggerTypes && b.triggerTypes.length) ? b.triggerTypes : (_byType ? [sk] : null);
      const hitSkill = b.skills ? b.skills.includes(ev.skill)
        : (sk === '任意' || sk === ev.skill || (_trigTypes && _trigTypes.some(function (t) { return _evTypes.indexOf(t) >= 0; })));
      if (b.chr === '*') {
        if (b.onEffect) {
          const ok = canApplyEffect(ev.chr, b.onEffect) || ctx.appliedEffects.has(b.onEffect);
          return ok ? { on: true, why: '' } : { on: false, why: '未施加效应 ' + b.onEffect };
        }
        if (b.onStack) {
          const n = stateStacks(ctx.targetState, b.onStack.effect);
          return n >= (b.onStack.min || 1) ? { on: true, why: '' } : { on: false, why: '层数 ' + n + ' < ' + (b.onStack.min || 1) };
        }
        return hitSkill ? { on: true, why: '' } : { on: false, why: '通配：本次技能 ' + ev.skill + ' 不在触发列表' };
      }
      if (b.onEffect) {
        const ok = (b.chr === ev.chr) && (canApplyEffect(ev.chr, b.onEffect) || ctx.appliedEffects.has(b.onEffect));
        return ok ? { on: true, why: '' } : { on: false, why: '未施加效应 ' + b.onEffect };
      }
      if (b.onStack) {
        const n = stateStacks(ctx.targetState, b.onStack.effect);
        return n >= (b.onStack.min || 1) ? { on: true, why: '' } : { on: false, why: '层数 ' + n + ' < ' + (b.onStack.min || 1) };
      }
      return hitSkill ? { on: true, why: '' } : { on: false, why: '未由该技能触发（需 ' + (b.skills ? b.skills.join('/') : sk) + '，本次 ' + ev.skill + '）' };
    };
    // ===== Engine.Harm：偏谐（处决 / 震谐响应 / 集谐） =====
    // 处决：Cost × 1600% × 抗性 × 防御区 × (1 + 增幅/100) × 次数
    //   与直伤完全隔离：不吃攻击、增伤、加深、双暴
    window.Engine = window.Engine || {};
    Engine.Harm = Engine.Harm || {};
    Engine.Harm.execute = function (o) {
      const base = o.base || 10027;
      const lvF = 16.0;                                  // 90 级等级倍率 1600%
      const resF = 1 - (o.res == null ? 0.2 : o.res);
      const defF = (100 + (o.lv || 90)) / ((100 + (o.lv || 90)) + (99 + (o.enemyLv || 100)));
      const boostF = 1 + ((o.boost || 0) / 100);
      const times = Math.max(1, o.times || 1);
      const dmgVal = base * lvF * resF * defF * boostF * times;
      return {
        dmgVal: dmgVal, mult: 0, atk: 0, dmgMult: 1, deepMult: 1, vulnMult: 1,
        finalMult: 1, critExp: 1, defF: defF, resF: resF, harm: true
      };
    };
    // ===== Engine.Damage：直伤计算（P1a · 纯搬迁，逻辑未改）=====
    // 约束：此命名空间内不得出现 document / echarts / localStorage
    window.Engine = window.Engine || {};
    Engine.Damage = Engine.Damage || {};
    /* ============================================================
       Engine.Damage.hit(...) —— 一次直伤/协同命中的完整结算
       ------------------------------------------------------------
       参数：
         chr         角色 key（zan/赞妮 都可，内部 chrCN 归一化）
         sid         技能 id/code（a1/a01、z11/z1 原样）
         activeBuffs 当前时刻生效的 buff 数组（TL.record 的 nowActive）
         whiteAtk    角色+武器白值（whiteAtkOf）
         multOverride 轴行自定义倍率；null=用技能库
         times       轴行「次数」；实际伤害 = 单次 × times
         resLayers   轴行「资源」层数（今汐韶光/赞妮焰光等）
         opts        { qingTianUsed, suoJin, luLayers, daniaVpor, targetState, seed... }
       返回 detail：
         { dmgVal, dealt, crit, mult, atk, types, castTypes, ... }
         types      = 伤害类型（吃 sdTypes 增伤）
         castTypes  = 施放类型（吃 onlyCastTypes；赞妮重斩=普攻施放/重击伤害）
       计算区顺序（改公式按这个顺序找）：
         1. 技能定义/双类型/资源倍率
         2. 攻击区（攻击% + 固定攻击 + 生命/防御缩放）
         3. 增伤区（dmg/elem/skill/gndeep/skilldeep）
         4. 加深区（deep/effectdeep/elemdeep）
         5. 易伤/减抗/防御/无视防御
         6. 暴击区（CRIT_MODE=expect 期望 / crit 全暴击）
         7. 最终区（final/mult/multAdd）→ dmgVal
       ★ 不要在 UI 里重复算倍率；所有轴行字段必须经 opts/参数传进来。
       ============================================================ */
    Engine.Damage.hit = function (chr, sid, activeBuffs, whiteAtk, multOverride, times, resLayers, opts) {
      const sd = skillDef(chr, sid);
      /* 乘区累加器（后面按这个顺序结算，改公式先认变量）
         atkPct 攻击%      dmg 全伤增伤    elem 属性增伤    skillType 技能类型增伤
         deep 全伤加深      gndeep 普攻/重击加深  elemdeep 属性加深  skilldeep 技能加深
         vuln 易伤         harm 谐度破坏增幅       crit 暴击率     cdm 暴击伤害
         res 减抗          multBoost 倍率乘算     multAdd 倍率加算
         defIgn 无视防御   fixAtkBuff 固定攻击     fixDmg 固定伤害
         hpPct 生命%       defPct 防御%            defMult 防御倍率 */
      let atkPct = 0, dmg = 0, elem = 0, skillType = 0, deep = 0, gndeep = 0, elemdeep = 0, skilldeep = 0, vuln = 0, fin = 0, harm = 0, crit = 0, cdm = 0, res = 0, multBoost = 0, multAdd = 0, defIgn = 0, fixAtkBuff = 0, fixDmg = 0, hpPct = 0, defPct = 0, defMult = 0;
      const elemAcc = { effectdeep: {}, effect: {} };   // 按效应名累计的加深/加成
      let sdTypes = sd.types || [sd.type];          // 技能类型（提前：multType 等需要）
      let castTypes = (sd.castTypes && sd.castTypes.length) ? sd.castTypes : sdTypes;   // 施放类型（如赞妮重斩=普攻施放/重击伤害）
      // 达妮娅：幻灭普攻消耗虚质粒子后，伤害视为共鸣解放（施放类型仍为普攻）
      const _daniaVpor = (opts && opts.daniaVpor) || resLayers || 0;
      if (chrCN(chr) === "达妮娅" && ["a11", "a12", "a13", "a14"].indexOf(String(sd.id)) >= 0 && _daniaVpor > 0) {
        sdTypes = ["共鸣解放"];
        castTypes = (sd.castTypes && sd.castTypes.length) ? sd.castTypes : [sd.type];
      }
      for (const b of activeBuffs) {
        // onlySkills = 该 buff 只对指定技能生效（与 skills=触发条件 区分）
        if (b.onlySkills && b.onlySkills.indexOf(sid) < 0) continue;
        // 前台/后台区分：后台伤害（协同攻击等）吃不到"仅登场角色"类 buff
        if (sd.backstage && b.scope === "onfield") continue;
        // 武器谐振归属：非队伍类只作用于装该武器的角色
        if (b.owner && !b.team && b.owner !== chr) continue;
        // forChr：只对指定角色生效（如【同奏增益】只给「可响应同奏」的角色）
        if (b.forChr && !(Array.isArray(b.forChr) ? b.forChr : [b.forChr]).some(function (c) { return chrSame(c, chr); })) continue;
        // onlyTypes：只对该技能类型生效（如武器「普攻无视防御」）
        if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) continue;
        // onlyCastTypes：只对该施放类型生效（赞妮重斩：普攻施放、重击伤害）
        if (b.onlyCastTypes && !b.onlyCastTypes.some(function (t) { return castTypes.indexOf(t) >= 0; })) continue;
        switch (b.zone) {
          case "atk": atkPct += b.value; break;
          case "dmg": dmg += b.value; break;
          case "elem": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elem += b.value; break;
          case "skill": if (b.skillTypes && !b.skillTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) break; skillType += b.value; break;
          case "hpPct": hpPct += b.value; break;
          case "defPct": defPct += b.value; break;
          case "defMult": defMult += b.value; break;   // 基于防御的额外基础伤害（渊武3链）
          case "deep": deep += b.value; break;
          case "gndeep": gndeep += b.value; break;      // 旧字段：光噪加深（等价 effectdeep/光噪）
          case "effectdeep": elemAcc.effectdeep[b.effect || ""] = (elemAcc.effectdeep[b.effect || ""] || 0) + b.value; break;
          case "effect": elemAcc.effect[b.effect || ""] = (elemAcc.effect[b.effect || ""] || 0) + b.value; break;
          case "elemdeep": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elemdeep += b.value; break;
          case "def": defIgn += b.value; break;
          case "fixAtk": fixAtkBuff += b.value; break;          // 全队固定攻击（如洛可可解放）
          case "skilldeep": skilldeep += b.value; break;        // 技能类型加深（按类型匹配）
          case "vuln": if (!b.type) vuln += b.value; break;   // 带 type 的在下方按技能类型累加
          case "crit": crit += b.value; break;
          case "cdm": cdm += b.value; break;
          case "res": res += b.value; break;
          case "fixDmg": fixDmg += b.value; break;      // 固定伤害：不进任何乘区
          case "mult": multBoost += b.value; break;
          case "multType":                              // 按技能类型匹配的倍率提升（如"共鸣解放倍率+130%"）
            if (!b.skillTypes || b.skillTypes.some(t => sdTypes.indexOf(t) >= 0)) multBoost += b.value;
            break;
          case "multAdd": multAdd += b.value; break;   // 加性倍率提升（百分点），如"共鸣解放倍率+1200%"
          case "final": fin += b.value; break;          // 最终伤害区（集谐干涉：增幅×0.12%×层数）
          case "harm": harm += b.value; break;         // 谐度破坏增幅（点数），供处决/震谐/集谐用
          case "er": break;                            // 共鸣效率：仅影响循环手感，不直接进伤害乘区
        }
      }
      // 技能类型增伤/加深：按多类型匹配（sdTypes 已在循环前定义）
      // 技能所属效应：sf.effect 或 旧的 gn:true（=光噪）
      const sdEffect = sd.effect || (sd.gn ? "光噪" : "");
      // 声骸 + 武器 + 4C 常驻加成
      const ec = echoBonus(chr, sd.elem, sd.type);
      atkPct += ec.atkPct; elem += ec.elem; skillType += ec.skill;
      crit += ec.crit; cdm += ec.cdm; gndeep += (ec.gndeep || 0); defIgn += (ec.defIgnore || 0);
      // 清宵【心识锁定】：目标每层使指定技能加深 2%，前 7 层每层额外 +5%
      if (chrCN(chr) === "清宵" && opts && opts.targetState) {
        const _qs = opts.targetState["心识锁定"];
        const _qst = _qs ? (_qs.stacks || 0) : 0;
        if (_qst > 0 && ["z01", "a11", "a12", "a13", "a14", "s11", "z11", "r1"].indexOf(String(sd.id)) >= 0) {
          deep += 0.02 * _qst + 0.05 * Math.min(7, _qst);
        }
      }
      // 丹瑾4链：轴「资源」列填彤华；≥60 时，缭乱/纷落暴击 +15%
      if ((sd.id === "z11" || sd.id === "z12") && chrCN(chr) === "丹瑾"
        && (((ECHO_CONFIG[chr] || {}).chain) || 0) >= 4 && (resLayers || 0) >= 60) {
        crit += 0.15;
      }
      // 陆·赫斯【黄金的裁量】：日髓能流满300时，斩杀日冕伤害倍率 +110%
      if (chrCN(chr) === "陆·赫斯" && (resLayers || 0) >= 300
        && ["e11", "e21", "e31"].indexOf(String(sd.id)) >= 0) {
        multBoost += 1.1;
      }
      // 达妮娅【放逐·幻灭之形】第2段：每消耗1枚黯核，伤害倍率 +150%
      if (chrCN(chr) === "达妮娅" && String(sd.id) === "r02" && ((resLayers || 0) > 0 || (opts && opts.daniaCores))) {
        const _dc = (opts && opts.daniaCores > 0) ? opts.daniaCores : (resLayers || 0);
        multBoost += 1.5 * Math.min(3, _dc);
      }
      // 达妮娅幻灭之形普攻：虚质粒子>0 时，本次伤害倍率 +50%（并视为共鸣解放伤害）
      if (chrCN(chr) === "达妮娅" && ["a11", "a12", "a13", "a14"].indexOf(String(sd.id)) >= 0 && _daniaVpor > 0) {
        multBoost += 0.5;
      }
      // 爱弥斯【即刻响应】：重击·爱弥斯/机兵暴击伤害 +300%（轴资源>0 表示处于即刻响应）
      if (chrCN(chr) === "爱弥斯" && ["z02", "z12"].indexOf(String(sd.id)) >= 0 && (resLayers || 0) > 0) {
        cdm += 3.0;
      }
      // 心6链：步红尘/镇红尘/临寰宇/镇寰宇伤害倍率 +60%
      if (chrCN(chr) === "心" && (((ECHO_CONFIG[chr] || {}).chain) || 0) >= 6
        && ["z04", "z05", "z06", "z07"].indexOf(String(sd.id)) >= 0) {
        multBoost += 0.60;
      }
      if (chrCN(chr) === "锁暝" && opts && opts.suoJin
        && ["a04", "a05", "a06", "a07", "a08", "a09"].indexOf(String(sd.id)) >= 0) {
        multBoost += 1.0;
        cdm += 1.0;
      }
      if (chrCN(chr) === "清宵" && !(opts && opts.qingTianUsed)
        && ["a11", "a12", "a13", "a14", "s11"].indexOf(String(sd.id)) >= 0) {
        multBoost += 1.0;
      }
      // 清宵：重击·弦剑（z01）后，下一次天钧荡煞（z11）倍率 +100%
      if (chrCN(chr) === "清宵" && String(sd.id) === "z11" && opts && opts.qingZ01Boost) {
        multBoost += 1.0;
      }
      // 陆·赫斯【终局之释义】：每层使共鸣解放·于永冻中释义倍率 +25%；6链每层额外+40%
      if (chrCN(chr) === "陆·赫斯" && String(sd.id) === "r1" && opts && opts.luLayers > 0) {
        multBoost += 0.25 * opts.luLayers + ((opts.luChain || 0) >= 6 ? 0.40 * opts.luLayers : 0);
      }
      // 陆·赫斯黄金裁量：曜之后的下一次空11/日髓阵列 +110%（6链再+136%）
      if (chrCN(chr) === "陆·赫斯" && ["空11", "a21"].indexOf(String(sd.id)) >= 0
        && opts && opts.luGolden) {
        multBoost += 1.10 + ((opts.luChain || 0) >= 6 ? 1.36 : 0);
      }
      // 陆·赫斯6链：对有【集谐·干涉】的目标，视为额外+2层集谐干涉
      if (chrCN(chr) === "陆·赫斯" && (((ECHO_CONFIG[chr] || {}).chain) || 0) >= 6
        && opts && opts.targetState && opts.targetState["集谐·干涉"]) {
        const _hb6 = (ECHO_CONFIG[chr] || {}).harmBoost;
        fin += 2 * ((_hb6 === undefined ? 10 : _hb6)) * 0.0012;
      }
      // 4C 光噪加深并入 gndeep（梦魇哀声鸷对光噪目标+100%已含在 skillE？否，光噪加深单独）
      // 4C 首位属性加成已在 echoBonus 内计入（梦魇·哀声鹫 首位衍射+12%）
      // 基础攻击区（声骸固定攻击加入）
      // scale：倍率基准是生命上限/防御时，用角色面板对应值替代「攻击白值」（此时不加武器白值）
      //   生命基准 = (角色90级基础生命 + 声骸第二主条固定生命) × (1 + 声骸生命%)
      //   防御基准 = 角色90级基础防御 × (1 + 声骸防御%)
      const cSelf = CHARS[chr] || {};
      const baseVal = sd.scale === "life" ? (((cSelf.life || 0) + (ec.flatLife || 0)) * (1 + (ec.lifePct || 0) + hpPct))
        : sd.scale === "def" ? ((cSelf.def || 0) * (1 + (ec.defPct || 0) + defPct))
          : whiteAtk;
      const atk = baseVal * (1 + atkPct) + ec.fixAtk + fixAtkBuff;
      // 倍率区（multOverride 为输出轴中自定义的倍率，优先使用）
      // 资源层数加成（如今汐【韶光】：每层使技能倍率 +resPerPoint%）
      const _resLv = (resLayers == null || !(resLayers > 0)) ? 0 : resLayers;
      const _resAdd = (sd.resPerPoint && _resLv > 0) ? (sd.resPerPoint * _resLv) : 0;
      const mult = ((multOverride != null && multOverride >= 0) ? multOverride : (sd.mult * (1 + multBoost) + multAdd)) + _resAdd
        + (defMult > 0 ? (defMult * ((cSelf.def || 0)) / atk) * 100 : 0);
      // 增伤区（属性增伤 + 技能类型增伤 + 全伤，内部加算）
      // noBuff（如景燃「潜影」）：游戏内「不受伤害加成影响」-> 跳过增伤/加深/易伤区
      const noBuff = !!sd.noBuff;
      // 效应伤害加成：只对「该效应的技能」生效
      let effectDmg = 0;
      if (sdEffect && elemAcc.effect[sdEffect]) effectDmg = elemAcc.effect[sdEffect];
      const dmgMult = noBuff ? 1 : (1 + dmg + elem + skillType + effectDmg);
      // 加深区（独立）：通用 deep；光噪 gndeep（仅光噪技能）；属性加深 elemdeep（仅非光噪）；技能类型加深 skilldeep（按类型）
      let deepMult = 1 + deep;
      // 效应加深：技能有 effect 时走 effectdeep[该效应]（gn:true 视为光噪，兼容旧 gndeep）
      let effectDeep = 0;
      if (sdEffect) {
        effectDeep = (elemAcc.effectdeep[sdEffect] || 0);
        if (sdEffect === "光噪效应" || sdEffect === "光噪") effectDeep += gndeep;   // 旧字段并入（全名）
      }
      if (effectDeep) deepMult = 1 + deep + effectDeep;
      else if (!sdEffect) deepMult = 1 + deep + elemdeep;  // 无效应的技能吃属性加深
      for (const b of activeBuffs) {
        if (b.zone === "skilldeep" && b.type && sdTypes.indexOf(b.type) >= 0) deepMult += b.value;
      }
      if (noBuff) { deepMult = 1; }
      // 易伤区（官方「目标受到…伤害提升/加深」）：全局 + 按技能类型（b.type 存在时需匹配 sdTypes）
      for (const b of activeBuffs) {
        if (b.zone === "vuln" && b.type && sdTypes.indexOf(b.type) >= 0) vuln += b.value;
      }
      const vulnMult = noBuff ? 1 : (1 + vuln);
      // 双爆期望
      const baseCrit = CHARS[chr] ? CHARS[chr].crit : 0.05;
      const baseCdm = CHARS[chr] ? CHARS[chr].cdm : 1.5;
      const critRate = Math.min(1, baseCrit + crit);
      const critDmg = baseCdm + cdm;
      const critExp = (CRIT_MODE === "crit") ? (1 + 1 * (critDmg - 1)) : (1 + critRate * (critDmg - 1));
      // 防御区（含武器破防 + 虚湮效应每层 2% 无视防御）
      let _defStack = 0;
      if (opts && opts.targetState) {
        for (const _dn in opts.targetState) {
          const _dm = EFFECT_MECH[_dn];
          if (_dm && _dm.defPerStack) _defStack += _dm.defPerStack * (opts.targetState[_dn].stacks || 0);
        }
      }
      const defF = (800 + 8 * 90) / (1592 * (1 - Math.min(0.9, defIgn + _defStack)) + 800 + 8 * 90);
      // 抗性区
      const resF = Math.max(0.1, 1 - (0.1 + res)); // 抗性=基础10%+减抗res(负值)；承伤=1-抗性
      // 最终伤害区：集谐干涉 = 谐度破坏增幅 × 0.12% × 层数（自动从 ECHO_CONFIG 取）
      const _ecfg = ECHO_CONFIG[chr] || {};
      const _hb = _ecfg.harmBoost !== undefined ? _ecfg.harmBoost : 10;
      // 集谐干涉：官方「只有集谐响应角色吃，每点谐度破坏增幅 = 0.12% 最终伤害/层」
      //   层数 = 1 + 队伍中集谐响应角色数（opts.jxLayers 由 runSimulation 传入；直接调用时退回配置值）
      const _cJx = CHARS[chr] || {};
      let _lay = _cJx.jxResp ? (_ecfg.jxLayers || 0) : 0;
      if (opts && opts.jxLayers != null && _cJx.jxResp) _lay = opts.jxLayers;
      if (_lay > 0) fin += _hb * 0.0012 * _lay;
      const finalMult = noBuff ? 1 : (1 + fin);
      // ── 谐度破坏（处决）：P1b 抽到 Engine.Harm.execute，公式不变 ──
      if (sd.type === "谐度破坏") {
        const _hcfg = (typeof harmCfg === "function") ? harmCfg(chr) : (ECHO_CONFIG[chr] || {});
        return Engine.Harm.execute({
          base: sd.harmBase || 10027,      // 敌人 Cost：1C=716 / 3C=2149 / 4C=10027
          lv: 90, enemyLv: 100,
          res: 0.2,                        // 处决视为无属性，20% 抗性
          boost: harm + (_hcfg.harmBoost !== undefined ? _hcfg.harmBoost : 10),
          times: _hcfg.harmCount || 1,
        });
      }
      // 期望伤害（+ 附加固定伤害：官方「不受伤害加成影响」-> 不进任何乘区）
      // 伤害次数：实际伤害 = 单次伤害 × times（今汐韶光这类「倍率×次数」用；默认 1）
      const _times = (times == null || !(times > 0)) ? 1 : times;
      const oneHit = atk * (mult / 100) * dmgMult * deepMult * vulnMult * finalMult * critExp * defF * resF;
      const dmgVal = oneHit * _times + fixDmg;
      return { dmgVal, oneHit, times: _times, mult, atk, dmgMult, deepMult, vulnMult, finalMult, critExp, defF, resF, fixDmg, types: sdTypes, castTypes: castTypes };
    };




    // 推演：遍历时间轴，维护每个 buff 的生效窗口（同 id 只保留一条，重复触发刷新），逐段算伤害
    // 周期性后台协同（折枝墨鹤 / 坎特蕾拉水母）按【实际机制】展开：
    //   · 释放该技能后开启窗口 win 秒（默认 30）
    //   · 窗口内每有一次【有效伤害】触发，此后 burst 秒内每秒最多召唤 1 只
    //   · 总数上限 times；协同自身伤害不触发（避免无限连锁）
    function expandAuto(axis) {
      const out = [];
      const base = axis.slice().sort((a, b) => a.t - b.t);
      for (const ev of axis) {
        out.push(ev);
        // 陆·赫斯【判决大地裂响】落地 → 引爆日髓阵列（a21）
        if (chrCN(ev.chr) === "陆·赫斯" && String(ev.skill) === "空11") {
          out.push({
            t: +(ev.t + 0.01).toFixed(3), chr: ev.chr, skill: "a21", auto: true, srcSkill: "空11",
            note: (ev.note || "") + " · 日髓阵列引爆"
          });
        }
        // 达妮娅【蚀域】：r31 后 30s，每 4s 一次 r11（共 7 次）
        if (chrCN(ev.chr) === "达妮娅" && String(ev.skill) === "r31") {
          for (let k = 1; k <= 7; k++) {
            out.push({
              t: +(ev.t + 4 * k).toFixed(3), chr: ev.chr, skill: "r11", auto: true, srcSkill: "r31",
              note: (ev.note || "") + " · 蚀域第" + k + "次"
            });
          }
        }
        const sd = skillDef(ev.chr, ev.skill);
        if (!sd || !sd.auto || !sd.auto.times) continue;
        const iv = sd.auto.interval || 1;     // 召唤间隔（秒/只）
        const win = sd.auto.win || 30;       // 总窗口
        const burst = sd.auto.burst || 3;        // 每次触发后可持续召唤的秒数
        const times = sd.auto.times + ((chrCN(ev.chr) === "折枝" && ((ECHO_CONFIG[ev.chr] || {}).chain || 0) >= 2) ? 6 : 0);
        // 触发源：窗口内、非本协同的伤害事件
        const triggers = base.filter(e => e !== ev && !e.auto && e.t > ev.t && e.t <= ev.t + win);
        // 候选时间点：每个触发源之后 burst 秒内、按 iv 步进
        const cand = [];
        for (const tr of triggers) {
          for (let m = 1; m <= Math.floor(burst / iv + 1e-6); m++) {
            const t = +(tr.t + m * iv).toFixed(3);
            if (t > ev.t + win) continue;
            cand.push(t);
          }
        }
        // P8x 修正：全局最小间隔 iv（原来是「每个触发源各排 3 个」，导致 21 只挤在 6 秒内）
        cand.sort((a, b) => a - b);
        const list = [];
        let _lastT = -1;
        for (const t2 of cand) {
          if (_lastT >= 0 && (t2 - _lastT) < iv - 1e-6) continue;
          list.push(t2);
          _lastT = t2;
          if (list.length >= times) break;
        }
        const tgtSid = sd.auto.summon
          ? ((SKILLS[ev.chr] || []).find(y => y.code === sd.auto.summon) || {}).id
          : ev.skill;
        list.sort((a, b) => a - b);
        list.forEach((t, idx) => {
          out.push({
            t, chr: ev.chr, skill: (tgtSid || ev.skill), auto: true, srcSkill: ev.skill,
            note: (ev.note || "") + " · 协同第" + (idx + 1) + "次"
          });
        });
      }
      out.sort((a, b) => a.t - b.t);
      return out;
    }

    // 角色 key 归一化：CHARS 的 key 可能是拼音（zan）或中文（琳奈）
    //   统一取中文名比较，解决 buff.chr 与轴 chr 命名不一致的问题
    function chrCN(key) {
      if (!key) return key;
      if (key === "*") return "*";
      const c = CHARS[key];
      if (c && c.name) return c.name;
      if (typeof CHAR_DB !== "undefined") {
        const d = CHAR_DB.find(x => x.k === key);
        if (d) return d.k;
      }
      return key;
    }
    function chrSame(a, b) {
      if (a === b) return true;
      if (a === "*" || b === "*") return true;
      return chrCN(a) === chrCN(b);
    }

    // ===== TL：时间轴编排（P3a 起步；后续逐步把调度器/账本搬进来） =====
    window.TL = window.TL || {};
    // 常驻 buff（dur>=999）预加载：从轴起点即生效，但仍校验链数 / 套装
    TL.preloadBuffs = function (allBuffs, axisChrs, axisCNs, buffMap) {
      var n = 0;
      for (var i = 0; i < allBuffs.length; i++) {
        var b = allBuffs[i];
        var inAxis = (b.chr === "*") || axisChrs.has(b.chr) || axisCNs.has(chrCN(b.chr));
        if (b.dur >= 999 && !b.once && inAxis && !b.skills) {
          if (b.chain) { var c1 = ECHO_CONFIG[b.chr] || {}; if ((c1.chain || 0) < b.chain) continue; }
          if (b.fromSet) { var c2 = ECHO_CONFIG[b.chr] || {}; if (c2.set !== b.fromSet) continue; }
          buffMap.set(b.id, Object.assign({}, b, { start: 0, end: 1e4 }));
          n++;
        }
      }
      return n;
    };
    // 触发 buff：该技能触发的 buff 从当前时刻起生效 dur 秒；同 id 重复触发则刷新窗口
    // 返回本次新开/刷新的条数（供账本统计）
    TL.triggerBuffs = function (ev, allBuffs, buffMap, ctx) {
      if (ev.auto) return 0;
      var n = 0;
      for (var i = 0; i < allBuffs.length; i++) {
        var b = allBuffs[i];
        var act = Engine.Buff.isActive(b, {
          ev: ev, axisChrs: ctx.axisChrs, targetState: ctx.targetState,
          appliedEffects: ctx.appliedEffects, cfg: ctx.cfg
        });
        if (!act.on) continue;
        if (b.forNext) {                       // 只给「下一个登场角色」
          var _nx = ctx.nextChr || null;
          if (!_nx) continue;
          b = Object.assign({}, b, { forChr: _nx });
        }
        if (b.once) {
          if (buffMap.has(b.id)) continue;
          buffMap.set(b.id, Object.assign({}, b, { start: ev.t, end: ev.t }));
          n++; continue;
        }
        var existed = buffMap.get(b.id);
        if (existed) {
          if (ev.t <= existed.end) { existed.end = ev.t + b.dur; }
          else { existed.start = ev.t; existed.end = ev.t + b.dur; }
        } else {
          buffMap.set(b.id, Object.assign({}, b, { start: ev.t, end: ev.t + b.dur }));
        }
        n++;
      }
      return n;
    };
    // 效应 DOT 结算：返回本步结算的伤害与明细（层数变化由 dotTicks 内部处理）
    TL.dotStep = function (ev, targetState, nowActive) {
      var dmgSum = 0, details = [];
      for (var n in targetState) {
        var ticks = dotTicks(targetState, n, ev.t || 0);
        if (!ticks.length) continue;
        var lv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
        var boost = effBoostOf(nowActive, n);
        for (var i = 0; i < ticks.length; i++) {
          var d = effectHitDamage(n, ticks[i], lv, 100, 0.10, boost, 0);
          dmgSum += d;
          details.push({ t: ev.t || 0, name: n, stacks: ticks[i], ticks: 1, dmg: d, boost: boost });
        }
      }
      return { dmg: dmgSum, details: details };
    };

    // 偏谐：处决 -> 偏移转干涉 -> 震谐/骇破响应（8s CD）
    TL.harmStep = function (sd, ev, targetState, axisChrs, nowActive) {
      if (sd.type !== "谐度破坏") return { dmg: 0, details: [] };
      var dmgSum = 0, details = [];
      var now = ev.t || 0;
      for (var off in OFFSET_MECH) {
        var st = targetState[off];
        if (!st || !(st.stacks > 0)) continue;
        var inter = OFFSET_MECH[off].toInterfere;
        targetState[off] = { stacks: 0, until: now };
        targetState[inter] = { stacks: 1, until: now + OFFSET_MECH[off].dur, interfere: true };
        if (inter === "震谐·干涉" || inter === "骇破·干涉") {
          axisChrs.forEach(function (c) {
            var hr = CHARS[c] && CHARS[c].harmResp;
            if (!hr) return;
            var cdKey = "cd:" + c;
            if (targetState[cdKey] && targetState[cdKey].until > now) return;
            targetState[cdKey] = { stacks: 1, until: now + (hr.cd || 8) };
            var hb = (ECHO_CONFIG[c] && ECHO_CONFIG[c].harmBoost) || 10;
            for (var _bi = 0; _bi < (nowActive || []).length; _bi++) {
              var _b = nowActive[_bi];
              if (_b.zone === "harm") hb += _b.value;   // 全队谐度破坏增幅（琳奈/丽贝卡等）
            }
            var kind = (inter === "骇破·干涉") ? "hack" : "harm";
            var mult = (hr[kind] != null) ? hr[kind] : (hr.mult || 0);
            var d = harmResponseDamage(mult, 90, 100, 0.10, hb);
            dmgSum += d;
            details.push({ t: now, name: (inter === "骇破·干涉" ? "骇破响应·" : "震谐响应·") + ((CHARS[c] || {}).name || c), stacks: 1, ticks: 1, dmg: d, harm: true, kind: inter });
          });
        }
      }
      return { dmg: dmgSum, details: details };
    };
    // 挂效应：技能级 eff 优先，其次角色级 effects；满层按 burst/clearsOnMax 结算
    TL.applyEffects = function (sd, ev, targetState, appliedEffects, teamHasQX, effCap, nowActive, zf) {
      var dmgSum = 0, details = [];
      var list = [];
      if (sd.eff) list.push([sd.eff, sd.applyStacks || 1]);
      if (sd.applyEffect) list.push([sd.applyEffect, sd.applyStacks || 1]);
      if (sd.applyOffset) list.push([sd.applyOffset, 1]);
      // 琳奈：光致变染按「共鸣模态」附加 震谐/集谐·偏移（官方：两种偏移均持续 25 秒）
      if (sd.offsetMode) {
        var _md = (typeof modeOfChr === "function") ? modeOfChr(ev.chr) : "震谐";
        list.push([(_md === "集谐") ? "集谐·偏移" : "震谐·偏移", 1]);
      }
      var ce = (CHARS[ev.chr] && CHARS[ev.chr].effects) || [];
      for (var i = 0; i < ce.length; i++) list.push([ce[i], 1]);
      for (var k = 0; k < list.length; k++) {
        var eff = list[k][0], n = list[k][1];
        appliedEffects.add(eff);
        if (OFFSET_MECH[eff]) { targetState[eff] = { stacks: 1, until: (ev.t || 0) + (OFFSET_MECH[eff].offsetDur || 1e4), offset: true }; continue; }
        var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap);
        // ★ 赞妮·共鸣回路：赞妮在编队时，队友对目标附加【光噪效应】→ **立刻结算全部层数伤害**并转化为同层数【烈阳余烬】
        //   只对光噪生效，且只在赞妮在场时（zf 非空）；其它异常效应（风蚀/聚爆/电磁/霜渐/虚湮）完全不受影响。
        if (zf && eff === "光噪效应" && targetState[eff] && targetState[eff].stacks > 0) {
          var st = targetState[eff].stacks;
          var lvC = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
          var boostC = effBoostOf(nowActive, eff);
          var dC = effectHitDamage(eff, st, lvC, 100, 0.10, boostC, 0);
          dmgSum += dC;
          details.push({ t: ev.t || 0, name: eff, stacks: st, ticks: 1, dmg: dC, boost: boostC, convert: true });
          zanfeiConvert(zf, st, ev.t || 0);
          targetState[eff].stacks = 0;
          targetState[eff].until = ev.t || 0;
          targetState[eff].nextTick = null;      // 清零后重新挂上时再起跳字计时，避免残留 tick
          continue;                              // 已结算，不再走「满层引爆」
        }
        if (rr && rr.full) {
          var m = EFFECT_MECH[eff] || {};
          if (m.kind === "burst" || m.elemCoef) {
            var lv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
            var boost = effBoostOf(nowActive, eff);
            var d = effectHitDamage(eff, rr.cap, lv, 100, 0.10, boost, 0);
            dmgSum += d;
            details.push({ t: ev.t || 0, name: eff, stacks: rr.cap, ticks: 1, dmg: d, burst: true, boost: boost });
          }
        }
      }
      return { dmg: dmgSum, details: details };
    };

    // 记账：一次直伤写入账本（累计、序号、buff 快照、层数快照）
    TL.record = function (ledger, ev, sd, r, nowActive, targetState) {
      ledger.cum += r.dmgVal;
      var snap = {};
      for (var n in targetState) { if (targetState[n].stacks) snap[n] = targetState[n].stacks; }
      ledger.hits.push({
        t: ev.t, chr: ev.chr, sid: ev.skill, code: sd.code, name: sd.name,
        type: sd.type, elem: sd.elem, tag: sd.tag, mult: r.mult,
        backstage: !!sd.backstage, auto: !!ev.auto,
        stateSnap: snap,
        dmg: r.dmgVal, cum: ledger.cum, detail: r, idx: ledger.hits.length + 1,
        buffs: nowActive.map(function (b) { return b.name; }),
        buffIds: nowActive.map(function (b) { return b.id; })
      });
      if (ledger.startT === null) ledger.startT = ev.t;
      ledger.cumSeries.push({ t: ev.t, cum: ledger.cum });
    };
    // ============================================================
    //  偏谐值槽（v217）
    // ------------------------------------------------------------
    //  官方机制（17173《偏谐机制介绍》/ 百度百科 / 700g）：
    //    · 攻击命中累积偏谐值，满值 → 失谐 → 可施放【谐度破坏】（处决）
    //    · 1C 敌人会「自动处决」；3C/4C 需手动处决
    //    · 处决后偏谐值归零，并进入 5 秒真空期（任何攻击都不累积）
    //    · 莫宁【谐振场】/【强谐振场】范围内，全队偏谐值累积效率 +50%（25s）
    //    · 每种技能提供的偏谐值由「该技能的削韧值」决定，与倍率无关
    //  ★ 数据缺口：appfeng 的 skill/avatar JSON 里没有「削韧值/偏谐值」字段，
    //    所以这里用归一化槽（上限、每段累积都可调），只判定「处决时机」，
    //    不代表游戏内精确数值。默认上限 100；每段 +3.2 是由赞菲光实测轴反推的：
    //    该轴 10.09s 的处决行之前共 32 段命中，32×3.2≈102 → 刚好满槽（面板可改）。
    // ============================================================
    const HARM_GAUGE = { max: 100, gain: 3.2, lockout: 5, fieldBoost: 0.5, fieldDur: 25 };
    // 莫宁【质能等价】资源（v218）
    //   基准模式：普攻/重击/闪避反击/最优求解 命中 → 静质量能；满 100 → 重击·位势转换(z11) → 广域观测 30s
    //   广域观测：普攻·广域/闪避反击·广域/分布式阵列 命中 → 相对动能；满 100 → 重击·反演(z21) + 观测标记 30s
    //   ★ appfeng 没给「每次命中回复多少点」，这里默认每段 +10（可调常量，不是官方数值）
    const MONING = {
      jingMax: 100, xiangMax: 100, gain: 10, wideDur: 30, fieldDur: 25,
      jingSkills: ["a01", "a02", "a03", "a04", "z01", "s01", "e01"],
      xiangSkills: ["a11", "a12", "a13", "s11", "e11"]
    };
    // 莫宁进入广域 → 展开谐振场：补上 r01 的那三条场地 buff（在本次命中之后生效，下一次命中才吃到）
    function moFieldBuffs(buffMap, t) {
      const ids = ["mo_r1_crit", "mo_r1_cdm", "mo_r1_fix"];
      for (const id of ids) {
        const b = (typeof BUFFS !== "undefined") ? BUFFS.find(function (x) { return x.id === id; }) : null;
        if (b) buffMap.set(id, Object.assign({}, b, { start: t, end: t + (b.dur || 30) }));
      }
    }
    function harmGaugeRestore(d) {
      if (!d || typeof d !== "object") return;
      if (d.max > 0) HARM_GAUGE.max = d.max;
      if (d.gain >= 0) HARM_GAUGE.gain = d.gain;
      if (d.lockout >= 0) HARM_GAUGE.lockout = d.lockout;
    }
    // ============================================================
    //  赞妮【焰光】/【烈阳余烬】—— 官方原文（mc.appfeng.com/json/avatar/1507.json）
    // ------------------------------------------------------------
    //  共鸣回路·黯夜将明：
    //    「赞妮处于编队时，附近队伍中的角色对目标附加【光噪效应】时，将立刻结算全部层数伤害
    //      并转化为相同层数的【烈阳余烬】。每次发生转化，赞妮根据转化层数汲取【焰光】。
    //      【烈阳余烬】层数上限为60层，每层持续6秒。该层数可触发「此间永驻之光」合鸣效果。」
    //  焰光获取规则：
    //    · 未处于灼焰形态上限100；处于灼焰形态上限150
    //    · 施放集中压制(e11) 或 破袭反击(e12) 后 +10
    //    · 每1层【光噪效应】转化为【烈阳余烬】时 +5
    //    · 施放共鸣解放·重燃(r01) +50，并进入灼焰形态（8秒 / 焰光低于30点结束）
    //  焰光消耗：重斩·终夜(z13) 命中时至多消耗40点，每消耗1点使本次倍率额外增加（9.95%）
    // ------------------------------------------------------------
    //  说明：这里只负责【资源】这条线（焰光怎么来、怎么花、层数多少）。
    //        光噪本身的伤害仍由既有的 DOT 口径结算（TL.dotStep），不在这里重复计一次伤害。
    const ZANFEI_PASSIVE = {
      key: "赞妮", gainPerLayer: 5, gainAfterSkill: { e11: 10, e12: 10 },
      gainOnBurst: { r01: 50 }, blazeDur: 8, capNormal: 100, capBlaze: 150,
      spendSkill: "z13", spendCap: 40, emberMax: 60, emberDur: 6
    };
    // ============================================================
    //  【同奏】/【响应同奏】—— 官方原文（今汐/心/锁暝 共鸣回路）
    // ------------------------------------------------------------
    //  同奏：拥有同奏时，切换其他角色时，登场角色将施放自身变奏技能，持有者则施放自身延奏技能，
    //        并移除其自身的同奏效果。（协奏能量满且拥有同奏时，只消耗同奏）
    //  响应同奏：队伍中的登场角色拥有同奏时，若切换至「可响应同奏」的角色，
    //        该角色施放变奏技能后响应同奏 → 队伍中的角色获得 1 层【同奏增益】(30s)。
    //  同奏增益：仅可响应同奏的角色可获得；每层使其造成的最终伤害提升 3%，可叠加 2 层。
    //        （心·信步拾清欢：队伍中【同奏增益】层数上限 +1；锁暝自身至多提供 1 层）
    // ------------------------------------------------------------
    //  本文件实现：① 谁持有同奏（目前：今汐 施放惊龙破空 e41/e42 获得，25s 一次）
    //              ② 切人时消耗同奏 + 持有者补一次延奏（轴里已经写了同一次延奏则不重复加）
    //              ③ 切到「可响应同奏」的角色（CHARS[chr].duetResp）→ 全队叠【同奏增益】
    //  未实现：协奏能量（引擎没有能量系统），所以「只消耗同奏」这条无差别
    const DUET = {
      gainOn: { "今汐": ["e41", "e42"], "锁暝": ["r01"] },   // 今汐惊龙破空/锁暝共鸣解放获得同奏
      gainCond: { "心": ["r01", "r02"] },                    // 心：变奏应世相后，下一次转相获得同奏
      gainCd: 25,                              // 每 25 秒只能获得一次
      stacksMax: 2,                            // 同奏增益基础层数上限
      stackDur: 30,                            // 每层持续 30 秒
      perStack: 0.03,                          // 每层 +3% 最终伤害
    };
    function duetInit() { return { hold: new Map(), stacks: 0, until: 0, fired: 0, responded: 0, extraDmg: 0, suoExtra: -1, xinPending: false, suoGiven: 0 }; }
    function duetHolder(duet, chr, t) {
      const u = duet.hold.get(chr);
      return u != null && t <= u;
    }
    // 解析一个变奏事件：返回 { extra:{chr,skill}|null, responded:bool }
    function duetOnSwitch(duet, prevChr, nextChr, t, axis, stacksCap) {
      const out = { extra: null, responded: false, consumed: false };
      if (!prevChr || !nextChr || chrSame(prevChr, nextChr)) return out;
      if (duetHolder(duet, prevChr, t)) {
        duet.consumed = true; duet.hold.delete(prevChr);
        const outro = (SKILLS[prevChr] || []).filter(function (s) { return s.branch === "延奏技能" && s.mult > 0; })[0];
        if (outro && !axis.some(function (r) { return chrSame(r.chr, prevChr) && r.skill === outro.id && Math.abs((r.t || 0) - t) < 0.3; })) {
          out.extra = { chr: prevChr, skill: outro.id };
        }
      }
      const nc = CHARS[nextChr] || {};
      if (nc.duetResp) {
        const _isSuo = chrCN(nextChr) === "锁暝";
        const _allow = !_isSuo || (duet.suoGiven || 0) < 1;   // 锁暝自身至多提供 1 层
        if (_allow) {
          const cap = (nc.duetCapBoost ? DUET.stacksMax + 1 : DUET.stacksMax);
          if (duet.stacks < cap) duet.stacks++;
          else duet.stacks = Math.min(stacksCap || cap, duet.stacks);
          if (_isSuo) duet.suoGiven = (duet.suoGiven || 0) + 1;
        }
        duet.until = t + DUET.stackDur;   // 重复获得时刷新持续时间
        duet.responded++;
        out.responded = true;
      }
      return out;
    }
    function zanfeiInit(chain) { return { yan: 0, blaze: -1, embers: [], conv: 0, spent: 0, auto: 0, chain: chain || 0, spentBlaze: 0, c6used: false }; }
    function zanfeiCap(zf, t) { return (zf.blaze >= 0 && t <= zf.blaze) ? ZANFEI_PASSIVE.capBlaze : ZANFEI_PASSIVE.capNormal; }
    function zanfeiGain(zf, n, t) { if (!n) return; zf.yan = Math.min(zanfeiCap(zf, t), zf.yan + n); }
    // 光噪层数 → 烈阳余烬（同层数）+ 焰光（每层5点）。由「附加即结算」调用（见 TL.applyEffects 的 zf 分支）
    function zanfeiConvert(zf, n, t) {
      if (!zf || !n) return 0;
      zf.conv += n;
      for (let i = 0; i < n; i++) zf.embers.push(t + ZANFEI_PASSIVE.emberDur);
      if (zf.embers.length > ZANFEI_PASSIVE.emberMax) zf.embers = zf.embers.slice(-ZANFEI_PASSIVE.emberMax);
      zanfeiGain(zf, ZANFEI_PASSIVE.gainPerLayer * n, t);
      return n;
    }
    // 该技能是否会给目标「附加」光噪（与 TL.applyEffects 的判定保持一致：技能级 eff/applyEffect + 角色级 effects）
    function spectroApplier(sd, chr) {
      const list = [];
      if (sd.eff) list.push(sd.eff);
      if (sd.applyEffect) list.push(sd.applyEffect);
      const ce = (CHARS[chr] && CHARS[chr].effects) || [];
      for (let i = 0; i < ce.length; i++) list.push(ce[i]);
      return list.indexOf("光噪效应") >= 0 || list.indexOf("光噪") >= 0;
    }
    /* ============================================================
       runSimulation(axis, seed) —— 整条输出轴的总模拟
       ------------------------------------------------------------
       输入：
         axis: [{t, chr, skill, mult, times, res, pre, flag, note}, ...]
               来自 currentAxis()；t 单位秒，按时间升序（同刻保持轴顺序）
         seed: 可选，仅测试/探针用
               { hgV, targetState } 可预置偏谐值/目标状态；不影响正常 UI
       输出（res）：
         hits[]        逐刀账本；每条含
                       t/chr/sid/name/type/elem/mult/dmg/cum/detail
                       detail = Engine.Damage.hit 的返回
                       buffs/buffIds = 这一刀生效的 buff（诊断面板用这个）
                       stateSnap = 命中时目标效应层数
                       targetState = 命中后目标状态快照（v306 新增）
                       manual = {pre,flag}（v278 手动前置）
                       zf/hg/mo/aim/chainHit 等机制快照
         cum           账本累计总伤
         cumSeries[]   累计曲线点
         buffs[]       结束时仍存在的 buff（含动态 buff）
         energy/xin/suo/qing/dania/aimSync/aimReso/lu/targetState 等资源终态
         effTotal/effDetail/hg/jx 等效应/偏谐汇总
       内部状态（都在本函数闭包内，不要从 UI 直接改）：
         zf            赞妮焰光/烈阳余烬
         hg            偏谐值槽
         duet          同奏持有/同奏增益
         xinRes        心 应世心/照世心/统御
         suoRes        锁暝 妄执/念起念深念劫/禁锁契主/协契
         qingRes       清宵 琴心/剑韵/心剑意
         daniaRes      达妮娅 黯核/共形/虚质
         aimSync/aimReso 爱弥斯 同步率/共鸣率
         luState       陆·赫斯 日髓/层数
         targetState   目标身上的效应/偏移/干涉/CD
         buffMap       当前生效 buff（id→buff 对象）
       事件循环阶段（从上到下）：
         1. 手动前置（pre/flag）→ 顶资源
         2. 切换角色/同奏解析/模态/动态 buff 刷新
         3. TL.triggerBuffs（本技能触发的常驻/套装/武器 buff）
         4. TL.applyEffects（挂效应，含赞妮光噪立即结算）
         5. TL.dotStep / TL.harmStep（DOT、处决/震谐/集谐）
         6. 取 nowActive → Engine.Damage.hit → TL.record
         7. 命中后资源消耗/状态推进（妄执清零、焰光消耗等）
       ★ 加资源时：在循环前建 state，在阶段 2/3 更新获取，在阶段 7 更新消耗，
         并把 state 挂到 return 上；否则 UI 诊断看不到。
       ============================================================ */
    function runSimulation(axis, seed) {
      const buffMap = new Map(); // id -> {…b, start, end}
      // 武器谐振 buff（按当前配装动态生成），与常驻 BUFFS 合并
      const _allBuffs = (typeof weaponResoBuffs === "function")
        ? BUFFS.concat(weaponResoBuffs()) : BUFFS;
      const ledger = { hits: [], cum: 0, cumSeries: [], startT: null };   // P3d：账本

      // 「战斗满buff」口径：常驻类加成（dur>=999）在该角色登场前也已计入，从轴起点即生效
      const axisChrs = new Set(axis.map(e => e.chr));
      const axisCNs = new Set(axis.map(e => chrCN(e.chr)));
      TL.preloadBuffs(_allBuffs, axisChrs, axisCNs, buffMap);   // P3a：搬到 TL

      const fullAxis = expandAuto(axis);
      // 「下一个登场角色」前瞻：给「下一位登场角色获得…」类延奏 buff 定位（琳奈/锁暝等）
      const nextChrMap = new Map();
      for (let _i = 0; _i < fullAxis.length; _i++) {
        for (let _j = _i + 1; _j < fullAxis.length; _j++) {
          if (!fullAxis[_j].auto && !chrSame(fullAxis[_j].chr, fullAxis[_i].chr)) { nextChrMap.set(fullAxis[_i], fullAxis[_j].chr); break; }
        }
      }
      // 已施加的效应集合（角色技能为敌人添加效应后，onEffect 类 buff 才可触发）
      const appliedEffects = new Set();                 // 兼容旧逻辑（有/无）
      const targetState = {};                           // 目标状态：{效应名:{stacks,until}}
      if (seed && seed.targetState) { for (const _k in seed.targetState) targetState[_k] = seed.targetState[_k]; }
      const teamHasQX = axisChrs.has("千咲") || axisChrs.has("qianxiao");   // 千咲 -> 效应上限+3
      let prevT = 0;                                    // 上一步时间（用于 stateTick）
      let effTotal = 0;                                 // 效应自身伤害累计
      const effDetail = [];                             // 效应伤害明细
      // 赞妮在队才开【焰光】追踪（不在队就不产生任何影响）；chain 决定 3/6 链的动态加成
      const zanKey = [...axisChrs].find(function (c) { return chrCN(c) === ZANFEI_PASSIVE.key; });
      let _zanCfg = zanKey ? (ECHO_CONFIG[zanKey] || null) : null;
      if (!_zanCfg && zanKey) {
        for (const _k in ECHO_CONFIG) { if (chrSame(_k, zanKey)) { _zanCfg = ECHO_CONFIG[_k]; break; } }
      }
      const zf = zanKey ? zanfeiInit(_zanCfg ? (_zanCfg.chain || 0) : 0) : null;
      // 【同奏】：只在队伍里确实有人能持有/响应时才跑
      const duetRespChrs = [...axisChrs].filter(function (c) { return (CHARS[c] || {}).duetResp; });
      const duetCanHold = [...axisChrs].some(function (c) { return !!DUET.gainOn[chrCN(c)] || !!DUET.gainCond[chrCN(c)]; });
      const duet = (duetRespChrs.length || duetCanHold) ? duetInit() : null;
      // 心 / 锁暝 共鸣链（v220）：同奏相关链需要读 chain；心还有 同奏/电磁 模态
      const xinKey = [...axisChrs].find(function (c) { return chrCN(c) === "心"; });
      const suoKey = [...axisChrs].find(function (c) { return chrCN(c) === "锁暝"; });
      const xinChain = xinKey ? ((ECHO_CONFIG[xinKey] || {}).chain || 0) : 0;
      const xinRes = xinKey ? { ying: 0, zhao: 0, tongyu: false } : null;   // 应世心 / 照世心 / 统御众机
      const suoChain = suoKey ? ((ECHO_CONFIG[suoKey] || {}).chain || 0) : 0;
      const suoRes = suoKey ? { wangzhi: 0, phase: "念起", jinsuoUntil: 0, xieqiUntil: 0, outroReadyUntil: 0 } : null;   // 妄执 / 念起·念深 / 禁锁契主 / 协契
      const qingKey = [...axisChrs].find(function (c) { return chrCN(c) === "清宵"; });
      const qingRes = qingKey ? { qin: 0, jian: 0, jinsheng: false, xinjian: 0 } : null;   // 琴心/剑韵/金声玉振/心剑意
      const qingState = qingKey ? { tianUsed: false, z01Boost: false, tianxin: true } : null;   // 天钧解锁 / 弦剑强化 / 天心空明
      const luKey = [...axisChrs].find(function (c) { return chrCN(c) === "陆·赫斯"; });
      const luState = luKey ? { layers: 0, golden: false, energy: 0 } : null;   // 终局之释义 / 黄金裁量 / 日髓能流
      const daniaRes = [...axisChrs].some(function (c) { return chrCN(c) === "达妮娅"; })
        ? { cores: 0, entropyUntil: 0, lastCore: 0, conformal: 0, vpor: 0 } : null;   // 黯核 / 熵变 / 共形 / 虚质粒子
      const xinMode = xinKey ? modeOfChr(xinKey) : null;
      let _duetCap = DUET.stacksMax + ([...axisChrs].some(function (c) { return (CHARS[c] || {}).duetCapBoost; }) ? 1 : 0);
      if (xinChain >= 6) _duetCap += 1;
      if (suoChain >= 6) _duetCap = Math.max(_duetCap, 4);
      const duetStacksCap = Math.min(4, _duetCap);
      // 偏谐值槽：按目标单值（处决时机由它判定）；莫宁谐振场在事件里刷新 fieldUntil
      const hg = { v: 0, lockUntil: 0, fieldUntil: -1, exec: 0, blocked: 0, peak: 0 };
      if (seed && seed.hgV != null) hg.v = seed.hgV;
      // 集谐干涉层数 = 1 + 队伍中「集谐响应」角色数（官方：每名响应者使层数上限 +1）
      const jxRespCount = [...axisChrs].filter(function (c) { return (CHARS[c] || {}).jxResp; }).length;
      const jxLayers = 1 + jxRespCount;
      const _hitOpts = { jxLayers: jxLayers, targetState: targetState };
      // 爱弥斯【共鸣模态】：延1「不可见的守候」→ 除自己外全队 +10% 全伤 20s；
      //   窗口内该角色附加【震谐·偏移】/【聚爆效应】后，自己的这份加深提升到 20%。
      const aimChr = [...axisChrs].find(function (c) { return chrCN(c) === "爱弥斯"; });
      const aimMode = aimChr ? modeOfChr(aimChr) : null;
      const aimSync = aimChr ? { value: 0 } : null;   // 爱弥斯【同步率】上限100
      const aimReso = aimChr ? { value: 0 } : null;   // 爱弥斯【共鸣率】上限100
      const aimDeep = new Map();   // chr -> { until, up }
      // 爱弥斯·震谐轨迹：响应【震谐·干涉】→ +10 层（上限 30 / 30s）；
      //   光翼共奏（e01/e11）额外 5 段，星屑共振（r21）后 10 段；每层使追加伤害倍率 +4%
      const aimState = (aimMode === "震谐") ? { trail: 0, until: -1, starUntil: -1, freeNext: false, extra: 0, peak: 0 } : null;
      // 达妮娅·未竟的谎言：聚爆模态 → 聚爆效应加深60%/30s；集谐模态 → 下一位登场 15%/16s（附加集谐偏移后 40%）
      const dyKey = [...axisChrs].find(function (c) { return chrCN(c) === "达妮娅"; });
      const dyMode = dyKey ? modeOfChr(dyKey) : null;
      const dyNext = new Map();   // chr -> { until, up }（仅集谐模态）
      // 安可1链：普攻命中叠热熔+3%×4（6s）
      const anKey = [...axisChrs].find(function (c) { return chrCN(c) === "安可"; });
      const anState = anKey ? { stacks: 0, until: 0, chain: ((ECHO_CONFIG[anKey] || {}).chain || 0) } : null;
      // 莫特斐：1链浮翼狂想期间队友放共鸣技能→2发加强音；5链 e01/e11→4发（伤害减半）
      const mtKey = [...axisChrs].find(function (c) { return chrCN(c) === "莫特斐"; });
      const mtState = mtKey ? { until: 0, chain: ((ECHO_CONFIG[mtKey] || {}).chain || 0) } : null;
      // 秋水3链：e01/e11 后雾气，下一次普攻/空中额外 2 颗子弹（共 50%）
      const qsKey = [...axisChrs].find(function (c) { return chrCN(c) === "秋水"; });
      const qsState = qsKey ? { mistUntil: 0, chain: ((ECHO_CONFIG[qsKey] || {}).chain || 0) } : null;
      // 卜灵：五雷荡煞阵 → 雷法·一气初动/两仪交泰/三才合一（6链 25%→50%）
      const blKey = [...axisChrs].find(function (c) { return chrCN(c) === "卜灵"; });
      const blState = blKey ? { stage: 0, until: 0, chain: ((ECHO_CONFIG[blKey] || {}).chain || 0) } : null;
      // 尤诺：苍白死光的祝颂（4%/层，10层；2链 10层额外+40%）
      const ynKey = [...axisChrs].find(function (c) { return chrCN(c) === "尤诺"; });
      const ynState = ynKey ? { stacks: 0, until: 0, domainUntil: 0, lastTick: 0, chain: ((ECHO_CONFIG[ynKey] || {}).chain || 0) } : null;
      // 千咲：虚无绞痕 → 直接伤害附加虚湮效应（4链 1s，基础 2s）
      const qxKey = [...axisChrs].find(function (c) { return chrCN(c) === "千咲"; });
      const qxState = qxKey ? { until: 0, lastVoid: -99, chain: ((ECHO_CONFIG[qxKey] || {}).chain || 0) } : null;
      // 釉瑚：4 个吉兆（e02-e05）→ 诗中物 e11 的对偶/联珠/合说加成
      const yhKey = [...axisChrs].find(function (c) { return chrCN(c) === "釉瑚"; });
      const yhState = yhKey ? { charms: [], chain: ((ECHO_CONFIG[yhKey] || {}).chain || 0) } : null;
      // 护盾/套装状态：护盾存在时触发「获得护盾」类套装
      const shieldState = { amount: 0, until: 0, source: "", lastSoh: -99 };
      const sohWindow = new Map();   // chr -> 画地类被动窗口
      const setStack = new Map();   // chr|set -> {stacks,until,last}
      const utilityState = { interruptUntil: 0, pullUntil: 0, noDeathUntil: 0 };
      const energyState = new Map();   // chr -> 协奏能量累计
      // 护盾事件 → 荣斗/冥途套装（技能护盾与受击护盾共用）
      function applyShieldSets(t) {
        for (const _c of axisChrs) {
          const _set = (ECHO_CONFIG[_c] || {}).set;
          if (_set !== "rdzfzg" && _set !== "mtyxzd") continue;
          const _key = _c + "|" + _set;
          let _st = setStack.get(_key);
          if (!_st) { _st = { stacks: 0, until: 0, last: -99 }; setStack.set(_key, _st); }
          if (t - _st.last >= 0.5) {
            _st.stacks = Math.min(_set === "rdzfzg" ? 5 : 4, _st.stacks + 1);
            _st.until = t + (_set === "rdzfzg" ? 4 : 5);
            _st.last = t;
          }
          const _who = (CHARS[_c] || {}).name || _c;
          if (_st.stacks > 0 && t <= _st.until) {
            if (_set === "rdzfzg") {
              buffMap.set("set_rd_" + _c, {
                id: "set_rd_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层", zone: "atk",
                value: 0.06 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
              buffMap.set("set_rd_cdm_" + _c, {
                id: "set_rd_cdm_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层爆伤", zone: "cdm",
                value: 0.04 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
            } else {
              buffMap.set("set_mt_" + _c, {
                id: "set_mt_" + _c, name: "冥途夜行之灯·护盾" + _st.stacks + "层", zone: "crit",
                value: 0.05 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
              if (_st.stacks >= 4) {
                buffMap.set("set_mt_elem_" + _c, {
                  id: "set_mt_elem_" + _c, name: "冥途夜行之灯·满层热熔+15%", zone: "elem",
                  elemType: "热熔", value: 0.15, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
                });
              }
            }
          }
        }
      }
      // 莫宁：静质量能 / 相对动能 / 广域观测模式
      const moKey = [...axisChrs].find(function (c) { return chrCN(c) === "莫宁"; });
      const mo = moKey
        ? { mode: "基准", jing: 0, xiang: 0, wideUntil: -1, z11: 0, z21: 0, blocked: 0 } : null;
      let prevChr = null;
      for (const ev of fullAxis) {
        // 人工前置：轴行填「前置」或勾「满足」时，释放前把对应资源顶满（用于原文未给获取量的机制）
        const _pre = Math.max(0, Number(ev.pre) || 0);
        const _flag = !!ev.flag;
        if (_pre > 0 || _flag) {
          const _skPre = String(ev.skill);
          if (zf && _skPre === "z13") zf.yan = _pre > 0 ? _pre : Math.max(zf.yan, ZANFEI_PASSIVE.spendCap);
          if (luState && ["e11", "e21", "e31"].indexOf(_skPre) >= 0) luState.energy = _pre > 0 ? _pre : 300;
          if (daniaRes && _skPre === "r31") daniaRes.conformal = _pre > 0 ? _pre : 100;
          if (daniaRes && _skPre === "r02") daniaRes.cores = _pre > 0 ? _pre : Math.max(daniaRes.cores, 3);
          if (daniaRes && ["a11", "a12", "a13", "a14"].indexOf(_skPre) >= 0 && _hitOpts) {
            _hitOpts.daniaVpor = _pre > 0 ? _pre : (_flag ? 1 : 0);
          }
          if (aimSync && ["e01", "e11"].indexOf(_skPre) >= 0) aimSync.value = _pre > 0 ? _pre : 100;
          if (aimSync && _skPre === "r31") aimSync.value = _pre > 0 ? _pre : 100;
          if (aimReso && _skPre === "r31") aimReso.value = _pre > 0 ? _pre : 100;
          if (qingRes && _skPre === "z11") qingRes.xinjian = _pre > 0 ? _pre : 100;
          if (xinRes && _skPre === "z04") xinRes.ying = _pre > 0 ? _pre : 100;
          if (xinRes && _skPre === "z06") xinRes.zhao = 0;
          if (suoRes && (_skPre === "e03" || _skPre === "e04")) suoRes.wangzhi = _pre > 0 ? _pre : 800;
          if (mo && _skPre === "z11") mo.jing = _pre > 0 ? _pre : 100;
          if (mo && _skPre === "z21") mo.xiang = _pre > 0 ? _pre : 100;
          if (duet && _flag) {
            duet.stacks = Math.max(1, duet.stacks);
            duet.until = (ev.t || 0) + DUET.stackDur;
          }
        }
        // 时间推进：衰减 / 超时清零（DOT 结算在 nowActive 之后）
        const _dt = Math.max(0, (ev.t || 0) - prevT);
        stateTick(targetState, _dt, ev.t || 0, teamHasQX);
        prevT = ev.t || 0;
        // 触发 buff：该技能触发的 buff 从当前时刻起生效 dur 秒；同 id 重复触发则刷新窗口
        TL.triggerBuffs(ev, _allBuffs, buffMap, { axisChrs: axisChrs, targetState: targetState, appliedEffects: appliedEffects, nextChr: nextChrMap.get(ev) || null, cfg: function (c) { return ECHO_CONFIG[c] || {}; } });   // P3b
        // 爱弥斯共鸣模态：延1 施放时重置窗口；每次事件刷新/清理「除自己外」的加深 buff
        if (aimMode) {
          if (chrCN(ev.chr) === "爱弥斯" && String(ev.skill) === "延1") {
            for (const _k of [...buffMap.keys()]) if (_k.indexOf("aim_mode_") === 0) buffMap.delete(_k);
            aimDeep.clear();
            for (const _c of axisChrs) {
              if (chrCN(_c) === "爱弥斯") continue;
              aimDeep.set(_c, { until: (ev.t || 0) + 20, up: false });
            }
          }
          for (const [_c, _st] of [...aimDeep]) {
            if ((ev.t || 0) > _st.until) { aimDeep.delete(_c); buffMap.delete("aim_mode_" + _c); continue; }
            buffMap.set("aim_mode_" + _c, {
              id: "aim_mode_" + _c,
              name: "爱弥斯·共鸣模态(" + aimMode + ")·全伤加深" + (_st.up ? 20 : 10) + "%",
              zone: "deep", value: _st.up ? 0.20 : 0.10, start: 0, end: _st.until,
              forChr: [_c], scope: "team", who: "爱弥斯", desc: "除爱弥斯外；附加对应偏移/效应后 10%→20%"
            });
          }
        }
        // 达妮娅·未竟的谎言（模态延奏）：聚爆 → 聚爆效应加深60%/30s；集谐 → 下一位 15%/16s（附加集谐偏移后40%）
        if (dyMode) {
          const _tD = ev.t || 0;
          if (chrCN(ev.chr) === "达妮娅" && String(ev.skill) === "延1") {
            if (dyMode === "聚爆") {
              for (const _k of [...buffMap.keys()]) if (_k.indexOf("da_yy_jx_") === 0) buffMap.delete(_k);
              dyNext.clear();
              buffMap.set("da_yy_pb", {
                id: "da_yy_pb", name: "达妮娅延奏·聚爆效应伤害加深60%(30s)",
                zone: "effectdeep", effect: "聚爆效应", value: 0.60, start: _tD, end: _tD + 30, scope: "team", who: "达妮娅"
              });
            } else {
              buffMap.delete("da_yy_pb");
              for (const _k of [...buffMap.keys()]) if (_k.indexOf("da_yy_jx_") === 0) buffMap.delete(_k);
              dyNext.clear();
              const _nx = nextChrMap.get(ev);
              if (_nx) dyNext.set(_nx, { until: _tD + 16, up: false });
            }
          }
          if (dyMode === "集谐") {
            for (const [_c, _st] of [...dyNext]) {
              if (_tD > _st.until) { dyNext.delete(_c); buffMap.delete("da_yy_jx_" + _c); continue; }
              buffMap.set("da_yy_jx_" + _c, {
                id: "da_yy_jx_" + _c,
                name: "达妮娅延奏·下一位全伤加深" + (_st.up ? 40 : 15) + "%(16s)",
                zone: "deep", value: _st.up ? 0.40 : 0.15, start: 0, end: _st.until, forChr: [_c], scope: "team", who: "达妮娅"
              });
            }
          }
        }
        // 常驻 buff（dur>=999）补全：若整个轴内从未有该角色技能，则从轴起点算起
        const nowActive = [...buffMap.values()].filter(b => ev.t >= b.start && ev.t <= b.end);
        const _dot = TL.dotStep(ev, targetState, nowActive);   // P3c
        if (_dot.dmg) { effTotal += _dot.dmg; for (const _dd of _dot.details) effDetail.push(_dd); }
        const sd = skillDef(ev.chr, ev.skill);
        const _effCap = effCapOf(nowActive);            // 效应层数上限提升（zone:"effCap"）
        // 爱弥斯：二段蓄力 +100 同步率；光翼共奏/终结消耗
        if (aimSync && chrCN(ev.chr) === "爱弥斯") {
          const _skA = String(ev.skill);
          if (_skA === "z02" || _skA === "z12") aimSync.value = Math.min(100, aimSync.value + 100);
          if ((_skA === "e01" || _skA === "e11") && aimSync.value >= 100) aimSync.value -= 100;
          if (_skA === "r31") { aimSync.value = 0; if (aimReso) aimReso.value = 0; }
        }
        // 陆·赫斯：斩杀日冕 +1 层终局之释义；r1 消耗
        if (luState && chrCN(ev.chr) === "陆·赫斯") {
          const _skL = String(ev.skill);
          if (_hitOpts) {
            _hitOpts.luLayers = luState.layers;
            _hitOpts.luGolden = luState.golden;
            _hitOpts.luChain = (ECHO_CONFIG[ev.chr] || {}).chain || 0;
          }
          if (sd && sd.type === "变奏") luState.energy = Math.min(300, luState.energy + 100);
          if (["e11", "e21", "e31"].indexOf(_skL) >= 0) {
            luState.layers = Math.min(3, luState.layers + 1);
            const _luE = Math.max(ev.res || 0, luState.energy);
            if (_skL === "e31") luState.golden = (_luE >= 300);
            if (luState.energy >= 100) luState.energy -= 100;
          }
        }
        // 达妮娅：熵变强化期间每12s获得1枚黯核（上限3）；r21/r31 启动熵变
        if (daniaRes && chrCN(ev.chr) === "达妮娅") {
          const _tD = ev.t || 0, _skD = String(ev.skill);
          if (_tD <= daniaRes.entropyUntil) {
            const _nD = Math.floor((_tD - daniaRes.lastCore) / 12);
            if (_nD > 0) {
              daniaRes.cores = Math.min(3, daniaRes.cores + _nD);
              daniaRes.lastCore += _nD * 12;
            }
          }
          if (_skD === "r21") { daniaRes.entropyUntil = _tD + 12; daniaRes.lastCore = _tD; }
          if (_skD === "r31") { daniaRes.entropyUntil = _tD + 30; daniaRes.lastCore = _tD; }
          if (_skD === "r02") daniaRes.conformal = Math.min(100, daniaRes.conformal + 40);
          if (_skD === "r31" && daniaRes.conformal >= 100) daniaRes.conformal = 0;   // 满能量施放终结，消耗全部
          if (_skD === "变01" || _skD === "变11" || _skD === "e01") {
            daniaRes.vpor = Math.min(100, daniaRes.vpor + 25);   // 变奏/拟态泡泡 +25 虚质粒子
          }
          if (_hitOpts) _hitOpts.daniaCores = daniaRes.cores;
        }
        // 清宵：琴心（行罚+45；金声玉振再+30）/ 剑韵（改韵易调+30）
        if (qingRes && chrCN(ev.chr) === "清宵") {
          const _skQ = String(ev.skill);
          if (_hitOpts) {
            _hitOpts.qingTianUsed = !!(qingState && qingState.tianUsed);
            _hitOpts.qingZ01Boost = !!(qingState && qingState.z01Boost);
          }
          if (_skQ === "e01") {
            qingRes.qin = Math.min(100, qingRes.qin + 45 + (qingRes.jinsheng ? 30 : 0));
            qingRes.jinsheng = false;
          } else if (_skQ === "变1") {
            qingRes.jian = Math.min(100, qingRes.jian + 30);
            qingRes.jinsheng = true;
          } else if (_skQ === "z01") {
            qingRes.qin = 0; qingRes.jian = 0;
          }
          if (_skQ === "z11" && qingState) qingState.tianUsed = true;
          if (_skQ === "z01" && qingState) qingState.z01Boost = true;   // 弦剑→下一次天钧 +100%
          if (_skQ === "z11" && qingState) { qingState.z01Boost = false; qingState.tianxin = false; qingRes.xinjian = 0; }
        }
        // 锁暝：妄执（共鸣解放/变奏 +200；上限800）
        if (suoRes && chrCN(ev.chr) === "锁暝") {
          const _skS = String(ev.skill);
          if (_hitOpts) _hitOpts.suoJin = (ev.t || 0) < suoRes.jinsuoUntil;
          if (_skS === "r01" || (sd && sd.type === "变奏")) {
            suoRes.wangzhi = Math.min(800, suoRes.wangzhi + 200);
          }
          if (_skS === "e01") {
            suoRes.jinsuoUntil = (ev.t || 0) + 12; suoRes.wangzhi = 0;   // 破隙：禁锁契主12s
            if (duet) { duet.stacks = 0; duet.until = (ev.t || 0); }        // 移除同奏/同奏增益
            energyState.set("锁暝", Math.max(0, (energyState.get("锁暝") || 0) - 20));   // 消耗20协奏
          }
          if (_skS === "a10" || _skS === "a11") {
            suoRes.phase = "念劫";
            if (_hitOpts) _hitOpts.suoJinjie = true;
          }
          if (_skS === "r01" || _skS === "a10") suoRes.outroReadyUntil = (ev.t || 0) + 8;   // 解锁协契延奏窗口
          if (_skS === "延1" && duet && duet.stacks > 0) {
            suoRes.xieqiUntil = (ev.t || 0) + 30;   // 有同奏→协契30s
            const _nx = nextChrMap.get(ev);
            if (_nx && (ev.t || 0) < suoRes.outroReadyUntil) {
              const _vX = 0.30 + 0.20 * Math.min(2, duet.stacks);   // 30% + 20%/层，最多+40%
              buffMap.set("suo_xieqi_elem", {
                id: "suo_xieqi_elem", name: "锁暝协契·导电增伤",
                zone: "elem", elemType: "导电", value: _vX, start: (ev.t || 0), end: (ev.t || 0) + 8,
                forChr: [_nx], scope: "team", who: "锁暝协契"
              });
            }
          }
          if (_skS === "e03") suoRes.phase = "念深";
          else if (_skS === "e04" || _skS === "a10" || _skS === "a11") suoRes.phase = "念起";
        }
        // 心：应世心 / 照世心（变奏应世相 +60；同奏下变奏照世相 +300）
        if (xinRes && chrCN(ev.chr) === "心") {
          const _skX = String(ev.skill);
          if (["变1", "变2", "变3"].indexOf(_skX) >= 0) xinRes.ying = Math.min(100, xinRes.ying + 60);
          if (["变5", "变6"].indexOf(_skX) >= 0) xinRes.zhao = Math.min(300, xinRes.zhao + 300);
          if (_skX === "e03") xinRes.tongyu = true;    // 万阙连衡 → 统御众机
          if (_skX === "z06") xinRes.tongyu = false;   // 临寰宇结束统御
        }
        // 莫宁：静质量能 / 相对动能 / 广域观测（官方原文见 MONING 注释）
        let _moOK = true, _moWhy = "";
        const _moJingBefore = mo ? mo.jing : 0, _moXiangBefore = mo ? mo.xiang : 0;
        if (mo && chrCN(ev.chr) === "莫宁") {
          const _skM = String(ev.skill), _tM = ev.t || 0;
          if (mo.mode === "广域" && _tM > mo.wideUntil) { mo.mode = "基准"; mo.xiang = 0; }
          const _segsM = (sd && sd.hits && sd.hits.length) ? sd.hits.length : 1;
          if (_skM === "变1") {
            mo.mode = "广域"; mo.wideUntil = _tM + MONING.wideDur; mo.jing = 0; mo.xiang = 0;
            hg.fieldUntil = _tM + MONING.fieldDur;
            moFieldBuffs(buffMap, _tM);
          } else if (mo.mode === "基准") {
            if (MONING.jingSkills.indexOf(_skM) >= 0) {
              mo.jing = Math.min(MONING.jingMax, mo.jing + MONING.gain * Math.max(1, _segsM));
            }
            if (_skM === "z11") {
              if (mo.jing >= MONING.jingMax - 1e-9) {
                mo.jing = 0; mo.mode = "广域"; mo.wideUntil = _tM + MONING.wideDur; mo.xiang = 0; mo.z11++;
                hg.fieldUntil = _tM + MONING.fieldDur;
                moFieldBuffs(buffMap, _tM);
              } else { _moOK = false; _moWhy = "静质量能未满 " + Math.round(mo.jing) + "/100"; mo.blocked++; }
            } else if (_skM === "z21") {
              _moOK = false; _moWhy = "基准模式下无法施放重击·反演"; mo.blocked++;
            }
          } else {
            if (MONING.xiangSkills.indexOf(_skM) >= 0) {
              mo.xiang = Math.min(MONING.xiangMax, mo.xiang + MONING.gain * Math.max(1, _segsM));
            }
            if (_skM === "z21") {
              if (mo.xiang >= MONING.xiangMax - 1e-9) { mo.xiang = 0; mo.z21++; }
              else { _moOK = false; _moWhy = "相对动能未满 " + Math.round(mo.xiang) + "/100"; mo.blocked++; }
            } else if (_skM === "z11") {
              _moOK = false; _moWhy = "广域观测模式下无法施放位势转换"; mo.blocked++;
            }
          }
        }
        // ── 偏谐值槽：处决合法性 + 莫宁谐振场累积效率 ──
        const _isHarm = !!sd && sd.type === "谐度破坏";
        const _tEv = ev.t || 0;
        // 莫宁【谐振场】/【强谐振场】（r01/r11）25s，范围内全队偏谐值累积效率 +50%
        if (chrCN(ev.chr) === "莫宁" && (String(ev.skill) === "r01" || String(ev.skill) === "r11")) {
          hg.fieldUntil = _tEv + HARM_GAUGE.fieldDur;
        }
        // 处决：偏谐值满才能施放；成功后清零 + 进入锁定（官方 5s 真空期）
        let _execOK = true, _hgWhy = "";
        const _hgBefore = hg.v;
        if (_isHarm) {
          if (hg.v < HARM_GAUGE.max - 1e-9) {
            _execOK = false;
            _hgWhy = "偏谐值未满 " + Math.round(hg.v) + "/" + HARM_GAUGE.max;
            hg.blocked++;
          } else {
            hg.v = 0;
            hg.lockUntil = _tEv + HARM_GAUGE.lockout;
            hg.exec++;
          }
        }
        const _hs = (_isHarm && _execOK) ? TL.harmStep(sd, ev, targetState, axisChrs, nowActive) : { dmg: 0, details: [] };   // P3c
        // 清宵【心识锁定】：队伍每次附加【集谐·干涉】→ 目标 +1 层（上限15）
        if (_hs.details && _hs.details.some(function (d) { return /集谐·干涉/.test(String(d.kind || "")); })) {
          const _q0 = targetState["心识锁定"] || { stacks: 0, until: 0 };
          targetState["心识锁定"] = { stacks: Math.min(15, (_q0.stacks || 0) + 1), until: _tEv + 30 };
        }
        // 莫宁：对观测标记目标处决 → 干涉标记 8s + 全队暴伤（按莫宁共鸣效率，每超过100% 1点=0.2%，上限32%）
        if (mo && _isHarm && _execOK && targetState["观测标记"] && (targetState["观测标记"].until || 0) > _tEv) {
          targetState["干涉标记"] = { stacks: 1, until: _tEv + 8 };
          const _mbE = echoBonus(moKey);
          const _erManual = (ECHO_CONFIG[moKey] || {}).er;
          const _er = 100 + ((_erManual != null) ? _erManual : ((_mbE.erPct || 0) * 100));
          const _cdm = Math.min(0.32, Math.max(0, (_er - 100) * 0.002));
          if (_cdm > 0) {
            buffMap.set("mo_interfere_cdm", {
              id: "mo_interfere_cdm", name: "莫宁干涉标记·全队暴伤+" + (_cdm * 100).toFixed(1) + "%",
              zone: "cdm", value: _cdm, team: true, start: 0, end: _tEv + 8, who: "莫宁"
            });
          }
        }
        // 爱弥斯·震谐轨迹：队友响应震谐干涉 → +10 层；r21 星屑共振 + 下一次光翼共奏免消耗
        if (aimState) {
          if (_tEv > aimState.until) aimState.trail = 0;
          if (_hs.details.some(function (d) { return d.kind === "震谐·干涉"; })) {
            aimState.trail = Math.min(30, aimState.trail + 10);
            aimState.until = _tEv + 30;
            if (aimState.trail > aimState.peak) aimState.peak = aimState.trail;
          }
          if (chrCN(ev.chr) === "爱弥斯" && String(ev.skill) === "r21") {
            aimState.starUntil = _tEv + 30;
            aimState.freeNext = true;
          }
        }
        if (_hs.dmg) { effTotal += _hs.dmg; for (const _hd of _hs.details) effDetail.push(_hd); }
        // ---- 赞妮【焰光】状态推进（灼焰形态超时 / 余烬过期 / 上限回收）——必须排在「附加即结算」之前 ----
        if (zf) {
          if (zf.blaze >= 0 && (ev.t || 0) > zf.blaze) zf.blaze = -1;          // 灼焰形态 8s 到点
          zf.embers = zf.embers.filter(function (u) { return u > (ev.t || 0); });  // 烈阳余烬每层 6s
          if (zf.yan > zanfeiCap(zf, ev.t || 0)) zf.yan = zanfeiCap(zf, ev.t || 0);
        }
        // zf 传进 applyEffects：赞妮在场时「光噪附加即结算」（只对光噪，其它异常效应不受影响）
        const _ap = TL.applyEffects(sd, ev, targetState, appliedEffects, teamHasQX, _effCap, nowActive, zf);   // P3d
        if (_ap.dmg) { effTotal += _ap.dmg; for (const _ad of _ap.details) effDetail.push(_ad); }
        // 心4链：附加【电磁效应】/【电磁爆发】→ 全队全属性伤害+20%/30s
        if (xinChain >= 4) {
          const _apX = [];
          if (sd.applyEffect) _apX.push(String(sd.applyEffect));
          if (sd.eff) _apX.push(String(sd.eff));
          const _ceX = (CHARS[ev.chr] && CHARS[ev.chr].effects) || [];
          for (const _e of _ceX) _apX.push(String(_e));
          if (_apX.indexOf("电磁效应") >= 0 || _apX.indexOf("电磁爆发") >= 0) {
            buffMap.set("xin_c4_elem", {
              id: "xin_c4_elem", name: "心4链·全队全属性+20%(30s)", zone: "elem",
              value: 0.20, start: (ev.t || 0), end: (ev.t || 0) + 30, scope: "team", who: "心"
            });
          }
        }
        // 安可1链：普攻命中 → 热熔伤害+3%/层（最多4层，6s）
        if (anState && anState.chain >= 1 && chrCN(ev.chr) === "安可") {
          const _tA = ev.t || 0;
          if (_tA > anState.until) anState.stacks = 0;
          if (sd.type === "普攻") { anState.stacks = Math.min(4, anState.stacks + 1); anState.until = _tA + 6; }
          if (anState.stacks > 0) {
            buffMap.set("an_c1_elem", {
              id: "an_c1_elem", name: "安可1链·热熔+" + (3 * anState.stacks) + "%(6s)", zone: "elem",
              value: 0.03 * anState.stacks, start: 0, end: anState.until, forChr: ["安可"], scope: "self", who: "安可"
            });
          } else if (buffMap.has("an_c1_elem")) buffMap.delete("an_c1_elem");
        }
        // 莫特斐/秋水状态推进
        if (mtState && chrCN(ev.chr) === "莫特斐" && String(ev.skill) === "r01") mtState.until = (ev.t || 0) + 30;
        if (qsState && chrCN(ev.chr) === "秋水" && (String(ev.skill) === "e01" || String(ev.skill) === "e11")) qsState.mistUntil = (ev.t || 0) + 8;
        // 卜灵：飞雷诀·归一 → 五雷荡煞阵；两次变奏 → 两仪交泰/三才合一
        if (blState && chrCN(ev.chr) === "卜灵" && String(ev.skill) === "e11") {
          blState.stage = 1; blState.until = (ev.t || 0) + 24;
        }
        if (blState && blState.stage > 0 && (ev.t || 0) <= blState.until && sd.type === "变奏" && blState.stage < 3) {
          blState.stage++;
        }
        if (blState && blState.stage >= 2 && (ev.t || 0) <= blState.until) {
          const _blVal = blState.stage >= 3 ? (blState.chain >= 6 ? 0.50 : 0.25) : 0.10;
          buffMap.set("bl_sanji", {
            id: "bl_sanji", name: "雷法·" + (blState.stage >= 3 ? "三才合一" : "两仪交泰")
              + " 共鸣技能+" + (_blVal * 100) + "%", zone: "skill", skillTypes: ["共鸣技能"], value: _blVal,
            start: 0, end: blState.until, team: true, scope: "onfield", who: "卜灵"
          });
        } else if (buffMap.has("bl_sanji")) buffMap.delete("bl_sanji");
        // 丹瑾2链：目标带【朱蚀之刻】时，丹瑾伤害+20%
        if (chrCN(ev.chr) === "丹瑾" && ((((ECHO_CONFIG[ev.chr] || {}).chain) || 0) >= 2)
          && stateStacks(targetState, "朱蚀之刻") > 0) {
          buffMap.set("dj_c2_dmg", {
            id: "dj_c2_dmg", name: "丹瑾2链·对朱蚀之刻目标伤害+20%", zone: "dmg",
            value: 0.20, forChr: ["丹瑾"], start: 0, end: 1e4, scope: "self", who: "丹瑾"
          });
        } else if (buffMap.has("dj_c2_dmg")) buffMap.delete("dj_c2_dmg");
        // 尤诺：苍白死光的祝颂
        if (ynState && chrCN(ev.chr) === "尤诺" && (sd.type === "变奏" || sd.type === "共鸣解放")) {
          ynState.stacks = Math.max(ynState.stacks, 5);
          ynState.until = (ev.t || 0) + 10; ynState.lastTick = ev.t || 0;
        }
        if (ynState && chrCN(ev.chr) === "尤诺" && String(ev.skill) === "e4") {
          ynState.domainUntil = (ev.t || 0) + 25; ynState.lastTick = ev.t || 0;
        }
        if (ynState) {
          const _tY = ev.t || 0;
          if (_tY > ynState.until) ynState.stacks = 0;
          if (ynState.stacks > 0 && _tY <= ynState.domainUntil && _tY - ynState.lastTick >= 0.5) {
            const _gY = Math.floor((_tY - ynState.lastTick) / 0.5);
            ynState.stacks = Math.min(10, ynState.stacks + _gY);
            ynState.lastTick += _gY * 0.5; ynState.until = _tY + 10;
          }
          if (ynState.stacks > 0) {
            buffMap.set("yn_c1_deep", {
              id: "yn_c1_deep", name: "苍白死光的祝颂×" + ynState.stacks, zone: "deep",
              value: 0.04 * ynState.stacks, start: 0, end: ynState.until, team: true, scope: "onfield", who: "尤诺"
            });
            if (ynState.chain >= 2 && ynState.stacks >= 10) {
              buffMap.set("yn_c2_deep", {
                id: "yn_c2_deep", name: "尤诺2链·苍白死光10层额外+40%", zone: "deep",
                value: 0.40, start: 0, end: ynState.until, team: true, scope: "onfield", who: "尤诺"
              });
            } else if (buffMap.has("yn_c2_deep")) buffMap.delete("yn_c2_deep");
          } else {
            if (buffMap.has("yn_c1_deep")) buffMap.delete("yn_c1_deep");
            if (buffMap.has("yn_c2_deep")) buffMap.delete("yn_c2_deep");
          }
        }
        // 千咲：虚无绞痕 + 直接伤害附加虚湮效应
        if (qxState && !ev.auto) {
          const _tQ = ev.t || 0;
          if (chrCN(ev.chr) === "千咲") qxState.until = _tQ + 30;
          if (_tQ <= qxState.until) {
            const _qIcd = qxState.chain >= 4 ? 1 : 2;
            if (_tQ - qxState.lastVoid >= _qIcd) {
              stackAdd(targetState, "虚湮效应", 1, _tQ, teamHasQX, _effCap);
              appliedEffects.add("虚湮效应");
              qxState.lastVoid = _tQ;
            }
          }
        }
        // 奥古斯塔：造成伤害时获得护盾（0.5s ICD）
        const _soh = (!ev.auto && CHARS[ev.chr] && CHARS[ev.chr].shieldOnHit) ? CHARS[ev.chr].shieldOnHit : null;
        if (_soh && _soh.requires && _soh.requires.indexOf(String(ev.skill)) >= 0) {
          sohWindow.set(ev.chr, (ev.t || 0) + 15);
        }
        if (_soh) {
          const _tP = ev.t || 0;
          const _win = !_soh.requires || _tP <= (sohWindow.get(ev.chr) || 0);
          if (_win && _tP - (shieldState.lastSoh == null ? -99 : shieldState.lastSoh) >= (_soh.icd || 0.5)) {
            const _stat = _soh.stat === "atk" ? whiteAtkOf(ev.chr)
              : _soh.stat === "def" ? ((CHARS[ev.chr] || {}).def || 0)
                : ((CHARS[ev.chr] || {}).life || 0);
            shieldState.amount = (_soh.flat || 0) + (_soh.pct || 0) * _stat;
            shieldState.until = _tP + (_soh.dur || 5);
            shieldState.source = ev.chr;
            shieldState.lastSoh = _tP;
            applyShieldSets(_tP);
          }
        }
        // 釉瑚：吉兆组合 → 诗中物伤害加成（2链额外生效一次）
        if (yhState && chrCN(ev.chr) === "釉瑚") {
          const _sidY = String(ev.skill);
          if (["e02", "e03", "e04", "e05"].indexOf(_sidY) >= 0) {
            yhState.charms.push(_sidY);
            if (yhState.charms.length > 4) yhState.charms.shift();
            if (yhState.charms.length === 4) {
              const _cnt = {};
              yhState.charms.forEach(function (c) { _cnt[c] = (_cnt[c] || 0) + 1; });
              const _vals = Object.keys(_cnt).map(function (k) { return _cnt[k]; });
              const _max = Math.max.apply(null, _vals);
              let _combo = 0, _comboName = "";
              if (_max >= 3) { _combo = 1.75; _comboName = _max === 4 ? "合说·联珠" : "联珠"; }
              else if (_max === 2 && _vals.filter(function (v) { return v === 2; }).length >= 2) { _combo = 0; _comboName = "双关"; }
              else if (_max === 2) { _combo = 0.70; _comboName = "对偶"; }
              if (_combo > 0) {
                buffMap.set("yh_combo", {
                  id: "yh_combo", name: "诗中物·" + _comboName + (yhState.chain >= 2 ? "（2链额外一次）" : ""),
                  zone: "mult", value: _combo * (yhState.chain >= 2 ? 2 : 1), onlySkills: ["e11"],
                  start: 0, end: (ev.t || 0) + 10, forChr: ["釉瑚"], scope: "self", who: "釉瑚"
                });
              } else if (buffMap.has("yh_combo")) buffMap.delete("yh_combo");
            }
          }
          if (_sidY === "e11") {
            yhState.charms = [];
            if (buffMap.has("yh_combo")) buffMap.delete("yh_combo");
          }
        }
        // 能量回复：协奏能量（数据 energy.concerto）
        if (sd.energy && sd.energy.concerto) {
          const _cVal = Number(sd.energy.concerto) || 0;
          if (_cVal) energyState.set(ev.chr, (energyState.get(ev.chr) || 0) + _cVal);
        }
        // 抗打断 / 牵引 / 不倒下：只记录状态窗口，供后续套装/技能判定
        if (sd.utility) {
          const _tU = ev.t || 0;
          if (sd.utility.interrupt) utilityState.interruptUntil = Math.max(utilityState.interruptUntil, _tU + sd.utility.interrupt);
          if (sd.utility.pull) utilityState.pullUntil = Math.max(utilityState.pullUntil, _tU + sd.utility.pull);
          if (sd.utility.noDeath) utilityState.noDeathUntil = Math.max(utilityState.noDeathUntil, _tU + sd.utility.noDeath);
        }
        // 治疗事件：触发「提供治疗」类套装
        if (sd.heal) {
          const _tH = ev.t || 0;
          for (const _c of axisChrs) {
            const _set = (ECHO_CONFIG[_c] || {}).set;
            const _who = (CHARS[_c] || {}).name || _c;
            if (_set === "yinshi") {
              buffMap.set("set_yin_atk_" + _c, {
                id: "set_yin_atk_" + _c, name: "隐世回光·治疗→全队攻击+15%(30s)",
                zone: "atk", value: 0.15, start: 0, end: _tH + 30, team: true, who: _who
              });
            } else if (_set === "xgxhz") {
              const _hb = (ECHO_CONFIG[_c] || {}).harmBoost;
              const _v = Math.min(0.25, 0.002 * ((_hb === undefined) ? 10 : _hb));
              buffMap.set("set_xg_atk_" + _c, {
                id: "set_xg_atk_" + _c, name: "星构寻辉·治疗→全队攻击+" + (_v * 100).toFixed(1) + "%(4s)",
                zone: "atk", value: _v, start: 0, end: _tH + 4, team: true, who: _who
              });
            }
          }
        }
        // 护盾：记录护盾量，并触发「获得护盾」类套装
        if (sd.shield) {
          const _sh = sd.shield;
          const _stat = _sh.stat === "atk" ? whiteAtkOf(ev.chr)
            : _sh.stat === "def" ? ((CHARS[ev.chr] || {}).def || 0)
              : ((CHARS[ev.chr] || {}).life || 0);
          shieldState.amount = (_sh.pct || 0) * _stat;
          shieldState.until = (ev.t || 0) + (_sh.dur || 10);
          shieldState.source = ev.chr;
          const _tS = ev.t || 0;
          for (const _c of axisChrs) {
            const _set = (ECHO_CONFIG[_c] || {}).set;
            if (_set !== "rdzfzg" && _set !== "mtyxzd") continue;
            const _key = _c + "|" + _set;
            let _st = setStack.get(_key);
            if (!_st) { _st = { stacks: 0, until: 0, last: -99 }; setStack.set(_key, _st); }
            if (_tS - _st.last >= 0.5) {
              _st.stacks = Math.min(_set === "rdzfzg" ? 5 : 4, _st.stacks + 1);
              _st.until = _tS + (_set === "rdzfzg" ? 4 : 5);
              _st.last = _tS;
            }
            const _who = (CHARS[_c] || {}).name || _c;
            if (_st.stacks > 0 && _tS <= _st.until) {
              if (_set === "rdzfzg") {
                buffMap.set("set_rd_" + _c, {
                  id: "set_rd_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层", zone: "atk",
                  value: 0.06 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
                });
                buffMap.set("set_rd_cdm_" + _c, {
                  id: "set_rd_cdm_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层爆伤", zone: "cdm",
                  value: 0.04 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
                });
              } else {
                buffMap.set("set_mt_" + _c, {
                  id: "set_mt_" + _c, name: "冥途夜行之灯·护盾" + _st.stacks + "层", zone: "crit",
                  value: 0.05 * _st.stacks, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
                });
                if (_st.stacks >= 4) {
                  buffMap.set("set_mt_elem_" + _c, {
                    id: "set_mt_elem_" + _c, name: "冥途夜行之灯·满层热熔+15%", zone: "elem",
                    elemType: "热熔", value: 0.15, start: 0, end: _st.until, forChr: [_c], scope: "self", who: _who
                  });
                }
              }
            }
          }
        }
        // 爱弥斯共鸣模态：该角色在窗口内附加了对应状态 → 自己那份加深 10%→20%（下一次命中起）
        if (aimMode) {
          const _st = aimDeep.get(ev.chr);
          if (_st && !_st.up) {
            const _applied = [];
            if (sd.applyOffset) _applied.push(String(sd.applyOffset));
            if (sd.applyEffect) _applied.push(String(sd.applyEffect));
            if (sd.eff) _applied.push(String(sd.eff));
            const _ce = (CHARS[ev.chr] && CHARS[ev.chr].effects) || [];
            for (const _e of _ce) _applied.push(String(_e));
            const _need = (aimMode === "震谐") ? "震谐·偏移" : "聚爆效应";
            if (_applied.indexOf(_need) >= 0) _st.up = true;
          }
        }
        // 达妮娅：r21 帷幕终景·布景之形 → 熵变强化·幻灭之形，攻击 +30%/12s
        if (chrCN(ev.chr) === "达妮娅" && String(ev.skill) === "r21") {
          buffMap.set("dania_entropy_atk", {
            id: "dania_entropy_atk", name: "达妮娅·熵变强化·幻灭之形 攻击+30%(12s)",
            zone: "atk", value: 0.30, start: (ev.t || 0), end: (ev.t || 0) + 12, forChr: ["达妮娅"], scope: "self", who: "达妮娅"
          });
        }
        // 莫宁重击·反演命中 → 观测标记 30s
        if (mo && chrCN(ev.chr) === "莫宁" && String(ev.skill) === "z21" && _moOK) {
          targetState["观测标记"] = { stacks: 1, until: (ev.t || 0) + 30 };
        }
        // 达妮娅·集谐延奏：下一位角色在窗口内附加【集谐·偏移】→ 自身全伤加深 15%→40%
        if (dyMode === "集谐") {
          const _stD = dyNext.get(ev.chr);
          if (_stD && !_stD.up) {
            const _apD = [];
            if (sd.applyOffset) _apD.push(String(sd.applyOffset));
            if (sd.applyEffect) _apD.push(String(sd.applyEffect));
            if (sd.eff) _apD.push(String(sd.eff));
            const _ceD = (CHARS[ev.chr] && CHARS[ev.chr].effects) || [];
            for (const _e of _ceD) _apD.push(String(_e));
            if (_apD.indexOf("集谐·偏移") >= 0) _stD.up = true;
          }
        }
        let _resUse = ev.res;
        if (sd.resMax && _resUse > sd.resMax) _resUse = sd.resMax;   // 层数上限（如焰光单次至多40）——旧存档填过大也不会越界
        if (zf) {
          const _isZan = chrCN(ev.chr) === ZANFEI_PASSIVE.key;
          if (_isZan) {
            const _sk = String(ev.skill);
            if (ZANFEI_PASSIVE.gainAfterSkill[_sk]) zanfeiGain(zf, ZANFEI_PASSIVE.gainAfterSkill[_sk], ev.t || 0);
            if (ZANFEI_PASSIVE.gainOnBurst[_sk]) {
              zf.blaze = (ev.t || 0) + ZANFEI_PASSIVE.blazeDur;                 // 重燃 → 先进入灼焰形态（上限 100→150）
              zf.spentBlaze = 0; zf.c6used = false;
              zanfeiGain(zf, ZANFEI_PASSIVE.gainOnBurst[_sk], ev.t || 0);       // 再「立即获得50点焰光」
              // 6链：灼焰形态内焰光低于70点 → 回复至70点（每次灼焰1次）
              if (zf.chain >= 6 && !zf.c6used && zf.yan < 70) { zf.yan = 70; zf.c6used = true; }
            }
            if (_sk === "r11") {
              // 3链：灼焰期间每消耗1点焰光 → 终绝最后一段倍率 +8%，上限 +1200%
              if (zf.chain >= 3 && zf.spentBlaze > 0) {
                nowActive.push({
                  id: "zan_c3_dyn", zone: "multAdd", value: Math.min(1200, 8 * zf.spentBlaze),
                  onlySkills: ["r11"], name: "赞妮3链·终绝焰光加成"
                });
              }
              zf.blaze = -1;                                                  // 终绝将至之刻 → 退出灼焰形态
            }
            // ② 重斩·终夜：消耗至多 40 点焰光（资源列手填 > 0 时以手填为准）
            if (_sk === ZANFEI_PASSIVE.spendSkill && !(ev.res > 0)) {
              const _use = Math.min(ZANFEI_PASSIVE.spendCap, zf.yan);
              zf.yan -= _use; zf.spent += _use; zf.auto += 1;
              if (zf.blaze >= 0 && (ev.t || 0) <= zf.blaze) zf.spentBlaze += _use;
              _resUse = _use;
              // 6链：终夜每消耗1点焰光 → 本次倍率额外 +40%（加算）
              if (zf.chain >= 6 && _use > 0) {
                nowActive.push({
                  id: "zan_c6_dyn", zone: "multAdd", value: 40 * _use,
                  onlySkills: ["z13"], name: "赞妮6链·终夜焰光加成"
                });
              }
              // 6链：焰光低于70点 → 回复至70点（每次灼焰1次）
              if (zf.chain >= 6 && !zf.c6used && zf.yan < 70) { zf.yan = 70; zf.c6used = true; }
            }
          }
        }
        const whiteAtk = whiteAtkOf(ev.chr);
        const r = (_execOK && _moOK)
          ? Engine.Damage.hit(ev.chr, ev.skill, nowActive, whiteAtk, ev.mult, ev.times, _resUse, _hitOpts)
          : { dmgVal: 0, mult: 0, atk: 0, dmgMult: 1, deepMult: 1, vulnMult: 1, finalMult: 1, critExp: 1, defF: 0, resF: 0, harm: true, blocked: true };
        TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d
        ledger.hits[ledger.hits.length - 1].manual = { pre: _pre, flag: _flag };
        (function () {
          const _ts = {};
          for (const _k in targetState) {
            const _v = targetState[_k] || {};
            _ts[_k] = { stacks: _v.stacks || 0, until: _v.until || 0 };
          }
          ledger.hits[ledger.hits.length - 1].targetState = _ts;
        })();
        if (daniaRes && String(ev.skill) === "r02") daniaRes.cores = 0;   // 放逐第2段消耗全部黯核
        if (luState && String(ev.skill) === "r1") luState.layers = 0;      // 共鸣解放消耗终局之释义
        if (luState && ["空11", "a21"].indexOf(String(ev.skill)) >= 0) luState.golden = false;   // 强化只给下一次
        if (xinRes && String(ev.skill) === "z04") xinRes.ying = 0;   // 步红尘消耗100应世心
        if (xinRes && String(ev.skill) === "z06") xinRes.zhao = 0;   // 临寰宇：照世心耗尽
        if (suoRes && (String(ev.skill) === "e03" || String(ev.skill) === "e04")) suoRes.wangzhi = 0;   // 锁妄念/无舍念清空妄执
        if (suoRes && (String(ev.skill) === "a10" || String(ev.skill) === "a11")) suoRes.phase = "念起";   // 刻心念结束→念起
        // 清宵【天心空明】：施放重击·弦剑（z01）→ 目标 +3 层心识锁定（作用于后续伤害）
        if (qingState && chrCN(ev.chr) === "清宵" && String(ev.skill) === "z01") {
          const _q3 = targetState["心识锁定"] || { stacks: 0, until: 0 };
          targetState["心识锁定"] = { stacks: Math.min(15, (_q3.stacks || 0) + 3), until: _tEv + 30 };
        }
        if (zf) ledger.hits[ledger.hits.length - 1].zf = { yan: zf.yan, embers: zf.embers.length, conv: zf.conv, spent: zf.spent, res: _resUse };    // 偏谐值累积：每段命中 +gain × 累积效率（莫宁谐振场 +50%）；处决后 lockout 秒内不累积
        if (_hitOpts && _hitOpts.suoJinjie) ledger.hits[ledger.hits.length - 1].detail.suoPhase = "念劫";
        if (!_isHarm && _execOK && _tEv >= hg.lockUntil) {
          const _segs = (sd && sd.hits && sd.hits.length) ? sd.hits.length : 1;
          const _cHarm = CHARS[ev.chr] || {};
          const _eff = (_tEv < hg.fieldUntil ? (1 + HARM_GAUGE.fieldBoost) : 1) * (_cHarm.harmGain > 0 ? _cHarm.harmGain : 1);
          hg.v = Math.min(HARM_GAUGE.max, hg.v + HARM_GAUGE.gain * Math.max(1, _segs) * _eff);
          if (hg.v > hg.peak) hg.peak = hg.v;
        }
        {
          const _lh = ledger.hits[ledger.hits.length - 1];
          _lh.hg = { v: Math.round(hg.v * 10) / 10, before: Math.round(_hgBefore * 10) / 10, max: HARM_GAUGE.max, exec: hg.exec, blocked: !_execOK, why: _hgWhy };
        }
        if (mo) {
          const _lhM = ledger.hits[ledger.hits.length - 1];
          _lhM.mo = {
            mode: mo.mode, jing: Math.round(mo.jing), xiang: Math.round(mo.xiang),
            jingBefore: Math.round(_moJingBefore), xiangBefore: Math.round(_moXiangBefore),
            wideUntil: mo.wideUntil, blocked: !_moOK, why: _moWhy
          };
        }
        // 爱弥斯·光翼共奏（震谐模态）：额外 5 段；星屑共振 10 段；每层震谐轨迹 +4% 倍率
        if (aimState && chrCN(ev.chr) === "爱弥斯" && (String(ev.skill) === "e01" || String(ev.skill) === "e11")) {
          const _star = _tEv < aimState.starUntil;
          const _n = _star ? 10 : 5;
          const _layers = aimState.trail;
          const _free = aimState.freeNext;
          if (_free) aimState.freeNext = false;
          else { aimState.trail = 0; aimState.until = -1; }
          const _mult31 = 109.35 * (1 + 0.04 * _layers);
          ledger.hits[ledger.hits.length - 1].aimMain = { trail: _layers, n: _n, star: _star, free: _free };
          const _sd31 = skillDef(ev.chr, "e31");
          for (let _i = 0; _i < _n; _i++) {
            const _r31 = Engine.Damage.hit(ev.chr, "e31", nowActive, whiteAtk, _mult31, 1, 0, _hitOpts);
            TL.record(ledger, { t: _tEv, chr: ev.chr, skill: "e31", times: 1, aim: true }, _sd31, _r31, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].aim = { trail: _layers, n: _n, star: _star, free: _free, idx: _i + 1 };
          }
          aimState.extra += _n;
        }
        // 相里要1链：万方法则额外 6 个衍构模体，每个 8% 倍率（共鸣解放）
        if (chrCN(ev.chr) === "相里要" && String(ev.skill) === "e21" && ((((ECHO_CONFIG[ev.chr] || {}).chain) || 0) >= 1)) {
          const _sd21 = skillDef(ev.chr, "e21");
          for (let _i = 0; _i < 6; _i++) {
            const _r21 = Engine.Damage.hit(ev.chr, "e21", nowActive, whiteAtk, 51.056, 1, 0, _hitOpts);
            TL.record(ledger, { t: _tEv, chr: ev.chr, skill: "e21", times: 1, xly: true }, _sd21, _r21, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].xly = { idx: _i + 1, mult: 51.056 };
          }
        }
        // 额外命中类共鸣链（v223）：卡卡罗6 / 凌阳5 / 露西2 / 夏空6
        {
          const _cnE = chrCN(ev.chr), _chE = (((ECHO_CONFIG[ev.chr] || {}).chain) || 0);
          const _mkE = function (sid, mult, tag, n) {
            const _sdE = skillDef(ev.chr, sid);
            for (let _i = 0; _i < n; _i++) {
              const _rE = Engine.Damage.hit(ev.chr, sid, nowActive, whiteAtk, mult, 1, 0, _hitOpts);
              TL.record(ledger, { t: _tEv, chr: ev.chr, skill: sid, times: 1, chainHit: true }, _sdE, _rE, nowActive, targetState);
              ledger.hits[ledger.hits.length - 1].chainHit = { tag: tag, i: _i + 1, mult: mult };
            }
          };
          if (_chE >= 6 && _cnE === "卡卡罗" && String(ev.skill) === "z21") _mkE("z21", 100, "卡卡罗6·猎杀影", 2);
          if (_chE >= 5 && _cnE === "凌阳" && String(ev.skill) === "r1") _mkE("r1", 200, "凌阳5·解放追加", 1);
          if (_chE >= 2 && _cnE === "露西" && String(ev.skill) === "e11") _mkE("z21", 450, "露西2·脉冲干扰追加", 1);
          if (_chE >= 6 && _cnE === "夏空" && String(ev.skill) === "r01") _mkE("r01", 220, "夏空6·音律独奏", 1);
          if (_chE >= 6 && _cnE === "吟霖" && String(ev.skill) === "r1") _mkE("e01", 419.59, "吟霖6·疾霆昭彰×4(近似)", 4);
          if (_chE >= 5 && _cnE === "莫特斐" && (String(ev.skill) === "e01" || String(ev.skill) === "e11")) _mkE("r11", 15.905, "莫特斐5·加强音×4(减半)", 4);
        }
        // 莫特斐1链：浮翼狂想期间队友放共鸣技能 → 2 发加强音
        if (mtState && mtState.chain >= 1 && _tEv <= mtState.until && chrCN(ev.chr) !== "莫特斐" && sd.type === "共鸣技能") {
          const _mtW = whiteAtkOf(mtKey);
          const _sdM = skillDef(mtKey, "r11");
          for (let _i = 0; _i < 2; _i++) {
            const _rM = Engine.Damage.hit(mtKey, "r11", nowActive, _mtW, 31.81, 1, 0, _hitOpts);
            TL.record(ledger, { t: _tEv, chr: mtKey, skill: "r11", times: 1, chainHit: true }, _sdM, _rM, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].chainHit = { tag: "莫特斐1·加强音", i: _i + 1, mult: 31.81 };
          }
        }
        // 秋水3链：雾气中普攻/空中 → 额外 2 颗子弹（共 50%）
        if (qsState && qsState.chain >= 3 && _tEv <= qsState.mistUntil && sd.type === "普攻" && Number(sd.mult) > 0) {
          const _qM = Number(sd.mult) * 0.25;
          for (let _i = 0; _i < 2; _i++) {
            const _rQ = Engine.Damage.hit(qsKey, ev.skill, nowActive, whiteAtk, _qM, 1, 0, _hitOpts);
            TL.record(ledger, { t: _tEv, chr: qsKey, skill: ev.skill, times: 1, chainHit: true }, sd, _rQ, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].chainHit = { tag: "秋水3·穿雾子弹", i: _i + 1, mult: _qM };
          }
          qsState.mistUntil = 0;
        }
        // ---- 【同奏】/【响应同奏】（官方原文见上方 DUET 注释）----
        if (duet && !ev.auto) {
          const _cn = chrCN(ev.chr);
          if (_cn === "心" && ["变1", "变2", "变3"].indexOf(String(ev.skill)) >= 0) duet.xinPending = true;
          const _gain = DUET.gainOn[_cn] || (DUET.gainCond[_cn] && duet.xinPending ? DUET.gainCond[_cn] : null);
          if (_gain && _gain.indexOf(String(ev.skill)) >= 0 && !duetHolder(duet, ev.chr, ev.t || 0)) {
            if (_cn === "心") duet.xinPending = false;
            duet.hold.set(ev.chr, (ev.t || 0) + DUET.gainCd); duet.fired++;
            // 心4链：未拥有并获得同奏 → 全队全属性伤害+20%/30s
            if (xinChain >= 4) {
              buffMap.set("xin_c4_elem", {
                id: "xin_c4_elem", name: "心4链·全队全属性+20%(30s)", zone: "elem",
                value: 0.20, start: (ev.t || 0), end: (ev.t || 0) + 30, scope: "team", who: "心"
              });
            }
          }
          // 锁暝3链：施放变奏·闪裂/碎霆 → 额外 1 层同奏增益（每 25s 一次）
          if (_cn === "锁暝" && suoChain >= 3 && (String(ev.skill) === "变1" || String(ev.skill) === "变2")
            && (duet.suoExtra == null || (ev.t || 0) >= duet.suoExtra)) {
            if (duet.stacks < duetStacksCap) { duet.stacks++; duet.until = (ev.t || 0) + DUET.stackDur; }
            duet.suoExtra = (ev.t || 0) + 25;
          }
          // 锁暝2链：延奏 → 下一位登场角色爆伤 +10% +6%/同奏层（最多+24%），30s
          if (_cn === "锁暝" && suoChain >= 2 && String(ev.skill) === "延1") {
            const _nx = nextChrMap.get(ev);
            if (_nx) buffMap.set("suo_c2_cdm_next", {
              id: "suo_c2_cdm_next", name: "锁暝2链·下一位爆伤+10%+6%/层(30s)",
              zone: "cdm", value: 0.10 + 0.06 * Math.min(4, duet.stacks), start: (ev.t || 0), end: (ev.t || 0) + 30,
              forChr: [_nx], scope: "team", who: "锁暝"
            });
          }
          if (sd.branch === "变奏技能") {
            const sw = duetOnSwitch(duet, prevChr, ev.chr, ev.t || 0, axis, duetStacksCap);
            if (sw.extra) {
              const _sd2 = skillDef(sw.extra.chr, sw.extra.skill);
              const _na2 = [...buffMap.values()].filter(function (b) { return (ev.t || 0) >= b.start && (ev.t || 0) <= b.end; });
              const _r2 = Engine.Damage.hit(sw.extra.chr, sw.extra.skill, _na2, whiteAtkOf(sw.extra.chr), null, 1, 0, _hitOpts);
              const _ev2 = { t: ev.t || 0, chr: sw.extra.chr, skill: sw.extra.skill, times: 1, duet: true };
              TL.record(ledger, _ev2, _sd2, _r2, _na2, targetState);
              ledger.hits[ledger.hits.length - 1].duetOutro = true;
              duet.extraDmg += _r2.dmgVal;
            }
            if (sw.responded) {
              duet.since = ev.t || 0;
              // 心4链：响应同奏 → 全队全属性+20%/30s
              if (xinChain >= 4) {
                buffMap.set("xin_c4_elem", {
                  id: "xin_c4_elem", name: "心4链·全队全属性+20%(30s)", zone: "elem",
                  value: 0.20, start: (ev.t || 0), end: (ev.t || 0) + 30, scope: "team", who: "心"
                });
              }
              // 心6链：响应同奏额外 +1 层（上限内）
              if (xinChain >= 6 && duet.stacks < duetStacksCap) { duet.stacks++; duet.until = (ev.t || 0) + DUET.stackDur; }
            }
          }
          if (duet.stacks > 0 && (ev.t || 0) > duet.until) duet.stacks = 0;
          if (duet.stacks > 0 && duetRespChrs.length) {
            const _per = (suoChain >= 6) ? DUET.perStack * 1.5 : DUET.perStack;
            buffMap.set("duet_gain", {
              id: "duet_gain", name: "同奏增益×" + duet.stacks, zone: "final",
              value: _per * duet.stacks, start: (duet.since != null ? duet.since : (ev.t || 0)), end: duet.until,
              forChr: duetRespChrs, scope: "team", who: "同奏", desc: "仅可响应同奏的角色获得：每层+" + (_per * 100).toFixed(1) + "%最终伤害"
            });
            // 心1/3链（同奏模态）：诸相同奏 +10%/层；万阙垂天爆伤 +20%+15%/层
            if (xinChain >= 1 && xinMode === "同奏" && duet.stacks > 0) {
              buffMap.set("xin_c1_dyn", {
                id: "xin_c1_dyn", name: "心1链·诸相同奏+10%/层", zone: "mult",
                value: 0.10 * Math.min(4, duet.stacks), onlySkills: ["变3", "变6"], forChr: ["心"], start: 0, end: 999, scope: "self", who: "心"
              });
            } else if (buffMap.has("xin_c1_dyn")) buffMap.delete("xin_c1_dyn");
            if (xinChain >= 3 && xinMode === "同奏") {
              buffMap.set("xin_c3_cdm", {
                id: "xin_c3_cdm", name: "心3链·万阙垂天爆伤+20%+15%/层", zone: "cdm",
                value: 0.20 + 0.15 * Math.min(4, duet.stacks), onlySkills: ["r01"], forChr: ["心"], start: 0, end: 999, scope: "self", who: "心"
              });
            }
          } else if (buffMap.has("duet_gain")) buffMap.delete("duet_gain");
          prevChr = ev.chr;
        }
      }
      const endT = fullAxis.length ? fullAxis[fullAxis.length - 1].t : 0;
      const duration = endT - (ledger.startT ?? 0);
      return {
        hits: ledger.hits, cum: ledger.cum, cumSeries: ledger.cumSeries, duration: Math.max(0.001, duration), startT: ledger.startT, buffs: [...buffMap.values()], effTotal, effDetail,
        hg: { v: hg.v, peak: hg.peak, exec: hg.exec, blocked: hg.blocked, max: HARM_GAUGE.max, lockUntil: hg.lockUntil },   // 偏谐值槽终态
        jx: { layers: jxLayers, resp: jxRespCount },   // 集谐干涉层数（自动）= 1 + 响应者人数
        aim: aimMode ? {
          mode: aimMode, targets: [...aimDeep.keys()],
          trail: aimState ? aimState.trail : 0, peak: aimState ? aimState.peak : 0,
          extra: aimState ? aimState.extra : 0,
          star: aimState ? (endT < aimState.starUntil) : false
        } : null,   // 爱弥斯共鸣模态 / 震谐轨迹
        mo: mo ? { mode: mo.mode, jing: Math.round(mo.jing), xiang: Math.round(mo.xiang), z11: mo.z11, z21: mo.z21, blocked: mo.blocked, wideUntil: mo.wideUntil, interfere: !!targetState["干涉标记"] } : null,   // 莫宁资源终态
        dy: dyMode ? { mode: dyMode, targets: [...dyNext.keys()] } : null,   // 达妮娅延奏模态
        zf,   // 赞妮焰光终态（null = 队伍里没有赞妮）
        duet: duet ? {
          fired: duet.fired, responded: duet.responded, stacks: duet.stacks, extraDmg: duet.extraDmg,
          hold: [...duet.hold.keys()], until: duet.until
        } : null,
        utility: utilityState,
        energy: Object.fromEntries(energyState),
        xin: xinRes,
        suo: suoRes,
        qing: qingRes,
        dania: daniaRes,
        aimSync: aimSync ? aimSync.value : null,
        aimReso: aimReso ? aimReso.value : null,
        lu: luState,
        targetState: targetState
      };
    }

    // 汇总伤害构型
    function aggregate(hits) {
      const byType = {}, byElem = {}, byChr = {}, typeDetail = {}, elemDetail = {}, chrDetail = {};
      const total = hits.reduce((a, h) => a + h.dmg, 0) || 1;
      for (const h of hits) {
        byType[h.type] = (byType[h.type] || 0) + h.dmg;
        byElem[h.elem] = (byElem[h.elem] || 0) + h.dmg;
        const tKey = h.type;
        typeDetail[tKey] = typeDetail[tKey] || {};
        const skey = h.name + (h.sid ? ("@" + h.sid) : "");
        typeDetail[tKey][skey] = typeDetail[tKey][skey] || { name: h.name, sid: h.sid, chr: h.chr, dmg: 0, n: 0 };
        typeDetail[tKey][skey].dmg += h.dmg;
        typeDetail[tKey][skey].n += 1;
        // 按角色汇总（主C/副C1/副C2），名称带定位标签
        const cn = (CHARS[h.chr] || {}).name || h.chr;
        const crole = h.chr === TEAM.main ? "主C" : (h.chr === TEAM.sub1 ? "副C1" : (h.chr === TEAM.sub2 ? "副C2" : ""));
        const cKey = cn + (crole ? "（" + crole + "）" : "");
        byChr[cKey] = (byChr[cKey] || 0) + h.dmg;
        chrDetail[cKey] = chrDetail[cKey] || {};
        const cskey = h.name + (h.sid ? ("@" + h.sid) : "");
        chrDetail[cKey][cskey] = chrDetail[cKey][cskey] || { name: h.name, sid: h.sid, chr: h.chr, dmg: 0, n: 0 };
        chrDetail[cKey][cskey].dmg += h.dmg;
        chrDetail[cKey][cskey].n += 1;
        const eKey = h.elem;
        elemDetail[eKey] = elemDetail[eKey] || {};
        elemDetail[eKey][skey] = elemDetail[eKey][skey] || { name: h.name, sid: h.sid, chr: h.chr, dmg: 0, n: 0 };
        elemDetail[eKey][skey].dmg += h.dmg;
        elemDetail[eKey][skey].n += 1;
      }
      return { byType, byElem, typeDetail, elemDetail, byChr, chrDetail, total };
    }

    // 计算 buff 覆盖率（每个 buff 生效区间 + 区间内释放的技能 + 覆盖伤害占比）
    function buffCoverage(res) {
      const axis = currentAxis();
      const rows = res.buffs.map(b => {
        const inSkills = axis.filter(ev => ev.t >= b.start && ev.t <= b.end);
        const covHits = res.hits.filter(h => h.t >= b.start && h.t <= b.end);
        const covDmg = covHits.reduce((s, h) => s + h.dmg, 0);
        const pct = res.cum > 0 ? covDmg / res.cum : 0;
        return { ...b, inSkills, covDmg, pct };
      });
      return rows;
    }
    // ============================================================
    // 三、渲染层
    // ============================================================
    // ============================================================
    // 配队方案（PLANS）—— 一个方案 = 输出轴 + 主C/副C1/副C2 + 三份声骸配置
    // 载入方案时：轴、槽位、声骸配置一并载入；可新建/重命名/删除/保存
    // ============================================================
    // 赞菲光（帧轴实测）—— 用户给的读数是【02:00 倒计时】：t = 120 - 读数
    //   01,59,82 → 0.18s ｜ 01,35,10 → 24.90s（2026-11-08 修正：旧版按「最早一行归零」，整体差了 0.18s）
    const AXIS_ZANFEI = [
      { t: 0.18, chr: "fei", skill: "r1", mult: null, times: 1, res: 0, note: "实测 15900b" },
      { t: 0.18, chr: "fei", skill: "e11", mult: null, times: 1, res: 0, note: "实测 25636" },
      { t: 0.21, chr: "fei", skill: "q", mult: null, times: 1, res: 0, note: "实测 15419" },
      { t: 0.88, chr: "fei", skill: "a12", mult: null, times: 1, res: 0, note: "实测 3942" },
      { t: 0.88, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "实测 2436" },
      { t: 0.96, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 0.96, chr: "漂泊者-衍射", skill: "r1", mult: null, times: 1, res: 0, note: "实测 52424+9404b" },
      { t: 1.01, chr: "漂泊者-衍射", skill: "q", mult: null, times: 1, res: 0, note: "实测 523b" },
      { t: 1.42, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 1.83, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 1.83, chr: "zan", skill: "e01", mult: null, times: 1, res: 0, note: "" },
      { t: 2.25, chr: "漂泊者-衍射", skill: "a02", mult: null, times: 1, res: 0, note: "" },
      { t: 2.57, chr: "zan", skill: "a3", mult: null, times: 1, res: 0, note: "" },
      { t: 2.99, chr: "漂泊者-衍射", skill: "a03", mult: null, times: 1, res: 0, note: "" },
      { t: 3.09, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 3.73, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 4.26, chr: "zan", skill: "a4", mult: null, times: 1, res: 0, note: "" },
      { t: 4.44, chr: "漂泊者-衍射", skill: "e11", mult: null, times: 1, res: 0, note: "" },
      { t: 4.83, chr: "漂泊者-衍射", skill: "e12", mult: null, times: 1, res: 0, note: "" },
      { t: 5.09, chr: "漂泊者-衍射", skill: "a11", mult: null, times: 1, res: 0, note: "" },
      { t: 5.13, chr: "漂泊者-衍射", skill: "a12", mult: null, times: 1, res: 0, note: "" },
      { t: 5.4, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 5.76, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 6.28, chr: "zan", skill: "e11", mult: null, times: 1, res: 0, note: "" },
      { t: 6.57, chr: "漂泊者-衍射", skill: "a02", mult: null, times: 1, res: 0, note: "" },
      { t: 6.82, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 7.5, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 7.86, chr: "fei", skill: "延1", mult: null, times: 1, res: 0, note: "" },
      { t: 7.86, chr: "zan", skill: "变1", mult: null, times: 1, res: 0, note: "" },
      { t: 9.13, chr: "zan", skill: "q", mult: null, times: 1, res: 0, note: "" },
      { t: 9.13, chr: "zan", skill: "r01", mult: null, times: 1, res: 0, note: "实测 40043" },
      { t: 9.24, chr: "zan", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 10.09, chr: "漂泊者-衍射", skill: "谐1", mult: null, times: 1, res: 0, note: "" },
      { t: 10.12, chr: "zan", skill: "z12", mult: null, times: 1, res: 0, note: "" },
      { t: 11.12, chr: "zan", skill: "z13", mult: null, times: 1, res: 0, note: "" },
      { t: 11.23, chr: "漂泊者-衍射", skill: "e11", mult: null, times: 1, res: 0, note: "" },
      { t: 11.5, chr: "漂泊者-衍射", skill: "e12", mult: null, times: 1, res: 0, note: "" },
      { t: 12.93, chr: "fei", skill: "z21", mult: null, times: 1, res: 0, note: "" },
      { t: 13.25, chr: "zan", skill: "z13", mult: null, times: 1, res: 0, note: "" },
      { t: 13.76, chr: "zan", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 14.31, chr: "漂泊者-衍射", skill: "a02", mult: null, times: 1, res: 0, note: "" },
      { t: 14.54, chr: "fei", skill: "变1", mult: null, times: 1, res: 0, note: "" },
      { t: 16.05, chr: "zan", skill: "z12", mult: null, times: 1, res: 0, note: "" },
      { t: 16.19, chr: "漂泊者-衍射", skill: "a03", mult: null, times: 1, res: 0, note: "" },
      { t: 16.54, chr: "漂泊者-衍射", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 16.85, chr: "漂泊者-衍射", skill: "z21", mult: null, times: 1, res: 0, note: "" },
      { t: 17.16, chr: "漂泊者-衍射", skill: "e11", mult: null, times: 1, res: 0, note: "" },
      { t: 17.25, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 17.65, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 18.24, chr: "漂泊者-衍射", skill: "e12", mult: null, times: 1, res: 0, note: "" },
      { t: 18.46, chr: "zan", skill: "z13", mult: null, times: 1, res: 0, note: "" },
      { t: 18.74, chr: "zan", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 19.27, chr: "zan", skill: "延1", mult: null, times: 1, res: 0, note: "" },
      { t: 19.27, chr: "漂泊者-衍射", skill: "变1", mult: null, times: 1, res: 0, note: "" },
      { t: 20.04, chr: "fei", skill: "a14", mult: null, times: 1, res: 0, note: "" },
      { t: 20.51, chr: "fei", skill: "a13", mult: null, times: 1, res: 0, note: "" },
      { t: 21.16, chr: "zan", skill: "z12", mult: null, times: 1, res: 0, note: "" },
      { t: 21.5, chr: "漂泊者-衍射", skill: "q", mult: null, times: 1, res: 0, note: "" },
      { t: 21.5, chr: "漂泊者-衍射", skill: "r1", mult: null, times: 1, res: 0, note: "实测 51309" },
      { t: 21.69, chr: "漂泊者-衍射", skill: "z01", mult: null, times: 1, res: 0, note: "" },
      { t: 22.25, chr: "漂泊者-衍射", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 22.99, chr: "漂泊者-衍射", skill: "z21", mult: null, times: 1, res: 0, note: "" },
      { t: 23.19, chr: "漂泊者-衍射", skill: "e11", mult: null, times: 1, res: 0, note: "" },
      { t: 23.26, chr: "zan", skill: "z13", mult: null, times: 1, res: 0, note: "实测 164114" },
      { t: 23.37, chr: "zan", skill: "z11", mult: null, times: 1, res: 0, note: "" },
      { t: 23.93, chr: "zan", skill: "z12", mult: null, times: 1, res: 0, note: "实测 63689+14559" },
      { t: 24.9, chr: "zan", skill: "r11", mult: null, times: 1, res: 0, note: "实测 113153" }
    ];
    let PLANS = [
      {
        id: "plan_jin", name: "今折守（今汐主C）", team: { main: "jin", sub1: "shou", sub2: "zhe" },
        axis: DEFAULT_AXIS_JIN.map(r => ({ ...r })), echo: null
      },
      {
        id: "plan_zanfei", name: "赞菲光（帧轴实测）", team: { main: "zan", sub1: "fei", sub2: "漂泊者-衍射" },
        axis: AXIS_ZANFEI.map(r => ({ ...r })), echo: null
      }
    ];
    let CUR_PLAN = "plan_zanfei";
    function curPlan() { return PLANS.find(x => x.id === CUR_PLAN) || PLANS[0]; }
    // 旧存档（v205 及以前）存的声骸配置是 c1a/c1b/c3a/c3b/c4 + subsEcho，这里一次性搬成 slots 并删旧字段。
    // 只在「读档 / 载入方案」时对旧数据做一次转换；运行期的计算与 UI 只认 slots，不留双写。
    function migrateEchoCfg(cfg) {
      if (!cfg || typeof cfg !== "object") return cfg;
      if (Array.isArray(cfg.slots)) return cfg;
      const se = cfg.subsEcho || {};
      cfg.slots = [
        { star: 1, main: cfg.c1a || "攻击%", subs: (se.c1 || []).slice() },
        { star: 1, main: cfg.c1b || "攻击%", subs: (se.c2 || []).slice() },
        { star: 3, main: cfg.c3a || "衍射增伤", subs: (se.c3a || []).slice() },
        { star: 3, main: cfg.c3b || "衍射增伤", subs: (se.c3b || []).slice() },
        { star: 4, main: cfg.c4 || "暴击伤害", subs: (se.c4 || []).slice() }
      ];
      delete cfg.c1a; delete cfg.c1b; delete cfg.c3a; delete cfg.c3b; delete cfg.c4;
      delete cfg.subsEcho; delete cfg.subMode;
      return cfg;
    }
    function snapshotEcho(team) {
      const o = {};
      for (const k of [team.main, team.sub1, team.sub2]) if (k) o[k] = JSON.parse(JSON.stringify(ECHO_CONFIG[k] || {}));
      return o;
    }
    function applyPlanEcho(p) {
      if (!p || !p.echo) return;
      for (const k in p.echo) if (ECHO_CONFIG[k]) ECHO_CONFIG[k] = migrateEchoCfg(JSON.parse(JSON.stringify(p.echo[k])));
    }
    function renderPlanBar() {
      const el = document.getElementById("planBar");
      if (!el) return;
      const opts = PLANS.map(x => `<option value="${x.id}" ${x.id === CUR_PLAN ? "selected" : ""}>${x.name}</option>`).join("");
      el.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;width:100%">
    <label style="font-size:11px;color:var(--txt3)">配队方案</label>
    <select onchange="applyPlan(this.value)" style="min-width:190px">${opts}</select>
    <button class="echo-add" onclick="savePlanFromCurrent()">💾 保存当前(轴+声骸)</button>
    <button class="echo-add" onclick="newPlan()">＋ 新建方案</button>
    <button class="echo-add" onclick="renamePlan()">✎ 重命名</button>
    <button class="echo-add" onclick="deletePlan()">✕ 删除</button>
    <span style="font-size:10px;color:var(--txt3)">存 ${PLANS.length} 个方案 ｜ 当前轴 ${axisState.length} 步</span>
  </div>`;
    }
    function applyPlan(id) {
      CUR_PLAN = id;
      const p = curPlan();
      TEAM.main = p.team.main; TEAM.sub1 = p.team.sub1; TEAM.sub2 = p.team.sub2;
      axisState = (p.axis || []).map(r => ({ ...r }));
      echoCur = TEAM.main;
      applyPlanEcho(p);                       // 声骸配置随方案一并载入
      const list = (SKILLS[TEAM.main] || []).filter(x => x.mult > 0);
      calcSid = (list[0] || { id: "a1" }).id;
      renderPlanBar(); renderTeamBar(); renderAxisTable(); recalc();
    }
    function savePlanFromCurrent() {
      const p = curPlan();
      p.team = { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 };
      p.axis = axisState.map(r => ({ ...r }));
      p.echo = snapshotEcho(TEAM);
      renderPlanBar();
      alert("已保存到方案「" + p.name + "」：输出轴 " + p.axis.length + " 步 + 声骸配置（" + teamLabel() + "）");
    }
    // 只把当前声骸配置保存进「当前配队方案」（供切换方案时恢复）
    // 编辑当前武器的源记录（武器-数据.js 的 WEAPON_DB2）
    // 按武器名查它属于 WEAPON_DB 的哪个类型（臂铠/迅刀/长刃/音感仪/佩枪）
    function weaponTypeOfName(n) {
      if (!n || typeof WEAPON_DB === "undefined") return null;
      for (const t in WEAPON_DB) {
        const arr = WEAPON_DB[t] || [];
        for (let i = 0; i < arr.length; i++) { if (arr[i] && arr[i].n === n) return t; }
      }
      return null;
    }
    function editWeaponSource() {
      const ch = echoCur || TEAM.main;
      const cfg = ECHO_CONFIG[ch] || {};
      const cur = cfg.weaponName || (WEAPONS[ch] && WEAPONS[ch].name) || "";
      if (!cur) { alert("未找到当前武器"); return; }
      if (!weaponTypeOfName(cur)) {
        alert("该武器不在 武器-数据.js（WEAPON_DB）中： " + cur); return;
      }
      openRecEditor("weapon", { name: cur });        // 以 name(=武器名 n) 匹配
    }
    // 编辑当前首位声骸的源记录（声骸-首位.js）
    function editFirstEchoSource() {
      const ch = echoCur || TEAM.main;
      const fe = first4cOf(ch);
      if (!fe) { alert("未找到首位声骸"); return; }
      let kind = "echo4c";
      if (!ECHO_4C_DB.some(x => x.name === fe.name)) {
        kind = "echo3c";
        if (!ECHO_3C_DB.some(x => x.name === fe.name)) {
          alert("该首位声骸不在源 js 中（可能是手写库）"); return;
        }
      }
      openRecEditor(kind, { name: fe.name });        // 以 name 匹配
    }
    // 编辑当前套装的源记录（声骸-套装.js）
    function editSetSource() {
      const cfg = ECHO_CONFIG[echoCur] || {};
      const se = ECHOES.find(x => x.id === cfg.set);
      if (!se) { alert("未找到该套装的源记录"); return; }
      openRecEditor("set", { name: se.name });       // 以 name 匹配
    }
    function saveEchoToPlan() {
      const p = curPlan();
      p.echo = snapshotEcho(TEAM);
      const names = [TEAM.main, TEAM.sub1, TEAM.sub2].filter(Boolean)
        .map(k => ((CHARS[k] && CHARS[k].name) || k)).join(" / ");
      alert("已保存声骸配置到方案「" + p.name + "」（" + names + "）");
    }
    function newPlan() {
      const nm = prompt("新方案名称：", "新配队方案");
      if (nm === null) return;
      const id = "plan_" + Date.now();
      PLANS.push({
        id, name: (nm.trim() || "未命名方案"), team: { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 },
        axis: axisState.map(r => ({ ...r })), echo: snapshotEcho(TEAM)
      });
      CUR_PLAN = id;
      applyPlan(id);
    }
    function renamePlan() {
      const p = curPlan();
      const nm = prompt("重命名方案：", p.name);
      if (nm === null) return;
      p.name = nm.trim() || p.name;
      renderPlanBar();
    }
    function deletePlan() {
      if (PLANS.length <= 1) { alert("至少保留一个方案"); return; }
      const p = curPlan();
      if (!confirm("确定删除方案「" + p.name + "」？")) return;
      PLANS = PLANS.filter(x => x.id !== p.id);
      applyPlan(PLANS[0].id);
    }

    let axisState = [];
    /* ============================================================
       currentAxis() —— UI 轴 → 引擎轴的唯一桥
       ------------------------------------------------------------
       axisState 里每行至少要带：
         t, chr, skill, mult, times, res, pre, flag, note
       历史大坑：曾漏掉 times/res，导致 UI 改次数/资源不生效。
       ★ 以后给轴行加任何影响计算的字段，必须在这里映射；否则引擎收不到。
       ============================================================ */
    function currentAxis() {
      // 注意：必须把 UI 上所有影响计算的字段都带过去（times/res）
      return axisState.map(r => ({
        t: Number(r.t) || 0, chr: r.chr, skill: r.skill,
        mult: (r.mult == null || r.mult === "" ? null : Number(r.mult)),
        times: (r.times == null || r.times === "" ? 1 : Number(r.times)),
        res: (r.res == null || r.res === "" ? 0 : Number(r.res)),
        pre: (r.pre == null || r.pre === "" ? 0 : Number(r.pre)),
        flag: !!r.flag,
        note: r.note || ""
      }));
    }

    // ---- 配队切换栏（主C / 副C1 / 副C2）----
    function renderAxisLegend() {
      const el = document.getElementById("axisLegend");
      if (!el) return;
      const col = { main: "var(--gold)", sub1: "var(--cyan)", sub2: "var(--green)" };
      const rl = { main: "主C", sub1: "副C1", sub2: "副C2" };
      el.innerHTML = ["main", "sub1", "sub2"].map((r, i) => {
        const k = TEAM[r]; if (!k) return "";
        const nm = (CHARS[k] || {}).name || k;
        return `<span style="margin-left:${i ? 12 : 0}px"><span class="dot" style="background:${col[r]}"></span>${nm}（${rl[r]}）</span>`;
      }).join("");
    }
    let AXIS_FOLD_OPEN = true;
    function restoreCritMode() {
      const sel = document.getElementById("critModeSel");
      if (sel) sel.value = CRIT_MODE;
    }

    function restoreAxisFold() {
      const d = document.getElementById("axisFold");
      if (!d) return;
      d.open = AXIS_FOLD_OPEN;
      d.addEventListener("toggle", () => { AXIS_FOLD_OPEN = d.open; });
    }
    function renderAxisLegend() {
      const el = document.getElementById("axisLegend");
      if (!el) return;
      const col = { main: "var(--gold)", sub1: "var(--cyan)", sub2: "var(--green)" };
      const rl = { main: "主C", sub1: "副C1", sub2: "副C2" };
      el.innerHTML = ["main", "sub1", "sub2"].map((r, i) => {
        const k = TEAM[r]; if (!k) return "";
        const nm = (CHARS[k] || {}).name || k;
        return `<span style="margin-left:${i ? 12 : 0}px"><span class="dot" style="background:${col[r]}"></span>${nm}（${rl[r]}）</span>`;
      }).join("");
    }
    function renderTeamBar() {
      const el = document.getElementById("teamBar");
      if (!el) return;
      const mk = (roleKey, label) => {
        const cur = TEAM[roleKey];
        const opts = allCharOptions(cur);
        const sid = "teamSel_" + roleKey;
        return `<label style="font-size:11px;color:var(--txt3)">${label}</label>`
          + `<div style="display:flex;flex-direction:column;gap:2px;min-width:150px">`
          + `<input class="pick-search" placeholder="🔍 搜索角色" oninput="filterPick(this,'${sid}')">`
          + `<select id="${sid}" onchange="ensureChar(this.value);TEAM.${roleKey}=this.value;onTeamChanged()">${opts}</select>`
          + `</div>`;
      };
      el.innerHTML = `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;width:100%">`
        + mk("main", "主C") + mk("sub1", "副C1") + mk("sub2", "副C2")
        + `<span style="font-size:11px;color:var(--txt3)">当前配队：<b style="color:var(--gold)">${teamLabel()}</b>（切换后自动载入该配队默认轴）</span>`
        + `<button class="echo-add" onclick="loadDefaultAxis()">载入默认轴</button>`
        + `<button class="echo-add" onclick="saveNow()" title="立即把当前状态存到浏览器本地，刷新后自动恢复">💾 保存状态</button>`
        + `<button class="echo-add" onclick="resetToDefault()" title="清除本地存档，回到初始默认方案">↺ 重置</button>`
        + `<span id="saveHint" style="font-size:11px;color:var(--txt3);margin-left:8px">（自动保存已开启）</span></div>`;
    }
    function onTeamChanged() {
      const list = (SKILLS[TEAM.main] || []).filter(x => x.mult > 0);
      calcSid = (list[0] || { id: "a1" }).id;
      echoCur = TEAM.main;          // 声骸配置面板跟随主C
      // 配队切换：若轴的「角色集合」与当前配队不一致，则重建默认轴；
      // 一致（例如只调了顺序以外的东西）则保留用户已编辑的轴。
      const keys = teamKeys().filter(Boolean);
      const axisChrs = [...new Set(axisState.map(r => r.chr))];
      const sameSet = axisChrs.length === keys.length
        && axisChrs.every(c => keys.indexOf(c) >= 0);
      renderTeamBar();
      if (!sameSet) {
        loadAxisKeepTeam();         // 只换轴，保留用户选择的配队
      } else {
        renderAxisTable(); recalc();
      }
    }

    // ============================================================
    //  【通用·源记录编辑器】浮窗 —— 显示并修改某条源记录的全部字段
    //   定位：按 name（技能/套装/声骸/武器 在各自库里按 name 唯一）
    //   校验：字段为空 -> 回退+提示；code/name 与他人重复 -> 回退+提示
    //   手机端：本功能不启用（仅桌面端）
    // ============================================================
    let REC_EDIT = null;   // { kind, chr, idx, orig, srcLabel }

    // 各类型的源库适配 —— 一律「按 name 匹配」（要求：以 name 去匹配该记录）
    const REC_KINDS = {
      skill: {
        label: "角色-技能.js",
        keyField: "name",
        // 双库：自动库 DATA_SKILLS_DB（中文名 key） + 手写库 DATA_SKILLS（拼音 key）
        lib: (ctx) => skillLibOf(ctx.chr),
        title: (ctx) => `技能 · ${ctx.chr} · ${ctx.name || ""}`,
      },
      set: {
        label: "声骸-套装.js", keyField: "name",
        lib: () => (typeof ECHOES !== "undefined" ? ECHOES : null),
        title: (ctx) => `声骸套装 · ${ctx.name || ""}`,
      },
      echo4c: {
        label: "声骸-首位.js", keyField: "name",
        lib: () => (typeof ECHO_4C_DB !== "undefined" ? ECHO_4C_DB : null),
        title: (ctx) => `首位声骸 · ${ctx.name || ""}`,
      },
      echo3c: {
        label: "声骸-首位.js（3C）", keyField: "name",
        lib: () => (typeof ECHO_3C_DB !== "undefined" ? ECHO_3C_DB : null),
        title: (ctx) => `首位声骸(3C) · ${ctx.name || ""}`,
      },
      weapon: {
        label: "武器-数据.js", keyField: "n",
        lib: (ctx) => { const t = weaponTypeOfName(ctx && ctx.name); return t ? (WEAPON_DB[t] || null) : null; },
        title: (ctx) => `武器 · ${ctx.name || ""}`,
      },
    };
    // 按 name 在库里定位记录（返回 {arr, idx, obj} 或 null）
    function recLocate(kind, ctx) {
      const k = REC_KINDS[kind];
      if (!k) return null;
      const arr = k.lib(ctx);
      if (!arr || !arr.length) return null;
      const f = k.keyField;
      const idx = arr.findIndex(x => x && x[f] === ctx.name);
      if (idx < 0) return null;
      return { arr, idx, obj: arr[idx], keyField: f };
    }
    // 技能源库取用：先自动库（中文名），再手写库（拼音）——返回数组引用
    function skillLibOf(chr) {
      // SKILLS_DB 的键是中文名；chr 可能是拼音 key -> 多重回查
      if (typeof SKILLS_DB !== "undefined") {
        if (SKILLS_DB[chr]) return SKILLS_DB[chr];
        if (CHARS[chr] && CHARS[chr].name && SKILLS_DB[CHARS[chr].name]) return SKILLS_DB[CHARS[chr].name];
        if (typeof CHAR_DB !== "undefined") {
          const c = CHAR_DB.find(x => x.k === chr);
          if (c && SKILLS_DB[c.k]) return SKILLS_DB[c.k];
        }
        // 拼音 key -> 中文名反查
        for (const k in CHARS) { if (CHARS[k] && CHARS[k].name === chr && SKILLS_DB[k]) return SKILLS_DB[k]; }
      }
      if (typeof SKILLS !== "undefined" && SKILLS[chr] && SKILLS[chr].length) return SKILLS[chr];
      return null;
    }
    // 字段展示顺序（常见字段优先，其余按出现顺序）
    const REC_FIELD_ORDER = ["code", "name", "group", "sname", "type", "elem", "mult", "chain", "tag", "desc",
      "tab", "noBuff", "scale", "harmBase", "cost", "p", "v"];

    function recFieldsOf(obj) {
      const keys = Object.keys(obj);
      const known = REC_FIELD_ORDER.filter(k => keys.includes(k));
      const rest = keys.filter(k => !REC_FIELD_ORDER.includes(k));
      return known.concat(rest);
    }
    function openRecEditor(kind, ctx) {
      if (isMobile()) { alert("手机端暂不支持源数据编辑"); return; }
      const k = REC_KINDS[kind];
      if (!k) { alert("未知记录类型：" + kind); return; }
      const loc = recLocate(kind, ctx);
      if (!loc) { alert("按 name 找不到源记录：" + (ctx.name || "(空)") + "\n（该技能可能只存在于运行时内存）"); return; }
      REC_EDIT = { kind, ctx, loc, orig: JSON.parse(JSON.stringify(loc.obj)), srcLabel: k.label };
      renderRecEditor();
      document.getElementById("recModal").classList.add("open");
    }
    function closeRecEditor() {
      REC_EDIT = null;
      document.getElementById("recModal").classList.remove("open");
    }
    function renderRecEditor() {
      if (!REC_EDIT) return;
      const k = REC_KINDS[REC_EDIT.kind];
      const cur = (REC_EDIT.loc && REC_EDIT.loc.obj) || {};
      const body = document.getElementById("recBody");
      document.getElementById("recTitle").textContent =
        k.title(REC_EDIT.ctx) + "　—　" + REC_EDIT.srcLabel;

      const rows = recFieldsOf(cur).map(f => {
        const v = cur[f];
        const isLong = typeof v === "string" && v.length > 40;
        const valHtml = (typeof v === "object" && v !== null)
          ? `<textarea data-f="${f}" rows="3" style="width:100%">${JSON.stringify(v, null, 1)}</textarea>`
          : (isLong
            ? `<textarea data-f="${f}" rows="3" style="width:100%">${String(v == null ? "" : v)}</textarea>`
            : `<input data-f="${f}" value="${String(v == null ? "" : v).replace(/"/g, "&quot;")}" style="width:100%">`);
        return `<tr>
      <td style="width:110px;color:var(--txt3);font-size:12px;vertical-align:top;padding-top:6px">${f}</td>
      <td>${valHtml}</td>
      <td style="width:58px;font-size:11px;color:var(--txt3)" data-kind="${typeof v}">${typeof v}</td>
    </tr>`;
      }).join("");

      body.innerHTML = `<table style="width:100%;border-collapse:collapse">${rows}</table>
    <div style="font-size:11px;color:var(--txt3);margin-top:8px">
      按 <b>name</b>（武器按 <b>n</b>）在第 <b>${(REC_EDIT.loc ? REC_EDIT.loc.idx + 1 : "?")}</b> 条匹配到本记录。
      保存时校验：字段为空会自动回退并提示；<b>code/name</b> 与他人重复也会回退并提示。
    </div>`;
    }
    function saveRecEditor() {
      if (!REC_EDIT) return;
      const k = REC_KINDS[REC_EDIT.kind];
      const ctx = REC_EDIT.ctx;
      const loc = REC_EDIT.loc;
      const cur = loc ? loc.obj : null;
      if (!cur) { alert("记录已失效，请重新打开"); return; }
      const orig = REC_EDIT.orig;
      // 收集表单
      const form = {};
      document.querySelectorAll("#recBody [data-f]").forEach(el => {
        const f = el.getAttribute("data-f");
        const raw = el.value;
        const ot = typeof orig[f];
        if (ot === "number") form[f] = raw.trim() === "" ? NaN : Number(raw);
        else if (ot === "boolean") form[f] = (raw === "true" || raw === "1");
        else if (ot === "object") { try { form[f] = JSON.parse(raw); } catch (e) { form[f] = orig[f]; } }
        else form[f] = raw;
      });
      // 校验触发回退的字段
      const rollback = [];
      for (const f of recFieldsOf(cur)) {
        const v = form[f];
        if (v === "" || (typeof v === "number" && isNaN(v))) {
          form[f] = orig[f];
          rollback.push(f + "（为空）");
          continue;
        }
        if (f === "code" || f === "name" || f === "n") {
          // 与同库其他记录重复？（同属一个数组）
          const arr = loc.arr;
          const dup = arr && arr.some((it, i) => i !== loc.idx && it && it[f] === v);
          if (dup) { form[f] = orig[f]; rollback.push(f + "（与已有记录重复）"); }
        }
      }
      Object.assign(cur, form);
      // 若 name/key 被改了，重新定位（保持编辑器指向同一条记录）
      const newKey = cur[loc.keyField];
      if (newKey !== REC_EDIT.ctx.name) {
        REC_EDIT.ctx = Object.assign({}, REC_EDIT.ctx, { name: newKey });
        const nl = recLocate(REC_EDIT.kind, REC_EDIT.ctx);
        if (nl) REC_EDIT.loc = nl;
      }
      renderRecEditor();
      renderAxisTable(); recalc();
      const msg = rollback.length ? ("已保存；以下字段已回退：\n· " + rollback.join("\n· ")) : "已保存";
      alert(msg);
    }
    // 输出轴某行的技能 -> 打开源记录编辑器
    function openAxisSkillEditor(i) {
      const r = axisState[i];
      if (!r) return;
      const list = SKILLS[r.chr] || [];
      const cur = list.find(x => x.id === r.skill);
      if (!cur) { alert("找不到对应技能记录"); return; }
      if (!skillLibOf(r.chr)) {
        alert("该技能只在运行时内存里（无对应源 js 数组），暂无法编辑。");
        return;
      }
      // 以 name 匹配源 js 里的记录
      openRecEditor("skill", { chr: r.chr, name: cur.name });
    }
    // 桌面端判定（手机端不启用本功能）
    function isMobile() {
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    }
    // 手机端统一提示（源数据编辑/导入仅在桌面端提供）
    function mobileBlocked(msg) {
      alert(msg || "手机端暂不支持源数据编辑/导入。\n请在电脑浏览器中打开本页面使用该功能。");
      return true;
    }
    // 手机端占位提示块
    function mobileNoticeHtml() {
      return '<div style="padding:18px;line-height:1.9;color:var(--txt2)">'
        + '<b style="color:var(--warn,#e26d5c);font-size:14px">📱 手机端不支持该功能</b><br>'
        + '源数据编辑 / 导入仅提供在<b>电脑端</b>（文件读写、下拉表格在手机上难以操作）。<br>'
        + '其余功能（输出轴、伤害计算、配装）在手机端<b>可正常使用</b>。<br>'
        + '<span style="color:var(--txt3);font-size:12px">请在电脑浏览器中打开本页面即可使用源数据编辑与导入。</span>'
        + '</div>';
    }
    // ---- 输出轴编辑表 ----
    // P4d：手选技能的伤害类型（写进技能库内存；源文件请用「源数据修改」编辑）
    const SKILL_TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "协奏", "声骸"];
    function setSkillType(chr, sid, t) {
      const list = SKILLS[chr] || [];
      const i = list.findIndex(x => x.id === sid);
      if (i < 0) { alert("找不到技能"); return; }
      list[i].type = t; list[i].typeEdited = true;
      syncToDb(chr, i, { type: t });
      renderAxisTable(); recalc();
    }
    // 勾选「不吃增伤」—— 跟着技能走：改一处，全轴同技能的行都生效
    function setSkillNoBuff(chr, sid, val) {
      const list = SKILLS[chr] || [];
      const i = list.findIndex(x => x.id === sid);
      if (i < 0) return;
      list[i].noBuff = !!val;
      syncToDb(chr, i, { noBuff: !!val });
      renderAxisTable(); recalc();
    }
    // SKILLS[chr] 是 SKILLS_DB 同角色的 map 产物，下标一一对应；改动要同步回去才能落盘
    function syncToDb(chr, i, patch) {
      const db = (typeof SKILLS_DB !== "undefined") && SKILLS_DB[chr];
      if (!db || !db[i]) return;          // 手写库（zan/fei…）不在 SKILLS_DB 里，跳过
      Object.assign(db[i], patch);
    }

    // 分支序号 -> 标准名（与 emit_table.py 的 BRANCH_NAME 同步）；
    // 技能没有 group/sname 时，按 type 兜底描述所属分支
    const BRANCH_OF_TYPE = {
      "普攻": "常态攻击", "重击": "常态攻击", "共鸣技能": "共鸣技能",
      "共鸣解放": "共鸣解放", "变奏": "变奏技能", "协奏": "延奏技能",
      "声骸": "声骸技能", "谐度破坏": "谐度破坏"
    };
    // 游戏技能页的 6 大分支（显示顺序）
    const BRANCH_ORDER = ["常态攻击", "共鸣技能", "共鸣回路", "共鸣解放", "变奏技能", "延奏技能", "固有技能", "谐度破坏", "声骸技能"];
    function skillOptionsFor(chr, cur) {
      const list = SKILLS[chr] || [];
      const ch = (ECHO_CONFIG[chr] || {}).chain || 0;
      const okSk = s => (s.chain || 0) <= ch;
      const mkOpt = (s) => {
        const lock = !okSk(s) ? " disabled" : "";
        const tag = (s.chain && !okSk(s)) ? ` · 需${s.chain}链` : "";
        return `<option value="${s.id}" ${s.id === cur ? "selected" : ""}${lock} data-tag="${s.tag}">[${s.code}] ${s.name} · ${s.type}/${s.elem}${tag}</option>`;
      };
      // 按 branch 分组（optgroup）
      const groups = new Map();
      for (const s of list) {
        const b = s.branch || "其他";
        if (!groups.has(b)) groups.set(b, []);
        groups.get(b).push(s);
      }
      const keys = [...groups.keys()].sort((a, b) => {
        const ia = BRANCH_ORDER.indexOf(a), ib = BRANCH_ORDER.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      });
      // 只有一个组时不加 optgroup（避免多余层级）
      if (keys.length <= 1) {
        return list.map(mkOpt).join("");
      }
      return keys.map(b => `<optgroup label="── ${b} ──">${groups.get(b).map(mkOpt).join("")}</optgroup>`).join("");
    }
    function charPrefix(chr) { return (CHARS[chr] ? CHARS[chr].name.charAt(0) : chr); }
    function charOptions(cur) {
      // 输出轴角色列：只允许当前配队的主C / 副C1 / 副C2
      //  （轴里若残留非配队角色，临时保留该选项以免选中项丢失）
      const keys = teamKeys().filter(Boolean);
      if (cur && keys.indexOf(cur) < 0) keys.push(cur);
      return keys.map(k => {
        const c = CHARS[k] || {};
        const role = k === TEAM.main ? "主C" : (k === TEAM.sub1 ? "副C1" : (k === TEAM.sub2 ? "副C2" : ""));
        return `<option value="${k}" ${k === cur ? "selected" : ""}>${c.name || k}${role ? " · " + role : ""}</option>`;
      }).join("");
    }
    // 全部角色（供"配队槽位"下拉使用，带搜索）
    // 把 CHAR_DB 里的角色按需注册进 CHARS / SKILLS（key = 中文名）
    //   —— 让下拉能选全 53 个角色；未注册的角色也能正常参与计算
    function loadSkillsFor(name, c) {
      // 从源文件 SKILLS_DB 装载技能到 SKILLS[name]
      //   SKILLS_DB 的键是中文名；name 可能是拼音 key -> 用 c.k 回查
      if (SKILLS[name] && SKILLS[name].length) return;
      if (typeof SKILLS_DB === "undefined") return;
      const _cn = (c && (c.name || c.k)) || name;   // CHARS 里字段是 name；CHAR_DB 里是 k
      const list = SKILLS_DB[name] || SKILLS_DB[_cn];
      if (!list) return;
      const _used = new Set();
      SKILLS[name] = list.map((it, i) => {
        let cd = it.code || ("s" + (i + 1));
        while (_used.has(cd)) cd += "_";
        _used.add(cd);
        const _brMap = (window.DATA_SKILL_BRANCH || {})[name] || (window.DATA_SKILL_BRANCH || {})[_cn] || {};
        return {
          id: cd, code: cd,                       // id 直接用 code，与源文件一致
          branch: _brMap[cd] || "",                // ★游戏技能页分支（常态攻击/共鸣技能/共鸣回路/共鸣解放/变奏技能/延奏技能）
          name: it.name, type: it.type, castTypes: it.castTypes || null, shield: it.shield || null, heal: !!it.heal, utility: it.utility || null, energy: it.energy || null, elem: it.elem || (c && c.elem) || "", mult: it.mult, group: it.group || "", sname: it.sname || "", desc: it.desc || "",
          noBuff: !!it.noBuff, scale: it.scale || "",
          chain: it.chain || 0,
          effect: it.effect || "",
          applyEffect: it.applyEffect || "",
          applyStacks: it.applyStacks || 0,
          applyOffset: it.applyOffset || "",
          offsetMode: !!it.offsetMode,       // 琳奈：光致变染按共鸣模态附加 震谐/集谐·偏移
          eff: it.eff || "",
          backstage: !!it.backstage,
          auto: it.auto || null,
          tag: it.tag || "",
          dps: it.dps || null,
          resPerPoint: it.resPerPoint || 0,   // 资源机制：每层为该技能增加的倍率%（今汐韶光）
          resName: it.resName || "",          // 资源名
          resMax: it.resMax || 0,             // 资源上限
          harmBase: it.harmBase || 0,
          cost: it.cost || 0
        };
      });
      // 只保留 q（声骸技能）：js 里没有对应记录，且必须能手动选；
      // 变奏/延奏 一律用 js 里的真实技能（变1/延1 等），不再塞虚拟条目
      SKILLS[name].push(
        { id: "q", code: "q", branch: "声骸技能", name: "声骸技能", type: "声骸", elem: (c && c.elem) || "", mult: 0 });
    }

    function ensureChar(name) {
      if (!name) return null;
      // 已存在（源文件已预加载全量角色）-> 只需确保技能已装载
      if (CHARS[name]) {
        loadSkillsFor(name, CHARS[name]);
        // v217：预置的 8 个角色（DATA_CHARS）也要从 CHAR_DB 同步机制字段，
        //   否则 harmResp / jxResp / duetResp 会丢（例：莫宁的震谐响应倍率）
        if (typeof CHAR_DB !== "undefined") {
          const c0 = CHAR_DB.find(x => x.k === name || x.k === (CHARS[name] && CHARS[name].name));
          if (c0) {
            if (c0.harmResp && !CHARS[name].harmResp) CHARS[name].harmResp = c0.harmResp;
            if (c0.duetResp) CHARS[name].duetResp = true;
            if (c0.duetCapBoost) CHARS[name].duetCapBoost = true;
            if (c0.jxResp) CHARS[name].jxResp = true;
            if (c0.harmGain && !(CHARS[name].harmGain > 0)) CHARS[name].harmGain = c0.harmGain;
            if (c0.shieldOnHit) CHARS[name].shieldOnHit = c0.shieldOnHit;
          }
        }
        if (!ECHO_CONFIG[name]) ECHO_CONFIG[name] = buildDefaultEchoConfig(CHARS[name].elem, CHARS[name].wtype);
        return name;
      }
      if (typeof CHAR_DB === "undefined") return null;
      const c = CHAR_DB.find(x => x.k === name || x.k === (CHARS[name] && CHARS[name].name));
      if (!c) return null;
      CHARS[name] = {
        name: c.k, atk: c.atk, crit: c.crit, cdm: c.cdm,
        life: c.life || 0, def: c.def || 0,
        harmResp: c.harmResp || null,
        duetResp: !!c.duetResp, duetCapBoost: !!c.duetCapBoost,   // 【同奏】可响应 / 增益层数上限+1
        jxResp: !!c.jxResp, harmGain: c.harmGain || 0,            // 【集谐响应】/ 每段偏谐值系数（0=缺省1）
        multi: "其他", elem: c.elem, role: (c.role || "").slice(0, 6),
        wtype: c.wt, brkAtk: c.bAtk, brkCrit: c.bCrit, brkCdm: c.bCdm,
        effects: [], auto: true
      };
      loadSkillsFor(name, CHARS[name]);
      if (!ECHO_CONFIG[name]) {
        ECHO_CONFIG[name] = buildDefaultEchoConfig(c.elem, c.wt);
      }
      return name;
    }

    function buildDefaultEchoConfig(elem, wtype) {
      // 各属性优先套装（效应体系优先）
      const SET_BY_ELEM = {
        "衍射": "cjyd",   // 此间永驻之光
        "热熔": "bbfs",   // 斑驳粉饰之沫
        "冷凝": "xlls",   // 雪落无声之愿
        "气动": "lyjs",   // 流云逝尽之空
        "导电": "xmzs",   // 衔梦照世之心
        "湮灭": "mlhy"    // 命理崩毁之弦
      };
      const set = SET_BY_ELEM[elem] || "none";
      // 自动生成的角色配置【不预设武器】：weaponResoBuffs() 目前会对「所有已注册角色」发谐振 buff，
      // 一旦给新角色填了武器，非队内角色也会给全队加攻击%（实测会把今折守 KPI 从 1.36M 顶到 1.60M）。
      // 要开这一项，得先把 weaponResoBuffs 收窄到只算 TEAM 三人 —— 属独立改动，这里先留空。
      const wpName = "";
      // 默认插槽：1★×2 攻击% + 3★×2 本属性增伤 + 4★×1 爆伤（副词条留空，由用户自行配）
      return {
        set: set,
        slots: defaultSlots(elem),
        weaponName: wpName,
        fixedAtk: true, weapon: 1, echo4c: true, chain: 0, autoConfig: true
      };
    }

    function allCharOptions(cur) {
      // ① 已接入角色：用其【拼音 key】作为 value（与配队/轴数据保持一致）
      const have = Object.keys(CHARS).filter(k => CHARS[k] && CHARS[k].name);
      // ② CHAR_DB 中尚未注册的角色：用【中文名】作为 value，选中时由 ensureChar 注册
      const haveNames = {};
      have.forEach(k => { haveNames[CHARS[k].name] = 1; });
      const rest = (typeof CHAR_DB !== "undefined" ? CHAR_DB : [])
        .filter(c => !haveNames[c.k]).map(c => c.k);
      const mk = k => {
        const c = CHARS[k];
        const elem = c ? c.elem : ((CHAR_DB.find(x => x.k === k) || {}).elem || "");
        const wt = c ? c.wtype : ((CHAR_DB.find(x => x.k === k) || {}).wt || "");
        return `<option value="${k}" ${k === cur ? "selected" : ""}>${c ? c.name : k} · ${elem}/${wt}</option>`;
      };
      // 全部角色放一组（不再区分「已接入 / 其他」）
      return have.concat(rest).map(mk).join("");
    }
    function firstSkillOf(chr) { const l = SKILLS[chr] || []; return l.length ? l[0].id : "a1"; }
    // ============================================================
    //  【偏谐体系】谐度破坏（处决）+ 集谐干涉（最终伤害）
    //   官方来源：3.0 起「偏谐值→失谐→谐度破坏→偏移转干涉」体系
    // ============================================================
    function harmCfg(chr) {
      ECHO_CONFIG[chr] = ECHO_CONFIG[chr] || {};
      const c = ECHO_CONFIG[chr];
      if (c.harmBoost === undefined) c.harmBoost = 10;   // 3.0+ 新角色基础 10，3.0 前为 0
      if (c.jxLayers === undefined) c.jxLayers = 0;      // 集谐干涉层数
      if (c.harmCount === undefined) c.harmCount = 0;    // 谐度破坏触发次数
      if (c.harmCost === undefined) c.harmCost = 4;      // 目标 Cost：1/3/4
      return c;
    }
    function harmBump(chr, key, d, min, max) {
      const c = harmCfg(chr);
      let v = (key === "harmBoost") ? parseFloat(c[key]) : parseInt(c[key]);
      if (isNaN(v)) v = 0;
      v = Math.max(min, Math.min(max, v + d));
      ECHO_CONFIG[chr][key] = v;
      renderHarmPanel(); recalc();
    }
    function setHarm(chr, key, v, min, max) {
      const c = harmCfg(chr);
      let n = parseFloat(v);
      if (isNaN(n)) n = min;
      ECHO_CONFIG[chr][key] = Math.max(min, Math.min(max, n));
      renderHarmPanel(); recalc();
    }
    // 偏谐值槽全局参数（上限 / 每段累积 / 处决锁定秒数）
    function setGauge(key, v) {
      let n = parseFloat(v);
      if (isNaN(n)) return;
      if (key === "max") HARM_GAUGE.max = Math.max(1, Math.min(99999, n));
      else if (key === "gain") HARM_GAUGE.gain = Math.max(0, Math.min(9999, n));
      else if (key === "lockout") HARM_GAUGE.lockout = Math.max(0, Math.min(60, n));
      renderHarmPanel(); recalc();
    }
    // 共鸣模态（已接：爱弥斯 震谐/聚爆、琳奈 震谐/集谐、达妮娅 聚爆/集谐）
    const CHAR_MODES = { "爱弥斯": ["震谐", "聚爆"], "琳奈": ["震谐", "集谐"], "达妮娅": ["聚爆", "集谐"], "心": ["同奏", "电磁"] };
    /* ============================================================
       共鸣模态（v306 暴露到轴行）
       ------------------------------------------------------------
       CHAR_MODES：角色 → 可选模态数组
         [0] 是默认值；modeOfChr 的兜底也返回 [0]
       ECHO_CONFIG[chr].mode 是持久化位置（随方案保存/读取）
       modeOfChr(chr)：拼音/中文 key 都接受；找不到配置就取 CHAR_MODES 默认
       setMode(chr,v)：写配置 → renderHarmPanel → recalc
       cycleMode(chr)：轴行徽章点击，循环到下一个模态
       ★ 模态只影响已有分支（心1/3链、爱弥斯延奏/轨迹、达妮娅延奏、琳奈偏移），
         不是所有技能都按模态重算。
       ============================================================ */
    function modeOfChr(chr) {
      const c = ECHO_CONFIG[chr] || {};
      if (c.mode) return c.mode;
      for (const k in ECHO_CONFIG) {
        if (ECHO_CONFIG[k] && ECHO_CONFIG[k].mode && chrSame(k, chr)) return ECHO_CONFIG[k].mode;
      }
      const _m = CHAR_MODES[chrCN(chr)];
      return _m ? _m[0] : "震谐";
    }
    function setMode(chr, v) {
      ECHO_CONFIG[chr] = ECHO_CONFIG[chr] || {};
      ECHO_CONFIG[chr].mode = v;
      renderHarmPanel(); recalc();
    }
    // 单次谐度破坏（处决）伤害：基础值 × 等级倍率 × 抗性 × 防御 × (1+增幅/100)
    function harmSingleDmg(chr) {
      const c = harmCfg(chr);
      const BASE = { 1: 716, 3: 2149, 4: 10027 };
      const cost = c.harmCost || 4;
      const base = BASE[cost] || 10027;
      const lv = 16.0;                                   // 90 级 = 1600%
      const res = 1 - 0.2;                                // 视为无属性/物理，物理抗 20%
      const def = (100 + 90) / ((100 + 90) + (99 + 100)); // 防御区
      return base * lv * res * def * (1 + (c.harmBoost || 0) / 100);
    }
    function renderHarmPanel() {
      const el = document.getElementById("harmPanel");
      if (!el) return;
      const keys = (typeof teamKeys === "function") ? teamKeys().filter(Boolean) : [];
      const chr = keys.indexOf(harmCur) >= 0 ? harmCur : (keys[0] || TEAM.main);
      harmCur = chr;
      const c = harmCfg(chr);
      const cn = (CHARS[chr] && CHARS[chr].name) || chr;
      const single = harmSingleDmg(chr);
      const total = single * (c.harmCount || 0);
      // 集谐干涉：官方「层数上限 = 1 + 队伍中集谐响应角色数」；只有响应者吃这个最终伤害
      const cc = CHARS[chr] || {};
      const responders = (typeof teamKeys === "function") ? teamKeys().filter(k => (CHARS[k] || {}).jxResp) : [];
      const jxAuto = 1 + responders.length;
      const jxVal = cc.jxResp ? jxAuto : 0;
      const jx = (c.harmBoost || 0) * 0.0012 * jxVal;
      const modes = CHAR_MODES[cn] || null;
      const modeCur = modes ? modeOfChr(chr) : "";

      const numBox = (key, label, min, max, title) => `
    <div class="harm-num" title="${title || ""}">
      <label>${label}</label>
      <button class="nbtn" onclick="harmBump('${chr}','${key}',-1,${min},${max})">−</button>
      <input type="number" min="${min}" max="${max}" value="${key === "harmBoost" ? (c.harmBoost || 0) : (c[key] || 0)}"
        onchange="setHarm('${chr}','${key}',this.value,${min},${max})">
      <button class="nbtn" onclick="harmBump('${chr}','${key}',1,${min},${max})">＋</button>
    </div>`;

      const tabs = keys.map(k => {
        const nm = (CHARS[k] && CHARS[k].name) || k;
        return `<span class="echo-tab ${k === chr ? "active" : ""}" onclick="harmCur='${k}';renderHarmPanel()">${nm}</span>`;
      }).join("");

      el.innerHTML = `
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
      <b style="font-size:12.5px;color:var(--txt)">偏谐体系</b>
      <span class="hint">谐度破坏（处决）+ 集谐干涉（最终伤害）｜3.0 起机制</span>
    </div>
    <div style="margin-bottom:8px">${tabs}</div>
    <div class="harm-grid">
      ${numBox("harmBoost", "谐度破坏增幅", 0, 999, "3.0+ 新角色基础 10；3.0 前角色为 0（单位：点）")}
      <div class="harm-num" title="官方：基础 1 层；队伍中每名「集谐响应」角色使层数上限 +1">
        <label>集谐干涉层数</label>
        <b style="font-size:14px;color:${cc.jxResp ? "var(--gold)" : "var(--txt3)"}">${cc.jxResp ? jxAuto : "—"}</b>
        <span class="hint" style="font-size:10px">${cc.jxResp ? ("自动：1 + " + responders.length + " 名响应者") : "该角色不响应集谐"}</span>
      </div>
      ${numBox("harmCount", "谐度破坏次数", 0, 99, "本场战斗处决的次数（次数直接乘到伤害）")}
      <div class="harm-num" title="目标 Cost：1C=716 / 3C=2149 / 4C=10027">
        <label>目标 Cost</label>
        <select style="background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:3px 5px;font-size:12px"
          onchange="setHarm('${chr}','harmCost',this.value,1,4);">
          ${[1, 3, 4].map(n => `<option value="${n}" ${c.harmCost === n ? "selected" : ""}>${n}C（基础${{ 1: 716, 3: 2149, 4: 10027 }[n]}）</option>`).join("")}
        </select>
      </div>
      ${modes ? `<div class="harm-num" title="共鸣模态：爱弥斯延1「不可见的守候」的全队加深随模态变化">
        <label>共鸣模态</label>
        <select style="background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:3px 5px;font-size:12px"
          onchange="setMode('${chr}',this.value)">
          ${modes.map(m => `<option value="${m}" ${modeCur === m ? "selected" : ""}>${m}</option>`).join("")}
        </select>
      </div>` : ""}
    </div>
    <div class="harm-res" style="margin-top:8px">
      单次处决伤害：<b>${Math.round(single).toLocaleString()}</b>
      　×　次数 <b>${c.harmCount || 0}</b>
      　=　处决总伤害 <b>${Math.round(total).toLocaleString()}</b><br>
      集谐干涉最终伤害：<b>+${(jx * 100).toFixed(2)}%</b>
      　（谐度破坏增幅 <b>${c.harmBoost || 0}</b> × 0.12% × <b>${jxVal}</b> 层）
      ${cc.jxResp ? "" : '<span class="hint">（非集谐响应角色不吃此加成）</span>'}
    </div>
    <div class="harm-res" style="margin-top:8px;border-top:1px dashed var(--line);padding-top:6px">
      <b>偏谐值槽</b>（按目标单值，判定 谐1 行能否处决）
      <span class="hint">游戏内按 Cost 分档、每技能削韧值不同；此处为归一化模型</span><br>
      上限 <input type="number" min="1" max="99999" value="${HARM_GAUGE.max}"
        style="width:72px;background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:2px 4px;font-size:12px"
        onchange="setGauge('max',this.value)">
      　每段累积 <input type="number" min="0" step="0.1" max="9999" value="${HARM_GAUGE.gain}"
        style="width:64px;background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:2px 4px;font-size:12px"
        onchange="setGauge('gain',this.value)">
      　处决后锁定 <input type="number" min="0" max="60" value="${HARM_GAUGE.lockout}"
        style="width:52px;background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:2px 4px;font-size:12px"
        onchange="setGauge('lockout',this.value)"> 秒
      ${(typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.hg) ? `<br>本次轴：峰值 <b>${Math.round(LAST_RES.hg.peak)}</b>/${LAST_RES.hg.max} ｜ 处决 <b>${LAST_RES.hg.exec}</b> 次 ｜ 未满被挡 <b>${LAST_RES.hg.blocked}</b> 次` : ""}
    </div>
    ${(cn === "莫宁" && typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.mo) ? `<div class="harm-res" style="margin-top:6px">
      莫宁：模式 <b>${LAST_RES.mo.mode}</b> ｜ 静质量能 <b>${LAST_RES.mo.jing}</b>/100 ｜ 相对动能 <b>${LAST_RES.mo.xiang}</b>/100
      　｜　位势转换 <b>${LAST_RES.mo.z11}</b> 次 / 反演 <b>${LAST_RES.mo.z21}</b> 次 ｜ 未满被挡 <b>${LAST_RES.mo.blocked}</b> 次
    </div>` : ""}
    ${(cn === "爱弥斯" && typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.aim) ? `<div class="harm-res" style="margin-top:6px">
      爱弥斯：模态 <b>${LAST_RES.aim.mode}</b> ｜ 震谐轨迹 <b>${LAST_RES.aim.trail}</b>/30（峰值 ${LAST_RES.aim.peak}）
      　｜　追加 <b>${LAST_RES.aim.extra}</b> 段 ｜ 星屑共振 <b>${LAST_RES.aim.star ? "是" : "否"}</b>
    </div>` : ""}`;
    }
    let harmCur = null;

    // 轴行 → 该行的命中记录（expandAuto 会插入协同/后台命中，下标不再一一对应，必须按 t+角色+技能 找）
    // ===== 本行机制诊断（轴行 🔍）=====
    // 手动前置提示：只列出已接逻辑的技能；没有条目的技能填了也不会走资源逻辑
    const MANUAL_HINTS = {
      "赞妮|z13": { what: "焰光", pre: "焰光点数", flag: "按上限40", note: "释放时消耗40焰光，超出转烈阳" },
      "陆·赫斯|e11": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "释放消耗100；300以上e31才触发黄金裁量" },
      "陆·赫斯|e21": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "释放消耗100" },
      "陆·赫斯|e31": { what: "日髓能流", pre: "日髓点数", flag: "按300", note: "消耗100；满足300→黄金裁量" },
      "达妮娅|r02": { what: "黯核", pre: "黯核枚数", flag: "按3枚", note: "第2段消耗全部黯核，每枚+150%倍率" },
      "达妮娅|r31": { what: "共形能量", pre: "共形点数", flag: "按100", note: "释放清空共形" },
      "达妮娅|a11": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
      "达妮娅|a12": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
      "达妮娅|a13": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
      "达妮娅|a14": { what: "虚质粒子", pre: "虚质点数", flag: "按1点", note: "本次+50%倍率、伤害类型转共鸣解放" },
      "爱弥斯|e01": { what: "同步率", pre: "同步率点数", flag: "按100", note: "释放清空同步率" },
      "爱弥斯|e11": { what: "同步率", pre: "同步率点数", flag: "按100", note: "释放清空同步率" },
      "爱弥斯|r31": { what: "同步率+共鸣率", pre: "同步率点数", flag: "按100", note: "释放同时清空同步率/共鸣率" },
      "清宵|z11": { what: "心剑意", pre: "心剑意点数", flag: "按100", note: "释放清空心剑意" },
      "心|z04": { what: "应世心", pre: "应世心点数", flag: "按100", note: "释放消耗100应世心" },
      "心|z06": { what: "照世心", pre: "照世心点数", flag: "按耗尽", note: "照世心耗尽才可放；释放后清零" },
      "锁暝|e03": { what: "妄执", pre: "妄执点数", flag: "按800", note: "满800替换；释放清空并进念深" },
      "锁暝|e04": { what: "妄执", pre: "妄执点数", flag: "按800", note: "满800替换；释放清空并回念起" },
      "锁暝|e01": { what: "同奏", pre: "—", flag: "视为有同奏", note: "破隙移除同奏、清空妄执、耗20协奏" },
      "莫宁|z11": { what: "静质量能", pre: "质能点数", flag: "按100", note: "满100才可放；释放清空" },
      "莫宁|z21": { what: "相对动能", pre: "动能点数", flag: "按100", note: "满100才可放；释放清空" },
      "*|*": { what: "同奏", pre: "—", flag: "获得1层同奏", note: "任意技能都可用来模拟同奏前置" }
    };
    const ZONE_LABEL = {
      atk: "攻击", dmg: "增伤", elem: "属性增伤", skill: "技能增伤", deep: "全伤加深",
      gndeep: "普攻/重击加深", effectdeep: "效应加深", elemdeep: "属性加深", skilldeep: "技能加深",
      vuln: "易伤", def: "防御区", fixAtk: "固定攻击", final: "最终", mult: "倍率", multAdd: "倍率加算",
      crit: "暴击率", cdm: "暴击伤害", res: "抗性", harm: "谐度破坏增幅", hpPct: "生命%", defPct: "防御%", defMult: "防御倍率"
    };
    function diagEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
    function manualHintFor(chr, sid) {
      const k = chrCN(chr) + "|" + String(sid);
      return MANUAL_HINTS[k] || MANUAL_HINTS["*|*"];
    }
    function diagBuffVal(b) {
      if (b.zone === "harm") return (b.value || 0) + "点";
      if (b.zone === "crit") return ((b.value || 0) * 100).toFixed(1) + "%";
      if (b.zone === "fixAtk") return (b.value || 0) + "";
      return ((b.value || 0) * 100).toFixed(1) + "%";
    }
    /* ============================================================
       openRowDiag(idx) —— 轴行 🔍 诊断弹窗（v306）
       ------------------------------------------------------------
       idx   : axisState 行号
       读取：
         axisState[idx]       本行设置
         skillDef()           技能定义
         hitOfAxisRow(row)    本行实际命中
         MANUAL_HINTS         手动前置是否已接
         CHAR_MODES/modeOfChr 共鸣模态
         BUFFS + LAST_RES.buffs + hit.buffIds   buff 亮/灰
         hit.targetState      命中后目标状态
       输出：rowDiagBody.innerHTML
       注意：
         - 只展示「引擎已建模」的 buff；灰色 ≠ 游戏里不生效
         - 面板不重算伤害，只解释已有结果
       ============================================================ */
    function openRowDiag(idx) {
      const row = axisState[idx];
      const box = document.getElementById("rowDiagBody");
      const title = document.getElementById("rowDiagTitle");
      const modal = document.getElementById("rowDiagModal");
      if (!row || !box || !modal) return;
      ROW_DIAG_IDX = idx;
      const sd = skillDef(row.chr, row.skill) || {};
      const hit = hitOfAxisRow(row);
      const cn = (CHARS[row.chr] && CHARS[row.chr].name) || chrCN(row.chr);
      title.textContent = "#" + (idx + 1) + " " + cn + " · " + (sd.name || row.skill);
      const hint = manualHintFor(row.chr, row.skill);
      const isMapped = !!MANUAL_HINTS[chrCN(row.chr) + "|" + String(row.skill)];
      const pieces = [];
      // 1. 快照
      pieces.push(`<div class="diag-sec"><h4>本行设置</h4><div class="diag-kv">
    <b>时间/角色</b><span>${row.t}s · ${diagEsc(cn)}</span>
    <b>技能</b><span>${diagEsc(sd.name || row.skill)} <small style="color:#8fa0b8">(${diagEsc(row.skill)})</small></span>
    <b>施放类型</b><span>${diagEsc(sd.type || "—")}${hit && hit.detail && hit.detail.castTypes ? " · 实际 " + diagEsc((hit.detail.castTypes || []).join("/")) : ""}</span>
    <b>伤害类型</b><span>${diagEsc(sd.elem || "—")} · ${hit && hit.detail && hit.detail.types ? diagEsc((hit.detail.types || []).join("/")) : diagEsc(sd.type || "—")}</span>
    <b>倍率</b><span>${row.mult != null && row.mult !== "" ? row.mult + "%（自定义）" : (sd.mult + "%（库）")} × 次数 ${row.times || 1}</span>
    <b>资源层数</b><span>${sd.resPerPoint ? `${sd.resName || "资源"} ${row.res || 0}/${sd.resMax || 50}，每层 +${sd.resPerPoint}%` : "该技能无 resPerPoint"}</span>
    <b>前置</b><span>${row.pre || 0} ${hint.what ? ("（" + diagEsc(hint.what) + "）") : ""}</span>
    <b>满足</b><span>${row.flag ? "✔ 已勾选" : "—"}</span>
  </div></div>`);
      // 2. 手动列是否生效
      if (row.pre || row.flag) {
        if (isMapped) {
          pieces.push(`<div class="diag-ok">本行手动前置已接入：${diagEsc(hint.note)}。${row.flag ? "同时把「满足」视为真。" : ""}</div>`);
        } else {
          pieces.push(`<div class="diag-warn">本行填了前置/满足，但 <b>${diagEsc(row.skill)}</b> 没有已接的资源逻辑。除「满足」会给 1 层同奏外，其余前置不会生效。</div>`);
        }
      } else if (hint && isMapped) {
        pieces.push(`<div class="diag-warn">本行未填前置/满足：${diagEsc(hint.what)} 按 0 处理，可能不满足施放条件。</div>`);
      }
      // 3. 模态
      const modes = CHAR_MODES[chrCN(row.chr)];
      if (modes) {
        const cur = modeOfChr(row.chr);
        pieces.push(`<div class="diag-sec"><h4>共鸣模态</h4><div class="diag-zone">` +
          modes.map(m => `<span class="diag-pill" style="${m === cur ? "border-color:#e8a33d;color:#ffe1a6" : ""}" onclick="setMode('${row.chr}','${m}');renderAxisTable();recalc();closeRowDiag()">${m}${m === cur ? " ✓" : ""}</span>`).join("") +
          `</div><div style="font-size:11px;color:#8fa0b8">当前 <b style="color:#e8a33d">${diagEsc(cur)}</b>；切换会重算整条轴。</div></div>`);
      }
      // 4. 乘区 / buff
      const activeIds = new Set((hit && hit.buffIds) || []);
      const dyn = (LAST_RES && LAST_RES.buffs) || [];
      const all = [];
      const seen = new Set();
      (BUFFS || []).forEach(b => { if (!b || !b.id || seen.has(b.id)) return; seen.add(b.id); all.push(b); });
      dyn.forEach(b => { if (b && b.id && !seen.has(b.id)) { seen.add(b.id); all.push(b); } });
      const relevant = all.filter(b => {
        if (activeIds.has(b.id)) return true;
        if (!b.chr) return false;
        return b.chr === "*" || chrSame(b.chr, row.chr);
      });
      const zoneSum = {};
      activeIds.forEach(id => {
        const b = all.find(x => x.id === id); if (!b) return;
        zoneSum[b.zone] = (zoneSum[b.zone] || 0) + (b.value || 0);
      });
      const zp = Object.keys(zoneSum).map(z => `<span class="diag-pill">${ZONE_LABEL[z] || z} <b>${zoneSum[z].toFixed(3)}</b></span>`).join("");
      const activeCount = activeIds.size;
      const ordered = relevant.slice().sort((a, b) => {
        const ao = activeIds.has(a.id) ? 0 : 1, bo = activeIds.has(b.id) ? 0 : 1;
        if (ao !== bo) return ao - bo;
        return String(a.zone || "").localeCompare(String(b.zone || ""));
      }).slice(0, 160);
      const buffRows = ordered.map(b => {
        const on = activeIds.has(b.id);
        const zl = ZONE_LABEL[b.zone] || b.zone || "?";
        const who = b.who ? (" · " + b.who) : "";
        return `<div class="diag-buff ${on ? "on" : "off"}" title="${diagEsc(b.desc || b.name || "")}">
      <span class="diag-dot"></span>
      <span>${diagEsc(b.name || b.id)} <small>${diagEsc(zl)}${diagEsc(who)}</small></span>
      <span>${diagBuffVal(b)}${on ? "" : " <small>未触发</small>"}</span></div>`;
      }).join("");
      pieces.push(`<div class="diag-sec"><h4>乘区总览（本行命中吃到 ${activeCount} 条）</h4>
    <div class="diag-zone">${zp || '<span class="diag-pill">无</span>'}</div>
    <div style="font-size:11px;color:#8fa0b8;margin-bottom:4px">下面是本角色可用的 buff（含套装/武器/队伍）；亮色为实际吃到。</div>
    <div class="diag-buffs">${buffRows || '<div class="diag-buff off">没有可列出的 buff</div>'}</div></div>`);
      // 5. 目标状态
      const ts = (hit && hit.targetState) || (LAST_RES && LAST_RES.targetState) || {};
      const tk = Object.keys(ts);
      const targetBits = tk.map(k => `<span>${diagEsc(k)} ×${ts[k].stacks || 0}${ts[k].until ? (" · 至" + Number(ts[k].until).toFixed(0) + "s") : ""}</span>`).join("");
      pieces.push(`<div class="diag-sec"><h4>目标状态</h4><div class="diag-target">${targetBits || '<span style="color:#8fa0b8">无</span>'}</div></div>`);
      // 6. 命中/机制快照
      if (hit) {
        const bits = [];
        if (hit.detail) {
          bits.push(`单次 ${Math.round(hit.detail.dmgVal || 0)} · 暴击 ${hit.detail.crit ? "是" : "否"} · 防御后 ${Math.round(hit.detail.dealt || 0)}`);
          if (hit.detail.types) bits.push("伤害类型 " + hit.detail.types.join("/"));
          if (hit.detail.castTypes) bits.push("施放类型 " + hit.detail.castTypes.join("/"));
        }
        if (hit.manual) bits.push(`手动 pre=${hit.manual.pre} flag=${hit.manual.flag ? "true" : "false"}`);
        if (hit.zf) bits.push(`焰光 ${hit.zf.yan} · 烈阳 ${hit.zf.embers} · 转化 ${hit.zf.conv}`);
        if (hit.hg) bits.push(`偏谐 ${hit.hg.before != null ? hit.hg.before : hit.hg.v}/${hit.hg.max}${hit.hg.blocked ? " 未满" : ""}`);
        if (hit.mo) bits.push(`莫宁 ${hit.mo.mode} 静${hit.mo.jingBefore} 动${hit.mo.xiangBefore}`);
        if (hit.aimMain) bits.push(`爱弥斯 轨迹${hit.aimMain.trail}→${hit.aimMain.n}段`);
        if (hit.suoPhase) bits.push("锁暝 " + hit.suoPhase);
        if (hit.hgV || hit.duet) bits.push("");
        pieces.push(`<div class="diag-sec"><h4>本行命中快照</h4><div style="font-size:12px;color:#cfe0f7;line-height:1.7">${bits.filter(Boolean).join("<br>") || "—"}</div></div>`);
      } else {
        pieces.push(`<div class="diag-warn">本行没有匹配到命中（技能不存在/被禁用/时间对不上）。</div>`);
      }
      // 7. 列说明
      pieces.push(`<div class="diag-sec"><h4>次数 / 前置 / 满足 怎么读</h4>
    <div style="font-size:12px;color:#cfe0f7;line-height:1.7">
    <b style="color:#e8a33d">次数</b>：同一次施放里重复结算几次（实际伤害 ≈ 单次 × 次数）。不是“技能有几段”。<br>
    <b style="color:#e8a33d">前置</b>：释放前手动填资源量，只在左侧列出的已接技能上生效；没有接入的技能填了不生效。<br>
    <b style="color:#e8a33d">满足</b>：不填数值，直接把该技能的硬前置视为满足；没有接入的技能只会给 1 层同奏。
    </div></div>`);
      box.innerHTML = pieces.join("");
      modal.classList.add("open");
    }
    function closeRowDiag() {
      const m = document.getElementById("rowDiagModal"); if (m) m.classList.remove("open");
    }
    let ROW_DIAG_IDX = -1;
    function modeBadgeHtml(chr) {
      const modes = CHAR_MODES[chrCN(chr)];
      if (!modes) return "";
      const cur = modeOfChr(chr);
      return `<span class="mode-badge" onclick="event.stopPropagation();cycleMode('${chr}')" title="共鸣模态：点击切换">${diagEsc(cur)} ⇄</span>`;
    }
    function cycleMode(chr) {
      const modes = CHAR_MODES[chrCN(chr)];
      if (!modes || !modes.length) return;
      const cur = modeOfChr(chr);
      const next = modes[(modes.indexOf(cur) + 1) % modes.length];
      setMode(chr, next);
      renderAxisTable();
      recalc();
    }
    function hitOfAxisRow(r) {
      const hs = (typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.hits) || [];
      for (let i = 0; i < hs.length; i++) {
        const h = hs[i];
        if (h && chrSame(h.chr, r.chr) && (h.sid === r.skill || h.code === r.skill) && Math.abs((h.t || 0) - (r.t || 0)) < 1e-6) return h;
      }
      return null;
    }
    /* ============================================================
       renderAxisTable() —— 输出轴表格渲染
       ------------------------------------------------------------
       数据源：axisState（全局，行对象）
       每行读取：
         r.t / r.chr / r.skill / r.mult / r.times / r.res / r.pre / r.flag / r.note
       展示分支：
         sd.resPerPoint → 显示资源列；否则显示 —
         _mapped        → 该技能已接手动前置；否则前置框变灰
         _h             → hitOfAxisRow(r) 的实际命中，用于焰光/偏谐/轨迹小标签
       编辑入口：
         onchange 直接改 axisState[i]，随后 recalc()
         🔍 调 openRowDiag(i)
         角色下拉的模态徽章调 cycleMode(chr)
       ★ 表格只负责显示/收集，不在这里算伤害。
       ============================================================ */
    function renderAxisTable() {
      // 旧轴数据兼容：缺 res/times 的自动补默认值
      for (const r of axisState) {
        if (r && r.res === undefined) r.res = 0;
        if (r && r.times === undefined) r.times = 1;
        if (r && r.pre === undefined) r.pre = 0;
        if (r && r.flag === undefined) r.flag = false;
      }
      const body = document.getElementById("axisBody");
      body.innerHTML = axisState.map((r, idx) => {
        const opts = skillOptionsFor(r.chr, r.skill);
        const sd = skillDef(r.chr, r.skill);
        const cOpts = charOptions(r.chr);
        const _h = hitOfAxisRow(r);            // 这一行的实际命中（含焰光/烈阳/光噪快照）
        const _mh = manualHintFor(r.chr, r.skill);
        const _mapped = !!MANUAL_HINTS[chrCN(r.chr) + "|" + String(r.skill)];
        const isCustom = (r.mult != null && r.mult !== "");
        return `<tr>
      <td class="idx" draggable="true" ondragstart="axisDragStart(${idx})" ondragover="event.preventDefault()" ondrop="axisDrop(${idx})" ondragend="axisDragEnd()" style="cursor:grab" title="按住这一格拖动，可调整行顺序">${idx + 1}<span style="opacity:.45"> ⠿</span><span class="diag-btn" onclick="event.stopPropagation();openRowDiag(${idx})" title="查看本行：吃到的buff、乘区、目标状态、手动列是否生效">🔍</span></td>
      <td><input type="number" step="0.1" min="0" value="${r.t}" onchange="axisState[${idx}].t=parseFloat(this.value)||0;recalc()"></td>
      <td><select onchange="axisState[${idx}].chr=this.value;axisState[${idx}].skill=firstSkillOf(this.value);renderAxisTable();recalc()">${cOpts}</select>${modeBadgeHtml(r.chr)}</td>
      <td><select onchange="axisState[${idx}].skill=this.value;renderAxisTable();recalc()">${opts}</select></td>
      <td>
        <select class="type-sel" onchange="setSkillType('${r.chr}','${r.skill}',this.value)">
          ${SKILL_TYPES.map(t => `<option value="${t}" ${t === sd.type ? "selected" : ""}>${t}</option>`).join("")}
        </select>
        <div style="font-size:10px;color:var(--txt3)">${sd.elem}伤害${sd.typeEdited ? ' <b style="color:var(--gold)">*已改</b>' : ""}</div>
      </td>
      <td style="text-align:center">
        <input type="checkbox" ${sd.noBuff ? "checked" : ""} title="不受伤害加成影响（跳过增伤/加深/易伤区）"
          style="width:16px;height:16px;accent-color:var(--gold);cursor:pointer"
          onchange="setSkillNoBuff('${r.chr}','${r.skill}',this.checked)">
      </td>
      <td><input type="number" step="0.01" min="0" value="${isCustom ? r.mult : ''}" placeholder="${sd.mult}"
           style="${isCustom ? "border-color:var(--gold);color:var(--gold)" : ""}" title="留空 = 用技能库默认倍率 ${sd.mult}%"
           onchange="axisState[${idx}].mult=(this.value.trim()===''?null:parseFloat(this.value));renderAxisTable();recalc()"></td>
      <td>${sd.resPerPoint
            ? `<input type="number" step="1" min="0" max="${sd.resMax || 50}" value="${r.res || 0}"
             style="width:56px;font-size:11px;padding:2px 4px;${(r.res && r.res > 0) ? "border-color:var(--gold);color:var(--gold);font-weight:bold" : ""}"
             title="${sd.resName || '资源'}层数（0~${sd.resMax || 50}，留空=自动）：每层使该技能倍率 +${sd.resPerPoint}%（当前倍率 ${sd.mult}${r.res ? (" + " + sd.resPerPoint + "×" + r.res + " = " + (sd.mult + sd.resPerPoint * r.res).toFixed(2)) : ""}）"
             onchange="axisState[${idx}].res=Math.max(0,Math.min(${sd.resMax || 50},parseInt(this.value)||0));renderAxisTable();recalc()">`
            + `<div style="font-size:9px;color:var(--gold);white-space:nowrap">${sd.resName || ''}${r.res > 0 ? (" 倍率→" + (sd.mult + sd.resPerPoint * r.res).toFixed(0)) : (_h && _h.zf && _h.zf.res > 0 ? (" 自动" + _h.zf.res + "→" + (sd.mult + sd.resPerPoint * _h.zf.res).toFixed(0)) : "")}</div>`
            : `<span style="font-size:10px;color:var(--txt3)">—</span>`}</td>
      <td><input type="number" step="1" min="1" value="${r.times || 1}"
           style="width:52px;font-size:11px;padding:2px 4px;${(r.times && r.times > 1) ? "border-color:var(--green,#5cc98d);color:var(--green,#5cc98d)" : ""}"
           title="伤害次数：实际伤害 = 单次伤害 × 次数（今汐韶光这类「倍率×次数」用）"
           onchange="axisState[${idx}].times=Math.max(1, parseInt(this.value)||1);renderAxisTable();recalc()"></td>
      <td><input type="number" step="1" min="0" value="${r.pre || 0}"
           style="width:48px;font-size:11px;padding:2px 4px;${(r.pre && r.pre > 0) ? "border-color:var(--gold);color:var(--gold)" : ""}${_mapped ? "" : ";opacity:.55"}"
           title="${_mapped ? ("释放前填" + (_mh.what || "前置资源") + "；" + (_mh.note || "")) : "该技能未接入前置逻辑，填写不生效（点行号 🔍 查看）"}"
           placeholder="${_mapped ? (_mh.what || "") : "—"}"
           onchange="axisState[${idx}].pre=Math.max(0,parseInt(this.value)||0);recalc()"></td>
      <td style="text-align:center"><input type="checkbox" ${r.flag ? "checked" : ""}
           style="width:16px;height:16px;accent-color:var(--gold);cursor:pointer"
           title="${_mapped ? ("勾选=把「" + (_mh.what || "前置") + "」视为满足；" + (_mh.note || "")) : "该技能未接入前置逻辑；勾选只会给 1 层同奏"}"
           onchange="axisState[${idx}].flag=this.checked;recalc()"></td>
      <td title="${(sd.desc || '').replace(/"/g, '&quot;')}">
        <div style="font-size:12px;color:var(--txt2)">${sd.name || sd.sname || "—"}</div>
        <div style="font-size:7px;color:var(--txt3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${(sd.desc || "—").slice(0, 40)}</div>
      </td>
      <td>
        <input type="text" value="${r.note || ''}" placeholder="备注" onchange="axisState[${idx}].note=this.value">
        ${(r.pre || r.flag) ? `<div style="font-size:9px;color:${_mapped ? "#c9a0ff" : "#e26d5c"};white-space:nowrap">${_mapped ? "" : "⚠前置未接 "}${r.flag ? "✔满足 " : ""}${r.pre ? ("前置" + r.pre) : ""}</div>` : ""}
        ${(() => {
            if (!_h) return "";
            const bits = [];
            const sh = _h.stateSnap || {};
            Object.keys(sh).forEach(k => bits.push(k.replace("效应", "") + "×" + sh[k]));
            if (_h.zf) bits.push('<span style="color:#ffd75e">焰光' + _h.zf.yan + '</span>');
            if (_h.zf && _h.zf.embers) bits.push('<span style="color:#e26d5c">烈阳' + _h.zf.embers + '</span>');
            if (_h.hg && (sd.type === "谐度破坏" || _h.hg.blocked)) {
              const _ok = !_h.hg.blocked;
              const _v = (_h.hg.before != null) ? _h.hg.before : _h.hg.v;
              bits.push('<span style="color:' + (_ok ? '#7cc4ff' : '#e26d5c') + '">偏谐' + _v + '/' + _h.hg.max + (_ok ? ' ✓处决' : ' ✗未满') + '</span>');
            }
            if (_h.mo && (sd.id === "z11" || sd.id === "z21" || _h.mo.blocked)) {
              const _isX = (sd.id === "z21");
              const _mv = _isX ? _h.mo.xiangBefore : _h.mo.jingBefore;
              bits.push('<span style="color:' + (_h.mo.blocked ? '#e26d5c' : '#7cc4ff') + '">' + (_isX ? '相对动能' : '静质量能') + _mv + '/100 ' + (_h.mo.blocked ? '✗未满' : '✓') + '</span>');
            }
            if (_h.aimMain) {
              bits.push('<span style="color:#f0a35e">轨迹' + _h.aimMain.trail + '→' + _h.aimMain.n + '段' + (_h.aimMain.star ? '★' : '') + (_h.aimMain.free ? ' 免耗' : '') + '</span>');
            }
            if (!bits.length) return "";
            return `<div style="font-size:9px;color:var(--gold);white-space:nowrap;margin-top:2px">🎯 ${bits.join(" ")}</div>`;
          })()}
      </td>
      <td style="white-space:nowrap">
        <button class="del" style="color:var(--green,#5cc98d)" onclick="addRow(${idx})" title="在这一行【之后】插入一个新技能">⤵</button>
        <button class="del" onclick="moveRow(${idx},-1)" title="上移">↑</button>
        <button class="del" onclick="moveRow(${idx},1)" title="下移">↓</button>
        <button class="del" style="color:var(--gold)" onclick="openAxisSkillEditor(${idx})" title="点击查看/修改该技能在源 js 里的全部字段（按 name 匹配）">✎</button>
        <button class="del" onclick="removeRow(${idx})" title="删除这一行">✕</button>
      </td>
    </tr>`;
      }).join("");
    }
    let AXIS_DRAG = -1;
    function axisDragStart(i) { AXIS_DRAG = i; }
    function axisDrop(i) {
      if (AXIS_DRAG < 0 || AXIS_DRAG === i) { AXIS_DRAG = -1; return; }
      const row = axisState.splice(AXIS_DRAG, 1)[0];
      axisState.splice(i, 0, row);
      AXIS_DRAG = -1;
      renderAxisTable(); recalc();
    }
    function axisDragEnd() { AXIS_DRAG = -1; }
    function addRow(afterIdx) {
      // afterIdx 为空 -> 追加到末尾；否则插到该行之后
      const at = (afterIdx === undefined || afterIdx === null) ? axisState.length - 1 : afterIdx;
      const prev = (at >= 0 && at < axisState.length) ? axisState[at] : null;
      const row = {
        t: prev ? +(prev.t + 0.5).toFixed(2) : 0,
        chr: prev ? prev.chr : "zan",
        skill: prev ? prev.skill : "a1",
        mult: null, times: 1, res: 0, pre: 0, flag: false, note: ""
      };
      if (afterIdx === undefined || afterIdx === null) axisState.push(row);
      else axisState.splice(afterIdx + 1, 0, row);
      renderAxisTable(); recalc();
    }
    // 按时间排序（稳定排序，同时不变）
    function sortAxisByTime() {
      axisState = axisState.map((r, i) => ({ r, i })).sort((a, b) => (a.r.t - b.r.t) || (a.i - b.i)).map(x => x.r);
      renderAxisTable(); recalc();
    }
    // 上移 / 下移
    // 整段循环复制：把 [a,b] 行（1-based）复制 n-1 份，每份整体后移 (段落时长 + gap)
    function loopCopyAxis(a, b, n, gap) {
      if (!axisState.length) { alert("轴是空的"); return 0; }
      a = Math.max(1, Math.min(axisState.length, a || 1));
      b = Math.max(a, Math.min(axisState.length, b || axisState.length));
      n = Math.max(2, Math.min(50, n || 2));
      gap = Math.max(0, gap || 0);
      const seg = axisState.slice(a - 1, b).map(r => Object.assign({}, r));
      const tMin = Math.min.apply(null, seg.map(r => r.t));
      const tMax = Math.max.apply(null, seg.map(r => r.t));
      const span = (tMax - tMin) + gap;
      let added = 0;
      for (let k = 1; k < n; k++) {
        for (const r of seg) {
          axisState.push(Object.assign({}, r, { t: +(r.t + span * k).toFixed(2) }));
          added++;
        }
      }
      sortAxisByTime();
      recalc();
      return added;
    }
    function loopCopyFromUI() {
      const g = id => document.getElementById(id);
      const a = parseInt((g("loopFrom") || {}).value) || 1;
      const b = parseInt((g("loopTo") || {}).value) || axisState.length;
      const n = parseInt((g("loopTimes") || {}).value) || 2;
      const gap = parseFloat((g("loopGap") || {}).value) || 0;
      if (n < 2) { alert("重复次数至少填 2"); return; }
      const added = loopCopyAxis(a, b, n, gap);
      if (added) alert("已复制 " + (n - 1) + " 份，共新增 " + added + " 行（轴现在 " + axisState.length + " 步）");
    }
    function moveRow(i, dir) {
      const j = i + dir;
      if (j < 0 || j >= axisState.length) return;
      const tmp = axisState[i];
      axisState[i] = axisState[j];
      axisState[j] = tmp;
      renderAxisTable(); recalc();
    }
    function removeRow(i) {
      axisState.splice(i, 1); renderAxisTable(); recalc();
    }
    function clearAxis() { axisState = []; renderAxisTable(); recalc(); }
    function loadDefaultAxis() { applyPlan(CUR_PLAN); }
    // 只重建「输出轴」，保留当前 TEAM（供配队切换时使用）
    function loadAxisKeepTeam() {
      // ① 若存在与当前配队完全匹配的方案，直接载入它
      const keys = teamKeys().filter(Boolean);
      const hit = PLANS.find(p => {
        const t = [p.team.main, p.team.sub1, p.team.sub2].filter(Boolean);
        return t.length === keys.length && t.every((k, i) => k === keys[i]);
      });
      if (hit) { applyPlan(hit.id); return; }
      // ② 否则生成通用默认轴：每个角色挑代表性技能（按类型优先）
      axisState = buildDefaultAxisForTeam(keys);
      renderTeamBar(); renderAxisTable(); recalc();
    }

    // 通用默认轴：主C 取 5 个技能（普攻/重击/技能/解放/变奏），副C 各取 3 个
    function buildDefaultAxisForTeam(keys) {
      const PICK = ["共鸣解放", "共鸣技能", "重击", "普攻", "变奏", "协奏", "声骸"];
      const ax = [];
      let t = 0;
      keys.forEach((k, i) => {
        const list = (SKILLS[k] || []).filter(x => x.mult > 0);
        if (!list.length) return;
        const want = i === 0 ? 5 : 3;
        // 按 PICK 的类型优先级选，不足则顺序补
        const chosen = [];
        for (const ty of PICK) {
          if (chosen.length >= want) break;
          const c = list.find(x => x.type === ty && chosen.indexOf(x) < 0);
          if (c) chosen.push(c);
        }
        const rest = list.filter(x => chosen.indexOf(x) < 0);
        while (chosen.length < want && rest.length) chosen.push(rest.shift());
        chosen.sort((a, b) => list.indexOf(a) - list.indexOf(b));
        chosen.forEach(x => { ax.push({ t: Number(t.toFixed(2)), chr: k, skill: x.id, mult: null, note: "" }); t += (i === 0 ? 0.8 : 0.5); });
      });
      return ax;
    }

    // ---- KPI ----
    // ---- 声骸配置面板 ----
    let echoCur = "zan";
    // ============================================================
    //  【效应】体系（Resonance Effect）——声骸套装/武器的核心触发条件
    // ------------------------------------------------------------
    //  鸣潮有 6 种"效应"，由角色技能为敌人添加，是大量套装/武器的触发开关：
    //    【虚湮效应】湮灭  【电磁效应】导电  【聚爆效应】热熔
    //    【霜渐效应】冷凝  【风蚀效应】气动  【光噪效应】衍射
    //  另有【震谐·偏移】【集谐·偏移】等"偏移"类标记，同属触发源。
    //
    //  触发模型：
    //    ① 角色技能「为敌人添加【XX效应】」 → CHARS[chr].effects / SKILLS[].eff
    //    ② 套装 2/5 件套 / 武器「添加【XX效应】时…」 → BUFFS[].onEffect
    //    ③ 生效范围分「自身」与「队伍」
    //
    //  登记规则：新角色接入时在 CHARS 里补 effects:[...]；新套装/武器写 onEffect。
    // ============================================================
    const EFFECTS = window.DATA_EFFECTS;   // 只读源文件

    // ============================================================
    //  异常效应机制表（依据 2.8 版官方/社区核实）
    //   kind: dot=周期伤害 | burst=叠满引爆 | debuff=纯减益
    //   interval: 结算间隔(s) | tickDelta: 每次结算层数变化 | halveOnTick: 结算后层数减半
    //   maxStacks: 上限 | dur: 持续时间(s) | decay: 超时衰减
    // ============================================================
    const EFFECT_MECH = window.DATA_EFFECT_MECH || {
      "光噪效应": { kind: "dot", elem: "衍射", interval: 3, tickDelta: -1, maxStacks: 10, dur: 3, base: 1.0, upExtra: 3, elemCoef: 1.0 },
      "风蚀效应": { kind: "dot", elem: "气动", interval: 3, tickDelta: 0, maxStacks: 3, dur: 15, base: 1.0, upExtra: 3, elemCoef: 1.5 },
      "聚爆效应": { kind: "burst", elem: "热熔", maxStacks: 10, dur: 15, decay: 1, base: 1.0, upExtra: 3, elemCoef: 1.0 },
      "虚湮效应": { kind: "debuff", elem: "湮灭", maxStacks: 3, dur: 25, defPerStack: 0.02, base: 1.0, upExtra: 3 },
      "霜渐效应": { kind: "debuff", elem: "冷凝", maxStacks: 10, dur: 15, clearsOnMax: true, base: 1.0, upExtra: 3 },   // 满层冰冻并清零
      "电磁效应": { kind: "dot", elem: "导电", interval: 3, halveOnTick: true, maxStacks: 10, dur: 15, base: 1.0, upExtra: 3, elemCoef: 1.0 },
    };
    // 异常效应层数上限
    //   teamHasQianxiao：千咲在队 -> 全体效应 +upExtra
    //   extraMap：{效应名: 额外层数}（来自 zone:"effCap" 的 buff，如秧秧·玄翎/卡提希娅）
    function effectMaxStacks(name, teamHasQianxiao, extraMap) {
      const m = EFFECT_MECH[name]; if (!m) return 99;
      let v = (m.maxStacks || 99) + (teamHasQianxiao && m.upExtra ? m.upExtra : 0);
      if (extraMap && extraMap[name]) v += extraMap[name];
      return v;
    }
    // 从生效 buff 里收集「效应层数上限提升」
    function effCapOf(activeBuffs) {
      const out = {};
      for (const b of (activeBuffs || [])) {
        if (b.zone === "effCap" && b.effect) out[b.effect] = (out[b.effect] || 0) + (b.value || 0);
      }
      return out;
    }

    // ============================================================
    //  目标状态表（异常效应层数 + 剩余时间）
    //    targetState = { "光噪效应": { stacks:3, until:12.5 }, ... }
    // ============================================================
    // 叠加（命中时调用）。返回 {full:bool} —— full=true 表示叠满触发了引爆/清零
    function stackAdd(state, name, n, now, hasQianxiao, extraMap) {
      if (!name) return {};
      const m = EFFECT_MECH[name] || {};
      const cur = state[name] || { stacks: 0, until: now };
      const cap = effectMaxStacks(name, hasQianxiao, extraMap);
      const wasZero = !cur.stacks;
      cur.stacks = Math.min(cap, cur.stacks + (n || 1));
      cur.until = now + (m.dur || 15);           // 持续时间重置（结算计时不重置）
      if (wasZero && m.interval) cur.nextTick = now + m.interval;   // 首次挂上：n 秒后开始结算
      state[name] = cur;
      let full = false;
      if (cur.stacks >= cap) {
        if (m.kind === "burst" || m.clearsOnMax) {  // 聚爆引爆 / 霜渐冰冻：满层清零
          full = true; cur.stacks = 0; cur.until = now;
        }
      }
      return { full, cap };
    }
    // 按时间推进做衰减/超时清零（DOT 的层数变化由 dotTicks 在结算时处理）
    function stateTick(state, dt, now, hasQianxiao) {
      for (const name in state) {
        const m = EFFECT_MECH[name] || {};
        if (m.decay && dt >= m.dur) {                // 长时间不叠则衰减
          state[name].stacks = Math.max(0, state[name].stacks - 1);
        }
        if (state[name].until && now > state[name].until) { state[name].stacks = 0; }  // 超时清零
      }
    }
    // DOT 结算：从 state[name].nextTick 起，每到点结算一次；返回 [{stacks, times}]
    function dotTicks(state, name, now) {
      const m = EFFECT_MECH[name] || {};
      const st = state[name];
      if (!st || !st.stacks || m.kind !== "dot" || !m.interval) return [];
      if (st.nextTick == null) st.nextTick = (st.firstTick != null ? st.firstTick : now) + m.interval;
      const out = [];
      let guard = 0;
      while (st.nextTick <= now && guard++ < 200) {
        out.push(st.stacks);                       // 该次结算用的层数（结算前的值）
        if (m.tickDelta) st.stacks = Math.max(0, st.stacks + m.tickDelta);
        if (m.halveOnTick) st.stacks = Math.floor(st.stacks / 2);
        st.nextTick += m.interval;
        if (!st.stacks) break;
      }
      return out;
    }
    // 读层数（供响应类 buff 用）
    function stateStacks(state, name) { return (state[name] && state[name].stacks) || 0; }

    // ============================================================
    //  效应自身伤害（独立公式，不吃攻击/双爆/属性增伤）
    //    伤害 = 等级依存值 × 属性系数 × 层数倍率 × 效应加成 × 防御补正 × 抗性补正
    // ============================================================
    const EFF_LV_BASE = { 90: 1133.4 };            // 角色等级 -> 依存值（Lv90，按实测反推）
    function effLvBase(lv) {                        // 其他等级按近似线性外推
      if (EFF_LV_BASE[lv]) return EFF_LV_BASE[lv];
      return 1103.6 * (lv / 90);
    }
    // 层数倍率：光噪/电磁 每层+0.81；风蚀 每层+2.5；聚爆暂按 0.81 估
    function effectLayerMult(name, stacks) {
      if (stacks <= 0) return 0;
      // 风蚀：每层 +2.5（1,2.5,5.0,7.5…）；光噪/电磁/聚爆：每层 +0.81（1,1.81,2.62…）
      const per = (name === "风蚀效应") ? 2.5 : 0.81;
      return 1 + (stacks - 1) * per;
    }
    // ============================================================
    //  偏谐体系（震谐 / 集谐）：偏移 -> 处决 -> 干涉 -> 响应
    //    与「异常效应」是两套机制，独立字段
    // ============================================================
    const OFFSET_MECH = {
      "震谐·偏移": { toInterfere: "震谐·干涉", dur: 8, offsetDur: 25 },   // 干涉持续 / 偏移持续
      "集谐·偏移": { toInterfere: "集谐·干涉", dur: 30, offsetDur: 25 },
      "骇破·偏移": { toInterfere: "骇破·干涉", dur: 8, resp: true },   // 骇破体系（露西/丽贝卡）
    };
    // 骇破响应伤害：与震谐同构（固定值 × 响应技能倍率 × 防御 × 抗性 × 增幅）
    //   丽贝卡·熔触  Lv.10 倍率 2358.89%  -> 23.5889
    //   露西·数据崩解 倍率随共鸣回路等级，具体表未公开 -> 暂用占位 12.0（待补）
    const HARBOR_RESP_DEFAULT = { "露西": 12.0, "丽贝卡": 23.5889 };
    // 震谐响应伤害：固定值(同处决) × 响应角色技能倍率 × 防御区 × 抗性区 × (1 + 0.01×该角色增幅)
    function harmResponseDamage(mult, lv, enemyLv, elemRes, harmBoost) {
      const BASE = 10027;                                   // 4C 基础值（同处决）
      const defF = (lv + 100) / (lv + (enemyLv || 100) + 199);
      const resF = Math.max(0.1, 1 - (elemRes == null ? 0.10 : elemRes));
      return BASE * (mult || 0) * defF * resF * (1 + 0.01 * (harmBoost || 0));
    }

    // 收集「该效应的伤害加成/加深」总量（来自生效中的 buff）
    //   zone:"effect"     效应伤害加成
    //   zone:"effectdeep" 效应伤害加深
    //   zone:"gndeep"     旧字段=光噪加深
    function effBoostOf(buffs, effectName) {
      let add = 0, deep = 0;
      for (const b of (buffs || [])) {
        if (b.zone === "effect" && b.effect === effectName) add += b.value;
        if (b.zone === "effectdeep" && b.effect === effectName) deep += b.value;
        if (b.zone === "gndeep" && effectName === "光噪效应") deep += b.value;
        if (b.zone === "vuln" && b.type === effectName) add += b.value;   // 武器「目标受到X效应伤害提升」
      }
      return add + deep;
    }

    // 单跳/单次伤害
    function effectHitDamage(name, stacks, lv, enemyLv, elemRes, boost, defIgn) {
      const m = EFFECT_MECH[name] || {};
      if (!stacks) return 0;
      const lvB = effLvBase(lv || 90);
      const coef = m.elemCoef || 1.0;
      const mult = effectLayerMult(name, stacks);
      const defF = (lv + 100) / (lv + (enemyLv || 100) + 199);
      const resF = Math.max(0.1, 1 - (elemRes == null ? 0.10 : elemRes));
      return lvB * coef * mult * (1 + (boost || 0)) * defF * resF;
    }


    function canApplyEffect(chr, eff) {
      const c = CHARS[chr] || {};


      return (c.effects || []).indexOf(eff) >= 0;
    }

    // ============================================================
    //  技能【伤害类型】判定规则（鸣潮）
    // ------------------------------------------------------------
    //  优先级（高 → 低）：
    //    ① 特判表 TYPE_OVERRIDE    ← 游戏单项特判，永远以此为准
    //    ② 技能文案「视为XX伤害」
    //    ③ 小标题前缀（技能名首词）
    //    ④ 大标题（tab 名 / 技能分类）
    //
    //  7 类伤害类型：普攻 / 重击 / 共鸣技能 / 共鸣解放 / 变奏 / 延奏 / 声骸技能
    //
    //  通用归属：
    //    普攻、空中攻击、空中下落        → 普攻
    //    重击、空中重击                  → 重击（独立，不吃普攻加成）
    //    闪避反击                        → 普攻（特例见下）
    //
    //  ⚠ 游戏单项特判（发现即登记到 TYPE_OVERRIDE，覆盖上述通用规则）：
    //    · 忌炎      : 开大后普攻/重击/闪避反击 → 全部为「重击·破阵之枪」= 重击
    //    · 卡卡罗    : 共鸣解放中的重击、闪避反击「视为共鸣解放伤害」= 共鸣解放
    //    · 卡提希娅  : 多个组成部分标注「视为普攻伤害」= 普攻
    //    · 折枝      : 共鸣解放（墨鹤）兼具「普攻伤害 + 协同攻击伤害」；后台协同
    //    · 光主      : 闪避反击动作同重击 = 重击
    //    · 椿        : 共鸣技能·红椿盛绽 / 共鸣回路·一日花 / 黯蕊猎心 = 普攻
    //                  （椿专武提供普攻加成，实按普攻结算）
    //    · 赞妮      : 闪避反击动作同重击 = 重击
    //    · 千咲      : 待核对
    //
    //  维护方式：key 支持 "角色key:技能id"（精确）或 "角色key"（该角色全部技能）。
    // ============================================================
    //  技能伤害类型：**以数据文件为准**（data/角色-技能.js 的 type 字段）
    //  游戏单项特判（如椿·红椿盛绽=普攻）已直接写入数据文件，不再有代码级覆盖。
    // ============================================================



    // ============================================================
    // 下拉搜索：给 <select> 上方配一个过滤输入框
    // ============================================================
    function searchBoxFor(selId) {
      return `<input class="pick-search" placeholder="🔍 搜索…（在下方下拉中筛选）"
    oninput="filterPick(this,'${selId}')" onfocus="this.select()">`;
    }
    function filterPick(inp, selId) {
      const sel = document.getElementById(selId);
      if (!sel) return;
      const q = (inp.value || "").trim().toLowerCase();
      for (const o of sel.options) {
        const hit = !q || (o.text || "").toLowerCase().includes(q) || (o.value || "").toLowerCase().includes(q);
        o.hidden = !hit; o.disabled = !hit;
      }
      const first = Array.from(sel.options).find(o => !o.hidden);
      if (first) sel.value = first.value;
    }

    // ============================================================
    //  【武器面板】P5a —— 独立模块（母-子结构）
    //   母 = 武器名（下拉，含白值/副词条摘要）
    //   子 = 白值 / 副词条 / 1~5 阶谐振效果
    // ============================================================
    // 武器/声骸面板的「装配角色」切换（主C / 副C1 / 副C2）
    function setEchoChar(k) {
      if (!k) return;
      echoCur = k;
      renderWeaponPanel();
      if (typeof renderEchoPanel === "function") renderEchoPanel();
      if (typeof renderSetPanel === "function") renderSetPanel();
      recalc();
    }
    function renderWeaponPanel() {
      const el = document.getElementById("weaponPanel");
      if (!el) return;
      const chr = echoCur || TEAM.main;
      const cfg = ECHO_CONFIG[chr] || {};
      const wpBase = WEAPONS[chr] || {};
      const wp = wpOf(chr) || {};
      const wt = charWType(chr);
      const list = (typeof WEAPON_DB !== "undefined" && WEAPON_DB[wt]) || [];
      const SUBNAME = { crit: "暴击率", cdm: "暴击伤害", atkStat: "攻击力%", er: "共鸣效率", hp: "生命值", def: "防御力%" };
      const curWn = cfg.weaponName || wpBase.name || "";
      const rank = cfg.weapon || 1;

      // 母：武器名下拉
      const opts = list.map(x => `<option value="${x.n}" ${x.n === curWn ? "selected" : ""}>${x.n} · ${x.s}★ · 白值${x.w} · ${SUBNAME[x.k] || x.k}+${(x.v * 100).toFixed(1)}%</option>`).join("");
      // 子：阶数下拉
      const rankOpts = [1, 2, 3, 4, 5].map(n => `<option value="${n}" ${rank === n ? "selected" : ""}>谐振 ${n} 阶</option>`).join("");

      // 母-子：当前武器的白值/副词条
      const wv = (list.find(x => x.n === curWn)) || wpBase;
      const white = wv.w || wp.white || 0;
      const subTxt = wv.k ? `${SUBNAME[wv.k] || wv.k} +${(wv.v * 100).toFixed(1)}%` : (wpBase.tag ? wpBase.tag : "—");

      // 子：1~5 阶谐振效果（横向对比，标出当前阶）
      // 谐振表：优先用「当前选中武器」（wpOf 已解析）；无则回退手写专武
      const reso = (wp.reso && Object.keys(wp.reso).length) ? wp.reso : (wpBase.reso || {});
      const ZONE_N = {
        atk: "攻击", crit: "暴击", cdm: "爆伤", defIgnore: "穿防", deep: "加深",
        gndeep: "光噪加深", elemdeep: "属性加深", elem: "属性增伤", dmg: "全伤",
        vuln: "易伤", er: "共鸣效率", skillE: "技能类型",
        skill: "技能增伤", skilldeep: "技能加深", effect: "效应加成",
        effectdeep: "效应加深", res: "减抗", def: "防御", hp: "生命", fixAtk: "固定攻击",
        mult: "倍率", multAdd: "倍率(加算)", final: "最终伤害", harm: "谐度增幅"
      };
      const SCOPE_N = { self: "自身", team: "全队" };
      const fmtOne = (k, v) => {
        if (k === "eff") return "";                       // eff 单独渲染
        if (k === "skill") return Object.entries(v).map(([a, b]) => `${a}+${(b * 100).toFixed(1)}%`).join("、");
        if (k === "elem") return Object.entries(v).map(([a, b]) => `${a === "ALL" ? "全属性" : a}+${(b * 100).toFixed(1)}%`).join("、");
        if (k === "skillE") return `技能类型+${(Array.isArray(v) ? v[0] : v) * 100}%`;
        if (typeof v === "number") return `${ZONE_N[k] || k}+${(v * 100).toFixed(1)}%`;
        return k;
      };
      const fmtEff = (arr) => (arr || []).map(e => {
        const nm = ZONE_N[e.z] || e.z;
        const key = (e.k && e.k !== "ALL") ? e.k + " " : (e.k === "ALL" ? "全属性 " : "");
        const sc = e.team ? `[${SCOPE_N.team}]` : `[${SCOPE_N.self}]`;
        const tr = e.trig ? e.trig + "→" : "";
        const lay = (e.ly && e.ly > 1) ? "×" + e.ly + "层" : "";
        const dur = e.dur ? " " + e.dur + "s" : "";
        return `${sc}${tr}${key}${nm}+${(e.v * (e.ly || 1) * 100).toFixed(1)}%${lay}${dur}`;
      }).join("<br>");
      const fmt = o => {
        const base = Object.entries(o || {}).map(([k, v]) => fmtOne(k, v)).filter(Boolean).join("、");
        const effTxt = o && o.eff && o.eff.length ? fmtEff(o.eff) : "";
        if (base && effTxt) return base + "<br><span style=\"color:var(--txt3)\">" + effTxt + "</span>";
        return base || effTxt || "—";
      };
      const resoRows = [1, 2, 3, 4, 5].map(n => {
        const on = n === rank;
        return `<tr style="${on ? "background:rgba(232,163,61,.14)" : ""}">
      <td style="color:${on ? "var(--gold)" : "var(--txt3)"};vertical-align:top">${n}阶${on ? " ●" : ""}</td>
      <td colspan="3" style="line-height:1.6">${fmt(reso[n])}</td></tr>`;
      }).join("");

      const _slotBar = '<div class="team-bar" style="margin-bottom:8px">'
        + '<label style="font-size:12px;color:var(--muted)">装配角色：</label>'
        + [["主C", TEAM.main], ["副C1", TEAM.sub1], ["副C2", TEAM.sub2]].filter(function (p) { return !!p[1]; }).map(function (p) {
          var on = chrSame(chr, p[1]);
          return '<button class="btn" data-chr="' + p[1] + '" onclick="setEchoChar(this.getAttribute(&quot;data-chr&quot;))" style="'
            + (on ? 'border-color:var(--gold);color:var(--gold)' : '') + '">' + p[0] + ' ' + (((CHARS[p[1]] || {}).name) || p[1]) + '</button>';
        }).join("")
        + '</div>';
      el.innerHTML = `
    ${_slotBar}
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">
      <div class="echo-field" style="min-width:340px;flex:1">
        <label>武器 · 选择（母）</label>
        <select id="wpSelMain" onchange="ECHO_CONFIG['${chr}'].weaponName=this.value;renderWeaponPanel();renderEchoPanel();recalc()">${opts}</select>
        <button class="echo-add" style="margin-top:6px" onclick="editWeaponSource()" title="点击查看/修改该武器在 武器-数据.js 里的全部字段（按 name 匹配）">✎ 编辑源数据</button>
      </div>
      <div class="echo-field" style="min-width:150px">
        <label>谐振阶（子）</label>
        <select id="wpRankMain" onchange="ECHO_CONFIG['${chr}'].weapon=parseInt(this.value);renderWeaponPanel();renderEchoPanel();recalc()">${rankOpts}</select>
      </div>
    </div>
    <table class="m-table" style="margin-bottom:8px">
      <thead><tr><th style="width:110px">基础属性（子）</th><th>数值</th></tr></thead>
      <tbody>
        <tr><td>90级白值</td><td><b>${white}</b>（角色白值 + 该值 = ${whiteAtkOf(chr)}）</td></tr>
        <tr><td>副词条</td><td>${subTxt}</td></tr>
      </tbody>
    </table>
    <table class="m-table">
      <thead><tr><th style="width:70px">谐振阶</th><th colspan="3">效果（子）</th></tr></thead>
      <tbody>${resoRows}</tbody>
    </table>
    <div style="font-size:11px;color:var(--txt3);margin-top:6px">${wpBase.desc || ""}</div>`;
    }

    // ============================================================
    //  【声骸套装面板】P5b —— 独立模块（母-子）
    //   母 = 套装名（下拉）
    //   子 = 2件套效果 / 5件套效果 / 首位声骸（下拉 + 首位加成）
    // ============================================================
    function onSetChanged(v) {
      if (String(v).startsWith("ref:")) { alert("该套装仅作参考，暂未接入计算"); return; }
      ECHO_CONFIG[echoCur].set = v;
      renderSetPanel(); renderEchoPanel(); recalc();
    }
    function renderSetPanel() {
      const el = document.getElementById("setPanel");
      if (!el) return;
      const chr = echoCur || TEAM.main;
      const cfg = ECHO_CONFIG[chr] || {};
      const set = ECHOES.find(x => x.id === cfg.set) || {};

      // 母：套装下拉（内置可计算套装 + 全量参考）
      const inner = ECHOES.map(x => `<option value="${x.id}" ${x.id === cfg.set ? "selected" : ""}>${x.name} · ${x.p2 || ""}${x.p5 ? " / " + x.p5.slice(0, 18) + "…" : ""}</option>`).join("");
      const ref = (typeof SET_DB !== "undefined" ? SET_DB : [])
        .filter(x => !ECHOES.some(e => e.name === x.name))
        .map(x => `<option value="ref:${x.name}">${x.name}（仅参考）</option>`).join("");

      // 子：首位声骸
      const firstCur = first4cOf(chr);
      const firstList = first4cList(chr);
      const firstOpts = firstList.map(x => `<option value="${x.name}" ${firstCur && x.name === firstCur.name ? "selected" : ""}>[${ECHO_3C_DB.some(y => y.name === x.name) ? "3C" : "4C"}] ${x.name} · ${x.desc || "—"}</option>`).join("");
      const f = (firstCur && firstCur.first) || {};

      // 首位加成拆解（属性增伤 / 技能类型增伤）
      const fElem = (() => { const v = firstElemOf(f, (CHARS[chr] && CHARS[chr].elem) || curElem || ""); return v ? `${(v * 100).toFixed(1)}%` : "—"; })();
      const fSkill = f.skill ? Object.entries(f.skill).map(([k, v]) => `${k}+${(v * 100).toFixed(1)}%`).join("、") : "—";

      el.innerHTML = `
    <!-- 母 -->
    <div class="echo-field" style="min-width:340px;margin-bottom:10px">
      <label>声骸套装 · 选择（母）</label>
      <select id="setSelMain" onchange="onSetChanged(this.value)">${inner}</select>
      <button class="echo-add" style="margin-top:6px" onclick="editSetSource()" title="点击查看/修改该套装在 声骸-套装.js 里的全部字段（按 name 匹配）">✎ 编辑源数据</button>
    </div>
    <!-- 子 1/2：套装效果 -->
    <table class="m-table" style="margin-bottom:10px">
      <thead><tr><th style="width:90px">套装效果（子）</th><th>原文</th></tr></thead>
      <tbody>
        <tr><td><b>2 件套</b></td><td>${set.p2 || "—"}</td></tr>
        <tr><td><b>5 件套</b></td><td>${set.p5 || "—"}</td></tr>
      </tbody>
    </table>
    <!-- 子 3：首位声骸 -->
    <div class="echo-field" style="min-width:340px;margin-bottom:8px">
      <label>首位声骸（4C / 3C，仅提供首位加成）（子）</label>
      <select id="first4cSelMain" onchange="ECHO_CONFIG['${chr}'].first4c=this.value;renderSetPanel();recalc()">${firstOpts}</select>
      <button class="echo-add" style="margin-top:6px" onclick="editFirstEchoSource()" title="点击查看/修改该首位声骸在 声骸-首位.js 里的全部字段（按 name 匹配）">✎ 编辑源数据</button>
    </div>
    <table class="m-table">
      <thead><tr><th style="width:110px">首位加成（子）</th><th>数值</th></tr></thead>
      <tbody>
        <tr><td>属性增伤</td><td>${fElem}</td></tr>
        <tr><td>技能类型增伤</td><td>${fSkill}</td></tr>
        <tr><td>声骸技能倍率</td><td>${(firstCur && firstCur.q) ? (Array.isArray(firstCur.q) ? firstCur.q[0] : firstCur.q) + "%" : "—"}</td></tr>
      </tbody>
    </table>
    <div style="font-size:11px;color:var(--txt3);margin-top:6px">${(firstCur && firstCur.desc) || ""}</div>`;
    }

    function renderEchoPanel() {
      const wrap = document.getElementById("echoPanel");
      if (!wrap) return;
      // 只显示当前配队（主C/副C1/副C2）三个角色
      const roleOf = k => (k === TEAM.main ? "主C" : k === TEAM.sub1 ? "副C1" : k === TEAM.sub2 ? "副C2" : "其他");
      if (ECHO_CONFIG[echoCur] === undefined || teamKeys().indexOf(echoCur) < 0) echoCur = TEAM.main;
      const tabs = teamKeys().map(k => {
        const c = CHARS[k] ? CHARS[k].name : k;
        return `<span class="echo-tab ${k === echoCur ? "active" : ""}" onclick="echoCur='${k}';renderEchoPanel()">${roleOf(k)} · ${c}</span>`;
      }).join("");
      const cfg = ECHO_CONFIG[echoCur];
      // 套装下拉：内置 ECHOES（可参与计算）+ 全量 SET_DB（仅展示/参考）
      const setOpts = ECHOES.map(x => `<option value="${x.id}" ${x.id === cfg.set ? "selected" : ""}>${x.name}${x.id === "none" ? "" : " ★可计算"}</option>`).join("")
        + (typeof SET_DB !== "undefined"
          ? SET_DB.filter(x => !ECHOES.some(e => e.name === x.n))
            .map(x => `<option value="ref:${x.n}" ${("ref:" + x.n) === cfg.set ? "selected" : ""}>${x.n}（${x.elem}）参考</option>`).join("")
          : "");
      // ——— 声骸插槽（5 槽 · 星级决定主词条池与第二主条）———
      const slots = cfgSlots(cfg);
      const totStars = totalStars(cfg);
      const starBad = totStars > ECHO_STAR_MAX;
      // 预设模板下拉（当前角色的模板 + 通用"自定义"）
      const presets = ECHO_PRESETS.filter(t => t.forChr === echoCur || t.forChr === "all");
      const presetOpts = `<option value="">— 选择预设模板 —</option>` + presets.map(t => `<option value="${t.id}">${t.name}</option>`).join("") + `<option value="__custom">＋ 保存当前为自定义模板</option>`;
      const subOpts = ECHO_SUB.map(x => `<button class="sub-add" onclick="addEchoSubTo('${x.k}')">＋ ${x.k}</button>`).join("");
      const slotBlocks = slots.map((s, si) => {
        const star = s.star || 1;
        const sec = secondMainOf(star);
        const secTxt = sec.atk ? ("第二主条 攻+" + sec.atk) : ("第二主条 生命+" + sec.hp);
        const starOpts = STAR_OPTIONS.map(n => `<option value="${n}" ${n === star ? "selected" : ""}>${STAR_LABEL[n]}（${n}C）</option>`).join("");
        const mainOpts = (mainPoolOf(star) || []).map(x => `<option value="${x.k}" ${x.k === s.main ? "selected" : ""}>${x.k} · ${(x.v * 100).toFixed(0)}%</option>`).join("");
        const chips = (s.subs || []).map((sk, i) => {
          const kk = subKeyOf(sk);
          const isFlatAtk = (kk === "攻击固定");
          // 攻击固定只有 4 档；老配置（字符串）默认按第 2 档 = 50
          const tt = isFlatAtk
            ? ((typeof sk === "object" && sk && sk.t) ? sk.t : 2)
            : subTierOf(echoCur, sk);
          const val = subValue(kk, tt);
          const valTxt = (kk === "攻击固定" || kk === "生命固定") ? val : (val * 100).toFixed(1) + "%";
          const nTier = subTierCount(kk);
          const tierSel = `<select style="margin:0 2px;font-size:10px;padding:0 2px;background:#111827;border:1px solid #2a3344;color:var(--gold);border-radius:4px"
             onchange="setSubTier(${si},${i},this.value)">` +
            Array.from({ length: nTier }, (_, x) => x + 1)
              .map(n => `<option value="${n}" ${tt === n ? "selected" : ""}>${subTierLabel(kk, n)}</option>`).join("") + `</select>`;
          return `<span class="echo-sub-chip" title="${kk} = ${valTxt}（第${tt}档）">${kk} ${tierSel}<b style="color:var(--gold);font-weight:600">${valTxt}</b> <button onclick="removeEchoSub(${si},${i})">✕</button></span>`;
        }).join("");
        return `<div class="echo-sub-block">
      <div class="echo-sub-head" style="display:flex;justify-content:space-between;gap:6px">
        <span>槽 ${si + 1}</span><span style="color:var(--txt3)">${secTxt}</span>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <select onchange="setSlotStar(${si},this.value)" style="width:104px">${starOpts}</select>
        <select onchange="setSlotMain(${si},this.value)" style="flex:1;min-width:0">${mainOpts}</select>
      </div>
      <div class="echo-subs">${chips || '<span class="dim">（空）</span>'} <button class="echo-add" onclick="toggleSubMenu(${si})">＋ 添加</button></div>
      <div class="sub-menu" id="submenu_s${si}" style="display:none">${subOpts}</div>
    </div>`;
      }).join("");
      const set = ECHOES.find(x => x.id === cfg.set) || {};
      const wp = wpOf(echoCur) || {};
      const wpOpts = [1, 2, 3, 4, 5].map(n => `<option value="${n}" ${cfg.weapon === n ? "selected" : ""}>${n}阶</option>`).join("");
      // 同类型武器下拉（48 把 5★，白值/副词条来自武器档案）
      const _wt = charWType(echoCur);
      const _wlist = (typeof WEAPON_DB !== "undefined" && WEAPON_DB[_wt]) || [];
      const _SUBNAME = { crit: "暴击率", cdm: "暴击伤害", atkStat: "攻击力%", er: "共鸣效率", hp: "生命值" };
      const _curWn = cfg.weaponName || (WEAPONS[echoCur] && WEAPONS[echoCur].name) || "";
      const wpSelOpts = _wlist.map(x => `<option value="${x.n}" ${x.n === _curWn ? "selected" : ""}>${x.n} · ${x.s}★ · 白值${x.w} · ${_SUBNAME[x.k] || x.k}+${(x.v * 100).toFixed(1)}%</option>`).join("");
      const chainOpts = [0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${cfg.chain === n ? "selected" : ""}>${n === 0 ? "0(无)" : n + "链"}</option>`).join("");
      // 副词条档位下拉（8 档，含该档各词条数值）
      // 首位声骸下拉（按当前套装过滤；显示首位加成）
      const firstCur = first4cOf(echoCur);
      const firstList = first4cList(echoCur);
      const first4cOpts = firstList.map(x => `<option value="${x.name}" ${firstCur && x.name === firstCur.name ? "selected" : ""}>[${ECHO_3C_DB.some(y => y.name === x.name) ? "3C" : "4C"}] ${x.name} · ${x.desc || "—"}</option>`).join("");
      const tierOpts = SUB_TIERS.map((T, i) => {
        const n = i + 1;
        return `<option value="${n}" ${(cfg.subTier || SUB_DEFAULT_TIER) === n ? "selected" : ""}>${T.n}档 · 暴${(T.crit * 100).toFixed(1)}% / 爆${(T.cdm * 100).toFixed(1)}% / 攻${(T.atk * 100).toFixed(1)}% / 技能${(T.skill * 100).toFixed(1)}%</option>`;
      }).join("");
      // 面板加成摘要
      const curElem = (CHARS[echoCur] && CHARS[echoCur].elem) || "衍射";
      const ec = echoBonus(echoCur, curElem, "重击");
      const sum = `常驻加成：攻击%+${(ec.atkPct * 100).toFixed(1)} · ${curElem}增伤+${(ec.elem * 100).toFixed(1)} · 暴击+${(ec.crit * 100).toFixed(1)} · 爆伤+${(ec.cdm * 100).toFixed(1)} · 固定攻击+${ec.fixAtk} · 生命%+${((ec.lifePct || 0) * 100).toFixed(1)} · 固定生命+${(ec.flatLife || 0)}${cfg.subTier ? " · 副词条档位" + (SUB_TIERS[cfg.subTier - 1] || {}).n : ""}`;
      // 角色本体基础数值（白值 = 角色基础 + 武器白值）
      const base = CHARS[echoCur] || {};
      const wpw = (wpOf(echoCur) && wpOf(echoCur).white) || 0;
      const totalWhite = whiteAtkOf(echoCur);
      const wpStat = WEAPONS[echoCur] || {};
      const charBase = `
    <div class="char-panel">
      <div class="cp-item"><span class="cp-k">角色白值</span><span class="cp-v">${base.atk || 0}</span></div>
      <div class="cp-item"><span class="cp-k">+武器白值</span><span class="cp-v">${wpw}</span></div>
      <div class="cp-item"><span class="cp-k">=基础攻击</span><span class="cp-v gold">${totalWhite}</span></div>
      <div class="cp-item"><span class="cp-k">基础暴击</span><span class="cp-v">${(base.crit * 100).toFixed(1)}%</span></div>
      <div class="cp-item"><span class="cp-k">基础爆伤</span><span class="cp-v">${(base.cdm * 100).toFixed(0)}%</span></div>
      <div class="cp-item"><span class="cp-k">属性</span><span class="cp-v">${base.elem || "衍射"}</span></div>
      <div class="cp-item"><span class="cp-k">武器</span><span class="cp-v">${wpStat.name || "-"} (${wpStat.tag || ""})</span></div>
      <div class="cp-item"><span class="cp-k">定位</span><span class="cp-v">${base.role || ""}</span></div>
    </div>`;
      wrap.innerHTML = `
    <div class="echo-tabs">${tabs}</div>
    ${charBase}
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
      <label style="font-size:11px;color:var(--txt3)">预设模板</label>
      <select id="presetSel" onchange="applyPreset(this.value)">
        ${presetOpts}
      </select>
      <button class="echo-add" onclick="saveCurrentAsPreset()">保存当前为模板</button>
      <button class="echo-add" onclick="deleteSelectedPreset()">删除所选模板</button>
      <button class="echo-add" onclick="saveEchoToPlan()" title="把三名角色的声骸配置存入当前配队方案（切换方案时自动恢复）">💾 保存声骸到当前方案</button>
      <button class="echo-add" onclick="editSetSource()" title="点击查看/修改该套装在 声骸-套装.js 里的全部字段（按 name 匹配）">✎ 编辑源数据</button>
    </div>
    <div class="echo-grid">
      <div class="echo-field"><label>声骸套装</label>
        <select onchange="ECHO_CONFIG['${echoCur}'].set=this.value;renderEchoPanel();recalc()">${setOpts}</select></div>
      <div class="echo-field"><label>第二主条（每槽固定属性）</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="checkbox" ${cfg.fixedAtk ? "checked" : ""} onchange="ECHO_CONFIG['${echoCur}'].fixedAtk=this.checked;renderEchoPanel();recalc()">
          <span style="font-size:11px;color:var(--txt3)">4★+150攻 ｜ 3★+100攻 ｜ 1★+2280生命 → 当前 +${slotFixAtkSum(cfg)}攻 / +${slotFlatLifeSum(cfg)}生命</span>
        </div></div>
      <div class="echo-field echo-sub-wide"><label>声骸插槽（5 槽 · 总星数 <b style="color:${starBad ? "#e26d5c" : "#6ee7a8"}">${totStars}/${ECHO_STAR_MAX}</b> · 星级决定主词条池与第二主条）</label>
        <div class="echo-sub-grid">${slotBlocks}</div>
      </div>
    </div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;align-items:center">
      <!-- 武器已拆到独立的「武器」卡片（P5a） -->
      <div class="echo-field" style="min-width:110px"><label>共鸣链（伤害向）</label>
        <select onchange="ECHO_CONFIG['${echoCur}'].chain=parseInt(this.value);renderEchoPanel();recalc()">${chainOpts}</select></div>
      <div class="echo-field" style="min-width:230px"><label>声骸套装</label>
        ${searchBoxFor("setSel")}
        <select id="setSel" onchange="ECHO_CONFIG['${echoCur}'].set=this.value;renderEchoPanel();recalc()">${setOpts}</select></div>
      <div class="echo-field" style="min-width:230px"><label>首位声骸（4C · 提供首位加成）</label>
        ${searchBoxFor("first4cSel")}
        <select id="first4cSel" onchange="ECHO_CONFIG['${echoCur}'].first4c=this.value;renderEchoPanel();recalc()">${first4cOpts}</select></div>
      <div class="echo-field" style="min-width:150px"><label>首位加成</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="checkbox" ${cfg.echo4c ? "checked" : ""} onchange="ECHO_CONFIG['${echoCur}'].echo4c=this.checked;renderEchoPanel();recalc()">
          <span style="font-size:11px;color:var(--txt3)">启用（${(firstCur && firstCur.desc) || "—"}）</span>
        </div></div>
      <div style="font-size:10px;color:var(--txt3);flex:1;min-width:200px">${wp.desc || ""}</div>
    </div>
    <div class="echo-setinfo"><b>${set.name || ""}</b>：2件套 ${set.p2 || "-"} ｜ 5件套 ${set.p5 || "-"}</div>
    <div class="echo-sum">${sum}</div>
  `;
    }
    // 预设模板：应用 / 保存 / 删除
    function applyPreset(id) {
      if (!id) return;
      const t = ECHO_PRESETS.find(x => x.id === id);
      if (!t) return;
      const c = ECHO_CONFIG[echoCur];
      c.set = t.set;
      c.slots = JSON.parse(JSON.stringify(t.slots || defaultSlots()));
      c.fixedAtk = t.fixedAtk; c.weapon = t.weapon; c.echo4c = t.echo4c; c.chain = t.chain;
      renderEchoPanel(); recalc();
    }
    function saveCurrentAsPreset() {
      const c = ECHO_CONFIG[echoCur];
      const nm = prompt("模板名称：", `${CHARS[echoCur] ? CHARS[echoCur].name : echoCur} 自定义模板`);
      if (!nm) return;
      ECHO_PRESETS.push({
        id: "preset_" + Date.now(), name: nm, forChr: echoCur,
        set: c.set,
        slots: JSON.parse(JSON.stringify(cfgSlots(c))),
        fixedAtk: c.fixedAtk, weapon: c.weapon, echo4c: c.echo4c, chain: c.chain
      });
      renderEchoPanel();
    }
    function deleteSelectedPreset() {
      const sel = document.getElementById("presetSel");
      const id = sel ? sel.value : "";
      if (!id || id === "__custom") return;
      ECHO_PRESETS = ECHO_PRESETS.filter(x => x.id !== id);
      renderEchoPanel();
    }
    // 副词条：展开/收起该槽的添加菜单（参数是槽号）
    let _openSubMenu = null;
    function toggleSubMenu(si) {
      const id = "submenu_s" + si;
      const menu = document.getElementById(id);
      if (!menu) return;
      if (_openSubMenu !== null && _openSubMenu !== si) {
        const old = document.getElementById("submenu_s" + _openSubMenu);
        if (old) old.style.display = "none";
      }
      menu.style.display = (menu.style.display === "none") ? "inline-flex" : "none";
      _openSubMenu = (menu.style.display === "none") ? null : si;
    }
    // 点击词条即加入当前展开的槽
    function addEchoSubTo(subKey) {
      const si = _openSubMenu; // 当前展开的槽号
      if (si === null || si === undefined) return;
      const s = cfgSlots(ECHO_CONFIG[echoCur])[si];
      if (!s) return;
      s.subs = s.subs || [];
      if (s.subs.length >= 5) {                       // 游戏规则：一件声骸最多 5 条副词条
        alert("这条声骸已经有 5 条副词条了（游戏上限 5 条）");
        const m0 = document.getElementById("submenu_s" + si); if (m0) m0.style.display = "none";
        _openSubMenu = null;
        return;
      }
      s.subs.push(subKey);
      // 关闭菜单
      const menu = document.getElementById("submenu_s" + si);
      if (menu) menu.style.display = "none";
      _openSubMenu = null;
      renderEchoPanel(); recalc();
    }
    function renderKPI(res, ag) {
      const kpi = document.getElementById("kpiArea");
      const total = res.cum;
      const dps = total / res.duration;
      const nHits = res.hits.filter(h => h.dmg > 0).length;
      const _main = TEAM.main || "zan";
      const zanDmg = res.hits.filter(h => h.chr === _main).reduce((a, h) => a + h.dmg, 0);
      const _mainName = (CHARS[_main] || {}).name || _main;
      kpi.innerHTML = `
    <div class="kpi gold"><div class="k-label">总伤害（期望）</div><div class="k-val">${total.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</div><div class="k-sub">含双爆期望</div></div>
    <div class="kpi cyan"><div class="k-label">平均 DPS</div><div class="k-val">${dps.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</div><div class="k-sub">总伤害 / 轴时长 ${res.duration.toFixed(1)}s</div></div>
    <div class="kpi green"><div class="k-label">有效伤害段数</div><div class="k-val">${nHits}</div><div class="k-sub">造成的伤害次数</div></div>
    <div class="kpi violet"><div class="k-label">主C伤害（${_mainName}）</div><div class="k-val">${zanDmg.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</div><div class="k-sub">占全队 ${ag.zanPct}%</div></div>`;
    }


    // ============================================================
    // 配装计算说明书 · 单次技能完整伤害计算器
    // 口径：严格对齐《赞菲守_珂折守_椿洛守伤害对比.xlsx》赞菲守（赞）第46行（全0链）
    // 配队：主C赞妮(此间永驻之光) + 副C菲比(和光回唱+轻云出月) + 副C守岸人(星序协响+隐世回光)
    // 完整乘区：攻击 → 倍率 → 增伤 → 加深 → 易伤 → 双爆 → 防御 → 抗性 = 期望伤害
    // ========================================
    let calcSid = "zzy";
    let calcStep = 1;   // 「五、分析技能」当前分析的是输出轴第几步（1-based）
    var CALC_CRIT = false;   // 分析技能界面独立的必暴击开关（var 避免 TDZ）
    let LAST_RES = null;   // 最近一次 runSimulation 结果（供"本轴回测"使用）
    // ========================================
    // 配装来源表 —— 从当前配置【实时推导】（声骸主/副词条 + 套装 + 首位 + 武器 + 天赋/队友buff）
    // 不再硬编码，改配置后本表随之变化，与实际计算口径一致
    // 每行字段：atk 攻击% / fix 固定攻 / add 增伤(属性·全伤·技能类型) / deep 加深 / crit / cdm / def 破防 / res 减抗 / elemDeep 属性加深
    // ========================================
    const CFG_COLS = [
      ["atk", "攻击%"], ["fix", "固定攻"], ["add", "增伤"], ["deep", "加深"],
      ["crit", "暴击"], ["cdm", "爆伤"], ["def", "破防"], ["res", "减抗"], ["elemDeep", "属性加深"]
    ];
    function buildCfgSrc(chr, elem) {
      const cfg = ECHO_CONFIG[chr] || {}, wp = (typeof wpOf === "function" ? wpOf(chr) : WEAPONS[chr]) || {};
      const wRank = cfg.weapon || 1;
      const reso = (wp.reso && (wp.reso[wRank] || wp.reso[1])) || {};
      const set = ECHOES.find(x => x.id === cfg.set) || {};
      const tier = cfg.subTier || SUB_DEFAULT_TIER;
      const T = SUB_TIERS[tier - 1] || SUB_TIERS[SUB_DEFAULT_TIER - 1];
      const R = [];

      // ①~③ 声骸插槽主词条（按星级分组；第二主条固定攻/生命按星级逐槽累加）
      const groups = { 1: [], 3: [], 4: [] };
      for (const s of cfgSlots(cfg)) { (groups[s.star] || groups[1]).push(s); }
      for (const star of [1, 3, 4]) {
        const list = groups[star]; if (!list.length) continue;
        const row = { n: `声骸 ${star}★槽 · 主词条×${list.length}`, add: {}, fixed: true, d: [] };
        const sec = secondMainOf(star);
        for (const s of list) {
          const m = mainStatOf(star, s.main);
          if (!m) { row.d.push("（空）"); continue; }
          if (m.k === "攻击%") { row.atk = (row.atk || 0) + m.v; row.d.push("攻击%" + (m.v * 100).toFixed(0) + "%"); }
          else if (m.k === "生命%") { row.d.push("生命%" + (m.v * 100).toFixed(0) + "%"); }
          else if (m.k === "暴击率") { row.crit = (row.crit || 0) + m.v; row.d.push("暴击率" + (m.v * 100).toFixed(0) + "%"); }
          else if (m.k === "暴击伤害") { row.cdm = (row.cdm || 0) + m.v; row.d.push("爆伤" + (m.v * 100).toFixed(0) + "%"); }
          else if (m.elem) {
            if (m.elem === elem) { row.add[elem] = (row.add[elem] || 0) + m.v; row.d.push(m.k + (m.v * 100).toFixed(0) + "%"); }
            else { row.d.push(m.k + "(属性不符→不计)"); }
          }
        }
        if (sec.atk) { row.fix = sec.atk * list.length; row.d.push("第二主条 固定攻+" + (sec.atk * list.length)); }
        if (sec.hp) { row.d.push("第二主条 固定生命+" + (sec.hp * list.length)); }
        row.d = row.d.join(" + ") || "—";
        R.push(row);
      }

      // ④ 声骸副词条（5 槽逐条统计 × 各自档位数值）
      const subSum = {};
      for (const s of cfgSlots(cfg)) for (const sk of (s.subs || [])) {
        const kk = subKeyOf(sk); if (!kk) continue;
        const t = subTierOf(chr, sk);
        const v = subValue(kk, t) || 0;
        if (!subSum[kk]) subSum[kk] = { n: 0, v: 0, mixed: false };
        subSum[kk].n += 1; subSum[kk].v += v;
        if (t !== (cfg.subTier || SUB_DEFAULT_TIER)) subSum[kk].mixed = true;
      }
      const fmtSub = kk => {
        const o = subSum[kk]; if (!o) return "";
        const per = o.v / o.n;
        const k2 = (kk === "攻击固定" || kk === "生命固定") ? (kk + " " + per.toFixed(0)) : (kk + " " + (per * 100).toFixed(1) + "%");
        const mixedTxt = o.mixed ? ("（逐条总和 " + ((kk === "攻击固定" || kk === "生命固定") ? o.v.toFixed(0) : (o.v * 100).toFixed(1) + "%") + "）") : "";
        return `${k2}×${o.n}${mixedTxt}`;
      };
      const anyMixed = Object.keys(subSum).some(kk => subSum[kk].mixed);
      const sub = { n: `声骸 副词条（${anyMixed ? "逐条设档" : "统一 " + T.n + "档"}）`, add: {}, fixed: true, d: [] };
      if (subSum["攻击%"]) { sub.atk = subSum["攻击%"].v; sub.d.push(fmtSub("攻击%")); }
      if (subSum["攻击固定"]) { sub.fix = (sub.fix || 0) + subSum["攻击固定"].v; sub.d.push(fmtSub("攻击固定")); }
      if (subSum["暴击率"]) { sub.crit = subSum["暴击率"].v; sub.d.push(fmtSub("暴击率")); }
      if (subSum["暴击伤害"]) { sub.cdm = subSum["暴击伤害"].v; sub.d.push(fmtSub("暴击伤害")); }
      // 生命%/生命固定/防御%/共鸣效率：不影响攻击乘区，只列出来
      // （生命% 只对 scale=life 的技能生效；防御% 只对 scale=def 生效；共鸣效率不进伤害）
      for (const kk of ["生命%", "生命固定", "防御%", "共鸣效率"]) if (subSum[kk]) sub.d.push(fmtSub(kk));
      for (const t of ["普攻", "重击", "共鸣技能", "共鸣解放"]) if (subSum[t + "增伤"]) {
        sub.add[t] = (sub.add[t] || 0) + subSum[t + "增伤"].v;
        sub.d.push(fmtSub(t + "增伤"));
      }
      sub.d = sub.d.join(" / ") || "（未配置副词条）";
      R.push(sub);

      // ⑤ 声骸套装（2件套按属性；5件套为触发型，在下方 buff 行单独列出）
      const srow = { n: "声骸套装 · " + (set.name || "无"), add: {}, fixed: true, d: `2件套：${set.p2 || "-"}（穿戴即生效）` };
      if (set.p2 && elem && set.p2.includes(elem)) { srow.add[elem] = (srow.add[elem] || 0) + 0.10; }
      R.push(srow);

      // ⑥ 4C 首位声骸
      const e4 = first4cOf(chr);
      if (e4 && cfg.echo4c) {
        const r4 = { n: "4C 首位 · " + (e4.name || ""), add: {}, fixed: true, d: e4.desc || "" };
        { const _fe = firstElemOf(e4.first, elem); if (_fe) r4.add[elem] = (r4.add[elem] || 0) + _fe; }
        if (e4.first && e4.first.skill) for (const t in e4.first.skill) r4.add[t] = (r4.add[t] || 0) + e4.first.skill[t];
        R.push(r4);
      }

      // ⑦ 武器（白值计入总攻击，此处为攻击% / 副词条 / 谐振效果）
      const wrow = { n: `武器 · ${wp.name || "-"} ${wRank}阶`, add: {}, fixed: true, d: wp.desc || "" };
      if (wp.atkPct) wrow.atk = (wrow.atk || 0) + wp.atkPct;
      if (wp.crit) wrow.crit = (wrow.crit || 0) + wp.crit;
      if (wp.cdm) wrow.cdm = (wrow.cdm || 0) + wp.cdm;
      if (reso.atk) wrow.atk = (wrow.atk || 0) + reso.atk;
      if (reso.crit) wrow.crit = (wrow.crit || 0) + reso.crit;
      if (reso.cdm) wrow.cdm = (wrow.cdm || 0) + reso.cdm;
      if (reso.defIgnore) wrow.def = (wrow.def || 0) + reso.defIgnore;
      if (reso.gndeep) wrow.deep = (wrow.deep || 0) + reso.gndeep;
      if (reso.deep) wrow.deep = (wrow.deep || 0) + reso.deep;
      if (reso.skillE && reso.skillE[0]) wrow.add["普攻"] = (wrow.add["普攻"] || 0) + reso.skillE[0];
      if (reso.elem && reso.elem[elem]) wrow.add[elem] = (wrow.add[elem] || 0) + reso.elem[elem];
      if (reso.skill) for (const t in reso.skill) wrow.add[t] = (wrow.add[t] || 0) + reso.skill[t];
      R.push(wrow);

      // ⑧ 天赋/突破/链 + 队友：来自 BUFFS（战斗满buff口径，链数不满足的自动跳过）
      const slotOf = k => k === chr ? "" : (k === TEAM.sub1 ? "副C1" : k === TEAM.sub2 ? "副C2" : "队友") + "(" + (((CHARS[k] || {}).name || k).charAt(0)) + ") ";
      const inTeam = k => (k === TEAM.main || k === TEAM.sub1 || k === TEAM.sub2);
      for (const b of BUFFS) {
        if (!inTeam(b.chr)) continue;   // 只列当前配队成员的 buff
        if (b.chain) { const ccfg = ECHO_CONFIG[b.chr] || {}; if ((ccfg.chain || 0) < b.chain) continue; }
        if (b.fromSet) { const ccfg = ECHO_CONFIG[b.chr] || {}; if (ccfg.set !== b.fromSet) continue; }   // 套装效果跟随
        const isMain = (b.chr === chr);
        const row = { n: slotOf(b.chr) + b.name, add: {}, fixed: (b.dur >= 999), d: `${b.who || ""} ｜ ${b.zone} ｜ ${b.dur >= 999 ? "常驻（穿戴即生效）" : b.dur + "s（触发）"}` };
        switch (b.zone) {
          case "atk": row.atk = b.value; break;
          case "elem": row.add[elem] = (row.add[elem] || 0) + b.value; break;
          case "dmg": row.add["全伤"] = (row.add["全伤"] || 0) + b.value; break;
          case "deep": case "gndeep": row.deep = (row.deep || 0) + b.value; break;
          case "elemdeep": row.elemDeep = (row.elemDeep || 0) + b.value; break;
          case "crit": row.crit = b.value; break;
          case "cdm": row.cdm = b.value; break;
          case "res": row.res = b.value; break;
          case "def": row.def = b.value; break;
          case "skill": row.add[b.type || "技能"] = (row.add[b.type || "技能"] || 0) + b.value; break;
          default: break;
        }
        R.push(row);
      }
      return R;
    }

    // 折叠状态（跨重算保持）
    const FOLD = { src: false, zone: false, score: true, back: true, skill: true };
    function foldAttr(k) { return FOLD[k] ? "open" : ""; }
    function onFold(k, el) { FOLD[k] = !!el.open; }

    // 输出轴：一键切换双爆口径
    function toggleCritMode() {
      CRIT_MODE = (CRIT_MODE === "crit") ? "expect" : "crit";
      const sel = document.getElementById("critModeSel");
      if (sel) sel.value = CRIT_MODE;
      recalc();
    }
    // 分析技能界面：切换本界面「必暴击」（不影响总伤害）
    function toggleCalcCrit() { CALC_CRIT = !CALC_CRIT; buildCalcSheet(); }
    // 把分析界面口径写回输出轴（同步到总伤害）
    function syncCalcCritToTotal() {
      CRIT_MODE = CALC_CRIT ? "crit" : "expect";
      const sel = document.getElementById("critModeSel");
      if (sel) sel.value = CRIT_MODE;
      recalc();
      if (typeof renderAxisTable === "function") renderAxisTable();
    }
    function buildCalcSheet() {
      const wrap = document.getElementById("calcSheet"); if (!wrap) return;
      const chr = TEAM.main || "zan";
      const cfg = ECHO_CONFIG[chr] || {}, base = CHARS[chr] || {}, wp = wpOf(chr) || {};
      const chain = cfg.chain || 0, wRank = cfg.weapon || 1;
      const set = ECHOES.find(x => x.id === cfg.set) || { id: 'none', name: '（无套装）' };

      // ===== 1) 来源合计（由当前配置实时推导）=====
      const curElem0 = (CHARS[chr] && CHARS[chr].elem) || "衍射";
      const SRC = buildCfgSrc(chr, curElem0);
      const S = { atk: 0, fix: 0, add: {}, deep: 0, crit: 0, cdm: 0, def: 0, res: 0, elemDeep: 0 };
      for (const r of SRC) {
        for (const k of ["atk", "fix", "deep", "crit", "cdm", "def", "res", "elemDeep"]) S[k] += (r[k] || 0);
        if (r.add) for (const t in r.add) S.add[t] = (S.add[t] || 0) + r.add[t];
      }
      const S_attr = (S.add["属性"] || 0) + (S.add[(CHARS[chr] && CHARS[chr].elem) || "衍射"] || 0) + (S.add["全伤"] || 0);
      const skillTypes = ["普攻", "重击", "共鸣技能", "共鸣解放"];
      const mainType = skillTypes.reduce((a, t) => (S.add[t] || 0) > (S.add[a] || 0) ? t : a, "重击");
      const skillMain = S.add[mainType] || 0;

      const baseAtk = whiteAtkOf(chr);                        // 角色白值 + 当前武器白值
      const atkPct = S.atk + S.fix / baseAtk;                     // Excel J = SUM(攻击%) + SUM(固定攻)/白值
      const atk = baseAtk * (1 + atkPct);                         // Excel I = 白值 × J
      const critRate = 0.05 + S.crit;                           // Excel O = 基础5% + SUM(暴击)
      const critDmg = 1.50 + S.cdm;                             // Excel P = 基础150% + SUM(爆伤)
      const critExp = CALC_CRIT ? (1 + 1 * (critDmg - 1)) : (1 + critRate * (critDmg - 1));                 // Excel Q = 双爆期望
      const defF = (800 + 8 * 90) / (1592 * (1 - S.def) + 800 + 8 * 90);      // Excel R = 含武器破防的防御区
      const resF = Math.max(0.1, 1 - (0.10 + S.res));   // 与引擎一致：BUFFS.res 负值=减抗；Excel S46 = 1-10%+10% = 1.00
      const addElem = 1 + S_attr;                               // Excel K+1  （纯属性口径）
      const addMain = 1 + S_attr + skillMain;                     // Excel M    （属性+本命技能类型口径）
      const deepN = 1 + S.deep;                                 // Excel N    （效应/本命加深口径）
      const elemDeepU = 1 + S.elemDeep;                         // Excel U    （属性加深口径）
      const scoreEffect = atk * addMain * deepN * critExp * defF * resF;                // Excel H46
      const scoreOther = atk * addElem * critExp * defF * resF * elemDeepU;             // Excel G46

      // ===== 分析目标：输出轴的实际步骤（同技能在不同时刻吃的 buff 不同）=====
      const axisHits = (LAST_RES && LAST_RES.hits) ? LAST_RES.hits : [];
      if (calcStep > axisHits.length) calcStep = axisHits.length || 1;
      if (calcStep < 1) calcStep = 1;
      const stepHit = axisHits[calcStep - 1] || null;
      // 未选中任何轴步骤时，回退到"当前主C技能库首项"（满buff口径）
      const opts = (SKILLS[chr] || []).filter(x => x.mult > 0);
      if (!opts.find(x => x.id === calcSid)) calcSid = (opts[0] || { id: "a1" }).id;
      const sd = stepHit ? (skillDef(stepHit.chr, stepHit.sid) || opts.find(x => x.id === calcSid)) : opts.find(x => x.id === calcSid);
      const isEffect = !!sd.gn;
      // —— 分析技能 → 乘区联动：按当前技能的类型/属性取对应的加成 ——
      const skillAdd = S.add[sd.type] || 0;                 // 该技能类型能吃到的 B 类加成
      const isMain = isEffect || skillAdd > 0;              // 是否走"本命口径"（吃 B 类加成 + 本命加深）
      const dmgMultUse = isMain ? (1 + S_attr + skillAdd) : addElem;
      const deepMultUse = isMain ? deepN : elemDeepU;
      const _multUse = (stepHit && stepHit.mult) ? stepHit.mult : sd.mult;   // 尊重输出轴自定义倍率
      const dmgVal = atk * (_multUse / 100) * dmgMultUse * deepMultUse * critExp * defF * resF;
      const unitDmg = atk * dmgMultUse * deepMultUse * critExp * defF * resF;
      // 该步实际值（来自模拟器真实推演）
      // stepDmg 已弃用（改用本界面口径 dmgVal，以支持「必暴击」独立开关）
      const stepMult = stepHit ? stepHit.mult : null;
      const stepBuff = stepHit ? stepHit.buffs : [];
      const stepCode = stepHit ? (stepHit.code || stepHit.sid) : (sd.code || sd.id);
      const stepWho = stepHit ? ((CHARS[stepHit.chr] || {}).name || stepHit.chr) : ((CHARS[chr] || {}).name || chr);
      const stepIdxLbl = stepHit ? ("#" + stepHit.idx + " ") : "";

      const P = n => (n * 100).toFixed(1) + "%";
      const q = n => n.toFixed(3);
      const chainOpts = [0, 1, 2, 3, 4, 5, 6].map(c => `<option value="${c}" ${c === chain ? "selected" : ""}>${c}链</option>`).join("");
      const rankOpts = [1, 2, 3, 4, 5].map(c => `<option value="${c}" ${c === wRank ? "selected" : ""}>${c}阶</option>`).join("");
      const stepOpts = axisHits.length
        ? axisHits.map((h, i) => `<option value="${i + 1}" ${(i + 1) === calcStep ? "selected" : ""}>#${i + 1} · ${h.t.toFixed(1)}s · ${((CHARS[h.chr] || {}).name || h.chr).charAt(0)}[${h.code || h.sid}] ${h.name} · 倍率${h.mult}%</option>`).join("")
        : `<option value="1">（输出轴为空）</option>`;
      // 该技能生效的 B 类加成来源 / 加深来源（用于"五、分析技能"明细）
      const typeSrc = SRC.filter(r => r.add && r.add[sd.type]);
      const deepSrc = SRC.filter(r => r.deep);
      const attrSrc = SRC.filter(r => r.add && (r.add[sd.elem] || r.add["属性"]));

      // ===== 本轴回测：与 Excel 对应主C行对比 =====
      const hits = LAST_RES ? LAST_RES.hits : [];
      const sumChr = c => hits.filter(h => h.chr === c).reduce((a, h) => a + h.dmg, 0);
      const mainName = (CHARS[TEAM.main] || {}).name || TEAM.main;
      const mainDmg = sumChr(TEAM.main);
      const allDmg = LAST_RES ? LAST_RES.cum : 0;

      // ===== 3) 来源表渲染 =====
      const cellv = (k, v) => {
        if (k === "fix") return v ? `<td class="num">${v.toFixed(0)}</td>` : '<td class="num" style="opacity:.25">—</td>';
        if (k === "add") {
          const o = v || {}; const ks = Object.keys(o).filter(t => o[t]);
          if (!ks.length) return '<td class="num" style="opacity:.25">—</td>';
          return `<td class="num" style="line-height:1.5">${ks.map(t => `${t} ${P(o[t])}`).join("<br>")}</td>`;
        }
        return v ? `<td class="num">${P(v)}</td>` : '<td class="num" style="opacity:.25">—</td>';
      };
      const valOf = (r, k) => (r[k] == null ? 0 : r[k]);
      const mkRow = r => `<tr><td class="note" style="color:var(--txt2)">${r.n}</td>` + CFG_COLS.map(c => cellv(c[0], valOf(r, c[0]))).join("") + `<td class="note">${r.d || ""}</td></tr>`;
      const srcFixed = SRC.filter(r => r.fixed);
      const srcTrig = SRC.filter(r => !r.fixed);
      const groupRow = (title, list, cls) => `<tr><td colspan="${CFG_COLS.length + 2}" style="background:rgba(232,163,61,.07);color:var(--gold);font-weight:700;font-size:11px;padding:4px 8px">${title}（${list.length} 条）</td></tr>` + list.map(mkRow).join("");
      const srcRows = groupRow("① 固定加成 · 穿戴／装备即生效（常驻面板）", srcFixed) + groupRow("② 触发型加成 · 战斗内触发后生效（战斗满buff）", srcTrig);
      const sumRow = `<tr class="sum"><td>合&nbsp;计</td>` + CFG_COLS.map(c => cellv(c[0], valOf(S, c[0]))).join("") + `<td class="note">由左侧配置实时求和</td></tr>`;

      // ===== 4) 乘区汇总 =====
      const wrow = (name, factor, detail) => `<tr><td class="wn">${name}</td><td class="wf">${factor}</td><td class="ws">${detail}</td></tr>`;
      const zoneRows = `
      ${wrow("① 基础攻击区", atk.toFixed(2),
        `白值 <b>${baseAtk}</b>（角色438+武器588）×(1+攻击% <b>${P(atkPct)}</b>) ｜ 攻击% = 来源攻击% <b>${P(S.atk)}</b> + 固定攻${S.fix}/1026 <b>${P(S.fix / baseAtk)}</b>　→ Excel I46 = 2877.79`)}
      ${wrow("② 增伤区·纯属性", addElem.toFixed(3),
          `1 + 属性/全伤加成 <b>${P(S_attr)}</b>（见上方来源表逐行汇总）`)}
      ${wrow(`③ 增伤区·本命(+${mainType})`, addMain.toFixed(3),
            `1 + 属性 <b>${P(S_attr)}</b> + ${mainType}加成 <b>${P(skillMain)}</b>（B类按覆盖率加权）`)}
      ${wrow(isMain ? `④ 加深区·本命` : `④ 加深区·属性`, deepMultUse.toFixed(3),
              isMain
                ? `1 + 加深合计 <b>${P(S.deep)}</b>（见来源表"加深"列逐行汇总）　【当前技能：${sd.name}】`
                : `1 + 属性加深 <b>${P(S.elemDeep)}</b>（守岸人天赋）　【当前技能：${sd.name}，不吃效应加深】`)}
      ${wrow("⑤ 属性加深区", elemDeepU.toFixed(3),
                  `1 + 属性加深 <b>${P(S.elemDeep)}</b>（仅"其他伤"口径）`)}
      ${wrow("⑥ 暴击率", P(critRate),
                    `基础5% + 来源暴击 <b>${P(S.crit)}</b>（副词条40+套装20+天赋8+守岸人12.5）　→ Excel O46 = 85.5%`)}
      ${wrow("⑦ 爆伤", P(critDmg),
                      `基础150% + 来源爆伤 <b>${P(S.cdm)}</b>（4★主词条44+副词条80+焰光48.8+守岸人25）　→ Excel P46 = 347.8%`)}
      ${wrow("⑧ 双爆期望", critExp.toFixed(5),
                        `1 + 暴击 <b>${P(critRate)}</b> ×(爆伤 <b>${P(critDmg)}</b> − 1)　→ Excel Q46 = 3.11869`)}
      ${wrow("⑨ 防御区", defF.toFixed(6),
                          `(800+8×90) ÷ [1592×(1−破防 <b>${P(S.def)}</b>) + 800+8×90]　→ Excel R46 = 0.509274`)}
      ${wrow("⑩ 抗性区", resF.toFixed(2),
                            `1 − (基础抗性10% + 减抗 <b>${P(S.res)}</b>)（菲比告解减抗10%）　→ Excel S46 = 1.00`)}
      ${wrow("⑪ 易伤区", "1.000", `目标受到伤害提升（本配队无此来源；若有则与增伤/加深乘算）`)}
      ${wrow("⑫ 最终伤害区", ("1+" + ((ECHO_CONFIG[chr] || {}).jxLayers ? ((((ECHO_CONFIG[chr] || {}).harmBoost !== undefined ? (ECHO_CONFIG[chr] || {}).harmBoost : 10) * 0.0012 * (ECHO_CONFIG[chr] || {}).jxLayers)).toFixed(4) : "0.0000")).replace("1+0.0000", "1.0000"), `集谐干涉 = 谐度破坏增幅 × 0.12% × 层数（当前：增幅 ${(ECHO_CONFIG[chr] || {}).harmBoost !== undefined ? (ECHO_CONFIG[chr] || {}).harmBoost : 10} × 0.12% × ${(ECHO_CONFIG[chr] || {}).jxLayers || 0} 层）`)}
      ${wrow("⑬ 技能倍率区", `${(sd.mult / 100).toFixed(3)}`, `当前技能 <b>${sd.name}</b> 倍率 ${sd.mult}%；"倍率提升"类效果<b>不进增伤/加深区</b>，直接改倍率（见输出轴"倍率(%)"列可自定义）`)}`;

      const scoreRows = `
      ${wrow("本命伤得分 /100%倍率", scoreEffect.toFixed(2),
        `攻击 × 增伤${addMain.toFixed(2)}(${curElem0}+${mainType}) × 加深${deepN.toFixed(2)} × 双爆 <b>${critExp.toFixed(5)}</b> × 防御 × 抗性`)}
      ${wrow("其他伤得分 /100%倍率", scoreOther.toFixed(2),
          `攻击 × 增伤${addElem.toFixed(2)}(纯${curElem0}) × 双爆 × 防御 × 抗性 × ${curElem0}加深${elemDeepU.toFixed(2)}`)}
      ${wrow("当前技能单位伤害 /100%倍率", unitDmg.toFixed(2),
            `<b>${sd.name}</b>（${sd.type}${isEffect ? "·光噪" : ""}）适用：增伤 <b>${dmgMultUse.toFixed(3)}</b>（${isMain ? "含" + sd.type + "加成" + P(skillAdd) : "不含技能类型加成"}） × 加深 <b>${deepMultUse.toFixed(3)}</b>（${isMain ? "效应/本命加深" : "衍射加深"}）　→ 与下方"期望伤害"同口径`)}`;

      wrap.innerHTML = `
  <div class="cs-head">
    <div class="cs-row1">
      <span class="cs-title">${base.name || chr} · 主C
        <select class="cs-sel" onchange="ECHO_CONFIG['${chr}'].chain=parseInt(this.value);recalc()">${chainOpts}</select>
        + ${wp.name || "（无武器）"}
        <select class="cs-sel" onchange="ECHO_CONFIG['${chr}'].weapon=parseInt(this.value);recalc()">${rankOpts}</select>
        + ${set.name}</span>
      <span style="font-size:11px;color:var(--txt3)">配队：<b style="color:var(--gold)">${teamLabel()}</b></span>
    </div>
    <div class="cs-team">战斗满buff口径 ｜ 下方各区块均可折叠，数值全部由当前配置（角色/武器/套装/主副词条/队友）实时推导</div>
  </div>

  <details class="cs-fold" ${foldAttr("src")} ontoggle="onFold('src',this)">
    <summary>一、配装来源（每行一个来源，由当前配置实时推导）</summary>
    <div class="cs-fold-body">
      <div style="overflow-x:auto">
        <table class="cs-table">
          <thead><tr><th>来源</th>${CFG_COLS.map(c => `<th>${c[1]}</th>`).join("")}<th>说明</th></tr></thead>
          <tbody>${srcRows}${sumRow}</tbody>
        </table>
      </div>
    </div>
  </details>

  <details class="cs-fold" ${foldAttr("zone")} ontoggle="onFold('zone',this)">
    <summary>二、各乘区汇总（逐项对齐 Excel 第46行）</summary>
    <div class="cs-fold-body">
      <table class="cs-water">
        <colgroup><col style="width:16%"><col style="width:14%"><col style="width:70%"></colgroup>
        <tbody>${zoneRows}</tbody>
      </table>
    </div>
  </details>

  <details class="cs-fold" ${foldAttr("score")} ontoggle="onFold('score',this)">
    <summary>三、单位得分（每 100% 倍率可造成的实际伤害）</summary>
    <div class="cs-fold-body">
      <table class="cs-water">
        <colgroup><col style="width:16%"><col style="width:14%"><col style="width:70%"></colgroup>
        <tbody>${scoreRows}</tbody>
      </table>
    </div>
  </details>

  <details class="cs-fold" ${foldAttr("skill")} ontoggle="onFold('skill',this)">
    <summary>四、分析技能（选择输出轴步骤 → 该步生效的 buff 与各乘区得分）</summary>
    <div class="cs-fold-body">
      <div class="cs-row1" style="margin:6px 0 4px;align-items:center">
        <span class="cs-title">分析输出轴步骤
          <select class="cs-sel" style="max-width:520px" onchange="calcStep=parseInt(this.value);buildCalcSheet()">${stepOpts}</select></span>
        <span style="font-size:11px;color:var(--txt3)">${sd.type} / ${sd.elem}${sd.gn ? " · 光噪效应" : ""}${sd.tag ? " · " + sd.tag : ""}</span>
        <button class="btn" onclick="toggleCalcCrit()" title="只切换本界面显示口径，不影响总伤害"
          style="${CALC_CRIT ? "background:var(--gold);color:#1a1206;font-weight:700" : ""}">${CALC_CRIT ? "⚡ 必暴击：开" : "⚡ 必暴击：关"}</button>
        <button class="btn" onclick="syncCalcCritToTotal()" title="把本界面的双爆口径写回输出轴并重算">↧ 同步到总伤害</button>
        <span style="font-size:11px;color:var(--txt3)">（本界面口径独立于总伤害；总伤害当前为 <b>${CRIT_MODE === "crit" ? "全暴击" : "期望值"}</b>）</span>
      </div>
      <div style="font-size:11px;color:var(--txt3);margin:2px 0 6px">
        序号与左侧<b>输出轴</b>一一对应 —— 同一个技能在不同时刻吃的 buff 不同，本区块按<b>该步实际生效的 buff</b> 逐项列出。
      </div>
      <table class="cs-water">
        <colgroup><col style="width:22%"><col style="width:16%"><col style="width:62%"></colgroup>
        <tbody>
          ${wrow("该步实际伤害", dmgVal.toLocaleString('zh-CN', { maximumFractionDigits: 0 }),
        stepHit ? `${stepIdxLbl}${stepWho} [${stepCode}] ${sd.name} ｜ ${stepHit.t.toFixed(1)}s ｜ 实际倍率 <b>${stepMult}%</b>${stepMult !== sd.mult ? "（自定义，库默认 " + sd.mult + "%）" : ""} ｜ 生效 buff <b>${stepBuff.length}</b> 个` : "（输出轴为空，下列为满buff口径参考）")}
          ${wrow("① 技能倍率", (sd.mult / 100).toFixed(3), `${sd.name}（${stepCode}）＝ <b>${(stepHit ? stepMult : sd.mult)}%</b>`)}
          ${wrow("② 基础攻击", atk.toFixed(2), `白值 <b>${baseAtk}</b>（角色${base.atk || 0}+武器${wp.white || 0}）×(1+攻击% <b>${P(atkPct)}</b>) ＋ 固定攻 <b>${S.fix || 0}</b>`)}
          ${wrow("③ 增伤区", dmgMultUse.toFixed(3), `1 + 属性 <b>${P(S_attr)}</b>${(isMain && skillAdd) ? ` + ${sd.type}加成 <b>${P(skillAdd)}</b>` : ""}（${isMain ? "本命口径·吃B类加成" : "纯属性口径·不吃B类加成"}）`)}
          ${wrow("④ 加深区", deepMultUse.toFixed(3), isMain
          ? `1 + 加深合计 <b>${P(S.deep)}</b>（效应/本命加深，见下方来源）`
          : `1 + 属性加深 <b>${P(S.elemDeep)}</b>（不吃效应加深）`)}
          ${wrow("⑤ 双爆期望", critExp.toFixed(5), `暴击 <b>${P(critRate)}</b> × (爆伤 <b>${P(critDmg)}</b> − 1) + 1`)}
          ${wrow("⑥ 防御区", defF.toFixed(6), `(800+8×90) ÷ [1592×(1−破防 <b>${P(S.def)}</b>) + 800+8×90]`)}
          ${wrow("⑦ 抗性区", resF.toFixed(2), `1 − (基础抗性10% + 减抗 <b>${P(S.res)}</b>)`)}
          ${wrow("⑧ 易伤区", "1.000", "本配队无易伤效果")}
          ${wrow("加深来源（本命）", isMain ? P(S.deep) : "—",
            isMain ? (deepSrc.map(r => `<b>${r.n}</b> ${P(r.deep)}`).join(" ｜ ") || "—")
              : "（本技能不吃加深）")}
          ${wrow("属性加成来源", attrSrc.length ? P(S_attr) : "—",
                attrSrc.map(r => `<b>${r.n}</b> ${P(r.add[sd.elem] || r.add["属性"])}`).join(" ｜ ") || "—")}
          ${wrow("该步生效的 buff", stepBuff.length + " 个",
                  stepBuff.length ? stepBuff.map(x => `<b>${x}</b>`).join(" ｜ ") : "（无）")}
        </tbody>
      </table>
      <div class="cs-final">
        <span class="cf-label">${stepIdxLbl}${stepWho} [${stepCode}] ${sd.name} · 倍率 ${(stepHit ? stepMult : sd.mult)}% · 增伤${dmgMultUse.toFixed(3)}×加深${deepMultUse.toFixed(3)} · <b>该步实际造成伤害</b></span>
        <span class="cf-val">${dmgVal.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</span>
        <span class="cf-formula">= 攻击${atk.toFixed(2)} × 倍率${(_multUse / 100).toFixed(3)} × 增伤${dmgMultUse.toFixed(3)} × 加深${deepMultUse.toFixed(3)} × 双爆${critExp.toFixed(5)}${CALC_CRIT ? "（必暴击）" : "（期望值）"} × 防御${defF.toFixed(4)} × 抗性${resF.toFixed(2)}</span>
      </div>
    </div>
  </details>

  <div class="cs-note">口径说明：各来源、乘区、得分均按当前配置实时推导（见"一~四"）。
  说明：① "本命口径"= 吃该技能类型的 B 类加成 + 本命加深；"纯属性口径"= 只吃属性增伤与属性加深；② 副词条数值由"声骸配置 → 副词条档位"决定；③ 武器白值与谐振效果取自武器档案，切换武器即时生效；④ 配队方案（轴 + 三份声骸配置）可在"输出轴 → 配队方案"中保存/切换。</div>`;
    }
    // ---- 累计伤害曲线 ----
    let cumChart = null, typeChart = null, elemChart = null, chrChart = null;
    let CB_FILTER = { dmg: "all", buff: "all", group: "role", dmgMode: "sec", stackLine: true };   // P8b：时间轴过滤（只影响显示）；dmgMode: sec=按秒聚合 / hit=逐击；stackLine=曲线叠层数
    function toggleStackLine() {
      CB_FILTER.stackLine = !(CB_FILTER.stackLine !== false);
      const b = document.getElementById("btnStackLine");
      if (b) {
        b.textContent = "层数：" + (CB_FILTER.stackLine ? "开" : "关");
        b.style.borderColor = CB_FILTER.stackLine ? "#e8a33d" : "#3a4a63";
        b.style.background = CB_FILTER.stackLine ? "rgba(232,163,61,.18)" : "transparent";
        b.style.color = CB_FILTER.stackLine ? "#e8a33d" : "#9aa9bd";
      }
      if (typeof LAST_RES !== "undefined" && LAST_RES) renderCum(LAST_RES);
    }
    function cbFilter(k, v) { CB_FILTER[k] = v; if (typeof LAST_RES !== "undefined" && LAST_RES) renderCum(LAST_RES); }
    function renderBuffStrip(res, maxT) {
      // 下方：buff 覆盖率色带横轴（每行一条，起点=触发技能坐标点）
      const zoneColor = { atk: "#e8a33d", dmg: "#f4c26a", elem: "#e8a33d", skill: "#5ec8e6", deep: "#e26d5c", gndeep: "#c77dff", elemdeep: "#63c7a8", vuln: "#e26d5c", crit: "#63c7a8", cdm: "#63c7a8", res: "#9a7bff", def: "#8fa0b8", mult: "#b07bff" };
      const zoneLabel = { atk: "攻击", dmg: "全伤", elem: "属性增伤", skill: "技能增伤", deep: "加深", gndeep: "光噪加深", elemdeep: "衍射加深", vuln: "易伤", crit: "暴击", cdm: "爆伤", res: "抗性", def: "破防", mult: "倍率" };
      const _rowsAll = buffCoverage(res);
      const _roleChr = { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 };
      const rows = (CB_FILTER.buff === "all")
        ? _rowsAll
        : _rowsAll.filter(function (b) { var tgt = _roleChr[CB_FILTER.buff]; return tgt && chrSame(b.chr, tgt); });
      const wrap = document.getElementById("cumBuffStrip");
      if (!wrap) return;
      const totalT = Math.max(maxT, 1);
      const evByT = {};
      for (const ev of currentAxis()) { evByT[ev.t.toFixed(2)] = ev; }
      const charFull = { zan: "赞妮", fei: "菲比", shou: "守岸人" };
      const shortName = n => {
        const m = n.match(/^([^·]+)/);
        let head = m ? m[1] : n;
        head = head.replace(/\s+/g, "");
        return head.length > 8 ? head.slice(0, 8) + "…" : head;
      };
      // 伤害点带（P8 / P12）：
      //   默认「按秒聚合」——一秒一根柱，柱高=该秒总伤害，柱内按角色分段堆叠；悬停展开这一秒的逐击明细。
      //   切到「逐击」——一击一根（原来那套），便于对齐单帧；两套共用同一份 hits，过滤条件也共用。
      const _allHits = (res.hits || []);
      const _hits = (CB_FILTER.dmg === "all") ? _allHits
        : (CB_FILTER.dmg === "auto") ? _allHits.filter(function (h) { return !!h.auto; })
          : _allHits.filter(function (h) { return !h.auto; });
      const _teamCols = {}; const _pal = ["#e8a33d", "#5ec8e6", "#63c7a8"];
      teamKeys().forEach(function (k, i) { _teamCols[k] = _pal[i % _pal.length]; });
      const _teamColsCN = {}; teamKeys().forEach(function (k, i) { _teamColsCN[chrCN(k)] = _pal[i % _pal.length]; });
      const _colOf = function (h) { return _teamCols[h.chr] || _teamColsCN[chrCN(h.chr)] || "#9aa9bd"; };
      const _fullName = function (h) { return ((CHARS[h.chr] && CHARS[h.chr].name) || h.chr) + "·" + (h.name || h.sid); };
      const _secMode = (CB_FILTER.dmgMode !== "hit");
      let _hitHtml = "", _laneLabel = "";
      if (!_secMode) {
        const _maxD = _hits.reduce(function (m, h) { return Math.max(m, h.dmg || 0); }, 1);
        _hitHtml = _hits.map(function (h) {
          var left = ((h.t || 0) / totalT * 100).toFixed(2);
          var hgt = Math.round(10 + 22 * Math.sqrt((h.dmg || 0) / _maxD));
          var cn = (CHARS[h.chr] && CHARS[h.chr].name) || h.chr;
          var tip = "#" + h.idx + " " + (h.t || 0).toFixed(2) + "s " + cn + " · " + (h.name || h.sid) + " · " + Math.round(h.dmg) + (h.auto ? "（协同/后台）" : "") + " ｜ 生效 buff " + ((h.buffs || []).length) + " 条";
          return '<span class="cb-hit' + (h.auto ? " auto" : "") + '" data-t="' + (h.t || 0) + '" style="left:' + left + '%;height:' + hgt + 'px;background:' + _colOf(h) + '" title="' + tip + '"></span>';
        }).join("");
        _laneLabel = "伤害 " + _hits.length + " 击";
      } else {
        const _nSec = Math.max(1, Math.ceil(totalT));
        const _secs = [];
        for (var _s = 0; _s < _nSec; _s++) { _secs.push({ s: _s, dmg: 0, n: 0, byChr: {}, items: [] }); }
        _hits.forEach(function (h) {
          var i = Math.floor(h.t || 0); if (i < 0) i = 0; if (i >= _nSec) i = _nSec - 1;
          var b = _secs[i]; b.dmg += (h.dmg || 0); b.n++; b.items.push(h);
          b.byChr[h.chr] = (b.byChr[h.chr] || 0) + (h.dmg || 0);
        });
        const _maxSec = _secs.reduce(function (m, b) { return Math.max(m, b.dmg); }, 1);
        const _span = Math.max(totalT, 1);            // 柱宽按「真实秒」映射到时间轴，最后一秒可能不足 1s
        _hitHtml = _secs.filter(function (b) { return b.n > 0; }).map(function (b) {
          var totalH = Math.round(9 + 25 * Math.sqrt(b.dmg / (_maxSec || 1)));
          var acc = 0;
          var segs = Object.keys(b.byChr).sort(function (a, c) { return b.byChr[c] - b.byChr[a]; }).map(function (k) {
            var hh = totalH * (b.byChr[k] / (b.dmg || 1));
            var out = '<i class="cb-seg" style="bottom:' + acc.toFixed(2) + 'px;height:' + Math.max(1.2, hh).toFixed(2) + 'px;background:' + (_teamCols[k] || _teamColsCN[chrCN(k)] || "#9aa9bd") + '"></i>';
            acc += hh; return out;
          }).join("");
          var rows = b.items.slice().sort(function (x, y) { return (y.dmg || 0) - (x.dmg || 0); }).map(function (h) {
            return '<div class="p-r">#' + h.idx + ' ' + (h.t || 0).toFixed(2) + 's ' + _fullName(h) + (h.auto ? ' <span style="color:#7fd6c0">协同</span>' : '') + ' <span class="p-d">' + Math.round(h.dmg).toLocaleString() + '</span></div>';
          }).join("");
          var pop = '<div class="cb-pop" style="' + (b.s === 0 ? 'left:0;transform:none;' : (b.s === _nSec - 1 ? 'right:0;left:auto;transform:none;' : '')) + '">'
            + '<div class="p-h">' + b.s + '~' + (b.s + 1) + 's ｜ ' + b.n + ' 击 ｜ 合计 ' + Math.round(b.dmg).toLocaleString() + '</div>' + rows + '</div>';
          var _w = Math.min(1, _span - b.s) / _span * 100;
          return '<div class="cb-sec" data-sec="' + b.s + '" data-t="' + b.s + '" style="left:' + (b.s / _span * 100).toFixed(3) + '%;width:calc(' + _w.toFixed(3) + '% - 1px);height:' + totalH + 'px">' + segs + pop + '</div>';
        }).join("");
        _laneLabel = "伤害 " + _secs.filter(function (b) { return b.n > 0; }).length + " 秒";
      }
      const _dmgLane = '<div class="cb-row" style="height:44px;align-items:end"><span class="cb-name" style="color:#e8a33d;align-self:center">' + _laneLabel + '</span><div class="cb-track" style="height:40px">' + _hitHtml + '</div></div>';
      const _mkBtn = function (k, v, label) {
        var on = (CB_FILTER[k] === v);
        return '<button class="cb-f" onclick="cbFilter(&quot;' + k + '&quot;,&quot;' + v + '&quot;)" style="font-size:10px;padding:1px 7px;margin-right:4px;border-radius:3px;cursor:pointer;'
          + 'border:1px solid ' + (on ? '#e8a33d' : '#3a4a63') + ';background:' + (on ? 'rgba(232,163,61,.18)' : 'transparent')
          + ';color:' + (on ? '#e8a33d' : '#9aa9bd') + '">' + label + '</button>';
      };
      const _filters = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:2px 0 5px 70px;font-size:10px;color:#9aa9bd">'
        + '<span>伤害点</span>' + _mkBtn('dmg', 'all', '全部') + _mkBtn('dmg', 'direct', '直伤') + _mkBtn('dmg', 'auto', '协同')
        + _mkBtn('dmgMode', 'sec', '按秒') + _mkBtn('dmgMode', 'hit', '逐击')
        + '<span style="margin-left:10px">增益条</span>' + _mkBtn('group', 'role', '按角色') + _mkBtn('group', 'buff', '按增益') + '<span style="margin-left:4px"></span>' + _mkBtn('buff', 'all', '全部') + _mkBtn('buff', 'main', '主C') + _mkBtn('buff', 'sub1', '副C1') + _mkBtn('buff', 'sub2', '副C2')
        + '</div>';
      const _buffRowsHtml = rows.map(b => {
        const left = (b.start / totalT * 100).toFixed(1);
        const width = Math.max(0.5, (b.end - b.start) / totalT * 100).toFixed(1);
        const color = (b.chr === "*") ? "#9aa9bd" : (_teamColsCN[chrCN(b.chr)] || zoneColor[b.zone] || "#5ec8e6");
        const trig = evByT[b.start.toFixed(2)];
        const trigTxt = trig ? `${charFull[trig.chr] || trig.chr}·${skillDef(trig.chr, trig.skill).name}` : `${b.start.toFixed(1)}s`;
        const zone = zoneLabel[b.zone] || "";
        return `<div class="cb-row" data-start="${b.start}" data-end="${b.end}" title="${b.name} | 触发：${trigTxt} | 覆盖 ${b.start.toFixed(1)}s~${b.end.toFixed(1)}s">
      <span class="cb-name">${shortName(b.name)}</span>
      <div class="cb-track" style="margin-left:0">
        <span class="cb-dot" style="left:${left}%;background:${color}" title="触发技能：${trigTxt} · ${zone}"></span>
        <span class="cb-bar" data-s="${b.start}" data-e="${b.end}" style="left:${left}%;width:${width}%;background:${color}"></span>
      </div>
    </div>`;
      }).join("");
      // P8d：按号位分道（道内贪心打包，互不重叠的叠在同一层）
      const _laneDefs = [["main", "主C"], ["sub1", "副C1"], ["sub2", "副C2"], ["team", "队伍"]];
      const _laneDefs2 = (CB_FILTER.buff === "all") ? _laneDefs : _laneDefs.filter(function (d) { return d[0] === CB_FILTER.buff; });
      const _laneHtml = _laneDefs2.map(function (def) {
        var key = def[0], label = def[1];
        var tgt = _roleChr[key];
        var _known = [TEAM.main, TEAM.sub1, TEAM.sub2];
        var items = (key === "team")
          ? _rowsAll.filter(function (b) { return b.chr === "*" || !_known.some(function (k) { return k && chrSame(b.chr, k); }); })
          : _rowsAll.filter(function (b) { return b.chr !== "*" && tgt && chrSame(b.chr, tgt); });
        if (!items.length) return "";
        items = items.slice().sort(function (a, b) { return a.start - b.start; });
        var packEnds = [];
        items.forEach(function (b) {
          var placed = false;
          for (var i = 0; i < packEnds.length; i++) { if (packEnds[i] <= b.start + 1e-6) { packEnds[i] = b.end; b._row = i; placed = true; break; } }
          if (!placed) { b._row = packEnds.length; packEnds.push(b.end); }
        });
        var rowsN = Math.max(1, packEnds.length);
        var h = rowsN * 11 + 4;
        var bars = items.map(function (b) {
          var left = (b.start / totalT * 100).toFixed(2);
          var width = Math.max(0.4, (b.end - b.start) / totalT * 100).toFixed(2);
          var col = (b.chr === "*") ? "#9aa9bd" : (_teamColsCN[chrCN(b.chr)] || zoneColor[b.zone] || "#5ec8e6");
          var tip = b.name + " | " + b.start.toFixed(1) + "s ~ " + b.end.toFixed(1) + "s";
          return '<span class="cb-bar" data-s="' + b.start + '" data-e="' + b.end + '" style="left:' + left + '%;width:' + width + '%;top:' + (b._row * 11) + 'px;background:' + col + '" title="' + tip + '"></span>';
        }).join("");
        var nameCol = _teamColsCN[chrCN(tgt)] || "#9aa9bd";
        return '<div class="cb-row" style="height:' + h + 'px"><span class="cb-name" style="color:' + nameCol + '">' + label + ' ' + (((CHARS[tgt] || {}).name) || "") + '</span><div class="cb-track" style="height:' + h + 'px">' + bars + '</div></div>';
      }).join("");
      const html = _filters + _dmgLane + ((CB_FILTER.group === "role") ? _laneHtml : _buffRowsHtml);
      // 单条时间轴（刻度 + 标签）
      const step = Math.max(2, Math.ceil(totalT / 12));
      let ticks = "";
      for (let tt = 0; tt <= totalT + 0.001; tt += step) {
        const lx = (tt / totalT * 100).toFixed(1);
        ticks += `<span class="cb-axis-t" style="left:${lx}%">${tt}s</span>`;
      }
      const axis = `<div class="cb-strip-axis">${ticks}</div>`;

      wrap.innerHTML = html + axis + `<div style="font-size:10px;color:var(--txt3);margin-top:3px">● 圆点 = 该 buff 被触发的技能时间坐标（中心对齐）；色带从该点向右覆盖持续区间。横轴已与上方曲线的坐标轴<strong>像素对齐</strong>（0s 起点与曲线 0s 重合）。<br>▼ 伤害点默认<strong>按秒聚合</strong>：柱高=该秒总伤害，柱内按角色分段堆叠，<strong>悬停</strong>展开这一秒的逐击明细；要看单帧请切到「逐击」。</div>`;
      // P8c/P8d：鼠标移到伤害点上，高亮「此刻生效」的增益条，其余压暗
      wrap.onmouseover = function (e) {
        var el = e && e.target; if (!el || !el.getAttribute) return;
        var tv = el.getAttribute("data-t"); if (tv === null || tv === undefined) return;
        var tt = parseFloat(tv); if (isNaN(tt)) return;
        var bs = wrap.querySelectorAll ? wrap.querySelectorAll(".cb-bar") : [];
        for (var i = 0; i < bs.length; i++) {
          var b = bs[i];
          var s2 = parseFloat(b.getAttribute("data-s")), e2 = parseFloat(b.getAttribute("data-e"));
          if (isNaN(s2) || isNaN(e2)) continue;
          if (tt >= s2 && tt <= e2) { b.classList.add("cb-hl"); b.classList.remove("cb-dim"); }
          else { b.classList.remove("cb-hl"); b.classList.add("cb-dim"); }
        }
      };
      wrap.onmouseout = function (e) {
        var el = e && e.target; if (!el || !el.getAttribute) return;
        if (el.getAttribute("data-t") === null) return;
        var bs = wrap.querySelectorAll ? wrap.querySelectorAll(".cb-bar") : [];
        for (var i = 0; i < bs.length; i++) { bs[i].classList.remove("cb-hl"); bs[i].classList.remove("cb-dim"); }
      };
    }

    function renderCum(res) {
      const maxT = Math.max(res.cumSeries.length ? res.cumSeries[res.cumSeries.length - 1].t : 30, 1);
      renderBuffStrip(res, maxT);
      if (typeof echarts === "undefined") return; // CDN 未加载时仅显示色带横轴
      if (!cumChart) cumChart = echarts.init(document.getElementById("chartCum"));
      const pts = res.cumSeries.map(p => [p.t, Math.round(p.cum)]);
      // 层数叠加：焰光（赞妮资源）与烈阳余烬（敌人身上的转化层数），没有赞妮时自动为空
      const _series = [{
        type: "line", data: pts, smooth: false, symbol: "none", z: 3,
        lineStyle: { width: 3, color: "#e8a33d" },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: "rgba(232,163,61,.28)" }, { offset: 1, color: "rgba(232,163,61,0)" }]) }
      }];
      const _zfHit = res.hits.filter(h => h.zf);
      const _stackOn = (CB_FILTER.stackLine !== false) && _zfHit.length > 0;
      {
        const _zf = _zfHit;
        if (_stackOn) {
          _series.push({
            name: "焰光", type: "line", step: "end", yAxisIndex: 1, symbol: "none", z: 2,
            data: _zf.map(h => [h.t || 0, h.zf.yan]), lineStyle: { width: 1.6, color: "#ffd75e", opacity: .95 }
          });
          _series.push({
            name: "烈阳余烬", type: "line", step: "end", yAxisIndex: 1, symbol: "none", z: 2,
            data: _zf.map(h => [h.t || 0, h.zf.embers]), lineStyle: { width: 1.2, color: "#e26d5c", opacity: .9, type: "dashed" }
          });
        }
      }
      cumChart.setOption({
        backgroundColor: "transparent",
        tooltip: {
          trigger: "axis", confine: true,
          formatter: ps => {
            // 多序列后 ps[0] 可能是「焰光/烈阳余烬」，取没有 seriesName 的那条（累计曲线）
            const p = ps.find(x => !x.seriesName) || ps[0];
            if (!p) return "";
            // trigger:"axis" 时 p.value 是 [t, y] 数组，需取第二项（原写法 Math.round(数组) → NaN）
            const val = Array.isArray(p.value) ? p.value[1] : p.value;
            const t = Number(p.axisValue);
            // 取离光标最近的伤害事件（容差 0.4s），避免必须精确悬停在坐标点
            let h = null, bd = 1e9;
            for (const x of res.hits) { const d = Math.abs(x.t - t); if (d < bd) { bd = d; h = x; } }
            if (bd > 0.4) h = null;
            let skillLine = "";
            if (h) {
              const sc = h.code || h.sid;
              skillLine = `<br><span style="color:#6ee7a8">◆ #${h.idx} ${charPrefix(h.chr)}[${sc}]</span>` +
                ` <span style="color:#9aa9bd">${h.name} · 倍率 ${h.mult}% · ${h.type}/${h.elem}</span><span style="color:#ffd75e"> · 本次 <b>${Math.round(h.dmg).toLocaleString()}</b></span>`;
            }
            const stackLine = (h && h.zf)
              ? `<br><span style="color:#8a7a5a">焰光 <b style="color:#ffd75e">${h.zf.yan}</b> ｜ 烈阳余烬 <b style="color:#e26d5c">${h.zf.embers}</b> ｜ 累计转化 ${h.zf.conv} 层</span>`
              : "";
            return `${t.toFixed(1)}s　累计 <b>${Math.round(val).toLocaleString()}</b>${skillLine}${stackLine}`;
          }
        },
        grid: { left: 70, right: _stackOn ? 52 : 20, top: _stackOn ? 22 : 18, bottom: 34 },
        legend: _stackOn ? { show: true, top: 0, right: 56, itemWidth: 12, itemHeight: 8, textStyle: { color: "#9aa9bd", fontSize: 10 }, data: ["焰光", "烈阳余烬"] } : { show: false },
        xAxis: { type: "value", min: 0, max: maxT, axisLine: { lineStyle: { color: "#3a4a63" } }, axisLabel: { color: "#9aa9bd", formatter: v => v.toFixed(0) }, splitLine: { show: false }, name: "时间(s)" },
        yAxis: [
          { type: "value", name: "累计伤害", axisLabel: { color: "#9aa9bd", formatter: v => v >= 10000 ? (v / 10000).toFixed(1) + "w" : v }, splitLine: { lineStyle: { color: "#1c2636" } } },
          _stackOn
            ? { type: "value", name: "层", min: 0, max: 160, position: "right", axisLabel: { color: "#8a7a5a", fontSize: 10 }, splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: "#3a4a63" } } }
            : { type: "value", show: false }
        ],
        series: _series
      }, true);
    }

    function renderPies(ag) {
      if (typeof echarts === "undefined") return; // CDN 未加载时跳过饼图
      if (!typeChart) typeChart = echarts.init(document.getElementById("chartType"));
      if (!elemChart) elemChart = echarts.init(document.getElementById("chartElem"));
      if (!chrChart && document.getElementById("chartChr")) chrChart = echarts.init(document.getElementById("chartChr"));
      const typePalette = { "普攻": "#5ec8e6", "重击": "#e8a33d", "共鸣技能": "#63c7a8", "共鸣解放": "#e26d5c", "变奏": "#9a7bff", "协奏": "#f4c26a", "声骸": "#7fd6c0", "其他": "#9aa9bd" };
      const elemPalette = { "衍射": "#e8a33d", "热熔": "#e26d5c", "冷凝": "#5ec8e6", "导电": "#b07bff", "湮灭": "#9a7bff", "气动": "#63c7a8" };
      const mkPie = (obj, palette) => {
        const data = Object.entries(obj).filter(([, v]) => v > 0).map(([k, v]) => ({ name: k, value: Math.round(v) }));
        return {
          tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" }, legend: { bottom: 0, textStyle: { color: "#9aa9bd" }, type: "scroll" },
          color: data.map(d => palette[d.name] || "#9aa9bd"),
          series: [{
            type: "pie", radius: ["42%", "68%"], center: ["50%", "45%"], avoidLabelOverlap: true,
            label: { color: "#e6edf7", formatter: "{b}\n{d}%" },
            emphasis: { label: { fontSize: 14, fontWeight: "bold" } }, data
          }]
        };
      };
      const wireClick = (chart, obj, detail, title) => {
        chart.off("click");
        chart.on("click", p => {
          if (!p || !p.name) return;
          const items = Object.values(detail[p.name] || {});
          const total = items.reduce((s, x) => s + x.dmg, 0) || 1;
          const rows = items.sort((a, b) => b.dmg - a.dmg).map(x => {
            const pct = (x.dmg / total * 100).toFixed(2);
            const chn = CHARS[x.chr] ? CHARS[x.chr].name : "";
            return `<tr><td>${chn}</td><td>${x.name}${x.sid ? ' <span class="m-code">[' + x.sid + ']</span>' : ''}</td><td>${x.n} 段</td><td>${x.dmg.toFixed(0)}</td><td>${pct}%</td></tr>`;
          }).join("");
          const totHtml = `<tr class="m-total"><td>合计 ${p.name}</td><td></td><td>${items.reduce((s, x) => s + x.n, 0)} 段</td><td>${total.toFixed(0)}</td><td>100%</td></tr>`;
          document.getElementById("pieModalTitle").textContent = title + " · " + p.name;
          document.getElementById("pieModalBody").innerHTML = `<table class="m-table"><thead><tr><th>角色</th><th>技能</th><th>段数</th><th>伤害</th><th>占比</th></tr></thead><tbody>${rows}${totHtml}</tbody></table>`;
          document.getElementById("pieModal").classList.add("open");
        });
      };
      // 角色调色板：主C 金、副C1 蓝、副C2 绿（按定位着色）
      const chrPalette = {};
      const chrColors = ["#e8a33d", "#5ec8e6", "#63c7a8", "#9a7bff"];
      Object.keys(ag.byChr || {}).forEach((k, i) => { chrPalette[k] = chrColors[i % chrColors.length]; });

      typeChart.setOption(mkPie(ag.byType, typePalette));
      elemChart.setOption(mkPie(ag.byElem, elemPalette));
      if (chrChart) chrChart.setOption(mkPie(ag.byChr || {}, chrPalette));
      wireClick(typeChart, ag.byType, ag.typeDetail, "伤害构型 · 按技能类型");
      wireClick(elemChart, ag.byElem, ag.elemDetail, "伤害构型 · 按属性");
      wireClick(chrChart, ag.byChr || {}, ag.chrDetail || {}, "伤害构型 · 按角色");
    }

    // ---- buff 时间条 ----
    function renderBuffTimeline(res, maxT) {
      const _rowsAll = buffCoverage(res);
      const _roleChr = { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 };
      const rows = (CB_FILTER.buff === "all")
        ? _rowsAll
        : _rowsAll.filter(function (b) { var tgt = _roleChr[CB_FILTER.buff]; return tgt && chrSame(b.chr, tgt); });
      const wrap = document.getElementById("buffTimeline");
      const totalT = Math.max(maxT, 1);
      const zoneLabel = { atk: "基础攻击区", dmg: "增伤·全伤", elem: "增伤·属性", skill: "增伤·技能", deep: "加深区", vuln: "易伤区", crit: "暴击区", cdm: "爆伤区", res: "抗性区", mult: "倍率区" };
      const zoneColor = { atk: "#e8a33d", dmg: "#f4c26a", elem: "#e8a33d", skill: "#5ec8e6", deep: "#e26d5c", vuln: "#e26d5c", crit: "#63c7a8", cdm: "#63c7a8", res: "#9a7bff", mult: "#b07bff" };
      let html = "";
      for (const b of rows) {
        const left = (b.start / totalT * 100).toFixed(1);
        const width = Math.max(0.5, (b.end - b.start) / totalT * 100).toFixed(1);
        const color = (b.chr === "*") ? "#9aa9bd" : (_teamColsCN[chrCN(b.chr)] || zoneColor[b.zone] || "#5ec8e6");
        const tags = b.inSkills.map(ev => { const _d = skillDef(ev.chr, ev.skill); return `<span class="mtag" style="border-color:${color}55;color:${color}" title="${ev.chr}·${_d.name}(${_d.type}/${_d.elem})">${ev.t.toFixed(1)}s ${charPrefix(ev.chr)}${_d.name}</span>`; }).join("");
        html += `<div class="buff-row">
      <div class="buff-name"><span class="dot" style="background:${color}"></span>${b.name}<span class="buff-zone">${zoneLabel[b.zone] || b.zone} · 触发：${b.who}${b.skills ? ("·" + b.skills.join("/")) : (b.skill !== "任意" ? "·" + b.skill : "")} ${b.dur >= 999 ? "常驻" : `${b.dur}s`}</span></div>
      <div class="buff-track">
        <div class="buff-bar" style="left:${left}%;width:${width}%;background:${color}"></div>
        ${b.inSkills.map(ev => { const _d = skillDef(ev.chr, ev.skill); return `<div class="buff-marker" style="left:${(ev.t / totalT * 100).toFixed(1)}%" title="${ev.t.toFixed(1)}s ${charPrefix(ev.chr)}${_d.name} · ${_d.type}/${_d.elem}伤害"></div>`; }).join("")}
      </div>
      <div class="buff-cov">覆盖 <b>${(b.pct * 100).toFixed(1)}%</b></div>
      <div style="grid-column:1/-1"><div class="marker-tags">${tags}</div></div>
    </div>`;
      }
      wrap.innerHTML = html || `<div style="color:var(--txt3);padding:10px">暂无可显示的 buff（请载入默认轴）</div>`;
    }

    // ============================================================
    //  【持久化】P2 —— localStorage 存档
    //  只存「用户操作状态」（你选了什么、编了什么轴），
    //  不存数据本身（角色/技能/声骸/武器 均来自 data/*.js，永远是权威）
    // ============================================================
    const SAVE_KEY = "ww_sim_state_v1";
    const SAVE_VER = 2;
    let BOOTED = false;        // 启动完成前不写存档，避免默认值覆盖已存内容
    let _saveTimer = null;

    /* ============================================================
       saveState(now) / loadState() —— localStorage 存档
       ------------------------------------------------------------
       存：axisState、TEAM、ECHO_CONFIG、CUR_PLAN、版本号等
       读：缺字段时用默认值补齐；旧轴可能没有 times/pre/flag
       ★ loadState 会覆盖当前 UI；不要用它去动用户自己存的 50 步轴。
       ★ 加新的持久化字段：saveState 的 payload 和 loadState 的恢复两边都要加。
       ============================================================ */
    function saveState(now) {
      if (!BOOTED) return;
      const doSave = () => {
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify({
            v: SAVE_VER, ts: Date.now(),
            TEAM: { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 },
            axisState, ECHO_CONFIG, PLANS, CUR_PLAN,
            CRIT_MODE, echoCur, calcStep, calcSid, FOLD,
            HG: { max: HARM_GAUGE.max, gain: HARM_GAUGE.gain, lockout: HARM_GAUGE.lockout }
          }));
          const el = document.getElementById("saveHint");
          if (el) el.textContent = "已自动保存 " + new Date().toLocaleTimeString("zh-CN", { hour12: false });
        } catch (e) { /* 配额满/隐私模式：静默忽略，不影响使用 */ }
      };
      if (now) { if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; } doSave(); return; }
      if (_saveTimer) return;                       // 节流：400ms 内只写一次
      _saveTimer = setTimeout(() => { _saveTimer = null; doSave(); }, 400);
    }

    // 旧存档修复：赞菲光轴的「时间口径」
    //   用户给的读数是【02:00 倒计时】：01,59,82 → 0.18s，01,35,10 → 24.90s
    //   旧存档有两种错法：① v199 把倒计时读数当正序（整条轴反了）  ② v200 按「最早一行归零」（整体差 0.18s）
    //   ★ 只重写 t 这一列。res（焰光层数）、note（实测备注）、mult、times 按行原样带走 —— 一列都不许丢。
    //   ★ 旧版是整条替换成 AXIS_ZANFEI：用户填的 res/备注会被抹掉；而 p.axis 只是「保存当前」时的快照、
    //     axisState 才是正在编辑的轴，所以每次读档都要丢一次焰光。已改成按行迁移。
    function fixAxisTime(src) {
      if (!Array.isArray(src) || src.length < 10) return null;
      const a0 = src[0];
      const reversed = a0.chr === "zan" && a0.skill === "r11";                         // ① 整条反了
      const zeroBased = a0.chr === "fei" && a0.skill === "r1" && Math.abs(a0.t) < 0.1;   // ② 从 0 起算
      if (!reversed && !zeroBased) return null;
      const rows = reversed ? src.slice().reverse() : src.slice();   // 先摆正次序（只调行序，不动任何字段）
      const key = r => String(r.chr) + "|" + String(r.skill);
      const sameSeq = rows.length === AXIS_ZANFEI.length && rows.every((r, i) => key(r) === key(AXIS_ZANFEI[i]));
      const maxT = rows.reduce((m, r) => Math.max(m, Number(r.t) || 0), 0);
      return rows.map((r, i) => {
        // 技能序列与标准轴一致 → 直接取标准轴按读数重算过的 t；否则只做口径平移（反序轴镜像回正），不碰其它字段
        const t = sameSeq ? AXIS_ZANFEI[i].t
          : reversed ? (maxT - (Number(r.t) || 0) + 0.18)
            : ((Number(r.t) || 0) + 0.18);
        return { ...r, t: Math.round(t * 100) / 100 };
      });
    }
    function repairZanfeiAxis() {
      let n = 0;
      try {
        const p = PLANS.find(x => x && x.id === "plan_zanfei");
        if (p && Array.isArray(p.axis)) {                       // ① 方案里存的快照
          const f = fixAxisTime(p.axis);
          if (f) { p.axis = f; n = Math.max(n, f.length); }
        }
        if (CUR_PLAN === "plan_zanfei" && Array.isArray(axisState) && axisState.length) {   // ② 正在编辑的轴（用户填的 res/备注在这份里）
          const f2 = fixAxisTime(axisState);
          if (f2) { axisState = f2; n = Math.max(n, f2.length); }
        }
        if (n) { const el = document.getElementById("saveHint"); if (el) el.textContent = "已修正赞菲光轴的时间口径（只改时间列，资源/备注原样保留）"; }
      } catch (e) { }
      return n;
    }
    // 旧存档修复：轴里若大量技能在当前技能库找不到，说明是旧版本存档（会导致倍率丢失、总伤偏低）
    function repairStaleAxis() {
      try {
        const n = (axisState || []).length;
        if (!n) return 0;
        const bad = axisState.filter(r => !((SKILLS[r.chr] || []).some(s => s.id === r.skill || s.code === r.skill))).length;
        if (bad > Math.max(3, n * 0.3)) {
          axisState = DEFAULT_AXIS_JIN.map(r => ({ ...r }));
          CUR_PLAN = "plan_jin";
          renderPlanBar(); renderAxisTable(); recalc();
          setTimeout(function () { alert("检测到存档里有 " + bad + " 行技能在当前技能库里不存在（多半是旧版本存档，会导致倍率变 0、总伤偏低）。已自动换成「今折守」默认轴。"); }, 400);
          return bad;
        }
      } catch (e) { }
      return 0;
    } function loadState() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || d.v !== SAVE_VER) return false;
        // 旧档（含 c1a 字段）在下面会被一次性迁移成 slots；迁移前先原样留一份，方便想回退旧版 HTML 时取回
        try {
          if (raw.indexOf('"c1a"') >= 0 && !localStorage.getItem(SAVE_KEY + ".bak-v205")) {
            localStorage.setItem(SAVE_KEY + ".bak-v205", raw);
          }
        } catch (e) { }
        if (d.TEAM) { TEAM.main = d.TEAM.main; TEAM.sub1 = d.TEAM.sub1 || null; TEAM.sub2 = d.TEAM.sub2 || null; }
        if (Array.isArray(d.axisState)) axisState = d.axisState.map(r => ({ ...r }));
        if (d.ECHO_CONFIG && typeof d.ECHO_CONFIG === "object") {
          // 旧档（v205 及以前）的 c1a/... 在这里一次性搬成 slots
          for (const k in d.ECHO_CONFIG) ECHO_CONFIG[k] = migrateEchoCfg(d.ECHO_CONFIG[k]);
        }
        if (Array.isArray(d.PLANS) && d.PLANS.length) {
          PLANS = d.PLANS;
          for (const p of PLANS) {
            if (p && p.echo) for (const k in p.echo) p.echo[k] = migrateEchoCfg(p.echo[k]);
          }
        }
        if (d.CUR_PLAN) CUR_PLAN = d.CUR_PLAN;
        if (d.CRIT_MODE) CRIT_MODE = d.CRIT_MODE;
        if (d.echoCur) echoCur = d.echoCur;
        if (d.calcStep) calcStep = d.calcStep;
        if (d.calcSid) calcSid = d.calcSid;
        if (d.FOLD && typeof d.FOLD === "object") for (const k in d.FOLD) FOLD[k] = d.FOLD[k];
        if (d.HG) harmGaugeRestore(d.HG);            // 偏谐值槽参数（v217 起保存）
        teamKeys();                                 // 确保配队角色已注册
        repairStaleAxis();
        repairZanfeiAxis();                         // 赞菲光轴时间口径（旧档）
        renderPlanBar(); renderTeamBar(); renderAxisTable();
        restoreCritMode(); recalc();
        return true;
      } catch (e) { console.warn("[P2] 恢复存档失败：", e); return false; }
    }

    function clearState() {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
      const el = document.getElementById("saveHint");
      if (el) el.textContent = "存档已清除（刷新后回到默认方案）";
    }
    // 手动「保存/清除」入口
    function saveNow() { BOOTED = true; saveState(true); alert("已保存到本地（刷新后自动恢复）"); }
    function resetToDefault() {
      if (!confirm("确定清除本地存档，回到初始默认方案？")) return;
      clearState(); BOOTED = false; loadDefaultAxis(); BOOTED = true; saveState(true);
    }

    // ============================================================
    //  【数据回写】P3 —— 把内存里的数据集保存回 data/*.js
    //  双模式：localhost → 直写原文件；file:// → 下载新文件（手动覆盖）
    //  三层备份：① localStorage 历史(每文件 5 版) ② 版本面板回滚 ③ 磁盘副本
    // ============================================================
    const DATA_FILES = {
      "角色-面板.js": { note: "角色面板 + 已接入角色", vars: () => [["DATA_CHARS", CHARS], ["DATA_CHAR_DB", CHAR_DB]] },
      "角色-技能.js": { note: "技能库（伤害类型/倍率/分支/能量）", vars: () => [["DATA_SKILLS_DB", SKILLS_DB], ["DATA_SKILL_BRANCH", window.DATA_SKILL_BRANCH], ["DATA_SKILLS", window.DATA_SKILLS], ["DATA_CHAR_ENERGY", window.DATA_CHAR_ENERGY]] },
      "声骸-套装.js": { note: "声骸套装（母）", vars: () => [["DATA_ECHOES", ECHOES]] },
      "声骸-首位.js": { note: "首位声骸（3C/4C）（子）", vars: () => [["DATA_ECHO_4C", ECHO_4C], ["DATA_ECHO_4C_DB", ECHO_4C_DB], ["DATA_SET_4C", SET_4C], ["DATA_ECHO_3C_DB", window.DATA_ECHO_3C_DB], ["DATA_SET_3C", window.DATA_SET_3C]] },
      "武器-数据.js": { note: "武器库（母）", vars: () => [["DATA_WEAPONS", WEAPONS], ["DATA_WEAPON_DB", WEAPON_DB], ["DATA_WEAPON_DB2", window.DATA_WEAPON_DB2]] },
      "枚举-声骸.js": { note: "声骸词条/档位枚举", vars: () => [["DATA_ECHO_MAIN", ECHO_MAIN], ["DATA_ECHO_SUB", ECHO_SUB], ["DATA_SUB_TIERS", SUB_TIERS], ["DATA_SUB_ATK_FLAT", SUB_ATK_FLAT], ["DATA_SUB_DEFAULT_TIER", SUB_DEFAULT_TIER], ["DATA_SUB_FIX_ATK", SUB_FIX_ATK], ["DATA_ECHO_FIX_ATK", ECHO_FIX_ATK], ["DATA_CFG_COLS", window.DATA_CFG_COLS], ["DATA_ROLE_LABEL", window.DATA_ROLE_LABEL], ["DATA_CHAR_TAG", window.DATA_CHAR_TAG]] },
      "枚举-效应.js": { note: "效应体系", vars: () => [["DATA_EFFECTS", EFFECTS]] },
      "增益-BUFFS.js": { note: "增益库 323 条", vars: () => [["DATA_BUFFS", window.DATA_BUFFS]] },
      "角色-官方面板.js": { note: "官方角色面板（比对源）", vars: () => [["OFFICIAL_CHAR_PANEL", window.OFFICIAL_CHAR_PANEL]] },
    };

    const HIST_PREFIX = "ww_hist:";
    let HIST_MAX = 5;                  // 每文件保留版本数（写入失败会自动降为 2）

    // 能否直接写回原文件？（file:// 下 showSaveFilePicker 不可用）
    function canWriteDirectly() {
      return (typeof window.showSaveFilePicker === "function") && location.protocol !== "file:";
    }

    // 序列化某个数据文件为 JS 文本
    function serializeDataFile(name) {
      const cfg = DATA_FILES[name];
      if (!cfg) return null;
      let out = "// data/" + name + "  —— 模拟器保存于 " + new Date().toLocaleString("zh-CN") + "\n\n";
      for (const [g, v] of cfg.vars()) {
        if (v === undefined) continue;
        out += "window." + g + " = " + JSON.stringify(v) + ";\n\n";
      }
      return out;
    }

    // ---- ① localStorage 历史 ----
    function histKey(name) { return HIST_PREFIX + name; }
    function getHistory(name) {
      try {
        const a = JSON.parse(localStorage.getItem(histKey(name)) || "[]");
        return Array.isArray(a) ? a : [];
      } catch (e) { return []; }
    }
    // 把「即将被覆盖的内容」压入历史；配额不足时自动降低保留数
    function pushHistory(name, content) {
      const k = histKey(name);
      const prev = getHistory(name);
      const next = [{ ts: Date.now(), size: content.length, content }, ...prev];
      for (const max of [HIST_MAX, 2, 1]) {
        try {
          localStorage.setItem(k, JSON.stringify(next.slice(0, max)));
          return true;
        } catch (e) { /* 配额满 → 降低保留数重试 */ }
      }
      console.warn("[P3] 历史保存失败（localStorage 配额不足）");
      return false;
    }

    // ============================================================
    //  【源数据修改】要求3
    //    选类型(→选角色) → 选条目 → 横向表格：每行一个 {}，列=该库全部字段并集
    //    就地编辑 + 保存（保存时会做整包历史备份）
    // ============================================================
    const SRC_EDIT_KINDS = [
      { k: "skill", t: "角色技能（角色-技能.js）", perChr: true, keyField: "name" },
      { k: "set", t: "声骸套装（声骸-套装.js）", perChr: false, keyField: "name" },
      { k: "echo4c", t: "首位声骸 4C（声骸-首位.js）", perChr: false, keyField: "name" },
      { k: "echo3c", t: "首位声骸 3C（声骸-首位.js）", perChr: false, keyField: "name" },
      { k: "weapon", t: "武器（武器-数据.js）", perChr: false, keyField: "n" },
    ];
    let SRC_KIND = "skill";
    let SRC_CHR = null;
    let SRC_ONLY = false;          // true=只显示选中条目

    function srcLibOf(kind, chr) {
      if (kind === "skill") return chr ? skillLibOf(chr) : null;
      if (kind === "set") return (typeof ECHOES !== "undefined") ? ECHOES : null;
      if (kind === "echo4c") return (typeof ECHO_4C_DB !== "undefined") ? ECHO_4C_DB : null;
      if (kind === "echo3c") return (typeof ECHO_3C_DB !== "undefined") ? ECHO_3C_DB : null;
      // 武器库存的是 WEAPON_DB[武器类型][]（5 组），表格要的是平铺数组；
      // 这里返回同一批对象引用，编辑后仍写回原分组（序列化走 WEAPON_DB）
      if (kind === "weapon") {
        if (typeof WEAPON_DB === "undefined" || !WEAPON_DB) return null;
        const out = [];
        for (const t in WEAPON_DB) for (const w of (WEAPON_DB[t] || [])) out.push(w);
        return out;
      }
      return null;
    }
    function srcCfg(kind) { return SRC_EDIT_KINDS.find(x => x.k === kind) || SRC_EDIT_KINDS[0]; }

    // 该库所有记录出现过的字段并集（保持首次出现顺序）
    function srcFieldsOf(arr, keyField) {
      const seen = [], set = new Set();
      for (const it of (arr || [])) {
        if (!it) continue;
        for (const f of Object.keys(it)) { if (!set.has(f)) { set.add(f); seen.push(f); } }
      }
      // keyField 提到最前
      const i = seen.indexOf(keyField);
      if (i > 0) { seen.splice(i, 1); seen.unshift(keyField); }
      // reso -> reso1..reso5（展开成 5 列，放在原 reso 的位置）
      const ri = seen.indexOf("reso");
      if (ri >= 0) { seen.splice(ri, 1, ...RESO_KEYS); }
      return seen;
    }
    // —— 谐振虚拟列：reso 在表格里展开成 reso1~reso5 五列 ——
    const RESO_KEYS = ["reso1", "reso2", "reso3", "reso4", "reso5"];
    // 武器副词条中文名（只用于显示，数据仍是英文 key）
    const WEAPON_K_CN = { crit: "暴击率", cdm: "暴击伤害", atkStat: "攻击%", er: "共鸣效率", hp: "生命%", def: "防御%" };
    const WEAPON_K_TIP = "副词条类型（显示中文，值仍存英文 key）：crit 暴击率 / cdm 暴击伤害 / atkStat 攻击% / er 共鸣效率 / hp 生命% / def 防御%";
    // 值 -> 显示（仅 k 列，且只在武器来源下）
    // 中文 -> 英文 key（用户直接输入中文时自动纠正）
    function weaponKBack(val) {
      const t = String(val || "").trim();
      if (WEAPON_K_CN[t]) return t;                       // 已是合法 key
      for (const k in WEAPON_K_CN) {
        if (t === WEAPON_K_CN[k]) return k;               // 纯中文
        if (t.indexOf(WEAPON_K_CN[k]) === 0) return k;    // 「暴击率（crit）」
      }
      if (t === "暴击") return "crit";
      if (t === "爆伤" || t === "暴击伤害") return "cdm";
      if (t === "攻击" || t === "攻击力") return "atkStat";
      if (t === "效率" || t === "充能") return "er";
      if (t === "生命" || t === "生命值") return "hp";
      if (t === "防御力") return "def";
      return t;
    }
    function srcDisplayVal(kind, f, v) {
      if (kind === "weapon" && f === "k" && v) {
        const cn = WEAPON_K_CN[v];
        return cn ? (cn + "（" + v + "）") : v;
      }
      return v;
    }
    const SRC_VCOLS = {
      reso1: { get: (it) => resoToText((it.reso || {})[1]), set: (it, v) => { it.reso = it.reso || {}; it.reso[1] = textToReso(v); } },
      reso2: { get: (it) => resoToText((it.reso || {})[2]), set: (it, v) => { it.reso = it.reso || {}; it.reso[2] = textToReso(v); } },
      reso3: { get: (it) => resoToText((it.reso || {})[3]), set: (it, v) => { it.reso = it.reso || {}; it.reso[3] = textToReso(v); } },
      reso4: { get: (it) => resoToText((it.reso || {})[4]), set: (it, v) => { it.reso = it.reso || {}; it.reso[4] = textToReso(v); } },
      reso5: { get: (it) => resoToText((it.reso || {})[5]), set: (it, v) => { it.reso = it.reso || {}; it.reso[5] = textToReso(v); } },
    };
    function srcIsVCol(f) { return !!SRC_VCOLS[f]; }
    function srcChrList() {
      const out = [];
      for (const k in CHARS) { if (skillLibOf(k)) out.push((CHARS[k] || {}).name || k); }
      return out;
    }
    function srcChrKey(name) {
      for (const k in CHARS) { if (((CHARS[k] || {}).name || k) === name) return k; }
      return null;
    }

    // ============================================================
    //  字段简介（简单直观：这个字段在总伤构成里管什么）
    // ============================================================
    // ============================================================
    //  谐振 reso <-> 结构化文本（把 5 个阶拆成 5 列后可读可编辑）
    //  格式：atk=0.12 | defIgnore=0.1 | elem.衍射=0.2 | eff[0]={z:skilldeep, v:0.2, k:普攻, trig:附加效应}
    // ============================================================
    function resoToText(st) {
      if (!st || typeof st !== "object") return (st == null ? "" : String(st));
      const parts = [];
      for (const k of Object.keys(st)) {
        const v = st[k];
        if (k === "eff" && Array.isArray(v)) {
          v.forEach((e, i) => parts.push(`eff[${i}]=` + fmtInline(e)));
        } else if (v && typeof v === "object" && !Array.isArray(v)) {
          for (const k2 of Object.keys(v)) parts.push(`${k}.${k2}=${v[k2]}`);
        } else if (Array.isArray(v)) {
          parts.push(`${k}=[${v.join(",")}]`);
        } else {
          parts.push(`${k}=${v}`);
        }
      }
      return parts.join(" | ");
    }
    function fmtInline(o) {
      const inner = Object.keys(o).map(k => {
        const v = o[k];
        if (v && typeof v === "object") return `${k}:${JSON.stringify(v)}`;
        return `${k}:${v}`;
      }).join(", ");
      return "{" + inner + "}";
    }
    // 展示用的紧凑写法（把 eff 的 ", " 收成 ","，让一阶更好放进一行）
    function resoToTextCompact(st) { return resoToText(st).replace(/\}, /g, "},").replace(/ \| /g, "|"); }
    function textToReso(txt) {
      const st = {};
      const segs = String(txt || "").split("|").map(x => x.trim()).filter(Boolean);
      for (const seg of segs) {
        const eq = seg.indexOf("=");
        if (eq < 0) continue;
        const key = seg.slice(0, eq).trim();
        const raw = seg.slice(eq + 1).trim();
        // eff[i]={...}
        let m = /^eff\[(\d+)\]$/.exec(key);
        if (m) {
          const i = parseInt(m[1], 10);
          if (!Array.isArray(st.eff)) st.eff = [];
          st.eff[i] = parseInlineObj(raw);
          continue;
        }
        // elem.衍射=0.2
        const dot = key.indexOf(".");
        if (dot > 0) {
          const k1 = key.slice(0, dot), k2 = key.slice(dot + 1);
          if (!st[k1] || typeof st[k1] !== "object") st[k1] = {};
          st[k1][k2] = numOrStr(raw);
          continue;
        }
        // x=[1,2]
        if (/^\[.*\]$/.test(raw)) {
          st[key] = raw.slice(1, -1).split(",").map(x => numOrStr(x.trim()));
          continue;
        }
        // x={...}
        if (/^\{.*\}$/.test(raw)) { st[key] = parseInlineObj(raw); continue; }
        st[key] = numOrStr(raw);
      }
      for (const k of Object.keys(st)) if (st[k] && typeof st[k] === "object" && !Array.isArray(st[k]) && !Object.keys(st[k]).length) delete st[k];
      if (Array.isArray(st.eff)) st.eff = st.eff.filter(Boolean);
      return st;
    }
    function numOrStr(x) {
      if (x === "true") return true;
      if (x === "false") return false;
      if (x !== "" && !isNaN(Number(x))) return Number(x);
      return x;
    }
    function parseInlineObj(raw) {
      const t = String(raw).trim().replace(/^\{/, "").replace(/\}$/, "");
      const o = {};
      // 按逗号切（顶层）
      let depth = 0, cur = "", parts = [];
      for (const ch of t) {
        if (ch === "{" || ch === "[") depth++;
        if (ch === "}" || ch === "]") depth--;
        if (ch === "," && depth === 0) { parts.push(cur); cur = ""; }
        else cur += ch;
      }
      if (cur.trim()) parts.push(cur);
      for (const seg of parts) {
        const c = seg.indexOf(":");
        if (c < 0) continue;
        const k = seg.slice(0, c).trim();
        let v = seg.slice(c + 1).trim();
        if (/^\{.*\}$/.test(v)) o[k] = parseInlineObj(v);
        else if (/^\[.*\]$/.test(v)) o[k] = v.slice(1, -1).split(",").map(x => numOrStr(x.trim()));
        else o[k] = numOrStr(v);
      }
      return o;
    }

    const RESO_HINT = "格式： 键=值 | 键.子键=值 | eff[序号]={z:乘区, v:值, k:属性或类型, trig:触发条件, dur:持续秒, ly:层数, team:全队}。常用键：atk 攻击% / defIgnore 无视防御% / gndeep 整体加深% / elem.属性名 属性增伤 / skillX:[普攻,重击] 技能类型增伤 / eff[] 条件效果。";
    const FIELD_DESC = {
      // —— 通用 ——
      id: "唯一标识（拼音/短码）。程序内部用，改了可能影响引用，一般不动。",
      name: "技能/声骸/套装的名字。这是「按 name 匹配」的依据，改了请确认唯一。",
      n: "武器名。同样用于匹配。",
      // —— 技能 ——
      code: "技能短码（a1/z1/e1/r1/空1/谐1…）。表示「这是什么动作」，与伤害类型无关。",
      group: "技能所属分页/段落名（如「轻云淡墨」）。只用于分组显示。",
      sname: "技能模板名。同名技能会归为同一分支。",
      type: "★伤害类型（普攻/重击/共鸣技能/共鸣解放/声骸/变奏/谐度破坏…）。决定吃哪一类「技能类型增伤/加深」。",
      tsrc: "类型来源标记。程序用于追踪 type 的来源，一般不用改。",
      elem: "★伤害属性（衍射/气动/热熔/湮灭/导电/冷凝）。决定吃哪一类「属性增伤/属性加深」。",
      mult: "★技能倍率（%）。伤害 = 攻击 × 倍率/100 × 各乘区。这是技能最核心的数值。",
      desc: "官方技能描述原文。只用于显示参考，不参与计算。",
      chain: "该技能由第几链解锁（0=角色自带）。链数不够时该技能不会出现在下拉里。",
      noBuff: "勾选后跳过「增伤/加深/易伤」区（游戏里写「不受伤害加成影响」的技能用这个）。",
      scale: "倍率基准：空=攻击 / life=生命上限 / def=防御。填 life 或 def 时用面板对应值代替攻击。",
      effect: "★所属异常效应（光噪效应/风蚀效应…）。填了才会吃「该效应伤害加成/加深」，且效应伤害按该效应公式算。",
      applyEffect: "命中时给目标叠的异常效应名（如「光噪效应」）。",
      applyStacks: "上面那个效应叠几层。",
      applyOffset: "命中时挂的偏谐偏移（震谐·偏移 / 集谐·偏移 / 骇破·偏移）。满偏谐值后打谐度破坏可转干涉。",
      eff: "旧字段：技能级效应（等价 effect，光噪）。",
      backstage: "后台协同标记。勾了之后吃不到「仅登场角色」类加成。",
      summonedBy: "该技能是被另一个技能召唤出来的（如墨鹤/水母由大招召唤）。",
      auto: "★周期性后台协同：{interval 召唤间隔秒, times 总数上限, win 窗口秒, burst 每次触发后持续秒, summon 被召唤技能code}。",
      tag: "人工备注。只用于显示，不参与计算。",
      dps: "周期伤害配置（如有）。",
      harmBase: "谐度破坏的处决基础值（按敌人 Cost：1C=716 / 3C=2149 / 4C=10027）。",
      cost: "目标 Cost 等级（1/3/4），配合 harmBase 算处决伤害。",
      // —— 声骸套装 ——
      p1: "1件套效果原文。",
      p2: "2件套效果原文（一般是属性增伤 10%）。",
      p3: "3件套效果原文。",
      p5: "5件套效果原文（核心效果，如叠层增伤/加深）。",
      zones: "该套装影响哪些乘区（属性/技能类型等）。用于分类，不直接参与计算。",
      // —— 声骸 ——
      first: "★首位加成：{elem:{属性:值}, skill:{技能类型:值}, heal:值}。放在首位时给角色提供的固定加成。",
      q: "★声骸技能倍率（%）。作为「声骸技能」使用时的伤害倍率。",
      qKind: "倍率基准：atk=攻击 / hp=生命上限 / def=防御。",
      hpScale: "是否按生命上限结算（旧字段，等价 qKind=hp）。",
      teamAtk: "触发类团队加成：{value 值, dur 持续秒}。",
      who: "适用角色的说明文字。只用于显示。",
      stype: "声骸形态分类（召唤/幻形/护盾…）。只用于显示。",
      cost4c: "声骸 Cost 等级。",
      // —— 武器 ——
      t: "武器类型（臂铠/迅刀/长刃/音感仪/佩枪）。角色只能装同类型武器。",
      s: "★稀有度星级（3/4/5）。",
      w: "★武器 90 级白值攻击力。直接加进角色的基础攻击。",
      k: WEAPON_K_TIP,
      v: "副词条数值（小数，如 0.243 = 24.3%）。",
      reso: "★谐振效果（完整对象，只读参考；编辑请用右边的 reso1~reso5）。",
      reso1: "★谐振 1 阶。" + RESO_HINT,
      reso2: "★谐振 2 阶。" + RESO_HINT,
      reso3: "★谐振 3 阶。" + RESO_HINT,
      reso4: "★谐振 4 阶。" + RESO_HINT,
      reso5: "★谐振 5 阶。" + RESO_HINT,
      er: "共鸣效率。影响循环，不进伤害乘区。",
      // —— 效应枚举 ——
      sets: "会触发该效应的套装名列表。只用于分类参考。",
      weapons: "与效应相关的武器名列表。只用于分类参考。",
    };

    // 生成字段说明速查表（HTML）
    function fieldLegendHtml() {
      const rows = Object.keys(FIELD_DESC).map(k =>
        `<tr><td style="width:110px;vertical-align:top;padding:3px 6px"><code style="color:var(--gold)">${k}</code></td>`
        + `<td style="padding:3px 6px;color:var(--txt2)">${FIELD_DESC[k]}</td></tr>`).join("");
      return `<details style="margin-bottom:8px;border:1px solid var(--line2,#2a3444);border-radius:8px;padding:6px 10px">
    <summary style="cursor:pointer;font-size:12px;color:var(--txt2)">📖 <b>字段说明速查</b>（点开看图例；鼠标悬停表头也能看）</summary>
    <table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11.5px">${rows}</table>
    <div style="font-size:11px;color:var(--txt3);margin-top:6px">
      带 <b style="color:var(--warn,#e26d5c)">★</b> 的是对伤害计算影响最大的字段。
    </div></details>`;
    }

    function renderSrcEdit() {
      const _el0 = document.getElementById("srcEditBody");
      if (isMobile()) { if (_el0) _el0.innerHTML = mobileNoticeHtml(); return; }
      const el = document.getElementById("srcEditBody");
      if (!el) return;
      if (SRC_CHR == null) SRC_CHR = (srcChrList()[0] || null);

      const cfg = srcCfg(SRC_KIND);
      const kindOpts = SRC_EDIT_KINDS.map(x =>
        `<option value="${x.k}" ${x.k === SRC_KIND ? "selected" : ""}>${x.t}</option>`).join("");
      const chrOpts = srcChrList().map(n =>
        `<option value="${n}" ${n === SRC_CHR ? "selected" : ""}>${n}</option>`).join("");

      const arr = srcLibOf(SRC_KIND, SRC_CHR);
      if (!arr || !arr.length) {
        el.innerHTML = `<div style="margin-bottom:8px">
      <label style="font-size:12px;color:var(--txt3)">数据来源：</label>
      <select onchange="SRC_KIND=this.value;SRC_ONLY=false;renderSrcEdit()">${kindOpts}</select>
      ${cfg.perChr ? `<label style="font-size:12px;color:var(--txt3);margin-left:10px">角色：</label>
        <select onchange="SRC_CHR=this.value;SRC_ONLY=false;renderSrcEdit()">${chrOpts}</select>` : ""}
      </div><div style="color:#9aa9bd;padding:10px">该来源暂无数据或未加载。</div>`;
        return;
      }
      const fields = srcFieldsOf(arr, cfg.keyField);
      const onlyIdx = arr.findIndex(x => x && x[cfg.keyField] === SRC_PICK);

      const head = fields.map(f => {
        const d = FIELD_DESC[f] || "";
        return `<th title="${d.replace(/"/g, "&quot;")}" style="padding:4px 6px;font-size:12px;color:var(--txt3);white-space:nowrap;cursor:help${d ? "" : ""}">${f}${d ? " <span style=\"opacity:.5\">?</span>" : ""}</th>`;
      }).join("");
      const rows = arr.map((it, i) => {
        if (SRC_ONLY && onlyIdx >= 0 && i !== onlyIdx) return "";
        const tds = fields.map(f => {
          const isV = srcIsVCol(f);
          const v = isV ? (it ? resoToTextCompact((it.reso || {})[+f.slice(4)]) : undefined)
            : (it ? it[f] : undefined);
          const absent = (v === undefined || v === "");
          const isObj = (typeof v === "object" && v !== null);
          const txt = absent ? "" : (isObj ? JSON.stringify(v) : String(srcDisplayVal(SRC_KIND, f, v)));
          const w = isObj ? 220 : Math.max(70, Math.min(240, txt.length * 8 + 34));
          const ph = absent ? 'placeholder="（无此字段）"' : "";
          const ty = isObj ? "textarea" : "input";
          const style = `width:${w}px;font-size:11px;padding:2px 4px;${absent ? "opacity:.45;" : ""}${isObj ? "font-family:monospace;" : ""}`;
          if (isV) {
            const wv = 460;
            return `<td style="padding:2px 3px"><textarea data-i="${i}" data-f="${f}" data-ty="vcol" rows="3" `
              + `placeholder="（此阶无效果）" style="width:${wv}px;min-height:52px;font-size:10.5px;line-height:1.5;padding:2px 4px;font-family:monospace;resize:vertical">`
              + `${txt.replace(/</g, "&lt;")}</textarea></td>`;
          }
          if (ty === "textarea")
            return `<td style="padding:2px 3px"><textarea data-i="${i}" data-f="${f}" data-ty="object" rows="2" style="${style}" ${ph}>${txt.replace(/</g, "&lt;")}</textarea></td>`;
          const esc = txt.replace(/"/g, "&quot;").replace(/</g, "&lt;");
          return `<td style="padding:2px 3px"><input data-i="${i}" data-f="${f}" data-ty="${typeof v}" data-absent="${absent ? 1 : 0}" value="${esc}" style="${style}" ${ph}></td>`;
        }).join("");
        const nm = it ? it[cfg.keyField] : "";
        return `<tr style="border-top:1px solid var(--line2,#2a3444)">
      <td style="padding:2px 6px;font-size:11px;color:var(--txt3);white-space:nowrap">${i + 1}</td>
      ${tds}
    </tr>`;
      }).join("");

      el.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:8px">
      <label style="font-size:12px;color:var(--txt3)">数据来源：</label>
      <select onchange="SRC_KIND=this.value;SRC_ONLY=false;SRC_PICK=null;renderSrcEdit()">${kindOpts}</select>
      ${cfg.perChr ? `<label style="font-size:12px;color:var(--txt3)">角色：</label>
        <select onchange="SRC_CHR=this.value;SRC_ONLY=false;SRC_PICK=null;renderSrcEdit()">${chrOpts}</select>` : ""}
      ${cfg.perChr ? `<label style="font-size:12px;color:var(--txt3)">条目：</label>
        <select onchange="SRC_PICK=this.value;SRC_ONLY=true;renderSrcEdit()">
          <option value="">（显示全部 ${arr.length} 条）</option>
          ${arr.map(x => `<option value="${(x && x[cfg.keyField]) || ""}" ${SRC_ONLY && (x && x[cfg.keyField]) === SRC_PICK ? "selected" : ""}>${(x && x[cfg.keyField]) || ""}</option>`).join("")}
        </select>` : `<label style="font-size:12px;color:var(--txt3)">条目：</label>
        <select onchange="SRC_PICK=this.value;SRC_ONLY=true;renderSrcEdit()">
          <option value="">（显示全部 ${arr.length} 条）</option>
          ${arr.map(x => `<option value="${(x && x[cfg.keyField]) || ""}" ${SRC_ONLY && (x && x[cfg.keyField]) === SRC_PICK ? "selected" : ""}>${(x && x[cfg.keyField]) || ""}</option>`).join("")}
        </select>`}
      <button class="echo-add" onclick="saveSrcEdit()" style="background:var(--gold);color:#1a1206;font-weight:700">💾 保存修改</button>
      <button class="echo-add" onclick="renderSrcEdit()">↺ 撤销未保存</button>
      <button class="echo-add" onclick="showSrcHistory()">🕘 编辑历史</button>
      <span style="font-size:11px;color:var(--txt3)">共 ${arr.length} 条 · ${fields.length} 个字段${SRC_ONLY && onlyIdx >= 0 ? ` · 仅显示第 ${onlyIdx + 1} 条` : ""}</span>
    </div>
    <div style="font-size:11px;color:var(--txt3);margin-bottom:6px">
      每行一条记录（{ }），列是该来源出现过的所有字段。留空=清空该字段；<b>name/code</b> 重复或必填为空会回退并提示。
    </div>
    ${SRC_KIND === "weapon" ? `<div style="font-size:11px;color:var(--txt3);margin-bottom:6px">
      <b>谐振（reso1~reso5）</b>：每个阶一列。写法 <code>atk=0.12 | defIgnore=0.1 | elem.衍射=0.2 | eff[0]={z:skilldeep, v:0.2, k:普攻, trig:附加效应, dur:15}</code>；
      清空某列＝该阶无效果。改完点「保存到源数据」生效。
    </div>` : ""}
    ${fieldLegendHtml()}
    <div style="overflow:auto;max-height:60vh;border:1px solid var(--line2,#2a3444);border-radius:8px">
      <table style="border-collapse:collapse"><thead><tr style="background:rgba(255,255,255,.03)">
        <th style="padding:4px 6px;font-size:12px;color:var(--txt3)">#</th>${head}</tr></thead>
        <tbody>${rows}</tbody></table>
    </div>`;
    }
    let SRC_PICK = null;

    // 收集表格改动 -> 写回内存（整包历史在保存前做）
    function applySrcEditFromTable() {
      const arr = srcLibOf(SRC_KIND, SRC_CHR);
      if (!arr) return { changed: 0, rollback: [] };
      const cfg = srcCfg(SRC_KIND);
      const keyF = cfg.keyField;
      const pending = {};     // i -> {f: val}
      document.querySelectorAll("#srcEditBody [data-i]").forEach(el => {
        const i = parseInt(el.getAttribute("data-i"), 10);
        const f = el.getAttribute("data-f");
        const ty = el.getAttribute("data-ty");
        const absent = el.getAttribute("data-absent") === "1";
        const raw = el.value;
        if (absent && raw.trim() === "") return;            // 原本没这个字段，仍留空 -> 忽略
        if (!pending[i]) pending[i] = {};
        if (ty === "vcol") {
          pending[i][f] = raw;                       // 谐振虚拟列：先存文本，写入时再转对象
        } else if (ty === "object") {
          try { pending[i][f] = JSON.parse(raw); } catch (e) { pending[i][f] = arr[i][f]; }
        } else if (ty === "number") { pending[i][f] = raw.trim() === "" ? null : Number(raw); }
        else if (ty === "boolean") { pending[i][f] = (raw === "true" || raw === "1"); }
        else pending[i][f] = raw;
      });
      // 校验：name/code 重复
      const keyVals = {};
      Object.keys(pending).forEach(i => {
        const kv = pending[i][keyF];
        if (kv === undefined) return;
        (keyVals[kv] = keyVals[kv] || []).push(+i);
      });
      const dupIdx = new Set();
      Object.values(keyVals).forEach(list => { if (list.length > 1) list.forEach(i => dupIdx.add(i)); });

      const rollback = [];
      let changed = 0;
      for (const iStr in pending) {
        const i = +iStr;
        const patch = pending[i];
        const it = arr[i];
        if (!it) continue;
        for (const f in patch) {
          let v = patch[f];
          // —— 谐振虚拟列（reso1~reso5）：可清空（某阶无效果是正常的）——
          if (SRC_KIND === "weapon" && f === "k" && typeof v === "string") {
            v = weaponKBack(v);
          }
          if (srcIsVCol(f)) {
            const lv = +f.slice(4);
            const oldTxt = SRC_VCOLS[f].get(it);
            if (String(oldTxt) === String(v)) continue;
            if (String(v).trim() === "") {
              if (it.reso) delete it.reso[lv];
              changed++;
            } else {
              SRC_VCOLS[f].set(it, v);
              changed++;
            }
            continue;
          }
          // name/code 重复 -> 回退
          if ((f === keyF || f === "code") && dupIdx.has(i)) {
            rollback.push(`第${i + 1}条 ${f}「${v}」与他人重复，已回退`);
            v = it[f];
          }
          // 清空 -> 保留原值？要求是"字段为空自动回退并提示"
          if (v === null || v === "") {
            rollback.push(`第${i + 1}条 ${f} 为空，已回退`);
            v = it[f];
          }
          if (JSON.stringify(it[f]) !== JSON.stringify(v)) { it[f] = v; changed++; }
        }
      }
      return { changed, rollback };
    }
    // ---- P9：把源数据真正写回磁盘 ----
    const SRC_KIND_FILE = { skill: "角色-技能.js", weapon: "武器-数据.js", echo: "声骸-首位.js", set: "声骸-套装.js", buff: "增益-BUFFS.js" };
    async function writeSourceFile(name, content) {
      const eps = [];
      if (location.protocol === "http:" || location.protocol === "https:") eps.push("/api/save");
      eps.push("http://127.0.0.1:8777/api/save");
      for (const ep of eps) {
        if (typeof fetch !== "function") break;
        try {
          const r = await fetch(ep, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name, content: content })
          });
          if (!r.ok) continue;
          const j = await r.json();
          if (j && j.ok) return { ok: true, direct: true };
        } catch (e) { }
      }
      if (typeof Blob === "undefined" || typeof URL === "undefined" || !URL.createObjectURL || !document.createElement) return { ok: false, direct: false };
      const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name;
      if (a && document.body && document.body.appendChild) { document.body.appendChild(a); a.click(); }
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1200);
      return { ok: true, direct: false };
    }
    async function writeBackFiles(names) {
      const direct = [], dl = [], fail = [];
      for (const n of names) {
        let txt = null;
        try { txt = serializeDataFile(n); } catch (e) { txt = null; }
        if (txt == null) { fail.push(n); continue; }
        const r = await writeSourceFile(n, txt);
        if (r.direct) direct.push(n); else if (r.ok) dl.push(n); else fail.push(n);
      }
      return { direct: direct, dl: dl, fail: fail };
    }
    function saveSrcEdit() {
      if (isMobile()) { mobileBlocked(); return; }
      const r = applySrcEditFromTable();
      if (r.changed) {
        pushBundleHistory("手动保存（源数据修改）");
        renderSrcEdit();
        try { renderAxisTable(); } catch (e) { }
        try { recalc(); } catch (e) { }
      }
      const msg = (r.changed ? "已保存 " + r.changed + " 处改动（已备份整包历史）" : "没有检测到改动")
        + (r.rollback.length ? ("\n\n以下已回退：\n· " + r.rollback.slice(0, 12).join("\n· ")
          + (r.rollback.length > 12 ? ("\n…共 " + r.rollback.length + " 处") : "")) : "");
      if (!r.changed) { alert(msg); return; }
      const one = SRC_KIND_FILE[SRC_KIND];
      const files = one ? [one] : Object.keys(DATA_FILES);
      writeBackFiles(files).then(function (res) {
        let tip = "";
        if (res.direct.length) { tip += "\n已直写回 data/：" + res.direct.join("、"); }
        if (res.dl.length) { tip += "\n已生成下载：" + res.dl.join("、") + "\n（file:// 下无法直写，覆盖到 data/ 后刷新）"; }
        if (res.fail.length) { tip += "\n失败：" + res.fail.join("、"); }
        alert(msg + tip);
      });
    }

    // ============================================================
    //  【整包历史】要求3：改动任一声骸/武器/技能后保存 -> 备份「所有源 js」
    //    · 长久历史 LONG_MAX = 3（不受暂时清理影响）
    //    · 暂时历史 SHORT_MAX = 5（可被后续保存滚动挤出）
    //    · 提供：回滚到某版 / 提升为长久 / 删除
    // ============================================================
    const BUNDLE_KEY = "ww_bundle_hist_v1";
    const LONG_MAX = 3, SHORT_MAX = 5;

    function getBundleHist() {
      try {
        const o = JSON.parse(localStorage.getItem(BUNDLE_KEY) || '{"long":[],"short":[]}');
        return { long: Array.isArray(o.long) ? o.long : [], short: Array.isArray(o.short) ? o.short : [] };
      } catch (e) { return { long: [], short: [] }; }
    }
    function setBundleHist(o) {
      for (const cap of [1, 0.5, 0.25]) {
        try {
          const t = {
            long: o.long.slice(0, Math.max(1, Math.floor(LONG_MAX * cap))),
            short: o.short.slice(0, Math.max(1, Math.floor(SHORT_MAX * cap))),
          };
          localStorage.setItem(BUNDLE_KEY, JSON.stringify(t));
          return true;
        } catch (e) { /* 配额不足 -> 缩减后重试 */ }
      }
      return false;
    }
    // 把「当前所有源文件」打成一份快照
    function snapshotAllSources() {
      const files = {};
      for (const n in DATA_FILES) {
        try {
          const txt = serializeDataFile(n);
          if (txt != null) files[n] = txt;
        } catch (e) { }
      }
      // 也把配方/方案状态一并存（便于完整还原场景）
      return {
        files, plans: (typeof PLANS !== "undefined" ? JSON.parse(JSON.stringify(PLANS)) : null),
        curPlan: (typeof CUR_PLAN !== "undefined" ? CUR_PLAN : null)
      };
    }
    // 压入整包历史（reason 仅作说明）
    function pushBundleHistory(reason) {
      const snap = snapshotAllSources();
      const item = {
        ts: Date.now(), reason: reason || "", nFiles: Object.keys(snap.files).length,
        size: JSON.stringify(snap).length, snap
      };
      const h = getBundleHist();
      h.short.unshift(item);
      h.short = h.short.slice(0, SHORT_MAX);
      const ok = setBundleHist(h);
      if (!ok) console.warn("[bundle] 整包历史保存失败（配额不足）");
      return ok;
    }
    // 历史项 -> 提升为长久（占用长久名额）
    function promoteBundle(idx) {
      const h = getBundleHist();
      const it = h.short[idx];
      if (!it) { alert("该版本不存在"); return; }
      if (h.long.length >= LONG_MAX && !confirm("长久历史已满 " + LONG_MAX + " 条，替换最旧的一条？")) return;
      h.short.splice(idx, 1);
      h.long.unshift(it);
      h.long = h.long.slice(0, LONG_MAX);
      setBundleHist(h); renderSrcHistory();
    }
    function deleteBundle(scope, idx) {
      const h = getBundleHist();
      h[scope].splice(idx, 1);
      setBundleHist(h); renderSrcHistory();
    }
    // 回滚整包：把快照里的所有源文件写回（直写或下载）
    async function rollbackBundle(scope, idx) {
      const h = getBundleHist();
      const it = h[scope][idx];
      if (!it) { alert("该版本不存在"); return; }
      if (!confirm("回滚到 " + new Date(it.ts).toLocaleString("zh-CN") + " ？（当前状态也会先备份）")) return;
      pushBundleHistory("回滚前自动备份");
      const files = it.snap.files || {};
      const names = Object.keys(files);
      if (!names.length) { alert("该快照没有源文件内容"); return; }
      // 先写内存
      for (const n of names) {
        const r = evalDataFileText(files[n]);
        if (r && r.vars) { for (const g in r.vars) { try { window[g] = r.vars[g]; } catch (e) { } } }
      }
      if (canWriteDirectly()) {
        for (const n of names) {
          const blob = new Blob([files[n]], { type: "text/javascript;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = n;
          document.body.appendChild(a); a.click();
          setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1200);
        }
        alert("已回滚 " + names.length + " 个文件（已生成下载，覆盖到 data/ 后刷新生效）");
      } else {
        for (const n of names) {
          const blob = new Blob([files[n]], { type: "text/javascript;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = n;
          document.body.appendChild(a); a.click();
          setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1200);
        }
        alert("已回滚 " + names.length + " 个文件（已生成下载，覆盖到 data/ 后刷新）");
      }
      renderSrcEdit();
      try { recalc(); } catch (e) { }
    }
    function showSrcHistory() { if (isMobile()) { mobileBlocked(); return; } renderSrcHistory(); }

    function renderSrcHistory() {
      const h = getBundleHist();
      const box = document.getElementById("srcHistBody");
      const ttl = document.getElementById("srcHistTitle");
      if (!box) return;
      if (ttl) ttl.textContent = "编辑历史（整包）· 长久 " + h.long.length + "/" + LONG_MAX
        + " ｜ 暂时 " + h.short.length + "/" + SHORT_MAX;
      const row = (scope, x, i, isLong) =>
        `<tr><td>${isLong ? "🟡 长久" : "⚪ 暂时"} #${i + 1}</td>
      <td>${new Date(x.ts).toLocaleString("zh-CN")}</td>
      <td>${x.nFiles} 个文件 · ${(x.size / 1024).toFixed(1)} KB</td>
      <td style="color:#9aa9bd">${x.reason || ""}</td>
      <td style="white-space:nowrap">
        <button class="echo-add" onclick="rollbackBundle('${scope}',${i})">回滚到此版</button>
        ${isLong ? "" : `<button class="echo-add" onclick="promoteBundle(${i})">存为长久</button>`}
        <button class="echo-add" onclick="deleteBundle('${scope}',${i})">删除</button>
      </td></tr>`;
      const body = h.long.map((x, i) => row("long", x, i, true)).join("")
        + h.short.map((x, i) => row("short", x, i, false)).join("");
      box.innerHTML = (body
        ? `<table class="m-table"><thead><tr><th style="width:90px">类型</th><th>时间</th><th>内容</th><th>说明</th><th style="width:280px"></th></tr></thead><tbody>${body}</tbody></table>`
        : '<div style="color:#9aa9bd;padding:12px">暂无历史。点「保存修改」后会自动生成整包备份。</div>')
        + `<div style="font-size:11px;color:var(--txt3);margin-top:8px">
        整包历史 = 保存时把 <b>全部源 js</b>（${Object.keys(DATA_FILES).length} 个文件）打成一份快照。
        长久最多 ${LONG_MAX} 条、暂时最多 ${SHORT_MAX} 条（超出滚动挤出）。</div>`;
      document.getElementById("srcHistModal").classList.add("open");
    }
    function closeSrcHistory() {
      const m = document.getElementById("srcHistModal");
      if (m) m.classList.remove("open");
    }

    // ============================================================
    //  【源数据导入】要求4
    //    ① 各源文件「单独导入」：每个文件一个入口 + 格式校验
    //    ② 单个条目导入：单个角色 / 声骸套装 / 声骸 / 武器（粘贴或上传 JSON，校验后追加/覆盖）
    // ============================================================
    const IMP_KINDS = [
      {
        k: "skill", t: "角色技能", keyField: "name", needChr: true,
        pick: true, hint: "单个技能条目（{ ... }）"
      },
      { k: "set", t: "声骸套装", keyField: "name", pick: false, hint: "单个套装条目（{ id, name, p2, p5 … }）" },
      { k: "echo4c", t: "首位声骸4C", keyField: "name", pick: false, hint: "单个 4C 声骸条目" },
      { k: "echo3c", t: "首位声骸3C", keyField: "name", pick: false, hint: "单个 3C 声骸条目" },
      { k: "weapon", t: "武器", keyField: "n", pick: false, hint: "单把武器条目（{ n, t, s, w, reso … }）" },
    ];

    // ---------- 格式校验 ----------
    function validateDataFileText(name, text) {
      const errs = [];
      if (typeof text !== "string" || !text.trim()) return { ok: false, errs: ["内容为空"] };
      const cfg = DATA_FILES[name];
      if (!cfg) return { ok: false, errs: ["文件名不在 DATA_FILES 清单：" + name] };
      const r = evalDataFileText(text);
      if (r.err) return { ok: false, errs: ["JS 语法错误：" + r.err] };
      const got = r.vars || {};
      const gotNames = Object.keys(got);
      if (!gotNames.length) return { ok: false, errs: ["未解析到该文件应有的任何变量（应形如 window.XXX = …）"] };
      // 该文件"应有"的变量
      const want = cfg.vars().map(p => p[0]);
      const missing = want.filter(g => !(g in got));
      const extra = gotNames.filter(g => !want.includes(g));
      for (const g of missing) errs.push("缺少变量：" + g);
      for (const g of extra) errs.push("多出未知变量（已忽略）：" + g);
      // 结构校验：必须是数组或对象
      for (const g of gotNames) {
        const v = got[g];
        if (v == null || (typeof v !== "object")) errs.push(g + " 不是数组/对象");
      }
      // 关键字段抽样：技能/套装/声骸需有 name；武器需有 n
      for (const g of gotNames) {
        const v = got[g];
        if (Array.isArray(v)) {
          const key = (name.indexOf("武器") >= 0) ? "n" : "name";
          const bad = v.filter(x => !x || typeof x !== "object" || !(key in x));
          if (bad.length) errs.push(`${g}：${bad.length}/${v.length} 条缺少 ${key}`);
        }
      }
      const fatal = errs.filter(e => e.indexOf("已忽略") < 0);
      return { ok: fatal.length === 0, errs, vars: gotNames, warn: extra };
    }
    // 单个条目校验
    function validateEntry(kind, obj) {
      const errs = [];
      const cfg = IMP_KINDS.find(x => x.k === kind);
      if (!cfg) return { ok: false, errs: ["未知类型"] };
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, errs: ["必须是一个对象 { }"] };
      const kf = cfg.keyField;
      if (!obj[kf]) errs.push(`缺少关键字段 ${kf}`);
      if (kind === "weapon") {
        if (obj.t && ["臂铠", "迅刀", "佩枪", "长刃", "音感仪"].indexOf(obj.t) < 0) errs.push("武器类型 t 非法：" + obj.t);
        if (obj.s && [3, 4, 5].indexOf(+obj.s) < 0) errs.push("星级 s 应为 3/4/5");
        if (obj.w != null && (isNaN(+obj.w) || +obj.w <= 0)) errs.push("白值 w 应为正数");
      }
      if (kind === "skill" && obj.mult != null && isNaN(+obj.mult)) errs.push("倍率 mult 应为数字");
      return { ok: errs.length === 0, errs };
    }
    // 添加/覆盖单个条目（按 keyField 匹配；存在则覆盖，否则追加）
    function importEntry(kind, obj, chrName) {
      const cfg = IMP_KINDS.find(x => x.k === kind);
      const kf = cfg.keyField;
      let arr = (kind === "skill") ? skillLibOf(srcChrKey(chrName) || chrName) : srcLibOf(kind, null);
      if (!arr) return { err: "目标源库不可用（技能需先选角色）" };
      const i = arr.findIndex(x => x && x[kf] === obj[kf]);
      const action = i >= 0 ? "覆盖" : "追加";
      if (i >= 0) arr[i] = obj; else arr.push(obj);
      return { action, arr, idx: (i >= 0 ? i : arr.length - 1) };
    }

    function renderSrcImp() {
      const _el0 = document.getElementById("srcImpBody");
      if (isMobile()) { if (_el0) _el0.innerHTML = mobileNoticeHtml(); return; }
      const el = document.getElementById("srcImpBody");
      if (!el) return;
      const fileRows = Object.keys(DATA_FILES).map(n =>
        `<tr><td><b>${n}</b></td><td style="color:#9aa9bd;font-size:11px">${DATA_FILES[n].note}</td>
      <td><input type="file" accept=".js,application/javascript" style="font-size:11px"
        onchange="importSingleFile('${n}', this)"></td>
      <td id="impSt_${n.replace(/\\./g, "_")}" style="font-size:11px"></td></tr>`).join("");

      const kindOpts = IMP_KINDS.map(x => `<option value="${x.k}">${x.t}</option>`).join("");
      const chrOpts = srcChrList().map(n => `<option value="${n}">${n}</option>`).join("");

      el.innerHTML = `
    <div style="font-size:12px;color:var(--txt3);margin-bottom:6px">
      <b>A. 单独导入源文件</b>　导入前会校验：JS 语法、变量名、条目关键字段（不通过不会写入）
    </div>
    <table class="m-table" style="margin-bottom:14px">
      <thead><tr><th style="width:160px">源文件</th><th>说明</th><th style="width:230px">选择文件</th><th style="width:200px">结果</th></tr></thead>
      <tbody>${fileRows}</tbody>
    </table>

    <div style="font-size:12px;color:var(--txt3);margin-bottom:6px">
      <b>B. 导入单个条目</b>　粘贴一个 { } 的 JSON（或用“载入现有条目”做模板），校验后追加或覆盖
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:6px">
      <label style="font-size:12px;color:var(--txt3)">类型：</label>
      <select id="impKindSel" onchange="impRefreshEntryUI()">${kindOpts}</select>
      <label style="font-size:12px;color:var(--txt3)">角色（技能）：</label>
      <select id="impChrSel">${chrOpts}</select>
      <button class="echo-add" onclick="impLoadTemplate()">📄 载入现有条目作模板</button>
      <button class="echo-add" onclick="impApplyEntry()" style="background:var(--gold);color:#1a1206;font-weight:700">📥 校验并导入</button>
      <input type="file" accept=".json,.js,application/json,text/javascript" style="font-size:11px"
        onchange="impLoadEntryFile(this)">
      <span id="impEntryHint" style="font-size:11px;color:var(--txt3)"></span>
    </div>
    <textarea id="impEntryText" rows="9" style="width:100%;font-family:monospace;font-size:12px"
      placeholder='例：{"code":"a1","name":"普攻·示例","type":"普攻","mult":100}'></textarea>
    <div id="impEntrySt" style="font-size:12px;margin-top:6px"></div>`;
      impRefreshEntryUI();
    }
    function impRefreshEntryUI() {
      const k = (document.getElementById("impKindSel") || {}).value || "skill";
      const cfg = IMP_KINDS.find(x => x.k === k) || IMP_KINDS[0];
      const hint = document.getElementById("impEntryHint");
      if (hint) hint.textContent = cfg.hint + "　关键字段：" + cfg.keyField;
      const cs = document.getElementById("impChrSel");
      if (cs) cs.disabled = !cfg.needChr;
    }
    function impLoadEntryFile(inp) {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { document.getElementById("impEntryText").value = String(rd.result || ""); inp.value = ""; };
      rd.readAsText(f);
    }
    function impLoadTemplate() {
      if (isMobile()) { mobileBlocked(); return; }
      const k = (document.getElementById("impKindSel") || {}).value || "skill";
      const cs = document.getElementById("impChrSel");
      let arr = (k === "skill") ? skillLibOf(srcChrKey(cs ? cs.value : "") || (cs ? cs.value : "")) : srcLibOf(k, null);
      if (!arr || !arr.length) { alert("该源库暂无条目可作模板"); return; }
      document.getElementById("impEntryText").value = JSON.stringify(arr[0], null, 1);
    }
    function impApplyEntry() {
      if (isMobile()) { mobileBlocked(); return; }
      const k = (document.getElementById("impKindSel") || {}).value || "skill";
      const cs = document.getElementById("impChrSel");
      const chName = cs ? cs.value : "";
      const txt = (document.getElementById("impEntryText") || {}).value || "";
      const st = document.getElementById("impEntrySt");
      let obj;
      try { obj = JSON.parse(txt); }
      catch (e) { if (st) st.innerHTML = '<span style="color:#e8646a">✕ JSON 解析失败：' + e.message + "</span>"; return; }
      const v = validateEntry(k, obj);
      if (!v.ok) {
        if (st) st.innerHTML = '<span style="color:#e8646a">✕ 校验未通过：<br>· ' + v.errs.join("<br>· ") + "</span>";
        return;
      }
      if (k === "skill" && !skillLibOf(srcChrKey(chName) || chName)) {
        if (st) st.innerHTML = '<span style="color:#e8646a">✕ 该角色的技能源库不可用（可能只在运行时内存）</span>';
        return;
      }
      pushBundleHistory("导入单条目（" + k + "）");           // 落库前整包备份
      const r = importEntry(k, obj, chName);
      if (r.err) { if (st) st.innerHTML = '<span style="color:#e8646a">✕ ' + r.err + "</span>"; return; }
      if (st) st.innerHTML = '<span style="color:#6ee7a8">✓ 已' + r.action
        + '（第 ' + (r.idx + 1) + ' 条：' + (obj[IMP_KINDS.find(x => x.k === k).keyField]) + '）</span>';
      try { renderSrcEdit(); } catch (e) { }
      try { renderAxisTable(); recalc(); } catch (e) { }
    }
    // 单独导入一个源文件（带格式校验）
    async function importSingleFile(name, inp) {
      if (isMobile()) { mobileBlocked(); return; }
      const f = inp.files && inp.files[0];
      const st = document.getElementById("impSt_" + name.replace(/\\./g, "_"));
      const say = (html) => { if (st) st.innerHTML = html; };
      if (!f) { say(""); return; }
      let text;
      try { text = await f.text(); } catch (e) { say('<span style="color:#e8646a">✕ 读取失败</span>'); inp.value = ""; return; }
      const v = validateDataFileText(name, text);
      if (!v.ok) {
        say('<span style="color:#e8646a">✕ 格式不符<br>· ' + v.errs.slice(0, 4).join("<br>· ")
          + (v.errs.length > 4 ? "<br>…共 " + v.errs.length + " 项" : "") + "</span>");
        alert("「" + name + "」格式校验未通过，未导入：\\n· " + v.errs.join("\\n· "));
        inp.value = ""; return;
      }
      if (!confirm("「" + name + "」格式校验通过（变量：" + v.vars.join(", ") + "）。\\n确定导入并覆盖内存数据？（会先整包备份）")) {
        inp.value = ""; say(""); return;
      }
      pushBundleHistory("导入源文件（" + name + "）");        // 整包备份
      const r = evalDataFileText(text);
      for (const g in r.vars) { try { window[g] = r.vars[g]; } catch (e) { } }
      say('<span style="color:#6ee7a8">✓ 已导入 ' + v.vars.join(", ") + "</span>");
      inp.value = "";
      try { renderSrcEdit(); } catch (e) { }
      try { renderAxisTable(); recalc(); } catch (e) { }
      alert("「" + name + "」已导入（" + v.vars.join(", ") + "）。\\n"
        + (v.warn && v.warn.length ? "注意：忽略了未知变量 " + v.warn.join(", ") + "\\n" : "")
        + "如需写回 data/ 请刷新后于「源数据修改」保存。");
    }

    // 变量白名单（只允许覆盖这些 window.* 变量）
    function importVarWhitelist() {
      const m = {};
      for (const n in DATA_FILES) { for (const pair of DATA_FILES[n].vars()) m[pair[0]] = n; }
      return m;
    }
    // 把文本求值为一个隔离的 window（只取白名单变量）
    function evalDataFileText(text) {
      const wl = importVarWhitelist();
      const fake = {};
      try {
        (new Function("window", text))(fake);
      } catch (e) {
        return { err: "语法错误：" + e.message };
      }
      const got = {};
      for (const k in fake) { if (wl[k]) got[k] = fake[k]; }
      return { vars: got };
    }
    // ---- 主流程 ----
    function recalc() {
      if (typeof renderHarmPanel === "function") renderHarmPanel();
      const axis = currentAxis();
      const res = runSimulation(axis);
      LAST_RES = res;
      if (calcStep > res.hits.length) calcStep = res.hits.length || 1;
      const ag = aggregate(res.hits);
      // 异常效应自身伤害（独立公式）计入总伤害（res.cum 是 KPI/占比的统一口径）
      if (res.effTotal) {
        res.cum += res.effTotal;
        // cumSeries 的元素是 {t, cum} 对象（见 TL.record）。这里必须加在 cum 上：
        // 旧写法 `map(v => v + res.effTotal)` 会把对象和数字相加 → 变成字符串 "[object Object]12345"
        // → renderCum 拿到的点是 [undefined, NaN]，ECharts 画不出线，累计曲线就整块消失。
        if (res.cumSeries) res.cumSeries = res.cumSeries.map(p => ({ t: p.t, cum: p.cum + res.effTotal }));
        ag.total = (ag.total || 0) + res.effTotal;
        ag.effTotal = res.effTotal;
      }
      const zanDmg = res.hits.filter(h => h.chr === (TEAM.main || "zan")).reduce((s, h) => s + h.dmg, 0);
      ag.zanPct = res.cum > 0 ? (zanDmg / res.cum * 100).toFixed(1) : "0.0";
      renderEchoPanel();
      renderWeaponPanel();
      renderSetPanel();
      renderPlanBar();
      renderTeamBar();
      renderAxisLegend();
      restoreAxisFold();
      buildCalcSheet();
      renderKPI(res, ag);
      renderCum(res);
      renderPies(ag);
      if (typeof renderHarmPanel === "function") renderHarmPanel();   // 回填「本次轴」偏谐值槽读数（LAST_RES 已更新）
      const maxT = axis.length ? axis[axis.length - 1].t : 30;
      saveState();          // P2：每次重算后节流写档（400ms）
    }

    // 初始化：优先恢复上次保存的状态；无存档才载入默认方案
    if (!loadState()) loadDefaultAxis();
    BOOTED = true;
    saveState(true);
    window.addEventListener("resize", () => {
      if (cumChart) cumChart.resize();
      if (chrChart) chrChart.resize();
      if (typeChart) typeChart.resize();
      if (elemChart) elemChart.resize();
    });

    /* ==================== 模块导航（左上角抽屉） ==================== */
    const NAV_MODULES = [
      {
        grp: "战斗", items: [
          { id: "secAxis", t: "输出轴", d: "时间线" },
          { id: "kpiArea", t: "伤害总览", d: "KPI" },
        ]
      },
      {
        grp: "配置", items: [
          { id: "secEcho", t: "声骸配置", d: "主副词条" },
          { id: "secWeapon", t: "武器", d: "白值·谐振" },
          { id: "secSet", t: "声骸套装", d: "2/5件套" },
        ]
      },
      {
        grp: "分析", items: [
          { id: "secCalc", t: "配装计算说明书", d: "实时推导" },
          { id: "secCum", t: "累计伤害曲线", d: "随时间" },
          { id: "secPies", t: "伤害构型", d: "三类饼图" },
        ]
      },
      {
        grp: "源数据", items: [
          { id: "secSrcEdit", t: "源数据修改", d: "全字段编辑" },
          { id: "secSrcImp", t: "源数据导入", d: "校验·单独导入" },
        ]
      },
      {
        grp: "系统", items: [
          { id: "secNotes", t: "说明与口径", d: "简写对照" },
        ]
      },
    ];
    const NAV_FLAT = NAV_MODULES.reduce((a, g) => a.concat(g.items), []);
    let navLock = false, navLockT = 0;

    function renderNav() {
      const box = document.getElementById("navBody");
      if (!box) return;
      box.innerHTML = NAV_MODULES.map(g =>
        '<div class="nav-grp">' + g.grp + '</div>' +
        g.items.map(it =>
          '<div class="nav-item" data-target="' + it.id + '" onclick="navGoto(\'' + it.id + '\')">' +
          it.t + '<span class="n-d">' + it.d + '</span></div>'
        ).join("")
      ).join("");
      navSetActive(navCurrentId());
    }

    function navSetActive(id) {
      const box = document.getElementById("navBody");
      if (box) Array.prototype.forEach.call(box.querySelectorAll(".nav-item"), function (el) {
        el.classList.toggle("active", el.dataset.target === id);
      });
      const m = NAV_FLAT.filter(function (x) { return x.id === id; })[0];
      const cm = document.getElementById("curMod");
      if (cm && m) cm.textContent = m.t;
    }

    function navCurrentId() {
      const bar = document.querySelector(".topbar");
      const line = (bar ? bar.offsetHeight : 60) + 10;
      // 取「已越过判定线、且位置最靠下」的模块（不依赖 NAV_MODULES 的书写顺序，
      // 因为导航按语义分组，与页面 DOM 顺序未必一致）
      let cur = "", best = -Infinity;
      for (let i = 0; i < NAV_FLAT.length; i++) {
        const el = document.getElementById(NAV_FLAT[i].id);
        if (!el) continue;
        const t = el.getBoundingClientRect().top;
        if (t <= line && t > best) { best = t; cur = NAV_FLAT[i].id; }
      }
      if (!cur) cur = NAV_FLAT[0].id;
      // 贴底兜底：页面已到底时，改选「判定线以下可见高度最大」的模块，
      // 否则末尾矮模块会互相错位（明明在看「数据文件」却高亮成「说明与口径」）
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 8) {
        let vb = -Infinity, vid = cur;
        for (let i = 0; i < NAV_FLAT.length; i++) {
          const el = document.getElementById(NAV_FLAT[i].id);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          const vis = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, line);
          if (vis > vb) { vb = vis; vid = NAV_FLAT[i].id; }
        }
        cur = vid;
      }
      return cur;
    }

    function navOpen() {
      const d = document.getElementById("navDrawer"), m = document.getElementById("navMask");
      if (d) d.classList.add("on");
      if (m) m.classList.add("on");
      document.body.style.overflow = "hidden";
    }
    function navClose() {
      const d = document.getElementById("navDrawer"), m = document.getElementById("navMask");
      if (d) d.classList.remove("on");
      if (m) m.classList.remove("on");
      document.body.style.overflow = "";
    }
    function navGoto(id) {
      const el = document.getElementById(id);
      if (!el) return;
      const bar = document.querySelector(".topbar");
      const off = (bar ? bar.offsetHeight : 60) + 12;
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - off);
      navLock = true; navSetActive(id);
      el.classList.remove("nav-flash"); void el.offsetWidth; el.classList.add("nav-flash");
      window.scrollTo({ top: top, behavior: "smooth" });
      if (window.matchMedia("(max-width:640px)").matches) navClose();
      // 锁到「滚动真正停下」为止，避免平滑动画途中被联动高亮抢走
      clearInterval(navLockT);
      let last = -1, still = 0;
      navLockT = setInterval(function () {
        const y = window.scrollY;
        if (Math.abs(y - last) < 1) { still++; } else { still = 0; }
        last = y;
        if (still >= 3 || y >= document.documentElement.scrollHeight - window.innerHeight - 2) {
          clearInterval(navLockT);
          navLock = false;
          navUpdateActive();
        }
      }, 90);
    }
    function navUpdateActive() {
      if (navLock) return;
      navSetActive(navCurrentId());
    }
    function initNav() {
      renderNav();
      try { renderSrcEdit(); } catch (e) { console.warn(e); }
      try { renderSrcImp(); } catch (e) { console.warn(e); }
      let lastTick = 0, pend = 0, lastY = -1;
      function tick() {
        lastTick = Date.now();
        const tt = document.getElementById("toTop");
        if (tt) tt.classList.toggle("on", window.scrollY > 420);
        navUpdateActive();
      }
      function onScroll() {
        const now = Date.now();
        if (now - lastTick > 80) { clearTimeout(pend); tick(); }
        else { clearTimeout(pend); pend = setTimeout(tick, 90); }
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", navUpdateActive);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") navClose(); });
      // 兜底：惯性滚动等场景下 scroll 事件可能稀疏，按「位置变了才重算」低频补扫
      setInterval(function () {
        if (window.scrollY !== lastY) { lastY = window.scrollY; tick(); }
      }, 250);
      tick();
    }
    initNav();
    applyFold();          // 恢复各模块的折叠状态（localStorage）
  