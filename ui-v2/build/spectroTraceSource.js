// 光噪轨迹取自同一次 TL.applyEffects 调用及其原版事件轴行号。
export function observeSpectro({ before, after, replace }) {
  after('const effDetail = [];', '    const spectroApplications = [];')
  replace('duet: duet, onfieldChr: _hitOpts.onfieldChr, blaze: _blaze });', 'duet: duet, onfieldChr: _hitOpts.onfieldChr, blaze: _blaze, spectroApplications: spectroApplications });')
  replace('TL.convertEffectNow = function (eff, ev, targetState, nowActive, mechMap, hooksExt) {',
    'TL.convertEffectNow = function (eff, ev, targetState, nowActive, mechMap, hooksExt, _spectro) {')
  replace('TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap, hooksExt)',
    'TL.convertEffectNow(eff, ev, targetState, nowActive, mechMap, hooksExt, _spectro)')
  after('var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap, null, String(ev.chr || ""));', `
    const _spectro = eff === '光噪效应' && hooksExt?.spectroApplications && Number.isInteger(ev._rowIdx)
      ? { rowIndex: ev._rowIdx, effect: eff, before: _preSt, afterApply: targetState[eff].stacks } : null;
    if (_spectro) hooksExt.spectroApplications.push(_spectro);`)
  before('Mech.effectAdd(mechMap, ev.t || 0, eff, st, targetState, null);', `
    const _spectroReceiver = _spectro ? mechMap.get('赞妮')?.res : null;
    const _emberBefore = _spectroReceiver?.ember;
    const _yanBefore = _spectroReceiver?.yan;`)
  after('targetState[eff].nextTick = null;', `
    if (_spectro) {
      _spectro.conversion = { layers: st, damage: dmg, afterClear: targetState[eff].stacks };
      if (_spectroReceiver) _spectro.conversion.zani = {
        ember: _spectroReceiver.ember, emberBefore: _emberBefore, blazeGained: _spectroReceiver.yan - _yanBefore,
      };
    }`)
  before('          // 与旧内联一致：记进 appliedEffects（buffs 的 onEffect 门槛要用）', `
          if (name === '光噪效应' && hooks?.spectroApplications && Number.isInteger(ev._rowIdx)) {
            const _spectro = { rowIndex: ev._rowIdx, effect: name, before: Number(cur) || 0, afterApply: targetState[name]?.stacks || 0 };
            hooks.spectroApplications.push(_spectro);
            hooks.__targetSpectro = _spectro;
          }`)
  replace('const cv = TL.convertEffectNow(name, ev, targetState, nowActive, _mech)', `
              const _spectro = this?.__targetSpectro?.effect === name ? this.__targetSpectro : null;
              const cv = TL.convertEffectNow(name, ev, targetState, nowActive, _mech, { blaze: _blaze, spectroApplications }, _spectro)`)
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    spectroApplications,')
}
