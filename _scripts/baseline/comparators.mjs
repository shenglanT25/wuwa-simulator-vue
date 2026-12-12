// _scripts/baseline/comparators.mjs —— 七类基准卡的比较器（v443 F5 抽出，主循环与反向自证共用同一批）
// ---------------------------------------------------------------------------
// ★ 为什么单独成文件（v441 体检 F5 / F12）：
//   以前比较器长在 baseline-run.mjs 的主循环里，而【闸2 反向自证】另写了一份「迷你比较器」
//   （verifyCardDetected 里的 if/else 分支）——「故意改坏必须被抓到」验的是那份**副本**，
//   改坏真比较器（比如把 num 容差放宽）自证照样全绿。现在两边都调本文件的同一批函数：
//     · baseline-run.mjs 主循环（862 张卡）
//     · baseline-run.mjs 闸2 反向自证（改坏卡 → 同一个比较器必须报错）
//     · test-engine.mjs C455（在生产比较器上重跑全部改坏类，v443 8 类 → v446 17 类）
//   「守门人」与「被测者」从此是同一个对象。
// ★ v446（A 批守护面扩容，v441 F6 / v444 §1 / v445 §4.3）：
//   ① comp 卡启用逐段比对（targetParts：idx + eq3(dmg)，照 case 卡口径）——
//     **不加「段和 == 总额」精确闸**：targetDmg 是原始 hits 求和后舍 3 位、parts[].dmg 是逐段先舍 3 位，
//     两条舍入路径天然差 0.002（相里要 e21/afterR1 实测），精确闸必假红（v444 §1.5）。
//   ② 同类「存而不比」字段转硬闸：panel.cdmTotal / unit.base.dmg·dmgMult·deepMult /
//     rotation.hits[].idx / plan.hitCount / comp.soloHits（v444 p10 实测全部 0 红）。
//   ③ buff 账本（buffIds）进卡进判：case 逐链行 / comp 吃中侧 / rotation 逐击。
//     红线＝**登记差异 ≠ 消音**：差异文案必须点名「进/出哪些 id」（配合卡 id 与行号定位到角色·行），
//     所以存的是**排序去重后的完整数组**而不是 hash —— hash 既可能碰撞、又点不出 id 名。
//
// 约定：每个 cmpXxx 返回 `{ diffs: [人话差异], detail: 附加文案 }`；`diffs` 空 = 该卡通过。
//       差异文案里**带着被比的字段名**，闸2 靠它判「这处改坏是被哪条支路抓到的」。
import { eq3, summarize } from "./core.mjs";
import { eventRecordDiff } from "../event-coverage.mjs";

export const sameChr = (a, b) => a === b || String(a) === String(b);
export const num = (a, b, tol = 1e-4) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-12;
export const fmt = (x) => (typeof x === "number" ? x.toFixed(3) : String(x));
export const pct = (d, base) => (base ? ((d / base) * 100).toFixed(2) + "%" : "—");
export const sum = (hits) => { const d = hits.reduce((a, h) => a + h.dmg, 0); return { dmg: +d.toFixed(3), hits: hits.length }; };
const fullRow = (r) => {
  // lane-cons1：事件行保持 EV1 七字段契约，不补技能行的 mult/times/res/note（更不许补 skill）。
  if (r && r.event) return { ...r };
  return { ...r, mult: null, times: 1, res: r.res || 0, note: r.note || "" };
};

// ★ v446 buff 账本比对（集合语义：去重 + 排序，与 core.summarize() 同口径）。
//   want 缺失（旧卡没这个字段）= 硬差异，不许静默放行 —— 否则「剥键落盘」的老路又通了。
const idsNorm = (a) => [...new Set(Array.isArray(a) ? a : [])].sort();
export function buffLedgerDiff(want, got, label) {
  if (!Array.isArray(want)) return `${label}缺失（卡上没有 buffIds 字段 → 账本闸未生效，须用 v446 起的生成器重生成）`;
  const w = idsNorm(want), g = idsNorm(got);
  const ws = new Set(w), gs = new Set(g);
  const added = g.filter((x) => !ws.has(x)), removed = w.filter((x) => !gs.has(x));
  if (!added.length && !removed.length) return null;
  return `${label} +[${added.join("/")}] −[${removed.join("/")}]（生效 buff 清单变了，数字可能一位没动）`;
}

