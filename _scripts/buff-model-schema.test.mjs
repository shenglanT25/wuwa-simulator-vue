import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_MODEL, validateModel, validateSource } from "./buff-model-schema.mjs";

const clone = () => structuredClone(SAMPLE_MODEL);

test("合法 canonical：伤害类型与施放类型可不同", () => {
  const model = { ...clone(), applicability: { appliesToDamageTypes: ["共鸣解放"], appliesToCastTypes: ["普攻"] } };
  assert.deepEqual(validateModel(model), { ok: true, errors: [] });
});

test("非法：canonical 残留 onlyTypes / onlyCastTypes 必须红", () => {
  for (const key of ["onlyTypes", "onlyCastTypes"]) {
    assert.equal(validateModel({ ...clone(), [key]: ["共鸣解放"] }).ok, false);
    assert.equal(validateModel({ ...clone(), applicability: { ...clone().applicability, [key]: ["普攻"] } }).ok, false);
  }
});

test("非法：来源、目标、窗口、未知伤害/施放类型逐项判红", () => {
  const cases = [
    m => delete m.source.quote,
    m => m.source.sha256 = "0".repeat(63),
    m => m.target.kind = "everyone",
    m => m.window.duration = 0,
    m => m.applicability.appliesToDamageTypes = ["治疗"],
    m => m.applicability.appliesToCastTypes = ["霜渐效应"],
  ];
  for (const mutate of cases) { const m = clone(); mutate(m); assert.equal(validateModel(m).ok, false); }
});

test("来源必须在真实官方缓存 pointer 解析且文件 hash 相符", async () => {
  assert.equal((await validateSource(SAMPLE_MODEL)).ok, true);
  assert.equal((await validateSource({ ...clone(), source: { ...clone().source, quote: "不存在的原文" } })).ok, false);
  assert.equal((await validateSource({ ...clone(), source: { ...clone().source, pointer: "/skill/99/des" } })).ok, false);
});

test("反向自证：摘 declaration / 回退旧别名必须被生产校验器抓到", () => {
  assert.equal(validateModel({ ...clone(), declarationId: "" }).ok, false);
  assert.equal(validateModel({ ...clone(), applicability: { appliesToDamageTypes: [], appliesToCastTypes: ["共鸣解放"] } }).ok, true, "显式 cast 语义本身合法，不允许偷偷改成 damage");
  assert.match(validateModel({ ...clone(), onlyTypes: ["共鸣解放"] }).errors.join(), /legacy alias/);
});
