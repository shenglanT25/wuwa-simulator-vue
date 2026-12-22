// Buff 窗口历史：观测 runSimulation 的写窗、覆盖和撤销，区分已证实的开窗与逐击读取。
// 原版 `result.buffs` 只有终态快照 ⇒ 刷新 / 覆盖 / 多次触发全部丢失。
// 这里只读旁路（每个观测动作都包 try），不新增判定、不改任何数字。
export const buffWindowTraceSource = String.raw`
    // 窗口历史沿用原版写入和闭合时刻，另记开窗证据。
    //   ① 同 id 替换会结束上一窗口；已声明读取同一状态窗的重复 set 只留一条窗口记录；
    //   ② buffMap.delete = 拿得到当前事件时刻就按它闭合，拿不到就保留声明 end 并标记 closeKnown=false；
    //   ③ _openStaticWin 的「窗内续窗 / 过期重开」与 fieldGate 的窗口改写都**不经过 set**
    //      （它们原地改 start/end）⇒ 静态收尾口与每行同步各追一次边界。
    const _bwRawSet = Map.prototype.set, _bwRawDelete = Map.prototype.delete;
    const _BW_ROW_HITS = 256;   // 单条窗口最多记 256 次续窗取证（超长轴不无限膨胀）
    let _bwTrace = null;   // 本场模拟的观测器 { history, open, seq }
    let _bwCtx = null;     // 当前事件上下文（谁的动作在写这条窗口）
    let _bwHitSeq = 0;     // 稳定命中身份：同刻同行多段命中不得被 t+rowIdx 去重吞掉
    // ★ resource-buff-editing（2026-12-10 · 审计 I7/B2）：规则 「buff:[{off:true}]」 的撤销与普通
    //   「buffMap.delete」 共用一条通路 ⇒ 观测层只能靠**调用点标记**区分。一次 off 规则可能展开成
    //   多个受益者 id，标记必须是**集合**；只有真实删到对应窗口才消费该 id，落空不消费（防第一个
    //   没有窗口的成员把后续受益者的 off 语义吞掉），并随每个新事件上下文复位（防泄漏到下一笔）。
    let _bwOffIds = null;
    function _bwMarkOff(ids) { _bwOffIds = new Set((ids || []).map(_bwText)); }
    function _bwText(value) { return value == null ? "" : String(value); }
    function _bwChrName(chr) {
      const key = _bwText(chr);
      if (!key) return "";
      return (typeof chrCN === "function") ? _bwText(chrCN(key)) : key;
    }
    function _bwSkillName(chr, id) {
      if (!id) return "";
      try {
        const sd = (typeof skillDef === "function") ? skillDef(chr, id) : null;
        return _bwText(sd && sd.name);
      } catch (e) { return ""; }
    }
    // 保留原轴来源和实际执行的技能。定时序列显式沿用 _rowIdx，其余派生只认 srcRow。
    function _bwEnter(ev, t) {
      // 每个新上下文都复位「规则撤销」id 集合；没有真实窗口可删的 id 会留给同一规则后续的 delete。
      _bwOffIds = null;
      if (!ev) { _bwCtx = null; return; }
      const derived = !!(ev.auto || ev.consumeTick || ev.seqTick || ev._segChild || ev._segmentCoopOnly || ev.srcRow != null);
      const skill = _bwText(ev.skill);
      const event = _bwText(ev.event);
      const at = Number(t);
      const rowIdx = Number.isInteger(ev._rowIdx) ? ev._rowIdx : Number.isInteger(ev.srcRow) ? ev.srcRow : null;
      const origin = _bwTrace?.axis[rowIdx];
      _bwCtx = {
        t: Number.isFinite(at) ? at : (Number.isFinite(Number(ev.t)) ? Number(ev.t) : null),
        chr: _bwText(ev.chr), chrName: _bwChrName(ev.chr),
        skill: skill, skillName: _bwSkillName(ev.chr, skill),
        event: event, rowIdx: rowIdx, derived: derived, scheduled: !!ev.seqTick,
        action: derived && origin?.skill ? {
          skillId: _bwText(origin.skill), skillName: _bwSkillName(origin.chr, origin.skill),
          at: Number.isFinite(Number(origin.t)) ? Number(origin.t) : null,
        } : null,
        kind: skill ? "skill" : (event ? "event" : "unknown"),
      };
    }
    function _bwNow() { return (_bwCtx && Number.isFinite(_bwCtx.t)) ? _bwCtx.t : null; }
    function _bwObserveResourceWindow(rule, st) {
      const spec = rule.observeBuffWindow, src = _bwCtx;
      if (!spec || !src?.skill || !_bwTrace || !rule.set || !Object.hasOwn(rule.set, spec.start) || !Object.hasOwn(rule.set, spec.end)) return;
      const start = st.res[spec.start], end = st.res[spec.end];
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
        _bwTrace.producers.set(spec.id, { start, end, src, mode: src.scheduled ? "passive" : "" });
      }
    }
    function _bwWriteDeclared(map, value, bf, rule) {
      if (bf.observeBuffWindowRead) return _bwSet(map, value, { read: true, src: {} });
      const skill = _bwCtx?.skill;
      const directSkill = !!skill && rule.on === "hit" && !rule.anyChr &&
        (rule.when?.skill === skill || rule.when?.skills?.includes(skill));
      const eventRule = !!_bwCtx?.event && rule.on === _bwCtx.event;
      return _bwSet(map, value, { confirmed: (directSkill || eventRule) && bf.start == null && bf.end == null });
    }
    function _bwSet(map, value, evidence) {
      if (_bwTrace) _bwTrace.writes.set(value, evidence);
      return map.set(value.id, value);
    }
    function _bwStaticMode(b, ev) {
      if (b.onCoopHit || (b.realAttach && b.onEffect)) return "passive";
      if (ev.skill && !_bwCtx?.derived && _bwCtx?.rowIdx != null && !b.onEffect && !b.onStack && !b.onAny?.length &&
          (b.skills ? b.skills.includes(ev.skill) : b.skill === ev.skill)) return "active";
      return "";
    }
    function _bwLifecycle(rec, state, at, reason) {
      if (!rec) return;
      rec.lifecycle.push({ state: state, at: Number.isFinite(Number(at)) ? Number(at) : null, reason: _bwText(reason) });
      rec.status = state;
    }
    function _bwPairDef(id, def) {
      if (!_bwTrace || !def) return;
      _bwTrace.pairDefs.set(_bwText(id), { id: _bwText(id), a: _bwText(def.a), b: _bwText(def.b) || "heal",
        win: Number(def.win) || 6, markers: { a: null, b: null } });
    }
    function _bwPairMark(def, kind, at, src) {
      const pair = _bwTrace?.pairDefs.get(_bwText(def.id));
      if (!pair || !["a", "b"].includes(kind)) return;
      const base = src || _bwCtx || {};
      const chr = base.chr || "";
      const origin = Object.assign({}, base, { chr, chrName: base.chrName || _bwChrName(chr),
        kind: base.kind || (base.skill ? "skill" : (base.event ? "event" : "unknown")),
        skillName: base.skillName || _bwSkillName(chr, base.skill),
        rowIdx: Number.isInteger(base.rowIdx) ? base.rowIdx : (Number.isInteger(base._rowIdx) ? base._rowIdx : _bwCtx?.rowIdx ?? null) });
      pair.markers[kind] = { at: Number(at), until: Number(at) + pair.win, src: origin };
    }
    function _bwPairConditions(pair) {
      return ["a", "b"].map(kind => {
        const marker = pair.markers[kind], name = kind === "a" ? pair.a : (pair.b === "heal" ? "生漪" : pair.b);
        return { kind, name, at: marker?.at ?? null, until: marker?.until ?? null,
          sourceChr: _bwText(marker?.src?.chrName), sourceSkillName: _bwText(marker?.src?.skillName),
          sourceRowIdx: Number.isInteger(marker?.src?.rowIdx) ? marker.src.rowIdx : null };
      });
    }
    function _bwPairEvidence(pair) {
      const a = pair.markers.a, b = pair.markers.b, now = _bwNow();
      const confirmed = !!(a && b && now != null && now <= a.until + 1e-9 && now <= b.until + 1e-9);
      const latest = a && b ? (a.at >= b.at ? a : b) : (a || b);
      return { confirmed, src: latest?.src || {} };
    }
    function _bwIdentity(value) {
      const b = value || {};
      return JSON.stringify([_bwText(b.zone), b.value ?? null, b.target ?? null, b.who ?? null, b.instOf ?? null]);
    }
    function _bwConsume(id, hit, read) {
      const trace = _bwTrace, rec = trace?.open.get(_bwText(id));
      if (!rec || !hit) return;
      const t = Number(hit.t), rowIdx = Number.isInteger(hit.rowIdx) ? hit.rowIdx : null;
      const hitId = Number.isFinite(Number(hit.hitId)) ? Number(hit.hitId) : ++_bwHitSeq;
      const key = "hit:" + hitId;
      if (rec.consumedHits.some(h => h.hitKey === key && h.zone === read?.zone)) return;
      rec.consumedHits.push({ hitId, hitKey: key, t, rowIdx, zone: _bwText(read?.zone), value: read?.value ?? null });
      _bwLifecycle(rec, "consumed", t, "本次命中实际读取");
    }
    function _bwOpenWindow(trace, id, value, origin, evidence = {}) {
      const b = value || {};
      const pair = trace.pairDefs.get(_bwText(id));
      const pairEvidence = pair ? _bwPairEvidence(pair) : null;
      const src = pairEvidence?.src || evidence.src || _bwCtx || {};
      const confirmed = pair ? pairEvidence.confirmed : evidence.confirmed === true;
      const start = Number(b.start), end = Number(b.end);
      const fallback = _bwNow();
      const windowConfirmed = Number.isFinite(start);
      const resolvedStart = Number.isFinite(start) ? start : (fallback == null ? 0 : fallback);
      const instanceStatus = windowConfirmed ? "active" : "candidate";
      trace.history.push({
        id: id, name: _bwText(b.name == null ? id : b.name), zone: _bwText(b.zone), value: b.value ?? null,
        instanceIdentity: _bwIdentity(b),
        start: resolvedStart,
        end: Number.isFinite(end) ? end : null,
        closedAt: null, closeReason: "", closeKnown: false,
        sourceChr: _bwText(src.chrName), sourceChrKey: _bwText(src.chr),
        sourceSkillId: _bwText(src.skill), sourceSkillName: _bwText(src.skillName),
        sourceEvent: _bwText(src.event),
        sourceRowIdx: Number.isInteger(src.rowIdx) ? src.rowIdx : null,
        sourceKind: _bwText(src.kind) || "unknown",
        sourceDerived: !!src.derived,
        origin: _bwText(origin) || "set",
        triggerConfirmed: confirmed,
        windowConfirmed,
        triggerMode: confirmed ? evidence.mode || (pair ? "pair" : "") : "",
        triggerAt: confirmed ? src.t ?? null : null,
        sourceAction: confirmed ? src.action ?? null : null,
        rowHits: confirmed ? _bwRowHit(null, src, evidence.mode) : [],
        instanceId: _bwText(id) + "#" + (trace.seq + 1),
        lifecycle: [], status: instanceStatus,
        consumedHits: [], refreshCount: 0, overwriteCount: 0,
        conditions: pair ? _bwPairConditions(pair) : [],
        sequence: ++trace.seq,
      });
      const rec = trace.history[trace.history.length - 1];
      _bwLifecycle(rec, instanceStatus, rec.start, windowConfirmed ? "窗口已生效" : "窗口边界未确认");
      if (confirmed) rec.lifecycle.unshift({ state: "triggered", at: rec.start, reason: "条件满足" });
      return rec;
    }
    // 同一条窗口被多个轴行持续（静态条目的「窗内续窗」）时按行留痕：
    // 展示层据此切段，把每一段归到真正触发它的那一行（来源行精确，不把窗口整体算给最后一次）。
    function _bwRowHit(list, ctx = _bwCtx, mode = "") {
      const hits = list ? list.slice() : [];
      if (!ctx || hits.length >= _BW_ROW_HITS) return hits;
      const rowIdx = Number.isInteger(ctx.rowIdx) ? ctx.rowIdx : null;
      const at = Number.isFinite(ctx.t) ? ctx.t : null;
      if (rowIdx == null && at == null) return hits;
      const last = hits[hits.length - 1];
      if (last && last.rowIdx === rowIdx && last.t === at) return hits;
      hits.push({ rowIdx: rowIdx, t: at, triggerMode: mode, derived: !!ctx.derived, scheduled: !!ctx.scheduled });
      return hits;
    }
    function _bwClose(rec, at, reason, known) {
      if (!rec || rec.closeReason) return rec;
      // 「null」/「undefined」 = 不知道闭合时刻（不编造 0）：closedAt 留空、closeKnown=false。
      const time = (at === null || at === undefined) ? NaN : Number(at);
      rec.closedAt = Number.isFinite(time) ? time : null;
      rec.closeReason = _bwText(reason);
      rec.closeKnown = !!known && rec.closedAt != null;
      const state = ({ expire: "expired", off: "cleared", delete: "cleared", refresh: "overwritten", overwrite: "overwritten" })[rec.closeReason] || "cleared";
      _bwLifecycle(rec, state, rec.closedAt, rec.closeReason);
      return rec;
    }
    // 旧窗口收尾：实例身份变了才是 overwrite；同一实例重触发才是 refresh；先自然到期不记刷新/覆盖。
    function _bwSetBoundary(prev, value) {
      const start = Number(value && value.start);
      if (!Number.isFinite(start)) return { at: prev.end, reason: "expire" };
      if (prev.end != null && prev.end <= start + 1e-9) return { at: prev.end, reason: "expire" };
      if (prev.instanceIdentity !== _bwIdentity(value)) return { at: start, reason: "overwrite" };
      return { at: start, reason: "refresh" };
    }
    function _bwOnSet(trace, id, value) {
      const key = _bwText(id);
      const prev = trace.open.get(key);
      // 双条件窗按实例身份合并：同窗重算不是刷新；同 id 不同值/目标/归属必须另起实例。
      if (prev && trace.pairDefs.has(key) && prev.start === value.start && prev.end === value.end
          && prev.instanceIdentity === _bwIdentity(value)) {
        prev.conditions = _bwPairConditions(trace.pairDefs.get(key));
        return;
      }
      let evidence = trace.writes.get(value) || {};
      const producer = evidence.read ? trace.producers.get(key) : null;
      if (producer && producer.start === value.start && producer.end === value.end) {
        if (prev && trace.openProducers.get(key) === producer) return;
        evidence = { confirmed: true, src: producer.src, mode: producer.mode };
        trace.openProducers.set(key, producer);
      } else {
        if (evidence.read && prev && prev.origin === "read" && prev.start === value.start && prev.end === value.end) return;
        trace.openProducers.delete(key);
      }
      if (prev) {
        const edge = _bwSetBoundary(prev, value);
        if (edge.reason === "refresh") prev.refreshCount++;
        else if (edge.reason === "overwrite") prev.overwriteCount++;
        _bwClose(prev, edge.at, edge.reason, true);
      }
      trace.open.set(key, _bwOpenWindow(trace, key, value, evidence.read ? "read" : "set", evidence));
    }
    function _bwOnDelete(trace, id) {
      const key = _bwText(id);
      const rec = trace.open.get(key);
      if (!rec) return;   // 落空不消费：集合里的其他受益者 id 仍须保留 off 语义
      // 规则撤销（「buff:[{off:true}]」）与普通清理分开记：拿不到调用点来源时一律 「delete」（不猜）。
      const reason = (_bwOffIds && _bwOffIds.has(key)) ? "off" : "delete";
      const now = _bwNow();
      if (now == null) _bwClose(rec, rec.end, reason, false);       // 取不到时刻 ⇒ 保留声明 end 并标记
      else _bwClose(rec, (rec.end != null && rec.end < now) ? rec.end : now, reason, true);
      trace.open.delete(key);
      if (_bwOffIds && _bwOffIds.has(key)) _bwOffIds.delete(key);
    }
    // 把「原地改写」的窗口边界追平：续窗（end 往后顶）、场地门改写（start/end 换成场地窗）、过期重开。
    function _bwSyncWindows(map) {
      const trace = _bwTrace;
      if (!trace || !map) return;
      for (const [key, rec] of trace.open) {
        const live = map.get(key);
        if (!live) {
          const now = _bwNow();
          _bwClose(rec, (now == null || (rec.end != null && rec.end < now)) ? rec.end : now, "delete", now != null);
          trace.open.delete(key);
          continue;
        }
        const start = Number(live.start), end = Number(live.end);
        if (Number.isFinite(start) && Math.abs(start - rec.start) > 1e-9) {
          if (rec.end != null && start > rec.end + 1e-9) {
            _bwClose(rec, rec.end, "expire", true);
            trace.open.set(key, _bwOpenWindow(trace, key, live, "sync"));
            continue;
          }
          rec.start = start;
        }
        if (Number.isFinite(end) && (rec.end == null || end > rec.end)) rec.end = end;
      }
      for (const [key, live] of map) {
        const id = _bwText(key);
        if (trace.open.has(id)) continue;
        // 表里有对象却没有记录（理论上 set 都被观察到了）⇒ 创建事件已经过去，来源按「不明」记，不猜当前行。
        const saved = _bwCtx; _bwCtx = null;
        try { trace.open.set(id, _bwOpenWindow(trace, id, live, "sync")); } finally { _bwCtx = saved; }
      }
    }
    // _openStaticWin 是静态条目的唯一开窗口：窗内续窗只把 end 往后顶（一条连续窗口），
    // 过期重开是**原地改写** start/end ⇒ 旧窗口结在它自己的声明末尾，新窗口另起一条。
    function _bwTouchStaticWin(map, b, ev) {
      const trace = _bwTrace;
      if (!trace || !map) return;
      const key = _bwText(b.id);
      const live = map.get(key);
      if (!live) return;
      const rec = trace.open.get(key);
      const mode = _bwStaticMode(b, ev);
      const evidence = { confirmed: true, mode };
      if (!rec) { trace.open.set(key, _bwOpenWindow(trace, key, live, "static", evidence)); return; }
      const start = Number(live.start), end = Number(live.end);
      if (Number.isFinite(start) && Math.abs(start - rec.start) > 1e-9 && rec.end != null && start > rec.end + 1e-9) {
        _bwClose(rec, rec.end, "expire", true);
        trace.open.set(key, _bwOpenWindow(trace, key, live, "static", evidence));
        return;
      }
      if (Number.isFinite(start)) rec.start = start;
      if (Number.isFinite(end) && (rec.end == null || end > rec.end)) {
        rec.end = end;
        rec.rowHits = _bwRowHit(rec.rowHits, _bwCtx, mode);
      }
    }
    function _bwBegin(map, axis) {
      const trace = { history: [], open: new Map(), seq: 0, axis, writes: new WeakMap(), producers: new Map(), openProducers: new Map(), pairDefs: new Map() };
      _bwTrace = trace;
      _bwCtx = null;
      _bwOffIds = null;
      map.set = function (id, value) {
        try { _bwOnSet(trace, id, value); } catch (e) { /* 观测层不许影响计算 */ }
        return _bwRawSet.call(map, id, value);
      };
      map.delete = function (id) {
        try { _bwOnDelete(trace, id); } catch (e) { /* 同上 */ }
        return _bwRawDelete.call(map, id);
      };
      return trace.history;
    }
    function _bwFinish(map) {
      try { _bwSyncWindows(map); } catch (e) { /* 同上 */ }
      try { _bwEndOfAxis(); } catch (e) { /* 同上 */ }
    }
    // ★ resource-buff-editing（审计 I7）：轴末仍未闭合的窗口给一个**确定的终态** ——
    //   ① 声明 end 已经早于轴末时刻 ⇒ 实际是自然到期（「expire」，闭合点 = 声明 end）；
    //   ② 否则 = 到轴结束还开着（「end_of_axis」，闭合点未知 ⇒ closeKnown=false，不编造时刻）。
    //   在此之前这两种都是 「closeReason:""」 ⇒ 用户分不清「没触发」和「一直开着」。
    function _bwEndOfAxis() {
      const trace = _bwTrace;
      if (!trace) return;
      const now = _bwNow();
      for (const [key, rec] of trace.open) {
        if (rec.closeReason) continue;
        if (rec.end != null && now != null && rec.end <= now + 1e-9) _bwClose(rec, rec.end, "expire", true);
        else _bwClose(rec, null, "end_of_axis", false);
        trace.open.delete(key);
      }
    }
`;
export function observeBuffWindowTrace({ before, after, replace, replaceAll }) {
  // ① 观测器跟着 runSimulation 的 buffMap 建；历史随返回值带出去。
  after('const buffMap = new Map();', '      const _buffWindowHistory = _bwBegin(buffMap, axis);')
  before('if (TL.setOnfield) TL.setOnfield(undefined);', '      _bwFinish(buffMap);')
  // ② 事件上下文：轴行 → 轴级事件 → 静态触发 → 晚判触发 → 进战点。
  after('for (const _evRaw of fullAxis) {\n        let ev = _evRaw;', '        _bwEnter(ev, ev.t);\n        _bwSyncWindows(buffMap);')
  after('function _fireEvent(_erow) {', '        _bwEnter(_erow, Number(_erow && _erow.t) || 0);')
  after('TL.triggerBuffs = function (ev, allBuffs, buffMap, ctx) {', '      _bwEnter(ev, ev.t);')
  after('TL.lateTrig = function (ev, allBuffs, buffMap, nowActive, ctx) {', '      _bwEnter(ev, ev.t);')
  before('Mech.enter(_mech, _enterT, targetState,', '          _bwEnter({ event: "进战", t: _enterT }, _enterT);')
  before('const _dt = Math.max(0, (ev.t || 0) - prevT);', '        _bwEnter(ev, ev.t);')
  // ③ 静态窗口的原地续窗 / 过期重开（_openStaticWin 不经过 buffMap.set）。
  replace('buffMap.set(b.id, _nb0);', '_bwSet(buffMap, _nb0, { confirmed: true, mode: _bwStaticMode(b, ev) });')
  replace('buffMap.set(b.id, Object.assign({}, b, { start: _winS, end: _winS }));',
    '_bwSet(buffMap, Object.assign({}, b, { start: _winS, end: _winS }), { confirmed: true, mode: _bwStaticMode(b, ev) });')
  before('return buffMap.get(b.id);', '      _bwTouchStaticWin(buffMap, b, ev);')
  // 状态规则只读旁路。照常执行每次 set，只有显示用的账本合并已证实的同窗读取。
  after('if (rule.set) for (const rid in rule.set) _set(st, rid, _num(rule.set[rid], env), env);',
    '        if (rule.observeBuffWindow) _bwObserveResourceWindow(rule, st);')
  replaceAll('hooks.buffMap.set(o.id, o);', '_bwWriteDeclared(hooks.buffMap, o, bf, rule);', 2)
  replace('hooks.buffMap.set(src.id, Object.assign({}, src, { start: _bt, end: _bt + (src.dur || 30) }));',
    '_bwWriteDeclared(hooks.buffMap, Object.assign({}, src, { start: _bt, end: _bt + (src.dur || 30) }), bf, rule);')
  // 双条件武器窗：登记两个真实标记，命中遍每次重算同窗不产生假刷新。
  before('const _allBuffs = BUFFS.concat(_wpResoPlain);', '      for (const _ppDef of _wpPairList) _bwPairDef(_ppDef.id, _ppDef);')
  replace('if (_sdP && skillEffectNames(_sdP, ev.chr).indexOf(_pp.a) >= 0) _stP.a = _tP;',
    'if (_sdP && skillEffectNames(_sdP, ev.chr).indexOf(_pp.a) >= 0) { _stP.a = _tP; _bwPairMark(_pp, "a", _tP, ev); }')
  replace('if (_sdP && healLiveOf(_sdP, ev.chr)) _stP.b = _tP;',
    'if (_sdP && healLiveOf(_sdP, ev.chr)) { _stP.b = _tP; _bwPairMark(_pp, "b", _tP, ev); }')
  replace('_stP.b = Math.max(_stP.b, Number(rec.t0) || 0);',
    '_stP.b = Math.max(_stP.b, Number(rec.t0) || 0); _bwPairMark(_pp, "b", _stP.b, Object.assign({}, _bwCtx || {}, { chr: by, event: "治疗" }));')
  replace('buffMap.set(_pp.id, {', '_bwSet(buffMap, {')
  replace('scope: "team", who: _pp.who, start: Math.max(_stP.a, _stP.b), end: Math.min(_stP.a, _stP.b) + _pp.win\n              });',
    'scope: "team", who: _pp.who, start: Math.max(_stP.a, _stP.b), end: Math.min(_stP.a, _stP.b) + _pp.win\n              }, { confirmed: true, mode: "pair" });')
  // ④ 场地门在 triggerBuffs 之后原地改写窗口（start/end 换成场地窗）。
  after('if (_fields.length) Mech.fieldGate(_fields, buffMap);', '        _bwSyncWindows(buffMap);')
  // ⑤ ★ resource-buff-editing（审计 I7）：规则 `buff:[{off:true}]` 的撤销分支打标记 ——
  //    模板规则一次展开多个受益者 id；`_bwOnDelete` 只为真实闭合的对应窗口消费集合中的该 id。
  after('if (bf.off) {', '            _bwMarkOff(_tplId && _recips ? _recips.map(function (r) { return _idOf(bf, env, r); }) : [bf.id]);')
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    buffWindowHistory: _buffWindowHistory,')
}