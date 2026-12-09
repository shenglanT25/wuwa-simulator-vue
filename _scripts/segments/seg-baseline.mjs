// 段模式基准（阶段 6）：把「段执行」的数值钉在**可复跑**的基准上。
//
// 为什么不是 `_scripts\baseline\rotations\*.json` 那种静态轴卡：
//   静态卡的期望值来自「一次真实运行」，而生产 4 条段表全是 `pending-video`（三重闸不满足）⇒
//   静态卡只会走旧聚合路径，做成「段模式基准卡」就是**假闸**（D205：判据恒真）。
//   所以这里用**注入式 fixture**（`_scripts\segments\fixtures\*.json`，明确 `_fixture:true`）：
//   脚本在 boot 后把 fixture 段表挂到内存技能对象上、跑固定轴、与 `seg-baseline.expect.json` 逐位比对。
//   fixture 永不写入 `data\角色-技能.js`（这是本文件与生产数据的硬边界）。
//
// 用法：
//   node _scripts\segments\seg-baseline.mjs            # 核对（默认）
//   node _scripts\segments\seg-baseline.mjs --update   # 重写期望档（改引擎后必须人工 review 差异）
//   node _scripts\segments\seg-baseline.mjs --verbose  # 打印每条读数
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { boot } from "../回归探针.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, "..", "..");
const FIX = path.join(HERE, "fixtures");
const EXPECT = path.join(HERE, "seg-baseline.expect.json");
const args = process.argv.slice(2);
const UPDATE = args.includes("--update");
const VERBOSE = args.includes("--verbose");

const fixture = (name) => {
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, name), "utf8"));
  // fixture 文件是「包装层」：`{_fixture, source, note, character, code, hitsCount, coopSegments, segments:{…}}`；
  // 注入引擎的必须只是里面的 `segments` 本体（包装层永不出现在数据里）。
  const seg = raw && raw.segments ? raw.segments : raw;
  if (!seg || !Array.isArray(seg.steps)) throw new Error(`fixture ${name} 缺 segments.steps`);
  if (!raw._fixture) throw new Error(`fixture ${name} 没有 _fixture:true（不能当生产数据用）`);
  return seg;
};

// 每条用例的**手算依据**（审查 P2：期望档不能只是「记录现状」，必须能独立复算）。
const WHY = {
  "fx.r11.off": "默认关 ⇒ 1 条聚合：198.81+795.24 = 994.05",
  "fx.r11.on": "段模式：动作起点 994.05/0 伤 + 段0 198.81@(14/60) + 段1 795.24@(58/60)；Σ段 == 聚合",
  "fx.r11.gateOff": "有 segPlan 但 segMode=0 ⇒ 三重闸第一道不过 ⇒ 与 off 逐位相同",
  "fx.r11.only1": "only:[1] ⇒ 只打段1（795.24）@ 段1 的 damageFrame 58 帧 = 1.966667",
  "fx.r11.cancel0": "cancelAfter:0 ⇒ 只留段0（198.81）@ 1.233333；资源倍率已扣不返还（res=0 时无影响）",
  "fx.r11.res3": "res=3 ⇒ 段1 = 795.24 + 3×795.24 = 3180.96（整技能只加一次，落在末段）",
  "fx.r11.skipAll": "skip:[0,1] ⇒ 一段不落地 ⇒ **0 伤**（不回落聚合：回落等于把「全不选」变成「全打」）",
  "fx.r11.onlyWins": "only:[0] + skip:[1] ⇒ only 优先 ⇒ 1 段（198.81）",
  "fx.r11.cancelLast": "cancelAfter:1 = 末段之后取消 ⇒ 不截断 ⇒ 2 段",
  "fx.r11.onlyBeatsCancel": "only:[1] + cancelAfter:0 ⇒ only 优先 ⇒ 1 段（795.24@1.966667）",
  "fx.r11.onlyOob": "only:[5] 越界（一个合法下标都没有）⇒ **0 伤**（不回落聚合：回落等于把「选错了」变成「全打」）",
  "fx.r11.onlyPartial": "only:[0,9]：9 越界被过滤、0 合法 ⇒ 只打段 0（198.81@1.233333）；不得因含越界项就整条当空计划",
  "fx.r11.onlyNull": "only:[null]：`Number(null)===0` 会静默打段 0 ⇒ 类型门（只认 number）后落成空计划：**0 伤**、0 段",
  "fx.r11.cancelEmpty": "cancelAfter:\"\"：`Number(\"\")===0` 会截断到第 1 段 ⇒ 空串当「没填」⇒ 全程 2 段（198.81@1.233333 + 795.24@1.966667）",
  "fx.r11.lingerNone": "mode:none ⇒ 窗口 0 ⇒ 只有 damageFrame=0 的段能落地（fixture 段0 是 14 帧）⇒ 0 段",
  "fx.r11.linger30": "lingerFrames:30 ⇒ 窗口 1.5s ⇒ 段0（1.2333）落地、段1（1.9667）截断",
  "fx.r21.on": "千咲 r21 hits=[51.54,206.13]，resPerPoint=2.59；res=2 ⇒ 末段 = 206.13 + 2×2.59 = 211.31（整技能只加一次）",
  "fx.r21.off": "默认关 ⇒ 聚合 262.85",
  "fx.z13.on": "赞妮 z13 两段 135.2@1.3 / 262.43@2.1",
  "fx.b11.on": "坎特蕾拉 变11 四段，前 3 段协同（@1.1333/1.5/1.9），末段 118.3@2.5333",
  "fx.b11.off": "默认关走**旧拆段路径**（coopSegments 非空）⇒ 4 段、无动作起点行",
};

