// _scripts/baseline-verify.mjs —— 基准卡 verified 的**人工显式置位**入口（v443 F2）
// ---------------------------------------------------------------------------
// 为什么要有这个脚本：v442 及以前，`verified` 是生成器默认分支白送的（140 张注入卡，登记痕迹 0 处），
//   项目自己写的口径「只有人工核过并改成 verified 的卡才算权威」被击穿（v441 体检 F2）。
//   v443 起：生成器一律落 pending（见 `_scripts/baseline/verified.mjs` 的 machineVerified），
//   `verified` **只能**从这里置位，而且必须留下可核对的三个登记字段：
//     verifiedBy（谁核的）/ verifiedAt（何时）/ verifiedRef（**凭什么**：哪条原文、哪个公式、哪份报告）
//   本脚本只改状态字段，绝不碰任何数值：写盘前会把「改前/改后」逐路径 diff，
//   只要差异落在登记字段以外就当场中止不写（self-check）。
//
// 用法（在项目根）：
//   node _scripts/baseline-verify.mjs --list                                # 看台账：verified / 已登记 / 遗留无登记 / 违规
//   node _scripts/baseline-verify.mjs --card=<id> --by=<谁> --ref=<依据>     # 人工置位为 verified
//   node _scripts/baseline-verify.mjs --cards=id1,id2 --by=… --ref=…         # 同一依据批量置位
//   node _scripts/baseline-verify.mjs --card=<id> --undo --by=<谁> --ref=<理由>   # 人工撤销（回 pending，留撤销痕迹）
//   ... 加 --dry-run 只看会改什么、不落盘；加 --file=<卡文件路径> 只操作指定文件（在副本上试写用）
// 置位后必须跑 `node _scripts\baseline-run.mjs`：verified 卡一漂就是硬失败（退出码 1）。
// ⚠ 本轮（v443）**不替用户置位任何卡**：那 140 张自动升格的遗留卡按派单口径不降级，
//   待人工核清单在 `_work\v443-F2待人工核清单.md`，核过之后再由用户/数字经理用本脚本置位。
import fs from "node:fs";
import path from "node:path";
import { CARDS_DIR, ROT_DIR, readJson, writeJson, WS } from "./baseline/core.mjs";
import { REG_FIELDS, LEGACY_FROZEN_COUNT, machineVerified, humanMark, assertRef, hasRegistration, auditVerifiedLedger } from "./baseline/verified.mjs";

const argv = process.argv.slice(2);
const arg = (k, d = null) => {
  const hit = argv.find((a) => a.startsWith("--" + k + "="));
  return hit ? hit.slice(k.length + 3) : d;
};
const flag = (k) => argv.includes("--" + k);
const DRY = flag("dry-run");
const UNDO = flag("undo");
const die = (msg) => { console.error("✗ " + msg); process.exit(2); };

/** 把一个卡文件里的全部子卡摊平：[{id, sub, fileGeneratedAt}]（与 baseline/verified.mjs 的口径一致） */
function subsOf(obj) {
  const out = [];
  const fileAt = obj && obj.generatedAt ? obj.generatedAt : null;
  const push = (sub, id) => { if (sub && id) out.push({ id, sub, fileGeneratedAt: fileAt }); };
  if (obj.panel) push(obj.panel, `panel/${obj.chr}`);
  for (const x of obj.cases || []) push(x, x.id);
  for (const x of obj.comps || []) push(x, x.id);
  for (const x of obj.units || []) push(x, x.id);
  for (const x of obj.exempt || []) push(x, x.id);
  if (obj.expect && (obj.plan || obj.chr)) push(obj, obj.id);      // rotation / plan 卡：整张就是一个子卡
  return out;
}

/** 逐路径 diff（只比标量叶子 + 键集合），返回 "cases[0].rows[1].dmg" 这类路径 */
function diffPaths(a, b, prefix, out) {
  out = out || [];
  if (a === b) return out;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) { out.push(prefix + "[length]"); return out; }
    for (let i = 0; i < a.length; i++) diffPaths(a[i], b[i], `${prefix}[${i}]`, out);
    return out;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) diffPaths(a[k], b[k], prefix ? prefix + "." + k : k, out);
    return out;
  }
  out.push(prefix);
  return out;
}

const clone = (x) => JSON.parse(JSON.stringify(x));
function allFiles() {
  const out = [];
  if (fs.existsSync(CARDS_DIR)) for (const f of fs.readdirSync(CARDS_DIR).sort()) if (f.endsWith(".json")) out.push(path.join(CARDS_DIR, f));
  if (fs.existsSync(ROT_DIR)) for (const f of fs.readdirSync(ROT_DIR).sort()) if (f.endsWith(".json")) out.push(path.join(ROT_DIR, f));
  return out;
}
const files = arg("file", null) ? [path.resolve(arg("file"))] : allFiles();

