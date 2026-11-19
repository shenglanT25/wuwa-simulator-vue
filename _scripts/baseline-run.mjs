// _scripts/baseline-run.mjs —— 角色基准「跑测器」（只读，不写基准数字）
// ---------------------------------------------------------------------------
// 用法（在项目根）：
//   node _scripts/baseline-run.mjs                     # 全量跑：PASS / 哪张卡差多少；有漂移退出码 1
//   node _scripts/baseline-run.mjs --chars=清宵         # 只跑某几个角色
//   node _scripts/baseline-run.mjs --verbose           # 逐条打印（默认只打汇总 + 失败项）
//   node _scripts/baseline-run.mjs --level=verified     # 只把 verified（人工核过）的漂移算失败
//   node _scripts/baseline-run.mjs --selftest           # 只跑「反向自证」：故意改坏一张卡，必须被抓到
//   node _scripts/baseline-run.mjs --json               # 额外把结果写 baseline/report/latest.json（默认就写）
//
// 三道闸（与 33 号设计 §3.4 对应）：
//   闸1 结构校验 —— 每张卡字段齐全、角色/技能/套装/武器名都存在、无 NaN/Infinity、单技能卡覆盖 0/1/3/6 链
//   闸2 反向自证 —— 把每类卡各改坏一处，比较器必须报 FAIL（本脚本末尾自动跑；--selftest 只跑这一段）
//   闸3 人工抽查 —— verified 卡变化即「权威漂移」（退出码 1），pending 卡变化即「未核基准变化」
//
// 三态口径（`verified` 字段）：
//   verified = 人工/公式核过 → 任何变化都是回归警报，禁止自动重锁
//   pending  = 机器从当前实现生成，没人核过 → 允许重锁，但必须先在本脚本看到 diff 并写进报告
//   exempt   = 确认不适用（必须写 reason）→ 不比对数值
import fs from "node:fs";
import path from "node:path";
import {
  openEngine, readJson, writeJson, ensureDirs, sha256File, sha256Text, gitHead,
  CARDS_DIR, ROT_DIR, BASE_DIR, REPORT_DIR, WS, CHAIN_ASSERT, eq3
} from "./baseline/core.mjs";

const argv = process.argv.slice(2);
const arg = (k, d = null) => {
  const hit = argv.find((a) => a.startsWith("--" + k + "="));
  return hit ? hit.slice(k.length + 3) : d;
};
const flag = (k) => argv.includes("--" + k);
const ONLY = (arg("chars") || "").split(",").filter(Boolean);
const LEVEL = arg("level", "all");          // all | verified
const VERBOSE = flag("verbose");
const SELFTEST_ONLY = flag("selftest");
const t0 = Date.now();

// ============================================================
// 0. 载入基准
// ============================================================
ensureDirs();
const manifest = readJson(path.join(BASE_DIR, "manifest.json"));
if (!manifest) fail("找不到 _scripts/baseline/manifest.json，先跑 node _scripts/baseline-gen.mjs");
const cardFiles = fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith(".json")).sort();
const cards = cardFiles.map((f) => readJson(path.join(CARDS_DIR, f))).filter(Boolean)
  .filter((c) => !ONLY.length || ONLY.includes(c.chr));
const rotFiles = fs.readdirSync(ROT_DIR).filter((f) => f.endsWith(".json")).sort();
const rotations = rotFiles.map((f) => readJson(path.join(ROT_DIR, f))).filter(Boolean);
const roleRots = rotations.filter((r) => r.chr && (!ONLY.length || ONLY.includes(r.chr)));
const planRots = rotations.filter((r) => r.plan);

const results = { panel: [], case: [], comp: [], unit: [], rotation: [], plan: [] };
const warnings = [];
const structural = [];

// ============================================================
// 1. 闸1：结构校验（不进引擎的静态检查）
// ============================================================
function need(cond, cardId, msg) { if (!cond) structural.push({ card: cardId, msg }); }

