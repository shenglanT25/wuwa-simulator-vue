// 仅在 UI 切片传递规则原语。模型修正等没有原语的写入保留未知，不能用正负猜类型。
export function observeResourceWrites({ replace, before }) {
  replace('function stateSet(map, chr, rid, v, t) {', 'function stateSet(map, chr, rid, v, t, op, hit) {')
  replace('_set(st, rid, v, env);', '_set(st, rid, v, env, op, null, hit);')
  replace('function _set(st, rid, v, env) {', 'function _set(st, rid, v, env, operation, rule, hit) {')
  replace('function _raSetPool(st, v, t) {', 'function _raSetPool(st, v, t, op, hit) {')
  replace('Mech.stateSet(_mech, st.own, st.rid, v, t || 0);', 'Mech.stateSet(_mech, st.own, st.rid, v, t || 0, op, hit);')
  replace('_raSetPool(st, pool + add, t);', "_raSetPool(st, pool + add, t, 'passive', h);")
  for (const expr of ['_pool - use', '_raPool(st) - _u']) {
    replace(`_raSetPool(st, ${expr}, t);`, `_raSetPool(st, ${expr}, t, 'take');`)
  }
  replace('_raSetPool(st, Math.min(cap, Number(ev.res)), t);', "_raSetPool(st, Math.min(cap, Number(ev.res)), t, 'manual');")
  replace('_cset(sp, "chiling", layers - 1, t);', `Mech.stateSet(_mech, sp.cn, "chiling", layers - 1, t, 'take');`)
  for (const [expression, op] of [
    ['cur - amt', 'take'], ['_gb + (Number(_num(rule.gain[rid], env)) || 0)', 'gain'],
    ['_num(rule.set[rid], env)', 'set'], ['r && r.flag ? false : 0', 'clear'],
  ]) {
    replace(`_set(st, rid, ${expression}, env);`, `_set(st, rid, ${expression}, env, '${op}', rule);`)
  }
  before('if (!isFlag && st.def.stack && st.def.stack[rid]) {',
    '_rsWrite(st, rid, prev, nv, env?.t, operation, rule, scoped ? key : null, hit);')
  // 三种到期路径绕开 _set，读取赋值两侧。目标切换的镜像刷新并非资源写入。
  for (const value of ['kept.length', 's.n', '0']) {
    const assignment = `st.res[sid] = ${value};`
    replace(assignment, `{ const oldValue = st.res[sid]; ${assignment} _rsWrite(st, sid, oldValue, st.res[sid], tt, 'decay'); }`)
  }
}

export const resourceWriteSource = String.raw`
    const _rsHits = new WeakMap();
    let _rsEvent, _rsStage, _rsOrder;
    function _rsWrite(st, rid, previous, next, time, operation, rule, target, hit) {
      const record = hit ? _rsHits.get(hit) : _rsOpen;
      if (!record) return;
      const before = _rsNum(previous), after = _rsNum(next);
      if (before === after || before == null || after == null) return;
      const def = st.resDef?.[rid] || st.def.res?.[rid] || st.def.stack?.[rid];
      const ev = hit ? { chr: hit.chr, skill: hit.sid } : _rsEvent;
      const op = operation || _rsStage || null;
      record.writes.push({
        order: ++_rsOrder, actor: st.cn, key: rid, label: def?.label || rid,
        internal: _rsInternal(rid, def), before, after, delta: after - before,
        t: op === 'after' ? null : (Number.isFinite(time) ? time : null),
        eventActor: ev.chr ? chrCN(ev.chr) : null, skill: ev.skill || null,
        action: hit?.name || (ev.skill ? (skillDef(ev.chr, ev.skill)?.name || ev.skill) : ev.event || null),
        operation: op, trigger: rule?.on || null, phase: rule?.phase || null, target: target ?? null,
      });
    }
`
