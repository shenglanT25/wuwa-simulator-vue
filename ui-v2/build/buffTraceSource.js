// 记录原版乘区读取及角色受益资格，保留原账本字段。
export function observeBuffTrace({ before, after, replace }) {
  after('const appliedBuffIds = [];', `      const _buffReads = new Map(), _buffEligible = new Set(), _buffDecisions = new Map();
      const _buffDecision = b => {
        if (!_buffDecisions.has(b.id)) _buffDecisions.set(b.id, { instanceId: _bwTrace?.open.get(b.id)?.instanceId ?? null,
          zone: b.zone, value: null, matched: true, exclusionReason: "" });
        return _buffDecisions.get(b.id);
      };
      const _buffExclude = (b, reason) => { const d = _buffDecision(b); d.matched = false; if (!d.exclusionReason) d.exclusionReason = reason; };
      const _readBuff = (bb, value) => { const read = { id: bb.id, zone: bb.zone, value, effect: bb.effect, type: bb.type }; _buffReads.set(bb.id, read); _buffDecision(bb).value = value; };`)
  before('return _v;\n      };\n      /* ★ v485', '        _readBuff(bb, _v);')
  before('const _onFieldNow = (b.presence === "wearer" && opts && opts.onfieldChr)', '        _buffDecision(b);')
  replace('if (b.onlySkills && b.onlySkills.indexOf(sid) < 0) continue;', 'if (b.onlySkills && b.onlySkills.indexOf(sid) < 0) { _buffExclude(b, "技能不匹配"); continue; }')
  replace('if (b.scope === "onfield" && !_onFieldNow) continue;', 'if (b.scope === "onfield" && !_onFieldNow) { _buffExclude(b, "不在场"); continue; }')
  replace('if (b.scope === "backstage" && _onFieldNow) continue;', 'if (b.scope === "backstage" && _onFieldNow) { _buffExclude(b, "非后台命中"); continue; }')
  replace('if (!_moWho || modeOfChr(_moWho) !== b.onlyMode) continue;', 'if (!_moWho || modeOfChr(_moWho) !== b.onlyMode) { _buffExclude(b, "共鸣模态不匹配"); continue; }')
  replace('if (!b.scope && !Engine.Buff.presenceYes(b, chr, (opts && ("onfieldChr" in opts)) ? opts.onfieldChr : undefined)) continue;', 'if (!b.scope && !Engine.Buff.presenceYes(b, chr, (opts && ("onfieldChr" in opts)) ? opts.onfieldChr : undefined)) { _buffExclude(b, "登场条件不匹配"); continue; }')
  replace('if (!ownHit(b)) continue;\n        // 角色专属', 'if (!ownHit(b)) { _buffExclude(b, "目标或归属不匹配"); continue; }\n        // 角色专属')
  replace('if (!chrSame(b.chr, chr)) continue;', 'if (!chrSame(b.chr, chr)) { _buffExclude(b, "仅归属角色可享受"); continue; }')
  replace('if (_ownCfg.set !== b.fromSet) continue;', 'if (_ownCfg.set !== b.fromSet) { _buffExclude(b, "未装备对应套装"); continue; }')
  replace('if (!Engine.Buff.selfSetOwnedBy(b, chr)) continue;', 'if (!Engine.Buff.selfSetOwnedBy(b, chr)) { _buffExclude(b, "窗口实例归属不匹配"); continue; }')
  replace('if (!_targetEffects.some(function (name) {\n            const aliases = name === "霜渐效应" ? [name, "霜冻效应"] : [name];\n            return aliases.some(function (alias) { return (opts && opts.targetState && opts.targetState[alias] && opts.targetState[alias].stacks) > 0; });\n          })) continue;', 'if (!_targetEffects.some(function (name) {\n            const aliases = name === "霜渐效应" ? [name, "霜冻效应"] : [name];\n            return aliases.some(function (alias) { return (opts && opts.targetState && opts.targetState[alias] && opts.targetState[alias].stacks) > 0; });\n          })) { _buffExclude(b, "目标效应条件不满足"); continue; }')
  replace('if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) continue;', 'if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) { _buffExclude(b, "伤害类型不匹配"); continue; }')
  after('if (b.onlyTypes && !b.onlyTypes.some(function (t) { return sdTypes.indexOf(t) >= 0; })) { _buffExclude(b, "伤害类型不匹配"); continue; }', '        _buffEligible.add(b.id);')
  replace('if (b.onlyCoop && !_coopHit) continue;', 'if (b.onlyCoop && !_coopHit) { _buffExclude(b, "非协同攻击"); continue; }')
  replace('if (b.probWin && Engine.Damage.probWinP(b, opts) <= 0) continue;', 'if (b.probWin && Engine.Damage.probWinP(b, opts) <= 0) { _buffExclude(b, "概率窗口未命中"); continue; }')
  replace('if (b.onlyCastTypes && !b.onlyCastTypes.some(function (t) { return castTypes.indexOf(t) >= 0; })) continue;', 'if (b.onlyCastTypes && !b.onlyCastTypes.some(function (t) { return castTypes.indexOf(t) >= 0; })) { _buffExclude(b, "施放类型不匹配"); continue; }')
  replace('if (b.requires && !activeStates.has(b.requires)) continue;', 'if (b.requires && !activeStates.has(b.requires)) { _buffExclude(b, "所需状态未满足"); continue; }')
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
        const decision = _buffDecision(b);
        if (!decision.exclusionReason && status === 'red') decision.exclusionReason = "目标或归属不匹配";
        if (!decision.exclusionReason && status === 'character') decision.exclusionReason = "本次命中未读取该乘区";
        const contribution = status === 'skill' && read ? { instanceId: decision.instanceId, zone: read.zone, value: read.value } : null;
        if (contribution) _bwConsume(b.id, { t: _bwNow(), rowIdx: _bwCtx?.rowIdx ?? null }, read);
        return { id:b.id, name:b.name, status, value: read?.value, instanceId: decision.instanceId,
          zone: read?.zone ?? b.zone, matched: !decision.exclusionReason, exclusionReason: decision.exclusionReason,
          contribution };
      });
      for (const entry of _hitBuffPool) {
        const b = entry.buff;
        _buffTrace.push({ id:b.id, name:b.name, status:'red', value:null, instanceId:null, zone:b.zone,
          matched:false, exclusionReason:entry.exclusionReason, contribution:null });
      }
      const seenTrace = new Set(_buffTrace.map(t => t.id));
      for (const pair of _bwTrace?.pairDefs.values() || []) {
        if (seenTrace.has(pair.id)) continue;
        const prior = (_bwTrace.history || []).filter(w => w.id === pair.id && w.start <= _bwNow()).at(-1);
        if (!prior) continue;
        const expired = prior.end != null && prior.end < _bwNow();
        _buffTrace.push({ id:prior.id, name:prior.name, status:'red', value:null, instanceId:prior.instanceId,
          zone:prior.zone || "", matched:false, contribution:null,
          exclusionReason: expired ? "窗口已到期" : (prior.closeReason ? "窗口已清除" : "窗口未覆盖本次命中") });
      }
      _hitBuffTrace = _buffTrace;`)
  before('TL.record = function', '    let _hitBuffTrace = null; let _effectBuffTrace = null; let _hitBuffPool = []; let _hitBuffActiveIds = new Set();')
  before('const _pushThisHitNow = function () {', `        _hitBuffActiveIds = new Set(nowActive.map(b => b.id));
        _hitBuffPool = [...buffMap.values()].filter(b => !_hitBuffActiveIds.has(b.id)).map(b => {
          const prior = (_bwTrace?.history || []).filter(w => w.id === b.id && w.start <= ev.t).at(-1);
          const rawStart = Number(b.start), rawEnd = Number(b.end);
          const start = Number.isFinite(rawStart) ? rawStart : prior?.start;
          const end = Number.isFinite(rawEnd) ? rawEnd : prior?.end;
          const stop = Number.isFinite(prior?.closedAt) ? Math.min(end ?? Infinity, prior.closedAt) : end;
          let reason = "窗口未覆盖本次命中";
          if (Number.isFinite(stop) && ev.t > stop) reason = "窗口已到期";
          else if (Number.isFinite(start) && ev.t < start) reason = "窗口尚未开始";
          else if (b.target && String(b.target) !== currentTargetKey()) reason = "目标不匹配";
          else if (ev._offBuffIds && ev._offBuffIds.indexOf(b.id) >= 0) reason = "本行强制关闭";
          else if (b.gated) reason = "前置条件未满足";
          else if (b.suspendIf && Mech.buffSuspend && Mech.buffSuspend(b, ev.t, _mech)) reason = "本击暂时挂起";
          return { buff: b, exclusionReason: reason };
        });`)
  before('const _ap = ev.skipEffects ?', '        _effectBuffTrace = [];')
  after('if (_ap.dmg || (_ap.details && _ap.details.length)) pushEff(_ap.dmg, _ap.details, (ev.t || 0), ev.chr);', '        const _rowEffectBuffs = _ap.dmg > 0 ? [...new Set(_effectBuffTrace)] : []; _effectBuffTrace = null;')
  after('TL.record(ledger, ev, sd, r, nowActive, targetState);   // P3d', '        ledger.hits[ledger.hits.length - 1].effectBuffIds = _rowEffectBuffs;')
  before('if (b.zone === "effectdeep" && (_names.indexOf(b.effect) >= 0 || b.effect === "*")) deep += b.value;', '        if (_effectBuffTrace && b.value && ((["effect", "effectdeep"].includes(b.zone) && (_names.includes(b.effect) || b.effect === "*")) || (b.zone === "vuln" && _names.includes(b.type)))) _effectBuffTrace.push(b.id);')
  before('          r = (_execOK && _moOK)', '        _hitBuffTrace = null;')
  before('ledger.hits.push({', '      const _traceForHit = _hitBuffTrace; _hitBuffTrace = null;')
  after('buffIds: _applied.map(function (b) { return b.id; })', '        , buffTrace: _traceForHit')
}
