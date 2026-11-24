// ============================================================================
// _vendor\domtest\lib\domtest.mjs —— DOM 级回归的共享底座（v438 建立）
//
// 为什么要有这个文件：本目录原来 6 个脚本各自复制了一份「读 html → 换 echarts 桩
// → 内联 data/*.js → new JSDOM」的代码，并且各自硬写了 **项目根**（`C:/001STAR/鸣朝
// 伤害模拟器2`，停用的旧盘 + 2026-11-21 已改名的旧目录名）与 **数据文件清单**（旧的
// 8 个 .js）。结果 2026-11-08 搬家 + v434 echarts 本地化 + v416/v421 数据表搬迁
// 三次变动累积下来，这套回归**一行都跑不起来**，近几批 UI 改动只能靠临时探针自证。
//
// 三条设计约束（以后改这里请一起守住）：
//  1. **路径自推导**：和 `_scripts\` 2026-11-08 那批同一手法
//     （`path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')`；本文件在
//     `lib\` 里所以往上**两级**）。**本目录不许再出现任何绝对盘符** —— 判据：
//     `node check-paths.mjs`（或 grep `[A-Za-z]:[\\/]` 应只剩注释里的历史说明）。
//  2. **数据清单以 html 为唯一事实源**：要内联哪些 `data\*.js`、按什么顺序，
//     一律从 html 里的 `<script src="data/…">` 现场解析（parseDataScripts）。
//     ⚠ 这里有个真踩过的坑：**清单读 `data\_manifest.js` 是不够的** —— manifest 曾
//     漏登记 `角色-官方面板.js`（v416 就把该文件写进引擎的 `DATA_FILES` 了）。任何
//     「按某份清单加载」的写法都会跟着漏，所以运行期只认 html。漂移由
//     `check-data-list.mjs` 机器校验兜（已接进 smoke.mjs 的第一步）。
//  3. **echarts 打桩 + 记账**：桩把每次 `init` / `setOption` 记到
//     `window.__ECH_INITS` / `window.__ECH_SETS`，这样 jsdom 里也能断言「曲线到底
//     画了没有、画了几个点」——v435（累计曲线时效）当年只能靠真浏览器临时探针，
//     就是缺这个口子。
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import jsdomPkg from 'jsdom';

const { JSDOM, VirtualConsole } = jsdomPkg;

/** 项目根：本文件在 `<ROOT>\_vendor\domtest\lib\` → 往上三级 */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const HTML_PATH = path.join(ROOT, '鸣潮伤害模拟器.html');
export const DATA_DIR = path.join(ROOT, 'data');
export const MANIFEST_PATH = path.join(DATA_DIR, '_manifest.js');

/** 页面自己的 file:// 地址（与双击打开一致：`location.protocol === "file:"`） */
export const htmlFileUrl = () => pathToFileURL(HTML_PATH).href;

/**
 * ⚠ 默认装载地址用 `https://local.test/`，**不是 file://**。
 * 原因（v438 实跑踩到，README 里也记了）：**jsdom 把 `file://` 当 opaque origin，
 * 任何 `localStorage` 访问都会抛 `SecurityError`**，而页面 `loadState()` 里那句
 * `localStorage.getItem(SAVE_KEY)` 没有包 try → 异常直接冒出 Node 进程，脚本以
 * `DOMException {}` 收场（真实浏览器在 file:// 下是允许 localStorage 的，这条属
 * jsdom 与浏览器的已知差异，不是页面缺陷）。
 * 要专门验「双击打开时页面行为」的场合，显式传 `{ url: htmlFileUrl() }`，但那种
 * 情况下别指望读写到档。
 */
export const APP_URL = 'https://local.test/';

