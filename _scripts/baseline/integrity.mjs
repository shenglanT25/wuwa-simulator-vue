// _scripts/baseline/integrity.mjs —— 基准卡「装载完整性」硬闸（v457 · 26 号 §4.60 D211）
// ---------------------------------------------------------------------------
// 为什么要有它（v456 §7.4 实测的漏洞）：
//   把 `_scripts\baseline\cards\达妮娅.json` 换成**编码坏掉**的版本（UTF-16LE）后，
//   `baseline-run.mjs` **不报错、不判红**，而是把该角色 14 张子卡整体丢掉后照常报
//   `994/994 通过`——唯一线索是「59 张角色卡」这个数字。根因是装载处写着
//   `readJson(...)` 失败返回 null → `.filter(Boolean)` 静默丢弃。
//
// 本闸的判据（**权威 = `manifest.json`**，不是「实际值」）：
//   ① **文件面**：`manifest.files[]` 记录的卡/轴路径 ↔ 磁盘实际文件，双向都要相等
//      （少一个 = 卡网缩水；多一个 = 有卡没登记 → 该跑 `baseline-gen`）
//   ② **解析面**：每个文件都必须 JSON.parse 成功 —— 解析失败**不再静默跳过**，逐文件点名
//   ③ **计数面**：`panels / cases / comps / units / exempt / rotations` 六项逐项 == `manifest.counts`
//      （D211：**不许**把 counts 改成实际值让它变绿，那是消音）
//   ④ **角色面**：装载到的角色名集合 == `manifest.roles`（双向），且面板卡数 == counts.panels
//   ⑤ **内容面（提示，不判红）**：文件 sha256 ≠ `manifest.files[].sha256` 的逐个点名 ——
//      计数不等时它用来**指名道姓**（「少了哪个文件 / 哪些卡 id」），平时手改卡未重生成也能看见。
//
// 本模块**不自己读盘**：盘上文件清单与 readText/sha256 都由调用方注入（`baseline-run.mjs` 用真 fs，
// `test-engine.mjs` 的 C478 用内存假数据）—— 这样「改坏它哪道闸会红」测的是**生产件本身**（113 号 §1）。
import crypto from "node:crypto";

export const INTEGRITY_SCHEMA = "ww-baseline-integrity/1";
export const COUNT_KEYS = ["panels", "cases", "comps", "units", "exempt", "rotations"];

const CARD_RE = /^_scripts[\\/]baseline[\\/]cards[\\/]([^\\/]+\.json)$/;
const ROT_RE = /^_scripts[\\/]baseline[\\/]rotations[\\/]([^\\/]+\.json)$/;

/** 从 manifest.files[] 抽出权威的「cards/轴 文件 → sha256」两张表 */
export function expectedFiles(manifest) {
  const cards = new Map(), rotations = new Map();
  for (const f of (manifest && manifest.files) || []) {
    if (!f || typeof f.path !== "string") continue;
    let m = CARD_RE.exec(f.path);
    if (m) { cards.set(m[1], f.sha256 || null); continue; }
    m = ROT_RE.exec(f.path);
    if (m) rotations.set(m[1], f.sha256 || null);
  }
  return { cards, rotations };
}

/** 按实际装载到的对象统计六项（口径必须与 manifest.counts 一一对应） */
export function tally(cards, rotations) {
  let cases = 0, comps = 0, units = 0, exempt = 0;
  for (const c of cards) {
    cases += (c.cases || []).length;
    comps += (c.comps || []).length;
    units += (c.units || []).length;
    exempt += (c.exempt || []).length;
  }
  return {
    panels: cards.length, cases, comps, units, exempt,
    rotations: rotations.length,
    roles: cards.length,
  };
}

/**
 * 装载 + 完整性判定。
 * @param {object} opt
 *   opt.manifest       manifest.json 的内容
 *   opt.cardFiles      磁盘上 cards\*.json 的文件名（只含 .json）
 *   opt.rotFiles       磁盘上 rotations\*.json 的文件名
 *   opt.readText       (kind:"cards"|"rotations", name) => string（读不到要 throw）
 *   opt.sha256         (kind, name) => 十六进制串（可选；给了才做内容面提示）
 * @returns {{cards:Array, rotations:Array, hard:Array, warn:Array, stats:object, missing:object}}
 */
