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

// ---------- ④ 曲线：**打开完整分析抽屉后**真的画了，且逐点 == 引擎 ----------
//   ★ ui-merge2（D5 抽屉化）：曲线/三饼住进「📈 完整分析」抽屉，ECharts 改为**懒初始化**
//     —— 抽屉没打开前 `echarts.init` 一律不建实例（容器此刻在移出视口的抽屉里，init 会得到 0 尺寸画布 = 全空白）。
//     所以这条断言同步成两半：① 没打开 ⇒ 必须没画过（懒初始化有效）；② 打开之后 ⇒ 必须画过且逐点等于引擎。
//     （不是删断言、更不是放宽：原来那套「点数 / 逐点 == cumSeries / 单调不减 / 首末点」一条不少。）
const probeCum = () => w.eval(`(function(){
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
const cumLazy = probeCum();
console.log('\n[④ 累计曲线 · 懒初始化] 抽屉未打开时画过=', cumLazy.drawn, '｜INITS=', JSON.stringify(cumLazy.inits || []));
if (cumLazy.err) rep.fail('曲线探针（懒初始化档）抛错', cumLazy.err);
else if (!cumLazy.drawn) rep.ok('D5 懒初始化：完整分析抽屉没打开前，echarts 不为 #chartCum 建实例（避免 display:none/移出视口里 init 成全空白）');
else rep.fail('抽屉还没打开就已经 init 并画过了', `__ECH_INITS=${JSON.stringify(cumLazy.inits || [])}`);
w.eval('try{openFullAnalysis()}catch(e){String(e)}');
await waitFrames(w, 4);
const cum = probeCum();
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
// ★ ui-merge2：这里原来写死 `td:nth-child(7)`（「倍率在第 7 列」），列序一变就假红。
//   改成**按语义定位**，两条通路互相兜底，都不写死数字：
//     ① 行内单元格的 data-col 标记（行模板给出 `td[data-col="mult"]`，最稳）；
//     ② 表头文本（thead 里文本以「倍率」开头的 th 的序号）—— 老页面没有 data-col 也能用。
//   定位完再核对命中控件的 onchange 真的写的是 `axisState[…].mult`（防「定位到外观相似的格子」）。
const locateMult = (doc) => {
  const body = doc.getElementById('axisBody');
  const row0 = body && body.querySelector('tr');
  if (!row0) return { el: null, why: '轴表第 1 行不存在（tbody 空？）' };
  const byData = row0.querySelector('td[data-col="mult"]');
  if (byData) {
    const el = byData.querySelector('input[type=number]');
    if (el) return { el, why: '按 td[data-col="mult"] 定位（第 ' + (Array.from(row0.children).indexOf(byData) + 1) + ' 格）' };
  }
  const table = doc.getElementById('axisTable');
  const ths = table ? Array.from(table.querySelectorAll('thead th')) : [];
  const idx = ths.findIndex((th) => /^倍率/.test((th.textContent || '').replace(/\s+/g, '')));
  if (idx >= 0) {
    const td = row0.children[idx];
    const el = td ? td.querySelector('input[type=number]') : null;
    if (el) return { el, why: '按表头文本「倍率」定位（第 ' + (idx + 1) + ' 列／共 ' + ths.length + ' 列）' };
  }
  return { el: null, why: '既没有 td[data-col="mult"]，表头里也找不到「倍率」列；当前表头 = ' + JSON.stringify(ths.map((t) => (t.textContent || '').replace(/\s+/g, ''))) };
};
const located = locateMult(d);
const multEl = located.el;
const multOc = multEl ? String(multEl.getAttribute('onchange') || '') : '';
if (!multEl) {
  rep.fail('找不到第 1 行的「倍率」输入格', located.why);
} else if (!/\.mult\s*=/.test(multOc)) {
  rep.fail('定位到的格子不是「倍率」列', `onchange=${multOc || '(空)'}（${located.why}）`);
} else {
  console.log('  倍率格定位：' + located.why + '｜onchange=' + multOc);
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

// ---------- ⑥b ui-merge2（R 组）轴表列结构（jsdom 真节点级；test-engine C540 是字符串层的同一张规格） ----------
//   14 列 = thead 14 个 th；每行 14 个 td；「前置/满足/条件」合并成 td.precond（里面 3 个 input：
//   number:pre / checkbox:flag / text:cond）；「不吃增伤」「消耗」两格带 class="col-dim"（精简态收起，节点仍在）。
//   ★ 这条是「按语义定位」的地基：下面 ⑤ 找倍率格走的就是 td[data-col="mult"]。
{
  const ths = [...d.querySelectorAll('#axisTable thead th')];
  const SPEC = 'idx,t,chr,skill,type,nobuff,mult,res,spend,times,precond,name,note,op';
  const colOf = (ths) => ths.map((x) => x.getAttribute('data-col') || '').join(',');
  const trs = [...d.querySelectorAll('#axisBody tr')];
  const tdN = trs.map((tr) => tr.children.length);
  const rowCols = trs.length ? [...trs[0].children].map((x) => x.getAttribute('data-col') || '').join(',') : '';
  const dimTd = d.querySelectorAll('#axisBody tr:first-child td.col-dim').length;
  const pre = trs.length ? trs[0].querySelector('td.precond') : null;
  const preIns = pre ? [...pre.querySelectorAll('input')].map((i) => i.type + ':' + (i.getAttribute('data-field') || '')) : [];
  const badRow = tdN.findIndex((n) => n !== 14);
  console.log(`  thead ${ths.length} 个 th（${colOf(ths)}）｜行 ${trs.length}，td 数不等的行 ${badRow < 0 ? '（无）' : '#' + (badRow + 1)}`);
  console.log(`  合并格控件 [${preIns.join(', ')}]｜col-dim 格数 ${dimTd}`);
  if (ths.length === 14 && colOf(ths) === SPEC) rep.ok('轴表表头 14 列，data-col 与规格一致');
  else rep.fail('轴表表头结构不符', `${ths.length} 个 th：${colOf(ths)}`);
  if (trs.length && badRow < 0 && rowCols === SPEC) rep.ok('每行 14 个 td，data-col 与表头逐项相同', `${trs.length} 行`);
  else rep.fail('有行的 td 数与表头不一致', `首个不合格行 #${badRow + 1}｜首行 data-col=${rowCols}`);
  if (preIns.length === 2 && preIns[0] === 'number:pre' && preIns[1] === 'checkbox:flag') rep.ok('「前置/满足」在合并格里（2 个控件；该行无条件术语 ⇒ 无第 3 个）');
  else rep.fail('合并格控件不对', JSON.stringify(preIns));
  if (dimTd === 2) rep.ok('「不吃增伤」「消耗」两格带 col-dim（精简态 12 列可见、DOM 仍 14 格）');
  else rep.fail('col-dim 格数不是 2', String(dimTd));
}

