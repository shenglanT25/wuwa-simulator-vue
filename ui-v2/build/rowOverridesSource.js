// 在隔离的原版工厂内使用同一份技能、条件、手填和 Buff 判据。
export const rowOverridesSource = String.raw`
    function rowSettings(input, index, result) {
      applyInput(input);
      COND_GLOBAL = input.conditions ?? {};
      LAST_RES = { buffs: result.buffs };
      const row = input.rows[index];
      const skill = skillDef(row.chr, row.skill);
      const coopFollowUps = (skill.followUp || []).filter(fu => skillDef(row.chr, fu.skill)?.coop);
      const coopSegmentCount = (skill.coopSegments || []).length;
      const coopCount = coopSegmentCount || coopFollowUps.length;
      const hits = result.rows[index].hitIndexes.map(i => result.hits[i]);
      const states = rowBuffStates(row);
      const buffs = rowBuffCandidates(row, result, hits);
      const owner = chrCN(row.chr);
      const resource = window.DATA_AXIS_RES_COL?.[owner];
      const cap = skill.resPerPoint ? (skill.resMax || 50) : undefined;
      const shaoguang = owner === '今汐' && row.skill === 'e42';
      const blaze = hasBlaze(row);
      const blazeTrace = hits.find(hit => hit.blaze)?.blaze;
      return {
        trackedResource: resourceRule(row),
        resourceRecord: result.resourceLedger?.find(entry => entry.rowIndex === index),
        mult: skill.mult,
        coopFollowUpCount: coopCount,
        coopDefaultMult: coopSegmentCount ? skill.hitMults[skill.coopSegments[0]]
          : (coopFollowUps.length ? skillDef(row.chr, coopFollowUps[0].skill).mult : null),
        resource: {
          label: skill.resName || resNameOfChr(row.chr), hint: resource?.hint,
          cap, auto: !!(cap && FEATURES.resAuto?.[owner]), shaoguang, blaze, blazeMult: blaze && !!skill.resPerPoint,
          used: hits[0]?.shgSpend?.use, manual: hits[0]?.shgSpend?.manual
        },
        blazeRule: blaze ? {
          canSpend: canSpendBlaze(row), autoSpend: row.skill === 'z13',
          spendCap: window.DATA_STATES[owner].res.lastUse.max,
          trace: blazeTrace,
          before: Math.min(blazeTrace?.beforeEffects ?? 0, blazeTrace?.cap ?? 100),
          cap: blazeTrace?.cap ?? 100, spent: blazeTrace?.spent ?? 0,
        } : null,
        manualHint: blaze && row.skill === 'z13' ? { what: '旧版焰光前置', note: '释放前焰光为自动时沿用旧版前置：正数设定余额，只勾「满足」补到至少 40 点。' }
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
      for (const field of ['mult', 'coopMult', 'times', 'res', 'spend', 'pre']) {
        if (!Object.hasOwn(draft, field)) continue;
        if (field === 'coopMult' && !(skill.coopSegments || []).length
          && !(skill.followUp || []).some(fu => skillDef(row.chr, fu.skill)?.coop))
          throw new RangeError('本动作没有协同段，不能手填协同单段倍率');
        const text = String(draft[field] ?? '').trim();
        const value = Number(text);
        if (!Number.isFinite(value) || value < 0) throw new RangeError('行设置需要非负有限数值');
        if (field === 'mult' || field === 'coopMult' || field === 'spend') row[field] = text === '' ? null : field === 'spend' ? integer(value) : value;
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
      if (Object.hasOwn(draft, "resourceOverrides")) {
        const rule = resourceRule(row);
        if (!rule) throw new Error("本技能尚无资源账本规则");
        row.resourceOverrides = { ...draft.resourceOverrides };
        for (const key of ["before", "spend"]) readResourceOverride(row, key, rule.cap);
      }
      if (Object.hasOwn(draft, 'blazeBefore')) {
        if (!hasBlaze(row)) throw new Error('本动作不支持手填焰光');
        const value = draft.blazeBefore;
        row.blazeBefore = typeof value === 'string' && value.trim() ? Number(value) : value;
        readBlazeBefore(row);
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
