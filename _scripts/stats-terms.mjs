// _scripts/stats-terms.mjs —— 术语约定.md 的「当前实际使用情况」统计器（只读，不改任何数据）
//
// 用途：为 机制交流/术语约定.md 的每个变量条目提供「全库有多少条在用 / 哪些角色」的数字，
//       让文档里的数字可以随时复现、复核（文档 §0.6 引用本脚本 + 口径编号）。
//
// 用法：
//   node _scripts/stats-terms.mjs              # 全量（人读）
//   node _scripts/stats-terms.mjs --json       # 机读（JSON）
//   node _scripts/stats-terms.mjs --only A1    # 只跑某几组口径，逗号分隔
//
// 口径编号（文档里直接引用这些编号）：
//   A1  BUFFS 字段覆盖        A2  BUFFS 取值分布      A3  BUFFS 触发类字段
//   A4  SKILLS 字段覆盖       A5  SKILLS 取值分布     A6  武器谐振
//   A7  声骸（套装 / 首位 / 主副词条）                 A8  角色面板 / 突破 / 内建标记
//   A9  角色专属状态对象（引擎内联，靠正则数）
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, "..") + path.sep;
const ARG = process.argv.slice(2);
const AS_JSON = ARG.includes("--json");
const onlyArg = (() => { const i = ARG.indexOf("--only"); return i >= 0 ? String(ARG[i + 1] || "").split(",").filter(Boolean) : null; })();
const want = (id) => !onlyArg || onlyArg.includes(id);

// ---------------------------------------------------------------- 载入
const DATA_FILES = ["角色-面板.js", "角色-技能.js", "增益-BUFFS.js", "武器-数据.js", "声骸-套装.js",
  "声骸-首位.js", "枚举-声骸.js", "枚举-效应.js", "效应-倍率.js", "机制-状态.js", "机制-修正.js",
  "方案-预设.js", "方案-配装.js", "声骸-推荐.js", "怪物-数据.js", "_manifest.js"];
const ctx = { window: {}, console };
vm.createContext(ctx);
const loaded = [];
for (const f of DATA_FILES) {
  try { vm.runInContext(await fs.readFile(WS + "data\\" + f, "utf8"), ctx, { filename: f }); loaded.push(f); } catch (e) { /* 有的文件缺失就算了 */ }
}
const W = ctx.window;
const SKILLS_DB = W.DATA_SKILLS_DB || {};
const BUFFS = W.DATA_BUFFS || [];
const CHAR_DB = W.DATA_CHAR_DB || [];
const CHARS = W.DATA_CHARS || {};
const ECHOES = W.DATA_ECHOES || [];
const WEAPON_DB = W.DATA_WEAPON_DB || {};
const WEAPON_DB2 = W.DATA_WEAPON_DB2 || {};
const E4C = W.DATA_ECHO_4C || {};
const E4C_DB = W.DATA_ECHO_4C_DB || W.DATA_4C_DB || {};
const E3C_DB = W.DATA_3C_DB || {};
const ECHO_MAIN = W.DATA_ECHO_MAIN || {};
const ECHO_SUB = W.DATA_ECHO_SUB || [];
const SUB_TIERS = W.DATA_SUB_TIERS || [];
const EFFECTS = W.DATA_EFFECTS || [];
const STATES = W.DATA_STATES || {};
const MODS = W.DATA_MODS || [];

const out = [];
const P = (s) => out.push(s);
const cnt = (arr, f) => { const m = new Map(); for (const x of arr) { const k = f(x); if (k === undefined) continue; const ks = Array.isArray(k) ? k : [k]; for (const kk of ks) m.set(kk, (m.get(kk) || 0) + 1); } return m; };
const sorted = (m) => [...m.entries()].sort((a, b) => (typeof b[1] === "number" ? b[1] - a[1] : 0));
const show = (m, limit = 60) => sorted(m).slice(0, limit).map(([k, v]) => `${k}×${v}`).join(" ｜ ");
const pct = (n, d) => d ? ((n / d) * 100).toFixed(1) + "%" : "—";

const J = {};   // 机读汇总

