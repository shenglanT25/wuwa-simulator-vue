// 资源异常与消耗口径 —— **唯一判定处**（生成确定性 / 消耗方 / 被动方，**按来源**记 known/unknown）。
//
// 口径（Wu 2026-12-11，四类，不另立类别）：
//   ① **已知生成**（原文给了明确数值）：消耗方按当前实际资源自动扣，有多少扣多少、不强制满消耗、
//      **不标异常**；手填入口（轴行字段 / 行覆盖）照旧。
//   ② **未知生成**（该来源表达式是轴级输入、原文没给数）：**生成行**标「生成量未知」（标签，不是异常）；
//      **消耗方**：固定消耗在「已知量不足」时才阻塞；「消耗全部」只要有未知来源就阻塞。
//   ③ **被动方（阈值/线性）**：阈值 —— 已知量已达阈值自动触发、未达才阻塞；线性 —— 已知部分自动加，
//      未知部分逐次固定（每行可 pin 一次）。已知生成 ⇒ 全自动、无事件。
//   ④ **跨角色/非技能来源**：归到「发生那一行」（来源行），并同步提醒消耗方/被动方；
//      默认满值**不消除**未知生成异常（满值只是初始值）。
//
// ★ 混合来源（同一个资源既有已知来源又有未知来源）**不整资源一刀切**：
//   · 固定消耗（take 写死 N / min(res.x,N)）且**已知量已够** ⇒ 本次自动扣，只留非阻塞「部分生成未知」提示；
//   · 固定消耗且已知量不足 ⇒ 阻塞，三个选择：满消耗 / 手填总消耗 / 按已知量消耗；
//   · 消耗全部（take all / clear / 整池倍率）⇒ 只要有未知来源就阻塞（未知部分让「全部」不可确定）。
//   样例：穗穗芳菲信、绯雪寒意、千咲锯环残响、陆·赫斯日髓能流。
//
// 为什么在 ui-v2 构建旁路做：原版 html 的伤害语义一行不动（无 row.resourceFixes ⇒ 一次都不写）；
//   判定**只读**引擎台账（resourceStateLedger）与声明（DATA_STATES）——台账里的资源值 = **已知部分**
//   （未知来源走轴级输入、默认 0），所以「已知量够不够」不需要第二本账。
//
// 输出 = result.resourceAnomalies：{ items, byRow, genRows, total, open, blocking }
// 三处 UI（轴行状态 / 行检查器 / 异常事件条）都只读这一份结果，不各写一套。
export const resourceAnomalySource = String.raw`
    // ---------- ① 声明：未知来源 / 消耗方 / 被动方（全部从 DATA_STATES 推，不写死角色名） ----------
    function _raEsc(text) { return String(text).replace(/[^A-Za-z0-9_\u4e00-\u9fa5]/g, '\\$&'); }
    function _raSkillsOf(rule) {
      const w = rule && rule.when;
      if (!w) return ['*'];
      if (Array.isArray(w.skills) && w.skills.length) return w.skills.map(String);
      if (w.skill != null) return [String(w.skill)];
      return ['*'];
    }
    function _raReads(rule, rid) {
      return new RegExp('res\\.' + _raEsc(rid) + '(?![A-Za-z0-9_])').test(JSON.stringify(rule || {}));
    }
    function _raAxisKeys(expr) {
      const hits = String(expr).match(/axisVal\(\s*'[A-Za-z0-9_]+'\s*\)/g) || [];
      return hits.map(hit => hit.replace(/^axisVal\(\s*'/, '').replace(/'\)$/, ''));
    }
    // 来源/消耗量的「确定性」：只要表达式里有轴级输入（原文没给数）就是 unknown
    function _raAmountKnown(expr) {
      return !/axisVal\(|approxV\(|approx\(/.test(String(expr));
    }
    // 表达式是不是「公式已知、外参缺失」那一类（approxV/approx 读外部参数表）
    function _raIsParam(expr) { return /approxV\(|approx\(/.test(String(expr)); }
    function _raParamKeys(expr) {
      const calls = String(expr).match(/approxV?\([^)]*\)/g) || [];
      const keys = [];
      for (const call of calls) {
        const args = call.replace(/^approxV?\(/, '').replace(/\)$/, '').split(',');
        for (const arg of args) {
          const key = arg.trim().replace(/^'/, '').replace(/'$/, '');
          if (key && keys.indexOf(key) < 0) keys.push(key);
        }
      }
      return keys;
    }
    // 固定消耗的上限：写死数字 / min(res.x, N)；null = 消耗全部（take all、clear、整池倍率）
    function _raCapOf(take) {
      if (take == null) return null;
      if (typeof take === 'number') return take;
      const text = String(take);
      if (/^\s*all\s*$/.test(text)) return null;
      // 两种写法都要认：min(res.x, N) 与 min(N, res.x)
      const m = text.match(/min\(\s*res\.[^\s,)]+?\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/)
        || text.match(/min\(\s*(-?\d+(?:\.\d+)?)\s*,\s*res\.[^\s,)]+?\s*\)/);
      if (m) return Number(m[1]);
      if (/^-?\d+(\.\d+)?$/.test(text.trim())) return Number(text);
      return null;
    }
    // 阈值：gate.min，或 if 表达式里的 res.X >= N / > N
    function _raThresholdOf(rule, rid) {
      if (rule.gate && rule.gate.res === rid && Number.isFinite(Number(rule.gate.min))) return Number(rule.gate.min);
      const re = new RegExp('res\\.' + _raEsc(rid) + '\\s*>=?\\s*(\\d+(?:\\.\\d+)?)');
      const m = typeof rule.if === 'string' ? rule.if.match(re) : null;
      return m ? Number(m[1]) : null;
    }
    // 声明（按角色）：{ chr, rid, label, max, genWhy, passive, genSkills(未知来源), knownGenSkills,
    //                  axisKeys, consume[技能]=固定上限|null, passiveSkills[{skill,threshold}] }
    function _raDeclOf(cn) {
      const st = (window.DATA_STATES || {})[cn];
      const out = [];
      if (!st || !st.res) return out;
      const db = (window.DATA_SKILLS_DB || {})[cn] || [];
      for (const rid in st.res) {
        const r = st.res[rid] || {};
        // 数据区分 unknown / 0 / N/A：显式 gen 优先；只有 unknown 与 param（公式已知、外参缺失）需要提示
        if (r.gen != null && r.gen !== 'unknown' && r.gen !== 'param') continue;
        const genSkills = [], knownGenSkills = [], consume = {}, passiveSkills = [], axisKeys = [], paramKeys = [];
        let genAnyChr = false, paramGen = false;
        const capSeen = {};
        for (const rule of (st.rules || [])) {
          const gain = rule.gain && rule.gain[rid];
          if (typeof gain === 'string') {
            const known = _raAmountKnown(gain);
            if (!known && _raIsParam(gain)) paramGen = true;
            if (!known) for (const key of _raParamKeys(gain)) if (paramKeys.indexOf(key) < 0) paramKeys.push(key);
            const bucket = known ? knownGenSkills : genSkills;
            for (const skill of _raSkillsOf(rule)) if (bucket.indexOf(skill) < 0) bucket.push(skill);
            for (const key of _raAxisKeys(gain)) if (axisKeys.indexOf(key) < 0) axisKeys.push(key);
            if (!known && rule.anyChr) genAnyChr = true;
          }
          const take = rule.take && rule.take[rid];
          const cleared = rule.clear === true || (Array.isArray(rule.clear) && rule.clear.indexOf(rid) >= 0);
          const zeroed = rule.set && rule.set[rid] != null && /^\s*0\s*$/.test(String(rule.set[rid]));
          const gated = !!(rule.gate && rule.gate.res === rid);
          const used = !!(rule.use && rule.use[rid] != null);
          if (take != null || cleared || zeroed) {
            const cap = (cleared || zeroed) ? null : _raCapOf(take);
            for (const skill of _raSkillsOf(rule)) {
              // 同 code 多分支消耗必须明确：同一技能给出两个不同的固定上限 ⇒ 标歧义（不猜）
              const key = String(cap);
              if (!Object.hasOwn(capSeen, skill)) capSeen[skill] = key;
              else if (capSeen[skill] !== key) capSeen[skill] = 'ambiguous';
              if (!Object.hasOwn(consume, skill)) consume[skill] = cap;
            }
          } else if (gated || used || _raReads(rule, rid)) {
            const threshold = _raThresholdOf(rule, rid);
            for (const skill of _raSkillsOf(rule)) {
              if (!passiveSkills.some(item => item.skill === skill)) {
                passiveSkills.push({ skill: skill, threshold: threshold, linear: used || threshold == null });
              }
            }
          }
        }
        // 整池倍率（skillPool）：读的是「当前池子」⇒ 属于消耗全部那一类
        for (const def of db) {
          if (def && def.resName === r.label && def.resPerPoint && !Object.hasOwn(consume, def.code)) consume[def.code] = null;
        }
        if (!genSkills.length) continue;
        const ambiguous = {};
        for (const skill in capSeen) if (capSeen[skill] === 'ambiguous') ambiguous[skill] = true;
        out.push({
          chr: cn, rid: rid, label: String(r.label || rid),
          max: (typeof r.max === 'number') ? r.max : null,
          genKind: (r.gen === 'unknown') ? 'unknown' : (paramGen ? 'param' : 'known'),
          targetScoped: !!r.targetScoped,
          genWhy: String(r.genWhy || ''),
          passive: Array.isArray(r.passive) ? r.passive : [],
          genSkills: genSkills, knownGenSkills: knownGenSkills, genAnyChr: genAnyChr,
          consume: consume, ambiguous: ambiguous, passiveSkills: passiveSkills,
          axisKeys: axisKeys, paramKeys: paramKeys,
        });
      }
      return out;
    }
    let _raCache = null;
    function _raAll() {
      if (_raCache) return _raCache;
      const out = [];
      for (const cn in (window.DATA_STATES || {})) for (const decl of _raDeclOf(cn)) out.push(decl);
      _raCache = out;
      return _raCache;
    }
    function _raDecl(chr, rid) {
      for (const decl of _raAll()) if (decl.chr === chr && decl.rid === rid) return decl;
      return null;
    }
    // 本行「满消耗」的数量：技能有写死上限就用它，否则资源上限（都没有 = null = 「全部」）
    function _raCapAmount(decl, skill) {
      if (skill != null && Object.hasOwn(decl.consume, skill)) {
        const cap = decl.consume[skill];
        return (typeof cap === 'number' && Number.isFinite(cap)) ? cap : null;
      }
      return decl.max;
    }

    // ---------- ② 行级处置（row.resourceFixes）：一次确认只解决当前事件 ----------
    // [{ res, mode:"full" | "manual" | "known", amount }]；空数组 = 删除该字段。
    //   full  = 满消耗（把资源顶到上限，之后按固定上限扣）
    //   manual= 手填总消耗（把资源顶到该值）
    //   known = 按已知量消耗（不写状态，只把本次异常标记为已确认）
    function readResourceFixes(owner, src, skill) {
      if (src == null) return null;
      if (!Array.isArray(src)) throw new RangeError('资源异常处置必须是数组');
      const out = [], seen = {};
      for (const raw of src) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new RangeError('资源异常处置条目格式错误');
        const decl = _raDecl(owner, raw.res);
        if (!decl) throw new RangeError('「' + String(raw.res) + '」不是本行角色的未知生成资源，不能处置');
        if (Object.hasOwn(seen, decl.rid)) throw new RangeError('「' + decl.label + '」重复处置（一行只能一条）');
        seen[decl.rid] = true;
        const mode = String(raw.mode || '');
        if (mode !== 'full' && mode !== 'manual' && mode !== 'known') {
          throw new RangeError('资源处置方式只能是 full（满消耗）/ manual（手填）/ known（按已知量）');
        }
        const item = { res: decl.rid, mode: mode };
        // sig = 确认时的事件指纹（可选）：上游生成/消耗一变就与当前事件对不上 ⇒ 旧确认自动失效
        if (raw.sig != null) {
          const sig = String(raw.sig);
          if (sig.length > 200) throw new RangeError('资源处置指纹过长');
          item.sig = sig;
        }
        if (mode === 'manual') {
          const amount = Number(raw.amount);
          if (!Number.isInteger(amount) || amount < 0) throw new RangeError('手填消耗须为非负整数');
          const cap = _raCapAmount(decl, skill);
          if (cap != null && amount > cap) throw new RangeError('手填消耗不得超过本行可消耗量（' + cap + '）');
          if (decl.max != null && amount > decl.max) throw new RangeError('手填消耗不得超过资源上限（' + decl.max + '）');
          item.amount = amount;
        }
        out.push(item);
      }
      return out.length ? out : null;
    }
    // 行边界写入：满消耗 ⇒ 顶到上限；手填 ⇒ 顶到该值；按已知量 ⇒ 不写（引擎已按已知部分扣）。
    // 行级手填 > 本次确认 > 轴级 > 默认满值：本行显式写了起始值（轴行字段）时，本次确认不覆盖它。
    function _raAxisFieldOf(cn, rid) {
      const table = (window.DATA_AXIS_FIELDS || {})[cn];
      const fields = Array.isArray(table) ? table : (table && Array.isArray(table.fields) ? table.fields : null);
      if (!fields) return null;
      for (const field of fields) if (field && field.key === rid) return field.row || null;
      return null;
    }
    function _raApplyFixes(mech, cn, ev, open) {
      const list = ev && ev.resourceFixes;
      if (!Array.isArray(list) || !list.length) return;
      for (const fix of list) {
        const decl = _raDecl(cn, fix.res);
        if (!decl) continue;
        if (!open) continue;
        const field = _raAxisFieldOf(cn, decl.rid);
        if (field && ev[field] != null && ev[field] !== '') { open.fixedSkipped = (open.fixedSkipped || []).concat(decl.rid); continue; }
        open.fixedBefore.push(decl.rid + ':' + fix.mode);
        if (fix.mode === 'known') continue;
        const value = (fix.mode === 'manual') ? Number(fix.amount) : decl.max;
        if (!Number.isFinite(value)) continue;
        const got = (window.Mech && Mech.stateSet) ? Mech.stateSet(mech, cn, decl.rid, value, ev.t || 0) : null;
        if (got == null) open.ignoredFixes.push(decl.rid);
      }
    }

    // ---------- ③ 判定：生成行 / 消耗方 / 被动方（只读台账，不另攒账） ----------
    // 台账里的资源值 = 已知部分（未知来源走轴级输入、默认 0）⇒「已知量够不够」直接比 before。
    function resAnomalyScan(rows, ledger, axisVals) {
      const items = [], byRow = {}, genRows = {};
      const total = Array.isArray(rows) ? rows.length : 0;
      const lastRow = total ? total - 1 : -1;
      const vals = axisVals || {};
      // ★ resource-anomaly-owner-filter（2026-12-12）：**只扫当前 TEAM 成员的声明**。
      //   为什么：_raAll() 是「全库声明表」（60 个角色，不分队伍），拿它直接扫本轴 ⇒ 不在队里的角色
      //   也会被判定。现象（Wu 2026-12-12）：队伍 绯雪/洛瑟菈/穗穗 时，穗穗的延奏行显示
      //   「本行生成【命弦·本流】」—— 那是**千咲**的资源（on:"hit" + anyChr + 无 when 的未知 gain，
      //   声明侧记 genSkills:['*'] / genAnyChr:true ⇒ 以前会匹配任意角色的任意行）。
      //   TEAM 口径 = 本轴真正出现的角色（rows[].chr）；不在队里的角色状态根本不参与这一场计算，
      //   扫它只有假阳性。rows 为空（防御分支）时不启用过滤，行为与旧版一致。
      const teamChars = new Set();
      for (const r of (Array.isArray(rows) ? rows : [])) if (r && r.chr) teamChars.add(String(r.chr));
      const teamScoped = teamChars.size > 0;
      // ★ H3（2026-12-12）：台账允许「同一行在别处再出现」另起一条（派生/重复事件把来源行续上）。
      //   判定层只看**本行动作那一条**（「derived」= 由派生事件开的追随记录）：追随记录里的
      //   生成/消耗事件本来也不会单独出现在旧台账里，跳过它们 ⇒ 异常面口径与 H3 修复前逐位相同，
      //   不会给同一行刷出重复的「生成未知」。只有本行没有动作记录时（「consumeTick」/「seqTick」行）
      //   才继续把派生记录当主体看。
      const rowsWithOwn = new Set();
      for (const rec of (Array.isArray(ledger) ? ledger : [])) if (rec && !rec.derived) rowsWithOwn.add(rec.rowIndex);
      const records = (Array.isArray(ledger) ? ledger : []).filter(rec => rec && !(rec.derived && rowsWithOwn.has(rec.rowIndex)));
      const push = (item) => {
        item.id = item.chr + '|' + item.rid + '|' + item.kind + '|' + item.rowIndex;
        if (item.blocking == null) item.blocking = !item.resolved;
        items.push(item);
        (byRow[item.rowIndex] = byRow[item.rowIndex] || []).push(item);
      };
      const fixOf = (rec, rid) => (rec && Array.isArray(rec.resourceFixes)
        ? (rec.resourceFixes.filter(f => f.res === rid)[0] || null) : null);
      const fixedOf = (fix, decl, cap) => (fix
        ? { mode: fix.mode, amount: fix.mode === 'manual' ? fix.amount : (fix.mode === 'full' ? cap : null) } : null);
      for (const decl of _raAll()) {
        // ① 只扫当前 TEAM 成员的声明（不在队里 ⇒ 本轴状态里根本没有它的格，扫它只有假阳性）
        if (teamScoped && !teamChars.has(decl.chr)) continue;
        // 轴级输入已填 ⇒ 未知来源在本轴变成已知（用户显式给了数）⇒ 不再提示
        const axisKnown = decl.axisKeys.some(key => Number(vals[key]) > 0);
        const hasUnknown = !axisKnown && (decl.genSkills.length > 0);
        const isParam = decl.genKind === 'param';
        // ★ resource-anomaly-owner-filter：来源拆两类 ——
        //   · wildcardGen（'*'）= **无技能上下文**的来源（时间驱动 / 规则只写 on:"hit" 不写 when）；
        //   · explicitGen = 声明里点名了技能的来源。
        const wildcardGen = decl.genSkills.indexOf('*') >= 0;
        const explicitGen = decl.genSkills.filter(name => name !== '*');
        let pending = null;
        for (const rec of records) {
          const before = rec.before?.[decl.chr]?.[decl.rid];
          const delta = rec.delta?.[decl.chr]?.[decl.rid];
          const skill = String(rec.skill || '');
          const owner = rec.chrName === decl.chr;
          const skillHit = explicitGen.indexOf(skill) >= 0;
          // ② 通配来源（时间驱动 / 无技能上下文）**只贴资源所有者本人的行**，不贴队友行 ——
          //    「随时间获得」这类来源没有技能上下文，贴到队友行等于凭空给别人的行加一条生成归因。
          // ③ 有明确 skills 的**跨角色**未知生成（anyChr + 点名技能）仍保留「发生那一行」的归因。
          const isGen = owner ? (skillHit || wildcardGen) : (decl.genAnyChr && skillHit);
          if (isGen) {
            pending = { rowIndex: rec.rowIndex, t: rec.t, skill: skill };
            (genRows[rec.rowIndex] = genRows[rec.rowIndex] || []).push({
              chr: decl.chr, rid: decl.rid, label: decl.label, skill: skill,
              unknown: hasUnknown, param: isParam,
              amount: (typeof before === 'number') ? before : null,
              axisKeys: decl.axisKeys, paramKeys: decl.paramKeys,
              targetScoped: decl.targetScoped, why: decl.genWhy,
            });
          }
          if (!owner || !hasUnknown) continue;
          const known = (typeof before === 'number') ? before : 0;
          // 消耗事件：台账里真的扣了（delta < 0），或本行技能**声明了**这条资源的消耗
          // （池子已空时台账不记 0 差额，但那依旧是「按未知量消耗」的一次事件）
          const isConsumeRow = (typeof delta === 'number' && delta < 0) || Object.hasOwn(decl.consume, skill);
          if (isConsumeRow) {
            const cap = _raCapAmount(decl, skill);
            const ambiguous = !!(decl.ambiguous[skill]);
            const sig = [skill, known, Math.abs(delta), cap == null ? 'all' : cap,
              ambiguous ? 'amb' : '', isParam ? 'param' : ''].join('|');
            let fix = fixOf(rec, decl.rid);
            const stale = !!(fix && fix.sig && fix.sig !== sig);
            if (stale) fix = null;
            const enough = cap != null && known >= cap;
            const allConsume = cap == null;
            // 歧义（同 code 多分支消耗不明确）与参数缺失都必须由人确认，已知量够也不自动放行
            const blocking = (ambiguous || isParam) ? !fix : (allConsume ? !fix : (!enough && !fix));
            push({
              chr: decl.chr, rid: decl.rid, label: decl.label,
              kind: allConsume ? 'consumeAll' : 'consume',
              rowIndex: rec.rowIndex, skill: skill,
              srcRowIndex: pending ? pending.rowIndex : rec.rowIndex,
              srcT: pending ? pending.t : rec.t, srcSkill: pending ? pending.skill : skill,
              cap: cap, max: decl.max, fullAmount: (cap != null ? cap : decl.max),
              knownAmount: known, actual: Math.abs(delta), sig: sig, stale: stale,
              ambiguous: ambiguous, param: isParam, paramKeys: decl.paramKeys,
              targetScoped: decl.targetScoped, resolveBy: isParam ? 'param' : (ambiguous ? 'branch' : 'consume'),
              // 非阻塞提示只说明「部分生成未知」，不是异常；阻塞的才给选择
              note: stale ? '上游生成/消耗已变化，旧确认失效，请重新确认'
                : ambiguous ? '同 code 多分支消耗不明确（' + skill + '），请先明确分支'
                  : isParam ? '参数未知：补 ' + (decl.paramKeys.join('、') || '外部参数') + ' 后再算'
                    : (!allConsume && enough && !fix ? '部分生成未知（已知量已覆盖本次消耗，已自动扣）' : ''),
              fixed: fixedOf(fix, decl, cap), resolved: !blocking,
              blocking: blocking, why: decl.genWhy,
            });
            pending = null;
          } else if (pending) {
            // 被动方：阈值/线性
            const reader = decl.passiveSkills.filter(item => item.skill === skill || item.skill === '*')[0];
            if (reader) {
              const sig = [skill, known, 'passive', reader.threshold == null ? 'linear' : reader.threshold,
                isParam ? 'param' : ''].join('|');
              let fix = fixOf(rec, decl.rid);
              const stale = !!(fix && fix.sig && fix.sig !== sig);
              if (stale) fix = null;
              const threshold = reader.threshold;
              const reached = threshold != null && known >= threshold;
              const blocking = isParam ? !fix : (threshold != null && !reached && !fix);
              push({
                chr: decl.chr, rid: decl.rid, label: decl.label,
                kind: reader.linear && threshold == null ? 'linear' : 'passive',
                rowIndex: rec.rowIndex, skill: skill,
                srcRowIndex: pending.rowIndex, srcT: pending.t, srcSkill: pending.skill,
                cap: null, max: decl.max, fullAmount: decl.max,
                threshold: threshold, knownAmount: known, actual: known, sig: sig, stale: stale,
                param: isParam, paramKeys: decl.paramKeys, targetScoped: decl.targetScoped,
                resolveBy: isParam ? 'param' : 'passive',
                note: stale ? '上游生成/消耗已变化，旧确认失效，请重新确认'
                  : isParam ? '参数未知：补 ' + (decl.paramKeys.join('、') || '外部参数') + ' 后再算'
                    : reached ? '部分生成未知（已知量已达阈值，已自动触发）'
                      : (threshold == null ? '部分生成未知（线性读者：已知部分已自动计入，未知部分可固定当前值）' : ''),
                fixed: fixedOf(fix, decl, null), resolved: !blocking, blocking: blocking,
                canPin: true, why: decl.genWhy, passive: decl.passive,
              });
            }
          }
        }
        // 被动方「持续显示」：轴末仍有未消费的未知生成 ⇒ 最底行挂一条（只在还没有本资源的行内条目时）
        const hasRowItem = items.some(item => item.chr === decl.chr && item.rid === decl.rid);
        if (pending && hasUnknown && decl.passive.length && lastRow >= 0 && !hasRowItem) {
          const rec = records.filter(item => item.rowIndex === lastRow)[0] || null;
          const fix = fixOf(rec, decl.rid);
          const value = rec?.before?.[decl.chr]?.[decl.rid];
          push({
            chr: decl.chr, rid: decl.rid, label: decl.label, kind: 'passive', sticky: true,
            rowIndex: lastRow, skill: String(rec?.skill || ''),
            srcRowIndex: pending.rowIndex, srcT: pending.t, srcSkill: pending.skill,
            cap: null, max: decl.max, fullAmount: decl.max, threshold: null,
            knownAmount: (typeof value === 'number') ? value : null, actual: (typeof value === 'number') ? value : null,
            param: isParam, paramKeys: decl.paramKeys, targetScoped: decl.targetScoped,
            resolveBy: isParam ? 'param' : 'passive',
            note: isParam ? '参数未知：补 ' + (decl.paramKeys.join('、') || '外部参数') + ' 后再算'
              : '未知生成仍未被消耗：阈值/线性读数不确定', fixed: fixedOf(fix, decl, null),
            resolved: !!fix, blocking: !fix, canPin: true, why: decl.genWhy, passive: decl.passive,
          });
        }
      }
      const open = items.filter(item => !item.resolved).length;
      const blocking = items.filter(item => item.blocking && !item.resolved).length;
      return { items: items, byRow: byRow, genRows: genRows, total: items.length, open: open, blocking: blocking };
    }
`;