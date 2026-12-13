// _scripts/phase-fields.mjs —— 「rule 字段 × 引擎档位」支持矩阵 + **验收闸**（v460 建，v461 装牙）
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
//   ② `_scripts\test-engine.mjs`（C485/C486）—— 常驻回扫闸：表外新增判红 / 表里发霉判红 / 反向自证
//   ③ **命令行闸（v461 新装）**：`node _scripts\phase-fields.mjs`
//        → 打印矩阵 + **现存规则踩在 ✗ 格上的每一条（点名 条目 id 与 data\机制-状态.js:行号）**
//        → 有违规就 **exit 1**（这才叫闸；v460 时它只输出矩阵，不够）
//        → 接机制 / 改 rules 之后**必跑**（AGENTS.md 与 113 号 §7.5 都写了这条）
//   ★ 三处**共用这一个文件**（D173：判据只有一份，不许各写一份副本）
// ---------------------------------------------------------------------------

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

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
const STEPS = ["take", "gain", "set", "clear", "seqPush", "seqClear", "seqConvert", "target", "targets"];
// ★ v489：`target`/`targets` 需要 `targetState` 上下文 —— 护盾事件两档没有目标状态对象 ⇒ 不含这两项
const STEPS_NO_TARGET = ["take", "gain", "set", "clear", "seqPush", "seqClear", "seqConvert"];
// ★ lane-ev1（EV-1）：轴级非伤害事件五档的字段表（五档**一模一样** —— 同一个派发器、同一套原语）
// ★ parallel/cons3（C670）：事件档补 `when`，但只认 `effAny` / `attachedReal` 的**真实附加账**；
//   技能声明、普通命中上下文仍不读（schema-check S5c-2 同款拒绝）。
// ★ parallel/evwrite（C675）：事件档补 `write`，只开放 harmGauge/harmGaugeAdd/concerto/targetClear；
//   调用同一个 `_writeDo`，真实 hooks 由 `_fireEvent` 提供；技能/命中上下文字段仍拒绝。
// ★ parallel/suisui（C679）：事件档补 `heal`（数据侧「治疗」事件源）—— 规格由 `_healRecord` 归一，
//   由 `_fireEvent` 收 `hooks.healLog` 后派发三类消费者；**只**登记在事件五档（schema-check 同款拒绝其它档）。
const EVENT_READS = ["when", "chainMin", "anyChr", "excludeSelf", "if", "gate", "icd", "buff", "write", "heal", ...STEPS];
export const PHASE_READS = {
  // `Mech.pre` html:4671（循环 4690 / icd 分支 4710）—— v460 补上 icd
  // observeBuffWindow 是 UI 观测契约：生产计算不读；ui-v2/build/buffWindowTraceSource.js 在 _steps 后读取，
  // 用规则声明的资源 start/end 证明窗口来源。只有 hit/pre 与 hit/preAny 允许，其他档仍判静默忽略。
  "hit/pre": ["when", "chainMin", "if", "gate", "anyChr", "block", "blockWhy", "field", "buff", "write", "icd", "observeBuffWindow", ...STEPS],
  // `Mech.preAny` html:4736（循环 4749 / icd 4762）
  "hit/preAny": ["when", "chainMin", "if", "gate", "anyChr", "buff", "write", "icd", "observeBuffWindow", ...STEPS],
  // `Mech.settle` html:4866（循环 4874 / if 4880 / gate 4881 / icd 4887）
  "hit/settle": ["when", "chainMin", "if", "gate", "buff", "settle", "icd", ...STEPS],
  // `Mech.hitAdds` html:4944（循环 4955）—— 只读 add/use
  "hit/before": ["when", "chainMin", "if", "gate", "add", "use"],
  // `Mech.hitAdds` 第二遍 html:4985（循环 4985 / icd 4994）
  "hit/beforeHit": ["when", "chainMin", "if", "gate", "add", "use", "buff", "icd", ...STEPS],
  // `Mech._afterRules` html:5075（循环 5081 / icd 5095）
  "hit/after": ["when", "chainMin", "if", "gate", "anyChr", "mainLog", "buff", "append", "emit", "log", "icd", "oncePerChr", "oncePerAction", "stamp", ...STEPS],
// ★ v525（J-95）：`hit/after` 再补 `stamp`（按事件给出的角色名单逐个记账，配 `oncePerChr` 命名空间共用去重）。
// ★ v524（J-94-a）：`hit/after` 补读 `oncePerChr`（「该效果每名角色仅可触发1次」）—— 引擎侧是同批在
//   `Mech._afterRules` 里加的判据；C485① 的「现库零违规」与 C576 的行为断言两边同时守着。
  // `Mech.afterEffects` html:5311（循环 5333 / icd 5336）
  // ★ v558（J-110 C6 联动）：补 `settleAfter` —— 「本规则的 `target` 步真的把该效应加上去、且加之前已在上限、
  //   且 `effectSettle` 窗口在 ⇒ 立刻按（加之前的）层数结算一次」；实现在 `_steps` 之后、`_writeBuffs` 之前，
  //   读 `hooks.__tgtAdds` 的逐笔记录（满层上限下前后层数相同，比大小看不出「真的加了」）。只有本档认这个字段。
  "hit/afterEffects": ["when", "chainMin", "if", "gate", "anyChr", "burst", "buff", "write", "logEff", "tick", "icd", "settleAfter", ...STEPS],
  // `Mech.effects` html:5465（循环 5472）
  "effects/pre": ["when", "chainMin", "if", "say"],
  // `Mech.effectsAny` html:5490（循环 5497）
  "effects/preAny": ["anyChr", "excludeSelf", "iec", "if", "take", "say", "when"],
  // `Mech.effectNotice` html:5533（循环 5540）
  "effectNotice/pre": ["anyChr", "onlyCaster", "oncePerChr", "chainMin", "if", "buff", "dmgMult", "when", ...STEPS],
  // `Mech.harm` html:5182（循环 5187）
  "harm/pre": ["gate", "if", "whenDetail", ...STEPS],
  // `Mech.manual` html:4903（循环 4907 / if 4917 / gate 4918）—— **v461 补上 if / gate**（J-23）
  //   在此之前本档只判 `on` + `_match`：写在 manual 规则上的 `if` 静默失效（弗洛洛 rules[7] 把 10 层余响清成 0）
  "manual/pre": ["when", "chainMin", "if", "gate", ...STEPS],
  // `Mech.enter` html:5600（循环 5605 / icd 5619）
  "enter/pre": ["chainMin", "if", "gate", "buff", "write", "icd", ...STEPS],
  // `Mech.effectAdd` html:5660（循环 5667）
  "effectAdd/pre": ["if", ...STEPS],
  // ★ v489（112 号 **J-2** / 经理 2026-11-24 23:45 裁决 A）：**护盾事件两档** ——
  //   `Mech.onShield`（`鸣潮伤害模拟器.html` 的 `function onShield`，唯一调用点 = `_shEvRecv` 派发处）。
  //   派发语义按「**谁收盾**」：`shieldSelf` 只派给收盾者自己、`shieldTeam` 派给其余每一个已声明角色
  //   （= 原文「附近队伍中除 X 以外的角色获得护盾时」）。
  //   本档循环体读：`when`/`chainMin`（走 `_match`）、`if`、`gate`、`icd`（账本键 `"sh"+下标`）、
  //   以及 `_steps` 的资源原语 —— 但**不读** `target`/`targets`（该档传 `targetState = null`，
  //   `_steps` 里那两截被 `&& targetState` 挡掉）⇒ 写在这档上就是静默丢弃，故从本格排除、由 schema-check 判红。
  //   同样**不读** `buff` / `write` / `add` / `use` / `block` / `field` / `settle*` / `append` / `tick` 等
  //   「需要本次命中上下文」的原语（本档**只读事件、不冒充供体**，D305）。
  "shieldSelf/pre": ["when", "chainMin", "if", "gate", "icd", ...STEPS_NO_TARGET],
  "shieldTeam/pre": ["when", "chainMin", "if", "gate", "icd", ...STEPS_NO_TARGET],
  // ★ v497（J-8 批2 · 112 号 §1.8）：**击败事件派发档** —— `Mech.onDefeat`（`鸣潮伤害模拟器.html` 的
  //   `function onDefeat`，唯一调用点 = `runSimulation` 每事件末尾的 `Mon.pending()` 派发处）。
  //   本档循环体读：`chainMin`（手判，不认 `when` —— 击败事件没有「技能」上下文）、`if`、`gate`、
  //   `icd`（账本键 `"df"+下标`）、`buff`（按受益者实例化）、以及 `_steps` 的全部资源原语
  //   （本档**有** `targetState`，所以 `target`/`targets` 也算可读 —— 与护盾那两档不同）。
  //   ⚠ **不读** `when` / `add` / `use` / `write` / `field` / `block` / `settle*` / `append` / `emit` /
  //     `log` / `logEff` / `dmgMult` —— 这些都要「本次命中」或「技能」上下文，写在击败规则上等于静默丢弃。
  "defeat/pre": ["chainMin", "if", "gate", "icd", "buff", ...STEPS],
  // ★ lane-ev1（EV-1）：**轴级非伤害事件五档** —— `Mech.eventStep`（`鸣潮伤害模拟器.html` 的
  //   `function eventStep`，唯一调用点 = `runSimulation` 主循环的 `_fireEvent`：每刻**最先**派发，
  //   同刻早于该刻任何命中；同刻多条按轴序）。
  //   本档循环体读：`when`（parallel/cons3 起只认真实附加账 `effAny`/`attachedReal`）、`chainMin`、`anyChr`、
  //   `excludeSelf`、`if`、`gate`、`icd`（账本键 `"ev"+下标`）、`buff`、`write`（C675 四键）、以及 `_steps` 的全部资源原语。
  //   ⚠ **不读**技能声明类 `when` 子键 / `add` / `use` / `field` / `block` / `settle*` / `append` /
  //     `emit` / `log` / `logEff` / `dmgMult` / `tick` / `say` —— 这些都要「本次命中」或「技能」上下文。
  "damaged/pre": EVENT_READS,
  "revive/pre": EVENT_READS,
  "fieldEnter/pre": EVENT_READS,
  "modeSwitch/pre": EVENT_READS,
  "lockOn/pre": EVENT_READS,
  // ★ parallel/switchtarget（C681）：第六档 —— 同一个 `eventStep` 派发器（`EVENT_KINDS` 扩了 `switchTarget`），
  //   读口与五档逐字相同（`when` 真实附加账 / `chainMin` / `anyChr` / `excludeSelf` / `if` / `gate` / `icd` /
  //   `buff` / `write` 四键 / `_steps`）。`switchTarget` **自己**多出的两个表达式变量（`evFromTarget`）
  //   属于 `_fn` 的环境、不是规则字段 ⇒ 这张表里不新增键。
  "switchTarget/pre": EVENT_READS,
  // ★ parallel/down（C682）：第七个轴行事件档 `down`（角色失去意识）—— 同一个 `Mech.eventStep` 派发器、
  //   同一套原语（`if`/`gate`/`icd`/`buff`/`write`/`_steps` 全可用）。引擎只为它多认一个类型名，不新增分支。
  "down/pre": EVENT_READS,
  // ★ parallel/event-dodge-success（C830）：**第八档 `dodgeSuccess`（成功闪避）** —— 与前七档的关键差别：
  //   它**没有轴行**，是引擎在「闪避反击」技能行的**首个 hit 之前**自动 emit 的派生前置事件
  //   （`Mech.actionEvents`，登记表 `Mech.ACTION_PRE_EVENTS`；一次施放一次，段事件/派生行不再 emit）。
  //   派发器仍是同一个 `Mech.eventStep` ⇒ 读口与前七档逐字相同（`chainMin`/`anyChr`/`excludeSelf`/`if`/`gate`/
  //   `icd`/`buff`/`write` 四键/`_steps`），**但 `when` 不开放**：emit 点在 `attachClear()` 之后、`Mech.floor`/
  //   `Mech.pre` 之前 ⇒ 附加账必然为空，任何 `when` 都不可能成立（schema-check 直接判红）。
  //   ★ 加新「动作 ⇒ 派生前置事件」时照这张行登记：本表加行 + `EVENT_KINDS` 加类型 + 数据侧打标记/写消费者。
  "dodgeSuccess/pre": EVENT_READS.filter((k) => k !== "when"),
  // ★ parallel/ssrest（C690）：**两个新事件源**（「造成异常效应伤害后」/「消耗效应层数后」）——
  //   派发器 `Mech.effectDamage` / `Mech.effectConsume`，唯一调用点 = `runSimulation` 的 `Mech.afterEffects`
  //   之后（本事件全部效应结算已落账、主伤害未算）。
  //   本两档循环体读：`when`（**只读 `when.effect`** —— 效应名过滤，其余 when 维度无上下文）、`chainMin`、
  //   `anyChr`、`if`、`gate`、`icd`（账本键 `ed`/`ec` + 下标）、`buff`、以及 `_steps` 的全部资源原语。
  //   ⚠ **不读** `write` / `heal` / `add` / `use` / `field` / `block` / `settle*` / `append` / `emit` /
  //     `log` / `logEff` / `dmgMult` / `tick` / `say`（本两档没有「本次命中」上下文）⇒ 写在上面就是静默丢弃，
  //     由 schema-check 判红。`target`/`targets` 也不开放（目标状态表只代表当前目标，本两档没有显式目标载荷）。
  "effectDamage/pre": ["when", "chainMin", "anyChr", "if", "gate", "icd", "buff",
    "take", "gain", "set", "clear", "seqPush", "seqClear"],
  "effectConsume/pre": ["when", "chainMin", "anyChr", "if", "gate", "icd", "buff",
    "take", "gain", "set", "clear", "seqPush", "seqClear"],
};

