// _scripts/baseline-run.mjs —— 角色基准「跑测器」（只读，不写基准数字）
// ---------------------------------------------------------------------------
// 用法（在项目根）：
//   node _scripts/baseline-run.mjs                     # 全量跑：PASS / 哪张卡差多少；有漂移退出码 1
//   node _scripts/baseline-run.mjs --chars=清宵         # 只跑某几个角色
//   node _scripts/baseline-run.mjs --verbose           # 逐条打印（默认只打汇总 + 失败项）
//   node _scripts/baseline-run.mjs --level=verified     # 只把 verified（人工核过）的漂移算失败
//   node _scripts/baseline-run.mjs --selftest           # 只跑「反向自证」：故意改坏一张卡，必须被抓到
//   node _scripts/baseline-run.mjs --json               # 额外把结果写 baseline/report/latest.json（默认就写）
//
// 三道闸（与 33 号设计 §3.4 对应）+ v443 补的两道账本闸：
//   闸1 结构校验 —— 每张卡字段齐全、角色/技能/套装/武器名都存在、无 NaN/Infinity、单技能卡覆盖 0/1/3/6 链
//   闸1b 基线账本三方交叉（v443 F3）—— C5 常量 / plan 卡 kpi / manifest.engine.testBaseline 必须逐字相等
//   闸1c verified 登记台账（v443 F2）—— verified 只能人工置位并留登记；无登记的只许是 v443 前冻结的那批
//   闸2 反向自证 —— 把每类卡各改坏一处，比较器必须报 FAIL（本脚本末尾自动跑；--selftest 只跑这一段）
//                 ★ v443 F5：5 类 → 8 类（补 plan 卡 / rotation effTotal / case 逐段 parts），
//                   且改坏之后调的是 comparators.mjs 里那批**生产比较器**（与主循环同一份代码）
//                 ★ v446：8 类 → 17 类（comp 逐段 / comp.soloHits / panel.cdmTotal / unit.base 三项 /
//                   rotation.idx / plan.hitCount / case·comp·rotation 三类 buff 账本），新增判定与自证同批落地
//   闸3 人工抽查 —— verified 卡变化即「权威漂移」（退出码 1），pending 卡变化即「未核基准变化」
//
// 三态口径（`verified` 字段，实现见 _scripts/baseline/verified.mjs）：
//   verified = 人工核过（v443 起必须带 verifiedBy/verifiedAt/verifiedRef 登记）→ 任何变化都是回归警报，禁止自动重锁
//   pending  = 机器从当前实现生成，没人核过 → 允许重锁，但必须先在本脚本看到 diff 并写进报告
//   exempt   = 确认不适用（必须写 reason）→ 不比对数值
//   ⚠ v442 及以前有 140 张注入卡是生成器默认分支自动升的 verified（无登记）：不降级（降级会让
//     「权威漂移」这道闸当场失去参照），改由闸1c 按「无登记 + 卡文件生成时间早于 v443」识别并冻结计数。
import fs from "node:fs";
import path from "node:path";
import {
  openEngine, readJson, writeJson, ensureDirs, sha256File, sha256Text, gitHead,
  CARDS_DIR, ROT_DIR, BASE_DIR, REPORT_DIR, WS, CHAIN_ASSERT, eq3
} from "./baseline/core.mjs";
// ★ v443：比较器 / 账本 / verified 台账 / 常驻自证清单都抽成共享模块，
//   与 test-engine.mjs（C453 / C454 / C455）共用同一批实现，不再各写一份口径。
import { cmpPanel, cmpCase, cmpComp, cmpUnit, cmpRotation, cmpPlan, fmt, pct, sum } from "./baseline/comparators.mjs";
import { collectBaselineLedgers, diffBaselineLedgers, LEDGER_NAMES, LEDGER_KEYS } from "./baseline/ledger.mjs";
import { auditVerifiedLedger, eachSubCard, LEGACY_FROZEN_COUNT, VERIFIED_STATES } from "./baseline/verified.mjs";
import { runSelftests, SELFTEST_KINDS } from "./baseline/selftest.mjs";
// ★ v457（26 号 §4.60 D211）：装载完整性硬闸 —— 以前 `readJson` 失败返回 null 被 `.filter(Boolean)` 静默吞掉，
//   坏编码/缺文件/子卡被截断三种坏法都会「少一整只角色的卡 + 照常全绿」（v456 §7.4 实测 994/994）。
import { loadWithIntegrity, COUNT_KEYS, auditSummaryCounts } from "./baseline/integrity.mjs";

