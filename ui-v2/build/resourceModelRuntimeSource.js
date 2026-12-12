// 统一资源模型 · 运行时 loader（B2c）—— 浏览器兼容的独立源码 + 引擎注入。
//
// 为什么是一段独立源码：原版引擎与 ui-v2 工厂只认「切片 + 锚点注入」这一种接线方式
//   （build/factorySource.js + build/engineObservation.js），而 loader 必须能在浏览器里跑
//   （不得 import node API）。所以这里只导出两件东西：注入用的源码字符串 + 锚点。
//
// 四条口径（缺一不可）：
//   ① 默认开启（B5c，2026-12-12）：构建期常量 'RESOURCE_MODEL_RUNTIME_DEFAULT = 1'
//      （'RESOURCE_MODEL_RUNTIME' 未设 ⇒ 1）⇒ 有可用模型包即接管。切换门槛 = B5b-1 / B5b-2 连续两批
//      417 轴 0 差异（已满足）；默认臂与显式关闭臂的全库对拍见 '--default-vs-explicit-off'；
//   ② 显式关闭仍回 legacy：输入带 'resourceModelRuntime: 0'（UI「关闭」的落盘值），或构建期
//      'RESOURCE_MODEL_RUNTIME=0'（回滚/对拍）⇒ 注入代码全程 no-op，旧轴/旧数据路径逐位不变；
//      显式开启 'resourceModelRuntime: 1' 与「缺省跟随构建期常量」都要求有可用模型包（构建期内联包，
//      或显式传入的 'resourceModel' / 'resourceModel[]'）；开关仍是唯一入口；
//   ③ fail-closed：单个 pilot 包不合规（格式 / 与生产数据不一致 / 触发条件与引擎规则不一致 / 条目不全）
//      ⇒ **该 pilot 资源**保持 legacy 写入，一个数字都不改；同批其他 pilot 不受牵连（故障隔离按 pilot）；
//   ④ 包来源 = 构建期内联：包由 'build/resourceModelPackages.js' 在构建期编译 → 投影 → canonical JSON
//      内联进来（浏览器不跑编译器）；同一份 data/ 两次构建逐字节相同（C744 守）。
//
// 接管点：引擎 '_steps()' 里「本条规则的资源写入」。模型条目按 'legacyRule' 下标映射到同一条规则，
//   在同一时刻用模型的 source/consumer/stateWrite 数值改写试点资源；规则**何时**触发（when/if/chainMin/
//   icd/phase/anyChr）仍由引擎判定 —— loader 只替换「写多少」，不重写调度。这就是「未变异 ⇒ 必然逐位相同；
//   变异 ⇒ 差异只来自模型数值」的结构性保证。
//
// ★ B2c 相对 B2b 扩的五件事（派单 ①~⑤）：
//   1) **同规则 take→gain 有序依赖**：落账点前移到 take 块之后（'_rmSettle(..., 'take')'）——模型先扣点、
//      把**模型的** 'env.removed' 回填给引擎，引擎自己的 'gain:"10 * removed"' 与后续 set/target 步读到的
//      就是模型量；模型求值走「本规则开始时的 res 快照 + 模型已写入的值」，不再读 'env.res' 的实时值
//      （那已是整条规则执行完的状态 ⇒ 同一规则里 'set y = res.x' 会读到被清零后的 x）。
//      样板：珂莱塔【灵萃】/【可塑晶质】（'take:{ksz:'all'}' + 'gain:{灵萃:'10 * removed'}'）、景燃【命火】。
//   2) **一角色多 pilot**：'migration.pilots[]'（或同一 'chr' 多条内联包）⇒ 'byChr[chr]' 是**数组**，
//      按资源分别落账、互不覆盖；同一 (chr,key) 第二条包 fail-closed。样板：菲比【福音】+【告解】、
//      忌炎【破阵值】+【锐意】+【破阵】、景燃【命火】+【阴阳交错】、千咲【绞痕窗】+【C1 待结算】。
//   3) **带 target 步的写点**：'_steps' 在 'rule.target'/'rule.targets' 分支早退，B2b 因此整体拒绝这类包；
//      B2c 在这两个分支的 'return removed;' 前各补一个落账点，并按目标分桶（'targetScoped'）。
//      样板：千咲【虚无绞痕】'jiaoUntil'（规则 ①/①b/⑥ 都带 'target.ledgerOnly'）。
//   4) **passives / anomalies 读数接入 result**：'bundle.passives[]'（只接 stack.buff 的 linear 读者）与
//      'bundle.anomalies[]' 逐条与生产声明对拍（buffRef/zone/per/dur、source 必须是本资源的未知来源），
//      读数写进 'report().packages[].passives/anomalies'：每层系数 × 实时层数、异常事件数与实际生成量。
//      **本批不改伤害**（读者仍由引擎的 stack.buff 承担）；读不到就写 'known:false'，绝不猜。
//   5) **unknown / param 生成量**：'amount.mode' 接受 'unknown'（'unknownInput'）与 'param'（'paramKeys'），
//      逐字要求引擎规则的 gain 就是 'axisVal('<同键>')'（否则 fail-closed：模型不得凭空造输入口），
//      取值走轴级输入（'window.AxisIn.val'，缺省 = 声明的 def，通常 0）；未手填 ⇒ 'known:false'、
//      实际生成量 0，**不伪造 gained**。
//
// ★ B3 相对 B2c 扩的六件事（派单 ①~⑥）：
//   1) **读者四族接入**：linear（含 per/min/gate/onlySkills/onlyTypes/skillType/elemType/effect/forChr/
//      who/presence 修饰）、conditional（固定值 + gate/who/presence）、threshold（达阈读数，锚定生产
//      'if res.x >= N'；不改写门）、获得动作触发（从落账派生 resourceGain/resourceSpend 事件）。
//      时序 = **本事件 '_steps' 开工那一刻**（与引擎 'stackStep'/'nowActive' 同一拍，本击叠的层不算本击）；
//      持续 = 读 'stk' 的 'start/until' 与 'env.hasBuff.on(buffRef, t)'；不双算 = 读者**只读不写回**，
//      并逐条对拍引擎 buffMap 的存在性（'engineActive'）。
//   2) **unknown / partial unknown**：'AxisIn.provided(key)'（FEATURES.axisIn 有键即手填）区分「显式 0」与
//      「未提供」；未提供 ⇒ 默认 0、'known:false'、'partial:true'（若有已知来源）；已知部分照常算；
//      异常事件只做元数据（'events/gained'），'applied:false'。
//   3) **千咲规则 ⑥ 实轴**：击败（带绞痕且击败者持虚湮之线）→ 解弦视界 3 秒 → 队友命中 → 补绞痕 30 秒；
//      loader 在 anyChr 的 target 早退分支里按目标落账（真实 target 桶），不再只靠结构断言。
//   4) **多 pilot 单包多资源**：'migration.pilots[]' 一角色一包；同一 key 出现两次（包内或跨包）整条拒绝。
//   5) **可审计**：'report().fingerprint' 记录 flag（构建期/运行期/生效）、每个 pilot 的源包 sha256、
//      实际写规则下标、unknown/param/anomaly/passive/trigger 计数；包集合另有确定性摘要（FNV-1a 64）。
//   6) **显式 0 与未提供可区分**：'input.provided' 走 'AxisIn.provided'，不再用「值 ≠ 默认值」猜。
//
// 已知边界（B3 已接一部分，仍在 B4）：
//   · 读者读数只到「声明级存在性 + 拍上可判的修饰」：onlyTypes / elemType / effect / skillType 这些
//     依赖伤害结算上下文的过滤，读数里只报声明值，真值仍由引擎的 Engine.Buff 判（不在这里造第二套）；
//   · 阈值读者（PassiveDef.kind='threshold'）只读数、不改写门：引擎的 'if res.x >= N' 仍是唯一判定，
//     模型侧只把「达阈 / 未达 / 未知未达阻塞」映出来（防双算的结构性做法）；
//   · 「获得动作触发」（Wu 第 ⑥ 类）按原文是**正常规则**，引擎持有触发权；loader 只从自己的落账派生
//     resourceGain / resourceSpend 事件（元数据，不重放效果），'applied:false'。
//
// 注入顺序依赖：本文件的两个 anchor 里，'_rsReset();' 由 'resourceStateSource' 先注入 ——
//   'factorySource' 必须先调 'observeResourceState' 再调 'observeResourceModelRuntime'（现顺序如此，
//   锚点缺失会直接抛错，不会静默跳过）。
import { RESOURCE_MODEL_PACKAGE_TEXT } from './resourceModelPackagesData.js'

// ★ B5c：构建期默认**开启**。`RESOURCE_MODEL_RUNTIME=0` / `false` 是唯一的构建期关闸（回滚、
//   与旧路径对拍都用它）；未设、空串或其它值 ⇒ 1（默认接管）。
const runtimeEnv = String(process.env.RESOURCE_MODEL_RUNTIME ?? '1').trim().toLowerCase()
const runtimeDefault = runtimeEnv === '0' || runtimeEnv === 'false' ? 0 : 1
// 构建期内联的模型包（生成件，纯字符串；浏览器不跑编译器）——见 build/resourceModelPackages.js 的 --write/--check
const packagesInline = `var RESOURCE_MODEL_PACKAGES = JSON.parse(${JSON.stringify(RESOURCE_MODEL_PACKAGE_TEXT)});`

