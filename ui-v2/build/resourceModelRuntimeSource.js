// 统一资源模型·运行时 loader（B2a 试点）—— 浏览器兼容的独立源码 + 引擎注入。
//
// 为什么是一段独立源码：原版引擎与 ui-v2 工厂只认「切片 + 锚点注入」这一种接线方式
//   （build/factorySource.js + build/engineObservation.js），而 loader 必须能在浏览器里跑
//   （不得 import node API）。所以这里只导出两件东西：注入用的源码字符串 + 两个锚点。
//
// 三条口径（缺一不可）：
//   ① 默认关闭：`RESOURCE_MODEL_RUNTIME` 缺省 0（构建期读环境变量，缺省关闭）⇒ 注入代码全程 no-op，
//      旧轴/旧数据路径逐位不变；
//   ② 显式开启：`calculate()` 的输入带 `resourceModelRuntime: 1` **且**带 `resourceModel`（编译模型包）
//      才接管；只给包不给开关 = 不接管（开关优先）；
//   ③ fail-closed：包不合规（格式 / 试点子集 / 与生产数据不一致 / 映射不全）⇒ `ok=false`，
//      引擎保持旧写入，一个数字都不改。
//
// 接管点（唯一）：引擎 `_steps()` 里「本条规则的资源写入」。模型条目按 `legacyRule` 下标映射到同一条规则，
//   在同一时刻用模型的 source/consumer 数值改写试点资源；规则**何时**触发（when/if/gate/icd/phase）
//   仍由引擎判定 —— loader 只替换「写多少」，不重写调度。这就是「未变异 ⇒ 必然逐位相同；
//   变异 ⇒ 差异只来自模型数值」的结构性保证（B1e 报告 §8 第 2 条：引擎仍内联时不要假装已迁移）。
//
// 试点资源：长离·离火（`lihuo`）—— kind=count、三条写规则全是常量（a11/a21 +1、r1 +4、z21 清空）、
//   无窗口 / 无链门 / 无 anyChr / 无 ICD；读者是引擎表达式 `0.05 * res.lihuo`（每层热熔增伤 5%），
//   值一变伤害立刻变（证据见 `_work/dmg-res-runtime-b2a.md` §3）。
//
// 起手值以引擎为准：模型第一次介入时用 `st.res[key]` 的当前值当起点（已含 `init` / 轴行字段 /
//   行级覆盖 / 异常处置），此后若发现引擎值被外部改过（轴上显式写入），模型重同步 —— 与总账 §3.11
//   「手填优先级高于声明 init」一致。
//
// 注入顺序依赖：本文件的两个锚点里，`_rsReset();` 由 `resourceStateSource` 先注入 ——
//   `factorySource` 必须先调 `observeResourceState` 再调 `observeResourceModelRuntime`（现顺序如此，
//   锚点缺失会直接抛错，不会静默跳过）。
const runtimeDefault = Number(process.env.RESOURCE_MODEL_RUNTIME ?? 0) === 1 ? 1 : 0

