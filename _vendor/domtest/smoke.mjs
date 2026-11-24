// ============================================================================
// _vendor\domtest\smoke.mjs —— DOM 级冒烟回归（v438 新增）
//
// 为什么补这一支：v435（累计曲线时效）与 v436（轴表 rAF 合帧 + 局部行更新）两批 UI
// 改动，当时都只能靠**一次性临时探针**在真浏览器里自证（`_scripts\r7-perf-probe.js`
// 那一类），跑完就没人复跑。本目录本来是唯一常驻的 DOM 级手段，却因为硬写死的路径与
// 过期清单整个躺平。smoke.mjs 把那两次临时验证里**可常驻**的部分固化下来：
//
//   ① 数据清单对账（防「静默少加载一张表」—— DOM 层最容易踩又最难发现的一类）
//   ② 装载无异常（jsdomError / window.error / #__errBox）
//   ③ 预设方案算得出 KPI，轴表行数与 axisState 一致
//   ④ 曲线**真的画出来了**，且逐点 == 引擎的 LAST_RES.cumSeries（v435 的展示侧口径）
//   ⑤ 改一格「倍率」→ **等一帧** → KPI 当场变（v436 合帧后仍然「不用手点第二下」）
//   ⑥ 改回原值 → KPI **逐位还原**（局部行更新没留下脏状态）
//   ⑦ 三个弹窗入口点得开
//   ⑧ **序列化护栏**（v439）：登记的表必须真被页面加载；造「清单登记了但页面上没有对应全局」的
//      模拟情形 → `serializeDataFile()` 必须**抛错拒写**（而不是静默产出空壳）；`角色-官方面板.js`
//      两头都不留（不加载、不登记）
//
// 定位（能覆盖 / 不能覆盖）见本目录 README.md。
//
// 跑法：node _vendor\domtest\smoke.mjs         （退出码 0 = 全过）
// ============================================================================

import { bootDom, makeReporter, ROOT, waitFrames, auditDataLists, pageHealth } from './lib/domtest.mjs';

const rep = makeReporter('smoke');
console.log('=== domtest/smoke：DOM 冒烟回归 ===');
console.log('项目根:', ROOT);

// ---------- ① 数据清单对账 ----------
console.log('\n[① 数据清单对账] 磁盘 / _manifest.js / html <script src> / 引擎 DATA_FILES');
const audit = auditDataLists();
console.log(`  计数：磁盘 ${audit.stats.disk} ｜ manifest ${audit.stats.manifest} ｜ html 引用 ${audit.stats.script} ｜ DATA_FILES ${audit.stats.dataFiles}`);
for (const it of audit.items) {
  console.log(`  ${it.level === 'HARD' ? '❌' : '⚠ '} [${it.code}] ${it.msg.split('\n')[0]}`);
}
if (audit.hard === 0) rep.ok('数据清单三处对齐（硬错误 0）', audit.warn ? `另有 ${audit.warn} 条已知例外警告` : '无警告');
else {
  rep.fail('数据清单漂移', `${audit.hard} 条硬错误（详见 node _vendor\\domtest\\check-data-list.mjs）`);
  console.log('\n清单没对齐就先别往下看 —— 页面可能少加载了一张表，后面所有数字都不可信。');
  process.exit(rep.done());
}

// ---------- ② 装载 ----------
const ctx = await bootDom();
const { w, d, built } = ctx;
console.log(`\n[② 装载] html 引用 ${built.dataScripts.length} 个 data/*.js，内联 ${built.inlined.length} 个，缺失 ${built.missing.length} 个`);
if (built.missing.length) rep.fail('有数据文件没内联', built.missing.join(','));
else rep.ok('数据文件按 html 清单全部内联', `${built.inlined.length} 个`);

const health = pageHealth(ctx);
if (health.ok) rep.ok('装载无异常', '无 jsdomError / window.error，#__errBox 干净');
else rep.fail('页面有异常', JSON.stringify([health.jsdomErrors, health.windowErrors, health.errBoxText]));

