// _scripts/baseline/ledger.mjs —— 双基线「账本三处拷贝」的唯一读取与比对口径（v443 F3）
// ---------------------------------------------------------------------------
// 背景（`_work\v441-基准体系体检.md` F3）：同一条基线值在项目里存了三处，互相都不看一眼：
//   ① test-engine.mjs 的 `const BASELINE = { plan_jin, plan_zanfei }` —— **权威**（C5 拿它比实测）
//   ② `_scripts/baseline/rotations/plan_jin.json` / `plan_zanfei.json` 的 `expect.kpi` —— plan 卡镜像
//      （卡里 `authoritative` 字段自己写着「本卡只是镜像」，但「必须一致」只是口头约定）
//   ③ `_scripts/baseline/manifest.json` 的 `engine.testBaseline` —— 生成时盖的第三份
//      ⚠ 派单说这份在 `data\_manifest.js`，实测不在（那个文件没有 engine 块）；真正脱节的这份在
//        `_scripts\baseline\manifest.json`，写它是 `_scripts\baseline-gen.mjs` 的 `engineInfo`。
//   ③ 已经错了：v431「未建模批 1c」把赞菲光实测推到 2,481,431 并重锁了 plan 卡（见本仓
//      manifest.relock.history 里 mode=verified 那两条 reason：「plan_zanfei 镜像同步 2481431」），
//      但 ③ 还写着 v394 的 2,392,877 —— 差 88,554，且全仓没有任何读方（v441 F3/F4「无消费者的账本必然腐烂」）。
//
// 本文件把「怎么读这三处、怎么算不一致」定成一份口径，三方共用：
//   · `_scripts/baseline-run.mjs` → 【闸1b · 基线账本三方交叉】（常驻，不一致 = 退出码 1）
//   · `_scripts/test-engine.mjs`  → C453（含反向自证）
//   · `_scripts/baseline-gen.mjs` → 写 ③ 之前从 ① 现读现写（写方不再手抄，杜绝再生成时把它写回旧值）
//
// ★ 这道交叉断言**能拦什么 / 拦不住什么**（如实写清，不要当成万能）
//   能拦：三处任意一处**没同步**（改了 C5 常量忘了重锁 plan 卡；重锁了卡忘了改常量；
//         跑了 gen 但账本被手改回旧值；有人把字面量又抄回 gen）。这类「单点改口」当场判红。
//   也能拦：三处彼此相等但**都不等于实测** —— 那一轮 `baseline-run` 的 plan 卡比对（卡 vs 现算）
//         与 `test-engine` C5（实测 vs 常量）会从另一头报错，两条闸合起来构成闭环。
//   拦不住：**同一轮改动里三处一起改口**（改动会话同时更新 C5 常量 + 重锁 plan 卡 + 刷账本），
//         而引擎其实改错了 —— 三处仍逐字相等、plan 卡仍 == 实测、C5 仍 == 常量，本断言 0 报警。
//         这正是 v441 §7 说的「两道闸一起改口、体系内没有第三只眼」的形态；本断言只是把
//         「三处拷贝互相都不看一眼」这条**最省事的掩盖通道**堵掉，把它变成需要同时改三处
//         （成本与留痕都变大），并没有造出真正的第三方裁判。
//   那时候剩下的第三方只有：① 人工核过并留了登记的 `verified` 卡（v443 F2 的登记字段 + 140 张冻结名单）
//         ② `manifest.relock.history` 的 reason + oldValues 字段级留痕（改了哪个数、从几到几）
//         ③ 用户自己拍板的两条基线数值。要真正拦住「一起改口」，得靠 ② 的 reason 逐条对原文复核，
//         那是人工环节，不是脚本能自证的。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const LEDGER_KEYS = ["plan_jin", "plan_zanfei"];
export const LEDGER_NAMES = {
  testEngineConst: "① test-engine.mjs 的 BASELINE 常量（权威，C5 比的就是它）",
  planCards: "② 基准 plan 卡 expect.kpi（rotations/plan_jin.json / plan_zanfei.json）",
  manifestLedger: "③ baseline/manifest.json 的 engine.testBaseline（gen 写的那份账本）"
};

/** ① 从 test-engine.mjs 源码里读 BASELINE 字面量。
 *  ★ 只认代码行：块里注释写了十几代旧值（`plan_zanfei 2,393,655 → **2,392,877**` 之类），
 *    按「行内含 key 就取数」必然假红 —— v439 的 C400 就是被注释里的裸 indexOf 骗过一次（D169④）。 */