// 每条用例 = 一次「注入 → 跑 → 读数」。`key` 是期望档里的键。
const CASES = [
  { key: "fx.r11.off", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 0, res: 0, plan: null },
  { key: "fx.r11.on", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: {} },
  // 「有 segPlan 但总闸关」必须是**聚合 1 条** —— 这条专门守三重闸的第一道（摘闸即红）
  { key: "fx.r11.gateOff", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 0, res: 0, plan: {} },
  { key: "fx.r11.only1", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [1] } },
  { key: "fx.r11.cancel0", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { cancelAfter: 0 } },
  // 边界三件：跳过全部（退化聚合）/ only 与 skip 同时给（only 优先）/ cancelAfter 指最后一段（不截断）
  { key: "fx.r11.skipAll", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { skip: [0, 1] } },
  { key: "fx.r11.onlyWins", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [0], skip: [1] } },
  { key: "fx.r11.cancelLast", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { cancelAfter: 1 } },
  // only 与 cancelAfter 同存 ⇒ **only 优先**（不能退化成整技能聚合）
  { key: "fx.r11.onlyBeatsCancel", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [1], cancelAfter: 0 } },
  // ★ 审查第二轮：`only` 越界（选了一个不存在的段）⇒ **0 伤**（不得静默变成「全打」）
  { key: "fx.r11.onlyOob", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [5] } },
  // ★ 一半合法（only:[0,9]）⇒ 只打段 0（不能因「含越界项」就误判成空计划）
  { key: "fx.r11.onlyPartial", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [0, 9] } },
  // ★ 审查三轮 1：`only:[null]` —— `Number(null)===0` 会静默打段 0 ⇒ 类型门后必须落成空计划（0 伤）
  { key: "fx.r11.onlyNull", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { only: [null] } },
  // ★ 审查三轮 2：`cancelAfter:""` —— `Number("")===0` 会截断到第 1 段 ⇒ 必须当「没填」（全程 2 段）
  { key: "fx.r11.cancelEmpty", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: { cancelAfter: "" } },
  { key: "fx.r11.res3", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 3, plan: {} },
  { key: "fx.r11.lingerNone", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: {}, sw: { mode: "none" } },
  { key: "fx.r11.linger30", chr: "绯雪", skill: "r11", seg: "绯雪.r11.json", segMode: 1, res: 0, plan: {}, sw: { mode: "frames", lingerFrames: 30 } },
  { key: "fx.r21.on", chr: "千咲", skill: "r21", seg: "千咲.r21.json", segMode: 1, res: 2, plan: {} },
  { key: "fx.r21.off", chr: "千咲", skill: "r21", seg: "千咲.r21.json", segMode: 0, res: 2, plan: null },
  { key: "fx.z13.on", chr: "赞妮", skill: "z13", seg: "赞妮.z13.json", segMode: 1, res: 0, plan: {} },
  { key: "fx.b11.on", chr: "坎特蕾拉", skill: "变11", seg: "坎特蕾拉.变11.json", segMode: 1, res: 0, plan: {} },
  { key: "fx.b11.off", chr: "坎特蕾拉", skill: "变11", seg: "坎特蕾拉.变11.json", segMode: 0, res: 0, plan: null },
];

const { run, errs } = await boot();
if (errs && errs.length) { console.log("BOOT ERR", errs.slice(0, 3)); process.exit(1); }

