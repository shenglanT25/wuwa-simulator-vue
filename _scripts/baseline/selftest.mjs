// _scripts/baseline/selftest.mjs —— 常驻反向自证清单（v443 F5 扩容：5 类 → 8 类）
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

/** 8 类改坏项（kind 进 report/latest.json 的 selftest 数组，保持旧字段形状） */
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