const argv = process.argv.slice(2);
const arg = (k, d = null) => {
  const hit = argv.find((a) => a.startsWith("--" + k + "="));
  return hit ? hit.slice(k.length + 3) : d;
};
const flag = (k) => argv.includes("--" + k);
const ONLY = (arg("chars") || "").split(",").filter(Boolean);
const LEVEL = arg("level", "all");          // all | verified
const VERBOSE = flag("verbose");
const SELFTEST_ONLY = flag("selftest");
const t0 = Date.now();

// ============================================================
// 0. 载入基准
// ============================================================
ensureDirs();
const manifest = readJson(path.join(BASE_DIR, "manifest.json"));
if (!manifest) fail("找不到 _scripts/baseline/manifest.json，先跑 node _scripts/baseline-gen.mjs");

// ★ v457：装载走「完整性硬闸」——文件面/解析面/计数面/角色面/内容面五道一起判，
//   **不许**再把解析失败的文件静默丢掉（D211：manifest.counts 是权威，不许改成实际值）。
const cardFiles = fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith(".json")).sort();
const rotFiles = fs.readdirSync(ROT_DIR).filter((f) => f.endsWith(".json")).sort();
const integrity = loadWithIntegrity({
  manifest, cardFiles, rotFiles,
  readText: (kind, name) => fs.readFileSync(path.join(kind === "cards" ? CARDS_DIR : ROT_DIR, name), "utf8"),
  sha256: (kind, name) => sha256File(path.join(kind === "cards" ? CARDS_DIR : ROT_DIR, name)),
});
const allCards = integrity.cards;            // 全量（不受 --chars 过滤影响：闸看的是整份卡网）
const rotations = integrity.rotations;
const cards = allCards.filter((c) => !ONLY.length || ONLY.includes(c.chr));
const roleRots = rotations.filter((r) => r.chr && (!ONLY.length || ONLY.includes(r.chr)));
const planRots = rotations.filter((r) => r.plan);
const integrityBad = integrity.hard;

const results = { panel: [], case: [], comp: [], unit: [], rotation: [], plan: [] };
const warnings = [];
const structural = [];

// ============================================================
// 0b. 闸0：装载完整性（v457 · 26 号 §4.60 D211）—— 常驻，任何 --chars 运行也照跑
//   判据：文件面（manifest.files[] ↔ 磁盘双向）/ 解析面（每文件必须 JSON.parse 成功）/
//        计数面（panels·cases·comps·units·exempt·rotations 六项 == manifest.counts）/
//        角色面（角色名集合 == manifest.roles 双向，无重名）/ 内容面（sha256 ≠ 记录 → 提示）
//   ⚠ 计数不等**不许**把 counts 改成实际值让它变绿（那是消音），要查是哪个文件坏了/少了。
// ============================================================
{
  const st = integrity.stats;
  const head = `【闸0 · 装载完整性】`;
  const line = `${st.panels} 角色卡 / ${st.rotations} 轴卡（其中输出轴 ${st.rotations - planRots.length} / 预设方案 ${planRots.length}）`
    + ` / 单技能 ${st.cases} / 对比 ${st.comps} / 注入 ${st.units} / exempt ${st.exempt}`;
  if (!integrityBad.length) {
    console.log(`${head}✓ ${line} —— 与 manifest.counts 六项逐项相等（${COUNT_KEYS.join("·")}）；`
      + `文件面 ${st.panels + st.rotations} 个全部在位、全部可解析；角色名 ${new Set(allCards.map((c) => c.chr)).size} 个与 manifest.roles 一致`);
  } else {
    console.log(`${head}✗ ${integrityBad.length} 处装载问题（**卡网可能已悄悄缩水**，下面的通过数不可信）`);
    console.log(`   实测装载：${line}`);
    for (const h of integrityBad) console.log(`   ✗ [${h.code}] ${h.msg}`);
  }
  for (const w of integrity.warn) console.log(`   ⚠ [${w.code}] ${w.msg}`);
}

// ============================================================
// 1. 闸1：结构校验（不进引擎的静态检查）
// ============================================================
function need(cond, cardId, msg) { if (!cond) structural.push({ card: cardId, msg }); }

