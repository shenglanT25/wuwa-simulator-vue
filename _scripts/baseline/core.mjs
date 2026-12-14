// _scripts/baseline/core.mjs —— 角色基准测试体系·公共内核
// ---------------------------------------------------------------------------
// 职责：只读地把「标准面板 + 单技能 / 输出轴 / 对比 / 注入」跑成数字。
//   · 不改引擎、不改 data\、不改 test-engine.mjs；
//   · 一切数字都来自 鸣潮伤害模拟器.html 的当前实现（boot() 同一套沙箱）；
//   · 生成器（baseline-gen.mjs）与跑测器（baseline-run.mjs）共用本文件 ——
//     同一份口径，避免「生成与校验各算一遍」。
//
// ★ 隔离协议（为什么每次都要 restore）
//   1. `weaponResoBuffs()` 会为**所有已注册角色**生成武器谐振 buff，且其中 team:true 的会给全队加属性
//      （实测 4 条：和光回唱/星序协响/宙算仪轨/沉冥）。所以「装了谁的武器」会污染别的角色的数字。
//   2. `ECHO_CONFIG` 是全局可变对象，runSimulation 不会复原它；`harmCfg()` 还会往里补默认字段。
//   3. 因此：boot → 全量 ensureChar → 打快照 SNAP；每次跑之前 restore(SNAP)，
//      只给「本次参演的角色」装标准面板，其余角色的 weaponName 一律清空 —— 同一张卡在任何跑序下同值。
//   （设计依据：机制交流\33-角色基准测试体系设计.md §4.2 / §6.4 / §6.7）
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { boot } from "../回归探针.mjs";
import { normalizeEventRecords } from "../event-coverage.mjs";

export const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const BASE_DIR = path.join(WS, "_scripts", "baseline");
export const CARDS_DIR = path.join(BASE_DIR, "cards");
export const ROT_DIR = path.join(BASE_DIR, "rotations");
export const REPORT_DIR = path.join(BASE_DIR, "report");
export const OFFICIAL_JSON = path.join(WS, ".jxai", "tmp", "echo_final2.json");
export const CHAIN_LEVELS = [0, 1, 2, 3, 4, 5, 6];
export const CHAIN_ASSERT = [0, 1, 3, 6];        // 用户口径：单技能卡至少覆盖 0/1/3/6 链
export const DAMAGE_TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸"];

const L = (x) => JSON.stringify(x);

