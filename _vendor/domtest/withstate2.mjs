// ============================================================================
// _vendor\domtest\withstate2.mjs —— 带存档重启 + **原样写回逐字相同** + ✎ 编辑器（v438 修）
//
// 与 withstate.mjs 的分工（两支都要，别合并）：
//   · withstate.mjs  = 带档**读**进来状态对不对（行数 / KPI / 入口可点）
//   · withstate2.mjs = 带档读进来后**再存一次**，档必须一字不差（= 加载→写回不漂移），
//                      外加轴行的 ✎ 技能编辑器这条更深的入口（它要读 SKILLS_DB 建表单）
// 「原样写回逐字相同」是 v436 存档兼容判据的廉价版：不需要跨版本造档，只证明
// **当前版本自己**不吞字段、不改键序；跨版本的档由人拿 `_backup\` 里的旧档手工喂。
//
// v438 修：路径自推导 + 数据清单现场解析。
// 跑法：node _vendor\domtest\withstate2.mjs
// ============================================================================

import { bootDom, makeStorage, makeReporter, ROOT, waitFrames } from './lib/domtest.mjs';

const KEY = 'ww_sim_state_v1';
const rep = makeReporter('withstate2');
console.log('=== domtest/withstate2：带档重启 → 原样写回 → ✎ 编辑器 ===');
console.log('项目根:', ROOT);

/** FNV-1a 32 位（项目里探针惯例用这个短指纹，比较时不用贴整串） */
const fnv32 = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

// ---- 第一遍：生成一份档 ----
const c1 = await bootDom();
c1.w.eval('try { saveState(true); } catch(e) { window.__saveErr = String(e); }');
await waitFrames(c1.w, 1);
const raw1 = c1.w.eval(`localStorage.getItem(${JSON.stringify(KEY)})`);
if (typeof raw1 !== 'string' || !raw1.length) {
  rep.fail('第一遍没能生成存档', String(raw1));
  await c1.close();
  process.exit(rep.done());
}
console.log(`\n[第一遍] 存档 ${raw1.length} 字符 ｜ FNV32 ${fnv32(raw1)} ｜ KPI ${c1.w.eval('(typeof LAST_RES!=="undefined"&&LAST_RES)?LAST_RES.cum:null')}`);
await c1.close();

// ---- 第二遍：带档启动 → 立刻原样再存一次 ----
const storage = makeStorage({ [KEY]: raw1 });
const c2 = await bootDom({ storage });
const { w, d } = c2;
const kpi2 = w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
console.log(`[第二遍·带档] KPI ${kpi2} ｜ 轴 ${w.eval('(typeof axisState!=="undefined"&&axisState)?axisState.length:-1')} 行`);

w.eval('try { saveState(true); } catch(e) { window.__saveErr2 = String(e); }');
await waitFrames(w, 1);
const raw2 = w.eval(`localStorage.getItem(${JSON.stringify(KEY)})`);
console.log(`[第二遍·重存] 存档 ${String(raw2).length} 字符 ｜ FNV${typeof raw2 === 'string' ? '32 ' + fnv32(raw2) : '?'}`);

/**
 * 存档第一层有个 `ts`（写档时间戳），它**本来就该变**（v436 那批比档时也是「去掉 ts 后」比）。
 * 所以判据 = 去掉 ts 之后逐字相同；两版 FNV 不同但去 ts 后相同 → 通过。
 */
const stripTs = (s) => {
  try { const o = JSON.parse(s); delete o.ts; return JSON.stringify(o); } catch (e) { return null; }
};
const b1 = stripTs(raw1), b2 = typeof raw2 === 'string' ? stripTs(raw2) : null;
if (b1 === null) {
  rep.fail('存档不是合法 JSON，无法比较', `前 80 字符：${String(raw1).slice(0, 80)}`);
} else if (typeof raw2 !== 'string') {
  rep.fail('第二遍没能写出存档', String(raw2) + ' / err=' + w.eval('window.__saveErr2 || ""'));
} else if (b2 === b1) {
  rep.ok('带档重启后原样写回 = 逐字相同（除 ts 时间戳外不吞字段、不改键序）',
    `去 ts 后 ${b1.length} 字符 ｜ 含 ts ${raw1.length}/${raw2.length} 字符 ｜ ts ${JSON.parse(raw1).ts} → ${JSON.parse(raw2).ts}`);
} else {
  const o1 = JSON.parse(raw1), o2 = JSON.parse(raw2);
  const keys1 = Object.keys(o1), keys2 = Object.keys(o2);
  const lost = keys1.filter((k) => !keys2.includes(k));
  const added = keys2.filter((k) => !keys1.includes(k));
  const changed = keys1.filter((k) => k !== 'ts' && JSON.stringify(o1[k]) !== JSON.stringify(o2[k]));
  rep.fail('重存的档与读进来的档不一致',
    `丢失键 ${lost.join(',') || '(无)'} ｜ 新增键 ${added.join(',') || '(无)'} ｜ 内容变化的键 ${changed.join(',') || '(无)'}`
    + (changed.length ? `｜首个变化键 ${changed[0]} 读入=${String(JSON.stringify(o1[changed[0]])).slice(0, 120)} 重存=${String(JSON.stringify(o2[changed[0]])).slice(0, 120)}` : ''));
}

