// _scripts\migrate-fingerprint.mjs —— 声明化迁移的「逐位等价」指纹工具（B0 · v362）
// ---------------------------------------------------------------------------
// 干什么：对指定角色，在同一轴、同一 seed 下分别用
//   legacy on （FEATURES.legacyRoleBranches[角色] = true  → 旧内联分支）
//   legacy off（                                          → data\机制-状态.js + window.Mech 解释器）
// 各跑一遍，取 hits[] 的 sid / dmg / mult / types / castTypes / buffs（含 buffIds）逐行比对，
// 判定阈值 |Δ| < 1e-9。差异 0 行 = 迁移是等价迁移，不是「顺手改了公式」。
//
// 用法（在项目根目录）：
//   node _scripts\migrate-fingerprint.mjs                  # 跑内置的全部样板角色（清宵/炽霞），有差异退出码 1
//   node _scripts\migrate-fingerprint.mjs 清宵              # 只跑一个角色
//   node _scripts\migrate-fingerprint.mjs 清宵 --legacy on  # 只打印 legacy on 的指纹（不比对）
//   node _scripts\migrate-fingerprint.mjs 清宵 --legacy off --json
//   node _scripts\migrate-fingerprint.mjs 清宵 --rows       # 差异为 0 也把每行指纹打出来（贴台账用）
//
// 指纹行格式（| 分隔，dmg/mult 保留 12 位小数）：
//   t|chr|sid|dmg|mult|types|castTypes|buffIds
// 角色汇总还给一个 8 位 FNV-1a 指纹，方便在 机制交流/26-声明化迁移台账.md 里留「迁移前后指纹」。
// ---------------------------------------------------------------------------
import { boot } from "./回归探针.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOL = 1e-9;   // 逐位判定阈值（26 号台账 §1 协议）

// ---------------------------------------------------------------- 轴定义
// 每个角色一条「能覆盖全部声明规则」的轴 + 要跑的链数。chain 会写进 ECHO_CONFIG。
const AXES = {
  清宵: {
    key: "qing",
    chains: [0, 1, 2, 3, 6],
    build: () => [
      ["1.0", "变1"], ["2.0", "e01"], ["3.0", "e11"], ["4.0", "z01"],
      ["5.0", "a01"], ["5.6", "a02"], ["6.4", "a03"], ["7.2", "a04"],
      ["8.0", "a11"], ["8.8", "a12"], ["9.6", "a13"], ["10.4", "a14"],
      ["11.2", "空1"], ["11.9", "空2"], ["12.6", "空3"], ["13.3", "空4"],
      ["14.0", "s01"], ["14.7", "s11"], ["16.0", "z01"], ["17.0", "z11"],
      ["18.0", "r1"], ["19.5", "谐1"], ["21.0", "a01"], ["22.0", "延1"],
      ["23.0", "z01"], ["24.0", "z11"], ["25.0", "q"],
    ],
  },
  炽霞: {
    key: "炽霞",          // ★ 她不在 CHARS 预设里（预设只有 11 个），ensureChar 按中文名注册
    chains: [0, 1, 3, 5, 6],
    build: () => [
      ["1.0", "变1"], ["2.0", "a1"], ["2.6", "a2"], ["3.2", "a3"], ["3.8", "a4"],
      ["4.6", "z1"], ["5.4", "z2"], ["6.2", "e01"], ["7.0", "e11"], ["7.8", "e21"],
      ["9.0", "空1"], ["10.0", "s1"], ["11.0", "e21"], ["12.0", "r1"],
      ["13.0", "谐1"], ["14.0", "q"], ["15.0", "延1"],
    ],
  },
  // ★ 锁暝（v363 B1）：协契那条要给「下一位登场角色」加 buff，单角色轴里没有「下一位」，
  //   所以轴里放一个 心（可响应同奏）当同伴：r01 拿同奏 → 心 变1 响应 → 同奏增益 1 层 → 延1 的协契生效。
  //   两侧（legacy on/off）跑的是同一条轴，心 没有声明 → 她那几行两边必然相同。
  锁暝: {
    key: "锁暝",
    chains: [0, 1, 2, 3, 4, 5, 6],
    rows: () => [
      [1.0, "锁暝", "变1"], [2.0, "锁暝", "e01"], [3.0, "锁暝", "a04"], [3.6, "锁暝", "a05"],
      [4.4, "锁暝", "a08"], [5.2, "锁暝", "e03"], [6.0, "锁暝", "e04"], [7.0, "锁暝", "a10"],
      [7.8, "锁暝", "a11"], [9.0, "锁暝", "r01"],
      [10.0, "心", "变1"],
      [11.0, "锁暝", "延1"], [12.0, "心", "a01"],
      [13.0, "锁暝", "a06"], [14.0, "锁暝", "变2"], [15.0, "锁暝", "r02"], [16.0, "锁暝", "a09"],
    ],
  },
};

