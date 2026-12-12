// 配置资格独立于本轴是否已经触发。时间、触发动作和动态条件仍由原版结算。
export const rowBuffCandidatesSource = String.raw`
    function rowBuffCandidates(row, result, hits) {
      const tc = manualTeamCtx();
      const liveIds = new Set(hits.flatMap(hit => hit.detail?.appliedBuffIds ?? []));
      const { groups } = collectManualBuffs(row, tc, liveIds);
      const buffs = Object.fromEntries(Object.keys(groups).map(group => [group, []]));
      const windows = new Set(result.buffs.map(buff => buff.id));
      const effectIds = new Set(hits.flatMap(hit => hit.effectBuffIds ?? []));
      const history = Array.isArray(result.buffWindowHistory) ? result.buffWindowHistory : [];
      // 动态规则 Buff 只有真开过窗才进候选；否则终态快照里已过期/已撤销的条目会从行检查器消失。
      const dynamicSeen = new Set(Object.values(groups).flat().map(entry => entry.b.id));
      for (const [owner, def] of Object.entries(window.DATA_STATES || {})) {
        for (const rule of def.rules || []) {
          for (const bf of rule.buff || []) {
            if (!bf || bf.off || !bf.id || bf.id.includes('{') || dynamicSeen.has(bf.id)) continue;
            const traced = history.find(window => window.id === bf.id);
            if (!traced) continue;
            const b = Object.assign({}, bf, { chr: bf.chr || owner, name: traced.name || bf.name });
            groups[chrSame(owner, row.chr) ? 'selfOther' : 'teamSkill'].push({ b, owner, state: 'auto' });
            dynamicSeen.add(bf.id);
          }
        }
      }
      // 候选区显示真实开窗来源：当前覆盖窗取最近一次开窗，已过期取最近过去窗，尚未发生取第一次未来窗。
      const sourceOf = id => {
        const list = history.filter(window => window.id === id);
        if (!list.length) return { sourceRowIdx: null, sourceLabel: null };
        const at = Number(row.t) || 0;
        const covering = list.filter(window => Number(window.start) <= at + 1e-9 && (window.end == null || at <= Number(window.end) + 1e-9));
        const prior = list.filter(window => Number(window.start) <= at + 1e-9);
        const pool = covering.length ? covering : prior.length ? prior : list;
        const dir = covering.length || prior.length ? 1 : -1;
        const picked = pool.slice().sort((a, b) => dir * (Number(b.start) - Number(a.start)) || (Number(a.sequence) - Number(b.sequence)))[0];
        const sourceRowIdx = Number.isInteger(picked.sourceRowIdx) ? picked.sourceRowIdx : null;
        const sourceRow = sourceRowIdx == null ? null : result.rows?.[sourceRowIdx];
        let sourceLabel = null;
        if (sourceRow) {
          const who = chrCN(sourceRow.chr);
          const skill = sourceRow.skill ? (skillDef(sourceRow.chr, sourceRow.skill)?.name || sourceRow.skill) : (sourceRow.event ? '事件' : '');
          sourceLabel = '第' + (sourceRowIdx + 1) + '步' + (who ? '·' + who : '') + (skill ? '·' + skill : '');
        }
        return { sourceRowIdx, sourceLabel };
      };
      const seen = new Set();
      for (const [group, entries] of Object.entries(groups)) {
        for (const { b, owner, state } of entries) {
          const source = b.owner || b.instOf || Engine.Buff.cfgOf(b) || (b.who !== '套装' ? b.who : null) || owner;
          if (source && !_manualInTeam(source, tc)) continue;
          if (!source && !b.fromSet && !windows.has(b.id)) continue;
          const configOwner = Engine.Buff.cfgOf(b);
          if (b.chain && (!configOwner || (echoCfg(configOwner).chain || 0) < b.chain)) continue;
          if (b.fromSet) {
            const wears = chr => Engine.Buff.wearsSet(echoCfg, chr, b.fromSet);
            if (b.chr !== '*' && !wears(configOwner || source)) continue;
            if (b.chr === '*' && !tc.setOf.has(b.fromSet)) continue;
            if (selfSetOnly(b) && (!wears(row.chr) || !Engine.Buff.selfSetOwnedBy(b, row.chr))) continue;
          }
          const dynamicSet = /^set_(yin|xg)_atk_(.+)$/.exec(b.id);
          if (dynamicSet && echoCfg(dynamicSet[2]).set !== (dynamicSet[1] === 'yin' ? 'yinshi' : 'xgxhz')) continue;
          if (!Engine.Buff.benefitOf(b, row.chr)) continue;
          const self = source && chrSame(source, row.chr);
          if (source && !self && !_manualAffectsRow(b, row)) continue;
          if (b.onlyMode && modeOfChr(row.chr) !== b.onlyMode) continue;
          if (b.onlySkills && !b.onlySkills.includes(row.skill) && !liveIds.has(b.id)) continue;
          // 优先使用账本中的同 ID 实例。未建窗的自身套装可以关触发，原版此时找不到强开定义。
          const template = b.id.includes('{chr}');
          if (template && !selfSetOnly(b)) continue;
          const id = template ? buffIdOf(b, row.chr) : b.id;
          if ((template && windows.has(id)) || seen.has(id)) continue;
          seen.add(id);
          const live = liveIds.has(id);
          const traces = hits.map(hit => hit.buffTrace?.find(trace => trace.id === id)).filter(Boolean);
          const evidence = traces.map(trace => trace.status);
          const effect = hits.some(hit => hit.effectBuffIds?.includes(id));
          const status = effect || evidence.includes('skill') ? 'skill' : evidence.includes('character') ? 'character'
            : !live && !traces.length ? 'inactive' : !evidence.length || evidence.includes('unknown') ? 'unknown' : 'red';
          const direct = evidence.includes('skill');
          const kind = _manualSrcKind(b);
          const bucket = kind === "set" ? (self || selfSetOnly(b) ? "selfSet" : "teamSet")
            : kind === "weapon" ? (self ? "selfWeapon" : "teamWeapon") : group;
          const sourceInfo = sourceOf(id);
          buffs[bucket].push({ id, name: b.name || id, who: b.who,
            state: template ? rowBuffStates(row)[id] || 'auto' : state, live, status, direct, effect, zone: b.zone, canForceOn: !template,
            ...sourceInfo });
        }
      }
      // 效应结算会读取非本行动作者的自身效应增益；仅把本行账本实际读到的条目补回候选。
      const effectDefs = new Map([...(BUFFS || []), ...weaponResoBuffs(), ...result.buffs].map(buff => [buff.id, buff]));
      for (const id of effectIds) {
        if (seen.has(id)) continue;
        const b = effectDefs.get(id);
        if (!b) continue;
        const source = b.owner || b.instOf || Engine.Buff.cfgOf(b) || (b.who !== '套装' ? b.who : null) || _manualOwner(b, tc);
        if (source && !_manualInTeam(source, tc)) continue;
        const self = source && chrSame(source, row.chr);
        const kind = _manualSrcKind(b);
        const bucket = kind === 'weapon' ? (self ? 'selfWeapon' : 'teamWeapon')
          : kind === 'set' ? (self || selfSetOnly(b) ? 'selfSet' : 'teamSet') : 'teamSkill';
        seen.add(id);
        buffs[bucket].push({ id, name: b.name || id, who: b.who,
          state: rowBuffStates(row)[id] || 'auto', live: true, status: 'skill', direct: false,
          effect: true, zone: b.zone, canForceOn: !id.includes('{chr}'), ...sourceOf(id) });
      }
      return buffs;
    }
`;