for (const c of cards) {
  const id = `panel/${c.chr}`;
  need(c.schema === "ww-baseline/1", id, "schema 缺失/不符");
  need(!!c.chr && !!c.key && !!c.elem, id, "chr/key/elem 缺失");
  need(!!c.panel && !!c.panel.spec && Array.isArray(c.panel.spec.slots), id, "panel.spec.slots 缺失");
  need((c.panel.spec.slots || []).length === 5, id, "面板槽位不是 5 个");
  need(["pending", "verified", "exempt"].includes(c.panel.verified), id, "panel.verified 取值非法");
  for (const [k, v] of Object.entries(c.panel.expect || {})) {
    need(typeof v === "number" && Number.isFinite(v), id, `panel.expect.${k} 非有限数`);
  }
  need((c.panel.expect || {}).whiteAtk > 0, id, "whiteAtk = 0（角色没注册 / 面板没装上）");
  need((c.panel.expect || {}).atkPct > 0, id, "atkPct = 0（主词条没进乘区）");
  for (const cs of c.cases || []) {
    need(!!cs.skill && !!cs.skillType && typeof cs.mult === "number", cs.id, "skill/skillType/mult 缺失");
    const chains = (cs.rows || []).map((r) => r.chain);
    for (const c0 of CHAIN_ASSERT) need(chains.includes(c0), cs.id, `缺链 ${c0} 的断言行`);
    // ★ v385：`expectZero` —— 语义就是 0 伤害的技能卡（相里要 延1：原文延奏自身无伤害，伤害由跨角色追击产生）
    need(cs.expectZero
      ? (cs.rows || []).every((r) => Number.isFinite(r.dmg) && r.dmg === 0)
      : (cs.rows || []).every((r) => Number.isFinite(r.dmg) && r.dmg > 0),
      cs.id, cs.expectZero ? "声明了 expectZero 却出现非 0 伤害" : "存在 0/NaN/负值伤害（如语义就是 0 需显式 expectZero）");
    need(typeof cs.chainSensitive === "boolean", cs.id, "chainSensitive 缺失");
    need(cs.deterministic === true, cs.id, "生成时两次跑结果不一致（确定性探针未通过）");
  }
  for (const cp of c.comps || []) {
    need(Array.isArray(cp.axis) && cp.axis.length > 0, cp.id, "axis 为空");
    need(Array.isArray(cp.soloAxis) && cp.soloAxis.length > 0, cp.id, "soloAxis 为空");
    need(cp.expect && Number.isFinite(cp.expect.ratio), cp.id, "expect.ratio 缺失");
    need((cp.panels || []).length >= 1, cp.id, "panels 为空");
  }
  for (const u of c.units || []) {
    need(u.compare === "ratio", u.id, "unit 卡必须 compare=ratio");
    need(u.expect && Number.isFinite(u.expect.formulaValue), u.id, "formulaValue 缺失");
    need(!!u.basis && Number.isFinite(u.basis.cr) && Number.isFinite(u.basis.cd), u.id, "basis.cr/cd 缺失");
  }
  for (const ex of c.exempt || []) need(!!ex.reason && ex.reason.length > 10, ex.id, "exempt 必须写 reason");
}
for (const r of roleRots) {
  need(Array.isArray(r.rows) && r.rows.length >= 3, r.id, "输出轴至少 3 步");
  need(Number.isFinite(r.expect && r.expect.cum), r.id, "expect.cum 缺失");
  need((r.expect.hits || []).length === r.expect.hitCount, r.id, "hits 行数与 hitCount 不符");
}
if (structural.length) {
  console.log("【闸1 · 结构校验】✗ " + structural.length + " 处问题");
  for (const s of structural) console.log("   ✗ " + s.card + " —— " + s.msg);
} else {
  console.log(`【闸1 · 结构校验】✓ ${cards.length} 张角色卡 / ${roleRots.length} 条输出轴 / ${planRots.length} 条预设方案卡：字段齐全、名字都存在、无 NaN、单技能卡覆盖 0/1/3/6 链`);
}

// ============================================================
// 2. 跑测
// ============================================================
const eng = await openEngine();
const sameChr = (a, b) => a === b || String(a) === String(b);
const num = (a, b, tol = 1e-4) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-12;
const fmt = (x) => (typeof x === "number" ? x.toFixed(3) : String(x));