// 档位无关：`settleMods()`（html:4796）不看 on/phase，只要 `_match` 过就收集
export const PHASE_FREE = ["settleMod"];

// 只读**子键**：`effectsAny` / `effectNotice` / `effectAdd` 只读 `when.effect`（其余 when 维度不看）；
//   parallel/cons3 起五档事件只读 `when.effAny` / `when.attachedReal` 真实附加账（schema-check 拒绝其它子键）。
export const WHEN_SUBKEY_ONLY = ["effects/preAny", "effectNotice/pre", "effectAdd/pre",
  "damaged/pre", "revive/pre", "fieldEnter/pre", "modeSwitch/pre", "lockOn/pre", "switchTarget/pre", "down/pre",
  // ★ parallel/ssrest（C690）：两档新事件源只认 `when.effect`（本拍的效应名过滤），
  //   技能/命中上下文子键（skill/skills/stype/cast/effAny/applied…）在这两档**没有上下文**。
  "effectDamage/pre", "effectConsume/pre"];

// 该档本来就遍历「所有已声明角色」⇒ `anyChr` 写不写都跑（语义上是「全队恒成立」，不是忽略）
export const ALL_STATES_BUCKETS = ["harm/pre", "enter/pre", "effectAdd/pre"];

// 元字段（引擎用它分派/记账，不是机制原语）
export const RULE_META = ["on", "phase", "why", "note"];