// ---------------------------------------------------------------- A1/A2/A3 BUFFS
if (want("A1")) {
  const FIELDS = ["id", "name", "chr", "who", "zone", "value", "dur", "chain", "fromSet", "skill", "skills",
    "triggerTypes", "onlySkills", "onlyTypes", "onlyCastTypes", "forChr", "forNext", "once", "scope", "team",
    "owner", "type", "skillTypes", "elemType", "effect", "onEffect", "onStack", "requires", "needFlag", "desc",
    "disc", "start", "stack"];
  P(`\n===== A1 BUFFS 字段覆盖（生效条目 ${BUFFS.length} 条）=====`);
  for (const f of FIELDS) {
    const n = BUFFS.filter((b) => b[f] !== undefined && b[f] !== null && b[f] !== "" && !(Array.isArray(b[f]) && !b[f].length)).length;
    P(`${f.padEnd(14)} ${String(n).padStart(4)} 条  ${pct(n, BUFFS.length)}`);
  }
  J.buffs_total = BUFFS.length;
  J.buffs_fields = Object.fromEntries(FIELDS.map((f) => [f, BUFFS.filter((b) => b[f] !== undefined && b[f] !== null && b[f] !== "" && !(Array.isArray(b[f]) && !b[f].length)).length]));
}
if (want("A2")) {
  P(`\n===== A2 BUFFS 取值分布 =====`);
  P(`zone：${show(cnt(BUFFS, (b) => b.zone))}`);
  P(`type：${show(cnt(BUFFS, (b) => b.type))}`);
  P(`elemType：${show(cnt(BUFFS, (b) => b.elemType))}`);
  P(`skillTypes：${show(cnt(BUFFS, (b) => b.skillTypes))}`);
  P(`effect：${show(cnt(BUFFS, (b) => b.effect))}`);
  P(`chain：${show(cnt(BUFFS, (b) => b.chain))}`);
  P(`fromSet：${show(cnt(BUFFS, (b) => b.fromSet))}`);
  P(`scope：${show(cnt(BUFFS, (b) => b.scope))}`);
  P(`team：${BUFFS.filter((b) => b.team).length} 条`);
  P(`chr="*"：${BUFFS.filter((b) => b.chr === "*").length} 条`);
  const durBuckets = { "dur>=999": 0, "100<=dur<999": 0, "30<=dur<100": 0, "10<=dur<30": 0, "0<dur<10": 0, "dur<=0/缺": 0 };
  for (const b of BUFFS) {
    const d = Number(b.dur);
    if (!(d > 0)) durBuckets["dur<=0/缺"]++;
    else if (d >= 999) durBuckets["dur>=999"]++;
    else if (d >= 100) durBuckets["100<=dur<999"]++;
    else if (d >= 30) durBuckets["30<=dur<100"]++;
    else if (d >= 10) durBuckets["10<=dur<30"]++;
    else durBuckets["0<dur<10"]++;
  }
  P(`dur 分档：${Object.entries(durBuckets).map(([k, v]) => `${k}×${v}`).join(" ｜ ")}`);
  P(`needFlag：${BUFFS.filter((b) => b.needFlag).length} 条`);
  P(`requires：${show(cnt(BUFFS, (b) => b.requires))}`);
  P(`utility 的 state：${show(cnt(BUFFS.filter((b) => b.zone === "utility"), (b) => b.state))}`);
  P(`utility 条目所属角色：${show(cnt(BUFFS.filter((b) => b.zone === "utility"), (b) => b.chr), 25)}`);
  J.buffs_zone = Object.fromEntries(cnt(BUFFS, (b) => b.zone));
  J.buffs_dur999 = BUFFS.filter((b) => Number(b.dur) >= 999).length;
  J.buffs_needFlag = BUFFS.filter((b) => b.needFlag).length;
}
if (want("A3")) {
  P(`\n===== A3 BUFFS 触发类字段（谁在触发 / 作用在谁身上）=====`);
  const SENT = new Set(["任意", "", "*", "q"]);
  const TYPEW = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸", "声骸技能", "谐度破坏", "协奏", "治疗", "效应"];
  const skillVals = cnt(BUFFS.filter((b) => b.skill), (b) => b.skill);
  P(`skill 取值 top：${show(skillVals, 40)}`);
  P(`  · skill="任意"：${BUFFS.filter((b) => b.skill === "任意").length} 条`);
  P(`  · skill 是技能 code：${BUFFS.filter((b) => b.skill && !SENT.has(b.skill) && !TYPEW.includes(b.skill)).length} 条`);
  P(`  · skill 是技能类型词：${BUFFS.filter((b) => b.skill && TYPEW.includes(b.skill)).length} 条`);
  P(`skills 条数：${BUFFS.filter((b) => Array.isArray(b.skills) && b.skills.length).length} 条，元素合计 ${BUFFS.reduce((a, b) => a + ((b.skills || []).length), 0)} 个`);
  P(`triggerTypes 条数：${BUFFS.filter((b) => Array.isArray(b.triggerTypes) && b.triggerTypes.length).length} 条 ｜ 取值：${show(cnt(BUFFS, (b) => b.triggerTypes))}`);
  P(`onlySkills 条数：${BUFFS.filter((b) => Array.isArray(b.onlySkills) && b.onlySkills.length).length} 条，元素合计 ${BUFFS.reduce((a, b) => a + ((b.onlySkills || []).length), 0)} 个 ｜ 取值：${show(cnt(BUFFS, (b) => b.onlySkills), 30)}`);
  P(`onlyTypes 条数：${BUFFS.filter((b) => Array.isArray(b.onlyTypes) && b.onlyTypes.length).length} ｜ 取值：${show(cnt(BUFFS, (b) => b.onlyTypes))}`);
  P(`onlyCastTypes 条数：${BUFFS.filter((b) => Array.isArray(b.onlyCastTypes) && b.onlyCastTypes.length).length} ｜ 取值：${show(cnt(BUFFS, (b) => b.onlyCastTypes))}`);
  P(`onEffect 条数：${BUFFS.filter((b) => b.onEffect).length} ｜ 取值：${show(cnt(BUFFS, (b) => b.onEffect))}`);
  P(`onStack 条数：${BUFFS.filter((b) => b.onStack).length}`);
  P(`forChr 条数：${BUFFS.filter((b) => b.forChr).length} ｜ forNext：${BUFFS.filter((b) => b.forNext).length} ｜ once：${BUFFS.filter((b) => b.once).length}`);
  // 触发字段两两组合
  const combo = cnt(BUFFS, (b) => {
    const t = [];
    if (b.skill) t.push("skill");
    if (b.skills) t.push("skills");
    if (b.triggerTypes) t.push("triggerTypes");
    if (b.onEffect) t.push("onEffect");
    if (b.fromSet) t.push("fromSet");
    if (b.chain) t.push("chain");
    if (b.needFlag) t.push("needFlag");
    if (b.requires) t.push("requires");
    if (b.dur >= 999) t.push("dur999");
    return t.length ? t.join("+") : "(无触发字段)";
  });
  P(`触发字段组合（top20）：${show(combo, 20)}`);
  // 谁在用 chain
  const chainChrs = cnt(BUFFS.filter((b) => b.chain), (b) => b.chr);
  P(`chain 条目所属角色（top20）：${show(chainChrs, 20)}`);
  // needFlag 的角色分布
  P(`needFlag 所属角色：${show(cnt(BUFFS.filter((b) => b.needFlag), (b) => b.chr), 25)}`);
  J.buffs_skill = BUFFS.filter((b) => b.skill && !SENT.has(b.skill) && !TYPEW.includes(b.skill)).length;
  J.buffs_skills = BUFFS.filter((b) => Array.isArray(b.skills) && b.skills.length).length;
  J.buffs_triggerTypes = BUFFS.filter((b) => Array.isArray(b.triggerTypes) && b.triggerTypes.length).length;
  J.buffs_onlySkills = BUFFS.filter((b) => Array.isArray(b.onlySkills) && b.onlySkills.length).length;
  J.buffs_fromSet = BUFFS.filter((b) => b.fromSet).length;
  J.buffs_chain = BUFFS.filter((b) => b.chain).length;
}

