// Only these legacy actions read the spend column. Every Zani action can set the pre-action pool.
export const blazeRowSource = String.raw`
    function hasBlaze(row) {
      return row.skill !== '进战' && chrCN(row.chr) === '赞妮';
    }
    function canSpendBlaze(row) {
      return hasBlaze(row) && ['z11', 'z12', 'z13'].includes(row.skill);
    }
    function readBlazeBefore(row) {
      const value = row.blazeBefore;
      if (value == null) return null;
      if (!hasBlaze(row) || !Number.isInteger(value) || value < 0 || value > 150) {
        throw new RangeError('释放前焰光须为 0 至 150 的整数，仅适用于赞妮动作');
      }
      return value;
    }
`;

export function observeBlaze({ replace, before, after }) {
  after('initTeam: initTeam, pre: pre, preAny: preAny, enter: enter, post: post, harm: harm, manual: manual, postAny: postAny,', `
        blazeCap(st, t) { return _max(st, 'yan', _env(st.res, null, t, {}, st)); },
        setBlaze(st, t, value) { _set(st, 'yan', value, _env(st.res, null, t, {}, st)); },`)
  before('const _pre = Math.max(0, Number(ev.pre) || 0);', `
    const _blazeState = hasBlaze(ev) ? _mech.get('赞妮') : null;
    const _blaze = _blazeState ? {
      opening: _blazeState.res.yan, manualBefore: ev.blazeBefore ?? null,
      conversions: [], spendMult: 0, spent: 0, actionGain: 0, refill: 0,
      requestedSpend: canSpendBlaze(ev) && ev.spend !== '' ? ev.spend ?? null : null,
    } : null;`)
  after('if (_mech.size && window.Mech) Mech.manual(_mech, ev, (ev.t || 0), _pre, _flag);', `
    if (_blaze) _blaze.afterManual = _blazeState.res.yan;`)
  // Write through the legacy setter before the action and keep the original conversion and spend rules.
  before('if (_combatIdx < _combatAt.length && _combatAt[_combatIdx] <= (ev.t || 0) + 1e-9) {', `
    if (_blaze) {
      _blaze.cap = Mech.blazeCap(_blazeState, ev.t || 0);
      if (_blaze.manualBefore != null) Mech.setBlaze(_blazeState, ev.t || 0, _blaze.manualBefore);
      _blaze.appliedBefore = _blazeState.res.yan;
    }`)
  before('const _ap = ev.skipEffects ? { dmg: 0, details: [] }', `
    if (_blaze) _blaze.beforeEffects = _blazeState.res.yan;`)
  replace('nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet, onfieldChr: _hitOpts.onfieldChr });',
    'nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet, onfieldChr: _hitOpts.onfieldChr, blaze: _blaze });')
  const convert = 'Mech.effectAdd(mechMap, ev.t || 0, eff, st, targetState, null);'
  replace('TL.convertEffectNow = function (eff, ev, targetState, nowActive, mechMap) {',
    'TL.convertEffectNow = function (eff, ev, targetState, nowActive, mechMap, hooksExt) {')
  replace('TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap)',
    'TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap, hooksExt)')
  before(convert, `
    const _blaze = hooksExt?.blaze;
    const _blazePool = _blaze ? mechMap.get('赞妮').res : null;
    const _blazeBefore = _blazePool?.yan;`)
  after(convert, `
    if (_blazePool) _blaze.conversions.push({ effect: eff, layers: st, gained: _blazePool.yan - _blazeBefore });`)

  before('          r = (_execOK && _moOK)', `
    if (_blaze) {
      _blaze.before = _blaze.after = _blaze.afterRules = _blazeState.res.yan;
      if (_hitOpts.mech) _hitOpts.mech.blazeTrace = _blaze;
    }`)
  before('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', `
    if (_blaze && _hitOpts.mech) delete _hitOpts.mech.blazeTrace;`)
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', `
    if (_blaze) ledger.hits.at(-1).blaze = _blaze;`)

  after('token.bhDone = true;', '    const _blaze = token.blazeTrace;')
  replace('if (rule.add) for (const z in rule.add) out[z] = (out[z] || 0) + Number(_num(rule.add[z], envB));', `
    if (rule.add) for (const z in rule.add) {
      const previous = out[z] || 0;
      const value = Number(_num(rule.add[z], envB));
      out[z] = previous + value;
      if (_blaze && z === 'multAdd' && /\\bres\\.lastUse\\b/.test(rule.add[z])) _blaze.spendMult += value;
    }`)
  const step = '_steps(st, rule, envB, token.t, targetState, token.hooks);'
  before(step, `
    const _blazeTake = _blaze && Object.hasOwn(rule.take || {}, 'yan');
    if (_blazeTake) _blaze.before = st.res.yan;
    const _blazeC6 = _blaze && !st.res.c6used;
    const _blazeBeforeStep = _blaze ? st.res.yan : 0;`)
  after(step, `
    if (_blazeTake) {
      _blaze.after = st.res.yan;
      _blaze.spent += _blaze.before - _blaze.after;
    }
    if (_blazeC6 && st.res.c6used) _blaze.refill += st.res.yan - _blazeBeforeStep;`)
  before('        }\n        for (const m of st.mods) {\n          if (!m.add) continue;',
    '          if (_blaze) _blaze.afterRules = st.res.yan;')
  after('const _resAdd = (opts && opts.segmentResOnce === false) ? 0 : _resAddAll;', `
    const _blazeFinal = opts?.mech?.blazeTrace;
    if (_blazeFinal && sd.resPerPoint) {
      _blazeFinal.resourcePoints = _resLv;
      _blazeFinal.resourceMult = _resAddAll;
    }`)
  after('const _ovBase = (multOverride != null && multOverride >= 0);', `
    if (_blazeFinal && _ovBase && _blazeFinal.spendMult) {
      _blazeFinal.overriddenSpendMult = _blazeFinal.spendMult;
      _blazeFinal.spendMult = 0;
    }`)

  // 只插入焰光观测字段；原版 hooks（含 appliedNow）及 postAny 调用原样保留。
  // ★ parallel/skill-segments（阶段 3b）：段事件跳过 `Mech.post` ⇒ 锚点跟到新行（判据不变：仍是「原版 post 调用」这一处）
  const postHooks = 'let _mp = ev._segChild ? null : Mech.post(_mech, ev, sd, _tEv, targetState, nowActive,\n            { '
  replace(postHooks, `${postHooks}blaze: _blaze, `)
  const postStep = 'const removed = _steps(st, rule, env, t, targetState, hooks);'
  before(postStep, `
    const _blaze = hooks?.blaze;
    const _blazeBeforeStep = _blaze ? st.res.yan : 0;`)
  after(postStep, `
    if (_blaze && Object.hasOwn(rule.gain || {}, 'yan')) _blaze.actionGain += st.res.yan - _blazeBeforeStep;
    if (_blaze && rule.set?.c6used === true) _blaze.refill += st.res.yan - _blazeBeforeStep;`)
  // ★ 集成胶水（lane-ev1）：EV1 在主循环 `}` 之后插了「轴末尾补派事件 + modeTLEnd()」，
//   原锚点（`}` + `const endT`）不再相邻。快照必须仍在**主循环体内最后一行**（`_blaze` 是 iteration 局部），
//   所以锚点 = 旧 `}` + EV1 新增块的注释首行（两行都唯一；锚点再变会显式报错，不会静默跳过）。
  before('      }\n      // ★ lane-ev1：轴末尾之后还剩的事件行',
    '        if (_blaze) _blaze.remaining = _blazeState.res.yan;')
}
