// 探针：把 segMode 强行打开（1）+ 给 4 个技能注入已校准 fixture 段表，逐张跑 420 张轴卡，
// 与 segMode=0 的读数逐位对比。期望：**逐位相同**（旧卡没有 segPlan ⇒ 三重闸第三道不过 ⇒ 惰性）。
// 这是「旧轴 0 漂移」的第四层证据：不只默认关，连强行打开也不动旧卡。
import fs from "node:fs";
import path from "node:path";
import { boot } from "file:///C:/002START/ww-parallel/lane-skill-segments/_scripts/%E5%9B%9E%E5%BD%92%E6%8E%A2%E9%92%88.mjs";

const ROT = path.resolve("_scripts/baseline/rotations");
const files = fs.readdirSync(ROT).filter((f) => f.endsWith(".json"));
const fixtures = {};
for (const f of ["绯雪.r11.json", "千咲.r21.json", "赞妮.z13.json", "坎特蕾拉.变11.json"]) {
  const raw = JSON.parse(fs.readFileSync(path.join("_scripts/segments/fixtures", f), "utf8"));
  fixtures[f.split(".")[0] + "." + f.split(".")[1]] = raw.segments;
}
const { run, errs } = await boot();
if (errs && errs.length) { console.log("BOOT ERR", errs.slice(0, 3)); process.exit(1); }

const payload = [];
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(ROT, f), "utf8"));
  if (!Array.isArray(j.rows)) continue;      // 预设方案卡（plan_*）不是轴行数组，跳过
  payload.push({ f, rows: j.rows, cum: j.expect && j.expect.cum });
}
const out = JSON.parse(run(`(function(){
  var FILES = ${JSON.stringify(payload)};
  var FIX = ${JSON.stringify(fixtures)};
  ensureChar('绯雪'); ensureChar('千咲'); ensureChar('赞妮'); ensureChar('坎特蕾拉');
  var bak = {};
  Object.keys(FIX).forEach(function (key) {
    var p = key.split('.');
    var k = Object.keys(SKILLS).filter(function (x) { return chrCN(x) === p[0]; })[0];
    var sd = (SKILLS[k] || []).filter(function (y) { return y.id === p[1]; })[0];
    if (sd) { bak[key] = sd.segments || null; sd.segments = FIX[key]; }
  });
  function runAll(mode) {
    AxisIn.reset(); AxisIn.set('segMode', mode);
    var out = {};
    FILES.forEach(function (item) {
      Mon.resetRun();
      var r = runSimulation(item.rows);
      var sum = 0, n = 0;
      (r.hits || []).forEach(function (h) { sum += h.dmg; n++; });
      out[item.f] = { n: n, sum: Math.round(sum * 1e6) / 1e6 };
    });
    return out;
  }
  var a = runAll(0), b = runAll(1);
  Object.keys(bak).forEach(function (key) {
    var p = key.split('.');
    var k = Object.keys(SKILLS).filter(function (x) { return chrCN(x) === p[0]; })[0];
    var sd = (SKILLS[k] || []).filter(function (y) { return y.id === p[1]; })[0];
    if (sd) sd.segments = bak[key];
  });
  AxisIn.reset();
  return JSON.stringify({ a: a, b: b });
})()`));

let diff = 0, same = 0, skipped = 0;
const bad = [];
for (const f of files) {
  const x = out.a[f], y = out.b[f];
  if (!x || !y) { skipped++; continue; }        // plan_* 预设方案卡不是轴行数组
  if (x.n !== y.n || Math.abs(x.sum - y.sum) > 1e-6) { diff++; bad.push(`${f}: segMode0 [${x.n}/${x.sum}] vs segMode1 [${y.n}/${y.sum}]`); }
  else same++;
}
console.log(`[seg-lazy] 卡 ${files.length} ｜ 逐位相同 ${same} ｜ 差异 ${diff} ｜ 跳过 ${skipped}（预设方案卡无 rows）`);
if (diff) { for (const b of bad.slice(0, 10)) console.log("  ✗ " + b); process.exit(1); }
console.log("[seg-lazy] ✓ segMode=1 对无 segPlan 的旧轴卡完全惰性（逐位相同）");