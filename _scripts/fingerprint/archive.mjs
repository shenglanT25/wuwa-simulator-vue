// _scripts/fingerprint/archive.mjs —— 指纹「存档逐行比对」与「内容级登记」两个判定内核
// （v457 · 26 号 §4.60 D212；实现 v447 §6 已设计、当时未实现的那两个开关）
// ---------------------------------------------------------------------------
// 为什么要有它（v456 §6.1 实测的漏洞）：
//   `migrate-fingerprint.mjs` 的「差异 0 行」比的是**同一次运行内** legacy on/off 两侧；
//   而 `AXES` 里 32 个角色中有 28 个（含达妮娅/景燃/菲比/穗穗）在 `LEGACY_GONE` 里
//   —— 对它们工具**只跑声明侧**、根本不做 on/off 对拍 ⇒ 「差异 0」结构性看不见「改声明侧本身」。
//   v456 实测：摘掉 4 处链门后逐角色指纹实际变了 8 行（达妮娅 链0 聚爆/集谐、景燃 链0/1），
//   而这道闸从头到尾一句都没报。⇒ 必须有一个**与历史存档逐行比**的模式。
//
// 两个开关（口径按 v447 §6，不另发明）：
//   `--vs-archive <存档>`：跑当前 `--rows`，按（角色, 模态, 链号, 行序）对齐，**逐行逐字段**比
//                          （t / chr / sid / dmg / mult / types / castTypes / buffIds / buffs + 事件七字段/消费旁路账 + 每轴累计 `===`）。
//                          任何差异**逐条原文照打**；未登记 → 退出码 1。
//   `--intent-diff <登记.json>`：**内容级登记**。判据逐行：
//                          ① 非差异字段全部逐字相等（含伤害/倍率/类型/时刻/技能号）
//                          ② 两本账（`buffIds` / `buffs`）的**差集恰等于登记集合**（不多不少）
//                          ③ 每轴累计**严格相等**（`===`，不接受容差）
//                          —— **没有任何行数阈值**；登记后差异行**仍逐条打印**（D175 登记 ≠ 消音）。
//
// 本模块只做判定、不读盘不打印（打印在 CLI 里），所以 test-engine 的 C479 能直接对**生产件**造
// 4 个反例（v447 §3② 那一组）+ 1 个正例，而不必起子进程（113 号 §1／§2）。
import { eventRecordDiff } from "../event-coverage.mjs";

export const FP_ARCHIVE_SCHEMA = "ww-fp-archive/1";
export const NUMERIC_FIELDS = ["t", "chr", "sid", "dmg", "mult", "types", "castTypes"];
export const LEDGER_FIELDS = ["buffIds", "buffs"];
export const ALL_FIELDS = NUMERIC_FIELDS.concat(LEDGER_FIELDS);

export const axisKey = (mode, chain, axis = null) => (axis == null ? "" : String(axis) + "/") + (mode == null ? "-" : String(mode)) + "#" + chain;

const asArr = (v) => (Array.isArray(v) ? v : []);
const symDiff = (a, b) => {
  const A = asArr(a), B = asArr(b);
  const sA = new Set(A), sB = new Set(B);
  return A.filter((x) => !sB.has(x)).concat(B.filter((x) => !sA.has(x))).sort();
};
const arrEq = (a, b) => {
  const A = asArr(a), B = asArr(b);
  return A.length === B.length && A.every((x, i) => x === B[i]);
};
const eqSetArr = (a, b) => {
  const A = asArr(a).slice().sort(), B = asArr(b).slice().sort();
  return A.length === B.length && A.every((x, i) => x === B[i]);
};
const numEq = (a, b) => a === b;   // 严格相等（不是容差）：存档与当前都是同一份 JSON 浮点序列化
// ⚠ 真踩过：`types` / `castTypes` 在引擎返回值里是**数组**（指纹行里被 `j()` 拼成 "变奏"），
//   拿 `===` 比两个内容相同的数组恒 false —— 第一次跑 --vs-archive 就因此报了 2816 行假差异。
const valEq = (a, b) => (Array.isArray(a) || Array.isArray(b))
  ? arrEq(asArr(a).map(String), asArr(b).map(String))
  : a === b;

