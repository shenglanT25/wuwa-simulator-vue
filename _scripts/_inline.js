
    // ============================================================
    // 一、数据层
    // ============================================================
    // 角色基础面板（90级，来自角色档案）
    // v369（双键统一）：CHARS 用 Proxy 包一层，让「拼音键」与「中文名键」指向**同一个对象**。
    //   背景：DATA_CHARS 里 10 个角色是拼音键（zan/fei/…），ensureChar 按中文名注册时会另建一条
    //   中文键；两条键各自是独立对象，`effects` / `jxResp` / `harmResp` 等字段会一边有一边没有
    //   → 同一个角色换个写法算出来的数字就不一样（详见 机制交流\37-双键统一报告.md）。
    //   归一化入口 = canonKey()（定义在 chrCN 旁边）：拼音键优先，中文名只用于显示与声明表。
    const CHARS_SRC = window.DATA_CHARS;   // 只读源文件（仍是唯一数据源，只被读，不被改）
    const CHARS = new Proxy(CHARS_SRC, {
      get: function (t, k) {
        if (typeof k !== "string") return t[k];
        if (k in t) return t[k];
        var c = canonKey(k);
        return (c !== k && (c in t)) ? t[c] : t[k];
      },
      set: function (t, k, v) {
        if (typeof k !== "string") { t[k] = v; return true; }
        t[canonKey(k)] = v; return true;
      },
      has: function (t, k) {
        if (typeof k !== "string") return k in t;
        return (k in t) || (canonKey(k) in t);
      },
      deleteProperty: function (t, k) {
        if (typeof k !== "string") { delete t[k]; return true; }
        delete t[canonKey(k)]; return true;
      }
    });
    // 基础攻击 = 角色90级白值 + 武器90级白值（数据来源：鸣潮wiki目录 角色/武器档案）
    // zan 438+588=1026 ｜ fei 420+500=920 ｜ shou 350+412.5=762.5
    // 基础攻击改为动态计算：whiteAtkOf(chr) = CHARS[chr].atk + wpOf(chr).white（换武器实时变化）
    const CHAR_TAG = window.DATA_CHAR_TAG;   // v447 单一来源：data\枚举-声骸.js（改前实测逐字等值；原手写副本已摘）

    // ============================================================
    // 配队槽位（可自由切换 主C / 副C1 / 副C2）
    // ============================================================
    // ★ v421 迁移批 4-7：默认队伍从 `data\方案-预设.js` 的 `window.DATA_TEAM` 读（**拷贝一份再用**）：
    //   界面切槽 / 应用方案改的是引擎里这份，不回写数据表；要改「启动时的默认三人」就改数据。
    const TEAM = Object.assign({}, window.DATA_TEAM || { main: "zan", sub1: "shou", sub2: "fei" });
    const ROLE_LABEL = window.DATA_ROLE_LABEL;   // v447 单一来源：data\枚举-声骸.js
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
    const SUB_DEFAULT_TIER = window.DATA_SUB_DEFAULT_TIER;  // v447 单一来源；默认 ⑦档（对齐 Excel 口径：暴40 / 爆80 / 攻20 / 技能30）
    const SUB_FIX_ATK = window.DATA_SUB_FIX_ATK;      // v447 单一来源；固定攻击的旧口径默认值（老配置没写档位时按 50 算，保持数字不变）
    // 副词条种类（数值由档位决定）
    const ECHO_SUB = window.DATA_ECHO_SUB;   // 只读源文件

    const ECHO_SLOT_COUNT = 5;      // 固定 5 个声骸槽
    const ECHO_STAR_MAX = 12;      // 总星数上限
    const STAR_OPTIONS = [1, 3, 4];   // 游戏里没有 2C，只有 1/3/4
    const STAR_SECOND_MAIN = { 1: { atk: 0, hp: 2280 }, 3: { atk: 100, hp: 0 }, 4: { atk: 150, hp: 0 } };
    const STAR_LABEL = { 1: "1★", 3: "3★", 4: "4★" };

    function mainPoolOf(star) { return star === 4 ? ECHO_MAIN.c4 : (star === 3 ? ECHO_MAIN.c3 : ECHO_MAIN.c1); }
    function mainStatOf(star, key) { return (mainPoolOf(star) || []).find(x => x.k === key) || null; }
    /* v586：主词条数值的唯一显示口径 —— 整数不带小数（18% / 30%），非整数保留一位（22.8% / 41.8% / 26.4%）。
       为什么不能继续用 toFixed(0)：4C 治疗加成 26.4% 会显示成「26%」、3C 防御 38%+4C 防御 41.8% 会撞成「42%」，
       而界面上这一个数字就是用户核对的依据（D434）。 */
    function mainValTxt(v) {
      const n = +((Number(v) || 0) * 100).toFixed(4);
      return (Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(1)) + "%";
    }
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
      if (k === "防御固定") return T.defFlat;
      if (k === "共鸣效率") return T.er;
      if (k === "生命固定") return T.hpFlat;
      if (k === "攻击固定") {
        const v = SUB_ATK_FLAT[(tier || 0) - 1];
        return (v === undefined) ? SUB_FIX_ATK : v;
      }
      if (k && k.endsWith("增伤")) return T.skill;
      return 0;
    }
    // 该词条有多少档（固定攻击/固定防御 4 档，其余 8 档）
    function subTierCount(k) { return (k === "攻击固定" || k === "防御固定") ? SUB_ATK_FLAT.length : SUB_TIERS.length; }
    // 某词条的档位显示文案
    function subTierLabel(k, n) {
      if (k === "攻击固定" || k === "生命固定" || k === "防御固定") return "+" + subValue(k, n);
      const T = SUB_TIERS[n - 1];
      return T.n + " " + ((subValue(k, n) || 0) * 100).toFixed(1) + "%";
    }
    // 旧常量保留给「源数据修改」导出用；计算已改为按槽星级逐槽累加（见 echoBonus）
    const ECHO_FIX_ATK = window.DATA_ECHO_FIX_ATK; // v447 单一来源；标准配装第二主条合计 = 4★150 + 3★100×2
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
      const ck = canonKey(chr);                           // v369：拼音键优先（ECHO_4C 只有拼音键）
      if (ECHO_4C[ck]) return ck;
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
      // v369：武器表（DEF_WN/WEAPONS）历史上也是两套键（8 个拼音 + 心/锁暝/爱弥斯/琳奈/陆·赫斯 中文）
      //   → 先按 canonKey 取，再退回原写法，保证「清宵」与「qing」拿到同一把武器。
      const base = WEAPONS[canonKey(chr)] || WEAPONS[chr] || {};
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
        er: w.k === "er" ? w.v : 0,          // v366：副词条「共鸣效率」→ 面板 ER（panelEROf）
        reso: w.reso || w.r || {},     // 新库字段 reso；兼容旧 r
        desc: `${w.s}★ ${wt} · 副词条 ${SUBNAME[w.k] || w.k} +${(w.v * 100).toFixed(1)}%（谐振按档案解析）`
      };
    }
    // ★ v386 B10（白芷）：治疗量累计器（D1 口径 —— 治疗不进伤害/不进 KPI，只做事件与数值累计）
    //   数据侧写法：技能上 `heal:{flat, lifePct}` = 原文「治疗量 X + 生命上限 Y%」的两段；
    //   `heal.ticks`（v392）= 原文「每 N 秒一跳 × 持续 M 秒」的跳数（白芷 延1 = 10 跳），缺字段 = 1 跳；
    //   引擎侧：在 Engine.Damage.hit 里用**与 scale:"life" 完全相同**的生命面板算每跳并乘跳数，
    //   由 runSimulation 每次开跑清零、结果里以 `healTotal:{角色名: 累计量}` / `healJumps:{角色名: 跳数}` 返回。
    const HEAL_ACC = new Map();
    const HEAL_JUMPS = new Map();
    function healAccAdd(chrName, v, jumps) {
      // v393：治疗量可以是 0（原文按「攻击%」结算、引擎 heal 只有固定值/生命% 两条通路，如守岸人 r01），
      //   但**跳数仍然要记** —— 否则「每 3 秒 1 跳 × 30 秒」这类持续治疗在诊断里会显示 0 跳。
      const _j = Number(jumps) || 1;
      if (!(v > 0) && _j <= 1) return;           // 无治疗量、也不是多跳 → 不记（与 v392 逐位一致）
      if (v > 0) HEAL_ACC.set(chrName, (HEAL_ACC.get(chrName) || 0) + v);
      HEAL_JUMPS.set(chrName, (HEAL_JUMPS.get(chrName) || 0) + _j);
    }

    // ★ v500（112 号 J-49）：`heal.chainMin` —— 「共鸣链 N 起才有的治疗」的唯一判据出处。
    //   来历：布兰特 C4「施放【火焰归亡曲】时，会回复附近队伍所有角色的生命值」（`1206.json` mingzuo[3]）
    //   ⇒ 治疗挂在 `a11`（共鸣回路·火焰归亡曲）上，但 `heal` 字段本身**没有链门**，不加门 = 0~3 链白吃。
    //   与既有 `healChain:[{chain,mul}]`（白芷 C4「治疗倍率提升20%」）是同一族的两个语义：
    //   那条改**量**、这条改**有没有**。返回值：`heal` 对象（可读）或 `null`（本链数下没有治疗）。
    //   ⚠ 五个读点全部走它（Cond 的「治疗」触发词 / Damage 的量累计 / triggerBuffs 的跳数窗 / utility 窗 / pair 窗），
    //     不写 `chainMin` 的技能返回**原对象本身** ⇒ 既有 29 条带 heal 的技能一位不变。
    function healLiveOf(sd, chr) {
      const h = (sd && sd.heal) ? sd.heal : null;
      if (!h) return null;
      // 布尔型 heal（= 「本技能造成治疗」的老写法）语义一字不动：没有 `chainMin` 可写，原样返回
      if (typeof h !== "object") return h;
      const cm = Number(h.chainMin) || 0;
      if (cm > 0) {
        const k = (chr === undefined || chr === null) ? "" : String(chr);
        const c = ((ECHO_CONFIG[k] || ECHO_CONFIG[chrCN(k)] || {}).chain || 0);
        if (!(Number(c) >= cm)) return null;
      }
      return h;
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
    // v369（双键统一）：字面量改名 *_SRC，外面用 Proxy 包成 ECHO_CONFIG。
    //   所有 `ECHO_CONFIG[任意写法]` 都经 canonKey 归一到同一个键，因此
    //   「面板按轴行 key 读、共鸣链按 BUFFS[].chr 读」不再可能读到两份不同的配置。
    //   本改动不删任何一方的数据：键仍在，只是比较口径唯一。
    // ★ v421 迁移批 4-7：**配装源表搬进 `data\方案-配装.js`**（`window.DATA_ECHO_CONFIG`，181 行 / 11 角色）。
    //   为什么必须登记进 `DATA_FILES`：它同时是 **P9 源数据写回**的目标 —— 界面上改声骸 5 槽 / 套装 / 首位 /
    //   专武精炼 / 默认共鸣链之后，「保存」要把它写回磁盘；不在清单里 = 改动只活在 localStorage，
    //   在清单里但全局没进 `vars()` = 保存会用空文本覆盖它。两条都已接线（见 DATA_FILES 的 `方案-配装.js`）。
    //   引擎侧只剩这一行读取 + 下面的 Proxy（canonKey 归一 / 空壳不许覆盖真面板的口径仍住引擎）。
    const ECHO_CONFIG_SRC = window.DATA_ECHO_CONFIG || {};
    // v369：配置对象的唯一入口（canonKey 归一 + 空壳不许覆盖真面板）
    const ECHO_CONFIG = new Proxy(ECHO_CONFIG_SRC, {
      get: function (t, k) {
        if (typeof k !== "string") return t[k];
        if (k in t) return t[k];
        var c = canonKey(k);
        return (c !== k && (c in t)) ? t[c] : t[k];
      },
      set: function (t, k, v) {
        if (typeof k !== "string") { t[k] = v; return true; }
        var c = canonKey(k);
        // 自动生成的空壳（ensureChar / buildDefaultEchoConfig，带 autoConfig:true）不许覆盖真面板：
        //   老存档里同时有 `zan`（手写）与 `赞妮`（空壳）两条键时，loadState 的写入顺序不该决定面板。
        if ((c in t) && v && v.autoConfig === true && !(t[c] && t[c].autoConfig === true)) return true;
        t[c] = v; return true;
      },
      has: function (t, k) {
        if (typeof k !== "string") return k in t;
        return (k in t) || (canonKey(k) in t);
      },
      deleteProperty: function (t, k) {
        if (typeof k !== "string") { delete t[k]; return true; }
        delete t[canonKey(k)]; return true;
      }
    });
    // ★ v416 迁移批 4-2：三把武器（zan / fei / 漂泊者-衍射）的**名字与精炼等级**全部搬进
    //   `data\角色-面板.js`（`DATA_DEFAULT_WEAPON` / `DATA_DEFAULT_WEAPON_LEVEL`）—— 名字与
    //   WEAPONS 的默认专武同名，所以这里只需要按数据把「精炼等级」写进 ECHO_CONFIG；
    //   `wpOf()` 拿到的仍是同一把武器、同一副词条、同一谐振阶（逐位等价，见 88 号 §4）。
    for (const _wk in (window.DATA_DEFAULT_WEAPON_LEVEL || {})) {
      if (ECHO_CONFIG[_wk]) ECHO_CONFIG[_wk].weapon = window.DATA_DEFAULT_WEAPON_LEVEL[_wk];
    }
    // ★ lane-z（C661）：冻结**仓库启动默认配装**。ECHO_CONFIG 是指向 DATA_ECHO_CONFIG 的 Proxy，
    //   应用方案快照会改写运行时对象；若直接拿它当“默认”，无 echo 的方案永远回不到干净状态。
    //   这里在一切方案/UI 操作之前深拷贝一份，只读；自动生成的空壳角色仍由 buildDefaultEchoConfig 现造。
    const ECHO_CONFIG_DEFAULT = JSON.parse(JSON.stringify(ECHO_CONFIG_SRC));
    // 角色的默认专武（只存名字，数据从 WEAPON_DB 取；"谁拿哪把"在 data\角色-面板.js 的 DATA_DEFAULT_WEAPON）
    const WEAPONS = (function () {
      const DEF_WN = window.DATA_DEFAULT_WEAPON || {};
      const o = {};
      const pick = (nm) => {
        for (const t in WEAPON_DB) {
          const w = (WEAPON_DB[t] || []).find(x => x.n === nm);
          if (w) return {
            name: w.n, type: t, star: w.s, white: w.w,
            crit: w.k === "crit" ? w.v : 0,
            cdm: w.k === "cdm" ? w.v : 0,
            atkPct: w.k === "atkStat" ? w.v : 0,
            er: w.k === "er" ? w.v : 0,          // v366：副词条「共鸣效率」→ 面板 ER（panelEROf）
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
    // ★ v421 迁移批 4-7：**声骸预设模板搬进 `data\方案-配装.js`**（`window.DATA_ECHO_PRESETS`，3 套）。
    //   `let` 是因为界面能新建/删除模板（`ECHO_PRESETS = ECHO_PRESETS.filter(...)` 会重新绑变量）；
    //   写回时 `DATA_FILES["方案-配装.js"].vars()` 读的是这个绑定本身 —— 所以每次保存拿到的都是**当前那份**。
    let ECHO_PRESETS = window.DATA_ECHO_PRESETS || [];

    // ============================================================
    // 技能知识库（完整段位 · Lv10 真实倍率，来自鸣潮Wiki数据/角色_Characters.json）
    // 每项: id(下拉值) / code(段位简写) / name / type(伤害类型·按技能) / elem(属性·按属性) / mult(倍率%) / tag
    // ============================================================
    // ============================================================
    // 技能库：由 ensureChar() 从源文件 data/角色-技能.js（DATA_SKILLS_DB）动态填充
    // 不再手写；技能 id 直接使用源文件的 code（各角色按各自命名，不做统一）
    // ============================================================
    const DATA_SKILLS_RAW = window.DATA_SKILLS || {};   // 已弃用（保留引用兼容）
    // v369（双键统一）：技能库同样会按「拼音键 / 中文名」两套名字被读（SKILLS['qing'] 与 SKILLS['清宵']），
    //   而 loadSkillsFor 只注册在调用时传进来的那个名字上 → 另一种写法会静默返回「没有技能」= 伤害 0。
    //   这里用 Proxy 让「另一种写法」也能取到同一份技能表（写仍写在传入的名字上，不改注册行为）。
    const SKILLS_SRC = {};                              // 由 ensureChar 填充
    const SKILLS = new Proxy(SKILLS_SRC, {
      get: function (t, k) {
        if (typeof k !== "string") return t[k];
        if (k in t) return t[k];
        var a = canonKey(k);
        if (a !== k && (a in t)) return t[a];
        var b = chrCN(k);
        if (b !== k && (b in t)) return t[b];
        return t[k];
      }
    });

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


    // ★ v416 迁移批 4-2：轴行搬进 `data\方案-预设.js` 的 `DATA_PRESET_AXES.jin`（48 行，逐行逐字搬家）。
    //   首行的「循环边界行」说明见数据文件头注释与 58 号报告 §3。
    const DEFAULT_AXIS_JIN = (window.DATA_PRESET_AXES || {}).jin || [];



    // 默认输出轴：赞菲守 27 秒循环（时间坐标，秒）—— 赞妮终夜轴按真实前后摇填写
    // 赞妮终夜轴(取消下劈, 段长3.667s): Z1出伤+0.4s / Z2左抡+0.867s / Z3右抡+2.733s / Z3下劈出伤+3.667s


    // ============================================================
    // 二、计算引擎
    // ============================================================
    // 防御区公式已内联到 Engine.Damage.hit（含武器破防），参数：(800+8×90) / [1592×(1−破防) + 800+8×90]

    // 伤害模型：对每个技能命中，取当前时刻所有生效 buff，叠加各乘区，得期望伤害

    // ★ v424 批 5-2（A1 · 97 号 §A1）：**「重新进战」伪技能行**
    //   背景：v422 已经能认「进战」这个时刻（`on:"enter"` 规则 + `seed.combatAt` 时刻表 + `icd` 记账），
    //   但那张时刻表只有测试 / 探针能填 —— 界面上一整条轴默认是「一场连续战斗、只在第 0 秒进一次战」，
    //   玩家真打多波次（深塔 / 深渊那种波与波之间重新进战）时模拟器算不出来。
    //   形态（97 号 §A1 的建议：不要单开输入框，用轴行）：
    //     · 轴行「技能」下拉里多一项 `[进战] 重新进战（多波次）`，选它 = 这一行把「进战时刻」记一笔；
    //     · 这一行**不产生任何命中**（不是技能，只是时刻标记），也不吃 buff / 不推进资源；
    //     · 没有这一行 = 时刻表仍然只有 `[0]` → **既有轴 / 基准卡 / 两条基线一位数字不动**（纯增量）。
    //   口径：`seed.combatAt` 与轴行「进战」**取并集**（测试/探针照旧可用 seed）。
    const ENTER_SKILL_ID = "进战";
    const ENTER_SKILL = {
      id: ENTER_SKILL_ID, code: ENTER_SKILL_ID, branch: "进战", name: "重新进战（多波次）",
      type: "—", elem: "—", mult: 0, hits: [0], tag: "enter", noBuff: true, pseudo: true,
      desc: "把这一行当作「又一次进入战斗状态」的时刻（不产生命中）。凡原文写「进入战斗状态时…」的机制"
        + "（心的 C1 补霆心域 50 层 / 每 12 秒一次等）都会在这个时刻重新判定一次。纯标记行：没有它就等于只在第 0 秒进战一次。",
    };


    function skillDef(chr, sid) {
      // ★ v424 批 5-2（A1）：伪技能「重新进战」—— 不是任何角色的技能，只做时刻标记
      if (String(sid) === ENTER_SKILL_ID) return ENTER_SKILL;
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

    // ★ J-47：`forNext.requireSkill` 的收件人匹配。只认技能 code/id 的 glob（`*` / `?`），
    //   不把伤害类型或施放类型混进来；缺省字段完全不走这里，既有 forNext 语义一位不动。
    function skillCodeMatches(sd, row, pattern) {
      const code = String((sd && (sd.code || sd.id)) || (row && row.skill) || "");
      const rx = new RegExp("^" + String(pattern).replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
      return rx.test(code);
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
         { atkPct, lifePct, flatLife, defPct, fixDef, elem, skill, crit, cdm, fixAtk, erPct, healPct }
       来源按顺序叠加：
         1. 5 个声骸槽主词条（mainStatOf）—— 含 v586 补齐的 防御% / 共鸣效率 / 治疗加成 三档
         2. 每槽第二主条（STAR_SECOND_MAIN：4★150攻/3★100攻/1★2280生命）
         3. 副词条（subValue；档位 SUB_TIERS）
         4. 套装 2 件（ECHOES.effect2）
         5. 套装 5 件（ECHOES.effect5，触发型不在这里）
         6. 首位声骸被动（first4cOf）
         7. 武器**副词条**（wpOf 的 crit/cdm/atkPct）
       ★ 武器谐振（reso[阶]）的**顶层属性不在这里**——v360 起统一由 weaponResoBuffs() 的
         `_pushTop` 产出（此前两边各算一遍 = 双算，见 机制交流\术语约定.md §10-11）。
       ★ 这里的结果会进 Engine.Damage.hit 的攻击/增伤/暴击区；
         套装 5 件的「触发型」buff 在 runSimulation 的 echoSetBuffs 里。
       ============================================================ */
    function echoBonus(chr, elem, type) {
      const cfg = echoCfg(chr);   // v369：canonKey 归一（同一角色拼音键/中文键读到同一份面板）
      const r = { atkPct: 0, lifePct: 0, flatLife: 0, defPct: 0, fixDef: 0, elem: 0, skill: 0, crit: 0, cdm: 0, fixAtk: 0, erPct: 0, healPct: 0 };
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
        else if (m.k === "防御%") r.defPct += m.v;            // v586：1C/3C/4C 防御% 主词条（进 scale:"def" 伤害与治疗 _defH）
        else if (m.k === "共鸣效率") r.erPct += m.v;          // v586：3C 共鸣效率主词条（喂 panelEROf → 所有 erConv 条目）
        else if (m.k === "治疗加成") r.healPct += m.v;        // v586：4C 治疗加成主词条 —— 只做展示（Wu 21:46 裁定，不乘治疗量）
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
          else if (k === "防御固定") r.fixDef += v;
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
      // 武器：**只算副词条**（白值在基础攻击区）。
      // ★ v360 修武器谐振顶层属性双算：reso[阶] 的顶层属性（atk/crit/cdm/deep/defIgnore/
      //   er/elem/skill/hp/def/res/skillE）此前这里算一遍、weaponResoBuffs 的
      //   `_pushTop` 又生成同值 buff 再算一遍 → 每条算两遍（详见 机制交流\术语约定.md §10-11）。
      //   现统一由 weaponResoBuffs() 单一口径产出（好处：⚙ 三态可开关、轴行诊断可见、
      //   加成明细表也只剩一处来源）；echoBonus 不再碰谐振顶层。
      const wp = (typeof wpOf === "function") ? wpOf(chr) : WEAPONS[chr];
      if (wp && cfg.weapon) {
        if (wp.cdm) r.cdm += wp.cdm;                          // 副词条爆伤
        if (wp.crit) r.crit += wp.crit;                       // 副词条暴击
        if (wp.atkPct) r.atkPct += wp.atkPct;                 // 副词条攻击%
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
          // ★ v430 未建模批 2（103 号 §9 批 2 · B9）：**「每层」效果的最大层数不再一律取满**
          //   `e.ly` = 该效果自己的层数上限（赫奕流明 14 / 千古洑流 2 / 云琅 5 …）；
          //   轴级输入 `weaponLy` = 「现在几层」：-1（默认）= 按各自上限 = 旧口径；0~n = min(上限, n)。
          //   ★ 只对**声明了 `ly` 的效果**缩放 —— 没写 `ly` 的效果不是「每层」型，层数输入不该动它
          //     （第一版写成 `Math.min(e.ly||1, cap)`，cap=0 时把「非层数型」效果也归零 → 整队武器加成消失）。
          const _lyCap = (typeof axisVal === "function") ? axisVal("weaponLy") : -1;
          const _lyMax = (e.ly || 0);
          const mult = (_lyMax > 0) ? ((_lyCap < 0) ? _lyMax : Math.max(0, Math.min(_lyMax, _lyCap))) : 1;
          const val = e.v * mult;
          if (!e.z) return;
          const keyOk = (e.k && e.k !== "ALL") ? e.k : null;
          const _sig = [e.z, val, e.k || "", e.dur || "", isTeam ? 1 : 0].join("|");
          const _prev = _effSeen.get(_sig);
          const _tt = trigToTypes(trig);
          // ★ v449（111 号 §6.1 · 最小修）：`trigKind:"cast"` = 该条原文写的是「**施放** X 时/后」，
          //   触发只认**施放类型**（见 Engine.Buff.isActive 的 `castOnly` 分支，判据同源 = `_castTypes`）。
          //   默认 false ⇒ 其余条目（含 8 条「造成 X 伤害时」口径）逐字不变。
          const _castOnly = (e.trigKind === "cast");
          if (_prev) {
            _prev.triggerTypes = Array.from(new Set((_prev.triggerTypes || []).concat(_tt)));
            if (_castOnly) _prev.castOnly = 1;      // 合并进来的任一条是施放口径 → 取更严的那一半
            return;
          }
          // 无 dur 的「普攻/重击」类：限制到该技能类型（如焰光裁定「普攻无视防御」）
          const _onlyTypes = (e.onlyTypes && e.onlyTypes.length) ? e.onlyTypes
            : ((!e.dur && (e.z === "defIgnore" || e.z === "skilldeep")) ? trigToTypes(trig) : null);
          // ★ v366：三种新触发/过滤写法（都是通用词，不认角色名）
          //   e.effect = "虚湮效应"   → 只在该效应被附加时触发（onEffect 指定效应名，替掉旧的「附加效应」通配）
          //   e.on     = ["offset:骇破·偏移", "effect:聚爆效应"]
          //                            → 「任一满足」触发（偏移≠异常效应，不能混进「附加效应」那条通路）
          //   e.el     = "热熔"        → 属性过滤（res/def/deep 等乘区也能按属性限定，不只 elem/elemdeep）
          //   e.pair   = {a:"霜渐效应", b:"heal", win:6}
          //                            → 双条件窗口：a 与 b 都还在 win 秒内才生效（栖霞饮露【染雪色】+【生漪】）
          const _elemT = e.el || ((e.z === "elem" || e.z === "elemdeep" || e.z === "res") ? keyOk : null);
          out.push({
            id: "wp:" + chr + ":" + i,
            owner: chr, team: isTeam, chr: chr,
            skill: trigToSkill(trig),
            onEffect: e.effect ? String(e.effect) : ((/附加效应/.test(trig)) ? "*" : null),
            onAny: (e.on && e.on.length) ? e.on.slice() : null,
            pairWin: e.pair || null,
            // ★ v433 未建模批 4（103 号 A11「窗口延长」原语）：`extend:{ cast, plus, max }` ——
            //   「施放 <cast> 时，该效果**延长 plus 秒**，最多 max 次」（原文：诸方玄枢「施放共鸣技能时，
            //   该效果延长 5 秒，最多可延长 3 次」）。载体是 buff 记录本身，实际延长发生在 `TL.triggerBuffs`。
            ext: e.extend || null,
            dur: e.pair ? (e.pair.win || 6) : (e.dur || 999),
            zone: (e.z === "defIgnore" ? "def" : (e.z === "def" ? "defPct" : (e.z === "hp" ? "hpPct" : e.z))),   // defIgnore=无视防御；def=防御%；hp=生命%
            value: val,
            type: keyOk,                       // null = 全属性/全类型（skilldeep/vuln 用）
            skillTypes: (e.z === "skill" && keyOk) ? [keyOk] : undefined,   // 技能类型过滤
            elemType: ((e.z === "elem" || e.z === "elemdeep" || e.z === "res" || e.z === "def" || e.z === "defIgnore" || e.z === "deep" || e.z === "vuln") && _elemT) ? _elemT : undefined,        // 属性过滤
            onlyTypes: (e.z === "defIgnore" ? undefined : ((_onlyTypes && _onlyTypes.length) ? _onlyTypes : undefined)),
            onlyCastTypes: (e.z === "defIgnore" && _onlyTypes && _onlyTypes.length) ? _onlyTypes : undefined,
            triggerTypes: _tt.length ? _tt : undefined,
            effect: (e.z === "effect" || e.z === "effectdeep") ? (e.k || "") : null,
            name: "武器·" + (wp.name || "") + (trig ? "（" + trig + "）" : "（常驻）")
              + " " + (e.k && e.k !== "ALL" ? e.k : "") + " " + e.z + "+"
              + (e.v * 100).toFixed(1) + "%" + (mult > 1 ? "×" + mult + "层" : ""),
            who: (CHARS[chr] || {}).name || chr,
          });
          // ★ v449：只有显式 `trigKind:"cast"` 的条目才带这个键 —— 其余条目的 buff 对象逐字不变
          if (_castOnly) out[out.length - 1].castOnly = 1;
          _effSeen.set(_sig, out[out.length - 1]);
        });
        // 顶层谐振属性：v224 起由这里生成 buff。
        //   ★ v360：这些顶层属性**只在这里算一次**（此前 echoBonus 里也算一遍 → 双算）。
        //   逐字段口径：atk/crit/cdm/defIgnore(→def)/er/elem/skill/deep/skillE 为常驻增伤类；
        //   res(→减抗) / hp(→hpPct) / def(→defPct) 一直是只有这条路能算，别删。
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
        // ★ v427（D2 · gndeep 旧字段下线）：原先这里还有 `_pushTop("gndeep", reso.gndeep)`（「光噪加深」通路，
        //   数据 0 条）。旧字段下线后这条通路一并删除 —— 谐振里要写「光噪加深」请用
        //   `eff[i]={z:effectdeep, v:0.2, k:光噪效应}`（新写法，引擎按效应名分桶）。
        _pushTop("def", reso.defIgnore);
        _pushTop("er", reso.er);
        _pushTop("hpPct", reso.hp);
        _pushTop("defPct", reso.def);
        if (reso.elem) for (const _ek in reso.elem) _pushTop("elem", reso.elem[_ek], { elemType: _ek });
        if (reso.skill) for (const _sk in reso.skill) {
          // 键是「ALL / 全属性」→ 全类型（不写过滤）；「声骸技能」→ 引擎的技能类型叫「声骸」
          const _skT = (_sk === "ALL" || _sk === "全属性") ? null : (_sk === "声骸技能" ? "声骸" : _sk);
          _pushTop("skill", reso.skill[_sk], _skT ? { skillTypes: [_skT] } : {});
        }
        // skillE：[普攻, 重击] 两条技能类型的增伤（数据 0 条，通路保留）
        if (reso.skillE && reso.skillE[0]) _pushTop("skill", reso.skillE[0], { skillTypes: ["普攻", "重击"] });
      }
      return out;
    }

    /* ============================================================
       panelEROf(chr, activeBuffs) —— 角色面板「共鸣效率」（v366）
       ------------------------------------------------------------
       口径（与 机制交流\术语约定.md §9.5.2 的长期待办对齐）：
         ER = 角色基础 100%
            + 声骸副词条「共鸣效率」（echoBonus().erPct）
            + 武器**副词条**共鸣效率（wpOf(chr).er，如 宙算仪轨/栖霞饮露/星序协响 77.04%）
            + 武器谐振顶层 reso.er 与所有 `zone:"er"` 增益（这两类都走 buff 通路，故扫 activeBuffs）
            + 手动值 ECHO_CONFIG[chr].er（单位：%，老口径，兼容既有方案）
       ★ ER 本身**不进直伤乘区**（Engine.Damage.hit 里 `case "er": break`）。
         它只喂「按共鸣效率换算」的效果：莫宁 干涉标记 0.25%/1%（上限 40%）、
         莫宁 C2 暴伤 0.2%/1%（上限 32%）、临界协议 暴击 0.5%/1%（上限 80%）+ 暴伤 1%/1%（上限 160%）。
       ============================================================ */
    function panelEROf(chr, activeBuffs) {
      let v = 1;
      // v369：读配置一律走 echoCfg（= ECHO_CONFIG + canonKey）。旧写法 `ECHO_CONFIG[chr] || ECHO_CONFIG[chrCN(chr)]`
      //   方向是反的：chr 已是中文名时先命中空壳键，永远读不到拼音键上的真面板。
      const cfg = echoCfg(chr);
      if (cfg.er != null && isFinite(Number(cfg.er))) v += Number(cfg.er) / 100;
      const w = (typeof wpOf === "function") ? wpOf(chr) : null;
      if (w && w.er) v += w.er;
      try { const ec = echoBonus(chr); v += (ec.erPct || 0); } catch (e) { /* 早期探针没有 echoBonus */ }
      for (const b of (activeBuffs || [])) {
        if (b.zone !== "er") continue;
        // 归属过滤：套装条目只给穿了那套的角色；角色专属只给本人；"*"/team 给全队
        if (b.fromSet && cfg.set !== b.fromSet) continue;
        if (b.chr && b.chr !== "*" && !b.team && !chrSame(b.chr, chr)) continue;
        if (b.forChr && !(Array.isArray(b.forChr) ? b.forChr : [b.forChr]).some(function (c) { return chrSame(c, chr); })) continue;
        v += b.value;
      }
      return v;
    }
    window.panelEROf = panelEROf;

    /* ============================================================
       erConvValue(erPct, cv) / selfSetOnly(b) —— v466（112 号 J-25）
       ------------------------------------------------------------
       `erConvValue` = `erConv` 的**唯一换算公式**（D156：同一件事只写一份）：
           value = min(cap, (ER% − base) / per × gain) / 100     （cap / per / gain 都是**百分数**口径）
       两个调用点，主体不同、判据同源：
         ① `TL.triggerBuffs` 的第二遍换算 —— 主体 = **本条 buff 的施放者**（`ev.chr`）；
         ② `Engine.Damage.hit` —— 主体 = **受益者本人**（只对自身型套装条目，见下）。
       `selfSetOnly(b)` = 「自身型套装条目」（`chr:"*"` + `fromSet`，且不带 team/forChr/scope:team|onfield）
         —— 语义是**只作用于装备该套装的角色**，这条判据的**唯一出处**就是这里（D156）：
           · 命中时用它把非穿戴者挡掉（v356 起的既有行为，一字不改）；
           · 命中时靠它把 `erConv` 的换算主体钉成**受益者本人**（v466）。
       ★ v466 为什么要多这一步：`chr:"*"` 的通配套装条目在**触发时刻**只有「队里有人穿」这一个事实，
         读不到「谁在吃」；若拿施放者凑（谁施放读谁的面板 ER），非穿戴者一施放就会把值冲成他/她的，
         穿戴者那一下的 30% 反而丢掉 —— 这不是修好，是把漏算换成了另一种错。
         ⇒ 这类条目在 `triggerBuffs` 那遍**跳过**，留到命中时按受益者本人的面板算；一个队里两个人
         都穿这套时，各自读各自的面板，天然正确（不需要给每个穿戴者复制条目）。
       ============================================================ */
    function erConvValue(erPct, cv) {
      if (!cv || !isFinite(erPct)) return 0;
      const base = Number(cv.base) || 0;
      const delta = Number(erPct) - base;
      // 「达到250%」含等号（容忍面板浮点尾差）；其余原文「大于/超过」保持缺省严格门槛。
      // 恰好等于 base 时计入首个换算单位；不影响 base 以上的线性换算。
      const over = cv.inclusiveBase && Math.abs(delta) < 1e-9 ? Number(cv.per) : Math.max(0, delta);
      return Math.min(Number(cv.cap), (over / Number(cv.per)) * Number(cv.gain)) / 100;
    }
    function selfSetOnly(b) {
      return !!(b && b.fromSet && b.chr === "*" && !b.team && !b.forChr
        && b.scope !== "team" && b.scope !== "onfield");
    }
    /* ============================================================
       buffIdOf(b, chr) —— 静态条目 **id 模板**的唯一出处（v472，D156：同一件事只写一份）
       ------------------------------------------------------------
       用途：让「一条通用套装条目」按**受益者本人**实例化，从而与「逐穿戴者复制 N 条」**逐位等价**
         （`rslg_p5_{chr}` → `rslg_p5_安可` / `rslg_p5_炽霞` / `rslg_p5_长离`：卡网 `buffIds` 一位不变）。
       为什么必须按人实例化、不能共用一个 id：窗口存在 `buffMap`（键 = id）——
         共用一个 id 时「队里两人穿同一套」会互相刷新窗口（A 在 t=1 开的窗被 B 在 t=9 续到 t=24），
         而复制写法是**各自独立的窗**；按人展开后两种写法**逐位等价**（这也正是本批敢说「等价重构」的依据）。
       变量只支持 `{chr}`：取值 = `chrCN(施放者)`（中文名归一 —— 轴行/数据里拼音键与中文名混用，
         复制写法的 id 后缀一律是中文名）。
       ★ 只有 `wear:true` 的条目会走到「施放者 = 受益者本人」（`isActive` 用 `wear` 把归属收成「本人穿」），
         所以 `{chr}` 在这里的语义就是**受益者**；没有 `wear` 的条目按旧语义只在「队里有人穿」时触发，
         施放者可能是别人 ⇒ **那些条目不许用 `{chr}`**（`phase-fields` 口径之外，靠 schema S2 新契约守，见 26 号 §4.75）。
       ============================================================ */
    function buffIdOf(b, chr) {
      const id = (b && b.id);
      if (typeof id !== "string" || id.indexOf("{chr}") < 0) return id;
      return id.split("{chr}").join(String(chrCN(chr) || ""));
    }
    window.erConvValue = erConvValue;
    window.selfSetOnly = selfSetOnly;
    window.buffIdOf = buffIdOf;

    // 双爆口径：expect=期望值（含双爆加权，默认）｜crit=全暴击（对齐实战伤害数字）
    var CRIT_MODE = "expect";

    /* ============================================================
       applyEffectOf(sd) —— 「这个技能实际会给目标附加哪个效应」（v433 未建模批 4 · 103 号 A26）
       ------------------------------------------------------------
       来历：少数技能的附加效应是**玩家二选一**的，原文两种颜色给两种效应 ——
         夏空 共鸣解放【歌者的三重华彩】·交响诗·主音（`_appfeng-cache\1407.json` skill[3]，逐字）：
           「主音为绿色时：…并为命中的目标添加一层【风蚀效应】。主音为黄色时：…添加一层【光噪效应】。」
       写法（技能级字段，数据在 `data\角色-技能.js`）：
         `applyEffect: "风蚀效应"`（缺省/绿色）
         `applyEffectAlt: { key:"xkMain", v:1, effect:"光噪效应" }`
           → 轴级输入 `DATA_AXIS_FIELDS._axis` 的 `xkMain` 等于 `v` 时，改用 `effect`
       为什么不做成第二个 `applyEffect`：引擎里所有「这个技能附加了什么」的判据
         （`TL.applyEffects` / `skillEffectNames` / `when.effAny` / `when.applied`）必须**读到同一个答案**，
         否则「附加了光噪」在结算里成立、在触发条件里却不成立。所以统一收在这一个函数里。
       ★ 默认值 = 旧口径（`xkMain` 缺省 0 = 绿色 = 风蚀）→ 不改任何既有数字。
       ============================================================ */
    function applyEffectOf(sd) {
      if (!sd) return "";
      var alt = sd.applyEffectAlt;
      if (alt && alt.key && (typeof axisVal === "function")) {
        if (Number(axisVal(alt.key)) === Number(alt.v)) return String(alt.effect || "");
      }
      return String(sd.applyEffect || "");
    }
    /* ============================================================
       skillEffectNames(sd, chr) —— 「本次技能」会给目标附加的效应/偏移名单
       ------------------------------------------------------------
       为什么需要：旧的 `onEffect:"*"`（trig 写「附加效应」）只判「这个角色能附加任意效应」，
       粒度太粗 —— 蜃影/碎骨/永远的启明星的触发条件其实是**附加【骇破·偏移】/【震谐·偏移】/【聚爆效应】**，
       而偏移不属于异常效应，混进「附加效应」通路就会误触发。
       这里按技能的 applyEffect / applyOffset / offsetMode(ModeIn) / effectMode 门 / 角色级 effects 求值，
       是「这一次命中的技能到底附加了什么」，不认角色名。
       ============================================================ */
    function skillEffectNames(sd, chr) {
      const out = [];
      if (!sd) return out;
      const md = (typeof modeOfChr === "function") ? (modeOfChr(chr) || "") : "";
      // effectMode：技能自带效应只在指定【共鸣模态】下附加（与 TL.applyEffects 同一口径）
      const gate = !sd.effectMode || (md && md === sd.effectMode);
      if (gate) {
        if (sd.eff) out.push(String(sd.eff));
        const _ae0 = applyEffectOf(sd);            // ★ v433：`applyEffectAlt` 二选一（夏空主音颜色）
        if (_ae0) out.push(_ae0);
      }
      if (sd.applyOffset) out.push(String(sd.applyOffset));
      if (sd.offsetMode) out.push((md === "集谐") ? "集谐·偏移" : "震谐·偏移");
      if (sd.offsetModeIn && md === sd.offsetModeIn) out.push(sd.offsetModeIn + "·偏移");
      const ce = (CHARS[chr] && CHARS[chr].effects) || [];
      for (let i = 0; i < ce.length; i++) out.push(String(ce[i]));
      return out;
    }
    // 「本次命中是否属于某个触发条件」——onAny 的每一项都是 "kind:名字"
    //   effect:虚湮效应 → **本事件真的附加了该效应**（`ctx.evAttach`，只由晚判 pass `TL.lateTrig` 传入）
    //   offset:骇破·偏移 → **本事件真的附加了该偏移**（同一条腿）★ v567 改口，原文与实测见下
    //   heal            → 本技能造成治疗
    // ★ v567（J-73 武器偏移批）：`offset:` 从「目标身上该偏移仍未过期」改成「**本事件真的附加了该偏移**」。
    //   原文四条（appfeng 逐字，`mc.appfeng.com/json/weapon/<id>.json`）：
    //     · 白昼之脊 21040056：「**每次为敌方怪物附加【集谐·偏移】后**，普攻伤害加深…持续6秒」
    //     · 蜃影     21030056：「**每次为敌方怪物附加【骇破·偏移】后**，重击伤害加深…持续14秒」
    //     · 碎骨     21030066：「**附加【骇破·偏移】时**，自身普攻伤害加成提升…队伍中的角色攻击提升…」
    //     · 永远的启明星 21020076：「**附加震谐·偏移或聚爆效应时**，共鸣解放伤害无视…」（聚爆半边 v566 已改）
    //   四条主语都是「（每次）附加…后 / 时」= **施加那一击**，没有一条写「目标身上有…时」。
    //   旧读法的后果（v567 实测）：`骇破·偏移` 的 `offsetDur` 未声明 ⇒ 回落 1e4 = 永久 ⇒ 一旦有人附加过
    //   骇破，持有者那几条窗**每一击都刷新、永不闭合**（露西 [1,19]→应 [1,15]、丽贝卡队伍攻击 [1,35]→[1,31]）；
    //   集谐 / 震谐 25 秒内同型（陆·赫斯 [1,11]→[1,7]、爱弥斯 [1,13]→[1,9]）。
    //   ⚠ 也不能退回「声明」腿：`skillEffectNames` **包含偏移名**（`applyOffset` / `offsetMode`），
    //     被 2 秒窗口（v521）/ 同事件去重（v516）/ `skipEffects` 挡掉的施放照样「声明」⇒ 提前开窗。
    //     所以原来那条通用声明腿（`kind !== "effect" && names.indexOf(nm) >= 0`）**整条删除**：
    //     `heal` 有自己的分支，`effect:` / `offset:` 只认真实账。
    function _trigHit(b, sd, chr, ctx) {
      for (let i = 0; i < b.onAny.length; i++) {
        const spec = String(b.onAny[i] || "");
        const cut = spec.indexOf(":");
        const kind = cut < 0 ? spec : spec.slice(0, cut);
        const nm = cut < 0 ? "" : spec.slice(cut + 1);
        if (kind === "heal") {
          if (sd && sd.heal) return true;
          continue;
        }
        // 归属：`effect:` 这族**不需要在这里再判一次「谁加的」** —— `Engine.Buff.isActive` 在本函数之前
        //   已经挡过 `chrSame(b.chr, ev.chr)`（「归属不符」那一行）：武器条目的 `chr` = 穿戴者，
        //   所以跑进 `_trigHit` 的事件必然是**持有者自己**的施放 ⇒「他人附加」结构上进不来（C609④ 护栏）。
        //   这一句只是把不变量写清楚：谁把 isActive 的归属门放宽，就得在这里补回来（112 号 §7.86 登记）。
        //   ★ v566（J-73 案例 A）：**`effect:` 不认「声明」**（见下）—— 声明只说明「这一招会附加」，
        //   被 `attachIcd` 冷却挡住、被轴行 `skipEffects` 关掉、被链门/模态门拦下的施放**照样声明**
        //   ⇒ 拿声明开窗 = 凭空点亮（与 v528 删 `clqz_p5c` 白名单同一条教训）。
        //   ★ v567：`offset:` 并入同一条腿（见函数头注释的原文四条）—— 两支都只认 `ctx.evAttach`。
        if (kind === "effect" || kind === "offset") {
          // ★ v566（J-73 案例 A）：**本事件真实附加账**这一腿 —— 只由 `TL.lateTrig`（晚判 pass）传入。
          //   早判 pass（`TL.triggerBuffs`）**不传** `ctx.evAttach`：那时 `_evAttach` 还是**上一拍**的账
          //   （`Mech.attachClear()` 排在本事件 `floor`/`pre` 之前、`triggerBuffs` 之后），
          //   读它会把上一拍的附加算进这一拍 —— 那正是 v565 拒绝的那条路（比单调集更糟，只差一拍）。
          //   这一腿的成立条件三条：① 名字在**本事件**的账里；② 归属是**施放者本人**（`by` 空串 = 本人）
          //   或与条目持有者同名（floor 写的是**声明者**）；③ 其余门槛（链门/套装门/条件门/归属门）由
          //   `Engine.Buff.isActive` 在调用本函数**之前**判过 —— 本函数不重复判。
          const ra = ctx && ctx.evAttach;
          if (ra && ra.names) {
            for (let k = 0; k < ra.names.length; k++) {
              if (String(ra.names[k]) !== nm) continue;
              const by = (ra.by && ra.by[k] != null) ? String(ra.by[k]) : "";
              if (by && !chrSame(by, chr)) continue;
              return true;
            }
          }
        }
        // ★ v565（J-73 案例 B）：`effect:` **不再读 `appliedEffects`**。
        //   病根（v563 案例 B 实测）：`appliedEffects` 是 `new Set()`，从开场**累计到本场结束**，
        //   跨事件、跨目标 ⇒ 它回答的是「这场战斗里**有人曾经**附加过 X」，被当成「这一击附加了 X /
        //   目标身上有 X」。于是「a03@1 真附加 → 换到全新目标 → a01@3 什么也没附加」时窗口照旧刷新
        //   （`end = 3 + 8`，v563 实测 `[1,13]`）。这正是 `onAny:effect:` 与 `when.effAny`（逐事件账）
        //   两个面给出相反答案的那一半。
        //   ⇒ `effect:` / `offset:` 现在**只余一条腿**：本事件真实附加账（`ctx.evAttach`，只在晚判 pass 里给）。
        //     v565 曾用的「声明」腿已删除（理由见函数头，v567）。
        //   ⚠ `appliedEffects` 本身与 `onEffect`（具名 / 通配）一字未动（「通用账本」独立成批）；
        //     `offset:` 的读取口径已在本批（v567）改口，武器数据一行未改 —— 原文与现数据本就一致。
      }
      return false;
    }

    // ============================================================
    // Engine.Cond —— 轴行「条件」列的统一判定（v392 · B12-C1）
    // ------------------------------------------------------------
    // 为什么要有它（56 号 §6-Q3 / 62 号）：
    //   一批「真条件门」（杀戮武装期间 / 彤华≥60 / 自身生命<60% / 目标<70% …）此前只能
    //   靠 `needFlag` 打勾 —— 勾上就等于「条件恒成立」，用户没法按数值判定。
    //
    // 数据口径（`data\增益-BUFFS.js` 的条目）：
    //   cond:{ "彤华":{op:">=",v:60} }     判定规则；术语表见 `data\机制-状态.js` 的 DATA_COND_TERMS
    //   condText:"【彤华】积攒 60 点以上"   原文措辞（界面 / 报告 / 诊断都用它）
    // 轴行口径：`axisState[i].cond = { "彤华": 60 }`（稀疏，只存填过的术语）；
    //   顶部条件条（COND_GLOBAL）先垫底、行内覆盖，`currentAxis()` 合并成 `ev.cond`。
    //
    // 三态判定（向后兼容的关键）：
    //   ① 填了数值   → 按数值判定（满足即生效 / 不满足即不生效，「满足」勾选此时不参与）
    //   ② 没填       → 回落旧口径：`needFlag` 勾了才生效（旧存档 / 内置方案一字不改照样能用）
    //   ③ 条目没有 cond → 与加这个机制之前完全一致
    // ★ 判定只看数值，不认识任何角色名 —— 新增条件只在数据里写 cond，不要在引擎加分支。
    // ============================================================
    window.Engine = window.Engine || {};
    Engine.Cond = (function () {
      var OPS = [">=", "<=", "==", ">", "<"];
      function terms() { return (typeof window !== "undefined" && window.DATA_COND_TERMS) || {}; }
      // 术语归一：全名 / 简称 → 全名；未知返回 null
      function lookup(key) {
        var T = terms(), k0 = String(key == null ? "" : key).trim();
        if (!k0) return null;
        if (T[k0]) return k0;
        for (var k in T) if (k.charAt(0) !== "_" && (T[k].short || "") === k0) return k;
        return null;
      }
      function keys() { var T = terms(), o = []; for (var k in T) if (k.charAt(0) !== "_") o.push(k); return o; }
      function num(v) {
        if (v === null || v === undefined || v === "") return null;
        var n = Number(v);
        return isFinite(n) ? n : null;
      }
      // 文本 → {values, bad}：支持 "彤华=60" / "彤华>=60" / "生命 45" / 只写 "60"（该行只引用一个术语时）
      function parse(text, fallbackKey) {
        var out = {}, bad = [];
        String(text == null ? "" : text).split(/[;；,，、\s]+/).forEach(function (tok) {
          if (!tok) return;
          var m = tok.match(/^([^=<>:=：]+?)\s*(>=|<=|==|>|<|=|：|:)\s*(-?\d+(?:\.\d+)?)$/);
          if (m) {
            var k = lookup(m[1]);
            if (k) out[k] = Number(m[3]); else bad.push(m[1]);
            return;
          }
          var n = tok.match(/^-?\d+(?:\.\d+)?$/);
          if (n && fallbackKey) { out[fallbackKey] = Number(n[0]); return; }
          bad.push(tok);
        });
        return { values: out, bad: bad };
      }
      // 单个条件项比较
      function one(spec, have) {
        var s = spec || {}, op = OPS.indexOf(s.op) >= 0 ? s.op : ">=";
        var want = num(s.v);
        if (want === null) return true;             // 阈值没写 = 只要有值就算满足（容错）
        if (op === ">=") return have >= want;
        if (op === ">") return have > want;
        if (op === "<=") return have <= want;
        if (op === "<") return have < want;
        return have === want;
      }
      // 条目判定：true = 满足（生效）｜false = 不满足（不生效）｜null = 未填（交回 needFlag）
      // ★ v496（J-8 批1 · 默认态硬约束）：`目标生命` 的**自动填充**挂在 `FEATURES.monAutoCond`，**默认关**。
      //   为什么默认必须关：散华 C3（`sh_c3_dmg`，cond 目标生命 <70）与炽霞 C3（`chx_c3_dmg`，<50）
      //   都写成 `cond + needFlag:true`。gate 的三态里「没填 → 回落打勾」= 生效；一旦引擎**自动**塞进
      //   一个「目标生命 = 100」，这两条就从「打勾生效」变成「数值判定不满足」⇒ 必掉 buff、基线必动。
      //   打开后：用手填优先、没填才用血条（`Mon.lifePct()`；批 1 血量无限 ⇒ 满血 100）。
      function autoVals(values) {
        var vals = values || {};
        if (!(window.FEATURES && window.FEATURES.monAutoCond)) return vals;
        if (num(vals["目标生命"]) !== null) return vals;
        var out = {};
        for (var k in vals) out[k] = vals[k];
        out["目标生命"] = (typeof monLifePct === "function") ? monLifePct() : 100;
        return out;
      }
      function gate(b, values) {
        if (!b || !b.cond) return null;
        var vals = autoVals(values), decided = false, ok = true;
        for (var k in b.cond) {
          var have = num(vals[k]);
          if (have === null) continue;               // 这个术语没填 → 这一项不下结论
          decided = true;
          if (!one(b.cond[k], have)) ok = false;
        }
        return decided ? ok : null;
      }
      // 人话：把判定过程写成 "彤华 = 60 >= 60"，诊断面板 / 账本用
      function why(b, values) {
        if (!b || !b.cond) return "";
        var vals = autoVals(values), out = [];
        for (var k in b.cond) {
          var spec = b.cond[k] || {}, have = num(vals[k]);
          out.push(k + (have === null ? "（未填）" : " = " + have) + " " + (OPS.indexOf(spec.op) >= 0 ? spec.op : ">=") + " " + spec.v);
        }
        return out.join(" 且 ");
      }
      // 该条目是否「治疗触发」（v392 治疗跳数用：治疗触发的条目窗口要覆盖到最后一跳）
      function trigByHeal(b) {
        if (!b) return false;
        if (Array.isArray(b.onAny) && b.onAny.some(function (x) { return String(x).indexOf("heal") === 0; })) return true;
        var tt = (b.triggerTypes && b.triggerTypes.length) ? b.triggerTypes : (b.skill === "治疗" ? ["治疗"] : null);
        return !!(tt && tt.indexOf("治疗") >= 0);
      }
      return { terms: terms, keys: keys, lookup: lookup, parse: parse, gate: gate, why: why, trigByHeal: trigByHeal, OPS: OPS };
    })();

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
         ctx   : { ev, axisChrs, targetState, appliedEffects, cfg, resOf }
                 ev = 当前轴事件 {t,chr,skill,...}
                 resOf(chr, 资源名, t) = 该角色该状态在 t 的**有效**层数（v480：静态条目 `resGate` 的读值口，
                   由引擎在 runSimulation 里接 `Mech.stackLive`；缺省 undefined ⇒ 带 `resGate` 的条目判 off
                   并记 `window.__RESGATE_MISS`，不静默放行）
       输出：
         { on:boolean, why:string }  why 只用于 UI/调试，不参与伤害
       判定顺序（任一不满足立即返回 on:false）：
         1. 链数：b.chain > 当前角色 ECHO_CONFIG[chr].chain → 不生效
         2. 套装：b.fromSet 与当前角色套装不一致 → 不生效
         3. 归属：b.chr 不是本角色/队伍/通配 → 不生效
         3.5 条件列（v392）：b.cond 的术语在本行填了数值且不满足 → 不生效（没填则交回 needFlag）
         4. 技能触发：b.skill / b.skills 必须匹配 ev.skill 或技能类型
         5. 条件：目标状态、已挂效应、forChr 等
       ★ 加新 buff 时优先只填数据字段；只有「条件」无法用数据表达时才改这里。
       ============================================================ */
    /* ============================================================
       Engine.Buff.selfSetOwnedBy(b, chr) —— 自身型套装条目的「**实例归属**」判据（v474 · 112 号 J-31）
       ------------------------------------------------------------
       问题（v473 实测，26 号 D265）：`{chr}` 模板只保证**窗口各自独立**，命中遍却只问
         `selfSetOnly()`（「受益者本人穿没穿这套」），没问「**这条窗是谁开出来的**」⇒
         同队两人穿同一套时，A 触发的窗 B 也吃（实测 渊武 a01 `dmgMult` 2.19 → **2.34**、
         卡卡罗 1.97 → **2.12**、整轴 **+539.245366883**）。复制写法下不会，那是新写法引入的错。
       判据：窗的实例归属（`instOf` = `TL.triggerBuffs` 实例化那一刻记下的**施放者**）
         必须就是本次**受益者本人** —— `chrSame()` 是归属类判据的唯一出处（D182），此处复用它。
       ★ 判据同源（D156）：`selfSetOnly()` 判「这条是不是自身型」、`chrSame()` 判「是不是本人」，
         本函数**只组合这两个既有出处**，不新造第二套比法。
       ★ 只对**自身型**生效。队伍型/前台型（`team` / `scope:team|onfield` / `forChr` / `forNext`）
         的受益者不是穿戴者本人，本来就该全队共享 —— v472 D261② 判定「6 条队伍型不能照抄」，
         本批**不碰**队伍型语义（`selfSetOnly()` 对它们恒 false）。
       ★ **没有 `instOf` 的条目不设限**（旧语义一位不变）：只有带 id 模板的条目才存在「多份实例」，
         才谈得上实例归属；无模板的条目全库共用一份窗（`clqz_p5a` 等 27 条），
         给它们补「触发遍=本人穿」是另一件事（v472 §8.1 已登记：加 `wear` 会动数字、另批量）。
       ============================================================ */
    Engine.Buff.selfSetOwnedBy = function (b, chr) {
      if (!b || !b.instOf) return true;
      return chrSame(b.instOf, chr);
    };

    /* ============================================================
       Engine.Buff.presenceYes(b, chr, onfieldChr) —— 「**归属角色本拍在场**」的唯一出处（v596 · J-126）
       ------------------------------------------------------------
       问题：v583 的 `presence:"wearer"` 只写在 `Engine.Damage.hit` 的 `scope:onfield|backstage` 分支里，
         而且当时只有**引擎内联**生成的两条武器 dyn 用过它 ⇒
           ① 规则侧 `buff:[{…}]` 写 `presence` 会被 `_mkBuff` 白名单**静默丢掉**（v596 已补拷贝）；
           ② 效应伤害路径（`effBoostOf`/`effFinalOf`）根本不判 presence ⇒
              「目标受到【霜冻效应】伤害加深」这类**目标侧 debuff** 写在谁身上都全队常驻。
       判据（与 v583 同一份在场者语义，不新造第二套）：
         · `onfieldChr === undefined` ⇒ **没有该值**（补算循环 / 面板诊断 / 建状态等）⇒ 不卡，退回旧口径；
         · `onfieldChr === null` ⇒ 明确「本拍无人」（延奏离场之后）⇒ 判不在场；
         · 归属角色 = `owner`（武器用）|| 实名 `chr`（通配 `"*"` 不算）|| `who`（规则 buff 的声明者中文名）。
       为什么 `who` 能当兜底：`_mkBuff` 写的是 `who: bf.who || st.cn`（= 声明者中文名），而 `who` 不参与
         任何归属判据（只用于显示）⇒ 拿它当「这条是谁的」不会改变既有归属语义。
       ============================================================ */
    Engine.Buff.presenceYes = function (b, chr, onfieldChr) {
      if (!b || b.presence !== "wearer") return true;
      if (onfieldChr === undefined) return true;
      var owner = b.owner || ((b.chr && b.chr !== "*") ? b.chr : "") || b.who || "";
      if (!owner) return false;
      return chrSame(onfieldChr, owner);
    };

    /* ============================================================
       Engine.Buff.cfgOf(b) —— 「本条条目的**配置主体**」的唯一出处（v478 · 112 号 J-35）
       ------------------------------------------------------------
       问题（通配化的**第三层坑**，v477 登记）：`chr:"*"` 的通配条目一旦带 `chain`，旧写法读
         `cfg(b.chr)` = `cfg("*")` = `{}` ⇒ `0 < N` **恒假** ⇒ 条目**写了等于没写**（静默失效）。
         本批探针实测（改前）：`chr:"*"` + `chain:4` 在「露西 4 链 + 队友已施加」的场合仍返回
         `{on:false, why:'链数不足 0/4'}` —— 这就是第一层（面板 ER，v466 已修）、第二层（实例归属，
         v474 已修）之后的第三层。
       语义（判据同源 D156/D182，不新造第二套比法）：
         · `b.chainOf` 显式声明 → 用它（**队伍型条款**用它钉住「这条链属于谁」）；
         · 否则 `b.chr` 是实名 → 用它（旧语义**一位不变**）；
         · 否则（`chr:"*"` 且没声明 `chainOf`）→ `null` = **没有唯一配置主体**。
       ★ 为什么通配时不能「按施放者」或「按受益者」取：链门问的是「**这条链解锁没有**」——
         链是**角色固有属性**（只有该角色自己达到 N 链，这个效果才存在）。
           按施放者取 ⇒ 队友 0 链恒不开窗 = **等于没修**，且与原文「**队伍中的角色**附加【X】时…」
             直接矛盾（施加者不限于 owner）；
           按受益者取 ⇒ 队伍型受益面含全队，队里只要有一个 0 链角色就恒不开窗 = 也没修。
         ⇒ 唯一自洽解 = **按条目所属角色**（`chainOf`），且由数据显式声明，不靠隐式推断。
       ★ `null` 的处置：调用方保持**旧行为**（`{}` ⇒ 链门恒假），**不静默放宽**；同时
         `schema-check` S2 新增硬契约「`chr:"*"` 且带 `chain` ⇒ 必须写 `chainOf`」把这条路堵死。
       ============================================================ */
    Engine.Buff.cfgOf = function (b) {
      if (!b) return null;
      if (b.chainOf) return b.chainOf;
      if (b.chr && b.chr !== "*") return b.chr;
      return null;
    };

    /* ============================================================
       Engine.Buff.benefitOf(b, chr) —— 「本条对 chr **生效吗**」的唯一出处（v478）
       ------------------------------------------------------------
       这是**受益面**判据（不是触发面）：一条 buff 进得了 `nowActive`（触发面），不等于它对谁都生效。
         · `forChr`：只给列出的角色（通配条目把受益者钉死，如 `lbk_hb30` 只给丽贝卡）；
         · `owner` + 非 `team`：武器/角色专属条目只作用于 owner（v448 D182 的原句）。
       为什么要有它：v478 之前这两条判据**各写各的** —— `Engine.Damage.hit` 主循环里是
         「`forChr` 一行 + `ownHit` 一行」，而 `TL.harmStep`（骇破/震谐响应）**一条都没写**，
         直接在 `axisChrs.forEach` 里把所有 `zone:"harm"` 的 `value` 累加给每个响应角色。
       实证（v478 C347 抓到的真事故）：`lbk_hb30` 通配化之后进了露西轴的 `nowActive`,
         露西的骇破响应白吃丽贝卡那 30 点 ⇒ 58,182.376350 → 74,050.297172（×1.272727 = 1.4/1.1）。
       所以：**新的受益面判据只许加在这里**，hit 主循环 / 两处补算循环 / harmStep 共用。
       ============================================================ */
    Engine.Buff.benefitOf = function (b, chr) {
      if (!b) return false;
      if (b.forChr) {
        const _l = Array.isArray(b.forChr) ? b.forChr : [b.forChr];
        if (!_l.some(function (c) { return chrSame(c, chr); })) return false;
      }
      /* ★ v571（112 号 §7.92）：`forCaster:true` = **受益者 = 开窗那一刻的施放者本人**
         ------------------------------------------------------------
         原文依据（`_appfeng-cache\1413.json` 清宵 C4 逐字）：「**队伍中的角色**附加【集谐·偏移】后，
         **该角色**攻击提升20%，持续8秒。」⇒ 触发跨角色、受益 = **附加者本人**（不是全队，也不是条目归属者）。
         `forChr` 是**静态名单**，表达不了「谁附加谁吃」；`forNext` 是「下一位登场角色」，语义也不同 ⇒
         补这一条与两者并列的受益面判据（仍然**只写在这里** —— D156/D182 的「受益面只有一个出处」）。
         判据：窗的实例归属 `instOf`（`TL.triggerBuffs` / `TL.lateTrig` 实例化那一刻记下的**施放者**）
         必须等于当前受益者。★ **没有 `instOf` 一律 off**（fail-closed）：这个标记的全部意义就是
         「按人分账」，拿不到归属就不许放行；也别拿 `b.chr` 兜底（通配条目 `chr:"*"` 会变成全队。
         数据侧配套：① id 带 `{chr}` 模板 ⇒ 每人一份独立窗（否则两人互刷窗口）；② 引擎在实例化时
         `forCaster` 即便无模板也记 `instOf`（见 `TL.triggerBuffs` / `TL.lateTrig`）。 */
      if (b.forCaster) {
        if (!b.instOf || !chrSame(b.instOf, chr)) return false;
      }
      if (b.owner && !b.team && !chrSame(b.owner, chr)) return false;
      return true;
    };

    /* ============================================================
       Engine.Buff.wearsSet(cfg, chr, setId) —— 「**本人穿这套**」的唯一出处（v481 · D276/D288）
       ------------------------------------------------------------
       这一句判据在本批之前**存在两份写法**：`isActive` 的 `wear:true` 分支（`(cfg(chr)||{}).set !== b.fromSet`）
       与 `wear` 缺省分支里的 `[...axisChrs].some(c => (cfg(c)||{}).set === b.fromSet)`；
       再往下，`Engine.Damage.hit` 的命中遍还有第三份（`echoCfg(chr).set !== b.fromSet`，`selfSetOnly` 那一段）。
       v481 要把「层数状态按受益者实例化」做成通用能力，实例化那一刻必须问**同一个问题**
       （「这个队员穿了 `whenSet` 那套吗」）—— 于是先把这一句抽成唯一出处，三处调用都走它，
       不新造第四种比法（D156/D182）。
       ★ 口径与既有实现逐字等价：读 `cfg(chr).set`（`cfg` = 调用方给的面板配置取值器）与套装 id 全等比较。
       ============================================================ */
    Engine.Buff.wearsSet = function (cfg, chr, setId) {
      if (!setId) return false;
      var c = (typeof cfg === "function") ? cfg(chr) : null;
      return !!(c && c.set === setId);
    };

    /* ============================================================
       Engine.Buff.stateWhoOf(b, ctx) / Engine.Buff.resGateFail(b, ctx)
       —— **静态条目按角色状态门控**的两条唯一出处（v480 · 112 号 J-36）
       ------------------------------------------------------------
       为什么需要（v479 §3.3 实测的三处缺口）：`xlls_p5b` 要求「**拥有【落雪】时才给**暴击 +25%」，
       而静态 `DATA_BUFFS` 条目在触发时刻**读不到任何角色的 `st.res`**：
         · `isActive(b, ctx)` 的 ctx 只有 `{ev, axisChrs, targetState, appliedEffects, cfg}`；
         · `gate:{res,min,max,eq}` 只存在于 `DATA_STATES.rules`（读 `st.res`），静态条目上没有；
         · 反向也不行 —— `_mkBuff()`（规则建窗）**不支持 `fromSet`** ⇒ 走规则建窗就丢掉「本人穿」这套门。
       ⇒ 本批补的就是「静态条目能读**哪个角色**的状态 + 判**本人穿**」这一件事（`fromSet`/`wear` 一根手指没动）。
       语义（判据同源 D156/D182）：
         · **谁的状態**（`stateWhoOf`）：`resGate.who` 显式 → 用它（`"caster"` = 本次施放者）；
           否则 **配置主体**（`Engine.Buff.cfgOf`，v478 的唯一出处）→ 通配且未声明时退回**本次施放者**
           （与 `wear:true` 的归属判据同一个人：`chr:"*"` + `wear` 时施放者就是穿戴者）。
         · **怎么比**（`resGateFail`）：与规则侧 `gate:{res,min,max,eq}` **同一形状的三分支**（min/max/eq），
           不做第四种语义；读值口是 `ctx.resOf`（引擎在 runSimulation 里接 `Mech.stackLive`）。
         · **读不到**（没有 `ctx.resOf` / 该角色没声明这条资源）→ 判 off **并记 `window.__RESGATE_MISS`**
           —— 不许静默失效（D249/D252/D267 的形状：写了没人读，常规闸全绿）；静态面由 schema-check S2 拦。
       ★ **不是**新造一套归属判据：受益面的「本人穿」仍是 `selfSetOnly()` + `Engine.Buff.selfSetOwnedBy()`
         （命中遍），触发面的「本人穿」仍是 `isActive` 的 `wear:true` 分支 —— 本函数只管「状态读谁的」。
       ============================================================ */
    Engine.Buff.stateWhoOf = function (b, ctx) {
      const g = (b && b.resGate) || {};
      if (g.who) return (String(g.who) === "caster") ? ((ctx && ctx.ev && ctx.ev.chr) || null) : String(g.who);
      const _own = Engine.Buff.cfgOf(b);
      if (_own) return _own;
      return (ctx && ctx.ev && ctx.ev.chr) || null;
    };
    Engine.Buff.resGateFail = function (b, ctx) {
      if (!b || !b.resGate) return null;
      const g = b.resGate;
      const who = Engine.Buff.stateWhoOf(b, ctx);
      const t = ((ctx && ctx.ev && ctx.ev.t) || 0);
      const rd = (ctx && typeof ctx.resOf === "function") ? ctx.resOf : null;
      const v = (who && rd) ? rd(who, String(g.res), t) : null;
      if (v == null) {
        window.__RESGATE_MISS = window.__RESGATE_MISS || [];
        const _k = String(b.id) + ":" + String(g.res) + ":" + String(who || "?");
        if (window.__RESGATE_MISS.indexOf(_k) < 0) window.__RESGATE_MISS.push(_k);
        return { on: false, why: '状态门读不到 ' + g.res + '（谁=' + (who || '?') + '；resOf ' + (rd ? '在' : '缺') + '）' };
      }
      const n = Number(v) || 0;
      if (g.min != null && !(n >= g.min)) return { on: false, why: '状态 ' + g.res + '=' + n + ' < ' + g.min };
      if (g.max != null && !(n <= g.max)) return { on: false, why: '状态 ' + g.res + '=' + n + ' > ' + g.max };
      if (g.eq != null && n !== Number(g.eq)) return { on: false, why: '状态 ' + g.res + '=' + n + ' ≠ ' + g.eq };
      return null;
    };

    /* ★ v569（J-73 · 套装 `onEffect` 批 1；112 号 §7.90）：
       `realAttach:true` 条目的 `onEffect` **只认「本事件真实附加账」**（`ctx.evAttach`，只由晚判
       pass `TL.lateTrig` 传入）；早判（`TL.triggerBuffs`）不传 ⇒ 该条恒 false（不会用整场单调集开窗）。
       为什么只给标记条目生效、不全局切换读法：其余 `onEffect` 的语义核定见
       `_work\v568-onEffect静态触发核查.md`，各自按批次处理。现有用户 = 跨角色三条
       （v569 `lx_c4_elem` 露西 C4；v570 `lbk_c2_deep` / `lbk_hb30` 丽贝卡 C2 / 固有），
       它们原文都写「**队伍中的角色**附加【骇破·偏移】时/后」= 跨角色。
       归属：`by` 空串 = 施放者本人；带值 = 那一笔的声明者（`floor` 步写**声明者**）。
       原文「**队伍中的角色**附加【骇破·偏移】后…」= 跨角色 ⇒ 默认不校验 `by`；
       将来若要「本人施加」（原文主语是穿戴者），数据侧写 `realAttach:"self"`（本批不用，避免造空档）。 */
    Engine.Buff.realAttachHit = function (b, ctx) {
      const _ra = ctx && ctx.evAttach;
      if (!_ra || !_ra.names || !_ra.names.length) return false;
      /* ★ v572（112 号 §7.93）：`onEffect` 允许写**数组**（原文枚举多个效应）——
         卡提希娅 C4「队伍中的角色为目标附加【虚湮】【聚爆】【光噪】【电磁】【霜渐】【风蚀】后」= 六个里任一。
         判据仍然是「本事件真的附加了其中**任意一个**」；单字符串写法一位不变。 */
      const _wantRaw = b && b.onEffect;
      const want = (Array.isArray(_wantRaw) ? _wantRaw : [_wantRaw]).map(function (x) { return String(x == null ? '' : x); })
        .filter(function (x) { return !!x; });
      if (!want.length) return false;
      for (let k = 0; k < _ra.names.length; k++) {
        if (want.indexOf(String(_ra.names[k])) < 0) continue;
        if (b.realAttach === 'self' || b.realAttach === 'owner') {
          const by = (_ra.by && _ra.by[k] != null) ? String(_ra.by[k]) : '';
          const ev = (ctx && ctx.ev) || {};
          if (b.realAttach === 'owner') {
            /* ★ v579（J-73 · 套装 `onEffect` 批 11）：「**条目归属角色自己**添加的才算」——
               与 `"self"` 的区别只在「声明者 ≠ 本次施放者」那一格：
                 · `"self"`：声明者必须 == **本次施放者**（`by` 空 ⇒ 施放者本人用自己的技能附加）；
                 · `"owner"`：声明者必须 == **条目归属角色**（`b.chr`）；`by` 空时退化成「施放者 == 归属角色」。
               为什么需要它（千咲 `mlhy_p3a/b_千咲`）：她的虚湮是**规则式附加**（`DATA_STATES.千咲.rules[1]`：
               「拥有虚无绞痕的目标受到**角色**直接造成的伤害时，千咲为目标附加 1 层【虚湮效应】」`anyChr`）
               ⇒ 附加账的 `by` = **千咲**（声明者），而 `ev.chr` 可能是**队友**（谁打的那一下）。
               用 `"self"` 会把「队友打出的、由千咲规则附加」漏掉（少算）；用 `true`（不校验 by）又会把
               「秧秧·玄翎自己技能附加的虚湮」算进来（多算）。`"owner"` 正好只认千咲自己那一份。
               ★ 判据同源：仍复用 `chrSame`（D182），不新造比法。 */
            const _own = (b.chr == null) ? '' : String(b.chr);
            if (by) {
              if (!chrSame(by, _own)) continue;
            } else if (!chrSame(ev.chr, _own)) continue;
          } else {
            if (by && !chrSame(by, ev.chr)) continue;
          }
        }
        return true;
      }
      return false;
    };
    /* `onEffect` 的显示名 —— why 文案与错误信息用（数组写成 `A/B/C`；单字符串原样） */
    const _effNameOf = function (b) {
      const v = b && b.onEffect;
      return Array.isArray(v) ? v.join('/') : String(v == null ? '' : v);
    };
    /* `onEffect` 的「本场曾经施加过」判据（**旧读法**，只给没打 `realAttach` 的条目用）：
       数组 = 任一效应满足（任一被施加过即真）；单字符串 = 原样。
       ★ 唯一的第二处调用在下面 `isActive` 的两条 `onEffect` 分支里，口径同一份。 */
    const _effectSeen = function (ev, ctx, b) {
      const list = Array.isArray(b.onEffect) ? b.onEffect : [b.onEffect];
      const seen = (ctx && ctx.appliedEffects) || null;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (canApplyEffect(ev.chr, e) || (seen && seen.has(e))) return true;
      }
      return false;
    };

    Engine.Buff.isActive = function (b, ctx) {
      const cfg = ctx.cfg || function () { return {}; };
      if (b.chain) {
        /* ★ v478（112 号 J-35）：链门读**配置主体**（`Engine.Buff.cfgOf`），不是 `b.chr` ——
           通配条目 `cfg("*")` = `{}` ⇒ 链门恒假 ⇒ 写了等于没写（第三层坑）。
           `cfgOf` 返回 null（通配且未声明 `chainOf`）时**保持旧行为**（`{}` ⇒ 恒假），不放宽。 */
        const _ck = Engine.Buff.cfgOf(b);
        const c = _ck ? (cfg(_ck) || {}) : {};
        if ((c.chain || 0) < b.chain) return { on: false, why: '链数不足 ' + (c.chain || 0) + '/' + b.chain + (_ck ? '' : '（通配条目未声明 chainOf）') };
      }
      /* ★ v480（112 号 J-36）：**角色状态门**（`resGate:{res,min,max,eq}`）—— 判据唯一出处
         `Engine.Buff.resGateFail`（读值口 = `ctx.resOf` → `Mech.stackLive`，衰减已计入）。
         放在链门之后、套装门之前：它问的是「那个角色的这条状态在不在」，与「谁有资格吃」是两件事，
         后者的唯一出处仍是 `fromSet` + `wear` + `selfSetOnly`/`selfSetOwnedBy`（一字未动）。 */
      if (b.resGate) {
        const _rg = Engine.Buff.resGateFail(b, ctx);
        if (_rg) return _rg;
      }
      /* ★ parallel/ls（C671）：`onlyMode` 的**写侧门** —— 「这一条只在某个模态下才**开窗**」。
         为什么必须补（lane-ev1 只做了消费面）：`onlyMode` 原先只在命中遍（`Engine.Damage.hit`）与
         效应结算（`effBoostOf` / `effFinalOf`）里挡，**开窗那一刻不看模态** ⇒ 在 A 模态施放 B 模态的技能，
         B 的那扇窗照样被写进 `buffMap`（只是当场被消费门挡掉、不起作用）。一旦轴里出现 `modeSwitch`：
           · 旧模态的窗在切走时被删（`modeWin`），可**异模态施放**留下的那些窗没被删；
           · 再切回 B 模态 ⇒ 那扇「从没合法开过」的窗**凭空复活**（实测：声骸模态施放 e21，切霜渐后
             `ls_gy_res` 在 6 秒那拍的 `buffIds` 里出现）——这正是「切回不复活」的反向破口。
         原文依据（1109.json，三处逐字）：「**处于共鸣模态·霜渐时**，队伍中登场角色…受到霜渐效应伤害加深60%…
         处于**共鸣模态·声骸时**，下一个登场角色声骸技能伤害加深50%」「施放共鸣技能·追光时，洛瑟菈将根据
         共鸣模态提供不同的强化效果」——窗的**存在前提**就是「施放时在这个模态」，不是「消费时在这个模态」。
         ⇒ 判据放在 `isActive`（开窗/续窗的**唯一**入口，`TL.triggerBuffs` 与 `TL.lateTrig` 共用），
           与消费门同源同词（`modeOfChr` + 「谁是这条的归属者」= `Engine.Buff.cfgOf`，与 resGate 同一份口径）。
         ⚠ 不认角色名、不认技能名：带 `onlyMode` 的条目一律过这道门；没有该字段的条目一位不变。
         ⚠ 读的是**归属者**的模态（`b.chr`），不是本次施放者：`ls_gy_*` 是「洛瑟菈的队伍效果」，
           队友施放时也得按洛瑟菈当下的模态判（否则队友一动就把她的窗写成另一副样子）。 */
      if (b.onlyMode && typeof modeOfChr === "function") {
        const _moWho = Engine.Buff.cfgOf(b) || (ctx && ctx.ev && ctx.ev.chr) || null;
        if (!_moWho || modeOfChr(_moWho) !== b.onlyMode) {
          return { on: false, why: '模态不符（开窗门）' + (_moWho || '?') + '=' + (_moWho ? modeOfChr(_moWho) : '?') + '≠' + b.onlyMode };
        }
      }
      /* ★ v585（112 号 J-112）：`approxGate:"<id>"` —— 静态条目挂 `DATA_APPROX` 近似开关（**默认开**）。
         为什么需要：`approx('id')` 只存在于**声明侧表达式**（`Mech` 规则），静态 `DATA_BUFFS` 条目没有入口；
         而 112 号 J-12 的口径是「按在队近似 **+ 开关默认开 + 98 号登记**」，少了开关就不是那个口径了。
         读值口与声明侧同一份（`window.Approx.on`）；开关关掉 ⇒ 本条不触发（98 号 §31 写清「关 = 整条不计」）。 */
      if (b.approxGate && typeof approxOn === "function" && !approxOn(b.approxGate)) {
        return { on: false, why: '近似开关关闭 ' + b.approxGate };
      }
      if (b.fromSet) {
        if (b.chr === '*') {
          /* ★ v472（套装条目通用化）：`wear:true` = **「本人穿才吃」** —— 归属判定从「队里有人穿」收成
             「**本次施放者本人**穿了这套」。
             为什么需要它：`chr:"*"` 的旧语义是「队里有人穿」（v465 实测过的白吃：守岸人 +1,060、
             赞妮续窗 +40,826），于是套装 5 件套只能**逐穿戴者复制条目**（轻云出月 19 人、ckml 8 条、
             rslg 3 条…），换别人穿就不给收益（v471 登记②）。
             判据同源：**命中遍**早就有 `selfSetOnly()`（`Engine.Damage.hit`）挡住非穿戴者；这里补的是
             **触发遍**那一半，两半用同一件事的两种说法 —— 「谁有资格吃 = 本人穿了这套」。
             ★ 不碰 `chr:"*"` 的旧语义：没有 `wear` 的条目仍走「队里有人穿」（27 条现存通配条目一位不变）。 */
          const _wearWho = (ctx.ev && ctx.ev.chr) ? ctx.ev.chr : null;
          if (b.wear && _wearWho) {
            if (!Engine.Buff.wearsSet(cfg, _wearWho, b.fromSet)) return { on: false, why: '施放者本人未装备套装 ' + b.fromSet + '（wear:true）' };
          } else {
            const anyEq = [...ctx.axisChrs].some(function (c) { return Engine.Buff.wearsSet(cfg, c, b.fromSet); });
            if (!anyEq) return { on: false, why: '队伍中无人装备套装 ' + b.fromSet };
          }
        } else {
          /* ★ v478（J-35）：与上面链门同源 —— 实名条目读自己的配置（等价旧写法一位不变）；
             万一有人给实名条目写了 chainOf，也按同一条「配置主体」判据走（schema-check S2 会警告这种写法）。 */
          const c = cfg(Engine.Buff.cfgOf(b) || b.chr) || {};
          if (c.set !== b.fromSet) return { on: false, why: '未装备套装 ' + b.fromSet };
        }
      }
      const ev = ctx.ev;
      /* ★ v579（J-73 · 套装 `onEffect` 批 11）：`realAttach:"owner"` 条目**放队友的事件进来** ——
         它的归属判据在 `realAttachHit` 里按「**声明者** == 条目归属角色」判，不是「施放者 == 归属角色」。
         为什么需要（千咲 `mlhy_p3a/b_千咲`）：她的虚湮由**规则**附加（`DATA_STATES.千咲.rules[1]`：
         「拥有虚无绞痕的目标受到**角色**直接造成的伤害时，千咲为目标附加 1 层【虚湮效应】」= `anyChr`）
         ⇒ 附加账 `by` = 千咲、`ev.chr` = 打那一下的队友。若沿用这条「施放者必须是他本人」的门，
         「队友打出、千咲规则附加」那一格会被**结构性**挡掉（少算）。其余条目一位不受影响（`!== 'owner'`）。 */
      if (b.realAttach !== 'owner' && !chrSame(b.chr, ev.chr)) return { on: false, why: '归属不符 ' + b.chr + ' ≠ ' + ev.chr };
      // ★ v392 条件列：条目带 cond 且本行（或顶部条件条）填了数值 → 按数值判定；
      //   没填 → 回落 needFlag（调用方 TL.triggerBuffs 负责，这里只挡「明确不满足」）。
      if (b.cond) {
        const _cg = Engine.Cond.gate(b, ev && ev.cond);
        if (_cg === false) return { on: false, why: '条件不满足（' + Engine.Cond.why(b, ev && ev.cond) + '）' };
      }
      // ★ v366：onAny = 「任一满足」的触发条件（偏移 / 指定效应 / 治疗），先用精确的「本技能附加了什么」判定
      if (b.onAny && b.onAny.length) {
        const _sd0 = skillDef(ev.chr, ev.skill);
        return _trigHit(b, _sd0, ev.chr, ctx) ? { on: true, why: '' }
          : { on: false, why: '未满足触发条件（需 ' + b.onAny.join(' 或 ') + '）' };
      }
      if (b.onEffect === "*") {        // 武器「附加效应」：任意效应已施加即可
        return (ctx.appliedEffects && ctx.appliedEffects.size) ? { on: true, why: '' } : { on: false, why: '尚未附加任何效应' };
      }
      // ★ v569：`realAttach` 条目（`onEffect` 族）在**早判**就返回 false ——
      //   它们的窗口只能由晚判 `TL.lateTrig` 开（那时本事件的真实附加账才完整）。
      //   v570 起用户 = `lx_c4_elem` / `lbk_c2_deep` / `lbk_hb30` 三条（同一原文句式「队伍中的角色附加…时/后」）。
      //   ⚠ 放在 skill 判据之前：这几条不按"技能类型"触发，按"本事件真附加"。
      if (b.onEffect && b.realAttach) {
        // ★ v579：`owner` 条目同上 —— 归属改由 `realAttachHit` 的 `by == b.chr` 判（队友事件也放行）
        if (b.realAttach !== 'owner' && !(b.chr === '*' || chrSame(b.chr, ev.chr))) return { on: false, why: '归属不符 ' + b.chr + ' ≠ ' + ev.chr };
        return Engine.Buff.realAttachHit(b, ctx)
          ? { on: true, why: '' }
          : { on: false, why: '本事件未附加 ' + _effNameOf(b) };
      }
      const sk = (b.skill === undefined || b.skill === null || b.skill === '') ? '任意' : b.skill;
      const SKILL_TRIG_TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸", "效应", "治疗"];
      const _sdTrig = skillDef(ev.chr, ev.skill) || {};
      const _dmgTypes = _sdTrig.types || [_sdTrig.type];
      const _castTypes = (_sdTrig.castTypes && _sdTrig.castTypes.length) ? _sdTrig.castTypes : _dmgTypes;
      // ★ v449（111 号 §6.1 · D156 同源）：`b.castOnly`（数据侧 `eff.trigKind:"cast"`，60 条类型词条目里
      //   原文写「**施放** X 时/后」的那 4 条）只认**施放类型**；默认仍走「伤害类型 ∪ 施放类型」的并集 ——
      //   另 8 条原文是「**造成** X 伤害时」的条目（白昼之脊/擎渊怒涛×2/光影双生×2/异度/纹秋/昭日译注）
      //   靠的正是并集里伤害类型那一半，全局改会改错（陆·赫斯 −9.9%），所以只在标记条目的分支里收窄。
      const _evTypes = b.castOnly ? (_castTypes || []).slice() : Array.from(new Set(_dmgTypes.concat(_castTypes)));
      const _byType = SKILL_TRIG_TYPES.indexOf(sk) >= 0;
      const _trigTypes = (b.triggerTypes && b.triggerTypes.length) ? b.triggerTypes : (_byType ? [sk] : null);
      const _healTrig = !!(_trigTypes && _trigTypes.indexOf("治疗") >= 0 && healLiveOf(_sdTrig, ev.chr));
      const _outroTrig = !!(_trigTypes && _trigTypes.indexOf("延奏") >= 0
        && (_sdTrig.type === "协奏" || _sdTrig.type === "延奏" || /延奏/.test(_sdTrig.branch || "")));
      const hitSkill = b.skills ? b.skills.includes(ev.skill)
        : (sk === '任意' || sk === ev.skill || _healTrig || _outroTrig
          || (_trigTypes && _trigTypes.some(function (t) { return _evTypes.indexOf(t) >= 0; })));
      if (b.chr === '*') {
        if (b.onEffect) {
          const ok = _effectSeen(ev, ctx, b);
          return ok ? { on: true, why: '' } : { on: false, why: '未施加效应 ' + _effNameOf(b) };
        }
        if (b.onStack) {
          const n = stateStacks(ctx.targetState, b.onStack.effect);
          return n >= (b.onStack.min || 1) ? { on: true, why: '' } : { on: false, why: '层数 ' + n + ' < ' + (b.onStack.min || 1) };
        }
        return hitSkill ? { on: true, why: '' } : { on: false, why: '通配：本次技能 ' + ev.skill + ' 不在触发列表' };
      }
      if (b.onEffect) {
        const ok = chrSame(b.chr, ev.chr) && _effectSeen(ev, ctx, b);   // v369：chrSame
        return ok ? { on: true, why: '' } : { on: false, why: '未施加效应 ' + _effNameOf(b) };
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
      const defF = (100 + (o.lv || 90)) / ((100 + (o.lv || 90)) + (99 + (o.enemyLv || targetLevel())));
      const boostF = 1 + ((o.boost || 0) / 100);
      const times = Math.max(1, o.times || 1);
      const dmgVal = base * lvF * resF * defF * boostF * times * (1 - targetDmgRed());
      return {
        dmgVal: dmgVal, mult: 0, atk: 0, dmgMult: 1, deepMult: 1, vulnMult: 1,
        finalMult: 1, critExp: 1, defF: defF, resF: resF, harm: true
      };
    };
    // ============================================================
    //  目标（敌人）配置 —— 参与全轴总伤
    // ------------------------------------------------------------
    //  · level        怪物等级（进处决/响应的等级区）
    //  · defense      怪物防御（进防御区）★ v496：从 data\怪物-数据.js 读，不再写死 1592
    //  · resist       各属性抗性%（可同时给多个属性；命中时按该段伤害属性取对应项）
    //  · dmgReduction 免伤%（独立乘区 (1-免伤)，直接乘在最终伤害上）
    //  默认值刻意等于旧口径（100 级 / 1592 防 / 全抗 10% / 免伤 0）→ 不改则所有数字不变
    //
    //  ★ v496（J-8 批1「怪物目标建模 · 数据模型 + 引擎侧」，112 号 §1.8 Wu 6 条规格）：
    //   ① `TARGET_CFG` 扩成「一只怪的完整配置」：monId / 名称 / 危险等级 / cost档 / 血量 / 防御。
    //      四个**真读字段**（level / resist / defenseUp / dmgReduction）的默认值**由默认怪那一行推导** ——
    //      默认怪 = `340000331 天演溯心`（海啸级 / COST 4 / 七抗全 10% / 防御 1592），
    //      它的四字段与旧硬编码**逐字相同**（100 / 全 10 / 0 / 0）⇒ 切过去所有数字一位不动。
    //      为什么改成「从表推导」而不是「照旧写死」：写死的话「改坏默认怪那一行」不会有任何反应，
    //      反向自证（C543）就证不出「引擎真的在读怪物表」。
    //   ② `curMon()` = **当前目标**的唯一出处：单怪时**直接返回 `TARGET_CFG` 本体引用**
    //      （不新建副本 —— 两处读两份配置是这个项目踩过的老坑 D179/D180/D182）。
    //   ③ 血量 `hp` 默认 **`Infinity`** ⇒ 永不死亡 ⇒ 无击败/溢出事件 ⇒ 批 1 零数字影响。
    //      归一走 `monHpNorm()`（有限正数才采用，其余一律 Infinity）—— 必须这么做：
    //      `JSON.stringify(Infinity)` 产出 `null`，存档回读时不能把「无限血」读成 0 血。
    //   ④ 多怪队列 `MON_QUEUE` / 当前下标 `MON_IDX` / 溢出模式 `MON_MODE`：**默认空**（= 单只 `TARGET_CFG`），
    //      v498（批 3）起由 `Mon.setQueue()` 在运行期装填；队列非空时按 `MON_IDX` 取队列里的那一只
    //      （★ v498 改口：判据由「长度 > 1」改成「长度 > 0」，否则单元素队列会静默不生效 —— 见 `curMon()`）。
    //   ⑤ 本批**不实现**：扣血 / 死亡 / 击败事件（批 2）、转火 / 两态溢出 / 状态归属（批 3、
    //      对应已裁决策 D1 溢出第二半 / D2 / D3 / D4）。入口签名本批也**不预留空函数**，
    //      免得「调用一个假函数 = 静默无事发生」；批 2 落地时只改 `curMon()` 的消费者，不动数据模型。
    // ============================================================
    const TARGET_ELEMS = ["物理", "冷凝", "热熔", "导电", "气动", "衍射", "湮灭"];
    const MON_DEFAULT_ID = "340000331";        // 天演溯心：海啸级 / COST 4 / 七抗全 10% / 防御 1592
    /** 怪物表里按 id 取一行；表没加载 / 取不到 → null（绝不猜数） */
    function monRowOf(id) {
      const list = window.DATA_MONSTERS;
      if (!Array.isArray(list) || !id) return null;
      const key = String(id);
      for (const m of list) { if (m && String(m.id) === key) return m; }
      return null;
    }
    /** 血量字段归一：有限正数才采用，其余（缺字段 / null / 0 / 负数 / Infinity / NaN）一律 Infinity */
    function monHpNorm(v) {
      const n = Number(v);
      return (isFinite(n) && n > 0) ? n : Infinity;
    }
    /** 默认目标配置：四字段由默认怪那一行推导（取不到表 → 回落旧硬编码，两份值必须逐字相同，C544② 守） */
    const targetDefaults = () => {
      const row = monRowOf(MON_DEFAULT_ID) || {};
      const lv = Number(row.level);
      const src = row.resist || {};
      const resist = {};
      for (const e of TARGET_ELEMS) {
        const n = Number(src[e]);
        resist[e] = (isFinite(n) ? n : 10);
      }
      const _du = Number(row.defenseUp), _dr = Number(row.dmgReduction), _cost = Number(row.cost档), _def = Number(row.防御);
      return {
        // —— 四个**真读**字段（旧硬编码口径 = 100 / 0 / 0 / 全 10）——
        level: (isFinite(lv) && lv > 0) ? lv : 100,
        defenseUp: isFinite(_du) ? _du : 0,
        dmgReduction: isFinite(_dr) ? _dr : 0,
        resist: resist,
        // —— v496 新增：身份 + 血量 + 防御（批 2/批 3 才进计算）——
        monId: (row.id ? String(row.id) : MON_DEFAULT_ID),
        name: (row.名称 || ""),
        tier: (row.危险等级 || ""),
        cost: (isFinite(_cost) && _cost > 0) ? _cost : 4,
        defense: (isFinite(_def) && _def > 0) ? _def : 1592,   // 表里的 Lv100 防御（全部怪 = 1592）
        hp: Infinity,                                          // ★ 默认无限血 = 不参与死亡判定
      };
    };
    let TARGET_CFG = targetDefaults();
    // ★ v496 建 / ★ v498（J-8 批3）启用：多怪队列
    //   · **默认恒为空数组** ⇒ `curMon()` 仍返回 `TARGET_CFG` 本体引用 ⇒ 默认态与批 2 逐位相同；
    //   · 队列由 `Mon.setQueue()` 装填（UI 在副本线重做，本批不碰界面）；★ v498 起**进存档**（`MON`/`MONMODE`/`MONIDX`
    //     三个字段，旧档没有就回落单怪默认态、`SAVE_VER` **不升版**）；
    //   · `MON_MODE` 默认 **0 = 状态1**（余量转移不重复计，= Wu 规格 6 的「默认是」那一档）
    //     ⇒ 没有下一只怪时余量照旧丢弃 ⇒ **批 2 的行为逐位复现**（硬约束）。
    let MON_QUEUE = [];        // 每项与 TARGET_CFG 同形；长度 ≤ 1 时 `curMon()` 不读它
    let MON_IDX = 0;           // 当前目标下标
    let MON_MODE = 0;          // 溢出模式：0 = 状态1（只转余量）/ 1 = 状态2（转临死那一击全额）
    /** 当前目标（★ v496 唯一出处）：**队列为空时**返回 `TARGET_CFG` **本体引用**，不新建副本
     *  ★ v498 改口（一处，按事实）：判据从 `length > 1` 改成 `length > 0` ——
     *  队列只有一个元素时 `setQueue([{hp:100}])` 若仍回落 `TARGET_CFG`，等于**静默不生效**
     *  （探针实测：单元素队列装填后扣血 0）；默认 `MON_QUEUE = []` ⇒ 仍走 `TARGET_CFG`，
     *  与批 2 逐位相同。`MON_QUEUE` 的**唯一写入者**是 `Mon.setQueue()`（运行期），
     *  没有第二条通路，所以这个改口不影响任何既有卡。 */
    function curMon() {
      if (MON_QUEUE.length > 0) {
        const m = MON_QUEUE[MON_IDX];
        if (m) return m;
      }
      return TARGET_CFG;
    }
    /** ★ parallel/cons3（C670）：目标身份的唯一归一口 —— 单怪用 monId（名字兜底），队列用 `id#下标` 防同名合并。
     *  轴级 `lockOn.target` 可填名字/id/内部键；`canonTargetKey` 负责把唯一别名归一到同一把钥匙。 */
    function monTargetKey(m) {
      return String((m && (m.__targetKey || m.monId || m.name)) || "");
    }
    function currentTargetKey() {
      return monTargetKey(curMon());
    }
    function canonTargetKey(v) {
      const s = String(v == null ? "" : v);
      if (!s) return currentTargetKey();
      // ★ parallel/evcov2（C678）：轴级事件常写「怪 / 默认怪」这类通用别名；
      //   它们不是怪物表里的名字，不能 fail-closed 成一把永不命中的原始字符串键。
      //   默认怪的真名（天演溯心）与 monId 仍走下面的精确匹配；通用别名统一归到当前目标。
      if (s === "怪" || s === "默认怪") return currentTargetKey();
      const list = (Array.isArray(MON_QUEUE) && MON_QUEUE.length) ? MON_QUEUE : [TARGET_CFG];
      const hits = list.filter(function (m) {
        return !!m && (s === String(m.__targetKey || "") || s === String(m.name || "") || s === String(m.monId || ""));
      });
      if (hits.length === 1) return monTargetKey(hits[0]);
      // 同名/同 id 的多只怪：若当前目标就是其中之一，按当前目标归一；否则保留原串 fail-closed（不串怪）。
      if (hits.length > 1 && hits.some(function (m) { return m === curMon(); })) return currentTargetKey();
      return s;
    }
    function monStampTargetKeys(arr) {
      for (let i = 0; i < arr.length; i++) {
        Object.defineProperty(arr[i], "__targetKey", {
          value: String(arr[i].monId || arr[i].name || ("target" + i)) + "#" + i,
          enumerable: false, configurable: true,
        });
      }
      return arr;
    }
    /** ★ v498：装填多怪队列（运行期入口；`[]` = 回单怪）。每项与 `TARGET_CFG` 同形，缺字段回落默认怪 */
    function monQueueSet(list) {
      const arr = (Array.isArray(list) ? list : []).map(function (e) {
        const base = targetDefaults();
        const m = Object.assign(base, (e && typeof e === "object") ? e : {});
        m.hp = monHpNorm(m.hp);              // 有限正数才采用，其余一律 Infinity
        m.dead = false; delete m.hpCur; m.deadAt = null;
        return m;
      });
      // ★ parallel/cons3（C670）：队列实例的稳定目标键；非枚举，不进存档/诊断 JSON。
      monStampTargetKeys(arr);
      MON_QUEUE = arr; MON_IDX = 0; MON_SWITCHES = [];
      return MON_QUEUE.length;
    }
    /** ★ v498（批 3 · 存档）：一只怪的**可存档副本** —— 去掉运行期字段（`hpCur` / `dead` / `deadAt`）。
     *  为什么必须去掉：`dead=true` 存进档再读回来，会让下一场模拟开场就是尸体（`monResetRun` 会修，但
     *  「存档里带着上一局的战况」本身就没意义）；`hpCur` 同理（开场满血由 `monResetRun` 负责）。
     *  `hp: Infinity` 会被 `JSON.stringify` 写成 `null` ⇒ 读档一律走 `monHpNorm`（与 `TARGET.hp` 同一手法）。 */
    function monSaveOne(m) {
      const o = {};
      if (!m || typeof m !== "object") return o;
      for (const k in m) {
        if (k === "hpCur" || k === "dead" || k === "deadAt") continue;
        o[k] = m[k];
      }
      return o;
    }
    /** ★ v498（批 3 · 存档）：把一个存档里的「怪」逐字段兜底成完整配置（缺字段回落默认怪；
     *  身份必须能在怪物表里查到，否则回落默认怪 —— 与 `TARGET` 分支同一套判据，不另写第二套）。 */
    function monFromSave(e, bd) {
      const o = (e && typeof e === "object") ? e : {};
      const base = bd || targetDefaults();
      const id = (typeof o.monId === "string" && monRowOf(o.monId)) ? o.monId : base.monId;
      const row = monRowOf(id) || {};
      const df = Number(row.防御), cs = Number(row.cost档);
      return {
        level: Number(o.level) > 0 ? Number(o.level) : base.level,
        defenseUp: isFinite(Number(o.defenseUp)) ? Number(o.defenseUp) : 0,
        dmgReduction: isFinite(Number(o.dmgReduction)) ? Number(o.dmgReduction) : 0,
        resist: Object.assign({}, base.resist, o.resist || {}),
        monId: id,
        name: (typeof o.name === "string" && o.name) ? o.name : (row.名称 || base.name),
        tier: (typeof o.tier === "string" && o.tier) ? o.tier : (row.危险等级 || base.tier),
        cost: (isFinite(cs) && cs > 0) ? cs : ((isFinite(Number(o.cost)) && Number(o.cost) > 0) ? Number(o.cost) : base.cost),
        defense: (isFinite(df) && df > 0) ? df : base.defense,
        hp: monHpNorm(o.hp),          // ← `null`（原 Infinity）/ 缺字段 / 0 ⇒ Infinity
      };
    }
    /** 取某属性的怪物抗性（小数）；缺省按 10% */
    function targetResistOf(elem) {
      const m = curMon();
      const r = m && m.resist ? m.resist[elem] : undefined;
      const n = Number(r);
      return (isFinite(n) ? n : 10) / 100;
    }
    /** 防御提升（小数）：只有技能/敌怪文本提到「防御提升」时才需要填，默认 0 */
    function targetDefenseUp() {
      const n = Number(curMon() && curMon().defenseUp);
      return (isFinite(n) ? Math.max(-100, Math.min(500, n)) : 0) / 100;
    }
    function targetLevel() {
      const n = Number(curMon() && curMon().level);
      return (isFinite(n) && n > 0) ? n : 100;
    }
    function targetDmgRed() {
      const n = Number(curMon() && curMon().dmgReduction);
      return (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) / 100;
    }
    /** 当前目标在当前等级下的**防御值**（★ v496：不再写死 1592）
     *  口径 = 怪物表自己的规律（`DATA_MONSTER_SCALE`，277 只 × 120 级逐位验过）：
     *    防御(Lv) = Lv1 基础 800 × (1 + 0.01×(Lv−1))  ⇒  Lv100 = 1592（= 旧硬编码，故默认态一位不动）
     *  写成「以表里的 Lv100 值为锚 + 每级 +defBase×defPerLv 的绝对增量」而不是重算相对式：
     *    · Lv100 时**直接返回表值**，与旧常量逐位相同（浮点也不差 ulp —— 实测 800×(1+0.01×99) === 1592）；
     *    · 等级≠100 时按表增长（Lv120 ⇒ 1752），旧写法 `1592×(Lv+120)/220` 在 Lv120 会给 1736.7（错，112 号 §1.8）。
     */
    function targetDefense() {
      const m = curMon();
      const lv = targetLevel();
      const sc = window.DATA_MONSTER_SCALE || {};
      const d100 = Number(m && m.defense);
      const base = Number(sc.defBase), per = Number(sc.defPerLv);
      if (isFinite(d100) && d100 > 0 && isFinite(base) && base > 0 && isFinite(per)) {
        if (lv === 100) return d100;
        return d100 + (base * per) * (lv - 100);
      }
      // 退化：怪物表没加载 → 旧口径（Lv100 即 1592）
      return 1592 * ((lv + 120) / 220);
    }
    /** 防御区里的「防御项」= 防御值 ×(1+防御提升) —— 引擎与 test/baseline 的**唯一出处**（v496 起） */
    function targetDefenseTerm() {
      return targetDefense() * (1 + targetDefenseUp());
    }
    /** 当前目标的生命上限（默认 `Infinity`）—— 批 2 的扣血/击败从这里取上限 */
    function targetHpMax() {
      return monHpNorm(curMon() && curMon().hp);
    }
    /* ============================================================
       ★ v497（J-8 批2 · 决策 D1 的**第二步**）：**单目标扣血 + `defeat` 事件源**
       ------------------------------------------------------------
       派单口径（112 号 §1.8 = Wu 2026-11-23「J-8 要做」＋6 条规格原文；v458 设计 §3.2/§4.2）：
         ① **两本账都要扣**：直伤扣血挂在 `TL.record`（唯一收口，`ledger.cum +=` 之后一行）、
            效应伤害挂 `pushEff`（批 1 收成的那一个收口）⇒ 任何一条新伤害通路都自动进账，不需要第三处；
         ② 血量归零 → 派发**一次** `defeat`（同刻去重 = 每只怪一生只发一次，靠 `dead` 旗标）；
            派发点是 `runSimulation` **每个事件末尾的唯一一处**（见那里 `Mon.pending()` 的注释），
            因为 `TL.record` / `pushEff` 都在模块作用域、拿不到本场模拟的 `Mech` 状态表；
         ③ `Mon.events` 是**旁路账**（v458 §3.3 方案 ③，AI 倾向档）：`ledger.cum` / `effTotal` / `hits[]`
            一个字不改，溢出/击杀只进这张表 ⇒ 将来若要「溢出也算 KPI」只是搬一条数，不返工；
         ④ **默认态零影响**：`hp` 缺省 `Infinity` ⇒ `monAbsorb()` 第一行就 return ——
            不扣血、无 `defeat`、无溢出 ⇒ 现有卡与两条预设基线一位不动（派单 §三 硬约束）。
       批 3 才做的（本批**只留接口、不实现**）：多怪队列转火、两态溢出（`MON_MODE`）、
         转火清层（D3 的 S2）、单次粒度（D4）。`monAbsorb` 的返回值已经带 `over`（溢出量），
         批 3 只需在「有余量且队列里还有活怪」时把它转给下一只，本批一律丢弃。
       ============================================================ */
    let MON_EVENTS = [];                     // 旁路账：{kind:"absorb"|"kill"|"over"|"switch", t, src, dmg, dealt, over, hp, max, chr}
    let MON_KILLS = [];                      // 待派发的 defeat（本轮模拟内；派发一次后清空）
    let MON_BOOK = { hit: 0, eff: 0 };       // 两本账各扣了多少血（诊断/测试的直接判据）
    let MON_SWITCHES = [];                   // ★ v498：待消费的转火记录 {from,to,t,monId,name}（D3 hook 用）
    const MON_EVENT_CAP = 4000;              // 旁路账上限（超出只丢最老的记录，计数器不受影响）
    /** 当前目标剩余生命：有限上限才维护；未初始化 / 越界（读档换了目标）⇒ 回满血 */
    function monHpCur() {
      const m = curMon();
      const max = targetHpMax();
      if (!isFinite(max) || max <= 0) return Infinity;
      let cur = Number(m && m.hpCur);
      if (!isFinite(cur) || cur > max) { cur = max; if (m) m.hpCur = max; }
      if (cur < 0) cur = 0;
      return cur;
    }
    /** 一只怪的「一场模拟开始」：满血 + 清空旁路账/待派发/两本账计数（默认无限血时是空操作）
     *  ★ v498：多怪时**整个队列**逐只满血、下标归 0（默认队列为空 ⇒ 只重置 `TARGET_CFG`，与批 2 相同） */
    function monResetRun() {
      MON_EVENTS = [];
      MON_KILLS = [];
      MON_BOOK = { hit: 0, eff: 0 };
      MON_SWITCHES = [];
      MON_IDX = 0;
      const list = (Array.isArray(MON_QUEUE) && MON_QUEUE.length) ? MON_QUEUE : [TARGET_CFG];
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (!m) continue;
        m.dead = false; m.deadAt = null; delete m.hpCur;
        const mx = monHpNorm(m.hp);
        if (isFinite(mx) && mx > 0) m.hpCur = mx;
      }
    }
    /** ★ v498（J-8 批3 · 转火）：当前目标已死 → 前移到**下一只还活着的怪**；
     *  返回新的当前目标（同时把一条 switch 记进 `MON_EVENTS` 与 `MON_SWITCHES`），没有下一只 ⇒ null。
     *  · 队列长度 ≤ 1 时**恒 null** ⇒ 单怪/默认态一位不动；
     *  · 已死的怪跳过（不重复派发 defeat，也不接收溢出的血）。 */
    function monAdvance(t) {
      if (!Array.isArray(MON_QUEUE) || MON_QUEUE.length <= 1) return null;
      const from = MON_IDX;
      for (let i = MON_IDX + 1; i < MON_QUEUE.length; i++) {
        const m = MON_QUEUE[i];
        if (m && !m.dead) {
          MON_IDX = i;
          const tt = (t == null ? 0 : (Number(t) || 0));
          const rec = { from: from, to: i, t: tt, monId: (m.monId || ""), name: (m.name || "") };
          MON_EVENTS.push(Object.assign({ kind: "switch" }, rec));
          if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
          MON_SWITCHES.push(rec);
          return m;
        }
      }
      return null;
    }
    /** ★ parallel/switchtarget（C681）：**轴级 `switchTarget` 事件的目标切换**（唯一实现）。
     *  ------------------------------------------------------------
     *  与 `monAdvance`（死亡转火）的分工：
     *    · 死亡转火 = 引擎自己前移到「下一只还活着的怪」，记录推 `MON_SWITCHES`，
     *      由 `runSimulation` 每事件末尾的 D3 hook 统一清 `targetState` + 偏谐槽；
     *    · 这里 = **轴指定**切到某一只（名字 / monId / 内部键 / 「怪 / 默认怪」别名）；
     *      记录**不推** `MON_SWITCHES` —— 切换发生在派发规则**之前**，清状态由 `_fireEvent` 当场做
     *      （同一条事件里的 `on:"switchTarget"` 规则看到的就是新目标，可以立刻给新目标写状态）。
     *  返回：`null` = **队列为空**（单怪默认态，没有第二只可切）；否则
     *    `{changed:true, from, to, key, fromKey, …}` 或 `{changed:false, reason:"unknown"|"same"|"dead"}`。
     *  fail-closed（`changed:false` 时**一个字都不改**：不动 idx、不清状态、不派规则）：
     *    · `unknown` = 目标名/id 不在队列（未知名不猜，绝不新建假目标）；
     *    · `same`    = 就是当前目标（没有「转火」发生，与 `modeSwitch` 同模态 = 没切同一口径）；
     *    · `dead`    = 目标已死（与死亡转火「跳过尸体」同一口径）。
     *  旁路账：`kind:"switch"`（真切）/ `kind:"switchMiss"`（切不了，带 reason）—— 只做取证，不进任何数字/指纹。 */
    function monSwitchTo(v, t) {
      if (!Array.isArray(MON_QUEUE) || !MON_QUEUE.length) {              // 单怪：没有可切的目标（不新建假目标）
        MON_EVENTS.push({ kind: "switchMiss", t: (t == null ? 0 : (Number(t) || 0)), want: String(v == null ? "" : v),
          key: "", reason: "single" });
        if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
        return null;
      }
      const want = canonTargetKey(v);
      const tt = (t == null ? 0 : (Number(t) || 0));
      const from = MON_IDX;
      const miss = function (why) {
        MON_EVENTS.push({ kind: "switchMiss", t: tt, want: String(v == null ? "" : v), key: String(want), reason: why });
        if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
        return { changed: false, reason: why, from: from, to: from, want: String(v == null ? "" : v), key: String(want) };
      };
      let idx = -1;
      for (let i = 0; i < MON_QUEUE.length; i++) {
        const m = MON_QUEUE[i];
        if (m && String(monTargetKey(m)) === String(want)) { idx = i; break; }
      }
      if (idx < 0) return miss("unknown");
      if (idx === from) return miss("same");
      if (MON_QUEUE[idx].dead) return miss("dead");
      const m = MON_QUEUE[idx];
      MON_IDX = idx;
      const rec = { from: from, to: idx, t: tt, monId: (m.monId || ""), name: (m.name || ""), via: "event" };
      MON_EVENTS.push(Object.assign({ kind: "switch" }, rec));
      if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
      return Object.assign({ changed: true, key: monTargetKey(m), fromKey: monTargetKey(MON_QUEUE[from]) }, rec);
    }
    /** ★ parallel/switchtarget（C681）：清目标状态的**旁路证据**（唯一调用点 = `_fireEvent` 的 switchTarget 分支）。
     *  与 D3 死亡转火那条 `clear` 同形，只多一个 `via:"event"`（取值：event / death）。
     *  `targetState` / `hg` 是 `runSimulation` 的局部量（`Mon` 拿不到）⇒ 由调用方清、这里只记账。
     *  旁路账只做取证：不进 `ledger.cum` / `effTotal` / `hits[]` / 指纹。 */
    function monNoteClear(t, info) {
      const o = info || {};
      MON_EVENTS.push({
        kind: "clear", t: (t == null ? 0 : (Number(t) || 0)), switches: 1,
        stacks: Number(o.stacks) || 0, hgFrom: Number(o.hgFrom) || 0, via: String(o.via || "event"),
      });
      if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
    }
    /** 扣血（★ 唯一出处）的**单只**那一层：`dmg` 先填当前这只怪，填不下的部分记成 `over`。
     *  `src` = "hit"（直伤账 TL.record）/ "eff"（效应账 pushEff）；`chr` = 造成这次伤害的角色键。
     *  返回 null = 血无限 / 伤害非正数（**默认态走这一条**）；否则 { dealt, over, dead, hp }。 */
    function monAbsorbOne(dmg, t, src, chr) {
      const m = curMon();
      const max = targetHpMax();
      if (!isFinite(max) || max <= 0) return null;      // ★ 无限血：默认态，一位不动
      const d = Number(dmg);
      if (!isFinite(d) || d <= 0) return null;
      const key = (String(src) === "eff") ? "eff" : "hit";
      const tt = (t == null ? 0 : (Number(t) || 0));
      let cur = monHpCur();
      const alive = cur > 0;
      const dealt = alive ? Math.min(cur, d) : 0;
      const over = d - dealt;
      cur = (cur - dealt);
      if (m) m.hpCur = cur;
      if (alive) MON_BOOK[key] += dealt;
      const rec = { kind: "absorb", t: tt, src: key, dmg: d, dealt: dealt, over: over, hp: cur, max: max, chr: String(chr || "") };
      MON_EVENTS.push(rec);
      if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
      // ★ 击败：每只怪**一生只发一次**（同刻去重），且只由「把血打到 0 的那一条伤害」发
      if (alive && cur <= 0 && m && !m.dead) {
        m.dead = true; m.deadAt = tt;
        const kill = { t: tt, src: key, dmg: d, dealt: dealt, over: over, chr: String(chr || ""), monId: (m.monId || ""), name: (m.name || "") };
        MON_EVENTS.push(Object.assign({ kind: "kill", hp: 0, max: max }, kill));
        if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
        MON_KILLS.push(kill);
      }
      return { dealt: dealt, over: over, dead: !!(m && m.dead), hp: cur };
    }
    /** ★ v498（J-8 批3 · D2 两态溢出）= 扣血唯一出处的**外层**：先填当前这只，填不下再按 `MON_MODE` 转给下一只
     *  ------------------------------------------------------------
     *  · **状态 1（`MON_MODE = 0`，默认）**「余量转移不重复计」：上一只剩余 5 受单次 10 ⇒ 它吃 5、
     *    下一只吃 **5**（原文「此时下一个会吃到 5 的伤害」）。**总扣血量 = 这一击的量**，账不重复。
     *  · **状态 2（`MON_MODE = 1`）**「额外计」：下一只吃 **10（临死那一击的全额）**（原文「此时下一个会吃到 10 的伤害」）；
     *    上一只已经吃掉 5 ⇒ 两本账合计比这一击多出 `全额 − 余量`（这就是两档数字差）。
     *  · 没有下一只活怪 ⇒ 余量照旧丢弃（= 批 2 的行为，逐位复现）；队列长度 ≤ 1 ⇒ 恒走这一条。
     *  返回：{ dealt（Σ 各只实扣）, over（最后一只剩下的余量）, dead（最后一只是否死）, hp, target（最后落在第几只）}。
     *  默认态（`hp = Infinity`）第一层就 null ⇒ 后续一行不走。 */
    function monAbsorb(dmg, t, src, chr) {
      const d0 = Number(dmg);
      const tt = (t == null ? 0 : (Number(t) || 0));
      let out = monAbsorbOne(d0, tt, src, chr);
      if (!out) return null;
      const key = (String(src) === "eff") ? "eff" : "hit";
      let sumDealt = out.dealt;
      let last = out;
      const guardMax = (Array.isArray(MON_QUEUE) ? MON_QUEUE.length : 0) + 2;
      let guard = 0;
      while (out.over > 0 && guard++ < guardMax) {
        const prevIdx = MON_IDX;
        const nxt = monAdvance(tt);
        if (!nxt) break;                                   // 没有下一只活怪 ⇒ 余量丢弃（批 2 行为）
        // 状态2 转「临死那一击的全额」（d0）；状态1 转「填不下的那一部分」（over）
        const pass = (MON_MODE === 1) ? d0 : out.over;
        MON_EVENTS.push({ kind: "over", t: tt, src: key, from: prevIdx, to: MON_IDX, dmg: pass, mode: MON_MODE });
        if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
        const o2 = monAbsorbOne(pass, tt, src, chr);
        if (!o2) break;
        sumDealt += o2.dealt;
        last = o2; out = o2;
      }
      return { dealt: sumDealt, over: last.over, dead: !!last.dead, hp: last.hp, target: MON_IDX };
    }
    /** ★ v498（J-8 批3 · D4 单次粒度）：一次命中按 **`oneHit` 逐次**判死（忠于 Wu 原话「受到**单次** 10 的伤害」）。
     *  ------------------------------------------------------------
     *  引擎的一行命中 = `dmgVal = oneHit × times + fixDmg`（`html` 里 `calcHit` 的算法），所以：
     *    · 前 `times−1` 段各 `oneHit`；
     *    · 最后一段 `oneHit + fixDmg`（固定伤害跟在这一行的最后一跳上，保证 `Σ 段 = dmgVal`）；
     *    · `oneHit` 不是正数（纯固定伤害 / 倍率 0 的行）⇒ 退回「整行一笔」，与批 2 口径一致。
     *  每段都走 `monAbsorb`（溢出/转火/两态由它决定）⇒ 同一行里可以「前 2 段打死 A、后 3 段打 B」。
     *  默认态（`hp = Infinity`）第一行就 null ⇒ 一次都不循环。 */
    function monAbsorbHit(r, t, src, chr) {
      const max = targetHpMax();
      if (!isFinite(max) || max <= 0) return null;         // ★ 无限血：默认态，一位不动
      const times = Math.max(1, Math.floor(Number(r && r.times) || 1));
      const one = Number(r && r.oneHit);
      const fix = Number(r && r.fixDmg);
      if (!isFinite(one) || one <= 0 || times <= 1) {
        return monAbsorb(Number(r && r.dmgVal) || 0, t, src, chr);   // 整行一笔（与批 2 逐位相同）
      }
      const fx = isFinite(fix) ? fix : 0;
      let last = null;
      for (let i = 0; i < times; i++) {
        const seg = (i === times - 1) ? (one + fx) : one;
        const o = monAbsorb(seg, t, src, chr);
        if (!o) break;
        last = o;
      }
      return last;
    }
    /** 当前目标剩余生命%；血量无限（默认态）⇒ 满血 100。
     *  只给「目标生命 自动填充」开关（FEATURES.monAutoCond，**默认关**）用 ——
     *  打开 = 用血条自动判 `目标生命` 条件；关闭 = 仍走「轴行手填 / 满足勾选」的旧口径。 */
    function monLifePct() {
      const max = targetHpMax();
      if (!isFinite(max) || max <= 0) return 100;
      const cur = monHpCur();
      if (!isFinite(cur)) return 100;
      return Math.max(0, Math.min(100, cur / max * 100));
    }
    // ★ v496 建 / ★ v497 扩充 / ★ v498（J-8 批3）接线：目标模型的对外入口
    //   批 2 已接线：`absorb`（扣血唯一出处，`TL.record` 与 `pushEff` 各调一次）、`pending/clearPending`
    //   （`runSimulation` 每事件末尾派发 `defeat` 用）、`resetRun`（开场满血）。
    //   批 3 接线：`setQueue/clearQueue`（多怪队列，运行期入口）、`setMode`（Wu 规格 6 的两态溢出开关）、
    //   `absorbHit`（D4 单次粒度，`TL.record` 改调它）、`switches/takeSwitches`（D3 转火 hook 的消费口）。
    //   ★ C681 接线：`switchTo`（轴级 `switchTarget` 事件切当前目标）、`noteClear`（清目标状态的旁路证据）。
    window.Mon = {
      rowOf: monRowOf,
      cur: curMon,
      key: currentTargetKey,
      canonKey: canonTargetKey,
      hpMax: targetHpMax,
      hpNorm: monHpNorm,
      lifePct: monLifePct,
      defense: targetDefense,
      defenseTerm: targetDefenseTerm,
      defaultId: MON_DEFAULT_ID,
      queue: function () { return MON_QUEUE; },
      idx: function () { return MON_IDX; },
      mode: function () { return MON_MODE; },
      // —— v497（批 2）——
      hpCur: monHpCur,
      absorb: monAbsorb,
      resetRun: monResetRun,
      // —— v498（批 3）——
      setQueue: monQueueSet,                                   // 装填多怪队列（`[]` = 回单怪）
      clearQueue: function () { MON_QUEUE = []; MON_IDX = 0; MON_SWITCHES = []; return 0; },
      setMode: function (m) { MON_MODE = (Number(m) === 1) ? 1 : 0; return MON_MODE; },   // 0 = 状态1（默认）/ 1 = 状态2
      absorbHit: monAbsorbHit,                                 // D4 单次粒度（按 oneHit 逐次判死）
      switches: function () { return MON_SWITCHES.slice(); },  // 待消费的转火记录（只读快照）
      takeSwitches: function () { const a = MON_SWITCHES; MON_SWITCHES = []; return a; },  // 消费（D3 hook 唯一调用点）
      // ★ parallel/switchtarget（C681）：轴级 `switchTarget` 事件的切换口 + 清状态证据口
      switchTo: monSwitchTo,                                   // 切当前目标（队列空 = null；找不到/同一个/尸体 = changed:false）
      noteClear: monNoteClear,                                 // 清目标状态的旁路证据（唯一调用点 = `_fireEvent`）
      events: function () { return MON_EVENTS.slice(); },
      book: function () { return Object.assign({}, MON_BOOK); },
      kills: function () { return MON_EVENTS.filter(function (e) { return e.kind === "kill"; }); },
      dead: function () { const m = curMon(); return !!(m && m.dead); },
      pending: function () { return MON_KILLS.slice(); },
      clearPending: function () { MON_KILLS = []; },
    };

    // ============================================================
    //  特性开关 FEATURES（重构设计\05 §C · B0 v362 首次接线 · ★ v397 迁移批 1 收口）
    // ------------------------------------------------------------
    //  ★ v397（2026-11-18 · 迁移批 1「删 D1 死代码」）：引擎里那 30 处「已声明化、旧内联残留」的
    //    死分支与 9 个角色专属状态对象（zf / mo / feiState / luState / qingState / qingRes /
    //    suoRes / aimState / qxState）已**物理删除**，`legacyRoleBranches` 里对应的开关位一并清掉 ——
    //    **回退通道改由 git 历史承担**（用户 2026-11-18 同意）。所以这张表现在默认是**空的**：
    //      · 没有任何默认条目（以前那一堆 `= false` 已经没有对象可关）；
    //      · 只在需要「临时关掉某角色的声明侧」时手工写 { "角色": true }（应急/反向自证用）。
    //        ⚠ 对批 1 删过旧内联的 8 个角色（清宵/锁暝/爱弥斯/陆·赫斯/莫宁/千咲/菲比/赞妮），
    //          写 true **不是回退**：旧代码已经不存在，只会把声明侧也关掉（数字会变）。
    //  现在的判据只有一条（见 legacyOn）：**该角色有没有 DATA_STATES 声明**
    //    · 有  → 声明侧（window.Mech 解释器接管，引擎里不该再有它的内联分支）
    //    · 没有 → 旧内联（尚未迁移的角色，行为与以前完全一致 —— 这是「保留对未迁移角色的支持」）
    // ============================================================
    window.FEATURES = window.FEATURES || {};
    FEATURES.legacyRoleBranches = Object.assign({}, FEATURES.legacyRoleBranches || {});
    // ★ v388：资源「获取侧」总开关（**默认打开** = 按原文自动积累；轴行「资源」填了值 = 手填优先）
    //   规则/间隔/窗口一律读 data\机制-状态.js 的 window.DATA_RES_GAIN（含原文出处），引擎不写死数值。
    //   开关（控制台/界面）：FEATURES.resAuto["今汐"] = false; recalc();  ← 关掉即回到「轴行手填」的旧口径
    //   ★ v420 迁移批 4-6：「默认打开」的角色**不再写在这里** —— 哪一格资源的获取侧默认开，
    //     由 `DATA_RES_GAIN[<角色>].auto: true` 声明（数据）；本行只负责把声明读成运行时开关的初值。
    //     （运行时勾选仍写 `FEATURES.resAuto[角色]`，那是开关状态、不是数据。）
    const _resAutoSeed = (function () {
      const out = {};
      const tbl = (window.DATA_RES_GAIN) || {};
      for (const k in tbl) {
        if (k.charAt(0) === "_") continue;
        if ((tbl[k] || {}).auto === true) out[k] = true;
      }
      return out;
    })();
    FEATURES.resAuto = Object.assign({}, _resAutoSeed, FEATURES.resAuto || {});
    // ★ v393（B12-D）/ v394 / v395：【霜渐效应】本体伤害「附加时造成冷凝伤害」总开关 —— **默认打开**。
    //   沿革：v393 官方原文只写「附加时会对目标造成冷凝伤害 / 层数越高伤害越高」，**没给倍率**
    //   （来源核对见 机制交流\63-霜渐本体与治疗跳数报告.md §1）→ 机制先落地、开关默认关；
    //   v394 用户给了公式 + 截图（10 层 203.77%），但截图线性口径与二次多项式在 n=1..9 冲突 → 仍默认关；
    //   **v395 用户 2026-11-18 修订裁定：霜渐改用「分段线性」**（1~10 层 0.1992n + 0.0458、
    //     ≥11 层 0.6792n − 4.7543，与截图逐层吻合：n=1 24.50% / n=10 203.78% / n=11 271.69% / n=13 407.53%）
    //     → 口径冲突消失，**开关转默认开**（用户明示「倍率已有明确值 → 正式开启」）。
    //   关掉仍然可用（反向自证/对照用）：FEATURES.xiangjianBody = false; recalc();
    FEATURES.xiangjianBody = (FEATURES.xiangjianBody === undefined) ? true : FEATURES.xiangjianBody;
    // ★ v496（J-8 批1）：「目标生命%」自动填充 —— **默认关**（默认态硬约束，见 Engine.Cond 的 autoVals 长注释）。
    //   打开 = 用血条自动判 `目标生命` 条件；关闭 = 仍走「轴行手填数值 / 满足勾选」的旧口径。
    //   批 1 没有 UI 入口（UI 另一条线在重做）：只能在控制台切 `FEATURES.monAutoCond = true; recalc();`。
    //   不进存档（旧档没有该字段、SAVE_VER 不升；批 2 接 UI 时再决定是否持久化）。
    FEATURES.monAutoCond = (FEATURES.monAutoCond === undefined) ? false : FEATURES.monAutoCond;
    function legacyOn(chr) {
      const cn = (typeof chrCN === "function") ? chrCN(chr) : chr;
      // 应急开关：显式写 true = 临时关掉该角色的声明侧（批 1 删过旧内联的角色慎用，见上）
      if (FEATURES.legacyRoleBranches[cn] === true) return true;
      // 失败安全：声明文件没载入 / 该角色没声明 → 走旧内联分支，不要静默少算
      const _S = window.DATA_STATES || {};
      return !_S[cn];
    }
    window.legacyOn = legacyOn;

    // ============================================================
    //  window.Approx —— **近似机制开关**（v423 · 用户 2026-11-19 明确要求）
    // ------------------------------------------------------------
    //  背景：有些机制原文只写了效果、**没给数值**（或根本没法统计），只能按近似算。
    //    最典型的是达妮娅【虚质粒子】（每次消耗多少 / 每段获得多少都没写，逐帧也找不出规律）。
    //    用户要求：**不要藏起来** —— 轴上看得见、当场能勾、有一份清单一查就知道哪些角色有这种缺陷。
    //
    //  唯一数据来源：`data\机制-状态.js` 的 `window.DATA_APPROX.items`（每条 = 一个近似项，
    //    带 lack/now/off/effect/def/wired/hint/skills/inputs/delta 十个字段，见那边的表头注释）。
    //    清单文档：`机制交流\98-近似机制清单.md`（本表是它的源头，加一条要两边都改）。
    //
    //  语义（用户给定）：**默认「开」= 默认认为它成立**（例如达妮娅默认「吃到了消耗虚质粒子带来的 buff」）；
    //    关掉 = 吃不到。手填数值（`inputs`）填了就用填的值，不填就按当前近似。
    //
    //  引擎侧只做四件事，**不认识任何角色名 / 机制名**：
    //    ① `Approx.on(id)` / `Approx.val(id,key)`  —— 喂给声明侧表达式（`approx('<id>')` / `approxV('<id>','<key>')`）
    //    ② `Approx.set` / `Approx.setVal`          —— 轴上勾选 / 填值时写回（并落存档）
    //    ③ `Approx.rowHtml(chr, sid)`              —— **轴行内**那一行短提示 + 勾选框（不弹窗、不切页面）
    //    ④ `Approx.barHtml()`                      —— 轴表顶部一窄条汇总（当前哪些近似项是开着的）
    //  ★ 开关状态住 `FEATURES.approx`（id → bool，只存用户改过的），手填值住 `FEATURES.approxVals`；
    //    两者都进存档（`APPROX` 字段，旧档没有 → 全部回落默认值，`SAVE_VER` 不用升）。
    //  ★ 拼错 id 的处理：`approx('xxx')` 读到未声明的 id 时**返回 true**（fail-safe，不让一条拼错的
    //    门静默关掉整条机制），同时记进 `window.__APPROX_MISS`；schema-check S5 把拼错当硬错误。
    // ============================================================
    const APPROX_DEF = (function () {
      const out = {};
      for (const it of ((window.DATA_APPROX || {}).items || [])) { if (it && it.id) out[it.id] = it; }
      return out;
    })();
    FEATURES.approx = Object.assign({}, FEATURES.approx || {});
    FEATURES.approxVals = Object.assign({}, FEATURES.approxVals || {});
    window.__APPROX_MISS = window.__APPROX_MISS || [];
    const Approx = {
      items: function () { return ((window.DATA_APPROX || {}).items || []); },
      def: function (id) { return APPROX_DEF[id] || null; },
      // 开关：没改过 → 用声明里的 def（缺省 true）
      on: function (id) {
        const it = APPROX_DEF[id];
        if (!it) { if (window.__APPROX_MISS.indexOf(String(id)) < 0) window.__APPROX_MISS.push(String(id)); return true; }
        const v = FEATURES.approx[id];
        return (v === undefined) ? (it.def !== false) : !!v;
      },
      set: function (id, on) {
        if (!APPROX_DEF[id]) return false;
        FEATURES.approx[id] = !!on;
        return true;
      },
      // 手填值：没填 = null（「不填就按当前近似」）；填了统一夹到声明的 [min,max]
      raw: function (id, key) {
        const m = FEATURES.approxVals[id];
        if (!m || m[key] === undefined || m[key] === null || m[key] === "") return null;
        const n = Number(m[key]);
        return isFinite(n) ? n : null;
      },
      val: function (id, key) { const v = this.raw(id, key); return (v === null) ? 0 : v; },
      setVal: function (id, key, v) {
        const it = APPROX_DEF[id];
        if (!it) return false;
        const decl = ((it.inputs || []).filter(function (x) { return x.key === key; })[0]) || null;
        if (!decl) return false;
        FEATURES.approxVals[id] = Object.assign({}, FEATURES.approxVals[id] || {});
        if (v === null || v === undefined || v === "") { delete FEATURES.approxVals[id][key]; return true; }
        let n = Number(v);
        if (!isFinite(n)) { delete FEATURES.approxVals[id][key]; return true; }
        const lo = (typeof decl.min === "number") ? decl.min : 0;
        const hi = (typeof decl.max === "number") ? decl.max : 1e9;
        FEATURES.approxVals[id][key] = Math.max(lo, Math.min(hi, n));
        return true;
      },
      // 本行要出哪些近似项。
      //   · `skills` 里写 `"*"` 的 = **全局项**（与角色无关，任何轴行都该能就地勾）
      //   · 其余按「技能 code 命中 + （chr 空 = 全局，或角色匹配）」筛
      //   ★ v425：`"*"` 是为了让「武器谐振层数 / 长窗口常驻 / 叠层按满层…」这些全局项
      //     也能在轴行里就地勾（用户口径：不要只挂在顶部条上）。全局项在 rowHtml 里
      //     **合并成一行**，所以行高不会被刷屏。
      forRow: function (chr, sid) {
        const cn = String((typeof chrCN === "function") ? chrCN(chr) : (chr || ""));
        const code = String(sid == null ? "" : sid);
        return this.items().filter(function (it) {
          if (!it || !it.id) return false;
          const sk = Array.isArray(it.skills) ? it.skills : [];
          const any = sk.indexOf("*") >= 0;
          if (!any && sk.indexOf(code) < 0) return false;
          if (it.chr && it.chr !== cn) return false;
          return true;
        });
      },
      // 轴行内提示（一小行文字 + 勾选框 + 可选手填框）。立即重算，不弹窗、不切页面。
      //   ★ v425：拆两段 —— 角色专属项逐条一行；全局项（`"*"`）**合并成一行**（`全局近似：[✓]A [✓]B`）。
      rowHtml: function (chr, sid) {
        const list = this.forRow(chr, sid);
        if (!list.length) return "";
        const self = this;
        const esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
        const isAny = function (it) { return (Array.isArray(it.skills) ? it.skills : []).indexOf("*") >= 0; };
        const box = function (it) {
          const on = self.on(it.id);
          return '<label style="cursor:pointer;white-space:nowrap" title="' + esc("缺什么：" + (it.lack || "")
            + "\n\n现在怎么算：" + (it.now || "") + "\n\n关掉怎么算：" + (it.off || "")
            + "\n\n影响：" + (it.effect || "") + "\n\n开/关的差：" + (it.delta || "")) + '">'
            + '<input type="checkbox" ' + (on ? "checked" : "") + ' style="width:11px;height:11px;accent-color:var(--gold);cursor:pointer;vertical-align:-1px"'
            + ' onchange="setApprox(\'' + it.id + '\', this.checked)" onclick="event.stopPropagation()">'
            + (it.chr ? esc(it.chr) + "·" : "") + esc(it.name) + (it.wired === false ? "（登记）" : "")
            + '</label>';
        };
        const own = list.filter(function (it) { return !isAny(it); }).map(function (it) {
          const on = self.on(it.id);
          const col = on ? "var(--gold)" : "var(--txt3)";
          const inputs = (it.inputs || []).filter(function (f) {
            return !Array.isArray(f.skills) || !f.skills.length || f.skills.indexOf(String(sid)) >= 0;
          }).map(function (f) {
            const cur = self.raw(it.id, f.key);
            const ph = (f.defNull === false) ? "" : "近似";
            return '<label style="white-space:nowrap;color:var(--txt3)" title="' + esc(f.note || "") + '">'
              + esc(f.label) + '<input type="number" min="' + (typeof f.min === "number" ? f.min : 0) + '" max="' + (typeof f.max === "number" ? f.max : "") + '" step="any"'
              + ' value="' + (cur === null ? "" : cur) + '" placeholder="' + ph + '"'
              + ' style="width:44px;font-size:10px;padding:1px 3px;margin:0 2px 0 2px' + (cur === null ? ";opacity:.55" : ";border-color:var(--gold);color:var(--gold)") + '"'
              + ' onchange="setApproxVal(\'' + it.id + '\',\'' + f.key + '\',this.value)"'
              + ' onclick="event.stopPropagation()">' + esc(f.unit || "") + '</label>';
          }).join("");
          return '<div style="font-size:9px;line-height:1.5;color:' + col + ';white-space:nowrap">'
            + '<label style="cursor:pointer" title="' + esc("缺什么：" + (it.lack || "") + "\n\n现在怎么算：" + (it.now || "") + "\n\n关掉怎么算：" + (it.off || "")) + '">'
            + '<input type="checkbox" ' + (on ? "checked" : "") + ' style="width:11px;height:11px;accent-color:var(--gold);cursor:pointer;vertical-align:-1px"'
            + ' onchange="setApprox(\'' + it.id + '\', this.checked)" onclick="event.stopPropagation()">'
            + ' ⚠「' + esc(it.name) + '」' + esc(it.hint || "") + '：<b>' + (on ? "计入" : "不计") + "</b></label>"
            + inputs + (it.wired === false ? '<span style="opacity:.7">（登记项·暂不影响数字）</span>' : "")
            + '</div>';
        }).join("");
        const glob = list.filter(isAny);
        const globLine = glob.length
          ? '<div style="font-size:9px;line-height:1.5;color:var(--txt3);white-space:nowrap">⚠ 全局近似：'
            + glob.map(box).join(" ") + '</div>'
          : "";
        return own + globLine;
      },
      // 轴表顶部汇总条：一眼看到「当前哪些近似项是开着的」，也能就地勾
      barHtml: function () {
        const items = this.items();
        if (!items.length) return "";
        const self = this;
        const esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
        const axisChrs = (function () {
          const s = new Set();
          for (const r of (axisState || [])) { if (r && r.chr) s.add(String(chrCN(r.chr))); }
          return s;
        })();
        const onCnt = items.filter(function (it) { return self.on(it.id); }).length;
        const wired = items.filter(function (it) { return it.wired !== false; }).length;
        const one = function (it) {
          const on = self.on(it.id);
          // 本轴里没有这个角色、也不是全局项 → 灰着显示（仍可勾，方便提前设好）
          const here = (!it.chr) || axisChrs.has(String(it.chr));
          return '<label style="cursor:pointer;white-space:nowrap;margin-right:10px;opacity:' + (here ? 1 : .45) + ';color:' + (on ? "var(--gold)" : "var(--txt3)") + '"'
            + ' title="' + esc("缺什么：" + (it.lack || "") + "\n\n现在怎么算：" + (it.now || "") + "\n\n关掉怎么算：" + (it.off || "") + "\n\n影响：" + (it.effect || "") + "\n\n开/关的差：" + (it.delta || "")) + '">'
            + '<input type="checkbox" ' + (on ? "checked" : "") + ' style="width:12px;height:12px;accent-color:var(--gold);cursor:pointer;vertical-align:-1px"'
            + ' onchange="setApprox(\'' + it.id + '\', this.checked)">'
            + (it.chr ? esc(it.chr) + "·" : "") + esc(it.name) + (it.wired === false ? "（登记）" : "")
            + "</label>";
        };
        return '⚠ 近似机制（原文没给数值/只能近似）：共 <b>' + items.length + "</b> 项、已接进计算 <b>" + wired
          + "</b> 项、当前开着 <b>" + onCnt + "</b> 项（勾选＝认为它成立；取消＝不计）<br>"
          + items.map(one).join("");
      },
    };
    window.Approx = Approx;
    // 表达式侧的两个取值器（声明里写 `approx('id')` / `approxV('id','key')`）
    function approxOn(id) { return window.Approx ? window.Approx.on(id) : true; }
    function approxVal(id, key) { return window.Approx ? window.Approx.val(id, key) : 0; }
    // `_fn` 用 `new Function` 生成表达式（作用域是全局）→ 兜底函数必须挂在 window 上，
    //   否则拼错变量的报错会变成「_noApprox is not defined」这种误导信息（C364 抓到过）。
    window.__approxOn = approxOn;
    window.__approxV = approxVal;
    // 界面写回（勾选 / 手填）：立即重算 + 落存档（与资源列勾选同一体验：数字马上变）
    function setApprox(id, on) {
      if (window.Approx && window.Approx.set(id, on)) { uiSave(); }
    }
    function setApproxVal(id, key, v) {
      if (window.Approx && window.Approx.setVal(id, key, v)) { uiSave(); }
    }
    window.setApprox = setApprox;
    window.setApproxVal = setApproxVal;

    // ============================================================
    //  window.AxisIn —— **轴级输入**（v430 未建模批 2 · 103 号 §9 批 2）
    // ------------------------------------------------------------
    //  背景：有 3 条「引擎算得清、但缺输入口」的机制被登记成近似项（98 号 4.2 / 4.3 / 9.14）：
    //    ① 谐度破坏的**基础值档位**（原文 1C=716 / 3C=2149 / 4C=10027，旧实现一律 4C）
    //    ② **目标阶级**（原文多处限定「怒涛级或海啸级目标」，旧实现按「就是怒涛/海啸」常驻）
    //    ③ 武器谐振里「每层 X%」效果的**当前层数**（旧实现一律按各自最大层）
    //  它们不是「算不清」，而是**目标与装备的参数没有入口** —— 所以不做近似开关（开关会与「你填的档位」
    //  互相打架），改成一个**整条轴共用的输入**。默认值刻意等于旧口径 → 862 张基准卡与两条预设基线一位不动。
    //
    //  唯一数据来源：`data\机制-状态.js` 的 `window.DATA_AXIS_FIELDS._axis`
    //    `{ title, hint, fields:[{ key, label, type:"select"|"int"|"number", min, max, def, opts?, unit?, note }] }`
    //    （与角色行手填字段 `DATA_AXIS_FIELDS["<角色>"]` 同一张表、同一套「声明 → 通用渲染 → 通用写回」，
    //      区别只有两点：整条轴共用、不写回任何轴行。）
    //  引擎侧只做三件事（**不认识任何角色名 / 机制名**）：
    //    ① `AxisIn.val(key)`  —— 取值（未声明 = 0；有声明 = 用户改过的值，否则 `def`）
    //    ② `AxisIn.set(key,v)`—— 写回（夹在 [min,max] / select 必须命中 opts）+ 落存档
    //    ③ `AxisIn.html()`    —— 轴表顶部那一行**行内**输入（不弹窗、不切页；改完立即重算）
    //  表达式侧：`axisVal('<key>')`（声明里读轴级输入；未声明的 key 恒 0，schema-check 把拼错当硬错误）。
    //  ★ 状态住 `FEATURES.axisIn`（key → 值，只存用户改过的），进存档（`AXISIN` 字段；旧档没有 → 全默认，`SAVE_VER` 不升）。
    //  ★ `AxisIn.reset()` 把用户改的全清掉（回默认）—— 基准/测试每个用例前后都要调，避免串味。
    // ============================================================
    const AXIS_IN_DEF = (function () {
      const d = ((window.DATA_AXIS_FIELDS || {})._axis) || {};
      const out = { fields: Array.isArray(d.fields) ? d.fields : [], byKey: {} };
      for (const f of out.fields) { if (f && f.key) out.byKey[f.key] = f; }
      return out;
    })();
    FEATURES.axisIn = Object.assign({}, FEATURES.axisIn || {});
    window.__AXIS_IN_MISS = window.__AXIS_IN_MISS || [];
    const AxisIn = {
      decl: function () { return ((window.DATA_AXIS_FIELDS || {})._axis) || null; },
      fields: function () { return AXIS_IN_DEF.fields; },
      def: function (key) { const f = AXIS_IN_DEF.byKey[key]; return f ? f.def : 0; },
      // 取值：没改过 → 声明的 def；改过 → 用户值（有界字段再夹一次，防存档手改越界）
      val: function (key) {
        const f = AXIS_IN_DEF.byKey[key];
        if (!f) { if (window.__AXIS_IN_MISS.indexOf(String(key)) < 0) window.__AXIS_IN_MISS.push(String(key)); return 0; }
        const raw = FEATURES.axisIn[key];
        let v = (raw === undefined || raw === null || raw === "") ? f.def : Number(raw);
        if (!isFinite(v)) v = f.def;
        if (f.type === "select") {
          const ok = (f.opts || []).some(function (o) { return Number(o.v) === Number(v); });
          if (!ok) v = f.def;
        } else {
          const lo = (typeof f.min === "number") ? f.min : -Infinity;
          const hi = (typeof f.max === "number") ? f.max : Infinity;
          v = Math.max(lo, Math.min(hi, v));
          if (f.type === "int") v = Math.round(v);
        }
        return Number(v);
      },
      set: function (key, v) {
        const f = AXIS_IN_DEF.byKey[key];
        if (!f) return false;
        let n = Number(v);
        if (!isFinite(n)) { delete FEATURES.axisIn[key]; return true; }
        if (f.type === "select") {
          if (!(f.opts || []).some(function (o) { return Number(o.v) === n; })) return false;
        } else {
          const lo = (typeof f.min === "number") ? f.min : -Infinity;
          const hi = (typeof f.max === "number") ? f.max : Infinity;
          n = Math.max(lo, Math.min(hi, n));
          if (f.type === "int") n = Math.round(n);
        }
        FEATURES.axisIn[key] = n;
        return true;
      },
      reset: function () { FEATURES.axisIn = {}; return true; },
      // 当前口径的一句话（「现在按什么算」）—— 轴表顶部那一条就是用这个拼的
      describe: function (key) {
        const f = AXIS_IN_DEF.byKey[key];
        if (!f) return "";
        const v = this.val(key);
        if (f.type === "select") {
          const o = (f.opts || []).filter(function (x) { return Number(x.v) === v; })[0];
          return (o ? o.label : String(v));
        }
        if (key === "weaponLy") return (v < 0) ? "满层（各效果按自己上限）" : (v + " 层");
        return String(v) + (f.unit || "");
      },
      // 轴表顶部的**行内**输入条（改完立即重算 + 落存档）。无声明 → 空串（不影响旧界面）
      html: function () {
        const d = this.decl();
        if (!d || !Array.isArray(d.fields) || !d.fields.length) return "";
        const self = this;
        const esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
        const one = function (f) {
          const v = self.val(f.key);
          const tip = esc((f.note || "") + "\n\n现在按：" + self.describe(f.key));
          let inp;
          if (f.type === "select") {
            inp = '<select onchange="setAxisIn(\'' + f.key + '\', this.value)" title="' + tip + '"'
              + ' style="font-size:11px;padding:1px 3px;margin:0 3px 0 2px">'
              + (f.opts || []).map(function (o) {
                return '<option value="' + o.v + '"' + (Number(o.v) === v ? " selected" : "") + ">" + esc(o.label) + "</option>";
              }).join("") + "</select>";
          } else {
            inp = '<input type="number" min="' + (typeof f.min === "number" ? f.min : 0) + '" max="' + (typeof f.max === "number" ? f.max : "") + '"'
              + ' step="' + (f.type === "int" ? 1 : "any") + '" value="' + v + '"'
              + ' onchange="setAxisIn(\'' + f.key + '\', this.value)" title="' + tip + '"'
              + ' style="width:52px;font-size:11px;padding:1px 3px;margin:0 2px">'
              + esc(f.unit || "");
          }
          return '<label style="white-space:nowrap;margin-right:12px" title="' + tip + '">'
            + esc(f.label) + "：" + inp + "</label>";
        };
        return '<span style="color:var(--txt3)">🎯 ' + esc(d.title || "轴级输入") + "：</span>"
          + d.fields.map(one).join("")
          + '<span style="opacity:.75">（现在：'
          + d.fields.map(function (f) { return esc(f.label) + "=" + esc(self.describe(f.key)); }).join("；")
          + "）</span>"
          + (d.hint ? '<div style="opacity:.75;margin-top:2px">' + esc(d.hint) + "</div>" : "");
      },
    };
    window.AxisIn = AxisIn;
    // 表达式侧的取值器（声明里写 `axisVal('<key>')`）
    function axisVal(key) { return window.AxisIn ? window.AxisIn.val(key) : 0; }
    window.__axisVal = axisVal;
    // 界面写回：立即重算 + 落存档（与资源列勾选、近似开关同一体验）
    function setAxisIn(key, v) {
      if (window.AxisIn && window.AxisIn.set(key, v)) { uiSave(); }
    }
    window.setAxisIn = setAxisIn;

    // ============================================================
    //  window.DiagStatusHtml —— 「按角色」的机制状态诊断行（v411 迁移批 3c）
    // ------------------------------------------------------------
    //  为什么要它：64 号 §2 的「U 类」3 处 = 面板/诊断里的角色名硬编码。其中**纯展示**的两处
    //  （莫宁的资源机器 / 爱弥斯的震谐轨迹）此前写成 `cn === "莫宁"` / `cn === "爱弥斯"` 的模板分支；
    //  现在状态行的**内容**由 `data\机制-状态.js` 的 `window.DATA_DIAG` 描述，这里只做通用渲染：
    //    · 每个条目：`{ who, title, fields: [[标签, 取值 key, 可选尾缀], …] }`
    //    · `who` 与「本行角色」按 chrSame 比（拼音/中文键都认），不匹配 → 不渲染
    //    · `ctx` 是该子对象本身（`runSimulation().mo` / `.aim`）—— 没有（角色不在队）→ 不渲染
    //    · 布尔渲染「是 / 否」；尾缀里写 `{其它key}` 会被替换（如 `/30（峰值 {peak}）`）
    //  ★ 放在引擎段（加载即注册）而不是 UI 函数里，是为了让测试能直接喂假上下文断言 HTML（C367）。
    //  ★ 新增一条诊断行：只加数据（`DATA_DIAG`），不要在这里写角色名。
    // ============================================================
    window.DiagStatusHtml = function (cn, LR) {
      const D = (typeof window !== "undefined" && window.DATA_DIAG) || {};
      const _fmt = function (v) { return (typeof v === "boolean") ? (v ? "是" : "否") : String(v == null ? "—" : v); };
      return Object.keys(D).map(function (k) {
        const d = D[k], c = LR && LR[k];
        if (!c) return "";
        if (d.who && !chrSame(d.who, cn)) return "";
        const parts = (d.fields || []).map(function (f) {
          const tail = f[2]
            ? String(f[2]).replace(/\{(\w+)\}/g, function (_, kk) { return _fmt(c[kk]); })
            : "";
          return f[0] + " <b>" + _fmt(c[f[1]]) + "</b>" + tail;
        });
        return '<div class="harm-res" style="margin-top:6px">' + (d.title || k) + "：" + parts.join(" ｜ ") + "</div>";
      }).join("");
    };

    // ============================================================
    //  window.SetRecommendHtml —— 「官方推荐套装」只读展示行（v424 批 5-2 · D1 · 97 号 §D1）
    // ------------------------------------------------------------
    //  背景：项目里只有一张套装表（`data\方案-配装.js` 的 `DATA_ECHO_CONFIG`），引擎直接拿它算 2/5 件套
    //    —— 「官方推荐」和「你实际穿的」是同一个字段，官方推荐根本看不见。
    //  本函数只做**展示**：读 `data\声骸-推荐.js` 的 `window.DATA_SET_RECOMMEND`，口径：
    //    · `source:"official"` = 官方 WIKI 当期推荐（38 号表 A 的「主流声骸」）
    //    · `source:"manual"`   = WIKI 没有推荐模块时的兜底（露西 / 丽贝卡），带 `manualWhy`
    //    · 与当前配装（`ECHO_CONFIG[chr].set` 的套装名）比对 → 「一致 / 不一致」；**不改任何配置**
    //    · `match:"diverge"`（与 appfeng 缓存口径不同）额外标一句，避免以后又当成数据错
    //  ★ 放在引擎段（加载即注册）而不是 UI 里：测试可以直接调它断言 HTML（C400）。
    //  ★ 这张表不进 DATA_FILES（只读 + 注释密集），所以「保存源数据」不会碰它。
    // ============================================================
    window.SetRecommendHtml = function (cn, curSetName) {
      const T = (typeof window !== "undefined" && window.DATA_SET_RECOMMEND) || {};
      const key = Object.keys(T).filter(function (k) { return k.charAt(0) !== "_" && chrSame(k, cn); })[0];
      if (!key) return "";
      const r = T[key] || {};
      const _sets = (r.sets || []).join(" + ") || "—";
      const _src = (r.source === "manual")
        ? "人工覆盖（" + (r.manualWhy || "官方无推荐模块") + "）"
        : "官方推荐";
      const _cur = String(curSetName || "");
      const _same = _cur && (r.sets || []).some(function (s) { return s === _cur; });
      const _badge = _cur
        ? (_same
          ? '<span style="color:#6ee7a8">✓ 与当前配装一致</span>'
          : '<span style="color:#e8a33d">≠ 与当前配装不同（当前：' + _cur + '）</span>')
        : "";
      const _div = (r.match === "diverge")
        ? '<span style="color:var(--txt3);font-size:10px">（appfeng 缓存写的是 ' + ((r.appfeng || []).join(" / ") || "—") + '，两者不一致属正常分歧）</span>'
        : "";
      const _cost = r.cost
        ? '<div style="font-size:10px;color:var(--txt3);margin-top:2px">官方主词条：'
        + (r.cost.alloc || "") + " ｜ 4C：" + (r.cost.c4 || "—") + " ｜ 3C：" + (r.cost.c3 || "—")
        + " ｜ 1C：" + (r.cost.c1 || "—") + "</div>"
        + (r.subs ? '<div style="font-size:10px;color:var(--txt3)">官方副词条：' + r.subs + "</div>" : "")
        : "";
      return '<div style="margin-top:6px;font-size:11px;color:var(--txt2)">'
        + "📖 <b>推荐配装（只读）</b>：" + _sets + "　<span style=\"color:var(--txt3)\">" + _src + "</span>　" + _badge
        + _div + _cost + "</div>";
    };

    // ============================================================
    //  window.Mech —— 声明式角色机制解释器（B0 · v362）
    // ------------------------------------------------------------
    //  职责：只做解释，不认识任何角色名。规则全部来自数据：
    //    data\机制-状态.js → DATA_STATES[角色] = { res, rules[] }（资源/层数/形态/窗口）
    //    data\机制-修正.js → DATA_MODS[] = [{ chr, when, set, add }]（命中内条件乘区）
    //  只在 FEATURES.legacyRoleBranches[角色] === false 的角色上生效（否则旧内联分支还在跑，
    //  解释器一律不介入，避免双算）。
    //  钩子位置（与旧内联代码一一对应，改顺序等于改结算顺序）：
    //    Mech.initTeam   → runSimulation 开头建状态（替代 qingState/qingRes 等 13 个对象）
    //    Mech.manual     → 轴行「前置/满足」顶资源
    //    Mech.pre        → 每次事件命中前：快照资源 + 施加 gain/set/clear
    //    Mech.hitAdds    → Engine.Damage.hit 内：按 before 规则求 add/use（原内联数值分支）
    //    Mech.post       → 每次事件命中后：target/take/append/emit/log
    //    Mech.harm       → 处决·震谐·集谐结算后：按 whenDetail 匹配
    //  表达式：声明里的字符串一律走 new Function 求值，可用变量
    //    res.<资源> / target.<状态名> / chain / removed / pre / flag / t / min / max
    //    （target 里没写过的状态读出来是 0，不会变成 NaN）
    // ============================================================
    window.Mech = (function () {
      const _fns = new Map();
      // ★ v410 迁移批 3b（26 号 §4.20 D69）：`hasBuff` 的缺省实现 —— 没有生效 buff 表时恒为 false
      function _noBuff() { return false; }
      // ★ v527（J-94-b）：`wears(setId)` 的缺省实现 —— 没有声明者状态时恒为 false（不静默放宽）
      function _noWears() { return false; }
      // ★ v596（J-126）：`onfieldIs(x)` 的缺省实现 —— 没有「本拍在场者」上下文时恒为 false
      //   （fail-closed：宁可判「不在场」，不许凭空放行 —— 与 `buffOn` 的缺省同一条口径）。
      function _noOnfield() { return false; }
      // ★ v527（J-94-b）：`wears(setId)` —— 「**声明者本人**穿这套吗」的表达式侧入口。
      //   判据**唯一出处** = `Engine.Buff.wearsSet`（v481 · D276/D288：读 `echoCfg(chr).set` 与套装 id 全等），
      //   这里只做「按声明者状态取 chr」这一层，不新造第二种比法（D156/D182）。
      //   为什么需要它：静态条目的 `fromSet` 门在规则侧**不存在**（`_mkBuff` 不支持 `fromSet`，v480 已登记），
      //   而本批要把套装 p5 的触发面从「技能白名单」改成「**真的附加了效应**」⇒ 规则必须自己带「本人穿」门。
      //   第一个用户 = 爱弥斯 【长路启航之星】五件套（`clqz_p5c`，见 `data\机制-状态.js`）。
      // ★ v423：近似开关的缺省实现（`_env` 里挂的是全局 `approxOn/approxVal`，这两个只在
      //   构造 env 时被显式覆盖的场合兜底；未声明 id 一律「开」，见 window.Approx 的注释）
      function _noApprox() { return true; }
      function _zeroApproxV() { return 0; }
      // ★ v430：轴级输入的缺省实现（`axisVal('<key>')` 在 env 没覆盖时兜底）
      function _zeroAxisV() { return 0; }
      // 把 hooks.buffMap 包成表达式里的 `hasBuff(id)`（「这条 id 现在生效吗」）
      //   ★ v588（112 号 §7.108 P0-2）：再挂一个 `hasBuff.on(id, t)` —— 回答的是**另一个问题**：
      //     `hasBuff(id)` = 「这条 id 开过窗、还在表里」（静态窗口过期后**不会**从 buffMap 删掉，
      //     只有 `nowActive` 按 start/end 过滤），所以它对「此刻还有没有这个状态」**会答 yes**；
      //     `hasBuff.on(id, t)` = 「这条窗**此刻**覆盖 t」（判据与 `nowActive` 的 `t>=start && t<=end`
      //     **逐字同源**，不是新造第二套）。
      //   为什么要它：虚湮之线的「拥有」是**时刻判据**（15 秒窗），而 `hasBuff` 那种「开过就算」的读法
      //   会把过期状态当成还在（击败/解弦视界两条判据都会因此偏宽）。表达式侧入口 = `buffOn(id)`，
      //   由 `_env` 按本次事件的 `t` 绑定（见 `_env` 末尾），规则里只写 `buffOn('x')`。
      function _buffHas(hooks, targetKey) {
        const bm = hooks && hooks.buffMap;
        if (!bm) return _noBuff;
        // ★ parallel/cons3（C670）：目标绑定窗只对**本次上下文目标**成立；事件显式 target 与命中当前目标都可传。
        const key = String(targetKey == null || targetKey === "" ? currentTargetKey() : targetKey);
        const targetOk = function (b) { return !!b && (!b.target || String(b.target) === key); };
        const f = function (id) { const b = bm.get(String(id)); return !!b && targetOk(b); };
        f.on = function (id, t) {
          const b = bm.get(String(id));
          return !!b && targetOk(b) && (t >= b.start && t <= b.end);
        };
        // ★ parallel/u（C656）：`buffOnFor(id, chr)` = 「这条窗此刻有效，且实际受益人包含 chr」。
        //   电髓的持有人由静态 `forNext` 实例的 `forChr` 记录；旧 `hasBuff(id)` 只看 id 在不在表里，
        //   既分不出持有人，也会把已过期条目当成仍有效。这里与 `buffOn` 共用同一时刻判据。
        f.for = function (id, chr, t) {
          const b = bm.get(String(id));
          if (!b || !targetOk(b) || !(t >= b.start && t <= b.end)) return false;
          const list = b.forChr ? (Array.isArray(b.forChr) ? b.forChr : [b.forChr]) : [b.owner || b.chr];
          return list.some(function (c) { return chrSame(c, chr); });
        };
        return f;
      }
      function _fn(expr) {
        let f = _fns.get(expr);
        if (!f) {
          f = new Function("env",
            "var res=env.res,target=env.target,chain=env.chain,removed=env.removed,pre=env.pre,flag=env.flag,t=env.t,duet=env.duet,min=Math.min,max=Math.max,"
            // ★ v400 迁移批 2-3：补 4 个数学函数（通用，不认角色名）——
            //   「每 0.5 秒涨 1 层」这类按时间补齐的声明要用 floor（尤诺【苍白死光的祝颂】）。
            + "floor=Math.floor,ceil=Math.ceil,round=Math.round,abs=Math.abs,"
            + "segs=env.segs,mode=env.mode,resCol=env.resCol,"
            // v374 B4：本次命中的施放信息（通用，不认识角色名）——
            //   auto   : 是否自动派生命中（周期性召唤/后台协同 = 非「角色直接造成的伤害」）
            //   stype  : 技能伤害类型（sd.type，如 "声骸" / "重击"）
            //   cast   : 施放类型数组（sd.castTypes||[]，如 ["共鸣技能","声骸"]）
            //   code   : 技能 code（与 when.skill 同源，便于声明里做等价比较）
            + "auto=env.auto,stype=env.stype,cast=env.cast||[],code=env.code||'',mainMult=env.mainMult||0,"
            // v378 B6：spend = 轴行「消耗」列（null = 没填）；effName/effStacks = 附加即结算的效应名与层数
            + "spend=env.spend,effName=env.effName||'',effStacks=env.effStacks||0,"
            // ★ parallel/ssc2（C692）：`effSrc` = 这一笔**效应伤害的记账来源**（`Mech.effectDamage` 的账本字段）。
            //   目前只有两个取值：`"dotStep"`（周期 DOT 跳伤，`TL.dotStep` 产出）/ `"pushEff"`（其余全部：
            //   附加即结算 / 主动结算 / 引爆 / 震谐响应 …；霜冻→霜渐的别名笔带 `:alias` 后缀）。
            //   为什么数据侧要看得见它：DOT 是**挂在目标身上的环境量**，引擎没有「这个 DOT 是谁附加的」账
            //   （98 号 §33.1 登记「按谁算都会错」）⇒ 需要按归属用它的规则必须能把这一支排除掉（穗穗 C2）。
            + "effSrc=env.effSrc||'',"
            // ★ parallel/dotowner（C694）：`effOwner` = **这一笔效应伤害的归属人**（逐角色归属账的读口）——
            //   · DOT 跳伤（`src:"dotStep"`）：账本 `targetState[效应].own` 说「全部层数都是他附加的」⇒ 就是他；
            //     多来源 / 没账本 / 账本与层数对不上 ⇒ **空串**（= 归属不明，消费者必须当作「不触发」并登记）。
            //   · 其余来源（附加即结算 / 主动结算 / 引爆 / 震谐响应）⇒ 结构性归属 = 本事件施放者（既有口径）。
            //   为什么数据侧要它：穗穗 C2 的「造成对应异常效应伤害后 → 收益给**触发效果的角色**」，
            //   用 `evChr` 会把 DOT 误发给**当前事件**的施放者（C692 当年只能整支排除 DOT，98 号 §33.1）。
            + "effOwner=env.effOwner||'',"
            // ★ v405 迁移批 2a-2：`evChr` = **本次事件是谁施放的**（轴行 chr 原样，可能是拼音键）。
            //   与「声明者自己」刻意分开：`forChr` / 名字模板里可以写 `{evChr}`，用来表达
            //   「把这条 buff 给**触发者**」——事件驱动语义，不认角色名。
            //   第一个用户：穗穗 C2（触发异常效应者暴伤 +50%，触发者可能是队友达妮娅）。
            + "evChr=env.evChr||'',"
            // ★ lane-ev1（EV-1 · 统一轴级非伤害事件契约）：**事件行的四个可选字段**
            //   `evKind`   = 事件类型（`"damaged"|"revive"|"fieldEnter"|"modeSwitch"|"lockOn"`）
            //   `evMode`   = 行上的 `mode`（`modeSwitch` 的新模态；别的类型可当「在哪个模态下发生的」参考值）
            //   `evTarget` = 行上的 `target`（受击/复活/锁定对象的名字，原样字符串）
            //   `hpAfter`  = 行上的 `hpAfter`（没填 = `null` —— 声明里用 `hpAfter != null` 判「玩家填了」）
            //   `evNote`   = 行上的 `note`（原样字符串，只做表达用）
            //   `evSelf`   = 本规则声明者是不是**事件主体**（`damaged`/`revive` 的「自己」；`anyChr` 规则里用得上）
            //   非事件档（命中 / 效应 / 击败）这些值一律是缺省（""/null/false）⇒ 既有声明一位不变。
            + "evKind=env.evKind||'',evMode=env.evMode||'',evTarget=env.evTarget||'',evNote=env.evNote||'',"
            // ★ parallel/ls（C671）：`evFromMode` = 切换**前**的模态（非 modeSwitch 事件 = ""）；
            //   `evRealSwitch` = 这次是否真的换了模态（同模态切换 = false）。数据侧靠它把
            //   「同模态切换不清层/不结束窗」写成判据（见 `DATA_STATES.洛瑟菈.rules` 的 modeSwitch 规则）。
            + "evFromMode=env.evFromMode||'',evRealSwitch=!!env.evRealSwitch,"
            // ★ parallel/switchtarget（C681）：`evFromTarget` = `switchTarget` 切换**前**的目标键（其它事件 = ""）。
            //   `evTarget` 仍是切换后的当前目标 ⇒ 数据侧能写「从 A 切到 B 才…」这类条件（不另造第二套变量）。
            + "evFromTarget=env.evFromTarget||'',"
            + "hpAfter=(env.hpAfter==null?null:env.hpAfter),evSelf=!!env.evSelf,"
            // ★ parallel/hp（C677）：**角色当前 HP** 的三个表达式读口（简单状态，不是战斗血量系统）——
            //   `hpNow` = 当前 HP（已夹在 0..上限）、`hpMax` = 上限、`hpPct` = 当前 / 上限（0~1，上限 0 时恒 0）。
            //   来源 = 每场模拟按轴级输入 `hpInit` / `hpCap` 建的队伍 HP 账（`_HP_LEDGER`，见 `_mkHpLedger`）；
            //   写点只有两个事件：`damaged`（带 `hpAfter`）与 `revive`（无 `hpAfter` = 回满），见 `_hpEventWrite`。
            //   ⚠ 不读角色面板生命（`panel.life` 只在命中内有真值）：这是**比例量**，上限由轴级输入给。
            + "hpNow=env.hpNow||0,hpMax=env.hpMax||0,hpPct=env.hpPct||0,"
            // ★ v541（J-108）：**附加者**三件（归属口径的唯一出处，不认角色名）——
            //   `attachBy` = 本事件最后一笔附加的归属者（只有环境补层写非空）；`byChr` = 空串回落施放者；
            //   `effRecips` = 让本次 `when.effAny` 成立的人（数组；`forChr:["{effRecips}"]` 会展开成多名受益者）。
            //   第一个用户：爱弥斯环境补层（1210.json 共鸣模态·聚爆）→ 穗穗 C2 / 达妮娅 C2 / 星与星之间 的归属。
            + "attachBy=env.attachBy||'',byChr=env.byChr||evChr,effRecips=env.effRecips||[],"
            // ★ v543（J-109）：`trailTaken` = 本次引爆**实际移除**的【聚爆轨迹】层数（`burst.takeTrail` 产出，缺省 0）
            + "trailTaken=env.trailTaken||0,"
            // ★ v497（J-8 批2 · `on:"defeat"` 档）：`killSrc` = 击败这一下的**伤害来源账**
            //   （"hit" = 直伤账 `TL.record`／"eff" = 效应账 `pushEff`）。原文判据要它：
            //   露西【进程破解】明写「队伍中的角色**直接造成的伤害**击败该目标时」⇒ 效应击杀不给，
            //   而千咲【终点在此处】没有这层限定（只要「击败」）⇒ 两处都用同一个变量表达，不另造一套。
            + "killSrc=env.killSrc||'',"
            // ★ v402 迁移批 2-5：`harmBoost` = 本角色的【谐度破坏增幅】（ECHO_CONFIG.harmBoost，缺省 10）。
            //   通用变量、不认角色名；第一个用户是陆·赫斯 C6「对拥有【集谐·干涉】的目标视为额外 +2 层」
            //   （每层 = 谐度破坏增幅 × 0.12% 最终伤害 —— 旧内联直接把 ECHO_CONFIG.harmBoost 硬编码在这一条里）。
            + "harmBoost=env.harmBoost||0,"
            // ★ v409 迁移批 3a（26 号 §4.19 D64）：**「队伍向」原语** —— 通用、不认角色名。
            //   `team`  = 队伍构成视图（`all` / `except(x)` / `count` / `countOf(elem, except)` / `elem(k)` / `has(x)`）
            //   `self`  = **声明者自己**（= 该 DATA_STATES 的轴行键，`chrCN` 归一前的原值）
            //   第一个用户：心 延奏【身作千灯】「队伍中除心以外的角色导电伤害加深20%」
            //   → `forChr:["{team.except(self)}"]`（此前声明侧只能写死名单或给全队，后者会多给心自己一份）。
            + "team=env.team,self=env.self,"
            // ★ v414 迁移批 3f（26 号 §4.24 D87）：两个新原语的表达式侧变量 ——
            //   `panel` = **本次命中的面板快照**（life/atk/def/crit/cdm/er，见 `_env` 上方 _PANEL_CTX 注释）；
            //             只在「命中内」的两档（before / beforeHit）有真值，别处是 0（schema-check S5 拦）。
            //   `seq`   = **【最近 N 次事件】的有序窗口**（`n` / `max`（最多重复几次）/ `pairs`（重复 ≥2 的值有几组）/
            //             `count(x)` / `codes`，以及按名单访问 `seq.<名单>.n|max|pairs|count|codes`）。
            //             第一个用户：釉瑚「诗中物」吉兆组合（最近 4 次 e02~e05 → 联珠/对偶/双关）。
            + "panel=env.panel,seq=env.seq,"
            // ★ v410 迁移批 3b（26 号 §4.20 D69）：**`buff[].id` 模板**的两个配套变量 ——
            //   `forChr`  = 当前正在为哪个受益者建这条实例（`buff[].id` / `name` / `value` / `start` / `end` 里可写 `{forChr}`）
            //   `hasBuff` = `hasBuff(id)` → 这条 id 现在在生效 buff 表里吗（「这条 buff 的受益者是谁」的通用判据，
            //               达妮娅集谐延奏用它把「升级 40%」只发给**记着的那位**下一位登场角色）
            + "forChr=env.forChr||'',hasBuff=env.hasBuff||_noBuff,"
            // ★ v415 迁移批 4-1：**声明式场地**的表达式侧变量（`DATA_FIELDS` 的 open/advance/close 触发条件用）
            //   `stage`/`stageBefore` = **本次事件开始时**的段位（推进前 —— 旧实现的判据就是 `_stageBefore`）；
            //   `field` = 场地只读视图（`field.<场地id>.stage / until / open / …`，见 `_fieldMap`）；
            //   其余（`dur` / `start` / `until` / `peak` / `opens` / `vars` / `skill` / `chr`）与场地状态同源。
            //   在别的档（`DATA_STATES` 的普通规则）里读 `field.<id>.*` 也是同一份数据 —— 场地是队伍共享量。
            + "stage=env.stage||0,stageBefore=env.stageBefore||0,dur=env.dur||0,field=env.field,"
            + "settle=env.settle||null,gained=env.gained||{},cleared=env.cleared||0,"
            + "start=env.start,until=env.until,peak=env.peak||0,opens=env.opens||0,vars=env.vars||0,"
            // ★ v423 近似机制透明化：`approx('<id>')` = 该近似项开关是否计入（1/0）、
            //   `approxV('<id>','<key>')` = 手填值（没填 = 0）。数据侧用法见 `DATA_APPROX` 表头。
            + "approx=env.approx||window.__approxOn||_noApprox,approxV=env.approxV||window.__approxV||_zeroApproxV,"
            // ★ v430 未建模批 2：`axisVal('<key>')` = **轴级输入**的当前值（目标档位 / 目标阶级 / 谐振层数；
            //   声明见 `DATA_AXIS_FIELDS._axis`）。缺省 = 0；未声明的 key 记进 `window.__AXIS_IN_MISS`（S5 硬错误）。
            + "axisVal=env.axisVal||window.__axisVal||_zeroAxisV,"
            // ★ v481：`selfCN` = **声明者自己的中文名**（`chrCN(st.key)` 归一；`self` 是归一前的原值）。
            //   用途：声明侧的套装门要拼 id（`hasBuff('<套装>_own_' + selfCN)`）—— 静态条目的 id 模板
            //   `{chr}` 由 `buffIdOf()` 按 `chrCN(施放者)` 实例化（唯一出处），两者必须同一套归一。
            //   `skill` = 技能 code；`chr` = 本次事件的施放者；`selfCN` = 声明者的中文名（v481）；
            //   `wears(setId)` = 声明者本人是否装备该套装（v527 · J-94-b）—— 规则侧唯一可用的 `fromSet` 等价门。
            + "skill=env.skill||'',chr=env.chr||'',selfCN=env.selfCN||'',stamped=env.stamped||0,"
            // ★ v588（112 号 §7.108 P0-2）：`buffOn(id)` = 「这条窗**此刻**覆盖 t」的时刻判据
            //   （与 `hasBuff(id)`「开过就算」区分；实现在 `_buffHas().on`，`_env` 按本次 t 绑定）。
            + "buffOn=env.buffOn||function(){return false;},"
            // ★ v596（J-126 绯雪登场位）：**本拍在场者**的表达式侧入口 —— 通用、不认角色名。
            //   `onfield`   = 本拍「谁在场上」的原值（与 v583 的 `presence:"wearer"` 同一份判据来源，
            //                 见 `runSimulation` 的 `_hitOpts.onfieldChr`：手写轴行 = 施放者；自动命中 = 上一行动行者；
            //                 延奏行之后 = null「无人」）。空串 = 没有该值（补算/建状态等场合 ⇒ `onfieldIs` 恒 false）。
            //   `onfieldIs(x)` = 本拍在场者是不是 x（判据唯一出处 `chrSame`，与 presence 的 `_presenceYes` 同源）。
            //   第一个用户：绯雪【细雪】四处「自身为队伍中登场角色时」（v583 之前按「在队」近似）。
            + "onfield=env.onfield||'',onfieldIs=env.onfieldIs||function(){return false;},"
            // ★ parallel/u（C656）：按实际 `forChr` 受益人复核状态，避免「全队共用一条 id」被误读成持有人。
            + "buffOnFor=env.buffOnFor||function(){return false;},"
            // ★ parallel/ssrest（C690）：**「造成异常效应伤害后」/「消耗效应层数后」两档**的表达式变量 ——
            //   `effName`（既有）＝本次这一路是**哪一种**异常效应；`effDmg`＝本次这一路真的打出了多少效应伤害；
            //   `consumeEffect` / `consumeStacks` / `consumeBy` ＝ 被消耗的是哪种状态、消耗了几层、**谁消耗的**。
            //   ⚠ 只在对应档有真值，别的档一律缺省（""/0）⇒ 既有声明一位不变。
            //   `consumeBy` 的用途：原文「**持有【烟岚】的角色**消耗目标…后，攻击提升」—— 收益必须落在
            //   消耗者本人（`forChr:["{consumeBy}"]`），不能拿 `evChr` 顶替（赞妮转化光噪时消耗者是赞妮、不是本拍施放者）。
            + "consumeEffect=env.consumeEffect||'',consumeStacks=env.consumeStacks||0,consumeBy=env.consumeBy||'',"
            + "effDmg=env.effDmg||0,"
            + "wears=env.wears||function(){return false;};"
            + "return (" + expr + ");");
          _fns.set(expr, f);
        }
        return f;
      }
      function _num(v, env) {
        if (typeof v === "number") return v;
        if (typeof v === "boolean") return v;
        const out = _fn(String(v))(env);
        if (typeof out === "number" || typeof out === "boolean") return out;
        if (typeof out === "string") {
          // ★ v403：字符串结果（如 `{effName}` = 「光噪效应」）原样返回，不再强行 Number() 成 NaN；
          //   纯数字串（"3"）仍旧转成数字，保证既有数值表达式逐位不变。
          // ★ v414 迁移批 3f：**空串也是字符串**（`{cond ? '…' : ''}` 这种「条件后缀」）——
          //   Number("") 是 0（不是 NaN），会被当成数字 0 拼进名字里（釉瑚的 buff 名一度变成「诗中物·对偶0」）。
          if (out === "") return "";
          const n = Number(out);
          return isNaN(n) ? out : n;
        }
        return Number(out);
      }
      function _tpl(str, env) {
        return String(str).replace(/\{([^}]+)\}/g, function (_, e) { return String(_num(e, env)); });
      }
      // target 视图：opts.targetState 的 {stacks,until} → 表达式里的 target.<状态名>（缺省 0）
      function _targetView(ts) {
        const o = Object.create(null);
        for (const k in (ts || {})) o[k] = (ts[k] && ts[k].stacks) || 0;
        return new Proxy(o, { get(t, k) { return (k in t) ? t[k] : 0; } });
      }
      // ★ v409 迁移批 3a（26 号 §4.19 D64）：**队伍构成视图** —— 「给队伍中除自己以外的角色」的唯一入口。
      //   为什么要有：`scope:"team"` 会把声明者自己也算进去，而受益者往往是「别人」；（旧写法只能
      //   在引擎里 `[...axisChrs].filter(c => chrCN(c) !== "XX")` 硬编码角色名）。
      //   口径：
      //     team.all              → 队伍成员数组（轴里出现过的角色键，含声明者自己）
      //     team.count            → 队伍人数
      //     team.except(x)        → 除 x 以外的成员数组（`x` 一般写 `self`；比较走 chrCN，拼音/中文都行）
      //     team.countOf(elem, x) → 按属性计数：`elem` 为空/省略 = 不过滤属性；`x` 给了就排除该角色
      //     team.elem(k)          → 该角色的属性（CHARS[k].elem）
      //     team.has(x)           → 队伍里有没有这个角色
      //   用例：心 延奏 `forChr:["{team.except(self)}"]`；露帕 荣光 `team.countOf('热熔', self)`。
      //   实现：每次 `Mech.initTeam` 重建一份（队伍在一次模拟里固定），环境里只挂引用，不重复分配。
      let _TEAM_KEYS = [];
      let _TEAM_VIEW = null;
      function _mkTeamView() {
        const all = _TEAM_KEYS.slice();
        const cn = function (k) { return String(chrCN(k) || ""); };
        const elemOf = function (k) { return String((CHARS[k] || {}).elem || ""); };
        return {
          all: all,
          count: all.length,
          except: function (x) {
            const xs = x ? cn(x) : "";
            return all.filter(function (k) { return cn(k) !== xs; });
          },
          countOf: function (elem, x) {
            const es = (elem === undefined || elem === null) ? "" : String(elem);
            const xs = x ? cn(x) : "";
            return all.filter(function (k) {
              return (!es || elemOf(k) === es) && (!xs || cn(k) !== xs);
            }).length;
          },
          elem: elemOf,
          has: function (x) { const xs = cn(x); return all.some(function (k) { return cn(k) === xs; }); },
        };
      }
      // ============================================================
      //  ★ parallel/hp（C677）：**角色当前 HP**（简单状态，不是战斗血量系统）—— 通用、不认角色名。
      // ------------------------------------------------------------
      //  为什么是「简单状态」而不是完整血量系统（派单口径，逐条）：
      //    · **只做一件事**：记住「这个角色此刻还剩多少 HP」，供声明侧按比例判断（`hpPct`）。
      //    · **不**做掉落/死亡/护盾/治疗/受击伤害换算 —— 事件行本身仍零伤（不产生命中、不进伤害账本），
      //      `hpAfter` 是**玩家填的观测值**，不是引擎算出来的伤害结果。
      //    · **不读角色面板生命**（`panel.life` 只在命中内有真值、且会动乘区）：HP 是**比例量**，
      //      上限由轴级输入 `hpCap` 给，初始值由 `hpInit` 给（缺省 100/100 = 满血起手）。
      //  形状（唯一写点两处，其余一律只读）：
      //    ① 建账：`initTeam` 按**本场轴里的全部角色**建（`_TEAM_KEYS`，含没有 `DATA_STATES` 声明的角色），
      //       每人 `{ now, max }`：`max = axisVal('hpCap')`、`now = clamp(axisVal('hpInit'), 0, max)`。
      //    ② 写账：**只有** `damaged` / `revive` 两档（`_hpEventWrite`），唯一调用点 = `runSimulation` 的 `_fireEvent`
      //       （在派发规则**之前**；队伍里一条声明都没有时也照写 —— HP 是角色状态、不依附声明块）：
      //       · `damaged` + `hpAfter` ⇒ 写 `clamp(hpAfter, 0, max)`；**不带 `hpAfter` ⇒ 一个字都不改**（不猜掉多少血）。
      //       · `revive`  + `hpAfter` ⇒ 同上；**不带 ⇒ 恢复到上限**（「复活」的默认语义）。
      //       · 其它三类事件（`fieldEnter` / `modeSwitch` / `lockOn`）带 `hpAfter` **不写**（避免把参考值当状态变更）。
      //  读口：表达式 `hpNow` / `hpMax` / `hpPct`（`_env` 按声明者取，见 `_hpOf`）；诊断 = `runSimulation().hp`。
      //  ⚠ 边界（照实登记）：没有死亡/倒地判定、没有受击伤害换算、不读角色面板生命 ⇒ `hpAfter` 是玩家观测值。
      // ============================================================
      let _HP_LEDGER = new Map();
      function _mkHpLedger(keys) {
        const out = new Map();
        const cap = Math.max(0, Number(axisVal("hpCap")) || 0);
        const rawInit = Number(axisVal("hpInit"));
        const now0 = Math.max(0, Math.min(cap, isFinite(rawInit) ? rawInit : cap));
        for (const c of (keys || [])) {
          const cn = String((typeof chrCN === "function" ? chrCN(c) : c) || "");
          if (!cn || cn.charAt(0) === "_") continue;
          out.set(cn, { now: now0, max: cap });
        }
        return out;
      }
      // 某个声明者自己的 HP（读口唯一出处）；没有账户时 0/0/0（fail-closed：不凭空当满血）
      function _hpOf(st) {
        const cn = st ? String(st.cn || (typeof chrCN === "function" ? chrCN(st.key) : st.key) || "") : "";
        const h = cn ? _HP_LEDGER.get(cn) : null;
        if (!h) return { now: 0, max: 0, pct: 0 };
        const mx = Math.max(0, Number(h.max) || 0);
        const nw = Math.max(0, Math.min(mx, Number(h.now) || 0));
        return { now: nw, max: mx, pct: mx > 0 ? (nw / mx) : 0 };
      }
      // 事件写账（唯一实现，调用点 = `runSimulation` 的 `_fireEvent`，见上方②）；返回旁路账（只做取证：夹到多少、有没有真改）
      function _hpEventWrite(kind, cn, hpAfter, t) {
        const key = String(cn || "");
        if (kind !== "damaged" && kind !== "revive") return null;
        const h = _HP_LEDGER.get(key);
        if (!h) return { chr: key, miss: true, t: Number(t) || 0 };
        const mx = Math.max(0, Number(h.max) || 0);
        const from = Math.max(0, Math.min(mx, Number(h.now) || 0));
        const has = !(hpAfter == null || hpAfter === "");
        let to = from;
        if (has) {
          const n = Number(hpAfter);
          to = isFinite(n) ? Math.max(0, Math.min(mx, n)) : from;
        } else if (kind === "revive") {
          to = mx;                                   // 复活默认回满（带 hpAfter 则按填的值）
        }
        h.now = to;
        return { chr: key, t: Number(t) || 0, from: from, to: to, max: mx, wrote: to !== from };
      }
      // ★ v414 迁移批 3f（26 号 §4.24 D87）：**面板快照**（表达式变量 `panel.*`）—— 通用、不认角色名。
      //   来历：景燃的两处内联（`Engine.Damage.hit` 里的「每 1000 生命上限」换算）只能在引擎里手算，
      //   因为解释器的表达式环境**没有任何面板值**（64 号 §3.5）。
      //   口径（与 hit 里的算式逐字同源，逐位等价的前提）：
      //     panel.life     = (角色基础生命 + 声骸固定生命) × (1 + 声骸生命% + 已生效生命%增益)  ← 与 scale:"life" 同式
      //     panel.lifeBase = 角色基础生命 + 声骸固定生命（不含 %）
      //     panel.atk      = 白值攻击 × (1 + 攻击%) + 声骸固定攻击 + 固定攻击增益（**不含本次命中的声明修正** ——
      //                      那些正是 `add:{fixAtk}` 要写的东西，先算再读会自指）
      //     panel.def      = 角色基础防御 × (1 + 声骸防御% + 已生效防御%增益)
      //     panel.crit/cdm = 面板暴击率 / 暴击伤害（CHARS 基础 + 已生效增益）
      //     panel.er       = 面板共鸣效率（panelEROf 同一口径；没有该函数时为 0）
      //   ★ 只在 `Engine.Damage.hit` 内部有真值（命中内的 `before` / `beforeHit` 两档读得到）；
      //     其它档（pre/post/afterEffects/manual）读到的恒为 0 —— schema-check S5 把「panel.* 写在别的档」当硬错误。
      let _PANEL_CTX = null;
      //   ★ v485（112 号 J-34 · 方案 A）：补第 8 项 `hb` = 本击**受益者本人**的【谐度破坏增幅】点数
      //     （`ECHO_CONFIG[chr].harmBoost`，缺省 10 —— 与命中尾部 `_hb` 同一算式，见 `_hbOf`）。
      //     为什么需要：`harmBoost` 这个 env 变量只在 `hitAdds`（before / beforeHit）里被喂真值，
      //     `pre`/`post` 档恒 0；而 J-34「其每点谐度破坏增幅还会使攻击额外提升0.3%」必须按**受益者**读
      //     ⇒ 让面板快照带上它，`before`/`beforeHit` 的规则就能写 `panel.hb`。
      //     ⚠ 一样只在命中内有真值：别的档读到的是 `_ZERO_PANEL.hb = 0`（schema-check S5 的 PANEL_API 判硬错误）。
      const _ZERO_PANEL = { life: 0, lifeBase: 0, atk: 0, def: 0, crit: 0, cdm: 0, er: 0, hb: 0 };
      // ★ v418 迁移批 4-4（26 号 §4.28 D100）：**效应结算返回值视图**（表达式变量 `settle.*`）——
      //   以前 `TL.applyEffects` 的返回值只在引擎里被直接读（`_ap.burst`），声明侧一个字都看不到，
      //   于是「读本次结算了什么 / 结算了几层 / 有没有触发」这类机制只能写成引擎内联。
      //   现在把它做成只读视图挂进表达式环境（**只有 `phase:"afterEffects"` 有真值**，别处全 0）：
      //     settle.dmg          本次效应结算的总伤害（= 明细 dmg 之和，与 `effTotal` 的增量逐位一致）
      //     settle.n            本次结算的明细条数
      //     settle.names        ['电磁效应', '电磁爆发', …]（本次明细里出现过的名字）
      //     settle.gain(名)     该名字本次「二级状态溢出」的层数合计（明细里 `burstGain` 的和）
      //     settle.ticks(名)    该名字本次结算了几跳（明细条数）
      //     settle.stacks(名)   该名字本次结算到的最大层数
      //     settle.hit(名)      本次是否结算过该名字
      //   名字不存在一律返回 0 / false（不抛错，写法与 `target.<状态名>` 同一口径）。
      const _ZERO_SETTLE = {
        dmg: 0, n: 0, names: [],
        gain: function () { return 0; }, ticks: function () { return 0; },
        stacks: function () { return 0; }, hit: function () { return false; },
      };
      function _mkSettleView(details, dmgSum) {
        const ds = details || [];
        const names = [];
        for (const d of ds) if (d && d.name && names.indexOf(String(d.name)) < 0) names.push(String(d.name));
        const pick = function (nm, fn) {
          let v = null;
          for (const d of ds) { if (d && String(d.name) === String(nm)) { const x = fn(d); if (x != null) v = (v == null) ? x : Math.max(v, x); } }
          return v;
        };
        return {
          dmg: Number(dmgSum) || 0, n: ds.length, names: names,
          gain: function (nm) {
            let s = 0;
            for (const d of ds) if (d && String(d.name) === String(nm)) s += (Number(d.burstGain) || 0);
            return s;
          },
          ticks: function (nm) {
            let s = 0;
            for (const d of ds) if (d && String(d.name) === String(nm)) s += (Number(d.ticks) || 0) || 1;
            return s;
          },
          stacks: function (nm) { return pick(nm, function (d) { return Number(d.stacks) || 0; }) || 0; },
          hit: function (nm) {
            for (const d of ds) if (d && String(d.name) === String(nm)) return true;
            return false;
          },
        };
      }
      // 面板快照的入口（`Engine.Damage.hit` 在模块外，碰不到这里的闭包变量 → 走这个 setter）
      function setPanel(p) { _PANEL_CTX = p || null; }
      // ★ v414 迁移批 3f（26 号 §4.24 D88）：**【最近 N 次事件】的有序窗口**（表达式变量 `seq.*`）—— 通用、不认角色名。
      //   来历：`res` 只能存数字，存不了「最近 4 次技能的序列」（64 号 §3.5 的 `seq`）；
      //   釉瑚「诗中物」的吉兆组合（联珠/合说·联珠/对偶/双关）就是「最近 4 次 e02~e05 的序列判定」。
      //   数据侧：`DATA_STATES.<角色>.seq = { <名单名>: { max: N } }`；规则里 `seqPush:{list, value}` / `seqClear:[…]`。
      //   表达式侧：`seq.n` / `seq.max` / `seq.pairs` / `seq.count(x)` / `seq.codes`，
      //     以及按名单访问 `seq.<名单>.n|max|pairs|count|codes`（`n/max/pairs` 等短名 = **第一张名单**）。
      function _seqOf(st) {
        const specs = (st && st.def && st.def.seq) || {};
        const out = {};
        const mk = function (name) {
          const arr = ((st && st.seq && st.seq[name]) || []).slice();
          const cnt = Object.create(null);
          for (const x of arr) cnt[x] = (cnt[x] || 0) + 1;
          const vals = Object.keys(cnt).map(function (k) { return cnt[k]; });
          const mx = vals.length ? Math.max.apply(null, vals) : 0;
          const pairs = vals.filter(function (v) { return v >= 2; }).length;
          return {
            n: arr.length, max: mx, pairs: pairs, codes: arr,
            count: function (v) { return cnt[String(v)] || 0; },
          };
        };
        let first = null;
        for (const name in specs) { out[name] = mk(name); if (first == null) first = name; }
        const base = (first != null) ? out[first] : { n: 0, max: 0, pairs: 0, codes: [], count: function () { return 0; } };
        out.n = base.n; out.max = base.max; out.pairs = base.pairs; out.codes = base.codes; out.count = base.count;
        return out;
      }
      // ★ v414：序列窗口的初始化（`def.seq` 声明的名单各建一条空列表）
      function _seqInit(def) {
        const out = {};
        const specs = (def && def.seq) || {};
        for (const name in specs) out[name] = [];
        return out;
      }
      // ★ v414：入栈 / 清空（与 `res` 的 take/gain/set/clear 同一档次，写在 `_steps` 里按序执行）
      function _seqPush(st, spec, env) {
        if (!spec || !spec.list) return;
        const list = String(spec.list);
        if (!st.seq) st.seq = {};
        if (!st.seq[list]) st.seq[list] = [];
        const specs = (st.def && st.def.seq) || {};
        const max = Math.max(1, Number((specs[list] || {}).max) || 4);
        const v = (spec.value == null) ? ((env && env.code) || "") : String(_num(spec.value, env));
        st.seq[list].push(String(v));
        while (st.seq[list].length > max) st.seq[list].shift();
      }
      function _seqClear(st, names) {
        if (!st.seq || !Array.isArray(names)) return;
        for (const n of names) st.seq[String(n)] = [];
      }
      // ★ parallel/cons3（C670）：**按目标的作用域资源**。
      //   千咲的虚无绞痕窗口与 C1 固定伤害标志都属于「目标」而不是「角色整场」⇒ 在 `st.tres[targetKey]`
      //   记账；`st.res` 只保留**当前目标**镜像，既有诊断/返回值形状不变。没有 targetScoped 声明时零行为变化。
      function _resTargetView(st, targetKey) {
        if (!st || !st.resDef) return st && st.res;
        const scoped = Object.keys(st.resDef).filter(function (rid) { return !!(st.resDef[rid] && st.resDef[rid].targetScoped); });
        if (!scoped.length) return st.res;
        const key = String(targetKey == null ? currentTargetKey() : targetKey);
        const view = Object.create(st.res || {});
        for (const rid of scoped) {
          Object.defineProperty(view, rid, {
            enumerable: true, configurable: true,
            get: function () { return _targetResValue(st, rid, key); },
            set: function (v) { st.res[rid] = v; },
          });
        }
        return view;
      }
      function _targetResValue(st, rid, targetKey) {
        const key = String(targetKey == null ? currentTargetKey() : targetKey);
        const bag = st && st.tres && st.tres[key];
        if (bag && Object.prototype.hasOwnProperty.call(bag, rid)) return bag[rid];
        if (st && st.tresInit && Object.prototype.hasOwnProperty.call(st.tresInit, rid)) return st.tresInit[rid];
        const def = st ? _resDefOf(st, rid) : null;
        return def && def.flag ? !!def.init : (Number(def && def.init) || 0);
      }
      function _syncTargetScopedOne(st, targetKey) {
        if (!st || !st.resDef) return;
        const key = String(targetKey == null ? currentTargetKey() : targetKey);
        for (const rid in st.resDef) {
          if (!st.resDef[rid] || !st.resDef[rid].targetScoped) continue;
          st.res[rid] = _targetResValue(st, rid, key);
        }
      }
      function syncTargetScoped(map, targetKey) {
        if (!map || !map.size) return;
        const key = String(targetKey == null ? currentTargetKey() : targetKey);
        for (const st of map.values()) _syncTargetScopedOne(st, key);
      }
      function _env(res, ts, t, extra, st) {
        // ★ parallel/cons3（C670）：目标作用域资源只对「实时 res」生效；`token.snap` 仍保持命中前快照语义。
        if (st && st.resDef && (!res || res === st.res)) {
          res = _resTargetView(st, (extra && extra.evTarget) || currentTargetKey());
        }
        // v365 B3：新增 3 个通用变量（都不认角色名）
        //   segs   = 本次技能的段数（**v424 起 = 真段数** `sd.hitSegs`，见下面 `_segsOf` 的注释）——「每段 +N」类资源获取要用
        //   mode   = 当前角色的【共鸣模态】（modeOfChr；没有模态的角色是默认值）
        //   resCol = 轴行「资源」列的值（Engine.Damage.hit 的 resLayers 同源）
        // v374 B4：再新增 4 个（auto/stype/cast/code）—— 见 _fn 上面那段注释
        // ★ v409：再新增 2 个（team/self）—— 第 5 参 `st` = 声明者状态（`self` 从这里取）
        // ★ parallel/hp（C677）：声明者自己的当前 HP（读口唯一出处 `_hpOf`，按 `st.cn` 取队伍 HP 账）。
        //   任何档都能读（与 `res.*` 同档位）；没有账户/没有声明者时是 0/0/0（fail-closed，不猜满血）。
        const _hpv = _hpOf(st);
        const e = { res: res || {}, target: _targetView(ts), chain: 0, removed: 0, pre: 0, flag: false, t: t || 0, duet: null, segs: 1, mode: "", resCol: 0, auto: false, stype: "", cast: [], code: "", mainMult: 0,
          hpNow: _hpv.now, hpMax: _hpv.max, hpPct: _hpv.pct,
          // ★ v378 B6：两个通用变量
          //   spend    = 轴行「消耗」列（没填 = null，表达式里用 `spend != null` 判「玩家手填了」）
          //   effName / effStacks = 本次「附加即结算」的效应名与结算层数（on:"effectAdd" 规则里读）
          //   harmBoost = 本角色的【谐度破坏增幅】（v402 迁移批 2-5；缺省 0，由调用方从 ECHO_CONFIG 取，兜底 10）
          //   team/self = 队伍构成视图 + 声明者自己（v409；`self` 缺省空串 = 没有声明者上下文）
          spend: null, effName: "", effStacks: 0, harmBoost: 0, team: _TEAM_VIEW, self: (st && st.key) || "",
          // ★ v481：`selfCN` = 声明者自己的**中文名**（`chrCN(st.key)`）—— `self` 保持「归一前的原值」语义不动
          //   （`evChr !== self` 那类按原值比较的既有声明依赖它）；新字段只给「拼静态条目 id」用。
          selfCN: (st ? String(((typeof chrCN === "function") ? chrCN(st.key) : st.key) || "") : ""),
          // ★ v527（J-94-b）：`wears(setId)` —— 见上方 `_noWears` 那段注释（唯一出处 = `Engine.Buff.wearsSet`）。
          //   按**声明者状态**取 chr（`st.key`，与 `_genBlocksOf` 的裸键写法同源）；没有 st 时走缺省恒 false。
          //   每次 `_env` 建一个闭包（一个事件~几十条规则，开销可忽略），不往 st 上挂新字段。
          wears: st ? function (_sid) { return Engine.Buff.wearsSet(echoCfg, st.key, String(_sid == null ? "" : _sid)); } : _noWears,
          // ★ v410 迁移批 3b（26 号 §4.20 D69）：`buff[].id` 模板 / `hasBuff` 的缺省值
          //   forChr  = 当前收益者（缺省空串 = 不在「按受益者建实例」的过程中）
          //   hasBuff = 读生效 buff 表的谓词（缺省恒 false；pre/post/preAny 会从 hooks 里接真实现）
          forChr: "", hasBuff: _noBuff,
          // ★ v414 迁移批 3f（26 号 §4.24 D87/D88）：面板快照 + 序列窗口 —— 见 _PANEL_CTX / _seqOf 的注释
          panel: _PANEL_CTX || _ZERO_PANEL, seq: _seqOf(st),
          // ★ v415 迁移批 4-1：`field` = **声明式场地的只读视图**（`field.<场地id>.stage / start / until / open / …`）。
          //   场地是「队伍共享量」：归属角色开它、任何队员的事件推进它、所有规则都能读它。
          //   第一个用户 = 守岸人【星域】（本批）；规则侧写错场地 id 读到的是零值场地（schema-check S5 拦）。
          field: _fieldMap(),
          // ★ v418 迁移批 4-4（26 号 §4.28 D100~D102）：三件与「效应结算」有关的通用量
          //   settle  = `TL.applyEffects` 返回值的只读视图（只有 phase:"afterEffects" 有真值，别处全 0）
          //   gained  = 本次规则里 `gain` 实际写进去多少（按资源名；被上限夹掉的部分不算 —— 写日志要用）
          //   cleared = 本次规则里 `write.targetClear` 清掉了几层（跨系统写：消耗目标的状态层数）
          settle: _ZERO_SETTLE, gained: {}, cleared: 0,
          // ★ v423：近似机制开关（`approx('id')` / `approxV('id','key')`）——
          //   全局函数，与「本次命中」无关；语法糖只管接线，真正的开关状态在 window.Approx
          approx: approxOn, approxV: approxVal,
          // ★ v596（J-126 绯雪登场位）：本拍在场者（原值；空串 = 没有该值）。
          //   来源与 `presence:"wearer"` 同一份（`_hitOpts.onfieldChr`），调用方按 `extra.onfield` 传进来。
          onfield: "", onfieldIs: _noOnfield,
        };
        if (extra) for (const k in extra) e[k] = extra[k];
        // ★ v596：`onfieldIs(x)` 按**本次事件**的在场者绑定（判据唯一出处 = `chrSame`）——
        //   数据侧只写 `onfieldIs(self)`，不写角色名（声明式不认角色名）。
        e.onfieldIs = (function (of) {
          return function (c) { return !!(of && c && chrSame(of, c)); };
        })(e.onfield);
        // ★ v588（112 号 §7.108 P0-2）：`buffOn(id)` = 「这条 id 的窗口**此刻**覆盖本次事件的 t」
        //   —— 与 `hasBuff(id)`（开过窗就算，过期不删）是两个问题，判据与 `nowActive` 的
        //   `t >= start && t <= end` **逐字同源**（唯一实现在 `_buffHas().on`）。
        //   接线方式：`extra.hasBuff` 是 `_buffHas(hooks)` 的返回值（带 `.on`），这里按本次 t 绑定；
        //   任何档没传真实现时恒 false（fail-closed：宁可判「没有这个状态」，不许凭空放行）。
        e.buffOn = (function (hb, t0) {
          return function (id) { return !!(hb && typeof hb.on === "function" && hb.on(String(id), t0)); };
        })(e.hasBuff, e.t);
        e.buffOnFor = (function (hb, t0) {
          return function (id, chr) { return !!(hb && typeof hb.for === "function" && hb.for(String(id), chr, t0)); };
        })(e.hasBuff, e.t);
        return e;
      }
      // 本次命中的施放信息（pre / post / postAny 共用；表达式里的 auto/stype/cast/code 都从这里来）
      function _evInfo(sd, ev2) {
        return {
          auto: !!(ev2 && ev2.auto),
          // ★ parallel/cons3（C670）：命中档的 evTarget = 当前目标钥匙；事件档仍由 eventStep 自己覆盖。
          //   终端 debuff / 虚湮之线用 `target:"{evTarget}"` 绑定，转火后旧目标的窗不会串到新目标。
          evTarget: currentTargetKey(),
          // ★ v405：本次事件的角色（`forChr:"{evChr}"` / 名字模板 {evChr} 用；事件驱动归属的唯一来源）
          evChr: String((ev2 && ev2.chr) || ""),
          stype: String((sd && sd.type) || ""),
          cast: (sd && sd.castTypes && sd.castTypes.length) ? sd.castTypes.slice() : [],
          code: String((sd && (sd.code || sd.id)) || (ev2 && ev2.skill) || ""),
          // ★ v391 B12b：本次命中的**技能倍率**（sd.mult）——「额外伤害 = 触发那一段的 N%」类声明要用
          //   （秋水 C3「额外 2 颗子弹共造成普攻/空中攻击的 50% 伤害」）。只读，不改任何乘区。
          mainMult: Number((sd && sd.mult) || 0),
          // ★ v500（112 号 J-64）：本行**强制不触发**的 buff id（轴行「三态」面板 = `ev._offBuffIds`）。
          //   判据同源：静态侧 `TL.triggerBuffs` 早就在 `b.id` 与「模板展开后的实名」两个写法上都看这份名单
          //   （`html:7344 / 7352`），规则侧 `_writeBuffs` 以前**不看** ⇒ 关掉之后条目照样写进 buffMap，
          //   账本 `buffs/buffIds` 与三态面板对不上；标了 `thisHit` 的条目更会**绕过** `nowActive` 的过滤
          //   直接补进本击生效表（数字漏）。只读透传，不新增开关、不改任何既有判据。
          offIds: (ev2 && ev2._offBuffIds && ev2._offBuffIds.length) ? ev2._offBuffIds.slice() : [],
          // ★ v541（J-108）：**附加者** 两个通用量 —— 归属口径的唯一出处（不认角色名）。
          //   · `attachBy` = 本事件最后一笔附加的归属者（只有环境补层会写非空；其余全是空串）
          //   · `byChr`    = 上面那个人的**回落版**：空串就退回本次事件的施放者（既有声明的默认语义）
          //   用法：`forChr:["{byChr}"]`（把效果发给「真的附加的人」）、`if:"byChr === self"`（只认自己加的）。
          attachBy: _lastAttachBy(),
          byChr: _lastAttachBy() || String((ev2 && ev2.chr) || ""),
          // `effRecips` = 本次 `when.effAny` 命中时**真的让这条规则成立的人**（由 `_match` 写进 `ev2.__effRecips`）；
          //   数组语义（`forChr:["{effRecips}"]` 会被 `_recipsOf` 展开成多名受益者）。
          effRecips: (ev2 && ev2.__effRecips) ? ev2.__effRecips.slice() : [],
        };
      }
      // ★ v424 批 5-2（A2 · 97 号 §A2）：表达式 `segs` 改吃**真段数** —— 取运行时的 `hitSegs`
      //   （= `data\角色-技能.js` 的 `hits.length`，由 `loadSkillsFor()` 的白名单拷贝带过来）。
      //   为什么改：v422 只把**偏谐值槽**改成真段数，表达式 `segs` 仍是旧口径（`sd.hits` 在运行时不存在 → 恒 1），
      //   于是「每段命中 +N」类声明全退化成「每事件 +N」。今天唯一的读者是莫宁的静质量能 / 相对动能
      //   （`max(1,segs)`）；97 号 §A2 的代理实验已证明**直伤一位不动**（两条资源只当门槛用，现存轴从不缺），
      //   唯一可见变化是「资源列 / 诊断里显示的层数」变大。合拢到一处的依据是 26 号 D116。
      function _segsOf(sd) {
        if (sd && sd.hitSegs > 0) return sd.hitSegs;
        return (sd && sd.hits && sd.hits.length) ? sd.hits.length : 1;
      }
      // ★ v402 迁移批 2-5：【谐度破坏增幅】的单一取值口径（与 Engine.Damage.hit 里的 `_hb` 逐字同源）：
      //   ECHO_CONFIG[角色].harmBoost 有值就用它，否则 10。通用、不认角色名。
      function _harmBoostOf(chr) {
        const c = ECHO_CONFIG[chr] || {};
        return (c.harmBoost !== undefined && c.harmBoost !== null) ? Number(c.harmBoost) : 10;
      }
      // ★ parallel/fieldpos（C695）：**buff「逐击挂起」的唯一读口** —— 原文「…暂时失效」的落地判据。
      // ------------------------------------------------------------------
      //  与 `buff[].if` 的分工（两个问题，别混）：
      //    · `if`        = **写窗那一刻**判一次（`_writeBuffs`），不成立就整条窗口不开；
      //    · `suspendIf` = 窗口**已经开着**，在**本击**判一次：成立 ⇒ 本击不吃这条（窗口、账本、`end` 都不动）。
      //  判据本身完全由**数据**给出（表达式），引擎只负责：按受益者取状态 → 建 env → 求值 → 返回布尔。
      //  env = 受益者自己的声明环境（`res` / `chain` / `mode` / `t` / `axisVal()` / `field.<场地>` 全都在，
      //  与规则档同一份），所以「场地是否开着」这种事不需要新原语（`field.山河水境.open` 本来就能读）。
      //  受益者判据与 `scope` 同源：`forChr[0]` → 否则 `chr` → 否则 `who`（没有就退化成空 st，只为求值不炸）。
      function buffSuspend(b, t, map) {
        if (!b || !b.suspendIf) return false;
        const who = (b.forChr && b.forChr.length) ? String(b.forChr[0]) : String(b.chr || b.who || "");
        const st = (map && who) ? map.get(chrCN(who)) : null;
        const env = st
          ? _env(st.res, null, t || 0, { chain: st.chain, mode: _modeOf(st), chr: st.cn, t: t || 0 }, st)
          : _env({}, null, t || 0, { chain: 0, mode: "", chr: "", t: t || 0 }, { key: "" });
        return !!_num(b.suspendIf, env);
      }
      // ★ parallel/ssrest（C690）：声明侧 `buff[].erConv` 的**第一遍换算**（与 `TL.triggerBuffs` 那条静态路径同源）。
      //   命中遍 `zoneValOf()` 仍是**唯一读数口**（它按受益者现算，与这里同一份 `erConvValue`）；
      //   这里补这一遍只是让 `buffMap` / 账本 / 诊断面板里的 `value` 与真实读数一致 —— 否则面板永远显示 0，
      //   而 `baseline-run` 的「buffs 终态」也读不到真值（C636 的 value 判据就落在这上面）。
      //   只对**声明了 `erConvOwner`** 的条目做：自身型通配套装条目在触发时刻没有唯一主体（v466 的坑），
      //   那一类仍由命中遍按受益者算（`selfSetOnly`）。
      function _erConvFirstPass(bf, o, hooks) {
        if (!bf || !bf.erConv || !bf.erConvOwner || !o || typeof panelEROf !== "function" || typeof erConvValue !== "function") return;
        try {
          const erPct = panelEROf(String(bf.erConvOwner), Array.from((hooks && hooks.buffMap && hooks.buffMap.values) ? hooks.buffMap.values() : [])) * 100;
          if (isFinite(erPct)) o.value = erConvValue(erPct, bf.erConv);
        } catch (e) { /* 早期探针里没有面板函数 → 保持数据里的占位值，命中遍仍会现算 */ }
      }
      // 写「生效 buff 表」（= 旧内联的 buffMap.set）。pre / post 共用。
      //   bf.from = 拷贝静态 BUFFS 里的定义（只改 start/end），与旧代码 moFieldBuffs 逐字段相同
      function _writeBuffs(rule, env, hooks, t, st) {
        if (!rule.buff || !hooks || !hooks.buffMap) return;
        const ALL = window.DATA_BUFFS || [];
        // ★ v500（112 号 J-64）：规则侧也吃「本行强制不触发」（`ev._offBuffIds`）—— 判据与静态侧
        //   `TL.triggerBuffs` **同源**：同 id 两种写法都认（模板原文 + 展开后的实名），见 `html:7344 / 7352`。
        //   只加「跳过」这一个分支：不带 off 状态时行为一字不改（`env.offIds` 缺省空数组）。
        const _offIds = (env && env.offIds && env.offIds.length) ? env.offIds : null;
        const _isOff = function (id) { return !!(_offIds && id != null && _offIds.indexOf(String(id)) >= 0); };
        for (const bf of rule.buff) {
          if (bf.if && !_num(bf.if, env)) continue;
          if (!bf.off && _isOff(bf.id)) continue;   // 模板原文写法（静态侧 `ev._offBuffIds.indexOf(b.id)` 那一支）
          // ★ v410 迁移批 3b（26 号 §4.20 D69）：先解析「归属名单」，再决定建几条实例 ——
          //   `forNext` 有下一位 → 1 名；`forChr`（含 `{…}` 整串求值 + 数组展开）→ N 名；
          //   两者都没写 → null（老语义：不给 forChr，老声明一字不改）。
          const _nextEv = bf.forNext && bf.requireSkill && hooks.nextEvent ? hooks.nextEvent(bf.requireSkill) : null;
          if (bf.forNext && bf.requireSkill && !_nextEv) continue;
          const _bt = _nextEv ? _nextEv.t : t;
          const _recips = _recipsOf(bf, env, hooks, _nextEv);
          // ★ v400 迁移批 2-3：`{ id:"xxx", off:true }` = **撤销**一条 buff（= 旧内联的 `buffMap.delete(id)`）。
          //   为什么需要：有条机制在「条件不成立」时必须把这行 buff 撤掉，否则原始 buff 快照
          //   （`runSimulation().buffs` → 覆盖率面板 / ⚙ 三态面板）会留一条**已过期**的条目，
          //   数字虽然不受影响（nowActive 按 start/end 过滤），但账本与界面对不上。
          //   通用原语、不认角色名；不带 `off` 的声明行为一字不改。
          //   ★ v410：`off` 现在也吃 id 模板 —— `{ id:"aim_mode_{forChr}", off:true, forChr:["{team.all}"] }`
          //     就是旧内联那句 `for (const k of buffMap.keys()) if (k.indexOf("aim_mode_") === 0) buffMap.delete(k)`。
          const _tplId = (typeof bf.id === "string") && bf.id.indexOf("{") >= 0;
          if (_recips && !_recips.length) continue;   // `forNext` 却没有下一位 → 整条不给（与静态 forNext 一致）
          if (bf.off) {
            if (_tplId && _recips) { for (const r of _recips) hooks.buffMap.delete(_idOf(bf, env, r)); }
            else hooks.buffMap.delete(bf.id);
            continue;
          }
          if (bf.from) {
            const src = ALL.filter(function (x) { return x.id === bf.from; })[0];
            if (!src) continue;
            if (_isOff(src.id)) continue;   // v500（J-64）：`from` 写法的实名也要认
            hooks.buffMap.set(src.id, Object.assign({}, src, { start: _bt, end: _bt + (src.dur || 30) }));
            // ★ v527（J-94-b）：`from` 写法也要认 `thisHit`（与下面两条内联写法同口径）——
            //   本批的第一处用户是套装 p5 的 `phase:"afterEffects"` 规则：它在**命中之前**才写窗，
            //   而 `nowActive` 的快照更早 ⇒ 不补进本击生效表就丢掉「触发那一击自己也吃」的既有语义
            //   （静态条目正是这个语义：`TL.triggerBuffs` 在快照之前写窗）。
            if (bf.thisHit && hooks.thisHit && _bt <= t + 1e-9) hooks.thisHit.push(src.id);
            continue;
          }
          if (_tplId && _recips && _recips.length) {
            // ★ v410（D69）：**按受益者各建一条独立 id 的实例** —— 同一个规则给多个受益者发效果时，
            //   每人一条 buff（各带自己的窗口与值），互不覆盖。模板里的 `{forChr}` = 当前受益者。
            for (const r of _recips) {
              const envR = Object.assign({}, env, { forChr: String(r) });
              const o = _mkBuff(bf, envR, _bt, st, [r], _tpl(bf.id, envR));
              if (_isOff(o.id)) continue;   // v500（J-64）：展开后的实名（静态侧同一支）
              if (_staticIds().has(o.id)) _noteIdCollide(st, o.id);
              _erConvFirstPass(bf, o, hooks);
              hooks.buffMap.set(o.id, o);
              if (bf.thisHit && hooks.thisHit && _bt <= t + 1e-9) hooks.thisHit.push(o.id);
            }
          } else {
            const o = _mkBuff(bf, env, _bt, st, _recips, null);
            if (_isOff(o.id)) continue;   // v500（J-64）：无模板的实名
            _erConvFirstPass(bf, o, hooks);
            hooks.buffMap.set(o.id, o);
            if (bf.thisHit && hooks.thisHit && _bt <= t + 1e-9) hooks.thisHit.push(o.id);
          }
        }
      }
      // ★ v410（D69）：`forChr` / `forNext` → 归属名单；null = 这条 buff 没写归属（老语义）
      function _recipsOf(bf, env, hooks, nextEv) {
        if (bf.forNext) {
          if (bf.requireSkill) return nextEv ? [nextEv.chr] : [];
          return hooks.next ? [hooks.next] : [];
        }
        if (!bf.forChr) return null;
        // ★ v405 迁移批 2a-2：`forChr` 的**元素可以写 `{表达式}` 模板**（与 `name`/`effect` 同一套 `_tpl`）——
        //   唯一用途是「把这条 buff 发给**事件触发者**」：`forChr:["{evChr}"]`。
        //   为什么必须走模板而不是照抄静态 BUFFS 的归属判据：静态条目按「技能所有者」归属
        //   （`b.chr` 对 `ev.chr`），而这条要按**谁触发了事件**归属（67 号 §6-E8）。
        //   兼容：不含 `{` 的字符串 / 数组一字不改（既有 33 个声明的 `forChr:["丹瑾"]` 行为不变）。
        // ★ v409 迁移批 3a：**整串就是一个表达式时取原值**，并且**数组会被展开**成多名成员 ——
        //   这是「队伍向」原语的落地口：`forChr:["{team.except(self)}"]`
        //   （= 队伍中除声明者以外的所有在场角色）。旧的 `{evChr}` 是字符串结果，行为一字不改。
        const _fc = Array.isArray(bf.forChr) ? bf.forChr : [bf.forChr];
        const _out = [];
        for (const c of _fc) {
          if (typeof c !== "string" || c.indexOf("{") < 0) { _out.push(c); continue; }
          const _whole = c.trim().match(/^\{([^}]+)\}$/);
          if (_whole) {
            const v = _fn(_whole[1])(env);
            if (Array.isArray(v)) { for (const x of v) _out.push(x); }
            else _out.push(String(v));
          } else {
            _out.push(String(_tpl(c, env)));
          }
        }
        return _out;
      }
      // ★ v410（D69）：模板 id 求值（`{…}` 段走 `_num`：数字自动去掉多余小数、字符串原样）
      function _idOf(bf, env, recip) {
        const envX = Object.assign({}, env, { forChr: String(recip) });
        return String(_tpl(bf.id, envX));
      }
      // ★ v410（D69）：一条 buff 实例（所有字符串字段都在 envX 里求值；`recips` = 归属名单）
      function _mkBuff(bf, envX, t, st, recips, idOverride) {
        const _id = (idOverride != null) ? String(idOverride) : bf.id;
        const o = {
          id: _id,
          name: bf.name ? _tpl(bf.name, envX) : _id,
          zone: bf.zone,
          value: Number(_num(bf.value, envX)),
          // ★ v400 迁移批 2-3：窗口两端允许写**表达式**（默认仍是 t / t+dur，老声明一字不改）——
          //   用途：声明的 buff 窗口要跟「资源里记着的窗口」同步（安可 C1 的 6 秒窗、
          //   尤诺【苍白死光的祝颂】每 0.5 秒续命的 10 秒窗）。写法：`start:"res.start", end:"res.until"`。
          start: (bf.start == null) ? t : Number(_num(bf.start, envX)),
          end: (bf.end != null) ? Number(_num(bf.end, envX))
            : ((bf.start == null ? t : Number(_num(bf.start, envX))) + (bf.dur == null ? 999 : Number(_num(bf.dur, envX)))),
          who: bf.who || st.cn,
        };
        if (bf.elemType) o.elemType = bf.elemType;
        if (bf.type) o.type = bf.type;        // v374：zone:"skill"/"skilldeep" 的技能类型过滤（如 "声骸技能"）
        // ★ v403：`effect` 透传（可写 `{effName}` 模板）—— zone:"effCap" / "effectdeep" / "effect" / "final"
        //   都要按效应名过滤（例：千咲延1 的「使目标【异常效应】层数上限增加3层」= effect:"*"；
        //   穗穗「山河水境」按本次附加的效应名逐条写 = effect:"{effName}"；雪锈的霜冻加深 = effect:"霜冻效应"）
        if (bf.effect) o.effect = String(_tpl(bf.effect, envX));
        if (bf.onlySkills) o.onlySkills = bf.onlySkills.slice();
        if (bf.onlyTypes) o.onlyTypes = bf.onlyTypes.slice();
        // ★ v414 迁移批 3f：`buff[].skillTypes`（按**多个**技能伤害类型过滤的增伤）——
        //   旧内联（卜灵 雷法·两仪交泰/三才合一）写的是 `zone:"skill", skillTypes:["共鸣技能"]`。
        //   与 `bf.type`（单个类型）同一乘区，只是这里允许写数组；不写的声明行为不变。
        if (bf.skillTypes) o.skillTypes = bf.skillTypes.slice();
        if (bf.scope) o.scope = bf.scope;
        // ★ v596（J-126）：`buff[].presence` 透传 —— 规则侧声明「这条只在归属角色本拍在场时生效」。
        //   ⚠ 白名单式拷贝漏任何字段都会让「数据写了、引擎读不到」静默发生（v585 同一条注记）：
        //   v583 的 `presence:"wearer"` 此前只在**引擎内联**生成的两条武器 dyn 上用过，规则侧写不出来。
        if (bf.presence) o.presence = String(bf.presence);
        // ★ parallel/cons3（C670）：事件固定伤害的收件目标。普通 buff 不写 ⇒ 旧行为不变。
        if (bf.target != null) o.target = String(_tpl(bf.target, envX));
        // ★ parallel/fieldpos（C695）：`buff[].suspendIf` 透传 —— 「赢得的窗口不变、但某一刻暂时失效」。
        //   与 `if`（**写窗那一刻**判一次）是两个问题：`if` 决定「这条窗口要不要开」，`suspendIf` 决定
        //   「已经开着的窗口在**这一击**算不算数」（判据唯一读口 = `buffSuspend`，逐击、窗口不动）。
        //   白名单式拷贝漏字段 = 数据写了引擎读不到（v585 同一条注记）。
        if (bf.suspendIf) o.suspendIf = String(bf.suspendIf);
        // ★ parallel/u（C656）：轴级在场/离场生命周期标记；由 runSimulation 在每事件命中前统一执行。
        if (bf.offOnLeave) o.offOnLeave = true;
        if (bf.team) o.team = true;
        // ★ v585/v589 协同与概率窗字段：规则侧 `buff:[…]` 必须与静态 BUFFS 走同一份消费者。
        //   白名单式拷贝漏任何一个都会让“数据里写了、引擎里读不到”静默发生（P2-3）。
        if (bf.onCoopHit) o.onCoopHit = true;
        if (bf.probWin) o.probWin = Object.assign({}, bf.probWin);
        if (bf.approxGate) o.approxGate = String(bf.approxGate);
        if (bf.onlyCoop) o.onlyCoop = true;
        // ★ parallel/ssrest（C690）：`buff[].erConv` / `erConvOwner` 透传 —— 「按面板共鸣效率换算」的效果
        //   现在也能写在**声明侧**的 `buff[].` 上（此前只有静态 BUFFS 的 `TL.triggerBuffs` 那条路会换算）。
        //   为什么这条透传是必须的（白名单式拷贝漏字段 = 数据写了引擎读不到，v585 同一条注记）：
        //   烟岚的攻击提升原文是「每超过0.12%的共鸣效率计算为0.1%的攻击提升，上限50%」，没有 `erConv`
        //   就只能把 ER 写死成常量 ⇒ 换配装/换武器立刻算错。
        //   换算落点：命中遍 `zoneValOf()` **现算**（`bb.erConv && (bb.erConvOwner || selfSetOnly(bb))`），
        //   所以这里的 `value` 保持数据里的 0 也能算对；只有诊断面板/账本会显示 0（已登记边界）。
        if (bf.erConv) {
          o.erConv = Object.assign({}, bf.erConv);
          if (bf.erConvOwner) o.erConvOwner = String(bf.erConvOwner);
        }
        if (recips) o.forChr = recips.slice();
        return o;
      }
      // ★ v410（D69）：静态 BUFFS 的 id 集合（撞名检测用；一次缓存）
      let _STATIC_IDS = null;
      function _staticIds() {
        if (!_STATIC_IDS) {
          _STATIC_IDS = new Set();
          for (const b of (window.DATA_BUFFS || [])) if (b && b.id) _STATIC_IDS.add(String(b.id));
        }
        return _STATIC_IDS;
      }
      // ★ v410（D69）：撞名 = 硬错误。运行时把现场记进 `window.__BUFF_ID_COLLIDE`（C364 断言它）；
      //   契约层由 `schema-check` 的 S5 段在**静态**阶段拦住（H 错误）。
      function _noteIdCollide(st, id) {
        window.__BUFF_ID_COLLIDE = window.__BUFF_ID_COLLIDE || [];
        window.__BUFF_ID_COLLIDE.push({ chr: (st && st.cn) || "", id: String(id) });
      }
      // ★ v410（D69）：`buff[].id` 模板的静态契约（`schema-check` S5 与 C364 用同一套判据）——
      //   ① 模板必须与「按受益者建实例」的归属一起写（`forChr` / `forNext`），否则 `{forChr}` 是空串；
      //   ② 模板里引用的变量必须存在（求值一次，抛错即硬错误：`{forChrr}` 之类）；
      //   ③ 生成的 id 不能与静态 BUFFS 撞名（对所有角色键 + 中文名各求值一次）。
      function buffIdIssues(def, cn) {
        const out = [];
        const STATIC = _staticIds();
        const probeTeam = { all: ["A", "B"], count: 2, except: function () { return ["B"]; },
          countOf: function () { return 1; }, elem: function () { return ""; }, has: function () { return false; } };
        const probeRes = new Proxy({}, { get: function (t, k) { return (typeof k === "string") ? 0 : undefined; } });
        function probeEnv(fc) {
          return { res: probeRes, target: _targetView(null), chain: 0, removed: 0, pre: 0, flag: false, t: 0, duet: null,
            segs: 1, mode: "", resCol: 0, auto: false, evChr: "PROBE", stype: "", cast: [], code: "", mainMult: 0,
            spend: null, effName: "", effStacks: 0, harmBoost: 10, team: probeTeam, self: "SELF", forChr: fc, hasBuff: _noBuff };
        }
        const cands = ["PROBE"];
        try { for (const k of Object.keys(window.CHARS || {})) { cands.push(k); const c = chrCN(k); if (c && cands.indexOf(c) < 0) cands.push(c); } } catch (e) { /* 早期探针 */ }
        const rules = (def && def.rules) || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i] || {};
          const list = rule.buff || [];
          for (let k = 0; k < list.length; k++) {
            const bf = list[k] || {};
            if (typeof bf.id !== "string" || bf.id.indexOf("{") < 0) continue;
            const tag = "DATA_STATES." + (cn || "?") + ".rules[" + i + "].buff[" + k + "]";
            if (!bf.forChr && !bf.forNext) {
              out.push(tag + " id 模板需要 forChr / forNext（按受益者建实例），否则 {forChr} 是空串");
            }
            for (const r of cands) {
              let id = null;
              try { id = String(_tpl(bf.id, probeEnv(String(r)))); }
              catch (e) { out.push(tag + " id 模板求值失败（变量不存在？）：" + String(e && e.message || e)); break; }
              if (id && STATIC.has(id)) out.push(tag + " 生成的 id \"" + id + "\" 与静态 BUFFS 撞名");
            }
          }
        }
        return out;
      }
      // 比较式（"≥60"/">0"/"=3"…）：只认 < > <= >= = eq，字符串写的都是数字比较
      function _cmp(v, spec) {
        const s = String(spec).trim();
        const m = s.match(/^(>=|<=|>|<|=|==|!=)\s*(-?[\d.]+)$/);
        if (!m) return false;
        const n = Number(m[2]), x = Number(v) || 0;
        switch (m[1]) {
          case ">": return x > n;
          case "<": return x < n;
          case ">=": return x >= n;
          case "<=": return x <= n;
          case "!=": return x !== n;
          default: return x === n;
        }
      }
      function _codes(sd, ev) { return String((sd && (sd.code || sd.id)) || (ev && ev.skill) || ""); }
      // 当前角色的【共鸣模态】（震谐/聚爆、集谐…）。没有模态体系的角色返回 ""（表达式里 `mode === '震谐'` 自然为 false）
      function _modeOf(st) {
        try {
          if (typeof modeOfChr === "function" && st && st.key) return modeOfChr(st.key) || "";
        } catch (e) { /* 早期探针里可能没有 ECHO_CONFIG */ }
        return "";
      }

      // ============================================================
      //  ★ v415 迁移批 4-1：**声明式场地**（`data\机制-状态.js` → `window.DATA_FIELDS`）
      // ------------------------------------------------------------
      //  来历：64 号 §5 批 2d / 80 号 §5 的唯一 0 差异路线。守岸人【星域】原本是引擎里三段内联：
      //    ① 建 `shouXY` 状态对象（段位/开始/截止/峰值/展开次数/变奏次数/结束原因）
      //    ② 每行事件推进段位（r01 重新展开 / 任意队员的变奏进一段 / 0 链解限段 r1 结束）
      //    ③ 把 4 条静态条目的窗口改写成星域窗口，并按段位打 `gated` 门
      //  这三段**原样泛化**成「队伍级场地 + 段位门」两个原语，角色参数全部下沉到数据：
      //    · **场地**：一条 `DATA_FIELDS` = 一个与角色无关的「队伍共享状态」，
      //      带 `stage/start/until/peak/opens/vars/endedBy` 七件（多人可读写：归属角色的技能开它，
  //      任何队员的事件都能推进它，规则表达式里用 `field.<id>.*` 读它）。
  //    · **段位门**：`gate = { <静态条目id>: <需要第几段> }` —— 场地开着时把这些条目的
  //      `start/end` 绑到场地窗口，段位不够就打 `gated`（挂着但本刻不生效）。
  //  ★ 钩子位置是**契约**（不是实现细节）：`fieldStep` 必须在 `TL.triggerBuffs` **之前**、
  //    `fieldGate` 在**之后**。80 号 §3.2 量化过：任何晚一拍的推进（比如放进 `pre`/`preAny`）
  //    会让今折守 −1,661.793、5 张基准卡漂移 —— 因为「推进段位的那一手变奏自己就吃到新段位」。
  //  字段形状（全部键都校验，见 `_scripts/schema-check.mjs` 的 S5 场地段）：
  //    { id, owner, dur, open:{who,when,stage,require}, advance:{who,when,add,require},
  //      close:[{who,when,require,reason}], expire:{reason}, gate:{条目id:段位}, why, note }
  //  `who`：`"owner"` = 只有归属角色施放才算；`"any"` = 队伍里谁施放都算（旧内联「队伍中的角色」）。
  // ============================================================
      let _FIELDS = [];                       // 本次模拟的场地状态（`initFields` 重建）
      const _ZERO_FIELD = { stage: 0, start: -1, until: -1, open: false, peak: 0, opens: 0, vars: 0, endedBy: null, chain: 0, dur: 0 };
      // 表达式里的 `field.<id>`：字段随事件变化 → 每次 `_env` 现建一份快照（拼错读取到的是零值场地）
      function _fieldMap() {
        const o = Object.create(null);
        for (const f of _FIELDS) {
          o[f.id] = { stage: f.stage, start: f.start, until: f.until, open: (f.stage > 0), peak: f.peak,
            opens: f.opens, vars: f.vars, endedBy: f.endedBy, chain: f.chain, dur: f.dur };
        }
        return new Proxy(o, { get(t, k) { return (k in t) ? t[k] : _ZERO_FIELD; } });
      }
      // 「施放类型含 want」—— 与 `_match` 的 `when.cast` 同一口径（castTypes 优先、空缺回落 type）。
      function _castIs(sd, want) {
        const cts = (sd && sd.castTypes && sd.castTypes.length) ? sd.castTypes : [String((sd && sd.type) || "")];
        const list = Array.isArray(want) ? want : [want];
        return list.some(function (x) { return cts.indexOf(String(x)) >= 0; });
      }
      // 建场地：只给「归属角色在队」的场地建状态；引擎不认识任何角色名（`owner` 来自数据）
      function initFields(axisChrs) {
        const out = [];
        _FIELDS = out;
        const defs = window.DATA_FIELDS || [];
        if (!defs.length) return out;
        const keys = [...axisChrs].filter(function (c) { return String(chrCN(c)).charAt(0) !== "_"; });
        for (const def of defs) {
          if (!def || !def.id || !def.owner) continue;
          const ownerKey = keys.find(function (k) { return String(chrCN(k)) === String(def.owner); });
          if (!ownerKey) continue;
          const chain = ((ECHO_CONFIG[ownerKey] || {}).chain || 0);
          const env = _env({}, null, 0, { chain: chain, chr: ownerKey, evChr: ownerKey, skill: "", cast: [], stype: "" }, { key: ownerKey });
          const dur = (def.dur == null) ? 0 : Number(_num(def.dur, env));
          out.push({ id: String(def.id), def: def, ownerKey: ownerKey, owner: String(def.owner), chain: chain,
            dur: isFinite(dur) ? dur : 0, stage: 0, start: -1, until: -1, peak: 0, opens: 0, vars: 0, endedBy: null });
        }
        return out;
      }
      // 一条场地触发（open / advance / close）是否成立：`who` + `when` + `require` 三关
      function _fieldTrigOk(trig, isOwner, env, sd) {
        if (!trig) return false;
        if (String(trig.who || "owner") === "owner" && !isOwner) return false;
        const w = trig.when;
        if (w) {
          if (w.skill && String(w.skill) !== String(env.skill)) return false;
          if (w.skills && w.skills.indexOf(String(env.skill)) < 0) return false;
          if (w.stype && String(w.stype) !== String(env.stype)) return false;
          if (w.cast && !_castIs(sd, w.cast)) return false;
        }
        if (trig.require && !_num(trig.require, env)) return false;
        return true;
      }
      // 每事件推进（**必须在 TL.triggerBuffs 之前**）：到期 → 展开 / 递进 → 结束 → 峰值
      //   顺序与旧内联（v382 的星域段、6041~6062）逐行同序；`require` 一律看**本次事件开始时的段位**
      //   （env.stage = stageBefore），因为旧实现的 close 判据就是 `_stageBefore >= 3`。
      function fieldStep(fields, ev) {
        if (!fields || !fields.length || !ev) return;
        const t = ev.t || 0;
        const sd = skillDef(ev.chr, ev.skill);
        const code = String((sd && (sd.code || sd.id)) || ev.skill || "");
        const evChr = String(ev.chr || "");
        for (const f of fields) {
          const def = f.def || {};
          const isOwner = (String(chrCN(ev.chr)) === f.owner);
          const env = _env({}, null, t, {
            t: t, chain: f.chain, dur: f.dur, chr: evChr, evChr: evChr, skill: code,
            stype: String((sd && sd.type) || ""),
            cast: (sd && sd.castTypes && sd.castTypes.length) ? sd.castTypes.slice() : [String((sd && sd.type) || "")],
            stage: f.stage, stageBefore: f.stage, peak: f.peak, opens: f.opens, vars: f.vars,
            start: f.start, until: f.until, field: f.id,
          }, { key: f.ownerKey });
          // ① 窗口到期 → 段位归 0（峰值不清，与旧实现一致）
          if (f.stage > 0 && t > f.until) {
            f.stage = 0; f.start = -1;
            f.endedBy = String((def.expire && def.expire.reason) || "窗口到期");
          }
          const stageBefore = f.stage;
          env.stage = stageBefore; env.stageBefore = stageBefore;
          // ② 重新展开（重复施放 = 回到 open.stage 并重新计时）
          if (_fieldTrigOk(def.open, isOwner, env, sd)) {
            f.stage = (def.open.stage == null) ? 1 : Number(_num(def.open.stage, env));
            f.start = t; f.until = t + f.dur; f.opens++; f.endedBy = null;
          } else if (_fieldTrigOk(def.advance, isOwner, env, sd)) {
            // ③ 递进一段（谁施放都算 = `who:"any"`；不消耗任何资源）
            const add = (def.advance.add == null) ? 1 : Number(_num(def.advance.add, env));
            f.stage = stageBefore + add; f.vars++;
          }
          // ④ 结束条件（照抄旧位置：展开/递进之后仍按「开始时的段位」判）
          const closes = def.close ? (Array.isArray(def.close) ? def.close : [def.close]) : [];
          for (const cl of closes) {
            if (!_fieldTrigOk(cl, isOwner, env, sd)) continue;
            f.stage = 0; f.start = -1;
            f.endedBy = String((cl && cl.reason) || "结束");
            break;
          }
          if (f.stage > f.peak) f.peak = f.stage;
        }
      }
      // 段位门 + 窗口改写（**必须在 TL.triggerBuffs 之后** —— 这一轮才把静态条目写进 buffMap）
      //   `gate = { <条目id>: <需要第几段> }`：场地开着 → 条目窗口 = 场地窗口；段位不够 → `gated`
      function fieldGate(fields, buffMap) {
        if (!fields || !fields.length || !buffMap) return;
        for (const f of fields) {
          const gate = (f.def || {}).gate;
          if (!gate) continue;
          for (const pair of buffMap) {
            const b = pair[1] || {};
            const bid = String(b.id == null ? "" : b.id);
            if (!bid || !Object.prototype.hasOwnProperty.call(gate, bid)) continue;
            const need = Number(gate[bid]) || 0;
            if (f.start >= 0) { b.start = f.start; b.end = f.until; }
            b.gated = (f.stage < need);
          }
        }
      }
      // 只读视图（测试/诊断/UI）：{ <场地id>: {stage, peak, start, until, chain, dur, opens, vars, endedBy} }
      function fieldView() {
        const out = {};
        for (const f of _FIELDS) {
          out[f.id] = { stage: f.stage, peak: f.peak, start: f.start, until: f.until, chain: f.chain,
            dur: f.dur, opens: f.opens, vars: f.vars, endedBy: f.endedBy, owner: f.owner };
        }
        return out;
      }

      // ---- 建队伍状态（只给「有声明 + legacy 已关」的角色建，其余一律 null）----
      /* ============================================================
         ★ v481（112 号 D276/D288）：**通用声明块按受益者实例化** —— `window.DATA_STATES_GENERIC`
         ------------------------------------------------------------
         问题（两批实证）：`DATA_STATES.<角色>.stack` 只能**逐角色**声明 ⇒ 凡「真层数」机制都无法通用化：
           · D276（v476）`nybs` 改成真层数后被迫退回逐穿戴者复制 ⇒ 名单外角色穿上 = 0（珂莱塔 +15.46% → 0）；
           · D288（v480）`xlls` 的【落雪】同理 ⇒ 名单外角色穿 = p5 两半结构性 0。
         为什么「只能逐角色」（确切原因，不是循环写错）：`stack` 是**状态机声明**，它的三个消费者全都按角色寻址 ——
           ① `initTeam` 一个队员建一份 `st`（`st.def` / `st.res` / `st.stk` 全从**那一个角色**的声明长出来），
              而建不建由 `if (!def) continue` 决定 ⇒ 没有「谁能用这条声明」这一层；
           ② 推层/清层的 `rules` 也挂在 `DATA_STATES.<角色>.rules` 上，由 `Mech.<phase>` 按 `st` 逐份求值；
           ③ 读值口 `_liveN(st,…)` / `stackLive(map, chr, …)` 只认 `map.get(chrCN(chr))` ⇒ 没声明过就没有状态。
         本批加的**只有「实例化」这一层**：通用块声明「作用于谁」（`whenSet` = 本人穿这套），
           `initTeam` 把它**合并进每个匹配队员自己的 def**（`stack` / `res` / `rules` 三样按名字合并），
           于是「A 的层数不影响 B」由**既有**的「一人一份 st」自然成立，`stackStep` / `_liveN` / `stackLive`
           一个字都不用改。判据同源：`whenSet` 用的就是 `isActive` 的 `wear` 那一句
           （`Engine.Buff.wearsSet`，v481 抽出的唯一出处），不新造第二套「谁穿这套」。
         ============================================================ */
      function _genBlocksOf(key, cn) {
        const GEN = window.DATA_STATES_GENERIC || [];
        if (!GEN.length) return [];
        const out = [];
        for (const g of GEN) {
          if (!g || g.disabled) continue;
          // `whenSet` 缺省 = 不过滤（给全队建）；写了就必须是「本人穿这套」
          if (g.whenSet && !Engine.Buff.wearsSet(echoCfg, key, String(g.whenSet))) continue;
          out.push(g);
        }
        return out;
      }
      // 合并产物：角色自己的声明优先（同名 stack/res 以自己为准），通用块的 rules 追加在**后面**
      //（追加不改既有规则的下标 ⇒ `st.last[i]` 的 ICD 账不被挪位）
      function _defWithGen(own, gens) {
        if (!gens.length) return own;                 // 没有通用块 ⇒ **原对象引用**（行为逐位不变）
        const res = Object.assign({}, (own || {}).res || {});
        const stack = Object.assign({}, (own || {}).stack || {});
        // ★ v484（112 号 J-43）：**`seq` 也按名合并**（第三样，与 `res`/`stack` 同一套语义：角色自己的优先）。
        //   为什么必须补：`_seqOf(st)` 只认 `st.def.seq`（本文件 _seqOf 上方注释）、`_seqInit(def)` 只认
        //   `def.seq`、`_seqPush` 的 `max` 也只从 `st.def.seq` 取 ⇒ 通用块里写 `seq` 会被**静默丢掉**：
        //   `seq.count(code)` 恒 0（去重恒失效 = 每次都算「第一次」，新造虚高）＋ `max` 退回默认 4 —— 不报错、
        //   不告警，正是 D249/D252/D267/D287/D292/D298 那一族「写了会静默失效」的形状。
        //   装牙：`schema-check.mjs` S2 对通用块新增两条硬契约（声明了就必须被引用／引用了就必须声明），
        //   运行时形状由 `test-engine` 的 C522 直读 `st.def.seq` 守（反向自证：摘掉本行 ⇒ C522 判红）。
        const seq = Object.assign({}, (own || {}).seq || {});
        const rules = ((own || {}).rules || []).slice();
        const ids = [];
        for (const g of gens) {
          ids.push(String(g.id == null ? "" : g.id));
          for (const k in (g.res || {})) if (res[k] === undefined) res[k] = g.res[k];
          for (const k in (g.stack || {})) if (stack[k] === undefined) stack[k] = g.stack[k];
          for (const k in (g.seq || {})) if (seq[k] === undefined) seq[k] = g.seq[k];
          for (const r of (g.rules || [])) rules.push(r);
        }
        const out = Object.assign({}, own || {});
        out.res = res; out.stack = stack; out.rules = rules;
        // 只有真的合并到名单时才挂（空对象也等价，但不给 `st.def` 添无意义的键，形状断言看得清）
        if (Object.keys(seq).length) out.seq = seq;
        out._gen = ids;                               // 只读：本状态实例化了哪些通用块（诊断/断言用）
        return out;
      }
      // ★ v504：`st` → 它所在的队伍表。唯一用途 = `_match` 的声明式附加收集器 `_declSayNames`
      //   要查「本次事件那个角色」的那一份 `DATA_STATES` 声明（见 `_match` 的 `when.effAny` 块）。
      //   为什么用 WeakMap 而不是给 `_match` 的 12 个调用点加一个 `map` 参数：调用点分散在
      //   pre/preAny/settleMods/settle/manual/_afterRules/afterEffects/effects 八处，漏传一处就是
      //   「同一份声明在不同阶段读到不同答案」的静默分叉（html:2952 的判据）。键是状态对象、随它一起回收。
      const _ST_MAP = new WeakMap();
      // ★ v505（J-72）：**本事件「实际附加」记账** —— 由 `_applyTargetStep` 在真的往目标身上写层时 push，
      //   由 `runSimulation` 每个事件开头 `Mech.attachClear()` 清空。
      //   用途：`when.effAny` / `when.applied` 的「附加【X效应】后…」要能读到**真的发生了什么** ——
      //   千咲的【虚湮效应】就写在 `target` 步骤里（技能字段里没有 `applyEffect`），
      //   与上一批（v504）补的声明式 `say` 是同一族缺口的第二半。
      //   ★ 只记 `add > 0`：清层 / 负增量（漂泊者-气动「移除全部效应」）不是附加；
      //   ★ 记录点在 `add` 求值之后：`if` / `gate` / 表达式为 0 的增量此时已被挡掉（未通过条件的增量不算）。
      //   ★ 按事件清空而不是按 `t` 过滤：同一秒内可能有多条事件，用时间戳会串。
      let _evAttach = [];
      // ★ v541（J-108）：**与 `_evAttach` 平行的「附加者」账**（同一长度、一一对应）。
      //   空串 = 这一笔就是本次事件的施放者（既有 40 个角色的 `target` 步全部写空串 ⇒ 行为一字不改）。
      //   目前唯一的生产者 = **环境补层**（`DATA_STATES[x].floor` → `Mech.floor`），归属写声明者（爱弥斯）：
      //   原文（1210.json skill[2] 共鸣模态·聚爆）「处于战斗状态时，…层数为0，将对目标附加1层【聚爆效应】」
      //   的主语是**爱弥斯自己的模态**，不是当次出手的人 ⇒ 补出来的那 1 层不许记在施放者头上。
      let _evAttachBy = [];
      // ★ v541（J-108）：环境补层真的落进目标状态的效应名 —— `when.appliedReal` 的清单也要看得见它
      //   （`_stampAppliedNow` 会把这份并进 `__appliedNow`；`TL.applyEffects` 那份一字不动）。
      let _evReal = [];
      function attachClear() { _evAttach = []; _evAttachBy = []; _evReal = []; }
      // ★ v541（J-108）：本事件**最后一笔**附加的归属者（空串 = 施放者自己）—— `byChr` 的取值口。
      //   为什么取「最后一笔」而不是「第一笔」：环境补层永远排在事件最前，之后施放者的真实附加会覆盖它 ⇒
      //   `byChr` 天然回答「这一拍最后是谁加的」，与 `forChr` 的直觉一致（见 `_evInfo` 的注释）。
      function _lastAttachBy() {
        return _evAttachBy.length ? String(_evAttachBy[_evAttachBy.length - 1] || "") : "";
      }
      // ============================================================
      //  ★ v541（J-108）：**环境补层**（`DATA_STATES[x].floor`）—— 「层数为 0 → 补齐到 min 层」
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1210.json` skill[2]「为寂静赋形」·共鸣模态·聚爆 小节第二句，逐字）：
      //    「处于战斗状态时，队伍中登场角色周围的敌人【聚爆效应】层数为0，将对目标附加1层【聚爆效应】。」
      //  ★ 为什么是**引擎的每事件前奏**、不是一条 `on:"hit"` 规则：
      //    这句话没有「某技能命中」的前置（主语是「处于战斗状态时」）+ 归属是**声明者自己**。
      //    写成 `anyChr` 规则时，谁先求值取决于「队伍顺序 / 规则数组序」—— v539 的注入实验实测
      //    「哪几条联动被点亮随顺序变」⇒ 时序不确定，不是机制。B 批（本批）把它固定在
      //    `Mech.pre` **之前**、每个事件一次 ⇒ 所有后续规则（含 `anyChr` 的穗穗 C2 / 达妮娅 C2）都看得见。
      //  ★ 记账三件事（缺一就成了「静默写层」，正是本批禁止的）：
      //    ① `_evAttach` / `appliedEffects`：让「附加【X效应】后…」的**跨角色**触发照常成立；
      //    ② `_evAttachBy` / `_attachByEff`：归属写**声明者**（爱弥斯），不是本次出手的人；
      //    ③ `_evReal`：`when.appliedReal` 也看得见这一笔（否则爱弥斯自己的两条附加类声明会漏）。
      //  ⚠ 有意不做的（112 号 J-108 登记）：不跑 `Mech.effectNotice`（穗穗山河水境的「上限+3」）——
      //    补的是 0→1 层，上限夹取在这一刻不产生数字差，下一笔真实附加会照常通知；
      //    也不写 `effDetail`（用 `log` 字段留一个 `from` 标记，由调用方决定要不要落账）。
      function floorPass(map, ev2, t, targetState, hooks) {
        if (!map || !map.size || !targetState) return null;
        let details = null;
        for (const st of map.values()) {
          const fs = st.def && st.def.floor;
          if (!fs || !fs.length) continue;
          const cnx = chrCN(st.key);
          for (const spec of fs) {
            const nm = String(spec.effect || "");
            if (!nm) continue;
            // 模态门：原文这一句写在「·处于共鸣模态·聚爆」那一段里（震谐段没有对应句）
            if (spec.mode && _modeOf(st) !== String(spec.mode)) continue;
            const env = _env(st.res, targetState, t || 0, { chain: st.chain, mode: _modeOf(st) }, st);
            if (spec.if && !_num(spec.if, env)) continue;
            const min = Math.max(0, Number(_num(spec.min == null ? 1 : spec.min, env)) || 0);
            const cur = (targetState[nm] && targetState[nm].stacks) || 0;
            if (cur >= min) continue;                 // 已有层 ⇒ 什么都不做（原文只写「层数为0」这一支）
            const add = min - cur;
            if (!(add > 0)) continue;
            const teff = (hooks && hooks.teff) || null;
            if (typeof stackAdd === "function") {
              // ★ parallel/dotowner（C694）：归属 = **声明者**（`cnx`）—— 与 v541「补层归属写声明者」同一口径
              stackAdd(targetState, nm, add, t || 0, teff ? !!teff.hasQX : false, teff ? teff.cap : null, null, cnx);
            } else {
              targetState[nm] = { stacks: cur + add, until: (t || 0) + 15 };
              _effOwnNote(targetState, nm, cnx, cur);
            }
            _evAttach.push(nm);
            _evAttachBy.push(cnx);
            _evReal.push(nm);
            // 「按效应名分组的归属者」写进**调用方持有的**那张表（`runSimulation` 每个事件建一张，供 `stamp.eff` 读）
            if (hooks && hooks.floorBy) (hooks.floorBy[nm] = hooks.floorBy[nm] || []).push(cnx);
            if (hooks && hooks.applied && hooks.applied.add) hooks.applied.add(nm);
            if (hooks && hooks.effLog) {
              hooks.effLog.push({
                t: t || 0, name: nm, stacks: (targetState[nm] && targetState[nm].stacks) || 0,
                ticks: 0, dmg: 0, from: String(spec.log == null ? "" : spec.log), srcTick: true,
              });
            }
            (details = details || []).push({
              t: t || 0, name: nm, stacks: (targetState[nm] && targetState[nm].stacks) || 0,
              ticks: 0, dmg: 0, from: String(spec.log == null ? "" : spec.log), srcTick: true, floor: cnx,
            });
          }
        }
        return details;
      }
      // ============================================================
      //  ★ v542（J-109）：**【聚爆轨迹】的叠加侧**（`DATA_STATES[x].bloomTrail`；
      //    注意与 `res.trail` 区分 —— 那个是**【震谐轨迹】**的计数器，两者不是一回事）
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1210.json` skill[2] 共鸣模态·聚爆 第一句，逐字）：
      //    「处于共鸣模态·聚爆，队伍中的角色附加【聚爆效应】时，附加1层聚爆轨迹，上限为30层，持续30秒。」
      //  C6（`mingzuo[5]`）：「共鸣回路为寂静赋形为目标附加震谐轨迹、聚爆轨迹层数翻倍。」
      //                   「…（震谐轨迹/聚爆轨迹）层数上限提升至60层。」
      //  ★ 计数口径 = **本事件「真的附加了【聚爆效应】」的动作数**，不是「谁加的」：
      //    v541 的 `attachBy` 只留**最后一笔**归属者（那是给「谁开的窗」用的）；用它猜数会把
      //    「补层（爱弥斯）+ 同一事件里施放者的真实附加」并成 1 —— 本批要的正是**分别计数**。
      //    两个来源相加：① `_evAttach`（`target` 步 + 环境补层，`add > 0` 才记，一次动作一条）
      //                 ② `appliedNow`（`TL.applyEffects` 的实跑清单，逐动作一条）。
      //  ★ 写进**目标状态**（`targetState["聚爆轨迹"]`）而不是爱弥斯 res —— 原文三处都写「目标」：
      //    「若目标拥有聚爆轨迹」「移除目标的聚爆轨迹」「根据目标被移除的聚爆轨迹层数」。
      //    附带三个好处：① S2 转火清零自动把它一起清掉（层数只属于当前那只怪）；
      //    ② `stateTick` 的 `until` 超时清零照常生效（不需要额外规则）；③ 不占 `res`（资源条不串）。
      //  ★ **不记附加账**：不写 `_evAttach` / `appliedEffects` / `appliedReal` —— 轨迹不是效应，
      //    不能让它去点亮「附加【X】后…」的触发（v539 警告的「把轨迹当另一次聚爆附加」）。
      //  时序：本事件末尾（`post`/`postAny`/`defeat` 派发之后、S2 转火清零之前）——
      //    这样本事件的 `target` 步与 `applyEffects` 的附加全部计入；转火时先写再清。
      //    粒度照实登记：`hits[].targetState` 快照（v306）在 `post` 之前 ⇒ 轨迹要到**下一拍**才进快照。
      //  未接（112 号 J-109 余项，独立批）：光翼共奏「移除轨迹 + 按层 +10%/15%」、C1 轨迹封存、
      //    C6「光翼共奏期间附加10层」、高层引爆。
      function trailPass(map, ev2, t, targetState, hooks) {
        if (!map || !map.size || !targetState) return null;
        // 计数表：`_evAttach`（`target` 步 + 环境补层，IIFE 作用域内）+ `hooks.appliedNow`（applyEffects 实跑）
        // ★ v543（J-109）：`evFrom` / `apFrom` 两个**游标**——同一事件会调两趟：
        //   ① 补层之后、规则之前（只数补层/此前 target 步写进去的那几笔）
        //   ② 事件末尾（只数这一档新出现的 applyEffects / post 里的 target 步）
        //   这样「同一拍新产生的轨迹」才有明确归属：补层那笔算「施放之前」⇒ 当拍可被光翼共奏消费；
        //   施放者自己那一笔在引爆之后才入账 ⇒ 当拍不可消费（原文「若目标拥有聚爆轨迹」= 施放时的状态）。
        const evFrom = Math.max(0, Number(hooks && hooks.evFrom) || 0);
        const apFrom = Math.max(0, Number(hooks && hooks.apFrom) || 0);
        const cnt = {};
        for (let _iA = evFrom; _iA < _evAttach.length; _iA++) {
          const _kA2 = String(_evAttach[_iA]); cnt[_kA2] = (cnt[_kA2] || 0) + 1;
        }
        const _apL = (hooks && hooks.appliedNow) || [];
        for (let _iB = apFrom; _iB < _apL.length; _iB++) {
          const _kA3 = String(_apL[_iB]); cnt[_kA3] = (cnt[_kA3] || 0) + 1;
        }
        let out = null;
        for (const st of map.values()) {
          const list = st.def && st.def.bloomTrail;
          if (!list || !list.length) continue;
          const cnx = chrCN(st.key);
          for (const spec of list) {
            const effName = String(spec.effect || "");
            if (!effName) continue;
            if (spec.mode && _modeOf(st) !== String(spec.mode)) continue;   // 模态门：原文这一段写在「·处于共鸣模态·聚爆」
            const n = Number(cnt[effName]) || 0;
            if (!(n > 0)) continue;                                       // 本事件一笔真的附加都没有 ⇒ 不动
            const env = _env(st.res, targetState, t || 0, { chain: st.chain, mode: _modeOf(st), evChr: String((ev2 && ev2.chr) || "") }, st);
            if (spec.if && !_num(spec.if, env)) continue;
            const per = Math.floor(Math.max(0, Number(_num(spec.per == null ? 1 : spec.per, env)) || 0));
            const cap = Math.floor(Math.max(0, Number(_num(spec.cap == null ? 30 : spec.cap, env)) || 0));
            const dur = Number(_num(spec.dur == null ? 30 : spec.dur, env)) || 0;
            if (!per) continue;
            const key = String(spec.label || "聚爆轨迹");
            const cur = targetState[key] || null;
            const base = (cur && (!cur.until || !((t || 0) > cur.until))) ? (Number(cur.stacks) || 0) : 0;
            const add = per * n;
            const nx = Math.min(cap, base + add);
            targetState[key] = { stacks: nx, until: (t || 0) + dur, trail: true, by: cnx, srcEff: effName };
            (out = out || []).push({ t: t || 0, name: key, stacks: nx, add: add, cap: cap, decl: cnx, src: effName });
          }
        }
        return out;
      }
      // ============================================================
      //  ★ v544（J-109）：**【聚爆效应】层数大于 5 的被动引爆**（`DATA_STATES[x].burstOver`）
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1210.json` skill[2] 共鸣模态·聚爆 段第二句，逐字）：
      //    「敌人【聚爆效应】**层数大于5层**时，根据【聚爆效应】**层数上限引爆**【聚爆效应】，
      //      并**移除**【聚爆效应】层数。」
      //  ★ 四条口径（都能被 C591 反向打红）：
      //    ① **严格大于 5**：`cur > over`（恰好 5 层**不**引爆，与「大于」逐字一致）；
      //    ② **按层数上限结算**：`layers = effectMaxStacks(...)`（与「根据层数上限引爆」同字）；
      //    ③ **移除层数**：`stacks = 0`（整条清空；下一拍由 v541 的补层规则补回 1 层 —— 两句话的先后）；
      //    ④ **模态门**：这段文字在「·处于共鸣模态·聚爆」那一条里（震谐段没有对应句）。
      //  ★ 位置 = `TL.applyEffects` **之后、`Mech.afterEffects` 之前**（本 pass 的明细并回 `_ap.details`）：
      //    · 这样「本事件附加到 6 层」当拍就引爆（不等下一拍）；
      //    · 引爆明细并进 `_ap.details` ⇒ `when.burst`（达妮娅 C2「敌人触发【聚爆效应】引爆后」）看得见；
      //    · 层数先被清 0 ⇒ 同事件的光翼共奏再引爆时 `cur > 0` 不成立 ⇒ **同事件不重复引爆**（C591⑦）。
      //  ★ 归属：这是**效应自身的伤害**（走 `pushEff` 的效应账、击杀 `src = "eff"`），不是施放者的直伤；
      //    数值只吃 `effBoostOf`（本批无 multAdd —— 原文这一句没有倍率加成）。
      function burstPass(map, ev2, t, targetState, nowActive, hooks) {
        if (!map || !map.size || !targetState) return null;
        const teff = (hooks && hooks.teff) || null;
        let dmgSum = 0, details = null;
        for (const st of map.values()) {
          const list = st.def && st.def.burstOver;
          if (!list || !list.length) continue;
          const cnx = chrCN(st.key);
          for (const spec of list) {
            const eff = String(spec.effect || "");
            if (!eff) continue;
            if (spec.mode && _modeOf(st) !== String(spec.mode)) continue;   // 模态门
            const cur = Number((targetState[eff] && targetState[eff].stacks) || 0);
            const env = _env(st.res, targetState, t || 0, { chain: st.chain, mode: _modeOf(st), effName: eff }, st);
            if (spec.if && !_num(spec.if, env)) continue;
            const over = Number(_num(spec.over == null ? 5 : spec.over, env));
            if (!(cur > over)) continue;                                   // 「大于5层」严格大于
            const cap = (typeof effectMaxStacks === "function")
              ? Number(effectMaxStacks(eff, teff ? !!teff.hasQX : false, teff ? teff.cap : null)) : cur;
            const capU = (isFinite(cap) && cap > 0) ? cap : cur;
            let layers;
            if (spec.layers == null || spec.layers === "cap") layers = capU;
            else layers = Number(_num(spec.layers, env)) || 0;
            layers = Math.max(1, Math.min(capU, layers || 0));
            const lv = (CHARS[st.key] && CHARS[st.key].lv) || 90;
            const boost = ((typeof effBoostOf === "function") ? effBoostOf(nowActive, eff, st.key) : 0)
              + (Number(_num(spec.multAdd == null ? 0 : spec.multAdd, env)) || 0);
            const _cm = _critMulOf(hooks && hooks.mods, eff);   // ★ v552：效应可暴击（无声明 = 1）
            const d = ((typeof effectHitDamage === "function")
              ? Number(effectHitDamage(eff, layers, lv, null, null, boost, 0)) : 0) * _cm;
            if (!(d > 0)) continue;
            dmgSum += d;
            (details = details || []).push({
              t: t || 0, name: eff, stacks: layers, ticks: 1, dmg: d, boost: boost,
              burst: true, burstBy: cnx, overBurst: true, critMult: (_cm > 1 ? _cm : undefined), from: String(spec.log == null ? "" : spec.log),
              layersBefore: cur,
            });
            // ③ 移除层数：整条清空（与 `stateTick` 的超时清零同一形态：条目留着、层数归零）
            if (spec.clear !== false) {
              targetState[eff] = { stacks: 0, until: (t || 0) };
              // ★ parallel/ssrest（C690）：「>5 层被动引爆」这一句原文写的是「**引爆**并**移除**层数」
              //   ⇒ 与主动引爆同族，记一次「消耗」（归属 = 声明者 `cnx`）。
              if (cur > 0 && window.Mech && Mech.noteEffConsume) Mech.noteEffConsume(eff, cur, cnx, "burstOver");
            }
          }
        }
        return details ? { dmg: dmgSum, details: details } : null;
      }
      // ============================================================
      //  ★ v551（J-109）：**C2「处于战斗状态，队伍中登场角色附近的敌人被击败时，立即根据【聚爆效应】层数上限引爆【聚爆效应】」**
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1210.json` `mingzuo[1]`「如雪绒般漂浮的音符」·共鸣模态·聚爆 第三条，逐字）：
      //    「·处于战斗状态，队伍中登场角色附近的敌人**被击败时**，立即根据【聚爆效应】**层数上限引爆**【聚爆效应】。」
      //  ★ 为什么是新 pass（不是一条 `on:"defeat"` 规则）：`phase-fields` 的 `defeat/pre` 档**没有 `burst` 原语**
      //    （onDefeat 只跑 `_steps`：add/use/write/field/block/settle*/append/emit/log），而「引爆」要 `_doBurst`
      //    那套（层数上限 + `effectHitDamage` + 明细）。这里做成与 `burstOver` 同形的声明式 pass。
      //  ★ 五条口径（都能被 C597 反向打红）：
      //    ① **来源无关**：原文只说「敌人被击败时」，不限定击杀者/伤害来源 ⇒ **不写** `evChr === self`、也不限 `killSrc`
      //       （对照 C1 封存那句明写「爱弥斯自身施放的技能直接造成的伤害击败」）。
      //    ② **死亡那一刻的目标**：本 pass 在 `defeat` 派发之后、**S2 转火清零之前**跑 ⇒ 读到的 `targetState`
      //       还是**被击败那只怪**的层数（不会落到下一目标；C597⑤ 守着）。
      //    ③ **要有层数才引爆**：原文没写「若目标拥有」（与光翼共奏那句不同），但「引爆」的前提是身上有效应 ——
      //       0 层还按上限结算等于每杀一只白送一发，本条按引擎既有语义 `cur > 0` 才算（照实登记）。
      //    ④ **不移除层数**：原文这一句没有「并移除层数」（对照 >5 层那句明写）⇒ `clear` 缺省为 **false**。
      //    ⑤ **不产生击败、不递归**：伤害走 `effectHitDamage` + `pushEff` 的**效应账**，不经 `Mon.absorb`
      //       ⇒ 不会再生 `defeat`、也不会把死亡记到下一目标（C597⑥）。
      //  ★ 归属：`burstBy` = 声明者（爱弥斯），走效应账（`from:"aim_kill_burst"`）；「对附近目标」单目标近似（登记）。
      function burstOnKillPass(map, kills, t, targetState, nowActive, hooks) {
        if (!map || !map.size || !kills || !kills.length || !targetState) return null;
        const teff = (hooks && hooks.teff) || null;
        let dmgSum = 0, details = null;
        for (const st of map.values()) {
          const list = st.def && st.def.burstOnKill;
          if (!list || !list.length) continue;
          const cnx = chrCN(st.key);
          for (const spec of list) {
            const eff = String(spec.effect || "");
            if (!eff) continue;
            if (spec.mode && _modeOf(st) !== String(spec.mode)) continue;   // 模态门
            const cur = Number((targetState[eff] && targetState[eff].stacks) || 0);
            if (!(cur > 0)) continue;                                       // ③ 没层数 = 没有可引爆的
            const env = _env(st.res, targetState, t || 0, { chain: st.chain, mode: _modeOf(st), effName: eff, killSrc: "" }, st);
            if (spec.if && !_num(spec.if, env)) continue;
            const cap = (typeof effectMaxStacks === "function")
              ? Number(effectMaxStacks(eff, teff ? !!teff.hasQX : false, teff ? teff.cap : null)) : cur;
            const capU = (isFinite(cap) && cap > 0) ? cap : cur;
            let layers = (spec.layers == null || spec.layers === "cap") ? capU : (Number(_num(spec.layers, env)) || 0);
            layers = Math.max(1, Math.min(capU, layers || 0));
            const lv = (CHARS[st.key] && CHARS[st.key].lv) || 90;
            const boost = (typeof effBoostOf === "function") ? effBoostOf(nowActive, eff, st.key) : 0;
            const _cm = _critMulOf(hooks && hooks.mods, eff);   // ★ v552：效应可暴击（无声明 = 1）
            const d = ((typeof effectHitDamage === "function")
              ? Number(effectHitDamage(eff, layers, lv, null, null, boost, 0)) : 0) * _cm;
            if (!(d > 0)) continue;
            dmgSum += d;
            (details = details || []).push({
              t: t || 0, name: eff, stacks: layers, ticks: 1, dmg: d, boost: boost,
              burst: true, burstBy: cnx, onKill: true, critMult: (_cm > 1 ? _cm : undefined), from: String(spec.log == null ? "" : spec.log),
              layersBefore: cur,
            });
            if (spec.clear) targetState[eff] = { stacks: 0, until: (t || 0) };   // ④ 缺省不清层
          }
        }
        return details ? { dmg: dmgSum, details: details } : null;
      }
      function initTeam(axisChrs, legacyOnFn) {
        const map = new Map();
        const S = window.DATA_STATES || {};
        const MODS = window.DATA_MODS || [];
        // ★ v409 迁移批 3a：队伍构成视图（`team.*`）—— 每次模拟重建一份（队伍在一次模拟里固定）。
        //   与下面建状态的循环同一口径：`_` 开头的内部键不算队伍成员。
        _TEAM_KEYS = [...axisChrs].filter(function (c) { return String(chrCN(c)).charAt(0) !== "_"; });
        _TEAM_VIEW = _mkTeamView();
        // ★ parallel/hp（C677）：队伍 HP 账在本场模拟**开场**按轴级输入建一次（`hpInit` / `hpCap`）。
        //   放在 per-character 循环之前：`res.<id>.init` 这类表达式若将来要读 `hpMax`，看到的就是本场的值。
        //   建在 `_TEAM_KEYS` 上（含没有 `DATA_STATES` 声明的角色）—— HP 是**角色**的状态，不依附声明块。
        _HP_LEDGER = _mkHpLedger(_TEAM_KEYS);
        for (const c of axisChrs) {
          const cn = chrCN(c);
          if (cn.charAt(0) === "_") continue;
          const own = S[cn];
          // ★ v481：通用声明块（按受益者实例化）。没有任何声明、也没有通用块 ⇒ 与旧实现一样不建。
          const gens = _genBlocksOf(c, cn);
          if (!own && !gens.length) continue;
          // 旧内联接管 ⇒ 解释器不介入（**只对「自己有声明」的角色生效**：`legacyOn` 的原始理由是
          //   「该角色有声明但应急关掉了」；没有声明的角色本来就没有可关的东西，通用块是它唯一实现）
          if (legacyOnFn && legacyOnFn(cn) && own) continue;
          const def = _defWithGen(own, gens);
          const chain = ((ECHO_CONFIG[c] || {}).chain) || 0;
          const res = {};
          // ★ v432 未建模批 3（层数族 · 通用原语）：`DATA_STATES[x].stack` 声明的每一层**自带一个资源**
          //   —— 不必再在 `res` 里重复声明一次（重复声明时以 `res` 为准，`stack` 只补层数语义）。
          //   合并成一份只读定义挂在 `st.resDef` 上：`_max` / `_set` / `_steps.clear` / `seedAxis` 统一读它。
          //   为什么要有这个原语：层数族此前一律按「满 N 层」写成静态条目（值 = 每层值 × N、dur 刷新），
          //   于是任何「层数没攒满」的轴都系统性偏大。见 109 号报告 §2。
          const _resDefs = Object.assign({}, def.res || {});
          for (const sid in (def.stack || {})) {
            if (_resDefs[sid]) continue;
            const sk = def.stack[sid] || {};
            _resDefs[sid] = { label: sk.label || sid, max: (sk.max == null ? Infinity : sk.max), init: 0, _fromStack: true };
          }
          for (const rid in _resDefs) {
            const r = _resDefs[rid];
            if (r.chainMin && chain < r.chainMin) { res[rid] = r.flag ? false : 0; continue; }
            if (r.flag) { res[rid] = !!r.init; continue; }
            // ★ v403：`res.<id>.init` 也允许写**表达式**（与 v378 的 `max` 同一口径；只读 chain/t 常量）
            //   第一个用户：绯雪 3 链「角色编入队伍…2 秒后绯雪获得 1 层【雪锈】」→ `init:"chain >= 3 ? 1 : 0"`
            //   兼容：数字照旧（既有声明全是数字或省略 → 行为不变）。
            // ★ v408 迁移批 2b-2（26 号 §4.18 D61）：init 表达式环境**补 `mode`** —— 第一个用户是心 C1
            //   「心进入战斗状态时，若霆心域层数不足 50 层则增加至 50 层」（只在【电磁】模态成立）。
            //   与 `pre`/`post` 的口径一致（`_modeOf(st)`），不认角色名。
            res[rid] = (typeof r.init === "string")
              ? (Number(_num(r.init, _env({}, null, 0, { chain: chain, mode: _modeOf({ key: c }) }, { key: c }))) || 0)
              : (Number(r.init) || 0);
          }
          const tresInit = Object.create(null);
          for (const rid in _resDefs) {
            if (_resDefs[rid] && _resDefs[rid].targetScoped) tresInit[rid] = res[rid];
          }
          const stNew = {
            cn: cn, key: c, chain: chain, def: def, res: res, resDef: _resDefs, last: {},
            // ★ parallel/cons3（C670）：目标作用域资源簿记；`tresInit` 是新目标首次出现时的初值。
            tres: Object.create(null), tresInit: tresInit,
            // ★ v414 迁移批 3f：序列窗口（`def.seq` 声明的名单各一条空列表；见 _seqOf）
            seq: _seqInit(def),
            // ★ v432：层数簿记（`def.stack` 声明的每一层：层数 n / 首层时刻 start / 窗口终点 until / 逐层时刻 at）
            stk: _stkInit(def, res),
            mods: MODS.filter(function (m) { return chrCN(m.chr) === cn; }),
          };
          // ★ v504：把队伍表挂到这个状态对象上（`_ST_MAP`），供 `_match` 的声明式附加收集器反查
          _ST_MAP.set(stNew, map);
          map.set(cn, stNew);
        }
        return map;
      }
      // ★ v378 B6：`res.<id>.max` 允许写**表达式**（读 res.* / t / chain）
      //   用例：赞妮【焰光】上限随【灼焰形态】变化（100 / 150）——上限本身是状态量，不是常量。
      //   兼容：数字照旧；只有字符串才求值（既有声明全是数字，行为不变）。
      // ★ v432：定义优先取 `res`，`res` 没声明时回落 `stack`（层数自带资源）
      function _resDefOf(st, rid) {
        const d = st.resDef || st.def.res || {};
        if (d[rid]) return d[rid];
        return (st.def.res || {})[rid] || null;
      }
      function _max(st, rid, env) {
        const r = _resDefOf(st, rid);
        if (!r || r.flag || r.max == null) return Infinity;
        if (typeof r.max === "number") return r.max;
        const v = Number(_num(r.max, env || _env(st.res, null, 0, { chain: st.chain, mode: _modeOf(st) }, st)));
        return isFinite(v) ? v : Infinity;
      }
      // ============================================================
      //  ★ v432 未建模批 3：**自己身上的层数**（`DATA_STATES[x].stack`）—— 通用原语，不认角色名。
      // ------------------------------------------------------------
      //  来历（103 号 §2.18 / 98 号 §10.1 / 109 号报告 §1）：层数族此前一律写成**静态条目**
      //    （值 = 每层值 × 上限层数、dur 刷新）→ 那些「层数没攒满」的轴系统性偏大。缺的不是「层数」这个数，
      //    而是三件事：① **层的计时**（每层持续 N 秒、叠满刷新 / 逐层独立不刷新 / 不衰减）
      //              ② **层数 × 每层值** 的合成（值随层数变，不是常量）
      //              ③ **衰减点**（哪一刻算过期 —— 必须在 `nowActive` 快照之前）
      //  形状（数据侧）：
      //    stack: {
      //      <层名>: { label, max: 4 | "chain >= 3 ? 4 : 2", dur: 6 | "…", decay: "refresh"|"layer"|"none",
      //               buff: [ { id?, zone, per(每层值)|value, elemType/onlySkills/onlyTypes/type/effect/
      //                         team/scope/forChr/skillTypes, min?(至少要几层), if?, name? } ],
      //               note }
      //    }
      //    · 层数本身 = 资源 `res.<层名>`（`gain` / `set` / `clear` / `take` 老原语直接可用，
      //      `_set` 里自动维护计时簿记）；`max` 支持表达式（按链数变上限，与 `res.max` 同一口径）。
      //    · `decay:"refresh"`（缺省）= 整窗刷新（拿层时 `until = t + dur`，扣层不缩短窗口）；
      //      `"layer"` = **逐层独立计时**（原文「每次叠加时不刷新持续时间」）；
      //      `"tick"`  = **全局周期减层**（每 `dur` 秒把**当前总层数**减 1，不是每层各自到期）——
      //                  口径（Wu 2026-12-05 确认，赞妮【烈阳余烬】）：
      //                  ① 一个全局 `dur` 秒计时器，每到期一次**当前总层数减 1**；
      //                  ② 从**首次获得**层数起算，**新获得层数不重置**计时器；
      //                  ③ 总层数归零 → 计时器停止；再次获得时**重新从 0 起算**；
      //                  ④ 同一时刻**先处理到期、再处理本事件的获得/消耗**（`stackStep` 在命中/结算之前）；
      //                  ⑤ 不是每层独立到期、不是同批一起消失、不是刷新全部层数。
      //      `"none"` = 不衰减（只能被显式 `clear`/消耗，如「锐意之势」）。
      //    · `buff` 每条 = 一条「值 = 每层值 × 当前层数、窗口 = [首层时刻, until]」的生效 buff；
      //      层数归零 / `min` 不满足 / `if` 不成立时**删掉**它（与旧静态条目的撤销半边同形）。
      //  钩子位置（契约）：`stackStep` 必须在 `nowActive` 快照**之前**、`TL.triggerBuffs` **之后** ——
      //    这样「上一击叠到的层」从这一击起生效（与静态条目同一刻），而「本击叠的层」不影响本击
      //    （原文「普攻命中时 +3%」的语义本来就是这样）。见 26 号 §4.35 D149。
      // ============================================================
      function _stkInit(def, res) {
        const out = {};
        const sp = (def && def.stack) || {};
        for (const sid in sp) {
          const n = Number(res[sid]) || 0;
          out[sid] = { n: n, start: n > 0 ? 0 : -1, until: n > 0 ? 999 : -1, at: [], tickAt: -1 };
        }
        return out;
      }
      // 层的持续时间（秒；`dur` 可写表达式，缺省 999 = 事实上不衰减）
      function _stackDur(st, spec, t) {
        if (String((spec || {}).decay || "refresh") === "none") return 1e9;
        const d = (spec || {}).dur;
        if (typeof d === "number") return d;
        if (d == null) return 999;
        const v = Number(_num(d, _env(st.res, null, t, { chain: st.chain, mode: _modeOf(st) }, st)));
        return isFinite(v) ? v : 999;
      }
      // 层数变化时的计时簿记（`_set` 调用；prev → nv）
      function _stackSync(st, rid, prev, nv, t) {
        const spec = (st.def.stack || {})[rid] || {};
        const s = st.stk && st.stk[rid];
        if (!s) return;
        const dur = _stackDur(st, spec, t);
        const decay = String(spec.decay || "refresh");
        const layerMode = decay === "layer";
        if (nv > prev) {
          if (prev <= 0) {
            s.start = t;
            // ★ 本批（lane-y）：`tick` 的全局计时器**只在「从 0 起算」时启动** ——
            //   新获得层数不重置计时器（Wu 2026-12-05 口径 ②）；归零后再次获得 = 重新起算（口径 ③）。
            if (decay === "tick") s.tickAt = t + dur;
          }
          if (layerMode) {
            if (s.at.length < prev) { const pad = (s.start >= 0 ? s.start : t); while (s.at.length < prev) s.at.push(pad); }
            for (let i = prev; i < nv; i++) s.at.push(t);
            while (s.at.length > nv) s.at.shift();
            s.until = s.at.length ? (Math.max.apply(null, s.at) + dur) : -1;
          } else if (decay !== "tick") {
            s.until = t + dur;
          }
        } else if (nv < prev) {
          if (layerMode) {
            while (s.at.length > nv) s.at.pop();
            s.until = s.at.length ? (Math.max.apply(null, s.at) + dur) : -1;
          }
        }
        if (nv <= 0) { s.n = 0; s.start = -1; s.until = -1; s.at.length = 0; if (decay === "tick") s.tickAt = -1; }
        else {
          s.n = nv;
          // `tick`：`until` = 「按当前层数不再进账时归零的时刻」= 最后一次到期的时刻（与 `_liveN` 同源）
          if (decay === "tick") {
            if (s.tickAt == null || s.tickAt < 0) s.tickAt = (s.start >= 0 ? s.start : t) + dur;
            s.until = s.tickAt + dur * (nv - 1);
          }
        }
      }
      // ★ v480（112 号 J-36 · **静态条目按角色状态门控**）：**只读**取「某层数资源在时刻 tt 的有效层数」
      //   —— 衰减已计入、不写任何簿记。唯一用途 = 静态条目 `resGate` 的读值口（`Mech.stackLive`）。
      //   为什么要单开一个读值口：`stackStep` 按契约（D149）在 `TL.triggerBuffs` **之后**跑（「本击叠的层
      //   不影响本击」），于是触发时刻直接读 `st.res` 会把「刚过期、还没被 stackStep 清掉」的层当成还在
      //   —— 差一个事件。判据与下面 `stackStep` ① 的衰减段**逐字同源**（`layer`：逐层 `!(tt > ts + dur)`
      //   过滤后计数；其余：`tt > s.until` 即整窗过期；`none`：不衰减）。
      function _liveN(st, sid, tt) {
        const spec = ((st.def && st.def.stack) || {})[sid] || {};
        const s = (st.stk || {})[sid];
        if (!s) return Number(st.res[sid]) || 0;
        const decay = String(spec.decay || "refresh");
        if (decay === "none") return Number(s.n) || 0;
        const dur = _stackDur(st, spec, tt);
        if (decay === "layer") {
          if (!s.at.length) return Number(s.n) || 0;
          return s.at.filter(function (ts) { return !(tt > ts + dur); }).length;
        }
        // ★ 本批（lane-y）：`tick` = 全局周期减层 —— 与下方 `stackStep` 的 tick 段**逐字同源**
        //   （到期时刻含等：`tt >= tickAt` 就算到期一次）。
        if (decay === "tick") {
          const n0 = Number(s.n) || 0;
          if (n0 <= 0) return 0;
          const tk = (s.tickAt == null || s.tickAt < 0) ? ((s.start >= 0 ? s.start : 0) + dur) : s.tickAt;
          if (!(tt >= tk)) return n0;
          return Math.max(0, n0 - (Math.floor((tt - tk) / dur) + 1));
        }
        return (s.n > 0 && tt > s.until) ? 0 : (Number(s.n) || 0);
      }
      // ★ v480：静态条目 `resGate` 的**唯一读值口**（导出给 `Engine.Buff.resGateFail` 用）。
      //   `map` = `Mech.initTeam` 建的队伍状态表；返回 **null** = 「这个角色没声明过这条状态」——
      //   调用方据此判「读不到」并记 `window.__RESGATE_MISS`（运行时护栏，schema-check S2 同款契约拦静态面）。
      //   ★ 不在这里 `ensure` / 不补建状态：校验与读取都只许读（26 号 D286 的教训 —— 探针会把陪跑行变成真伤害）。
      function stackLive(map, chr, rid, t) {
        if (!map || !map.size) return null;
        const st = map.get(chrCN(chr));
        if (!st) return null;
        if (st.res[rid] === undefined && !((st.stk || {})[rid])) return null;
        const v = _liveN(st, rid, (t == null ? 0 : t));
        return isFinite(v) ? v : null;
      }
      // 每事件一次：衰减 → 按当前层数重写「每层 buff」。必须在 `nowActive` 快照之前。
      function stackStep(map, t, buffMap) {
        if (!map || !map.size) return;
        const tt = t || 0;
        for (const st of map.values()) {
          const sp = st.def.stack;
          if (!sp) continue;
          for (const sid in sp) {
            const spec = sp[sid] || {};
            const s = (st.stk || {})[sid];
            if (!s) continue;
            const dur = _stackDur(st, spec, tt);
            const decay = String(spec.decay || "refresh");
            // ① 衰减（与 `nowActive` 的窗口口径一致：末端含等 —— `t > 到期` 才算过期）
            if (decay === "layer") {
              if (s.at.length !== s.n) {
                if (s.at.length < s.n) { const pad = (s.start >= 0 ? s.start : tt); while (s.at.length < s.n) s.at.push(pad); }
                while (s.at.length > s.n) s.at.pop();
              }
              const kept = s.at.filter(function (ts) { return !(tt > ts + dur); });
              if (kept.length !== s.at.length) {
                s.at = kept; s.n = kept.length; st.res[sid] = kept.length;
                if (!kept.length) { s.start = -1; s.until = -1; }
                else { s.start = kept[0]; s.until = Math.max.apply(null, kept) + dur; }
              }
            } else if (decay === "tick") {
              // ★ 本批（lane-y）：**全局周期减层** —— 每 `dur` 秒把当前**总层数**减 1。
              //   口径见上方 `stack` 声明块（Wu 2026-12-05）：首次获得起算、新获得不重置、归零停表、
              //   再次获得重新起算；同一时刻先到期再处理本事件的获得/消耗（本函数在命中/结算之前）。
              if (s.n > 0) {
                if (s.tickAt == null || s.tickAt < 0) s.tickAt = (s.start >= 0 ? s.start : tt) + dur;
                while (s.n > 0 && tt >= s.tickAt) { s.n = s.n - 1; s.tickAt = s.tickAt + dur; }
                st.res[sid] = s.n;
                if (s.n <= 0) { s.start = -1; s.until = -1; s.tickAt = -1; }
                else { s.until = s.tickAt + dur * (s.n - 1); }
              }
            } else if (decay !== "none") {
              // ★ v480：过期判据改走 `_liveN()`（与静态条目的状态门**同一个读值口**，判据同源）
              if (s.n > 0 && _liveN(st, sid, tt) === 0) { s.n = 0; st.res[sid] = 0; s.start = -1; s.until = -1; }
            }
            // ② 每层 buff
            const list = spec.buff || [];
            if (!list.length || !buffMap) continue;
            const env = _env(st.res, null, tt, { chain: st.chain, mode: _modeOf(st), chr: st.cn }, st);
            for (const bf of list) {
              const bid = String(_tpl(bf.id == null ? ("stk_" + sid) : bf.id, env));
              let ok = s.n > 0;
              if (ok && bf.min != null && !(s.n >= Number(_num(bf.min, env)))) ok = false;
              if (ok && bf.if && !_num(bf.if, env)) ok = false;
              if (!ok) { if (buffMap.has(bid)) buffMap.delete(bid); continue; }
              const per = Number(_num(bf.per == null ? (bf.value == null ? 0 : bf.value) : bf.per, env)) || 0;
              const o = {
                id: bid, name: bf.name ? _tpl(bf.name, env) : bid, zone: bf.zone,
                value: per * s.n, start: s.start, end: s.until, who: bf.who || st.cn,
              };
              if (bf.elemType) o.elemType = bf.elemType;
              if (bf.type) o.type = bf.type;
              if (bf.effect) o.effect = String(_tpl(bf.effect, env));
              if (bf.onlySkills) o.onlySkills = bf.onlySkills.slice();
              if (bf.onlyTypes) o.onlyTypes = bf.onlyTypes.slice();
              if (bf.skillTypes) o.skillTypes = bf.skillTypes.slice();
              if (bf.scope) o.scope = bf.scope;
              if (bf.team) o.team = true;
              if (bf.forChr) o.forChr = _recipsOf(bf, env, null) || bf.forChr.slice();
              // ★ v432：**归属必须显式**（声明侧 buff 不像静态条目那样带 `chr`）——
              //   缺省 = 只给声明者自己（`forChr:[self]` + `scope:"self"`），要全队就写 `team:true`。
              //   不这么写的话，一条「布兰特造成伤害 +20%」会漏到队友头上（本批首次实测就到过：
              //   奥古斯塔的对比卡比值被布兰特/丹瑾那几条攻击体 buff 顶高，见 109 号 §4.2）。
              if (!o.team && !o.forChr) { o.forChr = [st.cn]; o.scope = o.scope || "self"; }
              buffMap.set(bid, o);
            }
          }
        }
      }
      // ★ parallel/heart（C688）：**通用「资源自动消费」执行器的唯一写口** ——
      //   与规则侧 `set` **逐字同源**（同一个 `_set`：夹上限 / 目标作用域 / 层数簿记），
      //   只是调用者从「规则」换成「引擎里的运行时执行器」。**不另存第二份状态**：读写都落在声明侧 `res`。
      //   返回写入后的有效值；`null` = 该角色没声明过这条资源（调用方 fail-closed，**不补建** ——
      //   与 `stackLive` 同一条纪律：探针式补建会把陪跑行变成真状态）。
      function stateSet(map, chr, rid, v, t) {
        if (!map || !map.size) return null;
        const st = map.get(chrCN(chr));
        if (!st || st.res[rid] === undefined) return null;
        const env = _env(st.res, null, t || 0, { chain: st.chain, mode: _modeOf(st) }, st);
        _set(st, rid, v, env);
        return st.res[rid];
      }
      function _set(st, rid, v, env) {
        const r = _resDefOf(st, rid);
        const isFlag = !!(r && r.flag);
        const scoped = !!(r && r.targetScoped);
        const key = String((env && env.evTarget) || currentTargetKey());
        const prev = scoped ? _targetResValue(st, rid, key) : (Number(st.res[rid]) || 0);
        const nv = isFlag ? !!v : Math.min(_max(st, rid, env), Number(v) || 0);
        if (scoped) {
          if (!st.tres) st.tres = Object.create(null);
          if (!st.tres[key]) st.tres[key] = Object.create(null);
          st.tres[key][rid] = nv;
          // `st.res` 始终是当前目标镜像；事件打到别的目标时不污染当前目标。
          if (key === currentTargetKey()) st.res[rid] = nv;
        } else {
          st.res[rid] = nv;
        }
        // ★ v432：层数资源（`stack` 声明过）→ 维护计时簿记
        if (!isFlag && st.def.stack && st.def.stack[rid]) {
          _stackSync(st, rid, prev, Number(nv) || 0, (env && env.t) || 0);
        }
      }

      //   ★ v412 迁移批 3d（26 号 §4.21 D78）：第 5 参 `burstNames` = 本次**效应结算**里发生的「引爆」效应名数组。
      //     只有 `phase:"afterEffects"` 这一档传得进来（别的档在效应结算之前/之后，拿不到这份清单）——
      //     所以 `when.burst` 写在别的 phase 里等于永不触发，schema-check 把它当硬错误拦。
      // ============================================================
      //  ★ v504：声明式附加（`on:"effects"` + `say`）也要被「附加【X效应】后…」的触发看到
      // ------------------------------------------------------------
      //  修的是这条链路：**效应已经真的附加到目标身上，但后续触发读不到它**。
      //  一句话根因：`TL.applyEffects` 的附加清单有**四个来源** —— ① 技能字段 `applyEffect`/`applyEffectAlt`
      //  ② 技能字段 `eff` ③ 角色级 `CHARS[x].effects` ④ 声明式 `on:"effects"` + `say`；
      //  而 `_match` 的 `when.effAny` / `when.applied` 只读前三个 ⇒ 凡把附加写在 `DATA_STATES` 里的机制
      //  （菲比 3 条 / 漂泊者-衍射 2 条 / 洛瑟菈胶卷 1 条）对这类触发**天然不成立**。
      //  实测（v504 前）：穗穗 2 链在队时，菲比 z11／e11／z21／r1、光主 e11／r1 附加光噪，`ss_c2_cdm` 一条不出。
      //  判据同源：与 `Mech.effects`（真正往目标身上加的那个函数）**同一份规则、同一个 `_match`**。
      //  ★ 刻意**不读** `sd.effect`：那是「此次伤害**同时视为**【X效应】伤害」（赞妮 e11/e12/延1 的写法），
      //    **不是附加** —— 混进来就会让「只是被视为该效应伤害」的技能凭空点亮附加类触发（本批的判据红线）。
      //  ★ 刻意**跳过** `rule.anyChr`：那是「别人附加 → 我追加」的跨角色反应（洛瑟菈【胶卷】，由
      //    `Mech.effectsAny` 单独处理，且原文限定「除洛瑟菈以外」）；算进来会让她每次施放都报「声明了霜渐」。
      //  ★ `_inDeclSay` = 递归护栏：`Mech.effects` 自己也走 `_match`，没有它会自噬（嵌套时内层退回旧口径）。
      //  ★ 回读口径：本函数返回的是「本次**声明**要附加什么」，不看层数是否顶上限、不看是否被霜冻替换 ——
      //    与 `when.effAny` 的既有注释、与 `TL.applyEffects` 的附加顺序都一致。
      // ============================================================
      let _inDeclSay = 0;
      function _declSayNames(mapx, ev2, sd, t) {
        if (!mapx || !ev2 || !ev2.chr || _inDeclSay) return [];
        const st2 = mapx.get(chrCN(ev2.chr));
        if (!st2) return [];
        const rules = st2.def.rules || [];
        const out = [];
        _inDeclSay++;
        try {
          for (let i = 0; i < rules.length; i++) {
            const r = rules[i];
            if (r.on !== "effects" || r.anyChr) continue;
            if (!r.say || r.say.effect == null) continue;
            if (!_match(r, st2, sd, ev2, null, null)) continue;
            const env = _env(st2.res, null, (t == null ? 0 : t), { chain: st2.chain, code: _codes(sd, ev2) }, st2);
            if (r.if && !_num(r.if, env)) continue;
            out.push(String(_tpl(r.say.effect, env)));
          }
        } finally { _inDeclSay--; }
        return out;
      }
      function _match(rule, st, sd, ev2, burstNames, mapx) {
        if (rule.chainMin && st.chain < rule.chainMin) return false;
        const code = _codes(sd, ev2);
        const w = rule.when;
        if (w) {
          if (w.skill && String(w.skill) !== code) return false;
          if (w.skills && w.skills.indexOf(code) < 0) return false;
          // ★ v391 B12b：按「伤害类型」/「施放类型」触发（不认角色名，只认数据里的 type / castTypes）
          //   w.stype  : 本次命中的伤害类型（sd.type）——莫特斐 C1「队伍中登场角色施放共鸣技能时」
          //   w.cast   : 本次命中的施放类型包含该值（sd.castTypes，缺省回落 [sd.type]）——
          //              秋水 C3「普攻或空中攻击穿过【雾气】」、吟霖 C6「普攻命中」用它收窄口径
          if (w.stype && String(w.stype) !== String((sd && sd.type) || "")) return false;
          if (w.cast) {
            const _cts = (sd && sd.castTypes && sd.castTypes.length) ? sd.castTypes : [String((sd && sd.type) || "")];
            const _want = Array.isArray(w.cast) ? w.cast : [w.cast];
            if (!_want.some(function (x) { return _cts.indexOf(String(x)) >= 0; })) return false;
          }
          // ★ v405 迁移批 2a-2：`when.effAny` = 本次命中「**声明附加的效应**」与给定列表有交集。
          //   收集口径与旧内联逐字一致（不认角色名）：`sd.applyEffect` + `sd.eff` + `CHARS[角色的].effects`。
          //   第一个用户：穗穗 C2「队伍角色为目标附加【光噪/聚爆/霜渐/风蚀/电磁效应】后…」。
          //   ★ 注意它只看「技能声明了要附加什么」，不看目标身上最终有几层（旧内联也是这么判的）——
          //     所以顶到上限、被替换（霜渐→霜冻）都照样算「触发」。
          if (w.effAny) {
            const _ap = [];
            const _ae1 = applyEffectOf(sd);          // ★ v433：`applyEffectAlt` 二选一（夏空主音颜色）
            if (_ae1) _ap.push(_ae1);
            if (sd && sd.eff) _ap.push(String(sd.eff));
            const _ce = (CHARS[ev2 && ev2.chr] && CHARS[ev2.chr].effects) || [];
            for (const _e of _ce) _ap.push(String(_e));
            // ★ v504：**第四来源** = 声明式 `on:"effects"` + `say`（菲比/漂泊者-衍射的【光噪效应】、
            //   洛瑟菈的【霜渐效应】都写在这里）。判据同源 = `Mech.effects` 那一份规则、同一个 `_match`；
            //   刻意不读 `sd.effect`（「同时视为该效应伤害」≠ 附加），取舍见 `_declSayNames` 的注释块。
            const _mapD = mapx || (_ST_MAP.get(st) || null);
            const _ds1 = _declSayNames(_mapD, ev2, sd, ev2 && ev2.t);
            for (const _s1 of _ds1) _ap.push(_s1);
            // ★ v505（J-72）：**已实际写入目标**的附加（`target` / `targets` 步骤，本事件内、本阶段之前发生的）。
            //   第一个用户 = 千咲的【虚湮效应】（写在规则 ②的 `target` 里，技能字段没有 `applyEffect`）
            //   ⇒ 秧秧·玄翎【羽誓】要按「真的附加了」叠层。只收 `add > 0`、只收**本事件**（见 `_evAttach`）。
            const _declHit = (function () {
              const _want0 = Array.isArray(w.effAny) ? w.effAny : [w.effAny];
              return _want0.some(function (x) { return _ap.indexOf(String(x)) >= 0; });
            })();
            for (const _a1 of _evAttach) _ap.push(_a1);
            const _wantEff = Array.isArray(w.effAny) ? w.effAny : [w.effAny];
            if (!_wantEff.some(function (x) { return _ap.indexOf(String(x)) >= 0; })) return false;
            // ★ v541（J-108）：`effRecips` = **让这条规则成立的附加者名单**（`forChr:["{effRecips}"]` 的唯一出处）。
            //   两个来源分开记：① 技能**声明**里就有该项 ⇒ 声明者 = 本次施放者 `ev.chr`；
            //   ② `_evAttach` 里真的写过 ⇒ 用逐笔账记下的归属者（空串 = 施放者）。
            //   为什么要分开：环境补层（`Mech.floor`）会在**施放者什么也没声明**的事件里把 `_evAttach` 写成
            //   「聚爆效应」，此时 `ev.chr` **不是**附加者 —— 只有 ② 能给出正确的人（爱弥斯）。
            if (ev2) {
              const _rc = [];
              if (_declHit) _rc.push(String(ev2.chr || ""));
              for (let _i1 = 0; _i1 < _evAttach.length; _i1++) {
                if (_wantEff.indexOf(String(_evAttach[_i1])) < 0) continue;
                _rc.push(String(_evAttachBy[_i1] || ev2.chr || ""));
              }
              ev2.__effRecips = _rc.filter(function (v, _i2, _a2) { return v && _a2.indexOf(v) === _i2; });
            }
          }
          // ★ v410 迁移批 3b（26 号 §4.20 D69）：`when.applied` = 与 `effAny` 同一份「技能声明附加了什么」清单，
          //   但**多一项 `sd.applyOffset`**（偏谐偏移：震谐·偏移 / 集谐·偏移 / 骇破·偏移）。
          //   为什么要单独一个子句：旧内联的「附加对应状态后 10%→20%」收集口径就是
          //   `applyOffset + applyEffect + eff + CHARS[].effects` 四项（爱弥斯 aimMode 的 `_applied` /
          //   达妮娅 dyNext 的 `_apD` 逐字如此）—— 少了 `applyOffset` 就永远升不了级；
          //   多了 `offsetMode` / `offsetModeIn`（琳奈/达妮娅按模态**自动**附加的那种）就会**凭空点亮**
          //   （旧代码不认这两种，实测：琳奈 a51 不触发爱弥斯延1的升级）。
          if (w.applied || w.declEff) {
            const _ap2 = [];
            if (sd && sd.applyOffset) _ap2.push(String(sd.applyOffset));
            const _ae2 = applyEffectOf(sd);          // ★ v433：`applyEffectAlt` 二选一（夏空主音颜色）
            if (_ae2) _ap2.push(_ae2);
            if (sd && sd.eff) _ap2.push(String(sd.eff));
            const _ce2 = (CHARS[ev2 && ev2.chr] && CHARS[ev2.chr].effects) || [];
            for (const _e of _ce2) _ap2.push(String(_e));
            // ★ v504：同上 —— 声明式 `on:"effects"` + `say` 也属于「技能声明附加了什么」，
            //   与 `effAny` 读到同一份答案（差别仍只有 `applyOffset` / `appliedAuto` 那两项，口径不变）。
            const _mapD2 = mapx || (_ST_MAP.get(st) || null);
            const _ds2 = _declSayNames(_mapD2, ev2, sd, ev2 && ev2.t);
            for (const _s2 of _ds2) _ap2.push(_s2);
            // ★ v541（J-108）：`declEff` = **只看声明**（不含下面那笔「已经真的写下去了」的 `_evAttach`）——
            //   给「该角色附加【X效应】后升级」这类**按施放者归属**的声明用：环境补层（爱弥斯）不该把
            //   队友的窗口升级（原文的「该角色」= 真正附加的人）。快照必须在 push `_evAttach` 之前。
            const _ap2decl = _ap2.slice();
            // ★ v505（J-72）：同 `effAny` —— 已实际写进目标状态的附加（`target`/`targets`，本事件、本阶段之前）
            for (const _a2 of _evAttach) _ap2.push(_a2);
            // ★ v412 迁移批 3d（D78）：`appliedAuto:true` —— 再把「按**共鸣模态**自动附加的偏移」算进来
            //   （`offsetMode` 二选一 / `offsetModeIn` 指定模态，两者都要求**施放者**的模态相符）。
            //   为什么要单独一个开关：v410 的 `when.applied` 刻意**不认**这两种（爱弥斯延1 的旧内联不认，
            //   多认会凭空点亮）；但达妮娅 C2 的旧内联**是认的**（`_isJxOff` 最后两个或项逐字如此）——
            //   同一份「附加了什么」在不同机制里口径不同，所以做成开关，缺省维持 v410 口径。
            if (w.appliedAuto) {
              const _mdA = (typeof modeOfChr === "function") ? modeOfChr(ev2 && ev2.chr) : "";
              if (sd && sd.offsetMode) _ap2.push(_mdA === "集谐" ? "集谐·偏移" : "震谐·偏移");
              if (sd && sd.offsetModeIn && _mdA === String(sd.offsetModeIn)) _ap2.push(String(sd.offsetModeIn) + "·偏移");
            }
            const _wantAp = (w.declEff || w.applied);
            const _wantApL = Array.isArray(_wantAp) ? _wantAp : [_wantAp];
            // ★ v541（J-108）：`declEff` 只认声明快照（`_ap2decl`）；`applied` 照旧认全表（含 `_evAttach`）
            const _checkL = w.declEff ? _ap2decl : _ap2;
            if (!_wantApL.some(function (x) { return _checkL.indexOf(String(x)) >= 0; })) return false;
          }
          // ★ v524（J-94-a）：`when.appliedReal` —— **只认「本次事件真的落进目标状态」的附加**。
          //   与 `applied`（读技能**声明**了什么）和 `appliedAuto`（再加上「按模态自动附加」的声明）都不同：
          //   那两个只有「声明」这一层证据，被**窗口/去重挡掉**的施放照样会命中 ⇒ 会凭空点亮。
          //   这里读 `TL.applyEffects` 实跑出来的 `appliedNow`（被挡的施放什么都不记）。
          //   ⚠ 只在 `phase:"after"`（`Mech.post/postAny`，跑在 `TL.applyEffects` 之后）有真值；
          //     放在 `pre` 阶段永远是空数组 ⇒ 规则静默不触发（不会误点亮）。
          // ★ v525（J-95）：`when.harmKind` —— **本次事件真的打出了这种响应伤害**（`dmg > 0` 才算，
          //   由 `TL.harmStep` 的 `details[]` 汇总）。与 `whenDetail` 的分工：`whenDetail` 看「转出了哪种干涉」
          //   （`Mech.harm` 档，哪怕伤害是 0 也算），`harmKind` 看「**真造成了**这种伤害」（`hit/after` 档）。
          if (w.harmKind) {
            const _wantH = Array.isArray(w.harmKind) ? w.harmKind : [w.harmKind];
            const _nowH = (st && st.__harmKinds) || null;
            if (!_nowH || !_nowH.length || !_wantH.some(function (x) { return _nowH.indexOf(String(x)) >= 0; })) return false;
          }
          if (w.appliedReal) {
            const _wantR = Array.isArray(w.appliedReal) ? w.appliedReal : [w.appliedReal];
            const _nowR = (st && st.__appliedNow) || null;
            if (!_nowR || !_nowR.length || !_wantR.some(function (x) { return _nowR.indexOf(String(x)) >= 0; })) return false;
          }
          // ★ v588（112 号 §7.108 P0-2）：`when.attachedReal` —— **本事件真的落进目标状态的附加**。
          //   两个来源取并集：① `_evAttach` = `target` / `targets` 步与环境补层（逐事件、带归属 `_evAttachBy`）；
          //   ② `st.__appliedNow` = `TL.applyEffects` 实跑出来的（只有 `hit/after` 档有真值，`_stampAppliedNow` 写）。
          //   与 `when.effAny`（含技能**声明**，被窗口/ICD/`skipEffects` 挡掉也算）和 `when.appliedReal`
          //   （只看 ② 那一份，看不见 `target` 步）都不同：这是**只认真账的并集** —— 虚湮之线的「附加【异常效应】后」
          //   既要认技能字段/声明式的附加，也要认规则 `target` 步写进去的那一笔（千咲的虚湮效应正是后者）。
          //   归属口径与 `effAny` 同源：`_evAttachBy` 空串 = 本次施放者；只由 `__appliedNow` 命中时归本次施放者。
          if (w.attachedReal) {
            const _wantAR = (Array.isArray(w.attachedReal) ? w.attachedReal : [w.attachedReal]).map(String);
            const _realAll = [];
            for (const _a3 of _evAttach) _realAll.push(String(_a3));
            const _nowAR = (st && st.__appliedNow) || null;
            if (_nowAR) for (const _a4 of _nowAR) _realAll.push(String(_a4));
            if (!_wantAR.some(function (x) { return _realAll.indexOf(x) >= 0; })) return false;
            if (ev2) {
              const _rc2 = [];
              // ① `target` 步 / 环境补层：归属 = 逐笔账（空串 = 本次施放者）
              for (let _i3 = 0; _i3 < _evAttach.length; _i3++) {
                if (_wantAR.indexOf(String(_evAttach[_i3])) < 0) continue;
                _rc2.push(String(_evAttachBy[_i3] || ev2.chr || ""));
              }
              // ② `TL.applyEffects` 实跑那一份（技能字段 / 声明式 `say`）：归属 = **本次施放者**
              //    两腿要取并集：同一拍里「千咲规则附加」与「秧秧 z21 技能字段附加」可以同时发生，
              //    只收一条腿会漏掉另一个附加者（v588 实测：t=30 秧秧 z21 拿不到虚湮之线）。
              //    ⚠ 这一腿只能读 `__appliedNowAE`（纯 applyEffects）—— `__appliedNow` 并进了
              //    `_evReal`（环境补层 / 规则 `target` 步写下的那一笔），它的归属者**不是**施放者。
              const _nowAE = (st && st.__appliedNowAE) || null;
              if (_nowAE) {
                for (const _a5 of _nowAE) {
                  if (_wantAR.indexOf(String(_a5)) < 0) continue;
                  _rc2.push(String(ev2.chr || ""));
                  break;
                }
              }
              ev2.__effRecips = _rc2.filter(function (v, _i4, _a6) { return v && _a6.indexOf(v) === _i4; });
            }
          }
          // ★ v588（112 号 §7.108 P0-2）：`when.skillEffect` —— **本击的伤害被视为某个异常效应伤害**
          //   （`sd.effect`：全库 8 条 —— 赞妮 延1/e11/e12/z11/z12/z13/z15 光噪、卡提希娅 空01 风蚀）。
          //   与 `when.effAny`（「声明附加了什么」）是两件事：`sd.effect` 的原文写法是
          //   「此次伤害**同时视为**【X效应】伤害」（赞妮 e11/e12/延1），是**伤害的分类**、不是附加
          //   （v504 的判据红线同句：刻意不把 `sd.effect` 混进附加类触发）。
          //   第一个用户 = 千咲【虚湮之线】的第二臂「造成【异常效应伤害】后」。
          if (w.skillEffect) {
            const _wantSE = (Array.isArray(w.skillEffect) ? w.skillEffect : [w.skillEffect]).map(String);
            const _seNow = String((sd && sd.effect) || (sd && sd.gn ? "光噪" : ""));
            if (!_wantSE.some(function (x) { return x === _seNow; })) return false;
          }
          // ★ v412 迁移批 3d（D78）：`when.burst` = 本次效应结算里**发生过该效应的引爆**。
          //   「引爆」有两个来源，都在本轮结算的 details 里带 `burst:true`：
          //     ① 效应叠满时自动引爆（`TL.applyEffects` 的 `m.kind === "burst"` 分支）；
          //     ② 声明侧 `burst` 原语主动引爆（本批新增，`_doBurst` 产出；`notify:true` 才会回流成事件）。
          //   拿不到清单（burstNames === undefined，即不在 afterEffects 档）→ 一律不成立。
          if (w.burst) {
            const _wantB = Array.isArray(w.burst) ? w.burst : [w.burst];
            if (!burstNames || !burstNames.some(function (x) { return _wantB.indexOf(String(x)) >= 0; })) return false;
          }
        }
        return true;
      }
      function _phaseOf(rule) {
        if (rule.phase) return rule.phase;
        return (rule.add || rule.use) ? "before" : "pre";
      }
      // ============================================================
      //  ★ parallel/suisui（C679）：**数据侧「治疗」事件源**（`heal`）—— 规格 → 一条治疗事件记录
      // ------------------------------------------------------------
      //  为什么要有它：v486 起「治疗」只能由**技能静态字段** `sd.heal` 产生（`Engine.Damage.hit` 结算），
      //  于是「由**事件**派生的治疗」全都写不出来（穗穗【春生】= 登场消耗润物后每 2 秒 1 跳、
      //  量按施疗者生命上限、还要看被疗者当前生命）—— 98 号 §21.1 为此挂了三件原语缺口。
      //  本批把第三件（当前生命 `hpNow/hpMax/hpPct`，C677 已到位）与第一件（`fieldEnter`，EV1 已到位）
      //  接起来，中间这件就是本函数 + `_steps` 的 `heal` 分支 + `_fireEvent` 的派发。
      //
      //  规格写法（一个对象 = 一条治疗事件；也可以写成数组 = 同一条规则里的多条）：
      //    `heal:{ flat, lifePct, ticks, per, by, mul, chainMul, if }`
      //    · `by`       = **施疗者**（原文「穗穗为其回复生命值」）。缺省 = 声明者自己。
      //                   治疗量按 `by` 的生命上限算、治疗事件也归属 `by` —— 隐世回光 / 星构寻辉 /
      //                   武器「治疗时」条目（`trigByHeal`）与双条件窗【生漪】全按施疗者判，一处口径。
      //    · `ticks`/`per` = 原文「每 N 秒 1 跳 × M 跳」的跳数 / 间隔秒数（缺省 1 / 3；与 `sd.heal` 同源口径）。
      //    · `mul`/`chainMul` = 量侧倍率（表达式 / 「共鸣链 N 起 ×M」，与 `sd.healChain` **同一语义**，
      //                   只是链看的是 `by` 的链）。突破的治疗加成（`brkOf(by).heal`）自动进。
      //    · `if`      = 本条的单独条件（例：原文「如果当前生命值未达生命上限」= `hpPct < 1`）。
      //  ⚠ 量侧只进 `healTotal` / `healJumps`（25 号 §8-D1：治疗不进伤害、不进 KPI）；
      //    真正改乘区的是**事件**这一层（套装/武器在「治疗时」开窗），本函数只负责把事件送出去。
      //  ⚠ 只开放给**事件档**（`on:"damaged|revive|fieldEnter|modeSwitch|lockOn"`）：命中档已有 `sd.heal`
      //    这一条通路，两套并存会双算；`schema-check` S5 把「写在非事件规则上」判硬错误。
      // ============================================================
      function _healRecord(spec, env, st, t0) {
        if (!spec || typeof spec !== "object") return null;
        const _byRaw = (spec.by == null || spec.by === "") ? ((st && st.cn) || "") : String(_tpl(spec.by, env));
        const by = chrCN(_byRaw);
        if (!by) return null;
        const tk = Math.max(1, Math.min(60, Number(_num(spec.ticks == null ? 1 : spec.ticks, env)) || 1));
        const per = Math.max(0.1, Number(_num(spec.per == null ? 3 : spec.per, env)) || 3);
        const ec = (typeof echoBonus === "function") ? (echoBonus(by) || {}) : {};
        // 生命面板：与 `Engine.Damage.hit` 里 `scale:"life"` 的算式同源（此处不含命中内的生命%增益）
        const lifeH = ((((CHARS[by] || {}).life) || 0) + (ec.flatLife || 0)) * (1 + (ec.lifePct || 0));
        let mul = 1 + ((typeof brkOf === "function") ? ((brkOf(by) || {}).heal || 0) : 0);
        const ch = ((ECHO_CONFIG[by] || {}).chain || 0);
        for (const cm of (Array.isArray(spec.chainMul) ? spec.chainMul : [])) {
          if (ch >= (Number(cm && cm.chain) || 0)) mul *= (Number(cm && cm.mul) || 1);
        }
        if (spec.mul != null) mul *= (Number(_num(spec.mul, env)) || 0);
        const one = ((Number(_num(spec.flat == null ? 0 : spec.flat, env)) || 0)
          + (Number(_num(spec.lifePct == null ? 0 : spec.lifePct, env)) || 0) * lifeH) * mul;
        const first = t0 + (tk > 1 ? per : 0);
        const last = t0 + (tk > 1 ? per * tk : 0);
        return { by: by, t0: t0, first: first, last: last, per: per, ticks: tk, amount: one * tk };
      }
      // 状态推进：take → gain → set → clear → target（顺序固定，写声明时按这个顺序想）
      function _steps(st, rule, env, t, targetState, hooks) {
        let removed = 0;
        if (rule.take) {
          for (const rid in rule.take) {
            const cur = Number(env.res[rid]) || 0;
            const spec = rule.take[rid];
            const amt = (spec === "all") ? cur : (Number(_num(spec, env)) || 0);
            _set(st, rid, cur - amt, env);
            removed = amt;
          }
          env.removed = removed;
        }
        // ★ v418 迁移批 4-4：`gain` 要留下「**实际**写进去多少」（按上限夹掉的部分不算）——
        //   声明侧的日志字段（`logEff.fields`）用 `gained.<资源名>` 读它。
        //   为什么不能事后用「当前值 − 声明值」反推：上限夹取会静默吃掉溢出部分（霆心域 100 层）。
        if (rule.gain) for (const rid in rule.gain) {
          const _gb = Number(env.res[rid]) || 0;
          _set(st, rid, _gb + (Number(_num(rule.gain[rid], env)) || 0), env);
          if (env.gained) env.gained[rid] = (Number(env.res[rid]) || 0) - _gb;
        }
        if (rule.set) for (const rid in rule.set) _set(st, rid, _num(rule.set[rid], env), env);
        if (Array.isArray(rule.clear)) for (const rid of rule.clear) {
          const r = _resDefOf(st, rid);
          _set(st, rid, r && r.flag ? false : 0, env);
        }
        // ★ v414 迁移批 3f（26 号 §4.24 D88）：序列窗口 —— 入栈 / 清空（与 take/gain/set/clear 同序）
        if (rule.seqPush) _seqPush(st, rule.seqPush, env);
        if (rule.seqClear) _seqClear(st, rule.seqClear);
        // ★ parallel/suisui（C679）：`heal` = 数据侧的「治疗」事件派发入口（规格见 `_healRecord`）。
        //   只认**事件档**（`hooks.healLog` 由 `_fireEvent` 提供）—— 命中档不提供该数组，
        //   写在其它档上 `schema-check` S5 判硬错误（避免「写了没人读」的静默失效，D249 家族）。
        if (rule.heal && hooks && hooks.healLog) {
          const _hs = Array.isArray(rule.heal) ? rule.heal : [rule.heal];
          for (const _sp of _hs) {
            if (!_sp || typeof _sp !== "object") continue;
            if (_sp.if && !_num(_sp.if, env)) continue;
            const _hr = _healRecord(_sp, env, st, t || 0);
            if (_hr) hooks.healLog.push(_hr);
          }
        }
        if (rule.target && targetState) {
          _applyTargetStep(rule.target, st, t, targetState, hooks, env);
          return removed;
        }
        // ★ v403：`rule.targets` = 多条目标状态改动（按数组顺序执行）——
        //   第一个用户：绯雪「见心/居合命中且霜冻≥10层 → 消耗 10 层 + 施加【霜结】」是同一刻的两步，
        //   拆成两条规则时第二条的 `if` 会读到已经被扣掉的层数 → 必须放在一条规则里按序执行。
        if (Array.isArray(rule.targets) && targetState) {
          for (const spec of rule.targets) _applyTargetStep(spec, st, t, targetState, hooks, env);
          return removed;
        }
        return removed;
      }
      // 单条「目标状态」改动（effect:true 走引擎的 stackAdd 全参数通路；否则直接写层数）
      function _applyTargetStep(spec, st, t, targetState, hooks, env) {
        const name = spec.name;
        const cur = (targetState[name] && targetState[name].stacks) || 0;
        const add = Number(_num(spec.add == null ? 0 : spec.add, env)) || 0;
        // ★ parallel/dotowner（C694）：这一笔**目标状态写入的归属者**（`own` 账本用；与 `_evAttachBy` 的 `by`
        //   是两件事：后者空串 = 「本次事件的施放者」，账本必须落到**具体的人名**上才不会随事件漂）。
        //   判据顺序（与 v541 的归属语义同源）：
        //     ① 声明侧写了 `spec.by` ⇒ 用它（环境补层的 `floor` 就是这么写声明者的）；
        //     ② 没写 ⇒ **声明者自己**（`selfCN`）—— 关键：`anyChr`/`preAny` 的规则会在**别人的事件**里跑，
        //        用事件施放者会把「卜灵的阵补的电磁」「千咲的机制补的虚湮」记到队友头上（98 号 §33.1 的误发根源）；
        //     ③ 没有声明者上下文（引擎侧一次性动作）⇒ 退回事件施放者；都没有 ⇒ 空串（= 归属不明，fail-closed）。
        const _ownBy = (spec.by != null)
          ? String(_tpl(spec.by, env))
          : String((env && env.selfCN) || (env && env.evChr) || "");
        // ============================================================
        //  ★ parallel/yytake（C693）：**通用「取走 N 层」原语**（`target:{ name, take:N }`）
        // ------------------------------------------------------------
        //  原文第一个用户 = 秧秧·玄翎 共鸣技能（`1610.json` skill[2] 两处同构句，逐字）：
        //    「共鸣技能·剑式流转·苍命中目标时，消耗目标1层【虚湮效应】。」
        //    「共鸣技能·剑式流转·羽命中目标时，消耗目标1层【虚湮效应】。」
        //  在此之前目标状态只有两个方向：`add`（加/负增量，见下面的 `max` 分支）与
        //  `write.targetClear`（**清空全部**）。「取走固定 N 层」两样都表达不了：
        //    · 写 `add:-1` 能减层，但**不记账** ⇒ 「消耗效应层数后」的声明（`on:"effectConsume"`，
        //      C690/C691 两批的消费者）结构性收不到这一笔 ⇒ 机制静默少算；
        //    · `write.targetClear` 是「全部」，且只开放给 `afterEffects` / 轴级事件档。
        //  语义（三条，判据都在这一处，别处不许再分叉）：
        //    ① **真实消耗**：真的从目标身上拿走 `min(现有层数, N)` 层，并记进
        //       `Mech.noteEffConsume(name, taken, by, "targetTake")` —— 与 `targetClear` /
        //       `burstRemove` / `burstConsume` / `convertEffectNow` **同一本账**（`_EV_EFF.consume`，
        //       由 `effEventClear` 每事件清零、由 `Mech.effectConsume` 在 `afterEffects` 之后唯一派发）。
        //    ② **0 层安全**：现有 0 层 ⇒ `taken = 0` ⇒ 不动状态、不记账、不派发（不是「消耗 0 层」的假事件）。
        //    ③ **超量安全**：`N > 现有层数` ⇒ 只取到 0（`Math.max(0, …)` 由 `taken` 的取小保证），
        //       不会变负数、不会跨效应串台。
        //  ⚠ 与 `add` 互斥（同一条 spec 同时写两个 ⇒ `schema-check` S5 判硬错误）；
        //  ⚠ **不刷新** `until`（消耗不延长这个状态的持续时间 —— 那是 `add` 的语义）；
        //  ⚠ **不**记 `_evAttach`（这不是附加，`when.effAny` 不该被它点亮）、**不**写 `env.cleared`
        //     （那是 `targetClear`「清空全部」的语义，两件事分开，日志判据也分开）。
        //  ⚠ 档位限制：`take` 必须写在 `effectConsume` **派发点之前**的档（`pre` / `preAny` / `settle` /
        //     `afterEffects`）—— 写在 `beforeHit` / `after` 里层数照样会减，但那笔消耗账在本事件
        //     派发之后才写，会被下一个事件的 `effEventClear` 清掉（= 消费者静默收不到）。`schema-check` S5 拦。
        // ============================================================
        if (spec.take != null) {
          const want = Math.max(0, Number(_num(spec.take, env)) || 0);
          const taken = Math.min(Number(cur) || 0, want);
          if (!(taken > 0)) return;                  // 0 层 / 超量到 0 ⇒ 什么都不做（不写状态、不记账）
          const _prevT = targetState[name];
          const _keepT = (_prevT && _prevT.trail === true) ? _prevT : null;
          targetState[name] = _keepT
            ? Object.assign({}, _keepT, { stacks: (Number(cur) || 0) - taken })
            : { stacks: (Number(cur) || 0) - taken, until: (_prevT && _prevT.until) || (t || 0) };
          // ★ parallel/dotowner（C694）：**部分消耗搬着归属账走** —— 单一来源时被拿走的层数只可能来自他，
          //   剩余层数仍是他的（多来源 `split` 保持不明、清到 0 则作废）；不搬的话「消耗一次就丢归属」= 白丢覆盖。
          _effOwnCarry(_prevT, targetState[name]);
          // `by` = **消耗者**（原文「消耗」的主语）。缺省 = 声明者自己（与 `_writeDo` 的 targetClear 同口径）。
          const _byT = (spec.by == null)
            ? String((env && env.selfCN) || (env && env.self) || "")
            : String(_tpl(spec.by, env));
          if (window.Mech && Mech.noteEffConsume) Mech.noteEffConsume(String(name), taken, _byT, "targetTake");
          return;
        }
        // ★ v505（J-72）：**实际附加**记账（只记正增量；清层/负增量不是附加）。
        //   必须在 `add` 求值之后、两个分支之前 —— `if`/`gate`/表达式 0 增量在这之前就被挡掉了。
        // ★ v541（J-108）：`spec.by` = 这一笔附加的**归属者**（表达式或字面角色名；不写 = 本次事件的施放者）。
        //   目前只有环境补层会写它；`_evAttachBy` 与 `_evAttach` 一一对应，供 `byChr` / `effRecips` / `stamp.eff` 读。
        if (add > 0) {
          const _by = (spec.by == null) ? "" : String(_tpl(spec.by, env));
          _evAttach.push(String(name));
          _evAttachBy.push(_by);
          if (_by) _evReal.push(String(name));
          // ★ v558（J-110 C6 联动）：**本步附加的逐笔记录**（给规则的 `settleAfter` 用）——
          //   只记正增量、`pre` = 本步**之前**的层数。为什么要它：满层上限下「再加也不会变多」，
          //   光比前后层数会把「真的加了、但被上限夹住」误判成「没加」。
          if (hooks) {
            if (!hooks.__tgtAdds) hooks.__tgtAdds = [];
            hooks.__tgtAdds.push({ name: String(name), add: add, pre: Number(cur) || 0 });
          }
          // ★ parallel/cons3（C670）：事件目标附加账 —— lockOn 不造伤害，但 C1/终焉要能证明
          // 「这一笔真实附加落在哪个目标、由谁施加」。只记正增量，与 `_evAttach` 同口径。
          if (hooks && hooks.attachLog) {
            hooks.attachLog.push({
              t: t || 0, target: String((env && env.evTarget) || currentTargetKey()),
              name: String(name), add: add, by: _by || String((env && env.evChr) || ""),
            });
          }
        }
        // ★ parallel/w（J-121/J-122）：`ledgerOnly:true` = 只记「本事件真的附加了 X」，
        //   不另写一份 targetState。虚无绞痕的唯一状态仍是 `res.jiaoUntil`；真实附加账只作为
        //   C1 与晚判触发的事件凭证，避免第二份窗口/层数状态漂移。
        if (spec.ledgerOnly) {
          if (add > 0 && hooks && hooks.applied && hooks.applied.add) hooks.applied.add(String(name));
          return;
        }
        if (spec.effect) {
          const teff = (hooks && hooks.teff) || null;
          let r = null;
          if (typeof stackAdd === "function") {
            r = stackAdd(targetState, name, add, t || 0,
              teff ? !!teff.hasQX : false, teff ? teff.cap : null,
              spec.dur == null ? null : Number(_num(spec.dur, env)), _ownBy);
          } else {
            targetState[name] = { stacks: cur + add, until: (t || 0) + 15 };
            _effOwnNote(targetState, name, _ownBy, cur);     // ★ C694：兜底分支也要记账（否则归属凭空丢）
          }
          // 与旧内联一致：记进 appliedEffects（buffs 的 onEffect 门槛要用）
          if (hooks && hooks.applied && hooks.applied.add) hooks.applied.add(name);
          // ★ v414 迁移批 3f（26 号 §4.24 D89）：**效应附加的账本明细**（可选，`target.log` 声明了才写）——
          //   旧内联（卜灵的阵 / C5 / 固有）在附加之后会往 `effDetail` 里推一条「谁加的、加到几层」，
          //   而 `target` 步此前只有层数、不写账本 → 迁移会丢 `effDetail.from`（C235 就是靠它验的）。
          //   写法：`target:{ name:"电磁效应", add:6, effect:true, log:{from:"…"} }`
          //     ① 一条「效应附加」明细：`{t, name, stacks(附加后的层数), ticks:0, dmg:0, from, srcTick:true}`
          //     ② 若本次把该效应顶到上限、溢出层转成二级状态（如【电磁爆发】）→ 再补一条
          //        `{t, name:"电磁爆发", stacks, ticks:0, dmg:0, burstGain:溢出层数, from, srcTick:true}`
          //   ★ 不声明 `log` 的 `target` 步行为一字不改（既有的 40 个角色都不写这个键）。
          if (spec.log && hooks && hooks.effLog) {
            const _from = String(_tpl(spec.log.from == null ? "" : spec.log.from, env));
            hooks.effLog.push({
              t: t || 0, name: name, stacks: (targetState[name] && targetState[name].stacks) || 0,
              ticks: 0, dmg: 0, from: _from, srcTick: true,
            });
            if (r && r.burst) {
              hooks.effLog.push({
                t: t || 0, name: "电磁爆发", stacks: (targetState["电磁爆发"] || {}).stacks || 0,
                ticks: 0, dmg: 0, burstGain: r.burst,
                from: String(_tpl(spec.log.burstFrom == null ? (spec.log.from == null ? "" : spec.log.from) : spec.log.burstFrom, env)),
                srcTick: true,
              });
            }
          }
          // U-01：target 步也是「真实附加」——赞妮在队时同样必须立刻结算光噪并转烈阳余烬。
          //   转换器与 applyEffects 共用 TL.convertEffectNow；账本由本事件 hooks 统一入 effect 账。
          if (hooks && hooks.effectConvert) hooks.effectConvert(name);
          return;
        }
        const max = spec.max == null ? Infinity : (Number(_num(spec.max, env)) || 0);
        const nv = Math.max(0, Math.min(max, cur + add));
        // ★ v545（J-109）：**目标侧计数器**（非 EFFECTS 效应名，如【聚爆轨迹】）的两点兼容：
        //   ① 载体带 `trail:true`（v542 的 `Mech.trail` 写的那些）⇒ 保留它的诊断字段（`by` / `srcEff` / `trail`），
        //      只改 `stacks` / `until`；其余计数器沿用旧形态（整条替换），一个字不动。
        //   ② 声明了 `log` 也写一条账本明细（此前只有 `effect:true` 的附加会写）——
        //      条目形态与效应附加一致：`{t, name, stacks(写入后), ticks:0, dmg:0, from, srcTick:true}`。
        const _prev = targetState[name];
        const _keep = (_prev && _prev.trail === true) ? _prev : null;
        targetState[name] = _keep
          ? Object.assign({}, _keep, { stacks: nv, until: (t || 0) + (spec.dur || 30) })
          : { stacks: nv, until: (t || 0) + (spec.dur || 30) };
        // ★ parallel/dotowner（C694）：非 `effect` 的目标状态写入（偏移 / 计数器 / 潜在层数）也记归属 ——
        //   今天这些名字里没有 DOT（`kind:"dot"`），但账本要一致：将来谁把某条改成 DOT，归属不能凭空缺。
        _effOwnNote(targetState, name, _ownBy, cur);
        if (spec.log && hooks && hooks.effLog) {
          hooks.effLog.push({
            t: t || 0, name: name, stacks: nv, ticks: 0, dmg: 0,
            from: String(_tpl(spec.log.from == null ? "" : spec.log.from, env)), srcTick: true,
          });
        }
      }
      // 事件命中前：先快照（命中内修正读「本次命中开始时」的资源，与旧内联分支一致），再施加 pre 规则
      //   hooks（可选）：{ duet } —— 同奏是跨角色系统，声明里的表达式可以只读引用 duet.stacks / duet.until
      function pre(map, ev2, sd, t, targetState, hooks) {
        const cn = chrCN(ev2.chr);
        const st = map.get(cn);
        if (!st) return null;
        const snap = Object.assign({}, st.res);
        const env = _env(st.res, targetState, t, Object.assign({
          chain: st.chain, duet: (hooks && hooks.duet) || null,
          segs: _segsOf(sd), mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
          // ★ v596（J-126）：本拍在场者（`onfield` / `onfieldIs(x)`）—— 与 `presence:"wearer"` 同一份判据
          onfield: (hooks && hooks.onfieldChr) || "",
        }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks) }), st);
        // token 上额外带三个「本次命中」的结论（B3 · v365）：
        //   blocked/blockWhy —— 本条命中被判为不可施放（旧代码 mo 的「未满挡下」），引擎据此把伤害置 0
        //   field            —— 跨系统窗口（如偏谐值槽的累积效率窗口），引擎按 key 写回对应系统
        const token = { cn: cn, st: st, snap: snap, t: t, blocked: false, blockWhy: "", field: null,
          // ★ v378 B6：命中内 beforeHit 阶段要读的两个值（轴行「消耗」列 / 生效 buff 表等 hooks 原样带给它）
          spend: (ev2.spend === undefined || ev2.spend === null || ev2.spend === "") ? null : Number(ev2.spend),
          hooks: hooks || null, bhDone: false };
        const rules = st.def.rules || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "hit" || _phaseOf(rule) !== "pre") continue;
          if (rule.anyChr) continue;     // v374 B4：跨角色规则只在 preAny 里跑（避免双算）
          if (!_match(rule, st, sd, ev2)) continue;
          if (rule.if && !_num(rule.if, env)) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(st.res[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          // ★ v460（26 号 §4.63 D220）：**普通 pre 档补 `icd`** —— 在此之前只有 preAny / beforeHit /
          //   settle / after / afterEffects / enter 六档认 `rule.icd`，本档**静默忽略**（写了不报错不警告，
          //   数字偏大）。实证：v459 穗穗【近水纳天光】写 `icd:25`，e11(t=7)/变1(t=9) 间隔 2 秒两击都吃满，
          //   整轴 +117.67% 与「不排 ICD 的裸上界」逐位相同。全库回扫：本批改前只有 1 条普通 pre 规则带 icd
          //   （`DATA_STATES.奥古斯塔.rules[5]`，C6「每 1 秒仅可通过于耀光中刻名的效果获得2层」，见
          //   `_work\v460-引擎icd缺口与支持矩阵.md`），且实测量化 0 数字影响（`baseline-run` 漂移 0；指纹 2935 行 0 差异；
          //   改前 vs 改后 `--vs-archive` 差异 0）。
          //   写法与 `preAny`（本文件 html:4762）**逐字同源**：同一个 `st.last[i]` 账本、同一个
          //   `(t - last) < _icd` 判据、**不加任何 epsilon**（D221：时序型比较照抄既有档位，`tick` 那次的
          //   1e-9 容差曾把 `2.8-0.8=1.999…` 当满 2 秒多补 1 跳）。
          if (rule.icd) {
            const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
            const last = (st.last[i] == null) ? -1e9 : st.last[i];
            if ((t - last) < _icd) continue;
            st.last[i] = t;
          }
          if (rule.block) {
            token.blocked = true;
            token.blockWhy = rule.blockWhy ? _tpl(rule.blockWhy, env) : "条件不满足";
          }
          if (rule.field) {
            token.field = token.field || {};
            for (const fk in rule.field) token.field[fk] = Number(_num(rule.field[fk], env));
          }
          _writeBuffs(rule, env, hooks, t, st);
          _steps(st, rule, env, t, targetState, hooks);
          // ★ v413 迁移批 3e：`write`（跨系统写）在 pre 档也执行 —— 本档能写的是 `concerto`
          //   （`harmGauge` 只回流给 afterEffects 的调用方，写在这里会进 `__WRITE_MISS`）
          _writeDo(rule, env, hooks, null);
        }
        return token;
      }
      // v374 B4：跨角色的「命中前」规则（rule.anyChr:true + phase:"pre"）—— 队友的事件也要推进我的状态。
      //   与 pre() 的分工：pre() 只跑「本角色自己」的 pre 规则（并且返回 token 给命中内用）；
      //   这里对**所有**已声明角色逐个跑它们的 anyChr pre 规则，不返回 token（block/field 是单角色语义，这里不用）。
      //   调用点：runSimulation 阶段 2/3 紧跟 Mech.pre 之后（必须在命中计算之前，否则同一击读不到新状态）。
      function preAny(map, ev2, sd, t, targetState, hooks) {
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          // ★ v400 迁移批 2-3：环境里的 `res` 改成**实时资源**（与上面的 pre() 一致）——
          //   v374 这里传的是 `Object.assign({}, st.res)` 快照，等于「同一次 pass 里后面的规则看不见前面刚写的值」，
          //   与 pre()/文档「take → gain → set → clear → target 顺序固定」不一致。
          //   为什么必须改：尤诺【苍白死光的祝颂】的「过期清零 → 0.5 秒涨层 → 写 buff」是三条串联的跨角色规则，
          //   后面那条要读前面刚改的层数（旧内联就是一条 if 链）。快照语义会读到过期前的层数 → 多给 buff。
          //   兼容性：既有 anyChr 声明（千咲 2 条 / 嘉贝莉娜 1 条 / 赞妮 1 条）在同一 pass 内互不读对方的写入，
          //   实测 340 项测试 + 858 张基准卡 + 两条基线一位没动（见 71 号 §2.2）。
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (!rule.anyChr) continue;
            if (rule.on !== "hit" || _phaseOf(rule) !== "pre") continue;
            if (!_match(rule, st, sd, ev2)) continue;
            const env = _env(st.res, targetState, t, Object.assign({
              chain: st.chain, duet: (hooks && hooks.duet) || null,
              segs: _segsOf(sd), mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
              // ★ v596（J-126）：本拍在场者 —— 跨角色规则（preAny）是「目标侧 debuff」的写入口，
              //   原文「自身为队伍中登场角色时」必须按它判，不能按「在队」。
              onfield: (hooks && hooks.onfieldChr) || "",
            }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks) }), st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
              const last = (st.last[i] == null) ? -1e9 : st.last[i];
              if ((t - last) < _icd) continue;
              st.last[i] = t;
            }
            _writeBuffs(rule, env, hooks, t, st);
            _steps(st, rule, env, t, targetState, hooks);
            // ★ v413 迁移批 3e：与 pre() 同口径（`concerto` 可写；`harmGauge` 进 __WRITE_MISS）
            _writeDo(rule, env, hooks, null);
          }
        }
      }
      // ============================================================
      //  ★ v489（112 号 J-2；经理 2026-11-24 23:45 裁决「批准选项 A」）：**护盾事件的声明式派发**
      // ------------------------------------------------------------
      //  为什么要有这一档：护盾和「治疗」一样是**驱动事件** —— 原文里有一大批条目是
      //  「…获得护盾时…」「附近队伍中除 X 以外的角色获得护盾时…」，它们改的是乘区（Wu 的建模判据
      //  明写「护盾和治疗、共鸣效率等这些，是真的会影响到某个 buff 的是否触发而变化了对应乘区大小的」）。
      //  v486 补了治疗事件源（`sd.heal` 三条通路），护盾事件源是**对称的缺口**：在本档之前
      //  `rule.on` 的合法值只有 hit/manual/harm/effects/effectNotice/enter/effectAdd，
      //  表达式 env 又是**白名单**（`_fn` 只解构 env 上的键），读不到 `DATA_SHIELD_GRANT` 这张表 ⇒
      //  「队友获盾 → 自身涨资源」这类条目在数据侧**结构性写不出来**。
      //
      //  规则种类（两个，语义按「**谁收盾**」分 —— 就是原文那两种主语，不新造任何表达式变量）：
      //    · `on:"shieldSelf"` → 只派给**本次收盾的那一个角色**自己的状态
      //    · `on:"shieldTeam"` → 派给**其余每一个**已声明角色
      //      （= 原文「附近队伍中**除 X 以外**的角色获得护盾时」——收盾者自己不跑这一支）
      //  队伍盾（`DATA_SHIELD_GRANT` 里 `team:true` 的条目）按「每个队员都收了盾」逐个当收盾者派发，
      //  同一拍里的重复触发由 `rule.icd` 收（0.5 秒）。
      //
      //  支持的原语（与 pre 档**同一套**）：`when`/`chainMin`（`_match`）、`if`、`gate`(min/max/eq)、
      //  `rule.icd`（**0 容差**，账本键 `"sh"+下标`，与 pre 的 `st.last[i]`、beforeHit 的 `"bh"+i` 分开）、
      //  `take`/`gain`/`set`/`clear`/`seqPush`/`seqClear`（`_steps`）。
      //  ⚠ **不支持** `add`/`use`/`buff`/`write`/`field`/`block`/`target`（这些要「本次命中」上下文）⇒
      //    `schema-check` 判硬错误，不静默丢掉（D249 形状）。
      //  ⚠ 本档**只读事件**：不写 `state:"shield"`、不改 `shieldState`（不冒充供体，D305）。
      //  时序（经理硬约束 ①）：调用点在「盾已写入」之后 —— 见 runSimulation 里 `_shEvRecv` 的两处标记
      //  与 `Mech.onShield` 的唯一调用点（`auto_shield_*` 条目写完之后），先后关系写进 v489 报告 §2.2。
      function onShield(map, t, recvKeys, sd, hooks) {
        if (!map || !map.size || !recvKeys || !recvKeys.length) return;
        const recvs = recvKeys.map(function (x) { return chrCN(x); });
        for (const st of map.values()) {
          // 一个状态可能同时是「某个收盾者的自己」与「另一个收盾者的队友」⇒ 两种都跑（各自的 ICD 分开记账）
          const kinds = [];
          if (recvs.indexOf(st.cn) >= 0) kinds.push("shieldSelf");
          if (recvs.some(function (x) { return x !== st.cn; })) kinds.push("shieldTeam");
          if (!kinds.length) continue;
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (kinds.indexOf(rule.on) < 0) continue;
            if (!_match(rule, st, sd, null)) continue;
            const env = _env(st.res, null, t, Object.assign({
              chain: st.chain, duet: (hooks && hooks.duet) || null,
              segs: 1, mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
            }, { evChr: String(recvs[0] || "") }, { hasBuff: _buffHas(hooks) }), st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
              const last = (st.last["sh" + i] == null) ? -1e9 : st.last["sh" + i];
              if ((t - last) < _icd) continue;      // 0 容差（D221：时序比较照抄既有档位）
              st.last["sh" + i] = t;
            }
            _steps(st, rule, env, t, null, hooks);
          }
        }
      }
      // ============================================================
      //  ★ v497（J-8 批2 · 112 号 §1.8 / 派单 §二-2）：**击败事件的声明式派发**
      // ------------------------------------------------------------
      //  与 v486 治疗、v489 护盾**同一个族**的第四个事件源（不新造第二套）：
      //    · 事件从哪来：`Mon.absorb`（唯一扣血出处）把「血打到 0」的那一刻记成一条 kill；
      //    · 谁派发：`runSimulation` **每个事件末尾的唯一一处**（见那里注释 —— 扣血点在模块作用域，
      //      拿不到本场模拟的 `_mech`，所以只能「先记账、事件末尾派发」）；
      //    · 派给谁：**每一个**已声明角色（「击败」是全队的事件，与 `enter` / `harm` 同一口径），
      //      每条规则自己用 `if` 收窄（谁算「拥有虚湮之线的角色」、目标身上有没有标记…）。
      //
      //  表达式环境的两个专用变量（都进了 `_fn` 白名单，不认角色名）：
      //    `evChr`   = **击败者**（造成这一击的角色键；效应击杀 = 该事件的角色）
      //    `killSrc` = 这一下是**哪本账**打死的："hit"（直伤 `TL.record`）/"eff"（效应 `pushEff`）
      //      ⇒ 露西【进程破解】的「**直接造成的伤害**击败」= `killSrc === 'hit'`（原文判据，不靠猜）；
      //        千咲【终点在此处】没有这层限定 = 不写这一项。
      //  另可用：`target.<状态名>`（「击败带傀儡标记的目标」读它）、`res.<资源>`、`chain`、`t`、`gate`、`hasBuff`。
      //
      //  支持的原语：`chainMin` / `if` / `gate`(min/max/eq) / `rule.icd`（账本键 `"df"+下标`）/
      //    `buff`（按受益者实例化）/ `take`/`gain`/`set`/`clear`/`seqPush`/`seqClear`/`target`/`targets`。
      //  ⚠ **不支持** `when`（击败事件没有「技能」上下文 —— 要按技能收窄请用 `killSrc` 或写 `if`）、
      //    `add`/`use`（要「本次命中」上下文）、`write`/`field`/`block`/`settle*`/`append`/`emit`/`log`。
      //    `_scripts\phase-fields.mjs` 的 `"defeat/pre"` 行**逐条**登记了这张清单，schema-check S5 判硬错误。
      //  时序：`t` = **击败时刻**（不是事件末尾时刻）⇒ 「获得 X，持续 N 秒」从击败那一拍起算。
      function onDefeat(map, kills, targetState, hooks) {
        if (!map || !map.size || !kills || !kills.length) return;
        for (const k of kills) {
          const t = Number(k && k.t) || 0;
          const who = String((k && k.chr) || "");
          const src = String((k && k.src) || "");
          for (const st of map.values()) {
            const rules = st.def.rules || [];
            for (let i = 0; i < rules.length; i++) {
              const rule = rules[i];
              if (rule.on !== "defeat") continue;
              if (rule.chainMin && st.chain < rule.chainMin) continue;
              const env = _env(st.res, targetState, t, {
                chain: st.chain, segs: 1, mode: _modeOf(st), resCol: 0,
                evChr: who, killSrc: src, hasBuff: _buffHas(hooks),
                // ★ v501ï¼J-70ï¼ï¼è¿ä¸¤æ¡£ä¹åãæ¬è¡å¼ºå¶ä¸è§¦åã
                offIds: (hooks && hooks.offIds && hooks.offIds.length) ? hooks.offIds.slice() : []
              }, st);
              if (rule.if && !_num(rule.if, env)) continue;
              if (rule.gate) {
                const g = rule.gate, v = Number(st.res[g.res]) || 0;
                if (g.min != null && !(v >= g.min)) continue;
                if (g.max != null && !(v <= g.max)) continue;
                if (g.eq != null && v !== g.eq) continue;
              }
              if (rule.icd) {
                const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
                const last = (st.last["df" + i] == null) ? -1e9 : st.last["df" + i];
                if ((t - last) < _icd) continue;      // 0 容差（D221：时序比较照抄既有档位）
                st.last["df" + i] = t;
              }
              _writeBuffs(rule, env, hooks, t, st);
              _steps(st, rule, env, t, targetState, hooks);
            }
          }
        }
      }
      // ============================================================
      //  ★ lane-ev1（EV-1 · **统一轴级非伤害事件契约**）
      // ------------------------------------------------------------
      //  轴行形状（EV2 同款、逐字保留）：
      //    `{ t, chr, event: "damaged"|"revive"|"fieldEnter"|"modeSwitch"|"lockOn"|"switchTarget"|"down",
      //       mode?, target?, hpAfter?, note? }`
      //  ★ parallel/down（C682）：**第六个轴行事件 `down` = 「角色失去意识」**（派单称「第七类事件」：
      //    把已有的 `defeat` 声明触发器算作第六类，轴行事件表里它是新的第 6 项）。它的语义完全由**数据**决定
      //    （`DATA_STATES.<角色>.rules` 里 `on:"down"` 的条目），引擎只多认一个类型名 —— 不按角色名分叉、不加分支。
      //  硬口径：
      //    ① **事件行没有 `skill`**：不产生命中、不显示伤害、不吃「资源自动消耗」、不进伤害账本
      //       —— `runSimulation` 建 `_axisPlay` 时就把它们摘掉（**摘掉的唯一出处**）。
      //    ② 只派发规则：`DATA_STATES[<角色>].rules` 里 `on:"<事件类型>"` 的条目（与 `defeat` 同一套原语：
      //       if / gate / chainMin / icd / buff / `_steps` / `_writeDo` 全可用）。
      //    ③ **同刻先于技能命中**：时刻 t 的事件行在 t 的**任何**命中行之前派发（主循环里的唯一调用点，
      //       见 `runSimulation` 的 `_fireEvent`）。同刻多条事件按**轴序**逐条派发（本函数不排序）。
      //    ④ 事件不改「资源自动消耗」：行里没有 `res`/`spend`，`_axisPlay` 里也没有它 ⇒ 不存在「本行消耗」。
      //  表达式侧变量（`_env` 的 extra；`_fn` 已登记）：`evKind` / `evMode` / `evTarget` / `hpAfter` /
      //    `evNote` / `evSelf`（本规则声明者是不是事件主体）／★ C671：`evFromMode`（切换前的模态）与
      //    `evRealSwitch`（新模态 ≠ 旧模态；同模态切换 = false ⇒ 数据侧据此「不结束」）／
      //    ★ C681：`evFromTarget`（`switchTarget` 切换**前**的目标键；其它事件 = 空串）。
      //  派发范围：主体自己的规则**总是**跑；队里别人只在规则写了 `anyChr:true` 时跑（与 `effectNotice` 同口径）；
      //   `anyChr:true` + `excludeSelf:true` = 「队友发生这件事时（不含主体自己）」。
      //  未知事件类型：不猜、不派发，只记运行时护栏账 `window.__EV_MISS`（schema-check 的静态面同款拦截）。
      // ============================================================
      const EVENT_KINDS = { damaged: 1, revive: 1, fieldEnter: 1, modeSwitch: 1, lockOn: 1, switchTarget: 1, down: 1 };
      // ★ parallel/cons3（C670）：事件档的 `when` **只认真实附加账**，不读技能声明/普通命中上下文。
      //   这样 lockOn 的 C1 只能由同一条事件里 `target.ledgerOnly` 写下的虚无绞痕触发，
      //   不会被 `CHARS[].effects`、`sd.applyEffect` 或上一个命中的残留账替代。
      function _eventWhen(rule, evt) {
        const w = rule && rule.when;
        if (!w) return true;
        const keys = Object.keys(w);
        if (!keys.length) return true;
        for (const k of keys) {
          if (k !== "effAny" && k !== "attachedReal") return false;   // fail-closed：事件没有技能上下文
          const want = Array.isArray(w[k]) ? w[k] : [w[k]];
          const hit = _evAttach.some(function (name) { return want.indexOf(String(name)) >= 0; });
          if (!hit) return false;
        }
        if (evt) {
          const want = Array.isArray(w.effAny || w.attachedReal) ? (w.effAny || w.attachedReal) : [w.effAny || w.attachedReal];
          const recips = [];
          for (let i = 0; i < _evAttach.length; i++) {
            if (want.indexOf(String(_evAttach[i])) < 0) continue;
            recips.push(String(_evAttachBy[i] || evt.chr || ""));
          }
          evt.__effRecips = recips.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
        }
        return true;
      }
      function eventStep(map, evt, t, targetState, hooks) {
        if (!evt) return null;
        const kind = String(evt.event == null ? "" : evt.event);
        if (!EVENT_KINDS[kind]) {
          const _miss = (window.__EV_MISS = window.__EV_MISS || []);
          _miss.push(kind || "(空)");
          if (_miss.length > 64) _miss.shift();
          return null;
        }
        if (!map || !map.size) return null;
        // 每条事件都是独立账本起点：先清掉上一个命中的附加残留，再把目标作用域资源同步到当前目标。
        attachClear();
        syncTargetScoped(map);
        const tt = Number(t) || 0;
        const subj = String(evt.chr == null ? "" : evt.chr);
        const subjCN = chrCN(subj);
        const toMode = (evt.mode == null || evt.mode === "") ? "" : String(evt.mode);
        const rawTarget = (evt.target == null ? "" : String(evt.target));
        // ★ parallel/switchtarget（C681）：`switchTarget` 的切换**已经发生**（`_fireEvent` 在派发规则之前调的
        //   `Mon.switchTo`）。所以这里的 `targetKey` = **切换后的当前目标**：规则读 `evTarget` 就是新目标，
        //   普通 `target/targets` 步写的就是新目标的状态（不会被「异目标 fail-closed」挡住 —— 因为新目标就是当前目标）。
        //   `_tswInf` = `Mon.switchTo` 的返回值：`null` = 队列为空；`{changed:true}` = 真切了；
        //   `{changed:false, reason}` = 切不了（未知目标 / 已是当前目标 / 尸体）⇒ **fail-closed，不派规则**。
        const _tswInf = (kind === "switchTarget") ? ((hooks && hooks.targetSwitch) || null) : null;
        const _swBlocked = (kind === "switchTarget") && !(_tswInf && _tswInf.changed);
        // lockOn 必须按目标记账；单目标缺省 target = 当前目标。其它事件保留 EV1 的原样字符串语义。
        const targetKey = (kind === "lockOn") ? canonTargetKey(rawTarget)
          : (kind === "switchTarget") ? currentTargetKey() : rawTarget;
        const attachLog = [];
        // ★ parallel/evwrite（C675）：write 复用 `_writeDo`；能量记在**事件主体**头上，
        //   不是 anyChr 规则声明者头上（与命中档 `evChr = 本拍施放者` 同一口径）。
        const eh = Object.assign({}, hooks || {}, {
          attachLog: attachLog, applied: new Set(), evChr: subjCN,
        });
        // 旁路账（取证用：进了哪几条规则、清了哪些层/窗；不进任何数字、不进指纹）
        const log = { kind: kind, t: tt, chr: subj, target: targetKey, rules: 0, cleared: [], windows: [], mode: toMode };
        // ★ parallel/switchtarget（C681）：切换的取证（哪只 → 哪只、切没切成、为什么没切）
        if (kind === "switchTarget") {
          log.fromTarget = String((_tswInf && _tswInf.fromKey) || "");
          log.switched = !!(_tswInf && _tswInf.changed);
          log.switchReason = _tswInf ? String((_tswInf.changed ? "ok" : (_tswInf.reason || ""))) : "single";
          log.switchToIdx = _tswInf && _tswInf.changed ? Number(_tswInf.to) : null;
        }
        // ★ parallel/hp（C677）：**当前 HP 的写账已经发生**（`_fireEvent` 在派发规则之前调的 `Mech.hpEvent`），
        //   取证账在 `window.__HP_LOG`（**不进** `__EV_LOG` / 事件账 / 指纹 EVENT 行：那三处是既有闸的
        //   逐字判据，多一个键就是「事件账变了」⇒ 会与 evcov/cons 批的事件覆盖断言冲突）。
        //   为什么写点不在这个函数里：队伍里一条声明都没有时本函数根本不会被调用，而 HP 是**角色**的状态、
        //   不依附声明块 ⇒ 写点跟着「事件派发」走（`_fireEvent` 的唯一调用点），本函数只负责读口。
        // ① 切模态（modeSwitch）的引擎侧副作用 —— 时间线已按**全轴**建好（`modeTLInit`）⇒
        //    `modeOfChr(chr)` 此刻读到的已经是**新模态**；这里要的是**旧模态**，用 `modeBefore` 严格早于 t 取。
        // ★ parallel/ls（C671）：`fromMode` / `realSwitch` 提到函数作用域 —— 下面派发规则时要把它们
        //   作为表达式变量交给数据（`evFromMode` / `evRealSwitch`）：数据侧要能表达「**真切换才结束**」，
        //   否则一条 `on:"modeSwitch"` 规则会把「同模态切换」（= 没切）也当成结束。
        const _msFrom = (kind === "modeSwitch") ? modeBefore(subj, tt) : "";
        const _msReal = (kind === "modeSwitch") ? (!!toMode && toMode !== _msFrom) : false;
        if (kind === "modeSwitch") {
          const fromMode = _msFrom;
          log.fromMode = fromMode;
          const st0 = map.get(subjCN);
          // 同模态的切换 = 没有真的切（`toMode === fromMode`）：**只派规则、不清层**
          //   （「清层」的原文依据是「窗口提前结束」——窗口属于你切**走**的那个模态；没切走就没有可结束的东西）。
          const realSwitch = _msReal;
          // (a) 旧模态的层数清零 —— 声明侧 `stack.<id>.mode === 旧模态`。
          //     这就是 J-127「上述效果提前结束」的落地：**窗口提前终止**（层数依附窗口）。
          //     出口与 `stack.decay` 的到点清层**同一个**：`_set(…,0)` → `_stackSync`（`until=-1`）
          //     → `stackStep` 重写「每层 buff」（`per*n > 0` 不成立 ⇒ 删掉）。
          if (st0 && realSwitch) {
            const sp = st0.def.stack || {};
            for (const sid in sp) {
              const spec = sp[sid] || {};
              if (String(spec.mode || "") !== fromMode) continue;
              const prev = Number(st0.res[sid]) || 0;
              if (prev <= 0) continue;
              _set(st0, sid, 0, _env(st0.res, targetState, tt, { chain: st0.chain, mode: toMode, t: tt }, st0));
              log.cleared.push(sid + ":" + prev);
            }
          }
          // (b) 声明式「模态窗」：`DATA_BUFFS` 条目上的 `modeWin:true` = 「切出这个模态，这扇窗提前结束」。
          //     原文依据（1109.json，逐字）三处都有「洛瑟菈切换模态时…该效果提前结束」：
          //       · 延奏【蒙太奇】→ `ls_yy_gndeep`（霜渐加深 60%·30s）
          //       · 固有【慢镜头】→ `ls_gy_res`（冷凝抗 -8%·30s）／`ls_gy_skl`（声骸技能 +25%·30s）
          //     ⇒ 这三条挂 `modeWin:true`，切换那一拍**删掉**，切回来**不复活**（要重新施放才有）。
          //     ⚠ 不按 `onlyMode` 一刀切：`onlyMode` 只说明「在哪个模态下生效」，原文没写「提前结束」的窗
          //     （如 心 衔梦照世之心 5 件套的 30s）切回来时若仍在自己的时长内就**照样有效**；
          //     2 链的 `ls_c2_gndeep`/`ls_c2_skl` 是 `dur:999`（常驻近似、逐刻 `onlyMode` 门控）⇒ 删了不会回来，
          //     所以**不挂** `modeWin`（判据与近似登记见 `data\增益-BUFFS.js:1077~1089`）；
          //     ★ parallel/ls（C671）：这两条的「提前结束」改由**数据规则**表达（`DATA_STATES.洛瑟菈.rules`
          //       的 `on:"modeSwitch"`：`set:{c2win:0}` + `buff:[{off:true}…]`，恢复点 = a21）——
          //       引擎不猜「哪些常驻条目跟着模态走」，删不删是声明的事（同一句 D156）。
          if (eh.buffMap && realSwitch) {
            for (const pair of Array.from(eh.buffMap)) {
              const bid = pair[0], b = pair[1];
              if (!b || !b.modeWin) continue;                  // 只删**声明过**「跟着模态走」的窗（现 3 条：ls_yy_gndeep / ls_gy_res / ls_gy_skl）
              if (String(b.onlyMode || "") !== fromMode) continue;
              // ★ parallel/ls（C671）：**只删「切换者自己的」那扇窗** —— 「提前结束」的原文主语是洛瑟菈，
              //   她切模态不该顺手删掉别人（心 / 以后任何双模态角色）挂在同名旧模态上的窗。
              //   判据 = 条目的归属者（`b.chr`；无 chr 的按 `owner`）与事件主体同人（`chrSame`，与全库同源）。
              //   现在全库带 modeWin 的只有洛瑟菈三条 ⇒ 本条是防跨角色串删的硬边界，不是新语义。
              if (!chrSame(b.chr || b.owner || "", subj)) continue;
              eh.buffMap.delete(bid);
              log.windows.push(bid);
            }
          }
          // (c) 层数/窗口都动过了 → **当刻**按新层数重写「每层 buff」（不等下一拍）。
          //     「切回不复活」靠的就是这一步：旧模态的层已经归零，每层 buff 被删；
          //     再切回旧模态时层数是 0 ⇒ 不会有任何窗口凭空回来（要重新获取才算）。
          if (eh.buffMap) stackStep(map, tt, eh.buffMap);
        }
        // ② 派发规则（主体 + `anyChr` 的队友），原语与 `defeat` 档同一套
        const _evExtra = {
          segs: 1, resCol: 0,
          evChr: subj, evKind: kind, evMode: toMode,
          // ★ parallel/ls（C671）：切模态的**来源**与「是否真的切换」——
          //   `evFromMode` = 切换前的模态（`modeBefore`，严格早于 t）；`evRealSwitch` = 新模态 ≠ 旧模态。
          //   为什么数据要这两个读口：原文的「提前结束」只写在**切走**那一拍（同模态切换 = 没切、什么都不结束），
          //   而事件档原先只有 `evMode`（新模态）⇒ 声明侧**无法**把「同模态切换」排除掉，
          //   一条 `on:"modeSwitch"` 规则必然把「原地切一下」也当成结束（会误杀层数/窗口）。
          //   非 modeSwitch 事件：`evFromMode` 缺省空串、`evRealSwitch` = false（与其它事件变量同款缺省）。
          evFromMode: _msFrom, evRealSwitch: _msReal,
          // ★ parallel/switchtarget（C681）：`evFromTarget` = 切换**前**的目标键（`switchTarget` 才有值，其它事件空串）。
          //   `evTarget` 仍是**切换后**的当前目标（与 lockOn 同一口径）⇒ 数据侧能写「从 A 切到 B 才…」的条件。
          evFromTarget: (kind === "switchTarget") ? String((_tswInf && _tswInf.fromKey) || "") : "",
          evTarget: targetKey,
          evNote: (evt.note == null ? "" : String(evt.note)),
          hpAfter: (evt.hpAfter == null || evt.hpAfter === "") ? null : Number(evt.hpAfter),
          offIds: (eh.offIds && eh.offIds.length) ? eh.offIds.slice() : [],
        };
        // ★ parallel/switchtarget（C681）：切不成（单怪队列空 / 未知目标 / 已是当前目标 / 目标已死）⇒ **fail-closed**：
        //   `on:"switchTarget"` 规则一条都不跑（否则数据会把「没切的切换」当成真的转火，读到的是旧目标的 evTarget）。
        //   事件本身仍进旁路账（`switched:false` + `switchReason`），并进 `mon.events` 的 `switchMiss`。
        if (!_swBlocked) for (const st of map.values()) {
          const isSubj = (st.cn === subjCN);
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== kind) continue;
            if (!isSubj && !rule.anyChr) continue;
            // 「除事件主体以外」（与 `on:"effects"` 的 `excludeSelf` 同一语义，同一个字段名）
            if (rule.excludeSelf && isSubj) continue;
            if (rule.chainMin && st.chain < rule.chainMin) continue;
            if (!_eventWhen(rule, evt)) continue;
            const _tgtSpecs = [rule.target].concat(Array.isArray(rule.targets) ? rule.targets : []);
            // targetState / write.targetClear 只代表当前目标：异目标事件不许写，fail-closed。
            const _writesTarget = !!(rule.write && rule.write.targetClear != null);
            if (targetKey && String(targetKey) !== String(currentTargetKey())
                && (_writesTarget || _tgtSpecs.some(function (sp) { return sp && sp.ledgerOnly !== true; }))) {
              // targetState 只代表当前目标：异目标事件不许写普通目标状态，fail-closed。
              if (!log.targetMiss) log.targetMiss = [];
              log.targetMiss.push(st.cn + ":" + i);
              continue;
            }
            const env = _env(st.res, targetState, tt, Object.assign({}, _evExtra, {
              chain: st.chain, mode: _modeOf(st), evSelf: isSubj, hasBuff: _buffHas(eh, targetKey || currentTargetKey()),
              attachBy: _lastAttachBy(), byChr: _lastAttachBy() || subj,
              effRecips: (evt && evt.__effRecips) ? evt.__effRecips.slice() : [],
            }), st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(env.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
              const last = (st.last["ev" + i] == null) ? -1e9 : st.last["ev" + i];
              if ((tt - last) < _icd) continue;            // 0 容差（与既有档位同一口径）
              st.last["ev" + i] = tt;
            }
            _writeBuffs(rule, env, eh, tt, st);
            _steps(st, rule, env, tt, targetState, eh);
            // ★ parallel/evwrite（C675）：偏谐槽值先记到本事件旁路账，由 `_fireEvent` 写回共享 hg；
            //   targetClear 与协奏能量仍由 `_writeDo` 直接写真实通路（与 afterEffects/pre 同源）。
            if (rule.write) {
              if (!log.writeKeys) log.writeKeys = [];
              log.writeKeys.push(Object.keys(rule.write).join(","));
              if (!log.harm) log.harm = [];
              if (!log.harmAdd) log.harmAdd = [];
              _writeDo(rule, env, eh, { harm: log.harm, harmAdd: log.harmAdd, targetState: targetState });
            }
            if (!log.targetRes) log.targetRes = {};
            for (const rid in st.resDef) {
              if (st.resDef[rid] && st.resDef[rid].targetScoped) {
                log.targetRes[st.cn + "." + rid] = _targetResValue(st, rid, targetKey || currentTargetKey());
              }
            }
            log.rules++;
          }
        }
        // ③ 旁路账（只做取证）
        log.attached = attachLog;
        syncTargetScoped(map);
        const _lg = (window.__EV_LOG = window.__EV_LOG || []);
        _lg.push(log);
        if (_lg.length > 200) _lg.shift();
        return log;
      }
      // ============================================================
      //  ★ v418 迁移批 4-4（26 号 §4.28 D100~D102）：**声明式效应结算**（两件，都不认角色名）
      // ------------------------------------------------------------
      //  ① `settleMod`（结算修饰）—— 「这一次事件里，某效应的结算规则怎么改」
      //       写法：`{ on:"hit", phase:"pre", settleMod:{ effect:"电磁效应", noDecay:true, crit:{rate,dmg} } }`
      //       · `noDecay:true`    = 本次结算**不扣层**（旧实现只有一个写死的 `opts.noDecay`，而且是全局的）
      //       · `crit:{rate,dmg}` = 该效应伤害**可暴击** → 期望倍率 = 1 + rate × (dmg − 1)
      //         （与全局 `CRIT_MODE=expect` 同一口径；原文「暴击固定 80%／暴击伤害固定 230%」→ 1+0.8×1.3 = 2.04）
      //       由 `settleMods()` 在**本事件的效应结算之前**收集成 `{ <效应名>: {noDecay, crit} }`，
      //       一份交给 `TL.dotStep`（周期 DOT 的每一跳），一份交给本档的 `settle`（主动结算）—— 同源，
      //       不会出现「DOT 能暴击、主动结算不能」这种两把尺子。
      //  ② `settle`（主动结算一次）—— 「现在就把某个效应按某个倍率结算一次」
      //       写法（`phase:"settle"`：位置在 DOT 之后、`TL.applyEffects` 之前 —— 与旧内联**逐字同位**）：
      //       `{ settle:{ effect:"电磁效应", layers:"cur"|"cap"|表达式, mult:表达式, crit:true,
      //                   log:{ tag:"xinC1", fields:{ txy:"res.txy" } } } }`
      //       · 伤害 = `effectHitDamage(effect, layers, …)` × `mult`（`mult` 就是旧内联
      //         `0.42 × 霆心域层数` / `1500%` 占的那个参数位 = 「效应伤害倍率 × 层数」）
      //       · `crit:true`（缺省）= 吃 ① 的暴击修饰；`crit:false` = 这一段不吃
      //       · `log` = 往 `effDetail` 那条明细上加标记/字段（旧内联的 `xinC1` / `xinC3` / `txy`）
      //       · `clear` / `gain` / `set` / `target` … 在**结算之后**执行（`_steps` 同一套原语、顺序固定）
      // ============================================================
      function settleMods(map, ev2, sd, t, targetState, hooks) {
        const out = {};
        const cnEv = chrCN(ev2 && ev2.chr);
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (!rule.settleMod) continue;
            if (!rule.anyChr && st.cn !== cnEv) continue;      // 缺省 = 只跑声明者自己的事件
            if (!_match(rule, st, sd, ev2)) continue;
            const env = _env(st.res, targetState, t, Object.assign({
              chain: st.chain, duet: (hooks && hooks.duet) || null,
              segs: _segsOf(sd), mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
            }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks) }), st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            const spec = rule.settleMod;
            const eff = String(_tpl(spec.effect == null ? "" : spec.effect, env));
            if (!eff) continue;
            const cur = out[eff] || (out[eff] = { noDecay: false, crit: 1, by: st.cn });
            if (spec.noDecay) cur.noDecay = true;
            if (spec.crit) {
              const rate = Number(_num(spec.crit.rate == null ? 0 : spec.crit.rate, env)) || 0;
              const dm = Number(_num(spec.crit.dmg == null ? 1 : spec.crit.dmg, env)) || 1;
              if (rate > 0 && dm > 1) cur.crit = Math.max(cur.crit, 1 + rate * (dm - 1));
            }
            cur.by = st.cn;
          }
        }
        return out;
      }
      // 主动结算一次：返回 { dmg, detail } 或 null（目标身上没有这个效应 = 什么都不做，连旗标都不置）
      function _doSettle(rule, env, t, targetState, nowActive, st, ev2, hooks) {
        const spec = rule.settle || {};
        const eff = String(_tpl(spec.effect == null ? "" : spec.effect, env));
        if (!eff || !targetState) return null;
        const cur = Number((targetState[eff] && targetState[eff].stacks) || 0);
        if (!(cur > 0)) return null;
        let layers = cur;
        if (spec.layers === "cap") {
          const teff = (hooks && hooks.teff) || null;
          layers = (typeof effectMaxStacks === "function")
            ? Number(effectMaxStacks(eff, teff ? !!teff.hasQX : false, teff ? teff.cap : null)) : cur;
        } else if (spec.layers != null && spec.layers !== "cur") {
          layers = Number(_num(spec.layers, env)) || 0;
        }
        if (!(layers > 0)) return null;
        const lv = (CHARS[ev2 && ev2.chr] && CHARS[ev2.chr].lv) || 90;
        const boost = (typeof effBoostOf === "function") ? effBoostOf(nowActive, eff) : 0;
        const mult = (spec.mult == null) ? 1 : (Number(_num(spec.mult, env)) || 0);
        if (!(mult > 0)) return null;
        let dmg = (typeof effectHitDamage === "function")
          ? Number(effectHitDamage(eff, layers, lv, null, null, boost, 0, mult)) : 0;
        const mod = (hooks && hooks.mods && hooks.mods[eff]) || null;
        const critMult = (spec.crit !== false && mod && mod.crit > 1) ? mod.crit : 1;
        dmg *= critMult;
        if (!(dmg > 0)) return null;
        const detail = { t: t || 0, name: eff, stacks: layers, ticks: 1, dmg: dmg, boost: boost };
        if (critMult > 1) detail.critMult = critMult;
        if (spec.log) {
          if (spec.log.tag) detail[String(spec.log.tag)] = true;
          for (const fk in (spec.log.fields || {})) detail[fk] = _num(spec.log.fields[fk], env);
        }
        return { dmg: dmg, detail: detail };
      }
      function settle(map, ev2, sd, t, targetState, nowActive, hooks) {
        let dmgSum = 0;
        const details = [];
        const st = map.get(chrCN(ev2 && ev2.chr));
        if (!st) return { dmg: 0, details: [] };
        const rules = st.def.rules || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "hit" || rule.phase !== "settle") continue;
          if (!_match(rule, st, sd, ev2)) continue;
          const env = _env(st.res, targetState, t, Object.assign({
            chain: st.chain, duet: (hooks && hooks.duet) || null,
            segs: _segsOf(sd), mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
            // ★ parallel/ab（C664）：`settle` 档同样补 `onfield`（与其它档同一份判据）
            onfield: (hooks && hooks.onfieldChr) || "",
          }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks) }), st);
          if (rule.if && !_num(rule.if, env)) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(st.res[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          if (rule.icd) {
            const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
            const last = (st.last["st" + i] == null) ? -1e9 : st.last["st" + i];
            if ((t - last) < _icd) continue;
            st.last["st" + i] = t;
          }
          if (rule.settle) {
            const r = _doSettle(rule, env, t, targetState, nowActive, st, ev2, hooks);
            if (r) { dmgSum += r.dmg; details.push(r.detail); }
          }
          _writeBuffs(rule, env, hooks, t, st);
          _steps(st, rule, env, t, targetState, hooks);
        }
        return { dmg: dmgSum, details: details };
      }
      // 轴行「前置/满足」
      function manual(map, ev2, t, preVal, flag) {        const st = map.get(chrCN(ev2.chr));
        if (!st) return;
        const rules = st.def.rules || [];
        const env = _env(st.res, null, t, { chain: st.chain, pre: preVal, flag: !!flag }, st);
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "manual") continue;
          if (!_match(rule, st, null, ev2)) continue;
          // ★ v461（26 号 §4.64 D223 / 112 号 J-23）：**本档补 `if` / `gate` 判据** —— 在此之前 manual
          //   只判 `on` + `_match`，写在 manual 规则上的 `if` **静默失效**（不报错不警告，算出来是错的）。
          //   实证：`DATA_STATES.弗洛洛.rules[7]` 的 `if:"pre > 0"`（轴行「前置」填 0/不填 = 保留进战 10 层余响）
          //   在「勾了满足、前置不填数字」时照样把 `ys` 写成了 `min(24,0)=0`，把 10 层清成 0 层。
          //   写法与 `Mech.settle`（本文件 html:4880~4886）**逐字同源**：同一个 `rule.if && !_num(rule.if, env)`、
          //   同一段 `gate` 三分支（min/max/eq）、同一份 `st.res`。**只补这一处**，不顺手重构 manual 的其它逻辑。
          if (rule.if && !_num(rule.if, env)) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(st.res[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          _steps(st, rule, env, t, null);
        }
      }
      // ★ v378 B6：资源初值取「轴行某一列」—— 写法 `DATA_STATES[x].initFromAxis = { <资源>: "<轴行字段>" }`
      //   （菲比的【祈愿】/【福音】允许在轴行手填 qy/fy；不填就用声明的 init，与旧代码 `_fr.qy == null ? 100` 一致）
      //   ★ v419 迁移批 4-5：**这一头是引擎侧、不认识角色名**；UI 那头（渲染输入框 + 写回轴行）
      //   由 `window.DATA_AXIS_FIELDS` 声明驱动（`AxisFieldsHtml` / `AxisFieldsApply`）。
      //   两处共用 `initFromAxis` 这一个键（schema-check S5 逐项对账，改歪 = 硬错误）。
      function seedAxis(map, axis) {
        for (const st of map.values()) {
          const spec = st.def.initFromAxis;
          if (!spec) continue;
          const row = (axis || []).filter(function (r) { return chrCN(r.chr) === st.cn && String(r.event || "") === ""; })[0] || {};
          for (const rid in spec) {
            const def = _resDefOf(st, rid) || {};
            const raw = row[spec[rid]];
            const put = function (v) {
              st.res[rid] = v;
              if (def.targetScoped) {
                if (!st.tresInit) st.tresInit = Object.create(null);
                if (!st.tres) st.tres = Object.create(null);
                st.tresInit[rid] = v;
                const key = currentTargetKey();
                if (!st.tres[key]) st.tres[key] = Object.create(null);
                st.tres[key][rid] = v;
              }
            };
            if (raw === undefined || raw === null || raw === "") {
              put(def.flag ? !!def.init : (Number(def.init) || 0));
              if (st.def.stack && st.def.stack[rid] && st.stk && st.stk[rid]) {
                st.stk[rid] = { n: Number(st.res[rid]) || 0, start: (Number(st.res[rid]) > 0 ? 0 : -1), until: 999, at: [] };
              }
              continue;
            }
            const cap = (typeof def.max === "number") ? def.max : Infinity;
            put(Math.max(0, Math.min(cap, Number(raw) || 0)));
            // ★ v432：轴行手填的层数也要进计时簿记（首个事件时刻之前算作已存在）
            if (st.def.stack && st.def.stack[rid] && st.stk && st.stk[rid]) {
              st.stk[rid] = { n: Number(st.res[rid]) || 0, start: (Number(st.res[rid]) > 0 ? 0 : -1), until: 999, at: [] };
            }
          }
        }
      }
      // 命中的「条件乘区」：DATA_STATES 的 before 规则 + DATA_MODS 的 add
      function hitAdds(token, chr, sd, targetState, resLayers) {
        const out = {};
        // ★ 必须校验角色：_hitOpts 是整条模拟共享的对象，协同攻击/变奏额外命中会拿别人的 token 再走一次
        if (!token || !token.st || token.cn !== chrCN(chr)) return out;
        const st = token.st;
        // v402 迁移批 2-5：`harmBoost` 走通用 env 变量（缺省 10，与 Engine.Damage.hit 里 `_hb` 同一口径）
        const _hbz = _harmBoostOf(chr);
        const env = _env(token.snap, targetState, token.t, { chain: st.chain, harmBoost: _hbz }, st);
        const rules = st.def.rules || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "hit" || _phaseOf(rule) !== "before") continue;
          if (!_match(rule, st, sd)) continue;
          if (rule.if && !_num(rule.if, env)) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(token.snap[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          if (rule.add) for (const z in rule.add) out[z] = (out[z] || 0) + Number(_num(rule.add[z], env));
          if (rule.use) for (const rid in rule.use) {
            const spec = String(rule.use[rid]);
            const cut = spec.indexOf(":");
            const z = spec.slice(0, cut);
            out[z] = (out[z] || 0) + Number(_num(spec.slice(cut + 1), env)) * (Number(token.snap[rid]) || 0);
          }
        }
        // ★ v378 B6：phase:"beforeHit" —— 「命中内、附加效应之后、读**实时**资源」，并且允许结算资源
        //   （take/gain/set 与 add/use 在同一条规则里按 add → take → gain → set 执行）。
        //   为什么需要这一档：旧内联代码里有些结算发生在 `TL.applyEffects` **之后**（同一击刚附加的效应
        //   会改善本次结算读到的资源），而 `before` 用的是命中前快照（token.snap）读不到。
        //   第一个用户：赞妮重斩·终夜「命中时至多消耗 40 点【焰光】，每消耗 1 点使本次倍率额外增加」——
        //   消耗量与加成必须在「光噪附加即结算（+焰光）」之后才算。**只在本事件跑一次**（追加/协同命中复用 token）。
        if (!token.bhDone) {
          token.bhDone = true;
          const envB = _env(st.res, targetState, token.t, {
            chain: st.chain, spend: token.spend, resCol: resLayers || 0,
          }, st);
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "hit" || rule.phase !== "beforeHit") continue;
            if (!_match(rule, st, sd)) continue;
            if (rule.if && !_num(rule.if, envB)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, envB)) || 0);
              const last = (st.last["bh" + i] == null) ? -1e9 : st.last["bh" + i];
              if ((token.t - last) < _icd) continue;
              st.last["bh" + i] = token.t;
            }
            if (rule.add) for (const z in rule.add) out[z] = (out[z] || 0) + Number(_num(rule.add[z], envB));
            if (rule.use) for (const rid in rule.use) {
              const spec = String(rule.use[rid]);
              const cut = spec.indexOf(":");
              const z = spec.slice(0, cut);
              out[z] = (out[z] || 0) + Number(_num(spec.slice(cut + 1), envB)) * (Number(st.res[rid]) || 0);
            }
            // buff 声明：只进诊断账本（见 runSimulation 里 nowActive 那一行的说明）
            if (rule.buff && token.nowActive) {
              for (const bf of rule.buff) {
                if (bf.if && !_num(bf.if, envB)) continue;
                const o = {
                  id: bf.id,
                  name: bf.name ? _tpl(bf.name, envB) : bf.id,
                  zone: bf.zone,
                  value: Number(_num(bf.value == null ? 0 : bf.value, envB)),
                  start: (bf.start == null) ? token.t : Number(_num(bf.start, envB)),
                  end: (bf.end != null) ? Number(_num(bf.end, envB))
                    : ((bf.start == null ? token.t : Number(_num(bf.start, envB))) + (bf.dur == null ? 0 : Number(_num(bf.dur, envB)))),
                  who: bf.who || st.cn, ledgerOnly: true,
                };
                if (bf.onlySkills) o.onlySkills = bf.onlySkills.slice();
                if (bf.elemType) o.elemType = bf.elemType;
                if (bf.type) o.type = bf.type;
                if (bf.target != null) {
                  o.target = String(_tpl(bf.target, envB));
                  if (o.target && o.target !== currentTargetKey()) continue;
                }
                token.nowActive.push(o);
                // appliedBuffIds 已经在 hitAdds 之前跑完了 → 手工补进去（否则 TL.record 会把它滤掉）
                if (token.appliedIds && token.appliedIds.indexOf(o.id) < 0) token.appliedIds.push(o.id);
              }
            }
            _steps(st, rule, envB, token.t, targetState, token.hooks);
          }
        }
        for (const m of st.mods) {
          if (!m.add) continue;
          if (!_modMatch(m, st, sd, resLayers, targetState, token.t)) continue;
          const e2 = _env(token.snap, targetState, token.t, { chain: st.chain }, st);
          for (const z in m.add) out[z] = (out[z] || 0) + Number(_num(m.add[z], e2));
        }
        return out;
      }
      // parallel/b：只读预览 beforeHit 的 ER 加算（不执行 take/gain/set/buff，避免破坏原时序）。
      // 供 Engine.Damage.hit 在遍历 buff 前计算本击 ER；真正的 hitAdds 仍在原位置执行一次。
      function hitErBonus(token, chr, sd, targetState, resLayers) {
        if (!token || !token.st || token.cn !== chrCN(chr)) return 0;
        const st = token.st;
        const env = _env(st.res, targetState, token.t, { chain: st.chain, spend: token.spend, resCol: resLayers || 0 }, st);
        let out = 0;
        for (let i = 0; i < (st.def.rules || []).length; i++) {
          const rule = st.def.rules[i];
          if (rule.on !== "hit" || rule.phase !== "beforeHit" || !rule.add || rule.add.er == null) continue;
          if (!_match(rule, st, sd) || (rule.if && !_num(rule.if, env))) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(st.res[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          if (rule.icd) {
            const icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
            const last = (st.last["bh" + i] == null) ? -1e9 : st.last["bh" + i];
            if ((token.t - last) < icd) continue;
          }
          out += Number(_num(rule.add.er, env)) || 0;
        }
        return out;
      }
      // 命中的「属性改写」：DATA_MODS 的 set.types / set.castTypes
      function modSets(token, chr, sd, targetState, resLayers) {
        if (!token || !token.st || token.cn !== chrCN(chr)) return null;
        const st = token.st;
        let out = null;
        for (const m of st.mods) {
          if (!m.set) continue;
          if (!_modMatch(m, st, sd, resLayers, targetState, token.t)) continue;
          out = out || {};
          if (m.set.types) out.types = m.set.types.slice();
          if (m.set.castTypes) out.castTypes = m.set.castTypes.slice();
        }
        return out;
      }
      function _modMatch(m, st, sd, resLayers, targetState, t) {
        if (m.chainMin && st.chain < m.chainMin) return false;
        const code = _codes(sd);
        const w = m.when || {};
        if (w.skill && String(w.skill) !== code) return false;
        if (w.skills && w.skills.indexOf(code) < 0) return false;
        /* ★ parallel/ls2（C673）：`when.mode` —— 本次命中落在**哪个【共鸣模态】**下（按声明者 + 模式时间线读）。
           为什么需要（`set.types` 的既有用户只有达妮娅的三条，全部与模态无关）：洛瑟菈原文两处
           「·处于共鸣模态·霜渐时，此次伤害为**普攻伤害**。·处于共鸣模态·声骸时，此次伤害为**声骸技能伤害**」
           （`1109.json` skill[2]【遗忘】、skill[3]【断舍离】）—— 伤害类型本身是**模态的函数**，
           而 `DATA_MODS` 原先只有技能/资源/目标层数的门，表达不了。
           判据同源（D156）：`_modeOf(st)` 就是规则侧 `mode` 变量的唯一出处（`modeOfChr` → 模式时间线游标），
           没有 `modeSwitch` 行的轴读到的仍是 `ECHO_CONFIG.mode`（与改动前逐字相同）。 */
        if (w.mode && String(w.mode) !== String(_modeOf(st))) return false;
        if (w.resLayers && !_cmp(resLayers || 0, w.resLayers)) return false;
        if (w.res) for (const rid in w.res) if (!_cmp(st.snap ? st.snap[rid] : st.res[rid], w.res[rid])) return false;
        if (w.target) {
          const tv = _targetView(targetState);
          for (const k in w.target) if (!_cmp(tv[k], w.target[k])) return false;
        }
        // w.expr：通用布尔表达式（资源窗口那种「t < res.xxx」比较式写不进 _cmp 的量词，用这个当闸门）
        if (w.expr) {
          const env = _env(st.snap ? st.snap : st.res, targetState, t || 0, { chain: st.chain }, st);
          if (!_num(w.expr, env)) return false;
        }
        return true;
      }
      // 事件命中后：target / take / append / emit / log / buff（单个角色的状态）
      //   onlyAnyChr: false = 只跑「本角色的普通规则」；true = 只跑 rule.anyChr 的跨角色规则（v374）
      // ★ v524（J-94-a）：把「本次事件真的附加了什么」带给 `_match`（`when.appliedReal` 读它）——
      //   逐事件、非枚举（不进指纹/诊断/`stateSnap`），每次调用都重写，不会跨事件残留。
      //   ★ v527（J-94-b）：抽成一处（`hit/after` 与 `hit/afterEffects` 共用）—— 两个档位的判据必须同源，
      //     否则同一份 `appliedReal` 在两个档会读出两种答案。
      function _stampAppliedNow(st, hooks) {
        if (!st) return;
        // ★ v541（J-108）：把**环境补层**真的落进目标状态的效应名并进来（`_evReal`，逐事件清零）。
        //   为什么必须并：`TL.applyEffects` 那份清单只含「技能声明」的附加，补层不经过它 ⇒ 不并的话
        //   爱弥斯自己的「附加【聚爆效应】后」声明（星与星之间的暴伤、长路启航之星 p5 的暴击）会漏。
        //   ★ 纯增量：`_evReal` 只由 `Mech.floor` 写（既有 40 个角色的 `target` 步一个都不写）⇒ 别的组合一字不改。
        const _base = (hooks && hooks.appliedNow) || null;
        const _val = (_evReal && _evReal.length) ? ((_base || []).concat(_evReal)) : _base;
        Object.defineProperty(st, "__appliedNow", {
          value: _val, enumerable: false, writable: true, configurable: true,
        });
        // ★ v588（112 号 §7.108 P0-2）：**纯 `TL.applyEffects` 那一份**（不含 `_evReal` 环境补层）——
        //   `when.attachedReal` 的「施放者本人」那一腿只能读它：`__appliedNow` 是并集，
        //   而环境补层/规则 `target` 步的归属者**不是**本次施放者（千咲的虚湮效应写在规则 `target` 里，
        //   by = 千咲），拿并集当「施放者也附加了」会把状态错发给出手的队友。
        Object.defineProperty(st, "__appliedNowAE", {
          value: _base, enumerable: false, writable: true, configurable: true,
        });
      }
      function _afterRules(st, sd, ev2, t, targetState, nowActive, hooks, onlyAnyChr) {
        if (st) {
          _stampAppliedNow(st, hooks);
          // ★ v525（J-95）：本次事件里**真的打出来的**响应种类（`dmg > 0` 才算）—— `when.harmKind` 读它。
          //   与 `whenDetail`（`Mech.harm`，看**转出了干涉**）不同：这里看的是**伤害**，而且只在 hit/after 档有效。
          Object.defineProperty(st, "__harmKinds", {
            value: (hooks && hooks.harmKinds) || null, enumerable: false, writable: true, configurable: true,
          });
        }
        const rules = st.def.rules || [];
        const appends = [];
        let mainLog = null;
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "hit" || _phaseOf(rule) !== "after") continue;
          if (!!rule.anyChr !== !!onlyAnyChr) continue;
          if (!_match(rule, st, sd, ev2)) continue;
          const env = _env(st.res, targetState, t, Object.assign({
            chain: st.chain, duet: (hooks && hooks.duet) || null,
            segs: _segsOf(sd), mode: _modeOf(st),
            // ★ parallel/ab（C664）：`after` 档此前**没有** `onfield` —— 规则里写 `onfieldIs(self)` 会恒假
            //   （静默失效：不报错、只是永远不触发；景燃 C6 / 弗洛洛余响 / 秧秧 C6 都在本档）。
            //   与 pre / preAny / effectNotice 用**同一份** `hooks.onfieldChr`（= `_hitOpts.onfieldChr`）。
            onfield: (hooks && hooks.onfieldChr) || "",
          }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks) }), st);
          if (rule.if && !_num(rule.if, env)) continue;
          if (rule.gate) {
            const g = rule.gate, v = Number(st.res[g.res]) || 0;
            if (g.min != null && !(v >= g.min)) continue;
            if (g.max != null && !(v <= g.max)) continue;
            if (g.eq != null && v !== g.eq) continue;
          }
          // ★ v524（J-94-a）：「每名角色仅可触发 1 次」—— `_afterRules` 补上这个原语（此前只有
          //   `effectNotice` 那一档有）。语义与那边一致：按**施放者**去重，账记在 `st.last`。
          //   用在「星与星之间」的暴伤层数上（原文「该效果每名角色仅可触发1次」）。
          if (rule.oncePerChr) {
            // `true` = 本条规则自己的命名空间（键带规则下标）；**字符串** = 自定义命名空间，
            //   供「同一条原文的两条触发臂共用一次去重」（v525：附加偏移臂 + 造成震谐伤害臂 = `"aimStar"`）。
            const _ns = (typeof rule.oncePerChr === "string") ? rule.oncePerChr : ("r" + i);
            const _ok = "oc" + _ns + ":" + chrCN(ev2 && ev2.chr);
            if (st.last[_ok]) continue;
            st.last[_ok] = 1;
          }
          // ★ v525（J-95）：`rule.stamp` —— **按事件提供的一串角色**逐个记账（「每名角色仅可触发1次」的
          //   多角色版本）。语义：把 `hooks[list]` 里**还没记过**的角色各记一次，记到 `st.last`；
          //   一个都没记到 ⇒ 本条规则不触发（`continue`）；记到的条数以 `stamped` 暴露给表达式（`set` 里能用）。
          //   用例：爱弥斯「星与星之间」的「造成震谐伤害时」那一臂 —— 一次处决可能有多名应答者各打一发。
          if (rule.stamp) {
            // ★ v541（J-108）：`stamp.eff` —— 来源是「按效应名分组的名单」时，先按效应名取那一组
            //   （`hooks.attachChrs = { "聚爆效应": ["爱弥斯", ...] }`；不写 `eff` = 老语义，名单本身就是数组）。
            const _rawS = (hooks && hooks[rule.stamp.list]) || null;
            const _src = (rule.stamp.eff != null && _rawS && !Array.isArray(_rawS))
              ? (_rawS[String(rule.stamp.eff)] || null) : _rawS;
            const _nsS = rule.stamp.ns || ("s" + i);
            let _n = 0;
            if (_src && _src.length) {
              for (const _c of _src) {
                if (_c == null || _c === "") continue;
                const _kk = "oc" + _nsS + ":" + chrCN(_c);
                if (st.last[_kk]) continue;
                st.last[_kk] = 1;
                _n++;
              }
            }
            if (_n < ((rule.stamp.min == null) ? 1 : rule.stamp.min)) continue;
            env.stamped = _n;
          }
          if (rule.icd) {
            // v374：icd 允许写表达式（千咲「4 链 1 秒 / 基础 2 秒」那种随链变化的间隔）
            const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
            const last = (st.last[i] == null) ? -1e9 : st.last[i];
            if ((t - last) < _icd) continue;
            st.last[i] = t;
          }
          // 主命中的账本字段（写在「本条事件的主命中」上；必须在 append 之前，索引才对）
          if (rule.mainLog) {
            const mf = {};
            for (const k in (rule.mainLog.fields || {})) mf[k] = _num(rule.mainLog.fields[k], env);
            mainLog = { key: rule.mainLog.key, value: mf };
          }
          const removed = _steps(st, rule, env, t, targetState, hooks);
          // 生效 buff（= 旧内联的 buffMap.set）；bf.from 拷贝静态 BUFFS 的定义
          _writeBuffs(rule, env, hooks, t, st);
          if (rule.append) {
            const buffs = (nowActive || []).slice();
            for (const e2 of (rule.emit || [])) {
              if (e2.if && !_num(e2.if, env)) continue;
              const b = { id: e2.id, zone: e2.zone, value: Number(_num(e2.value, env)) };
              if (e2.onlySkills) b.onlySkills = e2.onlySkills.slice();
              if (e2.name) b.name = _tpl(e2.name, env);
              buffs.push(b);
            }
            // 账本字段：优先 append.log（每击一条），其次规则级 log（清宵的巨阙灭迹那种，整条记一次）
            const _lg = rule.append.log || rule.log;
            let log = null;
            if (_lg) {
              const fields = {};
              for (const k in (_lg.fields || {})) fields[k] = _num(_lg.fields[k], env);
              log = { key: _lg.key, value: fields };
            }
            appends.push({
              skill: rule.append.skill,
              times: rule.append.times == null ? 1 : (Number(_num(rule.append.times, env)) || 1),
              mult: rule.append.mult == null ? null : Number(_num(rule.append.mult, env)),
              buffs: buffs, log: log,
              // log.idx：每段自己记一条（旧代码「光翼共奏」的 hits[].aim.idx）；否则整条只记一次
              logIdx: !!(_lg && _lg.idx),
              // ★ v391 B12b：`split:true` = 每段一条账本行（times 1），缺省 = 1 行 × times。
              //   用途：召唤物/多发协同（卡卡罗 2 个猎杀影、莫特斐 2/4 发加强音、秋水 2 颗子弹）——
              //   诊断面板与测试要能逐发取证（旧内联 `_mkE(...,n)` 就是一条一段）。
              split: !!rule.append.split,
              // ★ v391 B12b：两个通用选项（都不认角色名）
              //   by:"owner"  —— 这一击算**声明者**头上（跨角色协同/追击：用声明者的白值与乘区，
              //                  账本里 chr 也是声明者）。缺省 = 算在本次命中的角色头上。
              //                  用例：莫特斐 C1「队伍中登场角色施放共鸣技能时，莫特斐进行协同攻击」
              //   tag         —— 账本 hits[].chainHit.tag（诊断面板 🔍 与测试取证用）
              byOwner: rule.append.by === "owner",
              // ★ v399 迁移批 2-2：`isBase:true` —— append 的 `mult` 当**基础倍率**用，跟着触发技能的
              //   倍率乘区（multBoost）一起吃。等价于 `Engine.Damage.hit` 的 `opts.overrideIsBase`
              //   （v385 B8补丁批为相里要 C1 加的）。用例：相里要 C1「每段 = 万方法则的 8%」要随 C6 的 +76% 放大。
              isBase: !!rule.append.isBase,
              // ★ v594（112 号 J-116）：**段级协同** —— `append.coop:true` = 这几段是协同攻击（原文逐字）。
              //   与触发技能本身是不是协同无关（卡卡罗 C6：死告 `z21` 不是，猎杀影两段是）。
              //   两个消费者：`Engine.Damage.hit` 的 `opts.coop`（onlyCoop 生效面）与 `TL.record` 的账本 `coop`（【韶光】协同桶）。
              coop: !!rule.append.coop,
              key: st.key, cn: st.cn,
              tag: rule.append.tag ? _tpl(rule.append.tag, env) : null,
            });
          }
        }
        return (appends.length || mainLog) ? { appends: appends, mainLog: mainLog } : null;
      }
      // 事件命中后：本角色的普通规则
      //   hooks（可选）：{ buffMap, duet, next, teff } —— buff 写生效 buff 表（= 旧内联的 buffMap.set），
      //   forNext:true 由调用方给的 next（下一位登场角色）解析，与静态 BUFFS 的 forNext 同义
      function post(map, ev2, sd, t, targetState, nowActive, hooks) {
        const st = map.get(chrCN(ev2.chr));
        if (!st) return null;
        return _afterRules(st, sd, ev2, t, targetState, nowActive, hooks, false);
      }
      // v374 B4：跨角色规则（rule.anyChr:true）—— 对**任何角色**的命中都跑（含本角色自己）。
      //   千咲「拥有虚无绞痕的目标受到角色直接造成的伤害时附加虚湮效应」、
      //   嘉贝莉娜「附近队伍中所有角色施放声骸技能时回复余火」这类「队友事件驱动我的资源」用它。
      //   与 post 互补：任一规则只会被其中一边执行（靠 anyChr 开关二选一），不会双算。
      function postAny(map, ev2, sd, t, targetState, nowActive, hooks) {
        let out = null;
        for (const st of map.values()) {
          const r = _afterRules(st, sd, ev2, t, targetState, nowActive, hooks, true);
          if (!r) continue;
          out = out || { appends: [], mainLog: null };
          if (r.appends && r.appends.length) out.appends = out.appends.concat(r.appends);
          if (r.mainLog && !out.mainLog) out.mainLog = r.mainLog;
        }
        return out;
      }
      // 处决/震谐/集谐结算后
      //   v365 B3：补 if / gate 支持（与 pre/post 同语义）——爱弥斯「震谐轨迹过期归零」要用 if 判时间窗，
      //   不判的话这条规则会在每次响应时都无条件清零（B3 踩过：轨迹永远只剩 +10）
      function harm(map, t, targetState, details) {
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "harm") continue;
            if (rule.whenDetail && !(details || []).some(function (d) { return String((d && d.kind) || "").indexOf(rule.whenDetail) >= 0; })) continue;
            const env = _env(st.res, targetState, t, { chain: st.chain, mode: _modeOf(st) }, st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            _steps(st, rule, env, t, targetState, null);
          }
        }
      }
      // ============================================================
      //  ★ v412 迁移批 3d（26 号 §4.21 D78）：「引爆」原语 + 「效应结算之后」的规则档
      // ------------------------------------------------------------
      //  为什么需要这一档（其它五个档都写不出来）：
      //    · 「引爆」是**效应结算的产物**：`TL.applyEffects` 的 details 里带 `burst:true` 的那几行。
      //      `pre` 在结算之前跑、`post` 在命中算完之后跑，都读不到它；
      //    · 「本击生效、且要读**本击结算结果**的 buff」（达妮娅 C2 的简并虚质：引爆 → +1 层 → 本击就要吃）
      //      必须在 applyEffects 之后、命中计算之前落进 nowActive —— 这个位置只有本档有。
      //  语法（`on:"hit", phase:"afterEffects"`）：
      //    when          通用（skill/skills/stype/cast/effAny/applied[+appliedAuto]）
      //                  ＋ **when.burst:["聚爆效应"]** = 本次结算里引爆过它（「引爆」事件）
      //    burst         { effect, layers:"cap"|表达式, remove:bool, multAdd:表达式, notify:bool,
      //                    takeTrail:"<目标侧名称>"（v543：先整条移除目标轨迹，层数进 `multAdd` 的 `trailTaken`），
      //                    keepTrail:"表达式"（v556：这一次**只读层数、不移除** = 「不消耗轨迹」；
      //                                      `trailTaken` 照读当时层数、另记 `trailKept`）}
      //                  主动引爆：按 effect 的**当前层数**（封顶 cap）结算一次效应伤害
      //    write         { harmGauge:"max"|表达式 } 跨系统写（偏谐值槽；未知键记进 `window.__WRITE_MISS`）
      //                  ★ v413 迁移批 3e：新增 `{ concerto:N|表达式 }`（给施放者加协奏能量，**pre 档也能写**）
      //    buff / gain / take / set / clear / target / if / gate / icd / anyChr —— 与别的档同一套原语
      //  顺序（与本解释器其它档一致）：burst（没层数就整条不做）→ _steps → _writeBuffs → write
      // ============================================================
      // ★ v552（J-109）：**效应「可暴击」的期望倍率** —— `settleMod.crit` 的同一口径
      //   （`{rate, dmg}`；期望 = 1 + rate×(dmg−1)，与全局 `CRIT_MODE=expect` 同源；`CRIT_MODE=crit` ⇒ 直接取 dmg）。
      //   为什么需要它：v418 的 `settleMod.crit` 只喂 `TL.dotStep`（周期 DOT）与 `Mech.settle`（主动结算），
      //   而【聚爆效应】是 `kind:"burst"` —— **没有 DOT 跳伤**，它全部的伤害都来自「引爆」这三条路径
      //   （`_doBurst` / `burstPass` 超 5 层 / `burstOnKillPass` 击败即爆）⇒ 不在这三处乘，C6 的暴击条款接不上。
      //   第一个用户：爱弥斯 C6「敌人受到【聚爆效应】触发的伤害可暴击，暴击固定为80%，暴击伤害固定为275%」
      //   ⇒ 期望 1 + 0.80×(2.75−1) = **2.40**。
      //   ★ 口径与 `TL.dotStep` **逐字同源**（不要第二把尺子）：`mods[eff].crit` 在那里已经是**期望倍率数字**
      //     （`settleMods` 算好的 `max(crit, 1 + rate×(dmg−1))`），DOT 也是 `d *= _crit` —— 所以这里同样
      //     只取那个数字、不看 `CRIT_MODE`（登记：全暴击模式下本项仍是期望值，与 DOT 的既有行为一致）。
      function _critMulOf(mods, eff) {
        const m = mods && mods[eff];
        const v = m ? Number(m.crit) : 1;
        return (v > 1) ? v : 1;
      }
      // 主动引爆一次：返回 { dmg, detail } 或 null（没层数 = 什么都不做，连旗标都不置）
      //   口径与旧内联 C6（v364 B2）逐字同源：层数取 **effectMaxStacks（层数上限）**、
      //   加成 = effBoostOf(nowActive, effect) + multAdd、走 `effectHitDamage`（防御/抗性/减伤同一套）。
      function _doBurst(rule, env, t, targetState, nowActive, st, hooks) {
        const spec = rule.burst || {};
        const eff = String(_tpl(spec.effect == null ? "" : spec.effect, env));
        if (!eff || !targetState) return null;
        // ★ v543（J-109）`burst.takeTrail："<名称>"`：原文「**若目标拥有聚爆轨迹，则移除目标的聚爆轨迹**，
        //   并…引爆」——「拥有轨迹」是**前提**（没有就整条不做），移除发生在引爆**之前**、且是整条移走。
        //   取到的层数进 `trailTaken`，供 `multAdd` 算「按**实际移除**层数的伤害加成」。
        //   位置在 `cur > 0` 之前：原文顺序是「先移除轨迹、再引爆」，引爆那一步没层数只是不结算伤害。
        let taken = 0, kept = 0;
        if (spec.takeTrail) {
          const tKey = String(_tpl(spec.takeTrail, env));
          const tSt = targetState[tKey];
          if (!tSt || !(Number(tSt.stacks) > 0)) return null;
          taken = Number(tSt.stacks);
          // ★ v556（J-109 · 聚爆免耗·方案 A）：`keepTrail` = 这一次**只读层数、不移除**。
          //   原文（`1210.json` skill[3]）：「施放该技能后30秒内，**下一次光翼共奏不消耗震谐轨迹/聚爆轨迹**」；
          //   Wu 2026-12-03 裁定方案 A = **保留轨迹、照常引爆、倍率按当时轨迹层数**算
          //   ⇒ `trailTaken` 照读（喂 `multAdd`），只有「清零」这一步跳过（另记 `trailKept` 做取证）。
          //   ★ 与 v543 的 `takeTrail` 唯一差别就是 `stacks` 是否归零 —— 别的口径（前提「拥有轨迹」、
          //     引爆层数按上限、`remove` 只管【聚爆效应】层）一字不动。
          const _keep = (spec.keepTrail != null) && !!_num(spec.keepTrail, env);
          if (_keep) {
            kept = taken;
          } else {
            tSt.stacks = 0;
            tSt.until = t || 0;          // 与 `stateTick` 的超时清零同一形态：条目留着、层数归零
            tSt.takenAt = t || 0;        // 诊断：什么时候、被谁取走（不进任何数字）
            tSt.takenBy = String(st.cn || "");
          }
        }
        const cur = Number((targetState[eff] && targetState[eff].stacks) || 0);
        if (!(cur > 0)) return null;                       // 目标身上没有这个效应 → 不引爆
        const teff = (hooks && hooks.teff) || null;
        const cap = (typeof effectMaxStacks === "function")
          ? Number(effectMaxStacks(eff, teff ? !!teff.hasQX : false, teff ? teff.cap : null)) : cur;
        const capU = (isFinite(cap) && cap > 0) ? cap : cur;
        let layers;
        if (spec.layers == null || spec.layers === "cap") layers = capU;
        else layers = Number(_num(spec.layers, env)) || 0;
        // ★ 不按「当前层数」夹：原文 C6 是「根据【聚爆效应】**层数上限**引爆」——
        //   目标身上只有 4 层时，引爆的仍然是上限层数（10）那一下。照抄旧内联（它直接用了 cap）。
        layers = Math.max(1, Math.min(capU, layers || 0));
        const lv = (CHARS[st.key] && CHARS[st.key].lv) || 90;
        // ★ v543：`multAdd` 的求值环境带上 `trailTaken`（本次被移除的轨迹层数；没写 takeTrail 时恒 0）
        const envB = (taken && typeof _env === "function")
          ? _env(st.res, targetState, t || 0, Object.assign({}, env, { trailTaken: taken }), st) : env;
        const boost = ((typeof effBoostOf === "function") ? effBoostOf(nowActive, eff, st.key) : 0)
          + (Number(_num(spec.multAdd == null ? 0 : spec.multAdd, envB)) || 0);
        const _critMul = _critMulOf(hooks && hooks.mods, eff);   // ★ v552：效应可暴击（无声明 = 1）
        const dmg = ((typeof effectHitDamage === "function")
          ? Number(effectHitDamage(eff, layers, lv, null, null, boost, 0)) : 0) * _critMul;
        if (!(dmg > 0)) return null;
        // 移除层数：原文写「引爆后移除层数」的效应（本批第一个用户是**不移除**的 C6）→ `remove:true`
        if (spec.remove) {
          const left = Math.max(0, cur - layers);
          targetState[eff] = { stacks: left, until: (targetState[eff] && targetState[eff].until) || (t + 15) };
          // ★ parallel/ssrest（C690）：「引爆后**移除层数**」也是一次「消耗」（层数被拿走、换来了这一发引爆）——
          //   与「到期清零 / 满层自动清零」分开：那两句原文用「移除」，这一句原文写的是「引爆**并移除层数**」。
          const _taken = Math.max(0, cur - left);
          if (_taken > 0 && window.Mech && Mech.noteEffConsume) Mech.noteEffConsume(eff, _taken, st.cn, "burstRemove");
        }
        return {
          dmg: dmg,
          detail: {
            t: t || 0, name: eff, stacks: layers, ticks: 1, dmg: dmg, boost: boost,
            burst: true, burstBy: st.cn, forced: true, critMult: (_critMul > 1 ? _critMul : undefined),
            // ★ v543：本次取走的轨迹层数（0 = 没写 takeTrail 或没轨迹）——只做取证/诊断
            trailTaken: taken,
            // ★ v556：本次因「不消耗」而**留下来**的层数（等于 `trailTaken` 就是免耗那一发；0 = 真移除）
            trailKept: kept,
          },
        };
      }
      // 跨系统写（`rule.write`）—— v413 迁移批 3e：从「只能写在 afterEffects 里」扩成**三个档都能写**，
      //   并把「写哪个系统」做成一张小表（不认角色名）。
      //     harmGauge  偏谐值槽：值 = "max" | 数字/表达式。afterEffects 与五类轴级事件可写；
      //                事件档先把值记进事件账，由 `_fireEvent` 夹限后写回共享 hg（不造命中）。
      //     harmGaugeAdd 偏谐值槽累加：afterEffects 与五类轴级事件可写，同样夹 0..max。
      //     concerto   协奏能量：给**本次事件的施放者**加 N 点（`hooks.addEnergy(ev.chr, N)`）。
      //                pre / preAny / afterEffects / 五类轴级事件都可用；事件主体记在 hooks.evChr。
      //     targetClear 清空当前目标状态：afterEffects 与五类轴级事件可写；事件显式异目标 fail-closed。
      //                第一个用户 = 达妮娅 C3「施放共鸣解放·帷幕终景·幻灭之形时，额外回复30点协奏能量」
      //   未知键 → `window.__WRITE_MISS`（运行时护栏；schema-check S5 同款白名单，写错 = 硬错误）
      function _writeDo(rule, env, hooks, sink) {
        if (!rule.write) return;
        const _miss = function (what) {
          window.__WRITE_MISS = window.__WRITE_MISS || [];
          if (window.__WRITE_MISS.indexOf(what) < 0) window.__WRITE_MISS.push(what);
        };
        for (const wk in rule.write) {
          if (wk === "harmGauge") {
            const raw = rule.write[wk];
            // ★ v532（J-92）：`"max*<k>"` = 上限的 k 倍（达妮娅 基础回路 50% / C2 100% 都由它表达）
            const _mA = /^max\s*\*\s*([0-9.]+)$/.exec(String(raw == null ? "" : raw));
            const v = (raw === "max") ? (typeof HARM_GAUGE !== "undefined" ? HARM_GAUGE.max : 100)
              : _mA ? (typeof HARM_GAUGE !== "undefined" ? HARM_GAUGE.max : 100) * Number(_mA[1])
              : Number(_num(raw, env));
            if (!isFinite(v)) continue;
            if (sink && sink.harm) sink.harm.push(v);
            else _miss("write:harmGauge（本档没有偏谐值槽通路，只能写在 phase:\"afterEffects\"）");
          } else if (wk === "harmGaugeAdd") {
          // ★ v533（J-92b）：**累加**写（原文「积累偏谐值上限50%的【偏谐值】」= 加 50% 再夹上限）。
          //   与 `harmGauge`（覆盖）分开：其他调用者的覆盖语义一位不动。
          const rawA = rule.write[wk];
          const _mA2 = /^max\s*\*\s*([0-9.]+)$/.exec(String(rawA == null ? "" : rawA));
          const vA = (rawA === "max") ? (typeof HARM_GAUGE !== "undefined" ? HARM_GAUGE.max : 100)
            : _mA2 ? (typeof HARM_GAUGE !== "undefined" ? HARM_GAUGE.max : 100) * Number(_mA2[1])
            : Number(_num(rawA, env));
          if (!isFinite(vA)) continue;
          if (sink && sink.harmAdd) sink.harmAdd.push(vA);
          else _miss("write:harmGaugeAdd（本档没有偏谐值槽通路，只能写在 phase:\"afterEffects\"）");
        } else if (wk === "concerto") {
            const v = Number(_num(rule.write[wk], env)) || 0;
            if (!v) continue;
            const ec = (hooks && hooks.evChr) || null;
            if (ec && typeof hooks.addEnergy === "function") hooks.addEnergy(ec, v);
            else _miss("write:concerto（本档没拿到 energyState 通路：引擎要把 addEnergy + evChr 传进 hooks）");
          } else if (wk === "targetClear") {
            // ★ v418 迁移批 4-4（26 号 §4.28 D102）：跨系统写的第三个目标 —— **清空目标身上的某个状态层数**。
            //   来历：心 共鸣回路「队伍中的角色为目标添加【电磁爆发】后，每添加 1 层使心获得 1 层霆心域，
            //   **并消耗目标全部的【电磁爆发】层数**」—— 前半条是读结算返回值（`settle.*`），
            //   后半条就是「把目标的某个状态写回 0」，此前只能在引擎里直接调 `burstConsume()`。
            //   写法：`write:{ targetClear:"电磁爆发" }`（值是**目标状态名**，不是父效应名）。
            //   清掉的层数回流到表达式变量 `cleared`（日志字段要用）；只允许写在 afterEffects 档。
            const nm = String(_tpl(rule.write[wk], env) || "");
            const ts = (sink && sink.targetState) || null;
            if (!ts || !nm) {
              _miss("write:targetClear（本档没拿到目标状态通路，只能写在 phase:\"afterEffects\"）");
              continue;
            }
            const had = Number((ts[nm] && ts[nm].stacks) || 0);
            if (had > 0) {
              ts[nm] = { stacks: 0, until: (env && env.t) || 0 };
              env.cleared = had;
              // ★ parallel/ssrest（C690）：声明侧显式清空目标状态 = 「**消耗**」的一条真实来源
              //   （第一个用户 = 心「消耗目标全部的【电磁爆发】层数」，见上方注释）。
              if (window.Mech && Mech.noteEffConsume) {
                Mech.noteEffConsume(nm, had, String((env && env.selfCN) || (env && env.self) || ""), "targetClear");
              }
            }
          } else {
            _miss("write:" + wk);
          }
        }
      }
      // 「效应结算之后、命中计算之前」的规则档
      //   effDetails = `TL.applyEffects` 返回的 details（引爆事件从这里的 burst:true 行读）
      //   返回值：{ dmg, details, harm }（harm = 要写进偏谐值槽的值，由调用方写 `hg.v`）
      function afterEffects(map, ev2, sd, t, targetState, effDetails, nowActive, hooks) {
        let dmgSum = 0;
        const details = [];
        const harm = [];
        // ★ v533（J-92b）：「累加」写（`write.harmGaugeAdd`）单独一条漏斗 —— 覆盖写 `harm` 语义不动
        const harmAdd = [];
        // ★ v414 迁移批 3f（26 号 §4.24 D90）：`tick` 产出的「追加命中」清单（由引擎按序记账）——
        //   [{ chr, skill, times, tag, note }]，`times` = 本次补齐了几跳。
        const hits = [];
        // 本档的账本明细就是 `details`：`target.log` / `tick.effect.log` 往里推（= 旧内联的 effDetail.push）
        const hk = Object.assign({}, hooks || {}, { effLog: details });
        // ★ v418 迁移批 4-4（26 号 §4.28 D100）：**`TL.applyEffects` 返回值的只读视图** —— 只有本档有真值。
        //   以前声明侧只能通过 `when.burst`（有没有引爆）间接看一眼；现在「结算了几层 / 溢出多少 /
        //   结算总伤害多少」都能直接读，于是「读本次结算 → 写别的系统」这类机制可以完全搬到声明侧。
        const settleView = _mkSettleView(effDetails, (effDetails || []).reduce(function (s, d) {
          return s + (Number(d && d.dmg) || 0);
        }, 0));
        const bursts = (effDetails || []).filter(function (d) { return d && d.burst && d.name; })
          .map(function (d) { return String(d.name); });
        const cnEv = chrCN(ev2 && ev2.chr);
        for (const st of map.values()) {
          // ★ v527（J-94-b）：本档也把「本次事件真的附加了什么」交给 `_match` —— v524 的 `when.appliedReal`
          //   此前只在 `hit/after` 有真值（那一档在命中**之后**），而套装 p5 这类「附加当刻开窗、本击就吃」
          //   的条款必须在本档写 buff（命中之前）⇒ 两档共用同一个判据出处（`_stampAppliedNow`），不新造比法。
          _stampAppliedNow(st, hooks);
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "hit" || rule.phase !== "afterEffects") continue;
            if (!rule.anyChr && st.cn !== cnEv) continue;      // 缺省 = 只跑声明者自己的事件（与 effectNotice 同口径）
            if (!_match(rule, st, sd, ev2, bursts)) continue;
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, _env(st.res, targetState, t, { chain: st.chain }, st))) || 0);
              const last = (st.last["ae" + i] == null) ? -1e9 : st.last["ae" + i];
              if ((t - last) < _icd) continue;
              st.last["ae" + i] = t;
            }
            const env = _env(st.res, targetState, t, Object.assign({
              chain: st.chain, duet: (hooks && hooks.duet) || null,
              segs: _segsOf(sd), mode: _modeOf(st), resCol: (hooks && hooks.resCol) || 0,
              // ★ parallel/ab（C664）：`afterEffects` 档同样补 `onfield`（与其它档同一份判据）
              onfield: (hooks && hooks.onfieldChr) || "",
            }, _evInfo(sd, ev2), { hasBuff: _buffHas(hooks), settle: settleView }), st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            // ① 主动引爆（没层数就整条不做 —— 与旧内联「全在 if 里」等价，旗标不会白置）
            if (rule.burst) {
              const b = _doBurst(rule, env, t, targetState, nowActive, st, hooks);
              if (!b) continue;
              dmgSum += b.dmg;
              details.push(b.detail);
              // `notify:true` = 这次主动引爆也回流成「引爆事件」给别的角色响应（缺省关闭：
              //   旧内联的 C6 引爆**不**喂 C2 的简并虚质，等价迁移按旧口径，原文口径登记为待拍板 Q1）
              if (rule.burst.notify) bursts.push(String(b.detail.name));
            }
            // ② 资源/目标状态 → ③ 生效 buff → ④ 跨系统写 → ⑤ 账本明细
            // ★ v558（J-110 C6 联动）：`settleAfter:{ effect:"<效应名>" }` —— 「本条规则的 `target` 步真的把该效应
            //   加上去了、且**加之前已经在上限**、且 `effectSettle` 窗口在」⇒ 立刻按（加之前的）当前层数结算一次、
            //   不移除层数。口径与 `TL.applyEffects` 里那条**逐字同源**（同一组 `settleWindowOf` / `effectMaxStacks` /
            //   `effectHitDamage`，明细字段 `settle/settleBy/stacks` 也一样），唯一差别是服务对象：
            //   那边服务技能自带的 `applyEffect`，这边服务 `target` 步 —— C1【集意】的转移附加不经过
            //   `TL.applyEffects`，v375 那个窗口**结构性**看不见它（v540 §8 ② 的挂账）。
            //   ★ 为什么不会重复结算：判据读**本条规则自己的 `target` 步之前/之后**的层数 —— 同一招「自带风蚀」那一笔
            //   由 `applyEffects` 那条结算、转移那一笔由本条结算，各按自己那「一次附加」各算一次；C604 ⑥ 用
            //   「同一击里 settle 行数」和「自带那一笔已在上限时才多出第 2 行」两个成对臂守住次数。
            const _saSpec = rule.settleAfter || null;
            const _saName = _saSpec ? String(_tpl(_saSpec.effect == null ? "" : _saSpec.effect, env)) : "";
            const _saMark = (_saSpec && hk.__tgtAdds) ? hk.__tgtAdds.length : 0;
            _steps(st, rule, env, t, targetState, hk);
            if (_saSpec && _saName) {
              // 「本步真的加了这个效应」以 `__tgtAdds` 的逐笔记录为准（被上限夹住时前后层数相同，比不出来）
              const _saAdds = hk.__tgtAdds ? hk.__tgtAdds.slice(_saMark) : [];
              const _saHit2 = _saAdds.filter(function (a) { return a.name === _saName && a.add > 0; })[0] || null;
              const _saWin = _saHit2 ? settleWindowOf(nowActive, _saName) : null;
              const _saCap = _saWin
                ? effectMaxStacks(_saName, hooks && hooks.teff && hooks.teff.hasQX, hooks && hooks.teff && hooks.teff.cap) : 0;
              if (_saWin && _saCap && _saHit2.pre > 0 && _saHit2.pre >= _saCap) {
                const _saLv = (typeof CHARS !== "undefined" && CHARS[ev2.chr] && CHARS[ev2.chr].lv) || 90;
                const _saBo = effBoostOf(nowActive, _saName, ev2 && ev2.chr);
                const _saD = effectHitDamage(_saName, _saHit2.pre, _saLv, null, null, _saBo, 0);
                dmgSum += _saD;
                details.push({ t: t || 0, name: _saName, stacks: _saHit2.pre, ticks: 1, dmg: _saD, boost: _saBo,
                  settle: true, settleBy: _saWin.id });
              }
            }
            _writeBuffs(rule, env, hk, t, st);
            _writeDo(rule, env, hk, { harm: harm, harmAdd: (typeof harmAdd !== "undefined" ? harmAdd : null), targetState: targetState });
            // ★ v418 迁移批 4-4（26 号 §4.28 D103）：`logEff` —— 往 `effDetail` 写一条**效应侧的账本明细**。
            //   来历：心的「电磁爆发 → 霆心域」旧内联直接 `effDetail.push({name:"电磁爆发→霆心域",
            //   txyGain, txy, eaten, …})`；这类「不是伤害、只是资源进出的留痕」此前声明侧写不出来。
            //   写法：`logEff:{ name:"电磁爆发→霆心域", fields:{ txyGain:"gained.txy", txy:"res.txy", eaten:"cleared" }, ticks:0 }`
            //   位置固定在 `_steps` / `_writeDo` 之后（所以能读到 `gained.*` 与 `cleared`）。
            if (rule.logEff) {
              const lg = rule.logEff;
              const _nm = String(_tpl(lg.name == null ? "" : lg.name, env));
              const _f = {};
              for (const fk in (lg.fields || {})) _f[fk] = _num(lg.fields[fk], env);
              const _d = Object.assign({
                t: t || 0, name: _nm, stacks: Number(_num(lg.stacks == null ? 0 : lg.stacks, env)) || 0,
                ticks: Number(_num(lg.ticks == null ? 0 : lg.ticks, env)) || 0, dmg: 0,
              }, _f, { effLogBy: st.cn });
              if (lg.tag) _d[String(lg.tag)] = true;
              details.push(_d);
            }
            // ⑤ ★ v414 迁移批 3f（26 号 §4.24 D90）：`tick` —— 窗口内「每 N 秒触发一次」的时间驱动规则
            //    与 `repeat` 的分界（**报告里必须写清，别再混用**）：
            //      · `repeat`（技能级字段）= 按**施放时刻**固定排程（第 k 跳 = t + start + interval×k），
            //        不依赖任何别的事件 → 蚀域 / 白芷频隙回响；
            //      · `tick`（规则级字段）= 没有独立时钟，靠**别的事件**把欠账补齐：
            //        每来一个事件，就把「距上次补齐 ≥ every 秒」的整跳补出来（一次补 N 跳），
            //        窗口起止由声明自己写进资源（`untilRes`），本原语只负责补欠账 + 写回 `lastRes`。
            //        第一个用户 = 卜灵【五雷荡煞阵】「生成后每 2 秒造成一次伤害并 +2 层【电磁效应】，持续 24 秒」
            //        （旧内联是「按事件时刻补齐欠账」，时刻近似、段数精确 —— 换不成绩 `repeat` 的固定排程）。
            if (rule.tick) {
              const _tk = rule.tick;
              const _tB = t || 0;
              const _every = Number(_num(_tk.every, env)) || 0;
              const _last = Number(st.res[_tk.lastRes]) || 0;
              const _until = Number(st.res[_tk.untilRes]) || 0;
              const _skipAuto = (_tk.skipAuto === undefined) ? true : !!_tk.skipAuto;
              // ★ 与旧内联**逐字同源**：不给任何 epsilon（浮点边界上「刚好差一个跳」的取整必须一致，
              //   否则 2.8−0.8 = 1.9999999999999998 这种值会被四舍五入成「补 1 跳」= 多打一下，见 86 号 §6-坑①）。
              if (_every > 0 && _until > 0 && _tB <= _until && (_tB - _last) >= _every
                && !(_skipAuto && env.auto)) {
                const _n = Math.floor((_tB - _last) / _every);
                if (_tk.effect && _tk.effect.name) {
                  const _per = Number(_num(_tk.effect.per, env)) || 0;
                  const _from = String(_tpl((_tk.effect.log && _tk.effect.log.from) || "", env));
                  _applyTargetStep({
                    name: String(_tk.effect.name), add: _per * _n, effect: true,
                    log: { from: _from + (_n > 1 ? "×" + _n : ""), burstFrom: _from },
                  }, st, _tB, targetState, hk, env);
                }
                st.res[_tk.lastRes] = _tB - ((_tB - _last) % _every);
                if (_tk.hit && _tk.hit.skill) {
                  hits.push({
                    chr: st.key, skill: String(_tk.hit.skill), times: _n,
                    tag: _tk.hit.tag ? String(_tk.hit.tag) : "", note: _tk.hit.note ? String(_tk.hit.note) : "",
                  });
                }
              }
            }
          }
        }
        // `buff[].thisHit`：本档写的 buff 要作用于**本击**（nowActive 在本档之前就快照好了）
        //   ★ 同一时刻可能有**两个事件**（如 t=16 两个蚀域 r11）：窗口 `[t,t]` 的 buff 在两次事件里
        //   都命中 nowActive，而本档会按当前资源**重写**它（简并虚质从 1 层变 2 层）——
        //   所以这里必须**替换**同 id 的旧实例（用 buffMap 里的最新值），不能因为「已经有同 id 了」就跳过。
        //   （旧内联是 `nowActive.push` 直推、buffMap 里没有这条，所以不存在这个问题。）
        if (hooks && hooks.thisHit && hooks.buffMap && nowActive) {
          for (const id of hooks.thisHit) {
            const b = hooks.buffMap.get(id);
            if (!b) continue;
            if (b.start > t || b.end < t) continue;
            let _at = -1;
            for (let _k = 0; _k < nowActive.length; _k++) if (nowActive[_k].id === id) { _at = _k; break; }
            if (_at >= 0) nowActive[_at] = b; else nowActive.push(b);
          }
        }
        return { dmg: dmgSum, details: details, harm: harm, harmAdd: harmAdd, hits: hits };
      }
      // 声明 ↔ 静态 BUFFS 一致性（链条目全落在静态数据上的角色用它当契约；C179 / schema-check 都读它）
      function audit() {
        const bad = [];
        const S = window.DATA_STATES || {};
        const B = window.DATA_BUFFS || [];
        for (const cn in S) {
          if (cn.charAt(0) === "_") continue;
          for (const ref of (S[cn].chainRefs || [])) {
            const b = B.filter(function (x) { return x.id === ref.buff; })[0];
            if (!b) { bad.push(cn + " C" + ref.chain + " → 缺条目 " + ref.buff); continue; }
            // v378 B6：chr 比较走 chrSame（BUFFS 里赞妮/菲比 等 10 个角色用拼音键 zan/fei，声明用中文名）
            if (!chrSame(b.chr, cn)) bad.push(ref.buff + " chr=" + b.chr + "（应 " + cn + "）");
            if (Number(b.chain) !== Number(ref.chain)) bad.push(ref.buff + " chain=" + b.chain + "（应 " + ref.chain + "）");
            if (ref.zone && b.zone !== ref.zone) bad.push(ref.buff + " zone=" + b.zone + "（应 " + ref.zone + "）");
            if (ref.value != null && Math.abs(Number(b.value) - Number(ref.value)) > 1e-12) bad.push(ref.buff + " value=" + b.value + "（应 " + ref.value + "）");
            if (!!b.needFlag !== !!ref.needFlag) bad.push(ref.buff + " needFlag=" + !!b.needFlag + "（应 " + !!ref.needFlag + "）");
          }
        }
        return bad;
      }
      // ★ v378 B6：声明式「附加效应」—— 旧内联里有些角色在 `TL.applyEffects` 里往目标身上加效应
      //   （菲比：共鸣技能集中压制 z11 / 共鸣技能 e11 各叠 1 层【光噪效应】，告解态的 z21 叠 5 层）。
      //   写法：`{ on:"effects", when:{skill:"z11"}, say:{effect:"光噪效应", stacks:1} }`
      //   返回值 [(效应名, 层数), ...]，由 TL.applyEffects 拼进它自己的 list（顺序与旧 list.push 一致 → 附加顺序不变）。
      function effects(map, ev2, sd, t) {
        const out = [];
        const st = map.get(chrCN(ev2.chr));
        if (!st) return out;
        const rules = st.def.rules || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.on !== "effects") continue;
          if (!_match(rule, st, sd, ev2)) continue;
          const env = _env(st.res, null, t, { chain: st.chain, code: _codes(sd, ev2) }, st);
          if (rule.if && !_num(rule.if, env)) continue;
          if (!rule.say) continue;
          out.push([String(_tpl(rule.say.effect, env)), Number(_num(rule.say.stacks == null ? 1 : rule.say.stacks, env)) || 0]);
        }
        return out;
      }
      // ★ v403（机制欠账批）：声明式「跨角色追加附加」—— 队伍里**别人**附加某效应时，我这边要跟着追加几层。
      //   第一个用户：洛瑟菈【胶卷】（1109.json 共鸣回路）——
      //     「队伍中除洛瑟菈以外的登场角色为目标附加【霜渐效应】时，洛瑟菈将消耗 1 层【胶卷】，
      //       为周围的目标附加 2 次【霜渐效应】，每 0.5 秒可触发 1 次。」
      //   写法：`{ on:"effects", anyChr:true, when:{effect:"霜渐效应"}, iec:0.5, take:{ juan:1 },
      //            say:{effect:"霜渐效应", stacks:2} }`
      //   返回 [(效应名, 层数), ...]；由 TL.applyEffects 直接 append 进它自己的附加表（会被同一条
      //   上限/结算/替换通路处理 → 绯雪在队时这 2 次也会变成霜冻并各自结算）。
      //   `iec`（间隔，秒）= 「每 N 秒可触发 1 次」；ICD 按声明者自己的时钟记（st.last）。
      function effectsAny(map, ev2, appliedNames, t) {
        const out = [];
        const caster = chrCN(ev2.chr);
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "effects" || !rule.anyChr) continue;
            if (rule.when && rule.when.effect) {
              const want = Array.isArray(rule.when.effect) ? rule.when.effect : [rule.when.effect];
              if (!want.some(function (x) { return appliedNames.indexOf(x) >= 0; })) continue;
            }
            // 「除自己以外」：原文点名「除洛瑟菈以外」→ 声明里写 `excludeSelf:true`（通用语义）
            if (rule.excludeSelf && st.cn === caster) continue;
            const env = _env(st.res, null, t, { chain: st.chain, effName: appliedNames[0] || "" }, st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.iec) {
              const _icd = Number(_num(rule.iec, env)) || 0;
              const last = (st.last["ie" + i] == null) ? -1e9 : st.last["ie" + i];
              if ((t - last) < _icd) continue;
              st.last["ie" + i] = t;
            }
            if (rule.take) _steps(st, rule, env, t, null, null);
            if (rule.say) {
              // 「附加 N 次」要当成 N 次**各自独立**的附加事件（例：洛瑟菈【胶卷】「为周围的目标附加2次
              //   【霜渐效应】」→ 绯雪在队时每次附加都各结算一次霜冻伤害），所以按 times 展开成多条。
              const _nm = String(_tpl(rule.say.effect, env));
              const _stk = Number(_num(rule.say.stacks == null ? 1 : rule.say.stacks, env)) || 0;
              const _times = Math.max(1, Math.min(20, Number(_num(rule.say.times == null ? 1 : rule.say.times, env)) || 1));
              for (let _k2 = 0; _k2 < _times; _k2++) out.push([_nm, _stk]);
            }
          }
        }
        return out;
      }
      // ★ v403：声明式「某效应被附加之后」—— 谁声明了 `on:"effectNotice"` 规则，就在
      //   「任何角色把该效应附加到目标之后」跑一次（跨角色、不认角色名）。两类用途：
      //     ① 资源账：gain / take / set / target（`_steps` 同一套原语）
      //        例：绯雪固有【细雪】——「队伍中的角色附加【霜渐效应】或【虚湮效应】时，绯雪获得 1 层【雪锈】…
      //            每名角色仅可通过上述方式使绯雪获得 1 层」→ `oncePerChr:true`
      //     ② 追加伤害：`dmgMult:{ effect:"霜冻效应", f:"1.02 + (chain>=3 ? 4.88 : 0)" }`
      //        —— 按**异常倍率**直接结算一段（共用 `3674 × f × 防御 × 抗性 × (1+提升) × (1−减伤)`）
      //   返回 { dmg, details }（本轮追加的伤害合计，仅供 applyEffects 汇总）。
      function effectNotice(map, ev2, names, stacks, targetState, nowActive, lv, t, hooks) {
        let dmgSum = 0;
        const details = [];
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "effectNotice") continue;
            if (rule.when && rule.when.effect) {
              const want = Array.isArray(rule.when.effect) ? rule.when.effect : [rule.when.effect];
              if (!want.some(function (x) { return names.indexOf(x) >= 0; })) continue;
            }
            if (!rule.anyChr && st.cn !== chrCN(ev2.chr)) continue;      // 缺省 = 只有自己附加才算
            if (rule.onlyCaster && st.cn !== chrCN(ev2.chr)) continue;
            // 「每名角色仅可触发 1 次」：按**施放者**去重（存进 st.last，与 icd 同一套账）
            if (rule.oncePerChr) {
              const key = "oc" + i + ":" + chrCN(ev2.chr);
              if (st.last[key]) continue;
            }
            const env = _env(st.res, targetState, t || 0, {
              chain: st.chain, effName: names[0] || "", effStacks: stacks,
              // ★ v433 未建模批 4（103 号 A44）：`effectNotice` 也补两个通用量 ——
              //   `evChr` = 本次**附加效应的人**（`forChr:["{evChr}"]` 的「给触发者」写法要用；v405 给
              //   pre/post 加了这个变量，这一档当时漏了）；`hasBuff` = 读生效 buff 表（条件里判「我手上还有标记吗」）。
              //   纯增量：既有 effectNotice 规则（绯雪【细雪】/穗穗山河水境）都没用这两个变量。
              evChr: String((ev2 && ev2.chr) || ""), hasBuff: _buffHas(hooks),
              // ★ v596（J-126）：本拍在场者 → 规则侧 `onfield` / `onfieldIs(x)`（与 presence 同一判据）
              onfield: (hooks && hooks.onfieldChr) || "",
              // ★ v500（112 号 J-64）：本行强制不触发的 id 也要透传到这一档（同一份名单，同一个判据）
              offIds: (ev2 && ev2._offBuffIds && ev2._offBuffIds.length) ? ev2._offBuffIds.slice() : [],
            }, st);
            if (rule.chainMin && st.chain < rule.chainMin) continue;
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.oncePerChr) st.last["oc" + i + ":" + chrCN(ev2.chr)] = 1;
            // ★ v403：buff 声明在这里也要写进生效 buff 表（否则「附加后给上限 +3」这类声明只算是摆设）
            _writeBuffs(rule, env, hooks, t || 0, st);
            _steps(st, rule, env, t || 0, targetState, hooks || null);
            // 追加伤害（资源先结算，再读结算后的值算倍率 —— 与「同一刻先涨层再结算」一致）
            if (rule.dmgMult) {
              const env2 = _env(st.res, targetState, t || 0, { chain: st.chain, effName: names[0] || "", effStacks: stacks }, st);
              const _eff = rule.dmgMult.effect || names[0];
              const _f = Number(_num(rule.dmgMult.f, env2)) || 0;
              const _bo = (typeof effBoostOf === "function" && nowActive) ? effBoostOf(nowActive, _eff) : 0;
              const _fin = (typeof effFinalOf === "function" && nowActive) ? (1 + effFinalOf(nowActive, _eff)) : 1;
              const _d = (typeof effectMultDamage === "function") ? effectMultDamage(_eff, _f, lv || 90, _bo, 0) * _fin : 0;
              if (_d > 0) {
                dmgSum += _d;
                details.push({
                  t: t || 0, name: _eff, stacks: 0, ticks: 1, dmg: _d, boost: _bo, finalMult: _fin,
                  multPct: _f, applyDmg: true, noticeBy: st.cn,
                });
              }
            }
          }
        }
        return { dmg: dmgSum, details: details };
      }
      // ============================================================
      //  ★ parallel/ssrest（C690）：两个**新事件源** —— 「造成异常效应伤害后」与「消耗效应层数后」
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1110.json` 共鸣解放【康衢之谣】· 山河水境内三段，逐字）：
      //    ① 「为目标附加【光噪效应】、【聚爆效应】、【霜渐效应】、【风蚀效应】，**或造成对应异常效应伤害后**，
      //        使目标对应的【异常效应】层数上限增加3层，持续15秒，该效果无法叠加。」
      //    ② 「为目标附加【电磁效应】，**或造成对应异常效应伤害后**，使目标【电磁效应】和【电磁爆发】的层数
      //        上限增加3层，持续15秒…」
      //    ③ 「**消耗**目标【虚湮效应】层数后，使自身造成的湮灭伤害无视目标6%防御，且无视目标12%湮灭抗性，
      //        持续30秒…」
      //  原文（同文件 延奏【渌水盈盈】≥600 芳菲信那一段 ·【烟岚】）：
      //    「持有【烟岚】的角色**消耗目标【异常效应】或【电磁爆发】层数后**，攻击提升：穗穗自身共鸣效率
      //      大于200%时，每超过0.12%的共鸣效率计算为0.1%的攻击提升，上限50%，持续6秒…」
      //  为什么必须新开两档（别的档结构性写不出来）：
      //    · `effectNotice` 是「**附加**之后」：DOT 的每一跳 / 附加即结算的那一段 / 引爆 / 主动结算 /
      //      `dmgMult` 追加段**都不经过附加账** ⇒ 拿附加冒充「造成效应伤害」= 猜（98 号 §9.10 原话）。
      //    · 消耗发生在**效应系统内部**（转化 / 引爆移除 / 爆发耗尽 / 声明式清空），`hit/pre|after` 读不到。
      //  两本账的判据（都只认**真实**，判据写在这里、别处不许再分叉）：
      //    · 伤害：`pushEff()` 的明细里 `dmg > 0` 且 `name` 是异常效应（`DATA_EFFECT_MECH` 的键或 `霜冻效应`）。
      //      普通直伤走 `TL.record`、**根本不进 pushEff** ⇒ 结构性不可能被误算（C690 的负向组守着）。
      //      零伤明细（`电磁爆发` 溢出、`霆心域` logEff）也排除（`dmg > 0`）。
      //      「霜冻效应」按原文「【霜冻效应】伤害可同时视为【霜渐效应】伤害」**再记一笔霜渐**（与
      //      `effectMaxStacks` / `effBoostOf` 两处既有同源口径一致；反向不成立）。
      //    · 消耗：引擎里**显式把层数拿走**的四条路 ——
      //      `convertEffectNow`（赞妮「立刻结算全部层数并转化为相同层数的【烈阳余烬】」）／
      //      `burstConsume`（【电磁爆发】「触发后移除」、心「消耗目标全部的电磁爆发层数」）／
      //      `_doBurst` 的 `remove` 与 `burstPass` 的 `clear`（「引爆后移除层数」）／
      //      `write.targetClear`（声明侧显式清空）。
      //      **不认**：到期清零（`stateTick`）、满层自动清零（`clearsOnMax` 冰冻 / `stackAdd` 的 full）——
      //      那两句官方用的是「移除层数」，不是「消耗」（判据边界，见 `_work\parallel-lane-ssrest.md` §4）。
      //  时序：收集器在 `runSimulation` 的事件开头清空（与 `Mech.attachClear` 同处），
      //    派发点只有**一个** = `Mech.afterEffects` 之后、主伤害之前（本事件的全部效应结算都已落账，
      //    而命中还没算 ⇒ 「消耗后攻击提升」对本拍命中生效，与原文「…后」一致）。
      // ============================================================
      let _EV_EFF = { dmg: [], consume: [] };   // 本事件的两本账（`effEventClear` 每事件清空）
      // ★ parallel/dotowner（C694）：**「归属不明」登记簿**（只读旁路账，不碰任何数字、不进账本/指纹）。
      //   触发面 = `Mech.effectDamage` 收到 `src:"dotStep"` 而 `own` 空（多来源 / 没账本 / 账本与层数对不上）
      //   ⇒ 保守**不触发**并在这里留一条证据（`effect` / `dmg` / `why` / `t`）；每场模拟开头清零。
      let _EFF_OWN_MISS = [];
      function _effOwnMiss(effect, dmg, why, t) {
        _EFF_OWN_MISS.push({ effect: String(effect || ""), dmg: Number(dmg) || 0, why: String(why || ""), t: Number(t) || 0 });
        if (_EFF_OWN_MISS.length > 200) _EFF_OWN_MISS.shift();
      }
      function _noteEffDamage(effect, dmg, by, src, own, ownWhy) {
        const nm = String(effect || "");
        const d = Number(dmg) || 0;
        const sc = String(src || "");
        const ow = String(own || "");
        if (!nm || !(d > 0)) return;
        for (let i = 0; i < _EV_EFF.dmg.length; i++) {
          const rec = _EV_EFF.dmg[i];
          // ★ parallel/ssc2（C692）：归并键加 **src** —— 同一事件里「DOT 跳伤」与「附加即结算 / 引爆」
          //   可能同效应名各来一笔，两者的**归属性质不同**（前者无归属账、后者有）⇒ 不能并成一条
          //   （并了就只剩先到那笔的 src，`effSrc` 判据会随调用顺序变）。其余字段一字未改。
          if (rec.effect !== nm || rec.src !== sc) continue;
          rec.dmg += d;
          if (by && rec.by !== String(by)) rec.by = rec.by ? (rec.by + "/" + String(by)) : String(by);
          // ★ parallel/dotowner（C694）：同一 (效应, 来源) 的两笔**归属不同** ⇒ 合并后不可归属（不猜）
          if (String(rec.own || "") !== ow) { rec.own = ""; rec.ownWhy = "merge"; }
          else if (!ow && ownWhy) rec.ownWhy = String(ownWhy);
          return;
        }
        _EV_EFF.dmg.push({
          effect: nm, dmg: d, by: String(by || ""), src: sc,
          own: ow, ownWhy: ow ? "" : String(ownWhy || ""),
        });
      }
      function _noteEffConsume(effect, stacks, by, src) {
        const nm = String(effect || "");
        const n = Number(stacks) || 0;
        if (!nm || !(n > 0)) return;
        _EV_EFF.consume.push({ effect: nm, stacks: n, by: String(by || ""), src: String(src || "") });
      }
      // 判据：这个 `name` 是不是「异常效应」（`DATA_EFFECT_MECH` 的键 ∪ `霜冻效应`）
      function _isAnomEffect(name) {
        const nm = String(name || "");
        if (!nm) return false;
        if (nm === "霜冻效应") return true;
        return Object.prototype.hasOwnProperty.call(EFFECT_MECH || {}, nm);
      }
      // 「造成对应异常效应伤害后」派发器（逐条 rec 各跑一遍；`effName` = 这一路的效应名）
      function effectDamage(map, ev2, list, t, targetState, nowActive, hooks) {
        const out = { dmg: 0, details: [] };
        if (!map || !map.size || !list || !list.length) return out;
        for (let ri = 0; ri < list.length; ri++) {
          const rec = list[ri] || {};
          const eff = String(rec.effect || "");
          if (!eff) continue;
          // ★ parallel/dotowner（C694）：**归属不明 ⇒ 保守不触发并登记**（判据唯一出处就在这一处）。
          //   `src:"dotStep"` 是周期 DOT 跳伤；`own` 空 = 多来源叠层 / 没有账本 / 账本与层数对不上。
          //   登记进 `_EFF_OWN_MISS`（只读旁路账）：本跳照常进 `effTotal` / `effDetail`（**数字一位不动**），
          //   只是「造成对应异常效应伤害后 → 收益给触发者」这类规则拿不到归属人（`effOwner` 为空）。
          if (String(rec.src || "") === "dotStep" && !String(rec.own || "")) {
            _effOwnMiss(eff, rec.dmg, String(rec.ownWhy || "none"), t || 0);
          }
          for (const st of map.values()) {
            const rules = st.def.rules || [];
            for (let i = 0; i < rules.length; i++) {
              const rule = rules[i];
              if (rule.on !== "effectDamage") continue;
              if (rule.when && rule.when.effect) {
                const want = Array.isArray(rule.when.effect) ? rule.when.effect : [rule.when.effect];
                if (!want.some(function (x) { return String(x) === eff; })) continue;
              }
              if (!rule.anyChr && st.cn !== chrCN(ev2 && ev2.chr)) continue;
              if (rule.chainMin && st.chain < rule.chainMin) continue;
              const env = _env(st.res, targetState, t || 0, {
                chain: st.chain, effName: eff, effDmg: rec.dmg, effStacks: 0, effSrc: String(rec.src || ""),
                // ★ parallel/dotowner（C694）：**这一笔效应伤害的归属人**（消费者读 `effOwner`）——
                //   ① DOT 跳伤（`src:"dotStep"`）⇒ 只认逐角色归属账（`rec.own`）；空 = 归属不明（不猜）
                //   ② 其余来源（附加即结算 / 主动结算 / 引爆 / 震谐响应）⇒ 结构性归属 = 本事件施放者（既有口径）
                effOwner: String(rec.own || "") || (String(rec.src || "") !== "dotStep" ? String((ev2 && ev2.chr) || "") : ""),
                evChr: String((ev2 && ev2.chr) || ""), hasBuff: _buffHas(hooks),
                onfield: (hooks && hooks.onfieldChr) || "",
                offIds: (ev2 && ev2._offBuffIds && ev2._offBuffIds.length) ? ev2._offBuffIds.slice() : [],
              }, st);
              if (rule.if && !_num(rule.if, env)) continue;
              if (rule.gate) {
                const g = rule.gate, v = Number(st.res[g.res]) || 0;
                if (g.min != null && !(v >= g.min)) continue;
                if (g.max != null && !(v <= g.max)) continue;
                if (g.eq != null && v !== g.eq) continue;
              }
              if (rule.icd) {
                const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
                const last = (st.last["ed" + i] == null) ? -1e9 : st.last["ed" + i];
                if (((t || 0) - last) < _icd) continue;
                st.last["ed" + i] = (t || 0);
              }
              _writeBuffs(rule, env, hooks, t || 0, st);
              _steps(st, rule, env, t || 0, targetState, hooks || null);
            }
          }
        }
        return out;
      }
      // 「消耗效应层数后」派发器（逐条消耗记录各跑一遍；`consumeBy` = 谁消耗的）
      function effectConsume(map, ev2, list, t, targetState, nowActive, hooks) {
        const out = { dmg: 0, details: [] };
        if (!map || !map.size || !list || !list.length) return out;
        for (let ri = 0; ri < list.length; ri++) {
          const rec = list[ri] || {};
          const eff = String(rec.effect || "");
          if (!eff) continue;
          const by = String(rec.by || "");
          for (const st of map.values()) {
            const rules = st.def.rules || [];
            for (let i = 0; i < rules.length; i++) {
              const rule = rules[i];
              if (rule.on !== "effectConsume") continue;
              if (rule.when && rule.when.effect) {
                const want = Array.isArray(rule.when.effect) ? rule.when.effect : [rule.when.effect];
                if (!want.some(function (x) { return String(x) === eff; })) continue;
              }
              if (!rule.anyChr && st.cn !== chrCN(ev2 && ev2.chr)) continue;
              if (rule.chainMin && st.chain < rule.chainMin) continue;
              const env = _env(st.res, targetState, t || 0, {
                chain: st.chain, consumeEffect: eff, consumeStacks: rec.stacks || 0, consumeBy: by,
                evChr: String((ev2 && ev2.chr) || ""), hasBuff: _buffHas(hooks),
                onfield: (hooks && hooks.onfieldChr) || "",
                offIds: (ev2 && ev2._offBuffIds && ev2._offBuffIds.length) ? ev2._offBuffIds.slice() : [],
              }, st);
              if (rule.if && !_num(rule.if, env)) continue;
              if (rule.gate) {
                const g = rule.gate, v = Number(st.res[g.res]) || 0;
                if (g.min != null && !(v >= g.min)) continue;
                if (g.max != null && !(v <= g.max)) continue;
                if (g.eq != null && v !== g.eq) continue;
              }
              if (rule.icd) {
                const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
                const last = (st.last["ec" + i] == null) ? -1e9 : st.last["ec" + i];
                if (((t || 0) - last) < _icd) continue;
                st.last["ec" + i] = (t || 0);
              }
              _writeBuffs(rule, env, hooks, t || 0, st);
              _steps(st, rule, env, t || 0, targetState, hooks || null);
            }
          }
        }
        return out;
      }
      // ============================================================
      //  ★ v422 批 5-1（26 号 §4.31 D117）：**`on:"enter"` 进战作用点** —— 「进入战斗状态时…」的通用入口
      // ------------------------------------------------------------
      //  第一个用户：心 C1·电磁「心进入战斗状态时，若霆心域层数不足 50 层，则增加至 50 层，每 12 秒可触发一次」。
      //  为什么必须新开一档：
      //    `pre` / `preAny` 都挂在「某一次命中」上（进战不是命中）；`manual` 只跑轴行手填；
      //    `res.*.init` 只给「开场一次」的值、没有任何 ICD 记账（旧实现就是 `res.txy.init`，等于把 ICD 丢掉了）。
      //  进战时刻从哪来：`runSimulation(axis, seed)` 的 `seed.combatAt`（秒数表，缺省 = 只有 0）。
      //    · 单轴 = 一场连续战斗 → 只有 t=0 一次（既有轴一位数字不动）；
      //    · 测试/探针/将来「多波次」输入 → 可以声明更多进战时刻，`rule.icd` 这时才真的看得见
      //      「12 秒内不重复触发 / 12 秒后恢复」。
      //  作用对象：**所有已声明角色**（进战是队伍的，不是某个人的事件，与 `preAny` 同一口径）；
      //    每条规则自己用 `if`（如 `mode === '电磁'`）与 `gate`（如 `txy < 50`）关门。
      // ============================================================
      function enter(map, t, targetState, hooks) {
        for (const st of map.values()) {
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "enter") continue;
            // 与 `_match` 同一口径的链数门（进战没有「技能」，其余 when 维度不适用）
            if (rule.chainMin && st.chain < rule.chainMin) continue;
            const env = _env(st.res, targetState, t, {
              chain: st.chain, duet: (hooks && hooks.duet) || null,
              segs: 1, mode: _modeOf(st), resCol: 0, hasBuff: _buffHas(hooks),
                // ★ v501ï¼J-70ï¼ï¼è¿ä¸¤æ¡£ä¹åãæ¬è¡å¼ºå¶ä¸è§¦åã
                offIds: (hooks && hooks.offIds && hooks.offIds.length) ? hooks.offIds.slice() : []
            }, st);
            if (rule.if && !_num(rule.if, env)) continue;
            if (rule.gate) {
              const g = rule.gate, v = Number(st.res[g.res]) || 0;
              if (g.min != null && !(v >= g.min)) continue;
              if (g.max != null && !(v <= g.max)) continue;
              if (g.eq != null && v !== g.eq) continue;
            }
            if (rule.icd) {
              const _icd = (typeof rule.icd === "number") ? rule.icd : (Number(_num(rule.icd, env)) || 0);
              const last = (st.last["en" + i] == null) ? -1e9 : st.last["en" + i];
              if (((t || 0) - last) < _icd) continue;
              st.last["en" + i] = (t || 0);
            }
            _writeBuffs(rule, env, hooks, t, st);
            _steps(st, rule, env, t, targetState, hooks);
            _writeDo(rule, env, hooks, null);
          }
        }
      }
      // ★ v378 B6：声明式「附加即结算」—— 谁声明了 `effectConvert`（效应层数转资源），谁的 `on:"effectAdd"`

      //   规则就在「任何角色把该效应附加到目标之后」跑一次。伤害与清层仍在引擎里（那是效应系统的口径），
      //   这里只做资源账（赞妮：转化层数 → 【烈阳余烬】层数、【焰光】+5/层）。
      function convertOf(map, effName) {
        for (const st of map.values()) {
          const list = st.def.effectConvert || [];
          for (let i = 0; i < list.length; i++) {
            // ★ parallel/ssrest（C690）：返回值多带一个 `by`（= **声明者**，即「谁把层数转化掉的」）——
            //   「消耗效应层数后」的归属要它（赞妮转化光噪时，消耗者是赞妮、不是本拍施放的队友）。
            //   只加运行时字段，数据 `effectConvert` 的形状与 `effectAdd` 的读取一字未动。
            if (list[i].effect === effName) return Object.assign({ by: st.cn }, list[i]);
          }
        }
        return null;
      }
      function effectAdd(map, t, effName, stacks, targetState, hooks) {
        for (const st of map.values()) {
          const list = st.def.effectConvert || [];
          if (!list.some(function (c) { return c.effect === effName; })) continue;
          const rules = st.def.rules || [];
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (rule.on !== "effectAdd") continue;
            if (rule.when && rule.when.effect && rule.when.effect !== effName) continue;
            const env = _env(st.res, targetState, t, { chain: st.chain, effName: effName, effStacks: stacks }, st);
            if (rule.if && !_num(rule.if, env)) continue;
            _steps(st, rule, env, t, targetState, hooks || null);
          }
        }
      }
      // ★ v378 B6：声明式「资源快照进账本」—— 旧代码每条命中都写 `hits[].zf`（诊断面板/曲线/测试都读它）。
      //   写法：`DATA_STATES[x].logView = { key:"zf", fields:{ yan:"res.yan", ... } }`
      //   队伍里第一个声明了 logView 的角色生效（= 旧代码「有 zf 就写」的语义），返回 {key, value}。
      function logView(map, targetState, t, code, resCol) {
        for (const st of map.values()) {
          const lv = st.def.logView;
          if (!lv || !lv.key) continue;
          const env = _env(st.res, targetState, t, { chain: st.chain, code: code || "", resCol: Number(resCol) || 0 }, st);
          const fields = {};
          for (const k in (lv.fields || {})) fields[k] = _num(lv.fields[k], env);
          return { key: lv.key, value: fields };
        }
        return null;
      }
      return {
        initTeam: initTeam, pre: pre, preAny: preAny, enter: enter, post: post, harm: harm, manual: manual, postAny: postAny,
        // ★ v415 迁移批 4-1：**声明式场地**的四个入口（`DATA_FIELDS`）
        //   initFields → runSimulation 开头建场地；fieldStep → 每事件、在 TL.triggerBuffs **之前**；
        //   fieldGate → 每事件、在 TL.triggerBuffs **之后**（段位门 + 静态条目窗口改写）；
        //   fieldView → 只读视图（测试/诊断/UI，替代旧 `starField`）。
        initFields: initFields, fieldStep: fieldStep, fieldGate: fieldGate, fieldView: fieldView,
        // ★ v432 未建模批 3：**自己身上的层数**（`DATA_STATES[x].stack`）的每事件推进入口 ——
        //   衰减过期层 + 按当前层数重写「每层 buff」。位置在 `nowActive` 快照之前（见 stackStep 上方注释）。
        stackStep: stackStep,
        // ★ parallel/fieldpos（C695）：buff「逐击挂起」判据（原文「…暂时失效」）—— `runSimulation` 的
        //   `nowActive` 快照与 `thisHit` 补表两处**同一份**实现（`buff[].suspendIf` 的唯一读口）。
        buffSuspend: buffSuspend,
        // ★ v480（112 号 J-36）：静态条目 `resGate` 的**只读**状态读值口 ——
        //   `Mech.stackLive(map, chr, 资源名, t)` → 该角色该资源在 t 的**有效**层数（衰减已计入）；
        //   `null` = 该角色没声明过这条状态（调用方记 `window.__RESGATE_MISS`）。
        stackLive: stackLive,
        // ★ parallel/heart（C688）：声明侧 `res` 的**唯一引擎写口**（与规则侧 `set` 同一个 `_set`）——
        //   目前唯一消费者 = runSimulation 里的【敕令】自动消费执行器（开窗 / 扣层 / 世代 / 到期清零）。
        stateSet: stateSet,
        // ★ v412 迁移批 3d（26 号 §4.21 D78）：`afterEffects` = 「效应结算之后、命中计算之前」的规则档
        //   （「引爆」事件 + 主动引爆 + 跨系统写偏谐值槽）。调用点紧跟 `TL.applyEffects`。
        afterEffects: afterEffects,
        // ★ v418 迁移批 4-4（26 号 §4.28 D100/D101）：声明式效应结算的两件 ——
        //   settleMods = 本事件的「效应结算修饰」（noDecay / 可暴击），交给 TL.dotStep 与本档 settle 共用；
        //   settle     = 主动结算一次（位置与旧内联同：DOT 之后、TL.applyEffects 之前）。
        settleMods: settleMods, settle: settle,
        hitAdds: hitAdds, hitErBonus: hitErBonus, modSets: modSets, audit: audit, setPanel: setPanel,
        // ★ v489（112 号 J-2）：护盾事件的派发入口（`on:"shieldSelf"` / `on:"shieldTeam"`）——
        //   唯一调用点在 runSimulation 的 `_shEvRecv` 派发处（盾已写入之后），见函数上方注释。
        onShield: onShield,
        // ★ v497（J-8 批2）：击败事件的派发入口（`on:"defeat"`）——
        //   唯一调用点在 runSimulation 的「每事件末尾」派发处（见那里注释与 `Mon.pending()`）。
        onDefeat: onDefeat,
        // ★ lane-ev1（EV-1）：**轴级非伤害事件**的派发入口 ——
        //   `Mech.eventStep(map, 轴行, t, targetState, hooks)`，唯一调用点是 runSimulation 主循环的
        //   「每刻最先派发」处（同刻早于任何命中；见那里的 `_fireEvent`）。`eventKinds` = 接受的类型表
        //   （拼错/未知类型不派发，只记 `window.__EV_MISS`）；`modeAt` / `modeBefore` = 模式时间线的读口。
        eventStep: eventStep, eventKinds: EVENT_KINDS,
        // ★ parallel/hp（C677）：队伍**当前 HP** 的只读视图（测试/诊断读它；不进任何数字、不进指纹）。
        //   `hpView()` = { <角色中文名>: { now, max, pct } }（一个模拟里队伍成员各一条）
        //   `hpOf(chr)` = 单角色（没有账户时 `{now:0,max:0,pct:0}`，与 `_env` 的缺省口径同源）
        hpView: function () {
          const out = {};
          for (const pair of _HP_LEDGER) {
            const js = _hpOf({ cn: pair[0] });
            out[pair[0]] = { now: js.now, max: js.max, pct: js.pct };
          }
          return out;
        },
        hpOf: function (chr) { return _hpOf({ cn: String(chr || "") }); },
        // ★ parallel/hp（C677）：**当前 HP 的唯一写入口** —— 由 `runSimulation` 的 `_fireEvent` 在派发规则**之前**调，
        //   与 `eventStep` 拆开的原因：队伍里一条声明都没有时 `eventStep` 不会被调用，而 HP 是角色状态。
        //   语义见 `_hpEventWrite` 上方那段注释（只有 `damaged` / `revive` 两档写；不带 `hpAfter` 的受击一字不改）。
        hpEvent: function (evt, t) {
          return _hpEventWrite(String((evt && evt.event) || ""), chrCN(evt && evt.chr), (evt ? evt.hpAfter : null), t);
        },
        modeAt: modeAt, modeBefore: modeBefore,
        effects: effects, effectsAny: effectsAny, effectNotice: effectNotice, convertOf: convertOf, effectAdd: effectAdd, logView: logView, seedAxis: seedAxis,
        // ★ parallel/ssrest（C690）：**「造成异常效应伤害后」/「消耗效应层数后」两个新事件源** ——
        //   派发器（`runSimulation` 在 `Mech.afterEffects` 之后调用，唯一派发点）＋ 两本账的写入口
        //   （`pushEff` / `dotStep` / `_doBurst` / `burstPass` / `_writeDo` / `convertEffectNow` 各记一笔）。
        //   `effEventClear` 与 `attachClear` 同处（每事件开头）；`effEvent` 给「本事件发生了什么」的只读取证。
        effectDamage: effectDamage, effectConsume: effectConsume,
        noteEffDamage: _noteEffDamage, noteEffConsume: _noteEffConsume,
        isAnomEffect: _isAnomEffect,
        effEventClear: function () { _EV_EFF = { dmg: [], consume: [] }; },
        effEvent: function () { return { dmg: _EV_EFF.dmg.slice(), consume: _EV_EFF.consume.slice() }; },
        // ★ parallel/dotowner（C694）：**「归属不明」登记簿的只读口 + 清零口**（每场模拟开头由 `runSimulation` 清）。
        //   形态：`[{t, effect, dmg, why}]`；`why` = `split`（多来源叠加）/ `none`（没有账本）/
        //   `drift`（账本与层数对不上）/ `merge`（同拍两笔归属不同被并成一条）。
        effOwnMiss: function () { return _EFF_OWN_MISS.slice(); },
        effOwnMissClear: function () { _EFF_OWN_MISS = []; },
        attachClear: attachClear,   // ★ v505（J-72）：本事件「实际附加」记账的清零口（runSimulation 每个事件开头调）
        syncTargetScoped: syncTargetScoped,   // ★ parallel/cons3（C670）：把目标作用域资源同步成当前目标镜像
        // ★ v543（J-109）：本事件「实际附加」账的**当前长度**——给 `Mech.trail` 的分档游标用
        //   （`_evAttach` 在 IIFE 作用域里，runSimulation 读不到它本身，只能问长度）
        attachLen: function () { return _evAttach.length; },
        // ★ v564（J-73 案例 C）：**引擎侧真实附加**的记账入口 —— 给「跑在 `TL.applyEffects` 之后」的那些附加用
        //   （第一个用户 = 卡提希娅 C2 布防消费那笔 +3 层，调用点在 runSimulation 的 `_settleOnce` 消费块）。
        //   为什么要入口：`_evAttach` / `_evAttachBy` / `_evReal` 都在这个 IIFE 里，runSimulation 写不到
        //   （既有先例 = `attachClear` / `attachLen`）。
        //   与 `_applyTargetStep` / `floorPass` 记的是**同一本账**（三笔一起写，缺一就分叉）：
        //     ① `_evAttach`（→ `when.effAny` / `when.applied` 的「附加【X效应】后…」）
        //     ② `_evAttachBy`（→ `byChr` / `effRecips`；空串 = 这一笔就是本次事件的施放者）
        //     ③ `_evReal`（→ `when.appliedReal`）—— C2 那笔不经过 `applyEffects` ⇒ 不并进来就结构性漏
        //   ⚠ 与 `target` 步的区别只在「谁来调」：那边是声明侧步骤，这边是引擎侧一次性动作；
        //     归属语义相同（不写 by = 施放者本人）。
        attachPush: function (name, by) {
          const nm = String(name || "");
          if (!nm) return;
          _evAttach.push(nm);
          _evAttachBy.push(by == null ? "" : String(by));
          _evReal.push(nm);
        },
        // ★ v566（J-73 案例 A）：本事件「实际附加」账的**只读快照**（names + by 一一对应）。
        //   唯一消费者 = `TL.lateTrig`（晚判 pass，跑在 `Mech.afterEffects` 之后、主伤害之前）：
        //   那一刻本事件的 floor 补层 / `target` 步 / `applyEffects` 都已经落账，是**唯一**能同时看到
        //   「真的附加了什么」与「谁附加的」的位置。
        //   ⚠ 早判 pass（`TL.triggerBuffs`）**不许**读它 —— 那时账还是**上一拍**的（`attachClear` 在其后）。
        //   为什么返回副本：调用方可能在遍历中触发别的写账动作（`stackAdd` 溢出等），共享引用会边遍历边变。
        attachOf: function (from) {
          // ★ parallel/w：追加段窄晚判只读「本段新增」的附加；不传 from = 旧口径（整份本事件账）。
          const _from = Math.max(0, Number(from) || 0);
          return { names: _evAttach.slice(_from), by: _evAttachBy.slice(_from) };
        },
        floor: floorPass,           // ★ v541（J-108）：环境补层（`DATA_STATES[x].floor`）—— 每事件、`Mech.pre` 之前
        trail: trailPass,           // ★ v542（J-109）：【聚爆轨迹】叠加（`DATA_STATES[x].bloomTrail`）—— 事件末尾、转火清零之前
        burstOver: burstPass,       // ★ v544（J-109）：【聚爆效应】>5 层被动引爆（`DATA_STATES[x].burstOver`）—— applyEffects 之后、afterEffects 之前
        burstOnKill: burstOnKillPass,   // ★ v551（J-109）：C2「敌人被击败时按层数上限引爆」（`DATA_STATES[x].burstOnKill`）—— defeat 派发之后、S2 转火清零之前
        isLive: function (chr) { return !legacyOn(chr) && !!(window.DATA_STATES || {})[chrCN(chr)]; },
        // ★ v481（D276/D288）：**通用声明块按受益者实例化**的两个只读入口 ——
        //   genOf(chr)      = 这个角色会实例化哪些通用块（id 数组；不建任何状态、只读配置）
        //   genDefOf(chr)   = 合并后的**声明真身**（`res` / `stack` / `rules` / `_gen`；不建状态）
        //   用途：schema/测试按形状取证（「谁拿到了这条状态机」），以及诊断面板显示。
        genOf: function (chr) { return _genBlocksOf(chr, chrCN(chr)).map(function (g) { return String(g.id == null ? "" : g.id); }); },
        genDefOf: function (chr) { const cn = chrCN(chr); return _defWithGen((window.DATA_STATES || {})[cn], _genBlocksOf(chr, cn)); },
        // ★ v410 迁移批 3b（26 号 §4.20 D69）：`buff[].id` 模板的契约与撞名现场
        buffIdIssues: buffIdIssues,
        buffIdCollide: function () { return (window.__BUFF_ID_COLLIDE || []).slice(); },
        resetBuffIdCollide: function () { window.__BUFF_ID_COLLIDE = []; },
      };
    })();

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
         opts        { mech, targetState, daniaVpor, daniaCores, jrYinYang, jxLayers, ... }
                     ★ v397：qingTianUsed / suoJin / luLayers / luGolden 这些「旧内联状态透传」已随
                       状态对象一起删除（清宵·锁暝·陆·赫斯的命中修正改由 mech 的 beforeHit 规则求值）
       返回 detail：
         { dmgVal, dealt, crit, mult, atk, types, castTypes, ... }
         types      = 伤害类型（吃 sdTypes 增伤）
         castTypes  = 施放类型（吃 onlyCastTypes；赞妮重斩=普攻施放/重击伤害）
       计算区顺序（改公式按这个顺序找）：
         1. 技能定义/双类型/资源倍率
         2. 攻击区（攻击% + 固定攻击 + 生命/防御缩放）
         3. 增伤区（dmg/elem/skill/skilldeep）
         4. 加深区（deep/effectdeep/elemdeep）
         5. 易伤/减抗/防御/无视防御
         6. 暴击区（CRIT_MODE=expect 期望 / crit 全暴击）
         7. 最终区（final/mult/multAdd）→ dmgVal
       ★ 不要在 UI 里重复算倍率；所有轴行字段必须经 opts/参数传进来。
       ============================================================ */
    Engine.Damage.hit = function (chr, sid, activeBuffs, whiteAtk, multOverride, times, resLayers, opts) {
      const sd = skillDef(chr, sid);
      /* ★ v594（112 号 J-116）：**段级协同** —— `opts.coop` 由 append 规格（`append.coop:true`）透传。
         协同的唯一口径仍是「原文逐字写了『协同攻击』」，这里只把「哪一段算协同」下沉到**段级**：
         卡卡罗 C6 的 2 个猎杀影「进行协同攻击」而**死告本体 `z21` 不是** ⇒ 把 `coop` 标在技能条上
         会让本体也吃协同加成（全库唯一的段级用例；缺省 `opts.coop` 不写 = 老口径，一位不变）。
         ★ J-117（lane-k）：`opts.coopOverride` 是「同一技能条内逐段覆盖」的更高优先级判据
         （坎特蕾拉 变11 前 3 段协同 / 118.3% 大段非协同）；非混合技能走 `sd.coop` 或段级 `opts.coop`。 */
      const _coopHit = !!(opts && opts.coopOverride != null
        ? opts.coopOverride : (sd.coop || (opts && opts.coop)));
      /* 乘区累加器（后面按这个顺序结算，改公式先认变量）
         atkPct 攻击%      dmg 全伤增伤    elem 属性增伤    skillType 技能类型增伤
         deep 全伤加深       elemdeep 属性加深  skilldeep 技能加深（效应加深见 effectdeep）
         vuln 易伤         harm 谐度破坏增幅       crit 暴击率     cdm 暴击伤害
         res 减抗          multBoost 倍率乘算     multAdd 倍率加算
         defIgn 无视防御   fixAtkBuff 固定攻击     fixDmg 固定伤害
         hpPct 生命%       defPct 防御%            defMult 防御倍率 */
      let atkPct = 0, dmg = 0, elem = 0, skillType = 0, deep = 0, elemdeep = 0, skilldeep = 0, vuln = 0, fin = 0, harm = 0, crit = 0, cdm = 0, res = 0, multBoost = 0, multAdd = 0, defIgn = 0, fixAtkBuff = 0, fixDmg = 0, hpPct = 0, defPct = 0, defMult = 0, resBoost = 0;
      // parallel/b：本击 ER 加算（秧秧·玄翎流响）；只活到本次 Engine.Damage.hit，不写 buffMap。
      let _hitErBonus = 0;
      // v364 B2：按「技能类型」拆开记的增伤（zone:"skill" 里带 type/skillTypes 的那些），
      //   以及「该类型的增伤整体乘一个系数」的声明（zone:"skillBoostMult"，丽贝卡 6 链用）。
      //   只有 data 里出现 skillBoostMult 时才参与结算；没有时这两个对象都是空的 → 数字一位不变。
      const skillTypeByType = {}, skillBoostMult = {};
      const elemAcc = { effectdeep: {}, effect: {} };   // 按效应名累计的加深/加成
      let sdTypes = sd.types || [sd.type];          // 技能类型（提前：multType 等需要）
      // v374 B4：技能类型词表归一 —— data 里写「声骸技能」的条目必须能对上 sdTypes 的「声骸」。
      //   （与第 2998 行武器 reso 的 k 归一同一口径；此前 BUFFS/DATA_MODS 里 type:"声骸技能" 的条目
      //    全部是**静默失效的死过滤**：弗洛洛 C3 skilldeep+80%、仇远 C2 skilldeep+30% 都从没生效过。）
      const typeOf = function (t) { return t === "声骸技能" ? "声骸" : t; };
      const typeHit = function (t) { return !t || sdTypes.indexOf(typeOf(t)) >= 0; };
      let castTypes = (sd.castTypes && sd.castTypes.length) ? sd.castTypes : sdTypes;   // 施放类型（如赞妮重斩=普攻施放/重击伤害）
      // 达妮娅（v407 迁移批 2b-1）：幻灭普攻「虚质粒子>0 → 视为共鸣解放 + 倍率 +50%」与
      //   C3「黯核满 → +1200% 且视为共鸣解放」三处内联已物理删除 ——
      //   现在由 `data\机制-修正.js` 的 3 条 DATA_MODS 求值（读 DATA_STATES.达妮娅 的
      //   `vporHit` / `coresNow` / `full` 三个「本次命中口径」资源，由手填入口写入）。
      //   这三条 MODS 自 v362 就写好、但一直是**死数据**（无 DATA_STATES → Mech 不建 token），
      //   67 号 §6-E2 登记、v407 结案；判定与等价证据见 78 号 §2/§3。
      // 声明式「命中属性改写」（B0 · Mech）：DATA_MODS 的 set.types / set.castTypes
      //   （opts.mech 只在 FEATURES.legacyRoleBranches[该角色] === false 时由 runSimulation 挂上）
      if (opts && opts.mech && window.Mech) {
        const _mset = Mech.modSets(opts.mech, chr, sd, opts.targetState, resLayers);
        if (_mset) {
          if (_mset.types) sdTypes = _mset.types.slice();
          if (_mset.castTypes) castTypes = _mset.castTypes.slice();
        }
      }
      const appliedBuffIds = [];
      const activeStates = new Set();
      for (const _b of activeBuffs) if (_b.zone === "utility" && _b.state) activeStates.add(_b.state);
      /* ★ v448：**「武器/角色归属」判据的唯一出处**（D182）——「非队伍类 buff 只作用于它的 owner」。
         此前这条判据只写在下面主循环里，而 `skilldeep` 与按技能类型的 `vuln` 是**第二遍补算循环**
         （本函数尾部两个 `for (const b of activeBuffs)`），那两处漏了同一条过滤 →
         任何角色武器的 `skilldeep`（如露西专武「蜃影」重击 +30%）都会越界加给**全队每个人**。
         实证：`comp/露西~赞妮/z13/c3NoHack` 赞妮 z13 的 deepMult 1.5 → 1.8（比值 ×1 → ×1.2）。
         改法遵 D156「同一件事的判据收成一个函数」：主循环与两处补算循环共用本函数，不再各自写一遍。
         ★ 口径与 v369 一致：`owner` 也是角色键（weaponResoBuffs 用拼音键写）→ 必须 chrSame，不能 `!==` 比。 */
      const ownHit = function (b) { return Engine.Buff.benefitOf(b, chr); };
      /* ★ v466（112 号 J-25）：**本击读到的值**的唯一出处 —— `zoneValOf(b)`。
         为什么要有它：`erConv` + **自身型套装条目**（`chr:"*"` + fromSet）的换算主体是**受益者本人**，
         而「受益者是谁」只有走到命中这一刻才确定（通配套装条目在触发时刻只有「队里有人穿」这一个事实；
         一个队里两个人穿同一套时两人面板 ER 不同，只能各读各的）。此处已被 `selfSetOnly(b)` 判据
         保证「当前受益者本人就穿着这套」⇒ 读 `panelEROf(chr)`，用与触发遍**同一份** `erConvValue()` 换算。
         三处读者共用本函数（主 switch ＋ 尾部两处补算循环：`skilldeep`、带 type 的 `vuln`）。 */
      /* ★ v585（112 号 J-112）：`probWin` 的「本击窗开着概率」唯一出处 —— `probWinP(b, opts)`。
         P = 1 − Π(1 − p_i)，p_i = 窗期内**更早事件**的协同命中当拍暴击率（`opts.coopHist` 由
         `runSimulation` 逐事件追加，本拍自己那一发**不在里面** ⇒ 「本击不吃自己新开的窗」）。
         两个读者：① 主循环开头的「P=0 ⇒ 当作没这条」（否则零值条目还会写进 `buffIds` 账本，
         让全库每张卡都平白多一条 id）；② `zoneValOf` 的值折算。 */
      Engine.Damage.probWinP = function (b, opts) {
        if (!b || !b.probWin) return 1;
        var d = Number(b.probWin.dur != null ? b.probWin.dur : b.dur) || 4;
        var hist = (opts && opts.coopHist) || null;
        var tt = (opts && opts.hitT != null) ? Number(opts.hitT) : null;
        if (!hist || tt == null) return 1;
        /* ★ v589（112 号 §7.111）：**只用开窗者自己的协同命中**折算 —— 原文「当前角色协同攻击造成的伤害
           提升 80%；协同攻击命中敌人且暴击时…」的主语是「当前角色」（= 穿戴者）。`b.instOf` 由
           `TL.triggerBuffs` 在开窗那一刻记下（v589 起 `onCoopHit`/`probWin` 条目也记）；缺 `instOf` 或
           历史条目没有 `chr` 时**保持旧口径**（不因缺字段而把概率清零）。 */
        var own = (b && b.instOf) ? b.instOf : null;
        var q = 1;
        for (var i = 0; i < hist.length; i++) {
          var e = hist[i];
          if (own && e && e.chr && !chrSame(e.chr, own)) continue;
          if (e && e.t >= tt - d) q *= (1 - Math.min(1, Math.max(0, Number(e.p) || 0)));
        }
        return 1 - q;
      };
      const zoneValOf = function (bb) {
        // parallel/b：erConvOwner 明示换算主体；未声明时保持旧口径（自身套装=受益者，其余=触发时已算好的值）。
        const _erOwner = bb.erConvOwner || chr;
        const _erSelfBonus = chrSame(_erOwner, chr) ? _hitErBonus : 0;
        let _v = bb.erConv && (bb.erConvOwner || selfSetOnly(bb))
          ? erConvValue((typeof panelEROf === "function") ? (panelEROf(_erOwner, activeBuffs) + _erSelfBonus) * 100 : 100, bb.erConv)
          : bb.value;
        // ★ v485（112 号 J-34）：`hbAdd:{per,cap}` = 「受益者本人的每点谐度破坏增幅 → 本乘区再加 per，
        //   上限 cap」——**逐受益者换算**的第二条，形状与上面 `erConv` 那半**同源**（v466 D156：
        //   「本击读到的值」的唯一出处就是这里；`erConv` 读受益者面板 ER，`hbAdd` 读受益者面板谐度破坏增幅）。
        //   为什么必须在命中遍算：这类条目的受益者（`forNext` 的那一位 / 队伍型里的任何人）在**触发时刻**
        //   还不确定，触发时刻能拿到的只有施放者自己那一份值（读错了主语 = v466 踩过的坑）。
        //   ⚠ 主语读 `chr` = **本击的受益者本人**，不是条目归属者（`bb.chr` / `bb.instOf`）。
        if (bb.hbAdd) {
          _v += Math.min(Number(bb.hbAdd.cap), Number(bb.hbAdd.per) * _hbOf(chr));
        }
        /* ★ v585（112 号 J-112）：`probWin:{dur}` —— **概率触发窗**（原文「协同攻击命中且**暴击**时…」）。
           引擎没有「这一击暴没暴」的结果（`CRIT_MODE` 的唯一读点是 `critExp`，术语约定 §4.8），
           所以这类窗按**开着概率**折算本击读到的值：
             P(本击窗内) = 1 − Π(1 − p_i)，p_i = 窗期内**更早事件**里的协同命中当拍暴击率
             （`opts.coopHist` 由 `runSimulation` 逐事件累加，**本击自己那一发不在里面** ——
              Wu 2026-12-04 拍板「触发的本击不吃自己新开的窗，有旧窗可照原值吃」）。
           `CRIT_MODE="crit"` 时 p 记 1 ⇒ P=1 = 必暴口径（同一支代码，不分叉）。 */
        if (bb.probWin) {
          _v *= Engine.Damage.probWinP(bb, opts);
        }
        return _v;
      };
      /* ★ v485（112 号 J-34）：【谐度破坏增幅】点数的**唯一算式**（D156）——
         三处读者：面板快照 `panel.hb`（上面 `Mech.setPanel`）、`hbAdd` 换算（本函数）、命中尾部的 `_hb`
         （集谐干涉 / 谐度破坏处决）。口径与 v402 迁移批 2-5 一致：`ECHO_CONFIG[chr].harmBoost`，缺省 10。 */
      const _hbOf = function (c) {
        const e = ECHO_CONFIG[c] || {};
        return (e.harmBoost !== undefined) ? Number(e.harmBoost) : 10;
      };
      // parallel/b：本击 ER 预览必须在 buff 遍历前，才能被 wjltzy 等 erConv 正确读取。
      if (opts && opts.mech && window.Mech && Mech.hitErBonus) {
        _hitErBonus = Number(Mech.hitErBonus(opts.mech, chr, sd, opts.targetState, resLayers)) || 0;
      }
      for (const b of activeBuffs) {
        // onlySkills = 该 buff 只对指定技能生效（与 skills=触发条件 区分）
        if (b.onlySkills && b.onlySkills.indexOf(sid) < 0) continue;
        // 前台/后台区分：后台伤害（协同攻击等）吃不到"仅登场角色"类 buff
        // ★ v583（112 号 J-113）：`presence:"wearer"` —— 这类条目的「在场/不在场」按**这一拍真的谁在场**判，
        //   不再用 `sd.backstage` 顶替。在场者由调用方经 `opts.onfieldChr` 传进来（`runSimulation` 里：
        //   手写轴行的施放者 / 自动派生命中 = 上一行动行的角色）；没有该值（补算循环、同奏延奏插入行等）
        //   时**退回旧口径** `!sd.backstage`（v385 Q6），行为一位不变。
        //   为什么要它：琼枝冰绡的「**自身在场时**普攻+12%×3」与「自身**不在场时**普攻+52%/27s」是同一条原文的两半，
        //   而墨鹤（`backstage:true`）在折枝自己行动的那几拍里**她本人在场** —— 旧口径把「招式的 backstage」
        //   当成了「人的不在场」，两半都落空（v581 §7.103 附 / J-113）。
        // ★ parallel/ab（C664）：`scope:"onfield"` 的判据从「招式不是后台伤害」升级成
        //   「**本拍在场者就是本条受益者**」（原文「队伍中登场角色 / 附近队伍中的登场角色」的真义）——
        //   在场者仍取 `opts.onfieldChr`（v583 同一份三态：轴行施放者 / 自动命中 = 上一行动行者 /
        //   延奏之后 = null「无人」）；`undefined` = 没有该值（补算 / 建状态）⇒ 退回旧口径 `!sd.backstage`。
        //   为什么必须换：① `sd.backstage` 是**招式的**属性，不是**人的**位置 —— 在场者的召唤物打出的
        //   后台命中（折枝墨鹤 a11）此前被这层判据挡掉 = 误伤；② 反过来，不在场的人被 `by:"owner"`
        //   追加出来的非后台命中会白吃（如秧秧 C6 玄翎之影落在队友那一行）。旧口径两向都错。
        //   ⚠ 只作用于带 `scope:"onfield"` 的条目；`presence:"wearer"` 仍按归属者判（武器 dyn 的两半）。
        const _onFieldNow = (b.presence === "wearer" && opts && opts.onfieldChr)
          ? chrSame(opts.onfieldChr, b.owner || chr)
          : (opts && ("onfieldChr" in opts) && opts.onfieldChr !== undefined)
            ? chrSame(opts.onfieldChr, chr)
            : !sd.backstage;
        if (b.scope === "onfield" && !_onFieldNow) continue;
        // ★ v385 B8补丁批 Q6：scope:"backstage" —— 只给「后台/协同」造成的伤害（原文「自身不在场时」）。
        //   与上面的 scope:"onfield" 是镜像判据：引擎没有独立的在场/不在场时钟，
        //   统一用 `sd.backstage`（协同/后台伤害）代表「不在场」，这是就近代口径（见 55 号报告 §Q6）。
        //   ★ v583：带 `presence:"wearer"` 的条目改由上一行那个 `_onFieldNow` 判（见注释）。
        if (b.scope === "backstage" && _onFieldNow) continue;
        // v364 B2：onlyMode —— 该条只在指定【共鸣模态】下生效（洛瑟菈 霜渐/声骸 两套效果互斥）
        //   ★ parallel/ls（C671）：读 **归属者** 的模态，不是本次伤害的造成者 ——
        //     原文三处（1109.json）的模态主语都是**洛瑟菈**：「处于共鸣模态·霜渐时，队伍中登场角色一定范围内
        //     的目标受到霜渐效应伤害加深60%」「队伍中的角色声骸技能伤害加成提升25%…洛瑟菈切换模态时提前结束」。
        //     旧写法 `modeOfChr(chr)` 读的是**受益者**（= 打这一下的角色）：队友没有模态体系 ⇒ `modeOfChr`
        //     回落 `CHAR_MODES[?][0]` ⇒ "震谐" ⇒ 永远不等于 霜渐/声骸 ⇒ 团队条目对队友**恒不生效**
        //     （实测：洛瑟菈霜渐模态施放追光，绯雪同轴命中 buffIds 里一条 `ls_gy_*` 都没有，伤害一位不差）。
        //     判据与 `effBoostOf`（v393 起就是 `b.chr`）**同一份口径**，两处不再分叉。
        if (b.onlyMode && (typeof modeOfChr === "function")) {
          const _moWho = (b.chr && b.chr !== "*") ? b.chr : chr;
          if (!_moWho || modeOfChr(_moWho) !== b.onlyMode) continue;
        }
        // ★ v596（J-126 绯雪登场位）：`presence:"wearer"` 升级成**独立判据**（不再只服务 scope 分支）——
        //   原文「自身为队伍中登场角色时」这一类，直伤、异常效应加深、最终伤害三条通道都要按**本拍在场者**判。
        //   在场者 = 调用方传进来的 `opts.onfieldChr`（v583 同一份：手写轴行 = 施放者 / 自动命中 = 上一行动行者 /
        //   延奏之后 = null「无人」）；没有该值时 `presenceYes` 退回旧口径（`undefined` ⇒ 不卡）。
        //   ⚠ 只对**不带 `scope:onfield|backstage`** 的条目生效：那两个 scope 的 presence 语义由下面的
        //     `_onFieldNow` 判（`backstage` 要求「不在场」，与本行的「要求在场」方向相反，不能重复判）。
        //   判据只在这一处（`Engine.Buff.presenceYes`），效应伤害路径 `effBoostOf`/`effFinalOf` 共用同一个函数。
        if (!b.scope && !Engine.Buff.presenceYes(b, chr, (opts && ("onfieldChr" in opts)) ? opts.onfieldChr : undefined)) continue;
        // 武器谐振归属 + forChr：★ v478（112 号 J-35）两条**受益面**判据合成唯一出处
        //   `Engine.Buff.benefitOf`（hit 主循环 / 尾部两处补算循环 / TL.harmStep 共用一份）。
        //   此前 `forChr` 这一行只写在这里，`TL.harmStep` 漏了 ⇒ 通配条目 `lbk_hb30` 白给队友的
        //   骇破响应加 30 点（C347 实测 58,182.376350 → 74,050.297172）。
        if (!ownHit(b)) continue;
        // 角色专属：没有 team/forChr/scope:team|onfield 的 buff，只作用于归属角色
        // （修复 v308：zan_bp/fei_echo_elem 等自身被动此前会加到全队）
        if (b.chr && b.chr !== "*" && !b.team && b.scope !== "team" && b.scope !== "onfield" && !b.forChr) {
          if (!chrSame(b.chr, chr)) continue;
        }
        // 自身型套装 buff（chr:"*" + fromSet，且没有 team/forChr/scope）→ 只作用于「装备该套装的角色」。
        // v356：此前 此间永驻之光 5 件套（cjyd_p5a/b）会加到没穿这套的赞妮/菲比身上，和各自的套装双算。
        // ★ v466：判据抽成模块级 `selfSetOnly()`（唯一出处，D156）—— 它同时是上面 `erConv` 换算主体的守卫。
        if (selfSetOnly(b)) {
          const _ownCfg = echoCfg(chr);   // v369：canonKey 归一（旧写法会先命中空壳中文键）
          if (_ownCfg.set !== b.fromSet) continue;
          // ★ v474（112 号 J-31）：**实例归属** —— A 触发的窗只能 A 吃（同队两人穿同一套时，
          //   旧写法下 B 会吃到 A 开的那条窗：实测 2.19 → 2.34、整轴 +539.245366883）。
          //   判据唯一出处 = `Engine.Buff.selfSetOwnedBy`（内部复用 `chrSame`，与上面几处归属判据同源）。
          if (!Engine.Buff.selfSetOwnedBy(b, chr)) continue;
        }
        // onlyTypes：只对该技能类型生效（如武器「普攻无视防御」）
        if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) continue;
        // ★ v582（112 号 J-111）：onlyCoop —— 只对「协同攻击」生效。
        //   判据唯一出处 = 数据侧 `sd.coop`（技能原文逐字写了「协同攻击」才标；**不拿 backstage / auto 泛化**：
        //   backstage 的语义是「后台/不在场」（`scope` 的镜像判据用它），与「协同」不是同一件事 ——
        //   本批按原文核过的只有 折枝 `a11`（「召唤墨鹤对目标进行协同攻击…此次伤害为普攻伤害」），
        //   其他同族（坎特蕾拉 `mq1`、维里奈 `r2`、忌炎 长枪、锁暝 雷痕、心 飞阙、渊武 雷之楔）留在 112 号待核。
        //   ★ v594（112 号 J-116）：判据收成 `_coopHit` = `sd.coop` 或**段级** `opts.coop`（append 规格透传）——
        //     卡卡罗 C6 的猎杀影两段是协同、死告本体不是，同一技能条下只能按段判。
        //   ★ J-117（lane-k）：`opts.coopOverride` 逐段覆盖也收进同一个判据（唯一出处 = 上面的 `_coopHit`，
        //     不在消费点再写一遍 —— 两处判据会分叉）。
        if (b.onlyCoop && !_coopHit) continue;
        // ★ v585（112 号 J-112）：概率窗条目 —— 「本击窗开着的概率」为 0 ⇒ **当作没有这条**
        //   （否则零值条目仍会 push 进 `appliedBuffIds`，全库每张卡的 buff 账本都平白多一条 id；
        //     v585 实测：吟霖 5 张单技能卡 + 她与莫特斐的 2 张对比卡全部只多账本、数字一位不动）。
        if (b.probWin && Engine.Damage.probWinP(b, opts) <= 0) continue;
        // onlyCastTypes：只对该施放类型生效（赞妮重斩：普攻施放、重击伤害）
        if (b.onlyCastTypes && !b.onlyCastTypes.some(function (t) { return castTypes.indexOf(t) >= 0; })) continue;
        // requires：依赖护盾/治疗等功能状态（由 utility 条目提供）
        if (b.requires && !activeStates.has(b.requires)) continue;
        appliedBuffIds.push(b.id);
        switch (b.zone) {
          case "atk": atkPct += zoneValOf(b); break;
          case "dmg": dmg += zoneValOf(b); break;
          case "elem": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elem += zoneValOf(b); break;
          case "skill": {
            const _st = b.skillTypes ? b.skillTypes.map(typeOf) : (b.type ? [typeOf(b.type)] : null);
            if (_st && !_st.some(function (t) { return sdTypes.indexOf(t) >= 0; })) break;
            skillType += zoneValOf(b);
            // 按类型留账（供 skillBoostMult 把「该类型的增伤」整体放大；无乘区声明时不影响任何数字）
            if (_st) for (let _i = 0; _i < _st.length; _i++) skillTypeByType[_st[_i]] = (skillTypeByType[_st[_i]] || 0) + zoneValOf(b);
            break;
          }
          case "hpPct": hpPct += zoneValOf(b); break;
          case "utility": break;   // 仅用于状态/开关记录，不进入伤害乘区
          case "defPct": defPct += zoneValOf(b); break;
          case "defMult": defMult += zoneValOf(b); break;   // 基于防御的额外基础伤害（渊武3链）
          case "deep": deep += zoneValOf(b); break;
          case "effectdeep": elemAcc.effectdeep[b.effect || ""] = (elemAcc.effectdeep[b.effect || ""] || 0) + zoneValOf(b); break;
          case "effect": elemAcc.effect[b.effect || ""] = (elemAcc.effect[b.effect || ""] || 0) + zoneValOf(b); break;
          case "elemdeep": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elemdeep += zoneValOf(b); break;
          case "def": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; defIgn += zoneValOf(b); break;
          case "fixAtk": fixAtkBuff += zoneValOf(b); break;          // 全队固定攻击（如洛可可解放）
          case "skilldeep": {
            const _sdT = b.skillTypes ? b.skillTypes.map(typeOf) : (b.type ? [typeOf(b.type)] : null);
            if (_sdT && !_sdT.some(function (t) { return sdTypes.indexOf(t) >= 0; })) break;
            skilldeep += zoneValOf(b); break;
          }
          case "vuln": if (!b.type) vuln += zoneValOf(b); break;   // 带 type 的在下方按技能类型累加
          case "crit": crit += zoneValOf(b); break;
          case "cdm": cdm += zoneValOf(b); break;
          case "res": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; res += zoneValOf(b); break;
          // v384 B9：资源层数带来的倍率加成整体放大（今汐 C6「消耗韶光时带来的倍率增加效果额外提升45%」）
          //   只放大 `resPerPoint × 层数` 那一项（_resAdd），不动 sd.mult 本体。
          case "resBoost": resBoost += zoneValOf(b); break;
          case "fixDmg": fixDmg += zoneValOf(b); break;      // 固定伤害：不进任何乘区
          case "mult": multBoost += zoneValOf(b); break;
          case "multType":                              // 按技能类型匹配的倍率提升（如"共鸣解放倍率+130%"）
            if (!b.skillTypes || b.skillTypes.some(t => sdTypes.indexOf(t) >= 0)) multBoost += zoneValOf(b);
            break;
          case "multAdd": multAdd += zoneValOf(b); break;   // 加性倍率提升（百分点），如"共鸣解放倍率+1200%"
          case "skillBoostMult":                       // v364 B2：「<type> 增伤」这一桶整体 ×(1+value)
            if (b.type) skillBoostMult[typeOf(b.type)] = (skillBoostMult[typeOf(b.type)] || 0) + zoneValOf(b);
            break;
          case "final": fin += zoneValOf(b); break;          // 最终伤害区（集谐干涉：增幅×0.12%×层数）
          case "harm": harm += zoneValOf(b); break;         // 谐度破坏增幅（点数），供处决/震谐/集谐用
          case "er": break;                            // 共鸣效率：仅影响循环手感，不直接进伤害乘区
          // v400（校验盲区 2）：词表里没有的乘区 → 记进 `window.__ZONE_MISS`（只记录，不抛错、不改数字）。
          //   以前这里没有 default：写错的 zone 会**静默不生效**；现在 schema-check S0 与测试 C335 按
          //   同一份词表（data\枚举-乘区.js）拦。
          default:
            // ★ 旁路乘区（effCap / effectSettle / effectSettleOnce）**故意**不在这张 switch 里 ——
            //   它们由 effCapOf() / settleWindowOf() / _settleOnce 单独读，属正常；只有词表 `all` 里
            //   都没有的 zone 才算「写错了」。
            if (!((window.DATA_ZONES && window.DATA_ZONES.all) || []).includes(b.zone)) {
              window.__ZONE_MISS = window.__ZONE_MISS || [];
              if (window.__ZONE_MISS.indexOf("buff:" + b.zone) < 0) window.__ZONE_MISS.push("buff:" + b.zone);
            }
            break;
        }
      }
      // v364 B2：skillBoostMult —— 把「某技能类型的增伤」这一桶整体 ×(1+value)。
      //   丽贝卡 6 链原文「从所有来源中获得的普攻伤害加成数值提升 40%」：加成的来源含套装/武器/队友，
      //   只能在本条命中上汇总后放大。等价于把该桶 ×1.4（在加算区里 = 加上该桶 × value）。
      //   注意：只算 zone:"skill" 里带 type/skillTypes 的条目（那才是「普攻伤害加成」这个 stat）；
      //   声骸/武器的无类型技能增伤（skillType 里无 type 的部分）不计入。
      for (const _bt in skillBoostMult) {
        if (sdTypes.indexOf(_bt) < 0) continue;
        skillType += skillBoostMult[_bt] * (skillTypeByType[_bt] || 0);
      }
      // 技能类型增伤/加深：按多类型匹配（sdTypes 已在循环前定义）
      // 技能所属效应：sf.effect 或 旧的 gn:true（=光噪）
      const sdEffect = sd.effect || (sd.gn ? "光噪" : "");
      // 声骸 + 武器 + 4C 常驻加成
      const ec = echoBonus(chr, sd.elem, sd.type);
      // v360：武器谐振顶层属性不再从 echoBonus 来（改由 weaponResoBuffs() 单口径），
      //   这里只剩声骸/套装/首位/武器副词条；defIgnore / 旧「光噪加深」gndeep（v427 已下线）都不再并入。
      atkPct += ec.atkPct; elem += ec.elem; skillType += ec.skill;
      crit += ec.crit; cdm += ec.cdm;
      // ★ v390 B12：突破属性六项统一接线（数据驱动，单一口径 brkOf → 不再逐角色硬编码）
      //   ① 攻击% / 暴击 / 爆伤 → 直接进对应累加器（与声骸、武器、增益同一条加算路径）；
      //   ② 生命% / 防御% → 进 hpPct / defPct（只影响 scale:"life" / "def" 的技能基准，与声骸% 同一算式）；
      //   ③ 本属性伤害% → 只对「本次命中属性 = 角色自身属性」生效（原文 12 人全部写的是自己那个属性，
      //      声骸技能 q 的属性可能是首位声骸的属性 → 属性不符就不给，与 elemType 过滤同一口径）。
      const _brk = brkOf(chr);
      atkPct += _brk.atk; crit += _brk.crit; cdm += _brk.cdm;
      hpPct += _brk.life; defPct += _brk.def;
      if (_brk.elem && (!sd.elem || sd.elem === _brk.elemType)) elem += _brk.elem;
      // 声明式命中修正（B0 · v362 · Mech）：
      //   ★ v397（迁移批 1）：清宵那 4 段旧内联（心识锁定加深 / 万物和鸣 / 天钧解锁前 / 弦剑强化）
      //   已**物理删除**，这里只剩声明侧一条通路（data\机制-状态.js 的 before 规则）。
      //   卡口是「本次命中是否挂了声明 token」（opts.mech）—— 只有该角色有 DATA_STATES 声明时
      //   由 Mech.pre 返回非 null；不再有「按角色开关跳不跳过」这层判断。
      if (opts && opts.mech && window.Mech) {
        // v378 B6：把「已生效 buff id 清单」交给声明 —— beforeHit 阶段补写的账本条目要能一起记进去
        opts.mech.appliedIds = appliedBuffIds;
        // ★ v414 迁移批 3f（26 号 §4.24 D87）：面板快照（表达式 `panel.*`）—— **只在这里**有真值。
        //   口径与下面的 scale/atk 算式逐字同源（逐位等价的前提）；`hpPct/defPct/atkPct/crit/cdm`
        //   此时都已经把「生效 buff + 声骸 + 突破属性」加完了，所以不需要再走一遍 buff 循环。
        //   ★ 不含本次命中的声明修正（`add:{fixAtk}` 之类正是要写进来的东西，先算再读会自指）。
        const _pSelf = CHARS[chr] || {};
        const _panelSnap = {
          life: (((_pSelf.life || 0) + (ec.flatLife || 0)) * (1 + (ec.lifePct || 0) + hpPct)),
          lifeBase: ((_pSelf.life || 0) + (ec.flatLife || 0)),
          atk: (whiteAtk * (1 + atkPct) + (ec.fixAtk || 0) + fixAtkBuff),
          def: (((_pSelf.def || 0) + (ec.fixDef || 0)) * (1 + (ec.defPct || 0) + defPct)),
          crit: ((_pSelf.crit || 0) + crit),
          cdm: ((_pSelf.cdm || 0) + cdm),
          er: (typeof panelEROf === "function") ? Number(panelEROf(chr)) || 0 : 0,
          // ★ v485（112 号 J-34 · 方案 A）：受益者本人的【谐度破坏增幅】点数进面板快照（`panel.hb`）。
          //   唯一算式 = `_hbOf()`（与命中尾部的 `_hb`、`zoneValOf` 的 `hbAdd` 同源，D156）。
          hb: _hbOf(chr),
        };
        if (Mech.setPanel) Mech.setPanel(_panelSnap);
        // parallel/b：本击 ER 加算在既有 beforeHit 副作用之后求值；只补写 panel.er，不重排规则时序。
        const _ma = Mech.hitAdds(opts.mech, chr, sd, opts.targetState, resLayers);
        if (_hitErBonus && Mech.setPanel) {
          _panelSnap.er += _hitErBonus;
          Mech.setPanel(_panelSnap);
        }
        // parallel/p（C651）：命中内 target 步可能刚补完附加账；只补判 realAttach 族。
        //   新窗不加入本击 activeBuffs ⇒「触发那一击不吃，从下一击起生效」；buff 桶累计顺序不变。
        if (opts.afterHitAdds) opts.afterHitAdds(activeBuffs);
        // ★ v400（校验盲区 2）：加算侧乘区**按词表白名单**核对 —— 词表在 data\枚举-乘区.js（唯一来源）。
        //   以前这一步是 `switch` 的 `default: break;`：写错/写了 buff 侧专属的乘区（effectdeep 等）
        //   会被**静默丢弃**（数字看起来「没生效」，但没有任何报错）。现在命不中的乘区记进
        //   `window.__ZONE_MISS`（只记录，不抛错、不改数字；schema-check S0 / 测试 C335 会读它）。
        const _ZADD = (window.DATA_ZONES && window.DATA_ZONES.add) ? window.DATA_ZONES.add : null;
        for (const _mz in _ma) {
          if (_ZADD && _ZADD.indexOf(_mz) < 0) {
            window.__ZONE_MISS = window.__ZONE_MISS || [];
            if (window.__ZONE_MISS.indexOf("add:" + _mz) < 0) window.__ZONE_MISS.push("add:" + _mz);
          }
        }
        for (const _mz in _ma) {
          const _mv = _ma[_mz];
          if (typeof _mv !== "number" || _mv !== _mv) continue;   // 声明写错（NaN）时不要静默污染数字
          switch (_mz) {
            case "atk": atkPct += _mv; break;
            case "dmg": dmg += _mv; break;
            case "elem": elem += _mv; break;
            case "skill": skillType += _mv; break;
            case "hpPct": hpPct += _mv; break;
            case "defPct": defPct += _mv; break;
            case "defMult": defMult += _mv; break;
            case "deep": deep += _mv; break;
            case "elemdeep": elemdeep += _mv; break;
            case "skilldeep": skilldeep += _mv; break;
            case "def": defIgn += _mv; break;
            case "fixAtk": fixAtkBuff += _mv; break;
            case "vuln": vuln += _mv; break;
            case "crit": crit += _mv; break;
            case "cdm": cdm += _mv; break;
            case "res": res += _mv; break;
            case "fixDmg": fixDmg += _mv; break;
            case "mult": multBoost += _mv; break;
            case "multAdd": multAdd += _mv; break;
            case "final": fin += _mv; break;
            case "harm": harm += _mv; break;
            case "er": break;
            // v400：词表已登记的乘区都走上面各族；走到这里说明词表里没有（已在上面记进 __ZONE_MISS）
            default: break;
          }
        }
        // ★ v414：面板快照用完即清 —— 别的档（pre/post/afterEffects/manual）读 `panel.*` 必须回到 0，
        //   否则会把「上一击的面板」当成「本事件的面板」（schema-check S5 只允许 before/beforeHit 写 panel）。
        if (Mech.setPanel) Mech.setPanel(null);
      }
      // 清宵【心识锁定】加深 2%/层 + 前 7 层额外 5% —— ★ v397 迁移批 1：旧内联已物理删除，
      //   现由 DATA_STATES.清宵 的 before 规则在这同一个位置求值（上面的 Mech 块）。
      // 丹瑾4链：轴「资源」列填彤华；≥60 时，缭乱/纷落暴击 +15%
      //   ★ v398 迁移批 2-1：旧内联已物理删除 —— 现由 data\机制-修正.js 的 DATA_MODS 求值
      //   （`chr:"丹瑾", chainMin:4, when:{skills:[z11,z12], resLayers:">=60"}, add:{crit:0.15}`），
      //   触发条件是 DATA_STATES.丹瑾 建出来后 legacyOn 转 false（解释器接管）。等价性见 69 号 §3.4。
      // 陆·赫斯【黄金的裁量】：日髓能流满300时，斩杀日冕伤害倍率 +110%
      //   ★ v397 迁移批 1：旧内联已物理删除，现由 机制-修正.js 的同一条 MODS 求值。
      // 达妮娅【放逐·幻灭之形】第2段「每消耗1枚黯核 +150%」与幻灭普攻「虚质粒子>0 → 倍率 +50%」
      //   ★ v407 迁移批 2b-1：两段旧内联已物理删除 —— 现由 data\机制-修正.js 的 MODS 求值
      //   （`res:{coresNow:…}` / `res:{vporHit:…}`），倍率仍走 multBoost，逐位等价见 78 号 §3。
      // 爱弥斯【即刻响应】：重击·爱弥斯/机兵暴击伤害 +300%（轴资源>0 表示处于即刻响应）
      //   ★ v397 迁移批 1：旧内联已物理删除，现由 机制-修正.js 的同一条 MODS 求值。
      // 心6链：步红尘/镇红尘/临寰宇/镇寰宇伤害倍率 +60%
      //   ★ v363 B1 删除：这 4 个技能的 +60% 是 **2 链**的原文（xin_c2_heavy 已按 chain:2 给过），
      //   旧分支按 chain>=6 又给一次 = 6 链双算（1311.json 的 C6 正文里没有这条）。
      // 心6链（真正的 C6 条款由 BUFFS xn_c6_vuln / xin_c6_def 与同奏系统承担，见 机制-状态.js 注释）
      // 锁暝【禁锁契主】（固有·沉契凝锁）：普攻·解伞形 / 旋雷破 倍率 +100%、暴击伤害 +100%（6 链再 +200%）
      //   ★ v397 迁移批 1：旧内联已物理删除，现由 data\机制-修正.js 的 DATA_MODS 求值。
      // 陆·赫斯【终局之释义】每层 +25%（6 链每层再 +40%）、黄金裁量后下一次空11/a21 +110%（6 链再 +136%）
      //   ★ v397 迁移批 1：这两条旧内联已物理删除，现由 机制-修正.js 的 MODS 求值（luState 对象已删）。
      // 陆·赫斯6链：对有【集谐·干涉】的目标，视为额外 +2 层集谐干涉
      //   ★ v402 迁移批 2-5：整段旧内联已物理删除 —— 现由 data\机制-状态.js 的
      //   DATA_STATES.陆·赫斯 一条 before 规则承担（`chainMin:6` + `if:"target['集谐·干涉'] > 0"`
      //   + `add:{ final:"2 * harmBoost * 0.0012" }`），`harmBoost` 是表达式环境的通用变量。
      //   逐位等价见 73 号 §1（探针 8 组、含 harmBoost 0/25/40、0/3/6 链、有/无干涉状态）。
      //   ★ 口径边界：旧判据是「targetState 里有这个键」，新判据是「层数 > 0」——
      //    全库写【集谐·干涉】的两处（清宵心识锁定 / 集谐·偏移转换）都至少 +1 层，故等价。
      // 4C 首位属性加成已在 echoBonus 内计入（梦魇·哀声鹫 首位衍射+12%）
      // 基础攻击区（声骸固定攻击加入）
      // scale：倍率基准是生命上限/防御时，用角色面板对应值替代「攻击白值」（此时不加武器白值）
      //   生命基准 = (角色90级基础生命 + 声骸第二主条固定生命) × (1 + 声骸生命%)
      //   防御基准 = (角色90级基础防御 + 声骸固定防御) × (1 + 声骸防御% + 生效防御%)
      const cSelf = CHARS[chr] || {};
      // 景燃（v363 B1）·生命上限换算：原文两处「每 1000 点生命上限」的固定收益（1312→1212.json 共鸣回路/固有）
      //   · 共鸣回路【阳变阴合】：每 1000 生命上限 +36 攻击（上限 1800）
      //   · 固有【幽而复明】：每 1000 生命上限 +1.5% 热熔伤害加成（上限 75%）
      //   · C3【阴阳交错】（施放共鸣解放·万鬼同葬后 15s 内**替换**阳变阴合）：每 1000 生命上限 +50 攻击（上限 2500）
      //   ★ v414 迁移批 3f：**整段内联已物理删除** —— 现在由 `data\机制-状态.js` 的 `DATA_STATES.景燃`
      //   三条 `phase:"beforeHit"` 规则承担（`panel.life` + `res.yinYangUntil`）：
      //     ② 窗口内 fixAtk = min(2500, 50×单位数)、③ 窗口外 min(1800, 36×单位数)（两条都带固有 elem = min(0.75, 0.015×单位数)）、
      //     ④ C2 命火 `mult = min(25, 单位数) − 1`（= 旧内联的 `multAdd += sd.mult × (单位数−1)`，写成乘算等价）。
      //   ★ 为什么必须用 `beforeHit` 而不是 `before`：C3 的窗口是**本事件**（r1 自己那一击）写进去的，
      //     `before` 读的是命中前快照（token.snap）→ r1 自己那一击会少 1 行（差 1,000+ 攻击）。
      //   ★ 等价证据：景燃指纹 4 链 × 18 行 = 72 行 0 差异（86 号 §3）。
      const _scale = (opts && opts.scale) || sd.scale;
      const baseVal = _scale === "life" ? (((cSelf.life || 0) + (ec.flatLife || 0)) * (1 + (ec.lifePct || 0) + hpPct))
        : _scale === "def" ? (((cSelf.def || 0) + (ec.fixDef || 0)) * (1 + (ec.defPct || 0) + defPct))
          : whiteAtk;
      // ★ 生命/防御倍率的技能：基准就是生命/防御本身
      //   攻击% 与固定攻击都不参与（官方文本「造成生命上限 X% 的伤害」= 只吃生命）
      //   2026-11-08 与椰果工具箱 computeAll 逐段对撞时发现此处此前误乘 atkPct，
      //   影响 5 条生命缩放 + 17 条防御缩放技能（守岸人/白芷/穗穗/桃祈/渊武）
      const _scaledBase = (_scale === "life" || _scale === "def");
      const atk = _scaledBase ? baseVal : (baseVal * (1 + atkPct) + ec.fixAtk + fixAtkBuff);
      // ★ v386 B10 / v392 跳数 / v403 三档基准：治疗量累计（不进伤害，25 号 §8-D1）
      //   数据写法（`heal` 对象，四档可并存，按原文给的基准取用）：
      //     `flat`    固定值（原文「治疗量 1144」）
      //     `lifePct` × 生命上限（原文「+5.76% 生命」，单一来源：角色面板+声骸+HP 增益）
      //     `atkPct`  × **面板攻击**（v403 新增 —— 原文「每秒回复卜灵18%攻击的生命值」这类；此前一律算成 0）
      //     `defPct`  × 面板防御（v403 新增 —— 莫宁【谐振场】原文的 skillInfo `unit` 是「防御」）
      //   `ticks` = 原文「每 N 秒一跳 × 持续 M 秒」的跳数（白芷 延1 = 30÷3 = 10 跳）；缺字段 = 1 跳。
      //   口径：攻击/防御都取**当前面板**（含增益 buff，与伤害计算同一条 `atk` / 防御式），
      //     生命取与 `scale:"life"` 技能完全同一条算式 → 与「治疗不进伤害」不冲突，也不影响任何乘区。
      if (healLiveOf(sd, chr)) {
        const _lifeH = (((cSelf.life || 0) + (ec.flatLife || 0)) * (1 + (ec.lifePct || 0) + hpPct));
        const _defH = ((cSelf.def || 0) + (ec.fixDef || 0)) * (1 + (ec.defPct || 0) + defPct);
        // 治疗倍率的链加成（白芷 C4「频隙回响治疗倍率提升20%」）—— 数据侧声明：healChain:[{chain:4,mul:1.2}]
        // ★ v586（Wu 2026-12-04 21:46 裁定）：4C 主词条「治疗加成」**只做配装/面板展示，不乘治疗量** ——
        //   原话「做展示即可，治疗量没有会影响伤害的，只是治疗触发了会影响一些 buff 的是否触发」。
        //   ⇒ 治疗量账本（HEAL_ACC）与「治疗时」触发的 Buff 行为**一字不动**；`echoBonus().healPct`
        //     只给 `buildCfgSrc` / 原版常驻摘要 / ui-v2 面板读（唯一的「不落地」主词条，按裁定保留）。
        let _healMul = 1 + brkOf(chr).heal;
        const _hChain = ((ECHO_CONFIG[chr] || {}).chain || 0);
        for (const _hc of (sd.healChain || [])) if (_hChain >= (Number(_hc.chain) || 0)) _healMul *= (Number(_hc.mul) || 1);
        const _hTicks = Math.max(1, Math.min(60, Number(sd.heal.ticks) || 1));
        const _perTick = ((sd.heal.flat || 0)
          + (sd.heal.erPoint || 0) * panelEROf(chr, activeBuffs) * 100
          + (sd.heal.lifePct || 0) * _lifeH
          + (sd.heal.atkPct || 0) * atk
          + (sd.heal.defPct || 0) * _defH) * _healMul;
        healAccAdd(chrCN(chr), _perTick * _hTicks, _hTicks);
      }
      // 倍率区（multOverride 为输出轴中自定义的倍率，优先使用）
      // 资源层数加成（如今汐【韶光】：每层使技能倍率 +resPerPoint%）
      const _resLv = (resLayers == null || !(resLayers > 0)) ? 0 : resLayers;
      const _resAdd = (sd.resPerPoint && _resLv > 0) ? (sd.resPerPoint * _resLv * (1 + resBoost)) : 0;
      // ★ v385 B8补丁批 Q2：`opts.overrideIsBase` —— 传进来的 multOverride 当「基础倍率」用，
      //   仍然乘 (1 + 倍率乘算 multBoost)。用途：相里要 C1 的 6 段衍构模体「伤害倍率为万方法则的 8%」，
      //   万方法则倍率被 C6 放大 76% 后这 6 段要跟着放大；延奏【链式】追击要跟着 C5 的 +222%。
      //   不带该开关时行为与以前**逐位一致**（override 直接生效，不看倍率乘区）。
      const _ovBase = (multOverride != null && multOverride >= 0);
      // ★ J-117：混合协同技能按数据段逐次结算。segmentBase 是本段基础倍率，仍吃 multBoost；
      //   加性 multAdd 只在末段加一次，保证 Σ段倍率与原技能总倍率的算式一致。
      const _segBase = (opts && opts.segmentBase != null) ? Number(opts.segmentBase) : null;
      const mult = (_segBase != null
        ? (_segBase * (1 + multBoost) + (opts.segmentAddOnce ? multAdd : 0))
        : (_ovBase
          ? ((opts && opts.overrideIsBase) ? multOverride * (1 + multBoost) : multOverride)
          : (sd.mult * (1 + multBoost) + multAdd))) + _resAdd
        + (defMult > 0 ? (defMult * ((cSelf.def || 0)) / atk) * 100 : 0);
      // 增伤区（属性增伤 + 技能类型增伤 + 全伤，内部加算）
      // noBuff（如景燃「潜影」）：游戏内「不受伤害加成影响」-> 跳过增伤/加深/易伤区
      const noBuff = !!sd.noBuff;
      // 效应伤害加成：只对「该效应的技能」生效
      //   ★ v587（112 号 §7.108 P0-1 / 术语约定 §10-22 收口）：`effect:"*"` = **全部异常效应**（与 `effCap`
      //     的 v403 通配同义）。两个桶共用一条判据：本效应名那条 + 通配那条。没有 `"*"` 条目时后者恒 0 ⇒ 零行为变化。
      let effectDmg = 0;
      if (sdEffect) effectDmg = (elemAcc.effect[sdEffect] || 0) + (elemAcc.effect["*"] || 0);
      const dmgMult = noBuff ? 1 : (1 + dmg + elem + skillType + effectDmg);
      // 加深区（独立）：通用 deep；效应加深 effectdeep[该效应]（仅「技能本身带该效应」的命中，如赞妮重斩=光噪效应）；
      //   属性加深 elemdeep（仅无效应技能）；技能类型加深 skilldeep（按类型）
      let deepMult = 1 + deep;
      // 效应加深：技能有 effect 时走 effectdeep[该效应]
      //   ★ v427（D2 · gndeep 旧字段下线）：原第三条通路「旧字段 gndeep 只在 sdEffect 为『光噪效应/光噪』时并入」
      //   已删除。等价性：全库 0 个技能用短名「光噪」（`data\角色-技能.js` 实测 0 条），
      //   而带效应的 7 条技能里 6 条 `effect:"光噪效应"`（赞妮 延1/e11/z11/z12/z13/z15）+ 1 条「风蚀效应」；
      //   三条旧数据改写成 `effectdeep + effect:"光噪效应"` 后命中条件与求和顺序完全一致（见 102 号 §3）。
      let effectDeep = 0;
      if (sdEffect) {
        // ★ v587：本效应名 + `effect:"*"`（全部异常效应，见上一条注释）
        effectDeep = (elemAcc.effectdeep[sdEffect] || 0) + (elemAcc.effectdeep["*"] || 0);
      }
      if (effectDeep) deepMult = 1 + deep + effectDeep;
      else if (!sdEffect) deepMult = 1 + deep + elemdeep;  // 无效应的技能吃属性加深
      // ★ v448：这一遍是**补算循环**（主循环里 `case "skilldeep"` 的累加结果不进 deepMult —— 见下），
      //   所以它必须自己过一遍归属判据，且与主循环**同源**（`ownHit`）。
      //   漏这条 = 任何角色武器的技能加深越界加给全队（蜃影 → 赞妮 z13 1.5→1.8，比值 ×1→×1.2）。
      for (const b of activeBuffs) {
        if (!ownHit(b)) continue;
        if (b.zone === "skilldeep" && b.type && typeHit(b.type)) deepMult += zoneValOf(b);   // ★ v466：与主 switch 同一份「本击值」
      }
      if (noBuff) { deepMult = 1; }
      // 易伤区（官方「目标受到…伤害提升/加深」）：全局 + 按技能类型（b.type 存在时需匹配 sdTypes）
      // ★ v448：同一类补算循环，归属判据同源（`ownHit`）—— 否则带 type 的武器 `vuln` 同样会越界给队友。
      for (const b of activeBuffs) {
        if (!ownHit(b)) continue;
        if (b.zone === "vuln" && b.type && typeHit(b.type)) vuln += zoneValOf(b);   // ★ v466：同上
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
      //   ★ v496：防御项不再写死 1592、也不再按 `(等级+120)/220` 近似 ——
      //     改读 `data\怪物-数据.js` 的「防御(Lv) = 800×(1+0.01×(Lv−1))」（Lv100 = 1592 = 旧常量，默认态一位不动；
      //     等级≠100 时旧写法是错的，如 Lv120 旧 1736.7 / 真值 1752）。
      //     唯一出处 = `targetDefenseTerm()`（test-engine C330 与 baseline-gen 也读它，不许各自复刻公式）。
      const _charTerm = 800 + 8 * 90;
      const _defTerm = targetDefenseTerm();
      const defF = _charTerm / (_defTerm * (1 - Math.min(0.9, defIgn + _defStack)) + _charTerm);
      // 抗性区：抗性按「该段伤害属性」从目标配置里取（默认 10%），再叠加减抗 res（负值）
      const resF = Math.max(0.1, 1 - (targetResistOf(sd.elem) + res));
      // 免伤区：目标免伤（默认 0 → 恒为 1）
      const redF = 1 - targetDmgRed();
      // 最终伤害区：集谐干涉 = 谐度破坏增幅 × 0.12% × 层数（自动从 ECHO_CONFIG 取）
      const _ecfg = ECHO_CONFIG[chr] || {};
      const _hb = _hbOf(chr);   // ★ v485：与 `panel.hb` / `hbAdd` 共用同一份算式（`_hbOf`，D156）
      // 集谐干涉：官方「只有集谐响应角色吃，每点谐度破坏增幅 = 0.12% 最终伤害/层」
      //   原文（5 位响应者逐字同构）：「目标**每有一层**【集谐·干涉】效果，X 自身的每点谐度破坏增幅
      //   会使自身对该目标造成的最终伤害提升 0.12%」＋「X 在编队中时，目标的【集谐·干涉】效果的**层数上限**增加1层」
      //   ★ v596（J-87）：**伤害读「目标当前实际层数」**（夹上限），不再拿「1 + 响应者数」当层数 ——
      //     那句「1 + 响应者数」本身是**上限**（基础上限 1 + 每位响应者 +1），目标没有干涉时一层都不该吃。
      //     口径：`opts.jxCap` = 上限（runSimulation 传入）、`opts.targetState` = 目标状态、`opts.hitT` = 本事件时刻。
      //     直接调用（没有 jxCap/targetState）仍退回 `opts.jxLayers` → `ECHO_CONFIG.jxLayers` 的旧口径，不动既有探针。
      const _cJx = CHARS[chr] || {};
      let _lay = _cJx.jxResp ? (_ecfg.jxLayers || 0) : 0;
      if (opts && opts.jxLayers != null && _cJx.jxResp) _lay = opts.jxLayers;
      if (_cJx.jxResp && opts && opts.targetState && opts.jxCap != null) {
        const _jxs = opts.targetState["集谐·干涉"];
        const _jt = Number(opts.hitT) || 0;
        _lay = 0;
        if (_jxs && Number(_jxs.stacks) > 0 && (_jxs.until == null || Number(_jxs.until) > _jt)) {
          _lay = Math.min(Number(opts.jxCap), Number(_jxs.stacks));
        }
      }
      if (_lay > 0) fin += _hb * 0.0012 * _lay;
      const finalMult = noBuff ? 1 : (1 + fin);
      // ── 谐度破坏（处决）：P1b 抽到 Engine.Harm.execute，公式不变 ──
      //   ★ v430 未建模批 2：基础值不再写死 —— 按轴级输入「目标档位」查 `DATA_HARM_GAUGE.costBase`
      //     （1C=716 / 3C=2149 / 4C=10027；默认档位 4 = 旧口径 10027，862 张卡一位不动）。
      //     `sd.harmBase` 仍留作兜底（数据侧每条的 10027 是「4C 档的写法」，正常不会用到）。
      if (sd.type === "谐度破坏") {
        const _hcfg = (typeof harmCfg === "function") ? harmCfg(chr) : (ECHO_CONFIG[chr] || {});
        const _costTab = ((window.DATA_HARM_GAUGE || {}).costBase) || {};
        const _cost = (typeof axisVal === "function") ? axisVal("harmCost") : 4;
        const _harmBase = _costTab[_cost] || sd.harmBase || 10027;
        return Engine.Harm.execute({
          base: _harmBase,                 // 敌人 Cost 档：1C=716 / 3C=2149 / 4C=10027（轴级输入，默认 4C）
          lv: 90,
          res: 0.2,                        // 处决视为无属性，20% 抗性
          boost: harm + (_hcfg.harmBoost !== undefined ? _hcfg.harmBoost : 10),
          times: _hcfg.harmCount || 1,
        });
      }
      // 期望伤害（+ 附加固定伤害：官方「不受伤害加成影响」-> 不进任何乘区）
      // 伤害次数：实际伤害 = 单次伤害 × times（今汐韶光这类「倍率×次数」用；默认 1）
      const _times = (times == null || !(times > 0)) ? 1 : times;
      const oneHit = atk * (mult / 100) * dmgMult * deepMult * vulnMult * finalMult * critExp * defF * resF * redF;
      /* ★ C704（parallel/skill-data-repair）：**响应派生技能不能作为轴行直伤结算**
         ------------------------------------------------------------
         同一个技能的倍率已经由 `TL.harmStep` 的响应结算过了（唯一出处 = 数据侧 `harmResp.respSkill`），
         这里若再按直伤算一遍就是**双算**。判据同样只读 `harmResp.respSkill`（不新造第二份名单）：
         引擎用它既取响应倍率、也认「这条技能是响应派生」——「响应派生」与「手动轴行」由此区分。
         表现：直伤恒 0（`dmgVal`），账本上的原因由调用方（`computeHit`）写进 `detail.respDerived`。
         ⚠ `oneHit` 保持真值：它是「若按直伤结算会是多少」，诊断时有用，且不进任何账本。 */
      const _respOwn = _respDerivedOf(chr, sd);
      const dmgVal = _respOwn ? 0 : oneHit * _times + fixDmg;
      return { dmgVal, oneHit, times: _times, mult, atk, dmgMult, deepMult, vulnMult, finalMult, critExp, critRate, defF, resF, redF, fixDmg, types: sdTypes, castTypes: castTypes, appliedBuffIds: appliedBuffIds,
        // parallel/b：本击结算 ER（含仅本击的流响 +20%），供定向测试与诊断核对。
        er: (typeof panelEROf === "function" ? Number(panelEROf(chr)) || 0 : 1) + _hitErBonus };
    };




    // 推演：遍历时间轴，维护每个 buff 的生效窗口（同 id 只保留一条，重复触发刷新），逐段算伤害
    // 周期性后台协同（折枝墨鹤 / 坎特蕾拉水母）按【实际机制】展开：
    //   · 释放该技能后开启窗口 win 秒（默认 30）
    //   · 窗口内每有一次【有效伤害】触发，此后 burst 秒内每秒最多召唤 1 只
    //   · 总数上限 times；协同自身伤害不触发（避免无限连锁）
    // ── auto 召唤排程的唯一实现（★ v597 · 112 号 J-115b）─────────────────────────────────
    // 为什么抽出来：`auto` 派生的召唤（墨鹤 / 水母 / 雷痕）原来只写在 `expandAuto` 里 ——
    //   它跑在模拟之前、只看得见**手写轴行**。而「切人代施的延奏」是 `duetOnSwitch` 在模拟**运行中**
    //   才生成的（`sw.extra`），那条路从来没进过 `expandAuto` ⇒ 锁暝代施延1 的雷痕结构性 0 道。
    //   两处必须给出**同一张时刻表**，所以排程只留这一份；调用者只负责「门槛」：
    //     · `expandAuto`（手动延1）—— 轴级等价判据 `sd.auto.gate`（r01 后 5 秒内、期间没切人）；
    //     · `runSimulation` 的 `sw.extra`（代施延1）—— **真实** `sw.hadDuet`（切换前是否持有同奏）。
    //   门槛不再往静态轴里补猜（「同奏被队友响应」那条路静态看不见，见 `_work\parallel-lane-d.md`）。
    // 输入：
    //   chr / skillId —— 召唤源（谁施放、哪条技能；`skillId` 原样进 `srcSkill`，与手写轴行同形）
    //   t0            —— 窗口起点（= 召唤源被施放/代施的时刻）
    //   triggerTs     —— 候选触发时刻（**别的伤害事件**；本函数自己按 `t0 < t <= t0+win` 截窗，
    //                    调用者不必预筛；`auto` 派生不能当触发源 —— 原文「雷痕造成的伤害不会触发该效果」）
    // 输出：[{t, chr, skill, auto:true, srcSkill, note}]，按 t 升序；同刻时基础召唤先于 `auto.extra`。
    // 数值口径与原 `expandAuto` 内联**逐位相同**（每分钟间隔 iv、触发后 burst 秒内按 iv 步进、
    //   全局最小间隔 iv、总数上限 times + timesAdd 链加成、`auto.extra` 每 every 只追加 1 只）。
    function planAutoSummons(chr, skillId, t0, triggerTs, notePrefix) {
      const sd = skillDef(chr, skillId);
      if (!sd || !sd.auto || !sd.auto.times) return [];
      const _t00 = Number(t0) || 0;
      const iv = sd.auto.interval || 1;     // 召唤间隔（秒/只）
      const win = sd.auto.win || 30;        // 总窗口
      const burst = sd.auto.burst || 3;     // 每次触发后可持续召唤的秒数
      // 召唤数上限：原文字段 auto.times + 共鸣链加成（`timesAdd`，B8 折枝 / 坎特蕾拉）
      const _autoChain = ((ECHO_CONFIG[chr] || {}).chain || 0);
      let times = sd.auto.times;
      for (const _ta of (sd.auto.timesAdd || [])) {
        if (_autoChain >= (Number(_ta.chain) || 0)) times += Number(_ta.add) || 0;
      }
      // 触发源：窗口内、非 auto 的伤害事件（同刻不算 —— 与旧口径 `t > ev.t` 一致）
      const triggers = (triggerTs || []).filter(function (tt) { return tt > _t00 + 1e-9 && tt <= _t00 + win + 1e-9; });
      // 候选时间点：每个触发源之后 burst 秒内、按 iv 步进
      const cand = [];
      for (const tr of triggers) {
        for (let m = 1; m <= Math.floor(burst / iv + 1e-6); m++) {
          const t = +(tr + m * iv).toFixed(3);
          if (t > _t00 + win) continue;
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
        ? ((SKILLS[chr] || []).find(y => y.code === sd.auto.summon) || {}).id
        : skillId;
      const out = [];
      list.sort((a, b) => a - b);
      list.forEach((t, idx) => {
        out.push({
          t, chr: chr, skill: (tgtSid || skillId), auto: true, srcSkill: skillId,
          note: (notePrefix || "") + " · 协同第" + (idx + 1) + "次"
        });
      });
      /* ★ v592（112 号 J-119）：`auto.extra` —— **按已召唤数量追加的额外召唤**（数据声明、不认角色名）。
         `[{ chain:5, every:3, skill:"a12", why:"…" }]` = 本条 `auto` 每召唤 `every` 只，就额外召唤 1 只
         `skill`（数量 = floor(实际召唤数 / every)，链门 `chain` 起生效）。
         为什么不能写成 `rule.append`：原文（`_appfeng-cache\1105.json` mingzuo C5）是
         「共鸣解放虚实境趣**持续期间，每召唤3只墨鹤**，会额外召唤1只墨鹤进行协同攻击，能造成等同于墨鹤140%的伤害…
         该伤害不会触发召唤墨鹤的效果」—— 次数跟着**召唤数**走（21 只 ⇒ 7 只），不是一个技能事件一次。
         `list` 已按时间排好、长度 = 实际召唤数（含 `timesAdd` 的链加成、并被 `times` 上限截断）；
         额外那只落在**第 every 只被召唤的同一时刻**（同一秒），排序用稳定排序 ⇒ 同 `t` 时排在基础召唤之后。
         `skill` 指向的伤害条自己带倍率（a12 = 墨鹤 Lv10 65.21% × 140% = 91.294），本处不乘系数。 */
      if (Array.isArray(sd.auto.extra)) {
        for (const _ex of sd.auto.extra) {
          if (!_ex || !_ex.skill) continue;
          if (_autoChain < (Number(_ex.chain) || 0)) continue;
          const _exEvery = Math.max(1, Math.round(Number(_ex.every) || 3));
          const _exN = Math.floor(list.length / _exEvery);
          if (_exN <= 0) continue;
          const _exSid = ((SKILLS[chr] || []).find(y => y.code === _ex.skill) || {}).id;
          if (!_exSid) continue;
          for (let _k = 1; _k <= _exN; _k++) {
            out.push({
              t: list[_k * _exEvery - 1], chr: chr, skill: _exSid, auto: true, srcSkill: skillId,
              note: (notePrefix || "") + " · 额外" + String(_ex.name || "召唤") + "第" + _k + "只"
            });
          }
        }
      }
      out.sort((a, b) => a.t - b.t);
      return out;
    }

    // 把运行时生成的派生事件并入**同一遍**遍历的队列（★ v597 · J-115b）。
    //   `runSimulation` 的主循环是 `for (const ev of fullAxis)` —— 数组迭代器每一步重读下标，
    //   所以「插到当前事件之后、按 t 升序」的节点会被按序访问到，不必把遍历改成分段队列（改法越小越安全：
    //   既有 4000+ 张卡 / 59 位角色的时序一位不动）。
    //   `nextMap`（`nextChrMap`）同步补登记：自动行跳过、取其后第一条**其它角色**的手写行 ——
    //   与 `expandAuto` 时代的 `nextChrMap` 同口径（否则插入事件的 `next` 会变成 null，
    //   「下一位登场角色」类判据在代施臂上会与手写臂分家）。
    function spliceRuntimeEvents(axisArr, curEv, evs, nextMap) {
      let at = axisArr.indexOf(curEv) + 1;
      for (const ne of evs) {
        const _t = Number(ne.t) || 0;
        while (at < axisArr.length && (Number(axisArr[at].t) || 0) < _t - 1e-9) at++;
        // 同刻次序：派生事件排在**手写行之前**、同刻的派生事件之间保持「先来的在前」——
        //   与静态展开的顺序一致（`expandAuto` 在源技能那一行处就把派生事件 push 进 out，
        //   稳定排序后同一时刻里派生事件自然落在其后手写行之前）。两臂次序不同会让同刻的
        //   buff 可见性分家，数字虽常常相同，但那是「碰巧」，不是「同口径」。
        while (at < axisArr.length && Math.abs((Number(axisArr[at].t) || 0) - _t) <= 1e-9 && axisArr[at].auto) at++;
        axisArr.splice(at, 0, ne);
        if (nextMap) {
          for (let k = at + 1; k < axisArr.length; k++) {
            const row = axisArr[k];
            if (!row.auto && !chrSame(row.chr, ne.chr)) { nextMap.set(ne, row.chr); break; }
          }
        }
        at++;
      }
    }

    function expandAuto(axis) {
      const out = [];
      const base = axis.slice().sort((a, b) => a.t - b.t);
      for (const ev of axis) {
        out.push(ev);
        // 技能级「落地追加事件」（★ v405 迁移批 2a-2：数据驱动，引擎不再认角色名）
        //   `data\角色-技能.js` 的 `sd.followUp = [{skill, delay, note}]` —— 施放该技能后 delay 秒
        //   自动追加一次同角色的技能事件（进入 fullAxis，与手写轴行同等对待：会触发 buff、会走效应附加）。
        //   第一个用户 = 陆·赫斯 空11【判决大地裂响】：原文（1510.json 空中攻击）
        //     「一跃而下，造成衍射伤害，此伤害为普攻伤害，**落地时立即引爆日髓阵列**，并回复全部耐力」
        //     → `followUp:[{skill:"a21", delay:0.01, note:"日髓阵列引爆"}]`（a21 = 日髓阵列伤害）。
        //   与 `auto.timesAdd`（B8 折枝/坎特蕾拉）同一族：数据声明、引擎通用循环。
        const _fuSd = skillDef(ev.chr, ev.skill);
        if (_fuSd && Array.isArray(_fuSd.followUp)) {
          for (const _fu of _fuSd.followUp) {
            if (!_fu || !_fu.skill) continue;
            const _fuDelay = (_fu.delay == null) ? 0.01 : Number(_fu.delay);
            out.push({
              t: +(ev.t + _fuDelay).toFixed(3), chr: ev.chr, skill: String(_fu.skill),
              mult: (ev.coopMult == null || ev.coopMult === "" ? null : Number(ev.coopMult)),
              coopMult: (ev.coopMult == null || ev.coopMult === "" ? null : Number(ev.coopMult)),
              auto: true, _rowIdx: ev._rowIdx,
              srcSkill: String(ev.skill), note: (ev.note || "") + " · " + (_fu.note || "追加")
            });
          }
        }
        // 白芷【频隙回响】（★ v414 迁移批 3f：旧内联已物理删除 → 技能级 `repeat`，数据驱动）
        //   原文（1307 之外的 1305.json 共鸣解放·频隙回响；数值见 `data\角色-技能.js` 的 r1.mult/scale）
        //   「施放后 4 秒内每 2.5 秒对目标造成一次共鸣解放伤害」→ 本体 1 段 + 追加 3 段；
        //   mingzuo C4「【频隙回响】的段数增加 2 段」→ 追加 5 段。
        //   现在写在 `r1.repeat = [{skill:"r1", interval:2.5, window:12.5, count:3,
        //                          byChain:[{chain:4, count:5}], note:"频隙回响第{k1}段"}]`
        //   （`byChain` 的 `count` 是本批补的：段数随链变、间隔不变）。
        //   ★ 与达妮娅蚀域的差别：那条 `byChain` 换的是**间隔**，这条换的是**次数** —— 同一个键两种用法。
        // 技能级「窗口内按固定间隔重复」（★ v413 迁移批 3e：`repeat` 原语，数据驱动、引擎不认角色名）
        //   `data\角色-技能.js` 的 `sd.repeat = [{skill, interval, window, start, count, byChain, note}]`：
        //   从施放时刻 t 起、在窗口 window 秒内按 interval 秒的固定间隔**重复施放同一技能**；每一跳都是
        //   独立命中事件（进 fullAxis，与手写轴行同等对待：走 buff / 效应附加 / 次数与资源列各自口径）。
        //     · start    起始偏移（秒，缺省 0）：第 k 跳（k 从 1 起）落在 `t + start + interval × k`
        //     · count    次数。缺省 / "auto" = **窗口内排得下几次就几次**（floor((window-start)/interval)）；
        //                写数字 = 上限（仍按窗口截断）。★ 次数是「时序型机制」最容易错的地方，
        //                迁移时要么钉死数字、要么让窗口算 —— 测试必须断言次数与每一跳的时刻。
        //     · byChain  [{chain, interval}] 按共鸣链换间隔（取 ≤ 当前链数的最大门槛，与 harmResp.chainMult 同口径）
        //   第一个用户 = 达妮娅 r31【帷幕终景·幻灭之形】生成的【蚀域】（4655）：
        //     原文（`_scripts\_appfeng-cache\1211.json` 共鸣回路【天衣无缝】，逐字）
        //       「施放共鸣解放帷幕终景·幻灭之形后，生成蚀域，**持续30秒**。自身生成的蚀域同时最多存在一个。
        //        蚀域**每4秒发动1次攻击**，牵引周围的目标，对目标造成热熔伤害。该技能伤害为共鸣解放伤害。」
        //       mingzuo C4【从远方，回到远方】：「蚀域攻击间隔缩短至3秒。」
        //     → `repeat:[{skill:"r11", interval:4, byChain:[{chain:4, interval:3}], window:30,
        //                start:0, count:"auto", note:"蚀域"}]`
        //   ★ v417 迁移批 4-3（用户 2026-11-19 拍板「按原文」）：`count` 从写死的 `7` 改成 **`"auto"`**
        //     —— 0~3 链 `floor(30/4)` = **7 次**（与旧实现一位相同），4~6 链 `floor(30/3)` = **10 次**
        //     （旧实现硬编码 7 次 = 少 3 跳）。术语约定 §7「按窗口自动排满」：**次数由「窗口 ÷ 间隔」
        //     决定的机制一律写 `"auto"`**，只有「原文明确写了次数」才写数字（白芷频隙回响 3/5 段）。
        //     量化：链 4/5/6 每轮 r31 +17,782.121 直伤 / effTotal +9,286.531（85 号 §5-Q1 预测，本批实测吻合）。
        if (_fuSd && Array.isArray(_fuSd.repeat)) {
          const _rpChain = ((ECHO_CONFIG[ev.chr] || {}).chain || 0);
          for (const _rp of _fuSd.repeat) {
            if (!_rp || !_rp.skill) continue;
            let _rpIv = Number(_rp.interval) || 0;
            // ★ v414 迁移批 3f：`byChain` 现在**既能换间隔、也能换次数**（`count`）——
            //   第一个用户：白芷【频隙回响】「基础 4 段 / 4 链额外 +2 段」（段数变、间隔不变）。
            //   兼容：只写 `interval` 的老声明（达妮娅蚀域）行为一字不改。
            let _rpCount = _rp.count;
            for (const _rb of (_rp.byChain || [])) {
              if (!_rb) continue;
              if (_rpChain >= (Number(_rb.chain) || 0)) {
                if (Number(_rb.interval) > 0) _rpIv = Number(_rb.interval);
                if (_rb.count !== undefined && _rb.count !== null) _rpCount = _rb.count;
              }
            }
            if (!(_rpIv > 0)) continue;
            const _rpWin = (_rp.window == null) ? 30 : Number(_rp.window);
            const _rpOff = Number(_rp.start || 0);
            const _rpFit = Math.max(0, Math.floor((_rpWin - _rpOff) / _rpIv + 1e-9));
            const _rpN = (_rpCount == null || String(_rpCount) === "auto") ? _rpFit
              : Math.min(_rpFit, Math.max(0, Math.round(Number(_rpCount) || 0)));
            for (let k = 1; k <= _rpN; k++) {
              // ★ v414：`note` 里可以写 `{k}` / `{k1}`（第几跳 / 第几段）—— 白芷要与旧内联的
              //   「频隙回响第2段…」逐字相同（本体算第 1 段，所以从 2 起）。不含这两个占位符时原样追加「第k次」。
              const _tplNote = String(_rp.note || "重复");
              const _noteTxt = (_tplNote.indexOf("{k") >= 0)
                ? _tplNote.replace(/\{k1\}/g, String(k + 1)).replace(/\{k\}/g, String(k))
                : _tplNote + "第" + k + "次";
              out.push({
                t: +(ev.t + _rpOff + _rpIv * k).toFixed(3), chr: ev.chr, skill: String(_rp.skill), auto: true,
                srcSkill: String(ev.skill), note: (ev.note || "") + " · " + _noteTxt
              });
            }
          }
        }
        const sd = skillDef(ev.chr, ev.skill);
        if (!sd || !sd.auto || !sd.auto.times) continue;
        /* ★ v592（112 号 J-115）：`auto.gate` —— 召唤窗的**前置状态门**（数据声明、不认角色名）。
           `{ afterSkill:"r01", within:5, noSwitch:true }` =
             「本角色在这一拍之前的 within 秒内**自己**施放过 afterSkill，且两者之间没有别的角色的轴行」。
           为什么需要：锁暝【凄雨瘴雷】原文是「施放延奏技能时，**若锁暝拥有【同奏】**，队伍中在场角色造成伤害时，
           会召唤雷痕…」——同奏由她自己的共鸣解放 r01 给（`DATA_DUET.chars.锁暝.gainOn`）、持续 5 秒
           （`DATA_DUET.dur`），且**切人即被消耗**（同奏的定义：切换其他角色时持有者施放自身延奏并移除同奏）。
           `expandAuto` 跑在模拟之前、读不到 `duet.hold`，所以用这条**等价轴级判据**：
           「窗口内没有别的角色的轴行」⟺「期间没切过人」⟺「同奏没被消耗」。
           ⚠ 边界：同奏若由**队友响应同奏**那条路给出（锁暝只从 r01 获得，`gainOn` 唯一）则不成立；
           见 `_work\parallel-lane-d.md` 的仍挂项。 */
        const _ag = sd.auto.gate;
        if (_ag && _ag.afterSkill) {
          const _agW = (_ag.within == null) ? 5 : Number(_ag.within);
          const _agIx = base.indexOf(ev);
          let _agOk = false;
          for (let _ai = 0; _ai >= 0 && _ai < _agIx; _ai++) {
            const _ae = base[_ai];
            if (!_ae || !chrSame(_ae.chr, ev.chr)) continue;
            if (String(_ae.skill) !== String(_ag.afterSkill)) continue;
            if (ev.t - _ae.t > _agW + 1e-9) continue;
            if (_ag.noSwitch) {
              // 两个锚点之间出现别的角色的轴行 ⇒ 视为期间切过人、状态已被消耗
              let _sw = false;
              for (let _ai2 = 0; _ai2 < _agIx; _ai2++) {
                const _be = base[_ai2];
                if (!_be || _be.t <= _ae.t + 1e-9 || _be.t >= ev.t - 1e-9) continue;
                if (!chrSame(_be.chr, ev.chr)) { _sw = true; break; }
              }
              if (_sw) continue;
            }
            _agOk = true;
            break;
          }
          if (!_agOk) continue;
        }
        // ★ v597（J-115b）：时刻表一律交给共用排程 —— 本处只负责「门槛已过」（上面的 `_agOk`，
        //   手动延1 的轴级等价判据）。触发源 = **手写轴行**（非 auto、t 严格在延1 之后）；
        //   窗口 / 总数 / `auto.extra` 的截断都在 `planAutoSummons` 里，与代施臂同一份代码。
        const _trigAll = [];
        for (const _be of base) {
          if (_be === ev || _be.auto) continue;
          _trigAll.push(Number(_be.t) || 0);
        }
        for (const _aev of planAutoSummons(ev.chr, ev.skill, Number(ev.t) || 0, _trigAll, ev.note || "")) out.push(_aev);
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

    // ============================================================
    // v369【双键统一】canonKey(x) —— 配置键的唯一归一化入口
    // ------------------------------------------------------------
    // 为什么要有它：同一个角色历史上会有两套键 ——
    //   `data\角色-面板.js` 的 DATA_CHARS 用拼音键（zan/fei/shou/chun/lok/jin/qing/da/mo/zhe，10 个），
    //   其余 50 个角色只以中文名为键（CHAR_DB.k / DATA_SKILLS_DB / BUFFS[].chr 都是中文名）。
    //   ensureChar 全量注册后，那 10 个角色会再多出一条中文键（ECHO_CONFIG / CHARS 各一份），
    //   而面板按轴行 key 读、共鸣链判定按 BUFFS[].chr（拼音）读 → 同角色同技能能差到 2 倍且不报错。
    //
    // 口径（唯一）：
    //   · canonKey(x)：拼音键 → 原样返回；中文名 → 返回对应的拼音键；两者都没有（50 个角色）→ 原样返回。
    //     **所有「配置对象 / 武器 / 声骸精配」的读写都必须走它**（ECHO_CONFIG 与 CHARS 的 Proxy 已经内置）。
    //   · 中文名只用于两件事：界面显示（chrCN）、数据声明表的键（DATA_STATES / CHAR_MODES /
    //     MANUAL_HINTS / DUET / SHIELD_GRANT 一律中文名，由 chrCN 归一）。
    //   · 轴行、存档、内置方案里的键**不变**（用户存档不坏）；SAVE_VER 不升（存储格式没变）。
    // 实现细节：映射表从 window.DATA_CHARS 建（静态数据，不依赖 CHARS 是否已注册），
    //   加 typeof 守卫是因为 Proxy 的 trap 可能在 CHAR_DB 赋值前就被调用（TDZ）。
    // ============================================================
    let _KEY_PY2CN = null, _KEY_CN2PY = null;
    function _keyMaps() {
      if (_KEY_PY2CN) return;
      _KEY_PY2CN = {}; _KEY_CN2PY = {};
      const DC = (typeof window !== "undefined" && window.DATA_CHARS) || null;
      if (!DC) return;
      for (const k in DC) {
        const nm = DC[k] && DC[k].name;
        if (!nm) continue;
        _KEY_PY2CN[k] = nm;
        if (!_KEY_CN2PY[nm]) _KEY_CN2PY[nm] = k;   // 中文名 → 拼音键（一名一键；重名的取第一个）
      }
    }
    function canonKey(x) {
      if (!x) return x;
      if (x === "*") return "*";
      if (typeof x !== "string") return x;
      _keyMaps();
      if (_KEY_PY2CN[x]) return x;              // 已是拼音键
      if (_KEY_CN2PY[x]) return _KEY_CN2PY[x];  // 中文名 → 拼音键
      return x;                                  // 只有中文键的角色：原样
    }
    // 读取角色的声骸/面板配置（唯一读点）：ECHO_CONFIG 本身已带 canonKey，这里只是让调用点更好读
    function echoCfg(chr) {
      return ECHO_CONFIG[chr] || {};
    }

    // ===== TL：时间轴编排（P3a 起步；后续逐步把调度器/账本搬进来） =====
    window.TL = window.TL || {};
    // ★ v596（J-126 绯雪登场位）：**本拍在场者**的模块级只读视图 —— 与 `_hitOpts.onfieldChr` **同一份值**，
    //   由 `runSimulation` 每事件写一次（`TL.setOnfield`）、模拟结束后复位成 `undefined`。
    //   为什么要它：效应伤害的加成/加深收集点（`effBoostOf` / `effFinalOf`）在 TL 闭包里，
    //   拿不到 `runSimulation` 的局部 `_hitOpts`；而「目标受到【霜冻效应】伤害加深」这类条目
    //   必须在**结算那一拍**读到在场者（附加即结算 ⇒ 结算与写入同一拍）。
    //   三态语义：`undefined` = 没有该值（退回旧口径）/ `null` = 本拍明确无人 / 其它 = 在场者原值。
    TL._onfieldChr = undefined;
    TL.setOnfield = function (chr) { TL._onfieldChr = chr; };
    // 常驻 buff（dur>=999）预加载：从轴起点即生效，但仍校验链数 / 套装
    TL.preloadBuffs = function (allBuffs, axisChrs, axisCNs, buffMap) {
      var n = 0;
      for (var i = 0; i < allBuffs.length; i++) {
        var b = allBuffs[i];
        var inAxis = (b.chr === "*") || axisChrs.has(b.chr) || axisCNs.has(chrCN(b.chr));
        if (b.needFlag || b.cond) continue;   // 条件链：不预加载，等轴行判定（数值条件 / 勾选「满足」）
        if (b.dur >= 999 && !b.once && inAxis && !b.skills) {
          // v369：链数/套装判定按 buff 归属角色的配置读 —— 走 canonKey（数据里 10 个角色写的是拼音键）
          // ★ v478（112 号 J-35）：这两句与 `Engine.Buff.isActive` **同源**（`Engine.Buff.cfgOf`）——
          //   旧写法读 `echoCfg(b.chr)`，通配条目（`chr:"*"`）恒读到 `{}` ⇒ 链门恒假、套装门恒不符
          //   ⇒ 常驻通配套装条目**从不预加载**（本批探针实测：`wjltzy_p5a`/`ylhc_p2` 预加载条数都是 0）。
          //   它们靠 `triggerBuffs` 每事件兜底（`skill:"任意"`），所以数字本来就没变，但这是「写了没人读」的第 2 处。
          if (b.chain) {
            var _pk = Engine.Buff.cfgOf(b);
            var c1 = _pk ? echoCfg(_pk) : {};
            if ((c1.chain || 0) < b.chain) continue;
          }
          if (b.fromSet) {
            if (b.chr === "*") {
              // 与 `isActive` 的 `chr:"*"` 套装分支同一句话：**队里有人穿这套**（`wear:true` 的「本人穿」在触发遍判）
              var _anySet = false;
              axisChrs.forEach(function (cc) { if (!_anySet && echoCfg(cc).set === b.fromSet) _anySet = true; });
              if (!_anySet) continue;
            } else {
              var c2 = echoCfg(b.chainOf || b.chr); if (c2.set !== b.fromSet) continue;
            }
          }
          // ★ v481（D276）：**id 模板条目**（`{chr}`，v472 起的通用套装写法）的预加载 —— 按**受益者**各预一条。
          //   此前预加载只会 `buffMap.set(b.id, …)`（原样写模板 id）⇒ 带模板的常驻条目会在账本里留下
          //   `xxx_{chr}` 这种未展开的假 id。既有模板条目全是 dur<999（rslg/ckml/xgcf/chenri/yongzhu/xlls
          //   各 6~15 秒）⇒ 这条分支是**纯增量**；第一个用户 = v481 的通配套装门 `nybs_own_{chr}`（dur 999）。
          //   实例化与 `TL.triggerBuffs` **同源**（`buffIdOf` 唯一出处）；`wear:true` 的「本人穿」在预加载
          //   这一刻就判得清（配置全场固定）⇒ 每人一条、各带自己的 `instOf`（`selfSetOwnedBy` 的归属来源）。
          if (typeof b.id === "string" && b.id.indexOf("{chr}") >= 0) {
            axisChrs.forEach(function (cc) {
              if (b.wear && !Engine.Buff.wearsSet(echoCfg, cc, b.fromSet)) return;
              var _tid = buffIdOf(b, cc);
              if (buffMap.has(_tid)) return;
              buffMap.set(_tid, Object.assign({}, b, {
                id: _tid, instOf: chrCN(cc),
                name: String(b.name == null ? "" : b.name).split("{chr}").join(String(chrCN(cc) || "")),
                start: 0, end: 1e4,
              }));
              n++;
            });
            continue;
          }
          buffMap.set(b.id, Object.assign({}, b, { start: 0, end: 1e4 }));
          n++;
        }
      }
      return n;
    };
    // 触发 buff：该技能触发的 buff 从当前时刻起生效 dur 秒；同 id 重复触发则刷新窗口
    // 返回本次新开/刷新的条数（供账本统计）
    // ★ v566（J-73 案例 A）：**静态条目的开窗 / 续窗**唯一出处 —— 早判（`TL.triggerBuffs`）与晚判
    //   （`TL.lateTrig`）共用这一段。为什么抽出来：两份逐字相同的写法迟早各自漂移（26 号 D204 同族教训），
    //   而 C518 的源码锚正是钉「`ext` 三本账只在**一处**重置」—— 复制一份会让那条锚点变成假绿。
    //   口径与 v433/v482 一字不差：窗内 → 只把 end 往后顶（不动 `extN/extFrom/extLast`）；
    //   过期 → 重开（`ext` 三本账按「新一次激活」清零）；没有 → 新建。
    function _openStaticWin(b, ev, buffMap, winS, winE) {
      var existed = buffMap.get(b.id);
      if (existed) {
        if (ev.t <= existed.end) { existed.end = Math.max(existed.end, winE); }
        else {
          existed.start = winS; existed.end = winE;
          if (existed.ext) { existed.extN = 0; existed.extFrom = ev.t; existed.extLast = null; }
        }
      } else {
        var _nb0 = Object.assign({}, b, { start: winS, end: winE });
        if (b.ext) { _nb0.extN = 0; _nb0.extFrom = ev.t; _nb0.extLast = null; }
        buffMap.set(b.id, _nb0);
      }
      return buffMap.get(b.id);
    }
    // ★ parallel/u（C656）：`offOnLeave:true` 的最小轴级在场/离场判据。
    //   轴行 `chr` 就是登场信息；自动派命中不是换人，沿用上一行动行留下的在场者。
    //   只删除「实际受益人不在场」的窗，不新增任何动作/事件，也不改变既有 `untilLeave` 的返回时闭合口径。
    TL.offOnLeaveStep = function (buffMap, onfieldChr) {
      if (!buffMap || !buffMap.size) return 0;
      let n = 0;
      for (const [id, b] of [...buffMap]) {
        if (!b || !b.offOnLeave) continue;
        const list = b.forChr ? (Array.isArray(b.forChr) ? b.forChr : [b.forChr]) : [b.owner || b.chr];
        // ★ parallel/ls2（C673）：`offOnLeave:"afterEnter"` —— **收件人登场之后**才算离场。
        //   为什么需要（`"true"` 那一档表达不了）：延奏【蒙太奇】的声骸半边原文是「下一个登场角色声骸技能伤害
        //   加深50%，持续14秒。**切换至其他角色**…时，该效果提前结束。」—— 收件人是**下一位**登场者，
        //   在她登场之前，授权者（洛瑟菈）留在场上**不是**「切换至其他角色」；而 `forNext` 窗在触发当拍
        //   就已经把 `forChr` 记成那一位 ⇒ 布尔档会在「延1 之后洛瑟菈还有自己的行」的轴上**立刻删窗**
        //   （实测形状：`延1@0.5 → 洛瑟菈 a21@2 → 西格莉卡 a11@8`）。
        //   判据：收件人出现过（`_enter`）之前，允许 `b.chr || b.owner`（= 授权者）继续在场；她一旦登场，
        //   再被换走就按旧口径删。旧档（`true`）**一位不变**（没写这个字符串的条目走原分支）。
        if (onfieldChr && list.some(function (c) { return chrSame(c, onfieldChr); })) {
          if (b.offOnLeave === "afterEnter") b._enter = true;
          continue;
        }
        if (b.offOnLeave === "afterEnter" && !b._enter && onfieldChr && chrSame(b.chr || b.owner, onfieldChr)) continue;
        buffMap.delete(id);
        n++;
      }
      return n;
    };
    TL.triggerBuffs = function (ev, allBuffs, buffMap, ctx) {
      // ★ v585（112 号 J-112）：「协同攻击**命中**敌人且暴击时…」这类**命中触发**的条目 ——
      //   允许 **协同命中**（`sd.coop` 的 auto 事件）进来，但**只放行声明了 `onCoopHit` 的条目**；
      //   其余 auto 命中（墨鹤以外的一切协同/后台派生）照旧一律不触发（`if (ev.auto) return 0` 的守卫保留语义）。
      //   为什么需要：`expandAuto` 生成的协同命中是 `auto:true`，而本函数原先第一行就 return 0 ⇒
      //   「命中时」类条目在数据里根本无从表达（v584 §1.1 实测）。
      //   ★ v589（112 号 §7.111）：**「协同命中」= `sd.coop`，与 `auto` 无关**。v585 把这一格写成
      //     `_autoCoop`（只认 auto+coop），是因为当时全库只有折枝 `a11` 一条 coop、而它恰好是 auto 派生命中；
      //     本批补齐同族标注后，**六条协同命中里五条是手写轴行/追加命中**（维里奈 `r2` / 渊武 `e11` /
      //     忌炎 `延1` / 心 `r02` / 白芷 `r1` / 莫特斐 `r11`），若仍按 auto 判，它们永远开不了窗 ——
      //     而原文「协同攻击命中敌人且暴击时」并没有「必须是自动派生」这层限定。
      //     改法只换判据、不动口径：① auto 命中照旧只放行 `sd.coop`（其余 auto 一条都不许触发）；
      //     ② `onCoopHit` 条目改认「本事件施放的技能是 coop 技能」（auto 与否都在内）。
      var _evCoop = false;
      {
        var _sdCoop = (typeof skillDef === "function") ? (skillDef(ev.chr, ev.skill) || null) : null;
        _evCoop = !!(ev.coopOverride != null ? ev.coopOverride : (_sdCoop && _sdCoop.coop));
      }
      var _autoCoop = false;
      if (ev.auto) {
        if (!_evCoop) return 0;
        _autoCoop = true;
      }
      var n = 0;
      // ★ v381（P1）：`erConv` = 「按施放者面板共鸣效率换算」的条目（守岸人星域双暴）。
      //   换算必须在**本轮全部 zone:"er" 条目都进 buffMap 之后**做 —— 固有【自我引力】+10% ER 与星域双暴
      //   由同一个技能触发，第一遍循环里谁先谁后取决于数据数组顺序，所以先记 id、循环结束统一算。
      var _erConvIds = [];
      // ★ v392：持续治疗跳数（白芷 延1「每 3 秒 1 跳 × 30 秒」= 10 跳）——
      //   「治疗时」触发的条目（如隐世回光/星构寻辉）该在**整段治疗期间**都成立，
      //   只算 1 跳会让长窗口的「每次治疗」类效果少覆盖 9 跳的时间。口径：窗口起点 = 首跳、
      //   终点 = 末跳 + 条目自身时长（逐跳刷新等效覆盖，不重复叠条数）。
      var _evSd = (typeof skillDef === "function") ? (skillDef(ev.chr, ev.skill) || null) : null;
      var _hSpan = null;
      // ★ v500（112 号 J-49）：链门治好才谈跳数窗（`healLiveOf` 与其它四个读点同源）
      var _evHeal = (typeof healLiveOf === "function") ? healLiveOf(_evSd, ev.chr) : (_evSd && _evSd.heal);
      if (_evHeal && typeof _evHeal === "object") {
        var _hTk = Math.max(1, Math.min(60, Number(_evHeal.ticks) || 1));
        if (_hTk > 1) {
          var _hPer = Math.max(0.1, Number(_evHeal.per) || 3);
          _hSpan = { first: _hPer, last: _hPer * _hTk, ticks: _hTk };
        }
      }
      for (var i = 0; i < allBuffs.length; i++) {
        var b = allBuffs[i];
        // ★ J-117：混合技能逐协同段补触发时，只跑 onCoopHit，避免把本施放的非协同 buff 重复开窗。
        //   ★ J-121（parallel/m）：**段级协同追加段**走同一条（`_coopSegActive` → 本函数的 `_segmentCoopOnly` 分支）。
        if (ev._segmentCoopOnly && !b.onCoopHit) continue;
        // ★ v585：协同命中只驱动 `onCoopHit` 条目（其余条目在 auto 事件里一条都不许开窗）；
        //   反过来，`onCoopHit` 条目**只认协同命中**（普通施放不开窗 —— 原文的触发源就是「协同攻击命中」）。
        //   ★ v589：判据从 `_autoCoop` 换成 `_evCoop`（= `sd.coop`，见本函数开头）——
        //     手写轴行的协同命中（维里奈 r2 / 渊武 e11 / …）同样是「协同攻击命中」，照样开窗。
        if (_autoCoop && !b.onCoopHit) continue;
        if (b.onCoopHit && !_evCoop) continue;
        if (ev._offBuffIds && ev._offBuffIds.indexOf(b.id) >= 0) continue;   // v356 三态：强制不触发
        // ★ v472（套装条目通用化）：**id 模板按受益者实例化**（唯一出处 `buffIdOf()`，D156）。
        //   `wear:true` 的条目在 `isActive` 里已经保证「施放者本人穿了这套」⇒ 此刻 `{chr}` = 受益者本人，
        //   展开后的 id 与「逐穿戴者复制条目」的 id **逐字相同** ⇒ 卡网 `buffIds`、窗口、账本全部逐位等价。
        //   ⚠ 展开必须在 `_offBuffIds` 判定之后、`isActive` 之前，并且**两种写法都要认**
        //     （关闭开关可能写模板原文，也可能写展开后的实名）。
        var _bidTpl = (typeof buffIdOf === "function") ? buffIdOf(b, ev.chr) : b.id;
        if (_bidTpl !== b.id || b.forCaster || b.onCoopHit || b.probWin) {
          if (ev._offBuffIds && ev._offBuffIds.indexOf(_bidTpl) >= 0) continue;
          // ★ v474（112 号 J-31）：**实例归属**在这里记一次（与 id 实例化同一个地方、同一时刻）。
          //   `instOf` = 开这条窗的施放者；命中遍由 `Engine.Buff.selfSetOwnedBy()` 要求它 == 受益者本人
          //   （否则同队两人穿同一套时 B 能吃到 A 的窗）。只给带 id 模板的条目记 —— 无模板的条目
          //   全库共用一份窗、实例归属无从区分，保持旧语义（v472 §8.1 另批）。
          //   ★ v571：`forCaster` 条目**即便没有 id 模板也记** `instOf`（受益面 = 开窗那一刻的施放者，
          //   判据在 `Engine.Buff.benefitOf` 的 `forCaster` 分支；不记 = 该条恒 off，见清宵 C4）。
          //   ★ v589（112 号 §7.111）：`onCoopHit` / `probWin` 条目**也记** —— 协同命中类条目要能回答
          //   「这条窗是谁的协同命中开的」，`probWinP` 只用**开窗者自己的**协同暴击率折算概率
          //   （否则同队另一个协同角色（维里奈/莫特斐…）的暴击会白抬折枝那扇窗的 P，属错归属）。
          b = Object.assign({}, b, { id: _bidTpl, instOf: chrCN(ev.chr) });
        }
        // ★ v392 条件列：带 cond 且本行（或顶部条件条）填了数值 → 按数值判定（满足即触发）；
        //   带 needFlag 的条目没填 → 回落勾「满足」；**只有 cond、没有 needFlag** = 严格数值门，
        //   不能被其它机制留下的通用 flag 误触发（parallel/b：穗穗烟岚）。
        if (b.cond && !b.needFlag && Engine.Cond.gate(b, ev.cond) !== true) continue;
        if (b.needFlag && !ev.flag && Engine.Cond.gate(b, ev.cond) !== true) continue;
        var act = Engine.Buff.isActive(b, {
          ev: ev, axisChrs: ctx.axisChrs, targetState: ctx.targetState,
          appliedEffects: ctx.appliedEffects, cfg: ctx.cfg,
          // ★ v480（112 号 J-36）：状态门的读值口原样透传（唯一接线点 = runSimulation）
          resOf: ctx.resOf
        });
        if (!act.on) continue;
        var _nextAt = null;
        if (b.forNext) {                       // 只给「下一个登场角色」
          var _nx = ctx.nextChr || null;
          if (b.requireSkill) {
            // ★ J-47：可选收件人门槛；窗口从匹配的那次登场起算，普通上场不得提前受益。
            var _nextEv = ctx.nextEvent ? ctx.nextEvent(b.requireSkill) : null;
            if (!_nextEv) continue;
            _nx = _nextEv.chr;
            _nextAt = _nextEv.t;
          }
          if (!_nx) continue;
          b = Object.assign({}, b, { forChr: _nx });
        }
        // 治疗跳数 → 治疗触发的条目把窗口拉到最后一跳（其余条目一位不变）
        var _winS = _nextAt == null ? ev.t : _nextAt, _winE = _winS + b.dur;
        if (_hSpan && !b.once && Engine.Cond.trigByHeal(b)) {
          _winS = ev.t + _hSpan.first;
          _winE = ev.t + _hSpan.last + b.dur;
        }
        if (b.once) {
          if (buffMap.has(b.id)) continue;
          buffMap.set(b.id, Object.assign({}, b, { start: _winS, end: _winS }));
          n++; continue;
        }
        // ★ v566：开窗/续窗的唯一出处（与晚判 `TL.lateTrig` 同一段，见 `_openStaticWin`）
        _openStaticWin(b, ev, buffMap, _winS, _winE);
        if (b.erConv) _erConvIds.push(b.id);
        n++;
      }
      // ★ v433 未建模批 4（103 号 A11）：**窗口延长**原语（`buff[].extend`）—— 通用、不认角色名。
      //   原文（诸方玄枢谐振，`mc.appfeng.com/json/weapon/21040016.json`，逐字见 53 号 §2.4）：
      //     「施放共鸣解放时，自身共鸣解放伤害加成提升 48%，持续 8 秒；**施放共鸣技能时，该效果延长 5 秒，
      //      最多可延长 3 次**。」→ 数据写 `extend:{cast:"共鸣技能", plus:5, max:3}`。
      //   口径：① 只在**效果还在窗口内**时延长（过期了就没有「延长」可言）；
      //         ② 每个对象自带 `extN`（本次激活已延长几次），`max` 用满后不再延长 —— 上限 8+15 = 23 秒；
      //         ③ 「施放类型」用技能自己的 `castTypes`（缺省回落伤害类型），与 `when.cast` 同一口径（D133）。
      //         ④ 位置：主循环**之后** —— 本轮刚触发的窗口不该被自己延长（共鸣解放那一下不是共鸣技能）。
      if (buffMap.size) {
        var _extCast = (_evSd && _evSd.castTypes && _evSd.castTypes.length)
          ? _evSd.castTypes : [String((_evSd && _evSd.type) || "")];
        for (var _ebx of buffMap.values()) {
          if (!_ebx.ext) continue;
          if (ev._segmentCoopOnly) continue;   // J-117：协同段补触发不重复延长本施放的窗口
          /* ★ v482（112 号 J-37）：三个 **opt-in** 收窄 + 一个「伤害类型」口径 —— 不写就与 v433 的武器口径
             （只认施放类型、不带归属/自延长/ICD）**逐位相同**，所以既有 `诸方玄枢` 那条一个数字都没动。
             · `own:true`   只有**受益者本人**造成这类伤害才延长（归属判据与 v474 同源：`instOf` + `chrSame`）。
                            原文「**角色**造成共鸣解放伤害时」的主语 = 持有该效果的人，队友的共鸣解放不该续她的窗。
             · `noSelf:true` **开窗/重开那一击不自延长**（原文「该效果**持续期间**…时，将延长4秒」）。
                            v433 靠「ext 循环在主循环**之后**」挡住过同一件事，但那只对「开窗技能 ≠ 延长技能」成立
                            （武器：开窗=共鸣解放、延长=共鸣技能）；本条的延长触发与开窗是**同一个技能**
                            ⇒ 只靠位置挡不住（会立刻 6 秒变 10 秒 = 系统性多算），必须显式记 `extFrom`。
             · `icd:0.5`    原文「每0.5秒可触发1次」；判据与规则侧 ICD 逐字同源 `(ev.t - extLast) < icd`，
                            **不加任何 epsilon**（D221：时序型比较照抄既有档位）。
             · `kind:"dmg"` 触发面按「伤害类型 ∪ 施放类型」判（与 `isActive` 的 `skill:"<类型词>"` 同一句，D233）；
                            缺省仍只认施放类型（武器那条原文写的是「**施放**共鸣技能时」）。
             ⚠ 为什么不复用 `isActive`：它按**单条 buff**判定（还带链门/状态门/套装门），而这里是「任何一条带 ext
               的窗」的通用循环；只把「类型词 → 本次命中的类型集合」这两行照抄过来，判据本身是同一条（D233）。 */
          if (_ebx.ext.own && !chrSame(_ebx.instOf || _ebx.chr, ev.chr)) continue;
          if (_ebx.ext.noSelf && _ebx.extFrom != null && !(ev.t > _ebx.extFrom)) continue;
          var _extTypes = (_ebx.ext.kind === "dmg" && _evSd)
            ? Array.from(new Set(((_evSd.types && _evSd.types.length) ? _evSd.types : [_evSd.type]).concat(_evSd.castTypes || [])))
            : _extCast;
          var _wantCast = Array.isArray(_ebx.ext.cast) ? _ebx.ext.cast : [_ebx.ext.cast];
          var _castHit = false;
          for (var _wc = 0; _wc < _wantCast.length; _wc++) {
            if (_extTypes.indexOf(String(_wantCast[_wc])) >= 0) { _castHit = true; break; }
          }
          if (!_castHit) continue;
          if (ev.t < _ebx.start || ev.t > _ebx.end) continue;
          var _extN = Number(_ebx.extN || 0);
          if (_extN >= Number(_ebx.ext.max || 0)) continue;
          var _extIcd = Number(_ebx.ext.icd || 0);
          if (_extIcd > 0 && _ebx.extLast != null && (ev.t - _ebx.extLast) < _extIcd) continue;
          _ebx.end += Number(_ebx.ext.plus || 0);
          _ebx.extN = _extN + 1;
          if (_extIcd > 0) _ebx.extLast = ev.t;
          n++;
        }
      }
      // ★ v381：`erConv` 换算（按原文「每 X% 共鸣效率换算 Y%，上限 Z%」）——
      //   ER 口径唯一来源是 panelEROf()（基础 100% + 武器副词条 + 声骸副词条 + 套装/`zone:"er"` 增益 + 手动值）；
      //   ER 超过上限所需时由 min(cap) 自然封顶，将来 ER 再涨（实机 250% 以上）也不会算错，不写死数值。
      for (var _ei = 0; _ei < _erConvIds.length; _ei++) {
        var _eb = buffMap.get(_erConvIds[_ei]);
        if (!_eb || !_eb.erConv) continue;
        // ★ v466（112 号 J-25）：**换算主体 = 本条 buff 的施放者**（`ev.chr`）。
        //   旧写法是 `_eb.who || _eb.chr` —— 那是**数据里写死的角色**，于是通配套装条目（`chr:"*"`）
        //   走这条路 `panelEROf("*")` 恒 100%，门槛型套装（「共鸣效率达到250%后…」）只能靠**绑死角色**
        //   才读得到面板 ER ⇒ 换别人穿这套 = 0 收益（v463 的已知漏算面，D229）。
        //   现在主体跟着**本次施放的施放者**走；`ev.chr` 缺省（预加载 / 探针调用）才退回 `who || chr`。
        //   ★ 但**自身型套装条目**（`chr:"*"` + fromSet）在这里**没有唯一主体**：队里谁穿都可能吃到，
        //     两个人穿则面板 ER 不同。拿施放者凑会更糟（非穿戴者一施放就把值冲成他/她的 ⇒ 穿戴者丢掉
        //     这 30%，等于把漏算换成另一种错）⇒ 这类条目在此**跳过**，由 `Engine.Damage.hit` 按
        //     「受益者本人」换算（`selfSetOnly()` + `erConvValue()`，与这里同一份公式）。
        if (selfSetOnly(_eb)) continue;
        var _subj = _eb.erConvOwner || ((ev && ev.chr && ev.chr !== "*") ? ev.chr : (_eb.who || _eb.chr));
        var _erPct = (typeof panelEROf === "function")
          ? panelEROf(_subj, Array.from(buffMap.values())) * 100
          : 100;
        if (!isFinite(_erPct)) continue;
        var _cv = _eb.erConv;
        // ★ v401（迁移批 2-4）：`erConv.base`（可选）= 「超过多少共鸣效率才开始算」的门槛，缺省 0 = 老口径一位不变。
        //   为什么需要：莫宁 r11【临界协议】原文是「共鸣效率**大于 100% 时，每超过 1%** 的共鸣效率…」——
        //   必须扣掉 100% 的基数；守岸人星域那条是「每 0.2% 全算」，不填 base 就是旧行为。
        // ★ v466：换算式子抽成模块级 `erConvValue()`（与命中遍同源），本处只喂主体面板值。
        var _newVal = erConvValue(_erPct, _cv);
        _eb.value = _newVal;
        if (_eb.nameTpl) {
          // ★ v401：nameTpl 支持小数位写法 `{v:1}` / `{er:0}`（缺省仍是 2 位）——
          //   用例：莫宁临界协议内联原来是 `(v*100).toFixed(1)` + `(er).toFixed(0)`，
          //   搬进数据表要做到**逐字同名**（指纹行会比对 buff 名），所以格式必须能写出来。
          _eb.name = String(_eb.nameTpl)
            .replace(/\{(v|er):(\d)\}/g, function (_m, _k, _d) {
              return (_k === "v" ? _newVal * 100 : _erPct).toFixed(Number(_d));
            })
            .replace(/\{v\}/g, (_newVal * 100).toFixed(2))
            .replace(/\{er\}/g, _erPct.toFixed(2));
        }
      }
      return n;
    };
    // ★ v566（J-73 案例 A）：**晚判 pass** —— 「本事件**真的**附加了 X」也要能触发 `onAny:"effect:X"` 的条目。
    // ------------------------------------------------------------
    // 为什么非要有这一道（时序是结构性的，不是口径问题）：
    //   · `_evAttach` 每个事件开头被 `Mech.attachClear()` 清空；
    //   · 本事件的真实附加**全部发生在 `TL.triggerBuffs` 之后** —— 环境补层 `Mech.floor`、
    //     `pre`/`preAny` 的 `target` 步、`TL.applyEffects`；
    //   · 而 `triggerBuffs` 必须早于 `nowActive` 快照（D149 契约）⇒ 早判那一遍**读不到本拍的账**。
    //   ⇒ 在 `Mech.afterEffects` 之后、主伤害之前再判一遍；命中就按**同一套窗口写法**开窗。
    //   `onAny:"effect:"` / `offset:` 仍把新窗补进本击 `nowActive`；`realAttach` 族从下一击起生效（C651）。
    // 口径（三条，缺一条就会误开）：
    //   ① 只认**本事件真实附加账**（`Mech.attachOf()`）：`by` 空串 = 施放者本人，非空 = 那一笔的**声明者**
    //      （floor 写声明者）—— 与条目持有者不同就不算 ⇒「队友附加不开持有者的窗」；
    //   ② 只认 `effect:` 这一族：`offset:` 的「目标身上还在」是另一套语义（武器偏移批单独量）；
    //   ③ 归属门/链门/套装门/条件门**全部复用 `Engine.Buff.isActive`**，本函数零重复判据。
    // ⚠ 窗口写法与 `triggerBuffs` 的非 `once` 分支逐行同源；`once` / 治疗跳数窗 / `ext` 三条不进这一道
    //   （全库没有 `onAny:effect:` 的条目用它们 —— 将来要用先在这里补齐，别指望它「顺便」生效）。
    // ⚠ 只影响**直伤读取面**（`nowActive` 里的乘区条目）：本事件的 DOT / 主动结算 / `effCap` 已在上游跑完
    //   —— 本批唯一消费者（永远的启明星 S5 = 共鸣解放无视防御/抗性）不读那些面；谁要读，得把本道往前挪
    //   并重新量顺序（登记在 112 号 §7.87）。
    TL.lateTrig = function (ev, allBuffs, buffMap, nowActive, ctx) {
      ctx = ctx || {};
      if (!ev || ev.auto || ev.skipBuffs) return 0;
      if (!window.Mech || !Mech.attachOf) return 0;
      const ra = Mech.attachOf(ctx.attachFrom || 0);    // 本事件真实附加账（可只读追加段新增的一段）
      // 两个来源合并成一张「本事件真的附加了什么」的表：
      //   ① `_evAttach`（`Mech.attachOf()`）= 环境补层 / `target` 步 / 引擎侧 `attachPush`（P4），带**归属**；
      //   ② `appliedNow`（`TL.applyEffects` 的实跑清单）= 技能自带的 `applyEffect`，被 ICD / 链门 / 模态门
      //      / `skipEffects` 挡掉的施放**什么都不记** ⇒ 这一份就是「真的落到了目标上」的唯一证据面。
      //   ⚠ 只有 ① 带归属（`by`）；② 的附着者 = 本次施放者本人，故写空串（与 `_applyTargetStep` 缺省同口径）。
      const _apFrom = Math.max(0, Number(ctx && ctx.appliedFrom) || 0);
      const _apList = (ctx && ctx.appliedNow) ? ctx.appliedNow.slice(_apFrom) : null;
      const _names = (ra && ra.names) ? ra.names.slice() : [];
      const _by = (ra && ra.by) ? ra.by.slice() : [];
      if (_apList) {
        for (let k = 0; k < _apList.length; k++) { _names.push(String(_apList[k])); _by.push(""); }
      }
      if (!_names.length) return 0;
      const _real = { names: _names, by: _by };
      let n = 0;
      for (let i = 0; i < allBuffs.length; i++) {
        let b = allBuffs[i];
        // ★ v569：`realAttach` 条目（`onEffect` 族，无 `onAny`）也走这一道 —— 它们的窗口只能由晚判开。
        if (!b || !b.dur) continue;
        const _isRealAttach = !!(b.onEffect && b.realAttach);
        // parallel/p：第二道只补 realAttach；非 realAttach 的 onAny/offset 仍只走原晚判。
        if (ctx.realAttachOnly && !_isRealAttach) continue;
        let hasEff = false;
        if (b.onAny && b.onAny.length) {
          for (let k = 0; k < b.onAny.length; k++) {
            // ★ v567：`offset:` 也在这一道（它同样只认真实附加账，早判读不到本拍的账）
            const _sp = String(b.onAny[k] || "");
            if (_sp.indexOf("effect:") === 0 || _sp.indexOf("offset:") === 0) { hasEff = true; break; }
          }
        }
        if (!hasEff && !(b.onEffect && b.realAttach)) continue;
        if (ev._offBuffIds && ev._offBuffIds.indexOf(b.id) >= 0) continue;   // 三态「强制不触发」：本行关掉就别开
        // id 模板实例化 + 实例归属：与 `triggerBuffs` 同一处口径（`buffIdOf` 唯一出处）
        //   ★ v571：`forCaster` 条目即便无模板也记 `instOf`（与早判同一条口径，缺它 = 该条恒 off）
        const _bid = (typeof buffIdOf === "function") ? buffIdOf(b, ev.chr) : b.id;
        // 同一事件两道共用已处理集合：原晚判已成功开过的条目不再补开，避免双开/重复续窗。
        if (_isRealAttach && ctx.realAttachDone && ctx.realAttachDone.has(_bid)) continue;
        if (_bid !== b.id || b.forCaster) {
          if (ev._offBuffIds && ev._offBuffIds.indexOf(_bid) >= 0) continue;
          b = Object.assign({}, b, { id: _bid, instOf: chrCN(ev.chr) });
        }
        const act = Engine.Buff.isActive(b, {
          ev: ev, axisChrs: ctx.axisChrs, targetState: ctx.targetState,
          appliedEffects: ctx.appliedEffects, cfg: ctx.cfg, resOf: ctx.resOf,
          evAttach: _real,                                // ★ 这一条 = 本道与早判的唯一差别
        });
        if (!act.on) continue;
        if (_isRealAttach && ctx.realAttachDone) ctx.realAttachDone.add(_bid);
        const _ws = ev.t, _we = ev.t + Number(b.dur);
        // 开窗/续窗走**唯一出处**（与早判同一段 `_openStaticWin`）—— 窗内只顶 end、过期才重开
        const cur = _openStaticWin(b, ev, buffMap, _ws, _we);
        // ★ 并行第一波集成（lane-a `realAttach` × lane-b `erConv`）：`realAttach` 条目只能在**晚判**开窗
        //   （早判 `TL.triggerBuffs` 读不到本拍的附加账），而 `erConv` 的换算循环挂在早判的 `_erConvIds` 上
        //   ⇒ 这类条目拿不到换算值：`value` 停在数据里的 0（命中遍 `zoneValOf` 虽按同一份 `erConvValue`
        //   现算、伤害数字对，但账本/面板会显示 0）。这里补算，主体口径与早判/命中遍一致
        //   （`erConvOwner` → 施放者 → 条目归属）；自身型套装条目（`selfSetOnly`）仍留给命中遍按受益者算。
        if (cur && b.erConv && !selfSetOnly(b)) {
          const _subj = b.erConvOwner || ((ev && ev.chr && ev.chr !== "*") ? ev.chr : (b.who || b.chr));
          const _erPct = (typeof panelEROf === "function")
            ? panelEROf(_subj, Array.from(buffMap.values())) * 100 : 100;
          if (isFinite(_erPct)) cur.value = erConvValue(_erPct, b.erConv);
        }
        // 原晚判的 onAny/offset 仍本击吃；realAttach 新窗从下一击起生效（C651）。
        if (cur && ev.t >= cur.start && ev.t <= cur.end && !cur.gated
            && !(ctx.deferNow || (ctx.realAttachNextHit && _isRealAttach))
            && !(ev._offBuffIds && ev._offBuffIds.indexOf(cur.id) >= 0)
            && !nowActive.some(function (x) { return x.id === cur.id; })) {
          nowActive.push(cur);
        }
        n++;
      }
      return n;
    };
    // 效应 DOT 结算：返回本步结算的伤害与明细（层数变化由 dotTicks 内部处理）
    TL.dotStep = function (ev, targetState, nowActive, opts) {
      var dmgSum = 0, details = [], ownMap = null;
      // ★ parallel/dotowner（C694）：**每一跳的逐角色归属**从这里交给账本（`pushEff` 的第 6 参）——
      //   只在「这一个效应的当前层数全部由同一名角色附加」时可归属（`_effOwnOf` 的唯一读口）；
      //   多来源 / 没账本 / 账本与层数对不上 ⇒ `by` 空 = 归属不明 ⇒ 消费者（穗穗 C2）不触发，
      //   由 `Mech.effectDamage` 把这一笔登记进「归属不明」簿（**不猜**，98 号 §33.1 的原话）。
      // ★ v418 迁移批 4-4（26 号 §4.28 D101）：`opts.mods` = 声明式**效应结算修饰**（`Mech.settleMods`）
      //   `{ <效应名>: { noDecay, crit } }` —— 每个效应各用自己那一份（旧的 `opts.noDecay` 是全局开关，
      //   会把「不扣层」误给到别的效应上；`opts.noDecay` 仍保留以兼容旧调用）。
      var _mods = (opts && opts.mods) || null;
      for (var n in targetState) {
        var _mod = _mods ? (_mods[n] || null) : null;
        // ★ parallel/dotowner（C694）：归属必须在 `dotTicks` **之前**读 —— 它会在循环里扣层（光噪 −1 / 电磁减半）
        //   甚至把层数清零（`own` 随之作废），之后再读会把「单一来源的最后一跳」误判成归属不明。
        var _ownD = _effOwnOf(targetState[n]);
        var ticks = dotTicks(targetState, n, ev.t || 0, _mods ? { noDecay: !!(_mod && _mod.noDecay) } : opts);
        if (!ticks.length) continue;
        if (!ownMap) ownMap = {};
        ownMap[n] = _ownD;
        var lv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
        var boost = effBoostOf(nowActive, n);
        // ★ v371【电磁爆发】官方原文：「【电磁爆发】可提升下一次【电磁效应】触发的伤害，触发后移除【电磁爆发】」
        //   → 只喂给「本次结算的第一跳」；一条步长里若跨了多跳，后续跳不再吃，结算完立刻清零。
        //   ★ v394：提升值是公式内的 (1+0.1m)（EFFECT_F_MULT / ELEC_BURST_GAIN_PER_STACK），
        //   不再走 multScale 的整体乘算 —— 后者是 v371 的占位写法。
        var _bN = burstStacks(targetState, n);
        var _bMult = _bN > 0 ? (1 + ELEC_BURST_GAIN_PER_STACK * _bN) : 1;
        var _crit = (_mod && _mod.crit > 1) ? _mod.crit : 1;      // v418：可暴击 → 期望倍率（1 + 暴率 × (暴伤−1)）
        for (var i = 0; i < ticks.length; i++) {
          var _bForTick = (i === 0 && _bN > 0) ? _bN : 0;   // 第 9 参：本跳携带的【电磁爆发】层数
          var d = effectHitDamage(n, ticks[i], lv, null, null, boost, 0, 1, _bForTick);
          if (_crit > 1) d *= _crit;
          dmgSum += d;
          var _dt = { t: ev.t || 0, name: n, stacks: ticks[i], ticks: 1, dmg: d, boost: boost };
          if (_crit > 1) _dt.critMult = _crit;
          if (i === 0 && _bN > 0) { _dt.burstStacks = _bN; _dt.burstMult = _bMult; }
          details.push(_dt);
        }
        if (_bN > 0) {
          burstConsume(targetState, n, ev.t || 0);
          // ★ parallel/ssrest（C690）：「**消耗【电磁爆发】层数**」的一条真实来源 ——
          //   官方原文「【电磁爆发】可提升下一次【电磁效应】触发的伤害，**触发后移除**【电磁爆发】」
          //   ＋心共鸣回路「**消耗**目标全部的【电磁爆发】层数」⇒ 两条都是「消耗」而不是「到期」。
          if (window.Mech && Mech.noteEffConsume) Mech.noteEffConsume("电磁爆发", _bN, (ev && ev.chr) || "", "dotTick");
        }
      }
      return { dmg: dmgSum, details: details, own: ownMap };
    };

    // 偏谐：处决 -> 偏移转干涉 -> 震谐/骇破响应（8s CD）
    //   ★ v553（J-109）：第 6 个参数 `mechMap` = 本场声明的状态表（只读）——
    //     `harmCrit`（震谐响应的固定暴击）要按**应答者自己的链数/模态**判，只有这张表里有。
    TL.harmStep = function (sd, ev, targetState, axisChrs, nowActive, mechMap) {
      if (sd.type !== "谐度破坏") return { dmg: 0, details: [], jxInterfere: 0 };
      var dmgSum = 0, details = [];
      var jxInterfere = 0;   // ★ v517：本次处决是否把【集谐·偏移】转成了【集谐·干涉】
      var now = ev.t || 0;
      for (var off in OFFSET_MECH) {
        var st = targetState[off];
        if (!st || !(st.stacks > 0)) continue;
        var inter = OFFSET_MECH[off].toInterfere;
        targetState[off] = { stacks: 0, until: now };
        targetState[inter] = { stacks: 1, until: now + OFFSET_MECH[off].dur, interfere: true };
        if (inter === "集谐·干涉") jxInterfere = 1;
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
              if (_b.zone !== "harm") continue;
              /* ★ v478（112 号 J-35 同批抓到的真事故）：这一行原来只判 `zone === "harm"`，
                 **没有受益面判据** ⇒ 每个响应角色都会累加**所有** zone:harm 的 value。
                 修前看不见：`lbk_hb30` 是 `chr:"丽贝卡"`，而它的触发面要求「事件主体 = 丽贝卡」，
                 露西的轴里它从不开窗 ⇒ 进不了 nowActive。通配化之后它会在露西轴开窗 ⇒ 露西的
                 骇破响应白吃 30 点（58,182.376350 → 74,050.297172 = ×1.272727 = 1.4/1.1）。
                 现在与 `Engine.Damage.hit` 同一份判据（D156/D182：受益面只许有一个出处）。 */
              if (!Engine.Buff.benefitOf(_b, c)) continue;
              hb += _b.value;   // 全队谐度破坏增幅（琳奈/丽贝卡等）
            }
            var kind = (inter === "骇破·干涉") ? "hack" : "harm";
            var mult = (hr[kind] != null) ? hr[kind] : (hr.mult || 0);
            /* ★ parallel/skill-data-repair（C704）：**响应派生技能（`harmResp.respSkill`）＝ 响应伤害的倍率段来源**
               ------------------------------------------------------------
               原文依据：露西【骇破响应·数据崩解】官方 1511.json skill[2] `array[9] = "1094.19%+68.39%*4"`
               ⇒ 5 段、合计 1367.75%（`data\角色-技能.js` 的 `c01` 已按官方逐段入库）。
               为什么不再用 `hack:12`：12 是官方未公开等级表时的**占位基数**（29 号报告登记），
               而 `c01` 是官方 Lv10 的真值 ⇒ 同一响应只许结算一次，两套数值不能并存（否则双算）。
               唯一出处：倍率段直接读**技能库**（`skillDef(...).hitMults` = 数据侧 `hits`），不在这里抄第二份。
               不声明 `respSkill` 的角色（丽贝卡/爱弥斯/琳奈/莫宁）一位不动 —— 仍走 `hack`/`mult` 单发口径。
               `_mulScale` = 链门（C3 ×1.65）与旁路乘区（harmMult）的**乘法累积**：单发路径照旧乘进 `mult`，
               逐段路径乘在每段上（同一根基数、同一乘法位置）。 */
            var _respSegs = _respSegsOf(c, hr);
            var _mulScale = 1;
            // ★ v404 迁移批 2a-1：数据侧「按共鸣链放大响应倍率」—— `harmResp.chainMult = { "3": 1.65 }`
            //   （取 ≤ 当前链数的最大门槛；不认角色名，任何响应倍率随链条目都能用）。
            //   首位用户：露西 C3【数据崩解】（1511.json mingzuo C3 逐字「骇破响应·数据崩解的伤害倍率提升 65%」）。
            //   ⚠ 为什么落数据侧而不是 DATA_STATES：`Mech.harm` 在响应**结算之后**跑，改不了倍率
            //   （26 号 §4.14 D46）。倍率基数自 **C704** 起是**官方真值**（露西 `harmResp.respSkill = "c01"`，
            //   1511.json `1094.19%+68.39%*4`；`hack = 12` 的占位已物理删除），
            //   这里只按原文的 +65% 缩放它，不另造绝对数值。
            if (hr.chainMult) {
              var _hl = (ECHO_CONFIG[c] || {}), _hlCh = _hl.chain || 0, _hlBest = null;
              for (var _hk in hr.chainMult) {
                var _hkn = Number(_hk);
                if (_hlCh >= _hkn && (_hlBest === null || _hkn > _hlBest)) _hlBest = _hkn;
              }
              if (_hlBest !== null) {
                mult = mult * (Number(hr.chainMult[_hlBest]) || 1);
                _mulScale *= (Number(hr.chainMult[_hlBest]) || 1);
              }
            }
            /* ★ v497（J-8 批2）：**`zone:"harmMult"` = 骇破/震谐响应的「倍率提升」旁路乘区**
               ------------------------------------------------------------
               原文依据（露西【进程破解】= 1511.json 固有）：【网络后门】「全伤害加深10%，**骇破伤害倍率提升10%**」，
               满 2 层再各 +5%。「倍率提升」不是「伤害加深」⇒ 不能落 `deep`，也不能落上面的 `harm`
               （那是**谐度破坏增幅点数**，加在 `hb` 上、进 `harmResponseDamage` 的增幅项，语义不同）。
               落法与 C3【数据崩解】的 `chainMult` **同一根基数、同一乘法位置**：`mult *= (1 + Σ value)`。
               受益面判据与上面 `zone:"harm"` 循环**同一份**（`Engine.Buff.benefitOf` —— D156/D182：
               受益面只许有一个出处，v478 就是这里漏了判据才让露西白吃丽贝卡的 30 点）。
               ★ 乘区词表登记：`data\枚举-乘区.js` 的 `sideChannel`（写在 buff 表里、由本函数读）。
               默认态：没有任何条目声明 `harmMult` ⇒ 本循环 0 次、`_hm = 0` ⇒ 数字一位不动。 */
            var _hm = 0;
            for (var _mbi = 0; _mbi < (nowActive || []).length; _mbi++) {
              var _mbb = nowActive[_mbi];
              if (!_mbb || _mbb.zone !== "harmMult") continue;
              if (!Engine.Buff.benefitOf(_mbb, c)) continue;
              _hm += Number(_mbb.value) || 0;
            }
            if (_hm) { mult = mult * (1 + _hm); _mulScale *= (1 + _hm); }
            /* 单发（旧口径） vs 逐段（`respSkill`）：两者的乘区顺序完全一致 ——
               `harmResponseDamage(mult)` 对 `mult` 是**线性**的
               （BASE × mult × defF × resF × (1+0.01·hb) × (1−目标减伤)），
               所以逐段求和与合计乘一次在数学上等价（只有浮点尾数差异）。
               段明细进 `details[].segs`（账本仍是一条 `骇破响应·<角色>`，合计口径与下游消费者形状不变）。 */
            var d, _segOut = null;
            if (_respSegs) {
              _segOut = [];
              d = 0;
              for (var _si = 0; _si < _respSegs.length; _si++) {
                // 数据侧 `hits` 是百分比（1094.19 = 1094.19%）；`harmResponseDamage` 的 mult 是「倍率/100」
                var _sdv = harmResponseDamage((Number(_respSegs[_si]) || 0) / 100 * _mulScale, 90, null, null, hb);
                _segOut.push(_sdv);
                d += _sdv;
              }
            } else {
              d = harmResponseDamage(mult, 90, null, null, hb);
            }
            /* ★ v553（J-109）：**`DATA_STATES[x].harmCrit` = 本人震谐响应的「固定暴击」**
               ------------------------------------------------------------
               原文（1210.json mingzuo[5]）：「处于共鸣模态·震谐时，**爱弥斯的震谐伤害**可暴击，
                 暴击固定为80%，暴击伤害固定为275%。」
               ★ 「震谐伤害」= **震谐响应伤害**（项目既有裁定：v525 / 112 号 J-95 —— 那一臂的主语就是
                 `harmStep` 的应答者 `details[].chr`）；不是 e31 追加段（那是普通直伤段，另有面板暴击）。
               ★ 主语「**爱弥斯的**」⇒ 只按**应答者自己**的声明生效：`st.def.harmCrit` 只看该应答者的状态表，
                 队友（琳奈/莫宁）的响应一分不动（C599④ 守着）。
               ★ 口径与 `settleMod.crit` 同源：`mods` 里存的是**期望倍率数字**、不看 `CRIT_MODE`
                 ⇒ 1 + 0.80×(2.75−1) = **2.40**（登记：全暴击模式下仍是期望值）。
               ★ 默认态：没有任何角色声明 `harmCrit` ⇒ `_hmc = 1` ⇒ 现网一位不动。 */
            var _hmc = 1;
            {
              var _hcSt = mechMap ? mechMap.get(chrCN(c)) : null;
              var _hc = _hcSt && _hcSt.def && _hcSt.def.harmCrit;
              if (_hc && inter === (_hc.interfere || "震谐·干涉")
                && (!_hc.mode || ((typeof modeOfChr === "function" && _hcSt && _hcSt.key) ? (modeOfChr(_hcSt.key) || "") : "") === _hc.mode)
                && _hcSt.chain >= (_hc.chainMin == null ? 0 : _hc.chainMin)) {
                var _hr = Number(_hc.rate) || 0, _hd = Number(_hc.dmg) || 1;
                if (_hr > 0 && _hd > 1) _hmc = 1 + _hr * (_hd - 1);
              }
            }
            if (_hmc > 1) {
              d = d * _hmc;
              if (_segOut) for (var _si2 = 0; _si2 < _segOut.length; _si2++) _segOut[_si2] *= _hmc;
            }
            dmgSum += d;
            details.push({ t: now, name: (inter === "骇破·干涉" ? "骇破响应·" : "震谐响应·") + ((CHARS[c] || {}).name || c), stacks: 1, ticks: 1, dmg: d, harm: true, kind: inter, chr: c, critMult: (_hmc > 1 ? _hmc : undefined),
              // ★ C704：`respSkill` 路径附带逐段明细（账本仍是一条，合计口径不变）
              respSkill: (_respSegs ? hr.respSkill : undefined), segs: (_segOut || undefined) });
            //   ★ v525（J-95）：`chr` = **应答者**的 key —— 原文「队伍中的角色…造成震谐伤害时」的主语是**打伤害的那个人**
            //     （应答者），不是施放谐度破坏的人；规则侧按它做「每名角色仅可触发1次」的去重（`stamp.list`）。
          });
        }
      }
      return { dmg: dmgSum, details: details, jxInterfere: jxInterfere };
    };
    // 挂效应：技能级 eff 优先，其次角色级 effects；满层按 burst/clearsOnMax 结算
    //   返回 {dmg, details, burst}：burst = 本次「电磁效应满层溢出」新增的【电磁爆发】层数（v371）
    // ★ v521（J-84 达妮娅部分）：偏移的「同一技能同一目标 N 秒 1 次」窗口表 ——
    //   挂在 `targetState` 的**非枚举**属性上：不进 `JSON.stringify`（指纹行 / 诊断面板 / `stateSnap` 都看不见），
    //   也不参与任何比较；一次模拟一个 `targetState`，所以窗口天然按「场」重置。
    function _offIcdMapOf(ts) {
      if (!ts) return Object.create(null);
      if (!Object.prototype.hasOwnProperty.call(ts, "__offIcd")) {
        Object.defineProperty(ts, "__offIcd", {
          value: Object.create(null), enumerable: false, writable: true, configurable: true,
        });
      }
      return ts.__offIcd;
    }
    // ★ v523：技能级窗口（`sd.attachIcd`）用另一张表 —— 与角色级 `offsetIcd` 的键空间分开，互不污染。
    function _atIcdMapOf(ts) {
      if (!ts) return Object.create(null);
      if (!Object.prototype.hasOwnProperty.call(ts, "__atIcd")) {
        Object.defineProperty(ts, "__atIcd", {
          value: Object.create(null), enumerable: false, writable: true, configurable: true,
        });
      }
      return ts.__atIcd;
    }
    // U-01：把赞妮「光噪附加即结算并转烈阳余烬」收成单一转换器。
    //   applyEffects 与命中内 target 步共用，避免同一句机制在两处各写一遍、读数分叉。
    //   返回 null = 没有转换器 / 不是光噪 / 当前 0 层；否则 {dmg, details}。
    TL.convertEffectNow = function (eff, ev, targetState, nowActive, mechMap) {
      if (eff !== "光噪效应" || !mechMap || !window.Mech || !Mech.convertOf) return null;
      const conv = Mech.convertOf(mechMap, eff);
      if (!conv || !targetState[eff] || targetState[eff].stacks <= 0) return null;
      const st = targetState[eff].stacks;
      const lv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
      const boost = effBoostOf(nowActive, eff, ev.chr);
      const dmg = effectHitDamage(eff, st, lv, null, null, boost, 0);
      const details = [{ t: ev.t || 0, name: eff, stacks: st, ticks: 1, dmg: dmg, boost: boost, convert: true }];
      Mech.effectAdd(mechMap, ev.t || 0, eff, st, targetState, null);
      targetState[eff].stacks = 0;
      targetState[eff].until = ev.t || 0;
      targetState[eff].nextTick = null;
      // ★ parallel/ssrest（C690）：「**消耗**效应层数」的一条真实来源 —— 原文（赞妮共鸣回路）
      //   「立刻结算全部层数伤害并**转化为**相同层数的【烈阳余烬】」：层数被搬走、换成了别的东西
      //   ⇒ 与「到期清零」「满层自动清零」区分开（那两句官方用「移除」）。归属 = 声明者（`conv.by`）。
      if (window.Mech && Mech.noteEffConsume) Mech.noteEffConsume(eff, st, (conv && conv.by) || (ev && ev.chr) || "", "convert");
      return { dmg: dmg, details: details };
    };
    TL.applyEffects = function (sd, ev, targetState, appliedEffects, teamHasQX, effCap, nowActive, mechMap, teamHasFX, hooksExt) {
      var dmgSum = 0, details = [], burstTotal = 0;
      var list = [];
      // ★ v403：绯雪在队 → 「附加霜渐」改写为「附加霜冻」（原文见 SHUANGFROST 注释块）
      var _fxOn = !!(teamHasFX && shuangfrostOn());
      var _sfNoted = {};   // 同一次 event 内同名效应只跑一次 effectNotice（一次附加 N 层 != N 次触发）

      // effectMode：技能自带效应只在指定【共鸣模态】下才附加（心的电磁效应只在电磁模态；原文见 1311.json 共鸣回路）
      var _effGate = !sd.effectMode || (typeof modeOfChr === "function" && modeOfChr(ev.chr) === sd.effectMode);
      // ★ v528（J-94-d）：**技能级附加门槛** —— 与 v375 的 `applyChainMin` 并列的第二道门，且两道门从本批起
      //   管**本次施放的全部附加**（偏移 + 效应）：
      //   · `applyChainMin`（v375，卡提希娅 C3「附加 2 层风蚀」只在 3 链起）—— 改前**只判 applyEffect 分支**，
      //     偏移是**无条件** `list.push`；爱弥斯 C3 的四条重击技能正是这么误附加的（`applyOffset` 裸写）。
      //   · `applyResMin`（v528 新增）—— 该技能的附加只在**轴行「资源」列 ≥ N** 时才有。第一个用户 =
      //     爱弥斯 C3「处于**即刻响应**状态，施放重击·爱弥斯/重击·机兵时…附加」。状态本体未建模，
      //     沿用 C1 已登记的同一口径（`data\机制-修正.js`：轴行「资源」列 > 0 = 处于即刻响应）⇒ `resMin:1`。
      //   ★ 零影响证明（改前实测）：全库 `applyChainMin` 使用者 6 条（漂泊者-导电 r1 ／ 卡提希娅
      //     a15/z21/空22/e31/r1）**都不带 `applyOffset` / `offsetMode` / `offsetModeIn` / `eff`**；
      //     `applyResMin` 全库 **0 处**。C580③④ 守着这两件事（登记≠消音）。
      var _chOk = !sd.applyChainMin || ((((ECHO_CONFIG[ev.chr] || {}).chain) || 0) >= sd.applyChainMin);
      var _resOk = !sd.applyResMin || ((Number(ev.res) || 0) >= sd.applyResMin);
      var _attOk = _chOk && _resOk;
      if (_effGate && _attOk) {
        if (sd.eff) list.push([sd.eff, sd.applyStacks || 1]);
        // ★ v433（103 号 A26）：效应名统一走 `applyEffectOf(sd)` —— 技能可以声明 `applyEffectAlt`
        //   （夏空·交响诗·主音「绿 = 风蚀 / 黄 = 光噪」，由轴级输入 `xkMain` 二选一）
        var _aeTgt = applyEffectOf(sd);
        if (_aeTgt) list.push([_aeTgt, sd.applyStacks || 1]);
      }
      if (sd.applyOffset && _attOk) list.push([sd.applyOffset, 1]);
      // 琳奈：光致变染按「共鸣模态」附加 震谐/集谐·偏移（官方：两种偏移均持续 25 秒）
      if (sd.offsetMode && _attOk) {
        var _md = (typeof modeOfChr === "function") ? modeOfChr(ev.chr) : "震谐";
        list.push([(_md === "集谐") ? "集谐·偏移" : "震谐·偏移", 1]);
      }
      // v364 B2：只在指定模态下附加对应偏移（达妮娅：共鸣模态·集谐 → 【集谐·偏移】，
      //   原文 1211.json 共鸣回路「处于共鸣模态·集谐时，以下技能造成伤害时可为目标附加【集谐·偏移】」
      //   —— 聚爆模态下不能附加，所以不能用琳奈那种「二选一」的 offsetMode）
      if (sd.offsetModeIn && _attOk) {
        var _mdIn = (typeof modeOfChr === "function") ? modeOfChr(ev.chr) : "";
        if (_mdIn === sd.offsetModeIn) list.push([sd.offsetModeIn + "·偏移", 1]);
      }
      var ce = (CHARS[ev.chr] && CHARS[ev.chr].effects) || [];
      for (var i = 0; i < ce.length; i++) list.push([ce[i], 1]);
      // 菲比：只有明确写了的技能才叠光噪（a12/a13/a14 等普攻不叠）
      //   ★ v378 B6 声明化 / ★ v397 迁移批 1：旧内联（按 legacyOn("菲比") 卡口那段）已物理删除 ——
      //     现在只走下面 DATA_STATES.菲比 的 `on:"effects"` 声明（_declEff），附加顺序不变。
      // ★ v378 B6：声明式附加效应（通用，不认角色名）—— `on:"effects"` + `say:{effect, stacks}`
      if (mechMap && window.Mech && Mech.effects) {
        var _declEff = Mech.effects(mechMap, ev, sd, ev.t || 0) || [];
        for (var _de = 0; _de < _declEff.length; _de++) list.push([_declEff[_de][0], _declEff[_de][1]]);
      }
      // ★ v516：**偏移类「每次施放对同一目标只附加一次」**（清宵 `1413.json` skill[9]「清宵技能造成伤害后，
      //   对目标附加【集谐·偏移】，**每次技能对同一目标只能触发1次**」；达妮娅 `1211.json` 同族条款
      //   「同一技能同一目标 2 秒 1 次」的可判部分）——
      //   同一次施放里可能有**多个来源**都指向同一条偏移（角色级 `CHARS[].effects` ／ 技能 `applyOffset` ／
      //   `offsetMode`/`offsetModeIn` ／ 声明式 `on:"effects"` 的 `say`），它们必须**合成 1 次**；
      //   而「再次施放」是**新的一个事件**（新轴行 / 新追加命中）⇒ 照常再附加、窗口照常刷新。
      //   ★ 判据边界：只去重**偏移**（`OFFSET_MECH` 的键 —— 1 层状态，重复附加只会把同一个窗口重复刷新），
      //     **异常效应**（霜渐/光噪/虚湮…）是**层数**模型，一次施放里多来源各附加 N 层是合法的
      //     （洛瑟菈【胶卷】一次追加 2 次霜渐），不许并。
      var _offDone = {};
      // ★ v524（J-94-a）：**本次事件真的落进目标状态**的附加名（给规则的 `when.appliedReal` 用）。
      //   与 `appliedEffects`（整场累计的 Set）不同：这里是**逐事件**的 —— 被「同事件去重(v516)」
      //   「2 秒/3 秒窗口(v521/v523)」挡掉的施放**什么都不记**，所以规则不会在「没附加」的施放上凭空点亮。
      var _appliedNow = [];
      // ★ v521（J-84 达妮娅部分）：**偏移的「同一技能对同一目标 N 秒内只能触发1次」** ——
      //   原文 1211.json skill[2] 共鸣回路·共鸣模态·集谐：「以下技能造成伤害时，可为目标附加【集谐·偏移】，
      //   刷新目标【集谐·干涉】的持续时间，**同一技能对同一目标2秒内只能触发1次**。」
      //   窗口值由**数据侧**声明（`DATA_CHARS[<键>].offsetIcd`，达妮娅 = 2；爱弥斯同族 3 秒留后续批）。
      //   · 键 = 施放者 + **技能 code**（原文是「同一**技能**」；不同技能各算各的，所以 a04@1s + a14@2s 仍是两次）；
      //   · 作用面 = 本次施放的**全部偏移**（四个来源同一技能同一拍，本来就该一起被挡）；
      //   · 存储 = `targetState` 上一个**非枚举**属性（`__offIcd`）⇒ 不进指纹行/诊断 JSON，天然随一次模拟重置；
      //   · 没声明 `offsetIcd` 的角色（含清宵）**一位不变** —— 她的原文只有「每次技能对同一目标只能触发1次」，
      //     没有时间窗口（v516 已按「每次施放一次」落地）。
      var _offIcd = Number((CHARS[ev.chr] || {}).offsetIcd) || 0;
      if (_offIcd > 0 && targetState) {
        var _offSk = String((sd && sd.code) || ev.skill || "");
        var _offMap = _offIcdMapOf(targetState);
        var _offKey = String(ev.chr) + "|" + _offSk;
        var _offNow = ev.t || 0;
        var _offLast = _offMap[_offKey];
        if (_offLast != null && (_offNow - _offLast) < _offIcd) {
          // 窗口内再次施放同一技能 ⇒ 本次施放**不附加偏移**（其余效应照旧；≠ 「已附加」，账本也不记）
          list = list.filter(function (x) { return !OFFSET_MECH[x[0]]; });
        } else {
          _offMap[_offKey] = _offNow;
        }
      }
      // ★ v523（J-91 爱弥斯部分）：**技能级「同一技能同一目标 N 秒 1 次」** —— 管**本次施放的全部附加**
      //   （偏移 **和** 异常效应），与上面 v521 的**角色级** `offsetIcd` 是两套，各管各的原文句，不能互相顶替：
      //   达妮娅的 2 秒句只说「附加【集谐·偏移】、刷新干涉」⇒ 只吃偏移；爱弥斯 1210.json skill[2] 那句是
      //   「以下技能造成伤害时，可为目标附加【震谐·偏移】/【聚爆效应】，同一技能对同一目标3秒内只能触发1次」
      //   ⇒ **两条模态分支共用同一个 3 秒窗口**（同一技能同一拍只会走一条分支，所以按 (施放者, 技能) 记时即可）。
      //   · 声明在**技能**上（`DATA_SKILLS_DB[<角色>][i].attachIcd = 3`）：窗口只属于这一句原文，不外溢到别的技能；
      //   · 被挡时本次施放的附加**一个都不落**（这些技能的「附加」就是那一句的全部产物）；
      //   · 窗口表另用非枚举属性 `__atIcd`（与 `__offIcd` 分开，两套窗口互不干扰）。
      var _atIcd = Number((sd && sd.attachIcd) || 0);
      if (_atIcd > 0 && targetState) {
        var _atSk = String((sd && sd.code) || ev.skill || "");
        var _atMap = _atIcdMapOf(targetState);
        var _atKey = String(ev.chr) + "|" + _atSk;
        var _atNow = ev.t || 0;
        var _atLast = _atMap[_atKey];
        if (_atLast != null && (_atNow - _atLast) < _atIcd) {
          list = [];   // 窗口内再次施放同一技能 ⇒ 本次施放不附加（偏移/效应都不落；账本也不记）
        } else {
          _atMap[_atKey] = _atNow;
        }
      }
      for (var k = 0; k < list.length; k++) {
        var eff = list[k][0], n = list[k][1];
        // ★ v403：霜冻替换（原文「绯雪处于编队时…对目标附加【霜渐效应】时，改为附加【霜冻效应】」）
        //   `appliedEffects` 两个名字都记（霜冻「可同时视为霜渐」→ 霜渐类套装/武器触发照旧成立）。
        var _origEff = eff;
        if (eff === "霜渐效应" && _fxOn) { appliedEffects.add(eff); _appliedNow.push(eff); eff = "霜冻效应"; }
        if (OFFSET_MECH[eff]) {
          // v516：同一次施放里同一条偏移只落一次 —— 第二个来源**连「已附加」也不重复记**
          //   （`appliedEffects` 是 Set，成员本来就只有一份；这里提前返回只是为了把「附加次数」钉成 1）
          if (_offDone[eff]) continue;
          _offDone[eff] = 1;
          appliedEffects.add(eff);
          _appliedNow.push(eff);
          targetState[eff] = { stacks: 1, until: (ev.t || 0) + (OFFSET_MECH[eff].offsetDur || 1e4), offset: true };
          // ★ v522（J-91 达妮娅部分）：**附加偏移时刷新已有【集谐·干涉】的持续时间**。
          //   原文 1211.json skill[2] 共鸣模态·集谐：「以下技能造成伤害时，可为目标附加【集谐·偏移】，
          //   **刷新目标【集谐·干涉】的持续时间**，同一技能对同一目标2秒内只能触发1次。」
          //   三条口径（都写在判据里，缺一条就是错）：
          //   ① **只刷新、不新建**：目标身上没有干涉（或层数为 0）⇒ 什么都不做 —— 干涉只能由【谐度破坏】转出来；
          //   ② **不改层数**：`stacks` 一位不动，只把 `until` 推到 `t + 干涉自身的持续`（`OFFSET_MECH[偏移].dur`，集谐 = 30 秒）；
          //   ③ **必须真的附加了偏移**：本分支只在偏移**未被**「同事件去重(v516)/2 秒窗口(v521)」挡掉时才会走到
          //      ⇒ 被挡住的那次施放既不加偏移、也不刷新（C574⑤ 守着）。
          //   谁有这条能力由数据声明：`DATA_CHARS[<键>].offsetRefresh = "<干涉名>"`（达妮娅 = 集谐·干涉）。
          var _offRf = (CHARS[ev.chr] || {}).offsetRefresh;
          if (_offRf && OFFSET_MECH[eff].toInterfere === _offRf) {
            var _rfSt = targetState[_offRf];
            if (_rfSt && (_rfSt.stacks || 0) > 0) {
              _rfSt.until = (ev.t || 0) + (OFFSET_MECH[eff].dur || 0);
            }
          }
          continue;
        }
        appliedEffects.add(eff);
        _appliedNow.push(eff);
        // ★ v375 B5：「满层后再附加 → 立即结算一次」窗口（通用，不认角色名）
        //   数据里出现 `{ zone:"effectSettle", effect:"<效应名>", team:true, dur:N }` 时启用：
        //   附加前该效应**已经在层数上限**、本次又附加 → 立即按当前层数结算一次，且**不移除层数**
        //   （与赞妮「光噪附加即结算」的区别：那条清零并转烈阳余烬，这条只结算）。
        //   第一个用户：卡提希娅 C6「30 秒内队伍中的角色对【风蚀效应】层数到达上限的目标再次附加【风蚀效应】时，
        //   立即结算一次【风蚀效应】」
        var _preSt = (targetState[eff] && targetState[eff].stacks) || 0;
        var _settleWin = settleWindowOf(nowActive, eff);
        var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap, null, String(ev.chr || ""));
        //   ★ parallel/dotowner（C694）：技能自带的附加（含绯雪改写后的【霜冻效应】、洛瑟菈【胶卷】的追加）
        //     归属 = **本次事件的施放者**（`ev.chr`）—— 与 `_attachByEff` / `appliedNow` 的既有归属口径逐字一致。
        // ★ v393（B12-D）【霜渐效应】本体：「【霜渐效应】附加时，会对目标造成冷凝伤害」（官方原文）
        //   口径：**每附加 1 层就结算 1 次「当前层数」的伤害**（一次附加 N 层 = 结算 N 次），
        //   满层那一次按达成的层数结算后冰冻清零（官方「达到最大层数时被冰冻并移除层数」）。
        //   ★ v395：总开关 `FEATURES.xiangjianBody` **默认开**（用户裁定「霜渐本体正式开启」）；
        //   倍率走统一表 `EFFECT_F_MULT["霜渐效应"]`（分段线性），结算口径仍是既有【效应伤害】：
        //   3674 × f(n) × (1+异常伤害提升) × 防御 × 抗性 × (1−减伤)——**不吃属性增伤、不能暴击**。
        if (eff === "霜渐效应" && xiangjianOn()) {
          var _xjCap = effectMaxStacks(eff, teamHasQX, effCap);
          var _xjLv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
          var _xjBo = effBoostOf(nowActive, eff, ev.chr);
          var _xjCur = _preSt;                       // 附加前层数（上面已取）
          for (var _xjI = 0; _xjI < n; _xjI++) {
            _xjCur = Math.min(_xjCap, _xjCur + 1);   // 本次附加到达的层数
            var _xjD = xiangjianApplyDamage(_xjCur, _xjLv, _xjBo);
            dmgSum += _xjD;
            details.push({
              t: ev.t || 0, name: eff, stacks: _xjCur, ticks: 1, dmg: _xjD, boost: _xjBo,
              applyDmg: true                       // 明细标记：霜渐本体「附加时」伤害
            });
            if (_xjCur >= _xjCap) _xjCur = 0;        // 满层 → 冰冻并移除层数（官方原文）
          }
        }
        if (_settleWin && _preSt > 0 && _preSt >= effectMaxStacks(eff, teamHasQX, effCap)) {
          var _lvS = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
          var _boS = effBoostOf(nowActive, eff, ev.chr);
          var _dS = effectHitDamage(eff, _preSt, _lvS, null, null, _boS, 0);
          dmgSum += _dS;
          details.push({
            t: ev.t || 0, name: eff, stacks: _preSt, ticks: 1, dmg: _dS, boost: _boS,
            settle: true, settleBy: _settleWin.id
          });
        }
        // ★ v403【霜冻效应】本体（绯雪【万世霜天】）：
        //   「【霜冻效应】被附加在目标上时，会按照目标当前【霜冻效应】上限层数结算一次【霜冻效应】伤害」
        //   → 每次附加**都**按 `effectMaxStacks("霜冻效应")` 结算 1 次（不是当前层数、不是逐层）；
        //     层数本身照常按 cap 夹（不 clearsOnMax = 冰冻期间也能继续附加）。
        //   倍率共用霜渐公式（见 EFFECT_F_MULT["霜冻效应"] 的 alias），口径仍是 3674 × f(上限层数) × …
        if (eff === "霜冻效应" && shuangfrostOn()) {
          var _sfCap = effectMaxStacks(eff, teamHasQX, effCap);
          var _sfLv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
          var _sfBo = effBoostOf(nowActive, eff, ev.chr);
          var _sfFin = 1 + effFinalOf(nowActive, eff);      // C6 3层雪锈「目标受到霜冻效应最终伤害提升25%」
          var _sfD = effectHitDamage(eff, _sfCap, _sfLv, null, null, _sfBo, 0) * _sfFin;
          dmgSum += _sfD;
          details.push({
            t: ev.t || 0, name: eff, stacks: _sfCap, ticks: 1, dmg: _sfD, boost: _sfBo,
            finalMult: _sfFin, applyDmg: true, capSettle: true
          });
        }
        // ★ 赞妮·共鸣回路：赞妮在编队时，队友对目标附加【光噪效应】→ **立刻结算全部层数伤害**并转化为同层数【烈阳余烬】
        //   只对光噪生效，且只在队伍里有「把它转成资源」的角色时；其它异常效应（风蚀/聚爆/电磁/霜渐/虚湮）完全不受影响。
        //   ★ v378 B6：卡口从「zf 非空」改成「本效应有没有声明式转换器」——
        //     旧内联（zf 非空）与 data\机制-状态.js 的 `effectConvert` 二选一，不会双算。
        //     伤害与清层仍在这里算（效应系统口径），转化出来的资源账由 Mech.effectAdd 跑 on:"effectAdd" 规则。
        var _convNow = TL.convertEffectNow ? TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap) : null;
        if (_convNow) {
          dmgSum += _convNow.dmg;
          for (var _cd = 0; _cd < _convNow.details.length; _cd++) details.push(_convNow.details[_cd]);
          continue;                              // 已结算，不再走「满层引爆」
        }
        if (rr && rr.full) {
          var m = EFFECT_MECH[eff] || {};
          // v394：满层时**一次性结算**的只有「叠满引爆」型（聚爆）；风蚀/光噪/电磁是周期 DOT
          //   （不会有 full），虚湮无伤害，霜渐的满层那一次已在上面「附加即结算」里按层数算过。
          //   旧判据里的 `|| m.elemCoef` 是给「有属性系数就当有伤害」的旧近似兜底，随 elemCoef 一起退场。
          if (m.kind === "burst") {
            var lv = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
            var boost = effBoostOf(nowActive, eff, ev.chr);
            var d = effectHitDamage(eff, rr.cap, lv, null, null, boost, 0);
            dmgSum += d;
            details.push({ t: ev.t || 0, name: eff, stacks: rr.cap, ticks: 1, dmg: d, burst: true, boost: boost });
          }
        }
        // ★ v371【电磁爆发】：满层后附加的溢出层 → 二级状态层数（不改本次主效应层数、不产生伤害）
        if (rr && rr.burst) {
          var _bn = burstNameOf(eff);
          burstTotal += rr.burst;
          details.push({
            t: ev.t || 0, name: _bn, from: eff, stacks: (targetState[_bn] && targetState[_bn].stacks) || 0,
            ticks: 0, dmg: 0, burstGain: rr.burst, overflow: true
          });
        }
        // ★ v403：洛瑟菈【胶卷】—— 队伍中**除她以外**的登场角色为目标附加【霜渐效应】时，洛瑟菈消耗
        //   1 层【胶卷】、为周围的目标**追加 2 次**【霜渐效应】（每 0.5 秒最多 1 次）。
        //   走 `Mech.effectsAny`（声明式、跨角色，见 1109.json 共鸣回路）；追加项直接 push 进 list，
        //   由**同一条通路**继续处理 —— 既吃层数上限，也会在绯雪在队时被改写成【霜冻效应】并按上限层数结算。
        //   第 3 位 `true` = 这一条不再触发 effectsAny（防止胶卷自己触发自己）。
        if (mechMap && window.Mech && Mech.effectsAny && !list[k][2]) {
          if (_origEff === "霜渐效应" || eff === "霜渐效应" || eff === "霜冻效应") {
            var _extraAp = Mech.effectsAny(mechMap, ev, ["霜渐效应"], ev.t || 0) || [];
            for (var _ea = 0; _ea < _extraAp.length; _ea++) {
              list.push([_extraAp[_ea][0], _extraAp[_ea][1], true]);
            }
          }
        }
        // ★ v403：声明式「某效应被附加之后」（跨角色）—— 绯雪【细雪】的【雪锈】获取
        //   与「2 层雪锈：每次附加霜渐时额外附加一段 102%（3 链 +488%）异常倍率的霜冻伤害」。
        //   **每次附加都跑一次**（一次附加 N 层仍只是 1 次「附加」）；雪锈本身靠 `oncePerChr` 每名角色只给 1 层。
        if (mechMap && window.Mech && Mech.effectNotice) {
          var _nt = Mech.effectNotice(mechMap, ev, [_origEff, eff], n, targetState, nowActive,
            (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90, ev.t || 0, hooksExt || null);
          if (_nt && _nt.dmg) {
            dmgSum += _nt.dmg;
            for (var _nd = 0; _nd < _nt.details.length; _nd++) details.push(_nt.details[_nd]);
          }
        }
      }
      return { dmg: dmgSum, details: details, burst: burstTotal, appliedNow: _appliedNow };
    };

    // 记账：一次直伤写入账本（累计、序号、buff 快照、层数快照）
    TL.record = function (ledger, ev, sd, r, nowActive, targetState) {
      ledger.cum += r.dmgVal;
      /* ★ v497（J-8 批2 · 决策 D1 第二步）：**直伤账的扣血点**
         ------------------------------------------------------------
         位置口径（v458 §3.2）：`ledger.cum += r.dmgVal` **之后**、`hits.push` **之前** ——
           · 记账口径一个字不动（`ledger.cum` / `hits[].dmg` / `cumSeries` 全是原值）；
           · 只把「这一击打掉了目标多少血」交给 `Mon.absorb`（唯一扣血出处）。
         ⚠ 不能在 `hits.push` 之后改 `r.dmgVal`（批 2 派单 §二 明写）：那会把账本一起改掉。
         默认态（`hp = Infinity`）`Mon.absorbHit` 直接 return ⇒ 本行对现有卡零影响。
         ★ v498（J-8 批3 · D4）：改调 `Mon.absorbHit`（按 `oneHit` **逐次**判死，忠于 Wu 原话「单次」）；
           `times = 1` 的行与批 2 的 `Mon.absorb(r.dmgVal, …)` 逐位相同（`absorbHit` 里那条短路）。 */
      if (window.Mon && Mon.absorbHit) Mon.absorbHit(r, ev.t, "hit", ev.chr);
      var snap = {};
      for (var n in targetState) { if (targetState[n].stacks) snap[n] = targetState[n].stacks; }
      // v356 修：appliedBuffIds 为空 = 这条命中没有吃到任何 buff；不能回退成 nowActive，
      // 否则「只对某技能生效」的 buff 会被错误显示成生效（⚙ 的灯也会骗人）。
      const _applied = Array.isArray(r.appliedBuffIds)
        ? nowActive.filter(function (b) { return r.appliedBuffIds.indexOf(b.id) >= 0; })
        : nowActive;   // 处决/固定伤害没有 appliedBuffIds：退回「当前生效」上下文
      ledger.hits.push({
        t: ev.t, chr: ev.chr, sid: ev.skill, code: sd.code, name: sd.name,
        rowIdx: (ev._rowIdx == null ? undefined : ev._rowIdx),
        type: sd.type, elem: sd.elem, tag: sd.tag, mult: r.mult,
        backstage: !!sd.backstage, auto: !!ev.auto,
        // ★ v594（112 号 J-116）：**这一击是不是协同攻击**（唯一落账点）——`sd.coop`（技能条标注）
        //   或 `ev.coop`（append 规格的**段级**声明，例：卡卡罗 C6 的 2 个猎杀影借 `z21` 的技能条，
        //   而原文「召唤2个猎杀影**进行协同攻击**」只针对猎杀影那两段 ⇒ 不能把 coop 标在死告本体上）。
        //   读者：【韶光】协同桶（`resAutoFlush`，J-114）与测试取证（`hits[].coop`）。
        //   ★ J-117（lane-k 集成）：`ev.coopOverride` 逐段覆盖优先（坎特蕾拉 变11 前 3 段协同 / 118.3% 大段否）
        //   —— 与 `Engine.Damage.hit` 的 `_coopHit`、`TL.triggerBuffs` 的 `_evCoop` 同一优先级，三个消费点不许分叉。
        coop: !!(ev.coopOverride != null ? ev.coopOverride : (sd.coop || ev.coop)),
        stateSnap: snap,
        dmg: r.dmgVal, cum: ledger.cum, detail: r, idx: ledger.hits.length + 1,
        buffs: _applied.map(function (b) { return b.name; }),
        buffIds: _applied.map(function (b) { return b.id; })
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
    //
    //   ★ v419 迁移批 4-5：这 5 个数字**下沉到数据**（`data\机制-状态.js` 的 `window.DATA_HARM_GAUGE`）——
    //   其中 `fieldBoost` / `fieldDur` 本来就是莫宁【谐振场】的参数（原文「+50%，25 秒」），
    //   留在引擎等于「改莫宁要动 HTML」。引擎只留一个纯函数 `harmGaugeDefaults(def)`：
    //   把数据**拷贝**成运行时对象（界面面板 / 存档 `harmGaugeRestore` 改的是这份副本，不回写数据）。
    //   宿主对象 `hg`（处决/锁定/谐振场窗口）仍留引擎 —— 它是目标级共享状态，不属于任何角色。
    function harmGaugeDefaults(def) {
      const d = (def && typeof def === "object") ? def : {};
      const fdef = (d.field && typeof d.field === "object") ? d.field : {};
      const pick = function (v, alt) { const n = Number(v); return isFinite(n) ? n : alt; };
      const max = pick(d.max, 100);
      return {
        max: max > 0 ? max : 100,
        gain: pick(d.gain, 3.2),
        lockout: pick(d.lockout, 5),
        fieldBoost: pick(fdef.boost, 0.5),
        fieldDur: pick(fdef.dur, 25),
      };
    }
    const HARM_GAUGE = harmGaugeDefaults(window.DATA_HARM_GAUGE);
    // ★ v419 迁移批 4-5：`MONING`（质能等价常量对象）与 `moFieldBuffs()` 两个死代码**物理删除** ——
    //   前者自 v401 起无人读（静质量能/相对动能的每段回复量早已在 `DATA_STATES.莫宁` 的
    //   `res.jingGain` / `res.xiangGain` 里，测试 C37 也改成从声明入口调），
    //   后者的三条条目 `mo_r1_*` 在 v366 已删（`DATA_STATES.莫宁` 的 `field:{harm}` 接管谐振场窗口）。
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
    //   ★ v397 迁移批 1：ZANFEI_PASSIVE 常量表已物理删除（数值一律在 data\机制-状态.js 的
    //   DATA_STATES.赞妮 里；引擎不再保留兜底副本，避免两处数值各改各的）。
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
    //  本文件实现：① 谁持有同奏（由 data\机制-状态.js 的 window.DATA_DUET 声明）
    //              ② 切人时消耗同奏 + 持有者补一次延奏（轴里已经写了同一次延奏则不重复加）
    //              ③ 切到「可响应同奏」的角色（CHARS[chr].duetResp）→ 全队叠【同奏增益】
    //  未实现：协奏能量（引擎没有能量系统），所以「只消耗同奏」这条无差别
    //  ★ v384 B9（2026-11-17）：本段从「引擎硬编码角色名 + 把 25 秒冷却当持续时间」改成
    //    「读 data\机制-状态.js 的 window.DATA_DUET」：持续时间 = 原文 5 秒（dur），
    //    获取冷却按角色（今汐 25 秒；心/锁暝 原文未给 → 沿用 25 秒），两者彻底拆开。
    //    表缺失时回落到 _DUET_FALLBACK（与 v383 行为同值），失败安全。
    //  ★ v416 迁移批 4-2：HTML 里的兜底副本 `_DUET_FALLBACK` 已**物理删除** —— 同奏的角色键数据
    //    只有 `data\机制-状态.js` 的 `window.DATA_DUET` 一份（源数据写回 / 版本回滚都按那一个文件走）。
    //    表缺失时 = 同奏系统休眠（没有任何角色能获得/响应），不再有第二份「看起来一样」的角色名副本。
    const DUET = (function () {
      const src = (window.DATA_DUET && window.DATA_DUET.chars) ? window.DATA_DUET : { chars: {} };
      const gainOn = {}, gainCond = {}, icd = {}, maxProvide = {}, capBoost = {};
      for (const nm in src.chars) {
        const c = src.chars[nm] || {};
        if (c.gainOn) gainOn[nm] = c.gainOn.slice();
        if (c.gainCond) gainCond[nm] = c.gainCond.slice();
        icd[nm] = Number(c.icd) || 0;
        if (c.maxProvide != null) maxProvide[nm] = Number(c.maxProvide);
        if (c.selfCapBoost) capBoost[nm] = 1;
      }
      return {
        gainOn: gainOn, gainCond: gainCond, icd: icd, maxProvide: maxProvide, capBoost: capBoost,
        // ★ v416：逐角色的其它同奏参数（provideFlag / pendingOn / pendingFlag / clearPendingOnGain…）
        //   原样透传 —— 引擎按字段读，不按角色名读。
        chars: src.chars,
        holdDur: Number(src.dur) || 25,        // 【同奏】持续时间（原文 5 秒）
        stacksMax: Number(src.stacksMax) || 2,
        stackDur: Number(src.stackDur) || 30,
        perStack: Number(src.perStack) || 0.03,
      };
    })();
    // 「某提供者当前还活着几层【同奏增益】」——（26 号 §4.31 D118）
    //   `duet.prov`: Map<中文名, { n, until }>；层数到期（t > until）即视为清零（= 「同时上限」而不是「累计次数」）。
    //   为什么必须按「同时」计：原文「锁暝自身可提供的【同奏增益】上限1层，重复获得时刷新持续时间」+
    //   C3「若锁暝提供过【同奏增益】，在【同奏增益】存在期间内则**仅刷新持续时间**」。
    function _provOf(duet, cn, t) {
      const p = duet.prov.get(cn);
      if (!p) return { n: 0, until: -1 };
      if ((t || 0) > p.until) { p.n = 0; p.until = -1; }
      return p;
    }
    function _provAdd(duet, cn, t) {
      const p = duet.prov.get(cn) || { n: 0, until: -1 };
      if ((t || 0) > p.until) { p.n = 0; p.until = -1; }
      p.n += 1;
      p.until = (t || 0) + DUET.stackDur;
      duet.prov.set(cn, p);
      return p;
    }
    function duetInit() {
      const o = { hold: new Map(), icd: new Map(), provided: new Map(), prov: new Map(), gateIcd: new Map(), stacks: 0, until: 0, fired: 0, responded: 0, refreshed: 0, extraDmg: 0, outros: [],
        // ★ v598（J-129）：「切人后 0.3 秒内的手写延1」→ 真实同奏门票（轴行对象 → {chr,skill,t}）。
        //   由 `duetOnSwitch` 发、由主循环里那条手写行消费（派发 `auto` 派生 = 雷痕）。
        handOutro: new Map() };
      // ★ v420 迁移批 4-6：逐角色的标志位/计数器**由数据声明**（`DATA_DUET.chars[<谁>].pendingFlag / provideFlag`），
      //   引擎不再写死字段名（旧写法是 `xinPending: false, suoGiven: 0` 两个角色专属键）。
      for (const nm in DUET.chars) {
        const c = DUET.chars[nm] || {};
        if (c.pendingFlag) o[c.pendingFlag] = false;
        if (c.provideFlag) o[c.provideFlag] = 0;
      }
      return o;
    }
    // 「是不是延奏技能」：数据里的类型标记优先（data\角色-技能.js 的 DATA_SKILL_BRANCH → branch="延奏技能"，
    //   或 castTypes 含「延奏」），其次按技能代码前缀「延」兜底。
    //   ★ v387（修 57 号 §8-Q2 的 bug）：判定**不再看倍率**。旧写法在 duetOnSwitch 里用 `s.mult > 0` 过滤，
    //     把今汐 延1【驭时】（倍率 0、只加窗口不造成伤害）整个筛掉了 —— 全库 62 条延* 技能里 42 条倍率是 0。
    function isOutroSkill(s) {
      if (!s) return false;
      if (s.branch === "延奏技能") return true;
      if (Array.isArray(s.castTypes) && s.castTypes.indexOf("延奏") >= 0) return true;
      return /^延/.test(String(s.id || s.code || ""));
    }
    function duetHolder(duet, chr, t) {
      const u = duet.hold.get(chr);
      return u != null && t <= u;
    }
    // 「切人瞬间是否该代施延1」的唯一谓词（★ J-129）：同一角色、同一条延奏、与切换时刻相差 **< 0.3 秒**
    //   的手写轴行。返回**最早**命中的那条（没有则 null）。
    //   为什么抽成一处：这个 0.3 秒去重窗有两个消费者 ——「窗内有手写行 ⇒ 不代施」与
    //   「那条手写行晚于切换 ⇒ 把真实同奏的门票交给它」（见 `duetOnSwitch` 的 `handOutro`）。
    //   两者必须是**同一个**判定，否则会出现「没人代施、也没人派发」的空档（J-129 就是这么来的）。
    function _handOutroRow(axis, chr, sid, t) {
      let hit = null;
      for (const r of (axis || [])) {
        if (!r || !chrSame(r.chr, chr) || r.skill !== sid) continue;
        if (Math.abs((r.t || 0) - t) >= 0.3) continue;
        if (!hit || (Number(r.t) || 0) < (Number(hit.t) || 0)) hit = r;
      }
      return hit;
    }
    // 解析一个变奏事件：返回 { extra:{chr,skill}|null, responded:bool, handOutro:… }
    function duetOnSwitch(duet, prevChr, nextChr, t, axis, stacksCap) {
      const out = { extra: null, responded: false, consumed: false, hadDuet: false, handOutro: null };
      if (!prevChr || !nextChr || chrSame(prevChr, nextChr)) return out;
      const _hadDuet = duetHolder(duet, prevChr, t);   // 切换前「登场角色是否拥有同奏」
      // ★ v597（112 号 J-115b）：把「切换前是否真的持有同奏」原样交给调用方 —— 代施延1 的
      //   `auto` 派生（锁暝雷痕）要用它当门槛，不再拿静态轴猜「r01 后 5 秒内且没切过人」。
      out.hadDuet = _hadDuet;
      if (_hadDuet) {
        duet.consumed = true; duet.hold.delete(prevChr);
        // ★ v387：离场方施放自身延奏技能 —— 找「延奏技能」只认类型标记/代码前缀，**不再用 mult>0 过滤**
        //   （今汐 延1【驭时】倍率 0，旧过滤器让她永远找不到 → 引擎识别不到她的延奏）
        const outro = (SKILLS[prevChr] || []).filter(isOutroSkill)[0];
        // ★ v598（112 号 J-129）：0.3 秒去重窗 —— 判定与「门票」共用 `_handOutroRow`：
        //   · 窗内有手写延1 ⇒ **不代施**（旧口径；`jzWin` 那种「延1 与切人同拍」靠它不双派）；
        //   · 那条手写行**晚于**切换时刻时，它自己按真实同奏派不了（切换已把 `duet.hold` 删掉 ⇒
        //     它那一拍的 `duetOnSwitch` 读到 `hadDuet=false`；静态 `expandAuto` 的 `auto.gate`
        //     又会因「r01 与延1 之间隔着这一拍切人」判失败）⇒ 两道门同时判死 = **0 道**。
        //     所以这里把「切换前确实持有同奏」原样交给那条手写行（`handOutro` 门票），由它的主循环
        //     分支派发 —— 不去重时走代施、去重时走手写，两条路**互斥且必有一条**。
        const _handOut = outro ? _handOutroRow(axis, prevChr, outro.id, t) : null;
        if (outro) {
          if (!_handOut) out.extra = { chr: prevChr, skill: outro.id };
          else if ((Number(_handOut.t) || 0) > t + 1e-9) {
            out.handOutro = { row: _handOut, chr: prevChr, skill: outro.id, t: Number(_handOut.t) || 0 };
          }
        }
      }
      const nc = CHARS[nextChr] || {};
      // ★ v384 B9：响应同奏的**触发口径**按原文收紧 —— 三家原文都写
      //   「队伍中的登场角色**拥有【同奏】时**，若切换至心/锁暝，该角色施放变奏技能后响应同奏」，
      //   旧实现只要切到「可响应」的角色就叠层（哪怕场上没人有同奏）→ 现在要求本次切换确实消耗了同奏。
      if (nc.duetResp && _hadDuet) {
        const _nmN = chrCN(nextChr);
        // ★ v422 批 5-1（26 号 §4.31 D118）：**「谁提供了几层」按「同时存在」计**（不是累计次数）。
        //   原文（1312.json skill[2]）：「锁暝自身可提供的【同奏增益】上限1层，重复获得时刷新持续时间」；
        //   C3 又写「若锁暝提供过【同奏增益】，在【同奏增益】存在期间内则**仅刷新持续时间**」。
        //   ⇒ 判据 = 该提供者**当前还活着**的层数是否已达上限；层数到期（`t > until`）即视为清零。
        //   旧写法用 `duet.provided` 的**累计**次数（从不归零）→ 第一次响应之后永远不再加层，
        //   与原文「上限 1 层（同时）」和「重复获得时刷新」都不一致（报告 §5.3 量化）。
        const _maxP = (DUET.maxProvide[_nmN] != null) ? DUET.maxProvide[_nmN] : Infinity;
        const _pv = _provOf(duet, _nmN, t);
        const _allow = _pv.n < _maxP;   // 同时存在的可提供层数上限（锁暝/心 各 1 层）
        if (_allow) {
          const cap = (nc.duetCapBoost ? DUET.stacksMax + 1 : DUET.stacksMax);
          if (duet.stacks < cap) duet.stacks++;
          else duet.stacks = Math.min(stacksCap || cap, duet.stacks);
          duet.provided.set(_nmN, (duet.provided.get(_nmN) || 0) + 1);
          _provAdd(duet, _nmN, t);
          // ★ v416 迁移批 4-2：谁提供同奏时打哪条计数标记，由数据声明（`DATA_DUET.chars[<谁>].provideFlag`）
          //   旧内联是 `if (_nmN === "锁暝") duet.suoGiven++` —— 引擎不再认角色名。
          const _pf = (DUET.chars[_nmN] || {}).provideFlag;
          if (_pf) duet[_pf] = (duet[_pf] || 0) + 1;
        } else {
          duet.refreshed = (duet.refreshed || 0) + 1;   // 「仅刷新持续时间」（诊断计数）
        }
        duet.until = t + DUET.stackDur;   // 重复获得时刷新持续时间
        if (_pv.n > 0) _pv.until = Math.max(_pv.until, t + DUET.stackDur);
        duet.responded++;
        out.responded = true;
      }
      return out;
    }
    // ★ v397 迁移批 1：zanfeiInit / zanfeiCap / zanfeiGain / zanfeiConvert 四个旧内联工具函数
    //   与 ZANFEI_PASSIVE 常量表已物理删除 —— 焰光的「层数→资源」换算现在只有一条通路：
    //   data\机制-状态.js 的 DATA_STATES.赞妮（res + effectConvert + 规则），引擎不再持有这份数值。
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
                       zf/hg/mo/aim/chainHit 等机制快照（zf/mo/aim 现在由 DATA_STATES 的 logView 产出）
         cum           账本累计总伤
         cumSeries[]   累计曲线点
         buffs[]       结束时仍存在的 buff（含动态 buff）
         energy/xin/suo/qing/dania/aimSync/aimReso/lu/targetState 等资源终态
         effTotal/effDetail/hg/jx 等效应/偏谐汇总
       内部状态（都在本函数闭包内，不要从 UI 直接改）：
         hg            偏谐值槽
         duet          同奏持有/同奏增益
         _mech         声明式角色状态（Mech.initTeam：清宵/锁暝/爱弥斯/陆·赫斯/莫宁/千咲/菲比/赞妮…）
         xin / xinTxy  心 应世心/照世心/统御 + 霆心域（★ v408 起由 DATA_STATES.心 保管，这里只是只读视图）
         daniaRes      达妮娅 黯核/共形/虚质（★ v407 起由 DATA_STATES.达妮娅 保管，输出视图见末尾 dania 字段）
         aimSync/aimReso 爱弥斯 同步率/共鸣率（★ v402 起也在 DATA_STATES.爱弥斯 里，这里只是给面板/测试的只读视图）
         targetState   目标身上的效应/偏移/干涉/CD
         buffMap       当前生效 buff（id→buff 对象）
         ★ v397 迁移批 1：以下 9 个角色专属状态对象已**物理删除**（机制全部在 DATA_STATES 里）：
           zf（赞妮焰光）/ mo（莫宁质能）/ feiState（菲比祈愿·福音）/ luState（陆·赫斯日髓）/
           qingState + qingRes（清宵）/ suoRes（锁暝）/ aimState（爱弥斯）/ qxState（千咲）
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
      // ★ v386 B10（白芷）：治疗量累计清零 —— 口径见 HEAL_ACC 定义处（D1：不进伤害，只做事件累计）
      HEAL_ACC.clear();
      HEAL_JUMPS.clear();          // v392：治疗跳数（与 HEAL_ACC 同源，一起清零）
      // ★ v497（J-8 批2）：**目标血量每场模拟回满** + 清空旁路账/待派发/两本账计数。
      //   放在这里（与其他累计器清零同一处）而不是 `recalc()`：一场模拟 = 一次战斗，
      //   同一只怪的血量必须从上限开始扣；血量无限（默认态）时这里是空操作。
      if (window.Mon && Mon.resetRun) Mon.resetRun();
      // ★ parallel/dotowner（C694）：**「归属不明」登记簿每场模拟清零**（旁路账，不是数字）。
      if (window.Mech && Mech.effOwnMissClear) Mech.effOwnMissClear();
      // 武器谐振 buff（按当前配装动态生成），与常驻 BUFFS 合并
      // ★ v366：带 `pair`（双条件窗口）的武器条目**不进** _allBuffs —— 它们不是「某技能触发 → 生效 dur 秒」，
      //   而是「两个标记各自还剩多久」的状态窗口，由下面的 _wpPairList 在每次事件按时间判活。
      const _wpResoAll = (typeof weaponResoBuffs === "function") ? weaponResoBuffs() : [];
      const _wpPairList = [];
      const _wpPairState = {};
      const _wpResoPlain = [];
      for (const _wb of _wpResoAll) {
        if (_wb.pairWin && _wb.owner) {
          _wpPairList.push({
            id: _wb.id, cn: chrCN(_wb.owner), a: String(_wb.pairWin.a || ""), win: Number(_wb.pairWin.win) || 6,
            zone: _wb.zone, value: _wb.value, name: _wb.name, who: _wb.who
          });
        } else _wpResoPlain.push(_wb);
      }
      const _allBuffs = BUFFS.concat(_wpResoPlain);
      const ledger = { hits: [], cum: 0, cumSeries: [], startT: null };   // P3d：账本
      // ============================================================
      //  ★ parallel/suisui（C679）：**「治疗」事件的三个消费者**（两个来源共用的唯一派发点）
      // ------------------------------------------------------------
      //  来源只许两处：① 技能静态字段 `sd.heal`（v486）② 数据规则 `heal`（本批，见 `_healRecord`）。
      //  ① 套装 p5 动态窗（`_healSetWindows`，唯一出处 —— 技能那条路也走它）：
      //     隐世回光「自身为友方提供治疗时，全队共鸣者攻击力提升15%，持续30秒」
      //     星构寻辉之环「为队伍中角色提供治疗时，自身每1%偏谐值累积效率使队伍中角色攻击提升0.2%…4秒」
      //     窗口口径（v393 B12-D）＝ **首跳 → 末跳 + 套装时长**；窗口内再次治疗续窗但保留首次触发时刻。
      //  ② 静态条目里「治疗时」触发的（`Engine.Cond.trigByHeal`；现库 3 把武器：血誓盟约 / 宙算仪轨 / 星序协响）
      //     窗口与 `TL.triggerBuffs` 的跳数窗**逐字同源**（`ev.t + first` → `ev.t + last + b.dur`），
      //     归属按**施疗者**（原文「自身为友方提供治疗时」的主语）。
      //  ③ 武器双条件窗的【生漪】标记（栖霞饮露 pair{霜渐,heal}）：只记时刻，窗口仍在命中遍按
      //     「两个标记各自 win 秒内」重算 —— 判据不复制第二份。
      //  治疗量本身只进 `healTotal` / `healJumps`（25 号 §8-D1：治疗不进伤害、不进 KPI）。
      // ============================================================
      function _healSetWindows(chrRaw, tFirst, tLast) {
        for (const _c of axisChrs) {
          const _set = (ECHO_CONFIG[_c] || {}).set;
          const _who = (CHARS[_c] || {}).name || _c;
          if (_set === "yinshi") {
            const _pk = "set_yin_atk_" + _c, _pv = buffMap.get(_pk);
            // 窗口内再次治疗 → 续窗但保留首次触发时刻（色带应显示 5.8~57.8，而不是最后一次 27.8~57.8）
            const _st0 = (_pv && tFirst <= _pv.end) ? _pv.start : tFirst;
            buffMap.set(_pk, {
              id: _pk, name: "隐世回光·治疗→全队攻击+15%(30s)",
              zone: "atk", value: 0.15, start: _st0, end: tLast + 30, team: true, who: _who
            });
          } else if (_set === "xgxhz") {
            // ★ v466（112 号 J-27）：读**偏谐值累积效率**（`axisVal("harmEff")`，默认 100），
            //   不再读 `ECHO_CONFIG[c].harmBoost`（那是**谐度破坏增幅**，点数，缺省 10 ⇒ 只给 +2%）。
            //   原文（`data\声骸-套装.js` 的 `xgxhz` p5）：「为队伍中角色提供治疗时，自身每 1% 的
            //   偏谐值累积效率使队伍中角色攻击提升 0.2%，上限 25%，持续 4 秒，同名效果之间不可叠加。」
            //   ⇒ `_v = min(0.25, 0.002 × 累积效率%)`；上限 25% 对应累积效率 125%。
            //   ★ 为什么是轴级输入：这个量在引擎里**没有逐角色面板基础值**（唯一出处是谐振场那个场地倍率），
            //     官方数据也没这个字段 —— 判据与默认值依据写在 `data\机制-状态.js` 的 `_axis.harmEff` 上。
            const _heff = (typeof axisVal === "function") ? Number(axisVal("harmEff")) : 100;
            const _v = Math.min(0.25, 0.002 * (isFinite(_heff) ? _heff : 100));
            const _pk = "set_xg_atk_" + _c, _pv = buffMap.get(_pk);
            const _st0 = (_pv && tFirst <= _pv.end) ? _pv.start : tFirst;
            buffMap.set(_pk, {
              id: _pk, name: "星构寻辉·治疗→全队攻击+" + (_v * 100).toFixed(1) + "%(4s)",
              zone: "atk", value: _v, start: _st0, end: tLast + 4, team: true, who: _who
            });
          }
        }
      }
      // 一条治疗事件 → 三类消费者各一次（`rec` 由 `_healRecord` 产出；见 `Mech` 侧 `heal` 分支）
      function _healFired(rec) {
        if (!rec) return 0;
        const by = String(rec.by || "");
        if (!by) return 0;
        const tF = Number(rec.first) || 0, tL = Number(rec.last) || 0;
        let n = 0;
        // ② 静态「治疗时」条目（武器 3 把）：窗口 = [首跳, 末跳 + 条目时长]，归属 = 施疗者
        for (const _b of _allBuffs) {
          if (!_b || !_b.id || _b.once) continue;
          if (!Engine.Cond.trigByHeal(_b)) continue;
          if (!chrSame(_b.chr || _b.owner || "", by)) continue;
          _openStaticWin(_b, { chr: by, t: tF, skill: "", auto: false }, buffMap, tF, tL + (Number(_b.dur) || 0));
          n++;
        }
        // ① 套装 p5 动态窗（与技能那条路**同一个**函数）
        _healSetWindows(by, tF, tL);
        // ③ 武器双条件窗的【生漪】标记（只记时刻；窗口在命中遍按两个标记重算）
        //   ★ 记 **`t0`（治疗发生的时刻）** 而不是首跳 `first` —— 与命中遍那条路**同一口径**
        //     （`sd.heal` 那条写的是施放时刻 `ev.t`）：【生漪】是「每次造成治疗获得」，
        //     持续治疗窗从开始治疗那一刻起算，不等到第一跳。
        for (const _pp of _wpPairList) {
          if (!chrSame(_pp.cn, by)) continue;
          const _stP = _wpPairState[_pp.id] || (_wpPairState[_pp.id] = { a: -1e9, b: -1e9 });
          _stP.b = Math.max(_stP.b, Number(rec.t0) || 0);
          n++;
        }
        // ④ 量侧账（只做诊断：不进伤害、不进 KPI）
        healAccAdd(chrCN(by), Number(rec.amount) || 0, Number(rec.ticks) || 1);
        return n;
      }

      // ★ v424 批 5-2（A1 · 97 号 §A1）：**轴行「重新进战」**（伪技能 `进战`）——
      //   这一行只往「进战时刻表」记一笔，不产生命中、不吃 buff、不推进资源。
      //   没有这种行时 `_axisPlay === axis`（同一个数组），下游全部分支与以前逐字相同 → 既有轴/卡/基线一位不动。
      const _enterRows = axis.filter(function (e) { return e && String(e.skill) === ENTER_SKILL_ID; });
      // ★ lane-ev1（EV-1 · 统一轴级非伤害事件契约）：**事件行**（`event:"…"`）——
      //   没有 `skill`、不产生命中、不显示伤害、不吃「资源自动消耗」、不进伤害账本。
      //   这里从 `_axisPlay` 里摘掉（**摘掉的唯一出处**），由下面的 `_fireEvent` 按时刻单独派发。
      //   没有这两种行时 `_axisPlay === axis`（同一个数组），下游全部分支与以前逐字相同 → 既有轴/卡/基线一位不动。
      const _eventRows = axis.filter(function (e) { return e && String(e.event || "") !== ""; });
      const _axisPlay = (_enterRows.length || _eventRows.length)
        ? axis.filter(function (e) {
            if (e && String(e.skill) === ENTER_SKILL_ID) return false;
            if (e && String(e.event || "") !== "") return false;
            return true;
          })
        : axis;
      // ★ lane-ev1（EV-1）：**模式时间线**按全轴建好（初值 = 配置模态，切换点 = `modeSwitch` 行）。
      //   必须在 `Mech.initTeam` 之前（`res.<id>.init` 的表达式可以读 `mode`），并且**每场重建**：
      //   没有 `modeSwitch` 行的轴 → `__MODE_TL = null` → 所有模态读点走原来的配置路径（逐字不变）。
      modeTLInit(axis);

      // 「战斗满buff」口径：常驻类加成（dur>=999）在该角色登场前也已计入，从轴起点即生效
      //   （队伍构成按**整条轴**算，含「进战」行的角色 —— 那一行的角色确实在场）
      const axisChrs = new Set(axis.map(e => e.chr));
      const axisCNs = new Set(axis.map(e => chrCN(e.chr)));
      TL.preloadBuffs(_allBuffs, axisChrs, axisCNs, buffMap);   // P3a：搬到 TL

      const fullAxis = expandAuto(_axisPlay);
      // ★ v410 迁移批 3b：`buff[].thisHit` 的收集器（每事件清空；见 Mech.pre 那一处）
      const _mechThisHit = [];
      // 「下一个登场角色」前瞻：给「下一位登场角色获得…」类延奏 buff 定位（琳奈/锁暝等）
      const nextChrMap = new Map();
      for (let _i = 0; _i < fullAxis.length; _i++) {
        for (let _j = _i + 1; _j < fullAxis.length; _j++) {
          // ★ parallel/heart（C688）：运行时派生的**飞阙 tick 行不算「登场」**（它不是有人上场，只是协同命中）
          if (!fullAxis[_j].auto && !fullAxis[_j].consumeTick && !fullAxis[_j].seqTick && !chrSame(fullAxis[_j].chr, fullAxis[_i].chr)) { nextChrMap.set(fullAxis[_i], fullAxis[_j].chr); break; }
        }
      }
      // ★ v598（J-129）：`auto` 派生的**唯一落地口** —— 按 t 把派生事件插回同一遍遍历的队列。
      //   代施延1（`sw.extra` 分支）与「切人后 0.3 秒内、拿到 `handOutro` 门票的手写延1」共用，
      //   保证两条臂拿到**同一张时刻表**（`planAutoSummons`）与**同一套插入口径**（`spliceRuntimeEvents`）。
      //   触发源一律 = **手写轴行**（`!auto`；`planAutoSummons` 再按 `t0 < t <= t0+win` 截窗）——
      //   原文「雷痕造成的伤害不会触发该效果」，所以 `auto` 派生不触发自己。
      const _autoSummonArm = function (curEv, chr, skillId, t0, notePrefix) {
        const _trigTs = [];
        for (const _fe of fullAxis) {
          if (!_fe || _fe.auto || _fe.consumeTick || _fe.seqTick) continue;   // ★ C688：飞阙 tick 不是触发源（★ C697：翾舞行同样不是）
          _trigTs.push(Number(_fe.t) || 0);
        }
        const _evs = planAutoSummons(chr, skillId, t0, _trigTs, notePrefix);
        if (_evs.length) spliceRuntimeEvents(fullAxis, curEv, _evs, nextChrMap);
      };
      // ★ J-47：带 requireSkill 的 forNext 取「往后第一条不同角色且技能码匹配的手写轴行」。
      //   同时返回登场时刻：窗口从变奏真正登场起算，前面同一角色的普通上场行不能提前吃窗。
      //   不写 requireSkill 的条目仍只读 nextChrMap，旧语义与旧窗口逐位不变。
      const nextEventOf = function (ev, requireSkill) {
        if (!requireSkill) return null;
        const i = fullAxis.indexOf(ev);
        for (let j = i + 1; j >= 0 && j < fullAxis.length; j++) {
          const row = fullAxis[j];
          if (!row || row.auto || row.consumeTick || row.seqTick || chrSame(row.chr, ev.chr)) continue;
          if (skillCodeMatches(skillDef(row.chr, row.skill), row, requireSkill)) {
            return { chr: row.chr, t: Number(row.t) || 0, skill: row.skill };
          }
        }
        return null;
      };
      // 已施加的效应集合（角色技能为敌人添加效应后，onEffect 类 buff 才可触发）
      const appliedEffects = new Set();                 // 兼容旧逻辑（有/无）
      const targetState = {};                           // 目标状态：{效应名:{stacks,until}}
      // ★ v542（J-109）：【聚爆轨迹】的**增益账**（只做诊断/测试取证，不进任何数字、不进指纹）
      const _trailLog = [];
      // ★ parallel/heart（C688）：【敕令】自动消费的**逐次账**（只做诊断/测试取证；形状 = `{t, chr, left}`）
      const _consumeLog = [];
      // ★ v376 Q4：`zone:"effectSettleOnce"` 的「布防表」——每个角色最多一条待命的一次性结算
      //   数据来源：BUFFS 里 zone==="effectSettleOnce" 的条目（当前只有卡提希娅 C2 一条，不认角色名）
      const _settleOnce = {
        defs: _allBuffs.filter(function (b) { return b.zone === "effectSettleOnce"; }),
        pend: new Map()      // chrCN -> {id, effect, stacks, t}
      };
      if (seed && seed.targetState) { for (const _k in seed.targetState) targetState[_k] = seed.targetState[_k]; }
      // ============================================================
      //  ★ v416 迁移批 4-2：**跨系统桥**（`data\机制-状态.js` 的 `window.DATA_BRIDGES`）
      // ------------------------------------------------------------
      //  引擎里不再出现这些角色名的**比较**：「谁在队 → 全队某系统改口径」按 `team[]` 逐条判，
      //  「谁拥有这条跨系统桥」按**能力名**取槽位（`slots.<能力>.owner`）→ 取到的轴键再归一成中文名。
      //  这些桥的**逻辑**必须留引擎（跨角色时序 / 全局能量 / 目标效应结算 / 队伍级注入），
      //  只是**名字**下沉到数据（64 号 §3.1 的 D4 桶 → §5 批 4）。等价性 = 全量指纹 0 差异（88 号 §3）。
      const _BRIDGES = (window.DATA_BRIDGES) || {};
      // 别名容忍：owner 之外还可以登记历史上的拼音写法（`also`），比较一律走中文名
      const _brHas = function (e) {
        const names = [e.owner].concat(e.also || []);
        for (const c of axisChrs) {
          const cn = chrCN(c);
          for (const n of names) { if (cn === chrCN(n)) return true; }
        }
        return false;
      };
      const _bridgeSlot = function (cap) {
        const e = (_BRIDGES.slots || {})[cap];
        if (!e || !e.owner) return null;
        const k = [...axisChrs].find(function (c) { return chrCN(c) === chrCN(e.owner); });
        return k ? { key: k, cn: chrCN(k), def: e } : null;
      };
      const _teamFx = (function () {
        const out = { effectCapAdd: 0, flags: Object.create(null), owners: [] };
        for (const e of (_BRIDGES.team || [])) {
          if (!e || !e.owner) continue;
          if (!_brHas(e)) continue;                          // 不在队 → 这条队伍级副作用不生效
          if (e.feature && !FEATURES[e.feature]) continue;    // 反证开关没开 → 旧口径不生效
          if (e.flag) out.flags[e.flag] = true;
          out.effectCapAdd += Number(e.effectCapAdd) || 0;
          out.owners.push(e.owner);
        }
        return out;
      })();
      // ① 队伍级「效应层数上限 +3（在队即给）」的旧口径（v403 起的正规实现是声明侧 zone:"effCap"）
      const teamHasQX = _teamFx.effectCapAdd > 0;
      // ② 队伍级「附加霜渐 → 附加霜冻」改写（绯雪在队）
      const teamHasFX = !!_teamFx.flags.shuangfrost;
      let prevT = 0;                                    // 上一步时间（用于 stateTick）
      let effTotal = 0;                                 // 效应自身伤害累计
      const effDetail = [];                             // 效应伤害明细
      /* ★ v496（J-8 批1 · 决策 D1 的**第一步**）：效应账的唯一收口 `pushEff(dmg, details, t, chr)`
         ------------------------------------------------------------
         改前：`effTotal += …` 散在 6 处（DOT 跳伤 / 主动结算 / 震谐响应 / 附加即结算 / afterEffects / settleOnce），
               每处各写一遍「先加总额、再逐条 push 明细」⇒ 批 3 要接「溢出伤害也作用于效应账」时
               必须同时改 6 处且保序（`html` 曲线注释里写明：条数/顺序一变，1ulp 就能让指纹分叉）。
         批 1 只做**收口**（纯重构）：把那一对操作收成唯一出处，**累加顺序与条数一位不变**
               （`effTotal += dmg` 在前、`details` 依次 push 在后，与原各处逐字同序）。
         ★ v497（J-8 批2 · 决策 D1 的**第二步**）：在收口里接**效应账的扣血**
               （`Mon.absorb(..., "eff", ...)` = 两本账的第二本；直伤那一本在 `TL.record`）。
               为什么必须有第 3/4 参：`Mon.absorb` 要「这一下打在哪一刻、算谁的」——
               时刻进旁路账与 `defeat` 事件、角色进「队伍中的角色击败…」类判据。
               默认态（`hp = Infinity`）`Mon.absorb` 直接 return ⇒ 本函数行为与批 1 逐字相同。 */
      function pushEff(dmg, details, t, chr, src, ownMap) {
        effTotal += dmg;
        if (window.Mon && Mon.absorb) Mon.absorb(dmg, t, "eff", chr);
        // ★ parallel/ssc2（C692）：第 5 参 `src` = **这一笔效应伤害的记账来源**（缺省 `"pushEff"`）。
        //   今天只有 `TL.dotStep` 那一个调用点传 `"dotStep"`（周期 DOT 跳伤）；其余九处一字未改
        //   ⇒ 既有账本形态不变、C690 的「造成对应异常效应伤害后」口径也不变（它不看 src）。
        //   为什么要分出来：DOT 是挂在**目标**身上的环境量，引擎没有「这一跳是谁附加的」账
        //   （98 号 §33.1）⇒ 要按「触发者」归属的规则（穗穗 C2 的爆伤）必须能只认**有归属**的那一半。
        if (details) {
          for (const _pe of details) {
            effDetail.push(_pe);
            // ★ parallel/ssrest（C690）：「造成对应异常效应伤害后」的**唯一记账口**（判据见 `Mech.effectDamage` 上方）。
            //   只认 `dmg > 0` 的**异常效应**明细 —— 零伤明细（电磁爆发溢出 / 霆心域 logEff）不记；
            //   普通直伤走 `TL.record`、**根本不进本函数** ⇒ 结构性不可能被误算（C690 的「非效应负向」组守着）。
            if (_pe && _pe.dmg > 0 && window.Mech && Mech.noteEffDamage && Mech.isAnomEffect && Mech.isAnomEffect(_pe.name)) {
              // ★ parallel/dotowner（C694）：第 6 参 `ownMap` = **逐角色归属账**（只有 `TL.dotStep` 那一路会给）：
              //   `ownMap[效应名] = { by, why }` —— `by` 非空 = 这一跳全部层数由他附加（可归属）；
              //   空 = 归属不明（多来源 / 没账本 / 账本与层数对不上）⇒ 账本照记、`effOwner` 留空 ⇒ 消费者不触发。
              const _ow = (ownMap && ownMap[_pe.name]) || null;
              Mech.noteEffDamage(_pe.name, _pe.dmg, chr, src || "pushEff",
                _ow ? _ow.by : "", _ow ? _ow.why : "");
              // 原文（1108.json 共鸣回路【万世霜天】逐字）「【霜冻效应】伤害**可同时视为**【霜渐效应】伤害」
              //   ⇒ 再记一笔霜渐（与 `effectMaxStacks` / `effBoostOf` 两处既有同源口径一致；反向不成立）。
              //   ★ C694：别名那一笔**不搬**归属 —— 霜冻不是 DOT（没有跳伤），它的伤害来自 `pushEff` 的
              //     附加即结算（归属 = 本事件施放者），与 DOT 账本无关。
              if (String(_pe.name) === "霜冻效应") Mech.noteEffDamage("霜渐效应", _pe.dmg, chr, (src || "pushEff") + ":alias");
            }
          }
        }
      }
      // 赞妮【焰光】追踪（不在队就不产生任何影响）
      //   ★ v378 B6 声明化 / ★ v397 迁移批 1：zf 旧状态对象已物理删除 ——
      //     焰光/烈阳余烬/灼焰/斩棘/3&6 链全部由 data\机制-状态.js 的 DATA_STATES.赞妮 驱动（_mech 里）。
      // 【同奏】：只在队伍里确实有人能持有/响应时才跑
      const duetRespChrs = [...axisChrs].filter(function (c) { return (CHARS[c] || {}).duetResp; });
      const duetCanHold = [...axisChrs].some(function (c) { return !!DUET.gainOn[chrCN(c)] || !!DUET.gainCond[chrCN(c)]; });
      const duet = (duetRespChrs.length || duetCanHold) ? duetInit() : null;
      // ============================================================
      //  【韶光】获取侧（v387 建 / v388 默认打开 · 数据驱动）
      // ------------------------------------------------------------
      //  规则/间隔/窗口全部来自 data\机制-状态.js 的 window.DATA_RES_GAIN（含原文出处）；
      //  本段只做解释，不写死数值。原文摘要：
      //    「【韶光】上限50点。当今汐处于队伍中时，附近队伍中所有角色获得效果【韶华共济】。
      //      【韶华共济】包含两个独立效果：
      //       · 造成属性伤害时，为今汐提供1点【韶光】，同类属性伤害每3秒可触发1次。
      //       · 协同攻击造成伤害时，为今汐提供2点【韶光】，同类属性伤害每3秒可触发1次。」
      //    延奏【驭时】：「触发间隔缩短为同类属性伤害每1秒可触发1次，该效果持续20秒。」
      //  口径（用户 2026-11-17 裁定）：① 间隔按原文（3 秒 / 驭时窗口内 1 秒×20 秒）；
      //    ② 两条独立效果**叠加**（协同那一击同时 +2 与 +1，各桶按属性分）；③ 手填与自动并存。
      //  开关：FEATURES.resAuto["今汐"]（**v388 起默认 true**；关掉 = 回到「轴行资源手填」的旧口径）。
      // ============================================================
      const RES_AUTO = (function () {
        const tbl = window.DATA_RES_GAIN || {};
        const list = [];
        for (const _own in tbl) {
          if (_own.charAt(0) === "_") continue;
          const _cfg = tbl[_own] || {};
          const _key = [...axisChrs].find(function (c) { return chrCN(c) === _own; });
          if (!_key) continue;                                  // 该角色不在队 → 零影响
          list.push({
            own: _own, key: _key, cfg: _cfg,
            on: !!(FEATURES.resAuto && FEATURES.resAuto[_own]),
            pool: 0, last: new Map(), winUntil: -1, flushed: 0,
            gained: 0, spent: 0, trig: 0, wins: [], trace: []
          });
        }
        return list;
      })();
      // 把「已记账、还没折算」的命中按时间顺序换成层数（每一条都留痕：何时 +几 / 当前池）
      function resAutoFlush() {
        for (const st of RES_AUTO) {
          if (!st.on) continue;
          const cap = Number(st.cfg.cap) || 50;
          const win = st.cfg.window || null;
          for (; st.flushed < ledger.hits.length; st.flushed++) {
            const h = ledger.hits[st.flushed];
            if (!(Number(h.mult) > 0)) continue;              // 原文「造成属性伤害时」——0 倍率不算伤害
            const t = Number(h.t) || 0;
            const elem = h.elem || "-";
            // ★ v594（112 号 J-114）：**协同桶的判据 = 本击是不是协同攻击**（唯一出处 = 账本行的 `coop`，
            //   来源是 `sd.coop` 或段级 `append.coop`；由 `TL.record` 统一落账），与「是不是自动派的」无关。
            //   旧写法 `!!h.auto` 两个方向都错（v589 §7.111 把口径统一到 `sd.coop` 之后就成了缺陷）：
            //     · 非 auto 协同（维里奈 r2 / 忌炎 延1 / 渊武 e11 等手写或追加命中）**少算 +1**；
            //     · auto 非协同（达妮娅蚀域 r11、陆·赫斯 followUp）**白拿 +2**。
            const coop = !!h.coop;
            const inWin = !!win && t < st.winUntil - 1e-9;
            for (const ru of (st.cfg.rules || [])) {
              if (ru.kind === "coop" && !coop) continue;      // 协同桶只认协同命中
              // 属性桶对协同命中**同样生效**（用户 Q3：两条独立效果叠加 → 冷凝协同每轮 2+1=3 点）
              const k = ru.kind + "|" + elem;                 // 桶按属性分（不按角色）
              const icd = inWin ? Number(win.icd) : Number(ru.icd);
              const last = st.last.has(k) ? st.last.get(k) : -Infinity;
              if (t - last < icd - 1e-9) continue;
              st.last.set(k, t);
              if (st.pool >= cap) {                           // 原文「上限50点」：满了就丢弃
                st.trace.push({ t: t, kind: ru.kind, elem: elem, add: 0, pool: st.pool, by: chrCN(h.chr), skill: h.sid, win: inWin, full: true });
                continue;
              }
              const add = Math.min(Number(ru.gain) || 0, cap - st.pool);
              st.pool += add; st.gained += add; st.trig++;
              st.trace.push({ t: t, kind: ru.kind, elem: elem, add: add, pool: st.pool, by: chrCN(h.chr), skill: h.sid, win: inWin });
              if (!h.shg) h.shg = [];
              h.shg.push({ kind: ru.kind, elem: elem, add: add, pool: st.pool, win: inWin });   // 明细行可见（+2/+1 与当前层数）
            }
          }
        }
      }
      // 延奏【驭时】：开一个「间隔缩到 1 秒」的窗口（只有声明里 window.on 列到的技能）
      function resAutoOnCast(chr, sid, t) {
        for (const st of RES_AUTO) {
          if (!st.on) continue;
          if (chrCN(chr) !== st.own) continue;
          const win = st.cfg.window;
          if (!win) continue;
          const list = Array.isArray(win.on) ? win.on : [win.on];
          if (list.indexOf(String(sid)) < 0) continue;
          st.winUntil = Math.max(st.winUntil, t + (Number(win.dur) || 20));
          st.wins.push({ t: t, until: st.winUntil });
          st.trace.push({ t: t, kind: "win", elem: "-", add: 0, pool: st.pool, by: chrCN(chr), skill: String(sid) });
        }
      }
      // 消耗：轴行「资源」填了值 = 手填生效（以手填为起点）；留空 = 用池子里的层数
      function resAutoSpend(ev, sd, t) {
        for (const st of RES_AUTO) {
          if (!st.on) continue;
          if (!(Number(sd.resPerPoint) > 0)) continue;        // 只有带「每层倍率」的技能条才消耗
          if (chrCN(ev.chr) !== st.own) continue;
          const cap = Number(sd.resMax) || Number(st.cfg.cap) || 50;
          const manual = Number(ev.res) > 0;
          if (manual) {
            // 手填生效：以手填层数为**起点**（本资源无逐层递减/失效机制 → 起点即本次可用层数），
            //   随后按本次施放消耗掉（池子归零），之后的命中继续按原文节奏累积。
            st.pool = Math.min(cap, Number(ev.res));
            st.trace.push({ t: t, kind: "manual", elem: "-", add: 0, pool: st.pool, by: chrCN(ev.chr), skill: String(ev.skill) });
            const _u = Math.min(cap, st.pool);
            st.pool -= _u; st.spent += _u;
            st.trace.push({ t: t, kind: "spend", elem: "-", add: -_u, pool: st.pool, by: chrCN(ev.chr), skill: String(ev.skill), use: _u, manual: true });
            return { st: st, use: _u, manual: true };
          }
          const use = Math.min(cap, st.pool);
          st.pool -= use; st.spent += use;
          st.trace.push({ t: t, kind: "spend", elem: "-", add: -use, pool: st.pool, by: chrCN(ev.chr), skill: String(ev.skill), use: use });
          return { st: st, use: use, manual: false };
        }
        return null;
      }
      // ============================================================
      //  ★ v420 迁移批 4-6（26 号 §4.30 D108~D111）：**同奏链数门槛声明化**
      // ------------------------------------------------------------
      //  「哪个角色的同奏在第几链解锁什么」= `data\机制-状态.js` 的 `DATA_DUET.gates`（数据，10 条）；
      //  本段只解释，引擎里再没有 `xinChain >= 4` / `suoChain >= 6` 这种「槽位取链数再比字面量」的写法。
      //  · `slot`  = `DATA_BRIDGES.slots` 的能力名 → 解析出 owner（owner 不在队 = 这条门槛不存在）；
      //  · 门槛    = owner 的**共鸣链**（`ECHO_CONFIG[owner].chain`）≥ `chainMin`；
      //  · 命中后按声明里的动作执行：`capAdd` / `capFloor`（上限）、`stackAdd`（层数）、`buff`（生效 buff）、
      //    `mul`（每层收益倍率）。
      //  六个作用点（= 旧内联的位置；同一作用点按**声明顺序**执行 —— 改顺序等于改结算顺序）：
      //    cap       循环前算【同奏增益】层数上限（两条：心 6 链 +1 / 锁暝 6 链至少 4）
      //    gain      获得【同奏】的那一刻（心 C4 第 2 条）
      //    respond   响应【同奏】的那一刻（心 C4 第 3 条 / 心 C6 额外 1 层）
      //    cast      拥有者施放技能时、切人解析之前（锁暝 C3 额外 1 层 / C2 下一位爆伤）
      //    stacks    「同奏增益生效」处（心 C1 / C3 的自身 buff；条件不成立时 `offOnFail` 撤销）
      //    perStack  每层收益倍率取值处（锁暝 C6 ×1.5）
      //  ★ 等价性：这 10 条的字面量、数值、buff id/名字/窗口、执行顺序全部**逐字照抄**旧内联，
      //    等价证据 = 全量指纹 2928 行 0 差异 + 两条基线一位不动 + C386 的 12 档门槛断言（见 92 号 §3）。
      const DUET_GATES = (window.DATA_DUET && Array.isArray(window.DATA_DUET.gates)) ? window.DATA_DUET.gates : [];
      const _duetSlotCache = new Map();          // 能力名 → 槽位（每次模拟解析一次）
      function _gateSlot(g) {
        const cap = String((g && g.slot) || "");
        if (!_duetSlotCache.has(cap)) _duetSlotCache.set(cap, _bridgeSlot(cap));
        return _duetSlotCache.get(cap) || null;
      }
      // 单条门槛判定：返回 {key,cn}（命中）或 null（不命中）；ctx 缺省 = 不判事件维度
      function _gateMatch(g, ctx) {
        if (!g) return null;
        const s = _gateSlot(g);
        if (!s) return null;                                            // 槽位没声明 / owner 不在队
        if (ctx && ctx.who != null && !chrSame(ctx.who, s.key)) return null;   // 只认 owner 自己的事件
        if (Number(((ECHO_CONFIG[s.key] || {}).chain) || 0) < (Number(g.chainMin) || 0)) return null;
        const w = g.when || {};
        if (w.skills && w.skills.map(String).indexOf(String((ctx && ctx.skill) || "")) < 0) return null;
        if (w.mode && String(modeOfChr(s.key) || "") !== String(w.mode)) return null;
        if (w.stacksActive && !(ctx && ctx.stacksActive)) return null;
        return s;
      }
      // 某作用点上命中的全部门槛（按声明顺序）
      function _gatesAt(on, ctx) {
        const out = [];
        for (let i = 0; i < DUET_GATES.length; i++) {
          const g = DUET_GATES[i];
          if (!g || g.on !== on) continue;
          const s = _gateMatch(g, ctx);
          if (s) out.push({ g: g, s: s });
        }
        return out;
      }
      // 门槛的 `buff` 动作：字段顺序与旧内联逐字一致
      //   （id → name → zone → value → [onlySkills] → [forChr] → start → end → scope → who）
      //   value = base + per × min(perCap, 同奏层数)；`window:"duet"` = 窗口跟着【同奏增益】，
      //   否则 start = 施放时刻、end = start + dur。
      function _gateBuff(hit, duet, buffMap, t, next) {
        const bf = hit.g.buff, s = hit.s;
        if (!bf || !buffMap || !bf.id) return;
        const stk = Number(duet && duet.stacks) || 0;
        const cap = (bf.perCap == null) ? 4 : Number(bf.perCap);
        // ★ v422 批 5-1（26 号 §4.31 D118）：每层的 `per` 吃「每层效果倍率」`_duetLayerMul`
        //   （= `DATA_DUET.gates` 里 `on:"perStack"` 的 mul，锁暝 6 链 ×1.5）。
        //   旧写法只有 `DUET.perStack` 那一项被放大 —— 那是「+3% 最终伤害」专属的近似，见 `_duetLayerMul` 注释。
        const val = (Number(bf.base) || 0) + (Number(bf.per) || 0) * _duetLayerMul * Math.min(cap, stk);
        const _duetWin = (bf.window === "duet");
        const start = _duetWin ? ((duet.since != null) ? duet.since : (t || 0)) : (t || 0);
        const end = _duetWin ? duet.until : ((t || 0) + (Number(bf.dur) || 30));
        const o = { id: bf.id, name: bf.name, zone: bf.zone, value: val };
        if (bf.onlySkills) o.onlySkills = bf.onlySkills.slice();
        if (bf.forNext) { if (!next) return; o.forChr = [next]; }
        else if (bf.forSelf) o.forChr = [s.cn];
        o.start = start; o.end = end;
        o.scope = bf.scope || "team";
        o.who = s.cn;
        buffMap.set(o.id, o);
      }
      // 门槛的 `stackAdd` 动作：+N 层【同奏增益】（上限 duetStacksCap；重复获得刷新 `until`）
      //   ★ v422 批 5-1（26 号 §4.31 D118）：第三个参数 = **提供者**（门槛 owner 的中文名；不传 = 无主叠层）。
      //     传了提供者就守「同时上限 `maxProvide`」+「满额时仅刷新持续时间」（锁暝 C3 的原文后半句）。
      function _gateStack(duet, t, add, providerCn) {
        if (!duet || !add) return;
        const _t = t || 0;
        if (providerCn) {
          const _maxP = (DUET.maxProvide[providerCn] != null) ? DUET.maxProvide[providerCn] : Infinity;
          const p = _provOf(duet, providerCn, _t);
          if (p.n >= _maxP) {                       // 已有满额层数且未过期 → 仅刷新时长（不叠层）
            duet.until = _t + DUET.stackDur;
            p.until = _t + DUET.stackDur;
            duet.refreshed = (duet.refreshed || 0) + 1;
            return;
          }
          if (duet.stacks < duetStacksCap) {
            duet.stacks++; duet.until = _t + DUET.stackDur;
            _provAdd(duet, providerCn, _t);
            duet.provided.set(providerCn, (duet.provided.get(providerCn) || 0) + 1);
            const _pf = (DUET.chars[providerCn] || {}).provideFlag;
            if (_pf) duet[_pf] = (duet[_pf] || 0) + 1;
          } else {
            duet.until = _t + DUET.stackDur;        // 队伍层数到顶 → 刷新（不加层、不记提供者）
          }
          return;
        }
        if (duet.stacks < duetStacksCap) { duet.stacks++; duet.until = _t + DUET.stackDur; }
      }
      // ★ v408 迁移批 2b-2：心的两个状态对象已物理删除 ——
      //   `xinRes`（应世心 100 / 照世心 300 / 统御众机旗标）与 `xinTxy`（霆心域 100 层）
      //   现在由 `data\机制-状态.js` 的 `DATA_STATES.心` 保管（res + 规则），引擎里只剩**只读视图**：
      //     · 下面 `_xinView()` / `_xinTxyV()` 两个访问器（读 `_mech` 里的声明态）；
      //     · 仍留在引擎的三段**效应侧**机制（都已有声明无法表达的能力缺口，见 79 号 §6）：
      //       ① 电磁效应每次触发不衰减（`TL.dotStep` 的 noDecay）与 C6「电磁伤害可暴击」（固定 80%/230%）；
      //       ② C1 踏月归心 / C3 万阙垂天 主动结算一次【电磁效应】伤害（自定义倍率，走 `effectHitDamage`）；
      //       ③ 共鸣回路「每添加 1 层【电磁爆发】→ +1 层霆心域 并消耗目标全部爆发」（跨系统：要 `_ap.burst`）。
      //   原文（_scripts\_appfeng-cache\1311.json 共鸣回路·共鸣模态·电磁）：
      //     「队伍中的角色为目标添加【电磁爆发】后，每添加 1 层【电磁爆发】使心获得 1 层霆心域，可叠加 100 层，
      //       并消耗目标全部的【电磁爆发】层数。心切换模态时移除霆心域。」
      //     「施放共鸣技能·踏月归心一定时间后，消耗全部霆心域。」
      //   C1【授以舟楫渡潮生】·电磁模态：「心进入战斗状态时，若霆心域层数不足 50 层，则增加至 50 层，每 12 秒可触发一次。」
      //   ★ 转化链条（v371 已补齐）：① 电磁效应叠满（10 层 / 千咲在队 13 层）后再附加 → 溢出层转【电磁爆发】
      //     （官方原文见 stackAdd 上方常量块）；② 心在队且电磁模态 → 每添加 1 层爆发换 1 层霆心域、并消耗目标全部爆发
      //     （本段下方 runSimulation 里接线）。所以霆心域现在有两条来源：C1 进战补 50（声明侧 `res.txy.init` 表达式）
      //     / 轴行「资源」列手填（声明侧 pre 规则读 `resCol`），以及「队友把目标的电磁效应叠满并继续附加」（留引擎）。
      // 穗穗共鸣链（v363 B1）：C2 的触发口径要读链数
      //   ★ v405 迁移批 2a-2：C2 已搬进 `DATA_STATES.穗穗`（`chainMin:2` 由声明侧判），这两个常量（ssKey/ssChain）
      //   在引擎里已无读者 —— 按批 1「只做减法」的约定**物理删除**（27 号「角色查找族」同时少 1 处）。
      // ★ v416 迁移批 4-2 / ★ v420 迁移批 4-6：锁暝侧的同奏门槛（6 链上限 / 每层收益 / 3·2 链队伍 buff）
      //   已全部下沉到 `DATA_DUET.gates`（`slot:"duetSide"` 的四条），引擎里不再有 `suoChain` 这类派生常量。
      // ★ v397 迁移批 1：锁暝的 suoRes 旧状态对象已物理删除（妄执/念相/禁锁契主/协契/延奏窗口
      //   全部由 data\机制-状态.js 的 DATA_STATES.锁暝 驱动，_mech 里）。
      // 声明式角色状态（B0 · v362）：只为「有 DATA_STATES 声明」的角色建，其余为空 Map。
      //   ★ v397 迁移批 1：清宵的 qingRes/qingState（琴心/剑韵/心剑意/天钧/万物和鸣/清邪剑诀）与
      //   陆·赫斯的 luState（日髓/终局之释义/黄金裁量）同样已物理删除 —— 现在只有声明侧一条通路。
      const _mech = (window.Mech && Mech.initTeam) ? Mech.initTeam(axisChrs, legacyOn) : new Map();
      // ★ v415 迁移批 4-1：**声明式场地**（`data\机制-状态.js` 的 `window.DATA_FIELDS`）——
      //   只给「归属角色在队」的场地建状态；引擎不认识任何角色名（owner 是数据）。
      //   位置与 `_mech` 同级：两者都要在事件循环之前建好（chain 决定场地时长）。
      const _fields = (window.Mech && Mech.initFields) ? Mech.initFields(axisChrs) : [];
      // ★ v378 B6：声明式资源的「轴行初值」（菲比【祈愿】/【福音】可在轴行 qy/fy 手填）
      if (_mech.size && window.Mech && Mech.seedAxis) Mech.seedAxis(_mech, fullAxis);
      if (_mech.size && window.Mech && Mech.syncTargetScoped) Mech.syncTargetScoped(_mech);
      // ============================================================
      //  ★ parallel/heart（C688）：**「资源自动消费」执行器**（声明侧 = `DATA_STATES[x].autoConsume`）
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1311.json` skill[3]【引枢作清辉】「敕令」段逐字）：
      //    「施放【转相】时，心将同时获得21层【敕令】，上限21层，持续45秒，持续时间结束移除全部层数。
      //      队伍中在场角色造成伤害后，心将在后续3秒内自动消耗【敕令】，该效果每秒至多获得1次，
      //      重复获得时刷新该效果持续时间：
      //       · 消耗【敕令】时，从万相神宫召唤【飞阙】对目标进行一次协同攻击，造成导电伤害。
      //       · 每秒至多自动消耗1层【敕令】。
      //       · 通过【飞阙】造成的伤害不会获得该效果。
      //       · 心失去意识时，移除全部【敕令】。」
      //  Wu 2026-12-06 口径（六条；①⑥ 落在数据侧，②~⑤ 落在本段）：
      //    ① 转相获得 21 层 / 上限 21 / 45 秒到期整窗移除 / `down` 清层  ⇒ `DATA_STATES.心` 的两条规则
      //    ② 在场角色**真实正伤害**后开 3 秒消费窗；**固定秒桶**每秒最多刷新 1 次  ⇒ `_consumeArm`
      //    ③ **下一整秒**首次消费、每秒最多 1 层、在**真实时刻**生成 `r02` 飞阙  ⇒ `_consumeTick`
      //    ④ 飞阙 = **完整真实协同命中**（普通 Buff 照常触发），但**飞阙伤害不刷新自己的消费窗** ⇒ 行标记 + 排除
      //    ⑤ 0 层 / `down` / 45 秒到期 / **再次转相** ⇒ 立即停止后续排程、**不生成 0 伤幽灵行** ⇒ 世代号 + 到点复检
      //    ⑥ `DATA_DUET.chars.心.gainCond` 的 r02 遗留映射由数据侧修正
      //  ★ 排程不另造队列：复用 `spliceRuntimeEvents`（按真实时刻插回**同一遍**遍历）。
      //    「停止」= **世代号 + 到点复检**：每条 tick 行带 `consumeGen`，到点先验票；票废就整行 `continue` 掉
      //    —— 不进命中、不进账本、不进曲线 ⇒ 正文那句话「不生成 0 伤幽灵行」是结构性的，不是靠 `dmg>0` 过滤。
      //  ★ 状态全部住在声明侧 `res`（`chiling*` 六项）：本段只经 `Mech.stateSet` 写、只经 `st.res` 读，
      //    引擎不另存一份 ⇒ `runSimulation().mech["心"]` 就是真身，诊断/测试/UI 读到的是同一份。
      //  ★ 执行器**不认角色名**：给谁装只看「声明了 `autoConsume` 且 `res` 里有那条 stack」——
      //    将来别的角色/别的资源要用，只加数据。
      const _consumeSpecs = (function () {
        const out = [];
        if (!window.Mech || !Mech.stateSet) return out;
        for (const st of _mech.values()) {
          const sp = st.def && st.def.autoConsume;
          if (!sp || !sp.stack || !sp.emit) continue;
          if (st.res[sp.stack] === undefined) continue;               // 层数资源没声明 ⇒ 不启用（fail-closed）
          const _sd = skillDef(st.key, sp.emit);
          if (!_sd || String(_sd.id) !== String(sp.emit)) continue;   // 数据里没有这条技能 ⇒ 不启用
          out.push({
            cn: st.cn, key: st.key, spec: sp, sid: String(sp.emit),
            armWin: Math.max(0, Number(sp.armWindow == null ? 3 : sp.armWindow) || 0),
            bucket: Math.max(1e-6, Number(sp.bucket == null ? 1 : sp.bucket) || 1),
            step: Math.max(0.001, Number(sp.interval == null ? 1 : sp.interval) || 1),
            // 原文「通过【飞阙】造成的伤害不会获得该效果」—— 缺省 true（不写就按原文），显式 false 才是另一条规则
            excludeSelf: sp.excludeSelf !== false,
          });
        }
        return out;
      })();
      // 声明侧读（`st.res` 是唯一真身；没声明过 = 0，不补建）
      const _cres = function (sp, rid) {
        const st = _mech.get(sp.cn);
        return st ? (Number(st.res[rid]) || 0) : 0;
      };
      const _cset = function (sp, rid, v, t) { return Mech.stateSet(_mech, sp.cn, rid, v, t); };
      // 「这一行是不是**飞阙自己**打出来的」—— 本轮伤害不获取该效果（原文第三条）。
      //   两种来源：① 运行时 tick 行（`consumeTick`）② 玩家手写的 `r02` 轴行（同一个伤害条）。
      const _isEmitRow = function (sp, ev) {
        if (!ev) return false;
        if (ev.consumeTick) return true;
        return String(ev.skill == null ? "" : ev.skill) === sp.sid;
      };
      // 排一条 tick 行（唯一插入口）：带上**排程世代**，到点验票
      const _consumePush = function (sp, t, curEv) {
        const row = {
          t: t, chr: sp.key, skill: sp.sid, times: 1, mult: null, res: 0, note: "",
          consumeTick: true, consumeGen: _cres(sp, "chilingGen"),
        };
        spliceRuntimeEvents(fullAxis, curEv, [row], null);
        return row;
      };
      // ② 开窗（唯一入口）：在场角色的**真实正伤害** ⇒ `arm = t + 3`；**固定秒桶**每秒最多刷新 1 次
      const _consumeArm = function (ev, t) {
        let n = 0;
        for (const sp of _consumeSpecs) {
          if (!ev || ev.auto || ev.consumeTick || ev.seqTick) continue;             // 派生命中 / tick 自己永不开窗
          if (sp.excludeSelf && _isEmitRow(sp, ev)) continue;     // 飞阙（含手写 r02）不开窗（原文第三条）
          const layers = _cres(sp, "chiling");
          if (!(layers > 0)) continue;                                // 0 层 ⇒ 不开窗（也不排程）
          if (!(t <= _cres(sp, "chilingUntil") + 1e-9)) continue;     // 45 秒已到期
          const bk = Math.floor(t / sp.bucket + 1e-9);                // 固定秒桶（不是滚动窗）
          const last = _cres(sp, "chilingGainSec");
          if (last >= 0 && bk <= last + 1e-9) continue;               // 同桶 ⇒ 只刷一次（原文「每秒至多获得1次」）
          _cset(sp, "chilingArm", t + sp.armWin, t);
          _cset(sp, "chilingGainSec", bk, t);
          // 首次消费 = **下一整秒**（「后续3秒内自动消耗」+「每秒至多自动消耗1层」）
          if (!(_cres(sp, "chilingNext") >= 0)) {
            const nt = +((bk + 1) * sp.bucket).toFixed(6);
            _cset(sp, "chilingNext", nt, t);
            _consumePush(sp, nt, ev);
          }
          n++;
        }
        return n;
      };
      // 45 秒到期：清层 + 作废已排程（「持续时间结束移除全部层数」）
      const _consumeExpire = function (t) {
        let n = 0;
        for (const sp of _consumeSpecs) {
          if (!(_cres(sp, "chiling") > 0)) continue;
          const until = _cres(sp, "chilingUntil");
          if (!(until > 0) || t <= until + 1e-9) continue;
          _cset(sp, "chiling", 0, t);
          _cset(sp, "chilingArm", -1, t);
          _cset(sp, "chilingNext", -1, t);
          _cset(sp, "chilingGen", _cres(sp, "chilingGen") + 1, t);
          n++;
        }
        return n;
      };
      // ③ 到点消费（唯一入口）：验票 → 扣 1 层 → 本行就是那道**真实飞阙**；④⑤ 的停机判据全在这里
      const _consumeTick = function (ev, t) {
        let sp = null;
        for (const x of _consumeSpecs) { if (chrSame(x.key, ev.chr)) { sp = x; break; } }
        if (!sp) return false;
        const _cancel = function () {
          if (Math.abs(_cres(sp, "chilingNext") - t) <= 1e-9) _cset(sp, "chilingNext", -1, t);
          return false;
        };
        if (Number(ev.consumeGen) !== _cres(sp, "chilingGen")) return _cancel();   // 再次转相 / down / 到期 ⇒ 票作废
        _consumeExpire(t);                                                          // 到点先结 45 秒
        if (Number(ev.consumeGen) !== _cres(sp, "chilingGen")) return _cancel();
        const layers = _cres(sp, "chiling");
        if (!(layers > 0)) return _cancel();                                        // 0 层 ⇒ 停
        if (t > _cres(sp, "chilingArm") + 1e-9) return _cancel();                   // 3 秒消费窗已停
        _cset(sp, "chiling", layers - 1, t);                                        // 每秒至多 1 层（每条 tick 只走一次）
        if (Math.abs(_cres(sp, "chilingNext") - t) <= 1e-9) _cset(sp, "chilingNext", -1, t);
        const left = layers - 1;
        const nt = +(t + sp.step).toFixed(6);
        if (left > 0 && nt <= _cres(sp, "chilingArm") + 1e-9 && nt <= _cres(sp, "chilingUntil") + 1e-9) {
          _cset(sp, "chilingNext", nt, t);
          _consumePush(sp, nt, ev);
        }
        _consumeLog.push({ t: t, chr: sp.cn, left: left });
        return true;
      };
      // ============================================================
      //  ★ parallel/suisiui（C697）：**「定时派生序列」执行器**（声明侧 = `DATA_STATES[x].autoSeq`）
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1110.json` skill[5] 延奏【渌水盈盈】/【仙游碧落】/【翾舞】，逐字）：
      //    「施放时，若当前场上存在【山河水境】，则穗穗进入【仙游碧落】状态。」
      //    「消耗至少200点【芳菲信】：·山河水境存在时，仙游碧落状态下，飞仙演舞一定时间后会进行第1次【翾舞】。」
      //    「消耗至少400点…第2次【翾舞】。」「消耗至少600点…第3次【翾舞】。」
      //    「【仙游碧落】持续30秒。…仙游碧落状态期间，穗穗不是队伍中登场角色时，会依附于山河水境之上
      //      进行飞仙演舞，并根据施放延奏技能·渌水盈盈时消耗的【芳菲信】，每隔一定时间进行一次【翾舞】。
      //      穗穗为队伍中登场角色时，暂停飞仙演舞。山河水境不存在时，退出【仙游碧落】状态。」
      //    「每次进行【翾舞】时，使附近队伍中所有角色获得6秒的【重明照影】，为山河水境内敌方目标
      //      附加一层【霜渐效应】，为山河水境内附近队伍中登场角色回复生命值。」
      //  Wu 2026-12-06 口径（逐字）：「满600芳菲信，后台不被打断，就是延奏起算 → 6s第一次 →
      //    再6s第二次 → 再6s第三次；次数上限由芳菲信消耗决定，不是无限每6s跳。附加约束：
      //    山河水境消失、穗穗切回前台，都会停止这套计时。」
      //  ① 次数上限 = **延奏那一刻消耗的【芳菲信】档位**（`countFrom.tiers`：≥200/≥400/≥600 → 1/2/3 次，
      //    原文三档逐字）；不是「每 6 秒一跳无限进行」。每次【翾舞】**不再**消耗【芳菲信】。
      //  ② 时钟只走「穗穗不是登场角色」的那段时间（`pauseOnField`，原文「穗穗为队伍中登场角色时，**暂停**
      //    飞仙演舞」）—— 在场时间线取**手写轴行的施放者**（与主循环 `_onfieldNow` / `_hitOpts.onfieldChr`
      //    同一口径：延奏之后 = 「无人」；派生行不推进在场者）⇒ 回场再离场**续上**（暂停 ≠ 清零），
      //    清零只发生在「退出【仙游碧落】」。
      //  ③ 停止三条：场地不在（原文「山河水境不存在时，退出【仙游碧落】状态」）/【仙游碧落】30 秒到期 /
      //    再次延奏（新世代）—— 到点复检，票废就整行 `continue`（不生成 0 伤幽灵行，与 heart 的
      //    `consumeTick` 同一处置）。
      //  ④ 首次与后续间隔 = 轴级输入 `ssXwIv`（默认 **6 秒**）：原文只写「飞仙演舞**一定时间**后」，没给数 ⇒
      //    按既定口径（缺外参 ⇒ 轴级输入 + 固定默认）接，不猜。
      //  ★ 状态住声明侧 `res`（`xwStart/xwUntil/xwGen/xwDone`）：诊断 / 测试 / UI 读到的是同一份真身；
      //    引擎只写 `xwDone`（已派生次数），其余三个由数据侧「入【仙游碧落】」规则写（一条规则一个出处）。
      //  ★ 本执行器**不认角色名**：给谁排程只看「声明了 `autoSeq` 且 `res` 里有那四条」。
      //    两个轴级输入是**字面读取**（`schema-check` 的双向对账要求有字面读取点）——将来第二个用户
      //    要用不同的输入口，再把 key 下沉进声明。
      const _seqSpecs = (function () {
        const out = [];
        if (!window.Mech || !Mech.stateSet) return out;
        for (const st of _mech.values()) {
          const list = st.def && st.def.autoSeq;
          if (!Array.isArray(list)) continue;
          for (const sp of list) {
            if (!sp || !sp.emit || !sp.trigger || !sp.res) continue;
            // 技能库里没有这条 ⇒ 不启用（`skillDef` 的缺省桩 `type:"其他"`）——「拼错 = 静默不派生」在
            //   `schema-check` 是硬错误，这里只是运行时 fail-closed。
            const _sd = skillDef(st.key, sp.emit);
            if (!_sd || String(_sd.type) === "其他") continue;
            const need = ["start", "until", "gen", "done"];
            if (!need.every(function (k) { return sp.res[k] && st.res[sp.res[k]] !== undefined; })) continue;
            out.push({ cn: st.cn, key: st.key, spec: sp, sid: String(sp.emit) });
          }
        }
        return out;
      })();
      const _seqRes = function (sp, rid) {
        const st = _mech.get(sp.cn);
        return st ? (Number(st.res[rid]) || 0) : 0;
      };
      const _seqSetR = function (sp, rid, v, t) { return Mech.stateSet(_mech, sp.cn, rid, v, t); };
      // 一条轴行的「之后」在场者（延奏之后 = ""「无人」；派生行不推进在场者）—— 与主循环逐字同源
      const _seqPresenceOf = function (row) {
        if (!row) return "";
        return isOutroSkill(skillDef(row.chr, row.skill)) ? "" : String(row.chr == null ? "" : row.chr);
      };
      // 时刻 ≤ t 的最后一条**手写**轴行留下的在场者
      const _seqPresenceUpto = function (t) {
        let p = "";
        for (const r of fullAxis) {
          if ((Number(r.t) || 0) > t + 1e-9) break;
          if (r.auto || r.consumeTick || r.seqTick) continue;
          p = _seqPresenceOf(r);
        }
        return p;
      };
      // 「飞仙演舞」走表器：从 `fromT` 起**只累计「穗穗不是登场角色」的秒数**，返回累计到 `due` 秒的
      //   绝对时刻；越过 `limit` 仍走不完（含「她一直挂在场上」）⇒ null
      const _seqWhen = function (sp, fromT, due, limit) {
        let cur = fromT, acc = 0, pres = _seqPresenceUpto(fromT);
        // `pauseOnField:false` = 不暂停（只有「不是登场角色时才走表」这层语义时才判在场）
        const _active = function () { return !(sp.spec.pauseOnField !== false && pres && chrSame(pres, sp.key)); };
        const _walk = function (endT) {
          if (!_active()) return null;
          const need = due - acc;
          if (cur + need <= endT + 1e-9) return +(cur + need).toFixed(6);
          acc += (endT - cur);
          return null;
        };
        for (const r of fullAxis) {
          if (r.auto || r.consumeTick || r.seqTick) continue;
          const rt = Number(r.t) || 0;
          if (rt <= fromT + 1e-9) continue;
          if (limit != null && rt > limit + 1e-9) break;
          const got = _walk(rt);
          if (got != null) return got;
          cur = rt; pres = _seqPresenceOf(r);
        }
        return _walk(limit == null ? Infinity : limit);
      };
      // 次数上限 = 延奏那一刻消耗的【芳菲信】档位（原文「消耗至少200/400/600点 → 第1/2/3次【翾舞】」）
      const _seqCap = function (sp) {
        const v = Number(axisVal("ssXwFfx")) || 0;
        let n = 0;
        for (const tr of ((sp.spec.countFrom && sp.spec.countFrom.tiers) || [])) {
          if (v >= Number(tr[0]) - 1e-9) n = Number(tr[1]);
        }
        return n;
      };
      const _seqIv = function () { return Number(axisVal("ssXwIv")) || 0; };
      // 场地在 t 是否存在（原文「山河水境不存在时，退出【仙游碧落】状态」）
      const _seqFieldOk = function (sp, t) {
        const fid = String(sp.spec.field || "");
        if (!fid) return true;
        for (const f of _fields) {
          if (f.id !== fid) continue;
          // `Number(...)` 夹一道：轴行的 `t` 允许写成字符串（旧存档/手改卡），而 `f.until` 是
          //   `t + dur` 算出来的 —— 字符串 t 会把它拼成 `"030"`，比较直接变 NaN ⇒ 场地被误判成不在。
          return (Number(f.stage) > 0) && (t <= Number(f.until) + 1e-9);
        }
        return false;      // 场地没建（归属角色不在队 / 数据没声明）⇒ fail-closed
      };
      // 排一条【翾舞】行（唯一插入口）：带**排程世代**，到点验票
      const _seqPush = function (sp, t, curEv, k) {
        const row = {
          t: t, chr: sp.key, skill: sp.sid, times: 1, mult: null, res: 0,
          note: String(sp.spec.note || "【翾舞】").replace(/\{k\}/g, String(k)),
          seqTick: true, seqGen: _seqRes(sp, sp.spec.res.gen),
        };
        spliceRuntimeEvents(fullAxis, curEv, [row], null);
        return row;
      };
      // 起算（唯一入口）：本行是 trigger 技能，且**本行刚把 `res.start` 写成 t**（= 数据侧规则已判过场地门）
      const _seqArm = function (ev, t) {
        let n = 0;
        for (const sp of _seqSpecs) {
          if (ev.auto || ev.consumeTick || ev.seqTick) continue;
          if (!chrSame(ev.chr, sp.key)) continue;
          const _sd = skillDef(ev.chr, ev.skill);
          if (!_sd || String(_sd.code || _sd.id) !== String(sp.spec.trigger)) continue;
          if (Math.abs(_seqRes(sp, sp.spec.res.start) - t) > 1e-9) continue;   // 不是本行起算
          const until = _seqRes(sp, sp.spec.res.until);
          const cap = _seqCap(sp);
          const iv = _seqIv();
          if (!(cap > 0) || !(iv > 0) || !(until > t + 1e-9)) continue;
          const t1 = _seqWhen(sp, t, iv, until);
          if (t1 == null || t1 > until + 1e-9) continue;
          _seqPush(sp, t1, ev, 1);
          n++;
        }
        return n;
      };
      // 到点（唯一入口）：验票 → 场地 /【仙游碧落】/ 次数三道门 → 本行就是那一次【翾舞】；顺带排下一跳
      const _seqTick = function (ev, t) {
        let sp = null;
        for (const x of _seqSpecs) { if (chrSame(x.key, ev.chr)) { sp = x; break; } }
        if (!sp) return false;
        const R = sp.spec.res;
        if (Number(ev.seqGen) !== _seqRes(sp, R.gen)) return false;        // 再次延奏 ⇒ 票作废
        const until = _seqRes(sp, R.until);
        if (!(until > 0) || t > until + 1e-9) return false;                // 【仙游碧落】到期 ⇒ 退出状态
        if (!_seqFieldOk(sp, t)) return false;                             // 山河水境不在 ⇒ 退出【仙游碧落】
        const done = _seqRes(sp, R.done);
        const cap = _seqCap(sp);
        if (!(cap > done)) return false;                                   // 次数上限已到（不无限跳）
        // 在场复核（防线）：正常路径下 `_seqWhen` 排程时就避开了在场段 —— 真不一致时按**同一张时刻表**
        //   改期（不吞跳）；改期也排不出来（越过【仙游碧落】）才丢弃。
        const pres = _seqPresenceUpto(t - 1e-6);
        if (sp.spec.pauseOnField && pres && chrSame(pres, sp.key)) {
          const due = _seqWhen(sp, _seqRes(sp, R.start), _seqIv() * (done + 1), until);
          if (due != null && due > t + 1e-9) _seqPush(sp, due, ev, done + 1);
          return false;
        }
        _seqSetR(sp, R.done, done + 1, t);
        const k = done + 1;
        if (k < cap) {
          const t2 = _seqWhen(sp, _seqRes(sp, R.start), _seqIv() * (k + 1), until);
          if (t2 != null && t2 <= until + 1e-9 && t2 > t + 1e-9) _seqPush(sp, t2, ev, k + 1);
        }
        return true;
      };
      // ★ v420 迁移批 4-6（26 号 §4.30 D110）：**诊断只读视图的归属表**
      //   「哪个角色的声明态要暴露成哪个输出字段」= `data\机制-状态.js` 的 `window.DATA_MECH_VIEW`（数据）。
      //   为什么要有它：这些视图只是给诊断面板/测试的**旧字段名兼容层**（形状即输出契约，故形状仍在本文件），
      //   但「是谁」不该以角色名字面量的形式写进引擎 —— 换角色只改数据一行。
      //   ★ 视图只读、不影响任何数字（它们都在 runSimulation 的返回值里，事件循环之后才构造）。
      const MECH_VIEWS = (window.DATA_MECH_VIEW && window.DATA_MECH_VIEW.views) ? window.DATA_MECH_VIEW.views : {};
      const _mechOf = function (k) {
        const d = MECH_VIEWS[k];
        const nm = (d && d.owner) ? chrCN(d.owner) : "";
        return nm ? (_mech.get(nm) || null) : null;
      };
      const _luView = function () {
        const _st = _mechOf("lu");
        if (!_st) return null;
        return { layers: _st.res.layers, golden: !!_st.res.golden, energy: _st.res.energy };
      };
      // ★ v408 迁移批 2b-2：心的只读访问器（声明态真身在 `_mech` 里，键 = 中文名「心」）
      //   · `_xinView()`  → 输出视图（旧字段名 `res.xin` 的 {ying,zhao,tongyu}）
      //   · `_xinTxyV()`  → 霆心域层数（留引擎的三段效应侧机制要读它；写回走 `_xinMech()` 的 res.txy）
      //   ★ v418 迁移批 4-4：这里原来写的是 `_mech.get("心")` —— **数据键的字面量**（不是分支，但没必要留）。
      //   ★ v420 迁移批 4-6：改读 `DATA_MECH_VIEW.views.xin.owner`（数据），引擎里 0 处 `_mech.get("<字面量>")`。
      const _xinMech = function () { const _s = _mechOf("xin"); return _s ? _s.res : null; };
      const _xinView = function () {
        const r = _xinMech();
        return r ? { ying: Number(r.ying) || 0, zhao: Number(r.zhao) || 0, tongyu: !!r.tongyu } : null;
      };
      const _xinTxyV = function () { const r = _xinMech(); return r ? (Number(r.txy) || 0) : 0; };
      // 达妮娅：黯核 / 熵变 / 共形 / 虚质粒子 已全部搬进 `DATA_STATES.达妮娅`（v407 迁移批 2b-1）。
      //   ★ v413 迁移批 3e：引擎里**已无达妮娅专属机制**（蚀域 → `repeat`、C3 协奏能量 → `write.concerto`），
      //   连 `daniaInTeam` 那个布尔也删了 —— 声明态 token 本身（`_mech` 里那条）就是「在队且已声明」的判据，
      //   达妮娅只剩 `dyKey` 一处**角色查找**（C6 集谐的「额外附加 1 层干涉」，跨系统桥）。
      //   ★ v420：那个 token 现在由 `DATA_MECH_VIEW.views.dania.owner` 指出（不再写 `_mech.get("达妮娅")`）。
      // 技能护盾：**唯一来源** = `data\机制-状态.js` 的 `DATA_SHIELD_GRANT`（v417 迁移批 4-3 收口）
      //   形状：{ "<中文名>": { "<技能 code>": { dur, team?, stat?, pct?, flat?, why } } }
      //   同一张表喂**两条**通路（以前是两套数据，4 组数值不一致 —— 88 号 §7-Q2）：
      //     ① 施放当刻 → `shieldState`（吸收量/到期）+ `applyShieldSets()`（「获得护盾」类套装）
      //     ② 持续窗口 buff `auto_shield_<角色>`（utility/shield）→ 景燃 4 链等「有护盾时」判据
      //   技能级 `shield:{dur,...}`（原来住 `data\角色-技能.js`）已物理删除，`schema-check` S5 拦新增。
      //   v379 B6 补丁批的原文出处（布兰特 a11 = 30 秒）已随表搬进数据侧 `why` 字段。
      const SHIELD_GRANT = window.DATA_SHIELD_GRANT || {};
      function shieldSpecOf(chrKey, sid) {
        const t = SHIELD_GRANT[chrCN(chrKey)];
        if (!t) return null;
        const s = t[String(sid)];
        return (s && Number(s.dur) > 0) ? s : null;
      }
      function shieldAmountOf(spec, chrKey) {
        if (!spec) return 0;
        const stat = spec.stat === "atk" ? whiteAtkOf(chrKey)
          : spec.stat === "def" ? ((CHARS[chrKey] || {}).def || 0)
            : ((CHARS[chrKey] || {}).life || 0);
        return (Number(spec.flat) || 0) + (Number(spec.pct) || 0) * stat;
      }
      // 菲比（v378 B6 声明化）：祈愿/福音/赦罪·告解/1·3 链动态倍率 + 光噪附加全部由
      //   data\机制-状态.js 的 DATA_STATES.菲比 驱动；feiState 旧状态对象
      //   ★ v397 迁移批 1：已物理删除（轴行 qy/fy 初值由 Mech.seedAxis 直接读）。
      // ★ v420 迁移批 4-6：`xinMode` 这个派生常量已删除 —— 它的两个读者（心 C1/C3 的同奏模态门）
      //   已下沉到 `DATA_DUET.gates` 的 `when.mode`（引擎按门槛的 slot owner 取模态）。
      // 心 C1【授以舟楫渡潮生】·电磁模态：「心进入战斗状态时，若霆心域层数不足 50 层，则增加至 50 层，每 12 秒可触发一次」
      //   → 轴起点（进战）即 50 层；12 秒的重复触发在单轴内不重复建模（进战只有一次）。
      //   ★ v408 迁移批 2b-2：搬进声明侧 `DATA_STATES.心` 的 `res.txy.init`（表达式读 mode/chain，
      //   见 26 号 §4.18 D61「`res.init` / `res.max` 的表达式环境补 `mode`」），引擎不再写这一行。
      // 景燃（v363 B1）：C3【阴阳交错】窗口——施放共鸣解放·万鬼同葬（r1）后 15 秒内替换【阳变阴合】
      //   ★ v414 迁移批 3f：`jrYinYangUntil` 这个本地变量**已删除**（窗口改记在 `DATA_STATES.景燃` 的
      //   `res.yinYangUntil`，由 pre 规则写、beforeHit 规则读）。
      // 【同奏增益】层数上限：基础 = `DATA_DUET.stacksMax` + 「有角色带 duetCapBoost」（CHARS 数据），
      //   其余全部来自 `DATA_DUET.gates` 的 `on:"cap"`（v420：以前是 `xinChain>=6` / `suoChain>=6` 两行内联）
      let _duetCap = DUET.stacksMax + ([...axisChrs].some(function (c) { return (CHARS[c] || {}).duetCapBoost; }) ? 1 : 0);
      for (const _gh of _gatesAt("cap", null)) {
        const _g = _gh.g;
        if (_g.capAdd != null) _duetCap += Number(_g.capAdd) || 0;
        if (_g.capFloor != null) _duetCap = Math.max(_duetCap, Number(_g.capFloor) || 0);
      }
      const duetStacksCap = Math.min(4, _duetCap);
      // 每层【同奏增益】的收益倍率（v420：`on:"perStack"` 的 `mul`，声明多条则连乘 —— 旧内联是 ×1.5 一处）
      //   ★ v422 批 5-1（26 号 §4.31 D118）：这个倍率从「只放大每层 +3% 最终伤害」扩成
      //     **「每层效果的整体放大」**（`_duetLayerMul`）—— 原文是「队伍中的角色每层【同奏增益】的**效果**提升50%」，
      //     「效果」指这一层带来的全部收益（+3% 最终伤害 / 心的每层 +10% 倍率 / 心 C3 每层 +15% 爆伤 /
      //     锁暝 C2 每层 +6% 爆伤），不是只放大 +3% 那一项。旧写法只乘了 `DUET.perStack`（近似），
      //     现在 `_gateBuff` 里的 `per ×` 也走它（同一个乘数、同一份声明）。
      let _duetPer = DUET.perStack;
      let _duetLayerMul = 1;
      for (const _gh of _gatesAt("perStack", null)) {
        if (_gh.g.mul != null) { _duetPer *= (Number(_gh.g.mul) || 1); _duetLayerMul *= (Number(_gh.g.mul) || 1); }
      }
      // 偏谐值槽：按目标单值（处决时机由它判定）；莫宁谐振场在事件里刷新 fieldUntil
      //   ★ v454（M1b）`fieldBoost` = 当前谐振场的**累积效率加成**（基础 `HARM_GAUGE.fieldBoost` + 声明侧
      //     `field.boostAdd` 的额外项）。它跟 `fieldUntil` 同生同灭（开窗那一刻按**开窗者的共鸣链**算好），
      //     所以是窗口级状态、不是全局常量 —— 莫宁 C2 后半条「2 链起额外 +20%」必须挂在窗口上。
      const hg = { v: 0, lockUntil: 0, fieldUntil: -1, fieldBoost: HARM_GAUGE.fieldBoost, exec: 0, blocked: 0, peak: 0 };
      if (seed && seed.hgV != null) hg.v = seed.hgV;
      // 集谐干涉：**层数上限** = 基础上限 1 + 队伍中「集谐响应」角色数
      //   （5 位响应者各一句「X 在编队中时，目标的【集谐·干涉】效果的**层数上限**增加1层」：
      //     清宵 1413 / 达妮娅 1211 / 莫宁 1209 / 琳奈 1509 / 陆·赫斯 1510 逐字同构）
      //   ★ v596（J-87）：**伤害不再拿这个数当层数** —— 它只是上限。伤害读「目标当前实际层数」
      //     （`Engine.Damage.hit` 从 `opts.targetState["集谐·干涉"]` 现读并夹本上限）。
      //     旧口径「目标常驻在上限」（v402 近似）会让一次谐度破坏都没发生的轴也白吃 cap 层，
      //     且达妮娅 C6 的「+1 层」走标量能越过上限 —— 两件都在本批按原文改掉。
      //   ★ 基础上限 = **1**：谐度破坏把【集谐·偏移】转成【集谐·干涉】时给的就是 1 层
      //     （`TL.harmStep` 的 `{stacks:1}`），而「上限增加1层」是以它为基数的增量 ⇒ 无人响应时上限 1。
      const jxRespCount = [...axisChrs].filter(function (c) { return (CHARS[c] || {}).jxResp; }).length;
      const jxLayers = 1 + jxRespCount;
      // ★ v517/v596：干涉层数的「额外 +N 层」现在只剩**清宵【凝识】**（C3 放大到 2 层）与**达妮娅 C6**，
      //   两者都写**目标状态**并夹上限（v518 撤正清宵的标量；v596 把达妮娅 C6 也从标量改成状态层）
      //   ⇒ 伤害侧没有「+N 层标量」这回事，`_jxBonus` 这个累加器随之删除。
      // ★ v518（J-86）/ v596（J-87）：**上限**是唯一出处 —— `1 + 队内集谐响应者数`。
      //   任何「+N 层」都不许推高伤害标量，只能往目标状态里加、并按本上限夹取。
      const _jxCapLive = jxLayers;
      // 目标级「只触发一次」的记账口（v596 · J-89）——
      //   原文两处「该效果对同一目标只能触发1次」（凝识首击 / 凝识的谐度破坏附赠 1 层干涉）过去都用
      //   队伍级一次性开关（`res.ningshiFirst` / `_jxQingDone`），**多怪转火时不重置**（第二只怪不再触发）。
      //   目标状态本来就是「这一只怪的」，且转火时整表清空（`Mon.takeSwitches` 的 D3 hook）⇒ 挂在
      //   `targetState` 上天然就是按目标记账（与 `harmStep` 的 `cd:<角色>` 同一手法，不新造第二套状态表）。
      const _jxOnce = function (key) {
        const k = "once:" + key;
        if (targetState[k]) return false;
        targetState[k] = { stacks: 1, until: 1e9 };
        return true;
      };
      // 往目标身上的【集谐·干涉】加层（夹上限）：转出层 / 清宵凝识 / 达妮娅 C6 共用这一处
      const _jxAddLayers = function (n) {
        const st = targetState["集谐·干涉"];
        if (!st) return 0;
        st.stacks = Math.max(0, Math.min(_jxCapLive, (Number(st.stacks) || 0) + (Number(n) || 0)));
        return st.stacks;
      };
      const _qxSlot = _bridgeSlot("qingJx");                                  // 清宵在队才有【凝识】
      const qxKey = _qxSlot ? _qxSlot.key : null;
      let _jxQingBonus = 0;
      // ★ v596：`jxLayers` 只作兜底（`hit` 优先读 targetState + jxCap）；`jxCap` 是上限的唯一透传口
      const _hitOpts = { jxLayers: 0, jxCap: _jxCapLive, targetState: targetState };
      // 爱弥斯【共鸣模态】：延1「不可见的守候」→ 除自己外全队 +10% 全伤 20s；
      //   窗口内该角色附加【震谐·偏移】/【聚爆效应】后，自己的这份加深提升到 20%。
      //   ★ v416 迁移批 4-2：不再按角色名 find —— 槽位来自 `DATA_BRIDGES.slots.aimMode`。
      const _aimSlot = _bridgeSlot("aimMode");
      const aimChr = _aimSlot ? _aimSlot.key : null;
      const aimMode = aimChr ? modeOfChr(aimChr) : null;
      // ★ v402 迁移批 2-5：aimSync / aimReso 两个引擎对象已删除 ——【同步率】/【共鸣率】搬进
      //   `DATA_STATES.爱弥斯` 的 res.sync / res.reso（规则见数据侧：manual 手填 / z02·z12 +100 /
      //   e01·e11 满 100 消耗 100 / r31 清零；都不带模态门，与旧对象「只要她在队就存在」一致）。
      //   延1【不可见的守候】的「每人一条 buff + 10%→20% 升级」在 v410 迁移批 3b 搬进声明侧
      //   （`buff[].id` 模板），`aimDeep` 这个 Map 已物理删除；诊断视图 `aim.targets` 改成读 buff 账本里的
      //   `aim_mode_<角色>` 条目（见下面的 `_aimTargets()`）。
      // 爱弥斯·震谐轨迹：响应【震谐·干涉】→ +10 层（上限 30 / 30s）；
      //   光翼共奏（e01/e11）额外 5 段，星屑共振（r21）后 10 段；每层使追加伤害倍率 +4%
      //   ★ v397 迁移批 1：aimState 旧状态对象已物理删除 —— 震谐轨迹/星屑窗口/免消耗
      //   全部由 DATA_STATES.爱弥斯 驱动（下面 _aimView 只是给诊断面板/测试的只读视图）。
      //   ★ v547（J-109 · B1）：**`trail` 不在本视图里了** —— 【震谐轨迹】已迁到目标状态
      //   （`targetState["震谐轨迹"]`），由下面 `aim:` 诊断对象直接从 targetState 取（单一真身，不留双账本）。
      //   本视图只剩「角色侧」的四个量：peak / extra / starUntil / sync·reso。
      const _aimView = function () {
        const _st = _mechOf("aim");
        if (!_st) return null;
        return { peak: _st.res.peak, extra: _st.res.extra, starUntil: _st.res.starUntil,
          sync: _st.res.sync, reso: _st.res.reso };   // ★ v402：同步率/共鸣率也由声明保管
      };
      // 达妮娅·未竟的谎言：聚爆模态 → 聚爆效应加深60%/30s；集谐模态 → 下一位登场 15%/16s（附加集谐偏移后 40%）
      //   ★ v416 迁移批 4-2：不再按角色名 find —— 槽位来自 `DATA_BRIDGES.slots.daBridge`。
      const _daSlot = _bridgeSlot("daBridge");
      const dyKey = _daSlot ? _daSlot.key : null;
      const dyMode = dyKey ? modeOfChr(dyKey) : null;
      // 达妮娅 6 链（集谐）：「队伍中的角色对拥有【集谐·偏移】的【失谐】目标造成谐度破坏伤害时，
      //   将额外附加 1 层【集谐·干涉】，该效果对同一目标 3 秒内只能触发 1 次。」
      //   ★ v596（J-87）：改为**真的往目标状态加 1 层并夹上限**（旧写法是 v402 的「伤害标量常驻 +1」，
      //     不判「有没有谐度破坏 / 是不是失谐 / 3 秒窗口」，而且会越过上限）。
      //     落地位置在处决段（`_hs.jxInterfere` 之后，与清宵凝识同一处），见下面「达妮娅 C6」那一段。
      //     这里只把两个判据缓存成布尔（避免在事件循环里重复读配置）。
      const _dyC6 = !!dyKey && (((ECHO_CONFIG[dyKey] || {}).chain) || 0) >= 6 && dyMode === "集谐";
      // 达妮娅延1·集谐的 `dyNext` Map 已在 v410 迁移批 3b 删除（同上：每位受益者一条 `da_yy_jx_<角色>` buff，
      // 升级 = 同 id 重写）；诊断视图 `dy.targets` 改成读 buff 账本里的 `da_yy_jx_` 条目（`_dyTargets()`）。
      // 安可 C1（普攻命中 → 热熔 +3%/层，≤4 层 / 6 秒）
      //   ★ v400 迁移批 2-3：`anState` 旧状态对象已物理删除 —— 层数/窗口/那条 buff 全部由
      //   `DATA_STATES.安可` 驱动（pre 规则：过期清零 → 普攻叠层 → 写/撤 buff）。
      //   逐位等价证据：指纹轴 安可 3 链 × 14 行 0 差异（见 71 号 §1）。
      // 莫特斐 / 秋水：C1·C5 加强音 与 C3 穿雾子弹已全部搬到 data\机制-状态.js（v391 B12b：
      //   DATA_STATES.莫特斐 / DATA_STATES.秋水，walk `Mech.post` 的 append 原语），
      //   这里的 mtState / qsState 两个状态对象与它们的窗口赋值一并删除（原来只服务这两条机制）。
      // ★ v385 B8补丁批 Q1：相里要 延奏【链式】的**跨角色追击**（原文与数值全部声明在数据里）
      //   原文（_appfeng-cache\1305.json 延奏技能·链式 / 官方 wiki 逐字一致）：
      //   「下一位登场角色【普攻】命中目标时，相里要将攻击目标，造成相里要 237.63% 攻击的导电伤害，
      //     持续 8 秒，每 2 秒可触发 1 次，最多可触发 3 次。」
      //   → 延奏技能自己**没有伤害**（数据 mult 0）；伤害由「下一位登场角色的普攻命中」逐次触发。
      //   触发者是 nextChrMap 记的「下一位登场角色」（原文限定），伤害算在**相里要**头上
      //   （他的白值/增伤/暴击，`Engine.Damage.hit(相里要, "延1", …)`），c5 的 +222% 按 onlySkills:["延1"] 自动吃到。
      //   ★ v416 迁移批 4-2（D4 去名）：**不再按角色名 find** ——
      //     ① 「谁拥有这条追击桥」= `DATA_BRIDGES.slots.chase.owner`（数据），**它是权威**：
      //        声明了槽位就只认那一格（owner 不在队 = 本队没有追击），没声明槽位才退回「技能级 chase 谁有算谁」；
      //     ② 「追多久 / 几秒一次 / 几次 / 倍率 / 触发动作 / 账本 tag」= 技能级 `chase`（data\角色-技能.js）；
      //     引擎只保留跨角色时序那部分（开窗 / 记「下一位登场角色」/ 逐次命中结算）。
      const _chaseDecl = (_BRIDGES.slots || {}).chase;
      const xlyLo = (function () {
        const _want = _bridgeSlot("chase");
        const _order = _want ? [_want.key] : (_chaseDecl ? [] : [...axisChrs]);
        for (const _c of _order) {
          const _list = SKILLS[_c] || [];
          for (const _s of _list) {
            if (!_s || !_s.chase) continue;
            const _d = _s.chase;
            return {
              key: _c, cn: chrCN(_c), sid: _s.id, def: _d,
              mult: Number(_d.mult) || 0,
              win: (_d.win != null) ? Number(_d.win) : 8,
              icd: (_d.icd != null) ? Number(_d.icd) : 2,
              max: (_d.max != null) ? Number(_d.max) : 3,
              tag: _d.tag || (chrCN(_c) + "延奏·链式追击"),
              until: -1, last: -99, n: 0, next: null
            };
          }
        }
        return null;
      })();
      // ★ v385 B8补丁批 Q6：武器谐振的「层数门 + 在场/不在场」通用口径
      //   数据：`data\武器-数据.js` 的 `reso[n].dyn`（琼枝冰绡）。原文（官方 wiki 武器页 / appfeng 逐字一致）：
      //   「攻击提升12%。施放共鸣技能时，**自身在场时**普攻伤害加成提升12%，可叠加3层，持续6秒。
      //     施放延奏技能时，**若已累计3层效果**，则移除全部层数，使自身**不在场时**普攻伤害加成提升52%，持续27秒。」
      const wpDyn = [];
      for (const _c of axisChrs) {
        const _wp = (typeof wpOf === "function") ? wpOf(_c) : null;
        if (!_wp || !_wp.reso) continue;
        const _rs = _wp.reso[(ECHO_CONFIG[_c] || {}).weapon || 1] || _wp.reso[1] || {};
        if (_rs.dyn) wpDyn.push({ key: _c, cn: chrCN(_c), d: _rs.dyn, stacks: [], offUntil: -1, offStart: -1, wpName: _wp.n || "" });
      }
      // 秋水3链（穿雾额外 2 颗子弹）已搬到 data\机制-状态.js → DATA_STATES.秋水（v391 B12b）
      //   ★ 顺手按原文补齐【雾气】来源：a4「普攻第4段会向前方扩散出【雾气】，【雾气】持续1.5秒」+
      //     e01/e11「施放【雾气】和1个【雾化分身】」（雾气本身时长原文未给 → 取 skillInfo「雾化幻影
      //     持续时间 8 秒」，可调常量，见数据里的 QS_MIST）
      // 卜灵：五雷荡煞阵 → 雷法·一气初动/两仪交泰/三才合一（6链 25%→50%）
      // 卜灵：五雷荡煞阵 / C5 / 固有【我名地上仙】/ 雷法三段
      //   ★ v414 迁移批 3f：`blKey` / `blState` / `_blBurstLog` **全部物理删除** —— 现由
      //   `data\机制-状态.js` 的 `DATA_STATES.卜灵` 7 条规则承担（`tick` 原语 + `target.log` 账本 + `buff[].off`）。
      //   旧内联 3 段（e11 生成阵 / 阵本体补齐欠账 / 变1 固有）+ 段位递进 + 三才 buff 已在数据侧按同一顺序排好。
      //   等价证据：卜灵指纹 3 链 × 26 行 = 78 行 0 差异 + 次数断言（86 号 §3/§4）。
      // 露帕：追猎 / 荣光（施放共鸣解放·荣光欢酣于火 r01 → 队伍 35 秒）
      //   ★ v409 迁移批 3a：露帕的旧状态对象与整段内联**已物理删除** ——
      //   追猎/荣光的窗口、变奏强化、两条队伍 buff 与「除露帕外的热熔角色人数」
      //   全部由 `DATA_STATES.露帕` 驱动（「队伍构成 − 自己」= 通用原语 `team.countOf('热熔', self)`，
      //   26 号 §4.19 D64）。等价证据：指纹 3 链 × 17 行 = 51 行 0 差异（81 号 §3）。
      // 尤诺【苍白死光的祝颂】+【满月领域】
      //   ★ v400 迁移批 2-3：`ynState` 旧状态对象已物理删除 —— 开窗（变奏/共鸣解放）/
      //   满月领域窗口（e4）/每 0.5 秒涨层/那条 4%/层 全队加深 buff 全部由 `DATA_STATES.尤诺` 驱动
      //   （前两条是 pre 规则，后两条是 anyChr 跨角色规则 —— 旧内联的 tick 块没有角色判断，
      //    队友的事件也会涨层，C53 的守岸人 e01 就是这条路）。
      // 千咲：虚无绞痕 → 直接伤害附加虚湮效应（4链 1s，基础 2s）
      //   ★ v397 迁移批 1：qxState 旧状态对象已物理删除（窗口/ICD 由 DATA_STATES.千咲 的
      //   anyChr 跨角色规则驱动，见 Mech.preAny）。
      // 釉瑚：4 个吉兆（e02-e05）→ 诗中物 e11 的对偶/联珠/合说加成
      //   ★ v414 迁移批 3f：`yhKey` / `yhState` 两个旧对象与整段内联**已物理删除** —— 现由
      //   `data\机制-状态.js` 的 `DATA_STATES.釉瑚` 4 条规则承担（`seq` 序列窗口原语：入栈 / 满 4 判定 /
      //   撤销 / e11 清空；见 26 号 §4.24 D88）。第二个潜在用户 = 守岸人【星域】三段递进（2d 批）。
      // 护盾/套装状态：护盾存在时触发「获得护盾」类套装
      const shieldState = { amount: 0, until: 0, source: "", lastSoh: -99 };
      const sohWindow = new Map();   // chr -> 画地类被动窗口
      const setStack = new Map();   // chr|set -> {stacks,until,last}
      const utilityState = { interruptUntil: 0, pullUntil: 0, noDeathUntil: 0 };
      const energyState = new Map();   // chr -> 协奏能量累计
      // ★ v382：守岸人 共鸣解放·终末回环 —— 【星域】三段递进状态（浅析 → 深潜 → 解限）
      //   原文（`_scripts\_appfeng-cache\1505.json` → `skill[3]` 共鸣解放 终末回环，逐字见 机制交流\52 号 §1）：
      //     ① 浅析星域：「展开浅析星域，持续为处于星域生效范围内的附近队伍中登场角色回复生命值，每3秒可触发1次。」
      //     ② 深潜星域：「浅析星域**持续期间，当附近队伍中的角色使用变奏技能时**，将进入深潜星域。
      //                  …附近队伍中所有角色暴击提升：守岸人自身每0.2%共鸣效率计算为0.01%暴击提升，上限12.5%。」
      //     ③ 解限星域：「深潜星域持续期间，当附近队伍中的角色使用变奏技能时，将进入解限星域。
      //                  …附近队伍中所有角色暴击伤害提升：守岸人自身每0.1%共鸣效率计算为0.01%暴击伤害提升，上限25%。」
      //   → **一次队伍变奏 = 进一段**（原文只写「队伍中的角色」，没要求不同角色、也不消耗任何资源）；
      //     三段是继承关系（深潜继承浅析、解限继承前两段）⇒ 效果逐段累加，不是一步给满。
      //   持续时间：原文 skillInfo「星域持续时间 30 秒」；1 链【不语者假想】「持续时间增加10秒」→ 40 秒。
      //   结束条件：共鸣解放窗口到期；**0 链时守岸人施放变奏技能洞悉（r1）会立刻结束星域**
      //     （skill[4] 故此证明 · 洞悉：「施放时对应星域状态结束」）；1 链【不语者假想】
      //     「施放变奏技能洞悉后不再结束星域」→ chain≥1 时不结束。
      //   ★ v415 迁移批 4-1：上面这三段（建状态 / 推进段位 / 改写静态条目窗口）**已原样泛化**成
      //     与角色无关的「声明式场地」原语 —— 状态对象由 `Mech.initFields()` 按 `data\机制-状态.js`
      //     的 `window.DATA_FIELDS` 建，推进走 `Mech.fieldStep()`（仍在 `TL.triggerBuffs` **之前**）、
      //     段位门/窗口改写走 `Mech.fieldGate()`（在 `triggerBuffs` **之后**）。
      //     守岸人的参数（owner / r01 / r1 / 30 秒 / 1 链 +10 秒 / 四条静态条目的段位门槛）全部在数据里；
      //     引擎只剩解释器，一处角色名都没有。逐位等价：指纹轴 65 行 0 差异（见 87 号 §3）。

      // 护盾事件 → 荣斗/冥途套装（技能护盾与受击护盾共用）
      function applyShieldSets(t) {
        for (const _c of axisChrs) {
          const _set = (ECHO_CONFIG[_c] || {}).set;
          if (_set !== "rdzfzg" && _set !== "mtyxzd") continue;
          const _key = _c + "|" + _set;
          let _st = setStack.get(_key);
          if (!_st) { _st = { stacks: 0, until: 0, last: -99, start: 0 }; setStack.set(_key, _st); }
          // 层数窗口过期 → 归零重新叠（v356：之前 stacks 从不清零，护盾套一直按满层算）
          if (t > _st.until + 1e-9) { _st.stacks = 0; _st.until = 0; }
          if (t - _st.last >= 0.5) {
            if (_st.stacks === 0) _st.start = t;
            _st.stacks = Math.min(_set === "rdzfzg" ? 5 : 4, _st.stacks + 1);
            _st.until = t + (_set === "rdzfzg" ? 4 : 5);
            _st.last = t;
          }
          const _who = (CHARS[_c] || {}).name || _c;
          if (_st.stacks > 0 && t <= _st.until) {
            if (_set === "rdzfzg") {
              buffMap.set("set_rd_" + _c, {
                id: "set_rd_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层", zone: "atk",
                value: 0.06 * _st.stacks, start: _st.start, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
              buffMap.set("set_rd_cdm_" + _c, {
                id: "set_rd_cdm_" + _c, name: "荣斗铸锋之冠·护盾" + _st.stacks + "层爆伤", zone: "cdm",
                value: 0.04 * _st.stacks, start: _st.start, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
            } else {
              buffMap.set("set_mt_" + _c, {
                id: "set_mt_" + _c, name: "冥途夜行之灯·护盾" + _st.stacks + "层", zone: "crit",
                value: 0.05 * _st.stacks, start: _st.start, end: _st.until, forChr: [_c], scope: "self", who: _who
              });
              if (_st.stacks >= 4) {
                buffMap.set("set_mt_elem_" + _c, {
                  id: "set_mt_elem_" + _c, name: "冥途夜行之灯·满层热熔+15%", zone: "elem",
                  elemType: "热熔", value: 0.15, start: _st.start, end: _st.until, forChr: [_c], scope: "self", who: _who
                });
              }
            }
          }
        }
      }
      // 莫宁：静质量能 / 相对动能 / 广域观测模式
      //   ★ v397 迁移批 1：mo 旧状态对象已物理删除，整条质能等价链由 DATA_STATES.莫宁 驱动
      //     （block:true 的规则 = 旧代码的「未满挡下」，经 token.blocked 传回本函数）
      //   ★ v416 迁移批 4-2：不再按角色名 find —— 槽位来自 `DATA_BRIDGES.slots.moBridge`；
      //   `_moLive` 的判据仍是「她在队 + 有 DATA_STATES 声明」（`Mech.isLive` 用槽位名，不吃字面量）。
      const _moSlot = _bridgeSlot("moBridge");
      const moKey = _moSlot ? _moSlot.key : null;
      const _moLive = !!moKey && !!(window.Mech && Mech.isLive && Mech.isLive(_moSlot.cn));
      // 只读视图（诊断面板/测试沿用旧 mo 字段名）：读 DATA_STATES.莫宁
      const _moView = function () {
        const _st = _mechOf("mo");
        if (!_st) return null;
        const r = _st.res;
        return { mode: r.wide ? "广域" : "基准", jing: r.jing, xiang: r.xiang, z11: r.z11, z21: r.z21, blocked: r.blocked, wideUntil: r.wideUntil };
      };
      let prevChr = null;
      // ★ v583（112 号 J-113）：上一行动行的角色 = 「谁还在场上」。自动派生命中（协同/后台）读它判在场/离场，
      //   与 `prevChr`（同奏切人用，含自动行）分开：那一位要的是「上一次换人」，这一位要的是「上一次有人行动」。
      let _onfieldNow = null;
      // ★ v585（112 号 J-112）：协同命中的暴击率账本（`{t, p}`，按**事件顺序**追加）—— `probWin` 的原料。
      //   ★ J-121（parallel/m）：**段级协同追加段**也在这里入账（append 逐段、本段命中之后），
      //     与主命中那一笔同一个口径（`CRIT_MODE="crit"` ⇒ p≡1）。
      const _coopHist = [];
      // ★ v489（112 号 J-2）：本事件「收盾者」清单（`null` = 本事件没有护盾事件）——
      //   两处护盾写入点（自身 `shieldOnHit` / 技能盾 `DATA_SHIELD_GRANT`）各标一次，派发在
      //   `auto_shield_*` 条目写完之后（唯一调用点，见下方 `Mech.onShield`）。
      let _shEvRecv = null;
      // ★ v422 批 5-1（26 号 §4.31 D117）：**进战时刻表**（「进入战斗状态时」类机制的驱动）
      //   · 缺省 = `[0]`（单轴 = 一场连续战斗，开战只有一次）→ 既有轴/卡/基线一位数字不动；
      //   · `seed.combatAt` 可以追加（测试 / 探针），**轴行「进战」（v424 · A1）**也追加（界面入口）；
      //   · `rule.icd` 才看得见冷却。
      const _combatAt = [0]
        .concat(_enterRows.map(function (e) { return Number(e.t) || 0; }))
        .concat(Array.isArray(seed && seed.combatAt) ? seed.combatAt : [])
        .map(Number).filter(function (x) { return x === x && x >= 0; })
        .sort(function (a, b) { return a - b; });
      let _combatIdx = 0;
      let enterCount = 0;      // 实际触发了多少次「进战作用点」（诊断用，不影响任何数字）
      // 三态·强制生效 用：按 id 找 buff 定义（静态 BUFFS / 武器生成 / 当前动态 / 上一次结算的动态 buff）
      function _forceBuffDef(id) {
        for (let _i = 0; _i < _allBuffs.length; _i++) if (_allBuffs[_i].id === id) return _allBuffs[_i];
        if (buffMap.has(id)) return buffMap.get(id);
        const _prevB = (typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.buffs) || [];
        for (let _i = 0; _i < _prevB.length; _i++) if (_prevB[_i].id === id) return _prevB[_i];
        // 动态套装 buff 兜底（还没触发过也能「强制生效」）
        let _m = String(id).match(/^set_yin_atk_(.+)$/);
        if (_m) return { id: id, name: "隐世回光·治疗→全队攻击+15%(30s)", zone: "atk", value: 0.15, dur: 30, team: true, who: (CHARS[_m[1]] || {}).name || _m[1] };
        _m = String(id).match(/^set_xg_atk_(.+)$/);
        if (_m) {
          const _hb = (ECHO_CONFIG[_m[1]] || {}).harmBoost;
          return { id: id, name: "星构寻辉·治疗→全队攻击(4s)", zone: "atk", value: Math.min(0.25, 0.002 * ((_hb === undefined) ? 10 : _hb)), dur: 4, team: true, who: (CHARS[_m[1]] || {}).name || _m[1] };
        }
        return null;
      }
      // ============================================================
      //  ★ lane-ev1（EV-1）：**轴级非伤害事件的派发时机**（唯一调用点的两处 = 主循环开头 + 循环末尾补派）
      // ------------------------------------------------------------
      //  口径（派单原文两条都要成立）：「同刻按轴序派发」＋「事件发生在该时刻技能命中之前」——
      //    ① 事件按 t 升序排好（同刻保持**轴序**：`_evRows` 的排序键 = 时刻，其次 = 轴下标）；
      //    ② 在主循环**每行开头**先把「时刻 ≤ 本行时刻」的事件全部派发掉 ⇒ 本行的命中看到的是事件之后的状态；
      //       ⇒ 同一时刻的**所有**事件都早于该时刻的**任何**命中（不是只早于「排在它后面那几条」）。
      //    ③ 时间是事件自己推的：`stateTick` 推到事件时刻、层数衰减 (`stackStep`) 先到位、再派规则
      //       ⇒ 规则里的 `res.*` 读到的是「t 这一拍该有的层数」，不会读到刚过期还没被清掉的层。
      //  排序用 `(t, 轴下标)` 双键：不依赖 `Array.prototype.sort` 的稳定性，同刻顺序 = 轴序，写死。
      // ============================================================
      const _evRows = _eventRows.map(function (r, i) { return { r: r, i: i }; })
        .sort(function (a, b) { return ((Number(a.r.t) || 0) - (Number(b.r.t) || 0)) || (a.i - b.i); })
        .map(function (o) { return o.r; });
      let _evIdx = 0;
      // 派发一条事件行：推进时间 → 层数衰减 → 派规则。`_evLast` 里留一份只读取证（不进任何数字）。
      const _evLast = (window.__EV_LOG = window.__EV_LOG || []);
      function _fireEvent(_erow) {
        const _et = Number(_erow && _erow.t) || 0;
        const _edt = Math.max(0, _et - prevT);
        if (_edt > 0) stateTick(targetState, _edt, _et, teamHasQX);
        prevT = Math.max(prevT, _et);
        modeTLCursor(_et);                     // 模态按**事件时刻**读（`modeOfChr` / `_modeOf` / `onlyMode`）
        if (_mech.size && window.Mech && Mech.stackStep) Mech.stackStep(_mech, _et, buffMap);
        // ★ parallel/hp（C677）：**角色当前 HP 的唯一写点** —— 在派发规则之前：
        //   同一条事件里的规则读到的就是「受击后 / 复活后」的值（`damaged` 带 hpAfter / `revive` 回满）。
        //   放在这里而不是 `Mech.eventStep` 里面：队伍里一条声明都没有时 `eventStep` 根本不会被调用，
        //   而 HP 是**角色**的状态、不依附声明块（`noTeam` 分支也要写；写账函数仍是同一个 `_hpEventWrite`）。
        //   取证账写 `window.__HP_LOG`（限 200 条）——**不进** `__EV_LOG`：事件账是 evcov/cons 批的逐字判据，
        //   多一个键就是「事件账变了」。
        //   ⚠ 事件行仍零伤：这里只改一个旁路状态，不产生命中、不进伤害账本。
        if (window.Mech && Mech.hpEvent) {
          const _hpLog = Mech.hpEvent(_erow, _et);
          if (_hpLog) {
            const _hl = (window.__HP_LOG = window.__HP_LOG || []);
            _hl.push(_hpLog);
            if (_hl.length > 200) _hl.shift();
          }
        }
        // ★ parallel/switchtarget（C681）：**第六类轴级事件 `switchTarget`** —— 切当前目标（唯一实现点）。
        //   顺序（三步，一行都不能换）：① 先切 `Mon` 的当前目标（`target` 归一后落到队列里的某一只）；
        //   ② 再清「上一只怪」的目标状态（`targetState` 整表 + 偏谐槽，与 D3 死亡转火**同一口径**）；
        //   ③ 最后把**目标作用域资源镜像**重建到新目标（`res.<id>` 立即读到 B 的袋，见 `Mech.syncTargetScoped`）。
        //   为什么在派发规则**之前**：同一条事件里的 `on:"switchTarget"` 规则要能对新目标写状态
        //   （「转火后给新目标附加…」），而不是先写旧目标再被清掉；同理 `_evExtra.evTarget` = **切换后**的目标。
        //   零伤：事件行本来就不进 `_axisPlay`，这里只动目标状态 ⇒ 不产生命中、不进伤害账本、不吃资源。
        //   fail-closed：`Mon.switchTo` 返回 `null`（队列空 = 单怪默认态）或 `changed:false`（未知目标 / 已是
        //   当前目标 / 目标已死）⇒ **一个字都不清**，只把 `switchMiss` 记进旁路账（`mon.events`）。
        //   `nextChrMap` / `forNext` 不受影响：事件行在 `_axisPlay` 就被摘掉，`fullAxis` 里没有它
        //   ⇒ 「下一位登场角色」仍然只认真正的技能行（C681 第 ④ 组用「事件行 chr 写成别的队员」的对照臂钉住）。
        let _tsw = null;
        if (String((_erow && _erow.event) || "") === "switchTarget" && window.Mon && Mon.switchTo) {
          _tsw = Mon.switchTo((_erow && _erow.target), _et);
          if (_tsw && _tsw.changed) {
            let _cn2 = 0;
            for (const _k2 in targetState) {
              if (Object.prototype.hasOwnProperty.call(targetState, _k2)) { delete targetState[_k2]; _cn2++; }
            }
            const _hgBak2 = hg.v;
            hg.v = 0;
            if (window.Mech && Mech.syncTargetScoped) Mech.syncTargetScoped(_mech);
            if (Mon.noteClear) Mon.noteClear(_et, { stacks: _cn2, hgFrom: _hgBak2, via: "event" });
          }
        }
        if (_mech.size && window.Mech && Mech.eventStep) {
          // ★ parallel/suisui（C679）：本事件里 `heal` 产生的治疗事件（`_steps` 写进 `healLog`，
          //   这里立刻派发 —— 窗口起点 = 首跳时刻，不等到下一次命中）。
          const _healQ = [];
          const _evLog = Mech.eventStep(_mech, _erow, _et, targetState,
            { duet: duet, buffMap: buffMap, offIds: (_erow && _erow._offBuffIds) || null,
              targetSwitch: _tsw,
              healLog: _healQ,
              addEnergy: function (c, v) { energyState.set(c, (energyState.get(c) || 0) + v); } });
          for (const _hr of _healQ) _healFired(_hr);
          // ★ parallel/evwrite（C675）：事件不造命中，但可写真实共享偏谐槽；夹限与 afterEffects 同源。
          if (_evLog) {
            for (const _hv of (_evLog.harm || [])) hg.v = Math.max(0, Math.min(HARM_GAUGE.max, Number(_hv)));
            for (const _ha of (_evLog.harmAdd || [])) hg.v = Math.max(0, Math.min(HARM_GAUGE.max, hg.v + Number(_ha)));
            if (hg.v > hg.peak) hg.peak = hg.v;
          }
        } else if (!_mech.size) {
          // 队伍里一条声明都没有（全进战行/空轴）⇒ 没有可派的规则，只留痕（诊断面板读得到「这次事件没人接」）
          _evLast.push({ kind: String(_erow && _erow.event || ""), t: _et, chr: String(_erow && _erow.chr || ""), rules: 0, noTeam: true });
          if (_evLast.length > 200) _evLast.shift();
        }
      }
      for (const ev of fullAxis) {
        // ★ parallel/ssrest（C690）：本事件「造成了哪些异常效应伤害 / 消耗了哪些效应层数」两本账清零。
        //   位置 = **事件循环体第一行**（不是 `attachClear` 那里 —— 那一段在 `TL.dotStep` 之后，
        //   放在那儿会把本事件 DOT 刚记下的账清掉，实测 `effEvent()` 恒空 ⇒ 上限窗永远不刷新）。
        //   清零点必须早于本事件的**任何**效应动作：`stateTick` / `TL.dotStep` / `Mech.settle` /
        //   `TL.applyEffects` / `Mech.afterEffects` 都会写这两本账。
        if (_mech.size && window.Mech && Mech.effEventClear) Mech.effEventClear();
        // ★ parallel/heart（C688）：【敕令】的两件运行时动作 ——
        //   ① 45 秒到期（每个事件都结一次：清层 + 作废已排程）；
        //   ② 到点消费 tick：**先验票**，票废就整行丢掉（`continue` ⇒ 不产生命中/账本行 ⇒ 无 0 伤幽灵行）。
        if (_consumeSpecs.length) _consumeExpire(Number(ev.t) || 0);
        if (ev.consumeTick && !_consumeTick(ev, Number(ev.t) || 0)) continue;
        // ★ lane-ev1：本刻的轴级非伤害事件 —— **先派发**（同刻按轴序；早于本刻任何命中）
        // ★ J-131（parallel/j131）：**进战作用点与事件按「时刻」排队** —— 本行要派发的进战点
        //   （`_nextEnterT`）若**早于**某条待派事件，那条事件必须等进战点先跑：
        //   否则「先倒地 → 复活 → 才开打」时 `Mech.enter` 会在复活之后才执行 ⇒ 清宵的
        //   `on:"enter"`（开战 1 层【凝识】）看到 `res.downed = 0`，白多给 1 层。
        //   · 同刻（事件 t == 进战 t）仍按 lane-ev1/C682 的口径「事件先、进战点后」；
        //   · 本行没有待派进战点（`_combatAt` 用完 / 进战点晚于本行）⇒ `_nextEnterT = Infinity`
        //     ⇒ 一次都不 break，与改前逐位相同（旧轴 = 无事件轴结构性 0 漂移的来源）。
        const _nextEnterT = (_combatIdx < _combatAt.length && _combatAt[_combatIdx] <= (ev.t || 0) + 1e-9)
          ? _combatAt[_combatIdx] : Infinity;
        while (_evIdx < _evRows.length) {
          const _evT0 = Number(_evRows[_evIdx].t) || 0;
          if (_evT0 > (ev.t || 0) + 1e-9) break;   // 不属于本行（留给后面的行）
          if (_evT0 > _nextEnterT) break;          // 晚于本行进战点 ⇒ 留给进战点之后那一段（J-131）
          _fireEvent(_evRows[_evIdx++]);
        }
        // 本行的模态游标：= 本行时刻（事件已派发完 ⇒ 读到的是事件之后的状态）
        modeTLCursor(ev.t || 0);
        // v356 逐条 buff 三态：本行强制生效 / 强制不触发（缺省自动）
        const _bs3 = (ev.buffStates && typeof ev.buffStates === "object") ? ev.buffStates : {};
        // ★ v583（112 号 J-113）：本拍的「在场者」—— 手写轴行的施放者就是在场者；自动派生命中
        //   （墨鹤 / 水母 / 追伤契约 / 蚀域等）不是有人在行动，**在场者 = 上一行动行的角色**。
        //   只有 `presence:"wearer"` 的条目读这个值（目前 = 琼枝冰绡 `reso.dyn` 的两半），
        //   其余全部条目照旧读 `sd.backstage`（v385 Q6），数字一位不变。更新放在**本行命中之前**：
        //   非自动行当场就是「刚刚登场的那位」，自动行沿用上一行留下的人。
        _hitOpts.onfieldChr = (ev.auto || ev.consumeTick || ev.seqTick) ? _onfieldNow : ev.chr;
        // ★ v596（J-126）：同一份在场者同步给 TL（效应伤害的加成/加深收集点要用；见 `TL._onfieldChr` 注释）。
        //   undefined = 没有该值 / null = 本拍明确无人（延奏离场之后）—— 三态语义原样保留。
        if (TL.setOnfield) TL.setOnfield(_hitOpts.onfieldChr);
        //   ★ 延奏技能的**那一行本人**也按「在场」算（她在施放），但**这一行之后她就不在场了** ——
        //     所以把「离场」记成 `null`（不是记成她），否则「延奏之后、下一位登场之前」那几拍
        //     协同（墨鹤）会被误判成「她在场」，两半武器 dyn 全落空（原文：延奏后「自身不在场时…」）。
        if (!ev.auto && !ev.consumeTick && !ev.seqTick) _onfieldNow = isOutroSkill(skillDef(ev.chr, ev.skill)) ? null : ev.chr;
        // ★ parallel/u（C656）：切人即移除的电髓/加深窗。必须在本次命中与附加之前执行，
        //   否则下一位角色会先消耗旧电髓，或返回原持有人时旧加深窗复活。
        if (window.TL && TL.offOnLeaveStep) TL.offOnLeaveStep(buffMap, _onfieldNow);
        // ★ v585（112 号 J-112）：概率窗的原料 —— 本拍的**时刻**与「此前各次协同命中的暴击率」。
        //   顺序 = 事件顺序（Wu 2026-12-04 拍板）：本事件自己的协同命中在**算完本拍之后**才入账
        //   ⇒ 「触发的本击不吃自己新开的窗」自然成立；旧窗（更早的协同命中）照原值参与 P。
        _hitOpts.hitT = Number(ev.t) || 0;
        _hitOpts.coopHist = _coopHist;
        const _onIds3 = [], _offIds3 = [];
        for (const _bid3 in _bs3) {
          if (_bs3[_bid3] === "on") _onIds3.push(_bid3);
          else if (_bs3[_bid3] === "off") _offIds3.push(_bid3);
        }
        ev._offBuffIds = _offIds3;
        // 人工前置：轴行填「前置」或勾「满足」时，释放前把对应资源顶满（用于原文未给获取量的机制）
        const _pre = Math.max(0, Number(ev.pre) || 0);
        const _flag = !!ev.flag;
        if (_pre > 0 || _flag) {
          // 达妮娅的「前置/满足」入口（共形 / 黯核 / 虚质粒子）★ v407：已搬进 DATA_STATES.达妮娅
          //   （`on:"manual"` 规则 → 写 `vporHit`；共形/黯核的顶满走轴行「资源」列 + ⑨⑩ 条规则）。
          // ★ v402 迁移批 2-5：爱弥斯【同步率】/【共鸣率】的「前置」手填已搬进声明
          //   （DATA_STATES.爱弥斯 的两条 on:"manual" 规则），这里不再有内联。
          // 声明式「前置/满足」（B0 · v362）：有 DATA_STATES 声明的角色由 Mech 的 on:"manual" 规则顶资源
          //   ★ v397 迁移批 1：清宵心剑意 / 锁暝妄执 / 陆·赫斯日髓 / 莫宁静质量能·相对动能 这几条旧内联
          //   的「前置」入口已随状态对象一起删除（声明侧对应规则在位）。
          if (_mech.size && window.Mech) Mech.manual(_mech, ev, (ev.t || 0), _pre, _flag);
          // ★ v408 迁移批 2b-2：心 z04（步红尘）的「前置/满足 → 应世心顶满」已搬进声明侧
          //   （`DATA_STATES.心` 的 `on:"manual"` 规则：`set:{ying:"pre > 0 ? pre : 100"}`），引擎不再写。
          if (duet && _flag) {
            duet.stacks = Math.max(1, duet.stacks);
            duet.until = (ev.t || 0) + DUET.stackDur;
          }
        }
        // ★ v422 批 5-1（26 号 §4.31 D117）：**进战时刻**（`seed.combatAt`，缺省只有 0 = 开战）。
        //   位置：手动前置之后、时间推进之前 —— 「进战」是开打那一刻的事，先于本事件的任何命中规则；
        //   而 `res.*.init`（开场初值）早就在 `initTeam` 做完了，两者不冲突（同一份数据、两个时机）。
        if (_combatIdx < _combatAt.length && _combatAt[_combatIdx] <= (ev.t || 0) + 1e-9) {
          const _enterT = _combatAt[_combatIdx];
          while (_combatIdx < _combatAt.length && _combatAt[_combatIdx] <= (ev.t || 0) + 1e-9) _combatIdx++;
          if (_mech.size && window.Mech && Mech.enter) {
            Mech.enter(_mech, _enterT, targetState, { duet: duet, buffMap: buffMap, offIds: ev._offBuffIds });   // v501（J-70）
            enterCount++;
          }
        }
        // ★ J-131（parallel/j131）：补派「时刻**晚于**本行进战点、但仍早于本行」的事件 ——
        //   进战点已经按它自己的时刻跑过，这一段才轮到那些事件。没有这种事件的行（绝大多数）
        //   一次都不进循环 ⇒ 与改前逐位相同。
        //   `modeTLCursor` 要拨回本行时刻：`_fireEvent` 会把模态游标设到事件自己的时刻，
        //   而本行自己的命中/触发的模态口径必须仍是「本行时刻」（与上面那行同一个理由）。
        if (_evIdx < _evRows.length && (Number(_evRows[_evIdx].t) || 0) <= (ev.t || 0) + 1e-9) {
          while (_evIdx < _evRows.length && (Number(_evRows[_evIdx].t) || 0) <= (ev.t || 0) + 1e-9) {
            _fireEvent(_evRows[_evIdx++]);
          }
          modeTLCursor(ev.t || 0);
        }
        // 时间推进：衰减 / 超时清零（DOT 结算在 nowActive 之后）
        const _dt = Math.max(0, (ev.t || 0) - prevT);
        stateTick(targetState, _dt, ev.t || 0, teamHasQX);
        prevT = ev.t || 0;
        // 触发 buff：该技能触发的 buff 从当前时刻起生效 dur 秒；同 id 重复触发则刷新窗口
        // ★ v376 Q2：`untilLeave:true` 的窗口先做「闭合」判断（必须在 triggerBuffs 之前 —— 否则夏空一登场就重开
        //   会被这一步立刻删掉）。口径（用户 2026-11-16）：「只要夏空切到其他角色、没切回夏空，就可以视为一直在这个状态」
        //   → 别的角色登场 = 她离场（窗口继续）；她**自己再次登场**的那一刻窗口闭合。
        //   轴行的 `chr` 就是登场信息（与 nextChrMap 同一套口径，不另造事件模型）。
        if (buffMap.size) {
          for (const [_bidL, _bL] of [...buffMap]) {
            if (!_bL.untilLeave) continue;
            // ★ v485（112 号 J-34）：**通配条目的归属者**取 `instOf`（= 开这条窗的施放者）。
            //   为什么：`untilLeave` 的闭合点一直是「**条目归属者**再次登场」，而 `chr:"*"` 的条目
            //   `chr` 是字面量 `"*"` ⇒ `chrCN("*") === ev.chr` 恒 false ⇒ 这条判据**永远不会闭合**
            //   （= 写进去没人读的死字段，D298 同族）。带上 `{chr}` id 模板的条目在实例化那一刻
            //   已经把施放者记进 `instOf`（v472/v474），这里直接用它。
            //   ⚠ 纯增量：既有 4 条 `untilLeave` 全是**绑角色名**的条目（漂泊者-导电/夏空/漂泊者-湮灭/坎特蕾拉），
            //     `_bL.chr !== "*"` ⇒ 走的还是原来那一行，数字一位不动。
            const _ownL = chrCN((_bL.chr === "*" && _bL.instOf) ? _bL.instOf : _bL.chr);
            if (!_bL._left) {
              if (chrCN(ev.chr) !== _ownL) _bL._left = true;
            } else if (chrCN(ev.chr) === _ownL) {
              buffMap.delete(_bidL);
            }
          }
        }
        // ★ v382【星域】三段递进 / ★ v415 声明式场地：**段位推进必须在 `TL.triggerBuffs` 之前**。
        //   为什么：《星域》的段位一推进，本轮就可能有静态条目要「当刻生效」——
        //   旧实现（v382）把推进放在这里、把窗口/段位门写在 triggerBuffs 之后，
        //   于是「推进段位的那一手变奏自己就吃到新段位的双暴」。80 号 §3.2 已量化：
        //   任何晚一拍的方案（推进放到 `Mech.pre`/`preAny`）都会让今折守 −1,661.793、5 张卡漂移。
        //   ⇒ 场地推进**只能**在这个位置，这是原语的硬约束（26 号 §4.25 D91），不是实现细节。
        //   语义全在数据里（`window.DATA_FIELDS` 的 open / advance / close / expire）：
        //     ① 窗口到期 → 段位归 0；② 归属角色施放 open.when → 回到 open.stage 并重新计时；
        //     ③ 任一队员施放 advance.when（谁施放都算）→ 段位 +advance.add；④ close 条件成立 → 段位归 0。
        if (_fields.length) Mech.fieldStep(_fields, ev);
        // ★ parallel/suisiui（C697）：到点的【翾舞】行先验票 —— 票废（再次延奏 / 【仙游碧落】到期 /
        //   山河水境不在 / 次数上限已到）就整行丢掉：不进命中、不进账本、不进曲线 ⇒
        //   「不生成 0 伤幽灵行」是结构性的。位置 = `fieldStep` **之后**：场地在 t 的真实状态才是判据
        //   （与 `_consumeTick` 放在事件循环最前不同 —— 那条不读场地）。
        if (ev.seqTick && !_seqTick(ev, Number(ev.t) || 0)) continue;
        if (!ev.skipBuffs) TL.triggerBuffs(ev, _allBuffs, buffMap, { axisChrs: axisChrs, targetState: targetState, appliedEffects: appliedEffects, nextChr: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); }, cfg: function (c) { return ECHO_CONFIG[c] || {}; },
          // ★ v480（112 号 J-36）：静态条目 `resGate` 的**状态读值口** —— 全库唯一接线点。
          //   实参 = `Mech.stackLive(_mech, 角色, 资源名, t)`：只读、衰减已计入、不写簿记（`_liveN` 唯一出处）；
          //   角色没声明过这条资源 ⇒ 返回 null ⇒ `Engine.Buff.resGateFail` 判 off 并记 `__RESGATE_MISS`。
          resOf: function (c, rid, t) { return (window.Mech && Mech.stackLive) ? Mech.stackLive(_mech, c, rid, t) : null; } });   // P3b
        // ★ v415 声明式场地的第二半：**段位门 + 窗口改写**（必须在 triggerBuffs 之后 —— 这一轮
        //   triggerBuffs 才把静态条目写进 buffMap）。字段 `DATA_FIELDS[].gate = { <条目id>: 需要第几段 }`：
        //   · 窗口改写：场地开着时，这些条目的 start/end = 场地窗口
        //     （守岸人 1 链星域 40 秒、条目自身 dur=30 → 不改写就丢掉最后 10 秒，每次 −493.392，见 80 号 §3.3）；
        //   · 段位门：场地段位 < 条目要求的段位 → `gated`（挂着但这个时刻不生效，账本里仍可见）。
        if (_fields.length) Mech.fieldGate(_fields, buffMap);
        // ★ v432 未建模批 3（层数族）：**自己身上的层数**的衰减 + 每层 buff 重写。
        //   位置是契约：必须在下一行的 `nowActive` 快照**之前**（上一击叠到的层从这一击起生效，
        //   与旧的静态「满层」条目同一刻）；也不能早到 `TL.triggerBuffs` 之前（那时静态条目还没进表，
        //   同名 id 会被覆盖掉）。见 26 号 §4.35 D149。
        if (_mech.size && window.Mech && Mech.stackStep) Mech.stackStep(_mech, ev.t || 0, buffMap);
        // 三态·强制生效：不等触发条件，本行直接把该 buff 注入生效列表（dur>=999 视为常驻）
        if (_onIds3.length) {
          for (const _fid of _onIds3) {
            const _fd = _forceBuffDef(_fid);
            if (!_fd) continue;
            const _fdur = Number(_fd.dur);
            const _fend = (!isFinite(_fdur) || _fdur >= 999) ? 1e4 : ((ev.t || 0) + _fdur);
            buffMap.set(_fid, Object.assign({}, _fd, { start: (ev.t || 0), end: _fend, forced: true }));
          }
        }
        // 爱弥斯·延1【不可见的守候】/ 达妮娅·延1【未竟的谎言】的「按受益者各一条 buff」
        //   ★ v410 迁移批 3b：这两段旧内联（`aimDeep` / `dyNext` 两个 Map + 每事件刷新/清理）已物理删除，
        //     改由 `DATA_STATES.爱弥斯` / `DATA_STATES.达妮娅` 的规则驱动 —— 靠本批新增的
        //     **`buff[].id` 模板**（`aim_mode_{forChr}` / `da_yy_jx_{forChr}`）给每个受益者建一条独立 id 的实例，
        //     「升级」（10%→20% / 15%→40%）写成**同 id 重写**，所以不再需要「每成员一份状态」的容器。
        //     逐位等价：探针 5 组 0 差异（含 buff 账本的 id / 窗口 / 归属 / 名称），见 82 号报告 §3。
        // 常驻 buff（dur>=999）补全：若整个轴内从未有该角色技能，则从轴起点算起
        // ★ v366：武器「双条件窗口」（数据驱动，栖霞饮露【染雪色】+【生漪】）——
        //   原文：「每次附加霜渐效应获得【染雪色】(6s)；每次造成治疗获得【生漪】(6s)。
        //          自身同时持有【染雪色】和【生漪】时，附近队伍中所有角色攻击提升 20%~40%。」
        //   两个标记各自 6 秒，所以只要「最后一次附加霜渐」与「最后一次造成治疗」都还在 win 秒内就成立。
        if (_wpPairList.length) {
          for (const _pp of _wpPairList) {
            const _tP = ev.t || 0;
            const _stP = _wpPairState[_pp.id] || (_wpPairState[_pp.id] = { a: -1e9, b: -1e9 });
            if (chrCN(ev.chr) === _pp.cn) {
              const _sdP = skillDef(ev.chr, ev.skill);
              if (_sdP && skillEffectNames(_sdP, ev.chr).indexOf(_pp.a) >= 0) _stP.a = _tP;
              if (_sdP && healLiveOf(_sdP, ev.chr)) _stP.b = _tP;
            }
            if (_tP <= _stP.a + _pp.win && _tP <= _stP.b + _pp.win) {
              buffMap.set(_pp.id, {
                id: _pp.id, name: _pp.name, zone: _pp.zone, value: _pp.value, team: true,
                scope: "team", who: _pp.who, start: Math.max(_stP.a, _stP.b), end: Math.min(_stP.a, _stP.b) + _pp.win
              });
            } else if (buffMap.has(_pp.id)) {
              buffMap.delete(_pp.id);
            }
          }
        }
        const nowActive = [...buffMap.values()].filter(b => ev.t >= b.start && ev.t <= b.end
          && !(b.target && String(b.target) !== currentTargetKey())
          && !(ev._offBuffIds && ev._offBuffIds.indexOf(b.id) >= 0) && !b.gated
          // ★ parallel/fieldpos（C695）：**逐击挂起**（`buff[].suspendIf`，如「登场角色不处于山河水境内时
          //   ⇒ 该爆伤暂时失效」）。窗口与账本一字不动，只把这一击从生效表里拿掉 ⇒ 回到场内自然恢复。
          && !(b.suspendIf && Mech.buffSuspend && Mech.buffSuspend(b, ev.t, _mech)));
        // ★ v527（J-94-b）：`buff[].thisHit:true` 的**唯一补表口** —— 把「本事件要求作用于本击」的 buff
        //   补进 `nowActive`（判据：窗口覆盖本击 + 还没进表）。v410 起它只在 pre/beforeHit 之后跑一次；
        //   v527 让 `phase:"afterEffects"` 档也能写 `thisHit`（套装 p5 的「附加当刻开窗、本击就吃」），
        //   于是同一个函数在那一档之后再调用一次（调用点在下文 `Mech.afterEffects` 之后）。
        //   抽出来的理由：两份逐字相同的循环会各自漂移（D204 同族教训），这里保持单一出处。
        const _pushThisHitNow = function () {
          for (const _thId of _mechThisHit) {
            const _thB = buffMap.get(_thId);
            if (!_thB) continue;
            if (_thB.target && String(_thB.target) !== currentTargetKey()) continue;
            if (_thB.start > (ev.t || 0) || _thB.end < (ev.t || 0)) continue;
            // ★ parallel/fieldpos（C695）：挂起判据与 `nowActive` 的过滤**同一份**（`thisHit` 不许绕过
            //   「暂时失效」—— 否则标了 `thisHit` 的条目会在挂起窗里照样生效，两条路就成了两把尺子）。
            if (_thB.suspendIf && Mech.buffSuspend && Mech.buffSuspend(_thB, ev.t, _mech)) continue;
            if (nowActive.some(function (b) { return b.id === _thId; })) continue;
            nowActive.push(_thB);
          }
        };
        // 莫宁·共鸣解放·临界协议（r11）：「莫宁自身共鸣效率大于 100% 时，每超过 1% 的共鸣效率使该技能
        //   造成伤害的暴击提升 0.5%（上限 80%），并使造成的暴击伤害提升 1%（上限 160%）」（1209.json skill[3]）
        //   ★ v401 迁移批 2-4：整段内联已删除 —— 两条改由静态条目 mo_crit_proto / mo_cdm_proto 承担
        //   （`skill:"r11"` + `erConv:{base:100, per:1, gain:0.5/1, cap:0.8/1.6}` + `dur:0` = 只作用于本击），
        //   经 TL.triggerBuffs 的 erConv 第二遍换算，口径仍是 panelEROf()。逐位等价见 72 号 §3。
        // ★ v418 迁移批 4-4（26 号 §4.28 D101）：**声明式效应结算修饰** —— `Mech.settleMods` 在效应结算
        //   **之前**收集「本次事件里某效应的结算规则怎么改」（`noDecay` 不扣层 / `crit` 可暴击），
        //   一份给 `TL.dotStep`（周期 DOT 每跳）、一份给下面的 `Mech.settle`（主动结算）—— 同源，两把尺子归一。
        //   原文依据（1311.json 共鸣回路·电磁 + mingzuo C6·电磁）：
        //     ①「心进入战斗状态时，一定范围内的目标【电磁效应】每次触发时不再减少层数」
        //     ②「处于战斗状态时，心附近一定范围内的目标受到【电磁效应】的伤害可暴击，暴击固定为 80%，
        //        暴击伤害固定为 230%」→ 期望倍率 1 + 0.80×(2.30−1) = 2.04（与全局 CRIT_MODE=expect 同口径）
        //   ★ 与旧内联的两处差异（都已量化，见 90 号 §4）：
        //     · 旧 `opts.noDecay` 是**全局**开关（连光噪/风蚀一起不扣层）→ 现在按效应各管各的；
        //     · 旧的 C6 暴击是「dotStep 之后逐个明细再乘一遍」→ 现在是 dotStep 内按效应乘（同一乘数、同一顺序）。
        const sd = skillDef(ev.chr, ev.skill);
        const _effMods = (window.Mech && _mech.size && Mech.settleMods)
          ? Mech.settleMods(_mech, ev, sd, (ev.t || 0), targetState, { buffMap: buffMap, duet: duet, resCol: Number(ev.res) || 0 })
          : null;
        const _dot = TL.dotStep(ev, targetState, nowActive, _effMods ? { mods: _effMods } : null);   // P3c
        // ★ parallel/dotowner（C694）：第 6 参 = **逐角色归属账**（`{效应名:{by,why}}`）——
        //   只影响「造成对应异常效应伤害后」这一类消费者拿到的 `effOwner`，一个数字都不碰。
        if (_dot.dmg) pushEff(_dot.dmg, _dot.details, (ev.t || 0), ev.chr, "dotStep", _dot.own);
        const _effCap = effCapOf(nowActive);            // 效应层数上限提升（zone:"effCap"）
        // 爱弥斯【同步率】/【共鸣率】推进（二段蓄力 +100 / 光翼共奏与终结消耗 / r31 清零）
        //   ★ v402 迁移批 2-5：整段旧内联已物理删除 —— 现由 data\机制-状态.js 的
        //   DATA_STATES.爱弥斯 的五条规则承担（manual 手填 / z02·z12 +100 / e01·e11 满 100 消耗 100 / r31 清零）。
        //   逐位等价见 73 号 §2（探针 12 组轴，含 pre 手填 0/50/100、flag 满足、两种模态、多链）。
        //   口径边界：声明侧 `set` 会按 `res.sync.max` 夹上限（本声明写 1e6，上限由 z02/z12 自己的
        //   `min(100, …)` 夹，与旧代码逐字同源）→ 手填 >100 也不会被静默改小。
        // 陆·赫斯：斩杀日冕 +1 层终局之释义；r1 消耗
        //   ★ v397 迁移批 1：luState 旧内联已物理删除 —— 层数/日髓/黄金裁量全由
        //   DATA_STATES.陆·赫斯 的规则 + 机制-修正.js 的 MODS 驱动（_luView 只读声明态）。
        // 达妮娅：熵变强化 / 黯核 / 虚质粒子 / 共形能量 / C6 动态 buff
        //   ★ v407 迁移批 2b-1：整段旧内联（含 `_hitOpts.daniaFullCore` / `daniaCores` 两个透传）已删除 ——
        //   现由 `data\机制-状态.js` 的 `DATA_STATES.达妮娅` ①~⑭ 条规则求值（黯核 tick / 熵变窗口 /
        //   共形 / 布景 4 点每秒 / 变奏 +25 / C3 满核旗标 / 手填入口 / 熵变攻击 buff / C6 每击 buff）。
        //   逐位等价：指纹 8 趟 224 行 on/off 0 差异 + 删前存档 0 差异（78 号 §3）。
        //   仅在引擎的：无（★ v413 迁移批 3e 起 蚀域 走 expandAuto 的 `repeat` 原语、
        //   C3 的 +30 协奏能量走声明侧 `write:{concerto:30}` —— 见 85 号 §2）。
        // 声明式机制（B0 · v362）：命中前快照资源 + 施加 pre 规则（顺序同旧内联：先快照，再改状态）
        //   只有 FEATURES.legacyRoleBranches[该角色] === false 且有 DATA_STATES 声明的角色才会命中这里
        let _mechBlocked = false;   // v365 B3：声明判定「本条不可施放」时为 true（替代旧 mo 的 _moOK）
        // ★ v541（J-108）：**环境补层的落点**（`DATA_STATES[x].floor`）——
        //   必须在 `attachClear()` **之后**（不然刚记的附加账会被清掉）且**先于 `Mech.pre`**（含 `preAny`）：
        //   原文「处于战斗状态时，…层数为0，将对目标附加1层【聚爆效应】」没有「某技能命中」的前置，
        //   也不能让归属随队伍顺序变（v539 实测：写成 `anyChr` 规则时点亮的联动会随规则序/队伍序漂）。
        //   ③ 顺序 = 本事件 → 手动前置 → 时间推进/进战 → 生效表快照 → **补层** → pre/preAny → 命中。
        let _floorDetails = null;
        // ★ v543（J-109）：【聚爆轨迹】两档入账的游标（见 `Mech.trail` 与下面 ①② 的注释）
        let _trailEv = 0, _trailAp = 0;
        // ★ v541（J-108）：本事件的「**附加者**按效应名分组」表 —— `floor` 与 `applyEffects` 各写一半，
        //   交给 `Mech.afterEffects` / `post` / `postAny` 的 hooks（`stamp.eff` 读它做「每名角色仅1次」去重）。
        const _attachByEff = {};
        if (_mech.size && window.Mech) {
          _mechThisHit.length = 0;   // ★ v410：本事件「声明侧要求作用于本击」的 buff id 收集器（`buff[].thisHit`）
          // ★ v505（J-72）：本事件「实际附加」记账清零（`target`/`targets` 写层时 push，见 `_applyTargetStep`）
          if (Mech.attachClear) Mech.attachClear();
          if (Mech.syncTargetScoped) Mech.syncTargetScoped(_mech);
          if (Mech.floor) {
            _floorDetails = Mech.floor(_mech, ev, (ev.t || 0), targetState, {
              hasQX: teamHasQX, cap: _effCap, applied: appliedEffects, floorBy: _attachByEff,
            });
            // 补出来的那一笔也进 `effDetail`（`from` = 数据里 `floor[].log` 的标记；dmg 0 —— 它是附加不是伤害）
            if (_floorDetails && _floorDetails.length) pushEff(0, _floorDetails, (ev.t || 0), ev.chr);
            // ★ v543（J-109）：补层那一笔的【聚爆轨迹】**先入账**（补层是「处于战斗状态时」的持续规则，
            //   发生在本次施放**之前**）⇒ 同一拍里光翼共奏能消费它。规则里/applyEffects 里的附加留到②。
            if (window.Mech && Mech.trail && _floorDetails && _floorDetails.length) {
              const _tOut1 = Mech.trail(_mech, ev, (ev.t || 0), targetState, { evFrom: 0, apFrom: 0 });
              if (_tOut1) for (const _rT1 of _tOut1) _trailLog.push(_rT1);
            }
          }
          _trailEv = (window.Mech && Mech.attachLen) ? Mech.attachLen() : 0;   // ① 之后的游标
          _trailAp = 0;
          _hitOpts.mech = Mech.pre(_mech, ev, sd, (ev.t || 0), targetState, {
            duet: duet, buffMap: buffMap, resCol: Number(ev.res) || 0, thisHit: _mechThisHit,
            // ★ v410 迁移批 3b：`buff[].forNext` 在 pre 阶段也要能解析（此前只有 post/postAny 拿到 next）
            next: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); },
            // ★ v433 未建模批 4（103 号 A46）：`target/targets` 里的 `effect:true`（走 `stackAdd` 全参数通路）
            //   在 `pre` 档也要拿到「效应上限来源」与「已附加清单」—— 此前只有 `preAny` 传了这两项。
            //   不传的后果：附加不记账（`onEffect:"<效应>"` 的门槛看不到）、层数上限按缺省夹（千咲/穗穗的 +3 丢）。
            //   纯增量：既有 `pre` 规则里没有一条用 `target.effect:true`（改前实测 0 条），所以行为不变。
            teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects,
            // U-01：命中内 target 步的真实附加也要走赞妮光噪转换；与 applyEffects 共用同一转换器。
            effectConvert: function (name) {
              if (!window.TL || !TL.convertEffectNow) return null;
              const cv = TL.convertEffectNow(name, ev, targetState, nowActive, _mech);
              if (cv) pushEff(cv.dmg, cv.details, ev.t || 0, ev.chr);
              return cv;
            },
            // ★ v413 迁移批 3e（26 号 §4.23 D83）：跨系统写 `write:{concerto:N}` 的两件通路 ——
            //   evChr = 本次事件的**施放者键**（协奏能量记在谁头上）；addEnergy = 写 `energyState`。
            //   旧内联是 `energyState.set(ev.chr, (energyState.get(ev.chr)||0) + 30)`（C3 · 达妮娅 r31）。
            evChr: ev.chr,
            addEnergy: function (c, v) { energyState.set(c, (energyState.get(c) || 0) + v); },
            // ★ v596（J-126）：本拍在场者 → 规则侧 `onfield` / `onfieldIs(x)`（与 `presence` 同一份判据）
            onfieldChr: _hitOpts.onfieldChr,
          });
          // ★ v378 B6：把「本次命中生效表」交给声明 token —— `phase:"beforeHit"` 的 `buff` 声明会往里 push。
          //   ⚠ 口径：这次 push 只进**诊断账本**（buffIds/buffs），不进乘区 —— Engine.Damage.hit 的 buff 循环
          //   已经在 hitAdds 之前跑完了。数值必须另用 `add` / `use` 写（两者相加不会双算，见 26 号台账 §4.7）。
          if (_hitOpts.mech) _hitOpts.mech.nowActive = nowActive;
          // 声明里 block:true 的规则 = 本条命中不可施放（旧代码「静质量能未满」那种），伤害置 0
          _mechBlocked = !!(_hitOpts.mech && _hitOpts.mech.blocked);
          // 声明里的 field:{harm:"t+25"} = 写跨系统窗口（偏谐值槽的累积效率窗口）
          if (_hitOpts.mech && _hitOpts.mech.field && _hitOpts.mech.field.harm != null) {
            hg.fieldUntil = _hitOpts.mech.field.harm;
            // ★ v454（M1b）莫宁 C2 后半条：同一条 `field` 声明可以带 `boostAdd` = 这块场地**额外**给的累积效率
            //   加成（声明侧按 `chain` 表达式取档，与 ⑨ 条心的 `mult:"(chain >= 1 ? 0.42 : 0.35) …"` 同一个 `chain` 原语）。
            //   与 `DATA_HARM_GAUGE.field.boost`（谐振场本体 +50%）**加算**成同一个量「偏谐值累积效率」：
            //   0 链口径「100% + 50% = 150%」→ 2 链起「100% + 50% + 20% = 170%」。
            //   ★ 判据口径（不是放大既有加成）：原文宾语是属性名本身，同族先例 = 露帕「热熔伤害加成提升10%…
            //     3 名热熔时额外增加 10%」实现为 `0.10 + 0.10`；而「属性加成**效果**额外提升60%」（丽贝卡 C4
            //     30%→48%）「伤害倍率提升**效果**额外提升150%」（椿）那一族才做放大 —— 两种句式项目里分工明确。
            hg.fieldBoost = HARM_GAUGE.fieldBoost + (Number(_hitOpts.mech.field.boostAdd) || 0);
          }
          // v374 B4：跨角色的「命中前」规则（其他角色的事件也要推进我的状态 / 目标效应）
          //   —— 千咲「队友直接伤害 → 附加虚湮效应」必须在本击算伤害**之前**落层（虚湮效应有 defPerStack，
          //      落层时机不同会让同一击的防御区不同；旧内联代码就写在命中之前）。
          if (Mech.preAny) Mech.preAny(_mech, ev, sd, (ev.t || 0), targetState, {
            duet: duet, buffMap: buffMap, resCol: Number(ev.res) || 0,
            teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects, thisHit: _mechThisHit,
            next: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); },
            // ★ v596（J-126）：本拍在场者 → 跨角色规则的 `onfield` / `onfieldIs(x)`（preAny 是唯一会写
            //   目标侧 debuff 的跨角色档；绯雪【细雪】的两条加深必须按本拍在场者判，不是「在队」）。
            onfieldChr: _hitOpts.onfieldChr,
          });
          // ★ v410 迁移批 3b（26 号 §4.20 D69 结案 D60 的一半）：`buff[].thisHit:true` ——
          //   声明侧在 `pre` 阶段写的 buff **默认不影响本击**（`nowActive` 在 Mech.pre 之前就快照好了）。
          //   标了 `thisHit` 的那几条，在这里补进本击生效表（= 旧内联「在阶段 2 写 buffMap」的等价写法）：
          //   `nowActive` 按 start/end + forChr 过滤，所以补进来只会作用于本来该生效的那些行。
          //   第一个用户：达妮娅延1·聚爆（`da_yy_pb` 在旧代码里是阶段 2 写的，延奏那一击的账本就带着它）。
          //   ★ v527（J-94-b）：补进本击生效表的代码抽成 `_pushThisHitNow()`（定义在 `nowActive` 快照之后，
          //     因为 `phase:"afterEffects"` 档也要再补一次 —— 那个调用点在下面、不在本块内）。
          _pushThisHitNow();
        }
        // ★ v411 迁移批 3c：C6「熵变强化期间 攻击 +60% / 热熔 +60%（**每一击**）」的旧内联
        //   （两条「本击现算」的 nowActive 追加，id 为 da_c6_atk_dyn / da_c6_elem_dyn）**已物理删除** ——
        //   现由 `data\机制-状态.js` 的 `DATA_STATES.达妮娅` 第 ⑮ 条规则产出：
        //   每击把同一个 id 重写进 buffMap（窗口 `[t, t]`）+ `buff[].thisHit:true` 补进**本击**生效表。
        //   ★ 为什么这样写才等价：旧内联是在 `nowActive` 快照**之后** push 的（所以只作用于本击）；
        //     声明侧的 `pre` 阶段写在快照之前 → 不标 `thisHit` 就只从下一击起生效（78 号 §5-B2 的卡点）。
        //   等价性 = 删前 `probe-c6` 存档（6 组轴）+ 达妮娅指纹 8 趟 224 行逐位比对，见 83 号报告 §2。
        // 清宵：琴心（行罚+45；金声玉振再+30）/ 剑韵（改韵易调+30）/ 天钧·万物和鸣章节
        //   ★ v397 迁移批 1：整段旧内联已物理删除，现由 DATA_STATES.清宵 的 pre 规则（上面的 Mech.pre）求值。
        // 锁暝【共鸣技能·拢伞形·破隙】的**跨系统副作用**（同奏系统 + 协奏能量）：
        //   原文「锁暝拥有同奏时，若施放共鸣技能·拢伞形·破隙则移除同奏及自身的【同奏增益】，
        //        消耗20点协奏能量…」——这两条不属于 suoRes（同奏是跨角色系统、协奏能量是 energyState），
        //   所以 v363 声明化时留在这里：无论 legacy 开关都不该少。
        //   ★ v416 迁移批 4-2（D4 去名）：**角色名下沉到技能数据** ——
        //     触发技能由 `data\角色-技能.js` 的 `duetReset:true`（清同奏）与 `energy.concertoSpend:20`
        //     （扣协奏能量）声明；引擎只做「谁声明了就跑」的通用处理，不再比较角色名。
        if (sd && sd.duetReset && duet) { duet.stacks = 0; duet.until = (ev.t || 0); }        // 移除同奏/同奏增益
        const _cSpend = Number((sd && sd.energy && sd.energy.concertoSpend) || 0);
        if (_cSpend) {
          const _ck = chrCN(ev.chr);
          energyState.set(_ck, Math.max(0, (energyState.get(_ck) || 0) - _cSpend));             // 消耗协奏能量
        }
        // 妄执（共鸣解放/变奏 +200；上限800）
        //   念劫的账本标记（hits[].detail.suoJinjie）在声明侧也要写：它是纯展示字段，按技能判定不涉状态
        //   ★ v416 迁移批 4-2（D4 去名）：技能级 `hitTag` 声明（锁暝 a10/a11 = "suoJinjie"）。
        if (sd && sd.hitTag && _hitOpts) {
          _hitOpts[sd.hitTag] = true;
        }
        //   ★ v397 迁移批 1：suoRes 旧内联（妄执/念劫/禁锁契主/协契窗口）已物理删除 ——
        //   全部由 DATA_STATES.锁暝 的 pre/after 规则接管（含协契 buff 的 emit 声明）。
        // 心：应世心 / 照世心 / 统御众机
        //   ★ v408 迁移批 2b-2：整段已搬进 `DATA_STATES.心`（变1/2/3 → 应世心 +60 上限 100；
        //   变5/变6 → 照世心 +300 上限 300；e03 进统御 / z06 退统御），引擎不再持有这份状态。
        // 景燃（v363 B1）：C3【阴阳交错】——施放共鸣解放·万鬼同葬（r1）后 15 秒内，阳变阴合替换为阴阳交错
        //   ★ v414 迁移批 3f：两行旧内联（`jrYinYangUntil` 赋值 + `_hitOpts.jrYinYang` 透传）**已物理删除**，
        //   现由 `DATA_STATES.景燃` 的第 ① 条 pre 规则（`when:{skill:"r1"}` → `set:{yinYangUntil:"t + 15"}`）+
        //   ②③ 两条 beforeHit 规则（读 `res.yinYangUntil` 选 50/36 口径）承担。
        //   ★ r1 自己那一击也要吃 +50 口径（旧内联是先赋值再比较）→ 必须用读**实时资源**的 beforeHit 档。
        // 心（v363 B1）：模态相关的两条动态 BUFF（1311.json 原文）
        //   ① 固有【循流引兴替】·同奏模态：施放变奏技能·应世相/照世相·诸相同奏（变3/变6）→ 自身攻击 +50%，8 秒
        //      ★ v408 迁移批 2b-2：已搬进 `DATA_STATES.心`（`if: mode === '同奏'` + `when.skills:[变3,变6]` + buff）
        //   ② 延奏【身作千灯】·电磁模态：队伍中除心之外的角色导电伤害加深 20%，20 秒
        //      ★ v409 迁移批 3a：**已搬进 `DATA_STATES.心` 第 ⑫ 条** —— 「队伍 − 自己」不再需要在引擎里
        //      写死角色名，改用通用原语 `team.except(self)`（26 号 §4.19 D64）。
        //   （同奏模态那半条「灯同辉角色全伤害加深20%」需要记录谁拿到过灯同辉 → 未建模，见 23 号文档）
        //   ★ v416 迁移批 4-2（D4 去名）：这段的 gate 改成「施放者 = 电磁侧槽位的 owner」（来自
        //   `DATA_BRIDGES.slots.xinElec`），引擎里不再有「施放者是不是心」这种角色名比较（改比槽位中文名）。
        //   ★ v418 迁移批 4-4（26 号 §4.28 D101）：**整块已搬净** —— C1「踏月归心最后一段主动触发一次
        //   【电磁效应】伤害（42% × 霆心域层数 × 层数倍率）」、C3「万阙垂天 1500% × 层数倍率」、
        //   C6「电磁伤害可暴击（80%/230%）」、以及「踏月归心后消耗全部霆心域」，现在都是
        //   `DATA_STATES.心` 里的声明（`settleMod` / `settle` 两个通用原语）：
        //     · `phase:"settle"` = 本档位置（DOT 之后、`TL.applyEffects` 之前）—— 与旧内联**逐字同位**，
        //       所以 `effDetail` 的条目顺序一位不变；
        //     · 自定义倍率走 `settle.mult`（0.42 × res.txy / 15），结算口径仍是 `effectHitDamage`；
        //     · 暴击不再在本块里乘 —— 与 DOT 共用 `Mech.settleMods` 收集出来的同一份修饰。
        //   等价证据：`--legacy off --rows` 迁前存档 vs 迁后同轴 176 行 0 差异（90 号 §3）。
        const _stl = (window.Mech && _mech.size && Mech.settle)
          ? Mech.settle(_mech, ev, sd, (ev.t || 0), targetState, nowActive, {
            buffMap: buffMap, duet: duet, resCol: Number(ev.res) || 0, mods: _effMods,
            teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects,
            // ★ parallel/ab（C664）：`settle` 档的 `onfield` 判据来源
            onfieldChr: _hitOpts.onfieldChr,
          })
          : null;
        if (_stl && _stl.dmg) {
          pushEff(_stl.dmg, _stl.details, (ev.t || 0), ev.chr);
        }
        // 莫宁：静质量能 / 相对动能 / 广域观测（官方原文见 MONING 注释）
        //   ★ v397 迁移批 1：mo 旧状态对象与整段旧内联已物理删除 ——
        //     同样的语义由 DATA_STATES.莫宁 的 pre 规则跑（已在上面 Mech.pre 里执行完），
        //     「未满挡下」通过 token.blocked 传回来，这里只负责取出来给账本/UI 用。
        let _moOK = true, _moWhy = "";
        const _moJingBefore = (_hitOpts.mech && _hitOpts.mech.snap ? (Number(_hitOpts.mech.snap.jing) || 0) : 0);
        const _moXiangBefore = (_hitOpts.mech && _hitOpts.mech.snap ? (Number(_hitOpts.mech.snap.xiang) || 0) : 0);
        if (_mechBlocked) { _moOK = false; _moWhy = (_hitOpts.mech && _hitOpts.mech.blockWhy) || ""; }
        // ── 偏谐值槽：处决合法性 + 莫宁谐振场累积效率 ──
        const _isHarm = !!sd && sd.type === "谐度破坏";
        const _tEv = ev.t || 0;
        // 莫宁【谐振场】/【强谐振场】（r01/r11）25s，范围内全队偏谐值累积效率 +50%
        //   ★ v401 迁移批 2-4：这条内联已删除 —— 改由 DATA_STATES.莫宁 的 `field:{harm:"t + 25"}`
        //   规则承担（与 变1 / z11 那两条同一口径；25 = HARM_GAUGE.fieldDur）。
        //   位置在本行上面的 Mech.pre（`hg.fieldUntil = _hitOpts.mech.field.harm`）已经写好了。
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
        const _hs = (_isHarm && _execOK) ? TL.harmStep(sd, ev, targetState, axisChrs, nowActive, _mech) : { dmg: 0, details: [], jxInterfere: 0 };   // P3c  ★ v553：带 _mech（harmCrit 要读应答者自己的链数/模态）
        // 声明式 harm 规则（B0 · v362）：处决/震谐/集谐结算后按 details[].kind 匹配（清宵心识锁定就走这条）
        //   ★ v517 修：集谐这一路**原本一条 detail 都没有**（只有震谐/骇破响应会 push），
        //     ⇒ 清宵的 `on:"harm", whenDetail:"集谐·干涉"` 从 v397 迁移过来一直是**死规则**（实测见报告 §2）。
        //     这里给**规则引擎**补一条零伤害的合成 detail；`_hs.details` 本身不动（账本 `pushEff` 只吃真实响应）。
        var _harmSeen = (_hs.details || []);
        if (_hs.jxInterfere) _harmSeen = _harmSeen.concat([{ t: _tEv, name: "集谐·干涉", kind: "集谐·干涉", stacks: 1, ticks: 0, dmg: 0 }]);
        if (_mech.size && window.Mech && _harmSeen.length) {
          Mech.harm(_mech, _tEv, targetState, _harmSeen);
        }
        // 清宵【凝识】：「队伍中的角色施放【谐度破坏】时，如果目标有【集谐·偏移】效果，将额外附加1层【集谐·干涉】，
        //   该效果对同一目标只能触发1次。」（1413.json skill[6]）＋ C3「凝识效果附加【集谐·干涉】层数提升至2层」。
        //   ★★ v518（J-86）**口径撤正**：这 +N 层是**目标状态层数**，不是「伤害侧所读层数」。
        //     依据：`1 + 响应者数` 那条**本身就是上限** —— 5 位响应者各一句原文
        //       「X 在编队中时，目标的【集谐·干涉】效果的**层数上限**增加1层」（清宵 1413 / 达妮娅 1211 /
        //       莫宁 1209 / 琳奈 1509 / 陆·赫斯 1510，逐字同构）⇒ 清宵在队那 +1 上限**已经在 `jxLayers` 里**。
        //     所以：`1 + 响应者数` 只作**上限**（`_jxCapLive`）；本句把**状态层数**加 1~2 层并夹上限。
        //     ★ v596（J-87）：伤害侧也改成读**目标实际层数**（`Engine.Damage.hit` 现读 targetState），
        //       不再「常驻按上限」（v402 近似）—— 没有谐度破坏时一层都不吃。
        //   ★ 「对同一目标只能触发1次」按**同一目标只触发一次**落地（与同段【凝识】心识锁定句同一读法）。
        if (qxKey && _hs.jxInterfere) {
          // ★ v596（J-89）：「该效果对同一目标只能触发1次」过去写成队伍级开关（`_jxQingDone`）⇒
          //   多怪转火后**不重置**（第二只怪不再吃这 1 层）。目标状态才是「这一只怪的」，且转火时整表清空
          //   ⇒ 换成目标级记账 `once:凝识·干涉`（`_jxOnce`，与 `harmStep` 的 `cd:` 同一处放、转火一起清）。
          if (_jxOnce("凝识·干涉")) {
            _jxQingBonus = (((ECHO_CONFIG[qxKey] || {}).chain) || 0) >= 3 ? 2 : 1;
            _jxAddLayers(_jxQingBonus);          // 加到目标状态上，并按上限夹取（v518 撤正：不推伤害标量）
          }
        }
        // ── 达妮娅 C6（集谐，1211.json mingzuo[5]）：「处于共鸣模态·集谐时，队伍中的角色对拥有
        //   【集谐·偏移】的【失谐】目标造成谐度破坏伤害时，将额外附加1层【集谐·干涉】，
        //   该效果对同一目标3秒内只能触发1次。」
        //   ★ v596（J-87）：从 v402 的「伤害标量常驻 +1」改成**目标状态层 +1（夹上限）+ 目标级 3 秒窗口**。
        //   三条判据：① `_hs.jxInterfere` = 这次谐度破坏真的把【集谐·偏移】转成了【集谐·干涉】
        //   （原文「拥有【集谐·偏移】」由转换本身证明；而处决要求偏谐值满 = 原文的【失谐】）；
        //   ② 达妮娅在队 + 6 链 + 集谐模态（`_dyC6`）；③ 同一目标 3 秒内只 1 次（`cd:` 记账，转火随目标清）。
        if (_dyC6 && _hs.jxInterfere) {
          const _cdk = "cd:达妮娅·集谐干涉";
          const _cdSt = targetState[_cdk];
          if (!(_cdSt && (Number(_cdSt.until) || 0) > _tEv)) {
            targetState[_cdk] = { stacks: 1, until: _tEv + 3 };
            _jxAddLayers(1);
          }
        }
        // 清宵【心识锁定】：队伍每次附加【集谐·干涉】→ 目标 +1 层（上限 15；2链 25；3链每次 +2 层）
        //   ★ v397 迁移批 1：旧内联已物理删除，由上面的 Mech harm 规则求值。
        // 莫宁【观测标记】→【干涉标记】（共鸣回路 + C1 + C2）
        //   回路原文（_scripts\_appfeng-cache\1209.json skill[2]）：
        //     「队伍中的角色对拥有观测标记的目标造成【谐度破坏】伤害后，莫宁为目标附加干涉标记，持续 8 秒。
        //       【干涉标记】若目标处于【震谐·干涉】或【集谐·干涉】状态，则附近队伍中所有角色对其造成的伤害提升：
        //       莫宁自身共鸣效率大于 100% 时，每超过 1% 的共鸣效率计算为 0.25% 的伤害提升，上限 40%。」
        //   C1【缄默的观测者】：干涉标记持续 +150%（→20 秒）；伤害提升效果不再需要目标处于干涉状态；
        //                     莫宁为目标附加观测标记时，将同时附加干涉标记。
        //   C2【熵增的启明星】：附近队伍中所有角色对拥有干涉标记的目标造成的**暴击伤害**提升 0.2%/1% ER（上限 32%）。
        //   ★ v366 §32 批（B3 报告 Q7）：三处一起修 ——
        //     ① 数值改走 panelEROf()（以前只有声骸副词条 + 手动能进面板 → 实际恒 0）；
        //     ② 乘区按原文分开：回路那条原文写「造成的伤害提升」→ zone:"dmg"，
        //        C2 那条才是「暴击伤害」→ zone:"cdm"（旧实现把回路那条错放进 cdm）；
        //     ③ 补状态门：两条都要求目标身上有【干涉标记】（C1 起不再额外要求干涉状态）。
        //   这条属**跨系统桥**（目标状态 + 面板共鸣效率换算成队伍 buff），不进 DATA_STATES；
        //   guard 用 `_moLive`，legacy 关了也照旧生效（26 号台账 §4.3 记录）。
        if (_moLive) {
          const _moChain = ((ECHO_CONFIG[moKey] || {}).chain) || 0;
          const _ifDur = _moChain >= 1 ? 20 : 8;                 // C1：8s × 2.5 = 20s
          if (_isHarm && _execOK && targetState["观测标记"] && (targetState["观测标记"].until || 0) > _tEv) {
            targetState["干涉标记"] = { stacks: 1, until: _tEv + _ifDur };
          }
          const _ifSt = targetState["干涉标记"];
          if (_ifSt && (_ifSt.until || 0) > _tEv) {
            const _erOver = Math.max(0, (panelEROf(moKey, [...buffMap.values()]) - 1) * 100);   // 超过 100% 的百分点
            const _needInter = (_moChain < 1);                    // C1「干涉标记的伤害提升效果不再需要目标处于干涉状态」（0 链才要门）
            // 原文「若目标处于【震谐·干涉】或【集谐·干涉】状态」→ 必须**当前仍在**状态里（v367：补 until 判定，
            //   旧写法只要 targetState 里有这个键就算，过期的干涉状态也会让 0 链白吃增益）
            const _ia = targetState["震谐·干涉"], _ib = targetState["集谐·干涉"];
            const _hasInter = !!((_ia && (_ia.until || 0) > _tEv) || (_ib && (_ib.until || 0) > _tEv));
            const _dmgUp = Math.min(0.40, _erOver * 0.0025);
            if (_dmgUp > 0 && (!_needInter || _hasInter)) {
              buffMap.set("mo_interfere_dmg", {
                id: "mo_interfere_dmg", name: "莫宁干涉标记·全队伤害+" + (_dmgUp * 100).toFixed(1) + "%",
                zone: "dmg", value: _dmgUp, team: true, start: _tEv, end: _ifSt.until, who: _moSlot.cn
              });
            }
            if (_moChain >= 2) {
              const _cdm = Math.min(0.32, _erOver * 0.002);
              if (_cdm > 0) {
                buffMap.set("mo_interfere_cdm", {
                  id: "mo_interfere_cdm", name: "莫宁2链·对干涉标记目标暴伤+" + (_cdm * 100).toFixed(1) + "%",
                  zone: "cdm", value: _cdm, team: true, start: _tEv, end: _ifSt.until, who: _moSlot.cn
                });
              }
            }
          }
        }
        // 爱弥斯·震谐轨迹：队友响应震谐干涉 → +10 层；r21 星屑共振 + 下一次光翼共奏免消耗
        // 爱弥斯·震谐轨迹（队友响应震谐干涉 → +10 层；r21 星屑共振 + 下一次光翼共奏免消耗）
        //   ★ v397 迁移批 1：aimState 旧内联已物理删除，这段推进由 DATA_STATES.爱弥斯 的
        //   on:"harm" / on:"hit" 规则（Mech.harm / Mech.post）在同一位置执行。
        if (_hs.dmg) pushEff(_hs.dmg, _hs.details, (ev.t || 0), ev.chr);
        // ---- 赞妮【焰光】状态推进 + 菲比的赦罪/告解态 ----
        //   ★ v397 迁移批 1：zf（赞妮焰光/烈阳余烬/灼焰）与 feiState（菲比祈愿/福音/赦罪·告解）
        //   两个旧状态对象连同它们的推进代码已物理删除 —— 状态推进由 DATA_STATES 的
        //   pre/post/effects 规则跑（Mech.pre / Mech.post / Mech.convertOf 在各自位置）。
        const _ap = ev.skipEffects ? { dmg: 0, details: [] } : TL.applyEffects(sd, ev, targetState, appliedEffects, teamHasQX, _effCap, nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet, onfieldChr: _hitOpts.onfieldChr });   // P3d
        // ★ v544（J-109）：【聚爆效应】层数**大于 5** ⇒ 按层数上限被动引爆并**移除层数**。
        //   位置：`applyEffects` 之后（本事件刚附加的层数要算上）、`afterEffects` 之前
        //   （明细并回 `_ap.details` ⇒ 达妮娅 C2 的 `when.burst` 看得见；层数先清 0 ⇒
        //     同事件的光翼共奏再引爆时 `cur > 0` 不成立 = 同事件不重复引爆）。
        if (_mech.size && window.Mech && Mech.burstOver && _ap) {
          const _bOut = Mech.burstOver(_mech, ev, (ev.t || 0), targetState, nowActive,
            { teff: { hasQX: teamHasQX, cap: _effCap }, mods: _effMods });
          if (_bOut) {
            _ap.dmg = (Number(_ap.dmg) || 0) + _bOut.dmg;
            _ap.details = (_ap.details || []).concat(_bOut.details);
          }
        }
        // ★ v541（J-108）：`applyEffects` 真跑出来的附加，归属 = **本次施放者**（`ev.chr`）——
        //   与补层那一半（归属 = 声明者）合在同一张表里，`stamp.eff` 就能一个人一人地记账。
        if (_ap && _ap.appliedNow && _ap.appliedNow.length) {
          for (const _nA of _ap.appliedNow) {
            const _kA = String(_nA);
            const _arrA = _attachByEff[_kA] = _attachByEff[_kA] || [];
            const _cA = String(ev.chr || "");
            if (_arrA.indexOf(_cA) < 0) _arrA.push(_cA);
          }
        }
        // ★ v371：`_ap.dmg` 为 0 但仍有明细 = 本次只有【电磁爆发】溢出（无伤害）→ 也要进明细，
        //   否则「溢出了几层」在诊断面板/测试里看不到（此前 v370 及以前不会出现 0 伤害明细）
        if (_ap.dmg || (_ap.details && _ap.details.length)) pushEff(_ap.dmg, _ap.details, (ev.t || 0), ev.chr);
        // ★ v371：心·共鸣回路（_scripts\_appfeng-cache\1311.json 共鸣回路·共鸣模态·电磁）——
        //   「队伍中的角色为目标添加【电磁爆发】后，每添加 1 层【电磁爆发】使心获得 1 层霆心域，
        //     可叠加 100 层，并消耗目标全部的【电磁爆发】层数。心切换模态时移除霆心域。」
        //   爆发层数只由「电磁效应满层溢出」产生（stackAdd）；心不在队/非电磁模态时保留爆发，
        //   由下一次【电磁效应】触发吃掉（dotStep）。
        //   ★ v408 迁移批 2b-2：留在引擎（跨系统：要读 `_ap.burst` 并清目标爆发，声明侧读不到返回值）。
        //   ★ v418 迁移批 4-4（26 号 §4.28 D100/D102）：**这段已搬净** —— 现在是
        //   `DATA_STATES.心` 的一条 `phase:"afterEffects"` + `anyChr:true` 规则（原文「队伍中的角色」）：
        //     · 读返回值：`settle.gain('电磁爆发')`（本次结算溢出/新增的爆发层数）
        //     · 写资源：  `gain:{ txy: … }`（按 `res.txy.max = 100` 夹）
        //     · 跨系统写：`write:{ targetClear:"电磁爆发" }`（清空目标该状态，清掉的层数回流到 `cleared`）
        //     · 留痕：    `logEff:{ name:"电磁爆发→霆心域", fields:{ txyGain:"gained.txy", txy:"res.txy", eaten:"cleared" } }`
        //   （旧内联是「`_ap.burst` → 加 txy → `burstConsume()` → push effDetail」，四步与上面四条一一对应。）
        // ★ v412 迁移批 3d（26 号 §4.21 D78）：「效应结算之后、命中计算之前」的声明式规则档 ——
        //   达妮娅 C2（聚爆后热熔+50% / **引爆** → 简并虚质 / 集谐偏移 → 谐度+20 + **偏谐值写满**）
        //   与 C6（**按层数上限主动引爆** 聚爆效应、+200%、不移除层数、r31 重置次数）两段旧内联
        //   已物理删除，全部搬进 `data\机制-状态.js` 的 `DATA_STATES.达妮娅`。
        //   ★ 为什么必须是这个位置（别的档写不出来）：
        //     ① 「引爆」是 `TL.applyEffects` 的产物（details 里 burst:true），pre 在它之前、post 在命中之后；
        //     ② 简并虚质要「引爆当刻 +1 层、**本击**就吃」→ 必须在本档写 buff 并补进 nowActive。
        //   等价性：删前 `--legacy off --rows` 存档（8 趟 224 行）+ 探针 6 组（hit/effDetail/偏谐槽）
        //   逐字节相同，见 84 号报告 §3。
        let _aeOut = null;
        if (_mech.size && window.Mech && Mech.afterEffects) {
          _aeOut = Mech.afterEffects(_mech, ev, sd, _tEv, targetState, (_ap && _ap.details) || [], nowActive, {
            buffMap: buffMap, duet: duet, resCol: Number(ev.res) || 0, thisHit: _mechThisHit,
            teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects, next: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); },
            // ★ v552（J-109）：`settleMod.crit` 的收集结果也交给引爆路径（聚爆效应没有 DOT 跳伤，
            //   它的伤害全来自引爆 —— 不传这里，C6「聚爆可暴击」就接不上）
            mods: _effMods,
            // ★ v527（J-94-b）：本档也要「真的附加了什么」（`when.appliedReal`）——
            //   v524 只在 post/postAny 传过它；套装 p5 的触发面要从「技能白名单」改成「实际附加」，
            //   而窗口必须在**命中之前**开（本击就吃）⇒ 把 `TL.applyEffects` 的实跑清单也交给本档。
            appliedNow: (_ap && _ap.appliedNow) || null,
            // ★ v541（J-108）：按效应名分组的**附加者**（补层 = 声明者 / 技能 = 施放者）→ `stamp.eff` 读
            attachChrs: _attachByEff,
            // ★ parallel/ab（C664）：`afterEffects` 档的 `onfield` 判据来源
            onfieldChr: _hitOpts.onfieldChr,
          });
          // ★ v527（J-94-b）：`phase:"afterEffects"` 写出的 `buff[].thisHit:true` 要在**本击命中之前**补进
          //   `nowActive`（上面那次 push 在 pre/beforeHit 之后就跑完了）—— 与 9296 的既有补法同一份代码，
          //   只多调用一次。不补的话「附加那一击自己也吃」的语义会在本档丢掉（静态条目一直是这个语义）。
          if (_mechThisHit.length) _pushThisHitNow();
          if (_aeOut && (_aeOut.dmg || (_aeOut.details && _aeOut.details.length))) {
            pushEff(_aeOut.dmg, _aeOut.details, (ev.t || 0), ev.chr);
          }
          // ★ v414 迁移批 3f（26 号 §4.24 D90）：`tick` 产出的追加命中 —— 交回引擎记账。
          //   口径与旧内联逐字一致：每跳一次 `Engine.Damage.hit`（倍率 0 覆盖、次数 1），
          //   读 `nowActive` / `_hitOpts` 与旧代码同一份。
          //   `times` = 本次补齐了几跳（一次事件可能补 2~4 跳，时刻都是补齐时刻 —— 段数精确、时刻近似）。
          //   `tag`（数据里写的 `hit.tag`，如卜灵的 `blZhen`）= 数据侧语义标记；`TL.record` 只拷固定字段，
          //   所以它**不落账本**（旧内联的 `blZhen:true` 也从未落过），只用于「这条 tick 属于谁」的自证。
          if (_aeOut && _aeOut.hits && _aeOut.hits.length) {
            for (const _hk of _aeOut.hits) {
              const _waT = (typeof whiteAtkOf === "function") ? whiteAtkOf(_hk.chr) : whiteAtk;
              for (let _iT = 0; _iT < _hk.times; _iT++) {
                const _rT = Engine.Damage.hit(_hk.chr, _hk.skill, nowActive, _waT, null, 1, 0, _hitOpts);
                const _recT = { t: _tEv, chr: _hk.chr, skill: _hk.skill, times: 1 };
                if (_hk.tag) _recT[_hk.tag] = true;
                TL.record(ledger, _recT, skillDef(_hk.chr, _hk.skill), _rT, nowActive, targetState);
              }
            }
          }
          // 跨系统写「偏谐值槽」（原文：集谐偏移 → 目标积累偏谐值上限 100%，同一目标 300 秒 1 次）
          if (_aeOut && _aeOut.harm && _aeOut.harm.length) {
            for (const _hv of _aeOut.harm) hg.v = Math.max(0, Math.min(HARM_GAUGE.max, Number(_hv)));
        }
        // ★ v533（J-92b）：**累加**写（「积累上限50%」）—— 在既有值上相加后夹上限；
        //   与上一段的覆盖写分开（C2「100%」仍走覆盖，两者在 clamp 后等价，且互斥不同拍）。
        if (_aeOut && _aeOut.harmAdd && _aeOut.harmAdd.length) {
          for (const _ha of _aeOut.harmAdd) hg.v = Math.max(0, Math.min(HARM_GAUGE.max, hg.v + Number(_ha)));
          }
        }
        // ★ parallel/ssrest（C690）：**「造成对应异常效应伤害后」/「消耗效应层数后」两个事件源的唯一派发点**
        //   位置 = `Mech.afterEffects` 之后（本事件的全部效应结算 —— `TL.dotStep` / `Mech.settle` /
        //   `TL.applyEffects` / `Mech.afterEffects` / `Mech.burstOver` / `TL.convertEffectNow` —— 都已落账，
        //   而主伤害 `Engine.Damage.hit` 还没算）。
        //   为什么必须在这里（两个理由，缺一不可）：
        //    ① 「消耗后攻击提升 6 秒」要对**本拍命中**生效（原文「…层数**后**，攻击提升」，与 `effectNotice`
        //       同一种时序语义）⇒ 不能放到事件末尾；`thisHit:true` 由 `_pushThisHitNow()` 补进本击生效表。
        //    ② 上限 +3 只影响**后续**的附加（`stackAdd`）⇒ 放这里也不会让本拍的附加多吃一口（幂等）。
        //   两本账由 `Mech.effEventClear()` 在事件开头清零；写入口只有 `Mech.noteEffDamage` / `noteEffConsume`
        //   （见 `Mech.effectDamage` 上方那段判据注释）。
        if (_mech.size && window.Mech && Mech.effEvent && (Mech.effectDamage || Mech.effectConsume)) {
          const _ee = Mech.effEvent();
          if ((_ee.dmg && _ee.dmg.length) || (_ee.consume && _ee.consume.length)) {
            const _eeHooks = {
              buffMap: buffMap, duet: duet, resCol: Number(ev.res) || 0, thisHit: _mechThisHit,
              next: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); },
              teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects,
              onfieldChr: _hitOpts.onfieldChr,
              offIds: (ev && ev._offBuffIds && ev._offBuffIds.length) ? ev._offBuffIds.slice() : [],
            };
            if (_ee.dmg && _ee.dmg.length && Mech.effectDamage) {
              Mech.effectDamage(_mech, ev, _ee.dmg, (ev.t || 0), targetState, nowActive, _eeHooks);
              if (_mechThisHit.length) _pushThisHitNow();
            }
            if (_ee.consume && _ee.consume.length && Mech.effectConsume) {
              Mech.effectConsume(_mech, ev, _ee.consume, (ev.t || 0), targetState, nowActive, _eeHooks);
              if (_mechThisHit.length) _pushThisHitNow();
            }
          }
        }
        // ★ v566（J-73 案例 A）：**晚判 pass 的调用点** —— 本事件的真实附加（环境补层 / `target` 步 /
        //   `applyEffects`）到这里已经全部落账，而主伤害 `Engine.Damage.hit` 还没算 ⇒ 这是「附加那一拍
        //   就触发」唯一可能的窗口（早判 `TL.triggerBuffs` 结构性读不到本拍的账，见 `TL.lateTrig` 的注释）。
        //   口径：原晚判处理 onAny/offset；realAttach 新窗只写后续事件。命中内 target 步的补判见下方 afterHitAdds。
        const _realAttachDone = new Set();   // parallel/p：本事件两道 realAttach 晚判共用，防双开
        const _lateCtx = {
          axisChrs: axisChrs, targetState: targetState, appliedEffects: appliedEffects,
          appliedNow: (_ap && _ap.appliedNow) || null,
          cfg: function (c) { return ECHO_CONFIG[c] || {}; },
          resOf: function (c, rid, t) { return (window.Mech && Mech.stackLive) ? Mech.stackLive(_mech, c, rid, t) : null; },
          realAttachDone: _realAttachDone, realAttachNextHit: true,
          attachFrom: 0, appliedFrom: 0,   // parallel/w：追加段窄晚判从这里给出的游标继续读
        };
        if (window.Mech && TL.lateTrig) {
          TL.lateTrig(ev, _allBuffs, buffMap, nowActive, _lateCtx);
        }
        // 心4链：附加【电磁效应】/【电磁爆发】→ 全队全属性伤害+20%/30s
        //   ★ v408 迁移批 2b-2：已搬进 `DATA_STATES.心`（`on:"effectNotice", anyChr:true, chainMin:4,
        //   when:{effect:["电磁效应","电磁爆发"]}` + `buff:{id:"xin_c4_elem"…}`）。
        //   为什么用 `effectNotice` 而不是 `when.effAny`：原文这条要「**真的附加到目标**」才算，
        //   而 `when.effAny` 只看技能**声明**了要附加什么（心在「同奏」模态下 z05/z07/e03/变1/变4
        //   同样写着 `applyEffect:"电磁效应"`，但被 `effectMode:"电磁"` 拦住、并没有附加）——
        //   `effectNotice` 挂在「实际附加之后」，模态门天然成立，不用再写「self 与非 self」的分支。
        //   ★ 另外两处 C4（未拥有并获得同奏 / 响应同奏）仍在同奏系统里（引擎下面 duet 块），归批 4。
        // 穗穗2链：山河水境内队伍角色附加【光噪/聚爆/霜渐/风蚀/电磁效应】后，使**触发该效果的角色**暴击伤害 +50%，30 秒
        //   ★ v405 迁移批 2a-2：整段旧内联已物理删除 —— 现由 `data\机制-状态.js` 的 `DATA_STATES.穗穗`
        //   第 1 条规则承担（`on:"hit", phase:"pre", anyChr:true, chainMin:2, when:{effAny:[…5 个效应…]}` +
        //   `buff:{id:"ss_c2_cdm", zone:"cdm", value:0.5, dur:30, forChr:["{evChr}"]}`）。
        //   ★ 事件驱动语义的保留方式：`forChr:["{evChr}"]` —— `evChr` = 本次事件的角色（v405 新增通用表达式变量），
        //     引擎 `_writeBuffs` 对 `forChr` 元素做 `{}` 模板求值。这不是照搬静态 BUFFS 的「技能所有者」归属，
        //     而是「谁触发了这次事件就发给谁」（触发者可能是队友，轴里就是达妮娅 a14）。
        //   原文两条限制未建模（已在 23 号文档登记）：① 山河水境场地（穗穗在队即视为生效）；
        //   ② 「造成对应异常效应伤害 / 消耗目标虚湮层数」这两种触发源（现在只认「附加」）。
        // 安可1链（普攻命中 → 热熔伤害 +3%/层，≤4 层 / 6 秒）
        //   ★ v400 迁移批 2-3：旧内联已物理删除 —— 现由 DATA_STATES.安可 的三条 pre 规则求值
        //   （过期清零 / 普攻叠层 / 写 or 撤 `an_c1_elem`），见 71 号 §1.1 的逐位证据。
        // 莫特斐/秋水状态推进 → 已删（v391 B12b：两条都改由 DATA_STATES 的 pre 规则写窗口）

        // ★ v385 B8补丁批 Q1 / ★ v416 D4 去名：延奏【链式】—— 施放「声明了 chase 的那个技能」开窗
        //   角色名不在这里：`xlyLo` 的 owner + 技能 id 都来自数据（DATA_BRIDGES.slots.chase / 技能级 chase）。
        if (xlyLo && chrSame(ev.chr, xlyLo.key) && String(ev.skill) === xlyLo.sid) {
          xlyLo.until = (ev.t || 0) + xlyLo.win;
          xlyLo.last = -99; xlyLo.n = 0;
          xlyLo.next = nextChrMap.get(ev) || null;   // 「下一位登场角色」= 轴上的下一个不同角色
        }
        // ★ v385 B8补丁批 Q6：琼枝冰绡 —— 共鸣技能叠层（每层 6 秒，最多 3 层）
        //   → 延奏时「需已累计 3 层」才换成「不在场时 +52%/27 秒」；两条都由数据 `reso[n].dyn` 声明。
        for (const _w of wpDyn) {
          if (!chrSame(ev.chr, _w.key)) continue;
          const _d = _w.d;
          const _ctsD = (sd.castTypes && sd.castTypes.length) ? sd.castTypes : (sd.types || [sd.type]);
          const _tD = ev.t || 0;
          const _sdur = Number(_d.stackDur) || 6;
          _w.stacks = _w.stacks.filter(function (x) { return _tD - x < _sdur; });
          if (_d.onCast && _ctsD.indexOf(_d.onCast) >= 0) {
            _w.stacks.push(_tD);
            const _mx = Number(_d.maxStacks) || 3;
            if (_w.stacks.length > _mx) _w.stacks = _w.stacks.slice(_w.stacks.length - _mx);
          }
          if (_d.gate && _ctsD.indexOf(_d.gate) >= 0 && _w.stacks.length >= (Number(_d.gateStacks) || 3)) {
            _w.stacks = [];                                  // 原文「移除全部层数」
            _w.offStart = _tD;
            _w.offUntil = _tD + (Number(_d.offDur) || 27);
          }
          if (_w.stacks.length) {
            const _lastS = _w.stacks[_w.stacks.length - 1];
            buffMap.set("wp_dyn_on_" + _w.key, {
              id: "wp_dyn_on_" + _w.key,
              name: _w.wpName + "·" + (_d.onCast || "") + "后普攻+" + (Number(_d.per) * 100).toFixed(0) + "%×" + _w.stacks.length + "层(在场时)",
              zone: _d.zone || "skill", type: _d.type || null,
              value: Number(_d.per) * _w.stacks.length,
              // ★ v583（112 号 J-113）：`presence:"wearer"` —— 原文「**自身在场时**」按这一拍真的谁在场判
              //   （穿戴者本人行动 / 队友行动中时她不在场），不再拿 `sd.backstage` 顶替「不在场」。
              scope: "onfield", presence: "wearer", start: _lastS, end: _lastS + _sdur, owner: _w.key, who: _w.cn
            });
          } else if (buffMap.has("wp_dyn_on_" + _w.key)) buffMap.delete("wp_dyn_on_" + _w.key);
          if (_w.offUntil > _tD) {
            buffMap.set("wp_dyn_off_" + _w.key, {
              id: "wp_dyn_off_" + _w.key,
              name: _w.wpName + "·延奏后不在场普攻+" + (Number(_d.offValue) * 100).toFixed(0) + "%",
              zone: _d.zone || "skill", type: _d.type || null, value: Number(_d.offValue),
              // ★ v583：镜像的另一半（原文「自身**不在场时**」）用同一枚判据 —— 判据同源才不会被两套口径撕开
              scope: "backstage", presence: "wearer", start: _w.offStart, end: _w.offUntil, owner: _w.key, who: _w.cn
            });
          } else if (buffMap.has("wp_dyn_off_" + _w.key)) buffMap.delete("wp_dyn_off_" + _w.key);
        }
        // 秋水【雾气】窗口 / 莫特斐【浮翼狂想】窗口 都由 DATA_STATES 的 pre 规则写（v391 B12b）
        // 卜灵：飞雷诀·归一 → 五雷荡煞阵；两次变奏 → 两仪交泰/三才合一
        //   ★ v414 迁移批 3f：**整段旧内联已物理删除**（e11 生成阵 / C5 +6 层 / 阵本体按事件补齐欠账 /
        //   变1 固有 +4 层 / 段位递进 / 三才 buff 与撤销，共 6 段）—— 现由 `DATA_STATES.卜灵` 的 7 条规则
        //   在 `phase:"afterEffects"` 档按声明顺序执行（tick 原语 + `target.log` 账本 + `buff[].off`）。
        //   阵本体的伤害行由 `Mech.afterEffects` 返回的 `hits` 交给引擎记账（见上面 `_aeOut.hits` 那段）。
        // 露帕【追猎】/【荣光】
        //   ★ v409 迁移批 3a：整段旧内联（追猎窗口 / 变奏强化 / 两条追猎 buff / 荣光封顶 / 两条撤销）
        //   与旧状态对象**已物理删除** —— 原文（1207.json 共鸣解放 + 固有【胜利为我呼嚎】）：
        //     追猎：攻击 +6%；热熔 +10%（3 名热熔额外 +10%）；队伍变奏技能强化追猎 +6%/次（上限 18%）
        //     荣光：无视 3% 热熔抗，每有一名**除露帕外**的热熔角色 +3%（上限 9%），3 名热熔额外 +6%；
        //           C3「荣光替换为无视 15% 热熔抗性」
        //   现由 `data\机制-状态.js` 的 `DATA_STATES.露帕` 6 条规则承担：
        //     「除露帕外的热熔人数」= 通用原语 `team.countOf('热熔', self)`、「队伍热熔人数」= `team.countOf('热熔')`
        //     （26 号 §4.19 D64）。逐位等价：指纹 3 链 × 17 行 = 51 行 0 差异（81 号 §3）。
        // ★ v414 迁移批 3f：卜灵的「雷法·两仪交泰/三才合一」buff 与撤销**已物理删除** —— 现由
        //   `DATA_STATES.卜灵` ⑥⑦ 两条 anyChr 规则写（`buff[].skillTypes` 是本批给 `_mkBuff` 补的字段）。
        // 丹瑾2链：目标带【朱蚀之刻】时，丹瑾伤害+20%
        //   ★ v405 迁移批 2a-2：整段旧内联已物理删除 —— 现由 `data\机制-状态.js` 的 `DATA_STATES.丹瑾`
        //   两条互补规则承担（`phase:"after"` + `if:"target['朱蚀之刻'] > 0"` 写 `dj_c2_dmg` /
        //   `<= 0` 时 `buff:{id:"dj_c2_dmg", off:true}` 撤销）。撤销原语是 v400 补的 `buff[].off`（26 号 §4.9 D26）。
        //   ★ `phase:"after"` 是**照抄旧位置**：旧内联在 `TL.applyEffects` 之后，所以「附加朱蚀之刻的那一击自己不吃」
        //     这个细节必须保留（写成 `pre` 每档差 1 行，76 号 §2.3）。等价证据：丹瑾轴 0/2/4/6 链 76 行 0 差异。
        // 尤诺：苍白死光的祝颂 / 满月领域
        //   ★ v400 迁移批 2-3：这三段旧内联（开窗 / e4 领域 / tick+写 buff）已物理删除 ——
        //   全部由 `DATA_STATES.尤诺` 的 7 条规则驱动（①②③ 是 pre、④⑤⑥⑦ 是 anyChr 跨角色）。
        //   逐位等价证据：指纹轴 尤诺 3 链 × 20 行 0 差异（删前存档 vs 删后，见 71 号 §1.2）。
        // 千咲：虚无绞痕 + 直接伤害附加虚湮效应
        //   ★ v397 迁移批 1：qxState 旧内联已物理删除 —— 千咲【虚无绞痕】窗口 + 虚湮效应 ICD
        //   全在 data\机制-状态.js 的 DATA_STATES.千咲（规则带 anyChr:true，走 Mech.preAny）。
        // 奥古斯塔：造成伤害时获得护盾（0.5s ICD）
        const _soh = (!ev.auto && !ev.consumeTick && !ev.seqTick && CHARS[ev.chr] && CHARS[ev.chr].shieldOnHit) ? CHARS[ev.chr].shieldOnHit : null;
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
            // ★ v489（112 号 J-2）：本事件发生了「收盾」⇒ 记下收盾者，稍后统一派发（见 `auto_shield_*` 之后那一处）
            _shEvRecv = [ev.chr];
          }
        }
        // 釉瑚：吉兆组合 → 诗中物伤害加成（2链额外生效一次）
        //   ★ v414 迁移批 3f：整段旧内联已物理删除 —— 现由 `DATA_STATES.釉瑚` 的 4 条规则承担：
        //     ① 入栈（e02~e05 → `seq.charms`，满 4 条挤掉最旧的）② 满 4 判定 → 写 `yh_combo`（mult/onlySkills e11/10 秒）
        //     ③ 双关 / 四个全不同 → `buff.off` 撤销 ④ e11 → 清空序列 + 撤销。
        //   等价性：釉瑚指纹 2 链 × 31 行 = 62 行 0 差异（86 号 §3），四种组合全覆盖。
        // 能量回复：协奏能量（数据 energy.concerto）
        if (sd.energy && sd.energy.concerto) {
          const _cVal = Number(sd.energy.concerto) || 0;
          if (_cVal) energyState.set(ev.chr, (energyState.get(ev.chr) || 0) + _cVal);
        }
        // 抗打断 / 牵引 / 不倒下：只记录状态窗口，供后续套装/技能判定
        if (sd.utility && !ev.skipUtility) {
          const _tU = ev.t || 0;
          if (sd.utility.interrupt) utilityState.interruptUntil = Math.max(utilityState.interruptUntil, _tU + sd.utility.interrupt);
          if (sd.utility.pull) utilityState.pullUntil = Math.max(utilityState.pullUntil, _tU + sd.utility.pull);
          if (sd.utility.noDeath) utilityState.noDeathUntil = Math.max(utilityState.noDeathUntil, _tU + sd.utility.noDeath);
        }
        // 治疗事件：触发「提供治疗」类套装
        //   ★ v393（B12-D）：持续治疗（`heal.ticks > 1`）的窗口按原文落在**首跳 → 末跳 + 套装时长**。
        //     例：守岸人 r01「每3秒可触发1次、星域持续30秒」= 10 跳 → 窗口 t+3 → t+30+30；
        //     瞬时治疗（缺 `ticks` / `ticks:1`）首尾都还是 t 本身 → 与 v392 逐位一致（C322 反向自证）。
        if (healLiveOf(sd, ev.chr) && !ev.skipUtility) {
          const _tH = ev.t || 0;
          const _hTk3 = Math.max(1, Math.min(60, Number(sd.heal.ticks) || 1));
          const _hPer3 = Math.max(0.1, Number(sd.heal.per) || 3);
          const _hFirst = _tH + (_hTk3 > 1 ? _hPer3 : 0);            // 首跳时刻
          const _hLast = _tH + (_hTk3 > 1 ? _hPer3 * _hTk3 : 0);     // 末跳时刻
          // ★ parallel/suisui（C679）：整段抽成 `_healSetWindows`（唯一出处）—— 数据侧 `heal`
          //   派发的治疗事件走**同一个**函数（见 `_healFired`），两套来源不会各写一份窗。
          _healSetWindows(ev.chr, _hFirst, _hLast);
        }
        // 护盾：记录护盾量，并触发「获得护盾」类套装
        //   ★ v417 迁移批 4-3：数据来源从技能级 shield 字段改成唯一表 DATA_SHIELD_GRANT（shieldSpecOf）；
        //     覆盖的技能集合因此**扩大**到表里全部条目（夏空 r01 / 渊武 r1 之前只在技能级、布兰特 a11 /
        //     千咲 r21 / 桃祈 / 鉴心之前只走窗口 buff）—— 这正是「同一件事只写一份」的代价与收益，
        //     量化见 `机制交流\89-迁移批4-3蚀域次数与护盾时长.md` §4。
        const _shSpec = shieldSpecOf(ev.chr, ev.skill);
        if (_shSpec && !ev.skipUtility) {
          shieldState.amount = shieldAmountOf(_shSpec, ev.chr);
          shieldState.until = (ev.t || 0) + (_shSpec.dur || 10);
          shieldState.source = ev.chr;
          const _tS = ev.t || 0;
          applyShieldSets(_tS);   // v356：护盾套统一走这里，删掉此前复制的一份（start 也统一成首次叠层时刻）
          // ★ v489（112 号 J-2）：收盾者 = 施放者本人；`team:true` 的条目（尤诺 e4 等）是**全队都收了盾**
          //   ⇒ 每个队员各算一个收盾事件（同一拍里的重复触发由声明侧 `rule.icd` 收）。
          _shEvRecv = _shSpec.team ? Array.from(axisChrs) : [ev.chr];
        }
        // 爱弥斯 延1 的「附加对应状态 → 10%→20%」
        //   ★ v410 迁移批 3b：旧内联（`aimDeep` 的 up 标记）已物理删除 —— 现在是 `DATA_STATES.爱弥斯` 里
        //     两条 `when:{applied:["震谐·偏移" | "聚爆效应"]}` 的 `anyChr` 规则，用 `hasBuff('aim_mode_' + evChr)`
        //     判定「这次附加的人是不是我发出去的那位」。
        // 莫宁重击·反演命中 → 观测标记 30s
        //   v366（B3 报告 Q7）：C1【缄默的观测者】「莫宁为目标附加观测标记时，将同时附加干涉标记」→ 一条挂上两条
        //   ★ v401 迁移批 2-4：这段内联已删除 —— 两条目标状态改由 DATA_STATES.莫宁 的两条
        //   `on:"hit", phase:"after"` 规则写（`target:{name:"观测标记", dur:30}` /
        //   `chainMin:1 → target:{name:"干涉标记", dur:20}`），位置在下面的 Mech.post。
        //   跨系统桥的边界见该声明的 note（谁写目标状态 / 谁读面板共鸣效率）。
        // 达妮娅·集谐延奏的「附加【集谐·偏移】→ 15%→40%」
        //   ★ v410 迁移批 3b：旧内联（`dyNext` 的 up 标记）已物理删除 —— 现在是 `DATA_STATES.达妮娅` 里
        //     一条 `when:{applied:["集谐·偏移"]}` 的 `anyChr` 规则，用 `hasBuff('da_yy_jx_' + evChr)`
        //     判定「这次附加的人是不是**延奏时记下的那位**下一位登场角色」。
        // ---- ★ v387：【韶光】获取侧（FEATURES.resAuto，默认关闭 → 全段空转）----
        //   ① 本行若是延奏技能（如轴里手写的「今汐 延1」）→ 开【驭时】窗口
        //   ② 把已记账、还没折算的命中换成层数（留痕在 hits[].shg）
        //   ③ 本行若消耗资源（e42 的 resPerPoint）→ 得出本次用几层
        if (RES_AUTO.length) {
          if (isOutroSkill(sd)) resAutoOnCast(ev.chr, ev.skill, _tEv);
          resAutoFlush();
        }
        let _resUse = ev.res;
        const _raSpend = RES_AUTO.length ? resAutoSpend(ev, sd, _tEv) : null;
        if (_raSpend) _resUse = _raSpend.use;
        const _spendManual = (ev.spend !== undefined && ev.spend !== null && ev.spend !== "");
        if (sd.resMax && _resUse > sd.resMax) _resUse = sd.resMax;   // 层数上限（如焰光单次至多40）——旧存档填过大也不会越界
        // ---- 赞妮【焰光】/ 菲比【祈愿·福音·赦罪·告解】的资源推进 ----
        //   ★ v397 迁移批 1：zf 与 feiState 两个旧状态对象的整段推进（增长/灼焰/消耗/6 链回补/
        //   祈愿福音积累/赦罪·告解切换/1·3 链动态倍率）已物理删除 —— 全部由
        //   DATA_STATES.赞妮 / DATA_STATES.菲比 的 pre·after·beforeHit 规则与 机制-修正.js 的 MODS 求值。
        const whiteAtk = whiteAtkOf(ev.chr);
        // 本技能自带护盾：本次 hit 也视为“获护盾后”，供景燃4链等价判断
        //   ★ v417：判据改成唯一表 `DATA_SHIELD_GRANT`（`shieldSpecOf`），技能级 `shield` 字段已删除。
        const _sgNow = shieldSpecOf(ev.chr, ev.skill);
        if (_sgNow) nowActive.push({ id:"auto_shield_now", zone:"utility", state:"shield", value:0, name:"本技能护盾" });
        // ★ J-121：**协同段的「事件级触发」唯一出处** —— 两个消费者共用同一份 ctx 与同一句判据（D156）：
        //   ① 混合技能逐协同段（J-117，坎特蕾拉 变11 前 3 段）；② 段级协同追加段（J-116/J-121，卡卡罗 C6 猎杀影）。
        //   为什么共用：两者都是「同一施放里的若干段协同命中要各算一拍」，判据分家就会各自漂移。
        let _coopCtx = null;
        const _coopCtxOf = function () {
          if (_coopCtx) return _coopCtx;
          _coopCtx = { axisChrs: axisChrs, targetState: targetState, appliedEffects: appliedEffects,
            nextChr: nextChrMap.get(ev) || null, nextEvent: function (pattern) { return nextEventOf(ev, pattern); },
            cfg: function (c) { return ECHO_CONFIG[c] || {}; },
            resOf: function (c, rid, t) { return (window.Mech && Mech.stackLive) ? Mech.stackLive(_mech, c, rid, t) : null; } };
          return _coopCtx;
        };
        // ★ parallel/w（J-121 追加段晚判）：post 里的 `target` 步也会写真实附加账。
        //   追加段没有完整事件，不能重跑 Mech.post（会递归再生 append）；只在段结算前补一次
        //   realAttach 窄晚判，并用游标只读 post 之后新增的附加。已处理集合与主晚判共用，
        //   同一事件不重复开窗；新窗先不并入本段，下一段/下一事件才吃。
        let _postAttachFrom = 0, _postAppliedFrom = 0;
        const _appendSegActive = function (base, t, evt) {
          const out = base.slice();
          const seen = {};
          for (const _x of out) seen[_x.id] = 1;
          for (const _x of buffMap.values()) {
            if (!(_x.onEffect && _x.realAttach) || seen[_x.id]) continue;
            if (t < _x.start || t > _x.end || _x.gated) continue;
            if (evt._offBuffIds && evt._offBuffIds.indexOf(_x.id) >= 0) continue;
            out.push(_x); seen[_x.id] = 1;
          }
          if (!evt.skipBuffs && window.Mech && TL.lateTrig) {
            TL.lateTrig(evt, _allBuffs, buffMap, out, Object.assign({}, _lateCtx, {
              attachFrom: _postAttachFrom, appliedFrom: _postAppliedFrom,
              realAttachOnly: true, deferNow: true,
            }));
          }
          return out;
        };
        // ★ J-121：段级协同补触发 —— `coopOverride:true` 把「这一段是协同」告诉 `TL.triggerBuffs`
        //   （与 `Engine.Damage.hit` 的 `_coopHit`、`TL.record` 的账本 `coop` 同一优先级）；
        //   `_segmentCoopOnly:true` 只放行 `onCoopHit` 条目 ⇒ 不重复开/延长本施放的非协同 buff。
        //   返回值 = 本段要用的生效列表：`base`（快照）+ **这次新开的 onCoopHit 窗** —— 同一施放里的后一段
        //   要吃前一段开的窗（`probWin` 的 P 由 `_coopHist` 现算，触发那一击自己 P=0 ⇒ 不吃自己新开的窗）。
        const _coopSegActive = function (base, t, evt) {
          if (evt.skipBuffs) return base;
          TL.triggerBuffs(Object.assign({}, evt, { coopOverride: true, _segmentCoopOnly: true }), _allBuffs, buffMap, _coopCtxOf());
          const out = base.slice();
          const seen = {};
          for (const _x of out) seen[_x.id] = 1;
          for (const _x of buffMap.values()) {
            if (!_x.onCoopHit || seen[_x.id]) continue;
            if (t < _x.start || t > _x.end || _x.gated) continue;
            if (evt._offBuffIds && evt._offBuffIds.indexOf(_x.id) >= 0) continue;
            out.push(_x); seen[_x.id] = 1;
          }
          return out;
        };
        // ★ J-117：同一技能内混合协同段与本体段（变11：3×16.9 协同 + 118.3 本体）。
        //   原技能代码、总 mult=169、hitSegs=4 均不变；只在结算处按 hitMults 拆成 4 次独立命中，
        //   以便前 3 段逐次触发 onCoopHit，且第 1 段不吃自己刚开的 p5b 概率窗。
        const _splitSegs = !!(sd && Array.isArray(sd.hitMults) && Array.isArray(sd.coopSegments) && sd.coopSegments.length);
        // parallel/p（C651）：主命中 hitAdds 后补判本事件新累积的 realAttach 附加。
        //   只活到主命中结束；后面的追加/派生命中不能借本事件旧账再开窗。
        _hitOpts.afterHitAdds = function (_activeBuffs) {
          if (window.Mech && TL.lateTrig) {
            TL.lateTrig(ev, _allBuffs, buffMap, _activeBuffs, Object.assign({}, _lateCtx, {
              realAttachOnly: true, deferNow: true,
            }));
          }
        };
        let r;
        if (_splitSegs) {
          const _coopSet = new Set(sd.coopSegments.map(Number));
          const _scale = (ev.mult != null && sd.mult > 0) ? (Number(ev.mult) / sd.mult) : 1;
          const _segCtx = _coopCtxOf();
          for (let _si = 0; _si < sd.hitMults.length; _si++) {
            const _isCoop = _coopSet.has(_si);
            if (_isCoop && _execOK && _moOK) {
              TL.triggerBuffs(Object.assign({}, ev, { coopOverride: true, _segmentCoopOnly: true }), _allBuffs, buffMap, _segCtx);
              for (const _sb of buffMap.values()) {
                if ((ev.t || 0) < _sb.start || (ev.t || 0) > _sb.end || _sb.gated) continue;
                if (ev._offBuffIds && ev._offBuffIds.indexOf(_sb.id) >= 0) continue;
                if (!nowActive.some(function (b) { return b.id === _sb.id; })) nowActive.push(_sb);
              }
            }
            const _base = _isCoop && ev.coopMult != null && ev.coopMult !== ""
              ? Number(ev.coopMult) : Number(sd.hitMults[_si]) * _scale;
            const _segOpts = Object.assign({}, _hitOpts, {
              coopOverride: _isCoop, segmentBase: _base, segmentAddOnce: _si === sd.hitMults.length - 1
            });
            const _sr = (_execOK && _moOK)
              ? Engine.Damage.hit(ev.chr, ev.skill, nowActive, whiteAtk, null, ev.times, _resUse, _segOpts)
              : { dmgVal: 0, mult: 0, atk: 0, dmgMult: 1, deepMult: 1, vulnMult: 1, finalMult: 1, critExp: 1, defF: 0, resF: 0, harm: true, blocked: true };
            TL.record(ledger, Object.assign({}, ev, { coopOverride: _isCoop }), sd, _sr, nowActive, targetState);
            const _lh = ledger.hits[ledger.hits.length - 1];
            _lh.coop = _isCoop;
            _lh.segmentIndex = _si;
            _lh.manual = { pre: _pre, flag: _flag };
            if (_isCoop) {
              _coopHist.push({ t: Number(ev.t) || 0, p: (CRIT_MODE === "crit") ? 1 : (Number(_sr && _sr.critRate) || 0), chr: chrCN(ev.chr) });
            }
            r = _sr;
          }
        } else {
          r = (_execOK && _moOK)
            ? Engine.Damage.hit(ev.chr, ev.skill, nowActive, whiteAtk, ev.mult, ev.times, _resUse, _hitOpts)
            : { dmgVal: 0, mult: 0, atk: 0, dmgMult: 1, deepMult: 1, vulnMult: 1, finalMult: 1, critExp: 1, defF: 0, resF: 0, harm: true, blocked: true };
          /* ★ C704：**响应派生技能不能当轴行直伤** —— `Engine.Damage.hit` 已把 `dmgVal` 置 0（所有通路），
             这里把原因写进本笔的 `detail`（`ledger.hits[].detail.respDerived`），UI 与账本据此提示。
             判据与 `TL.harmStep` 的倍率来源是**同一个字段**（`harmResp.respSkill`），不新造技能级标记。 */
          const _rDer = _respDerivedOf(ev.chr, sd);
          if (_rDer) { r.dmgVal = 0; r.oneHit = 0; r.respDerived = _rDer; }
          TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d
        }
        delete _hitOpts.afterHitAdds;
        // ★ parallel/heart（C688）：**在场角色真实正伤害后开 3 秒消费窗**（唯一入口）。
        //   判据：`dmgVal > 0`（真实正伤害，不是「声明了要造成伤害」）+ 非派生命中 + 非飞阙自己。
        //   固定秒桶的「每秒至多刷新 1 次」在 `_consumeArm` 里判；这里只负责把「这一拍真的打出伤害」交过去。
        if (_consumeSpecs.length && r && Number(r.dmgVal) > 0) _consumeArm(ev, Number(ev.t) || 0);
        // ★ v585（112 号 J-112）：协同命中入账（暴击率 = 本拍的 `critRate`；`CRIT_MODE="crit"` ⇒ 1）。
        //   位置 = 本拍命中**之后** ⇒ 本拍自己不参与自己的 `probWin`（Wu：本击不吃自己新开的窗）。
        //   ★ v589：随行记 `chr`（中文名）—— `probWinP` 按开窗者的 `instOf` 过滤，避免队友的协同暴击
        //     白抬本穿戴者那扇窗的概率（v582 时全库只有折枝一条 coop，这条泄漏结构上不可达；补齐同族后可达）。
        if (!_splitSegs && sd && sd.coop) {
          _coopHist.push({ t: Number(ev.t) || 0, p: (CRIT_MODE === "crit") ? 1 : (Number(r && r.critRate) || 0), chr: chrCN(ev.chr) });
        }
        ledger.hits[ledger.hits.length - 1].manual = { pre: _pre, flag: _flag };
        // ★ v387：【韶光】本次消耗了多少层（手填 or 自动）、消耗后池子里剩多少 —— 明细行可见
        if (_raSpend) ledger.hits[ledger.hits.length - 1].shgSpend = { use: _raSpend.use, manual: !!_raSpend.manual, pool: _raSpend.st.pool };
        // ★ v376 Q4：卡提希娅 C2 第二半 ——【effectSettleOnce】「下一次直接造成伤害后，附加 N 层 + 立刻结算 1 次（不消耗层数）」
        //   与 C6 的 `zone:"effectSettle"`（满层**再附加**才结算，在 TL.applyEffects 里）是两套窗口，互不干扰：
        //     · effectSettle   = 被动看层数（附加前已满 → 结算）
        //     · effectSettleOnce = 主动布防（施放某技能后挂上 → **下一击**直接伤害后消费一次，不看层数）
        //   口径：布防技能那一击自己**不消费**（原文是「下一次」）；结算前先按 `stacks` 追加层数（原文「附加3层…并立刻结算」）。
        (function (_so1) {
          const _own = chrCN(ev.chr);
          const _pend = _so1.pend.get(_own);
          // ① 先消费（上一击布防的）
          if (_pend && _tEv > _pend.t && r && r.dmgVal > 0 && !_isHarm) {
            const _pre2 = (targetState[_pend.effect] && targetState[_pend.effect].stacks) || 0;
            stackAdd(targetState, _pend.effect, _pend.stacks, _tEv, teamHasQX, _effCap, null, String(ev.chr || ""));
            //   ★ parallel/dotowner（C694）：这一笔的归属 = 本次事件施放者（原文「**自身**技能下一次直接造成伤害后…附加」）。
            const _st2 = (targetState[_pend.effect] && targetState[_pend.effect].stacks) || 0;
            appliedEffects.add(_pend.effect);
            // ★ v564（J-73 案例 C）：这一笔 `stacks` 层**也是**「队伍中的角色为目标附加【X效应】」——
            //   补上**逐事件附加账**，否则同一笔真实附加在两个触发面给出相反答案（v563 §2 表 P4 行）：
            //   `appliedEffects`（整场单调集 → `onAny:effect:` / `onEffect`）**看得见**，
            //   而 `when.effAny` / `when.applied` 读的 `_evAttach`（逐事件）**看不见** ⇒ 「附加【风蚀效应】后」类条件漏认。
            //   实测（v563 案例 C）：「链 2 `r1@1` 布防 → `a01@2` 消费」时目标真的到 3 层，但 `effAny` 窗口是空的；
            //   同一条条件换成技能自带 `applyEffect` 的附加就命中 ⇒ 引擎自己的口径不一致（与 v562 C607④ 同型）。
            //   归属 = 本次事件的施放者（C2 原文「**自身**技能下一次直接造成伤害后…附加 3 层」，附加者就是她自己）
            //   ⇒ `by` 写空串（= 施放者），与 `_applyTargetStep` 不写 `spec.by` 时的口径逐字相同。
            //   ⚠ 只补账、不改任何读取侧：`onAny` / `onEffect` 仍读整场单调集（那是另一批的口径）。
            if (Mech.attachPush) Mech.attachPush(_pend.effect, "");
            if (_st2 > 0) {
              const _lv2 = (CHARS[ev.chr] && CHARS[ev.chr].lv) || 90;
              const _bo2 = effBoostOf(nowActive, _pend.effect);
              const _d2 = effectHitDamage(_pend.effect, _st2, _lv2, null, null, _bo2, 0);
              pushEff(_d2, [{
                t: _tEv, name: _pend.effect, stacks: _st2, ticks: 1, dmg: _d2, boost: _bo2,
                settleOnce: true, settleBy: _pend.id, added: _pend.stacks, before: _pre2
              }], (ev.t || 0), ev.chr);
              // ★ v562（J-110 C2×C6 交互）：这一笔 `stacks` 层**也是**「队伍中的角色对目标再次附加【风蚀效应】」，
              //   所以 C6 的「满层再附加 → 立即结算一次」窗口（`zone:"effectSettle"`）**也要**在这里认——
              //   原文（`1409.json` mingzuo[5] 第二句）：「队伍中的角色对【风蚀效应】层数到达上限的目标再次附加
              //   【风蚀效应】时，立即结算一次【风蚀效应】」；C2 那一句（mingzuo[1]）自己只写「附加3层…并立刻结算1次」，
              //   两句独立成立 ⇒ 附加前已在上限时**两条都要结算**（各 1 次）。
              //   ★ 为什么以前只有 1 次：C2 的附加走的是这里（引擎侧、在 `TL.applyEffects` 之后），
              //   而 C6 的窗口判据长在 `TL.applyEffects` 里 ⇒ 结构性看不见（与 v540 §8②/v558 的「集意转移」同一类缺口）；
              //   反过来「技能自带 applyEffect 的那一笔」两个窗口都能看到（C607④ 用 r1 对拍证明引擎本来就这么算）。
              //   口径与 applyEffects 那条逐字同源：`settleWindowOf` + `effectMaxStacks` + `effectHitDamage`，
              //   层数取**附加前**（已在上限，与附加后同值），并不消耗层数（C2 原文「不消耗」）。
              const _cap2 = effectMaxStacks(_pend.effect, teamHasQX, _effCap);
              const _w2 = (_pre2 > 0 && _cap2 && _pre2 >= _cap2) ? settleWindowOf(nowActive, _pend.effect) : null;
              if (_w2) {
                const _d6 = effectHitDamage(_pend.effect, _pre2, _lv2, null, null, _bo2, 0);
                pushEff(_d6, [{
                  t: _tEv, name: _pend.effect, stacks: _pre2, ticks: 1, dmg: _d6, boost: _bo2,
                  settle: true, settleBy: _w2.id,
                }], (ev.t || 0), ev.chr);
              }
            }
            _so1.pend.delete(_own);
          }
          // ② 再布防（本击是布防技能 → 给「下一次」用）
          for (const _d of _so1.defs) {
            if (chrCN(_d.chr) !== _own) continue;
            if (!(_d.skills || []).some(function (c) { return String(c) === String(ev.skill); })) continue;
            if (!buffMap.has(_d.id)) continue;      // 三态「强制不触发」/ 链数不足 → 没挂上，不布防
            _so1.pend.set(_own, { id: _d.id, effect: _d.effect || "风蚀效应", stacks: Number(_d.stacks) || 3, t: _tEv });
          }
        })(_settleOnce);
        (function () {
          const _ts = {};
          for (const _k in targetState) {
            const _v = targetState[_k] || {};
            _ts[_k] = { stacks: _v.stacks || 0, until: _v.until || 0 };
          }
          ledger.hits[ledger.hits.length - 1].targetState = _ts;
        })();
        // 达妮娅 r02 消耗全部黯核 —★ v407：已搬进 DATA_STATES.达妮娅 ⑩ 条（phase:"after" + clear:["cores"]）
        // 心：步红尘 z04 消耗 100 应世心 / 临寰宇 z06 照世心耗尽
        //   ★ v408 迁移批 2b-2：已搬进 `DATA_STATES.心`（两条 `phase:"after"` + `clear`），引擎不再写这两行。
        // 清宵【天心空明】/ 3链【万物和鸣】/ 1&6链【巨阙灭迹】：
        //   ★ v397 迁移批 1：整段为 suoRes/luState 同期清理的旧内联，已物理删除 ——
        //   心识锁定落层、万物和鸣/清邪剑诀取层、巨阙灭迹追加 a9 命中全部由 DATA_STATES.清宵 的 post 规则求值。
        // 声明式「命中后」（B0 · v362 · Mech）：target / take / append / emit / log
        //   位置与旧内联「巨阙灭迹」那一块对齐（追加命中的 nowActive 快照、targetState 快照点必须一致）
        if (_mech.size && window.Mech) {
          // parallel/w：记录 post 前游标；post 的 target 步新写的附加由追加段窄晚判读取。
          _postAttachFrom = (window.Mech && Mech.attachLen) ? Mech.attachLen() : 0;
          _postAppliedFrom = ((_ap && _ap.appliedNow) || []).length;
          // ★ v525（J-95）：**本次事件里「真的造成了震谐伤害」的应答者**。
          //   归属：`TL.harmStep` 在处决（谐度破坏）里让每个 `harmResp` 角色各打一发响应，
          //   原文「队伍中的角色…造成震谐伤害时」的主语是**打伤害的那个人（应答者）**，不是处决者；
          //   故按 `details[].chr`（v525 起带）与 `dmg > 0` 取名单，`kind` 区分震谐/骇破。
          const _hk = (_hs.details || []).filter(function (d) { return d.harm && d.dmg > 0; }).map(function (d) { return d.kind; });
          const _hc = (_hs.details || []).filter(function (d) { return d.harm && d.dmg > 0 && d.kind === "震谐·干涉"; }).map(function (d) { return d.chr; });
          let _mp = Mech.post(_mech, ev, sd, _tEv, targetState, nowActive,
            { buffMap: buffMap, duet: duet, next: nextChrMap.get(ev), nextEvent: function (pattern) { return nextEventOf(ev, pattern); }, teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects, appliedNow: (_ap && _ap.appliedNow) || null, harmKinds: _hk, harmChrs: _hc, attachChrs: _attachByEff,
              // ★ parallel/ab（C664）：`after` 档的 `onfieldIs(self)` 判据来源（与 pre 同一份在场者）
              onfieldChr: _hitOpts.onfieldChr });
          // v374 B4：跨角色规则（rule.anyChr）—— 队友的命中也能驱动我的资源/目标状态（千咲·虚湮效应、嘉贝莉娜·余火）
          const _mpA = (Mech.postAny ? Mech.postAny(_mech, ev, sd, _tEv, targetState, nowActive,
            { buffMap: buffMap, duet: duet, next: nextChrMap.get(ev), nextEvent: function (pattern) { return nextEventOf(ev, pattern); }, teff: { hasQX: teamHasQX, cap: _effCap }, applied: appliedEffects, appliedNow: (_ap && _ap.appliedNow) || null, harmKinds: _hk, harmChrs: _hc, attachChrs: _attachByEff,
              onfieldChr: _hitOpts.onfieldChr }) : null);
          if (_mpA) {
            if (_mpA.mainLog && !(_mp && _mp.mainLog)) ledger.hits[ledger.hits.length - 1][_mpA.mainLog.key] = _mpA.mainLog.value;
            if (_mpA.appends && _mpA.appends.length) {
              if (!_mp) _mp = { appends: [] };
              _mp.appends = (_mp.appends || []).concat(_mpA.appends);
            }
          }
          // 主命中的账本字段（如爱弥斯的 aimMain）——必须写在 append 之前，索引才落在主命中上
          if (_mp && _mp.mainLog) {
            ledger.hits[ledger.hits.length - 1][_mp.mainLog.key] = _mp.mainLog.value;
          }
          if (_mp && _mp.appends) {
            for (const _ap2 of _mp.appends) {
              // v374：append.skill 允许写 null = 沿用本次命中的技能条（奥古斯塔 C6【怒霆】两段 100% 同型伤害）
              if (!_ap2.skill) _ap2.skill = ev.skill;
              // ★ v391 B12b：`append.by:"owner"` —— 这一击算声明者头上（跨角色协同，如莫特斐 C1）。
              //   白值/技能条/账本 chr 全用声明者；`_hitOpts` 是整条模拟共享对象，但 Mech 的
              //   hitAdds/modSets 都会校验 token.cn === chrCN(chr) → 不会把被触发者的乘区串过来。
              const _apKey = _ap2.byOwner ? _ap2.key : ev.chr;
              const _apWhite = _ap2.byOwner ? whiteAtkOf(_ap2.key) : whiteAtk;
              const _sdA = skillDef(_apKey, _ap2.skill);
              // logIdx = 每段自己记一条（旧「光翼共奏」的 hits[].aim.idx）；否则整条只记一次（清宵巨阙灭迹）
              const _apN = (_ap2.logIdx || _ap2.split) ? Math.max(1, _ap2.times | 0) : 1;
              const _apT = (_ap2.logIdx || _ap2.split) ? 1 : _ap2.times;
              for (let _apI = 0; _apI < _apN; _apI++) {
                // ★ v399：`append.isBase` → 把 append.mult 当基础倍率（吃倍率乘区），与旧内联
                //   `Object.assign({}, _hitOpts, {overrideIsBase:true})` 逐位等价
                const _apOpts = (_ap2.isBase || _ap2.coop)
                  ? Object.assign({}, _hitOpts,
                      _ap2.isBase ? { overrideIsBase: true } : null,
                      _ap2.coop ? { coop: true } : null)   // ★ v594（J-116）：段级协同，不污染共享的 _hitOpts
                  : _hitOpts;
                // ★ J-121：**段级协同补「事件级触发」** —— 追加段原先没有自己的事件，`TL.triggerBuffs` 只在
                //   本施放的主命中之前跑过一次（那时还不知道这几段是协同）⇒ `onCoopHit`（gtgzzq_p5b 攻击窗）
                //   永远开不了、`_coopHist`（`probWin` 的原料）也收不到这几段。
                //   现在：逐段（`split:true` 的每一段 = 一次独立命中）先补触发、再结算本段。
                //   `chr/skill` 用**本段的身份**（`_apKey` 认 `by:"owner"` 的声明者），与 `Engine.Damage.hit` 同源。
                const _apEv = Object.assign({}, ev, {
                  t: _tEv, chr: _apKey, skill: _ap2.skill, mechAppend: true, coop: !!_ap2.coop,
                });
                const _apBase = _appendSegActive(_ap2.buffs, _tEv, _apEv);
                const _apActive = _ap2.coop
                  ? _coopSegActive(_apBase, _tEv, _apEv)
                  : _apBase;
                const _rA = Engine.Damage.hit(_apKey, _ap2.skill, _apActive, _apWhite, _ap2.mult, _apT, 0, _apOpts);
                TL.record(ledger, { t: _tEv, chr: _apKey, skill: _ap2.skill, times: _apT, mechAppend: true, coop: !!_ap2.coop }, _sdA, _rA, _apActive, targetState);
                // ★ J-121：协同段的**暴击账**（`probWin` 原料）—— 位置 = 本段命中**之后**，本段自己不参与
                //   自己的 P（Wu 2026-12-04：本击不吃自己新开的窗）；同一施放的后一段会吃到前一段这一笔。
                if (_ap2.coop) {
                  _coopHist.push({ t: Number(_tEv) || 0, p: (CRIT_MODE === "crit") ? 1 : (Number(_rA && _rA.critRate) || 0), chr: chrCN(_apKey) });
                }
                const _lhA = ledger.hits[ledger.hits.length - 1];
                _lhA.mechAppend = true;
                if (_ap2.tag) _lhA.chainHit = { tag: _ap2.tag, i: _apI + 1, mult: (_rA && _rA.mult) };
                if (_ap2.log && _ap2.log.key) {
                  const _lv = Object.assign({}, _ap2.log.value);
                  if (_ap2.logIdx) _lv.idx = _apI + 1;
                  _lhA[_ap2.log.key] = _lv;
                }
              }
            }
          }
        }
        // ★ v378 B6 / v397：声明版资源快照进账本（旧代码 `if (zf) …` 那行已随 zf 一起删除）
        if (_mech.size && window.Mech && Mech.logView) {
          const _lv = Mech.logView(_mech, targetState, _tEv, (sd && (sd.code || sd.id)) || ev.skill, _resUse);
          if (_lv) ledger.hits[ledger.hits.length - 1][_lv.key] = _lv.value;
        }
        if (_hitOpts && _hitOpts.suoJinjie) ledger.hits[ledger.hits.length - 1].detail.suoPhase = "念劫";
        if (!_isHarm && _execOK && _tEv >= hg.lockUntil) {
          // ★ v422 批 5-1：段数改读 `sd.hitSegs`（= 数据侧 `hits.length`，由 `loadSkillsFor` 拷过来）。
          //   旧写法读 `sd.hits`，而运行时技能对象**从来没有 hits** → 恒 1 段。
          const _segs = (sd && sd.hitSegs > 0) ? sd.hitSegs : 1;
          const _cHarm = CHARS[ev.chr] || {};
          const _eff = (_tEv < hg.fieldUntil ? (1 + hg.fieldBoost) : 1) * (_cHarm.harmGain > 0 ? _cHarm.harmGain : 1);
          hg.v = Math.min(HARM_GAUGE.max, hg.v + (approxOn("harm_gain") ? HARM_GAUGE.gain : 0) * Math.max(1, _segs) * _eff);
          if (hg.v > hg.peak) hg.peak = hg.v;
        }
        {
          const _lh = ledger.hits[ledger.hits.length - 1];
          _lh.hg = { v: Math.round(hg.v * 10) / 10, before: Math.round(_hgBefore * 10) / 10, max: HARM_GAUGE.max, exec: hg.exec, blocked: !_execOK, why: _hgWhy };
        }
        if (_moLive) {
          const _lhM = ledger.hits[ledger.hits.length - 1];
          const _mv2 = _moView() || { mode: "基准", jing: 0, xiang: 0, wideUntil: -1 };
          _lhM.mo = {
            mode: _mv2.mode, jing: Math.round(_mv2.jing), xiang: Math.round(_mv2.xiang),
            jingBefore: Math.round(_moJingBefore), xiangBefore: Math.round(_moXiangBefore),
            wideUntil: _mv2.wideUntil, blocked: !_moOK, why: _moWhy
          };
        }
        // ---- ★ v387：同一次施放产出多段伤害（今汐「惊龙破空」= 熠日 + 炳星）----
        //   原文（1304.json skill[2] 共鸣回路·万物一心）：
        //     「共鸣技能替换为共鸣技能惊龙破空，形成【熠日】攻击目标，并在短暂时间后引爆【炳星】」
        //   → 同一次施放的两段；数据侧 `e42.attach = [{skill:"e41", delay:0.2}]`（只加字段，
        //     e41/e42 两条技能都保留 → onlySkills:["e41"] / ["e42"] 照旧各自可引用）。
        //   轴里只写 e42 一行就产出两段；若轴里已经手写了这次施放的 e41（同一手：|Δt| ≤ 1.0s），
        //     本段不重复追加（原文「短暂时间后引爆炳星」，同一手的熠日/炳星必然在 1 秒内 ——
        //     今汐输出轴卡里手写的那一手实测在 e42 前 0.6 秒）。
        //   口径：追加命中吃同一个 nowActive（乘区照算）、不吃资源层（e41 没有 resPerPoint），
        //     偏谐槽仍按主命中那一次累积（不在本段另加，保守）。
        if (sd.attach && sd.attach.length) {
          for (const _at of sd.attach) {
            const _atSid = String(_at.skill || "");
            const _atSd = skillDef(ev.chr, _atSid);
            if (!_atSd || _atSd.id !== _atSid) continue;                     // 数据里没有这条技能 → 不追加
            const _atT = _tEv + (Number(_at.delay) || 0);
            const _dup = fullAxis.some(function (r) {
              return !r.auto && chrSame(r.chr, ev.chr) && String(r.skill) === _atSid
                && Math.abs((Number(r.t) || 0) - _tEv) <= 1.0;
            });
            if (_dup) continue;                                             // 轴里手写过了 → 不双算
            const _rAt = Engine.Damage.hit(ev.chr, _atSid, nowActive, whiteAtk, null, 1, 0, _hitOpts);
            TL.record(ledger, { t: _atT, chr: ev.chr, skill: _atSid, times: 1, attachOf: String(ev.skill) }, _atSd, _rAt, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].attachedOf = String(ev.skill);
          }
        }
        // 爱弥斯·光翼共奏（震谐模态）：额外 5 段 / 星屑共振 10 段 / 每层震谐轨迹 +4% 倍率
        //   ★ v397 迁移批 1：aimState 旧内联（上面整段）已物理删除 —— 这段追加命中由
        //   DATA_STATES.爱弥斯 的 append 规则（logIdx:true，逐段记 hits[].aim）在 Mech.post 里产出。
        // 相里要1链：万方法则额外 6 个衍构模体，每个 8% 倍率（共鸣解放）
        //   ★ v385 B8补丁批 Q2：原文（1305.json mingzuo C1 / 官方 wiki 逐字一致）「额外生成 6 个衍构模体
        //   攻击目标，**伤害倍率为共鸣技能万方法则的 8%**」——「万方法则的倍率」被 C6 放大 76% 之后，
        //   这 6 段要跟着放大（用户 2026-11-17 判断「应该是随的」；appfeng 与官方 wiki 同文，未另有反例说明）。
        //   写法：基础倍率 = 万方法则**数据倍率** × 8%（= 638.2 × 8% = 51.056），
        //   再靠 `overrideIsBase` 让它吃到同一条技能上的倍率乘区 → 链 6 时 51.056 × 1.76 = 89.8586。
        //   链 0~5 没有倍率乘区 ⇒ 逐位不变（51.056）。
        // ★ v399 迁移批 2-2：相里要 C1【卓异的门生】的 6 段衍构模体**已搬进 DATA_STATES.相里要**
        //   （append e21 / times:6 + split / isBase:true / mult:"mainMult*0.08" / log.xly），
        //   旧内联（下面原来那 8 行 `for(_i<6)` + overrideIsBase）**已物理删除**。
        //   等价性 = 删前 `--legacy on --rows` 存档 vs 删后逐位比对（70 号 §3），实测 29 行 0 差异。
        // 额外命中类共鸣链（v223）：卡卡罗6 / 凌阳5 / 露西2 / 夏空6
        {
          // ★ v406：`_chE`（本角色链数）随漂湮 C5 一起删掉了 —— 这一族内联此后**没有任何链数判断**，
          //   链门槛全部落在声明侧的 `chainMin` 上。
          const _cnE = chrCN(ev.chr);
          // ★ v406：`_mkE(...)` 这个局部工具函数也一并删掉了 —— 它是「额外命中族」专用（等价于声明侧的
          //   `append` 原语：逐段独立命中 + `hits[].chainHit.tag` 取证）。最后一条用户是漂湮 C5，
          //   搬进 `DATA_STATES` 之后引擎里**再没有一处**手动追加命中 → 全库「额外命中族」内联 1 → **0 处**
          //   （26 号 §4.9 的临时闸门纪律从此只对历史批次有效，见 77 号 §2）。
          // ★ v391 B12b：卡卡罗 C6 / 凌阳 C5 / 吟霖 C6 / 鉴心 C6 / 莫特斐 C5 已从下面这一串内联
          //   `_mkE(...)` 搬到 data\机制-状态.js 的 DATA_STATES（同一套 append 原语，参数化），见 61 号报告。
          // ★ v383 B8：折枝 6 链【传移摹写】（1105.json mingzuo C6）——
          //   「施放共鸣技能【神来之笔】或共鸣技能【极意·神来之笔】时，会额外召唤一只【白鹤】，
          //     能造成等同于共鸣技能【神来之笔】**120%** 的伤害，此次伤害为普攻伤害。」
          //   → 追加 1 次独立命中：倍率 = 神来之笔(lv10) 298.22% × 120% = **357.864%**，走 e11 技能条（伤害类型=普攻 ✓）。
          //   旧实现是 BUFFS 里的 `zhe_c6_bh`（触发挂在 e01「以形写神」上、且乘的是 e01 本身 ×2.2）→ 本批删除该条目。
          // ★ v398 迁移批 2-1：折枝 C6 / 夏空 C6 / 珂莱塔 C3 三条 `_mkE(...)` 内联**已删除**，
          //   现由 data\机制-状态.js 的 DATA_STATES（`append` 原语）产出；等价性 = 删前 --rows 存档 vs 删后逐位比对（69 号 §3）。
          // ★ v404 迁移批 2a-1：露西 C2 的「脉冲干扰后追加 450% 衍射」也搬进 DATA_STATES.露西
          //   （append z21 / 450 / 触发 e11 / chainMin:2 / tag 逐字保留）。★ 注意这一族内联**从来没有
          //   legacyOn 闸门**，所以等价性用「删前 --legacy off --rows 存档 vs 删后同轴」+ 探针
          //   （`.jxai\tmp\b2a1\probe.mjs`，追加行只在 hits 里可见）证明，见 75 号报告 §2/§3。
          // ★ v375 B5：夏空 C6 的触发点是「夏空或合奏音影**进入音律独奏状态**时」（= 普攻第 4 段 a4 结束后），
          //   原来挂在 r01（共鸣解放）上，与原文不符 —— 原文（1407.json C6）：
          //   「夏空或合奏音影在进入音律独奏状态时可以对周围目标造成 220% 的气动伤害，该伤害视为共鸣解放伤害」
          //   倍率 220%、视为共鸣解放伤害 → 沿用 r01 这条 共鸣解放 技能条（伤害类型/施放类型都对）
          //   ★ v398：已搬进 DATA_STATES.夏空（append r01 / 220 / 触发 a4）。
          // 菲比6链：召唤镜之环时附带一次重击星辉（独立 hit，不消耗福音、不视为重击）
          //   ★ v398 迁移批 2-1：**已搬进 DATA_STATES.菲比**（append z21，倍率不覆盖），旧内联这一行已删除。
          //   她在 LEGACY_GONE 里（旧内联主体早已删），等价性由「删前存档 vs 删后逐位比对」证明（69 号 §3.1）。
          // 珂莱塔3链：施放延奏致辞后额外一次 1032.18% 冷凝攻击
          //   ★ v398：已搬进 DATA_STATES.珂莱塔（append 延1 / 1032.18 / 触发 延1）。
          // ★ v406 迁移批 2a-3：漂泊者-湮灭 C5【万物寂听】的旧内联**已物理删除**（它是这一族最后一条
          //   `_mkE(...)`，引擎「额外命中族」至此清零）。原文（1604.json mingzuo C5 逐字）：
          //   「处于【暗涌】状态时**第5段普攻**可额外造成一次湮灭伤害，此次伤害为**第5段普攻伤害的50%**。」
          //   ★ 旧内联**写错了触发技能**：写的是 `a5`（常态·第五段伤害 188.88%），但【暗涌】状态下普攻被
          //     替换为强化普攻（a6~a10），第 5 段是 **a10（暗流·普攻第五段 228.15%）** —— `a5` 在暗涌里根本打不出来。
          //     倍率也错：内联写 50（= 50% of ATK 的绝对值），按原文口径应为 a10 倍率的 50% = **114.075%**
          //     （与折枝 C6「神来之笔 ×120% = 357.864%」同一读法）。
          //   → 现由 `data\机制-状态.js` 的 `DATA_STATES.漂泊者-湮灭` 产出：`when.skills:["a10"]` + `chainMin:5`
          //     + **`gate:{res:"anyong",min:1}`（暗涌状态门，由 z11 灭音写入）** + `append{skill:null,mult:"228.15*0.5"}`。
          //   逐行归因见 `机制交流\77-迁移批2a-3报告.md`。
          // 丽贝卡6链 / 仇远6链
          //   ★ v399 迁移批 2-2：这两条 `_mkE(...)` 内联**已删除**，现由 data\机制-状态.js 产出 ——
          //     丽贝卡 C6 → DATA_STATES.丽贝卡（append z31/z41 +900%）；仇远 C6 → DATA_STATES.仇远
          //     （append 600%，触发点**照抄旧内联的 `变1`**，⚠ 仇远技能库里没有这个 id → 与旧实现一样不触发，
          //      缺陷与建议处置见 70 号 §5）。等价性 = 删前存档 vs 删后逐位比对，实测 0 差异。
          // ★ v377：弗洛洛 C6【重世幻象·赫卡忒】216.42% 从引擎内联搬进声明
          //   data\机制-状态.js → DATA_STATES.弗洛洛 的 `append` 规则（触发技能 a21/e11、追加条 a31 = 声骸技能·湮灭）。
          //   旧内联写的是「按 r1 触发近似」：触发点错（原文是施放亡与死的乐章/永不消逝的梦呓期间）、
          //   伤害条也错（借 r1 = 共鸣解放，原文「本次伤害为声骸技能伤害」）。原文与实现见 46 号报告。
          // 白芷4链的额外 2 段由 expandAuto 的频隙回响时间表统一排，不在此处重复加
          // 技能自带护盾 → 给后续 hit 一个可失效的 shield 状态
          //   ★ v417 迁移批 4-3：唯一来源 `DATA_SHIELD_GRANT`（技能级 `shield` 字段已删除）；时长/是否队伍
          //     都读表里的 `dur` / `team`（以前这张表只给秒数、队伍写死 `scope:"team"`）。
          const _sg = shieldSpecOf(ev.chr, ev.skill);
          if (_sg) {
            // ★ 判据口径（本批未改，已登记）：`requires:"shield"`（景燃 4 链 / 桃祈 6 链）读的是
            //   `Engine.Damage.hit` 里的队伍级 `activeStates`，**不区分是谁的护盾** —— 所以 `team:false`
            //   的条目（尤诺/桃祈/鉴心的自身护盾）今天一样会点亮队友的判据。表里照样写 `team`，
            //   因为它是原文事实（谁获得护盾），要接「只算自己的」是另一条口径（89 号 §5-Q3）。
            buffMap.set("auto_shield_" + _cnE, {
              id: "auto_shield_" + _cnE, name: _cnE + "·技能护盾(" + _sg.dur + "s)",
              zone: "utility", state: "shield", value: 0, start: (ev.t || 0), end: (ev.t || 0) + _sg.dur,
              scope: _sg.team ? "team" : "self", who: _cnE
            });
          }
        }
        // ★ v489（112 号 J-2；经理 2026-11-24 23:45 裁决 A）：**护盾事件的唯一派发点**
        //   位置选在这里的理由（经理硬约束 ① 的「先后关系」）：本行之前 ——
        //     ① 盾已写入：`shieldState.amount / until / source`（自身盾 html:8822~8826 / 技能盾 html:8892~8897）
        //        且 `applyShieldSets(t)` 已被调用（荣斗/冥途的层数也吃到了这一次事件）；
        //     ② `auto_shield_<角色>` 条目已写进 `buffMap`（= 上一段的 `if (_sg)`）。
        //   ⇒ 规则里的 `res` / `if` / `hasBuff(...)` 读到的都是「这次盾之后」的状态。
        //   既有写入时序**一字未动**（`stackStep` 在 `triggerBuffs` 之后仍是 D149 的既有约定）。
        if (_shEvRecv) {
          if (window.Mech && _mech && _mech.size) {
            Mech.onShield(_mech, (ev.t || 0), _shEvRecv, sd, { buffMap: buffMap });
          }
          _shEvRecv = null;      // 一次性：本事件的盾只派发一次
        }
        // ★ v391 B12b：莫特斐 C1（浮翼狂想期间 · 队伍中登场角色施放共鸣技能 → 2 发加强音）
        //   与秋水 C3（穿雾额外 2 颗子弹）已搬到 data\机制-状态.js 的 DATA_STATES，
        //   走 `append.by:"owner"`（跨角色协同，算在莫特斐头上）+ `when.cast/stype` 触发词，
        //   引擎里不再有这两段角色名分支（原文与口径见 61 号报告）。
        // ---- ★ v385 B8补丁批 Q1：相里要 延奏【链式】的跨角色追击 ----
        //   原文（1305.json 延奏技能·链式 / 官方 wiki 逐字一致）：
        //   「下一位登场角色【普攻】命中目标时，相里要将攻击目标，造成相里要 237.63% 攻击的导电伤害，
        //     持续 8 秒，每 2 秒可触发 1 次，最多可触发 3 次。」
        //   口径（逐条对着原文）：
        //     · 触发者 = 施放延奏时记下的「下一位登场角色」（xlyLo.next，来自 nextChrMap），不是任意队友；
        //     · 触发动作 = **施放类型普攻**命中（`castTypes ∪ 伤害类型` 里的「普攻」）——神来之笔那类
        //       「共鸣技能施放、普攻伤害」的技能不算（原文限定的是普攻这个动作）；
        //     · 伤害算在**相里要**头上：他的白值与他的增伤/双暴（Engine.Damage.hit 传相里要）；
        //       5 链「延奏技能链式伤害倍率+222%」挂在 onlySkills:["延1"]，所以追击自动 ×3.22
        //       （走 overrideIsBase：把 237.63 当基础倍率，乘区照算）；
        //     · 8 秒窗 + 2 秒 ICD + 最多 3 次，全部由数据 `延1.chase` 给；协同/后台命中（ev.auto）不触发。
        if (xlyLo && xlyLo.n < xlyLo.max && !ev.auto && !ev.consumeTick && !ev.seqTick && xlyLo.next && chrSame(ev.chr, xlyLo.next)
          && _tEv <= xlyLo.until && (_tEv - xlyLo.last) >= xlyLo.icd) {
          const _ctsL = (sd.castTypes && sd.castTypes.length) ? sd.castTypes : (sd.types || [sd.type]);
          if (_ctsL.indexOf(xlyLo.def.cast || "普攻") >= 0) {
            xlyLo.n += 1;
            xlyLo.last = _tEv;
            const _sdL = skillDef(xlyLo.key, xlyLo.sid);
            const _rL = Engine.Damage.hit(xlyLo.key, xlyLo.sid, nowActive, whiteAtkOf(xlyLo.key), xlyLo.mult, 1, 0,
              Object.assign({}, _hitOpts, { overrideIsBase: true }));
            TL.record(ledger, { t: _tEv, chr: xlyLo.key, skill: xlyLo.sid, times: 1, chainHit: true }, _sdL, _rL, nowActive, targetState);
            ledger.hits[ledger.hits.length - 1].chainHit = { tag: xlyLo.tag, i: xlyLo.n, mult: xlyLo.mult, by: chrCN(ev.chr) };
          }
        }
        // ---- 【同奏】/【响应同奏】（官方原文见上方 DUET 注释）----
        if (duet && !ev.auto && !ev.consumeTick && !ev.seqTick) {
          // ★ v598（112 号 J-129）：**本行是「切人后 0.3 秒内」的手写延1** —— 派发 `duetOnSwitch`
          //   交给它的「真实同奏」门票（`handOutro`）。为什么必须由这一行派：
          //     · 切换那一拍的**代施实例**已被 0.3 秒去重吃掉（否则同一次施放会算两遍）；
          //     · 本行自己的 `duetOnSwitch` 读到 `hadDuet=false`（切换时 `duet.hold` 已删）；
          //     · 静态 `expandAuto` 的 `auto.gate`（`noSwitch`）判「r01 与延1 之间隔着那一拍切人」失败。
          //   ⇒ 三处都不派 = 0 道。门票只对**门关的那一次**有效：消费即删（一行只派一次）。
          //   时刻表与另两条臂共用 `planAutoSummons`（窗口锚 = 本行自己的时刻 `t0`，触发源 = 其后的手写行）。
          const _ho = duet.handOutro ? duet.handOutro.get(ev) : null;
          if (_ho) {
            duet.handOutro.delete(ev);
            _autoSummonArm(ev, _ho.chr, _ho.skill, _ho.t, chrCN(_ho.chr) + "·手写延1（切人同奏）");
          }
          const _cn = chrCN(ev.chr);
          // ★ v416 迁移批 4-2（D4 去名）：**同奏前置状态**由数据声明（`DATA_DUET.chars[<谁>].pendingOn/
          //   pendingFlag/clearPendingOnGain`）—— 旧内联是「谁施放变1/变2/变3 就置条标志位」，角色名写死在引擎里。
          const _dcn = DUET.chars[_cn] || {};
          if (_dcn.pendingOn && _dcn.pendingFlag && _dcn.pendingOn.indexOf(String(ev.skill)) >= 0) duet[_dcn.pendingFlag] = true;
          const _gain = DUET.gainOn[_cn] || (DUET.gainCond[_cn] && (!_dcn.pendingFlag || duet[_dcn.pendingFlag]) ? DUET.gainCond[_cn] : null);
          const _icdUntil = duet.icd.get(ev.chr) || -1;
          // ★ v384 B9：原文「施放惊龙破空后获得同奏，每25秒内只能获得一次」+「同奏持续时间 5 秒」
          //   → 持有窗口 = 5 秒（DUET.holdDur），获取冷却 = 按角色（今汐 25 秒，DUET.icd）。
          //   旧写法把两者合成一个 25 秒 hold，导致「同奏能挂 25 秒」——与原文不符。
          if (_gain && _gain.indexOf(String(ev.skill)) >= 0 && (ev.t || 0) >= _icdUntil
            && !duetHolder(duet, ev.chr, ev.t || 0)) {
            // ★ v416：拿到同奏的那一刻清掉「前置状态」（旧内联按角色名清同一标志位）
            if (_dcn.pendingFlag && _dcn.clearPendingOnGain !== false) duet[_dcn.pendingFlag] = false;
            duet.hold.set(ev.chr, (ev.t || 0) + DUET.holdDur);
            if ((DUET.icd[_cn] || 0) > 0) duet.icd.set(ev.chr, (ev.t || 0) + DUET.icd[_cn]);
            duet.fired++;
            // 门槛（v420）：获得【同奏】的那一刻 → 心 C4 第 2 条（全队全属性 +20%/30s）
            for (const _gh of _gatesAt("gain", { skill: ev.skill })) _gateBuff(_gh, duet, buffMap, ev.t || 0, nextChrMap.get(ev));
          }
          // 门槛（v420）：拥有者施放技能时 → 锁暝 C3（变1/变2 额外 1 层，25 秒一次）/ C2（延1 给下一位爆伤）
          //   ★ 位置照旧内联：在「切人解析」之前（同一次事件里「自己叠的层」先于「响应同奏给的层」）
          for (const _gh of _gatesAt("cast", { who: ev.chr, skill: ev.skill })) {
            const _g = _gh.g;
            if (_g.icd) {
              const _until = duet.gateIcd.get(_g.id);
              if (_until != null && (ev.t || 0) < _until) continue;
              duet.gateIcd.set(_g.id, (ev.t || 0) + (Number(_g.icd) || 0));
            }
            if (_g.stackAdd) _gateStack(duet, ev.t || 0, _g.stackAdd, _g.provide ? _gh.s.cn : null);
            _gateBuff(_gh, duet, buffMap, ev.t || 0, nextChrMap.get(ev));
          }
          // ★ v387：切人信号识别（修 57 号 §8-Q2「引擎识别不到今汐的延奏」）
          //   ① 变奏技能（branch = 变奏技能）：登场方施放变奏（既有口径，未改）
          //   ② 延奏技能（延*，含倍率 0 的延奏）：原文「拥有【同奏】时，切换其他角色时，登场角色将施放自身
          //      变奏技能，持有者则施放自身延奏技能」→ **延奏本身就是一次切人信号**；
          //      旧实现只认 ①，延奏这条完全没走。
          //   ③ 同奏持有者离场：持有同奏时，任何角色登场（本行 chr ≠ 上一条 chr）都算一次切人
          //      —— 预设轴里今汐 13.8s 拿到同奏、15.4s 折枝登场（轴上没有「今汐 延1」这一行）走这条。
          const _isVarEv = sd.branch === "变奏技能";
          const _isYanEv = isOutroSkill(sd);
          const _holderLeft = !!prevChr && !chrSame(prevChr, ev.chr) && duetHolder(duet, prevChr, _tEv);
          if (_isVarEv || _isYanEv || _holderLeft) {
            let _swPrev = prevChr, _swNext = ev.chr;
            if (!_isVarEv && _isYanEv) { _swPrev = ev.chr; _swNext = nextChrMap.get(ev) || null; }
            const sw = (_swPrev && _swNext)
              ? duetOnSwitch(duet, _swPrev, _swNext, _tEv, axis, duetStacksCap)
              : { extra: null, responded: false };
            if (sw.extra) {
              const _sd2 = skillDef(sw.extra.chr, sw.extra.skill);
              const _m2 = Number(_sd2.mult) || 0;
              // 延奏【驭时】→ 打开资源获取间隔窗口（FEATURES.resAuto 关闭时是空操作）
              resAutoOnCast(sw.extra.chr, sw.extra.skill, _tEv);
              duet.outros.push({ t: _tEv, chr: chrCN(sw.extra.chr), skill: sw.extra.skill, mult: _m2, hit: _m2 > 0 });
              // 有倍率的延奏生成命中；倍率 0 的延奏（今汐【驭时】/锁暝等）只记「施放」+ 开窗口，不产生 0 伤害行
              if (_m2 > 0) {
                const _na2 = [...buffMap.values()].filter(function (b) { return (ev.t || 0) >= b.start && (ev.t || 0) <= b.end && !(ev._offBuffIds && ev._offBuffIds.indexOf(b.id) >= 0); });
                const _r2 = Engine.Damage.hit(sw.extra.chr, sw.extra.skill, _na2, whiteAtkOf(sw.extra.chr), null, 1, 0, _hitOpts);
                const _ev2 = { t: ev.t || 0, chr: sw.extra.chr, skill: sw.extra.skill, times: 1, duet: true };
                TL.record(ledger, _ev2, _sd2, _r2, _na2, targetState);
                ledger.hits[ledger.hits.length - 1].duetOutro = true;
                duet.extraDmg += _r2.dmgVal;
              }
              // ★ v597（112 号 J-115b）：**代施延1 的 `auto` 派生**（锁暝【凄雨瘴雷】→ 雷痕 `r02`）。
              //   静态 `expandAuto` 只看得见手写轴行，看不到 `duetOnSwitch` 在这一拍才生成的延1
              //   ⇒ 这条路上雷痕结构性 0 道。这里用**真实** `sw.hadDuet`（切换前持有同奏）当门槛，
              //   正对原文「施放延奏技能时，**若锁暝拥有同奏**，队伍中在场角色造成伤害时，会召唤雷痕」；
              //   时刻表与手动臂共用 `planAutoSummons`（同一份代码 ⇒ 两条臂的召唤时刻逐位相同），
              //   再按 t 插回**同一遍**遍历的队列（`spliceRuntimeEvents`，见其注释）。
              //   触发源 = 后续**手写轴行**；`auto` 派生不触发自己（原文「雷痕造成的伤害不会触发该效果」）。
              if (sw.hadDuet && _sd2 && _sd2.auto && _sd2.auto.times) {
                _autoSummonArm(ev, sw.extra.chr, sw.extra.skill, _tEv, chrCN(sw.extra.chr) + "·代施延1");
              }
            }
            // ★ v598（112 号 J-129）：去重窗内的手写延1 收到「真实同奏」门票 —— 在这里**只登记**，
            //   派发交给那条手写行自己的主循环分支（`duet.handOutro`）；两处都派会变成 12 道。
            if (sw.handOutro && duet.handOutro) duet.handOutro.set(sw.handOutro.row, sw.handOutro);
            if (sw.responded) {
              duet.since = ev.t || 0;
              // 门槛（v420）：响应【同奏】的那一刻 → 心 C4 第 3 条（+20%/30s）/ 心 C6（额外 1 层）
              //   ★ 顺序照旧内联：先写 buff（链 4），再叠层（链 6）
              for (const _gh of _gatesAt("respond", { skill: ev.skill })) {
                if (_gh.g.stackAdd) _gateStack(duet, ev.t || 0, _gh.g.stackAdd);
                _gateBuff(_gh, duet, buffMap, ev.t || 0, nextChrMap.get(ev));
              }
            }
          }
          if (duet.stacks > 0 && (ev.t || 0) > duet.until) duet.stacks = 0;
          if (duet.stacks > 0 && duetRespChrs.length) {
            // 每层收益倍率（v420：`DATA_DUET.gates` 的 `on:"perStack"`，旧内联是 `suoChain>=6 ? ×1.5`）
            const _per = _duetPer;
            buffMap.set("duet_gain", {
              id: "duet_gain", name: "同奏增益×" + duet.stacks, zone: "final",
              value: _per * duet.stacks, start: (duet.since != null ? duet.since : (ev.t || 0)), end: duet.until,
              forChr: duetRespChrs, scope: "team", who: "同奏", desc: "仅可响应同奏的角色获得：每层+" + (_per * 100).toFixed(1) + "%最终伤害"
            });
            // 门槛（v420）：'stacks' 作用点 —— 心 C1（诸相同奏 +10%/层，条件不成立时撤销）/ C3（万阙垂天爆伤）
            for (let _gi = 0; _gi < DUET_GATES.length; _gi++) {
              const _g = DUET_GATES[_gi];
              if (!_g || _g.on !== "stacks") continue;
              const _s = _gateMatch(_g, { stacksActive: true, skill: ev.skill });
              if (_s) _gateBuff({ g: _g, s: _s }, duet, buffMap, ev.t || 0, nextChrMap.get(ev));
              else if (_g.offOnFail && _g.buff && _g.buff.id) buffMap.delete(_g.buff.id);
            }
          } else if (buffMap.has("duet_gain")) buffMap.delete("duet_gain");
          prevChr = ev.chr;
        }
        // ★ v542（J-109）：【聚爆轨迹】叠加 —— 位置见 `Mech.trail` 的注释：
        //   本事件所有规则（pre/post）与 `TL.applyEffects` 都跑完了，`_evAttach` 也还在；
        //   写完之后才轮到下面的 S2 转火清零（轨迹属于当前这只怪，转火即清）。
        if (_mech.size && window.Mech && Mech.trail) {
          const _tOut = Mech.trail(_mech, ev, (ev.t || 0), targetState,
            { evFrom: _trailEv, apFrom: _trailAp, appliedNow: (_ap && _ap.appliedNow) || null, applied: appliedEffects });
          if (_tOut) for (const _rT of _tOut) _trailLog.push(_rT);
          _trailEv = (window.Mech && Mech.attachLen) ? Mech.attachLen() : 0;
          _trailAp = ((_ap && _ap.appliedNow) || []).length;
        }
        // ★ parallel/suisiui（C697）：**本行结算完之后**才起算【飞仙演舞】的排程 ——
        //   位置理由：延奏那一拍的 `Mech.pre` 规则已经写完 `res.xwStart/xwUntil/xwGen/xwDone`
        //   （数据侧「入【仙游碧落】」规则），此刻读到的就是本行落定的状态；`spliceRuntimeEvents`
        //   再把第一跳插回**同一遍**遍历的队列。
        if (_seqSpecs.length) _seqArm(ev, Number(ev.t) || 0);
        /* ★ v497（J-8 批2 · 112 号 §1.8）：**`defeat` 事件的唯一派发点**
           ------------------------------------------------------------
           为什么挂在「每个事件末尾」而不是扣血那一刻：扣血发生在本事件里的任意一条伤害上
             （`TL.record` 6 个调用点 + `pushEff` 6 个调用点），而它们都在**模块作用域**、
             拿不到本场模拟的 `Mech` 状态表（`_mech` 是 `runSimulation` 的局部量）。所以：
             · `Mon.absorb`（唯一扣血出处）只负责记账 + 把 defeat 塞进 `Mon.pending()`；
             · 这里是**唯一**消费点 ⇒ 规则里读到的 `res` / `target` / `hasBuff` 都是「本事件全部
               伤害结算完之后」的状态（与 v489 护盾派发点同一条口径：事件已落定再派发）。
           时序：`_steps` 拿到的 `t` = **击败时刻**（可能早于 `ev.t`，例如 DOT 跳伤回溯到本跳时刻），
             所以「获得 X 持续 N 秒」的窗口从击败那一刻起算，不是从事件末尾起算。
           默认态（`hp = Infinity`）`Mon.pending()` 恒空 ⇒ 本段是空操作，现有卡一位不动。 */
        if (window.Mon && Mon.pending) {
          const _kills = Mon.pending();
          if (_kills.length) {
            if (window.Mech && _mech && _mech.size && Mech.onDefeat) {
              Mech.onDefeat(_mech, _kills, targetState, { buffMap: buffMap, offIds: ev._offBuffIds });   // v501（J-70）
            }
            // ★ v551（J-109）：C2「敌人被击败时立即按【聚爆效应】层数上限引爆」——
            //   位置：**defeat 派发之后**（角色规则读到的状态一字不改）、**S2 转火清零之前**
            //   （`targetState` 还是被击败那只怪的）。伤害走效应账（`pushEff`）⇒ 不会再生 defeat、不碰下一目标。
            if (window.Mech && _mech && _mech.size && Mech.burstOnKill) {
              const _bkT = Number((_kills[0] && _kills[0].t) || ev.t || 0);
              const _bkOut = Mech.burstOnKill(_mech, _kills, _bkT, targetState, nowActive,
                { teff: { hasQX: teamHasQX, cap: _effCap }, mods: _effMods });
              if (_bkOut) pushEff(_bkOut.dmg, _bkOut.details, _bkT, ev.chr);
            }
            Mon.clearPending();
          }
        }
        /* ★ v498（J-8 批3 · 决策 D3 = **S2 转火清零**）：**唯一的转火 hook**
           ------------------------------------------------------------
           为什么在这里：扣血/转火发生在 `Mon`（模块作用域），拿不到本场的 `targetState` 与 `hg`；
           所以 `Mon` 只把「A 死 → 下标前移到 B」记进 `Mon.takeSwitches()`，这里每事件末尾消费一次：
             · `targetState` 的**每个效应条目整条删掉**（层数 / until / 偏移一起清，不留半条）——
               口径：层数只属于「当前那只怪」，A 的狡痕/干涉/霜渐不能白送给 B（v458 §3.6 S2）；
             · `hg.v = 0`（偏谐值槽是目标级共享的，A 的槽不能替 B 攒 —— v458 §3.7 的同一条口径）。
           时序：先派发 `defeat`（规则读到的还是 A 活着时的状态），再清 —— 与「击败发生在转火之前」一致。
           粒度近似（照实登记）：本事件内**已经结算完**，下一事件的命中看不到 A 的层数；
             同一事件里转火之后的后续命中仍看得见（≤ 1 个事件的近似，见报告 §5）。
           默认态：单怪 / 无限血 ⇒ `takeSwitches()` 恒空 ⇒ 本段是空操作，现有卡一位不动。 */
        if (window.Mon && Mon.takeSwitches) {
          const _sw = Mon.takeSwitches();
          if (_sw.length) {
            let _cn = 0;
            for (const _k in targetState) {
              if (Object.prototype.hasOwnProperty.call(targetState, _k)) { delete targetState[_k]; _cn++; }
            }
            const _hgBak = hg.v;
            hg.v = 0;
            if (window.Mech && Mech.syncTargetScoped) Mech.syncTargetScoped(_mech);
            // 旁路账里留一条证据（「真的清了」而不是「看起来清了」）——不进任何数字
            MON_EVENTS.push({ kind: "clear", t: ev.t, switches: _sw.length, stacks: _cn, hgFrom: _hgBak });
            if (MON_EVENTS.length > MON_EVENT_CAP) MON_EVENTS.shift();
          }
        }
      }
      // ★ lane-ev1：轴末尾之后还剩的事件行（事件是轴的最后几行时）—— 补派一次，保证「轴里的每一条事件都发生过」。
      //   派完之后清时间线：模拟外的模态读点（面板 / 覆盖率 / 单技能预览）必须回到配置口径，
      //   不许带着「上一场第 12 秒切成了声骸」这种幽灵状态（`modeOfChr` 的第二参才是时间线口径）。
      while (_evIdx < _evRows.length) _fireEvent(_evRows[_evIdx++]);
      modeTLEnd();
      if (_mech.size && window.Mech && Mech.syncTargetScoped) Mech.syncTargetScoped(_mech);
      const endT = fullAxis.length ? fullAxis[fullAxis.length - 1].t : 0;
      const duration = endT - (ledger.startT ?? 0);
      // ★ v410 迁移批 3b：诊断视图 ——「本轮延1 把加深发给了谁」直接读生效 buff 表的 id 前缀。
      //   此前读的是引擎里的 `aimDeep` / `dyNext` 两个 Map（已随内联物理删除）；
      //   现在 buff 的 id 由声明里的模板决定（`aim_mode_{forChr}` / `da_yy_jx_{forChr}`），账本本身就是唯一真身。
      function _aimTargets() {
        return [...buffMap.keys()].filter(function (k) { return k.indexOf("aim_mode_") === 0; })
          .map(function (k) { return k.slice("aim_mode_".length); });
      }
      function _dyTargets() {
        return [...buffMap.keys()].filter(function (k) { return k.indexOf("da_yy_jx_") === 0; })
          .map(function (k) { return k.slice("da_yy_jx_".length); });
      }
      // ★ v596（J-126）：模拟结束复位「本拍在场者」—— 模拟外的调用（面板诊断 / 覆盖率 / 单技能预览）
      //   读到 `undefined` ⇒ `Engine.Buff.presenceYes` 退回旧口径（不卡 presence），不会带着上一场的残留值。
      if (TL.setOnfield) TL.setOnfield(undefined);
      return {
        hits: ledger.hits, cum: ledger.cum, cumSeries: ledger.cumSeries, duration: Math.max(0.001, duration), startT: ledger.startT, buffs: [...buffMap.values()], effTotal, effDetail,
        // ★ v542（J-109）：【聚爆轨迹】的增益账（`{t,name,stacks,add,cap,by,src}`）——只做取证，不进数字
        trails: _trailLog,
        // ★ parallel/heart（C688）：【敕令】自动消费的逐次账（`{t, chr, left}`）——只做取证，不进数字
        consumeLog: _consumeLog,
        // ★ v386 B10（白芷）：治疗量累计（按角色）—— 数据 `heal:{flat,lifePct}`（原文「固定值＋生命上限X%」），
        //   生命面板与 `scale:"life"` 完全同一条算式（含突破12%/声骸/增益 hpPct）。
        //   口径遵守 25 号 §8-D1：治疗**不进伤害、不进 KPI**，只提供事件/数值累计给测试与界面。
        healTotal: Object.fromEntries(HEAL_ACC),
        // v392：治疗跳数累计（白芷 延1 = 10 跳；缺 ticks 的瞬时治疗 = 1 跳）
        healJumps: Object.fromEntries(HEAL_JUMPS),
        // v382 星域三段递进 → ★ v415 泛化成「声明式场地」的只读视图（测试/诊断/UI 用）：
        //   `fields: { <场地id>: {stage, peak, start, until, chain, dur, opens, vars, endedBy} }`；
        //   队伍里没有该场地的归属角色 → 空对象（老写法返回 null，测试已同步改成 `fields["星域"]`）。
        fields: (window.Mech && Mech.fieldView) ? Mech.fieldView() : {},
        // B0 · v362：声明式角色的资源真身在 Mech 状态里 → 这里给一份只读视图，诊断面板/测试沿用旧字段名
        //   （B12 收口时统一改成通用的 mech:{<角色>:{...}} 字段，届时 qingState/qingRes 一起删）
        mech: _mech.size ? Object.fromEntries([..._mech].map(function (e) { return [e[0], Object.assign({}, e[1].res)]; })) : {},
        hg: { v: hg.v, peak: hg.peak, exec: hg.exec, blocked: hg.blocked, max: HARM_GAUGE.max, lockUntil: hg.lockUntil },   // 偏谐值槽终态
        // ★ parallel/hp（C677）：**队伍当前 HP 的只读视图**（`{<角色>: {now, max, pct}}`）。
        //   简单状态：仅供诊断/测试读取，不进 `ledger.cum` / `effTotal` / `hits[]`，也不进指纹。
        hp: (window.Mech && Mech.hpView) ? Mech.hpView() : {},
        /* ★ v497（J-8 批2）：**目标血量与击败事件的只读视图**（诊断面板 / 测试 / 报告都读这一份）
           `max`/`hp` 在默认态（无限血）时是 `Infinity`（`JSON.stringify` 会变成 `null`，
           所以测试里判「默认态」请用 `String(r.mon.max) === "Infinity"`，别用数字比较）。
           `book` = 两本账各扣了多少血（`hit` = 直伤 `TL.record`／`eff` = 效应 `pushEff`）；
           `kills` = 本场模拟派发过的 `defeat`（每只怪一生一条）；`events` = 旁路账明细（含 over）。
           口径：这三个都不进 `ledger.cum` / `effTotal` / `hits[]`（v458 §3.3 方案 ③）。 */
        mon: (function () {
          const _mx = targetHpMax();
          return {
            max: _mx, hp: (isFinite(_mx) ? monHpCur() : Infinity),
            lifePct: monLifePct(), dead: !!(curMon() && curMon().dead),
            book: Object.assign({}, MON_BOOK),
            kills: MON_EVENTS.filter(function (e) { return e.kind === "kill"; }),
            events: MON_EVENTS.slice(),
            // ★ v498（批 3）：多怪队列的终态视图（单怪/默认态：idx 0、mode 0、queue 空数组）
            idx: MON_IDX, mode: MON_MODE,
            queue: (Array.isArray(MON_QUEUE) ? MON_QUEUE : []).map(function (m) {
              const _m = monHpNorm(m && m.hp);
              const _c = Number(m && m.hpCur);
              return {
                monId: (m && m.monId) || "", name: (m && m.name) || "",
                hpMax: _m, hpCur: isFinite(_m) ? (isFinite(_c) ? _c : _m) : Infinity,
                dead: !!(m && m.dead), deadAt: (m && m.deadAt == null) ? null : m.deadAt,
              };
            }),
            switches: MON_EVENTS.filter(function (e) { return e.kind === "switch"; }),
            clears: MON_EVENTS.filter(function (e) { return e.kind === "clear"; }),
            overs: MON_EVENTS.filter(function (e) { return e.kind === "over"; }),
          };
        })(),
        // ★ v422 批 5-1：进战作用点实际触发次数 + 进战时刻表（测试断言用；不影响任何数字）
        combat: { at: _combatAt.slice(), enters: enterCount },
        jx: { layers: Math.max(0, Math.min(_jxCapLive, Number(((targetState["集谐·干涉"] || {}).stacks) || 0))), resp: jxRespCount, cap: _jxCapLive,
              state: (((targetState["集谐·干涉"] || {}).stacks) || 0), stateUntil: (((targetState["集谐·干涉"] || {}).until) || 0) },   // 集谐干涉：layers = 伤害所读（v596 起 = 目标实际层数，夹上限）；state = 目标状态实际层数
        aim: aimMode ? (function (_av) {
          return {
            mode: aimMode, targets: _aimTargets(),
            // ★ v547（J-109 · B1）：`trail` 改读**目标侧**计数器（【震谐轨迹】已迁到 targetState）；
            //   字段名不变（UI 行模板「震谐轨迹 <b>{trail}</b>/30（峰值 {peak}）」与既有测试/诊断照旧读它）。
            //   口径差异（有意）：多怪转火后，这里显示的是**当前目标**的层数（旧实现是爱弥斯身上的共享残留）。
            trail: Number((targetState["震谐轨迹"] || {}).stacks) || 0,
            peak: _av ? _av.peak : 0,
            extra: _av ? _av.extra : 0,
            star: _av ? (endT < _av.starUntil) : false
          };
        })(_aimView()) : null,   // 爱弥斯共鸣模态 / 震谐轨迹
        mo: (function () {
          const _mv = _moView();
          if (!_mv) return null;
          return { mode: _mv.mode, jing: Math.round(_mv.jing), xiang: Math.round(_mv.xiang), z11: _mv.z11, z21: _mv.z21, blocked: _mv.blocked, wideUntil: _mv.wideUntil, interfere: !!targetState["干涉标记"] };
        })(),   // 莫宁资源终态
        dy: dyMode ? { mode: dyMode, targets: _dyTargets() } : null,   // 达妮娅延奏模态（读 buff 账本，见 v410）
        zf: ((_mech.size && window.Mech && Mech.logView) ? (function () {
          // ★ v378 B6 / v397：声明版焰光终态（旧代码返回 zf 对象；这里把 logView 的字段摊平，
          // 测试读 .yan/.conv/.spent 同上）。zf 旧对象已在迁移批 1 物理删除。
          const _lv = Mech.logView(_mech, targetState, prevT, "", 0);
          return _lv ? _lv.value : null;
        })() : null),   // 赞妮焰光终态（null = 队伍里没有赞妮）
        duet: duet ? {
          fired: duet.fired, responded: duet.responded, stacks: duet.stacks, extraDmg: duet.extraDmg,
          // ★ v422 批 5-1：`refreshed` = 「已有满额层数 → 仅刷新持续时间」发生了几次（锁暝 C3 的原文后半句）
          refreshed: duet.refreshed || 0,
          hold: [...duet.hold.keys()], until: duet.until,
          // v384 B9：把「持有窗口何时结束 / 获取冷却到何时」分开暴露，测试与诊断面板都读这两个
          holdEnd: duet.hold.size ? Math.max(...duet.hold.values()) : null,
          icd: Object.fromEntries(duet.icd), holdDur: DUET.holdDur,
          provided: Object.fromEntries(duet.provided),
          // ★ v387：本次模拟里「持有者离场时施放的自身延奏」（含倍率 0 的延奏 —— 只记施放、不产生伤害行）
          outros: duet.outros || []
        } : null,
        // ★ v387：【韶光】获取侧终态与逐步留痕（FEATURES.resAuto 关闭时为 on:false、pool 恒 0）
        resAuto: RES_AUTO.length ? RES_AUTO.map(function (st) {
          return {
            owner: st.own, on: st.on, pool: st.pool, cap: Number(st.cfg.cap) || 50,
            gained: st.gained, spent: st.spent, trig: st.trig,
            winUntil: st.winUntil, wins: st.wins, trace: st.trace
          };
        }) : null,
        utility: utilityState,
        energy: Object.fromEntries(energyState),
        xin: _xinView(),   // ★ v408：声明态只读视图（字段名与旧 xinRes 兼容：ying / zhao / tongyu）
        xinTxy: _xinMech() ? { v: _xinTxyV(), max: 100 } : null,   // v366：【霆心域】终态（层数 / 上限 100）
        // ★ v397 迁移批 1：suoRes / qingRes 旧对象已删 —— 下面直接给声明态的只读视图
        //   （字段名与旧对象兼容，诊断面板/测试沿用旧字段名）
        suo: (function () {
          const _st = _mechOf("suo");
          if (!_st) return null;
          const _r = Object.assign({}, _st.res);
          _r.phase = ({ 0: "念起", 1: "念深", 2: "念劫" })[_r.phase] || "念起";
          _r.jinsuoUntil = _r.jinsuo;
          _r.xieqiUntil = _r.xieqi;
          _r.outroReadyUntil = _r.outroWin;
          return _r;
        })(),
        qing: (function () {
          const _st = _mechOf("qing");
          return _st ? _st.res : null;
        })(),
        // 达妮娅资源终态（c58 迁移批 2b-1：黯核 / 虚质粒子 / 共形 / 熵变窗口 已由 DATA_STATES 保管；
        //   ★ v412 迁移批 3d：简并虚质三层与「C6 引爆已用」旗标也搬进声明态 → 这里全部只读 `_mech`）
        //   ★ v413 迁移批 3e：`daniaInTeam` 那个布尔已删 —— `_mech.get("达妮娅")` 只在她**在队且已声明**时存在
        //     （`Mech.initTeam` 只给轴里出现、且有 DATA_STATES 的角色建 token），它本身就是「在不在队」的判据。
        dania: (function () {
          const _dst = _mechOf("dania");
          if (!_dst) return null;
          return {
            cores: _dst.res.cores, entropyUntil: _dst.res.entropyUntil, lastCore: _dst.res.lastCore,
            conformal: _dst.res.conformal, vpor: _dst.res.vpor,
            mode: _dst.res.huan ? "幻灭" : (_dst.res.bu ? "布景" : ""),
            jian: _dst.res.jian, jianUntil: _dst.res.jianUntil, jianHarmUntil: _dst.res.jianHarmUntil,
            lastVpor: _dst.res.lastVpor, pbBurst: !!_dst.res.pbBurst
          };
        })(),
        // ★ v402 迁移批 2-5：同步率/共鸣率改读声明态（旧 `aimSync.value` / `aimReso.value`）；
        //   「她在队但声明 token 不在」这种不可能状态回落 0（与旧对象初值一致）。
        aimSync: aimChr ? ((_aimView() ? _aimView().sync : 0)) : null,
        aimReso: aimChr ? ((_aimView() ? _aimView().reso : 0)) : null,
        lu: _luView(),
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
    //   ★ v382：`gated` 的条目（星域深潜/解限还没到段位）不算覆盖 —— 它们「挂着但不生效」。
    function buffCoverage(res) {
      const axis = currentAxis();
      const rows = (res.buffs || []).filter(b => !b.gated).map(b => {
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
    // ★ v416 迁移批 4-2：轴行搬进 `data\方案-预设.js` 的 `DATA_PRESET_AXES.zanfei`（67 行，逐行逐字搬家）。
    //   t = 120 − 帧轴读数（说明见数据文件头注释）。
    const AXIS_ZANFEI = (window.DATA_PRESET_AXES || {}).zanfei || [];
    // ★ v421 迁移批 4-7：**方案表搬进 `data\方案-预设.js`**（`window.DATA_PLANS` / `window.DATA_TEAM`）。
    //   原来这 11 行写在 HTML 里 → 「加一个配队方案要动 HTML」。现在：
    //     · 数据侧一条 = `{id, name, team, axisFrom, echo}`（`axisFrom` 指向 `DATA_PRESET_AXES` 的键）
    //     · 引擎这里把「轴从哪来」解析成真的行（copy 一份），与迁前 `DEFAULT_AXIS_JIN.map(...)` 同一件事；
    //     · 一旦用户在界面上「保存当前(轴+声骸)」，该方案的 `axis` 变成数组 → 下面 `planAxisOf` 优先用数组，
    //       所以「保存 → 重新加载」不丢轴，两种写法都吃得下。
    function planAxisOf(p) {
      if (!p) return [];
      if (Array.isArray(p.axis)) return p.axis.map(r => ({ ...r }));       // 已固化的轴（界面保存过）
      const key = p.axisFrom ? String(p.axisFrom) : "";
      const pre = (window.DATA_PRESET_AXES || {})[key] || [];
      return pre.map(r => ({ ...r }));
    }
    let PLANS = (Array.isArray(window.DATA_PLANS) ? window.DATA_PLANS : []).map(p => Object.assign({}, p, {
      team: Object.assign({}, p.team || {}),
      axis: planAxisOf(p),
      echo: p.echo || null
    }));
    if (!PLANS.length) PLANS = [{ id: "plan_jin", name: "今折守（今汐主C）", team: { main: "jin", sub1: "shou", sub2: "zhe" }, axis: DEFAULT_AXIS_JIN.map(r => ({ ...r })), echo: null }];
    let CUR_PLAN = "plan_zanfei";
    function curPlan() { return PLANS.find(x => x.id === CUR_PLAN) || PLANS[0]; }
    // 旧存档（v205 及以前）存的声骸配置是 c1a/c1b/c3a/c3b/c4 + subsEcho，这里一次性搬成 slots 并删旧字段。
    // 只在「读档 / 载入方案」时对旧数据做一次转换；运行期的计算与 UI 只认 slots，不留双写。
    // ★ v447（D03 套装 id 双轨收敛）：只读迁移别名 —— 旧存档/旧方案快照里漂泊者-衍射的套装曾写
    //   "cjyd"（孤儿 id，套装表真实 id 是 yongzhu）。读档时归一成真实 id；写回（saveState/snapshotEcho）
    //   只产出 yongzhu。数据/引擎侧 cjyd 活引用已于 v447 清零（_work\v447 报告 §事一）。
    //   ⚠ 只许用于旧档归一，不许当「第二套命名」写新数据（C459/C460 守；schema 孤儿已升硬错误）。
    const SET_ID_ALIAS = { cjyd: "yongzhu" };
    function migrateEchoCfg(cfg) {
      if (!cfg || typeof cfg !== "object") return cfg;
      if (cfg.set && SET_ID_ALIAS[cfg.set]) cfg.set = SET_ID_ALIAS[cfg.set];   // v447：旧 id 归一（在 slots 早退之前，新旧格式都受益）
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
    function defaultPlanEcho(name) {
      const key = canonKey(name);
      if (Object.prototype.hasOwnProperty.call(ECHO_CONFIG_DEFAULT, key)) {
        return migrateEchoCfg(JSON.parse(JSON.stringify(ECHO_CONFIG_DEFAULT[key])));
      }
      ensureChar(name);
      const c = CHARS[name] || {};
      return buildDefaultEchoConfig(c.elem, c.wtype);
    }
    function applyPlanEcho(p) {
      const team = (p && p.team) || {};
      const keys = [team.main, team.sub1, team.sub2].filter(Boolean);
      // 无 echo、或 echo 只覆盖部分队员：都先回仓库默认，避免上一方案的套装/槽位/链数残留。
      for (const k of keys) {
        ensureChar(k);
        ECHO_CONFIG[k] = defaultPlanEcho(k);
      }
      if (!p || !p.echo || typeof p.echo !== "object" || Array.isArray(p.echo)) return;
      for (const k in p.echo) {
        const target = keys.find(x => chrSame(x, k));
        if (!target) continue;                     // 旧方案里多余的角色快照不得污染当前队外配置
        const raw = JSON.parse(JSON.stringify(p.echo[k]));
        const legacy = ["c1a","c1b","c3a","c3b","c4","subsEcho","subMode"]
          .some((field) => Object.prototype.hasOwnProperty.call(raw, field));
        const full = Array.isArray(raw.slots) || legacy;
        const patch = full ? migrateEchoCfg(raw) : raw;
        if (!patch || typeof patch !== "object" || Array.isArray(patch)) continue;
        // 完整/旧格式快照整份覆盖；只有少数字段时合并到默认，缺字段保持可用。
        ECHO_CONFIG[target] = full
          ? patch
          : Object.assign(defaultPlanEcho(target), patch);
      }
    }
    /** ★ 参考轴批（2026-12-05）：把数据侧的 **hidden 参考方案**补回一组方案里。
     *  为什么需要：隐藏参考方案只活在 `data\方案-预设.js` 的 `DATA_PLANS`（`hidden:true`），而
     *  localStorage 存档里的 `PLANS` 是**保存当时的快照**、里面从来没有它们 ⇒ 读档会把它们丢掉，
     *  继而下一次「保存源数据」会用缺了参考方案的 `PLANS` 覆盖数据文件（`DATA_FILES["方案-预设.js"].vars()`）。
     *  判据：只补「数据侧 hidden 且当前名单里没有该 id」的条目，**不改用户自己的方案、不改顺序**（追加在末尾）。 */
    function withHiddenPlans(list) {
      const out = (Array.isArray(list) ? list : []).slice();
      for (const dp of (Array.isArray(window.DATA_PLANS) ? window.DATA_PLANS : [])) {
        if (!dp || !dp.hidden || out.some(x => x && x.id === dp.id)) continue;
        out.push(Object.assign({}, dp, { team: Object.assign({}, dp.team || {}), axis: planAxisOf(dp), echo: dp.echo || null }));
      }
      return out;
    }
    function renderPlanBar() {
      const el = document.getElementById("planBar");
      if (!el) return;
      // ★ 参考轴批（2026-12-05）：**隐藏参考方案**（`hidden:true`）不进下拉 —— 用户可见方案列表一位不变；
      //   引擎与基准体系照常按 id 调用（`applyPlan` 不认 hidden，见 `data\方案-预设.js` 头注释）。
      const shown = PLANS.filter(x => !x.hidden);
      const opts = shown.map(x => `<option value="${x.id}" ${x.id === CUR_PLAN ? "selected" : ""}>${x.name}</option>`).join("");
      el.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;width:100%">
    <label style="font-size:11px;color:var(--txt3)">配队方案</label>
    <select onchange="applyPlan(this.value)" style="min-width:190px">${opts}</select>
    <button class="echo-add" onclick="savePlanFromCurrent()">💾 保存当前(轴+声骸)</button>
    <button class="echo-add" onclick="newPlan()">＋ 新建方案</button>
    <button class="echo-add" onclick="renamePlan()">✎ 重命名</button>
    <button class="echo-add" onclick="deletePlan()">✕ 删除</button>
    <span style="font-size:10px;color:var(--txt3)">存 ${shown.length} 个方案 ｜ 当前轴 ${axisState.length} 步</span>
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
      const cur = cfg.weaponName || (WEAPONS[canonKey(ch)] && WEAPONS[canonKey(ch)].name) || "";   // v369：canonKey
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
      // ★ 参考轴批：删完落到**第一个可见方案**（隐藏参考方案不进下拉，不该被「删除」带到台前）
      const nxt = PLANS.find(x => !x.hidden) || PLANS[0];
      applyPlan(nxt.id);
    }

    let axisState = [];
    // ★ v392 条件列：顶部「条件」条（全轴共用）—— 术语 → 数值；空 = 未填（回落「满足」勾选）。
    //   轴行 cond 覆盖这里的值（currentAxis() 合并），判定在 Engine.Cond。
    let COND_GLOBAL = {};
    /* ============================================================
       currentAxis() —— UI 轴 → 引擎轴的唯一桥
       ------------------------------------------------------------
       axisState 里每行至少要带：
         t, chr, skill, mult, times, res, pre, flag, note, cond（v392）
       ★ lane-ev1（EV-1）：**轴级非伤害事件行**只需要 `{t, chr, event, mode?, target?, hpAfter?, note?}` ——
         **没有 skill**（不是技能行），引擎不把它当命中/资源消耗行。
       历史大坑：曾漏掉 times/res，导致 UI 改次数/资源不生效。
       ★ 以后给轴行加任何影响计算的字段，必须在这里映射；否则引擎收不到。
       ★ lane-ev1（EV-1）：**事件行**（`event` + `mode` / `target` / `hpAfter`）也必须在这里映射 ——
         它们不产生命中（引擎侧从 `_axisPlay` 摘掉），但「事件发生过」这件事只有这条桥能送到引擎。
       ★ v419 迁移批 4-5：**角色专属的手填字段**（以前写死的 qy/fy）不再逐个映射 ——
         字段清单来自 `data\机制-状态.js` 的 `window.DATA_AXIS_FIELDS`，这里只做通用拷贝。
         加字段 = 只改数据；`Mech.seedAxis` 按 `DATA_STATES[角色].initFromAxis` 同一张声明取值。
       ============================================================ */
    function _axisRowFieldValues(r) {
      const o = {};
      const decl = axisFieldsDecl(r && r.chr);
      if (!decl) return o;
      for (const f of decl.fields) {
        const v = r[f.row];
        o[f.row] = (v == null || v === "" ? null : Number(v));
      }
      return o;
    }
    function currentAxis() {
      // 条件列（v392）：顶部条件条打底 + 行内覆盖（稀疏，只有填过的术语才进对象）
      const _mergeCond = (r) => {
        const o = {};
        const put = (src) => {
          if (!src || typeof src !== "object") return;
          for (const k in src) {
            const v = src[k];
            if (v === null || v === undefined || v === "") continue;
            const n = Number(v);
            if (isFinite(n)) o[k] = n;
          }
        };
        put(COND_GLOBAL);
        put(r && r.cond);
        return o;
      };
      // 注意：必须把 UI 上所有影响计算的字段都带过去（times/res）
      return axisState.map((r, _rowIdx) => {
        // v356：逐条 buff 三态。旧档只有 offBuffs[] → 迁移成 {id:"off"}
        const _bs = {};
        if (r.buffStates && typeof r.buffStates === "object") {
          for (const _k in r.buffStates) {
            if (r.buffStates[_k] === "on" || r.buffStates[_k] === "off") _bs[_k] = r.buffStates[_k];
          }
        } else if (Array.isArray(r.offBuffs)) {
          for (const _id of r.offBuffs) _bs[String(_id)] = "off";
        }
        const _o = Object.assign({
          t: Number(r.t) || 0, chr: r.chr, skill: r.skill,
          mult: (r.mult == null || r.mult === "" ? null : Number(r.mult)),
          coopMult: (r.coopMult == null || r.coopMult === "" ? null : Number(r.coopMult)),
          times: (r.times == null || r.times === "" ? 1 : Number(r.times)),
          res: (r.res == null || r.res === "" ? 0 : Number(r.res)),
          spend: (r.spend == null || r.spend === "" ? null : Number(r.spend)),
          pre: (r.pre == null || r.pre === "" ? 0 : Number(r.pre)),
          skipBuffs: !!r.skipBuffs,
          skipEffects: !!r.skipEffects,
          skipUtility: !!r.skipUtility,
          offBuffs: Array.isArray(r.offBuffs) ? r.offBuffs.slice() : [],
          buffStates: _bs,
          _rowIdx: _rowIdx,
          flag: !!r.flag,
          cond: _mergeCond(r),
          note: r.note || ""
        // ★ v419 迁移批 4-5：轴行「手填字段」按数据声明（`DATA_AXIS_FIELDS`）通用拷贝 ——
        //   以前这里写死了 `qy: …` / `fy: …` 两个键（只有菲比有）。加字段只改数据，本函数不认识角色名。
        }, _axisRowFieldValues(r));
        // ★ lane-ev1（EV-1 · 统一轴级非伤害事件契约；EV2 用同一份行形状）——
        //   事件行的 `event` 与三个可选字段（`mode` / `target` / `hpAfter`）在这里**原样保留**：
        //   本函数是 UI 轴 → 引擎轴的唯一桥（见本函数表头「★ 以后给轴行加任何影响计算的字段，必须在这里映射」），
        //   在这里丢掉字段 = 引擎收不到事件，而界面看起来「行还在」。
        //   `note` 本来就在上面那条映射里，这里只补其余四个。
        //   ⚠ 没有 `event` 的行**一个键都不加**（不塞 `undefined`：存档/指纹/逐字节渲染比较都不许有噪音）。
        const _evk = (r && r.event != null && r.event !== "") ? String(r.event) : "";
        if (_evk) {
          _o.event = _evk;
          if (r.mode != null && r.mode !== "") _o.mode = String(r.mode);
          if (r.target != null && r.target !== "") _o.target = String(r.target);
          if (r.hpAfter != null && r.hpAfter !== "") _o.hpAfter = Number(r.hpAfter);
        }
        return _o;
      });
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
      uiCell();
    }
    // 勾选「不吃增伤」—— 跟着技能走：改一处，全轴同技能的行都生效
    function setSkillNoBuff(chr, sid, val) {
      const list = SKILLS[chr] || [];
      const i = list.findIndex(x => x.id === sid);
      if (i < 0) return;
      list[i].noBuff = !!val;
      syncToDb(chr, i, { noBuff: !!val });
      uiCell();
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
      // ★ v424 批 5-2（A1）：多波次用「重新进战」伪技能行（不产生命中，只给进战时刻表加一笔）
      const enterOpt = `<option value="${ENTER_SKILL_ID}" ${cur === ENTER_SKILL_ID ? "selected" : ""} data-tag="enter">[进战] 重新进战（多波次 · 只记时刻不算伤害）</option>`;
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
        return list.map(mkOpt).join("") + enterOpt;
      }
      return keys.map(b => `<optgroup label="── ${b} ──">${groups.get(b).map(mkOpt).join("")}</optgroup>`).join("") + enterOpt;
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
          name: it.name, type: it.type, castTypes: it.castTypes || null,
          // ★ v417 迁移批 4-3：`shield` **不再从技能级拷贝**（唯一来源 = DATA_SHIELD_GRANT，见 runSimulation 里
          //   `shieldSpecOf`）；技能级 `shield` 字段已从 data\角色-技能.js 物理删除，schema-check S5 拦新增。
          // v386 B10（白芷）：`heal` 以前只有布尔型（=「本技能造成治疗」）；治疗量做成对象后必须原样带过来，
          //   否则引擎里拿不到 `{flat, lifePct}`（白名单式拷贝会把它压回 true）。布尔型照旧兼容。
          //   同批新增 `healChain`（治疗倍率的链加成，白芷 C4 +20%）也必须原样带过。
          heal: (it.heal && typeof it.heal === "object") ? it.heal : !!it.heal,
          // ★ v582（112 号 J-111）：`coop` —— 原文逐字写「协同攻击」的技能（目前仅折枝 a11）。
          //   白名单式拷贝与 `backstage` 同规格：数据里没标就恒 false（`onlyCoop` 条目一条也不匹配）。
          coop: !!it.coop,
          healChain: it.healChain || null,
          utility: it.utility || null, energy: it.energy || null, elem: it.elem || (c && c.elem) || "", mult: it.mult, group: it.group || "", sname: it.sname || "", desc: it.desc || "",
          noBuff: !!it.noBuff, scale: it.scale || "",
          chain: it.chain || 0,
          effect: it.effect || "",
          applyEffect: it.applyEffect || "",
          // ★ v433 未建模批 4（103 号 A26）：附加效应**二选一**的写法（夏空·交响诗·主音「绿=风蚀 / 黄=光噪」）。
          //   形状 `{key:"<轴级输入>", v:1, effect:"<效应名>"}` —— 轴级输入等于 `v` 时改用 `effect`；
          //   引擎侧唯一读点是 `applyEffectOf(sd)`（白名单拷贝不加 = 数据写了引擎读不到，D83）。
          applyEffectAlt: it.applyEffectAlt || null,
          effectMode: it.effectMode || "",     // v363：该效应只在指定【共鸣模态】下附加（心的电磁效应只在电磁模态）
          applyStacks: it.applyStacks || 0,
          // v375 B5：该效应的附加有链数门槛（卡提希娅 C3 的 4 条技能「附加 2 层风蚀」只在 3 链起才有）
          applyChainMin: it.applyChainMin || 0,
          // ★ v528（J-94-d）：同族的第二道门槛 —— 该技能的附加只在**轴行「资源」列 ≥ N** 时才有
          //   （爱弥斯 C3：处于【即刻响应】→ 轴行「资源」列 > 0，与 `data\机制-修正.js` 的 C1 同一口径）。
          //   ★ 白名单式拷贝必须加这一行，否则数据写了引擎读不到（D83）。
          applyResMin: it.applyResMin || 0,
          applyOffset: it.applyOffset || "",
          offsetMode: !!it.offsetMode,       // 琳奈：光致变染按共鸣模态附加 震谐/集谐·偏移
          offsetModeIn: it.offsetModeIn || "",  // v364：只在指定【共鸣模态】下附加对应偏移（达妮娅 集谐）
          // ★ v523（J-91 爱弥斯部分）：技能级「同一技能同一目标 N 秒 1 次」窗口（爱弥斯 8 条白名单 = 3 秒），
          //   管**本次施放的全部附加**（偏移 + 效应）。★ 白名单式拷贝必须加这一行 —— 数据写了引擎读不到（D83）。
          attachIcd: it.attachIcd || 0,
          eff: it.eff || "",
          backstage: !!it.backstage,
          auto: it.auto || null,
          // ★ v385 B8补丁批 Q1：延奏【链式】跨角色追击的声明（只有相里要 延1 有；其余技能 null）
          //   v416 迁移批 4-2：`tag`（账本标记）也一起带过来 —— 引擎不再写死「相里要延奏·链式追击」。
          chase: it.chase || null,
          // ★ v416 迁移批 4-2（D4 去名）：两个**跨系统副作用**的技能级声明（白名单拷贝必须加，否则数据写了引擎读不到 → D83）
          //   · `duetReset:true`     施放本技能 → 清空同奏层数（锁暝 e01「破隙移除同奏及自身同奏增益」）
          //   · `energy.concertoSpend` 施放本技能 → 从**施放者**的协奏能量里扣 N 点（锁暝 e01「消耗20点协奏能量」）
          //   · `hitTag:"<标记>"`     本技能的账本标记（锁暝 a10/a11 = "suoJinjie" → hits[].detail.suoPhase = 念劫）
          duetReset: !!it.duetReset,
          hitTag: it.hitTag || "",
          // ★ v387：同一次施放产出多段伤害的声明（只有今汐 e42 有：熠日 e41 +0.2s）
          attach: it.attach || null,
          // ★ v405 迁移批 2a-2：施放后「落地追加事件」的声明（只有陆·赫斯 空11 有：落地引爆日髓阵列 a21）
          //   与 attach 的区别：attach 在记账阶段追加一条 hits（不进轴），followUp 在 `expandAuto`
          //   阶段插一条**轴事件**（会触发 buff、会走效应附加）—— 旧内联就是插轴事件，逐位等价靠这一条。
          followUp: it.followUp || null,
          // ★ v413 迁移批 3e（26 号 §4.23 D84）：窗口内按固定间隔重复施放同一技能的声明
          //   （只有达妮娅 r31 有：【蚀域】每 4 秒 / 4 链 3 秒一次 r11）。
          //   ★ 白名单式拷贝必须在这里加一行，否则数据写了引擎**读不到**（本批实测踩过：蚀域一行都不出）。
          repeat: it.repeat || null,
          tag: it.tag || "",
          dps: it.dps || null,
          resPerPoint: it.resPerPoint || 0,   // 资源机制：每层为该技能增加的倍率%（今汐韶光）
          resName: it.resName || "",          // 资源名
          resMax: it.resMax || 0,             // 资源上限
          // ★ v422 批 5-1（26 号 §4.31 D116）：**这一段有多少个伤害段**（`data\角色-技能.js` 的 `hits.length`）
          //   为什么要单独一个字段：`hits` 一直是**数据侧**的字段，本函数的白名单拷贝从来没带过来 →
          //   `_segsOf(sd)`（表达式 `segs`）在运行时**恒为 1**，于是「每段命中 +N」类声明与
          //   **偏谐值槽**的按段累积全部退化成了「每事件 +1」。
          //   v422 先把**偏谐值槽**改吃真段数（`hitSegs`），表达式 `segs` 保持旧口径不动
          //   （莫宁的静质量能/相对动能 `max(1,segs)` 会因此变数字，登记待拍板 —— 见报告 §4.2 Q1）。
          //   ★ v424 批 5-2（A2 · 97 号 §A2）：**表达式 `segs` 也改吃 `hitSegs`**（`_segsOf()` 一处收口），
          //     两套口径合拢。97 号的代理实验 + 本批实测：直伤 0 差异（资源只当门槛用），
          //     唯一变化是莫宁「相对动能」的显示值变大（29 → 见 101 号 §3）；两条预设基线一位没动。
          hitSegs: (Array.isArray(it.hits) && it.hits.length) ? it.hits.length : 1,
          // ★ J-117：同一技能内混合协同段/本体段（坎特蕾拉 变11 = 3×16.9 协同 + 118.3 本体）。
          //   只声明段索引；总 mult/hits 保持原值，引擎按 hitMults 逐段结算，协同段吃 coop 消费方。
          hitMults: Array.isArray(it.hits) ? it.hits.slice() : null,
          coopSegments: Array.isArray(it.coopSegments) ? it.coopSegments.slice() : null,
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
        // ★ v489（112 号 J-2；经理 2026-11-25 00:33 裁决③）：**这一条是缺口补丁** ——
        //   `shieldOnHit`（「造成伤害时获得护盾」）此前**只在上面第一分支**（`CHARS[name]` 已存在 = 预置
        //   `DATA_CHARS` 那 8 个角色）里复制，**第二分支（`ensureChar` 新建角色）漏了这一行** ⇒
        //   非预置角色（含景燃）永远拿不到 `data\角色-面板.js` 里明明写着的那条配置（实测
        //   `CHARS.景燃.shieldOnHit === undefined`，而 `DATA_CHAR_DB.景燃.shieldOnHit` 有完整值）。
        //   形状与第一分支**逐字同源**（同一个字段、同一种复制），不新造第二套读法（D156/D182）。
        shieldOnHit: c.shieldOnHit || null,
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

    /* ============================================================
       v390 B12 · 突破属性六项（角色等级突破的固定加成）—— 全库单一口径
       ------------------------------------------------------------
       数据源：`data\角色-面板.js` 的 `DATA_CHAR_DB[]`：
               bAtk 攻击% ｜ bCrit 暴击 ｜ bCdm 暴伤 ｜ bEl 本属性伤害%（与 elem 同属性）
               ｜ bLife 生命% ｜ bDef 防御%     （全是小数：0.12 = +12%）
       口径核对（三源一致，见 机制交流\60-突破属性接线报告.md §1）：
               ① `_scripts\_appfeng-cache\*.json` 的 `skillprop` 汇总（60/60）；
               ② `data\角色-技能.js` 各技能 desc「分支强化：属性加成」逐行数值 ×2；
               ③ `data\角色-官方面板.js`（官方 wiki 90 级）。
       谁读它（三条，别再加第四条）：
               ① Engine.Damage.hit —— 攻击/双暴/属性增伤/生命%/防御% 六个累加器；
               ② buildCfgSrc —— 单刀面板「① 固定加成」里的「突破属性」来源行（面板可见）；
               ③ _scripts/baseline/core.mjs 的 panelNumbers —— 面板卡断言（brk 字段）。
       ★ 不要再按角色写成 `*_bp_*` 常驻增益：v390 已把 11 条手工增益（zan_bp/zan_bc/jin_bp_atk/
         jin_bp_crit/qing_bp/qing_bc/da_bp/da_bc/tq_bp_def/wy_bp_def/bz_bp_life）全部删除，
         现在改 CHAR_DB 的六项就直接生效（此前 bAtk/bCrit/bCdm 拷进 CHARS 后**从没人读**）。
       ============================================================ */
    function brkOf(chr) {
      const out = { atk: 0, crit: 0, cdm: 0, elem: 0, life: 0, def: 0, heal: 0, elemType: "" };
      if (typeof CHAR_DB === "undefined" || !CHAR_DB) return out;
      const cn = chrCN(chr);
      const c = CHAR_DB.find(x => x.k === cn) || CHAR_DB.find(x => x.k === chr);
      if (!c) return out;
      out.atk = +c.bAtk || 0;
      out.crit = +c.bCrit || 0;
      out.cdm = +c.bCdm || 0;
      out.elem = +c.bEl || 0;
      out.life = +c.bLife || 0;
      out.def = +c.bDef || 0;
      out.heal = +c.bHeal || 0;
      out.elemType = c.elem || (CHARS[chr] || {}).elem || "";
      return out;
    }

    function buildDefaultEchoConfig(elem, wtype) {
      // 各属性优先套装（效应体系优先）
      const SET_BY_ELEM = {
        "衍射": "yongzhu",   // 此间永驻之光（v447 D03：原 cjyd 孤儿 id → 套装表真实 id）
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
      const k = canonKey(chr);      // v369：偏谐参数也写在同一个（归一后的）配置对象上
      ECHO_CONFIG[k] = ECHO_CONFIG[k] || {};
      const c = ECHO_CONFIG[k];
      if (c.harmBoost === undefined) c.harmBoost = 10;   // 3.0+ 新角色基础 10，3.0 前为 0
      if (c.jxLayers === undefined) c.jxLayers = 0;      // 集谐干涉层数
      if (c.harmCount === undefined) c.harmCount = 0;    // 谐度破坏触发次数
      // ★ v430 未建模批 2：`harmCost`（逐角色「目标 Cost」）**已下线** —— 目标档位是**整条轴共用**的
      //   轴级输入（`DATA_AXIS_FIELDS._axis.harmCost`，默认 4C = 4），面板与整轴计算同读它。
      //   旧存档里逐角色写过的 `harmCost` 不再读（口径变化记在 98 号 §15 / 106 号报告）。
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
    // 共鸣模态（已接：爱弥斯 震谐/聚爆、琳奈 震谐/集谐、达妮娅 聚爆/集谐、心 同奏/电磁、洛瑟菈 霜渐/声骸）
    //   ★ v416 迁移批 4-2：「角色 → 可选模态」这张角色键表搬进 `data\角色-面板.js` 的 `DATA_CHAR_MODES`
    //   —— 加角色/改模态只改数据，不改 HTML。表缺失时退化为「无模态」（modeOfChr 兜底「震谐」）。
    const CHAR_MODES = window.DATA_CHAR_MODES || {};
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
    /* ============================================================
       ★ lane-ev1（EV-1 · 通用事件框架）：**每角色的模式时间线** `modeAt(chr, t)`
       ------------------------------------------------------------
       来历：模态此前是**整场前提**（唯一读点 `modeOfChr` ← `ECHO_CONFIG[chr].mode`）——
       轴里没有「切换模态」这个事件源，于是洛瑟菈「切换模态时，上述效果提前结束」（J-127）
       结构性不可达（判据写在 `data\机制-状态.js` 的 `DATA_STATES.洛瑟菈.stack` 上方）。
       本批补上的事件源 = **轴级非伤害事件行** `{t, chr, event:"modeSwitch", mode:"<新模态>"}`：
         · 轴里出现 `modeSwitch` 行 → `runSimulation` 先把**全轴**的切换读成一张时间线
           （初值 = `ECHO_CONFIG[chr].mode`；没有配置 = `CHAR_MODES[chr][0]`）；
         · 模拟中 `modeOfChr(chr)` / `_modeOf(st)` / 静态条目的 `onlyMode` / 效应结算的 `effectMode`
           一律按**当前事件时刻**读这张时间线（游标 `__MODE_TL.now`，每个事件开头由主循环推进）；
         · **没有** `modeSwitch` 行的轴：`__MODE_TL === null` ⇒ 读点与改动前**逐字相同**
           （不是「近似相同」：走的是原来那段 `_modeBaseOf`，一位没变）。
       切模态的引擎侧副作用由 `Mech.eventStep` 做（只认「旧模态」这个时间线事实，不认角色名）：
         ① `stack.<id>.mode === 旧模态` 的层数**清零**（= 「30 秒窗口提前结束」，与到点清层同一出口）；
         ② **声明过 `modeWin:true`** 的持续窗（`DATA_BUFFS` 条目 + `onlyMode === 旧模态`）**删掉** ⇒ 切回旧模态**不复活**（要重新施放才有）。
            ⚠ 不按 `onlyMode` 一刀切：`onlyMode` 只说明「在哪个模态下生效」；原文没写「提前结束」的窗
            （如 心 衔梦照世之心 5 件套的 30s、2 链的常驻近似）切回来时仍在自己的时长内就**照样有效** ——
            「删不删」是**数据声明**的事（`modeWin`），引擎不猜。
       ⚠ 时间线的「未来」是提前建好的（按 t 查表），所以 `modeAt(chr, t)` 对**任意** t 都成立
         （测试与诊断可以问「第 8 秒是什么模态」），而**清层/删窗只发生在派发那一拍**。
       ============================================================ */
    // 真身：`{ now: 游标, map: Map<chrCN, {init, sw:[{t, mode}]}> }`；null = 本场没有 modeSwitch 事件
    //   ★ 用 `var` 不用 `let`：本段源码位置在 `runSimulation` **之后**，`var` 没有 TDZ ——
    //     早期调用（echarts onload 里那次 recalc）读到的是 undefined，按 falsy 处理，与 null 等价。
    var __MODE_TL = null;
    function modeTLInit(rows) {
      const map = new Map();
      for (const r of (rows || [])) {
        if (!r || String(r.event || "") !== "modeSwitch") continue;
        const to = String(r.mode == null ? "" : r.mode);
        if (!to) continue;                                   // 没有目标模态 = 不是一次切换（schema-check 静态面拦）
        const cn = chrCN(r.chr);
        if (!cn) continue;
        let e = map.get(cn);
        if (!e) { e = { init: _modeBaseOf(r.chr), sw: [] }; map.set(cn, e); }
        e.sw.push({ t: Number(r.t) || 0, mode: to });
      }
      // 同刻多次切换：按轴序取**最后一条**（与「同刻按轴序派发」一致）。
      //   ★ 不依赖 `Array.prototype.sort` 的稳定性：显式带轴下标做第二键（与 `runSimulation` 的 `_evRows` 同一套）。
      for (const e of map.values()) {
        e.sw = e.sw.map(function (s, i) { return { s: s, i: i }; })
          .sort(function (a, b) { return (a.s.t - b.s.t) || (a.i - b.i); })
          .map(function (o) { return o.s; });
      }
      __MODE_TL = map.size ? { now: 0, map: map } : null;
      return __MODE_TL;
    }
    function modeTLEnd() { __MODE_TL = null; }
    function modeTLCursor(t) { if (__MODE_TL) __MODE_TL.now = Number(t) || 0; }
    // 某角色在时刻 t 的模态（`before:true` = **严格早于** t 的那一个 —— 切模态那一拍取「旧模态」用）
    function _modeAtX(chr, t, before) {
      const base = _modeBaseOf(chr);
      const tl = __MODE_TL;
      if (!tl) return base;
      const e = tl.map.get(chrCN(chr));
      if (!e) return base;
      let m = e.init || base;
      for (let i = 0; i < e.sw.length; i++) {
        const s = e.sw[i];
        // 切换在**本刻成立**：`t >= 切换时刻`（`1e-9` = 与引擎其它时序比较同一容差口径）
        if (before ? (s.t < t - 1e-9) : (s.t <= t + 1e-9)) m = s.mode;
      }
      return m;
    }
    // 对外读口：`modeAt(chr, t)` = 时刻 t 的模态（t 缺省 = 当前游标；没有时间线 = 配置模态）
    //           `modeBefore(chr, t)` = 「严格早于 t」的模态（切模态清旧层用）
    function modeAt(chr, t) {
      const tt = (t == null) ? ((__MODE_TL && __MODE_TL.now) || 0) : (Number(t) || 0);
      return _modeAtX(chr, tt, false);
    }
    function modeBefore(chr, t) { return _modeAtX(chr, Number(t) || 0, true); }
    // 配置模态（= 改动前的 `modeOfChr` 逐字原样；时间线没建起来时走它）
    function _modeBaseOf(chr) {
      // v369：canonKey 归一后 `ECHO_CONFIG[chr]` 就是唯一那份配置，下面那层「遍历找同角色」的兜底
      //   已无必要（留着也无害，防手写对象绕过 Proxy 直接塞进来）。
      const c = echoCfg(chr);
      if (c.mode) return c.mode;
      for (const k in ECHO_CONFIG) {
        if (ECHO_CONFIG[k] && ECHO_CONFIG[k].mode && chrSame(k, chr)) return ECHO_CONFIG[k].mode;
      }
      const _m = CHAR_MODES[chrCN(chr)];
      return _m ? _m[0] : "震谐";
    }
    // ★ lane-ev1：第二参 `t` = 可选事件时刻（缺省 = 时间线游标）。**不传 t 时行为与改动前完全一致**。
    function modeOfChr(chr, t) {
      if (__MODE_TL) return _modeAtX(chr, (t == null ? __MODE_TL.now : Number(t) || 0), false);
      return _modeBaseOf(chr);
    }
    function setMode(chr, v) {
      ECHO_CONFIG[chr] = ECHO_CONFIG[chr] || {};
      ECHO_CONFIG[chr].mode = v;
      renderHarmPanel(); recalc();
    }
    // 单次谐度破坏（处决）伤害：基础值 × 等级倍率 × 抗性 × 防御 × (1+增幅/100)
    //   ★ v430 未建模批 2：档位不再读逐角色配置 `harmCost`，改读**轴级输入**（默认 4C）
    //     + `DATA_HARM_GAUGE.costBase`（同一份基础值表）—— 面板与整轴计算从此只有一个来源。
    function harmCostNow() {
      const tab = ((window.DATA_HARM_GAUGE || {}).costBase) || {};
      const c = (typeof axisVal === "function") ? axisVal("harmCost") : 4;
      return { cost: c, base: tab[c] || 10027, tab: tab };
    }
    function harmSingleDmg(chr) {
      const c = harmCfg(chr);
      const base = harmCostNow().base;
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
      <div class="harm-num" title="官方：基础 1 层；队伍中每名「集谐响应」角色使层数上限 +1。★ v596：这只是**上限**，实际结算按目标当前的【集谐·干涉】层数（要出过谐度破坏才有点数）">
        <label>集谐干涉上限</label>
        <b style="font-size:14px;color:${cc.jxResp ? "var(--gold)" : "var(--txt3)"}">${cc.jxResp ? jxAuto : "—"}</b>
        <span class="hint" style="font-size:10px">${cc.jxResp ? ("上限：1 + " + responders.length + " 名响应者（按目标实际层数结算）") : "该角色不响应集谐"}</span>
      </div>
      ${numBox("harmCount", "谐度破坏次数", 0, 99, "本场战斗处决的次数（次数直接乘到伤害）")}
      <div class="harm-num" title="目标 Cost 档（整条轴共用，与输出轴顶部「轴级输入」是同一个值）：1C=716 / 3C=2149 / 4C=10027">
        <label>目标 Cost</label>
        <select style="background:var(--bg2);border:1px solid var(--line);color:var(--gold);border-radius:5px;padding:3px 5px;font-size:12px"
          onchange="setAxisIn('harmCost',this.value);renderHarmPanel();">
          ${[4, 3, 1].map(n => `<option value="${n}" ${harmCostNow().cost === n ? "selected" : ""}>${n}C（基础${harmCostNow().tab[n]}）</option>`).join("")}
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
      集谐干涉最终伤害（按上限）：<b>+${(jx * 100).toFixed(2)}%</b>
      　（谐度破坏增幅 <b>${c.harmBoost || 0}</b> × 0.12% × <b>${jxVal}</b> 层上限；实际按目标当前层数）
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
    ${_diagStatusHtml(cn)}
    `;
    }
    // ★ v411 迁移批 3c：上面那两条「按角色名」的机制状态行改成**数据驱动** ——
    //   此前是 `cn === "莫宁"` / `cn === "爱弥斯"` 两处硬编码（64 号 §2「U 类」3 处里的两处），
    //   现在状态行由 `data\机制-状态.js` 的 `window.DATA_DIAG` 描述（谁的 / 标题 / 字段清单），
    //   UI 只负责逐条渲染：字段 = [标签, 取值 key, 可选尾缀]，布尔渲染「是/否」，
    //   尾缀里的 `{key}` 用同一条目的其它字段替换（如「/30（峰值 {peak}）」）。
    //   渲染器本体在引擎段（`window.DiagStatusHtml`，加载即注册）→ 测试可以直接喂假 LAST_RES 断言 HTML。
    //   ★ v419 迁移批 4-5：**菲比那块（输入框 + 写回 row.qy/fy）也搬完了** —— 现在由
    //   `window.DATA_AXIS_FIELDS` 声明 + `AxisFieldsHtml/AxisFieldsApply` 通用渲染/写回，
    //   UI 里再也没有 `chrCN(row.chr) === "角色"`（见 91 号报告 §2，测试 C384 守）。
    function _diagStatusHtml(cn) {
      if (typeof window.DiagStatusHtml !== "function") return "";
      return window.DiagStatusHtml(cn, (typeof LAST_RES !== "undefined") ? LAST_RES : null);
    }
    let harmCur = null;

    // 轴行 → 该行的命中记录（expandAuto 会插入协同/后台命中，下标不再一一对应，必须按 t+角色+技能 找）
    // ===== 本行机制诊断（轴行 🔍）=====
    // 手动前置提示：只列出已接逻辑的技能；没有条目的技能填了也不会走资源逻辑
    //   ★ v416 迁移批 4-2：这张「角色|技能 → 提示文案」表搬进 `data\机制-状态.js` 的 `DATA_AXIS_HINTS`
    //   （纯文案、不进任何计算；搬家验收 = 24 条逐条逐字相同，见 88 号 §4-T6）。
    const MANUAL_HINTS = window.DATA_AXIS_HINTS || {};
    const ZONE_LABEL = {
      atk: "攻击", dmg: "增伤", elem: "属性增伤", skill: "技能增伤", deep: "全伤加深",
      elemdeep: "属性加深", effectdeep: "效应加深", skilldeep: "技能加深",
      vuln: "易伤", def: "防御区", fixAtk: "固定攻击", final: "最终", mult: "倍率", multAdd: "倍率加算",
      resBoost: "资源倍率",
      crit: "暴击率", cdm: "暴击伤害", res: "抗性", harm: "谐度破坏增幅", hpPct: "生命%", defPct: "防御%", defMult: "防御倍率"
    };
    function diagEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
    function manualHintFor(chr, sid) {
      const k = chrCN(chr) + "|" + String(sid);
      return MANUAL_HINTS[k] || MANUAL_HINTS["*|*"];
    }    function diagBuffVal(b) {
      if (b.zone === "harm") return (b.value || 0) + "点";
      if (b.zone === "crit") return ((b.value || 0) * 100).toFixed(1) + "%";
      if (b.zone === "fixAtk") return (b.value || 0) + "";
      return ((b.value || 0) * 100).toFixed(1) + "%";
    }
    /* ============================================================
       ★ v419 迁移批 4-5：轴行「可手填字段」—— 数据声明 + 通用渲染 / 通用写回
       ------------------------------------------------------------
       唯一数据来源：`data\机制-状态.js` 的 `window.DATA_AXIS_FIELDS`
         { "<中文名>": { title, hint, fields:[{ key, row, label, type, min, max, def, note }] } }
       三个纯函数（`axisFieldsDecl` 也挂到 window，其余两个用大写开头，与 `DiagStatusHtml` 同风格）：
         axisFieldsDecl(chr)          取该角色的字段声明（没有 = null）
         AxisFieldsHtml(row)          按声明渲染输入块（以前只有菲比会出这一块）
         AxisFieldsApply(row, get)    按声明写回轴行（get(f) 给输入框原值；返回 null/undefined = 不改）
       ★ 本段**不认识任何角色名**。替换掉的旧代码（88 号 §7-Q2 / 64 号 §6.1 第 1 项）：
         `const feiHtml = chrCN(row.chr) === "菲比" ? \`…两个 input id=manFeiQy/manFeiFy…\` : "";`
         + `applyManualModal()` 里 `if (_fq) row.qy = …; if (_ff) row.fy = …;`
       ★ 写回语义与旧内联**逐字一致**：夹在 [min,max]；输入框清空 = 0（旧代码 `parseFloat(v) || 0`）。
         别「顺手」改成「清空 = 回落默认值」—— 那会让「祈愿清零」变成「祈愿满 100」。
       ============================================================ */
    function axisFieldsDecl(chr) {
      const tbl = window.DATA_AXIS_FIELDS || {};
      const decl = tbl[chrCN(chr)];
      if (!decl || !Array.isArray(decl.fields) || !decl.fields.length) return null;
      return decl;
    }
    function axisFieldId(f) { return "axf_" + String(f.row); }
    function AxisFieldsHtml(row) {
      if (!row) return "";
      const decl = axisFieldsDecl(row.chr);
      if (!decl) return "";
      const inputs = decl.fields.map(function (f) {
        const raw = row[f.row];
        const val = (raw === null || raw === undefined || raw === "") ? f.def : Number(raw);
        const lo = (typeof f.min === "number") ? f.min : 0;
        const hi = (typeof f.max === "number") ? f.max : "";
        const step = (f.type === "int") ? 1 : "any";
        return `<label style="display:block;font-size:12px;margin:4px 0">${diagEsc(f.label)} ${lo}~${hi}
            <input type="number" id="${axisFieldId(f)}" min="${lo}" max="${hi}" step="${step}" value="${diagEsc(val == null ? "" : val)}" style="width:80px"></label>`;
      }).join("");
      return `<div class="diag-sec"><h4>${diagEsc(decl.title || "本行手填字段")}</h4>${inputs}`
        + (decl.hint ? `<div style="font-size:11px;color:#8fa6c2">${diagEsc(decl.hint)}</div>` : "")
        + `</div>`;
    }
    function AxisFieldsApply(row, get) {
      if (!row) return 0;
      const decl = axisFieldsDecl(row.chr);
      if (!decl) return 0;
      let n = 0;
      for (const f of decl.fields) {
        const raw = get ? get(f) : null;
        if (raw === null || raw === undefined) continue;   // 输入框不在（旧代码 `if (_fq)`）= 本字段不改
        let v = parseFloat(raw);
        if (!isFinite(v)) v = 0;                           // 清空 = 0（旧口径）
        if (f.type === "int") v = Math.round(v);
        const lo = (typeof f.min === "number") ? f.min : -Infinity;
        const hi = (typeof f.max === "number") ? f.max : Infinity;
        row[f.row] = Math.max(lo, Math.min(hi, v));
        n++;
      }
      return n;
    }
    window.axisFieldsDecl = axisFieldsDecl;
    window.AxisFieldsHtml = AxisFieldsHtml;
    window.AxisFieldsApply = AxisFieldsApply;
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
      AxisUi.flush();   // ★ v436 R7①：改动可能还排在下一帧 → 读命中结果之前先清账
      const row = axisState[idx];
      const box = document.getElementById("rowDiagBody");
      const title = document.getElementById("rowDiagTitle");
      const modal = document.getElementById("rowDiagModal");
      if (!row || !box || !modal) return;
      ROW_DIAG_IDX = idx;
      const sd = skillDef(row.chr, row.skill) || {};
      const hit = hitOfAxisRow(row, idx);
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
    <b>资源层数</b><span>${sd.resPerPoint ? (function () {
      // ★ v388：明确区分「自动 / 手填」，并给出「N 层 → 倍率」
      const cap = sd.resMax || 50;
      const per = sd.resPerPoint;
      const cn2 = chrCN(row.chr);
      const raOn = !!(FEATURES.resAuto && FEATURES.resAuto[cn2]);
      const manual = Number(row.res) > 0;
      const autoUse = (hit && hit.shgSpend && !hit.shgSpend.manual) ? hit.shgSpend.use : null;
      const use = manual ? Number(row.res) : autoUse;
      const nm = sd.resName || resNameOfChr(row.chr);
      const head = manual ? (nm + " 手填 " + use + "/" + cap)
        : (raOn ? (nm + " 自动 " + (use == null ? "—" : use) + "/" + cap) : (nm + " 未启用（开关已关，按轴行手填）"));
      return head + (use ? ("，每层 +" + per + "% ⇒ 倍率 " + (sd.mult + per * use).toFixed(2) + "%") : ("，每层 +" + per + "%"));
    })() : "该技能无 resPerPoint"}</span>
    <b>前置</b><span>${row.pre || 0} ${hint.what ? ("（" + diagEsc(hint.what) + "）") : ""}</span>
    <b>消耗</b><span>${row.spend == null ? "自动（留空）" : row.spend + "（手动）"}</span>
    <b>满足</b><span>${row.flag ? "✔ 已勾选" : "—"}</span>
    <b>条件</b><span>${(() => {
        // ★ v392：条件列 —— 本行填了什么、按数值判定成不成立
        const _own = condTextOfRow(row) || "（未填）";
        const _gl = (COND_GLOBAL && Object.keys(COND_GLOBAL).length)
          ? Object.keys(COND_GLOBAL).map(k => k + "=" + COND_GLOBAL[k]).join(" ") : "（未填）";
        const _st = condStateOfRow(row);
        return diagEsc(_own + " ｜ 顶部条款：" + _gl + (_st ? " ｜ " + _st : ""));
      })()}</span>
  </div></div>`);
      // 2. 手动列是否生效
      // ★ v387：【韶光】层数留痕（FEATURES.resAuto 打开时才有；关闭时本段不出现）
      if (hit && ((hit.shg && hit.shg.length) || hit.shgSpend)) {
        const _pts = [];
        (hit.shg || []).forEach(function (g) {
          _pts.push("+" + g.add + "（" + (g.kind === "coop" ? "协同" : "属性") + "·" + g.elem + (g.win ? "·驭时1秒" : "") + "）→ " + g.pool);
        });
        if (hit.shgSpend) _pts.push("消耗 " + hit.shgSpend.use + "（" + (hit.shgSpend.manual ? "手填" : "自动累积") + "）→ 剩 " + hit.shgSpend.pool);
        const _nm = sd.resName || resNameOfChr(row.chr);
        const _use = hit.shgSpend ? hit.shgSpend.use : 0;
        const _sum = sd.resPerPoint
          ? `<div class="diag-ok" style="margin-top:4px"><b>${diagEsc(_nm)} ${_use} 层 → 倍率 ${(sd.mult + sd.resPerPoint * _use).toFixed(2)}%</b>（基础 ${sd.mult}% + ${sd.resPerPoint}%×${_use}，上限 ${sd.resMax || 50}）</div>`
          : "";
        pieces.push(`<div class="diag-sec"><h4>${diagEsc(_nm)}层数（本行命中时的加减）</h4><div class="diag-ok">${diagEsc(_pts.join("　｜　"))}</div>${_sum}</div>`);
      }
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
    /* ============================================================
       手动开关 / 原始技能文本（轴行 ⚙）
       ------------------------------------------------------------
       目的：自动逻辑和文本/实测不符时，以人工为准。
       row.skipBuffs   关闭本行触发的 buff（武器/套装/共鸣链）
       row.skipEffects 关闭本行挂效应（光噪/偏移等）
       row.skipUtility 关闭本行治疗/护盾/抗打断/牵引等
       row.buffStates  逐条 buff 三态：{id:"on"} 强制生效 / {id:"off"} 强制不触发 / 缺省自动
                       旧档的 row.offBuffs[] 会迁移成 {id:"off"}（只读迁移，不丢数据）
       原始文本来自 data/角色-技能.js 的 sd.desc，不做改写。
       ============================================================ */
    let MANUAL_ROW_IDX = -1;
    // ============================================================
    // 逐条 buff 三态（v356）
    //   row.buffStates[id] = "on" 强制生效 ｜ "off" 强制不触发 ｜ 缺省 = auto 自动判定
    //   · on  ：本行把该 buff 注入生效列表（不等触发条件），并从本行开始持续 dur 秒
    //   · off ：本行不吃该 buff，且本行不触发它（不影响其它行）
    //   · auto：保持原来的自动判定
    //   旧存档的 row.offBuffs 只在第一次读取时迁移成 buffStates（不丢用户数据）
    // ============================================================
    function rowBuffStates(r) {
      const out = {};
      if (r && r.buffStates && typeof r.buffStates === "object") {
        for (const k in r.buffStates) {
          if (r.buffStates[k] === "on" || r.buffStates[k] === "off") out[k] = r.buffStates[k];
        }
      } else if (r && Array.isArray(r.offBuffs)) {
        for (const id of r.offBuffs) out[String(id)] = "off";
      }
      return out;
    }
    function normalizeBuffStates(r) {
      if (!r) return;
      r.buffStates = rowBuffStates(r);
      r.offBuffs = Object.keys(r.buffStates).filter(function (k) { return r.buffStates[k] === "off"; });
    }
    function setNameOf(id) {
      const e = (typeof ECHOES !== "undefined" && ECHOES || []).filter(function (x) { return x.id === id; })[0];
      return e ? e.name : (id || "套装");
    }
    // 当前配队（TEAM 三人）：键 / 中文名 / 套装 → 装备者 / 武器名
    function manualTeamCtx() {
      const keys = [TEAM.main, TEAM.sub1, TEAM.sub2].filter(Boolean);
      const cn = keys.map(function (k) { return (CHARS[k] && CHARS[k].name) || chrCN(k); });
      const setOf = new Map(), wpNameOf = new Map();
      keys.forEach(function (k) {
        const cfg = ECHO_CONFIG[k] || {};
        if (cfg.set) setOf.set(cfg.set, k);
        const w = (typeof wpOf === "function") ? wpOf(k) : null;
        if (w && w.name) wpNameOf.set(k, w.name);
      });
      return { keys: keys, cn: cn, setOf: setOf, wpNameOf: wpNameOf };
    }
    function _manualSrcKind(b) {
      if (b && String(b.id).indexOf("wp:") === 0) return "weapon";
      if (b && b.fromSet) return "set";
      if (b && String(b.id).indexOf("set_") === 0) return "set";
      if (b && b.who === "套装") return "set";
      return "skill";
    }
    function _manualOwner(b, tc) {
      const kind = _manualSrcKind(b);
      if (kind === "weapon") return String(b.id).split(":")[1] || b.chr;
      if (kind === "set") {
        if (b.fromSet && tc.setOf.has(b.fromSet)) return tc.setOf.get(b.fromSet);
        if (b.chr && b.chr !== "*") return b.chr;
        const seg = String(b.id).split("_").pop();
        return seg || null;
      }
      if (b.chr && b.chr !== "*") return b.chr;
      const who = b.who || "";
      for (const k of tc.keys) if (chrCN(k) === chrCN(who)) return k;
      return null;
    }
    function _manualInTeam(key, tc) {
      if (!key) return false;
      for (const k of tc.keys) if (chrSame(k, key)) return true;
      for (const n of tc.cn) if (chrCN(n) === chrCN(key)) return true;
      return false;
    }
    function _manualTrigMatch(b, row) {
      const sd = skillDef(row.chr, row.skill) || {};
      const types = [sd.type].concat(sd.castTypes || [], sd.types || []).filter(Boolean);
      const sk = b.skill, sks = b.skills || [];
      if (sks.indexOf(row.skill) >= 0) return true;
      if (sk === row.skill) return true;
      if (!sk || sk === "任意") return false;              // 常驻/任意 → 归到「其它」
      const tt = (b.triggerTypes && b.triggerTypes.length) ? b.triggerTypes : [sk];
      return tt.some(function (t) { return types.indexOf(t) >= 0; });
    }
    function _manualAffectsRow(b, row) {
      if (b.forChr) {
        const arr = Array.isArray(b.forChr) ? b.forChr : [b.forChr];
        if (!arr.some(function (c) { return chrSame(c, row.chr); })) return false;
      }
      return !!(b.team || b.scope === "team" || b.scope === "onfield" || b.forChr);
    }
    /* 收集本行可操作 buff：
       ① 只保留「当前配队中真实存在」的角色技能/共鸣链、武器、声骸套装；
       ② 队友条目只保留能作用到本行的（team/onfield/forChr），仅作用于队友自身的折叠掉；
       ③ 排序：本行技能 > 本角色武器 > 本角色套装 > 本角色其它 > 队友技能 > 队友武器 > 队友套装。 */
    function collectManualBuffs(row, tc, liveIds) {
      const all = [], seen = new Set();
      function push(b) {
        if (!b || !b.id || seen.has(b.id)) return;
        seen.add(b.id); all.push(b);
      }
      (BUFFS || []).forEach(push);
      if (typeof weaponResoBuffs === "function") weaponResoBuffs().forEach(push);
      const prev = (typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.buffs) || [];
      prev.forEach(push);                                  // 动态 buff：治疗/护盾/模态/同奏…
      const states = rowBuffStates(row);
      const hidden = { chars: new Map(), sets: new Map(), weapons: new Map(), selfOnly: 0 };
      const groups = {
        selfSkill: [], selfWeapon: [], selfSet: [], selfOther: [],
        teamSkill: [], teamWeapon: [], teamSet: []
      };
      for (const b of all) {
        const kind = _manualSrcKind(b);
        const owner = _manualOwner(b, tc);
        const _selfRow = !!owner && chrSame(owner, row.chr);   // 本行角色自己（即使不在 TEAM 也保留自己的 buff）
        let ok = true;
        if (kind === "weapon") ok = _manualInTeam(owner, tc) || _selfRow;
        else if (kind === "set") {
          if (b.fromSet) ok = tc.setOf.has(b.fromSet) || _selfRow;
          else if (owner) ok = _manualInTeam(owner, tc) || _selfRow;
          else ok = true;
        } else if (b.chr === "*") ok = true;
        else if (owner) ok = _manualInTeam(owner, tc) || _selfRow;
        else ok = !!(b.team || b.scope === "team" || b.forChr);
        if (!ok) {
          if (kind === "weapon") {
            const wm = String(b.name || "").match(/^武器·([^（(]+)/);
            const key = (wm ? wm[1] : (b.who || "武器")).trim();
            hidden.weapons.set(key, (hidden.weapons.get(key) || 0) + 1);
          } else if (kind === "set") {
            const key = setNameOf(b.fromSet || String(b.id).replace(/^set_/, "").split("_")[0]);
            hidden.sets.set(key, (hidden.sets.get(key) || 0) + 1);
          } else {
            const key = (CHARS[b.chr] && CHARS[b.chr].name) || b.who || b.chr || "未知角色";
            hidden.chars.set(key, (hidden.chars.get(key) || 0) + 1);
          }
          continue;
        }
        const self = !!owner && chrSame(owner, row.chr);
        if (!self && !_manualAffectsRow(b, row)) { hidden.selfOnly++; continue; }
        const trig = _manualTrigMatch(b, row);
        let g;
        if (self) g = kind === "weapon" ? "selfWeapon" : kind === "set" ? "selfSet" : (trig ? "selfSkill" : "selfOther");
        else g = kind === "weapon" ? "teamWeapon" : kind === "set" ? "teamSet" : "teamSkill";
        groups[g].push({ b: b, kind: kind, owner: owner, trig: trig, state: states[b.id] || "auto", live: liveIds.has(b.id) });
      }
      return { groups: groups, hidden: hidden };
    }
    function openManualModal(idx){
      const row = axisState[idx];
      const body = document.getElementById("manualBody"), modal = document.getElementById("manualModal");
      const title = document.getElementById("manualTitle");
      if(!row || !body || !modal) return;
      const sd = skillDef(row.chr, row.skill) || {};
      normalizeBuffStates(row);
      MANUAL_ROW_IDX = idx;
      const cn = (CHARS[row.chr] && CHARS[row.chr].name) || chrCN(row.chr);
      title.textContent = "手动开关 / 原始文本 · #" + (idx+1) + " " + cn + " · " + (sd.name || row.skill);
      const _curHit = hitOfAxisRow(row, idx);
      const LIVE_BUFF_IDS = new Set();
      const _liveNames = [];
      if (_curHit) {
        const _ids = _curHit.buffIds || [];
        const _nms = _curHit.buffs || [];
        for (let _i = 0; _i < _ids.length; _i++) {
          const _id = _ids[_i];
          if (LIVE_BUFF_IDS.has(_id)) continue;
          LIVE_BUFF_IDS.add(_id);
          _liveNames.push(_nms[_i] || _id);
        }
      }
      const tc = manualTeamCtx();
      const _col = collectManualBuffs(row, tc, LIVE_BUFF_IDS);
      const _chainNow = (ECHO_CONFIG[row.chr] || {}).chain || 0;
      const chainAll = (BUFFS || []).filter(function (b) {
        return b && b.chain > 0 && (b.chr === "*" || chrSame(b.chr, row.chr));
      }).sort(function (a, b) { return (a.chain - b.chain) || String(a.id).localeCompare(String(b.id)); });
      const chainHtml = chainAll.map(function (b) {
        const _on = LIVE_BUFF_IDS.has(b.id);
        const _trig = b.skills ? ("触发:" + b.skills.join("/")) : (b.skill ? ("触发:" + b.skill) : "常驻/条件");
        return `<div class="diag-buff ${_on ? "on" : "off"}" style="align-items:flex-start">
          <span style="min-width:44px;color:#e8a33d">C${b.chain}</span>
          <span style="flex:1">${diagEsc(b.name || b.id)}
            <small style="color:#8fa6c2"> ${diagEsc(_trig)} · ${diagEsc(b.zone || "")}${b.value != null ? (" " + diagEsc(diagBuffVal(b))) : ""}</small>
          </span>
          <span style="color:${_on ? "#6fdc8c" : "#8fa6c2"};font-size:11px">${_on ? "● 生效中" : "○ 未生效"}</span>
        </div>`;
      }).join("") || '<div class="diag-buff off">该角色没有链条目</div>';
      // ---- 逐条三态 ----
      const GROUP_DEF = [
        ["selfSkill", "本角色 · 本行技能触发"],
        ["selfWeapon", "本角色 · 武器"],
        ["selfSet", "本角色 · 声骸套装"],
        ["selfOther", "本角色 · 常驻 / 共鸣链 / 其它技能"],
        ["teamSkill", "队友 · 技能 / 共鸣链"],
        ["teamWeapon", "队友 · 武器"],
        ["teamSet", "队友 · 声骸套装"]
      ];
      let _mi = 0;
      const _stateLabel = function (it) {
        if (it.state === "on") return it.live ? "● 强制生效" : "△ 强制生效·本行未吃到";
        if (it.state === "off") return "○ 强制不触发";
        return it.live ? "● 生效中" : "○ 未生效";
      };
      const _stateColor = function (it) {
        if (it.state === "on") return it.live ? "#6fdc8c" : "#e8a33d";
        if (it.state === "off") return "#c96f6f";
        return it.live ? "#6fdc8c" : "#8fa6c2";
      };
      const _srcLine = function (it) {
        const b = it.b;
        const bits = [];
        if (it.kind === "weapon") bits.push("武器");
        else if (it.kind === "set") bits.push("套装");
        else bits.push("技能");
        if (b.zone) bits.push((typeof ZONE_LABEL !== "undefined" && ZONE_LABEL[b.zone]) || b.zone);
        if (b.value != null) bits.push(diagBuffVal(b));
        if (it.trig) bits.push("本行触发");
        else if (b.skill && b.skill !== "任意") bits.push("触发:" + b.skill);
        else if (b.skills) bits.push("触发:" + b.skills.slice(0, 3).join("/") + (b.skills.length > 3 ? "…" : ""));
        if (b.who) bits.push(b.who);
        return bits.join(" · ");
      };
      const _groupsHtml = GROUP_DEF.map(function (gd) {
        const arr = _col.groups[gd[0]];
        if (!arr || !arr.length) return "";
        return `<div class="mb-group">${diagEsc(gd[1])} <span class="mb-count">${arr.length}</span></div>`
          + arr.map(function (it) {
            const b = it.b, _i = _mi++;
            return `<div class="mb-row ${it.live ? "on" : "off"}">
              <span class="diag-dot"></span>
              <div class="mb-main">
                <div>${diagEsc(b.name || b.id)}</div>
                <small>${diagEsc(_srcLine(it))}</small>
              </div>
              <div class="mb-seg">
                <label class="mb-opt"><input type="radio" class="manState" data-bid="${diagEsc(b.id)}" name="ms_${_i}" value="on" ${it.state === "on" ? "checked" : ""}>强制生效</label>
                <label class="mb-opt"><input type="radio" class="manState" data-bid="${diagEsc(b.id)}" name="ms_${_i}" value="auto" ${it.state === "auto" ? "checked" : ""}>自动</label>
                <label class="mb-opt"><input type="radio" class="manState" data-bid="${diagEsc(b.id)}" name="ms_${_i}" value="off" ${it.state === "off" ? "checked" : ""}>强制不触发</label>
              </div>
              <div class="mb-light" style="color:${_stateColor(it)}">${_stateLabel(it)}</div>
            </div>`;
          }).join("");
      }).join("");
      // ---- 被过滤掉的（当前配队不存在）----
      function _namesOf(map, n) {
        return [...map.keys()].slice(0, n).join("、") + (map.size > n ? "…" : "");
      }
      const _hidTot = _col.hidden.chars.size + _col.hidden.sets.size + _col.hidden.weapons.size;
      const hiddenHtml = _hidTot ? `<div class="mb-hidden">
        已隐藏 ${_hidTot} 组「当前配队不存在」的条目：
        角色 ${_col.hidden.chars.size} 组${_col.hidden.chars.size ? "（" + diagEsc(_namesOf(_col.hidden.chars, 6)) + "）" : ""}
        ｜ 套装 ${_col.hidden.sets.size} 组${_col.hidden.sets.size ? "（" + diagEsc(_namesOf(_col.hidden.sets, 6)) + "）" : ""}
        ｜ 武器 ${_col.hidden.weapons.size} 组${_col.hidden.weapons.size ? "（" + diagEsc(_namesOf(_col.hidden.weapons, 6)) + "）" : ""}
        ${_col.hidden.selfOnly ? "<br>另有 " + _col.hidden.selfOnly + " 条只作用于队友自身（本行吃不到），已折叠。" : ""}
      </div>` : (_col.hidden.selfOnly ? `<div class="mb-hidden">另有 ${_col.hidden.selfOnly} 条只作用于队友自身（本行吃不到），已折叠。</div>` : "");
      // ★ v419 迁移批 4-5：轴行手填字段（以前这里是 `chrCN(row.chr) === "菲比"` 的专用块）
      //   现在按 `DATA_AXIS_FIELDS` 声明渲染 —— 没有声明的角色返回空串，加字段只改数据。
      const afHtml = AxisFieldsHtml(row);
      body.innerHTML = `
        <div class="diag-sec"><h4>原始技能文本（data/角色-技能.js）</h4>
          <div style="font-size:12px;color:#cfe0f7;line-height:1.7;white-space:pre-wrap;max-height:240px;overflow:auto;background:#121826;border:1px solid #2a3344;border-radius:6px;padding:10px">${diagEsc(sd.desc || "（该技能没有 desc 文本）")}</div>
        </div>
        <div class="diag-sec"><h4>自动开关（勾选 = 关闭）</h4>
          <label style="display:block;font-size:12px;margin:4px 0"><input type="checkbox" id="manSkipBuffs" ${row.skipBuffs?"checked":""}> 关闭本行触发的 buff（武器/套装/共鸣链）</label>
          <label style="display:block;font-size:12px;margin:4px 0"><input type="checkbox" id="manSkipEffects" ${row.skipEffects?"checked":""}> 关闭本行挂效应（光噪/偏移/异常）</label>
          <label style="display:block;font-size:12px;margin:4px 0"><input type="checkbox" id="manSkipUtility" ${row.skipUtility?"checked":""}> 关闭本行治疗/护盾/抗打断/牵引</label>
        </div>
        <div class="diag-sec"><h4>本行实际生效状态</h4>
          <div style="font-size:12px;color:${_liveNames.length ? "#6fdc8c" : "#8fa6c2"};line-height:1.7">
            ${_curHit ? (_liveNames.length ? "● 当前自动生效：" + _liveNames.map(diagEsc).join("；") : "○ 当前没有自动生效的 buff") : "（尚未计算，先点一次刷新）"}
          </div>
          <div style="font-size:11px;color:#8fa6c2;margin-top:4px">
            灯 = 最近一次计算本行是否真吃到；改完三态后点「应用到本行」会自动重算并刷新灯。
          </div>
        </div>
        <div class="diag-sec"><h4>共鸣链绑定（当前 ${_chainNow} 链）</h4>
          <div class="diag-buffs" style="max-height:260px;overflow:auto">${chainHtml}</div>
        </div>
        ${afHtml}
        <div class="diag-sec">
          <h4 style="display:flex;align-items:center;gap:8px">逐条 buff 开关（三态）
            <button class="echo-add" style="margin-left:auto;font-size:11px" onclick="resetManualStates()">本行全部恢复自动</button>
          </h4>
          <div style="font-size:11px;color:#8fa6c2;line-height:1.7;margin-bottom:4px">
            当前配队：<b style="color:#e8a33d">${diagEsc(tc.cn.join(" + "))}</b>。
            只列当前配队里真实存在的角色技能/共鸣链、武器、声骸套装；队友的团队效果排在本角色之后。
            <b style="color:#6fdc8c">强制生效</b>（本行强制触发；有持续时间的会继续作用于后续行） / <b style="color:#e8a33d">自动</b> / <b style="color:#c96f6f">强制不触发</b>（只影响本行：不吃、也不由本行触发）。
          </div>
          ${tc.keys.some(function (k) { return chrSame(k, row.chr); }) ? ""
            : '<div style="color:#e8a33d;font-size:11px;margin:2px 0 6px">⚠ 本行角色「' + diagEsc(cn) + '」不在当前配队（TEAM）里：本行只列该角色自己的 buff，队友/套装/武器按配队过滤。</div>'}
          <div class="diag-buffs">${_groupsHtml || '<div class="diag-buff off">当前配队没有可列出的 buff（检查配队/声骸/武器）</div>'}</div>
          ${hiddenHtml}
        </div>`;
      modal.classList.add("open");
    }
    function closeManualModal(){
      const m=document.getElementById("manualModal"); if(m) m.classList.remove("open");
    }
    function resetManualStates(){
      const row = axisState[MANUAL_ROW_IDX]; if(!row) return;
      row.buffStates = {}; row.offBuffs = [];
      renderAxisTable(); recalc();
      openManualModal(MANUAL_ROW_IDX);
    }
    function applyManualModal(){
      const row = axisState[MANUAL_ROW_IDX]; if(!row) return;
      const cb = function(id){ const e=document.getElementById(id); return !!(e && e.checked); };
      row.skipBuffs = cb("manSkipBuffs");
      row.skipEffects = cb("manSkipEffects");
      row.skipUtility = cb("manSkipUtility");
      // ★ v419 迁移批 4-5：轴行手填字段按声明写回（旧写法只认菲比的 manFeiQy / manFeiFy 两个 id）
      AxisFieldsApply(row, function (f) {
        const el = document.getElementById(axisFieldId(f));
        return el ? el.value : undefined;
      });
      const st = {};
      const nodes = document.querySelectorAll(".manState");
      for (let i = 0; i < nodes.length; i++) {
        if (!nodes[i].checked) continue;
        const _id = nodes[i].getAttribute("data-bid");
        const _v = nodes[i].value;
        if (_id && (_v === "on" || _v === "off")) st[_id] = _v;
      }
      row.buffStates = st;
      normalizeBuffStates(row);
      renderAxisTable();
      recalc();
      openManualModal(MANUAL_ROW_IDX);   // 不关窗：直接刷新灯，改完立刻能看到是否生效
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
      uiCell();
    }
    function hitOfAxisRow(r, idx) {
      const hs = (typeof LAST_RES !== "undefined" && LAST_RES && LAST_RES.hits) || [];
      // v356：同角色/同技能/同时间可能有多行；优先用行号精确匹配，避免 ⚙ 的灯串到别的行
      if (idx != null) {
        for (let i = 0; i < hs.length; i++) {
          const h = hs[i];
          if (h && h.rowIdx === idx) return h;
        }
      }
      for (let i = 0; i < hs.length; i++) {
        const h = hs[i];
        if (h && chrSame(h.chr, r.chr) && (h.sid === r.skill || h.code === r.skill) && Math.abs((h.t || 0) - (r.t || 0)) < 1e-6) return h;
      }
      return null;
    }
    /* ============================================================
       ★ v388：资源（韶光）自动 / 手填切换 —— 界面入口
       ------------------------------------------------------------
       两条通道共用同一份数据：
         · FEATURES.resAuto[角色名]  = 该资源的获取侧总开关（默认 true，按 data\机制-状态.js 的 DATA_RES_GAIN）
         · 轴行 r.res > 0            = 手填层数（**优先**：以手填为起点，本次施放消耗掉）
       所以「自动」= 开关开 + 该行留空；「手填」= 该行填了值（开关关掉时全部按手填走）。
       ============================================================ */
    function resNameOfChr(chr) {
      const tbl = window.DATA_RES_GAIN || {};
      const n = Object.keys(tbl).find(function (k) { return k.charAt(0) !== "_" && chrCN(chr) === k; });
      if (n && tbl[n].resName) return tbl[n].resName;
      // ★ v419 迁移批 4-5：资源列「这一列对这个角色是什么」→ `data\机制-状态.js` 的 DATA_AXIS_RES_COL
      //   （丹瑾 彤华 / 赞妮 焰光 / 达妮娅 黯核 / 心 霆心域 / 景燃 命火；纯展示，不进计算）
      const col = window.DATA_AXIS_RES_COL || {};
      const c = col[chrCN(chr)];
      return (c && c.label) ? c.label : "资源";
    }
    function setRowResAuto(idx, on) {
      const r = axisState[idx];
      if (!r) return;
      const sd = skillDef(r.chr, r.skill);
      const cap = sd.resMax || (Number((window.DATA_RES_GAIN || {})[chrCN(r.chr)] && (window.DATA_RES_GAIN || {})[chrCN(r.chr)].cap) || 50);
      if (on) {
        r.res = 0;                       // 0 = 留空 = 自动累积
        if (FEATURES.resAuto) FEATURES.resAuto[chrCN(r.chr)] = true;
      } else {
        const h = hitOfAxisRow(r, idx);
        let v = (h && h.shgSpend && h.shgSpend.use) || 0;   // 以上一轮自动用掉的层数起填
        if (!(v > 0)) v = cap;
        r.res = Math.max(1, Math.min(cap, v));
      }
      uiCell();
    }
    function setResAutoGlobal(chr, on) {
      FEATURES.resAuto = FEATURES.resAuto || {};
      FEATURES.resAuto[chr] = !!on;
      axisState.forEach(function (r, idx) {
        if (!r || chrCN(r.chr) !== chr) return;
        // ★ lane-ev1：事件行没有技能（`skillDef` 为 null）—— 不参与「资源列自动/手填」的换算
        if (String(r.event || "") !== "") return;
        const sd = skillDef(r.chr, r.skill);
        if (!sd || !sd.resPerPoint) return;
        const cap = sd.resMax || 50;
        if (on) { r.res = 0; return; }                        // 自动：清空手填值
        const h = hitOfAxisRow(r, idx);
        let v = (h && h.shgSpend && h.shgSpend.use) || 0;
        if (!(v > 0)) v = cap;
        r.res = Math.max(1, Math.min(cap, v));                // 手填：以刚才自动的层数起填
      });
      uiCell();
    }
    window.setRowResAuto = setRowResAuto;
    window.setResAutoGlobal = setResAutoGlobal;
    window.resNameOfChr = resNameOfChr;

    /* ============================================================
       条件列（v392 · B12-C1）—— 轴行「条件」= 把真条件门按数值判定
       ------------------------------------------------------------
       数据结构：
         轴行 `axisState[i].cond = { "彤华": 60, "目标生命": 65 }`（稀疏，只存填过的术语）
         顶部条件条 `COND_GLOBAL = { "自身生命": 45 }`（全轴共用；行内优先）
         条目侧 `DATA_BUFFS[].cond = { "彤华": {op:">=", v:60} }` + `condText`（原文措辞）
       判定：`Engine.Cond.gate()` —— 填了 → 数值判定；没填 → 回落「满足」勾选（向后兼容）。
       界面文案一律用游戏术语（DATA_COND_TERMS 的 label/hint），不暴露英文字段名。
       ============================================================ */
    // 该角色（本行）用得到哪些条件术语：来自「会作用到他」的条目（含通配条目）
    function condKeysOf(chr) {
      const out = [];
      const B = (window.DATA_BUFFS || []);
      const cn = chrCN(chr);
      for (let i = 0; i < B.length; i++) {
        const b = B[i];
        if (!b || !b.cond) continue;
        if (!(b.chr === "*" || chrSame(b.chr, chr) || chrCN(b.chr) === cn)) continue;
        for (const k in b.cond) if (out.indexOf(k) < 0) out.push(k);
      }
      return out;
    }
    // 该行「条件」的可写术语（含顶部条件条已填的 + 本行已填的，便于显示/解析裸数字）
    function condKeysOfRow(r) {
      const keys = condKeysOf(r && r.chr);
      const add = (o) => { if (!o) return; for (const k in o) if (keys.indexOf(k) < 0) keys.push(k); };
      add(COND_GLOBAL);
      add(r && r.cond);
      return keys;
    }
    function condTextOfRow(r) {
      if (!r || !r.cond) return "";
      const parts = [];
      for (const k in r.cond) parts.push(k + "=" + r.cond[k]);
      return parts.join(" ");
    }
    // 该行条件命中/未命中（给单元格下面的小字用）
    function condStateOfRow(r) {
      if (!COND_GLOBAL && !(r && r.cond)) return "";
      const vals = {};
      const put = (o) => { if (!o) return; for (const k in o) { const v = Number(o[k]); if (isFinite(v)) vals[k] = v; } };
      put(COND_GLOBAL); put(r && r.cond);
      const B = (window.DATA_BUFFS || []);
      const cn = chrCN(r && r.chr);
      const hit = [], miss = [], open = [];
      for (let i = 0; i < B.length; i++) {
        const b = B[i];
        if (!b || !b.cond) continue;
        if (!(b.chr === "*" || chrSame(b.chr, r.chr) || chrCN(b.chr) === cn)) continue;
        const g = Engine.Cond.gate(b, vals);
        const txt = Engine.Cond.why(b, vals);
        if (g === true) hit.push(txt); else if (g === false) miss.push(txt); else open.push(txt);
      }
      const bits = [];
      if (hit.length) bits.push("✔ " + hit[0]);
      if (miss.length) bits.push("✘ " + miss[0]);
      if (!hit.length && !miss.length && open.length) bits.push("未填→按「满足」");
      return bits.join(" ｜ ");
    }
    function setRowCond(idx, text) {
      const r = axisState[idx];
      if (!r) return;
      const keys = condKeysOfRow(r);
      const parsed = Engine.Cond.parse(text, keys.length === 1 ? keys[0] : null);
      r.cond = parsed.values;
      if (parsed.bad && parsed.bad.length) {
        const el = document.getElementById("saveHint");
        if (el) el.textContent = "条件里这些写法没认出来：" + parsed.bad.join("、") + "（写法：彤华=60）";
      }
      uiCell();
    }
    function setCondGlobal(key, val) {
      COND_GLOBAL = COND_GLOBAL || {};
      const v = (val === null || val === undefined || val === "") ? "" : Number(val);
      if (v === "" || !isFinite(v)) delete COND_GLOBAL[key];
      else COND_GLOBAL[key] = v;
      uiCell();
    }
    // 顶部条件条：只列「当前轴里角色真的会用到」的术语，避免一大片空输入框
    function renderCondBar() {
      const bar = document.getElementById("condBar");
      if (!bar) return;
      const keys = [];
      (axisState || []).forEach(function (r) {
        if (!r) return;
        condKeysOfRow(r).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      });
      if (!keys.length) { bar.innerHTML = ""; return; }
      const T = Engine.Cond.terms();
      const parts = keys.map(function (k) {
        const meta = T[k] || {};
        const cur = (COND_GLOBAL && COND_GLOBAL[k] != null) ? COND_GLOBAL[k] : "";
        return '<label style="margin-right:10px;white-space:nowrap;cursor:help" title="' + diagEsc(meta.hint || k) + '">'
          + (cur !== "" ? '<b style="color:var(--gold)">' + diagEsc(k) + '</b>' : diagEsc(k))
          + '<input type="number" step="1" value="' + cur + '" style="width:58px;margin-left:3px;font-size:11px;padding:1px 4px' + (cur !== "" ? ";border-color:var(--gold);color:var(--gold)" : "") + '"'
          + ' placeholder="未填" onchange="setCondGlobal(\'' + k + '\', this.value)">'
          + '<span style="opacity:.7">' + diagEsc(meta.unit || "") + '</span></label>';
      });
      bar.innerHTML = '<span style="color:var(--txt3)">条件（全轴共用，行内优先）：</span>' + parts.join("")
        + '<span style="opacity:.75">　留空 = 该条不按数值判定，回落轴行「满足」勾选（旧口径）</span>';
    }
    window.setRowCond = setRowCond;
    window.setCondGlobal = setCondGlobal;
    window.condKeysOf = condKeysOf;

    /* ============================================================
       renderAxisTable() —— 输出轴表格渲染
       ------------------------------------------------------------
       数据源：axisState（全局，行对象）
       每行读取：
         r.t / r.chr / r.skill / r.mult / r.times / r.res / r.spend / r.pre / r.flag / r.cond / r.note
       展示分支：
         sd.resPerPoint → 显示资源列；否则显示 —
         _mapped        → 该技能已接手动前置；否则前置框变灰
         _h             → hitOfAxisRow(r) 的实际命中，用于焰光/偏谐/轨迹小标签
         condKeysOfRow  → v392 条件列：该角色用得上的条件术语（没条件门的行显示 —）
       编辑入口：
         onchange 直接改 axisState[i]，随后 recalc()
         🔍 调 openRowDiag(i)
         角色下拉的模态徽章调 cycleMode(chr)
       ★ 表格只负责显示/收集，不在这里算伤害。
       ============================================================ */
    // ★ v424 批 5-2（A1 · 97 号 §A1）：轴行「重新进战」的专用渲染
    //   它是一行**时刻标记**（不是技能）：倍率 / 资源 / 消耗 / 次数 / 前置 / 满足 / 条件 这些列对它没有意义，
    //   统一显示「—」；时间、角色、技能下拉、备注、行操作照旧可用（拖拽排序 / 插入 / 删除都照旧）。
    //   诊断按钮不给 —— 这一行没有命中可查（省得用户点开看到一片 0 以为出错）。
    function enterRowHtml(r, idx) {
      const opts = skillOptionsFor(r.chr, r.skill);
      const cOpts = charOptions(r.chr);
      return `<tr style="background:rgba(124,196,255,.05)">
      <td class="idx" draggable="true" ondragstart="axisDragStart(${idx})" ondragover="event.preventDefault()" ondrop="axisDrop(${idx})" ondragend="axisDragEnd()" style="cursor:grab" title="按住这一格拖动，可调整行顺序">${idx + 1}<span style="opacity:.45"> ⠿</span><span style="font-size:9px;color:#7cc4ff">进战</span></td>
      <td><input type="number" step="0.1" min="0" value="${r.t}" onchange="axisState[${idx}].t=parseFloat(this.value)||0;uiRecalc()"></td>
      <td><select onchange="axisState[${idx}].chr=this.value;axisState[${idx}].skill=firstSkillOf(this.value);uiCell()">${cOpts}</select>${modeBadgeHtml(r.chr)}</td>
      <td><select onchange="axisState[${idx}].skill=this.value;uiCell()">${opts}</select></td>
      <td style="font-size:11px;color:#7cc4ff">重新进战</td>
      <td style="text-align:center;color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="text-align:center;color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td title="${ENTER_SKILL.desc.replace(/"/g, "&quot;")}">
        <div style="font-size:12px;color:#7cc4ff">${ENTER_SKILL.name}</div>
        <div style="font-size:7px;color:var(--txt3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">只记「这一秒重新进战」，不算伤害</div>
      </td>
      <td>
        <input type="text" value="${r.note || ''}" placeholder="备注（第几波）" onchange="axisState[${idx}].note=this.value">
      </td>
      <td style="white-space:nowrap">
        <button class="del" style="color:var(--green,#5cc98d)" onclick="addRow(${idx})" title="在这一行【之后】插入一个新技能">⤵</button>
        <button class="del" onclick="moveRow(${idx},-1)" title="上移">↑</button>
        <button class="del" onclick="moveRow(${idx},1)" title="下移">↓</button>
        <button class="del" onclick="removeRow(${idx})" title="删除这一行">✕</button>
      </td>
    </tr>`;
    }
    /* ============================================================
       ★ v436 · 审视报告 R7①② —— 轴表刷新「rAF 合帧 + 局部行更新」
       ------------------------------------------------------------
       实测口径：真浏览器（Edge + file:// + 本地 echarts），探针 `_scripts\r7-perf-probe.js` 的 `PERF.battery()`
       —— 一次跑完整套，每档 9 次取中位数，**每一步都带「预设轴 67 行 KPI=2481431」基线门**（跑完四道门全过，
       中途轴被换掉/状态被污染会立刻露出来）。完整数据与报告见 `_work\R7-轴表性能-20261122.md`。
       【改前】（`_backup\v436-R7性能\pre\鸣潮伤害模拟器.html` 原样起页测）
         · 67 行轴：改「倍率」格（整表重建 + 重算）同步阻塞 **137.3ms** ／ 端到端 **164.6ms**
             分段：整表重建 21.5 ＋ 重算 115.3（模拟 9.2、**累计曲线 94.6**、饼图 5.3）
           改「时间」格（这一格改前就只重算、不重画表）42.3 ／ 58.4 —— 曲线段只有 24.6
         · 268 行轴：改「倍率」格同步阻塞 **490.7ms** ／ 端到端 **554.5ms**
             分段：整表重建 89.1 ＋ 重算 406.9（模拟 28.6、**累计曲线 367**、饼图 4.7）
           改「时间」格 81 ／ 118 —— 曲线段 44.2
         · ★ 值钱的一条：整表真正贵的不是那 89ms（纯 `innerHTML` 赋值实测 12ms ／ 54.8 万字符），
           而是它把紧随其后的**累计曲线**从 44.2ms 拖到 367ms（8.3 倍）—— 2.36 万个节点一作废，
           ECharts 在 `setOption` 里读容器尺寸就被强制同步重排。所以「不再整表重建」省的下的是这笔账。
         · 同一帧连改 20 格（拖拽改数 / 一行多格连改 / 批量粘贴）：268 行实测 **dispatch 10,915ms**、
           端到端 11,219.6ms —— 20 条全链路一条不落，主线程整段冻住。
         · DOM 节点：67 行轴表内 6,059（全文档 9,867）；268 行轴表内 23,645（全文档 28,407，option 8,376）
         · 焦点：「倍率」格里打字提交后 `document.activeElement` 变成 **BODY**（光标一起冲掉）；
           改一格之后**其余 66 行的 `tr` 对象全被换掉**（未变 0 ／ 被换 66）。
       【改后】同一条电池：67 行 0.1 ／ **59.2ms**、268 行 0.1 ／ **116.5ms**（曲线段 24.1 ／ 38.7）、
         20 格连改 dispatch **0.1ms** ／ 端到端 96.4ms（`merged:19`、链路 20→1、整表 0 次）、
         改一格只换那一行（其余 66 行 tr 一个没动）、焦点回到同一行同一格（文本格连光标选区 [3,5] 都原样）。
       这一层做两件事（③ 虚拟滚动按审视报告建议单独立项，本次不做；手机端 UI 一概不碰）：
         ① **合帧**：行内控件改动只「排期」（uiCell / uiRecalc / uiSave），同一帧内连改 N 格只跑 1 条链路。
            排期用 `requestAnimationFrame` —— 回调在本次事件循环末尾、**浏览器绘制之前** → 改一格仍然当场见效，
            不是等用户手动点重算；页签被切后台时 rAF 停摆，另挂一个 250ms `setTimeout` 兜底（两路只跑一条）。
            ★ 桩环境（`_scripts\回归探针.mjs` 的 `requestAnimationFrame: () => 0` 给了 id 却永不回调）拿不到
              真 rAF → **当场同步跑完**，既有测试「点一下控件就断言 LAST_RES」的语义一位不变。
         ② **局部行更新**：行模板**原样**抽成 `axisRowHtml(r, idx)`（一字未改，见 C438 的指纹自证），逐行算出
            HTML 与上一次落盘的比对，只 `replaceChild` 真正变化的那几行；行数/行身份（每行 t|chr|skill）变了
            才整表重建。顶部四条汇总条同样「内容没变就不写 DOM」。
       ★ 顺序照改前保留：**先重绘表**（行内 🎯/自动层数 仍取上一次模拟结果 = 改前既有口径，不趁机改语义）
         **再重算**。这样「渲染产物逐字节等于改前」能当硬证据用。
       ★ 坑（本次实测踩点，改这类局部更新务必带着跑）：`replaceChild` / `innerHTML=` 会把**焦点与光标选区**
         一起冲掉 —— 改前实测：编辑「倍率」格提交后 `document.activeElement` 变成 BODY。所以每一处 DOM 替换
         都走 `setInnerHtmlKeepFocus` / 行级 `captureFocus`+`restoreFocus`，按「**行内第几个 input/select +
         标签名 + type**」找回复原控件（**不新增任何属性**，否则渲染产物就变了、等价自证作废）。
       ============================================================ */
    let AXIS_ROW_HTML = [];     // 上一次落到 DOM 的每一行 HTML（局部更新的 diff 依据）
    let AXIS_ROW_SIG = "";      // 行身份签名：行数 + 每行 chr|skill（变了 → 只能整表重建；★ 不含时间，见 axisRowsSigOf）
    const AXIS_BAR_HTML = {};   // 顶部四条汇总条上一次落的 HTML（没变就不碰 DOM）
    const UI_TICK = { raf: 0, timer: 0, at: 0, table: 0, recalc: 0, save: 0, full: 0 };
    const UI_PERF = { flushes: 0, edits: 0, merged: 0, lastWaitMs: 0, lastWorkMs: 0, lastMode: "", lastChanged: 0, lastRows: 0, rowsWritten: 0, fulls: 0 };

    // ---- 焦点身份与找回（局部更新最容易踩的坑）----
    function axisCtlList(el) {
      if (!el || typeof el.querySelectorAll !== "function") return [];
      const l = el.querySelectorAll("input,select,textarea");
      return l ? Array.prototype.slice.call(l) : [];
    }
    // 记下「container 里当前聚焦的控件」的身份：先按直接子块（tbody 的 tr / tr 的 td）定位，
    // 再在该子块里按「第几个控件」定位；另存 tag/type/onchange 文本，控件数量变了也能按身份再找一次。
    // 焦点不在 container 里 → null（不用找回）。
    function captureFocus(container) {
      const ae = (typeof document !== "undefined") ? document.activeElement : null;
      if (!container || !ae || typeof container.contains !== "function") return null;
      if (!container.contains(ae)) return null;
      let scope = container, row = -1;
      const kids = container.children || [];
      for (let i = 0; i < kids.length; i++) {
        const k = kids[i];
        if (k && typeof k.contains === "function" && k.contains(ae)) { row = i; scope = k; break; }
      }
      const ctl = axisCtlList(scope);
      let ord = -1;
      for (let i = 0; i < ctl.length; i++) { if (ctl[i] === ae) { ord = i; break; } }
      if (ord < 0) return null;                       // 焦点在按钮上（点一下就走完）→ 与本次替换无关
      let sel = null;
      try { if (typeof ae.selectionStart === "number") sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) { sel = null; }
      const attr = function (n) { try { return typeof ae.getAttribute === "function" ? (ae.getAttribute(n) || "") : ""; } catch (e) { return ""; } };
      return { row: row, ord: ord, tag: ae.tagName, type: ae.type || "", oc: attr("onchange") || attr("onclick"), sel: sel };
    }
    function restoreFocus(container, snap) {
      if (!container || !snap) return false;
      let scope = container;
      if (snap.row >= 0) {
        const kids = container.children || [];
        scope = kids[snap.row];
        if (!scope) return false;                     // 那一行/格没了 → 宁可不找回
      }
      const ctl = axisCtlList(scope);
      const same = function (e) {
        if (!e || e.tagName !== snap.tag || (e.type || "") !== snap.type) return false;   // 身份不符宁可不找回（防错焦）
        if (!snap.oc) return true;
        let oc = "";
        try { oc = typeof e.getAttribute === "function" ? (e.getAttribute("onchange") || "") : ""; } catch (e2) { }
        return oc === snap.oc;
      };
      let el = ctl[snap.ord];
      if (!same(el)) {
        el = null;
        for (let i = 0; i < ctl.length; i++) { if (same(ctl[i])) { el = ctl[i]; break; } }   // 同行内控件数变了 → 按 onchange 再找
      }
      if (!el) return false;
      try { el.focus(); } catch (e) { return false; }
      if (snap.sel && typeof el.setSelectionRange === "function") {
        try { el.setSelectionRange(snap.sel[0], snap.sel[1]); } catch (e) { /* number 框不支持选区：保住焦点就够了 */ }
      }
      return true;
    }
    // 整块替换 innerHTML，并把焦点找回原位（轴表 tbody 与四条汇总条共用这一条）
    function setInnerHtmlKeepFocus(el, html) {
      if (!el) return false;
      const snap = captureFocus(el);
      el.innerHTML = html;
      if (snap) restoreFocus(el, snap);
      return true;
    }
    // 把一行 HTML 变成可插入的 <tr> 节点；桩 DOM / 不支持 template → null（调用方退回整表重建）
    function axisRowNode(html) {
      if (typeof document === "undefined" || !document.createElement) return null;
      try {
        const tpl = document.createElement("template");
        tpl.innerHTML = String(html).trim();
        const node = tpl.content ? tpl.content.firstElementChild : null;
        return (node && String(node.tagName).toUpperCase() === "TR") ? node : null;
      } catch (e) { return null; }
    }
    // 纯函数（不碰 DOM，测试可直接喂数组断言）：行数/行身份变了 → 整表；否则只报下标不同的行
    function axisRowsDiff(prev, next, structural) {
      if (structural || !Array.isArray(prev) || !Array.isArray(next) || prev.length !== next.length) {
        return { full: true, changed: next.map(function (_, i) { return i; }) };
      }
      const changed = [];
      for (let i = 0; i < next.length; i++) { if (prev[i] !== next[i]) changed.push(i); }
      return { full: false, changed: changed };
    }
    // 只把「决定行模板长什么样」的东西放进签名：角色 + 技能（技能决定下拉选项集合、专用控件块、进战行）。
    // ★ v436 实测修正：**时间不进签名**。第一版把 r.t 也塞进来，结果「改过一次时间之后的下一次改动」
    //   会被误判成结构变化 → 整表重建（真浏览器实测：改后 67 行 focus 那一步 lastMode=full、lastChanged=67、
    //   那一步整链 197.9ms，而正常 patch 只要 86.6ms）。而时间只是**内容**：别的行「前置」下拉里显示的
    //   「#5 @3.2s」这类文字变了，html 逐行比对照样会抓到并只换那些行（C442 的产物等价也证明了这点）。
    function axisRowsSigOf(rows) {
      const n = Array.isArray(rows) ? rows.length : 0;
      const parts = new Array(n);
      for (let i = 0; i < n; i++) {
        const r = rows[i];
        // ★ lane-ev1（EV-1）：事件行**没有 skill**、行模板由 `event` 类型决定 ⇒ 事件类型也要进签名
        //   （否则在事件行上把「受击」改成「切模态」，这一行不会重建模板）。非事件行签名逐字不变。
        parts[i] = r ? (r.chr + "|" + String(r.skill) + (String(r.event || "") ? "|ev:" + String(r.event) : "")) : "-";
      }
      return n + "#" + parts.join(";");
    }
    // 旧轴数据兼容：缺 res/times 的自动补默认值（原样从 renderAxisTable 搬出来，两条路径都要跑）
    function normalizeAxisRows() {
      for (const r of axisState) {
        if (r && r.res === undefined) r.res = 0;
        if (r && r.times === undefined) r.times = 1;
        if (r && r.pre === undefined) r.pre = 0;
        if (r && r.spend === undefined) r.spend = null;
        if (r && r.skipBuffs === undefined) r.skipBuffs = false;
        if (r && r.skipEffects === undefined) r.skipEffects = false;
        if (r && r.skipUtility === undefined) r.skipUtility = false;
        if (r) normalizeBuffStates(r);            // v356：offBuffs → buffStates 三态
        if (r && r.flag === undefined) r.flag = false;
        // ★ v392 条件列：旧档 / 旧方案没有 cond 字段 → 补空对象（不填 = 回落「满足」，行为不变）
        if (r && (r.cond === undefined || r.cond === null || typeof r.cond !== "object")) r.cond = {};
      }
    }
    // 顶部三条汇总条的 HTML（第四条「条件条」由 renderCondBar 自己渲染，保持原样）
    function axisBarHtml(id) {
      if (id === "resAutoBar") {
        // ★ v388：资源（韶光）总开关条 —— 与「资源」列的行内勾选同步，文案用游戏术语
        const tbl = window.DATA_RES_GAIN || {};
        const inTeam = Object.keys(tbl).filter(function (k) { return k.charAt(0) !== "_"; })
          .filter(function (n) { return axisState.some(function (r) { return r && chrCN(r.chr) === n; }); });
        if (!inTeam.length) return "";
        return inTeam.map(function (n) {
          const on = !!(FEATURES.resAuto && FEATURES.resAuto[n]);
          const nm = tbl[n].resName || "资源";
          return '<label style="cursor:pointer;color:' + (on ? "var(--gold)" : "var(--txt3)") + '">'
            + '<input type="checkbox" ' + (on ? "checked" : "") + ' style="width:13px;height:13px;accent-color:var(--gold);cursor:pointer;vertical-align:-2px"'
            + ' onchange="setResAutoGlobal(\'' + n + '\', this.checked)"'
            + ' title="勾选=按原文自动积累（同类属性 3 秒 1 次；延奏【驭时】窗口内 1 秒 1 次、持续 20 秒）；取消=改为手填层数">'
            + " " + n + "·" + nm + "：" + (on ? "自动积累" : "手填层数") + "</label>";
        }).join("　");
      }
      // ★ v430 未建模批 2：**轴级输入条**（目标档位 / 目标阶级 / 谐振层数）；声明在 `data\机制-状态.js`
      if (id === "axisInBar") return (window.AxisIn && window.AxisIn.html) ? window.AxisIn.html() : "";
      // ★ v423：近似机制汇总条（当前哪些近似项开着）
      if (id === "approxBar") return (window.Approx && window.Approx.barHtml) ? window.Approx.barHtml() : "";
      return "";
    }
    function renderAxisBars() {
      ["resAutoBar", "axisInBar", "approxBar"].forEach(function (id) {
        let html = "";
        try { html = axisBarHtml(id); } catch (e) { html = AXIS_BAR_HTML[id] || ""; }
        if (AXIS_BAR_HTML[id] === html) return;          // 内容没变 → 一次 DOM 写都不做
        const el = document.getElementById(id);
        if (!el) return;
        setInnerHtmlKeepFocus(el, html);
        AXIS_BAR_HTML[id] = html;
      });
      renderCondBar();   // v392：顶部条件条（全轴共用）随轴刷新
    }
    function axisRowsHtmlList() { return axisState.map(function (r, idx) { return axisRowHtml(r, idx); }); }
    /* 局部行更新：只换真正变化的行。
       opt = { tbody, htmlList, sig, forceFull, mkRow }（测试可注入假 tbody / 假行节点，纯逻辑也能单测）
       · 桩 DOM（node 回归探针）里 tbody.children 恒为空 → 自动退回整表 innerHTML（既有测试语义不变）
       · 返回 { mode:"patch"|"full", changed:[下标], rows:N } */
    function patchAxisRows(opt) {
      opt = opt || {};
      normalizeAxisRows();
      renderAxisBars();
      const body = (opt.tbody !== undefined) ? opt.tbody : document.getElementById("axisBody");
      const list = opt.htmlList || axisRowsHtmlList();
      const sig = (opt.sig !== undefined) ? opt.sig : axisRowsSigOf(axisState);
      const d = axisRowsDiff(AXIS_ROW_HTML, list, !!opt.forceFull || sig !== AXIS_ROW_SIG);
      const nDom = (body && body.children) ? body.children.length : -1;
      AXIS_ROW_HTML = list; AXIS_ROW_SIG = sig;
      const full = function (reason, ret) {
        UI_PERF.fulls++;
        if (body) setInnerHtmlKeepFocus(body, list.join(""));
        UI_PERF.lastMode = "full"; UI_PERF.lastChanged = list.length; UI_PERF.lastRows = list.length;
        UI_PERF.rowsWritten += list.length;
        ret = ret || {}; ret.mode = "full"; ret.rows = list.length; ret.reason = reason;
        return ret;
      };
      if (d.full) return full(d.reason || "struct");
      if (nDom !== list.length) return full("dom");                       // 行数与 DOM 对不上（桩 DOM 也走这条）
      if (!d.changed.length) {
        UI_PERF.lastMode = "patch"; UI_PERF.lastChanged = 0; UI_PERF.lastRows = list.length;
        return { mode: "patch", changed: [], rows: list.length };
      }
      const mk = opt.mkRow || axisRowNode;
      const changed = d.changed.slice();
      for (const i of changed) {
        const node = mk(list[i]);
        const old = body.children[i];
        if (!node || !old || !old.parentNode || typeof old.parentNode.replaceChild !== "function") {
          return full("node", { changed: d.changed, tried: i });          // 拿不到可插的节点 → 整表重建（结果一致）
        }
        const snap = captureFocus(old);                                   // 焦点在被换掉的这一行里才非 null
        old.parentNode.replaceChild(node, old);
        if (snap) restoreFocus(node, snap);
        UI_PERF.rowsWritten++;
      }
      UI_PERF.lastMode = "patch"; UI_PERF.lastChanged = changed.length; UI_PERF.lastRows = list.length;
      return { mode: "patch", changed: changed, rows: list.length, written: changed.length };
    }
    // ---- ① 合帧调度 ----
    function uiFlush() {
      if (UI_TICK.raf) { try { if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(UI_TICK.raf); } catch (e) { } UI_TICK.raf = 0; }
      if (UI_TICK.timer) { try { if (typeof clearTimeout === "function") clearTimeout(UI_TICK.timer); } catch (e) { } UI_TICK.timer = 0; }
      const wantTable = !!UI_TICK.table, wantRecalc = !!UI_TICK.recalc, wantSave = !!UI_TICK.save, full = !!UI_TICK.full;
      const t0 = performance.now();
      UI_PERF.lastWaitMs = +(t0 - UI_TICK.at).toFixed(2);
      UI_TICK.table = UI_TICK.recalc = UI_TICK.save = UI_TICK.full = 0;
      if (wantTable) patchAxisRows({ forceFull: full });   // ② 先重绘（与改前 `renderAxisTable(); recalc()` 同序）
      if (wantRecalc) recalc();                             // 再重算（recalc 内部照旧节流存档 / 画图 / 面板）
      if (wantSave) saveState();
      UI_PERF.flushes++;
      UI_PERF.lastWorkMs = +(performance.now() - t0).toFixed(2);
      return true;
    }
    // 排期：cell = 重绘 + 重算（值改动）/ recalc = 只重算（时间·前置·满足这类不改本格以外文字的列）
    //      save = 重绘 + 重算 + 落存档（近似开关与手填、轴级输入三件套）/ full = 重绘走整表
    function uiSchedule(kind) {
      UI_TICK.edits = (UI_TICK.edits || 0) + 1; UI_PERF.edits++;
      if (UI_TICK.raf || UI_TICK.timer || UI_TICK.table || UI_TICK.recalc || UI_TICK.save) UI_PERF.merged++;   // 本帧已有队 → 并帧
      else UI_TICK.at = performance.now();
      if (kind === "recalc") UI_TICK.recalc = 1;
      else if (kind === "save") { UI_TICK.table = 1; UI_TICK.recalc = 1; UI_TICK.save = 1; }
      else if (kind === "full") { UI_TICK.table = 1; UI_TICK.recalc = 1; UI_TICK.full = 1; }
      else { UI_TICK.table = 1; UI_TICK.recalc = 1; }
      if (UI_TICK.raf || UI_TICK.timer) return "queued";
      let rafId = 0;
      if (typeof requestAnimationFrame === "function") {
        try { rafId = requestAnimationFrame(function () { UI_TICK.raf = 0; uiFlush(); }) || 0; } catch (e) { rafId = 0; }
      }
      if (rafId) {
        UI_TICK.raf = rafId;
        // 页签在后台时 rAF 停摆 → 兜底跑一次（uiFlush 会取消另一路，两条路只跑一条链路）
        try { if (typeof setTimeout === "function") UI_TICK.timer = setTimeout(function () { UI_TICK.timer = 0; uiFlush(); }, 250) || 0; } catch (e) { }
        return "queued";
      }
      uiFlush();     // ★ 拿不到真 rAF（含 node 回归探针的 `() => 0`）→ 当场同步跑完，既有测试语义一位不变
      return "sync";
    }
    window.uiCell = function () { return uiSchedule("cell"); };
    window.uiRecalc = function () { return uiSchedule("recalc"); };
    window.uiSave = function () { return uiSchedule("save"); };
    window.uiFull = function () { return uiSchedule("full"); };
    const AxisUi = {
      edit: window.uiCell, recalc: window.uiRecalc, save: window.uiSave, full: window.uiFull,
      schedule: uiSchedule, flushNow: uiFlush,
      // 读之前先清账：别让「刚改的还没算」流到诊断弹窗 / 导出这类读结果的地方
      flush: function () { if (UI_TICK.raf || UI_TICK.timer || UI_TICK.table || UI_TICK.recalc || UI_TICK.save) return uiFlush(); return false; },
      tick: UI_TICK, perf: UI_PERF, bars: AXIS_BAR_HTML,
      rowCache: function () { return AXIS_ROW_HTML; }, sigNow: function () { return AXIS_ROW_SIG; },
      diff: axisRowsDiff, sig: axisRowsSigOf, rowsHtml: axisRowsHtmlList, patch: patchAxisRows,
      rowNode: axisRowNode, captureFocus: captureFocus, restoreFocus: restoreFocus, setInnerHtmlKeepFocus: setInnerHtmlKeepFocus, ctlList: axisCtlList
    };
    window.AxisUi = AxisUi;

    /* ============================================================
       ★ lane-ev1（EV-1）：**轴级非伤害事件行**的模板
       ------------------------------------------------------------
       行形状（EV2 同款）：`{t, chr, event, mode?, target?, hpAfter?, note?}` —— **没有 skill**。
       这一行只表示「这一拍发生了一件事」：不产生命中、不显示伤害、不吃资源自动消耗、不进伤害账本
       （引擎侧在 `runSimulation` 建 `_axisPlay` 时摘掉；派发点见 `Mech.eventStep`）。
       为什么 UI 也得有一套：方案/存档里一旦有事件行，**原版页面**打开时也必须画得出来
       （否则 `axisRowHtml` 走技能行模板、`skillDef()` 为 null → 抛错 → 整张表白屏）。
       ============================================================ */
    const EVENT_KIND_META = {
      damaged: { label: "受击", tip: "某一拍被打到（不掉血、不算伤害；只派发 on:\"damaged\" 规则），可选 target / hpAfter" },
      revive: { label: "复活", tip: "某一拍复活（只派发 on:\"revive\" 规则），可选 target / hpAfter" },
      fieldEnter: { label: "进场地", tip: "某一拍走进某个场地/区域（只派发 on:\"fieldEnter\" 规则；初始编队**不**自动派发）" },
      modeSwitch: { label: "切模态", tip: "切到另一个共鸣模态：此后的规则按新模态读（mode 必填；旧模态的层数/持续窗到此结束，切回不复活）" },
      lockOn: { label: "锁定", tip: "某一拍锁定目标（只派发 on:\"lockOn\" 规则），可选 target" },
      // ★ parallel/switchtarget（C681）：第六类 —— **切当前目标**（多怪队列里换一只）。
      //   `target` 必填（名字 / monId / 内部键 / 「怪·默认怪」别名）；单怪队列下不可用（fail-closed，不清任何状态）。
      //   切走那一拍：旧目标的效应层与偏谐槽清零（与死亡转火同一口径）+ 目标作用域资源镜像换到新目标。
      switchTarget: { label: "切目标", tip: "切到队列里的另一只怪（target 必填）：切走那一拍清旧目标的效应层数与偏谐槽，目标作用域资源换到新目标；单怪队列下无效（fail-closed）" },
      // ★ parallel/down（C682）：失去意识 —— 主体 = 倒下的那位角色；工具只看事件、不看角色名
      down: { label: "失去意识", tip: "某一拍该角色失去意识（只派发 on:\"down\" 规则，例如清宵的【凝识】停止获取并清空已有层），可选 target / note" },
    };
    function eventRowHtml(r, idx) {
      const kind = String(r.event || "");
      const meta = EVENT_KIND_META[kind] || { label: kind || "事件", tip: "未知事件类型（引擎会拒收，只记 __EV_MISS）" };
      const cOpts = charOptions(r.chr);
      const modes = CHAR_MODES[chrCN(r.chr)] || null;
      const modeCell = (kind === "modeSwitch")
        ? (modes
          ? `<select onchange="axisState[${idx}].mode=this.value;uiCell()">`
            + modes.map(m => `<option value="${m}" ${m === r.mode ? "selected" : ""}>${m}</option>`).join("")
            + `</select>`
          : `<input type="text" value="${r.mode || ''}" placeholder="模态名" style="width:78px"
               onchange="axisState[${idx}].mode=this.value.trim()||null;uiCell()">`)
        : `<input type="text" value="${r.mode || ''}" placeholder="（可选）" style="width:78px"
             onchange="axisState[${idx}].mode=this.value.trim()||null;uiCell()">`;
      return `<tr style="background:rgba(226,109,92,.06)">
      <td class="idx" draggable="true" ondragstart="axisDragStart(${idx})" ondragover="event.preventDefault()" ondrop="axisDrop(${idx})" ondragend="axisDragEnd()" style="cursor:grab" title="按住这一格拖动，可调整行顺序">${idx + 1}<span style="opacity:.45"> ⠿</span><span style="font-size:9px;color:#e26d5c">事件</span></td>
      <td><input type="number" step="0.1" min="0" value="${r.t}" onchange="axisState[${idx}].t=parseFloat(this.value)||0;uiRecalc()"></td>
      <td><select onchange="axisState[${idx}].chr=this.value;uiCell()">${cOpts}</select>${modeBadgeHtml(r.chr)}</td>
      <td style="color:var(--txt3)">—（事件行无技能）</td>
      <td><select class="type-sel" onchange="axisState[${idx}].event=this.value;uiCell()"
            title="${meta.tip}">${Object.keys(EVENT_KIND_META).map(k => `<option value="${k}" ${k === kind ? "selected" : ""}>${EVENT_KIND_META[k].label}</option>`).join("")}</select>
        <div style="font-size:10px;color:#e26d5c">${meta.label}</div></td>
      <td style="text-align:center;color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td style="text-align:center;color:var(--txt3)">—</td>
      <td style="color:var(--txt3)">—</td>
      <td>
        <div style="font-size:10px;color:var(--txt3);display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span title="切模态的目标模态（modeSwitch 必填）">模态 ${modeCell}</span>
          <label style="white-space:nowrap" title="事件对象（受击/复活/锁定的目标；switchTarget 必填 = 切到哪一只；只给规则读，不参与伤害）">对象
            <input type="text" value="${r.target == null ? '' : r.target}" placeholder="（可选）" style="width:64px"
              onchange="axisState[${idx}].target=this.value.trim()||null;uiCell()"></label>
          <label style="white-space:nowrap" title="事件之后的目标血量（只给规则读，不参与伤害）">血量
            <input type="number" step="1" min="0" value="${r.hpAfter == null ? '' : r.hpAfter}" placeholder="—" style="width:60px"
              onchange="axisState[${idx}].hpAfter=(this.value.trim()===''?null:Math.max(0,parseFloat(this.value)||0));uiCell()"></label>
        </div>
        <div style="font-size:7px;color:var(--txt3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${meta.tip}">事件行：只派发规则，不算伤害/不产生命中/不吃资源自动消耗</div>
      </td>
      <td>
        <input type="text" value="${r.note || ''}" placeholder="备注" onchange="axisState[${idx}].note=this.value">
      </td>
      <td style="white-space:nowrap">
        <button class="del" style="color:var(--green,#5cc98d)" onclick="addRow(${idx})" title="在这一行【之后】插入一个新技能">⤵</button>
        <button class="del" onclick="moveRow(${idx},-1)" title="上移">↑</button>
        <button class="del" onclick="moveRow(${idx},1)" title="下移">↓</button>
        <button class="del" onclick="removeRow(${idx})" title="删除这一行">✕</button>
      </td>
    </tr>`;
    }
    function axisRowHtml(r, idx) {
        // ★ v424 批 5-2（A1）：进战行（时刻标记）走专用渲染
        if (r && String(r.skill) === ENTER_SKILL_ID) return enterRowHtml(r, idx);
        // ★ lane-ev1（EV-1）：**轴级非伤害事件行**（没有 skill）走专用渲染 —— 不显示伤害/倍率/资源，
        //   只显示「这一拍发生了什么」。没有这条分支的话，事件行会走技能行的模板：
        //   `skillDef()` 返回 null → 读 `sd.followUp` 直接抛错 → 整张轴表都画不出来（页面废掉）。
        if (r && String(r.event || "") !== "") return eventRowHtml(r, idx);
        const opts = skillOptionsFor(r.chr, r.skill);
        const sd = skillDef(r.chr, r.skill);
        const _coopFu = (sd.followUp || []).filter(f => (skillDef(r.chr, f.skill) || {}).coop);
        const _coopCount = (sd.coopSegments || []).length || _coopFu.length;
        const _coopDefault = (sd.coopSegments || []).length
          ? sd.hitMults[sd.coopSegments[0]] : (_coopFu.length ? (skillDef(r.chr, _coopFu[0].skill) || {}).mult : null);
        const cOpts = charOptions(r.chr);
        const _h = hitOfAxisRow(r, idx);            // 这一行的实际命中（含焰光/烈阳/光噪快照）
        const _mh = manualHintFor(r.chr, r.skill);
        const _mapped = !!MANUAL_HINTS[chrCN(r.chr) + "|" + String(r.skill)];
        const isCustom = (r.mult != null && r.mult !== "");
        return `<tr>
      <td class="idx" draggable="true" ondragstart="axisDragStart(${idx})" ondragover="event.preventDefault()" ondrop="axisDrop(${idx})" ondragend="axisDragEnd()" style="cursor:grab" title="按住这一格拖动，可调整行顺序">${idx + 1}<span style="opacity:.45"> ⠿</span><span class="diag-btn" onclick="event.stopPropagation();openRowDiag(${idx})" title="查看本行：吃到的buff、乘区、目标状态、手动列是否生效">🔍</span><span class="diag-btn" onclick="event.stopPropagation();openManualModal(${idx})" title="手动开关/原始技能文本：关闭自动 buff/效应/治疗护盾">⚙</span></td>
      <td><input type="number" step="0.1" min="0" value="${r.t}" onchange="axisState[${idx}].t=parseFloat(this.value)||0;uiRecalc()"></td>
      <td><select onchange="axisState[${idx}].chr=this.value;axisState[${idx}].skill=firstSkillOf(this.value);uiCell()">${cOpts}</select>${modeBadgeHtml(r.chr)}</td>
      <td><select onchange="axisState[${idx}].skill=this.value;uiCell()">${opts}</select></td>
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
           onchange="axisState[${idx}].mult=(this.value.trim()===''?null:parseFloat(this.value));uiCell()">
        ${_coopCount ? `<div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--line,#28384b)">
          <label style="display:block;font-size:10px;color:var(--gold)">协同单段（%）
            <input type="number" step="0.01" min="0" id="axcm_${idx}" aria-label="协同单段倍率（%）" value="${r.coopMult == null ? '' : r.coopMult}" placeholder="${_coopDefault}"
              style="width:72px;font-size:11px;padding:2px 4px;${r.coopMult != null ? 'border-color:var(--gold);color:var(--gold)' : ''}"
              title="本行 ${_coopCount} 个协同段单段倍率；玩家默认 ${_coopDefault}%，非官方确认值；留空恢复默认，0 表示协同单段伤害为 0"
              onchange="axisState[${idx}].coopMult=(this.value.trim()===''?null:Math.max(0,parseFloat(this.value)||0));uiCell()">
          </label>
          <div style="font-size:9px;color:var(--txt3)">玩家默认/可手填；0=协同单段伤害为0</div>
        </div>` : ""}</td>
      <td>${sd.resPerPoint
            ? (function () {
                // ★ v388：资源列 = 「自动 / 手填」切换 + 层数输入（自动时输入框只读）
                const _raOn = !!(FEATURES.resAuto && FEATURES.resAuto[chrCN(r.chr)]);
                const _isAuto = _raOn && !(r.res > 0);
                const _cap = sd.resMax || 50;
                const _useAuto = (_h && _h.shgSpend && !_h.shgSpend.manual) ? _h.shgSpend.use
                  : (_h && _h.zf && _h.zf.res > 0) ? _h.zf.res : null;
                const _used = (r.res > 0) ? r.res : _useAuto;
                const _modeTip = "勾选=按原文自动积累（" + (sd.resName || "资源") + "：属性/协同各按属性 3 秒 1 次，延奏【驭时】窗口内 1 秒 1 次、持续 20 秒）；取消=手填层数（以手填为起点，本次施放消耗掉）";
                return `<label style="display:flex;align-items:center;gap:3px;font-size:9px;cursor:pointer;white-space:nowrap;color:${_isAuto ? "var(--gold)" : "var(--txt3)"}" title="${_modeTip}">`
                  + `<input type="checkbox" ${_isAuto ? "checked" : ""} style="width:12px;height:12px;accent-color:var(--gold);cursor:pointer"`
                  + ` onchange="setRowResAuto(${idx}, this.checked)">${_isAuto ? "自动" : "手填"}</label>`
                  + `<input type="number" step="1" min="0" max="${_cap}" value="${r.res || 0}" ${_isAuto ? "disabled" : ""}
             style="width:56px;font-size:11px;padding:2px 4px;${_isAuto ? "opacity:.45" : ""}${(r.res > 0) ? ";border-color:var(--gold);color:var(--gold);font-weight:bold" : ""}"
             title="${sd.resName || '资源'}层数（0~${_cap}；勾「自动」时留空=自动累积）：每层使该技能倍率 +${sd.resPerPoint}%（本行倍率 ${sd.mult}${r.res ? (" + " + sd.resPerPoint + "×" + r.res + " = " + (sd.mult + sd.resPerPoint * r.res).toFixed(2)) : ""}）"
             onchange="axisState[${idx}].res=Math.max(0,Math.min(${_cap},parseInt(this.value)||0));uiCell()">`
                  + `<div style="font-size:9px;color:${_used ? "var(--gold)" : "var(--txt3)"};white-space:nowrap">`
                  + (_used
                    ? ((sd.resName || "") + " " + (_isAuto ? "自动 " : "手填 ") + _used + " → 倍率 " + (sd.mult + sd.resPerPoint * _used).toFixed(0))
                    : ((sd.resName || "") + " 自动（本行未消耗）"))
                  + `</div>`;
              })()
            : `<span style="font-size:10px;color:var(--txt3)">—</span>`}</td>
      <td><input type="number" step="1" min="0" value="${r.spend == null ? '' : r.spend}"
           style="width:46px;font-size:11px;padding:2px 4px;${r.spend != null ? "border-color:#e8a33d;color:#ffe1a6" : ""}"
           title="本行手动消耗：留空=自动；0=明确不消耗。赞妮 z13 填 0/40 控制倍率；z11/z12 只扣焰光，不加倍率"
           placeholder="自动"
           onchange="axisState[${idx}].spend=(this.value.trim()===''?null:Math.max(0,parseInt(this.value)||0));uiCell()"></td>
      <td><input type="number" step="1" min="1" value="${r.times || 1}"
           style="width:52px;font-size:11px;padding:2px 4px;${(r.times && r.times > 1) ? "border-color:var(--green,#5cc98d);color:var(--green,#5cc98d)" : ""}"
           title="伤害次数：实际伤害 = 单次伤害 × 次数（今汐韶光这类「倍率×次数」用）"
           onchange="axisState[${idx}].times=Math.max(1, parseInt(this.value)||1);uiCell()"></td>
      <td><input type="number" step="1" min="0" value="${r.pre || 0}"
           style="width:48px;font-size:11px;padding:2px 4px;${(r.pre && r.pre > 0) ? "border-color:var(--gold);color:var(--gold)" : ""}${_mapped ? "" : ";opacity:.55"}"
           title="${_mapped ? ("释放前填" + (_mh.what || "前置资源") + "；" + (_mh.note || "")) : "该技能未接入前置逻辑，填写不生效（点行号 🔍 查看）"}"
           placeholder="${_mapped ? (_mh.what || "") : "—"}"
           onchange="axisState[${idx}].pre=Math.max(0,parseInt(this.value)||0);uiRecalc()"></td>
      <td style="text-align:center"><input type="checkbox" ${r.flag ? "checked" : ""}
           style="width:16px;height:16px;accent-color:var(--gold);cursor:pointer"
           title="${_mapped ? ("勾选=把「" + (_mh.what || "前置") + "」视为满足；" + (_mh.note || "")) : "该技能未接入前置逻辑；勾选只会给 1 层同奏"}"
           onchange="axisState[${idx}].flag=this.checked;uiRecalc()"></td>
      <td>${(() => {
            // ★ v392 条件列：本行填的数值条件（行内优先于顶部条件条）；只列该角色真的会用到的术语
            const _keys = condKeysOfRow(r);
            if (!_keys.length) return `<span style="font-size:10px;color:var(--txt3)" title="该角色没有需要按数值判定的条件门">—</span>`;
            const _txt = condTextOfRow(r);
            const _T = Engine.Cond.terms();
            const _hint = _keys.map(function (k) { return k + "=" + ((_T[k] && _T[k].unit === "%") ? "60" : "4"); }).join(" ");
            const _st = condStateOfRow(r);
            return `<input type="text" value="${_txt}" placeholder="${_hint}"
               style="width:120px;font-size:11px;padding:2px 4px;${_st.indexOf("✘") >= 0 ? "border-color:#e26d5c;color:#e26d5c" : (_st.indexOf("✔") >= 0 ? "border-color:var(--gold);color:var(--gold)" : "")}"
               title="条件（可写多个，空格隔开）：${_keys.map(function (k) { return k + "（" + ((_T[k] || {}).hint || "") + "）"; }).join("；")}。不填 = 回落右边「满足」勾选"
               onchange="setRowCond(${idx}, this.value)">
             <div style="font-size:9px;color:var(--txt3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px">${diagEsc(_st)}</div>`;
          })()}</td>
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
        ${(window.Approx && window.Approx.rowHtml) ? window.Approx.rowHtml(r.chr, r.skill) : ""}
      </td>
      <td style="white-space:nowrap">
        <button class="del" style="color:var(--green,#5cc98d)" onclick="addRow(${idx})" title="在这一行【之后】插入一个新技能">⤵</button>
        <button class="del" onclick="moveRow(${idx},-1)" title="上移">↑</button>
        <button class="del" onclick="moveRow(${idx},1)" title="下移">↓</button>
        <button class="del" style="color:var(--gold)" onclick="openAxisSkillEditor(${idx})" title="点击查看/修改该技能在源 js 里的全部字段（按 name 匹配）">✎</button>
        <button class="del" onclick="removeRow(${idx})" title="删除这一行">✕</button>
      </td>
    </tr>`;
    }
    /* 整表重建 —— 只给**结构性**入口用（增删行 / 拖拽换序 / 载入方案 / 导入 / 初始化）。
       日常「改一格」不要再走这里：那是 patchAxisRows()（R7② 局部行更新）的活。
       ★ 渲染产物与改前逐字节相同（行模板一字未改），差别只在它顺手把 diff 缓存刷新了。 */
    function renderAxisTable() {
      normalizeAxisRows();
      renderAxisBars();
      const body = document.getElementById("axisBody");
      AXIS_ROW_HTML = axisRowsHtmlList();
      AXIS_ROW_SIG = axisRowsSigOf(axisState);
      if (body) setInnerHtmlKeepFocus(body, AXIS_ROW_HTML.join(""));
      UI_TICK.table = 0; UI_TICK.full = 0;   // 已经整表重画过 → 排期里的「重绘」标记销账（「重算」标记留着）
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
        mult: null, times: 1, res: 0, spend: null, pre: 0, flag: false, note: "",
        skipBuffs: false, skipEffects: false, skipUtility: false, offBuffs: []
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
    // ★ v421 迁移批 4-7：**异常效应机制表搬进 `data\枚举-效应.js`**（`window.DATA_EFFECT_MECH`，6 条）——
    //   kind / interval / tickDelta / halveOnTick / maxStacks / dur / decay / defPerStack / upExtra 全在数据里，
    //   判据与文案（哪个效应是 DOT、几秒结算、上限多少、满层清除）都在数据文件里注释。
    //   引擎只剩下面这行读取：漏加载 = 效应层数与伤害全 0（测试 C325~C332 会立刻红）。
    const EFFECT_MECH = window.DATA_EFFECT_MECH || {};
    // ============================================================
    //  【电磁爆发】—— 官方异常效应的「二级状态」（v371）
    // ------------------------------------------------------------
    //  官方原文（kurobbs WIKI 词条 1529609190353240064「电磁爆发」 /
    //            1540112152060628992「电磁效应·二」，2026-08-26 更新）：
    //    「【电磁效应】达到最大层数时，附加溢出的【电磁效应】时，将变为附加可叠加的【电磁爆发】。
    //      【电磁爆发】可提升下一次【电磁效应】触发的伤害，触发后移除【电磁爆发】。
    //      【电磁爆发】基础最大层数为10层，层数越高，【电磁效应】造成的伤害越高。」
    //  千咲延1（_scripts\_appfeng-cache\1508.json skill[5]「拖曳终焉之弦」）：
    //    攻击命中后，使目标【异常效应】、【电磁爆发】层数上限增加 3 层，持续 15 秒
    //    → 与 EFFECT_MECH 的 upExtra 同口径（千咲在队 +3 → 爆发上限 13）。
    //  ★ 每层提升数值：官方原文、WIKI 两个版本与全部转述（17173/巴哈/游侠/yeshen/NGA）**都没给**
    //    （见 机制交流\40-电磁爆发与异常效应核对报告.md §3）。
    //    **v394 结案**：用户 2026-11-18 给的权威公式给出 —— 电磁 `f(n,m) = (0.1587n + 0.0367)(1 + 0.1m)`，
    //    即每层【电磁爆发】**+10%** → 常量 `ELEC_BURST_GAIN_PER_STACK = 0.1`（定义在 EFFECT_F_MULT 上方），
    //    v371 的占位 `ELEC_BURST_PER_STACK = 0.81`（整体 ×(1+0.81m)）已删除。
    // ============================================================
    // ★ v421 迁移批 4-7：三个参数搬进 `data\枚举-效应.js` 的 `DATA_EFFECT_PARAMS.elecBurst`。
    const _EB = (window.DATA_EFFECT_PARAMS || {}).elecBurst || {};
    const ELEC_BURST_OF = _EB.of || {};              // 主效应 → 满层溢出后的二级状态
    const ELEC_BURST_BASE_CAP = _EB.baseCap;         // 原文：基础最大层数为 10 层
    const ELEC_BURST_UP_EXTRA = _EB.upExtra;         // 千咲延1：上限 +3（同 upExtra）
    function burstNameOf(name) { return ELEC_BURST_OF[name] || ""; }
    // ★ v403：爆发上限同样吃 `zone:"effCap"` 的声明（千咲延1 原文点名了【电磁爆发】
    //   ——「使目标【异常效应】、【电磁爆发】层数上限增加3层」→ 她那条声明写成 effect:"*"，
    //   这里把 "*" 与 "电磁爆发" 两个 key 都算进来；旧 `teamHasQianxiao` 近似保留给反证开关）。
    function burstCapOf(parentName, teamHasQianxiao, extraMap) {
      if (!burstNameOf(parentName)) return 0;
      let v = ELEC_BURST_BASE_CAP + (teamHasQianxiao ? ELEC_BURST_UP_EXTRA : 0);
      const bn = burstNameOf(parentName);
      if (extraMap) {
        if (extraMap["*"]) v += extraMap["*"];
        if (extraMap[bn]) v += extraMap[bn];
      }
      return v;
    }
    function burstStacks(state, parentName) {
      const bn = burstNameOf(parentName);
      return (bn && state && state[bn] && state[bn].stacks) || 0;
    }
    // 附加【电磁爆发】层数（**只**由「满层溢出」这条路径调用，不提供凭空入口）；返回实际新增层数
    function burstAdd(state, parentName, n, now, teamHasQianxiao, extraMap) {
      const bn = burstNameOf(parentName);
      if (!bn || !(n > 0)) return 0;
      const cap = burstCapOf(parentName, teamHasQianxiao, extraMap);
      const cur = state[bn] || { stacks: 0, until: now };
      const before = cur.stacks || 0;
      cur.stacks = Math.min(cap, before + n);
      cur.until = (now || 0) + ((EFFECT_MECH[parentName] && EFFECT_MECH[parentName].dur) || 15);
      state[bn] = cur;
      return cur.stacks - before;
    }
    // 移除/消耗全部【电磁爆发】（触发后移除；心的共鸣回路「消耗目标全部的电磁爆发层数」）
    function burstConsume(state, parentName, now) {
      const bn = burstNameOf(parentName);
      if (!bn || !state[bn]) return 0;
      const had = state[bn].stacks || 0;
      state[bn] = { stacks: 0, until: now || 0 };
      return had;
    }

    // ============================================================
    //  【霜渐效应】本体伤害（B12-D · v393）
    // ------------------------------------------------------------
    //  官方原文（库街区 WIKI，逐字）：
    //    名词注释「霜渐效应」`1525587819479330816`：
    //      ·「【霜渐效应】附加时，会对目标造成冷凝伤害。」
    //      ·「随【霜渐效应】的层数增加，目标自身的移动速度将逐渐降低。」
    //      ·「【霜渐效应】达到最大层数时，目标自身将被冰冻并移除自身的【霜渐效应】层数…」
    //      ·「【霜渐效应】基础最大层数为10层，层数越高，其造成的伤害越高，冰冻时间也越长。」
    //    教程百科「霜渐效应·一 / 二」`1540120654313078784`（2026-08-26 更新）逐字相同。
    //  ★ 倍率：官方两版原文、「霜冻效应」条目（`1529963922940780544`）、绯雪/洛瑟菈角色数据、
    //    社区（游侠 2025-02 / 百度百科 / wuthering.gg）**都没有给**「每次附加造成多少冷凝伤害」。
    //    v394：用户给了公式 `f_10 × (0.01795n² − 0.0795n)` + 各层倍率截图（10 层 203.77%）。
    //    **v395（2026-11-18 用户修订）结案**：霜渐改「**分段线性**」——
    //      1 ≤ n ≤ 10：`0.1992n + 0.0458`（n=1 → 24.50%、n=10 → 203.78%）
    //      n ≥ 11：   `0.6792n − 4.7543`（n=11 → 271.69%、n=13 → 407.53%）
    //    与截图逐层吻合 → 已进统一表 `EFFECT_F_MULT["霜渐效应"]`，且**总开关转默认开**。
    //  口径（全部沿用既有【效应伤害】口径，不新造公式）：
    //    · 结算时机 = **每次附加**（`applyStacks:4` 这类一次附加 N 层 → 结算 N 次，逐层报层数）
    //    · 层数缩放 = 官方明写「层数越高伤害越高」→ 走 `EFFECT_F_MULT` 的霜渐公式（分段线性）
    //    · 属性增伤 **不吃**（效应伤害不吃属性增伤；官方口径「伤害由等级/防御/抗性/层数决定」）
    //    · 暴击 **不能**（效应伤害不参与双爆）
    //    · 计入**效应伤害**（进 effTotal / 明细 `applyDmg`，与光噪/风蚀同账，不进直伤 KPI）
    //    · 吃效应加成/加深与武器易伤（洛瑟菈 延1 60% / C2 80%、灼霜 40%）→ 走 effBoostOf
    //    · 满层那一次按「达成的层数」结算，随后按官方原文冰冻并移除层数
    // ============================================================
    // ★ v421 迁移批 4-7：开关/属性搬进 `data\枚举-效应.js` 的 `DATA_EFFECT_PARAMS.xiangjianBody`。
    const XIANGJIAN_BODY = (window.DATA_EFFECT_PARAMS || {}).xiangjianBody || {};
    function xiangjianOn() {
      const v = FEATURES.xiangjianBody;
      return (v === undefined || v === null) ? !!XIANGJIAN_BODY.on : !!v;
    }
    // 单次「附加」的冷凝伤害：层数 = 本次附加**到达**的层数（含满层那一次）
    //   ★ v395：倍率走 EFFECT_F_MULT["霜渐效应"]（分段线性：1~10 层 0.1992n+0.0458、≥11 层 0.6792n−4.7543）
    function xiangjianApplyDamage(stacks, lv, boost) {
      if (!(stacks > 0)) return 0;
      return effectHitDamage("霜渐效应", stacks, lv, null, null, boost, 0);
    }

    // ============================================================
    //  【霜冻效应】= 绯雪【万世霜天】的「霜渐改写版」（v403 机制欠账批）
    // ------------------------------------------------------------
    //  原文（`_scripts\_appfeng-cache\1108.json` 共鸣回路【万世霜天】第 1 条，逐字）：
    //    「绯雪处于编队时，附近队伍的角色对目标附加【霜渐效应】时，改为附加【霜冻效应】。
    //      【霜冻效应】被附加在目标上时，会按照目标当前【霜冻效应】上限层数结算一次【霜冻效应】伤害，
    //      且目标被冰冻期间，可以继续为目标附加【霜冻效应】。
    //      【霜冻效应】可同时视为【霜渐效应】。【霜冻效应】伤害可同时视为【霜渐效应】伤害。」
    //  三条口径（不另起公式，全部挂在既有【效应伤害】通路上）：
    //    ① **替换**：绯雪在队 → 任何「附加霜渐」都改挂霜冻（含她自己的 9 条霜渐来源）。
    //    ② **结算**：每次附加 → 按**上限层数**（effectMaxStacks）结算 1 次；层数本身照常叠（不 clearsOnMax）。
    //    ③ **倍率**：视为霜渐 → 共用 `EFFECT_F_MULT["霜渐效应"]` 与 `ANOM_BASE_90 = 3674`。
    //  另：固有【细雪】2 层【雪锈】的「额外附加一段 102% 异常倍率的霜冻伤害」、3 链「倍率提升 488%」
    //    是**直接给倍率**（不是层数）→ 共用 `effectMultDamage()` 这条同公式入口。
    // ============================================================
    // ★ v421 迁移批 4-7：参数搬进 `data\枚举-效应.js` 的 `DATA_EFFECT_PARAMS.shuangfrost`。
    const SHUANGFROST = (window.DATA_EFFECT_PARAMS || {}).shuangfrost || {};
    function shuangfrostOn() {
      const v = FEATURES.shuangfrost;
      return (v === undefined || v === null) ? !!SHUANGFROST.on : !!v;
    }
    // 「按异常倍率直接结算一次」—— f 是原文给的倍率本身（如 1.02 = 102%），
    //   公式与 effectHitDamage 完全相同（3674 × f × 防御 × 抗性 × (1+提升) × (1−减伤)），只是不经层数表。
    function effectMultDamage(name, f, lv, boost, defIgn) {
      if (!(f > 0)) return 0;
      const m = EFFECT_MECH[name] || {};
      const dF = (lv + 100) / (lv + targetLevel() + 199);
      const _r = (m.elem ? targetResistOf(m.elem) : 0.10);
      const rF = Math.max(0.1, 1 - _r);
      return anomBase(lv) * f * (1 + (boost || 0)) * dF * rF * (1 - targetDmgRed());
    }


    //  ============================================================
    //  异常效应层数上限 = **基础上限 + 各来源的加层**（v395 按用户 2026-11-18 口径重写；v403 扩口径）
    // ------------------------------------------------------------
    //  用户原话（2026-11-18）：「风蚀效应最高能叠 3 ＋ 卡提 2 链 3 ＋ 风主延奏 3 ＋ 千咲 3 = 12 层，
    //    如果还能叠且无限制的话，这个上限是无限制的。」
    //  → 上限**不写死**、也不封顶到 12：`基础 + Σ来源`，谁在队就加谁的。
    //  来源清单（三类，同一口径相加，**互不重复**）：
    //   ① 基础：`EFFECT_MECH[效应].maxStacks`（原文「基础最大层数」，风蚀 = 3）
    //   ② data\增益-BUFFS.js / DATA_STATES 声明的 `zone:"effCap"` 条目（可多条叠加，按条目各自的时间窗）：
    //        · `effect:"<效应名>"` = 只加那一种效应
    //        · `effect:"*"`        = 加**全部**异常效应（v403 新增：千咲延1「使目标【异常效应】、
    //          【电磁爆发】层数上限增加3层」是全体效应，原文没逐条点名）
    //        · 当前来源：秧秧·玄翎→虚湮 +3；卡提希娅 2 链→风蚀 +3；
    //          漂泊者-气动（风主）延奏【流风回响】→风蚀 +3；千咲延1【拖曳终焉之弦】→全效应 +3
    //  所以「卡提2链 + 风主延奏 + 千咲」同队时 = 3 + 3 + 3 + 3 = **12**，与用户口径逐位一致。
    //  ★ v403（机制欠账批）口径变化：千咲那 +3 从「在队即给（teamHasQianxiao）」改成
    //    **「延奏窗口内、真的攻击命中之后才给，持续 15 秒、不可叠加」**（原文逐字），
    //    由 `DATA_STATES.千咲` 的声明写 effCap buff；为避免旧口径被悄悄丢掉，
    //    `FEATURES.qianxiaoInTeam=true` 可回到 v395~v402 的近似（测试用它做反证）。
    // ============================================================
    //   teamHasQianxiao：v403 起默认 false（千咲改走声明）；置 true = 旧近似（只在反证测试里用）
    //   extraMap：{效应名: 额外层数, "*": 全体效应层数}（来自 zone:"effCap" 的 buff，已按 key 求和）
    //  U-01：光噪/霜冻的基础层数是可切换项目值（官方无明文）。
    //  唯一读口 = 本函数；开关关时按 1，开时读 DATA_EFFECT_MECH 的 maxStacks（10）。
    //  其他效应仍走各自 maxStacks，避免把近似开关扩大成全局行为。
    function effectBaseStacks(name, m) {
      if (name === "光噪效应" || name === "霜冻效应") {
        return approxOn("eff_base_layer") ? (m.maxStacks || 1) : 1;
      }
      return m.maxStacks || 99;
    }
    function effectMaxStacks(name, teamHasQianxiao, extraMap) {
      const m = EFFECT_MECH[name]; if (!m) return 99;
      let v = effectBaseStacks(name, m) + (teamHasQianxiao && m.upExtra ? m.upExtra : 0);
      if (extraMap) {
        if (extraMap[name]) v += extraMap[name];
        if (extraMap["*"]) v += extraMap["*"];       // v403：全体效应来源（千咲延1）
        // ★ v403：霜冻「可同时视为【霜渐效应】」→ 加霜渐上限的来源同样抬霜冻上限
        //   （原文没单列霜冻的来源清单，社区口径也是「吃千咲的 +3 → 10 层变 13 层」）
        if (name === "霜冻效应" && extraMap["霜渐效应"]) v += extraMap["霜渐效应"];
      }
      return v;
    }
    // 上限的「来源拆解」（只给测试/报告/诊断用，不参与计算）：
    //   { base, qianxiao, items:[{id,value}], effCap, total }
    function effectCapBreakdown(name, teamHasQianxiao, activeBuffs) {
      const m = EFFECT_MECH[name] || {};
      const out = { name: name, base: effectBaseStacks(name, m), qianxiao: 0, items: [], effCap: 0, total: 0 };
      if (teamHasQianxiao && m.upExtra) { out.qianxiao = m.upExtra; out.items.push({ id: "千咲(在队近似常驻)", value: m.upExtra }); }
      for (const b of (activeBuffs || [])) {
        if (b.zone === "effCap" && (b.effect === name || b.effect === "*")) {
          out.effCap += (b.value || 0);
          out.items.push({ id: b.id + (b.effect === "*" ? "(全效应)" : ""), value: b.value || 0 });
        }
      }
      out.total = out.base + out.qianxiao + out.effCap;
      return out;
    }
    // 从生效 buff 里收集「效应层数上限提升」（key = 效应名；"*" = 全体效应，v403）
    function effCapOf(activeBuffs) {
      const out = {};
      for (const b of (activeBuffs || [])) {
        if (b.zone === "effCap" && b.effect) out[b.effect] = (out[b.effect] || 0) + (b.value || 0);
      }
      return out;
    }
    // 从生效 buff 里找「满层再附加 → 立即结算一次」的窗口（v375 B5，通用）
    //   数据写法：{ zone:"effectSettle", effect:"风蚀效应", team:true, dur:30 }
    //   返回命中的那条 buff（只用来取 id 记账），没有则 null。
    function settleWindowOf(activeBuffs, effectName) {
      for (const b of (activeBuffs || [])) {
        if (b.zone === "effectSettle" && b.effect === effectName) return b;
      }
      return null;
    }

    // ============================================================
    //  目标状态表（异常效应层数 + 剩余时间）
    //    targetState = { "光噪效应": { stacks:3, until:12.5 }, ... }
    // ============================================================
    // ============================================================
    //  ★ parallel/dotowner（C694）：**异常效应伤害的逐角色归属账**
    // ------------------------------------------------------------
    //  要解决的问题：DOT 跳伤 / 附加即结算 / 引爆这些效应伤害在 `pushEff` 里只带「**本事件的施放者**」，
    //    而 DOT 是挂在**目标**身上的环境量（98 号 §33.1）—— 「造成对应异常效应伤害后 → 收益给触发者」
    //    这类原文（穗穗 C2）按事件施放者归属就是**误发**（C692 当年只能把 DOT 整支排除在外）。
    //  账本形态：`targetState[<效应名>].own = { by:<角色中文名>, n:<层数>, split:<bool> }`（**非枚举**属性）
    //    · `by`    = 唯一施加者（当前**全部**层数都由他附加）⇒ 这一跳可归属
    //    · `split` = **多来源**（≥2 名角色附加过）⇒ 这一跳是合层层数的函数，份额分不出来 ⇒ 归属不明
    //    · `n`     = 记账时刻的层数 —— **读侧还要校验**：`n !== stacks` ⇒ 归属不明
    //      （层数被任何没接线的路径改过 ⇒ fail-closed：不猜、不触发，只把这一笔登记进「归属不明」簿）
    //  生命周期：随条目一起生灭 —— 转火 / `write.targetClear` / 引爆清零 / 到期 ⇒ 层数归 0 ⇒ 账本作废；
    //    `take`（**部分**消耗）搬着账本走：单一来源时被拿走的层数只可能来自他，剩余层数仍是他的。
    //  唯一写入口（三处，别处不许再写 `own`）：
    //    ① `_effOwnNote`（附加：`stackAdd` / `_applyTargetStep` / `floorPass`）
    //    ② `_effOwnSync`（层数原地变化：`stateTick` 衰减 / `dotTicks` 扣层）
    //    ③ `_effOwnCarry`（`take` 那条重建条目的路）
    //  读口：`_effOwnOf(ent)` → `{ by, why }`；`by` 空 = 归属不明（`why` 说明原因，供登记/取证）。
    //  ⚠ 这是**只读旁路账**：一个乘区都不碰、一条账本明细字段都不加（`effDetail` / `stateSnap` / 指纹一位不动）。
    // ============================================================
    function _effOwnGet(ent) {
      return (ent && ent.own && typeof ent.own === "object") ? ent.own : null;
    }
    function _effOwnPut(ent, o) {
      if (!ent) return;
      if (Object.prototype.hasOwnProperty.call(ent, "own")) { ent.own = o; return; }
      Object.defineProperty(ent, "own", { value: o, enumerable: false, writable: true, configurable: true });
    }
    // 附加之后记一笔：`pre` = 本次变化**之前**的层数（调用方在同一处读出，免得两次读状态）
    function _effOwnNote(state, name, by, pre) {
      const ent = state && state[name];
      if (!ent) return;
      const stacks = Number(ent.stacks) || 0;
      if (!(stacks > 0)) { _effOwnPut(ent, null); return; }        // 层数归 0 ⇒ 账本作废（下次附加重开）
      const who = String(by || "");
      const prev = Number(pre) || 0;
      const cur = _effOwnGet(ent);
      // ① 从 0 起算（新挂上 / 清空后重挂）⇒ 开新账本
      if (!(prev > 0)) { _effOwnPut(ent, { by: who, n: stacks, split: !who }); return; }
      // ② 之前有层数却没有账本 / 账本与层数对不上 / 已经多来源 ⇒ 永久「归属不明」
      if (!cur || cur.split || !cur.by || Number(cur.n) !== prev) {
        _effOwnPut(ent, { by: "", n: stacks, split: true });
        return;
      }
      // ③ 同一人继续加/减 ⇒ 全部仍是他的；换人 ⇒ 多来源
      if (String(cur.by) === who) _effOwnPut(ent, { by: who, n: stacks, split: false });
      else _effOwnPut(ent, { by: "", n: stacks, split: true });
    }
    // 层数原地变化（衰减 / DOT 扣层）之后同步 `n` —— 不改归属，只在账本存在时把层数对上
    function _effOwnSync(state, name) {
      const ent = state && state[name];
      if (!ent) return;
      const o = _effOwnGet(ent);
      if (!o) return;
      const stacks = Number(ent.stacks) || 0;
      if (!(stacks > 0)) { _effOwnPut(ent, null); return; }
      o.n = stacks;
    }
    // 条目被重建（`take`）时把账本搬过去（净层数归 0 则作废）
    function _effOwnCarry(prevEnt, nextEnt) {
      if (!nextEnt) return;
      const o = _effOwnGet(prevEnt);
      const stacks = Number(nextEnt.stacks) || 0;
      if (!o || !(stacks > 0)) { _effOwnPut(nextEnt, null); return; }
      _effOwnPut(nextEnt, { by: String(o.by || ""), n: stacks, split: !!o.split });
    }
    // 读口：这一条目标状态**当前**能不能可靠归属
    function _effOwnOf(ent) {
      const o = _effOwnGet(ent);
      if (!o) return { by: "", why: "none" };
      if (o.split) return { by: "", why: "split" };
      if (!o.by) return { by: "", why: "none" };
      if (Number(o.n) !== (Number(ent.stacks) || 0)) return { by: "", why: "drift" };
      return { by: String(o.by), why: "" };
    }
    // 叠加（命中时调用）。返回 {full:bool} —— full=true 表示叠满触发了引爆/清零
    //   ★ parallel/dotowner（C694）：第 8 参 `by` = 这一笔附加的**归属者**（缺省空 = 不知道 / 不记名）。
    function stackAdd(state, name, n, now, hasQianxiao, extraMap, dur, by) {
      if (!name) return {};
      const m = EFFECT_MECH[name] || {};
      const cur = state[name] || { stacks: 0, until: now };
      const cap = effectMaxStacks(name, hasQianxiao, extraMap);
      const _preSt = Number(cur.stacks) || 0;            // ★ C694：附加**前**的层数（归属账要用）
      const wasZero = !cur.stacks;
      const wasFull = cur.stacks >= cap;                 // ★ v371：附加**前**是否已满层（【电磁爆发】只认这种情形）
      cur.stacks = Math.min(cap, cur.stacks + (n || 1));
      cur.until = now + (dur || m.dur || 15);           // 持续时间重置（结算计时不重置）；target 步可显式传 dur
      if (wasZero && m.interval) cur.nextTick = now + m.interval;   // 首次挂上：n 秒后开始结算
      state[name] = cur;
      let full = false;
      if (cur.stacks >= cap) {
        if (m.kind === "burst" || m.clearsOnMax) {  // 聚爆引爆 / 霜渐冰冻：满层清零
          full = true; cur.stacks = 0; cur.until = now;
        }
      }
      // ★ v371【电磁爆发】：官方「【电磁效应】达到最大层数时，附加溢出的【电磁效应】时，将变为附加【电磁爆发】」
      //   严格按原文取「**附加前**已满层」——本次附加的层数（含被 cap 夹掉的部分）整份转成【电磁爆发】。
      //   不满层时保持 v370 及以前的行为（Math.min 夹住、不产生爆发）→ 非电磁效应/非满层路径一位不变。
      let burst = 0;
      if (wasFull && !full && n > 0 && burstNameOf(name)) {
        burst = burstAdd(state, name, n, now, hasQianxiao, extraMap);
      }
      // ★ parallel/dotowner（C694）：归属账 —— 位置在「满层清零」**之后**（清零 ⇒ 账本作废）；
      //   位置在 `burstAdd` **之后**也无妨：爆发是另一个条目（`电磁爆发` 无 DOT），本调用只写 `name` 这一条。
      _effOwnNote(state, name, by, _preSt);
      return { full, cap, burst };
    }
    // 按时间推进做衰减/超时清零（DOT 的层数变化由 dotTicks 在结算时处理）
    function stateTick(state, dt, now, hasQianxiao) {
      for (const name in state) {
        const m = EFFECT_MECH[name] || {};
        if (m.decay && dt >= m.dur) {                // 长时间不叠则衰减
          state[name].stacks = Math.max(0, state[name].stacks - 1);
        }
        if (state[name].until && now > state[name].until) { state[name].stacks = 0; }  // 超时清零
        // ★ parallel/dotowner（C694）：层数在原地变了 ⇒ 账本的 `n` 跟上（归 0 ⇒ 账本作废）
        _effOwnSync(state, name);
      }
    }
    // DOT 结算：从 state[name].nextTick 起，每到点结算一次；返回 [{stacks, times}]
    //   opts.noDecay（v366）：本次结算不扣层 —— 心的「共鸣模态·电磁：一定范围内的目标【电磁效应】
    //   每次触发时不再减少层数」（1311.json 共鸣回路）。缺省照旧。
    function dotTicks(state, name, now, opts) {
      const m = EFFECT_MECH[name] || {};
      const st = state[name];
      if (!st || !st.stacks || m.kind !== "dot" || !m.interval) return [];
      if (st.nextTick == null) st.nextTick = (st.firstTick != null ? st.firstTick : now) + m.interval;
      const _noDecay = !!(opts && opts.noDecay);
      const out = [];
      let guard = 0;
      while (st.nextTick <= now && guard++ < 200) {
        out.push(st.stacks);                       // 该次结算用的层数（结算前的值）
        if (!_noDecay) {
          if (m.tickDelta) st.stacks = Math.max(0, st.stacks + m.tickDelta);
          if (m.halveOnTick) st.stacks = Math.floor(st.stacks / 2);
        }
        st.nextTick += m.interval;
        if (!st.stacks) break;
      }
      // ★ parallel/dotowner（C694）：DOT 扣层（`tickDelta` / `halveOnTick`）是层数的**原地**变化 ——
      //   同步账本的 `n`，否则「单一来源」会在第二跳起被判成 `drift`（归属不明）= 白丢覆盖。
      _effOwnSync(state, name);
      return out;
    }
    // 读层数（供响应类 buff 用）
    function stateStacks(state, name) { return (state[name] && state[name].stacks) || 0; }

    // ============================================================
    //  效应自身伤害（独立公式，不吃攻击/双爆/属性增伤）
    // ------------------------------------------------------------
    //  ★ v394：倍率改由**用户 2026-11-18 提供的权威公式**统一给出（机制交流\65 号报告）：
    //      最终异常伤害 = 3674 × f(n) × 防御修正 × 抗性修正 × (1+异常伤害提升) × (1−目标减伤)
    //      3674 = 90 级异常效应基础值；f(n) = 相对该基础值的**总倍率**（不是「层数斜率」）。
    //    此前是「等级依存值 1133.4 × 每层 +0.81 线性斜率」的近似（各效应各拍一条斜率），已整体删除：
    //      · 旧 `EFF_LV_BASE` / `effLvBase()` / `effectLayerMult()`（逐效应斜率）三件全部退场
    //      · 新结构 = **一张表 `EFFECT_F_MULT` + 一个求值函数 `effectF()`**，六种效应都在表里，
    //        不再有「未登记就兜底 0.81」的隐式行为（未登记效应 = 不造成伤害）
    //  ★ v395（用户 2026-11-18 修订）：**只改表里的值，结构不动** ——
    //      聚爆 → `0.1032n² − 0.457n`（基准修正：n=10 5.75 = 575%、n=13 11.4998 ≈ 1150%）
    //      霜渐 → **分段线性** `0.1992n + 0.0458`（1~10 层）／`0.6792n − 4.7543`（≥11 层），
    //             与截图逐层吻合 → `f_10` 归一化常量随之删除、本体开关转默认开
    //      电磁 → 公式不变，**结算间隔 3 秒 → 5 秒**（EFFECT_MECH）
    //      光噪 / 风蚀 / 虚湮 → 一字未改
    //  ★ 负值夹 0 仍然保留：聚爆 n≤4 的多项式为负（n=1 −0.3538、n=4 −0.1776），
    //    负伤害无物理意义 → `effectF()` 夹到 0（65 号 §2 已登记）。聚爆实际只在「叠满引爆」
    //    那一次结算（层数 = 上限 ≥10），夹取不影响任何轴；霜渐改分段线性后**不再有负值**（n=1 = 0.245）。
    // ============================================================
    // ★ v421 迁移批 4-7：**倍率表整张搬进 `data\效应-倍率.js`**（`window.DATA_EFFECT_F_MULT`），
    //   基础值与【电磁爆发】参数搬进 `data\枚举-效应.js` 的 `DATA_EFFECT_PARAMS`。
    //   ⚠ 倍率表是**函数表**（每效应一条 f(n[,m])），JSON 化会把函数丢掉 → 它**刻意不进** `DATA_FILES`：
    //     「保存」永远不重写它，所以不可能被序列化冲掉（与 `机制-状态.js` 同一处理，见 88 号 §6 / D96）。
    const _EFF = window.DATA_EFFECT_PARAMS || {};
    const ANOM_BASE_90 = _EFF.anomBase90;                                   // 90 级异常效应基础值（权威公式）；其他等级按等级线性外推
    const ELEC_BURST_GAIN_PER_STACK = (_EFF.elecBurst || {}).gainPerStack;   // 【电磁爆发】每层 +10%（公式 (1+0.1m)）
    const EFFECT_F_MULT = window.DATA_EFFECT_F_MULT || {};
    // 求值：f(n[, m])。未登记的效应 = 不造成伤害（不再兜底斜率）
    function effectF(name, stacks, burstStacks) {
      const t = EFFECT_F_MULT[name];
      if (!t || !(stacks > 0)) return 0;
      const v = t.f(stacks, burstStacks || 0);
      return v > 0 ? v : 0;        // 低层数为负 → 记 0（负伤害无意义，65 号 §2 已登记）
    }
    // 等级依存：90 级 = 3674，其他等级按等级线性外推（沿用旧口径的近似方式）
    function anomBase(lv) { return (!lv || lv === 90) ? ANOM_BASE_90 : ANOM_BASE_90 * (lv / 90); }
    // ============================================================
    //  偏谐体系（震谐 / 集谐）：偏移 -> 处决 -> 干涉 -> 响应
    //    与「异常效应」是两套机制，独立字段
    // ============================================================
    // ★ v421 迁移批 4-7：**「偏移 → 干涉」映射搬进 `data\枚举-效应.js`**（`window.DATA_OFFSET_MECH`）。
    const OFFSET_MECH = window.DATA_OFFSET_MECH || {};
    // 骇破响应伤害：与震谐同构（固定值 × 响应技能倍率 × 防御 × 抗性 × 增幅）
    //   丽贝卡·熔触  Lv.10 倍率 2358.89%  -> 23.5889
    //   露西·数据崩解 官方 1511.json `1094.19%+68.39%*4`（合计 1367.75）⇒ **C704 起直接读 `c01` 的逐段
    //     `hits`**（`harmResp.respSkill`，`_respSegsOf()`），不再有占位基数（旧 `hack:12` 已物理删除）。
    // ★ v416 迁移批 4-2：`HARBOR_RESP_DEFAULT`（露西 12.0 / 丽贝卡 23.5889）**物理删除** ——
    //   它从 v368 起就没有读者（骇破响应倍率真身在 `data\角色-面板.js` 的 CHAR_DB[].harmResp，
    //   `harmResponseDamage` 的调用点读 CHARS[chr].harmResp），属「HTML 里的死副本」。
    // 震谐响应伤害：固定值(同处决) × 响应角色技能倍率 × 防御区 × 抗性区 × (1 + 0.01×该角色增幅)
    //   enemyLv/elemRes 传 null 时取「目标（敌人）」配置
    // ★ C704（parallel/skill-data-repair）：**响应派生技能**的倍率段来源 —— `harmResp.respSkill` 指向
    //   `data\角色-技能.js` 里的一条技能，段数/逐段倍率**只读技能库**（`skillDef(...).hitMults` = 官方 `hits`）。
    //   为什么要有这一层：响应伤害的唯一消费点是 `TL.harmStep`，而技能库是玩家的轴行选择来源 ——
    //   两处必须引用**同一份**数值，不能各抄一份（否则官方数值一改就漂移，见 C701 的教训）。
    //   返回「百分比段数组」（如 `[1094.19, 68.39, …]`）；没有声明 / 技能不存在 / 没有 hits ⇒ `null`
    //   （⇒ 调用方继续走旧的 `hack`/`mult` 单发口径，其他角色一位不动）。
    function _respSegsOf(chr, hr) {
      if (!hr || !hr.respSkill) return null;
      var _cn = (typeof chrCN === "function") ? chrCN(chr) : chr;
      var sd = (typeof skillDef === "function") ? skillDef(_cn, hr.respSkill) : null;
      var segs = (sd && Array.isArray(sd.hitMults) && sd.hitMults.length) ? sd.hitMults : null;
      /* ★ 集成收口（审计 R7）：**fail-closed** —— 声明了 `respSkill` 却取不到段（技能被删/改 code/没有 hits）时
         **抛错**，不许静默落回 `mult = hr.mult || 0 = 0`（那会让露西的响应悄悄变 0，只有一处断言能看到）。
         真要摘掉响应来源 = 把 `respSkill` 字段整个删掉并声明 `hack`/`mult`（那是显式的、schema S5 也放行的写法）。 */
      if (!segs || !segs.length) {
        throw new Error("[C704] 响应派生技能取不到段：角色 " + _cn + " 的 harmResp.respSkill = \"" + hr.respSkill
          + "\"，但技能库里没有这条技能（或它没有 hits）—— 拒绝静默按 0 结算（fail-closed）");
      }
      return segs;
    }
    // ★ C704：**响应派生技能**的直伤拦截判据（唯一出处仍是 `harmResp.respSkill`）。
    //   返回 `{owner, skill, why}`＝这条技能是某角色的响应派生来源、不能当轴行直伤；否则 null。
    //   「响应派生」与「手动轴行」由此区分：前者只走 `TL.harmStep`（不进 `hit` 主账），
    //   后者若命中这个判据 ⇒ 直伤置 0 并由 `computeHit` 写 `detail.respDerived`（UI 里给原因）。
    function _respDerivedOf(chr, sd) {
      if (!sd || !sd.code) return null;
      var _cn = (typeof chrCN === "function") ? chrCN(chr) : chr;
      var hr = (CHARS[_cn] && CHARS[_cn].harmResp) || (CHARS[chr] && CHARS[chr].harmResp) || null;
      if (!hr || !hr.respSkill || hr.respSkill !== sd.code) return null;
      return { owner: _cn, skill: sd.code, why: "响应派生技能：倍率已由响应结算，本行不计直伤（避免双算）" };
    }
    function harmResponseDamage(mult, lv, enemyLv, elemRes, harmBoost) {
      const BASE = 10027;                                   // 4C 基础值（同处决）
      const defF = (lv + 100) / (lv + (enemyLv || targetLevel()) + 199);
      const resF = Math.max(0.1, 1 - (elemRes == null ? 0.10 : elemRes));
      return BASE * (mult || 0) * defF * resF * (1 + 0.01 * (harmBoost || 0)) * (1 - targetDmgRed());
    }

    // 收集「该效应的伤害加成/加深」总量（来自生效中的 buff）
    //   zone:"effect"     效应伤害加成
    //   zone:"effectdeep" 效应伤害加深（★ v427：旧字段 zone:"gndeep"「光噪加深」已下线，
    //                     它此前只等价于「effectdeep + effect:"光噪效应"」）
    function effBoostOf(buffs, effectName, actChr) {
      let add = 0, deep = 0;
      // ★ v403：霜冻「伤害可同时视为霜渐效应伤害」→ 霜冻伤害**同时吃**霜渐的加成/加深（洛瑟菈 延1 60% / C2 80%）。
      //   反向不成立：霜渐伤害不吃「霜冻效应加深」（雪锈那 30% 只属于霜冻伤害）。
      const _names = (effectName === "霜冻效应") ? ["霜冻效应", "霜渐效应"] : [effectName];
      // ★ v596（J-126）：目标侧条目也可能带 `presence:"wearer"`（「自身为队伍中登场角色时…」）——
      //   判据唯一出处 = `Engine.Buff.presenceYes`，在场者取 `TL._onfieldChr`（本拍，见该变量的注释）。
      const _ofC = (typeof TL !== "undefined") ? TL._onfieldChr : undefined;
      for (const b of (buffs || [])) {
        if (!Engine.Buff.presenceYes(b, actChr, _ofC)) continue;
        // ★ v393（B12-D）：`onlyMode`（共鸣模态互斥）在**效应加深/加成**这条路上也要卡。
        //   此前只有直伤 buff 在 Engine.Damage.hit 的循环里卡过 onlyMode，而 effBoostOf 直接吃 nowActive
        //   （nowActive 只按时间窗筛）→ 洛瑟菈「霜渐模态才给霜渐加深」在声骸模态下会被误给。
        //   霜渐本体开关默认关时这条路恒为 0，所以此修只在新机制打开后才有数字意义。
        if (b.onlyMode) {
          const _mc = (b.chr && b.chr !== "*") ? b.chr : actChr;
          if ((typeof modeOfChr === "function") && (!_mc || modeOfChr(_mc) !== b.onlyMode)) continue;
        }
        // ★ v587（112 号 §7.108 P0-1）：`effect:"*"` = 全部异常效应（与 `effCap` 的 v403 通配同义）——
        //   本函数是「异常效应结算伤害」的唯一加成/加深收集点（`effectHitDamage` 的 boost），
        //   千咲 C6 的「目标受到异常效应伤害加深30%」就走这条通配；无 `"*"` 条目时零行为变化。
        if (b.zone === "effect" && (_names.indexOf(b.effect) >= 0 || b.effect === "*")) add += b.value;
        if (b.zone === "effectdeep" && (_names.indexOf(b.effect) >= 0 || b.effect === "*")) deep += b.value;
        if (b.zone === "vuln" && _names.indexOf(b.type) >= 0) add += b.value;   // 武器「目标受到X效应伤害提升」
      }
      return add + deep;
    }

    // ★ v403：收集「该效应的最终伤害提升」（`zone:"final"` + `effect:"<效应名>"`，加算后作为独立乘区）
    //   第一个用户：绯雪 6 链「持有3层【雪锈】时，队伍中登场角色一定范围内的目标受到【霜冻效应】的最终伤害提升25%」
    function effFinalOf(buffs, effectName) {
      let v = 0;
      const _ofF = (typeof TL !== "undefined") ? TL._onfieldChr : undefined;
      for (const b of (buffs || [])) {
        if (!Engine.Buff.presenceYes(b, "", _ofF)) continue;   // ★ v596：与 effBoostOf 同一判据
        if (b.zone !== "final") continue;
        if (b.effect && b.effect !== effectName) continue;
        if (!b.effect && b.type && b.type !== effectName) continue;
        if (!b.effect && !b.type) continue;          // 不带效应名的 final（直伤用）不算进效应伤害
        v += (b.value || 0);
      }
      return v;
    }

    // 单跳/单次伤害 —— 权威公式：3674 × f(n) × 防御 × 抗性 × (1+异常伤害提升) × (1−目标减伤) × 整体缩放
    //   enemyLv 传 null → 取目标配置等级；elemRes 传 null → 按该效应自身属性从目标配置取抗性
    //   burstStacks（v394，可选）：本次结算携带的【电磁爆发】层数 → 只喂给电磁公式的 (1+0.1m)，
    //     ★ v371 的「× (1 + 0.81×层数) 整体乘算」已按用户公式改成公式内的 (1+0.1m)，不再另乘。
    function effectHitDamage(name, stacks, lv, enemyLv, elemRes, boost, defIgn, multScale, burstStacks) {
      const m = EFFECT_MECH[name] || {};
      if (!stacks) return 0;
      const f = effectF(name, stacks, burstStacks);        // 统一求值：表里查，未登记/负数 → 0
      if (!(f > 0)) return 0;
      const defF = (lv + 100) / (lv + (enemyLv || targetLevel()) + 199);
      const _baseRes = (elemRes == null && m.elem) ? targetResistOf(m.elem)
        : (elemRes == null ? 0.10 : elemRes);
      const resF = Math.max(0.1, 1 - _baseRes);
      // multScale（v366，可选，默认 1）：把「一次效应伤害」整体缩放 —— 心的 C1（42%×霆心域层数）
      //   与 C3（1500%）都是「效应伤害倍率 × 自身/目标层数」，没有它就表达不了。
      const _ms = (multScale == null || !isFinite(multScale)) ? 1 : multScale;
      return anomBase(lv) * f * (1 + (boost || 0)) * defF * resF * (1 - targetDmgRed()) * _ms;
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
      const wpBase = WEAPONS[canonKey(chr)] || WEAPONS[chr] || {};   // v369：canonKey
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
        elemdeep: "属性加深", elem: "属性增伤", dmg: "全伤",
        vuln: "易伤", er: "共鸣效率", skillE: "技能类型",
        skill: "技能增伤", skilldeep: "技能加深", effect: "效应加成",
        effectdeep: "效应加深", res: "减抗", def: "防御", hp: "生命", fixAtk: "固定攻击",
        mult: "倍率", multAdd: "倍率(加算)", resBoost: "资源倍率", final: "最终伤害", harm: "谐度增幅"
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
      // v499：回落值 = 该角色属性，取不到时用「衍射」（与 renderEchoPanel 的 curElem / curElem0 同一口径）。
      //       原写法引用了另一个函数局部的 curElem ⇒ elem 为假时抛 ReferenceError（被 || 短路掩盖的潜伏缺陷）。
      const fElem = (() => { const v = firstElemOf(f, (CHARS[chr] && CHARS[chr].elem) || "衍射"); return v ? `${(v * 100).toFixed(1)}%` : "—"; })();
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

    // ============================================================
    //  目标（敌人）面板
    // ------------------------------------------------------------
    //  四个输入域：怪物等级 / 怪物防御 / 免伤 / 七种属性抗性（可同时给多个）
    //  任意改动 → recalc() 立刻并入总伤，并随存档保存
    // ============================================================
    function renderTargetPanel() {
      const el = document.getElementById("targetPanel");
      if (!el) return;
      const C = TARGET_CFG || targetDefaults();
      const field = (label, id, val, step, min, max, suffix, handler) =>
        '<label style="display:flex;align-items:center;gap:6px;font-size:12px">'
        + '<span style="min-width:64px;color:var(--muted)">' + label + '</span>'
        + '<input id="' + id + '" type="number" step="' + step + '" min="' + min + '" max="' + max + '" value="' + val + '"'
        + ' oninput="' + handler + '" style="width:76px;padding:3px 6px">'
        + '<span style="color:var(--muted)">' + suffix + '</span></label>';

      let h = '<div style="display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center">';
      h += field("怪物等级", "tgtLevel", C.level, 1, 1, 200, "级", "setTargetField('level',this.value)");
      h += field("防御提升", "tgtDefUp", C.defenseUp, 1, -100, 500, "%", "setTargetField('defenseUp',this.value)");
      h += field("免伤", "tgtRed", C.dmgReduction, 0.5, 0, 100, "%", "setTargetField('dmgReduction',this.value)");
      h += "</div>";

      h += '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center">'
        + '<span style="font-size:12px;min-width:64px;color:var(--muted)">属性抗性</span>';
      for (const e of TARGET_ELEMS) {
        const v = (C.resist && C.resist[e] != null) ? C.resist[e] : 10;
        h += '<label style="display:flex;align-items:center;gap:4px;font-size:12px">'
          + '<span style="color:var(--muted)">' + e + '</span>'
          + '<input id="tgtRes_' + e + '" type="number" step="1" min="-100" max="200" value="' + v + '"'
          + ' oninput="setTargetResist(\'' + e + '\',this.value)" style="width:62px;padding:3px 5px">'
          + '<span style="color:var(--muted)">%</span></label>';
      }
      h += "</div>";

      h += '<div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">'
        + '<button class="btn" onclick="resetTargetCfg()">恢复默认</button>'
        + '<span style="font-size:11px;color:var(--muted)">等级只走等级区（防御区按等级推导）；「防御提升」只在文本明确说防御提升时填。抗性可同时给多个属性，每段伤害按它自己的属性取对应一项；免伤为独立乘区 (1-免伤)。默认 = 100 级 / 防御提升 0 / 全抗 10% / 免伤 0，等于旧口径。</span>'
        + "</div>";
      el.innerHTML = h;
    }
    function setTargetField(k, v) {
      const n = Number(v);
      if (!isFinite(n)) return;
      if (k === "level") TARGET_CFG.level = Math.max(1, n);
      else if (k === "defenseUp") TARGET_CFG.defenseUp = Math.max(-100, Math.min(500, n));
      else if (k === "dmgReduction") TARGET_CFG.dmgReduction = Math.max(0, Math.min(100, n));
      recalc(); saveState();
    }
    function setTargetResist(elem, v) {
      const n = Number(v);
      if (!isFinite(n)) return;
      if (!TARGET_CFG.resist) TARGET_CFG.resist = targetDefaults().resist;
      TARGET_CFG.resist[elem] = Math.max(-100, Math.min(200, n));
      recalc(); saveState();
    }
    function resetTargetCfg() {
      TARGET_CFG = targetDefaults();
      renderTargetPanel(); recalc(); saveState();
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
      const presets = ECHO_PRESETS.filter(t => chrSame(t.forChr, echoCur) || t.forChr === "all");   // v369：canonKey/chrSame（预设归属也按角色比较）
      const presetOpts = `<option value="">— 选择预设模板 —</option>` + presets.map(t => `<option value="${t.id}">${t.name}</option>`).join("") + `<option value="__custom">＋ 保存当前为自定义模板</option>`;
      const subOpts = ECHO_SUB.map(x => `<button class="sub-add" onclick="addEchoSubTo('${x.k}')">＋ ${x.k}</button>`).join("");
      const slotBlocks = slots.map((s, si) => {
        const star = s.star || 1;
        const sec = secondMainOf(star);
        const secTxt = sec.atk ? ("第二主条 攻+" + sec.atk) : ("第二主条 生命+" + sec.hp);
        const starOpts = STAR_OPTIONS.map(n => `<option value="${n}" ${n === star ? "selected" : ""}>${STAR_LABEL[n]}（${n}C）</option>`).join("");
        const _curMain = mainStatOf(star, s.main);
        // v586：池外值（老存档/旧卡里的「生命」「共鸣效率+攻击」「治疗效果加成」这类多选串）补一条兜底显示 ——
        //   以前会被显示成池里第一条（假显示：用户以为选上了、引擎却按 0 结算）；ui-v2 早有这个兜底，原版对齐。
        const _escMain = String(s.main == null ? "" : s.main).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
        const mainOpts = (mainPoolOf(star) || []).map(x => `<option value="${x.k}" ${x.k === s.main ? "selected" : ""}>${x.k} · ${mainValTxt(x.v)}</option>`).join("")
          + (!_curMain && s.main ? `<option value="${_escMain}" selected>${_escMain} · 原配置（未计入）</option>` : "");
        const chips = (s.subs || []).map((sk, i) => {
          const kk = subKeyOf(sk);
          const isFlatAtk = (kk === "攻击固定");
          const isFlat = (kk === "攻击固定" || kk === "生命固定" || kk === "防御固定");
          // 固定攻击只有 4 档，老配置（字符串）默认按第 2 档；固定防御继承统一档位（默认⑦=40）
          const tt = isFlatAtk
            ? ((typeof sk === "object" && sk && sk.t) ? sk.t : 2)
            : subTierOf(echoCur, sk);
          const val = subValue(kk, tt);
          const valTxt = isFlat ? val : (val * 100).toFixed(1) + "%";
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
      const _curWn = cfg.weaponName || (WEAPONS[canonKey(echoCur)] && WEAPONS[canonKey(echoCur)].name) || "";   // v369：canonKey
      const wpSelOpts = _wlist.map(x => `<option value="${x.n}" ${x.n === _curWn ? "selected" : ""}>${x.n} · ${x.s}★ · 白值${x.w} · ${_SUBNAME[x.k] || x.k}+${(x.v * 100).toFixed(1)}%</option>`).join("");
      const chainOpts = [0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${cfg.chain === n ? "selected" : ""}>${n === 0 ? "0(无)" : n + "链"}</option>`).join("");
      // 副词条档位下拉（8 档，含该档各词条数值）
      // 首位声骸下拉（按当前套装过滤；显示首位加成）
      const firstCur = first4cOf(echoCur);
      const firstList = first4cList(echoCur);
      const first4cOpts = firstList.map(x => `<option value="${x.name}" ${firstCur && x.name === firstCur.name ? "selected" : ""}>[${ECHO_3C_DB.some(y => y.name === x.name) ? "3C" : "4C"}] ${x.name} · ${x.desc || "—"}</option>`).join("");
      const tierOpts = SUB_TIERS.map((T, i) => {
        const n = i + 1;
        return `<option value="${n}" ${(cfg.subTier || SUB_DEFAULT_TIER) === n ? "selected" : ""}>${T.n}档 · 暴${(T.crit * 100).toFixed(1)}% / 爆${(T.cdm * 100).toFixed(1)}% / 攻${(T.atk * 100).toFixed(1)}% / 防${T.defFlat} / 技能${(T.skill * 100).toFixed(1)}%</option>`;
      }).join("");
      // 面板加成摘要（v360：武器谐振顶层属性已从 echoBonus 移出，这里单独并入显示，免得摘要少算）
      const curElem = (CHARS[echoCur] && CHARS[echoCur].elem) || "衍射";
      const ec = echoBonus(echoCur, curElem, "重击");
      const _wr = (wp && wp.reso && (wp.reso[cfg.weapon || 1] || wp.reso[1])) || {};
      const _wrElem = (_wr.elem && ((_wr.elem[curElem] || 0) + (_wr.elem.ALL || 0))) || 0;
      const sum = `常驻加成：攻击%+${((ec.atkPct + (_wr.atk || 0)) * 100).toFixed(1)} · ${curElem}增伤+${((ec.elem + _wrElem) * 100).toFixed(1)} · 暴击+${((ec.crit + (_wr.crit || 0)) * 100).toFixed(1)} · 爆伤+${((ec.cdm + (_wr.cdm || 0)) * 100).toFixed(1)} · 固定攻击+${ec.fixAtk} · 生命%+${(((ec.lifePct || 0) + (_wr.hp || 0)) * 100).toFixed(1)} · 固定生命+${(ec.flatLife || 0)} · 防御%+${((ec.defPct || 0) * 100).toFixed(1)} · 固定防御+${(ec.fixDef || 0)} · 声骸共鸣效率+${((ec.erPct || 0) * 100).toFixed(1)} · 治疗加成+${((ec.healPct || 0) * 100).toFixed(1)}${cfg.subTier ? " · 副词条档位" + (SUB_TIERS[cfg.subTier - 1] || {}).n : ""}`;
      // 角色本体基础数值（白值 = 角色基础 + 武器白值）
      const base = CHARS[echoCur] || {};
      const wpw = (wpOf(echoCur) && wpOf(echoCur).white) || 0;
      const totalWhite = whiteAtkOf(echoCur);
      const wpStat = WEAPONS[canonKey(echoCur)] || WEAPONS[echoCur] || {};   // v369：canonKey
      const charBase = `
    <div class="char-panel">
      <div class="cp-item"><span class="cp-k">角色白值</span><span class="cp-v">${base.atk || 0}</span></div>
      <div class="cp-item"><span class="cp-k">+武器白值</span><span class="cp-v">${wpw}</span></div>
      <div class="cp-item"><span class="cp-k">=基础攻击</span><span class="cp-v gold">${totalWhite}</span></div>
      <div class="cp-item"><span class="cp-k">基础暴击</span><span class="cp-v">${(base.crit * 100).toFixed(1)}%</span></div>
      <div class="cp-item"><span class="cp-k">基础爆伤</span><span class="cp-v">${(base.cdm * 100).toFixed(0)}%</span></div>
      <div class="cp-item"><span class="cp-k">固定防御</span><span class="cp-v">${ec.fixDef || 0}</span></div>
      <div class="cp-item"><span class="cp-k">防御面板</span><span class="cp-v">${((base.def || 0) + (ec.fixDef || 0)) * (1 + (ec.defPct || 0) + (_wr.def || 0))}</span></div>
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
    ${(typeof window.SetRecommendHtml === "function") ? window.SetRecommendHtml(echoCur, set.name || "") : ""}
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
    const CFG_COLS = window.DATA_CFG_COLS;   // v447 单一来源：data\枚举-声骸.js（改前实测逐字等值）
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
          if (m.k === "攻击%") { row.atk = (row.atk || 0) + m.v; row.d.push("攻击%" + mainValTxt(m.v)); }
          else if (m.k === "生命%") { row.d.push("生命%" + mainValTxt(m.v)); }
          // v586：三档新主词条 —— 防御% 进 `scale:"def"` 伤害与治疗 `_defH`；共鸣效率只进面板 ER（喂 erConv）；
          //   治疗加成只进治疗量（不进任何伤害乘区）。这里只是**来源表**（显示），数值口径与引擎同一份池子。
          else if (m.k === "防御%") { row.d.push("防御%" + mainValTxt(m.v)); }
          else if (m.k === "共鸣效率") { row.d.push("共鸣效率" + mainValTxt(m.v)); }
          else if (m.k === "治疗加成") { row.d.push("治疗加成" + mainValTxt(m.v)); }
          else if (m.k === "暴击率") { row.crit = (row.crit || 0) + m.v; row.d.push("暴击率" + mainValTxt(m.v)); }
          else if (m.k === "暴击伤害") { row.cdm = (row.cdm || 0) + m.v; row.d.push("爆伤" + mainValTxt(m.v)); }
          else if (m.elem) {
            if (m.elem === elem) { row.add[elem] = (row.add[elem] || 0) + m.v; row.d.push(m.k + mainValTxt(m.v)); }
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
        const k2 = (kk === "攻击固定" || kk === "生命固定" || kk === "防御固定") ? (kk + " " + per.toFixed(0)) : (kk + " " + (per * 100).toFixed(1) + "%");
        const mixedTxt = o.mixed ? ("（逐条总和 " + ((kk === "攻击固定" || kk === "生命固定" || kk === "防御固定") ? o.v.toFixed(0) : (o.v * 100).toFixed(1) + "%") + "）") : "";
        return `${k2}×${o.n}${mixedTxt}`;
      };
      const anyMixed = Object.keys(subSum).some(kk => subSum[kk].mixed);
      const sub = { n: `声骸 副词条（${anyMixed ? "逐条设档" : "统一 " + T.n + "档"}）`, add: {}, fixed: true, d: [] };
      if (subSum["攻击%"]) { sub.atk = subSum["攻击%"].v; sub.d.push(fmtSub("攻击%")); }
      if (subSum["攻击固定"]) { sub.fix = (sub.fix || 0) + subSum["攻击固定"].v; sub.d.push(fmtSub("攻击固定")); }
      if (subSum["暴击率"]) { sub.crit = subSum["暴击率"].v; sub.d.push(fmtSub("暴击率")); }
      if (subSum["暴击伤害"]) { sub.cdm = subSum["暴击伤害"].v; sub.d.push(fmtSub("暴击伤害")); }
      // 生命%/生命固定/防御%/防御固定/共鸣效率：不影响攻击乘区，只列出来
      // （生命% 只对 scale=life 的技能生效；防御% 与防御固定只对 scale=def 生效；共鸣效率不进伤害）
      for (const kk of ["生命%", "生命固定", "防御%", "防御固定", "共鸣效率"]) if (subSum[kk]) sub.d.push(fmtSub(kk));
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
      if (reso.deep) wrow.deep = (wrow.deep || 0) + reso.deep;
      if (reso.skillE && reso.skillE[0]) wrow.add["普攻"] = (wrow.add["普攻"] || 0) + reso.skillE[0];
      if (reso.elem && reso.elem[elem]) wrow.add[elem] = (wrow.add[elem] || 0) + reso.elem[elem];
      if (reso.skill) for (const t in reso.skill) wrow.add[t] = (wrow.add[t] || 0) + reso.skill[t];
      R.push(wrow);

      // ⑧ 天赋/突破/链 + 队友：来自 BUFFS（战斗满buff口径，链数不满足的自动跳过）
      // ★ v390 B12：突破属性六项单列一行（数据来自 `CHAR_DB` 的 bAtk/bCrit/bCdm/bEl/bLife/bDef，
      //   引擎口径 = `brkOf()`，与 Engine.Damage.hit 完全同一条；不再是 BUFFS 里的 `*_bp_*` 手工条目）
      {
        const bk = brkOf(chr);
        const row = { n: "突破属性（角色等级突破·常驻）", add: {}, fixed: true, d: [] };
        if (bk.atk) { row.atk = bk.atk; row.d.push("攻击+" + (bk.atk * 100).toFixed(1) + "%"); }
        if (bk.crit) { row.crit = bk.crit; row.d.push("暴击+" + (bk.crit * 100).toFixed(1) + "%"); }
        if (bk.cdm) { row.cdm = bk.cdm; row.d.push("爆伤+" + (bk.cdm * 100).toFixed(1) + "%"); }
        if (bk.elem) {
          if (bk.elemType === elem) { row.add[elem] = (row.add[elem] || 0) + bk.elem; row.d.push(bk.elemType + "伤害+" + (bk.elem * 100).toFixed(1) + "%"); }
          else row.d.push(bk.elemType + "伤害+" + (bk.elem * 100).toFixed(1) + "%（本角色属性不符→不计）");
        }
        if (bk.life) row.d.push("生命上限+" + (bk.life * 100).toFixed(1) + "%（只影响生命倍率技能）");
        if (bk.def) row.d.push("防御+" + (bk.def * 100).toFixed(1) + "%（只影响防御倍率技能）");
        row.d = row.d.length ? (row.d.join(" ／ ") + " ｜ 来源 CHAR_DB（六项，原文=技能「分支强化：属性加成」）")
                             : "本角色无突破加成";
        R.push(row);
      }
      const slotOf = k => k === chr ? "" : (k === TEAM.sub1 ? "副C1" : k === TEAM.sub2 ? "副C2" : "队友") + "(" + (((CHARS[k] || {}).name || k).charAt(0)) + ") ";
      const inTeam = k => (k === TEAM.main || k === TEAM.sub1 || k === TEAM.sub2);
      for (const b of BUFFS) {
        if (!inTeam(b.chr)) continue;   // 只列当前配队成员的 buff
        if (b.chain) { const ccfg = echoCfg(b.chr); if ((ccfg.chain || 0) < b.chain) continue; }   // v369：canonKey
        if (b.fromSet) { const ccfg = echoCfg(b.chr); if (ccfg.set !== b.fromSet) continue; }   // 套装效果跟随（v369：canonKey）
        const isMain = chrSame(b.chr, chr);   // v369：拼音键/中文名键都算「本次角色」
        const row = { n: slotOf(b.chr) + b.name, add: {}, fixed: (b.dur >= 999), d: `${b.who || ""} ｜ ${b.zone} ｜ ${b.dur >= 999 ? "常驻（穿戴即生效）" : b.dur + "s（触发）"}` };
        switch (b.zone) {
          case "atk": row.atk = b.value; break;
          case "elem": row.add[elem] = (row.add[elem] || 0) + b.value; break;
          case "dmg": row.add["全伤"] = (row.add["全伤"] || 0) + b.value; break;
          // ★ v427（D2 · gndeep 旧字段下线）：原来 `case "deep": case "gndeep":` 两条并排 —— 旧字段
          //   「光噪加深」在这张表里就是「加深」一列（Excel N「效应/本命加深口径」）。
          //   旧字段下线后由 `effectdeep` 接管同一语义（它本来就是按效应名分桶的「加深」）：
          //   赞菲光队的 fei_deep 1.00 / fei_c2_deep 1.20 / zan_deep 0.20 一位不动（求和顺序也不变）；
          //   唯一可见变化 = 其他角色的「效应加深」条目（洛瑟菈 2 / 千咲 2 / 夏空 1 / 达妮娅 1 / 绯雪 1）
          //   以前在这张**只做展示**的表里不显示、现在显示（不进任何 KPI，见 102 号 §5）。
          case "deep": case "effectdeep": row.deep = (row.deep || 0) + b.value; break;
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
      const zoneColor = { atk: "#e8a33d", dmg: "#f4c26a", elem: "#e8a33d", skill: "#5ec8e6", deep: "#e26d5c", elemdeep: "#63c7a8", vuln: "#e26d5c", crit: "#63c7a8", cdm: "#63c7a8", res: "#9a7bff", def: "#8fa0b8", mult: "#b07bff" };
      const zoneLabel = { atk: "攻击", dmg: "全伤", elem: "属性增伤", skill: "技能增伤", deep: "加深", elemdeep: "衍射加深", vuln: "易伤", crit: "暴击", cdm: "爆伤", res: "抗性", def: "破防", mult: "倍率" };
      const _rowsAll = buffCoverage(res);
      const _roleChr = { main: TEAM.main, sub1: TEAM.sub1, sub2: TEAM.sub2 };
      const rows = (CB_FILTER.buff === "all")
        ? _rowsAll
        : _rowsAll.filter(function (b) { var tgt = _roleChr[CB_FILTER.buff]; return tgt && chrSame(b.chr, tgt); });
      const wrap = document.getElementById("cumBuffStrip");
      if (!wrap) return;
      const totalT = Math.max(maxT, 1);
      const evByT = {};
      for (const ev of currentAxis()) { if (ev.event) continue; evByT[ev.t.toFixed(2)] = ev; }   // ★ lane-ev1：事件行没有技能，别进伤害柱的悬停明细
      // ★ v416 迁移批 4-2：`charFull`（{zan,fei,shou} 三个角色名映射）**物理删除** —— 与 `chrCN()` 完全重复，
    //   显示处直接用 `chrCN()`（它对 60 个角色都成立，不再只有三个人）。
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
        const trigTxt = trig ? `${chrCN(trig.chr) || trig.chr}·${skillDef(trig.chr, trig.skill).name}` : `${b.start.toFixed(1)}s`;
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

      const full = html + axis + `<div style="font-size:10px;color:var(--txt3);margin-top:3px">● 圆点 = 该 buff 被触发的技能时间坐标（中心对齐）；色带从该点向右覆盖持续区间。横轴已与上方曲线的坐标轴<strong>像素对齐</strong>（0s 起点与曲线 0s 重合）。<br>▼ 伤害点默认<strong>按秒聚合</strong>：柱高=该秒总伤害，柱内按角色分段堆叠，<strong>悬停</strong>展开这一秒的逐击明细；要看单帧请切到「逐击」。</div>`;
      // ② 产物判等（与 R7 的 `AXIS_BAR_HTML` 同一口径）：拼好的 HTML 一字没变 → 一次 DOM 写都不做。
      //   数据没变时这条 2 万字符的 innerHTML 是整条链上**唯一还在写 DOM** 的地方，
      //   不判等就会把①省下的钱重新拽进重排窗口（实测：整段跳过曲线才让 67 行 recalc 从 35.7 → 20.6）。
      if (CumReuse.stripHtml === full) { CumReuse.stripSkip++; return; }
      CumReuse.stripHtml = full; CumReuse.stripWrite++;
      setInnerHtmlKeepFocus(wrap, full);      // 内容变了才写，且写完把焦点找回来（色带里有筛选勾选框）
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

    /* ============================================================
     *  v437 累计曲线「输入判等复用」（R7 残留 · 纯 UI/渲染层，引擎与 data\ 一字未动）
     * ------------------------------------------------------------
     *  改前实测（真浏览器 Edge + file:// + 本地 echarts，探针 `r7-perf-probe v33`，每档 9 次中位数，
     *  五道基线门（67 行 → KPI 2,481,431）全 PASS；原始 JSON 四份：
     *    改前 `_work\v437-cum-battery-pre.json`（v32 手抄字段）／ `_work\v437-cum-battery-pre-samefield.json`
     *    改后 `_work\v437-cum-battery-post.json`（与 samefield 那份**同一个投影函数**，逐字段可比）
     *    报告与对照表 `_work\R7b-曲线复用报告-20261122.md`）
     *    · 曲线段 `renderCum`：67 行 **20.4ms**、268 行 **33.0ms**（数据没变那一档，探针 same 模式，
     *      9 次写同一个值、签名 `distinctCurveInputs=1` —— 输入一字没差仍全量重画，就是本次的残留本体）；
     *      其中 `chartCum.setOption` 19.6 / 31.0ms，占九成以上。
     *    · setOption 里再拆：**两笔 DOM 尺寸读取 16.2ms（67 行）/ 28.6ms（268 行）**，调用栈抓到是
     *      ECharts 内部 `getViewportRootOffset` 读 `offsetLeft/offsetTop` —— 等于替浏览器把这一帧
     *      欠的布局结了（轴表刚 patch 完就是脏的）。真正属于画图的只有 1~3ms。
     *    · `effCumSeries`（v435 的前缀和）实测 **0.00ms**、签名本身 **0.00ms**（67 行 1607 字符 /
     *      268 行 6417 字符）→ 「不重算」值钱的地方不是前缀和，是**产物组装(0.8~2.3ms) + setOption + 色带 DOM 写**。
     *    · ②「避免在重排窗口里读尺寸」两条路都实测过、都不省钱：
     *      贵的那笔读的不是容器宽高 → 缓存宽高 / `ResizeObserver` **无从下手**；
     *      重画前先 `offsetHeight` 把布局结清（cumFlush 实验）→ setOption 20.6→3.3、曲线段 21.6→4.3，
     *      但端到端 53.3→54.3（268 行 123.3→114.4，方向还不一致）= **只把同一笔账从 ECharts 头上搬到我们自己头上**。
     *    · 天花板实测（cumCeil 的 skip 档 = 整段跳过）：端到端只值 **−5.8ms（67 行）/ −5.5ms（268 行）**，
     *      而曲线段自己账面是 −22 / −38ms → 差的那一截不是省了，是**换了人付**（见下面③）。
     *    · ③（降点抽样）因此更不需要，而且会动「点数 / 横轴时刻集合」，与 v435 定下的口径
     *      （末点逐位 == KPI、点数与时刻集合不变）直接相冲 → 不做。
     *  ★ 改后实测里查出一条**新机制**（写给下一位，别把它当成"没效果"）：
     *    曲线段归零后（cum 0.4 / 1.3ms、setOption 调用次数 1→0、尺寸读取 2→0 次），端到端只兑现
     *    **−7.4ms（67 行 52.2→44.8）/ −2.1ms（268 行 94.5→92.4）**；被"接走"的是**饼图**：
     *    `renderPies` 3.6→9.0ms（67 行）/ 3.4→15.9ms（268 行）。也就是**强制同步重排的欠账不会消失，
     *    只会跟着这一帧里下一个读几何的人搬家**（探针只插了六个 DOM 几何 getter，`getComputedStyle`
     *    这类触发点没记上账，所以 pie 的涨幅在 attrMed 里显示 0 次读取 —— 别据此断定"没有重排"）。
     *    ⇒ 想真吃到那 20~38ms，得把同一把判等再往**饼图**（`renderPies` 输入 = `aggregate` 结果）与
     *      同帧其余 DOM 写上覆盖，属于 R7 的同一条路，登记为下一批；本批不越界（曲线语义与 v435 口径优先）。
     *  changed 档（数据真变了，判等**不该**命中）实测不劣化：曲线段 23.8→24.6ms（67 行）、
     *    39.4→40.2ms（268 行）；R7 原电池（`PERF.battery`，真实改动档）改前/改后各 3 轮：
     *    mul67 57.2/54.6/50.0 → 58.1/63.5/56.3，mul268 119/122.5/115.1 → 126.7/126.6/125.0，
     *    batch268 112.4/104.3/110.3 → 103.6/101.4/107.3 —— 268 行档单轮散布本身 ±10ms，判不出劣化。
     *  纪律 D-曲线复用：
     *    · 「不重画」的前提是**图表的全部输入**都进签名（曲线点原始浮点、effDetail、tooltip 要显示的
     *      hits 字段、层数叠加的 zf 三元、stackLine 开关、effTotal），漏一个字段就是停在旧画面；
     *    · 签名只做算术，**绝不读 DOM 尺寸**（一读就把刚才那笔强制重排又付一遍）；容器尺寸交给
     *      现成的 `resize` 监听（`cumChart.resize()`），option 里没有像素相关字段，跳过重画不会画错；
     *    · ECharts 实例**新建/重建时必须把签名作废**（否则新图表停在「已经画过」的假状态）；
     *    · 色带按 R7 `AXIS_BAR_HTML` 的口径办：**产物判等**，内容一字没变就一次 DOM 写都不做 ——
     *      它是这条链上唯一还在写 DOM 的地方，不判等的话①省下的钱会被它拽回重排窗口。
     *    · ★ 加判等**必须同时加"复用产物 == 全量重画产物"的等价断言**（本批 C450：18 步 UI 动作，
     *      每步把"复用落给图表的 series"与"清缓存全量重画的 series"逐位对拍，且与独立算出的
     *      `want()`（直接读 `res.cumSeries` / `effCumSeries`）三方一致）—— 只测"命中了没"抓不到"复用错了"。
     *    · ★ 测"数据没变"要有**专门的档位**（探针 same 模式：9 次写同一个值）；只在真实改动档里看
     *      总耗时，判等有没有生效、省了多少都看不见。
     *    · ★ 性能对照必须**同新鲜度**：累计计数器（`AxisUi.perf.fulls` / `lastChanged`）与首屏 warm-up
     *      会让"跑过一轮的页面"和"刚打开的页面"给出不同的读数 —— 本次差点把这条差异当成改坏的证据，
     *      是靠"改前页面也重新打开再跑一遍"做的控制组才判干净的（见报告 §4）。
     * ============================================================ */
    const CumReuse = {
      sig: "", stripHtml: "", draw: 0, reuse: 0, stripWrite: 0, stripSkip: 0,
      reset() { this.sig = ""; this.stripHtml = ""; this.draw = this.reuse = this.stripWrite = this.stripSkip = 0; }
    };
    // FNV-1a 32 位（与探针/测试同一把哈希），增量喂字段，不拼大临时串
    function fnvFeed(h, s) {
      s = String(s);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      return h;
    }
    // 图表全部数据输入的内容签名：点数 + 末点原值 + 32 位哈希（三重校验，同 R7 的 C442 口径）
    function cumSigOf(res, maxT) {
      const cs = res.cumSeries || [], hs = res.hits || [], dtl = res.effDetail || [];
      let h = 2166136261 >>> 0;
      h = fnvFeed(h, "N" + cs.length + "|D" + dtl.length + "|H" + hs.length + "|T" + maxT
        + "|E" + (res.effTotal || 0) + "|S" + (CB_FILTER.stackLine !== false ? 1 : 0) + ";");
      for (let i = 0; i < cs.length; i++) { h = fnvFeed(h, cs[i].t); h = fnvFeed(h, ","); h = fnvFeed(h, cs[i].cum); h = fnvFeed(h, ";"); }
      for (let i = 0; i < dtl.length; i++) { h = fnvFeed(h, dtl[i].t); h = fnvFeed(h, ","); h = fnvFeed(h, dtl[i].dmg); h = fnvFeed(h, ";"); }
      for (let i = 0; i < hs.length; i++) {
        const x = hs[i] || {};
        h = fnvFeed(h, x.idx); h = fnvFeed(h, ","); h = fnvFeed(h, x.t); h = fnvFeed(h, ","); h = fnvFeed(h, x.dmg); h = fnvFeed(h, ",");
        h = fnvFeed(h, x.chr); h = fnvFeed(h, "/"); h = fnvFeed(h, x.code || x.sid); h = fnvFeed(h, "/"); h = fnvFeed(h, x.name); h = fnvFeed(h, "/");
        h = fnvFeed(h, x.mult); h = fnvFeed(h, "/"); h = fnvFeed(h, x.type); h = fnvFeed(h, "/"); h = fnvFeed(h, x.elem); h = fnvFeed(h, ";");
        h = fnvFeed(h, x.zf ? (x.zf.yan + "/" + x.zf.embers + "/" + x.zf.conv) : "-"); h = fnvFeed(h, ";");
      }
      return cs.length + "#" + (cs.length ? cs[cs.length - 1].cum : "-") + "#" + h.toString(16);
    }
    // tooltip 用**活引用**读 hits（跳过重画时也读到当前这份 res，不留旧闭包）
    let CUM_TIP_RES = null;
    function cumTooltipFormatter(ps) {
      const res = CUM_TIP_RES;
      if (!res) return "";
      // 多序列后 ps[0] 可能是「焰光/烈阳余烬」，取没有 seriesName 的那条（累计曲线）
      const p = ps.find(x => !x.seriesName) || ps[0];
      if (!p) return "";
      // trigger:"axis" 时 p.value 是 [t, y] 数组，需取第二项（原写法 Math.round(数组) → NaN）
      const val = Array.isArray(p.value) ? p.value[1] : p.value;
      const t = Number(p.axisValue);
      // 取离光标最近的伤害事件（容差 0.4s），避免必须精确悬停在坐标点
      let h = null, bd = 1e9;
      for (const x of (res.hits || [])) { const d = Math.abs(x.t - t); if (d < bd) { bd = d; h = x; } }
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

    function renderCum(res) {
      const maxT = Math.max(res.cumSeries.length ? res.cumSeries[res.cumSeries.length - 1].t : 30, 1);
      const sig = cumSigOf(res, maxT);           // 只做算术，不碰 DOM（碰尺寸就把强制重排再付一遍）
      CUM_TIP_RES = res;
      renderBuffStrip(res, maxT);
      if (typeof echarts === "undefined") return; // echarts 未加载时仅显示色带横轴（defer 加载完成后由 script onload 补一次 recalc）
      // ★ 这时**不能**记签名：图表还没画过，补算那一次必须真画。
      if (!cumChart) { cumChart = echarts.init(document.getElementById("chartCum")); CumReuse.sig = ""; }  // 新实例 → 作废签名
      // ① 输入判等：曲线点 / effDetail / hits 明细 / 层数开关一字没差 → 不组 pts、不拼 option、不 setOption
      if (sig === CumReuse.sig) { CumReuse.reuse++; return; }
      CumReuse.sig = sig; CumReuse.draw++;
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
          // v437：formatter 提到外层、读 `CUM_TIP_RES` 活引用 —— 跳过重画时 tooltip 也不会停在旧 hits
          formatter: cumTooltipFormatter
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

    // ============================================================
    //  饼图「输入判等复用」（v450 · W2，承接 v437 的 D167）
    // ------------------------------------------------------------
    //  v437 给累计曲线上了判等之后，曲线段 20.4/33.0 → 0.4/1.3ms，但**端到端只兑现 −7.4/−2.1ms**：
    //  强制同步重排的账不会消失，只会跟着「这一帧里下一个读几何的人」搬家 —— 接账的正是这里
    //  （`renderPies` 3.6→9.0 / 3.4→15.9ms）。本函数就是给同一把判等补上饼图这一格。
    //
    //  口径（改之前先读，D165~D168 的同一套）：
    //    · **判等同源**：用 v437 的 `fnvFeed` + 「计数 + 32 位哈希」那套，不另造第二套判等机制（D156）。
    //      签名**只做算术、绝不读 DOM 几何**（读一次就把刚省下的强制重排再付一遍）。
    //    · 签名的输入 = **饼图全部上屏内容**：三张饼的 `byType/byElem/byChr`（键序 + 取整后的值，
    //      值就是 ECharts 画的那份 `Math.round(v)`）+ 三份 `*Detail`（点击弹窗里的逐技能行：
    //      `name/sid/chr/dmg/n`，含键序 —— 角色调色板按 `byChr` 的键序上色）。
    //      `ag.total/effTotal/zanPct` 不进签名：饼图一个都不读它们。
    //    · 命中就**整段跳过**：不组数据、不拼 option、不 `setOption`、不重绑点击。
    //    · ECharts 实例**新建/重建时必须作废签名**（v437 踩过：新实例会停在「已经画过」的假状态）。
    //    · 点击弹窗要显示的明细改为读**活引用** `PIE_LIVE`（与 v437 把 tooltip formatter 提到外层同源）：
    //      跳过重画时 handler 也不会停在旧 `ag` 对象上。
    // ============================================================
    const PieReuse = { sig: "", draw: 0, reuse: 0, reset() { this.sig = ""; this.draw = this.reuse = 0; } };
    // 点击要读的活引用（每次调用 renderPies 都刷新；跳过重画也刷新，所以弹窗不会看到旧明细）
    const PIE_LIVE = { byType: null, byElem: null, byChr: null, typeDetail: null, elemDetail: null, chrDetail: null };
    // 饼图全部输入的签名：键序 + 值（取整后的上屏值）+ 明细（逐技能 raw dmg / 段数）
    function pieSigOf(ag) {
      const n0 = o => Object.keys(o || {}).length;
      let h = 2166136261 >>> 0;
      h = fnvFeed(h, "T" + n0(ag.byType) + "|E" + n0(ag.byElem) + "|C" + n0(ag.byChr) + ";");
      const feedVal = (obj) => {
        for (const k of Object.keys(obj || {})) {
          h = fnvFeed(h, k); h = fnvFeed(h, "="); h = fnvFeed(h, Math.round(obj[k])); h = fnvFeed(h, ";");
        }
      };
      feedVal(ag.byType); feedVal(ag.byElem); feedVal(ag.byChr);
      const feedDetail = (d) => {
        for (const k of Object.keys(d || {})) {
          h = fnvFeed(h, "[" + k + "]");
          const sub = d[k] || {};
          for (const sk of Object.keys(sub)) {
            const x = sub[sk] || {};
            h = fnvFeed(h, sk); h = fnvFeed(h, "/"); h = fnvFeed(h, x.name); h = fnvFeed(h, "/");
            h = fnvFeed(h, x.sid); h = fnvFeed(h, "/"); h = fnvFeed(h, x.chr); h = fnvFeed(h, "/");
            h = fnvFeed(h, x.dmg); h = fnvFeed(h, "/"); h = fnvFeed(h, x.n); h = fnvFeed(h, ";");
          }
        }
      };
      feedDetail(ag.typeDetail); feedDetail(ag.elemDetail); feedDetail(ag.chrDetail);
      return n0(ag.byType) + "#" + n0(ag.byElem) + "#" + n0(ag.byChr) + "#" + h.toString(16);
    }
    function renderPies(ag) {
      if (typeof echarts === "undefined") return; // echarts 未加载时跳过饼图（defer 加载完成后由 script onload 补一次 recalc）
      if (!typeChart) { typeChart = echarts.init(document.getElementById("chartType")); PieReuse.sig = ""; }
      if (!elemChart) { elemChart = echarts.init(document.getElementById("chartElem")); PieReuse.sig = ""; }
      if (!chrChart && document.getElementById("chartChr")) { chrChart = echarts.init(document.getElementById("chartChr")); PieReuse.sig = ""; }
      // 活引用（点击弹窗用）：即使这一帧跳过重画，也要指向当前这份 ag
      PIE_LIVE.byType = ag.byType; PIE_LIVE.byElem = ag.byElem; PIE_LIVE.byChr = ag.byChr || {};
      PIE_LIVE.typeDetail = ag.typeDetail || {}; PIE_LIVE.elemDetail = ag.elemDetail || {}; PIE_LIVE.chrDetail = ag.chrDetail || {};
      // ① 输入判等：三张饼的数据源 / 上屏值 / 弹窗明细一字没差 → 整段跳过（不组数据、不拼 option、不 setOption）
      const sig = pieSigOf(ag);
      if (sig === PieReuse.sig) { PieReuse.reuse++; return; }
      PieReuse.sig = sig; PieReuse.draw++;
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
      const wireClick = (chart, which, title) => {
        if (!chart) return;
        chart.off("click");
        chart.on("click", p => {
          if (!p || !p.name) return;
          // 读**活引用**（v450）：跳过重画时 handler 也不会停在旧的 ag 上
          const detail = PIE_LIVE[which + "Detail"] || {};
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
      wireClick(typeChart, "type", "伤害构型 · 按技能类型");
      wireClick(elemChart, "elem", "伤害构型 · 按属性");
      wireClick(chrChart, "chr", "伤害构型 · 按角色");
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
            COND: COND_GLOBAL,        // v392：顶部条件条（轴行 cond 覆盖它；缺字段 = 空 = 旧口径）
            CRIT_MODE, echoCur, calcStep, calcSid, FOLD,
            HG: { max: HARM_GAUGE.max, gain: HARM_GAUGE.gain, lockout: HARM_GAUGE.lockout },
            // ★ v423：近似机制开关 + 手填值（旧档没有该字段 → 全部回落默认值，`SAVE_VER` 不升）
            APPROX: { on: FEATURES.approx, vals: FEATURES.approxVals },
            // ★ v430：轴级输入（目标档位 / 目标阶级 / 谐振层数；旧档没有 → 全默认 = 旧口径）
            AXISIN: FEATURES.axisIn,
            // ★ v498（J-8 批3）：多怪队列 + 溢出模式 + 当前下标（**旧档没有这三个字段 → 单怪默认态**，`SAVE_VER` 不升）
            //   `TARGET` 仍是「第 0 只的快照」（回退到旧版 HTML 的人不至于丢目标配置，v458 §7 的 D179 手法）；
            //   但**写出去的是去运行期字段的副本**（`hpCur`/`dead`/`deadAt` 不该进档）。
            TARGET: monSaveOne(MON_QUEUE.length ? MON_QUEUE[0] : TARGET_CFG),
            MON: MON_QUEUE.map(function (m) { return monSaveOne(m); }),
            MONMODE: MON_MODE,
            MONIDX: MON_IDX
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
        const bad = axisState.filter(r => r && String(r.skill) !== ENTER_SKILL_ID
          // ★ lane-ev1：事件行本来就没有技能 —— 不能被算成「技能库里找不到的旧存档」（否则事件行多了会误判整轴）
          && String(r.event || "") === ""
          && !((SKILLS[r.chr] || []).some(s => s.id === r.skill || s.code === r.skill))).length;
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
        // v392 条件列：顶部条件条（旧档没有该字段 → 空对象，行为与加这个机制之前一致）
        COND_GLOBAL = {};
        if (d.COND && typeof d.COND === "object") {
          for (const _k in d.COND) { const _v = Number(d.COND[_k]); if (isFinite(_v)) COND_GLOBAL[_k] = _v; }
        }
        if (d.ECHO_CONFIG && typeof d.ECHO_CONFIG === "object") {
          // 旧档（v205 及以前）的 c1a/... 在这里一次性搬成 slots
          for (const k in d.ECHO_CONFIG) ECHO_CONFIG[k] = migrateEchoCfg(d.ECHO_CONFIG[k]);
        }
        if (Array.isArray(d.PLANS) && d.PLANS.length) {
          // ★ 参考轴批（2026-12-05）：存档里的 PLANS 是保存当时的快照 → 补回数据侧的 hidden 参考方案
          //   （判据见 `withHiddenPlans` 注释：只补缺失的 hidden 条目，不动用户自己的方案）
          PLANS = withHiddenPlans(d.PLANS);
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
        // ★ v423：近似机制开关 + 手填值（旧档没有该字段 → 保持默认：开关按 DATA_APPROX 的 def，值全空）
        if (d.APPROX && typeof d.APPROX === "object") {
          FEATURES.approx = Object.assign({}, (d.APPROX.on && typeof d.APPROX.on === "object") ? d.APPROX.on : {});
          FEATURES.approxVals = Object.assign({}, (d.APPROX.vals && typeof d.APPROX.vals === "object") ? d.APPROX.vals : {});
        }
        // ★ v430：轴级输入（目标档位 / 目标阶级 / 谐振层数）—— 旧档没有该字段 → 全默认 = 旧口径。
        //   只收声明里存在的 key（手改存档塞进来的陌生键直接丢掉），值由 `AxisIn.val` 再夹一次。
        if (d.AXISIN && typeof d.AXISIN === "object") {
          FEATURES.axisIn = {};
          for (const _k in d.AXISIN) {
            if ((window.DATA_AXIS_FIELDS || {})._axis && ((window.AxisIn || {}).set)) window.AxisIn.set(_k, d.AXISIN[_k]);
          }
        }
        if (d.TARGET && typeof d.TARGET === "object") {   // 目标（敌人）配置（v351 起保存；旧档没有则用默认）
          const _bd = targetDefaults();
          // ★ v496（J-8 批1）：除四个旧字段，还要恢复**怪物身份 / 防御 / 血量** —— 否则「读档」会把
          //   `TARGET_CFG` 换成一个只有 4 个字段的字面量对象，`defense` 丢失 ⇒ `targetDefense()` 退到
          //   「表没加载」分支（Lv≠100 时悄悄回到错值）。旧档没有这几位 → 全部回落默认怪，四字段值不变。
          //   ⚠ 血量必须走 `monHpNorm`：`JSON.stringify(Infinity)` 产出 `null`，直接 `Number(null)` = 0
          //     会把「无限血」读成「0 血」（批 2 接扣血之后就是必死 + 溢出全开）。
          const _mid = (typeof d.TARGET.monId === "string" && monRowOf(d.TARGET.monId)) ? d.TARGET.monId : _bd.monId;
          const _mrow = monRowOf(_mid) || {};
          const _mdef = Number(_mrow.防御), _mcost = Number(_mrow.cost档);
          TARGET_CFG = {
            level: Number(d.TARGET.level) > 0 ? Number(d.TARGET.level) : _bd.level,
            defenseUp: isFinite(Number(d.TARGET.defenseUp)) ? Number(d.TARGET.defenseUp) : 0,
            dmgReduction: isFinite(Number(d.TARGET.dmgReduction)) ? Number(d.TARGET.dmgReduction) : 0,
            resist: Object.assign({}, _bd.resist, d.TARGET.resist || {}),
            monId: _mid,
            name: (typeof d.TARGET.name === "string" && d.TARGET.name) ? d.TARGET.name : (_mrow.名称 || _bd.name),
            tier: (typeof d.TARGET.tier === "string" && d.TARGET.tier) ? d.TARGET.tier : (_mrow.危险等级 || _bd.tier),
            cost: (isFinite(_mcost) && _mcost > 0) ? _mcost : _bd.cost,
            defense: (isFinite(_mdef) && _mdef > 0) ? _mdef : _bd.defense,
            hp: monHpNorm(d.TARGET.hp),
          };
        }
        // ★ v498（J-8 批3）：**多怪队列 + 溢出模式 + 当前下标** 的恢复
        //   · 旧档（没有 `MON`）⇒ 队列空 = 单怪默认态，`curMon()` 仍返回 `TARGET_CFG`（**与批 2 逐位相同**）；
        //   · 逐字段兜底全走 `monFromSave`（与上面 `TARGET` 分支**同一套判据**，不再写第二套 ——
        //     批 1 的教训就是 `TARGET` 分支曾只恢复四字段、把 `defense`/`hp` 丢掉，C149 现在守着）；
        //   · `hp` 一律走 `monHpNorm`：`JSON.stringify(Infinity)` 是 `null` ⇒ `Number(null) = 0` 会把
        //     「无限血」读成「0 血」（批 2 接扣血之后就是必死 + 溢出全开）；
        //   · 队列非空时把 `TARGET_CFG` 指到**第 0 只本体**（`TARGET` = 第 0 只的别名）：两处配置永远同一份，
        //     不重演 D179/D180/D182 的「同一判据两处写」。
        MON_MODE = (Number(d.MONMODE) === 1) ? 1 : 0;
        MON_QUEUE = [];
        MON_IDX = 0;
        MON_SWITCHES = [];
        if (Array.isArray(d.MON) && d.MON.length) {
          const _bd2 = targetDefaults();
          MON_QUEUE = d.MON.map(function (e) { return monFromSave(e, _bd2); });
          monStampTargetKeys(MON_QUEUE);
          const _ix = Math.floor(Number(d.MONIDX));
          MON_IDX = (isFinite(_ix) && _ix > 0) ? Math.min(MON_QUEUE.length - 1, _ix) : 0;
          TARGET_CFG = MON_QUEUE[0];
        }
        teamKeys();                                 // 确保配队角色已注册
        repairStaleAxis();
        repairZanfeiAxis();                         // 赞菲光轴时间口径（旧档）
        renderPlanBar(); renderTeamBar(); renderAxisTable();
        restoreCritMode(); renderTargetPanel(); recalc();
        return true;
      } catch (e) { console.warn("[P2] 恢复存档失败：", e); return false; }
    }

    function clearState() {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
      const el = document.getElementById("saveHint");
      if (el) el.textContent = "存档已清除（刷新后回到默认方案）";
    }
    // 手动「保存/清除」入口
    function saveNow() { BOOTED = true; AxisUi.flush(); saveState(true); alert("已保存到本地（刷新后自动恢复）"); }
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
      "角色-面板.js": { note: "角色面板 + 已接入角色 + 专武/模态表", vars: () => [["DATA_CHARS", CHARS], ["DATA_CHAR_DB", CHAR_DB], ["DATA_DEFAULT_WEAPON", window.DATA_DEFAULT_WEAPON], ["DATA_DEFAULT_WEAPON_LEVEL", window.DATA_DEFAULT_WEAPON_LEVEL], ["DATA_CHAR_MODES", window.DATA_CHAR_MODES]] },
      "角色-技能.js": { note: "技能库（伤害类型/倍率/分支/能量）", vars: () => [["DATA_SKILLS_DB", SKILLS_DB], ["DATA_SKILL_BRANCH", window.DATA_SKILL_BRANCH], ["DATA_SKILLS", window.DATA_SKILLS], ["DATA_CHAR_ENERGY", window.DATA_CHAR_ENERGY]] },
      "声骸-套装.js": { note: "声骸套装（母）", vars: () => [["DATA_ECHOES", ECHOES]] },
      "声骸-首位.js": { note: "首位声骸（3C/4C）（子）", vars: () => [["DATA_ECHO_4C", ECHO_4C], ["DATA_ECHO_4C_DB", ECHO_4C_DB], ["DATA_SET_4C", SET_4C], ["DATA_ECHO_3C_DB", window.DATA_ECHO_3C_DB], ["DATA_SET_3C", window.DATA_SET_3C]] },
      "武器-数据.js": { note: "武器库（母）", vars: () => [["DATA_WEAPONS", WEAPONS], ["DATA_WEAPON_DB", WEAPON_DB], ["DATA_WEAPON_DB2", window.DATA_WEAPON_DB2]] },
      "枚举-声骸.js": { note: "声骸词条/档位枚举", vars: () => [["DATA_ECHO_MAIN", ECHO_MAIN], ["DATA_ECHO_SUB", ECHO_SUB], ["DATA_SUB_TIERS", SUB_TIERS], ["DATA_SUB_ATK_FLAT", SUB_ATK_FLAT], ["DATA_SUB_DEFAULT_TIER", SUB_DEFAULT_TIER], ["DATA_SUB_FIX_ATK", SUB_FIX_ATK], ["DATA_ECHO_FIX_ATK", ECHO_FIX_ATK], ["DATA_CFG_COLS", window.DATA_CFG_COLS], ["DATA_ROLE_LABEL", window.DATA_ROLE_LABEL], ["DATA_CHAR_TAG", window.DATA_CHAR_TAG]] },
      "枚举-效应.js": { note: "效应体系（效应表 + 机制表 + 偏移映射 + 全局参数）", vars: () => [["DATA_EFFECTS", EFFECTS], ["DATA_EFFECT_MECH", window.DATA_EFFECT_MECH], ["DATA_OFFSET_MECH", window.DATA_OFFSET_MECH], ["DATA_EFFECT_PARAMS", window.DATA_EFFECT_PARAMS]] },
      "增益-BUFFS.js": { note: "增益库 322 条", vars: () => [["DATA_BUFFS", window.DATA_BUFFS]] },
      // ★ v439（审视 R6 遗留①根修，实测定性 = 出路②「页面不需要它」）：`角色-官方面板.js` **已从本清单摘掉**，
      //   与 `效应-倍率.js` / `机制-状态.js` / `声骸-推荐.js` 同一口径（只读表不进写回清单，见 D113）。三条证据：
      //   ① **页面运行时 0 个读者** —— 全 html 对 `OFFICIAL_CHAR_PANEL` 的引用只有本清单这一行登记 + v390 的一句
      //      说明注释（原实测 `git grep` 命中 2 处），没有任何计算或 UI 读它；官方 90 级值进页面的通路是
      //      `_scripts\gen_official_panel.py` 把它**同步进 `DATA_CHAR_DB`**，页面读的是 CHAR_DB。
      //   ② **真读者都在 `_scripts\` 侧、且按磁盘路径 + 正则直接读这个文件**（`gen_official_panel.py` 写、
      //      `sync_chars_panel.py` 读），不经 `DATA_FILES`、不经页面全局 → 摘掉不会弄断基准卡或生成脚本。
      //   ③ 它是**生成物**，文件头三行写着「由 _scripts/gen_official_panel.py 生成，勿手改」；而 serializeDataFile
      //      只会产出「模拟器保存于 <时间>」+ 一行 JSON → **即使补了 `<script src>` 让它有值，一次「保存」照样会
      //      冲掉那三行权威源注释**（界面根本没有它的编辑入口，`SRC_KIND_FILE` 里无对应 kind）。
      //   ⇒ 加 `<script src>` 只会白背 9.6KB 并把「不该被 UI 写的生成表」变成可写；摘掉 = 不加载也不写回，两边一致。
      //   ⚠ 它**仍在磁盘上**、`data\_manifest.js` 仍登记（status `draft` → 现在改为 `readonly`），要更新数值请跑生成脚本。
      //   兜底：任何人再把「页面不加载的表」登记进本清单，`serializeDataFile()` 会当场拒绝并报错（v439 护栏），
      //   `_scripts\schema-check.mjs` S5 也加了通用硬错误「登记进 DATA_FILES 的文件必须有 `<script src>`」。
      // ★ v416 迁移批 4-2：新增的预设轴文件（只读常量；加进清单是为了「整包历史/整包快照」能带上它）
      //   ⚠ `机制-状态.js` 刻意**不在**这里 —— 它是注释密集的声明文件，走「保存」会被 JSON 化冲掉注释；
      //     本批搬进去的三张表（DATA_SHIELD_GRANT / DATA_AXIS_HINTS / DATA_BRIDGES）都是**只读声明**，
      //     界面不编辑它们，所以不写回 = 不会丢数据。
      // ★ v421 迁移批 4-7：`方案-预设.js` 多了**方案表**（DATA_PLANS / DATA_TEAM），一并写回。
      "方案-预设.js": { note: "预设轴（今折守 48 行 / 赞菲光 67 行）+ 方案表（PLANS/TEAM）", vars: () => [["DATA_PRESET_AXES", window.DATA_PRESET_AXES], ["DATA_PLANS", PLANS], ["DATA_TEAM", TEAM]] },
      // ★ v421 迁移批 4-7：**配装源表**（11 角色 / 181 行）。它同时是 P9 源数据写回的目标 →
      //   必须在这里登记（否则界面上的配装改动只活 localStorage），而且全局必须进 vars()
      //   （否则「保存」会用空文本把文件覆盖掉）。`ECHO_CONFIG_SRC` 就是 `window.DATA_ECHO_CONFIG` 本体
      //   （引擎只 `const ECHO_CONFIG_SRC = window.DATA_ECHO_CONFIG || {}`），所以面板改动直接可序列化。
      "方案-配装.js": { note: "配装源表（11 角色声骸 5 槽 / 套装 / 首位 / 专武 / 共鸣链）+ 声骸预设模板", vars: () => [["DATA_ECHO_CONFIG", ECHO_CONFIG_SRC], ["DATA_ECHO_PRESETS", ECHO_PRESETS]] },
      // ★ v496（J-8 批1）：**怪物数值表**（310 只 × Lv100 + 等级换算系数）。它是**只读抓取表**
      //   （抓取/生成脚本在 `_scripts\`，界面没有编辑入口），登记进清单的唯一目的 = 「整包历史 / 整包快照」带上它
      //   （与 `方案-预设.js` 同口径）。⚠ 代价照实记：真走「保存源数据」会把它 JSON 化成
      //   `window.DATA_MONSTERS = [...]` 一行（文件头那 40 行来源/口径注释会被冲掉，数值不丢）——
      //   与 `增益-BUFFS.js` 的既有代价同性质，属可接受；要恢复注释请重跑抓取脚本。
      //   三个全局都必须进 vars()：否则 v439 护栏会拒写（`serializeDataFile` 见 undefined 就抛错）。
      "怪物-数据.js": { note: "敌对生物数值表（310 只 × Lv1~Lv120，非官方来源 wuther.in）+ 等级换算系数", vars: () => [["DATA_MONSTERS", window.DATA_MONSTERS], ["DATA_MONSTER_SCALE", window.DATA_MONSTER_SCALE], ["DATA_MONSTER_META", window.DATA_MONSTER_META]] },
      // ⚠ `效应-倍率.js` 同样**不在**这里：表里装的是**函数**（f(n[,m])），JSON.stringify 会丢 → 见数据文件头注释。
    };


    // 能否直接写回原文件？（file:// 下 showSaveFilePicker 不可用）
    function canWriteDirectly() {
      return (typeof window.showSaveFilePicker === "function") && location.protocol !== "file:";
    }

    // 序列化某个数据文件为 JS 文本
    // ★ v439 护栏（审视 R6 遗留①的兜底）：清单里登记了这个文件、但页面上对应全局不在位（多半是 html 没有
    //   它的 `<script src>` → 文件压根没加载，或 vars() 里的全局名写错）→ **抛错拒绝序列化**。
    //   改前这里是 `if (v === undefined) continue;` —— 静默跳过，于是「保存源数据」会把这张表写回成
    //   **只剩注释头的空壳**（实测 `角色-官方面板.js` 65 角色 / 90 级 → 51 字符）且**不报任何错**。
    //   空 vars() 同样拒绝：写出去也是空壳。调用方不许把这个异常吞掉（见 writeBackFiles / snapshotAllSources）。
    function serializeDataFile(name) {
      const cfg = DATA_FILES[name];
      if (!cfg) return null;
      const pairs = cfg.vars();
      if (!pairs.length) {
        throw new Error("「" + name + "」在 DATA_FILES 里登记了，但 vars() 是空的 —— 写回去只会得到只剩注释头的空壳，已拒绝");
      }
      const miss = [];
      for (const p of pairs) { if (p[1] === undefined) miss.push(p[0]); }
      if (miss.length) {
        throw new Error("「" + name + "」在 DATA_FILES 里登记了 " + pairs.length + " 个全局，但当前页面缺少：" + miss.join("、")
          + " —— 这个文件在 html 里没有 <script src=\"data/" + name + "\">（页面不加载它）或全局名写错了；"
          + "写回去会把 " + pairs.length + " 个全局里的 " + miss.length + " 个静默丢掉（空壳/半壳），已拒绝");
      }
      let out = "// data/" + name + "  —— 模拟器保存于 " + new Date().toLocaleString("zh-CN") + "\n\n";
      for (const [g, v] of pairs) { out += "window." + g + " = " + JSON.stringify(v) + ";\n\n"; }
      return out;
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

    const RESO_HINT = "格式： 键=值 | 键.子键=值 | eff[序号]={z:乘区, v:值, k:属性或类型, trig:触发条件, dur:持续秒, ly:层数, team:全队}。常用键：atk 攻击% / defIgnore 无视防御% / deep 整体加深% / elem.属性名 属性增伤 / skillX:[普攻,重击] 技能类型增伤 / eff[] 条件效果（效应加深写 {z:effectdeep, v:0.2, k:光噪效应}）。";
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
      const direct = [], dl = [], fail = [], blocked = [];
      for (const n of names) {
        let txt = null;
        try { txt = serializeDataFile(n); }
        // ★ v439：护栏拦下的（清单登记了但页面缺全局）**绝不写盘**，并把原因原样交给调用方显示，
        //   不许像改前那样 `catch (e) { txt = null; }` 一句「失败」带过（改前正是这里静默，用户看不出是被拒还是出错）。
        catch (e) { blocked.push({ name: n, why: String((e && e.message) || e) }); continue; }
        if (txt == null) { fail.push(n); continue; }
        const r = await writeSourceFile(n, txt);
        if (r.direct) direct.push(n); else if (r.ok) dl.push(n); else fail.push(n);
      }
      return { direct: direct, dl: dl, fail: fail, blocked: blocked };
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
        // ★ v439：护栏拒写的单独一段（磁盘一字未动 + 说清缺什么、怎么修），不要混进「失败」里含糊过去
        if (res.blocked && res.blocked.length) {
          tip += "\n\n⚠ 已拒绝写回 " + res.blocked.length + " 个文件（磁盘上这些文件一字未动，避免写成空壳）：\n· "
            + res.blocked.map(function (b) { return b.name + " —— " + b.why; }).join("\n· ")
            + "\n修法是二选一：在 html 里补该文件的 <script src>（页面确实要用它），或把它从 DATA_FILES 清单里摘掉（页面不需要它）。";
        }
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
    // ★ v439：护栏拒写的文件**不再静默缺席** —— 记进 snap.blocked，历史行里显示、console.warn 也打出来，
    //   免得某天整包快照少一张表还没人知道（回滚只写 files 里有的键，缺的文件不会被覆盖，方向是安全的）。
    function snapshotAllSources() {
      const files = {}, blocked = [];
      for (const n in DATA_FILES) {
        let txt = null;
        try { txt = serializeDataFile(n); }
        catch (e) { blocked.push({ name: n, why: String((e && e.message) || e) }); continue; }
        if (txt != null) files[n] = txt;
      }
      // 也把配方/方案状态一并存（便于完整还原场景）
      return {
        files, blocked, plans: (typeof PLANS !== "undefined" ? JSON.parse(JSON.stringify(PLANS)) : null),
        curPlan: (typeof CUR_PLAN !== "undefined" ? CUR_PLAN : null)
      };
    }
    // 压入整包历史（reason 仅作说明）
    function pushBundleHistory(reason) {
      const snap = snapshotAllSources();
      if (snap.blocked && snap.blocked.length) {
        console.warn("[bundle] 整包快照有 " + snap.blocked.length + " 个文件被序列化护栏拒绝（未写入快照）："
          + snap.blocked.map(function (b) { return b.name + " → " + b.why; }).join(" ｜ "));
      }
      const item = {
        ts: Date.now(), reason: reason || "", nFiles: Object.keys(snap.files).length,
        nBlocked: (snap.blocked || []).length,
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
      <td>${x.nFiles} 个文件 · ${(x.size / 1024).toFixed(1)} KB${x.nBlocked ? ` <span style="color:#e8a33d">⚠ 护栏拒写 ${x.nBlocked} 个</span>` : ""}</td>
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
        alert("「" + name + "」格式校验未通过，未导入：\n· " + v.errs.join("\n· "));
        inp.value = ""; return;
      }
      if (!confirm("「" + name + "」格式校验通过（变量：" + v.vars.join(", ") + "）。\n确定导入并覆盖内存数据？（会先整包备份）")) {
        inp.value = ""; say(""); return;
      }
      pushBundleHistory("导入源文件（" + name + "）");        // 整包备份
      const r = evalDataFileText(text);
      for (const g in r.vars) { try { window[g] = r.vars[g]; } catch (e) { } }
      say('<span style="color:#6ee7a8">✓ 已导入 ' + v.vars.join(", ") + "</span>");
      inp.value = "";
      try { renderSrcEdit(); } catch (e) { }
      try { renderAxisTable(); recalc(); } catch (e) { }
      alert("「" + name + "」已导入（" + v.vars.join(", ") + "）。\n"
        + (v.warn && v.warn.length ? "注意：忽略了未知变量 " + v.warn.join(", ") + "\n" : "")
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
    // ============================================================
    //  累计曲线的【效应伤害按结算时刻归并】（v435 · 审视报告 R5）
    // ------------------------------------------------------------
    //  引擎把两条账分开记：
    //    · `cum` / `cumSeries` 只累计**直伤**（`TL.record` 每击推一个 {t, cum} 点）
    //    · 异常效应自身造成的伤害另记 `effTotal` + 逐条明细 `effDetail = [{ t: 结算时刻, dmg, … }]`
    //  曲线要回答的是「到此刻为止一共打了多少」，所以第 i 个点只能加
    //  **「该时刻及之前已结算」**的那部分效应伤害。
    //  ★ 旧写法（v356 起）把整轴的 `effTotal` 当**常数**加在每个点上：总额没错，但形状错了 ——
    //    曲线从 0 秒起就背着全轴效应伤害（赞菲光 0.18s 那一点：此刻实际只结算了 485，
    //    却被画上整轴的 27,472 → 该点 y 从 17,592 虚增到 44,580，效应部分虚高 56.6 倍）。
    //  口径（三条，改动时别破）：
    //    ① **点数与横轴范围不变** —— 点集合仍是直伤命中时刻（实测效应结算时刻全部落在这些点上），
    //      只修 y 值 → 下方 buff 色带与曲线的像素对齐（`renderBuffStrip(res, maxT)`）不受影响；
    //    ② **末点用引擎给的 `effTotal` 收口**，不用 Σ 明细 —— 两者是两条浮点累加路径（引擎按
    //      「每组一次 `effTotal += 组内合计`」，这里按时刻排序逐条加），末位可能差 1ulp，
    //      用 `effTotal` 才能保证曲线终点与 KPI 总额**逐位相同**；
    //    ③ 结算时刻若落在最后一个曲线点**之后**（超出直伤时间范围）→ 余量并入末点，
    //      同样保证末点 == 总额；曲线因此单调不降。
    // ============================================================
    function effCumSeries(series, detail, effTotal) {
      const pts = Array.isArray(series) ? series : [];
      const dtl = (Array.isArray(detail) ? detail : [])
        .filter(d => d && isFinite(d.t) && d.dmg)
        .slice().sort((a, b) => a.t - b.t);
      const total = effTotal || 0;
      if (!dtl.length) return pts.map(p => ({ t: p.t, cum: p.cum + total }));
      let acc = 0, i = 0;
      const out = [];
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        if (k === pts.length - 1) { out.push({ t: p.t, cum: p.cum + total }); break; }  // 口径 ②
        // 1e-9 远小于轴的最小刻度 0.01s，只用来吃掉同一时刻的浮点抖动
        while (i < dtl.length && dtl[i].t <= p.t + 1e-9) { acc += dtl[i].dmg; i++; }
        out.push({ t: p.t, cum: p.cum + acc });
      }
      if (!out.length) out.push({ t: dtl[dtl.length - 1].t, cum: total });               // 无直伤点也要有终点
      return out;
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
        // ★ v435（审视 R5）：不能再加常数 `res.effTotal`（等于把整轴效应伤害全记在 t=0），
        //   改成按 `effDetail` 的结算时刻做前缀和 —— 见上方 `effCumSeries()` 的三条口径。
        if (res.cumSeries) res.cumSeries = effCumSeries(res.cumSeries, res.effDetail, res.effTotal);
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
    if (typeof renderTargetPanel === "function") renderTargetPanel();
    BOOTED = true;

    // ============================================================
    //  前端异常可见化（v353）
    // ------------------------------------------------------------
    //  内联 onclick 里抛的错会被浏览器吞掉，只表现为「点了没反应」。
    //  这里把未捕获异常直接显示在右下角，方便用户把错误原文贴回来。
    //  最多显示 3 条，点一下可关闭。
    // ============================================================
    (function () {
      var shown = 0;
      window.addEventListener("error", function (e) {
        if (shown >= 3) return;
        shown++;
        try {
          var box = document.getElementById("__errBox");
          if (!box) {
            box = document.createElement("div");
            box.id = "__errBox";
            box.onclick = function () { box.remove(); };
            box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:99999;max-width:560px;"
              + "background:#2a1414;color:#ffb4b4;border:1px solid #7a2b2b;border-radius:8px;"
              + "padding:10px 12px;font:12px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap;"
              + "box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer";
            document.body.appendChild(box);
          }
          var where = ((e.filename || "").split("/").pop() || "") + ":" + (e.lineno || "?");
          box.textContent += "[JS 异常] " + (e.message || (e.error && e.error.message) || "unknown")
            + "\n  " + where + "\n（点一下关闭）\n\n";
        } catch (_) { }
      }, true);
    })();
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
          { id: "secTarget", t: "目标（敌人）", d: "等级·抗性·免伤" },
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
  