/** jsdom 用的 ECharts 桩：API 覆盖页面实际用到的那一小撮（init / setOption / resize / graphic.LinearGradient） */
export const ECHARTS_STUB =
  'window.echarts={' +
  'init:function(el){var inst={__el:el,' +
  'setOption:function(o){(window.__ECH_SETS=window.__ECH_SETS||[]).push({id:el&&el.id,opt:o});},' +
  'resize:function(){},dispose:function(){},on:function(){},off:function(){},' +
  'clear:function(){},showLoading:function(){},hideLoading:function(){},' +
  'getOption:function(){return {};},getWidth:function(){return 800;},getHeight:function(){return 300;},' +
  'getDom:function(){return el;},dispatchAction:function(){}};' +
  '(window.__ECH_INITS=window.__ECH_INITS||[]).push(el&&el.id);return inst;},' +
  'graphic:{LinearGradient:function(){},RadialGradient:function(){}},' +
  'color:{lerp:function(){return "#fff";}},registerTheme:function(){}};';

// 匹配任意一个 echarts 外链：v434 之前是 CDN，v434 起是 `data/vendor/echarts.min.js`（带 defer/onload）
const RE_ECHARTS_TAG = /<script[^>]*\bsrc=["'][^"']*echarts[^"']*\.js["'][^>]*>\s*<\/script>/i;
// 匹配数据文件外链（`<script src="data/xxx.js"></script>`，属性顺序/引号风格都容忍）。
// ★ 只收 `data\` **顶层**的 .js（文件名里不含斜杠）：`data/vendor/echarts.min.js` 这类
//   第三方资源走上面的 ECHARTS_STUB 桩通路，不进数据清单，否则对账会把它当数据表误报。
const RE_DATA_TAG = /<script[^>]*\bsrc=["']data\/([^"'\\/]+\.js)["'][^>]*>\s*<\/script>/gi;

/**
 * 从 html 里解析「页面真正会加载的 data/*.js」清单（按出现顺序）。
 * 这是运行期的唯一事实源：domtest 内联它、check-data-list.mjs 拿它对账。
 */
export function parseDataScripts(htmlText) {
  const out = [];
  const re = new RegExp(RE_DATA_TAG.source, 'gi');
  let m;
  while ((m = re.exec(htmlText))) out.push(m[1]);
  return out;
}

/**
 * 从 html 里解析引擎的 `const DATA_FILES = { … }` 键清单（P9「保存源数据」的写回依据）。
 * 只做「有哪些文件名」的对账用，不执行 vars()。
 */
export function parseEngineDataFiles(htmlText) {
  const start = htmlText.indexOf('const DATA_FILES = {');
  // ★ v502：原来用 `const HIST_PREFIX` 当**结束锚点**，而 `HIST_PREFIX`/`histKey`/`getHistory`/`pushHistory`
  //   这套 per-file 历史在 v502 清死代码时被物理删除（活的编辑历史走 `BUNDLE_KEY`/`pushBundleHistory`）
  //   ⇒ 锚点失效、本解析器抛错（domtest check-data-list 红）。改成**结构锚点**：块结束的那个 `};`
  //   （缩进 4 空格的顶格收尾，与块内各条目 `},` 不同）。不再依赖任何常量名。
  const end = htmlText.indexOf('\n    };', start);
  if (start < 0 || end < 0 || end <= start) {
    throw new Error('在 html 里读不到 `const DATA_FILES = { … }` 区块（引擎段结构变了？请同步本解析器）');
  }
  const block = htmlText.slice(start, end);
  const names = [];
  const re = /^\s*"([^"]+\.js)":\s*\{/gm;
  let m;
  while ((m = re.exec(block))) names.push(m[1]);
  return { names, block };
}

/** 读 `data\_manifest.js` 的 DATA_MANIFEST.files（在一次性 vm 沙箱里执行，不污染本进程） */
export function readManifest() {
  const code = fs.readFileSync(MANIFEST_PATH, 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: MANIFEST_PATH });
  const dm = sandbox.window.DATA_MANIFEST;
  if (!dm || !Array.isArray(dm.files)) throw new Error('data\\_manifest.js 里没有 window.DATA_MANIFEST.files');
  return dm;
}

