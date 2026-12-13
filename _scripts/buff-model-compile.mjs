// Buff 来源→声明→IR→消费点编译与全库缺口报告（只读生产数据）。
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { adaptBuffModel, consumerOf } from "./buff-model-adapter.mjs";
import { validateSource } from "./buff-model-schema.mjs";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const readJSON = async file => JSON.parse(await fs.readFile(path.join(WS, file), "utf8"));

export async function compileBuffModel(admission, options = {}) {
  const ledger = admission || await readJSON("_scripts/buff-model-admission.json");
  const pkg = await adaptBuffModel(ledger);
  const byId = new Map([...pkg.models, ...pkg.weaponModels, ...(pkg.ruleModels || [])].map(m => [m.declarationId, m]));
  const mappings = [], errors = [];
  for (const item of ledger.items || []) {
    if (item.status !== "supported") continue;
    const model = byId.get(item.declarationId);
    if (!model) { errors.push(`${item.id}: declaration not found: ${item.declarationId}`); continue; }
    const sourceCheck = await validateSource({ ...model, source: item.source });
    if (!sourceCheck.ok) errors.push(`${item.id}: ${sourceCheck.errors.join("; ")}`);
    mappings.push({
      admissionId: item.id, chr: item.chr, source: item.source, declarationId: item.declarationId,
      ir: { effect: model.effect, target: model.target, trigger: model.trigger, window: model.window, applicability: model.applicability },
      consumers: consumerOf(model),
    });
  }
  const declared = new Set([...pkg.models, ...pkg.weaponModels, ...(pkg.ruleModels || [])].map(m => m.declarationId));
  for (const item of ledger.items || []) if (item.status === "supported" && !declared.has(item.declarationId)) errors.push(`${item.id}: missing supported declaration`);
  return { ok: errors.length === 0, format: "ww-buff-model-compiled/1", admission: ledger.format, mappings, errors };
}

export async function gapReport(admission) {
  const ledger = admission || await readJSON("_scripts/buff-model-admission.json");
  const pkg = await adaptBuffModel(ledger);
  const mapped = new Set((ledger.items || []).filter(i => i.status === "supported").map(i => i.declarationId));
  const pending = (ledger.items || []).filter(i => i.status === "pending");
  const gaps = pkg.models.filter(m => !mapped.has(m.declarationId)).map(m => ({
    declarationId: m.declarationId, chr: m.legacy.chr || null, zone: m.effect.zone,
    status: pending.some(i => i.declarationId === m.declarationId) ? "pending" : "unadmitted",
    reason: pending.find(i => i.declarationId === m.declarationId)?.reason || "当前队伍 admission 未覆盖；全库逐项准入尚未执行。",
  }));
  const body = JSON.stringify({ format: ledger.format, team: ledger.team, gaps }, null, 2);
  return { format: "ww-buff-gap-report/1", totalDeclarations: pkg.models.length, mapped: mapped.size, gaps,
    sha256: createHash("sha256").update(body).digest("hex") };
}

function markdown(report) {
  return ["# Buff 全库缺口清单", "", `- 声明总数：${report.totalDeclarations}`, `- 当前队伍已准入：${report.mapped}`,
    `- 缺口：${report.gaps.length}`, `- 可复现 SHA-256：\`${report.sha256}\``, "",
    "| 声明 id | 角色 | 乘区 | 状态 | 理由 |", "|---|---|---|---|---|",
    ...report.gaps.map(g => `| ${g.declarationId} | ${g.chr || ""} | ${g.zone} | ${g.status} | ${g.reason} |`)].join("\n") + "\n";
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--gap-report")) {
    const report = await gapReport();
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else console.log(markdown(report));
    return;
  }
  const result = await compileBuffModel();
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.stack); process.exitCode = 1; });
