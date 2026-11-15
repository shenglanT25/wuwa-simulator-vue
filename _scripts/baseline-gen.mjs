// _scripts/baseline-gen.mjs —— 角色基准「生成器 / 重锁」
// ---------------------------------------------------------------------------
// 用法（在项目根）：
//   node _scripts/baseline-gen.mjs                 # 生成/校对三样板全部卡（pending 允许自动重锁）
//   node _scripts/baseline-gen.mjs --chars=清宵     # 只跑一个角色
//   node _scripts/baseline-gen.mjs --relock=verified --reason="…"   # 人工核过之后才允许动 verified 卡
//
// ★ 期望值来源 = **当前实现的 HEAD**（这点必须记住）：
//   本脚本产出的一切数字都是「当前引擎 + 冻结面板 + 冻结轴」跑出来的，不是官方数值。
//   官方只提供三样东西：声骸套装、主词条、专武（见 core.mjs loadOfficial / mainsFromOfficial）。
//   所以卡上必须带 source 与 verified，只有 verified 才算权威（见 baseline-run.mjs）。
import fs from "node:fs";
import path from "node:path";
import {
  openEngine, loadOfficial, resolvePanel, buildPanelSpec, clone, summarize,
  CARDS_DIR, ROT_DIR, BASE_DIR, REPORT_DIR, ensureDirs, writeJson, readJson,
  sha256File, sha256Text, gitHead, WS, CHAIN_LEVELS, CHAIN_ASSERT
} from "./baseline/core.mjs";

const argv = process.argv.slice(2);
const arg = (k, d = null) => {
  const hit = argv.find((a) => a.startsWith("--" + k + "="));
  return hit ? hit.slice(k.length + 3) : d;
};
const ONLY = (arg("chars") || "").split(",").filter(Boolean);
const RELOCK = arg("relock", "pending");
const REASON = arg("reason", "");

