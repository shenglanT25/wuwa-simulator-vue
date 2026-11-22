// ============================================================================
// _vendor\domtest\run.mjs —— 「页面装得起来 + 四个入口点得动」探针（v438 修）
//
// 原来这里硬写了 `C:/001STAR/鸣朝伤害模拟器2`（停用的旧盘 + 已改名的旧目录）和一份
// **8 个数据文件**的旧清单（现在 data\ 顶层有 17 个 .js、html 加载 16 个）。两者都
// 已失效 → 脚本连文件都打不开。现改为：路径按脚本位置自推导（lib\domtest.mjs），
// 数据清单现场解析 html（唯一事实源）。
//
// 跑法：node _vendor\domtest\run.mjs        （退出码 0 = 全过）
// ============================================================================

import { bootDom, pageHealth, makeReporter, ROOT, htmlFileUrl } from './lib/domtest.mjs';

const rep = makeReporter('run');
console.log('=== domtest/run：页面装载 + 入口调用探针 ===');
console.log('项目根:', ROOT);

const ctx = await bootDom();
const { w, d, built } = ctx;

// ---- ① 装载本身：数据内联齐了没有 ----
console.log(`\n[数据内联] html 引用 ${built.dataScripts.length} 个 data\\*.js，实际内联 ${built.inlined.length} 个`
  + (built.missing.length ? `，缺失 ${built.missing.length} 个：${built.missing.join(', ')}` : ''));
console.log('  ' + built.inlined.join(' ｜ '));
if (built.missing.length === 0 && built.inlined.length === built.dataScripts.length) {
  rep.ok('数据文件全部内联成功', `${built.inlined.length} 个`);
} else {
  rep.fail('数据文件内联不齐', `引用 ${built.dataScripts.length} ／ 内联 ${built.inlined.length} ／ 缺失 ${built.missing.length}`);
}

// ---- ② 页面健康度 ----
console.log('\n[页面]');
console.log('  document.title =', d.title);
console.log('  location.href  =', w.location.href, '｜ protocol =', w.location.protocol,
  '（默认装载源 = https://local.test/，因为 jsdom 把 file:// 当 opaque origin，localStorage 一律抛 SecurityError）');
const health = pageHealth(ctx);
console.log('  脚本/窗口异常  =', (health.jsdomErrors.length + health.windowErrors.length) ? [...health.jsdomErrors, ...health.windowErrors] : '（无）');
if (health.ok) rep.ok('装载无异常（jsdomError / window.error / #__errBox 三处都干净）');
else rep.fail('页面有运行时异常', JSON.stringify([health.jsdomErrors, health.windowErrors, health.errBoxText]));

// ---- ③ 关键全局在位（数据表真被认到的间接证据）----
console.log('\n[全局]');
for (const g of ['DATA_BUFFS', 'DATA_STATES', 'DATA_SKILLS_DB', 'DATA_PRESET_AXES', 'DATA_ECHO_CONFIG', 'OFFICIAL_CHAR_PANEL']) {
  const got = w.eval(`(function(){ try { var v = window[${JSON.stringify(g)}]; return v === undefined ? 'undefined' : (v === null ? 'null' : (Array.isArray(v) ? 'array(' + v.length + ')' : (typeof v === 'object' ? 'object(' + Object.keys(v).length + ')' : typeof v))); } catch(e){ return 'ERR'; } })()`);
  console.log(' ', g.padEnd(20), '→', got);
}
// 这批是 DOM 层唯一能证明「表真加载了」的断言。
// ★ v439 更新口径：`OFFICIAL_CHAR_PANEL` **不在页面上是刻意的**（实测定性 = 页面 0 个运行时读者；
//   官方 90 级值进页面的通路是 `_scripts\gen_official_panel.py` 同步进 `DATA_CHAR_DB`），
//   它已从引擎 `DATA_FILES` 写回清单摘掉，所以既不被 `<script src>` 加载、也不被「保存源数据」写回
//   —— 上面的 KNOWN_GAPS 例外已撤销。这里保留它只为把「哪个全局在/不在」打印出来，别误读成缺陷。
//   护栏本身由 smoke.mjs ⑧ 现场验（造一个「登记了但全局缺失」的模拟 → serializeDataFile 必须抛错）。
const coreTables = ['DATA_BUFFS', 'DATA_STATES', 'DATA_SKILLS_DB', 'DATA_PRESET_AXES', 'DATA_ECHO_CONFIG'];
const missingTables = coreTables.filter((g) => w.eval(`(function(){ try { return window[${JSON.stringify(g)}] === undefined; } catch(e){ return true; } })()`));
if (!missingTables.length) rep.ok('五张核心数据表在位', coreTables.join(' / '));
else rep.fail('有核心数据表没加载', missingTables.join(','));