for (const c of cards) {
  const id = `panel/${c.chr}`;
  need(c.schema === "ww-baseline/1", id, "schema 缺失/不符");
  need(!!c.chr && !!c.key && !!c.elem, id, "chr/key/elem 缺失");
  need(!!c.panel && !!c.panel.spec && Array.isArray(c.panel.spec.slots), id, "panel.spec.slots 缺失");
  need((c.panel.spec.slots || []).length === 5, id, "面板槽位不是 5 个");
  need(["pending", "verified", "exempt"].includes(c.panel.verified), id, "panel.verified 取值非法");
  for (const [k, v] of Object.entries(c.panel.expect || {})) {
    need(typeof v === "number" && Number.isFinite(v), id, `panel.expect.${k} 非有限数`);
  }
  need((c.panel.expect || {}).whiteAtk > 0, id, "whiteAtk = 0（角色没注册 / 面板没装上）");
  need((c.panel.expect || {}).atkPct > 0, id, "atkPct = 0（主词条没进乘区）");
  for (const cs of c.cases || []) {
    need(!!cs.skill && !!cs.skillType && typeof cs.mult === "number", cs.id, "skill/skillType/mult 缺失");
    const chains = (cs.rows || []).map((r) => r.chain);
    for (const c0 of CHAIN_ASSERT) need(chains.includes(c0), cs.id, `缺链 ${c0} 的断言行`);
    // ★ v385：`expectZero` —— 语义就是 0 伤害的技能卡（相里要 延1：原文延奏自身无伤害，伤害由跨角色追击产生）
    need(cs.expectZero
      ? (cs.rows || []).every((r) => Number.isFinite(r.dmg) && r.dmg === 0)
      : (cs.rows || []).every((r) => Number.isFinite(r.dmg) && r.dmg > 0),
      cs.id, cs.expectZero ? "声明了 expectZero 却出现非 0 伤害" : "存在 0/NaN/负值伤害（如语义就是 0 需显式 expectZero）");
    need(typeof cs.chainSensitive === "boolean", cs.id, "chainSensitive 缺失");
    need(cs.deterministic === true, cs.id, "生成时两次跑结果不一致（确定性探针未通过）");
  }
  for (const cp of c.comps || []) {
    need(Array.isArray(cp.axis) && cp.axis.length > 0, cp.id, "axis 为空");
    need(Array.isArray(cp.soloAxis) && cp.soloAxis.length > 0, cp.id, "soloAxis 为空");
    need(cp.expect && Number.isFinite(cp.expect.ratio), cp.id, "expect.ratio 缺失");
    need((cp.panels || []).length >= 1, cp.id, "panels 为空");
    // ★ v446（F6）：逐段清单必须在位且段数 == 吃/中侧命中行数（v444 p11 实测 137/137 全在位、0 红）
    need(Array.isArray(cp.expect.targetParts) && cp.expect.targetParts.length === cp.expect.targetHits,
      cp.id, "targetParts 缺失或段数与 targetHits 不符（逐段闸的存侧前提）");
  }
  for (const u of c.units || []) {
    need(u.compare === "ratio", u.id, "unit 卡必须 compare=ratio");
    need(u.expect && Number.isFinite(u.expect.formulaValue), u.id, "formulaValue 缺失");
    need(!!u.basis && Number.isFinite(u.basis.cr) && Number.isFinite(u.basis.cd), u.id, "basis.cr/cd 缺失");
  }
  for (const ex of c.exempt || []) need(!!ex.reason && ex.reason.length > 10, ex.id, "exempt 必须写 reason");
}
for (const r of roleRots) {
  need(Array.isArray(r.rows) && r.rows.length >= 3, r.id, "输出轴至少 3 步");
  need(Number.isFinite(r.expect && r.expect.cum), r.id, "expect.cum 缺失");
  need((r.expect.hits || []).length === r.expect.hitCount, r.id, "hits 行数与 hitCount 不符");
}
if (structural.length) {
  console.log("【闸1 · 结构校验】✗ " + structural.length + " 处问题");
  for (const s of structural) console.log("   ✗ " + s.card + " —— " + s.msg);
} else {
  console.log(`【闸1 · 结构校验】✓ ${cards.length} 张角色卡 / ${roleRots.length} 条输出轴 / ${planRots.length} 条预设方案卡：字段齐全、名字都存在、无 NaN、单技能卡覆盖 0/1/3/6 链`);
}

