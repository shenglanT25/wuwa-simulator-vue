// buff 窗口「全程历史」：把 runSimulation 那份 buffMap 的每次 set/delete 记成一条窗口。
// 原版 `result.buffs` 只有终态快照 ⇒ 刷新 / 覆盖 / 多次触发全部丢失。
// 这里只读旁路（每个观测动作都包 try），不新增判定、不改任何数字。
export const buffWindowTraceSource = String.raw`
    // ★ parallel/buff-core：窗口历史的三条口径都来自原版既有语义，不另立规则 ——
    //   ① 一次 buffMap.set = 一条窗口；同一个 id 再 set = 旧窗口闭合、新窗口开始
    //      （旧窗口先自然到期 ⇒ 按它自己的声明 end 闭合，否则按新窗口的 start 被覆盖）；
    //   ② buffMap.delete = 拿得到当前事件时刻就按它闭合，拿不到就保留声明 end 并标记 closeKnown=false；
    //   ③ _openStaticWin 的「窗内续窗 / 过期重开」与 fieldGate 的窗口改写都**不经过 set**
    //      （它们原地改 start/end）⇒ 静态收尾口与每行同步各追一次边界。
    const _bwRawSet = Map.prototype.set, _bwRawDelete = Map.prototype.delete;
    const _BW_ROW_HITS = 256;   // 单条窗口最多记 256 次续窗取证（超长轴不无限膨胀）
    let _bwTrace = null;   // 本场模拟的观测器 { history, open, seq }
    let _bwCtx = null;     // 当前事件上下文（谁的动作在写这条窗口）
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
    // 上下文只从「真的在派发的那个 ev」来：轴行 / 轴级事件 / 进战点 / 没有（常驻预加载）。
    // 自动派生行（followUp / repeat / 协同 / 定时序列）优先取 srcSkill —— 那才是这次窗口的来源技能。
    function _bwEnter(ev, t) {
      if (!ev) { _bwCtx = null; return; }
      const auto = !!(ev.auto || ev.consumeTick || ev.seqTick);
      const skill = auto ? _bwText(ev.srcSkill || ev.skill) : _bwText(ev.skill);
      const event = _bwText(ev.event);
      const at = Number(t);
      _bwCtx = {
        t: Number.isFinite(at) ? at : (Number.isFinite(Number(ev.t)) ? Number(ev.t) : null),
        chr: _bwText(ev.chr), chrName: _bwChrName(ev.chr),
        skill: skill, skillName: _bwSkillName(ev.chr, skill),
        event: event, rowIdx: Number.isInteger(ev._rowIdx) ? ev._rowIdx : null,
        kind: skill ? "skill" : (event ? "event" : "unknown"),
      };
    }
    function _bwNow() { return (_bwCtx && Number.isFinite(_bwCtx.t)) ? _bwCtx.t : null; }
    function _bwOpenWindow(trace, id, value, origin) {
      const b = value || {};
      const src = _bwCtx || {};
      const start = Number(b.start), end = Number(b.end);
      const fallback = _bwNow();
      trace.history.push({
        id: id, name: _bwText(b.name == null ? id : b.name),
        start: Number.isFinite(start) ? start : (fallback == null ? 0 : fallback),
        end: Number.isFinite(end) ? end : null,
        closedAt: null, closeReason: "", closeKnown: false,
        sourceChr: _bwText(src.chrName), sourceChrKey: _bwText(src.chr),
        sourceSkillId: _bwText(src.skill), sourceSkillName: _bwText(src.skillName),
        sourceEvent: _bwText(src.event),
        sourceRowIdx: Number.isInteger(src.rowIdx) ? src.rowIdx : null,
        sourceKind: _bwText(src.kind) || "unknown",
        origin: _bwText(origin) || "set",
        rowHits: _bwRowHit(null),
        sequence: ++trace.seq,
      });
      const rec = trace.history[trace.history.length - 1];
      return rec;
    }
    // 同一条窗口被多个轴行持续（静态条目的「窗内续窗」）时按行留痕：
    // 展示层据此切段，把每一段归到真正触发它的那一行（来源行精确，不把窗口整体算给最后一次）。
    function _bwRowHit(list) {
      const ctx = _bwCtx;
      const hits = list ? list.slice() : [];
      if (!ctx || hits.length >= _BW_ROW_HITS) return hits;
      const rowIdx = Number.isInteger(ctx.rowIdx) ? ctx.rowIdx : null;
      const at = Number.isFinite(ctx.t) ? ctx.t : null;
      if (rowIdx == null && at == null) return hits;
      const last = hits[hits.length - 1];
      if (last && last.rowIdx === rowIdx && last.t === at) return hits;
      hits.push({ rowIdx: rowIdx, t: at });
      return hits;
    }
    function _bwClose(rec, at, reason, known) {
      if (!rec || rec.closeReason) return rec;
      const time = Number(at);
      rec.closedAt = Number.isFinite(time) ? time : rec.end;
      rec.closeReason = _bwText(reason);
      rec.closeKnown = !!known && rec.closedAt != null;
      return rec;
    }
    // 旧窗口的收尾点：先自然到期就用自己的 end（expire），否则被新窗口覆盖（refresh）。
    function _bwSetBoundary(prev, value) {
      const start = Number(value && value.start);
      if (!Number.isFinite(start)) return { at: prev.end, reason: "expire" };
      if (prev.end != null && prev.end <= start + 1e-9) return { at: prev.end, reason: "expire" };
      return { at: start, reason: "refresh" };
    }
    function _bwOnSet(trace, id, value) {
      const key = _bwText(id);
      const prev = trace.open.get(key);
      if (prev) {
        const edge = _bwSetBoundary(prev, value);
        _bwClose(prev, edge.at, edge.reason, true);
        trace.open.delete(key);
      }
      trace.open.set(key, _bwOpenWindow(trace, key, value, "set"));
    }
    function _bwOnDelete(trace, id) {
      const key = _bwText(id);
      const rec = trace.open.get(key);
      if (!rec) return;
      const now = _bwNow();
      if (now == null) _bwClose(rec, rec.end, "delete", false);       // 取不到时刻 ⇒ 保留声明 end 并标记
      else _bwClose(rec, (rec.end != null && rec.end < now) ? rec.end : now, "delete", true);
      trace.open.delete(key);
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
    function _bwTouchStaticWin(map, id) {
      const trace = _bwTrace;
      if (!trace || !map) return;
      const key = _bwText(id);
      const live = map.get(key);
      if (!live) return;
      const rec = trace.open.get(key);
      if (!rec) { trace.open.set(key, _bwOpenWindow(trace, key, live, "static")); return; }
      const start = Number(live.start), end = Number(live.end);
      if (Number.isFinite(start) && Math.abs(start - rec.start) > 1e-9 && rec.end != null && start > rec.end + 1e-9) {
        _bwClose(rec, rec.end, "expire", true);
        trace.open.set(key, _bwOpenWindow(trace, key, live, "static"));
        return;
      }
      if (Number.isFinite(start)) rec.start = start;
      if (Number.isFinite(end) && (rec.end == null || end > rec.end)) rec.end = end;
      rec.rowHits = _bwRowHit(rec.rowHits);
    }
    function _bwBegin(map) {
      const trace = { history: [], open: new Map(), seq: 0 };
      _bwTrace = trace;
      _bwCtx = null;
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
    }
`;
export function observeBuffWindowTrace({ before, after }) {
  // ① 观测器跟着 runSimulation 的 buffMap 建；历史随返回值带出去。
  after('const buffMap = new Map();', '      const _buffWindowHistory = _bwBegin(buffMap);')
  before('if (TL.setOnfield) TL.setOnfield(undefined);', '      _bwFinish(buffMap);')
  // ② 事件上下文：轴行 → 轴级事件 → 静态触发 → 晚判触发 → 进战点。
  after('for (const ev of fullAxis) {', '        _bwEnter(ev, ev.t);\n        _bwSyncWindows(buffMap);')
  after('function _fireEvent(_erow) {', '        _bwEnter(_erow, Number(_erow && _erow.t) || 0);')
  after('TL.triggerBuffs = function (ev, allBuffs, buffMap, ctx) {', '      _bwEnter(ev, ev.t);')
  after('TL.lateTrig = function (ev, allBuffs, buffMap, nowActive, ctx) {', '      _bwEnter(ev, ev.t);')
  before('Mech.enter(_mech, _enterT, targetState,', '          _bwEnter({ event: "进战", t: _enterT }, _enterT);')
  // ③ 静态窗口的原地续窗 / 过期重开（_openStaticWin 不经过 buffMap.set）。
  before('return buffMap.get(b.id);', '      _bwTouchStaticWin(buffMap, b.id);')
  // ④ 场地门在 triggerBuffs 之后原地改写窗口（start/end 换成场地窗）。
  after('if (_fields.length) Mech.fieldGate(_fields, buffMap);', '        _bwSyncWindows(buffMap);')
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    buffWindowHistory: _buffWindowHistory,')
}