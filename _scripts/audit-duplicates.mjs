import { boot } from "./回归探针.mjs";

const { run } = await boot();
const out = run(`(function(){
  var BUFFS = window.DATA_BUFFS || [];
  var ECHO_CONFIG = window.ECHO_CONFIG || {};
  var CHARS = window.CHARS || {};
  var CN = function(k){ return (CHARS[k] && CHARS[k].name) || k; };
  var wp = (typeof weaponResoBuffs === "function") ? weaponResoBuffs() : [];
  var rep = { weapon: [], setStatic: [], starSets: [], prefixPairs: [], chainSame: [] };

  // ① 静态 BUFFS vs 武器生成 wp:*：同角色 + 同乘区 + 同值
  var wkey = {};
  wp.forEach(function(b){ wkey[b.chr + "|" + b.zone + "|" + Number(b.value).toFixed(6)] = b; });
  BUFFS.forEach(function(b){
    if (b.chr === "*" || !b.id || /^wp:/.test(b.id)) return;
    var k = b.chr + "|" + b.zone + "|" + Number(b.value).toFixed(6);
    if (wkey[k]) rep.weapon.push({ static: b.id, wp: wkey[k].id, chr: CN(b.chr), zone: b.zone, value: b.value });
  });

  // ② 静态套装 buff vs 动态 set_*（隐世/星构）：同 chr/同乘区/同值/同来源套
  BUFFS.forEach(function(b){
    if (!b.fromSet) return;
    if (b.fromSet === "yinshi" || b.fromSet === "xgxhz") rep.setStatic.push({ id: b.id, chr: CN(b.chr), set: b.fromSet, zone: b.zone, value: b.value });
  });

  // ③ chr:"*" 自身型套装 buff（没有 team/forChr/scope）：会串给非装备者
  BUFFS.forEach(function(b){
    if (b.chr !== "*" || !b.fromSet) return;
    if (b.team || b.forChr || b.scope === "team" || b.scope === "onfield") return;
    rep.starSets.push({ id: b.id, set: b.fromSet, zone: b.zone, value: b.value, name: b.name });
  });

  // ④ 同角色前缀成对（lbk_/reb_ 这类）：把 id 前缀去掉后同尾
  var byTail = {};
  BUFFS.forEach(function(b){
    if (!b.id) return;
    var m = String(b.id).match(/^([a-z]+)_(.+)$/i);
    if (!m) return;
    var tail = m[2];
    (byTail[b.chr + "|" + tail] = byTail[b.chr + "|" + tail] || []).push(b.id);
  });
  Object.keys(byTail).forEach(function(k){ if (byTail[k].length > 1) rep.prefixPairs.push({ key: k, ids: byTail[k] }); });

  // ⑤ 同角色同链多条（chain 相同）：列出，供人工看是否同语义
  var byChain = {};
  BUFFS.forEach(function(b){
    if (b.chr === "*" || !b.chain) return;
    var k = b.chr + "|C" + b.chain;
    (byChain[k] = byChain[k] || []).push(b.id + "/" + b.zone + "+" + b.value);
  });
  Object.keys(byChain).forEach(function(k){ if (byChain[k].length > 1) rep.chainSame.push({ key: k, list: byChain[k] }); });

  // ⑥ zone 未处理：引擎 switch 不认的 zone 会静默不生效
  //   v375 B5：+effectSettle —— 「满层再附加 → 立即结算一次」的窗口标记（引擎 settleWindowOf 读它，
  //   本身不参与任何乘区计算），卡提希娅 C6 风蚀用
  //   v376：+effectSettleOnce —— 「布防 → 下一次直接伤害后一次性结算」的标记（引擎 runSimulation 的
  //   _settleOnce 读它），卡提希娅 C2 用；同样不参与任何乘区计算
  //   v384 B9：+resBoost —— 「资源层数带来的倍率加成整体放大」（引擎 Engine.Damage.hit 的 resBoost，
  //   只放大 resPerPoint×层数 那一项），今汐 6 链用
  //   ★ v427（D2）：删掉 "gndeep" —— 旧字段「光噪加深」已下线（那 3 条数据改成 effectdeep + effect:"光噪效应"）。
  //   为什么要从白名单里删：留着它就等于「再写回旧字段也静默放行」，删掉后谁再写 gndeep 立刻在 ⑥ 报出来。
  var HANDLED = ["atk","dmg","elem","skill","hpPct","utility","defPct","defMult","deep",
    "effectdeep","effect","elemdeep","def","fixAtk","skilldeep","vuln","crit","cdm","res","fixDmg",
    "mult","multType","multAdd","resBoost","final","harm","er","effCap","skillBoostMult","effectSettle","effectSettleOnce"];
  var badZone = [];
  BUFFS.forEach(function(b){ if (b.zone && HANDLED.indexOf(b.zone) < 0) badZone.push(b.id + "/" + b.zone); });

  // ⑦ onlySkills / skills 引用了不存在的技能 code（死 buff）
  var SKILL_DB = window.DATA_SKILLS_DB || {};
  function codesOf(chr) {
    var arr = SKILL_DB[CN(chr)] || SKILL_DB[chr] || [];
    return arr.map(function(s){ return s.code; });
  }
  var badCode = [];
  var TYPE_WORDS = ["普攻","重击","共鸣技能","共鸣解放","变奏","延奏","声骸","效应","治疗","任意"];
  BUFFS.forEach(function(b){
    if (b.chr === "*") return;
    var codes = codesOf(b.chr);
    if (!codes.length) return;
    var refs = [];
    if (b.skills) refs = refs.concat(b.skills);
    if (b.onlySkills) refs = refs.concat(b.onlySkills);
    if (b.skill && TYPE_WORDS.indexOf(b.skill) < 0) refs.push(b.skill);
    refs.forEach(function(c){ if (c !== "q" && codes.indexOf(c) < 0) badCode.push(b.id + " -> " + c + " (" + CN(b.chr) + ")"); });
  });

  rep.badZone = badZone;
  rep.badCode = badCode;

  return JSON.stringify(rep);
})()`);

