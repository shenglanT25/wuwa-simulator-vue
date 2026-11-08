const fs = require("fs"), vm = require("vm");
const path = require('node:path');
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级，CJS 用 __dirname）
const WS = path.resolve(__dirname, '..') + path.sep;
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(WS + "data/角色-技能.js", "utf8"), g, { filename: "db" });
const keys = Object.keys(g).filter(k => /^DATA_/.test(k));
console.log("globals: " + keys.join(", "));
for (const k of keys) {
  const v = g[k];
  console.log(k + " type=" + (Array.isArray(v) ? "array" : typeof v) + " keys=" + (v && typeof v === "object" ? Object.keys(v).length : "-"));
}