/** 磁盘上真实的 data/*.js（不含子目录，如 data\vendor\） */
export function listDataDir() {
  return fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.js')).sort();
}

/**
 * 组装「可直接喂给 jsdom 的整页文本」：echarts 换桩 + data/*.js 按 html 清单内联。
 * 返回 { html, inlined, missing, dataScripts }，让调用方能断言「真的内联齐了」。
 */
export function buildHtml(htmlPath = HTML_PATH) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  const dataScripts = parseDataScripts(html);

  if (RE_ECHARTS_TAG.test(html)) {
    html = html.replace(RE_ECHARTS_TAG, () => '<script>' + ECHARTS_STUB + '</script>');
  } else if (!/window\.echarts=/.test(html)) {
    // 既没有外链也没有桩：页面会走 `typeof echarts === "undefined"` 降级，图表段全不执行
    console.log('⚠ 没匹配到 echarts 外链，也没看到桩（图表段可能被跳过，__ECH_SETS 会是空）');
  }

  const inlined = [];
  const missing = [];
  html = html.replace(new RegExp(RE_DATA_TAG.source, 'gi'), (tag, file) => {
    // 数据目录**固定按项目根**算，不跟随 html 所在目录 —— structure.mjs 要拿
    // `_backup\` 里的历史 html 与当前 html 对比，两者都该读同一份 data\（否则历史页
    // 会去 `_backup\data\` 找文件，全表 missing）
    const p = path.join(DATA_DIR, file);
    if (!fs.existsSync(p)) { missing.push(file); return tag; }
    let code = fs.readFileSync(p, 'utf8');
    // 内联前最后一道保险：数据文件里出现 </script 会把内联脚本截断成两段（静默少加载后面的表）
    if (/<\/script/i.test(code)) throw new Error(`data/${file} 里含 "</script"，内联会截断脚本，请改走外链`);
    inlined.push(file);
    return '<script>\n' + code + '\n</script>';
  });

  return { html, inlined, missing, dataScripts };
}

/** localStorage 的内存替身（withstate*.mjs 用它做「先存一档、再带档重启」） */
export function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
    dump: () => Object.fromEntries(map),
  };
}

/** 等 n 帧（jsdom pretendToBeVisual 提供真 rAF）——v436 的 UI 合帧排期靠它落地 */
export function waitFrames(win, n = 2) {
  return new Promise((res) => {
    let i = 0;
    const step = () => (++i >= n ? res() : win.requestAnimationFrame(step));
    if (typeof win.requestAnimationFrame !== 'function') return res();
    win.requestAnimationFrame(step);
  });
}

/**
 * 装载页面并等它稳定。
 * opts: { htmlPath, url, storage, waitMs, frames }
 * 返回 { dom, w, d, notes, errors, pageErrors, built, close }
 */
export async function bootDom(opts = {}) {
  const { htmlPath = HTML_PATH, url = APP_URL, storage = null, waitMs = 8000, frames = 3 } = opts;
  const built = buildHtml(htmlPath);

  const errors = [];
  const pageErrors = [];
  const vc = new VirtualConsole();
  // jsdom 把「CSS 解析不了」这类也走 jsdomError，verify-css.mjs 靠它取 CSS 错误
  vc.on('jsdomError', (e) => errors.push('jsdomError: ' + (e && e.message || e)));
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  vc.on('warn', () => {});          // 屏蔽噪音，只留真错误
  vc.on('log', () => {});

  const dom = new JSDOM(built.html, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,      // 给真 requestAnimationFrame（v436 合帧的前提）
    virtualConsole: vc,
    beforeParse(win) {
      try { win.eval('window.__ECH_INITS=[];window.__ECH_SETS=[];'); } catch (e) { /* 桩初始化失败不该拦住装载 */ }
      // 拦掉三个模态对话框：jsdom 里它们会抛 "Not implemented"（污染错误统计、
      // 真浏览器里还会挂住 CDP 通道，见 26 号 §4.42 顺手登记的坑），改成记账
      win.alert = (m) => { (win.__ALERTS = win.__ALERTS || []).push(String(m)); };
      win.confirm = (m) => { (win.__CONFIRMS = win.__CONFIRMS || []).push(String(m)); return true; };
      win.prompt = (t, d) => { (win.__PROMPTS = win.__PROMPTS || []).push(String(t)); return d === undefined ? '' : d; };
      if (storage) {
        Object.defineProperty(win, 'localStorage', { value: storage, configurable: true });
      }
      win.addEventListener('error', (e) => pageErrors.push('window.error: ' + (e && (e.message || e))));
    },
  });

  await new Promise((res) => {
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); res(); } };
    const timer = setTimeout(finish, waitMs);
    if (dom.window.document.readyState === 'complete') finish();
    else dom.window.addEventListener('load', finish);
  });
  await waitFrames(dom.window, frames);

  return {
    dom,
    w: dom.window,
    d: dom.window.document,
    errors,
    cssErrors: errors.filter((x) => /Could not parse CSS/i.test(x)),
    pageErrors,
    built,
    async close() {
      try { dom.window.close(); } catch (e) { /* 已关闭 */ }
    },
  };
}