// 一次 boot 内跑完全部用例：每个用例都重置 AxisIn / Mon，并还原 fixture（幂等）。
const payload = CASES.map((c) => ({
  key: c.key, chr: c.chr, skill: c.skill, segMode: c.segMode, res: c.res, plan: c.plan, sw: c.sw || null,
  seg: fixture(c.seg),
}));
const actual = JSON.parse(run(`(function(){
  var CASES = ${JSON.stringify(payload)};
  var out = {};
  CASES.forEach(function (c) {
    ensureChar(c.chr);
    var k = Object.keys(SKILLS).filter(function (x) { return chrCN(x) === c.chr; })[0];
    var sd = (SKILLS[k] || []).filter(function (y) { return y.id === c.skill; })[0];
    if (!sd) { out[c.key] = { err: "skill not found" }; return; }
    if (window.__segBak === undefined) window.__segBak = {};
    var bk = "$" + c.chr + "." + c.skill;
    if (window.__segBak[bk] === undefined) window.__segBak[bk] = { seg: sd.segments || null };
    sd.segments = c.seg;
    AxisIn.reset(); AxisIn.set("segMode", c.segMode);
    Mon.resetRun();
    var row = { t: 1, chr: c.chr, skill: c.skill, mult: null, times: 1, res: c.res, note: "" };
    if (c.plan) row.segPlan = c.plan;
    if (c.sw) row.switchPolicy = c.sw;
    var r = runSimulation([row]);
    var hs = (r.hits || []).filter(function (h) { return h.sid === c.skill; }).map(function (h) {
      return { mult: Math.round(h.mult * 1e6) / 1e6, dmg: Math.round(h.dmg * 1e6) / 1e6,
        t: h.t, hitT: (h.hitT === undefined ? null : h.hitT),
        seg: (h.segmentIndex === undefined ? null : h.segmentIndex),
        act: !!h.segAction, coop: !!h.coop,
        planned: (h.plannedEndFrame === undefined ? null : h.plannedEndFrame),
        actual: (h.actualEndFrame === undefined ? null : h.actualEndFrame),
        early: (h.endedEarly === undefined ? null : !!h.endedEarly) };
    });
    sd.segments = window.__segBak[bk].seg;
    out[c.key] = { n: hs.length, hits: hs, hg: (r.hg ? Math.round(r.hg.peak * 1e6) / 1e6 : null) };
  });
  AxisIn.reset();
  return JSON.stringify(out);
})()`));

const expect = fs.existsSync(EXPECT) ? JSON.parse(fs.readFileSync(EXPECT, "utf8")) : null;
let fail = 0, pass = 0;
const bad = [];
for (const c of CASES) {
  const a = actual[c.key];
  if (VERBOSE) console.log(c.key, JSON.stringify(a));
  if (!a || a.err) { bad.push(`${c.key}: ${a ? a.err : "missing"}`); fail++; continue; }
  if (!expect) continue;
  const e = expect[c.key];
  if (!e) { bad.push(`${c.key}: 期望档缺键`); fail++; continue; }
  // 比对时**只比读数**（`why` 是手算依据，不参与逐位对比）
  const eo = JSON.stringify({ n: e.n, hits: e.hits, hg: e.hg });
  const ao = JSON.stringify({ n: a.n, hits: a.hits, hg: a.hg });
  if (eo !== ao) { bad.push(`${c.key}: 读数变了\n    expect ${eo}\n    actual ${ao}`); fail++; } else pass++;
}
if (UPDATE) {
  // 期望档 = 引擎读数 + **手算依据**（审查 P2：没有 `why` 的 key 不许新增）
  const missingWhy = CASES.filter((c) => !WHY[c.key]);
  if (missingWhy.length) {
    console.log(`[seg-baseline] 拒绝 --update：这些用例没有手算依据（WHY）：${missingWhy.map((c) => c.key).join(", ")}`);
    process.exit(2);
  }
  const out = {};
  for (const c of CASES) out[c.key] = Object.assign({ why: WHY[c.key] }, actual[c.key]);
  fs.writeFileSync(EXPECT, JSON.stringify(out, null, 1) + "\n", "utf8");
  console.log(`[seg-baseline] 已重写期望档 ${path.relative(WS, EXPECT)}（${CASES.length} 条，全部带 why）`);
  process.exit(0);
}
if (!expect) { console.log("[seg-baseline] 没有期望档，先用 --update 生成"); process.exit(2); }
console.log(`[seg-baseline] 用例 ${CASES.length} ｜ 通过 ${pass} ｜ 失败 ${fail}`);
if (fail) { for (const b of bad) console.log("  ✗ " + b); process.exit(1); }
console.log("[seg-baseline] ✓ 全部逐位一致");