import { boot } from "./回归探针.mjs";
import fs from "node:fs";
const { run } = await boot();
const names = process.argv.slice(2);
if (!names.length) { console.error("usage: node _audit-char.mjs <name> [...]"); process.exit(1); }
const data = JSON.parse(run(`(function(){
  var names = ${JSON.stringify(names)};
  return JSON.stringify(names.map(function(n){
    ensureChar(n);
    var key = Object.keys(CHARS).filter(function(k){ return chrCN(k) === n; })[0] || n;
    var skKey = (SKILLS[key] && SKILLS[key].length) ? key : ((SKILLS[n] && SKILLS[n].length) ? n : key);
    var c = CHARS[key] || {};
    var sk = (SKILLS[skKey] || []).map(function(s){
      return { code:s.id, name:s.name, type:s.type, elem:s.elem, mult:s.mult,
        resPerPoint:s.resPerPoint, resName:s.resName, resMax:s.resMax,
        applyOffset:s.applyOffset, applyEffect:s.applyEffect, eff:s.eff, applyStacks:s.applyStacks,
        scale:s.scale, noBuff:s.noBuff, auto:s.auto, harmBase:s.harmBase, cost:s.cost,
        hits:s.hits, unlock:s.unlock, desc:s.desc || "" };
    });
    var bf = BUFFS.filter(function(b){ return chrCN(b.chr || '') === n; }).map(function(b){
      return { id:b.id, chr:b.chr, skill:b.skill, skills:b.skills, zone:b.zone, value:b.value,
        dur:b.dur, name:b.name, type:b.type, scope:b.scope, onlySkills:b.onlySkills,
        onEffect:b.onEffect, onStack:b.onStack, fromSet:b.fromSet, chain:b.chain, forNext:b.forNext };
    });
    return { name:n, key:key, char:{atk:c.atk, life:c.life, def:c.def, crit:c.crit, cdm:c.cdm,
      harmResp:c.harmResp, jxResp:c.jxResp, duetResp:c.duetResp, effects:c.effects},
      skills:sk, buffs:bf };
  }), null, 1);
})()`));
fs.writeFileSync("_scripts/_char-audit.json", JSON.stringify(data, null, 1));
for (const ch of data) {
  console.log(`\n${"=".repeat(80)}\n${ch.name}  key=${ch.key}  ${JSON.stringify(ch.char)}\n${"=".repeat(80)}`);
  for (const s of ch.skills) {
    const extras = [];
    if (s.resPerPoint) extras.push(`resPerPoint=${s.resPerPoint} ${s.resName||""} max=${s.resMax||""}`);
    if (s.applyOffset) extras.push("applyOffset=" + s.applyOffset);
    if (s.applyEffect) extras.push("applyEffect=" + s.applyEffect);
    if (s.eff) extras.push("eff=" + s.eff);
    if (s.scale) extras.push("scale=" + s.scale);
    if (s.harmBase) extras.push("harmBase=" + s.harmBase + " cost=" + s.cost);
    if (s.auto) extras.push("auto=" + JSON.stringify(s.auto));
    console.log(`\n[${s.code}] ${s.name} / ${s.type} / ${s.elem}${s.mult!=null?" / mult="+s.mult:""}${extras.length?" / "+extras.join(" / "):""}`);
    if (s.desc) console.log(s.desc.replace(/\n/g, " ⏎ "));
  }
  console.log(`\n--- BUFFS (${ch.buffs.length}) ---`);
  for (const b of ch.buffs) {
    console.log(`${b.id} | ${b.skill||b.onEffect||"任意"} | ${b.zone} ${b.value} | ${b.dur}s | ${b.name}${b.onlySkills?" | only="+b.onlySkills:""}${b.type?" | type="+b.type:""}${b.forNext?" | forNext":""}`);
  }
}
console.log("\nJSON -> _scripts/_char-audit.json");
