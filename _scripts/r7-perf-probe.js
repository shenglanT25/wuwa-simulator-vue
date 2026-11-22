/* ============================================================
 *  _scripts\r7-perf-probe.js —— 轴表渲染性能实测探针（v436 · 审视报告 R7）
 * ------------------------------------------------------------
 *  用途：在**真浏览器**里量「改一格 → 完成重算 + 重绘」的端到端耗时，并拆成三段：
 *        ① 重算（runSimulation）  ② 轴表重绘（renderAxisTable / 局部行更新）  ③ 图表重绘（renderCum + renderPies）
 *  同时给 DOM 节点数、整表 innerHTML 重建的净代价。
 *
 *  为什么单独一个文件、而不是在控制台里贴一大段 JS：
 *    浏览器工具对**单次注入的长脚本**会静默失败（实测返回 null），
 *    分段贴又容易漏装、漏重置 → 探针本身必须是**一份可复算的文件**（D 系纪律：检查动作要能重跑）。
 *
 *  用法（file:// 打开 html 后，在页面里注入本文件；与 html 同仓，路径按相对写）：
 *    var s = document.createElement('script'); s.src = '_scripts/r7-perf-probe.js'; document.head.appendChild(s);
 *  然后：
 *    PERF.plan('plan_zanfei')            → 载入 67 行预设轴
 *    PERF.longAxis(1, 67, 4)             → 67×4 = 268 行长轴（内置「整段循环复制」，不是另造数据）
 *    PERF.nodes() / PERF.assignCost(9)   → 节点数 / 整表 innerHTML 重建净代价
 *    PERF.rig(6, '12.34', 5, 9)          → 「改第 6 行的倍率格」9 次，逐段中位数（走真实 change 事件）
 *    PERF.rig(1, '5.55', 5, 9)           → 改「时间」格（这一格只 recalc，不重画表）
 *    PERF.paint(6, '43.21', 5)           → 发起一次改动（端到端含绘制，结果要下一次再读）
 *    PERF.readPaint()                    → 读上一次 paint 端到端结果
 *    PERF.batch(6, 20)                   → 同一帧连改 20 格（合帧效果的直接对比）
 *    PERF.focus(6, '7.77', 5)            → 改到一半焦点/光标是否还在原控件上（局部更新最容易踩的坑）
 *    PERF.summary()                      → 上面几项一次性跑完，返回 JSON 字符串（落盘用）
 *
 *  ★ 一轮 A/B 的正确跑法（改前 / 改后各跑一次，顺序与项数完全相同 → 数字才可比）：
 *      var s=document.createElement('script'); s.src='_scripts/r7-perf-probe.js'; document.head.appendChild(s);
 *      PERF.plan('plan_zanfei'); PERF.all(9);            → 轮询 JSON.stringify(PERF.readAll())
 *      PERF.longAxis(1,67,4);     PERF.all(9);           → 268 行档同样再来一遍
 *    步骤（steps）依次是：nodes / mul-重算+重绘 / time-只重算 / focus / nodeIdent / batch20 / innerHTMLCost / kpi。
 *    PERF.asPre(true/false)（只用于改后页面上重放改前口径做交叉验证；正式基线请用改前备份文件另开一页跑）。
 *
 *  ★ v4 修正：重复注入同一份探针曾让分段账全 0（包装是幂等跳过的、账本却新建在第二次闭包里）。
 *    现在账本是全局单例（window.__PSEG/__PCNT），同版本重复注入整段短路 → 怎么注入都不会记错账；
 *    PERF.skipped() 给出被短路的次数。**换了版本号必须整页刷新再注入**（旧包装还记在旧账本上）。
 *
 *  ★ 口径说明：
 *    · 所有耗时都是 performance.now() 差值，取**中位数**（N 次），并给 min/max。
 *    · syncMs = change 事件派发出去到处理器返回（改前 = 全链路都在这里面；改后 = 只有「排期」在里面）。
 *    · e2eMs = 派发起 → 连续两帧之后（把合帧等待与绘制欠账都算进去），改前/改后同一口径才可比。
 *    · withLayoutMs = 派发后强制一次 offsetHeight 读取（把浏览器欠的布局算进来）。
 *
 *  ★ v31（v437 · R7 残留「累计曲线数据未变仍全量重算」）只加刻度、不改尺子：
 *    battery / trace / reg3 一项没动，新增 PERF.cumA / PERF.cumStrat / PERF.cumBattery（同一个全局账本、
 *    同样 N 次中位数、每步自带基线门），把 renderCum 里面的色带写入、ECharts 实例 setOption、
 *    effCumSeries 前缀和、DOM 尺寸读取（强制同步重排的耗时落点）各自单独记账。
 *      PERF.cumCeil({N}) / readCumCeil()   → 天花板：整段跳过 / 只跳色带 / 只跳 setOption / 只算签名
 *      PERF.cumFlush({N}) / readCumFlush() → 「布局欠账记在谁头上」：重画前先把这一帧的布局结清
 *      PERF.cumTest({N,label,install,restore}) → 上面两项共用的回路（改一格 N 次 + 临时换掉某一块）
 *    ★ v32 修一处**测量本身的假阴性**（重要）：clientWidth/clientHeight 的宿主原型是 **Element** 而不是
 *      HTMLElement → 第一版挂错原型、静默没挂钩 → 整轮「DOM 尺寸读取」记 0，几乎把结论带偏成
 *      「ECharts 不读容器尺寸」。现在按名字到 HTMLElement/Element/SVGElement 三层里找**真正持有它的层**，
 *      并把读到的 (n, ms) **归因到具体函数**（__PREADBY：runSimulation / patchAxisRows / renderCum /
 *      chartCum.setOption…）——「谁在脏布局上读尺寸」这才看得见。
 *
 *  ★ v34（v450 · W2：给饼图 `renderPies` 上输入判等）同样**只加刻度、不改尺子**：
 *    battery / trace / reg3 / cumBattery 的项序与口径一字未动，只加三件事：
 *      ① **饼图段刻度**：三张饼图各自 `setOption`（`chartType/chartElem/chartChr.setOption`）进
 *         `CA_KEYS`（本来就被 `patchOneChart` 记了账，只是没进汇总投影）→ `summary.pie` 直接给
 *         「饼图段 ms / setOption 次数 / 三张图各自 ms·次数 / 尺寸读取 n·ms」；
 *      ② **`getComputedStyle` 插桩**（v437 的教训：饼图那笔账记成 0 次读取，因为只插了六个几何 getter）。
 *         它折进同一个 `__PREAD` 账本 → **归因表自动变成「谁读了样式/尺寸」**；默认**不开**
 *         （每次调用都有开销），要归因时用 `cumA({gcs:true})` / `pieBattery` 显式打开；
 *      ③ 一条命令：`PERF.pieBattery({N:9})` → 67/268 行 × same/changed + 「饼图整段跳过」天花板，
 *         每档自带基线门（67 行 → KPI 2481431）；`PERF.readPieBattery()` / `PERF.pieDigest()` 取结果。
 * ============================================================ */
