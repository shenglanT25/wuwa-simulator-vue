// 只给 Vue 所用的原版切片加观测。锚点变动时显式报错，避免静默显示错账。
export function observeBlaze(source) {
  function replace(anchor, code) {
    const index = source.indexOf(anchor)
    if (index < 0 || source.indexOf(anchor, index + anchor.length) >= 0) {
      throw new Error(`原版焰光观测锚点缺失或重复：${anchor}`)
    }
    source = source.slice(0, index) + code + source.slice(index + anchor.length)
  }
  function before(anchor, code) { replace(anchor, `${code}\n${anchor}`) }
  function after(anchor, code) { replace(anchor, `${anchor}\n${code}`) }

  before('const _pre = Math.max(0, Number(ev.pre) || 0);', `
    const _blazeState = ev.skill === 'z13' && chrCN(ev.chr) === '赞妮' ? _mech.get('赞妮') : null;
    const _blaze = _blazeState ? { opening: _blazeState.res.yan, conversions: [], spendMult: 0 } : null;`)
  after('if (_mech.size && window.Mech) Mech.manual(_mech, ev, (ev.t || 0), _pre, _flag);', `
    if (_blaze) _blaze.afterManual = _blazeState.res.yan;`)
  before('const _ap = ev.skipEffects ? { dmg: 0, details: [] }', `
    if (_blaze) _blaze.beforeEffects = _blazeState.res.yan;`)
  replace('nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet });',
    'nowActive, _mech, teamHasFX, { buffMap: buffMap, duet: duet, blaze: _blaze });')
  const convert = 'Mech.effectAdd(mechMap, ev.t || 0, eff, st, targetState, null);'
  before(convert, `
    const _blaze = hooksExt?.blaze;
    const _blazePool = _blaze ? mechMap.get('赞妮').res : null;
    const _blazeBefore = _blazePool?.yan;`)
  after(convert, `
    if (_blazePool) _blaze.conversions.push({ effect: eff, layers: st, gained: _blazePool.yan - _blazeBefore });`)

  before('const r = (_execOK && _moOK)', `
    if (_blaze && _hitOpts.mech) _hitOpts.mech.blazeTrace = _blaze;`)
  before('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', `
    if (_blaze && _hitOpts.mech) delete _hitOpts.mech.blazeTrace;`)
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', `
    if (_blaze && Number.isFinite(_blaze.resourceMult)) ledger.hits.at(-1).blaze = _blaze;`)

  after('token.bhDone = true;', `
    const _blaze = token.blazeTrace;
    if (_blaze) {
      _blaze.before = st.res.yan;
      _blaze.after = st.res.yan;
    }`)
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
    if (_blazeTake) _blaze.before = st.res.yan;`)
  after(step, '    if (_blazeTake) _blaze.after = st.res.yan;')
  before('        }\n        for (const m of st.mods) {\n          if (!m.add) continue;',
    '          if (_blaze) _blaze.afterRules = st.res.yan;')
  after('const _resAdd = (sd.resPerPoint && _resLv > 0) ? (sd.resPerPoint * _resLv * (1 + resBoost)) : 0;', `
    const _blazeFinal = opts?.mech?.blazeTrace;
    if (_blazeFinal && Number.isFinite(_blazeFinal.afterRules)) {
      _blazeFinal.resourcePoints = _resLv;
      _blazeFinal.resourceMult = _resAdd;
      _blazeFinal.requestedSpend = opts.mech.spend;
    }`)
  after('const _ovBase = (multOverride != null && multOverride >= 0);', `
    if (_blazeFinal && _ovBase) {
      _blazeFinal.overriddenSpendMult = _blazeFinal.spendMult;
      _blazeFinal.spendMult = 0;
    }`)
  return source
}
