// 统一资源模型 · 运行时 loader（B2c）—— 浏览器兼容的独立源码 + 引擎注入。
//
// 为什么是一段独立源码：原版引擎与 ui-v2 工厂只认「切片 + 锚点注入」这一种接线方式
//   （build/factorySource.js + build/engineObservation.js），而 loader 必须能在浏览器里跑
//   （不得 import node API）。所以这里只导出两件东西：注入用的源码字符串 + 锚点。
//
// 四条口径（缺一不可）：
//   ① 默认关闭：`RESOURCE_MODEL_RUNTIME` 缺省 0（构建期读环境变量，缺省关闭）⇒ 注入代码全程 no-op，
//      旧轴/旧数据路径逐位不变；
//   ② 显式开启：`calculate()` 的输入带 `resourceModelRuntime: 1` **且**有可用模型包（构建期内联包，
//      或显式传入的 `resourceModel` / `resourceModel[]`）才接管；开关是唯一入口；
//   ③ fail-closed：单个 pilot 包不合规（格式 / 与生产数据不一致 / 触发条件与引擎规则不一致 / 条目不全）
//      ⇒ **该 pilot 资源**保持 legacy 写入，一个数字都不改；同批其他 pilot 不受牵连（故障隔离按 pilot）；
//   ④ 包来源 = 构建期内联：包由 `build/resourceModelPackages.js` 在构建期编译 → 投影 → canonical JSON
//      内联进来（浏览器不跑编译器）；同一份 data/ 两次构建逐字节相同（C744 守）。
//
// 接管点：引擎 `_steps()` 里「本条规则的资源写入」。模型条目按 `legacyRule` 下标映射到同一条规则，
//   在同一时刻用模型的 source/consumer/stateWrite 数值改写试点资源；规则**何时**触发（when/if/chainMin/
//   icd/phase/anyChr）仍由引擎判定 —— loader 只替换「写多少」，不重写调度。这就是「未变异 ⇒ 必然逐位相同；
//   变异 ⇒ 差异只来自模型数值」的结构性保证。
//
// ★ B2c 相对 B2b 扩的五件事（派单 ①~⑤）：
//   1) **同规则 take→gain 有序依赖**：落账点前移到 take 块之后（`_rmSettle(..., 'take')`）——模型先扣点、
//      把**模型的** `env.removed` 回填给引擎，引擎自己的 `gain:"10 * removed"` 与后续 set/target 步读到的
//      就是模型量；模型求值走「本规则开始时的 res 快照 + 模型已写入的值」，不再读 `env.res` 的实时值
//      （那已是整条规则执行完的状态 ⇒ 同一规则里 `set y = res.x` 会读到被清零后的 x）。
//      样板：珂莱塔【灵萃】/【可塑晶质】（`take:{ksz:'all'}` + `gain:{灵萃:'10 * removed'}`）、景燃【命火】。
//   2) **一角色多 pilot**：`migration.pilots[]`（或同一 `chr` 多条内联包）⇒ `byChr[chr]` 是**数组**，
//      按资源分别落账、互不覆盖；同一 (chr,key) 第二条包 fail-closed。样板：菲比【福音】+【告解】、
//      忌炎【破阵值】+【锐意】+【破阵】、景燃【命火】+【阴阳交错】、千咲【绞痕窗】+【C1 待结算】。
//   3) **带 target 步的写点**：`_steps` 在 `rule.target`/`rule.targets` 分支早退，B2b 因此整体拒绝这类包；
//      B2c 在这两个分支的 `return removed;` 前各补一个落账点，并按目标分桶（`targetScoped`）。
//      样板：千咲【虚无绞痕】`jiaoUntil`（规则 ①/①b/⑥ 都带 `target.ledgerOnly`）。
//   4) **passives / anomalies 读数接入 result**：`bundle.passives[]`（只接 stack.buff 的 linear 读者）与
//      `bundle.anomalies[]` 逐条与生产声明对拍（buffRef/zone/per/dur、source 必须是本资源的未知来源），
//      读数写进 `report().packages[].passives/anomalies`：每层系数 × 实时层数、异常事件数与实际生成量。
//      **本批不改伤害**（读者仍由引擎的 stack.buff 承担）；读不到就写 `known:false`，绝不猜。
//   5) **unknown / param 生成量**：`amount.mode` 接受 `unknown`（`unknownInput`）与 `param`（`paramKeys`），
//      逐字要求引擎规则的 gain 就是 `axisVal('<同键>')`（否则 fail-closed：模型不得凭空造输入口），
//      取值走轴级输入（`window.AxisIn.val`，缺省 = 声明的 def，通常 0）；默认未手填 ⇒ `known:false`、
//      实际生成量 0，**不伪造 gained**。
//
// 已知边界（B3 处理，不在本批假装已迁）：
//   · 条件读者（`passive.kind:'conditional'` 或带 min/gate/onlySkills/forChr 等条件字段）不接管；
//   · 阈值读者的乘区改写（把 `res.x` 读法换成模型表达式）没有做——本批只读不通；
//   · 同规则多取（`take` 两个以上试点键）时 `env.removed` 仍按引擎「最后一键胜」的口径，模型侧同样取最后一条。
//
// 注入顺序依赖：本文件的两个 anchor 里，`_rsReset();` 由 `resourceStateSource` 先注入 ——
//   `factorySource` 必须先调 `observeResourceState` 再调 `observeResourceModelRuntime`（现顺序如此，
//   锚点缺失会直接抛错，不会静默跳过）。
import { RESOURCE_MODEL_PACKAGE_TEXT } from './resourceModelPackagesData.js'