// ============================================================
// 1b. 闸1b：基线账本三方交叉（v443 F3）
//   双基线在项目里存了三处拷贝，v441 体检时它们互不校验、且第③处已脱节（plan_zanfei 写着 2392877，
//   实际 2481431）。从这一版起三处必须逐字相等，任一处没同步就判红。口径实现在 `_scripts/baseline/ledger.mjs`。
// ============================================================
const allCardsForLedger = allCards;   // v457：装载时已拿到全量（不再为 --chars 二次读盘）
const ledgers = collectBaselineLedgers({ manifest, planCards: planRots, cardObjs: allCardsForLedger });
const ledgerBad = diffBaselineLedgers(ledgers);
const ledgerLines = [];
for (const k of LEDGER_KEYS) {
  const a = ledgers.testEngineConst.values[k], b = ledgers.planCards.values[k], c2 = ledgers.manifestLedger.values[k];
  ledgerLines.push(`  ${k.padEnd(12)} ① C5 常量 ${a} ｜ ② plan 卡 ${b} ｜ ③ manifest 账本 ${c2}`
    + (a === b && b === c2 ? "  ✓ 逐字相等" : "  ✗ 不一致"));
}
const stampTxt = Object.entries(ledgers.cardStamps || {}).map(([x, n]) => `${x}×${n}`).join(" ");
// ★ 能拦什么 / 拦不住什么（v441 F3 的尖锐那句：改动会话同时更新常量与重锁卡 = 两道闸一起改口）
const ledgerBoundary = "本闸只拦「三处不同步」；同一轮把三处一起改口、而引擎其实改错了，三处仍相等 → 0 报警。"
  + "那时剩下的第三只眼只有人工核过并登记的 verified 卡（闸1c）+ manifest.relock 的 reason/oldValues 留痕 + 用户拍板。";

// ============================================================
// 1c. 闸1c：verified 登记台账（v443 F2）
//   口径：机器生成一律 pending；`verified` 只能由 `node _scripts/baseline-verify.mjs --card=… --by=… --ref=…`
//   人工显式置位，并留 verifiedBy / verifiedAt / verifiedRef 三个可核对字段。
//   v443 前生成器默认分支白送的那 140 张不降级（会让「权威漂移」这道闸当场失去参照），
//   改为「无登记 + 卡文件生成时间早于 v443」识别，台数只许随人工登记递减（棘轮 ≤140）。
// ============================================================
const subEntries = [];
for (const c of allCards) eachSubCard(c, (sub, id, at) => subEntries.push({ id, sub, fileGeneratedAt: at }));
for (const r of rotations) eachSubCard(r, (sub, id, at) => subEntries.push({ id, sub, fileGeneratedAt: at }));
const vAudit = auditVerifiedLedger(subEntries);

// ============================================================
// 2. 跑测
//   ★ v443：比较器本体移到 `_scripts/baseline/comparators.mjs`，
//     主循环（这段）、闸2 反向自证、test-engine C455 调的是同一批函数
//     —— 以前自证里另写了一份迷你比较器，「故意改坏必须被抓到」验的是副本，
//     真比较器被改坏（如放宽容差）照样全绿（v441 F12「守门人无人守门」）。
// ============================================================
const eng = await openEngine();

// 链声明表：BUFFS 里 chain>0 且点名了某技能 → 该技能「理论上该链敏感」
const chainDecl = JSON.parse(eng.run(`JSON.stringify((function(){
  var o = {};
  BUFFS.forEach(function(b){
    if (!b.chain) return;
    var list = [].concat(b.onlySkills || [], b.skills || []);
    list.forEach(function(c){
      var cn = chrCN(b.chr);
      (o[cn] = o[cn] || {})[c] = Math.max(o[cn][c] || 0, b.chain);
    });
  });
  return o;
})())`));

function record(kind, entry) {
  results[kind].push(entry);
  return entry;
}