const rep = JSON.parse(out);
console.log("=== ① 静态 BUFFS vs 武器 wp:* 同角色/同乘区/同值");
console.log(rep.weapon.length ? rep.weapon.map(x => `  ${x.chr}: ${x.static}  <->  ${x.wp}  (${x.zone} ${x.value})`).join("\n") : "  （无）");
console.log("\n=== ② 静态套装 buff（隐世/星构）");
console.log(rep.setStatic.length ? rep.setStatic.map(x => `  ${x.id} ${x.chr} set=${x.set} ${x.zone}+${x.value}`).join("\n") : "  （无）");
console.log("\n=== ③ chr:\"*\" 自身型套装 buff（应只给装备者）");
console.log(rep.starSets.length ? rep.starSets.map(x => `  ${x.id} set=${x.set} ${x.zone}+${x.value}  ${x.name}`).join("\n") : "  （无）");
console.log("\n=== ④ 同角色 id 前缀成对（疑似同链双份）");
console.log(rep.prefixPairs.length ? rep.prefixPairs.map(x => `  ${x.key}: ${x.ids.join(" / ")}`).join("\n") : "  （无）");
console.log("\n=== ⑤ 同角色同链多条（人工看语义）");
console.log(rep.chainSame.length ? rep.chainSame.map(x => `  ${x.key}: ${x.list.join(" , ")}`).join("\n") : "  （无）");
console.log("\n=== ⑥ zone 未被引擎处理（静默不生效）");
console.log(rep.badZone.length ? rep.badZone.map(x => "  " + x).join("\n") : "  （无）");
console.log("\n=== ⑦ onlySkills/skills 引用不存在的技能 code");
console.log(rep.badCode.length ? rep.badCode.map(x => "  " + x).join("\n") : "  （无）");
