// Buff canonical schema：伤害类型与施放类型永远分列，legacy onlyTypes 不属于 canonical。
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
export const HARD_RULES = Object.freeze([
  "source.file + source.pointer + source.quote + source.sha256 必须齐全且可在生产仓解析",
  "effect.zone 必须唯一，value 必须有限；资源/治疗/护盾不得冒充直伤乘区",
  "target.kind 仅允许 self/forChr/team/enemy；team 不得写成 self",
  "trigger.event 必须明确；cast 触发不得隐式来自伤害类型",
  "window.duration 必须有限且为正；常驻使用 999；pair/ICD 不得充当持续时间",
  "appliesToDamageTypes 与 appliesToCastTypes 分列；canonical 禁止 onlyTypes/onlyCastTypes",
]);
const DAMAGE_TYPES = new Set(["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸", "声骸技能", "谐度破坏", "协奏", "任意"]);
const CAST_TYPES = new Set(["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸技能", "谐度破坏", "协奏", "任意"]);
// 生产乘区词原样保留（def=无视防御，effect=异常效应基础伤害；不得改映射成别的机制）。
const ZONES = new Set(["atk", "dmg", "elem", "skill", "hpPct", "defPct", "defMult", "deep", "elemdeep", "skilldeep", "def", "defIgnore", "fixAtk", "vuln", "crit", "cdm", "res", "fixDmg", "mult", "multAdd", "final", "harm", "er", "effectdeep", "effect", "multType", "skillBoostMult", "resBoost", "utility", "effCap", "effectSettle", "effectSettleOnce", "harmMult", "heal", "shield", "resource"]);

export const SAMPLE_MODEL = Object.freeze({
  schemaVersion: 1,
  declarationId: "ss_yanzou_deep",
  source: { file: "_scripts/_appfeng-cache/1110.json", pointer: "/skill/5/des", quote: "队伍中的角色全伤害加深25%，持续30秒", sha256: "16eaf28d493451a30f77a6df8099a3a3d1f1d9a7cf45fc986a9e470a6bede1b8" },
  effect: { zone: "deep", value: 0.25 },
  target: { kind: "team" },
  trigger: { event: "cast", skill: "延1" },
  window: { duration: 30 },
  applicability: { appliesToDamageTypes: [], appliesToCastTypes: [] },
});

function sourcePointer(text, pointer) {
  return pointer.split("/").filter(Boolean).reduce((v, k) => v == null ? undefined : v[k.replace(/~1/g, "/").replace(/~0/g, "~")], JSON.parse(text));
}

/** 返回 {ok, errors}；errors 为稳定字符串数组，供 CLI 与测试共用。 */
export function validateModel(model) {
  const errors = [];
  const bad = test => { if (!test) errors.push("invalid canonical model"); };
  if (!model || typeof model !== "object" || Array.isArray(model)) return { ok: false, errors: ["model must be an object"] };
  if (model.schemaVersion !== 1) bad(false);
  if (typeof model.declarationId !== "string" || !model.declarationId) bad(false);
  const s = model.source || {};
  for (const k of ["file", "pointer", "quote"]) if (typeof s[k] !== "string" || !s[k]) bad(false);
  if (!/^[0-9a-f]{64}$/i.test(s.sha256 || "")) bad(false);
  const e = model.effect || {};
  if (!ZONES.has(e.zone) || typeof e.value !== "number" || !Number.isFinite(e.value)) bad(false);
  const t = model.target || {};
  if (!["self", "forChr", "team", "enemy"].includes(t.kind)) bad(false);
  if (t.kind === "forChr" && !(Array.isArray(t.characters) && t.characters.length)) bad(false);
  const tr = model.trigger || {};
  if (typeof tr.event !== "string" || !tr.event) bad(false);
  const w = model.window || {};
  if (typeof w.duration !== "number" || !Number.isFinite(w.duration) || w.duration <= 0) bad(false);
  const a = model.applicability || {};
  if (!a || typeof a !== "object") bad(false);
  for (const [key, allowed] of [["appliesToDamageTypes", DAMAGE_TYPES], ["appliesToCastTypes", CAST_TYPES]]) {
    if (!Array.isArray(a[key]) || a[key].some(v => !allowed.has(v))) bad(false);
  }
  if ("onlyTypes" in model || "onlyCastTypes" in model || "onlyTypes" in a || "onlyCastTypes" in a) errors.push("legacy alias forbidden in canonical model: onlyTypes/onlyCastTypes");
  return { ok: errors.length === 0, errors };
}

export async function validateSource(model) {
  const result = validateModel(model);
  if (!result.ok) return result;
  try {
    const file = path.resolve(WS, model.source.file);
    if (!file.startsWith(WS)) throw new Error("source outside workspace");
    const text = await fs.readFile(file, "utf8");
    let quote = text;
    if (model.source.kind !== "text" && !/\.js$/i.test(model.source.file)) {
      const value = sourcePointer(text, model.source.pointer);
      quote = typeof value === "string" ? value : JSON.stringify(value);
    }
    if (!quote || !quote.includes(model.source.quote)) result.errors.push("source quote not found at pointer");
    if (model.source.kind === "text" || /\.js$/i.test(model.source.file)) {
      result.errors = result.errors.filter(e => e !== "source quote not found at pointer");
      if (!text.includes(model.source.pointer) || !text.includes(model.source.quote)) result.errors.push("production text anchor not found");
    }
    if (createHash("sha256").update(text).digest("hex") !== model.source.sha256) result.errors.push("source file sha256 mismatch");
  } catch (error) { result.errors.push(`source unresolved: ${error.message}`); }
  result.ok = result.errors.length === 0;
  return result;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--selftest")) {
    const good = await validateSource(SAMPLE_MODEL);
    const alias = validateModel({ ...SAMPLE_MODEL, onlyTypes: ["共鸣解放"] });
    const split = validateModel({ ...SAMPLE_MODEL, applicability: { appliesToDamageTypes: ["共鸣解放"], appliesToCastTypes: ["普攻"] } });
    console.log(JSON.stringify({ ok: good.ok && !alias.ok && split.ok, source: good, alias, split }, null, 2));
    if (!good.ok || alias.ok || !split.ok) process.exitCode = 1;
    return;
  }
  const fileIndex = args.indexOf("--file");
  let models = [SAMPLE_MODEL];
  if (fileIndex >= 0) {
    if (!args[fileIndex + 1]) throw new Error("--file requires a path");
    const value = JSON.parse(await fs.readFile(path.resolve(args[fileIndex + 1]), "utf8"));
    models = Array.isArray(value) ? value : value.models;
  }
  const results = [];
  for (const model of models) results.push({ declarationId: model.declarationId, ...(await validateSource(model)) });
  const ok = results.every(r => r.ok);
  if (args.includes("--json") || args.includes("--selftest")) console.log(JSON.stringify({ ok, results }, null, 2));
  else for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} ${r.declarationId}${r.errors.length ? " :: " + r.errors.join("; ") : ""}`);
  if (!ok) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exitCode = 1; });