// ---------- ⑩ ui-merge2（A/B 行进面板）：切 A/B 不许重绘轴表 ----------
//   判据（比「行数相等」更硬）：① `#axisBody` 子节点数连切 6 次恒定；② 给某一行打的 `data-probe` 全程存活
//   （说明那一行的 DOM 节点根本没被销毁重建）；③ `#rowPanel` 全页只有 1 个（浮层在 tbody 之外，不在 <tr> 里）；
//   ④ B 视图含 8 个乘区行 + 「该步实际伤害」+ ⚡必暴击 + ↧同步到总伤害；⑤ A 视图是 11 列表 + 选轴步下拉。
console.log('\n[⑩ A/B 行进面板]');
{
  const body = d.getElementById('axisBody');
  const before = body ? body.children.length : -1;
  const probeRow = body && body.children[3];
  if (probeRow) probeRow.setAttribute('data-probe', '1');
  const openBtn = d.querySelector('#axisBody .row-open');
  let via = '点击行首 ▶';
  if (openBtn && typeof openBtn.onclick === 'function') openBtn.click();
  else { w.eval('try{openRowPanel(0)}catch(e){String(e)}'); via = '直接调用 openRowPanel(0)（jsdom 未初始化内联 onclick）'; }
  const opened = (d.getElementById('rowPanel') || {}).classList?.contains('open');
  console.log(`  打开方式：${via}｜#rowPanel open=${opened}`);
  if (opened) rep.ok('行首 ▶ 能打开行进面板', via);
  else rep.fail('行首 ▶ 打不开面板', String(opened));
  if (d.querySelectorAll('#rowPanel').length === 1) rep.ok('#rowPanel 全页只有 1 个（浮层在 tbody 之外）');
  else rep.fail('#rowPanel 数量不是 1', String(d.querySelectorAll('#rowPanel').length));

  const bTxt = (d.getElementById('rowPanelBody') || {}).textContent || '';
  const zones = ['① 技能倍率', '② 基础攻击', '③ 增伤区', '④ 加深区', '⑤ 双爆期望', '⑥ 防御区', '⑦ 抗性区', '⑧ 易伤区'];
  const missZ = zones.filter((z) => bTxt.indexOf(z) < 0);
  const hasStep = bTxt.indexOf('该步实际伤害') >= 0;
  const hasCrit = bTxt.indexOf('必暴击') >= 0 && bTxt.indexOf('同步到总伤害') >= 0;
  console.log(`  B 视图：缺乘区 ${JSON.stringify(missZ)}｜该步实际伤害=${hasStep}｜⚡必暴击+↧同步=${hasCrit}`);
  if (!missZ.length && hasStep && hasCrit) rep.ok('B 视图 8 个乘区 + 该步实际伤害 + ⚡必暴击 + ↧同步到总伤害 一个不少');
  else rep.fail('B 视图有缺项', JSON.stringify({ missZ, hasStep, hasCrit }));

  const seq = [];
  for (let i = 0; i < 6; i++) {
    w.eval(`setAnaTab('${i % 2 === 0 ? 'a' : 'b'}')`);
    seq.push(d.getElementById('axisBody').children.length);
  }
  const steady = new Set(seq).size === 1 && seq[0] === before;
  const probeAlive = !!d.querySelector('#axisBody tr[data-probe="1"]');
  const nAxis = w.eval('(typeof axisState !== "undefined" && axisState) ? axisState.length : -1');
  console.log(`  连切 6 次 #axisBody 节点序列 ${JSON.stringify(seq)}（开面板前 ${before}）｜probe 存活=${probeAlive}｜轴行 ${nAxis}`);
  if (steady) rep.ok('切 A/B 不重绘轴表（#axisBody 节点数连切 6 次恒定）', `序列 ${JSON.stringify(seq)}`);
  else rep.fail('切 A/B 动了轴表节点', `序列 ${JSON.stringify(seq)}（开面板前 ${before}）`);
  if (probeAlive) rep.ok('那一行的 data-probe 全程存活（DOM 节点没被销毁重建）');
  else rep.fail('data-probe 丢了（那行被重建过）');

  w.eval(`setAnaTab('a')`);
  const aTable = d.querySelector('#rowPanelBody table');
  const aTh = aTable ? aTable.querySelectorAll('thead th').length : -1;
  const aSel = !!d.querySelector('#rowPanelBody select.cs-sel');
  console.log(`  A 视图：表列 ${aTh}｜选轴步下拉=${aSel}`);
  if (aTh === 11 && aSel) rep.ok('A 视图 = 配装来源 11 列表 + 选轴步下拉');
  else rep.fail('A 视图不完整', JSON.stringify({ aTh, aSel }));
  w.eval(`closeRowPanel()`);
  if (probeRow) probeRow.removeAttribute('data-probe');
}