// ---------------------------------------------------------------- A4/A5 SKILLS
const allSkills = [];
for (const chr in SKILLS_DB) for (const s of (SKILLS_DB[chr] || [])) allSkills.push(Object.assign({ _chr: chr }, s));
if (want("A4")) {
  const FIELDS = ["id", "code", "name", "sname", "branch", "type", "types", "castTypes", "elem", "mult", "hits",
    "resPerPoint", "resMax", "resName", "scale", "effect", "eff", "gn", "applyEffect", "applyStacks", "offsetMode",
    "noBuff", "backstage", "shield", "heal", "utility", "energy", "unlock", "auto", "harmBase", "cost", "tag",
    "chain", "qName", "desc"];
  P(`\n===== A4 SKILLS 字段覆盖（${Object.keys(SKILLS_DB).length} 个角色键 / ${allSkills.length} 条技能）=====`);
  for (const f of FIELDS) {
    const n = allSkills.filter((s) => s[f] !== undefined && s[f] !== null && s[f] !== "" && !(Array.isArray(s[f]) && !s[f].length)).length;
    P(`${f.padEnd(14)} ${String(n).padStart(4)} 条  ${pct(n, allSkills.length)}`);
  }
  J.skills_total = allSkills.length;
  J.skills_chars = Object.keys(SKILLS_DB).length;
  J.skills_fields = Object.fromEntries(FIELDS.map((f) => [f, allSkills.filter((s) => s[f] !== undefined && s[f] !== null && s[f] !== "" && !(Array.isArray(s[f]) && !s[f].length)).length]));
}
if (want("A5")) {
  P(`\n===== A5 SKILLS 取值分布 =====`);
  P(`type：${show(cnt(allSkills, (s) => s.type), 20)}`);
  P(`types（多类型）：${allSkills.filter((s) => Array.isArray(s.types) && s.types.length).length} 条 → ${allSkills.filter((s) => Array.isArray(s.types) && s.types.length).map((s) => `${s._chr}.${s.code}[${s.types.join("+")}]`).join(" ｜ ")}`);
  P(`castTypes：${allSkills.filter((s) => Array.isArray(s.castTypes) && s.castTypes.length).length} 条 → ${allSkills.filter((s) => Array.isArray(s.castTypes) && s.castTypes.length).map((s) => `${s._chr}.${s.code}[${s.castTypes.join("+")}]`).join(" ｜ ")}`);
  P(`elem：${show(cnt(allSkills, (s) => s.elem), 20)}`);
  P(`branch：${show(cnt(allSkills, (s) => s.branch), 20)}`);
  P(`scale：${show(cnt(allSkills, (s) => s.scale), 10)}  → ${allSkills.filter((s) => s.scale).map((s) => `${s._chr}.${s.code}=${s.scale}`).join(" ｜ ")}`);
  P(`resPerPoint 条数：${allSkills.filter((s) => s.resPerPoint).length} → ${allSkills.filter((s) => s.resPerPoint).map((s) => `${s._chr}.${s.code}(resPerPoint=${s.resPerPoint},resMax=${s.resMax},resName=${s.resName || "-"})`).join(" ｜ ")}`);
  P(`hits 条数：${allSkills.filter((s) => Array.isArray(s.hits) && s.hits.length).length}，最多段 ${Math.max(0, ...allSkills.map((s) => (s.hits || []).length))}`);
  P(`noBuff：${allSkills.filter((s) => s.noBuff).length} → ${allSkills.filter((s) => s.noBuff).map((s) => `${s._chr}.${s.code}`).join(",")}`);
  P(`backstage：${allSkills.filter((s) => s.backstage).length} → ${allSkills.filter((s) => s.backstage).map((s) => `${s._chr}.${s.code}`).join(",")}`);
  P(`shield：${allSkills.filter((s) => s.shield).length} → ${allSkills.filter((s) => s.shield).map((s) => `${s._chr}.${s.code}${JSON.stringify(s.shield)}`).join(" ｜ ")}`);
  P(`heal：${allSkills.filter((s) => s.heal).length} → ${allSkills.filter((s) => s.heal).map((s) => `${s._chr}.${s.code}`).join(",")}`);
  P(`utility：${allSkills.filter((s) => s.utility).length} → ${allSkills.filter((s) => s.utility).map((s) => `${s._chr}.${s.code}${JSON.stringify(s.utility)}`).join(" ｜ ")}`);
  P(`energy.concerto：${allSkills.filter((s) => s.energy && s.energy.concerto != null).length}（其中 >0：${allSkills.filter((s) => s.energy && s.energy.concerto > 0).length}）`);
  const ekeys = new Set(); for (const s of allSkills) for (const k of Object.keys(s.energy || {})) ekeys.add(k);
  P(`energy 的键：${[...ekeys].join("/")}`);
  const ukeys = new Set(); for (const s of allSkills) for (const k of Object.keys(s.unlock || {})) ukeys.add(k);
  P(`unlock 的键：${[...ukeys].join("/")} ｜ unlock.chain 取值：${show(cnt(allSkills, (s) => s.unlock && s.unlock.chain))}`);
  P(`mult=0 的技能：${allSkills.filter((s) => !(s.mult > 0)).length} 条`);
  P(`auto：${allSkills.filter((s) => s.auto).length} → ${allSkills.filter((s) => s.auto).map((s) => `${s._chr}.${s.code}${JSON.stringify(s.auto)}`).join(" ｜ ")}`);
  P(`effect/eff/applyEffect：${allSkills.filter((s) => s.effect || s.eff || s.applyEffect).length} → ${show(cnt(allSkills.filter((s) => s.effect || s.eff || s.applyEffect), (s) => s.effect || s.eff || s.applyEffect), 20)}`);
  P(`applyStacks：${allSkills.filter((s) => s.applyStacks).length} ｜ offsetMode：${allSkills.filter((s) => s.offsetMode).length} ｜ gn：${allSkills.filter((s) => s.gn).length}`);
  P(`harmBase：${allSkills.filter((s) => s.harmBase).length} ｜ cost：${show(cnt(allSkills, (s) => s.cost), 10)}`);
  J.skills_type = Object.fromEntries(cnt(allSkills, (s) => s.type));
  J.skills_types = allSkills.filter((s) => Array.isArray(s.types) && s.types.length).length;
  J.skills_castTypes = allSkills.filter((s) => Array.isArray(s.castTypes) && s.castTypes.length).length;
  J.skills_scale_life = allSkills.filter((s) => s.scale === "life").length;
  J.skills_scale_def = allSkills.filter((s) => s.scale === "def").length;
  J.skills_resPerPoint = allSkills.filter((s) => s.resPerPoint).length;
  J.skills_hits = allSkills.filter((s) => Array.isArray(s.hits) && s.hits.length).length;
}

