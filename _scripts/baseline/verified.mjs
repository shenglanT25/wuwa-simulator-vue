// _scripts/baseline/verified.mjs —— 卡「三态」里 `verified` 的置位口径（v443 F2）
// ---------------------------------------------------------------------------
// 项目自己写的口径（`_scripts/baseline/report/manual-checklist.md` 头部）：
//   「**只有人工核过并改成 `"verified"` 的卡才算权威**；`pending` 卡的数字只是「当前实现如此」。」
// 但 v442 及以前的生成器 `_scripts/baseline-gen.mjs:3169` 写着：
//   `verified: (PENDING_ALL || role.pending) ? "pending" : "verified"`
// → 前 28 个角色的 140 张注入卡**没带 --pending-all 就被默认分支直接落成 verified**，
//   全库人工勾选/登记痕迹 0 处（v441 体检 F2）。等于「机器生成冒充人工核过」，
//   把「权威漂移即失败」这道闸的参照物换成了机器自证的东西。
//
// v443 的口径（本文件是唯一实现处，gen / 人工置位脚本 / baseline-run / test-engine 共用）：
//   ① 机器生成一律 `pending`：`machineVerified()` 不接受任何「默认就 verified」的输入，
//      谁再想加自动升格分支，调用即抛错（C454 的反向自证走的就是这条路）。
//   ② `verified` 只能由人工显式置位：`_scripts/baseline-verify.mjs --card=… --by=… --ref=…`
//      写 `verified` 同时留三个可核对的登记字段：`verifiedBy`（谁）/ `verifiedAt`（何时）/
//      `verifiedRef`（**凭什么**：哪条原文、哪个公式、哪份报告）。缺 by 或 ref 拒绝置位。
//   ③ 重生成不许悄悄抹掉人工登记：gen 落笔前用 `regenMark()`（内含 `carryHumanMark()`）按卡 id 从磁盘旧文件继承。
//   ④ v443 之前那 140 张无登记的自动升格卡：**不降级**（降级会让「权威漂移」这道闸当场失去参照），
//      改由 `legacy-verified-ids.json` 冻结名单 + `isLegacyFrozen(id)` 识别 + 数量棘轮（≤140，只许随人工登记递减）。
//      待人工核清单见 `_work\v443-F2待人工核清单.md`。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const VERIFIED_STATES = ["pending", "verified", "exempt"];
export const REG_FIELDS = ["verifiedBy", "verifiedAt", "verifiedRef"];
/** 历史遗留分界：v443 开工（2026-11-22 13:45 派单）之前生成器写死 verified 的那一批 */
export const V443_CUTOFF = "2026-11-22T00:00:00.000Z";
/**
 * 冻结名单本身：`_scripts/baseline/legacy-verified-ids.json`（v443 开工当场盘点出的 140 个卡 id）。
 * ★ 为什么按 **id** 冻结而不是按卡文件的 generatedAt：下次任何批次跑 `baseline-gen` 会把 generatedAt
 *   刷成新时间，按时间判据就会把这 140 张当成「v443 之后冒出来的违规」→ 假红；按 id 判据不受重生成影响。
 *   名单缺失/损坏时本模块直接抛错（宁可不判，也不能把 140 张遗留当成 0 张）。
 */
const LEGACY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "legacy-verified-ids.json");
export const LEGACY_FROZEN_IDS = (() => {
  const j = JSON.parse(fs.readFileSync(LEGACY_FILE, "utf8"));
  if (j.schema !== "ww-legacy-verified/1" || !Array.isArray(j.ids) || j.count !== j.ids.length) {
    throw new Error(`遗留 verified 名单损坏：${LEGACY_FILE}`);
  }
  return j.ids;
})();
const LEGACY_SET = new Set(LEGACY_FROZEN_IDS);
/** v443 冻结的遗留台数（28 角色 × 5 张注入卡），只许减不许增 */
export const LEGACY_FROZEN_COUNT = LEGACY_FROZEN_IDS.length;
/** v443 开工当场盘点的台数，写死作对照：名单长度一旦不等于它 = 有人改名单给新卡「洗白」 */
export const LEGACY_FROZEN_EXPECTED = 140;

/** ① 机器生成时的 verified —— 唯一合法返回值是 pending。
 *  `autoPromote` 这个参数**永远不该被传 true**：它的存在就是反向自证的靶子
 *  （旧代码 `? "pending" : "verified"` 的 else 支 = 在这里等价于 autoPromote:true）。 */
export function machineVerified(opts = {}) {
  const { autoPromote = false, kind = "", id = "" } = opts;
  if (autoPromote) {
    throw new Error(
      "F2 违规：生成器不得产出 verified（机器生成一律 pending）。"
      + `请求位置 kind=${kind || "?"} id=${id || "?"}。`
      + "要置权威请走 `node _scripts/baseline-verify.mjs --card=<id> --by=<谁> --ref=<依据>`。"
    );
  }
  return "pending";
}

