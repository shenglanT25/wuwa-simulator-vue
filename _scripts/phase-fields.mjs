// _scripts/phase-fields.mjs —— 「rule 字段 × 引擎档位」支持矩阵（v460 · 26 号 §4.63 D220）
// ---------------------------------------------------------------------------
// 为什么要有它（v459 §10-① 的缺口 → v460 回扫出来的系统性问题）：
//   `rule.icd` 曾经只在 preAny / beforeHit / settle / after / afterEffects / enter 六档生效，
//   写在**普通 pre 档**（`Mech.pre`）里是**静默失效**——不报错、不警告，数字偏大。
//   这类缺陷的形状是「某个 rule 字段只在某些档被读」，所以判据必须做成**矩阵**，而不是补一个分支了事。
//
// 这张表的来源：v460 逐档读 `鸣潮伤害模拟器.html` 的规则循环体（含它调用的 `_steps` / `_writeBuffs` /
//   `_writeDo`）枚举出「这一档实际读了哪些字段」，再用全库 `DATA_STATES[*].rules` 回扫（实测 343 条）。
//   代码位置逐格写进 `_work\v460-引擎icd缺口与支持矩阵.md` §任务三。
//
// 谁读它：
//   ① `_scripts\schema-check.mjs`（S5）—— 非登记的「静默忽略」组合 = **硬错误**（写进去的东西没人读，必然算错）
//   ② `_scripts\test-engine.mjs`（C485）—— 常驻回扫闸：表外新增判红 / 表里发霉判红 / 反向自证
//   ★ 两份实现**共用这一个文件**（D173：判据只有一份，不许各写一份副本）
// ---------------------------------------------------------------------------

// 档位桶 = `on` + **有效 phase**（与引擎 `Mech._phaseOf` 同一口径：有 phase 用它，否则带 add/use 的归 before）
export function phaseOf(rule) {
  return rule.phase || ((rule.add || rule.use) ? "before" : "pre");
}
export function bucketOf(rule) {
  const on = String(rule.on == null ? "" : rule.on);
  const ph = phaseOf(rule);
  if (on === "hit" && ph === "pre") return rule.anyChr ? "hit/preAny" : "hit/pre";
  if (on === "effects") return rule.anyChr ? "effects/preAny" : "effects/pre";
  return on + "/" + ph;
}

// 每档读了哪些字段（`STEPS` = 该档调用了 `_steps`
const STEPS = ["take", "gain", "set", "clear", "seqPush", "seqClear", "target", "targets"];
export const PHASE_READS = {
  // `Mech.pre` html:4671（循环 4690 / icd 分支 4710）—— v460 补上 icd
  "hit/pre": ["when", "chainMin", "if", "gate", "anyChr", "block", "blockWhy", "field", "buff", "write", "icd", ...STEPS],
  // `Mech.preAny` html:4736（循环 4749 / icd 4762）
  "hit/preAny": ["when", "chainMin", "if", "gate", "anyChr", "buff", "write", "icd", ...STEPS],
  // `Mech.settle` html:4866（循环 4874 / icd 4887）
  "hit/settle": ["when", "chainMin", "if", "gate", "buff", "settle", "icd", ...STEPS],
  // `Mech.hitAdds` html:4944（循环 4955）—— 只读 add/use
  "hit/before": ["when", "chainMin", "if", "gate", "add", "use"],
  // `Mech.hitAdds` 第二遍 html:4985（循环 4985 / icd 4994）
  "hit/beforeHit": ["when", "chainMin", "if", "gate", "add", "use", "buff", "icd", ...STEPS],
  // `Mech._afterRules` html:5075（循环 5081 / icd 5095）
  "hit/after": ["when", "chainMin", "if", "gate", "anyChr", "mainLog", "buff", "append", "emit", "log", "icd", ...STEPS],
  // `Mech.afterEffects` html:5311（循环 5333 / icd 5336）
  "hit/afterEffects": ["when", "chainMin", "if", "gate", "anyChr", "burst", "buff", "write", "logEff", "tick", "icd", ...STEPS],
  // `Mech.effects` html:5465（循环 5472）
  "effects/pre": ["when", "chainMin", "if", "say"],
  // `Mech.effectsAny` html:5490（循环 5497）
  "effects/preAny": ["anyChr", "excludeSelf", "iec", "if", "take", "say", "when"],
  // `Mech.effectNotice` html:5533（循环 5540）
  "effectNotice/pre": ["anyChr", "onlyCaster", "oncePerChr", "chainMin", "if", "buff", "dmgMult", "when", ...STEPS],
  // `Mech.harm` html:5182（循环 5187）
  "harm/pre": ["gate", "if", "whenDetail", ...STEPS],
  // `Mech.manual` html:4903（循环 4909）—— **不读 if / gate**（全库 1 条踩点：弗洛洛 rules[7]）
  "manual/pre": ["when", "chainMin", ...STEPS],
  // `Mech.enter` html:5600（循环 5605 / icd 5619）
  "enter/pre": ["chainMin", "if", "gate", "buff", "write", "icd", ...STEPS],
  // `Mech.effectAdd` html:5642（循环 5649）
  "effectAdd/pre": ["if", ...STEPS],
};