export const resourceModelRuntimeSource = String.raw`
    // ★ B2c（2026-12-12）：统一资源模型·运行时 loader（多 pilot / take→gain 有序 / target 写点 /
    //   passives+anomalies 读数 / unknown+param）。★ B5c：默认开启（RESOURCE_MODEL_RUNTIME_DEFAULT = 1），
    //   显式关闭（输入 0 / 构建期 RESOURCE_MODEL_RUNTIME=0）仍回 legacy。口径见
    //   ui-v2/build/resourceModelRuntimeSource.js 顶部注释（默认开启 / 显式关闭回 legacy / fail-closed
    //   按 pilot 隔离 / 构建期内联包 / 正式写口 / env 回填）。
    //   这里的变量一律 var：_steps 在引擎切片里先声明、后调用，var 提升可避免「注入点晚于声明」的 TDZ 风险。
    var RESOURCE_MODEL_FORMAT = 'ww-resource-model-package/1';
    var RESOURCE_MODEL_RUNTIME_DEFAULT = ${runtimeDefault};
    // ★ 包来源 = 构建期编译 + 投影 + canonical JSON 内联（浏览器不跑编译器）
    ${packagesInline}
    var RESOURCE_MODEL_LEDGER_MAX = 400;
    var RESOURCE_MODEL_KINDS = { count: 1, energy: 1, stack: 1, flag: 1, window: 1, form: 1, internal: 1 };
    var RESOURCE_MODEL_ROLES = { open: 1, close: 1, stamp: 1, refresh: 1 };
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
    // ★ B3：「显式 0」与「未提供」的唯一判据 —— FEATURES.axisIn 里**有键**（AxisIn.set 写进去的）即手填。
    //   不再用 'val !== def' 猜：显式填 0 与没填都必须能区分（派单 ②）。AxisIn 是原版对象，这里只补一个
    //   只读方法（幂等；不改任何既有语义/取值）。
    function _rmAxisProvided(key) {
      var ai = (typeof window !== 'undefined' && window) ? window.AxisIn : null;
      if (ai && typeof ai.provided === 'function') {
        try { return !!ai.provided(String(key)); } catch (e) { /* 退回下面同一份判据 */ }
      }
      var bag = (typeof window !== 'undefined' && window && window.FEATURES) ? window.FEATURES.axisIn : null;
      return !!(bag && Object.prototype.hasOwnProperty.call(bag, String(key)));
    }
    function _rmEnsureAxisProvided() {
      var ai = (typeof window !== 'undefined' && window) ? window.AxisIn : null;
      if (!ai || typeof ai.provided === 'function') return;
      ai.provided = function (key) {
        var bag = (window && window.FEATURES) ? window.FEATURES.axisIn : null;
        return !!(bag && Object.prototype.hasOwnProperty.call(bag, String(key)));
      };
    }
    // 量的两种已知形态 + 两种未知形态：const / expr / unknown / param。
    // unknown 与 param 都必须落到引擎**已有的**轴级输入口（gain 必须是 axisVal('<同键>')），否则拒绝。
    // ★ B5a：expr 若读外参（axisVal / approxV / approx），必须带 amount.inputs（读数留痕）+ 键已声明；
    //   求值仍走引擎同一份表达式求值器（_num），与引擎逐位同源。consume 的 unknown 允许
    //   axisVal('k') 与 min(res.<本键>, axisVal('k')) 两种生产写法（引擎 take 语义 = min(当前, 输入)）。
    var _rmExternRe = [/axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
      /approxV\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
      /approx\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g];
    function _rmExternKeys(expr) {
      var out = [], text = String(expr == null ? '' : expr);
      for (var r = 0; r < _rmExternRe.length; r++) {
        var re = _rmExternRe[r], m;
        re.lastIndex = 0;
        while ((m = re.exec(text)) !== null) if (out.indexOf(m[1]) < 0) out.push(m[1]);
      }
      return out.sort();
    }
    function _rmExternDeclared(key) {
      if (_rmAxisFieldOf(key)) return true;
      var approx = (typeof window !== 'undefined' && window && window.DATA_APPROX) ? window.DATA_APPROX : null;
      var items = (approx && Array.isArray(approx.items)) ? approx.items : [];
      for (var i = 0; i < items.length; i++) if (items[i] && String(items[i].id) === String(key)) return true;
      return false;
    }
    function _rmAmountSpec(amount, tag, push, engineSpec, resKey) {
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
        var externKeys = _rmExternKeys(expr);
        var inputs = Array.isArray(amount.inputs) ? amount.inputs.map(String) : [];
        if (externKeys.length) {
          if (!inputs.length) {
            push(tag + ' 表达式读了外参（' + externKeys.join('/') + '）但没写 amount.inputs —— 读数必须留痕');
            return null;
          }
          for (var ii = 0; ii < externKeys.length; ii++) {
            if (inputs.indexOf(externKeys[ii]) < 0) { push(tag + ' 的外参 ' + externKeys[ii] + ' 不在 amount.inputs 里'); return null; }
            if (!_rmExternDeclared(externKeys[ii])) push(tag + ' 的外参 ' + externKeys[ii] + ' 没有声明口（轴级输入 / DATA_APPROX.items）');
          }
        } else if (inputs.length) {
          push(tag + ' 写了 amount.inputs，但表达式没有读任何外参');
        }
        return { kind: 'expr', value: expr, inputs: externKeys };
      }
      if (mode === 'unknown' || mode === 'param') {
        var keys = (mode === 'unknown')
          ? [String(amount.unknownInput == null ? '' : amount.unknownInput)]
          : (Array.isArray(amount.paramKeys) ? amount.paramKeys.map(String) : []);
        keys = keys.filter(function (k) { return String(k).trim() !== ''; });
        if (!keys.length) { push(tag + ' amount.' + (mode === 'unknown' ? 'unknownInput' : 'paramKeys') + ' 缺失'); return null; }
        var engineKey = _rmAxisKey(engineSpec);
        if (engineKey === null && typeof engineSpec === 'string' && resKey) {
          var wrapped = String(engineSpec).trim().match(
            /^min\(\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*,\s*axisVal\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)\s*\)$/);
          if (wrapped && wrapped[1] === String(resKey)) engineKey = wrapped[2];
        }
        if (engineKey === null) { push(tag + ' 是 ' + mode + '，但引擎规则里没有对应的 axisVal 输入口（不许凭空造输入）'); return null; }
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
    // 开窗写法的形状（与 adapter 的开窗识别同源）；返回 {refresh,dur,durExpr}，认不出 = null（fail-closed）。
    //   · t + N                    → reset / dur=N
    //   · t <= res.k ? res.k : t+N → keep / dur=N（三元 keep 写法）
    //   · max(res.k, t + N)        → keep / dur=N（生产数据里达妮娅「熵变强化」的续期写法：不缩短既有窗口）
    //   · t + (cond ? A : B)       → reset / durExpr（凌阳 5/10 秒、莫特斐 10/17 秒的分档窗长）
    function _rmOpenSpecOf(value, key) {
      if (!_rmIsObj(value) || String(value.mode || '') !== 'expr') return null;
      var expr = String(value.value == null ? '' : value.value).trim();
      var reset = expr.match(/^t\s*\+\s*(\d+(?:\.\d+)?)$/);
      if (reset) return { refresh: 'reset', dur: Number(reset[1]), durExpr: null };
      var keep = expr.match(/^t\s*<=\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*\?\s*res\.\1\s*:\s*t\s*\+\s*(\d+(?:\.\d+)?)$/);
      if (keep && keep[1] === key) return { refresh: 'keep', dur: Number(keep[2]), durExpr: null };
      var maxKeep = expr.match(/^max\(\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*,\s*t\s*\+\s*(\d+(?:\.\d+)?)\s*\)$/);
      if (maxKeep && maxKeep[1] === key) return { refresh: 'keep', dur: Number(maxKeep[2]), durExpr: null };
      var dyn = expr.match(/^t\s*\+\s*(\(.+\))$/);
      if (dyn) return { refresh: 'reset', dur: null, durExpr: dyn[1] };
      return null;
    }
    // pilot 名单：包内 'migration.pilots[]'（多 pilot）→ 'migration.pilot'（单条）→ 内联名单里同角色的全部。
    // 最后一级是为了「显式传入编译器整包」（整包没有 migration.pilot）时仍能按内联名单定位，且**多 pilot 不丢**。
    function _rmPilotsOf(pkg) {
      var out = [];
      var packPilot = function (item) {
        if (!item || !item.key) return;
        out.push({ key: String(item.key), rid: String(item.rid || ''), kind: String(item.kind || ''),
          sha: String(item.sourcePackageSha256 || '') });
      };
      var mig = (pkg && _rmIsObj(pkg.migration)) ? pkg.migration : null;
      if (mig) {
        if (Array.isArray(mig.pilots)) {
          for (var i = 0; i < mig.pilots.length; i++) packPilot(mig.pilots[i]);
        } else if (_rmIsObj(mig.pilot)) {
          packPilot(mig.pilot);
        }
      }
      if (out.length) return out;
      var chr = String((pkg && pkg.chr) || '');
      var inline = RESOURCE_MODEL_PACKAGES || [];
      var seenInline = {};
      for (var j = 0; j < inline.length; j++) {
        var one = inline[j];
        if (!one || String(one.chr) !== chr) continue;
        var mig2 = (one.migration && _rmIsObj(one.migration)) ? one.migration : null;
        var list2 = (mig2 && Array.isArray(mig2.pilots)) ? mig2.pilots
          : ((mig2 && _rmIsObj(mig2.pilot)) ? [mig2.pilot] : []);
        for (var k = 0; k < list2.length; k++) {
          var pilot = list2[k];
          if (!pilot || !pilot.key || seenInline[String(pilot.key)]) continue;
          seenInline[String(pilot.key)] = true;
          out.push({ key: String(pilot.key), rid: String(pilot.rid || ''), kind: String(pilot.kind || ''),
            sha: String(pilot.sourcePackageSha256 || '') });
        }
      }
      return out;
    }
    // ★ B3：包级形状（多资源/多 pilot 一致性）——同一 key 双份、pilot 键重复、资源漏挂 pilots 都要整条拒绝。
    //   'resourceModel' 显式传整包（编译器产物、无 migration）时不做「资源必须列进 pilots」这一条（按内联名单定位）。
    function _rmPackageShapeErrors(pkg) {
      var errors = [];
      var push = function (msg) { errors.push(String(msg)); };
      if (!_rmIsObj(pkg)) { push('模型包不是对象'); return errors; }
      var bundle = pkg.bundle;
      if (!_rmIsObj(bundle) || !Array.isArray(bundle.resources)) { push('bundle.resources 缺失'); return errors; }
      var resKeys = {};
      for (var i = 0; i < bundle.resources.length; i++) {
        var res = bundle.resources[i];
        if (!_rmIsObj(res) || !res.key) { push('bundle.resources[' + i + '] 缺 key'); continue; }
        if (Object.prototype.hasOwnProperty.call(resKeys, String(res.key))) push('包内同一资源键出现两次：' + String(res.key));
        resKeys[String(res.key)] = res;
      }
      var mig = (pkg.migration && _rmIsObj(pkg.migration)) ? pkg.migration : null;
      var declared = (mig && Array.isArray(mig.pilots)) ? mig.pilots.slice()
        : ((mig && _rmIsObj(mig.pilot)) ? [mig.pilot] : null);
      if (!declared) return errors;
      var seen = {};
      for (var p = 0; p < declared.length; p++) {
        var pilot = declared[p];
        if (!_rmIsObj(pilot) || !pilot.key) { push('migration.pilots[' + p + '] 缺 key'); continue; }
        var key = String(pilot.key);
        if (Object.prototype.hasOwnProperty.call(seen, key)) push('migration.pilots 里同一键出现两次：' + key);
        seen[key] = true;
        if (!resKeys[key]) push('migration.pilots 指向的资源不在包内：' + key);
      }
      for (var k in resKeys) {
        if (Object.prototype.hasOwnProperty.call(resKeys, k) && !seen[k]) push('包内资源未列入 migration.pilots：' + k);
      }
      return errors;
    }
    // ★ B4：准入维度（派单 ①「每资源 kind/写口/读者/unknown/target/window 逐项标记」）。
    //   每个错误都挂一个维度，report 里逐资源给出 supported/blocked/na —— 未准入资源在运行时**不被接管**
    //   （fail-closed 按资源隔离，同批其他资源照常），这条判据比「包形状对」更靠前，是 B4 的准入闸。
    var RESOURCE_MODEL_DIMS = ['kind', 'write', 'reader', 'unknown', 'target', 'window'];
    // 包校验（共享面）：格式 / 作用域 / N-A / 资源本体与生产数据逐项对齐。任何一条不过 = 该 pilot 不接管。
    function _rmCheckPackage(pkg, pilot, dataStates) {
      var errors = [];
      var blocked = [];
      var dim = 'kind';
      var setDim = function (d) { dim = String(d); };
      var push = function (msg) { errors.push(String(msg)); blocked.push({ dim: dim, msg: String(msg) }); };
      var fail = function () { return { ok: false, errors: errors, blocked: blocked, model: null }; };
      if (!_rmIsObj(pkg)) { push('模型包不是对象'); return fail(); }
      if (pkg.format !== RESOURCE_MODEL_FORMAT) push('format 必须是 ' + RESOURCE_MODEL_FORMAT);
      if (pkg.scope !== 'character') push('scope 必须是 character');
      if (pkg.na === true) push('N/A 包没有资源面');
      if (!pilot || !pilot.key) { push('定位不到 pilot（缺 migration.pilot(s)，且内联名单里没有该角色）'); return fail(); }
      var chr = String(pkg.chr || ''), key = String(pilot.key), rid = String(pilot.rid);
      if (rid !== chr + '.' + key) push('pilot.rid 必须是 <角色>.<键>（实际 ' + rid + '）');
      var bundle = pkg.bundle;
      if (!_rmIsObj(bundle) || !Array.isArray(bundle.resources)) { push('bundle.resources 缺失'); return fail(); }
      // ★ B3：多资源包 —— 包内资源键必须唯一（同一 key 两份 = 双包，整条拒绝）
      var resKeys = {}, resList = {};
      for (var rk = 0; rk < bundle.resources.length; rk++) {
        var one = bundle.resources[rk];
        if (!_rmIsObj(one) || !one.key) { push('bundle.resources[' + rk + '] 缺 key'); continue; }
        if (Object.prototype.hasOwnProperty.call(resKeys, String(one.key))) push('包内同一资源键出现两次：' + String(one.key));
        resKeys[String(one.key)] = true;
        resList[String(one.key)] = one;
      }
      if (pilot.kind && String(pilot.kind) !== '') {
        var decl = resList[key] || null;
        if (decl && String(decl.kind || '') !== String(pilot.kind)) push('migration.pilot.kind 与资源本体不一致（' + pilot.kind + ' ≠ ' + decl.kind + '）');
      }
      var own = (dataStates && _rmIsObj(dataStates[chr])) ? dataStates[chr] : null;
      if (!own) { push('生产数据没有角色 ' + chr); return fail(); }
      var dataRes = (_rmIsObj(own.res) && _rmIsObj(own.res[key])) ? own.res[key] : null;
      var dataStack = (_rmIsObj(own.stack) && _rmIsObj(own.stack[key])) ? own.stack[key] : null;
      if (!dataRes && !dataStack) push('生产数据没有资源 ' + rid);
      var res = resList[key] || null;
      if (!res) { push('包内没有试点资源 ' + rid); return fail(); }
      if (res.id !== rid) push('资源 id 不符：' + String(res.id));
      // ★ B4：构建期准入标记（等价性准入：结构合规但基线对不上的资源在这里被点名拒绝）。缺省 = 参与运行时准入。
      if (_rmIsObj(res.admission) && String(res.admission.status || '') !== 'supported') {
        setDim('admission');
        push('构建期准入拒绝（' + String(res.admission.status || 'blocked') + '）：' + String(res.admission.reason || res.admission.dimension || '未给原因'));
        setDim('kind');
      }
      var kind = String(res.kind || '');
      if (!RESOURCE_MODEL_KINDS[kind]) push('kind 不在支持集：' + kind);
      var scope = String(res.scope || '');
      if (scope !== 'self' && scope !== 'target') push('scope 只支持 self/target（实际 ' + scope + '）');
      // 与生产数据逐项对齐：kind / 作用域 / 门 / 上限。上限一位不差，否则「模型 max 与引擎 max 同源」不成立。
      if (dataRes) {
        setDim('target');
        if (!!dataRes.flag !== (kind === 'flag')) push('kind 与生产数据 flag 不一致（kind=' + kind + '）');
        if (!!dataRes.targetScoped !== (scope === 'target')) push('scope 与生产数据 targetScoped 不一致（scope=' + scope + '）');
        setDim('kind');
        // ★ B3：res+stack 双声明是合法形状（容器/簿记在 res、层数/衰减/buff 在 stack）——改成一致性校验：
        if (dataStack && kind !== 'stack') push('生产数据在 stack 里声明了 ' + key + '，模型必须按 stack 接管（实际 ' + kind + '）');
        if (!dataStack && kind === 'stack') push('模型声明 stack，但生产数据没有 stack.' + key);
        if (kind === 'stack' && dataStack && dataRes.max != null && dataStack.max != null
          && String(dataRes.max) !== String(dataStack.max)) {
          push('stack 资源的 res.max 与 stack.max 不一致（' + String(dataRes.max) + ' ≠ ' + String(dataStack.max) + '）');
        }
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
      var ctx = { chr: chr, key: key, rid: rid, kind: kind, scope: scope, modelMax: modelMax, own: own, res: res,
        errors: errors, blocked: blocked, setDim: setDim, push: push };
      return _rmBuildModel(pkg, res, ctx);
    }
    // 读者（PassiveDef）：B3 接四族 —— linear / conditional / threshold / 获得动作触发（由落账派生，不在此处）。
    // 校验口径：逐字段与生产声明对拍（stack.buff 的 per/value/if/min/only*/type/elemType/effect/forChr/who/scope/zone），
    //   或（threshold）锚定生产规则 'if res.<key> <cmp> <N>'。任何一条不一致 = 该 pilot fail-closed（不接管）。
    function _rmPassivesOf(pkg, res, ctx) {
      var out = [];
      var list = Array.isArray(pkg.bundle.passives) ? pkg.bundle.passives : [];
      var push = ctx.push, rid = ctx.rid, key = ctx.key;
      ctx.setDim('reader');
      var stack = (_rmIsObj(ctx.own.stack) && _rmIsObj(ctx.own.stack[key])) ? ctx.own.stack[key] : null;
      var buffs = (stack && Array.isArray(stack.buff)) ? stack.buff : [];
      var declOf = function (ref) {
        for (var j = 0; j < buffs.length; j++) if (buffs[j] && String(buffs[j].id == null ? '' : buffs[j].id) === ref) return buffs[j];
        return null;
      };
      var sameNumOrExpr = function (a, b) {
        if (a == null || b == null) return a == null && b == null;
        if (typeof a === 'number' || typeof b === 'number') return _rmNumOf(a) === _rmNumOf(b);
        return String(a).trim() === String(b).trim();
      };
      var sameArray = function (a, b) { return _rmCanon(a == null ? null : a) === _rmCanon(b == null ? null : b); };
      var gatesOfDecl = function (decl) {
        return (decl && decl.if != null && String(decl.if).trim() !== '') ? [String(decl.if)] : [];
      };
      var rules = Array.isArray(ctx.own.rules) ? ctx.own.rules : [];
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        if (!entry || String(entry.res) !== rid) continue;
        var tag = '读者 ' + String(entry.id);
        var kind = String(entry.kind || '');
        if (kind !== 'linear' && kind !== 'conditional' && kind !== 'threshold') {
          push(tag + ' 的 kind 不在 linear/conditional/threshold 里：' + kind);
          continue;
        }
        var mirror = String(entry.enforcedBy || '') === 'ruleGate';
        if (String(entry.enforcedBy || '') !== '' && !mirror) push(tag + ' 的 enforcedBy 只支持 ruleGate（实际 ' + String(entry.enforcedBy) + '）');
        if (mirror && kind !== 'threshold') push(tag + ' 的 enforcedBy=ruleGate 只允许 kind=threshold');
        if (mirror && (entry.per != null || entry.value != null || String(entry.buffRef || '') !== '')) {
          push(tag + ' 是规则门镜像（enforcedBy=ruleGate），不得挂 per/value/buffRef（会与引擎同门双算）');
        }
        var zone = String(entry.zone || '');
        if (!zone && !mirror) push(tag + ' 缺 zone（读者必须点名乘区）');
        var ref = String(entry.buffRef == null ? '' : entry.buffRef);
        var decl = ref ? declOf(ref) : null;
        var model = { id: String(entry.id == null ? '' : entry.id), kind: kind, res: rid, zone: zone, buffRef: ref,
          scope: String(entry.scope || 'self'), duration: entry.duration == null ? null : _rmNumOf(entry.duration),
          gate: Array.isArray(entry.gate) ? entry.gate.map(String) : [], min: entry.min == null ? null : _rmNumOf(entry.min),
          onlySkills: entry.onlySkills || null, onlyTypes: entry.onlyTypes || null,
          skillType: entry.skillType == null ? null : String(entry.skillType),
          elemType: entry.elemType == null ? null : String(entry.elemType),
          effect: entry.effect == null ? null : String(entry.effect),
          forChr: entry.forChr || null, who: entry.who == null ? null : String(entry.who),
          presence: entry.presence == null ? null : String(entry.presence),
          per: null, value: null, threshold: null, cmp: null, rule: -1 };
        if (kind === 'threshold') {
          var th = entry.threshold;
          if (th == null) { push(tag + ' 缺 threshold'); continue; }
          if (typeof th === 'string') {
            if (!th.trim() || /axisVal\(|approxV?\(/.test(th)) { push(tag + ' threshold 必须是字面数值或可求值表达式（不得读轴级输入/外参）'); continue; }
          } else if (_rmNumOf(th) === null) { push(tag + ' threshold 必须是有限数值或表达式字符串'); continue; }
          var cmp = String(entry.cmp || '>=');
          if (cmp !== '>=' && cmp !== '>') { push(tag + ' cmp 只支持 >= / >（实际 ' + cmp + '）'); continue; }
          // 锚定生产门：必须有一条真实规则 'if res.<key> <cmp> <th>'（否则就是凭空造阈值）
          //   比较前先抹掉空白：'res.x  >=  6' 与 'res.x >= 6' 是同一道门（只影响写法，不影响语义）。
          var want = 'res.' + key + (cmp === '>' ? ' > ' : ' >= ') + String(th);
          var wantKey = want.replace(/\s+/g, '');
          var anchor = -1;
          for (var r = 0; r < rules.length; r++) {
            if (!rules[r] || rules[r].if == null) continue;
            if (String(rules[r].if).replace(/\s+/g, '') !== wantKey) continue;
            if (!_rmWritesKey(rules[r], key)) continue;
            anchor = r;
            break;
          }
          if (anchor < 0) { push(tag + ' 的达阈门「' + want + '」在生产规则里找不到（阈值读者必须锚定已有 if 门）'); continue; }
          model.threshold = th;
          model.cmp = cmp;
          model.rule = anchor;
          if (ref) {
            var dTh = declOf(ref);
            if (!dTh && !_rmBuffRefExists(ref)) push(tag + ' 的 buffRef「' + ref + '」在生产 stack.buff / DATA_BUFFS 里都找不到');
            if (dTh && String(dTh.zone || '') !== zone) push(tag + ' zone 与生产 stack.buff 不一致（模型 ' + zone + ' ≠ 数据 ' + String(dTh.zone) + '）');
          }
          out.push(model);
          continue;
        }
        // 窗口规则读者：宿主是 WindowDef + rules[].buff，不是 stack.buff。
        //   仍只读：逐字段锚定真实规则/窗口门，applied:false；引擎规则是唯一生效入口。
        if (String(entry.rule || '') === 'windowBuff') {
          if (ctx.kind !== 'window') push(tag + ' 的 windowBuff 宿主不是 window 资源');
          var wa = Number(entry.legacyRule), wr = rules[wa];
          var wd = null;
          if (wr && Array.isArray(wr.buff)) {
            for (var wb = 0; wb < wr.buff.length; wb++) if (wr.buff[wb] && String(wr.buff[wb].id || '') === ref) wd = wr.buff[wb];
          }
          if (!wr || !wd) { push(tag + ' 的 windowBuff 锚点/ buffRef 在生产 rules[] 里找不到'); continue; }
          var wgate = 't <= res.' + key;
          if (String(wr.if || '').trim() !== wgate) push(tag + ' 的窗口门与生产 rules[].if 不一致');
          var wg = [wgate];
          if (wr.chainMin != null) wg.push('chain >= ' + wr.chainMin);
          if (!sameArray(model.gate, wg)) push(tag + ' 的 gate 与窗口规则/chainMin 不一致');
          if (String(wd.zone || '') !== zone) push(tag + ' 的 zone 与窗口规则 buff 不一致');
          if (!sameNumOrExpr(entry.value, wd.value)) push(tag + ' 的 value 与窗口规则 buff 不一致');
          if (!sameArray(model.elemType, wd.elemType == null ? null : String(wd.elemType))) push(tag + ' 的 elemType 与窗口规则 buff 不一致');
          if (!sameArray(model.forChr, wd.forChr || null)) push(tag + ' 的 forChr 与窗口规则 buff 不一致');
          if (String(wd.start || '') !== 't' || String(wd.end || '') !== 'res.' + key) push(tag + ' 的窗口起止与生产 buff 不一致');
          var wteam = String(wd.scope || '') === 'team';
          if ((model.scope === 'team') !== wteam) push(tag + ' 的 scope 与窗口规则 buff 不一致');
          model.value = entry.value;
          model.rule = wa;
          model.windowReader = true;
          out.push(model);
          continue;
        }
        // linear / conditional：必须点名一条生产 stack.buff（宿主必须是 stack，B2c 同口径）
        if (!stack) { push(tag + ' 的宿主不是 stack.buff（linear/conditional 只接 stack.buff 读者）'); continue; }
        if (!ref || !decl) { push(tag + ' 的 buffRef「' + (ref || '(空)') + '」在生产 stack.buff 里找不到'); continue; }
        if (String(decl.zone || '') !== zone) push(tag + ' zone 与生产 stack.buff 不一致（模型 ' + zone + ' ≠ 数据 ' + String(decl.zone) + '）');
        if (kind === 'linear') {
          var per = entry.per;
          if (per == null) { push(tag + ' 缺 per（每层系数）'); continue; }
          if (typeof per === 'string' && /axisVal\(|approxV?\(/.test(per)) { push(tag + ' per 读了轴级输入/外参（不许）'); continue; }
          if (typeof per !== 'string' && _rmNumOf(per) === null) { push(tag + ' per 必须是有限数值或表达式'); continue; }
          if (decl.per == null) push(tag + ' 声明了 per，但生产 stack.buff 没有 per（固定增益请用 conditional）');
          else if (!sameNumOrExpr(per, decl.per)) push(tag + ' per 与生产 stack.buff 不一致（模型 ' + String(per) + ' ≠ 数据 ' + String(decl.per) + '）');
          model.per = per;
        } else {
          var val = entry.value;
          if (val == null) { push(tag + ' 缺 value（条件成立时叠加的固定值）'); continue; }
          if (typeof val === 'string' && /axisVal\(|approxV?\(/.test(val)) { push(tag + ' value 读了轴级输入/外参（不许）'); continue; }
          if (typeof val !== 'string' && _rmNumOf(val) === null) { push(tag + ' value 必须是有限数值或表达式'); continue; }
          if (decl.value == null) push(tag + ' 声明了 value，但生产 stack.buff 没有 value（每层系数请用 linear）');
          else if (!sameNumOrExpr(val, decl.value)) push(tag + ' value 与生产 stack.buff 不一致（模型 ' + String(val) + ' ≠ 数据 ' + String(decl.value) + '）');
          model.value = val;
        }
        if (!sameArray(model.gate, gatesOfDecl(decl))) push(tag + ' gate 与生产 stack.buff 的 if 不一致');
        if (!sameArray(model.min, decl.min == null ? null : decl.min)) push(tag + ' min 与生产 stack.buff 不一致（模型 ' + String(model.min) + ' ≠ 数据 ' + String(decl.min) + '）');
        if (!sameArray(model.onlySkills, decl.onlySkills || null)) push(tag + ' onlySkills 与生产 stack.buff 不一致');
        if (!sameArray(model.onlyTypes, decl.onlyTypes || null)) push(tag + ' onlyTypes 与生产 stack.buff 不一致');
        if (!sameArray(model.skillType, decl.type == null ? null : String(decl.type))) push(tag + ' skillType 与生产 stack.buff 的 type 不一致');
        if (!sameArray(model.elemType, decl.elemType == null ? null : String(decl.elemType))) push(tag + ' elemType 与生产 stack.buff 不一致');
        if (!sameArray(model.effect, decl.effect == null ? null : String(decl.effect))) push(tag + ' effect 与生产 stack.buff 不一致');
        if (!sameArray(model.forChr, decl.forChr || null)) push(tag + ' forChr 与生产 stack.buff 不一致');
        if (!sameArray(model.who, decl.who == null ? null : String(decl.who))) push(tag + ' who 与生产 stack.buff 不一致');
        var wantPresence = (decl.scope === 'onfield' || decl.scope === 'backstage') ? decl.scope : null;
        if (String(model.presence || '') !== String(wantPresence || '')) push(tag + ' presence 与生产 stack.buff 的 scope 不一致（模型 ' + String(model.presence) + ' ≠ 数据 ' + String(wantPresence) + '）');
        var team = !!decl.team || String(decl.scope || '') === 'team';
        if ((model.scope === 'team') !== team) push(tag + ' scope（self/team）与生产 stack.buff 的 team 标记不一致');
        if (entry.duration != null && typeof stack.dur === 'number') {
          if (_rmNumOf(entry.duration) !== stack.dur) push(tag + ' duration 与生产 stack.dur 不一致（模型 ' + String(entry.duration) + ' ≠ 数据 ' + stack.dur + '）');
        }
        out.push(model);
      }
      // 资源声明的 readers 必须逐条都有 PassiveDef（不许留哑引用）
      var readers = Array.isArray(res.readers) ? res.readers : [];
      for (var rd = 0; rd < readers.length; rd++) {
        var wid = String(readers[rd] == null ? '' : readers[rd]);
        var found = false;
        for (var o = 0; o < out.length; o++) if (out[o].id === wid) found = true;
        if (!found) push('资源声明了 reader「' + wid + '」但包里没有对应 PassiveDef');
      }
      ctx.setDim('write');
      return out;
    }
    // DATA_BUFFS 里是否有这个 id（threshold 的 buffRef 可指向静态条目）
    function _rmBuffRefExists(ref) {
      var list = (typeof window !== 'undefined' && window && Array.isArray(window.DATA_BUFFS)) ? window.DATA_BUFFS : [];
      for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id == null ? '' : list[i].id) === String(ref)) return true;
      return false;
    }
    // 异常（AnomalyDef）：B2c 只做「声明 + 事件」派生视图，不产伤害；source 必须是本资源的未知来源。
    function _rmAnomaliesOf(pkg, res, ctx, srcById) {
      var out = [];
      var list = Array.isArray(pkg.bundle.anomalies) ? pkg.bundle.anomalies : [];
      var push = ctx.push, rid = ctx.rid, scope = ctx.scope;
      ctx.setDim('unknown');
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
      var push = ctx.push, key = ctx.key, rid = ctx.rid, kind = ctx.kind, chr = ctx.chr;
      var setDim = ctx.setDim;
      var rules = Array.isArray(ctx.own.rules) ? ctx.own.rules : [];
      setDim('write');
      var bundle = pkg.bundle;
      var pick = function (list) {
        var out = [];
        if (!Array.isArray(list)) return out;
        for (var i = 0; i < list.length; i++) if (list[i] && list[i].res === rid) out.push(list[i]);
        return out;
      };
      var srcs = pick(bundle.sources), uses = pick(bundle.consumers), sets = pick(bundle.stateWrites);
      // ★ B3：读者容器（如 弗洛洛.cmdEff：层数恒 1、没有资源写条目，buff 由引擎 stackStep 每事件重写）
      //   允许「零写条目 + 至少一条本资源读者」；否则仍按「死资源」拒绝。
      var hasReader = Array.isArray(bundle.passives) && bundle.passives.some(function (p) { return p && String(p.res) === rid; });
      // ★ B5a：零写条目资源的三种「模型不接管写入」形态（每条都当场校验证据，不是白名单）：
      //   engineGain（引擎内联 DATA_RES_GAIN）/ inputOnly（纯轴级输入）/ param（声明级参数，被其它写表达式读）。
      if (!srcs.length && !uses.length && !sets.length && !hasReader) {
        var externalOk = false;
        if (String(res.engineGain || '') === 'DATA_RES_GAIN') {
          var gainTbl = (typeof window !== 'undefined' && window) ? window.DATA_RES_GAIN : null;
          var gainCfg = gainTbl ? gainTbl[chr] : null;
          externalOk = !!(gainCfg && String(gainCfg.resKey || '') === key);
          if (!externalOk) push('engineGain=DATA_RES_GAIN，但生产 DATA_RES_GAIN[' + chr + '].resKey 不是 ' + key + '（证据不存在）');
        } else if (res.inputOnly === true) {
          var initSpec = res.init;
          externalOk = !!(initSpec && String(initSpec.mode || '') === 'expr' && /axisVal\s*\(/.test(String(initSpec.value || '')));
          if (!externalOk) push('inputOnly 资源必须带读 axisVal 的 init 表达式（纯轴级输入的原样拷贝）');
        } else if (res.param === true) {
          externalOk = _rmParamReadByWrite(pkg, res, key);
          if (!externalOk) push('param 资源必须被包内其它资源的写表达式以 res.' + key + ' 读取（没有证据）');
        }
        if (!externalOk) push('试点资源没有任何写条目');
      }
      // ★ B5a：flag 的 clear（写 false）不是数值消耗 —— 与 schema C8「flag 只允许 mode=clear 的消耗」同一口径。
      var badFlagUses = 0;
      for (var fu = 0; fu < uses.length; fu++) if (String(uses[fu].mode || '') !== 'clear') badFlagUses++;
      if (kind === 'flag' && (srcs.length || badFlagUses)) push('flag 资源不得有数值生成/消耗条目（C8；消耗只允许 clear）');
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
        // ★ dmg-jingran-yinghuo（2026-12-12）：oncePerAction（按施放去重）也必须逐字一致 ——
        //   引擎在 Mech._afterRules 里按「这一次施放」只放行一次；模型若漏了这个门就是「每击都写」，
        //   数字会放大而不会报错 ⇒ 这里 fail-closed（与 icd/anyChr 同一把尺子）。
        if (!!entry.oncePerAction !== !!rule.oncePerAction) push(tag + ' oncePerAction 与引擎规则不一致');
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
        var srcMode = String((entry.amount && entry.amount.mode) || '');
        setDim(srcMode === 'unknown' || srcMode === 'param' ? 'unknown' : 'write');
        amt = _rmAmountSpec(entry.amount, stag, push, gainOfRule, key);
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
        // ★ B5a：消耗量的四种形态与来源同一口径 —— const/expr/unknown 都接管（unknown 必须落引擎同键 axisVal）；
        //   param 消耗量仍不接管（生产数据没有这种写法，不提前造语义）。
        var useMode = String((entry.amount && entry.amount.mode) || '');
        if (useMode === 'param') {
          setDim('unknown');
          push(utag + ' 的消耗量是 param（消耗量只支持 const/expr/unknown）');
          continue;
        }
        setDim(useMode === 'unknown' ? 'unknown' : 'write');
        amt = (mode === 'clear' || mode === 'all') ? null
          : _rmAmountSpec(entry.amount, utag, push, (_rmIsObj(rules[ri].take) ? rules[ri].take[key] : null), key);
        if ((mode === 'upTo' || mode === 'fixed') && !amt) continue;
        entries.push({ op: 'use', mode: mode, rule: ri, amount: amt, seq: i, id: String(entry.id) });
      }
      for (i = 0; i < sets.length; i++) {
        entry = sets[i];
        wtag = '写点 ' + String(entry.id);
        role = String(entry.role || '');
        setDim(role === 'open' || role === 'refresh' ? 'window' : 'write');
        if (String(entry.op || 'set') !== 'set') { push(wtag + ' op 必须是 set'); continue; }
        ri = trigger(entry, wtag);
        if (ri < 0) continue;
        if (!(_rmIsObj(rules[ri].set) && Object.prototype.hasOwnProperty.call(rules[ri].set, key))) {
          push(wtag + ' 指向的引擎规则没有 set.' + key);
        }
        if (role !== '' && !RESOURCE_MODEL_ROLES[role]) push(wtag + ' role 不支持：' + role);
        if (role === 'open' || role === 'refresh') {
          // ★ B5a：refresh（续期）与 open 同属窗口写点 —— 都按 opens[] 逐条对账。
          //   role="refresh" 的 set 值仍是引擎表达式（max(res.k, t + N)），求值走 _rmAmountValue（与引擎逐字同源）。
          if (kind !== 'window') push(wtag + ' role=' + role + ' 只允许出现在 window 资源');
          spec = _rmOpenSpecOf(entry.value, key);
          if (!spec) { push(wtag + ' 开窗/续期写法不在支持集（只认 t + N、t + (表达式)、keep 三种）'); continue; }
          op = opens[openSeen] || null;
          openSeen++;
          if (!op) { push(wtag + ' 模型 opens[] 缺对应条目'); continue; }
          if (_rmCanon(op.when || null) !== _rmCanon(rules[ri].when || null)) push(wtag + ' opens.when 与引擎规则不一致');
          var opGate = (Array.isArray(op.gate) ? op.gate : []).map(String);
          if (opGate.join('\n') !== _rmRuleGateList(rules[ri]).join('\n')) push(wtag + ' opens.gate 与引擎规则不一致');
          if (spec.dur !== null) {
            if (_rmNumOf(op.dur) === null) { push(wtag + ' opens.dur 必须是数值'); continue; }
            if (Number(op.dur) !== spec.dur) push(wtag + ' opens.dur（' + String(op.dur) + '）与开窗表达式（' + String(spec.dur) + '）不一致');
          } else if (String(op.dur == null ? '' : op.dur) !== String(spec.durExpr)) {
            push(wtag + ' opens.dur 与开窗时长表达式不一致（模型 ' + String(op.dur) + ' ≠ 写法 ' + String(spec.durExpr) + '）');
          }
          var wantRefresh = String(op.refresh || res.refresh || 'reset');
          if (wantRefresh !== spec.refresh) push(wtag + ' refresh 与开窗写法不一致（模型 ' + wantRefresh + ' ≠ 写法 ' + spec.refresh + '）');
          // ★ B5a：refresh（role="refresh"）的 set 值仍要按引擎表达式逐条留下（apply 时求值同一份表达式）；
          //   open 的求值走 t + dur（dur 可能是表达式），value 只作留痕与写法对账。
          var wval = _rmAmountSpec(entry.value, wtag, push, (_rmIsObj(rules[ri].set) ? rules[ri].set[key] : null), key);
          if (!wval) continue;
          entries.push({ op: 'set', rule: ri, set: { role: role, refresh: wantRefresh, dur: op.dur, value: wval }, seq: i, id: String(entry.id) });
        } else {
          val = _rmAmountSpec(entry.value, wtag, push, (_rmIsObj(rules[ri].set) ? rules[ri].set[key] : null), key);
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
      // ★ B3：轴级输入读数（unknown/param 每个输入口一条；来源规则/事件数/实际生成量由 srcStats 汇总）
      var inputs = [];
      for (i = 0; i < entries.length; i++) {
        var ent = entries[i];
        if (ent.op !== 'src' || !ent.amount || (ent.amount.kind !== 'unknown' && ent.amount.kind !== 'param')) continue;
        inputs.push({ key: String(ent.amount.key || ''), mode: String(ent.amount.kind), source: ent.id, rule: ent.rule });
      }
      var knownSources = 0;
      for (i = 0; i < entries.length; i++) {
        if (entries[i].op === 'src' && entries[i].amount && entries[i].amount.kind !== 'unknown' && entries[i].amount.kind !== 'param') knownSources++;
      }
      if (ctx.errors.length) return { ok: false, errors: ctx.errors, blocked: ctx.blocked, model: null };
      // 应用次序 = 引擎 _steps 的固定序：take → gain → set → clear（同序内按规则下标、条目序）。
      // 「take」是 B2c 的分相标记：take 相在引擎 take 块之后落账（模型先扣点、回填 env.removed），其余相在规则尾。
      var rankOf = function (e) { return e.op === 'use' ? (e.mode === 'clear' ? 3 : 0) : (e.op === 'src' ? 1 : 2); };
      entries.sort(function (a, b) { return (rankOf(a) - rankOf(b)) || (a.rule - b.rule) || (a.seq - b.seq); });
      var byRule = {};
      for (i = 0; i < entries.length; i++) {
        (byRule[entries[i].rule] = byRule[entries[i].rule] || []).push(entries[i]);
      }
      return { ok: true, errors: [], blocked: ctx.blocked, model: {
        chr: ctx.chr, key: key, rid: rid, kind: kind, scope: ctx.scope, flag: kind === 'flag',
        max: ctx.modelMax, byRule: byRule, entries: entries.length, passives: passives, anomalies: anomalies,
        inputs: inputs, knownSources: knownSources,
      } };
    }
    // ★ B4：逐资源准入矩阵 —— 六个维度各自 supported / blocked / na。
    //   「适用性」只看声明面（有没有写条目、读者、未知量、目标态、窗），不看运行时值；
    //   被拒的那一维 = blocked（原因见 blocked[]），其余适用维 = supported（该维全部校验通过）。
    function _rmAdmissionOf(pkg, res, pilot, errors, blocked) {
      var rid = String((res && res.id) || (pilot && pilot.rid) || '');
      var key = String((res && res.key) || (pilot && pilot.key) || '');
      var bundle = (pkg && _rmIsObj(pkg.bundle)) ? pkg.bundle : {};
      var ofRes = function (list) {
        var out = [];
        if (!Array.isArray(list)) return out;
        for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].res) === rid) out.push(list[i]);
        return out;
      };
      var srcs = ofRes(bundle.sources), uses = ofRes(bundle.consumers), sets = ofRes(bundle.stateWrites);
      var pas = ofRes(bundle.passives), anm = ofRes(bundle.anomalies);
      var unknownSrc = false;
      for (var i = 0; i < srcs.length; i++) {
        var mode = String((srcs[i].amount && srcs[i].amount.mode) || '');
        if (mode === 'unknown' || mode === 'param') unknownSrc = true;
      }
      var targetWrite = false;
      var all = srcs.concat(uses, sets);
      for (var j = 0; j < all.length; j++) if (all[j] && (all[j].target || all[j].targets || all[j].targetScoped)) targetWrite = true;
      var applies = {
        kind: true,
        write: (srcs.length + uses.length + sets.length) > 0,
        reader: pas.length > 0,
        unknown: unknownSrc || anm.length > 0,
        target: String((res && res.scope) || '') === 'target' || targetWrite,
        window: String((res && res.kind) || '') === 'window' || !!(res && (res.open || res.opens)),
      };
      var bad = {};
      for (var k = 0; k < blocked.length; k++) bad[String(blocked[k].dim)] = true;
      var dims = {};
      for (var d = 0; d < RESOURCE_MODEL_DIMS.length; d++) {
        var name = RESOURCE_MODEL_DIMS[d];
        dims[name] = bad[name] ? 'blocked' : (applies[name] ? 'supported' : 'na');
      }
      // 构建期准入（deny 名单）：不算六维里的任何一维，单列 admission —— 它拒的是「整条资源」。
      dims.admission = bad.admission ? 'blocked' : 'na';
      var reasons = [];
      for (var r = 0; r < blocked.length; r++) reasons.push({ dim: String(blocked[r].dim), msg: String(blocked[r].msg) });
      return { rid: rid, key: key, kind: String((res && res.kind) || (pilot && pilot.kind) || ''),
        status: (errors && errors.length) ? 'blocked' : 'supported', dimensions: dims, reasons: reasons };
    }
    // 每场 calculate 创建一次（输入换包 = 换运行时）；flag 关闭 / 无包时也留一份可读的诊断。
    function _rmOpen(input) {
      _rmEnsureAxisProvided();
      var base = { enabled: false, ok: false, errors: [], steps: 0, writes: 0, ledger: [], packages: [],
        byChr: {}, chr: null, key: null, max: null, digest: null,
        admission: _rmAdmissionSummary([]),
        // ★ B5c：flag 三态改用 0/1 明确读数（compiled = 构建期常量，runtime = 输入里的显式值，effective = 本场是否接管），
        //   审计直接读 effective=1/compiled=1 即可，不必再猜布尔。
        flag: { compiled: RESOURCE_MODEL_RUNTIME_DEFAULT, runtime: null, effective: 0 } };
      var explicit = input ? input.resourceModel : null;
      var list = explicit ? (Array.isArray(explicit) ? explicit.slice() : [explicit]) : (RESOURCE_MODEL_PACKAGES || []);
      if (!list.length) { base.errors.push('没有可用的模型包（构建期未内联 pilot）'); _rm = base; return; }
      var flagValue = _rmFlagValue(input);
      base.flag.runtime = input && input.resourceModelRuntime !== undefined ? input.resourceModelRuntime : null;
      if (!flagValue) {
        base.errors.push('RESOURCE_MODEL_RUNTIME=0（显式关闭 ⇒ 走 legacy）' + (explicit ? '' : '；构建期内联包 ' + list.length + ' 个未启用'));
        _rm = base;
        return;
      }
      base.enabled = true;
      base.flag.effective = 1;
      var dataStates = window.DATA_STATES || {};
      var resOf = function (p, pilot) {
        var b = (p && _rmIsObj(p.bundle)) ? p.bundle : null;
        if (!b || !Array.isArray(b.resources)) return null;
        for (var q = 0; q < b.resources.length; q++) {
          if (b.resources[q] && String(b.resources[q].key) === String(pilot && pilot.key)) return b.resources[q];
        }
        return null;
      };
      for (var i = 0; i < list.length; i++) {
        var pkg = list[i];
        var shapeErrors = _rmPackageShapeErrors(pkg);
        var pilots = _rmPilotsOf(pkg);
        if (!pilots.length) {
          base.packages.push(_rmNewPack(pkg, null, ['定位不到 pilot（缺 migration.pilot(s)，且内联名单里没有该角色）'],
            [{ dim: 'kind', msg: '定位不到 pilot' }]));
          base.errors.push(String((pkg && pkg.chr) || '(无角色)') + '：定位不到 pilot');
          continue;
        }
        for (var p = 0; p < pilots.length; p++) {
          var checked = shapeErrors.length
            ? { ok: false, errors: shapeErrors.slice(), blocked: [{ dim: 'kind', msg: shapeErrors[0] }], model: null }
            : _rmCheckPackage(pkg, pilots[p], dataStates);
          var pack = _rmNewPack(pkg, pilots[p], checked.errors, checked.blocked);
          pack.admission = _rmAdmissionOf(pkg, resOf(pkg, pilots[p]), pilots[p], checked.errors, checked.blocked || []);
          if (checked.ok) {
            var model = checked.model;
            pack.key = model.key; pack.rid = model.rid; pack.kind = model.kind; pack.scope = model.scope;
            pack.byRule = model.byRule; pack.flag = model.flag; pack.max = model.max;
            pack.passives = model.passives; pack.anomalies = model.anomalies;
            pack.inputs = model.inputs; pack.knownSources = model.knownSources;
            pack.ok = true;
            var same = base.byChr[model.chr] || (base.byChr[model.chr] = []);
            for (var s = 0; s < same.length; s++) {
              if (same[s] && same[s].key === model.key) {
                pack.ok = false;
                pack.errors.push('同一角色出现两条同键 pilot 包：' + model.chr + '.' + model.key);
                pack.admission.status = 'blocked';
                pack.admission.reasons.push({ dim: 'admission', msg: '同键双包' });
              }
            }
            if (pack.ok) { same.push(pack); }
          } else {
            pack.ok = false;
          }
          base.packages.push(pack);
          // ★ B4：blocked 明细不再全量塞进 errors（55 包 × 逐资源会淹没诊断）；只留**未准入**资源的点名。
          if (!pack.ok) base.errors.push(pack.chr + '.' + pack.key + '：未准入（' + pack.errors.slice(0, 3).join('；') + '）');
        }
      }
      var okCount = 0, blockedCount = 0;
      for (i = 0; i < base.packages.length; i++) { if (base.packages[i].ok) okCount++; else blockedCount++; }
      // ★ B4：ok = 「至少有一个资源被准入」（不是「全部合规」）—— 未准入资源逐个 fail-closed，
      //   同批其他资源照常接管；全库 blocked 数在 admission 里点名，不把整场计算判死。
      base.ok = okCount > 0;
      base.admission = _rmAdmissionSummary(base.packages);
      if (base.packages.length) { base.chr = base.packages[0].chr; base.key = base.packages[0].key; base.max = base.packages[0].max; }
      _rm = base;
    }
    function _rmAdmissionSummary(packages) {
      var out = { supported: 0, blocked: 0, total: packages.length, dimensions: {}, blockedReasons: {} };
      for (var d = 0; d < RESOURCE_MODEL_DIMS.length; d++) out.dimensions[RESOURCE_MODEL_DIMS[d]] = { supported: 0, blocked: 0, na: 0 };
      out.dimensions.admission = { supported: 0, blocked: 0, na: 0 };
      for (var i = 0; i < packages.length; i++) {
        var a = packages[i].admission;
        if (!a) continue;
        if (a.status === 'supported') out.supported++; else out.blocked++;
        for (var name in a.dimensions) {
          if (!Object.prototype.hasOwnProperty.call(a.dimensions, name)) continue;
          var bucket = out.dimensions[name] || (out.dimensions[name] = { supported: 0, blocked: 0, na: 0 });
          bucket[a.dimensions[name]]++;
        }
        for (var r = 0; r < a.reasons.length; r++) {
          var dim = String(a.reasons[r].dim || 'other');
          out.blockedReasons[dim] = (out.blockedReasons[dim] || 0) + 1;
        }
      }
      return out;
    }
    function _rmNewPack(pkg, pilot, errors, blocked) {
      return { chr: String((pkg && pkg.chr) || ''), key: pilot ? String(pilot.key) : null,
        rid: pilot ? String(pilot.rid) : null, kind: pilot ? String(pilot.kind || '') : null,
        sha: pilot ? String(pilot.sha || '') : '', scope: null, ok: false, errors: errors.slice(),
        admission: null, blocked: (blocked || []).slice(),
        steps: 0, writes: 0, writtenRules: [], value: null, last: null, byRule: null, flag: false, max: null,
        passives: [], anomalies: [], inputs: [], knownSources: 0, st: null, lastT: 0, srcStats: {},
        passiveSnap: null, triggers: { gain: [], spend: [], gainEvents: 0, spendEvents: 0, gainedTotal: 0, spentTotal: 0 } };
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
        pack.writtenRules.length = 0;
        pack.st = null;
        pack.lastT = 0;
        pack.srcStats = {};
        pack.passiveSnap = null;
        pack.triggers = { gain: [], spend: [], gainEvents: 0, spendEvents: 0, gainedTotal: 0, spentTotal: 0 };
      }
    }
    // 当前值：**不读 env.res** —— buff-token 档的 env 带着命中前快照（token.snap），读它会拿到旧值；
    // 唯一真值 = 状态侧（与 _set 的写点同源）：非 targetScoped = st.res，targetScoped = 本次事件目标的桶。
    // ★ B5a：param 资源 → 被包内其它资源的写表达式以 res.<键> 读取（声明级参数，如莫宁.jingGain）。
    //   不用正则拼键（loader 是 String.raw 源码模板，字符类里的美元花括号会被当插值）—— 按字面量找 res.<键> 并判前后边界。
    function _rmParamReadByWrite(pkg, res, key) {
      var needle = 'res.' + String(key);
      var lists = [pkg.bundle.sources, pkg.bundle.consumers, pkg.bundle.stateWrites];
      var word = /[A-Za-z0-9_$]/;
      for (var a = 0; a < lists.length; a++) {
        var list = Array.isArray(lists[a]) ? lists[a] : [];
        for (var i = 0; i < list.length; i++) {
          var e = list[i];
          if (!e || String(e.res) === String(res.id)) continue;
          var amt = e.amount || e.value || null;
          if (!amt || String(amt.mode || '') !== 'expr') continue;
          var text = String(amt.value == null ? '' : amt.value);
          var at = text.indexOf(needle);
          while (at >= 0) {
            var before = at === 0 ? '' : text.charAt(at - 1);
            var after = text.charAt(at + needle.length);
            if (!word.test(before) && !word.test(after)) return true;
            at = text.indexOf(needle, at + 1);
          }
        }
      }
      return false;
    }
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
      var t = Number((env && env.t) || 0);
      for (i = 0; i < packs.length; i++) if (packs[i].ok) { packs[i].st = st; packs[i].lastT = t; }
      // ★ B3：读者快照 = **本事件第一次 '_steps' 开工那一刻**（与引擎 stackStep/nowActive 同一拍）。
      //   同一事件多条规则共用第一拍（本击叠的层不算本击）；不同事件各自重取。存到 env 上，事件结束即丢。
      if (env && !env.__rmPassiveSnap) {
        var snaps = {};
        for (i = 0; i < packs.length; i++) {
          if (!packs[i].ok) continue;
          snaps[packs[i].key] = _rmPassiveSnapshot(packs[i], st, env, t);
        }
        env.__rmPassiveSnap = { t: t, values: snaps,
          real: !!(env.hasBuff && typeof env.hasBuff.on === 'function') };
      }
      if (env && env.__rmPassiveSnap) {
        // 只在「带真 buffMap 的档位」覆盖旧快照：缺 buffMap 的档位（如某些 triggerBuffs 调用）
        // 算出来的 engineActive=null 不应把上一拍可对拍的读数冲掉。
        for (i = 0; i < packs.length; i++) {
          if (!packs[i].ok) continue;
          var nextSnap = env.__rmPassiveSnap.values[packs[i].key] || null;
          if (!packs[i].passiveSnap || env.__rmPassiveSnap.real) packs[i].passiveSnap = nextSnap;
        }
      }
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
    function _rmStat(pack, id, gained, mode) {
      if (!pack.srcStats[id]) pack.srcStats[id] = { events: 0, gained: 0, mode: String(mode || 'const') };
      pack.srcStats[id].events++;
      pack.srcStats[id].gained += Number(gained) || 0;
    }
    // ★ B3：获得/消耗动作触发（Wu 第 ⑥ 类）—— 只从模型自己的落账派生**事件元数据**；引擎仍是唯一触发方
    //   （'applied:false'，不重放效果、不写 buffMap）。数组封顶 200 条，计数与合计不封顶（可审计）。
    function _rmTrigger(pack, on, rule, t, amount) {
      var tr = pack.triggers;
      var n = Number(amount) || 0;
      if (!(n > 0)) return;
      if (on === 'resourceGain') {
        tr.gainEvents++; tr.gainedTotal += n;
        if (tr.gain.length < 200) tr.gain.push({ on: on, rule: rule, t: t, amount: n, applied: false, owner: 'engine' });
      } else {
        tr.spendEvents++; tr.spentTotal += n;
        if (tr.spend.length < 200) tr.spend.push({ on: on, rule: rule, t: t, amount: n, applied: false, owner: 'engine' });
      }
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
        // ★ B5a：窗长可以是表达式（t + (chain >= 4 ? 17 : 10)）—— 与引擎 set 表达式同一份求值器。
        var dur = entry.set.dur;
        if (typeof dur === 'string') dur = Number(_num(dur, env));
        return t + (Number.isFinite(Number(dur)) ? Number(dur) : 0);
      }
      return _rmAmountValue(entry.set.value, env);
    }
    // ★ B4：同一条规则里多个资源（模型包）的**处理次序**必须与引擎一致 —— 否则「同规则 take→gain / 派生」
    //   会互相污染：引擎按 take → gain → set → clear 的对象键声明序处理；loader 若按包序处理，
    //   'set 决意层 = floor(res.决意/30)' 可能读到同规则里另一个包刚写进去的 0（卡提希娅规则 0 的实测差异）。
    //   排序键 = 该资源在这条规则里的 op 段位 × 1000 + 该段内的键下标；不在本规则里写的资源排最后。
    function _rmRuleKeyOrder(rule, key) {
      if (!rule) return 9000;
      var specs = [rule.take, rule.gain, rule.set];
      for (var i = 0; i < specs.length; i++) {
        var spec = specs[i];
        if (!spec) continue;
        if (Array.isArray(spec)) {
          var at = spec.indexOf(key);
          if (at >= 0) return i * 1000 + at;
        } else if (Object.prototype.hasOwnProperty.call(spec, key)) {
          return i * 1000 + Object.keys(spec).indexOf(key);
        }
      }
      if (Array.isArray(rule.clear)) {
        var ci = rule.clear.indexOf(key);
        if (ci >= 0) return 3000 + ci;
      }
      return 9000;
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
      // 处理次序 = 引擎次序（见 _rmRuleKeyOrder）：同规则里「先写谁」决定派生读到的值。
      var ordered = packs.slice().sort(function (a, b) {
        return (_rmRuleKeyOrder(rule, a.key) - _rmRuleKeyOrder(rule, b.key))
          || (String(a.key) < String(b.key) ? -1 : (String(a.key) > String(b.key) ? 1 : 0));
      });
      for (var oi = 0; oi < ordered.length; oi++) {
        pack = ordered[oi];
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
              if (before - prev > 0) _rmTrigger(pack, 'resourceSpend', idx, t, before - prev);
            }
            if (entry.op === 'src') {
              stt.hadGain[pack.key] = true;
              stt.gained[pack.key] = (stt.gained[pack.key] || 0) + (prev - before);
              hadGain = true;
              gained += prev - before;
              _rmStat(pack, entry.id, prev - before, entry.amount && entry.amount.kind);
              if (prev - before > 0) _rmTrigger(pack, 'resourceGain', idx, t, prev - before);
            } else if (entry.op === 'use' && !isTake && prev < before) {
              // clear / all（rest 相）：消耗事件只记派生元数据（引擎持有触发权）
              _rmTrigger(pack, 'resourceSpend', idx, t, before - prev);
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
          if (got !== engine) {
            pack.writes++;
            if (pack.writtenRules.indexOf(idx) < 0 && pack.writtenRules.length < 200) pack.writtenRules.push(idx);
          }
          if (hadGain && env && env.gained) env.gained[pack.key] = gained;
          if (_rm.ledger.length < RESOURCE_MODEL_LEDGER_MAX) {
            _rm.ledger.push({ chr: pack.chr, key: pack.key, rid: pack.rid, rule: idx, t: t,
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
    // ★ B3：读者读数（linear / conditional / threshold）—— 全部只读，'applied:false'，引擎仍是唯一生效方。
    //   时序：在**本事件第一次 '_steps' 开工那一刻**取（'stackStep'/'nowActive' 之后、本事件规则写入之前）；
    //   持续：读 'stk' 的 'start/until' 与 'env.hasBuff.on(buffRef, t)'；
    //   不双算：只报 'value/active'，不写 buffMap、不改伤害；'engineActive' 是引擎 buffMap 的同拍存在性对拍。
    function _rmPassiveSnapshot(pack, st, env, t) {
      var list = pack.passives || [];
      var out = [];
      var same = (typeof chrSame === 'function') ? chrSame : function (a, b) { return String(a) === String(b); };
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        var rid = String(p.res), key = rid.slice(rid.indexOf('.') + 1);
        var layers = null;
        if (st && st.stk && Object.prototype.hasOwnProperty.call(st.stk, key) && typeof _liveN === 'function') {
          layers = _rmNumOf(_liveN(st, key, t));
        } else {
          layers = _rmNumOf(_rmRead(st, env, key));
        }
        // gate：与生产 stack.buff 的 if 逐字相同（校验已对拍过），这里只求值
        var gateOk = true, gateWhy = '';
        if (p.gate && p.gate.length) {
          for (var g = 0; g < p.gate.length; g++) {
            try { if (!_num(p.gate[g], env)) { gateOk = false; gateWhy = 'gate 未成立：' + p.gate[g]; break; } }
            catch (e) { gateOk = null; gateWhy = 'gate 求值失败：' + String(e && e.message); break; }
          }
        }
        var minOk = (p.kind !== 'threshold' && p.min != null && layers !== null) ? (layers >= p.min) : null;
        var reached = null, thVal = null;
        if (p.kind === 'threshold') {
          try {
            thVal = (typeof p.threshold === 'string') ? Number(_num(p.threshold, env)) : Number(p.threshold);
            if (Number.isFinite(thVal) && layers !== null) reached = (p.cmp === '>') ? (layers > thVal) : (layers >= thVal);
          } catch (e) { reached = null; }
        }
        var amount = null;
        if (p.kind === 'linear' && p.per != null) {
          try { amount = (typeof p.per === 'string') ? Number(_num(p.per, env)) : Number(p.per); } catch (e) { amount = null; }
          if (!Number.isFinite(amount)) amount = null;
        } else if (p.kind === 'conditional' && p.value != null) {
          try { amount = (typeof p.value === 'string') ? Number(_num(p.value, env)) : Number(p.value); } catch (e) { amount = null; }
          if (!Number.isFinite(amount)) amount = null;
        }
        var value = p.windowReader ? amount : ((amount === null || layers === null) ? null : amount * layers);
        var active;
        if (p.windowReader) active = gateOk === null ? null : gateOk === true;
        else if (p.kind === 'threshold') active = (reached === null) ? null : (!!reached && gateOk !== false);
        else active = (layers === null) ? null : (layers > 0 && gateOk === true && minOk !== false);
        // 引擎镜像：buffMap 里同拍是否存在 / 窗口是否覆盖（只认带 .on 的真实现；缺 buffMap 的档位报 null 不猜）
        var engineActive = null, engineWindow = null;
        var realBuff = !!(env && typeof env.hasBuff === 'function' && typeof env.hasBuff.on === 'function');
        if (p.buffRef && realBuff) {
          try {
            engineActive = !!env.hasBuff(p.buffRef);
            engineWindow = !!env.hasBuff.on(p.buffRef, t);
          } catch (e) { engineActive = null; engineWindow = null; }
        }
        var mirror = (engineActive === null || active === null) ? null : (engineActive === active);
        // 修饰：只报「本层可判」的那几个，其余报声明值、判据留给引擎（不在这里造第二套乘区过滤）
        var filter = { onlySkills: null, skillType: null, presence: null, forChr: null };
        if (p.onlySkills) filter.onlySkills = (env && env.code) ? p.onlySkills.indexOf(String(env.code)) >= 0 : null;
        if (p.skillType) filter.skillType = (env && env.stype) ? String(p.skillType) === String(env.stype) : null;
        if (p.presence) {
          var who = p.who || pack.chr, of = env ? env.onfield : '';
          if (!of) filter.presence = null;
          else filter.presence = (p.presence === 'onfield') ? same(of, who) : !same(of, who);
        }
        if (p.forChr) {
          var ben = env ? (env.evChr || env.selfCN || '') : '';
          filter.forChr = ben ? p.forChr.indexOf(String(ben)) >= 0 : null;
        }
        var until = null, windowOk = null, remaining = null;
        if (p.windowReader) {
          until = layers; // 窗口资源的实时值就是截止时刻，不是层数
          if (until !== null) { windowOk = t <= until; remaining = until - t; }
        } else if (st && st.stk && st.stk[key] && Object.prototype.hasOwnProperty.call(st.stk, key)) {
          until = _rmNumOf(st.stk[key].until);
          if (until !== null) { windowOk = t <= until; remaining = until - t; }
        }
        var known = (layers !== null) && (gateOk !== null) && (p.kind !== 'threshold' || reached !== null);
        out.push({
          id: p.id, kind: p.kind, res: rid, zone: p.zone, buffRef: p.buffRef || null,
          scope: p.scope, per: p.per == null ? null : p.per, fixed: p.value == null ? null : p.value,
          threshold: p.threshold == null ? null : p.threshold, cmp: p.cmp || null, rule: p.rule,
          windowReader: !!p.windowReader,
          layers: layers, amount: amount, value: value, active: active, known: known,
          gateOk: gateOk, gateWhy: gateWhy, minOk: minOk, reached: reached, thresholdValue: thVal,
          duration: p.duration, until: until, windowOk: windowOk, remaining: remaining,
          engineActive: engineActive, engineWindow: engineWindow, mirrorOk: mirror,
          filter: filter, thisHit: p.thisHit == null ? null : !!p.thisHit,
          timing: 'event', atT: t, applied: false, owner: 'engine',
          why: known ? '' : (gateWhy || (layers === null ? '读不到实时层数' : '')),
        });
      }
      return out;
    }
    function _rmPassiveReadout(pack) {
      if (pack.passiveSnap) return pack.passiveSnap;
      // 本场没有任何事件走到该角色：保留声明面，数值一律 null/known=false（不猜）
      var out = [];
      var list = pack.passives || [];
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        out.push({ id: p.id, kind: p.kind, res: p.res, zone: p.zone, buffRef: p.buffRef || null,
          scope: p.scope, per: p.per == null ? null : p.per, fixed: p.value == null ? null : p.value,
          threshold: p.threshold == null ? null : p.threshold, cmp: p.cmp || null, rule: p.rule,
          windowReader: !!p.windowReader,
          layers: null, amount: null, value: null, active: null, known: false,
          gateOk: null, gateWhy: '', minOk: null, reached: null, thresholdValue: null,
          duration: p.duration, until: null, windowOk: null, remaining: null,
          engineActive: null, engineWindow: null, mirrorOk: null,
          filter: { onlySkills: null, skillType: null, presence: null, forChr: null },
          thisHit: p.thisHit == null ? null : !!p.thisHit,
          timing: 'none', atT: null, applied: false, owner: 'engine', why: '本场没有落账（该角色的规则一条都没走到）' });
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
          // ★ B3：provided 走 AxisIn.provided（显式 0 也算「已提供」），不再用「值 ≠ 默认值」猜
          var provided = _rmAxisProvided(a.inputKey);
          input = { key: a.inputKey, value: val, def: def, provided: provided };
          known = provided && stat.events > 0;
        }
        out.push({ id: a.id, kind: a.kind, res: a.res, source: a.source, resolveBy: a.resolveBy,
          pinAllowed: a.pinAllowed, targetScoped: a.targetScoped, mode: a.inputMode,
          events: stat.events, gained: stat.gained, known: known, input: input, ui: a.ui,
          applied: false, owner: 'engine' });
      }
      return out;
    }
    // ★ B3：一包的 unknown/param 读数（输入口 × 来源规则 × 实际生成量）—— 已知部分与未知部分分开记账。
    function _rmInputReadout(pack) {
      var list = pack.inputs || [];
      var out = [];
      var allProvided = true;
      for (var i = 0; i < list.length; i++) {
        var one = list[i];
        var stat = (pack.srcStats && pack.srcStats[one.source]) ? pack.srcStats[one.source] : { events: 0, gained: 0 };
        var provided = _rmAxisProvided(one.key);
        if (!provided) allProvided = false;
        out.push({ key: one.key, mode: one.mode, source: one.source, rule: one.rule,
          value: _rmAxisVal(one.key), def: _rmAxisDefault(one.key), provided: provided,
          events: stat.events, gained: stat.gained, known: provided });
      }
      var knownGained = 0, unknownGained = 0, unknownEvents = 0;
      var stats = pack.srcStats || {};
      for (var id in stats) {
        if (!Object.prototype.hasOwnProperty.call(stats, id)) continue;
        var mode = String(stats[id].mode || 'const');
        if (mode === 'unknown' || mode === 'param') { unknownGained += stats[id].gained; unknownEvents += stats[id].events; }
        else knownGained += stats[id].gained;
      }
      var hasUnknown = list.length > 0;
      return {
        inputs: out,
        known: hasUnknown ? allProvided : true,
        partial: hasUnknown && !allProvided && pack.knownSources > 0,
        provided: hasUnknown ? allProvided : null,
        unknownEvents: unknownEvents,
        unknownGained: unknownGained,
        knownGained: knownGained,
        unknownInputs: list.length,
      };
    }
    // ★ B3：可审计摘要（同一份状态派生，不建第二本账）—— 供 result/fingerprint 留痕。
    function _rmPackAudit(pack) {
      var u = _rmInputReadout(pack);
      var an = _rmAnomalyReadout(pack);
      var ps = _rmPassiveReadout(pack);
      var declaredRules = [];
      if (pack.byRule) for (var r in pack.byRule) if (Object.prototype.hasOwnProperty.call(pack.byRule, r)) declaredRules.push(Number(r));
      declaredRules.sort(function (a, b) { return a - b; });
      var anomalyEvents = 0, anomalyKnown = 0;
      for (var i = 0; i < an.length; i++) { anomalyEvents += an[i].events; if (an[i].known) anomalyKnown++; }
      var passiveActive = 0, passiveKnown = 0, mirrorBad = 0;
      for (var j = 0; j < ps.length; j++) {
        if (ps[j].active === true) passiveActive++;
        if (ps[j].known === true) passiveKnown++;
        if (ps[j].mirrorOk === false) mirrorBad++;
      }
      return {
        rid: pack.rid, key: pack.key, kind: pack.kind, scope: pack.scope, sha256: pack.sha,
        ok: pack.ok, steps: pack.steps, writes: pack.writes,
        writtenRules: pack.writtenRules.slice().sort(function (a, b) { return a - b; }),
        declaredRules: declaredRules,
        unknown: u,
        anomalies: { declared: an.length, events: anomalyEvents, known: anomalyKnown, items: an },
        passives: { declared: ps.length, active: passiveActive, known: passiveKnown, mirrorBad: mirrorBad, items: ps },
        triggers: { gain: pack.triggers.gainEvents, spend: pack.triggers.spendEvents,
          gainedTotal: pack.triggers.gainedTotal, spentTotal: pack.triggers.spentTotal,
          gainEvents: pack.triggers.gain.slice(), spendEvents: pack.triggers.spend.slice() },
      };
    }
    function _rmReport() {
      if (!_rm) {
        return { enabled: false, ok: false, flag: { compiled: RESOURCE_MODEL_RUNTIME_DEFAULT, runtime: null, effective: 0 }, chr: null, key: null, max: null,
          steps: 0, writes: 0, ledger: [], packages: [], errors: ['loader 未创建（本场没有 calculate）'],
          admission: _rmAdmissionSummary([]),
          fingerprint: { flag: { compiled: RESOURCE_MODEL_RUNTIME_DEFAULT, runtime: null, effective: 0 }, packages: [], counts: {}, digest: '', packageSetDigest: '' } };
      }
      var packs = [];
      var fingerprintPacks = [];
      var counts = { packages: 0, pilots: 0, ok: 0, admitted: 0, blocked: 0, steps: 0, writes: 0, writtenRules: 0,
        unknownInputs: 0, unknownEvents: 0, unknownGained: 0, knownGained: 0,
        paramInputs: 0, anomalyEvents: 0, anomalyDeclared: 0, passives: 0, passiveActive: 0, passiveMirrorBad: 0,
        gainTriggers: 0, spendTriggers: 0 };
      for (var i = 0; i < _rm.packages.length; i++) {
        var pack = _rm.packages[i];
        var audit = _rmPackAudit(pack);
        packs.push({ chr: pack.chr, key: pack.key, rid: pack.rid, kind: pack.kind, scope: pack.scope,
          ok: pack.ok, errors: pack.errors.slice(), admission: pack.admission,
          steps: pack.steps, writes: pack.writes, max: pack.max,
          sha256: pack.sha, writtenRules: audit.writtenRules,
          passives: audit.passives.items, anomalies: audit.anomalies.items, unknown: audit.unknown, triggers: audit.triggers });
        counts.packages++;
        counts.pilots++;
        if (pack.ok) { counts.ok++; counts.admitted++; } else counts.blocked++;
        counts.steps += pack.steps; counts.writes += pack.writes;
        counts.writtenRules += audit.writtenRules.length;
        counts.unknownInputs += audit.unknown.unknownInputs;
        counts.unknownEvents += audit.unknown.unknownEvents;
        counts.unknownGained += audit.unknown.unknownGained;
        counts.knownGained += audit.unknown.knownGained;
        counts.paramInputs += audit.unknown.inputs.filter(function (x) { return x.mode === 'param'; }).length;
        counts.anomalyDeclared += audit.anomalies.declared; counts.anomalyEvents += audit.anomalies.events;
        counts.passives += audit.passives.declared; counts.passiveActive += audit.passives.active;
        counts.passiveMirrorBad += audit.passives.mirrorBad;
        counts.gainTriggers += audit.triggers.gain; counts.spendTriggers += audit.triggers.spend;
        fingerprintPacks.push({ rid: pack.rid, sha256: pack.sha, ok: pack.ok, steps: pack.steps, writes: pack.writes,
          writtenRules: audit.writtenRules, unknown: { inputs: audit.unknown.inputs.map(function (x) {
            return { key: x.key, mode: x.mode, provided: x.provided, events: x.events, gained: x.gained }; }),
            knownGained: audit.unknown.knownGained, unknownGained: audit.unknown.unknownGained,
            partial: audit.unknown.partial, known: audit.unknown.known },
          anomalies: { declared: audit.anomalies.declared, events: audit.anomalies.events, known: audit.anomalies.known },
          passives: { declared: audit.passives.declared, active: audit.passives.active, mirrorBad: audit.passives.mirrorBad },
          triggers: { gain: audit.triggers.gain, spend: audit.triggers.spend } });
      }
      fingerprintPacks.sort(function (a, b) { return String(a.rid) < String(b.rid) ? -1 : (String(a.rid) > String(b.rid) ? 1 : 0); });
      var fingerprint = {
        flag: { compiled: _rm.flag.compiled, runtime: _rm.flag.runtime, effective: _rm.flag.effective },
        algorithm: 'fnv1a64',
        packages: fingerprintPacks,
        counts: counts,
      };
      fingerprint.digest = _rmDigest(_rmCanon(fingerprint));
      // ★ B4：包集合摘要（rid + 源包 sha256，按 rid 排序）—— UI 只读状态里的「包 sha」用它，
      //   与单包 sha256 分开：前者是**这一场用到的包集合**，后者是**某个角色资源的源包**。
      var setText = [];
      for (var q = 0; q < fingerprintPacks.length; q++) setText.push(fingerprintPacks[q].rid + '=' + fingerprintPacks[q].sha256);
      fingerprint.packageSetDigest = _rmDigest(setText.join('\n'));
      return { enabled: _rm.enabled, ok: _rm.ok, flag: _rm.flag, chr: _rm.chr, key: _rm.key, max: _rm.max,
        steps: _rm.steps, writes: _rm.writes, ledger: _rm.ledger.slice(), packages: packs, errors: _rm.errors.slice(),
        admission: _rm.admission || _rmAdmissionSummary(packs),
        counts: counts,
        fingerprint: fingerprint };
    }
    // 确定性摘要（浏览器无 crypto；用 FNV-1a 64 位，16 位十六进制）。包级真值仍是源码里的 sha256。
    function _rmDigest(text) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      var s = String(text);
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 ^= c; h1 = (h1 * 0x01000193) >>> 0;
        h2 = (h2 ^ (c + i)) >>> 0; h2 = (h2 * 0x85ebca6b) >>> 0;
      }
      var hex = function (n) { var t = (n >>> 0).toString(16); return ('0000000' + t).slice(-8); };
      return hex(h1) + hex(h2);
    }
    // 门面：calculate 与 simulateWithBuffOverrides 在外层（不在本 IIFE 作用域内），
    // 只能经 window 上的这一个对象访问 open/reset/report；其余名字一律不外泄。
    window.__ResourceModelRuntime = { open: _rmOpen, reset: _rmReset, report: _rmReport };
`