/** 页面运行时异常汇总：`#__errBox`（html 自带的错误盒）+ jsdom/窗口级错误 */
export function pageHealth(ctx) {
  const box = ctx.d.getElementById('__errBox');
  const boxText = box ? (box.textContent || '').trim() : null;
  // jsdom 的 CSS 解析器不认较新语法，会稳定报 "Could not parse CSS" —— 那是**渲染**
  // 问题不是**脚本**问题，CSS 那条由 verify-css.mjs 专管，这里不计入健康度
  const jsOnly = ctx.errors.filter((x) => !/Could not parse CSS/i.test(x));
  return {
    errBoxPresent: !!box,
    errBoxText: boxText,
    jsdomErrors: jsOnly.slice(0, 8),
    windowErrors: ctx.pageErrors.slice(0, 8),
    ok: !jsOnly.length && !ctx.pageErrors.length && (!box || !boxText),
  };
}

/** 打开页面的某个方案并重算（等一帧让 v436 的合帧排期落地） */
export async function loadPlanAndRecalc(ctx, planId) {
  const { w } = ctx;
  const r = w.eval(`(function(){ try { applyPlan(${JSON.stringify(planId)}); return 'OK'; } catch(e){ return 'ERR: ' + (e && e.message || e); } })()`);
  await waitFrames(w, 2);
  try { w.eval('try { recalc(); } catch(e) { window.__recalcErr = String(e); }'); } catch (e) { /* 忽略 */ }
  await waitFrames(w, 2);
  return r;
}

/** KPI：`LAST_RES.cum`（引擎结算总额），拿不到返回 null */
export function readKpi(ctx) {
  try {
    const v = ctx.w.eval('(typeof LAST_RES !== "undefined" && LAST_RES) ? LAST_RES.cum : null');
    return v === undefined ? null : v;
  } catch (e) { return null; }
}

/** 在页面上下文里安全求值：抛错时返回 { __err: message }，不中断脚本 */
export function evalSafe(ctx, expr) {
  try {
    return ctx.w.eval('(function(){ try { return (' + expr + '); } catch(e){ return { __err: String(e && e.message || e) }; } })()');
  } catch (e) {
    return { __err: String(e && e.message || e) };
  }
}

/**
 * 统一风格的断言累加器：每个脚本结尾 `process.exit(rep.done())` —— 0 = 全过，1 = 有失败。
 * 六个脚本的输出都用这个，回归时才能一眼扫红。
 */
export function makeReporter(name) {
  const rows = [];
  return {
    ok(label, detail) { rows.push({ label, pass: true }); console.log('  ✅ ' + label + (detail ? '  — ' + detail : '')); },
    fail(label, detail) { rows.push({ label, pass: false }); console.log('  ❌ ' + label + (detail ? '  — ' + detail : '')); },
    info(label) { console.log('  · ' + label); },
    get count() { return rows.length; },
    done() {
      const bad = rows.filter((r) => !r.pass).length;
      console.log(`\n[${name}] 断言 ${rows.length} 项：通过 ${rows.length - bad} ／ 失败 ${bad}`);
      console.log(bad ? `[${name}] RESULT: FAIL` : `[${name}] RESULT: PASS`);
      return bad ? 1 : 0;
    },
  };
}