const runtimeDefault = Number(process.env.RESOURCE_MODEL_RUNTIME ?? 0) === 1 ? 1 : 0
// 构建期内联的模型包（生成件，纯字符串；浏览器不跑编译器）——见 build/resourceModelPackages.js 的 --write/--check
const packagesInline = `var RESOURCE_MODEL_PACKAGES = JSON.parse(${JSON.stringify(RESOURCE_MODEL_PACKAGE_TEXT)});`

export const resourceModelRuntimeSource = String.raw`
    // ★ B2c（2026-12-12）：统一资源模型·运行时 loader（多 pilot / take→gain 有序 / target 写点 /
    //   passives+anomalies 读数 / unknown+param；默认关闭）。口径见 ui-v2/build/resourceModelRuntimeSource.js
    //   顶部注释（默认关闭 / 显式开启 / fail-closed 按 pilot 隔离 / 构建期内联包 / 正式写口 / env 回填）。
    //   这里的变量一律 var：_steps 在引擎切片里先声明、后调用，var 提升可避免「注入点晚于声明」的 TDZ 风险。
    var RESOURCE_MODEL_FORMAT = 'ww-resource-model-package/1';
    var RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault};
    // ★ 包来源 = 构建期编译 + 投影 + canonical JSON 内联（浏览器不跑编译器）
    ${packagesInline}
    var RESOURCE_MODEL_LEDGER_MAX = 400;
    var RESOURCE_MODEL_KINDS = { count: 1, energy: 1, stack: 1, flag: 1, window: 1, form: 1, internal: 1 };
    var RESOURCE_MODEL_ROLES = { open: 1, close: 1, stamp: 1 };
    var RESOURCE_MODEL_ANOMALIES = { genUnknown: 1, paramMissing: 1, branchAmbiguous: 1 };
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
    // 'axisVal("k")' → 'k'（引擎侧输入口的唯一写法；认不出 = null ⇒ unknown/param 不能接管）
    function _rmAxisKey(spec) {
      if (typeof spec !== 'string') return null;
      var m = spec.trim().match(/^axisVal\(\s*['"]([A-Za-z0-9_]+)['"]\s*\)$/);
      return m ? m[1] : null;
    }
    // 轴级输入的声明（DATA_AXIS_FIELDS._axis 经 AxisIn.fields() 暴露）——没有声明 = 不许读（fail-closed）
    function _rmAxisFieldOf(key) {
      var ai = (typeof window !== 'undefined' && window) ? window.AxisIn : null;
      if (!ai || typeof ai.fields !== 'function') return null;
      var list = ai.fields() || [];
      for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].key) === String(key)) return list[i];
      return null;
    }
    function _rmAxisVal(key) {
      var ai = (typeof window !== 'undefined' && window) ? window.AxisIn : null;
      if (!ai || typeof ai.val !== 'function') return 0;
      var n = _rmNumOf(ai.val(String(key)));
      return n === null ? 0 : n;
    }
    function _rmAxisDefault(key) {
      var f = _rmAxisFieldOf(key);
      if (!f) return null;
      var n = _rmNumOf(f.def);
      return n === null ? 0 : n;
    }
    // 量的两种已知形态 + 两种未知形态：const / expr / unknown / param。
    // unknown 与 param 都必须落到引擎**已有的**轴级输入口（gain 必须是 axisVal('<同键>')），否则拒绝。
    function _rmAmountSpec(amount, tag, push, gainSpec) {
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
        if (/axisVal\(|approxV?\(/.test(expr)) { push(tag + ' 表达式读了轴级输入/外参（请写成 unknown/param，读数要留痕）'); return null; }
        return { kind: 'expr', value: expr };
      }
      if (mode === 'unknown' || mode === 'param') {
        var keys = (mode === 'unknown')
          ? [String(amount.unknownInput == null ? '' : amount.unknownInput)]
          : (Array.isArray(amount.paramKeys) ? amount.paramKeys.map(String) : []);
        keys = keys.filter(function (k) { return String(k).trim() !== ''; });
        if (!keys.length) { push(tag + ' amount.' + (mode === 'unknown' ? 'unknownInput' : 'paramKeys') + ' 缺失'); return null; }
        var engineKey = _rmAxisKey(gainSpec);
        if (engineKey === null) { push(tag + ' 是 ' + mode + '，但引擎规则的 gain 不是 axisVal 输入口（不许凭空造输入）'); return null; }
        if (keys.indexOf(engineKey) < 0) {
          push(tag + ' 的输入口（' + keys.join('/') + '）与引擎 axisVal(' + engineKey + ') 不一致');
          return null;
        }
        for (var i = 0; i < keys.length; i++) {
          if (!_rmAxisFieldOf(keys[i])) push(tag + ' 的轴级输入 ' + keys[i] + ' 没有在 DATA_AXIS_FIELDS 声明');
        }
        return { kind: mode, key: engineKey, keys: keys };
      }
      push(tag + ' amount.mode 不受支持：' + mode);
      return null;
    }
    function _rmAmountValue(amt, env) {
      if (!amt) return 0;
      if (amt.kind === 'const') return Number(amt.value) || 0;
      if (amt.kind === 'expr') { var v = Number(_num(amt.value, env)); return Number.isFinite(v) ? v : 0; }
      return _rmAxisVal(amt.key);   // unknown / param：轴级输入（缺省 = 声明的 def，未手填即 0）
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
    // pilot 名单：包内 'migration.pilots[]'（多 pilot）→ 'migration.pilot'（单条）→ 内联名单里同角色的全部。
    // 最后一级是为了「显式传入编译器整包」（整包没有 migration.pilot）时仍能按内联名单定位，且**多 pilot 不丢**。
    function _rmPilotsOf(pkg) {
      var out = [];
      var mig = (pkg && _rmIsObj(pkg.migration)) ? pkg.migration : null;
      if (mig) {
        if (Array.isArray(mig.pilots)) {
          for (var i = 0; i < mig.pilots.length; i++) {
            var item = mig.pilots[i];
            if (item && item.key) out.push({ key: String(item.key), rid: String(item.rid || ''), kind: String(item.kind || '') });
          }
        } else if (_rmIsObj(mig.pilot) && mig.pilot.key) {
          out.push({ key: String(mig.pilot.key), rid: String(mig.pilot.rid || ''), kind: String(mig.pilot.kind || '') });
        }
      }
      if (out.length) return out;
      var chr = String((pkg && pkg.chr) || '');
      var inline = RESOURCE_MODEL_PACKAGES || [];
      for (var j = 0; j < inline.length; j++) {
        var one = inline[j];
        if (!one || String(one.chr) !== chr) continue;
        var pilot = (one.migration && _rmIsObj(one.migration.pilot)) ? one.migration.pilot : null;
        if (pilot && pilot.key) out.push({ key: String(pilot.key), rid: String(pilot.rid || ''), kind: String(pilot.kind || '') });
      }
      return out;
    }
    // 包校验（共享面）：格式 / 作用域 / N-A / 资源本体与生产数据逐项对齐。任何一条不过 = 该 pilot 不接管。
    function _rmCheckPackage(pkg, pilot, dataStates) {
      var errors = [];
      var push = function (msg) { errors.push(String(msg)); };
      var fail = function () { return { ok: false, errors: errors, model: null }; };
      if (!_rmIsObj(pkg)) { push('模型包不是对象'); return fail(); }
      if (pkg.format !== RESOURCE_MODEL_FORMAT) push('format 必须是 ' + RESOURCE_MODEL_FORMAT);
      if (pkg.scope !== 'character') push('scope 必须是 character');
      if (pkg.na === true) push('N/A 包没有资源面');
      if (!pilot || !pilot.key) { push('定位不到 pilot（缺 migration.pilot(s)，且内联名单里没有该角色）'); return fail(); }
      var chr = String(pkg.chr || ''), key = String(pilot.key), rid = String(pilot.rid);
      if (rid !== chr + '.' + key) push('pilot.rid 必须是 <角色>.<键>（实际 ' + rid + '）');
      var bundle = pkg.bundle;
      if (!_rmIsObj(bundle) || !Array.isArray(bundle.resources)) { push('bundle.resources 缺失'); return fail(); }
      if (pilot.kind && String(pilot.kind) !== '') {
        var decl = null;
        for (var d = 0; d < bundle.resources.length; d++) if (bundle.resources[d] && bundle.resources[d].key === key) { decl = bundle.resources[d]; break; }
        if (decl && String(decl.kind || '') !== String(pilot.kind)) push('migration.pilot.kind 与资源本体不一致（' + pilot.kind + ' ≠ ' + decl.kind + '）');
      }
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
      if (!RESOURCE_MODEL_KINDS[kind]) push('kind 不在支持集：' + kind);
      var scope = String(res.scope || '');
      if (scope !== 'self' && scope !== 'target') push('scope 只支持 self/target（实际 ' + scope + '）');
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
      var ctx = { chr: chr, key: key, rid: rid, kind: kind, scope: scope, modelMax: modelMax, own: own, res: res, errors: errors, push: push };
      return _rmBuildModel(pkg, res, ctx);
    }
    // 读者（PassiveDef）：B2c 只接 stack.buff 的 linear 读者，且逐项与生产声明对拍（buffRef / zone / per / dur）。
    function _rmPassivesOf(pkg, res, ctx) {
      var out = [];
      var list = Array.isArray(pkg.bundle.passives) ? pkg.bundle.passives : [];
      var push = ctx.push, rid = ctx.rid, key = ctx.key;
      var stack = (_rmIsObj(ctx.own.stack) && _rmIsObj(ctx.own.stack[key])) ? ctx.own.stack[key] : null;
      var buffs = (stack && Array.isArray(stack.buff)) ? stack.buff : [];
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        if (!entry || String(entry.res) !== rid) continue;
        var tag = '读者 ' + String(entry.id);
        if (String(entry.kind || '') !== 'linear') { push(tag + ' 只接 linear（每层系数）读者；条件/阈值读者留 B3'); continue; }
        if (!stack) { push(tag + ' 的宿主不是 stack.buff（B2c 只接 stack.buff 线性读者）'); continue; }
        var per = _rmNumOf(entry.per);
        if (per === null) { push(tag + ' 缺 per（每层系数）'); continue; }
        var ref = String(entry.buffRef == null ? '' : entry.buffRef);
        var decl = null;
        for (var j = 0; j < buffs.length; j++) if (buffs[j] && String(buffs[j].id == null ? '' : buffs[j].id) === ref) { decl = buffs[j]; break; }
        if (!decl) { push(tag + ' 的 buffRef「' + (ref || '(空)') + '」在生产 stack.buff 里找不到'); continue; }
        if (String(decl.zone || '') !== String(entry.zone || '')) push(tag + ' zone 与生产 stack.buff 不一致（模型 ' + String(entry.zone) + ' ≠ 数据 ' + String(decl.zone) + '）');
        if (_rmNumOf(decl.per) !== per) push(tag + ' per 与生产 stack.buff 不一致（模型 ' + per + ' ≠ 数据 ' + String(decl.per) + '）');
        var condKeys = ['min', 'gate', 'onlySkills', 'onlyTypes', 'skillType', 'forChr', 'who', 'effect', 'elemType', 'presence'];
        for (var c = 0; c < condKeys.length; c++) {
          if (entry[condKeys[c]] != null) push(tag + ' 带条件字段 ' + condKeys[c] + '（条件读者留 B3）');
        }
        if (entry.duration != null && typeof stack.dur === 'number') {
          if (_rmNumOf(entry.duration) !== stack.dur) push(tag + ' duration 与生产 stack.dur 不一致（模型 ' + String(entry.duration) + ' ≠ 数据 ' + stack.dur + '）');
        }
        out.push({ id: String(entry.id == null ? '' : entry.id), kind: 'linear', res: rid, zone: String(entry.zone || ''),
          per: per, buffRef: ref, scope: String(entry.scope || 'self') });
      }
      // 资源声明的 readers 必须逐条都有 PassiveDef（不许留哑引用）
      var readers = Array.isArray(res.readers) ? res.readers : [];
      for (var r = 0; r < readers.length; r++) {
        var wid = String(readers[r] == null ? '' : readers[r]);
        var found = false;
        for (var o = 0; o < out.length; o++) if (out[o].id === wid) found = true;
        if (!found) push('资源声明了 reader「' + wid + '」但包里没有对应 PassiveDef');
      }
      return out;
    }
    // 异常（AnomalyDef）：B2c 只做「声明 + 事件」派生视图，不产伤害；source 必须是本资源的未知来源。
    function _rmAnomaliesOf(pkg, res, ctx, srcById) {
      var out = [];
      var list = Array.isArray(pkg.bundle.anomalies) ? pkg.bundle.anomalies : [];
      var push = ctx.push, rid = ctx.rid, scope = ctx.scope;
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        if (!entry || String(entry.res) !== rid) continue;
        var tag = '异常 ' + String(entry.id);
        var kind = String(entry.kind || '');
        if (!RESOURCE_MODEL_ANOMALIES[kind]) { push(tag + ' 的 kind 不在三类里：' + kind); continue; }
        var source = String(entry.source == null ? '' : entry.source);
        if (!srcById[source]) { push(tag + ' 的 source「' + (source || '(空)') + '」不是本资源的来源条目'); continue; }
        var srcKind = srcById[source].amount ? String(srcById[source].amount.kind || '') : '';
        if (kind === 'genUnknown' && srcKind !== 'unknown') push(tag + ' 是 genUnknown，但来源不是 unknown 量（实际 ' + srcKind + '）');
        if (kind === 'paramMissing' && srcKind !== 'param') push(tag + ' 是 paramMissing，但来源不是 param 量（实际 ' + srcKind + '）');
        if (!!entry.targetScoped !== (scope === 'target')) push(tag + ' targetScoped 与资源作用域不一致');
        if (String(entry.resolveBy || '') === '') push(tag + ' 缺 resolveBy');
        out.push({ id: String(entry.id == null ? '' : entry.id), kind: kind, res: rid, source: source,
          resolveBy: String(entry.resolveBy || ''), pinAllowed: !!entry.pinAllowed,
          targetScoped: !!entry.targetScoped, inputKey: srcById[source].amount ? String(srcById[source].amount.key || '') : '',
          inputMode: srcKind, ui: _rmIsObj(entry.ui) ? entry.ui : null });
      }
      return out;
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
      var srcs = pick(bundle.sources), uses = pick(bundle.consumers), sets = pick(bundle.stateWrites);
      if (!srcs.length && !uses.length && !sets.length) push('试点资源没有任何写条目');
      if (kind === 'flag' && (srcs.length || uses.length)) push('flag 资源不得有数值生成/消耗条目（C8）');
      var entries = [];
      var srcById = {};
      var trigger = function (entry, tag) {
        if (!_rmIsObj(entry)) { push(tag + ' 不是对象'); return -1; }
        if (!Number.isInteger(entry.legacyRule)) { push(tag + ' 缺 legacyRule 映射'); return -1; }
        var ri = entry.legacyRule;
        if (ri < 0 || ri >= rules.length) { push(tag + ' legacyRule 越界：' + ri); return -1; }
        var rule = rules[ri];
        if (!_rmWritesKey(rule, key)) { push(tag + ' legacyRule ' + ri + ' 指向的规则不写 ' + key); return -1; }
        // ★ B2c：带 'target'/'targets' 的规则不再整体拒绝 —— 引擎在这两处早退，loader 在早退前补了落账点。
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
        var gainOfRule = (_rmIsObj(rules[ri].gain) && Object.prototype.hasOwnProperty.call(rules[ri].gain, key)) ? rules[ri].gain[key] : null;
        if (gainOfRule === null) push(stag + ' 指向的引擎规则没有 gain.' + key);
        amt = _rmAmountSpec(entry.amount, stag, push, gainOfRule);
        if (!amt) continue;
        entries.push({ op: 'src', rule: ri, amount: amt, seq: i, id: String(entry.id) });
        srcById[String(entry.id)] = { rule: ri, amount: amt };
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
        if (entry.amount && (String(entry.amount.mode) === 'unknown' || String(entry.amount.mode) === 'param')) {
          push(utag + ' 的消耗量是未知量（B2c 不接管未知消耗）');
          continue;
        }
        amt = (mode === 'clear' || mode === 'all') ? null : _rmAmountSpec(entry.amount, utag, push, null);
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
          val = _rmAmountSpec(entry.value, wtag, push, (_rmIsObj(rules[ri].set) ? rules[ri].set[key] : null));
          if (!val) continue;
          entries.push({ op: 'set', rule: ri, set: { role: role || 'set', value: val }, seq: i, id: String(entry.id) });
        }
      }
      // 映射完备性：数据集里每条写试点资源的规则都必须有模型条目；条目指向的规则必须真的写它。
      var covered = {};
      for (i = 0; i < entries.length; i++) covered[entries[i].rule] = (covered[entries[i].rule] || 0) + 1;
      for (i = 0; i < rules.length; i++) {
        if (_rmWritesKey(rules[i], key) && !covered[i]) push('规则 ' + i + ' 写 ' + key + ' 但模型没有对应条目');
      }
      var passives = _rmPassivesOf(pkg, res, ctx);
      var anomalies = _rmAnomaliesOf(pkg, res, ctx, srcById);
      if (ctx.errors.length) return { ok: false, errors: ctx.errors, model: null };
      // 应用次序 = 引擎 _steps 的固定序：take → gain → set → clear（同序内按规则下标、条目序）。
      // 「take」是 B2c 的分相标记：take 相在引擎 take 块之后落账（模型先扣点、回填 env.removed），其余相在规则尾。
      var rankOf = function (e) { return e.op === 'use' ? (e.mode === 'clear' ? 3 : 0) : (e.op === 'src' ? 1 : 2); };
      entries.sort(function (a, b) { return (rankOf(a) - rankOf(b)) || (a.rule - b.rule) || (a.seq - b.seq); });
      var byRule = {};
      for (i = 0; i < entries.length; i++) {
        (byRule[entries[i].rule] = byRule[entries[i].rule] || []).push(entries[i]);
      }
      return { ok: true, errors: [], model: {
        chr: ctx.chr, key: key, rid: rid, kind: kind, scope: ctx.scope, flag: kind === 'flag',
        max: ctx.modelMax, byRule: byRule, entries: entries.length, passives: passives, anomalies: anomalies,
      } };
    }
    // 每场 calculate 创建一次（输入换包 = 换运行时）；flag 关闭 / 无包时也留一份可读的诊断。
    function _rmOpen(input) {
      var base = { enabled: false, ok: false, errors: [], steps: 0, writes: 0, ledger: [], packages: [],
        byChr: {}, chr: null, key: null, max: null };
      var explicit = input ? input.resourceModel : null;
      var list = explicit ? (Array.isArray(explicit) ? explicit.slice() : [explicit]) : (RESOURCE_MODEL_PACKAGES || []);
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
        var pilots = _rmPilotsOf(pkg);
        if (!pilots.length) {
          base.packages.push({ chr: String((pkg && pkg.chr) || ''), key: null, rid: null, kind: null, scope: null,
            ok: false, errors: ['定位不到 pilot（缺 migration.pilot(s)，且内联名单里没有该角色）'], steps: 0, writes: 0,
            value: null, last: null, byRule: null, flag: false, max: null, passives: [], anomalies: [] });
          base.errors.push(String((pkg && pkg.chr) || '(无角色)') + '：定位不到 pilot');
          continue;
        }
        for (var p = 0; p < pilots.length; p++) {
          var checked = _rmCheckPackage(pkg, pilots[p], dataStates);
          var pack = { chr: String((pkg && pkg.chr) || ''), key: pilots[p].key, rid: pilots[p].rid, kind: pilots[p].kind || null,
            scope: null, ok: false, errors: checked.errors.slice(), steps: 0, writes: 0, value: null, last: null,
            byRule: null, flag: false, max: null, passives: [], anomalies: [], st: null, lastT: 0, srcStats: {} };
          if (checked.ok) {
            var model = checked.model;
            pack.key = model.key; pack.rid = model.rid; pack.kind = model.kind; pack.scope = model.scope;
            pack.byRule = model.byRule; pack.flag = model.flag; pack.max = model.max;
            pack.passives = model.passives; pack.anomalies = model.anomalies;
            pack.ok = true;
            var same = base.byChr[model.chr] || (base.byChr[model.chr] = []);
            for (var s = 0; s < same.length; s++) {
              if (same[s] && same[s].key === model.key) {
                pack.ok = false;
                pack.errors.push('同一角色出现两条同键 pilot 包：' + model.chr + '.' + model.key);
              }
            }
            if (pack.ok) { same.push(pack); }
          } else {
            pack.ok = false;
          }
          base.packages.push(pack);
          if (!pack.ok) for (var j = 0; j < pack.errors.length; j++) base.errors.push(pack.chr + '：' + pack.errors[j]);
        }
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
        pack.st = null;
        pack.lastT = 0;
        pack.srcStats = {};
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
    // 本规则开始时的 res 快照（targetScoped 按本次事件目标取桶）：模型求值只认「快照 + 模型已写入的值」。
    // 为什么不用 env.res 实时值：整条规则执行完之后 x 可能已经被归零/覆盖（'set y = res.x' + 'set x = 0' 的
    // 同规则组合会把 y 算成 0），那正是 B2b 漏掉的一类失真。快照 = 引擎在该规则「开工那一刻」看到的世界。
    function _rmSnapshot(st, env) {
      var out = Object.create(null);
      var tk = String((env && env.evTarget) || currentTargetKey());
      var keys = Object.keys(st.res || {});
      for (var i = 0; i < keys.length; i++) {
        var rid = keys[i];
        var def = _resDefOf(st, rid);
        out[rid] = (def && def.targetScoped) ? _targetResValue(st, rid, tk) : st.res[rid];
      }
      return out;
    }
    function _rmCapture(st, env) {
      if (!_rm || !_rm.byChr || !st || !st.res) return null;
      var packs = _rm.byChr[st.cn];
      if (!packs || !packs.length) return null;
      var any = false, i;
      for (i = 0; i < packs.length; i++) if (packs[i].ok) { any = true; break; }
      if (!any) return null;
      var snap = _rmSnapshot(st, env);
      var values = {};
      for (i = 0; i < packs.length; i++) if (packs[i].ok) values[packs[i].key] = _rmRead(st, env, packs[i].key);
      // 记住最近一次状态对象与时刻：passives/anomalies 的读数要读**实时状态**（不为读数另建第二份账）
      for (i = 0; i < packs.length; i++) if (packs[i].ok) { packs[i].st = st; packs[i].lastT = Number((env && env.t) || 0); }
      return { snap: snap, values: values };
    }
    // 同一 (事件, 规则) 的相位状态：take 相与 rest 相共用一份运行值/视图；rest 只能结账一次（幂等）。
    function _rmPhaseState(env, idx, base) {
      if (!env) return null;
      var stt = env.__rmPhase;
      if (!_rmIsObj(stt) || stt.rule !== idx) {
        var view = Object.create(null);
        var snap = (base && base.snap) || {};
        for (var k in snap) view[k] = snap[k];
        stt = env.__rmPhase = { rule: idx, view: view, value: {}, before: {}, removed: {}, gained: {}, hadGain: {}, took: false, done: false };
      }
      if (stt.done) return null;
      return stt;
    }
    function _rmViewEnv(env, stt) {
      var env2 = Object.create(env || null);
      env2.res = stt.view;
      env2.removed = Object.prototype.hasOwnProperty.call(stt, 'removedLast') ? stt.removedLast : Number((env && env.removed) || 0);
      return env2;
    }
    function _rmStat(pack, id, gained) {
      if (!pack.srcStats[id]) pack.srcStats[id] = { events: 0, gained: 0 };
      pack.srcStats[id].events++;
      pack.srcStats[id].gained += Number(gained) || 0;
    }
    // 单条模型条目的同刻求值：src 加、use 扣（clear/all/upTo/fixed）、set 覆盖（window open 按 t + dur）
    function _rmApplyEntry(value, entry, env, t) {
      if (entry.op === 'src') return value + _rmAmountValue(entry.amount, env);
      if (entry.op === 'use') {
        if (entry.mode === 'clear' || entry.mode === 'all') return 0;
        var amt = _rmAmountValue(entry.amount, env);
        if (entry.mode === 'upTo') return value - Math.min(Math.max(value, 0), amt);
        return value - amt;   // fixed：与引擎 take 同口径（只夹上限，不额外夹 0）
      }
      if (entry.set.role === 'open') {
        if (entry.set.refresh === 'keep' && value >= t) return value;   // 「已在窗内不刷新」
        return t + entry.set.dur;
      }
      return _rmAmountValue(entry.set.value, env);
    }
    // 落账：phase === 'take' 只跑扣点条目（'take' 相，引擎 take 块之后），否则跑 src/set/clear（规则尾）。
    // 写口 = 引擎正式 '_set'；未变异（模型值 == 引擎值）时连 '_set' 都不调用。
    function _rmSettle(st, rule, base, env, phase) {
      if (!base || !_rm || !_rm.byChr || !st) return;
      var packs = _rm.byChr[st.cn];
      if (!packs || !packs.length) return;
      var rules = (st.def && Array.isArray(st.def.rules)) ? st.def.rules : null;
      var idx = rules ? rules.indexOf(rule) : -1;
      if (idx < 0) return;
      var stt = _rmPhaseState(env, idx, base);
      if (!stt) return;
      var taking = phase === 'take';
      var t = Number((env && env.t) || 0);
      var removed = 0, hadTake = false, settled = 0;
      var i, j, pack, list, entry, prev, next, cap, engine, target, got, isTake, gained, hadGain;
      for (i = 0; i < packs.length; i++) {
        pack = packs[i];
        if (!pack.ok) continue;
        list = pack.byRule ? pack.byRule[idx] : null;
        var touched = !!(list && list.length);
        var running = Object.prototype.hasOwnProperty.call(stt.value, pack.key);
        if (!touched && !running) continue;
        if (!running) {
          if (pack.value === null || base.values[pack.key] !== pack.last) pack.value = base.values[pack.key];
          stt.value[pack.key] = pack.value;
          stt.before[pack.key] = pack.value;
        }
        prev = stt.value[pack.key];
        gained = 0;
        hadGain = false;
        if (touched) {
          for (j = 0; j < list.length; j++) {
            entry = list[j];
            isTake = entry.op === 'use' && entry.mode !== 'clear';
            if (isTake !== taking) continue;
            var before = prev;
            next = _rmApplyEntry(prev, entry, _rmViewEnv(env, stt), t);
            if (_rmNumOf(next) === null) { pack.ok = false; pack.errors.push('规则 ' + idx + ' 求值出非有限数'); return; }
            prev = Number(next);
            // 上限夹取与 _set 同源（_max：数值或表达式；flag 恒 Infinity）——每条后夹，gained 才是**实际**量
            if (!pack.flag) {
              cap = _max(st, pack.key, env);
              if (Number.isFinite(cap) && prev > cap) prev = cap;
            }
            if (isTake) {
              stt.took = true;
              hadTake = true;
              stt.removed[pack.key] = (stt.removed[pack.key] || 0) + (before - prev);
              removed = before - prev;
            }
            if (entry.op === 'src') {
              stt.hadGain[pack.key] = true;
              stt.gained[pack.key] = (stt.gained[pack.key] || 0) + (prev - before);
              hadGain = true;
              gained += prev - before;
              _rmStat(pack, entry.id, prev - before);
            }
            pack.value = prev;
            stt.value[pack.key] = prev;
            stt.view[pack.key] = prev;
          }
        }
        // 写口：只在模型值 != 引擎值时调用正式 _set（未变异 ⇒ 0 写，0 漂移的最强形态）
        engine = _rmRead(st, env, pack.key);
        target = pack.flag ? (stt.value[pack.key] ? 1 : 0) : stt.value[pack.key];
        if (engine !== target) _set(st, pack.key, pack.flag ? !!target : target, env);
        got = _rmRead(st, env, pack.key);
        stt.value[pack.key] = got;
        stt.view[pack.key] = got;
        pack.value = got;
        pack.st = st;
        pack.lastT = t;
        if (!taking) {
          pack.last = got;
          pack.steps++;
          settled++;
          if (got !== engine) pack.writes++;
          if (hadGain && env && env.gained) env.gained[pack.key] = gained;
          if (_rm.ledger.length < RESOURCE_MODEL_LEDGER_MAX) {
            _rm.ledger.push({ chr: pack.chr, key: pack.key, rid: pack.rid, rule: idx,
              before: stt.before[pack.key], after: got,
              removed: Object.prototype.hasOwnProperty.call(stt.removed, pack.key) ? stt.removed[pack.key] : null,
              gained: Object.prototype.hasOwnProperty.call(stt.gained, pack.key) ? stt.gained[pack.key] : null });
          }
        }
      }
      if (taking) {
        // ★ B2c：模型扣点量回填给引擎 —— 同一条规则里自己的 gain("10 * removed") 与后续 set/target 步读到模型量
        if (hadTake) { stt.removedLast = removed; if (env) env.removed = removed; }
        return;
      }
      if (hadTake && env && !Object.prototype.hasOwnProperty.call(stt, 'removedLast')) env.removed = removed;
      stt.done = true;
      if (settled) _rm.steps++;
    }
    function _rmPassiveReadout(pack) {
      var out = [];
      var list = pack.passives || [];
      var st = pack.st;
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        var item = { id: p.id, kind: p.kind, res: p.res, zone: p.zone, per: p.per, buffRef: p.buffRef,
          layers: null, value: null, active: null, known: false, why: '' };
        if (!st) { item.why = '本场没有落账（该资源一条写规则都没走到）'; out.push(item); continue; }
        var rid = String(p.res), key = rid.slice(rid.indexOf('.') + 1);
        var layers = null;
        if (st.stk && Object.prototype.hasOwnProperty.call(st.stk, key) && typeof _liveN === 'function') {
          layers = _rmNumOf(_liveN(st, key, pack.lastT || 0));
        } else {
          layers = _rmNumOf(st.res ? st.res[key] : null);
        }
        if (layers === null) { item.why = '读不到实时层数'; out.push(item); continue; }
        item.layers = layers;
        item.value = p.per * layers;
        item.active = layers > 0;
        item.known = true;
        out.push(item);
      }
      return out;
    }
    function _rmAnomalyReadout(pack) {
      var out = [];
      var list = pack.anomalies || [];
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        var stat = (pack.srcStats && pack.srcStats[a.source]) ? pack.srcStats[a.source] : { events: 0, gained: 0 };
        var input = null, known = false;
        if (a.inputKey) {
          var val = _rmAxisVal(a.inputKey);
          var def = _rmAxisDefault(a.inputKey);
          input = { key: a.inputKey, value: val, def: def, provided: (def === null ? false : val !== def) };
          known = input.provided && stat.events > 0;
        }
        out.push({ id: a.id, kind: a.kind, res: a.res, source: a.source, resolveBy: a.resolveBy,
          pinAllowed: a.pinAllowed, targetScoped: a.targetScoped, mode: a.inputMode,
          events: stat.events, gained: stat.gained, known: known, input: input, ui: a.ui });
      }
      return out;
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
          ok: pack.ok, errors: pack.errors.slice(), steps: pack.steps, writes: pack.writes, max: pack.max,
          passives: _rmPassiveReadout(pack), anomalies: _rmAnomalyReadout(pack) });
      }
      return { enabled: _rm.enabled, ok: _rm.ok, chr: _rm.chr, key: _rm.key, max: _rm.max,
        steps: _rm.steps, writes: _rm.writes, ledger: _rm.ledger.slice(), packages: packs, errors: _rm.errors.slice() };
    }
    // 门面：calculate 与 simulateWithBuffOverrides 在外层（不在本 IIFE 作用域内），
    // 只能经 window 上的这一个对象访问 open/reset/report；其余名字一律不外泄。
    window.__ResourceModelRuntime = { open: _rmOpen, reset: _rmReset, report: _rmReport };
`