/** 把 CLI 的 report 变成可存档的结构（只留判定需要的字段） */
export function buildArchive(report, meta = {}) {
  return {
    schema: FP_ARCHIVE_SCHEMA,
    tool: "_scripts/migrate-fingerprint.mjs",
    tag: meta.tag || null,
    at: meta.at || new Date().toISOString(),
    git: meta.git || null,
    htmlSha: meta.htmlSha || null,
    note: meta.note || "本批改动**之前**的指纹存档；改动之后用 `--vs-archive <本文件>` 逐行比对（v457）",
    axes: report.map((r) => ({
      chr: r.chr,
      per: r.per.map((p) => ({
        axis: p.axis == null ? null : p.axis,
        mode: p.mode == null ? null : p.mode,
        chain: p.chain,
        oneSide: !!p.oneSide,
        fp: p.fpOff || p.fpOn || null,
        cum: p.cumOff != null ? p.cumOff : (p.cumOn != null ? p.cumOn : null),
        events: Array.isArray(p.events) ? p.events : [],
        rows: (p.dataRows || p.rowsOff || p.rowsOn || []).map((h) => ({
          t: h.t, chr: h.chr, sid: h.sid, dmg: h.dmg, mult: h.mult,
          types: h.types, castTypes: h.castTypes,
          buffIds: asArr(h.buffIds).slice(), buffs: asArr(h.buffs).slice(),
        })),
      })),
    })),
  };
}

/**
 * 存档比对。返回 { ok, hard, registered, diffs, lines, stats }
 *   diffs：每一条差异都**原样保留**（登记过的也在），CLI 逐条打印（登记后用 `·` 前缀）。
 * @param {Array} currentReport  当前运行的 report（同 buildArchive 的输入）
 * @param {object} archive       buildArchive 产出的对象（或已 parse 的 JSON）
 * @param {object|null} intent   `--intent-diff` 登记（见 v447 §6.2 结构）
 * @param {object} opt           { roles: 只比这些角色（缺省=全部） }
 */
