// 统一资源模型 · 运行时 loader（B2b）—— 浏览器兼容的独立源码 + 引擎注入。
//
// 为什么是一段独立源码：原版引擎与 ui-v2 工厂只认「切片 + 锚点注入」这一种接线方式
//   （build/factorySource.js + build/engineObservation.js），而 loader 必须能在浏览器里跑
//   （不得 import node API）。所以这里只导出两件东西：注入用的源码字符串 + 两个锚点。
//
// 四条口径（缺一不可）：
//   ① 默认关闭：`RESOURCE_MODEL_RUNTIME` 缺省 0（构建期读环境变量，缺省关闭）⇒ 注入代码全程 no-op，
//      旧轴/旧数据路径逐位不变；
//   ② 显式开启：`calculate()` 的输入带 `resourceModelRuntime: 1` **且**有可用模型包（构建期内联包，
//      或显式传入的 `resourceModel`）才接管；开关是唯一入口；
//   ③ fail-closed：单个角色的包不合规（格式 / 与生产数据不一致 / 触发条件与引擎规则不一致 / 条目不全）
//      ⇒ **该角色**保持 legacy 写入，一个数字都不改；同批其他角色的包不受牵连（故障隔离按角色）；
//   ④ 包来源 = 构建期内联：包由 `build/resourceModelPackages.js` 在构建期编译 → 投影 → canonical JSON
//      内联进来（浏览器不跑编译器）；同一份 data/ 两次构建逐字节相同（C744 守）。
//
// 接管点（唯一）：引擎 `_steps()` 里「本条规则的资源写入」。模型条目按 `legacyRule` 下标映射到同一条规则，
//   在同一时刻用模型的 source/consumer/stateWrite 数值改写试点资源；规则**何时**触发（when/if/chainMin/
//   icd/phase/anyChr）仍由引擎判定 —— loader 只替换「写多少」，不重写调度。这就是「未变异 ⇒ 必然逐位相同；
//   变异 ⇒ 差异只来自模型数值」的结构性保证。
//
// ★ B2b 相对 B2a 扩的三件事：
//   1) **写口**：不再直写 `st.res[key]`，一律走引擎正式写口 `_set(st, rid, v, env)` —— flag 的布尔化、
//      targetScoped 的 per-target 桶、stack 的计时簿记（`_stackSync`）、声明级门（`_resLocked`）与上限夹取
//      （`_max`，含表达式上限）全部由它承担；未变异（模型值 == 引擎值）时连 `_set` 都不调用，0 漂移更强。
//   2) **模型结构**：从 count/self/const 扩到 energy / stack / flag / window(opens+refresh+close) / form /
//      internal、scope=self|target、amount=const|expr、consumer=clear|all|upTo|fixed、stateWrite=set(open|close|
//      stamp)、gate[]/icd/anyChr/when/on/phase。**gate/icd 的语义边界**：触发器仍归引擎，loader 只做
//      「模型声明 == 引擎规则」的逐字等价校验；两侧不一致即 fail-closed（绝不静默忽略门）。
//   3) **env 回填**：`_steps` 的 `env.removed` / `env.gained[rid]` 是**同一事件内**下游规则与 `logEff.fields`
//      读的「实际量」。模型数值与 legacy 分叉时，按模型的实际前值/后值回填这两个字段，保证台账（消耗量/
//      生成量）与声明侧读到的是模型真值。
//
// 已知边界（B2c 处理，不在本批假装已迁）：
//   · 同一规则内 `take → gain` 依赖（如 `gain:{x:"10 * removed"}`）：引擎先用 legacy 的 `removed` 写下 gain，
//     loader 的接管点在规则尾部 ⇒ 变异这类规则时同规则下游 gain 与模型不同步（pilot 已显式避开）；
//   · `passives[]`（阈值/线性读者）与 `anomalies[]` 仍不接管（读数属乘区面）。
//
// 注入顺序依赖：本文件的两个锚点里，`_rsReset();` 由 `resourceStateSource` 先注入 ——
//   `factorySource` 必须先调 `observeResourceState` 再调 `observeResourceModelRuntime`（现顺序如此，
//   锚点缺失会直接抛错，不会静默跳过）。
import { RESOURCE_MODEL_PACKAGE_TEXT } from './resourceModelPackagesData.js'