// ---------- ③ 计算与轴表 ----------
const kpi0 = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
const nState = w.eval('(typeof axisState !== "undefined" && axisState) ? axisState.length : -1');
const nTr = (d.getElementById('axisBody')?.innerHTML.match(/<tr/g) || []).length;
const planName = w.eval('(typeof curPlan === "function" && curPlan()) ? curPlan().name : null');
console.log(`\n[③ 计算] 方案「${planName}」｜ axisState ${nState} 行 ｜ <tr> ${nTr} ｜ KPI ${kpi0}`);
if (typeof kpi0 === 'number' && isFinite(kpi0) && kpi0 > 0) rep.ok('预设方案算得出正数 KPI', String(kpi0));
else rep.fail('KPI 不可用', String(kpi0));
if (nTr === nState && nTr > 0) rep.ok('轴表 DOM 行数 == axisState', `${nTr} 行`);
else rep.fail('轴表 DOM 与 axisState 不一致', `<tr> ${nTr} ／ state ${nState}`);

// ---------- ④ 曲线：真的画了，且逐点 == 引擎 ----------
const cum = w.eval(`(function(){
  try {
    var sets = (window.__ECH_SETS || []).filter(function (x) { return x.id === 'chartCum'; });
    if (!sets.length) return { drawn: false, inits: window.__ECH_INITS || [] };
    var last = sets[sets.length - 1].opt;
    var data = last && last.series && last.series[0] && last.series[0].data ? last.series[0].data : null;
    var cs = (typeof LAST_RES !== 'undefined' && LAST_RES && LAST_RES.cumSeries) || [];
    var bad = [], i;
    if (data && data.length === cs.length) {
      for (i = 0; i < data.length; i++) {
        if (Math.round(cs[i].cum) !== data[i][1]) { bad.push(i + ':' + data[i][1] + '!=' + Math.round(cs[i].cum)); if (bad.length > 3) break; }
      }
    }
    var dips = [];
    for (i = 1; data && i < data.length; i++) if (data[i][1] < data[i - 1][1]) dips.push(i);
    return {
      drawn: true, calls: sets.length, seriesLen: data ? data.length : 0,
      csLen: cs.length, mismatch: bad, dips: dips.length,
      first: data && data[0] ? data[0] : null, lastPt: data && data.length ? data[data.length - 1] : null,
      kpiCum: (typeof LAST_RES !== 'undefined' && LAST_RES) ? LAST_RES.cum : null,
      effTotal: (typeof LAST_RES !== 'undefined' && LAST_RES) ? LAST_RES.effTotal : null
    };
  } catch (e) { return { err: String(e && e.message || e) }; }
})()`);
console.log('\n[④ 累计曲线]', JSON.stringify(cum));
if (cum.err) rep.fail('曲线探针抛错', cum.err);
else if (!cum.drawn) rep.fail('echarts 没有为 #chartCum 画过任何 option', `__ECH_INITS=${JSON.stringify(cum.inits || [])}`);
else {
  if (cum.seriesLen > 1) rep.ok('曲线画出来了', `${cum.seriesLen} 点，setOption 调用 ${cum.calls} 次`);
  else rep.fail('曲线点数异常', String(cum.seriesLen));
  if (cum.csLen === cum.seriesLen && cum.mismatch.length === 0) rep.ok('逐点 == 引擎 LAST_RES.cumSeries（展示侧没再加工）');
  else rep.fail('逐点与引擎不一致', `引擎 ${cum.csLen} 点 ／ 画 ${cum.seriesLen} 点 ／ 首个差异 ${cum.mismatch[0] || '(无)'}`);
  if (cum.dips === 0) rep.ok('曲线单调不减');
  else rep.fail('曲线出现下降段', `${cum.dips} 处`);
  if (cum.effTotal > 0 && cum.first && cum.lastPt) {
    const shapeOk = cum.first[1] < cum.lastPt[1];
    if (shapeOk) rep.ok('首点低于末点（效应伤害按其结算时刻计入，不是一上来就背全额）', `首 ${cum.first[1]} ／ 末 ${cum.lastPt[1]} ／ effTotal ${cum.effTotal}`);
    else rep.fail('首点 == 末点且带效应总额（曲线退化回「常数加法」？）', `首 ${cum.first[1]} ／ effTotal ${cum.effTotal}`);
  }
}