export function parseTestEngineBaseline(src) {
  const start = src.indexOf("const BASELINE = {");
  if (start < 0) throw new Error("test-engine.mjs 里没找到 `const BASELINE = {`");
  const end = src.indexOf("\n};", start);
  if (end < 0) throw new Error("BASELINE 块没有收尾的 `};`");
  const code = src.slice(start, end).split(/\r?\n/)
    .map((l) => l.replace(/\/\/.*$/, ""))            // 去掉行尾注释
    .filter((l) => !/^\s*\/\//.test(l))              // 去掉整行注释
    .join("\n");
  const values = {}, raw = {};
  for (const k of LEDGER_KEYS) {
    const m = code.match(new RegExp("(^|[,{\\s])" + k + "\\s*:\\s*(\\d+)"));
    if (!m) throw new Error(`BASELINE 代码行里没解析到 ${k}（别把它写在注释里）`);
    raw[k] = m[2];
    values[k] = Number(m[2]);
  }
  return { values, raw, where: "_scripts/test-engine.mjs const BASELINE" };
}

/** ② plan 卡镜像：caller 传已解析好的 rotation 卡对象数组（baseline-run 本来就全读了，不重复读盘） */
export function readPlanCardLedger(planCards) {
  const values = {}, raw = {}, missing = [];
  for (const k of LEDGER_KEYS) {
    const c = (planCards || []).find((r) => r.plan === k);
    if (!c || !c.expect || typeof c.expect.kpi !== "number") { missing.push(k); continue; }
    values[k] = c.expect.kpi;
    raw[k] = String(c.expect.kpi);
  }
  return { values, raw, missing, where: "_scripts/baseline/rotations/plan_*.json expect.kpi" };
}

/** ③ manifest 的 engine.testBaseline */
export function readManifestLedger(manifest) {
  const tb = ((manifest || {}).engine || {}).testBaseline || null;
  const values = {}, raw = {};
  const missing = [];
  for (const k of LEDGER_KEYS) {
    const v = tb && tb[k];
    if (typeof v !== "number") { missing.push(k); continue; }
    values[k] = v; raw[k] = String(v);
  }
  return { values, raw, missing, where: "_scripts/baseline/manifest.json engine.testBaseline" };
}

/** 卡头戳记（③ 的复制品，每张卡文件头一份）：**不参与逐字相等判定**
 *  理由：那是「生成当时账本长什么样」的戳记（与 generatedAt / htmlSha 同一类），
 *  把卡头纳入等值判定就等于要求「改一次账本要重刷 51 个卡文件」= 动卡。
 *  v443 实测这 51 处全是 2392877（gen 写手抄常量 → 生成时就带着错值），
 *  下一次任何批次跑 `baseline-gen`（写方已改成现读 ①）会自动刷正。 */
export function cardStampLedger(cardObjs) {
  const dist = {};
  for (const c of cardObjs || []) {
    const tb = ((c || {}).engine || {}).testBaseline;
    if (!tb) continue;
    for (const k of LEDGER_KEYS) {
      const v = tb[k];
      const key = k + "=" + (typeof v === "number" ? v : "缺失");
      dist[key] = (dist[key] || 0) + 1;
    }
  }
  return dist;
}

/** ①→③ 的写方必须是「现读现写」，不许再手抄字面量（防 gen 被改回硬编码） */
export function genWritesDerived(src) {
  const i = src.indexOf("testBaseline:");
  if (i < 0) return { ok: false, why: "baseline-gen.mjs 里没有 testBaseline 写入点" };
  const line = src.slice(i, src.indexOf("\n", i));
  const derived = /TEST_ENGINE_BASELINE/.test(line) && !/\d{6,}/.test(line);
  return { ok: derived, line: line.trim(), why: derived ? "写方从 test-engine 现读（写不回旧值）" : "写方又出现字面量了" };
}

/** 三处（+写方判据）汇总 */
export function collectBaselineLedgers(opts = {}) {
  const {
    testEnginePath = path.join(WS, "_scripts", "test-engine.mjs"),
    genPath = path.join(WS, "_scripts", "baseline-gen.mjs"),
    manifest = null, planCards = null, cardObjs = null
  } = opts;
  const src = fs.readFileSync(testEnginePath, "utf8");
  const out = {
    testEngineConst: parseTestEngineBaseline(src),
    planCards: readPlanCardLedger(planCards),
    manifestLedger: readManifestLedger(manifest)
  };
  out.genWriter = genWritesDerived(fs.readFileSync(genPath, "utf8"));
  out.cardStamps = cardStampLedger(cardObjs);
  return out;
}

/** 比对：任一处缺失或彼此不等 → 返回不一致清单（空数组 = 三处逐字相等） */
export function diffBaselineLedgers(ledgers) {
  const parts = ["testEngineConst", "planCards", "manifestLedger"];
  const bad = [];
  for (const k of LEDGER_KEYS) {
    const vals = {}, texts = {};
    const miss = [];
    for (const p of parts) {
      const L = ledgers[p];
      const v = L && L.values ? L.values[k] : undefined;
      texts[k] = texts[k] || {};
      if (typeof v !== "number") { miss.push(p); vals[p] = null; }
      else { vals[p] = v; texts[k][p] = L.raw[k]; }
    }
    const distinct = [...new Set(parts.map((p) => vals[p]))];
    const row = { key: k, values: vals, raw: texts[k], missing: miss };
    if (miss.length || distinct.length !== 1 || distinct[0] == null) bad.push(row);
    else if (!Number.isInteger(distinct[0]) || distinct[0] <= 0) bad.push({ ...row, why: "取值不是正整数" });
  }
  return bad;
}

/** 给「反向自证」用：把三处之一在内存里改坏，看比对器抓不抓得到（不写盘） */
export function tamperLedger(ledgers, which, key, delta = 1) {
  const cp = JSON.parse(JSON.stringify(ledgers));
  if (!cp[which] || !cp[which].values || typeof cp[which].values[key] !== "number") {
    throw new Error(`tamperLedger: 没有 ${which}.${key} 这份账本`);
  }
  cp[which].values[key] += delta;
  cp[which].raw[key] = String(cp[which].values[key]);
  return cp;
}