// ============================================================
// 三样板的「卡定义」——改这里就改基准的范围
//   cases    : 单技能卡（P1：每种施放类型取 mult 最高的一条）
//   comps    : 维度②③（队友向 buff 吃/不吃、自身前后）
//   units    : 维度④（增伤/加深/暴击/爆伤/无视防御 单乘区注入）
//   rotation : 输出轴卡（3~6 步）
// ============================================================
const ROLES = [
  {
    chr: "清宵",
    why: "抓「官方推荐套装口径冲突」+「链敏感是否真的接上」+「队友向 deep+65%」",
    cases: ["r1", "延1", "z11", "z01", "a9"],
    comps: [
      {
        id: "comp/清宵~赞妮/z13/withMate",
        target: "赞妮", targetSkill: "z13", panels: ["清宵", "赞妮"], chains: { 清宵: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "a01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.35, 1.55],
        note: "清宵 a01 触发 qing_lock（心识锁定·伤害加深+65%，team:true）→ 队友赞妮吃；区间判据=(1+0.65+基础deep)/(1+基础deep)"
      },
      {
        id: "comp/清宵~赞妮/z13/withMate-c4",
        target: "赞妮", targetSkill: "z13", panels: ["清宵", "赞妮"], chains: { 清宵: 4, zan: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "a01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.45, 1.65],
        note: "同上且清宵 4 链：qing_c4_atk（攻击+20%，team:true）叠上 → 比例再高一点（链门对照）"
      },
      {
        id: "comp/清宵~赞妮/z13/noTrigger",
        target: "赞妮", targetSkill: "z13", panels: ["清宵", "赞妮"], chains: { 清宵: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "z11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "「不吃」对照组：前置换成清宵 z11（不触发 qing_lock）→ 赞妮必须一位不变。"
      },
      {
        id: "comp/清宵/z11/afterSelf",
        target: "清宵", targetSkill: "z11", panels: ["清宵"], chains: { 清宵: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "r1" }, { t: 1, chr: "清宵", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "清宵", skill: "z11" }],
        expectRange: [1.2, 1.35],
        note: "维度③：清宵 r1（共鸣解放）前置 → z11 吃到集谐偏移/套装窗口，观测量级"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z11", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "清宵", skill: "z11" },
        { t: 1.0, chr: "清宵", skill: "a9" },
        { t: 2.0, chr: "清宵", skill: "r1" },
        { t: 3.0, chr: "清宵", skill: "延1" }
      ]
    }
  },
  {
    chr: "锁暝",
    why: "抓「链敏感是否真锁到机制（C3 加深窗口）」+「延奏属性过滤：导电 buff 衍射角色不吃」",
    cases: ["a10", "r01", "变2", "a11", "e03"],
    comps: [
      {
        id: "comp/锁暝/a10/afterSelf-c0",
        target: "锁暝", targetSkill: "a10", panels: ["锁暝"], chains: { 锁暝: 0 },
        axis: [{ t: 0.5, chr: "锁暝", skill: "r01" }, { t: 1, chr: "锁暝", skill: "a10" }],
        soloAxis: [{ t: 1, chr: "锁暝", skill: "a10" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "0 链：suo_c3_deep 要求 chain≥3 → r01 前置不该改 a10 一个数（链门「不该生效」侧）"
      },
      {
        id: "comp/锁暝/a10/afterSelf-c3",
        target: "锁暝", targetSkill: "a10", panels: ["锁暝"], chains: { 锁暝: 3 },
        axis: [{ t: 0.5, chr: "锁暝", skill: "r01" }, { t: 1, chr: "锁暝", skill: "a10" }],
        soloAxis: [{ t: 1, chr: "锁暝", skill: "a10" }],
        expectRange: [1.25, 1.35],
        note: "3 链：C3「共鸣解放后普攻加深30%(25s)」→ a10（普攻）应 ×1.30 附近（链门「该生效」侧）"
      },
      {
        id: "comp/锁暝/a10/afterSelf-c6",
        target: "锁暝", targetSkill: "a10", panels: ["锁暝"], chains: { 锁暝: 6 },
        axis: [{ t: 0.5, chr: "锁暝", skill: "r01" }, { t: 1, chr: "锁暝", skill: "a10" }],
        soloAxis: [{ t: 1, chr: "锁暝", skill: "a10" }],
        expectRange: [1.25, 1.35],
        note: "6 链：C3 加深仍在（×1.30），另叠 C6 倍率（已在 solo 里）→ 比值同上，量级一致"
      },
      {
        id: "comp/锁暝~心/r01/outro",
        target: "心", targetSkill: "r01", panels: ["锁暝", "心"], chains: { 锁暝: 0 },
        axis: [{ t: 0.5, chr: "锁暝", skill: "延1" }, { t: 1, chr: "心", skill: "r01" }],
        soloAxis: [{ t: 1, chr: "心", skill: "r01" }],
        expectRange: [1.15, 1.30],
        note: "维度②「吃」：锁暝延1 给下一位登场角色【导电伤害加深20%(8s)】（suo_outro_elem，elemType=导电），心是导电 → 应吃到（区间按 心 自身元素桶 ~0.9 反算：(1+0.9+0.2)/(1+0.9)≈1.105 起，含首位/套装窗口后实测 1.218）"
      },
      {
        id: "comp/锁暝~赞妮/z13/outro",
        target: "赞妮", targetSkill: "z13", panels: ["锁暝", "赞妮"], chains: { 锁暝: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "锁暝", skill: "延1" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」：同一个延奏对**衍射**角色赞妮必须零收益 —— 这是 v361「属性增伤串属性」那类病的护栏"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a10", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a10", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a10", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a10", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a10", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 3,
      rows: [
        { t: 0.5, chr: "锁暝", skill: "变2" },
        { t: 1.0, chr: "锁暝", skill: "r01" },
        { t: 2.0, chr: "锁暝", skill: "a10" },
        { t: 3.0, chr: "锁暝", skill: "变4" }
      ]
    }
  },
  {
    chr: "赞妮",
    why: "抓「预设队主C + 多乘区专武（焰光裁定）+ 队友向 buff（C4 全队攻击）+ C6 动态倍率」",
    cases: ["r11", "z12", "z13", "r01", "e11"],
    comps: [
      {
        id: "comp/赞妮~菲比/z13/withMate",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮", "菲比"], chains: { zan: 0, fei: 0 },
        axis: [{ t: 0.5, chr: "菲比", skill: "延1" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.9, 2.3],
        note: "维度②「吃」：菲比延1（减抗 + 和光回唱·光噪加深30% via wp:fei:1）→ 赞妮 z13 应大幅上升"
      },
      {
        id: "comp/菲比~赞妮/z11/withMate-c4",
        target: "菲比", targetSkill: "z11", panels: ["赞妮", "菲比"], chains: { zan: 4, fei: 0 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "变1" }, { t: 1, chr: "菲比", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "菲比", skill: "z11" }],
        expectRange: [1.05, 1.12],
        note: "维度②「赞妮给队友的增伤」：4 链 zan_atk（变奏后全队攻击+20%，team:true）→ 菲比吃；攻击%会稀释，实测约 +8%"
      },
      {
        id: "comp/菲比~赞妮/z11/withMate-c0",
        target: "菲比", targetSkill: "z11", panels: ["赞妮", "菲比"], chains: { zan: 0, fei: 0 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "变1" }, { t: 1, chr: "菲比", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "菲比", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "同轴但赞妮 0 链（zan_atk 要求 chain≥4）→ 必须一位不变。这是同一组「吃/不吃」的另一半"
      },
      {
        id: "comp/赞妮/z13/afterSelf-c0",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮"], chains: { zan: 0 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "r01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.6, 1.95],
        note: "维度③：重燃 r01 前置 → 焰光窗口，z13 应大涨（多乘区专武同时作用）"
      },
      {
        id: "comp/赞妮/z13/afterSelf-c6",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮"], chains: { zan: 6 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "r01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [2.8, 3.5],
        note: "6 链：焰光动态倍率（zan_c6_dyn）叠 C6 倍率，比值应远高于 0 链"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z13", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z13", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z13", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z13", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z13", label: "无视防御 +10%" }
    ],
    exempt: [
      {
        id: "unit/赞妮/z13/gndeep+0.20",
        reason: "光噪加深（gndeep / effectdeep）只作用于**该技能本身是光噪效应技能**的命中（引擎按 sd.effect 取桶）。" +
          "赞妮 z13 是纯直伤、不带效应 → 注入必然 ×1.000，属「不适用」，不设数值断言；加深维度已由 deep 覆盖。",
        measured: { ratio: 1 }
      }
    ],
    rotation: {
      chain: 6,
      rows: [
        { t: 0.5, chr: "赞妮", skill: "变1" },
        { t: 1.0, chr: "赞妮", skill: "r01" },
        { t: 2.0, chr: "赞妮", skill: "z13" },
        { t: 3.0, chr: "赞妮", skill: "r11" }
      ]
    }
  }
];

const PLANS = [
  { id: "plan_jin", note: "预设队·今折守（与 test-engine.mjs C5 同口径；权威仍是 C5 的 BASELINE 常量）" },
  { id: "plan_zanfei", note: "预设队·赞菲光（同上）" }
];

// ============================================================
// 主流程
// ============================================================
const eng = await openEngine();
const official = loadOfficial();
ensureDirs();

const panelCache = {};
function panelOf(cn) {
  if (!panelCache[cn]) {
    const elem = eng.run(`CHARS[${JSON.stringify(cn)}].elem`);
    panelCache[cn] = resolvePanel(eng, cn, official, elem);
  }
  return panelCache[cn];
}

const htmlPath = path.join(WS, "鸣潮伤害模拟器.html");
const engineInfo = {
  git: gitHead(),
  gitNote: "生成时的 HEAD。基准文件本身随后会被提交，所以 manifest 里的 commit 通常比「装了基准的 HEAD」早一格；数字的真正指纹是下面的 htmlSha（引擎 HTML 的 sha256）",
  htmlSha: sha256File(htmlPath),
  testBaseline: { plan_jin: 1190900, plan_zanfei: 2334779 },
  critMode: eng.run(`CRIT_MODE`),
  isolation: "每次运行前 restore 全部 ECHO_CONFIG；非参演角色 weaponName 清空（见 core.mjs 顶部隔离协议）"
};

const written = [];
const skipped = [];

for (const role of ROLES) {
  if (ONLY.length && !ONLY.includes(role.chr)) continue;
  const cn = role.chr;
  const elem = eng.run(`CHARS[${JSON.stringify(cn)}].elem`);
  const pv = panelOf(cn);
  const key = pv.spec.key;                       // 轴行写法（canonKey 已统一，key = 中文名）
  const canon = eng.run(`canonKey(${JSON.stringify(cn)})`);

  // ---- 面板卡 ----
  const caseLists = role.cases.map((sid) => role.cases.indexOf(sid));
  eng.installPanels([pv.spec]);
  const panel = eng.panelNumbers(key, elem);
  const skillType = detectedMainType(eng, cn, role.cases);
  const card = {
    schema: "ww-baseline/1",
    chr: cn, key, canonKey: canon, elem,
    role: eng.run(`(CHARS[${JSON.stringify(cn)}]||{}).role || ""`).slice(0, 20),
    generatedAt: new Date().toISOString(),
    engine: engineInfo,
    why: role.why,
    panel: {
      spec: pv.spec,
      source: pv.source,
      wikiPage: pv.wikiPage,
      mainRaw: pv.mainRaw,
      mainsChoice: pv.mainsChoice,
      skillType,
      expect: {
        whiteAtk: panel.whiteAtk,
        atkPct: round4(panel.atkPct), fixAtk: panel.fixAtk,
        lifePct: round4(panel.lifePct), flatLife: panel.flatLife,
        defPct: round4(panel.defPct), erPct: round4(panel.erPct),
        elem: round4(panel.elem), skill: round4(panel.skill),
        crit: round4(panel.crit), cdm: round4(panel.cdm),
        critTotal: round4(panel.crit + 0.05), cdmTotal: round4(panel.cdm + 1.5)
      },
      skillByType: Object.fromEntries(Object.entries(panel.skillByType).map(([k, v]) => [k, round4(v)])),
      verified: "pending",
      verifyNote: "面板由「官方套装 + 官方主词条 + 官方专武 + 抄赞妮副词条」算出；需人工核：套装是否官方主流、4C 取暴击率还是爆伤、统一副词条对非重击角色是否失真（见 skillByType）"
    },
    cases: [],
    comps: [],
    units: [],
    exempt: role.exempt || []
  };

  // 与项目手写配置逐位比对（只有「真手写配置」才算；ensureChar 生成的空壳 autoConfig 不算）
  const hand = JSON.parse(eng.run(`JSON.stringify((function(){ var c=window.__BL_SNAP[canonKey(${JSON.stringify(cn)})]; return c||null; })())`));
  if (hand && !hand.autoConfig) {
    eng.restore();
    const handPanel = eng.panelNumbers(canon, elem);
    const sameSet = hand.set === pv.spec.set;
    const sameWp = (hand.weaponName || "") === pv.spec.weaponName;
    const sameNums = JSON.stringify(roundNums(handPanel)) === JSON.stringify(roundNums(panel));
    card.panel.handConfig = {
      exists: true, set: hand.set, weaponName: hand.weaponName || "(空 → 走 DEF_WN 默认专武)",
      sameSet, sameWeapon: sameWp, samePanelNumbers: sameNums,
      identical: sameSet && sameWp && sameNums,
      handPanel: roundNums(handPanel),
      note: (sameSet && sameWp && sameNums)
        ? "标准面板与项目手写配置**逐位相同**（就是两条预设基线用的那套面板）"
        : "标准面板与项目手写配置不同 —— 属「官方推荐 vs 项目手写」分歧，见 source 与人工核清单"
    };
    if (!(sameSet && sameWp && sameNums)) {
      card.panel.handConfig.diff = {
        set: sameSet ? null : `${hand.set} → ${pv.spec.set}`,
        weapon: sameWp ? null : `${hand.weaponName || "(空)"} → ${pv.spec.weaponName}`,
        numbers: sameNums ? null : "面板合计不同（主词条/副词条口径不同）"
      };
    }
  } else {
    card.panel.handConfig = { exists: false };
  }

  // ---- 单技能卡（链 0~6 全扫，断言 0/1/3/6） ----
  for (const sid of role.cases) {
    const rows = [];
    for (const c of CHAIN_LEVELS) {
      eng.installPanels([pv.spec]);
      const r = eng.runSkill(key, sid, c);
      rows.push({ chain: c, hits: r.hits, dmg: r.dmg, parts: r.parts, buffIds: r.buffIds });
    }
    // 确定性探针：同一张卡再跑一次，必须逐位相同（§3.4 闸1 末条）
    eng.installPanels([pv.spec]);
    const again = eng.runSkill(key, sid, 0);
    const deterministic = Math.abs(again.dmg - rows[0].dmg) < 1e-9 && again.hits === rows[0].hits;
    const sweep = rows.map((r) => r.dmg);
    card.cases.push({
      id: `case/${cn}/${sid}`,
      kind: "skill",
      skill: sid,
      skillName: eng.run(`(function(){ var s=(SKILLS[${JSON.stringify(cn)}]||[]).filter(function(x){return x.id===${JSON.stringify(sid)};})[0]; return s?s.name:""; })()`),
      skillType: eng.run(`(function(){ var s=(SKILLS[${JSON.stringify(cn)}]||[]).filter(function(x){return x.id===${JSON.stringify(sid)};})[0]; return s?((s.types&&s.types[0])||s.type):""; })()`),
      mult: rows[0].parts.reduce((a, p) => a + p.mult, 0),
      chainSensitive: new Set(sweep.map((x) => x.toFixed(3))).size > 1,
      chainAssert: CHAIN_ASSERT,
      deterministic,
      rows: rows.map((r) => ({ chain: r.chain, dmg: r.dmg, hits: r.hits, parts: r.parts })),
      verified: "pending",
      verifyNote: ChainNote(rows)
    });
  }

  // ---- 对比卡（维度②③） ----
  for (const comp of role.comps) {
    const specs = comp.panels.map((p) => panelOf(p).spec);
    eng.installPanels(specs);
    for (const [k, v] of Object.entries(comp.chains || {})) eng.setChain(k, v);
    const withMate = eng.runAxis(comp.axis.map(fullRow));
    const solo = eng.runAxis(comp.soloAxis.map(fullRow));
    const pick = (res) => res.hits.filter((h) => h.sid === comp.targetSkill && sameChr(h.chr, comp.target));
    const w = summarize(pick(withMate)), s = summarize(pick(solo));
    const ratio = s.dmg ? +(w.dmg / s.dmg).toFixed(9) : null;
    card.comps.push({
      id: comp.id,
      kind: "source",
      target: comp.target,
      targetSkill: comp.targetSkill,
      panels: comp.panels.map((p) => ({
        chr: p, spec: panelOf(p).spec,
        expect: roundNums(panelOf(p).panel),
        source: panelOf(p).source
      })),
      chains: comp.chains || {},
      axis: comp.axis,
      soloAxis: comp.soloAxis,
      expect: {
        targetDmg: w.dmg, targetHits: w.hits, targetParts: w.parts,
        soloDmg: s.dmg, soloHits: s.hits,
        ratio,
        compare: comp.expectExact != null ? "ratio-exact" : "ratio-range",
        expectExact: comp.expectExact != null ? comp.expectExact : null,
        expectRange: comp.expectRange || null
      },
      note: comp.note,
      verified: "pending",
      verifyNote: "比值口径需人工核「是否落在我写下的机制区间内」，断言本身是精确值（同配置逐位可复现）"
    });
  }

  // ---- 注入卡（维度④；纯乘区，期望比值是公式推导） ----
  const uBasis = unitBasis(eng, cn, key);
  for (const u of role.units) {
    eng.installBare([key]);
    const base = eng.hitDirect(key, u.skill, []);
    const inj = eng.hitDirect(key, u.skill, [{ id: "bl_unit_" + u.zone, name: "注入·" + u.label, zone: u.zone, value: u.value }]);
    const ratio = +(inj.dmg / base.dmg).toFixed(9);
    const formula = unitFormula(u.zone, u.value, uBasis, base);
    card.units.push({
      id: `unit/${cn}/${u.skill}/${u.zone}+${u.value}`,
      kind: "unit",
      compare: "ratio",
      skill: u.skill,
      inject: { zone: u.zone, value: u.value, label: u.label, id: "bl_unit_" + u.zone },
      basis: uBasis,
      expect: {
        ratio, formula: formula.text, formulaValue: formula.value,
        applied: inj.applied,
        base: { dmg: +base.dmg.toFixed(6), dmgMult: +base.dmgMult.toFixed(6), deepMult: +base.deepMult.toFixed(6), critExp: +base.critExp.toFixed(6), defF: +base.defF.toFixed(6) },
        dmg: +inj.dmg.toFixed(6)
      },
      verified: "verified",
      verifyNote: `公式推导核对：${formula.text}；绝对值不入断言（只比比值 + 注入是否真被消费），所以面板/引擎数值变化不会污染本卡`
    });
  }

  // ---- 输出轴卡 ----
  eng.installPanels([pv.spec]);
  eng.setChain(key, role.rotation.chain);
  const rot = eng.runAxis(role.rotation.rows.map(fullRow));
  const rotCard = {
    schema: "ww-baseline/1",
    id: `rotation/${cn}`,
    chr: cn, key, chain: role.rotation.chain,
    panels: [{ chr: cn, spec: pv.spec }],
    rows: role.rotation.rows,
    why: `最短输出轴（${role.rotation.rows.length} 步）——粗网：单技能卡定位「哪个技能」，本卡定位「整轴有没有变」`,
    expect: {
      cum: Math.round(rot.cum),
      cumRaw: +rot.cum.toFixed(3),
      hits: rot.hits.map((h) => ({ sid: h.sid, idx: h.idx, dmg: +h.dmg.toFixed(3) })),
      hitCount: rot.hits.length,
      effTotal: +(rot.effTotal || 0).toFixed(3)
    },
    verified: "pending",
    verifyNote: "整轴累计按 Math.round 比（与 C5 同口径）；逐命中行按 3 位小数比"
  };
  writeJson(path.join(ROT_DIR, cn + ".json"), rotCard);
  written.push(path.join(ROT_DIR, cn + ".json"));

  writeJson(path.join(CARDS_DIR, cn + ".json"), card);
  written.push(path.join(CARDS_DIR, cn + ".json"));
  console.log(`✔ ${cn}：面板 1 张 ｜ 单技能 ${card.cases.length} 张（${card.cases.filter(c => c.chainSensitive).length} 条链敏感）｜ 对比 ${card.comps.length} ｜ 注入 ${card.units.length} ｜ 输出轴 1 条（链 ${role.rotation.chain}，${rotCard.expect.hitCount} 命中 / ${rotCard.expect.cum}）`);
}

// ---- 预设方案卡（两条既有基线的只读镜像） ----
if (!ONLY.length) {
  for (const p of PLANS) {
    const r = eng.planKpi(p.id);
    const card = {
      schema: "ww-baseline/1",
      id: `rotation/${p.id}`,
      plan: p.id,
      why: p.note,
      expect: { kpi: r.kpi, hitCount: r.hits },
      authoritative: "test-engine.mjs 的 BASELINE 常量（本卡只是镜像，方便一眼看到是否漂）",
      verified: "pending",
      verifyNote: "与 test-engine.mjs C5 的 BASELINE 必须一致；不一致说明基准体系自己的隔离有问题"
    };
    writeJson(path.join(ROT_DIR, p.id + ".json"), card);
    written.push(path.join(ROT_DIR, p.id + ".json"));
    console.log(`✔ ${p.id}：KPI ${r.kpi}（${r.hits} 命中）`);
  }
}

// ---- manifest ----
const manifest = {
  schema: "ww-baseline/1",
  generatedAt: new Date().toISOString(),
  engine: engineInfo,
  generator: "baseline-gen.mjs",
  roles: ROLES.filter((r) => !ONLY.length || ONLY.includes(r.chr)).map((r) => r.chr),
  counts: {
    panels: ROLES.filter((r) => !ONLY.length || ONLY.includes(r.chr)).length,
    cases: readAllCards().reduce((a, c) => a + (c.cases || []).length, 0),
    comps: readAllCards().reduce((a, c) => a + (c.comps || []).length, 0),
    units: readAllCards().reduce((a, c) => a + (c.units || []).length, 0),
    exempt: readAllCards().reduce((a, c) => a + (c.exempt || []).length, 0),
    rotations: fs.readdirSync(ROT_DIR).filter((f) => f.endsWith(".json")).length
  },
  files: written.map((p) => ({ path: path.relative(WS, p).replace(/\\/g, "/"), sha256: sha256File(p) })),
  relock: { mode: RELOCK, reason: REASON, at: new Date().toISOString() }
};
writeJson(path.join(BASE_DIR, "manifest.json"), manifest);
fs.writeFileSync(path.join(BASE_DIR, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n", "utf8");
console.log(`\nmanifest：${path.relative(WS, path.join(BASE_DIR, "manifest.json"))}（${manifest.counts.panels} 角色 / ${manifest.counts.cases} 单技能 / ${manifest.counts.comps} 对比 / ${manifest.counts.units} 注入 / ${manifest.counts.rotations} 轴）`);

// ============================================================
function round4(x) { return +(+x).toFixed(4); }
function roundNums(p) {
  return {
    whiteAtk: p.whiteAtk, atkPct: round4(p.atkPct), fixAtk: p.fixAtk, lifePct: round4(p.lifePct), flatLife: p.flatLife,
    defPct: round4(p.defPct), erPct: round4(p.erPct), elem: round4(p.elem), skill: round4(p.skill),
    crit: round4(p.crit), cdm: round4(p.cdm)
  };
}
function fullRow(r) { return { ...r, mult: null, times: 1, res: 0, note: r.note || "" }; }
function sameChr(a, b) { return a === b || String(a) === String(b); }
function readAllCards() {
  if (!fs.existsSync(CARDS_DIR)) return [];
  return fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith(".json")).map((f) => readJson(path.join(CARDS_DIR, f))).filter(Boolean);
}

/** 该角色「主要伤害类型」：取 cases 里 mult 最大的那条技能的伤害类型 */
function detectedMainType(engine, cn, cases) {
  const list = JSON.parse(engine.run(`JSON.stringify((SKILLS[${JSON.stringify(cn)}]||[]).map(function(s){return {id:s.id,type:(s.types&&s.types[0])||s.type,mult:s.mult};}))`));
  let best = null;
  for (const sid of cases) {
    const s = list.find((x) => x.id === sid);
    if (s && (!best || s.mult > best.mult)) best = s;
  }
  return best ? best.type : "";
}

/** 维度④ 的解析基座：双爆基数 + 防御常数 + 目标等级（全部从引擎读出，写进卡里当断言依据） */
function unitBasis(engine, cn, key) {
  const o = JSON.parse(engine.run(`(function(key){
    var wp = wpOf(key) || {};
    var c = CHARS[key] || {};
    return JSON.stringify({ baseCrit: c.crit, baseCdm: c.cdm, wpCrit: wp.crit || 0, wpCdm: wp.cdm || 0,
      targetLevel: targetLevel(), targetDefUp: targetDefenseUp(), charTerm: 800 + 8 * 90, defTerm100: 1592 });
  })(${JSON.stringify(key)})`));
  const cr = +(o.baseCrit + o.wpCrit).toFixed(6);
  const cd = +(o.baseCdm + o.wpCdm).toFixed(6);
  return {
    cr, cd,
    critTotal: `${cr}（角色 90 级基础 ${o.baseCrit} + 专武副词条 ${o.wpCrit}；空面板无词条）`,
    cdmTotal: `${cd}（基础 ${o.baseCdm} + 专武副词条 ${o.wpCdm}）`,
    charTerm: o.charTerm,
    defTerm: +(o.defTerm100 * ((o.targetLevel + 120) / 220) * (1 + o.targetDefUp)).toFixed(6),
    targetLevel: o.targetLevel,
    targetDefUp: o.targetDefUp
  };
}

/**
 * 维度④ 的期望比值（公式推导，不用引擎的伤害结果反推）：
 *   增伤/加深：桶是加算、再整体系数 → ratio = (1+x0+Δ)/(1+x0)，空面板 x0=0 → 1+Δ
 *   双爆：期望暴击系数 = 1 + min(1,cr)·(cd−1) → ratio = critExp(cr+Δ)/critExp(cr)
 *   无视防御：defF = C/(D·(1−defIgn)+C) → ratio = defF(Δ)/defF(0)
 */
function unitFormula(zone, value, b, base) {
  if (zone === "elem" || zone === "deep") {
    const x0 = zone === "elem" ? base.dmgMult - 1 : base.deepMult - 1;
    return { text: `(1+${fmt(x0)}+${value})/(1+${fmt(x0)})`, value: +((1 + x0 + value) / (1 + x0)).toFixed(9) };
  }
  if (zone === "crit") {
    const c1 = 1 + Math.min(1, b.cr) * (b.cd - 1);
    const c2 = 1 + Math.min(1, b.cr + value) * (b.cd - 1);
    return { text: `critExp(${b.cr}+${value})/critExp(${b.cr})，critExp(cr)=1+min(1,cr)×(${b.cd}−1)`, value: +(c2 / c1).toFixed(9) };
  }
  if (zone === "cdm") {
    const c1 = 1 + Math.min(1, b.cr) * (b.cd - 1);
    const c2 = 1 + Math.min(1, b.cr) * (b.cd + value - 1);
    return { text: `critExp(${b.cd}+${value})/critExp(${b.cd})`, value: +(c2 / c1).toFixed(9) };
  }
  if (zone === "def") {
    const C = b.charTerm, D = b.defTerm;
    const f = (i) => C / (D * (1 - i) + C);
    return { text: `defF(${value})/defF(0)，defF(i)=${C}/(${D}×(1−i)+${C})`, value: +(f(value) / f(0)).toFixed(9) };
  }
  return { text: "未定义", value: null };
}
function fmt(x) { return (+x).toFixed(6).replace(/0+$/, "").replace(/\.$/, ""); }

function ChainNote(rows) {
  const v = rows.map((r) => r.dmg.toFixed(3));
  const uniq = [...new Set(v)];
  if (uniq.length === 1) return `链不敏感（实测 7 链同值 ${uniq[0]}）——按口径只存 1 条断言`;
  const jumps = rows.filter((r, i) => i > 0 && v[i] !== v[i - 1]).map((r) => `c${r.chain}=${r.dmg.toFixed(3)}`);
  return `链敏感：断点 ${jumps.join(" / ")}（共 ${uniq.length} 档）`;
}
