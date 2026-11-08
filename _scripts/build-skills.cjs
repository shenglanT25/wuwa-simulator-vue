const fs = require("fs");
const vm = require("vm");
const path = require('node:path');
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级，CJS 用 __dirname）
const WS = path.resolve(__dirname, '..') + path.sep;
const CACHE = WS + "_scripts/_appfeng-cache/";

function loadDB() {
  const g = { window: {} }; g.window = g;
  vm.createContext(g);
  vm.runInContext(fs.readFileSync(WS + "data/角色-技能.js", "utf8"), g, { filename: "db.js" });
  return g.DATA_SKILLS_DB;
}
function norm(s) { return String(s).replace(/[·・\-－—]/g, "-"); }
function parsePct(str) {
  if (typeof str !== "string" || str.indexOf("%") < 0) return null;
  const hits = [];
  for (const frag of str.split("+")) {
    const m = /^\s*([\d.]+)%(?:\*(\d+))?\s*$/.exec(frag);
    if (!m) return null;
    const v = parseFloat(m[1]), n = m[2] ? parseInt(m[2], 10) : 1;
    for (let i = 0; i < n; i++) hits.push(+v.toFixed(2));
  }
  return hits.length ? hits : null;
}

const db = loadDB();
const list = JSON.parse(fs.readFileSync(CACHE + "_list.json", "utf8"));
const extra = {};   // char -> code -> {hits, concerto, resCost, chain}
let matched = 0, miss = 0, energyCnt = 0;

for (const c of list) {
  const dbName = Object.keys(db).find(k => norm(k) === norm(c.name));
  if (!dbName) continue;
  const dbList = db[dbName];
  let js;
  try { js = JSON.parse(fs.readFileSync(CACHE + c.id + ".json", "utf8")); } catch (e) { continue; }
  const byKey = new Map();
  for (const s of dbList) {
    const k = s.group + "|" + s.name;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(s);
  }
  const used = new Set();
  const leftover = [];
  const bag = extra[dbName] = extra[dbName] || {};

  for (const sk of js.skill) {
    for (const si of (sk.skillInfo || [])) {
      const nm = si.name || "";
      const val = (si.array && si.array[9] != null) ? si.array[9] : (si.array ? si.array[0] : "");
      if (/回复协奏能量|消耗共鸣能量/.test(nm)) continue;
      const hits = parsePct(val);
      if (!hits) continue;
      let t = (byKey.get(sk.name + "|" + nm) || []).filter(s => !used.has(s.code))[0];
      if (!t) { const alt = dbList.filter(s => s.name === nm && !used.has(s.code)); if (alt.length === 1) t = alt[0]; }
      if (!t) { leftover.push({ group: sk.name, nm, hits, val }); continue; }
      used.add(t.code);
      bag[t.code] = bag[t.code] || {};
      bag[t.code].hits = hits;
      matched++;
    }
  }
  for (const grp of new Set(leftover.map(x => x.group))) {
    const lj = leftover.filter(x => x.group === grp);
    const ld = dbList.filter(s => !used.has(s.code) && s.group === grp);
    if (!lj.length || lj.length !== ld.length) continue;
    for (let i = 0; i < lj.length; i++) {
      const jr = lj[i], d = ld[i];
      const common = [...new Set(jr.nm)].filter(ch => d.name.includes(ch)).length;
      if (common < 2) continue;
      used.add(d.code);
      bag[d.code] = bag[d.code] || {};
      bag[d.code].hits = jr.hits;
      bag[d.code].posMatched = true;
      matched++;
    }
  }

  // 能量
  for (const sk of js.skill) {
    for (const si of (sk.skillInfo || [])) {
      const nm = si.name || "";
      if (!/回复协奏能量|消耗共鸣能量/.test(nm)) continue;
      const raw = (si.array && si.array[9] != null) ? si.array[9] : (si.array ? si.array[0] : "");
      const v = parseFloat(String(raw));
      if (!isFinite(v)) continue;
      const isCost = /消耗/.test(nm);
      const owner = nm.replace(/(回复协奏能量|消耗共鸣能量)$/, "").trim();
      if (isCost) { bag.__resCost = v; continue; }
      let t = null;
      if (owner) t = dbList.find(s => used.has(s.code) && (s.name === owner + "伤害" || s.name === owner || s.name.startsWith(owner)));
      if (!t && !owner) {
        const ig = dbList.filter(s => used.has(s.code) && s.group === sk.name);
        if (ig.length === 1) t = ig[0];
      }
      if (t) { bag[t.code] = bag[t.code] || {}; bag[t.code].concerto = v; energyCnt++; }
    }
  }
}
fs.writeFileSync(WS + "_scripts/_skill-extra.json", JSON.stringify(extra, null, 1), "utf8");
console.log("matched=" + matched + " energy=" + energyCnt + " chars=" + Object.keys(extra).length);