(function () {
  var VER = "r7-perf-probe v34";
  // ★ 坑（本次实测踩到）：同一份探针被注入两次时，第二次会新建一套闭包里的 SEG/CNT，
  //   而**函数包装是幂等跳过的**（老包装仍往第一次的 SEG 里记）→ 第二次闭包读到的账永远是 0
  //   （表现：syncMs / e2eMs 正常，seg 与 calls 全 0，很容易误读成「没跑链路」）。
  //   两道保险：① 账本改成全局单例（window.__PSEG/__PCNT，包装与读取跨注入共用）；
  //             ② 同版本已装好就整段短路，不重复定义 PERF。
  window.__PSEG = window.__PSEG || {};
  window.__PCNT = window.__PCNT || {};
  var SEG = window.__PSEG, CNT = window.__PCNT;
  var MISS = [];
  if (window.PERF && window.PERF.ver === VER && typeof window.PERF.all === "function") {
    window.__PROBE_SKIPPED = (window.__PROBE_SKIPPED || 0) + 1;
    return;
  }
  var WRAP = ["runSimulation", "renderAxisTable", "renderCum", "renderPies", "renderBuffStrip",
    "buildCalcSheet", "renderKPI", "saveState", "renderCondBar", "renderEchoPanel", "renderWeaponPanel",
    "renderSetPanel", "renderHarmPanel", "renderPlanBar", "renderTeamBar", "renderAxisLegend",
    "currentAxis", "aggregate", "recalc", "patchAxisRows", "renderAxisBars", "axisRowHtml", "uiFlush",
    "effCumSeries"];

  function install() {
    WRAP.forEach(function (n) {
      var f = window[n];
      if (typeof f !== "function") { MISS.push(n); return; }
      if (f.__perf) return;                       // 已包过，别套两层（账本全局，所以跳过也记得对）
      var w = function () {
        var a = performance.now();
        try { return f.apply(this, arguments); }
        finally {
          var d = performance.now() - a;
          SEG[n] = (SEG[n] || 0) + d; CNT[n] = (CNT[n] || 0) + 1;
        }
      };
      w.__perf = 1;
      window[n] = w;
    });
    return "探针装好（包住 " + (WRAP.length - MISS.length) + " 个函数；缺失: " + JSON.stringify(MISS) + "）";
  }
  function zero() { Object.keys(SEG).forEach(function (k) { delete SEG[k]; }); Object.keys(CNT).forEach(function (k) { delete CNT[k]; }); }
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)]; }
  function r2(v) { return +(+v).toFixed(2); }
  function ctl(tdIdx, rowIdx) {
    var tr = document.getElementById("axisBody").getElementsByTagName("tr")[rowIdx];
    return tr ? tr.getElementsByTagName("td")[tdIdx].querySelector("input,select") : null;
  }
  // 改一格 N 次 → syncMs / withLayoutMs 中位数 + 每段中位数（+ 每段出现次数，用来抓「没跑到」的段）
  function rig(tdIdx, val, rowIdx, N) {
    N = N || 9; rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    zero();
    var c0 = ctl(tdIdx, rowIdx);
    if (!c0) return { err: "第 " + rowIdx + " 行第 " + tdIdx + " 格没有控件" };
    var syncs = [], lays = [], segs = {}, cnts = {};
    for (var i = 0; i < N; i++) {
      zero();
      var c = ctl(tdIdx, rowIdx);
      var t0 = performance.now();
      c.value = String(val);
      c.dispatchEvent(new Event("change", { bubbles: true }));
      var t1 = performance.now();
      void document.body.offsetHeight;
      var t2 = performance.now();
      syncs.push(t1 - t0); lays.push(t2 - t0);
      Object.keys(SEG).forEach(function (k) { (segs[k] = segs[k] || []).push(SEG[k]); });
      Object.keys(CNT).forEach(function (k) { (cnts[k] = cnts[k] || []).push(CNT[k]); });
    }
    var out = {
      ctl: c0.tagName + "/" + (c0.type || ""), rows: axisState.length, N: N,
      syncMedian: r2(med(syncs)), syncMin: r2(Math.min.apply(null, syncs)), syncMax: r2(Math.max.apply(null, syncs)),
      withLayoutMedian: r2(med(lays))
    };
    out.segMedian = {}; out.segCalls = {};
    Object.keys(segs).forEach(function (k) { out.segMedian[k] = r2(med(segs[k])); out.segCalls[k] = med(cnts[k]); });
    zero();
    return out;
  }
  // 端到端（含两帧绘制）：发起 → 下一次 readPaint 取结果
  var PAINT = null;
  function paint(tdIdx, val, rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    var c = ctl(tdIdx, rowIdx);
    if (!c) return "no ctl";
    zero();
    PAINT = { state: "waiting" };
    var t0 = performance.now();
    c.value = String(val);
    c.dispatchEvent(new Event("change", { bubbles: true }));
    PAINT.syncMs = r2(performance.now() - t0);
    PAINT.segAfterSync = JSON.parse(JSON.stringify(SEG));
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        PAINT.e2eMs = r2(performance.now() - t0);
        PAINT.seg = JSON.parse(JSON.stringify(SEG));
        PAINT.calls = JSON.parse(JSON.stringify(CNT));
        if (window.UI_PERF) PAINT.uiPerf = JSON.parse(JSON.stringify(window.UI_PERF));
        PAINT.state = "done";
      });
    });
    return "started";
  }
  function readPaint() { return PAINT; }
  // 合帧效果：同一帧里连改 k 次（模拟拖拽改数 / 一行多格连改），数一共跑了几条全链路
  function batch(tdIdx, k, rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx; k = k || 20;
    zero();
    var t0 = performance.now();
    for (var i = 0; i < k; i++) {
      var c = ctl(tdIdx, rowIdx);
      c.value = String(1 + i * 0.01);
      c.dispatchEvent(new Event("change", { bubbles: true }));
    }
    var tDispatch = performance.now() - t0;
    return { k: k, dispatchMs: r2(tDispatch), seg: JSON.parse(JSON.stringify(SEG)), calls: JSON.parse(JSON.stringify(CNT)) };
  }
  // 焦点/光标是否在重建后还在原来那个控件上（局部更新最容易踩的坑）
  function focus(tdIdx, val, rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    var c = ctl(tdIdx, rowIdx);
    if (!c) return { err: "no ctl" };
    c.focus();
    var before = { tag: c.tagName, active: document.activeElement === c };
    try { c.setSelectionRange(1, 3); } catch (e) { }
    var selB = null; try { selB = [c.selectionStart, c.selectionEnd]; } catch (e) { }
    var t0 = performance.now();
    c.value = String(val);
    c.dispatchEvent(new Event("change", { bubbles: true }));
    var syncMs = r2(performance.now() - t0);
    var ae = document.activeElement;
    var out = {
      before: before, selBefore: selB, syncMs: syncMs,
      activeIsConnected: !!(ae && ae.isConnected),
      activeTag: ae ? ae.tagName + "/" + (ae.type || "") : "null",
      sameNode: ae === c,
      inAxisBody: !!(ae && document.getElementById("axisBody").contains(ae)),
      rowOfActive: (function () {
        if (!ae) return -1;
        var tr = ae.closest ? ae.closest("tr") : null;
        var trs = document.getElementById("axisBody").getElementsByTagName("tr");
        for (var i = 0; i < trs.length; i++) if (trs[i] === tr) return i;
        return -1;
      })(),
      tdOfActive: (function () {
        if (!ae) return -1;
        var td = ae.closest ? ae.closest("td") : null;
        if (!td) return -1;
        var tds = td.parentNode.getElementsByTagName("td");
        for (var i = 0; i < tds.length; i++) if (tds[i] === td) return i;
        return -1;
      })()
    };
    try { out.selAfter = [ae.selectionStart, ae.selectionEnd]; } catch (e) { out.selAfter = "n/a"; }
    return out;
  }
  // 局部更新的可见性：改一格之后，别的行 DOM 节点是否**没被动过**（用节点身份对比）
  window.__FA = null;
  function focusA(tdIdx, val, rowIdx, selFrom, selTo) {
    unfold();
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    var c0 = ctl(tdIdx, rowIdx);
    if (!c0) return "no ctl";
    var rec = { state: "running", spec: { tdIdx: tdIdx, val: val, rowIdx: rowIdx } };
    window.__FA = rec;
    var trOf = function (el) {
      if (!el || !el.closest) return -1;
      var tr = el.closest("tr");
      var trs = document.getElementById("axisBody").getElementsByTagName("tr");
      for (var i = 0; i < trs.length; i++) if (trs[i] === tr) return i;
      return -1;
    };
    var tdOf = function (el) {
      if (!el || !el.closest) return -1;
      var td = el.closest("td");
      if (!td || !td.parentNode) return -1;
      var tds = td.parentNode.getElementsByTagName("td");
      for (var i = 0; i < tds.length; i++) if (tds[i] === td) return i;
      return -1;
    };
    c0.focus();
    if (selFrom !== undefined && c0.setSelectionRange) { try { c0.setSelectionRange(selFrom, selTo); } catch (e) { } }
    rec.before = {
      row: trOf(c0), td: tdOf(c0), tag: c0.tagName, type: c0.type || "", val: c0.value,
      activeIsSame: document.activeElement === c0,
      sel: (function () { try { return [c0.selectionStart, c0.selectionEnd]; } catch (e) { return "n/a"; } })()
    };
    var t0 = performance.now();
    c0.value = String(val);
    c0.dispatchEvent(new Event("change", { bubbles: true }));
    rec.syncMs = r2(performance.now() - t0);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var ae = document.activeElement;
        rec.ms = r2(performance.now() - t0);
        rec.after = {
          activeTag: ae ? ae.tagName + "/" + (ae.type || "") : "null",
          row: trOf(ae), td: tdOf(ae),
          stillSameNode: ae === c0,                       // 控件节点是否被换掉了（被换掉 = false，正常）
          connected: !!(ae && ae.isConnected),
          inAxisBody: !!(ae && document.getElementById("axisBody").contains(ae)),
          val: ae ? ae.value : null,
          sel: (function () { try { return [ae.selectionStart, ae.selectionEnd]; } catch (e) { return "n/a"; } })(),
          oc: ae && ae.getAttribute ? ae.getAttribute("onchange") : null
        };
        rec.patchStat = window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null;
        rec.state = "done";
      });
    });
    return "started";
  }
  function readFA() { return window.__FA; }
  // 改一格之后等一帧，再按「节点身份」比：有多少行的 tr 对象被换掉了（局部更新应只换变化的那一行）
  window.__NI = null;
  function nodeIdentA(tdIdx, val, rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    var c = ctl(tdIdx, rowIdx);
    if (!c) return "no ctl";
    var ab = document.getElementById("axisBody");
    var trs = ab.getElementsByTagName("tr");
    var keep = [];
    for (var i = 0; i < trs.length; i++) if (i !== rowIdx) keep.push({ i: i, node: trs[i] });
    window.__NI = { state: "running", rowIdx: rowIdx, tdIdx: tdIdx };
    c.value = String(val);
    c.dispatchEvent(new Event("change", { bubbles: true }));
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var trs2 = ab.getElementsByTagName("tr");
        var gone = [], still = 0;
        keep.forEach(function (k) { if (trs2[k.i] === k.node) still++; else gone.push(k.i); });
        window.__NI.rows = trs2.length;
        window.__NI.未变行数 = still;
        window.__NI.被换行数 = gone.length;
        window.__NI.被换行下标 = gone.slice(0, 40);
        window.__NI.editedRowReplaced = trs2[rowIdx] !== trs[rowIdx];
        window.__NI.patchStat = window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null;
        window.__NI.state = "done";
      });
    });
    return "started";
  }
  function readNI() { return window.__NI; }
  function nodeIdentity(rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    var trs = document.getElementById("axisBody").getElementsByTagName("tr");
    var keep = [];
    for (var i = 0; i < trs.length; i++) if (i !== rowIdx) keep.push({ i: i, node: trs[i], tds: trs[i].getElementsByTagName("td").length });
    var c = ctl(6, rowIdx);
    c.value = "55.55"; c.dispatchEvent(new Event("change", { bubbles: true }));
    var trs2 = document.getElementById("axisBody").getElementsByTagName("tr");
    var gone = [], still = 0;
    keep.forEach(function (k) { if (trs2[k.i] === k.node) still++; else gone.push(k.i); });
    return { rows: trs2.length, 未变行数: still, 被换掉的行: gone.slice(0, 30), 被换行数: gone.length };
  }
  function nodes() {
    var ab = document.getElementById("axisBody");
    var g = function (t) { return ab ? ab.getElementsByTagName(t).length : -1; };
    return {
      doc: document.getElementsByTagName("*").length, axisBody: g("*"), tr: g("tr"), td: g("td"),
      select: g("select"), input: g("input"), option: g("option"), button: g("button"),
      bars: ["resAutoBar", "condBar", "axisInBar", "approxBar"].map(function (id) {
        var e = document.getElementById(id); return id + ":" + (e ? e.getElementsByTagName("*").length : -1);
      }).join(" ")
    };
  }
  function assignCost(times) {
    var ab = document.getElementById("axisBody"); var s = ab.innerHTML; var out = [];
    for (var i = 0; i < times; i++) { var a = performance.now(); ab.innerHTML = s; out.push(performance.now() - a); }
    return { median: r2(med(out)), min: r2(Math.min.apply(null, out)), max: r2(Math.max.apply(null, out)), chars: s.length };
  }
  // ---- 改前口径 A/B（同一页面、同一探针，只把「更新策略」还原成改前）----
  //   改前 = 事件处理器里**同步**跑「整表 innerHTML 重建 + recalc()」；用改后仍然逐字节相同的行模板重放，
  //   这样 syncMs / e2eMs / 分段 与改后完全同口径（真实改前文件的 syncMs 另测一次做交叉验证）。
  let AS_PRE = false, PRE_RENDER = null;
  function asPre(on) {
    if (on) {
      if (!PRE_RENDER) {
        PRE_RENDER = window.renderAxisTable;
        // 改前的 renderAxisTable 等价物：归一化 + 四条汇总条 + **整表 innerHTML 重建**（行模板两版逐字节相同）
        window.renderAxisTable = function () {
          normalizeAxisRows(); renderAxisBars();
          const body = document.getElementById("axisBody");
          if (body) body.innerHTML = axisRowsHtmlList().join("");
        };
      }
      window.__oldCell = window.uiCell; window.__oldCalc = window.uiRecalc; window.__oldSave = window.uiSave;
      window.uiCell = function () { renderAxisTable(); recalc(); return "pre"; };
      window.uiRecalc = function () { recalc(); return "pre"; };
      window.uiSave = function () { renderAxisTable(); recalc(); saveState(); return "pre"; };
      AS_PRE = true;
    } else if (AS_PRE) {
      window.renderAxisTable = PRE_RENDER;
      window.uiCell = window.__oldCell; window.uiRecalc = window.__oldCalc; window.uiSave = window.__oldSave;
      AS_PRE = false;
      renderAxisTable();   // 用真函数把 diff 缓存刷回来，免得下一次 patch 误判
    }
    return { asPre: AS_PRE };
  }
  function plan(id) { applyPlan(id); return { plan: CUR_PLAN, rows: axisState.length, kpi: Math.round(LAST_RES.cum) }; }
  // ---- 异步口径（合帧后「改一格 → 画上」必须等一帧才能看到，同步测量会漏掉这一段）----
  //   runA 启动，readA 取结果；每格改完等两帧（第一帧跑回调，第二帧读账）
  window.__RA = null;
  function runA(tdIdx, val, rowIdx, N, val2) {
    N = N || 9; rowIdx = (rowIdx === undefined) ? 5 : rowIdx;
    val2 = (val2 === undefined) ? String(r2(parseFloat(val) + 7.13)) : String(val2);
    window.__RA = { state: "running", items: [], spec: { tdIdx: tdIdx, val: val, val2: val2, rowIdx: rowIdx, N: N } };
    (function () {
      var i = 0;
      function one() {
        if (i >= N) {
          var it = window.__RA.items;
          var f = function (k) { return r2(med(it.map(function (x) { return x[k]; }))); };
          window.__RA.summary = {
            N: N, rows: axisState.length,
            syncMed: f("sync"), syncMin: r2(Math.min.apply(null, it.map(function (x) { return x.sync; }))), syncMax: r2(Math.max.apply(null, it.map(function (x) { return x.sync; }))),
            e2eMed: f("e2e"), e2eMin: r2(Math.min.apply(null, it.map(function (x) { return x.e2e; }))), e2eMax: r2(Math.max.apply(null, it.map(function (x) { return x.e2e; }))),
            withLayoutMed: f("lay"),
            segMed: (function () { var o = {}; ["runSimulation", "renderAxisTable", "patchAxisRows", "renderAxisBars", "renderCum", "renderPies", "recalc"].forEach(function (k) { var v = it.map(function (x) { return x.seg[k] || 0; }); o[k] = r2(med(v)); }); return o; })(),
            callsMed: (function () { var o = {}; ["runSimulation", "patchAxisRows", "renderAxisTable", "recalc", "uiFlush"].forEach(function (k) { o[k] = med(it.map(function (x) { return (x.calls || {})[k] || 0; })); }); return o; })()
          };
          window.__RA.state = "done";
          return;
        }
        zero();
        var c = ctl(tdIdx, rowIdx);
        if (!c) { window.__RA.err = "no ctl"; window.__RA.state = "done"; return; }
        var v = (i % 2) ? val2 : val;          // 交替两个值：每次都真的产生「行内容变了」，不会退化成 noop
        var t0 = performance.now();
        c.value = String(v);
        c.dispatchEvent(new Event("change", { bubbles: true }));
        var t1 = performance.now();
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            var t2 = performance.now();
            void document.body.offsetHeight;
            var t3 = performance.now();
            var seg = {}, cnt = {};
            Object.keys(SEG).forEach(function (k) { seg[k] = SEG[k]; cnt[k] = CNT[k]; });
            window.__RA.items.push({ sync: r2(t1 - t0), e2e: r2(t2 - t0), lay: r2(t3 - t0), seg: seg, calls: cnt, kpi: Math.round(LAST_RES.cum) });
            i++;
            one();
          });
        });
      }
      one();
    })();
    return "started";
  }
  function readA() { return window.__RA ? { state: window.__RA.state, err: window.__RA.err, summary: window.__RA.summary, tail: window.__RA.items.slice(-3) } : null; }
  // 同帧连改 N 格（合帧靶子）：同步派发完立刻读「主线程被占住多久」，再等一帧读「画上要多久」
  window.__BA = null;
  function batchA(tdIdx, k, rowIdx) {
    rowIdx = (rowIdx === undefined) ? 5 : rowIdx; k = k || 20;
    zero();
    var t0 = performance.now();
    for (var i = 0; i < k; i++) {
      var c = ctl(tdIdx, rowIdx);
      c.value = String(1 + i * 0.01);
      c.dispatchEvent(new Event("change", { bubbles: true }));
    }
    var dispatchMs = r2(performance.now() - t0);
    window.__BA = { k: k, dispatchMs: dispatchMs, state: "waiting", segAfterSync: JSON.parse(JSON.stringify(SEG)), callsAfterSync: JSON.parse(JSON.stringify(CNT)), uiPerfAfterSync: window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null };
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        window.__BA.e2eMs = r2(performance.now() - t0);
        window.__BA.seg = JSON.parse(JSON.stringify(SEG));
        window.__BA.calls = JSON.parse(JSON.stringify(CNT));
        window.__BA.uiPerf = window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null;
        window.__BA.kpi = Math.round(LAST_RES.cum);
        window.__BA.state = "done";
      });
    });
    return "started";
  }
  function readBA() { return window.__BA; }
  function longAxis(a, b, n) { var added = loopCopyAxis(a, b, n, 0); return { added: added, rows: axisState.length, kpi: Math.round(LAST_RES.cum) }; }
  function kpi() { return { kpi: Math.round(LAST_RES.cum), raw: LAST_RES.cum, hits: LAST_RES.hits.length }; }

  // ============ 一次性电池：PERF.all(N) ============
  //   把「同一轮 A/B 要跑的 7 项」串起来自动跑完（每项等自己的帧，绝不抢跑），结果落 window.__ALL。
  //   为什么要串成一个函数：手动一项项点，改前/改后两轮很容易漏项或顺序不同 → 数字不可比；
  //   串起来之后「改前跑一次、改后跑一次」是同一个动作，报告里每个数都能复算（D 系纪律）。
  //   用法：PERF.plan('plan_zanfei'); PERF.all(9) → 轮询 JSON.stringify(PERF.readAll())
  //         PERF.longAxis(1,67,4); PERF.all(9) → 268 行档
  function pickSeg(s) {
    var o = {}, keys = ["runSimulation", "renderAxisTable", "patchAxisRows", "recalc", "renderCum", "renderPies"];
    if (!s) return o;
    keys.forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; });
    return o;
  }
  function pickSummary(a) {
    var s = a.summary;
    return s ? { N: s.N, rows: s.rows, sync: s.syncMed, syncMin: s.syncMin, syncMax: s.syncMax,
      e2e: s.e2eMed, e2eMin: s.e2eMin, e2eMax: s.e2eMax, withLayout: s.withLayoutMed,
      seg: pickSeg(s.segMed), calls: s.callsMed } : { err: a.err || "no summary" };
  }
  window.__ALL = null;
  function all(N, opts) {
    N = N || 9; opts = opts || {};
    var R = { state: "running", N: N, steps: [], t0: performance.now(), ver: window.PERF ? window.PERF.ver : "",
      hasAxisUi: !!window.AxisUi, tag: opts.tag || "" };
    window.__ALL = R;
    function push(name, v) { R.steps.push({ name: name, v: v }); }
    function poll(done, getter, capMs) {
      var t0 = performance.now();
      (function tick() {
        var v = null;
        try { v = getter(); } catch (e) { push("ERR", String(e)); return done(); }
        if (v) { push0(v); return done(); }
        if (performance.now() - t0 > (capMs || 90000)) { push0({ err: "timeout" }); return done(); }
        setTimeout(tick, 40);
      })();
      function push0(v) { R.steps[R.steps.length - 1].v = v; }
    }
    var Q = [
      ["nodes", function (next) { push("nodes", null); R.steps[R.steps.length - 1].v = nodes(); next(); }],
      ["mul-重算+重绘", function (next) { push("mul-重算+重绘", null); runA(6, "12.34", 5, N); poll(next, function () { var a = readA(); return (a && a.state === "done") ? pickSummary(a) : null; }); }],
      ["time-只重算", function (next) { push("time-只重算", null); runA(1, "5.55", 5, N); poll(next, function () { var a = readA(); return (a && a.state === "done") ? pickSummary(a) : null; }); }],
      ["focus", function (next) {
        push("focus", null); focusA(6, "7.77", 5, 0, 4);
        poll(next, function () {
          var f = readFA(); if (!f || f.state !== "done") return null;
          return { syncMs: f.syncMs, ms: f.ms, before: { row: f.before.row, td: f.before.td, tag: f.before.tag, type: f.before.type, val: f.before.val, activeIsSame: f.before.activeIsSame, sel: f.before.sel },
            after: f.after, patch: f.patchStat };
        });
      }],
      ["nodeIdent", function (next) {
        push("nodeIdent", null); nodeIdentA(6, "31.31", 5);
        poll(next, function () {
          var n = readNI(); if (!n || n.state !== "done") return null;
          return { rows: n.rows, 未变行数: n["未变行数"], 被换行数: n["被换行数"], editedRowReplaced: n.editedRowReplaced, patch: n.patchStat };
        });
      }],
      ["batch20", function (next) {
        push("batch20", null); batchA(6, opts.k || 20, 5);
        poll(next, function () {
          var b = readBA(); if (!b || b.state !== "done") return null;
          return { k: b.k, dispatchMs: b.dispatchMs, e2eMs: b.e2eMs, seg: pickSeg(b.seg), calls: b.calls, uiPerf: b.uiPerf, kpi: b.kpi };
        }, 180000);
      }],
      ["innerHTMLCost", function (next) { push("innerHTMLCost", null); R.steps[R.steps.length - 1].v = assignCost(7); next(); }],
      ["kpi", function (next) { push("kpi", null); R.steps[R.steps.length - 1].v = kpi(); next(); }]
    ];
    (function step() {
      if (!Q.length) { R.state = "done"; R.totalMs = r2(performance.now() - R.t0); return; }
      var it = Q.shift();
      try { it[1](step); } catch (e) { push("ERR@" + it[0], String(e)); step(); }
    })();
    return "started";
  }
  function readAll() {
    var a = window.__ALL;
    if (!a) return null;
    var o = { state: a.state, tag: a.tag, N: a.N, hasAxisUi: a.hasAxisUi, totalMs: a.totalMs, steps: [] };
    a.steps.forEach(function (s) {
      if (s.name === "kpi") { o.steps.push({ name: s.name, v: s.v }); return; }
      o.steps.push({ name: s.name, v: s.v });
    });
    return o;
  }

  // ============ 漏刷探测器：PERF.equivalence(k) ============
  //   要回答的问题：改成「只换变化的那一行」以后，**局部更新出来的 DOM 会不会和整表重建不一样**（漏刷 = 界面留在旧值上）。
  //   做法：每做一步真实 UI 动作（走内联 onchange/oninput 事件，不碰内部函数）→ flush →
  //         先取现网 innerHTML，再强制整表重建取 innerHTML，逐行比字符串；不一致就把行号报出来。
  //         （强制重建后缓存自然同步，下一步继续；所以这个探测器本身不会把页面弄脏。）
  //   ★ 必须**冻结 recalc** 再比：行内「🎯 资源/自动层数」这类列是按「上一次模拟结果」画的，
  //     改前口径就是「先重绘表 → 再重算」（v436 原样保留）。不冻结的话，动作里那次 recalc 会把
  //     LAST_RES 推进一格，于是「重建前 vs 重建后」比的其实是**两个不同时点**的状态 —— 本次第一版
  //     探测器就在技能下拉/角色下拉两步误报 stale（焰光10 vs 焰光5 烈阳1），冻结后消失，确认是口径不是漏刷。
  //   ★ 只在**改后**页面上跑（改前没有 AxisUi.patch，比不了）；改前的对照由 C442 的产物等价承担。
  var EQ_ACTIONS = [
    ["倍率格", 6, "number", "set"],
    ["时间格", 1, "number", "set"],
    ["次数格", 8, "number", "set"],
    ["前置格", 9, "number", "set"],
    ["消耗格", 10, "number", "set"],
    ["资源下拉", 4, "select", "pick"],
    ["技能下拉", 3, "select", "pick"],
    ["角色下拉", 2, "select", "pick"],
    ["备注文本格", 14, "text", "set"],
    ["近似勾选", "approxCb", "checkbox", "flip"],
    ["近似手填", "approxVal", "number", "set"],
    ["加行", "addRow", null, null],
    ["删行", "delRow", null, null],
    ["换序", "move", null, null],
    ["轴级输入-档位", "axisIn0", "select", "pick"],
    ["轴级输入-谐振", "axisIn1", "number", "set"],
    ["目标阶级", "tgtLevel", "number", "input"],
    ["循环复制", "loop", null, null],
    ["载入方案", "plan", null, null]
  ];
  var EQ_SEL = { number: 'input[type=number]', text: 'input[type=text]', checkbox: 'input[type=checkbox]', select: "select", radio: 'input[type=radio]' };
  function eqCtl(spec, kind) {
    var sel = EQ_SEL[kind] || "input";
    var body = document.getElementById("axisBody");
    if (spec === "approxCb") {
      var cbs = body.querySelectorAll('input[type=checkbox][onchange^="setApprox("]');
      return cbs.length ? cbs[Math.min(cbs.length - 1, 96)] : null;       // 96 这档是本次实测会动 KPI 的行内近似项
    }
    if (spec === "approxVal") return body.querySelector('input[type=number][onchange^="setApproxVal("]');
    var bar = document.getElementById("axisInBar");
    if (spec === "axisIn0") return bar ? bar.querySelector("select") : null;
    if (spec === "axisIn1") return bar ? bar.querySelectorAll("input")[1] : null;
    if (spec === "tgtLevel") return document.getElementById("tgtLevel");
    if (typeof spec === "number") {
      var tr = body.children[5];
      var cell = tr ? tr.children[spec] : null;
      return cell ? cell.querySelector(sel) : null;
    }
    return null;
  }
  //   ★ 两种口径同一份动作表：改后 = patch vs AxisUi.patch(forceFull)；改前 = 现网 vs renderAxisTable()
  //     （opts.pre = true 时强制走改前口径，用于「这种不一致是不是改前就有」的对照）
  function equivalence(maxSteps, opts) {
    maxSteps = maxSteps || 60; opts = opts || {};
    var body = document.getElementById("axisBody");
    var PRE = opts.pre || !window.AxisUi;
    var out = { state: "running", mode: PRE ? "改前口径（renderAxisTable 对照）" : "改后口径（patch vs 整表重建）",
      steps: [], stale: 0, skipped: 0, note: "recalc 已冻结（比的是同一时点状态）" };
    var realRecalc = window.recalc, recalcBlocked = 0;
    window.recalc = function () { recalcBlocked++; };             // 冻结：让「表更新」单独跑完
    function oneStep(name, el, mode, i) {
      var live, full, staleRows = [];
      try {
        if (el) {
          if (mode === "set") { el.value = String(3 + (i % 5) * 1.37); el.dispatchEvent(new Event("change", { bubbles: true })); }
          else if (mode === "input") { el.value = String(70 + (i % 7) * 5); el.dispatchEvent(new Event("input", { bubbles: true })); }
          else if (mode === "pick") { var o = el.options, k = (i + 1) % o.length; el.value = o[k].value; el.dispatchEvent(new Event("change", { bubbles: true })); }
          else if (mode === "flip") { el.checked = !el.checked; el.dispatchEvent(new Event("change", { bubbles: true })); }
        } else if (name === "加行") addRow(axisState.length - 1);
        else if (name === "删行") { if (axisState.length > 3) removeRow(axisState.length - 1); else addRow(0); }
        else if (name === "换序") moveRow(1, 2);
        else if (name === "循环复制") loopCopyAxis(1, 6, 2, 0);
        else if (name === "载入方案") applyPlan(i % 2 ? "plan_zanfei" : "plan_jin");
        if (window.AxisUi) AxisUi.flush();                          // 改前：动作里已经同步重绘过了，这里空转
        live = body.innerHTML;
        var liveLen = body.children.length;
        if (PRE) renderAxisTable();                                 // 改前口径：同一时点整表重建
        else AxisUi.patch({ tbody: body, forceFull: true });         // 改后口径：同一时点整表重建
        full = body.innerHTML;
        var fullLen = body.children.length;
        var same = live === full;
        if (!same) {
          var a = document.createElement("tbody"); a.innerHTML = live;
          var b = document.createElement("tbody"); b.innerHTML = full;
          for (var q = 0; q < Math.max(a.children.length, b.children.length); q++) {
            if (!a.children[q] || !b.children[q] || a.children[q].innerHTML !== b.children[q].innerHTML) staleRows.push(q);
          }
          out.stale++;
        }
        out.steps.push({ name: name, same: same, rows: liveLen, fullRows: fullLen, staleRows: staleRows.slice(0, 12) });
      } catch (e) {
        out.steps.push({ name: name, err: String(e) });
      }
    }
    for (var round = 0; round < 4 && out.steps.length < maxSteps; round++) {
      for (var i = 0; i < EQ_ACTIONS.length && out.steps.length < maxSteps; i++) {
        var a = EQ_ACTIONS[i];
        var el = eqCtl(a[1], a[2]);
        if (!el) { out.skipped++; out.steps.push({ name: a[0], skipped: "找不到控件（td=" + a[1] + " kind=" + a[2] + "）" }); continue; }
        oneStep(a[0], el, a[3], out.steps.length + 1);
      }
    }
    window.recalc = realRecalc;
    try { recalc(); } catch (e) { }                                 // 补回被冻结掉的那次重算
    out.staleNames = out.steps.filter(function (x) { return x.same === false; }).map(function (x) { return x.name; });
    out.skippedNames = out.steps.filter(function (x) { return x.skipped; }).map(function (x) { return x.name; });
    out.state = "done";
    out.ok = out.stale === 0;
    out.recalcBlocked = recalcBlocked;
    out.rows = axisState.length;
    out.kpi = Math.round(LAST_RES.cum);
    return out;
  }

  // ============ DOM 逐步等价：PERF.trace(tag) ============
  //   为什么不用「patch 后的 DOM == 同刻整表重建的 DOM」当判据（第一版这么写了，误报一片）：
  //     改前本来就**不是**每次改动都重画表 —— 「时间」格只 recalc（于是别的行的「前置」下拉里
  //     `#i @t s` 会滞后到下一次重建）、「备注」格改了不重画（本行的 value 属性不回写）。
  //     整表重建把这些账一次结清，所以「patch vs 重建」比的其实是**两种不同的重画时机**，不是漏刷。
  //   正确的判据：**改后必须与改前逐字节同**（语义、时机都不许动）。做法：同一张动作表在两个版本上
  //     各跑一遍，每一步之后记 `axisBody.innerHTML` 的 FNV + 行数 + KPI 原始值，逐步比。
  //   起点也须一致：trace 开头把 近似全开 / 轴级输入回默认 / 载入预设轴（plan_zanfei）再跑。
  var TR_ACTIONS = [
    ["倍率格", 6, 'input[type=number]', "set"],
    ["时间格", 1, 'input[type=number]', "set"],
    ["次数格", 8, 'input[type=number]', "set"],
    ["消耗格", 10, 'input[type=number]', "set"],
    ["资源下拉", 4, "select", "pick"],
    ["技能下拉", 3, "select", "pick"],
    ["备注文本格", 14, 'input[type=text]', "set"],
    ["近似勾选", "approxCb", null, "flip"],
    ["改成达妮娅(手填应出现)", "dania", null, null],
    ["近似手填", "approxVal", null, "set"],
    ["进战伪技能", "enter", null, null],
    ["轴表折叠", "fold", null, null],
    ["折叠后再改一格", 6, 'input[type=number]', "set"],
    ["加行", "addRow", null, null],
    ["删行", "delRow", null, null],
    ["换序", "move", null, null],
    ["轴级输入-档位", "axisIn0", "select", "pick"],
    ["轴级输入-谐振", "axisIn1", "number", "set"],
    ["目标阶级", "tgtLevel", "number", "input"],
    ["循环复制", "loop", null, null],
    ["载入方案-今折守", "planJin", null, null],
    ["载入方案-赞菲光", "planZan", null, null]
  ];
 function fnv(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ("00000000" + h.toString(16)).slice(-8); }
  function traceReset() {
    // 起点必须两版一致。★ 踩过的坑：别写「把 FEATURES.approx 里的键全设 true」当出厂默认 ——
    //   FEATURES.approx 只存**用户改过的**项（没改过的走声明里的 def，其中确有默认 false 的项），
    //    fresh 页面它甚至是空对象；强行 true 反而把默认关着的项打开了（实测两版起点 KPI 差 3,857）。
    //   正确做法：整组回空对象 = 一切按声明默认（与刚打开页面、没有存档时一字不差）。
    try { FEATURES.approx = {}; } catch (e) { }
    try { FEATURES.approxVals = {}; } catch (e) { }
    try { if (window.AxisIn && AxisIn.reset) AxisIn.reset(); } catch (e) { }   // FEATURES.axisIn = {} → 全部回声明默认值
    try { if (typeof TARGET_CFG !== "undefined") { TARGET_CFG.level = 100; TARGET_CFG.defenseUp = 0; TARGET_CFG.dmgReduction = 0; Object.keys(TARGET_CFG.resist || {}).forEach(function (e2) { TARGET_CFG.resist[e2] = 10; }); } } catch (e) { }
    applyPlan("plan_zanfei");
    if (window.AxisUi) AxisUi.flush();
    recalc();
  }
  function trace(tag) {
    var body = document.getElementById("axisBody");
    var out = { state: "running", tag: tag || "", pre: !window.AxisUi, steps: [] };
    traceReset();
    out.steps.push({ name: "起点", rows: axisState.length, fnv: fnv(body.innerHTML), nfnv: fnv(domNorm(body.innerHTML)),
      kpi: LAST_RES.cum, patch: window.AxisUi ? (window.AxisUi.perf.lastMode + "/" + window.AxisUi.perf.lastChanged + "/" + window.AxisUi.perf.fulls) : null,
      fold: (function () { var d = document.getElementById("axisFold"); return d ? !!d.open : null; })() });
    var STRUCT = { "加行": 1, "删行": 1, "换序": 1, "循环复制": 1, "载入方案-今折守": 1, "载入方案-赞菲光": 1,
      "改成达妮娅(手填应出现)": 1, "进战伪技能": 1, "轴表折叠": 1 };
    TR_ACTIONS.forEach(function (a, i) {
      try { stepOne(a, i); } catch (e) { out.steps.push({ name: a[0], err: String(e) }); }
    });
    unfold();                                  // 折叠那一步做完就把轴表展开回来，免得后续 focus 断言全假
    out.state = "done";
    return out;
    function stepOne(a, i) {
      var el = null, kind = a[2];
      if (!STRUCT[a[0]]) {
        if (typeof a[1] === "number") {
          var cell = body.children[5] ? body.children[5].children[a[1]] : null;
          el = cell ? cell.querySelector(kind) : null;
        } else {
          el = eqCtl(a[1], kind);
        }
        if (!el) { out.steps.push({ name: a[0], skipped: "找不到控件" }); return; }
      }
      if (STRUCT[a[0]]) {
        if (a[0] === "改成达妮娅(手填应出现)") {
          var sel = body.children[5].children[2].querySelector("select");
          // 直接在角色下拉里找「达妮娅」（这一档近似项带行内手填框，专门用来验「新控件出现在被 patch 的行里」）
          var hit = -1;
          if (sel) for (var q = 0; q < sel.options.length; q++) if (String(sel.options[q].text).indexOf("达妮娅") >= 0) { hit = q; break; }
          if (hit < 0) throw new Error("角色下拉里没有达妮娅");
          sel.selectedIndex = hit; sel.dispatchEvent(new Event("change", { bubbles: true }));
          var sk = body.children[5].children[3].querySelector("select");
          if (sk) for (var w = 0; w < sk.options.length; w++) if (String(sk.options[w].value) === "a1") { sk.selectedIndex = w; break; }
          if (sk) sk.dispatchEvent(new Event("change", { bubbles: true }));
        } else if (a[0] === "进战伪技能") {
          var sk2 = body.children[7] && body.children[7].children[3] ? body.children[7].children[3].querySelector("select") : null;
          var ok2 = -1;
          if (sk2) for (var e2 = 0; e2 < sk2.options.length; e2++) if (String(sk2.options[e2].value) === "进战") { ok2 = e2; break; }
          if (ok2 < 0) throw new Error("技能下拉里没有 [进战] 项");
          sk2.selectedIndex = ok2; sk2.dispatchEvent(new Event("change", { bubbles: true }));
        } else if (a[0] === "轴表折叠") {
          var d = document.getElementById("axisFold");
          if (!d) throw new Error("没有 #axisFold");
          d.open = !d.open;
          d.dispatchEvent(new Event("toggle"));
        } else if (a[0] === "加行") addRow(axisState.length - 1);
        else if (a[0] === "删行") { if (axisState.length > 3) removeRow(axisState.length - 1); }
        else if (a[0] === "换序") moveRow(2, 3);
        else if (a[0] === "循环复制") loopCopyAxis(1, 6, 2, 0);
        else if (a[0] === "载入方案-今折守") applyPlan("plan_jin");
        else if (a[0] === "载入方案-赞菲光") applyPlan("plan_zanfei");
      } else if (a[3] === "set") { el.value = String(4.25 + i * 0.71); el.dispatchEvent(new Event("change", { bubbles: true })); }
      else if (a[3] === "input") { el.value = String(80 + i); el.dispatchEvent(new Event("input", { bubbles: true })); }
      else if (a[3] === "pick") { var o = el.options; el.value = o[(i + 1) % o.length].value; el.dispatchEvent(new Event("change", { bubbles: true })); }
      else if (a[3] === "flip") { el.checked = !el.checked; el.dispatchEvent(new Event("change", { bubbles: true })); }
      if (window.AxisUi) AxisUi.flush();
      out.steps.push({ name: a[0], rows: axisState.length, domRows: body.children.length,
        fnv: fnv(body.innerHTML), nfnv: fnv(domNorm(body.innerHTML)), kpi: LAST_RES.cum,
        patch: window.AxisUi ? (window.AxisUi.perf.lastMode + "/" + window.AxisUi.perf.lastChanged + "/" + window.AxisUi.perf.fulls) : null,
        fold: (function () { var d = document.getElementById("axisFold"); return d ? !!d.open : null; })(),
        hits: (LAST_RES.hits || LAST_RES.list || []).length || undefined });
    }
  }


  // ============ 定案检查：PERF.domRowsSig() ============
  //   要回答：改后的轴表 DOM 与改前**除了内联事件名本身**以外还有没有别的差异？
  //   第一版直接比 tr.outerHTML 的 FNV，结果 67 行全不同 —— 逐格定位后发现差异全是
  //     `renderAxisTable();recalc()`(26) → `uiCell()`(8)（−18 字符）
  //     `recalc()`(8) → `uiRecalc()`(10)（+2）
  //     `renderAxisTable();saveNow()` → `uiSave()`
  //   即「本次要改的东西」。所以这里把两版的这些调用**归一化成同一个占位符**再逐行比指纹：
  //   全等 ⇒ 除事件名外 DOM 一字未变（与桩里 C442 的字符串级等价互为两路证据）。
  function domNorm(t) {
    return String(t)
      .replace(/renderAxisTable\(\);\s*recalc\(\)/g, "@@")
      .replace(/renderAxisTable\(\);\s*saveNow\(\)/g, "@@")
      .replace(/renderAxisTable\(\);\s*saveState\(\)/g, "@@")
      .replace(/uiCell\(\)/g, "@@")
      .replace(/uiRecalc\(\)/g, "@@")
      .replace(/uiSave\(\)/g, "@@")
      .replace(/renderAxisTable\(\)/g, "@@")
      .replace(/recalc\(\)/g, "@@");
  }
  function domRowsSig() {
    var b = document.getElementById("axisBody");
    var arr = [].slice.call(b.children).map(function (tr) { return fnv(domNorm(tr.innerHTML)); });
    var barIds = ["resAutoBar", "condBar", "axisInBar", "approxBar"];
    var bars = {};
    barIds.forEach(function (id) { var e = document.getElementById(id); bars[id] = e ? fnv(domNorm(e.innerHTML)) : null; });
    return { rows: arr.length, sig: arr.join(","), body: fnv(domNorm(b.innerHTML)), bars: bars, kpi: LAST_RES.cum, plan: (typeof CUR_PLAN !== "undefined" ? CUR_PLAN : null) };
  }
  function domRowDump(i) {
    var tr = document.getElementById("axisBody").children[i];
    return tr ? tr.innerHTML : null;
  }


  // ============ 行内近似手填框：PERF.manualCheck() ============
  //   为什么要单独一条：轴表行下拉只列**当前配队**三人，预设轴里没有带「行内手填框」的角色，
  //   所以 trace/equivalence 都碰不到 `setApproxVal(...)` 那类控件 —— 而它正是「局部行更新最容易丢
  //   事件绑定/焦点」的地方（改完值，那一行的 HTML 整段重写，新输入框是新节点）。
  //   做法：把第 5 行改成达妮娅 a01（她的近似项带行内手填框）→ 真事件改一次值 → 验
  //        ① 值生效（FEATURES.approxVals 落账）② KPI 变了 ③ 焦点还在同一个逻辑控件上
  //        ④ 改回原值 KPI 逐位还原 ⑤ 该行 innerHTML 与「整表重建」的结果一致（局部更新没漏刷）。
  function manualCheck() {
    var body = document.getElementById("axisBody");
    var out = { state: "running", pre: !window.AxisUi, fold: unfold() };
    function row5() { return body.children[5]; }
    function ctl() { var r = row5(); return r ? r.querySelector('input[type=number][onchange^="setApproxVal("]') : null; }
    try {
      applyPlan("plan_zanfei");
      if (window.AxisUi) AxisUi.flush();
      axisState[5].chr = "da"; axisState[5].skill = "a01";
      renderAxisTable(); recalc();                       // 两版同一入口：整表重建一次，让新行形状落地
      var e0 = ctl();
      out.ctlFound = !!e0;
      if (!e0) { out.err = "第 5 行没长出行内手填框（达妮娅近似项的 skills 变了？）"; out.state = "done"; return out; }
      out.oc = e0.getAttribute("onchange");
      var mm = out.oc.match(/setApproxVal\('([^']*)','([^']*)'/) || [];
      out.key = mm.slice(1).join("."); window.__APX_ID = mm[1]; window.__APX_KEY = mm[2];
      var k0 = LAST_RES.cum;
      var sel = null; try { e0.setSelectionRange(0, 3); sel = [e0.selectionStart, e0.selectionEnd]; } catch (err) { }
      out.selBefore = sel;
      e0.focus();
      e0.value = "137"; e0.dispatchEvent(new Event("change", { bubbles: true }));   // 真事件
      if (window.AxisUi) AxisUi.flush();
      var e1 = ctl(), k1 = LAST_RES.cum;
      out.afterChange = { focused: document.activeElement === e1, sameNode: e1 === e0, val: e1 ? e1.value : null,
        sel: e1 ? (function () { try { return [e1.selectionStart, e1.selectionEnd]; } catch (err) { return "n/a"; } })() : null,
        raw: (function () { try { return FEATURES.approxVals[window.__APX_ID][window.__APX_KEY]; } catch (err) { return null; } })() };
      out.k0 = k0; out.k1 = k1; out.kpiMoved = k1 !== k0;
      // 漏刷自证：改完之后现网该行 vs 整表重建该行
      var live = row5().innerHTML;
      renderAxisTable();
      out.rowEqFull = (live === row5().innerHTML);
      // 改回：清空（占位「近似」= 用声明默认）→ KPI 逐位还原
      e1 = ctl(); e1.value = ""; e1.dispatchEvent(new Event("change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      out.k2 = LAST_RES.cum; out.kpiRestored = (out.k2 === k0);
      applyPlan("plan_zanfei"); if (window.AxisUi) AxisUi.flush();
      out.state = "done";
    } catch (e) { out.err = String(e); out.stack = (e.stack || "").slice(0, 300); out.state = "done"; }
    return out;
  }


  // ============ 文本格「改到一半」焦点+光标选区：PERF.caretCheck() ============
  //   为什么单独一条：轴表里绝大多数 number 格 **浏览器不让 setSelectionRange**（会抛 InvalidStateError），
  //   所以「光标位置不丢」不能只拿倍率格作证。真正的文本格有两个：
  //     · 备注格 `onchange="axisState[i].note=this.value"` —— 不重算不重画（焦点天然不动，改了等于没测）
  //     · 条件格 `onchange="setRowCond(i,this.value)"` —— **会重画本行** → 这才是能证伪「重建冲掉光标」的那一格
  //   改前该格提交后整表 innerHTML 重建 → 焦点掉 BODY、选区归零；改后只换这一行，焦点与选区按身份找回。
  // ★ 踩过的坑：trace 里「轴表折叠」那一步把 <details id="axisFold"> 关上之后，后面所有 focus 断言全部失真
  //   （display:none 子树里 focus() 是空操作 → activeElement 永远停在 BODY，看着就像「局部更新把焦点弄丢了」）。
  //   所以凡是要测焦点/选区的检查，开头一律先把轴表展开。
  function unfold() { var d = document.getElementById("axisFold"); if (d) d.open = true; return d ? d.open : null; }

  function caretCheck() {
    var body = document.getElementById("axisBody");
    var out = { state: "running", pre: !window.AxisUi, fold: unfold() };
    function scan() {
      var el = null, row = -1, td = -1;
      for (var i = 0; i < body.children.length && !el; i++) {
        var tds = body.children[i].children;
        for (var j = 0; j < tds.length; j++) {
          var cand = tds[j].querySelector('input[type=text][onchange^="setRowCond("]');
          if (cand) { el = cand; row = i; td = j; break; }
        }
      }
      return { el: el, row: row, td: td };
    }
    var f = scan();
    out.el = !!f.el; out.via = "预设轴自带的条件格";
    if (!f.el) {
      // 现实：本版 11 个已接入角色的 buff 都没有数值条件门（`condKeysOf(chr)` 全空），所以两条预设轴里
      //   条件格一个都不渲染 —— 「文本格 + 会重画」这一类控件在 UI 上没法凭空出现。
      // 做法：先用应用自己的写回函数给第 5 行落一个条件（等价于用户在那个格子里打字），整表重建一次
      //   让条件格真的长出来，再对它做本次要测的动作（改字符 → 提交 → 看焦点与光标选区）。
      try {
        applyPlan("plan_zanfei");
        var T = (window.Engine && Engine.Cond && Engine.Cond.terms) ? Engine.Cond.terms() : {};
        var tk = Object.keys(T)[0] || "自身生命";
        out.term = tk;
        axisState[5].cond = {}; axisState[5].cond[tk] = 50;   // 先让条件落进这一行（等价于用户已在格子里写过）
        renderAxisTable(); recalc();
        f = scan();
        out.keys5 = (function () { try { return condKeysOfRow(axisState[5]).join(","); } catch (e) { return "?"; } })();
        out.via = "先用 axisState[5].cond 造出条件格（术语 " + tk + "）";
      } catch (e) { out.err2 = String(e); }
    }
    var el = f.el, row = f.row;
    out.td = f.td;
    if (!el) { out.err = "整张轴没有可写的条件格（造完之后仍没有）"; out.state = "done"; return out; }
    // ★ 填进去的串必须是应用自己的解析器认得出的术语。踩过的坑：这里写死 "hp=60"，
    //   而本版术语表里根本没有 hp → setRowCond 解析失败把 r.cond 清空 → 条件格整格消失，
    //   于是测到的是「控件没了」而不是「焦点丢了」（差点把这条当成局部更新的 bug 报出去）。
    out.raw0 = el.value;                                    // 造出来时格子里显示的文字（术语=50）
    out.keysNow = (function () { try { return condKeysOfRow(axisState[row]).join(","); } catch (e) { return "?"; } })();
    out.row = row;
    void el.offsetHeight;                                     // 强制一次布局：刚 innerHTML 重建出来的节点不先量一下，focus() 可能是空操作
    el.focus();
    out.focusedBefore = (document.activeElement === el);
    if (!out.focusedBefore) { out.err = "focus() 没吃住（页面焦点状态问题，本次结论无效，别当成局部更新的丢焦）"; out.state = "done"; return out; }
    // ★ 顺序很要紧：**先改值、后设选区、再派发 change**。反过来（先设选区再赋新值）会被赋值把光标
    //   顶到串尾（Chrome 赋 .value 会把选区压成 [len,len]），那测出来的 [2,2] 什么也证不了。
    //   选区也要落在**够长的串**上：赋 "50" 再 setSelectionRange(3,5) 会被夹成 [2,2]（长度才 2）。
    //   所以这里用应用自己的显示形态「自身生命=50」（7 字符），把光标停在中间 [3,5]：提交后仍是 [3,5] 才算真找回。
    el.value = out.raw0 || (out.keysNow + "=50");
    var k0 = LAST_RES.cum;
    try { el.setSelectionRange(3, 5); out.selSet = [el.selectionStart, el.selectionEnd]; } catch (e) { out.selSet = "抛错:" + String(e).slice(0, 40); }
    el.dispatchEvent(new Event("change", { bubbles: true }));      // 只改字符，模拟「改到一半」就提交
    var after = function () {
      var ae = document.activeElement;
      var o = { activeTag: ae ? (ae.tagName + "/" + (ae.type || "")) : null, inBody: !!(ae && body.contains(ae)),
        sameNode: ae === el, row: -1, td: -1, val: null, sel: null };
      var trs = body.children;
      for (var q = 0; q < trs.length; q++) {
        var tds2 = trs[q].children;
        for (var w = 0; w < tds2.length; w++) {
          var c = tds2[w].querySelector('input[type=text][onchange^="setRowCond("]');
          if (c && c === ae) { o.row = q; o.td = w; o.val = c.value; try { o.sel = [c.selectionStart, c.selectionEnd]; } catch (e) { o.sel = "n/a"; } }
        }
      }
      o.kpiMoved = LAST_RES.cum !== k0;
      o.cellStillThere = !!(document.getElementById("axisBody").querySelector('input[type=text][onchange^="setRowCond("]'));
      o.patch = window.AxisUi ? (AxisUi.perf.lastMode + "/" + AxisUi.perf.lastChanged + "/" + AxisUi.perf.fulls) : null;
      return o;
    };
    if (window.AxisUi) {                        // 改后：合帧要等一帧，用异步口径
      window.__CC = { state: "running", out: out };
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        out.after = after(); out.state = "done"; window.__CC.state = "done";
      }); });
      return "started（读 PERF.readCaret()）";
    }
    out.after = after(); out.state = "done"; return out;
  }
  function readCaret() { return window.__CC ? (window.__CC.state === "done" ? window.__CC.out : { state: "running" }) : null; }


  // ============ 定稿测法：PERF.caret2()（两版同一把尺，不依赖帧） ============
  //   为什么换测法：之前用「派发事件 → 等两帧 → 读焦点」，改后那边偶发读到 BODY。
  //   实测定位到两件事：
  //     ① 值没真变（提交同一个字符串）时 patch 不写 DOM，那一格保持原节点、焦点不动 —— 正常；
  //     ② 值真变了，同步 flush 之后新节点上 **焦点 + 光标选区都原样恢复**（本次实测 sel [1,2] → [1,2]）。
  //   等帧那条读法还额外掺进来说不清的时机问题，所以这里改成：**派发真改动 → 立刻 AxisUi.flush()
  //   （改前没有这一步，它本来就是同步跑完的）→ 同步读** —— 两版同一把尺，而且 flush 跑的就是 rAF
  //   回调里那一段，与用户真实看到的那一次更新一字不差。
  function caret2() {
    var body = document.getElementById("axisBody");
    var out = { vis: document.visibilityState, pre: !window.AxisUi };
    unfold();
    var el = body.querySelector('input[type=text][onchange^="setRowCond("]');
    if (!el) {                                  // 本版已接入角色的 buff 都没有数值条件门 → 条件格不渲染
      try {
        var T = (window.Engine && Engine.Cond && Engine.Cond.terms) ? Engine.Cond.terms() : {};
        var tk = Object.keys(T)[0] || "自身生命";
        applyPlan("plan_zanfei");
        axisState[5].cond = {}; axisState[5].cond[tk] = 50;
        renderAxisTable(); recalc();
        out.primed = tk;
        el = body.querySelector('input[type=text][onchange^="setRowCond("]');
      } catch (e) { out.err0 = String(e); }
    }
    if (!el) { out.err = "造不出条件格"; return out; }
    var tr = el.closest ? el.closest("tr") : null;
    out.row = tr ? [].slice.call(body.children).indexOf(tr) : -1;
    var oldHtml = tr ? tr.innerHTML : null;
    void el.offsetHeight; el.focus();
    out.focusedBefore = (document.activeElement === el);
    if (!out.focusedBefore) { out.err = "focus() 没吃住，本次结论无效"; return out; }
    el.value = "60";                            // 真改动（裸数字：单条件行 Engine.Cond.parse 直接认）
    try { el.setSelectionRange(1, 2); out.selBefore = [el.selectionStart, el.selectionEnd]; }
    catch (e) { out.selBefore = "抛错:" + String(e).slice(0, 40); }
    var k0 = LAST_RES.cum;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    if (window.AxisUi) AxisUi.flush();           // 改后：把 rAF 里那段现在就跑掉（同一份代码）
    var el2 = body.querySelector('input[type=text][onchange^="setRowCond("]');
    var ae = document.activeElement, trs = body.children, r2 = -1, c2 = -1;
    for (var i = 0; i < trs.length; i++) {
      var tds = trs[i].children;
      for (var j = 0; j < tds.length; j++) {
        var c = tds[j].querySelector('input[type=text][onchange^="setRowCond("]');
        if (c && c === ae) { r2 = i; c2 = j; }
      }
    }
    out.after = { activeTag: ae ? (ae.tagName + "/" + (ae.type || "")) : null, inAxisBody: !!(ae && body.contains(ae)),
      row: r2, td: c2, val: (ae && ae.value !== undefined) ? ae.value : null,
      sel: (function () { try { return (ae.selectionStart === null || ae.selectionStart === undefined) ? "n/a" : [ae.selectionStart, ae.selectionEnd]; } catch (e) { return "抛错"; } })(),
      isNewNode: el2 !== el, condNow: JSON.stringify(axisState[out.row] ? axisState[out.row].cond : null) };
    out.rowChangedHtml = (tr && tr.innerHTML !== oldHtml);
    out.perf = window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null;
    // 现网该行 == 整表重建该行？（漏刷自证）
    var live = body.children[out.row] ? body.children[out.row].innerHTML : null;
    renderAxisTable();
    out.rowEqFull = (live === (body.children[out.row] ? body.children[out.row].innerHTML : null));
    return out;
  }


  // ============ 既有交互回归总表：PERF.regress() ============
  //   派单第 5 条点名「必须原样保留」的四件事，一次跑完，并且**改前/改后各跑一遍**：
  //     A 近似机制：轴行内就地勾选 → 立刻重算 → 再改回来数值逐位还原（含勾选框焦点是否还在）
  //     B 轴级输入三件套：目标档位 / 目标阶级 / 武器谐振层数 改完立即重算 + 落存档（用今折守：这条轴的 🎯 条有三个控件）
  //     C A1「[进战] 重新进战（多波次）」伪技能行：只记时刻、**不产生命中**（命中条数不变），但会影响 buff 重新判定（KPI 会变）
  //     D 两条汇总条：🎯 轴级输入 与 ⚠ 近似机制 的文本（含「当前开着 N 项」计数）随勾选同步
  //   每步都同时记「现网该行 DOM == 整表重建的 DOM」→ 局部更新有没有漏刷，一并自证。
  function regBarEq() {                                  // 四条汇总条：现网 vs 重算后应一致
    var bad = [];
    ["resAutoBar", "condBar", "axisInBar", "approxBar"].forEach(function (id) {
      var e = document.getElementById(id); if (!e) { bad.push(id + ":缺"); return; }
      var live = e.innerHTML;
      renderAxisBars ? renderAxisBars() : 0;
      if (live !== e.innerHTML) bad.push(id + ":不等");
    });
    return bad.length ? bad : "四条汇总条 现网==重建 ✓";
  }
  function focusOf() { var a = document.activeElement; return a ? (a.tagName + "/" + (a.type || "")) : null; }
  function regress() {
    var body = document.getElementById("axisBody");
    var out = { pre: !window.AxisUi, steps: [] };
    function snap() { return { rows: axisState.length, kpi: LAST_RES.cum, hits: (LAST_RES.hits || LAST_RES.list || []).length,
      bar: (document.getElementById("approxBar") || {}).textContent, nfnv: fnv(domNorm(body.innerHTML)) }; }
    function push(name, extra) { var s = snap(); for (var k in (extra || {})) s[k] = extra[k]; out.steps.push(s); return s; }
    unfold();
    // A 近似机制：勾掉一项 → 立即重算 → 改回
    applyPlan("plan_zanfei"); if (window.AxisUi) AxisUi.flush();
    var a0 = push("A起点");
    var cb = body.querySelector('input[type=checkbox][onchange^="setApprox("]') ||
             (document.getElementById("approxBar") || {}).querySelector && document.getElementById("approxBar").querySelector('input[type=checkbox][onchange^="setApprox("]');
    if (!cb) { out.A = "找不到近似勾选框"; } else {
      void cb.offsetHeight; cb.focus();
      cb.checked = !cb.checked; cb.dispatchEvent(new Event("change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var a1 = push("A勾掉一项", { focused: document.activeElement === cb, focusTag: focusOf() });
      cb = body.querySelector('input[type=checkbox][onchange^="setApprox("]') || cb;
      if (cb && document.body.contains(cb)) { cb.checked = !cb.checked; cb.dispatchEvent(new Event("change", { bubbles: true })); }
      else { try { Object.keys(FEATURES.approx).forEach(function (k) { delete FEATURES.approx[k]; }); renderAxisTable(); recalc(); } catch (e) { } }
      if (window.AxisUi) AxisUi.flush();
      var a2 = push("A改回来", {});
      out.A = { kpiMoved: a1.kpi !== a0.kpi, restored: a2.kpi === a0.kpi, hitsSame: a2.hits === a0.hits,
        domBack: a2.nfnv === a0.nfnv, focusAfterToggle: a1.focused, barHasCount: /\d+\s*项|开着/.test(String(a1.bar)), bars: regBarEq() };
    }
    // B 轴级输入三件套（今折守这条轴的 🎯 条控件齐）
    applyPlan("plan_jin"); if (window.AxisUi) AxisUi.flush();
    var b0 = push("B起点(今折守)");
    var bar = document.getElementById("axisInBar");
    var bs = bar ? bar.querySelectorAll("select") : [], bi = bar ? bar.querySelectorAll("input") : [];
    out.B = { selects: bs.length, inputs: bi.length };
    if (bs.length) {
      void bs[0].offsetHeight; bs[0].focus();
      bs[0].selectedIndex = (bs[0].selectedIndex + 1) % bs[0].options.length;
      bs[0].dispatchEvent(new Event("change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var b1 = push("B换档位", { focused: document.activeElement === bs[0] });
      out.B.kpiMoved1 = b1.kpi !== b0.kpi; out.B.focus1 = b1.focused;
      // 存档有没有跟着落
      try { var o = JSON.parse(localStorage.getItem(SAVE_KEY)); out.B.savedTier = o && o.AXISIN ? JSON.stringify(o.AXISIN) : null; } catch (e) { out.B.savedErr = String(e); }
    }
    if (bi.length) {
      var tgt = document.getElementById("tgtLevel") || bi[bi.length - 1];
      void tgt.offsetHeight; tgt.focus();
      tgt.value = String((parseFloat(tgt.value) || 100) - 10);
      tgt.dispatchEvent(new Event(tgt === document.getElementById("tgtLevel") ? "input" : "change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var b2 = push("B改阶级/谐振", { focused: document.activeElement === tgt, focusTag: focusOf() });
      out.B.kpiMoved2 = b2.kpi !== b1.kpi; out.B.focus2 = b2.focused;
    }
    out.B.bars = regBarEq();
    // C A1 进战伪技能行
    applyPlan("plan_zanfei"); if (window.AxisUi) AxisUi.flush();
    var c0 = push("C起点");
    var sk = body.children[7] && body.children[7].children[3] ? body.children[7].children[3].querySelector("select") : null;
    var ix = -1;
    if (sk) for (var q = 0; q < sk.options.length; q++) if (String(sk.options[q].value) === "进战") { ix = q; break; }
    if (ix < 0) { out.C = "技能下拉里没有 [进战] 项"; }
    else {
      sk.selectedIndex = ix; sk.dispatchEvent(new Event("change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var c1 = push("C选中进战行", {});
      out.C = { hitsSame: c1.hits === c0.hits, kpiChanged: c1.kpi !== c0.kpi,
        rowIsEnter: (function () { var t = body.children[7]; return t ? /进战/.test(t.textContent) : null; })(),
        rowEqFull: (function () { var live = body.children[7].innerHTML; renderAxisTable(); return live === body.children[7].innerHTML; })() };
      var sk2 = body.children[7].children[3].querySelector("select");
      sk2.selectedIndex = 0; sk2.dispatchEvent(new Event("change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var c2 = push("C改回原技能", {});
      out.C.restored = c2.kpi === c0.kpi; out.C.domBack = c2.nfnv === c0.nfnv;
    }
    out.state = "done";
    return out;
  }


  // ============ 派单第 5 条「必须原样保留」的定点回归：PERF.reg3() ============
  //   与 regress() 的区别（regress 有三处测法站不住，这里逐条修掉，别拿 regress 的读数当结论）：
  //     · 判「有没有重算」不能只看 cum：谐度破坏档位 / 武器谐振改的是**别的字段**，cum 不动是正常的。
  //       这里用 fp(LAST_RES)（整份模拟结果的指纹）判，任何字段变了都看得见。
  //     · 判「改回来数值还原」用同一把指纹逐位比（不是四舍五入后的显示值）。
  //     · 存档有 600ms 节流：改完立刻读 localStorage 读到的是**上一档**。这里显式 saveState(true) 再读。
  //     · 近似勾选要挑**会动数值**的那一项：29 项里 18 项带「（登记）」，勾了不影响计算属正常。
  //     · 进战行还原按**原技能值**还原（selectedIndex=0 是占位项，那样测出来的「没还原」是假报警）。
  function reg3() {
    var body = document.getElementById("axisBody");
    var out = { pre: !window.AxisUi, ver: VER };
    function fp(o) { try { return fnv(JSON.stringify(o)); } catch (e) { return "循环引用"; } }
    function resFp() { return fp(LAST_RES); }
    function fl() { return window.AxisUi ? AxisUi.perf.flushes : -1; }
    function srcFp() {                              // 计算的**输入源**指纹：轴级输入 + 目标 + 队伍 + 近似
      return fp({ A: (typeof AXISIN !== "undefined" ? AXISIN : null), T: (typeof TARGET !== "undefined" ? TARGET : null),
        F: (typeof FEATURES !== "undefined" ? FEATURES.approx : null), P: (typeof CUR_PLAN !== "undefined" ? CUR_PLAN : null) });
    }
    function one(el, kind) {                        // 走真实事件（不碰内部函数）；改后顺手把 rAF 里那段跑掉
      el.dispatchEvent(new Event(kind || "change", { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
    }
    function focusWhere(scope) {
      var a = document.activeElement;
      return { tag: a ? (a.tagName + "/" + (a.type || "")) : null,
               kept: !!(a && scope && scope.contains && scope.contains(a)) };
    }
    unfold();

    // ---- A 近似机制：轴行内就地勾选 → 立即重算 → 再改回来数值逐位还原 ----
    applyPlan("plan_zanfei"); if (window.AxisUi) AxisUi.flush();
    var a0 = resFp(), a0k = LAST_RES.cum;
    var cbs = [].slice.call(body.querySelectorAll('input[type=checkbox][onchange^="setApprox("]'));
    out.A = { inRowCbs: cbs.length };
    for (var i = 0; i < cbs.length && !out.A.found; i++) {
      var cb = cbs[i], was = cb.checked;
      void cb.offsetHeight; cb.focus();
      cb.checked = !was; one(cb);
      var a1 = resFp(), f1 = focusWhere(body);
      if (a1 !== a0) {
        out.A.found = true; out.A.idx = i; out.A.moved = true;
        out.A.focusAfter = f1;
        out.A.barTxt = String((document.getElementById("approxBar") || {}).textContent || "").slice(0, 46);
        var again = [].slice.call(body.querySelectorAll('input[type=checkbox][onchange^="setApprox("]'))[out.A.idx];
        if (again) cb = again;
        cb.checked = was; one(cb);
        out.A.restored = (resFp() === a0);
        out.A.kpiRestored = (LAST_RES.cum === a0k);
      } else {
        cb.checked = was; one(cb);                  // 登记项：勾了不算数 → 还原后试下一项
      }
    }
    if (!out.A.found) out.A.note = "轴行内没有会改变计算结果的近似项（都带「登记」）";

    // ---- B 轴级输入三件套：目标档位 / 目标阶级 / 武器谐振层数（改完立即重算 + 落存档） ----
    applyPlan("plan_jin"); if (window.AxisUi) AxisUi.flush();
    var bar = document.getElementById("axisInBar");
    var b0 = resFp();
    var tier = bar.querySelector("select[onchange^=\"setAxisIn('targetTier'\"]");
    var ly = bar.querySelector("input[onchange^=\"setAxisIn('weaponLy'\"]");
    var tgt = document.getElementById("tgtLevel");
    out.B = { tier: !!tier, weaponLy: !!ly, tgtLevel: !!tgt };
    // ★ 每一步都**重新查控件**、并读「（现在：…）」文本有没有变：上一步 setAxisIn 会把整条 🎯 条重画，
    //   攥着旧引用去 focus() 会打在**脱离文档的节点**上（空操作），第一版就在这里得到过
    //   「谐振层数 focus 落在 SELECT 上」的假结论（改前改后都一样 → 是探针的坑不是产品的坑）。
    function barTxt() { var m = /现在：([\s\S]*)/.exec(String(bar.textContent || "")); return m ? m[1].slice(0, 200) : ""; }
    function stepB(sel, kind, newVal, backVal) {
      if (!sel) return { skipped: "控件不存在" };
      var before = barTxt(), f = fl(), r0 = resFp();
      void sel.offsetHeight; sel.focus();
      var took = (document.activeElement === sel);
      sel.value = String(newVal);
      sel.dispatchEvent(new Event(kind, { bubbles: true }));
      if (window.AxisUi) AxisUi.flush();
      var o = { tookFocus: took, txtChanged: barTxt() !== before, txtNow: barTxt().slice(0, 90),
        resMoved: resFp() !== r0, focus: focusWhere(bar), flushed: window.AxisUi ? (fl() > f) : null };
      // 还原用的控件要**重新查一遍**：上一步 setAxisIn 会把整条 🎯 条重画，攥着的旧引用指向脱离文档的节点，
      //   拿它 focus() 是空操作（这就是第一版测出「谐振层数焦点落在 SELECT 上」的真相，与产品无关）。
      var back = sel;
      if (typeof sel.isConnected === "boolean" && !sel.isConnected) {
        var hb = document.getElementById("axisInBar");
        var pool = (kind === "input" && document.getElementById("tgtLevel")) ? [document.getElementById("tgtLevel")]
          : (hb ? [].slice.call(hb.querySelectorAll("select,input")) : []);
        var want = String(sel.getAttribute("onchange") || sel.getAttribute("oninput") || "");
        for (var z = 0; z < pool.length; z++) {
          if (String(pool[z].getAttribute("onchange") || pool[z].getAttribute("oninput") || "") === want) { back = pool[z]; break; }
        }
      }
      if (back) {
        void back.offsetHeight; back.value = String(backVal);
        back.dispatchEvent(new Event(kind, { bubbles: true }));
        if (window.AxisUi) AxisUi.flush();
        o.restored = resFp() === r0; o.txtBack = barTxt() === before;
      }
      return o;
    }
    out.B.tier = tier ? stepB(bar.querySelector("select[onchange^=\"setAxisIn('targetTier'\"]"), "change",
                              (tier.options[1] || tier.options[0]).value, tier.options[0].value) : { skipped: 1 };
    var ly2 = bar.querySelector("input[onchange^=\"setAxisIn('weaponLy'\"]");
    out.B.ly = ly2 ? stepB(ly2, "change", "0", "-1") : { skipped: 2 };
    out.B.tgt = tgt ? stepB(tgt, tgt.getAttribute("oninput") ? "input" : "change",
                            String((parseFloat(tgt.value) || 100) - 20), tgt.value) : { skipped: 3 };
    try { saveState(true); } catch (e) { try { saveNow(); } catch (e2) { out.B.saveErr = String(e2).slice(0, 60); } }
    try {
      var sv = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
      out.B.saveTopKeys = Object.keys(sv).join(",");
      out.B.saveAXISIN = JSON.stringify(sv.AXISIN === undefined ? "(没有这个字段)" : sv.AXISIN);
      out.B.saveTARGET = JSON.stringify(sv.TARGET === undefined ? "(没有这个字段)" : sv.TARGET).slice(0, 90);
      out.B.saveVerField = sv.v;                    // ★ 存档里版本字段叫 v（值 = SAVE_VER）
      out.B.saveLen = (localStorage.getItem(SAVE_KEY) || "").length;   // ts 每次不同 → 只能比长度/字段，不能比整档指纹
    } catch (e) { out.B.saveReadErr = String(e).slice(0, 80); }

    // ---- C A1「[进战] 重新进战（多波次）」伪技能行：只记时刻、不产生命中 ----
    applyPlan("plan_zanfei"); if (window.AxisUi) AxisUi.flush();
    var c0 = resFp();
    var hitOf = function () { var h = LAST_RES.hits || LAST_RES.list || LAST_RES.rows || []; return h.length; };
    var hit0 = hitOf();
    // ★ td[3] 才是「技能」列：直接 row.querySelector("select") 抓到的是 td[2] 的**角色**下拉，
    //   它的选项里当然没有 [进战] —— 第一版就在这里误报过「技能下拉里没有进战项」。
    var sk = (body.children[7] && body.children[7].children[3]) ? body.children[7].children[3].querySelector("select") : null;
    out.C = { hasSelect: !!sk, rowSkill: sk ? sk.value : null, hitField: Object.keys(LAST_RES).filter(function (k) { return /hit|list|rows/i.test(k); }).join(",") };
    if (sk) {
      var ix = -1, orig = sk.value;
      for (var q = 0; q < sk.options.length; q++) {
        var vv = String(sk.options[q].value);
        if (vv.indexOf("进战") >= 0 || (window.ENTER_SKILL_ID && vv === String(window.ENTER_SKILL_ID))) { ix = q; break; }
      }
      out.C.enterOptFound = ix >= 0;
      out.C.optVals = [].slice.call(sk.options).map(function (x) { return x.value; }).join(",");
      if (ix >= 0) {
        void sk.offsetHeight; sk.focus(); sk.selectedIndex = ix; one(sk);
        var hit1 = hitOf();
        var live = body.children[7].innerHTML; renderAxisTable();
        out.C.hitsBefore = hit0; out.C.hitsAfter = hit1; out.C.noNewHit = hit1 < hit0;
        out.C.rowIsEnter = /进战/.test(String(body.children[7].textContent));
        out.C.rowEqFull = live === body.children[7].innerHTML;
        out.C.resMoved = resFp() !== c0;
        sk = body.children[7].children[3].querySelector("select");
        for (var w = 0; w < sk.options.length; w++) if (String(sk.options[w].value) === String(orig)) { sk.selectedIndex = w; break; }
        one(sk);
        out.C.restored = resFp() === c0;
        out.C.hitsRestored = hitOf() === hit0;
      }
    }
    out.domFp = fnv(domNorm(body.innerHTML));
    out.state = "done";
    return out;
  }


  /* ============================================================
   *  曲线段拆解（v437 · R7 残留「累计曲线数据未变仍全量重算」）
   * ------------------------------------------------------------
   *  尺子完全沿用上面那套：同一个全局账本 __PSEG/__PCNT、同样 N 次取中位数、
   *  每一步之前都 traceReset() 回出厂态并断言「67 行 → KPI 2,481,431」。
   *  新增的只是**更里面的记账点**：
   *    · ECharts 实例方法 setOption / resize（按容器 id 记：chartCum.setOption…）
   *    · effCumSeries（v435 的前缀和，在 recalc 里、renderCum 之前）
   *    · DOM 尺寸读取：offsetWidth/offsetHeight/clientWidth/clientHeight/
   *      getBoundingClientRect/getClientRects 六个读点插桩 —— 被强制同步重排时，
   *      重排那笔耗时就落在这些 getter 里，能单独量出来（记在 __PREAD）
   *  ★ 插桩本身有代价（每次读多两次 performance.now() + 一次累加），所以
   *    「干净计时」与「归因计时」分两轮跑：reads=false 看真实耗时，reads=true 看钱花在哪。
   *  ★ 四个策略实验（cumStrat）在现网页面上**临时**换掉某一块，用来回答
   *    「贵在哪、砍掉哪一块能省多少」，跑完立即还原并重画一次：
   *      A 现状（色带照写 + setOption 照调）
   *      B 只砍色带写入（renderBuffStrip → noop）
   *      C 只砍图表重绘（chartCum.setOption → noop）
   *      D 两个都砍（= 「输入未变整段跳过」的天花板）
   * ============================================================ */
  var CH_IDS = ["chartCum", "chartType", "chartElem", "chartChr"];
  var CA_KEYS = ["effCumSeries", "renderCum", "renderBuffStrip", "chartCum.setOption", "chartCum.resize",
    "runSimulation", "recalc", "uiFlush", "patchAxisRows", "renderAxisTable", "renderAxisBars",
    "renderPies", "buildCalcSheet", "renderKPI", "saveState",
    // ★ v34：三张饼图各自的 setOption（patchOneChart 早就记了账，这里只是把它纳入汇总投影）
    "chartType.setOption", "chartElem.setOption", "chartChr.setOption"];
  var PIE_CHART_KEYS = ["chartType.setOption", "chartElem.setOption", "chartChr.setOption"];

  function chartOf(id) {
    try {
      var el = document.getElementById(id);
      return (el && window.echarts && echarts.getInstanceByDom) ? echarts.getInstanceByDom(el) : null;
    } catch (e) { return null; }
  }
  function patchOneChart(c) {
    if (!c || c.__perfChart) return false;
    c.__perfChart = 1;
    var d = null; try { d = c.getDom(); } catch (e) { }
    var id = (d && d.id) || "chart?";
    ["setOption", "resize"].forEach(function (m) {
      var f = c[m];
      if (typeof f !== "function") return;
      c[m] = function () {
        var a = performance.now();
        var b4 = readTotals();
        try { return f.apply(this, arguments); }
        finally {
          var k = id + "." + m;
          SEG[k] = (SEG[k] || 0) + (performance.now() - a);
          CNT[k] = (CNT[k] || 0) + 1;
          attrAdd(k, readDelta(b4));      // 这一笔「尺寸读取」到底花了几 ms（强制同步重排的落点）
        }
      };
    });
    return true;
  }
  function patchCharts() {
    var got = [];
    CH_IDS.forEach(function (id) { var c = chartOf(id); if (c && patchOneChart(c)) got.push(id); });
    // 兜住「以后才新建」的实例（首次 recalc 之前图表还没 init）
    if (window.echarts && typeof echarts.init === "function" && !echarts.init.__perfInit) {
      var f = echarts.init;
      var w = function () { var c = f.apply(this, arguments); patchOneChart(c); return c; };
      w.__perfInit = 1;
      window.echarts.init = w;
    }
    return { patched: got, live: CH_IDS.map(function (id) { return id + ":" + (chartOf(id) ? 1 : 0); }).join(",") };
  }
  // ---- DOM 尺寸读取插桩（强制同步重排的耗时落点）----
  //   ★ 坑（v31 第一版踩过）：clientWidth/clientHeight 的**宿主原型是 Element**，不是 HTMLElement。
  //     在 HTMLElement.prototype 上找描述符找不到 → 静默没挂钩 → 整轮读到 0 次，
  //     会把「ECharts 没读尺寸」当成结论（实际上它读了，只是没记上账）。
  //     现在按名字到原型链上找**真正持有它的那一层**，并回报挂上了哪几个（hooked 里带 owner）。
  var READ_T = ["offsetWidth", "offsetHeight", "clientWidth", "clientHeight",
    "offsetTop", "offsetLeft", "scrollWidth", "scrollHeight",
    "getBoundingClientRect", "getClientRects"];
  var READ_PROTOS = ["HTMLElement", "Element", "SVGElement"];
  window.__PREAD = window.__PREAD || {};
  window.__PRST = window.__PRST || [];
  window.__PREADBY = window.__PREADBY || {};
  function readOwner(key) {
    for (var i = 0; i < READ_PROTOS.length; i++) {
      var proto = window[READ_PROTOS[i]] && window[READ_PROTOS[i]].prototype;
      if (!proto) continue;
      var d = Object.getOwnPropertyDescriptor(proto, key);
      if (d) return [proto, d, READ_PROTOS[i]];
    }
    return null;
  }
  function readZero() { window.__PREAD = {}; }
  function readSnap() {
    var o = {};
    Object.keys(window.__PREAD).forEach(function (k) {
      var r = window.__PREAD[k];
      o[k] = { n: r.n, ms: r2(r.ms), max: r2(r.max) };
    });
    return o;
  }
  // 当前累计账的浅抄（做差用）
  function readTotals() {
    var o = {};
    Object.keys(window.__PREAD).forEach(function (k) { o[k] = { n: window.__PREAD[k].n, ms: window.__PREAD[k].ms }; });
    return o;
  }
  function readDelta(b4) {
    var out = { n: 0, ms: 0, by: {} };
    Object.keys(window.__PREAD).forEach(function (k) {
      var b = b4[k] || { n: 0, ms: 0 };
      var dn = window.__PREAD[k].n - b.n, dm = window.__PREAD[k].ms - b.ms;
      if (dn > 0) { out.n += dn; out.ms += dm; out.by[k] = { n: dn, ms: r2(dm) }; }
    });
    return out;
  }
  function domReads(on) {
    if (on) {
      if (window.__PRST.length) return { on: true, already: true, hooked: window.__PRST.map(function (r) { return r[1]; }) };
      window.__PRST = [];
      READ_T.forEach(function (key) {
        var own = readOwner(key);
        if (!own) return;
        var proto = own[0], d = own[1];
        var rec = function (ms) {
          var r = window.__PREAD[key] || (window.__PREAD[key] = { ms: 0, n: 0, max: 0 });
          r.ms += ms; r.n++; if (ms > r.max) r.max = ms;
          stackSample(key, ms);
        };
        try {
          if (d.get) {
            var g = d.get;
            Object.defineProperty(proto, key, {
              configurable: true, get: function () {
                var a = performance.now();
                try { return g.call(this); } finally { rec(performance.now() - a); }
              }
            });
            window.__PRST.push([proto, key, d]);
          } else if (typeof d.value === "function") {
            var m = d.value;
            Object.defineProperty(proto, key, {
              configurable: true, writable: true, value: function () {
                var a = performance.now();
                try { return m.apply(this, arguments); } finally { rec(performance.now() - a); }
              }
            });
            window.__PRST.push([proto, key, d]);
          }
        } catch (e) { }
      });
      return { on: true, hooked: window.__PRST.map(function (r) { return r[1]; }) };
    }
    (window.__PRST || []).forEach(function (r) { try { Object.defineProperty(r[0], r[1], r[2]); } catch (e) { } });
    window.__PRST = [];
    return { off: true };
  }
  // ---- ★ v34：`getComputedStyle` 插桩（折进同一个 __PREAD 账本 → 归因表自动含它）----
  //   v437 的教训：曲线跳过后饼图那笔「强制同步重排」在 attrMed 里显示 **0 次读取**，
  //   因为只插了六个几何 getter。实际触发点还包括样式计算（getComputedStyle）——
  //   这类点没记上账，归因就会给出「没人读几何」的假清白。默认不开（每次调用都有开销）。
  window.__PGCS_ORIG = null;
  window.__PGCS_ON = 0;
  function gcsHook(on) {
    if (on) {
      if (window.__PGCS_ON) return { on: true, already: true };
      var f = window.getComputedStyle;
      if (typeof f !== "function") return { on: false, why: "no getComputedStyle" };
      window.__PGCS_ORIG = f;
      window.__PGCS_ON = 1;
      window.getComputedStyle = function () {
        var a = performance.now();
        try { return f.apply(window, arguments); }
        finally {
          var d = performance.now() - a;
          var r = window.__PREAD["getComputedStyle"] || (window.__PREAD["getComputedStyle"] = { ms: 0, n: 0, max: 0 });
          r.ms += d; r.n++; if (d > r.max) r.max = d;
          stackSample("getComputedStyle", d);
        }
      };
      return { on: true, hooked: "getComputedStyle" };
    }
    if (!window.__PGCS_ON) return { off: true, already: true };
    window.getComputedStyle = window.__PGCS_ORIG;
    window.__PGCS_ON = 0;
    return { off: true };
  }
  // 贵的那笔尺寸读取是谁发起的（ms > 1.5 视为「替浏览器结了布局的账」，抓调用栈前几帧）
  window.__PSTACK = [];
  var STACK_FLOOR = 1.5;
  function stackSample(key, ms) {
    if (ms < STACK_FLOOR) return;
    if (window.__PSTACK.length >= 8) return;
    var st = "";
    try { st = String(new Error().stack || "").split("\n").slice(1, 6).join(" | "); } catch (e) { st = "(无栈)"; }
    window.__PSTACK.push({ key: key, ms: r2(ms), at: window.__PSTACK.length, stack: st.slice(0, 900) });
  }
  function stackZero() { window.__PSTACK = []; }
  // ---- 把「尺寸读取」归位到具体函数：谁在脏布局上读尺寸，钱就记在谁头上 ----
  //   ATTR 只放**互不嵌套**的一层（renderBuffStrip 在 renderCum 里面，放两处会重复计数 → 只留外层，
  //   里层用 SEG 的耗时相减就得到）；图表实例方法在 patchOneChart 里单独归因（key = chartCum.setOption…）。
  var ATTR = ["runSimulation", "patchAxisRows", "renderAxisTable", "renderAxisBars", "buildCalcSheet",
    "renderKPI", "renderEchoPanel", "renderWeaponPanel", "renderSetPanel", "renderCum", "renderPies"];
  function attrZero() { window.__PREADBY = {}; }
  function attrSnap() {
    var o = {};
    Object.keys(window.__PREADBY).forEach(function (k) { var r = window.__PREADBY[k]; o[k] = { n: r.n, ms: r2(r.ms) }; });
    return o;
  }
  function attrAdd(key, d) {
    var r = window.__PREADBY[key] || (window.__PREADBY[key] = { n: 0, ms: 0 });
    r.n += d.n; r.ms += d.ms;
  }
  function attrWrap() {
    ATTR.forEach(function (n) {
      var f = window[n];
      if (typeof f !== "function" || f.__attr) return;
      var w = function () {
        var b4 = readTotals();
        try { return f.apply(this, arguments); }
        finally { attrAdd(n, readDelta(b4)); }
      };
      w.__attr = 1;
      window[n] = w;
    });
    return { attr: ATTR };
  }
  // ---- 曲线输入签名：证明「这一轮曲线该画的到底是不是同一张」----
  function cumInputsSig() {
    var r = LAST_RES, cs = (r && r.cumSeries) || [], h = (r && r.hits) || [];
    var zfN = 0, zfLast = "";
    for (var i = 0; i < h.length; i++) if (h[i].zf) { zfN++; zfLast = h[i].zf.yan + "/" + h[i].zf.embers; }
    return {
      n: cs.length, sig: fnv(JSON.stringify(cs)), last: cs.length ? cs[cs.length - 1].cum : null,
      hits: h.length, effN: ((r && r.effDetail) || []).length, zfN: zfN, zfLast: zfLast,
      stackLine: (typeof CB_FILTER === "undefined" ? null : CB_FILTER.stackLine !== false), kpi: r ? r.cum : null
    };
  }
  // ---- 异步逐项：改一格 N 次，每次把曲线段里外各层账抄下来 ----
  //   mode:"changed" = 两个值交替（数据每轮真的变 → 量「必须重画」的成本）
  //   mode:"same"    = 每轮写同一个值（数据一字不变 → 量「白烧」的成本，复用命中就落在这里）
  window.__CA = null;
  function cumA(o) {
    o = o || {};
    var N = o.N || 9, mode = o.mode || "changed", tdIdx = o.tdIdx === undefined ? 6 : o.tdIdx;
    var rowIdx = o.rowIdx === undefined ? 5 : o.rowIdx;
    var withReads = o.reads !== false;
    var withGcs = o.gcs === true;
    var v1 = String(o.val === undefined ? "12.34" : o.val);
    var v2 = String(o.val2 === undefined ? r2(parseFloat(v1) + 7.13) : o.val2);
    var pc = patchCharts();
    if (withReads) { domReads(true); attrWrap(); attrZero(); }
    if (withGcs) gcsHook(true);
    var items = [];
    window.__CA = { state: "running", N: N, mode: mode, reads: withReads, gcs: withGcs, items: items, pc: pc, ver: VER };
    (function loop(i) {
      if (i >= N) {
        if (withReads) domReads(false);
        if (withGcs) gcsHook(false);
        var f = function (k) { return r2(med(items.map(function (x) { return x.seg[k] || 0; }))); };
        var rf = function (k) { return r2(med(items.map(function (x) { return (x.read[k] || {}).ms || 0; }))); };
        var rn = function (k) { return med(items.map(function (x) { return (x.read[k] || {}).n || 0; })); };
        var sigs = {};
        items.forEach(function (x) { sigs[x.sig.sig] = 1; });
        window.__CA.summary = {
          N: N, mode: mode, reads: withReads, rows: axisState.length, kpi: Math.round(LAST_RES.cum),
          syncMed: r2(med(items.map(function (x) { return x.sync; }))),
          syncMin: r2(Math.min.apply(null, items.map(function (x) { return x.sync; }))),
          syncMax: r2(Math.max.apply(null, items.map(function (x) { return x.sync; }))),
          e2eMed: r2(med(items.map(function (x) { return x.e2e; }))),
          e2eMin: r2(Math.min.apply(null, items.map(function (x) { return x.e2e; }))),
          e2eMax: r2(Math.max.apply(null, items.map(function (x) { return x.e2e; }))),
          segMed: {}, segMax: {}, callsMed: {}, readMed: {}, readN: {},
          distinctCurveInputs: Object.keys(sigs).length,   // 期望：changed=2、same=1（曲线输入真的变/没变）
          patched: pc.patched
        };
        CA_KEYS.forEach(function (k) {
          var v = items.map(function (x) { return x.seg[k] || 0; });
          window.__CA.summary.segMed[k] = r2(med(v));
          window.__CA.summary.segMax[k] = r2(Math.max.apply(null, v));
          window.__CA.summary.callsMed[k] = med(items.map(function (x) { return (x.cnt[k] || 0); }));
        });
        ["offsetWidth", "offsetHeight", "clientWidth", "clientHeight", "getBoundingClientRect", "getClientRects", "getComputedStyle"].forEach(function (k) {
          window.__CA.summary.readMed[k] = rf(k); window.__CA.summary.readN[k] = rn(k);
        });
        // 尺寸读取归因：每个函数/图表方法里读到几次、花了几 ms
        var attrKeys = {};
        items.forEach(function (x) { Object.keys(x.attr || {}).forEach(function (k) { attrKeys[k] = 1; }); });
        // 贵的那笔尺寸读取的**调用栈**（谁在脏布局上读尺寸 → 决定改法是"缓存宽高"还是"先结清布局"）
        var stSeen = {}, stList = [];
        items.forEach(function (x) {
          (x.stacks || []).forEach(function (s) {
            var k2 = s.key + "|" + s.stack;
            if (!stSeen[k2]) { stSeen[k2] = 1; stList.push(s); }
          });
        });
        window.__CA.summary.stacks = stList.slice(0, 8);
        window.__CA.summary.attrMed = {};
        Object.keys(attrKeys).forEach(function (k) {
          window.__CA.summary.attrMed[k] = {
            n: med(items.map(function (x) { return (x.attr[k] || {}).n || 0; })),
            ms: r2(med(items.map(function (x) { return (x.attr[k] || {}).ms || 0; })))
          };
        });
        // ★ v34：饼图段单独投影（renderPies ms / 三张图 setOption 次数与 ms / 尺寸读取归因）
        (function () {
          var pm = window.__CA.summary, pie = { perChart: {}, setOptionCalls: 0, setOptionMs: 0, renderPies: pm.segMed.renderPies };
          PIE_CHART_KEYS.forEach(function (k) {
            var id = k.split(".")[0];
            var o = { ms: pm.segMed[k] || 0, calls: med(items.map(function (x) { return (x.cnt[k] || 0); })),
              readsN: (pm.attrMed[k] || { n: 0 }).n, readsMs: (pm.attrMed[k] || { ms: 0 }).ms };
            pie.perChart[id] = o;
            pie.setOptionCalls += o.calls;
            pie.setOptionMs = r2(pie.setOptionMs + o.ms);
          });
          pie.callsRenderPies = med(items.map(function (x) { return (x.cnt.renderPies || 0); }));
          pie.readsN_renderPies = (pm.attrMed.renderPies || { n: 0 }).n;
          pie.readsMs_renderPies = (pm.attrMed.renderPies || { ms: 0 }).ms;
          pie.gcsMed = pm.readMed.getComputedStyle || 0;
          pie.gcsN = pm.readN.getComputedStyle || 0;
          pm.pie = pie;
        })();
        // 曲线段派生量（三段相加≈整段，差额是 JS 胶水与插桩自身开销）
        var s = window.__CA.summary.segMed;
        window.__CA.summary.derived = {
          cumTotal: s.renderCum,
          strip: s.renderBuffStrip,
          setOption: s["chartCum.setOption"],
          // 图表段以外的那点胶水（色带 + pts map + option 字面量 + 闭包）：renderCum 自己减掉 setOption
          jsOutsideOption: r2(s.renderCum - s["chartCum.setOption"]),
          e2eMinusSync: r2(window.__CA.summary.e2eMed - window.__CA.summary.syncMed)
        };
        window.__CA.state = "done";
        // 收尾：把改过的格子写回原值（后面还有 traceReset 复位，这里只是不留脏值）
        try { var cc = ctl(tdIdx, rowIdx); if (cc) { cc.value = v1; cc.dispatchEvent(new Event("change", { bubbles: true })); } } catch (e) { }
        return;
      }
      var c = ctl(tdIdx, rowIdx);
      if (!c) { window.__CA.err = "no ctl"; window.__CA.state = "done"; if (withReads) domReads(false); return; }
      zero(); readZero(); if (withReads) { attrZero(); stackZero(); }
      var v = (mode === "same") ? v1 : ((i % 2) ? v2 : v1);
      var t0 = performance.now();
      c.value = v;
      c.dispatchEvent(new Event("change", { bubbles: true }));
      var t1 = performance.now();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var t2 = performance.now();
          var rd = readSnap(), sg = {}, cnt = {}, sig = null, att = withReads ? attrSnap() : {};
          try { sig = cumInputsSig(); } catch (e) { sig = { err: String(e) }; }
          Object.keys(SEG).forEach(function (k) { sg[k] = SEG[k]; cnt[k] = CNT[k]; });
          items.push({ sync: r2(t1 - t0), e2e: r2(t2 - t0), seg: sg, cnt: cnt, read: rd, attr: att, stacks: withReads ? window.__PSTACK.slice(0, 3) : [], sig: sig, kpi: Math.round(LAST_RES.cum) });
          loop(i + 1);
        });
      });
    })(0);
    return "started";
  }
  function readCA() {
    if (!window.__CA) return null;
    if (window.__CA.state === "done") {
      return { state: "done", summary: window.__CA.summary, err: window.__CA.err, tail: window.__CA.items.slice(-2) };
    }
    return { state: "running", n: window.__CA.items.length };
  }
  // ---- 策略实验：现网页面上临时砍掉某一块，看省多少（跑完还原）----
  window.__CS = null;
  function cumStrat(o) {
    o = o || {};
    var N = o.N || 9;
    var realStrip = window.renderBuffStrip, realCum = window.renderCum;
    var cc = chartOf("chartCum");
    var realSet = cc ? cc.setOption : null;
    var out = { state: "running", N: N, rows: axisState.length };
    function timeIt(label, patch, restore) {
      var r = [];
      patch();
      try {
        for (var i = 0; i < N; i++) {
          zero();
          var t0 = performance.now();
          window.renderCum(LAST_RES);
          r.push(r2(performance.now() - t0));
        }
      } finally { restore(); }
      out[label] = { med: r2(med(r)), min: r2(Math.min.apply(null, r)), max: r2(Math.max.apply(null, r)) };
      var s = {}; Object.keys(SEG).forEach(function (k) { s[k] = r2(SEG[k]); });
      out[label].segLast = s;
    }
    // 每次都重新走一遍链路包装，保证 timeIt 量的还是同一口径（renderCum 已被探针包过 → 直接用包装后的）
    timeIt("A_现状", function () { }, function () { });
    timeIt("B_不写色带", function () { window.renderBuffStrip = function () { return; }; }, function () { window.renderBuffStrip = realStrip; });
    timeIt("C_不调图表", function () { if (cc) cc.setOption = function () { }; }, function () { if (cc && realSet) cc.setOption = realSet; });
    timeIt("D_两者都不", function () { window.renderBuffStrip = function () { return; }; if (cc) cc.setOption = function () { }; },
      function () { window.renderBuffStrip = realStrip; if (cc && realSet) cc.setOption = realSet; });
    // 还原后正常重画一次，页面回到真实状态
    try { recalc(); } catch (e) { }
    out.state = "done";
    out.kpiAfter = Math.round(LAST_RES.cum);
    return out;
  }
  // ---- 通用回路：改一格 N 次（等两帧），中途临时换掉某一块，报同一套账 ----
  //   install() 在每轮开始前装好，restore() 在整串测完后拆掉（只影响这段测量，不改现网文件）
  function cumTest(o) {
    o = o || {};
    var N = o.N || 9, tdIdx = o.tdIdx === undefined ? 6 : o.tdIdx, rowIdx = o.rowIdx === undefined ? 5 : o.rowIdx;
    var v1 = String(o.val === undefined ? "12.34" : o.val);
    var v2 = String(o.val2 === undefined ? r2(parseFloat(v1) + 7.13) : o.val2);
    var items = [];
    return new Promise(function (resolve) {
      patchCharts(); domReads(true); attrWrap();
      if (o.install) o.install();
      (function loop(i) {
        if (i >= N) {
          if (o.restore) { try { o.restore(); } catch (e) { } }
          domReads(false);
          var g = function (k) { return r2(med(items.map(function (x) { return x.seg[k] || 0; }))); };
          var a = function (k, f) { return r2(med(items.map(function (x) { return ((x.attr[k] || {})[f]) || 0; }))); };
          var rdMs = function () {
            var t = 0;
            items.forEach(function (x) { var s = 0; Object.keys(x.read).forEach(function (k) { s += x.read[k].ms; }); t = Math.max(t, s); });
            return r2(t);
          };
          resolve({
            label: o.label || "", N: N, rows: axisState.length, kpi: Math.round(LAST_RES.cum),
            stacks: (function () {
              var seen = {}, out = [];
              items.forEach(function (x) { (x.stacks || []).forEach(function (s) { var k = s.key + "|" + s.stack; if (!seen[k]) { seen[k] = 1; out.push(s); } }); });
              return out.slice(0, 6);
            })(),
            syncMed: r2(med(items.map(function (x) { return x.sync; }))),
            e2eMed: r2(med(items.map(function (x) { return x.e2e; }))),
            e2eMin: r2(Math.min.apply(null, items.map(function (x) { return x.e2e; }))),
            e2eMax: r2(Math.max.apply(null, items.map(function (x) { return x.e2e; }))),
            renderCum: g("renderCum"), strip: g("renderBuffStrip"), setOption: g("chartCum.setOption"),
            recalc: g("recalc"), sim: g("runSimulation"),
            // ★ v34：饼图段（三张图分别记账，这里给合计 + 各自的次数）
            renderPies: g("renderPies"),
            pieSetOption: r2(g("chartType.setOption") + g("chartElem.setOption") + g("chartChr.setOption")),
            pieSetOptionCalls: med(items.map(function (x) {
              return (x.cnt["chartType.setOption"] || 0) + (x.cnt["chartElem.setOption"] || 0) + (x.cnt["chartChr.setOption"] || 0);
            })),
            pieCalls: med(items.map(function (x) { return (x.cnt.renderPies || 0); })),
            readMsSetOption: a("chartCum.setOption", "ms"), readNSetOption: a("chartCum.setOption", "n"),
            readMsRenderCum: a("renderCum", "ms"), readNRenderCum: a("renderCum", "n"),
            readMsTotal: rdMs(),
            tail: items.slice(-2)
          });
          return;
        }
        var c = ctl(tdIdx, rowIdx);
        if (!c) { resolve({ label: o.label || "", err: "no ctl" }); return; }
        zero(); readZero(); attrZero(); stackZero();
        var v = (o.mode === "same") ? v1 : ((i % 2) ? v2 : v1);
        var t0 = performance.now();
        c.value = v;
        c.dispatchEvent(new Event("change", { bubbles: true }));
        var t1 = performance.now();
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            var t2 = performance.now();
            var sg = {}, cnt = {}, rd = readSnap(), at = attrSnap();
            Object.keys(SEG).forEach(function (k) { sg[k] = SEG[k]; cnt[k] = CNT[k]; });
            items.push({ sync: r2(t1 - t0), e2e: r2(t2 - t0), seg: sg, cnt: cnt, read: rd, attr: at, stacks: window.__PSTACK.slice(0, 3) });
            loop(i + 1);
          });
        });
      })(0);
    });
  }
  // ---- 天花板：曲线段整段跳过 / 只跳色带 / 只跳 setOption / 只算签名 ----
  window.__CC = null;
  function cumCeil(o) {
    o = o || {};
    var N = o.N || 9;
    var realCum = window.renderCum, realStrip = window.renderBuffStrip;
    var cc = chartOf("chartCum"), realSet = cc ? cc.setOption : null;
    var savedCum = null, savedStrip = null, savedSet = null;
    function cut(which) {
      return {
        install: function () {
          savedCum = window.renderCum; savedStrip = window.renderBuffStrip; savedSet = cc ? cc.setOption : null;
          if (which === "skip") { window.renderCum = function () { }; }
          if (which === "strip") { window.renderBuffStrip = function () { }; }
          if (which === "option") { if (cc) cc.setOption = function () { }; }
        },
        restore: function () {
          if (savedCum) window.renderCum = savedCum;
          if (savedStrip) window.renderBuffStrip = savedStrip;
          if (savedSet && cc) cc.setOption = savedSet;
          try { recalc(); } catch (e) { }
        }
      };
    }
    var order = ["normal", "skip", "strip", "option"];
    var out = { state: "running", N: N, rows: axisState.length, items: {} };
    window.__CC = out;
    // 「只算签名」的成本：与将来 cumSigNow() 同口径（把 cumSeries 抄成字符串 + FNV32）
    var sigCost = [];
    for (var q = 0; q < N; q++) {
      var r = LAST_RES, cs = r.cumSeries, t9 = performance.now();
      var str = ""; for (var z = 0; z < cs.length; z++) str += cs[z].t + "," + cs[z].cum + ";";
      var h9 = fnv(str);
      sigCost.push(r2(performance.now() - t9));
      if (q === 0) out.sigLen = str.length; out.sigLast = h9;
    }
    out.sigCostMed = r2(med(sigCost));
    var chain = Promise.resolve();
    order.forEach(function (w) {
      chain = chain.then(function () {
        var extra = (w === "normal") ? {} : cut(w);
        return cumTest({ N: N, label: w, install: extra.install, restore: extra.restore }).then(function (v) {
          out.items[w] = v; out.state = "running";
        });
      });
    });
    chain.then(function () { out.state = "done"; }, function (e) { out.err = String(e); out.state = "done"; });
    return out;
  }
  function readCumCeil() { return window.__CC ? (window.__CC.state === "done" ? window.__CC : { state: "running", have: Object.keys(window.__CC.items) }) : null; }
  // ---- 布局欠账记在谁头上：在 renderCum 之前先替浏览器把布局结清，看钱往哪儿搬 ----
  window.__CF = null;
  function cumFlush(o) {
    o = o || {};
    var N = o.N || 9;
    var realCum = null, saved = null;
    var flushLog = [];
    var out = { state: "running", N: N, rows: axisState.length };
    window.__CF = out;
    var chain = Promise.resolve();
    chain = chain.then(function () {
      return cumTest({ N: N, label: "normal" });
    }).then(function (v) { out.items_normal = v; });
    chain = chain.then(function () {
      return cumTest({
        N: N, label: "preflush",
        install: function () {
          saved = window.renderCum;
          flushLog = [];
          var inner = saved;
          window.renderCum = function (res) {
            var a = performance.now();
            void document.body.offsetHeight;          // 把这一帧欠的布局先结清（钱从 ECharts 头上搬到这儿）
            flushLog.push(r2(performance.now() - a));
            return inner.apply(this, arguments);
          };
        },
        restore: function () { if (saved) window.renderCum = saved; try { recalc(); } catch (e) { } }
      });
    }).then(function (v) {
      v.flushMed = r2(med(flushLog)); v.flushMax = r2(Math.max.apply(null, flushLog.length ? flushLog : [0]));
      out.items_preflush = v;
      out.state = "done";
    }, function (e) { out.err = String(e); out.state = "done"; });
    return out;
  }
  function readCumFlush() {
    if (!window.__CF) return null;
    if (window.__CF.state === "done") return window.__CF;
    return { state: "running", have: Object.keys(window.__CF).filter(function (k) { return k.indexOf("items_") === 0; }) };
  }

  // ---- 一条命令跑完两档：PERF.cumBattery() / PERF.readCumBattery() ----
  window.__CB = null;
  function cumBattery(opt) {
    opt = opt || {};
    var N = opt.N || 9;
    var R = { state: "running", ver: VER, N: N, steps: {}, t0: performance.now() };
    window.__CB = R;
    function gate(tag, wantRows, wantKpi) {
      traceReset();
      var p = { rows: axisState.length, kpi: Math.round(LAST_RES.cum) };
      R.steps[tag + "_gate"] = { rows: p.rows, kpi: p.kpi, want: wantKpi, ok: p.kpi === wantKpi && p.rows === wantRows };
      return p.kpi === wantKpi && p.rows === wantRows;
    }
    function step(name, run, read, capMs) {
      return new Promise(function (res) {
        run();
        var t0 = performance.now();
        (function tick() {
          var v = null;
          try { v = read(); } catch (e) { R.steps[name] = { err: String(e) }; return res(); }
          if (v && (v.state === "done" || v.state === "error" || v.err)) { R.steps[name] = v; return res(); }
          if (performance.now() - t0 > (capMs || 90000)) { R.steps[name] = { err: "等超时", got: v }; return res(); }
          setTimeout(tick, 60);
        })();
      });
    }
    function run67() {
      return new Promise(function (res) {
        var chain = Promise.resolve();
        chain = chain.then(function () { gate("67起手", 67, 2481431); R.steps["nodes67"] = nodes(); });
        chain = chain.then(function () { gate("67门A", 67, 2481431); return step("changed67_clean", function () { cumA({ N: N, mode: "changed", reads: false }); }, readCA); });
        chain = chain.then(function () { return step("changed67_reads", function () { cumA({ N: N, mode: "changed", reads: true }); }, readCA); });
        chain = chain.then(function () { gate("67门B", 67, 2481431); return step("same67_clean", function () { cumA({ N: N, mode: "same", reads: false }); }, readCA); });
        chain = chain.then(function () { return step("same67_reads", function () { cumA({ N: N, mode: "same", reads: true }); }, readCA); });
        chain = chain.then(function () { return step("ceil67", function () { cumCeil({ N: N }); }, readCumCeil); });
        chain = chain.then(function () { return step("flush67", function () { cumFlush({ N: N }); }, readCumFlush); });
        chain.then(function () { R.steps["strat67"] = cumStrat({ N: N }); res(); }, function (e) { R.steps.err = String(e); res(); });
      });
    }
    function run268() {
      return new Promise(function (res) {
        var chain = Promise.resolve();
        chain = chain.then(function () { gate("268起手", 67, 2481431); R.steps.longAxis = longAxis(1, 67, 4); R.steps.rows268 = axisState.length; R.steps["nodes268"] = nodes(); });
        chain = chain.then(function () { return step("changed268_clean", function () { cumA({ N: N, mode: "changed", reads: false }); }, readCA); });
        chain = chain.then(function () { return step("changed268_reads", function () { cumA({ N: N, mode: "changed", reads: true }); }, readCA); });
        chain = chain.then(function () { return step("same268_clean", function () { cumA({ N: N, mode: "same", reads: false }); }, readCA); });
        chain = chain.then(function () { return step("same268_reads", function () { cumA({ N: N, mode: "same", reads: true }); }, readCA); });
        chain = chain.then(function () { return step("ceil268", function () { cumCeil({ N: N }); }, readCumCeil); });
        chain = chain.then(function () { return step("flush268", function () { cumFlush({ N: N }); }, readCumFlush); });
        chain.then(function () { R.steps["strat268"] = cumStrat({ N: N }); res(); }, function (e) { R.steps.err = String(e); res(); });
      });
    }
    return new Promise(function (resolve) {
      var chain = Promise.resolve();
      chain = chain.then(run67).then(run268);
      chain.then(function () { gate("末67", 67, 2481431); R.totalMs = r2(performance.now() - R.t0); R.state = "done"; resolve("done"); },
        function (e) { R.err = String(e); R.state = "done"; resolve("err"); });
    });
  }
  function readCumBattery() {
    return window.__CB ? (window.__CB.state === "done" ? window.__CB : { state: "running", steps: Object.keys(window.__CB.steps) }) : null;
  }
  // ---- 摘要：把 cumBattery 的结果压成可直接抄进报告的表（纯投影，不新造尺子）----
  //   PERF.cumDigest(PERF.readCumBattery())；也可以喂任何一份已跑完的 __CB 结构（含落盘的旧结果）
  function cumDigest(B) {
    B = B || window.__CB;
    if (!B || !B.steps) return { err: "还没有 cumBattery 结果" };
    var S = B.steps;
    function one(k) {
      var v = S[k];
      if (!v || !v.summary) return v || null;
      var m = v.summary, a = m.attrMed || {};
      return {
        rows: m.rows, distinctCurveInputs: m.distinctCurveInputs,
        sync: m.syncMed, e2e: m.e2eMed, e2eMin: m.e2eMin, e2eMax: m.e2eMax,
        recalc: m.segMed.recalc, sim: m.segMed.runSimulation,
        renderCum: m.segMed.renderCum, strip: m.segMed.renderBuffStrip,
        setOption: m.segMed["chartCum.setOption"], pies: m.segMed.renderPies,
        effCumSeries: m.segMed.effCumSeries, jsOutsideOption: m.derived.jsOutsideOption,
        尺寸读取次数_setOption: a["chartCum.setOption"] ? a["chartCum.setOption"].n : null,
        尺寸读取ms_setOption: a["chartCum.setOption"] ? a["chartCum.setOption"].ms : null,
        尺寸读取ms_renderCum: a.renderCum ? a.renderCum.ms : null,
        callsSetOption: m.callsMed["chartCum.setOption"], callsRecalc: m.callsMed.recalc
      };
    }
    function oneTest(v) {
      if (!v) return null;
      return {
        rows: v.rows, e2e: v.e2eMed, renderCum: v.renderCum, strip: v.strip, setOption: v.setOption,
        recalc: v.recalc, 尺寸读取ms_setOption: v.readMsSetOption, 尺寸读取n_setOption: v.readMsSetOption ? v.readNSetOption : 0,
        尺寸读取ms_renderCum: v.readMsRenderCum
      };
    }
    var out = { ver: B.ver, N: B.N, totalMs: B.totalMs, gates: {}, rows268: S.rows268, nodes: { n67: S.nodes67, n268: S.nodes268 } };
    Object.keys(S).forEach(function (k) { if (/_gate$/.test(k)) out.gates[k] = S[k]; });
    out.changed67 = one("changed67_clean"); out.changed67_reads = one("changed67_reads");
    out.same67 = one("same67_clean"); out.same67_reads = one("same67_reads");
    out.changed268 = one("changed268_clean"); out.changed268_reads = one("changed268_reads");
    out.same268 = one("same268_clean"); out.same268_reads = one("same268_reads");
    var c = S.ceil67, c2 = S.ceil268, f = S.flush67, f2 = S.flush268;
    function ceilOf(C) {
      if (!C || !C.items) return null;
      var o = { sigCostMed: C.sigCostMed, sigLen: C.sigLen };
      Object.keys(C.items).forEach(function (k) { o[k] = oneTest(C.items[k]); });
      return o;
    }
    out.ceil67 = ceilOf(c); out.ceil268 = ceilOf(c2);
    out.flush67 = f ? { normal: oneTest(f.items_normal), preflush: oneTest(f.items_preflush), flushMed: f.items_preflush ? f.items_preflush.flushMed : null, flushMax: f.items_preflush ? f.items_preflush.flushMax : null } : null;
    out.flush268 = f2 ? { normal: oneTest(f2.items_normal), preflush: oneTest(f2.items_preflush), flushMed: f2.items_preflush ? f2.items_preflush.flushMed : null, flushMax: f2.items_preflush ? f2.items_preflush.flushMax : null } : null;
    out.strat67 = S.strat67; out.strat268 = S.strat268;
    return out;
  }

  // ============ ★ v34：饼图段（renderPies）专用电池 ============
  //   为什么单独一条：v437 的 cumBattery 只把「曲线段」拆开，饼图那一格在 `segMed.renderPies` 里
  //   只有一个总数，看不出「三张图各调几次 setOption、谁在读几何」。这里沿用**同一把尺**：
  //   同一个 cumA 回路（改一格 N 次、等两帧、取中位数）、同一套基线门、同一个全局账本。
  window.__PC = null;
  function pieCeil(o) {
    o = o || {};
    var N = o.N || 9;
    var R = { state: "running", N: N, rows: axisState.length, items: {} };
    window.__PC = R;
    var saved = null;
    function skipOn() { saved = window.renderPies; window.renderPies = function () { return; }; }
    function skipOff() { if (saved) window.renderPies = saved; saved = null; try { recalc(); } catch (e) { } }
    var chain = Promise.resolve();
    ["changed", "same"].forEach(function (mode) {
      chain = chain.then(function () { return cumTest({ N: N, mode: mode, label: mode + "_normal" }); })
        .then(function (v) { R.items[mode + "_normal"] = v; });
      chain = chain.then(function () {
        return cumTest({ N: N, mode: mode, label: mode + "_skipPies", install: skipOn, restore: skipOff });
      }).then(function (v) { R.items[mode + "_skipPies"] = v; });
    });
    chain.then(function () { R.state = "done"; }, function (e) { R.err = String(e); R.state = "done"; });
    return R;
  }
  function readPieCeil() {
    if (!window.__PC) return null;
    if (window.__PC.state === "done") return window.__PC;
    return { state: "running", have: Object.keys(window.__PC.items) };
  }
  // 布局欠账记在谁头上（饼图版）：在 renderPies 之前先替浏览器把这一帧的布局结清，看钱往哪儿搬
  window.__PF = null;
  function pieFlush(o) {
    o = o || {};
    var N = o.N || 9;
    var R = { state: "running", N: N, rows: axisState.length, items: {} };
    window.__PF = R;
    var saved = null, flushLog = [];
    var chain = Promise.resolve();
    chain = chain.then(function () { return cumTest({ N: N, mode: "same", label: "same_normal" }); })
      .then(function (v) { R.items.same_normal = v; });
    chain = chain.then(function () {
      return cumTest({
        N: N, mode: "same", label: "same_preflush",
        install: function () {
          saved = window.renderPies; flushLog = [];
          window.renderPies = function (ag) {
            var a = performance.now();
            void document.body.offsetHeight;              // 先结清这一帧欠的布局
            flushLog.push(r2(performance.now() - a));
            return saved.apply(this, arguments);
          };
        },
        restore: function () { if (saved) window.renderPies = saved; saved = null; try { recalc(); } catch (e) { } }
      });
    }).then(function (v) {
      v.flushMed = r2(med(flushLog.length ? flushLog : [0]));
      v.flushMax = r2(Math.max.apply(null, flushLog.length ? flushLog : [0]));
      R.items.same_preflush = v; R.state = "done";
    }, function (e) { R.err = String(e); R.state = "done"; });
    return R;
  }
  function readPieFlush() {
    if (!window.__PF) return null;
    if (window.__PF.state === "done") return window.__PF;
    return { state: "running", have: Object.keys(window.__PF.items) };
  }
  // 一条命令跑四档：67/268 行 × same/changed（带尺寸读取归因 + getComputedStyle），再补天花板
  window.__PB = null;
  function pieBattery(opt) {
    opt = opt || {};
    var N = opt.N || 9;
    var R = { state: "running", ver: VER, N: N, steps: {}, t0: performance.now() };
    window.__PB = R;
    function gate(tag, wantRows, wantKpi) {
      traceReset();
      var p = { rows: axisState.length, kpi: Math.round(LAST_RES.cum) };
      R.steps[tag + "_gate"] = { rows: p.rows, kpi: p.kpi, want: wantKpi, ok: p.kpi === wantKpi && p.rows === wantRows };
      return p.kpi === wantKpi && p.rows === wantRows;
    }
    function step(name, run, read, capMs) {
      return new Promise(function (res) {
        run();
        var t0 = performance.now();
        (function tick() {
          var v = null;
          try { v = read(); } catch (e) { R.steps[name] = { err: String(e) }; return res(); }
          if (v && (v.state === "done" || v.err)) { R.steps[name] = v; return res(); }
          if (performance.now() - t0 > (capMs || 90000)) { R.steps[name] = { err: "等超时", got: v }; return res(); }
          setTimeout(tick, 60);
        })();
      });
    }
    function four(prefix) {
      var chain = Promise.resolve();
      // changed 档：数据每轮真的变（必须重画）—— 判等**不该**命中
      chain = chain.then(function () {
        return step(prefix + "_changed_reads", function () {
          cumA({ N: N, mode: "changed", reads: true, gcs: true });
        }, readCA);
      });
      // same 档：每轮写同一个值（数据一字不变）—— 判等命中，这就是本次要吃掉的残留本体
      chain = chain.then(function () {
        return step(prefix + "_same_reads", function () {
          cumA({ N: N, mode: "same", reads: true, gcs: true });
        }, readCA);
      });
      // 干净计时（插桩全关）：与改前/改后同口径的真实耗时
      chain = chain.then(function () {
        return step(prefix + "_changed_clean", function () {
          cumA({ N: N, mode: "changed", reads: false });
        }, readCA);
      });
      chain = chain.then(function () {
        return step(prefix + "_same_clean", function () {
          cumA({ N: N, mode: "same", reads: false });
        }, readCA);
      });
      return chain;
    }
    return new Promise(function (resolve) {
      var chain = Promise.resolve();
      chain = chain.then(function () { gate("67起手", 67, 2481431); R.steps.nodes67 = nodes(); });
      chain = chain.then(function () { return four("p67"); });
      chain = chain.then(function () { return step("ceil67", function () { pieCeil({ N: N }); }, readPieCeil); });
      chain = chain.then(function () {
        gate("回67", 67, 2481431); R.steps.longAxis = longAxis(1, 67, 4); R.steps.rows268 = axisState.length;
      });
      chain = chain.then(function () { return four("p268"); });
      chain = chain.then(function () { return step("ceil268", function () { pieCeil({ N: N }); }, readPieCeil, 120000); });
      chain.then(function () {
        gate("末67", 67, 2481431); R.totalMs = r2(performance.now() - R.t0); R.state = "done"; resolve("done");
      }, function (e) { R.err = String(e); R.state = "done"; resolve("err"); });
    });
  }
  function readPieBattery() {
    return window.__PB ? (window.__PB.state === "done" ? window.__PB : { state: "running", steps: Object.keys(window.__PB.steps) }) : null;
  }
  // 投影成可直接抄进报告的表（纯投影，不新造尺子）
  function pieDigest(B) {
    B = B || window.__PB;
    if (!B || !B.steps) return { err: "还没有 pieBattery 结果" };
    var S = B.steps;
    function one(k) {
      var v = S[k];
      if (!v || !v.summary) return v || null;
      var m = v.summary, pie = m.pie || {};
      return {
        rows: m.rows, distinct: m.distinctCurveInputs, kpi: m.kpi,
        e2e: m.e2eMed, e2eMin: m.e2eMin, e2eMax: m.e2eMax, sync: m.syncMed,
        recalc: m.segMed.recalc, sim: m.segMed.runSimulation, renderCum: m.segMed.renderCum,
        renderPies: m.segMed.renderPies, pieCalls: pie.callsRenderPies,
        pieSetOptionCalls: pie.setOptionCalls, pieSetOptionMs: pie.setOptionMs,
        perChart: pie.perChart, reads_renderPies: { n: pie.readsN_renderPies, ms: pie.readsMs_renderPies },
        gcs: { n: pie.gcsN, ms: pie.gcsMed },
        readMed: m.readMed, attr: { renderPies: (m.attrMed || {}).renderPies,
          chartType: (m.attrMed || {})["chartType.setOption"], chartElem: (m.attrMed || {})["chartElem.setOption"],
          chartChr: (m.attrMed || {})["chartChr.setOption"], recalc: (m.attrMed || {}).recalc }
      };
    }
    function ceilOf(C) {
      if (!C || !C.items) return null;
      var o = {};
      Object.keys(C.items).forEach(function (k) {
        var v = C.items[k];
        o[k] = v ? { e2e: v.e2eMed, e2eMin: v.e2eMin, e2eMax: v.e2eMax, renderCum: v.renderCum,
          pies: v.renderPies, setOption: v.setOption, recalc: v.recalc, sim: v.sim,
          readsN: v.readNRenderCum, readsMs: v.readMsRenderCum, err: v.err } : null;
      });
      return o;
    }
    var out = { ver: B.ver, N: B.N, totalMs: B.totalMs, rows268: S.rows268, nodes: S.nodes67, gates: {} };
    Object.keys(S).forEach(function (k) { if (/_gate$/.test(k)) out.gates[k] = S[k]; });
    ["p67_changed_reads", "p67_same_reads", "p67_changed_clean", "p67_same_clean",
     "p268_changed_reads", "p268_same_reads", "p268_changed_clean", "p268_same_clean"].forEach(function (k) {
      out[k] = one(k);
    });
    out.ceil67 = ceilOf(S.ceil67); out.ceil268 = ceilOf(S.ceil268);
    return out;
  }

  // ============ 一条命令跑完整套计时电池：PERF.battery() / PERF.readBattery() ============
  //   为什么要串成一个函数：手工一项项点，改前/改后两轮很容易漏项、顺序不同、或者中途轴被重置
  //   （真的踩过：读出来的 268 行数字其实是 67 行的，因为中间一次 applyPlan 把轴换掉了），
  //   所以这里每一步都**自带 rows 与基线门**，跑出来的 JSON 可以直接抄进报告。
  //   用法：PERF.battery()   → 轮询 PERF.readBattery()（约 60~90 秒，中途别点页面）
  window.__BAT = null;
  function battery(opt) {
    opt = opt || {};
    var R = { state: "running", ver: VER, pre: !window.AxisUi, t0: performance.now(), steps: {}, N: opt.N || 9 };
    window.__BAT = R;
    function gate(tag, wantRows, wantKpi) {
      // 每段测量前都回到**同一个出厂默认态**（清档 → 重载 → 载预设轴），不然中间某一步把
      // 近似/轴级输入改了，后面的秒数量的就不是同一条轴了（trace 那边同理）。
      traceReset();                              // traceReset 不返回值（它只做复位），这里自己读数
      var p = { rows: axisState.length, kpi: Math.round(LAST_RES.cum) };
      R.steps[tag + "_gate"] = { rows: p.rows, kpi: p.kpi, want: wantKpi, ok: p.kpi === wantKpi && p.rows === wantRows };
      return p.kpi === wantKpi && p.rows === wantRows;
    }
    function step(name, run, read, capMs) {
      return new Promise(function (res) {
        run();
        var t0 = performance.now();
        (function tick() {
          var v = null;
          try { v = read(); } catch (e) { R.steps[name] = { err: String(e) }; return res(); }
          if (v) { try { if (v && typeof v === "object" && v.rows === undefined) v.rows = axisState.length; } catch (e) { } R.steps[name] = v; return res(); }
          if (performance.now() - t0 > (capMs || 60000)) { R.steps[name] = { err: "等超时" }; return res(); }
          setTimeout(tick, 60);
        })();
      });
    }
    var done = function (v) { return (v && v.state === "done") ? (v.summary || v) : null; };
    return new Promise(function (resolve) {
      var chain = Promise.resolve();
      chain = chain.then(function () { gate("起手", 67, 2481431); R.steps.nodes67_pre = nodes(); });
      chain = chain.then(function () { return step("mul67", function () { zero(); runA(6, "12.34", 5, R.N); }, function () { return done(readA()); }); });
      chain = chain.then(function () { return step("time67", function () { zero(); runA(1, "5.55", 5, R.N); }, function () { return done(readA()); }); });
      chain = chain.then(function () { zero(); R.steps.longAxis = longAxis(1, 67, 4); R.steps.rows268 = axisState.length; R.steps.nodes268 = nodes(); });
      chain = chain.then(function () { return step("mul268", function () { zero(); runA(6, "12.34", 5, R.N); }, function () { return done(readA()); }, 90000); });
      chain = chain.then(function () { return step("time268", function () { zero(); runA(1, "5.55", 5, R.N); }, function () { return done(readA()); }, 90000); });
      // 同一帧连改 20 格（拖拽改数 / 一行多格连改 / 批量粘贴）：batchA 的字段是 dispatchMs / e2eMs / calls / uiPerf
      chain = chain.then(function () { return step("batch268", function () { zero(); batchA(6, 20, 5); }, function () {
        var v = window.__BA; if (!v || v.state !== "done") return null;
        return { rows: axisState.length, k: v.k, dispatchMs: v.dispatchMs, e2eMs: v.e2eMs,
          chains: v.calls ? (v.calls.recalc || 0) : null, tableCalls: v.calls ? (v.calls.renderAxisTable || 0) : null,
          patchCalls: v.calls ? (v.calls.patchAxisRows || 0) : null, flushes: v.calls ? (v.calls.uiFlush || 0) : null,
          uiPerf: v.uiPerf, seg: v.seg, kpi: v.kpi };
      }, 90000); });
      chain = chain.then(function () { gate("回67", 67, 2481431); R.steps.rowsBeforeAssign = axisState.length; R.steps.assignCost67 = assignCost(7); });
      chain = chain.then(function () { gate("再回67", 67, 2481431); return step("focus", function () { zero(); focusA(6, "7.77", 5, 3, 5); }, function () { return done(readFA()); }, 30000); });
      chain = chain.then(function () { return step("nodeIdent", function () { zero(); nodeIdentA(6, "31.31", 5); }, function () { var v = readNI(); return (v && v.state === "done") ? v : null; }, 30000); });
      // （reg3 是另一条独立动作，不放进计时电池：它会把档位/阶级改了，污染后面的秒数）
      chain.then(function () { gate("末67", 67, 2481431); R.totalMs = r2(performance.now() - R.t0); R.state = "done"; resolve("done"); },
                 function (e) { R.err = String(e); R.state = "done"; resolve("err"); });
    });
  }
  function readBattery() { return window.__BAT ? (window.__BAT.state === "done" ? window.__BAT : { state: "running", steps: Object.keys(window.__BAT.steps) }) : null; }

  window.PERF = {
    install: install, zero: zero, rig: rig, paint: paint, readPaint: readPaint, batch: batch,
    focus: focus, nodeIdentity: nodeIdentity, nodes: nodes, assignCost: assignCost,
    plan: plan, longAxis: longAxis, kpi: kpi, med: med, seg: function () { return SEG; }, cnt: function () { return CNT; },
    runA: runA, readA: readA, batchA: batchA, readBA: readBA, focusA: focusA, readFA: readFA,
    nodeIdentA: nodeIdentA, readNI: readNI, asPre: asPre, all: all, readAll: readAll, equivalence: equivalence, trace: trace, traceReset: traceReset, fnv: fnv,
    unfold: unfold, domRowsSig: domRowsSig, domRowDump: domRowDump, domNorm: domNorm, manualCheck: manualCheck, caret2: caret2, regress: regress, reg3: reg3, battery: battery, readBattery: readBattery, caretCheck: caretCheck, readCaret: readCaret,
    patchStat: function () { return window.AxisUi ? JSON.parse(JSON.stringify(AxisUi.perf)) : null; },
    rowSig: function () { return window.AxisUi ? AxisUi.sigNow() : null; },
    rowCacheLen: function () { return window.AxisUi ? AxisUi.rowCache().length : -1; },
    patchCharts: patchCharts, domReads: domReads, attrWrap: attrWrap, attrSnap: attrSnap, attrZero: attrZero,
    cumInputsSig: cumInputsSig, cumA: cumA, readCA: readCA,
    cumStrat: cumStrat, cumBattery: cumBattery, readCumBattery: readCumBattery, chartOf: chartOf,
    cumTest: cumTest, cumCeil: cumCeil, readCumCeil: readCumCeil, cumFlush: cumFlush, readCumFlush: readCumFlush,
    // ★ v34：饼图段（renderPies）刻度
    gcsHook: gcsHook, pieCeil: pieCeil, readPieCeil: readPieCeil,
    pieBattery: pieBattery, readPieBattery: readPieBattery, pieDigest: pieDigest,
    pieFlush: pieFlush, readPieFlush: readPieFlush,
    ver: VER, skipped: function () { return window.__PROBE_SKIPPED || 0; }
  };
  install();
})();