// ---------- ⑤⑥ v436 合帧：改一格当场见效 + 改回逐位还原 ----------
console.log('\n[⑤⑥ 轴表合帧 / 局部行更新]');
const multSel = '#axisBody tr:nth-child(1) td:nth-child(7) input[type=number]';
const multEl = d.querySelector(multSel);
if (!multEl) {
  rep.fail('找不到第 1 行的「倍率」输入格', `选择器 ${multSel}（列序变了？请同步本脚本）`);
} else {
  const before = multEl.value;
  const kpiBefore = kpi0;
  multEl.value = '0.5';
  multEl.dispatchEvent(new w.Event('change', { bubbles: true }));
  await waitFrames(w, 3);
  const kpiEdited = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
  const tickAfter = w.eval('(typeof UI_PERF !== "undefined" && UI_PERF) ? JSON.stringify(UI_PERF) : null');
  console.log('  填 倍率=0.5 → 等 3 帧 → KPI', kpiBefore, '→', kpiEdited, '｜ UI_PERF:', tickAfter);
  if (kpiEdited !== kpiBefore) rep.ok('改一格后**没人手点第二下**，KPI 自己变了（rAF 合帧生效）');
  else rep.fail('改了倍率但 KPI 没变（排期没落地 / 合帧把改动吞了）', String(kpiEdited));

  multEl.value = before;
  multEl.dispatchEvent(new w.Event('change', { bubbles: true }));
  await waitFrames(w, 3);
  const kpiBack = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
  console.log('  改回原值 → KPI', kpiBack, kpiBack === kpiBefore ? '（逐位还原 ✓）' : '（★ 没还原）');
  if (kpiBack === kpiBefore) rep.ok('改回原值后 KPI **逐位还原**（局部行更新没留脏状态）');
  else rep.fail('改回原值后 KPI 没逐位还原', `${kpiBefore} → ${kpiBack}`);

  const nTr2 = (d.getElementById('axisBody')?.innerHTML.match(/<tr/g) || []).length;
  if (nTr2 === nTr) rep.ok('两轮改动后行数不变', `${nTr2} 行`);
  else rep.fail('行数变了（本轮没加删行）', `${nTr} → ${nTr2}`);
}

// ---------- ⑦ 三个弹窗入口 ----------
// ⚠ jsdom 已知限制（v438 实测查清，**不是页面缺陷**）：上面 ⑤⑥ 走的是 v436 的局部行更新，
//   它用 `axisRowNode()` 把新行**经 `<template>` 解析**出来再 `replaceChild`。jsdom 不会为
//   template 里解析出的元素初始化内联事件属性（`el.onclick === null`）→ patch 之后再点
//   🔍/⚙ 在 jsdom 里点不动。真浏览器（Edge，同一状态实测）134/134 个 `.diag-btn` 的 onclick
//   都是函数、点击正常开弹窗，KPI 也与 jsdom **逐位相同**（2,464,344.589647063）。
//   所以这里遇到「handler 没被初始化」就退一步**直接调用同名函数**复验逻辑本身，并如实打印；
//   「真点得动」这一条由 click.mjs / withstate*.mjs 在**未经 patch 的初始页面上**覆盖。
console.log('\n[⑦ 弹窗入口]');
const spans = [...d.querySelectorAll('#axisBody .diag-btn')];
const isOpen = (id) => {
  const m = d.getElementById(id);
  return !!(m && /(^|\s)open(\s|$)/.test(m.className));
};
const closeAll = () => d.querySelectorAll('.modal-mask.open').forEach((m) => m.classList.remove('open'));
const tryOpen = (el, id, label, fnExpr) => {
  closeAll();
  if (!el) { rep.fail(`${label}：无可点元素`); return; }
  const handlerLive = typeof el.onclick === 'function';
  el.click();
  let ok = isOpen(id);
  let via = 'click';
  if (!ok && !handlerLive && fnExpr) {
    w.eval(fnExpr);
    ok = isOpen(id);
    via = '直接调用函数（jsdom 未初始化 template 解析出的内联 onclick）';
  }
  console.log(`  ${label} → ${ok ? '打开 ✓' : '没打开 ✗'}`, `(${handlerLive ? 'onclick 已初始化' : 'onclick 未初始化'}｜走 ${via})`);
  if (ok) rep.ok(`${label} 可打开`, via === 'click' ? '真点击' : '逻辑复验');
  else rep.fail(`${label} 打不开`, `${id} className=${d.getElementById(id) ? d.getElementById(id).className : '(无此元素)'}`);
};
tryOpen(spans[0], 'rowDiagModal', '🔍 本行诊断', 'try{openRowDiag(0)}catch(e){String(e)}');
tryOpen(spans[1], 'manualModal', '⚙ 手动开关', 'try{openManualModal(0)}catch(e){String(e)}');
tryOpen(d.querySelector('[onclick*="editWeaponSource"]'), 'recModal', '✎ 编辑武器源数据', 'try{editWeaponSource()}catch(e){String(e)}');

