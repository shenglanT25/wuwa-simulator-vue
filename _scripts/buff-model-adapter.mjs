// 现有生产声明 -> canonical Buff 模型包；本文件不改变生产运行路径。
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { validateModel } from "./buff-model-schema.mjs";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];

let productionPromise = null;
export function loadProduction() {
  productionPromise ??= loadProductionUncached();
  return productionPromise;
}
async function loadProductionUncached() {
  const ctx = { window: {}, console };
  vm.createContext(ctx);
  const sourceTexts = {}, sourceHashes = {};
  for (const file of ["增益-BUFFS.js", "武器-数据.js", "机制-状态.js"]) {
    const text = await fs.readFile(path.join(WS, "data", file), "utf8");
    sourceTexts[file] = text;
    sourceHashes[file] = createHash("sha256").update(text).digest("hex");
    vm.runInContext(text, ctx, { filename: file });
  }
  return { buffs: ctx.window.DATA_BUFFS || [], weapons: ctx.window.DATA_WEAPON_DB || {}, states: ctx.window.DATA_STATES || {}, sourceTexts, sourceHashes };
}

async function declarationSource(declaration, file, production, admissionById) {
  const official = admissionById.get(declaration.declarationId)?.source;
  if (official) return official;
  return { file: "data/" + file, pointer: declaration.pointer, quote: declaration.name || declaration.id,
    sha256: production.sourceHashes[file], kind: "text" };
}

function fromBuff(buff, pointer) {
  return {
    schemaVersion: 1, declarationId: buff.id, pointer,
    source: { file: "data/增益-BUFFS.js", pointer, quote: buff.name || buff.id, sha256: "" },
    effect: { zone: buff.zone, value: Number(buff.value) || 0 },
    target: { kind: buff.team ? "team" : buff.forChr ? "forChr" : "self", characters: arr(buff.forChr) },
    trigger: { event: buff.onEffect || buff.onStack ? "effect" : buff.needFlag ? "manual" : "cast", skill: buff.skill || "任意", condition: buff.cond || null },
    window: { duration: Number(buff.dur) || 999, icd: buff.icd ?? null, pair: buff.pairWin || null },
    applicability: {
      appliesToDamageTypes: arr(buff.onlyTypes).map(String),
      appliesToCastTypes: arr(buff.onlyCastTypes).map(String),
      skills: arr(buff.onlySkills || buff.skills).map(String),
      damageType: buff.type || null, element: buff.elemType || null, effect: buff.effect || null,
      targetEffects: arr(buff.targetEffect).map(String), excludedCharacters: arr(buff.excludeChr).map(String),
      forNext: buff.forNext || false,
    },
    legacy: buff,
  };
}

/** weapon eff.onlyTypes 明确映射为伤害类型；cast 只读显式 onlyCastTypes。 */
export function fromWeaponEffect(effect, owner, index, weapon, rank) {
  return {
    schemaVersion: 1, declarationId: `wp:${owner}:${index}`,
    source: { file: "data/武器-数据.js", pointer: `"n":"${weapon}"`, quote: effect.k || effect.trig || effect.z, sha256: "", kind: "text" },
    effect: { zone: effect.z, value: Number(effect.v) || 0 },
    target: { kind: effect.team ? "team" : "self" },
    trigger: { event: effect.trigKind === "cast" ? "cast" : effect.trig || "passive", castKind: effect.trigKind || "damage", condition: effect.on || null },
    window: { duration: effect.dur || (effect.pair?.win) || 999, pair: effect.pair || null, extend: effect.extend || null },
    applicability: {
      appliesToDamageTypes: arr(effect.onlyTypes).map(String),
      appliesToCastTypes: arr(effect.onlyCastTypes).map(String),
      damageType: effect.k || null, element: effect.el || null, effect: effect.effect || null,
      triggerTypes: arr(effect.trig).map(String),
    },
    legacy: effect,
  };
}

const adaptCache = new Map();
export async function adaptBuffModel(admission) {
  const cacheKey = createHash("sha256").update(JSON.stringify(admission || null)).digest("hex");
  if (adaptCache.has(cacheKey)) return adaptCache.get(cacheKey);
  const result = await adaptBuffModelUncached(admission);
  if (adaptCache.size >= 4) adaptCache.delete(adaptCache.keys().next().value);
  adaptCache.set(cacheKey, result);
  return result;
}
async function adaptBuffModelUncached(admission) {
  const production = await loadProduction();
  const admissionById = new Map((admission?.items || []).map(item => [item.declarationId, item]));
  const models = [];
  for (let i = 0; i < production.buffs.length; i++) {
    const model = fromBuff(production.buffs[i], `/DATA_BUFFS/${i}`);
    model.source = await declarationSource(model, "增益-BUFFS.js", production, admissionById);
    model.validation = validateModel(model);
    models.push(model);
  }
  const weaponHash = production.sourceHashes["武器-数据.js"];
  const weaponModels = [];
  const weapons = new Map();
  for (const list of Object.values(production.weapons)) for (const weapon of list) weapons.set(weapon.n, weapon);
  for (const [weapon, entry] of weapons) for (const [rank, reso] of Object.entries(entry.reso || {})) {
    (reso.eff || []).forEach((effect, index) => {
      const model = fromWeaponEffect(effect, weapon, index, weapon, rank);
      model.source.sha256 = weaponHash;
      model.validation = validateModel(model);
      weaponModels.push(model);
    });
  }
  const ruleModels = [];
  const stateHash = production.sourceHashes["机制-状态.js"];
  for (const [chr, state] of Object.entries(production.states)) for (const [ruleIndex, rule] of (state.rules || []).entries()) {
    for (const [buffIndex, buff] of [...arr(rule.buff), ...arr(rule.emit)].entries()) {
      if (!buff?.id || buff.off) continue;
      const id = String(buff.id).replace(/\{[^}]+\}/g, "*");
      const model = fromBuff({ ...buff, chr: buff.chr || chr, value: Number(buff.value) || Number(buff.per) || 0,
        dur: buff.thisHit ? 0.05 : Number(buff.dur) || 30 }, `/DATA_STATES/${chr}/rules/${ruleIndex}/buff/${buffIndex}`);
      model.declarationId = id;
      model.source = await declarationSource(model, "机制-状态.js", production, admissionById);
      if (!admissionById.has(id)) {
        model.source.pointer = `id: "${buff.id}"`;
        model.source.quote = buff.name || buff.id;
        model.source.sha256 = stateHash;
      }
      model.validation = validateModel(model);
      ruleModels.push(model);
    }
  }
  return { format: "ww-buff-model/1", models, weaponModels, ruleModels };
}

export function consumerOf(model) {
  const a = model.applicability || {};
  const points = ["Engine.Buff.isActive", "Engine.Damage.hit"];
  if (a.appliesToDamageTypes.length) points.push("Engine.Damage.hit:sdTypes");
  if (a.appliesToCastTypes.length) points.push("Engine.Damage.hit:castTypes");
  points.push(`Engine.Damage.hit:case:${model.effect.zone === "defIgnore" ? "def" : model.effect.zone}`);
  return points;
}