// ============================================================
// 1. 引擎
// ============================================================
export async function openEngine() {
  const { run, errs } = await boot();
  if (errs && errs.length) throw new Error("banner 引擎加载失败：\n" + errs.join("\n"));
  // 60 角色全量注册（§6.4：注册安全，填装备不安全）
  run(`(function(){ CRIT_MODE = "expect"; CHAR_DB.forEach(function(c){ try { ensureChar(c.k); } catch(e) {} }); })()`);
  const keys = JSON.parse(run(`JSON.stringify(Object.keys(ECHO_CONFIG))`));
  // 快照：全部 ECHO_CONFIG（深度序列化）→ 放进 VM 里一份，供 restore 使用
  const snapJson = run(`JSON.stringify(ECHO_CONFIG)`);
  run(`window.__BL_SNAP = JSON.parse(${L(snapJson)});`);
  const api = run(`({
    CHARS: CHARS, SKILLS: SKILLS, BUFFS: BUFFS, CHAR_DB: CHAR_DB, ECHOES: DATA_ECHOES,
    echoBonus: echoBonus, whiteAtkOf: whiteAtkOf, wpOf: wpOf, chrCN: chrCN, canonKey: canonKey,
    runSimulation: runSimulation, applyPlan: applyPlan, recalc: recalc, PLANS: PLANS,
    weaponResoBuffs: weaponResoBuffs, Engine: Engine, echoCfg: echoCfg
  })`);

  /** 复原到「全量注册后的初始态」 */
  function restore() {
    run(`(function(){
      var s = window.__BL_SNAP;
      Object.keys(ECHO_CONFIG).forEach(function(k){ if (!(k in s)) delete ECHO_CONFIG[k]; });
      Object.keys(s).forEach(function(k){ ECHO_CONFIG[k] = JSON.parse(JSON.stringify(s[k])); });
      // ★ v430：轴级输入（目标档位 / 目标阶级 / 谐振层数）也复位到默认 —— 与 ECHO_CONFIG 同理，
      //   任何用例改过它而没还原，后面的卡就会串味（默认 = 旧口径，复位不动数字）。
      if (window.AxisIn && window.AxisIn.reset) window.AxisIn.reset();
    })()`);
  }

  /**
   * 装面板：先 restore，再清空所有角色的武器（隔离），最后把 specs 里的面板写进配置。
   * specs: [{key, set, weaponName, slots, fixedAtk, echo4c, subTier, chain}]
   */
  function installPanels(specs, opts = {}) {
    restore();
    const keys = specs.map((s) => s.key);
    // ★ v478（112 号 J-35 同批暴露的隔离缺口）：**本卡不参演的角色，共鸣链也要归零**。
    //   为什么必须补：restore() 复原 ECHO_CONFIG 快照，但 Proxy 的 set 陷阱有「autoConfig 空壳
    //   不许覆盖真面板」守卫（html:2426，D190 同源）⇒ 上一张卡 setChain(某角色, N) 的 N 可能
    //   复原不回来、残留到下一张卡。以前看不见：从来没有「A 的条目按 B 的链门判」的条目 ⇒ 残留无
    //   可观测后果。v478 起 lx_c4_elem（露西 C4，通配 + chainOf:"露西"）就是这种跨角色链门：
    //   生成 露西@c4.* 卡之后 ECHO_CONFIG["露西"].chain 残留 4 ⇒ 后续**丽贝卡**的轴里那个 buff
    //   白开窗 ⇒ 全量 gen 出 183055、单角色 gen 与 baseline-run 出 172583（v478 实测）。
    //   现在一律归零：本卡的链只由 spec.chain 或 setChain() 显式给，别的角色一定是 0。
    //   （这段注释不能写进下面的模板字符串 —— 里面的反引号会截断 JS 字符串。）
    run(`(function(keys){
      Object.keys(ECHO_CONFIG).forEach(function(k){
        var cn = canonKey(k);
        if (keys.indexOf(k) < 0 && keys.indexOf(cn) < 0) {
          ECHO_CONFIG[k].weaponName = "";
          ECHO_CONFIG[k].chain = 0;
        }
      });
    })(${L(keys)})`);
    for (const s of specs) {
      // ★ v463（M3c）：`spec.er` = 面板**手填共鸣效率**（单位 %，老口径，`panelEROf()` 的正式输入之一）。
      //   为什么需要：ER 型门槛（无惧浪涛之勇「共鸣效率达到250%后…」）必须能造出「过门槛 / 不过门槛」两态，
      //   而声骸主词条表里**没有共鸣效率档**（`data\枚举-声骸.js` → 术语约定 §9.5 已登记待办）⇒
      //   光靠配装卡凑不到 250%。这条通路本来就存在（`ECHO_CONFIG[chr].er`，界面「手动值」同一个字段），
      //   这里只是让卡能把值写进去。不写 = 不设该键 = 旧口径一位不变。
      run(`(function(spec){
        var k = spec.key;
        ECHO_CONFIG[k] = {
          set: spec.set, slots: spec.slots, weaponName: spec.weaponName,
          fixedAtk: spec.fixedAtk !== false, weapon: spec.weapon || 1,
          echo4c: spec.echo4c !== false, chain: spec.chain || 0, subTier: spec.subTier || 7
        };
        if (spec.mode) ECHO_CONFIG[k].mode = spec.mode;
        if (spec.er != null) ECHO_CONFIG[k].er = Number(spec.er);
        // ★ v485（112 号 J-34）：spec.hb = 该角色的【谐度破坏增幅】点数手填（ECHO_CONFIG[k].harmBoost）。
        //   为什么需要：hbAdd 类条目按**受益者**换算，而「施放者高 / 受益者低」这种成对卡必须能把两个人的
        //   值拉开 —— 不写 = 不设该键 = 引擎缺省 10（旧口径一位不变）。
        //   （这段注释不能写进下面的模板字符串 —— 反引号会截断 JS 字符串。）
        if (spec.hb != null) ECHO_CONFIG[k].harmBoost = Number(spec.hb);
      })(${L(s)})`);
    }
    if (opts.bare) return;
  }

  /** 空面板（维度④ 注入用：把声骸/套装/武器全部清掉，只留乘法恒等式） */
  function installBare(keys) {
    restore();
    run(`(function(keys){
      Object.keys(ECHO_CONFIG).forEach(function(k){ ECHO_CONFIG[k].weaponName = ""; });
      keys.forEach(function(k){ ECHO_CONFIG[k] = { set: "none", slots: [], weaponName: "", fixedAtk: false, weapon: 1, echo4c: false, chain: 0 }; });
    })(${L(keys)})`);
  }

  function setChain(key, chain) { run(`ECHO_CONFIG[${L(key)}].chain = ${chain};`); }

  /**
   * 配装通路（v451 E1）：把 key 的 ECHO_CONFIG 设成**引擎自己的配装通路**在 boot 后的结果 ——
   *   `data\方案-配装.js` 的手写行（`DATA_ECHO_CONFIG`）→ 否则 `buildDefaultEchoConfig()`
   *   （`SET_BY_ELEM` 按属性选套装 + 默认 5 槽 + **不预设专武** + `autoConfig:true` 空壳）。
   * 为什么要有这条路：v447 查明现网 862 张卡的面板**全走官方推荐 spec**（`panel.spec` 由
   *   `installPanels` 强制写进 ECHO_CONFIG），所以「配装源表手写行 / SET_BY_ELEM 自动配置」这两条
   *   真实通路的账本变化，卡一张都看不见。带 `specFrom:"echoConfig"` 的卡改走本函数 → 现读通路结果。
   * ★ 为什么从 `window.__BL_SNAP` 取而不是现读 `ECHO_CONFIG`：
   *   ① snapshot 是 boot + `ensureChar` 全量注册之后的真值（配装通路就跑在那一刻）；
   *   ② `ECHO_CONFIG` 是 `DATA_ECHO_CONFIG` 的 Proxy（写会穿透到源表）+ `installPanels` 会把整套
   *      spec 写进去 → 现读到的可能是上一张卡留下的面板；
   *   ③ Proxy 的 set 陷阱有「`autoConfig` 空壳不许覆盖真面板」的守卫（引擎 html:2426），
   *      `restore()` 也因此复原不了这类角色（v450 登记的 D190 同源）→ 必须 `delete` 再写，
   *      并且要剥掉 `autoConfig` 标记，否则写入会被**静默吞掉**。
   */
  function useEchoConfig(key) {
    const cfg = JSON.parse(run(`(function(key){
      var s = window.__BL_SNAP[canonKey(key)] || window.__BL_SNAP[key];
      if (!s) return "null";
      var c = JSON.parse(JSON.stringify(s));
      delete c.autoConfig;
      Object.keys(ECHO_CONFIG).forEach(function(k){
        if (canonKey(k) !== canonKey(key) && k !== key) ECHO_CONFIG[k].weaponName = "";
      });
      delete ECHO_CONFIG[key];
      ECHO_CONFIG[key] = c;
      return JSON.stringify(c);
    })(${L(key)})`));
    if (!cfg) throw new Error("useEchoConfig：__BL_SNAP 里没有 " + key + "（角色没注册？）");
    return cfg;
  }

  /** 面板数字（echoBonus 原始值，不含 CHARS 基础 5%/150%） */
  function panelNumbers(key, elem, types = DAMAGE_TYPES) {
    return JSON.parse(run(`(function(key, elem, types){
      var eb = echoBonus(key, elem, types[0]);
      return JSON.stringify({
        whiteAtk: whiteAtkOf(key),
        atkPct: eb.atkPct, fixAtk: eb.fixAtk, lifePct: eb.lifePct, flatLife: eb.flatLife,
        defPct: eb.defPct, erPct: eb.erPct, elem: eb.elem, skill: eb.skill, crit: eb.crit, cdm: eb.cdm,
        skillByType: (function(){ var o={}; types.forEach(function(t){ o[t]=echoBonus(key, elem, t).skill; }); return o; })()
      });
    })(${L(key)}, ${L(elem)}, ${L(types)})`));
  }

  /** 单技能：返回该 skill 自己的命中行
   *  ★ v392：`extra` = 轴行附加字段（目前只用于「条件列」：{cond:{彤华:60}} / {flag:true}）——
   *    带条件门的技能卡必须把条件填上，否则卡上的门是关着的（吟霖 C5 就是这种情况）。 */
  function runSkill(key, sid, chain, extra) {
    setChain(key, chain);
    const hits = JSON.parse(run(`(function(key, sid, extra){
      var row = {t:1, chr:key, skill:sid, mult:null, times:1, res:0, note:""};
      if (extra && typeof extra === "object") { for (var k in extra) row[k] = extra[k]; }
      var r = runSimulation([row]);
      return JSON.stringify(r.hits.map(function(h){
        return {sid:h.sid, idx:h.idx, dmg:h.dmg, mult:h.mult, type:h.type, auto:!!h.auto, buffIds:h.buffIds};
      }));
    })(${L(key)}, ${L(sid)}, ${L(extra || null)})`));
    return summarize(hits.filter((h) => h.sid === sid));
  }

  /** 任意轴：返回全部命中（含 cum）与按角色聚合。
   *  opts.monsters 非空时装填有限血多怪队列；每次调用都复位队列，避免卡间串味。 */
  function runAxis(rows, opts = {}) {
    const result = JSON.parse(run(`(function(rows, opts){
      Mon.clearQueue(); Mon.setMode(0); Mon.resetRun();
      if (opts && Array.isArray(opts.monsters) && opts.monsters.length) {
        Mon.setQueue(opts.monsters); Mon.setMode(opts.monMode || 0); Mon.resetRun();
      }
      var axisInApplied = !!(opts && opts.axisIn);
      if (axisInApplied && window.AxisIn && window.AxisIn.reset) {
        AxisIn.reset();
        Object.keys(opts.axisIn).forEach(function(k){ AxisIn.set(k, opts.axisIn[k]); });
      }
      window.__EV_LOG = [];
      // ★ dmg-r5-reader-cards（2026-12-12）：opts.hgV = 轴前预置【偏谐值】槽（引擎
      //   runSimulation(rows, {hgV}) 原生支持，见引擎「{ hgV, targetState } 可预置偏谐值/目标状态」）。
      //   卡模式过去没暴露它 ⇒「谐度破坏 真的处决」在短轴上结构性不可观测（槽要从 0 攒 ~72 段）。
      //   ★ 本段在模板字符串里 —— 注释里不许出现反引号（会把外层模板截断，本次就踩了一次）。
      var r = runSimulation(rows, (opts && opts.hgV != null) ? { hgV: opts.hgV } : undefined);
      var out = {
        hits: r.hits.map(function(h){ return {t:h.t, chr:h.chr, sid:h.sid, idx:h.idx, dmg:h.dmg, mult:h.mult, type:h.type, auto:!!h.auto, buffIds:h.buffIds}; }),
        cum: r.cum, effTotal: r.effTotal,
        events: (window.__EV_LOG || []).slice()
      };
      if (opts && Array.isArray(opts.monsters) && opts.monsters.length) {
        var m = r.mon || {};
        out.mon = {
          idx: m.idx,
          kills: (m.kills || []).map(function(k){ return [k.t, k.src, k.name]; }),
          switches: (m.switches || []).map(function(s){ return [s.from, s.to, s.t]; }),
          clears: (m.clears || []).map(function(c){ return [c.t, c.stacks]; }),
          queue: (m.queue || []).map(function(q){ return [q.hpMax, q.dead]; })
        };
      }
      if (axisInApplied && window.AxisIn && window.AxisIn.reset) AxisIn.reset();
      Mon.clearQueue(); Mon.setMode(0); Mon.resetRun();
      return JSON.stringify(out);
    })(${L(rows)}, ${L(opts || {})})`));
    result.events = normalizeEventRecords(rows, result.events);
    return result;
  }

  /** 预设方案 KPI（与 test-engine C5 同口径：applyPlan + recalc + Math.round(cum)） */
  function planKpi(planId) {
    restore();
    return JSON.parse(run(`(function(id){
      applyPlan(id); recalc();
      return JSON.stringify({ id: id, kpi: Math.round(LAST_RES.cum), raw: LAST_RES.cum,
        hits: LAST_RES.hits.length });
    })(${L(planId)})`));
  }

  /** 纯乘区注入（维度④）：whiteAtk 固定 1000、activeBuffs 只有注入条目
   *  ★ v414 迁移批 3f：**声明侧的「面板换算」类机制**（规则里出现 `panel.`，如景燃的每 1000 生命上限
   *    换算成攻击/热熔）只在「带 mech token 的命中」里生效 → 直接调 `Engine.Damage.hit` 读不到它，
   *    基座会因为「机制不算」而与公式推导对不上（`unit/景燃/r1/elem+0.1` 一度报漂移）。
   *    做法（数据驱动、不认角色名）：这类角色的注入卡改走**一次真实模拟** ——
   *    把注入条目临时 push 进静态 BUFFS（`chr:"*"` + `dur:999` = 常驻），跑完立刻移除。
   *    其余角色仍走原来的直调路径（行为一字不改）。 */
  function hitDirect(key, sid, buffs) {
    return JSON.parse(run(`(function(key, sid, buffs){
      var _panelCh = false;
      try {
        var S = window.DATA_STATES || {};
        var def = S[chrCN(key)] || S[key];
        if (def) _panelCh = JSON.stringify(def).indexOf("panel.") >= 0;
      } catch (e) { }
      if (_panelCh) {
        var inj = (buffs || []).map(function (b) {
          return Object.assign({}, b, { chr: "*", dur: 999, skill: "任意", team: false, who: b.who || "注入" });
        });
        for (var i = 0; i < inj.length; i++) DATA_BUFFS.push(inj[i]);
        var rs;
        try { rs = runSimulation([{ t: 1, chr: key, skill: sid, mult: null, times: 1, res: 0, note: "" }], null); }
        finally {
          for (var j = 0; j < inj.length; j++) {
            var k = DATA_BUFFS.lastIndexOf(inj[j]);
            if (k >= 0) DATA_BUFFS.splice(k, 1);
          }
        }
        var h = (rs.hits || []).filter(function (x) { return String(x.sid) === String(sid); })[0] || {};
        var d = h.detail || {};
        return JSON.stringify({ dmg: h.dmg, mult: h.mult, critExp: d.critExp, critRate: d.critRate, defF: d.defF,
          dmgMult: d.dmgMult, deepMult: d.deepMult, finalMult: d.finalMult,
          applied: d.appliedBuffIds, types: d.types });
      }
      var r = Engine.Damage.hit(key, sid, buffs, 1000, null, 1, 0);
      // ★ v602（lane-maint）：补 critRate 读数（引擎里 critRate = min(1, 基础 + 暴击累加)）——
      //   维度④ 的注入卡现在按**实测**反解双爆/穿防基座（见 baseline-gen 的 unitBasis），
      //   而 critExp 一个数解不出 cr 与 cd 两个未知量。只加读数，不改命中算法。
      return JSON.stringify({ dmg: r.dmgVal, mult: r.mult, critExp: r.critExp, critRate: r.critRate, defF: r.defF,
        dmgMult: r.dmgMult, deepMult: r.deepMult, finalMult: r.finalMult,
        applied: r.appliedBuffIds, types: r.types });
    })(${L(key)}, ${L(sid)}, ${L(buffs)})`));
  }

  return { run, api, keys, snapJson, restore, installPanels, installBare, setChain, useEchoConfig, panelNumbers, runSkill, runAxis, planKpi, hitDirect };
}