// ---------- ⑧ v439 序列化护栏：登记了却没加载的文件，一律拒写 ----------
// 守的是 R6 遗留①：`角色-官方面板.js` 曾登记在 `DATA_FILES` 而 html 不 `<script src>` 它 →
// 页面不加载 → `OFFICIAL_CHAR_PANEL` 恒 undefined → 改前的 serializeDataFile() 静默跳过 →
// 用户点一次「保存源数据」就把这张 90 级权威面板表写成只剩注释头的空壳（实测 51 字符、不报错）。
console.log('\n[⑧ 序列化护栏]（v439）');
// 页面里「加载了哪些 data/*.js」的单一事实源 = html 的 `<script src>`，由底座现场解析成 built.dataScripts
const dfKeys = JSON.parse(w.eval(`JSON.stringify(Object.keys(DATA_FILES))`));
const notLoaded = dfKeys.filter((n) => !built.dataScripts.includes(n));
const guard = w.eval(`(function(){
  var out = { hasFn: typeof serializeDataFile === 'function' && typeof DATA_FILES === 'object' };
  if (!out.hasFn) return JSON.stringify(out);
  // 护栏不误伤：逐个序列化，0 抛错、赋值数 == vars().length
  var bad = [];
  Object.keys(DATA_FILES).forEach(function (n) {
    try {
      var t = serializeDataFile(n);
      if (t == null || (t.match(/window\\./g) || []).length !== DATA_FILES[n].vars().length) bad.push(n);
    } catch (e) { bad.push(n + '抛错'); }
  });
  out.serializeBad = bad;
  // 造模拟：「清单登记了、页面上没有对应全局」→ 必须抛错，且报错要说清是哪个文件、缺什么
  DATA_FILES['__domtest-缺全局.js'] = { note: 'x', vars: function(){ return [['__DT_NO_SUCH_G__', window.__DT_NO_SUCH_G__]]; } };
  var threw = false, msg = '';
  try { serializeDataFile('__domtest-缺全局.js'); } catch (e) { threw = true; msg = String(e && e.message || e); }
  delete DATA_FILES['__domtest-缺全局.js'];
  out.guard = { threw: threw, names: /__domtest-缺全局\\.js/.test(msg) && /__DT_NO_SUCH_G__/.test(msg), msg: msg.slice(0, 70) };
  // 官方面板：两头都不留（不加载也不登记），保存永不碰它
  out.panelListed = Object.prototype.hasOwnProperty.call(DATA_FILES, '角色-官方面板.js');
  out.panelGlobal = typeof window.OFFICIAL_CHAR_PANEL;
  try { out.panelNull = serializeDataFile('角色-官方面板.js') === null; } catch (e) { out.panelNull = '抛错'; }
  return JSON.stringify(out);
})()`);
const g2 = JSON.parse(guard);
if (!g2.hasFn) rep.fail('页面里没有 serializeDataFile / DATA_FILES（护栏无法验）');
else {
  if (!notLoaded.length && !g2.serializeBad.length) rep.ok('DATA_FILES 登记的表全部真被页面加载、序列化 0 异常', `${dfKeys.length} 张 ｜ 赋值数逐张 == vars()`);
  else rep.fail('清单/加载不一致或序列化异常', JSON.stringify({ notLoaded, bad: g2.serializeBad }));
  if (g2.guard.threw && g2.guard.names) rep.ok('护栏：造「登记了但全局缺失」的模拟 → 拒绝序列化并报错（消息含文件名与缺的全局名）', g2.guard.msg);
  else rep.fail('护栏没拦住缺全局的登记', JSON.stringify(g2.guard));
  if (!g2.panelListed && g2.panelGlobal === 'undefined' && g2.panelNull === true) rep.ok('官方面板两头都不留：不加载（全局 undefined）+ 不登记（serialize 返回 null）');
  else rep.fail('官方面板的登记/加载状态不对', JSON.stringify({ listed: g2.panelListed, global: g2.panelGlobal, nullRet: g2.panelNull }));
}

const h2 = pageHealth(ctx);
if (h2.ok) rep.ok('整轮冒烟无新增异常');
else rep.fail('冒烟过程中出现异常', JSON.stringify([h2.jsdomErrors, h2.windowErrors]));

await ctx.close();
process.exit(rep.done());
