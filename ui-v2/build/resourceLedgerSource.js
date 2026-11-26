// 排轴资源试算：目前只接尘微之声。原版没有该资源池，伤害公式仍按选定技能结算。
import { dustGainSkills } from "../src/rotation/resourceRules.js"
export const resourceLedgerSource = String.raw`
    function resourceRule(row) {
      if (chrCN(row.chr) !== '漂泊者-衍射') return null;
      const skill = skillDef(row.chr, row.skill);
      if (!skill || row.skill === '进战') return null;
      const consumption = row.skill === 'e11' ? 50 : 0;
      return { key: 'roverDust', label: '尘微之声', cap: 100, minimum: consumption ? 51 : 0,
        consumption, unknownGain: ${JSON.stringify(dustGainSkills)}.includes(row.skill) };
    }
    function readResourceOverride(row, key, cap) {
      const value = row.resourceOverrides?.[key];
      if (value == null) return null;
      if (!Number.isInteger(value) || value < 0 || value > cap) throw new RangeError('资源手填值须为 0至' + cap + ' 的整数');
      return value;
    }
    function settleTrackedResource(ev, pools, records) {
      const rule = resourceRule(ev);
      if (!rule || !Number.isInteger(ev._rowIdx)) return;
      const opening = pools.get(rule.key) || 0;
      const manualBefore = readResourceOverride(ev, 'before', rule.cap);
      const manualSpend = readResourceOverride(ev, 'spend', rule.cap);
      const before = manualBefore ?? Math.max(opening, rule.minimum);
      const requested = manualSpend ?? rule.consumption;
      const spent = Math.min(before, requested);
      const gain = rule.unknownGain ? ev.resourceGain ?? null : null;
      const gained = Math.min(rule.cap - (before - spent), gain ?? 0);
      const after = before - spent + gained;
      pools.set(rule.key, after);
      records.push({ rowIndex: ev._rowIdx, opening, before, adjustment: before - opening,
        manualBefore, manualSpend, requested, spent, after, sufficient: before >= rule.minimum,
        gain, gained, unknownGain: rule.unknownGain && gain === null });
    }
`;
export function observeResourceLedger({ after, before }) {
  after('const spectroApplications = [];', '    const resourcePools = new Map(), resourceLedger = [];');
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', '        settleTrackedResource(ev, resourcePools, resourceLedger);');
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    resourceLedger,');
}
