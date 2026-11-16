// _scripts/audit-scale-basis.mjs —— 「倍率基准」台账核对（v381 新增）
// ============================================================
// 为什么有这个脚本（50 号报告 §4 的结论）：
//   技能倍率到底乘攻击力 / 生命上限 / 防御力，**只写在两处**：
//     ① appfeng `/json/avatar/{id}.json` 的 `skill[].skillInfo[].unit`（页面上就是「洞悉伤害【生命】」那个小标签）；
//     ② 库街区 WIKI 技能数据表里跟在数值后面的「生命 / 防御」后缀（只有 5 个角色这么写）。
//   v381 之前的 `_scripts\_appfeng-cache\*.json` **把 `unit` 字段整个丢了**（2119 条 skillInfo 里 0 条带 unit），
//   于是一旦倍率录错基准（乘攻击 / 乘生命），从缓存里根本看不出来 —— 这就是用户怀疑的「爬取时漏了倍率基准」。
//   v381 已把 `unit` 补回缓存（只补这一个字段，name/array 逐位未变），本脚本据此做**全库核对**：
//     data\角色-技能.js 里 `scale:"life"/"def"` 与缓存 `unit:"生命"/"防御"` 是否一一对上。
//
// 用法：node _scripts\audit-scale-basis.mjs [--verbose]
//   退出码 0 = 全对上；1 = 有「缺 scale / 缺条目 / 无来源」的条目（明细逐条打印）
// 口径（与 50 号 §4 一致）：
//   · 缓存行取 Lv10（array 下标 9）算总倍率 = Σ(值 × 段数)，与 data 的 `mult` 对比（|Δ| < 0.02）；
//   · 治疗量 / 护盾量 / 回复能量 / 冷却 / 耐力 等「非伤害行」不参与（它们的 unit 常是 生命/防御/共鸣效率/秒）；
//   · 卡提希娅 30 条整批 life 是用户 2026-11-16 拍板的（45 号 Q3），`q`/`延1`/`谐1` 无倍率不参与。
// ============================================================
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const CACHE = WS + "_scripts\\_appfeng-cache\\";
const VERBOSE = process.argv.includes("--verbose");

// —— 载入 data\*.js（只取 DATA_SKILLS_DB；引擎不参与，脚本可离线跑）——
const ctx = vm.createContext({ window: {}, console });
for (const f of ["角色-面板.js", "角色-技能.js"]) {
  vm.runInContext(fs.readFileSync(WS + "data\\" + f, "utf8"), ctx, { filename: f });
}
const DB = ctx.window.DATA_SKILLS_DB;
if (!DB) { console.error("读不到 DATA_SKILLS_DB"); process.exit(2); }

const NORM = (s) => String(s || "").replace(/·/g, "-").replace(/\s+/g, "");
const NON_DMG = /治疗|护盾|回复|能量|冷却|时间|耐力|消耗|上限|层数/;
// 已知缺口白名单：缓存里有这条伤害行、data 里**整条技能都没有**（不是基准问题，是覆盖缺口）。
//   这批是 23 号台账里「渊武 雷厉风行 缺 4 条」的老账（2026-11-06 就有），不属本轮「基准」范围；
//   要接入请按 ww-mechanic-intake 走（补技能 + 段数自洽 + 基准卡），接进来后请把它从这张表删掉。
const KNOWN_MISSING = [
  "渊武|雷厉风行普攻第三段伤害",
  "渊武|雷厉风行普攻第五段伤害",
  "渊武|蹑风追雷伤害",
  "渊武|雷厉风行闪避反击伤害",
];

function totalOf(s) {
  let tot = 0, any = false;
  for (const m of String(s || "").matchAll(/([\d.]+)%(?:\s*\*\s*(\d+))?/g)) {
    tot += parseFloat(m[1]) * parseInt(m[2] || "1", 10);
    any = true;
  }
  return any ? tot : null;
}

// —— 读缓存（v381 起带 unit）——
const cacheByChar = new Map();
for (const f of fs.readdirSync(CACHE)) {
  if (!/^\d+\.json$/.test(f)) continue;
  let d = JSON.parse(fs.readFileSync(CACHE + f, "utf8"));
  if (Array.isArray(d)) d = d[0];
  if (!d || !d.name) continue;
  cacheByChar.set(NORM(d.name), d);      // 同名（1309/1310 双份漂泊者）后写覆盖，内容一样
}

const rows = [];        // {chr, branch, skill, row, unit, lv10, total}
let noUnit = 0, skillInfoTotal = 0;
for (const [chr, d] of cacheByChar) {
  for (const s of d.skill || []) {
    for (const it of s.skillInfo || []) {
      skillInfoTotal++;
      const unit = String(it.unit || "");
      if (!unit) noUnit++;
      if (!/^(生命|生命上限|防御|防御力)$/.test(unit)) continue;
      if (NON_DMG.test(it.name || "")) continue;
      const arr = it.array || [];
      const lv10 = arr.length > 9 ? arr[9] : arr[arr.length - 1];
      const total = totalOf(lv10);
      if (total == null) continue;
      rows.push({ chr, branch: s.type, skill: s.name, row: it.name, unit, lv10, total });
    }
  }
}