export function summarize(hits) {
  const dmg = hits.reduce((a, h) => a + h.dmg, 0);
  return {
    hits: hits.length,
    dmg: +dmg.toFixed(3),
    parts: hits.map((h) => ({ idx: h.idx, mult: +(+h.mult).toFixed(3), dmg: +h.dmg.toFixed(3), auto: h.auto ? 1 : 0 })),
    buffIds: [...new Set(hits.flatMap((h) => h.buffIds || []))].sort()
  };
}

// ============================================================
// 2. 官方推荐（套装 / 主词条 / 专武）
// ============================================================
export function loadOfficial() {
  const fin = JSON.parse(fs.readFileSync(OFFICIAL_JSON, "utf8"));
  const cacheDir = path.join(WS, "_scripts", "_appfeng-cache");
  const list = JSON.parse(fs.readFileSync(path.join(cacheDir, "_list.json"), "utf8"));
  const appfeng = {};
  for (const it of list) {
    const f = path.join(cacheDir, it.id + ".json");
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    if (!j || !j.name) continue;
    appfeng[j.name] = {
      id: it.id,
      weapon: ((j.official || {}).weapon || []).map((w) => w.name),
      echo: ((j.official || {}).echo || []).map((e) => e.name)
    };
  }
  const wiki = {};
  for (const k of Object.keys(fin)) {
    const r = fin[k];
    if (!r || !r.name) continue;
    if (!r.main_tab || !r.main_tab.main) continue;
    wiki[r.name] = {
      set: r.main_tab.set,
      setAlt: (r.tabs || []).filter((t) => t !== "主流声骸" && t !== r.main_tab.set),
      costAlloc: r.main_tab.cost_alloc,
      main: r.main_tab.main,
      sub: r.main_tab.sub,
      page: r.strategy ? r.strategy.id : null,
      update: r.strategy ? r.strategy.update : null
    };
  }
  return { wiki, appfeng };
}