// ---------------------------------------------------------------- A6 武器
if (want("A6")) {
  const wps = [];
  for (const t in WEAPON_DB) for (const w of (WEAPON_DB[t] || [])) wps.push(Object.assign({ _t: t }, w));
  P(`\n===== A6 武器（WEAPON_DB ${wps.length} 把）=====`);
  const effZ = [], topKeys = [], trigs = [], effKeys = [];
  for (const w of wps) {
    for (const ek of Object.keys(w)) if (!["n", "t", "star", "white", "reso", "name", "wt", "k"].includes(ek)) topKeys.push(ek);
    for (const rk of Object.keys(w.reso || {})) {
      const r = w.reso[rk] || {};
      for (const k of Object.keys(r)) if (k !== "eff" && k !== "desc") topKeys.push(k);
      for (const e of (r.eff || [])) {
        effZ.push(e.z);
        for (const k of Object.keys(e)) effKeys.push(k);
        if (e.trig) trigs.push(e.trig);
      }
    }
  }
  P(`谐振阶：${show(cnt(wps, (w) => Object.keys(w.reso || {}).map(String)))}`);
  P(`eff[].z：${show(cnt(effZ, (x) => x))}`);
  P(`eff[] 字段：${show(cnt(effKeys, (x) => x))}`);
  P(`eff[].trig 取值：${show(cnt(trigs, (x) => x), 30)}`);
  P(`谐振顶层键：${show(cnt(topKeys, (x) => x), 30)}`);
  J.weapons = wps.length;
  J.weapon_eff_z = Object.fromEntries(cnt(effZ, (x) => x));
  J.weapon_top_keys = Object.fromEntries(cnt(topKeys, (x) => x));
}
if (want("A7")) {
  P(`\n===== A7 声骸 =====`);
  P(`套装 DATA_ECHOES：${ECHOES.length} 条；带 p2：${ECHOES.filter((s) => s.p2).length} ｜ 带 p5：${ECHOES.filter((s) => s.p5).length}`);
  P(`套装 id 列表：${ECHOES.map((s) => s.id + "(" + (s.name || "") + ")").join(", ").slice(0, 1200)}`);
  P(`主词条表：${Object.keys(ECHO_MAIN).map((k) => k + "[" + (ECHO_MAIN[k] || []).map((x) => x.k).join("/") + "]").join(" ｜ ")}`);
  P(`副词条：${ECHO_SUB.map((x) => x.k).join("/")}`);
  P(`副词条档位 SUB_TIERS：${SUB_TIERS.length} 级`);
  P(`首位声骸 4C 库：${Object.keys(E4C).length} 个角色键；4C_DB ${Object.keys(E4C_DB).length} 条；3C_DB ${Object.keys(E3C_DB).length} 条`);
  const qs = Object.values(E4C).map((x) => (x && x.q !== undefined) ? "q" : null).filter(Boolean).length;
  P(`首位带 q（技能倍率）的角色：${qs}`);
  P(`枚举-效应 DATA_EFFECTS：${Array.isArray(EFFECTS) ? EFFECTS.length + " 条 → " + EFFECTS.map((e) => (e.name || e.k)).join("/") : typeof EFFECTS}`);
  J.sets = ECHOES.length;
  J.sets_p2 = ECHOES.filter((s) => s.p2).length;
  J.sets_p5 = ECHOES.filter((s) => s.p5).length;
}
if (want("A8")) {
  P(`\n===== A8 角色面板 / 突破 / 内建标记（DATA_CHAR_DB ${CHAR_DB.length} 人）=====`);
  const FIELDS = ["k", "name", "atk", "life", "def", "crit", "cdm", "er", "lv", "bAtk", "bCrit", "bCdm", "bEl", "bLife", "bDef",
    "elem", "wtype", "chain", "effects", "harmResp", "harmBoost", "jxResp", "duetResp", "duetCapBoost", "shieldOnHit", "modes"];
  for (const f of FIELDS) {
    const n = CHAR_DB.filter((c) => c[f] !== undefined && c[f] !== null && c[f] !== "" && !(Array.isArray(c[f]) && !c[f].length)).length;
    P(`${f.padEnd(14)} ${String(n).padStart(3)} 人`);
  }
  P(`bAtk：${show(cnt(CHAR_DB, (c) => c.bAtk))} ｜ bCrit：${show(cnt(CHAR_DB, (c) => c.bCrit))} ｜ bCdm：${show(cnt(CHAR_DB, (c) => c.bCdm))}`);
  P(`bEl：${show(cnt(CHAR_DB, (c) => c.bEl))} ｜ bLife：${show(cnt(CHAR_DB, (c) => c.bLife))} ｜ bDef：${show(cnt(CHAR_DB, (c) => c.bDef))}`);
  // 角色级内建标记（CHARS = DATA_CHARS，拼音 key；CHAR_DB 用 k 当名字）
  const CN = {};
  for (const k in CHARS) CN[CHARS[k].name || k] = CHARS[k];
  P(`DATA_CHARS（拼音 key 的 10 条预置）：${Object.keys(CHARS).join("/")}`);
  P(`effects（角色自带挂效应，在 DATA_CHARS）：${Object.keys(CHARS).filter((k) => CHARS[k].effects).map((k) => (CHARS[k].name || k) + "[" + CHARS[k].effects.join("+") + "]").join(" ｜ ")}`);
  P(`harmResp（在 CHAR_DB）：${CHAR_DB.filter((c) => c.harmResp).map((c) => c.k + JSON.stringify(c.harmResp)).join(" ｜ ")}`);
  P(`jxResp：${CHAR_DB.filter((c) => c.jxResp).map((c) => c.k).join("/")}`);
  P(`duetResp：${CHAR_DB.filter((c) => c.duetResp).map((c) => c.k).join("/")} ｜ duetCapBoost：${CHAR_DB.filter((c) => c.duetCapBoost).map((c) => c.k).join("/")}`);
  P(`shieldOnHit：${CHAR_DB.filter((c) => c.shieldOnHit).map((c) => c.k + JSON.stringify(c.shieldOnHit)).join(" ｜ ")}`);
  P(`CHARS 里的内建标记：${Object.keys(CHARS).map((k) => Object.keys(CHARS[k]).join(",")).slice(0, 3).join(" ｜ ")}`);
  J.chars_bAtk = CHAR_DB.filter((c) => c.bAtk).length;
  J.chars_bCrit = CHAR_DB.filter((c) => c.bCrit).length;
  J.chars_bEl = CHAR_DB.filter((c) => c.bEl).length;
  J.chars_bLife = CHAR_DB.filter((c) => c.bLife).length;
  J.chars_bDef = CHAR_DB.filter((c) => c.bDef).length;
}
if (want("A9")) {
  // A9：引擎内联的角色状态对象（正则数，避免把 HTML 整个 eval 起来）
  const html = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  const names = ["qingState", "qingRes", "daniaRes", "aimState", "feiState", "qxState", "luState", "mo", "zf", "duet", "hg", "xinRes", "suoRes",
    "anState", "mtState", "qsState", "blState", "ynState", "yhState", "shieldState", "utilityState", "energyState", "targetState", "buffMap", "setStack", "sohWindow"];
  P(`\n===== A9 引擎内联状态对象（声明次数 / 读点次数）=====`);
  for (const n of names) {
    const decl = (html.match(new RegExp(`(const|let|var)\\s+${n.replace("·", "")}\\s*=`, "g")) || []).length;
    const use = (html.match(new RegExp(`\\b${n.replace("·", "")}\\b`, "g")) || []).length;
    P(`${n.padEnd(14)} 声明 ${decl} ｜ 出现 ${use}`);
  }
  J.state_objects = names.length;
  // 状态对象字段（按出现顺序抓取初始化字面量的键）
  const grab = (src, name) => {
    const i = src.indexOf(`const ${name} `);
    if (i < 0) return "";
    const seg = src.slice(i, i + 320);
    const m = seg.match(/\{([^{}]*)\}/);
    return m ? m[1].replace(/\s+/g, " ").slice(0, 200) : "";
  };
  for (const n of names.slice(0, 19)) P(`  ${n}：${grab(html, n)}`);
}

