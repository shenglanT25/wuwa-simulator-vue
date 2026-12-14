// 排轴资源试算（尘微之声）—— ★ wanderer-resources（2026-12-10）起**读引擎真资源**，不再自己攒池子。
//
// 背景（改前）：原版没有【尘微之声】资源池，这里用一条**独立账本**（`pools` Map，从 0 起、旋音自动补到 51）演练
//   「攒条 → 旋音扣 50 → 飞轮/回声继承余量」。2026-12-10 的 wanderer-resources 批把【尘微之声】做成**引擎真资源**
//   （`DATA_STATES.漂泊者-衍射.res.cw`：上限 100、默认满值、旋音 e11 扣 50、回复走轴级输入 `wdCwHit`），
//   同一件事出现两本账（界面说 51、引擎其实 100）⇒ 本文件改成**只读引擎**（口径统一，不双算）。
//
// 新口径（唯一真相 = 引擎）：
//   · `opening`（本行起始）= 引擎在本行行首的快照（`resourceStateSource` 的 `_rsOpen.before`：
//     已含**轴行字段**（`cw`）、**行级资源覆盖**（`resourceStateOverrides`）、以及前面所有行的规则结果）；
//   · `before`（释放前）= `opening`，除非玩家在本行「释放前资源」选了手动（`row.resourceOverrides.before`，
//     只改**展示口径**，不动引擎 —— 要改真值请用行资源覆盖）；
//   · `after`（释放后）/ `spent`（实际扣除）/ `gained`（动作入账）= **引擎真值**：
//     `spent = before − after`、`gained = after − before + spent`；
//   · `sufficient` = `before >= rule.minimum`（旋音要求「超过 50 点」）—— 只做提示，
//     引擎按 Wu 口径**不因资源不足吞技能**（技能已进轴即按释放结算）。
// ★ 生成规则（`input.resourceRules`，每技能点数）**不再是独立账本**：它由本函数写成引擎真值
//   （`Mech.stateSet`，与规则侧 `_set` 同一个入口：按 max 夹取），所以「界面读数」与「资源面板/账本」始终是同一份；
//   与轴级输入 `wdCwHit` 的关系 = **本表优先**（填了本表就按本表写，不叠加）。
import { dustGainSkills } from "../src/rotation/resourceRules.js"
export const resourceLedgerSource = String.raw`
    // 尘微之声 = 引擎真资源（DATA_STATES 的键）；这里只声明「展示口径」。
    function resourceRule(row) {
      if (chrCN(row.chr) !== '漂泊者-衍射') return null;
      const skill = skillDef(row.chr, row.skill);
      if (!skill || row.skill === '进战') return null;
      return { key: 'cw', label: '尘微之声', cap: 100,
        consumption: row.skill === 'e11' ? 50 : 0,
        minimum: row.skill === 'e11' ? 51 : 0,
        unknownGain: ${JSON.stringify(dustGainSkills)}.includes(row.skill) };
    }
    function readResourceOverride(row, key, cap) {
      const value = row.resourceOverrides?.[key];
      if (value == null) return null;
      if (!Number.isInteger(value) || value < 0 || value > cap) throw new RangeError('资源手填值须为 0至' + cap + ' 的整数');
      return value;
    }
    // ev：本次事件；records：输出账本；mech：引擎声明态（_mech）；openRow：本行行首记录（_rsOpen，含 before 快照）
    function settleTrackedResource(ev, records, mech, openRow) {
      const rule = resourceRule(ev);
      if (!rule || !Number.isInteger(ev._rowIdx)) return;
      const cn = '漂泊者-衍射', key = rule.key;
      const st = (mech && mech.get) ? mech.get(cn) : null;
      if (!st || !st.res || typeof st.res[key] !== 'number') return;   // 没声明这条资源 ⇒ fail-closed，不造假
      const round6 = v => Math.round(v * 1e6) / 1e6;
      // ① 生成规则（规划输入）→ **写引擎真值**（本表优先于轴级 wdCwHit；不叠加）
      const rg = (ev.resourceGain == null) ? null : Number(ev.resourceGain);
      if (rg != null && Number.isFinite(rg) && rg > 0 && window.Mech && Mech.stateSet) {
        const cur = Number(st.res[key]) || 0;
        Mech.stateSet(mech, cn, key, Math.min(rule.cap, cur + rg), ev.t || 0, 'gain');
      }
      // ② 其余全部读引擎真值
      const after = Number(st.res[key]) || 0;
      const snap = (openRow && openRow.before && openRow.before[cn]) || {};
      const opening = (typeof snap[key] === 'number') ? snap[key] : after;   // 行首引擎快照
      const manualBefore = readResourceOverride(ev, 'before', rule.cap);
      const manualSpend = readResourceOverride(ev, 'spend', rule.cap);
      const before = (manualBefore != null) ? manualBefore : opening;
      const requested = (manualSpend != null) ? manualSpend : rule.consumption;
      const spent = Math.max(0, round6(before - after));               // 引擎真的扣了多少
      const gained = Math.max(0, round6(after - before + spent));      // 引擎真的回了多少
      records.push({ rowIndex: ev._rowIdx, opening: opening, before: before, adjustment: round6(before - opening),
        manualBefore: manualBefore, manualSpend: manualSpend, requested: requested, spent: spent, after: after,
        sufficient: before >= rule.minimum,
        gain: gained > 0 ? gained : null, gained: gained,
        unknownGain: rule.unknownGain && gained === 0 && rg == null,
        engine: true });
    }
`;
export function observeResourceLedger({ after, before }) {
  after('const spectroApplications = [];', '    const resourceLedger = [];');
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d',
    '        settleTrackedResource(ev, resourceLedger, _mech, _rsOpen);');
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    resourceLedger,');
}