import fs from "node:fs";
const lines = fs.readFileSync("_scripts/_chain-report.txt", "utf8").split(/\r?\n/);
let cur = null, curLv = null;
const rows = [];
for (const line of lines) {
  const h = line.match(/^## (.+?) \(id (\d+)\)/);
  if (h) { cur = h[1]; curLv = null; continue; }
  const lv = line.match(/^  (\d)链 (.+?) → (.+)$/);
  if (lv) { curLv = { lv: +lv[1], name: lv[2], state: lv[3], text: "" }; continue; }
  if (curLv && /^     /.test(line)) { curLv.text = line.trim(); rows.push({ chr: cur, ...curLv }); curLv = null; }
}
const key = /伤害|倍率|暴击|加深|增伤|攻击提升|无视防御|最终伤害/;
const util = /治疗|生命值|生命上限|共鸣能量|协奏能量|抗打断|护盾|牵引|范围|耐力|不倒下|免疫|停滞|回复/;
const hit = rows.filter(r => key.test(r.text) && !util.test(r.text));
console.log(`缺失链条目 ${rows.length}；其中伤害相关 ${hit.length}`);
for (const r of hit) console.log(`- ${r.chr} ${r.lv}链「${r.name}」：${r.text.slice(0, 150)}`);