export const resourceModelRuntimeSource = String.raw`
    // ★ B2a（2026-12-12）：统一资源模型·运行时 loader（试点 长离·离火；默认关闭）
    //   口径见 ui-v2/build/resourceModelRuntimeSource.js 顶部注释（默认关闭 / 显式开启 / fail-closed /
    //   同刻接管 / 起手值以引擎为准）。这里的变量一律 var：_steps 在引擎切片里先声明、后调用，
    //   var 提升可避免「注入点晚于声明」时的 TDZ 风险。
    var RESOURCE_MODEL_FORMAT = 'ww-resource-model-package/1';
    var RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault};
    var RESOURCE_MODEL_PILOT = { chr: '长离', key: 'lihuo', rid: '长离.lihuo' };
    var RESOURCE_MODEL_LEDGER_MAX = 400;
    var _rm = null;

    function _rmNumOf(v) {
      var n = Number(v);
      return Number.isFinite(n) ? n : null;
    }
    function _rmFlagValue(input) {
      var raw = input ? input.resourceModelRuntime : undefined;
      var v = (raw === undefined || raw === null || raw === '') ? RESOURCE_MODEL_RUNTIME_DEFAULT : raw;
      return v === true || Number(v) === 1;
    }
    // 这条规则是否写试点资源（take/gain/set/clear 四原语，与引擎 _steps 同一份口径）
    function _rmWritesKey(rule, key) {
      if (!rule) return false;
      var hit = function (spec) {
        if (!spec) return false;
        if (Array.isArray(spec)) return spec.indexOf(key) >= 0;
        return Object.prototype.hasOwnProperty.call(spec, key);
      };
      return hit(rule.take) || hit(rule.gain) || hit(rule.set) || hit(rule.clear);
    }
    // 包校验：只认本试点支持的子集。任何一条不过 = 整体不接管（fail-closed）。
    function _rmCheckPackage(pkg, dataStates) {
      var errors = [];
      var push = function (msg) { errors.push(String(msg)); };
      var isObj = function (v) { return v !== null && typeof v === 'object' && !Array.isArray(v); };
      if (!isObj(pkg)) { push('模型包不是对象'); return { ok: false, errors: errors, model: null }; }
      if (pkg.format !== RESOURCE_MODEL_FORMAT) push('format 必须是 ' + RESOURCE_MODEL_FORMAT);
      if (pkg.scope !== 'character') push('scope 必须是 character');
      if (pkg.na === true) push('N/A 包没有资源面');
      var bundle = pkg.bundle;
      if (!isObj(bundle) || !Array.isArray(bundle.resources)) {
        push('bundle.resources 缺失');
        return { ok: false, errors: errors, model: null };
      }
      var chr = RESOURCE_MODEL_PILOT.chr, key = RESOURCE_MODEL_PILOT.key, rid = RESOURCE_MODEL_PILOT.rid;
      var own = (dataStates && isObj(dataStates[chr])) ? dataStates[chr] : null;
      if (!own || !isObj(own.res) || !isObj(own.res[key])) push('生产数据没有资源 ' + rid);
      if (own && isObj(own.stack) && own.stack[key]) push('试点资源同时是层数（stack），本试点不支持');
      var res = null;
      for (var i = 0; i < bundle.resources.length; i++) {
        if (bundle.resources[i] && bundle.resources[i].key === key) { res = bundle.resources[i]; break; }
      }
      if (!res) { push('包内没有试点资源 ' + rid); return { ok: false, errors: errors, model: null }; }
      if (res.id !== rid) push('资源 id 不符：' + String(res.id));
      if (res.kind !== 'count') push('试点子集只支持 kind=count（实际 ' + String(res.kind) + '）');
      if (res.scope !== 'self') push('试点子集只支持 scope=self');
      if (!isObj(res.max) || res.max.mode !== 'const' || _rmNumOf(res.max.value) === null) push('max 必须是 const 数值');
      if (!isObj(res.init) || ['full', 'const', 'zero'].indexOf(String(res.init.mode)) < 0) push('init.mode 只支持 full/const/zero');
      if (isObj(res.unlock) && Object.keys(res.unlock).length) push('资源带解锁门（chainMin/onlyMode），本试点不支持');
      if (res.targetScoped === true) push('targetScoped 资源不在本试点');
      if (res.flag === true) push('flag 资源不在本试点');
      if (isObj(res.determinism) && res.determinism.gen !== 'known') push('生成确定性不是 known（' + String(res.determinism.gen) + '）');
      if (Array.isArray(res.readers) && res.readers.length) push('资源声明了 PassiveDef 读者，本试点不实现读数');
      // 与生产数据逐项对齐（上限一位不差；门/作用域/flag 必须同样为空）
      if (own && isObj(own.res) && isObj(own.res[key])) {
        var dataRes = own.res[key];
        if (_rmNumOf(dataRes.max) === null || _rmNumOf(res.max && res.max.value) !== _rmNumOf(dataRes.max)) {
          push('模型 max 与生产数据不一致（模型 ' + String(res.max && res.max.value) + ' ≠ 数据 ' + String(dataRes.max) + '）');
        }
        if (dataRes.flag || dataRes.targetScoped || dataRes.chainMin || dataRes.onlyMode) {
          push('生产数据侧该资源不是纯数值资源（flag/targetScoped/chainMin/onlyMode）');
        }
      }
      var sources = Array.isArray(bundle.sources) ? bundle.sources : [];
      var consumers = Array.isArray(bundle.consumers) ? bundle.consumers : [];
      var srcs = [], uses = [];
      for (i = 0; i < sources.length; i++) if (sources[i] && sources[i].res === rid) srcs.push(sources[i]);
      for (i = 0; i < consumers.length; i++) if (consumers[i] && consumers[i].res === rid) uses.push(consumers[i]);
      if (!srcs.length) push('没有生成来源（SourceDef）');
      var checkWhen = function (when, tag) {
        if (!isObj(when)) { push(tag + ' 缺 when'); return; }
        var keys = Object.keys(when);
        for (var k = 0; k < keys.length; k++) {
          if (keys[k] !== 'skill' && keys[k] !== 'skills') push(tag + ' when.' + keys[k] + ' 不在本试点');
        }
        if (!when.skill && !(Array.isArray(when.skills) && when.skills.length)) push(tag + ' when 没有 skill/skills');
      };
      for (i = 0; i < srcs.length; i++) {
        var s = srcs[i], stag = '来源 ' + String(s.id);
        if (s.on !== 'hit') push(stag + ' on 必须是 hit');
        if (s.per !== 'hit' && s.per !== 'action') push(stag + ' per 只支持 hit/action');
        if (!isObj(s.amount) || s.amount.mode !== 'const' || _rmNumOf(s.amount.value) === null) push(stag + ' amount 必须是 const 数值');
        else if (Number(s.amount.value) < 0) push(stag + ' amount 不能为负');
        if (s.anyChr) push(stag + ' anyChr 不在本试点');
        if (s.icd !== undefined && s.icd !== null) push(stag + ' icd 不在本试点');
        if (Array.isArray(s.gate) && s.gate.length) push(stag + ' gate 不在本试点');
        if (!s.attribution || s.attribution.by !== 'self') push(stag + ' 归属必须是 self');
        if (!Number.isInteger(s.legacyRule)) push(stag + ' 缺 legacyRule 映射');
        checkWhen(s.when, stag);
      }
      for (i = 0; i < uses.length; i++) {
        var c = uses[i], utag = '消耗 ' + String(c.id);
        if (c.on !== 'hit') push(utag + ' on 必须是 hit');
        if (['fixed', 'upTo', 'all', 'clear'].indexOf(String(c.mode)) < 0) push(utag + ' mode 不支持：' + String(c.mode));
        if (c.mode === 'fixed' || c.mode === 'upTo') {
          if (!isObj(c.amount) || c.amount.mode !== 'const' || _rmNumOf(c.amount.value) === null) push(utag + ' amount 必须是 const 数值');
        }
        if (Array.isArray(c.ambiguous) && c.ambiguous.length) push(utag + ' ambiguous 不在本试点');
        if (Array.isArray(c.gate) && c.gate.length) push(utag + ' gate 不在本试点');
        if (!c.attribution || c.attribution.by !== 'self') push(utag + ' 归属必须是 self');
        if (!Number.isInteger(c.legacyRule)) push(utag + ' 缺 legacyRule 映射');
        checkWhen(c.when, utag);
      }
      // 映射完备性：数据集里每条写试点资源的规则都必须有模型条目；每条条目指向的规则必须真的写它、且不带目标步。
      // （漏一条 = 那条规则会继续用旧数值写，模型与引擎就成了两本账 —— 宁可整体不接管。）
      var rules = (own && Array.isArray(own.rules)) ? own.rules : [];
      var entries = srcs.concat(uses);
      var covered = {};
      for (i = 0; i < entries.length; i++) {
        var ri = entries[i].legacyRule;
        if (!Number.isInteger(ri) || ri < 0 || ri >= rules.length) { push('legacyRule 越界：' + String(ri)); continue; }
        if (!_rmWritesKey(rules[ri], key)) push('legacyRule ' + ri + ' 指向的规则不写 ' + key);
        if (rules[ri].target || rules[ri].targets) push('legacyRule ' + ri + ' 带目标状态步，本试点不支持');
        covered[ri] = (covered[ri] || 0) + 1;
      }
      for (i = 0; i < rules.length; i++) {
        if (_rmWritesKey(rules[i], key) && !covered[i]) push('规则 ' + i + ' 写 ' + key + ' 但模型没有对应条目');
      }
      if (JSON.stringify(bundle.stateWrites || []).indexOf(rid) >= 0) push('包内 stateWrites 引用试点资源，本试点不支持');
      if (JSON.stringify(bundle.anomalies || []).indexOf(rid) >= 0) push('包内 anomalies 引用试点资源，本试点不支持');
      if (errors.length) return { ok: false, errors: errors, model: null };
      // 应用次序 = 引擎 _steps 的固定序：take（fixed/upTo/all）→ gain → clear
      var list = [];
      for (i = 0; i < uses.length; i++) {
        var u = uses[i];
        list.push({ kind: 'use', rule: u.legacyRule, mode: String(u.mode), amount: (u.mode === 'fixed' || u.mode === 'upTo') ? Number(u.amount.value) : 0, seq: i });
      }
      for (i = 0; i < srcs.length; i++) {
        var sv = srcs[i];
        list.push({ kind: 'src', rule: sv.legacyRule, amount: Number(sv.amount.value), seq: i });
      }
      var opRank = function (e) { return e.kind === 'src' ? 1 : (e.mode === 'clear' ? 2 : 0); };
      list.sort(function (a, b) { return (opRank(a) - opRank(b)) || (a.rule - b.rule) || (a.seq - b.seq); });
      var byRule = {};
      for (i = 0; i < list.length; i++) {
        var it = list[i];
        if (!byRule[it.rule]) byRule[it.rule] = [];
        byRule[it.rule].push(it);
      }
      return { ok: true, errors: [], model: { chr: chr, key: key, rid: rid, max: Number(res.max.value), byRule: byRule, entries: list.length } };
    }
    // 每场 calculate 创建一次（输入换包 = 换运行时）；flag 关闭 / 无包时也留一份可读的诊断。
    function _rmOpen(input) {
      var pkg = input ? input.resourceModel : null;
      var base = { enabled: false, ok: false, chr: RESOURCE_MODEL_PILOT.chr, key: RESOURCE_MODEL_PILOT.key,
        rid: RESOURCE_MODEL_PILOT.rid, max: null, errors: [], steps: 0, ledger: [], value: null, last: null, byRule: null };
      if (!pkg) {
        base.errors.push('未提供 resourceModel（缺省 = 不启用）');
        _rm = base;
        return;
      }
      if (!_rmFlagValue(input)) {
        base.errors.push('RESOURCE_MODEL_RUNTIME=0（默认关闭）');
        _rm = base;
        return;
      }
      base.enabled = true;
      var check = _rmCheckPackage(pkg, window.DATA_STATES || {});
      base.ok = check.ok;
      base.errors = check.errors.slice();
      if (check.ok) {
        base.max = check.model.max;
        base.byRule = check.model.byRule;
      }
      _rm = base;
    }
    function _rmReset() {
      if (!_rm) return;
      _rm.value = null;
      _rm.last = null;
      _rm.steps = 0;
      _rm.ledger.length = 0;
    }
    function _rmCapture(st) {
      if (!_rm || !_rm.ok || !st || st.cn !== _rm.chr || !st.res) return null;
      return Number(st.res[_rm.key]) || 0;
    }
    function _rmApplyOne(value, entry) {
      if (entry.kind === 'src') return value + entry.amount;
      if (entry.mode === 'clear' || entry.mode === 'all') return 0;
      return value - entry.amount;   // 与引擎 take 同口径：只夹上限（_set），不额外夹 0
    }
    // 在引擎写完本条规则之后，用模型的同刻数值覆盖同一个资源（只在试点资源上、只在 flag 开启且包合规时）。
    // env 预留：B2b 若要按事件时刻/目标写回（窗口、targetScoped）就需要它，本试点不读。
    function _rmSettle(st, rule, base, env) {
      if (base === null || base === undefined || !_rm || !_rm.ok) return;
      if (!st || st.cn !== _rm.chr) return;
      var rules = (st.def && st.def.rules) ? st.def.rules : null;
      var idx = rules ? rules.indexOf(rule) : -1;
      var list = (idx >= 0 && _rm.byRule) ? _rm.byRule[idx] : null;
      if (!list || !list.length) return;
      // 起手值 / 外部显式写入（轴行种子、行覆盖、异常处置）优先：引擎值被改过 ⇒ 模型重同步。
      if (_rm.value === null || base !== _rm.last) _rm.value = base;
      var beforeValue = _rm.value;
      for (var i = 0; i < list.length; i++) _rm.value = _rmApplyOne(_rm.value, list[i]);
      // 写回与引擎 _set 对**本子集**等价：非 flag / 非 targetScoped / 非 stack / 无门 ⇒ _set 只剩
      // 「夹上限后写 st.res」。试点已在校验里把这些分支全部排除，且模型 max 与生产数据逐位相等。
      if (_rm.max !== null && _rm.value > _rm.max) _rm.value = _rm.max;
      if ((Number(st.res[_rm.key]) || 0) !== _rm.value) st.res[_rm.key] = _rm.value;
      _rm.value = Number(st.res[_rm.key]) || 0;
      _rm.last = _rm.value;
      _rm.steps++;
      if (_rm.ledger.length < RESOURCE_MODEL_LEDGER_MAX) _rm.ledger.push({ rule: idx, before: beforeValue, after: _rm.value });
    }
    function _rmReport() {
      if (!_rm) {
        return { enabled: false, ok: false, chr: RESOURCE_MODEL_PILOT.chr, key: RESOURCE_MODEL_PILOT.key,
          max: null, errors: ['loader 未创建（本场没有 calculate）'], steps: 0, ledger: [] };
      }
      return { enabled: _rm.enabled, ok: _rm.ok, chr: _rm.chr, key: _rm.key, max: _rm.max,
        errors: _rm.errors.slice(), steps: _rm.steps, ledger: _rm.ledger.slice() };
    }
`

// 两个锚点都落在引擎 `_steps()` 里：
//   · `let removed = 0;`（函数体第一行）后取「本规则执行前」的资源值（模型重同步的判据）；
//   · 普通返回路径的最后 `return removed;` 前落模型数值（目标状态分支会早退，试点已在校验里排除带 target 的规则）。
export function observeResourceModelRuntime(observation) {
  observation.after('let removed = 0;', '        const _rmBase = _rmCapture(st);')
  observation.before('        return removed;\n      }\n      // 单条「目标状态」改动', '        _rmSettle(st, rule, _rmBase, env);')
  // 每场模拟重置模型状态（与 _rsReset 同一处：`_mech` 建好之后、任何事件之前）。
  observation.after('_rsReset();', '      _rmReset();')
}