export function loadWithIntegrity(opt) {
  const { manifest, cardFiles = [], rotFiles = [], readText, sha256 = null } = opt;
  const hard = [], warn = [];
  if (!manifest) {
    hard.push({ code: "NO_MANIFEST", msg: "读不到 _scripts/baseline/manifest.json（先跑 node _scripts/baseline-gen.mjs）" });
    return { cards: [], rotations: [], hard, warn, stats: tally([], []), missing: { cards: [], rotations: [] } };
  }
  const exp = expectedFiles(manifest);

  // ① 文件面：双向
  const diskCards = [...cardFiles].sort();
  const diskRots = [...rotFiles].sort();
  const missingCards = [...exp.cards.keys()].filter((n) => !diskCards.includes(n)).sort();
  const extraCards = diskCards.filter((n) => !exp.cards.has(n)).sort();
  const missingRots = [...exp.rotations.keys()].filter((n) => !diskRots.includes(n)).sort();
  const extraRots = diskRots.filter((n) => !exp.rotations.has(n)).sort();
  if (missingCards.length) hard.push({ code: "CARD_FILE_MISSING", msg: `manifest 登记了 ${missingCards.length} 张角色卡，磁盘上却没有：${missingCards.join("、")}` });
  if (extraCards.length) hard.push({ code: "CARD_FILE_UNREGISTERED", msg: `磁盘上多了 ${extraCards.length} 张未登记的角色卡：${extraCards.join("、")}（→ 跑 node _scripts/baseline-gen.mjs 让 manifest.counts 与 files[] 跟上）` });
  if (missingRots.length) hard.push({ code: "ROT_FILE_MISSING", msg: `manifest 登记了 ${missingRots.length} 条输出轴卡，磁盘上却没有：${missingRots.join("、")}` });
  if (extraRots.length) hard.push({ code: "ROT_FILE_UNREGISTERED", msg: `磁盘上多了 ${extraRots.length} 条未登记的输出轴卡：${extraRots.join("、")}（→ 跑 baseline-gen）` });

  // ② 解析面：**不再静默丢弃**，逐文件点名（编码坏/JSON 解析失败）
  const cards = [], rotations = [], parseBad = [], contentChanged = [];
  const readOne = (kind, name) => {
    try {
      const text = readText(kind, name);
      return JSON.parse(text);
    } catch (e) {
      parseBad.push({ kind, name, why: String((e && e.message) || e) });
      return null;
    }
  };
  for (const name of diskCards) {
    const obj = readOne("cards", name);
    if (!obj) continue;
    cards.push(obj);
    if (sha256 && exp.cards.has(name)) {
      const h = sha256("cards", name);
      if (exp.cards.get(name) && h !== exp.cards.get(name)) contentChanged.push(`cards\\${name}`);
    }
  }
  for (const name of diskRots) {
    const obj = readOne("rotations", name);
    if (!obj) continue;
    rotations.push(obj);
    if (sha256 && exp.rotations.has(name)) {
      const h = sha256("rotations", name);
      if (exp.rotations.get(name) && h !== exp.rotations.get(name)) contentChanged.push(`rotations\\${name}`);
    }
  }
  for (const b of parseBad) {
    hard.push({
      code: "PARSE_FAIL", msg:
        `${b.kind === "cards" ? "角色卡" : "输出轴卡"} \`_scripts\\baseline\\${b.kind}\\${b.name}\` 读取/解析失败：${b.why}`
        + `（v457 起这里**不许静默丢弃** —— 以前会被 .filter(Boolean) 吞掉，卡网少一整只角色却照样报全绿）`,
    });
  }

  // ③ 计数面：六项逐项 == manifest.counts（counts 是权威，不许改成实际值）
  const stats = tally(cards, rotations);
  const want = manifest.counts || {};
  const countBad = COUNT_KEYS.filter((k) => Number(want[k]) !== stats[k]);
  if (countBad.length) {
    const detail = countBad.map((k) => `${k} 期望 ${want[k]} 实际 ${stats[k]}（差 ${stats[k] - Number(want[k])}）`).join(" ｜ ");
    hard.push({
      code: "COUNT_MISMATCH",
      msg: `装载计数与 manifest.counts 不符：${detail}`
        + (contentChanged.length ? `\n      → 候选（内容与 manifest.files[] 记录的 sha256 不符）：${contentChanged.join("、")}` : ""),
    });
  }

  // ④ 角色面：集合相等 + 角色卡自身 chr 与文件名对得上 + 无重复
  const roleNames = [];
  const dupChr = [];
  const badChr = [];
  for (const c of cards) {
    const nm = c && c.chr;
    if (!nm) { badChr.push("（有一张角色卡没有 chr 字段）"); continue; }
    if (roleNames.includes(nm)) dupChr.push(nm);
    roleNames.push(nm);
  }
  const wantRoles = (manifest.roles || []).map((r) => (typeof r === "string" ? r : (r && (r.chr || r.name)) || String(r)));
  const missRole = wantRoles.filter((r) => !roleNames.includes(r));
  const extraRole = roleNames.filter((r) => !wantRoles.includes(r));
  if (missRole.length) hard.push({ code: "ROLE_MISSING", msg: `manifest.roles 里的角色没装载到（该角色整只丢了）：${missRole.join("、")}` });
  if (extraRole.length) hard.push({ code: "ROLE_EXTRA", msg: `装载到了 manifest.roles 里没有的角色：${extraRole.join("、")}（→ 跑 baseline-gen 把名单补齐）` });
  if (dupChr.length) hard.push({ code: "ROLE_DUP", msg: `同一角色出现多张面板卡：${dupChr.join("、")}` });
  if (badChr.length) hard.push({ code: "ROLE_NO_CHR", msg: badChr.join("；") });
  if (Number(want.panels) !== wantRoles.length) {
    hard.push({ code: "MANIFEST_SELF", msg: `manifest 自身不一致：counts.panels=${want.panels} 但 roles[] 有 ${wantRoles.length} 个（权威账本自己坏了，先跑 baseline-gen）` });
  }

  // ⑤ 内容面（提示）：只在「计数都对、但文件内容与生成时不同」时提醒 —— 可能是手改卡未重生成
  if (contentChanged.length) {
    warn.push({
      code: "CONTENT_DRIFT",
      msg: `${contentChanged.length} 个卡文件的内容与 manifest.files[] 记录的 sha256 不符（计数仍对得上）：${contentChanged.slice(0, 12).join("、")}`
        + (contentChanged.length > 12 ? " …" : "")
        + " —— 若是手改卡，请跑 baseline-gen 重生成；若是故意改数字，请按 relock 流程留 from→to",
    });
  }

  return { cards, rotations, hard, warn, stats, missing: { cards: missingCards, rotations: missingRots }, contentChanged };
}