// 链声明表：BUFFS 里 chain>0 且点名了某技能 → 该技能「理论上该链敏感」
const chainDecl = JSON.parse(eng.run(`JSON.stringify((function(){
  var o = {};
  BUFFS.forEach(function(b){
    if (!b.chain) return;
    var list = [].concat(b.onlySkills || [], b.skills || []);
    list.forEach(function(c){
      var cn = chrCN(b.chr);
      (o[cn] = o[cn] || {})[c] = Math.max(o[cn][c] || 0, b.chain);
    });
  });
  return o;
})())`));

function record(kind, entry) {
  results[kind].push(entry);
  return entry;
}

if (!SELFTEST_ONLY) {
  for (const c of cards) {
    const cp = c.panel;
    // ---- 面板卡 ----
    {
      eng.installPanels([cp.spec]);
      const got = eng.panelNumbers(c.key, c.elem);
      const diffs = [];
      for (const [k, want] of Object.entries(cp.expect)) {
        if (k === "critTotal" || k === "cdmTotal") continue;
        if (!num(got[k], want)) diffs.push(`${k} ${want} → ${got[k]}`);
      }
      const sb = Object.entries(cp.skillByType || {});
      for (const [t, want] of sb) {
        const v = eng.panelNumbers(c.key, c.elem, [t]).skillByType[t];
        if (!num(v, want)) diffs.push(`skillByType[${t}] ${want} → ${v}`);
      }
      const critTotal = +(got.crit + 0.05).toFixed(4);
      if (!num(critTotal, cp.expect.critTotal)) diffs.push(`critTotal ${cp.expect.critTotal} → ${critTotal}`);
      record("panel", { id: `panel/${c.chr}`, state: cp.verified, ok: diffs.length === 0, diffs, detail: "" });
    }
    // ---- 单技能卡 ----
    for (const cs of c.cases) {
      const diffs = [];
      for (const row of cs.rows) {
        eng.installPanels([cp.spec]);
        // ★ v392：带条件门的卡按卡上记的 cond 复跑（否则门关着，数字与生成时不一致）
        // ★ v406：带状态门的卡按卡上记的 seed 复跑（轴行附加字段 → initFromAxis 读成资源初值）
        const extra = Object.assign({}, cs.cond ? { cond: cs.cond } : {}, cs.seed || {});
        const got = eng.runSkill(c.key, cs.skill, row.chain, Object.keys(extra).length ? extra : null);
        if (!eq3(got.dmg, row.dmg)) diffs.push(`c${row.chain} 期望 ${fmt(row.dmg)} 实际 ${fmt(got.dmg)}（差 ${fmt(got.dmg - row.dmg)} / ${pct(got.dmg - row.dmg, row.dmg)}）`);
        else if (got.hits !== row.hits) diffs.push(`c${row.chain} 命中行数 ${row.hits} → ${got.hits}（少一条 = 机制丢了）`);
        else {
          for (let i = 0; i < row.parts.length; i++) {
            const a = got.parts[i], b = row.parts[i];
            if (!a || a.idx !== b.idx || !eq3(a.dmg, b.dmg)) { diffs.push(`c${row.chain} 第 ${b.idx} 命中行 ${fmt(b.dmg)} → ${a ? fmt(a.dmg) : "缺失"}`); break; }
          }
        }
      }
      // 闸1 补充：链不敏感、但数据里有 chain>0 的条目点名了该技能 → 疑似机制没接（真缺陷）
      //   ★ v385：`expectZero` 的卡（语义就是 0 伤害，如相里要 延1 = 延奏自身无伤害、倍率走跨角色追击）
      //   不适用这条启发式 —— 它的链加成（C5 +222%）落在追击那一击上，由 test-engine C275 守。
      //   ★ v386 B10：`cs.chainWindow` 的卡（链加成靠「先触发再窗口」，如鉴心 C4）单行必然 7 链同值 → 放行
      if (!cs.chainSensitive && !cs.expectZero && !cs.chainWindow) {
        const need = (chainDecl[c.chr] || {})[cs.skill];
        if (need) diffs.push(`链不敏感（7 链同值），但 BUFFS 里有 chain≥${need} 的条目点名了 ${cs.skill} → 疑似链机制没接（真缺陷，不是面板问题）`);
      }
      record("case", {
        id: cs.id, state: cs.verified, ok: diffs.length === 0, diffs,
        detail: (cs.chainSensitive ? "链敏感" : "链不敏感（7 链同值）") + (cs.cond ? "｜条件门已填 " + JSON.stringify(cs.cond) : "")
      });
    }
    // ---- 对比卡（维度②③） ----
    for (const cmp of c.comps) {
      const diffs = [];
      eng.installPanels(cmp.panels.map((p) => p.spec));
      for (const [k, v] of Object.entries(cmp.chains || {})) eng.setChain(k, v);
      const pick = (res) => res.hits.filter((h) => h.sid === cmp.targetSkill && sameChr(h.chr, cmp.target));
      const full = (r) => ({ ...r, mult: null, times: 1, res: r.res || 0, note: r.note || "" });
      const w = sum(pick(eng.runAxis(cmp.axis.map(full))));
      const s = sum(pick(eng.runAxis(cmp.soloAxis.map(full))));
      if (!eq3(w.dmg, cmp.expect.targetDmg)) diffs.push(`吃/中 伤害 ${fmt(cmp.expect.targetDmg)} → ${fmt(w.dmg)}`);
      if (!eq3(s.dmg, cmp.expect.soloDmg)) diffs.push(`对照 伤害 ${fmt(cmp.expect.soloDmg)} → ${fmt(s.dmg)}`);
      if (w.hits !== cmp.expect.targetHits) diffs.push(`命中行数 ${cmp.expect.targetHits} → ${w.hits}`);
      const ratio = s.dmg ? +(w.dmg / s.dmg).toFixed(9) : null;
      const ratioTxt = `×${ratio == null ? "—" : ratio.toFixed(6)}`;
      if (cmp.expect.compare === "ratio-exact") {
        if (ratio == null || Math.abs(ratio - cmp.expect.expectExact) > 1e-9) diffs.push(`比值必须精确为 ×${cmp.expect.expectExact}，实际 ${ratioTxt}`);
      } else if (cmp.expect.expectRange) {
        const [lo, hi] = cmp.expect.expectRange;
        if (ratio == null || ratio < lo || ratio > hi) diffs.push(`比值 ${ratioTxt} 掉出人工区间 [${lo}, ${hi}]`);
      }
      record("comp", { id: cmp.id, state: cmp.verified, ok: diffs.length === 0, diffs, detail: ratioTxt });
    }
    // ---- 注入卡（维度④） ----
    for (const u of c.units) {
      const diffs = [];
      eng.installBare([c.key]);
      const base = eng.hitDirect(c.key, u.skill, []);
      const inj = eng.hitDirect(c.key, u.skill, [{ id: u.inject.id, name: "注入·" + u.inject.label, zone: u.inject.zone, value: u.inject.value }]);
      const ratio = +(inj.dmg / base.dmg).toFixed(9);
      if (!(inj.applied || []).includes(u.inject.id)) diffs.push(`注入条目没被命中消费（appliedBuffIds 里没有 ${u.inject.id} → 乘区没接线）`);
      if (Math.abs(ratio - u.expect.formulaValue) > 1e-9) diffs.push(`比值 ${ratio.toFixed(9)} ≠ 公式 ${u.expect.formulaValue.toFixed(9)}（${u.expect.formula}）`);
      // 基座自检：双爆/防御常数变了就说明口径漂了
      if (Math.abs(base.critExp - u.expect.base.critExp) > 1e-6) diffs.push(`基准 critExp ${u.expect.base.critExp} → ${base.critExp.toFixed(6)}（双爆基座变了）`);
      if (Math.abs(base.defF - u.expect.base.defF) > 1e-6) diffs.push(`基准 defF ${u.expect.base.defF} → ${base.defF.toFixed(6)}（防御基座变了）`);
      record("unit", { id: u.id, state: u.verified, ok: diffs.length === 0, diffs, detail: `×${ratio.toFixed(6)}（公式 ${u.expect.formulaValue.toFixed(6)}）` });
    }
    // ---- exempt 卡：不比对数值，但要求 reason 存在（闸1 已查），这里只登记 ----
    for (const ex of c.exempt || []) record("unit", { id: ex.id, state: "exempt", ok: true, diffs: [], detail: "不适用（已写 reason）" });
  }

  // ---- 输出轴卡 ----
  for (const r of roleRots) {
    const diffs = [];
    eng.installPanels(r.panels.map((p) => p.spec));
    eng.setChain(r.key, r.chain);
    const res = eng.runAxis(r.rows.map((x) => ({ ...x, mult: null, times: 1, res: x.res || 0, note: x.note || "" })));
    const cum = Math.round(res.cum);
    if (cum !== r.expect.cum) diffs.push(`整轴累计 期望 ${r.expect.cum} 实际 ${cum}（差 ${cum - r.expect.cum} / ${pct(cum - r.expect.cum, r.expect.cum)}）`);
    // ★ v424 批 5-2（A5 · 97 号 §A5）：整轴**效应伤害**也要比 —— 有些机制只落在效应侧
    //   （心的「踏月归心最后一段主动结算【电磁效应】」= 0 链 35% / 1 链起 42%），直伤（cum）一位不动，
    //   差别全在 `effTotal`。不比它的话，这条 35% 死了也没人发现（860 张卡 + 两条基线都看不出来）。
    if (r.expect.effTotal != null && !eq3((res.effTotal || 0), r.expect.effTotal)) {
      diffs.push(`整轴效应伤害 期望 ${fmt(r.expect.effTotal)} 实际 ${fmt(res.effTotal || 0)}（差 ${fmt((res.effTotal || 0) - r.expect.effTotal)}）`);
    }
    if (res.hits.length !== r.expect.hitCount) diffs.push(`命中行数 ${r.expect.hitCount} → ${res.hits.length}`);
    else {
      for (let i = 0; i < r.expect.hits.length; i++) {
        const a = res.hits[i], b = r.expect.hits[i];
        if (a.sid !== b.sid || !eq3(a.dmg, b.dmg)) { diffs.push(`第 ${i + 1} 行 ${b.sid} ${fmt(b.dmg)} → ${a.sid} ${fmt(a.dmg)}`); break; }
      }
    }
    record("rotation", { id: r.id, state: r.verified, ok: diffs.length === 0, diffs, detail: `${cum}（链 ${r.chain}）` });
  }

  // ---- 预设方案卡（只读镜像 C5） ----
  for (const p of planRots) {
    const diffs = [];
    const r = eng.planKpi(p.plan);
    if (r.kpi !== p.expect.kpi) diffs.push(`KPI 期望 ${p.expect.kpi} 实际 ${r.kpi}（差 ${r.kpi - p.expect.kpi}）`);
    record("plan", { id: p.id, state: p.verified, ok: diffs.length === 0, diffs, detail: String(r.kpi) });
  }
}