// ---- ✎ 轴行技能编辑器（旧脚本查 `openAxisSkillEditor`；先探它在不在）----
console.log('\n[✎ 轴行技能编辑]');
const has = w.eval('typeof openAxisSkillEditor');
console.log('  全局 openAxisSkillEditor 类型:', has);
const editBtn = d.querySelector('#axisBody button[onclick*="openAxisSkillEditor"]');
console.log('  轴表里的 ✎ 按钮:', !!editBtn, editBtn ? editBtn.getAttribute('onclick') : '');
if (editBtn) {
  d.querySelectorAll('.modal-mask.open').forEach((m) => m.classList.remove('open'));
  try { editBtn.click(); } catch (e) { rep.fail('✎ 点击抛错', String(e && e.message || e)); }
  await waitFrames(w, 1);
  const opened = [...d.querySelectorAll('.modal-mask.open')].map((x) => x.id);
  console.log('  点击后打开:', opened.length ? opened.join(',') : '(无)');
  if (opened.length) rep.ok('✎ 打开编辑器', opened.join(','));
  else rep.fail('✎ 点了没开', 'alert: ' + w.eval('JSON.stringify(window.__ALERTS||[])'));
} else if (has === 'function') {
  // 按钮不在（v436 之后轴表可能收进别的容器/改了 onclick 写法），直接调函数验证功能本身
  const r = w.eval('(function(){ try { openAxisSkillEditor(0); return "OK"; } catch(e){ return "ERR: " + (e && e.message || e); } })()');
  console.log('  按钮没找到 → 直接调用 openAxisSkillEditor(0)：', r);
  const opened = [...d.querySelectorAll('.modal-mask.open')].map((x) => x.id);
  console.log('  调用后打开:', opened.length ? opened.join(',') : '(无)');
  if (String(r).startsWith('OK') && opened.length) rep.ok('openAxisSkillEditor(0) 可用（但轴表里找不到 ✎ 按钮，选择器待更新）', opened.join(','));
  else rep.fail('✎ 编辑器不可用', `${r} / 打开 ${opened.join(',') || '(无)'}`);
} else {
  rep.info('轴表里既没有 ✎ 按钮也没有 openAxisSkillEditor 函数 —— 该入口已改名或删除，请更新本脚本');
}

// ---- 带档下三个弹窗入口全过一遍 ----
console.log('\n[带档·入口点击]');
const spans = [...d.querySelectorAll('#axisBody .diag-btn')];
const clickCheck = (el, id, label) => {
  d.querySelectorAll('.modal-mask.open').forEach((m) => m.classList.remove('open'));
  if (!el) { rep.fail(`${label}：没有可点元素`); return; }
  el.click();
  const m = d.getElementById(id);
  const ok = m && /(^|\s)open(\s|$)/.test(m.className);
  console.log(`  ${label} => ${m ? m.className : '(无此元素)'}`, ok ? '✅' : '❌');
  if (ok) rep.ok(`${label} 打开 #${id}`); else rep.fail(`${label} 没打开 #${id}`);
};
clickCheck(spans[0], 'rowDiagModal', '🔍 查看本行');
clickCheck(spans[1], 'manualModal', '⚙ 手动开关');

console.log('\n[异常]', (c2.errors.length + c2.pageErrors.length) ? [...c2.errors, ...c2.pageErrors].slice(0, 4) : '（无）');
if (!(c2.errors.length + c2.pageErrors.length)) rep.ok('全程无未捕获异常');

await c2.close();
process.exit(rep.done());