if (!SELFTEST_ONLY) {
  for (const c of cards) {
    const r0 = cmpPanel(eng, c);
    record("panel", { id: `panel/${c.chr}`, state: c.panel.verified, ok: r0.diffs.length === 0, diffs: r0.diffs, detail: r0.detail });
    for (const cs of c.cases) {
      const r = cmpCase(eng, c, cs, { chainDecl, chr: c.chr });
      record("case", { id: cs.id, state: cs.verified, ok: r.diffs.length === 0, diffs: r.diffs, detail: r.detail });
    }
    for (const cp of c.comps) {
      const r = cmpComp(eng, cp);
      record("comp", { id: cp.id, state: cp.verified, ok: r.diffs.length === 0, diffs: r.diffs, detail: r.detail });
    }
    for (const u of c.units) {
      const r = cmpUnit(eng, c, u);
      record("unit", { id: u.id, state: u.verified, ok: r.diffs.length === 0, diffs: r.diffs, detail: r.detail });
    }
    // ---- exempt 卡：不比对数值，但要求 reason 存在（闸1 已查），这里只登记 ----
    for (const ex of c.exempt || []) record("unit", { id: ex.id, state: "exempt", ok: true, diffs: [], detail: "不适用（已写 reason）" });
  }
  for (const r of roleRots) {
    const x = cmpRotation(eng, r);
    record("rotation", { id: r.id, state: r.verified, ok: x.diffs.length === 0, diffs: x.diffs, detail: x.detail });
  }
  // ---- 预设方案卡（两条基线的只读镜像；账本三方交叉见闸1b） ----
  for (const p of planRots) {
    const x = cmpPlan(eng, p);
    record("plan", { id: p.id, state: p.verified, ok: x.diffs.length === 0, diffs: x.diffs, detail: x.detail });
  }
}

// ============================================================
// 3. 闸2：常驻反向自证（故意改坏一处，生产比较器必须报错）
//   ★ v443 F5：5 类 → 8 类，补 plan 卡 / rotation.effTotal 支路 / case 逐段 parts
//     （v441 §6 现场补做的 D-1 / D-2 / D-3 固化进常驻），清单与判据在 `_scripts/baseline/selftest.mjs`
//   ★ v446：8 类 → 17 类（新增判定一律同批进常驻自证，不许只加判定不加自证）
// ============================================================
const selftest = runSelftests({ eng, ctx: { cards, roleRots, planRots } });

// ============================================================
// 5. 人工抽查清单（闸3 的待办表；与卡同步生成，永远不过期）
// ============================================================
function manualChecklist() {
  const lines = [];
  lines.push("# 角色基准 · 人工抽查清单（自动生成，别手改）");
  lines.push("");
  lines.push(`> 由 \`node _scripts\\baseline-run.mjs\` 生成 ｜ 基准生成时间 ${manifest.generatedAt} ｜ 引擎 ${manifest.engine.git}`);
  lines.push("> **只有人工核过并改成 `\"verified\"` 的卡才算权威**；`pending` 卡的数字只是「当前实现如此」。");
  lines.push("> ★ v443 F2 起，置位**只能**走登记入口（手改 JSON 已不被承认）：");
  lines.push("> `node _scripts\\baseline-verify.mjs --card=<id> --by=<谁> --ref=<凭什么：哪条原文/哪个公式/哪份报告>`");
  lines.push("> —— 必须留 `verifiedBy`/`verifiedAt`/`verifiedRef` 三个字段，缺任一项闸1c 判红；`--undo` 撤销同样要写 by/ref。");
  lines.push("> 生成器（baseline-gen.mjs）从此一律落 `pending`，不再有任何「默认升 verified」的分支。");
  lines.push("> 数字变了先 `node _scripts\\baseline-gen.mjs --relock=verified --reason=\"…\"` 并把人话理由写进报告。");
  lines.push(`> 现存 verified ${vAudit.verified} 张中，有登记的 ${vAudit.registered} 张，v443 前生成器默认升的 ${vAudit.legacyUnregistered} 张（无登记，按派单口径不降级 —— 待人工核 10 张见 _work\\v443-F2待人工核清单.md）。`);
  lines.push("");
  let n = 0;
  // ★ 参考轴批（v593）：隐藏参考方案的 id（判据 = 数据侧 `DATA_PLANS[].hidden`；`eng.api.PLANS` 就是引擎那份）
  const hiddenPlanIds = new Set((((eng.api || {}).PLANS) || []).filter((x) => x && x.hidden).map((x) => x.id));
  for (const c of cards) {
    lines.push(`## ${c.chr}（${c.elem} · ${c.role}）`);
    lines.push("");
    lines.push("| # | 卡 | 现在 | 要核什么 |");
    lines.push("|---|---|---|---|");
    const add = (id, state, what) => { n++; lines.push(`| ${n} | \`${id}\` | ${state} | ${what} |`); };
    add(`panel/${c.chr}`, c.panel.verified,
      `套装=${c.panel.spec.setName || c.panel.spec.set}（${c.panel.source.set}）、专武=${c.panel.spec.weaponName}、4C=${c.panel.spec.mains[4]}`
      + (c.panel.mainsChoice ? `（⚠ 已用次选项：${c.panel.mainsChoice.why}）` : "")
      + (c.panel.source.setConflict ? `（⚠ 套装口径冲突：${c.panel.source.setConflict}）` : "")
      + (c.panel.handConfig && c.panel.handConfig.exists ? `（与项目手写配置 ${c.panel.handConfig.identical ? "**逐位相同**" : "不同"}）` : ""));
    for (const cs of c.cases) {
      const r0 = cs.rows.find((r) => r.chain === 0), r6 = cs.rows.find((r) => r.chain === 6);
      add(cs.id, cs.verified, `${cs.skillName}（${cs.skillType} ${cs.mult}%）：c0=${fmt(r0.dmg)} → c6=${fmt(r6.dmg)}，看量级与链 6 比例是否合理`);
    }
    for (const cp of c.comps) add(cp.id, cp.verified, `${cp.note}（实测 ×${(cp.expect.ratio ?? 0).toFixed(6)}，人工区间 [${(cp.expect.expectRange || []).join(", ")}]）`);
    for (const u of c.units) add(u.id, u.verified, `公式推导：${u.expect.formula} = ${u.expect.formulaValue}（如认同该乘区恒等式即可直接核过）`);
    for (const ex of c.exempt || []) add(ex.id, "exempt", `不适用：${ex.reason.slice(0, 60)}…`);
    lines.push("");
  }
  for (const r of roleRots) {
    n++;
    lines.push(`- \`${r.id}\`（输出轴 ${r.rows.length} 步 / 链 ${r.chain}）：整轴 ${r.expect.cum}，${r.verified} —— 核「这条轴是不是这个角色的正常打法」`);
  }
  for (const p of planRots) {
    n++;
    // ★ 参考轴批（v593）：隐藏参考方案（`DATA_PLANS[].hidden`）不是 C5 双基线 ⇒ 清单文案分开写。
    //   判据取**数据侧方案表**（`eng.api.PLANS` 的 hidden 位），不靠卡上的文案前缀猜。
    lines.push(hiddenPlanIds.has(p.plan)
      ? `- \`${p.id}\`（参考轴 ${p.expect.kpi}）：**本卡实测即权威**（不是 C5 双基线）—— 核「这条长轴是不是 Wu 校准的那一版」`
      : `- \`${p.id}\`（预设方案镜像 ${p.expect.kpi}）：与 \`test-engine.mjs\` 的 C5 BASELINE 必须一致`);
  }
  lines.push("");
  lines.push(`**合计待人工核 ${n} 条**`);
  return { text: lines.join("\n") + "\n", count: n };
}