// ============================================================
// 3. 闸2：反向自证（故意改坏一张卡，比较器必须报 FAIL）
// ============================================================
const selftest = [];
function tamperCase(card) {
  const copy = JSON.parse(JSON.stringify(card));
  copy.cases[0].rows[1].dmg = +(copy.cases[0].rows[1].dmg * 1.01).toFixed(3);
  return copy;
}
function tamperPanel(card) {
  const copy = JSON.parse(JSON.stringify(card));
  copy.panel.expect.atkPct = +(copy.panel.expect.atkPct * 1.001).toFixed(4);
  return copy;
}
function tamperComp(card) {
  const copy = JSON.parse(JSON.stringify(card));
  const c0 = copy.comps.find((x) => x.expect.compare === "ratio-exact") || copy.comps[0];
  c0.expect.targetDmg = +(c0.expect.targetDmg * 1.01).toFixed(3);
  return copy;
}
function tamperUnit(card) {
  const copy = JSON.parse(JSON.stringify(card));
  copy.units[0].expect.formulaValue = +(copy.units[0].expect.formulaValue * 1.01).toFixed(9);
  return copy;
}
function tamperRotation(rot) {
  const copy = JSON.parse(JSON.stringify(rot));
  copy.expect.cum = copy.expect.cum + 1;
  return copy;
}

