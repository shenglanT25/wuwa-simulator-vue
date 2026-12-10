// _scripts/event-coverage.mjs —— 事件长轴与事件账的共享契约（parallel/evcov · C672）
// ---------------------------------------------------------------------------
// 为什么单独一份：migrate-fingerprint 与 baseline-gen 必须跑**同一条真实长轴**，
// 不能各抄一份行表；事件行也不能在生成/比较时被补成技能行。
export const EVENT_COVERAGE_AXIS_ID = "evcovLong";
export const MODE_SWITCH_COVERAGE_AXIS_ID = "lsModeLong";

/** 60.4 秒三角色事件长轴：丹瑾官方轴技能序列反复执行，绯雪 revive 与千咲 lockOn 走真消费者。 */
export function buildEventCoverageRows() {
  const rows = [];
  for (let cycle = 0; cycle < 12; cycle++) {
    const t = cycle * 5;
    rows.push(
      { t: t + 0.4, chr: "丹瑾", skill: "a1" },
      { t: t + 0.9, chr: "丹瑾", skill: "e01" },
      { t: t + 1.4, chr: "丹瑾", skill: "e11" },
      { t: t + 1.45, chr: "丹瑾", event: "damaged", target: "怪", hpAfter: 5000, note: `受击-${cycle + 1}` },
      { t: t + 2.0, chr: "丹瑾", skill: "e21" },
      { t: t + 2.6, chr: "丹瑾", skill: "z11" },
      { t: t + 3.2, chr: "丹瑾", skill: "r1" },
      { t: t + 4.2, chr: "丹瑾", skill: cycle === 11 ? "延1" : "变1" },
    );
  }
  rows.push({ t: 60.4, chr: "丹瑾", skill: "z11" });
  rows.push(
    { t: 0.1, chr: "绯雪", event: "revive", target: "怪", hpAfter: 100, note: "恢复意识" },
    // ★ default-full-resources（2026-12-10）：【雪锈】默认满值（3 链起 3 层）⇒ revive 的 +1 层会被上限吃掉，
    //   「revive 真的换来数字」这一条就失去了鉴别力。这里把首行起始层数显式填 0（轴行字段 xl），
    //   让 revive 补的那 1 层仍然改变霜冻加深（30%）—— 与「显式 0 优先」同一条口径。
    { t: 2.3, chr: "绯雪", skill: "a03", xl: 0 },
    { t: 3.3, chr: "绯雪", skill: "a03" },
    { t: 20.0, chr: "千咲", event: "lockOn", target: "怪", note: "锁定目标-1" },
    { t: 20.0, chr: "千咲", skill: "a01" },
    { t: 50.0, chr: "千咲", event: "lockOn", target: "怪", note: "锁定目标-2" },
    { t: 50.0, chr: "千咲", skill: "a01" },
  );
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => (Number(a.row.t) - Number(b.row.t)) || (a.index - b.index))
    .map((x) => x.row);
}

/**
 * 60.4 秒洛瑟菈 modeSwitch 长轴：每轮先在霜渐模态开蒙太奇/慢镜头/2 链窗，
 * 再切到声骸开慢镜头声骸半边与变焦，最后切回霜渐；下一轮重复，覆盖两个方向与切回不复活。
 * 事件行本身零命中，窗口清理与后续命中变化由事件旁路账和指纹行共同证明。
 */