// ---------------------------------------------------------------- 参数
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const arg = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const AS_JSON = flag("--json");
const SHOW_ROWS = flag("--rows");
const ONLY_LEGACY = arg("--legacy", null);   // "on" / "off" / null
const named = argv.filter((a) => !a.startsWith("--") && a !== ONLY_LEGACY);
const targets = named.length ? named : Object.keys(AXES);

// ---------------------------------------------------------------- 工具
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i) & 0xff;
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    h ^= (str.charCodeAt(i) >> 8) & 0xff;
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
const r12 = (v) => (typeof v === "number" ? v.toFixed(12) : String(v));
const j = (a) => (Array.isArray(a) ? a.join("/") : String(a == null ? "" : a));

// ---------------------------------------------------------------- 跑一遍
// 返回 { lines: [指纹行], rows: [{t,chr,sid,dmg,mult,types,castTypes,buffIds,buffs}], cum, err }
function runOnce(run, cn, key, chain, legacy) {
  const def = AXES[cn];
  const rawRows = def.rows
    ? def.rows()                                   // 多角色轴：[[t, chrKey, skill], ...]
    : def.build().map(([t, skill]) => [t, key, skill]);
  const axisJson = JSON.stringify(
    rawRows.map(([t, chr, skill]) => ({ t: Number(t), chr, skill, mult: null, times: 1, res: 0, note: "" }))
  );
  const out = run(`(function(){
    ensureChar(${JSON.stringify(key)});
    var cfg = ECHO_CONFIG[${JSON.stringify(key)}] = ECHO_CONFIG[${JSON.stringify(key)}] || {};
    cfg.chain = ${chain};
    FEATURES.legacyRoleBranches[${JSON.stringify(cn)}] = ${legacy ? "true" : "false"};
    var r = runSimulation(${axisJson}, null);
    return JSON.stringify({
      hits: r.hits.map(function(h){
        return {
          t: h.t, chr: h.chr, sid: h.sid, dmg: h.dmg, cum: h.cum, mult: h.mult,
          types: (h.detail && h.detail.types) || null,
          castTypes: (h.detail && h.detail.castTypes) || null,
          buffIds: (h.buffIds || []).slice().sort(),
          buffs: (h.buffs || []).slice().sort()
        };
      }),
      cum: r.cum,
      mech: r.mech ? Object.keys(r.mech) : []
    });
  })()`);
  const o = JSON.parse(out);
  o.rows = o.hits;
  o.lines = o.hits.map((h) => [r12(h.t), h.chr, h.sid, r12(h.dmg), r12(h.mult), j(h.types), j(h.castTypes), j(h.buffIds)].join("|")
    + "|" + j(h.buffs));
  return o;
}