// —— 逐条核对 ——
const perChar = new Map();   // chr -> {scaled, marks, ok, missScale, missSkill}
const bad = [];
const want = { "生命": "life", "生命上限": "life", "防御": "def", "防御力": "def" };
for (const r of rows) {
  const key = Object.keys(DB).find((k) => NORM(k) === NORM(r.chr));
  const st = perChar.get(r.chr) || { scaled: 0, marks: 0, ok: 0, missScale: 0, missSkill: 0 };
  st.marks++;
  perChar.set(r.chr, st);
  if (!key) { st.missSkill++; bad.push({ ...r, kind: "角色未接入", detail: "" }); continue; }
  const cands = (DB[key] || []).filter((s) => s.mult != null && Math.abs(s.mult - r.total) < 0.02);
  if (!cands.length) {
    if (KNOWN_MISSING.includes(`${r.chr}|${r.row}`)) { st.known = (st.known || 0) + 1; continue; }
    st.missSkill++;
    bad.push({ ...r, kind: "缺条目（data 里没有这条技能）", detail: "" });
    continue;
  }
  const w = want[r.unit];
  if (cands.every((s) => (s.scale || "atk") === w)) { st.ok++; continue; }
  st.missScale++;
  bad.push({ ...r, kind: "缺 scale", detail: cands.map((s) => `${s.code}(scale=${s.scale || "atk"})`).join(",") });
}

// —— 反向：data 里标了 life/def 的，必须有缓存行给它背书 ——
const reverseBad = [];
for (const [chr, list] of Object.entries(DB)) {
  const scaled = list.filter((s) => s.scale === "life" || s.scale === "def");
  const st = perChar.get(cnt(chr)) || (perChar.set(cnt(chr), { scaled: 0, marks: 0, ok: 0, missScale: 0, missSkill: 0 }), perChar.get(cnt(chr)));
  st.scaled = scaled.length;
  for (const s of scaled) {
    if (!(s.mult > 0)) continue;                       // 无倍率技能（延奏/处决等）不参与
    const hit = rows.find((r) => NORM(r.chr) === NORM(chr) && Math.abs(r.total - s.mult) < 0.02 && want[r.unit] === s.scale);
    if (!hit) reverseBad.push(`${chr} ${s.code} ${s.name}（scale=${s.scale}，mult=${s.mult}）在缓存里找不到同值同基准的行`);
  }
}
function cnt(chr) { for (const k of cacheByChar.keys()) if (NORM(k) === NORM(chr)) return k; return chr; }

// —— 打印 ——
console.log("=== 倍率基准台账核对（appfeng skillInfo.unit vs data scale）===");
const uniq = new Map();
for (const [chr, d] of cacheByChar) {
  for (const s of d.skill || []) for (const it of s.skillInfo || []) {
    const u = String(it.unit || "");
    uniq.set(u, (uniq.get(u) || 0) + 1);
  }
}
console.log(`缓存（按角色去重后）skillInfo 行 ${[...uniq.values()].reduce((a, b) => a + b, 0)} 条：`
  + [...uniq].sort((a, b) => b[1] - a[1]).map(([u, n]) => `${u || "(空=按攻击)"}=${n}`).join(" / "));
console.log(`伤害类且标 生命/防御 的行 ${rows.length} 条\n`);
console.log("| 角色 | data 标 life/def | 缓存标记行 | 对上 | 缺 scale | 缺条目 | 已知缺口 |");
console.log("|---|---:|---:|---:|---:|---:|---:|");
for (const [chr, st] of [...perChar].sort((a, b) => b[1].scaled + b[1].marks - (a[1].scaled + a[1].marks) || a[0].localeCompare(b[0], "zh"))) {
  if (!st.scaled && !st.marks) continue;
  console.log(`| ${chr} | ${st.scaled} | ${st.marks} | ${st.ok} | ${st.missScale} | ${st.missSkill} | ${st.known || 0} |`);
}
if (bad.length) {
  console.log("\n—— 需要处理（缺 scale / 缺条目 / 角色未接入）——");
  for (const b of bad) console.log(`  ${b.kind}: ${b.chr} | ${b.branch}·${b.skill} | ${b.row} = ${b.lv10}（总 ${b.total}）${b.detail ? " → " + b.detail : ""}`);
}
if (reverseBad.length) {
  console.log("\n—— 反向：data 标了基准但缓存无背书 ——");
  for (const x of reverseBad) console.log("  " + x);
}
if (VERBOSE) {
  console.log("\n—— 全部标记行明细 ——");
  for (const r of rows) console.log(`  ${r.unit}: ${r.chr} | ${r.branch}·${r.skill} | ${r.row} = ${r.lv10}（总 ${r.total.toFixed(2)}）`);
}
const ok = bad.length === 0 && reverseBad.length === 0;
console.log(`\n结论：${ok ? "✓ 全部对上" : `✗ ${bad.length} 条待处理 / ${reverseBad.length} 条无背书`}`);
process.exit(ok ? 0 : 1);