// 已知例外（**登记 ≠ 消音**）：每条必须写 why + 后续批；test-engine C485 双向守
//   （① 表外新增判红 ② 表里发霉判红 = 修好了就必须从这里删掉）
// ★ v461：唯一那条（弗洛洛 `rules[7]` 的 `if` 在 manual 档）**已修**（引擎 `Mech.manual` 补了 if/gate，
//   见 26 号 §4.64 D223），登记项同步清空 —— 留着就是「发霉」，C485 的②会当场判红。
export const PHASE_FIELD_EXEMPT = [];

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

// 全库回扫：返回 { violations:[{chr, idx, bucket, field}], unknownBuckets:[{chr, idx, bucket}] }
//   （已按 EXEMPT 过滤）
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

// ---------------------------------------------------------------------------
// 源码定位（**命令行闸点名用**）：条目 id → `data\机制-状态.js:<行号>`
//   为什么不是 grep：`data\机制-状态.js` 里同名键（`if:` / `when:`…）成百上千，
//   文本匹配给不出「这是第几条 rule」；这里按**结构**走（角色键 → `rules: [` → 数顶层大括号）。
// ---------------------------------------------------------------------------
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 角色键所在行（0 基偏移）。找不到返回 -1 */
export function stateStart(src, chr) {
  const e = escRe(chr);
  const re = new RegExp("^[\\t ]{0,8}(?:\"" + e + "\"|'" + e + "'|" + e + ")[\\t ]*:[\\t ]*\\{[\\t ]*$", "m");
  const m = re.exec(src);
  return m ? m.index : -1;
}

