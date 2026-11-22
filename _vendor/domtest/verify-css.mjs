// ============================================================================
// _vendor\domtest\verify-css.mjs —— 弹窗样式验证：`.modal-mask` 的浮层三件套（v438 修）
//
// 守的是 2026-11-08 那个真事故：样式表里少了 `.modal-mask {` 选择器（v336 起就坏了），
// 弹窗既没有 `position:fixed` 也没有 `display:none` → 被当普通块堆在页面末尾，
// 用户看到的就是「点了没反应」。结构没坏、脚本没坏，**只有 CSS 坏** —— 这类问题
// `test-engine.mjs`（纯计算、无样式）永远抓不到，只能在这里抓。
//
// v438 修：路径自推导 + 数据清单现场解析（原来同 6 脚本一样硬写旧盘与旧清单）。
//
// ⚠ jsdom 的 CSS 引擎不实现新版 CSS（`inset`、部分 `var()`、`color-mix` 等会被丢掉并
//   报 "Could not parse CSS"），所以这里**只断言它能算出来的那几条**，其余如实打印。
//
// 跑法：node _vendor\domtest\verify-css.mjs
// ============================================================================

import { bootDom, makeReporter, ROOT } from './lib/domtest.mjs';

const MODALS = ['manualModal', 'rowDiagModal', 'recModal'];

const rep = makeReporter('verify-css');
console.log('=== domtest/verify-css：弹窗 CSS（fixed 浮层 + 默认隐藏 + .open 显形）===');
console.log('项目根:', ROOT);

const ctx = await bootDom();
const { w, d, cssErrors } = ctx;
console.log(`内联数据文件 ${ctx.built.inlined.length} 个 ｜ jsdom CSS 解析告警 ${cssErrors.length} 条`
  + (cssErrors.length ? '（前 3 条：\n    ' + cssErrors.slice(0, 3).join('\n    ') : ''));

for (const id of MODALS) {
  const el = d.getElementById(id);
  if (!el) { rep.fail(`#${id} 不存在`, '弹窗节点被删了或改了 id'); continue; }
  const cls0 = el.className;
  const cs = w.getComputedStyle(el);
  const closed = { display: cs.display, position: cs.position, zIndex: cs.zIndex };
  console.log(`\n#${id}  关闭时:`, JSON.stringify(closed), '| class:', cls0);

  el.classList.add('open');
  const cs2 = w.getComputedStyle(el);
  const opened = { display: cs2.display, position: cs2.position };
  console.log(`#${id}  打开后:`, JSON.stringify(opened));
  el.classList.remove('open');

  if (closed.position === 'fixed') rep.ok(`#${id} position:fixed`);
  else rep.fail(`#${id} position 不是 fixed`, `实得 ${closed.position}（→ 弹窗会占文档流，就是「点了没反应」那个症状）`);
  if (closed.display === 'none') rep.ok(`#${id} 默认 display:none`);
  else rep.fail(`#${id} 默认没隐藏`, `实得 ${closed.display}`);
  if (opened.display === 'flex') rep.ok(`#${id} 加 .open 后 display:flex`);
  else rep.fail(`#${id} 加 .open 后不是 flex`, `实得 ${opened.display}`);
}

// 类选择器本身在不在（防止「弹窗 id 都改了、样式还在但没人用」这种反向事故）
const sheetText = [...d.querySelectorAll('style')].map((s) => s.textContent || '').join('\n');
for (const sel of ['.modal-mask {', '.modal-mask.open {']) {
  if (sheetText.includes(sel)) rep.ok(`样式表里有 ${sel}`);
  else rep.fail(`样式表里缺 ${sel}`, 'html:14350 那段（2026-11-08 修的选择器）丢了 → 弹窗必坏');
}

await ctx.close();
process.exit(rep.done());