const checklist = SELFTEST_ONLY ? { text: null, count: 0 } : manualChecklist();
if (!SELFTEST_ONLY) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(path.join(REPORT_DIR, "manual-checklist.md"), checklist.text, "utf8");
  const _rows = [...results.panel, ...results.case, ...results.comp, ...results.unit, ...results.rotation, ...results.plan];
  console.log(`\n人工抽查清单：_scripts/baseline/report/manual-checklist.md（${checklist.count} 条；verified ${_rows.filter((r) => r.state === "verified").length} 条已核 / pending ${_rows.filter((r) => r.state === "pending").length} 条待核 / exempt ${_rows.filter((r) => r.state === "exempt").length} 条不适用）`);
}

// ============================================================
// 6. 汇总输出
// ============================================================
function fail(msg) { console.error("✗ " + msg); process.exit(2); }
// pct / sum / fmt 从 comparators.mjs 导入（v443 起不再有第二份口径）

const STATE_LABEL = { verified: "权威", pending: "未核", exempt: "不适用" };
const allRows = [...results.panel, ...results.case, ...results.comp, ...results.unit, ...results.rotation, ...results.plan];
const bad = allRows.filter((r) => !r.ok);
const authBad = bad.filter((r) => r.state === "verified");
const pendBad = bad.filter((r) => r.state === "pending");

const counts = {
  total: allRows.length,
  pass: allRows.filter((r) => r.ok).length,
  fail: bad.length,
  verifiedFail: authBad.length,
  pendingFail: pendBad.length,
  exempt: allRows.filter((r) => r.state === "exempt").length,
  panel: results.panel.length, case: results.case.length, comp: results.comp.length,
  unit: results.unit.length, rotation: results.rotation.length, plan: results.plan.length,
  casesAssertRows: results.case.reduce((a, r) => a + (r.diffs.length ? 0 : 1), 0)
};
// 固定计数断言：汇总的「注入」含 exempt 结果行；「输出轴」不含预设方案。
// 这条与闸0的 manifest 六项计数互为补充，防止将来记录路径变化后文案再次混用量纲。
const summaryCountBad = auditSummaryCounts({ cards, rotations: [...roleRots, ...planRots], counts });