// 档位无关：`settleMods()`（html:4796）不看 on/phase，只要 `_match` 过就收集
export const PHASE_FREE = ["settleMod"];

// 只读**子键**：`effectsAny` / `effectNotice` / `effectAdd` 只读 `when.effect`（其余 when 维度不看）
export const WHEN_SUBKEY_ONLY = ["effects/preAny", "effectNotice/pre", "effectAdd/pre"];

// 该档本来就遍历「所有已声明角色」⇒ `anyChr` 写不写都跑（语义上是「全队恒成立」，不是忽略）
export const ALL_STATES_BUCKETS = ["harm/pre", "enter/pre", "effectAdd/pre"];

// 元字段（引擎用它分派/记账，不是机制原语）
export const RULE_META = ["on", "phase", "why", "note"];

// 已知例外（**登记 ≠ 消音**）：每条必须写 why + 后续批；test-engine C485 双向守
//   （① 表外新增判红 ② 表里发霉判红 = 修好了就必须从这里删掉）
export const PHASE_FIELD_EXEMPT = [
  {
    chr: "弗洛洛", idx: 7, field: "if", bucket: "manual/pre",
    why: "`Mech.manual` 不读 `if`（只判 on + _match）⇒ 「前置空、勾了满足」时 `ys=min(24,0)=0` 会把进战 10 层清空。"
      + "现有卡网 0 数字影响（弗洛洛带 pre/flag 的轴行 0 条），但用户手填会算错。",
    ref: "v460 报告 §任务三-C；98 号 §22；待后续批（补 manual 读 if/gate + 成对轴）",
  },
];

// 单条规则的违规字段（不含元字段 / 档位无关字段 / 已知例外）
export function badFieldsOf(rule, exempt) {
  const bucket = bucketOf(rule);
  const reads = PHASE_READS[bucket];
  if (!reads) return { bucket, unknownBucket: true, bad: [] };
  const bad = [];
  for (const f of Object.keys(rule || {})) {
    if (RULE_META.indexOf(f) >= 0) continue;
    if (PHASE_FREE.indexOf(f) >= 0) continue;
    if (reads.indexOf(f) >= 0) continue;
    // `when` 在这几档只读 when.effect（记作「部分生效」，不判违规）
    if (f === "when" && WHEN_SUBKEY_ONLY.indexOf(bucket) >= 0) continue;
    if (f === "anyChr" && ALL_STATES_BUCKETS.indexOf(bucket) >= 0) continue;
    if (exempt && exempt.chr === rule.__chr && exempt.idx === rule.__idx) continue;
    bad.push(f);
  }
  return { bucket, unknownBucket: false, bad };
}

// 全库回扫：返回 [{chr, idx, bucket, field}]（已按 EXEMPT 过滤）
export function scanPhaseFields(states, exemptList) {
  const out = [];
  const unknown = [];
  for (const chr of Object.keys(states || {})) {
    if (chr.charAt(0) === "_") continue;
    const rules = (states[chr] && states[chr].rules) || [];
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      const bucket = bucketOf(rule);
      if (!PHASE_READS[bucket]) { unknown.push({ chr, idx: i, bucket }); continue; }
      const ex = (exemptList || []).filter((e) => e.chr === chr && e.idx === i);
      const reads = PHASE_READS[bucket];
      for (const f of Object.keys(rule)) {
        if (RULE_META.indexOf(f) >= 0) continue;
        if (PHASE_FREE.indexOf(f) >= 0) continue;
        if (reads.indexOf(f) >= 0) continue;
        if (f === "when" && WHEN_SUBKEY_ONLY.indexOf(bucket) >= 0) continue;
        if (f === "anyChr" && ALL_STATES_BUCKETS.indexOf(bucket) >= 0) continue;
        if (ex.some((e) => e.field === f)) continue;
        out.push({ chr, idx: i, bucket, field: f });
      }
    }
  }
  return { violations: out, unknownBuckets: unknown };
}