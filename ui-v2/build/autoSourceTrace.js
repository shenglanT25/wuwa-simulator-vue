// 在 Vue 切片内记录派生事件的真实来源轴行，只加来源记录，不改任何计算与命中字段。
// 原版 `expandAuto` 生成协同/重复/落地派生事件时已持有 `ev._rowIdx`，但只写了技能码；
// `attach`（同次施放追加段）同样只写了技能码。这里在事件上补 srcRow，并把
// 「命中下标 → 来源轴行」记在本次账本上，`hits` 仍与原版逐字段一致。
export function observeAutoSource({ replace, replaceAll, before, after }) {
  // 三种派生：落地追加、窗口重复、协同召唤（折枝墨鹤 / 坎特蕾拉水母）。
  replaceAll('srcSkill: String(ev.skill),', 'srcSkill: String(ev.skill), srcRow: ev._rowIdx,', 2)
  replace('for (const _aev of planAutoSummons(ev.chr, ev.skill, Number(ev.t) || 0, _trigAll, ev.note || "")) out.push(_aev);',
    'for (const _aev of planAutoSummons(ev.chr, ev.skill, Number(ev.t) || 0, _trigAll, ev.note || "")) out.push({ ..._aev, srcRow: ev._rowIdx });')
  before('if (ledger.startT === null) ledger.startT = ev.t;',
    // ★ H3（2026-12-12）：`attach` 记录现在也带 `srcRow`（供资源台账续末刻用），它的来源行由下面
    //   `attachedOf` 那一处记成 `'attach'`；这里跳过带 `attachOf` 的记录，避免同一条命中出现两条来源。
    "      if (ev.srcRow != null && ev.attachOf == null) (ledger.autoSources || (ledger.autoSources = [])).push([ledger.hits.length - 1, ev.srcRow, 'auto']);")
  after('ledger.hits[ledger.hits.length - 1].attachedOf = String(ev.skill);',
    "            (ledger.autoSources || (ledger.autoSources = [])).push([ledger.hits.length - 1, ev._rowIdx, 'attach']);")
  replace('hits: ledger.hits, cum: ledger.cum, cumSeries:',
    'autoSources: ledger.autoSources || [], hits: ledger.hits, cum: ledger.cum, cumSeries:')
}