export function compareWithArchive(currentReport, archive, intent = null, opt = {}) {
  const hard = [];
  const registered = [];
  const stats = { axes: 0, rows: 0, events: 0, diffRows: 0, regRows: 0, roles: 0 };

  if (!archive || archive.schema !== FP_ARCHIVE_SCHEMA) {
    hard.push({ code: "ARCHIVE_SCHEMA", msg: `存档格式不符（要 ${FP_ARCHIVE_SCHEMA}，实际 ${archive && archive.schema}）—— 用 --archive-out 重新存档` });
    return { ok: false, hard, registered, diffs: [], lines: [], stats };
  }
  // ---- 登记表自身的健全性：reason/ref 必填、cumStrictEq 不许写 false、scope 必填 ----
  let pred = null, scope = null;
  if (intent) {
    const whyBad = [];
    if (!intent.reason || !String(intent.reason).trim()) whyBad.push("缺 reason（登记必须写清哪一批、哪个机制）");
    if (!intent.ref || !String(intent.ref).trim()) whyBad.push("缺 ref（指向报告/原文出处）");
    pred = intent.predicate || null;
    scope = (intent.scope && Array.isArray(intent.scope.axes)) ? intent.scope.axes.slice() : null;
    if (!pred) whyBad.push("缺 predicate（内容级判据集合）");
    if (!scope || !scope.length) whyBad.push("缺 scope.axes（结构约束：哪几条轴允许有差）");
    if (pred && pred.cumStrictEq === false) whyBad.push("predicate.cumStrictEq 写成 false —— 本机制不接受累计容差");
    if (pred && !Array.isArray(pred.buffIdsSymDiffExactly)) whyBad.push("缺 predicate.buffIdsSymDiffExactly（账本差集必须恰好是哪个集合）");
    if (whyBad.length) {
      hard.push({ code: "INTENT_INVALID", msg: "登记表不合法：" + whyBad.join("；") });
      intent = null; pred = null; scope = null;
    }
  }

  const curMap = new Map();
  for (const r of (currentReport || [])) curMap.set(r.chr, r);
  const arcMap = new Map();
  for (const r of (archive.axes || [])) arcMap.set(r.chr, r);

  const onlyRoles = (opt.roles && opt.roles.length) ? new Set(opt.roles) : null;
  const roles = [];
  for (const cn of arcMap.keys()) if (!onlyRoles || onlyRoles.has(cn)) roles.push(cn);
  for (const cn of curMap.keys()) if ((!onlyRoles || onlyRoles.has(cn)) && !arcMap.has(cn)) {
    hard.push({ code: "ROLE_NEW", msg: `「${cn}」在存档里没有、当前却有 —— 角色/轴集合变了（要么重新存档，要么是误加）` });
  }

  const lines = [];
  const diffs = [];
  // 「当前」既可以是 CLI 的 report（`dataRows` + `cumOff/cumOn`，注意 `rows` 这个键在 report 里是**行数**），
  // 也可以是 archive 形状（`rows` + `cum`）—— C479 两种都喂，口径必须一致。
  const curRowsOf = (p) => asArr(p.dataRows || p.rowsOff || p.rowsOn || (Array.isArray(p.rows) ? p.rows : []));
  const curCumOf = (p) => (p.cum != null ? p.cum : (p.cumOff != null ? p.cumOff : (p.cumOn != null ? p.cumOn : null)));
  const arcRowsOf = (p) => asArr(p.rows);
  const arcCumOf = (p) => p.cum;
  for (const cn of roles) {
    const arc = arcMap.get(cn), cur = curMap.get(cn);
    if (!cur) {
      hard.push({ code: "ROLE_MISSING", msg: `「${cn}」存档里有、当前跑不出来（该角色的指纹整段消失 —— 这就是「指纹静默缩水」）` });
      continue;
    }
    stats.roles++;
    const arcAxes = new Map((arc.per || []).map((p) => [axisKey(p.mode, p.chain, p.axis), p]));
    const curAxes = new Map((cur.per || []).map((p) => [axisKey(p.mode, p.chain, p.axis), p]));
    for (const [k, ap] of arcAxes) {
      const cp = curAxes.get(k);
      const tag = (ap.mode ? "模态 " + ap.mode + " · " : "") + "链 " + ap.chain;
      if (!cp) { hard.push({ code: "AXIS_MISSING", msg: `「${cn}」${tag}：存档里有这一段，当前没有` }); continue; }
      stats.axes++;
      const aRows = arcRowsOf(ap), cRows = curRowsOf(cp);
      const aEvents = asArr(ap.events), cEvents = asArr(cp.events);
      stats.rows += Math.min(aRows.length, cRows.length);
      stats.events += Math.min(aEvents.length, cEvents.length);
      const evDiff = eventRecordDiff(aEvents, cEvents, `「${cn}」${tag} 事件账`);
      if (evDiff) hard.push({ code: "EVENT_DIFF", msg: evDiff });
      if (aRows.length !== cRows.length) {
        hard.push({
          code: "ROWCOUNT",
          msg: `「${cn}」${tag}：行数 ${aRows.length} → ${cRows.length}（行集合变了，逐行比对无法对齐）`,
        });
      }
      const n = Math.min(aRows.length, cRows.length);
      for (let i = 0; i < n; i++) {
        const a = aRows[i], c = cRows[i];
        const bad = [];
        for (const f of NUMERIC_FIELDS) if (!valEq(a[f], c[f])) bad.push(`${f} ${JSON.stringify(a[f])} → ${JSON.stringify(c[f])}`);
        for (const f of LEDGER_FIELDS) if (!arrEq(a[f], c[f])) bad.push(`${f} [${asArr(a[f]).join(",")}] → [${asArr(c[f]).join(",")}]`);
        // 行标识（t/sid）变了 = 行序错位，即使数值巧合相同也必须报
        if (!bad.length) continue;
        const rec = { chr: cn, mode: ap.mode, chain: ap.chain, row: i + 1, t: a.t, sid: a.sid, bad, a, c, registered: false, why: "" };
        // ---- 内容级登记判定（D212：差集恰等于登记集合 + 数字逐字相等 + 累计 ===）----
        if (pred && scope && scope.includes(cn)) {
          const okNum = NUMERIC_FIELDS
            .filter((f) => f !== "t" && f !== "chr" && f !== "sid")   // 允许登记的是「账本差」，不是「换了行」
            .every((f) => valEq(a[f], c[f]))
            && numEq(a.t, c.t) && numEq(a.chr, c.chr) && numEq(a.sid, c.sid);
          const idsOk = eqSetArr(symDiff(a.buffIds, c.buffIds), pred.buffIdsSymDiffExactly);
          const namesOk = pred.buffsSymDiffExactly
            ? eqSetArr(symDiff(a.buffs, c.buffs), pred.buffsSymDiffExactly)
            : arrEq(a.buffs, c.buffs);
          const onlyLedger = bad.every((s) => /^(buffIds|buffs) /.test(s));
          if (okNum && idsOk && namesOk && onlyLedger) {
            rec.registered = true;
            rec.why = intent.reason;
          }
        }
        diffs.push(rec);
        stats.diffRows++;
        if (rec.registered) stats.regRows++; else {
          hard.push({
            code: "ROW_DIFF",
            msg: `「${cn}」${tag} 第 ${i + 1} 行 t=${a.t} ${a.sid}：${bad.join("；")}`
              + (intent && scope && !scope.includes(cn) ? `（登记表 scope.axes 里没有「${cn}」）` : ""),
          });
        }
      }
      // 每轴累计：**严格相等**（v447 §3② 原文口径，不接受容差）
      const ac = arcCumOf(ap), cc = curCumOf(cp);
      if (ac != null && cc != null && !(Number(ac) === Number(cc))) {
        hard.push({ code: "CUM_DIFF", msg: `「${cn}」${tag}：累计 ${ac} → ${cc}（差 ${Number(cc) - Number(ac)}；本机制要求严格相等）` });
      }
      if (ac == null || cc == null) {
        hard.push({ code: "CUM_MISSING", msg: `「${cn}」${tag}：累计缺失（存档 ${ac} / 当前 ${cc}）` });
      }
      const recRows = diffs.filter((d) => d.chr === cn && d.mode === ap.mode && d.chain === ap.chain);
      if (!recRows.length) continue;
      lines.push(`  ${recRows.every((d) => d.registered) ? "·" : "✗"} ${cn}${ap.mode ? "（" + ap.mode + "）" : ""} · 链 ${ap.chain}：`
        + `差异 ${recRows.length} 行｜累计 ${ac} ${Number(ac) === Number(cc) ? "=" : "≠"} ${cc}`);
      for (const d of recRows) {
        lines.push(`      ${d.registered ? "·" : "✗"} 第 ${d.row} 行 t=${d.t} ${d.sid}：${d.bad.join("；")}`);
      }
    }
    for (const [k, cp] of curAxes) {
      if (!arcAxes.has(k)) hard.push({ code: "AXIS_NEW", msg: `「${cn}」轴 ${cp.axis || "默认"} · 模态 ${cp.mode || "-"} · 链 ${cp.chain}：当前有这一段，存档里没有（轴集合变了）` });
    }
  }

  // 登记发霉提示：登记了却一条差异都没有 → 只提示（不判红，因为「本批没差」是合法状态）
  const staleIntent = !!intent && stats.regRows === 0;
  return {
    ok: hard.length === 0,
    hard, registered: diffs.filter((d) => d.registered),
    diffs, lines, stats,
    staleIntent, archiveMeta: { tag: archive.tag, at: archive.at, git: archive.git, htmlSha: archive.htmlSha },
  };
}

/** 给 CLI 用的一句话摘要 */
export function summarize(result) {
  const s = result.stats;
  return `${s.roles} 角色 / ${s.axes} 段轴 / ${s.rows} 行逐行比对 ｜ 事件 ${s.events} 条 ｜ 差异行 ${s.diffRows}（登记 ${s.regRows} / 未登记 ${s.diffRows - s.regRows}）`
    + ` ｜ 硬失败 ${result.hard.length}`;
}