/** 登记字段是否齐全（齐全才算「人工核过且可核对」） */
export function hasRegistration(sub) {
  return !!(sub && REG_FIELDS.every((f) => typeof sub[f] === "string" && sub[f].trim().length > 0));
}

/** ② 人工置位：返回要写进卡的那几个字段（缺 by/ref、ref 说不出出处都直接抛，不落半途状态）
 *  ★ ref 的硬要求（v443 F2 的实质就是「登记要能核对」）：≥ 8 个字符，且**至少要带一个数字或字母**
 *    —— 即必须指得出「哪条原文 / 哪个公式 / 哪份报告」，不接受「核过了」「已核」这类空话。
 *    合法写法示例：`data\角色-官方面板.js 90 级基础暴击 0.05 + 突破 0.08；公式 = Engine.Damage.hit 双爆段`。 */
const WEAK_REF = /^(核过了?|已核(过)?|核对过|ok|okay|done|没问题|看过了|verified|yes|无|略|同上)[。.!！~～]*$/i;
/** ref 到底"能不能核对"：不是空话、≥8 字符、至少带一个数字或英文/字段名（指得出原文/公式/报告） */
export function refCheckable(ref) {
  const s = String(ref == null ? "" : ref).trim();
  if (!s) return "空：没写依据";
  if (WEAK_REF.test(s)) return `空话「${s}」：说不出凭哪条原文/哪个公式/哪份报告`;
  if (s.length < 8) return `太短（${s.length} 字符）：要能指出出处，不能只写「${s}」`;
  if (!/[0-9A-Za-z_\u00b5\u00e9]/.test(s)) return `既没有数字也没有英文/字段名（「${s}」）：登记要能对着查`;
  return "";
}
export function assertRef(what, ref) {
  const why = refCheckable(ref);
  if (why) {
    throw new Error(`${what}的 --ref 不合格 —— ${why}。`
      + `要写清凭哪条原文 / 哪个公式 / 哪份报告（例：data\\角色-官方面板.js 90 级基础暴击 0.05 + 突破 0.08；公式 = Engine.Damage.hit 双爆段）`);
  }
  return String(ref).trim();
}
export function humanMark({ by, ref, at = new Date().toISOString(), note } = {}) {
  if (!by || !String(by).trim()) throw new Error("人工置位必须给 --by=<谁核的>");
  const r = assertRef("人工置位", ref);
  const mark = { verified: "verified", verifiedBy: String(by).trim(), verifiedAt: String(at), verifiedRef: r };
  if (note) mark.verifyNote = String(note);     // ★ 只在显式给了 --note 时才动 verifyNote（否则保留原注）
  return mark;
}

/** ③ 重生成时按 id 继承旧卡上的人工登记（机器不抹人工痕迹） */
export function carryHumanMark(oldSub) {
  if (!oldSub || oldSub.verified !== "verified") return null;
  if (!hasRegistration(oldSub)) return null;              // 遗留无登记的走 legacyAutoPromoted 判据，不在此继承
  const mark = {};
  for (const f of REG_FIELDS) mark[f] = oldSub[f];
  mark.verified = "verified";
  return mark;
}

/** ④ 遗留自动升格识别：`verified` + 无登记 + **在 v443 冻结名单里**
 *  （名单按 id 冻结，所以重生成刷了 generatedAt 也不会把它判成新违规；
 *    fileGeneratedAt 只作为第二重佐证：早于 V443_CUTOFF 或缺生成时间） */
export function isLegacyFrozen(id) { return LEGACY_SET.has(String(id)); }
export function isLegacyAutoPromoted(sub, fileGeneratedAt, id = "") {
  if (!sub || sub.verified !== "verified") return false;
  if (hasRegistration(sub)) return false;
  if (isLegacyFrozen(id)) return true;
  const t = Date.parse(fileGeneratedAt || "");
  return Number.isFinite(t) && t < Date.parse(V443_CUTOFF);
}

/**
 * ⑤ 生成器重生成时该落成什么状态（v443 F2 的核心口径，`baseline-gen.mjs` 全部 verified 落点都走这里）：
 *   - 上一版有完整人工登记 → 原样继承 `{verified:"verified", verifiedBy, verifiedAt, verifiedRef}`（机器不抹人工痕迹）
 *   - 上一版是 verified 但无登记、且在冻结名单里 → 保留 `{verified:"verified"}`（派单：不批量降级，
 *     否则「权威漂移」这道闸当场失去参照；这 140 张的身份由闸1c 单独记账，不等于人工核过）
 *   - 其它（新卡、--pending-all、名单外的无登记 verified）→ `machineVerified()` = pending
 *   ★ 注意它**绝不会**因为「这张卡由公式推导出来」这类理由升成 verified —— 那正是 v442 的老路。
 */