/**
 * 开弹窗并回报状态。返回 { found, opened, id, classNameBefore, classNameAfter, err }
 */
export function clickAndCheckModal(ctx, selector, modalId) {
  const { d } = ctx;
  const el = d.querySelector(selector);
  if (!el) return { found: false, opened: false, modalId };
  const m = d.getElementById(modalId);
  const before = m ? m.className : '(无此元素)';
  let err = null;
  try { el.click(); } catch (e) { err = String(e && e.message || e); }
  const after = m ? m.className : '(无此元素)';
  return {
    found: true, opened: /(^|\s)open(\s|$)/.test(after), modalId,
    classNameBefore: before, classNameAfter: after, err,
    text: m ? (m.textContent || '').replace(/\s+/g, ' ').slice(0, 60) : null,
  };
}

// ---------------------------------------------------------------------------
// 数据清单对账（check-data-list.mjs 与 smoke.mjs 共用这一份实现）
// ---------------------------------------------------------------------------

/**
 * 已知缺口白名单：**当前已知、但修复动作在本目录边界之外**（要动 html）的项。
 * 规则：命中白名单 → 降级成 WARN（不挡退出码）；不命中的同类问题 → HARD（退出码 1）。
 * 白名单里的项一旦不再复现，本函数会反过来提示「可以撤销这条例外」，防止例外清单发霉。
 *
 * ★ v439：**清空**。原先唯一一条 `DATA_FILES_WITHOUT_SCRIPT_TAG`（`角色-官方面板.js` 登记在清单里、
 *   html 不 `<script src>` 它 → 「保存源数据」把这张 90 级权威面板写成 51 字符空壳且不报错）已由
 *   数字助理排期修掉：走的是**出路②「从 `DATA_FILES` 摘掉」**（实测定性 = 页面 0 个运行时读者，
 *   读者全在 `_scripts\` 侧按路径读文件），并在引擎里加了 `serializeDataFile()` 拒写护栏、
 *   在 `schema-check` S5 加了「登记进清单的文件必须被页面加载」的通用硬错误。
 *   ⇒ ⑤ 现在应当 0 命中；将来再出现同类缺口就是 HARD（退出码 1），别再往这里加例外，
 *   除非确实「本批无权改 html」且已在 `_memory\MEMORY.md` / WORKLOG 登记成待拍项。
 *   ⚠ 同批把 ⑥ 的**发霉判据改对了**：原写法只在「两头都补齐」时提示撤销，而实际的修法恰恰可能是
 *   「把登记摘掉」——那种情况下原判据永远不触发，白名单会无声发霉。
 */
export const KNOWN_GAPS = [];

/**
 * 三处数据清单对账：磁盘 `data\*.js` ↔ `data\_manifest.js` 的 files ↔ html 的
 * `<script src="data/…">` ↔ html 引擎段的 `DATA_FILES` 键。
 * @returns {{items: Array, hard: number, warn: number}}
 */
