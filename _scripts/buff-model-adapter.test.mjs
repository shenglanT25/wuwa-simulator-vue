import test from "node:test";
import assert from "node:assert/strict";
import { adaptBuffModel, fromWeaponEffect } from "./buff-model-adapter.mjs";
import { validateModel, validateSource } from "./buff-model-schema.mjs";
import { compileBuffModel, gapReport } from "./buff-model-compile.mjs";
import fs from "node:fs/promises";

const admission = JSON.parse(await fs.readFile(new URL("./buff-model-admission.json", import.meta.url), "utf8"));

test("adapter 保留生产乘区原词，def/effect 不改映射", async () => {
  const pkg = await adaptBuffModel(admission);
  assert.ok(pkg.models.every(m => !["resource", "effectdeep"].includes(m.effect.zone) || m.legacy.zone === m.effect.zone));
  const def = fromWeaponEffect({ z: "defIgnore", v: 0.1 }, "灼霜", 1, "灼霜", 1);
  const effect = fromWeaponEffect({ z: "effect", v: 0.2 }, "灼霜", 2, "灼霜", 1);
  assert.equal(def.effect.zone, "defIgnore");
  assert.equal(effect.effect.zone, "effect");
  for (const zone of ["def", "effect", "skilldeep", "elemdeep", "effectSettle", "effectSettleOnce", "harmMult"]) {
    assert.equal(validateModel({ ...def, source: { ...def.source, sha256: "0".repeat(64) }, effect: { zone, value: 0.1 } }).ok, true, zone);
  }
});

test("legacy onlyTypes 只映射伤害类型，cast 仅显式字段", () => {
  const damage = fromWeaponEffect({ z: "defIgnore", v: 0.1, onlyTypes: ["共鸣解放"] }, "灼霜", 1, "灼霜", 1);
  assert.deepEqual(damage.applicability.appliesToDamageTypes, ["共鸣解放"]);
  assert.deepEqual(damage.applicability.appliesToCastTypes, []);
  const cast = fromWeaponEffect({ z: "defIgnore", v: 0.1, onlyCastTypes: ["普攻"] }, "灼霜", 1, "灼霜", 1);
  assert.deepEqual(cast.applicability.appliesToCastTypes, ["普攻"]);
  assert.equal(validateModel({ ...cast, source: { ...cast.source, sha256: "0".repeat(64) } }).ok, true);
  assert.equal("onlyTypes" in cast, false);
});

test("生产 JS 来源按文本锚点+hash，官方 JSON 按 pointer", async () => {
  const pkg = await adaptBuffModel(admission);
  const model = pkg.models.find(m => m.declarationId === "ss_yanzou_deep");
  assert.equal((await validateSource(model)).ok, true);
  assert.equal((await validateSource({ ...model, source: { ...model.source, pointer: "不存在的文本锚点" } })).ok, false);
});

test("compile 当前队伍合法；摘声明/改来源必红；gap 可复现", async () => {
  assert.equal((await compileBuffModel(admission)).ok, true);
  const broken = structuredClone(admission);
  broken.items.find(i => i.declarationId === "ss_yanzou_deep").declarationId = "missing";
  assert.equal((await compileBuffModel(broken)).ok, false);
  const a = await gapReport(admission), b = await gapReport(admission);
  assert.equal(a.sha256, b.sha256);
  assert.equal(a.gaps.length, new Set(a.gaps.map(g => g.declarationId)).size);
  const removed = structuredClone(admission);
  removed.items = removed.items.filter(i => i.declarationId !== "ss_yanzou_deep");
  const changed = await gapReport(removed), restored = await gapReport(admission);
  assert.equal(changed.gaps.length, a.gaps.length + 1);
  assert.equal(changed.mapped, a.mapped - 1);
  assert.notEqual(changed.sha256, a.sha256);
  assert.equal(restored.sha256, a.sha256);
});