async function verifyCardDetected(card, tamperFn, label) {
  const bad = tamperFn(card);
  const engX = eng;   // 复用同一个引擎（installPanels 每次都会 restore，状态干净），省 5 次 boot
  const cp = bad.panel;
  let ok = false, how = "";
  if (label === "panel") {
    engX.installPanels([cp.spec]);
    const got = engX.panelNumbers(bad.key, bad.elem);
    ok = !num(got.atkPct, cp.expect.atkPct);
    how = `atkPct 期望 ${cp.expect.atkPct} vs 实际 ${got.atkPct.toFixed(4)}`;
  } else if (label === "case") {
    engX.installPanels([cp.spec]);
    const cs = bad.cases[0], row = cs.rows[1];
    const got = engX.runSkill(bad.key, cs.skill, row.chain, cs.cond ? { cond: cs.cond } : null);
    ok = !eq3(got.dmg, row.dmg);
    how = `c${row.chain} 期望 ${row.dmg} vs 实际 ${got.dmg.toFixed(3)}`;
  } else if (label === "comp") {
    const cmp = bad.comps.find((x) => x.expect.compare === "ratio-exact") || bad.comps[0];
    engX.installPanels(cmp.panels.map((p) => p.spec));
    for (const [k, v] of Object.entries(cmp.chains || {})) engX.setChain(k, v);
    const full = (r) => ({ ...r, mult: null, times: 1, res: r.res || 0, note: r.note || "" });
    const w = sum(engX.runAxis(cmp.axis.map(full)).hits.filter((h) => h.sid === cmp.targetSkill));
    ok = !eq3(w.dmg, cmp.expect.targetDmg);
    how = `期望 ${cmp.expect.targetDmg} vs 实际 ${w.dmg.toFixed(3)}`;
  } else if (label === "unit") {
    engX.installBare([bad.key]);
    const base = engX.hitDirect(bad.key, bad.units[0].skill, []);
    const inj = engX.hitDirect(bad.key, bad.units[0].skill, [{ id: bad.units[0].inject.id, name: "注入", zone: bad.units[0].inject.zone, value: bad.units[0].inject.value }]);
    const ratio = +(inj.dmg / base.dmg).toFixed(9);
    ok = Math.abs(ratio - bad.units[0].expect.formulaValue) > 1e-9;
    how = `公式 ${bad.units[0].expect.formulaValue} vs 实测 ${ratio}`;
  } else if (label === "rotation") {
    engX.installPanels(bad.panels.map((p) => p.spec));
    engX.setChain(bad.key, bad.chain);
    const res = engX.runAxis(bad.rows.map((x) => ({ ...x, mult: null, times: 1, res: x.res || 0, note: "" })));
    ok = Math.round(res.cum) !== bad.expect.cum;
    how = `期望 ${bad.expect.cum} vs 实际 ${Math.round(res.cum)}`;
  }
  selftest.push({ kind: label, card: card.chr || card.id, detected: ok, how });
  return ok;
}

