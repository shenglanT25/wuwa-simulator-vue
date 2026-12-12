// _scripts/schema-check.mjs —— 数据契约一致性校验（B0 · v358）
//
// 与 audit-duplicates.mjs 的分工：
//   audit-duplicates.mjs = 7 段**历史回归基线**（每段常态条数已固定，看「有无新增」）
//   schema-check.mjs     = **契约层**校验（结构/引用/互斥/声明自洽），给「最终版源数据」立规矩
//
// 用法：
//   node _scripts/schema-check.mjs              # 打印报告；硬错误退出码 1
//   node _scripts/schema-check.mjs --strict      # 警告也当失败（用于 B12 收尾）
//   node _scripts/schema-check.mjs --md          # 直接输出 Markdown 片段
//
// 硬错误（H）= 数据不可能生效或必然算错；警告（W）= 已知近似/待收敛，需在白名单里登记
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const STRICT = process.argv.includes("--strict");
const AS_MD = process.argv.includes("--md");

// ---------------------------------------------------------------- 枚举
// ★ v400（校验盲区 2）：乘区词表**不再在这里抄一份** —— 唯一来源是 `data\枚举-乘区.js` 的
//   `window.DATA_ZONES`（引擎运行时也按它断言）。这里只做「读出来 + 断言三张表能对上」。
//   历史：本文件原来自带一个 ZONES 数组，比引擎的 buff 表宽 3 个词（effCap 正常、fixLife/fixDef 引擎根本没有），
//   而 DATA_STATES 的 `add` 实际只认 23 个 —— 于是「声明侧写 effectdeep」这种会静默丢弃却校验通过（70 号 §5.5）。
const TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸", "声骸技能", "谐度破坏", "协奏", "任意",
  "治疗", "效应", "光噪效应", "风蚀效应", "聚爆效应", "虚湮效应", "霜渐效应", "电磁效应", "震谐·偏移", "集谐·偏移", "骇破·偏移"];
const PHASES = ["pre", "max", "switch", "trigger", "effects", "dot", "harm", "before", "beforeHit", "after", "post",
  "afterEffects", "settle"];
const SENT_SKILL = new Set(["任意", "", "*", "q"]);
// 属性枚举（elemType 的合法值；"ALL"/"全属性" = 不分属性，引擎按「不过滤」处理）
const ELEM_VALUES = ["热熔", "气动", "导电", "冷凝", "衍射", "湮灭", "物理", "ALL", "全属性"];
// 会把 elemType 当属性过滤用的乘区（引擎 Engine.Damage.hit 里只有这三处读 b.elemType）
const ELEM_FILTER_ZONES = ["elem", "elemdeep", "res"];
// ★ parallel/ssvoid（C691）：`def`（**无视防御**）也**按属性过滤** —— 引擎唯一读点
//   `Engine.Damage.hit` 的 `case "def": if (b.elemType && b.elemType !== "ALL" && b.elemType !== "全属性"
//   && b.elemType !== sd.elem) break; defIgn += zoneValOf(b);`（与 elem/elemdeep/res 同一句）。
//   为什么**不**并进 `ELEM_FILTER_ZONES`：那一张同时被「没写 elemType ⇒ 等同全属性 ⇒ 警告」那条用，
//   而现有 14 条静态 `zone:"def"` 全是**不分属性**的（如千咲虚湮之线 18%、赞妮焰光裁定）——并进去会凭空多出
//   14 条假警告。这里只给「带 elemType 却报『引擎不读』」那条警告加白（判据本身一字不放宽）。
const ELEM_FILTER_ZONES_EXTRA = ["def"];
// ★ v409 迁移批 3a（26 号 §4.19 D64）：队伍向原语 `team.*` 的成员表（与引擎 `Mech` 的 `_mkTeamView` 逐字对应）。
//   声明里写别的成员名 = 运行时 TypeError（整条模拟静默失效）→ 这里按硬错误拦。
const TEAM_API = ["all", "count", "except", "countOf", "elem", "has"];
// ★ v410 迁移批 3b（26 号 §4.20 D69）：`buff[].id` 模板里允许出现的变量（引擎 `Mech._fn` 的绑定表）
//   写法：id 里可以嵌 `{forChr}`（当前受益者）等表达式；拼错（`{forChrr}`）= 运行时 ReferenceError
//   = 整条模拟静默失效 → 必须在契约层拦住。
const ID_TPL_VARS = ["forChr", "evChr", "self", "chain", "t", "mode", "resCol", "segs", "flag", "pre", "removed",
  "duet", "min", "max", "floor", "ceil", "round", "abs", "harmBoost", "hasBuff", "true", "false", "null",
  // ★ lane-ev1（EV-1）：轴级非伤害事件的六个变量（引擎 `Mech._fn` 绑定表同步登记）
  //   evKind=事件类型／evMode=行上的 mode／evTarget=行上的 target／hpAfter=行上的 hpAfter（没填=null）／
  //   evNote=行上的 note／evSelf=本规则声明者是不是事件主体
  "evKind", "evMode", "evTarget", "hpAfter", "evNote", "evSelf",
// ★ parallel/ls（C671）：模式的「来源」与「是否真切换」——`evFromMode`（切换前的模态）/ `evRealSwitch`（布尔）。
//   为什么数据侧要它们：原文的「提前结束」只写在**切走**那一拍，同模态切换 = 没切、什么都不结束；
//   事件档原先只有 evMode（新模态）⇒ 声明侧无法排除「原地切一下」。
"evFromMode", "evRealSwitch"];
// buff 声明里可以写表达式的字符串字段（S5 的 res/team 扫描都要看它们）
function _buffStrs(rule) {
  const out = [];
  const each = (bf) => {
    for (const k of ["value", "start", "end", "name", "if", "effect", "id", "target"]) {
      if (bf && bf[k] != null) out.push(bf[k]);
    }
    if (bf && bf.forChr != null) {
      for (const c of (Array.isArray(bf.forChr) ? bf.forChr : [bf.forChr])) out.push(c);
    }
  };
  for (const bf of (rule.buff || [])) each(bf);
  for (const e of (rule.emit || [])) each(e);
  // ★ v412 迁移批 3d（26 号 §4.21 D78）：`burst` / `write` 的表达式字符串也要过同一套
  //   `res.*` / `team.*` 拼写校验（写错 = 运行时 TypeError = 整条模拟静默失效）。
  for (const k of ["effect", "layers", "multAdd", "keepTrail"]) {
    if (rule.burst && rule.burst[k] != null) out.push(rule.burst[k]);
  }
  if (rule.write && rule.write.harmGauge != null) out.push(rule.write.harmGauge);
  // ★ v533（J-92b）：同族的「累加」写也要过同一套表达式校验
  if (rule.write && rule.write.harmGaugeAdd != null) out.push(rule.write.harmGaugeAdd);
  // ★ v418 迁移批 4-4（26 号 §4.28 D101~D103）：声明式效应结算的表达式字符串也过同一套
  //   `res.*` / `team.*` / `settle.*` / `gained.*` 内容校验。
  if (rule.settleMod) {
    if (rule.settleMod.effect != null) out.push(rule.settleMod.effect);
    if (rule.settleMod.crit) for (const k of ["rate", "dmg"]) if (rule.settleMod.crit[k] != null) out.push(rule.settleMod.crit[k]);
  }
  if (rule.settle) {
    for (const k of ["effect", "layers", "mult"]) if (rule.settle[k] != null) out.push(rule.settle[k]);
    for (const v of Object.values((rule.settle.log && rule.settle.log.fields) || {})) out.push(v);
  }
  if (rule.logEff) {
    if (rule.logEff.name != null) out.push(rule.logEff.name);
    for (const k of ["stacks", "ticks"]) if (rule.logEff[k] != null) out.push(rule.logEff[k]);
    for (const v of Object.values(rule.logEff.fields || {})) out.push(v);
  }
  if (rule.write && rule.write.targetClear != null) out.push(rule.write.targetClear);
  return out;
}
// 已知例外（新增条目必须写明理由，否则算硬错误）
const ALLOW = {
  "onlySkills:missing": ["qs_c6_heavy"],          // 秋水数据里没有「重击」技能（C163 白名单）
  "zone:mult:noOnlySkills": [],                    // 目前无：mult/multAdd 必须锁技能，否则全技能加成
  "dur999:withTrigger": [],                        // v227 后已全部补 dur；若新增需说明原文
  "dup:semantic": ["ch__5_elem_81|dj_c5_low", "tq_c6_na|tq_c6_hv", "blt_c6_mult|blt_c6_ignite", "mu_12|mu_13", "mu_18|mu_19",
    // v364 B2（丽贝卡 4 链）：同链同乘区同值，但**技能集合互斥**——
    //   lbk_c4_cdm/def 是「同模式技能」的 30%×0.6 / 15%×0.6 增量；
    //   lbk_xhzx_c4_cdm/def 是「小孩子才做选择窗口内、跨模式」的那份额外加成（needFlag 手动门，
    //   技能集合与上一条恰好互补：铁胆技能↔猎手技能）。不是双算。
    "lbk_c4_cdm|lbk_xhzx_c4_cdm", "lbk_c4_def|lbk_xhzx_c4_def"],
  // v361（2026-11-15）：`elem:typeField` 白名单**已清零**——52 条 elem ＋ 5 条 res ＋ 1 条 elemdeep 全部
  //   逐条对原文定性后补上了 `elemType`（其中 8 条确认是「全属性」→ 写 "ALL"）。这条白名单以后不要再塞东西：
  //   属性写错了就按 S3 硬错误逐条改，不要再开口子。
  "elem:typeField": [],
};

// ---------------------------------------------------------------- 载入
// ★ v421 迁移批 4-7：+`方案-配装.js`（配装源表）、+`效应-倍率.js`（倍率函数表）
// ★ v424 批 5-2（D1）：+`声骸-推荐.js`（官方推荐配装只读展示表）
const DATA_FILES = ["角色-面板.js", "角色-技能.js", "增益-BUFFS.js", "武器-数据.js", "声骸-套装.js", "枚举-效应.js", "枚举-乘区.js", "枚举-声骸.js", "效应-倍率.js", "机制-状态.js", "机制-修正.js", "方案-预设.js", "方案-配装.js", "声骸-推荐.js", "怪物-数据.js", "_manifest.js"];
const ctx = { window: {}, console };
vm.createContext(ctx);
const loaded = [], missing = [];
for (const f of DATA_FILES) {
  try { vm.runInContext(await fs.readFile(WS + "data\\" + f, "utf8"), ctx, { filename: f }); loaded.push(f); }
  catch (e) { missing.push(f); }
}
const W = ctx.window;
const SKILLS_DB = W.DATA_SKILLS_DB || {};
const BUFFS = W.DATA_BUFFS || [];
const CHAR_DB = W.DATA_CHAR_DB || [];
const ECHOES = W.DATA_ECHOES || [];
const WEAPON_DB = W.DATA_WEAPON_DB || {};
const STATES = W.DATA_STATES || {};
const MODS = W.DATA_MODS || [];
// ★ v412 迁移批 3d（26 号 §4.21 D78）：效应名白名单（`when.burst` / `burst.effect` 只能写这里的名字）
const EFFECTS = Object.keys(W.DATA_EFFECTS || {});
// ★ v587（P0-1）：`effCap`/`effect`/`effectdeep` 的合法效应名 = 枚举表 ∪ 机制表（`霜冻效应` 只在前者）
const EFM_NAMES = Object.keys(W.DATA_EFFECT_MECH || {}).filter((n) => !EFFECTS.includes(n));

const CHARS = new Set(CHAR_DB.map(c => c.k));
// ★ v424（D1）：套装名集合（官方推荐表的「这套在不在项目套装表里」只做提醒，不做硬拦）
const ECHO_NAMES = new Set(((ctx.window || {}).DATA_ECHOES || []).map(e => e.name));
// ★ v378 B6：角色键归一（拼音键 ↔ 中文名）—— BUFFS 的 chr 是拼音（zan/fei/…），DATA_STATES 的键是中文名。
//   口径与引擎 canonKey 一致：数据源 = window.DATA_CHARS 的 {拼音键: {name: 中文名}}。
const _PY2CN = {}, _CN2PY = {};
for (const k in (W.DATA_CHARS || {})) {
  const nm = W.DATA_CHARS[k] && W.DATA_CHARS[k].name;
  if (!nm) continue;
  _PY2CN[k] = nm;
  if (!_CN2PY[nm]) _CN2PY[nm] = k;
}
const canonKey = x => (!x || x === "*") ? x : (_PY2CN[x] ? x : (_CN2PY[x] || x));
// ★ parallel/ls（C671）：角色 → 「可选模态」表（`data\角色-面板.js` 的 `DATA_CHAR_MODES`，中文名键）。
//   轴行的 `chr` 可能是拼音键 ⇒ 先用 canonKey 归一，再回中文名查表；查不到 = 该角色没有模态体系。
const _MODES_OF = (() => {
  const CM = (ctx.window || {}).DATA_CHAR_MODES || {};
  return (x) => {
    const k1 = canonKey(x);
    const cn = _PY2CN[k1] || k1;
    const list = CM[cn] || CM[k1] || null;
    return { cn: cn, list: Array.isArray(list) ? list.map(String) : null };
  };
})();
const modesOfAxisChr = _MODES_OF;
const codeCache = {};
// ★ parallel/j130（C685 · J-130）：`q`（声骸技能）是**每个角色都有的通用技能 code** ——
//   引擎 `skillDef(chr, "q")` 永远返回**合成定义**（`html` 的 `sid === "q"` 分支：倍率/属性/基准
//   都随该角色首位声骸走），所以 `when.skill:"q"` 是**活的引用**，不属于 deadRef。
//   为什么不在 `codesOf` 里加：它还兼职「chr 是拼音别名」的探测（`codesOf("zan")` 必须仍是空数组，
//   见 S2 开头 `if (codes.length)` 那几处守卫）—— 加了 `q` 会把别名判据全部点亮。
//   所以只在「技能 code 存在性」的四处判据上用 `isLiveCode`（第一个用户 = `DATA_STATES.弗洛洛`
//   的「指挥状态期间，队伍中角色施放声骸技能时，赫卡忒施放强化攻击」那条规则）。
const isLiveCode = (chr, c) => String(c) === "q" || codesOf(chr).includes(String(c));
// 技能 code 清单（按中文名取；**拼音别名**取不到 ⇒ 空数组，S2 那几处 `if (codes.length)` 守卫据此跳过）
const codesOf = chr => (codeCache[chr] = codeCache[chr] || ((SKILLS_DB[chr] || []).map(s => s.code)));
const setIds = new Set(ECHOES.map(s => s.id));
const weaponNames = new Set();
for (const t in WEAPON_DB) for (const w of WEAPON_DB[t]) weaponNames.add(w.n);

const H = [], Wn = [];
const hard = (group, msg) => H.push(`[H/${group}] ${msg}`);
const warn = (group, msg) => Wn.push(`[W/${group}] ${msg}`);
const isNum = v => typeof v === "number" && Number.isFinite(v);

// ---------------------------------------------------------------- S0 乘区词表（v400）
// 三张表都在 `data\枚举-乘区.js` 里定义（唯一来源），这里只读 + 断言：
//   ZONES_ADD  = `DATA_STATES.rules[].add/use` 与 `DATA_MODS[].add` 能写的乘区（引擎 `_ma` 循环，23 个）
//   ZONES_BUFF = 生效 buff 表（静态 BUFFS / 声明里的 buff/emit）能用的乘区（引擎 buff 循环，29 个）
//   ZONES_SIDE = 写在 buff 表里但由专用函数读的旁路乘区（effCap / effectSettle / effectSettleOnce）
//   ZONES_ALL  = 上面两类合起来 = **静态 BUFFS 允许出现的全部 zone**（32 个）
const DZ = W.DATA_ZONES || null;
const ZONES_ADD = (DZ && Array.isArray(DZ.add)) ? DZ.add.slice() : [];
const ZONES_BUFF = (DZ && Array.isArray(DZ.buff)) ? DZ.buff.slice() : [];
const ZONES_SIDE = (DZ && Array.isArray(DZ.sideChannel)) ? DZ.sideChannel.slice() : [];
const ZONES_ALL = (DZ && Array.isArray(DZ.all)) ? DZ.all.slice() : [];
// 静态 BUFFS 的 S1 用「全部 zone」判定；声明侧 `add` 只能用 ZONES_ADD（这是本批修的核心）
const ZONES = ZONES_ALL;
{
  const set = a => new Set(a);
  const eqSet = (a, b) => a.length === b.length && a.every(x => b.includes(x)) && b.every(x => a.includes(x));
  if (!DZ) {
    hard("S0", "data\\枚举-乘区.js 没载入（window.DATA_ZONES 缺失）—— 乘区词表必须只有这一个来源");
  } else {
    const add = Array.isArray(DZ.add) ? DZ.add : [];
    const buffOnly = Array.isArray(DZ.buffOnly) ? DZ.buffOnly : [];
    const side = Array.isArray(DZ.sideChannel) ? DZ.sideChannel : [];
    const buff = Array.isArray(DZ.buff) ? DZ.buff : [];
    const all = Array.isArray(DZ.all) ? DZ.all : [];
    // ① buff = add ∪ buffOnly，all = buff ∪ sideChannel（派生关系不能手抄错）
    if (!eqSet(buff, add.concat(buffOnly))) hard("S0", `DATA_ZONES.buff（${buff.length}）≠ add ∪ buffOnly（${add.length}+${buffOnly.length}）`);
    if (!eqSet(all, buff.concat(side))) hard("S0", `DATA_ZONES.all（${all.length}）≠ buff ∪ sideChannel（${buff.length}+${side.length}）`);
    // ② 三张表互不重叠、各自无重复
    for (const [n1, n2] of [["add", "buffOnly"], ["buff", "sideChannel"]]) {
      const inter = (DZ[n1] || []).filter(x => (DZ[n2] || []).includes(x));
      if (inter.length) hard("S0", `乘区同时出现在 ${n1} 与 ${n2}：${inter.join("/")}`);
    }
    for (const k of ["add", "buffOnly", "sideChannel", "buff", "all"]) {
      const arr = DZ[k] || [];
      if (set(arr).size !== arr.length) hard("S0", `DATA_ZONES.${k} 里有重复项`);
    }
    // ③ 已删除的乘区不能再出现在任何一张表里
    for (const z of (DZ.removed || [])) if (all.includes(z)) hard("S0", `乘区 "${z}" 已登记为「引擎从未实现」却被写进 all`);
    // ④ ★ 核心断言：**「DATA_STATES 能用的乘区集合」==「静态 BUFFS 允许的乘区集合」**
    //    DATA_STATES 有两条通路：`add/use`（ZONES_ADD）与 `buff/emit`（buff 表 + 旁路，= ZONES_ALL）。
    //    并集 = ZONES_ALL（因为 ADD ⊆ BUFF ⊆ ALL）→ 与静态 BUFFS 完全一致，不再存在「声明侧能用的更窄」。
    const statesZones = set(ZONES_ADD.concat(ZONES_BUFF).concat(ZONES_SIDE));
    const buffsZones = set(ZONES_ALL);
    const onlyStates = [...statesZones].filter(x => !buffsZones.has(x));
    const onlyBuffs = [...buffsZones].filter(x => !statesZones.has(x));
    if (onlyStates.length || onlyBuffs.length) {
      hard("S0", `DATA_STATES 与静态 BUFFS 的乘区集合不一致：仅声明侧 [${onlyStates.join("/")}] ｜ 仅静态侧 [${onlyBuffs.join("/")}]`);
    }
    if (!ZONES_ADD.every(z => ZONES_BUFF.includes(z))) hard("S0", "加算侧的乘区没有被 buff 表覆盖（add ⊄ buff）—— 派生关系错了");
  }
  // ⑤ 反查引擎源码：两张 switch 的 case 列表必须与词表逐字对得上（否则「词表」只是摆设）
  try {
    const html = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
    const cut = (a, b) => {
      const i = html.indexOf(a), j = html.indexOf(b);
      return (i >= 0 && j > i) ? html.slice(i, j) : null;
    };
    const addRegion = cut("const _ma = Mech.hitAdds(", "// 清宵【心识锁定】加深");
    const bufRegion = cut("for (const b of activeBuffs) {", "// v364 B2：skillBoostMult —— 把");
    const casesOf = s => { const out = []; const re = /case\s+"([A-Za-z]+)"\s*:/g; let m; while ((m = re.exec(s))) if (!out.includes(m[1])) out.push(m[1]); return out; };
    if (!addRegion || !bufRegion) {
      warn("S0", "引擎里两张乘区 switch 的锚点变了 → 无法静态核对词表（请更新 schema-check 的锚点）");
    } else {
      const engAdd = casesOf(addRegion), engBuf = casesOf(bufRegion);
      const missA = engAdd.filter(z => !ZONES_ADD.includes(z));
      const missB = engBuf.filter(z => !ZONES_BUFF.includes(z));
      const lackA = ZONES_ADD.filter(z => !engAdd.includes(z));
      const lackB = ZONES_BUFF.filter(z => !engBuf.includes(z));
      if (missA.length) hard("S0", `引擎加算侧有、词表里没有的乘区：${missA.join("/")}（引擎 case 数 ${engAdd.length}）`);
      if (missB.length) hard("S0", `引擎 buff 侧有、词表里没有的乘区：${missB.join("/")}（引擎 case 数 ${engBuf.length}）`);
      if (lackA.length) hard("S0", `词表里的加算侧乘区引擎没实现：${lackA.join("/")}（会静默不生效）`);
      if (lackB.length) hard("S0", `词表里的 buff 侧乘区引擎没实现：${lackB.join("/")}（会静默不生效）`);
    }
  } catch (e) {
    warn("S0", `无法读取引擎源码做静态核对：${e.message}`);
  }
}

// ---------------------------------------------------------------- S0b 声骸词条契约（Q-01）
// 固定防御公开 Roll 只有 40/50/60/70 四档；SUB_TIERS 保留 8 行形状，但引擎只开放前 4 档。
{
  const subs = Array.isArray(W.DATA_ECHO_SUB) ? W.DATA_ECHO_SUB : [];
  const tiers = Array.isArray(W.DATA_SUB_TIERS) ? W.DATA_SUB_TIERS : [];
  const keys = subs.map(x => x && x.k).filter(Boolean);
  if (keys.length !== 13 || new Set(keys).size !== 13) hard("S0b", `DATA_ECHO_SUB 必须为 13 类且无重复，实际 ${keys.length} 类 / ${new Set(keys).size} 个唯一键`);
  if (!keys.includes("防御固定")) hard("S0b", "DATA_ECHO_SUB 缺「防御固定」—— 该词条将无法录入");
  if (tiers.length !== 8) hard("S0b", `DATA_SUB_TIERS 必须保留 8 档，实际 ${tiers.length} 档`);
  tiers.forEach((t, i) => {
    if (!isNum(t.defFlat) || t.defFlat < 0) hard("S0b", `DATA_SUB_TIERS[${i}].defFlat 必须是有限非负数；缺字段与显式 0 必须分开判定，不能用真值兜底`);
  });
  const rolls = tiers.slice(0, 4).map(t => t.defFlat);
  if (JSON.stringify(rolls) !== JSON.stringify([70,60,50,40])) hard("S0b", `固定防御前四档必须为 70/60/50/40，实际 ${JSON.stringify(rolls)}`);
  if (tiers.slice(4).some(t => t.defFlat !== 40)) hard("S0b", "固定防御后四档应重复最低档 40（引擎不开放这四档）");
}

// ---------------------------------------------------------------- S1 结构
// ★ v392 条件列：术语表与比较符（BUFFS 条目的 cond 只能引用这里的术语）
const TERMS = W.DATA_COND_TERMS || {};
const COND_OPS = [">=", "<=", "==", ">", "<"];
const zoneSeen = {};
for (const b of BUFFS) {
  const where = b.id || "(无 id)";
  if (!b.id) hard("S1", `条目缺 id：${JSON.stringify(b).slice(0, 80)}`);
  for (const k of ["chr", "zone", "name", "who", "dur"]) {
    if (b[k] === undefined || b[k] === null || b[k] === "") hard("S1", `${where} 缺必填字段 ${k}`);
  }
  if (b.zone && !ZONES.includes(b.zone)) hard("S1", `${where} zone="${b.zone}" 不在引擎白名单（会静默不生效）`);
  zoneSeen[b.zone] = (zoneSeen[b.zone] || 0) + 1;
  if (!isNum(Number(b.dur))) hard("S1", `${where} dur 不是数字：${b.dur}`);
  if (b.chain !== undefined && !(Number.isInteger(Number(b.chain)) && Number(b.chain) >= 0 && Number(b.chain) <= 6)) {
    hard("S1", `${where} chain=${b.chain} 超出 0..6`);
  }
  if (b.value !== undefined && b.zone !== "utility" && !isNum(Number(b.value))) hard("S1", `${where} value 不是数字：${b.value}`);
  for (const tk of ["type", "skillTypes", "onlyTypes", "onlyCastTypes"]) {
    const v = b[tk];
    if (v === undefined) continue;
    for (const t of (Array.isArray(v) ? v : [v])) {
      if (!TYPES.includes(t)) warn("S1", `${where} ${tk}="${t}" 不在类型枚举里（可能是新词，需登记）`);
    }
  }
  // ★ v392 条件列：cond 的术语/比较符/阈值，以及人话文案 condText
  if (b.cond !== undefined) {
    if (!b.cond || typeof b.cond !== "object" || Array.isArray(b.cond)) {
      hard("S1", `${where} cond 必须是对象（如 {"彤华":{op:">=",v:60}}）`);
    } else {
      const ck = Object.keys(b.cond);
      if (!ck.length) hard("S1", `${where} cond 是空对象（要么删掉该字段，要么写一条判定）`);
      for (const k of ck) {
        const spec = b.cond[k] || {};
        if (!TERMS[k]) hard("S1", `${where} cond 的术语「${k}」不在 DATA_COND_TERMS（写错就永远判不出来）`);
        if (spec.op !== undefined && !COND_OPS.includes(spec.op)) hard("S1", `${where} cond["${k}"].op="${spec.op}" 不是 >= > <= < == 之一`);
        if (!isNum(Number(spec.v))) hard("S1", `${where} cond["${k}"].v 不是数字（阈值必填）`);
        for (const extra of Object.keys(spec)) if (!["op", "v", "note"].includes(extra)) warn("S1", `${where} cond["${k}"] 有未知键 "${extra}"（引擎不读）`);
      }
      if (!b.condText) warn("S1", `${where} 有 cond 但缺 condText（人话文案，界面/报告要用）`);
    }
  }
// ★ parallel/dodge-consumers（2026-12-12）：「有门」不止 `cond` —— `resGate`（读真资源/真窗口）也是机器判据，
  //   它的可读文案同样写在 `condText` 里（例：`dj_pass_gz` 的「以闪避反击·逐影触发的共鸣技能朱蚀」）。
  //   判据仍是「有文案必须有**某个**机器门」：`cond` / `needFlag` / `resGate` 三者皆无才判「判定不会发生」。
  if (b.condText && !b.cond && !b.needFlag && !b.resGate) warn("S1", `${where} 写了 condText 但没有 cond/needFlag/resGate（判定不会发生）`);
  // ★ v485（112 号 J-34）：`hbAdd` = 「受益者本人每点【谐度破坏增幅】→ 本乘区再加 per」，上限 cap。
  //   换算唯一出处 = `Engine.Damage.hit` 的 `zoneValOf`（命中遍、主语 = 当时吃这条窗的人）。
  //   没有它就会被写成「触发时按施放者读一次」—— 那正是 v466 踩过的主语错位，所以形状在这里当硬错误。
  if (b.hbAdd !== undefined) {
    const ha = b.hbAdd;
    if (!ha || typeof ha !== "object" || Array.isArray(ha)) hard("S1", `${where} hbAdd 必须是对象 {per, cap}`);
    else {
      for (const k of Object.keys(ha)) if (k !== "per" && k !== "cap") hard("S1", `${where} hbAdd 有未知键 "${k}"（只有 per / cap；多写的没人读）`);
      if (!isNum(Number(ha.per)) || !(Number(ha.per) > 0)) hard("S1", `${where} hbAdd.per 必须是正数（= 每点谐度破坏增幅换算到本乘区的系数）`);
      if (!isNum(Number(ha.cap)) || !(Number(ha.cap) > 0)) hard("S1", `${where} hbAdd.cap 必须是正数（原文的「上限」）`);
      if (Number(ha.cap) < Number(ha.per)) warn("S1", `${where} hbAdd.cap < per（1 点就顶到上限，检查是否写反）`);
    }
  }
  // ★ v415 迁移批 4-1：**段位门槛不许写在静态条目上** —— 它已搬到 `window.DATA_FIELDS[].gate`
  //   （「什么时候算生效」是队伍场地的属性，不是这条 buff 的属性，80 号 §4 的 D65/D67）。
  //   为什么是硬错误：引擎 `fieldGate()` 只读场地的 `gate`，条目上的 `starStage` 从此**没人读** ——
  //   写回去 = 门槛静默失效（浅析段就给双暴，数字悄悄变大）。
  if (b.starStage !== undefined) {
    hard("S1", `${where} 还带 starStage=${b.starStage} —— 段位门已搬到 data\\机制-状态.js 的 DATA_FIELDS[].gate（写在条目上没人读）`);
  }
}
// id 唯一
const dupId = {};
for (const b of BUFFS) if (b.id) dupId[b.id] = (dupId[b.id] || 0) + 1;
for (const [id, n] of Object.entries(dupId)) if (n > 1) hard("S1", `id 重复 ${n} 次：${id}`);

