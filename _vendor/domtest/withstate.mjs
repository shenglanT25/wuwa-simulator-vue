// ============================================================================
// _vendor\domtest\withstate.mjs —— 带「真实存档」启动，再点入口（v438 修）
//
// 出处：用户报「弹窗点不开」时的一条分歧线 —— 空档启动正常、**带 localStorage 存档**
// 启动才坏（存档里的旧轴 / 旧 TARGET_CFG 走的是另一条初始化分支）。所以这支脚本走
// 「第一遍空档 → saveState(true) 生成档 → 第二遍带档重启 → 查状态 + 点入口」。
// 现在它同时是 **存档兼容回归**：v436 那种「不动 SAVE_VER 但改了渲染时机」的改动，
// 就要靠这支确认「旧档打开还是同一份状态、同一个 KPI」。
//
// ⚠ 用 `saveState(true)` 而不是 `saveNow()`：后者带 `alert()`（jsdom 里被桩记账，
//   真浏览器 CDP 下会把通道挂住）；`saveState` 有 600ms 节流，参数 true = 立即写。
//
// v438 修：路径自推导 + 数据清单现场解析。
// 跑法：node _vendor\domtest\withstate.mjs
// ============================================================================

import { bootDom, makeStorage, makeReporter, ROOT, waitFrames } from './lib/domtest.mjs';

const KEY = 'ww_sim_state_v1';
const rep = makeReporter('withstate');
console.log('=== domtest/withstate：空档 → 存档 → 带档重启 ===');
console.log('项目根:', ROOT);

// ---- 第一遍：空档启动，取基线状态与 KPI，然后落一档 ----
const c1 = await bootDom();
const kpi1 = c1.w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
const rows1 = c1.w.eval('(typeof axisState !== "undefined" && axisState) ? axisState.length : -1');
console.log(`\n[空档] 内联数据 ${c1.built.inlined.length} 个 ｜ 轴 ${rows1} 行 ｜ KPI ${kpi1}`);
c1.w.eval('try { saveState(true); } catch(e) { window.__saveErr = String(e); }');
await waitFrames(c1.w, 1);
const savedRaw = c1.w.eval(`(function(){ try { return localStorage.getItem(${JSON.stringify(KEY)}); } catch(e){ return null; } })()`);
const saveErr = c1.w.eval('window.__saveErr || null');
if (saveErr) rep.fail('saveState(true) 抛错', String(saveErr));
if (typeof savedRaw !== 'string' || !savedRaw.length) {
  rep.fail('没生成存档', `localStorage["${KEY}"] = ${String(savedRaw)}`);
  await c1.close();
  process.exit(rep.done());
}
const saved = c1.w.eval('JSON.stringify(Object.keys(localStorage)).slice(0,400)');
console.log('[空档] 落盘键:', saved);
console.log(`[空档] 存档 ${savedRaw.length} 字符`);
rep.ok('空档启动能生成存档', `${savedRaw.length} 字符`);
await c1.close();

// ---- 第二遍：带档启动 ----
const storage = makeStorage({ [KEY]: savedRaw });
const c2 = await bootDom({ storage });
const { w, d } = c2;

const kpi2 = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
const rows2 = w.eval('(typeof axisState !== "undefined" && axisState) ? axisState.length : -1');
const target = w.eval('JSON.stringify(typeof TARGET_CFG !== "undefined" ? TARGET_CFG : null)');
const trHtml = (d.getElementById('axisBody')?.innerHTML.match(/<tr/g) || []).length;
const btns = d.querySelectorAll('#axisBody .diag-btn').length;

console.log('\n[带档] 轴 axisState 行数 =', rows2, '｜ axisBody <tr> 数 =', trHtml, '｜ .diag-btn 数 =', btns);
console.log('[带档] KPI =', kpi2);
console.log('[带档] TARGET_CFG =', String(target).slice(0, 200));

if (rows1 === rows2) rep.ok('带档重启后轴行数不变', `${rows2} 行`);
else rep.fail('带档重启后轴行数变了', `${rows1} → ${rows2}`);
if (kpi1 === kpi2) rep.ok('带档重启后 KPI 逐位相同', String(kpi2));
else rep.fail('带档重启后 KPI 漂移', `${kpi1} → ${kpi2}`);
if (trHtml === rows2) rep.ok('DOM 行数与状态一致', `${trHtml}`);
else rep.fail('DOM 与 axisState 不一致', `<tr> ${trHtml} ／ axisState ${rows2}`);

// ---- 带档后再点两个入口（当年出问题的是这一条路径）----
const spans = [...d.querySelectorAll('#axisBody .diag-btn')];
const clickCheck = (el, id, label) => {
  d.querySelectorAll('.modal-mask.open').forEach((m) => m.classList.remove('open'));
  if (!el) { rep.fail(`${label}：没有可点元素`); return; }
  el.click();
  const m = d.getElementById(id);
  const after = m ? m.className : '(无此元素)';
  const ok = m && /(^|\s)open(\s|$)/.test(after);
  console.log(`${label} => ${after}`, ok ? '✅' : '❌');
  if (ok) rep.ok(`${label} 打开 #${id}`); else rep.fail(`${label} 没打开 #${id}`);
};
console.log('\n[带档] 点入口:');
clickCheck(spans[0], 'rowDiagModal', '🔍 查看本行');
clickCheck(spans[1], 'manualModal', '⚙ 手动开关');

const errBox = d.getElementById('__errBox');
console.log('\n[带档] #__errBox:', errBox ? JSON.stringify((errBox.textContent || '').slice(0, 200)) : '(无此元素)');
console.log('[带档] 未捕获异常:', c2.errors.length + c2.pageErrors.length ? [...c2.errors, ...c2.pageErrors].slice(0, 4) : '（无）');
if (!(c2.errors.length + c2.pageErrors.length)) rep.ok('带档启动全程无异常');

await c2.close();
process.exit(rep.done());