const runtimeDefault = Number(process.env.RESOURCE_MODEL_RUNTIME ?? 0) === 1 ? 1 : 0
// 构建期内联的模型包（生成件，纯字符串；浏览器不跑编译器）——见 build/resourceModelPackages.js 的 --write/--check
const packagesInline = `var RESOURCE_MODEL_PACKAGES = JSON.parse(${JSON.stringify(RESOURCE_MODEL_PACKAGE_TEXT)});`

export const resourceModelRuntimeSource = String.raw`
    // ★ B2b（2026-12-12）：统一资源模型·运行时 loader（pilot：count/stack/flag/window/form+targetScoped；
    //   默认关闭）。口径见 ui-v2/build/resourceModelRuntimeSource.js 顶部注释（默认关闭 / 显式开启 /
    //   fail-closed 按角色隔离 / 构建期内联包 / 同刻接管 / 正式写口 / env 回填）。
    //   这里的变量一律 var：_steps 在引擎切片里先声明、后调用，var 提升可避免「注入点晚于声明」的 TDZ 风险。
    var RESOURCE_MODEL_FORMAT = 'ww-resource-model-package/1';
    var RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault};
    // ★ 包来源 = 构建期编译 + 投影 + canonical JSON 内联（浏览器不跑编译器）
    ${packagesInline}
    var RESOURCE_MODEL_LEDGER_MAX = 400;
    var RESOURCE_MODEL_KINDS = { count: 1, energy: 1, stack: 1, flag: 1, window: 1, form: 1, internal: 1 };
    var RESOURCE_MODEL_ROLES = { open: 1, close: 1, stamp: 1 };
    var _rm = null;

    function _rmIsObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
    function _rmNumOf(v) {
      if (typeof v === 'boolean') return v ? 1 : 0;
      var n = Number(v);
      return Number.isFinite(n) ? n : null;
    }
    function _rmFlagValue(input) {
      var raw = input ? input.resourceModelRuntime : undefined;
      var v = (raw === undefined || raw === null || raw === '') ? RESOURCE_MODEL_RUNTIME_DEFAULT : raw;
      return v === true || Number(v) === 1;
    }
    // 逐字对拍用（对象键排序、数组保序）：模型与引擎两侧的条件必须 JSON 级相同，不靠人眼。
    function _rmCanon(v) {
      if (Array.isArray(v)) return '[' + v.map(_rmCanon).join(',') + ']';
      if (_rmIsObj(v)) {
        var keys = Object.keys(v).sort(), out = [];
        for (var i = 0; i < keys.length; i++) out.push(JSON.stringify(keys[i]) + ':' + _rmCanon(v[keys[i]]));
        return '{' + out.join(',') + '}';
      }
      return JSON.stringify(v === undefined ? null : v);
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
    // 引擎 _phaseOf：声明有 phase 就用，否则 add/use 归 before、其余归 pre（与 adapter 同一份口径）
    function _rmPhaseOf(rule) {
      return String((rule && rule.phase) || ((rule.add || rule.use) ? 'before' : 'pre'));
    }
    // F6 门列表：if → chainMin → gate{res,min}（顺序与 _scripts/resource-model-adapter.mjs 的 gateExprs 逐字同源）
    function _rmRuleGateList(rule) {
      var out = [];
      if (!rule) return out;
      if (rule.if != null && String(rule.if).trim() !== '') out.push(String(rule.if));
      if (Number.isInteger(rule.chainMin) && rule.chainMin > 0) out.push('chain >= ' + rule.chainMin);
      if (_rmIsObj(rule.gate) && rule.gate.res != null && Number.isFinite(Number(rule.gate.min))) {
        out.push('res.' + String(rule.gate.res) + (Number(rule.gate.min) > 0 ? ' >= ' : ' > ') + String(rule.gate.min));
      }
      return out;
    }
    // 量的两种可接管形态：const 数值、expr 表达式（交给引擎 _num 求值，与引擎同一份求值器）；其余一律拒绝。
    function _rmAmountSpec(amount, tag, push) {
      if (!_rmIsObj(amount)) { push(tag + ' 缺 amount'); return null; }
      var mode = String(amount.mode || '');
      if (mode === 'const') {
        var n = _rmNumOf(amount.value);
        if (n === null) { push(tag + ' amount.value 必须是有限数值'); return null; }
        return { kind: 'const', value: n };
      }
      if (mode === 'expr') {
        var expr = String(amount.value == null ? '' : amount.value);
        if (!expr.trim()) { push(tag + ' amount 是 expr 但表达式为空'); return null; }
        if (/axisVal\(|approxV?\(/.test(expr)) { push(tag + ' 表达式读了轴级输入/外参（未知量不在 B2b 接管面）'); return null; }
        return { kind: 'expr', value: expr };
      }
      push(tag + ' amount.mode 不受支持：' + mode);
      return null;
    }
    // 开窗写法的两种形状（与 adapter 的开窗识别同源）；返回 {refresh,dur}，认不出 = null（fail-closed）
    function _rmOpenSpecOf(value, key) {
      if (!_rmIsObj(value) || String(value.mode || '') !== 'expr') return null;
      var expr = String(value.value == null ? '' : value.value).trim();
      var reset = expr.match(/^t\s*\+\s*(\d+(?:\.\d+)?)$/);
      if (reset) return { refresh: 'reset', dur: Number(reset[1]) };
      var keep = expr.match(/^t\s*<=\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*\?\s*res\.\1\s*:\s*t\s*\+\s*(\d+(?:\.\d+)?)$/);
      if (keep && keep[1] === key) return { refresh: 'keep', dur: Number(keep[2]) };
      return null;
    }
    // 显式整包（诊断/测试）没有 migration.pilot ⇒ 按内联名单里同角色的键定位试点；两处都没有 = 不接管。
    function _rmPilotOf(pkg) {
      if (pkg && _rmIsObj(pkg.migration) && _rmIsObj(pkg.migration.pilot) && pkg.migration.pilot.key) return pkg.migration.pilot;
      var chr = String((pkg && pkg.chr) || '');
      for (var i = 0; i < RESOURCE_MODEL_PACKAGES.length; i++) {
        var item = RESOURCE_MODEL_PACKAGES[i];
        if (item && String(item.chr) === chr && _rmIsObj(item.migration) && _rmIsObj(item.migration.pilot)) return item.migration.pilot;
      }
      return null;
    }
    // 包校验：只认 B2b 支持的结构。任何一条不过 = 该角色整体不接管（fail-closed）。
    function _rmCheckPackage(pkg, dataStates) {
      var errors = [];
      var push = function (msg) { errors.push(String(msg)); };
      var fail = function () { return { ok: false, errors: errors, model: null }; };
      if (!_rmIsObj(pkg)) { push('模型包不是对象'); return fail(); }
      if (pkg.format !== RESOURCE_MODEL_FORMAT) push('format 必须是 ' + RESOURCE_MODEL_FORMAT);
      if (pkg.scope !== 'character') push('scope 必须是 character');
      if (pkg.na === true) push('N/A 包没有资源面');
      var pilot = _rmPilotOf(pkg);
      if (!pilot) { push('定位不到 pilot（缺 migration.pilot，且内联名单里没有该角色）'); return fail(); }
      var chr = String(pkg.chr || ''), key = String(pilot.key), rid = String(pilot.rid);
      if (rid !== chr + '.' + key) push('pilot.rid 必须是 <角色>.<键>（实际 ' + rid + '）');
      var bundle = pkg.bundle;
      if (!_rmIsObj(bundle) || !Array.isArray(bundle.resources)) { push('bundle.resources 缺失'); return fail(); }
      var own = (dataStates && _rmIsObj(dataStates[chr])) ? dataStates[chr] : null;
      if (!own) { push('生产数据没有角色 ' + chr); return fail(); }
      var dataRes = (_rmIsObj(own.res) && _rmIsObj(own.res[key])) ? own.res[key] : null;
      var dataStack = (_rmIsObj(own.stack) && _rmIsObj(own.stack[key])) ? own.stack[key] : null;
      if (!dataRes && !dataStack) push('生产数据没有资源 ' + rid);
      var res = null;
      for (var i = 0; i < bundle.resources.length; i++) {
        if (bundle.resources[i] && bundle.resources[i].key === key) { res = bundle.resources[i]; break; }
      }
      if (!res) { push('包内没有试点资源 ' + rid); return fail(); }
      if (res.id !== rid) push('资源 id 不符：' + String(res.id));
      var kind = String(res.kind || '');
      if (!RESOURCE_MODEL_KINDS[kind]) push('kind 不在 B2b 支持集：' + kind);
      var scope = String(res.scope || '');
      if (scope !== 'self' && scope !== 'target') push('scope 只支持 self/target（实际 ' + scope + '）');
      if (Array.isArray(res.readers) && res.readers.length) push('资源声明了 PassiveDef 读者，读数不在 B2b 接管面');
      // 与生产数据逐项对齐：kind / 作用域 / 门 / 上限。上限一位不差，否则「模型 max 与引擎 max 同源」不成立。
      if (dataRes) {
        if (!!dataRes.flag !== (kind === 'flag')) push('kind 与生产数据 flag 不一致（kind=' + kind + '）');
        if (!!dataRes.targetScoped !== (scope === 'target')) push('scope 与生产数据 targetScoped 不一致（scope=' + scope + '）');
        if (kind === 'stack') push('stack 资源不该同时出现在 res 里');
        var wantChain = Number(dataRes.chainMin || 0), gotChain = Number((res.unlock && res.unlock.chainMin) || 0);
        if (wantChain !== gotChain) push('unlock.chainMin 与数据不一致（模型 ' + gotChain + ' ≠ 数据 ' + wantChain + '）');
        var wantMode = String(dataRes.onlyMode || ''), gotMode = String((res.unlock && res.unlock.onlyMode) || '');
        if (wantMode !== gotMode) push('unlock.onlyMode 与数据不一致（模型 ' + gotMode + ' ≠ 数据 ' + wantMode + '）');
      }
      var modelMax = (res.max && res.max.mode === 'const') ? _rmNumOf(res.max.value)
        : ((res.max && res.max.mode === 'expr') ? String(res.max.value) : null);
      var dataMax = null;
      if (kind === 'stack') {
        dataMax = dataStack ? (typeof dataStack.max === 'number' ? dataStack.max : String(dataStack.max == null ? '' : dataStack.max)) : null;
      } else if (dataRes && typeof dataRes.max === 'number') dataMax = dataRes.max;
      else if (dataRes && typeof dataRes.max === 'string') dataMax = String(dataRes.max);
      if (kind === 'flag') {
        if (res.max != null) push('flag 资源不得声明 max（C1）');
      } else if (kind === 'count' || kind === 'energy' || kind === 'stack' || kind === 'internal') {
        if (modelMax === null) push('数值资源必须声明 max');
        else if (dataMax === null) push('生产数据没有 max，模型却声明了');
        else if (typeof dataMax === 'number' ? !(Number(modelMax) === dataMax) : String(modelMax) !== String(dataMax)) {
          push('模型 max 与生产数据不一致（模型 ' + String(modelMax) + ' ≠ 数据 ' + String(dataMax) + '）');
        }
      } else if (modelMax !== null && dataMax !== null) {
        if (typeof dataMax === 'number' ? !(Number(modelMax) === dataMax) : String(modelMax) !== String(dataMax)) {
          push('模型 max 与生产数据不一致（模型 ' + String(modelMax) + ' ≠ 数据 ' + String(dataMax) + '）');
        }
      }
      var ctx = { chr: chr, key: key, rid: rid, kind: kind, scope: scope, modelMax: modelMax, own: own, errors: errors, push: push };
      return _rmBuildModel(pkg, res, ctx);
    }
    // 条目级校验：触发条件（on/phase/when/gate/icd/anyChr）必须与引擎规则逐字相同；条目必须覆盖全部写点。
    function _rmBuildModel(pkg, res, ctx) {
      var push = ctx.push, key = ctx.key, rid = ctx.rid, kind = ctx.kind;
      var rules = Array.isArray(ctx.own.rules) ? ctx.own.rules : [];
      var bundle = pkg.bundle;
      var pick = function (list) {
        var out = [];
        if (!Array.isArray(list)) return out;
        for (var i = 0; i < list.length; i++) if (list[i] && list[i].res === rid) out.push(list[i]);
        return out;
      };
      if (pick(bundle.passives).length) push('包内声明了 PassiveDef 读者，读数不在 B2b 接管面');
      if (pick(bundle.anomalies).length) push('包内声明了 AnomalyDef，异常视图不在 B2b 接管面');
      var srcs = pick(bundle.sources), uses = pick(bundle.consumers), sets = pick(bundle.stateWrites);
      if (!srcs.length && !uses.length && !sets.length) push('试点资源没有任何写条目');
      if (kind === 'flag' && (srcs.length || uses.length)) push('flag 资源不得有数值生成/消耗条目（C8）');
      var entries = [];
      var trigger = function (entry, tag) {
        if (!_rmIsObj(entry)) { push(tag + ' 不是对象'); return -1; }
        if (!Number.isInteger(entry.legacyRule)) { push(tag + ' 缺 legacyRule 映射'); return -1; }
        var ri = entry.legacyRule;
        if (ri < 0 || ri >= rules.length) { push(tag + ' legacyRule 越界：' + ri); return -1; }
        var rule = rules[ri];
        if (!_rmWritesKey(rule, key)) { push(tag + ' legacyRule ' + ri + ' 指向的规则不写 ' + key); return -1; }
        if (rule.target || rule.targets) { push(tag + ' legacyRule ' + ri + ' 带目标状态步（引擎早退，B2b 不接管）'); return -1; }
        var gateGot = (Array.isArray(entry.gate) ? entry.gate : []).map(String);
        var gateWant = _rmRuleGateList(rule);
        if (gateGot.join('\n') !== gateWant.join('\n')) {
          push(tag + ' gate 与引擎规则不一致（模型 ' + JSON.stringify(gateGot) + ' ≠ 引擎 ' + JSON.stringify(gateWant) + '）');
        }
        if (String(entry.on || 'hit') !== String(rule.on || 'hit')) push(tag + ' on 与引擎规则不一致');
        if (String(entry.phase || _rmPhaseOf(rule)) !== _rmPhaseOf(rule)) push(tag + ' phase 与引擎规则不一致');
        if (_rmCanon(entry.when || null) !== _rmCanon(rule.when || null)) push(tag + ' when 与引擎规则不一致');
        var icdGot = entry.icd == null ? null : String(entry.icd);
        var icdWant = rule.icd == null ? null : String(rule.icd);
        if (icdGot !== icdWant) push(tag + ' icd 与引擎规则不一致（模型 ' + String(icdGot) + ' ≠ 引擎 ' + String(icdWant) + '）');
        if (!!entry.anyChr !== !!rule.anyChr) push(tag + ' anyChr 与引擎规则不一致');
        return ri;
      };
      var i, ri, entry, amt, mode, val, stag, utag, wtag, role, spec, op, openSeen = 0;
      var opens = Array.isArray(res.opens) ? res.opens : [];
      for (i = 0; i < srcs.length; i++) {
        entry = srcs[i];
        stag = '来源 ' + String(entry.id);
        ri = trigger(entry, stag);
        if (ri < 0 || kind === 'flag') continue;
        amt = _rmAmountSpec(entry.amount, stag, push);
        if (!amt) continue;
        if (!(_rmIsObj(rules[ri].gain) && Object.prototype.hasOwnProperty.call(rules[ri].gain, key))) {
          push(stag + ' 指向的引擎规则没有 gain.' + key);
        }
        entries.push({ op: 'src', rule: ri, amount: amt, seq: i, id: String(entry.id) });
      }
      for (i = 0; i < uses.length; i++) {
        entry = uses[i];
        utag = '消耗 ' + String(entry.id);
        ri = trigger(entry, utag);
        if (ri < 0) continue;
        mode = String(entry.mode || '');
        if (['clear', 'all', 'upTo', 'fixed'].indexOf(mode) < 0) { push(utag + ' mode 不支持：' + mode); continue; }
        if (mode === 'clear') {
          if (!Array.isArray(rules[ri].clear) || rules[ri].clear.indexOf(key) < 0) push(utag + ' 指向的引擎规则没有 clear ' + key);
        } else if (!(_rmIsObj(rules[ri].take) && Object.prototype.hasOwnProperty.call(rules[ri].take, key))) {
          push(utag + ' 指向的引擎规则没有 take.' + key);
        }
        amt = (mode === 'clear' || mode === 'all') ? null : _rmAmountSpec(entry.amount, utag, push);
        if ((mode === 'upTo' || mode === 'fixed') && !amt) continue;
        entries.push({ op: 'use', mode: mode, rule: ri, amount: amt, seq: i, id: String(entry.id) });
      }
      for (i = 0; i < sets.length; i++) {
        entry = sets[i];
        wtag = '写点 ' + String(entry.id);
        if (String(entry.op || 'set') !== 'set') { push(wtag + ' op 必须是 set'); continue; }
        ri = trigger(entry, wtag);
        if (ri < 0) continue;
        if (!(_rmIsObj(rules[ri].set) && Object.prototype.hasOwnProperty.call(rules[ri].set, key))) {
          push(wtag + ' 指向的引擎规则没有 set.' + key);
        }
        role = String(entry.role || '');
        if (role !== '' && !RESOURCE_MODEL_ROLES[role]) push(wtag + ' role 不支持：' + role);
        if (role === 'open') {
          if (kind !== 'window') push(wtag + ' role=open 只允许出现在 window 资源');
          spec = _rmOpenSpecOf(entry.value, key);
          if (!spec) { push(wtag + ' 开窗写法不在支持集（只认 t + N 与 keep 写法）'); continue; }
          op = opens[openSeen] || null;
          openSeen++;
          if (!op) { push(wtag + ' 模型 opens[] 缺对应条目'); continue; }
          if (_rmCanon(op.when || null) !== _rmCanon(rules[ri].when || null)) push(wtag + ' opens.when 与引擎规则不一致');
          var opGate = (Array.isArray(op.gate) ? op.gate : []).map(String);
          if (opGate.join('\n') !== _rmRuleGateList(rules[ri]).join('\n')) push(wtag + ' opens.gate 与引擎规则不一致');
          if (_rmNumOf(op.dur) === null) { push(wtag + ' opens.dur 必须是数值'); continue; }
          if (Number(op.dur) !== spec.dur) push(wtag + ' opens.dur（' + String(op.dur) + '）与开窗表达式（' + String(spec.dur) + '）不一致');
          var wantRefresh = String(op.refresh || res.refresh || 'reset');
          if (wantRefresh !== spec.refresh) push(wtag + ' refresh 与开窗写法不一致（模型 ' + wantRefresh + ' ≠ 写法 ' + spec.refresh + '）');
          entries.push({ op: 'set', rule: ri, set: { role: 'open', refresh: wantRefresh, dur: Number(op.dur) }, seq: i, id: String(entry.id) });
        } else {
          val = _rmAmountSpec(entry.value, wtag, push);
          if (!val) continue;
          entries.push({ op: 'set', rule: ri, set: { role: role || 'set', value: val }, seq: i, id: String(entry.id) });
        }
      }
      // 映射完备性：数据集里每条写试点资源的规则都必须有模型条目；条目指向的规则必须真的写它、且不带目标步。
      var covered = {};
      for (i = 0; i < entries.length; i++) covered[entries[i].rule] = (covered[entries[i].rule] || 0) + 1;
      for (i = 0; i < rules.length; i++) {
        if (_rmWritesKey(rules[i], key) && !covered[i]) push('规则 ' + i + ' 写 ' + key + ' 但模型没有对应条目');
      }
      if (ctx.errors.length) return { ok: false, errors: ctx.errors, model: null };
      // 应用次序 = 引擎 _steps 的固定序：take → gain → set → clear（同序内按规则下标、条目序）
      var rankOf = function (e) { return e.op === 'use' ? (e.mode === 'clear' ? 3 : 0) : (e.op === 'src' ? 1 : 2); };
      entries.sort(function (a, b) { return (rankOf(a) - rankOf(b)) || (a.rule - b.rule) || (a.seq - b.seq); });
      var byRule = {};
      for (i = 0; i < entries.length; i++) {
        (byRule[entries[i].rule] = byRule[entries[i].rule] || []).push(entries[i]);
      }
      return { ok: true, errors: [], model: {
        chr: ctx.chr, key: key, rid: rid, kind: kind, scope: ctx.scope, flag: kind === 'flag',
        max: ctx.modelMax, byRule: byRule, entries: entries.length,
      } };
    }
    // 每场 calculate 创建一次（输入换包 = 换运行时）；flag 关闭 / 无包时也留一份可读的诊断。
    function _rmOpen(input) {
      var base = { enabled: false, ok: false, errors: [], steps: 0, writes: 0, ledger: [], packages: [],
        byChr: {}, chr: null, key: null, max: null };
      var explicit = input ? input.resourceModel : null;
      var list = explicit ? [explicit] : (RESOURCE_MODEL_PACKAGES || []);
      if (!list.length) { base.errors.push('没有可用的模型包（构建期未内联 pilot）'); _rm = base; return; }
      if (!_rmFlagValue(input)) {
        base.errors.push('RESOURCE_MODEL_RUNTIME=0（默认关闭）' + (explicit ? '' : '；构建期内联包 ' + list.length + ' 个未启用'));
        _rm = base;
        return;
      }
      base.enabled = true;
      var dataStates = window.DATA_STATES || {};
      for (var i = 0; i < list.length; i++) {
        var pkg = list[i];
        var pack = { chr: String((pkg && pkg.chr) || ''), key: null, rid: null, kind: null, scope: null,
          ok: false, errors: [], steps: 0, writes: 0, value: null, last: null, byRule: null, flag: false, max: null };
        var checked = _rmCheckPackage(pkg, dataStates);
        pack.ok = checked.ok;
        pack.errors = checked.errors.slice();
        if (checked.ok) {
          pack.key = checked.model.key; pack.rid = checked.model.rid; pack.kind = checked.model.kind;
          pack.scope = checked.model.scope; pack.byRule = checked.model.byRule;
          pack.flag = checked.model.flag; pack.max = checked.model.max;
          if (base.byChr[checked.model.chr]) {
            pack.ok = false;
            pack.errors.push('同一角色出现两个 pilot 包：' + checked.model.chr);
          } else {
            base.byChr[checked.model.chr] = pack;
          }
        }
        base.packages.push(pack);
        if (!pack.ok) for (var j = 0; j < pack.errors.length; j++) base.errors.push(pack.chr + '：' + pack.errors[j]);
      }
      var okCount = 0;
      for (i = 0; i < base.packages.length; i++) if (base.packages[i].ok) okCount++;
      base.ok = okCount > 0 && okCount === base.packages.length;
      if (base.packages.length) { base.chr = base.packages[0].chr; base.key = base.packages[0].key; base.max = base.packages[0].max; }
      _rm = base;
    }
    function _rmReset() {
      if (!_rm) return;
      _rm.steps = 0;
      _rm.writes = 0;
      _rm.ledger.length = 0;
      for (var i = 0; i < _rm.packages.length; i++) {
        var pack = _rm.packages[i];
        pack.value = null;
        pack.last = null;
        pack.steps = 0;
        pack.writes = 0;
      }
    }
    // 当前值：**不读 env.res** —— buff-token 档的 env 带着命中前快照（token.snap），读它会拿到旧值；
    // 唯一真值 = 状态侧（与 _set 的写点同源）：非 targetScoped = st.res，targetScoped = 本次事件目标的桶。
    function _rmRead(st, env, key) {
      var def = _resDefOf(st, key);
      var raw = (def && def.targetScoped)
        ? _targetResValue(st, key, String((env && env.evTarget) || currentTargetKey()))
        : st.res[key];
      var n = _rmNumOf(raw);
      return n === null ? 0 : n;
    }
    function _rmCapture(st, env) {
      if (!_rm || !_rm.byChr || !st || !st.res) return null;
      var pack = _rm.byChr[st.cn];
      if (!pack || !pack.ok) return null;
      return _rmRead(st, env, pack.key);
    }
    // 单条模型条目的同刻求值：src 加、use 扣（clear/all/upTo/fixed）、set 覆盖（window open 按 t + dur）
    function _rmApplyEntry(value, entry, env, t) {
      if (entry.op === 'src') return value + (entry.amount.kind === 'const' ? entry.amount.value : Number(_num(entry.amount.value, env)) || 0);
      if (entry.op === 'use') {
        if (entry.mode === 'clear' || entry.mode === 'all') return 0;
        var amt = entry.amount.kind === 'const' ? entry.amount.value : Number(_num(entry.amount.value, env)) || 0;
        if (entry.mode === 'upTo') return value - Math.min(Math.max(value, 0), amt);
        return value - amt;   // fixed：与引擎 take 同口径（只夹上限，不额外夹 0）
      }
      if (entry.set.role === 'open') {
        if (entry.set.refresh === 'keep' && value >= t) return value;   // 「已在窗内不刷新」
        return t + entry.set.dur;
      }
      return entry.set.value.kind === 'const' ? entry.set.value.value : Number(_num(entry.set.value.value, env)) || 0;
    }
    // 在引擎写完本条规则之后落模型数值：只在试点资源上、只在开关打开且该角色包合规时。
    // 写口 = 引擎正式 _set（flag/目标桶/层数簿记/门/上限都由它承担）；未变异时一次都不多写。
    function _rmSettle(st, rule, base, env) {
      if (base === null || base === undefined || !_rm || !_rm.byChr) return;
      var pack = _rm.byChr[st && st.cn];
      if (!pack || !pack.ok) return;
      var rules = (st.def && Array.isArray(st.def.rules)) ? st.def.rules : null;
      var idx = rules ? rules.indexOf(rule) : -1;
      var list = (idx >= 0 && pack.byRule) ? pack.byRule[idx] : null;
      if (!list || !list.length) return;
      // 起手值 / 外部显式写入（轴行种子、行覆盖、异常处置）优先：引擎值被改过 ⇒ 模型重同步。
      if (pack.value === null || base !== pack.last) pack.value = base;
      var before = pack.value;
      var t = Number((env && env.t) || 0);
      var removed = 0, gained = 0, hadTake = false, hadGain = false, cap = null;
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        var prev = pack.value;
        var next = _rmApplyEntry(prev, entry, env, t);
        if (_rmNumOf(next) === null) { pack.ok = false; pack.errors.push('规则 ' + idx + ' 求值出非有限数'); return; }
        pack.value = Number(next);
        // 上限夹取与 _set 同源（_max：数值或表达式；flag 恒 Infinity）——每条后夹，gained 才是**实际**量
        if (!pack.flag) {
          cap = _max(st, pack.key, env);
          if (Number.isFinite(cap) && pack.value > cap) pack.value = cap;
        }
        if (entry.op === 'use' && entry.mode !== 'clear') { hadTake = true; removed += prev - pack.value; }
        if (entry.op === 'src') { hadGain = true; gained += pack.value - prev; }
      }
      var target = pack.flag ? (pack.value ? 1 : 0) : pack.value;
      var engine = _rmRead(st, env, pack.key);
      if (engine !== target) _set(st, pack.key, pack.flag ? !!target : target, env);
      var got = _rmRead(st, env, pack.key);
      if (got !== engine) pack.writes++;   // 「模型真的改了结果」的规则数（诊断用，不参与任何数字）
      // ★ env 回填：同事件内下游规则与 logEff.fields 读的是「实际量」，分叉时必须与模型一致
      if (hadTake && env) env.removed = removed;
      if (hadGain && env && env.gained) env.gained[pack.key] = gained;
      pack.value = got;
      pack.last = got;
      pack.steps++;
      _rm.steps++;
      if (_rm.ledger.length < RESOURCE_MODEL_LEDGER_MAX) {
        _rm.ledger.push({ chr: pack.chr, rule: idx, before: before, after: got, removed: hadTake ? removed : null, gained: hadGain ? gained : null });
      }
    }
    function _rmReport() {
      if (!_rm) {
        return { enabled: false, ok: false, chr: null, key: null, max: null, steps: 0, writes: 0, ledger: [],
          packages: [], errors: ['loader 未创建（本场没有 calculate）'] };
      }
      var packs = [];
      for (var i = 0; i < _rm.packages.length; i++) {
        var pack = _rm.packages[i];
        packs.push({ chr: pack.chr, key: pack.key, rid: pack.rid, kind: pack.kind, scope: pack.scope,
          ok: pack.ok, errors: pack.errors.slice(), steps: pack.steps, writes: pack.writes, max: pack.max });
      }
      return { enabled: _rm.enabled, ok: _rm.ok, chr: _rm.chr, key: _rm.key, max: _rm.max,
        steps: _rm.steps, writes: _rm.writes, ledger: _rm.ledger.slice(), packages: packs, errors: _rm.errors.slice() };
    }
    // 门面：calculate 与 simulateWithBuffOverrides 在外层（不在本 IIFE 作用域内），
    // 只能经 window 上的这一个对象访问 open/reset/report；其余名字一律不外泄。
    window.__ResourceModelRuntime = { open: _rmOpen, reset: _rmReset, report: _rmReport };
`

// 四个锚点（都在引擎 window.Mech = (function () { … })() 这个 IIFE 里/外）：
//   · ① function _steps(...) 之前：整段 loader 定义 —— 必须放在这个 IIFE 作用域里，
//     因为正式写口 _set / 表达式求值器 _num / _env 全是这个闭包的局部函数，外面看不到；
//   · ② let removed = 0;（_steps 函数体第一行）后取「本规则执行前」的资源值（按目标视图读）；
//   · ③ 普通返回路径的最后 return removed; 前落模型数值（目标状态分支会早退，已在校验里排除带 target 的规则）；
//   · ④ _rsReset();（每场一次）后重置模型状态，经 window 门面（该处不在 IIFE 作用域内）。
export function observeResourceModelRuntime(observation) {
  observation.before('      function _steps(st, rule, env, t, targetState, hooks) {', resourceModelRuntimeSource)
  observation.after('let removed = 0;', '        const _rmBase = _rmCapture(st, env);')
  observation.before('        return removed;\n      }\n      // 单条「目标状态」改动', '        _rmSettle(st, rule, _rmBase, env);')
  observation.after('_rsReset();', '      window.__ResourceModelRuntime.reset();')
}
