// 记录原版乘区读取及角色受益资格，保留原账本字段。
export function observeBuffTrace({ before, after }) {
  after('const appliedBuffIds = [];', '      const _buffReads = new Map(), _buffEligible = new Set();')
  before('const zoneValOf = function (bb) {', '      const _readBuff = (bb, value) => { _buffReads.set(bb.id, { id: bb.id, zone: bb.zone, value, effect: bb.effect, type: bb.type }); };')
  before('return _v;\n      };\n      /* ★ v485', '        _readBuff(bb, _v);')
  before('if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) continue;', '        _buffEligible.add(b.id);')
  before('return { dmgVal, oneHit, times: _times, mult, atk, dmgMult, deepMult, vulnMult, finalMult, critExp, critRate, defF, resF, redF, fixDmg, types: sdTypes, castTypes: castTypes, appliedBuffIds: appliedBuffIds,', `
      const _buffTrace = [...activeBuffs].map(b => {
        const read = _buffReads.get(b.id);
        let status = _buffEligible.has(b.id) ? 'character' : 'unknown';
        if (['harm','utility','effCap','effectSettle','effectSettleOnce','skillBoostMult','skilldeep','vuln'].includes(b.zone)) status = 'unknown';
        if (!ownHit(b)) status = 'red';
        if (b.requires && !activeStates.has(b.requires)) status = 'red';
        if (read && read.value) {
          const zone = read.zone;
          const normal = ['def','res','crit','cdm','atk','fixAtk','hpPct','defPct','mult','multAdd','multType','resBoost','dmg','elem','skill','deep','elemdeep','effect','effectdeep','final','fixDmg'].includes(zone);
          if (normal) {
            const used = !(['effect','effectdeep'].includes(zone) && read.effect !== sdEffect)
              && !(zone === 'elemdeep' && sdEffect)
              && !(noBuff && ['dmg','elem','skill','deep','elemdeep','effect','effectdeep','final'].includes(zone))
              && !(['atk','fixAtk'].includes(zone) && _scaledBase)
              && !(zone === 'hpPct' && _scale !== 'life') && !(zone === 'defPct' && _scale !== 'def')
              && !(zone === 'crit' && CRIT_MODE === 'crit')
              && !(['mult','multAdd','multType'].includes(zone) && _ovBase)
              && !(zone === 'resBoost' && !_resAdd);
            status = used && dmgVal > 0 ? 'skill' : 'character';
          }
        }
        return { id:b.id, name:b.name, status, value: read?.value };
      });
      _hitBuffTrace = _buffTrace;`)
  before('TL.record = function', '    let _hitBuffTrace = null; let _effectBuffTrace = null;')
  before('const _ap = ev.skipEffects ?', '        _effectBuffTrace = [];')
  after('if (_ap.dmg || (_ap.details && _ap.details.length)) pushEff(_ap.dmg, _ap.details, (ev.t || 0), ev.chr);', '        const _rowEffectBuffs = _ap.dmg > 0 ? [...new Set(_effectBuffTrace)] : []; _effectBuffTrace = null;')
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', '        ledger.hits[ledger.hits.length - 1].effectBuffIds = _rowEffectBuffs;')
  before('if (b.zone === "effectdeep" && (_names.indexOf(b.effect) >= 0 || b.effect === "*")) deep += b.value;', '        if (_effectBuffTrace && b.value && ((["effect", "effectdeep"].includes(b.zone) && (_names.includes(b.effect) || b.effect === "*")) || (b.zone === "vuln" && _names.includes(b.type)))) _effectBuffTrace.push(b.id);')
  before('          r = (_execOK && _moOK)', '        _hitBuffTrace = null;')
  before('ledger.hits.push({', '      const _traceForHit = _hitBuffTrace; _hitBuffTrace = null;')
  after('buffIds: _applied.map(function (b) { return b.id; })', '        , buffTrace: _traceForHit')
}