// 「COST4：暴击 \ 暴击伤害」→ 候选项数组（分隔符 \ / ／ 混排，取首个为首选）
export function splitOpts(s) {
  return String(s).split(/\\|\/|／/).map((x) => x.trim()).filter(Boolean);
}

/**
 * 官方主词条 → 5 槽 mains
 *   口径（写进面板卡 source.mains）：
 *     · COST4 = 该行**首选项**（官方把主推写在前面；项目 11 条手写配置里 4C 用暴击率的有 7 人，同口径）
 *     · COST3 = 首选项；「双X伤害加成」→ 两槽都是 X 增伤；「双攻击」→ 两槽都是攻击%；
 *               单写「X伤害加成」→ 两槽都是 X 增伤
 *     · COST1 = 「攻击」→ 攻击%×2；「生命」→ 生命%×2
 *   每条都保留 raw（原始四行）与 alt（备选组合），人工核验时对照。
 */
export function mainsFromOfficial(wikiRow, elem) {
  const raw = wikiRow.main;
  const pick = (prefix) => {
    const line = raw.find((l) => l.replace(/\s/g, "").startsWith(prefix));
    if (!line) return null;
    return { text: line, first: splitOpts(line.split(/[：:]/)[1] || "")[0] || null };
  };
  const c4 = pick("COST4");
  const c3 = pick("COST3");
  const c1 = pick("COST1");
  const norm4 = (t) => (t === "暴击" ? "暴击率" : t === "暴击伤害" || t === "暴伤" ? "暴击伤害" : t);
  const norm3 = (t) => {
    if (!t) return null;
    const m = t.replace(/^双/, "");
    if (m === "攻击") return "攻击%";
    if (m === "共鸣效率") return "共鸣效率";
    if (/伤害加成$/.test(m)) return m.replace(/伤害加成$/, "增伤");
    if (/增伤$/.test(m)) return m;
    if (m === "生命") return "生命%";
    return m;
  };
  const norm1 = (t) => (t === "攻击" ? "攻击%" : t === "生命" ? "生命%" : t);
  const c4opts = splitOpts((c4 && c4.text.split(/[：:]/)[1]) || "").map(norm4);
  const m3 = norm3(c3 && c3.first) || (elem + "增伤");
  const m1 = norm1(c1 && c1.first) || "攻击%";
  const mk = (m4) => [`1★${m1}`, `1★${m1}`, `3★${m3}`, `3★${m3}`, `4★${m4 || "暴击率"}`];
  return {
    mains: mk(c4opts[0]),
    mainsAlt: c4opts.length > 1 ? mk(c4opts[1]) : null,   // 4C 次选项（溢出时用）
    c4opts,
    raw: { costAlloc: wikiRow.costAlloc || "", cost4: raw.find((l) => /COST4/.test(l)) || "", cost3: raw.find((l) => /COST3/.test(l)) || "", cost1: raw.find((l) => /COST1/.test(l)) || "", subs: (wikiRow.sub || []).join(" ") }
  };
}