// ---------------------------------------------------------------- S2 引用
for (const b of BUFFS) {
  if (!b.id) continue;
  const isStar = b.chr === "*";
  if (!isStar && b.chr && !CHARS.has(b.chr) && !codesOf(b.chr).length && !(b.who && CHARS.has(b.who))) {
    // chr 允许拼音别名（引擎 chrCN 归一）；who 是中文名，两个都对不上才算可疑
    warn("S2", `${b.id} chr="${b.chr}" / who="${b.who}" 都对不上 DATA_CHAR_DB`);
  }
  const refs = [];
  if (b.skill && !SENT_SKILL.has(b.skill) && !TYPES.includes(b.skill)) refs.push(b.skill);
  if (Array.isArray(b.skills)) refs.push(...b.skills.filter(c => !SENT_SKILL.has(c) && !TYPES.includes(c)));
  if (Array.isArray(b.onlySkills)) refs.push(...b.onlySkills.filter(c => !SENT_SKILL.has(c)));
  if (!isStar && refs.length) {
    const codes = codesOf(b.chr);
    if (codes.length) {
      const bad = refs.filter(c => !codes.includes(c));
      for (const c of bad) {
        const key = `${b.id}->${c}`;
        if (b.id === "qs_c6_heavy" || ALLOW["onlySkills:missing"].includes(b.id)) continue;
        hard("S2", `${key} 引用了 ${b.chr} 不存在的技能 code（死引用）`);
      }
    }
  }
  // ★ v447（D03）：cjyd 例外已摘 —— 套装 id 收敛后 fromSet 孤儿升硬错误（旧档 cjyd 由引擎 SET_ID_ALIAS 读档归一，数据侧不许再写）
  if (b.fromSet && !setIds.has(b.fromSet)) {
    hard("S2", `${b.id} fromSet="${b.fromSet}" 不在 DATA_ECHOES（套装 id 唯一来源；旧 id cjyd 已于 v447 收敛为 yongzhu）`);
  }
  for (const ck of ["forChr"]) {
    if (b[ck] && !Array.isArray(b[ck])) warn("S2", `${b.id} ${ck} 建议写成数组`);
  }
  /* ★ v478（112 号 J-35 · 第三层通配坑的「装牙」）：
     `chr:"*"` + `chain` 的条目，`isActive` 的链数门必须知道「这条链是**谁**的」。
     引擎侧 `Engine.Buff.cfgOf()` 的取值顺序是 `chainOf` → 实名 `chr` → null，而 null 时**保持旧行为**
     （`cfg("*") = {}` ⇒ `0 < N` 恒假 ⇒ 条目**静默失效**，写了等于没写）。所以这里升级成硬契约：
     通配 + 链门 ⇒ 必须显式写 `chainOf`；`chainOf` 自己也必须是真角色。
     为什么不能自动按 `who` 兜底：`who:"套装"` 这类非角色值会把链门变成「读套装的链」（另一个静默坑）。 */
  if (isStar && b.chain) {
    if (!b.chainOf) {
      hard("S2", `${b.id} chr="*" + chain=${b.chain} 缺 chainOf（通配 + 链门 ⇒ 引擎读到 cfg("*")={} ⇒ 链门恒假、条目静默失效；写 chainOf:"<角色名>"）`);
    } else if (!CHARS.has(b.chainOf)) {
      hard("S2", `${b.id} chainOf="${b.chainOf}" 不是 DATA_CHAR_DB 的角色名（链门读不到任何链 ⇒ 恒假）`);
    }
  }
  if (b.chainOf && !isStar) {
    warn("S2", `${b.id} 写了 chainOf 但 chr="${b.chr}" 不是通配（引擎只在 chr:"*" 时才用 chainOf，这个字段在这里是死字段）`);
  }
  /* ★ v480（112 号 J-36 · 「静态条目按角色状态门控」的**装牙**）：
     `resGate:{res,min,max,eq,who?}` 是新原语（判定唯一出处 = `Engine.Buff.resGateFail`，读值口 `Mech.stackLive`）。
     它有三种「写了会**静默失效**」的形状，常规闸（指纹/卡网/S1/schema 其它段）全都看不见：
       ① `res` 写错名字、或主语角色根本没声明这条状态 ⇒ `stackLive` 返回 null ⇒ **恒 off**（D249/D252/D267 同族）；
       ② 主语不唯一（`chr:"*"` 又没 `wear`，也没 `who`/`chainOf`）⇒ 读谁的状态取决于「谁恰好施放」，
          而套装 5 件套的主语原文一律是「**自身**」= 穿戴者；
       ③ 半截条件（写了 `res` 却没写 min/max/eq）⇒ 有门的形状、判定恒真。
     ⇒ 三种全部升硬错误。`who:"caster"` 只在 `wear:true` 时允许（否则主语随任意施放者变）。 */
  if (b.resGate !== undefined) {
    const g = b.resGate;
    if (!g || typeof g !== "object" || Array.isArray(g)) {
      hard("S2", `${b.id} resGate 必须是对象 {res, min|max|eq, who?}`);
    } else {
      for (const k of Object.keys(g)) {
        if (["res", "min", "max", "eq", "who", "note"].indexOf(k) < 0) warn("S2", `${b.id} resGate 有未知键 "${k}"（引擎不读）`);
      }
      const res = String(g.res == null ? "" : g.res);
      if (!res) hard("S2", `${b.id} resGate 缺 res（读哪条状态）`);
      if (g.min == null && g.max == null && g.eq == null) {
        hard("S2", `${b.id} resGate 只有 res、没有 min/max/eq —— 判定恒真（等于没写门，但会让人以为有门）`);
      }
      for (const ck2 of ["min", "max", "eq"]) {
        if (g[ck2] !== undefined && !isNum(Number(g[ck2]))) hard("S2", `${b.id} resGate.${ck2} 不是数字：${g[ck2]}`);
      }
      // ② 主语唯一性：显式 who → 配置主体（chainOf / 实名 chr）→ 都不行就必须靠 wear:true 收成「施放者本人」
      const _whoRaw = (g.who == null ? "" : String(g.who));
      let _subj = null;
      if (_whoRaw) {
        if (_whoRaw === "caster") {
          if (!b.wear) hard("S2", `${b.id} resGate.who="caster" 但条目没有 wear:true —— 主语会随任意施放者变（套装效果的主语应是穿戴者）`);
        } else if (!CHARS.has(_whoRaw) && !_PY2CN[_whoRaw]) {
          hard("S2", `${b.id} resGate.who="${_whoRaw}" 不是 DATA_CHAR_DB 的角色名（也可以写 "caster"）`);
        } else {
          _subj = canonKey(_whoRaw);
        }
      } else {
        _subj = canonKey(b.chainOf || (b.chr !== "*" ? b.chr : null));
        if (!_subj && !b.wear) {
          hard("S2", `${b.id} resGate 没有 who / chainOf，且 chr="*" 又没 wear:true —— 「读谁的状态」不唯一（写了等于随机失效）`);
        }
      }
      // ③ 这条状态是否真的被声明过（写错名字 ⇒ 恒 off，而且没有人会告诉你）
      //   ★ v482（112 号 J-38）：**通用声明块 `DATA_STATES_GENERIC`** 也是一处合法声明来源 ——
      //     块里的 `stack.*` / `res` 会按 `whenSet` 实例化进**每个穿戴者**的 `st`（v481 `_defWithGen`），
      //     所以 `xlls_p5b_{chr}` 的 `resGate.res="落雪"` 由 `xlls_p5` 块声明，不能再按「逐角色」判死。
      //     判据仍要有牙：**两边都没声明** ⇒ H（名字写错/块被删）；有块时才对「主语是否声明过」放宽。
      const _declOf = {}, _genDeclOf = {};
      for (const _cn of Object.keys(STATES)) {
        if (_cn.charAt(0) === "_") continue;
        const _stx = STATES[_cn] || {};
        for (const rid of Object.keys(_stx.res || {})) _declOf[rid] = (_declOf[rid] || []).concat([_cn]);
        for (const rid of Object.keys(_stx.stack || {})) _declOf[rid] = (_declOf[rid] || []).concat([_cn]);
      }
      for (const _g of (W.DATA_STATES_GENERIC || [])) {
        if (!_g || _g.disabled) continue;
        const _gt = `DATA_STATES_GENERIC["${String((_g && _g.id) || "?")}"]`;
        for (const rid of Object.keys(_g.res || {})) _genDeclOf[rid] = (_genDeclOf[rid] || []).concat([_gt]);
        for (const rid of Object.keys(_g.stack || {})) _genDeclOf[rid] = (_genDeclOf[rid] || []).concat([_gt]);
      }
      if (!_declOf[res] && !_genDeclOf[res]) {
        hard("S2", `${b.id} resGate.res="${res}" 在 DATA_STATES（含通用声明块）里都没有被声明过（res 与 stack 都没有）⇒ Mech.stackLive 返回 null ⇒ 条目**恒不生效**`);
      } else if (_subj && !_genDeclOf[res] && _declOf[res].indexOf(canonKey(_subj)) < 0) {
        hard("S2", `${b.id} resGate 的主语「${canonKey(_subj)}」没有声明状态 "${res}"（声明者只有 ${_declOf[res].join("/")}）⇒ 该角色恒不生效`);
      }
    }
  }
}
// ============================================================
// ★ v481（112 号 **D276 / D288**）：**通用声明块 `DATA_STATES_GENERIC`** 的四条硬契约
// ------------------------------------------------------------
// 为什么必须有（D249/D252/D267/D287 同族：「写了会静默失效」的形状，常规闸全绿）：
//   ① 通用块是**按受益者实例化**的，实例化条件写错 ⇒ 一个受益者都不会被实例化，而**没有任何报错**；
//   ② `stack.*.buff[].id` 忘了 `{chr}` ⇒ 同队两人共用一份窗、互相刷新（v473 D265 实测 +539）；
//   ③ 规则里把套装门写死成某个实名 ⇒ 名单外角色永远拿不到门 = 结构性 0（正是本批要根治的 D276）；
//   ④ 门条目与块脱节（有门没块 / 有块没门）⇒ 前者是死数据、后者是恒 false。
// 四条都判 H（硬错误），并且**反向自证都实测过会红**（见 v481 报告 §5）。
// ============================================================
{
  const GEN = W.DATA_STATES_GENERIC || [];
  if (GEN.length) {
    const genIds = new Set();
    for (const g of GEN) {
      const gid = String((g && g.id) || "");
      const gtag = `DATA_STATES_GENERIC["${gid || "?"}"]`;
      // ① 块身份：id 必填、唯一
      if (!gid) hard("S2", `DATA_STATES_GENERIC 里有一块缺 id（诊断、genOf() 与断言取证都靠它）`);
      else if (genIds.has(gid)) hard("S2", `DATA_STATES_GENERIC 的 id "${gid}" 重复`);
      else genIds.add(gid);
      // ①' 实例化条件：whenSet 必须是套装 id（写错 ⇒ 永不实例化 ⇒ 整块静默 0）
      if (g.whenSet != null && !setIds.has(String(g.whenSet))) {
        hard("S2", `${gtag}.whenSet="${g.whenSet}" 不在 DATA_ECHOES（套装 id 唯一来源）⇒ 没有任何受益者会被实例化，整块静默失效`);
      }
      // ② stack 的每层 buff id 必须带 `{chr}` 模板（否则多名受益者共用一份窗、互相刷新，D265）
      for (const [rid, rr] of Object.entries(g.res || {})) {
        if (rr.targetScoped !== undefined && typeof rr.targetScoped !== "boolean") hard("S2", `${gtag}.res.${rid} targetScoped 必须是布尔值`);
        if (rr.targetScoped && g.stack && g.stack[rid]) hard("S2", `${gtag}.res.${rid} 不能同时 targetScoped 与 stack（层数计时簿记尚未按目标分箱）`);
      }
      for (const sid of Object.keys(g.stack || {})) {
        for (const [bi, bf] of ((g.stack[sid] || {}).buff || []).entries()) {
          const bid = String((bf && bf.id) == null ? "" : bf.id);
          if (bid.indexOf("{chr}") < 0) {
            hard("S2", `${gtag}.stack.${sid}.buff[${bi}].id="${bid}" 没有 \`{chr}\` 模板 —— 通用块的实例 id 会全库共用一份窗`
              + `（同队两人穿同一套时互相刷新窗口，26 号 §4.76 D265 实测 +539.245366883）`);
          }
        }
      }
      // ③ 规则里不许写死实名套装门（`hasBuff('<套装>_own_<角色>')`）—— 必须拼 `selfCN`
      for (const [i, rule] of (g.rules || []).entries()) {
        const strs = [rule.if, rule.set && JSON.stringify(rule.set), ..._buffStrs(rule)].filter((x) => typeof x === "string");
        for (const s of strs) {
          for (const m of s.matchAll(/hasBuff\(\s*['"]([^'"{]+)['"]\s*\)/g)) {
            const lit = m[1];
            hard("S2", `${gtag}.rules[${i}] 把套装门写死成 hasBuff('${lit}') —— 通用块只能拼 \`selfCN\`（`
              + `hasBuff('<套装>_own_' + selfCN)），写死实名 ⇒ 名单外角色永远拿不到门 = 结构性 0（D276）`);
          }
        }
      }
      // ④ 门条目 ↔ 块：两种合法形状（v482 收窄，见下），两种错法都判 H。
      //   · **有门**（`chr:"*"` + `wear:true` + `zone:"utility"` + id 带 `{chr}` + `fromSet=whenSet`）⇒
      //     块内规则**必须真的引用**它（`hasBuff('<whenSet>_own_' + selfCN)`），否则门是死数据。
      //   · **无门**（v482 新增的合法形状，第一个用户 = `xlls_p5`）⇒ 块内规则**一处都不许引用**
      //     `<whenSet>_own_` 门；此时「谁来实例化」完全由 `whenSet` 决定（判据唯一出处
      //     `Engine.Buff.wearsSet`），规则不需要声明侧门 —— 写门却没有条目反而是**恒 false**（D249 形状）。
      //   ⚠ 为什么允许无门：`xlls` 的【落雪】只能靠规则（`effectNotice` 拿状态）获得，语义上没有任何
      //     「声明侧套装门」要读；而补一条 utility 门条目会把它加进每个穿戴者的 `buffIds` ⇒ 既有卡
      //     账本漂移、等价重构证明直接失效（v482 报告 §2.3）。两半仍然都有牙：
      //     「引用了门却没条目」与「有条目却没人引用」各判一条 H（反向实测见 C517 / v482 报告 §5）。
      if (g.whenSet) {
        const gate = BUFFS.filter((b) => b && b.chr === "*" && b.wear === true && b.zone === "utility"
          && b.fromSet === String(g.whenSet) && String(b.id || "").indexOf("{chr}") >= 0);
        const conv = String(g.whenSet) + "_own_";
        const refdAny = (g.rules || []).some((r) => [r.if, ..._buffStrs(r)]
          .some((s) => typeof s === "string"
            && (s.indexOf(conv + "' + selfCN") >= 0 || s.indexOf(conv + '" + selfCN') >= 0)));
        if (!gate.length && refdAny) {
          hard("S2", `${gtag} 的规则引用了 \`hasBuff('${conv}…' + selfCN)\`，但没有对应的**通用套装门**静态条目`
            + `（要 chr:"*" + wear:true + zone:"utility" + id 带 {chr}）⇒ 声明侧 hasBuff 恒 false，通用块等于没接`);
        } else if (gate.length && !refdAny) {
          const gatePrefix = String(gate[0].id).split("{chr}")[0];
          hard("S2", `${gtag} 的规则里没有任何 \`hasBuff('${gatePrefix}' + selfCN)\` —— 门条目 ${gate[0].id} 成了死数据`
            + `（通用块的层数会在没人穿这套时也照叠，或规则永远拿不到门）`);
        }
      }
      // ⑤ ★ v484（112 号 J-43）：**通用块的 `seq`（去重名单）**两条硬契约 ——
      //   `_defWithGen` 从 v484 起按名合并 `seq`（与 `res`/`stack` 同一套语义：角色自己的优先）。
      //   在这之前，通用块里写 `seq` 会被**静默丢掉**：`_seqOf(st)` 只认 `st.def.seq` ⇒ `seq.count(code)`
      //   恒 0 ⇒ 去重恒失效（每次都算「第一次」，新造虚高），且 `max` 退回默认 4 —— 不报错、不告警。
      //   与 D249/D252/D267/D287/D292/D298 同族 ⇒ 两半各判一条 H：
      //     · **声明了却没有规则引用** ⇒ 死数据（看起来「去重已接」，其实没有任何读点）；
      //     · **规则 push / clear / 读了一个本块没声明的名单** ⇒ `_seqOf` 里没有那张名单 ⇒ `count` 恒 0。
      {
        const seqNames = Object.keys(g.seq || {});
        const seqUses = [];                       // [名单名, 出处]
        for (const [i, rule] of (g.rules || []).entries()) {
          const where = `${gtag}.rules[${i}]`;
          if (rule.seqPush && rule.seqPush.list) seqUses.push([String(rule.seqPush.list), `${where}.seqPush.list`]);
          for (const nm of (Array.isArray(rule.seqClear) ? rule.seqClear : [])) seqUses.push([String(nm), `${where}.seqClear`]);
          // ★ K1：`seqConvert` 也算一次「引用」（否则只被 convert 的名单会被判成死数据）
          for (const sp of (Array.isArray(rule.seqConvert) ? rule.seqConvert : (rule.seqConvert ? [rule.seqConvert] : []))) {
            if (sp && sp.list) seqUses.push([String(sp.list), `${where}.seqConvert.list`]);
          }
          const strs = [rule.if, rule.set && JSON.stringify(rule.set), rule.gain && JSON.stringify(rule.gain), ..._buffStrs(rule)]
            .filter((x) => typeof x === "string");
          for (const s of strs) {
            // 只认「点名到具体名单」的写法（`seq.<名单>.count(...)` / `seq.<名单>.n`）——
            // 短名（`seq.n` / `seq.count(x)` = 第一张名单）不在这里判，它是合法的既有写法。
            for (const m of s.matchAll(/seq\.([A-Za-z0-9_\u4e00-\u9fa5]+)\./g)) seqUses.push([m[1], where + " 表达式"]);
          }
        }
        for (const [nm, where] of seqUses) {
          if (seqNames.indexOf(nm) < 0) {
            hard("S2", `${where} 用了 \`seq.${nm}\`，但本块的 \`seq\` 里没有声明这张名单 —— `
              + `\`_seqOf(st)\` 只按 \`st.def.seq\` 的键建视图 ⇒ \`seq.${nm}.count(...)\` 恒 0、`
              + `\`seqPush\` 的 max 退回默认 4（去重恒失效且不报错，D249 同族）`);
          }
        }
        for (const nm of seqNames) {
          if (!seqUses.some((u) => u[0] === nm)) {
            hard("S2", `${gtag}.seq["${nm}"] 在块内**没有任何规则引用**（if 表达式 / seqPush.list / seqConvert / seqClear）`
              + `⇒ 死数据：看上去「去重已接」，实际没有读点（v484 之前 \`_defWithGen\` 连合并都没有，形状更难发现）`);
          }
        }
      }
    }
  }
}

