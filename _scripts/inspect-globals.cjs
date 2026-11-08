const fs = require("fs"), vm = require("vm");
const g = { window: {} }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync("C:/001STAR/鸣朝伤害模拟器2/data/角色-技能.js", "utf8"), g, { filename: "db" });
const keys = Object.keys(g).filter(k => /^DATA_/.test(k));
console.log("globals: " + keys.join(", "));
for (const k of keys) {
  const v = g[k];
  console.log(k + " type=" + (Array.isArray(v) ? "array" : typeof v) + " keys=" + (v && typeof v === "object" ? Object.keys(v).length : "-"));
}