// ---- ④ 四个入口直接调用 ----
console.log('\n--- 直接调用入口 ---');
const probe = (label, code) => {
  const r = w.eval(`(function(){ try { ${code}; return 'OK'; } catch(e){ return 'ERR: ' + (e && e.message || e); } })()`);
  console.log(String(label).padEnd(26), '→', r);
  return r;
};
const calls = [
  ['openManualModal(0)', 'openManualModal(0)'],
  ['openRowDiag(0)', 'openRowDiag(0)'],
  ['editWeaponSource()', 'editWeaponSource()'],
  ['editSetSource()', 'editSetSource()'],
];
for (const [label, code] of calls) {
  const r = probe(label, code);
  if (String(r).startsWith('OK')) rep.ok(`入口 ${label} 调用不抛错`);
  else rep.fail(`入口 ${label} 调用抛错`, String(r));
}
const alerts = w.eval('JSON.stringify(window.__ALERTS || [])');
if (alerts && alerts !== '[]') console.log('  期间弹出的 alert（已被桩记账）:', alerts);

// ---- ⑤ 弹窗元素（★ 旧脚本在这里查 `srcModal`，v?? 起编辑源数据走 openRecEditor → `#recModal`）----
console.log('\n--- 弹窗元素 ---');
for (const id of ['manualModal', 'rowDiagModal', 'recModal', 'srcHistModal', 'pieModal']) {
  const el = d.getElementById(id);
  console.log(' ', id.padEnd(14), el ? `存在 class="${el.className}"` : '不存在');
  if (!el) rep.fail(`弹窗 #${id} 不存在`);
}

// ---- ⑥ 轴表 ----
console.log('\n--- 轴行按钮 ---');
const body = d.getElementById('axisBody');
const h = body ? body.innerHTML : '';
console.log('  axisBody 长度:', h.length, '｜ <tr> 数:', (h.match(/<tr/g) || []).length);
console.log('  含 openManualModal:', h.includes('openManualModal'), '｜ 含 openRowDiag:', h.includes('openRowDiag'));
console.log('  .diag-btn 数:', d.querySelectorAll('#axisBody .diag-btn').length);
if ((h.match(/<tr/g) || []).length > 0) rep.ok('轴表有行', `${(h.match(/<tr/g) || []).length} 行`);
else rep.fail('轴表是空的', 'axisBody 里没有 <tr>');

const kpi = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
console.log('\n[KPI] LAST_RES.cum =', kpi, '｜ KPI 卡数:', d.querySelectorAll('#kpiArea .kpi').length);
if (typeof kpi === 'number' && isFinite(kpi) && kpi > 0) rep.ok('预设方案算得出正数 KPI', String(kpi));
else rep.fail('KPI 不可用', String(kpi));

// ---- ⑦ 用 file:// 再装一遍（= 用户双击打开那条路径）----
// jsdom 下 file:// 是 opaque origin：`localStorage` 一律抛 SecurityError（真实浏览器允许，
// 这条差异不是页面缺陷）。这里只要求「装载不崩 + 算得出同一个 KPI」，读不到档是预期的。
const cFile = await bootDom({ url: htmlFileUrl() });
const hFile = pageHealth(cFile);
const kpiFile = cFile.w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
console.log('\n[file:// 装载] 无异常:', hFile.ok, '｜ KPI =', kpiFile, '｜ 内联', cFile.built.inlined.length, '个');
if (hFile.ok) rep.ok('file:// 源下页面也装得起来（双击打开那条路径不崩）');
else rep.fail('file:// 源下装载有异常', JSON.stringify([hFile.jsdomErrors, hFile.windowErrors]).slice(0, 300));
if (kpiFile === kpi) rep.ok('file:// 与 http 源算出同一个 KPI', String(kpiFile));
else rep.fail('两种源下 KPI 不同', `${kpi} → ${kpiFile}`);
await cFile.close();

await ctx.close();
process.exit(rep.done());