// ---------------------------------------------------------------- 比对
function diffRows(a, b) {
  const diffs = [];
  if (a.rows.length !== b.rows.length) diffs.push({ what: "行数", on: a.rows.length, off: b.rows.length });
  const n = Math.min(a.rows.length, b.rows.length);
  for (let i = 0; i < n; i++) {
    const x = a.rows[i], y = b.rows[i];
    const bad = [];
    for (const k of ["t", "sid"]) if (String(x[k]) !== String(y[k])) bad.push(k + " " + x[k] + "→" + y[k]);
    for (const k of ["dmg", "cum", "mult"]) {
      const d = Number(y[k]) - Number(x[k]);
      if (!(Math.abs(d) < TOL)) bad.push(k + " Δ" + d + "（" + x[k] + "→" + y[k] + "）");
    }
    for (const k of ["types", "castTypes", "buffIds", "buffs"]) {
      if (j(x[k]) !== j(y[k])) bad.push(k + " [" + j(x[k]) + "]→[" + j(y[k]) + "]");
    }
    if (bad.length) diffs.push({ row: i + 1, t: x.t, sid: x.sid, bad });
  }
  if (Math.abs(Number(b.cum) - Number(a.cum)) >= TOL) diffs.push({ what: "累计", on: a.cum, off: b.cum });
  return diffs;
}

// ---------------------------------------------------------------- 主流程
const { run, errs } = await boot();
if (errs.length) {
  console.error("引擎启动失败：\n" + errs.join("\n"));
  process.exit(2);
}
const report = [];
let totalRows = 0, totalDiff = 0;

for (const cn of targets) {
  const def = AXES[cn];
  if (!def) { console.error("没有内置轴：" + cn + "（可选：" + Object.keys(AXES).join(" / ") + "）"); process.exit(2); }
  const per = [];
  for (const chain of def.chains) {
    let a = null, b = null;
    if (ONLY_LEGACY !== "on") b = runOnce(run, cn, def.key, chain, false);
    if (ONLY_LEGACY !== "off") a = runOnce(run, cn, def.key, chain, true);
    if (ONLY_LEGACY === "on") { per.push({ chain, rows: a.rows.length, fpOn: fnv1a(a.lines.join("\n")), rowsOn: a.rows, lines: a.lines }); continue; }
    if (ONLY_LEGACY === "off") { per.push({ chain, rows: b.rows.length, fpOff: fnv1a(b.lines.join("\n")), rowsOff: b.rows, lines: b.lines }); continue; }
    const diffs = diffRows(a, b);
    totalRows += Math.min(a.rows.length, b.rows.length);
    totalDiff += diffs.length;
    per.push({
      chain, rows: a.rows.length, diff: diffs.length, diffs,
      fpOn: fnv1a(a.lines.join("\n")), fpOff: fnv1a(b.lines.join("\n")),
      cumOn: a.cum, cumOff: b.cum, rowsOn: a.rows, rowsOff: b.rows, lines: a.lines,
    });
  }
  report.push({ chr: cn, per });
}

// ---------------------------------------------------------------- 输出
if (AS_JSON) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const r of report) {
    console.log("");
    console.log("=== migrate-fingerprint · " + r.chr + " ===");
    for (const p of r.per) {
      if (ONLY_LEGACY) {
        console.log("  链 " + p.chain + "：hit " + p.rows + " 行 ｜ 指纹 " + (p.fpOff || p.fpOn));
        if (SHOW_ROWS) for (const l of p.lines) console.log("    " + l);
        continue;
      }
      console.log("  链 " + p.chain + "：hit " + p.rows + " 行 ｜ 差异 " + p.diff + " 行 ｜ 累计 "
        + r12(p.cumOn) + " / " + r12(p.cumOff) + " ｜ 指纹 " + p.fpOn + (p.fpOn === p.fpOff ? " = " : " ≠ ") + p.fpOff);
      for (const d of p.diffs) {
        if (d.what) console.log("    ✗ " + d.what + "：" + d.on + " → " + d.off);
        else console.log("    ✗ 第 " + d.row + " 行 t=" + d.t + " " + d.sid + "：" + d.bad.join("；"));
      }
      if (SHOW_ROWS) for (const l of p.lines) console.log("    " + l);
    }
  }
  if (!ONLY_LEGACY) {
    console.log("");
    console.log("合计：命中 " + totalRows + " 行（阈值 |Δ| < " + TOL + "）｜差异 " + totalDiff + " 行");
    console.log(totalDiff === 0 ? "结论：逐位等价 ✅（legacy on = legacy off）" : "结论：不等价 ❌（按上面差异逐条查）");
  }
}
process.exit(!ONLY_LEGACY && totalDiff > 0 ? 1 : 0);