if (cards.length && roleRots.length) {
  await verifyCardDetected(cards[0], tamperPanel, "panel");
  await verifyCardDetected(cards[0], tamperCase, "case");
  await verifyCardDetected(cards[0], tamperComp, "comp");
  await verifyCardDetected(cards[0], tamperUnit, "unit");
  await verifyCardDetected(roleRots[0], tamperRotation, "rotation");
}

// ============================================================
// 5. 人工抽查清单（闸3 的待办表；与卡同步生成，永远不过期）
// ============================================================
function manualChecklist() {
  const lines = [];
  lines.push("# 角色基准 · 人工抽查清单（自动生成，别手改）");
  lines.push("");
  lines.push(`> 由 \`node _scripts\\baseline-run.mjs\` 生成 ｜ 基准生成时间 ${manifest.generatedAt} ｜ 引擎 ${manifest.engine.git}`);
  lines.push("> **只有人工核过并改成 `\"verified\"` 的卡才算权威**；`pending` 卡的数字只是「当前实现如此」。");
  lines.push("> 核法：改 `_scripts/baseline/cards/<角色>.json` 里对应卡的 `verified` 字段（`pending` → `verified`），");
  lines.push("> 再跑 `node _scripts\\baseline-run.mjs`；如果数字变了，先 `node _scripts\\baseline-gen.mjs --relock=verified --reason=\"…\"` 并把人话理由写进报告。");
  lines.push("");
  let n = 0;
  for (const c of cards) {
    lines.push(`## ${c.chr}（${c.elem} · ${c.role}）`);
    lines.push("");
    lines.push("| # | 卡 | 现在 | 要核什么 |");
    lines.push("|---|---|---|---|");
    const add = (id, state, what) => { n++; lines.push(`| ${n} | \`${id}\` | ${state} | ${what} |`); };
    add(`panel/${c.chr}`, c.panel.verified,
      `套装=${c.panel.spec.setName || c.panel.spec.set}（${c.panel.source.set}）、专武=${c.panel.spec.weaponName}、4C=${c.panel.spec.mains[4]}`
      + (c.panel.mainsChoice ? `（⚠ 已用次选项：${c.panel.mainsChoice.why}）` : "")
      + (c.panel.source.setConflict ? `（⚠ 套装口径冲突：${c.panel.source.setConflict}）` : "")
      + (c.panel.handConfig && c.panel.handConfig.exists ? `（与项目手写配置 ${c.panel.handConfig.identical ? "**逐位相同**" : "不同"}）` : ""));
    for (const cs of c.cases) {
      const r0 = cs.rows.find((r) => r.chain === 0), r6 = cs.rows.find((r) => r.chain === 6);
      add(cs.id, cs.verified, `${cs.skillName}（${cs.skillType} ${cs.mult}%）：c0=${fmt(r0.dmg)} → c6=${fmt(r6.dmg)}，看量级与链 6 比例是否合理`);
    }
    for (const cp of c.comps) add(cp.id, cp.verified, `${cp.note}（实测 ×${(cp.expect.ratio ?? 0).toFixed(6)}，人工区间 [${(cp.expect.expectRange || []).join(", ")}]）`);
    for (const u of c.units) add(u.id, u.verified, `公式推导：${u.expect.formula} = ${u.expect.formulaValue}（如认同该乘区恒等式即可直接核过）`);
    for (const ex of c.exempt || []) add(ex.id, "exempt", `不适用：${ex.reason.slice(0, 60)}…`);
    lines.push("");
  }
  for (const r of roleRots) {
    n++;
    lines.push(`- \`${r.id}\`（输出轴 ${r.rows.length} 步 / 链 ${r.chain}）：整轴 ${r.expect.cum}，${r.verified} —— 核「这条轴是不是这个角色的正常打法」`);
  }
  for (const p of planRots) {
    n++;
    lines.push(`- \`${p.id}\`（预设方案镜像 ${p.expect.kpi}）：与 \`test-engine.mjs\` 的 C5 BASELINE 必须一致`);
  }
  lines.push("");
  lines.push(`**合计待人工核 ${n} 条**`);
  return { text: lines.join("\n") + "\n", count: n };
}

