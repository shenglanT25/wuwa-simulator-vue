// 只读旁路：把引擎 pushEff 已有的效应归属（ownMap/by）按明细顺序投影给 UI，
// 不改 effDetail 原对象，也不参与任何数值计算。
export function observeEffectOwner({ before, after }) {
  after('const effDetail = [];', '    const effectOwners = [];')
  after('effDetail.push(_pe);', `
            const __uiOwn = (ownMap && ownMap[_pe && _pe.name]) || null;
            effectOwners.push({ index: effDetail.length - 1, owner: String(__uiOwn && __uiOwn.by || ""),
              why: String(__uiOwn && __uiOwn.why || ""), by: String(chr || ""), src: String(src || "pushEff"),
              owners: Array.isArray(__uiOwn && __uiOwn.owners) ? __uiOwn.owners.slice() : [],
              split: !!(__uiOwn && __uiOwn.split),
              effect: String(_pe && _pe.name || ""), t: Number(_pe && _pe.t) || 0 });`)
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    effectOwners,')
}
