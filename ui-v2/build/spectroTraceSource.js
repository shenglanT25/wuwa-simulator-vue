// 光噪轨迹取自同一次 TL.applyEffects 调用及其原版事件轴行号。
export function observeSpectro({ before, after, replace }) {
  after('const effDetail = [];', '    const spectroApplications = [];')
  replace('duet: duet, blaze: _blaze });', 'duet: duet, blaze: _blaze, spectroApplications: spectroApplications });')
  after('var rr = stackAdd(targetState, eff, n, ev.t || 0, teamHasQX, effCap);', `
    const _spectro = eff === '光噪效应' && hooksExt?.spectroApplications && Number.isInteger(ev._rowIdx)
      ? { rowIndex: ev._rowIdx, effect: eff, before: _preSt, afterApply: targetState[eff].stacks } : null;
    if (_spectro) hooksExt.spectroApplications.push(_spectro);`)
  before('Mech.effectAdd(mechMap, ev.t || 0, eff, st, targetState, null);', `
    const _spectroReceiver = _spectro ? mechMap.get('赞妮')?.res : null;
    const _emberBefore = _spectroReceiver?.ember;
    const _yanBefore = _spectroReceiver?.yan;`)
  after('targetState[eff].nextTick = null;      // 清零后重新挂上时再起跳字计时，避免残留 tick', `
    if (_spectro) {
      _spectro.conversion = { layers: st, damage: dC, afterClear: targetState[eff].stacks };
      if (_spectroReceiver) _spectro.conversion.zani = {
        ember: _spectroReceiver.ember, emberBefore: _emberBefore, blazeGained: _spectroReceiver.yan - _yanBefore,
      };
    }`)
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    spectroApplications,')
}