const checklist = SELFTEST_ONLY ? { text: null, count: 0 } : manualChecklist();
if (!SELFTEST_ONLY) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(path.join(REPORT_DIR, "manual-checklist.md"), checklist.text, "utf8");
  const _rows = [...results.panel, ...results.case, ...results.comp, ...results.unit, ...results.rotation, ...results.plan];
  console.log(`\n人工抽查清单：_scripts/baseline/report/manual-checklist.md（${checklist.count} 条；verified ${_rows.filter((r) => r.state === "verified").length} 条已核 / pending ${_rows.filter((r) => r.state === "pending").length} 条待核 / exempt ${_rows.filter((r) => r.state === "exempt").length} 条不适用）`);
}

// ============================================================
// 6. 汇总输出
// ============================================================
function pct(d, base) { return base ? ((d / base) * 100).toFixed(2) + "%" : "—"; }
function sum(hits) { const d = hits.reduce((a, h) => a + h.dmg, 0); return { dmg: +d.toFixed(3), hits: hits.length }; }
function fail(msg) { console.error("✗ " + msg); process.exit(2); }

const STATE_LABEL = { verified: "权威", pending: "未核", exempt: "不适用" };
const allRows = [...results.panel, ...results.case, ...results.comp, ...results.unit, ...results.rotation, ...results.plan];
const bad = allRows.filter((r) => !r.ok);
const authBad = bad.filter((r) => r.state === "verified");
const pendBad = bad.filter((r) => r.state === "pending");