// 声明层引用
for (const chr of Object.keys(STATES)) {
  if (chr.startsWith("_")) continue;              // _meta 等元信息块
  if (!CHARS.has(chr)) hard("S2", `DATA_STATES 里的「${chr}」不是 DATA_CHAR_DB 的角色名`);
  const st = STATES[chr] || {};
  for (const [rid, r] of Object.entries(st.res || {})) {
    if (r.targetScoped !== undefined && typeof r.targetScoped !== "boolean") hard("S2", `DATA_STATES.${chr}.res.${rid} targetScoped 必须是布尔值`);
    if (r.targetScoped && st.stack && st.stack[rid]) hard("S2", `DATA_STATES.${chr}.res.${rid} 不能同时 targetScoped 与 stack（层数计时簿记 st.stk 尚未按目标分箱）`);
    if (r.flag) continue;                                  // 标志位不需要 max
    // ★ v378 B6：max 允许写表达式（如赞妮【焰光】100/150 随灼焰形态变）——
    //   字符串时只校验「不是空的」，数字时仍要求 > 0。
    if (typeof r.max === "string") {
      if (!r.max.trim()) hard("S2", `DATA_STATES.${chr}.res.${rid} max 表达式为空`);
    } else if (!isNum(r.max) || r.max <= 0) hard("S2", `DATA_STATES.${chr}.res.${rid} 缺 max 或 max<=0`);
    if (r.chainMin !== undefined && !(r.chainMin >= 0 && r.chainMin <= 6)) hard("S2", `DATA_STATES.${chr}.res.${rid} chainMin 越界`);
    // ★ critical-resource-fix（2026-12-10 · 0 链门批）：资源声明层的两个门 + 倍率池标记
    //   ① `onlyMode` = 该资源只在某个【共鸣模态】下存在（非该模态 ⇒ 初值 0、任何写入夹 0，引擎 `_resLocked` 唯一判据；
    //      第一个用户 = 心【霆心域】「心切换模态时移除霆心域」）。写成非字符串 / 空串 = 门永远打不开（静默全 0）。
    //   ② `skillPool:true` = 这条资源是**技能倍率池**（`sd.resName` 与它的 `label` 同名时，引擎读它当 `resLayers`；
    //      第一个用户 = 绯雪【锻雪·归刃】）。没有 label 就永远匹配不上（写进去没人读）。
    if (r.onlyMode !== undefined) {
      if (typeof r.onlyMode !== "string" || !r.onlyMode.trim()) hard("S2", `DATA_STATES.${chr}.res.${rid} onlyMode 必须是非空字符串（模态名）`);
    }
    if (r.skillPool !== undefined) {
      if (typeof r.skillPool !== "boolean") hard("S2", `DATA_STATES.${chr}.res.${rid} skillPool 必须是布尔值`);
      if (r.skillPool && !String(r.label || "").trim()) hard("S2", `DATA_STATES.${chr}.res.${rid} 标了 skillPool 却没有 label —— 引擎按 label 与技能 resName 匹配，永远匹配不上`);
      if (r.skillPool && r.flag) hard("S2", `DATA_STATES.${chr}.res.${rid} 不能同时 skillPool 与 flag（倍率池必须是数值资源）`);
    }
  }
  // v362：chainRefs = 「链条目全落在静态 BUFFS 上」的角色（如炽霞）的契约，条目必须存在且岗位一致。
  //   改数据没同步声明 → 这里直接挂（与引擎侧 Mech.audit() / C179 同一套判据）。
  //   ★ v378 B6：chr 比对走 canonKey（BUFFS 里 10 个角色用拼音键 zan/fei/…，声明用中文名）
  for (const ref of (st.chainRefs || [])) {
    const b = BUFFS.find(x => x.id === ref.buff);
    const tag = `DATA_STATES.${chr}.chainRefs(C${ref.chain} → ${ref.buff})`;
    if (!b) { hard("S2", `${tag} 指向不存在的条目`); continue; }
    if (canonKey(b.chr) !== canonKey(chr)) hard("S2", `${tag} 条目的 chr=${b.chr}`);
    if (Number(b.chain) !== Number(ref.chain)) hard("S2", `${tag} 条目 chain=${b.chain}`);
    if (ref.zone && b.zone !== ref.zone) hard("S2", `${tag} 条目 zone=${b.zone}（声明 ${ref.zone}）`);
    if (ref.value != null && Math.abs(Number(b.value) - Number(ref.value)) > 1e-12) hard("S2", `${tag} 条目 value=${b.value}（声明 ${ref.value}）`);
    if (!!b.needFlag !== !!ref.needFlag) hard("S2", `${tag} 条目 needFlag=${!!b.needFlag}（声明 ${!!ref.needFlag}）`);
  }
  for (const [i, rule] of (st.rules || []).entries()) {
    if (rule.phase && !PHASES.includes(rule.phase)) hard("S2", `DATA_STATES.${chr}.rules[${i}] phase="${rule.phase}" 非法`);
    // ★ v412 迁移批 3d（26 号 §4.21 D78）：「引爆」事件与「效应结算之后」档的两条引用契约
    //   ① `when.burst` 只有在 `phase:"afterEffects"` 才拿得到引爆清单（别的档 burstNames 是 undefined
    //      → `_match` 直接 false），写错档位 = 永不触发却看不出问题；
    //   ② 效应名必须来自 `data\枚举-效应.js`（写错 = 永不触发）。
    if (rule.when && rule.when.burst != null) {
      const _tagB = `DATA_STATES.${chr}.rules[${i}]`;
      if (rule.phase !== "afterEffects") {
        hard("S2", `${_tagB} when.burst 只能写在 phase:"afterEffects"（「引爆」是效应结算的产物，别的档拿不到 → 永不触发）`);
      }
      for (const _bx of (Array.isArray(rule.when.burst) ? rule.when.burst : [rule.when.burst])) {
        if (!EFFECTS.includes(String(_bx))) {
          hard("S2", `${_tagB} when.burst="${_bx}" 不是枚举里的效应名（可用：${EFFECTS.join(" / ")}；写错 = 永不触发）`);
        }
      }
    }
    // `when.appliedAuto` 只是给 `when.applied` 多算两项（模式自动附加的偏移）—— 单独写等于没写
    if (rule.when && rule.when.appliedAuto && !rule.when.applied) {
      hard("S2", `DATA_STATES.${chr}.rules[${i}] 写了 when.appliedAuto 却没有 when.applied（前者只给后者加两项）`);
    }
    for (const s of (rule.append ? [rule.append.skill] : [])) {
      if (s && !codesOf(chr).includes(s)) hard("S2", `DATA_STATES.${chr}.rules[${i}] append.skill="${s}" 不存在`);
    }
    for (const c of (rule.when && rule.when.skills) || []) {
      if (!isLiveCode(chr, c)) hard("S2", `DATA_STATES.${chr}.rules[${i}] when.skills 含不存在的 "${c}"`);
    }
    // ★ v400（校验盲区 1）：**单数 `when.skill` 也要查** —— 70 号 §5.3 的漏洞就是这里：
    //   仇远 C6 写成 `when:{skill:"变1"}`，而他技能库里根本没有 `变1`（他的变奏是 z31），
    //   S2 当时只查 `when.skills` 数组与 `append.skill`，于是「声明看着齐全、其实永不触发」被放行。
    //   登记办法（不改数字、但要让缺陷可见）：在该条规则上写 `deadRef:"<那个不存在的 code>"` + `deadWhy:"<原因/报告号>"`。
    //   双向断言：① 写了 when.skill 却查不到、又没登记 → 硬错误；
    //            ② 登记了 deadRef 但那个 code **现在存在了**（或 deadRef 与 when.skill 不一致）→ 也是硬错误（登记过期）。
    const _ws = rule.when && rule.when.skill;
    if (_ws != null && String(_ws) && codesOf(chr).length) {
      const wsStr = String(_ws);
      const exists = isLiveCode(chr, wsStr);
      const reg = rule.deadRef;
      if (reg != null) {
        if (String(reg) !== wsStr) hard("S2", `DATA_STATES.${chr}.rules[${i}] deadRef="${reg}" 与 when.skill="${wsStr}" 不一致`);
        if (exists) hard("S2", `DATA_STATES.${chr}.rules[${i}] 登记了 deadRef="${reg}"，但该 code 在技能库里**存在**了（登记已过期，请删掉）`);
        if (!rule.deadWhy) warn("S2", `DATA_STATES.${chr}.rules[${i}] deadRef 缺 deadWhy（要写清为什么明知不触发还留着，并给出处置批次）`);
      } else if (!exists) {
        hard("S2", `DATA_STATES.${chr}.rules[${i}] when.skill="${wsStr}" 不在 ${chr} 的技能库里（永不触发的死引用；`
          + `确认是照抄旧实现且本批不改数字的，请补 deadRef/deadWhy 显式登记）`);
      }
    }
    for (const e of (rule.emit || [])) {
      if (e.target != null) hard("S2", `DATA_STATES.${chr}.rules[${i}] emit.target 不支持（append 局部 buff 没有目标上下文）`);
      for (const c of (e.onlySkills || [])) {
        if (!codesOf(chr).includes(c)) hard("S2", `DATA_STATES.${chr}.rules[${i}] emit.onlySkills 含不存在的 "${c}"`);
      }
      // ★ v400：emit 造出的条目会进「本次命中的生效表」→ 只能落在 buff 词表里（不是旁路乘区）
      if (e.zone && !ZONES_BUFF.includes(e.zone)) {
        hard("S2", `DATA_STATES.${chr}.rules[${i}] emit.zone="${e.zone}" 不在 buff 乘区词表（data\\枚举-乘区.js → buffOnly/add）`);
      }
      if (!e.why) warn("S2", `DATA_STATES.${chr}.rules[${i}] emit 缺 why（写不出原文依据）`);
    }
    // ★ v400：声明里的 `buff` 一律写进生效 buff 表 → zone 必须落在「buff ∪ 旁路」里（= 静态 BUFFS 同一套词表）
    for (const [bi, bf] of (rule.buff || []).entries()) {
      if (bf.off) {
        if (bf.target != null) hard("S2", `DATA_STATES.${chr}.rules[${i}].buff[${bi}].target 不能与 off:true 同用（撤销只按 id，不读目标）`);
        continue;                       // off:true 只是撤销，不需要 zone
      }
      if (bf.target != null) {
        const _tagT = `DATA_STATES.${chr}.rules[${i}].buff[${bi}].target`;
        if (typeof bf.target !== "string") hard("S2", `${_tagT} 必须是字符串（目标名或 {evTarget} 模板）`);
        if (bf.target === "") hard("S2", `${_tagT} 不能是空串（空串会绕过目标过滤）`);
        if (bf.from) hard("S2", `${_tagT} 不能与 from 同用（from 拷贝静态条目，不透传 target）`);
        for (const im of String(bf.target).matchAll(/\{([^}]+)\}/g)) {
          if (ID_TPL_VARS.indexOf(im[1].trim()) < 0) hard("S2", `${_tagT} 模板变量 "${im[1]}" 不在白名单`);
        }
        if (/\bevTarget\b/.test(String(bf.target)) && rule.on !== "hit" && rule.on !== "lockOn") {
          hard("S2", `${_tagT} 用了 {evTarget}，但 on:"${rule.on}" 档没有可靠目标上下文（只许 hit 或 lockOn）`);
        }
      }
      if (bf.from) {
        // ★ v402 迁移批 2-5（72 号 §2.1 的盲区）：`buff[].from` 必须指向**静态 BUFFS 里真的存在**的条目。
        //   引擎 `_writeBuffs` 的写法是 `const src = ALL.filter(...)[0]; if (!src) continue;` ——
        //   即「指向已删条目」是**静默跳过**：声明看着有、效果等于不写、没有任何报错。
        //   实际案例：`DATA_STATES.莫宁` 的两条「进广域」规则里 `from:"mo_r1_crit/cdm/fix"`，
        //   而那三条静态条目 v366 已按原文删除 → 一直是空写（72 号 §2.1 登记、v402 修）。
        //   处置办法与单数 `when.skill` 同一套：要么改对/删掉，要么 `fromDeadRef` + `fromDeadWhy` 显式登记
        //   （双向断言：登记了却真的存在 → 也是硬错误，防登记过期）。
        const _fid = String(bf.from);
        const _found = BUFFS.some(x => x.id === bf.from);
        const _freg = bf.fromDeadRef;
        const tag = `DATA_STATES.${chr}.rules[${i}].buff[${bi}].from="${_fid}"`;
        if (_freg != null) {
          if (String(_freg) !== _fid) hard("S2", `${tag} fromDeadRef="${_freg}" 与 from 不一致`);
          if (_found) hard("S2", `${tag} 登记了 fromDeadRef，但该条目**存在**了（登记已过期，请删掉）`);
          if (!bf.fromDeadWhy) warn("S2", `${tag} fromDeadRef 缺 fromDeadWhy（写清为什么明知不生效还留着）`);
        } else if (!_found) {
          hard("S2", `${tag} 指向不存在的静态 BUFFS 条目（引擎会静默跳过 = 声明写了等于没写；`
            + `改对或删掉，确认要留的请补 fromDeadRef/fromDeadWhy 登记）`);
        }
        continue;                      // from 拷贝静态条目，zone 由原条目决定
      }
      if (!bf.zone) hard("S2", `DATA_STATES.${chr}.rules[${i}] buff 缺 zone`);
      else if (!ZONES_ALL.includes(bf.zone)) hard("S2", `DATA_STATES.${chr}.rules[${i}] buff.zone="${bf.zone}" 不在乘区词表（会静默不生效）`);
    }
  }
}
// ---------------------------------------------------------------- S5b rule 字段 × 档位（字段写在该档「没人读」的地方）
// ★ v460（26 号 §4.63 D220）：`rule.icd` 曾经只在 preAny / beforeHit / settle / after / afterEffects /
//   enter 六档生效，写在**普通 pre 档**（`Mech.pre`）里是**静默失效** —— v459 穗穗【近水纳天光】
//   把 `icd:25` 写在普通 pre 规则上，e11(t=7)/变1(t=9) 两击都吃满，整轴 +117.67% 与「不排 ICD 的裸上界」逐位相同。
//   这类缺陷的形状是「某个字段只在某些档被读」，所以判据做成**矩阵**（`_scripts\phase-fields.mjs`，
//   与 test-engine C485 共用同一份表 —— D173 判据只有一份）。
//   本档硬错误 = 「该字段写在这一档，引擎循环体（含 _steps/_writeBuffs/_writeDo）一个字节都不读」⇒ 必然算错。
//   已知例外（登记 ≠ 消音）在 phase-fields.mjs 的 PHASE_FIELD_EXEMPT 里，由 C485 双向守（表外新增/表里发霉都判红）。
//   ★ v461（26 号 §4.64 D223 / 112 号 J-23）：`Mech.manual` 已补 `if` / `gate` 判据 ⇒ `PHASE_READS["manual/pre"]`
//   同步加上这两个字段、`PHASE_FIELD_EXEMPT` 清空（唯一那条弗洛洛登记属「修好了的发霉」）。
//   本段**不需要改代码**就自动覆盖新格：它读的是同一份表（D173），改表 = S5 立刻认 new 格。
try {
  const { scanPhaseFields, PHASE_FIELD_EXEMPT } = await import("./phase-fields.mjs");
  const { violations, unknownBuckets } = scanPhaseFields(STATES, PHASE_FIELD_EXEMPT);
  for (const v of violations) {
    hard("S5", `DATA_STATES.${v.chr}.rules[${v.idx}] 的 \`${v.field}\` 写在「${v.bucket}」档 —— 该档循环体不读这个字段（`
      + `写了不报错不警告，算出来必然是错的）。改到真正读它的档位，或补引擎分支（见 _work\\v460-引擎icd缺口与支持矩阵.md）`);
  }
  for (const u of unknownBuckets) {
    hard("S5", `DATA_STATES.${u.chr}.rules[${u.idx}] 落在「${u.bucket}」档 —— phase-fields.mjs 的 PHASE_READS 里没有这一档`
      + `（新增引擎档位时必须同步登记支持矩阵，否则它的字段契约无人守）`);
  }
} catch (e) {
  warn("S5", `「字段 × 档位」矩阵无法执行：${e.message}`);
}
// ---------------------------------------------------------------- S5c 事件种类 × 引擎派发点（v489 装牙）
// ★ v489（112 号 J-2；经理裁决 A）：两个**新事件种类** `on:"shieldSelf"` / `on:"shieldTeam"`。
//   这一段的判据是「**声明用了这种 on，引擎里就必须真有派发点**」——反过来也守：
//   引擎里有派发点、数据里一条都没用 ⇒ 只是**告警**（可能是过渡态，不判红）。
//   为什么必须单写一段：S5b 只保证「字段落在该档读的格子里」，它**不保证这一档真的被调用**——
//   一个从未被调用的循环体，字段契约再整齐也全是死字段（v489 之前的形状就是「on 值未知 ⇒ 该规则被所有档跳过」，
//   而旧闸一声不响）。这也是「死字段常规闸全绿」的第 9 种形状（D249 家族）。
try {
  const engSrc2 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  const SHIELD_KINDS = ["shieldSelf", "shieldTeam"];
  const usedKinds = [];
  const scanRules = (label, rules) => {
    for (let i = 0; i < (rules || []).length; i++) {
      const on = String(rules[i] && rules[i].on == null ? "" : rules[i].on);
      if (SHIELD_KINDS.indexOf(on) >= 0) usedKinds.push(label + ".rules[" + i + "]");
    }
  };
  for (const chr of Object.keys(STATES)) scanRules("DATA_STATES." + chr, STATES[chr].rules);
  for (const g of (W.DATA_STATES_GENERIC || [])) scanRules('DATA_STATES_GENERIC["' + g.id + '"]', g.rules);
  // 引擎侧的三处证据：函数体 / 模块导出 / 唯一调用点（少一处就是「声明有、没人派发」）
  const hasFn = /function\s+onShield\s*\(/.test(engSrc2);
  const hasExp = /onShield\s*:\s*onShield/.test(engSrc2);
  const hasCall = /Mech\.onShield\s*\(/.test(engSrc2);
  const hasMark = /_shEvRecv\s*=/.test(engSrc2);
  if (usedKinds.length && !(hasFn && hasExp && hasCall && hasMark)) {
    hard("S5", `${usedKinds.length} 条规则用了 on:"shieldSelf"/"shieldTeam"（${usedKinds.slice(0, 3).join("、")}…），`
      + `但引擎里缺派发点（function onShield=${hasFn} / 导出=${hasExp} / 调用=${hasCall} / 收盾标记=${hasMark}）`
      + `—— 这种规则会被**所有档位**跳过，写了等于没写`);
  }
  // 反向：引擎有派发点、数据里 0 条使用 ⇒ 告警（不是硬错误：允许「引擎先具备、数据后接」）
  for (const k of SHIELD_KINDS) {
    const inHtml = new RegExp('"' + k + '"').test(engSrc2);
    if (inHtml && !usedKinds.some((u) => u)) {
      warn("S5", `引擎里有 "${k}" 派发点，但 DATA_STATES / 通用块里一条规则都没用（确认不是拼错 on 值）`);
      break;
    }
  }
} catch (e) {
  warn("S5", `「事件种类 × 派发点」核对无法执行：${e.message}`);
}
// ---------------------------------------------------------------- S5c-1b 效应侧两档事件源（parallel/ssrest · C690）
//   两个新档 `on:"effectDamage"`（造成对应异常效应伤害后）/ `on:"effectConsume"`（消耗效应层数后）——
//   派发器 `Mech.effectDamage` / `Mech.effectConsume`，唯一调用点 = `runSimulation` 里
//   `Mech.afterEffects` 之后（`Mech.effectDamage(` / `Mech.effectConsume(` 的调用点）。
//   本段判据（与 S5c 同形，两个方向都守）：
//     ① 数据里用了这两种 `on` ⇒ 引擎必须**五件齐全**：函数定义 / 导出 / 调用点 / 账本写入口 / 清零口。
//        少任何一件 = 「声明有、没人派发」或「派发了但账永远是上一拍的」⇒ 规则永不触发/静默错。
//     ② `when.effect` 只能是**异常效应名**（`DATA_EFFECT_MECH` 的键 ∪ `霜冻效应`）**或** `电磁爆发`
//        （【电磁爆发】是二级状态，原文「消耗目标【异常效应】或【电磁爆发】层数」点名了它）——
//        拼错（「霜冻」/「光噪」）不会报错，只会永远不匹配 ⇒ 死规则。
//     ③ 引擎有派发器、数据 0 条使用 ⇒ 告警（允许「引擎先具备、数据后接」，同 S5c 口径）。
try {
  const engSrc4 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  const EFF_KINDS = ["effectDamage", "effectConsume"];
  const effWiring = {
    fn: /function\s+effectDamage\s*\(/.test(engSrc4) && /function\s+effectConsume\s*\(/.test(engSrc4),
    exp: /effectDamage\s*:\s*effectDamage/.test(engSrc4) && /effectConsume\s*:\s*effectConsume/.test(engSrc4),
    call: /Mech\.effectDamage\s*\(/.test(engSrc4) && /Mech\.effectConsume\s*\(/.test(engSrc4),
    note: /noteEffDamage\s*:\s*_noteEffDamage/.test(engSrc4) && /noteEffConsume\s*:\s*_noteEffConsume/.test(engSrc4),
    clear: /effEventClear\s*:\s*function/.test(engSrc4),
  };
  // 合法效应名 = `DATA_EFFECT_MECH` 的全部键（光噪/风蚀/聚爆/虚湮/霜渐/霜冻/电磁）∪ `电磁爆发`
  //   ⚠ 不能用 `EFM_NAMES`（那是「机制表里不在 DATA_EFFECTS 里的」= 只有霜冻效应），见 S0 上方注释。
  const EFF_OK_NAMES = new Set([...Object.keys(W.DATA_EFFECT_MECH || {}), "电磁爆发"]);
  const usedEffKinds = [];
  const scanEff = (label, rules) => {
    for (let i = 0; i < (rules || []).length; i++) {
      const rule = rules[i] || {};
      const on = String(rule.on == null ? "" : rule.on);
      if (EFF_KINDS.indexOf(on) < 0) continue;
      usedEffKinds.push(label + ".rules[" + i + "]:on=" + on);
      const want = rule.when && rule.when.effect;
      if (want == null) continue;
      const list = Array.isArray(want) ? want : [want];
      for (const nm of list) {
        if (!EFF_OK_NAMES.has(String(nm))) {
          hard("S5", `${label}.rules[${i}] on:"${on}" 的 when.effect="${nm}" 不是异常效应名`
            + `（可用：${[...EFF_OK_NAMES].join(" / ")}）—— 拼错/写别的效应名 = 这条规则永远不匹配（死规则）`);
        }
      }
    }
  };
  for (const chr of Object.keys(STATES)) scanEff("DATA_STATES." + chr, STATES[chr].rules);
  for (const g of (W.DATA_STATES_GENERIC || [])) scanEff('DATA_STATES_GENERIC["' + g.id + '"]', g.rules);
  if (usedEffKinds.length && !(effWiring.fn && effWiring.exp && effWiring.call && effWiring.note && effWiring.clear)) {
    hard("S5", `${usedEffKinds.length} 条规则用了 on:"effectDamage"/"effectConsume"（${usedEffKinds.slice(0, 3).join("、")}…），`
      + `但引擎接线不全：定义=${effWiring.fn} / 导出=${effWiring.exp} / 调用点=${effWiring.call} / 账本写入口=${effWiring.note} / 清零口=${effWiring.clear}`
      + `—— 这类规则会被所有档位跳过，或读到上一拍的账（静默算错）`);
  }
  if (!usedEffKinds.length) {
    for (const k of EFF_KINDS) {
      if (new RegExp('on\\s*!==\\s*"' + k + '"').test(engSrc4)) {
        warn("S5", `引擎里有 "${k}" 派发档，但 DATA_STATES / 通用块里一条规则都没用（确认不是拼错 on 值）`);
        break;
      }
    }
  }
} catch (e) {
  warn("S5", `「效应侧两档事件源」核对无法执行：${e.message}`);
}
// ---------------------------------------------------------------- S5c-2 轴级非伤害事件契约（lane-ev1 · EV-1）
//   契约（EV2 同一份行形状）：轴行 `{t, chr, event, mode?, target?, hpAfter?, note?}` —— **没有 skill**：
//     不产生命中、不显示伤害、不吃「资源自动消耗」、不进伤害账本，只派发 `on:"<事件类型>"` 规则；
//     派发点 `Mech.eventStep`，调用点 = `runSimulation` 每刻最先（同刻早于该刻任何命中），同刻按轴序。
//   为什么必须硬校验（每条都是「写了等于没写 / 静默算错」的形态）：
//   ① 事件类型拼错 ⇒ 派发器整条拒收（只记 `__EV_MISS`）⇒ 数据里那条规则**永不触发**；
//     ② 事件行带 `skill` ⇒ 该行已被摘出 `_axisPlay`，这个技能**不会命中**（以为多打一下，实际少打）；
//     ③ `modeSwitch` 缺 `mode` ⇒ 切到空模态，规则里 `mode === '…'` 全 false；
//     ④ 引擎缺四件中的任一件（派发器 / 导出 / 唯一调用点 / 事件行摘除点）⇒ 「声明有、没人派发」；
//     ⑤ `stack.<id>.mode` 拼错 ⇒ 切模态永远清不到层（死字段，D249 家族）；
//     ⑥ ★ C681：`switchTarget` 缺 `target` ⇒ 引擎按「切到当前目标」判 `same`，**一个字都不切**
//        （看着像转火、其实没转）—— 写了等于没写。
try {
  const engSrc3 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  //   ★ parallel/event-dodge-success（C830）：**第八个类型 `dodgeSuccess` 只在规则侧合法** —— 它没有轴行
  //     （引擎在「闪避反击」施放时自动 emit），所以「轴行 event 白名单」仍是七个，而「规则 on 白名单」是八个。
  //     两个名单分开写：轴行写 `event:"dodgeSuccess"` 会被下面单独一句判红（不是静默忽略）。
  const AXIS_EV_KINDS = ["damaged", "revive", "fieldEnter", "modeSwitch", "lockOn", "switchTarget", "down"];
  const EV_KINDS = AXIS_EV_KINDS.concat(["dodgeSuccess"]);
  const EV_KEYS = ["t", "chr", "event", "mode", "target", "hpAfter", "note"];
  // ---- ① 引擎侧：类型表 + 四件接线（逐类型各查一遍，缺一个就判红）----
  const mKinds = /const\s+EVENT_KINDS\s*=\s*\{([^}]*)\}/.exec(engSrc3);
  const engineKinds = mKinds ? (mKinds[1].match(/[A-Za-z]+/g) || []) : [];
  const evWiring = {
    fn: /function\s+eventStep\s*\(/.test(engSrc3),
    exp: /eventStep\s*:\s*eventStep/.test(engSrc3),
    call: /Mech\.eventStep\s*\(/.test(engSrc3),
    cut: /_eventRows\s*=\s*axis\.filter/.test(engSrc3) && /String\(e\.event \|\| ""\) !== ""/.test(engSrc3),
    order: /_evRows\[_evIdx\+\+\]/.test(engSrc3) && /modeTLCursor\(_et\)/.test(engSrc3),
  };
  for (const k of EV_KINDS) {
    if (engineKinds.indexOf(k) < 0) {
      hard("S5", `事件类型 "${k}" 在引擎的 EVENT_KINDS 表里没有派发点 —— 数据里写 event:"${k}" 会被拒收（只记 __EV_MISS），`
        + `对应的 on:"${k}" 规则永不触发`);
    }
  }
  // ---- ② 数据侧：所有能落轴行的地方（预设轴 / 方案轴）逐行查 ----
  const axisSets = [];
  const PA = W.DATA_PRESET_AXES || {};
  for (const k of Object.keys(PA)) axisSets.push(["DATA_PRESET_AXES." + k, PA[k]]);
  for (const pi of (W.DATA_PLANS || []).entries()) {
    const p = pi[1];
    if (p && Array.isArray(p.axis)) axisSets.push(["DATA_PLANS[" + pi[0] + "].axis", p.axis]);
  }
  let evRowCount = 0;
  for (const set of axisSets) {
    const rows = set[1];
    for (let ri = 0; ri < (rows || []).length; ri++) {
      const r = rows[ri];
      if (!r || r.event == null || r.event === "") continue;
      evRowCount++;
      const tag = `${set[0]}[${ri}]`;
      const kind = String(r.event);
      // ★ parallel/event-dodge-success（C830）：`dodgeSuccess` **不是轴行事件** —— 它由引擎在「闪避反击」
      //   施放时自动 emit（`Mech.ACTION_PRE_EVENTS`）。写成轴行 = 这行会被 `_eventRows` 摘掉、却永远没人派发
      //   （`eventStep` 认它、但轴行派发点只处理轴行里的 kind；轴行手写它等于「写了一行零效果的行」）⇒ 判红。
      if (kind === "dodgeSuccess") {
        hard("S5", `${tag} event="dodgeSuccess" 不是轴行事件 —— 它由引擎在「闪避反击」技能首个 hit 之前自动 emit`
          + `（技能侧标记 dodgeCounter / castTypes 含「闪避反击」）。轴行写它 = 零效果；要触发请检查那条闪避反击技能行的施放`);
      }
      if (AXIS_EV_KINDS.indexOf(kind) < 0) {
        hard("S5", `${tag} event="${kind}" 不在引擎轴行事件表（${AXIS_EV_KINDS.join(" / ")}）—— 派发器拒收，规则永不触发`);
      }
      for (const k of Object.keys(r)) {
        if (EV_KEYS.indexOf(k) < 0) hard("S5", `${tag} 事件行有未知字段 "${k}"（可用：${EV_KEYS.join(" / ")}）`);
      }
      if (r.skill != null && r.skill !== "") {
        hard("S5", `${tag} 事件行同时写了 skill="${r.skill}" —— 事件行没有技能（引擎已把它摘出命中/资源账），这个字段不会生效`);
      }
      if (kind === "modeSwitch" && (r.mode == null || r.mode === "")) {
        hard("S5", `${tag} modeSwitch 缺 mode（切到哪个模态；缺了规则里的 mode 判定全 false）`);
      }
      // ★ parallel/switchtarget（C681）：`switchTarget` 的 `target` 是**唯一载荷**（切到哪一只）。
      //   缺了 ⇒ 引擎把空串归一成「当前目标」⇒ `same` ⇒ 一个字都不切（看着像转火、其实没转）；
      //   写了怪物表里没有的名字 ⇒ `unknown` fail-closed（只进 `mon.events.switchMiss`，也不切）。
      //   两种形态都不报错、只让「转火」静默不发生 ⇒ 必须在静态面判红。
      if (kind === "switchTarget" && (r.target == null || String(r.target).trim() === "")) {
        hard("S5", `${tag} switchTarget 缺 target（切到哪一只：名字 / monId / 内部键 / 「怪·默认怪」别名）`
          + `—— 缺了引擎按「当前目标」判 same，什么都不切`);
      }
      if (kind === "switchTarget" && r.hpAfter != null && r.hpAfter !== "") {
        warn("S5", `${tag} switchTarget 带了 hpAfter —— HP 只由 damaged / revive 两档写，这个字段在这条事件上不生效`);
      }
      // ★ parallel/ls（C671）：`modeSwitch` 的 `mode` 必须是**该角色真有的模态** ——
      //   拼错（"霜冻" / "声核"）不会报错，只会：① 清不到旧模态的层（`stack.<id>.mode` 比的是 fromMode，
      //   拼错的 toMode 让「切走」这一半看着成立、切回来那一半又对不上）；② 之后所有 `mode === '霜渐'` /
      //   `onlyMode` 判定全 false ⇒ 该角色两条模态支线**同时静默失效**。属「写了等于没写」的典型。
      if (kind === "modeSwitch" && r.mode != null && r.mode !== "") {
        const _mo = modesOfAxisChr(r.chr);
        if (!_mo.list) {
          hard("S5", `${tag} modeSwitch 的主体「${r.chr}」没有模态体系（CHAR_MODES 里查不到）—— 这条事件不会切换任何东西`);
        } else if (_mo.list.indexOf(String(r.mode)) < 0) {
          hard("S5", `${tag} modeSwitch 的 mode="${r.mode}" 不在 ${_mo.cn} 的 CHAR_MODES（${_mo.list.join(" / ")}）`
            + `—— 拼错的模态名会让两条支线同时静默失效（清层比不到、规则判定全 false）`);
        }
      }
    }
  }
  // ---- ③ 数据侧用了哪种事件规则 ⇒ 引擎必须真的接线（v489 的 shieldSelf 同款语义）----
  const usedEvKinds = [];
  const scanEv = (label, rules) => {
    for (let i = 0; i < (rules || []).length; i++) {
      const rule = rules[i] || {};
      const on = String(rule.on == null ? "" : rule.on);
      if (EV_KINDS.indexOf(on) >= 0) usedEvKinds.push(label + ".rules[" + i + "]:on=" + on);
      // ★ parallel/evwrite（C675）：事件 write 不是「矩阵里开放就算接通」——真实 hooks 必须同批存在。
      if (EV_KINDS.indexOf(on) >= 0 && rule.write) {
        for (const k of Object.keys(rule.write)) {
          if (!["harmGauge", "harmGaugeAdd", "concerto", "targetClear"].includes(k)) {
            hard("S5", `${label}.rules[${i}] on:"${on}" 的 write.${k} 在事件档没有上下文（只支持偏谐槽/协奏能量/当前目标状态）`);
          }
        }
        if (!/evChr:\s*subjCN/.test(engSrc3) || !/addEnergy:\s*function\s*\(c,\s*v\)/.test(engSrc3)
            || !/_evLog\.harmAdd/.test(engSrc3) || !/_writeDo\(rule,\s*env,\s*eh,/.test(engSrc3)) {
          hard("S5", `${label}.rules[${i}] 事件规则用了 write，但引擎缺事件主体能量 hooks / 偏谐槽回流 / _writeDo 接线`);
        }
      }
      // ★ parallel/cons3（C670）：lockOn 的目标状态写入只许真实附加账；`targetState` 是当前目标单表，
      //   非 ledgerOnly 的 target/targets 会在显式异目标事件里静默写错怪。
      if (on === "lockOn") {
        for (const spec of [rule.target].concat(Array.isArray(rule.targets) ? rule.targets : [])) {
          if (spec && spec.ledgerOnly !== true) {
            hard("S5", `${label}.rules[${i}] on:"lockOn" 的 target/targets 必须 ledgerOnly:true（目标状态表只代表当前目标）`);
          }
        }
      }
      // ★ parallel/cons3（C670）：事件 `when` 只接受真实附加账子键；技能/命中上下文子键写了也永远不成立。
      //   ★ parallel/event-dodge-success（C830）：`dodgeSuccess` **连真实附加账都没有** —— 它 emit 在行内管线
      //     最前面（`attachClear` 之后、`Mech.floor`/`Mech.pre` 之前），`_evAttach` 必然为空 ⇒ 写 `when` 的规则
      //     永远不成立（静默死规则）⇒ 直接判红，别给它留白名单口子。
      if (on === "dodgeSuccess" && rule.when) {
        hard("S5", `${label}.rules[${i}] on:"dodgeSuccess" 不能写 when —— 该事件在行内管线最前面派发（附加账为空），`
          + `任何 when 子键都不可能成立（写了就是死规则）；条件请用 if / gate（只有 if 在事件档能读 res/chain/t）`);
      }
      if (EV_KINDS.indexOf(on) >= 0 && rule.when) {
        for (const k of Object.keys(rule.when)) {
          if (k !== "effAny" && k !== "attachedReal") {
            hard("S5", `${label}.rules[${i}] on:"${on}" 的 when.${k} 在事件档没有上下文（只认 effAny/attachedReal 真实附加账）`);
          }
        }
        if (!/function\s+_eventWhen\s*\(/.test(engSrc3) || !/_eventWhen\(rule,\s*evt\)/.test(engSrc3)) {
          hard("S5", `${label}.rules[${i}] 事件规则用了 when，但引擎缺 _eventWhen 派发判据 ⇒ 规则永不触发`);
        }
      }
      // ★ parallel/suisui（C679）：`heal` = 数据侧「治疗」事件的派发入口。
      //   两条硬契约：
      //     ① **只开放给事件档**（命中档已经有 `sd.heal` 这一条通路，两套并存 = 双算；别的档没有 `hooks.healLog`
      //        ⇒ 写了就是静默失效，D249 家族）；
      //     ② 规格子键白名单 + 引擎真实接线探针（矩阵登记与真实 hooks 都对上才算接通）。
      if (rule.heal) {
        if (EV_KINDS.indexOf(on) < 0) {
          hard("S5", `${label}.rules[${i}] 的 heal 写在 on:"${on || "(无)"}" 上 —— 治疗事件只开放给轴级事件档（damaged/revive/fieldEnter/modeSwitch/lockOn/switchTarget/down）；`
            + `命中档请用技能静态字段 sd.heal，其它档没有 hooks.healLog（写了没人读）`);
        }
        const _hl = Array.isArray(rule.heal) ? rule.heal : [rule.heal];
        for (let _hi = 0; _hi < _hl.length; _hi++) {
          const sp = _hl[_hi];
          if (!sp || typeof sp !== "object" || Array.isArray(sp)) {
            hard("S5", `${label}.rules[${i}].heal[${_hi}] 必须是对象 { flat, lifePct, ticks, per, by, mul, chainMul, if }`);
            continue;
          }
          for (const k of Object.keys(sp)) {
            if (!["flat", "lifePct", "ticks", "per", "by", "mul", "chainMul", "if"].includes(k)) {
              hard("S5", `${label}.rules[${i}].heal[${_hi}] 有未知字段 "${k}"（可用：flat / lifePct / ticks / per / by / mul / chainMul / if）`);
            }
          }
          if (sp.chainMul != null) {
            const cm = Array.isArray(sp.chainMul) ? sp.chainMul : [sp.chainMul];
            for (const c of cm) {
              if (!c || typeof c !== "object" || c.chain == null || c.mul == null) {
                hard("S5", `${label}.rules[${i}].heal[${_hi}].chainMul 每项必须是 { chain, mul }（与 sd.healChain 同形）`);
              }
            }
          }
        }
        if (!/function\s+_healRecord\s*\(/.test(engSrc3)
            || !/hooks\.healLog\.push\(_hr\)/.test(engSrc3)
            || !/_healFired\(_hr\)/.test(engSrc3)
            || !/function\s+_healFired\s*\(/.test(engSrc3)) {
          hard("S5", `${label}.rules[${i}] 事件规则用了 heal，但引擎缺 _healRecord / healLog / _healFired 接线 ⇒ 规则永不派发`);
        }
      }
    }
  };
  for (const chr of Object.keys(STATES)) scanEv("DATA_STATES." + chr, STATES[chr].rules);
  for (const g of (W.DATA_STATES_GENERIC || [])) scanEv('DATA_STATES_GENERIC["' + g.id + '"]', g.rules);
  if (usedEvKinds.length && !(evWiring.fn && evWiring.exp && evWiring.call && evWiring.cut && evWiring.order)) {
    hard("S5", `${usedEvKinds.length} 条规则用了轴级事件（${usedEvKinds.slice(0, 3).join("、")}…），但引擎接线不全：`
      + `派发器=${evWiring.fn} / 导出=${evWiring.exp} / 调用点=${evWiring.call} / 事件行摘除=${evWiring.cut} / 同刻排序=${evWiring.order}`);
  }
  if (evRowCount && !usedEvKinds.length) {
    warn("S5", `${evRowCount} 行轴里写了轴级事件（event:"…"），但 DATA_STATES / 通用块里一条 on:"damaged|revive|fieldEnter|` +
      `modeSwitch|lockOn|down" 规则都没有 —— 这些事件只会进旁路账 __EV_LOG，没有任何规则接它（确认不是拼错 on 值）`);
  }
  //   「引擎有派发器、数据一条都没用」是正常过渡态（事件是「用的时候才写进轴」的东西，预设轴里本来就没有）⇒ 不告警。
  // ---- ④ `stack.<id>.mode` 必须是该角色真有的模态名（拼错 = 切模态永远清不到层）----
  const CM = W.DATA_CHAR_MODES || {};
  for (const chr of Object.keys(STATES)) {
    const sp = (STATES[chr] || {}).stack || {};
    for (const sid of Object.keys(sp)) {
      const m = sp[sid] && sp[sid].mode;
      if (m == null || m === "") continue;
      const list = CM[chr] || (CM[W.chrCN ? W.chrCN(chr) : chr]) || null;
      if (!list || list.indexOf(String(m)) < 0) {
        hard("S5", `DATA_STATES.${chr}.stack.${sid}.mode="${m}" 不在该角色的 CHAR_MODES（${list ? list.join(" / ") : "没有模态体系"}）`
          + `—— 切模态永远清不到这层（声明即死字段）`);
      }
    }
  }
  for (const g of (W.DATA_STATES_GENERIC || [])) {
    const sp = (g || {}).stack || {};
    for (const sid of Object.keys(sp)) {
      if (sp[sid] && sp[sid].mode != null && sp[sid].mode !== "") {
        warn("S5", `DATA_STATES_GENERIC["${g.id}"].stack.${sid}.mode 写了模态名 —— 通用块按受益者实例化，`
          + `不同角色的模态体系不同，这里按角色名写死模态必然错（真要按模态清层请写进该角色自己的 stack）`);
      }
    }
  }
  // ---- ⑤ `modeWin:true` 只许挂在「有 onlyMode + 有限 dur」的条目上 ----
  for (const b of (W.DATA_BUFFS || [])) {
    if (!b || b.modeWin !== true) continue;
    const dur = Number(b.dur);
    if (!b.onlyMode) {
      hard("S5", `DATA_BUFFS ${b.id} 写了 modeWin:true 但没有 onlyMode —— 切模态时按「旧模态」删窗，`
        + `没有 onlyMode 就判不出这扇窗属于谁 ⇒ 永远删不到（死字段）`);
    }
    if (!isFinite(dur) || dur >= 999) {
      hard("S5", `DATA_BUFFS ${b.id} 写了 modeWin:true 但 dur=${b.dur}（常驻）—— 常驻条目被删不会自己回来，`
        + `切成旧模态后这条机制整场消失；模态常驻效果请只写 onlyMode（逐刻门控）`);
    }
  }
  // ---- ⑥（parallel/ls · C671）`onlyMode` 必须是**该条目归属者真有的模态** ----
  //   拼错（"霜渐效应" / "聲骸"）= 条目恒不生效（消费门 + 开窗门都拿它比）⇒ 典型「写了等于没写」。
  //   归属主语与 resGate 同源：`b.chainOf || b.chr`（通配 + 未声明 chainOf ⇒ 判不出，属死字段）。
  for (const b of (W.DATA_BUFFS || [])) {
    if (!b || b.onlyMode == null || b.onlyMode === "") continue;
    const subj = b.chainOf || (b.chr !== "*" ? b.chr : null);
    if (!subj) {
      hard("S5", `DATA_BUFFS ${b.id} 写了 onlyMode="${b.onlyMode}" 但条目是 chr:"*" 且没有 chainOf/实名 —— `
        + `「按谁的模态判」不唯一 ⇒ 开窗门与消费门都读不到主体（等于随机失效）`);
      continue;
    }
    const m = modesOfAxisChr(subj);
    if (!m.list) {
      hard("S5", `DATA_BUFFS ${b.id} 的 onlyMode="${b.onlyMode}" 挂在「${m.cn}」上，但该角色没有模态体系（CHAR_MODES 无此键）`);
    } else if (m.list.indexOf(String(b.onlyMode)) < 0) {
      hard("S5", `DATA_BUFFS ${b.id} 的 onlyMode="${b.onlyMode}" 不在 ${m.cn} 的 CHAR_MODES（${m.list.join(" / ")}）—— 条目恒不生效`);
    }
  }
  } catch (e) {
  warn("S5", `「轴级事件契约」核对无法执行：${e.message}`);
}
// ---------------------------------------------------------------- S5c-3 派生前置事件契约（parallel/event-dodge-success · C830）
//   口径（Wu 2026-12-12 20:20）：「轴里实际释放主动技能，即视为完成该技能要求的键盘/动作前置；纯被动无输入动作不自动触发。」
//   本批只落**首个试点**：`闪避反击`（技能标记）⇒ 引擎在该技能**首个 hit 之前**自动 emit 一次 `dodgeSuccess`。
//   为什么必须硬校验（每条都是「写了等于没写 / 静默算错」的形态）：
//   ① 引擎缺三件里任一件（登记表 `ACTION_PRE_EVENTS` / 派发口 `Mech.actionEvents` / 唯一调用点）⇒「数据有标记、没人派发」；
//   ② 调用点不在 `Mech.pre` 之前 ⇒ 「同刻顺序在该 hit 之前」破（资源会在 pre/beforeHit 之后才落）；
//   ③ 技能的 `dodgeCounter` 标记与**名称**脱钩（给普攻打标 / 漏给闪避反击打标）⇒ 事件在错误的动作上 emit；
//   ④ `dodgeCounter` 没进 `loadSkillsFor` 白名单 ⇒ 数据写了引擎读不到（D83 家族，白名单式拷贝）。
//   ⑤ `EVENT_KINDS` 没有 `dodgeSuccess` ⇒ `eventStep` 整条拒收（只记 `__EV_MISS`）。
try {
  const engSrc5 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  // ---- ① 引擎五件接线 ----
  const wiring = {
    kind: /const\s+EVENT_KINDS\s*=\s*\{[^}]*dodgeSuccess\s*:\s*1/.test(engSrc5),
    table: /const\s+ACTION_PRE_EVENTS\s*=\s*\[[\s\S]*?mark:\s*"闪避反击"[\s\S]*?event:\s*"dodgeSuccess"[\s\S]*?flag:\s*"dodgeCounter"/.test(engSrc5),
    fn: /function\s+actionEvents\s*\(/.test(engSrc5),
    exp: /actionEvents\s*:\s*actionEvents/.test(engSrc5),
    call: /Mech\.actionEvents\s*\(/.test(engSrc5),
    loader: /dodgeCounter:\s*it\.dodgeCounter === true/.test(engSrc5),
    ledger: /hooks\.evLedger/.test(engSrc5) && /__DS_LOG/.test(engSrc5),
  };
  for (const k of Object.keys(wiring)) {
    if (!wiring[k]) hard("S5", `「派生前置事件」引擎接线缺件：${k} —— 数据里的 on:"dodgeSuccess" / 技能标记会被静默忽略`);
  }
  // ---- ② 顺序：调用点必须在 `Mech.pre` 与首个 Engine.Damage.hit 之前（源码顺序即执行顺序，同一段行内管线）----
  const _ci = engSrc5.indexOf("Mech.actionEvents(_mech, ev, sd");
  const _pi = engSrc5.indexOf("Mech.pre(_mech, ev, sd");
  if (_ci >= 0 && _pi >= 0 && !(_ci < _pi)) {
    hard("S5", `「派生前置事件」调用点排在 Mech.pre 之后 —— 「同刻早于该技能的 hit」破，事件里写的资源会赶不上本击的 pre/beforeHit`);
  }
  // ---- ③ 数据侧：技能标记 ⇔ 名称/原文 —— 双向（多标 / 漏标都判红）----
  //   允许名单 = 「名称里有『闪避反击』」＋ 逐条登记（必须带原文依据）。当前 1 条 = 千咲 `s11`
  //   （原文「…成功闪避后保持按住闪避，将会施放闪避反击·解弦之眼·收弦」，技能名里写的是「解弦之眼·收弦伤害」）。
  const DODGE_MARK_EXTRA = [
    { chr: "千咲", code: "s11", why: "千咲 s11 desc：「在地面时，成功闪避后保持按住闪避，将会施放闪避反击·解弦之眼·收弦攻击目标」" },
  ];
  const SKILLS5 = W.DATA_SKILLS_DB || {};
  let marked5 = 0;
  for (const chr of Object.keys(SKILLS5)) {
    for (const it of (SKILLS5[chr] || [])) {
      const nm = String(it.name || "");
      const hit = nm.indexOf("闪避反击") >= 0;
      const extra = DODGE_MARK_EXTRA.filter((x) => x.chr === chr && x.code === String(it.code))[0] || null;
      const want = hit || !!extra;
      const got = it.dodgeCounter === true;
      if (want && got) marked5++;
      if (want !== got) {
        hard("S5", `技能 ${chr}.${it.code}「${nm}」的 dodgeCounter=${got}，与名称/登记（应为 ${want}）不一致 —— `
          + (want ? "漏标 ⇒ 该闪避反击不会 emit dodgeSuccess（穗穗类消费者静默少算）"
            : "多标 ⇒ 普攻/其他动作也会 emit「成功闪避」，资源凭空获得（会算多）"));
      }
      if (extra && !got) hard("S5", `技能 ${chr}.${it.code} 在 DODGE_MARK_EXTRA 登记里但没写 dodgeCounter:true（登记过期）`);
    }
  }
  if (!marked5) warn("S5", "全库没有一条技能标了 dodgeCounter —— dodgeSuccess 事件永不 emit（确认不是漏标）");
  // ---- ④ 数据侧：`on:"dodgeSuccess"` 的规则必须真有引擎认这个类型（上面已查），且至少 1 条（否则事件空转）----
  let used5 = 0;
  const _scan5 = (rules) => { for (const r of (rules || [])) if (String((r || {}).on || "") === "dodgeSuccess") used5++; };
  for (const chr of Object.keys(STATES)) _scan5(STATES[chr].rules);
  for (const g of (W.DATA_STATES_GENERIC || [])) _scan5(g.rules);
  if (!used5) warn("S5", "全库没有 on:\"dodgeSuccess\" 的规则 —— 引擎会 emit 但没人接（确认不是漏接）");
  // ---- ⑤ `on:"dodgeSuccess"` 的规则只许用事件档原语（矩阵在 phase-fields 里登记；这里点最常见的一种错：写 when）----
  //   （上面 scanEv 已判红 when；此处只留一条「有消费者就必须有引擎类型」的正向锚）
  if (used5 && !wiring.kind) hard("S5", `${used5} 条规则监听 dodgeSuccess，但引擎 EVENT_KINDS 没有该类型 ⇒ 派发器拒收`);
} catch (e) {
  warn("S5", `「派生前置事件契约」核对无法执行：${e.message}`);
}
for (const m of MODS) {
  if (!CHARS.has(m.chr)) hard("S2", `DATA_MODS 里的「${m.chr}」不是角色名`);
  if (!m.why) warn("S2", `DATA_MODS ${m.chr} 某条缺 why`);
  // ★ v400：MODS 的 add 走的是**加算侧**（23 个），不是 buff 表 —— 以前这里用宽词表，写了 effectdeep 也放行
  for (const z of Object.keys(m.add || {})) {
    if (!ZONES_ADD.includes(z)) {
      hard("S2", `DATA_MODS ${m.chr} add 的乘区 "${z}" 不在加算侧词表（${ZONES_ADD.length} 个）；`
        + (ZONES_ALL.includes(z) ? "它只能通过 buff/emit 写，add 会被静默丢弃" : "引擎没有这个乘区"));
    }
  }
  for (const c of (m.when && m.when.skills) || []) {
    if (!isLiveCode(m.chr, c)) hard("S2", `DATA_MODS ${m.chr} when.skills 含不存在的 "${c}"`);
  }
  // ★ v400：单数 when.skill 同样要查（与 DATA_STATES 同一套 deadRef 登记办法）
  const _mws = m.when && m.when.skill;
  if (_mws != null && String(_mws) && codesOf(m.chr).length) {
    const wsStr = String(_mws), exists = isLiveCode(m.chr, wsStr);
    if (m.deadRef != null) {
      if (String(m.deadRef) !== wsStr) hard("S2", `DATA_MODS ${m.chr} deadRef 与 when.skill="${wsStr}" 不一致`);
      if (exists) hard("S2", `DATA_MODS ${m.chr} 登记了 deadRef 但该 code 已存在（登记过期）`);
    } else if (!exists) {
      hard("S2", `DATA_MODS ${m.chr} when.skill="${wsStr}" 不在 ${m.chr} 的技能库里（死引用）`);
    }
  }
}

// ---------------------------------------------------------------- 技能级 `segments`（parallel/skill-segments · 阶段 1）
//   `data\角色-技能.js` 的 `sd.segments`：技能段表（整数帧 @60fps）。规格 = 机制交流\114 §2.1。
//   ★ 为什么硬校验：段表是「段 → 时刻」的唯一真源。阶段 1 起有只读读者（输出轴段表），后续阶段还有执行器。
//     段数与 `hits[]` 错位 ⇒ 倍率分区与段号对不上；帧位倒挂 ⇒ 段落地顺序不可判；
//     `pending-video` 却填了非 0 帧 = 拿猜出来的常数冒充实测（派单明令「不得猜常数」）⇒ 三条都判红。
//   两种模式（C8）：`pending-video` = 未录帧的结构性占位（帧位**必须全 0**）；`video`/`derived` = 完整合法帧位。
const SEG_KEYS = ["fps", "status", "calibrated", "steps", "endFrame", "source", "note"];
const SEG_STEP_KEYS = ["id", "name", "hit", "startFrame", "damageFrame", "endFrame", "cancelFromFrame", "cancelToFrame"];
const SEG_STATUS = ["video", "derived", "pending-video"];
const SEG_FRAME_KEYS = ["startFrame", "damageFrame", "endFrame", "cancelFromFrame", "cancelToFrame"];
for (const chr of Object.keys(SKILLS_DB)) {
  for (const it of (SKILLS_DB[chr] || [])) {
    const sg = it && it.segments;
    if (!sg) continue;
    const tag = `技能 ${chr}.${it.code || "?"}.segments`;
    if (typeof sg !== "object" || Array.isArray(sg)) { hard("S5", `${tag} 必须是对象`); continue; }
    for (const k of Object.keys(sg)) {
      if (!SEG_KEYS.includes(k)) hard("S5", `${tag} 有未知键 "${k}"（可用：${SEG_KEYS.join(" / ")}）`);
    }
    // C3：帧率 —— 段时刻的唯一权威帧率
    if (Number(sg.fps) !== 60) hard("S5", `${tag} fps=${sg.fps} —— 只允许 60（114 §2.1：整数帧 @60fps）`);
    const status = String(sg.status || "pending-video");
    if (!SEG_STATUS.includes(status)) hard("S5", `${tag} status="${sg.status}" 不在 ${SEG_STATUS.join(" / ")}`);
    // C9：来源与 why 必填
    if (!String(sg.source || "").trim()) hard("S5", `${tag} 缺 source（帧位的可复验来源；pending 也要写清为什么没有）`);
    if (!String(sg.note || "").trim()) hard("S5", `${tag} 缺 note（为什么是这个帧位 / 为什么还没录）`);
    const calibrated = sg.calibrated === true;
    if (status === "pending-video" && calibrated) hard("S5", `${tag} status="pending-video" 却 calibrated=true（未录帧不能声明已校准）`);
    if (status !== "pending-video" && !calibrated) hard("S5", `${tag} status="${status}" 必须 calibrated=true（否则执行器按未校准拒跑，等于白写）`);
    // C8（pending 半）：未录帧 ⇒ 所有帧位必须为 0 —— 禁止把「猜的帧」写进占位模式
    if (status === "pending-video" && Number(sg.endFrame) !== 0) {
      hard("S5", `${tag} pending-video 的 endFrame=${sg.endFrame} 必须为 0（未录帧不许填猜测值）`);
    }
    const hits = Array.isArray(it.hits) ? it.hits : [];
    const steps = Array.isArray(sg.steps) ? sg.steps : null;
    if (!steps || !steps.length) { hard("S5", `${tag} 缺 steps[]（至少 1 段）`); continue; }
    // C1：段数 1:1 对齐 hits（倍率分区是段的唯一真源）
    if (hits.length && steps.length !== hits.length) {
      hard("S5", `${tag} steps=${steps.length} 与 hits=${hits.length} 不一致（段表必须恰好覆盖倍率分区）`);
    }
    const seenHit = new Set(), seenId = new Set();
    let prevDmg = -Infinity, prevEnd = -Infinity, maxCancelTo = 0;
    for (const [si, st] of steps.entries()) {
      const t2 = `${tag}.steps[${si}]`;
      if (!st || typeof st !== "object" || Array.isArray(st)) { hard("S5", `${t2} 必须是对象`); continue; }
      for (const k of Object.keys(st)) {
        if (!SEG_STEP_KEYS.includes(k)) hard("S5", `${t2} 有未知键 "${k}"（可用：${SEG_STEP_KEYS.join(" / ")}）`);
      }
      // C2：hit 必须恰好构成 0..n-1 的一个排列
      const h = Number(st.hit);
      if (!Number.isInteger(h)) hard("S5", `${t2}.hit=${st.hit} 必须是整数下标`);
      else if (h < 0 || h >= Math.max(1, hits.length)) hard("S5", `${t2}.hit=${h} 越界（hits 长度 ${hits.length}）`);
      else if (seenHit.has(h)) hard("S5", `${t2}.hit=${h} 与前面的段重复（必须恰好覆盖 0..${hits.length - 1}）`);
      else seenHit.add(h);
      const id = String(st.id || "");
      if (!/^s[1-9][0-9]*$/.test(id)) hard("S5", `${t2}.id="${st.id}" 必须匹配 ^s[1-9][0-9]*$`);
      else if (seenId.has(id)) hard("S5", `${t2}.id="${id}" 段内重复`);
      else seenId.add(id);
      if (!String(st.name || "").trim()) hard("S5", `${t2}.name 不能为空`);
      // C3：帧位非负整数
      let badFrame = false;
      for (const fk of SEG_FRAME_KEYS) {
        const v = Number(st[fk]);
        if (!Number.isInteger(v) || v < 0) { hard("S5", `${t2}.${fk}=${st[fk]} 必须是非负整数帧`); badFrame = true; }
      }
      if (badFrame) continue;
      if (status === "pending-video") {
        // C8（pending 半）：未录帧 ⇒ 每个段的帧位必须全 0（禁止猜常数）
        for (const fk of SEG_FRAME_KEYS) {
          if (Number(st[fk]) !== 0) hard("S5", `${t2}.${fk}=${st[fk]} 在 pending-video 下必须为 0（未录帧不许填猜测值）`);
        }
        continue;
      }
      // C4/C5：段内时序
      const sf = Number(st.startFrame), df = Number(st.damageFrame), ef = Number(st.endFrame);
      const cf = Number(st.cancelFromFrame), ct = Number(st.cancelToFrame);
      if (!(sf <= df && df <= ef)) hard("S5", `${t2} 帧位倒挂：要 startFrame(${sf}) ≤ damageFrame(${df}) ≤ endFrame(${ef})`);
      if (!(cf >= df)) hard("S5", `${t2} cancelFromFrame(${cf}) 必须 ≥ damageFrame(${df})（取消窗不能早于伤害落地）`);
      if (!(ct >= cf)) hard("S5", `${t2} cancelToFrame(${ct}) 必须 ≥ cancelFromFrame(${cf})`);
      if (!(ct <= ef)) hard("S5", `${t2} cancelToFrame(${ct}) 必须 ≤ endFrame(${ef})（取消窗不能越过本段动作）`);
      // C6：段按伤害帧严格递增、且不重叠
      if (!(df > prevDmg)) hard("S5", `${t2}.damageFrame(${df}) 必须严格大于上一段(${prevDmg})（同帧会让同刻次序不可判）`);
      if (si > 0 && !(prevEnd <= sf)) hard("S5", `${t2}.startFrame(${sf}) 与上一段 endFrame(${prevEnd}) 重叠（段不得重叠）`);
      prevDmg = df; prevEnd = ef; maxCancelTo = Math.max(maxCancelTo, ct);
    }
    if (status !== "pending-video") {
      // C7：动作整体尾部
      if (!(Number(sg.endFrame) >= maxCancelTo)) hard("S5", `${tag} endFrame(${sg.endFrame}) 必须 ≥ 各段 cancelToFrame 的最大值(${maxCancelTo})`);
    }
    // C10：协同段必须落在段表里（不新增字段：协同仍只由 chips 侧 coopSegments 声明）
    for (const c of (Array.isArray(it.coopSegments) ? it.coopSegments : [])) {
      if (!seenHit.has(Number(c))) hard("S5", `${tag} 的 coopSegments 含 ${c}，但 steps[].hit 里没有这一段（协同段必须被段表覆盖）`);
    }
  }
}

// ---------------------------------------------------------------- 技能级 `multExpr` / `resBinding`（parallel/skill-segments · 阶段 2）
//   规格 = 机制交流/114 §2.2 / §2.3。引擎唯一实现 = `Engine.Damage.multOf`（纯函数），只有声明了这两个字段的技能
//   才走它；其余技能走 hit() 的原算式（legacy，逐位不变）。
//   ★ 为什么硬校验：`op` / `k` / `mode` 拼错在运行时是**静默**的（multOf 对未知 k 直接 continue、未知 mode 回落
//     legacy）⇒ 数字看着正常但机制没生效。另两条更危险：`terms` 里的 res 项与 `resBinding` 同时写 = 资源双算；
//     base 项不第一 = 语义与阅读顺序不一致。都在这里判红。
const MULT_TERM_KEYS = ["k", "op", "v", "perPoint"];
const MULT_KS = ["base", "mult", "res", "const"];
const RES_BIND_KEYS = ["mode", "perPoint", "resName", "capFrom"];
const RES_BIND_MODES = ["legacy", "addAfterSum", "mulAfterSum", "mulTerm"];
for (const chr of Object.keys(SKILLS_DB)) {
  for (const it of (SKILLS_DB[chr] || [])) {
    const tag = `技能 ${chr}.${it.code || "?"}`;
    const mx = it.multExpr;
    if (mx != null) {
      if (typeof mx !== "object" || Array.isArray(mx)) hard("S5", `${tag}.multExpr 必须是对象`);
      else {
        for (const k of Object.keys(mx)) {
          if (!["terms", "at"].includes(k)) hard("S5", `${tag}.multExpr 有未知键 "${k}"（可用：terms / at）`);
        }
        if (mx.at != null && !["first", "last"].includes(mx.at)) hard("S5", `${tag}.multExpr.at="${mx.at}" 只允许 first / last`);
        const terms = mx.terms;
        if (!Array.isArray(terms) || !terms.length) hard("S5", `${tag}.multExpr.terms 必须是非空数组`);
        else {
          if (terms.length > 8) hard("S5", `${tag}.multExpr.terms 最多 8 项（超出请拆成两条声明或改用 resBinding）`);
          const baseAt = [];
          for (const [ti, t] of terms.entries()) {
            const t2 = `${tag}.multExpr.terms[${ti}]`;
            if (!t || typeof t !== "object" || Array.isArray(t)) { hard("S5", `${t2} 必须是对象`); continue; }
            for (const k of Object.keys(t)) {
              if (!MULT_TERM_KEYS.includes(k)) hard("S5", `${t2} 有未知键 "${k}"（可用：${MULT_TERM_KEYS.join(" / ")}）`);
            }
            const kk = String(t.k || "");
            if (!MULT_KS.includes(kk)) { hard("S5", `${t2}.k="${t.k}" 不在 ${MULT_KS.join(" / ")}`); continue; }
            if (kk === "base") {
              baseAt.push(ti);
              if (t.op != null || t.v != null || t.perPoint != null) hard("S5", `${t2} 是 base 项，不许带 op/v/perPoint（base 已含在起点）`);
            } else {
              if (t.op != null && !["add", "mul"].includes(t.op)) hard("S5", `${t2}.op="${t.op}" 只允许 add / mul`);
              if ((kk === "const" || kk === "mult") && !Number.isFinite(Number(t.v))) hard("S5", `${t2}.v=${t.v} 必须是有限数（${kk} 项）`);
              if (kk === "res") {
                if (t.perPoint != null && !(Number(t.perPoint) > 0)) hard("S5", `${t2}.perPoint 必须是正数`);
                if (it.resBinding) hard("S5", `${t2} 是 res 项，但该技能同时写了 resBinding.mode="${it.resBinding.mode}"（资源只许一处，否则双算）`);
                if (t.perPoint == null && !(Number(it.resPerPoint) > 0)) hard("S5", `${t2} 是 res 项但既没写 perPoint，技能也没有 resPerPoint`);
              }
            }
          }
          if (baseAt.length > 1) hard("S5", `${tag}.multExpr.terms 里 base 项出现 ${baseAt.length} 次（最多一次）`);
          if (baseAt.length === 1 && baseAt[0] !== 0) hard("S5", `${tag}.multExpr.terms 的 base 项必须是第一项`);
        }
      }
    }
    const rb = it.resBinding;
    if (rb != null) {
      if (typeof rb !== "object" || Array.isArray(rb)) hard("S5", `${tag}.resBinding 必须是对象`);
      else {
        for (const k of Object.keys(rb)) {
          if (!RES_BIND_KEYS.includes(k)) hard("S5", `${tag}.resBinding 有未知键 "${k}"（可用：${RES_BIND_KEYS.join(" / ")}）`);
        }
        const mode = String(rb.mode || "");
        if (!RES_BIND_MODES.includes(mode)) hard("S5", `${tag}.resBinding.mode="${rb.mode}" 不在 ${RES_BIND_MODES.join(" / ")}（拼错会静默回落 legacy）`);
        if (rb.perPoint != null && !(Number(rb.perPoint) > 0)) hard("S5", `${tag}.resBinding.perPoint 必须是正数`);
        if (mode && mode !== "legacy" && rb.perPoint == null && !(Number(it.resPerPoint) > 0)) hard("S5", `${tag}.resBinding.mode="${mode}" 但既没写 perPoint，技能也没有 resPerPoint（资源项恒 0 = 白写）`);
        if (rb.capFrom != null && rb.capFrom !== "resMax") hard("S5", `${tag}.resBinding.capFrom="${rb.capFrom}" —— 单次上限的唯一来源是 sd.resMax`);
        if (rb.resName != null && it.resName != null && String(rb.resName) !== String(it.resName)) hard("S5", `${tag}.resBinding.resName="${rb.resName}" 与 sd.resName="${it.resName}" 不一致（同一个资源两个名字）`);
      }
    }
  }
}

// ---------------------------------------------------------------- 技能级 `switchPolicy`（parallel/skill-segments · 阶段 4）
//   规格 = 机制交流/114 §2.5。切人滞留策略：`remainingAction`（动作播完）/ `frames`（lingerFrames 个 60fps 帧）/ `none`（立即）。
//   ★ 为什么硬校验：`mode` 拼错在引擎里回落 `remainingAction`（fail-safe）⇒ 数字看着正常但策略没生效；
//     `frames` 却没写 `lingerFrames` 会退化成「零窗口」（等于 none，静默改语义）；
//     非整数的帧位会让 `round(t + f/60, 6)` 出现不可复现的时刻。
const SWITCH_KEYS = ["mode", "lingerFrames", "leaveFrame", "keepPendingSegments"];
const SWITCH_MODES = ["remainingAction", "frames", "none"];
for (const chr of Object.keys(SKILLS_DB)) {
  for (const it of (SKILLS_DB[chr] || [])) {
    const sp = it && it.switchPolicy;
    if (sp == null) continue;
    const tag = `技能 ${chr}.${it.code || "?"}.switchPolicy`;
    if (typeof sp !== "object" || Array.isArray(sp)) { hard("S5", `${tag} 必须是对象`); continue; }
    for (const k of Object.keys(sp)) {
      if (!SWITCH_KEYS.includes(k)) hard("S5", `${tag} 有未知键 "${k}"（可用：${SWITCH_KEYS.join(" / ")}）`);
    }
    if (!SWITCH_MODES.includes(String(sp.mode || ""))) {
      hard("S5", `${tag}.mode="${sp.mode}" 只允许 ${SWITCH_MODES.join(" / ")}（拼错会静默回落 remainingAction）`);
    }
    if (sp.mode === "frames" && !(Number.isInteger(sp.lingerFrames) && sp.lingerFrames >= 0)) {
      hard("S5", `${tag} mode=frames 但 lingerFrames=${sp.lingerFrames} 不是非负整数（会退化成零窗口）`);
    }
    for (const fk of ["lingerFrames", "leaveFrame"]) {
      if (sp[fk] != null && !(Number.isInteger(sp[fk]) && sp[fk] >= 0)) hard("S5", `${tag}.${fk}=${sp[fk]} 必须是非负整数帧`);
    }
    if (sp.keepPendingSegments != null && typeof sp.keepPendingSegments !== "boolean") {
      hard("S5", `${tag}.keepPendingSegments 必须是布尔（true = 未落地段保留）`);
    }
    //    ★ 另两条（阶段 6）：`segments.calibrated:true` 的技能不得同时声明 `followUp/repeat/attach` ——
//      段模式下这些**技能级派生**由原行（动作起点）各做一次，段事件不再派生（C707/708 的口径）；
//      同时声明会让「派生事件」和「段事件」在同一技能上并存，落地顺序不可判 ⇒ 这里判 warn（不拦生产，
//      因为 4 条目标技能都没有这些字段；将来要组合必须先定顺序）。
    //    ★ 审查三轮 B：这条**必须 hard**（不是 warn）。段模式分支 `continue` 跳过了 `followUp/repeat/attach`
      //      的展开（它们在 `out.push(ev)` 之后），组合起来会**静默丢派生事件**；warn 挡不住将来的一组合。
      if (it.segments && it.segments.calibrated === true) {
      for (const ck of ["followUp", "repeat", "attach"]) {
        if (it[ck]) hard("S5", `${tag} 的段表已校准（calibrated:true）却又声明了 ${ck}：段模式不展开技能级 ${ck}，会静默丢派生事件`);
      }
    }
    if (!it.segments) warn("S5", `${tag} 声明了滞留策略但技能没有 segments（永不被读）`);
  }
}

// ---------------------------------------------------------------- 技能级 `repeat`（v413 迁移批 3e）
//   `data\角色-技能.js` 的 `sd.repeat = [{skill, interval, window, start, count, byChain, note}]`：
//   引擎 `expandAuto` 从施放时刻起、在 window 秒内每 interval 秒重复施放 `skill`。
//   ★ 为什么必须硬校验：「时序型」机制错在次数/时刻时**数字看着都对**（少打两下、或窗口外多打一下），
//     而且参数拼错在运行时是「静默不施放」（`repeat.skil` / `byChian` 这种）—— 全在这里变硬错误。
//     S5 管形状（未知键 / 非正数 / 次数越界），S2 管引用（技能 code 必须在该角色技能库里）。
const REPEAT_KEYS = ["skill", "interval", "window", "start", "count", "byChain", "note"];
for (const chr of Object.keys(SKILLS_DB)) {
  for (const it of (SKILLS_DB[chr] || [])) {
    if (!it || !it.repeat) continue;
    const tag = `技能 ${chr}.${it.code || "?"}.repeat`;
    if (!Array.isArray(it.repeat)) { hard("S5", `${tag} 必须是数组`); continue; }
    for (const [ri, rp] of it.repeat.entries()) {
      const t2 = `${tag}[${ri}]`;
      if (!rp || typeof rp !== "object" || Array.isArray(rp)) { hard("S5", `${t2} 必须是对象`); continue; }
      for (const k of Object.keys(rp)) {
        if (!REPEAT_KEYS.includes(k)) hard("S5", `${t2} 有未知参数 "${k}"（可用：${REPEAT_KEYS.join(" / ")}；拼错 = 静默不施放）`);
      }
      if (!rp.skill) hard("S5", `${t2} 缺 skill（要重复施放哪个技能）`);
      else if (!codesOf(chr).includes(String(rp.skill))) {
        hard("S2", `${t2} skill="${rp.skill}" 不在 ${chr} 的技能库里（永不施放）`);
      }
      const iv = Number(rp.interval);
      if (!(iv > 0)) hard("S5", `${t2} interval 必须是正数（秒）`);
      const win = (rp.window == null) ? 30 : Number(rp.window);
      if (!(win > 0)) hard("S5", `${t2} window 必须是正数（秒）`);
      const off = (rp.start == null) ? 0 : Number(rp.start);
      if (!(off >= 0) || !(off < win)) hard("S5", `${t2} start=${rp.start} 越界（要 0 ≤ start < window）`);
      // byChain：按共鸣链换间隔 / 换次数（取 ≤ 当前链数的最大门槛）
      //   ★ v414 迁移批 3f：`count` 也能按链换（第一个用户 = 白芷【频隙回响】「基础 4 段 / 4 链 +2 段」）——
      //     与达妮娅蚀域的「换间隔」是同一个键的两种用法。
      const ivs = [iv];
      // 每个「链门槛 → 间隔/次数」档位各算一次「窗口里排得下几次」，count 的越界按**该档自己的间隔**判
      const branches = [{ chain: -1, iv: iv, count: rp.count }];
      for (const [bi, rb] of ((rp.byChain || [])).entries()) {
        const t3 = `${t2}.byChain[${bi}]`;
        if (!rb || typeof rb !== "object" || Array.isArray(rb)) { hard("S5", `${t3} 必须是对象 {chain, interval, count}`); continue; }
        for (const k of Object.keys(rb)) {
          if (!["chain", "interval", "count", "note"].includes(k)) hard("S5", `${t3} 有未知参数 "${k}"（可用：chain / interval / count / note）`);
        }
        if (!(Number(rb.chain) >= 0 && Number(rb.chain) <= 6)) hard("S2", `${t3} chain=${rb.chain} 越界（0..6）`);
        const _hasIv = rb.interval != null;
        if (_hasIv && !(Number(rb.interval) > 0)) hard("S5", `${t3} interval 必须是正数（秒）`);
        if (!_hasIv && rb.count == null) hard("S5", `${t3} 至少写 interval 或 count 之一（否则这一档等于没写）`);
        if (_hasIv) ivs.push(Number(rb.interval));
        if (rb.count != null && String(rb.count) !== "auto") {
          const n = Number(rb.count);
          if (!(Number.isInteger(n) && n >= 1)) hard("S5", `${t3} count=${rb.count} 必须是正整数或 "auto"`);
        }
        branches.push({ chain: Number(rb.chain) || 0, iv: _hasIv ? Number(rb.interval) : null, count: rb.count });
      }
      // 次数：正整数 或 "auto"（= 窗口内排得下几次就几次）；显式次数超过窗口容量的部分会被截断 = 白写
      const fitOf = (x) => (x > 0 && win > off) ? Math.floor((win - off) / x + 1e-9) : 0;
      const fitMax = Math.max.apply(null, ivs.map(fitOf));
      const _chkCount = (cnt, ivOf, where) => {
        if (cnt != null && String(cnt) !== "auto") {
          const n = Number(cnt);
          if (!(Number.isInteger(n) && n >= 1)) hard("S5", `${where} count=${cnt} 必须是正整数或 "auto"`);
          else if (n > fitOf(ivOf)) {
            hard("S5", `${where} count=${n} 超过「窗口内排得下的次数」（window ${win}s / interval ${ivOf}s → 最多 ${fitOf(ivOf)} 次；`
              + `多写的会被窗口截断 = 白写；想让窗口决定次数就写 count:"auto"）`);
          }
        }
      };
      _chkCount(rp.count, iv, t2);
      for (const br of branches) {
        if (br.chain < 0) continue;
        const _iv = (br.iv == null) ? iv : br.iv;
        const _cnt = (br.count == null) ? rp.count : br.count;
        _chkCount(_cnt, _iv, `${t2}.byChain(chain≥${br.chain})`);
      }
      if ((rp.count == null || String(rp.count) === "auto")
        && branches.every(b => (b.count == null || String(b.count) === "auto")) && fitMax < 1) {
        hard("S5", `${t2} 窗口内一次都排不下（window ${win}s / interval ${iv}s / start ${off}s）`);
      }
    }
  }
}

// ---------------------------------------------------------------- S3 互斥/矛盾
for (const b of BUFFS) {
  if (!b.id) continue;
  // ★ J-47：requireSkill 是 forNext 的可选收件人门槛；孤立字段或空字符串 = 静默错发，硬失败。
  if (b.requireSkill != null && (!b.forNext || typeof b.requireSkill !== "string" || !b.requireSkill.trim())) {
    hard("S3", `${b.id}.requireSkill 必须是非空技能码 glob，且只能与 forNext:true 同用`);
  }
  // ★ parallel/u（C656）：离场删除必须有实际受益人，否则 `offOnLeaveStep` 无法判断该删谁的窗。
  if (b.offOnLeave && !b.forChr && !b.forNext) {
    hard("S3", `${b.id}.offOnLeave 必须与 forChr / forNext 同用（离场判据需要实际受益人）`);
  }
  if (b.skill && Array.isArray(b.onlySkills) && b.onlySkills.length && b.onlySkills.includes(b.skill) === false && b.skill !== "任意") {
    // skill=触发技能，onlySkills=生效技能；若两者都写且不相交，条目可能永远不成立
    warn("S3", `${b.id} 触发 skill="${b.skill}" 不在 onlySkills 里（确认不是 J 类互斥）`);
  }
  if ((b.zone === "mult" || b.zone === "multAdd") && !(Array.isArray(b.onlySkills) && b.onlySkills.length) && !b.type && !b.skillTypes) {
    if (!ALLOW["zone:mult:noOnlySkills"].includes(b.id)) hard("S3", `${b.id} zone=${b.zone} 未锁 onlySkills（会变成全技能倍率加成）`);
  }
  if (Number(b.dur) >= 999 && (b.skill && b.skill !== "任意" || (b.skills && b.skills.length)) && !b.onEffect) {
    if (!ALLOW["dur999:withTrigger"].includes(b.id)) {
      warn("S3", `${b.id} dur=999 却带触发技能（原文可能有时长，属已知近似源）`);
    }
  }
  if (b.skill && Array.isArray(b.skills) && b.skills.length) warn("S3", `${b.id} 同时写了 skill 与 skills（冗余，取并集）`);
  // v361：属性增伤的属性过滤（引擎只读 elemType，elem/elemdeep/res 三处都读它）
  //   ① 属性写在 type 上 = 过滤永远失效（写错字段）→ 硬错误，且不再给白名单口子；
  //   ② elem/elemdeep 没写 elemType = 等同「全属性」（跨属性队伍会多算）→ 警告，确认原文真不分属性就写 "ALL"；
  //   ③ elemType 写成枚举外的值 = 这条永远不生效（静默）→ 硬错误。
  if (ELEM_FILTER_ZONES.includes(b.zone)) {
    if (b.type) hard("S3", `${b.id} zone=${b.zone} 把属性写在 type="${b.type}"（引擎只读 elemType，过滤失效）`);
    if (!b.elemType) warn("S3", `${b.id} zone=${b.zone} 没写 elemType → 等同全属性（确认原文真的不分属性就写 "ALL"）`);
    else if (!ELEM_VALUES.includes(b.elemType)) hard("S3", `${b.id} elemType="${b.elemType}" 不是 7 属性/ALL 之一（这条永远不生效）`);
  }
  if (b.elemType && !ELEM_FILTER_ZONES.includes(b.zone) && !ELEM_FILTER_ZONES_EXTRA.includes(b.zone) && b.zone !== "effectdeep") {
    warn("S3", `${b.id} 带 elemType 但 zone=${b.zone}（引擎只在 elem/res/elemdeep/def 读它）`);
  }
  // ★ v587（112 号 §7.108 P0-1；术语约定 §10-22 的收口）：zone 是 effect / effectdeep 时 **必须写 `effect`**，
  //   且必须是效应名或 `"*"`（v587 起 `"*"` = 全部异常效应，与 `effCap` 的 v403 通配同义）。
  //   为什么是硬错误：空 effect 会被记进 `elemAcc.effectdeep[""]`，而结算只按「本技能的效应名」读那个键
  //   ⇒ 条目**永不生效、且不报错**（千咲 6 链 `ch__6_effectdeep_8/_9` 就是这样白写了一整轮）。
  //   写错的效应名同理（`effect:"光噪"` 而不是 `"光噪效应"`）—— 一律硬拦，不给白名单口子。
  if (b.zone === "effect" || b.zone === "effectdeep") {
    if (!b.effect) hard("S3", `${b.id} zone=${b.zone} 没写 effect（记进 "" 桶、永不读 = 静默失效）`);
    else if (b.effect !== "*" && !EFFECTS.includes(String(b.effect)) && !EFM_NAMES.includes(String(b.effect))) {
      hard("S3", `${b.id} effect="${b.effect}" 不是效应名（可用：${EFFECTS.concat(EFM_NAMES).join(" / ")} / "*"）`);
    }
  }
}

// ---------------------------------------------------------------- S4 双算/同值
const byChain = {};
for (const b of BUFFS) {
  if (!b.id || !b.chain || b.chr === "*") continue;
  const k = `${b.chr}|C${b.chain}|${b.zone}|${Number(b.value)}`;
  (byChain[k] = byChain[k] || []).push(b.id);
}
for (const [k, ids] of Object.entries(byChain)) {
  if (ids.length < 2) continue;
  const pair = ids.join("|");
  const allow = ALLOW["dup:semantic"].some(a => a.split("|").every(x => ids.includes(x)));
  if (!allow) warn("S4", `同角色同链同乘区同值（${k}）：${pair} —— 逐条对原文，可能是双算`);
}

// ---------------------------------------------------------------- S5 声明自洽
for (const chr of Object.keys(STATES)) {
  if (chr.startsWith("_")) continue;
  const st = STATES[chr] || {};
  // ★ v432 未建模批 3：`stack` 声明的层数**自带一个资源**（引擎 `initTeam` 会把它并进 `res`）——
  //   所以资源白名单 = `res` ∪ `stack`。层数本身仍然只能用 gain/set/clear/take 这些老原语写。
  const resIds = Object.keys(st.res || {}).concat(Object.keys(st.stack || {})).filter((k, i, a) => a.indexOf(k) === i);
  const flags = resIds.filter(k => (st.res[k] || {}).flag);
  // ★ parallel/j130（C685 · J-130）：`stack` 里**带 `buff[]` 的容器**不算死声明 ——
  //   `stackStep` 每事件按 `n > 0` 把 `buff[]` 重写进生效表（`n` 由 `res.<id>.init` 给），
  //   这类资源**按设计就不需要任何规则写它**（写了反而会把容器值改坏）。
  //   第一个用户 = `DATA_STATES.弗洛洛.res.cmdEff`（C6 两条互斥窗的层数容器，恒 1）。
  //   ⚠ 只豁免「有 buff[] 的」：没有 buff[] 的纯层数资源仍按老判据（没人写 = 死声明）。
  const stackBoxes = Object.keys(st.stack || {}).filter(k => (((st.stack || {})[k] || {}).buff || []).length > 0);
  // ★ multiplier-pool-resources（2026-12-10）：**倍率池资源（`skillPool:true`）的读者在引擎里**，不是规则
  //   （`Engine.Damage.hit` 在命中前按 `label === sd.resName` 读它）。所以：
  //     ① 死声明豁免它们；但② 补一条更硬的契约 —— 必须真有技能 `resName === label`，否则「写而不读」。
  const spRes = resIds.filter(k => (st.res[k] || {}).skillPool);
  for (const id of spRes) {
    const label = String((st.res[id] || {}).label || "");
    const poolSkills = ((W.DATA_SKILLS_DB || {})[chr] || []).filter(s => String(s.resName || "") === label);
    if (!label) hard("S5", `DATA_STATES.${chr}.res.${id} 标了 skillPool:true 却没写 label —— 引擎按 label 与 sd.resName 对齐，永远匹配不上`);
    else if (!poolSkills.length) {
      hard("S5", `DATA_STATES.${chr}.res.${id} 标了 skillPool:true，但 ${chr} 没有任何技能的 resName === "${label}"`
        + ` —— 倍率池不会读它（写而不读）`);
    }
  }
  const used = new Set(), flagsUsed = new Set();
  for (const [i, rule] of (st.rules || []).entries()) {
    const tag = `DATA_STATES.${chr}.rules[${i}]`;
    // gate 是单个 {res,min/max/eq}，不是资源袋
    if (rule.gate) {
      if (!rule.gate.res) hard("S5", `${tag} gate 缺 res`);
      else if (!resIds.includes(rule.gate.res)) hard("S5", `${tag} gate.res="${rule.gate.res}" 未在 res 里声明`);
      for (const k of Object.keys(rule.gate)) if (!["res", "min", "max", "eq", "note"].includes(k)) warn("S5", `${tag} gate 有未知键 "${k}"`);
    }
    // take / gain / use 的键必须是资源
    for (const bag of [rule.take, rule.gain, rule.use]) {
      if (!bag) continue;
      for (const [k, v] of Object.entries(bag)) {
        if (!resIds.includes(k)) hard("S5", `${tag} 把未声明的 "${k}" 当资源用（take/gain/use）`);
        else if (!flags.includes(k)) used.add(k);
        if (rule.use && !bag[k + "\u0000__"]) {
          // use 的值必须写成 "<zone>:<expr>"
          const z = String(v).split(":")[0];
          if (!ZONES_ADD.includes(z)) {
            hard("S5", `${tag} use.${k}="${String(v).slice(0, 24)}…" 前半段不是合法乘区（应写 "<zone>:<表达式>"；`
              + `加算侧只认 ${ZONES_ADD.length} 个，见 data\\枚举-乘区.js）`);
          }
        }
      }
    }
    // add 的键必须是**加算侧**乘区
    //   ★ v400（校验盲区 2）：以前这里用宽词表 → 写 `add:{effectdeep:…}` 会静默丢弃却校验通过。
    //     现在按 ZONES_ADD（= 引擎 `_ma` 循环的 23 个）判，写了 buff 专属的那 6 个直接报硬错误。
    if (rule.add) {
      for (const [k, v] of Object.entries(rule.add)) {
        if (!ZONES_ADD.includes(k)) {
          hard("S5", `${tag} add 的键 "${k}" 不在加算侧乘区词表（${ZONES_ADD.length} 个，data\\枚举-乘区.js → add）；`
            + (ZONES_ALL.includes(k)
              ? `「${k}」只能通过 buff/emit 写（加算侧没有通路，写了会被静默丢弃）`
              : "引擎没有这个乘区（乘算用 mult，加算用 multAdd）"));
        }
        const expr = String(v);
        for (const m of expr.matchAll(/res\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
          if (!resIds.includes(m[1])) hard("S5", `${tag} add 表达式引用了未声明的资源 res.${m[1]}`);
          else used.add(m[1]);
        }
      }
    }
    // set / clear 的键：资源或标志位
    const stepKeys = [...Object.keys(rule.set || {}), ...(Array.isArray(rule.clear) ? rule.clear : [])];
    for (const k of stepKeys) {
      if (!resIds.includes(k)) warn("S5", `${tag} 的 set/clear 提到 "${k}"，但它没在 res 里声明（是标志位请写 {flag:true}）`);
      else if (flags.includes(k)) flagsUsed.add(k);
      else used.add(k);
    }
    // 表达式中出现的 res.xxx 也要登记
    for (const bag of [rule.set, rule.gain, rule.take]) {
      for (const v of Object.values(bag || {})) {
        for (const m of String(v).matchAll(/res\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
          if (!resIds.includes(m[1])) hard("S5", `${tag} 表达式引用了未声明的资源 res.${m[1]}`);
          else used.add(m[1]);
        }
      }
    }
    // ★ v409 迁移批 3a（26 号 §4.19 D64）：**「队伍向」原语 `team.*` 的拼写校验** + buff 里的表达式也要登记资源。
    //   `team.xxx` 写错（如 `team.exceptt`）= 运行时 TypeError，会让整条模拟静默失效，必须在契约层拦住。
    for (const s of [rule.if].concat(_buffStrs(rule))) {
      if (typeof s !== "string") continue;
      for (const m of s.matchAll(/\bteam\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (TEAM_API.indexOf(m[1]) < 0) {
          hard("S5", `${tag} 用了不存在的队伍向原语 team.${m[1]}（可用：${TEAM_API.join(" / ")}）`);
        }
      }
      for (const m of s.matchAll(/res\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (!resIds.includes(m[1])) hard("S5", `${tag} 表达式引用了未声明的资源 res.${m[1]}`);
        else used.add(m[1]);
      }
    }
    // ★ v410 迁移批 3b（26 号 §4.20 D69）：**`buff[].id` 模板**的三条契约（与引擎 `Mech.buffIdIssues` 同一套判据）
    //   ① 模板必须与「按受益者建实例」的归属（`forChr` / `forNext`）一起写 —— 否则 `{forChr}` 是空串；
    //   ② 模板里的变量必须在白名单里（拼错 = 运行时 ReferenceError = 整条模拟静默失效）；
    //   ③ 生成的 id **不能与静态 BUFFS 撞名**（本仓库口径：把模板的 `{…}` 当通配 `.+` 与静态 id 比 ——
    //      宁可保守拦截，也不让「同名不同义」的条目混进账本）。
    for (const bf of (rule.buff || [])) {
      // ★ J-47：规则侧与静态侧共用同一可选门槛契约（当前生产件仅 ygyczy 静态条目使用）。
      if (bf && bf.requireSkill != null && (!bf.forNext || typeof bf.requireSkill !== "string" || !bf.requireSkill.trim())) {
        hard("S5", `${tag} buff.requireSkill 必须是非空技能码 glob，且只能与 forNext:true 同用`);
      }
      if (bf && bf.offOnLeave && !bf.forChr && !bf.forNext) {
        hard("S5", `${tag} buff.offOnLeave 必须与 forChr / forNext 同用（离场判据需要实际受益人）`);
      }
      const idTpl = bf && bf.id;
      if (typeof idTpl !== "string" || idTpl.indexOf("{") < 0) continue;
      if (!bf.forChr && !bf.forNext) {
        hard("S5", `${tag} buff.id="${idTpl}" 用了模板但没写 forChr / forNext（按受益者建实例）→ {forChr} 会是空串`);
      }
      const _stripped = idTpl.replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""');
      for (const bm of _stripped.matchAll(/\{([^}]+)\}/g)) {
        const expr = bm[1]
          .replace(/\bres\.[A-Za-z_][A-Za-z0-9_]*/g, " 0 ")
          .replace(/\bteam\.[A-Za-z_][A-Za-z0-9_]*/g, " 0 ");
        for (const im of expr.matchAll(/(?<![.\w])([A-Za-z_][A-Za-z0-9_]*)/g)) {
          if (ID_TPL_VARS.indexOf(im[1]) < 0) {
            hard("S5", `${tag} buff.id 模板里的变量 "${im[1]}" 不存在（可用：${ID_TPL_VARS.slice(0, 10).join(" / ")} …）`);
          }
        }
      }
      const _parts = idTpl.split(/(\{[^}]*\})/);
      const _rx = new RegExp("^" + _parts.map(function (p) {
        return p.charAt(0) === "{" ? ".+" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }).join("") + "$");
      for (const b of BUFFS) {
        if (b && typeof b.id === "string" && _rx.test(b.id)) {
          hard("S5", `${tag} buff.id="${idTpl}" 模板生成的名字与静态条目 "${b.id}" 撞名（换一个前缀，别和静态 BUFFS 同名）`);
        }
      }
    }
    // ★ v412 迁移批 3d（26 号 §4.21 D78）：**主动引爆 `rule.burst`** 与 **跨系统写 `rule.write`** 的形状契约。
    //   参数拼错（`layer` / `removeStacks` / `harmGuage`）在运行时是「静默不生效」或「静默丢弃」——
    //   这一档就是把它变成硬错误。三条：
    //     ① `burst` 只能挂在 `phase:"afterEffects"`（引擎只有这一档会执行它；`write` 见 ③）；
    //     ② `burst` 的键必须在白名单里，`effect` 必填且是枚举里的效应名，`layers` ∈ "cap" / 数字表达式，
    //        `remove` / `notify` 必须是布尔，`multAdd` 必须是数字表达式，
    //        `takeTrail` 必须是非空字符串（v543：先整条移除目标侧计数器，层数进 `trailTaken`）；
    //        `keepTrail` 必须是表达式字符串（v556：这一次**只读层数、不移除** = 「不消耗轨迹」）；
    //     ② `burst` 的键必须在白名单里，`effect` 必填且是枚举里的效应名，`layers` ∈ "cap" / 数字表达式，
    //        `remove` / `notify` 必须是布尔，`multAdd` 必须是数字表达式，
    //        `takeTrail` 必须是非空字符串（v543：先整条移除目标侧计数器，层数进 `trailTaken`）；
    //        `keepTrail` 必须是表达式字符串（v556：这一次**只读层数、不移除** = 「不消耗轨迹」）；
    //     ③ `write` 的键必须在白名单里（`harmGauge`/`harmGaugeAdd` 偏谐值槽 / `concerto` 协奏能量 /
    //        `targetClear` 当前目标状态）；偏谐槽与目标状态写在 afterEffects 或轴级事件档（七类），
    //        `concerto` 另支持 pre / preAny（C675：事件档由 `_fireEvent` 提供真实 hooks）。
    // ★ parallel/evwrite（C675）：五类事件复用 `_writeDo`，开放同一组写目标；命中上下文字段仍由矩阵拒绝。
    // ★ parallel/down（C682）：第七类 `down` 走同一个 `_writeDo`（同一份判据，不另开白名单）。
    //   ★ parallel/switchtarget（C681）：`switchTarget` 是第六类轴级事件（同一套派发器）⇒ 同一组写目标。
    //   ★ parallel/event-dodge-success（C830）：`dodgeSuccess` 是**引擎自动 emit** 的派生前置事件（没有轴行），
    //     但它走**同一个** `Mech.eventStep` 派发器 ⇒ 写目标与七类轴级事件逐字相同（`_writeDo` + hooks 同源）。
    const _eventWrite = ["damaged", "revive", "fieldEnter", "modeSwitch", "lockOn", "switchTarget", "down", "dodgeSuccess"].includes(rule.on)
      && (rule.phase == null || rule.phase === "pre");
    const WRITE_ALLOWED = {
      harmGauge: _eventWrite ? ["afterEffects", "event"] : ["afterEffects"],
      harmGaugeAdd: _eventWrite ? ["afterEffects", "event"] : ["afterEffects"],
      concerto: _eventWrite ? ["pre", "preAny", "afterEffects", "event"] : ["pre", "preAny", "afterEffects"],
      targetClear: _eventWrite ? ["afterEffects", "event"] : ["afterEffects"],
    };
    if (rule.burst || rule.write) {
      const _isExprLike = (v) => isNum(Number(v)) || (typeof v === "string" && v.trim() !== "");
      // `burst` 只在 afterEffects 有意义（引爆是效应结算的产物）；`write` 按目标分档（见上表）
      if (rule.burst && rule.phase !== "afterEffects") {
        hard("S5", `${tag} burst 只能写在 phase:"afterEffects"（引爆是效应结算的产物，别的档拿不到 → 永不执行）`);
      }
      if (rule.write) {
        for (const k of Object.keys(rule.write)) {
          if (!WRITE_ALLOWED[k]) {
            hard("S5", `${tag} write 有未知目标 "${k}"（跨系统写只有 harmGauge/harmGaugeAdd = 偏谐值槽 / concerto = 协奏能量 / targetClear = 当前目标状态；新增通路要先在引擎里实现）`);
            continue;
          }
          const _phaseOk = _eventWrite ? "event" : rule.phase;
          if (!WRITE_ALLOWED[k].includes(_phaseOk)) {
            hard("S5", `${tag} write.${k} 只能写在 phase:"${WRITE_ALLOWED[k].join(`" / "`)}"（别的档没有这条通路 → 运行时进 __WRITE_MISS）`);
          }
          if (k === "harmGauge") {
            const hv = rule.write[k];
            if (hv != null && String(hv) !== "max" && !_isExprLike(hv)) hard("S5", `${tag} write.harmGauge 只能写 "max" 或数字/表达式`);
          } else if (String(rule.write[k]) === "max") {
            hard("S5", `${tag} write.${k} 不能写 "max"（只有 harmGauge 有「写满」语义）`);
          } else if (!_isExprLike(rule.write[k])) {
            hard("S5", `${tag} write.${k} 必须是数字/表达式`);
          }
        }
      }
      if (rule.burst) {
        for (const k of Object.keys(rule.burst)) {
          if (!["effect", "layers", "remove", "multAdd", "notify", "takeTrail", "keepTrail"].includes(k)) {
            hard("S5", `${tag} burst 有未知参数 "${k}"（可用：effect / layers / remove / multAdd / notify / takeTrail / keepTrail）`);
          }
        }
        if (!rule.burst.effect) hard("S5", `${tag} burst 缺 effect（要引爆哪个效应）`);
        else if (!EFFECTS.includes(String(rule.burst.effect))) {
          hard("S5", `${tag} burst.effect="${rule.burst.effect}" 不是枚举里的效应名（可用：${EFFECTS.join(" / ")}）`);
        }
        if (rule.burst.layers != null && String(rule.burst.layers) !== "cap" && !_isExprLike(rule.burst.layers)) {
          hard("S5", `${tag} burst.layers="${rule.burst.layers}" 只能写 "cap" 或数字/表达式`);
        }
        for (const bk of ["remove", "notify"]) {
          if (rule.burst[bk] != null && typeof rule.burst[bk] !== "boolean") {
            hard("S5", `${tag} burst.${bk} 必须是布尔（写 "${rule.burst[bk]}" 会被当成真值，语义含混）`);
          }
        }
        if (rule.burst.multAdd != null && !_isExprLike(rule.burst.multAdd)) {
          hard("S5", `${tag} burst.multAdd 必须是数字/表达式`);
        }
        // ★ v543（J-109）：`takeTrail` = 「先整条移除**目标侧**的某个计数器（层数进 `trailTaken`）」
        //   只接受非空字符串（要一个目标状态名）；写错名字不会报错、只是永远取不到 ⇒ 判硬错误。
        if (rule.burst.takeTrail != null) {
          if (typeof rule.burst.takeTrail !== "string" || !rule.burst.takeTrail.trim()) {
            hard("S5", `${tag} burst.takeTrail 必须是非空字符串（目标侧状态名，如 "聚爆轨迹"）`);
          }
        }
        // ★ v556（J-109）：`keepTrail` = 「这一次**只读层数、不移除**」（原文「不消耗震谐轨迹/聚爆轨迹」）。
        //   写错（布尔 true / 写成字符串 "false" 之类）都会让判据恒真或恒假 ⇒ 静默改变整条机制，判硬错误。
        if (rule.burst.keepTrail != null) {
          if (typeof rule.burst.keepTrail !== "string" || !rule.burst.keepTrail.trim()) {
            hard("S5", `${tag} burst.keepTrail 必须是表达式字符串（如 "res.free && t < res.freeUntil"）`);
          } else if (!_isExprLike(rule.burst.keepTrail)) {
            hard("S5", `${tag} burst.keepTrail="${String(rule.burst.keepTrail).slice(0, 24)}…" 不是合法表达式`);
          } else if (rule.burst.takeTrail == null) {
            hard("S5", `${tag} burst.keepTrail 必须与 takeTrail 一起写（要保留的是哪个目标侧计数器？）`);
          }
        }
      }
    }
  }
  for (const id of resIds) {
    if (flags.includes(id)) { if (!flagsUsed.has(id)) warn("S5", `DATA_STATES.${chr}.res.${id} 是标志位但没有任何规则 set/clear 它`); continue; }
    if (stackBoxes.includes(id)) continue;    // ★ C685：带 buff[] 的容器由 stackStep 每事件重写（见上）
    if (spRes.includes(id)) continue;         // ★ multiplier-pool-resources：读者 = 引擎的倍率池（上面已核 resName 对齐）
    if (!used.has(id)) warn("S5", `DATA_STATES.${chr}.res.${id} 声明了但从没被任何规则引用（死声明）`);
  }
  // ---------------------------------------------------------------- S5 · autoConsume（★ parallel/heart · C688）
  //  【敕令】这类「资源自动消费」的**声明侧契约**：引擎的执行器只读这张表（`runSimulation` 的
  //  `_consumeSpecs`），因此拼错一个键 = **整条机制静默失效**（不报错、不警告、数字就是不动），
  //  与 D173/§4.46 的「写进去没人读」同族。六条判据：
  //    ① 只认六个键（多写的没人读）；② `stack` 必须是已声明的资源；③ `emit` 必须是该角色技能库里的 code；
  //    ④ `armWindow` / `bucket` / `interval` 必须是正数；⑤ `excludeSelf` 必须是布尔；
  //    ⑥ 必须写 `why`（写不出原文依据 = 不许接）。
  if (st.autoConsume) {
    const ac = st.autoConsume;
    const at = `DATA_STATES.${chr}.autoConsume`;
    for (const k of Object.keys(ac)) {
      if (["stack", "emit", "armWindow", "bucket", "interval", "excludeSelf", "why"].indexOf(k) < 0) {
        hard("S5", `${at} 有未知键 "${k}"（可用：stack / emit / armWindow / bucket / interval / excludeSelf / why）`);
      }
    }
    if (!ac.stack || !resIds.includes(ac.stack)) hard("S5", `${at}.stack="${ac.stack}" 不是已声明的资源（引擎读不到层数 ⇒ 机制恒不生效）`);
    if (!ac.emit || !codesOf(chr).includes(String(ac.emit))) hard("S5", `${at}.emit="${ac.emit}" 不在 ${chr} 的技能库里（每次消费都会打到一条空技能）`);
    for (const k of ["armWindow", "bucket", "interval"]) {
      if (ac[k] != null && (!isNum(Number(ac[k])) || Number(ac[k]) <= 0)) hard("S5", `${at}.${k} 必须是正数（当前 ${ac[k]}）`);
    }
    if (ac.excludeSelf != null && typeof ac.excludeSelf !== "boolean") hard("S5", `${at}.excludeSelf 必须是布尔值`);
    if (!ac.why) warn("S5", `${at} 缺 why（写不出原文依据）`);
  }
  // ---------------------------------------------------------------- S5 · autoSeq（★ parallel/suisiui · C697）
  //  【仙游碧落】的「定时派生序列」**声明侧契约**：引擎执行器（`runSimulation` 的 `_seqSpecs` /
  //  `_seqArm` / `_seqTick`）只读这张表，拼错一个键 = 整条机制静默失效（不报错、不警告、数字不动），
  //  与 `autoConsume` 同族（D173/§4.46「写进去没人读」）。六条判据：
  //    ① 键白名单（多写的没人读）；② `trigger` / `emit` 必须是该角色技能库里的 code；
  //    ③ `countFrom.tiers` 必须是**升序**的 `[[消耗量, 次数], …]`（≥200→1 / ≥400→2 / ≥600→3），
  //       写反/写重 = 档位静默取错；④ `res` 四个键必须都在 `DATA_STATES[x].res` 里声明过（引擎写不进去 =
  //       世代票恒等 ⇒ 再次延奏作废不了旧排程 ⇒ 多跳）；⑤ `field` 必须是已登记的 `DATA_FIELDS` id
  //       （拼错 = `_seqFieldOk` 恒 false ⇒ 一次都不派生）；⑥ 必须写 `why`（写不出原文依据 = 不许接）。
  if (st.autoSeq) {
    const at = `DATA_STATES.${chr}.autoSeq`;
    if (!Array.isArray(st.autoSeq)) hard("S5", `${at} 必须是数组`);
    const FIELD_IDS = (W.DATA_FIELDS || []).map((d) => String((d || {}).id || ""));
    const SEQ_KEYS = ["id", "trigger", "emit", "field", "pauseOnField", "countFrom", "res", "note", "why"];
    for (const [si, sp] of (Array.isArray(st.autoSeq) ? st.autoSeq : []).entries()) {
      const s2 = `${at}[${si}]`;
      if (!sp || typeof sp !== "object" || Array.isArray(sp)) { hard("S5", `${s2} 必须是对象`); continue; }
      for (const k of Object.keys(sp)) {
        if (SEQ_KEYS.indexOf(k) < 0) hard("S5", `${s2} 有未知参数 "${k}"（可用：${SEQ_KEYS.join(" / ")}；拼错 = 静默不派生）`);
      }
      if (!sp.id) hard("S5", `${s2} 缺 id`);
      if (!sp.trigger) hard("S5", `${s2} 缺 trigger（起算技能）`);
      else if (!codesOf(chr).includes(String(sp.trigger))) hard("S2", `${s2}.trigger="${sp.trigger}" 不在 ${chr} 的技能库里（永不排程）`);
      if (!sp.emit) hard("S5", `${s2} 缺 emit（每次派生要施放哪条技能）`);
      else if (!codesOf(chr).includes(String(sp.emit))) hard("S2", `${s2}.emit="${sp.emit}" 不在 ${chr} 的技能库里（每次派生都打到一条空技能）`);
      if (sp.field != null && FIELD_IDS.indexOf(String(sp.field)) < 0) {
        hard("S5", `${s2}.field="${sp.field}" 不是已登记的 DATA_FIELDS id（引擎按它判「场地不存在 ⇒ 退出状态」，拼错 = 一次都不派生）`);
      }
      if (sp.pauseOnField !== undefined && typeof sp.pauseOnField !== "boolean") {
        hard("S5", `${s2}.pauseOnField 必须是布尔值`);
      }
      const cf = sp.countFrom;
      if (!cf || typeof cf !== "object" || Array.isArray(cf)) hard("S5", `${s2}.countFrom 必须是对象 { tiers }`);
      else {
        for (const k of Object.keys(cf)) {
          // ★ critical-resource-fix（2026-12-10）：新增 `res` —— 次数上限的来源可以从「轴级输入」下沉到
          //   「声明侧资源」（第一个用户 = 穗穗 `ffxSpent` = 延奏那一刻真的消耗掉的【芳菲信】）。
          //   拼错资源名 ⇒ `_seqRes` 恒 0 ⇒ 一次【翾舞】都不派生（不报错）—— 所以必须在契约层点名。
          if (k !== "tiers" && k !== "res") hard("S5", `${s2}.countFrom 有未知参数 "${k}"（只认 tiers / res）`);
        }
        if (cf.res !== undefined && !resIds.includes(String(cf.res))) {
          hard("S5", `${s2}.countFrom.res="${cf.res}" 不是 DATA_STATES.${chr}.res 里声明过的资源（读出来恒 0 ⇒ 一次都不派生）`);
        }
        const tiers = cf.tiers;
        if (!Array.isArray(tiers) || !tiers.length) hard("S5", `${s2}.countFrom.tiers 必须是非空数组 [[消耗量, 次数], …]`);
        else {
          let prev = -Infinity, prevN = 0;
          for (const [ti, tr] of tiers.entries()) {
            const t3 = `${s2}.countFrom.tiers[${ti}]`;
            if (!Array.isArray(tr) || tr.length !== 2) { hard("S5", `${t3} 必须是 [消耗量, 次数]`); continue; }
            const mn = Number(tr[0]), cn2 = Number(tr[1]);
            if (!(mn > 0)) hard("S5", `${t3}[0] 必须是正的消耗量`);
            if (!(cn2 >= 1) || !Number.isInteger(cn2)) hard("S5", `${t3}[1] 必须是 ≥1 的整数（次数）`);
            if (!(mn > prev)) hard("S5", `${t3} 的消耗量没有**严格升序**（档位会静默取错）`);
            if (!(cn2 > prevN)) hard("S5", `${t3} 的次数没有随档位递增（原文 200/400/600 → 1/2/3）`);
            prev = mn; prevN = cn2;
          }
        }
      }
      const R = sp.res;
      if (!R || typeof R !== "object" || Array.isArray(R)) hard("S5", `${s2}.res 必须是对象 { start, until, gen, done }`);
      else {
        for (const k of Object.keys(R)) {
          if (["start", "until", "gen", "done"].indexOf(k) < 0) hard("S5", `${s2}.res 有未知参数 "${k}"（只认 start / until / gen / done）`);
        }
        for (const k of ["start", "until", "gen", "done"]) {
          if (!R[k] || !resIds.includes(String(R[k]))) {
            hard("S5", `${s2}.res.${k}="${R[k]}" 不是 DATA_STATES.${chr}.res 里声明过的资源（引擎写不进去 ⇒ 排程票恒等/世代作废不了）`);
          }
        }
      }
      if (!sp.why) warn("S5", `${s2} 缺 why（写不出原文依据）`);
    }
  }
}

// ---------------------------------------------------------------- v418 迁移批 4-4：声明式效应结算契约
//   ★ 为什么在契约层：这四个原语写错**都不报错、只是数字悄悄变** ——
//     `settleMod.effect` 拼错 = 该效应从来不被修饰（dot 照旧扣层、主动结算不暴击）；
//     `settle.mult` 写成 `0.42 × res.txy`（乘号/拼写） = 运行时表达式炸掉 → 整条模拟静默失效；
//     `write.targetClear` 的名子拼错 = 目标状态永远清不掉（霆心域还能涨，但爆发层数一直留着）；
//     `logEff.fields` 里的 `gained.txy` 写成 `gain.txy` = 账本那一列恒 0（测试与诊断都看不出来）。
//   五条：① settleMod 形状 + 档位；② settle 形状 + 档位；③ logEff 形状 + 档位；
//        ④ write.targetClear 必须是已登记的目标状态名；⑤ 表达式侧的 `settle.*` / `gained.*` 引用。
const TARGET_STATES = EFFECTS.concat(["电磁爆发", "震谐·干涉", "集谐·干涉", "骇破·干涉", "干涉标记", "观测标记", "霜结"]);
const SETTLE_API = ["dmg", "n", "names", "gain", "ticks", "stacks", "hit"];
const _isExpr = (v) => isNum(Number(v)) || (typeof v === "string" && v.trim() !== "");
for (const chr in STATES) {
  const def = STATES[chr];
  if (!def || !Array.isArray(def.rules)) continue;
  const resIds = Object.keys(def.res || {});
  const numOrFlag = new Set(resIds);
  for (let i = 0; i < def.rules.length; i++) {
    const rule = def.rules[i];
    if (!rule || typeof rule !== "object") continue;
    const tag = `DATA_STATES.${chr}.rules[${i}]`;
    const phase = rule.phase || ((rule.add || rule.use) ? "before" : "pre");
    // ① settleMod（结算修饰）
    if (rule.settleMod) {
      const sm = rule.settleMod;
      if (phase !== "pre") hard("S5", `${tag} settleMod 只能写在 phase:"pre"（引擎只在 pre 档收集修饰，别的档永不生效）`);
      for (const k of Object.keys(sm)) {
        if (!["effect", "noDecay", "crit", "note"].includes(k)) {
          hard("S5", `${tag} settleMod 有未知参数 "${k}"（可用：effect / noDecay / crit / note）`);
        }
      }
      const eff = sm.effect;
      if (!eff) hard("S5", `${tag} settleMod 缺 effect（要修饰哪个效应）`);
      else if (typeof eff === "string" && eff.indexOf("{") < 0 && !EFFECTS.includes(eff)) {
        hard("S5", `${tag} settleMod.effect="${eff}" 不是枚举里的效应名（可用：${EFFECTS.join(" / ")}）`);
      }
      if (sm.noDecay != null && typeof sm.noDecay !== "boolean") hard("S5", `${tag} settleMod.noDecay 必须是布尔`);
      if (sm.crit) {
        if (typeof sm.crit !== "object" || Array.isArray(sm.crit)) {
          hard("S5", `${tag} settleMod.crit 必须是 { rate, dmg }（暴击率 / 暴击伤害倍率）`);
        } else {
          for (const k of Object.keys(sm.crit)) {
            if (!["rate", "dmg"].includes(k)) hard("S5", `${tag} settleMod.crit 有未知参数 "${k}"（可用：rate / dmg）`);
          }
          if (!_isExpr(sm.crit.rate)) hard("S5", `${tag} settleMod.crit 缺 rate（暴击率）`);
          if (!_isExpr(sm.crit.dmg)) hard("S5", `${tag} settleMod.crit 缺 dmg（暴击伤害倍率，2.3 = 230%）`);
        }
      }
      if (!sm.noDecay && !sm.crit) warn("S5", `${tag} settleMod 既没 noDecay 也没 crit（这条等于没写）`);
    }
    // ② settle（主动结算一次）
    if (rule.settle) {
      const stl = rule.settle;
      if (rule.on !== "hit" || phase !== "settle") {
        hard("S5", `${tag} settle 必须写成 on:"hit" + phase:"settle"（引擎只在这一档执行；别的档永不结算）`);
      }
      for (const k of Object.keys(stl)) {
        if (!["effect", "layers", "mult", "crit", "log", "note"].includes(k)) {
          hard("S5", `${tag} settle 有未知参数 "${k}"（可用：effect / layers / mult / crit / log / note）`);
        }
      }
      const eff = stl.effect;
      if (!eff) hard("S5", `${tag} settle 缺 effect（结算哪个效应）`);
      else if (typeof eff === "string" && eff.indexOf("{") < 0 && !EFFECTS.includes(eff)) {
        hard("S5", `${tag} settle.effect="${eff}" 不是枚举里的效应名（可用：${EFFECTS.join(" / ")}）`);
      }
      if (stl.layers != null && stl.layers !== "cur" && stl.layers !== "cap") {
        // 只接受「数字」或「含运算符/成员访问的表达式」——光秃秃的标识符（`curl` / `cape`）一定是把
        // "cur" / "cap" 拼错了：运行时 `Number(undefined)` = NaN → 整条结算静默返回 null。
        const _ls = String(stl.layers);
        const _looksExpr = isNum(Number(_ls)) || /[.+\-*/()\d]/.test(_ls);
        if (typeof stl.layers !== "string" || !_looksExpr) {
          hard("S5", `${tag} settle.layers="${_ls}" 只能写 "cur" / "cap" / 数字 / 含运算符的表达式（看起来是把 cur / cap 拼错了）`);
        }
      }
      if (stl.mult != null && !_isExpr(stl.mult)) hard("S5", `${tag} settle.mult 必须是数字表达式（倍率整体缩放）`);
      if (stl.crit != null && typeof stl.crit !== "boolean") hard("S5", `${tag} settle.crit 必须是布尔`);
      if (stl.log) {
        for (const k of Object.keys(stl.log)) {
          if (!["tag", "fields"].includes(k)) hard("S5", `${tag} settle.log 有未知键 "${k}"（可用：tag / fields）`);
        }
        if (stl.log.tag != null && (typeof stl.log.tag !== "string" || !stl.log.tag.trim())) {
          hard("S5", `${tag} settle.log.tag 必须是非空字符串（明细上的标记名）`);
        }
      }
    }
    // ③ logEff（效应侧的账本明细，不带伤害）
    if (rule.logEff) {
      const lg = rule.logEff;
      if (rule.on !== "hit" || phase !== "afterEffects") {
        hard("S5", `${tag} logEff 只能写在 on:"hit" + phase:"afterEffects"（要读 gained / cleared，别的档读不到）`);
      }
      for (const k of Object.keys(lg)) {
        if (!["name", "tag", "stacks", "ticks", "fields", "note"].includes(k)) {
          hard("S5", `${tag} logEff 有未知参数 "${k}"（可用：name / tag / stacks / ticks / fields / note）`);
        }
      }
      if (!lg.name) hard("S5", `${tag} logEff 缺 name（明细里的名字）`);
    }
    // ④ write.targetClear
    if (rule.write && rule.write.targetClear != null) {
      // ★ parallel/event-dodge-success（C830）：`dodgeSuccess` 与七类轴级事件同一套事件档（`eventStep` + `_writeDo`），
      //   目标状态表就是当前目标 ⇒ 同一格可用（不另开白名单）。
      if (phase !== "afterEffects" && !(["damaged", "revive", "fieldEnter", "modeSwitch", "lockOn", "switchTarget", "down", "dodgeSuccess"].includes(rule.on) && phase === "pre")) hard("S5", `${tag} write.targetClear 只能写在 phase:"afterEffects" 或七类轴级事件 / dodgeSuccess 档（别的档拿不到目标状态）`);
      const nm = rule.write.targetClear;
      if (typeof nm !== "string" || !nm.trim()) hard("S5", `${tag} write.targetClear 必须是非空的目标状态名`);
      else if (nm.indexOf("{") < 0 && TARGET_STATES.indexOf(nm) < 0) {
        hard("S5", `${tag} write.targetClear="${nm}" 不在已登记的目标状态名里（可用：${TARGET_STATES.join(" / ")}）`);
      }
    }
    // ⑤ 表达式里 `settle.*` / `gained.*` 的引用
    for (const s of [rule.if].concat(_buffStrs(rule))) {
      if (typeof s !== "string") continue;
      for (const m of s.matchAll(/\bsettle\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (SETTLE_API.indexOf(m[1]) < 0) {
          hard("S5", `${tag} 用了不存在的结算返回值成员 settle.${m[1]}（可用：${SETTLE_API.join(" / ")}）`);
        }
        if (phase !== "afterEffects") {
          hard("S5", `${tag} 在 phase:"${phase}" 里读了 settle.${m[1]}（结算返回值只有 afterEffects 档有真值，别处恒 0）`);
        }
      }
      for (const m of s.matchAll(/settle\.(gain|ticks|stacks|hit)\(\s*["']([^"']+)["']\s*\)/g)) {
        if (TARGET_STATES.indexOf(m[2]) < 0) {
          hard("S5", `${tag} settle.${m[1]}("${m[2]}") 的名字不在已登记的状态名里（写错 = 永远返回 0，机制静默不生效）`);
        }
      }
      for (const m of s.matchAll(/\bgained\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (!numOrFlag.has(m[1])) hard("S5", `${tag} 读了 gained.${m[1]}，但它不是本角色声明的资源`);
      }
    }
  }
}

// ---------------------------------------------------------------- v415 迁移批 4-1：声明式场地契约（DATA_FIELDS）
//   ★ 为什么在这层：场地写错一样**不报错、只是数字悄悄变**——
//     `owner` 拼错 = 场地永远不建（全队拿不到星域双暴）；`open.when.skill` 写错 = 永不展开；
//     `gate` 里的 id 拼错 = 段位门挂不上去（条目按自己的 dur 走，1 链最后 10 秒静默丢失，见 80 号 §3.3）；
//     `who` 写错（比如 advance 用了 "owner"）= 队友变奏不再进段（少第 2/3 段）。
//     这些都必须在契约层变成硬错误。五条：
//     ① 键白名单 + `id`/`owner`/`dur` 必填，`owner` 必须是已知角色；
//     ② 触发（open/advance/close）的 `who` 只能是 owner / any，`when` 里的技能 code 必须在**归属角色**的技能库里；
//     ③ `gate` 的每个 id 必须真的在静态 BUFFS 里，值必须是 ≥1 的整数（段位从 1 起）；
//     ④ 同一条目不能同时被两块场地门管（两把尺子量同一条 → 后一块静默覆盖前一块）；
//     ⑤ `DATA_STATES` 规则表达式里的 `field.<id>` 必须是本表声明的场地（拼错 = 读到零值场地）。
const FIELDS = W.DATA_FIELDS || [];
const FIELD_API = ["stage", "stageBefore", "open", "peak", "opens", "vars", "endedBy", "start", "until", "chain", "dur"];
const FIELD_KEYS = ["id", "owner", "dur", "open", "advance", "close", "expire", "gate", "why", "note"];
const FIELD_TRIG_KEYS = ["who", "when", "stage", "add", "require", "reason"];
const FIELD_WHEN_KEYS = ["skill", "skills", "stype", "cast"];
const _fx = (v) => isNum(Number(v)) || (typeof v === "string" && v.trim() !== "");   // 数字或非空表达式
const fieldIds = [];
const gateOwner = {};        // 静态条目 id → 管它的场地 id
for (const f of FIELDS) {
  const tag = `DATA_FIELDS["${f.id || "(无 id)"}"]`;
  for (const k of Object.keys(f)) if (!FIELD_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${FIELD_KEYS.join(" / ")}）`);
  if (!f.id) { hard("S5", `${tag} 缺 id`); continue; }
  if (fieldIds.includes(f.id)) hard("S5", `${tag} id 重复（场地名要唯一，表达式按 id 取）`);
  fieldIds.push(f.id);
  if (!f.owner) hard("S5", `${tag} 缺 owner（谁的数据 / 谁施放才展开）`);
  else if (!CHARS.has(f.owner)) hard("S5", `${tag} owner="${f.owner}" 不是已知角色（DATA_CHAR_DB 里没有）`);
  if (f.dur === undefined || f.dur === null) hard("S5", `${tag} 缺 dur（一次展开持续多少秒）`);
  else if (!_fx(f.dur)) hard("S5", `${tag} dur="${f.dur}" 不是数字/表达式`);
  const ownerCodes = f.owner ? codesOf(f.owner) : [];
  const trigs = [];
  if (f.open) trigs.push(["open", f.open]);
  if (f.advance) trigs.push(["advance", f.advance]);
  if (f.close) for (const c of (Array.isArray(f.close) ? f.close : [f.close])) trigs.push(["close[]", c]);
  for (const [k, tr] of trigs) {
    for (const tk of Object.keys(tr)) if (!FIELD_TRIG_KEYS.includes(tk)) hard("S5", `${tag}.${k} 有未知参数 "${tk}"（可用：${FIELD_TRIG_KEYS.join(" / ")}）`);
    if (tr.who !== undefined && tr.who !== "owner" && tr.who !== "any") {
      hard("S5", `${tag}.${k}.who="${tr.who}" 只能是 "owner"（只有归属角色施放才算）或 "any"（谁施放都算）`);
    }
    if (tr.when) {
      for (const wk of Object.keys(tr.when)) if (!FIELD_WHEN_KEYS.includes(wk)) hard("S5", `${tag}.${k}.when 有未知键 "${wk}"（可用：${FIELD_WHEN_KEYS.join(" / ")}）`);
      const refs = [];
      if (tr.when.skill) refs.push(tr.when.skill);
      if (Array.isArray(tr.when.skills)) refs.push(...tr.when.skills);
      for (const c of refs) {
        if (ownerCodes.length && ownerCodes.indexOf(c) < 0) {
          hard("S5", `${tag}.${k}.when 的技能 "${c}" 不在 owner（${f.owner}）的技能库里（触发点写错 = 永不触发）`);
        }
      }
      if (tr.when.stype && !TYPES.includes(tr.when.stype)) warn("S5", `${tag}.${k}.when.stype="${tr.when.stype}" 不在类型枚举里`);
      for (const c of (Array.isArray(tr.when.cast) ? tr.when.cast : (tr.when.cast ? [tr.when.cast] : []))) {
        if (!TYPES.includes(c)) warn("S5", `${tag}.${k}.when.cast="${c}" 不在类型枚举里`);
      }
    }
  }
  if (f.advance && f.advance.add !== undefined && !_fx(f.advance.add)) hard("S5", `${tag}.advance.add 必须是数字/表达式`);
  if (!f.open && !f.advance) warn("S5", `${tag} 既没有 open 也没有 advance（这块场地永远不会动）`);
  if (f.gate) {
    for (const [bid, need] of Object.entries(f.gate)) {
      const b = BUFFS.find(x => x && x.id === bid);
      if (!b) { hard("S5", `${tag}.gate["${bid}"] 在静态 BUFFS 里不存在（段位门会挂空）`); continue; }
      if (!(Number.isInteger(Number(need)) && Number(need) >= 1)) hard("S5", `${tag}.gate["${bid}"] = ${need} 必须是 ≥1 的整数（段位从 1 起）`);
      if (gateOwner[bid] && gateOwner[bid] !== f.id) {
        hard("S5", `静态条目 "${bid}" 同时被两块场地门管（${gateOwner[bid]} / ${f.id}）—— 后一块会静默覆盖前一块`);
      }
      gateOwner[bid] = f.id;
    }
  }
}
// ⑤ 规则表达式里的 `field.<id>` 必须是已声明的场地，成员也必须在白名单里（拼错 = 零值场地，静默）
for (const chr of Object.keys(STATES)) {
  if (chr.startsWith("_")) continue;
  for (const [i, rule] of ((STATES[chr] || {}).rules || []).entries()) {
    for (const s of [rule.if, rule.set && JSON.stringify(rule.set), ..._buffStrs(rule)]) {
      if (typeof s !== "string") continue;
      for (const m of s.matchAll(/\bfield\.([^.\s,)\]}]+)\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (fieldIds.indexOf(m[1]) < 0) {
          hard("S5", `DATA_STATES.${chr}.rules[${i}] 引用了不存在的场地 field.${m[1]}（已声明：${fieldIds.join(" / ") || "无"}）`);
        } else if (FIELD_API.indexOf(m[2]) < 0) {
          hard("S5", `DATA_STATES.${chr}.rules[${i}] 读了场地的不存在成员 field.${m[1]}.${m[2]}（可用：${FIELD_API.slice(0, 8).join(" / ")} …）`);
        }
      }
    }
  }
}

// ★ v481：**通用声明块**的规则同样要过「场地拼写」这一关（`field.<id>.<成员>` 写错 = 读到零值场地，静默）
for (const g of (W.DATA_STATES_GENERIC || [])) {
  const gtag = `DATA_STATES_GENERIC["${String((g && g.id) || "?")}"]`;
  for (const [i, rule] of (g.rules || []).entries()) {
    for (const s of [rule.if, rule.set && JSON.stringify(rule.set), ..._buffStrs(rule)]) {
      if (typeof s !== "string") continue;
      for (const m of s.matchAll(/\bfield\.([^.\s,)\]}]+)\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (fieldIds.indexOf(m[1]) < 0) {
          hard("S5", `${gtag}.rules[${i}] 引用了不存在的场地 field.${m[1]}（已声明：${fieldIds.join(" / ") || "无"}）`);
        } else if (FIELD_API.indexOf(m[2]) < 0) {
          hard("S5", `${gtag}.rules[${i}] 读了场地的不存在成员 field.${m[1]}.${m[2]}（可用：${FIELD_API.slice(0, 8).join(" / ")} …）`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------- v414 迁移批 3f 的四个原语契约
//   ★ 为什么都放在契约层：这四个原语**写错了都不报错，只是数字悄悄变**（`tick` 少跳、`seq` 判不出组合、
//     `panel.*` 在别的档恒为 0、`repeat.byChain.count` 拼错 = 段数不涨）—— 正是「时序/序列型机制」
//     最容易「数字看着对、机制其实没跑」的地方（26 号 §4.24 D87~D90）。
//   ① `panel.*`：只在 `before` / `beforeHit` 两档有真值（引擎 `_PANEL_CTX` 只在 `Engine.Damage.hit` 里设），
//      写在别的档 = 恒 0 → 硬错误；引用的成员也必须在白名单里（`panel.lif` 拼错 = NaN = 静默）。
//   ② `seq`：`def.seq` 是「名单 → {max}」的字典；规则的 `seqPush.list` 必须是已声明名单，
//      `seqClear` 里的名字同样；表达式里的 `seq.<成员>` 必须在白名单（`seq.n/max/pairs/count/codes` 或某张名单）。
//   ③ `tick`：键白名单 + `every>0` + `untilRes`/`lastRes` 必须是**数字资源** + `hit.skill` 必须在技能库里
//      （S2）。写错 = 永不跳或跳在错的地方。
//   ④ `target.log` / `targets[].log`：账本明细（旧内联的 `effDetail.push`）形状 —— `from` 必填。
const PANEL_API = ["life", "lifeBase", "atk", "def", "crit", "cdm", "er", "hb"];
      //   ★ v485（112 号 J-34）：`hb` = 本击受益者本人的【谐度破坏增幅】点数（`ECHO_CONFIG[chr].harmBoost`，
      //     缺省 10）。**唯一算式** `_hbOf()`（html 命中内的 `_hbOf`：面板快照 / `hbAdd` 换算 / 集谐干涉 `_hb`
      //     三处共用）。与其余 7 项同一约束：**只有 before / beforeHit 两档有真值**，别的档读到 `_ZERO_PANEL.hb = 0`
      //     —— 所以本清单 + 上面那道 `ph` 判据就是它的「装牙」：写在 hit/pre、hit/after 等档 ⇒ 这里判**硬错误**。
      //     ⚠ 别拿 `harmBoost`（env 变量）顶替：那个变量只在 `hitAdds` 里被喂真值、`pre`/`post` 档恒 0，
      //       且它不是面板快照（「单位是点数」这一点两边一样，但读数时刻不同）。
const SEQ_API = ["n", "max", "pairs", "codes", "count", "types", "front", "back", "at", "has"];
// ★ v485：**通用声明块**也要过 `panel.*` 这两道（档位 + 成员白名单）——
//   v481 起 `DATA_STATES_GENERIC` 是合法声明来源，但它**不进**下面按角色的 `STATES` 循环 ⇒
//   此前在通用块里写 `panel.hb`（或把成员拼成 `panel.lif`）**一道闸都过不去**（实测：往通用块塞一条
//   `phase:"pre"` + `if:"panel.hb >= 8"` 的规则，schema-check 照样 exit 0）。本批补上，与按角色的那一份
//   同源（同一份 `PANEL_API`、同一条 phase 判据，D173）。
for (const g of (W.DATA_STATES_GENERIC || [])) {
  const gtag = `DATA_STATES_GENERIC["${String((g && g.id) || "?")}"]`;
  for (const [i, rule] of (g.rules || []).entries()) {
    const strs = [rule.if].concat(_buffStrs(rule));
    for (const bag of [rule.add, rule.use]) for (const v of Object.values(bag || {})) strs.push(v);
    for (const s of strs) {
      if (typeof s !== "string" || s.indexOf("panel.") < 0) continue;
      const ph = rule.phase || ((rule.add || rule.use) ? "before" : "pre");
      if (ph !== "before" && ph !== "beforeHit") {
        hard("S5", `${gtag}.rules[${i}] 用了 panel.* 但 phase="${ph}"：面板快照只在命中内（before / beforeHit）有真值，别的档恒为 0`);
      }
      for (const m of s.matchAll(/\bpanel\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (PANEL_API.indexOf(m[1]) < 0) hard("S5", `${gtag}.rules[${i}] 用了不存在的面板成员 panel.${m[1]}（可用：${PANEL_API.join(" / ")}）`);
      }
    }
  }
}
const TICK_KEYS = ["every", "untilRes", "lastRes", "skipAuto", "effect", "hit", "note"];
for (const chr of Object.keys(STATES)) {
  if (chr.startsWith("_")) continue;
  const st = STATES[chr] || {};
  const resIds = Object.keys(st.res || {});
  const numRes = resIds.filter(k => !(st.res[k] || {}).flag);
  const seqNames = Object.keys(st.seq || {});
  const tagR = `DATA_STATES.${chr}`;
  // ② `def.seq` 的形状（★ K1：`types` / `unknown` / `count` 把「有序窗口」升级成「牌型队列」）
  for (const nm of seqNames) {
    const spec = st.seq[nm] || {};
    const sq = `${tagR}.seq.${nm}`;
    if (!(Number(spec.max) >= 1)) hard("S5", `${sq}.max 必须是 ≥1 的整数（窗口长度）`);
    for (const k of Object.keys(spec)) {
      if (!["max", "note", "types", "unknown", "count"].includes(k)) {
        hard("S5", `${sq} 有未知参数 "${k}"（可用：max / note / types / unknown / count）`);
      }
    }
    // ★ K1-a：`types` = 牌型枚举（≥2 项、不重复、非空串）；`unknown` = 「牌型未知」的占位符（不能是真牌型）
    if (spec.types !== undefined) {
      if (!Array.isArray(spec.types) || spec.types.length < 2) hard("S5", `${sq}.types 必须是 ≥2 项的数组（牌型枚举）`);
      else {
        const seen = new Set();
        for (const x of spec.types) {
          if (typeof x !== "string" || !x) hard("S5", `${sq}.types 里每一项都必须是非空字符串（收到 ${JSON.stringify(x)}）`);
          else if (seen.has(x)) hard("S5", `${sq}.types 里 "${x}" 重复（枚举不能有同值）`);
          else seen.add(x);
        }
        if (spec.unknown !== undefined && seen.has(String(spec.unknown))) {
          hard("S5", `${sq}.unknown="${spec.unknown}" 不能是 types 里的真牌型（它是「牌型未知」的占位符）`);
        }
      }
    } else if (spec.unknown !== undefined) {
      hard("S5", `${sq} 声明了 unknown 却没有 types（占位符只在牌型队列里有意义）`);
    }
    // ★ K1-b：`count` = 与计数资源配对（同一个上限；开场按该资源的值补 unknown，两条账才不会一开场就漂）
    if (spec.count !== undefined) {
      if (!spec.types) hard("S5", `${sq}.count 需要同时声明 types（牌型视图必须知道牌型枚举）`);
      const ck = String(spec.count);
      const cr = (st.res || {})[ck] || (st.stack || {})[ck];
      if (!cr) hard("S5", `${sq}.count="${ck}" 不是 ${tagR} 的 res/stack 资源`);
      else {
        if (cr.flag) hard("S5", `${sq}.count="${ck}" 是 flag 资源（牌型队列只能配对数字资源）`);
        const cm = (cr.max == null ? Infinity : Number(cr.max));
        if (!(Number(spec.max) === cm)) {
          hard("S5", `${sq}.max=${spec.max} 与配对资源 ${ck}.max=${cr.max} 不一致（枚数与牌型队列必须同一个上限，否则开场就漂）`);
        }
      }
    }
  }
  for (const [i, rule] of (st.rules || []).entries()) {
    const tag = `${tagR}.rules[${i}]`;
    // ③ `tick`
    if (rule.tick) {
      const tk = rule.tick;
      for (const k of Object.keys(tk)) {
        if (!TICK_KEYS.includes(k)) hard("S5", `${tag}.tick 有未知参数 "${k}"（可用：${TICK_KEYS.join(" / ")}；拼错 = 静默不跳）`);
      }
      if (!(Number(tk.every) > 0)) hard("S5", `${tag}.tick.every 必须是正数（秒）`);
      for (const rk of ["untilRes", "lastRes"]) {
        if (!tk[rk]) hard("S5", `${tag}.tick 缺 ${rk}（窗口截止时刻 / 上次补齐时刻的资源名）`);
        else if (!numRes.includes(String(tk[rk]))) hard("S5", `${tag}.tick.${rk}="${tk[rk]}" 不是已声明的数字资源`);
      }
      if (tk.untilRes && tk.lastRes && String(tk.untilRes) === String(tk.lastRes)) {
        hard("S5", `${tag}.tick 的 untilRes 与 lastRes 不能是同一个资源（一是窗口、一是补齐游标）`);
      }
      if (tk.effect) {
        for (const k of Object.keys(tk.effect)) {
          if (!["name", "per", "log"].includes(k)) hard("S5", `${tag}.tick.effect 有未知参数 "${k}"（可用：name / per / log）`);
        }
        if (!tk.effect.name) hard("S5", `${tag}.tick.effect 缺 name（附加哪个效应）`);
        else if (!EFFECTS.includes(String(tk.effect.name))) {
          hard("S2", `${tag}.tick.effect.name="${tk.effect.name}" 不是枚举里的效应名（可用：${EFFECTS.join(" / ")}）`);
        }
        if (tk.effect.per == null) hard("S5", `${tag}.tick.effect 缺 per（每跳附加几层）`);
      }
      if (tk.hit) {
        for (const k of Object.keys(tk.hit)) {
          if (!["skill", "tag", "note"].includes(k)) hard("S5", `${tag}.tick.hit 有未知参数 "${k}"（可用：skill / tag / note）`);
        }
        if (!tk.hit.skill) hard("S5", `${tag}.tick.hit 缺 skill（每跳打哪个技能）`);
        else if (!codesOf(chr).includes(String(tk.hit.skill))) {
          hard("S2", `${tag}.tick.hit.skill="${tk.hit.skill}" 不在 ${chr} 的技能库里（永不施放）`);
        }
      }
      if (rule.phase !== "afterEffects") {
        warn("S5", `${tag}.tick 建议写在 phase:"afterEffects"（旧内联的位置；写在别的档结算顺序会变）`);
      }
    }
    // ② `seqPush` / `seqClear` / `seqConvert`
    if (rule.seqPush) {
      if (!rule.seqPush.list) hard("S5", `${tag}.seqPush 缺 list（推到哪张名单）`);
      else if (!seqNames.includes(String(rule.seqPush.list))) {
        hard("S5", `${tag}.seqPush.list="${rule.seqPush.list}" 没在 ${tagR}.seq 里声明（可用：${seqNames.join(" / ") || "（无）"}）`);
      }
      for (const k of Object.keys(rule.seqPush)) {
        if (!["list", "value", "type"].includes(k)) hard("S5", `${tag}.seqPush 有未知参数 "${k}"（可用：list / value / type）`);
      }
      // ★ K1：显式牌型（`type`）必须是该名单 `types` 里的一员（写了不存在的牌型 = 静默产出脏元素）
      if (rule.seqPush.type !== undefined) {
        const sp = (st.seq || {})[String(rule.seqPush.list)] || {};
        const types = Array.isArray(sp.types) ? sp.types.map(String) : [];
        if (!types.length) {
          hard("S5", `${tag}.seqPush.type="${rule.seqPush.type}" 但 ${rule.seqPush.list} 没声明 types（先给队列牌型枚举）`);
        } else if (types.indexOf(String(rule.seqPush.type)) < 0) {
          hard("S5", `${tag}.seqPush.type="${rule.seqPush.type}" 不在 ${rule.seqPush.list}.types 里（可用：${types.join(" / ")}）`);
        }
      }
    }
    if (rule.seqClear) {
      if (!Array.isArray(rule.seqClear)) hard("S5", `${tag}.seqClear 必须是数组（要清空的名单名）`);
      else for (const nm of rule.seqClear) {
        if (!seqNames.includes(String(nm))) hard("S5", `${tag}.seqClear 里的 "${nm}" 没在 ${tagR}.seq 里声明`);
      }
    }
    // ★ K1：`seqConvert:{list,to}` = 把队列里所有元素的牌型改写成 `to`
    if (rule.seqConvert) {
      const all = Array.isArray(rule.seqConvert) ? rule.seqConvert : [rule.seqConvert];
      for (const sp of all) {
        if (!sp || !sp.list) { hard("S5", `${tag}.seqConvert 缺 list（改哪张队列）`); continue; }
        if (!seqNames.includes(String(sp.list))) {
          hard("S5", `${tag}.seqConvert.list="${sp.list}" 没在 ${tagR}.seq 里声明`);
          continue;
        }
        for (const k of Object.keys(sp)) {
          if (!["list", "to"].includes(k)) hard("S5", `${tag}.seqConvert 有未知参数 "${k}"（可用：list / to）`);
        }
        const types = Array.isArray(((st.seq || {})[String(sp.list)] || {}).types)
          ? ((st.seq || {})[String(sp.list)] || {}).types.map(String) : [];
        if (!sp.to) hard("S5", `${tag}.seqConvert 缺 to（改成哪种牌型）`);
        else if (!types.length) hard("S5", `${tag}.seqConvert.to="${sp.to}" 但 ${sp.list} 没声明 types`);
        else if (types.indexOf(String(sp.to)) < 0) {
          hard("S5", `${tag}.seqConvert.to="${sp.to}" 不在 ${sp.list}.types 里（可用：${types.join(" / ")}）`);
        }
      }
    }
    // ① `panel.*` 的档位 + 成员
    const _panelStrs = [rule.if].concat(_buffStrs(rule));
    for (const bag of [rule.add, rule.use]) for (const v of Object.values(bag || {})) _panelStrs.push(v);
    for (const s of _panelStrs) {
      if (typeof s !== "string" || s.indexOf("panel.") < 0) continue;
      const ph = rule.phase || ((rule.add || rule.use) ? "before" : "pre");
      if (ph !== "before" && ph !== "beforeHit") {
        hard("S5", `${tag} 用了 panel.* 但 phase="${ph}"：面板快照只在命中内（before / beforeHit）有真值，别的档恒为 0`);
      }
      for (const m of s.matchAll(/\bpanel\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (PANEL_API.indexOf(m[1]) < 0) hard("S5", `${tag} 用了不存在的面板成员 panel.${m[1]}（可用：${PANEL_API.join(" / ")}）`);
      }
    }
    // ② `seq.*` 的成员
    for (const s of _panelStrs) {
      if (typeof s !== "string" || s.indexOf("seq.") < 0) continue;
      for (const m of s.matchAll(/\bseq\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        const nm = m[1];
        if (SEQ_API.indexOf(nm) < 0 && !seqNames.includes(nm)) {
          hard("S5", `${tag} 用了不存在的序列成员 seq.${nm}（可用：${SEQ_API.join(" / ")}${seqNames.length ? " / " + seqNames.join(" / ") : ""}）`);
        }
      }
    }
    // ④ `target.log`
    const _tgtList = (rule.target ? [rule.target] : []).concat(Array.isArray(rule.targets) ? rule.targets : []);
    for (const sp of _tgtList) {
      if (!sp || !sp.log) continue;
      if (!sp.log.from) hard("S5", `${tag} target.log 缺 from（账本明细要写清是谁加的）`);
      for (const k of Object.keys(sp.log)) {
        if (!["from", "burstFrom"].includes(k)) hard("S5", `${tag} target.log 有未知参数 "${k}"（可用：from / burstFrom）`);
      }
      // ★ v545（J-109）：非 `effect:true` 的目标侧计数器（如【聚爆轨迹】）也支持 `log`（引擎 `_applyTargetStep`
      //   的非 effect 分支会写同样形态的明细）⇒ 这条警告退休；`effect:true` 才有的 `burstFrom` 仍然照旧。
    }
    // ⑤ `target.take` —— parallel/yytake（C693）**「取走 N 层（非清空全部）」原语**的契约（四条，全硬错误）。
    //   为什么放契约层：这个原语的失效方式是**静默**的 ——
    //     · 写在 `beforeHit` / `after` ⇒ 层数照样会减，但那笔 `noteEffConsume` 落在本事件派发点**之后**，
    //       下一个事件的 `effEventClear` 就把它清了 ⇒ 「消耗效应层数后」的声明一辈子收不到（数字悄悄少算）；
    //     · 与 `add` 同写 ⇒ 两个方向互相覆盖（`take` 分支先 return，`add` 静默丢弃）；
    //     · 与 `effect`/`max`/`dur`/`log`/`ledgerOnly` 同写 ⇒ 那些字段属于 `add` 通路，`take` 分支读都不读。
    //   档位白名单 = `effectConsume` 派发点**之前**的四档（`pre` / `preAny` / `settle` / `afterEffects`）；
    //   轴级事件档（六七类）也不在白名单里 —— `_fireEvent` **不派发** `effectConsume`（C690 的唯一派发点
    //   在 `runSimulation` 的命中链上），写在那儿同样是「减了层、没人知道」。
    if (_tgtList.some((sp) => sp && sp.take != null)) {
      const TAKE_PHASES = ["pre", "preAny", "settle", "afterEffects"];
      const TAKE_KEYS = ["name", "take", "by", "note"];
      const _tkPh = rule.phase || ((rule.add || rule.use) ? "before" : "pre");
      for (const sp of _tgtList) {
        if (!sp || sp.take == null) continue;
        if (rule.on !== "hit") {
          hard("S5", `${tag} 的 target.take 写在 on:"${rule.on}" 上 —— 「消耗效应层数后」的事件源只在命中链上派发`
            + `（轴级事件档不派发 effectConsume）⇒ 层数会减、消费者收不到，只许写在 on:"hit" 上`);
        } else if (TAKE_PHASES.indexOf(_tkPh) < 0) {
          hard("S5", `${tag} 的 target.take 写在 phase:"${_tkPh}" 上 —— 这笔消耗会落在 effectConsume 派发点**之后**，`
            + `被下一事件的 effEventClear 清掉（消费者静默收不到）；只许写在：${TAKE_PHASES.join(" / ")}`);
        }
        for (const k of Object.keys(sp)) {
          if (TAKE_KEYS.indexOf(k) < 0) {
            hard("S5", `${tag} 的 target.take 条目带了 "${k}"（可用：${TAKE_KEYS.join(" / ")}）——`
              + `take 是「取走 N 层」的独立方向，add/effect/max/dur/log/ledgerOnly 这些属于加法通路，写了静默不生效`);
          }
        }
        if (typeof sp.take === "string") {
          if (!_isExprLike(sp.take)) hard("S5", `${tag}.target.take="${String(sp.take).slice(0, 24)}…" 不是合法表达式`);
        } else if (!(typeof sp.take === "number" && sp.take > 0)) {
          hard("S5", `${tag}.target.take 必须是正数或表达式（当前 ${JSON.stringify(sp.take)}；0/负数等于没写，清空全部请用 write.targetClear）`);
        }
        if (!sp.name) hard("S5", `${tag}.target.take 缺 name（取哪个目标的哪一层状态）`);
        else if (String(sp.name).indexOf("{") < 0 && TARGET_STATES.indexOf(String(sp.name)) < 0) {
          hard("S5", `${tag}.target.take.name="${sp.name}" 不在已登记的目标状态名里（可用：${TARGET_STATES.join(" / ")}）`);
        }
      }
    }
    // `buff[].skillTypes` 必须是类型枚举
    for (const bf of (rule.buff || [])) {
      for (const t of (bf.skillTypes || [])) {
        if (TYPES.indexOf(t) < 0) hard("S5", `${tag} buff.skillTypes 含未知类型 "${t}"（可用：${TYPES.join(" / ")}）`);
      }
    }
  }
}

// ---------------------------------------------------------------- v417 迁移批 4-3：技能护盾的**唯一来源**
//   背景（88 号 §7-Q2）：以前「技能护盾」有两份数据 —— `data\机制-状态.js` 的 DATA_SHIELD_GRANT（只喂
//   「持续窗口 buff」）与 `data\角色-技能.js` 的技能级 `shield:{dur,...}`（只喂 shieldState +「获得护盾」类套装）
//   → 4 组数值不一致（尤诺 / 桃祈 / 鉴心 / 千咲）。本批合并成一份、技能级字段物理删除，这里把「再写一次」拦死：
//     ① 任何技能还带 `shield` 字段 = 硬错误；
//     ② 表的形状：角色名必须在技能库里、技能 code 必须属于该角色、`dur>0`、键在白名单；
//     ③ 写了护盾量（pct/flat）就必须有 `stat`（否则引擎按生命算 = 静默错）。
const SHIELD_TBL = W.DATA_SHIELD_GRANT || {};
const SHIELD_KEYS = ["dur", "team", "stat", "pct", "flat", "why"];
{
  for (const chr of Object.keys(SKILLS_DB)) {
    for (const s of (SKILLS_DB[chr] || [])) {
      if (s && s.shield) {
        hard("S5", `技能 ${chr}/${s.code} 还带技能级 shield 字段 —— 技能护盾只认 DATA_SHIELD_GRANT（两套 = 必然再分叉）`);
      }
    }
  }
  if (!Object.keys(SHIELD_TBL).length) hard("S5", "DATA_SHIELD_GRANT 是空的（技能护盾的唯一来源没了）");
  for (const [chr, skills] of Object.entries(SHIELD_TBL)) {
    if (!SKILLS_DB[chr]) {
      hard("S5", `DATA_SHIELD_GRANT 的角色 "${chr}" 不在技能库里（拼错 = 永远不生效）`);
      continue;
    }
    for (const [code, spec] of Object.entries(skills || {})) {
      const tag = `DATA_SHIELD_GRANT.${chr}.${code}`;
      if (!codesOf(chr).includes(String(code))) hard("S5", `${tag} 的技能 code 不在 ${chr} 的技能库里（永不触发）`);
      if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
        hard("S5", `${tag} 必须是对象（旧写法「直接写秒数」已废弃）`);
        continue;
      }
      for (const k of Object.keys(spec)) {
        if (!SHIELD_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${SHIELD_KEYS.join(" / ")}）`);
      }
      if (!(Number(spec.dur) > 0)) hard("S5", `${tag}.dur 必须是正数（秒）`);
      if (spec.team !== undefined && typeof spec.team !== "boolean") hard("S5", `${tag}.team 必须是布尔`);
      if (spec.stat !== undefined && !["atk", "def", "life"].includes(String(spec.stat))) {
        hard("S5", `${tag}.stat="${spec.stat}" 必须是 atk / def / life`);
      }
      for (const k of ["pct", "flat"]) {
        if (spec[k] !== undefined && !(Number(spec[k]) >= 0)) hard("S5", `${tag}.${k} 必须是非负数字`);
      }
      if ((spec.pct !== undefined || spec.flat !== undefined) && spec.stat === undefined) {
        hard("S5", `${tag} 写了护盾量（pct/flat）却没写 stat —— 引擎会按生命算，静默错`);
      }
      if (!spec.why) warn("S5", `${tag} 没写 why（原文出处），以后复核只能猜`);
    }
  }
}

// ---------------------------------------------------------------- v419 迁移批 4-5：轴行手填字段契约（DATA_AXIS_FIELDS）
//   ★ 为什么在契约层：这张表是「UI 渲染 + 写回 + 引擎取初值」三方共用的**唯一声明**，
//     任何一处漂移都**不报错、只是静默错**：
//       · `key` 拼错          → `Mech.seedAxis` 取不到初值（祈愿永远是默认值，进不了赦罪/告解）
//       · `row` 与 initFromAxis 不一致 → 输入框写回 `row.X`，引擎却从 `row.Y` 取 → 填了等于没填
//       · `max` 与 res.max 不一致     → 界面允许填 120，声明侧夹到 100（或反过来界面上限比资源上限小）
//       · 两个字段写同一个 `row`      → 后写的覆盖先写的（前一个输入框永远无效）
//     五条契约（改数据忘了同步 = 硬错误）：
//       ① 角色名必须是已知角色；键白名单 {title,hint,fields}；`fields` 非空；
//       ② 字段键白名单 {key,row,label,type,min,max,def,note}；`key` 必须是 DATA_STATES[角色].res 的键；
//       ③ `row` 必须**等于** DATA_STATES[角色].initFromAxis[key]（引擎按它 seedAxis）；
//       ④ `label`/`max`/`def` 必须与 res[key] 的 label/max/init 逐项相同（同一件事只能有一处数字）；
//       ⑤ `type` ∈ {int,number}；min/max 是数字且 min ≤ def ≤ max；同角色内 `row` 不重复。
//   反向自证（本批实测）：把 max 改成 120 / row 改成 "qy2" / 加一个 `row` 重复的字段 / key 写成 `qyy`，
//     四种改法各跑一次 `node _scripts\schema-check.mjs` → 退出码均为 1。
const AXIS_FIELDS = W.DATA_AXIS_FIELDS || {};
const statesDeclared = (cn) => !!STATES[cn];   // v419：轴行字段必须有资源可写
const AF_KEYS = ["title", "hint", "fields"];
const AF_FIELD_KEYS = ["key", "row", "label", "type", "min", "max", "def", "note"];
let afCount = 0;
if (!Object.keys(AXIS_FIELDS).length) hard("S5", "DATA_AXIS_FIELDS 是空的（轴行手填字段的唯一声明没了）");
for (const [cn, decl] of Object.entries(AXIS_FIELDS)) {
  const tag = `DATA_AXIS_FIELDS.${cn}`;
  if (cn.startsWith("_")) continue;
  if (!CHARS.has(cn)) { hard("S5", `${tag} 不是已知角色（DATA_CHAR_DB 里没有）`); continue; }
  const st = STATES[cn] || {};
  if (!statesDeclared(cn)) hard("S5", `${tag} 该角色没有 DATA_STATES 声明 —— 轴行字段没有资源可写`);
  if (!decl || typeof decl !== "object" || Array.isArray(decl)) { hard("S5", `${tag} 必须是对象 {title,hint,fields}`); continue; }
  for (const k of Object.keys(decl)) if (!AF_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${AF_KEYS.join(" / ")}）`);
  if (!Array.isArray(decl.fields) || !decl.fields.length) { hard("S5", `${tag}.fields 必须是非空数组`); continue; }
  const rowsUsed = [];
  for (const [i, f] of decl.fields.entries()) {
    const ftag = `${tag}.fields[${i}]`;
    afCount++;
    if (!f || typeof f !== "object" || Array.isArray(f)) { hard("S5", `${ftag} 必须是对象`); continue; }
    for (const k of Object.keys(f)) if (!AF_FIELD_KEYS.includes(k)) hard("S5", `${ftag} 有未知参数 "${k}"（可用：${AF_FIELD_KEYS.join(" / ")}）`);
    const res = (st.res || {})[f.key];
    if (!f.key) hard("S5", `${ftag} 缺 key（字段名 = DATA_STATES 的资源键）`);
    else if (!res) hard("S5", `${ftag}.key="${f.key}" 不在 DATA_STATES.${cn}.res 里（可用：${Object.keys(st.res || {}).join(" / ") || "（无）"}）`);
    if (!f.row) hard("S5", `${ftag} 缺 row（写回哪个轴行属性）`);
    else if (statesDeclared(cn)) {
      const map = st.initFromAxis || {};
      if (map[f.key] === undefined) hard("S5", `${ftag} 资源 "${f.key}" 没写进 DATA_STATES.${cn}.initFromAxis —— 引擎 seedAxis 取不到轴行初值`);
      else if (map[f.key] !== f.row) hard("S5", `${ftag}.row="${f.row}" 与 DATA_STATES.${cn}.initFromAxis.${f.key}="${map[f.key]}" 不一致（填了等于没填）`);
    }
    if (!["int", "number"].includes(String(f.type))) hard("S5", `${ftag}.type="${f.type}" 必须是 int 或 number`);
    for (const k of ["min", "max", "def"]) {
      if (!isNum(Number(f[k]))) hard("S5", `${ftag}.${k} 必须是数字`);
    }
    if (isNum(Number(f.min)) && isNum(Number(f.max)) && Number(f.min) > Number(f.max)) hard("S5", `${ftag} 的 min 大于 max`);
    if (isNum(Number(f.def)) && (Number(f.def) < Number(f.min) || Number(f.def) > Number(f.max))) {
      hard("S5", `${ftag}.def=${f.def} 不在 [${f.min}, ${f.max}] 区间内`);
    }
    if (!f.label) hard("S5", `${ftag} 缺 label（界面要显示中文标签）`);
    if (res) {
      if (res.label && f.label && res.label !== f.label) hard("S5", `${ftag}.label="${f.label}" 与 res.${f.key}.label="${res.label}" 不一致`);
      // ★ multiplier-pool-resources（2026-12-10）：`res.max` **允许是表达式**（赞妮【焰光】100/150 随灼焰形态）。
      //   旧判据 `Number(res.max) !== Number(f.max)` 对表达式恒真（NaN）⇒ 第一个表达式用户想加轴行字段会直接判硬错误。
      //   新判据（不放宽）：表达式 max ⇒ `f.max` 必须是数字，且**必须作为字面量出现在表达式里**
      //   （界面那一格只能填到「可能的最高上限」，不许写成任意数）；数值 max 仍逐位相等。
      if (typeof res.max === "string") {
        const _lits = (String(res.max).match(/\d+(?:\.\d+)?/g) || []);
        if (!isNum(Number(f.max))) hard("S5", `${ftag}.max=${f.max} 必须是数字（res.${f.key}.max 是表达式，界面要一个数值上限）`);
        else if (_lits.indexOf(String(Number(f.max))) < 0) {
          hard("S5", `${ftag}.max=${f.max} 不在 res.${f.key}.max="${res.max}" 的数字字面量里（${_lits.join(" / ")}）`
            + ` —— 界面允许填的值超出了资源上限的表达式`);
        }
      } else if (res.max !== undefined && Number(res.max) !== Number(f.max)) {
        hard("S5", `${ftag}.max=${f.max} 与 res.${f.key}.max=${res.max} 不一致（界面与声明两把尺子）`);
      }
      if (res.init !== undefined && isNum(Number(res.init)) && Number(res.init) !== Number(f.def)) {
        hard("S5", `${ftag}.def=${f.def} 与 res.${f.key}.init=${res.init} 不一致（轴行没填时的初值两处不同）`);
      }
    }
    if (f.row) {
      if (rowsUsed.includes(f.row)) hard("S5", `${ftag}.row="${f.row}" 与前面的字段写同一个轴行属性（后写覆盖前写）`);
      rowsUsed.push(f.row);
    }
  }
}
// ---------------------------------------------------------------- pilot/dmg-res-p0-3（2026-12-11）：资源「生成口径」与「轴级输入」两条契约
//  为什么在契约层（而不是只写在报告里）：这两处漂移都是**不报错、只静默错**的那一类，
//  而且统一资源模型（119 号草案）里这两条正好是 `ResourceDef.gen` / `ResourceDef.axisInput` 两个字段的语义：
//    ① `gen:"unknown"` ⇒ **必须**有非空 `genWhy`：UI 的资源异常面板（`resourceAnomalySource`）会把带 gen 的资源
//       整条纳入「生成量未知」提示，没有 `genWhy` 的话用户看到一条没有原因的红标、不知道该填哪个轴级输入；
//    ② 数据侧表达式读 `axisVal('<key>')` ⇒ `_axis.fields` 必须有同名 key：否则**没有输入口**，
//       那个默认 0 永远改不了（= 未知量被静默钉死，118 §B1 要求「轴级输入」而不是「写死」）。
//  口径来源：`机制交流/119-资源机制统一模型（草案）.md` §1.2 的三档标签 + §1.6「未知量处理样板」。
let genDeclared = 0, axisRefSeen = 0;
{
  const AXIS_DECL = new Set((((AXIS_FIELDS._axis || {}).fields) || []).map((f) => f && f.key).filter(Boolean));
  for (const [cn, st] of Object.entries(STATES)) {
    if (!st || typeof st !== "object" || !st.res) continue;
    for (const [rid, def] of Object.entries(st.res)) {
      if (!def || typeof def !== "object" || def.gen === undefined) continue;
      genDeclared++;
      const tag = `DATA_STATES.${cn}.res.${rid}`;
      if (!["known", "unknown"].includes(String(def.gen))) {
        hard("S5", `${tag}.gen="${def.gen}" 必须是 "known"（原文给了数）或 "unknown"（部分/全部未知）`);
      }
      if (String(def.gen) === "unknown" && !String(def.genWhy || "").trim()) {
        hard("S5", `${tag}.gen="unknown" 但没写 genWhy —— 资源异常面板会报「生成量未知」却说不出为什么，`
          + `也没告诉用户该填哪个轴级输入（119 §1.2）`);
      }
    }
    // 表达式里的 `axisVal('<key>')` 全部要点名对账（整条状态树扫一遍：gain/take/set/if/buff/append 都可能读）
    const keys = new Set([...JSON.stringify(st).matchAll(/axisVal\(\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]));
    for (const k of keys) {
      axisRefSeen++;
      if (!AXIS_DECL.has(k)) {
        hard("S5", `DATA_STATES.${cn} 的表达式读了轴级输入 "${k}"，但 DATA_AXIS_FIELDS._axis.fields 里没有同名字段`
          + ` —— 用户没有输入口，那个默认值永远改不了（118 §B1「未知量走轴级输入」）`);
      }
    }
  }
}
// ★ multiplier-pool-resources（2026-12-10）：**获取侧（`DATA_RES_GAIN`）与声明侧资源的对账**
//   为什么要有它：`DATA_RES_GAIN.<角色>.resKey` 是「引擎 RES_AUTO 把层数写到哪条 res 上」的唯一串线，
//   而 `cap` 又是「池子上限」的第二处数字 —— 两处任一漂移都**不报错、只是静默错**：
//     · `resKey` 拼错 / 该角色没声明这条 res ⇒ 引擎回落到对象自己的 `pool`（= 又变成第二份账，白改）；
//     · `cap` ≠ `res.max` ⇒ 生成侧按 50 封顶、消耗侧按 res.max 夹取（或反过来）⇒ 上限两把尺子。
//   判据：有 `resKey` ⇒ 必须是该角色 `DATA_STATES[x].res` 的键，且 `cap === Number(res.max)`（表达式 max 跳过，只提醒）。
//   ★ 没有 `resKey` 的条目 = 旧口径（池子住引擎对象里），本契约不碰（fail-open 只在声明了绑定的条目上生效）。
{
  const RES_GAIN = W.DATA_RES_GAIN || {};
  const gainBound = [];
  for (const [cn, g] of Object.entries(RES_GAIN)) {
    if (cn.startsWith("_") || !g || typeof g !== "object") continue;
    if (g.resKey === undefined) continue;
    const rk = String(g.resKey || "");
    const st = STATES[cn];
    const res = st && st.res && st.res[rk];
    if (!st) { hard("S5", `DATA_RES_GAIN.${cn}.resKey 指向的角色没有 DATA_STATES 声明`); continue; }
    if (!res) {
      hard("S5", `DATA_RES_GAIN.${cn}.resKey="${rk}" 不在 DATA_STATES.${cn}.res 里（可用：${Object.keys(st.res || {}).join(" / ") || "（无）"}）`
        + ` —— 引擎 RES_AUTO 会回落到自己的 pool 副本（= 两本账）`);
      continue;
    }
    if (typeof res.max === "number" && Number(g.cap) !== Number(res.max)) {
      hard("S5", `DATA_RES_GAIN.${cn}.cap=${g.cap} 与 DATA_STATES.${cn}.res.${rk}.max=${res.max} 不一致（获取侧与声明侧两把尺子）`);
    }
    if (typeof res.max === "string" && !isNum(Number(g.cap))) {
      hard("S5", `DATA_RES_GAIN.${cn}.cap=${g.cap} 必须是数字（res.${rk}.max 是表达式时也要一个数值上限）`);
    }
    if (!res.skillPool) {
      hard("S5", `DATA_RES_GAIN.${cn}.resKey="${rk}" 指向的资源没有 \`skillPool:true\` —— 获取侧往它写，倍率池却不读它（写而不读）`);
    }
    gainBound.push(cn + "." + rk);
  }
  if (!gainBound.length) warn("S5", "DATA_RES_GAIN 里没有任何 resKey 绑定（获取侧全部住引擎副本）—— 确认不是漏写");
}

// ---------------------------------------------------------------- v430 未建模批 2：**轴级输入契约**（DATA_AXIS_FIELDS._axis）
//   ★ 为什么在契约层：这三个输入（目标 Cost 档 / 目标阶级 / 武器谐振层数）各自喂一条**会改数字**的公式
//     （处决基础值 / 露帕追猎的热熔 +10% / 谐振「每层」缩放），而它们全靠字符串 key 串起来：
//       · key 拼错            → `axisVal('<key>')` 恒 0（处决基础值变 0 / 追猎那 10% 静默消失）
//       · 引擎里写了 N 个 key、数据里只声明 M<N 个 → 同样静默
//       · select 的 def 不在 opts 里 → 界面显示空白、`AxisIn.val` 回落 def 又对不上
//       · costBase 三档缺一个/写错值 → 处决基础值静默错（而且「默认 4C = 旧口径」这条不变量被破坏）
//     五条契约：
//       ① `DATA_AXIS_FIELDS._axis` 必须存在且非空（保留键；角色循环按 `_` 前缀跳过）；
//       ② 键白名单 {title,hint,fields}；字段键白名单 {key,label,type,min,max,def,opts,unit,note}；
//       ③ `type` ∈ {select,int,number}；select 必须有 2 个以上 opts（每项 {v,label}），`def` 必须命中某个 `v`；
//          int/number 必须有数字 min/max 且 min ≤ def ≤ max；
//       ④ **双向对账**：数据里声明的每个 key，引擎源码里必须出现 `axisVal('<key>')`（否则这个输入没人读 = 摆设）；
//          反过来引擎/数据里出现的每个 `axisVal('<key>')` 也必须在声明里（拼错 = 恒 0）；
//       ⑤ `DATA_HARM_GAUGE.costBase` 必须正好三档 1/3/4 = 716/2149/10027（处决基础值的唯一来源），
//          且**默认档位必须是 4**（= 旧口径 10027，「默认值等于现状」这条不变量）。
//   反向自证（本批实测）：把 `harmCost` 的 key 改成 `harmCostX` / 把 `def` 改成 3 / 删掉 `weaponLy` 声明 /
//     把 costBase 的 3C 改成 2000 —— 四种改法各跑一次 → 退出码 1。
const AXIS_GLOBAL = (W.DATA_AXIS_FIELDS || {})._axis || null;
const AG_KEYS = ["title", "hint", "fields"];
const AG_FIELD_KEYS = ["key", "label", "type", "min", "max", "def", "opts", "unit", "note"];
if (!AXIS_GLOBAL) hard("S5", "DATA_AXIS_FIELDS._axis 缺声明 —— 轴级输入（目标档位/目标阶级/谐振层数）没有唯一出处");
else {
  if (!AXIS_GLOBAL || typeof AXIS_GLOBAL !== "object" || Array.isArray(AXIS_GLOBAL)) hard("S5", "DATA_AXIS_FIELDS._axis 必须是对象 {title,hint,fields}");
  for (const k of Object.keys(AXIS_GLOBAL)) if (!AG_KEYS.includes(k)) hard("S5", `DATA_AXIS_FIELDS._axis 有未知参数 "${k}"（可用：${AG_KEYS.join(" / ")}）`);
  const gf = AXIS_GLOBAL.fields;
  if (!Array.isArray(gf) || !gf.length) hard("S5", "DATA_AXIS_FIELDS._axis.fields 必须是非空数组");
  const keysSeen = [];
  for (const [i, f] of (gf || []).entries()) {
    const tag = `DATA_AXIS_FIELDS._axis.fields[${i}]`;
    if (!f || typeof f !== "object" || Array.isArray(f)) { hard("S5", `${tag} 必须是对象`); continue; }
    for (const k of Object.keys(f)) if (!AG_FIELD_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${AG_FIELD_KEYS.join(" / ")}）`);
    if (!f.key) hard("S5", `${tag} 缺 key`);
    else if (keysSeen.includes(f.key)) hard("S5", `${tag}.key="${f.key}" 与前面的字段重复`);
    else keysSeen.push(f.key);
    if (!f.label) hard("S5", `${tag} 缺 label（界面要显示中文标签）`);
    if (!["select", "int", "number"].includes(String(f.type))) hard("S5", `${tag}.type="${f.type}" 必须是 select / int / number`);
    if (String(f.type) === "select") {
      const opts = Array.isArray(f.opts) ? f.opts : [];
      if (opts.length < 2) hard("S5", `${tag} 是 select 但 opts 少于 2 项`);
      for (const [j, o] of opts.entries()) {
        if (!o || typeof o !== "object" || o.v === undefined || !o.label) hard("S5", `${tag}.opts[${j}] 必须是 {v,label}`);
      }
      if (!opts.some((o) => Number(o.v) === Number(f.def))) hard("S5", `${tag}.def=${f.def} 不在 opts 的取值里（界面会显示空白）`);
    } else {
      for (const k of ["min", "max", "def"]) if (!isNum(Number(f[k]))) hard("S5", `${tag}.${k} 必须是数字`);
      if (Number(f.min) > Number(f.def) || Number(f.def) > Number(f.max)) hard("S5", `${tag} 的 def=${f.def} 不在 [${f.min}, ${f.max}]`);
    }
  }
  // ④ 双向对账（引擎源码 + 全部数据文件里的 `axisVal('<key>')`）
  //   ★ 只认「像标识符的 key」：注释里写的 `axisVal('<key>')` 是文档占位，不能当成读取点。
  const _axisKeyOk = (k) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(String(k));
  const _collectAxisKeys = (src) => {
    const out = [];
    for (const mm of src.matchAll(/axisVal\(\s*['"]([^'"]+)['"]\s*\)/g)) if (_axisKeyOk(mm[1]) && !out.includes(mm[1])) out.push(mm[1]);
    // ★ v433 未建模批 4（103 号 A26）：`applyEffectAlt:{key:"<轴级输入>", v:1, effect:"…"}` 是**按 key 读**
    //   轴级输入的第二写法（技能级「二选一」效应，引擎里由 `applyEffectOf()` 用 `axisVal(alt.key)` 求值）——
    //   key 是动态的，源码里不会出现 `axisVal('xkMain')` 字面量，所以这里也要认它，否则「声明了但没人读」会误报。
    for (const mm of src.matchAll(/applyEffectAlt\s*:\s*\{[^}]*?key\s*:\s*["']([^"']+)["']/g)) if (_axisKeyOk(mm[1]) && !out.includes(mm[1])) out.push(mm[1]);
    return out;
  };
  let engSrc = "";
  try { engSrc = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8"); } catch (e) { warn("S5", `读不到引擎源码核对轴级输入 key：${e.message}`); }
  const usedKeys = engSrc ? _collectAxisKeys(engSrc) : [];
  //   ★ 数据侧也要扫：`targetTier` 只在 `DATA_STATES.露帕` 的表达式里读（引擎源码里没有它），
  //     只扫引擎会把「已声明 + 有人读」误判成「摆设」。
  try {
    const dataFiles = (await fs.readdir(WS + "data")).filter((f) => f.endsWith(".js"));
    for (const f of dataFiles) {
      const src = await fs.readFile(WS + "data\\" + f, "utf8");
      for (const k of _collectAxisKeys(src)) if (!usedKeys.includes(k)) usedKeys.push(k);
    }
  } catch (e) { warn("S5", `读不到 data\\ 核对轴级输入 key：${e.message}`); }
  for (const f of (gf || [])) {
    if (!f || !f.key) continue;
    // 引擎实现段（`AxisIn` 自己的注释/实现里会出现 key 名，但那不是「有人读」）→ 只认 `axisVal('<key>')`
    if (engSrc && !usedKeys.includes(f.key)) hard("S5", `DATA_AXIS_FIELDS._axis.${f.key} 声明了但引擎里没有 axisVal('${f.key}') 的读取点 —— 这个输入是个摆设`);
  }
  for (const k of usedKeys) {
    if (!keysSeen.includes(k)) hard("S5", `引擎里出现了 axisVal('${k}')，但 DATA_AXIS_FIELDS._axis 没声明它 —— 读出来恒 0（拼错就是这个症状）`);
  }
  // ⑤ 处决基础值三档 + 「默认档位 = 4C」不变量
  const CB = ((W.DATA_HARM_GAUGE || {}).costBase) || {};
  const cbWant = { "1": 716, "3": 2149, "4": 10027 };
  for (const k of Object.keys(cbWant)) {
    if (Number(CB[k]) !== cbWant[k]) hard("S5", `DATA_HARM_GAUGE.costBase[${k}]=${CB[k]}，应为 ${cbWant[k]}（处决基础值唯一来源；改了所有处决数字静默变）`);
  }
  for (const k of Object.keys(CB)) if (!(k in cbWant)) hard("S5", `DATA_HARM_GAUGE.costBase 有多余档位 "${k}"（原文只有 1/3/4 三档）`);
  const harmDef = ((gf || []).filter((f) => f && f.key === "harmCost")[0] || {}).def;
  if (Number(harmDef) !== 4) hard("S5", `DATA_AXIS_FIELDS._axis.harmCost.def=${harmDef}，必须是 4（= 旧口径 4C/10027；默认值一改，862 张基准卡全部漂移）`);
}

// ---------------------------------------------------------------- v419 迁移批 4-5：资源列命名契约（DATA_AXIS_RES_COL）
//   ★ 为什么在契约层：轴行「资源」列是**行级输入**（→ 声明侧 `resCol` / DATA_MODS 的 `when.resLayers`），
//     引擎不认识角色名，这一列「填的是什么」只能靠数据命名。命名写错不会改数字（纯展示），
//     但会让界面把一个角色的资源名错标到另一个角色头上 → 键必须是已知角色、label 非空。
//   ③ 顺带**提示**覆盖缺口：读了 `resCol` / `when.resLayers` 却既没有 DATA_RES_GAIN.resName、
//     也没有本表 label 的角色（界面上只会显示「资源」）→ 警告，不阻断。
const AXIS_RES_COL = W.DATA_AXIS_RES_COL || {};
// ★ resource-buff-editing（2026-12-10）：`kind` = 这一列到底是什么（界面按它给不同标签）：
//   "mult"（直接进倍率，技能自带 resPerPoint 时用）/ "layers"（规则读的层数池）/ "gate"（只开门）。
//   拼错 = 界面回落成「自动累积」（把门槛说成累积）⇒ 白名单 + 取值两条一起判。
const RC_KEYS = ["label", "unit", "kind", "hint", "why"];
const RC_KINDS = ["mult", "layers", "gate"];
for (const [cn, spec] of Object.entries(AXIS_RES_COL)) {
  if (cn.startsWith("_")) continue;
  const tag = `DATA_AXIS_RES_COL.${cn}`;
  if (!CHARS.has(cn)) { hard("S5", `${tag} 不是已知角色（DATA_CHAR_DB 里没有）`); continue; }
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) { hard("S5", `${tag} 必须是对象 {label,unit,kind,hint,why}`); continue; }
  for (const k of Object.keys(spec)) if (!RC_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${RC_KEYS.join(" / ")}）`);
  if (!spec.label) hard("S5", `${tag} 缺 label（界面就用这个中文名）`);
  if (spec.kind != null && !RC_KINDS.includes(spec.kind)) hard("S5", `${tag}.kind="${spec.kind}" 不在 ${RC_KINDS.join(" / ")}（界面会回落成「自动累积」）`);
  if (!spec.why) warn("S5", `${tag} 没写 why（原文出处），以后复核只能猜`);
}
{
  const gainNames = new Set(Object.keys(W.DATA_RES_GAIN || {}).filter(k => !k.startsWith("_") && (W.DATA_RES_GAIN || {})[k].resName));
  const noName = [];
  for (const cn of Object.keys(STATES)) {
    if (cn.startsWith("_")) continue;
    const st = STATES[cn] || {};
    let reads = false;
    for (const r of (st.rules || [])) {
      const strs = [r.if, JSON.stringify(r.set || null), JSON.stringify(r.take || null), JSON.stringify(r.add || null), JSON.stringify(r.gain || null)];
      if (strs.some(s => typeof s === "string" && /\bresCol\b/.test(s))) reads = true;
    }
    if (MODS.some(m => m.chr === cn && m.when && m.when.resLayers)) reads = true;
    if (!reads) continue;
    if (gainNames.has(cn) || (AXIS_RES_COL[cn] && AXIS_RES_COL[cn].label)) continue;
    noName.push(cn);
  }
  if (noName.length) warn("S5", `这些角色读了轴行「资源」列，却没有资源名（界面只显示「资源」）：${noName.join("、")} —— 在 DATA_AXIS_RES_COL 补一行`);
}

// ---------------------------------------------------------------- v419 迁移批 4-5：偏谐值槽参数契约（DATA_HARM_GAUGE）
//   ★ 为什么在契约层：`field.boost` / `max` / `gain` 写错都不会报错 —— `max=0` 让处决永远不可能
//     （`hg.v < max - 1e-9` 恒真 → 全部「未满被挡」），`gain=0` 让槽永不累积，
//     `field.dur<=0` 让谐振场窗口退化成 0 秒（莫宁的 +50% 静默消失）。四条：
//     ① 键白名单 {max,gain,lockout,field,why,costBase,costBaseWhy}（★ v430：后两个 = 处决基础值三档表，
//        形状与「三档 = 716/2149/10027」的值由上面「轴级输入契约」⑤ 单独守）；
//     ② max>0 / gain≥0 / lockout≥0 / field.boost≥0 / field.dur>0；
//     ③ `field.owner` 必须是已知角色（它只是**归属登记**，开窗时机在 DATA_STATES 的 `field:{harm}`）；
//     ④ 至少有一个角色声明了 `field:{harm}`（否则这一格参数永远没人用 = 声明与参数脱节）。
const HG = W.DATA_HARM_GAUGE || {};
const HG_KEYS = ["max", "gain", "lockout", "field", "why", "costBase", "costBaseWhy"];
{
  const tag = "DATA_HARM_GAUGE";
  if (!Object.keys(HG).length) hard("S5", `${tag} 不存在（偏谐值槽参数的唯一来源没了，引擎只能回落硬编码默认值）`);
  for (const k of Object.keys(HG)) if (!HG_KEYS.includes(k)) hard("S5", `${tag} 有未知参数 "${k}"（可用：${HG_KEYS.join(" / ")}）`);
  if (!(Number(HG.max) > 0)) hard("S5", `${tag}.max 必须是正数（0 = 处决永远不可能）`);
  if (!(Number(HG.gain) >= 0)) hard("S5", `${tag}.gain 必须 ≥ 0`);
  if (!(Number(HG.lockout) >= 0)) hard("S5", `${tag}.lockout 必须 ≥ 0`);
  const fld = HG.field;
  if (!fld || typeof fld !== "object" || Array.isArray(fld)) hard("S5", `${tag}.field 必须是对象 {owner,boost,dur,why}`);
  else {
    for (const k of Object.keys(fld)) if (!["owner", "boost", "dur", "why"].includes(k)) hard("S5", `${tag}.field 有未知参数 "${k}"（可用：owner / boost / dur / why）`);
    if (!(Number(fld.boost) >= 0)) hard("S5", `${tag}.field.boost 必须 ≥ 0`);
    if (!(Number(fld.dur) > 0)) hard("S5", `${tag}.field.dur 必须是正数（秒）`);
    if (!fld.owner) hard("S5", `${tag}.field 缺 owner（谁的效果开这个窗口）`);
    else if (!CHARS.has(String(fld.owner))) hard("S5", `${tag}.field.owner="${fld.owner}" 不是已知角色`);
    if (fld.owner && CHARS.has(String(fld.owner))) {
      const owner = String(fld.owner);
      const hasField = ((STATES[owner] || {}).rules || []).some(r => r.field && r.field.harm != null);
      if (!hasField) hard("S5", `${tag}.field.owner=${owner} 的 DATA_STATES 里没有任何 \`field:{harm}\` 规则 —— 参数与开窗时机脱节（+${fld.boost} 永远不生效）`);
    }
  }
}

// ---------------------------------------------------------------- v420 迁移批 4-6：同奏链数门槛契约（DATA_DUET.gates）
//   ★ 为什么在契约层：这 10 条门槛是把「按槽位取链数再比字面量」从引擎搬进数据的产物，
//     写错的形态全部**静默**：`slot` 拼错 = 这条门槛永远不生效；`when.skills` 写成不存在的 code =
//     永远打不出来；`buff.zone` 拼错 = 乘区被丢（`__ZONE_MISS` 才有痕迹）；`on` 拼错 = 永不执行。
//   七条：① 数组非空；② 每条键白名单；③ id 唯一；④ `on` ∈ 六个作用点；⑤ `slot` 必须是 DATA_BRIDGES 的能力名；
//       ⑥ chainMin 是 0~6 整数；⑦ 至少一个动作（capAdd/capFloor/stackAdd/mul/buff）+ buff 形状/技能 code/乘区。
const DUET_TBL = W.DATA_DUET || {};
const DUET_GATES = Array.isArray(DUET_TBL.gates) ? DUET_TBL.gates : [];
const DUET_ON = ["cap", "gain", "respond", "cast", "stacks", "perStack"];
// ★ v422 批 5-1：新增 `provide`（= 这一层由 owner 提供 → 守 `maxProvide`「同时上限」、满额时只刷新时长）。
//   形状契约两条：① 必须是布尔；② 必须配 `stackAdd`（没叠层动作就无从「提供」）。
const GATE_KEYS = ["id", "on", "slot", "chainMin", "when", "icd", "capAdd", "capFloor", "stackAdd", "mul", "buff", "provide", "offOnFail", "why"];
const GATE_WHEN_KEYS = ["skills", "mode", "stacksActive"];
const GATE_BUFF_KEYS = ["id", "name", "zone", "base", "per", "perCap", "dur", "window", "scope", "forNext", "forSelf", "onlySkills"];
const BR_SLOTS = Object.keys(((W.DATA_BRIDGES || {}).slots) || {});
{
  const tag = "DATA_DUET.gates";
  if (!DUET_GATES.length) hard("S5", `${tag} 不存在或为空（同奏的 10 处链数门槛没有数据来源，引擎只能什么门槛都不判）`);
  const seen = {};
  for (let i = 0; i < DUET_GATES.length; i++) {
    const g = DUET_GATES[i] || {};
    const t = `${tag}[${i}]${g.id ? "（" + g.id + "）" : ""}`;
    for (const k of Object.keys(g)) if (!GATE_KEYS.includes(k)) hard("S5", `${t} 有未知参数 "${k}"（可用：${GATE_KEYS.join(" / ")}；拼错 = 静默不生效）`);
    if (!g.id) hard("S5", `${t} 缺 id（ICD 记账要用）`);
    else if (seen[g.id]) hard("S5", `${t} id="${g.id}" 与前面重复（ICD 会串台）`);
    else seen[g.id] = true;
    if (!DUET_ON.includes(g.on)) hard("S5", `${t} on="${g.on}" 不在作用点上（可用：${DUET_ON.join(" / ")}）`);
    if (!g.slot) hard("S5", `${t} 缺 slot（谁的共鸣链决定这条门槛）`);
    else if (!BR_SLOTS.includes(g.slot)) hard("S5", `${t} slot="${g.slot}" 不是 DATA_BRIDGES.slots 的能力名（可用：${BR_SLOTS.join(" / ")}）`);
    if (!(Number.isInteger(g.chainMin) && g.chainMin >= 0 && g.chainMin <= 6)) hard("S5", `${t} chainMin=${g.chainMin} 必须是 0~6 的整数`);
    const acts = ["capAdd", "capFloor", "stackAdd", "mul", "buff"].filter(k => g[k] != null);
    if (!acts.length) hard("S5", `${t} 一个动作都没写（capAdd / capFloor / stackAdd / mul / buff 至少一个）`);
    if (g.icd != null && !(Number(g.icd) > 0)) hard("S5", `${t} icd=${g.icd} 必须是正数（秒）`);
    // ★ v422：`provide` 的形状契约（见 GATE_KEYS 上方注释）
    if (g.provide != null && typeof g.provide !== "boolean") hard("S5", `${t} provide 必须是布尔（true = 这一层由 owner 提供）`);
    if (g.provide && g.stackAdd == null) hard("S5", `${t} 写了 provide:true 却没有 stackAdd（没有叠层动作就无从「提供」）`);
    if (g.mul != null && !(Number(g.mul) > 0)) hard("S5", `${t} mul=${g.mul} 必须是正数（倍率）`);
    // slot owner（拿它校验技能 code / 模态白名单）—— owner 不在队时门槛本就不生效，这里只查「写对没写对」
    const owner = String((((W.DATA_BRIDGES || {}).slots || {})[g.slot] || {}).owner || "");
    const ownerCodes = owner ? codesOf(owner) : [];
    const w = g.when;
    if (w != null) {
      if (typeof w !== "object" || Array.isArray(w)) hard("S5", `${t} when 必须是对象 {skills, mode, stacksActive}`);
      else {
        for (const k of Object.keys(w)) if (!GATE_WHEN_KEYS.includes(k)) hard("S5", `${t} when 有未知参数 "${k}"（可用：${GATE_WHEN_KEYS.join(" / ")}）`);
        if (w.skills != null) {
          if (!Array.isArray(w.skills) || !w.skills.length) hard("S5", `${t} when.skills 必须是非空数组`);
          else if (ownerCodes.length) for (const c of w.skills) {
            if (!ownerCodes.includes(String(c))) hard("S5", `${t} when.skills 含不存在的 "${c}"（不在 ${owner} 的技能库里 → 永不触发）`);
          }
        }
        if (w.mode != null) {
          const modes = ((W.DATA_CHAR_MODES || {})[owner] || []);
          if (modes.length && !modes.includes(String(w.mode))) hard("S5", `${t} when.mode="${w.mode}" 不在 ${owner} 的模态表里（${modes.join(" / ")}）`);
        }
        if (w.stacksActive != null && typeof w.stacksActive !== "boolean") hard("S5", `${t} when.stacksActive 必须是布尔`);
      }
    }
    const bf = g.buff;
    if (bf != null) {
      if (typeof bf !== "object" || Array.isArray(bf)) hard("S5", `${t}.buff 必须是对象`);
      else {
        for (const k of Object.keys(bf)) if (!GATE_BUFF_KEYS.includes(k)) hard("S5", `${t}.buff 有未知参数 "${k}"（可用：${GATE_BUFF_KEYS.join(" / ")}）`);
        if (!bf.id) hard("S5", `${t}.buff 缺 id`);
        if (!bf.name) hard("S5", `${t}.buff 缺 name（账本/界面要显示）`);
        if (!bf.zone) hard("S5", `${t}.buff 缺 zone`);
        else if (!ZONES_ALL.includes(bf.zone) && !ZONES_BUFF.includes(bf.zone)) hard("S5", `${t}.buff.zone="${bf.zone}" 不在乘区词表（data\\枚举-乘区.js）`);
        if (bf.base == null) hard("S5", `${t}.buff 缺 base（数值基数；纯按层数给的写 0）`);
        if (bf.per != null && !(Number(bf.perCap) > 0)) hard("S5", `${t}.buff.per 写了却没给正数 perCap（每层上限）`);
        if (bf.window != null && bf.window !== "duet") hard("S5", `${t}.buff.window="${bf.window}" 只支持 "duet"（窗口跟着【同奏增益】）`);
        if (bf.window == null && !(Number(bf.dur) > 0)) hard("S5", `${t}.buff 没写 window:"duet" 时必须给正数 dur（秒）`);
        if (bf.forNext && bf.forSelf) hard("S5", `${t}.buff 的 forNext（给下一位登场）与 forSelf（给 owner）互斥`);
        if (bf.onlySkills != null) {
          if (!Array.isArray(bf.onlySkills) || !bf.onlySkills.length) hard("S5", `${t}.buff.onlySkills 必须是非空数组`);
          else if (ownerCodes.length) for (const c of bf.onlySkills) {
            if (!ownerCodes.includes(String(c))) hard("S5", `${t}.buff.onlySkills 含不存在的 "${c}"（不在 ${owner} 的技能库里）`);
          }
        }
      }
    }
  }
  // 反向脱节：声明了门槛却没有任何「按能力名取槽位」的实现会读到它 —— 只查最典型的两个作用点是否都有条目
  for (const must of ["cap", "cast"]) {
    if (DUET_GATES.length && !DUET_GATES.some(g => g.on === must)) warn("S5", `${tag} 里一条 on:"${must}" 都没有（引擎该作用点会空转）`);
  }
}

// ---------------------------------------------------------------- v420 迁移批 4-6：诊断只读视图归属（DATA_MECH_VIEW）
//   ★ 为什么在契约层：这 7 条视图是引擎末尾「旧字段名兼容层」的 owner 登记。owner 拼错 = 该视图**永远 null**
//     （诊断面板少一块、测试读不到值），而引擎不会报错。三条：
//     ① `views` 非空、每个键的键白名单（owner / why）；
//     ② owner 必须是已知角色（CHARS）；
//     ③ owner 必须有 DATA_STATES 声明（否则 `_mech` 里根本没有 token → 视图恒 null）。
const MV_TBL = W.DATA_MECH_VIEW || {};
const MV_VIEWS = (MV_TBL && MV_TBL.views) || {};
{
  const tag = "DATA_MECH_VIEW";
  if (!Object.keys(MV_VIEWS).length) hard("S5", `${tag}.views 不存在或为空（6+1 处诊断视图会退回硬编码角色名）`);
  for (const k of Object.keys(MV_VIEWS)) {
    const d = MV_VIEWS[k] || {};
    for (const kk of Object.keys(d)) if (!["owner", "why"].includes(kk)) hard("S5", `${tag}.views.${k} 有未知参数 "${kk}"（可用：owner / why）`);
    if (!d.owner) hard("S5", `${tag}.views.${k} 缺 owner`);
    else if (!CHARS.has(String(d.owner))) hard("S5", `${tag}.views.${k}.owner="${d.owner}" 不是已知角色`);
    else if (!STATES[String(d.owner)]) hard("S5", `${tag}.views.${k}.owner=${d.owner} 没有 DATA_STATES 声明（_mech 里没有 token → 视图恒 null）`);
  }
}

// ---------------------------------------------------------------- v423 近似机制透明化：近似项登记表契约（DATA_APPROX）
//   ★ 为什么在契约层：近似项是「原文没给数值、只能近似」的**公开登记**（用户要求不能藏起来），
//     写错的形态全部**静默**：id 拼错 = 表达式里的开关恒为「开」（`window.Approx.on` 对未知 id 返回 true）；`
//     skills` 里的 code 不属于该角色 = 轴行上永远不出提示；`wired:false` 写成 `wired:"false"`（字符串）=
//     界面提示不显示「登记项」。六条：
//     ① items 非空；② 每条键白名单；③ id 唯一且非空；
//     ④ `chr` 是空串（全局项）或已知角色；`skills` 都是该角色的技能 code（全局项不查技能归属）；
//     ⑤ `def` / `wired` 必须是布尔；lack / now / off / effect / hint / delta 必须是非空字符串
//        （「不要藏起来」的硬要求：每条都要说清缺什么、现在怎么算、关掉怎么算）；
//     ⑥ 表达式里引用的 `approx('<id>')` / `approxV('<id>','<key>')` 必须在本表里（id 与 inputs.key 都要对）。
{
  const APX = W.DATA_APPROX || {};
  const ITEMS = Array.isArray(APX.items) ? APX.items : [];
  const tag = "DATA_APPROX";
  const ITEM_KEYS = ["id", "chr", "name", "lack", "now", "off", "effect", "def", "wired", "hint", "skills", "inputs", "delta"];
  const IN_KEYS = ["key", "label", "unit", "min", "max", "defNull", "skills", "note"];
  if (!ITEMS.length) hard("S5", `${tag}.items 不存在或为空（近似项开关没有数据来源，界面那条汇总条会是空的）`);
  const seen = {};
  const byId = {};
  for (let i = 0; i < ITEMS.length; i++) {
    const it = ITEMS[i] || {};
    const t = `${tag}.items[${i}]${it.id ? "（" + it.id + "）" : ""}`;
    for (const k of Object.keys(it)) if (!ITEM_KEYS.includes(k)) hard("S5", `${t} 有未知参数 "${k}"（可用：${ITEM_KEYS.join(" / ")}）`);
    if (!it.id) hard("S5", `${t} 缺 id（表达式里按 id 取开关）`);
    else if (seen[it.id]) hard("S5", `${t} id="${it.id}" 与前面重复`);
    else { seen[it.id] = true; byId[it.id] = it; }
    if (!it.name) hard("S5", `${t} 缺 name（轴行提示与顶部汇总条都靠它）`);
    for (const k of ["lack", "now", "off", "effect", "hint", "delta"]) {
      if (typeof it[k] !== "string" || !it[k].trim()) hard("S5", `${t} 缺 ${k}（每条近似项都要写清：缺什么 / 现在怎么算 / 关掉怎么算 / 影响 / 轴行提示 / 开关的差）`);
    }
    for (const k of ["def", "wired"]) if (typeof it[k] !== "boolean") hard("S5", `${t}.${k} 必须是布尔（写成字符串会让界面判断失效）`);
    const chr = String(it.chr || "");
    if (chr && !CHARS.has(chr)) hard("S5", `${t}.chr="${chr}" 不是已知角色（空串 = 与角色无关的全局项）`);
    if (!Array.isArray(it.skills)) hard("S5", `${t}.skills 必须是数组（空数组 = 只在顶部汇总条出现）`);
    else {
      // ★ v425：每条近似项**必须能就地勾**（用户 2026-11-19 第 3 次点名）→ `skills` 不许为空；
      //   全局项（`chr` 空）的锚写 `"*"`（任意轴行都出提示），角色专属项写该角色真正读它的技能 code。
      if (!it.skills.length) hard("S5", `${t}.skills 是空数组 —— 这条近似项只能在顶部汇总条勾，轴行里看不到（用户要求「全都要能就地勾」）`);
      if (it.skills.indexOf("*") >= 0 && chr) hard("S5", `${t}.skills 里有 "*"（任意行），但 chr="${chr}" —— "*" 只允许出现在全局项（chr 为空串）上`);
      const codes = chr ? codesOf(chr) : null;
      for (const s of it.skills) {
        if (typeof s !== "string" || !s) { hard("S5", `${t}.skills 里有空/非字符串项`); continue; }
        if (s === "*") continue;
        if (codes && codes.indexOf(s) < 0) hard("S5", `${t}.skills 里的 "${s}" 不是 ${chr} 的技能 code（轴行上永远不会出提示）`);
      }
    }
    if (it.inputs != null && !Array.isArray(it.inputs)) hard("S5", `${t}.inputs 必须是数组`);
    const keys = [];
    for (const f of (it.inputs || [])) {
      const ft = `${t}.inputs${f && f.key ? "（" + f.key + "）" : ""}`;
      for (const k of Object.keys(f || {})) if (!IN_KEYS.includes(k)) hard("S5", `${ft} 有未知参数 "${k}"（可用：${IN_KEYS.join(" / ")}）`);
      if (!f || !f.key) hard("S5", `${ft} 缺 key（表达式里写 approxV('<id>','<key>')）`);
      else if (keys.includes(f.key)) hard("S5", `${ft} key 重复`);
      else keys.push(f.key);
      if (!f || !f.label) hard("S5", `${ft} 缺 label（输入框前面的字）`);
      if (f && f.min != null && !isNum(Number(f.min))) hard("S5", `${ft}.min 必须是数字`);
      if (f && f.max != null && !isNum(Number(f.max))) hard("S5", `${ft}.max 必须是数字`);
      if (f && f.skills != null) {
        if (!Array.isArray(f.skills)) hard("S5", `${ft}.skills 必须是数组（= 这个输入框出现在哪些行上）`);
        else {
          const codes2 = chr ? codesOf(chr) : null;
          for (const s of f.skills) if (codes2 && codes2.indexOf(s) < 0) hard("S5", `${ft}.skills 里的 "${s}" 不是 ${chr} 的技能 code`);
        }
      }
    }
  }
  // ⑥ 表达式引用的 id / key 必须已声明（拼错 = 恒开 / 恒 0，静默）
  const exprs = [];
  for (const cn of Object.keys(STATES)) {
    for (const r of ((STATES[cn] || {}).rules || [])) {
      for (const bag of [r.if, r.set, r.gain, r.take, r.add, r.use]) {
        if (typeof bag === "string") exprs.push([`DATA_STATES.${cn}`, bag]);
        else if (bag && typeof bag === "object") for (const k of Object.keys(bag)) if (typeof bag[k] === "string") exprs.push([`DATA_STATES.${cn}`, bag[k]]);
      }
      for (const b of (r.buff || [])) for (const k of ["value", "start", "end", "dur", "if"]) if (typeof b[k] === "string") exprs.push([`DATA_STATES.${cn}.buff`, b[k]]);
    }
  }
  // ★ v481：**通用声明块**的规则表达式也过同一套（否则通用块里的 approx 拼错没人管）
  for (const g of (W.DATA_STATES_GENERIC || [])) {
    const gtag = `DATA_STATES_GENERIC["${String((g && g.id) || "?")}"]`;
    for (const r of (g.rules || [])) {
      for (const bag of [r.if, r.set, r.gain, r.take, r.add, r.use]) {
        if (typeof bag === "string") exprs.push([gtag, bag]);
        else if (bag && typeof bag === "object") for (const k of Object.keys(bag)) if (typeof bag[k] === "string") exprs.push([gtag, bag[k]]);
      }
      for (const b of (r.buff || [])) for (const k of ["value", "start", "end", "dur", "if"]) if (typeof b[k] === "string") exprs.push([gtag + ".buff", b[k]]);
    }
  }
  for (const m of MODS) {
    if (typeof m.expr === "string") exprs.push([`DATA_MODS.${m.chr}`, m.expr]);
    for (const bag of [m.when && m.when.expr, m.add]) {
      if (typeof bag === "string") exprs.push([`DATA_MODS.${m.chr}`, bag]);
      else if (bag && typeof bag === "object") for (const k of Object.keys(bag)) if (typeof bag[k] === "string") exprs.push([`DATA_MODS.${m.chr}`, bag[k]]);
    }
  }
  let refs = 0;
  for (const [where, s] of exprs) {
    for (const mm of s.matchAll(/approx\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      refs++;
      if (!byId[mm[1]]) hard("S5", `${where} 表达式引用了未登记的近似项 approx('${mm[1]}')（未登记的 id 在引擎里恒为「开」，拼错 = 静默）`);
    }
    for (const mm of s.matchAll(/approxV\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/g)) {
      refs++;
      const it = byId[mm[1]];
      if (!it) hard("S5", `${where} 表达式引用了未登记的近似项 approxV('${mm[1]}','${mm[2]}')`);
      else if (!(it.inputs || []).some(f => f.key === mm[2])) {
        hard("S5", `${where} 的 approxV('${mm[1]}','${mm[2]}') 引用了未声明的输入 key（该近似项只有：${((it.inputs || []).map(f => f.key).join(" / ") || "无")}）`);
      }
    }
  }
  if (refs === 0) warn("S5", `${tag} 有 ${ITEMS.length} 条近似项，但没有任何声明引用它们（全是登记项 → 开关只会改界面、不改数字）`);
}


// 这三张表（配装源表 / 方案表 / 效应用数值表）搬进 data\ 之后，**「保存」会把它们序列化写回**，
// 所以契约的重点不是「有没有数据」，而是「有没有登记成可写回的形状」：
//   · 文件在 `DATA_FILES` 里、**全局在 vars() 里** —— 少任何一个，保存要么丢改动、要么用空文本覆盖文件；
//   · 装着**函数**的表（效应倍率）反过来：必须**不在** DATA_FILES（否则保存一次 = 函数全变 null = 效应伤害归 0）。
{
  const MECH = W.DATA_EFFECT_MECH || {};
  // 角色键两套（DATA_CHAR_DB 用中文名、DATA_CHARS 用拼音键）→ 校验「是不是已知角色」用并集
  const CHR_ALL = new Set([...CHARS].concat(Object.keys(W.DATA_CHARS || {})));
  const OFFM = W.DATA_OFFSET_MECH || {};
  const EPAR = W.DATA_EFFECT_PARAMS || {};
  const FMULT = W.DATA_EFFECT_F_MULT || {};
  const PLANS = W.DATA_PLANS;
  const TEAM = W.DATA_TEAM;
  const ECFG = W.DATA_ECHO_CONFIG || {};
  const EFF_NAMES = ["光噪效应", "风蚀效应", "聚爆效应", "虚湮效应", "霜渐效应", "电磁效应"];
  const MECH_KEYS = ["kind", "elem", "interval", "tickDelta", "halveOnTick", "maxStacks", "dur", "decay",
    "defPerStack", "base", "upExtra", "elemCoef", "clearsOnMax"];

  // ① 异常效应机制表：六种效应齐、形状对、DOT 必须有 interval
  if (!Object.keys(MECH).length) hard("S5", "DATA_EFFECT_MECH 不存在或为空（异常效应机制表没有数据来源）");
  for (const nm of EFF_NAMES) {
    const m = MECH[nm];
    if (!m) { hard("S5", `DATA_EFFECT_MECH 缺「${nm}」（这种效应会变成：上限 99、不结算）`); continue; }
    for (const k of Object.keys(m)) if (!MECH_KEYS.includes(k)) hard("S5", `DATA_EFFECT_MECH["${nm}"] 有未知参数 "${k}"（可用：${MECH_KEYS.join(" / ")}）`);
    if (!["dot", "burst", "debuff"].includes(m.kind)) hard("S5", `DATA_EFFECT_MECH["${nm}"].kind="${m.kind}" 只能是 dot / burst / debuff`);
    if (!(Number(m.maxStacks) >= 1)) hard("S5", `DATA_EFFECT_MECH["${nm}"].maxStacks 必须是 ≥1 的整数（层数上限）`);
    if (!(Number(m.dur) > 0)) hard("S5", `DATA_EFFECT_MECH["${nm}"].dur 必须是正数（秒）`);
    if (m.kind === "dot" && !(Number(m.interval) > 0)) hard("S5", `DATA_EFFECT_MECH["${nm}"] 是 DOT，必须给正数 interval（秒）`);
    if (m.kind !== "dot" && m.interval != null) warn("S5", `DATA_EFFECT_MECH["${nm}"] 不是 DOT 却写了 interval（不会被读）`);
    if (m.defPerStack != null && !(Number(m.defPerStack) >= 0)) hard("S5", `DATA_EFFECT_MECH["${nm}"].defPerStack 必须 ≥ 0`);
  }
  for (const nm of Object.keys(MECH)) if (!EFF_NAMES.includes(nm) && nm !== "霜冻效应") warn("S5", `DATA_EFFECT_MECH 多了「${nm}」—— 不在 6 种效应里（新增效应要同步 DATA_EFFECTS / 倍率表 / 引擎口径）`);

  // ② 偏移 → 干涉映射（3 条，键必须是 DATA_EFFECTS 里登记过的偏移名）
  const OFF_KEYS = ["toInterfere", "dur", "offsetDur", "resp"];
  if (!Object.keys(OFFM).length) hard("S5", "DATA_OFFSET_MECH 不存在或为空（偏移永远不变干涉 → 骇破/震谐/集谐全断）");
  for (const k of Object.keys(OFFM)) {
    const o = OFFM[k] || {};
    // ★ 骇破·偏移 是 v124 的第三套体系，套装/武器原文从不点名它（只点名震谐/集谐）→ 允许不在 DATA_EFFECTS
    if (!(W.DATA_EFFECTS || {})[k] && k !== "骇破·偏移") hard("S5", `DATA_OFFSET_MECH 的键 "${k}" 没在 DATA_EFFECTS 里登记（套装/武器按名字匹配 → 永不触发）`);
    for (const kk of Object.keys(o)) if (!OFF_KEYS.includes(kk)) hard("S5", `DATA_OFFSET_MECH["${k}"] 有未知参数 "${kk}"（可用：${OFF_KEYS.join(" / ")}）`);
    if (!o.toInterfere) hard("S5", `DATA_OFFSET_MECH["${k}"].toInterfere 缺（转成哪个干涉）`);
    if (!(Number(o.dur) > 0)) hard("S5", `DATA_OFFSET_MECH["${k}"].dur 必须是正数（干涉持续秒数）`);
    if (o.offsetDur != null && !(Number(o.offsetDur) >= 0)) hard("S5", `DATA_OFFSET_MECH["${k}"].offsetDur 必须 ≥ 0`);
    if (o.resp != null && typeof o.resp !== "boolean") hard("S5", `DATA_OFFSET_MECH["${k}"].resp 必须是布尔`);
  }

  // ③ 效应全局基础参数（3674 / 电磁爆发 / 霜渐本体 / 霜冻改写）
  if (!(Number(EPAR.anomBase90) > 0)) hard("S5", "DATA_EFFECT_PARAMS.anomBase90 必须是正数（90 级异常效应基础值）");
  const EB = EPAR.elecBurst || {};
  if (!EB.of || !Object.keys(EB.of).length) hard("S5", "DATA_EFFECT_PARAMS.elecBurst.of 缺（哪个效应满层溢出成【电磁爆发】）");
  else for (const k of Object.keys(EB.of)) if (!MECH[k]) hard("S5", `DATA_EFFECT_PARAMS.elecBurst.of 的键 "${k}" 不在 DATA_EFFECT_MECH 里`);
  for (const k of ["baseCap", "upExtra", "gainPerStack"]) if (!(Number(EB[k]) >= 0)) hard("S5", `DATA_EFFECT_PARAMS.elecBurst.${k} 必须 ≥ 0`);
  if (!(Number(EB.baseCap) >= 1)) hard("S5", "DATA_EFFECT_PARAMS.elecBurst.baseCap 必须是 ≥1 的整数");
  if (typeof (EPAR.xiangjianBody || {}).on !== "boolean") hard("S5", "DATA_EFFECT_PARAMS.xiangjianBody.on 必须是布尔（霜渐本体总开关）");
  const SF = EPAR.shuangfrost || {};
  // ★ v596（U-01 批）：`baseCap` 从「必须项」改成「禁止项」—— 它是**无读者的死字段**
  //   （真正生效的是 `DATA_EFFECT_MECH["霜冻效应"].maxStacks`，唯一基础读点 = 引擎
  //   `effectMaxStacks()` → `effectBaseStacks()`，由近似开关 `eff_base_layer` 在 10/1 间切换）。
  //   留着两个 10 会让后续调参只改到无效的那一个 ⇒ 现在数据里出现 `shuangfrost.baseCap` 直接判硬错。
  for (const k of ["on", "name", "alias", "extraMult", "extraMultC3"]) {
    if (SF[k] === undefined) hard("S5", `DATA_EFFECT_PARAMS.shuangfrost 缺 ${k}（霜冻改写参数）`);
  }
  if (SF.on != null && typeof SF.on !== "boolean") hard("S5", "DATA_EFFECT_PARAMS.shuangfrost.on 必须是布尔");
  if (SF.alias && !MECH[SF.alias]) hard("S5", `DATA_EFFECT_PARAMS.shuangfrost.alias="${SF.alias}" 不在 DATA_EFFECT_MECH 里（倍率共用会取空）`);
  if (SF.baseCap !== undefined) hard("S5", "DATA_EFFECT_PARAMS.shuangfrost.baseCap 已删除（U-01）——基础层数唯一读点是 effectMaxStacks()+eff_base_layer 开关，不许再造第二个常量");
  if (SF.name && MECH[SF.name] && SF.alias && MECH[SF.name].clearsOnMax) hard("S5", `DATA_EFFECT_MECH["${SF.name}"] 不该 clearsOnMax（原文：冰冻期间可继续附加）`);

  // ④ 效应倍率表（函数表）：6 种 + 别名都要有 f，why 不许空；别名必须指向表内的效应
  if (!Object.keys(FMULT).length) hard("S5", "DATA_EFFECT_F_MULT 不存在或为空（data\\效应-倍率.js 没载入 → 所有效应伤害 = 0）");
  for (const nm of EFF_NAMES) {
    const t = FMULT[nm];
    if (!t) { hard("S5", `DATA_EFFECT_F_MULT 缺「${nm}」→ effectF 返回 0（这种效应彻底不造成伤害）`); continue; }
    if (typeof t.f !== "function") hard("S5", `DATA_EFFECT_F_MULT["${nm}"].f 必须是函数（缺了 = 该效应不造成伤害）`);
    if (!t.why) hard("S5", `DATA_EFFECT_F_MULT["${nm}"] 没写 why（公式出处），以后复核只能猜`);
    if (t.alias && !FMULT[t.alias]) hard("S5", `DATA_EFFECT_F_MULT["${nm}"].alias="${t.alias}" 不在表里（别名倍率取空 → 0 伤害）`);
  }
  for (const nm of Object.keys(FMULT)) if (!EFF_NAMES.includes(nm)) {
    if (!FMULT[nm].alias) warn("S5", `DATA_EFFECT_F_MULT 多了「${nm}」却不是别名 —— 新增效应要同步 DATA_EFFECTS / 机制表 / 引擎`);
  }

  // ⑤ 方案表 + 默认队伍（axisFrom 必须指向预设轴；两者都写 = axis 优先，axisFrom 只留溯源）
  if (!Array.isArray(PLANS) || !PLANS.length) hard("S5", "DATA_PLANS 不存在或为空（配队方案没有默认值了）");
  else {
    const seen = new Set();
    for (const p of PLANS) {
      const tag = `DATA_PLANS[${p && p.id}]`;
      if (!p || typeof p !== "object" || Array.isArray(p)) { hard("S5", "DATA_PLANS 的条目必须是对象"); continue; }
      if (!p.id) hard("S5", `${tag} 缺 id（方案的主键，切方案靠它）`);
      else if (seen.has(p.id)) hard("S5", `${tag} id 重复`);
      else seen.add(p.id);
      if (!p.name) hard("S5", `${tag} 缺 name（下拉里显示这个）`);
      const tm = p.team || {};
      for (const sl of ["main", "sub1", "sub2"]) {
        if (!tm[sl]) hard("S5", `${tag}.team 缺 ${sl}`);
        else if (!CHR_ALL.has(String(tm[sl]))) hard("S5", `${tag}.team.${sl}="${tm[sl]}" 不是已知角色（DATA_CHAR_DB / DATA_CHARS 里都没有 → 切到该方案会报错）`);
      }
      if (!Array.isArray(p.axis) && !p.axisFrom) hard("S5", `${tag} 既没 axis 也没 axisFrom（切到这个方案 = 空轴）`);
      if (p.axisFrom && !(W.DATA_PRESET_AXES || {})[p.axisFrom]) hard("S5", `${tag}.axisFrom="${p.axisFrom}" 不在 DATA_PRESET_AXES 里（轴的来路断了）`);
      if (p.axis != null && !Array.isArray(p.axis)) hard("S5", `${tag}.axis 必须是数组（行 = {t, chr, skill, …}）`);
      if (p.echo != null && (typeof p.echo !== "object" || Array.isArray(p.echo))) hard("S5", `${tag}.echo 必须是对象或 null`);
    }
  }
  if (!TEAM || typeof TEAM !== "object" || Array.isArray(TEAM)) hard("S5", "DATA_TEAM 不存在（启动时的默认三人没有来源）");
  else for (const sl of ["main", "sub1", "sub2"]) {
    if (!TEAM[sl]) hard("S5", `DATA_TEAM 缺 ${sl}`);
    else if (!CHR_ALL.has(String(TEAM[sl]))) hard("S5", `DATA_TEAM.${sl}="${TEAM[sl]}" 不是已知角色`);
  }

  // ⑥ 配装源表：11 个手写角色、5 槽、星级/主词条/链数合法
  const EC_KEYS = ["set", "slots", "fixedAtk", "first4c", "echo4c", "weaponName", "weapon", "chain", "subTier", "harmBoost", "mode"];
  const EC_HAND = ["漂泊者-衍射", "zan", "fei", "shou", "chun", "lok", "jin", "zhe", "qing", "da", "mo"];
  if (!Object.keys(ECFG).length) hard("S5", "DATA_ECHO_CONFIG 不存在或为空（配装面板全部变空壳）");
  for (const k of Object.keys(ECFG)) {
    const c = ECFG[k] || {};
    for (const kk of Object.keys(c)) if (!EC_KEYS.includes(kk) && kk !== "autoConfig") warn("S5", `DATA_ECHO_CONFIG["${k}"] 有未知参数 "${kk}"（引擎不读；确认不是拼错）`);
    if (!Array.isArray(c.slots) || c.slots.length !== 5) { hard("S5", `DATA_ECHO_CONFIG["${k}"] 必须正好 5 个槽（现在 ${(c.slots || []).length}）`); continue; }
    let star = 0;
    c.slots.forEach((s, i) => {
      star += Number(s.star) || 0;
      if ([1, 3, 4].indexOf(Number(s.star)) < 0) hard("S5", `DATA_ECHO_CONFIG["${k}"].slots[${i}].star=${s.star} 只能是 1/3/4`);
    });
    if (star > 12) hard("S5", `DATA_ECHO_CONFIG["${k}"] 总星数 ${star} > 12`);
    if (c.chain != null && !(Number.isInteger(Number(c.chain)) && Number(c.chain) >= 0 && Number(c.chain) <= 6)) hard("S5", `DATA_ECHO_CONFIG["${k}"].chain=${c.chain} 必须是 0~6 的整数`);
  }
  for (const k of EC_HAND) if (!ECFG[k]) hard("S5", `DATA_ECHO_CONFIG 缺手写角色「${k}」（配置丢了这个角色的声骸就变空壳）`);

  // ⑥b 声骸预设模板（v421 一起搬出 HTML：界面「预设」下拉一键填槽、可新建/删除）
  const PRESETS = W.DATA_ECHO_PRESETS;
  if (!Array.isArray(PRESETS) || !PRESETS.length) hard("S5", "DATA_ECHO_PRESETS 不存在或为空（配装面板的预设下拉会空）");
  else {
    const pseen = new Set();
    for (const p of PRESETS) {
      const tag = `DATA_ECHO_PRESETS[${(p && p.id) || "?"}]`;
      if (!p || typeof p !== "object" || Array.isArray(p)) { hard("S5", "DATA_ECHO_PRESETS 的条目必须是对象"); continue; }
      if (!p.id) hard("S5", `${tag} 缺 id（下拉回填按 id 找）`);
      else if (pseen.has(p.id)) hard("S5", `${tag} id 重复`);
      else pseen.add(p.id);
      if (!p.name) hard("S5", `${tag} 缺 name（下拉里显示这个）`);
      if (!p.forChr) hard("S5", `${tag} 缺 forChr（挂给谁；全部角色用 "all"）`);
      else if (p.forChr !== "all" && !CHR_ALL.has(String(p.forChr))) warn("S5", `${tag}.forChr="${p.forChr}" 不是已知角色（这个预设永远不会出现在任何人的下拉里）`);
      if (!Array.isArray(p.slots) || p.slots.length !== 5) hard("S5", `${tag}.slots 必须正好 5 个槽`);
      else {
        let st = 0;
        p.slots.forEach((sl, i) => {
          st += Number(sl.star) || 0;
          if ([1, 3, 4].indexOf(Number(sl.star)) < 0) hard("S5", `${tag}.slots[${i}].star=${sl.star} 只能是 1/3/4`);
        });
        if (st > 12) hard("S5", `${tag} 总星数 ${st} > 12`);
      }
      if (p.chain != null && !(Number.isInteger(Number(p.chain)) && Number(p.chain) >= 0 && Number(p.chain) <= 6)) hard("S5", `${tag}.chain=${p.chain} 必须是 0~6 的整数`);
    }
  }

  // ⑦ 清单一致性（最要命的一条：登记错 = 保存丢数据 / 保存冲掉函数）
  const htmlPath = WS + "鸣潮伤害模拟器.html";
  let dfBlock = "", htmlText = "";
  try {
    htmlText = await fs.readFile(htmlPath, "utf8");
    dfBlock = htmlText.slice(htmlText.indexOf("const DATA_FILES = {"), htmlText.indexOf("const HIST_PREFIX"));
    if (dfBlock.length < 100) hard("S5", "读不到引擎里的 DATA_FILES 清单（搬迁契约无法核对）");
  } catch (e) { hard("S5", "读不到 鸣潮伤害模拟器.html：" + e.message); }
  const dfVars = {};
  if (dfBlock) {
    // 条目是「一行一个文件」（多行的话把续行也接上，直到以 `},` 收尾）
    const lines = dfBlock.split("\n");
    let cur = null;
    for (const ln of lines) {
      const m = /^\s{6}"([^"]+\.js)":\s*\{(.*)$/.exec(ln);
      if (m) { cur = m[1]; dfVars[cur] = (dfVars[cur] || "") + m[2]; continue; }
      if (cur && ln.trim()) dfVars[cur] += ln;
    }
    // 必须登记（会被保存重写 / 整包快照要带上）
    const mustListed = {
      "方案-配装.js": ["DATA_ECHO_CONFIG", "DATA_ECHO_PRESETS"],
      "方案-预设.js": ["DATA_PRESET_AXES", "DATA_PLANS", "DATA_TEAM"],
      "枚举-效应.js": ["DATA_EFFECTS", "DATA_EFFECT_MECH", "DATA_OFFSET_MECH", "DATA_EFFECT_PARAMS"],
    };
    for (const f of Object.keys(mustListed)) {
      const cfg = dfVars[f];
      if (cfg == null) { hard("S5", `DATA_FILES 清单里没有 ${f} —— 界面上改它保存会丢（只活 localStorage）`); continue; }
      for (const g of mustListed[f]) {
        if (cfg.indexOf('"' + g + '"') < 0) hard("S5", `DATA_FILES["${f}"].vars() 里没有 ${g} —— 保存会用空文本覆盖文件（比「没登记」更糟）`);
      }
    }
    // 必须**不**登记（含函数 / 注释密集的只读声明文件）
    //   ★ v424 批 5-2（D1）：+`声骸-推荐.js` —— 官方推荐配装只读展示表，不进 DATA_FILES 才不会在
    //     「保存源数据」时被 JSON 化（注释全丢），而且它本来就不该被写回。
    for (const f of ["效应-倍率.js", "机制-状态.js", "声骸-推荐.js"]) {
      if (dfVars[f] != null) hard("S5", `DATA_FILES 清单里出现了 ${f} —— 这个文件装着函数/注释，JSON 化会把内容冲掉（保存一次就废）`);
    }
    // ★ v439（审视 R6 遗留①的根修 + 防再犯，D169）：**凡是登记进 DATA_FILES 的文件，html 里必须有它的
    //   `<script src="data/xxx.js">`** —— 否则页面不加载 → vars() 里的全局恒 undefined → 保存这个文件时
    //   只会写出「模拟器保存于 …」那一行注释头，**整张表静默清空**（改前的 `角色-官方面板.js` 就是这么
    //   把 65 角色 / 90 级权威面板写成 51 字符空壳的，实测见 _work\v439 报告）。
    //   引擎侧同批改 `serializeDataFile()` 为「缺全局就抛错拒写」（第二道兜底），这条静态契约管的是「登记与加载两头都漏」。
    const scriptSrc = new Set([...htmlText.matchAll(/<script[^>]*\bsrc="data\/([^"]+)"/g)].map(m => m[1]));
    for (const f of Object.keys(dfVars)) {
      if (!scriptSrc.has(f)) hard("S5", `DATA_FILES 登记了 "${f}"，但 html 里没有 <script src="data/${f}"> —— 页面不加载它，`
        + `保存这个文件会把整张表写成只剩注释头的空壳（v439：要么补 <script src>，要么从清单摘掉）`);
    }
    // 反向契约：只读比对源 `角色-官方面板.js` 两头都不许出现（页面不加载 + 不写回，v439 定性的落点）
    if (dfVars["角色-官方面板.js"] != null) hard("S5", "DATA_FILES 里又出现了 角色-官方面板.js —— 它是 gen_official_panel.py 的生成表、页面 0 个运行时读者，v439 已摘掉（只读比对源不该参与写回，见 MEMORY 六 v439）");
    if (scriptSrc.has("角色-官方面板.js")) hard("S5", "html 里又出现了 <script src=\"data/角色-官方面板.js\"> —— v439 定性为「页面不需要它」（0 个运行时读者），加回来只会在每次 recalc 白背 9.6KB");
    // ★ v457（第三件 · D213）：**`data\_manifest.js` 的 `status` 是两个方向的契约** ——
    //   live（= 引擎已 `<script>` 载入）必须真的被加载：由 `_vendor\domtest\lib\domtest.mjs` 的
    //   `auditDataLists()` ③ 守（`LIVE_NOT_LOADED`，domtest 一跑就红）；
    //   **draft（= 已建未接线）则不许被加载** —— 这里是它的牙齿：谁接线了却忘了把 status 改成 live，
    //   就判红。两边合起来 = 「live ⇔ 已加载」，draft 不会变成「永久白名单」。
    const MF = (ctx.window || {}).DATA_MANIFEST || null;
    if (!MF || !Array.isArray(MF.files)) hard("S5", "data\\_manifest.js 没有 window.DATA_MANIFEST.files（数据层台账没了，磁盘↔manifest 对账无从谈起）");
    else {
      const seenF = new Set();
      for (const it of MF.files) {
        if (!it || typeof it.file !== "string") { hard("S5", "DATA_MANIFEST.files 里有条目缺 file 字段"); continue; }
        if (seenF.has(it.file)) hard("S5", `DATA_MANIFEST.files 里 "${it.file}" 登记了两遍`);
        seenF.add(it.file);
        if (["live", "draft"].indexOf(it.status) < 0) hard("S5", `DATA_MANIFEST["${it.file}"].status="${it.status}" 只能是 live（引擎已加载）/ draft（已建未接线）`);
        if (!Array.isArray(it.vars) || !it.vars.length) hard("S5", `DATA_MANIFEST["${it.file}"].vars 必须是非空数组（登记的是「文件里有哪些全局」）`);
        if (it.status === "draft" && scriptSrc.has(it.file)) {
          hard("S5", `data\\${it.file} 在 _manifest.js 里标 status:"draft"（已建未接线），但 html 已经 <script src> 加载它了 `
            + "—— 接线了就把 status 改成 \"live\"（这条是 draft 的牙齿：不许拿 draft 当永久白名单，D213）");
        }
      }
      // 磁盘上每个 data\*.js 都必须在册（domtest 的 check-data-list ① 同一条，这里再钉一次以免只靠 domtest）
      let diskFiles = [];
      try { diskFiles = (await fs.readdir(WS + "data")).filter((f) => f.endsWith(".js")); } catch (e) { /* 读不到就跳过，domtest 会兜 */ }
      for (const f of diskFiles) if (!seenF.has(f)) hard("S5", `data\\${f} 在磁盘上但没登记进 data\\_manifest.js 的 files[]（新表要登记，否则 domtest 与台账对不上）`);
    }
  }

  // ⑧ 官方推荐配装表（只读展示，v424 批 5-2 · D1）
  //   契约三件事：① 结构齐全（source/sets/cost 形状）；② **只读**（不许出现配装字段）；
  //              ③ 不许被 DATA_FILES 收进去（上面 ⑦ 已拦，这里再钉一次语义）。
  const REC = (ctx.window || {}).DATA_SET_RECOMMEND || null;
  if (!REC) hard("S5", "data\\声骸-推荐.js 没有导出 window.DATA_SET_RECOMMEND（D1 的只读展示表）");
  else {
    const meta = REC._meta || {};
    const names = Object.keys(REC).filter((k) => k.charAt(0) !== "_");
    if (!names.length) hard("S5", "DATA_SET_RECOMMEND 里一条角色都没有");
    if (meta.readOnly !== true) hard("S5", "DATA_SET_RECOMMEND._meta.readOnly 必须显式为 true（它只做展示、不参与计算）");
    if (!Array.isArray(meta.sourceEnum) || meta.sourceEnum.join("/") !== "official/manual") {
      hard("S5", "DATA_SET_RECOMMEND._meta.sourceEnum 必须是 [\"official\",\"manual\"]");
    }
    // 只读：出现这些字段 = 有人想拿它当配装表用（那会绕过 ECHO_CONFIG，直接动数字）
    const FORBID = ["set", "setName", "slots", "mains", "weaponName", "chain", "subTier"];
    for (const n of names) {
      const r = REC[n] || {};
      const tag = `DATA_SET_RECOMMEND["${n}"]`;
      if (meta.sourceEnum.indexOf(r.source) < 0) hard("S5", `${tag}.source=${r.source} 只能是 ${meta.sourceEnum.join("/")}`);
      if (!Array.isArray(r.sets) || !r.sets.length) hard("S5", `${tag}.sets 必须是非空数组（推荐套装名）`);
      else for (const s of r.sets) { if (typeof s !== "string" || !s.trim()) hard("S5", `${tag}.sets 里有空名`); }
      if (r.cost != null) {
        for (const k of ["alloc", "c4", "c3", "c1"]) {
          if (typeof r.cost[k] !== "string") hard("S5", `${tag}.cost.${k} 必须是字符串（官方原文照录）`);
        }
      }
      for (const f of FORBID) {
        if (r[f] !== undefined) hard("S5", `${tag} 出现了配装字段 ${f} —— 本表只读展示，实际配装只能在 data\\方案-配装.js`);
      }
      if (["official", "manual"].indexOf(r.source) >= 0 && r.source === "manual" && !r.manualWhy) {
        hard("S5", `${tag}.source=manual 必须写 manualWhy（为什么人工覆盖）`);
      }
      if (r.pageType != null && ["new", "old", "none"].indexOf(r.pageType) < 0) {
        hard("S5", `${tag}.pageType=${r.pageType} 只能是 new/old/none`);
      }
      if (meta.count != null && meta.count !== names.length) hard("S5", `_meta.count=${meta.count} 与条目数 ${names.length} 不符`);
      // 官方 WIKI 用「漂泊者-男-衍射 / 漂泊者-女-导电」这种带性别的写法，项目里是不带性别的键
      //（两个性别在数据上完全同构）→ 比对前先把性别段去掉；仍查不到才算「新角色」。
      const _nz = String(n).replace(/-(男|女)-/g, "-");
      const _knownNew = (meta.knownNew || {})[n];
      if (!_knownNew && !CHARS.has(n) && !CHARS.has(_nz) && !CHARS.has(String(n).replace(/-.*$/, ""))) {
        warn("S5", `${tag} 的角色名不在已登记角色表里（新角色？若确认是新角色，写进 _meta.knownNew 并注明出处）`);
      }
      if (_knownNew) continue;   // 已登记的新角色：套装名也不在项目套装表里，属预期（不刷警告）
      for (const s of (r.sets || [])) {
        if (!ECHO_NAMES.has(s)) warn("S5", `${tag}.sets 里的「${s}」不在 data\\声骸-套装.js 的套装表里（仅供参考）`);
      }
    }
  }

  // ⑨ 响应派生（`harmResp.respSkill`）契约 —— parallel/skill-data-repair · C704
  //   ------------------------------------------------------------
  //   响应的倍率来源从「占位基数 `hack`」改成「技能库里的某条技能（官方 `hits`）」以后，数据侧有三条
  //   **静默失效**的写法，每条都只会让响应变 0 或双算，而引擎侧只有 C704 一条断言在守：
  //     ① 三种来源（`hack` / `mult` / `respSkill`）**同时写** ⇒ 其中一个永远读不到（双算温床）；
  //     ② `respSkill` 拼错 / 指向一条没有 `hits` 的技能 ⇒ 引擎 fail-closed 抛错；
  //     ③ `respSkill` 指向的技能 `Σhits ≠ mult` ⇒ 与 C701 的全库口径打架。
  //   三条都在这里判**硬错误**（H）：缺字段 / 错类型 / 未知技能一律不许过。
  for (const c of CHAR_DB) {
    const hr = c && c.harmResp;
    if (!hr) continue;
    const tag = `DATA_CHAR_DB[${c.k}].harmResp`;
    if (typeof hr !== "object" || Array.isArray(hr)) { hard("S5", `${tag} 必须是对象`); continue; }
    const srcs = ["hack", "mult", "respSkill"].filter((k) => hr[k] != null);
    if (srcs.length !== 1) {
      hard("S5", `${tag} 的倍率来源必须**恰好一个**（hack / mult / respSkill），现在是 `
        + (srcs.length ? srcs.join(" + ") : "0 个") + " —— 两个并存时必有一个永远不被读到（双算 / 静默失效）");
    }
    if (hr.cd != null && !(Number(hr.cd) > 0)) hard("S5", `${tag}.cd 必须是正数（现在 ${hr.cd}）`);
    if (hr.chainMult != null) {
      if (typeof hr.chainMult !== "object" || Array.isArray(hr.chainMult)) {
        hard("S5", `${tag}.chainMult 必须是「链数 → 倍率」对象`);
      } else {
        for (const k of Object.keys(hr.chainMult)) {
          if (!/^\d+$/.test(k)) hard("S5", `${tag}.chainMult 的键 "${k}" 必须是整数链数`);
          if (!(Number(hr.chainMult[k]) > 0)) hard("S5", `${tag}.chainMult["${k}"] 必须是正数`);
        }
      }
    }
    if (hr.respSkill != null) {
      const sk = String(hr.respSkill).trim();
      const list = SKILLS_DB[c.k] || SKILLS_DB[canonKey(c.k)] || [];
      const sd = sk ? list.find((s) => String(s.code) === sk) : null;
      if (!sk) hard("S5", `${tag}.respSkill 不能是空串`);
      else if (!sd) {
        hard("S5", `${tag}.respSkill="${sk}" 在 ${c.k} 的技能库里查不到 —— 响应会 fail-closed（引擎抛错），`
          + "不是静默按 0 结算；要摘掉响应来源请把整个 respSkill 字段删掉并声明 hack/mult");
      } else {
        const hits = Array.isArray(sd.hits) ? sd.hits : null;
        if (!hits || !hits.length) hard("S5", `${tag}.respSkill="${sk}" 指向的技能没有 hits（响应没有段可结算）`);
        else {
          const sum = hits.reduce((a, b) => a + (Number(b) || 0), 0);
          if (Math.abs(sum - (Number(sd.mult) || 0)) > 0.02) {
            hard("S5", `${tag}.respSkill="${sk}" 的 Σhits(${sum.toFixed(2)}) ≠ mult(${sd.mult})（与 C701 同一口径）`);
          }
        }
      }
    }
  }

  // ⑩ `zone:"fixDmg"` 固定伤害契约 —— C703（景燃 s21 的 55）与千咲 C1（61803）都走这条
  //   ------------------------------------------------------------
  //   四条静默失效：`value` 非正数（等于没加）、`thisHit` 写成非布尔（真值判据漂）、
  //   `thisHit:true` 但 `start/end` 不是 `"t"`（pre 档写不进本击）、
  //   `when.skills` 指向该角色技能库里没有的 code（规则永不派发）。
  const _fixRules = [];
  for (const k of Object.keys(STATES)) {
    const rs = (STATES[k] || {}).rules || [];
    for (let i = 0; i < rs.length; i++) {
      for (const b of (rs[i].buff || [])) if (b && b.zone === "fixDmg") _fixRules.push({ where: `DATA_STATES.${k}.rules[${i}]`, chr: k, rule: rs[i], b });
    }
  }
  for (const b of BUFFS) if (b && b.zone === "fixDmg") _fixRules.push({ where: `DATA_BUFFS[${b.id}]`, chr: b.chr, rule: null, b });
  for (const f of _fixRules) {
    const tag = `${f.where} 的 ${f.b.id || "(无 id)"}（zone:"fixDmg"）`;
    if (!Number.isFinite(Number(f.b.value)) || !(Number(f.b.value) > 0)) {
      hard("S5", `${tag} 的 value 必须是正有限数（现在 ${f.b.value}）—— 非正数等于这条固定伤害不存在`);
    }
    if (f.b.thisHit != null && typeof f.b.thisHit !== "boolean") hard("S5", `${tag} 的 thisHit 必须是布尔`);
    if (f.b.thisHit === true && !(f.b.start === "t" && f.b.end === "t")) {
      hard("S5", `${tag} 声明 thisHit:true 但 start/end 不是 "t"/"t"（pre 档只认本击补表，写进别的窗口不会生效）`);
    }
    if (f.b.start === "t" && f.b.end != null && f.b.end !== "t") hard("S5", `${tag} 写 start:"t" 时 end 也必须是 "t"`);
    const skills = (f.rule && f.rule.when && f.rule.when.skills) || null;
    if (skills && f.chr) {
      const known = (SKILLS_DB[f.chr] || SKILLS_DB[canonKey(f.chr)] || []).map((s) => String(s.code));
      for (const s of skills) {
        if (known.indexOf(String(s)) < 0) hard("S5", `${tag} 的 when.skills 引用了 ${f.chr} 技能库里没有的 "${s}"（规则永不派发）`);
      }
    }
  }

  // ⑪ 资源键 × 手填入口 / 条件术语 / dur:0 —— resource-buff-editing（2026-12-10 · 审计 I1/I4/I5/I8/I11）
  //   ------------------------------------------------------------
  //   审计（_work/resource-editing-audit.md §11.4）把「资源/Buff 能不能编辑、能不能追溯」列成 12 条不变量。
  //   这里落 5 条**纯数据 lint**（I3/I2/I6/I7/I10 各有原因不落，见报告 §未完成项）：
  //     I1  每个 DATA_STATES[*].res 键必须「有写者」或「有手填入口」——否则是写了没人读/没人能改的死资源；
  //     I4  `dur:0` 的静态条目必须能被**同一拍**的事件打开（`skill`/`skills`/`trigger` 之一）或显式 `thisHit`；
  //     I5  规则 `buff:[{off:true}]` 的目标必须存在（静态表 / 规则声明 / id 模板）且带 `why`；
  //     I8  每个 DATA_COND_TERMS 术语必须有 cond 消费者，否则要标 `_deprecated`（+ 原因）；
  //     I11 `DATA_STATES[x].initFromAxis` 的每个键必须有 `DATA_AXIS_FIELDS[x]` 同名字段（否则 UI 无入口）。
  //   ★ 白名单：审计点名的 3 个例外里只有 2 个真落在判据上 —— `弗洛洛.cmdEff` 是 `stack` 容器
  //     （`stackStep` 每事件原地重写 `st.res[sid]`，属**引擎写者**），不构成「无写者」。
  //     白名单条目**必须带原因**，且不随数据变化自动失效（写成常量表，不读文件）。
  const RS_WHITELIST = new Map([
    ["莫宁.jingGain", "占位常量：原文没给「每次命中回复多少点」（旧 MONING.gain=10），只被 gain 表达式读；登记为常量配置，不是可编辑资源"],
    ["莫宁.xiangGain", "同上（相对动能每段获取量的占位常量）"],
  ]);
  const _AF = W.DATA_AXIS_FIELDS || {};
  const _RES_COL = W.DATA_AXIS_RES_COL || {};
  const _resWriters = new Map();
  const _resManual = new Map();
  const _touch = (map, key, why) => { if (!map.has(key)) map.set(key, why); };
  for (const cn of Object.keys(STATES)) {
    const st = STATES[cn];
    if (!st || typeof st !== "object" || cn === "_meta") continue;
    for (const r of (st.rules || [])) {
      if (!r || typeof r !== "object") continue;
      for (const op of ["gain", "set", "take"]) {
        const o = r[op];
        if (!o || typeof o !== "object" || Array.isArray(o)) continue;
        for (const k of Object.keys(o)) _touch(_resWriters, `${cn}.${k}`, op);
      }
      if (Array.isArray(r.clear)) for (const k of r.clear) _touch(_resWriters, `${cn}.${k}`, "clear");
    }
    // `stack` 声明的层数容器/层数本身由引擎 `stackStep` 每事件写回（`st.res[sid] = ...`）。
    for (const k of Object.keys(st.stack || {})) _touch(_resWriters, `${cn}.${k}`, "stackStep");
    const decl = _AF[cn];
    const init = st.initFromAxis || {};
    for (const rid of Object.keys(init)) {
      if (Array.isArray(decl && decl.fields) && decl.fields.some((f) => f.key === rid && f.row === init[rid])) {
        _touch(_resManual, `${cn}.${rid}`, `轴行字段 ${init[rid]}`);
      }
    }
    const col = _RES_COL[cn];
    if (col && col.label) {
      for (const rid of Object.keys(st.res || {})) {
        const label = String((st.res[rid] || {}).label || "");
        if (label && (label.indexOf(String(col.label)) >= 0 || String(col.label).indexOf(label) >= 0)) {
          _touch(_resManual, `${cn}.${rid}`, `资源列「${col.label}」`);
        }
      }
    }
    for (const rid of Object.keys(st.res || {})) {
      const def = st.res[rid] || {};
      if (typeof def.init === "string" && /axisVal\(/.test(def.init)) _touch(_resManual, `${cn}.${rid}`, "轴级输入初值");
    }
    for (const sd of (SKILLS_DB[cn] || [])) {
      if (!sd || !sd.resName) continue;
      for (const rid of Object.keys(st.res || {})) {
        const label = String((st.res[rid] || {}).label || "");
        if (String(sd.resName) === rid || (label && String(sd.resName) === label)) {
          _touch(_resManual, `${cn}.${rid}`, `技能 ${sd.code} 资源列`);
        }
      }
    }
  }
  let i1Checked = 0;
  for (const cn of Object.keys(STATES)) {
    const st = STATES[cn];
    if (!st || typeof st !== "object" || cn === "_meta") continue;
    for (const rid of Object.keys(st.res || {})) {
      i1Checked++;
      const key = `${cn}.${rid}`;
      if (_resWriters.has(key) || _resManual.has(key)) continue;
      if (RS_WHITELIST.has(key)) continue;
      hard("S5", `DATA_STATES.${cn}.res.${rid} 既没有写者（gain/set/take/clear/stack）也没有手填入口`
        + `（DATA_AXIS_FIELDS / 资源列 / 轴级输入初值）—— 这是个改不了也用不上的死资源；`
        + `确实只是常量配置就写进本文件的 RS_WHITELIST 并给出原因`);
    }
  }
  // I5：规则撤销的目标必须存在且带 why（现状 19/19 合规，本段是防回退的牙）
  let i5Checked = 0;
  for (const cn of Object.keys(STATES)) {
    const st = STATES[cn];
    if (!st || typeof st !== "object") continue;
    for (const [i, r] of (st.rules || []).entries()) {
      for (const b of (r && r.buff) || []) {
        if (!b || !b.off) continue;
        i5Checked++;
        const id = String(b.id == null ? "" : b.id);
        if (!id) { hard("S5", `DATA_STATES.${cn}.rules[${i}] 的 buff:[{off:true}] 缺 id（撤不了任何东西）`); continue; }
        const isTpl = id.indexOf("{") >= 0;
        // ✗ 不能把 off 条目自己也当成「声明」—— 否则任何撤销目标都能自证存在（这条闸就成了摆设）。
        //   声明来源四处都要查：静态表 / 规则 `buff[]` / `stack.<id>.buff[]`（容器窗，例：洛瑟菈 c2eff）/ 通用块。
        const asDecl = (list) => ((list || []).some((bb) => bb && !bb.off && String(bb.id) === id));
        const inStack = (sdef) => Object.values((sdef && sdef.stack) || {}).some((sp) => asDecl(sp && sp.buff));
        const generic = W.DATA_STATES_GENERIC || {};
        const inGeneric = Object.values(generic).some((g) => g && typeof g === "object"
          && (asDecl(g.buff) || ((g.rules || []).some((rr) => asDecl(rr && rr.buff))) || inStack(g)));
        const declared = isTpl
          || BUFFS.some((x) => x && x.id === id)
          || asDecl((st.rules || []).flatMap((rr) => (rr && rr.buff) || []))
          || inStack(st)
          || inGeneric;
        if (!declared) hard("S5", `DATA_STATES.${cn}.rules[${i}] 的 off 目标 "${id}" 在静态表与规则声明里都找不到（撤销空转）`);
        const why = String(b.why || (r && r.why) || "").trim();
        if (!why && !isTpl) hard("S5", `DATA_STATES.${cn}.rules[${i}] 的 off 目标 "${id}" 没有 why（撤销理由必须写清）`);
      }
    }
  }
  // I4：`dur:0` 的静态条目 = 「只作用于这一次命中」，必须能被同一拍的事件打开
  for (const b of BUFFS) {
    if (!b || Number(b.dur) !== 0) continue;
    const pinned = b.thisHit === true || b.skill != null || (Array.isArray(b.skills) && b.skills.length)
      || b.trigger != null || (Array.isArray(b.triggers) && b.triggers.length);
    if (!pinned) hard("S5", `DATA_BUFFS[${b.id}] dur:0 却没有任何触发绑定（skill/skills/trigger）—— 同拍开不出这扇窗，条目永不生效`);
    if (!String(b.name || "").trim()) hard("S5", `DATA_BUFFS[${b.id}] dur:0 缺 name（界面上会显示成 id）`);
  }
  // I8：条件术语必须有消费者，或显式 `_deprecated`
  {
    const consumed = new Map();
    for (const b of BUFFS) {
      if (!b || !b.cond || typeof b.cond !== "object") continue;
      for (const k of Object.keys(b.cond)) consumed.set(k, (consumed.get(k) || 0) + 1);
    }
    for (const k of Object.keys(TERMS)) {
      if (k.startsWith("_")) continue;
      if (consumed.has(k)) continue;
      if (TERMS[k] && TERMS[k]._deprecated === true) {
        if (!String(TERMS[k]._deprecatedWhy || "").trim()) hard("S5", `DATA_COND_TERMS.${k} 标了 _deprecated 却没写 _deprecatedWhy（为什么废弃）`);
        continue;
      }
      hard("S5", `DATA_COND_TERMS.${k} 有 0 个 cond 消费者（填了不产生任何影响）—— 补消费者，或标 _deprecated 并写 _deprecatedWhy`);
    }
  }
  // I11：initFromAxis 的每个键都必须有 UI 行字段（否则「有声明、没入口」）
  const _engSrcI11 = await fs.readFile(WS + "鸣潮伤害模拟器.html", "utf8");
  for (const cn of Object.keys(STATES)) {
    const st = STATES[cn];
    if (!st || typeof st !== "object") continue;
    const init = st.initFromAxis || {};
    const fields = (_AF[cn] && Array.isArray(_AF[cn].fields)) ? _AF[cn].fields : [];
    for (const rid of Object.keys(init)) {
      if (!fields.some((f) => f.key === rid)) {
        hard("S5", `DATA_STATES.${cn}.initFromAxis.${rid} 没有 DATA_AXIS_FIELDS.${cn} 同名字段 —— 引擎会从轴行取值，但 UI 没有输入框（填了等于没填）`);
      }
      // ★ resource-buff-editing：`seedAxis` 对 initFromAxis 的键只认**数值** `init`（表达式会被 `Number()` 吃成 0）
      //   ⇒ 声明成字符串表达式 = 静默丢失初值。要做成「按链数变初值」请改成 `stack` 或轴级输入，别写表达式。
      // ★ default-full-resources（2026-12-10）：**上面这条判据的前提已被引擎改掉** —— 旧 `seedAxis`
      //   对「轴行没填」会按 `def.init` 重算（`Number(表达式)` = NaN ⇒ 0，初值被静默吃掉）；现在的
      //   keep-init 分支（critical-resource-fix 加的那段）直接沿用 `initTeam` 算好的 `st.res[rid]`
      //   ⇒ 表达式 init 与模态门结论都保留。所以判据换成**源码锚**：keep-init 分支在 ⇒ 表达式 init 合法；
      //   分支被删（回退成旧重算）⇒ 仍旧判硬错误。三个表达式用户：心.txy / 绯雪.雪锈 / 西格莉卡.tianfu。
      const def = (st.res || {})[rid] || {};
      if (def.init !== undefined && typeof def.init !== "number") {
        if (!/put\(def\.flag \? \(_resLocked\(def, st\) \? false : !!def\.init\) : \(_resLocked\(def, st\) \? 0 : \(Number\(st\.res\[rid\]\) \|\| 0\)\)\);/.test(_engSrcI11)) {
          hard("S5", `DATA_STATES.${cn}.res.${rid}.init=${JSON.stringify(def.init)} 是表达式，而引擎 \`seedAxis\` 的 keep-init 分支不在`
            + ` —— 轴行没填时初值会被重算成 0（静默丢失）`);
        }
      }
    }
  }
  if (process.env.SCHEMA_TRACE_CONSISTENCY) {
    console.log(`[consistency] I1 检查 ${i1Checked} 个资源键（白名单 ${RS_WHITELIST.size}）｜I5 检查 ${i5Checked} 条 off`);
  }
}

// ---------------------------------------------------------------- 报告
const out = [];
const P = s => out.push(s);
if (AS_MD) {
  P(`### schema-check（${new Date().toISOString().slice(0, 19).replace("T", " ")}）`);
  P("");
  P(`载入 ${loaded.length} 个文件${missing.length ? `，**缺** ${missing.join("／")}` : ""}；BUFFS ${BUFFS.length} ／ 角色 ${CHARS.size} ／ DATA_STATES ${Object.keys(STATES).length} ／ DATA_MODS ${MODS.length}`);
  P("");
  P(`| 组 | 硬错误 H | 警告 W |`);
  P(`|---|---:|---:|`);
  for (const g of ["S0", "S0b", "S1", "S2", "S3", "S4", "S5"]) {
    P(`| ${g} | ${H.filter(x => x.startsWith(`[H/${g}]`)).length} | ${Wn.filter(x => x.startsWith(`[W/${g}]`)).length} |`);
  }
  if (H.length) { P(""); P("**硬错误**："); for (const x of H) P(`- ${x}`); }
  if (Wn.length) { P(""); P("<details><summary>警告明细</summary>"); P(""); for (const x of Wn) P(`- ${x}`); P(""); P("</details>"); }
} else {
  P(`=== schema-check（加载 ${loaded.length} 文件，缺 ${missing.length}）`);
  P(`BUFFS ${BUFFS.length} ｜ 角色 ${CHARS.size} ｜ DATA_STATES ${Object.keys(STATES).length} ｜ DATA_MODS ${MODS.length}`);
  P(`乘区词表（data\\枚举-乘区.js，单一来源）：add ${ZONES_ADD.length} ｜ buff ${ZONES_BUFF.length} ｜ 旁路 ${ZONES_SIDE.length} ｜ 静态 BUFFS 可用 ${ZONES_ALL.length}`
    + ` ｜ DATA_STATES 可用 ${new Set(ZONES_ADD.concat(ZONES_BUFF).concat(ZONES_SIDE)).size}`);
  for (const g of ["S0", "S0b", "S1", "S2", "S3", "S4", "S5"]) {
    const h = H.filter(x => x.startsWith(`[H/${g}]`)).length;
    const w = Wn.filter(x => x.startsWith(`[W/${g}]`)).length;
    P(`  ${g}：H ${h} ｜ W ${w}`);
  }
  if (H.length) { P("\n--- 硬错误 H（必须修）"); for (const x of H) P("  " + x); }
  if (Wn.length) { P("\n--- 警告 W（近似/待收敛，允许但要登记）"); for (const x of Wn) P("  " + x); }
  P(`\n结论：${H.length === 0 ? "结构契约通过" : "存在 " + H.length + " 条硬错误"}${STRICT && Wn.length ? "（--strict：警告也计入失败）" : ""}`);
}
console.log(out.join("\n"));
process.exit(H.length || (STRICT && Wn.length) ? 1 : 0);
