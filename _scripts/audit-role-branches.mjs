// ============================================================================
//  audit-role-branches.mjs —— 「按角色名的机制分支」真实计数（v419 · 迁移批 4-5）
// ----------------------------------------------------------------------------
//  跑法：node _scripts\audit-role-branches.mjs [--strict] [--json]
//    退出码 0 = B1~B4 全 0（引擎/UI 的执行代码里没有按角色名的机制分支）
//    退出码 1 = 有分支（打印逐条命中：行号 + 原文 + 名字）
//    --strict 额外要求 N1（`_mech.get("<字面量>")`）为 0 —— 那是「数据键只读视图」，
//      64 号 §6.1 登记为「剩余项 ④」，不是分支，默认不阻断。
//    --json   机器可读（给报告/CI 抄数字）
//
//  ★ 这个脚本为什么存在（报告里可直接引用）：
//    27 号原来的指标只数 `chrCN(...) === "角色"` 这一个字面量形式，而 90 号 §2 指出它
//    「看不见槽位门后面的内联」→ 数字长期停在 2/2，涨跌都不说明问题。
//    本脚本把口径拆成 B1~B4（真分支）+ N1~N2（不是分支、但要盯着的宿主/视图），
//    并与 `test-engine.mjs` 的 C385 共用同一个内核（`role-branch-scan.mjs`）——
//    所以「报告里的数字」与「测试守着的数字」永远是同一次计数。
//
//  v419 基线（迁移批 4-5 收尾，2026-11-19）：
//    B1 chrCN(...)==="角色"   2 → 0   （2 处里 1 处是历史注释：`--legacy` 折枝/坎特蕾拉那段说明）
//    B2 额外命中族 _cnE===    0 → 0
//    B3 角色查找族            0 → 0   （v416 全部改读 DATA_BRIDGES.slots）
//    B4 axisChrs.has("…")     0 → 0
//    N1 _mech.get("<字面量>") 6 → 6   （陆·赫斯/爱弥斯/莫宁/锁暝/清宵/达妮娅；登记为剩余项）
//    N2 槽位派生常量          6 → 6   （xinKey/xinName/xinChain/suoKey/suoName/suoChain）
//
//  v420 基线（迁移批 4-6 收尾，2026-11-19）：
//    B1~B4 保持 0（本批不动分支）
//    N1 6 → **0**  —— 6 处只读视图改读 `DATA_MECH_VIEW.views.<键>.owner`（数据），
//                     另 1 处 `_mech.get("心")` 早在 v418 就改成了槽位；引擎里再无 `_mech.get("<字面量>")`
//    N2 29 → **0** —— 10 处链数门槛（`xinChain>=…` / `suoChain>=…`）改读 `DATA_DUET.gates`，
//                     `xinKey/xinName/xinChain/suoKey/suoName/suoChain` 六个派生常量**物理删除**
//    ★ 因此本 CLI 现在**两种模式都退出码 0**（默认与 `--strict`）；`--strict` 留作回归门：
//      N1 一旦被写回字面量就会立刻变 1 → 退出码 1。
//    ★ 另有一个**不归零也不该归零**的口径（本脚本故意不数）：`_bridgeSlot("<能力名>")` 4 处
//      （aimMode / daBridge / chase / moBridge）——「能力名」是**代码概念**（引擎对它有专门逻辑），
//      不是角色名；v416 时是 6 处（含 xinElec / duetSide），v420 这两个随门槛下沉而消失。
// ============================================================================
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanRoleBranches, formatScan } from "./role-branch-scan.mjs";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const STRICT = argv.includes("--strict");
const AS_JSON = argv.includes("--json");

const html = await fs.readFile(path.join(WS, "鸣潮伤害模拟器.html"), "utf8");
const s = scanRoleBranches(html);

if (AS_JSON) {
  console.log(JSON.stringify({
    branchTotal: s.branchTotal,
    b1: { code: s.b1.code.length, raw: s.b1.raw.length, names: s.b1.names },
    b2: { code: s.b2.code.length, raw: s.b2.raw.length, names: s.b2.names },
    b3: { code: s.b3.code.length, raw: s.b3.raw.length, names: s.b3.names },
    b4: { code: s.b4.code.length, raw: s.b4.raw.length, names: s.b4.names },
    n1: { code: s.n1.code.length, names: s.n1.names },
    n2: { code: s.n2.code.length },
    commentOnly: s.commentOnly,
  }, null, 2));
} else {
  const L = [];
  L.push("=== audit-role-branches（口径：执行代码，注释不计）===");
  L.push(formatScan(s));
  L.push("");
  L.push(`  合计：真分支 ${s.branchTotal} 处（B1~B4）｜不是分支但登记在案：N1 ${s.n1.code.length} 处 / N2 ${s.n2.code.length} 处`);
  if (s.commentOnly.length) {
    L.push("");
    L.push(`  仅在注释里的命中 ${s.commentOnly.length} 条（不计入 B1~B4，列出以免「口径一换差异就消失」）：`);
    for (const c of s.commentOnly) L.push(`    ${c.key} L${c.line} 「${c.name}」 ${c.text}`);
  }
  const hits = [];
  for (const key of ["b1", "b2", "b3", "b4"]) {
    for (const h of s[key].code) hits.push(`${key.toUpperCase()} 「${h.name}」 第 ${html.slice(0, h.at).split("\n").length} 行`);
  }
  if (hits.length) {
    L.push("");
    L.push("  ✗ 执行代码里还有按角色名的分支：");
    for (const h of hits) L.push("    " + h);
  }
  L.push("");
  L.push(s.branchTotal === 0 && (!STRICT || s.n1.code.length === 0)
    ? "结论：✓ 清零（B1~B4 = 0）"
      + (s.n1.code.length === 0
        ? "，N1/N2 也为 0（v420：6 处视图 → DATA_MECH_VIEW、10 处门槛 → DATA_DUET.gates）"
        : `；N1 ${s.n1.code.length} 处属「数据键只读视图」，见 64 号 §6.1 剩余项 ④`)
    : "结论：✗ 仍有 " + (s.branchTotal || s.n1.code.length) + " 处需要处理");
  console.log(L.join("\n"));
}
process.exit((s.branchTotal === 0 && (!STRICT || s.n1.code.length === 0)) ? 0 : 1);