// ---------------------------------------------------------------- A10 引擎侧读点
if (want("A10")) {
  const html = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  const IDS = ["sd.resPerPoint", "sd.resMax", "sd.resName", "sd.resAdd", "b.onlySkills", "b.skills", "b.skill",
    "b.triggerTypes", "b.onEffect", "b.onStack", "b.fromSet", "b.chain", "b.needFlag", "b.requires", "b.onlyTypes",
    "b.onlyCastTypes", "b.forChr", "b.forNext", "b.once", "b.scope", "b.team", "b.owner", "b.elemType", "b.skillTypes",
    "b.type", "b.effect", "b.value", "b.dur", "b.zone", "sd.scale", "sd.hits", "sd.mult", "sd.types", "sd.castTypes",
    "sd.noBuff", "sd.backstage", "sd.shield", "sd.heal", "sd.utility", "sd.applyEffect", "sd.applyOffset", "sd.offsetMode",
    "sd.auto", "sd.eff", "sd.gn", "sd.harmBase", "sd.cost", "sd.tag", "sd.energy", "ev.pre", "ev.flag", "ev.spend",
    "buffStates", "resLayers", "multOverride", "times", "CRIT_MODE", "HARM_GAUGE", "MONING", "ZANFEI_PASSIVE", "DUET",
    "EFFECT_MECH", "OFFSET_MECH", "ECHO_CONFIG", "CHAR_MODES", "MANUAL_HINTS"];
  P(`\n===== A10 引擎侧读点（HTML 里出现的次数；含注释/UI）=====`);
  for (const id of IDS) {
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const n = (html.match(new RegExp(esc, "g")) || []).length;
    P(`${id.padEnd(20)} ${n}`);
  }
  const mh = html.match(/const MANUAL_HINTS = \{([\s\S]*?)\n    \};/);
  P(`MANUAL_HINTS 条目：${mh ? (mh[1].match(/\|/g) || []).length / 2 : "?"} 个（每条形如 "角色|技能"）`);
  J.reads = {};
  for (const id of IDS) { const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); J.reads[id] = (html.match(new RegExp(esc, "g")) || []).length; }
}

// ---------------------------------------------------------------- 输出
if (AS_JSON) console.log(JSON.stringify(J, null, 2));
else console.log(out.join("\n"));
