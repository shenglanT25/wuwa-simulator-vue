// _scripts/baseline/selftest.mjs —— 常驻反向自证清单（v443 F5：5 类 → 8 类；v446：8 类 → 17 类；lane-c：17 → 19 类）
// ---------------------------------------------------------------------------
// 形式与以前一致：**故意把卡改坏一处 → 那条比较器必须报错**。抓不到就说明该支路形同虚设。
// v441 体检 F5 指出的缺口：常驻只测丹瑾一家的 5 类（panel/case/comp/unit/rotation），
//   `plan` 卡、`effTotal` 支路、`case` 的逐段（parts）三条链路从未进常驻 —— 体检时现场补做
//   三处都能抓到（报告 §6 D-1/D-2/D-3），但「跑完即散场」。本文件把这三条固化成常驻项。
// ★ 与 v443 前有两处本质区别：
//   ① 改坏之后调的是 `_scripts/baseline/comparators.mjs` 里的**生产比较器**（主循环用的同一批），
//      不再是自证里那份迷你副本（F12「守门人无人守门」的一半）；
//   ② 每条项带 `probe`：要求报出的差异**全部**来自它声称的那条支路，
//      所以「顺带被别处抓到」不算过关，「改了个没人读的字段」也不算过关。
// 用法：`node _scripts/baseline-run.mjs --selftest`（或全量跑时自动带）；test-engine C455 也跑同一份清单。
import { cmpPanel, cmpCase, cmpComp, cmpUnit, cmpRotation, cmpPlan } from "./comparators.mjs";

export const DEFAULT_COMPARATORS = { cmpPanel, cmpCase, cmpComp, cmpUnit, cmpRotation, cmpPlan };
const clone = (x) => JSON.parse(JSON.stringify(x));
const CHAINLESS = null;      // 自证不带 chainDecl 启发式（只验数值支路）

