// 在隔离的原版工厂内使用同一份技能、条件、手填和 Buff 判据。
export const rowOverridesSource = String.raw`
    function rowSettings(input, index, result) {
      applyInput(input);
      COND_GLOBAL = input.conditions ?? {};
      LAST_RES = { buffs: result.buffs };
      const row = input.rows[index];
      const skill = skillDef(row.chr, row.skill);
      const hits = result.rows[index].hitIndexes.map(i => result.hits[i]);
      const liveIds = new Set(hits.flatMap(hit => hit.buffIds ?? []));
      const states = rowBuffStates(row);
      const { groups } = collectManualBuffs(row, manualTeamCtx(), liveIds);
      const buffs = Object.fromEntries(Object.entries(groups).map(([group, entries]) => [group,
        entries.map(({ b, state, live }) => ({ id: b.id, name: b.name || b.id, who: b.who, state, live }))
      ]));
      const listed = new Set(Object.values(buffs).flatMap(entries => entries.map(buff => buff.id)));
      // 调整配装或切技能后仍可撤掉已存的覆盖，即使该条已不在候选列表。
      buffs.saved = Object.entries(states).filter(([id]) => !listed.has(id)).map(([id, state]) => ({
        id, name: result.buffs.find(buff => buff.id === id)?.name || id, state, live: liveIds.has(id)
      }));
      const owner = chrCN(row.chr);
      const resource = window.DATA_AXIS_RES_COL?.[owner];
      const cap = skill.resPerPoint ? (skill.resMax || 50) : undefined;
      const shaoguang = owner === '今汐' && row.skill === 'e42';
      const blaze = owner === '赞妮' && row.skill === 'z13';
      return {
        mult: skill.mult,
        resource: {
          label: skill.resName || resNameOfChr(row.chr), hint: resource?.hint,
          cap, auto: !!(cap && FEATURES.resAuto?.[owner]), shaoguang, blaze,
          used: hits[0]?.shgSpend?.use
        },
        manualHint: blaze ? { what: '焰光', note: '前置填正数会设定焰光池。只勾「满足」会将焰光补到至少 40 点。' }
          : MANUAL_HINTS[owner + '|' + row.skill],
        fields: axisFieldsDecl(row.chr)?.fields ?? [],
        conditionKeys: condKeysOfRow(row), buffs, states
      };
    }
    function parseRowOverrides(input, index, draft) {
      applyInput(input);
      COND_GLOBAL = input.conditions ?? {};
      const row = { ...input.rows[index] };
      const skill = skillDef(row.chr, row.skill);
      const integer = value => Math.max(0, Math.trunc(value));
      for (const field of ['mult', 'times', 'res', 'spend', 'pre']) {
        if (!Object.hasOwn(draft, field)) continue;
        const text = String(draft[field]).trim();
        const value = Number(text);
        if (!Number.isFinite(value) || value < 0) throw new RangeError('行设置需要非负有限数值');
        if (field === 'mult' || field === 'spend') row[field] = text === '' ? null : field === 'mult' ? value : integer(value);
        else if (field === 'times') row.times = Math.max(1, integer(value));
        else if (field === 'res' && skill.resPerPoint) row.res = Math.min(skill.resMax || 50, integer(value));
        else row[field] = integer(value);
      }
      for (const field of ['flag', 'skipBuffs', 'skipEffects', 'skipUtility']) {
        if (Object.hasOwn(draft, field)) row[field] = !!draft[field];
      }
      if (Object.hasOwn(draft, 'cond')) {
        const keys = condKeysOfRow(row);
        const { values, bad } = Engine.Cond.parse(draft.cond, keys.length === 1 ? keys[0] : null);
        if (bad.length) throw new Error('未识别的条件写法：' + bad.join('、') + '（例如 彤华=60）');
        row.cond = values;
      }
      if (Object.hasOwn(draft, 'buffStates')) {
        row.buffStates = draft.buffStates;
        normalizeBuffStates(row);
      }
      AxisFieldsApply(row, field => draft.fields?.[field.row]);
      return row;
    }

    function simulateWithBuffOverrides(axis) {
      // 原版可从上次结算解析动态 Buff。用同轴预跑得到定义，使导入与刷新也能重现。
      const forcedIds = new Set(axis.flatMap(row => Object.keys(row.buffStates ?? {}).filter(id => row.buffStates[id] === 'on')));
      if (forcedIds.size) {
        for (const buff of BUFFS) forcedIds.delete(buff.id);
        for (const buff of weaponResoBuffs()) if (!buff.pairWin) forcedIds.delete(buff.id);
      }
      if (forcedIds.size) {
        LAST_RES = runSimulation(axis.map(row => ({
          ...row,
          buffStates: Object.fromEntries(Object.entries(row.buffStates ?? {}).filter(([id, state]) => state !== 'on' || !forcedIds.has(id)))
        })));
      }
      return runSimulation(axis);
    }
`;