if (!SELFTEST_ONLY) {
  console.log(`\n== 角色基准 · ${cards.length} 角色 by ${new Date().toLocaleString("zh-CN")}（引擎 ${manifest.engine.git}）==`);
  console.log(`面板 ${counts.panel} ｜ 单技能 ${counts.case} ｜ 对比 ${counts.comp} ｜ 注入 ${counts.unit - counts.exempt} + exempt ${counts.exempt}（合计 ${counts.unit}） ｜ 输出轴 ${counts.rotation} ｜ 预设方案 ${counts.plan}`);
  if (summaryCountBad.length) {
    console.log(`【汇总计数断言】✗ ${summaryCountBad.length} 处不一致`);
    for (const issue of summaryCountBad) console.log(`   ✗ ${issue}`);
  } else {
    console.log(`【汇总计数断言】✓ 注入 ${counts.unit - counts.exempt} + exempt ${counts.exempt} = ${counts.unit}；输出轴 ${counts.rotation} + 预设方案 ${counts.plan} = ${counts.rotation + counts.plan}`);
  }
  if (VERBOSE) {
    for (const [k, label] of [["panel", "面板级"], ["case", "技能级"], ["comp", "对比级"], ["unit", "注入级"], ["rotation", "输出轴级"], ["plan", "预设方案"]]) {
      console.log(`\n-- ${label} --`);
      for (const r of results[k]) {
        console.log(`  ${r.ok ? "✓" : "✗"} [${STATE_LABEL[r.state] || r.state}] ${r.id}${r.detail ? "  " + r.detail : ""}`);
        for (const d of r.diffs) console.log("      " + d);
      }
    }
  } else if (bad.length) {
    console.log("\n-- 失败项（谁 / 哪条轴 / 差多少） --");
    for (const r of bad) {
      console.log(`  ✗ [${STATE_LABEL[r.state] || r.state}] ${r.id}`);
      for (const d of r.diffs) console.log("      " + d);
    }
  }
  // 链不敏感提示
  const insensitive = results.case.filter((r) => /链不敏感/.test(r.detail || ""));
  if (insensitive.length) console.log(`\n（链不敏感卡：${insensitive.map((r) => r.id).join(", ")}）`);

  // 闸2 结果
  console.log(`\n【闸2 · 反向自证】（${selftest.length} 类，v443 F5 由 5 类扩到 8 类、v446 再扩到 17 类；改坏后跑的是主循环同一批生产比较器）`);
  let stOk = true;
  selftest.forEach((s, i) => {
    console.log(`  ${s.detected ? "✓" : "✗"} [${i + 1}/${selftest.length}] ${s.kind}（${s.card}）→ ${s.detected ? "被抓到" : "没抓到！这条支路形同虚设"} ｜ 改坏处=${s.field} ｜ ${s.how}`);
    if (!s.detected) stOk = false;
  });

  // 闸1b / 闸1c 结果（v443 F3 / F2）
  console.log(`\n【闸1b · 基线账本三方交叉】${ledgerBad.length ? "✗ " + ledgerBad.length + " 处不同步" : "✓ 三处逐字相等"}`);
  for (const l of ledgerLines) console.log(l);
  for (const b of ledgerBad) {
    console.log(`   ✗ ${b.key}：①${b.values.testEngineConst} ②${b.values.planCards} ③${b.values.manifestLedger}`
      + (b.missing && b.missing.length ? `（读不到：${b.missing.join(", ")}）` : "") + (b.why ? ` ${b.why}` : ""));
  }
  console.log(`  写方判据：${ledgers.genWriter.ok ? "✓ baseline-gen 的 engine.testBaseline 从 C5 现读现写（不是手抄字面量）" : "✗ " + ledgers.genWriter.why} ｜ 现状：${ledgers.genWriter.line}`);
  console.log(`  另（不参与判定）：卡头 engine.testBaseline 戳记 ${stampTxt || "无"} —— 那是生成当时盖的快照，与 htmlSha/git 同类；跑一次 baseline-gen 会随写方刷新`);
  console.log(`  边界：${ledgerBoundary}`);
  console.log(`\n【闸1c · verified 登记台账】${vAudit.bad.length ? "✗" : "✓"} verified ${vAudit.verified} 张 = 人工登记齐全 ${vAudit.registered} ＋ v443 前自动升格（无登记）${vAudit.legacyUnregistered} ｜ 棘轮上限 ${LEGACY_FROZEN_COUNT} 张（只许随人工核数递减）`);
  if (!vAudit.registered && vAudit.verified) {
    console.log(`   ⚠ 现存权威全部是 v443 前生成器默认分支升的、0 张有登记 —— 「人工核过才算权威」尚未真正落地；`
      + `待人工核 10 张（按风险排序）见 _work\\v443-F2待人工核清单.md，核过用 node _scripts\\baseline-verify.mjs --card=… --by=… --ref=… 置位`);
  }
  for (const m of vAudit.bad) console.log("   ✗ " + m);

  // 闸1 汇总
  if (structural.length) console.log(`\n【闸1 · 结构校验】✗ ${structural.length} 处（见上）`);

  const ms = Date.now() - t0;
  console.log(`\n汇总：${counts.pass}/${counts.total} 通过 ｜ 权威(verified) 漂移 ${counts.verifiedFail} 条 ｜ 未核(pending) 漂移 ${counts.pendingFail} 条 ｜ 不适用(exempt) ${counts.exempt} 条 ｜ 用时 ${ms} ms`);
  // ★ v443：账本闸也进退出码 —— 三处基线不同步 / 写方手抄字面量 / verified 台账违规，都是硬失败
  // ★ v457：装载完整性（闸0）也进退出码 —— 卡网缩水时「通过数」本身就是假的
  const ledgerFail = ledgerBad.length > 0 || !ledgers.genWriter.ok || vAudit.bad.length > 0;
  const exitFail = authBad.length > 0 || (LEVEL === "all" && pendBad.length > 0) || structural.length > 0 || !stOk || ledgerFail
    || integrityBad.length > 0 || summaryCountBad.length > 0;
  if (ledgerFail) console.log(`账本闸：✗ 闸1b 不同步 ${ledgerBad.length} 处 ｜ 写方 ${ledgers.genWriter.ok ? "ok" : "违规"} ｜ 闸1c 违规 ${vAudit.bad.length} 组`);
  if (integrityBad.length) console.log(`装载闸：✗ 闸0 ${integrityBad.length} 处（文件面/解析面/计数面/角色面），见上方逐条点名`);
  console.log(exitFail ? "结论：✗ 有漂移（退出码 1）" : "结论：✓ 全绿（退出码 0）");

  writeJson(path.join(REPORT_DIR, "latest.json"), {
    schema: "ww-baseline-report/1",
    at: new Date().toISOString(),
    engine: { git: manifest.engine.git, htmlSha: sha256File(path.join(WS, "鸣潮伤害模拟器.html")) },
    manifestSha: sha256File(path.join(BASE_DIR, "manifest.json")),
    counts, summaryCountBad, structural, selftest, warnings,
    integrity: { schema: "ww-baseline-integrity/1", stats: integrity.stats, hard: integrityBad, warn: integrity.warn },
    ledger: { values: Object.fromEntries(LEDGER_KEYS.map((k) => [k, { c5: ledgers.testEngineConst.values[k], planCard: ledgers.planCards.values[k], manifest: ledgers.manifestLedger.values[k] }])), bad: ledgerBad, genWriter: ledgers.genWriter.line },
    verifiedAudit: { verified: vAudit.verified, registered: vAudit.registered, legacyUnregistered: vAudit.legacyUnregistered, frozen: LEGACY_FROZEN_COUNT, bad: vAudit.bad },
    results, ms
  });
  if (argv.includes("--selftest")) { /* 已在上方输出 */ }
  process.exit(exitFail ? 1 : 0);
} else {
  let stOk = true;
  console.log(`== 反向自证（--selftest，${selftest.length} 类）==`);
  for (const s of selftest) {
    console.log(`  ${s.detected ? "✓" : "✗"} 改坏 ${s.kind}（${s.card}）→ ${s.detected ? "被抓到" : "没抓到！"} ｜ 改坏处=${s.field} ｜ ${s.how}`);
    if (!s.detected) stOk = false;
  }
  console.log(stOk ? `结论：✓ ${selftest.length} 条改坏全部被抓到（v443 F5 起含 plan / effTotal / parts；v446 起含 comp 逐段 / soloHits / cdmTotal / unit.base / rotation.idx / plan.hitCount / 三类 buff 账本）` : "结论：✗ 有比较器抓不到改动");
  process.exit(stOk ? 0 : 1);
}
