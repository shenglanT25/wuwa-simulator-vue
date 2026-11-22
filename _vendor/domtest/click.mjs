// ============================================================================
// _vendor\domtest\click.mjs —— 真「点击」轴行与编辑入口，看弹窗开不开（v438 修）
//
// 出处：2026-11-08 那次「三个弹窗点不开」的复现脚本（根因 = 样式表里少了
// `.modal-mask {` 选择器，弹窗被当普通块堆在页尾，见 html:14350 的注释）。
// 本脚本是这套 DOM 回归里**唯一真走事件派发**的一支，所以 UI 改动后至少要跑它。
//
// v438 修：① 路径按脚本位置自推导（原来硬写 `C:/001STAR/鸣朝伤害模拟器2`，早失效）
//         ② 数据清单现场解析 html（原来硬写 8 个文件）
//         ③ 弹窗 id 校正：`editWeaponSource/editSetSource` 自 openRecEditor 起开的是
//            **#recModal**，旧脚本查的 `#srcModal` 已经不存在 → 永远误报「没打开」
//
// 跑法：node _vendor\domtest\click.mjs [html 路径（相对项目根也行）]
//
// ⚠ 本脚本的点击全部发生在**未经局部行更新的初始页面**上。原因见 smoke.mjs ⑦ 的注释：
//   jsdom 不会为 `<template>` 解析出的元素初始化内联事件属性，而 v436 的
//   `patchAxisRows()` 正是用 template 造新行 → 一旦先改过一格，patch 出来的行在
//   jsdom 里点不动（真浏览器实测有效，Edge 下 134/134 个 onclick 都是函数）。
//   ⇒ 「真点击」测初始页面，「patch 之后还能不能算」由 smoke.mjs 用函数直调复验。
// ============================================================================

import path from 'node:path';
import { bootDom, pageHealth, makeReporter, ROOT, waitFrames } from './lib/domtest.mjs';

const arg = process.argv[2];
const htmlPath = arg ? (path.isAbsolute(arg) ? arg : path.join(ROOT, arg)) : undefined;

const rep = makeReporter('click');
console.log('=== domtest/click：点击 → 弹窗状态 ===');
console.log('目标页面:', htmlPath || ROOT);

const ctx = await bootDom(htmlPath ? { htmlPath } : {});
const { w, d, built } = ctx;
console.log(`内联数据文件 ${built.inlined.length} 个（html 引用 ${built.dataScripts.length}）`);

const closeAll = () => {
  d.querySelectorAll('.modal-mask.open').forEach((m) => m.classList.remove('open'));
};
const openIds = () => [...d.querySelectorAll('.modal-mask.open')].map((x) => x.id);

/** 直接对已知元素点一下再看目标弹窗（比 CSS 选择器稳：⚙ 那格在同一 td 里是**第 3 个** span） */
const clickEl = (el, modalId, label) => {
  closeAll();
  if (!el) { rep.fail(`${label}：找不到元素`); return; }
  const m = d.getElementById(modalId);
  const before = m ? m.className : '(无此元素)';
  let err = null;
  try { el.click(); } catch (e) { err = String(e && e.message || e); }
  const after = m ? m.className : '(无此元素)';
  const opened = m ? /(^|\s)open(\s|$)/.test(after) : false;
  console.log(`${label} → ${before} => ${after}`, err ? `（点击抛错：${err}）` : '');
  if (opened) rep.ok(`${label} 打开了 #${modalId}`);
  else rep.fail(`${label} 没打开 #${modalId}`, err || `className 仍是 "${after}"`);
};

// ---- ① 轴行两个 .diag-btn：🔍 本行诊断 / ⚙ 手动开关 ----
const spans = [...d.querySelectorAll('#axisBody .diag-btn')];
console.log('\n[轴行按钮] .diag-btn 数量:', spans.length);
if (spans.length >= 2) {
  console.log('  第 1 个（🔍）onclick:', spans[0].getAttribute('onclick'));
  console.log('  第 2 个（⚙）onclick:', spans[1].getAttribute('onclick'));
} else {
  rep.fail('轴行 diag-btn 不足 2 个', `实际 ${spans.length} 个`);
}

console.log('\n点第一个 🔍（openRowDiag）');
clickEl(spans[0], 'rowDiagModal', '🔍 查看本行');
console.log('点同一行 ⚙（openManualModal）');
clickEl(spans[1], 'manualModal', '⚙ 手动开关');

// ---- ② 关得掉吗（打开后点遮罩自身应关闭：onclick="if(event.target===this)..."）----
closeAll();
await waitFrames(w, 1);
if (openIds().length === 0) rep.ok('弹窗可关闭（remove("open") 生效）');
else rep.fail('关不掉，仍有 .open', openIds().join(','));

// ---- ③ 「编辑源数据」类按钮 → #recModal ----
console.log('\n[编辑源数据入口]');
const srcBtns = [...d.querySelectorAll(
  '[onclick*="editWeaponSource"],[onclick*="editSetSource"],[onclick*="editFirstEchoSource"],[onclick*="editEchoSource"],[onclick*="editSkill"]'
)];
console.log('  命中按钮数:', srcBtns.length, srcBtns.slice(0, 4).map((b) => b.getAttribute('onclick')));
if (srcBtns.length === 0) {
  rep.fail('页面上找不到任何「编辑源数据」按钮', '选择器或 onclick 名字变了，请同步本脚本');
} else {
  for (const btn of srcBtns.slice(0, 3)) {
    const onclick = btn.getAttribute('onclick') || '';
    const fn = (onclick.match(/(\w+)\(/) || [])[1] || '?';
    closeAll();
    let err = null;
    try { btn.click(); } catch (e) { err = String(e && e.message || e); }
    await waitFrames(w, 1);
    const opened = openIds();
    console.log(`  ${fn}() 点击 → 打开:`, opened.length ? opened.join(',') : '(无)', err ? `抛错: ${err}` : '');
    if (err) rep.fail(`${fn}() 点击抛错`, err);
    else if (opened.length) rep.ok(`${fn}() 打开了弹窗`, opened.join(','));
    else {
      const alerts = w.eval('JSON.stringify(window.__ALERTS || [])');
      rep.fail(`${fn}() 点了没开弹窗`, '同期 alert: ' + alerts);
    }
  }
  closeAll();
}

// ---- ④ 轴行的技能编辑 ✎（withstate2 也查这条，这里先看按钮在不在）----
const editBtn = d.querySelector('#axisBody button[onclick*="openAxisSkillEditor"]');
console.log('\n[✎ 轴行技能编辑] 找到:', !!editBtn, editBtn ? editBtn.getAttribute('onclick') : '');
if (editBtn) {
  closeAll();
  try { editBtn.click(); } catch (e) { rep.fail('✎ 点击抛错', String(e && e.message || e)); }
  await waitFrames(w, 1);
  const opened = openIds();
  console.log('  点击后打开:', opened.length ? opened.join(',') : '(无)');
  if (opened.length) rep.ok('✎ 打开弹窗', opened.join(','));
  else rep.fail('✎ 点了没开弹窗');
  closeAll();
}

// ---- ⑤ 全过程不能冒出未捕获异常 ----
const health = pageHealth(ctx);
console.log('\n[异常] jsdom:', health.jsdomErrors.length, '｜ window:', health.windowErrors.length, '｜ #__errBox:', health.errBoxText || (health.errBoxPresent ? '(空盒)' : '(无此元素)'));
if (health.ok) rep.ok('全程无未捕获异常'); else rep.fail('有未捕获异常', JSON.stringify([health.jsdomErrors, health.windowErrors]));

await ctx.close();
process.exit(rep.done());
