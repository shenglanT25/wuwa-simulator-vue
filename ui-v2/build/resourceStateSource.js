// 资源流转台账（row-level DATA_STATES ledger）+ 行级资源覆盖（row.resourceStateOverrides）。
//
// 为什么在 ui-v2 构建旁路做：原版 html 的伤害语义一行不动（默认无覆盖 ⇒ 逐位等价），
// 台账是**只读观测**，覆盖是**用户显式行为**（`row.resourceStateOverrides` 只有用户填了才有键）。
//
// 三条口径（与审计 `_work/resource-editing-audit.md` §6 F6 对齐）：
//   ① 每个轴行记「处理前 / 处理后」的角色资源快照（`DATA_STATES[角色].res` 与 `stack.*` 合并后的数值键）；
//      行边界 = 事件边界：快照在事件循环的最前（`stateTick` / `fieldStep` 之前）取，
//      所以「本行变化」包含同一时刻的衰减与场地推进 —— 与用户看到的「这一行发生了什么」一致。
//   ② 同一轴行的连续事件（动作起点 + 派生段 / 协同 / 定时序列）合并成一条记录；
//      同一行在别处再出现（延后派生的追随行）会另起一条，UI 按行号聚合。
//      ★ H3（2026-12-12）：`repeat`（定时跳）/ `followUp`（落地追加）/ `auto` 召唤是 `expandAuto`
//      新建的对象，原版不带 `_rowIdx`（只有 `srcSkill`）；构建旁路 `autoSourceTrace` 给它们补了
//      `srcRow`（= 生成它的那条轴行）。边界按 `_rowIdx ?? srcRow(auto)` 认领，**不能**在第一个派生拍
//      就把来源行闭合 —— 否则「本行前 / 本行后 / 差值」截断在首跳、`after` 覆盖提前到首跳写入。
//   ③ 覆盖只在**行的边界**生效：`before` = 本行开始前写入，`after` = 本行结束后写入；
//      写入走 `Mech.stateSet`（与规则侧 `set` 同一个 `_set`：按 res.max 夹取、维护层数簿记），
//      未知资源返回 null ⇒ 记进 `ignored`，绝不静默改数字。
import { observeResourceWrites, resourceWriteSource } from './resourceWriteSource.js'
export const resourceStateSource = String.raw`
    ${resourceWriteSource}
    // ★ resource-buff-editing：本场模拟的资源流转台账（每次 runSimulation 开头重置）。
    let _rsLedger = [];
    let _rsOpen = null;
    const _rsBeforeDone = new Set();
    const _rsAfterDone = new Set();
    // 内部记账键的展示启发式（**只影响 UI 折叠**，不影响任何数值）：flag 与时间戳/世代/ICD 归为内部。
    // ★ critical-resource-fix（2026-12-10）：也认声明侧的显式 "internal:true"（形态位/剩次数/强化标记这类
    //   执行器簿记不该占资源面板；第一个用户 = 穗穗 ssForm / 绯雪 fxForm·fxA3·fxHy2）。
    function _rsInternal(rid, def) {
      if (def && def.flag) return true;
      if (def && def.internal === true) return true;
      return /(At|Until|Icd|Done|Gen|Start|End|Prev|Last)$/.test(String(rid));
    }
    function _rsNum(v) {
      if (typeof v === "number") return Number.isFinite(v) ? v : null;
      if (v === true) return 1;
      if (v === false) return 0;
      return null;
    }
    // 声明表：某个角色在 DATA_STATES 里声明过的**全部**资源（数据驱动，不写死角色/资源名）。
    // ★ ui-stack-flow：stack.<id> 在引擎里本来就合成一份 res.<id>（res 与 stack 同键时以 res 为准），
    //   行检查器必须 follow 同一条合并真身：先取角色自己的 res，再补 stack 独有的键；通用套装块走
    //   Mech.genDefOf 的生产合并口，避免 UI 另写一套 whenSet / 同键优先级。通用块里没有 stack 的
    //   res-only 键仍不擅自纳入本轮范围。
    function resourceStateDecl(cn) {
      const name = String(cn || "");
      const own = (window.DATA_STATES || {})[name];
      const merged = (window.Mech && Mech.genDefOf) ? Mech.genDefOf(name) : own;
      const rows = [], byKey = {};
      const add = (rid, r, fromStack) => {
        if (Object.hasOwn(byKey, rid)) return;
        const max = (typeof r.max === "number") ? r.max : null;
        const row = {
          key: rid, label: String(r.label || rid),
          max: max, maxExpr: (typeof r.max === "string") ? String(r.max) : "",
          init: (typeof r.init === "number") ? r.init : null,
          flag: !!r.flag, internal: _rsInternal(rid, r), fromStack: !!fromStack,
          note: String(r.note || ""),
        };
        rows.push(row); byKey[rid] = row;
      };
      if (own && own.res) {
        for (const rid in own.res) add(rid, own.res[rid] || {}, false);
      }
      if (merged && merged.stack) {
        for (const rid in merged.stack) {
          if (Object.hasOwn(byKey, rid)) continue;
          const resDef = merged.res && merged.res[rid];
          add(rid, resDef || Object.assign({}, merged.stack[rid] || {}, { init: 0 }), !resDef);
        }
      }
      return { chr: name, rows: rows, byKey: byKey };
    }
    // 行级资源覆盖的唯一归一化口：UI 保存与轴卡/方案导入共用。
    // 空串/null = 不覆盖；未知资源/负数/非有限值 fail-closed；合法值按声明夹取。
    function readResourceStateOverrides(owner, src) {
      const decl = resourceStateDecl(owner);
      const clean = {};
      const readMap = map => {
        const out = {};
        for (const rid of Object.keys(map)) {
          const item = Object.hasOwn(decl.byKey, rid) ? decl.byKey[rid] : null;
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
      return clean;
    }
    function _rsSnap(mech) {
      const out = {};
      if (!mech || !mech.size) return out;
      for (const st of mech.values()) {
        if (!st || !st.cn || !st.res) continue;
        const vals = {};
        for (const rid in st.res) {
          const n = _rsNum(st.res[rid]);
          if (n != null) vals[rid] = n;
        }
        out[st.cn] = vals;
      }
      return out;
    }
    // 保留 seedAxis 所见的首行下标和声明字段。fullAxis 已排时序、移除进战标记和事件行。
    function _rsAxisInitial(mech, fullAxis) {
      const out = {};
      for (const st of mech.values()) {
        if (!st.def.initFromAxis) continue;
        const first = fullAxis.find(ev => !ev.event && chrCN(ev.chr) === st.cn);
        const values = {};
        for (const [rid, key] of Object.entries(st.def.initFromAxis)) {
          const value = _rsNum(st.res[rid]);
          if (value != null) values[key] = value;
        }
        out[st.cn] = { rowIndex: first?._rowIdx ?? -1, values };
      }
      return out;
    }
    function _rsDiff(before, after) {
      const out = {};
      for (const cn in after) {
        const b = before[cn] || {}, a = after[cn], d = {};
        for (const rid in a) if ((b[rid] || 0) !== a[rid]) d[rid] = a[rid] - (b[rid] || 0);
        if (Object.keys(d).length) out[cn] = d;
      }
      return out;
    }
    // 覆盖写入口：只写**本行角色自己**声明的资源；未知资源/未声明角色一律不写（记进 ignored）。
    function _rsApply(mech, cn, map, t) {
      const applied = [], ignored = [];
      if (!mech || !mech.size || !map || !cn) return { applied: applied, ignored: ignored };
      for (const rid in map) {
        const v = Number(map[rid]);
        if (!Number.isFinite(v) || v < 0) { ignored.push(rid); continue; }
        const got = (window.Mech && Mech.stateSet) ? Mech.stateSet(mech, cn, rid, v, t) : null;
        if (got == null) ignored.push(rid); else applied.push(rid);
      }
      return { applied: applied, ignored: ignored };
    }
    function _rsReset() {
      _rsLedger = [];
      _rsOpen = null;
      _rsOrder = 0;
      _rsStage = null;
      _rsBeforeDone.clear();
      _rsAfterDone.clear();
    }
    function _rsClose(mech) {
      const open = _rsOpen;
      if (!open) return;
      _rsStage = 'after';
      const pre = _rsSnap(mech);
      open.rawAfter = pre;
      // after 覆盖只对**这一行**生效一次（同一行延后派生再进来不重复写）。
      if (open.afterOverrides && !_rsAfterDone.has(open.rowIndex)) {
        _rsAfterDone.add(open.rowIndex);
        const res = _rsApply(mech, open.chrName, open.afterOverrides, open.t);
        for (const rid of res.applied) open.manualAfter.push(rid);
        for (const rid of res.ignored) open.ignoredAfter.push(rid);
      }
      open.after = _rsSnap(mech);
      open.delta = _rsDiff(open.before, open.after);
      _rsLedger.push(open);
      _rsOpen = null;
      _rsStage = null;
    }
    // 派生事件的来源行（H3）：「repeat」定时跳 / 「followUp」落地追加 / 「auto」召唤由 expandAuto 新建，
    //   原版只写 srcSkill；构建旁路 autoSourceTrace 补 srcRow = 生成它的那条轴行。
    //   **只信 auto === true 的派生事件**：手写轴行可以带任意键（导入 JSON），
    //   不能让一个伪造的 srcRow 把该行抢先记到别的行上。
    function _rsRowOf(ev) {
      if (!ev) return null;
      if (Number.isInteger(ev._rowIdx)) return ev._rowIdx;
      if (ev.auto === true && Number.isInteger(ev.srcRow)) return ev.srcRow;
      return null;
    }
    function _rsBoundary(mech, ev) {
      const idx = _rsRowOf(ev);
      // 同一行的连续事件合并（动作起点 + 段 / 协同 / 定时派生）：不关不开，只更新末刻。
      if (idx != null && _rsOpen && _rsOpen.rowIndex === idx) {
        _rsEvent = ev;
        _rsOpen.lastT = Number(ev.t) || _rsOpen.lastT;
        return;
      }
      _rsClose(mech);
      if (idx == null) return;
      const cn = (typeof chrCN === "function") ? String(chrCN(ev.chr)) : String(ev.chr || "");
      const raw = (ev.resourceStateOverrides && typeof ev.resourceStateOverrides === "object") ? ev.resourceStateOverrides : null;
      const open = {
        rowIndex: idx, chr: String(ev.chr || ""), chrName: cn,
        skill: String(ev.skill || ""), event: String(ev.event || ""),
        t: Number(ev.t) || 0, lastT: Number(ev.t) || 0,
        derived: !!(ev.auto || ev.consumeTick || ev.seqTick),
        beforeOverrides: (raw && raw.before) || null,
        afterOverrides: (raw && raw.after) || null,
        manualBefore: [], manualAfter: [], ignoredBefore: [], ignoredAfter: [],
        // ★ resource-anomaly-consumption（2026-12-11）：本行的资源异常处置（满消耗 / 手填）与写入痕迹。
        //   判定层（resAnomalyScan）读 resourceFixes 判断「当前事件是否已处置」，读 fixedBefore 取证。
        resourceFixes: Array.isArray(ev.resourceFixes) ? ev.resourceFixes : null,
        fixedBefore: [], ignoredFixes: [],
        writes: [], before: {}, rawAfter: {}, after: {}, delta: {},
      };
      _rsOpen = open;
      _rsEvent = ev;
      _rsStage = 'before';
      // before 覆盖同样只写一次；写入发生在任何规则/命中之前 ⇒ 本行读到的是覆盖后的值。
      if (open.beforeOverrides && !_rsBeforeDone.has(idx)) {
        _rsBeforeDone.add(idx);
        const res = _rsApply(mech, cn, open.beforeOverrides, open.t);
        for (const rid of res.applied) open.manualBefore.push(rid);
        for (const rid of res.ignored) open.ignoredBefore.push(rid);
      }
      // 异常处置写在 before 覆盖之后（同一点、同一份 stateSet）⇒ 本行规则/命中读到的是处置后的值。
      _rsStage = 'fix';
      _raApplyFixes(mech, cn, ev, open);
      _rsStage = null;
      open.before = _rsSnap(mech);
    }
    // 内联派生命中（同次施放追加段 attach）不经过事件边界，只有命中账本能把它算进来源行。
    // 只续「当前开着的那一行」的末刻，不另开记录、不写数值 ⇒ 数值口径逐位不变。
    function _rsTouchHit(ev, hit) {
      if (!_rsOpen || !ev || !hit) return;
      _rsHits.set(hit, _rsOpen);
      if (!Number.isInteger(ev.srcRow) || _rsOpen.rowIndex !== ev.srcRow) return;
      const t = Number(hit.t);
      if (Number.isFinite(t) && t > _rsOpen.lastT) _rsOpen.lastT = t;
    }
`;
export function observeResourceState(observation) {
  observeResourceWrites(observation)
  const { after, before } = observation
  // ① 每次 runSimulation 重置台账（`simulateWithBuffOverrides` 会预跑一次，只保留最后一跑）。
  after('const _mech = (window.Mech && Mech.initTeam) ? Mech.initTeam(axisChrs, legacyOn) : new Map();',
    '      _rsReset();')
  // 起手只认 seedAxis 刚写完的值。第一拍的 before 已受行覆盖、异常处置或先行动队友影响。
  after('if (_mech.size && window.Mech && Mech.seedAxis) Mech.seedAxis(_mech, fullAxis);',
    '      const axisInitial = _rsAxisInitial(_mech, fullAxis);')
  // ② 行边界：事件循环最前（`stateTick` / `fieldStep` 之前）关上一行、开本行。
  after('for (const _evRaw of fullAxis) {\n        let ev = _evRaw;', '        _rsBoundary(_mech, ev);')
  // ③ 轴末收尾：最后一个行记录用此刻状态闭合（之后再没有别的行）。
  before('if (TL.setOnfield) TL.setOnfield(undefined);', '      _rsClose(_mech);')
  // 命中账本每记一笔就「续」一次本行末刻：内联追加段（`attach`）不经过 `fullAxis` 事件边界，
  // 只有这里能把它的时刻算进来源行（否则台账 `lastT` 停在主命中时刻，与归属表/命中账对不上）。
  // 只动观测用的 `lastT`，不写任何数值；非派生事件（无 `srcRow`）或不属于当前开着的行一律跳过。
  after('ledger.cumSeries.push({ t: ev.t, cum: ledger.cum });', '      _rsTouchHit(ev, ledger.hits[ledger.hits.length - 1]);')
  // ④ 台账随返回值带出去（与 resourceLedger / buffWindowHistory 同一处出口）。
  before('hits: ledger.hits, cum: ledger.cum, cumSeries:', '    axisInitial, resourceStateLedger: _rsLedger,')
}