/** 从角色键偏移往后的 `rules: [` 的 `[` 偏移；没有返回 -1 */
export function rulesArrayStart(src, from) {
  let at = from;
  for (let guard = 0; guard < 40; guard++) {
    const i = src.indexOf("rules", at);
    if (i < 0) return -1;
    const seg = src.slice(i, i + 48);
    if (/^rules[\t ]*:[\t ]*\[/.test(seg)) return i + seg.indexOf("[");
    at = i + 5;
  }
  return -1;
}

/** 数组内**顶层元素**（rule 对象）的 `{` 偏移列表 */
export function ruleStarts(src, arrStart) {
  const out = [];
  let depth = 0, inStr = null, i = arrStart + 1;
  while (i < src.length) {
    const ch = src[i];
    if (inStr) {
      if (ch === "\\") { i += 2; continue; }
      if (ch === inStr) inStr = null;
      i++; continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; i++; continue; }
    if (ch === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (ch === "/" && src[i + 1] === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++; i += 2; continue; }
    if (ch === "{" || ch === "[" || ch === "(") { if (depth === 0 && ch === "{") out.push(i); depth++; i++; continue; }
    if (ch === "}" || ch === "]" || ch === ")") {
      if (depth === 0 && ch === "]") break;      // rule 数组收尾
      depth--; i++; continue;
    }
    i++;
  }
  return out;
}

/** 从 `{` 往后跳过空白与注释，落到**第一个真正的 token**（通常是 `on:`）上 */
function firstTokenPos(src, pos) {
  let i = pos + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") { i++; continue; }
    if (ch === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (ch === "/" && src[i + 1] === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++; i += 2; continue; }
    return i;
  }
  return pos;
}

const lineAt = (src, pos) => {
  let n = 1;
  for (let i = 0; i < pos && i < src.length; i++) if (src.charCodeAt(i) === 10) n++;
  return n;
};

/** 通用声明块（`DATA_STATES_GENERIC`）的 rule 行号：`{ "*<块id>#序号": 行号 }`（v481） */
export function locateGenRuleLines(src, gens) {
  const map = {};
  if (!src || !gens || !gens.length) return map;
  // ★ parallel/suisui（C679）：锚点从 `DATA_STATES_GENERIC` 改成 **`window.DATA_STATES_GENERIC`** ——
  //   旧写法取的是**全文第一次出现**，而本文件头部那段说明注释里就写着这个名字 ⇒ `indexOf("[", gi)`
  //   落在注释里的某个 `[` 上，`ruleStarts` 一个块都扫不到（实测 `blocks: 0`，HEAD 上同样）⇒
  //   通用块的踩点行号永远是 `?`（反证时实测：把 `heal` 挪到 `hit/pre` 档，点名到了规则但行号是 `?`）。
  //   判据一字未改，只是把「块数组的起点」指到**赋值语句**上。
  const gi = src.indexOf("window.DATA_STATES_GENERIC");
  if (gi < 0) return map;
  const a = src.indexOf("[", gi);
  if (a < 0) return map;
  const blocks = ruleStarts(src, a);            // 数组顶层 `{` = 各块
  for (let bi = 0; bi < blocks.length; bi++) {
    const start = blocks[bi];
    const end = (bi + 1 < blocks.length) ? blocks[bi + 1] : src.length;
    const m = /id[\t ]*:[\t ]*"([^"]+)"/.exec(src.slice(start, end));
    if (!m) continue;
    const key = "*" + m[1];
    const ra = rulesArrayStart(src, start);
    if (ra < 0 || ra > end) continue;
    ruleStarts(src, ra).forEach((pos, idx) => { map[key + "#" + idx] = lineAt(src, firstTokenPos(src, pos)); });
  }
  return map;
}