export function buildModeSwitchCoverageRows() {
  const rows = [];
  for (let cycle = 0; cycle < 6; cycle++) {
    const t = cycle * 10;
    const toEcho = "声骸";
    const toFrost = "霜渐";
    rows.push(
      { t: t + 0.2, chr: "洛瑟菈", skill: "延1" },
      { t: t + 0.6, chr: "洛瑟菈", skill: "e21" },
      { t: t + 1.0, chr: "洛瑟菈", skill: "a21" },
      { t: t + 1.4, chr: "洛瑟菈", skill: "a41" },
      { t: t + 2.0, chr: "洛瑟菈", skill: "a11" },
      { t: t + 2.4, chr: "洛瑟菈", event: "modeSwitch", mode: toEcho, note: `切${toEcho}-${cycle + 1}` },
      { t: t + 3.0, chr: "洛瑟菈", skill: "e21" },
      { t: t + 3.4, chr: "洛瑟菈", skill: "a21" },
      { t: t + 3.8, chr: "洛瑟菈", skill: "a41" },
      { t: t + 4.2, chr: "洛瑟菈", skill: "a11" },
      { t: t + 5.0, chr: "洛瑟菈", event: "modeSwitch", mode: toFrost, note: `切${toFrost}-${cycle + 1}` },
      { t: t + 6.0, chr: "洛瑟菈", skill: "a41" },
      { t: t + 7.0, chr: "洛瑟菈", skill: "e21" },
      { t: t + 8.0, chr: "洛瑟菈", skill: "延1" },
    );
  }
  rows.push({ t: 60.4, chr: "洛瑟菈", skill: "a41" });
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => (Number(a.row.t) - Number(b.row.t)) || (a.index - b.index))
    .map((x) => x.row);
}

export const EVENT_COVERAGE_MATE_CHAINS = Object.freeze({ 绯雪: 3, 千咲: 1 });
export const EVENT_COVERAGE_AXIS_IN = Object.freeze({ fxJoinAt: -1, fxReviveAt: -1 });

/** 只认 EV1 七字段；缺省可选字段保持缺省，不补 skill/mult/times/res。 */
export function eventRowOf(row) {
  const out = { t: Number(row.t), chr: String(row.chr), event: String(row.event) };
  for (const key of ["mode", "target"]) {
    if (Object.prototype.hasOwnProperty.call(row, key)) out[key] = String(row[key]);
  }
  if (Object.prototype.hasOwnProperty.call(row, "hpAfter")) {
    out.hpAfter = row.hpAfter == null || row.hpAfter === "" ? null : Number(row.hpAfter);
  }
  if (Object.prototype.hasOwnProperty.call(row, "note")) out.note = String(row.note);
  return out;
}

/** 把引擎 __EV_LOG 与轴事件行按派发顺序配对；log 含 rules/cleared/windows/attached/targetRes 等消费旁路账。 */
export function normalizeEventRecords(rows, logs = []) {
  const events = (rows || [])
    .map((row, index) => ({ row, index }))
    .filter((x) => x.row && String(x.row.event || "") !== "")
    .sort((a, b) => (Number(a.row.t) - Number(b.row.t)) || (a.index - b.index));
  return events.map((x, i) => ({ row: eventRowOf(x.row), log: logs[i] || null }));
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ak = Object.keys(a).sort(), bk = Object.keys(b).sort();
    return ak.length === bk.length && ak.every((k, i) => k === bk[i] && deepEqual(a[k], b[k]));
  }
  return false;
}

/** 事件账差异必须点名到第几条事件、哪个字段；返回 null = 逐字段相等。 */
export function eventRecordDiff(want, got, label = "事件账") {
  if (!Array.isArray(want)) return `${label}缺失（卡上没有 events 字段 → 事件闸未生效）`;
  if (!Array.isArray(got)) return `${label}实际值不是数组`;
  if (want.length !== got.length) return `${label}条数 ${want.length} → ${got.length}`;
  for (let i = 0; i < want.length; i++) {
    if (deepEqual(want[i], got[i])) continue;
    const w = want[i] || {}, g = got[i] || {};
    const fields = [...new Set([...Object.keys(w), ...Object.keys(g)])]
      .filter((k) => !deepEqual(w[k], g[k]));
    const wr = w.row || {}, gr = g.row || {};
    return `${label}第 ${i + 1} 条 ${wr.event || "?"}@${wr.t}：${fields.join("/")} 变化`
      + `（期望 ${JSON.stringify(w)} → 实际 ${JSON.stringify(g)}）`;
  }
  return null;
}