// 锚点（都在引擎 window.Mech = (function () { … })() 这个 IIFE 里/外）：
//   · ① function _steps(...) 之前：整段 loader 定义 —— 必须放在这个 IIFE 作用域里，
//     因为正式写口 _set / 表达式求值器 _num / _env 全是这个闭包的局部函数，外面看不到；
//   · ② `let removed = 0;`（_steps 函数体第一行）后取「本规则执行前」的 res 快照（按目标视图读）；
//   · ③ `env.removed = removed;`（take 块末尾）后落「模型扣点」相（B2c：先扣后生，env.removed 回填模型量）；
//   · ④ `_applyTargetStep(rule.target, …)` 后（target 早退分支）落整条规则的模型数值（B2c：千咲 jiaoUntil）；
//   · ⑤ `rule.targets` 循环后（targets 早退分支）同上；
//   · ⑥ 普通返回路径的最后 `return removed;` 前落整条规则的模型数值；
//   · ⑦ `_rsReset();`（每场一次）后重置模型状态，经 window 门面（该处不在 IIFE 作用域内）。
export function observeResourceModelRuntime(observation) {
  observation.before('      function _steps(st, rule, env, t, targetState, hooks) {', resourceModelRuntimeSource)
  observation.after('let removed = 0;', '        const _rmBase = _rmCapture(st, env);')
  observation.after('          env.removed = removed;', '          _rmSettle(st, rule, _rmBase, env, \'take\');')
  observation.replace('          _applyTargetStep(rule.target, st, t, targetState, hooks, env);\n          return removed;',
    '          _applyTargetStep(rule.target, st, t, targetState, hooks, env);\n          _rmSettle(st, rule, _rmBase, env, \'rest\');\n          return removed;')
  observation.replace('          for (const spec of rule.targets) _applyTargetStep(spec, st, t, targetState, hooks, env);\n          return removed;',
    '          for (const spec of rule.targets) _applyTargetStep(spec, st, t, targetState, hooks, env);\n          _rmSettle(st, rule, _rmBase, env, \'rest\');\n          return removed;')
  observation.before('        return removed;\n      }\n      // 单条「目标状态」改动', '        _rmSettle(st, rule, _rmBase, env, \'rest\');')
  observation.after('_rsReset();', '      window.__ResourceModelRuntime.reset();')
}