/** 一次算全库：`{ "角色#序号": 行号 }`（只给**真的有 rules 数组**的角色） */
export function locateRuleLines(src, chars) {
  const map = Object.create(null);
  for (const chr of chars) {
    const st = stateStart(src, chr);
    if (st < 0) continue;
    const arr = rulesArrayStart(src, st);
    if (arr < 0) continue;
    ruleStarts(src, arr).forEach((pos, idx) => { map[chr + "#" + idx] = lineAt(src, firstTokenPos(src, pos)); });
  }
  return map;
}

// ---------------------------------------------------------------------------
// 命令行闸：`node _scripts\phase-fields.mjs`（接机制 / 改 rules 后必跑）
//   退出码：0 = 无踩点；1 = 有现存规则踩在 ✗ 格上（或出现未登记档位）
// ---------------------------------------------------------------------------
async function main() {
  const pathMod = path, vmMod = vm, urlMod = { fileURLToPath };
  const ROOT = pathMod.resolve(pathMod.dirname(urlMod.fileURLToPath(import.meta.url)), "..");
  const DATA = pathMod.join(ROOT, "data");
  const win = {};
  const ctx = vmMod.createContext({
    window: win, console, Math, JSON, Number, String, Object, Array, Date, RegExp, parseFloat, parseInt, isNaN, isFinite,
  });
  const files = ["枚举-乘区.js", "枚举-效应.js", "机制-状态.js", "机制-修正.js"];
  for (const f of files) {
    const p = pathMod.join(DATA, f);
    if (!fs.existsSync(p)) continue;
    vmMod.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
  }
  const STATES = win.DATA_STATES || {};
  const chars = Object.keys(STATES).filter((k) => k.charAt(0) !== "_");
  // ★ v481（112 号 D276/D288）：**通用声明块** `DATA_STATES_GENERIC` 的 `rules` 也要进矩阵 ——
  //   否则「通用块里的字段写到该档不读的位置」这条静默失效通道整片没人管（新增一层 = 新增一片盲区）。
  //   键前缀 `*` 是本文件的约定（打印时显示成 `DATA_STATES_GENERIC["<块id>"]`）。
  const GEN = (win.DATA_STATES_GENERIC || []);
  const genKey = (g) => "*" + String(g.id == null ? "?" : g.id);
  const scanStates = Object.assign({}, STATES);
  for (const g of GEN) scanStates[genKey(g)] = { rules: (g.rules || []) };

  // 逐档条数 + 全库字段并集
  const perBucket = Object.create(null);
  const fields = new Set(PHASE_FREE);
  let totalRules = 0;
  for (const chr of chars) {
    for (const r of (STATES[chr].rules || [])) {
      totalRules++;
      const b = bucketOf(r);
      perBucket[b] = (perBucket[b] || 0) + 1;
      for (const k of Object.keys(r)) fields.add(k);
    }
  }
  let genRules = 0;
  for (const g of GEN) {
    for (const r of (g.rules || [])) {
      totalRules++; genRules++;
      const b = bucketOf(r);
      perBucket[b] = (perBucket[b] || 0) + 1;
      for (const k of Object.keys(r)) fields.add(k);
    }
  }
  for (const b of Object.keys(PHASE_READS)) for (const f of PHASE_READS[b]) fields.add(f);
  for (const f of [...fields]) if (RULE_META.indexOf(f) >= 0) fields.delete(f);

  const { violations, unknownBuckets } = scanPhaseFields(scanStates, PHASE_FIELD_EXEMPT);

  console.log("== rule 字段 × 引擎档位 支持矩阵（唯一实现：_scripts\\phase-fields.mjs）==");
  console.log(`实测：${totalRules} 条 rules（其中通用块 ${genRules} 条 / ${GEN.length} 个块）／ ${chars.length} 个已声明角色 ／ ${Object.keys(PHASE_READS).length} 个档位 ／ ${fields.size + RULE_META.length} 个字段（含元字段 ${RULE_META.join("/")}）`);
  console.log("");
  console.log("档位（on/有效 phase）        条数");
  for (const b of Object.keys(PHASE_READS)) console.log(`  ${b.padEnd(24)} ${String(perBucket[b] || 0).padStart(4)}`);
  console.log("");
  const buckets = Object.keys(PHASE_READS);
  const markOf = (f, b) => {
    if (PHASE_FREE.indexOf(f) >= 0) return "—";
    const reads = PHASE_READS[b];
    if (reads.indexOf(f) >= 0) return "✓";
    if (f === "when" && WHEN_SUBKEY_ONLY.indexOf(b) >= 0) return "◐";
    if (f === "anyChr" && ALL_STATES_BUCKETS.indexOf(b) >= 0) return "—";
    return "✗";
  };
  const shortOf = (b) => ({
    "hit/pre": "pre", "hit/preAny": "preAny", "hit/settle": "settle", "hit/before": "before",
    "hit/beforeHit": "befHit", "hit/after": "after", "hit/afterEffects": "aftEff",
    "effects/pre": "eff", "effects/preAny": "effAny", "effectNotice/pre": "effNtc",
    "harm/pre": "harm", "manual/pre": "manual", "enter/pre": "enter", "effectAdd/pre": "effAdd",
    "shieldSelf/pre": "shSelf", "shieldTeam/pre": "shTeam", "defeat/pre": "defeat",
    // ★ lane-ev1：轴级非伤害事件五档（同一个派发器）＋ ★ parallel/down（C682）第六档 `down`
    "damaged/pre": "dmgd", "revive/pre": "reviv", "fieldEnter/pre": "field",
    "modeSwitch/pre": "modeSw", "lockOn/pre": "lockOn", "switchTarget/pre": "swTgt", "down/pre": "down",
  }[b] || b);
  const head = "字段".padEnd(14) + buckets.map((b) => shortOf(b).padStart(8)).join("");
  console.log(head);
  for (const f of [...fields].sort()) {
    let line = f.padEnd(14);
    for (const b of buckets) line += markOf(f, b).padStart(8);
    console.log(line);
  }
  console.log("");
  console.log("图例：✓ 该档循环体读了它 ｜ ◐ 只读子键（when.effect）｜ ✗ 静默忽略（写了不报错、算出来是错的）｜ — 档位无关/语义上恒成立");
  console.log("");

  // ---- 踩点（闸）----
  const srcPath = pathMod.join(DATA, "机制-状态.js");
  const src = fs.existsSync(srcPath) ? fs.readFileSync(srcPath, "utf8") : "";
  const _lineKeys = [...new Set(violations.concat(unknownBuckets).map((v) => v.chr))];
  const lineMap = Object.assign(
    src ? locateRuleLines(src, _lineKeys.filter((k) => k.charAt(0) !== "*")) : {},
    src ? locateGenRuleLines(src, GEN) : {});
  const rel = "data\\机制-状态.js";
  // ★ v481：通用块的点名用 `DATA_STATES_GENERIC["<块id>"]`（键前缀 `*` 只是本文件的内部约定）
  const labelOf = (chr) => (String(chr).charAt(0) === "*")
    ? `DATA_STATES_GENERIC["${String(chr).slice(1)}"]`
    : `DATA_STATES.${chr}`;
  console.log("== 现存规则踩点（✗ 格上的条目）==");
  if (!violations.length && !unknownBuckets.length) {
    console.log(`（无）—— 现有 ${totalRules} 条 rules（含通用块 ${genRules} 条）里的每一个字段都落在「该档真的读」的位置上`);
  }
  for (const v of violations) {
    const ln = lineMap[v.chr + "#" + v.idx];
    console.log(`  ✗ ${rel}:${ln == null ? "?" : ln}  ${labelOf(v.chr)}.rules[${v.idx}] 字段 \`${v.field}\` 落在「${v.bucket}」档 —— 该档不读它`);
  }
  for (const u of unknownBuckets) {
    const ln = lineMap[u.chr + "#" + u.idx];
    console.log(`  ✗ ${rel}:${ln == null ? "?" : ln}  ${labelOf(u.chr)}.rules[${u.idx}] 落在未登记的「${u.bucket}」档 —— PHASE_READS 里没有它`);
  }
  console.log("");
  if (violations.length || unknownBuckets.length) {
    console.log(`RESULT: FAIL —— 踩点 ${violations.length} 条 / 未登记档位 ${unknownBuckets.length} 个（把字段改到真正读它的档，或补引擎分支 + 在这里登记该档的 PHASE_READS）`);
    process.exitCode = 1;
    return;
  }
  console.log(`RESULT: PASS —— 踩点 0 条（登记例外表 ${PHASE_FIELD_EXEMPT.length} 条；每条登记都由 test-engine C485 双向守）`);
  process.exitCode = 0;
}

const selfPath = (() => {
  try { return new URL(import.meta.url).href; } catch (e) { return ""; }
})();
if (process.argv[1] && selfPath && import.meta.url === new URL("file:///" + process.argv[1].replace(/\\/g, "/")).href) {
  main().catch((e) => { console.error("矩阵闸执行失败：", e && e.message); process.exitCode = 1; });
} else if (process.argv[1] && /phase-fields\.mjs$/i.test(process.argv[1]) && import.meta.url.startsWith("file:")) {
  // Windows 路径大小写/转义差异下的兜底比较
  const a = decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\//, "").replace(/\//g, "\\").toLowerCase();
  const b = process.argv[1].replace(/\//g, "\\").toLowerCase();
  if (a === b) main().catch((e) => { console.error("矩阵闸执行失败：", e && e.message); process.exitCode = 1; });
}