const counts = {
  total: allRows.length,
  pass: allRows.filter((r) => r.ok).length,
  fail: bad.length,
  verifiedFail: authBad.length,
  pendingFail: pendBad.length,
  exempt: allRows.filter((r) => r.state === "exempt").length,
  panel: results.panel.length, case: results.case.length, comp: results.comp.length,
  unit: results.unit.length, rotation: results.rotation.length, plan: results.plan.length,
  casesAssertRows: results.case.reduce((a, r) => a + (r.diffs.length ? 0 : 1), 0)
};

if (!SELFTEST_ONLY) {
  console.log(`\n== 角色基准 · ${cards.length} 角色 by ${new Date().toLocaleString("zh-CN")}（引擎 ${manifest.engine.git}）==`);
  console.log(`面板 ${counts.panel} ｜ 单技能 ${counts.case} ｜ 对比 ${counts.comp} ｜ 注入 ${counts.unit} ｜ 输出轴 ${counts.rotation} ｜ 预设方案 ${counts.plan}`);
  if (VERBOSE) {
    for (const [k, label] of [["panel", "面板级"], ["case", "技能级"], ["comp", "对比级"], ["unit", "注入级"], ["rotation", "输出轴级"], ["plan", "预设方案"]]) {
      console.log(`\n-- ${label} --`);
      for (const r of results[k]) {
        console.log(`  ${r.ok ? "✓" : "✗"} [${STATE_LABEL[r.state] || r.state}] ${r.id}${r.detail ? "  " + r.detail : ""}`);
        for (const d of r.diffs) console.log("      " + d);
      }
    }
  } else if (bad.length) {
    console.log("\n-- 失败项（谁 / 哪条轴 / 差多少） --");
    for (const r of bad) {
      console.log(`  ✗ [${STATE_LABEL[r.state] || r.state}] ${r.id}`);
      for (const d of r.diffs) console.log("      " + d);
    }
  }
  // 链不敏感提示
  const insensitive = results.case.filter((r) => /链不敏感/.test(r.detail || ""));
  if (insensitive.length) console.log(`\n（链不敏感卡：${insensitive.map((r) => r.id).join(", ")}）`);

  // 闸2 结果
  console.log("\n【闸2 · 反向自证】");
  let stOk = true;
  for (const s of selftest) {
    console.log(`  ${s.detected ? "✓" : "✗"} 改坏 ${s.kind} 卡（${s.card}）→ ${s.detected ? "被抓到" : "没抓到！比较器形同虚设"} ｜ ${s.how}`);
    if (!s.detected) stOk = false;
  }

  // 闸1 汇总
  if (structural.length) console.log(`\n【闸1 · 结构校验】✗ ${structural.length} 处（见上）`);

  const ms = Date.now() - t0;
  console.log(`\n汇总：${counts.pass}/${counts.total} 通过 ｜ 权威(verified) 漂移 ${counts.verifiedFail} 条 ｜ 未核(pending) 漂移 ${counts.pendingFail} 条 ｜ 不适用(exempt) ${counts.exempt} 条 ｜ 用时 ${ms} ms`);
  const exitFail = authBad.length > 0 || (LEVEL === "all" && pendBad.length > 0) || structural.length > 0 || !stOk;
  console.log(exitFail ? "结论：✗ 有漂移（退出码 1）" : "结论：✓ 全绿（退出码 0）");

  writeJson(path.join(REPORT_DIR, "latest.json"), {
    schema: "ww-baseline-report/1",
    at: new Date().toISOString(),
    engine: { git: manifest.engine.git, htmlSha: sha256File(path.join(WS, "鸣潮伤害模拟器.html")) },
    manifestSha: sha256File(path.join(BASE_DIR, "manifest.json")),
    counts, structural, selftest, warnings,
    results, ms
  });
  if (argv.includes("--selftest")) { /* 已在上方输出 */ }
  process.exit(exitFail ? 1 : 0);
} else {
  let stOk = true;
  console.log("== 反向自证（--selftest）==");
  for (const s of selftest) {
    console.log(`  ${s.detected ? "✓" : "✗"} 改坏 ${s.kind} 卡（${s.card}）→ ${s.detected ? "被抓到" : "没抓到！"} ｜ ${s.how}`);
    if (!s.detected) stOk = false;
  }
  console.log(stOk ? "结论：✓ 五类比较器都能抓到人为改动" : "结论：✗ 有比较器抓不到改动");
  process.exit(stOk ? 0 : 1);
}