export function auditDataLists() {
  const items = [];
  const push = (level, code, msg) => items.push({ level, code, msg });

  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const scriptList = parseDataScripts(html);
  const scriptSet = new Set(scriptList);
  const dfList = parseEngineDataFiles(html).names;
  const dfSet = new Set(dfList);
  const disk = listDataDir();
  const diskSet = new Set(disk);
  const manifest = readManifest();
  const mfFiles = manifest.files.map((f) => f.file);
  const mfSet = new Set(mfFiles);
  const mfLive = new Set(manifest.files.filter((f) => f.status === 'live').map((f) => f.file));

  // ① 磁盘上每个 .js 都必须在 manifest 登记（这条抓到过 角色-官方面板.js 漏登记）
  for (const f of disk) {
    if (!mfSet.has(f)) push('HARD', 'DISK_NOT_IN_MANIFEST', `data\\${f} 在磁盘上但没登记进 data\\_manifest.js 的 files[]`);
  }
  // ② manifest 不许登记磁盘上不存在的文件
  for (const f of mfFiles) {
    if (!diskSet.has(f)) push('HARD', 'MANIFEST_FILE_MISSING', `manifest 登记了 data\\${f}，但磁盘上没有这个文件`);
  }
  // ③ manifest 标 live（= 引擎已 <script> 载入）的文件必须真的出现在 html 里。
  //    例外：`_manifest.js` 自己是**账本**（谁都不 <script> 它，schema-check/audit 用
  //    vm 读），它 files[] 里那条 status:"live" 说的是「本文件在册」，不参与这条对账
  for (const f of mfLive) {
    if (f === '_manifest.js') continue;
    if (!scriptSet.has(f)) push('HARD', 'LIVE_NOT_LOADED', `manifest 把 data\\${f} 标成 status:"live"，但 html 里没有它的 <script src>`);
  }
  // ④ html 引用的数据文件必须存在（缺一个 = 页面少一张表，静默算错而不是报错）
  for (const f of scriptList) {
    if (!diskSet.has(f)) push('HARD', 'SCRIPT_FILE_MISSING', `html 引用 data/${f} 但文件不存在（页面会静默少加载这张表）`);
  }
  // ⑤ 引擎 DATA_FILES 里的文件必须被页面加载，否则保存会把它写成空壳
  for (const f of dfList) {
    if (scriptSet.has(f)) continue;
    const gap = KNOWN_GAPS.find((g) => g.code === 'DATA_FILES_WITHOUT_SCRIPT_TAG' && g.file === f);
    if (gap) push('WARN', gap.code, `data\\${f}：${gap.why}\n      → 修法：${gap.todo}`);
    else push('HARD', 'DATA_FILES_WITHOUT_SCRIPT_TAG', `引擎 DATA_FILES 里有 data\\${f} 但页面不加载它 → 「保存源数据」会把它写成只剩注释头的空壳`);
  }
  // ⑥ 白名单发霉检查：**这条例外现在还会不会复现**？不会 → 提示撤销。
  //   ★ v439 改对判据：原写法只认「两头都补齐」（`dfSet.has && scriptSet.has`），可实际修法很可能是
  //   「把登记摘掉」（角色-官方面板.js 就是这么修的）—— 那种情况下原判据永远不触发，例外会在
  //   白名单里无声发霉。现在按 ⑤ 的复现条件取反来判，两条出路都能提示。
  for (const gap of KNOWN_GAPS) {
    let still = false;
    if (gap.code === 'DATA_FILES_WITHOUT_SCRIPT_TAG') still = dfSet.has(gap.file) && !scriptSet.has(gap.file);
    if (!still) {
      push('WARN', 'KNOWN_GAP_RESOLVED', `白名单条目已不复现（data\\${gap.file}：DATA_FILES 登记=${dfSet.has(gap.file)}、页面 <script src> 加载=${scriptSet.has(gap.file)}）→ 请从 KNOWN_GAPS 删掉这条例外（v439 就是按「摘掉登记」这条路修好后撤销的）`);
    }
  }
  // ⑦ html 加载了但 manifest 没登记状态的文件（draft 也算登记，纯提示）
  for (const f of scriptList) {
    if (!mfSet.has(f)) push('HARD', 'LOADED_NOT_IN_MANIFEST', `html 加载了 data/${f}，但 manifest 完全没登记它`);
  }

  const hard = items.filter((i) => i.level === 'HARD').length;
  const warn = items.filter((i) => i.level === 'WARN').length;
  return { items, hard, warn, stats: { disk: disk.length, manifest: mfFiles.length, script: scriptList.length, dataFiles: dfList.length } };
}

