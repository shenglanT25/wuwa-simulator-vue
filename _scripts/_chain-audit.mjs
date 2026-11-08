import { boot } from "./回归探针.mjs";
import fs from "node:fs";
import path from "node:path";
const { run } = await boot();
const chars = JSON.parse(run(`(function(){
  return JSON.stringify(CHAR_DB.map(function(c){
    ensureChar(c.k);
    var bs = BUFFS.filter(function(b){ return chrCN(b.chr||'') === c.k; }).map(function(b){
      return { id:b.id, chain:b.chain || 0, zone:b.zone, value:b.value, name:b.name,
               skill:b.skill, skills:b.skills, onlySkills:b.onlySkills, forChr:b.forChr, dur:b.dur };
    });
    return { name:c.k, buffs:bs };
  }));
})()`));
const cacheDir = "_scripts/_appfeng-cache";
const files = fs.readdirSync(cacheDir).filter(f => /^\d+\.json$/.test(f));
const byName = new Map();
for (const f of files) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(cacheDir, f), "utf8"));
    if (d && d.name) byName.set(d.name, { id: f.replace(".json", ""), mingzuo: d.mingzuo || [] });
  } catch {}
}
const report = [];
let charsWithChains = 0, missingTotal = 0;
// 引擎动态实现、没有 BUFFS.chain 条目的链
const ENGINE_CHAINS = {
  "赞妮": { 3: "引擎动态：灼焰期间消耗焰光 → r11 multAdd +8%/点" },
  "折枝": { 2: "引擎动态：expandAuto 墨鹤 21→27 只" },
  "心":   { 4: "引擎动态：同奏/电磁事件 → 全队全属性+20%" },
  "相里要": { 1: "引擎动态：万方法则额外 6 个衍构模体（每个 8% 倍率）" },
  "卡卡罗": { 6: "引擎动态：死告额外 2 个猎杀影（100%）" },
  "凌阳": { 5: "引擎动态：解放追加 200% 伤害" },
  "露西": { 2: "引擎动态：脉冲干扰追加 450% 重击" },
  "夏空": { 6: "引擎动态：音律独奏 220%" },
  "安可": { 1: "引擎动态：普攻叠热熔 +3%×4" },
  "吟霖": { 6: "引擎动态：疾霆昭彰 4 段 ×419.59%" },
  "莫特斐": { 1: "引擎动态：浮翼狂想期间队友共鸣技能 → 2 发加强音", 5: "引擎动态：e01/e11 → 4 发加强音（减半）" },
  "秋水": { 3: "引擎动态：雾气中普攻/空中 → 2 颗子弹（共 50%）" },
  "丹瑾": { 2: "引擎动态：e12 附加朱蚀之刻，丹瑾对标记目标 +20%",
            4: "引擎动态：轴资源列=彤华；≥60 时缭乱/纷落暴击 +15%" },
  "卜灵": { 6: "引擎动态：五雷荡煞阵 → 三才合一，共鸣技能 25%→50%" },
  "尤诺": { 2: "引擎动态：苍白死光 10 层额外 +40% 全伤" },
  "千咲": { 4: "引擎动态：虚无绞痕 → 直接伤害附虚湮（1s）；每层 2% 无视防御" },
  "釉瑚": { 2: "引擎动态：对偶/联珠/合说对诗中物加成额外一次" },
  "渊武": { 3: "引擎动态：雷之楔协同 +20% 防御（defMult）" }
};
for (const c of chars) {
  const src = byName.get(c.name);
  if (!src || !src.mingzuo.length) continue;
  charsWithChains++;
  const rows = [];
  for (let i = 0; i < src.mingzuo.length; i++) {
    const lv = i + 1;
    const exact = c.buffs.filter(b => b.chain === lv);
    const noChain = c.buffs.filter(b => !b.chain && /链/.test(b.name || ""));
    const eng = (ENGINE_CHAINS[c.name] || {})[lv] || "";
    rows.push({ lv, text: src.mingzuo[i].des, name: src.mingzuo[i].name,
      buffs: exact, engine: eng, suspectNoChain: noChain.map(b => b.id) });
    if (!exact.length && !eng) missingTotal++;
  }
  report.push({ name: c.name, id: src.id, rows });
}
const lines = [];
lines.push(`# 共鸣链审计（appfeng mingzuo vs BUFFS.chain）`);
lines.push(`角色 ${charsWithChains} 个；缺失链条目 ${missingTotal}`);
for (const r of report) {
  const lack = r.rows.filter(x => !x.buffs.length && !x.engine).map(x => x.lv);
  if (!lack.length && !r.rows.some(x => x.suspectNoChain.length || x.engine)) continue;
  lines.push(`\n## ${r.name} (id ${r.id})  缺: ${lack.join(",") || "无"}`);
  for (const row of r.rows) {
    const flag = row.buffs.length ? `BUFF ${row.buffs.map(b => b.id).join("/")}` : (row.engine ? `✅ ${row.engine}` : "❌ 缺失");
    const sus = row.suspectNoChain.length ? ` ｜无chain字段: ${row.suspectNoChain.join("/")}` : "";
    lines.push(`  ${row.lv}链 ${row.name} → ${flag}${sus}`);
    if (!row.buffs.length && !row.engine) lines.push(`     ${row.text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").slice(0, 180)}`);
  }
}
fs.writeFileSync("_scripts/_chain-report.txt", lines.join("\n"));
console.log(lines.slice(0, 120).join("\n"));
console.log(`\n... full report -> _scripts/_chain-report.txt (${lines.length} lines)`);