export function regenMark(id, prevSub, opts = {}) {
  if (opts.forcePending) return { verified: machineVerified({ kind: opts.kind || "regen", id }) };
  const carried = carryHumanMark(prevSub);
  if (carried) return carried;
  if (prevSub && prevSub.verified === "verified" && isLegacyFrozen(id)) return { verified: "verified" };
  return { verified: machineVerified({ kind: opts.kind || "regen", id }) };
}

/** 枚举一张角色卡文件里的全部子卡（panel / case / comp / unit / rotation / plan / exempt） */
export function eachSubCard(cardObj, cb) {
  const fileAt = cardObj && cardObj.generatedAt ? cardObj.generatedAt : null;
  if (cardObj && cardObj.panel) cb(cardObj.panel, `panel/${cardObj.chr}`, fileAt);
  for (const x of (cardObj && cardObj.cases) || []) cb(x, x.id, fileAt);
  for (const x of (cardObj && cardObj.comps) || []) cb(x, x.id, fileAt);
  for (const x of (cardObj && cardObj.units) || []) cb(x, x.id, fileAt);
  for (const x of (cardObj && cardObj.exempt) || []) cb(x, x.id, fileAt);
  if (cardObj && cardObj.expect && (cardObj.plan || cardObj.chr)) cb(cardObj, cardObj.id, fileAt);
}

/** 全库 verified 台账：分类计数 + 违规清单（baseline-run 常驻打印，test-engine C454 断言） */
export function auditVerifiedLedger(entries) {
  const out = {
    verified: 0, registered: 0, legacyUnregistered: 0,
    freshUnregistered: [],                     // v443 之后出现、又没登记的 verified 卡 = 违规
    incompleteRegistration: [],               // 有登记字段但缺项 = 违规
    weakRef: [],                              // 三项齐全但 ref 说不出出处（绕过 CLI 手改的）= 违规
    registeredIds: []
  };
  for (const e of entries) {
    const sub = e.sub || e;
    if (sub.verified !== "verified") continue;
    out.verified++;
    const filled = REG_FIELDS.filter((f) => typeof sub[f] === "string" && sub[f].trim());
    if (filled.length === REG_FIELDS.length) {
      out.registered++; out.registeredIds.push(e.id);
      const why = refCheckable(sub.verifiedRef);          // ★ 三项齐全但 ref 是空话 = 绕过 CLI 手改的，照样判红
      if (why) out.weakRef.push({ id: e.id, why });
      continue;
    }
    if (filled.length > 0) {
      out.incompleteRegistration.push({ id: e.id, missing: REG_FIELDS.filter((f) => !filled.includes(f)) });
      continue;
    }
    if (isLegacyAutoPromoted(sub, e.fileGeneratedAt, e.id)) { out.legacyUnregistered++; continue; }
    out.freshUnregistered.push({ id: e.id, generatedAt: e.fileGeneratedAt || null });
  }
  const bad = [];
  if (LEGACY_FROZEN_IDS.length !== LEGACY_FROZEN_EXPECTED) {
    bad.push(`遗留冻结名单本身被人改过：legacy-verified-ids.json 里 ${LEGACY_FROZEN_IDS.length} 个 id，`
      + `v443 开工盘点应为 ${LEGACY_FROZEN_EXPECTED} 个 —— 往名单里塞 id 等于给新的自动升格卡「洗白」，`
      + `这条名单只能由用户拍板后修改`);
  }
  if (out.freshUnregistered.length) {
    bad.push(`出现 ${out.freshUnregistered.length} 张「verified 但没有登记字段」的新卡`
      + `（${out.freshUnregistered.slice(0, 6).map((x) => x.id).join(", ")}${out.freshUnregistered.length > 6 ? " …" : ""}）`
      + ` —— v443 F2 口径：机器生成一律 pending，verified 只能由 baseline-verify.mjs 人工置位并留 verifiedBy/verifiedAt/verifiedRef`);
  }
  if (out.incompleteRegistration.length) {
    bad.push(`${out.incompleteRegistration.length} 张 verified 卡登记不全`
      + `（${out.incompleteRegistration.slice(0, 6).map((x) => `${x.id} 缺 ${x.missing.join("/")}`).join("；")}）`);
  }
  if (out.weakRef.length) {
    bad.push(`${out.weakRef.length} 张 verified 卡登记三项齐全、但 verifiedRef 说不出出处`
      + `（${out.weakRef.slice(0, 4).map((x) => `${x.id} —— ${x.why}`).join("；")}${out.weakRef.length > 4 ? " …" : ""}）`
      + ` —— 这就是「绕过 baseline-verify.mjs 手改 JSON 糊一个登记」的形态，同样判红`);
  }
  if (out.legacyUnregistered > LEGACY_FROZEN_COUNT) {
    bad.push(`遗留「verified 无登记」${out.legacyUnregistered} 张 > 冻结上限 ${LEGACY_FROZEN_COUNT} 张`
      + ` —— 说明有人绕过人工置位又造了新的自动升格卡`);
  }
  out.bad = bad;
  return out;
}
