// _scripts/baseline/comparators.mjs —— 七类基准卡的比较器（v443 F5 抽出，主循环与反向自证共用同一批）
// ---------------------------------------------------------------------------
// ★ 为什么单独成文件（v441 体检 F5 / F12）：
//   以前比较器长在 baseline-run.mjs 的主循环里，而【闸2 反向自证】另写了一份「迷你比较器」
//   （verifyCardDetected 里的 if/else 分支）——「故意改坏必须被抓到」验的是那份**副本**，
//   改坏真比较器（比如把 num 容差放宽）自证照样全绿。现在两边都调本文件的同一批函数：
//     · baseline-run.mjs 主循环（862 张卡）
//     · baseline-run.mjs 闸2 反向自证（改坏卡 → 同一个比较器必须报错）
//     · test-engine.mjs C455（在生产比较器上重跑 8 类改坏，项数计入 452→455）
//   「守门人」与「被测者」从此是同一个对象。
//
// 约定：每个 cmpXxx 返回 `{ diffs: [人话差异], detail: 附加文案 }`；`diffs` 空 = 该卡通过。
//       差异文案里**带着被比的字段名**，闸2 靠它判「这处改坏是被哪条支路抓到的」。
import { eq3 } from "./core.mjs";

export const sameChr = (a, b) => a === b || String(a) === String(b);
export const num = (a, b, tol = 1e-4) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-12;
export const fmt = (x) => (typeof x === "number" ? x.toFixed(3) : String(x));
export const pct = (d, base) => (base ? ((d / base) * 100).toFixed(2) + "%" : "—");
export const sum = (hits) => { const d = hits.reduce((a, h) => a + h.dmg, 0); return { dmg: +d.toFixed(3), hits: hits.length }; };
const fullRow = (r) => ({ ...r, mult: null, times: 1, res: r.res || 0, note: r.note || "" });

/** ① 面板卡：expect 全键 + skillByType + critTotal 现算（critTotal/cdmTotal 不与 got 直接比） */
export function cmpPanel(eng, card) {
  const cp = card.panel;
  eng.installPanels([cp.spec]);
  const got = eng.panelNumbers(card.key, card.elem);
  const diffs = [];
  for (const [k, want] of Object.entries(cp.expect)) {
    if (k === "critTotal" || k === "cdmTotal") continue;
    if (!num(got[k], want)) diffs.push(`${k} ${want} → ${got[k]}`);
  }
  for (const [t, want] of Object.entries(cp.skillByType || {})) {
    const v = eng.panelNumbers(card.key, card.elem, [t]).skillByType[t];
    if (!num(v, want)) diffs.push(`skillByType[${t}] ${want} → ${v}`);
  }
  const critTotal = +(got.crit + 0.05).toFixed(4);
  if (!num(critTotal, cp.expect.critTotal)) diffs.push(`critTotal ${cp.expect.critTotal} → ${critTotal}`);
  return { diffs, detail: "" };
}

/** ② 单技能卡：逐链行的总额 → 行数 → **逐命中行（parts）**；外加「链不敏感却被 chain≥N 条目点名」启发式
 *  ctx = { chainDecl, chr }：不传 ctx 时跳过启发式（反向自证只关心数值支路） */
