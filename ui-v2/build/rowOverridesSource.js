// 在隔离的原版工厂内使用同一份技能、条件、手填和 Buff 判据。
export const rowOverridesSource = String.raw`
    // ★ resource-buff-editing：**假入口清理**的两个判据（数据驱动，不写角色名）。
    //   ① 「preUsable」：该角色有 「on:"manual"」 规则命中本技能（= 引擎真的读 「row.pre」）；
    //   ② 「spendUsable」：该角色有规则的 「if」 表达式读 「spend」（= 引擎真的读 「row.spend」）。
    //   审计 F2/F3：这两个输入原来**无条件渲染**，40 个角色的「前置」、除赞妮外所有「消耗」都是死输入。
    function _rowRuleHits(rule, skill) {
      const w = rule && rule.when;
      if (!w) return true;
      if (w.skill != null && String(w.skill) !== String(skill)) return false;
      if (Array.isArray(w.skills) && w.skills.map(String).indexOf(String(skill)) < 0) return false;
      return true;
    }
    function rowInputReaders(owner, skill) {
      const def = (window.DATA_STATES || {})[owner];
      const rules = (def && def.rules) || [];
      let pre = false, spend = false;
      for (const rule of rules) {
        if (!rule || !_rowRuleHits(rule, skill)) continue;
        if (rule.on === "manual") pre = true;
        if (typeof rule.if === "string" && /(^|[^A-Za-z0-9_])spend([^A-Za-z0-9_]|$)/.test(rule.if)) spend = true;
      }
      return { pre: pre, spend: spend };
    }
    // ★ resource-buff-editing：行检查器的「快捷轴级输入」——
    //   表在 「DATA_AXIS_ROW_INPUTS["<中文名>|<技能>"]」，字段描述取 「AxisIn.fields()」 的同一份声明
    //   （**写回仍是轴级 「axisInputs」**：sfXw* 是整条轴共用的，不是行级资源）。
    //   取值只看**本输入的 axisInputs**（没写 ⇒ 用声明里的 def），不读全局残留 ——
    //   rowSettings 是独立工厂实例，读 AxisIn.val 会永远拿到默认值（面板会「显示 0 但实际 400」）。
    function axisQuickInputsOf(owner, skill, values) {
      const table = window.DATA_AXIS_ROW_INPUTS || {};
      const keys = table[owner + "|" + skill];
      if (!Array.isArray(keys) || !keys.length) return [];
      const fields = (typeof AxisIn !== "undefined" && AxisIn.fields) ? AxisIn.fields() : [];
      const bag = (values && typeof values === "object") ? values : {};
      const out = [];
      for (const key of keys) {
        const field = fields.filter(item => item.key === key)[0];
        if (!field) continue;
        const raw = bag[key];
        const value = (raw === undefined || raw === null || raw === "") ? field.def : Number(raw);
        out.push(Object.assign({}, field, { value: value }));
      }
      return out;
    }
    function rowSettings(input, index, result) {
      applyInput(input);
      COND_GLOBAL = input.conditions ?? {};
      const row = input.rows[index];
      // 候选与引擎同口径：按本行时刻建/推进模态时间线，不能回落成配装里的配置模态。
      modeTLInit(input.rows);
      modeTLCursor(Number(row.t) || 0);
      LAST_RES = { buffs: result.buffs };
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
      const readers = rowInputReaders(owner, row.skill);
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
          used: hits[0]?.shgSpend?.use, manual: hits[0]?.shgSpend?.manual,
          // ★ resource-buff-editing：这一列到底是什么（进倍率 / 规则读层数 / 只开门 / 自动累积）。
          kind: skill.resPerPoint ? 'mult' : (resource?.kind || ''),
        },
        // ★ resource-buff-editing：假入口门控（true = 引擎真读这个输入）。
        preUsable: readers.pre,
        spendUsable: readers.spend,
        // ★ resource-buff-editing：本行角色的全部声明资源 + 本行台账 + 当前覆盖 + 快捷轴级输入。
        resourceStates: resourceStateDecl(owner),
        resourceStateRecords: (result.resourceStateLedger || []).filter(entry => entry.rowIndex === index),
        resourceStateOverrides: row.resourceStateOverrides ?? null,
        axisQuickInputs: axisQuickInputsOf(owner, row.skill, input.axisInputs),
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
        conditionKeys: condKeysOfRow(row),
        // ★ resource-buff-editing：条件术语的 unit/hint/「_deprecated」（结构化条件编辑用；只读元数据）。
        conditionTerms: (() => {
          const table = Engine.Cond.terms() || {};
          const out = {};
          for (const key of condKeysOfRow(row)) out[key] = table[key] ? Object.assign({}, table[key]) : {};
          return out;
        })(), buffs, states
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
      if (Object.hasOwn(draft, 'resourceStateOverrides')) {
        const owner = chrCN(row.chr);
        const decl = resourceStateDecl(owner);
        const src = draft.resourceStateOverrides;
        const clean = {};
        // 键 = 资源名（必须是本行角色声明过的）；值按 「res.<key>.max」 夹取、整数化；
        // 空串 / null = 不覆盖（**不写键** ⇒ 旧轴逐位不变）。
        const readMap = map => {
          const out = {};
          for (const rid in map) {
            const item = decl.byKey[rid];
            if (!item) throw new RangeError('本行角色（' + owner + '）没有声明资源「' + rid + '」，不能覆盖');
            const raw = map[rid];
            if (raw === '' || raw == null) continue;
            const num = Number(raw);
            if (!Number.isFinite(num) || num < 0) throw new RangeError('资源覆盖值须为非负有限数值：' + rid);
            let value = Math.round(num);
            if (item.flag) value = value ? 1 : 0;
            else if (item.max != null) value = Math.min(item.max, value);
            out[rid] = value;
          }
          return out;
        };
        if (src && typeof src === 'object' && !Array.isArray(src)) {
          for (const kind of ['before', 'after']) {
            const map = src[kind];
            if (!map || typeof map !== 'object' || Array.isArray(map)) continue;
            const out = readMap(map);
            if (Object.keys(out).length) clean[kind] = out;
          }
        }
        if (Object.keys(clean).length) row.resourceStateOverrides = clean;
        else delete row.resourceStateOverrides;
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