// ---------- ⑪ ui-merge2（D5）：抽屉里的时间轴过滤 + 饼图明细链路 ----------
console.log('\n[⑪ 完整分析抽屉：过滤 / 饼图明细]');
{
  const strip = () => w.eval(`(function(){var e=document.getElementById('cumBuffStrip');
    return { sec: e.querySelectorAll('.cb-sec').length, hits: e.querySelectorAll('.cb-hit').length, btns: e.querySelectorAll('.cb-f').length };})()`);
  const s0 = strip();
  w.eval('cbFilter("dmgMode","hit")');
  const s1 = strip();
  w.eval('cbFilter("dmgMode","sec")');
  const s2 = strip();
  console.log(`  色带：默认 ${JSON.stringify(s0)}｜逐击 ${JSON.stringify(s1)}｜回按秒 ${JSON.stringify(s2)}`);
  if (s0.btns === 11) rep.ok('时间轴过滤 5 组共 11 个按钮在位');
  else rep.fail('过滤按钮数不是 11', String(s0.btns));
  if (s1.hits > 0 && s2.sec > 0 && s1.hits !== s2.sec) rep.ok('「按秒 / 逐击」切换真的重排伤害点带', `${s2.sec} 柱 ⇄ ${s1.hits} 击`);
  else rep.fail('按秒/逐击切换没生效', JSON.stringify({ s1, s2 }));
  // 饼图明细：jsdom 的 echarts 桩 on() 是空实现 → 直接调同一条支路（showPieDetail，生产函数）
  const pie = JSON.parse(w.eval(`(function(){
    var keys = Object.keys(PIE_LIVE.typeDetail || {});
    if (!keys.length) return JSON.stringify({ ok: false, why: "no-detail" });
    var k = keys[0];
    var r = showPieDetail("type", k, "伤害明细 · 按技能类型");
    return JSON.stringify({ ok: !!r, key: k,
      open: document.getElementById("pieModal").classList.contains("open"),
      rows: document.querySelectorAll("#pieModalBody tr").length,
      title: document.getElementById("pieModalTitle").textContent });
  })()`));
  console.log(`  饼图明细：键「${pie.key}」→ 弹窗 open=${pie.open}｜行数 ${pie.rows}｜标题「${pie.title}」`);
  if (pie.ok && pie.open && pie.rows > 1) rep.ok('饼图扇区明细链路可用（showPieDetail 生产函数驱动 #pieModal）', `${pie.key}：${pie.rows} 行`);
  else rep.fail('饼图明细打不开', JSON.stringify(pie));
  w.eval(`document.getElementById("pieModal").classList.remove("open")`);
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