export function cmpCase(eng, card, cs, ctx) {
  const cp = card.panel;
  const diffs = [];
  for (const row of cs.rows) {
    eng.installPanels([cp.spec]);
    // ★ v392：带条件门的卡按卡上记的 cond 复跑（否则门关着，数字与生成时不一致）
    // ★ v406：带状态门的卡按卡上记的 seed 复跑（轴行附加字段 → initFromAxis 读成资源初值）
    const extra = Object.assign({}, cs.cond ? { cond: cs.cond } : {}, cs.seed || {});
    const got = eng.runSkill(card.key, cs.skill, row.chain, Object.keys(extra).length ? extra : null);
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
  //   ★ v385：`expectZero` 的卡（语义就是 0 伤害，如相里要 延1）不适用这条启发式
  //   ★ v386 B10：`chainWindow` 的卡（链加成靠「先触发再窗口」，如鉴心 C4）单行必然 7 链同值 → 放行
  if (ctx && ctx.chainDecl && !cs.chainSensitive && !cs.expectZero && !cs.chainWindow) {
    const need = (ctx.chainDecl[ctx.chr] || {})[cs.skill];
    if (need) diffs.push(`链不敏感（7 链同值），但 BUFFS 里有 chain≥${need} 的条目点名了 ${cs.skill} → 疑似链机制没接（真缺陷，不是面板问题）`);
  }
  return {
    diffs,
    detail: (cs.chainSensitive ? "链敏感" : "链不敏感（7 链同值）") + (cs.cond ? "｜条件门已填 " + JSON.stringify(cs.cond) : "")
  };
}

/** ③ 对比卡：吃/中侧总额 + 对照侧总额 + 行数 + 比值（ratio-exact 或人工区间）
 *  ⚠ 已知盲区（v441 F6，本轮不改判定）：expect.targetParts 存而不比 → 多段 comp 卡两段换序抓不到 */
export function cmpComp(eng, cmp) {
  const diffs = [];
  eng.installPanels(cmp.panels.map((p) => p.spec));
  for (const [k, v] of Object.entries(cmp.chains || {})) eng.setChain(k, v);
  const pick = (res) => res.hits.filter((h) => h.sid === cmp.targetSkill && sameChr(h.chr, cmp.target));
  const w = sum(pick(eng.runAxis(cmp.axis.map(fullRow))));
  const s = sum(pick(eng.runAxis(cmp.soloAxis.map(fullRow))));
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
  return { diffs, detail: ratioTxt };
}

/** ④ 注入卡：注入是否被消费 + 比值 == 公式 + 双爆/防御基座自检 */
export function cmpUnit(eng, card, u) {
  const diffs = [];
  eng.installBare([card.key]);
  const base = eng.hitDirect(card.key, u.skill, []);
  const inj = eng.hitDirect(card.key, u.skill, [{ id: u.inject.id, name: "注入·" + u.inject.label, zone: u.inject.zone, value: u.inject.value }]);
  const ratio = +(inj.dmg / base.dmg).toFixed(9);
  if (!(inj.applied || []).includes(u.inject.id)) diffs.push(`注入条目没被命中消费（appliedBuffIds 里没有 ${u.inject.id} → 乘区没接线）`);
  if (Math.abs(ratio - u.expect.formulaValue) > 1e-9) diffs.push(`比值 ${ratio.toFixed(9)} ≠ 公式 ${u.expect.formulaValue.toFixed(9)}（${u.expect.formula}）`);
  if (Math.abs(base.critExp - u.expect.base.critExp) > 1e-6) diffs.push(`基准 critExp ${u.expect.base.critExp} → ${base.critExp.toFixed(6)}（双爆基座变了）`);
  if (Math.abs(base.defF - u.expect.base.defF) > 1e-6) diffs.push(`基准 defF ${u.expect.base.defF} → ${base.defF.toFixed(6)}（防御基座变了）`);
  return { diffs, detail: `×${ratio.toFixed(6)}（公式 ${u.expect.formulaValue.toFixed(6)}）` };
}

/** ⑤/⑥ 输出轴卡：整轴累计（整数）+ **整轴效应伤害 effTotal** + 行数 + 逐击（sid+dmg） */
export function cmpRotation(eng, r) {
  const diffs = [];
  eng.installPanels(r.panels.map((p) => p.spec));
  eng.setChain(r.key, r.chain);
  const res = eng.runAxis(r.rows.map(fullRow));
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
  return { diffs, detail: `${cum}（链 ${r.chain}）` };
}

/** ⑦ 预设方案卡（两条基线的镜像）：只比 expect.kpi（与 C5 同口径的整数 KPI） */
export function cmpPlan(eng, p) {
  const diffs = [];
  const r = eng.planKpi(p.plan);
  if (r.kpi !== p.expect.kpi) diffs.push(`KPI 期望 ${p.expect.kpi} 实际 ${r.kpi}（差 ${r.kpi - p.expect.kpi}）`);
  return { diffs, detail: String(r.kpi) };
}