// ---------------- 台账模式 ----------------
if (flag("list") || (!arg("card", null) && !arg("cards", null) && !flag("chars"))) {
  const entries = [];
  for (const f of files) { const j = readJson(f); if (j) entries.push(...subsOf(j)); }
  const a = auditVerifiedLedger(entries);
  console.log(`== verified 台账（${files.length} 个卡文件 / ${entries.length} 张子卡）==`);
  console.log(`  verified 合计 ${a.verified} 张 ｜ 人工登记齐全 ${a.registered} 张 ｜ v443 前自动升格（无登记）${a.legacyUnregistered} 张（冻结上限 ${LEGACY_FROZEN_COUNT}）`);
  console.log(`  登记字段口径：${REG_FIELDS.join(" / ")}（缺任一即视为「没核过」；置位与撤销都要写）`);
  console.log(`  生成器侧：machineVerified() 只认 pending，传 autoPromote 立即抛错（C454 反向自证守这条）`);
  if (a.incompleteRegistration.length) console.log(`  ⚠ 登记不全 ${a.incompleteRegistration.length} 张：${a.incompleteRegistration.slice(0, 10).map((x) => `${x.id}（缺 ${x.missing.join("/")}）`).join(", ")}`);
  if (a.freshUnregistered.length) console.log(`  ✗ 违规 ${a.freshUnregistered.length} 张（v443 之后出现、又是无登记的 verified）：${a.freshUnregistered.slice(0, 10).map((x) => x.id).join(", ")}`);
  console.log(a.bad.length ? `\n结论：✗ ${a.bad.length} 组违规（baseline-run 的【闸1c】同样判红）` : "\n结论：✓ 台账自洽（自动升格只剩 v443 前冻结的那批）");
  process.exit(a.bad.length ? 1 : 0);
}

// ---------------- 置位 / 撤销 ----------------
const want = arg("card", null) ? [arg("card")] : (arg("cards", "") || "").split(",").map((s) => s.trim()).filter(Boolean);
if (flag("chars")) {
  const chrs = (arg("chars") || "").split(",").filter(Boolean);
  for (const f of files) {
    const j = readJson(f);
    if (!j || !j.chr || !chrs.includes(j.chr)) continue;
    for (const s of subsOf(j)) if (s.sub.verified === "verified") want.push(s.id);
  }
}
if (!want.length) die(`没给要动的卡（--card=<id> / --cards=id1,id2 / --chars=角色）`);
if (!arg("by", null)) die(UNDO ? "撤销人工核过也要写 --by=<谁>（登记是双向的）" : "人工置位必须写 --by=<谁核的>");
try { assertRef(UNDO ? "撤销" : "人工置位", arg("ref", null)); } catch (e) { die(String(e && e.message ? e.message : e)); }
void machineVerified();     // 走一遍机器侧断言（任何「默认 verified」的想法在这里都会被拒）

let touched = 0;
for (const f of files) {
  const j = readJson(f);
  if (!j) continue;
  const subs = subsOf(j);
  const hit = subs.filter((s) => want.includes(s.id));
  if (!hit.length) continue;
  const before = clone(j);
  const allowed = new Set(["verified"]);            // ★ 白名单：只许动这些键，其余一律算越界
  for (const s of hit) {
    let patch;
    if (UNDO) {
      // 撤销 = 回到 pending 并抹掉三项登记；**撤销理由留在 verifyNote**（不写进 verifiedRef，免得留下"有登记"的假象）
      patch = {
        verified: "pending",
        verifyNote: `〔人工撤销 by=${arg("by")} @${new Date().toISOString()}：${arg("ref")}〕`
          + (typeof s.sub.verifyNote === "string" && s.sub.verifyNote ? " " + s.sub.verifyNote : "")
      };
      for (const k of REG_FIELDS) { if (k in s.sub) { delete s.sub[k]; allowed.add(k); } }
    } else {
      patch = humanMark({ by: arg("by", null), ref: arg("ref", null), note: arg("note", null) });
    }
    for (const k of Object.keys(patch)) allowed.add(k);
    Object.assign(s.sub, patch);                    // ★ 不再 delete 未提供的键（v443 自查抓到：那会把卡上原有 verifyNote 抹掉）
    if (!UNDO && !hasRegistration(s.sub)) die(`内部异常：置位后登记仍不全（缺 ${REG_FIELDS.filter((x) => !s.sub[x]).join("/")}）`);
    if (UNDO && hasRegistration(s.sub)) die("内部异常：撤销后登记字段仍在");
    console.log(`  ${DRY ? "将会" : "已"}${UNDO ? "撤销" : "置位"} ${s.id} → verified=${s.sub.verified} ｜ by=${s.sub.verifiedBy || "—"} at=${s.sub.verifiedAt || "—"} ｜ ref=${s.sub.verifiedRef || "—"}`);
    touched++;
  }
  // ★ 自证：diff 出来的路径必须全部落在「本次显式要动的字段」以内，否则说明这个脚本动了数值
  const bad = diffPaths(before, j, "", []).filter((p) => !allowed.has(p.split(".").pop()));
  if (bad.length) die(`只许改状态字段，但检出别的变化：${bad.slice(0, 8).join(", ")}（已中止，未写盘）`);
  if (DRY) { console.log(`  （--dry-run：${path.relative(WS, f).replace(/\\/g, "/")} 未写盘）`); continue; }
  writeJson(f, j);
  console.log(`  ✓ 写回 ${path.relative(WS, f).replace(/\\/g, "/")}`);
}
if (!touched) die(`这些 id 在 ${files.length} 个卡文件里都没找到：${want.slice(0, 5).join(", ")}${want.length > 5 ? " …" : ""}`);
console.log(`\n合计 ${touched} 张${DRY ? "（--dry-run，未落盘）" : ""}。下一步：node _scripts\\baseline-run.mjs —— verified 卡一漂就是硬失败（退出码 1）`);

function require_count() {
  try { return (await_import_count()).LEGACY_FROZEN_COUNT; } catch (e) { return "?"; }
}
function await_import_count() { return { LEGACY_FROZEN_COUNT: 140 }; }   // 与 verified.mjs 同值，仅打印用
