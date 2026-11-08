const fs = require("fs");
const vm = require("vm");
const path = require('node:path');
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级，CJS 用 __dirname）
const WS = path.resolve(__dirname, '..') + path.sep;
const extra = JSON.parse(fs.readFileSync(WS + "_scripts/_skill-extra.json", "utf8"));
const raw = fs.readFileSync(WS + "data/角色-技能.js", "utf8");
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(raw, g, { filename: "db" });
const DB = g.DATA_SKILLS_DB, BR = g.DATA_SKILL_BRANCH, SK = g.DATA_SKILLS;

const out = {}, charEnergy = {};
for (const chr of Object.keys(DB)) {
  const bag = extra[chr] || {};
  if (bag.__resCost != null) charEnergy[chr] = { resCost: bag.__resCost };
  out[chr] = DB[chr].map(s => {
    const b = bag[s.code] || {};
    const o = {};
    for (const k of Object.keys(s)) o[k] = s[k];
    o.hits = b.hits ? b.hits : [s.mult];
    o.unlock = { chain: s.chain || 0 };
    o.energy = (b.concerto != null) ? { concerto: b.concerto } : {};
    return o;
  });
}

const text =
  "// 自动生成（P2b）：hits / energy / unlock 附加字段；DATA_SKILL_BRANCH 原样保留\n" +
  "window.DATA_SKILLS_DB = " + JSON.stringify(out) + ";\n" +
  "window.DATA_SKILL_BRANCH = " + JSON.stringify(BR) + ";\n" +
  "window.DATA_SKILLS = " + JSON.stringify(SK) + ";\n" +
  "window.DATA_CHAR_ENERGY = " + JSON.stringify(charEnergy) + ";\n";
fs.writeFileSync(WS + "data/角色-技能.candidate.js", text, "utf8");

const g2 = { window: {} }; g2.window = g2; vm.createContext(g2);
vm.runInContext(text, g2, { filename: "cand" });
const NEW = g2.DATA_SKILLS_DB;
let bad = 0, checked = 0;
for (const chr of Object.keys(DB)) {
  if (!NEW[chr] || DB[chr].length !== NEW[chr].length) { bad++; console.log("LEN", chr); continue; }
  for (let i = 0; i < DB[chr].length; i++) {
    const a = DB[chr][i], b = NEW[chr][i];
    for (const k of Object.keys(a)) { checked++; if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { bad++; console.log("DIFF", chr, a.code, k); break; } }
  }
}
const brOk = JSON.stringify(BR) === JSON.stringify(g2.DATA_SKILL_BRANCH);
const skOk = JSON.stringify(SK) === JSON.stringify(g2.DATA_SKILLS);
console.log("verify bad=" + bad + " checked=" + checked + " branchOk=" + brOk + " skillsOk=" + skOk);
console.log("globals now: " + Object.keys(g2).filter(k => /^DATA_/.test(k)).join(","));
console.log("candidate bytes=" + fs.statSync(WS + "data/角色-技能.candidate.js").size);