/** 面板 spec（槽位 5 个：1★ / 1★ / 3★ / 3★ / 4★；副词条 = 赞妮那套 25 条按星位对贴） */
export function buildPanelSpec(engine, cn, official, elem) {
  // ① 副词条模板：赞妮那套（必须在任何面板安装之前取，否则会被自己覆盖）
  //   ★ v451：改从 **boot 快照** `window.__BL_SNAP` 取，而不是现读 `ECHO_CONFIG["zan"]`。
  //     为什么：`ECHO_CONFIG` 是 `DATA_ECHO_CONFIG` 的 Proxy，`installPanels()` 会把整套 spec 写进去，
  //     而 spec 的 5 槽是**按星级排**（1★,1★,3★,3★,4★）、赞妮手写行是按**用户录入顺序**排 —— 两者顺序不同！
  //     于是「跑序」决定了这里读到的是哪一份：全量重生成时赞妮已经在前面装过面板 → 读到的是**排过序**的那份
  //     → 本角色（嘉贝莉娜）的副词条模板被**置换**（实测 v451 全量重生成暴露：`panel/嘉贝莉娜` 48 条 + `rotation/嘉贝莉娜` 12 条
  //     路径发生 subs 置换引发的数值漂移）。改成读 boot 快照 = **与跑序无关**（全量/`--chars` 单点跑出同一份卡）。
  const subs = JSON.parse(engine.run(`JSON.stringify((function(){
    var s = window.__BL_SNAP && (window.__BL_SNAP["zan"] || window.__BL_SNAP[canonKey("zan")]);
    return (s || ECHO_CONFIG["zan"]).slots.map(function(x){ return x.subs; });
  })())`));
  const ids = JSON.parse(engine.run(`JSON.stringify((function(){ var o={}; DATA_ECHOES.forEach(function(s){ o[s.name]=s.id; }); return o; })())`));
  const w = official.wiki[cn] || null;
  const af = official.appfeng[cn] || {};
  const setAppfeng = (af.echo || [])[0] || null;
  const setWiki = w ? w.set : null;
  const setName = setWiki || setAppfeng;
  const setId = ids[setName] || null;
  const weapon = (af.weapon || [])[0] || null;
  const mainsInfo = w ? mainsFromOfficial(w, elem) : null;
  const setAlt = (af.echo || []).slice(1).concat(w ? (w.setAlt || []) : []);
  const mkSpec = (mains) => ({
    key: cn,
    set: setId,
    setName,
    setAlt,
    weaponName: weapon || "",
    mains,
    subTier: 7,
    fixedAtk: true,
    echo4c: true,
    slots: [
      { star: 1, main: mains[0].slice(2), subs: clone(subs[0]) },
      { star: 1, main: mains[1].slice(2), subs: clone(subs[3]) },
      { star: 3, main: mains[2].slice(2), subs: clone(subs[1]) },
      { star: 3, main: mains[3].slice(2), subs: clone(subs[2]) },
      { star: 4, main: mains[4].slice(2), subs: clone(subs[4]) }
    ]
  });
  const mains = mainsInfo ? mainsInfo.mains : ["1★攻击%", "1★攻击%", `3★${elem}增伤`, `3★${elem}增伤`, "4★暴击率"];
  const mainsAlt = mainsInfo ? mainsInfo.mainsAlt : null;
  const source = {
    set: setWiki ? "official-wiki" : (setAppfeng ? "official-appfeng" : "template"),
    setConflict: (setWiki && setAppfeng && setWiki !== setAppfeng) ? `官方WIKI=${setWiki} ／ appfeng缓存=${setAppfeng}（取 WIKI）` : null,
    setAltNote: setAlt.length ? `引擎未建模混搭（2+2）：官方备选 ${setAlt.join(" / ")}` : null,
    weapon: weapon ? "official-appfeng(official.weapon[0])" : "missing",
    mains: w ? "official-wiki(取每行首选项)" : "template:T-STD",
    subs: "zan-copy（赞妮 slots[*].subs，25 条含档位）"
  };
  return {
    spec: mkSpec(mains),
    alt: mainsAlt ? { spec: mkSpec(mainsAlt), mainsAlt } : null,
    source,
    mainsChoice: null,
    mainRaw: mainsInfo ? mainsInfo.raw : null,
    c4opts: mainsInfo ? mainsInfo.c4opts : null,
    wikiPage: w ? { id: w.page, update: w.update, set: w.set } : null
  };
}