/** 17 类改坏项（kind 进 report/latest.json 的 selftest 数组，保持旧字段形状；v443 8 类 + v446 9 类） */
export const SELFTESTS = [
  {
    kind: "panel", label: "panel 卡", field: "panel.expect.atkPct（×1.001）",
    probe: /^atkPct /, cmpName: "cmpPanel",
    find: (ctx) => (ctx.cards[0] ? { id: `panel/${ctx.cards[0].chr}`, obj: ctx.cards[0] } : null),
    tamper: (t) => { const c = clone(t.obj); c.panel.expect.atkPct = +(c.panel.expect.atkPct * 1.001).toFixed(4); return c; },
    compare: (C, eng, copy) => C.cmpPanel(eng, copy)
  },
  {
    kind: "case", label: "case 卡（行总额）", field: "cases[0].rows[1].dmg（×1.01）",
    probe: /^c\d+ 期望/, cmpName: "cmpCase（行总额支路）",
    find: (ctx) => {
      const c = ctx.cards.find((x) => (x.cases || []).length && (x.cases[0].rows || []).length > 1);
      return c ? { id: c.cases[0].id || `case/${c.chr}`, obj: c, ci: 0 } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.cases[0].rows[1].dmg = +(c.cases[0].rows[1].dmg * 1.01).toFixed(3); return c; },
    compare: (C, eng, copy, t) => C.cmpCase(eng, copy, copy.cases[t.ci], CHAINLESS)
  },
  {
    kind: "comp", label: "comp 卡", field: "comps[i].expect.targetDmg（×1.01，优先 ratio-exact 那张）",
    probe: /^吃\/中 伤害/, cmpName: "cmpComp",
    find: (ctx) => {
      const c = ctx.cards.find((x) => (x.comps || []).length);
      if (!c) return null;
      const i = c.comps.findIndex((x) => x.expect && x.expect.compare === "ratio-exact");
      return { id: c.comps[i < 0 ? 0 : i].id || `comp/${c.chr}`, obj: c, ci: i < 0 ? 0 : i };
    },
    tamper: (t) => { const c = clone(t.obj); const x = c.comps[t.ci]; x.expect.targetDmg = +(x.expect.targetDmg * 1.01).toFixed(3); return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "unit", label: "unit 卡（注入）", field: "units[0].expect.formulaValue（×1.01）",
    probe: /^比值 /, cmpName: "cmpUnit",
    find: (ctx) => {
      const c = ctx.cards.find((x) => (x.units || []).length && x.units[0].expect && x.units[0].expect.formulaValue != null);
      return c ? { id: c.units[0].id || `unit/${c.chr}`, obj: c, ui: 0 } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.units[0].expect.formulaValue = +(c.units[0].expect.formulaValue * 1.01).toFixed(9); return c; },
    compare: (C, eng, copy, t) => C.cmpUnit(eng, copy, copy.units[t.ui])
  },
  {
    kind: "rotation", label: "rotation 卡（整轴累计）", field: "expect.cum（+1）",
    probe: /^整轴累计/, cmpName: "cmpRotation（cum 支路）",
    find: (ctx) => (ctx.roleRots[0] ? { id: ctx.roleRots[0].id, obj: ctx.roleRots[0] } : null),
    tamper: (t) => { const c = clone(t.obj); c.expect.cum = c.expect.cum + 1; return c; },
    compare: (C, eng, copy) => C.cmpRotation(eng, copy)
  },
  // ★ v443 F5 新增三条（v441 §6 现场补做的 D-1 / D-2 / D-3 固化进常驻）
  {
    kind: "plan", label: "plan 卡（预设方案镜像）", field: "expect.kpi（+1）",
    probe: /^KPI /, cmpName: "cmpPlan",
    find: (ctx) => {
      const p = (ctx.planRots || []).find((x) => x.plan && x.expect && typeof x.expect.kpi === "number");
      return p ? { id: p.id, obj: p } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.expect.kpi = c.expect.kpi + 1; return c; },
    compare: (C, eng, copy) => C.cmpPlan(eng, copy)
  },
  {
    kind: "rotationEffTotal", label: "rotation 卡（整轴效应伤害）", field: "expect.effTotal（+100，选 effTotal>0 的轴）",
    probe: /^整轴效应伤害/, cmpName: "cmpRotation（effTotal 支路，v424 补）",
    find: (ctx) => {
      const r = (ctx.roleRots || []).find((x) => x.expect && typeof x.expect.effTotal === "number" && x.expect.effTotal > 0);
      return r ? { id: r.id, obj: r } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.expect.effTotal = +(c.expect.effTotal + 100).toFixed(3); return c; },
    compare: (C, eng, copy) => C.cmpRotation(eng, copy)
  },
  {
    kind: "caseParts", label: "case 卡（逐命中行 parts）", field: "多段行 parts[0].dmg ↔ parts[1].dmg 互换（**总额/行数/命中序号全不变**）",
    probe: /^c\d+ 第 \d+ 命中行/, cmpName: "cmpCase（parts 逐段支路）",
    find: (ctx) => {
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.cases || []).length; ci++) {
          const cs = c.cases[ci];
          for (let ri = 0; ri < (cs.rows || []).length; ri++) {
            const row = cs.rows[ri];
            if ((row.parts || []).length >= 2 && row.parts[0].dmg !== row.parts[1].dmg) {
              return { id: `${cs.id || "case/" + c.chr} c${row.chain}`, obj: c, ci, ri };
            }
          }
        }
      }
      return null;
    },
    tamper: (t) => {
      const c = clone(t.obj);
      const p = c.cases[t.ci].rows[t.ri].parts;
      const a = p[0].dmg; p[0].dmg = p[1].dmg; p[1].dmg = a;
      return c;
    },
    compare: (C, eng, copy, t) => C.cmpCase(eng, copy, copy.cases[t.ci], CHAINLESS)
  },
  // ★ v446 新增九类（A 批守护面扩容）：comp 逐段 / comp.soloHits / panel.cdmTotal / unit.base 三项 /
  //   rotation.idx / plan.hitCount / 三类 buff 账本。每条都只改它声称的那一个字段（数字支路不许顺带响），
  //   probe 保证差异**全部**来自新支路。选靶失败 = 判红（runSelftests 的「选靶失败」分支），不许静默跳过。
  {
    kind: "compParts", label: "comp 卡（逐段 targetParts）", field: "多段卡 targetParts[0].dmg ↔ [1].dmg 互换（**总额/行数/段序全不变**）",
    probe: /^吃\/中 第 \d+ 段/, cmpName: "cmpComp（targetParts 逐段支路，v446 F6）",
    find: (ctx) => {
      // v444 §1.4-补：全池只有 2 张多段卡（奥古斯塔 z31/c6nuting、相里要 e21/afterR1）——
      //   必须全池找「段数≥2 且两段值不同」的样本；找不到就选靶失败判红，否则这道闸的自证会退化成空跑。
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.comps || []).length; ci++) {
          const tp = c.comps[ci].expect && c.comps[ci].expect.targetParts;
          if (Array.isArray(tp) && tp.length >= 2 && tp[0].dmg !== tp[1].dmg) return { id: c.comps[ci].id, obj: c, ci };
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); const p = c.comps[t.ci].expect.targetParts; const a = p[0].dmg; p[0].dmg = p[1].dmg; p[1].dmg = a; return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "compSoloHits", label: "comp 卡（对照侧行数 soloHits）", field: "expect.soloHits（+1）",
    probe: /^对照侧命中行数/, cmpName: "cmpComp（soloHits 支路，v446）",
    find: (ctx) => {
      const c = (ctx.cards || []).find((x) => (x.comps || []).length && x.comps[0].expect && typeof x.comps[0].expect.soloHits === "number");
      return c ? { id: c.comps[0].id, obj: c, ci: 0 } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.comps[t.ci].expect.soloHits += 1; return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "panelCdmTotal", label: "panel 卡（cdmTotal）", field: "panel.expect.cdmTotal（×1.001）",
    probe: /^cdmTotal /, cmpName: "cmpPanel（cdmTotal 支路，v446）",
    find: (ctx) => (ctx.cards[0] && typeof ctx.cards[0].panel.expect.cdmTotal === "number" ? { id: `panel/${ctx.cards[0].chr}`, obj: ctx.cards[0] } : null),
    tamper: (t) => { const c = clone(t.obj); c.panel.expect.cdmTotal = +(c.panel.expect.cdmTotal * 1.001).toFixed(4); return c; },
    compare: (C, eng, copy) => C.cmpPanel(eng, copy)
  },
  {
    kind: "unitBase", label: "unit 卡（基座三项 dmg/dmgMult/deepMult）", field: "expect.base.dmg/dmgMult/deepMult（各 +0.001）",
    probe: /^基准 (dmg|dmgMult|deepMult) /, cmpName: "cmpUnit（base 三项支路，v446）",
    find: (ctx) => {
      const c = (ctx.cards || []).find((x) => (x.units || []).length && x.units[0].expect && x.units[0].expect.base && typeof x.units[0].expect.base.dmg === "number");
      return c ? { id: c.units[0].id, obj: c, ui: 0 } : null;
    },
    tamper: (t) => { const c = clone(t.obj); const b = c.units[t.ui].expect.base; b.dmg = +(b.dmg + 0.001).toFixed(6); b.dmgMult = +(b.dmgMult + 0.001).toFixed(6); b.deepMult = +(b.deepMult + 0.001).toFixed(6); return c; },
    compare: (C, eng, copy, t) => C.cmpUnit(eng, copy, copy.units[t.ui])
  },
  {
    kind: "rotationIdx", label: "rotation 卡（逐击命中序号 idx）", field: "expect.hits[0].idx（+1，sid/dmg 不动）",
    probe: /^第 \d+ 行 .* 命中序号/, cmpName: "cmpRotation（idx 支路，v446）",
    find: (ctx) => {
      const r = (ctx.roleRots || []).find((x) => x.expect && (x.expect.hits || []).length && typeof x.expect.hits[0].idx === "number");
      return r ? { id: r.id, obj: r } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.expect.hits[0].idx += 1; return c; },
    compare: (C, eng, copy) => C.cmpRotation(eng, copy)
  },
  {
    kind: "planHitCount", label: "plan 卡（命中行数 hitCount）", field: "expect.hitCount（+1）",
    probe: /^命中行数 /, cmpName: "cmpPlan（hitCount 支路，v446）",
    find: (ctx) => {
      const p = (ctx.planRots || []).find((x) => x.plan && x.expect && typeof x.expect.hitCount === "number");
      return p ? { id: p.id, obj: p } : null;
    },
    tamper: (t) => { const c = clone(t.obj); c.expect.hitCount += 1; return c; },
    compare: (C, eng, copy) => C.cmpPlan(eng, copy)
  },
  {
    kind: "caseBuffIds", label: "case 卡（buff 账本）", field: "首个非空 rows[ri].buffIds 删一个真 id（**数字全不变**）",
    probe: /^c\d+ buff账本 \+/, cmpName: "cmpCase（buffIds 账本支路，v446）",
    find: (ctx) => {
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.cases || []).length; ci++) {
          const rows = c.cases[ci].rows || [];
          for (let ri = 0; ri < rows.length; ri++) {
            if (Array.isArray(rows[ri].buffIds) && rows[ri].buffIds.length) return { id: `${c.cases[ci].id} c${rows[ri].chain}`, obj: c, ci, ri };
          }
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); c.cases[t.ci].rows[t.ri].buffIds.splice(0, 1); return c; },
    compare: (C, eng, copy, t) => C.cmpCase(eng, copy, copy.cases[t.ci], CHAINLESS)
  },
  {
    kind: "compSoloParts", label: "comp 卡（对照侧逐段 soloParts）", field: "多段卡 soloParts[0].dmg ↔ [1].dmg 互换（**总额/行数/段序全不变**）",
    probe: /^对照 第 \d+ 段/, cmpName: "cmpComp（soloParts 逐段支路）",
    find: (ctx) => {
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.comps || []).length; ci++) {
          const sp = c.comps[ci].expect && c.comps[ci].expect.soloParts;
          if (Array.isArray(sp) && sp.length >= 2 && sp[0].dmg !== sp[1].dmg) return { id: c.comps[ci].id, obj: c, ci };
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); const p = c.comps[t.ci].expect.soloParts; const a = p[0].dmg; p[0].dmg = p[1].dmg; p[1].dmg = a; return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "compSoloBuffIds", label: "comp 卡（对照侧 buff 账本）", field: "expect.soloBuffIds 删一个真 id（**数字全不变**）",
    probe: /^对照侧 buff账本 \+/, cmpName: "cmpComp（soloBuffIds 账本支路）",
    find: (ctx) => {
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.comps || []).length; ci++) {
          const ids = c.comps[ci].expect && c.comps[ci].expect.soloBuffIds;
          if (Array.isArray(ids) && ids.length) return { id: c.comps[ci].id, obj: c, ci };
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); c.comps[t.ci].expect.soloBuffIds.splice(0, 1); return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "compBuffIds", label: "comp 卡（吃/中侧 buff 账本）", field: "expect.targetBuffIds 删一个真 id（**数字全不变**）",
    probe: /^吃\/中侧 buff账本 \+/, cmpName: "cmpComp（targetBuffIds 账本支路，v446）",
    find: (ctx) => {
      for (const c of ctx.cards || []) {
        for (let ci = 0; ci < (c.comps || []).length; ci++) {
          const ids = c.comps[ci].expect && c.comps[ci].expect.targetBuffIds;
          if (Array.isArray(ids) && ids.length) return { id: c.comps[ci].id, obj: c, ci };
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); c.comps[t.ci].expect.targetBuffIds.splice(0, 1); return c; },
    compare: (C, eng, copy, t) => C.cmpComp(eng, copy.comps[t.ci])
  },
  {
    kind: "rotationBuffIds", label: "rotation 卡（逐击 buff 账本）", field: "首个非空 expect.hits[hi].buffIds 删一个真 id（**数字全不变**）",
    probe: /^第 \d+ 行 .* buff账本 \+/, cmpName: "cmpRotation（逐击 buffIds 账本支路，v446）",
    find: (ctx) => {
      for (const r of ctx.roleRots || []) {
        const hits = (r.expect && r.expect.hits) || [];
        for (let hi = 0; hi < hits.length; hi++) {
          if (Array.isArray(hits[hi].buffIds) && hits[hi].buffIds.length) return { id: `${r.id} 第${hi + 1}行`, obj: r, hi };
        }
      }
      return null;
    },
    tamper: (t) => { const c = clone(t.obj); c.expect.hits[t.hi].buffIds.splice(0, 1); return c; },
    compare: (C, eng, copy) => C.cmpRotation(eng, copy)
  }
];