/** ① 面板卡：expect 全键 + skillByType + critTotal/cdmTotal 现算（v446 起 cdmTotal 也是硬闸） */
export function cmpPanel(eng, card) {
  const cp = card.panel;
  eng.installPanels([cp.spec]);
  const got = eng.panelNumbers(card.key, card.elem);
  const diffs = [];
  for (const [k, want] of Object.entries(cp.expect)) {
    if (k === "critTotal" || k === "cdmTotal") continue;   // 这两个是派生合计，下面按同一公式现算比
    if (!num(got[k], want)) diffs.push(`${k} ${want} → ${got[k]}`);
  }
  for (const [t, want] of Object.entries(cp.skillByType || {})) {
    const v = eng.panelNumbers(card.key, card.elem, [t]).skillByType[t];
    if (!num(v, want)) diffs.push(`skillByType[${t}] ${want} → ${v}`);
  }
  const critTotal = +(got.crit + 0.05).toFixed(4);
  if (!num(critTotal, cp.expect.critTotal)) diffs.push(`critTotal ${cp.expect.critTotal} → ${critTotal}`);
  // ★ v446（v441 F6 / v444 §1.6）：cdmTotal 此前「存而不比」（continue 跳过且无补比）→ 转硬闸，
  //   公式与生成器一致（cdm + 基础爆伤 1.5，round4）。51 张卡实测 0 红。
  const cdmTotal = +(got.cdm + 1.5).toFixed(4);
  if (!num(cdmTotal, cp.expect.cdmTotal)) diffs.push(`cdmTotal ${cp.expect.cdmTotal} → ${cdmTotal}`);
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
    // ★ v446 buff 账本闸（v445「不存/不判/不记」三不管的「判」）：数字一位没动、生效清单变了也要抓到，
    //   且点名进/出哪些 id（角色由卡 id 定位、链由 cN 定位）。got.buffIds = summarize() 的去重排序并集。
    const bl = buffLedgerDiff(row.buffIds, got.buffIds, `c${row.chain} buff账本`);
    if (bl) diffs.push(bl);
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

/** ③ 对比卡：吃/中侧总额 + **逐段（targetParts）** + 对照侧总额/行数 + 比值（ratio-exact 或人工区间）
 *  ★ v446（v441 F6 落地，v444 §1 实测 137/137 张卡 0 红 0 重锁）：
 *    逐段判据照 case 卡口径 `idx + eq3(dmg)`；summarize() 与 sum() 的 dmg/hits 逐位同口径，只多带 parts/buffIds。
 *    ⚠ 不许加「段和 == 总额」精确闸（v444 §1.5：两条舍入路径天然差 0.002，加了必假红）。
 *    soloParts / soloBuffIds（对照侧逐段与账本）与 targetParts / targetBuffIds 同批硬判；
 *    缺字段必须报错，不能静默退回「只判总额」。 */
export function cmpComp(eng, cmp) {
  const diffs = [];
  eng.installPanels(cmp.panels.map((p) => p.spec));
  for (const [k, v] of Object.entries(cmp.chains || {})) eng.setChain(k, v);
  const pick = (res) => res.hits.filter((h) => h.sid === cmp.targetSkill && sameChr(h.chr, cmp.target));
  const w = summarize(pick(eng.runAxis(cmp.axis.map(fullRow))));
  const s = summarize(pick(eng.runAxis(cmp.soloAxis.map(fullRow))));
  if (!eq3(w.dmg, cmp.expect.targetDmg)) diffs.push(`吃/中 伤害 ${fmt(cmp.expect.targetDmg)} → ${fmt(w.dmg)}`);
  if (!eq3(s.dmg, cmp.expect.soloDmg)) diffs.push(`对照 伤害 ${fmt(cmp.expect.soloDmg)} → ${fmt(s.dmg)}`);
  if (w.hits !== cmp.expect.targetHits) diffs.push(`命中行数 ${cmp.expect.targetHits} → ${w.hits}`);
  // ★ v446：对照侧行数转硬闸（此前存而不比，v444 p10 实测 137 张全 0 红）
  if (s.hits !== cmp.expect.soloHits) diffs.push(`对照侧命中行数 ${cmp.expect.soloHits} → ${s.hits}`);
  // ★ v446：逐段硬闸 —— 两段换序（总额/行数/段序全不变）只有逐段才抓得到（v444 p11 实证 21 对换序样本）
  const tp = cmp.expect.targetParts;
  if (!Array.isArray(tp)) diffs.push(`逐段清单缺失（卡上没有 targetParts → 逐段闸未生效，须用 v446 起的生成器重生成）`);
  else {
    if (tp.length !== w.parts.length) diffs.push(`逐段段数 ${tp.length} → ${w.parts.length}`);
    for (let i = 0; i < tp.length; i++) {
      const a = w.parts[i], b = tp[i];
      if (!a || a.idx !== b.idx || !eq3(a.dmg, b.dmg)) { diffs.push(`吃/中 第 ${b.idx} 段 ${fmt(b.dmg)} → ${a ? fmt(a.dmg) : "缺失"}`); break; }
    }
  }
  const sp = cmp.expect.soloParts;
  if (!Array.isArray(sp)) diffs.push(`对照逐段清单缺失（卡上没有 soloParts → 对照逐段闸未生效，须重新生成）`);
  else {
    if (sp.length !== s.parts.length) diffs.push(`对照逐段段数 ${sp.length} → ${s.parts.length}`);
    for (let i = 0; i < sp.length; i++) {
      const a = s.parts[i], b = sp[i];
      if (!a || a.idx !== b.idx || !eq3(a.dmg, b.dmg)) { diffs.push(`对照 第 ${b.idx} 段 ${fmt(b.dmg)} → ${a ? fmt(a.dmg) : "缺失"}`); break; }
    }
  }
  const bl = buffLedgerDiff(cmp.expect.targetBuffIds, w.buffIds, "吃/中侧 buff账本");
  if (bl) diffs.push(bl);
  const sbl = buffLedgerDiff(cmp.expect.soloBuffIds, s.buffIds, "对照侧 buff账本");
  if (sbl) diffs.push(sbl);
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

/** ④ 注入卡：注入是否被消费 + 比值 == 公式 + 基座五项自检（v446 起 dmg/dmgMult/deepMult 也是硬闸） */
export function cmpUnit(eng, card, u) {
  const diffs = [];
  eng.installBare([card.key]);
  const base = eng.hitDirect(card.key, u.skill, []);
  const inj = eng.hitDirect(card.key, u.skill, [{ id: u.inject.id, name: "注入·" + u.inject.label, zone: u.inject.zone, value: u.inject.value }]);
  const ratio = +(inj.dmg / base.dmg).toFixed(9);
  if (!(inj.applied || []).includes(u.inject.id)) diffs.push(`注入条目没被命中消费（appliedBuffIds 里没有 ${u.inject.id} → 乘区没接线）`);
  if (Math.abs(ratio - u.expect.formulaValue) > 1e-9) diffs.push(`比值 ${ratio.toFixed(9)} ≠ 公式 ${u.expect.formulaValue.toFixed(9)}（${u.expect.formula}）`);
  // ★ v446（v441 F6 / v444 §1.6）：基座三项 dmg/dmgMult/deepMult 此前「存而不比」→ 转硬闸（1e-6，与 critExp/defF 同口径）。
  //   先查字段在位（缺字段时下面的算术比较是 NaN、会静默放行 —— 那正是「剥键」老路）。
  const ub = u.expect.base || {};
  for (const k of ["dmg", "dmgMult", "deepMult", "critExp", "defF"]) {
    if (typeof ub[k] !== "number") diffs.push(`基准 ${k} 缺失（卡上没有该字段 → 基座闸未生效）`);
  }
  if (Math.abs(base.dmg - ub.dmg) > 1e-6) diffs.push(`基准 dmg ${ub.dmg} → ${base.dmg.toFixed(6)}（基座伤害变了）`);
  if (Math.abs(base.dmgMult - ub.dmgMult) > 1e-6) diffs.push(`基准 dmgMult ${ub.dmgMult} → ${base.dmgMult.toFixed(6)}（增伤基座变了）`);
  if (Math.abs(base.deepMult - ub.deepMult) > 1e-6) diffs.push(`基准 deepMult ${ub.deepMult} → ${base.deepMult.toFixed(6)}（加深基座变了）`);
  if (Math.abs(base.critExp - ub.critExp) > 1e-6) diffs.push(`基准 critExp ${ub.critExp} → ${base.critExp.toFixed(6)}（双爆基座变了）`);
  if (Math.abs(base.defF - ub.defF) > 1e-6) diffs.push(`基准 defF ${ub.defF} → ${base.defF.toFixed(6)}（防御基座变了）`);
  return { diffs, detail: `×${ratio.toFixed(6)}（公式 ${u.expect.formulaValue.toFixed(6)}）` };
}

/** ⑤/⑥ 输出轴卡：整轴累计（整数）+ **整轴效应伤害 effTotal** + 行数 + 逐击（sid+idx+dmg+buff账本）
 *  ★ v451（E1）：`panels[].specFrom === "echoConfig"` = **配装通路卡** —— 面板不装卡上的 spec，
 *    而是每次**现读**引擎自己的配装通路（`core.useEchoConfig`：配装源表手写行 → 否则
 *    buildDefaultEchoConfig / SET_BY_ELEM）。为什么必须现读：v447 查明现网 862 张卡的面板全走官方
 *    spec（`installPanels` 强制写入），于是「配装源表手写行 / SET_BY_ELEM 自动配置」这两条真实通路的
 *    账本变化一张卡都看不见；存一份 spec 再装回去 = 又变成冻结快照，等于没覆盖。
 *    另加「套装 / 武器 / 5 槽」三项点名比：数字可能巧合相同，但配装被改必须能说出改了什么。 */
const slotSig = (c) => (c.slots || []).map((s) => `${s.star}★${s.main}`).join("/");
export function cmpRotation(eng, r) {
  const diffs = [];
  const panels = r.panels || [];
  const echoPanels = panels.filter((p) => p.specFrom === "echoConfig");
  if (echoPanels.length) {
    eng.installPanels(panels.filter((p) => p.specFrom !== "echoConfig").map((p) => p.spec));
    for (const p of echoPanels) {
      const live = eng.useEchoConfig(p.chr || (p.spec && p.spec.key) || r.chr);
      const want = p.specAtGen;
      if (!want) { diffs.push("配装通路卡缺 specAtGen（生成时的配置没存 → 无法点名差异，须用 v451 起的生成器重生成）"); continue; }
      if (live.set !== want.set) diffs.push(`配装通路套装 ${want.set} → ${live.set}（配装源表手写行 / SET_BY_ELEM 改了）`);
      if ((live.weaponName || "") !== (want.weaponName || "")) diffs.push(`配装通路武器 ${want.weaponName || "(空 → 走 DEF_WN 默认专武)"} → ${live.weaponName || "(空 → 走 DEF_WN 默认专武)"}`);
      if (slotSig(live) !== slotSig(want)) diffs.push(`配装通路 5 槽 ${slotSig(want)} → ${slotSig(live)}`);
    }
  } else {
    eng.installPanels(panels.map((p) => p.spec));
  }
  eng.setChain(r.key, r.chain);
  for (const [mate, chain] of Object.entries(r.mateChains || {})) eng.setChain(mate, chain);
  const runOpts = {
    ...(Array.isArray(r.monsters) && r.monsters.length ? { monsters: r.monsters, monMode: r.monMode || 0 } : {}),
    ...(r.axisIn ? { axisIn: r.axisIn } : {}),
    // ★ dmg-r5-reader-cards（2026-12-12）：`r.hgV` = 轴前预置【偏谐值】槽（引擎 `runSimulation(rows,{hgV})`
    //   早就支持，只是卡模式一直没暴露它）。用于「谐度破坏 必须真的处决」的轴：
    //   不预置时偏谐槽要从 0 攒（1.4/段，约 72 段才满）⇒ 处决在短轴上结构性不可观测。
    ...(r.hgV != null ? { hgV: r.hgV } : {}),
  };
  const res = eng.runAxis(r.rows.map(fullRow), runOpts);
  // parallel/evcov：事件行七字段 + 引擎消费旁路账逐字段比；命中/累计/效应伤害仍由下面原闸守数字变化。
  if (r.expect.events != null || res.events.length) {
    if (r.expect.eventCount != null && r.expect.eventCount !== res.events.length) {
      diffs.push(`事件条数 ${r.expect.eventCount} → ${res.events.length}`);
    }
    const evDiff = eventRecordDiff(r.expect.events, res.events, "事件账");
    if (evDiff) diffs.push(evDiff);
  }
  if (Array.isArray(r.monsters) && r.monsters.length) {
    const want = r.expect.mon;
    if (!want || typeof want !== "object") diffs.push(`多怪证明缺失（卡上没有 expect.mon → 转火/击杀只进伤害、不进硬闸）`);
    else if (JSON.stringify(want) !== JSON.stringify(res.mon)) {
      diffs.push(`多怪证明 期望 ${JSON.stringify(want)} → 实际 ${JSON.stringify(res.mon)}（队列、击杀或转火清层变了）`);
    }
  }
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
      // ★ v446：命中序号 idx 转硬闸（此前只按数组序比 sid+dmg；v444 p10 实测 174 张 0 红）
      if (a.idx !== b.idx) { diffs.push(`第 ${i + 1} 行 ${b.sid} 命中序号 ${b.idx} → ${a.idx}`); break; }
      // ★ v446：逐击 buff 账本 —— 点名到「第几行、哪个技能、进出哪些 id」
      const bl = buffLedgerDiff(b.buffIds, a.buffIds, `第 ${i + 1} 行 ${b.sid} buff账本`);
      if (bl) { diffs.push(bl); break; }
    }
  }
  return { diffs, detail: `${cum}（链 ${r.chain}）` };
}

/** ⑦ 预设方案卡（两条基线的镜像）：expect.kpi（与 C5 同口径的整数 KPI）+ hitCount（v446 转硬闸） */
export function cmpPlan(eng, p) {
  const diffs = [];
  const r = eng.planKpi(p.plan);
  if (r.kpi !== p.expect.kpi) diffs.push(`KPI 期望 ${p.expect.kpi} 实际 ${r.kpi}（差 ${r.kpi - p.expect.kpi}）`);
  // ★ v446（v441 F6 / v444 §1.6）：命中行数此前「存而不比」→ 转硬闸（2 张 plan 卡实测 0 红）
  if (r.hits !== p.expect.hitCount) diffs.push(`命中行数 ${p.expect.hitCount} → ${r.hits}`);
  return { diffs, detail: String(r.kpi) };
}