/**
 * 面板定稿：首选项装上面板；若 4C=暴击率让暴击率溢出（>100%），改取该行次选项。
 * 规则写进面板卡的 panel.mainsChoice，人工核验时一眼能看到「为什么没用首选项」。
 */
export function resolvePanel(engine, cn, official, elem) {
  const pv = buildPanelSpec(engine, cn, official, elem);
  engine.installPanels([pv.spec]);
  const pn = engine.panelNumbers(cn, elem);
  const critTotal = +(pn.crit + 0.05).toFixed(4);
  if (critTotal > 1.0001 && pv.alt) {
    engine.installPanels([pv.alt.spec]);
    const pn2 = engine.panelNumbers(cn, elem);
    return {
      ...pv, spec: pv.alt.spec, panel: pn2,
      mainsChoice: {
        taken: "4C 次选项",
        why: `首选项 4C=${pv.c4opts[0]} 时暴击率合计 ${(critTotal * 100).toFixed(1)}%（主词条+抄赞妮副词条+专武副词条）已溢出 100%，` +
          `按「溢出则取该行次选项」规则改取 4C=${pv.c4opts[1]}（暴击率合计 ${((pn2.crit + 0.05) * 100).toFixed(1)}%）`,
        primaryWouldBe: pv.spec.mains.join(",")
      }
    };
  }
  return { ...pv, panel: pn, mainsChoice: null };
}

