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
    function deadResourceOverrideKeys(row, rule) {
      return Object.keys(row.resourceOverrides ?? {}).filter(key => !rule || !['before', 'spend'].includes(key));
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
      // ★ N3（2026-12-12）：轴行字段（DATA_AXIS_FIELDS）在引擎里**只读本角色第一条非事件行**
      //   （「seedAxis」：axis.filter(r => chrCN(r.chr) === st.cn && !r.event)[0]）。
      //   原界面每一行都渲染同一份输入框、标题还写「本行起始值」⇒ 非首行填的值静默无效。
      //   这里把「本行是不是那一条」交给界面：非首行不渲染输入框、改为明确警告（旧轴数值原样保留）。
      const initial = result.axisInitial?.[owner];
      const firstFieldRow = initial?.rowIndex ?? input.rows.findIndex(item => item && !item.event && item.skill !== '进战' && chrCN(item.chr) === owner);
      const firstFieldSource = firstFieldRow >= 0 ? input.rows[firstFieldRow] : null;
      const axisFieldDecl = axisFieldsDecl(row.chr)?.fields ?? [];
      // 生效值（引擎真正读的那一行）—— 界面只在「本行值与首行不同」时点名旧值，避免旧卡整列同值时刷无意义警告。
      const axisFieldEffective = {};
      for (const field of axisFieldDecl) axisFieldEffective[field.row] = firstFieldSource ? firstFieldSource[field.row] : undefined;
      // fieldsEffective 保留首行显式值契约。自动值另取本场快照，缺失时不猜 field.def。
      const fieldsInitial = initial?.values ?? {};
      const trackedResource = resourceRule(row);
      return {
        trackedResource,
        deadResourceOverrides: deadResourceOverrideKeys(row, trackedResource),
        resourceRecord: result.resourceLedger?.find(entry => entry.rowIndex === index),
        // ★ K1（parallel/dmg-queue-k1-pilot）：**牌型队列的只读视图**（引擎 result.seq[角色]，只含声明了
        //   types 的 K1 队列；没有 K1 队列的角色恒为 null ⇒ 面板不渲染这一段，老角色零变化）。
        //   形状：{ 队列名: { max, types, unknown, entries:[最左…最右] } }；unknown 是「牌型未知」的占位符。
        seq: (result.seq && result.seq[owner]) || null,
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
        // ★ suisui-outro-ui-cleanup（2026-12-12）：**无读者的存量行字段**（只报 「pre」）。
        //   判据与 「preUsable」 **同源**（命中本技能的 「on:"manual"」 规则）：没有读者时，行上残留的 「pre」
        //   既不改任何数值、又让状态列永久显示「手改」，而「前置」输入框已按 「preUsable」 隐藏
        //   ⇒ 界面必须给一条清除出路，否则死字段永远卡着（用户轴「01绯洛穗-冒烟」第 18 步就是这情况）。
        //   ⚠ 「flag」（满足）**不算死字段**：它有通用读者 —— 「if (duet && _flag)」 视为有同奏 +
        //   Buff 的 「needFlag」 门（引擎 html:10280 / 12731）⇒ 只报 「pre」，不自动清 「flag」。
        deadFields: (!readers.pre && Number(row.pre) > 0)
          ? [{ key: 'pre', label: '前置', value: Number(row.pre) }]
          : [],
        spendUsable: readers.spend,
        // ★ resource-buff-editing：本行角色的全部声明资源 + 本行台账 + 当前覆盖 + 快捷轴级输入。
        resourceStates: resourceStateDecl(owner),
        resourceStateRecords: (result.resourceStateLedger || []).filter(entry => entry.rowIndex === index),
        resourceStateOverrides: row.resourceStateOverrides ?? null,
        // ★ resource-anomaly-consumption（2026-12-11）：本行的资源异常（唯一判定 resourceAnomalies 的切片）
        //   + 既有的处置（row.resourceFixes）。行检查器只读这两项，不自己再判一遍。
        resourceAnomalies: (result.resourceAnomalies?.byRow ?? {})[index] ?? [],
        resourceGenRows: (result.resourceAnomalies?.genRows ?? {})[index] ?? [],
        resourceFixes: row.resourceFixes ?? null,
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
        fields: axisFieldDecl,
        fieldsEffective: axisFieldEffective, fieldsInitial,
        // ★ N3：这些字段是**轴起手值**，只在本角色第一条非事件行生效。
        //   fieldsActive = false 时界面必须给明确警告（并在有值时点名「本行填了不会进计算」），不许静默无效。
        //   fieldsFirstRow 是 1 基步号（= 生效的那一行）；-1 表示本角色没有动作行（字段无处生效）。
        fieldsActive: firstFieldRow >= 0 && firstFieldRow === index,
        fieldsFirstRow: firstFieldRow >= 0 ? firstFieldRow + 1 : -1,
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
      const labels = { mult: '倍率', coopMult: '协同单段倍率', times: '次数', res: '资源', spend: '消耗', pre: '前置' };
      // ★ suisui-outro-ui-cleanup（2026-12-12）：**清除「无读者的存量行字段」**（行检查器那条「清除」按钮的落点）。
      //   只认 「pre」 一个键，且必须「本技能没有 「on:"manual"」 读者」才允许清 —— 判据与 「rowSettings.preUsable」
      //   **同源**（「rowInputReaders」）。**fail-closed**：别的键、有读者、本来就没有值 ⇒ 抛错，
      //   绝不静默「清了个寂寞」或误删有读者覆盖（前置被规则读的角色一清就会静默改数值）。
      if (Object.hasOwn(draft, '__clear')) {
        const list = draft.__clear;
        if (!Array.isArray(list) || !list.length || list.some(key => key !== 'pre')) {
          throw new RangeError('只能清除「前置」这一列（其它字段都有读者，清掉会静默改数值）');
        }
        if (rowInputReaders(chrCN(row.chr), row.skill).pre) {
          throw new RangeError('本技能的「前置」被数据规则读取，不能清除');
        }
        if (row.pre == null) throw new RangeError('本行没有「前置」值');
        delete row.pre;
      }
      if (Object.hasOwn(draft, '__clearResourceOverrides')) {
        const dead = deadResourceOverrideKeys(row, resourceRule(row));
        const keys = draft.__clearResourceOverrides;
        if (Object.hasOwn(draft, 'resourceOverrides') || !Array.isArray(keys) || !keys.length || keys.some(key => !dead.includes(key))) {
          throw new RangeError('只能清除本行没有读者的旧资源覆盖');
        }
        const retained = { ...row.resourceOverrides };
        for (const key of keys) delete retained[key];
        if (Object.keys(retained).length) row.resourceOverrides = retained;
        else delete row.resourceOverrides;
      }
      for (const field of Object.keys(labels)) {
        if (!Object.hasOwn(draft, field)) continue;
        if (field === 'coopMult' && !(skill.coopSegments || []).length
          && !(skill.followUp || []).some(fu => skillDef(row.chr, fu.skill)?.coop))
          throw new RangeError('本动作没有协同段，不能手填协同单段倍率');
        const text = String(draft[field] ?? '').trim();
        const value = Number(text);
        const label = labels[field];
        if (field === 'times' && text !== '' && (!Number.isSafeInteger(value) || value < 1)) throw new RangeError('次数须为正整数');
        if (!Number.isFinite(value) || value < 0) throw new RangeError(label + '需要非负有限数值');
        if (['res', 'spend', 'pre'].includes(field) && !Number.isSafeInteger(value)) throw new RangeError(label + '须为非负整数');
        if (field === 'res' && skill.resPerPoint && value > (skill.resMax || 50)) {
          throw new RangeError(label + '不得超过 ' + (skill.resMax || 50));
        }
        row[field] = text !== '' ? value : field === 'times' ? 1 : ['mult', 'coopMult', 'spend'].includes(field) ? null : 0;
      }
      for (const field of ['flag', 'skipBuffs', 'skipEffects', 'skipUtility']) {
        if (Object.hasOwn(draft, field)) row[field] = !!draft[field];
      }
      if (Object.hasOwn(draft, 'cond')) {
        const keys = condKeysOfRow(row);
        const { values, bad } = Engine.Cond.parse(draft.cond, keys.length === 1 ? keys[0] : null);
        if (bad.length) throw new Error('未识别的条件写法：' + bad.join('、') + '（例如 缚罪标记=1）');
        const terms = Engine.Cond.terms() || {};
        for (const [key, value] of Object.entries(values)) {
          if (!Number.isFinite(value)) throw new RangeError('条件「' + key + '」需要有限数值');
          if (!terms[key]?._deprecated) continue;
          if (!Object.hasOwn(row.cond ?? {}, key) || Number(row.cond[key]) !== value) {
            throw new RangeError('条件「' + key + '」已废弃，只能保留原值或移除');
          }
          values[key] = row.cond[key];
        }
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
        const clean = readResourceStateOverrides(owner, draft.resourceStateOverrides);
        if (Object.keys(clean).length) row.resourceStateOverrides = clean;
        else delete row.resourceStateOverrides;
      }
      // ★ resource-anomaly-consumption（2026-12-11）：行级「资源异常处置」—— 两个选择写进 row.resourceFixes，
      //   一次确认只解决本行这一个事件；空数组 = 删除（回到「异常保留」）。校验与导入共用 readResourceFixes。
      if (Object.hasOwn(draft, 'resourceFixes')) {
        const owner = chrCN(row.chr);
        const fixes = readResourceFixes(owner, draft.resourceFixes, row.skill);
        if (fixes) row.resourceFixes = fixes;
        else delete row.resourceFixes;
      }
      if (Object.hasOwn(draft, 'blazeBefore')) {
        if (!hasBlaze(row)) throw new Error('本动作不支持手填焰光');
        const value = draft.blazeBefore;
        row.blazeBefore = typeof value === 'string' && value.trim() ? Number(value) : value;
        readBlazeBefore(row);
      }
      AxisFieldsApply(row, field => {
        const key = field.row;
        if (!Object.hasOwn(draft.fields ?? {}, key)) return;
        const raw = draft.fields[key];
        if (raw == null || String(raw).trim() === '') {
          delete row[key];
          return; // 原版对空串写 0，仅把非空输入交给它夹取。
        }
        const value = Number(raw);
        if (!Number.isFinite(value)) throw new RangeError(field.label + '需要有限数值');
        if (field.type === 'int' && !Number.isSafeInteger(value)) throw new RangeError(field.label + '须为整数');
        if (field.min != null && value < field.min) throw new RangeError(field.label + '不得小于 ' + field.min);
        if (field.max != null && value > field.max) throw new RangeError(field.label + '不得超过 ' + field.max);
        return value;
      });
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