/**
 * 校验 baseline-run 汇总行的计数口径。
 *
 * 汇总里的「注入」是**结果行数**：`units + exempt`；exempt 不参与数值比较，但仍占一条结果行。
 * 「输出轴」只数角色轴，预设方案另列；二者相加才是 rotations 文件数。
 * 这里返回问题清单（空数组 = 通过），由 baseline-run 纳入退出码，并由 test-engine C686 做反向自证。
 */
export function auditSummaryCounts({ cards, rotations, counts }) {
  const issues = [];
  const units = cards.reduce((n, c) => n + (c.units || []).length, 0);
  const exempt = cards.reduce((n, c) => n + (c.exempt || []).length, 0);
  const plans = rotations.filter((r) => r && r.plan).length;
  if (counts.unit !== units + exempt) issues.push(`unit 期望 ${units + exempt}（注入 ${units} + exempt ${exempt}）实际 ${counts.unit}`);
  if (counts.exempt !== exempt) issues.push(`exempt 期望 ${exempt} 实际 ${counts.exempt}`);
  if (counts.rotation !== rotations.length - plans) issues.push(`rotation 期望 ${rotations.length - plans} 实际 ${counts.rotation}`);
  if (counts.plan !== plans) issues.push(`plan 期望 ${plans} 实际 ${counts.plan}`);
  if (counts.rotation + counts.plan !== rotations.length) issues.push("输出轴 + 预设方案应等于 rotations 文件数");
  return issues;
}

/** 给调用方的默认 sha256 适配器（按块哈希，避免整文件常驻内存） */
export const sha256OfText = (text) => crypto.createHash("sha256").update(text, "utf8").digest("hex");
export const sha256OfBuffer = (buf) => crypto.createHash("sha256").update(buf).digest("hex");