export const SELFTEST_KINDS = SELFTESTS.map((s) => s.kind);

/**
 * 跑一遍常驻反向自证。
 * @param {object} a.eng  core.openEngine() 的引擎
 * @param {object} a.ctx  { cards, roleRots, planRots }
 * @param {object} [a.comparators]  注入的比较器集合（默认用生产的那批；
 *        test-engine C455 的反向自证就是靠传一个「被摘掉某条支路」的假比较器，证明本清单不是白给的）
 * @returns {Array} 每项 { kind, card, detected, how, field, cmp, note }
 */
export function runSelftests({ eng, ctx, comparators = DEFAULT_COMPARATORS }) {
  const out = [];
  for (const st of SELFTESTS) {
    let rec = { kind: st.kind, card: "—", detected: false, how: "", field: st.field, cmp: st.cmpName };
    try {
      const t = st.find(ctx);
      if (!t) { rec.how = "选靶失败（没有可用的卡 → 这条自证形同虚设）"; out.push(rec); continue; }
      rec.card = t.id;
      const bad = st.tamper(t);
      const r = st.compare(comparators, eng, bad, t);
      const diffs = (r && r.diffs) || [];
      const own = diffs.filter((d) => st.probe.test(d));
      rec.detected = diffs.length > 0 && own.length === diffs.length;
      rec.how = diffs.length === 0
        ? "没抓到！改坏了但比较器 0 报警"
        : own.length !== diffs.length
          ? `抓是抓到了，但不是这条支路抓的（${diffs.length} 处差异里只有 ${own.length} 处属于 ${st.probe}）：${diffs[0]}`
          : diffs[0];
    } catch (e) {
      rec.how = "自证跑炸了：" + (e && e.message ? e.message : String(e));
    }
    out.push(rec);
  }
  return out;
}
