// 记录原版乘区读取及角色受益资格，保留原账本字段。
export function observeBuffTrace({ before, after, replace }) {
  after('const appliedBuffIds = [];', `      const _buffReads = new Map(), _buffEligible = new Set(), _buffDecisions = new Map();
      const _buffDecision = b => {
        if (!_buffDecisions.has(b.id)) _buffDecisions.set(b.id, { instanceId: _bwTrace?.open.get(b.id)?.instanceId ?? null,
          zone: b.zone, value: null, matched: true, used: false, exclusionReason: "" });
        return _buffDecisions.get(b.id);
      };
      const _buffExclude = (b, reason) => { const d = _buffDecision(b); d.matched = false; if (!d.exclusionReason) d.exclusionReason = reason; };
      const _buffKind = b => {
        if (b.fromSet) return 'set';
        if (b.chain) return 'chain';
        if (b.skill === 'q') return 'firstEcho';
        if (String(b.id).startsWith('wp:')) return 'weapon';
        for (const def of Object.values(window.DATA_STATES || {})) {
          for (const rule of def.rules || []) for (const bf of rule.buff || []) if (bf.id === b.id) {
            if (rule.chainMin) return 'chain';
            if (/固有/.test(bf.name || '')) return 'innate';
            if (/^ss_yanlan/.test(b.id)) return 'outro';
            if (/^sui_effcap/.test(b.id) && /山河水境/.test(def.status || '')) return 'liberation';
            const skills = [bf.skill, ...(bf.skills || []), ...(Array.isArray(rule.when?.skills) ? rule.when.skills : [rule.when?.skill])].filter(Boolean).map(String);
            if (skills.some(skill => /^延/.test(skill)) || skills.some(skill => /^xw/i.test(skill))) return 'outro';
            if (skills.some(skill => /^变/.test(skill))) return 'intro';
            if (skills.some(skill => /^r\d*$/i.test(skill))) return 'liberation';
            if (skills.some(skill => /^e\d*$/i.test(skill))) return 'skill';
            if (skills.some(skill => /^(a|z)\d*$/i.test(skill))) return 'normal';
            if (/固有/.test(def.note || '')) return 'innate';
          }
          for (const stack of Object.values(def.stack || {})) if ((stack.buff || []).some(bf => bf.id === b.id)) {
            if (stack.whenSet) return 'set';
            if (/固有/.test(stack.note || '')) return 'innate';
          }
        }
        return null;
      };
      const _buffAction = b => {
        if (b.condText) return b.condText;
        if (b.effect) return '附加' + b.effect + '后';
        if (b.onEffect || /附加效应/.test(b.name || '')) {
          const effect = b.onEffect && b.onEffect !== '*' ? b.onEffect : b.type && /效应/.test(b.type) ? b.type : '效应';
          return '附加' + effect + '后';
        }
        return b.desc || '';
      };
      const _buffUse = b => { const d = _buffDecision(b); if (d.matched) d.used = true; };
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
  // 使用证据必须落在生产真实累积点，而不是 zoneValOf 的预读；资格通过但本击未使用保持 matched=true。
  replace('case "atk": atkPct += zoneValOf(b); break;', 'case "atk": _buffUse(b); atkPct += zoneValOf(b); break;')
  replace('case "dmg": dmg += zoneValOf(b); break;', 'case "dmg": _buffUse(b); dmg += zoneValOf(b); break;')
  replace('case "elem": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elem += zoneValOf(b); break;', 'case "elem": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) { _buffExclude(b, "属性不匹配"); break; } _buffUse(b); elem += zoneValOf(b); break;')
  replace('if (_st && !_st.some(function (t) { return sdTypes.indexOf(t) >= 0; })) break;\n            skillType += zoneValOf(b);', 'if (_st && !_st.some(function (t) { return sdTypes.indexOf(t) >= 0; })) { _buffExclude(b, "技能类型不匹配"); break; }\n            _buffUse(b); skillType += zoneValOf(b);')
  replace('case "hpPct": hpPct += zoneValOf(b); break;', 'case "hpPct": _buffUse(b); hpPct += zoneValOf(b); break;')
  replace('case "defPct": defPct += zoneValOf(b); break;', 'case "defPct": _buffUse(b); defPct += zoneValOf(b); break;')
  replace('case "defMult": defMult += zoneValOf(b); break;', 'case "defMult": _buffUse(b); defMult += zoneValOf(b); break;')
  replace('case "deep": deep += zoneValOf(b); break;', 'case "deep": _buffUse(b); deep += zoneValOf(b); break;')
  replace('case "effectdeep": elemAcc.effectdeep[b.effect || ""] = (elemAcc.effectdeep[b.effect || ""] || 0) + zoneValOf(b); break;', 'case "effectdeep": _buffUse(b); elemAcc.effectdeep[b.effect || ""] = (elemAcc.effectdeep[b.effect || ""] || 0) + zoneValOf(b); break;')
  replace('case "effect": elemAcc.effect[b.effect || ""] = (elemAcc.effect[b.effect || ""] || 0) + zoneValOf(b); break;', 'case "effect": _buffUse(b); elemAcc.effect[b.effect || ""] = (elemAcc.effect[b.effect || ""] || 0) + zoneValOf(b); break;')
  replace('case "elemdeep": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; elemdeep += zoneValOf(b); break;', 'case "elemdeep": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) { _buffExclude(b, "属性不匹配"); break; } _buffUse(b); elemdeep += zoneValOf(b); break;')
  replace('case "def": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; defIgn += zoneValOf(b); break;', 'case "def": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) { _buffExclude(b, "属性不匹配"); break; } _buffUse(b); defIgn += zoneValOf(b); break;')
  replace('case "fixAtk": fixAtkBuff += zoneValOf(b); break;', 'case "fixAtk": _buffUse(b); fixAtkBuff += zoneValOf(b); break;')
  replace('if (_sdT && !_sdT.some(function (t) { return sdTypes.indexOf(t) >= 0; })) break;\n            skilldeep += zoneValOf(b); break;', 'if (_sdT && !_sdT.some(function (t) { return sdTypes.indexOf(t) >= 0; })) { _buffExclude(b, "技能类型不匹配"); break; }\n            _buffUse(b); skilldeep += zoneValOf(b); break;')
  replace('case "vuln": if (!b.type) vuln += zoneValOf(b); break;', 'case "vuln": if (!b.type) { _buffUse(b); vuln += zoneValOf(b); } break;')
  replace('case "crit": crit += zoneValOf(b); break;', 'case "crit": _buffUse(b); crit += zoneValOf(b); break;')
  replace('case "cdm": cdm += zoneValOf(b); break;', 'case "cdm": _buffUse(b); cdm += zoneValOf(b); break;')
  replace('case "res": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) break; res += zoneValOf(b); break;', 'case "res": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性" && b.elemType !== sd.elem) { _buffExclude(b, "属性不匹配"); break; } _buffUse(b); res += zoneValOf(b); break;')
  replace('case "resBoost": resBoost += zoneValOf(b); break;', 'case "resBoost": _buffUse(b); resBoost += zoneValOf(b); break;')
  replace('case "fixDmg": fixDmg += zoneValOf(b); break;', 'case "fixDmg": _buffUse(b); fixDmg += zoneValOf(b); break;')
  replace('case "mult": multBoost += zoneValOf(b); break;', 'case "mult": _buffUse(b); multBoost += zoneValOf(b); break;')
  replace('if (!b.skillTypes || b.skillTypes.some(t => sdTypes.indexOf(t) >= 0)) multBoost += zoneValOf(b);', 'if (!b.skillTypes || b.skillTypes.some(t => sdTypes.indexOf(t) >= 0)) { _buffUse(b); multBoost += zoneValOf(b); } else _buffExclude(b, "倍率类型不匹配");')
  replace('case "multAdd": multAdd += zoneValOf(b); break;', 'case "multAdd": _buffUse(b); multAdd += zoneValOf(b); break;')
  replace('case "skillBoostMult":', 'case "skillBoostMult":')
  replace('if (b.type) skillBoostMult[typeOf(b.type)] = (skillBoostMult[typeOf(b.type)] || 0) + zoneValOf(b);', 'if (b.type) { _buffUse(b); skillBoostMult[typeOf(b.type)] = (skillBoostMult[typeOf(b.type)] || 0) + zoneValOf(b); }')
  replace('case "final": fin += zoneValOf(b); break;', 'case "final": _buffUse(b); fin += zoneValOf(b); break;')
  replace('if (b.zone === "skilldeep" && b.type && typeHit(b.type)) deepMult += zoneValOf(b);', 'if (b.zone === "skilldeep" && b.type && typeHit(b.type)) { _buffUse(b); deepMult += zoneValOf(b); }')
  replace('if (b.zone === "vuln" && b.type && typeHit(b.type)) vuln += zoneValOf(b);', 'if (b.zone === "vuln" && b.type && typeHit(b.type)) { _buffUse(b); vuln += zoneValOf(b); }')
  before('return { dmgVal, oneHit, times: _times, mult, atk, dmgMult, deepMult, vulnMult, finalMult, critExp, critRate, defF, resF, redF, fixDmg, types: sdTypes, castTypes: castTypes, appliedBuffIds: appliedBuffIds,', `
      const _buffHitId = ++_bwHitSeq;
      const _buffTrace = [...activeBuffs].map(b => {
        const read = _buffReads.get(b.id);
        const decision = _buffDecision(b);
        if (decision.used) {
          const effectMatches = !["effect", "effectdeep"].includes(read?.zone)
            || (!!sdEffect && (read?.effect === "*" || read?.effect === sdEffect));
          const typedSkillMatches = read?.zone !== "skilldeep" || (b.type && typeHit(b.type));
          const boostMatches = read?.zone !== "skillBoostMult" || (b.type && sdTypes.includes(typeOf(b.type)) && (skillTypeByType[typeOf(b.type)] || 0) > 0);
          const scalingMatches = !(["atk", "fixAtk"].includes(read?.zone) && _scaledBase)
            && !(read?.zone === "hpPct" && _scale !== "life") && !(read?.zone === "defPct" && _scale !== "def");
          const gateMatches = !(read?.zone === "crit" && CRIT_MODE === "crit")
            && !(["mult", "multAdd", "multType"].includes(read?.zone) && _ovBase)
            && !(read?.zone === "resBoost" && !_resAdd)
            && !(read?.zone === "elemdeep" && sdEffect)
            && !(noBuff && ["dmg", "elem", "skill", "deep", "elemdeep", "effect", "effectdeep", "final"].includes(read?.zone));
          if (!effectMatches) { decision.unusedReason = sdEffect ? "效应名不匹配" : "本次命中不是效应伤害"; decision.used = false; }
          else if (!typedSkillMatches) { decision.unusedReason = "技能类型不匹配"; decision.used = false; }
          else if (!boostMatches) { decision.unusedReason = "技能增伤类型不匹配"; decision.used = false; }
          else if (!scalingMatches) { decision.unusedReason = "本次命中不使用该基准乘区"; decision.used = false; }
          else if (!gateMatches) { decision.unusedReason = "本次命中未读取该乘区"; decision.used = false; }
        }
        const status = decision.used && dmgVal > 0 ? 'skill' : decision.matched ? 'character' : 'red';
        if (!decision.exclusionReason && status === 'red') decision.exclusionReason = "目标或归属不匹配";
        if (!decision.exclusionReason && status === 'character') decision.exclusionReason = decision.unusedReason || "本次命中未读取该乘区";
        const contribution = status === 'skill' && read ? { instanceId: decision.instanceId, zone: read.zone, value: read.value } : null;
        if (contribution) _bwConsume(b.id, { t: _bwNow(), rowIdx: _bwCtx?.rowIdx ?? null, hitId: _buffHitId }, read);
        return { id:b.id, name:b.name, status, value: read?.value, instanceId: decision.instanceId,
          zone: read?.zone ?? b.zone, matched: decision.matched, exclusionReason: decision.exclusionReason,
          contribution, chr:b.chr || null, who:b.who || null,
          owner:b.owner || b.instOf || Engine.Buff.cfgOf(b) || b.who || null,
          fromSet:b.fromSet || null, chain:b.chain || null, skill:b.skill || null,
          sourceKind:_buffKind(b), sourceAction:_buffAction(b) };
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