export const clone = (x) => JSON.parse(JSON.stringify(x));

// ============================================================
// 3. 杂项
// ============================================================
export function sha256File(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

export function sha256Text(s) {
  return crypto.createHash("sha256").update(s).digest("hex");
}

// 取当前 commit（不 spawn git：命令沙箱里 node 起 cmd.exe 会被拒，直接读 .git 即可）
export function gitHead() {
  try {
    const gitDir = path.join(WS, ".git");
    const head = fs.readFileSync(path.join(gitDir, "HEAD"), "utf8").trim();
    if (!head.startsWith("ref:")) return head.slice(0, 7);
    const ref = head.slice(4).trim();
    const loose = path.join(gitDir, ref);
    if (fs.existsSync(loose)) return fs.readFileSync(loose, "utf8").trim().slice(0, 7);
    const packed = path.join(gitDir, "packed-refs");
    if (fs.existsSync(packed)) {
      for (const line of fs.readFileSync(packed, "utf8").split(/\r?\n/)) {
        const m = line.match(/^([0-9a-f]{40})\s+(.+)$/);
        if (m && m[2].trim() === ref) return m[1].slice(0, 7);
      }
    }
    return "unknown";
  } catch (e) { return "unknown"; }
}

export function readJson(p, dflt = null) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return dflt; }
}

export function writeJson(p, obj) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 1) + "\n", "utf8");
}

export function ensureDirs() {
  for (const d of [BASE_DIR, CARDS_DIR, ROT_DIR, REPORT_DIR]) fs.mkdirSync(d, { recursive: true });
}

/** 数值比较：小数 3 位全等（单技能/命中行） */
export const eq3 = (a, b) => (+a).toFixed(3) === (+b).toFixed(3);
/** 整数全等（整轴累计，与 C5 同口径） */
export const eqInt = (a, b) => Math.round(a) === Math.round(b);
/** 比值比较 */
export const eqRatio = (a, b, tol = 1e-9) => Math.abs(a - b) <= Math.abs(b) * tol;