// 锚点（都在引擎 window.Mech = (function () { … })() 这个 IIFE 里/外）：
//   · ① function _steps(...) 之前：整段 loader 定义 —— 必须放在这个 IIFE 作用域里，
//     因为正式写口 _set / 表达式求值器 _num / _env 全是这个闭包的局部函数，外面看不到；
//   · ② 'let removed = 0;'（_steps 函数体第一行）后取「本规则执行前」的 res 快照（按目标视图读）；
//   · ③ 'env.removed = removed;'（take 块末尾）后落「模型扣点」相（B2c：先扣后生，env.removed 回填模型量）；
//   · ④ '_applyTargetStep(rule.target, …)' 后（target 早退分支）落整条规则的模型数值（B2c：千咲 jiaoUntil）；
//   · ⑤ 'rule.targets' 循环后（targets 早退分支）同上；
//   · ⑥ 普通返回路径的最后 'return removed;' 前落整条规则的模型数值；
//   · ⑦ '_rsReset();'（每场一次）后重置模型状态，经 window 门面（该处不在 IIFE 作用域内）。
export function observeResourceModelRuntime(observation, source = resourceModelRuntimeSource) {
  observation.before('      function _steps(st, rule, env, t, targetState, hooks) {', source)
  observation.after('let removed = 0;', '        const _rmBase = _rmCapture(st, env);')
  observation.after('          env.removed = removed;', '          _rmSettle(st, rule, _rmBase, env, \'take\');')
  observation.replace('          _applyTargetStep(rule.target, st, t, targetState, hooks, env);\n          return removed;',
    '          _applyTargetStep(rule.target, st, t, targetState, hooks, env);\n          _rmSettle(st, rule, _rmBase, env, \'rest\');\n          return removed;')
  observation.replace('          for (const spec of rule.targets) _applyTargetStep(spec, st, t, targetState, hooks, env);\n          return removed;',
    '          for (const spec of rule.targets) _applyTargetStep(spec, st, t, targetState, hooks, env);\n          _rmSettle(st, rule, _rmBase, env, \'rest\');\n          return removed;')
  observation.before('        return removed;\n      }\n      // 单条「目标状态」改动', '        _rmSettle(st, rule, _rmBase, env, \'rest\');')
  observation.after('_rsReset();', '      window.__ResourceModelRuntime.reset();')
}
