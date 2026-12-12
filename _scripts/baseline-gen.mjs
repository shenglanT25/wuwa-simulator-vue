// _scripts/baseline-gen.mjs —— 角色基准「生成器 / 重锁」
// ---------------------------------------------------------------------------
// 用法（在项目根）：
//   node _scripts/baseline-gen.mjs                 # 生成/校对全部卡（一律落 pending；已登记的按 id 继承，不抹不留）
//   node _scripts/baseline-gen.mjs --chars=清宵     # 只跑一个角色
//   node _scripts/baseline-gen.mjs --plans=plan_zanfei_50s_ref,plan_jin_60s_ref   # 只重生成方案卡（含隐藏参考轴）
//   node _scripts/baseline-gen.mjs --relock=verified --reason="…"   # 动 verified 卡的数值时留痕（reason 必须写人话）
//   node _scripts/baseline-verify.mjs --card=<id> --by=<谁> --ref=<依据>   # ★ v443 F2：唯一能把卡标成 verified 的入口
//
// ★ 期望值来源 = **当前实现的 HEAD**（这点必须记住）：
//   本脚本产出的一切数字都是「当前引擎 + 冻结面板 + 冻结轴」跑出来的，不是官方数值。
//   官方只提供三样东西：声骸套装、主词条、专武（见 core.mjs loadOfficial / mainsFromOfficial）。
// ★ v443 F2：本脚本**不再有权把任何卡标成 verified**。
//   v442 及以前注入卡走 `verified: (PENDING_ALL || role.pending) ? "pending" : "verified"` —— 不带开关就默认升权威，
//   于是 140 张机器自证的注入卡顶着「人工核过」的名头当了「权威漂移即失败」那道闸的参照物，
//   而全库人工勾选痕迹 0 处（v441 体检 F2）。现在：机器生成一律 pending（machineVerified），
//   人工登记（verifiedBy/verifiedAt/verifiedRef）由 inheritMarks 按 id 原样继承、不会丢；
//   那 140 张遗留卡按派单口径**不降级**，改由 _scripts/baseline/legacy-verified-ids.json 冻结记账，
//   待人工核 10 张（按风险排序）见 _work\v443-F2待人工核清单.md。
//   所以卡上必须带 source 与 verified，只有 verified 才算权威（见 baseline-run.mjs 的闸1c）。
// ★ v446（A 批守护面扩容）：卡开始记 buff 账本 —— case 逐链行 `rows[].buffIds`、comp 吃/中侧
//   `expect.targetBuffIds`、rotation 逐击 `expect.hits[].buffIds`（全部去重排序的完整数组，不是 hash：
//   红线「登记差异 ≠ 消音」要求差异能点名进/出哪些 id）。`numPaths` 不再跳过 buffIds（按 join("/") 整串
//   进重锁留痕，relockDiff 对字符串按内容比）。比较器侧硬闸在 comparators.mjs；机器生成仍一律 pending。
import fs from "node:fs";
import path from "node:path";
import {
  openEngine, loadOfficial, resolvePanel, buildPanelSpec, clone, summarize,
  CARDS_DIR, ROT_DIR, BASE_DIR, REPORT_DIR, ensureDirs, writeJson, readJson,
  sha256File, sha256Text, gitHead, WS, CHAIN_LEVELS, CHAIN_ASSERT
} from "./baseline/core.mjs";
// ★ v443 F2：verified 的置位口径唯一实现在 baseline/verified.mjs（机器生成只能得到 pending）
// ★ v443 F3：manifest.engine.testBaseline 改为从 test-engine.mjs 的 C5 常量**现读现写**，不再手抄
import { machineVerified, regenMark, eachSubCard } from "./baseline/verified.mjs";
import { parseTestEngineBaseline } from "./baseline/ledger.mjs";
import {
  EVENT_COVERAGE_AXIS_ID, EVENT_COVERAGE_AXIS_IN, EVENT_COVERAGE_MATE_CHAINS,
  MODE_SWITCH_COVERAGE_AXIS_ID, buildEventCoverageRows, buildModeSwitchCoverageRows,
} from "./event-coverage.mjs";

/** ① 的权威值（C5 常量）—— baseline-run 的【闸1b · 三方交叉】里有一条判据专门守着「写方必须是现读」 */
const TEST_ENGINE_BASELINE = parseTestEngineBaseline(
  fs.readFileSync(path.join(WS, "_scripts", "test-engine.mjs"), "utf8")).values;

const argv = process.argv.slice(2);
const arg = (k, d = null) => {
  const hit = argv.find((a) => a.startsWith("--" + k + "="));
  return hit ? hit.slice(k.length + 3) : d;
};
const ONLY = (arg("chars") || "").split(",").filter(Boolean);
// ★ 参考轴批（2026-12-05）：`--plans=<id,id>` = 只重生成**方案卡**（预设镜像 + 隐藏参考轴），不碰角色卡。
//   为什么需要：参考轴卡只有 2 张，而全量 `baseline-gen` 会重写 60 张角色卡的 generatedAt/engine 戳记
//   （数字 0 漂移，但 diff 一片），局部生成能把这一批的改动面控制在「2 张新卡 + manifest」。
const PLANS_ONLY = (arg("plans") || "").split(",").filter(Boolean);
if (ONLY.length && PLANS_ONLY.length) {
  console.error("✗ --chars 与 --plans 不能同时用（一个是角色卡，一个是方案卡，混跑会让 manifest 计数看起来像缩水）");
  process.exit(1);
}
const RELOCK = arg("relock", "pending");
const REASON = arg("reason", "");
// v374 B4：生成新角色的卡时把「注入卡」也标成 pending（默认注入卡是 verified，因为它由公式推导核对过）。
//   用途：新加的基准卡一律等人工核，只有人工核过才用 --relock=verified 提级。
// ★ v443 F2：这个开关从此是 **no-op** —— 机器生成已经一律 pending，根本不存在「自动升 verified」这条路，
//   所以也就没有「关掉自动升格」这一说了；保留解析只为兼容旧命令。真正的权威只能由
//   `node _scripts/baseline-verify.mjs --card=… --by=… --ref=…` 人工置位（见 baseline/verified.mjs）。
const PENDING_ALL = !!arg("pendingAll", null) || argv.includes("--pending-all");

// ============================================================
// v443 F2：重生成时的状态继承（口径实现在 baseline/verified.mjs 的 regenMark）
//   ① 人工登记齐全（verifiedBy/verifiedAt/verifiedRef 三个都有）→ 原样继承，机器不抹人工痕迹
//   ② v443 前生成器默认升的那 140 张（verified 但无登记，按 id 冻结在 legacy-verified-ids.json）
//      → 保留 verified，**不批量降级**（降级会让「权威漂移即失败」这道闸当场失去参照）
//   ③ 其它（新卡、名单外的无登记 verified）→ pending
//   ★ 这里绝不会出现「因为是公式推导出来的所以算 verified」这类判断 —— 那正是 v442 的老路。
// ============================================================
function inheritMarks(obj, file) {
  const res = { carried: 0, frozen: 0, skipped: 0 };
  if (!fs.existsSync(file)) return res;
  const prev = readJson(file);
  const byId = {};
  if (prev) eachSubCard(prev, (sub, id) => { byId[id] = sub; });
  eachSubCard(obj, (sub, id) => {
    // ★ v446 修一个 v443 遗留的边界：exempt 条目新旧都没有 verified 键，但它的 id 在 byId 里
    //   （eachSubCard 也枚举 exempt）→ 旧判据 `!(id in byId)` 挡不住它，机器会给 exempt 糊一个
    //   verified:"pending"（首次全量重生成时实测出现在 赞妮 的 exempt 上）。按注释本意「没有 verified
    //   语义 → 不动」改成：新旧两边都没有 verified 键才跳过。
    if (!("verified" in sub) && !(byId[id] && "verified" in byId[id])) { res.skipped++; return; }
    const m = regenMark(id, byId[id], { kind: sub.kind || "" });
    for (const k of ["verified", "verifiedBy", "verifiedAt", "verifiedRef"]) if (m[k] !== undefined) sub[k] = m[k];
    if (m.verified === "verified") (m.verifiedBy ? res.carried++ : res.frozen++);
  });
  return res;
}

// ============================================================
// 三样板的「卡定义」——改这里就改基准的范围
//   cases    : 单技能卡（P1：每种施放类型取 mult 最高的一条）
//   comps    : 维度②③（队友向 buff 吃/不吃、自身前后）
//   units    : 维度④（增伤/加深/暴击/爆伤/无视防御 单乘区注入）
//   rotation : 输出轴卡（3~6 步）
// ============================================================
// ★ v392（B12-C1）条件门基线：带条件门的技能卡必须把「条件」填上再跑，
//   否则卡上的门关着 → 7 链同值（会被 baseline-run 的「链不敏感但被 chain≥N 条目点名」启发式判成缺陷）。
//   写法："角色|技能" → { cond:{术语:值}, why:"原文依据" }；生成的卡会带 `cond` 字段，
//   跑测器按同一个 cond 复跑（见 baseline-run.mjs 的闸2）。
const COND_CASES = {
  "吟霖|r1": {
    cond: { "缚罪标记": 1 },
    why: "5 链「破天雷灭击命中带有缚罪标记/惩罚印记的目标时，伤害提升100%」→ 卡上填「缚罪标记=1」把门打开",
  },
};
// ★ v406（迁移批 2a-3）：单技能卡的**轴行附加字段** —— 用来把「状态门」打开（cond 打不开这类门）。
//   与 COND_CASES 的区别：cond 走「条件列」（判据写在 BUFFS 条目的 `cond` 上）；seed 走轴行普通字段，
//   由数据侧的 `DATA_STATES[x].initFromAxis` 读成**资源初值**（菲比手填 qy/fy 用的是同一原语）。
//   为什么需要：漂湮 C5 的原文前提是「处于【暗涌】状态」，v406 起该门由 `res.anyong` 控制；
//   而单技能卡只跑一行技能、没有 z11（灭音）前置 → 不 seed 的话卡会 7 链同值、把覆盖丢掉。
//   写法："角色|技能" → { 轴行字段: 值 }；生成的卡会带 `seed` 字段，跑测器按同一份 seed 复跑。
const SEED_CASES = {
  "漂泊者-湮灭|a10": { anyong: 1 },
  // ★ v452（E2）：莫宁 重击·位势转换（z11）—— 数据侧 `DATA_STATES.莫宁` 的两条 `on:"manual"` 规则
  //   用轴行**「前置」列**顶资源（`set:{jing:"pre > 0 ? pre : 100"}`），实测：前置留空 → 静质量能 0 →
  //   `block:"静质量能未满 0/100"` → 0 伤害；前置填 100 → 2272.902（0/1/3/6 链同值）。
  //   所以「单技能卡跑得动位势转换」的唯一入口就是 seed 一个 `pre`；这与原文口径一致
  //   （原文没给「每次命中回复多少点」，data 侧刻意做成手动入口，见 DATA_STATES.莫宁 的 why）。
  "莫宁|z11": { pre: 100 },
  // ★ v452（E2）：爱弥斯 重击·爱弥斯二段蓄力（z02，232%）—— `DATA_MODS` 里 C1「即刻响应状态下，
  //   重击·爱弥斯/机兵暴击伤害 +300%」的门是 `resLayers:">0"`（轴行「资源」列 >0 = 处于该状态）。
  //   实测（`_work\v452-补卡E2.md` §3）：res 0 → c3 12,287.699；res 1/100 → c3 27,841.749（+126.58%），
  //   c0 不变（该条 chainMin:1）。seed 1 = 「只表态处于该状态」，不假装攒了 100 点同步率。
  "爱弥斯|z02": { res: 1 },
  // ★ v407 迁移批 2b-1（67 号 §6-E7 结案）：达妮娅 C3「黯核满 → 本次倍率 +1200% 且视为共鸣解放」
  //   单技能卡跑不到 —— 黯核只按**熵变强化窗口内的间隔**累积（3 链起 6 秒 1 枚 / 上限 5），
  //   单行输入里没有 r21/r31 开窗、也没有前置换算 → 卡会 7 链同值，把这条覆盖丢掉。
  //   解决办法 = 给「黯核」一个**轴行入口**：`DATA_STATES.达妮娅` 的 ⑧a 条规则把轴行「资源」列
  //   读成黯核枚数（与 r02 的「每枚 +150%」同一口径，UI 提示表 达妮娅|a04/a01 也这么写）。
  //   于是：资源列 5 枚 → 0/1 链上限 3（门关着，128%）｜3/6 链上限 5（门开，1328%）→ 卡自己就链敏感。
  "达妮娅|a04": { res: 5 },
};

// Q-01：莫宁固定防御成对卡共用同一块中性面板，唯一差别是第 1 槽是否有 70 固定防御。
const moDefFlatEcho = withFlat => ({
  subTier: 7,
  fixedAtk: true,
  slots: [4, 3, 3, 1, 1].map((star, i) => ({
    star, main: "防御%",
    subs: withFlat && i === 0 ? [{ k: "防御固定", t: 1 }] : []
  }))
});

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
        // ★ dmg-g6-readers（2026-12-12 · W-27 裁定 · ADR-10）：静态 `qing_lock`（skill:"a01"、dur:15、deep 0.65、team:true）已删。
        //   原文（1413.json skill[2]/skill[7]）：「目标每拥有1层【心识锁定】，受到**清宵**以下技能伤害加深2%，
        //   前7层每层额外加深5%。· 重击·弦剑、普攻·昙体仙身、闪避反击·昙体仙身、重击·天钧荡煞·昙体仙身、
        //   共鸣解放·天光云影沧澜兴。」⇒ 受益面只有清宵本人的 5 类技能，**队友不吃**（也不该恒按 15 层 = +65%）。
        //   改前本卡靠 qing_lock 得到 ×1.433333（= (1+0.65+0.5)/(1+0.5)）；改后必须**逐位不变** = ×1.000000。
        //   这条同时是「反向自证」：谁把 team:true 的 65% 加回来，本卡立刻红。
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "W-27/ADR-10：qing_lock 已删（原文只加深清宵本人 5 类技能）⇒ 清宵 a01 不给队友赞妮任何加成 ⇒ ×1.000000（改前 qing_lock team:true 时 1.433333）"
      },
      {
        id: "comp/清宵~赞妮/z13/withMate-c4",
        target: "赞妮", targetSkill: "z13", panels: ["清宵", "赞妮"], chains: { 清宵: 4, zan: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "a01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        // ★ v571（112 号 §7.92）：清宵 C4 `qing_c4_atk` 按原文「队伍中的角色附加【集谐·偏移】后，**该角色**攻击提升20%」
        //   是**附加者本人**受益（不带 team）⇒ 清宵 a01 附加的 20% 攻击不给赞妮。
        // ★ dmg-g6-readers（W-27 · ADR-10）：剩下的 qing_lock 那一半也已删 ⇒ 本卡同样必须 ×1.000000。
        //   两卡（0 链 / 4 链）一起守「队友一口都不吃」：C4 只给本人、心识锁定只加深清宵自己的技能。
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "同上且清宵 4 链：qing_c4_atk 只给附加者本人（v571）、qing_lock 已删（W-27/ADR-10）⇒ 赞妮逐位不变 ×1.000000（改前 1.433333、更早 team:true 时 1.550527）"
      },
      {
        id: "comp/清宵~赞妮/z13/noTrigger",
        target: "赞妮", targetSkill: "z13", panels: ["清宵", "赞妮"], chains: { 清宵: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "z11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "「不吃」对照组：前置换成清宵 z11（不触发任何给队友的窗）→ 赞妮必须一位不变。"
      },
      {
        id: "comp/清宵/z11/afterSelf",
        target: "清宵", targetSkill: "z11", panels: ["清宵"], chains: { 清宵: 0 },
        axis: [{ t: 0.5, chr: "清宵", skill: "r1" }, { t: 1, chr: "清宵", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "清宵", skill: "z11" }],
        // ★ parallel/p（C651）：r1 的命中内附加现在能补开 realAttach 窗，但新窗从下一击起生效。
        //   z11 因此吃到 qing_4c_trig（elem +0.10）+ qing_set5（elem +0.30）+ qing_set5c（cdm +0.20）
        //   以及 v519 的 1 层心识锁定（deep +0.07）；同配置实测比值 1.804453653。
        //   区间按该实测 ±约 1.4% 收窄，专门区分「三道 realAttach 窗漏开」与「本击误吃」。
        expectRange: [1.78, 1.83],
        note: "维度③：清宵 r1（共鸣解放）前置 → z11 吃到 r1 附加后新开的 qing_4c_trig/qing_set5/qing_set5c 三窗 + 【凝识】首击 1 层心识锁定；C651 后比值 1.804453653"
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
      ],
      // ★ J-131（parallel/j131）：**「进战作用点」与轴级事件的时刻排序** —— 清宵边界轴。
      //   轴首写「down → revive」再开打：语义上 t=0 进战给的那 1 层【凝识】在 0.5 秒被倒地清掉
      //   （原文「失去意识时…已有的【凝识】效果失效」），复活只恢复**获取资格**（不补层）
      //   ⇒ 首击的「附加等同凝识层数的心识锁定」应为 0 层。
      //   改前：事件整批派发早于 `Mech.enter` ⇒ 进战那层在复活之后才给 ⇒ 多 1 层 ⇒ 心识锁定多 1 层
      //   ⇒ a11 的 deep 多 0.07（`0.02×锁定 + 0.05×min(7,锁定)`）⇒ 累计多约 166。
      //   这条轴让上面这件事进 `baseline-run`（C683 是断言侧，本卡是数值侧；D40 尾句）。
      extra: [{
        tag: "j131Boundary", chain: 0,
        rows: [
          { t: 0.5, chr: "清宵", event: "down" },
          { t: 1.2, chr: "清宵", event: "revive" },
          { t: 2.0, chr: "清宵", skill: "z01" },
          { t: 3.0, chr: "清宵", skill: "a11" }
        ],
        why: "J-131 边界：轴首「down → revive」再开打 —— 进战那 1 层【凝识】被倒地清掉后不该再回来"
          + "（改前会多给 1 层 ⇒ 心识锁定多 1 层 ⇒ a11 的 deep 多 0.07、累计多约 166）"
      }]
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
      },
      {
        // ★ v388 补卡（58 号报告 §5）：v387 把「延奏」也认成切人信号后，这条路径**第一次**会出伤害，
        //   当时全库没有任何卡覆盖它。原文（1311.json 心 skill[2]）：「拥有【同奏】时，切换其他角色时，
        //   登场角色将施放自身变奏技能，持有者则施放自身延奏技能」→ 心持有【同奏】+ 队友登场 ⇒ 心施放延1（×100）。
        //   判据：引擎代施的那一条 == 轴里直接写一行「心 延1」→ 比值必须精确 = 1（旧引擎这里是 0 行）。
        id: "comp/心~卡卡罗/延1/duetSwitch",
        target: "心", targetSkill: "延1", panels: ["心", "卡卡罗"], chains: { 心: 0, 卡卡罗: 0 },
        axis: [
          { t: 1.0, chr: "心", skill: "变1" },       // 变奏 → 把【同奏】的前置状态点上（pendingOn 变1/变2/变3）
          // ★ parallel/heart（C688）：这里原来是 `r01`（万阙垂天）—— 那是 `DATA_DUET.chars.心.gainCond`
          //   的**遗留映射**（旧值 ["r01","r02"]），原文（1311.json skill[2]）写的是「使下一次施放
          //   **共鸣解放·转相**时，心获得【同奏】」⇒ 技能库里真正承载转相的是独立 code `转相`。
          //   本批把它改回原文口径（C688 ⑨），所以这张卡的同奏来源也必须跟着换成 `转相`。
          { t: 2.0, chr: "心", skill: "转相" },     // 转相 → 拿到【同奏】（持续 5 秒）；同时是切人判定的「上一位登场角色」
          { t: 3.0, chr: "卡卡罗", skill: "a01" }     // 队友登场（普攻，不是变奏）→ 心 施放自身延奏 延1 ×100
        ],
        soloAxis: [{ t: 3.0, chr: "心", skill: "延1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "同奏切人路径：心持【同奏】→ 卡卡罗登场 → 心延1 ×100 打出 2,036.603/次（v387 之前为 0 行）。"
          + "对拍口径 = 与「轴里直接写一行 心 延1」逐位相同（比值 1.000）。"
          + "★ C688：同奏来源从 r01 改成 `转相`（原文口径；r01/r02 是遗留映射，见 DATA_DUET.chars.心 的注释）"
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
      ],
      // ★ v592（112 号 J-115）：【凄雨瘴雷】雷痕派生的**门成对轴**（同一条轴、只差 r01 那一步）。
      //   原文（`_appfeng-cache\1312.json` skill[3] 逐字）：「施放延奏技能时，**若锁暝拥有同奏**，队伍中在场角色
      //   造成伤害时，会召唤雷痕对目标进行协同攻击，造成导电伤害。· 造成伤害的接下来的3秒内，每秒可召唤1道雷痕，
      //   该效果每秒可触发1次。雷痕造成的伤害不会触发该效果。· 雷痕每秒最多召唤1道，共可召唤6道。
      //   · 效果持续8秒，或持续至雷痕达到最大召唤数。」
      //   门 = `延1.auto.gate`（r01 后 5 秒内、期间没切人）——同奏由 r01 给 5 秒、切人即被消耗（DATA_DUET）。
      extra: [
        {
          chains: [0], tag: "jzWin", extraPanels: ["心"],
          why: "雷痕·**门开侧**（v592 / J-115）：锁暝 r01（获得【同奏】5 秒）→ 延1（同奏仍在、期间没切人）→ 心 连续造成伤害"
            + " ⇒ `延1.auto` 按原文派发雷痕（r02 59.65%、coop、auto），最多 6 道 / 8 秒窗。"
            + "与 `rotation/锁暝@c0.jzNoDuet`（同一轴删掉 r01）成对：门不达时命中行数与累计必须回到「无该机制」。",
          rows: [
            { t: 1.0, chr: "锁暝", skill: "r01" },
            { t: 2.0, chr: "锁暝", skill: "延1" },
            { t: 3.0, chr: "心", skill: "r01" },
            { t: 4.0, chr: "心", skill: "a01" },
            { t: 5.0, chr: "心", skill: "a01" },
            { t: 6.0, chr: "心", skill: "a01" }
          ]
        },
        {
          chains: [0], tag: "jzNoDuet", extraPanels: ["心"],
          why: "雷痕·**门关侧**（v592 / J-115）：同一条轴删掉 r01 ⇒ 施放延奏时**没有同奏**（原文条件不成立）⇒ 雷痕一道都不派发。"
            + "这一侧是「不许拿 backstage/auto 泛化」的负向证据：延1 仍是延奏、心 仍在造成伤害，但窗口没开。",
          rows: [
            { t: 2.0, chr: "锁暝", skill: "延1" },
            { t: 3.0, chr: "心", skill: "r01" },
            { t: 4.0, chr: "心", skill: "a01" },
            { t: 5.0, chr: "心", skill: "a01" },
            { t: 6.0, chr: "心", skill: "a01" }
          ]
        }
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
        note: "同轴但赞妮 0 链（zan_atk 要求 chain≥4）→ 必须一位不变。这是同一组「吃/不吃」的另一半。"
          + "★ v467 起这条卡还顺带守「赞妮穿此间永驻之光、菲比 z11 会给自己开 5 件套」——两侧同乘 ×1.196664，比值仍是 ×1。"
      },
      {
        id: "comp/菲比~赞妮/z11/mateWearsMeNot",
        target: "菲比", targetSkill: "z11", panels: ["赞妮", "菲比"], chains: { zan: 0, fei: 0 },
        setOverride: { 菲比: "fuxing" },
        axis: [{ t: 0.5, chr: "赞妮", skill: "变1" }, { t: 1, chr: "菲比", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "菲比", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v467（J-28）反向卡：**队里有人穿、受益者没穿 ⇒ 一条都不给**（D209 的成对另一半）。"
          + "赞妮穿【此间永驻之光】（卡网默认），菲比被 `setOverride` 换成【浮星祛暗】（同为「衍射伤害提升10%」的 2 件套、p5 要变1 登场 → 本轴不触发）⇒ **只差 5 件套这一项**"
          + " 菲比的 z11 一条套装增益都不该有：**吃/中侧绝对伤害 = 对照侧、比值精确 ×1**。"
          + " 若把 `yongzhu_p5a/b_菲比` 改成 `chr:\"*\"`（v465 踩过的白吃写法）或摘掉 `fromSet` 门，菲比会白吃 +20% 暴击/+15% 衍射 ⇒"
          + " 吃/中侧伤害当场漂移（本卡鉴别点就是那个**绝对值**，比值两态都是 ×1、抓不到）。"
      },
      {
        id: "comp/赞妮/z13/afterSelf-c0",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮"], chains: { zan: 0 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "r01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        // ★ v506：区间按**已核卡面**回填（实测比值 2.000930519）—— 旧 spec [1.6,1.95] 不含真值，
        //   是「v459 手改卡面未同步 spec」留下的坑：那样每次 baseline-gen 都会把人工区间静默改窄、当场判红。
        expectRange: [1.9, 2.1],
        note: "维度③：重燃 r01 前置 → 焰光窗口，z13 应大涨（多乘区专武同时作用）"
      },
      {
        id: "comp/赞妮/z13/afterSelf-c6",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮"], chains: { zan: 6 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "r01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [4.4, 4.8],   // v506：同上，按已核卡面回填（实测比值 4.589122691）
        note: "6 链：焰光动态倍率（zan_c6_dyn）叠 C6 倍率，比值应远高于 0 链"
      },
      // ---- v378 B6：声明化（zf → DATA_STATES.赞妮）后的「机制落点」卡 ----
      {
        id: "comp/赞妮/z13/noBurn-c0",
        target: "赞妮", targetSkill: "z13", panels: ["赞妮"], chains: { zan: 0 },
        axis: [{ t: 0.5, chr: "赞妮", skill: "z11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.4],
        note: "对照组（比 afterSelf-c0 低）：z11 只给 10 点焰光、不进灼焰形态 → z13 的焰光倍率增幅必须**明显小于** r01 那条"
      },
      {
        id: "comp/菲比~赞妮/z13/lightNoise",
        target: "赞妮", targetSkill: "z13", panels: ["菲比", "赞妮"], chains: { zan: 0, fei: 0 },
        axis: [{ t: 0.5, chr: "菲比", skill: "z11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.151768892610425, 1.4397111157630313],
        note: "跨角色「附加即结算」：菲比 z11 叠 1 层光噪 → 赞妮立刻转化为烈阳余烬、每层汲取 5 点焰光；parallel/l 起还按余烬触发暴击+20%，故旧区间整体乘 C647 实测暴击期望比 1.151768892610425"
      },
      {
        id: "comp/菲比~赞妮/z13/noLightNoise",
        target: "赞妮", targetSkill: "z13", panels: ["菲比", "赞妮"], chains: { zan: 0, fei: 0 },
        axis: [{ t: 0.5, chr: "菲比", skill: "a11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照：菲比 a11（普攻，原文明确不叠光噪）→ 赞妮必须一位不变"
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
        id: "unit/赞妮/z13/effectdeep+0.20",
        reason: "「效应加深」只有在条目**带效应名**（`effect:\"光噪效应\"`）时才生效；基准体系的 unit 注入卡只写 `{zone, value}`（不带 effect）" +
          "→ 落在空桶里，任何技能注入都 ×1.000（本卡实测 ratio 1）。赞妮 z13 本身是光噪效应技能（`effect:\"光噪效应\"`），" +
          "所以「加深」这个数值维度已由 `unit/赞妮/z13/deep+0.1` 那张卡覆盖（实测 ×1.100），本卡只留「不适用」记录。" +
          "（★ v427 D2：旧字段 `gndeep` 下线，本卡 id 由 `gndeep+0.20` 改为 `effectdeep+0.20`，数值断言仍为「不适用」。)",
        measured: { ratio: 1 }
      }
    ],
    rotation: {
      // ★ v378 B6：一轴多链（0/1/3/6）—— 赞妮的焰光上限、3 链终绝倍率、6 链重斩倍率都按链号变，单链卡守不住
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.5, chr: "赞妮", skill: "变1" },
        { t: 1.0, chr: "赞妮", skill: "r01" },
        { t: 2.0, chr: "赞妮", skill: "z11" },
        { t: 3.0, chr: "赞妮", skill: "z12" },
        { t: 4.0, chr: "赞妮", skill: "z13" },
        { t: 5.0, chr: "赞妮", skill: "r11" },
        { t: 6.0, chr: "赞妮", skill: "延1" }
      ]
    }
  },

  // ============================================================
  //  v374 B4：2.6~2.8 段五人（奥古斯塔 / 千咲 / 嘉贝莉娜 / 仇远 / 尤诺）
  //  面板仍走「官方 WIKI 套装 + 官方主词条 + appfeng official.weapon[0] 专武 + 抄赞妮副词条」；
  //  五人的官方 4C 首选都是「暴击」、次选「暴击伤害」→ 暴击率溢出时 resolvePanel 会自动落次选（暴伤）。
  //  新卡一律 verified:"pending"（等人工核）；注入卡按 --pending-all 也标 pending（本次用该开关生成）。
  // ============================================================
  {
    chr: "嘉贝莉娜",
    why: "抓「【余火】层数做成真实状态后 C1/C6 是否按层吃」+「C2 内燃烧 20%→90%」+「C4 队友向全属性（声骸技能触发）」",
    cases: ["a21", "a23", "z13", "r1", "e11"],
    comps: [
      {
        id: "comp/嘉贝莉娜~赞妮/z13/withMate-c4",
        target: "赞妮", targetSkill: "z13", panels: ["嘉贝莉娜", "赞妮"], chains: { 嘉贝莉娜: 4, zan: 0 },
        axis: [{ t: 0.5, chr: "嘉贝莉娜", skill: "q" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.06, 1.10],
        note: "维度②「吃」：嘉贝莉娜 4 链「队伍中的角色施放声骸技能时，全队全属性伤害加成 +20%/20s」（ch__4_elem_13）—— 前置是她的声骸技能 q。" +
          "实测 ×1.079114：赞妮该击增伤区 2.528（不含此条）→ (2.528+0.20)/2.528。" +
          "★ v448 改正区间：原区间 [1.22,1.28] 与 note 里的「×1.2518 / e0≈0.594」是**在引擎缺陷下**标定的 —— " +
          "嘉贝莉娜专武「光影双生」的 skilldeep（重击 +0.24）越界加给队友赞妮，deepMult 1.5→1.74（×1.16），" +
          "1.079114×1.16=1.2518。修掉越界后本条就是纯 C4 机制比值（deepMult 两侧都是 1.5），见 `_work\\v448-武器类型错配.md` §9"
      },
      {
        id: "comp/嘉贝莉娜~赞妮/z13/noTrigger",
        target: "赞妮", targetSkill: "z13", panels: ["嘉贝莉娜", "赞妮"], chains: { 嘉贝莉娜: 4, zan: 0 },
        axis: [{ t: 0.5, chr: "嘉贝莉娜", skill: "a01" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」：前置换成她的普攻（不施放声骸技能）→ 赞妮必须一位不变"
      },
      {
        id: "comp/嘉贝莉娜/z13/afterSelf-c6",
        target: "嘉贝莉娜", targetSkill: "z13", panels: ["嘉贝莉娜"], chains: { 嘉贝莉娜: 6 },
        axis: [
          { t: 0.2, chr: "嘉贝莉娜", skill: "q" }, { t: 0.4, chr: "嘉贝莉娜", skill: "q" },
          { t: 0.6, chr: "嘉贝莉娜", skill: "q" }, { t: 0.8, chr: "嘉贝莉娜", skill: "q" },
          { t: 1.0, chr: "嘉贝莉娜", skill: "q" }, { t: 1.2, chr: "嘉贝莉娜", skill: "e11" },
          { t: 1.6, chr: "嘉贝莉娜", skill: "z13" }
        ],
        soloAxis: [{ t: 1.6, chr: "嘉贝莉娜", skill: "z13" }],
        expectRange: [3.7, 4.2],
        note: "维度③：5 次声骸技能把【余火】顶到 40 → 恶翼扬升进恶魔位格。实测 ×3.9538，参与项（目标 z13 的 buff 表）：" +
          "gbl_nrs_atk（内燃烧 攻击+90%）｜gbl_c1_cdm_dyn（C1 爆伤+80%）｜gbl_c6_deep_dyn（C6 热熔加深+35%）｜" +
          "ch__4_elem_13（4 链全属性+20%）＋**不入 buff 表**的恶魔位格基础加深（vuln 1.5%×40=60%，走 DATA_STATES 的 add）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z13", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z13", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z13", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z13", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z13", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "嘉贝莉娜", skill: "变1" },
        { t: 1.0, chr: "嘉贝莉娜", skill: "e01" },
        { t: 2.0, chr: "嘉贝莉娜", skill: "a21" },
        { t: 3.0, chr: "嘉贝莉娜", skill: "r1" }
      ],
      // ★ v470（M3e）：焚羽猎魔之影 3 件套的**条件两态 + 套装门**成对轴（D209/D243 鉴别点用绝对值）
      //   她那条官方轴（变1→e01→a21→r1）里 e01 是重击、r1 是声骸 ⇒ 只覆盖「① 声骸触发 / ② 重击触发」各一次，
      //   而「两种效果**同时**在（第三条 +16% 热熔）」只在 r1 那一击成立 ⇒ 现有卡看得见一点，但
      //   ① 单独存在时的 +20% 暴击（重击那半）**一行都看不见**（e01 之前没有声骸伤害）⇒ 必须另造可鉴别轴。
      extra: [{
        chains: [0], tag: "fyBoth",
        why: "「两种效果同时在」档（v470）：`a04`（声骸伤害）先开 ① 的 6 秒窗，`a01`（重击伤害）再开 ② 的 6 秒窗，"
          + "然后打 `a21`（普攻伤害：两条窗都**不**刷新，但两窗都还开着）⇒ 它只吃 ③「自身热熔+16%」。"
          + "另：a01 那一行同时带 `fylmzy_p3a`（①：重击伤害暴击+20%）与 `fylmzy_p3c`，把 ① 与 ③ 一起钉住；"
          + "`z13` 那种声骸伤害会**自己开 ①**、把「只有一种效果」的对照污染掉 ⇒ 观测行特意选普攻伤害",
        rows: [
          { t: 0.5, skill: "a04" },        // 声骸伤害 → 开 ①（重击暴击+20%，6s）
          { t: 1.0, skill: "a01" },        // 重击伤害 → 开 ②（声骸暴击+20%，6s）＋自己吃 ①
          { t: 1.5, skill: "a21" }         // 普攻伤害 → 观测行（两窗都在 ⇒ ③ 生效）
        ]
      }, {
        chains: [0], tag: "fyOnly",
        why: "「只有一种效果」半边（与 fyBoth **逐行对齐**：只把开 ② 的那记 `a01` 换成 `a22`（普攻伤害类型，两条窗都不开，"
          + "也**不在**她的【内燃烧】触发名单里 —— 第一版误用了 `a11`，它会给下一击 +20% 攻击、把观测行污染成 +1.01%）："
          + "① 开着、② 从未开 ⇒ 观测行 `a21` **不该有 `fylmzy_p3c`**、伤害差 = 0.16 的增伤格（绝对值，D243）",
        rows: [
          { t: 0.5, skill: "a04" },        // 开 ①
          { t: 1.0, skill: "a22" },        // 普攻伤害：两条窗都不开
          { t: 1.5, skill: "a21" }         // 观测行（只有 ①）
        ]
      }, {
        chains: [0], tag: "fyOff", setOverride: { "嘉贝莉娜": "smwgzy" },
        why: "**套装门**成对轴（v470）：行与 fyBoth 逐行相同，只把套装换成 `smwgzy`（1 件套 p1 要「为敌人添加【骇破·偏移】」，"
          + "嘉贝莉娜这套轴不添加 ⇒ 惰性）⇒ `fylmzy_p3a/p3b/p3c` 三条一条都不该出现（`fromSet` 门）",
        rows: [
          { t: 0.5, skill: "a04" },
          { t: 1.0, skill: "a01" },
          { t: 1.5, skill: "a21" }
        ]
      }]
    }
  },
  {
    chr: "千咲",
    why: "抓「虚湮效应（每层 2% 无视防御）真的进防御区」+「2 链队友向全属性 +50% 的吃/不吃」+「电锯模式技能链」" +
      "+ ★ v588：「【虚湮之线】15 秒窗 / 18% 无视防御真的进防御区 / 到期就没了」（成对轴 qxLineWin ↔ qxLineExpire）" +
      "+ ★ v594：「6 链【虚无绞痕·终焉】两半只在绞痕窗内生效 / 窗外一条都不给」（成对卡 c6win ↔ c6expire）" +
      "+ ★ parallel/qxfix（C674）：C1 固定伤害的 pending fix 表 —— 锁定目标欠下的 61803 落在**同目标首次真实命中**，" +
      "三态关闭时不吃但欠账照清（成对轴 lockFix ↔ lockFixOff）",
    cases: ["r31", "r21", "e11", "e21", "a01"],
    comps: [
      {
        id: "comp/千咲~赞妮/z13/withMate-c2",
        target: "赞妮", targetSkill: "z13", panels: ["千咲", "赞妮"], chains: { 千咲: 2, zan: 0 },
        axis: [{ t: 0.5, chr: "千咲", skill: "e11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.18, 1.25],
        note: "维度②「吃」：千咲 2 链「附近队伍中的角色处于虚湮之线状态时，全属性伤害加成 +50%」（ch__2_elem_7，team:true）。实测 ×1.2107"
      },
      {
        id: "comp/千咲~赞妮/z13/withMate-c0",
        target: "赞妮", targetSkill: "z13", panels: ["千咲", "赞妮"], chains: { 千咲: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "千咲", skill: "e11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.02],
        note: "维度②对照组：同轴但千咲 0 链 → ch__2_elem_7（全属性+50%）不再给；**残余 ×1.0108 是虚湮效应本身**" +
          "（EFFECT_MECH.虚湮效应 defPerStack=0.02/层，千咲 e11 命中即挂 1 层 → 赞妮无视防御 +2%），" +
          "这条机制与链无关，所以这一档的正确预期是「1.000 附近、只差虚湮效应的 2%」，不是精确 ×1"
      },
      {
        // ★ v594（**P0-1b**）：六链【虚无绞痕·终焉】两半的**真窗口**成对卡（吃 ↔ 不吃）。
        //   原文（`1508.json` mingzuo[5]）：「拥有【虚无绞痕·终焉】的目标受到异常效应伤害加深30%／受到千咲伤害提升40%」，
        //   前提 = 目标在**绞痕窗内**（`res.jiaoUntil`，规则 ① 千咲命中即刷新 t+30）。
        //   观测面只挑**队友那一半**（`ch__6_effectdeep_8`）：千咲自己的命中会刷新绞痕（规则 ①）⇒
        //   她自己的 hit 永远满足前提，窗口差在「千咲自己打」的轴上**结构性看不见**（所以这两张是 comp 卡不是 rotation 卡）。
        id: "comp/千咲~赞妮/z13/c6win",
        target: "赞妮", targetSkill: "z13", panels: ["千咲", "赞妮"], chains: { 千咲: 6, zan: 0 },
        axis: [{ t: 0.5, chr: "千咲", skill: "e11" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.42, 1.51],
        note: "「窗内 ⇒ 吃」档（v594）：千咲 e11@0.5（齿轨轮回 = 共鸣技能，v595 起只有共鸣技能/收弦能挂绞痕）" +
          "挂绞痕 ⇒ 窗 [0.5,30.5]，赞妮 z13（光噪效应直伤）@1 落在窗内 ⇒ " +
          "账本必须有 `ch__6_effectdeep_8`、加深区 1.50 → **1.80**（+0.30，落在加深桶里 ⇒ 该击 ×1.2，不是 ×1.3 —— " +
          "她自己的【光噪效应】条款已先给 0.50，「×1.3」是加深桶从 0 起算时的比值，见 C644 ⑥ 的结算面）。" +
          "整条比值 = ① `ch__2_elem_7` 全属性+50%（2 链起 team:true；伴跑臂预加载、对照臂没有千咲事件 ⇒ 不预加载）" +
          "② 加深桶 ×1.2 ③ 虚湮效应 1 层 defPerStack 2%（≈×1.0108）；比值 1.4680 与 c6expire 卡 1.2103 的**差 = 1.2129 ≈ 1.2×1.0108**"
      },
      {
        id: "comp/千咲~赞妮/z13/c6expire",
        target: "赞妮", targetSkill: "z13", panels: ["千咲", "赞妮"], chains: { 千咲: 6, zan: 0 },
        axis: [{ t: 0.5, chr: "千咲", skill: "e11" }, { t: 31.5, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 31.5, chr: "赞妮", skill: "z13" }],
        expectRange: [1.18, 1.26],
        note: "「窗外 ⇒ 一条都不给」档（与 c6win **只差观测行的 t**：1 → 31.5 = 窗 [0.5,30.5] 之后）：账本**不该**有 " +
          "`ch__6_effectdeep_8`，加深区回到 1.50；虚湮那 1 层也在 t=25.5 掉了 ⇒ 比值回到与 c2 卡同一档" +
          "（1.2103 ≈ 只剩 `ch__2_elem_7` 的 +50%；与 c2 卡 1.2233 的小差来自 c2 那条 a01 在 t=0.5、虚湮 1 层还在）。" +
          "两臂的**差别只有「终焉窗在不在」** ⇒ 这就是这张卡的全部鉴别力（判据取账本 + 比值，D243）"
      },
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r31", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r31", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r31", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r31", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r31", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "千咲", skill: "变1" },
        { t: 1.0, chr: "千咲", skill: "e11" },
        { t: 2.0, chr: "千咲", skill: "e21" },
        { t: 3.0, chr: "千咲", skill: "r31" }
      ],
      // ★ v487（M3 剩余 A 类 · v454 §2 B-05）：固有【终点在此处】成对卡（有窗 ⇒ 吃 / 无窗 ⇒ 不吃）。
      //   原文（`1508.json` skill[7]）「施放变奏技能鸣响·再临或共鸣解放即刻·归无时，湮灭伤害加成提升20%…持续12秒」，
      //   落到静态条目 `qx_pass_elem`（`skills:["变1","r31"] dur:12`）。
      //   两臂逐行对齐、只差**中间那一击**：变1（鸣响·再临 = 开窗）vs a01（第二段普攻 = 不开窗）。
      //   观测行 = 两臂同一个 `e11`（齿轨轮回，湮灭/共鸣技能）—— 特意不拿变1/r31 当观测行：它们自己就是触发词，
      //   两臂会各自开窗、失去鉴别力（v486 D306 同一条坑：观测行不能自带该事件）。
      extra: [{
        chains: [0],
        tag: "qxWin",
        why: "「有窗 ⇒ 吃」档（v487）：a01 → r31（即刻·归无，开 12 秒湮灭+20% 窗）→ e11 观测行"
          + " ⇒ e11 应带 `qx_pass_elem`，且绝对值比「无窗」档高（增伤格 +0.20 的那一格）。"
          + "★ 开窗行为什么挑 `r31` 而不是 `变1`：`变1`（变奏）会额外点亮武器【昙切】的 `wp:千咲:0` ⇒"
          + " 观测行的账本差集变成 `[qx_pass_elem, wp:千咲:0]`（两条），归因就不「恰一条」了；"
          + "`r31`（共鸣解放）同样在原文的触发白名单里、且不点那条武器 buff（实测差集恰 `[qx_pass_elem]`）。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "r31" },
          { t: 2.0, skill: "e11" },
        ],
      }, {
        chains: [0],
        tag: "qxNoWin",
        why: "「无窗 ⇒ 不吃」档（与 qxWin **逐行对齐**：只把中间的 变1 换成 a01 第二段普攻，它不在 `skills` 白名单里）"
          + " ⇒ e11 观测行**不该**带 `qx_pass_elem`（判据取绝对值，D243）。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "a01" },
          { t: 2.0, skill: "e11" },
        ],
      }, {
        // ★ v588（112 号 §7.108 P0-2）：【虚湮之线】成对轴 —— 「18% 真的进防御区」/「15 秒到期就没了」。
        //   原文（`1508.json`）：dev 延奏「拖曳终焉之弦状态下…附加【异常效应】或造成【异常效应伤害】后，
        //   获得【虚湮之线】，持续15秒」＋ 共鸣回路「【虚湮之线】对拥有【虚无绞痕】的目标造成伤害时，
        //   可无视其18%防御」。
        //   两臂**逐行对齐**，只差最后一行的 `t`：3.0（窗内 [1,16]）vs 17.0（已到期）。
        //   为什么这样能隔离：t=3 与 t=17 的**虚湮层数都是 1**（t=1 那一击附加，dur 25 内没掉；v595 起附加行是 e11），
        //   绞痕也都还在（t=1 刷新到 31），所以两行的差别只剩「虚湮之线在不在」= 防御区 0.18 那一格。
        chains: [0],
        tag: "qxLineWin",
        why: "「有【虚湮之线】⇒ 吃 18%」档：延1（拖曳终焉之弦 20s）→ e11（真附加虚湮，开 15 秒窗；v595 起普攻不再挂绞痕）→ r31 观测行。"
          + "观测行应带 `qx_line_千咲`，且 defF 比同轴 t=17 那档高 18%（防御区 1520/(1592×(1−(0.18+0.02n))+1520)）。",
        rows: [
          { t: 0.5, skill: "延1" },
          { t: 1.0, skill: "e11" },        // ★ v595（J-122）：a01→e11（收窄后只有共鸣技能/收弦挂绞痕，普攻不再挂 ⇒ 也不会附加虚湮）
          { t: 3.0, skill: "r31" },
        ],
      }, {
        chains: [0],
        tag: "qxLineExpire",
        why: "「15 秒到期 ⇒ 不吃 18%」档（与 qxLineWin **逐行对齐**，只把观测行推到 t=17 —— 窗 [1,16] 之后）"
          + " ⇒ 观测行**不该**带 `qx_line_千咲`，defF 只剩【虚湮效应】自身的 2%/层（本臂观测行 1 层 = 2%）。",
        rows: [
          { t: 0.5, skill: "延1" },
          { t: 1.0, skill: "e11" },        // ★ v595（J-122）：同 qxLineWin（逐行对齐，只差观测行的 t）
          { t: 17.0, skill: "r31" },
        ],
      }, {
        // ★ parallel/qxfix（C674）：**C1 固定伤害的 pending fix 表**成对轴 ——
        //   原文（`1508.json` mingzuo[0]）「千咲附加【虚无绞痕】时，触发下述效果：…·对目标造成61803点固定湮灭伤害…
        //   同一目标最多可受到1次该伤害」。lockOn（锁定目标，原文四种附加方式的第三条）**没有伤害行** ⇒
        //   这笔 61803 只能记进 pending fix 表（`res.c1FixAt`，按目标分箱），等同一目标的**首次真实命中**再落到那一行；
        //   旧「同刻窗」形状要求同刻真有命中，否则一次性标志已消耗、61803 凭空消失（cons3 报告 §6-5 边界）。
        //   两臂**逐行对齐**，只在结算行上把 `qx_c1_fix` 关掉（轴行三态面板）：吃档 61803 落进 t=3 的 a01；
        //   关掉档既不落伤、也照样把欠账清掉（沿用 112 号既有边界）。
        //   为什么必须上卡：「同刻锁 + 同刻打」是旧形状，`丹瑾.evcovLong` 里那一格恰好同刻 ⇒ 跨刻这一格没有卡能看见。
        chains: [1],
        tag: "lockFix",
        rows: [
          { t: 1.0, event: "lockOn", note: "锁定目标（当前目标）" },
          { t: 3.0, skill: "a01" },        // ← 观测行：pending 表的 61803 落在这里
          { t: 5.0, skill: "a01" }         // ← 只吃一次（同目标第二击不再有 fixDmg）
        ],
        why: "「跨刻 ⇒ 吃」档（parallel/qxfix / C674）：t=1 锁定目标（事件行不产伤）⇒ pending fix 表记 t=1；" +
          "t=3 的 a01 是同一目标的**首次真实命中** ⇒ 该行 fixDmg=61803（账本带 `qx_c1_fix`，且 `start` 不是 1 而是 3）；" +
          "t=5 那一击**不再有** fixDmg（每目标一次）。与 `rotation/千咲@c1.lockFixOff` 成对（只差 t=3 那行的 `buffStates`）"
      }, {
        chains: [1],
        tag: "lockFixOff",
        rows: [
          { t: 1.0, event: "lockOn", note: "锁定目标（当前目标）" },
          { t: 3.0, skill: "a01", buffStates: { qx_c1_fix: "off" } },
          { t: 5.0, skill: "a01" }
        ],
        why: "「三态关闭 ⇒ 不吃、但欠账照清」档（与 lockFix **逐行对齐**，只多一个 `buffStates`）：" +
          "结算行的 `qx_c1_fix` 被关掉 ⇒ 本击不加 61803（两卡累计差恰 61803），`res.c1FixAt` 仍被写回 -1；" +
          "这两件事同时成立的判据在 C674 ④，卡上钉的是**数字面**"
      }]
    }
  },
  {
    chr: "仇远",
    why: "抓「挑灯问剑 → 竹照（队伍声骸技能加成 +30%）是否真的给队友」+「延奏下一位声骸技能加深 50%」+「C4 攻击 20% 不再需要手动勾」",
    cases: ["r1", "z11", "z21", "e1", "q11"],
    comps: [
      {
        id: "comp/仇远~弗洛洛/a33/zhuzhao",
        // ★ v489：弗洛洛的官方 spec 就是【失序彼岸之梦】= `sxbazm`，而本批把它的 p3（共鸣能量 0 → 暴击+20% /
        //   声骸技能 +35%）接上了 ⇒ 她那口「声骸技能」桶的基线里从此含 +0.35，比值从 ×1.1744 掉到 ×1.1449。
        //   本卡要证明的是**竹照 +30% 真的给队友**（不是套装），所以把她的套装摘成 `none`
        //   ⇒ 比值回到纯竹照口径（D308：不让第二件事混进来）。
        target: "弗洛洛", targetSkill: "a33", panels: ["仇远", "弗洛洛"], chains: { 仇远: 0 },
        setOverride: { 弗洛洛: "none" },
        axis: [
          { t: 0.3, chr: "仇远", skill: "a11" }, { t: 0.6, chr: "仇远", skill: "a12" },
          { t: 0.9, chr: "仇远", skill: "a13" }, { t: 1.2, chr: "仇远", skill: "a14" },
          { t: 2.0, chr: "弗洛洛", skill: "a33" }
        ],
        soloAxis: [{ t: 2.0, chr: "弗洛洛", skill: "a33" }],
        expectRange: [1.15, 1.20],
        note: "维度②「吃」：仇远答剑四段把【挑灯问剑】打到 400 → 【竹照】给「附近队伍中的登场角色」声骸技能伤害加成 +30%（cy_zhuzhao_skill）；" +
          "弗洛洛 a33 是声骸技能（伤害类型「声骸」）。实测 ×1.1744（弗洛洛面板 skill 桶 e0≈1.42 → (1+e0+0.30)/(1+e0)）"
      },
      {
        id: "comp/仇远~弗洛洛/a33/noTrigger",
        target: "弗洛洛", targetSkill: "a33", panels: ["仇远", "弗洛洛"], chains: { 仇远: 0 },
        axis: [{ t: 0.3, chr: "仇远", skill: "a01" }, { t: 2.0, chr: "弗洛洛", skill: "a33" }],
        soloAxis: [{ t: 2.0, chr: "弗洛洛", skill: "a33" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」：前置换成仇远普攻第一段（不涨挑灯问剑）→ 弗洛洛必须一位不变"
      },
      {
        id: "comp/仇远~弗洛洛/a33/outro",
        target: "弗洛洛", targetSkill: "a33", panels: ["仇远", "弗洛洛"], chains: { 仇远: 0 },
        axis: [{ t: 0.5, chr: "仇远", skill: "延1" }, { t: 1.5, chr: "弗洛洛", skill: "a33" }],
        soloAxis: [{ t: 1.5, chr: "弗洛洛", skill: "a33" }],
        expectRange: [1.48, 1.52],
        note: "维度②「吃」：仇远延1【出其不趋】「下一个登场角色声骸技能伤害加深 50%/14s」（cy_outro_skilldeep，本轮新补的缺失条目）。" +
          "实测 ×1.5000 = 加深区 1+0.50（空面板 base deep=0，比值就是纯公式）"
      },
      // ============================================================
      // ★ v483（套装线收口 · `xjtdzl` 息界同调之律 3 件套 p3 前半）：**白吃 / 两人同穿**两张成对判据
      //   条目 = `xjtdzl_p3a_{chr}`（`chr:"*"` + `wear:true` + id 模板 `{chr}`；`zone:"skill"` + `type:"重击"`；
      //   触发面 `skill:"声骸"`）。原文（`data\声骸-套装.js:32`）：「角色施放声骸技能时，**自身**重击伤害加成
      //   提升30%，持续4秒」⇒ 4 秒窗内的**重击伤害**都吃 0.30；主语是**穿戴者本人**（`wear` 那一半）。
      //   为什么挑 仇远 + 西格莉卡：全库**只有仇远**有「施放类型含声骸 + 伤害类型 = 重击」的技能（z11 / z21）；
      //   西格莉卡能**先 e11（声骸）开窗、再 z11（重击）吃窗** ⇒ 两人都在结构上可观测（不需要 3 件套的特殊前置）。
      //   ⚠ p3 **后半**（「队伍中角色声骸技能伤害加成提升4%…可叠加4层…同名声骸仅可触发1次」）**未接**
      //     = 队伍型 + 同名去重账本 ⇒ 按派单硬约束停下报经理（112 号 **J-43**）⇒ 本两张卡里**不含**那半条。
      // ============================================================
      {
        // 白吃卡（D209 成对的一半）：**队里有人穿、受益者没穿 ⇒ 一条都不给**
        //   仇远（官方 spec 就是 xjtdzl）在 t=0.5 施放 q01（声骸技能）→ 只开**他自己那条** 4 秒窗；
        //   西格莉卡被 `setOverride` 换成 `none`（无套装：p2/p5 都是 `-` ⇒ **真·完整惰性**，D258）
        //   ⇒ 触发遍 `wear:true` 只认施放者本人、命中遍
        //   `selfSetOnly()` 再挡一道 ⇒ 她 1.2 秒后的 z11（重击）必须**一位不变**。
        //   ★ v489：对照套装从 `sxbazm` 换成 `none` —— 失序彼岸之梦的 p3 在本批接上了
        //     （「共鸣能量为 0 时 暴击+20%/声骸技能+35%」），它**不再是惰性套装**，拿它当对照会把 +20%/+35% 带进两侧。
        //   摘掉 `wear`/`fromSet` 门 ⇒ 她按「队里有人穿」白吃 +30%，本卡当场判红（鉴别点 = 绝对值）。
        id: "comp/仇远~西格莉卡/z11/mateWearsMeNot",
        target: "西格莉卡", targetSkill: "z11", panels: ["仇远", "西格莉卡"], chains: { 仇远: 0, 西格莉卡: 0 },
        setOverride: { 西格莉卡: "none" },
        axis: [{ t: 0.5, chr: "仇远", skill: "q01" }, { t: 1.2, chr: "西格莉卡", skill: "z11" }],
        soloAxis: [{ t: 1.2, chr: "西格莉卡", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 白吃卡：**队里有人穿【息界同调之律】、受益者没穿 ⇒ 精确 ×1**。"
          + "仇远 q01（声骸技能）只开他自己那条 `xjtdzl_p3a_仇远` 窗（4 秒）；西格莉卡（换成 `none`，v489 起不再用 `sxbazm` —— 它的 p3 已接）"
          + "在窗内打 z11（重击伤害）必须**吃/中侧绝对伤害 == 对照侧、比值精确 ×1、账本无 `xjtdzl` id**。"
          + "若把条目写成裸 `chr:\"*\"`（= 「队里有人穿」，v465 踩过的白吃写法）或摘掉 `fromSet`，她会白吃 +30%。"
      },
      {
        // 两人同穿卡（D267 的另一半）：**同队两人穿同一套、各吃各的窗**
        //   仇远 q01 开 `xjtdzl_p3a_仇远`；西格莉卡 e11（声骸）开 `xjtdzl_p3a_西格莉卡`；
        //   她 1.6 秒后的 z11 只该吃**自己那条** +0.30（`Engine.Buff.selfSetOwnedBy` 保证「别人的窗不吃」）。
        //   摘掉实例归属 ⇒ 她吃 0.30+0.30 = +0.60 ⇒ 吃/中侧绝对值翻倍、本卡判红。
        id: "comp/仇远~西格莉卡/z11/mateBothWear",
        target: "西格莉卡", targetSkill: "z11", panels: ["仇远", "西格莉卡"], chains: { 仇远: 0, 西格莉卡: 0 },
        setOverride: { 西格莉卡: "xjtdzl" },
        axis: [
          { t: 0.5, chr: "仇远", skill: "q01" },
          { t: 1.0, chr: "西格莉卡", skill: "e11" },
          { t: 1.6, chr: "西格莉卡", skill: "z11" }
        ],
        soloAxis: [{ t: 1.0, chr: "西格莉卡", skill: "e11" }, { t: 1.6, chr: "西格莉卡", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 两人同穿卡：**同队两人穿同一套、各开各的窗、各吃各的**。"
          + "仇远 q01 与西格莉卡 e11 各自开一条 4 秒窗（两个实例 `xjtdzl_p3a_仇远` / `xjtdzl_p3a_西格莉卡`，"
          + "窗口与账本各自独立）⇒ 她 1.6 秒后的 z11 只吃自己那条 +0.30：**吃/中侧绝对伤害 == 对照侧（solo 同样穿这套）、"
          + "比值精确 ×1**。摘掉 `Engine.Buff.selfSetOwnedBy`（判据恒真）⇒ 她吃 0.30+0.30 = +0.60，绝对值当场翻档。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r1", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "仇远", skill: "变1" },
        { t: 1.0, chr: "仇远", skill: "q01" },
        { t: 2.0, chr: "仇远", skill: "a11" },
        { t: 3.0, chr: "仇远", skill: "r1" }
      ],
      // ★ v401 迁移批 2-4：C6【如是我闻、我见、我言】第二段「退出【淋漓醉墨】→ 600% 气动·声骸技能」
      //   此前挂的是死引用 `变1`（他技能库里没有这个 code）→ 自 v362 起从未生效，全库没有任何卡守它。
      //   这张**附加输出轴卡（链 6）**就是给它补的守：轴里按原文跑完一整轮状态机 ——
      //   z31(变奏 +400) → a11(+100) → a12(+100=600 → 进【淋漓醉墨】，至 9.8+8=17.8) →
      //   4.5 秒打一次 a13（窗口内，**不该**退出）→ 20 秒打 a01（过了 17.8 → 退出 → 追加 600%）→
      //   再来一轮（a11/a12 又把挑灯问剑顶到 600 → 第二次进状态）→ 30 秒再退一次（第二次追加）。
      //   两次退出 = 2 × 10,109.1438 = +20,218.2876（70 号 §5.4 的量化，C339 逐段守）。
      extra: [{
        chains: [6],
        why: "C6 第二段「退出【淋漓醉墨】→ 600% 气动（视为声骸技能伤害）」—— 6 链专属窗口卡："
          + "两轮「攒满 600 → 进状态 → 窗口内不退 → 8 秒后退出」（每次退出追加 1 段，共 2 段）",
        rows: [
          { t: 0.5, chr: "仇远", skill: "z31" },     // 变奏 +400（同时开【竹照】）
          { t: 1.0, chr: "仇远", skill: "a11" },     // +100 → 500
          { t: 1.5, chr: "仇远", skill: "a12" },     // +100 → 600 → 进入【淋漓醉墨】（至 9.5）
          { t: 4.5, chr: "仇远", skill: "a13" },     // 窗口内 → 不退出、不追加
          { t: 10.0, chr: "仇远", skill: "a01" },    // 过了 9.5 → 退出 → ★ C6 追加（第 1 段）
          { t: 10.6, chr: "仇远", skill: "z31" },    // 第二轮：变奏再 +400
          { t: 11.2, chr: "仇远", skill: "a11" },    // 500
          { t: 11.8, chr: "仇远", skill: "a12" },    // 600 → 再次进入（至 19.8）
          { t: 20.4, chr: "仇远", skill: "a01" },    // 再次退出 → ★ C6 追加（第 2 段）
          { t: 21.0, chr: "仇远", skill: "r1" }      // 收尾（万钧一断，C3 的落点）
        ]
      },
      // ============================================================
      // ★ v484（112 号 **J-43**）：`xjtdzl` 息界同调之律 p3 **后半** —— 四件事**一张卡一件事**。
      //   原文：「**队伍中角色**声骸技能伤害加成提升 4%，该效果可叠加 4 层，持续 30 秒，
      //          **同名声骸仅可触发 1 次**该效果，**效果消失时重置同名声骸记录**，
      //          **4 层时施放声骸技能可刷新持续时间**。」
      //   为什么载体是仇远：这套只有他穿（官方 spec），而他一个人就有 **4 条互不相同的声骸技能**
      //   （z11 / z21 / e1 / q01·q11）⇒ 一个人就能顶到 4 层，去重/上限/刷新三件事都能在同一张卡上分辨。
      //   ⚠ 观测行一定是「声骸类型伤害」= 必然来自一次声骸施放；而**本击自己那一次施放不计入本击**
      //     （`stackStep` 在 `nowActive` 快照之后 = D149 的既有口径，全库层数机制同一套）⇒
      //     每张卡末尾那一击读到的层数 = 「之前已经叠好的层」。判据全部取**与对照卡的绝对差**（C522 §③④）。
      // ============================================================
      {
        tag: "dzL1",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "a01" },     // 非声骸施放 ⇒ 不开层
          { t: 1.0, chr: "仇远", skill: "q01" },     // 声骸类型伤害 = 1 层（自己这一次施放）
          { t: 2.0, chr: "仇远", skill: "a02" }      // 收尾（普攻，仍然不是声骸施放 ⇒ 层数不动）
        ],
        why: "**0 层基准（v484）**：`a01` 不是声骸施放（伤害类型/施放类型都不含声骸）⇒ q01 之前一层都不该有，"
          + "而 q01 自己那一次按 D149 口径不计入本击 ⇒ 它读到 0 层、声骸技能增伤 +0。"
          + "这张卡是其余七张的**归零基准**（C522 用它算每层的绝对增量 0.04）"
      }, {
        tag: "dzL2",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },     // 声骸施放（伤害类型重击 / 施放类型含声骸）⇒ 第 1 层
          { t: 1.0, chr: "仇远", skill: "q01" },     // 第 2 层（q01 自己那一次）
          { t: 2.0, chr: "仇远", skill: "a02" }      // 收尾（普攻，层数不动）
        ],
        why: "**不同名 ⇒ 叠 1 层（v484）**：z11 与 q01 是两条不同的声骸技能（去重键 `evChr|code` 不同）⇒ z11 给 q01 叠上第 1 层，"
          + "q01 读到 +4%（自己那一次不计入本击）"
      }, {
        tag: "dzSame",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },     // 第 1 层
          { t: 0.8, chr: "仇远", skill: "z11" },     // ★ 同名第二次：**不许再叠**
          { t: 1.0, chr: "仇远", skill: "q01" }      // 仍是 1 层（+4%），与 `dzL2` 的 q01 行**逐位相同**
        ],
        why: "**同名第二次不叠（v484）**：两行都是 `z11`（同一个 code = 同一件声骸）⇒ 原文「同名声骸仅可触发 1 次」⇒ "
          + "层数停在 1。判据 = 本卡 q01 行与 `dzL2` 的 q01 行**逐位相等**（C522 的 `dedup522` 是同一件事的引擎内版本："
          + "把第二行换成 a01 的对照卡，差 0 ⇔ 去重在起作用；丢了去重就是 +0.04）"
      }, {
        tag: "dzL5",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },     // 1
          { t: 0.8, chr: "仇远", skill: "z21" },     // 2
          { t: 1.1, chr: "仇远", skill: "e1" },      // 3
          { t: 1.4, chr: "仇远", skill: "q01" },     // 之前 3 层 ⇒ q01 读到 +12%
          { t: 1.7, chr: "仇远", skill: "q11" }      // ★ 第 5 次声骸施放：读到 4 层（+16%）= **满层上限**，不是 5 层
        ],
        why: "**4 层 + 第 5 次不超上限（v484）**：四条不同名声骸（z11/z21/e1/q01）⇒ q01 读 3 层（+12%）、"
          + "第 5 次的 q11 读 4 层（+16%，顶到上限）；若 `max` 被写成 5 ⇒ q11 会是 +20%（C522 的 `cap522` 钉的就是这一格）"
      }, {
        tag: "dzReset",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },     // 1 层，窗口到 30.5
          { t: 40.0, chr: "仇远", skill: "z11" },    // ★ 窗口早关 ⇒ 记录重置 ⇒ **同名可以再叠**（新窗到 70）
          { t: 41.0, chr: "仇远", skill: "q01" }     // 1 层（+4%）：40 秒那次同名 z11 重新叠上了
        ],
        why: "**效果消失后同名可再叠（v484）**：原文「效果消失时重置同名声骸记录」。z11@0.5 的窗在 30.5 关闭 ⇒ "
          + "40 秒那次同名 z11 必须重新叠一层；C522 用「把 40 秒那行换成 a01」的对照卡取绝对差（须恰 0.04）"
      }, {
        tag: "dzRefresh",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },
          { t: 0.8, chr: "仇远", skill: "z21" },
          { t: 1.1, chr: "仇远", skill: "e1" },
          { t: 1.4, chr: "仇远", skill: "q01" },     // 4 层，窗口到 31.4
          { t: 20.0, chr: "仇远", skill: "q11" },    // ★ 满层时施放声骸技能 ⇒ 刷新持续时间（窗到 50）
          { t: 45.0, chr: "仇远", skill: "q01" }     // 45 秒仍在窗内 ⇒ 读到 4 层（+16%）
        ],
        why: "**4 层时刷新持续时间（v484）**：与 `dzExpire` 逐行相同，只多 20 秒那一次声骸施放 ⇒ "
          + "45 秒那行仍是 4 层；`dzExpire` 没有那次刷新 ⇒ 窗在 31.4 关闭、层数重置 ⇒ 45 秒只有 q01 自己 1 层。"
          + "两张卡的 45 秒行**差恰 +0.12**（C522 的 `refresh522`）"
      }, {
        tag: "dzExpire",
        chains: [0],
        rows: [
          { t: 0.5, chr: "仇远", skill: "z11" },
          { t: 0.8, chr: "仇远", skill: "z21" },
          { t: 1.1, chr: "仇远", skill: "e1" },
          { t: 1.4, chr: "仇远", skill: "q01" },     // 4 层，窗口到 31.4
          { t: 45.0, chr: "仇远", skill: "q01" }     // ★ 中间没有刷新 ⇒ 窗关、层数归零 ⇒ 读到 0 层（+0）
        ],
        why: "`dzRefresh` 的**对照侧**（不刷新版）：用来把「4 层刷新」从「窗口自然延长」里分辨出来 —— "
          + "本卡 45 秒那行必须是 0 层（+0），否则说明 `res.xjzdUntil` 根本没在管过期"
      }, {
        tag: "dzTeam",
        chains: [0],
        extraPanels: ["西格莉卡"],
        rows: [
          { t: 0.3, chr: "仇远", skill: "z11" },     // 穿戴者叠第 1 层
          { t: 0.6, chr: "仇远", skill: "z21" },     // 第 2 层
          { t: 1.0, chr: "西格莉卡", skill: "q01" }  // ★ 队友的声骸类型伤害：读到穿戴者已经叠好的 2 层（她自己那次不计入本击）
        ],
        why: "**队伍型受益面（v484）**：原文主语是「**队伍中角色**声骸技能伤害加成提升 4%」⇒ buff 走 `team:true`；"
          + "而层数账本在**穿戴者**（仇远）的 `st` 上，队友的声骸施放通过 `anyChr` 推进它。"
          + "她穿的是自己的套装（不是 xjtdzl）⇒ 与 `dzLazy` 的差 = 她读到的 2 层 × 4% = +0.08"
          + "（C522 的 `team522` 另用 0 层 / 4 层两档把两端也钉住）"
      }, {
        tag: "dzLazy",
        chains: [0],
        extraPanels: ["西格莉卡"],
        setOverride: { 仇远: "none" },
        rows: [
          { t: 0.3, chr: "仇远", skill: "z11" },
          { t: 0.6, chr: "仇远", skill: "z21" },
          { t: 1.0, chr: "西格莉卡", skill: "q01" }
        ],
        why: "`dzTeam` 的**对照侧**：逐行相同，只把仇远的套装换成 `none`（无套装，p2/p5 = `-`）—— "
          + "**真·完整惰性**（D258）⇒ "
          + "两张卡的差额只剩「队伍中角色声骸技能增伤 4%×层数」这一项"
          + "（★ v489：原来这里用 `sxbazm`，它的 p3 在本批接上后就不再惰性了）"
      }]
    }
  },
  {
    chr: "奥古斯塔",
    why: "抓「C6【怒霆】是额外 2 段 100% 而不是所有重击 +100%」+「以众愿为冕 导电 15%/层（1/2/4 层）」+「延奏全伤害加深 15%」",
    cases: ["z21", "z31", "e31", "r1", "z51"],
    comps: [
      {
        id: "comp/奥古斯塔~赞妮/z13/outro",
        target: "赞妮", targetSkill: "z13", panels: ["奥古斯塔", "赞妮"], chains: { 奥古斯塔: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "奥古斯塔", skill: "延1" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.08, 1.12],
        note: "维度②「吃」：奥古斯塔延1【不屈的战歌】「下一位登场角色全伤害加深 15%/14s」（ags_outro_deep，本轮新补）。实测 ×1.1000"
      },
      {
        id: "comp/奥古斯塔~赞妮/z13/withMate-c4",
        target: "赞妮", targetSkill: "z13", panels: ["奥古斯塔", "赞妮"], chains: { 奥古斯塔: 4, zan: 0 },
        axis: [{ t: 0.5, chr: "奥古斯塔", skill: "变1" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.06, 1.10],
        note: "维度②「吃」：4 链「施放变奏技能·灼金的巡行时，队伍中的角色攻击 +20%/30s」（ch__4_atk_20）；攻击% 被赞妮面板攻击稀释，实测 ×1.0818"
      },
      {
        id: "comp/奥古斯塔~赞妮/z13/withMate-c0",
        target: "赞妮", targetSkill: "z13", panels: ["奥古斯塔", "赞妮"], chains: { 奥古斯塔: 0, zan: 0 },
        axis: [{ t: 0.5, chr: "奥古斯塔", skill: "变1" }, { t: 1, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」：同轴 0 链（ch__4_atk_20 要 chain≥4）→ 赞妮必须一位不变"
      },
      {
        id: "comp/奥古斯塔/z31/c6nuting",
        target: "奥古斯塔", targetSkill: "z31", panels: ["奥古斯塔"], chains: { 奥古斯塔: 6 },
        axis: [{ t: 1, chr: "奥古斯塔", skill: "z31" }],
        soloAxis: [{ t: 1, chr: "奥古斯塔", skill: "z31" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "对照组（同轴同链）——C6【怒霆】的那 2 段是**追加命中**，不在 z31 这一行里，所以本行必须一位不变；" +
          "追加行由 C229 断言（z21 在 6 链多 1 行 times=2 倍率 100）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z21", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 6,
      rows: [
        { t: 0.5, chr: "奥古斯塔", skill: "变1" },
        { t: 1.0, chr: "奥古斯塔", skill: "z21" },
        { t: 2.0, chr: "奥古斯塔", skill: "z31" },
        { t: 3.0, chr: "奥古斯塔", skill: "r1" }
      ],
      // ★ v460（26 号 §4.63 D220）：**`rule.icd` 在普通 pre 档静默失效**的成对鉴别卡。
      //   缺口：`Mech.pre` 此前没有 icd 分支（只有 preAny / beforeHit / settle / after / afterEffects / enter 认它），
      //   而 `DATA_STATES.奥古斯塔.rules[5]`（C6「施放重击·烁雷·旋切/升拳时可以获得 2 层【以众愿为冕】，
      //   每 1 秒仅可通过于耀光中刻名的效果获得 2 层」）写的正是 `icd:1` —— 补分支前它是**静默失效**的。
      //   ⚠ 上面那条官方轴**测不出这个缺口**：z21(t=1) → z31(t=2) 间隔**恰好 1.0 秒**，卡在 `(t-last) < 1`
      //   的边界外（1.0 < 1.0 为假）⇒ 补与不补数字逐位相同（D209/D215：卡网 0 数字差 ≠ 机制没问题）。
      //   这两条 extra 是**成对**的，把 ICD 的两态各钉一张卡（链 6 = C6 条款生效的档）：
      //     · crownIcd   —— 间隔 0.5 秒：z21 得 2 层、z31 **必须被挡**（以众愿为冕停在 3 层 = 导电 +45%）
      //     · crownReset —— 间隔 1.5 秒：z31 **必须吃到**（到 4 层满 = 导电 +60%）
      //   两卡差 = 恰好 1 层（elem +15% / C1 爆伤 +15% / C2 暴击 +20%）；补分支前两卡数字会一样大。
      extra: [
        {
          tag: "crownIcd",
          chains: [6],
          rows: [{ t: 0.5, chr: "奥古斯塔", skill: "变1" }, { t: 1.0, chr: "奥古斯塔", skill: "z21" },
                 { t: 1.5, chr: "奥古斯塔", skill: "z31" }, { t: 3.0, chr: "奥古斯塔", skill: "r1" }],
          why: "【以众愿为冕】6 链获取 ICD · **冷却内**半：变1(t=0.5) +1 层、z21(t=1.0) +2 层 → 3 层；"
            + "z31(t=1.5) 距 z21 只隔 0.5 秒 ⇒ C6 的 `icd:1` 必须挡住（停在 3 层）。**观测量是最后那一击 r1**"
            + "（层数 buff 由 `stackStep` 在**每个事件之前**重写 ⇒ 同一击的 gain 不会改善自己那一刀，"
            + "必须再打一击才看得见 —— 第一版只写到 z31，两张卡给出同一个数 200527，就是踩了这个坑）。"
            + "与 crownReset 成对。"
        },
        {
          tag: "crownReset",
          chains: [6],
          rows: [{ t: 0.5, chr: "奥古斯塔", skill: "变1" }, { t: 1.0, chr: "奥古斯塔", skill: "z21" },
                 { t: 2.5, chr: "奥古斯塔", skill: "z31" }, { t: 4.0, chr: "奥古斯塔", skill: "r1" }],
          why: "【以众愿为冕】6 链获取 ICD · **到期吃满**半：z31 挪到 t=2.5（距 z21 1.5 秒 > 1 秒）⇒ 再得 2 层、"
            + "封顶 4 层（导电 +60%）⇒ r1 比 crownIcd 多 1 层。与 crownIcd 成对 ⇒ 摘掉 icd 分支时"
            + "只有 crownIcd 的 r1 会变，crownReset 逐位不动。"
        }
      ]
    }
  },
  {
    chr: "尤诺",
    why: "抓「C3 的 65% 加深覆盖越限的弦引/月弓闪避反击（本轮补的 6 条 onlySkills）」+「6 链至臻的完满 +1600% 倍率」+「2 链苍白死光 10 层 +40%」",
    cases: ["a11", "a13", "r31", "e4", "r41"],
    comps: [
      {
        id: "comp/尤诺/a11/afterSelf-pledge",
        target: "尤诺", targetSkill: "a11", panels: ["尤诺"], chains: { 尤诺: 3 },
        // ★ dmg-g5-readers（2026-12-12）：开 5 层祝颂的触发从 `r11`（告终的喧响）换成 `变1`（变奏技能）——
        //   r11 自本批起会**同时打开月相流转窗** ⇒ 吃侧 a11 会多吃 C3 的 65% 加深（不再是「只差祝颂」）。
        //   变1 只满足规则 ①（`stype:"变奏"` ⇒ 祝颂 max(·,5)），不开月相，对照回到单变量。
        axis: [{ t: 0.5, chr: "尤诺", skill: "变1" }, { t: 1, chr: "尤诺", skill: "a11" }],
        soloAxis: [{ t: 1, chr: "尤诺", skill: "a11" }],
        expectRange: [1.19, 1.21],
        note: "维度③（**注意口径**）：这条比的是【苍白死光的祝颂】层数（yn_c1_deep = 0.04×层），不是 C3 ——"
          + " C3 的 65% 自 dmg-g5-readers 起是**月相流转窗**内的真窗 buff（`yn_moon_deep`），本轴的吃侧不含月相（用 变1 开祝颂）⇒ 两边都不吃 C3。"
          + "期望由原文推导：5 层 × 4% = +20% 全伤加深 ⇒ 比值 = (1+0.20)/1 = **1.20**（区间 [1.19,1.21] 只留浮点余量）。"
          + "★ 旧口径（C3 dur:999 常驻时）是 (1+0.65+0.20)/(1+0.65) = 1.1212 —— 那个数已随「C3 改真窗」作废。"
      },
      {
        id: "comp/尤诺/r31/afterSelf-pledge",
        target: "尤诺", targetSkill: "r31", panels: ["尤诺"], chains: { 尤诺: 3 },
        axis: [
          { t: 0.5, chr: "尤诺", skill: "变1" }, { t: 1.0, chr: "尤诺", skill: "e2" },
          { t: 1.5, chr: "尤诺", skill: "r31" }
        ],
        soloAxis: [{ t: 1.5, chr: "尤诺", skill: "r31" }],
        // ★ v422 批 5-1：区间与 note 对齐 **v417 的实测结论**（当时只改了 cards/尤诺.json、没改生成器 →
        //   任何人重跑 baseline-gen 都会把它退回 [1.10,1.14] 并丢掉 v417 的归因，本次重生成就踩到了）。
        //   现行值：吃/不吃 = 1.1642（护盾事件让「荣斗铸锋之冠」叠 1 层 → r31 7,010.493 → 7,230.144）。
        // ★ dmg-g5-readers（2026-12-12）：C3 改月相真窗后，本轴的比值 = 祝颂 1.20 × 护盾 1.03838 = **1.2461**
        //   （护盾因子 1.03838 = 旧 1.1642 / 1.1212，v417 已登记；区间 [1.235,1.255] 由这两个推导值给出）。
        expectRange: [1.235, 1.255],
        note: "维度③：同口径（苍白死光 5 层 = +20% deep）。"
          + "本轮对 C3 的改动是 onlySkills 补齐（越限的弦引 r31 / 强化月弓 a21~a23 / 月弓闪避反击 s21 / e3），"
          + "由 C230 逐条断言，不由本卡比值证明。"
          + "★ v417 迁移批 4-3：技能护盾收敛到 DATA_SHIELD_GRANT 后，e2（重击·流变）按原文固有【盈昇】开始给护盾 → "
          + "本轴穿荣斗铸锋之冠，护盾事件叠 1 层（攻击+6%/爆伤+4%），护盾因子 ×1.03838"
          + "（单技能归因：r31 7,010.493 → 7,230.144，×1.0313 为叠 1 层后的净值）。"
          + "★ dmg-g5-readers（2026-12-12）：C3 改月相真窗后两侧都不吃 65% ⇒ 比值 = 祝颂 1.20 × 护盾 1.03838 = **1.2461**，"
          + "区间 [1.235,1.255] 由这两个推导值给出（旧 [1.15,1.18] 是「两侧同吃 65%」口径，已作废）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r31", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r31", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r31", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r31", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r31", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "尤诺", skill: "r11" },
        { t: 1.0, chr: "尤诺", skill: "a11" },
        { t: 2.0, chr: "尤诺", skill: "r31" },
        { t: 3.0, chr: "尤诺", skill: "e4" }
      ]
    }
  },
  // ==========================================================================
  //  B5（v375）· 2.3~2.5 段五人：夏空 / 卡提希娅 / 露帕 / 弗洛洛 / 卜灵
  //  ★ 口径：这一批的卡**全部 pending**（首版，等人工核），数字来自当前 HEAD 的实现
  // ==========================================================================
  {
    chr: "夏空",
    why: "抓「延奏·和声引风：风蚀效应伤害加深 100%（只加深效应、不加深直接伤害）」+「音律独奏：全队气动 +24%（只由普攻第 4 段触发）」" +
      "+「固有·黎那汐塔之风：四拍重奏 +30%」+「6 链：进入音律独奏时 220% 追加（触发点是 a4，不是 r01）」",
    cases: ["z21", "r01", "r11", "e1", "a4"],
    comps: [
      {
        id: "comp/夏空~卡提希娅/a01/yinlv",
        target: "卡提希娅", targetSkill: "a01", panels: ["夏空", "卡提希娅"], chains: { 夏空: 0, 卡提希娅: 0 },
        axis: [{ t: 0.5, chr: "夏空", skill: "a4" }, { t: 1, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 0.6, chr: "卡提希娅", skill: "变01" }, { t: 1, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.20, 1.23],
        note: "维度②「吃」：两件事叠在一起 —— ①夏空 a4 进入音律独奏 → 全队气动 +24%（xk_yinlv_elem，team）；" +
          "②a4 给目标附加【风蚀效应】→ 夏空自己的套装【流云逝尽之空】5 件套「为敌人添加风蚀时，队伍中角色气动 +15%，自身再 +15%」。" +
          "两项同乘区（气动增伤）合计 +39% → 比值 = (E+0.39)/E，E = 卡提希娅标准面板既有气动增伤（≈1.22）→ 1.32" +
          "★ v462（M3b）改口：卡提希娅固有【以风刻痕留蚀】接线后，夏空 a4 附加的那 1 层【风蚀效应】也会给她 +30% 增伤" +
          "（吃/中侧多这一份、与夏空无关）。**对照侧补上她自己的前置 变01**（2 层风蚀）⇒ 两侧都在「3 层以下 = +30%」同档，" +
          "比值只剩夏空的贡献：`(1.22 + 0.39 + 0.30) / (1.22 + 0.30) = 1.91 / 1.52 = 1.2566` → 区间按 ±1% 取 [1.24, 1.27]。" +
          "（1.22 由 `comp/露帕~卡提希娅/a01/hunt` 实测反解：1.52/1.22 = 1.245901566 逐位吻合）" +
          "★ v464（M3d）再改口：`ydrgzl` p5 接线后**两侧都穿这套、两侧都有风蚀**（吃侧来自夏空 a4、对照侧来自她自己的 变01）⇒ 分子分母各 +0.30、暴击 +0.10 也在两侧同时生效（约掉）。推导 = `(1.22 + 0.39 + 0.30 + 0.30) / (1.22 + 0.30 + 0.30) = 2.21 / 1.82 = 1.214286`（实测 1.214285528 逐位吻合 —— 暴击项两侧相同 ⇒ 比值不含暴击因子）→ 区间按 ±1% 取 [1.20, 1.23]"
      },
      {
        id: "comp/夏空~卡提希娅/a01/fsdeep-nohit",
        target: "卡提希娅", targetSkill: "a01", panels: ["夏空", "卡提希娅"], chains: { 夏空: 0, 卡提希娅: 0 },
        axis: [{ t: 0.5, chr: "夏空", skill: "延1" }, { t: 1, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "维度②「不吃」对照组：夏空延1 的【和声引风】是 `effectdeep + 风蚀效应`（只加深风蚀效应的伤害），" +
          "对**直接伤害**必须一位不变。这条卡专门防「effectdeep 误伤普通伤害」这类越界。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z21", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.5, chr: "夏空", skill: "变1" },
        { t: 1.0, chr: "夏空", skill: "e1" },
        { t: 2.0, chr: "夏空", skill: "z21" },
        { t: 3.0, chr: "夏空", skill: "r01" },
        { t: 4.0, chr: "夏空", skill: "a4" }
      ]
    }
  },
  {
    chr: "卡提希娅",
    why: "抓「风蚀效应来源 8 条（a04+1 / e01+2 / 变01+2 / C3 四条 +2 / C6 的 r1 附加至上限）」" +
      "+「6 链的 40% 易伤是**形态门**：只有芙露德莉斯形态的 16 条技能吃」+「6 链满层再附加 → 立即结算一次」",
    cases: ["a11", "z21", "e01", "变01", "r1"],
    comps: [
      {
        id: "comp/夏空~卡提希娅/a11/yinlv-c6",
        target: "卡提希娅", targetSkill: "a11", panels: ["夏空", "卡提希娅"], chains: { 夏空: 0, 卡提希娅: 6 },
        axis: [{ t: 0.5, chr: "夏空", skill: "a4" }, { t: 1, chr: "卡提希娅", skill: "a11" }],
        soloAxis: [{ t: 1, chr: "卡提希娅", skill: "a11" }],
        expectRange: [2.09, 2.13],
        note: "维度②「吃」（三层叠）：①夏空音律独奏 气动 +24%；②夏空套装 5 件（a4 附加风蚀 → 全队气动 +15%）；" +
          "③卡提希娅 C4「队友附加效应后全队全属性 +20%」（夏空 a4 附加风蚀触发；solo 轴上无人附加 → 不触发）。合计 +59% 同乘区 → ≈1.48。" +
          "★ 6 链的 40% 易伤在两张卡里都生效（dur 999 常驻）→ 不进比值；「易伤只给芙露德莉斯形态」由 C232 逐条断言" +
          "★ v462（M3b）改口：本卡是 **6 链条**，所以三层叠真的成立（+24+15+20 = +59%，与旧文案一致）；" +
          "而固有【以风刻痕留蚀】又给吃/中侧 +0.30（夏空 a4 附加的 1 层风蚀）。**这条没法镜像对照侧**" +
          "（把夏空 a4 搬进 solo 就等于把处理组搬过去），所以按实测重算区间：" +
          "`(1.22 + 0.59 + 0.30) / 1.22 = 2.11 / 1.22 = 1.729508`（实测 1.729508271 逐位吻合）→ 区间 ±1% 取 [1.72, 1.74]" +
          "★ v464（M3d）再改口：`ydrgzl`（愿戴荣光之旅 p5「攻击命中存在风蚀的敌人时 暴击+10%、气动+30%/10s」）接线后**只有「吃」侧**有风蚀 ⇒ 吃侧再 +0.30 气动（1.22+0.59+0.30 → 2.41）与 +0.10 暴击。推导 = `(2.41 / 1.22) × 暴击期望比 1.0663 = 1.975410 × 1.0663 = 2.1064`（暴击期望比反解 cdm 1.1446：`(1+(0.649+0.10)×1.1446)/(1+0.649×1.1446)`；实测 2.106324722 / 1.975410 = 1.066275 逐位吻合）→ 区间 ±1% 取 [2.09, 2.13]"
      },
      {
        id: "comp/卡提希娅/a11/fsLayers",
        target: "卡提希娅", targetSkill: "a11", panels: ["卡提希娅"], chains: { 卡提希娅: 6 },
        axis: [
          { t: 0.2, chr: "卡提希娅", skill: "a04" }, { t: 0.5, chr: "卡提希娅", skill: "e01" },
          { t: 0.8, chr: "卡提希娅", skill: "变01" }, { t: 1.2, chr: "卡提希娅", skill: "r1" },
          { t: 1.6, chr: "卡提希娅", skill: "a11" }
        ],
        soloAxis: [{ t: 1.6, chr: "卡提希娅", skill: "a11" }],
        expectRange: [2.01, 2.05],
        note: "维度③（自身前后·链上窗口）：前置 a04/e01/变01/r1 会同时触发几件事 —— ①C4「队友附加效应后全队全属性 +20%」" +
          "②套装【流云逝尽之空】5 件（为敌人添加风蚀 → 全队气动 +15%、自身再 +15%）③6 链「满层再附加 → 立即结算」。★ 要点：" +
          "**风蚀层数（异常效应）本身不进直接伤害**，比值上限由 ①② 决定（≈1.16）；若有人把层数错算成增伤，比值会跳到 1.4 以上。" +
          "层数与结算本身由 C233 逐条断言" +
          "★ v462（M3b）**上面这句「层数不进直接伤害」已作废、本条按新口径重算**：现在 ①② 照旧 +0.20（旧比值 1.1639 = 1.42/1.22 反解），" +
          "而固有【以风刻痕留蚀】把 4 条前置攒到的满层风蚀真的接进了 dmg 桶（+0.60）⇒ " +
          "`(1.22 + 0.20 + 0.60) / 1.22 = 2.02 / 1.22 = 1.655738`（实测 1.655737677 逐位吻合）→ 区间 ±1% 取 [1.65, 1.67]。" +
          "**判别力没丢、反而更强**：把分档写错（例如按「与 30% 取大」= +0.30）比值会掉到 ≈1.42、落到区间外 ⇒ 判红" +
          "★ v464（M3d）再改口：`ydrgzl` p5 接线后「吃」侧（有风蚀）再 +0.30 气动 +0.10 暴击，「中」侧无风蚀 ⇒ 推导 = `(2.32 / 1.22) × 暴击期望比 1.0663 = 1.901639 × 1.0663 = 2.0275`（实测 2.027665 / 1.901639 = 1.066294 逐位吻合）→ 区间 ±1% 取 [2.01, 2.05]"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a11", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 6,
      rows: [
        { t: 0.3, chr: "卡提希娅", skill: "变01" },
        { t: 0.8, chr: "卡提希娅", skill: "a04" },
        { t: 1.2, chr: "卡提希娅", skill: "e01" },
        { t: 2.0, chr: "卡提希娅", skill: "r1" },
        { t: 3.0, chr: "卡提希娅", skill: "a11" }
      ],
      // ★ v462（M3b）：固有【以风刻痕留蚀】的**层数分档成对轴**
      //   why 要这两张：官方那条轴跑完 `targetState.风蚀效应.stacks = 6` ⇒ 只覆盖「6 层 = +60%」这一态；
      //   「1~3 层 = +30%」与「4~6 层 = 30%+10%×(n−3)」两档在现有 1,018 张卡上一位都看不见（D209）。
      //   同时这张 4 层卡把 112 号 §1.13 的**残留两可**暴露出来：
      //     「每层」取 `n−3`（本批实现，4 层 = 0.40）还是取 `n`（并封顶 3 层，4 层 = 0.60）。
      //   行序：先打一发不带附加的 a01 当基线 → 攒层 → **最后一行才是观测量**（D215：触发点排在观测点之前，
      //   否则窗口从未开；这里层数不是窗口，但「同一击的附加不改善自己这一刀」同理 ⇒ 观测行必须另起一击）。
      extra: [
        {
          tag: "feng1", chains: [6],
          rows: [
            { t: 0.3, chr: "卡提希娅", skill: "a01" },
            { t: 0.8, chr: "卡提希娅", skill: "e01" },
            { t: 1.5, chr: "卡提希娅", skill: "a01" }
          ],
          why: "【以风刻痕留蚀】「1~3 层」档 —— e01 给目标附加 2 层【风蚀效应】，末行 a01 在 **2 层**下结算 ⇒ 增伤区只该 +30%"
            + "（4~6 层那两档落不到这条轴上）。与 feng4 成对：两张卡只差「层数」，观测行伤害差 = 分档差值本身"
        },
        {
          tag: "feng4", chains: [6],
          rows: [
            { t: 0.3, chr: "卡提希娅", skill: "a01" },
            { t: 0.8, chr: "卡提希娅", skill: "e01" },
            { t: 1.3, chr: "卡提希娅", skill: "e31" },
            { t: 2.0, chr: "卡提希娅", skill: "a01" }
          ],
          why: "【以风刻痕留蚀】「3 层以上」档的**边界**（4 层）—— e01 + e31 各附加 2 层，末行 a01 在 **4 层**下结算。"
            + "★ 这一张专门暴露 112 号 §1.13 的残留两可：「每层」按 `n−3` = +40%（本批实现）、按 `n` 并封顶 3 层 = +60% —— "
            + "两者在 6 层上同值（+60%），只有 4 层这一档分得开（改口径 ⇒ 本卡判红）"
        },
        {
          // ★ dmg-r5-reader-cards（2026-12-12）：**【神权之意】×【显化】的风蚀加深 50%** 的鉴别卡
          // ------------------------------------------------------------
          //  原文（1409.json skill[3] 听骑士从心祈愿）：「当【芙露德莉斯】拥有【神权之意】和【显化】状态时…
          //    目标【风蚀效应】触发的间隔减少50%，**并使目标受到的【风蚀效应】伤害加深50%**。」
          //  why 要这一张：dmg-r5-readers 把这条读者接进了 `stack.sqxh.buff`（effectdeep/风蚀效应/0.50），
          //    但**库里一张卡都看不见** —— 卡网的卡提希娅轴 `ktyXhAt` 全是默认 -1（不建模显化），
          //    且没有一条轴同时持有【神权之意】（空12 回收两把剑才给）⇒ 这条读者在卡网上结构性 0 观测（D205/D209）。
          //  行序（D215：触发点排在观测点之前）：
          //    e01（附 2 层风蚀 + 人权剑之影）→ a04（神权剑之影，凑够 2 把）→ 空12（回收 2 把 ⇒【神权之意】）
          //    → 3.6 / 6.6 / 9.6（显化窗 0.2+12=12.2 内 ⇒ 每跳 ×1.5）→ 12.6（**窗外** ⇒ ×1.0）
          //  鉴别力：摘掉 `stack.sqxh.buff` 或把 per 从 0.50 改成别的 ⇒ 前三跳同比变；把 `t <= 显化Until` 摘掉 ⇒
          //    12.6 那一跳变成 ×1.5（本条靠**窗末那一跳**分辨「到期没摘干净」，靠前三跳分辨「有没有这 50%」）。
          //  观测值：三跳 5450.790（无窗 3633.860，= ×1.5）、窗末跳 3633.860（= ×1.0）。
          tag: "fzDeep", chains: [6],
          axisIn: { ktyXhAt: 0.2 },
          rows: [
            { t: 0.5, chr: "卡提希娅", skill: "e01" },   // 附 2 层风蚀 + 人权剑之影
            { t: 1.0, chr: "卡提希娅", skill: "a04" },   // 神权剑之影（第 2 把）
            { t: 1.5, chr: "卡提希娅", skill: "空12" },  // 回收 2 把 ⇒【神权之意】
            { t: 3.6, chr: "卡提希娅", skill: "a01" },   // 风蚀第 1 跳（窗内）
            { t: 6.6, chr: "卡提希娅", skill: "a01" },   // 第 2 跳（窗内）
            { t: 9.6, chr: "卡提希娅", skill: "a01" },   // 第 3 跳（窗内）
            { t: 12.6, chr: "卡提希娅", skill: "a01" }   // 第 4 跳（**窗外**：显化 12.2 已结束 ⇒ 应为 ×1.0）
          ],
          why: "【神权之意】×【显化】⇒「目标受到的风蚀效应伤害加深 50%」的**唯一观测轴**："
            + "e01 附风蚀、a04 补第 2 把剑、空12 回收两把拿到【神权之意】，`axisIn.ktyXhAt=0.2` 让【显化】0.2→12.2 开窗。"
            + "前三跳（3.6/6.6/9.6）在窗内 ⇒ 每跳 ×1.5（5450.790 vs 无窗 3633.860）；"
            + "12.6 那一跳在窗外（且【显化】结束时【神权之意】已被移除）⇒ ×1.0 —— **同一张卡里同时钉住「有」与「到期」两端**。"
            + "★ 受益者是目标侧（team 口径）：本卡由卡提希娅自己挂的风蚀验；跨角色（夏空挂风蚀）那一路由 C824 ③ 断言"
        }
      ]
    }
  },
  {
    chr: "露帕",
    why: "抓「追猎：攻击 +6%（变奏强化每次 +6%，额外上限 18% → 合计 24%）」+「荣光：无视热熔抗 3%+3%/人（上限 9%）+3 名热熔再 +6%，" +
      "C3 换成固定 15%」+「延1：下一位登场角色热熔加深 20% / 普攻加深 25%，14 秒」",
    cases: ["r21", "e22", "r01", "a01", "e11"],
    comps: [
      {
        id: "comp/露帕~卡提希娅/a01/hunt",
        target: "卡提希娅", targetSkill: "a01", panels: ["露帕", "卡提希娅"], chains: { 露帕: 0, 卡提希娅: 0 },
        axis: [
          { t: 0.3, chr: "露帕", skill: "r01" }, { t: 0.6, chr: "卡提希娅", skill: "变01" },
          { t: 1.0, chr: "卡提希娅", skill: "a01" }
        ],
        soloAxis: [{ t: 0.6, chr: "卡提希娅", skill: "变01" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②（v376 口径变更）：露帕 r01 开追猎 → 全队**攻击 +6%**（这次变奏把追猎强化到 +12%），" +
          "但 **卡提希娅从 v376 起是生命倍率角色**（30 条技能 scale:\"life\"）→ 攻击% 与固定攻击都不进乘区 → 对她是零收益，比值精确 ×1。" +
          "★ 这张卡因此从「吃」变成**护栏**：守「生命倍率角色不会把攻击% 错吃进去」；追猎真的给队友的证据由 C236 与露帕自己的卡负责。" +
          "荣光「无视 3% 热熔抗」对气动目标无效、追猎的「热熔伤害 +10%」也不吃 → 整条轴确实一位不动" +
          "★ v462（M3b）：**对照侧补上同样的自身前置** `变01`（原先只有吃/中侧有）—— 卡提希娅固有【以风刻痕留蚀】接线后，" +
          "观测轴里她自己的 变01 会给目标附加 2 层【风蚀效应】⇒ a01 多吃 +30%（dmg 桶 1.22→1.52），" +
          "这是**她自己的机制**、与露帕无关。镜像到对照侧后比值回到精确 ×1（先例 = v429 `comp/长离/z21/焰羽过期` " +
          "「对照组补同样 4 层离火去混杂」）。**没有放宽期望值**：仍是 expectExact 1"
      },
      {
        id: "comp/露帕~卡提希娅/a01/hunt-c3",
        target: "卡提希娅", targetSkill: "a01", panels: ["露帕", "卡提希娅"], chains: { 露帕: 3, 卡提希娅: 0 },
        axis: [
          { t: 0.3, chr: "露帕", skill: "r01" }, { t: 0.6, chr: "卡提希娅", skill: "变01" },
          { t: 1.0, chr: "卡提希娅", skill: "a01" }
        ],
        soloAxis: [{ t: 0.6, chr: "卡提希娅", skill: "变01" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②（链门对照，轴与 C0 那条逐行相同，只差链数）：3 链把荣光换成「无视 15% 热熔抗」（lupa_c3_res）" +
          "+ 追猎的热熔额外 +10% 免「3 名热熔」条件，但卡提希娅是气动 → 抗性/热熔都不生效；" +
          "加上 v376 起她按生命倍率（攻击% 不进乘区）→ 两条卡比值都精确 ×1，验证「链数变化也不该动她一个数」" +
          "★ v462（M3b）：对照侧同样补 `变01`（去【以风刻痕留蚀】的混杂，理由见 hunt 那条）"
      },
      {
        id: "comp/露帕~卡提希娅/a01/outro",
        target: "卡提希娅", targetSkill: "a01", panels: ["露帕", "卡提希娅"], chains: { 露帕: 0, 卡提希娅: 0 },
        axis: [{ t: 0.3, chr: "露帕", skill: "延1" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.19, 1.23],
        note: "维度②「下一位登场角色」：露帕延1 = 热熔加深 20%（卡提希娅气动 → 不吃）+ 普攻加深 25%（a01 是普攻 → 吃）" +
          "→ 比值 = (1+0.25+y)/(1+y)，y = 卡提希娅标准面板既有普攻加深（≈0.20）→ 1.208"
      },
      // ★ v470（M3e）：奔狼燎原之焰 5 件套「施放共鸣解放时，队伍中角色热熔伤害提升15%，自身共鸣解放伤害提升20%，持续35秒」
      //   ★ 为什么用 `r21` 当开窗技能而不是 `r01`：r01 会同时开她自己的【追猎】/【荣光】（`lp_hunt_*` 走 `when.skill:"r01"`），
      //     那两条是 team:true 的**既有**队伍增益 ⇒ 会把本套的 15% 混杂进去。r21 的 type=共鸣解放、cast=变奏
      //     ⇒ 开本套的窗、不开追猎（追猎只认 `skill:"r01"`）。
      //   ★ 对照侧**必须也让露帕出手**（`e22`）：第一版把对照侧写成「只有嘉贝莉娜的 a21」，实测比值 1.1395 而不是 ×1 ——
      //     差的是 `wp:露帕:1`（她的专武「焰痕」谐振是 team 向、要她**在轴里**才发）⇒ 那是**武器**的既有效果，不是本套。
      //     现在两侧都有露帕（只差「共鸣解放 vs 共鸣技能」），差异就只剩 `bllyzy_p5a`。
      {
        id: "comp/露帕~嘉贝莉娜/a21/blWin",
        target: "嘉贝莉娜", targetSkill: "a21", panels: ["露帕", "嘉贝莉娜"], chains: { 露帕: 0, 嘉贝莉娜: 0 },
        axis: [{ t: 0.3, chr: "露帕", skill: "r21" }, { t: 1.0, chr: "嘉贝莉娜", skill: "a21" }],
        soloAxis: [{ t: 0.3, chr: "露帕", skill: "e22" }, { t: 1.0, chr: "嘉贝莉娜", skill: "a21" }],
        expectRange: [1.044, 1.109],
        note: "维度②「吃/不吃」成对：吃侧 = 露帕施放**共鸣解放**（r21）→ 队伍中角色热熔 +15%/35s ⇒ 队友嘉贝莉娜的 a21（热熔）吃到；" +
          "对照侧 = 露帕施放**共鸣技能**（e22）→ 窗不开。比值 = (1.96+0.15)/1.96 = 1.076531（1.96 = 嘉贝莉娜标准面板既有增伤桶，" +
          "由 `targetDmg/soloDmg` 反解；实测 1.076536 与算术**逐位**吻合）⇒ 区间按 ±3% 取 [1.044, 1.109]。"
      },
      // ★ v472（套装条目通用化 · **白吃反向卡**）：队里有人穿、**受益者没穿 ⇒ 一条都不给**（D243/D209 成对）
      //   安可穿【熔山裂谷】(她的官方 spec)、在 t=0.3 施放 e01（共鸣技能）—— v465 那种「队里有人穿就开窗」的
      //   旧写法下，露帕（同为热熔、在窗内打 z11）会**白吃** 30%；通用化后：触发遍 `wear:true` 只认施放者本人
      //   （安可的窗是 `rslg_p5_安可`）、命中遍 `selfSetOnly()` 再挡一道（露帕穿的是 clqz）⇒ 必须精确 ×1。
      //   露帕这边用 `setOverride` 换 `clqz`（同为「热熔伤害提升10%」的 2 件套、p5 要聚爆/震谐 ⇒ 惰性），
      //   与 bllyzy 只差 5 件套这一项；**鉴别点是绝对值**（比值两态都是 ×1，见 D243）。
      {
        id: "comp/露帕~安可/z11/mateWearsMeNot",
        target: "露帕", targetSkill: "z11", panels: ["露帕", "安可"], chains: { 露帕: 0, 安可: 0 },
        setOverride: { 露帕: "clqz" },
        axis: [{ t: 0.3, chr: "安可", skill: "e01" }, { t: 1.0, chr: "露帕", skill: "z11" }],
        soloAxis: [{ t: 1.0, chr: "露帕", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v472 反向卡（D209 成对）：安可穿【熔山裂谷】并施放**共鸣技能**（e01）—— 旧写法（`chr:\"*\"` 的"
          + "「队里有人穿」语义）会让露帕白吃那 30% 热熔；通用化后 `wear:true` 只认「施放者本人穿」，`selfSetOnly()`"
          + "在命中遍再挡非穿戴者 ⇒ 露帕（被 `setOverride` 换成 `clqz`）的 z11 必须**一位不变**（吃/中侧绝对伤害 = 对照侧、比值精确 ×1）。"
          + "★ 与 `rotation/露帕@c0.rlWear`（露帕自己穿 rslg → +13.08%）成对：同一技能、同一面板，只差「谁穿这套」。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r21", label: "无视防御 +10%" }   // v375：`res` 注入卡没有公式（formulaValue=null）→ 与其它角色统一用 def
    ],
    rotation: {
      chain: 0,
      rows: [
        { t: 0.4, chr: "露帕", skill: "变1" },
        { t: 0.8, chr: "露帕", skill: "e22" },
        { t: 1.5, chr: "露帕", skill: "r01" },
        { t: 2.5, chr: "露帕", skill: "r21" },
        { t: 3.5, chr: "露帕", skill: "延1" }
      ],
      // ★ v470（M3e）：奔狼燎原之焰 5 件套的**套装门**成对轴 —— 行与官方轴逐行相同，只把套装换成 `clqz`
      //   （长路启航之星：同为「热熔伤害提升10%」的 2 件套；它的 5 件套要「为敌人添加【聚爆效应】或【震谐·偏移】」，
      //   露帕做不到 ⇒ 惰性）⇒ `bllyzy_p5a`（全队热熔 +15%）与 `bllyzy_p5b`（自身共鸣解放 +20%）一条都不该出现。
      //   ★ v472 改口（替代套装 `rslg` → `clqz`）：`rslg` 已**通用化**成 `chr:"*"+wear:true` 一条 ⇒ 它不再是
      //     「一条都不给」的惰性对照：本轴第 2 行 `e22` 正是**共鸣技能**，会给穿 rslg 的露帕开 30% 热熔窗
      //     （实测 cum 155,526 → **175,868**（+13.08%，只有 e22 那一行变））。换成 `clqz`（p5 要聚爆/震谐，
      //     露帕做不到）后回到**完整惰性**（D258 判据 = 整轴累计必须等于改前绝对值 155,525.708）。
      extra: [{
        chains: [0], tag: "blOff", setOverride: { "露帕": "clqz" },
        why: "**套装门**成对轴（v470；v472 换惰性替代套装）：只换套装 id，5 槽/副词条/武器/链数/轴行一位不动 ⇒ r01 与 r21 都**不再**吃"
          + "「队伍中角色热熔 +15%」与「自身共鸣解放伤害 +20%」（鉴别点 = 绝对值：r01/r21 两行 dmg 与 cum）"
          + "；★ v472：替代套装由 `rslg`（已通用化、e22 会开窗）改为 `clqz`（p5 需聚爆/震谐 ⇒ 露帕惰性）",
        rows: [
          { t: 0.4, skill: "变1" },
          { t: 0.8, skill: "e22" },
          { t: 1.5, skill: "r01" },
          { t: 2.5, skill: "r21" },
          { t: 3.5, skill: "延1" }
        ]
      },
      // ★ v472（套装条目通用化 · 收益证明）：**名单外的角色穿上这套 ⇒ 必须吃到**
      //   露帕不在 v471 的 `rslg_p5_安可/炽霞/长离` 名单里 ⇒ 复制写法下她穿 rslg **一条都不给**；
      //   通用化（`chr:"*"+wear:true` + id 模板）之后 `rslg_p5_露帕` 照样实例化 ⇒ 吃到 30% 热熔。
      //   行与官方轴逐行相同、只把套装换成 rslg（5 槽/副词条/武器/链数一位不动）⇒ 与 blOff 那张成对：
      //     穿 rslg = 175,868（+13.08%）｜穿 clqz（惰性）= 155,526 ⇒ **差的就是这一条 5 件套**（D243 用绝对值）。
      {
        chains: [0], tag: "rlWear", setOverride: { "露帕": "rslg" },
        why: "**通用化收益**卡（v472）：露帕**不在**逐穿戴者名单里，只靠 `wear:true` + id 模板 `{chr}` 就吃到"
          + "【熔山裂谷】5 件套（e22 是共鸣技能 → 后 15 秒内热熔 +30%，r01/r21/延1 三行都变）"
          + " ⇒ 与 `blOff`（穿 clqz，一条都不给）成对，鉴别点 = 整轴绝对值",
        rows: [
          { t: 0.4, skill: "变1" },
          { t: 0.8, skill: "e22" },
          { t: 1.5, skill: "r01" },
          { t: 2.5, skill: "r21" },
          { t: 3.5, skill: "延1" }
        ]
      }]
    }
  },
  {
    chr: "弗洛洛",
    why: "抓「余响：进入战斗 10 层 / 上限 24 / 每层 82.55% 只进谱曲终末（a11）」+「八重奏：每层爆伤 +2.5%、溢出每层 +1%」" +
      "+「C3 声骸技能 +80%」+「C4：施放声骸技能 → 全队全属性 +20%」（这份卡是 44 号报告 §2 逐位等价证据的落点）",
    cases: ["a11", "a33", "a21", "e31", "r1"],
    comps: [
      {
        id: "comp/弗洛洛/a11/ysGain",
        target: "弗洛洛", targetSkill: "a11", panels: ["弗洛洛"], chains: { 弗洛洛: 0 },
        // ★ v597（parallel/ab · C664）改轴：原来用 a33/a34/a35 三次**手写**强化攻击把余响 10 → 13 层，
        //   而原文的前置是「**弗洛洛不为队伍中登场角色**」——她自己的手写行意味着她在场 ⇒ 不该加层（已真判）。
        //   ⇒ 改成轴行「前置」列直接给 **13 层**（= 进场 10 + 三次强化攻击的等价输入，机制覆盖点不变：
        //   谱曲终末的 multAdd 与八重奏爆伤都按当前层数读）。加层路径本身由 C234 的两支（在场不给 / 后台给）守。
        axis: [{ t: 1.5, chr: "弗洛洛", skill: "a11", pre: 13 }],
        soloAxis: [{ t: 1.5, chr: "弗洛洛", skill: "a11" }],
        expectRange: [1.18, 1.22],
        note: "维度③（自身前后）：余响 13 层（轴行前置）vs 进场 10 层 → 谱曲终末 multAdd 由 825.50% 变 1073.15%（82.55×层），" +
          "八重奏爆伤由 +25% 变 +32.5% → 实测 1.199324466（本卡把这两项钉在一起；加层路径与分层证据见 C234）"
      },
      {
        id: "comp/弗洛洛~卡提希娅/a01/c4",
        target: "卡提希娅", targetSkill: "a01", panels: ["弗洛洛", "卡提希娅"], chains: { 弗洛洛: 4, 卡提希娅: 0 },
        axis: [{ t: 0.3, chr: "弗洛洛", skill: "q" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.15, 1.18],
        note: "维度②「吃」：弗洛洛 4 链「施放声骸技能时，队伍中的角色全属性伤害加成提升 20%，持续 30 秒」→ 队友卡提希娅 a01 吃到。" +
          "★ 触发行用技能库里的 `q`（声骸技能本体：倍率 0、只负责触发）—— 原文说的是「施放声骸技能」，不是赫卡忒的普攻段；" +
          "这一点 v375 B5 专门按「同类静默失效」核过（q 是合规 code，不是死条目）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a11", label: "无视防御 +10%" }
    ],
    rotation: {
      // ★ v378 B6：弗洛洛改成「一轴多链」—— 起因是 25 号计划 §5.2／v377 报告：
      //   「6 链才触发的【重世幻象·赫卡忒】216.42%」以前只有 C242 一条测试守着，基准卡全在链 0。
      //   现在 C0/C1/C3/C6 各一张：C6 那张必然多出一行 a31（声骸技能）与 8 层余响，正好把这条机制钉住。
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.3, chr: "弗洛洛", skill: "a21" },   // 「亡与死的乐章」—— C6 赫卡忒的触发点之一（原文「施放…期间」）
        { t: 0.6, chr: "弗洛洛", skill: "a33" },
        { t: 0.9, chr: "弗洛洛", skill: "a34" },
        { t: 1.2, chr: "弗洛洛", skill: "a35" },
        { t: 1.5, chr: "弗洛洛", skill: "a11" },
        { t: 1.9, chr: "弗洛洛", skill: "e11" },   // 「永不消逝的梦呓」—— 另一个触发点
        { t: 2.5, chr: "弗洛洛", skill: "r1" }
      ],
      // ★ v461（26 号 §4.64 D223 / 112 号 J-23）：**`Mech.manual` 读 `if`/`gate`** 的成对鉴别卡。
      //   缺口：`Mech.manual`（html:4903）此前只判 `on === "manual"` 与 `_match`，写在 manual 规则上的
      //   `if` **静默失效**。唯一踩点 = `DATA_STATES.弗洛洛.rules[7]`（`if:"pre > 0"`，轴行「前置」填余响层数）。
      //   调用点 html:7730 的 `if (_pre > 0 || _flag)` 门是对的（前置空 + 满足没勾，本来就不跑），
      //   错的是「**勾了满足、前置不填数字**」（`_flag=true / _pre=0`）时会跑而 `if` 不生效
      //   ⇒ `ys = min(24,0) = 0` ⇒ 把「不填 = 保留进战 10 层余响」清成 0 层。
      //   ⚠ 上面那条官方轴**测不出这个缺口**（它既没勾满足也没填前置 ⇒ manual 根本不跑）；
      //   这两条 extra 是**成对**的，把 manual 的两态各钉一张卡：
      //     · manualFlag  —— 勾满足 + 前置不填：修后 `ys` 保持 10 层（与「两列都不填」逐位相同）
      //     · manualPre12 —— 前置填 12：`ys = min(24,12) = 12`（这条**本来就该生效**，证明没把正常路径改坏）
      //   观测量是最后那一击 a11 的倍率（=`660.16 + 82.55 × 层数`，链 0）与整轴 cum：
      //   manual 规则在**本事件最前面**跑，a11 在这一击结算时才读 `res.ys` ⇒ 不存在 v460
      //   `stackStep`「同一击看不到自己那一刀」的坑。
      extra: [
        {
          tag: "manualFlag",
          chains: [0],
          rows: [{ t: 0.4, chr: "弗洛洛", skill: "a01", flag: true }, { t: 1.0, chr: "弗洛洛", skill: "a11" },
                 { t: 2.0, chr: "弗洛洛", skill: "r1" }],
          why: "轴行「前置/满足」= **勾了满足 + 前置不填数字**（`_flag=true / _pre=0`）："
            + "`Mech.manual` 补 `if` 之前，`rules[7]` 的 `if:\"pre > 0\"` 不生效 ⇒ `ys = min(24,0) = 0`（进战 10 层被清空）；"
            + "补之后 `if` 生效 ⇒ 这条规则**整条跳过** ⇒ `ys` 保持 10 层。与「两列都不填」逐位相同 = 修好的形状。"
            + "a01 是普攻第一段（不涨余响、只当 manual 的落点），a11（谱曲终末）是观测量。"
        },
        {
          tag: "manualPre12",
          chains: [0],
          rows: [{ t: 0.4, chr: "弗洛洛", skill: "a01", pre: 12 }, { t: 1.0, chr: "弗洛洛", skill: "a11" },
                 { t: 2.0, chr: "弗洛洛", skill: "r1" }],
          why: "轴行「前置」= **填 12**：`if:\"pre > 0\"` 成立 ⇒ `ys = min(24,12) = 12`、`over = 0`。"
            + "这张卡**补分支前后逐位相同** —— 它是「正常路径没被改坏」的对照卡（与 manualFlag 成对）。"
            + "两卡的 a11 倍率差 = 2 层 × 82.55 = 165.1。"
        }
      ]
    }
  },
  {
    chr: "卜灵",
    why: "抓「电磁效应来源（阵生成 +6（C5）/ 阵每 2 秒 +2 / 变1 +4（10 秒一次））→ 满层溢出转【电磁爆发】→ 提升下一次触发」" +
      "+「五雷荡煞阵本体每 2 秒 19.89% 导电伤害（欠账式补齐）」+「延1：全队伤害加深 15%，30 秒」",
    cases: ["e11", "r1", "e21", "变1", "z01"],
    comps: [
      {
        id: "comp/卜灵~卡提希娅/a01/outro",
        target: "卡提希娅", targetSkill: "a01", panels: ["卜灵", "卡提希娅"], chains: { 卜灵: 0, 卡提希娅: 0 },
        axis: [{ t: 0.3, chr: "卜灵", skill: "延1" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.10, 1.13],
        note: "维度②「吃」（v376 起只剩一层）：①卜灵延1【役将驱邪】「附近队伍中所有角色全伤害加深 15%，持续 30 秒」（bl_outro_deep，team）" +
          "②同一条延1 还为队伍回血 → 卜灵套装【隐世回光】5 件「自身为友方提供治疗时，全队攻击 +15%，30 秒」。" +
          "★ **卡提希娅 v376 起是生命倍率角色**（scale:\"life\"）→ ②那条攻击 +15% 对她是零收益 → 比值从 1.2094 降到 1.1250" +
          "（= (1+0.20+0.15)/(1+0.20)，只剩全伤加深那一层）；这条也顺带守住「攻击% 不会串进生命倍率」"
      },
      {
        id: "comp/卜灵~卡提希娅/a01/zhenOnly",
        target: "卡提希娅", targetSkill: "a01", panels: ["卜灵", "卡提希娅"], chains: { 卜灵: 5, 卡提希娅: 0 },
        axis: [{ t: 0.3, chr: "卜灵", skill: "e11" }, { t: 1.0, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.0, 1.0],
        expectExact: 1,
        note: "维度②「不吃」对照组：只放【五雷荡煞阵】本体（不施放延1）→ 阵容只往目标身上叠【电磁效应】/【电磁爆发】，" +
          "不该给队友任何增伤，卡提希娅 a01 必须一位不变。同时验证阵的伤害算在卜灵自己名下（不进队友行）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e11", label: "无视防御 +10%" }
    ],
    rotation: {
      chain: 5,
      rows: [
        { t: 0.4, chr: "卜灵", skill: "变1" },
        { t: 0.8, chr: "卜灵", skill: "e11" },
        { t: 2.8, chr: "卜灵", skill: "z01" },
        { t: 3.5, chr: "卜灵", skill: "变1" },
        { t: 4.5, chr: "卜灵", skill: "延1" }
      ]
    }
  },

  // ============================================================
  //  v378 B6（2.0~2.2 段六人）
  //   ★ 「多链输出轴卡」新能力：`rotation.chains = [0,1,3,6]` —— 同一套轴按四条链各出一张
  //     （文件 `rotation/<角色>@c<链>.json`）。起因见 25 号计划 §5.2：
  //     弗洛洛的赫卡忒 216.42% 只在 6 链触发，旧体系「单技能卡 + 链 0 输出轴」守不住它
  //     → 多链轴卡让「整条轴在 C6 才出现的伤害」也有基准卡看着。
  //     老角色不写 `chains` 就还是原来那一张 `rotation/<角色>.json`（行为不变）。
  // ============================================================
  {
    chr: "菲比",
    pending: true,
    why: "★预设队成员（赞菲光）——抓「祈愿满→圣祷赦罪/显明告解二选一」「福音 60 点消耗（星辉 -15/-30）」「1 链 480% 与告解 90%」「3 链星辉 +91%/+249%」「光噪叠层与上限 10」",
    cases: ["z11", "e11", "z21", "r1", "变1"],
    comps: [
      {
        id: "comp/菲比/r1/atone-c1",
        target: "菲比", targetSkill: "r1", panels: ["菲比"], chains: { 菲比: 1 },
        axis: [{ t: 0.5, chr: "菲比", skill: "z11" }, { t: 1.0, chr: "菲比", skill: "r1" }],
        soloAxis: [{ t: 1.0, chr: "菲比", skill: "r1" }],
        expectRange: [2.0, 6.0],
        note: "「吃」组：先 z11 进【赦罪】→ 启明之誓愿(r1) 吃赦罪倍率（0 链 255% / 1 链 480%，见 C1）"
      },
      {
        id: "comp/菲比/r1/noState",
        target: "菲比", targetSkill: "r1", panels: ["菲比"], chains: { 菲比: 0 },
        axis: [{ t: 0.5, chr: "菲比", skill: "a11" }, { t: 1.0, chr: "菲比", skill: "r1" }],
        soloAxis: [{ t: 1.0, chr: "菲比", skill: "r1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：没进赦罪/告解 → r1 不许有任何倍率加成"
      },
      {
        id: "comp/菲比/z21/confess-c3",
        target: "菲比", targetSkill: "z21", panels: ["菲比"], chains: { 菲比: 3 },
        axis: [{ t: 0.5, chr: "菲比", skill: "e11" }, { t: 1.0, chr: "菲比", skill: "z21" }],
        soloAxis: [{ t: 1.0, chr: "菲比", skill: "z21" }],
        expectRange: [1.0, 4.0],
        note: "「吃」组：e11 进【告解】→ 重击·星辉(z21) 吃 3 链 +249% 与告解叠 5 层光噪"
      },
      {
        id: "comp/赞妮~菲比/z13/lightNoise",
        target: "赞妮", targetSkill: "z13", panels: ["菲比", "赞妮"], chains: { 菲比: 1, 赞妮: 0 },
        axis: [{ t: 0.5, chr: "菲比", skill: "e11" }, { t: 1.0, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1.0, chr: "赞妮", skill: "z13" }],
        expectRange: [1.151768892610425, 1.38212267113251],
        note: "预设队真实的两人交互：菲比 e11（1 链告解）→ 赞妮 z13 吃焰光（每层转化 +5）；parallel/l 起还按余烬触发暴击+20%，故旧区间整体乘 C647 实测暴击期望比 1.151768892610425"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ v456（M2a 链门族回扫）：菲比 C1【神启之赐】后半条「**告解**状态下启明之誓愿倍率 +90%」补了
      //   `chainMin: 1`（`data\机制-状态.js` 的 rules[8]），但她现有 7 张卡**一张都进不了告解态**
      //   （实测挂门前后 @c0/@c1/@c3/@c6 cum 逐位不变）⇒ 这条链门在卡网上是瞎的（113 号 §7「跑绿 ≠ 看见」）。
      //   这两张成对卡就是补这个盲区：同一条「攒祈愿 → e11 显明告解 → r1 启明之誓愿」的轴，只差链号。
      //   实测（`.jxai\tmp\v456\card-preview.mjs`，**探针默认面板**）：链 0 的 r1 倍率 401.6%（本体，没有 fei_c1_dyn）、
      //   链 1 的 r1 倍率 1124.48%（含 fei_c1_dyn + 静态 fei_c1_mult）→ 摘掉 `chainMin: 1` 链 0 也会变 1124.48 ⇒ 卡判红。
      //   ★ 本卡走**官方面板**，绝对值不同（v456 实测 链0 **22,046.034**／`r1` 14,047.801 → 链1 **47,332.076**／`r1` 39,333.843，r1 ×2.8）。
      //   ★ 第一版只写了 e11 → r1 两行，被【闸1 · 结构校验】挡下（「输出轴至少 3 步」）→ 前面补一行 a01。
      extra: [{
        chains: [0, 1],
        tag: "confess",
        why: "「C1 告解倍率 1 链起」成对窗口卡（v456）—— 轴 = a01（攒祈愿，顺带凑够闸1「至少 3 步」）→ e11 显明告解 → r1 启明之誓愿。"
          + "链 0：r1 不许有 fei_c1_dyn（倍率 = 本体 401.6%）；链 1：必须有（C1 后半条 +90%）。"
          + "★ 判据写在卡里：原文（1506.json mingzuo[0]）这一句整段挂在 C1 底下，"
          + "而同一条 C1 的另外两个落点（rules[7] 赦罪 255%→480%、rules[12] 光噪层数至上限）早就挂着 1 链门",
        rows: [
          { t: 0.5, chr: "菲比", skill: "a01" },
          { t: 1.5, chr: "菲比", skill: "e11" },
          { t: 3.0, chr: "菲比", skill: "r1" },
        ],
      },
      // ★ v468（112 号 §7.3-⑤ 经理裁决 = 修）：此间永驻之光 5 件套 p5 的**第二半**逐字
      //   「攻击**存在10层**【光噪效应】的敌人时，自身衍射伤害加成提升15%，持续15秒。」
      //   v467 把这一半写成「技能白名单触发即给」，**不判目标层数** ⇒ 目标只有 1 层时也白吃 15%。
      //   本批按原文改成 `onStack:{effect:"光噪效应", min:10}`（与 `ydrgzl_p5b` 读风蚀层数**同一原语**，
      //   不新造第二套；`isActive` 的 onStack 分支读的就是 `ctx.targetState` 的层数）。
      //   ★ 这两张就是一组成对卡（D199④ / 113 号 §7）：**同一条轴只差一行**，探针都落在最后那一记 z21 上。
      //     层数推进（实测，探针 `.jxai\tmp\v468\ln.mjs`）：e11 +1 → z21(告解) +5 → 每个 e11 +1。
      //     ln9  → 探针那击**目标 9 层** ⇒ p5b 不生效（dmgMult 2.178）；
      //     ln10 → 多插一记 e11 把层数顶到 **10 层** ⇒ p5b 生效（dmgMult 2.328，恰好 +0.15）。
      //   ★ 为什么探针挑 z21 而不是 a01：z21 在**旧白名单**里，所以旧写法下 ln9 的探针会吃到 15%（17,133.456），
      //     新写法下不吃（16,029.496）⇒ 这张卡能把「退回白名单」当场判红（反向自证用的是绝对值，不是比值 —— D243）。
      //   ★ 为什么必须用「层数」而不是「谁施加过」：`onEffect` 的 `appliedEffects.has(...)` 是「本场任何人施加过」，
      //     连 9 层都白吃；这也是 ② 那条（光主）同源病灶的另一面。
      {
        chains: [0],
        tag: "ln9",
        why: "「10 层光噪」层数门·**不吃**半边（v468 / 112 号 §7.3-⑤）—— 轴 = e11(告解,+1 层) → z21(告解,+5) → e11×3(+1 each) "
          + "⇒ 最后那记 z21 命中前目标**恰好 9 层**，`onStack.min=10` 不满足 ⇒ `yongzhu_p5b_菲比` 必须不在生效清单里"
          + "（实测 16,029.496 ／ dmgMult 2.178）。退回 v467 的「技能白名单触发即给」写法 ⇒ 这一击会变 17,133.456 ⇒ 本卡判红。",
        rows: [
          { t: 0.5, skill: "e11" },
          { t: 1.0, skill: "z21" },
          { t: 1.2, skill: "e11" },
          { t: 1.4, skill: "e11" },
          { t: 1.6, skill: "e11" },
          { t: 1.9, skill: "z21" },
        ],
      },
      {
        chains: [0],
        tag: "ln10",
        why: "「10 层光噪」层数门·**吃**半边（v468 / 112 号 §7.3-⑤）—— 与 `rotation/菲比.ln9@c0` **同一条轴只差一行**"
          + "（多插一记 e11 @1.75 把层数顶到 10）⇒ 最后那记 z21 命中前目标 **10 层**，`onStack.min=10` 满足 ⇒ "
          + "`yongzhu_p5b_菲比` 必须在清单里（实测 17,133.456 ／ dmgMult 2.328 = 2.178 + 0.15，倍率一位不动）。"
          + "两张卡互为对照：**层数 9→10 的差就是这一条门**，不是别的机制（探针与 ln9 逐行同面板同链号）。",
        rows: [
          { t: 0.5, skill: "e11" },
          { t: 1.0, skill: "z21" },
          { t: 1.2, skill: "e11" },
          { t: 1.4, skill: "e11" },
          { t: 1.6, skill: "e11" },
          { t: 1.75, skill: "e11" },
          { t: 2.0, skill: "z21" },
        ],
      },
      // ★ v469（经理派单 B）：菲比 `r1`（启明之誓愿）「·**告解**状态：为命中的目标附加 **8 层**【光噪效应】」
      //   —— 逐字出处 `_scripts\_appfeng-cache\1506.json` skill[3] 的 `des`（`name` 字段不可信，按 des 核过）。
      //   v468 及以前**连数值都没接**（`DATA_STATES.菲比` 里只有 z11/e11 +1、z21 告解 +5、C1「补到上限」）。
      //   本批补在 `rules` 的 ⑦b（`on:"effects"` + `say:{effect:"光噪效应", stacks:8}`，与 ⑦ 同一原语），
      //   **0 链**生效；1 链起仍由 C1 的「提升至目标可附加层数的上限」接管（两条互为 chain 两态，不叠加）。
      //   ★ 这两张是**成对卡**（D199④）：同一组技能、只差「r1 是否在告解态」——
      //     告解侧 `e11(进告解,+1) → r1(+8 ⇒ 9 层) → e11(+1 ⇒ **10 层**) → z21(探针)`：目标 10 层 ⇒ `yongzhu_p5b_菲比` 生效
      //     （17,133.456 ／ dmgMult 2.328）；非告解侧 `r1(先打, fy=30 ⇒ e11 进不了告解) → e11 → e11 → z21`：
      //     目标 **2 层** ⇒ p5b 不生效（16,029.496 ／ dmgMult 2.178）。**差恰好 0.15 = 那一条衍射增伤格**。
      //   ★ 为什么这才叫「加的层数被下游读到」：探针那击的伤害差异**完全来自** `onStack.min=10` 这一道门，
      //     而门只可能因为 r1 的 8 层被打开（把 ⑦b 摘掉 ⇒ 告解侧层数 2、探针输出与「非告解侧」逐位相同 ⇒ 判红）。
      {
        chains: [0],
        tag: "r1confess",
        why: "「r1 告解态 +8 层光噪」·**加**半边（v469 / 经理派单 B）—— e11 进【告解】(+1 层) → r1（告解，+按原文 8 层 ⇒ 9 层）"
          + "→ e11(+1 ⇒ **10 层**) → z21 探针：目标 10 层 ⇒ `yongzhu_p5b_菲比` 生效（实测 17,133.456 ／ dmgMult 2.328）。"
          + "与 `rotation/菲比.r1atone@c0` 逐行同面板同链号，**只差「r1 那一击是否在告解态」**。"
          + "★ 摘掉数据侧 ⑦b 的 8 层 ⇒ 告解侧层数只到 2、探针掉回 16,029.496（= 非告解侧）⇒ 本卡判红。",
        rows: [
          { t: 0.5, skill: "e11" },
          { t: 1.0, skill: "r1" },
          { t: 1.5, skill: "e11" },
          { t: 2.0, skill: "z21" },
        ],
      },
      {
        chains: [0],
        tag: "r1atone",
        why: "「r1 告解态 +8 层光噪」·**不加**半边（v469 / 经理派单 B）—— 先打 r1（不在告解态 ⇒ 不加层；顺带 fy=30，"
          + "`e11` 的门 `res.qy>=100 && res.fy<=0` 因此不成立 ⇒ 之后也进不了告解）→ e11 → e11 → z21 探针："
          + "目标只有 **2 层** ⇒ `yongzhu_p5b_菲比` 不生效（实测 16,029.496 ／ dmgMult 2.178）。"
          + "两张卡互为对照：**「告解态 r1 加 8 层」这一句**是唯一差别（技能多重集相同：e11×2 + r1 + z21，只差行序）。",
        rows: [
          { t: 0.5, skill: "r1" },
          { t: 1.0, skill: "e11" },
          { t: 1.5, skill: "e11" },
          { t: 2.0, skill: "z21" },
        ],
      },
      // ★ v596（U-01 批）：菲比 C1「告解状态下…附加【光噪效应】层数提升至**目标可附加层数的上限**」
      //   那一拍改走 `stackAdd`（`add:99 + effect:true`）之后，**它也是一次真实附加** ⇒ 队里有赞妮时
      //   必须立刻结算并转成【烈阳余烬】（原文「附近队伍中的角色对目标附加【光噪效应】时，
      //   将立刻结算全部层数伤害并转化为相同层数的【烈阳余烬】」）。
      //   本卡就是这条通路的落点：链 1（C1 生效）＋ 赞妮在队；轴与 `菲比.confess@c1` 同形，只多了赞妮那一行。
      //   改前（`add:"10 - target"`、`max:10`、不写 `effect:true`）走「直接写层数」分支 ⇒ 不进真实附加账
      //   ⇒ 只有 e11 那 1 层被结算，C1 的 10 层留在目标身上当 DOT（`effTotal` 与 `zf.conv` 都少一大块）。
      //   实测（官方面板）：整轴 **59,243.950**（直伤一位不动）、效应账 **6,771.335** ／ conv **11** 层；
      //   把 target 退回旧写法 ⇒ 效应账 **726.772** ／ conv **1** 层。⇒ 摘 `effect:true` 本卡判红（C659 ③ 同判据）。
      {
        chains: [1], tag: "c1zanni", extraPanels: ["赞妮"],
        why: "U-01（v596）菲比 C1 补层 × 赞妮转化：链 1 的 C1 把光噪补到上限（10 层）那一拍现在**走真实附加**，"
          + "赞妮的 `effectConvert` 立刻结算并转【烈阳余烬】⇒ 效应账 6,771.335 / conv 11 / embers 11 / 焰光 55、目标光噪清零。"
          + "旧写法（写死 `10 - target`、不走 stackAdd）⇒ 只有 e11 的 1 层被结算（效应账 726.772 / conv 1），"
          + "C1 那 10 层留在目标身上当 DOT —— 两张账的差就是「C1 补层算不算一次附加」这一条语义。"
          + "★ 直伤（cum）两档逐位相同：本卡的判别力**全在效应侧**，故必须带 `effTotal` 一起比（D48 的「落在哪本账」）。",
        rows: [
          { t: 0.1, chr: "赞妮", skill: "a1" },
          { t: 0.5, chr: "菲比", skill: "a01" },
          { t: 1.5, chr: "菲比", skill: "e11" },
          { t: 3.0, chr: "菲比", skill: "r1" },
        ],
      },
      // ★ v487（M3 剩余 A 类 · v454 §2 B-39）：固有【启示】成对卡（有状态 ⇒ 吃 / 无状态 ⇒ 不吃）。
      //   原文（`1506.json` skill[7]）「处于赦罪状态、告解状态时，衍射伤害加成提升12%」，
      //   落到 `DATA_STATES.菲比.rules` 第 ⑩ 条（`if:"res.shuzui || res.gaojie"` + `add:{elem:0.12}`）。
      //   两臂逐行对齐、只差**中间那一击**：e11 显明告解（进【告解】）vs a01 第三段普攻（不进任何状态）。
      //   观测行 = 两臂同一个 `a13`（夏弥尔之星第二段，衍射）—— 特意不选 z21：告解态的 z21 还会吃 ⑥ 的 C3 倍率
      //   （`chainMin:3`，本卡链 0 不触发，但形状上是混杂项）与 ⑦ 的 +5 层光噪，违反 113 号 §6「判等真伪」。
      //   ⚠ 本卡是**链 0**：0 链的 ⑧（C1 补到上限）与 ⑬（告解 r1 +90%）都不生效 ⇒ 两臂只差「启示」这一条。
      {
        chains: [0],
        tag: "fsWin",
        why: "「有状态 ⇒ 吃」档（v487）：a01（攒祈愿，顺带凑够闸1「至少 3 步」）→ e11 显明告解（进【告解】）→ a13 观测行"
          + " ⇒ 观测行应带 `fei_pass_dyn`，绝对值比「无状态」档多 0.12 那一格衍射增伤。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.5, skill: "e11" },
          { t: 3.0, skill: "a13" },
        ],
      },
      {
        chains: [0],
        tag: "fsNoWin",
        why: "「无状态 ⇒ 不吃」档（与 fsWin **逐行对齐**：只把中间那一击 e11 换成 `z21`（重击·星辉），它不进赦罪/告解）"
          + " ⇒ a13 观测行**不该**带 `fei_pass_dyn`（判据取绝对值，D243）。"
          + "★ 对照行为什么用 `z21` 而不是 `a01`：`z21` 也在【此间永驻之光】p5a 的技能白名单（z11/e11/z21）里 ⇒"
          + " 两臂的 `yongzhu_p5a_菲比`（暴击+20%/15s）都亮，账本差集才恰是 `[fei_pass_dyn]` 一条；"
          + " 用 a01 的话差集是 `[fei_pass_dyn, yongzhu_p5a_菲比]`，暴击那半会混进观测行的数字（本批第一版实测比值 1.2213）。"
          + "★ 为什么 e11 那一档一定进得了告解：rules[4] 的门是 `res.qy >= 100 && res.fy <= 0`，"
          + "而本轴**没有先打 r1**（r1 会给 fy += 30 把门堵死 —— 赞菲光预设轴正是这样，见报告 §5）⇒ qy 初值 100、fy=0，门开。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.5, skill: "z21" },
          { t: 3.0, skill: "a13" },
        ],
      },
      // ★ dmg-g5-readers（2026-12-12）：**菲比 C6【额外星辉】输出轴卡**（补 `fix-append-beforehit` 报告 §12 待裁 #7）。
      //   原文（`1506.json` mingzuo[5] C6 逐字）：「赦罪状态、告解状态下，菲比施放共鸣技能召唤【镜之环】时，
      //   攻击提升10%，持续20秒，同时向【镜之环】位置附带一次重击星辉。此次重击星辉**不消耗【福音】**，
      //   不视为施放重击。」
      //   落点 = `DATA_STATES.菲比.rules` 的 ⑨（`on:"hit", phase:"after", chainMin:6, when:{skill:"e01"},
      //   append:{skill:"z21", times:1, tag:"菲比6·额外星辉"}`）。
      //   ★ 这张卡守两件（此前只有指纹轴 `菲比 @c6` 的 24 行守）：
      //     ① **行数**：e01 那一击必须**多出一行** z21 派生命中（`fix-append-beforehit` 前后都成立）；
      //     ② **派生段吃 beforeHit 的 `add`**：告解态下这条 z21 追行吃 ⑥ 的 C3 +249% 倍率与 ⑩ 的【启示】+12% 衍射增伤
      //        （改前 append 段拿不到 → 该行倍率 865.7643 vs 改后 1091.508，实测见 `_work\fix-append-beforehit.md` §5.3）。
      //   ★ 为什么 e01 而不是 z11：C6 的触发面原文写「召唤【镜之环】」= 共鸣技能 e01（引枢作清辉），
      //     z11/z21 是圣祷赦罪/重击星辉，不是召唤；轴里先 e11 进【告解】是为了让 ⑥/⑩ 两条乘区真的落在派生段上。
      {
        chains: [6],
        tag: "c6extra",
        why: "C6【额外星辉】输出轴卡（dmg-g5-readers）：e11 显明告解（qy=120/fy=0 ⇒ 门开，进【告解】）→ e01 召唤镜之环"
          + "（C6 附带一次不耗福音的重击星辉 = z21 派生行）→ r1 启明之誓愿（告解 +90% 与 +8 层光噪）→ z21 本体 → 延1。"
          + "判据：① e01 那拍命中行数比「无 C6」多 1 行（派生 z21，`tag=菲比6·额外星辉`）；"
          + "② 派生行的倍率含 C3 的 +249%（`res.shuzui ? 0.91 : 2.49`）与【启示】+12%（beforeHit 档 `add`）——"
          + "把 `append` 规则摘掉 ⇒ 少一行；把 `hitAdds` 退回「beforeHit 只跑一次」⇒ 该行倍率掉回 865.7643（卡判红）。",
        rows: [
          { t: 0.5, skill: "e11" },
          { t: 1.2, skill: "e01" },
          { t: 2.2, skill: "r1" },
          { t: 3.2, skill: "z21" },
          { t: 4.2, skill: "延1" },
        ],
      }],
      rows: [
        { t: 0.5, chr: "菲比", skill: "z11" },
        { t: 1.2, chr: "菲比", skill: "z21" },
        { t: 2.0, chr: "菲比", skill: "r1" },
        { t: 3.0, chr: "菲比", skill: "e11" },
        { t: 3.8, chr: "菲比", skill: "z21" },
        { t: 4.6, chr: "菲比", skill: "r1" },
        { t: 5.4, chr: "菲比", skill: "延1" }
      ]
    }
  },
  {
    chr: "洛可可",
    pending: true,
    why: "抓「C4 共鸣技能后普攻 +60%」「C6 解放开场 12s 只锁普攻幻想照进现实的无视防御」「C1 非伤害型（utility）」" +
      "「C5 的重击类 +80%（v379 按伤害类型口径落地：z01/z11/z12/z13/r1/a32）」",
    cases: ["e1", "z11", "z13", "r1", "s1"],
    comps: [
      {
        id: "comp/洛可可/z13/afterE1-c4",
        target: "洛可可", targetSkill: "z13", panels: ["洛可可"], chains: { 洛可可: 4 },
        axis: [{ t: 0.5, chr: "洛可可", skill: "e1" }, { t: 1.0, chr: "洛可可", skill: "z13" }],
        soloAxis: [{ t: 1.0, chr: "洛可可", skill: "z13" }],
        expectRange: [1.2, 2.2],
        note: "「吃」组：e1（共鸣技能）→ C4 给普攻幻想照进现实 +60% 倍率（12 秒）"
      },
      {
        id: "comp/洛可可/z13/noE1",
        target: "洛可可", targetSkill: "z13", panels: ["洛可可"], chains: { 洛可可: 4 },
        axis: [{ t: 0.5, chr: "洛可可", skill: "a1" }, { t: 1.0, chr: "洛可可", skill: "z13" }],
        soloAxis: [{ t: 1.0, chr: "洛可可", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：前置换普攻 a1（不触发 C4）→ z13 必须一位不变"
      },
      {
        id: "comp/洛可可/z11/vs-r1-c6def",
        target: "洛可可", targetSkill: "z11", panels: ["洛可可"], chains: { 洛可可: 6 },
        axis: [{ t: 0.5, chr: "洛可可", skill: "r1" }, { t: 1.0, chr: "洛可可", skill: "z11" }],
        soloAxis: [{ t: 1.0, chr: "洛可可", skill: "z11" }],
        expectRange: [1.0, 1.6],
        note: "C6：共鸣解放开场后 12 秒内「普攻幻想照进现实」无视 60% 防御（onlySkills 只锁 z11/z12/z13）"
      },
      {
        id: "comp/洛可可/e1/vs-r1-c6def",
        target: "洛可可", targetSkill: "e1", panels: ["洛可可"], chains: { 洛可可: 6 },
        axis: [{ t: 0.5, chr: "洛可可", skill: "z01" }, { t: 1.0, chr: "洛可可", skill: "e1" }],
        soloAxis: [{ t: 1.0, chr: "洛可可", skill: "e1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组（v378 D02 修的正是这条）：C6 的无视防御**只锁普攻幻想照进现实**，共鸣技能 e1 不许吃"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z13", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z13", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "z13", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z13", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.5, chr: "洛可可", skill: "e1" },
        { t: 1.5, chr: "洛可可", skill: "z11" },
        { t: 2.2, chr: "洛可可", skill: "z12" },
        { t: 2.9, chr: "洛可可", skill: "z13" },
        { t: 3.6, chr: "洛可可", skill: "r1" },
        { t: 4.4, chr: "洛可可", skill: "延1" }
      ]
    }
  },
  {
    chr: "珂莱塔",
    pending: true,
    why: "抓「C4 队伍共鸣技能 +25%（对照：队友是否真吃）」「C3 的延2 追加」「专武死与舞的变奏/解放窗口（v378 才挂上）」",
    cases: ["e11", "空11", "z21", "e22", "延1"],
    comps: [
      {
        id: "comp/珂莱塔~洛可可/e1/teamSkill-c4",
        target: "洛可可", targetSkill: "e1", panels: ["珂莱塔", "洛可可"], chains: { 珂莱塔: 4, 洛可可: 0 },
        axis: [{ t: 0.5, chr: "珂莱塔", skill: "z01" }, { t: 1.0, chr: "洛可可", skill: "e1" }],
        soloAxis: [{ t: 1.0, chr: "洛可可", skill: "e1" }],
        expectRange: [1.0, 1.3],
        note: "C4「队伍中的角色共鸣技能伤害加成提升25%」——队友是否真吃。v378 时比值是 1（onlySkills 把她自己锁死），" +
          "v379 删掉 onlySkills 后队友 e1 吃到 25% → 比值 1.139"
      },
      {
        id: "comp/珂莱塔/e11/selfSkill-c4",
        target: "珂莱塔", targetSkill: "e11", panels: ["珂莱塔"], chains: { 珂莱塔: 4 },
        axis: [{ t: 0.5, chr: "珂莱塔", skill: "z01" }, { t: 1.5, chr: "珂莱塔", skill: "e11" }],
        soloAxis: [{ t: 1.5, chr: "珂莱塔", skill: "e11" }],
        expectRange: [1.0, 1.4],
        note: "「吃 vs 不吃」：她自己施放重击(z01) → C4 的 25% 共鸣技能加成 → 自己的共鸣技能 e11 吃到（v378 时只有 z21 能看到，" +
          "因为 onlySkills 里写的是 z01/z11/z21）。★注意：z21 本身就是三条触发技能之一，单独放 z21 时两臂都吃 → 不能拿它当对照"
      },
      {
        id: "comp/珂莱塔/e22/noChain",
        target: "珂莱塔", targetSkill: "e22", panels: ["珂莱塔"], chains: { 珂莱塔: 0 },
        axis: [{ t: 0.5, chr: "珂莱塔", skill: "e11" }, { t: 1.0, chr: "珂莱塔", skill: "e22" }],
        soloAxis: [{ t: 1.0, chr: "珂莱塔", skill: "e22" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：0 链时 e22 没有任何链加成 → 前置 e11（变彩/示我璀璨）不许影响 e22 的伤害，比值必须一位不变。" +
          "★v379 起【揭幕者】(+80%) 与【解离】(+10.14%) 已接上，两臂都吃 → 本条守的是「别串算/双算」，不要再按「固有不存在」理解"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e11", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "e11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e11", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ v475（凝夜白霜 `nybs` 通用写法）：**收益卡 + 完整惰性对照**成对。
      //   珂莱塔**不在** `nybs` 的穿戴者名单里（她是冷凝主C，官方 spec = `lljdzx`；v464 记的 nybs 三人 = 凌阳/折枝/釉瑚）
      //   ⇒ 复制写法下她穿这套**一点收益都没有**；通用写法（`chr:"*"` + `wear:true` + id 模板）之后她**能吃到**。
      //   两张卡的行/链/槽位/武器**逐行相同**，只换套装 id ⇒ 差额全部来自 5 件套那一条（鉴别点用绝对值，D243）。
      //   ⚠ `nyLazy` 的替代套装必须**完整惰性**（D258）：`xlls`（雪落无声之愿）p2 同为「冷凝伤害提升10%」，
      //     而 p5 三条分别要【霜渐效应】×2 与 `延1`×1 —— 下面这条轴两样都没有（珂莱塔不施加霜渐、轴里没有延1）
      //     ⇒ 一条都不触发。**不许拿 `lljdzx` 当对照**：它的 p2 是「共鸣技能伤害提升12%」，与 nybs 的 p2 不同类
      //     （2 件套通道会给共鸣技能加 12%），差额就不只 5 件套这一项了。
      extra: [
        {
          chains: [0], tag: "nyWear", setOverride: { "珂莱塔": "nybs" },
          why: "**收益卡（v481 翻案）**：v476~v480 它是「结构性 0 卡」—— J-32 改真层数后层数只能写在"
            + "`DATA_STATES.<穿戴者>.stack` 里，珂莱塔不在名单（凌阳/釉瑚/折枝）⇒ 穿这套一条都不吃。"
            + "v481 把【霜层】搬进**通用声明块** `DATA_STATES_GENERIC`（`whenSet:\"nybs\"`，按受益者实例化）"
            + "⇒ 名单外角色穿上也能吃真层数：本卡 **63,108.754 → 69,552.426（+6,443.672／+10.21%）**，"
            + "账本出现 `nybs_own_珂莱塔` 与 `nybs_p5_珂莱塔`。鉴别点仍是**绝对值**（D243），对照侧 = `nyLazy`"
            + "（同轴、只换套装，完整惰性、一位不动）。",
          rows: [
            { t: 0.4, skill: "a01" },
            { t: 1.0, skill: "z01" },
            { t: 1.6, skill: "e11" },
            { t: 2.4, skill: "a11" },
            { t: 3.2, skill: "空11" }
          ]
        },
        {
          chains: [0], tag: "nyLazy", setOverride: { "珂莱塔": "xlls" },
          why: "`nyWear` 的**对照侧**（v481 起是「收益卡的对照侧」，v476~v480 曾是「结构性 0 卡的对照侧」）："
            + "与 `nyWear` 逐行相同，只把套装换成 `xlls` —— 同为「冷凝伤害提升10%」的 2 件套（p2 差额 0）、"
            + "p5 要霜渐效应/延奏（本轴都没有）⇒ 一条都不给（D258 完整惰性），金额一位不动（63,108.754）。"
            + "「对照侧 = 改前绝对值」+「对照套装完整惰性」两条一起才说明差额全部来自 nybs 的 5 件套（D243/D258）",
          rows: [
            { t: 0.4, skill: "a01" },
            { t: 1.0, skill: "z01" },
            { t: 1.6, skill: "e11" },
            { t: 2.4, skill: "a11" },
            { t: 3.2, skill: "空11" }
          ]
        }
      ],
      rows: [
        { t: 0.5, chr: "珂莱塔", skill: "e11" },
        { t: 1.4, chr: "珂莱塔", skill: "z11" },
        { t: 2.2, chr: "珂莱塔", skill: "z21" },
        { t: 3.0, chr: "珂莱塔", skill: "e21" },
        { t: 4.0, chr: "珂莱塔", skill: "e22" },
        { t: 5.0, chr: "珂莱塔", skill: "延1" }
      ]
    }
  },
  {
    chr: "布兰特",
    pending: true,
    why: "抓「C2 空中攻击↔暴击（onlySkills 只锁空1~空10 的口径）」「a11 火焰归亡曲」「专武不灭航路（共鸣效率副词条，v378 才挂上）」",
    cases: ["a11", "空10", "z11", "r1", "e1"],
    comps: [
      {
        id: "comp/布兰特/a11/eat-c2",
        target: "布兰特", targetSkill: "a11", panels: ["布兰特"], chains: { 布兰特: 2 },
        axis: [{ t: 0.5, chr: "布兰特", skill: "空1" }, { t: 1.0, chr: "布兰特", skill: "a11" }],
        soloAxis: [{ t: 1.0, chr: "布兰特", skill: "a11" }],
        expectRange: [1.0, 1.3],
        note: "「吃」组（v379 B6 补丁批改）：原文 C2 是「施放空中攻击**和火焰归亡曲**时暴击提升30%」——" +
          "v378 时 onlySkills 只有空1~空10，本卡钉的是「a11 吃不到」（比值 1）；补上 a11 后本卡翻成正向（比值 1.147）"
      },
      {
        id: "comp/布兰特/空10/vs-air-c2",
        target: "布兰特", targetSkill: "空10", panels: ["布兰特"], chains: { 布兰特: 2 },
        axis: [{ t: 0.5, chr: "布兰特", skill: "空1" }, { t: 1.0, chr: "布兰特", skill: "空10" }],
        soloAxis: [{ t: 1.0, chr: "布兰特", skill: "空10" }],
        expectRange: [1.0, 1.4],
        note: "「吃」组：空中攻击命中 → C2 的暴击/爆伤窗口，空10 在 onlySkills 里"
      },
      {
        id: "comp/布兰特/r1/noChain",
        target: "布兰特", targetSkill: "r1", panels: ["布兰特"], chains: { 布兰特: 0 },
        axis: [{ t: 0.5, chr: "布兰特", skill: "空1" }, { t: 1.0, chr: "布兰特", skill: "r1" }],
        soloAxis: [{ t: 1.0, chr: "布兰特", skill: "r1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：0 链 r1 与空中攻击窗口无关"
      },
      // ★ v488（M3 剩余 A 类 · v454 §2 **B-20**）：固有【迎海投火的决意】的**白吃档**。
      // 原文（`1206.json` skill[7]）「布兰特空中攻击抗打断提升，**热熔伤害加成提升15%**。」= **无条件常驻**
      //   （112 号 J-9 已判 + 2026-11-23 经理追认；判据 = 范围词的位置，见 v457 §2）。
      // ★ 为什么这张卡是「白吃档」而不是「有/无事件两臂」：**无条件常驻**条目没有触发行可摘，
      //   卡面能鉴别的只有「**谁有资格吃**」这一半（主语 = 布兰特本人，`chr:\"布兰特\"`、不挂 `team`）。
      //   条目自身那半（值 0.15 / 落区 elem+热熔 / `dur:999`）由**输出轴 4 张**（`rotation/布兰特@c0/c1/c3/c6`
      //   改前 84,783.556／113,187.604／145,703.417 → 改后逐张 +11.5797%／+11.4416%／+10.4244%）
      //   与**断言 C530**（形状 + 数字 + 账本 + 摘掉回旧值）一起守。
      {
        // 观测者 = 炽霞：① `z2` 是**热熔**（D309：观测行必须真的吃属性增伤那个乘区，否则白吃也看不出来）；
        //   ② 她 `DATA_STATES` 是**空 res/rules**（无状态机、无 anyChr），六条共鸣链全是带 `needFlag` 的静态条目
        //      ⇒ 链 0 下她对「队里有谁」完全无感（D254：对照侧必须只有一个第三方）；
        //   ③ 观测技能取**重击** `z2` 而不是 `e21`（轰轰，共鸣技能）：她的 `rslg` 5 件套是「共鸣技能后 15s 热熔+30%」，
        //      取重击 ⇒ 两臂都结构性不触发套装 p5，少一个变量。
        id: "comp/炽霞~布兰特/z2/passNotTeam",
        target: "炽霞", targetSkill: "z2", panels: ["布兰特", "炽霞"], chains: { 布兰特: 0, 炽霞: 0 },
        // 布兰特用 `a01`（普攻第一段）而不是 `a11`：`a11`【火焰归亡曲】会给**队伍**护盾 30 秒
        //   （`DATA_SHIELD_GRANT.布兰特`），那会把「护盾」这个第二变量带进对照侧（v486 景燃那两张卡就是为它造的）。
        axis: [{ t: 0.5, chr: "布兰特", skill: "a01" }, { t: 1.2, chr: "炽霞", skill: "z2" }],
        soloAxis: [{ t: 1.2, chr: "炽霞", skill: "z2" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v488 白吃卡：**布兰特在轴里、受益者不是他 ⇒ 一条都不给**（鉴别点取绝对值，D243）。"
          + "布兰特 a01（热熔普攻，账本里应带 `blt_pass_melt`）之后炽霞 z2（热熔重击）必须**一位不变** ⇒ 比值精确 ×1、"
          + "炽霞的账本里不该出现 `blt_pass_melt`。"
          + "若把条目写成裸 `chr:\"*\"` 或加上 `team:true`/`scope`，炽霞会白吃 +15% 热熔 ⇒ 本卡判红。"
          + "（同族先例：`chun_t_elem`／`dd_t_elem` 都是裸常驻属性增伤，同样只给本人。）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.5, chr: "布兰特", skill: "空1" },
        { t: 1.2, chr: "布兰特", skill: "空2" },
        { t: 2.0, chr: "布兰特", skill: "e1" },
        { t: 2.8, chr: "布兰特", skill: "a11" },
        { t: 3.6, chr: "布兰特", skill: "r1" },
        { t: 4.4, chr: "布兰特", skill: "延1" }
      ],
      // ★ v463（M3c）：无惧浪涛之勇 5 件套第二句「共鸣效率达到250%后，当前角色全属性伤害提升30%」
      //   的**成对鉴别轴**（D209：0 数字差必须另造能鉴别的卡）。
      //   为什么必须造：布兰特标准面板 ER 实测 **177.04%**（基础 100 + 专武不灭航路副词条 77.04），
      //   加上本批接的 2 件套 +10% 也只有 **187.04%** ⇒ 四张既有输出轴（@c0/c1/c3/c6）ER 全在门槛**以下**，
      //   30% 那条在它们身上是结构性 0 —— 这一态覆盖到了，但「过门槛」那一态**一张卡都没有**，
      //   而 250% 正是原文的分界点（30% 有没有、是全给还是按 ER 线性打折，全在这一维上）。
      //   ⚠ 为什么用 `er` 手填而不是换配装：声骸主词条表**没有共鸣效率档**（`data\枚举-声骸.js`，
      //     术语约定 §9.5 早已登记待办；布兰特卡上两个 3★「共鸣效率」主词条因此对 ER 无贡献）
      //     ⇒ 光靠换槽/换武器凑不到 250%。`ECHO_CONFIG[chr].er` 是 `panelEROf()` 的正式输入（界面「手动值」同字段），
      //     两张卡除这一维之外**面板完全相同**（其余字段照抄官方 spec）。
      //   量纲：两条都是同一条 6 步轴 × 链 6，只差 er（0 / 66）。
      extra: [
        {
          tag: "erLow", chains: [6], er: 0,
          rows: [
            { t: 0.5, skill: "空1" }, { t: 1.2, skill: "空2" }, { t: 2.0, skill: "e1" },
            { t: 2.8, skill: "a11" }, { t: 3.6, skill: "r1" }, { t: 4.4, skill: "延1" }
          ],
          why: "「ER 门槛外」档 —— 面板手填 ER 0%（合计 187.04%，低于原文门槛 250%）⇒ 5 件套只该有「攻击+15%」，"
            + "「全属性伤害+30%」必须一点不给。这一张是 `rotation/布兰特@c6.erHigh` 的配对半边（同一条轴、只差 ER）"
        },
        {
          tag: "erHigh", chains: [6], er: 66,
          rows: [
            { t: 0.5, skill: "空1" }, { t: 1.2, skill: "空2" }, { t: 2.0, skill: "e1" },
            { t: 2.8, skill: "a11" }, { t: 3.6, skill: "r1" }, { t: 4.4, skill: "延1" }
          ],
          why: "「ER 门槛内」档 —— 面板手填 ER 66%（合计 187.04+66 = 253.04% > 250%）⇒ 除「攻击+15%」外还该拿满"
            + "「全属性伤害+30%」。**既有卡网结构上做不到这一档**（四张输出轴 ER 全 187.04%），"
            + "而 250% 就是原文门槛 ⇒ 这张卡是「30% 到底接没接、是不是按 ER 线性打折」的唯一鉴别点"
        }
      ]
    }
  },
  {
    chr: "坎特蕾拉",
    pending: true,
    why: "抓「声骸双施放类型 e11/a31/a41」「C5 召唤数 +5（v379 落地：times 21→26）」「专武海的呢喃第 2 层抗性口径（v378 挂上）」",
    cases: ["e11", "a31", "a41", "a51", "变01"],
    comps: [
      {
        id: "comp/坎特蕾拉/a41/vs-e11-c5",
        target: "坎特蕾拉", targetSkill: "a41", panels: ["坎特蕾拉"], chains: { 坎特蕾拉: 5 },
        axis: [{ t: 0.5, chr: "坎特蕾拉", skill: "e11" }, { t: 1.0, chr: "坎特蕾拉", skill: "a41" }],
        soloAxis: [{ t: 1.0, chr: "坎特蕾拉", skill: "a41" }],
        expectRange: [1.0, 1.3],
        note: "C5「共鸣解放弥漫的织梦水母的最大召唤数增加 5」：v379 起由 expandAuto() 按 chain>=5 给 a41.auto.times 21→26，" +
          "召唤数本身由 rotation/坎特蕾拉@c{3,6} 与 test-engine C251 守（本卡只量「前置 e11 是否改变 a41 自身伤害」）"
      },
      {
        id: "comp/坎特蕾拉/a31/noChain",
        target: "坎特蕾拉", targetSkill: "a31", panels: ["坎特蕾拉"], chains: { 坎特蕾拉: 0 },
        axis: [{ t: 0.5, chr: "坎特蕾拉", skill: "a01" }, { t: 1.0, chr: "坎特蕾拉", skill: "a31" }],
        soloAxis: [{ t: 1.0, chr: "坎特蕾拉", skill: "a31" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：0 链普攻前置 → 共鸣回路 a31 一位不变"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e11", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "e11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e11", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // v379：把「弥漫」整段 25 秒窗口铺开（a41 开窗 → 之后每 1 秒一次有效伤害），
      //   否则引擎的协同召唤排不满 21/26 只，C5 的 +5 在卡上看不出来。
      rows: [
        { t: 0.5, chr: "坎特蕾拉", skill: "e11" },
        { t: 1.3, chr: "坎特蕾拉", skill: "a31" },
        { t: 2.1, chr: "坎特蕾拉", skill: "a41" },
        { t: 2.9, chr: "坎特蕾拉", skill: "a51" },
        ...Array.from({ length: 25 }, (_, i) => ({ t: 3.0 + i * 1.0, chr: "坎特蕾拉", skill: (i % 3 === 0 ? "a01" : (i % 3 === 1 ? "a02" : "a03")) })),
        { t: 28.5, chr: "坎特蕾拉", skill: "变01" }
      ],
      // ★ v486（M3 · 112 号 J-4 治疗事件落地）：治疗事件驱动乘区的**成对卡**（有治疗 ⇒ 吃 / 无治疗 ⇒ 不吃）。
      //   载体 = 【隐世回光】(yinshi) 5 件套：「自身为友方提供治疗时，全队共鸣者攻击力提升15%，持续30秒」
      //   —— 两臂都用 `setOverride` 把套装换成 yinshi（她卡网默认是 `yyynzw`，该套对伤害无增益 ⇒ 换过来只多了
      //   "治疗时" 这一条），**只差"前一击是否造成治疗"**：a21（蛰幻第一段，原文「消耗1点【迷离】…并为附近队伍中
      //   所有角色回复生命值」）vs a01（第一段普攻，无治疗）。观测行 = 两臂**同一个** `a31`（感知汲取，t=1.0），
      //   鉴别点取**绝对值**（D243）：healOn 的 a31 应多出 `set_yin_atk_坎特蕾拉` 且伤害 = 攻击桶比值。
      extra: [{
        chains: [0], tag: "healOn", setOverride: { "坎特蕾拉": "yinshi" },
        why: "「有治疗 ⇒ 吃」档：a21 是**治疗技能**（1607.json 共鸣回路「消耗【迷离】时为附近队伍中所有角色回复生命值」，"
          + "v486 才给它接上 `heal` 字段）⇒ 隐世回光 p5 点亮 → 全队攻击+15%/30s → 后一行的 a31 应吃到。",
        rows: [
          { t: 0.5, skill: "a21" },        // 治疗事件源
          { t: 1.0, skill: "a11" },        // 观测行 1（**无治疗的技能**，否则它会自己再开一次治疗 → 两臂被同源污染）
          { t: 1.4, skill: "a11" }         // 观测行 2（窗口仍在 ⇒ 两条观测行必须同向）
        ]
      }, {
        chains: [0], tag: "healOff", setOverride: { "坎特蕾拉": "yinshi" },
        why: "「无治疗 ⇒ 不吃」档（与 healOn **逐行对齐**：只把治疗源 a21 换成 a01 第一段普攻，它不带 `heal` ⇒ 没有治疗事件）"
          + "⇒ 观测行 a11（惊醒伤害）**不该有** `set_yin_atk_坎特蕾拉`、伤害差 = 攻击桶差（绝对值，D243）。"
          + "这一半是「治疗事件真的在驱动乘区」的反证：把 `heal` 字段摘掉时，两臂应当拉平（C525 反向自证）。"
          + "⚠ 观测行特意不选 a31：a31（感知汲取）自己也带 `heal`（712+189%攻击），它会把「无治疗」那一臂当场治一次、"
          + "把后续行污染成与 healOn 同值（v486 第一版实测第二观测行两臂逐位相同 85406.984）。",
        rows: [
          { t: 0.5, skill: "a01" },        // 无治疗
          { t: 1.0, skill: "a11" },        // 观测行 1
          { t: 1.4, skill: "a11" }         // 观测行 2
        ]
      },
      // ============================================================
      // ★ parallel/dmg-cardo-c3：补 z11 输出轴与蜃境 8 秒窗内/窗外对照卡。
      //   窗本身当前没有乘区读者 ⇒ 两臂伤害可相同；卡的作用是让 z11 开窗行与观测时刻进入
      //   baseline/指纹口径，窗口真值由 C748/C751 的资源读数守，不拿伤害差冒充窗口证据。
      // ============================================================
      {
        chains: [1], tag: "ktlZ11",
        why: "浮潜幻海 z11 输出轴：z11@1 开蜃境窗，随后 a31@5（窗内）与 a31@10（窗外）均留在轴卡口径。",
        rows: [
          { t: 1.0, skill: "z11" },
          { t: 5.0, skill: "a31" },
          { t: 10.0, skill: "a31" }
        ]
      }, {
        chains: [1], tag: "ktlShelIn",
        why: "蜃境窗内：z11@1 ⇒ 窗尾 9；观测 a31@5。窗口真值由 test-engine C748/C751 读取。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "z11" },
          { t: 5.0, skill: "a31" }
        ]
      }, {
        chains: [1], tag: "ktlShelOut",
        why: "蜃境窗外对照：同一 a01@0.5 / z11@1，只把观测行移到 a31@10（> 窗尾 9）。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "z11" },
          { t: 10.0, skill: "a31" }
        ]
      }]
    }
  },
  {
    chr: "守岸人",
    pending: true,
    why: "抓「延奏双联合相 全队全伤加深15%」+「星域 暴击/爆伤 按上限近似」+「C6 洞悉挂 r1（v380 从 e41 改正）」+「shou_edeep 删除后不留残留」",
    cases: ["a1", "e01", "e41", "r1"],
    comps: [
      {
        id: "comp/守岸人~菲比/e01/withOutro",
        target: "菲比", targetSkill: "e01", panels: ["守岸人", "菲比"], chains: { 守岸人: 0, 菲比: 0 },
        axis: [{ t: 0.5, chr: "守岸人", skill: "延1" }, { t: 1.5, chr: "菲比", skill: "e01" }],
        soloAxis: [{ t: 1.5, chr: "菲比", skill: "e01" }],
        expectRange: [1.15, 1.6],
        note: "延奏 双联合相「队伍中的角色全伤害加深15%/30s」→ 队友菲比吃；同一条 延1 还会开星域（全队暴击+12.5%/爆伤+25% 按上限近似）→ 比值上限高于 1.15"
      },
      {
        id: "comp/守岸人~菲比/e01/noOutro",
        target: "菲比", targetSkill: "e01", panels: ["守岸人", "菲比"], chains: { 守岸人: 0, 菲比: 0 },
        // ★ 两臂都让守岸人「动一次」：她的声骸常驻是全队攻击+10%（`shou_echo_atk`，触发条件「任意」技能），
        //   若对照臂让守岸人完全不出手，那个 +10% 会消失 → 比值会假高 1.042（v380 第一版就踩了）。
        //   改成「延1 前置 vs a1 前置」，两臂只差「延奏 15% 全伤加深 + 星域双暴」。
        axis: [{ t: 0.5, chr: "守岸人", skill: "延1" }, { t: 1.5, chr: "菲比", skill: "e01" }],
        soloAxis: [{ t: 0.5, chr: "守岸人", skill: "a1" }, { t: 1.5, chr: "菲比", skill: "e01" }],
        // ★ v586 下限改口（浮点容差，不是「把区间放宽到绿」）：
        //   本卡两臂的面板完全相同（守岸人 延1 vs a1 各动一次，`shou_echo_atk` 全队攻击+10% 两臂都有），
        //   唯一的机制差 = 延奏【双联合相】的全伤害加深 15%（`shou_deep`，deepMult 1.15）。
        //   **延1 不展开星域**（v382 起的裁定：星域只由共鸣解放 r01 展开）⇒ 吃臂没有星域双暴，
        //   比值理论上**恰等于 1.15**；实测 1.150000114 / 1.149999891 两种尾差都出现过（分母是 7 段命中的
        //   浮点求和）。旧下限写的正是 1.15，于是「理论值本身」会随浮点方向被判红 ⇒ 下限降到 1.1495
        //   只吸收浮点噪声：加深失效会掉回 1.0、星域被误开会长到 1.6+（上限 1.8 保留作护栏）。
        expectRange: [1.1495, 1.8],
        note: "「吃/不吃」对照组：延奏前置换普攻 a1 → 全队攻击+10% 两臂都有（抵消），只剩「延奏15%加深」这一档 ⇒ 比值理论值 = 1.15（v586 起下限 1.1495：只容浮点噪声，机制失效仍判红）。星域不由延1 展开（v382），上限 1.8 留作「星域被误开」的护栏"
      },
      {
        id: "comp/守岸人/a1/afterOutro",
        target: "守岸人", targetSkill: "a1", panels: ["守岸人"], chains: { 守岸人: 0 },
        axis: [{ t: 0.5, chr: "守岸人", skill: "延1" }, { t: 1.5, chr: "守岸人", skill: "a1" }],
        soloAxis: [{ t: 1.5, chr: "守岸人", skill: "a1" }],
        expectRange: [1.15, 1.6],
        note: "她自己也要吃延奏那 15% 加深（deepMult 1.15），以及星域的双暴"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a1", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "a1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.5, chr: "守岸人", skill: "a1" },
        { t: 1.0, chr: "守岸人", skill: "a2" },
        { t: 1.5, chr: "守岸人", skill: "a3" },
        { t: 2.0, chr: "守岸人", skill: "z1" },
        { t: 3.0, chr: "守岸人", skill: "r01" },
        { t: 3.5, chr: "守岸人", skill: "e01" },
        { t: 4.5, chr: "守岸人", skill: "e41" },
        { t: 5.5, chr: "守岸人", skill: "r1" },
        { t: 6.5, chr: "守岸人", skill: "延1" }
      ],
      // ★ parallel/dmg-r4-shouan-card（2026-12-12）：补一张【坍缩核演化】输出轴。
      //   守的是什么：`dmg-r4-followup` 接上的「6 秒到期自动演化」与「演绎 e21 / 衍变 e31 立即演化」
      //   会**追加 e11（耀星·蝶）段**——纯资源断言（C815/C824）只能证明资源流水，
      //   证明不了「派生段真的进了伤害账」；本卡把这条链路的伤害额也钉进基准。
      //   轴的设计（每一行都是证明对象，改轴 = 改证明对象）：
      //     · a1@1 + a2@2：`shTshHit=1` ⇒ 各生成 1 枚（同批，计时起点被刷新到 2）；
      //     · a3@8：**刚好满 6 秒**（8 = 2 + 6）⇒ 到期清算把 2 枚一起演化成 2 只蝶，然后本行自己再生成 1 枚；
      //     · a4@9：再生成 1 枚（场上 2 枚）；
      //     · e21@10：演绎「使所有坍缩核立即演化」⇒ 2 只蝶（不等 6 秒）；
      //     · 空1@11 + 空1@12：各 1 枚（空中攻击「生成1枚」是原文给数，与 `shTshHit` 无关）；
      //     · e31@13：衍变「使所有坍缩核立即演化」⇒ 2 只蝶。
      //   整轴应出现 **6 段 e11**（2 到期 + 2 演绎 + 2 衍变）；`tshEvo` 终值同为 6。
      extra: [{
        chains: [0], tag: "tshEvo",
        axisIn: { shTshHit: 1 },
        why: "【坍缩核演化】输出轴（链 0）：普攻每次生成 1 枚 —— ① a1@1 / a2@2 同批，a3@8 触发「6 秒到期」清算"
          + "（2 只耀星·蝶）；② a4@9 再生成 1 枚，e21@10「演绎·所有坍缩核立即演化」（1 只）；"
          + "③ 空1@11 / 空1@12 各 1 枚，e31@13「衍变·立即演化」（2 只）。整轴 6 段 e11。"
          + "判据口径：派生段是 `append`（`mechAppend:true`、`by:owner` 算守岸人），不是乘区——"
          + "本卡守的是「派生真的进伤害账」，不是「乘区有没有多给」。",
        rows: [
          { t: 1.0, skill: "a1" },
          { t: 2.0, skill: "a2" },
          { t: 8.0, skill: "a3" },
          { t: 9.0, skill: "a4" },
          { t: 10.0, skill: "e21" },
          { t: 11.0, skill: "空1" },
          { t: 12.0, skill: "空1" },
          { t: 13.0, skill: "e31" }
        ]
      }]
    }
  },
  {
    chr: "釉瑚",
    pending: true,
    why: "抓「固有珠玑 冷凝+15%/14s」+「C6 千秋一枕 去手动门（奇珍赏触发 满4层60%）」+「诗中物组合 yhState（对偶/联珠，2链×2）」+「专武 擎渊怒涛」",
    cases: ["e11", "e02", "r1", "变1"],
    comps: [
      {
        id: "comp/釉瑚/e11/vs-noCharm",
        target: "釉瑚", targetSkill: "e11", panels: ["釉瑚"], chains: { 釉瑚: 0 },
        axis: [{ t: 0.5, chr: "釉瑚", skill: "e02" }, { t: 1.0, chr: "釉瑚", skill: "e03" },
                { t: 1.5, chr: "釉瑚", skill: "e02" }, { t: 2.0, chr: "釉瑚", skill: "e02" },
                { t: 3.0, chr: "釉瑚", skill: "e11" }],
        soloAxis: [{ t: 3.0, chr: "釉瑚", skill: "e11" }],
        // ★ v458（M2d A-14）yh_combo 已从倍率区改回增伤区（原文 1106.json 诗中物「造成的伤害提升70%/175%」），
        //   人工区间按 D187 **自算改口**（不是抄实测；探针 .jxai\tmp\v458\p32_range_derive.mjs 逐击读 detail.dmgMult）：
        //     中侧（不吃）增伤乘数 = dmgMult **1.899**（本卡 soloAxis 那一击自带，= 1 + 专武擎渊怒涛 + 套装 + 突破等 0.899）
        //     吃侧 = 1.899 + 1.75(联珠) = 3.649 ⇒ 比值 = 3.649 ÷ 1.899 = **1.921538…**
        //     旧口径是倍率半条：比值 = 1 + 1.75 = 2.75（与 dmgMult 无关）⇒ 旧区间 [2.0, 3.2] 作废
        //   新区间 = 自算值 ±3% → **[1.86, 1.98]**
        // ★ v475（凝夜白霜接线）再改口一次，仍按 D187 **自算**（不抄实测）：
        //   釉瑚穿 nybs、e11 自己就开窗（`castTypes:["重击"]` ⇒ 触发类型并集命中）⇒ **两侧各 +0.30**：
        //     中侧 1.899 → **2.199**；吃侧 2.199+1.75 = **3.949** ⇒ 比值 = 3.949 ÷ 2.199 = **1.795816…**
        //   （旧 1.921539 = 3.649/1.899，只差 nybs 这一条 +0.30；这里写的是「同一实现下两侧同时 +0.30」的算术关系）
        // ★ v476（J-32 改真层数）第三次改口，仍按 D187 **自算**：本轴前 4 行全是**共鸣技能**（e02/e03），
        //   e11 自己是第一条「重击」施放 ⇒ `phase:"after"` 契约下**触发那一击不吃层**，吃/中两侧的 e11 都是 **0 层**
        //   ⇒ nybs 项 δ = 0 ⇒ 比值回到 (1.899+1.75)/1.899 = **1.921539…**（v475 那个 +0.30 两侧同加已作废）
        expectRange: [1.86, 1.98],
        note: "四个吉兆（三同一异 → 联珠 伤害提升175%）→ 诗中物 e11 的**增伤桶** +1.75（v458 起，原文无「倍率」二字）；"
          + "比值自算 = (1.899+1.75)/1.899 = 3.649/1.899 = 1.921539（v476 起：nybs 改真层数，本轴 e11 之前没有普攻/重击、"
          + "e11 自己那一下按 `after` 契约也不吃层 ⇒ 两侧 δ 都是 0）；0 链不含 C2 的「额外生效一次」。"
          + "旧区间 [2.0,3.2] 是倍率口径（×2.75）标的、[1.74,1.85] 是 v475「两侧各 +0.30」的满层口径，均已作废"
      },
      {
        id: "comp/釉瑚/e11/vs-noCharm-c2",
        target: "釉瑚", targetSkill: "e11", panels: ["釉瑚"], chains: { 釉瑚: 2 },
        axis: [{ t: 0.5, chr: "釉瑚", skill: "e02" }, { t: 1.0, chr: "釉瑚", skill: "e03" },
                { t: 1.5, chr: "釉瑚", skill: "e02" }, { t: 2.0, chr: "釉瑚", skill: "e02" },
                { t: 3.0, chr: "釉瑚", skill: "e11" }],
        soloAxis: [{ t: 3.0, chr: "釉瑚", skill: "e11" }],
        // ★ v458 同上改口：2 链「额外生效一次」→ 提升值 1.75×2 = 3.5 ⇒ 比值 = (1.899+3.5) ÷ 1.899 = **2.843075…**
        //   （旧口径倍率 ×(1+3.5)=4.5 ⇒ 旧区间 [3.4, 5.0] 作废）；新区间 = 自算值 ±3% → **[2.76, 2.93]**
        // ★ v475 同上再改口（D187 自算）：两侧各 +0.30（nybs）⇒ 中侧 2.199、吃侧 2.199+3.5 = 5.699
        // ★ v476 同上改回（D187 自算）：本轴 e11 之前没有普攻/重击、e11 那一下按 `after` 契约也不吃层 ⇒ 两侧 δ = 0
        //   ⇒ 比值 = (1.899+3.5)/1.899 = **2.843075…**；新区间 = ±3% → **[2.76, 2.93]**
        expectRange: [2.76, 2.93],
        note: "2 链「对偶/联珠/合说 额外生效一次」→ 联珠 1.75×2 = 3.5 加进**增伤桶** ⇒ 比值 (1.899+3.5)/1.899"
          + " = 5.399/1.899 = 2.843075（v476 起 nybs 是真层数、本轴两侧 δ 都是 0；v458 起不再走倍率口径）"
          + "；与 0 链那张成对 = 链门对照。旧 [3.0,5.0] 是倍率口径 ×4.5、[2.51,2.67] 是 v475「两侧各 +0.30」的满层口径，均已作废"
      },
      {
        id: "comp/釉瑚/a1/vs-noCharm",
        target: "釉瑚", targetSkill: "a1", panels: ["釉瑚"], chains: { 釉瑚: 0 },
        axis: [{ t: 0.5, chr: "釉瑚", skill: "e02" }, { t: 1.0, chr: "釉瑚", skill: "e03" },
                { t: 1.5, chr: "釉瑚", skill: "e02" }, { t: 2.0, chr: "釉瑚", skill: "e02" },
                { t: 3.0, chr: "釉瑚", skill: "a1" }],
        soloAxis: [{ t: 3.0, chr: "釉瑚", skill: "a1" }],
        expectRange: [1.0, 1.2],
        note: "「不吃」对照组：组合加成只作用于诗中物 e11（onlySkills），普攻 a1 不该吃 175%（只可能吃奇珍赏触发的其它窗口）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e11", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "e11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e11", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ v476（112 号 J-32 = 改真层数）：三张成对卡
      //   ① `nyLazy` = 收益/套装门对照：同一套轴、只把套装换成 `xlls`（p2 同为「冷凝伤害提升10%」⇒ 2 件套
      //      差额为 0；p5 要【霜渐效应】/延奏，本轴两样都没有 ⇒ **完整惰性**，D258）⇒ 差额全部来自 nybs 5 件套。
      //   ② `ny2` / `ny3` = **层数门成对卡（2 层 vs 3 层）**：三连普攻 vs 四连普攻，逐行 `dmgMult`
      //      增量 0 / +0.10 / +0.20（`ny2`）/ +0.30（`ny3` 第 4 击）。v475 的「满 3 层 = 0.30」写法下
      //      这两张卡的**四行会是同一个数** ⇒ 这对卡就是「满层 vs 真层数」的鉴别点（D187 自算见 why）。
      extra: [
        {
          chains: [0], tag: "nyLazy", setOverride: { 釉瑚: "xlls" },
          why: "**收益/套装门对照**（v476）：与 `rotation/釉瑚@c0` 逐行相同，只把套装换成 `xlls`"
            + "（雪落无声之愿，p2 同为「冷凝伤害提升10%」⇒ 2 件套那一项两边相等；p5 要【霜渐效应】/延奏，"
            + "本轴都没有 ⇒ 一条都不给）。差额 = nybs 5 件套的真层数收益（**绝对值判据**，D243）",
          rows: [
            { t: 0.5, chr: "釉瑚", skill: "e02" },
            { t: 1.0, chr: "釉瑚", skill: "e03" },
            { t: 1.5, chr: "釉瑚", skill: "e02" },
            { t: 2.0, chr: "釉瑚", skill: "e04" },
            { t: 2.8, chr: "釉瑚", skill: "e11" },
            { t: 3.6, chr: "釉瑚", skill: "r1" },
            { t: 4.4, chr: "釉瑚", skill: "变1" },
            { t: 5.2, chr: "釉瑚", skill: "a1" },
            { t: 5.8, chr: "釉瑚", skill: "z1" }
          ]
        },
        {
          chains: [0], tag: "ny2",
          why: "**层数门·2 层档**（v476）：三连普攻 = 第 1 击叠第 1 层（`phase:after` ⇒ 本击不吃）、"
            + "第 2 击吃 1 层、第 3 击吃 2 层 ⇒ 末行 `dmgMult` 比首行多 **0.20**。"
            + "与 `rotation/釉瑚@c0.ny3`（四连，末行多 0.30）成对 ⇒ 满层写法下两张卡逐行相等（鉴别点 = 绝对值）",
          rows: [
            { t: 0.5, chr: "釉瑚", skill: "a1" },
            { t: 1.0, chr: "釉瑚", skill: "a1" },
            { t: 1.5, chr: "釉瑚", skill: "a1" }
          ]
        },
        {
          chains: [0], tag: "ny3",
          why: "**层数门·3 层档**（v476）：四连普攻 ⇒ 第 4 击吃满 3 层（末行 `dmgMult` 比首行多 **0.30**）。"
            + "与 `.ny2` 成对：真层数下 `ny3` 末行比 `ny2` 末行多 0.10（同一个 `a1`、同一面板）；"
            + "v475 的满层写法下两卡四行逐行相等（D187：Δ 比值 = 1 + Δv / dmgMult_row）",
          rows: [
            { t: 0.5, chr: "釉瑚", skill: "a1" },
            { t: 1.0, chr: "釉瑚", skill: "a1" },
            { t: 1.5, chr: "釉瑚", skill: "a1" },
            { t: 2.0, chr: "釉瑚", skill: "a1" }
          ]
        },
        // ★ v592（112 号 J-118）：延奏【鉴珍】的**吃/不吃成对轴**（同一条轴、只差 釉瑚 延1 那一步）。
        //   原文（`_appfeng-cache\1106.json` skill[5]，逐字）：「下一位登场角色的协同攻击伤害加深100%，效果持续28秒。」
        //   ⇒ 受益面 = **下一位登场角色**（`forNext`）；作用面 = 只对 `sd.coop` 的协同攻击（`onlyCoop`）⇒
        //     折枝的墨鹤（a11/a12，`backstage:true` 的后台派生）吃 +1.00，而同轴的普攻 a01 一位不动。
        //   ⚠ 故意不写 `scope:"onfield"`：协同伤害多半是后台派生（墨鹤/雷痕），原文限制的是「谁的协同」不是「在不在场」。
        {
          chains: [0], tag: "jzCoop", extraPanels: ["折枝"],
          why: "【鉴珍】**吃侧**（v592 / J-118）：釉瑚 延1 → 下一位登场角色 折枝 的协同攻击（墨鹤 a11）增伤 +1.00、28 秒；"
            + "同轴的非协同行（a01）不受影响。与 `rotation/釉瑚@c0.jzNone`（同一轴删掉延1）成对："
            + "两张卡的差额必须**只**落在协同行上（D205：闸跑绿 ≠ 闸看见了）。",
          rows: [
            { t: 0.5, chr: "釉瑚", skill: "延1" },
            { t: 1.0, chr: "折枝", skill: "r1" },
            { t: 2.0, chr: "折枝", skill: "a01" },
            { t: 3.0, chr: "折枝", skill: "a01" },
            { t: 4.0, chr: "折枝", skill: "a01" }
          ]
        },
        {
          chains: [0], tag: "jzNone", extraPanels: ["折枝"],
          why: "【鉴珍】**不吃侧**（v592 / J-118）：同一条轴删掉 釉瑚 延1 ⇒ 没有那份延奏窗，墨鹤与普攻都回到本底。"
            + "与 `.jzCoop` 成对 —— 差值是唯一不变量（绝对值会随折枝面板/套装漂移）。",
          rows: [
            { t: 1.0, chr: "折枝", skill: "r1" },
            { t: 2.0, chr: "折枝", skill: "a01" },
            { t: 3.0, chr: "折枝", skill: "a01" },
            { t: 4.0, chr: "折枝", skill: "a01" }
          ]
        }
      ],
      rows: [
        { t: 0.5, chr: "釉瑚", skill: "e02" },
        { t: 1.0, chr: "釉瑚", skill: "e03" },
        { t: 1.5, chr: "釉瑚", skill: "e02" },
        { t: 2.0, chr: "釉瑚", skill: "e04" },
        { t: 2.8, chr: "釉瑚", skill: "e11" },
        { t: 3.6, chr: "釉瑚", skill: "r1" },
        { t: 4.4, chr: "釉瑚", skill: "变1" },
        { t: 5.2, chr: "釉瑚", skill: "a1" },
        { t: 5.8, chr: "釉瑚", skill: "z1" }
      ]
    }
  },
  {
    chr: "椿",
    pending: true,
    why: "抓「重击·修枝 视为普攻伤害（type 普攻 / 施放 重击）」+「C3 芳华绽烬倍率+50%」+「C5 延奏缠绕倍率+68%」+「C2 一日花倍率+120%」+「专武 裁春」",
    // ★ v468（112 号 §7.3-④ 经理裁决 = 补全 `chun_set5` 的触发面）：沉日劫明 5 件套 p5 原文
    //   「使用**普攻或重击**时，湮灭伤害提升7.5%…」⇒ 触发面是椿**全部**普攻/重击技能。
    //   旧名单漏了 `空1`（空中攻击 131.22%）、`s1`（闪避反击 298.2%）、`a32`（永生花 1262.45%）——
    //   项目口径「空中攻击/闪避反击算普攻」（`html` 技能通用归属注释 + TYPE_OVERRIDE）。
    //   为什么必须补三张单技能卡：椿现有 4 张输出轴**第一行都是 z1**（t=0.5 就把 15 秒窗开了），
    //   后面 a32 等就算在白名单外也照样落在窗内 ⇒ 实测轴卡对这三条漏项**全 0 数字差**（113 号 §7「跑绿≠看见」）。
    //   单技能卡只有一行、没有前置开窗 ⇒ 只有该技能自己在白名单里才会吃到（改前 0 条、改后有）。
    cases: ["z1", "a21", "a31", "a32", "空1", "s1", "r1", "延1"],
    comps: [
      {
        id: "comp/椿/z1/afterBianzou-c4",
        target: "椿", targetSkill: "z1", panels: ["椿"], chains: { 椿: 4 },
        axis: [{ t: 0.5, chr: "椿", skill: "变1" }, { t: 1.5, chr: "椿", skill: "z1" }],
        soloAxis: [{ t: 1.5, chr: "椿", skill: "z1" }],
        expectRange: [1.15, 1.7],
        note: "4 链「施放变奏后队伍普攻伤害+25%/30s」：修枝是**普攻伤害**（v380 改 type 普攻）→ 必须吃到；另有 1 链变奏后爆伤+28% 同时开。" +
          "★ v390 B12：椿的突破（攻击 12% + 爆伤 16%）现在真进加算池 → 这两个「+25%/+28%」的相对增量被稀释，" +
          "实测 ×1.1935（改前 ×1.2127），人工区间下界由 1.20 放宽到 1.15（判据仍是「明显 > 1 = 确实吃到了」，0 链对照组仍精确 =1）"
      },
      {
        id: "comp/椿/z1/afterBianzou-c0",
        target: "椿", targetSkill: "z1", panels: ["椿"], chains: { 椿: 0 },
        axis: [{ t: 0.5, chr: "椿", skill: "变1" }, { t: 1.5, chr: "椿", skill: "z1" }],
        soloAxis: [{ t: 1.5, chr: "椿", skill: "z1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：0 链没有 1 链爆伤/4 链普攻 → 变奏前置不该改修枝一个数"
      },
      {
        id: "comp/椿~赞妮/z13/withBianzou-c4",
        target: "赞妮", targetSkill: "z13", panels: ["椿", "赞妮"], chains: { 椿: 4, 赞妮: 0 },
        axis: [{ t: 0.5, chr: "椿", skill: "变1" }, { t: 1.5, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 1.5, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：椿 4 链给的是**普攻**伤害+25%（全队），赞妮 z13 是重击伤害 → 一位不变（守的是「按伤害类型过滤」）"
      },
      {
        id: "comp/椿~赞妮/a1/withBianzou-c4",
        target: "赞妮", targetSkill: "a1", panels: ["椿", "赞妮"], chains: { 椿: 4, 赞妮: 0 },
        axis: [{ t: 0.5, chr: "椿", skill: "变1" }, { t: 1.5, chr: "赞妮", skill: "a1" }],
        soloAxis: [{ t: 1.5, chr: "赞妮", skill: "a1" }],
        expectRange: [1.1, 1.3],
        note: "同上但目标换成**普攻** a1（赞妮的普攻 code 是 a1/a2/a3…，a01 不是技能）→ 必须吃到 +25%（与上一条配成吃/不吃一对）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z1", label: "属性增伤 +10%" },
      { zone: "skill", value: 0.15, skill: "z1", label: "普攻技能增伤 +15%" },
      { zone: "cdm", value: 0.2, skill: "z1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ============================================================
      // ★ v483（套装线收口 · `yyynzw` 幽夜隐匿之帷）：**收益卡 + 完整惰性对照**成对
      //   p5 前半（`data\声骸-套装.js:27`）「角色触发延奏技能离场时，额外对周围敌人造成 **480%** 的湮灭伤害，
      //   该伤害为延奏技能伤害」—— 通用声明块 `DATA_STATES_GENERIC` 的 `id:"yyynzw_p5"`（`whenSet:"yyynzw"`）
      //   把它实例化到**每一个**穿这套的角色身上；今天官方 spec 穿它的是丹瑾 / 坎特蕾拉（卡网 `spec.set`）。
      //   椿**不在**名单里（湮灭主 C、官方 spec = 沉日劫明）⇒ 复制/绑角色写法下她穿这套一点收益都没有。
      //   ⚠ 对照套装 `chenri`（沉日劫明）必须**完整惰性**（D258）：它的 p2 与 yyynzw **同为「湮灭伤害提升10%」**
      //     （2 件套差额 0），p5 只在「普攻 / 重击」触发 ⇒ 下面三行（r1 共鸣解放 / 变1 变奏 / 延1 协奏）
      //     **一条都不触发**。**不许拿 `mlhy` 当对照**：它只有 p3、没有 p2 ⇒ 会凭空多出 10% 湮灭。
      //   鉴别点 = **整轴绝对值**（D243）：差额恰好是延1 那一击追加的 480% 湮灭（换算关系见报告 §4）。
      // ============================================================
      extra: [
        {
          chains: [0], tag: "yyWear", setOverride: { 椿: "yyynzw" },
          rows: [
            { t: 0.5, skill: "r1" },
            { t: 2.0, skill: "变1" },
            { t: 3.0, skill: "延1" }
          ],
          why: "**收益卡（v483）**：椿穿【幽夜隐匿之帷】—— 她不在该套的穿戴者名单里（丹瑾 / 坎特蕾拉）。"
            + "通用写法（`whenSet` 按受益者实例化）之后，她施放延奏（`延1`）时同样会追加那次 **480% 的湮灭伤害**；"
            + "对照侧 = `yyLazy`（同一条轴、只把套装换成 `chenri`，2 件套同为「湮灭伤害提升10%」⇒ 差额全部来自 p5 前半）。"
            + "⚠ 后半「并使**下一个登场角色**湮灭属性伤害加成提升15%，持续15秒」= 队伍型 `forNext`，本批**未接**"
            + "（按派单硬约束停下报经理，登记 112 号 J-44）⇒ 本卡的数字里**不含**任何 forNext 项。"
        },
        {
          chains: [0], tag: "yyLazy", setOverride: { 椿: "chenri" },
          rows: [
            { t: 0.5, skill: "r1" },
            { t: 2.0, skill: "变1" },
            { t: 3.0, skill: "延1" }
          ],
          why: "`yyWear` 的**对照侧**：与 `yyWear` 逐行相同，只把套装换成 `chenri`（沉日劫明）—— "
            + "p2 与 yyynzw **同为「湮灭伤害提升10%」**（2 件套差额 0）、p5 只在「普攻 / 重击」触发，本轴三行都不触发 "
            + "⇒ **完整惰性**（D258）⇒ 两张卡的差额只剩「延1 追加 480% 湮灭」这一项（D243 的绝对值判据）。"
        }
      ],
      rows: [
        { t: 0.5, chr: "椿", skill: "z1" },
        { t: 1.2, chr: "椿", skill: "a01" },
        { t: 1.9, chr: "椿", skill: "a02" },
        { t: 2.6, chr: "椿", skill: "a11" },
        { t: 3.4, chr: "椿", skill: "a21" },
        { t: 4.2, chr: "椿", skill: "a31" },
        { t: 5.0, chr: "椿", skill: "a32" },
        { t: 6.0, chr: "椿", skill: "r1" },
        { t: 7.0, chr: "椿", skill: "变1" },
        { t: 8.0, chr: "椿", skill: "延1" }
      ]
      // ★ v474（112 号 J-31）：成对判据卡**没有**放进这张输出轴 —— 输出轴卡只装本角色的面板
      //   （`rotation.extraPanels` 会把「非本角色」的面板也装进**全部** 4 张既有轴卡里，代价是 4 张卡的内容抖动），
      //   而「两人同穿」需要两份真实面板 ⇒ 两张成对卡都做成 **comp 卡**（`comp/丹瑾~椿/z11/mateBothWear`
      //   ／`comp/丹瑾~椿/e11/mateTriggersMeNot`，见 丹瑾 的 comps），比值判据天然能鉴别
      //   （摘掉实例归属 ⇒ ×1 → ×1.230769 / ×1.30）。
    }
  },
  {
    chr: "灯灯",
    pending: true,
    why: "抓「C3 收窄到共鸣解放啾啾专送（v380 修正）」+「固有寻路 红灯导电+10%」+「固有奔赴」+「C2 无视20%防御」+「延奏 下一位共鸣技能加深38%」+「专武 浩境粼光」",
    cases: ["a21", "a01", "a41", "r1", "a32"],
    comps: [
      {
        id: "comp/灯灯~菲比/e01/withOutro",
        target: "菲比", targetSkill: "e01", panels: ["灯灯", "菲比"], chains: { 灯灯: 0, 菲比: 0 },
        axis: [{ t: 0.5, chr: "灯灯", skill: "延1" }, { t: 1.5, chr: "菲比", skill: "e01" }],
        soloAxis: [{ t: 1.5, chr: "菲比", skill: "e01" }],
        expectRange: [1.3, 1.45],
        note: "延奏 护航「下一位登场角色共鸣技能伤害加深38%/10s」→ 菲比 e01 是共鸣技能，deepMult 应为 1.38"
      },
      {
        id: "comp/灯灯~菲比/a01/withOutro",
        target: "菲比", targetSkill: "a01", panels: ["灯灯", "菲比"], chains: { 灯灯: 0, 菲比: 0 },
        axis: [{ t: 0.5, chr: "灯灯", skill: "延1" }, { t: 1.5, chr: "菲比", skill: "a01" }],
        soloAxis: [{ t: 1.5, chr: "菲比", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：延奏只加深**共鸣技能**，普攻 a01 必须一位不变（这条守的就是「按技能类型过滤」别写成全伤加深）"
      },
      {
        id: "comp/灯灯/a01/afterA41",
        target: "灯灯", targetSkill: "a01", panels: ["灯灯"], chains: { 灯灯: 0 },
        axis: [{ t: 0.5, chr: "灯灯", skill: "a41" }, { t: 1.0, chr: "灯灯", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "灯灯", skill: "a01" }],
        expectRange: [1.089, 1.156],
        note: "固有 奔赴「施放强化·前扑/强化·后撤时 5 秒内攻击+10%」→ 紧随的 a01 吃。"
          + "★ v471 改口（D187 自算，不是抄实测）：a41 是**共鸣技能**，v471 接的【彻空冥雷】5 件套第 2 层（导电 +15%）"
          + "只在**吃侧**开（对照组 solo 只有 a01）⇒ 新比值 = 1.03662 × (1.82 + 0.15)/1.82 = 1.03662 × 1.0824176 = **1.122056**"
          + "（1.82 = 灯灯 a01 的增伤桶底，实测 detail.dmgMult 逐位核对；比例子 0.15 只来自 ckml_p5b）。"
          + "区间按 D187① 的 ±3% 相对容差取 ⇒ [1.089, 1.156]。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a21", label: "全伤加深 +10%" },
      { zone: "def", value: 0.1, skill: "a21", label: "无视防御 +10%" },
      { zone: "cdm", value: 0.2, skill: "a21", label: "暴击伤害 +20%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.5, chr: "灯灯", skill: "a01" },
        { t: 1.2, chr: "灯灯", skill: "a11" },
        { t: 2.0, chr: "灯灯", skill: "a21" },
        { t: 2.7, chr: "灯灯", skill: "a22" },
        { t: 3.4, chr: "灯灯", skill: "a23" },
        { t: 4.2, chr: "灯灯", skill: "z01" },
        { t: 5.0, chr: "灯灯", skill: "a41" },
        { t: 5.8, chr: "灯灯", skill: "a51" },
        { t: 6.6, chr: "灯灯", skill: "r1" },
        { t: 7.4, chr: "灯灯", skill: "变1" },
        { t: 8.2, chr: "灯灯", skill: "延1" },
        { t: 8.8, chr: "灯灯", skill: "a32" }
      ]
    }
  },
  {
    chr: "折枝",
    pending: true,
    why: "抓「墨鹤协同 auto（21/27 只、排程不变）」+「C1/C3/挥毫/极意普攻 的触发点」+「C5 墨鹤140% / C6 白鹤120%」+「延奏 提白：冷凝加深20% + 共鸣技能加深25%」+「专武 琼枝冰绡」",
    cases: ["e01", "e11", "e21", "a11", "z11"],
    comps: [
      {
        id: "comp/折枝~凌阳/e01/withOutro",
        target: "凌阳", targetSkill: "e01", panels: ["折枝", "凌阳"], chains: { 折枝: 0, 凌阳: 0 },
        axis: [{ t: 0.5, chr: "折枝", skill: "延1" }, { t: 1.5, chr: "凌阳", skill: "e01" }],
        soloAxis: [{ t: 1.5, chr: "凌阳", skill: "e01" }],
        expectRange: [1.40, 1.50],
        note: "「吃」：延奏【提白】「下一位登场角色冷凝伤害加深20%，共鸣技能伤害加深25%，持续14秒」——凌阳 e01 是冷凝+共鸣技能，两条都吃。v383 B8 补的就是那 20% 冷凝加深（此前全库 0 条目）。★ 面板按官方套装「高天共奏之曲」出（项目手写配装是轻云出月，见 panel.handConfig）"
      },
      {
        id: "comp/折枝~凌阳/a01/withOutro",
        target: "凌阳", targetSkill: "a01", panels: ["折枝", "凌阳"], chains: { 折枝: 0, 凌阳: 0 },
        axis: [{ t: 0.5, chr: "折枝", skill: "延1" }, { t: 1.5, chr: "凌阳", skill: "a01" }],
        soloAxis: [{ t: 1.5, chr: "凌阳", skill: "a01" }],
        expectRange: [1.19, 1.21],
        note: "「少吃」对照组：普攻只吃冷凝加深 20%，**不吃**「共鸣技能伤害加深25%」（实测 ×1.2000 —— 守「按技能类型过滤」，别写成全伤加深）"
      },
      {
        id: "comp/折枝/e11/afterE21",
        target: "折枝", targetSkill: "e11", panels: ["折枝"], chains: { 折枝: 0 },
        axis: [{ t: 1.0, chr: "折枝", skill: "e21" }, { t: 5.0, chr: "折枝", skill: "e11" }],
        soloAxis: [{ t: 5.0, chr: "折枝", skill: "e11" }],
        // v385 Q6：琼枝冰绡的 12%/层 改成「施放共鸣技能后 6 秒内的真实层数 + 只在自身在场时」之后，
        //   这条臂（e21 后在 12% 窗口内）比「只有 e11 的 solo 臂」多出 1 层 12% → 比值 1.0874 → **1.176471**
        // ★ v432：固有【挥毫】从「按满 3 层写死」改成真层数 → e21 只给 **1 层 6% 攻击**（以前给满 18%）
        //   ⇒ 这条臂多出来的那部分变小：×1.176471 → **×1.204601**（琼枝那 1 层 12% 不变，变的只是挥毫那半）
        expectRange: [1.18, 1.23],
        note: "共鸣回路原文「极意·神来之笔…并且让折枝的普攻伤害加成提升18%，持续27秒」→ 神来之笔（伤害类型=普攻）吃；18% 进**加算池**所以比值是 ×1.0874 而不是 ×1.18；v432 起挥毫按真层数（e21 = 1 层 6%）"
      },
      {
        id: "comp/折枝/e01/afterE21",
        target: "折枝", targetSkill: "e01", panels: ["折枝"], chains: { 折枝: 0 },
        axis: [{ t: 1.0, chr: "折枝", skill: "e21" }, { t: 5.0, chr: "折枝", skill: "e01" }],
        soloAxis: [{ t: 5.0, chr: "折枝", skill: "e01" }],
        // ★ v432：挥毫按真层数（e21 → 1 层 6% 攻击）→ 这条臂涨的知识 6% 而不是 18%：×1.05 → **×1.023911**
        expectRange: [1.01, 1.04],
        note: "「不吃」对照：以形写神是**共鸣技能**，极意那 18% 普攻加成按类型不该落到它身上；这里涨的只是固有【挥毫】的攻击（v432 起 1 层 6%；C265 用「压掉挥毫后 ×1.0000」把两条分开）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e11", label: "暴击伤害 +20%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.2, chr: "折枝", skill: "r1" },
        { t: 1.6, chr: "折枝", skill: "a01" },
        { t: 2.2, chr: "折枝", skill: "a02" },
        { t: 2.8, chr: "折枝", skill: "a03" },
        { t: 3.6, chr: "折枝", skill: "e01" },
        { t: 4.4, chr: "折枝", skill: "e01" },
        { t: 5.2, chr: "折枝", skill: "a01" },
        { t: 7.0, chr: "折枝", skill: "变1" },
        { t: 8.0, chr: "折枝", skill: "e11" },
        { t: 9.0, chr: "折枝", skill: "e21" },
        { t: 10.0, chr: "折枝", skill: "q" },
        { t: 11.0, chr: "折枝", skill: "z01" },
        { t: 12.0, chr: "折枝", skill: "a01" },
        { t: 13.0, chr: "折枝", skill: "e01" },
        { t: 14.0, chr: "折枝", skill: "a02" },
        { t: 15.0, chr: "折枝", skill: "a03" }
      ]
    }
  },
  {
    chr: "相里要",
    pending: true,
    // ★ v385 Q1：延1（链式）按原文改成跨角色追击后，延奏**自身没有伤害** → 单技能卡语义就是 0（expectZero）
    zeroCases: ["延1"],
    why: "抓「C1 万方法则 6 段衍构模体」+「C2/C3 触发点与 24 秒窗口」+「C5/C6 倍率」+「固有睿知 导电+5%×4层」+「专武 诸方玄枢（v383 新登记）」",
    cases: ["e01", "e11", "e21", "r1", "延1"],
    comps: [
      {
        id: "comp/相里要/e21/afterR1",
        target: "相里要", targetSkill: "e21", panels: ["相里要"], chains: { 相里要: 3 },
        axis: [{ t: 0.5, chr: "相里要", skill: "r1" }, { t: 3.0, chr: "相里要", skill: "e21" }],
        soloAxis: [{ t: 3.0, chr: "相里要", skill: "e21" }],
        // v385 Q2：C1 的 6 段衍构模体改为「随万方法则倍率放大」后，C3 的 +63% 也落到这 6 段上
        //   → 比值 1.40 → **1.63**（实测 ×1.630000，53 号 §4 Q2 的预测 +10,200.8 同源）
        // ★ v449（111 号 §6.1 武器 trig 施放判据最小修）**人工区间改口**：旧区间 [1.58,1.68] 是
        //   「武器口径并集」时期标定的 —— 那时**两侧都白拿**诸方玄枢的「施放共鸣解放 → 自身共鸣解放增伤 48%/8 秒」
        //   （对照组 e21 自己是「伤害类型=共鸣解放、施放类型=共鸣技能」，靠并集里伤害类型那一半触发）。
        //   修成只认施放类型后，**只有吃侧**（r1 是真·共鸣解放施放）还拿这 48% → 对照组掉 ×1/1.35827
        //   （实测 41370.304 → 30459.455），比值 ×1.63 → **×2.213881 = 1.63 × 1.35827**（吃侧 67433.596 一位不动）。
        //   新区间仍按旧口径的 ±3% 相对容差取（2.213881×0.97 ~ ×1.03 = 2.147 ~ 2.281，取整 2.15~2.28）。
        //   ⚠ 本卡的「隔离」语义因此变弱：现在隔开的是「C3 63% + 武器解放增伤 48%」两者（两者的触发点都是 r1，
        //     无法只用轴把它们分开）；纯窗口到期由 comp/相里要/e01/afterR1Expired 守（比值必须精确 1）。
        // ★ v458（M2d A-05）xly_c3_mult 已从倍率区改回增伤区（原文 1305.json C3「…伤害提升63%」，无「倍率」二字）
        //   ⇒ 人工区间按 D187 **自算改口**（不是抄实测）：
        //     中侧增伤乘数 = 1.34（固有睿知 导电 +20% + 专武诸方玄枢顶层全属性 +12% + 声骸/突破其余 0.02）
        //     吃侧增伤乘数 = 1.34 + 0.63(C3) + 0.48(专武「施放共鸣解放 → 共鸣解放增伤」) = **2.45** ⇒ 比值 = 2.45 ÷ 1.34 = **1.828358…**
        //     旧口径（C3 在倍率区）：(1.82 × 1.63) ÷ 1.34 = **2.213881** ⇒ 旧区间 [2.15, 2.28] 作废
        //   新区间 = 自算值 ±3% → **[1.77, 1.89]**（探针 .jxai\tmp\v458\p32_range_derive.mjs 逐击 detail.dmgMult 核对）
        // ★ v471 再改口（同样 D187 自算）：e21 是**共鸣技能**，v471 接的【彻空冥雷】5 件套第 2 层（导电 +15%）
        //   **两侧各自由自己的 e21 触发**，但两侧的桶底不同 ⇒ 比值随之变：
        //     吃侧 2.45 → **2.60**（+0.15）、中侧 1.34 → **1.49**（+0.15）⇒ 新比值 2.60 ÷ 1.49 = **1.744966…**
        //     （实测 detail.dmgMult 2.600 / 1.490 逐位核对；探针 `.jxai\tmp\v471\probe_comp.mjs`）
        //   新区间 = 1.744966 ±3% → **[1.69, 1.80]**。⚠ 本卡的「隔离」语义再弱一层：现在隔开的是
        //   「C3 63% + 武器解放增伤 48%」再加上「ckml 1 层 15% 在两侧不同桶底上的差」；纯窗口到期仍由
        //   comp/相里要/e01/afterR1Expired 守（比值必须精确 1）。
        // ★ v586：3C 主词条「导电增伤」在池子里（官方原文串「双导电伤害加成&导电伤害加成+攻击」本轮
        //   **按 Wu 21:46「先保留原配置」不自动取首选** ⇒ 这两槽仍按池外值 0 计），故比值维持 1.744966。
        //   等「多选串取首选」另批落地时，两侧桶底各 +0.60 ⇒ 比值将变成 3.20 ÷ 2.09 = 1.5311（已自算备用）。
        expectRange: [1.69, 1.80],
        note: "「吃」：C3【邃古的遗墟】「施放思维矩阵后…应刃/基本推衍/一相万殊/万方法则**伤害提升**63%，持续24秒」（v458 起落**增伤区**）＋专武解放增伤 48% ＋C2 爆伤30%。v383 把 C3 从「常驻」改成 r1 触发的 24 秒窗口"
      },
      {
        id: "comp/相里要/e01/afterR1Expired",
        target: "相里要", targetSkill: "e01", panels: ["相里要"], chains: { 相里要: 3 },
        axis: [{ t: 0.5, chr: "相里要", skill: "r1" }, { t: 30.0, chr: "相里要", skill: "e01" }],
        soloAxis: [{ t: 30.0, chr: "相里要", skill: "e01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照：r1 之后 30 秒，C3（24s）/C2（8s）/睿知（8s）三个窗口全部过期 → 基本推衍必须一位不变"
      },
      {
        id: "comp/相里要/r1/afterE01",
        target: "相里要", targetSkill: "r1", panels: ["相里要"], chains: { 相里要: 0 },
        axis: [{ t: 1.0, chr: "相里要", skill: "e01" }, { t: 5.0, chr: "相里要", skill: "r1" }],
        soloAxis: [{ t: 5.0, chr: "相里要", skill: "r1" }],
        // ★ v432：睿知改真层数 → e01 只给 1 层 5%（以前按满 4 层 20%）→ ×1.05 → **×1.027473**
        // ★ v471 改口（D187 自算）：e01 是**共鸣技能** ⇒ 【彻空冥雷】第 2 层（导电 +15%）只在**吃侧**开
        //   （对照组 solo 只有 r1，而 r1 是**共鸣解放**施放、不开层）⇒
        //     吃侧 1.34 + 0.05(睿知1层) + 0.15(ckml) = **2.02**（改前 1.87）、中侧 1.82 一位不动
        //     ⇒ 新比值 2.02 ÷ 1.82 = **1.109890…**（实测 detail.dmgMult 2.02 / 1.82；中侧伤害 58221.059 逐位不动）。
        //   新区间 = 1.109890 × (0.97 / 1.03) → **[1.08, 1.14]**。
        expectRange: [1.08, 1.14],
        note: "固有【睿知】「施放共鸣技能时，导电伤害加成提升5%，持续8秒，可叠加4层」→ v432 起按**真实层数**（e01 = 1 层 5%）；思维矩阵是导电伤害所以吃。★ v471：吃侧另加【彻空冥雷】第 2 层 15%（触发者就是那一记 e01、5 秒后仍在 15 秒窗内），对照侧的 r1 是共鸣解放施放 ⇒ 中侧不变 ⇒ 比值 1.87÷1.82 → 2.02÷1.82 = 1.109890"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "相里要", skill: "a1" },
        { t: 1.0, chr: "相里要", skill: "a2" },
        { t: 1.6, chr: "相里要", skill: "a3" },
        { t: 2.2, chr: "相里要", skill: "a5" },
        { t: 2.8, chr: "相里要", skill: "z1" },
        { t: 3.4, chr: "相里要", skill: "e01" },
        { t: 4.0, chr: "相里要", skill: "e11" },
        { t: 4.6, chr: "相里要", skill: "r1" },
        { t: 5.4, chr: "相里要", skill: "r2" },
        { t: 6.0, chr: "相里要", skill: "r3" },
        { t: 6.6, chr: "相里要", skill: "r5" },
        { t: 7.2, chr: "相里要", skill: "r6" },
        { t: 7.8, chr: "相里要", skill: "e21" },
        { t: 8.6, chr: "相里要", skill: "空11" },
        { t: 9.4, chr: "相里要", skill: "变1" },
        { t: 10.2, chr: "相里要", skill: "延1" },
        { t: 11.0, chr: "相里要", skill: "q" }
      ]
    }
  },
  // ============================================================
  //  v384 B9（今汐 / 长离）—— 两人都是 1.1 段
  //   今汐在预设队（今折守）里：本批唯一进轴改动 = 固有【凝神】→ C5 基线 1,121,524 → 1,134,156
  //   长离不在预设两队：本批补专武 + 链触发点 + 延奏/焰羽 → 只动她自己这几张卡
  //   ★ 两张卡都要守得住「本批新接的那几条」：
  //     今汐 → 韶光（e42 的资源列 0/50 对比卡）、C4 触发点（r1 也给队友）、C5 挂 r1、C6 两半、凝神（常驻，靠单技能卡倍率）
  //     长离 → 专武赫奕流明（白值/暴伤/谐振全部从 0 起来）、C1/C2 触发点、延奏两条、焰羽
  // ============================================================
  {
    chr: "今汐",
    pending: true,
    why: "韶光 resPerPoint（每点 44.54%）+ 上限 50 + 固有凝神 ×1.5 + C4 r1 触发 + C5 挂 r1 + C6 两半",
    cases: ["e42", "e11", "e31", "r1", "变1"],
    comps: [
      {
        id: "comp/今汐/e42/韶光0-vs-50",
        target: "今汐", targetSkill: "e42", panels: ["今汐"], chains: { 今汐: 0 },
        // ★ multiplier-pool-resources（2026-12-10）：【韶光】建真资源后，两臂改用**轴行起始值字段** `sg`
        //   （0 / 50）—— 旧写法「资源列 res:0」在真资源默认满值下不再是 0（填 0 = 不手填 ⇒ 读池子），
        //   两臂会一起变成 50 层、比值恒 1（本批实测 ×1.000000 掉出区间）。语义不变：只差「开场有几层韶光」。
        axis: [{ t: 1.0, chr: "今汐", skill: "e42", sg: 50 }],
        soloAxis: [{ t: 1.0, chr: "今汐", skill: "e42", sg: 0 }],
        expectRange: [7.3, 7.5],
        note: "【韶光】吃不吃：原文「消耗至多50点，每消耗1点使炳星倍率增加」（Lv10 = 44.54%/点）→ 50 层 = 347.92 + 2227 = 2574.92，比值 2574.92/347.92 ≈ 7.400"
      },
      {
        id: "comp/今汐~折枝/a01/C4-r1",
        target: "折枝", targetSkill: "a01", panels: ["今汐", "折枝"], chains: { 今汐: 4, zhe: 0 },
        axis: [{ t: 1.0, chr: "今汐", skill: "r1" }, { t: 9.0, chr: "折枝", skill: "a01" }],
        soloAxis: [{ t: 9.0, chr: "折枝", skill: "a01" }],
        expectRange: [1.05, 1.30],
        note: "4 链 C4 触发点：原文「施放共鸣解放移岁诛邪**或**共鸣技能惊龙破空时，附近队伍中所有角色全属性伤害加成提升20%」→ r1 也开窗（旧实现只认 e41）"
      },
      {
        id: "comp/今汐~折枝/a01/C4-e41",
        target: "折枝", targetSkill: "a01", panels: ["今汐", "折枝"], chains: { 今汐: 4, zhe: 0 },
        axis: [{ t: 1.0, chr: "今汐", skill: "e41" }, { t: 9.0, chr: "折枝", skill: "a01" }],
        soloAxis: [{ t: 9.0, chr: "折枝", skill: "a01" }],
        expectRange: [1.05, 1.30],
        note: "同一批的「另一条触发」对照：e41（惊龙破空·熠日）本来就能开窗 → 两条比值必须一致（都是 20% 全属性加深量级）"
      },
      {
        id: "comp/今汐~折枝/a01/C4-off",
        target: "折枝", targetSkill: "a01", panels: ["今汐", "折枝"], chains: { 今汐: 4, zhe: 0 },
        axis: [{ t: 1.0, chr: "今汐", skill: "a1" }, { t: 9.0, chr: "折枝", skill: "a01" }],
        soloAxis: [{ t: 9.0, chr: "折枝", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：前置换成普攻 a1（不触发 C4 任何一条）→ 折枝必须一位不变"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e42", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e42", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e42", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e42", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e42", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "今汐", skill: "a1" },
        { t: 0.8, chr: "今汐", skill: "a2" },
        { t: 1.2, chr: "今汐", skill: "a3" },
        { t: 1.8, chr: "今汐", skill: "a4" },
        { t: 2.6, chr: "今汐", skill: "变1" },
        { t: 3.2, chr: "今汐", skill: "e11" },
        { t: 4.0, chr: "今汐", skill: "e21" },
        { t: 4.4, chr: "今汐", skill: "e22" },
        { t: 4.8, chr: "今汐", skill: "e23" },
        { t: 5.4, chr: "今汐", skill: "e31" },
        { t: 6.2, chr: "今汐", skill: "e41" },
        { t: 6.8, chr: "今汐", skill: "e42", res: 50 },
        { t: 8.0, chr: "今汐", skill: "e42", res: 20 },
        { t: 9.2, chr: "今汐", skill: "r1" },
        { t: 10.4, chr: "今汐", skill: "延1" }
      ]
    }
  },
  {
    chr: "长离",
    pending: true,
    why: "专武赫奕流明首次登记（白值/暴伤/谐振）+ C1/C2 触发点 + 延奏【奇正相生】两条 + 焰羽；离火资源未建模",
    cases: ["e1", "a11", "a21", "z21", "r1"],
    comps: [
      {
        id: "comp/长离~今汐/r1/延奏",
        target: "今汐", targetSkill: "r1", panels: ["长离", "今汐"], chains: { 长离: 0, jin: 0 },
        axis: [{ t: 1.0, chr: "长离", skill: "延1" }, { t: 5.0, chr: "今汐", skill: "r1" }],
        soloAxis: [{ t: 5.0, chr: "今汐", skill: "r1" }],
        expectRange: [1.15, 1.35],
        note: "延奏【奇正相生】「下一位登场角色共鸣解放伤害加深25%，10秒」→ 今汐移岁诛邪吃（热熔那半 20% 对衍射不生效）"
      },
      {
        id: "comp/长离~今汐/e11/延奏属性过滤",
        target: "今汐", targetSkill: "e11", panels: ["长离", "今汐"], chains: { 长离: 0, jin: 0 },
        axis: [{ t: 1.0, chr: "长离", skill: "延1" }, { t: 5.0, chr: "今汐", skill: "e11" }],
        soloAxis: [{ t: 5.0, chr: "今汐", skill: "e11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "「不吃」对照组：延奏的热熔加深只对热熔生效（今汐是衍射、e11 也不是共鸣解放）→ 必须一位不变（防热熔条目串属性）"
      },
      {
        id: "comp/长离/z21/焰羽",
        target: "长离", targetSkill: "z21", panels: ["长离"], chains: { 长离: 0 },
        axis: [{ t: 1.0, chr: "长离", skill: "r1" }, { t: 3.0, chr: "长离", skill: "z21" }],
        soloAxis: [{ t: 3.0, chr: "长离", skill: "z21" }],
        expectRange: [1.05, 1.20],
        note: "焰羽：原文「10秒内施放重击焚身以火时攻击提升25%，施放后效果提前结束」→ r1 后 3 秒的焚身以火吃 25% 攻击。"
          + "★ v471：本卡的比值被【熔山裂谷】5 件套挪动（1.192251 → **1.182500**，仍在区间内、不必改口）："
          + "焚身以火 z21 是「伤害类型=共鸣技能、施放类型=重击」，按项目既有口径（D233：类型词触发走"
          + "「伤害类型 ∪ 施放类型」并集）它**自己也会开 rslg 的窗**（`rslg_p5_长离`），两侧各 30% 热熔；"
          + "两侧的增伤桶底不同（吃侧 2.659 → 2.959、中侧 2.459 → 2.759，实测 detail.dmgMult）⇒ 比值的"
          + "elem 分量从 2.659/2.459 变成 2.959/2.759。⚠ 严格按原文「使用共鸣技能时」（施放口径）z21 不该开窗；"
          + "但并集是本项目对「类型词触发」的既有口径（`castOnly` 只给武器那 4 条、C463 钉着「只由 trigKind:cast 产生」），"
          + "本批不另立第二套口径。**长离自己的官方轴不受影响**（e1@2.6 先开窗，之后的行本来就在窗内）。"
      },
      {
        id: "comp/长离/z21/焰羽过期",
        target: "长离", targetSkill: "z21", panels: ["长离"], chains: { 长离: 0 },
        axis: [{ t: 1.0, chr: "长离", skill: "r1" }, { t: 15.0, chr: "长离", skill: "z21" }],
        // ★ v429 未建模批 1b：对照组也要有**同样的【离火】层数**（4 层），否则比的是「潜谋 +20%」而不是「焰羽过期」。
        //   原文：征 a11 / 冲 a21 各 +1、上限 4 → a11+a21+a11+a21 = 4 层；r1（离火照丹心）一次 +4 → 两侧同为 4 层。
        //   ★ 不用 r1 当对照组：r1 自己会开【焰羽】窗口，就把要测的东西带进来了。
        soloAxis: [{ t: 1.0, chr: "长离", skill: "a11" }, { t: 2.0, chr: "长离", skill: "a21" },
          { t: 3.0, chr: "长离", skill: "a11" }, { t: 4.0, chr: "长离", skill: "a21" },
          { t: 15.0, chr: "长离", skill: "z21" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "焰羽 10 秒窗口：r1 之后 15 秒才施放焚身以火 → 必须一位不变"
          + "（对照组用 a11/a21 把【离火】也堆到 4 层，只让「焰羽是否过期」这一个变量不同 —— v429 起【潜谋】按离火层数给热熔加成）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z21", label: "全伤加深 +10%" },
      { zone: "cdm", value: 0.2, skill: "z21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "长离", skill: "a01" },
        { t: 0.8, chr: "长离", skill: "a02" },
        { t: 1.2, chr: "长离", skill: "a03" },
        { t: 1.8, chr: "长离", skill: "a04" },
        { t: 2.6, chr: "长离", skill: "e1" },
        { t: 3.2, chr: "长离", skill: "a11" },
        { t: 3.8, chr: "长离", skill: "a21" },
        { t: 4.6, chr: "长离", skill: "z21" },
        { t: 5.6, chr: "长离", skill: "r1" },
        { t: 6.6, chr: "长离", skill: "z21" },
        { t: 7.6, chr: "长离", skill: "变1" },
        { t: 8.4, chr: "长离", skill: "延1" }
      ]
    }
  },

  // ============================================================
  //  v386 B10：1.0 主体 15 人（忌炎/吟霖/卡卡罗/白芷/丹瑾/凌阳/秋水/桃祈/渊武/莫特斐/维里奈/安可/鉴心/秧秧/散华）
  //  这 15 人**不在**预设两队里，所以本批唯一会动基线的路子就是「把他们塞进今折守/赞菲光」——没有；
  //  baseline-run 432/432 逐位不变即证明。卡面口径同 B4~B9：官方套装 + 官方主词条 + appfeng 专武 + 抄赞妮副词条；
  //  一律 verified:"pending"（等人工核）。
  // ============================================================
  {
    chr: "秋水",
    why: "抓「C6 重击穿过虚实之门 +50%（本轮把 a6/a7 按原文归入重击、清掉全库最后一条 onlySkills 白名单）」",
    cases: ["a6", "a7", "e11", "r1", "s1"],
    comps: [
      {
        id: "comp/秋水~莫特斐/r1/withMate",
        target: "秋水", targetSkill: "r1", panels: ["秋水", "莫特斐"], chains: { 秋水: 6, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "秋水", skill: "r1" }],
        soloAxis: [{ t: 1, chr: "秋水", skill: "r1" }],
        expectRange: [1.066383, 1.109909],
        note: "维度②「不吃」对照：莫特斐延奏只给**重击**加深38%，秋水 r1 是共鸣解放 → 必须基本一位不变（只有基础 deep 之外无重击加成）＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.088145925（atk 2167.145 → 2358.17 逐位相除 = ×1.088145925），人工区间 [0.98, 1.02] 同步 ×同一系数 ⇒ [1.066383, 1.109909]（相对容差不变，新比值 1.088145918）。"
      },
      {
        id: "comp/秋水~莫特斐/a6/withMate",
        target: "秋水", targetSkill: "a6", panels: ["秋水", "莫特斐"], chains: { 秋水: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "秋水", skill: "a6" }],
        soloAxis: [{ t: 1, chr: "秋水", skill: "a6" }],
        expectRange: [1.312379, 1.640474],
        note: "维度②「吃」：a6 是重击 → 吃莫特斐延奏的重击加深38%（同一组卡的另一半）＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.093649117（atk 2039.795 → 2230.82 逐位相除 = ×1.093649117），人工区间 [1.2, 1.5] 同步 ×同一系数 ⇒ [1.312379, 1.640474]（相对容差不变，新比值 1.509235758）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a6", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a6", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a6", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a6", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a6", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "秋水", skill: "a1" },
        { t: 0.9, chr: "秋水", skill: "a2" },
        { t: 1.4, chr: "秋水", skill: "e01" },
        // ★ v391 B12b：C3【雾化转场】=「普攻/空中攻击穿过【雾气】→ 额外 2 颗子弹」，
        //   雾气由 e01（8 秒）/ a4（1.5 秒）产生 → 轴上 e01 之后必须有普攻/空中攻击，否则守不到这条机制。
        { t: 1.8, chr: "秋水", skill: "a1" },
        { t: 2.2, chr: "秋水", skill: "空1" },
        { t: 2.8, chr: "秋水", skill: "a6" },
        { t: 3.4, chr: "秋水", skill: "r1" },
        { t: 4.4, chr: "秋水", skill: "a7" },
        { t: 5.4, chr: "秋水", skill: "变1" },
        { t: 6.2, chr: "秋水", skill: "延1" }
      ]
    }
  }
,
  {
    chr: "忌炎",
    why: "C3 爆伤32%/暴击16% 双压 + C5 延奏克己倍率+120%（本轮新补）+ C6 multAdd + R1 按原文属重击",
    cases: ["r1", "z01", "z11", "e1", "变1"],
    comps: [
      {
        id: "comp/忌炎~莫特斐/z01/withMate",
        target: "忌炎", targetSkill: "z01", panels: ["忌炎", "莫特斐"], chains: { 忌炎: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "忌炎", skill: "z01" }],
        soloAxis: [{ t: 1, chr: "忌炎", skill: "z01" }],
        expectRange: [1.370911, 1.645093],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.096728689（atk 2381.92 → 2612.32 逐位相除 = ×1.096728689），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.370911, 1.645093]（相对容差不变，新比值 1.513485469）。"
      },
      {
        id: "comp/忌炎~莫特斐/e1/noEat",
        target: "忌炎", targetSkill: "e1", panels: ["忌炎", "莫特斐"], chains: { 忌炎: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "忌炎", skill: "e1" }],
        soloAxis: [{ t: 1, chr: "忌炎", skill: "e1" }],
        expectRange: [1.096728707, 1.096728707], expectExact: 1.096728707,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2381.92 → 2612.32 逐位相除 = ×1.096728689；卡上按生成器同口径记 1.096728691，差 1.5e-9 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
          + "★ v493 只改末位（1.096728675 → **1.096728691**，判据「精确比值」一个字没动）：忌炎新接了固有【蕴风集流】"
          + "（`jy_pass_cdm`，暴伤 +12% 命中刷新）⇒ 两臂绝对值同时变大（吃/中 24125.300→25047.375、对照 21997.510→22838.260），"
          + "**比值语义不变**（两侧同乘同一个 critExp 比值），变的只是 3 位舍入残差；新值反而离解析值 1.096728689 更近（1.5e-9）。"
          + "同族先例：v492 的 `comp/安可~莫特斐/e01/noEat`（1.077431049 → 1.077431073）。"
          + "★ B0 集成（2026-12-11）只改末位（1.096728691 → **1.096728707**，判据「精确比值」一个字没动）："
          + "忌炎接【破阵值 60】真资源（W-08：e1 命中拍 `thisHit` +20% 增伤、≥30 扣 30）⇒ 两臂绝对值同时变大，"
          + "**比值语义不变**（两侧同乘同一个 1.20 增伤），变的只是 3 位舍入残差（1.5e-9 → 1.6e-8，仍贴解析值 1.096728689）。"
      }
,
      {
        // ★ 这张挂在「忌炎」卡上（target=忌炎），但轴里同时装 丹瑾 的面板 —— 三面板对比卡。
        id: "comp/忌炎~散华/qyNotNext",
        target: "忌炎", targetSkill: "z01", panels: ["忌炎", "散华", "丹瑾"], chains: { 忌炎: 0, 散华: 0, 丹瑾: 0 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1, chr: "丹瑾", skill: "z11" }, { t: 1.5, chr: "忌炎", skill: "z01" }],
        soloAxis: [{ t: 1.5, chr: "忌炎", skill: "z01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "v465 成对卡②（forNext 的反半）：同一条轴里**下一位登场的是丹瑾**，忌炎排在后面 ⇒ 不是「下一个登场的共鸣者」"
          + " ⇒ 必须**一位不变（×1）**。把实现写成 `team:true` 或整队生效时这张当场判红（唯一能抓这个错法的卡）。"
          + "★ 隔离说明：散华的延奏不带任何增伤、丹瑾只吃自己的 +22.5%（不在本卡比对面），故这里应当精确 ×1。"
      }    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z01", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z01", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z01", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z01", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z01", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "忌炎", skill: "a1" },
        { t: 0.9, chr: "忌炎", skill: "a2" },
        { t: 1.4, chr: "忌炎", skill: "e1" },
        { t: 2.0, chr: "忌炎", skill: "z01" },
        { t: 2.6, chr: "忌炎", skill: "r1" },
        { t: 3.6, chr: "忌炎", skill: "z11" },
        { t: 4.4, chr: "忌炎", skill: "变1" },
        { t: 5.2, chr: "忌炎", skill: "延1" }
      ],
      // ★ v471：啸谷长风 5 件套的**套装门**成对轴 —— 行与官方轴逐行相同，只把套装换成 `lyjs`
      //   （流云逝尽之空：同为「气动伤害提升10%」的 2 件套；它的 5 件套要「为敌人添加【风蚀效应】」，
      //    本轴没有任何附加效应 ⇒ 惰性）⇒ `xgcf_p5_忌炎`（气动 +30%）一条都不该出现，
      //   整轴累计必须回到**改前绝对值 124,349.615**（鉴别点 = 绝对值，D243）。
      extra: [{
        chains: [0], tag: "xgOff", setOverride: { "忌炎": "lyjs" },
        why: "**套装门**成对轴（v471）：只换套装 id，5 槽/副词条/武器/链数/轴行一位不动 ⇒ 变1 不再开【啸谷长风】的窗"
          + "（鉴别点 = 绝对值：整轴 cum 应 = 改前 124,349.615）",
        rows: [
          { t: 0.4, skill: "a1" },
          { t: 0.9, skill: "a2" },
          { t: 1.4, skill: "e1" },
          { t: 2.0, skill: "z01" },
          { t: 2.6, skill: "r1" },
          { t: 3.6, skill: "z11" },
          { t: 4.4, skill: "变1" },
          { t: 5.2, skill: "延1" }
        ]
      },
      // ============================================================
      // ★ v493（M3 剩余 · 纯接线批第 2 批 · **B-22**）：固有【垂天平澜】
      //   「施放变奏技能**攻其不备**后，忌炎的攻击提升10%，持续15秒。」（`1404.json` skill[6] 逐字）
      //   成对判据 = **触发行 `变1` 两臂同位置、（只）挪观测行 `延1` 的时刻**（D321）：
      //     观测行 `延1` 不是触发行（D306 不犯），且 `延1` 是气动伤害、攻击桶直接进基座（D309 真吃）。
      //   ★ 为什么两臂都要 `setOverride` 成 `lyjs`：官方 spec 是【啸谷长风】，它的 p5 也由 `变1` 开 15 秒窗
      //     ⇒ 观测行挪到 20 秒时那条窗会跟着过期、差集就不止一条（D308）。`lyjs` 的 p5 要「为敌人添加【风蚀效应】」
      //     （本轴没有）⇒ 完整惰性，差集恰 `jy_pass_atk`。
      //   ★ `a1`（t=0.5）在轴首只为把轴撑到 3 步（`baseline-run` 闸1 硬要求），它不开任何窗。
      // ============================================================
      {
        chains: [0], tag: "jyAtkIn", setOverride: { "忌炎": "lyjs" },
        why: "**15 秒窗内**：`变1`（变奏技能·攻其不备，t=1.0）⇒ 垂天平澜窗 = [1.0, 16.0] ⇒ `延1`(2.0) 在窗内 ⇒ 攻击 +10%。"
          + "观测行 = `延1`（气动伤害，攻击桶进基座）；触发行 `变1` 两臂同一位置 ⇒ 差集只该是 `jy_pass_atk`。",
        rows: [
          { t: 0.5, skill: "a1" },
          { t: 1.0, skill: "变1" },
          { t: 2.0, skill: "延1" }
        ]
      }, {
        chains: [0], tag: "jyAtkOut", setOverride: { "忌炎": "lyjs" },
        why: "**15 秒窗外**（`jyAtkIn` 的对照半边）：同一批行、`变1` 仍在 t=1.0，只把观测行 `延1` 挪到 **t=20.0**（> 16.0）"
          + "⇒ **不该**吃那 10%。★ 这是「时长按原文 15 秒」的唯一鉴别点（写成 999 常驻时两臂同值）。",
        rows: [
          { t: 0.5, skill: "a1" },
          { t: 1.0, skill: "变1" },
          { t: 20.0, skill: "延1" }
        ]
      }]
    }
  },
  {
    chr: "吟霖",
    why: "1/3/5 链倍率（磁殛咆哮70% / 审判之雷55% / 破天雷100%）+ C4 全队攻击20%",
    cases: ["e21", "e41", "r1", "z1", "变1"],
    comps: [
      {
        id: "comp/吟霖~莫特斐/z1/withMate",
        target: "吟霖", targetSkill: "z1", panels: ["吟霖", "莫特斐"], chains: { 吟霖: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "吟霖", skill: "z1" }],
        soloAxis: [{ t: 1, chr: "吟霖", skill: "z1" }],
        expectRange: [1.35275, 1.6233],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.082200122（atk 2463.5 → 2666 逐位相除 = ×1.082200122），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.35275, 1.6233]（相对容差不变，新比值 1.493436091）。"
      },
      {
        id: "comp/吟霖~莫特斐/e21/noEat",
        target: "吟霖", targetSkill: "e21", panels: ["吟霖", "莫特斐"], chains: { 吟霖: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "吟霖", skill: "e21" }],
        soloAxis: [{ t: 1, chr: "吟霖", skill: "e21" }],
        expectRange: [1.082199931, 1.082199931], expectExact: 1.082199931,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2463.5 → 2666 逐位相除 = ×1.082200122；卡上按生成器同口径记 1.082199931，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "吟霖", skill: "e01" },
        { t: 0.9, chr: "吟霖", skill: "e11" },
        { t: 1.4, chr: "吟霖", skill: "e21" },
        { t: 2.0, chr: "吟霖", skill: "z1" },
        { t: 2.6, chr: "吟霖", skill: "e41" },
        { t: 3.4, chr: "吟霖", skill: "r1" },
        // ★ v391 B12b：C6【疾霆昭彰】按原文是「施放共鸣解放后的 30 秒内，**普攻**命中触发，
        //   每段 1 次、最多 4 次」→ 轴上必须真的打普攻才守得住这条机制（旧轴只有技能、没有普攻，
        //   旧实现又是在 r1 那一手一次性追加 4 段，所以旧卡「看起来有覆盖」其实是近似的假覆盖）。
        { t: 4.0, chr: "吟霖", skill: "a1" },
        { t: 4.5, chr: "吟霖", skill: "a2" },
        { t: 5.0, chr: "吟霖", skill: "a3" },
        { t: 5.5, chr: "吟霖", skill: "a4" },
        { t: 6.2, chr: "吟霖", skill: "变1" },
        { t: 7.0, chr: "吟霖", skill: "延1" }
      ],
      // ★ v492（M3 剩余 · 纯接线 B-10）：固有【浸渍痛楚】「暴击提升15%，持续5秒」。
      //   成对轴判据 = 触发行 `e01`（磁殛咆哮）不动、只挪观测行（`z1`/`a1` ⇒ 不是触发行，D306 不犯）。
      //   ★ 落区是 `crit` ⇒ **不进 dmgMult**（两臂 dmgMult 逐位相同 2.398），判据只能看 `critExp` 与 dmg 比值；
      //     且她的面板暴击已 0.9189（+0.15 后被 `min(1,…)` 吃掉一部分）⇒ 实测 ΔcritExp 0.14661（≠0.15×1.81）。
      extra: [{
        chains: [0], tag: "ylCritIn",
        why: "**5 秒窗内**：`e01`（共鸣技能·磁殛咆哮，t=0.5）⇒ 浸渍痛楚窗 = [0.5, 5.5] ⇒ `z1`(2.0)/`a1`(3.0) 都在窗内 ⇒ 暴击 +15%（期望口径）。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 2.0, skill: "z1" },
          { t: 3.0, skill: "a1" }
        ]
      }, {
        chains: [0], tag: "ylCritOut",
        why: "**5 秒窗外**（`ylCritIn` 的对照半边）：触发行 `e01` 仍在 t=0.5，只把观测行挪到 **7.0 / 8.0**（> 5.5）⇒ 两条都**不该**吃那 15% 暴击。"
          + "★ 这是「时长按原文 5 秒」的唯一鉴别点（写成 999 常驻时两臂同值）。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 7.0, skill: "z1" },
          { t: 8.0, skill: "a1" }
        ]
      },
      // ============================================================
      // ★ v493（M3 剩余 · 纯接线批第 2 批 · **B-11**）：固有【目标专注】（`1302.json` skill[7] 逐字，一句两个半边）
      //   「共鸣技能**召雷磁爆**命中带有<缚罪标记>的目标**伤害提升10%**，并且**触发该效果时攻击提升10%，持续4秒**。」
      //   两个条目的门都是 `cond:{"缚罪标记":{op:">=",v:1}}` + `needFlag`（术语表早有这一格；先例 `yl_c5_mult`）。
      //   ⇒ **官方轴 `rotation/吟霖@c0` 上 Δ0 = 「条件不达」**（轴行条件列不填 ⇒ 门关），
      //     所以本批给这两张卡把门**开**（`ylFocusOn`）与**关**（`ylFocusOff`）摆在一起：
      //     两臂**逐行相同、只差 `e11` 那一行的条件列** ⇒ 差集恰 `yl_pass_focus_dmg`（`e11` 那一击）
      //     ＋`yl_pass_focus_atk`（`e11` 与 `a1` 两行）。
      //   ★ 观测行的分工：`e11` 吃 dmg 半边（`dur:0` = 只作用它自己那一击）、`a1` 吃 atk 半边（窗 [2.0, 6.0]）。
      //   ★ 两臂的 `e01`（t=0.5，开浸渍痛楚 5 秒窗）位置一致 ⇒ 不引入第二个变量（D308 已核）。
      // ============================================================
      {
        chains: [0], tag: "ylFocusOn",
        why: "**条件门开**：`e11`（共鸣技能·召雷磁爆，t=2.0）那一行的条件列填 `缚罪标记=1` ⇒ 两个半边都触发 ——"
          + "召雷磁爆本体 +10% 伤害（观测行 `e11`）、攻击 +10% 到 6.0 秒（观测行 `a1`(3.0)）。"
          + "`e01`(0.5) 两臂同一位置 ⇒ 除条件列外无第二变量。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 2.0, skill: "e11", cond: { "缚罪标记": 1 } },
          { t: 3.0, skill: "a1" }
        ]
      }, {
        chains: [0], tag: "ylFocusOff",
        why: "**条件门关**（`ylFocusOn` 的对照半边）：同一批行、同一顺序，只**去掉** `e11` 那一行的条件列 ⇒"
          + "`Engine.Cond.gate` 返回 null ⇒ `needFlag` 挡住 ⇒ 两个半边都**不该**生效"
          + "（整轴逐位等于改前绝对值 —— 这与官方轴 Δ0 是同一件事的显式版）。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 2.0, skill: "e11" },
          { t: 3.0, skill: "a1" }
        ]
      }],
    }
  },
  {
    chr: "卡卡罗",
    why: "C5 倍率+50%（本轮删掉与其双算的 skill 类型那条）+ 变奏/共鸣解放两类伤害",
    cases: ["z11", "z21", "e1", "e2", "变02"],
    comps: [
      {
        id: "comp/卡卡罗~莫特斐/z11/withMate",
        target: "卡卡罗", targetSkill: "z11", panels: ["卡卡罗", "莫特斐"], chains: { 卡卡罗: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "卡卡罗", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "卡卡罗", skill: "z11" }],
        expectRange: [1.354531, 1.625437],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.083624665（atk 2755.168 → 2985.568 逐位相除 = ×1.083624665），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.354531, 1.625437]（相对容差不变，新比值 1.495402027）。"
      },
      {
        id: "comp/卡卡罗~莫特斐/e1/noEat",
        target: "卡卡罗", targetSkill: "e1", panels: ["卡卡罗", "莫特斐"], chains: { 卡卡罗: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "卡卡罗", skill: "e1" }],
        soloAxis: [{ t: 1, chr: "卡卡罗", skill: "e1" }],
        expectRange: [1.083624635, 1.083624635], expectExact: 1.083624635,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2755.168 → 2985.568 逐位相除 = ×1.083624665；卡上按生成器同口径记比值，差 ≤3e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。★ v471 只改末位（1.083624626 → **1.083624635**）：卡卡罗的 e1 是**共鸣技能**，v471 接的【彻空冥雷】5 件套第 2 层（导电 +15%）**两侧各自由自己的 e1 触发** ⇒ 比值语义一个字没变，变的只是 3 位舍入残差（吃/中侧 8866.117/8181.908 → 9566.442/8828.188，两侧同乘 ×1.078985/×1.078986）。"
      },
      // ★ v473（复制条目收敛 · **白吃反向卡**）：队里有人穿、**受益者没穿 ⇒ 一条都不给**（D243/D209 成对）。
      //   渊武穿【彻空冥雷】（他的官方 spec 就是 ckml）在 t=0.3 施放 z1（重击）→ 开 `ckml_p5a_渊武` 的 15% 窗；
      //   卡卡罗被 `setOverride` 换成 `xmzs`（同为「导电伤害提升10%」的 2 件套；p5 要电磁/同奏，本轴没有）
      //   ⇒ 触发遍 `wear:true` 只认施放者本人（渊武的窗是 `ckml_p5a_渊武`）、命中遍 `selfSetOnly()` 再挡一道
      //   （卡卡罗穿的是 xmzs）⇒ 卡卡罗的 a01 必须**一位不变**（吃/中侧绝对伤害 = 对照侧、比值精确 ×1、
      //   账本里没有 ckml 的任何 id）。**鉴别点是绝对值**（比值两态都是 ×1，D243）。
      {
        id: "comp/卡卡罗~渊武/a01/mateWearsMeNot",
        target: "卡卡罗", targetSkill: "a01", panels: ["卡卡罗", "渊武"], chains: { 卡卡罗: 0, 渊武: 0 },
        setOverride: { 卡卡罗: "xmzs" },
        axis: [{ t: 0.3, chr: "渊武", skill: "z1" }, { t: 1.0, chr: "卡卡罗", skill: "a01" }],
        soloAxis: [{ t: 1.0, chr: "卡卡罗", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v473 反向卡（D209 成对）：渊武穿【彻空冥雷】施放**重击**（z1）—— 若把 `ckml` 写回旧式"
          + "「队里有人穿」（`chr:\"*\"` 且不带 `wear`）的写法，卡卡罗会白吃那 15%；通用化后 `wear:true` 只认"
          + "「施放者本人穿」，`selfSetOnly()` 在命中遍再挡非穿戴者 ⇒ 卡卡罗（被 `setOverride` 换成 `xmzs`）的"
          + " a01 必须**一位不变**（吃/中侧绝对伤害 = 对照侧、比值精确 ×1、账本无 `ckml_p5*`）。"
          + "★ 与 `rotation/漂泊者-导电@c0.ckWear`（名单外角色自己穿 ckml → +7.58%）成对：同一机制的两半。"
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
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "卡卡罗", skill: "a01" },
        { t: 0.9, chr: "卡卡罗", skill: "a02" },
        { t: 1.4, chr: "卡卡罗", skill: "e1" },
        { t: 2.0, chr: "卡卡罗", skill: "z11" },
        { t: 2.6, chr: "卡卡罗", skill: "z21" },
        { t: 3.4, chr: "卡卡罗", skill: "变02" },
        { t: 4.2, chr: "卡卡罗", skill: "变01" },
        { t: 5.0, chr: "卡卡罗", skill: "延1" }
      ],
      // ★ v471：彻空冥雷 5 件套的**套装门**成对轴 —— 行与官方轴逐行相同，只把套装换成 `xmzs`
      //   （衔梦照世之心：同为「导电伤害提升10%」的 2 件套；它的 5 件套要「添加【电磁效应】或触发同奏」，
      //    卡卡罗两样都做不到 ⇒ 惰性）⇒ `ckml_p5a/p5b_卡卡罗`（各 +15%）一条都不该出现，
      //   整轴累计必须回到**改前绝对值 165,249.231**（鉴别点 = 绝对值；两层都在时的比值两态相同，抓不到）。
      extra: [{
        chains: [0], tag: "ckOff", setOverride: { "卡卡罗": "xmzs" },
        why: "**套装门**成对轴（v471）：只换套装 id，5 槽/副词条/武器/链数/轴行一位不动 ⇒ e1（共鸣技能层）与"
          + "z11/z21（重击层）都不再开【彻空冥雷】的窗（鉴别点 = 绝对值：整轴 cum 应 = 改前 165,249.231）",
        rows: [
          { t: 0.4, skill: "a01" },
          { t: 0.9, skill: "a02" },
          { t: 1.4, skill: "e1" },
          { t: 2.0, skill: "z11" },
          { t: 2.6, skill: "z21" },
          { t: 3.4, skill: "变02" },
          { t: 4.2, skill: "变01" },
          { t: 5.0, skill: "延1" }
        ]
      },
      // ============================================================
      // ★ v493（M3 剩余 · 纯接线批第 2 批 · **B-06**）：固有【喋血觉悟】
      //   「施放重击**「仁慈」**时，卡卡罗的**共鸣解放伤害加成**提升10%，持续15秒。」（`1301.json` skill[6] 逐字）
      //   落区 = `zone:"skill"` + `type:"共鸣解放"`（技能增伤区按限定语，J-5 已判；无「倍率」不是 `multType`）。
      //   成对判据 = **触发行 `z11`（重击·「仁慈」）两臂同位置、只挪观测行 `变01` 的时刻**（D321）：
      //     ① 观测行 `变01`（幻影蚀刻）= **伤害类型「共鸣解放」** ⇒ 真的吃那个桶（D309）；它不是触发行（D306 不犯）。
      //     ② ★ 为什么观测行选 `变01` 而不是 `z21`（死告）：`z21` 是**重击**、会开【彻空冥雷】p5a 的 15% 窗，
      //        观测行挪到 20 秒时那条窗跟着过期 ⇒ 差集不止一条（D308）。`变01` 的施放类型是变奏、伤害类型是共鸣解放
      //        ⇒ ckml 两层（共鸣技能层／重击层）都不吃它；两臂再统一 `setOverride` 成 `xmzs` 把这条通路的残余也摘干净。
      //     ③ `a01`(t=3.0/21.0) 是**普攻**（不在受益面）：它在账本里也带 `kk_pass_skill`、数字一位不动 ⇒
      //        这一行顺手把 `type:"共鸣解放"` 这半句的正证也做掉了。
      // ============================================================
      {
        chains: [0], tag: "kkSklIn", setOverride: { "卡卡罗": "xmzs" },
        why: "**15 秒窗内**：`z11`（重击·「仁慈」，t=1.0）⇒ 喋血觉悟窗 = [1.0, 16.0] ⇒ `变01`(2.0) 在窗内 ⇒ 共鸣解放增伤 +10%。"
          + "观测行 `变01` 是**共鸣解放伤害类型**（真吃那个桶）、不是触发行；`a01`(3.0) 是普攻，只该多账本、数字不动。",
        rows: [
          { t: 1.0, skill: "z11" },
          { t: 2.0, skill: "变01" },
          { t: 3.0, skill: "a01" }
        ]
      }, {
        chains: [0], tag: "kkSklOut", setOverride: { "卡卡罗": "xmzs" },
        why: "**15 秒窗外**（`kkSklIn` 的对照半边）：同一批行、`z11` 仍在 t=1.0，只把观测行 `变01`/`a01` 挪到 **20.0 / 21.0**"
          + "（> 16.0）⇒ 两条都**不该**吃那 10%。★ 这是「时长按原文 15 秒」的唯一鉴别点。",
        rows: [
          { t: 1.0, skill: "z11" },
          { t: 20.0, skill: "变01" },
          { t: 21.0, skill: "a01" }
        ]
      },
      // ============================================================
      // ★ parallel/dmg-cardo-c3：C3「杀戮武装期间导电+25%」真窗口成对卡。
      //   两臂同一变01@1（窗 [1,12]），观测 z11@5 相同；末行仅从窗内边界 12 移到窗外 12.001。
      //   静态 needFlag/cond 入口已删除 ⇒ 窗外即使手填 cond.杀戮武装=1 也不会多算。
      // ============================================================
      {
        chains: [3], tag: "kkC3In",
        why: "C3 窗内：变01@1 开 11 秒窗，z11@5 与边界 z11@12 均应带 kk_c3_elem（导电增伤 +25%）。",
        rows: [
          { t: 1.0, skill: "变01" },
          { t: 5.0, skill: "z11" },
          { t: 12.0, skill: "z11" }
        ]
      }, {
        chains: [3], tag: "kkC3Out",
        why: "C3 窗外对照：同一变01@1 与 z11@5，只把末行移到 12.001（> 窗尾 12）；该行不得带 kk_c3_elem。",
        rows: [
          { t: 1.0, skill: "变01" },
          { t: 5.0, skill: "z11" },
          { t: 12.001, skill: "z11", cond: { "杀戮武装": 1 } }
        ]
      }]
    }
  },
  {
    chr: "白芷",
    why: "生命倍率 e1/r1 + 突破生命12%（本轮接线）+ C3 生命上限12%/10秒 + 治疗量 healTotal",
    cases: ["e1", "r1", "变1", "z1", "a1"],
    comps: [
      {
        id: "comp/白芷~莫特斐/z1/withMate",
        target: "白芷", targetSkill: "z1", panels: ["白芷", "莫特斐"], chains: { 白芷: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "白芷", skill: "z1" }],
        soloAxis: [{ t: 1, chr: "白芷", skill: "z1" }],
        expectRange: [1.346692, 1.616031],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.077353935（atk 2071 → 2231.2 逐位相除 = ×1.077353935），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.346692, 1.616031]（相对容差不变，新比值 1.486748398）。"
      },
      {
        id: "comp/白芷~莫特斐/e1/noEat",
        target: "白芷", targetSkill: "e1", panels: ["白芷", "莫特斐"], chains: { 白芷: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "白芷", skill: "e1" }],
        soloAxis: [{ t: 1, chr: "白芷", skill: "e1" }],
        expectRange: [1, 1], expectExact: 1,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）在本卡上**结构性吃不到**：该技能走 `scale:def`／`scale:life`，攻击桶不进基座（实测 atk 23556.432 → 23556.432 逐位不变）⇒ 比值仍精确 ×1。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e1", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e1", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "白芷", skill: "a1" },
        { t: 0.9, chr: "白芷", skill: "a2" },
        { t: 1.4, chr: "白芷", skill: "e1" },
        { t: 2.0, chr: "白芷", skill: "z1" },
        { t: 2.6, chr: "白芷", skill: "r1" },
        { t: 3.6, chr: "白芷", skill: "变1" },
        { t: 4.4, chr: "白芷", skill: "e1" },
        { t: 5.2, chr: "白芷", skill: "延1" }
      ],
      // ============================================================
      // ★ v494（112 号 **B-30**）：白芷 固有【泛音区间】`bz_pass_harmony` 的**门开/门关成对卡**。
      //   原文（`1103.json` skill[6]）「施放共鸣技能应急预案时，忧昙会留下一片天籁，存在时间15秒。
      //   拾取天籁的角色攻击提升15%，持续20秒。」⇒ 条目 = `atk` 0.15 / `dur:20` / `team:true` / `skill:"e1"`，
      //   生效前提「**拾取**天籁」引擎判不出来（没有地面掉落物事件源）⇒ 走条件列手填（`cond:{天籁}` + `needFlag`，先例 `ch__6_elem_72`）。
      //   ★ 两臂**只差 `e1` 那一行的条件列** ⇒ 差集恰一条 `bz_pass_harmony`，观测行 `a1`/`a2` 的 `atk` 差
      //     恰 `0.15 × 白字`（D325：断言的右侧也要在同一个 `installPanels` 之后读）。
      //   ★ 官方轴 `rotation/白芷@*` 不填条件 ⇒ **Δ0 = 条件不达**（可解释的 0，不是没接）。
      // ============================================================
      extra: [{
        chains: [0], tag: "bzHarmOn",
        why: "**条件门开**：`e1`（共鸣技能·应急预案，t=0.4）那一行条件列填 `天籁=1` ⇒"
          + "`bz_pass_harmony`（`zone:\"atk\"` 0.15 / `team:true` / 20 秒）触发、窗口 [0.4, 20.4] ⇒"
          + "观测行 `a1`(1.2)、`a2`(2.0) 都吃攻击 +15%（`e1` 自己那一击不吃：静态条目窗口从 `ev.t` 开、而 `e1` 是触发行，"
          + "且 `e1` 走生命倍率、攻击桶不进基座 ⇒ 数字逐位不变）。",
        rows: [
          { t: 0.4, skill: "e1", cond: { "天籁": 1 } },
          { t: 1.2, skill: "a1" },
          { t: 2.0, skill: "a2" }
        ]
      }, {
        chains: [0], tag: "bzHarmOff",
        why: "**条件门关**（`bzHarmOn` 的对照半边）：同一批行、同一顺序，只**去掉** `e1` 那一行的条件列 ⇒"
          + "`Engine.Cond.gate` 返回 null ⇒ `needFlag` 挡住 ⇒ 观测行一项都不吃（整轴逐位等于改前绝对值 ——"
          + "这与官方轴 Δ0 是同一件事的显式版）。",
        rows: [
          { t: 0.4, skill: "e1" },
          { t: 1.2, skill: "a1" },
          { t: 2.0, skill: "a2" }
        ]
      }]
    }
  },
  {
    chr: "丹瑾",
    why: "C6 全队攻击20%（本轮按原文补触发点、去手动门）+ 生命<60%/彤华层数两条真条件门",
    cases: ["e11", "e21", "r1", "z11", "变1"],
    comps: [
      {
        id: "comp/丹瑾~莫特斐/z11/withMate",
        target: "丹瑾", targetSkill: "z11", panels: ["丹瑾", "莫特斐"], chains: { 丹瑾: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.367061, 1.640474],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.093649117（atk 2039.795 → 2230.82 逐位相除 = ×1.093649117），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.367061, 1.640474]（相对容差不变，新比值 1.509235791）。"
      },
      {
        id: "comp/丹瑾~莫特斐/e11/noEat",
        target: "丹瑾", targetSkill: "e11", panels: ["丹瑾", "莫特斐"], chains: { 丹瑾: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "丹瑾", skill: "e11" }],
        soloAxis: [{ t: 1, chr: "丹瑾", skill: "e11" }],
        expectRange: [1.089194227, 1.089194227], expectExact: 1.089194227,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2141.675 → 2332.7 逐位相除 = ×1.089194205；卡上按生成器同口径记 1.089194227，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      },
      // ★ v465（112 号 J-26 落地）：轻云出月 5 件套**从「只给 3 人」铺到 19 个穿戴者** —— 上面那 14 对
      //   「X~莫特斐」卡的穿戴者是**莫特斐**（他自己穿这套）。其余 18 个穿戴者的**自己的轴**都看不见这条机制
      //   （6 张 rotation 的 延1 都在**轴末行**、后面没有下一位 ⇒ `forNext` 天然拿不到收件人 = 结构性 0），
      //   所以按 D209「卡网测不出 ≠ 没接线，必须造能鉴别的成对卡」补两张，**成对语义 = forNext 的两态**：
      //     ① `qyNext`   —— 散华（穿轻云）延1 → **下一个登场**的丹瑾：必须吃到 +22.5% 攻击；
      //     ② `qyNotNext` —— 同一条轴再往后排忌炎：忌炎**不是**下一位登场者 ⇒ 必须**一位不变**（×1）。
      //   两张一起才把「只给下一个登场的共鸣者」这句话钉住 —— 只造 ① 的话，把实现改成 team:true 照样全绿。
      {
        id: "comp/丹瑾~散华/qyNext",
        target: "丹瑾", targetSkill: "z11", panels: ["丹瑾", "散华"], chains: { 丹瑾: 0, 散华: 0 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.093649141, 1.093649141], expectExact: 1.093649141,
        note: "v465 成对卡①（forNext 的正半）：散华穿【轻云出月】、延1 后**下一个登场**的丹瑾必须吃到 +22.5% 攻击"
          + "（原文「使用延奏技能后，下一个登场的共鸣者攻击力提升22.5%，持续15秒」）。散华的延奏本身不带任何增伤 →"
          + " 比值就是纯攻击桶比值（atk 2039.795→2230.82，×1.093649117），**逐段伤害必须整段同倍数**、倍率一位不动。"
          + " ★ v467（112 号 J-28）：丹瑾也穿【沉日劫明】，5 件套的 +30% 湮灭**同时落在两侧**（她自己 z11 触发）⇒"
          + " 两侧各乘 1.120096092（吃侧 dmg 26242.495 / 对照侧 23995.351），**比值语义不变**（仍是纯攻击桶比值）；"
          + " 卡上 1.093649141 = 比较器同口径（两侧先按 3 位小数取值再相除）与 atk 比值 ×1.093649117 差 2.3e-8 ="
          + " 舍入残差（同族 13 张一例，见 v465 报告 §7.1）。**没有放宽容差**（仍是 1e-9 精确判据）。"
      },
      {
        id: "comp/丹瑾~椿/z11/mateWearsMeNot",
        target: "丹瑾", targetSkill: "z11", panels: ["椿", "丹瑾"], chains: { chun: 0, 丹瑾: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "椿", skill: "z1" }, { t: 1, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v467（J-28）反向卡：**队里有人穿、受益者没穿 ⇒ 一条都不给**（D209 成对）。椿穿【沉日劫明】（她自己的面板就是这套），"
          + "丹瑾被 `setOverride` 换成【止于至善之诫(yyynzw)】（同为「湮灭伤害提升10%」的 2 件套、p5 要延奏离场 → 本轴不触发）⇒ **只差 5 件套这一项**、丹瑾的 z11 不该有任何 5 件套增益："
          + "**吃/中侧绝对伤害 = 对照侧、比值精确 ×1**。若把条目改成裸 `chr:\"*\"`（v465 的白吃写法）或摘掉 `fromSet` 门，"
          + "丹瑾会因「队里有人穿」白吃 +30% 湮灭 ⇒ 吃/中侧伤害当场漂移（本卡鉴别点是**绝对值**，比值两态都是 ×1）。"
          + "★ 与 `case/丹瑾/z11`（穿着的正半）成对：那条卡的数字必须**比这张高 ×1.120096**（同一技能、同一面板，只差套装）。"
      },
      {
        // ★ v474（112 号 J-31 成对判据①）：**两人同穿、两人都触发 ⇒ 各吃各的窗**
        //   椿与丹瑾**都穿【沉日劫明】**；椿 a01（普攻）先开 `chenri_p5_椿`，丹瑾 z11（重击）同时是
        //   「自己开窗 + 吃窗」那一击 ⇒ 她**只吃自己那条 +0.30**，不吃椿那条（比值精确 ×1）。
        //   摘掉实例归属（`Engine.Buff.selfSetOwnedBy` 恒真）⇒ 她吃 0.30+0.30、比值 = ×1.230769。
        id: "comp/丹瑾~椿/z11/mateBothWear",
        target: "丹瑾", targetSkill: "z11", panels: ["椿", "丹瑾"], chains: { chun: 0, 丹瑾: 0 },
        axis: [{ t: 0.5, chr: "椿", skill: "a01" }, { t: 1.0, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 1.0, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v474（J-31）成对判据①：**同队两人穿同一套、各吃各的窗**。"
          + "椿 a01（普攻）开 `chenri_p5_椿`（15s），丹瑾 z11（重击）开 `chenri_p5_丹瑾` 并吃它 —— "
          + "两条窗是**两个实例**，`instOf` 各是本人 ⇒ 丹瑾只吃 +0.30（自己那条），比值**精确 ×1**、"
          + "吃/中侧绝对伤害 = 对照侧（同一击 solo，solo 侧她同样吃自己那条）。"
          + "摘掉实例归属判据 ⇒ 她吃 0.30+0.30、比值 ×1.230769（1.60/1.30）⇒ 本卡判红。"
          + "★ 与 `comp/丹瑾~椿/e11/mateTriggersMeNot`（她这一击**不在触发面**、只有椿触发）成对："
          + "那张守「别人的窗不吃」、这张守「自己的窗照吃」。"
      },
      {
        // ★ v474（112 号 J-31 成对判据②）：**两人同穿、只有一人触发 ⇒ 另一人吃不到**
        //   与上面那张（受益者**没穿**）互补：这张里丹瑾**也穿**【沉日劫明】，只是这一击 e11 是共鸣技能、
        //   **不在触发面**（原文「使用普攻或重击时」）⇒ 椿 a01 开的 `chenri_p5_椿` 与她无关。
        //   旧写法（复制条目 `chenri_p5_丹瑾`）本来就各管各的；收敛成一条通用条目 + `{chr}` 实例后，
        //   靠**实例归属**（`Engine.Buff.selfSetOwnedBy`）守住。摘掉它 ⇒ 比值从 ×1 变 ×1.30（白吃 +0.30 湮灭）。
        id: "comp/丹瑾~椿/e11/mateTriggersMeNot",
        target: "丹瑾", targetSkill: "e11", panels: ["椿", "丹瑾"], chains: { chun: 0, 丹瑾: 0 },
        axis: [{ t: 0.5, chr: "椿", skill: "a01" }, { t: 1.0, chr: "丹瑾", skill: "e11" }],
        soloAxis: [{ t: 1.0, chr: "丹瑾", skill: "e11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v474（J-31）成对判据②：**同队两人穿同一套、只有一人触发 ⇒ 另一人吃不到**（D265 边界转正）。"
          + "椿与丹瑾**都穿【沉日劫明】**；椿 a01（普攻）开 `chenri_p5_椿`，丹瑾 e11（共鸣技能）**不在触发面**、"
          + "但她**本人穿着这套**（`selfSetOnly` 那半挡不住）⇒ 只有**实例归属**那半能挡："
          + "**吃/中侧绝对伤害 = 对照侧（同一击 solo）、比值精确 ×1**。"
          + "摘掉 `Engine.Buff.selfSetOwnedBy`（判据恒真）⇒ 丹瑾白吃 +0.30 湮灭，比值变 ×1.30、绝对伤害同幅漂移。"
          + "★ 与 `comp/丹瑾~椿/z11/mateBothWear`（两人同穿、各自开窗各自吃）成对：那张守「自己的窗照吃」，这张守「别人的窗不吃」。"
      },
      // ============================================================
      // ★ v483（套装线收口 · `yyynzw` 幽夜隐匿之帷 5 件套 p5 前半）：**白吃 / 两人同穿**两张成对判据
      //   条目侧 = 通用声明块 `DATA_STATES_GENERIC` 的 `id:"yyynzw_p5"`（`whenSet:"yyynzw"`，
      //   `rules[0]` = `on:"hit", phase:"after", when:{skill:"延1"}, append:{skill:"延1", mult:480}`）。
      //   这一族**没有静态条目、也没有窗口** —— 它的归属判据就是「`whenSet` 给谁实例化」这一件事，
      //   所以两张卡都打在「谁的延1 上出现那次 480% 追加」这个可观测量上（D209 的成对形状）。
      //   ⚠ p5 后半「使**下一个登场角色**湮灭属性伤害加成提升15%」= 队伍型 `forNext`，本批**未接**（112 号 J-44）
      //     ⇒ 两张卡里都不含 forNext 项。
      // ============================================================
      {
        // 白吃卡：**队里有人穿、受益者没穿 ⇒ 一次追加都没有**
        //   丹瑾被 `setOverride` 换成 `yyynzw`（她原本穿沉日劫明）在 t=0.5 施放延1 → 只有**她自己**的延1 吃到 480% 追加；
        //   坎特蕾拉（原本官方 spec 就是 yyynzw）被换成 `chenri` ⇒ 她 1.5 秒后的 a01（普攻·湮灭）必须**一位不变**。
        //   若通用块的规则被改成「对全队任何人的延奏都追加」，她的延1/a01 会当场多出一次 480% ⇒ 本卡判红。
        id: "comp/丹瑾~坎特蕾拉/a01/mateWearsMeNot",
        target: "坎特蕾拉", targetSkill: "a01", panels: ["丹瑾", "坎特蕾拉", "椿"], chains: { 丹瑾: 0, 坎特蕾拉: 0, 椿: 0 },
        setOverride: { 丹瑾: "yyynzw", 坎特蕾拉: "chenri" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 1.0, chr: "椿", skill: "a01" },
               { t: 1.5, chr: "坎特蕾拉", skill: "a01" }],
        soloAxis: [{ t: 1.5, chr: "坎特蕾拉", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 白吃卡：**队里有人穿【幽夜隐匿之帷】、受益者没穿 ⇒ 精确 ×1、账本无 `yyynzw` id**。"
          + "丹瑾穿 yyynzw 施放延1（她自己那条 480% 追加照吃，与本卡目标无关）；坎特蕾拉换穿 `chenri`（沉日劫明，"
          + "2 件套同为「湮灭伤害提升10%」⇒ 2 件套差额 0；p5 要普攻/重击，本轴 a01 是普攻**且她没穿这套** ⇒ 不生效）"
          + "⇒ 她的 a01 必须吃/中 == 对照、比值精确 ×1。"
          + "★ 这一半守的是「`whenSet` 只给穿戴者实例化」—— 把通用块改成对全队生效（或规则写 `chr:\"*\"`）就当场判红。"
          + "★ v485（J-44）改轴：中间插一行**椿**（a01@1.0），让「下一位登场者」变成椿 —— 否则丹瑾那条延1 的"
          + "  **p5 后半**（`yyynzw_p5_next`，v485 新接）会把 +15% 湮灭正当给到坎特蕾拉，本卡就不再是 ×1"
          + "（实测：不插这一行，比值 = 1.059524；它涨的是新接的那条，不是 480% 漏出来的）。"
          + "插椿之后「下一位」= 椿 ⇒ 坎特蕾拉不在受益面，判据语义与原设计一致。"
      },
      {
        // 两人同穿卡：**两人都穿、各追加各的**（规则随 `whenSet` 实例化在**各人自己的 st** 上，
        //   `Mech.post()` 只取施放者那一份 ⇒ 别人的延奏不会替自己追加）
        //   丹瑾（换成 yyynzw）先延1、坎特蕾拉（官方 spec 本来就是 yyynzw）后延1；
        //   目标 = 丹瑾的延1 那一行（0 倍率的协奏行 + 她自己的 480% 追加 = 两段命中）。
        //   摘成「按队伍共享一次」的实现 ⇒ 吃/中侧多出第二条 480% ⇒ 绝对值翻倍、本卡判红。
        id: "comp/丹瑾~坎特蕾拉/延1/mateBothWear",
        target: "丹瑾", targetSkill: "延1", panels: ["丹瑾", "坎特蕾拉"], chains: { 丹瑾: 0, 坎特蕾拉: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 1.5, chr: "坎特蕾拉", skill: "延1" }],
        soloAxis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 两人同穿卡：**同队两人都穿【幽夜隐匿之帷】、各追加各的 480%**。"
          + "丹瑾的延1 那一行 = 0 倍率协奏行 + 她自己那次 480% 追加（两段命中）；坎特蕾拉后施放延1 只产生**她自己**的追加"
          + "⇒ 目标侧（丹瑾·延1）吃/中 == 对照（同一行 solo）、比值精确 ×1。"
          + "★ 顺序是刻意的：丹瑾在前、坎特蕾拉在后 —— 坎特蕾拉的延1 带 `forNext`（下一位登场角色湮灭/共鸣技能加深），"
          + "排在她后面就没人可给，避免与本卡的判据混味。"
      },
      // ============================================================
      // ★ v485（112 号 **J-44**）：`yyynzw` 幽夜隐匿之帷 p5 **后半** —— 「并使**下一个登场角色**湮灭属性伤害加成
      //   提升 15%，持续 15 秒」= 静态条目 `yyynzw_p5_next`（`chr:"*"` + `wear:true` + `forNext:true`，
      //   `zone:"elem"` + `elemType:"湮灭"`，`value:0.15`，`dur:15`）。
      //   **五张卡钉住四件事**（每张只动一个变量，D209 成对）：
      //     ① `yyNext`       —— 下一位登场者**吃** +15%（受益面 = `forNext`）；
      //     ② `yyNotNext`    —— 目标**不是**下一位登场者 ⇒ 精确 ×1（钉「只给下一位」）；
      //     ③ `yyExpired`    —— 18 秒后才打 ⇒ 精确 ×1（窗口过期）；
      //     ④ `yyInWindow`   —— 10 秒后打 ⇒ 照吃（与 ③ 成对钉住 `dur:15`，只有一张的话「永久」和「15秒」同绿）；
      //     ⑤ `yyCasterNoWear` —— **施放者没穿、队友穿** ⇒ 精确 ×1（钉 `wear:true`；v465 的白吃陷阱）。
      //   ★ 数值口径（D187 算术推导，不是抄实测）：目标击的增伤桶 `dmgMult = 2.22`（坎特蕾拉 a01 现有 elem 桶），
      //     吃侧多 0.15 湮灭增伤 ⇒ 比值 = (2.22+0.15)/2.22 = **2.37/2.22 = 79/74 = 1.0675675675676**。
      //     卡上写的是**以该算术值为中心的窄区间 ±5e-7**（覆盖「两侧各按 3 位小数取值再相除」的舍入残差，
      //     同族 13 张一例见 v465 §7.1）；不是把今天的实测数当中心。
      // ============================================================
      {
        id: "comp/丹瑾~坎特蕾拉/a01/yyNext",
        target: "坎特蕾拉", targetSkill: "a01", panels: ["丹瑾", "坎特蕾拉"], chains: { 丹瑾: 0, 坎特蕾拉: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 1.5, chr: "坎特蕾拉", skill: "a01" }],
        soloAxis: [{ t: 1.5, chr: "坎特蕾拉", skill: "a01" }],
        expectRange: [1.067567067, 1.067568067],
        note: "★ v485（J-44）正半：丹瑾穿【幽夜隐匿之帷】施放延1（0.5s）→ **下一个登场**的坎特蕾拉 1.5s 的 a01（湮灭·普攻）"
          + "必须吃到 +15% 湮灭增伤。比值算术 = 79/74 = 1.0675675676（吃侧 dmgMult 2.37 / 对照侧 2.22，D187）；"
          + "卡上区间 = 该值 ±5e-7（覆盖 3 位舍入残差）。账本必须出现 `yyynzw_p5_next`（`targetBuffIds` 硬闸）。"
          + "★ 只有这一张不够：把 `forNext` 摘掉（= 队伍型 team:true）它照样绿 ⇒ 必须配 ②`yyNotNext`。"
      },
      {
        id: "comp/丹瑾~坎特蕾拉~椿/z1/yyNotNext",
        target: "椿", targetSkill: "z1", panels: ["丹瑾", "坎特蕾拉", "椿"], chains: { 丹瑾: 0, 坎特蕾拉: 0, 椿: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 1.0, chr: "坎特蕾拉", skill: "a01" },
               { t: 1.5, chr: "椿", skill: "z1" }],
        soloAxis: [{ t: 1.5, chr: "椿", skill: "z1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v485（J-44）反半①：同一条延1 的 +15% 只给**下一位登场**的坎特蕾拉，**不是**给全队 —— "
          + "坎特蕾拉之后才登场的椿（湮灭、z1 普攻）必须一位不变：吃/中 == 对照、比值**精确 ×1**、账本无 `yyynzw_p5_next`。"
          + "★ 鉴别力：把 `forNext:true` 摘掉（受益面退化成「队里所有人」/`team:true`）⇒ 椿白吃 +0.15 湮灭、"
          + "比值变 (X+0.15)/X ≈ 1.0x ⇒ 本卡判红。这是「只给下一个登场的角色」这句话唯一的守门卡。"
      },
      {
        id: "comp/丹瑾~坎特蕾拉/a01/yyExpired",
        target: "坎特蕾拉", targetSkill: "a01", panels: ["丹瑾", "坎特蕾拉"], chains: { 丹瑾: 0, 坎特蕾拉: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 18, chr: "坎特蕾拉", skill: "a01" }],
        soloAxis: [{ t: 18, chr: "坎特蕾拉", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v485（J-44）窗口过期：延1 在 0.5s，目标击排在 **18s**（> 15 秒）⇒ 精确 ×1、账本无该 id。"
          + "★ 与 `yyInWindow`（10s 照吃）成对：单有吃侧的话，把 `dur` 写成 999（永久）也全绿 —— "
          + "两张一起才把「持续 15 秒」钉在 [10s, 18s] 这个观测窗里。"
      },
      {
        id: "comp/丹瑾~坎特蕾拉/a01/yyInWindow",
        target: "坎特蕾拉", targetSkill: "a01", panels: ["丹瑾", "坎特蕾拉"], chains: { 丹瑾: 0, 坎特蕾拉: 0 },
        setOverride: { 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "丹瑾", skill: "延1" }, { t: 10, chr: "坎特蕾拉", skill: "a01" }],
        soloAxis: [{ t: 10, chr: "坎特蕾拉", skill: "a01" }],
        expectRange: [1.067567067, 1.067568067],
        note: "★ v485（J-44）窗口内：延1 在 0.5s，目标击在 **10s**（< 15 秒）⇒ 照吃，比值同 `yyNext`（79/74）。"
          + "★ 与 `yyExpired` 成对：这两张把窗口长度夹在 (10, 18) 秒之间 —— 短了（如 dur:5）本卡判红、"
          + "长了（dur:999）`yyExpired` 判红。"
      },
      {
        id: "comp/丹瑾~散华/z11/yyCasterNoWear",
        target: "丹瑾", targetSkill: "z11", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "chenri", 丹瑾: "yyynzw" },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.5, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 1.5, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v485（J-44）**白吃反向卡**（v465 陷阱）：**队里有人穿（丹瑾）、施放者（散华）没穿** ⇒ 窗口根本不许开，"
          + "丹瑾（本轴的「下一位登场者」）的 z11 必须**精确 ×1**、账本无 `yyynzw_p5_next`。"
          + "★ 鉴别力：把条目写成裸 `chr:\"*\"`（去掉 `wear:true`）⇒ `Engine.Buff.isActive` 判的是「**队里有人穿**」"
          + "（v465 实测同族写法让 plan_jin +1,060 / plan_zanfei +40,826），散华这条延1 会白开窗、丹瑾白吃 +0.15 湮灭 ⇒"
          + " 本卡当场漂移。散华换穿 `chenri` 只为「不带任何 forNext 条目」；**2 件套同为湮灭+10%** ⇒ 2 件套差额 0，"
          + "丹瑾这一侧的绝对伤害只由「有没有那条 +15%」决定。"
      },
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "丹瑾", skill: "a1" },
        { t: 0.9, chr: "丹瑾", skill: "e01" },
        { t: 1.4, chr: "丹瑾", skill: "e11" },
        { t: 2.0, chr: "丹瑾", skill: "e21" },
        { t: 2.6, chr: "丹瑾", skill: "z11" },
        { t: 3.2, chr: "丹瑾", skill: "r1" },
        { t: 4.2, chr: "丹瑾", skill: "变1" },
        { t: 5.0, chr: "丹瑾", skill: "延1" }
      ],
      // ★ v492（M3 剩余 · 纯接线 B-02）：固有【盈溢】「丹瑾的重击伤害提升30%，持续5秒」。
      //   成对轴判据 = 触发行 `e21`（共鸣技能·烬灭第一段）不动、只挪观测行（`z11`/`z21` = 重击 ⇒ 真的吃那个乘区，D309）；
      //   观测行不是触发行（D306 不犯）⇒ 差集只该是 `dj_pass_hv`（实测 ΔdmgMult 恰 0.30 → 重击桶 3.098 vs 2.798）。
      extra: [{
        chains: [0], tag: "djHvIn",
        why: "**5 秒窗内**：`e21`（共鸣技能·烬灭，t=0.5）⇒ 盈溢窗 = [0.5, 5.5] ⇒ `z11`(2.0)/`z21`(3.0) 都是重击、都在窗内 ⇒ 重击伤害 +30%。",
        rows: [
          { t: 0.5, skill: "e21" },
          { t: 2.0, skill: "z11" },
          { t: 3.0, skill: "z21" }
        ]
      }, {
        chains: [0], tag: "djHvOut",
        why: "**5 秒窗外**（`djHvIn` 的对照半边）：触发行 `e21` 仍在 t=0.5，只把观测行挪到 **7.0 / 8.0**（> 5.5）⇒ 两条都**不该**吃那 30%。"
          + "★ 这是「时长按原文 5 秒」的唯一鉴别点（写成 999 常驻时两臂同值）。",
        rows: [
          { t: 0.5, skill: "e21" },
          { t: 7.0, skill: "z11" },
          { t: 8.0, skill: "z21" }
        ]
      },
      // ============================================================
      // ★ v493（M3 剩余 · 纯接线批第 2 批 · **B-01**）：固有【绯光】**前半**
      //   「以**闪避反击·逐影**触发的共鸣技能**朱蚀**伤害提升20%，且其消耗的生命值和回复的【彤华】翻倍。」
      //   （`1602.json` skill[6] 逐字；后半 = 量侧 0 伤害读者 ⇒ 按 112 号 **J-19 已判**「做 = 手填值 ×2」登记，不建）
      //   ⇒ 条目 `dj_pass_gz` = `zone:"dmg"` + `onlySkills:["e11","e12"]` + `resGate:{res:"djDodge",min:1}`。
      //   ★ parallel/dodge-consumers（2026-12-12）：**手填下线，改真事件** ——
      //     判据不再是「轴行条件列填 `闪避反击=1`」，而是「轴里**真的施放了一次**闪避反击」：
      //     引擎的通用 `dodgeSuccess`（技能带「闪避反击」标记 ⇒ 首个 hit 前自动 emit）把
      //     `DATA_STATES.丹瑾.stack.djDodge` 置 1 并按 `djDodgeWin` 秒到期（读值口 = `_liveN`）。
      //   ★ 成对判据改法（**只差一个轴级输入**，行完全一致 ⇒ 无第二变量）：
      //     · `djGzOn`  = 行 e01(0.5) → **s1(1.0) 闪避反击** → e11(2.0) → z11(3.0)，`djDodgeWin=3`（窗 [1,4] 覆盖 e11）
      //     · `djGzOff` = 同一批行，`djDodgeWin=0`（窗不开 = 旧口径「条件不达」）
      //     观测行 `e11`（朱蚀一段）真吃 `dmg` 桶；`z11`(3.0) 是重击、只吃【沉日劫明】p5（两臂同步）⇒ 差集恰 `dj_pass_gz`。
      //     ⚠ 两臂都多了 s1 这一行（旧卡没有）⇒ cum 比旧值大一条闪避反击的伤害，重锁留痕见 manifest.relock。
      {
        chains: [0], tag: "djGzOn",
        why: "**逐影窗口内**：`s1`（闪避反击·逐影，t=1.0）触发通用 `dodgeSuccess` ⇒ 绯光窗 = [1.0, 4.0] ⇒ "
          + "`e11`（共鸣技能·朱蚀一段，t=2.0）落在窗内 ⇒ 绯光前半生效（朱蚀伤害 +20%，账本出现 `dj_pass_gz`）。"
          + "观测行 = `e11`（D309 真吃 dmg 桶）；`e01`(0.5) 与 `z11`(3.0) 两臂同一位置 ⇒ 无第二变量；"
          + "两臂只差轴级输入 `djDodgeWin`（3 vs 0）。",
        axisIn: { djDodgeWin: 3 },
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 1.0, skill: "s1" },
          { t: 2.0, skill: "e11" },
          { t: 3.0, skill: "z11" }
        ]
      }, {
        chains: [0], tag: "djGzOff",
        why: "**窗口不开**（`djGzOn` 的对照半边）：**同一批行、同一顺序**，只把轴级输入 `djDodgeWin` 设成 0 ⇒ "
          + "闪避反击仍然施放、`dodgeSuccess` 仍然 emit，但窗口长度 0 ⇒ 朱蚀那一发不算逐影触发 ⇒ 绯光不生效。"
          + "官方轴 `rotation/丹瑾@c0` 的 Δ0 就是这一态（旧口径 = 条件门关）。",
        axisIn: { djDodgeWin: 0 },
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 1.0, skill: "s1" },
          { t: 2.0, skill: "e11" },
          { t: 3.0, skill: "z11" }
        ]
      },
      // ============================================================
      // ★ lane-cons1（C668）：丹瑾 C1「每次受到伤害时减少 1 层」成对轴
      //   两臂只差 3 条 `damaged` 事件行；事件行本身不产伤/命中（hitCount 必须相同）。
      //   6 次 a1 先叠到 6 层，观测 z11 之前受击 3 次 ⇒ 本击吃 3 层（+15% 攻击），不是 6 层（+30%）。
      // ============================================================
      {
        chains: [1], tag: "djC1NoDamaged",
        why: "**无受击对照臂**：6 次 a1 叠到 6 层后直接 z11 ⇒ 本击吃满 6 层攻击 +30%。与 `djC1Damaged` 只差 3 条事件行。",
        rows: [
          { t: 0.1, skill: "a1" }, { t: 0.2, skill: "a1" }, { t: 0.3, skill: "a1" },
          { t: 0.4, skill: "a1" }, { t: 0.5, skill: "a1" }, { t: 0.6, skill: "a1" },
          { t: 0.8, skill: "z11" }
        ]
      }, {
        chains: [1], tag: "djC1Damaged",
        why: "**受击臂**：同一面板/同一技能行，只在 z11 前插 3 条 `damaged` ⇒ 6 秒窗内连续扣到 3 层，z11 只吃 +15% 攻击；3 条事件不新增命中。",
        rows: [
          { t: 0.1, skill: "a1" }, { t: 0.2, skill: "a1" }, { t: 0.3, skill: "a1" },
          { t: 0.4, skill: "a1" }, { t: 0.5, skill: "a1" }, { t: 0.6, skill: "a1" },
          { t: 0.70, chr: "丹瑾", event: "damaged", target: "怪", hpAfter: 5000, note: "受击1" },
          { t: 0.72, chr: "丹瑾", event: "damaged", target: "怪", hpAfter: 5000, note: "受击2" },
          { t: 0.74, chr: "丹瑾", event: "damaged", target: "怪", hpAfter: 5000, note: "受击3" },
          { t: 0.8, skill: "z11" }
        ]
      },
      // ============================================================
      // ★ parallel/evcov（C672）：60.4 秒真实事件长轴 —— 与 migrate-fingerprint 共用同一份行表。
      //   damaged / revive / lockOn 分别落在丹瑾 C1、绯雪 C3、千咲 C1 真消费者上；
      //   事件行不产命中，后续命中与整轴累计必须能看见它们造成的数字变化。
      // ============================================================
      {
        chains: [1], tag: EVENT_COVERAGE_AXIS_ID,
        extraPanels: ["绯雪", "千咲"],
        mateChains: EVENT_COVERAGE_MATE_CHAINS,
        axisIn: EVENT_COVERAGE_AXIS_IN,
        why: "**60.4 秒事件覆盖长轴**：丹瑾官方技能序列重复 12 轮，每轮 e11 后插 damaged；绯雪 revive 后 2.1 秒命中；千咲两次 lockOn 与同刻 e11。三类事件都走真消费者，事件行零命中，后续伤害/累计与去事件反向臂逐行归因。",
        rows: buildEventCoverageRows()
      }],
    }
  },
  {
    chr: "凌阳",
    why: "C6 普攻+100%（本轮改成 z14 后 3 秒窗口、去手动门）+ 行狮状态两套普攻",
    cases: ["z12", "z14", "e01", "r1", "a11"],
    comps: [
      {
        id: "comp/凌阳~莫特斐/z01/withMate",
        target: "凌阳", targetSkill: "z01", panels: ["凌阳", "莫特斐"], chains: { 凌阳: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "凌阳", skill: "z01" }],
        soloAxis: [{ t: 1, chr: "凌阳", skill: "z01" }],
        expectRange: [1.354531, 1.625437],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.083624665（atk 2755.168 → 2985.568 逐位相除 = ×1.083624665），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.354531, 1.625437]（相对容差不变，新比值 1.495402039）。"
      },
      {
        id: "comp/凌阳~莫特斐/e01/noEat",
        target: "凌阳", targetSkill: "e01", panels: ["凌阳", "莫特斐"], chains: { 凌阳: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "凌阳", skill: "e01" }],
        soloAxis: [{ t: 1, chr: "凌阳", skill: "e01" }],
        expectRange: [1.083624592, 1.083624592], expectExact: 1.083624592,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2755.168 → 2985.568 逐位相除 = ×1.083624665；卡上按生成器同口径记 1.083624592，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      },
      // ============================================================
      // ★ v475（凝夜白霜 `nybs` 第一次用「通用写法」接）：两张成对判据卡
      //   拼图：`nybs_p5_{chr}` = `chr:"*"` + `wear:true` + id 模板 `{chr}`（不绑角色，只给本人穿）
      //   两张卡的行/链/槽位/武器**逐行相同**，随「谁穿这套」换半边 —— 鉴别点用**绝对值**（D243）。
      // ============================================================
      {
        // 白吃卡（D209 成对的一半）：**队里有人穿、受益者没穿 ⇒ 一条都不给**
        //   釉瑚穿【凝夜白霜】（她的官方 spec 就是这套）在 t=0.5 施放 z1（重击）→ 开 `nybs_p5_釉瑚` 的 15% 窗；
        //   凌阳被 `setOverride` 换成 `xlls`（同为「冷凝伤害提升10%」的 2 件套；p5 要【霜渐效应】/延奏，
        //   本轴两样都没有 ⇒ 对照侧**完整惰性**，D258）⇒ 触发遍 `wear:true` 只认施放者本人、
        //   命中遍 `selfSetOnly()` 再挡一道 ⇒ 凌阳的 a11 必须**一位不变**。
        id: "comp/凌阳~釉瑚/a11/mateWearsMeNot",
        target: "凌阳", targetSkill: "a11", panels: ["釉瑚", "凌阳"], chains: { 釉瑚: 0, 凌阳: 0 },
        setOverride: { 凌阳: "xlls" },
        axis: [{ t: 0.5, chr: "釉瑚", skill: "z1" }, { t: 1.0, chr: "凌阳", skill: "a11" }],
        soloAxis: [{ t: 1.0, chr: "凌阳", skill: "a11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v475 反向卡：**队里有人穿、受益者没穿 ⇒ 一条都不给**（D209 成对）。釉瑚穿【凝夜白霜】施放 z1（重击）开窗；"
          + "凌阳被 `setOverride` 换成【雪落无声之愿】（同为「冷凝伤害提升10%」的 2 件套、p5 要霜渐/延奏 → 本轴不触发）⇒ **只差 5 件套这一项**、"
          + "凌阳的 a11（普攻）不该有任何 5 件套增益：**吃/中侧绝对伤害 = 对照侧、比值精确 ×1**、账本无 `nybs_p5_*`。"
          + "若把条目写成裸 `chr:\"*\"`（v465 的白吃写法）或摘掉 `fromSet` 门，凌阳会因「队里有人穿」白吃 +30% 冷凝。"
      },
      {
        // 两人同穿卡（J-31 形态，v474 先例 `comp/丹瑾~椿/z11/mateBothWear`）：
        //   釉瑚与凌阳**都穿【凝夜白霜】**。釉瑚 z1（重击）先开 `nybs_p5_釉瑚`；
        //   凌阳 a11（普攻）**自己开窗 + 同一击吃窗** ⇒ 他**只吃自己那条 +0.30**（比值精确 ×1）。
        //   摘掉实例归属（`Engine.Buff.selfSetOwnedBy` 恒真）⇒ 他吃 0.30+0.30、比值 ×1.23 左右 ⇒ 本卡判红。
        id: "comp/凌阳~釉瑚/a11/mateBothWear",
        target: "凌阳", targetSkill: "a11", panels: ["釉瑚", "凌阳"], chains: { 釉瑚: 0, 凌阳: 0 },
        axis: [{ t: 0.5, chr: "釉瑚", skill: "z1" }, { t: 1.0, chr: "凌阳", skill: "a11" },
               { t: 1.6, chr: "凌阳", skill: "a11" }],
        soloAxis: [{ t: 1.0, chr: "凌阳", skill: "a11" }, { t: 1.6, chr: "凌阳", skill: "a11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v475（J-31 形态）成对判据：**同队两人穿同一套、各吃各的窗**。釉瑚与凌阳都穿【凝夜白霜】；"
          + "釉瑚 z1（重击）开 `nybs_p5_釉瑚`（15s），凌阳两记 a11（普攻）在**第 2 击**吃自己那条 —— 两条窗是**两个实例**，"
          + "`instOf` 各是本人 ⇒ 吃/中侧绝对伤害 = 对照侧（solo 侧同样有这两记）、**比值精确 ×1**。"
          + "摘掉实例归属判据 ⇒ 他吃 0.30+0.30 ⇒ 绝对伤害同幅漂移 ⇒ 本卡判红。"
          + "★ v476 改真层数后**必须两记**：`phase:after` 契约下第 1 记只开窗不吃层，只有第 2 记的账本里才有 `nybs_p5_凌阳`"
          + "（v475 的满层写法下一次就够 —— 这也是「真层数 vs 满层」在这张卡上的可观测差异）。"
          + "★ 与 `comp/凌阳~釉瑚/a11/mateWearsMeNot`（受益者**没穿**）成对：那张守「别人的窗不吃」、这张守「自己的窗照吃」。"
      },
      // ============================================================
      // ★ v493（M3 剩余 · 纯接线批第 2 批）：**白吃档**（D310 的第二种形状）
      //   本批两条**无条件/自刷新**条目没有「有/无事件」两臂可摘：
      //     · B-23 忌炎【蕴风集流】`jy_pass_cdm`（`skill:"任意"` + `dur:8`）—— 每一次命中自己就开/续窗
      //       ⇒ 连 `dur` 都不可观测（把 8 改成 999 两臂同值），不存在「窗内/窗外」两档；
      //     · B-03 凌阳【狮班免掠】`ly_pass_dmg`（`skill:"任意"` + `dur:999` + `onlySkills:["变1"]`）—— 原文无任何条件。
      //   ⇒ 卡网能鉴别的只有「**谁有资格吃**」这一半：观测者 = 散华，她的 `变1`（变奏·凛刺）同时命中
      //     两条的最宽受益面（`任意` 与 `onlySkills:["变1"]`）⇒ 归属只要写错（`chr` 退化成 `"*"`、或挂
      //     `team:true`/`scope`）她当场白吃。判据 = **吃/中侧绝对伤害 = 对照侧、比值精确 ×1、账本无这两个 id**。
      //   ★ 三条角色各自隔离：忌炎的 `a1` 只开它自己那条 cdm 窗；凌阳的 `a01`（普攻）不开凝夜白霜的霜层
      //     （`triggerTypes:["普攻","重击"]` 里普攻只给 `a11` 之后的段数…… 本轴只放 1 记 a01 ⇒ 两臂同步）；
      //     散华的 `qingyun` 2 件套在两臂都触发 ⇒ 差集只该是「有没有白吃」。
      // ============================================================
      {
        id: "comp/散华~忌炎~凌阳/变1/passNotTeam",
        target: "散华", targetSkill: "变1", panels: ["散华", "凌阳", "忌炎"], chains: { 散华: 0, 凌阳: 0, 忌炎: 0 },
        axis: [{ t: 0.5, chr: "忌炎", skill: "a1" }, { t: 0.8, chr: "凌阳", skill: "a01" },
               { t: 1.2, chr: "散华", skill: "变1" }],
        soloAxis: [{ t: 1.2, chr: "散华", skill: "变1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v493 白吃卡（D310）：**忌炎与凌阳都在轴里、受益者不是散华 ⇒ 一条都不给**。"
          + "忌炎 a1（`jy_pass_cdm`，`skill:\"任意\"` + `zone:\"cdm\"`）与凌阳 a01（`ly_pass_dmg`，`skill:\"任意\"` +"
          + " `onlySkills:[\"变1\"]` + `zone:\"dmg\"`）之后，散华的 `变1` 必须**一位不变**："
          + "吃/中侧绝对伤害 = 对照侧、**比值精确 ×1**、账本无 `jy_pass_cdm`/`ly_pass_dmg`。"
          + "★ 鉴别力：把任一条的 `chr` 写成 `\"*\"`（或挂 `team:true`/`scope`）⇒ 散华的 `变1` 白吃"
          + "（cdm 那条会改 critExp、dmg 那条会改 dmgMult）⇒ 本卡当场判红。"
          + "★ 这一半是这两条唯二的卡网证据 —— 它们的「值/落区」由官方轴（`rotation/忌炎@c0` +6,214.544、"
          + "`rotation/凌阳@c0` +2,356.976）与断言 C537 守。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z12", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z12", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z12", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z12", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z12", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "凌阳", skill: "z11" },
        { t: 1.0, chr: "凌阳", skill: "z12" },
        { t: 1.6, chr: "凌阳", skill: "z14" },
        { t: 2.2, chr: "凌阳", skill: "a11" },
        { t: 2.8, chr: "凌阳", skill: "e01" },
        { t: 3.6, chr: "凌阳", skill: "r1" },
        { t: 4.4, chr: "凌阳", skill: "变1" },
        { t: 5.2, chr: "凌阳", skill: "延1" }
      ],
      // ============================================================
      // ★ v488（M3 剩余 A 类 · v454 §2 **B-04**）：固有【勤修苦练，锯牙磨砺】的**两条门**各一张成对轴。
      //   原文逐字（`1104.json` skill[7]）：
      //     「在共鸣回路**行狮**状态下，每次施放**普攻**后3秒内，下次共鸣回路**飞身式·翻山越涧**将额外造成1次冷凝伤害，
      //       伤害为…的**150%**，此次伤害为**共鸣技能伤害**。」
      //   ⇒ 门有两个：① **行狮状态**（由 `z11` 重击·起势·纵地金光开窗，5 秒 / 狮子奋迅时 10 秒）
      //              ② **普攻后 3 秒内**（施放类型 = 普攻）
      //   ⇒ 观测行只能是 `z14`（飞身式·翻山越涧）**本身**：原文的追加**必然**落在它那一击上
      //      （「下次…飞身式…额外造成1次」）⇒ 本条的 D306「观测行不能自带该事件」在本形状里不适用，
      //      真正的混杂风险全在**触发行**（D308），下面每一档都点名核过。
      //   形状：一条**正档**（两门都开）＋ 两条**反档**（各关一门、只换一处）⇒ 判据取观测行的**绝对值差**（D243）。
      // ============================================================
      extra: [{
        chains: [0], tag: "lyXing",
        why: "**正档**（两门都开）：`z11`（重击·起势·纵地金光）⇒ 进入行狮（5 秒窗）→ `z12`（狂态·摇光金狮舞第一段，施放类型普攻）"
          + "⇒ 开「普攻后 3 秒」窗 → `z14`（飞身式·翻山越涧，t=1.6 同时落在两个窗内）⇒ **应多出 1 段 248.64%**（=165.76×150%）。"
          + "本档是下面两条反档共用的对照半边（同一批行，只差一个窗源）。",
        rows: [
          { t: 0.5, skill: "z11" },
          { t: 1.0, skill: "z12" },
          { t: 1.6, skill: "z14" }
        ]
      }, {
        chains: [0], tag: "lyNoXing",
        why: "**反档①（只关行狮门）**：与 `lyXing` **逐行对齐**，只把开窗的 `z11` 换成 `z01`（重击伤害）——"
          + "同是**重击**（`z11` castTypes 重击；`z01` 无 castTypes ⇒ 回落 `type:\"重击\"`）⇒「凝夜白霜 5 件套」的霜层触发面"
          + "（`triggerTypes:[\"普攻\",\"重击\"]`）与武器层数两臂**同步**，差集只该是「行狮窗」。"
          + "⇒ `z14` **不该**多出那一段（观测行绝对值 = `lyXing` 的主命中那一段）。",
        rows: [
          { t: 0.5, skill: "z01" },
          { t: 1.0, skill: "z12" },
          { t: 1.6, skill: "z14" }
        ]
      }, {
        chains: [0], tag: "lyNoPs",
        why: "**反档②（只关普攻 3 秒窗）**：与 `lyXing` **同一批行、同一顺序**，只把 `z14` 从 t=1.6 挪到 **t=4.2**"
          + "（普攻窗 = 1.0+3 = 4.0 ⇒ 已过期；行狮窗 = 0.5+5 = 5.5 ⇒ **仍在**）⇒ 两个窗只关掉一个，"
          + "武器层（`wp:凌阳:1` 由 z12 开）与凝夜白霜霜层（z12 开的 15 秒窗）**两臂完全相同**"
          + "⇒ 观测行只该少那一段追加（★ 第一版把 z12 挪到 z14 之后，武器层跟着少一层、观测行同时变了两个量 ⇒ 已改）。",
        rows: [
          { t: 0.5, skill: "z11" },
          { t: 1.0, skill: "z12" },
          { t: 4.2, skill: "z14" }
        ]
      }, {
        chains: [0], tag: "lySfx10",
        why: "**行狮 10 秒档**（正档）：`r1` 施放后【狮子奋迅】14 秒窗开 → `z11` 进【行狮】：原文「若同时处于共鸣解放狮子奋迅状态，"
          + "【狮魂】消耗速率降低50%，行狮状态最多可延长至**10秒**」⇒ 行狮窗 = 1.0+10 = 11.0；"
          + "`z12`（普攻，t=7.0）开 3 秒窗 → `z14`（t=8.0）**仍在行狮窗内** ⇒ **应多出 1 段 248.64%**。",
        rows: [
          { t: 0.5, skill: "r1" },
          { t: 1.0, skill: "z11" },
          { t: 7.0, skill: "z12" },
          { t: 8.0, skill: "z14" }
        ]
      }, {
        chains: [0], tag: "lySfx5",
        why: "**行狮 5 秒档**（`lySfx10` 的对照半边）：与 `lySfx10` **同一批行、同一顺序**，只**去掉** `r1` 那一行"
          + "（原文「若**同时处于**共鸣解放狮子奋迅状态…最多可延长至10秒」⇒ 没有 r1 就只有 5 秒档）；"
          + "⇒ 行狮窗 = 1.0+5 = 6.0，`z14`（t=8.0）**已出窗** ⇒ **不该**多出那一段。"
          + "★ 为什么是「删掉 r1」而不是「换成别的技能」（第一版踩的坑，D308）：换 `z01`（重击）会**多开凝夜白霜的霜层**"
          + "（`triggerTypes:[\"普攻\",\"重击\"]`）⇒ 观测行的层数与伤害同时变、差集不止一项；"
          + "而 `r1` 自己的账本只有 `nybs_own_凌阳`+`wp:top:er`（不开霜层、不给武器层），删掉它两臂的霜层与武器层完全同步。"
          + "★ 这一对是「10 秒 vs 5 秒」两档的唯一鉴别点（既有输出轴里 z14 都在 2 秒内，两种读法同值）。",
        rows: [
          { t: 1.0, skill: "z11" },
          { t: 7.0, skill: "z12" },
          { t: 8.0, skill: "z14" }
        ]
      },
      // ============================================================
      // ★ v491（112 号 **J-53**）：共鸣解放 `r1`【狮子奋迅】「凌阳的冷凝伤害加成提升50%」/14 秒。
      //   判据形状 = **同一个角色、同一批技能，只挪 `r1` 的位置**（观测行 = `变1`／`延1`，它们不是触发行 ⇒ D306 不犯）。
      //   两臂的霜层与武器层**完全同步**（这两条轴都没有 `z11`/`z12` ⇒ 不叠霜层、不开 `wp:凌阳:1`；
      //   `r1` 自己的账本只有 `nybs_own_凌阳`+`wp:top:er`）⇒ 差集只该是「狮子奋迅 14 秒窗」。
      // ============================================================
      {
        chains: [0], tag: "lxSfxOn",
        why: "**正档（r1 在前）**：`r1`（共鸣解放·奋进·狮子奋迅，t=0.4）⇒ 狮子奋迅窗 = [0.4, 14.4] ⇒"
          + "`变1`（t=1.2）、`延1`（t=2.0）都在窗内 ⇒ 两条都该吃 冷凝 +50%（观测行绝对值）。",
        rows: [
          { t: 0.4, skill: "r1" },
          { t: 1.2, skill: "变1" },
          { t: 2.0, skill: "延1" }
        ]
      }, {
        chains: [0], tag: "lxSfxOff",
        why: "**对照半边（r1 挪到最后）**：与 `lxSfxOn` **同一批行、同一顺序**，只把 `r1` 从 t=0.4 挪到 **t=2.8** ⇒"
          + "`变1`/`延1` 落在窗**之前** ⇒ 两条都**不该**吃那 50%（绝对值应逐位等于改前）。"
          + "★ 两臂的 `r1` 位置对 `变1`/`延1` 没有别的耦合（它不开霜层、不给武器层），所以差集恰是那一条窗。",
        rows: [
          { t: 1.2, skill: "变1" },
          { t: 2.0, skill: "延1" },
          { t: 2.8, skill: "r1" }
        ]
      },
      // ------------------------------------------------------------
      // ★ v491（J-53 的第二判据）：**14 秒到底有多长** —— 观测行 = `延1`，两臂只有 `延1` 的时刻差 0.5 秒。
      //   两臂都只有 `r1` + `延1` 两行（没有 `z11`/`z12`）⇒ 无霜层、无武器层、无固有窗 ⇒ 差集只该是 14 秒边界。
      // ------------------------------------------------------------
      {
        chains: [0], tag: "lxDurIn",
        why: "**14 秒窗内**：`r1`（t=0.4）⇒ 窗 = [0.4, **14.4**]；`延1` 落在 **t=14.0** ⇒ 应吃那 50%。"
          + "中间那记 `e01`（共鸣技能，t=1.0）只为把轴撑到 3 步（`baseline-run` 闸1 的硬要求），它不开任何窗"
          + "（`st_ly_c2` 是 `变1`、C5 是 5 链、固有要求 `z11`+普攻）⇒ 两臂其余状态逐位相同。",
        rows: [
          { t: 0.4, skill: "r1" },
          { t: 1.0, skill: "e01" },
          { t: 14.0, skill: "延1" }
        ]
      }, {
        chains: [0], tag: "lxDurOut",
        why: "**14 秒窗外**（`lxDurIn` 的对照半边）：同一批行、只把 `延1` 从 14.0 挪到 **t=14.5**（> 14.4）⇒ **不该**吃。"
          + "★ 这一对是「时长按原文 14 秒」的唯一鉴别点：写成 15 秒或 999（常驻）两臂同值 ⇒ 本对立刻判红。",
        rows: [
          { t: 0.4, skill: "r1" },
          { t: 1.0, skill: "e01" },
          { t: 14.5, skill: "延1" }
        ]
      },
      // ------------------------------------------------------------
      // ★ v491（112 号 **J-54**）：C6「**处于行狮状态时**，每次施放 `z14` 后 3 秒内，下 1 次普攻 +100%」的**形态门**。
      //   观测行 = `a11`（普攻，吃 C6 的那一行）。两臂**只有 `z14`/`a11` 的时刻不同**：
      //   `z11`（t=0.4）两臂都在 ⇒ 霜层（15 秒，refresh）与行狮窗（[0.4, 5.4]）起点一致。
      //   ★ 混杂已核（D308）：另一处差异是**固有【勤修苦练】的追加段**（`t <= res.xing` 也要求行狮）
      //     —— 但它落在 `z14` 那两行、**不在观测行 `a11`** 上；`a11` 两条只差 C6 这一项。
      // ------------------------------------------------------------
      {
        chains: [6], tag: "lyC6In",
        why: "**行狮内**：`z11`（t=0.4，重击·起势·纵地金光）⇒ 行狮窗 [0.4, 5.4]；`z14`（t=1.6）在窗内 ⇒"
          + "C6 开窗 3 秒 ⇒ `a11`（t=2.2，普攻）应吃 +100% 普攻增伤（观测行绝对值）。",
        rows: [
          { t: 0.4, skill: "z11" },
          { t: 1.6, skill: "z14" },
          { t: 2.2, skill: "a11" }
        ]
      }, {
        chains: [6], tag: "lyC6Out",
        why: "**行狮外**（`lyC6In` 的对照半边）：同一批行、同一顺序，只把 `z14` 挪到 **t=6.0**、`a11` 挪到 **t=6.6**"
          + "（行狮窗已在 5.4 结束）⇒ 原文「**处于行狮状态时**」不成立 ⇒ `a11` **不该**吃那 +100%。"
          + "★ 门没补时（v386~v490 的写法）这一臂会照样吃到 ⇒ 本对就是那道门的判据。",
        rows: [
          { t: 0.4, skill: "z11" },
          { t: 6.0, skill: "z14" },
          { t: 6.6, skill: "a11" }
        ]
      },
      // ------------------------------------------------------------
      // ★ v494（112 号 **J-56**）：凌阳 **C3** 从静态条目搬到规则侧之后的两对成对卡 ——
      //   条目 `ch__3_skill_55`（普攻 +20%）/ `ch__3_skill_56`（共鸣技能 +10%），窗 = 狮子奋迅持续期 = `res.sfx`。
      //   判据形状 = **同一个角色、同一批技能，只挪 `r1` 的位置**（D321）；观测行都不是触发行（D306 不犯）。
      //   ★ 两臂的差恰是**两项**（都是 `zone:"elem"` 冷凝 + `zone:"skill"` 的 0.50+0.20 落在同一个 `dmgMult` 加法里）：
      //     `lx_sfx_elem` 0.50（v491，狮子奋迅冷凝 +50%，同一个 14 秒窗）＋ C3 那一条 ⇒ `ΔdmgMult` 恰 **0.70**（普攻）／
      //     **0.60**（共鸣技能）。为什么不能只差 C3：两者**窗口完全相同**（都由 `r1` 开、都 14 秒），
      //     摘不开 ⇒ 按 D327 写和式；`lx_sfx_elem` 那一半由 v491 的 `lxDurIn/Out` 单独守（0.5 秒边界那一对）。
      //   ★ 链 3（C3 条款）：0/1 链两臂都吃不到 ⇒ 本对在链 0 上恒等，链号写进 `chains`。
      // ------------------------------------------------------------
      {
        chains: [3], tag: "lyC3AtkIn",
        why: "**窗内（普攻半边）**：`r1`（t=0.4）⇒ 狮子奋迅窗 [0.4, **14.4**]（`res.sfx = t+14`）⇒"
          + "C3 的 `ch__3_skill_55`（普攻 +20%）与 `lx_sfx_elem`（冷凝 +50%）同时生效 ⇒"
          + "`a01`（t=1.8，普攻·冷凝）吃 **0.70 = 0.50 + 0.20**（观测行绝对值）。",
        rows: [
          { t: 0.4, skill: "r1" },
          { t: 1.2, skill: "延1" },
          { t: 1.8, skill: "a01" }
        ]
      }, {
        chains: [3], tag: "lyC3AtkOut",
        why: "**窗外**（`lyC3AtkIn` 的对照半边）：同一批行、同一顺序，只把 `r1` 从 0.4 挪到 **t=2.4**（`a01` 之后）⇒"
          + "`a01` **一项都不该**吃（`dmgMult` 应回到 1.94 = 无窗态）。",
        rows: [
          { t: 1.2, skill: "延1" },
          { t: 1.8, skill: "a01" },
          { t: 2.4, skill: "r1" }
        ]
      },
      {
        chains: [3], tag: "lyC3SklIn",
        why: "**窗内（共鸣技能半边）**：同 `lyC3AtkIn`，观测行换成 `e01`（t=1.8，共鸣技能·冷凝）⇒"
          + "吃 **0.60 = 0.50 + 0.10**（`ch__3_skill_56` 是 10%）⇒ 与普攻那一对合起来把两条 value 分离开"
          + "（只有普攻对红 = 错在 0.20；两对都红且差 0.10 = 错在 0.10；两对都差同一截 = 错在 `lx_sfx_elem`）。",
        rows: [
          { t: 0.4, skill: "r1" },
          { t: 1.2, skill: "延1" },
          { t: 1.8, skill: "e01" }
        ]
      }, {
        chains: [3], tag: "lyC3SklOut",
        why: "**窗外**（`lyC3SklIn` 的对照半边）：同一批行、只把 `r1` 挪到 **t=2.4** ⇒ `e01` 一项都不该吃。",
        rows: [
          { t: 1.2, skill: "延1" },
          { t: 1.8, skill: "e01" },
          { t: 2.4, skill: "r1" }
        ]
      }]
    }
  },
  {
    chr: "桃祈",
    why: "防御倍率 6 条 + 突破防御15.2%（本轮接线）+ C4 防御+50%/5秒 + C5 倍率+50%",
    cases: ["a11", "e1", "r1", "a21", "变1"],
    comps: [
      {
        id: "comp/桃祈~莫特斐/z1/withMate",
        target: "桃祈", targetSkill: "z1", panels: ["桃祈", "莫特斐"], chains: { 桃祈: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "桃祈", skill: "z1" }],
        soloAxis: [{ t: 1, chr: "桃祈", skill: "z1" }],
        expectRange: [1.355437, 1.626524],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.084349264（atk 2165.994 → 2348.694 逐位相除 = ×1.084349264），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.355437, 1.626524]（相对容差不变，新比值 1.496401978）。"
      },
      {
        id: "comp/桃祈~莫特斐/a11/noEat",
        target: "桃祈", targetSkill: "a11", panels: ["桃祈", "莫特斐"], chains: { 桃祈: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "桃祈", skill: "a11" }],
        soloAxis: [{ t: 1, chr: "桃祈", skill: "a11" }],
        expectRange: [1, 1], expectExact: 1,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）在本卡上**结构性吃不到**：该技能走 `scale:def`／`scale:life`，攻击桶不进基座（实测 atk 1801.728 → 1801.728 逐位不变）⇒ 比值仍精确 ×1。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a11", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "桃祈", skill: "a01" },
        { t: 0.9, chr: "桃祈", skill: "a11" },
        { t: 1.5, chr: "桃祈", skill: "e1" },
        { t: 2.1, chr: "桃祈", skill: "a21" },
        { t: 2.7, chr: "桃祈", skill: "r1" },
        { t: 3.5, chr: "桃祈", skill: "变1" },
        { t: 4.3, chr: "桃祈", skill: "延1" }
      ],
      // ★ v486（M3 · 112 号 J-4 落地 · 护盾供体）：C6「护盾期间普攻/重击+40%」的**成对卡**（有盾 ⇒ 吃 / 无盾 ⇒ 不吃）。
      //   真供体 = e1【固若金汤】生成的【磐岩护壁】（原文「当队伍中登场角色受到攻击时，消耗1个【磐岩护壁】」，
      //   C3 把它的持续时间延长至 30 秒 ⇒ 由 `st_tq_c3`（`skill:"e1" dur:30 chain:3`）供窗口）。
      //   ★ 改前这一对看不出差别：`st_tq_c1`（C1「护盾量+40%」，量侧无读者）当时带着 `state:"shield" skill:"任意" dur:999`
      //     = 1 链起永久有盾 ⇒ 无 e1 的对照臂也照样吃满 C6（虚高；实测 c6 无 e1 的 z1 = 1927.161，与有 e1 逐位相同）。
      //   C6 要 6 链 ⇒ 必然已解锁 C3 ⇒ 6 链那档的窗口有原文依据（30 秒）；0~2 链的基础时长原文未给（112 号 D-3／J-7）。
      extra: [{
        chains: [6], tag: "pyShield",
        why: "「有盾 ⇒ 吃」档：e1 生成磐岩护壁（30 秒窗口，C3）→ 后两行 z1（重击）/ a01（普攻）应吃到 `tq_c6_na`／`tq_c6_hv`（+40% 技能增伤）。",
        rows: [
          { t: 0.5, skill: "e1" },          // 磐岩护壁窗口源
          { t: 1.0, skill: "z1" },          // 重击观测行
          { t: 1.4, skill: "a01" }          // 普攻观测行
        ]
      }, {
        chains: [6], tag: "pyNoShield",
        why: "「无盾 ⇒ 不吃」档（与 pyShield **逐行对齐**：把开窗的 e1 换成 a01 第一段普攻，它既不给磐岩护壁也不给技能护盾）"
          + "⇒ 观测行 z1／a01 **不该有** `tq_c6_na`／`tq_c6_hv`，伤害 = 少 0.40 的技能增伤格（绝对值，D243）。"
          + "改前这一半吃满（`st_tq_c1` 永久盾），v486 摘掉之后才成为真正的反证。",
        rows: [
          { t: 0.5, skill: "a01" },         // 不开窗
          { t: 1.0, skill: "z1" },
          { t: 1.4, skill: "a01" }
        ]
      },
      // ★ v487（M3 剩余 A 类 · v454 §2 B-25）：固有【护心】成对卡（有盾 ⇒ 吃 / 无盾 ⇒ 不吃）。
      //   原文（`1601.json` skill[6]）「共鸣技能磐岩护壁持续期间，角色的防御提升15%」⇒ 静态 `tq_pass_def`
      //   （`requires:"shield"` + `zone:"defPct"` 0.15，与 C6 两条/景燃 4 链同一判据）。
      //   ★ 为什么造在 **链 0**：C6 那一对（pyShield/pyNoShield）在链 6，观测行同时吃 `tq_c6_na/hv`（+40% 技能增伤）
      //     ⇒ 两档混在一起。护心是**0 链起**的固有，链 0 的轴里只有它一条在动 ⇒ 干净的隔离档。
      //   ★ 开窗行用 `a21`（御反之隙第一段，`DATA_SHIELD_GRANT.桃祈` 18 秒护盾）而不是 e1：
      //     链 0 没有 `st_tq_c3`（C3 才供磐岩护壁窗口）⇒ e1 在链 0 给不了任何 shield 状态。
      //     这也是本批**照实登记的口径差**：0~2 链磐岩护壁基础时长原文没给（112 号 J-7/J-50），
      //     此时 `requires:"shield"` 被同角色的御反之隙护盾点亮（不是别人冒充供体，D305 不犯）。
      {
        chains: [0],
        tag: "hxShield",
        why: "「有盾 ⇒ 吃」档（v487）：a01 → a21（御反之隙第一段，给 18 秒护盾）→ a11 观测行"
          + " ⇒ a11 应带 `tq_pass_def`，绝对值比「无盾」档高（防御 +15% 的那一格）。"
          + "★ 观测行为什么必须是 `a11` 而不是 `z1`：护心的落区是 `defPct`，而桃祈**只有 6 条 `scale:\"def\"` 的技能**"
          + "（a11/e1/a21/a22/a23/r1）吃防御；`z1`（重击）走攻击桶 ⇒ 本批第一版拿 z1 当观测行，实测两臂逐位相同（9,849.995 = 9,849.995）"
          + "（「条目在、数字 0」的假绿形状，D240 的「结构性 0」）。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "a21" },
          { t: 1.5, skill: "a11" }
        ]
      }, {
        chains: [0],
        tag: "hxNoShield",
        why: "「无盾 ⇒ 不吃」档（与 hxShield **逐行对齐**：只把开窗的 a21 换成 a01 第三段普攻，它不给任何护盾）"
          + " ⇒ a11 观测行**不该**带 `tq_pass_def`（判据取绝对值，D243）。",
        rows: [
          { t: 0.5, skill: "a01" },
          { t: 1.0, skill: "a01" },
          { t: 1.5, skill: "a11" }
        ]
      }]
    }
  },
  {
    chr: "渊武",
    why: "防御倍率 15 条 + 本轮补接 4 条（雷厉风行三/五段、蹑风追雷、闪避反击）+ 固有决电+40% + C6 全队防御32%",
    cases: ["e13", "e21", "a16", "a18", "r1"],
    comps: [
      {
        id: "comp/渊武~莫特斐/z1/withMate",
        target: "渊武", targetSkill: "z1", panels: ["渊武", "莫特斐"], chains: { 渊武: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "渊武", skill: "z1" }],
        soloAxis: [{ t: 1, chr: "渊武", skill: "z1" }],
        expectRange: [1.355437, 1.626524],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.084349264（atk 2165.994 → 2348.694 逐位相除 = ×1.084349264），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.355437, 1.626524]（相对容差不变，新比值 1.496401914）。"
      },
      {
        id: "comp/渊武~莫特斐/e21/noEat",
        target: "渊武", targetSkill: "e21", panels: ["渊武", "莫特斐"], chains: { 渊武: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "渊武", skill: "e21" }],
        soloAxis: [{ t: 1, chr: "渊武", skill: "e21" }],
        expectRange: [1, 1], expectExact: 1,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）在本卡上**结构性吃不到**：该技能走 `scale:def`／`scale:life`，攻击桶不进基座（实测 atk 1885.824 → 1885.824 逐位不变）⇒ 比值仍精确 ×1。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e13", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e13", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e13", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e13", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e13", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "渊武", skill: "e01" },
        { t: 0.9, chr: "渊武", skill: "e11" },
        { t: 1.4, chr: "渊武", skill: "e13" },
        { t: 2.0, chr: "渊武", skill: "a16" },
        { t: 2.6, chr: "渊武", skill: "a17" },
        { t: 3.2, chr: "渊武", skill: "r1" },
        { t: 4.0, chr: "渊武", skill: "变1" },
        { t: 4.8, chr: "渊武", skill: "延1" }
      ]
    }
  },
  {
    chr: "维里奈",
    why: "C6 星星花绽放+20%（本轮新补）+ C4 全队衍射15% + 星星花三条（重击/空中）",
    cases: ["z11", "r1", "r2", "e1", "变1"],
    comps: [
      {
        id: "comp/维里奈~莫特斐/z11/withMate",
        target: "维里奈", targetSkill: "z11", panels: ["维里奈", "莫特斐"], chains: { 维里奈: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "维里奈", skill: "z11" }],
        soloAxis: [{ t: 1, chr: "维里奈", skill: "z11" }],
        expectRange: [1.345371, 1.614445],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.076296988（atk 2468.315 → 2656.64 逐位相除 = ×1.076296988），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.345371, 1.614445]（相对容差不变，新比值 1.485289928）。"
      },
      {
        id: "comp/维里奈~莫特斐/a1/noEat",
        target: "维里奈", targetSkill: "a1", panels: ["维里奈", "莫特斐"], chains: { 维里奈: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "维里奈", skill: "a1" }],
        soloAxis: [{ t: 1, chr: "维里奈", skill: "a1" }],
        expectRange: [1.076297538, 1.076297538], expectExact: 1.076297538,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2468.315 → 2656.64 逐位相除 = ×1.076296988；卡上按生成器同口径记 1.076297538，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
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
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "维里奈", skill: "a1" },
        { t: 0.9, chr: "维里奈", skill: "e1" },
        { t: 1.4, chr: "维里奈", skill: "z11" },
        { t: 2.0, chr: "维里奈", skill: "空11" },
        { t: 2.6, chr: "维里奈", skill: "r1" },
        { t: 3.4, chr: "维里奈", skill: "r2" },
        { t: 4.2, chr: "维里奈", skill: "变1" },
        { t: 5.0, chr: "维里奈", skill: "延1" }
      ],
      // ★ v492（M3 剩余 · 纯接线 B-36）：固有【自然的献礼】「队伍中的角色攻击提升20%，持续20秒」。
      //   成对轴判据 = **触发行不动、只挪观测行的时刻**（20 秒窗内 vs 窗外）：观测行 = `a1`/`a2`（普攻，不是触发行 ⇒ D306 不犯）；
      //   两臂的 `z11` 都在 t=0.5 同一位置 ⇒ 其余窗与武器层完全同步 ⇒ 差集只该是 `wln_pass_atk`。
      extra: [{
        chains: [0], tag: "wlnAtkIn",
        why: "**20 秒窗内**：`z11`（重击·星星花绽放，t=0.5）⇒ 自然的献礼窗 = [0.5, 20.5] ⇒ `a1`(2.0)/`a2`(3.0) 都在窗内 ⇒ 攻击桶该 +20%（观测行绝对值）。",
        rows: [
          { t: 0.5, skill: "z11" },
          { t: 2.0, skill: "a1" },
          { t: 3.0, skill: "a2" }
        ]
      }, {
        chains: [0], tag: "wlnAtkOut",
        why: "**20 秒窗外**（`wlnAtkIn` 的对照半边）：触发行 `z11` 仍在 t=0.5，只把观测行挪到 **22.0 / 23.0**（> 20.5）⇒ 两条都**不该**吃那 20%。"
          + "★ 这是「时长按原文 20 秒」的唯一鉴别点：写成 999（常驻）或 23 秒以上时两臂同值 ⇒ 本对立刻判红。",
        rows: [
          { t: 0.5, skill: "z11" },
          { t: 22.0, skill: "a1" },
          { t: 23.0, skill: "a2" }
        ]
      }]
    }
  },
  {
    chr: "安可",
    why: "黑咩/白咩两套技能 + C3 重击倍率40% + C4 全队热熔20%",
    cases: ["r01", "r11", "a21", "e11", "变1"],
    comps: [
      {
        id: "comp/安可~莫特斐/z01/withMate",
        target: "安可", targetSkill: "z01", panels: ["安可", "莫特斐"], chains: { 安可: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "安可", skill: "z01" }],
        soloAxis: [{ t: 1, chr: "安可", skill: "z01" }],
        expectRange: [1.346789, 1.616147],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.077431056（atk 2687.875 → 2896 逐位相除 = ×1.077431056），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.346789, 1.616147]（相对容差不变，新比值 1.486854953）。"
      },
      {
        id: "comp/安可~莫特斐/e01/noEat",
        target: "安可", targetSkill: "e01", panels: ["安可", "莫特斐"], chains: { 安可: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "安可", skill: "e01" }],
        soloAxis: [{ t: 1, chr: "安可", skill: "e01" }],
        expectRange: [1.077431073, 1.077431073], expectExact: 1.077431073,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2687.875 → 2896 逐位相除 = ×1.077431056；卡上按生成器同口径记比值，差 ≤3e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。★ v471 只改末位（1.077431042 → **1.077431049**）：安可的 e01 是**共鸣技能**，v471 接的【熔山裂谷】5 件套（热熔 +30%）**两侧各自由自己的 e01 触发** ⇒ 比值语义一个字没变，变的只是 3 位舍入残差（吃/中侧 30838.088/28621.867 → 35420.271/32874.745，两侧同乘 ×1.148585/×1.148585）。★ v492 再改一次末位（1.077431049 → **1.077431073**）：本批接了安可固有【咩咩加油歌】（热熔 +10%，由 e01 自己触发 ⇒ 两侧同乘）⇒ 绝对值又变大、3 位小数舍入残差跟着挪 2.4e-8；判据（精确比值）与鉴别力一字未动。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "安可", skill: "a01" },
        { t: 0.9, chr: "安可", skill: "e01" },
        { t: 1.4, chr: "安可", skill: "r01" },
        { t: 2.2, chr: "安可", skill: "a21" },
        { t: 2.8, chr: "安可", skill: "a22" },
        { t: 3.4, chr: "安可", skill: "z11" },
        { t: 4.0, chr: "安可", skill: "r11" },
        { t: 4.8, chr: "安可", skill: "变1" },
        { t: 5.6, chr: "安可", skill: "延1" }
      ],
      // ★ v471：熔山裂谷 5 件套的**套装门**成对轴 —— 行与官方轴逐行相同，只把套装换成 `clqz`
      //   （长路启航之星：同为「热熔伤害提升10%」的 2 件套；它的 5 件套要「为敌人添加【聚爆效应】或
      //    【震谐·偏移】」，安可做不到 ⇒ 惰性）⇒ `rslg_p5_安可`（热熔 +30%）一条都不该出现，
      //   整轴累计必须回到**改前绝对值 127,437.452**（鉴别点 = 绝对值，D243）。
      //   ⚠ 第一版用 `bbfs`（斑驳粉饰之沫）**不成立**：它的 5 件套第二半「延奏后下一个变奏登场角色热熔 +25%」
      //     会在 延1 那一行触发（实测 cum 128,459.592、延1 多一条 `bbfs_p5b`）⇒ 换套装就不再是「只差本套 5 件套一项」。
      //   ★ v492（M3 剩余 · 纯接线 B-17）：固有【咩咩加油歌】「安可的热熔伤害加成提升10%，持续10秒」的两臂
      //     **加进同一个 `extra` 数组**（⚠ 第一版另起了一个 `extra:` 键 —— 同一对象字面量里重名键后者覆盖前者，
      //     新轴一条没生成，属真踩过的坑，已写进 26 号 D323）。
      //     判据 = 触发行 `e01`（热力羊咩）不动、只挪观测行（`a01`/`a02`，普攻 ⇒ 不是触发行，D306 不犯）
      //     ⇒ 差集只该是 `ake_pass_melt`（实测 ΔdmgMult 恰 0.10 → 热熔桶 2.50 vs 2.40）。
      extra: [{
        chains: [0], tag: "akeMeltIn",
        why: "**10 秒窗内**：`e01`（共鸣技能·热力羊咩，t=0.5）⇒ 咩咩加油歌窗 = [0.5, 10.5] ⇒ `a01`(2.0)/`a02`(3.0) 都在窗内 ⇒ 热熔伤害 +10%。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 2.0, skill: "a01" },
          { t: 3.0, skill: "a02" }
        ]
      }, {
        chains: [0], tag: "akeMeltOut",
        why: "**10 秒窗外**（`akeMeltIn` 的对照半边）：触发行 `e01` 仍在 t=0.5，只把观测行挪到 **12.0 / 13.0**（> 10.5）⇒ 两条都**不该**吃那 10%。"
          + "★ 这是「时长按原文 10 秒」的唯一鉴别点（写成 999 常驻时两臂同值）。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 12.0, skill: "a01" },
          { t: 13.0, skill: "a02" }
        ]
      }, {
        chains: [0], tag: "rlOff", setOverride: { "安可": "clqz" },
        why: "**套装门**成对轴（v471）：只换套装 id，5 槽/副词条/武器/链数/轴行一位不动 ⇒ e01 不再开【熔山裂谷】的窗"
          + "（鉴别点 = 绝对值：整轴 cum 应 = 改前 127,437.452）",
        rows: [
          { t: 0.4, skill: "a01" },
          { t: 0.9, skill: "e01" },
          { t: 1.4, skill: "r01" },
          { t: 2.2, skill: "a21" },
          { t: 2.8, skill: "a22" },
          { t: 3.4, skill: "z11" },
          { t: 4.0, skill: "r11" },
          { t: 4.8, skill: "变1" },
          { t: 5.6, skill: "延1" }
        ]
      }]
    }
  },
  {
    chr: "鉴心",
    why: "C4 涤净力场+80%/14秒（本轮新补）+ 行气/降气/冲拳三族 + C1~C5 去手动门",
    windowCases: ["r1", "r2"],
    cases: ["r1", "r2", "e01", "z1", "变1"],
    comps: [
      {
        id: "comp/鉴心~莫特斐/z1/withMate",
        target: "鉴心", targetSkill: "z1", panels: ["鉴心", "莫特斐"], chains: { 鉴心: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "鉴心", skill: "z1" }],
        soloAxis: [{ t: 1, chr: "鉴心", skill: "z1" }],
        expectRange: [1.352993, 1.623592],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.082394783（atk 2523.218 → 2731.118 逐位相除 = ×1.082394783），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.352993, 1.623592]（相对容差不变，新比值 1.493704705）。"
      },
      {
        id: "comp/鉴心~莫特斐/e01/noEat",
        target: "鉴心", targetSkill: "e01", panels: ["鉴心", "莫特斐"], chains: { 鉴心: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "鉴心", skill: "e01" }],
        soloAxis: [{ t: 1, chr: "鉴心", skill: "e01" }],
        expectRange: [1.082394761, 1.082394761], expectExact: 1.082394761,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2523.218 → 2731.118 逐位相除 = ×1.082394783；卡上按生成器同口径记 1.082394761，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r1", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "鉴心", skill: "a1" },
        { t: 0.9, chr: "鉴心", skill: "z1" },
        // ★ v391 B12b：C6【向己而生】=「混元气旋期间施展冲拳 → 特殊行气反击 556.67%」，
        //   触发链是 z1（混元气旋）→ e21（冲拳）→ 轴上必须真有这一手，否则守不到这条机制。
        { t: 1.2, chr: "鉴心", skill: "e21" },
        { t: 1.6, chr: "鉴心", skill: "e01" },
        { t: 2.0, chr: "鉴心", skill: "e11" },
        { t: 2.6, chr: "鉴心", skill: "r1" },
        { t: 3.4, chr: "鉴心", skill: "r2" },
        { t: 4.2, chr: "鉴心", skill: "变1" },
        { t: 5.0, chr: "鉴心", skill: "延1" }
      ]
    }
  },
  {
    chr: "秧秧",
    why: "C4 释羽倍率+95% / C5 朔风旋涌+85% + C6 全队攻击20%（去手动门）",
    cases: ["r1", "z11", "e1", "空11", "变1"],
    comps: [
      {
        id: "comp/秧秧~莫特斐/z01/withMate",
        target: "秧秧", targetSkill: "z01", panels: ["秧秧", "莫特斐"], chains: { 秧秧: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "秧秧", skill: "z01" }],
        soloAxis: [{ t: 1, chr: "秧秧", skill: "z01" }],
        expectRange: [1.36675, 1.640099],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.093399658（atk 2016.335 → 2204.66 逐位相除 = ×1.093399658），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.36675, 1.640099]（相对容差不变，新比值 1.508891566）。"
      },
      {
        id: "comp/秧秧~莫特斐/e1/noEat",
        target: "秧秧", targetSkill: "e1", panels: ["秧秧", "莫特斐"], chains: { 秧秧: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "秧秧", skill: "e1" }],
        soloAxis: [{ t: 1, chr: "秧秧", skill: "e1" }],
        expectRange: [1.088967928, 1.088967928], expectExact: 1.088967928,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2116.775 → 2305.1 逐位相除 = ×1.088967887；卡上按生成器同口径记 1.088967928，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r1", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "秧秧", skill: "a1" },
        { t: 0.9, chr: "秧秧", skill: "e1" },
        { t: 1.4, chr: "秧秧", skill: "z11" },
        { t: 2.0, chr: "秧秧", skill: "空11" },
        { t: 2.6, chr: "秧秧", skill: "r1" },
        { t: 3.4, chr: "秧秧", skill: "变1" },
        { t: 4.2, chr: "秧秧", skill: "延1" }
      ],
      // ============================================================
      // ★ v494（112 号 **B-32**）：秧秧 固有【怀悯】`yy_pass_huaimin`（`elem` 气动 0.08 / 8 秒 / `skill:"变1"`）的成对卡。
      //   原文（`1402.json` skill[7]）「施放变奏技能湛蓝礼赞后，秧秧的气动伤害加成提升8%，效果持续8秒。」
      //   ★ 观测行只能取**第 2 记 `a1`**（普攻·气动）：第 1 记 `a1`(0.4) 在两窗之前 ⇒ 两臂逐位相同（天然对照行）。
      //   ★ 两臂的差 = **两项**（都是 `zone:"elem"` 气动、同一个桶）：`xgcf_p5_秧秧` 0.30（啸谷长风 5 件套，变1 触发、15 秒）
      //     ＋ `yy_pass_huaimin` 0.08 ⇒ `ΔdmgMult` 恰 **0.38**（D327：多项要写成和式，不许拿单乘区比值去比）。
      //   ★ 不用 `setOverride` 换套装：官方 spec 就是 `xgcf`，与官方轴同一份面板（D328 的坑一条不碰）。
      // ============================================================
      extra: [{
        chains: [0], tag: "yyHmIn",
        why: "**窗内**：`变1`（湛蓝礼赞，t=1.0）⇒ 固有【怀悯】与【啸谷长风】5 件套同时开窗 ⇒"
          + "第 2 记 `a1`（t=2.0，普攻·气动）吃 **0.38 = 0.30 + 0.08**（观测行绝对值）。"
          + "第 1 记 `a1`(0.4) 在两窗之前 ⇒ 两臂逐位相同（这就是本对的天然对照，不需要额外行）。",
        rows: [
          { t: 0.4, skill: "a1" },
          { t: 1.0, skill: "变1" },
          { t: 2.0, skill: "a1" }
        ]
      }, {
        chains: [0], tag: "yyHmOut",
        why: "**窗外**（`yyHmIn` 的对照半边）：同一批行、同一顺序，只把 `变1` 从 1.0 挪到 **t=2.8**（第 2 记 `a1` 之后）⇒"
          + "第 2 记 `a1` **不该**吃那两项（逐位等于第 1 记 1761.763898）。",
        rows: [
          { t: 0.4, skill: "a1" },
          { t: 2.0, skill: "a1" },
          { t: 2.8, skill: "变1" }
        ]
      }]
    }
  },
  {
    chr: "散华",
    why: "C3 目标<70%生命+35%（本轮删掉与其叠算的常驻那条）+ C4 爆裂倍率+120% + C6 引爆冰棱/冰川后全队攻击20%",
    cases: ["z21", "z11", "r1", "e1", "变1"],
    comps: [
      {
        id: "comp/散华~莫特斐/z01/withMate",
        target: "散华", targetSkill: "z01", panels: ["散华", "莫特斐"], chains: { 散华: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "散华", skill: "z01" }],
        soloAxis: [{ t: 1, chr: "散华", skill: "z01" }],
        expectRange: [1.367391, 1.640869],
        note: "维度②「吃」：莫特斐延奏怒意移调给下一位登场角色**重击**伤害加深38%（14 秒）→ 目标是重击，必须吃到。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值 = 旧值 × 1.093912968（atk 2065.21 → 2259.16 逐位相除 = ×1.093912968），人工区间 [1.25, 1.5] 同步 ×同一系数 ⇒ [1.367391, 1.640869]（相对容差不变，新比值 1.509599922）。"
      },
      {
        id: "comp/散华~莫特斐/e1/noEat",
        target: "散华", targetSkill: "e1", panels: ["散华", "莫特斐"], chains: { 散华: 0, 莫特斐: 0 },
        axis: [{ t: 0.5, chr: "莫特斐", skill: "延1" }, { t: 1, chr: "散华", skill: "e1" }],
        soloAxis: [{ t: 1, chr: "散华", skill: "e1" }],
        expectRange: [1.089433576, 1.089433576], expectExact: 1.089433576,
        note: "维度②「不吃」对照：同一条延奏只加**重击** → 该技能不是重击，必须一位不变（同组另一半）。＋**轻云出月 5 件套**（莫特斐穿，v465 接线）也落在「吃」这一侧：延1 后下一个登场角色 +22.5% 攻击 ⇒ 比值**不再是 ×1**，而是攻击桶比值（atk 2168.65 → 2362.6 逐位相除 = ×1.089433519；卡上按生成器同口径记 1.089433576，差 ≤2e-8 = 两侧先按 3 位小数取值再相除的舍入残差，与其余 12 张同口径）。**怒意移调的 38% 重击加深仍必须不生效** —— 若误生效，比值会再多 ×1.38，这半边的鉴别力不变。"
      },
      // ============================================================
      // ★ v485（112 号 **J-34**）：`ygyczy` 逆光跃彩之约 p5 —— 「角色施放延奏技能后，**下一个变奏技能登场的角色**
      //   攻击提升 15%，**其**每点谐度破坏增幅还会使攻击**额外提升 0.3%**，**上限 15%**，持续 15 秒，
      //   **若切换至其他角色则该效果提前结束**」= 静态条目 `ygyczy_p5_next_{chr}`
      //   （`chr:"*"` + `wear:true` + `fromSet:"ygyczy"` + `skill:"延1"` + `forNext:true` + `untilLeave:true`
      //    + `zone:"atk"` + `value:0.15` + `hbAdd:{per:0.003, cap:0.15}`）。
      //   **五张卡四件事**（每张只动一个变量）：
      //     ① `ygNext`      —— 受益者 hb=10（默认）⇒ 攻击 +0.15+0.03 = **+0.18**，且**施放者 hb=50 也不该涨**
      //                        ⇒ 这张卡同时是「主语 = 受益者，不是施放者」的**主判据**（读错主语会变成 +0.30）；
      //     ② `ygHbHigh`   —— 施放者 10 / 受益者 50 ⇒ +0.15+0.15 = **+0.30**（与 ① 成对，主语反过来再钉一次）；
      //     ③ `ygCap`      —— 受益者 200 ⇒ 额外那半**封顶 15%** ⇒ 与 ② **逐位相等**（D187 的绝对值判据）；
      //     ④ `ygLeave` / `ygKeep` —— 施放者**再次登场**就提前结束（实现口径，见条目注释）⇒ 关窗侧精确 ×1、
      //                        开窗侧 +0.18；两张一起才钉住「提前结束」这件事。
      //   ★ 算术（D187，不抄实测）：白值攻击 = 849，`hbAdd` 的 +Δ 直接加进 `atkPct` ⇒ 攻击 = 849×(1+P)+固定值。
      //     丹瑾这一击实测 atk 2039.795 → 2192.615（+152.82 = 849×0.18）/ → 2294.495（+254.7 = 849×0.30），
      //     其余乘区两侧完全一致 ⇒ **比值 = 攻击比值**：1.0749193（+0.18）/ 1.1248655（+0.30）。
      //     卡上区间各取 ±5e-5（只吸收「两侧各按 3 位小数取值再相除」的舍入残差；仍能把 1.0 / 1.1249 两种错法挡在外面）。
      // ============================================================
      {
        id: "comp/散华~丹瑾/变1/ygNext",
        target: "丹瑾", targetSkill: "变1", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "ygyczy" },
        hbOverride: { 散华: 50, 丹瑾: 10 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.5, chr: "丹瑾", skill: "变1" }],
        soloAxis: [{ t: 1.5, chr: "丹瑾", skill: "变1" }],
        expectRange: [1.0748693, 1.0749693],
        note: "★ v485（J-34）正半 + **主语判据**：散华穿【逆光跃彩之约】施放延1 → 下一个变奏登场的丹瑾必须吃"
          + " +0.15 + 0.003×hb 攻击。**施放者 hb=50、受益者 hb=10** ⇒ 正确值 = +0.18（攻击 2039.795 → 2192.615，"
          + "比值 1.0749193）；若实现按**施放者**读 hb（v466 踩过的主语错位），这一格会变成 +0.30（比值 1.1248655）⇒ 判红。"
          + "★ 散华 `setOverride` 换掉她的默认【轻云出月】：轻云延1 也给下一位 +22.5% 攻击，混进来就分不清是谁给的。"
      },
      {
        id: "comp/散华~丹瑾/变1/ygHbHigh",
        target: "丹瑾", targetSkill: "变1", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "ygyczy" },
        hbOverride: { 散华: 10, 丹瑾: 50 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.5, chr: "丹瑾", skill: "变1" }],
        soloAxis: [{ t: 1.5, chr: "丹瑾", skill: "变1" }],
        expectRange: [1.1248155, 1.1249155],
        note: "★ v485（J-34）主语反向：**施放者 hb=10、受益者 hb=50** ⇒ +0.15 + 0.15 = +0.30（攻击 2039.795 → 2294.495，"
          + "比值 1.1248655）。与 `ygNext` 成对：两张的 hb 互换后数值必须**互换**，"
          + "这正是「读的是受益者面板」的判别式（若按施放者读，两张会各自拿到对方的值）。"
      },
      {
        id: "comp/散华~丹瑾/变1/ygCap",
        target: "丹瑾", targetSkill: "变1", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "ygyczy" },
        hbOverride: { 散华: 10, 丹瑾: 200 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.5, chr: "丹瑾", skill: "变1" }],
        soloAxis: [{ t: 1.5, chr: "丹瑾", skill: "变1" }],
        expectRange: [1.1248155, 1.1249155],
        note: "★ v485（J-34）**上限 15%**：受益者 hb=200（远超 50 点临界）⇒ 额外那半封顶 0.15 ⇒ 总加成仍是 +0.30，"
          + "**绝对伤害与 `ygHbHigh`（hb=50）逐位相等**（攻击 2294.495 两边同值）。"
          + "缺 `Math.min(cap, …)` 的话这里是 0.15+0.6 = +0.75（比值 1.312…）⇒ 判红。"
          + "★ 50 点正是临界（0.003×50 = 0.15）：所以 ② 与 ③ 两张卡同时钉住「临界点」和「超过不再涨」。"
      },
      {
        id: "comp/散华~丹瑾/z11/ygLeave",
        target: "丹瑾", targetSkill: "z11", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "ygyczy" },
        hbOverride: { 散华: 10, 丹瑾: 10 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.0, chr: "丹瑾", skill: "变1" },
               { t: 8.0, chr: "散华", skill: "a01" }, { t: 9.0, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 9.0, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v485（J-34）**提前结束（关窗侧）**：散华 0.5s 延1 开窗（15 秒），丹瑾 1.0s 变1 登场，"
          + "散华 **8.0s 再次登场** ⇒ `untilLeave` 闭合 ⇒ 9.0s 丹瑾 z11 **精确 ×1**、账本无 `ygyczy_p5_next`。"
          + "⚠ 实现口径（与 `ktrl_yy_deep` 同族、26 号已登记的既有近似）：闭合点是「**施放者再次登场**」，"
          + "不是原文的「切到任何别的角色」—— 别人登场不关窗。摘掉 `untilLeave` 或摘掉 id 模板里的 `{chr}`"
          + "（`instOf` 就没了、闭合判据找不到归属者）⇒ 本条窗活到 15.5s、丹瑾白吃 +0.18 ⇒ 本卡判红。"
      },
      {
        id: "comp/散华~丹瑾/z11/ygKeep",
        target: "丹瑾", targetSkill: "z11", panels: ["散华", "丹瑾"], chains: { 散华: 0, 丹瑾: 0 },
        setOverride: { 散华: "ygyczy" },
        hbOverride: { 散华: 10, 丹瑾: 10 },
        axis: [{ t: 0.5, chr: "散华", skill: "延1" }, { t: 1.0, chr: "丹瑾", skill: "变1" },
               { t: 9.0, chr: "丹瑾", skill: "z11" }],
        soloAxis: [{ t: 9.0, chr: "丹瑾", skill: "z11" }],
        expectRange: [1.0748693, 1.0749693],
        note: "★ v485（J-34）**提前结束（开窗侧）**：同一条轴去掉「散华 8.0s 再次登场」那一行 ⇒ 窗一直开到 15.5s ⇒ "
          + "9.0s 的 z11 **照吃** +0.18（攻击 2039.795 → 2192.615，比值 1.0749193）。"
          + "与 `ygLeave` 成对：只有一张的话「`untilLeave` 写不写」两态同绿（关窗侧单卡无法区分「没接线」和「窗口按原文结束」）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "散华", skill: "a1" },
        { t: 0.9, chr: "散华", skill: "e1" },
        { t: 1.4, chr: "散华", skill: "z11" },
        { t: 2.0, chr: "散华", skill: "z22" },
        { t: 2.6, chr: "散华", skill: "z21" },
        { t: 3.2, chr: "散华", skill: "r1" },
        { t: 4.0, chr: "散华", skill: "变1" },
        { t: 4.8, chr: "散华", skill: "延1" }
      ],
      // ★ v458（M2d 乘区族回扫 A-11）：上面那条官方轴**看不见 C4**。
      //   原文（1102.json mingzuo[3]）「并且5秒内的下次重击爆裂伤害提升120%」= `sh_c4_mult` 由 r1 开 5 秒窗，
      //   而官方轴里 z11 排在 t=1.4、r1 排在 t=3.2 —— **窗口比那一击晚开**，条目从来没生效过
      //   ⇒ 改 zone（mult→dmg）在 1,008 张卡上 0 数字差 = D209「卡网测不出 ≠ 没问题」的活案例。
      //   这条 extra 轴唯一的用途：把 z11 放到 r1 之后 1 秒（窗内），让「链 3 不吃 / 链 4 吃」和
      //   「落 mult 还是落 dmg」都在卡上看得见（闸1 要求输出轴至少 3 步，故补一行 a1）。
      extra: [{
        tag: "z11win",
        // 链档取 3/6（闸1 的 C247 口径：轴卡链号只许 0/1/3/6）—— 链 3 没 C4、链 6 有，同样成对
        chains: [3, 6],
        rows: [{ t: 0.5, chr: "散华", skill: "a1" }, { t: 1.5, chr: "散华", skill: "r1" },
               { t: 2.5, chr: "散华", skill: "z11" }],
        why: "「C4 爆裂 5 秒窗」的落点轴 —— sh_c4_mult 已从 mult 改回 dmg（原文「伤害提升120%」）；"
          + "链 3 没这条（0 吃）、链 4 起 z11 的增伤桶 +1.20 ⇒ 卡上看得见，改回 mult 必判红"
      }]
    }
  },
  {
    chr: "莫特斐",
    why: "自己的延奏怒意移调「下一位重击加深38%」（本轮新补，forNext）+ C3 加强音爆伤30% + 瞄准两条按原文归重击",
    cases: ["r01", "r11", "e11", "a5", "变1"],
    comps: [
      {
        id: "comp/莫特斐~忌炎/a5/withMate",
        target: "莫特斐", targetSkill: "a5", panels: ["莫特斐", "忌炎"], chains: { 莫特斐: 0, 忌炎: 4 },
        axis: [{ t: 0.5, chr: "忌炎", skill: "r1" }, { t: 1, chr: "莫特斐", skill: "a5" }],
        soloAxis: [{ t: 1, chr: "莫特斐", skill: "a5" }],
        expectRange: [1.1, 1.35],
        note: "维度②「吃」：忌炎 4 链「解放后全队重击伤害+25%」（team:true）→ 莫特斐的瞄准 a5 是重击，必须吃到"
      },
      {
        id: "comp/莫特斐~忌炎/e11/noEat",
        target: "莫特斐", targetSkill: "e11", panels: ["莫特斐", "忌炎"], chains: { 莫特斐: 0, 忌炎: 4 },
        axis: [{ t: 0.5, chr: "忌炎", skill: "r1" }, { t: 1, chr: "莫特斐", skill: "e11" }],
        soloAxis: [{ t: 1, chr: "莫特斐", skill: "e11" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照：同一条全队重击加深 → e11 是共鸣技能，必须一位不变"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a5", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a5", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a5", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a5", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a5", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "莫特斐", skill: "a1" },
        { t: 0.9, chr: "莫特斐", skill: "e01" },
        { t: 1.4, chr: "莫特斐", skill: "a5" },
        { t: 2.0, chr: "莫特斐", skill: "r01" },
        { t: 3.0, chr: "莫特斐", skill: "r11" },
        { t: 3.8, chr: "莫特斐", skill: "e11" },
        { t: 4.4, chr: "莫特斐", skill: "变1" },
        { t: 5.2, chr: "莫特斐", skill: "延1" }
      ],
      // ★ v492（M3 剩余 · 纯接线 B-37）：固有【密接和应】「共鸣技能怒火赋格的伤害提升25%（激昂变奏后8秒内）」。
      //   成对轴判据 = 触发行 `e01`（激昂变奏）不动、只挪观测行（`e11` = 怒火赋格，真的吃那个乘区 D309）。
      //   实测 ΔdmgMult 恰 0.25（e11 桶 2.169 vs 1.919）；`a1` 两臂逐位相同 = 只给点名技能的旁证。
      extra: [{
        chains: [0], tag: "mtfSongIn",
        why: "**8 秒窗内**：`e01`（共鸣技能·激昂变奏，t=0.5）⇒ 密接和应窗 = [0.5, 8.5] ⇒ `e11`（怒火赋格，t=2.0）在窗内 ⇒ 该技能伤害 +25%。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 2.0, skill: "e11" },
          { t: 3.0, skill: "a1" }
        ]
      }, {
        chains: [0], tag: "mtfSongOut",
        why: "**8 秒窗外**（`mtfSongIn` 的对照半边）：触发行 `e01` 仍在 t=0.5，只把观测行挪到 **12.0 / 13.0**（> 8.5）⇒ `e11` **不该**吃那 25%（`a1` 两臂本就相同）。"
          + "★ 这是「时长按原文 8 秒」的唯一鉴别点（写成 999 常驻时两臂同值）。",
        rows: [
          { t: 0.5, skill: "e01" },
          { t: 12.0, skill: "e11" },
          { t: 13.0, skill: "a1" }
        ]
      }, {
        // ★ dmg-linna-c3-mofei-card：多层 + 窗末边界专用轴（C4 = 17 秒窗）。
        //   窗内连续加强音把层数推到 4/5/6；t=17.5 恰等于 mtWin，t=17.6 必须在窗外。
        chains: [4], tag: "songLayers",
        why: "莫特斐 C4【宣泄的华尔兹】17 秒浮翼狂想窗：r01@0.5 开窗（窗末 17.5）→ a1@1.0/1.4/1.8 与显式 r11@2.2 逐次叠层，"
          + "a1@17.4 仍在窗内；r11@17.5 吃窗末层并带 mtf_song_dmg，r11@17.6 必须完全不吃该 buff。"
          + "这张卡同时守「下次的」多层曲线、0.35 秒叠层 ICD 与窗末重置边界。",
        rows: [
          { t: 0.5, skill: "r01" },
          { t: 1.0, skill: "a1" },
          { t: 1.4, skill: "a1" },
          { t: 1.8, skill: "a1" },
          { t: 2.2, skill: "r11" },
          { t: 17.4, skill: "a1" },
          { t: 17.5, skill: "r11" },
          { t: 17.6, skill: "r11" },
        ]
      }]
    }
  },
  // ============================================================
  //  v389 B11（1.0 段 · 漂泊者四形态）—— 四个不同角色，四条独立定义
  //  四人共用「声之容器」天赋面板与迅刀，机制完全不同（导电=超负荷/千声翻涌/电磁来源；
  //  气动=抃风儛润/缥缈无相/弦风息；湮灭=暗涌/灭音/第5段普攻追加；衍射=浮声千斩/回声/光噪）。
  // ============================================================
  {
    chr: "漂泊者-导电",
    pending: true,
    why: "抓 B11 新接的三条：固有【解明】电磁来源（e11 附加 10 层）、C2【电磁效应】5 层、"
      + "固有【归枢】共鸣技能 +20%/20s、延奏电髓（下一位 +25% 全伤加深）。电磁满层溢出→【电磁爆发】也在这条轴上跑。",
    cases: ["e11", "e210", "e01", "r1", "变1"],
    comps: [
      {
        id: "comp/漂泊者-导电/e01/afterE11",
        target: "漂泊者-导电", targetSkill: "e01", panels: ["漂泊者-导电"], chains: { "漂泊者-导电": 0 },
        axis: [{ t: 1, chr: "漂泊者-导电", skill: "e11" }, { t: 2, chr: "漂泊者-导电", skill: "e01" }],
        soloAxis: [{ t: 2, chr: "漂泊者-导电", skill: "e01" }],
        expectRange: [1.10, 1.13],
        note: "维度③：固有【归枢】「长按超负荷后共鸣技能增伤 +20%/20 秒」→ e01（共鸣技能）必须涨。"
          + "实测 ×1.111 = 加算池口径（(1+0.20+基础技能增伤)/(1+基础技能增伤)），不是 1.20 —— 区间按加算池写"
      },
      {
        id: "comp/漂泊者-导电~菲比/e11/withOutro",
        target: "菲比", targetSkill: "e11", panels: ["漂泊者-导电", "菲比"], chains: { "漂泊者-导电": 0, "菲比": 0 },
        axis: [{ t: 1, chr: "漂泊者-导电", skill: "延1" }, { t: 2, chr: "菲比", skill: "z11" }, { t: 3, chr: "菲比", skill: "e11" }],
        soloAxis: [{ t: 2, chr: "菲比", skill: "z11" }, { t: 3, chr: "菲比", skill: "e11" }],
        expectRange: [1.24, 1.26],
        note: "维度②「吃」：延奏【殷殷其雷】电髓 → 下一位登场角色全伤害加深 25%（14 秒）→ 菲比 e11 ×1.25"
      },
      {
        id: "comp/漂泊者-导电~菲比/e11/diemiSwitch",
        target: "菲比", targetSkill: "e11", panels: ["漂泊者-导电", "菲比", "绯雪"], chains: { "漂泊者-导电": 0, "菲比": 0, "绯雪": 0 },
        axis: [{ t: 1, chr: "漂泊者-导电", skill: "延1" }, { t: 2, chr: "菲比", skill: "z11" }, { t: 3, chr: "绯雪", skill: "a03" }, { t: 4, chr: "菲比", skill: "e11" }],
        soloAxis: [{ t: 2, chr: "菲比", skill: "z11" }, { t: 3, chr: "绯雪", skill: "a03" }, { t: 4, chr: "菲比", skill: "e11" }],
        expectRange: [0.999, 1.001],
        note: "维度②「切人负向」：菲比消耗电髓获得加深后切到绯雪，14 秒加深必须提前结束；返回菲比也不复活，故有/无延奏两臂逐位相同（×1）"
      },
      {
        id: "comp/漂泊者-导电~菲比/e11/diemiExpire",
        target: "菲比", targetSkill: "e11", panels: ["漂泊者-导电", "菲比"], chains: { "漂泊者-导电": 0, "菲比": 0 },
        axis: [{ t: 1, chr: "漂泊者-导电", skill: "延1" }, { t: 25, chr: "菲比", skill: "z11" }, { t: 26, chr: "菲比", skill: "e11" }],
        soloAxis: [{ t: 25, chr: "菲比", skill: "z11" }, { t: 26, chr: "菲比", skill: "e11" }],
        expectRange: [0.999, 1.001],
        note: "维度②「到期负向」：电髓只持续 20 秒；25 秒才附加异常效应不得消耗/不得开加深，故有/无延奏两臂逐位相同（×1）"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e210", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e210", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e210", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e210", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e210", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "漂泊者-导电", skill: "a01" },
        { t: 0.9, chr: "漂泊者-导电", skill: "e01" },
        { t: 1.6, chr: "漂泊者-导电", skill: "e11" },
        { t: 2.4, chr: "漂泊者-导电", skill: "e21" },
        { t: 3.2, chr: "漂泊者-导电", skill: "e210" },
        { t: 4.0, chr: "漂泊者-导电", skill: "r1" },
        { t: 5.0, chr: "漂泊者-导电", skill: "变1" },
        { t: 5.8, chr: "漂泊者-导电", skill: "延1" }
      ],
      // ★ v473（复制条目收敛 · **收益卡**）：`ckml` 彻空冥雷 5 件套从 8 条「逐穿戴者复制」收敛成
      //   2 条通用条目（`ckml_p5a_{chr}` 重击层 / `ckml_p5b_{chr}` 共鸣技能层，`chr:"*"+wear:true`）之后，
      //   **原本不在名单里的角色穿上这套也能吃到** —— 本卡就是那句话的证明。
      //   漂泊者-导电**不在 v471 的 ckml 名单**（卡卡罗/渊武/灯灯/相里要），穿着它跑共鸣技能行：
      //   对照侧穿 `xmzs`（衔梦照世之心：同为「导电伤害提升10%」的 2 件套；p5 要「为敌人添加【电磁效应】或触发同奏」，
      //   本轴刻意**不含 e11**（那是他附加 10 层电磁的技能）⇒ 电磁从未施加 ⇒ 对照侧**完整惰性**，D258）。
      //   两张卡的行/链/槽位/武器一位不差 ⇒ **差额全部来自 ckml 的 5 件套**（鉴别点是绝对值，D243）。
      extra: [
        {
          chains: [0], tag: "ckWear", setOverride: { "漂泊者-导电": "ckml" },
          why: "**收益卡**（v473）：漂泊者-导电不在 ckml 原名单，穿【彻空冥雷】后 e01/e21/e210 每记共鸣技能刷新第 2 层"
            + "（账本必现 `ckml_p5b_漂泊者-导电`）⇒ 后续行吃导电 +15%；复制写法下这条恒 0（他不姓卡卡罗/渊武/灯灯/相里要）",
          rows: [
            { t: 0.3, skill: "a01" },
            { t: 0.8, skill: "e01" },
            { t: 1.5, skill: "e21" },
            { t: 2.3, skill: "e210" },
            { t: 3.1, skill: "r1" },
            { t: 4.0, skill: "延1" }
          ]
        },
        {
          chains: [0], tag: "ckLazy", setOverride: { "漂泊者-导电": "xmzs" },
          why: "**收益对照侧**（v473）：与 `ckWear` 逐行相同，只把套装换成 `xmzs` —— 同为导电 2 件套 +10%，"
            + "p5 要电磁效应/同奏，本轴无 e11 ⇒ 一条都不给（完整惰性）⇒ 两卡之差 = ckml 5 件套的净收益",
          rows: [
            { t: 0.3, skill: "a01" },
            { t: 0.8, skill: "e01" },
            { t: 1.5, skill: "e21" },
            { t: 2.3, skill: "e210" },
            { t: 3.1, skill: "r1" },
            { t: 4.0, skill: "延1" }
          ]
        }
      ]
    }
  },
  {
    chr: "漂泊者-气动",
    pending: true,
    why: "抓 B11 的三条：C4 触发点收窄到【抃风儛润】（空11/空12）、C6 的缥缈无相补第二段 e22、"
      + "固有【空渡浮尘】变奏后攻击 +20%/10s；专武血誓盟约（治疗触发）首次登记。",
    cases: ["e21", "e22", "空11", "r1", "变1"],
    comps: [
      {
        id: "comp/漂泊者-气动/e21/afterKong11",
        target: "漂泊者-气动", targetSkill: "e21", panels: ["漂泊者-气动"], chains: { "漂泊者-气动": 4 },
        axis: [{ t: 1, chr: "漂泊者-气动", skill: "空11" }, { t: 2, chr: "漂泊者-气动", skill: "e21" }],
        soloAxis: [{ t: 2, chr: "漂泊者-气动", skill: "e21" }],
        expectRange: [1.1, 1.16],
        note: "维度③「吃」：C4「施放空中攻击抃风儛润时共鸣技能增伤 +15%/5s」→ e21（共鸣技能）要涨"
      },
      {
        id: "comp/漂泊者-气动/e21/afterZ01",
        target: "漂泊者-气动", targetSkill: "e21", panels: ["漂泊者-气动"], chains: { "漂泊者-气动": 4 },
        axis: [{ t: 1, chr: "漂泊者-气动", skill: "z01" }, { t: 2, chr: "漂泊者-气动", skill: "e21" }],
        soloAxis: [{ t: 2, chr: "漂泊者-气动", skill: "e21" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度③「不吃」对照：同一 C4 只认抃风儛润 → 前置换 z01（重击）必须一位不变"
      },
      // ★ v473（复制条目收敛 · **白吃反向卡**）：队里有人穿、**受益者没穿 ⇒ 一条都不给**（D243/D209 成对）。
      //   忌炎穿【啸谷长风】（他的官方 spec 就是 xgcf）在 t=0.3 施放变1 开 30% 气动窗；
      //   漂泊者-气动被 `setOverride` 换成 `lyjs`（同为「气动伤害提升10%」的 2 件套；p5 要风蚀效应，本轴没有）
      //   ⇒ 他的 a1 必须**一位不变**（吃/中侧绝对伤害 = 对照侧、比值精确 ×1、账本无 `xgcf_p5*`）。
      {
        id: "comp/漂泊者-气动~忌炎/a1/mateWearsMeNot",
        target: "漂泊者-气动", targetSkill: "a1", panels: ["漂泊者-气动", "忌炎"], chains: { "漂泊者-气动": 0, "忌炎": 0 },
        setOverride: { "漂泊者-气动": "lyjs" },
        axis: [{ t: 0.3, chr: "忌炎", skill: "变1" }, { t: 1.0, chr: "漂泊者-气动", skill: "a1" }],
        soloAxis: [{ t: 1.0, chr: "漂泊者-气动", skill: "a1" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v473 反向卡（D209 成对）：忌炎穿【啸谷长风】施放**变奏技能登场**（变1）—— 旧式「队里有人穿」写法下"
          + "漂泊者-气动会白吃那 30%；通用化后 `wear:true` 只认施放者本人、`selfSetOnly()` 在命中遍再挡非穿戴者"
          + " ⇒ 漂泊者-气动（被 `setOverride` 换成 `lyjs`）的 a1 必须**一位不变**（比值精确 ×1、账本无 `xgcf_p5*`）。"
          + "★ 与 `rotation/漂泊者-气动@c0.xgWear`（名单外角色自己穿 xgcf → +15.81%）成对。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e21", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e21", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e21", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e21", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e21", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "漂泊者-气动", skill: "a1" },
        { t: 0.9, chr: "漂泊者-气动", skill: "a3" },
        { t: 1.6, chr: "漂泊者-气动", skill: "空11" },
        { t: 2.3, chr: "漂泊者-气动", skill: "e21" },
        { t: 3.2, chr: "漂泊者-气动", skill: "e22" },
        { t: 4.0, chr: "漂泊者-气动", skill: "r1" },
        { t: 5.0, chr: "漂泊者-气动", skill: "变1" },
        { t: 5.8, chr: "漂泊者-气动", skill: "延1" }
      ],
      // ★ v473（复制条目收敛 · **收益卡**）：`xgcf` 啸谷长风 5 件套从 2 条复制收敛成 1 条
      //   `xgcf_p5_{chr}`（`chr:"*"+wear:true`，触发 = 变1 变奏登场）之后的收益证明。
      //   漂泊者-气动**不在 v471 的 xgcf 名单**（忌炎/秧秧）；对照侧穿 `lyjs`（流云逝尽之空：同为「气动伤害提升10%」
      //   的 2 件套；p5 要「为敌人添加【风蚀效应】」⇒ 本轴不施加风蚀 ⇒ 对照侧**完整惰性**，D258）。
      extra: [
        {
          chains: [0], tag: "xgWear", setOverride: { "漂泊者-气动": "xgcf" },
          why: "**收益卡**（v473）：漂泊者-气动不在 xgcf 原名单，穿【啸谷长风】后 t=0.9 的变1 开 30% 气动窗"
            + "（账本必现 `xgcf_p5_漂泊者-气动`）⇒ 之后 4 行全吃；复制写法下恒 0",
          rows: [
            { t: 0.3, skill: "a1" },
            { t: 0.9, skill: "变1" },
            { t: 1.6, skill: "e21" },
            { t: 2.4, skill: "e22" },
            { t: 3.2, skill: "r1" },
            { t: 4.0, skill: "延1" }
          ]
        },
        {
          chains: [0], tag: "xgLazy", setOverride: { "漂泊者-气动": "lyjs" },
          why: "**收益对照侧**（v473）：与 `xgWear` 逐行相同，只换 `lyjs` —— 气动 2 件套 +10% 一致，p5 要风蚀效应，"
            + "本轴无风蚀 ⇒ 一条都不给（完整惰性）⇒ 两卡之差 = xgcf 5 件套的净收益",
          rows: [
            { t: 0.3, skill: "a1" },
            { t: 0.9, skill: "变1" },
            { t: 1.6, skill: "e21" },
            { t: 2.4, skill: "e22" },
            { t: 3.2, skill: "r1" },
            { t: 4.0, skill: "延1" }
          ]
        }
      ]
    }
  },
  {
    chr: "漂泊者-湮灭",
    pending: true,
    why: "抓 B11 的三条：C5「暗涌第5段普攻追加一次 50%」（DATA_STATES append，链 5 起）、"
      + "暗流族 14 条类型按原文改正（a6~a10/下落/闪避反击 = 普攻、破命 = 共鸣技能）、"
      + "暗涌窗口（C6 暴击 + 固有【变格】湮灭 +20%，untilLeave 近似）。",
    cases: ["a10", "z11", "z23", "r1", "变1"],
    comps: [
      {
        id: "comp/漂泊者-湮灭/a6/insideAnyong",
        target: "漂泊者-湮灭", targetSkill: "a6", panels: ["漂泊者-湮灭"], chains: { "漂泊者-湮灭": 0 },
        axis: [{ t: 1, chr: "漂泊者-湮灭", skill: "z11" }, { t: 2, chr: "漂泊者-湮灭", skill: "a6" }],
        soloAxis: [{ t: 2, chr: "漂泊者-湮灭", skill: "a6" }],
        expectRange: [1.10, 1.13],
        note: "维度③：固有【变格】「处于暗涌状态时湮灭伤害加成 +20%」→ z11（灭音）之后 a6 涨。"
          + "实测 ×1.116 = 属性增伤加算池口径（(1+0.20+基础湮灭增伤)/(1+基础湮灭增伤)）"
      },
      {
        id: "comp/漂泊者-湮灭/a6/noAnyong",
        target: "漂泊者-湮灭", targetSkill: "a6", panels: ["漂泊者-湮灭"], chains: { "漂泊者-湮灭": 6 },
        axis: [{ t: 2, chr: "漂泊者-湮灭", skill: "a6" }],
        soloAxis: [{ t: 2, chr: "漂泊者-湮灭", skill: "a6" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度③对照：6 链但没有 z11（没进暗涌）→ 暴击/变格都不该生效，比值必须 1（自比自）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a6", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a6", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a6", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a6", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a6", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "漂泊者-湮灭", skill: "a1" },
        { t: 0.9, chr: "漂泊者-湮灭", skill: "z11" },
        { t: 1.6, chr: "漂泊者-湮灭", skill: "a10" },
        { t: 2.4, chr: "漂泊者-湮灭", skill: "z23" },
        { t: 3.2, chr: "漂泊者-湮灭", skill: "a4" },
        { t: 4.0, chr: "漂泊者-湮灭", skill: "r1" },
        { t: 5.0, chr: "漂泊者-湮灭", skill: "变1" },
        { t: 5.8, chr: "漂泊者-湮灭", skill: "延1" }
      ]
    }
  },
  {
    chr: "漂泊者-衍射",
    pending: true,
    why: "赞菲光队成员。抓 B11 的四处：C1/C6 触发点补 e01（原文两个技能都写）、固有【屏息】回声 ×1.6、"
      + "固有【静聆】鸣奏后攻击 +15%/5s、变1 施放类型改「变奏」；声骸技能 q 是热熔（属性过滤复核点）。",
    cases: ["e01", "e11", "a11", "r1", "变1"],
    comps: [
      {
        id: "comp/漂泊者-衍射/a01/afterE11C6",
        target: "漂泊者-衍射", targetSkill: "a01", panels: ["漂泊者-衍射"], chains: { "漂泊者-衍射": 6 },
        axis: [{ t: 1, chr: "漂泊者-衍射", skill: "e11" }, { t: 2, chr: "漂泊者-衍射", skill: "a01" }],
        soloAxis: [{ t: 2, chr: "漂泊者-衍射", skill: "a01" }],
        expectRange: [1.19, 1.23],
        note: "维度③：同一次 e11（旋音）同时开两扇窗 —— C1「暴击 +15%/7 秒」与 C6「目标衍射抗 −10%/20 秒」，"
          + "a01（衍射普攻）两样都吃 → 实测 ×1.2115（抗性区 0.9→1.0 = ×1.111 叠暴击期望 ×1.0903）。"
          + "★ 观测量必须用**不触发这两条链**的衍射技能（a01 普攻）：拿 e01 自己当观测量时，它本身就在 C6 的触发列表里，"
          + "自己给自己开窗 → 两臂都吃减抗，比值恒为 1（本批踩过）。"
          + "★ C1 单独生效由 C300 的裸面板断言守（那里 1链/0链 = ×1.065）"
      },
      {
        id: "comp/漂泊者-衍射/e01/afterZ11",
        target: "漂泊者-衍射", targetSkill: "e01", panels: ["漂泊者-衍射"], chains: { "漂泊者-衍射": 0 },
        axis: [{ t: 1, chr: "漂泊者-衍射", skill: "z11" }, { t: 2, chr: "漂泊者-衍射", skill: "e01" }],
        soloAxis: [{ t: 2, chr: "漂泊者-衍射", skill: "e01" }],
        expectRange: [1.05, 1.08],
        note: "维度③：固有【静聆】「施放重击鸣奏后攻击 +15%/5s」→ e01 涨。"
          + "实测 ×1.064 = 攻击区加算池（(1+0.15+基础攻击%)/(1+基础攻击%)），不是 1.15"
      },
      // ★ v468（112 号 §7.3-② 经理裁决 = 修）：此间永驻之光 5 件套的两条 `cjyd_p5a/b` 原来用
      //   `onEffect:"光噪效应"` 粗判据 —— `isActive` 那句是
      //   `chrSame(b.chr, ev.chr) && (canApplyEffect(ev.chr, 效应) || ctx.appliedEffects.has(效应))`，
      //   后半句 = 「**本场战斗里任何人**施加过这个效应」⇒ 队友（赞妮）施加的光噪会替光主开门，
      //   光主随后**任何**技能都白吃 +20% 暴击/+15% 衍射（原文那半句是「**角色**为敌人添加【光噪效应】时」，
      //   主语是使用者自己）。
      //   本批改成**技能白名单**（与 v467 给菲比的做法**同源**）：光主真正施加光噪的技能只有两个，
      //   逐字核 `_scripts\_appfeng-cache\1501.json`：
      //     · skill[2] 万物微尘（共鸣技能·浮声千斩·旋音）「…造成衍射伤害，此次伤害为共鸣技能伤害，
      //       **并附加2层【光噪效应】**」→ e11（旋音本体）+ e12（旋音飞轮，同一次施放的另一跳）
      //     · skill[3] 回响奏鸣（共鸣解放）「…造成衍射伤害，**附加6层【光噪效应】**」→ r1
      //   ★ 这张卡就是它的判据：赞妮 z11（施加光噪）→ 光主 a02（普攻，**不在**白名单里、也不该自己开窗）。
      //     旧写法：光主白吃 ⇒ 吃/中侧 3,743.564 ／ 对照 3,358.383（×1.114692）；新写法：两侧逐位相同（精确 ×1）。
      //   ★ 为什么必须 `setOverride`：卡网里光主的官方 spec **没有套装 id**（`panel.spec.set = null`，
      //     官方 WIKI 没给推荐合鸣）⇒ `fromSet:"yongzhu"` 在默认卡网里结构性不成立，
      //     这条判据一张卡都碰不到。只有把光主在本卡里改成穿 `yongzhu`，才能让「白吃」变成可观测的漂移。
      {
        id: "comp/赞妮~漂泊者-衍射/a02/mateNoise",
        target: "漂泊者-衍射", targetSkill: "a02", panels: ["赞妮", "漂泊者-衍射"],
        chains: { 赞妮: 0, "漂泊者-衍射": 0 },
        setOverride: { "漂泊者-衍射": "yongzhu" },
        axis: [{ t: 0.5, chr: "赞妮", skill: "z11" }, { t: 1.5, chr: "漂泊者-衍射", skill: "a02" }],
        soloAxis: [{ t: 1.5, chr: "漂泊者-衍射", skill: "a02" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "v468 / 112 号 §7.3-②：「队友替穿戴者开门」的**反向卡**（D242/D243）——"
          + "赞妮 z11 施加光噪、光主随后打 a02（普攻，不是他自己施加光噪的技能）⇒ 吃/中侧必须**精确等于**对照侧"
          + "（3,358.383 ／ ×1、生效清单里没有 cjyd_p5a/cjyd_p5b）。"
          + "退回 `onEffect` 粗判据（v467 及以前）⇒ 光主白吃 +20% 暴击/+15% 衍射 → 吃/中 3,743.564、×1.114692 ⇒ 本卡判红。"
          + "★ 鉴别点是**绝对值**（比值 ×1 在「两侧都不吃」时也成立，抓不到白吃 —— v467 D243 原话）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "e01", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "e01", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "e01", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "e01", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "e01", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      rows: [
        { t: 0.4, chr: "漂泊者-衍射", skill: "a01" },
        { t: 0.9, chr: "漂泊者-衍射", skill: "z11" },
        { t: 1.6, chr: "漂泊者-衍射", skill: "e01" },
        { t: 2.4, chr: "漂泊者-衍射", skill: "e11" },
        { t: 3.2, chr: "漂泊者-衍射", skill: "a11" },
        { t: 4.0, chr: "漂泊者-衍射", skill: "r1" },
        { t: 5.0, chr: "漂泊者-衍射", skill: "变1" },
        { t: 5.8, chr: "漂泊者-衍射", skill: "延1" }
      ],
      // ★ v469（经理派单 A-2）：光主 `cjyd_p5b`（此间永驻之光 p5 第二半）的「攻击**存在10层**光噪的敌人时，
      //   自身衍射伤害加成提升15%」层数门 —— 成对卡 **9 层（不吃）／10 层（吃）**，探针是光主自己的 `a02`。
      //   ★ 为什么光主要 `setOverride`：卡网里他的官方 spec `set = null`（官方 WIKI 没给推荐合鸣）⇒
      //     `fromSet:"yongzhu"` 在涉及光主的卡上**结构性不成立**（D248 第三因）。本卡把他改成穿 `yongzhu`
      //     （v469 给 `rotation.extra` 补的 `setOverride` 口子，与 v467 的 `comp.setOverride` 同一语义）。
      //   ★ 层数由**菲比**搭（光主自己不能施加光噪：`CHARS.effects` 空）：`e11` 进【告解】+1 → `z21`(告解) +5 →
      //     每个 `e11` +1。三记 `e11` ⇒ **9 层**、四记 ⇒ **10 层**（差一行，其余逐行相同）。
      //   ★ 为什么不能拿赞妮搭层：赞妮在场时她的【烈阳余烬】会把**每一次**光噪附加结算并清零
      //     （`DATA_STATES.赞妮.effectConvert`）⇒ 目标永远回到 0 层，9/10 层在卡网里造不出来（见报告 §5 的结构性说明）。
      extra: [{
        chains: [0],
        tag: "ln9",
        setOverride: { "漂泊者-衍射": "yongzhu" },
        extraPanels: ["菲比"],
        why: "「10 层光噪」层数门·对着**光主**的那半边·**不吃**（v469 / 经理派单 A-2）—— 菲比搭到 **9 层**"
          + "（e11 进告解 +1 → z21 告解 +5 → e11×3 各 +1）→ 光主 a02 探针：`onStack.min=10` 不满足 ⇒ "
          + "`cjyd_p5b` 不在生效清单里（实测 3,358.383 ／ dmgMult 1.940）。"
          + "与 `rotation/漂泊者-衍射.ln10@c0` **只差一记 e11**，两张卡互为对照（绝对值判据，D243）。",
        rows: [
          { t: 0.2, chr: "菲比", skill: "e11" },
          { t: 0.5, chr: "菲比", skill: "z21" },
          { t: 0.8, chr: "菲比", skill: "e11" },
          { t: 1.0, chr: "菲比", skill: "e11" },
          { t: 1.2, chr: "菲比", skill: "e11" },
          { t: 1.4, chr: "漂泊者-衍射", skill: "a02" },
        ],
      },
      {
        chains: [0],
        tag: "ln10",
        setOverride: { "漂泊者-衍射": "yongzhu" },
        extraPanels: ["菲比"],
        why: "「10 层光噪」层数门·对着**光主**的那半边·**吃**（v469 / 经理派单 A-2）—— 与 `rotation/漂泊者-衍射.ln9@c0`"
          + " **只差一记 e11**（顶到 **10 层**）⇒ 光主 a02 探针的 `cjyd_p5b` 必须在生效清单里"
          + "（实测 3,618.052 ／ dmgMult 2.090 = 1.940 + 0.15，倍率一位不动）。"
          + "退回 v468 的技能白名单/或摘掉 `onStack` ⇒ 两态都吃 ⇒ 本卡与 ln9 的差消失 ⇒ 判红。",
        rows: [
          { t: 0.2, chr: "菲比", skill: "e11" },
          { t: 0.5, chr: "菲比", skill: "z21" },
          { t: 0.8, chr: "菲比", skill: "e11" },
          { t: 1.0, chr: "菲比", skill: "e11" },
          { t: 1.2, chr: "菲比", skill: "e11" },
          { t: 1.4, chr: "菲比", skill: "e11" },
          { t: 1.6, chr: "漂泊者-衍射", skill: "a02" },
        ],
      }]
    }
  },

  // ==========================================================================
  // ★ v396 迁移批 0（64 号 §5 批 0）：给 6 个「既无基准卡、也无指纹轴」的角色补覆盖。
  //   这 6 人是引擎里按角色名分支最多的一批（达妮娅 11 处 / 心 6 / 景燃 2 / 露西 2 / 丽贝卡 1 / 穗穗 1），
  //   迁移前必须先把「迁移前后数字逐位不变」的落点建起来（报告：git show 2f3ed027:机制交流/67-迁移批0覆盖补齐报告.md）。
  //   都**不在预设两队** → 新卡全 pending、C5 基线一位不动。
  //   ★ 新增能力（只服务本批，不影响老卡）：`comp.modes` / `rotation.mode` —— 给指定角色装共鸣模态
  //     （心=电磁 才走【霆心域】、达妮娅=集谐 才走「集谐·偏移」那半条）。写进 spec.mode，跑测器按卡复跑同口径。
  // ==========================================================================
  {
    chr: "达妮娅",
    pending: true,
    why: "迁移批 0 · 全库引擎角色分支最多（11 处）。抓「聚爆 / 集谐 两条模态分支」「C3 黯核满 +1200% 且视为共鸣解放」"
      + "「r02 每消耗 1 枚黯核倍率 +150%」「r31 蚀域 7 次 ×（4 秒 / 4 链 3 秒）」「C2 聚爆后热熔 +50% / 集谐后谐度 +20」"
      + "「C6 熵变期间攻击 +90%、热熔 +60% 与 r11 引爆 +200%」「r21 熵变强化攻击 +30/90%」。",
    // ★ v407：加 a04 —— 它是 C3「黯核满 +1200%」的唯一落点（`SEED_CASES` 给资源列 5 枚）
    cases: ["r21", "r31", "r02", "e01", "变11", "a04"],
    comps: [
      {
        id: "comp/达妮娅~赞妮/z13/jxMode-outro",
        target: "赞妮", targetSkill: "z13", panels: ["达妮娅", "赞妮"],
        modes: { 达妮娅: "集谐" }, chains: { 达妮娅: 0, 赞妮: 0 },
        axis: [{ t: 1, chr: "达妮娅", skill: "延1" }, { t: 2, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 2, chr: "赞妮", skill: "z13" }],
        expectRange: [1.02, 1.25],
        note: "维度②「吃」·集谐模态：达妮娅 延1【未竟的谎言】→「下一位登场角色全伤害加深 15%（16 秒）」"
          + "（原文：附加【集谐·偏移】后该份加深提升到 40%）→ 下一位是赞妮 z13。"
          + "★ 观测量用赞妮（衍射主 C）而不是达妮娅自己：延1 的受益者是「下一位登场角色」，self 轴里没有下一位。"
      },
      {
        id: "comp/达妮娅~赞妮/z13/jxMode-noTrigger",
        target: "赞妮", targetSkill: "z13", panels: ["达妮娅", "赞妮"],
        modes: { 达妮娅: "集谐" }, chains: { 达妮娅: 0, 赞妮: 0 },
        axis: [{ t: 1, chr: "达妮娅", skill: "e11" }, { t: 2, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 2, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：前置换成达妮娅 e11（不施放延1，集谐那半条不触发）→ 赞妮必须一位不变。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r31", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r31", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r31", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r31", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r31", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ J-123：bbfs_p5b 的原文收件人是「下一个变奏技能登场」，不是普通下一位。
      //   两张同轴卡只差炽霞的登场技能：a1（普通）必须无 bbfs_p5b；变1 必须从该行起开 15s 热熔+25% 窗。
      // ★ v456（M2a 链门族回扫）：达妮娅 C1【薄明梦中的寂静光辉】第三/四句「处于布景之形进入战斗时，
      //   获得熵变强化·布景之形，持续30秒」「处于幻灭之形进入战斗时，获得熵变强化·幻灭之形，持续12秒」
      //   是 **C1（1 链起）** 条款，实现 `rules[35]/rules[36]` 之前没有链门 ⇒ 0 链每次进战白拿窗口
      //   （连带 ⑥c 每秒 1 点虚质粒子、⑧ 黯核获取计时、㉑ 攻击 +30%）。
      //   这条成对轴把两半条一起钉住：r21 把形态切到**幻灭之形**（进场默认是布景，不切就测不到 ㉑），
      //   再在 t=20 重新进战 → 链 0 不给窗口、链 1 给 12 秒 + 攻击 30%。
      //   实测（`.jxai\tmp\v456\card-preview.mjs`，**探针默认面板**）：链 0 整轴 21,512.478 → 链 1 27,102.397；
      //   a13 那一行链 0 的 buff 清单里没有 `dania_entropy_atk`、链 1 有 ⇒ 摘掉 `chainMin: 1` 卡判红。
      //   ★ 本卡走**官方面板**，绝对值不同（v456 实测 链0 **37,596.455** → 链1 **45,304.695**）—— 对数字时别拿探针值对卡（D210）。
      extra: [{
        chains: [0], tag: "bbfsNextOrd", setOverride: { "炽霞": "rslg" }, extraPanels: ["炽霞"],
        why: "J-123 普通下一位对照：达妮娅 a03 真附加聚爆 → 延1（p5a 窗内）→ 炽霞普通 a1；不得出现 bbfs_p5b。",
        rows: [
          { t: 1, chr: "达妮娅", skill: "a03" },
          { t: 5, chr: "达妮娅", skill: "延1" },
          { t: 6, chr: "炽霞", skill: "a1" },
          { t: 7, chr: "炽霞", skill: "a1" },
        ],
      }, {
        chains: [0], tag: "bbfsNextVariation", setOverride: { "炽霞": "rslg" }, extraPanels: ["炽霞"],
        why: "J-123 变奏登场收益：同上，只把炽霞首个登场行换成变1；bbfs_p5b 从 t=6 起开 15s，变1 与后续 a1 都受益。",
        rows: [
          { t: 1, chr: "达妮娅", skill: "a03" },
          { t: 5, chr: "达妮娅", skill: "延1" },
          { t: 6, chr: "炽霞", skill: "变1" },
          { t: 7, chr: "炽霞", skill: "a1" },
        ],
      }, {
        chains: [0, 1],
        tag: "c1enter",
        why: "「C1 进战熵变强化 1 链起」成对窗口卡（v456）—— r21 切幻灭之形 → t=20 重新进战 → a13/a14。"
          + "链 0：进战不该给熵变强化（无 dania_entropy_atk / 窗口不延长）；链 1：给 12 秒 + 攻击 30%。"
          + "★ 原文（1211.json mingzuo[0]）这两句都在 C1 底下；同一条 C1 的前半「爆伤 +30%」= 静态条目 da_c1_cdm 早就挂着 chain:1",
        rows: [
          { t: 1.0, chr: "达妮娅", skill: "r21" },
          { t: 20.0, chr: "达妮娅", skill: "进战", mult: 0 },
          { t: 21.0, chr: "达妮娅", skill: "a13" },
          { t: 22.0, chr: "达妮娅", skill: "a14" },
        ],
      }],
      rows: [
        { t: 0.5, chr: "达妮娅", skill: "变01" },
        { t: 1.0, chr: "达妮娅", skill: "a11" },
        { t: 1.6, chr: "达妮娅", skill: "a12" },
        { t: 2.2, chr: "达妮娅", skill: "a13" },
        { t: 2.8, chr: "达妮娅", skill: "a14" },
        { t: 3.4, chr: "达妮娅", skill: "e01" },
        { t: 4.0, chr: "达妮娅", skill: "z01" },
        { t: 4.6, chr: "达妮娅", skill: "r01" },
        { t: 5.2, chr: "达妮娅", skill: "r02", res: 3 },
        { t: 6.0, chr: "达妮娅", skill: "r21" },
        { t: 7.0, chr: "达妮娅", skill: "z11" },
        { t: 8.0, chr: "达妮娅", skill: "e11" },
        { t: 9.0, chr: "达妮娅", skill: "延1" },
        { t: 30.5, chr: "达妮娅", skill: "a04" },
        { t: 31.0, chr: "达妮娅", skill: "e01" },
        { t: 32.0, chr: "达妮娅", skill: "r31" },
        { t: 34.0, chr: "达妮娅", skill: "r11" },
        { t: 36.0, chr: "达妮娅", skill: "谐1" }
      ]
    }
  },
  {
    chr: "心",
    pending: true,
    why: "迁移批 0 · 6 处分支（含 2 处跨角色 D4：同奏前置状态、延奏只给「除心以外」）。"
      + "输出轴走【电磁模态】：C1「进战霆心域补 50 层」+ e01「42% × 霆心域层数 × 电磁倍率」+ r01「1500% × 电磁倍率」"
      + "（3 链）+ 4 链「附加电磁效应 → 全队全属性 +20%/30s」+ C6「电磁伤害可暴击」。"
      + "同奏那半条（变3/变6 固有 +50% 攻击、C1 诸相同奏倍率 +15%）由单技能卡与指纹轴覆盖。",
    cases: ["r01", "z05", "e03", "变3", "变6"],
    comps: [
      {
        id: "comp/心~丽贝卡/z31/dianMode-outro",
        target: "丽贝卡", targetSkill: "z31", panels: ["心", "丽贝卡"],
        modes: { 心: "电磁" }, chains: { 心: 0, 丽贝卡: 0 },
        axis: [{ t: 1, chr: "心", skill: "延1" }, { t: 2, chr: "丽贝卡", skill: "z31" }],
        soloAxis: [{ t: 2, chr: "丽贝卡", skill: "z31" }],
        expectRange: [1.05, 1.3],
        note: "维度②「吃」·电磁模态：心 延1【身作千灯】→「队伍中除心以外的角色导电伤害加深 20%（20 秒）」。"
          + "观测量取丽贝卡 z31（导电）而不是衍射角色 —— 同一条 buff 对非导电角色必须 0 收益（属性过滤）。"
      },
      {
        id: "comp/心~丽贝卡/z31/dianMode-noTrigger",
        target: "丽贝卡", targetSkill: "z31", panels: ["心", "丽贝卡"],
        modes: { 心: "电磁" }, chains: { 心: 0, 丽贝卡: 0 },
        axis: [{ t: 1, chr: "心", skill: "e02" }, { t: 2, chr: "丽贝卡", skill: "z31" }],
        soloAxis: [{ t: 2, chr: "丽贝卡", skill: "z31" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：前置换成心 e02（不施放延1）→ 丽贝卡必须一位不变。"
      },
      {
        // ★ v475（碎梦亡鬼之魇 `smwgzy` 通用写法）：白吃反向卡
        //   ⚠ 为什么前置用 **露西** 而不是 丽贝卡（D254「对照侧第三方必须一致」）：丽贝卡的专武【碎骨】
        //     带「队伍中的角色攻击 +24%」的 team 效果（`wp:丽贝卡:2`）⇒ 实测比值 1.103571079 而不是 ×1，
        //     那条攻击与套装无关、且 solo 侧没有第三方 ⇒ 会把「白吃」判据污染成「武器团队加成」。
        //     露西的专武【蜃影】三档加成全是 self（衍射/重击加深/无视防御）⇒ 换她不产生任何 team 项（实测 ×1）。
        id: "comp/心~露西/a08/mateWearsMeNot",
        target: "心", targetSkill: "a08", panels: ["露西", "心"],
        modes: { 心: "电磁" }, chains: { 露西: 0, 心: 0 },
        axis: [{ t: 0.5, chr: "露西", skill: "e01" }, { t: 1.0, chr: "心", skill: "a08" }],
        soloAxis: [{ t: 1.0, chr: "心", skill: "a08" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v475 反向卡：**队里有人穿、受益者没穿 ⇒ 一条都不给**（D209 成对）。"
          + "露西穿【碎梦亡鬼之魇】（她的官方 spec 就是这套）在 t=0.5 施放 e01 —— 它的 `applyOffset` = 【骇破·偏移】"
          + "⇒ 从 t=0.5 起本场 `appliedEffects` 里就有骇破了（`smwgzy_p1a/p1b_露西` 两条窗也随之具备触发条件）；"
          + "心穿的是她自己的【衔梦照世之心】（官方 spec，**没穿** smwgzy）⇒ 触发遍 `wear:true` 只认施放者本人、"
          + "命中遍 `selfSetOnly()` 再挡一道 ⇒ 心的 a08 必须**一位不变**（吃/中侧绝对伤害 = 对照侧、比值精确 ×1、账本无 `smwgzy_*`）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r01", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r01", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r01", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r01", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r01", label: "无视防御 +10%" }
    ],
    rotation: {
      mode: "电磁",
      extraPanels: ["丽贝卡"],
      chains: [0, 1, 3, 6],
      // ★ v424 批 5-2（A5 · 97 号 §A5）：**补一张「0 链电磁 35%」的守门卡**
      //   为什么需要：v422 才让 0 链那 35%（踏月归心最后一段主动结算【电磁效应】）真的生效，
      //   但**没有任何卡守它** —— 860 张卡 + 两条基线都看不出这条 35% 死没死（心不在预设两队，
      //   而 4 张多链输出轴卡的差值在 v422 时**完全相同**，只有「谐1 处决」那一个原因）。
      //   两张卡（链 0 / 链 1）钉住「0 链 35% → 1 链 42%」，判据 = **效应伤害 effTotal**：
      //   整轴直伤（cum）两档完全相同（踏月归心本身不吃这 35%），差别全在 `effTotal`
      //   （C389 实测 29,067.616779 → 34,881.140134，比值 1.200000 = 42/35）。
      //   ★ 前置两行是必须的：① z05/z07 给目标**叠到 6 层【电磁效应】**（单跑 e01 目标没有该状态 →
      //     `target['电磁效应'] > 0` 不成立 → 不结算，探针实测 effTotal = 0）；② 轴行「资源」列 40 =
      //     手填【霆心域】层数（`res.txy` 的唯一界面入口）。缺任一条，这张卡就守不到东西（101 号 §5）。
      extra: [{
        chains: [0, 1],
        mode: "电磁",
        tag: "elec35",
        why: "「0 链电磁 35%」守门卡（v424 批 5-2 · A5）—— 链 0 = 本体 35%、链 1 = C1 提升至 42%；"
          + "整轴直伤两档相同，判据是效应伤害 effTotal（29,067.616779 → 34,881.140134，×1.200000）",
        rows: [
          { t: 1.0, chr: "心", skill: "z05" },              // 附加【电磁效应】到目标
          { t: 2.0, chr: "心", skill: "z07" },              // 继续叠到 6 层（与 C389 同口径）
          { t: 3.0, chr: "心", skill: "e01", res: 40 },      // 踏月归心：霆心域 40 层（轴行「资源」列）
        ],
      },
      // ★ v475（碎梦亡鬼之魇 `smwgzy` 通用写法）：**收益卡 + 完整惰性对照**成对。
      //   心**不在**「能施加【骇破·偏移】」的名单里（全库只有丽贝卡与露西的 8 条技能带 `applyOffset:"骇破·偏移"`）
      //   ⇒ 复制写法下（条目绑 丽贝卡/露西）她穿这套**一点收益都没有**；通用写法之后她**能吃到**。
      //   ⚠ **如实登记（D240「条件宽松」）**：本套条目的触发判据是 `onEffect:"骇破·偏移"`，而 `isActive` 那半条是
      //     「本场战斗里**任何人**施加过该偏移即长期成立」（`CHARS[].effects` 全库为空 ⇒ `canApplyEffect` 恒 false）。
      //     原文写的是「**自身**为敌人添加」⇒ 这一半**没建模**，与同句先例 4 条（`lx_c4_elem`/`lbk_c2_deep`/
      //     `lbk_c5_skl`/`lbk_hb30`）同一形状。所以下面这张「收益卡」证明的是**已实现的判据**，不是原文那半。
      // ⚠ v476（112 号 J-33 修好之后）**这两张卡的含义变了**：判据从 `onEffect`（任何人施加过）改成
      //     **技能白名单（本人施加）** ⇒ 心**不能**施加【骇破·偏移】⇒ 她穿这套 **结构性 0**
      //     （`smWear` 与 `smLazy` 现在**精确相等**，C512 ③ 钉成断言）。
      //     真正的「收益」由 `rotation/露西@c0`（她自己施加）vs `露西.smLazy` 证（C512 ④）。
      //     两张卡保留 = 「撤销 v475 那次虚高」的现场证据（D240 分清 0 的性质：结构性 0）。
      //   ⚠ `smLazy` 必须**完整惰性**（D258）：`set:"none"`（无套装）—— smwgzy 在数据里**没有 p2**
      //     （1 件套），所以「只差 p1 这一项」的对照只能是「无套装」，换成任何带 p2 的套都会多一项差额。
      {
        chains: [0], tag: "smWear", mode: "电磁", setOverride: { 心: "smwgzy" }, extraPanels: ["丽贝卡"],
        why: "**结构性 0 卡**（v476 起；v475 它是收益卡）：心不能为敌人添加【骇破·偏移】⇒ 原文「角色为敌人添加…时，**自身**…」"
          + "在她身上不成立 ⇒ 她穿 smwgzy 一条都不吃（与 `smLazy` **精确相等**，C512 ③）",
        rows: [
          { t: 0.5, chr: "丽贝卡", skill: "z31" },
          { t: 1.5, chr: "心", skill: "a08" },
          { t: 2.5, chr: "心", skill: "z01" },
          { t: 3.5, chr: "心", skill: "a03" }
        ],
      },
      {
        chains: [0], tag: "smLazy", mode: "电磁", setOverride: { 心: "none" }, extraPanels: ["丽贝卡"],
        why: "**结构性 0 卡的对照侧**（v476）：与 `smWear` 逐行相同，只把套装换成「无套装」—— smwgzy 没有 p2 ⇒ "
          + "两卡只差 p1 这一项（**完整惰性对照**，D258）；两卡**精确相等** = 「心拿不到」的证据",
        rows: [
          { t: 0.5, chr: "丽贝卡", skill: "z31" },
          { t: 1.5, chr: "心", skill: "a08" },
          { t: 2.5, chr: "心", skill: "z01" },
          { t: 3.5, chr: "心", skill: "a03" }
        ],
      },
      // ============================================================
      //  ★ parallel/heart（C688）：【敕令】自动消费的**成对轴七张**（On / Off / Stop / Down / Expire / NoSelf / Dense）
      // ------------------------------------------------------------
      //  原文（1311.json skill[3]「敕令」段）与 Wu 2026-12-06 六条口径见 `DATA_STATES.心.autoConsume.why`。
      //  轴形状的用意（每一条都对着一个判据）：
      //    · `z04` 只用来把 `res.zxReady` 点到 1（转相的解锁前置，J-106 同一道门）；
      //    · `转相@1` = 唯一授予点（21 层 / 到期 46 / 世代 +1）；
      //    · 直伤行用 `a01`（普攻，导电）：**真实正伤害**才会开窗；
      //    · 飞阙 = `r02`，只在消费 tick 上出现（`chilingNoSelf` 里是**手写**飞阙，用来证明它不开窗）。
      //  ★ 七张都用 `setOverride:{心:"none"}`：敕令的时序与套装无关，去掉套装噪声后每张卡的命中行只由敕令驱动。
      //  ★ 为什么 `chilingOff` 用**同一条轴删掉 `转相`**（而不是换别的行）：成对轴只许差一个变量（D209）。
      {
        chains: [0], tag: "chilingOn", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**开侧**（C688）：转相@1 授予 21 层 ⇒ 1.5/2.5/3.5 三发真实伤害把 3 秒窗一路续住 ⇒ "
          + "每秒 1 道飞阙（t=2..6 共 5 道，逐秒 1 层）。与 `chilingOff`（同轴删掉转相）成对：没有敕令 ⇒ 一道都没有。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 1.5, chr: "心", skill: "a01" },
          { t: 2.5, chr: "心", skill: "a01" },
          { t: 3.5, chr: "心", skill: "a01" }
        ],
      },
      {
        chains: [0], tag: "chilingOff", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**关侧**（C688）：与 `chilingOn` 逐行相同、只删掉 `转相` ⇒ 层数恒 0 ⇒ **一道飞阙都不派**"
          + "（判据 = 命中行里没有 r02、逐行伤害与「没有这套机制」逐位相同）。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.5, chr: "心", skill: "a01" },
          { t: 2.5, chr: "心", skill: "a01" },
          { t: 3.5, chr: "心", skill: "a01" }
        ],
      },
      {
        chains: [0], tag: "chilingStop", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**3 秒停窗**（C688）：转相@1 之后**只打一发**真实伤害（1.5）⇒ 窗 = [1.5, 4.5] ⇒ "
          + "恰 3 道飞阙（t=2/3/4，下一整秒起算、间隔 1 秒），t=5 不再排（与 `chilingOn` 的 5 道成对）。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 1.5, chr: "心", skill: "a01" }
        ],
      },
      {
        chains: [0], tag: "chilingDown", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**失去意识即停**（C688）：t=3 的 `down` 事件把层数清 0 并作废已排程 ⇒ t=4 那一道**整行消失**"
          + "（不是 0 伤占位行），t=5 再打伤害也不开窗（层数已经是 0）。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 1.5, chr: "心", skill: "a01" },
          { t: 3.0, chr: "心", event: "down" },
          { t: 5.0, chr: "心", skill: "a01" }
        ],
      },
      {
        chains: [0], tag: "chilingExpire", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**45 秒到期**（C688）：转相@1 ⇒ 到期 46。20 秒那发打开 [20,23.5]（飞阙 21/22/23），"
          + "44 秒那发打开 [44,47] 但被 46 的上限截断 ⇒ 只剩 45/46 两道；46.5 那一拍层数清零、之后不再排。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 20.0, chr: "心", skill: "a01" },
          { t: 44.0, chr: "心", skill: "a01" },
          { t: 46.5, chr: "心", skill: "a01" },
          { t: 50.0, chr: "心", skill: "a01" }
        ],
      },
      {
        chains: [0], tag: "chilingNoSelf", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**飞阙不获得该效果**（C688）：转相之后只写**手写**飞阙（1.5/2.5/3.5）⇒ 一次都不消费、"
          + "层数保持 21（原文「通过【飞阙】造成的伤害不会获得该效果」；与 `chilingOn` 只差「直伤 a01 ↔ 飞阙 r02」）。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 1.5, chr: "心", skill: "r02" },
          { t: 2.5, chr: "心", skill: "r02" },
          { t: 3.5, chr: "心", skill: "r02" }
        ],
      },
      {
        chains: [0], tag: "chilingDense", mode: "电磁", setOverride: { 心: "none" },
        why: "【敕令】·**同秒多段 / 固定秒桶**（C688）：1.2 与 1.6 在**同一秒桶**（1）里 ⇒ 只刷新一次窗；"
          + "2.4**跨桶**那一发才把窗续到 5.4 ⇒ 飞阙恰 t=2..5 四道（同秒多段不额外多吃一层，也不能漏吃）。",
        rows: [
          { t: 0.2, chr: "心", skill: "z04" },
          { t: 1.0, chr: "心", skill: "转相" },
          { t: 1.2, chr: "心", skill: "a01" },
          { t: 1.6, chr: "心", skill: "a01" },
          { t: 2.4, chr: "心", skill: "a01" }
        ],
      }],
      rows: [
        { t: 0.5, chr: "心", skill: "z05" },
        { t: 1.5, chr: "心", skill: "e01" },
        { t: 2.5, chr: "心", skill: "z07" },
        { t: 3.5, chr: "心", skill: "e03" },
        { t: 4.5, chr: "心", skill: "r01" },
        { t: 5.5, chr: "心", skill: "r02" },
        { t: 6.5, chr: "心", skill: "e02" },
        { t: 7.5, chr: "心", skill: "变4" },
        { t: 8.0, chr: "心", skill: "变3" },
        { t: 9.0, chr: "心", skill: "变6" },
        { t: 10.0, chr: "心", skill: "变2" },
        { t: 11.0, chr: "心", skill: "变5" },
        { t: 12.0, chr: "心", skill: "a08" },
        { t: 13.0, chr: "心", skill: "延1" },
        { t: 13.5, chr: "丽贝卡", skill: "z31" },
        { t: 15.0, chr: "心", skill: "谐1" }
      ]
    }
  },
  {
    chr: "景燃",
    pending: true,
    why: "迁移批 0 · 2 处 D3（面板值缩放类）：①技能直伤里按「每 1000 点生命上限」换算的"
      + "【阳变阴合】+36 攻击 /【幽而复明】+1.5% 热熔 / C3【阴阳交错】替换为 +50 攻击（r1 后 15 秒）；"
      + "②C2【命火】= z01/z11 的「每 1000 生命」单价 × 单位数（轴行「资源」列 > 0 = 处于荧惑且命火不为 0）。"
      + "另覆盖 C4「获护盾时全队全属性 +20%/30s」与 C6（重击易伤 40% + z21 倍率 +80%）。",
    cases: ["z02", "z12", "e11", "z21", "r1"],
    comps: [
      {
        id: "comp/景燃~布兰特/z02/c4Shield",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 4, 布兰特: 0 },
        axis: [{ t: 1, chr: "布兰特", skill: "a11" }, { t: 2, chr: "景燃", skill: "z02" }],
        soloAxis: [{ t: 2, chr: "景燃", skill: "z02" }],
        expectRange: [1.05, 1.25],
        note: "维度②「吃」·4 链：景燃 C4「获得护盾时，队伍中所有角色全属性伤害加成 +20%/30 秒」；"
          + "盾由布兰特 a11【火焰归亡曲】提供（SHIELD_GRANT 布兰特 a11 = 30 秒）。"
      },
      {
        id: "comp/景燃~布兰特/z02/noShield",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 4, 布兰特: 0 },
        axis: [{ t: 1, chr: "布兰特", skill: "a01" }, { t: 2, chr: "景燃", skill: "z02" }],
        soloAxis: [{ t: 2, chr: "景燃", skill: "z02" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：布兰特 a01（不给护盾）→ 景燃必须一位不变。"
      },
      // ★ v483（`mtyxzd` 冥途夜行之灯 p5）：**护盾层数 / 满层热熔**的成对判据
      //   p5 逐字（`data\声骸-套装.js:35`）：「角色**获得护盾时**，自身暴击提升5%，该效果可叠加4层，持续5秒，
      //   **每0.5秒可触发一次**。叠至满层时，自身造成的**热熔伤害提升15%**。」
      //   实现侧 = 引擎 `applyShieldSets()`（v356 起；只对 `ECHO_CONFIG[角色].set === "mtyxzd"` 生效）：
      //     每 0.5 秒一次的护盾事件 +1 层（`set_mt_<角色>` = 暴击 0.05×层数），满 4 层再给
      //     `set_mt_elem_<角色>`（热熔 0.15）。v464 只记了「1 个读点」，**没有任何卡在断言层数与满层热熔**。
      //   两态：`mtShield` = 布兰特 a11 **连施 4 次**（间隔 1.2 秒 ≥ 0.5 秒 ICD）⇒ 满 4 层；
      //         `mtShieldOff` = 布兰特 a01（不给护盾）⇒ 一层都没有 ⇒ 必须一位不变。
      //   ⚠ 链 = 0：4 链的 C4「获护盾时全队全属性 +20%」也会被激活（已有 `c4Shield` 卡），
      //     用链 0 才只观测套装这一条（隔离）。
      {
        id: "comp/景燃~布兰特/z02/mtShield",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 0, 布兰特: 0 },
        axis: [
          { t: 1.0, chr: "布兰特", skill: "a11" },
          { t: 2.2, chr: "布兰特", skill: "a11" },
          { t: 3.4, chr: "布兰特", skill: "a11" },
          { t: 4.6, chr: "布兰特", skill: "a11" },
          { t: 6.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [{ t: 6.0, chr: "景燃", skill: "z02" }],
        expectRange: [1.05, 2.0],
        note: "★ v483 成对判据（吃）：景燃穿【冥途夜行之灯】= 他的官方 spec。布兰特 a11【火焰归亡曲】给**队伍**护盾"
          + "（`DATA_SHIELD_GRANT` 布兰特 a11 = 30 秒 / team），连施 4 次（间隔 1.2 秒 ≥ 原文「每0.5秒可触发一次」）"
          + "⇒ 冥途夜行之灯的层数顶到 **4 层**：暴击 +0.05×4 = +20%，且满层再给热熔 +15% ⇒ z02（重击·热熔）整段放大。"
          + "鉴别点 = **吃/中侧绝对值**（D243）；对照侧 = 同一击 solo（无护盾事件 ⇒ 0 层）。"
          + "⚠ 链 0：4 链 C4「获护盾时全队全属性 +20%」会混进来（已有 `c4Shield` 卡守它）⇒ 本卡用链 0 隔离套装这一条。",
      },
      {
        id: "comp/景燃~布兰特/z02/mtShieldOff",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 0, 布兰特: 0 },
        axis: [
          { t: 1.0, chr: "布兰特", skill: "a01" },
          { t: 2.2, chr: "布兰特", skill: "a01" },
          { t: 3.4, chr: "布兰特", skill: "a01" },
          { t: 4.6, chr: "布兰特", skill: "a01" },
          { t: 6.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [{ t: 6.0, chr: "景燃", skill: "z02" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 成对判据（不吃）：同一条轴、只把布兰特的技能从 a11 换成 a01（**不给护盾**）⇒ 层数恒 0、"
          + "满层热熔也不给 ⇒ 景燃 z02 必须**吃/中 == 对照**（比值精确 ×1、绝对值同值）。"
          + "这一半守的是「护盾事件真的被判了」—— 若 `applyShieldSets` 退化成「无脑满层」，本卡当场判红。"
      },
      {
        // 白吃卡（`mtyxzd` p2「生命提升10%」的归属判据）：**队里有人穿、受益者没穿 ⇒ 一条都不给**
        //   景燃（官方 spec = 冥途夜行之灯）在 t=0.5 施放 z01；卡提希娅（她的官方 spec 不是这套）1.5 秒后的 a01
        //   必须**一位不变**。选她当受益者的原因：她的**全部技能都是 `scale:"life"`**（`data\角色-技能.js`），
        //   所以「生命%被别人白吃」会**直接**变成数字（+0.10 生命 ⇒ 伤害同幅放大），鉴别力最强（D243）。
        id: "comp/景燃~卡提希娅/a01/mateWearsMeNot",
        target: "卡提希娅", targetSkill: "a01", panels: ["景燃", "卡提希娅"], chains: { 景燃: 0, 卡提希娅: 0 },
        axis: [{ t: 0.5, chr: "景燃", skill: "z01", res: 1 }, { t: 1.5, chr: "卡提希娅", skill: "a01" }],
        soloAxis: [{ t: 1.5, chr: "卡提希娅", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v483 白吃卡：**队里有人穿【冥途夜行之灯】、受益者没穿 ⇒ 精确 ×1、账本无 `mtyxzd` id**。"
          + "景燃 z01（重击·热熔）与卡提希娅 a01 之间没有任何机制耦合；她**不穿这套**（官方 spec 不是它）⇒ "
          + "p2 的 `hpPct` 只该给穿戴者本人（触发遍 `wear:true` + 命中遍 `selfSetOnly()` 两道门）。"
          + "★ 为什么选她：她**全部技能都 `scale:\"life\"`** ⇒ 一旦 p2 漏给别人，她的伤害会当场按生命比放大（鉴别力最强）。"
          + "把条目写成裸 `chr:\"*\"`（「队里有人穿」）或摘掉 `fromSet` ⇒ 本卡判红。"
      },
      // ============================================================
      // ★ v489（112 号 **J-2**）：【鬼护】→【祸兮福兮】**队友获盾**的成对判据
      //   原文（1212.json skill[7] / skill[4]，逐字见 `data\机制-状态.js` 的 `res` 注释块）：
      //     「附近队伍中除景燃以外的角色获得护盾时，景燃获得 **2 点**【鬼护】，每 0.5 秒可触发一次」
      //     「附近队伍中除景燃以外的角色获得护盾时，景燃获得 **15 点**【鬼护】，并移除【敛神】」
      //     「施放变奏技能·挑灯问冢 … 消耗全部【鬼护】，并转化为相同层数的祸兮福兮 … 每层最多 2.5% 热熔增伤，持续 15 秒」
      //   为什么用这两张：`变1` 是唯一把【鬼护】转成【祸兮福兮】的技能，转化之后**必须还有一行**才看得到数字
      //     （窗口在 `phase:"after"` 开，`变1` 这一击自己不吃）⇒ 轴里加了一行 `z02`。
      //   两态只差「布兰特那一发给不给盾」（a11 = 队伍护盾 30 秒 / a01 = 不给）：
      //     · `ghTeam`：鬼护 = 25（进战）+ 2（≥0.5s ICD 只算一次）+ 15（【敛神】一次性）= **42 层**
      //     · `ghNoShield`：鬼护 = 25（进战）⇒ **25 层**
      //   ⇒ 差额 = 17 层 × 每层 `min(0.025, 0.0005×life/1000)` = 17×0.0076875（景燃 life 15375）。
      {
        id: "comp/景燃~布兰特/变1/ghTeam",
        // ★ v489：`setOverride` 把景燃的套装摘掉（`none`）—— 他的官方 spec 是【冥途夜行之灯】，而它的 p5
        //   「获得护盾时 暴击 +5%×4 层」也吃护盾事件 ⇒ 不摘掉就**同时**动了两件事（D308 混杂）。
        //   观测行必须是 `变1` **之后**的那一行（z02）：转化在 `phase:"after"` 落窗，`变1` 自己不吃。
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 0, 布兰特: 0 },
        setOverride: { 景燃: "none" },
        axis: [
          { t: 1.0, chr: "布兰特", skill: "a11" },
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        expectRange: [1.08, 1.18],
        note: "★ v489 成对判据（**队友获盾 → +2 + 敛神 +15**）：布兰特 a11【火焰归亡曲】给**队伍**护盾 ⇒ "
          + "景燃收到两个条款：② 队友获盾 +2（0.5 秒 ICD，一次）、③ 持【敛神】时 +15 并移除敛神 ⇒ "
          + "变1 转化出 **42 层**【祸兮福兮】；对照侧 = 同一轴去掉布兰特（鬼护只剩进战的 25 点）⇒ **25 层**。"
          + "观测行 = t=8 的 z02（在 `变1` 之后、15 秒窗内）。"
          + "若把 `shieldTeam` 误派给收盾者自己（或不分角色），本卡与 `ghSelfOnly` 会同时判红。",
      },
      {
        id: "comp/景燃~布兰特/变1/ghNoShield",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 0, 布兰特: 0 },
        setOverride: { 景燃: "none" },
        axis: [
          { t: 1.0, chr: "布兰特", skill: "a01" },
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v489 成对判据（**不吃**）：同一条轴、只把布兰特那一发从 a11 换成 a01（**不给护盾**）⇒ "
          + "景燃的鬼护只剩进战补的 25 点 ⇒ 观测行必须**吃/中 == 对照、比值精确 ×1**。"
          + "这一半守的是「护盾事件真的被判了」—— 若 `onShield` 退化成「无脑派发 / 谁都算」，本卡当场判红。",
      },
      {
        // 自己获盾 = **+1**（不是 +2）：`shieldSelf` 与 `shieldTeam` 不许串
        //   轴：景燃 e01（共鸣技能·阴蚀骨 —— 它既开【画地】窗、又因【画地】「造成伤害时获得护盾」拿到盾 ⇒ +1 点鬼护）
        //       → 变1 → z02。对照侧去掉 e01（只剩进战的 25 点）⇒ 26 vs 25 层。
        //   ⚠ 这条差值很小（1 层 = +0.77% 热熔），但**方向与量都精确**；若把 `shieldSelf` 写成 `shieldTeam` 的 2 点，
        //     差值会翻倍到 2 层 ⇒ C534 的内存断言用「层数 = 26（不是 27）」把它钉死。
        id: "comp/景燃/变1/ghSelfOnly",
        target: "景燃", targetSkill: "z02", panels: ["布兰特", "景燃"], chains: { 景燃: 0, 布兰特: 0 },
        setOverride: { 景燃: "none" },
        axis: [
          { t: 0.5, chr: "布兰特", skill: "a01" },
          { t: 1.0, chr: "景燃", skill: "e01" },
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [
          { t: 6.0, chr: "景燃", skill: "变1" },
          { t: 8.0, chr: "景燃", skill: "z02" }
        ],
        expectRange: [1.004, 1.008],
        note: "★ v489 成对判据（**自己获盾 → +1，不 +2**）：景燃 e01 命中时【画地】给自身护盾 ⇒ `shieldSelf` 派发 1 点；"
          + "对照侧去掉 e01 ⇒ 只有进战 25 点。观测行 = t=8 的 z02。"
          + "若 `shieldSelf` 与 `shieldTeam` 串了（自己获盾按 2 点算），本卡比值会掉出区间、C534 的 26 层断言也会红。",
      },
      {
        // ============================================================
        // ★ v489（112 号 J-2；经理 2026-11-25 00:33 裁决③ 的**硬要求**）：**「窗开着但不造成伤害 ⇒ 一层都不加」**
        //   这条卡专门钉「鬼护 +1 是不是**事件驱动**」：
        //     · 吃臂：e01（t=1，开【画地】15 秒窗）→ 窗内三击（t=2/3/4，每击「造成伤害 ⟹ 获盾 ⟹ +1」，ICD 0.5 秒）
        //     · 对照臂：**同样三击、同样次数、同一个技能**，只把时刻挪到窗外（t=17/18/19；窗 1→16 已过）
        //   两臂的 `变1`（t=20）与观测行（t=22）逐位相同 ⇒ 差额**只能**来自那三击产生的 3 点鬼护 = 3 层祸兮福兮。
        //   ⚠ 为什么必须有这条：把「0.5 秒」误当成**产生周期**（写成定时器 / 或写成「窗内每击都算，不看是否真获盾」）
        //     时，**其它卡全绿**——`ghSelfOnly` 只有一击、`ghTeam` 只靠队伍盾，都看不出这个病。
        //     实测判据（v489 探针）：对照臂必须与「完全不打那三击」**逐位相等**；吃臂比它高正好 3 层。
        id: "comp/景燃/变1/ghNoHit",
        target: "景燃", targetSkill: "z02", panels: ["景燃"], chains: { 景燃: 0 },
        setOverride: { 景燃: "none" },
        axis: [
          { t: 1.0, chr: "景燃", skill: "e01" },
          { t: 2.0, chr: "景燃", skill: "z11" },
          { t: 3.0, chr: "景燃", skill: "z11" },
          { t: 4.0, chr: "景燃", skill: "z11" },
          { t: 20.0, chr: "景燃", skill: "变1" },
          { t: 22.0, chr: "景燃", skill: "z02" }
        ],
        soloAxis: [
          { t: 1.0, chr: "景燃", skill: "e01" },
          { t: 17.0, chr: "景燃", skill: "z11" },
          { t: 18.0, chr: "景燃", skill: "z11" },
          { t: 19.0, chr: "景燃", skill: "z11" },
          { t: 20.0, chr: "景燃", skill: "变1" },
          { t: 22.0, chr: "景燃", skill: "z02" }
        ],
        expectRange: [1.0105, 1.0165],
        note: "★ v489 鉴别卡（**窗内不造成伤害 ⇒ 不加盾不加层**）：吃臂 = 三击落在【画地】窗内（每击 +1，共 3 层）；"
          + "对照臂 = **同一个技能同样三击，只挪到窗外**（D312 优先级①挪时刻）⇒ 三点鬼护全不产生。"
          + "两臂 `变1`/观测行逐位相同，差额精确 = 3 层 × 每层 0.0076875（该面板 life 15375）。"
          + "若把 0.5 秒当产生周期（定时器写法）⇒ 对照臂也会涨，本卡比值会趋近 1 ⇒ 当场判红。",
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r1", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r1", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r1", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r1", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r1", label: "无视防御 +10%" }
    ],
    rotation: {
      extraPanels: ["布兰特"],
      chains: [0, 1, 3, 6],
      // ============================================================
      // ★ v483（套装线收口 · `mtyxzd` 冥途夜行之灯 p2）：**收益卡 + 完整惰性对照**
      //   本批接的是 **p2「生命提升10%」**（条目 `mtyxzd_p2_{chr}`，`zone:"hpPct"`）；p5（获得护盾时
      //   暴击+5%×4 层、满层热熔+15%）**早已由引擎侧 `applyShieldSets()` 承担**（v356 起，v464 记的 1 读点），
      //   本批**不改 html**，只用上面 `mtShield`/`mtShieldOff` 两张卡把它钉住。
      //   景燃是这套唯一的穿戴者（卡网 `spec.set`；手写配装表与 `SET_BY_ELEM` 两条通路都是 0 人）⇒
      //     收益卡只能是「他穿 vs 他不穿」。
      //   生命% 的去向：`hpPct` 直接进 `panel.life` 面板快照，而景燃三条 `beforeHit` 规则**都读 `panel.life`**：
      //     C3【阴阳交错】每 1000 生命 +50 攻击（上限 2500）／【阳变阴合】每 1000 生命 +36 攻击（上限 1800）／
      //     固有【幽而复明】每 1000 生命 +1.5% 热熔（上限 75%）⇒ 生命 +10% 在这三条上逐条放大，D187 可自算。
      //   ⚠ 对照侧用 `none`（无套装）：两支的差别**只有 p2 这一项** —— 本轴没有护盾事件、景燃自己也没有护盾技能
      //     （`DATA_SHIELD_GRANT` 里没有他）⇒ 两支的 p5 都不触发 = 完整惰性（D258/D272）。
      // ============================================================
      extra: [
        {
          chains: [0], tag: "mtWear", setOverride: { 景燃: "mtyxzd" },
          rows: [
            { t: 0.5, skill: "z01", res: 1 },
            { t: 1.2, skill: "z02" },
            { t: 2.0, skill: "e01" },
            { t: 2.8, skill: "e11" },
            { t: 3.6, skill: "z11", res: 1 },
            { t: 4.4, skill: "z12" },
            { t: 5.4, skill: "r1" },
            // ★ dmg-jingran-yinghuo 集成（2026-12-12，经理裁定）：删掉手写的 `z21@6.4`。
            //   原文「重击·劫魄/踏罡造成伤害时召唤魑魅魍魉」现已由 `DATA_STATES.景燃` 的 `oncePerAction`
            //   规则自动结算（本轴的 z01@0.5 / z11@3.6 各召唤 1 发）⇒ 手写行 = 同一发多算一次。
          ],
          why: "**收益卡（v483）**：景燃穿【冥途夜行之灯】（他的官方 spec）⇒ 本卡就是「p2 接上之后」的绝对值。"
            + "p2「生命提升10%」经 `hpPct` 抬 `panel.life`，再经他三条 `panel.life` 规则（C3 +50 攻击/1000 生命、"
            + "阳变阴合 +36 攻击/1000、固有【幽而复明】+1.5% 热熔/1000，三条都有上限）放大到每一行。"
            + "★ 本轴**没有护盾事件**（景燃没有护盾技能、队里也没有别的人）⇒ p5 一条不触发，差额全部来自 p2。"
        },
        {
          chains: [0], tag: "mtLazy", setOverride: { 景燃: "none" },
          rows: [
            { t: 0.5, skill: "z01", res: 1 },
            { t: 1.2, skill: "z02" },
            { t: 2.0, skill: "e01" },
            { t: 2.8, skill: "e11" },
            { t: 3.6, skill: "z11", res: 1 },
            { t: 4.4, skill: "z12" },
            { t: 5.4, skill: "r1" },
            // ★ dmg-jingran-yinghuo 集成（2026-12-12）：同 `mtWear` —— 手写 `z21@6.4` 删除（两段 extra 必须逐行同步，
            //   否则 mtWear ↔ mtLazy 的对照就多混进一条「一边有一边没有」的手写行，比值失去意义）。
          ],
          why: "`mtWear` 的**对照侧**：与 `mtWear` 逐行相同、只把套装换成「无套装」（`none`，p2 字段为 `-`）⇒"
            + "两支的差别只有 p2「生命上限+10%」这一项（p5 两边都不触发），即 **v483 改前**的绝对值（D258/D272；"
            + "`none` 作对照的同族先例 = v475 的 `心.smLazy`）。"
        }
      ],
      rows: [
        { t: 0.5, chr: "景燃", skill: "z01", res: 1 },
        { t: 1.0, chr: "景燃", skill: "z02" },
        { t: 1.6, chr: "景燃", skill: "e01" },
        { t: 2.2, chr: "景燃", skill: "e11" },
        { t: 2.8, chr: "景燃", skill: "e21" },
        { t: 3.4, chr: "景燃", skill: "e31" },
        { t: 4.0, chr: "景燃", skill: "z11", res: 1 },
        { t: 4.6, chr: "景燃", skill: "z12" },
        { t: 5.2, chr: "布兰特", skill: "a11" },
        { t: 6.0, chr: "景燃", skill: "r1" },
        { t: 7.0, chr: "景燃", skill: "z01", res: 1 },
        { t: 8.0, chr: "景燃", skill: "z11", res: 1 },
        { t: 9.0, chr: "景燃", skill: "z02" },
        // ★ dmg-jingran-yinghuo 集成（2026-12-12，经理裁定）：**删掉手写的 `z21@10`**。
        //   原文「重击·劫魄或重击·踏罡造成伤害时景燃召唤魑魅魍魉…每次重击仅可触发一次」已由
        //   `DATA_STATES.景燃` 的 `oncePerAction` 规则自动结算（t=7 的 z01、t=8 的 z11 各召唤 1 发）⇒
        //   手写的这一行是**同一发多算一次**（每轴 3 发 z21，游戏里只有 2 发）。用户自有轴不动。
        { t: 12.0, chr: "景燃", skill: "变1" },
        { t: 13.0, chr: "景燃", skill: "延1" },
        { t: 22.0, chr: "景燃", skill: "z01", res: 1 },
        { t: 23.0, chr: "景燃", skill: "谐1" }
      ]
    }
  },
  {
    chr: "露西",
    pending: true,
    why: "迁移批 0 · 2 处 D2（B2 已声明化 SQL 状态机，旧内联仍在）：①C3「骇破响应·数据崩解倍率 +65%」（×1.65）；"
      + "②C2「脉冲干扰后追加 450% 衍射」+ 共鸣回路 SQL（e21 获得 1 层 → z31 消耗并 +270%／2 链 +560%）。"
      + "另覆盖 C1（变奏后攻击 +20%/14s）、C3 覆写篡改倍率 +50%/爆伤 +100%、C4（附加骇破偏移 → 全队全属性 +20%）。",
    cases: ["r01", "r11", "z31", "e11", "变1"],
    comps: [
      {
        // ★「附加【骇破·偏移】」这条触发要**两次事件**：第一次把偏移挂上（applyEffects 阶段），
        //   第二次露西自己的命中才看得见 appliedEffects（Engine.Buff.isActive 只认「本角色触发」）。
        //   所以轴 = 露西 e01（挂偏移）→ 露西 a01（触发 C4）→ 赞妮 z13（观测量）。
        id: "comp/露西~赞妮/z13/c4Hack",
        target: "赞妮", targetSkill: "z13", panels: ["露西", "赞妮"], chains: { 露西: 4, 赞妮: 0 },
        axis: [{ t: 1, chr: "露西", skill: "e01" }, { t: 2, chr: "露西", skill: "a01" }, { t: 3, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 3, chr: "赞妮", skill: "z13" }],
        expectRange: [1.05, 1.3],
        note: "维度②「吃」·4 链：露西 C4「队伍中角色附加【骇破·偏移】后，全队全属性伤害加成 +20%/20 秒」；"
          + "露西 e01【有效载荷突进】的 applyOffset = 骇破·偏移（同一份数据也是「骇破响应」的入口）。"
      },
      {
        id: "comp/露西~赞妮/z13/c3NoHack",
        target: "赞妮", targetSkill: "z13", panels: ["露西", "赞妮"], chains: { 露西: 3, 赞妮: 0 },
        axis: [{ t: 1, chr: "露西", skill: "e01" }, { t: 2, chr: "露西", skill: "a01" }, { t: 3, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 3, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：同一条轴但露西 3 链（C4 是 4 链条款）→ 赞妮必须一位不变（链门对照）。"
      },
      {
        // ★ v475（碎梦亡鬼之魇 `smwgzy` 通用写法）：两人同穿卡（J-31 形态）
        //   露西（官方 spec 就是 smwgzy）与 心（`setOverride` 换成 smwgzy）**都穿这套**。
        //   露西 e01（t=0.5，`applyOffset:"骇破·偏移"`）→ 心 a08（t=1.0，普攻）开 `smwgzy_p1a_心`；
        //   露西 a01（t=2.0，普攻）开 `smwgzy_p1a_露西` 并**只吃自己这条**（比值 = 纯 5 件套 / 1 件套那一项）。
        //   摘掉实例归属 ⇒ 露西连心那条一起吃（普攻桶 +0.35 → +0.70）⇒ 比值变、本卡判红。
        //   ⚠ 为什么开窗的人用「心」而不是「丽贝卡」（D254）：丽贝卡的专武【碎骨】带「队伍中的角色攻击 +24%」
        //     的 team 效果，而它的触发正是「附加【骇破·偏移】」⇒ 轴上有骇破就必然给露西加 24% 攻击（solo 侧没有）
        //     ⇒ 实测比值 1.32/1.19（含武器），不是纯套装差。心的【玉阙玄华】三档加成全是 self ⇒ 干净（实测账本只有 `smwgzy_*` 与自己的 `wp:露西:*`）。
        id: "comp/露西~心/a01/mateBothWear",
        target: "露西", targetSkill: "a01", panels: ["露西", "心"],
        modes: { 心: "电磁" }, setOverride: { 心: "smwgzy" }, chains: { 露西: 0, 心: 0 },
        axis: [{ t: 0.5, chr: "露西", skill: "e01" }, { t: 1.0, chr: "心", skill: "a08" },
               { t: 2.0, chr: "露西", skill: "a01" }],
        // ★ 对照侧必须是**同一条轴的「删掉第三方」版**（D199③）：也要含露西自己的 e01 ——
        //   否则【蜃影】「共鸣技能 → 自身衍射 +20%×2」只在轴那一侧生效（实测第一版比值 1.4360 里混进 ×1.0637 的武器项）。
        soloAxis: [{ t: 0.5, chr: "露西", skill: "e01" }, { t: 2.0, chr: "露西", skill: "a01" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "★ v475（J-31 形态）成对判据：**同队两人穿同一套、各吃各的窗**。露西与心都穿【碎梦亡鬼之魇】；"
          + "露西 e01 在 t=0.5 施加【骇破·偏移】（**本次命中看不到**自己刚挂的偏移，见 67 号 §6-E9），"
          + "心 t=1.0 的 a08（普攻）开 `smwgzy_p1a_心`；露西 t=2.0 的 a01（普攻）开 `smwgzy_p1a_露西` 并只吃自己那条。"
          + "**对照侧 = 同一条轴删掉第三方**（露西 e01 → a01，D199③）：两侧都含露西自己的 e01（蜃影的共鸣技能加成两边都有）"
          + "⇒ 比值**精确 ×1**、吃/中侧绝对伤害 = 对照侧；若摘掉实例归属判据，她会连心那条一起吃（普攻桶 +0.35 → +0.70）"
          + "⇒ 比值 ×1.26 左右、绝对伤害同幅漂移 ⇒ 本卡判红。"
      },
      // ★ v478（112 号 J-35 · `lx_c4_elem` 触发面放宽）成对鉴别卡：
      //   原文（1511.json mingzuo[3]「夜之城没有活着的传奇」）：「**队伍中的角色**附加【骇破·偏移】后，使**队伍中的角色**
      //   全属性伤害加成提升20%，持续20秒。」⇒ 施加者不限于露西本人。
      //   ⚠ 为什么 target 是**心**而不是露西（v478 实测的坑）：露西自己的轴里 events 的主体就是她本人，
      //     旧写法 `chr:"露西"` 的 `chrSame(b.chr, ev.chr)` 本来就满足 ⇒ 修前修后**逐位相同**（造过的
      //     `rotation/露西@c4.mateHack` 实测无鉴别力，已删）。真正的「少算」只在**持有链的角色从不施放**时显形。
      //   本卡：露西 4 链、**轴里一次都不施放**；施加骇破的是队友丽贝卡（z31，t=0.5）；观测心的 a08（t=2.0）。
      //   修前：无人给 `lx_c4_elem` 开窗（露西零事件）⇒ 心吃不到 +20% 全属性；修后：丽贝卡的事件开窗 ⇒ 心吃到。
      {
        id: "comp/心~丽贝卡/a08/c4MateHack",
        target: "心", targetSkill: "a08", panels: ["心", "丽贝卡", "露西"],
        chains: { 心: 0, 丽贝卡: 0, 露西: 4 },
        axis: [{ t: 0.5, chr: "丽贝卡", skill: "z31" }, { t: 2.0, chr: "心", skill: "a08" }],
        soloAxis: [{ t: 2.0, chr: "心", skill: "a08" }],
        expectRange: [1.2073, 1.2273],
        note: "★ v478（J-35）成对判据：露西 4 链**在场但从不施放**，由队友丽贝卡 z31 施加【骇破·偏移】"
          + "⇒ 心的 a08 必须吃 `lx_c4_elem`（全队全属性 +20%/20s）。"
          + "修前 `chr:\"露西\"` + `chrSame` 要求事件主体是露西 ⇒ **零开窗**（实测心这一击少 20% 全属性）。"
          + "⚠ 第三方污染已登记：丽贝卡 z31 同时触发她专武【碎骨】的队伍攻击+24%（`wp:丽贝卡:2`）"
          + "与 `lbk_hb30`（只对她自己），两者在**对照侧没有** ⇒ 比值是「+20% 全属性」与「+24% 攻击」的合成；"
          + "本卡钉的是**修后真值**，鉴别力由「修前实测比值不同」证明（v478 报告 §3）。"
          + "**实测（v478）**：吃/中 10,405.447 → **11,478.173**（Δ +1,072.726 / +10.31%），比值 1.217341；"
          + "修前 targetBuffIds **无** `lx_c4_elem`；反算 elem 池 (1+E)=1.9399 ⇒ 11,478.173 = 10,405.447 × (1+E+0.2)/(1+E)。"
      },
      // ★ v478（112 号 J-35 · `lbk_c2_deep` 触发面放宽）成对鉴别卡：
      //   原文（1308.json mingzuo[1]「哦，原来是你啊！」）：「**队伍中的角色**附加【骇破·偏移】时，全伤害加深15%，持续30秒。」
      //   本卡：丽贝卡 2 链、**轴里一次都不施放**；施加骇破的是队友露西（z31，t=0.5）；观测心的 a08（t=2.0）。
      //   修前：无人给 `lbk_c2_deep` 开窗（丽贝卡零事件）⇒ 心吃不到 15% 全伤加深；修后：露西的事件开窗 ⇒ 吃到。
      //   第三方：露西专武【蜃影】三档加成全是 self（D271 实测过）⇒ 无团队项；丽贝卡的碎骨由**露西**施加骇破触发
      //   （「附加【骇破·偏移】」不认 owner）⇒ 与 c4MateHack 同一类合成，如实登记。
      {
        id: "comp/心~露西/a08/c2MateHack",
        target: "心", targetSkill: "a08", panels: ["心", "露西", "丽贝卡"],
        chains: { 心: 0, 露西: 0, 丽贝卡: 2 },
        axis: [{ t: 0.5, chr: "露西", skill: "z31" }, { t: 2.0, chr: "心", skill: "a08" }],
        soloAxis: [{ t: 2.0, chr: "心", skill: "a08" }],
        expectRange: [1.1499, 1.1501],
        note: "★ v478（J-35）成对判据：丽贝卡 2 链**在场但从不施放**，由队友露西 z31 施加【骇破·偏移】"
          + "⇒ 心的 a08 必须吃 `lbk_c2_deep`（全队全伤加深 15%/30s）。修前要求事件主体是丽贝卡 ⇒ 零开窗。"
          + "**实测（v478）**：吃/中 9,428.887 → **10,843.220**，比值 **1.150000**（全伤加深是独立乘区，"
          + "所以是精确 ×1.15 —— D187 自算：9,428.887 × 1.15 = 10,843.220）；修前 targetBuffIds **无** `lbk_c2_deep`。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "r01", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "r01", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "r01", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "r01", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "r01", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ v475（碎梦亡鬼之魇 `smwgzy` 通用写法）：**套装门卡** —— 只换套装 id，
      //   其余（5 槽/副词条/武器/链数/轴行）一位不动 ⇒ 本套一条都不该出，**整轴累计必须等于改前绝对值**（D258 判据）。
      //   为什么用「无套装」当对照：smwgzy 在数据里**没有 p2**（1 件套），换成任何带 p2 的套都会多一项差额。
      extra: [
        {
          chains: [0], tag: "smLazy", setOverride: { "露西": "none" },
          why: "**套装门**成对轴（v475）：只把套装换成「无套装」⇒ 露西这一轴不该有 `smwgzy_p1a/p1b_露西`，"
            + "整轴 cum 应 = 改前绝对值（见卡上 expect.cumRaw 与 v475 报告 §3.3；轴行与官方轴逐行相同）",
          rows: [
            { t: 0.5, skill: "a01" }, { t: 1.0, skill: "a02" }, { t: 1.5, skill: "a03" }, { t: 2.0, skill: "a04" },
            { t: 2.5, skill: "z01" }, { t: 3.0, skill: "z02" }, { t: 3.5, skill: "e01" }, { t: 4.0, skill: "e11" },
            { t: 5.0, skill: "e21" }, { t: 6.0, skill: "z31" }, { t: 7.0, skill: "r01" }, { t: 8.0, skill: "z41" },
            { t: 9.0, skill: "r11" }, { t: 10.0, skill: "r11b" }, { t: 11.0, skill: "变1" }, { t: 12.0, skill: "延1" },
            { t: 13.0, skill: "谐1" }
          ]
        },
        // ★ v478（112 号 J-35）：`lx_c4_elem` 的**成对鉴别卡**放在「心」的 comps 里
        //   （`comp/心~丽贝卡/a08/c4MateHack`）—— 为什么不在露西自己的轴上做：
        //   实测（v478）露西轴里 `e11` 那一击的**事件主体就是露西本人** ⇒ 旧写法 `chr:"露西"`
        //   的 `chrSame(b.chr, ev.chr)` 本来就满足 ⇒ 修前修后**逐位相同**（无鉴别力，实测已证）。
        //   真正的「少算」只在**持有链的角色从不施放**时显形 ⇒ 观测 target 必须是别人（心）。
      ],
      rows: [
        { t: 0.5, chr: "露西", skill: "a01" },
        { t: 1.0, chr: "露西", skill: "a02" },
        { t: 1.5, chr: "露西", skill: "a03" },
        { t: 2.0, chr: "露西", skill: "a04" },
        { t: 2.5, chr: "露西", skill: "z01" },
        { t: 3.0, chr: "露西", skill: "z02" },
        { t: 3.5, chr: "露西", skill: "e01" },
        { t: 4.0, chr: "露西", skill: "e11" },
        { t: 5.0, chr: "露西", skill: "e21" },
        { t: 6.0, chr: "露西", skill: "z31" },
        { t: 7.0, chr: "露西", skill: "r01" },
        { t: 8.0, chr: "露西", skill: "z41" },
        { t: 9.0, chr: "露西", skill: "r11" },
        { t: 10.0, chr: "露西", skill: "r11b" },
        { t: 11.0, chr: "露西", skill: "变1" },
        { t: 12.0, chr: "露西", skill: "延1" },
        { t: 13.0, chr: "露西", skill: "谐1" }
      ]
    }
  },
  {
    chr: "丽贝卡",
    pending: true,
    why: "迁移批 0 · 1 处 D2（额外命中串 `_mkE`：哒哒哒/砰砰砰额外 900% 导电，6 链）。"
      + "另覆盖：共鸣回路猎手 / 铁胆双模式（暴伤 +30% / 无视防御 15%）、C1 猎手铁胆系倍率 +50%、"
      + "C2（变奏/解放后全队全属性 +20%/30s、附加骇破偏移后全伤害加深 15%/30s）、C6（普攻伤害加成 ×1.4 乘算）、"
      + "固有【有破绽！】解放后全队攻击 +20%/30s、骇破响应 z31b。",
    cases: ["z31", "z41", "r02", "变01", "a01"],
    comps: [
      {
        id: "comp/丽贝卡~赞妮/z13/gyAtk",
        target: "赞妮", targetSkill: "z13", panels: ["丽贝卡", "赞妮"], chains: { 丽贝卡: 0, 赞妮: 0 },
        axis: [{ t: 1, chr: "丽贝卡", skill: "r01" }, { t: 2, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 2, chr: "赞妮", skill: "z13" }],
        expectRange: [1.05, 1.15],
        note: "维度②「吃」：丽贝卡固有【有破绽！】「共鸣解放后全队攻击 +20%/30 秒」（lbk_gy_atk2, skill:r01）。"
          + "观测量赞妮 z13（攻击区加算池，所以不是 1.20 而是 (1+0.2+基础攻击%)/(1+基础攻击%)）。"
      },
      {
        id: "comp/丽贝卡~赞妮/z13/noR01",
        target: "赞妮", targetSkill: "z13", panels: ["丽贝卡", "赞妮"], chains: { 丽贝卡: 0, 赞妮: 0 },
        axis: [{ t: 1, chr: "丽贝卡", skill: "e01" }, { t: 2, chr: "赞妮", skill: "z13" }],
        soloAxis: [{ t: 2, chr: "赞妮", skill: "z13" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：前置换成丽贝卡 e01（不施放共鸣解放）→ 赞妮必须一位不变。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "z31", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "z31", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "z31", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "z31", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "z31", label: "无视防御 +10%" }
    ],
    rotation: {
      chains: [0, 1, 3, 6],
      // ★ v478（112 号 J-35）：`lbk_c2_deep` 的**成对鉴别卡**放在「心」的 comps 里
      //   （`comp/心~露西/a08/c2MateHack`）—— 与 `lx_c4_elem` 同一个理由（实测）：丽贝卡自己的轴里
      //   事件主体就是她本人，旧写法 `chr:"丽贝卡"` 的 `chrSame` 本来就满足 ⇒ 修前修后逐位相同（无鉴别力）。
      //   真正的「少算」只在**持有链的角色从不施放**时显形 ⇒ 观测 target 必须是别人（心）。
      rows: [
        { t: 1.0, chr: "丽贝卡", skill: "a02" },
        { t: 1.5, chr: "丽贝卡", skill: "a03" },
        { t: 2.0, chr: "丽贝卡", skill: "z01" },
        { t: 2.5, chr: "丽贝卡", skill: "s01" },
        { t: 3.0, chr: "丽贝卡", skill: "e01" },
        { t: 3.5, chr: "丽贝卡", skill: "e11" },
        { t: 4.0, chr: "丽贝卡", skill: "z31" },
        { t: 5.0, chr: "丽贝卡", skill: "z41" },
        { t: 6.0, chr: "丽贝卡", skill: "z11" },
        { t: 7.0, chr: "丽贝卡", skill: "r01" },
        { t: 8.0, chr: "丽贝卡", skill: "r02" },
        { t: 9.0, chr: "丽贝卡", skill: "变01" },
        { t: 10.0, chr: "丽贝卡", skill: "变11" },
        { t: 11.0, chr: "丽贝卡", skill: "延1" },
        { t: 12.0, chr: "丽贝卡", skill: "谐1" }
      ]
    }
  },
  {
    chr: "穗穗",
    pending: true,
    why: "迁移批 0 · 1 处 D2：C2「山河水境内队伍角色附加【光噪/聚爆/霜渐/风蚀/电磁效应】后，"
      + "使**触发该效果的角色**暴击伤害 +50%（30 秒）」—— 全库唯一「按触发者给 buff」的写法。"
      + "另覆盖：霜渐来源（a14 附加 1 层 → 霜渐本体伤害，v395 默认开）、C5 濯雨系倍率 +100%、"
      + "C6（泠泠/醒春潮爆伤 +500%）、e11/变1 的生命倍率口径。",
    cases: ["a11", "a14", "e11", "z1", "变1"],
    comps: [
      {
        // ★ 观测量必须比「挂效应的那一击」更晚：C2 的 cdm 是**触发那一击之后**才进 buffMap 的，
        //   所以轴 = 达妮娅 a13（附加聚爆，触发 C2）→ 达妮娅 a14（观测量）。
        id: "comp/穗穗~达妮娅/a14/c2Cdm",
        target: "达妮娅", targetSkill: "a14", panels: ["穗穗", "达妮娅"], chains: { 穗穗: 2, 达妮娅: 0 },
        // ★ parallel/sf（C687）：轴首补零伤 `r1` 展开山河水境 —— C2 的场地门读 `field.山河水境.open`，
        //   不补 `r1` 这条 comp 的 `ss_c2_cdm` 会整条消失（比值退回 1.0）。
        axis: [{ t: 0, chr: "穗穗", skill: "r1" }, { t: 1, chr: "穗穗", skill: "e01" }, { t: 2, chr: "达妮娅", skill: "a13" }, { t: 3, chr: "达妮娅", skill: "a14" }],
        soloAxis: [{ t: 2, chr: "达妮娅", skill: "a13" }, { t: 3, chr: "达妮娅", skill: "a14" }],
        expectRange: [1.1, 1.3],
        note: "维度②「吃」·2 链：达妮娅 a13 附加【聚爆效应】→ 穗穗 C2 给**触发者**达妮娅暴击伤害 +50%/30 秒。"
          + "观测量是达妮娅而不是穗穗自己 —— 这正是「只给触发者」这条原文口径的判据（换成穗穗自己观测会恒为 1）。"
          + "★ 两臂都带 a13：a13 本身会触发达妮娅自己套装（斑驳粉饰之沫）的收益，只留「穗穗在不在队」这一个变量，"
          + "否则比值里会混进 +15.7% 的套装窗口（本批踩过）。"
      },
      {
        id: "comp/穗穗~达妮娅/a14/c1NoBuff",
        target: "达妮娅", targetSkill: "a14", panels: ["穗穗", "达妮娅"], chains: { 穗穗: 1, 达妮娅: 0 },
        // 与 `c2Cdm` 逐行对齐（同样补 `r1`），唯一变量仍是「穗穗 1 链 vs 2 链」。
        axis: [{ t: 0, chr: "穗穗", skill: "r1" }, { t: 1, chr: "穗穗", skill: "e01" }, { t: 2, chr: "达妮娅", skill: "a13" }, { t: 3, chr: "达妮娅", skill: "a14" }],
        soloAxis: [{ t: 2, chr: "达妮娅", skill: "a13" }, { t: 3, chr: "达妮娅", skill: "a14" }],
        expectRange: [1.0, 1.0], expectExact: 1,
        note: "维度②「不吃」对照组：穗穗 1 链（C2 是 2 链条款）→ 达妮娅必须一位不变（链门对照）。"
      }
    ],
    units: [
      { zone: "elem", value: 0.1, skill: "a11", label: "属性增伤 +10%" },
      { zone: "deep", value: 0.1, skill: "a11", label: "全伤加深 +10%" },
      { zone: "crit", value: 0.1, skill: "a11", label: "暴击率 +10%" },
      { zone: "cdm", value: 0.2, skill: "a11", label: "暴击伤害 +20%" },
      { zone: "def", value: 0.1, skill: "a11", label: "无视防御 +10%" }
    ],
    rotation: {
      extraPanels: ["达妮娅"],
      chains: [0, 1, 3, 6],
      // ★ parallel/sf（C687）：**旧轴迁移策略 = 推荐 A**（Wu 2026-12-06 授权）——
      //   给官方轴补一条**零伤 `r1`【康衢之谣】**，把山河水境 30 秒窗口真开起来：
      //   C2（触发者爆伤 +50%）与「对应异常效应上限 +3」两条规则的门从「穗穗在队」换成 `field.山河水境.open`，
      //   补上 `r1` 后**数字与 buff 生产一位不动**（只多 1 条 `dmg=0` 命中行 ⇒ hitCount +1）。
      //   不补 `r1` 的轴会掉掉 `ss_c2_cdm` / `sui_effcap_dyn`（那是「按无场地真值」的另一条支线，本批不采用）。
      rows: [
        { t: 0.0, chr: "穗穗", skill: "r1" },
        { t: 0.5, chr: "穗穗", skill: "a01" },
        { t: 1.0, chr: "穗穗", skill: "a02" },
        { t: 1.5, chr: "穗穗", skill: "a03" },
        { t: 2.0, chr: "穗穗", skill: "a04" },
        { t: 2.5, chr: "穗穗", skill: "e01" },
        { t: 3.0, chr: "穗穗", skill: "e21" },
        { t: 3.5, chr: "穗穗", skill: "a11" },
        { t: 4.0, chr: "穗穗", skill: "a12" },
        { t: 4.5, chr: "穗穗", skill: "a13" },
        { t: 5.0, chr: "穗穗", skill: "a14" },
        { t: 5.5, chr: "穗穗", skill: "z1" },
        { t: 6.0, chr: "达妮娅", skill: "a14" },
        { t: 7.0, chr: "穗穗", skill: "e11" },
        { t: 7.5, chr: "穗穗", skill: "e31" },
        { t: 8.0, chr: "穗穗", skill: "e41" },
        { t: 9.0, chr: "穗穗", skill: "变1" },
        { t: 10.0, chr: "穗穗", skill: "延1" },
        { t: 11.0, chr: "穗穗", skill: "谐1" }
      ],
      // ★ v459 M3a（M2 范围盘点 B-33 · 固有【近水纳天光】）：
      //   原文（1110.json skill[6]）「共鸣技能·醒春潮和变奏技能·泠泠漱玉声命中目标时，……使该次攻击的
      //   暴击率提升80%，造成的冷凝伤害提升240%。**每25秒最多触发1次**。」
      //   上面那条官方轴里 e11(t=7) 与 变1(t=9) 只隔 2 秒 ⇒ 只有 e11 吃到，**看不出 25 秒 ICD 会不会到期**
      //   （D215：卡网 0 数字差第一排查项就是行序/时序）。这两条 extra 是**成对**的：
      //     · nstgIcd  —— 间隔 1 秒：e11 吃满、变1 必须**回到未接时的值**（ICD 生效）
      //     · nstgReset —— 间隔 33.5 秒：两次都吃满（ICD 到期会重置）
      //   两条同时把「crit +0.80 / elem 冷凝 +2.40 只作用于本击（thisHit）」也钉在卡上：
      //   若哪天改成常驻窗口，nstgIcd 轴的 a01/变1 行会一起涨，卡立刻判红。
      extra: [
        {
          tag: "nstgIcd",
          chains: [0, 6],
          rows: [{ t: 0.0, chr: "穗穗", skill: "r1" },
                 { t: 0.5, chr: "穗穗", skill: "a01" }, { t: 1.5, chr: "穗穗", skill: "e11" },
                 { t: 2.5, chr: "穗穗", skill: "变1" }],
          why: "【近水纳天光】25 秒 ICD · **生效**半：e11(t=1.5) 吃满 crit+0.80/冷凝+2.40，变1(t=2.5) 在冷却内"
            + " ⇒ 必须回到「未接该机制」的值（对照 nstgReset）。链 0/6 成对：6 链另有 C6 爆伤 +500%，两半一起放大。"
            + "（parallel/sf：轴首 `r1` 展开山河水境 30 秒 —— 本轴全在窗内，`sui_effcap_dyn` 照旧生产。）"
        },
        {
          tag: "nstgReset",
          chains: [0, 6],
          rows: [{ t: 0.0, chr: "穗穗", skill: "r1" },
                 { t: 0.5, chr: "穗穗", skill: "a01" }, { t: 1.5, chr: "穗穗", skill: "e11" },
                 { t: 35.0, chr: "穗穗", skill: "变1" }],
          why: "【近水纳天光】25 秒 ICD · **到期**半：e11(t=1.5) 之后 33.5 秒再打变1 ⇒ 冷却已过，"
            + "变1 必须同样吃满 crit+0.80/冷凝+2.40。与 nstgIcd 成对 ⇒ ICD 的两态都在卡上有数字。"
            + "★ parallel/sf：轴首 `r1`（t=0）展开的 30 秒窗口在 `t=30` 到期 ⇒ **变1(t=35) 落窗外**，"
            + "它那一行不再生产 `sui_effcap_dyn`（纯账本差异；上限不参与本击伤害 ⇒ **数字 0 变**，见 C687 ⑥）。"
        },
        {
          // ★ J-71：v504 的声明式附加触发此前只有 C559，没有卡级成对轴。
          //    C2 门槛是 2 链；轴卡只许 0/1/3/6（C247），所以用 3 链「吃」↔1 链「不吃」，
          //    不把 0 链冒充 C2 覆盖。两臂都保留菲比 z11 → a01，第三行穗穗 a01 确保事件链完整。
          tag: "feiC2",
          chains: [1, 3],
          extraPanels: ["菲比"],
          rows: [{ t: 0.0, chr: "穗穗", skill: "r1" },
                 { t: 1, chr: "菲比", skill: "z11" }, { t: 2, chr: "菲比", skill: "a01" },
                 { t: 3, chr: "穗穗", skill: "a01" }],
          why: "J-71 穗穗 C2 × 菲比声明式附加：菲比 z11 声明附加光噪 → 穗穗 C2 给触发者菲比爆伤 +50%/30s。"
            + "3 链吃 / 1 链不吃成对；观测量是菲比 a01，且 ss_c2_cdm 必须只出现在 3 链卡。"
            + "第三行穗穗 a01 不参与比例，只保持与 C559 相同的事件链。"
            + "★ parallel/sf（C687）：轴首补零伤 `r1` 展开山河水境 —— 否则 C2 与上限两条规则被场地门挡住（本卡数字会掉）。"
        },
        // ============================================================
        // ★ parallel/suisui（C679）：穗穗【润物】/【春生】的**成对轴**（轴级 `fieldEnter` 事件消费者）
        //   两臂逐行对齐，**只差一条 `fieldEnter` 事件行**（千咲登场）：
        //     · 穗穗 e11（醒春潮）→ 全队各 1 层【润物】（原文「施放醒春潮和变奏技能·泠泠漱玉声时…每25秒最多触发1次」）
        //       ＋ 顺带附加霜渐（`applyEffect`），给栖霞饮露的双条件窗备好【染雪色】那一半；
        //     · 千咲 `damaged`（hpAfter 5000 / 上限 10000）→ 「当前生命值未达生命上限」（春生的门）；
        //     · 千咲 `fieldEnter` → 消耗润物 → 润物治疗 1 跳 ＋ 春生 10 跳（每 2 秒 1 跳，`heal.ticks/per`）；
        //     · 观测量 = 千咲 `a11`（伤害行；两臂同一位置、同一技能）。
        //   ★ 为什么套装换 `yinshi`：隐世回光 p5「自身为友方提供治疗时，全队共鸣者攻击力提升15%，持续30秒」
        //     —— 治疗事件**唯一改乘区**的落点（治疗量本身只进 healTotal，25 号 §8-D1）。
        //     ⚠ 两臂都换 ⇒ 差异只来自「有没有治疗事件」，不混进套装横向比较。
        //   ★ 顺带覆盖第二个消费者：穗穗默认专武【栖霞饮露】的 pair{霜渐,heal}（【生漪】6 秒内 → 全队攻击+20%）。
        //   ★ `axisIn: {hpInit/hpCap}`：`hpAfter` 按上限夹取（C677），不设就是 100/100 ⇒ 5000 会被夹成满血、
        //     春生的生命门永远不成立（卡上会是「润物 1 跳」而看不出 2 秒那 10 跳）。
        {
          tag: "ssCsOn",
          chains: [0],
          setOverride: { 穗穗: "yinshi" },
          extraPanels: ["千咲"],
          axisIn: { hpInit: 10000, hpCap: 10000 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 0.5, chr: "穗穗", skill: "e11" },
            { t: 1.0, chr: "千咲", event: "damaged", target: "怪", hpAfter: 5000, note: "受击（生命未达上限）" },
            { t: 1.2, chr: "千咲", event: "fieldEnter", note: "登场 → 消耗润物" },
            { t: 3.0, chr: "千咲", skill: "a11" }
          ],
          why: "**润物被消耗 ⇒ 有治疗事件**这一半：千咲登场消耗穗穗发的润物 ⇒ 润物 1 跳 + 春生 10 跳 ×2 秒"
            + "（半血才跳，见 `damaged` 行）⇒ 隐世回光 p5 点亮（全队攻击+15%/30s，窗口 = 首跳 → 末跳+30）+"
            + "栖霞饮露【生漪】双条件窗（霜渐来自 e11）⇒ 观测行 a11 必须比对照臂高。"
        },
        {
          tag: "ssCsOff",
          chains: [0],
          setOverride: { 穗穗: "yinshi" },
          extraPanels: ["千咲"],
          axisIn: { hpInit: 10000, hpCap: 10000 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 0.5, chr: "穗穗", skill: "e11" },
            { t: 1.0, chr: "千咲", event: "damaged", target: "怪", hpAfter: 5000, note: "受击（生命未达上限）" },
            { t: 3.0, chr: "千咲", skill: "a11" }
          ],
          why: "**没有登场 ⇒ 不消耗润物 ⇒ 没有治疗事件**（`ssCsOn` 的对照半边）：与吃臂**逐行对齐**，"
            + "只去掉那条 `fieldEnter` ⇒ 润物留在身上、春生一层都不给 ⇒ 隐世回光/生漪两条窗都不该出现，"
            + "观测行 a11 = 未接该机制时的绝对值。"
        },
        // ============================================================
        // ★ parallel/sf（C687）：穗穗【山河水境】30 秒场地窗口的**四张卡**
        //   原文 1110.json skill[3]：【康衢之谣】「施放时，在场上展开【山河水境】，持续30秒」；
        //   C2（mingzuo[1]）「山河水境内附近队伍中所有角色触发以下效果后，使触发效果的角色暴击伤害提升50%，
        //   持续30秒」；skill[3] 第一段「为目标附加【光噪/聚爆/霜渐/风蚀效应】…后，使目标对应的【异常效应】
        //   层数上限增加3层，持续15秒」。
        //   四条判据分工（全部链 3 = C2 的「2 链起」在轴卡允许的 0/1/3/6 档位上第一个命中档，C247）：
        //     · `ssFieldOn`  ↔ `ssFieldOff`  ：**开关**。两臂逐行对齐，只差轴首那条零伤 `r1`。
        //       On 臂：a14(t=1) 附加霜渐 → C2 给触发者（穗穗自己）爆伤 +50%/30s ＋ 上限 +3；
        //       Off 臂：没有场地 ⇒ 两条规则都被 `field.山河水境.open` 挡住 ⇒ a11 回到未接该机制的值。
        //     · `ssFieldExpire`：**30 秒含等**。附加动作落在 **t=30.0**（`until` 那一刻）⇒ 仍在窗内
        //       （`fieldStep` 的到期判据是 `t > until`）⇒ C2/上限照旧生产；把比较符改成 `>=` 或早一拍归零，
        //       本卡当场掉到 Off 臂的读数。
        //     · `ssFieldRefresh`：**重复施放刷新**。`r1@0 → r1@20` 把窗口改写成 `[20, 50]`；
        //       附加动作在 **t=45**（原窗口早过期）⇒ 只有「刷新真的重新计时」才生产 C2/上限。
        //   三件都不改引擎：全部吃 `DATA_FIELDS` 的既有语义（`open` 重开 = `start/until` 重写 + `opens++`）。
        // ============================================================
        {
          tag: "ssFieldOn",
          chains: [3],
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.0, chr: "穗穗", skill: "a11" },
            { t: 3.0, chr: "穗穗", skill: "a12" }
          ],
          why: "山河水境**开着**：`r1`(t=0) 展开 → a14(t=1) 为目标附加【霜渐效应】⇒ C2（触发者爆伤 +50%/30s）"
            + "与「对应异常效应上限 +3」都生产 ⇒ 观测行 a11(t=2)/a12(t=3) 必须明显高于 `ssFieldOff`。"
        },
        {
          tag: "ssFieldOff",
          chains: [3],
          rows: [
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.0, chr: "穗穗", skill: "a11" },
            { t: 3.0, chr: "穗穗", skill: "a12" }
          ],
          why: "山河水境**没开**（`ssFieldOn` 的对照半边）：与吃臂逐行对齐，只去掉轴首那条零伤 `r1` ⇒ "
            + "两条规则的场地门都不成立 ⇒ 观测行 a11/a12 回到「未接山河水境」的绝对值，且 `ss_c2_cdm` / "
            + "`sui_effcap_dyn` 一条都不许出现。"
        },
        {
          tag: "ssFieldExpire",
          chains: [3],
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 30.0, chr: "穗穗", skill: "a14" },
            { t: 30.5, chr: "穗穗", skill: "a11" }
          ],
          why: "**30 秒含等**：附加动作恰好落在 `until = 30`（原文「持续30秒」的最后一刻）⇒ 仍在窗内、"
            + "C2/上限照旧生产（读数与 `ssFieldOn` 逐位相同，只差时刻）。判据的牙齿在反面：把到期判据写成 "
            + "`t >= until` 或提前一拍归零，本卡立刻掉到 `ssFieldOff` 的读数（C687 ③ 另有 t=30.001 的单元级反向）。"
        },
        {
          tag: "ssFieldRefresh",
          chains: [3],
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 20.0, chr: "穗穗", skill: "r1" },
            { t: 45.0, chr: "穗穗", skill: "a14" },
            { t: 45.5, chr: "穗穗", skill: "a11" }
          ],
          why: "**重复施放刷新**：`r1@0` 的窗口本来是 `[0, 30]`，`r1@20` 把它改写成 `[20, 50]`（`opens` 2）⇒ "
            + "a14(t=45) 仍在窗内、C2/上限照旧生产。若「重新施放」没重新计时（窗口仍停在 30），本卡掉到 `ssFieldOff` 的读数。"
        },
        // ============================================================
        // ★ parallel/fieldpos（C695）：C2 **第三句**「队伍中登场角色不处于山河水境内时，该暴击伤害提升效果
        //   **暂时失效**」的**成对轴**（两臂逐行对齐，只差轴级输入 `ssC2Pos`）：
        //     · `ssFieldOutOn`：`ssC2Pos=1`（按原文判位置）＋ 离界时段 `[2, 6)` ⇒ a11(t=2) 落在离界窗内
        //       ⇒ **不吃** C2 的 +50%（数字 = 「压根没这条 buff」）；a11(t=7)/a12(t=8) 已回场且仍在 30 秒窗内
        //       ⇒ **恢复**（数字回到吃臂）。
        //     · `ssFieldOutOff`：`ssC2Pos=0`（默认 = v694 的旧口径）⇒ 三行都吃。
        //   两臂的 **C2 窗口逐位相同**（挂起不是删除）⇒ 差异只能来自「离界窗内那一击」这一条；
        //   同时它也是「默认不判位置 ⇒ 既有卡一位不动」的反面证据（Off 臂读数 = `ssFieldOn` 同形轴）。
        // ============================================================
        {
          tag: "ssFieldOutOn",
          chains: [3],
          axisIn: { ssC2Pos: 1, ssOutFrom: 2, ssOutTo: 6 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.0, chr: "穗穗", skill: "a11" },
            { t: 7.0, chr: "穗穗", skill: "a11" },
            { t: 8.0, chr: "穗穗", skill: "a12" }
          ],
          why: "C2 第三句按原文判：`ssC2Pos=1` + 离界 `[2,6)` ⇒ a11(t=2) 被**逐击挂起**（`suspendIf`）不吃 +50%，"
            + "a11(t=7) 回场**恢复**。与 `ssFieldOutOff` 成对（只差 `ssC2Pos`）—— 观测行 t=2 必须低于 Off 臂、"
            + "t=7/t=8 与 Off 臂逐位相同。"
        },
        {
          tag: "ssFieldOutOff",
          chains: [3],
          axisIn: { ssC2Pos: 0 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.0, chr: "穗穗", skill: "a11" },
            { t: 7.0, chr: "穗穗", skill: "a11" },
            { t: 8.0, chr: "穗穗", skill: "a12" }
          ],
          why: "`ssFieldOutOn` 的对照半边（逐行对齐、**只差 `ssC2Pos=0`** = 不判位置 = 旧口径）⇒ 三行都吃 C2 的 +50%；"
            + "同时钉住「默认值 = 旧口径」（新输入不改变任何既有卡的读数）。"
        },
        // ============================================================
        // ★ parallel/fieldpos-multi（C695 扩展）：**多段离界**的成对轴 —— 两臂逐行对齐，只差「第 2 段」那两格
        //   （`ssOut2From`/`ssOut2To`）：
        //     · `ssFieldOutSeg2On`：`ssC2Pos=1` ＋ 第 1 段 `[2, 3.5)` ＋ 第 2 段 `[6, 7.5)` ⇒ a11@2.5 与 a12@6.5
        //       **都**被逐击挂起（不吃 +50%）；a11@5（段间）与 a12@8（段后）已回场 ⇒ 照吃。
        //     · `ssFieldOutSeg2Off`：同轴、同 `ssC2Pos=1`，但**不写第 2 段**（默认 -1/-1 = 该段不用）
        //       ⇒ a12@6.5 回到「吃」⇒ 两臂只在这一行不同（= 单段输入口径一字未变）。
        //   ⇒ 差异只能来自「第 2 段真的生效」这一条；两臂的 C2 窗口逐位相同（挂起不是删除）。
        // ============================================================
        {
          tag: "ssFieldOutSeg2On",
          chains: [3],
          axisIn: { ssC2Pos: 1, ssOutFrom: 2, ssOutTo: 3.5, ssOut2From: 6, ssOut2To: 7.5 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.5, chr: "穗穗", skill: "a11" },
            { t: 5.0, chr: "穗穗", skill: "a11" },
            { t: 6.5, chr: "穗穗", skill: "a12" },
            { t: 8.0, chr: "穗穗", skill: "a12" }
          ],
          why: "C2 第三句 + **两段离界**：`ssC2Pos=1`、第 1 段 `[2,3.5)`、第 2 段 `[6,7.5)` ⇒ a11(t=2.5) 与 a12(t=6.5) "
            + "两击各自被挂起（不吃 +50%），a11(t=5)（段间）与 a12(t=8)（段后）回场照吃。与 `ssFieldOutSeg2Off` 成对"
            + "（只差第 2 段的两格）—— t=6.5 必须低于 Off 臂，其余行与 Off 臂逐位相同。"
        },
        {
          tag: "ssFieldOutSeg2Off",
          chains: [3],
          axisIn: { ssC2Pos: 1, ssOutFrom: 2, ssOutTo: 3.5 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "a14" },
            { t: 2.5, chr: "穗穗", skill: "a11" },
            { t: 5.0, chr: "穗穗", skill: "a11" },
            { t: 6.5, chr: "穗穗", skill: "a12" },
            { t: 8.0, chr: "穗穗", skill: "a12" }
          ],
          why: "`ssFieldOutSeg2On` 的对照半边：**只写第 1 段**（第 2 段两格留默认 -1/-1 = 该段不用）⇒ "
            + "a12(t=6.5) 不在任何离界段内 ⇒ 照吃 +50%。它同时是「单段输入的旧口径一字未变」的正面证据"
            + "（与 `ssFieldOutOn` 同形：同一套两格仍表达一段）。"
        },
        // ============================================================
        // ★ parallel/ssrest（C690）：「造成对应异常效应伤害后 → 上限+3」与【烟岚】「消耗效应层数后 → 攻击提升」
        //   两组**账本成对轴**（两臂逐行对齐，只差轴级输入一个值）：
        //     · `ssEffDmgOn` ↔ `ssEffDmgOff`：**纯 DOT 路径**（夏空 e1 附加【风蚀效应】⇒ 每 3 秒 tick 造成
        //       真实效应伤害；`tickDelta:0` ⇒ 层数不变，所以两臂的**直伤与效应伤害逐位相同**）。
        //       On 臂每次 tick 把 `sui_effcap_dyn` 刷新到 t+15（最后 t=14 那跳 ⇒ 窗 `[14,29]`）⇒ t=20 的观测行
        //       `buffIds` **带**它；Off 臂只有「附加」那一次（窗 `[1,16]`）⇒ t=20 **不带**。
        //       ★ 这张卡守的是**触发源**（D205：上限不参与直伤 ⇒ 数字面看不见，账本面才看得见）；
        //         数值公式由 C690 ② / `effectMaxStacks` 的既有卡（`ssFieldOn/Off`）承担。
        //     · `ssYanlanOn` ↔ `ssYanlanOff`：菲比 z11 附加光噪 ⇒ 赞妮共鸣回路「立刻结算全部层数并转化为
        //       【烈阳余烬】」= 一次**真实消耗**（`consumeBy` = 赞妮）⇒ 6 秒攻击提升落在消耗者身上。
        //       On 臂 `ssYanlan=0`（窗口 [0,14]）⇒ 赞妮 a01@2 的 `buffIds` **带** `ss_yanlan_er_atk`；
        //       Off 臂 `ssYanlan=-1`（= 默认，不建模）⇒ **不带**。两臂的伤害逐位相同
        //       （沙箱里赞妮技能未加载 ⇒ 她那条命中恒 0 伤害；见 C690 的边界登记）⇒ 判据只能落在账本上。
        //   ⚠ 两臂都**不设** `ssEffDmg`/`ssYanlan` 之外的轴级输入（其余取默认）⇒ 差异只来自那一个变量。
        // ============================================================
        {
          tag: "ssEffDmgOn",
          chains: [3],
          extraPanels: ["夏空", "守岸人"],
          axisIn: { ssEffDmg: 1 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "夏空", skill: "e1" },
            { t: 5.0, chr: "守岸人", skill: "a01" },
            { t: 11.0, chr: "守岸人", skill: "a01" },
            { t: 14.0, chr: "守岸人", skill: "a01" },
            { t: 20.0, chr: "守岸人", skill: "a01" }
          ],
          why: "山河水境开着 + 夏空 e1 附加【风蚀效应】（DOT，每 3 秒 tick）× **`ssEffDmg=1`（按原文接入）**"
            + " ⇒ 每跳都算一次「造成对应异常效应伤害」⇒ `sui_effcap_dyn` 被逐跳刷新（末窗 `[14,29]`）"
            + " ⇒ 观测行 t=20 的 `buffIds` 必须**带**它。与 `ssEffDmgOff` 成对（只差这一个轴级输入）。"
        },
        {
          tag: "ssEffDmgOff",
          chains: [3],
          extraPanels: ["夏空", "守岸人"],
          axisIn: { ssEffDmg: 0 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "夏空", skill: "e1" },
            { t: 5.0, chr: "守岸人", skill: "a01" },
            { t: 11.0, chr: "守岸人", skill: "a01" },
            { t: 14.0, chr: "守岸人", skill: "a01" },
            { t: 20.0, chr: "守岸人", skill: "a01" }
          ],
          why: "`ssEffDmgOn` 的对照半边（逐行对齐、**只差 `ssEffDmg=0`** = v687 之前「只认附加」的口径）"
            + " ⇒ 上限窗只由「附加」那一次开（`[1,16]`）⇒ 观测行 t=20 **不带** `sui_effcap_dyn`。"
            + "两臂的直伤与效应伤害逐位相同（上限不参与直伤）—— 这张卡守触发源，数值由 C690 与 `ssFieldOn/Off` 守。"
        },
        {
          tag: "ssYanlanOn",
          chains: [3],
          extraPanels: ["赞妮", "菲比", "守岸人"],
          axisIn: { ssYanlan: 0 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 0.2, chr: "赞妮", skill: "a01" },
            { t: 1.0, chr: "菲比", skill: "z11" },
            { t: 2.0, chr: "赞妮", skill: "a01" },
            { t: 3.0, chr: "守岸人", skill: "a01" }
          ],
          why: "菲比 z11 附加【光噪效应】⇒ 赞妮共鸣回路「立刻结算全部层数伤害并**转化为**相同层数的【烈阳余烬】」"
            + " = 一次**真实消耗**（`consumeBy` = 转化器声明者赞妮）⇒【烟岚】的 6 秒攻击提升落在**消耗者**身上。"
            + "`ssYanlan=0`（授予时刻 = 0、窗 `[0,14]`）⇒ 赞妮 a01@2 的 `buffIds` 必须**带** `ss_yanlan_er_atk`，"
            + "而守岸人 a01@3 **不带**（归属 = 消耗者）。与 `ssYanlanOff` 成对（只差这一个轴级输入）。"
        },
        {
          tag: "ssYanlanOff",
          chains: [3],
          extraPanels: ["赞妮", "菲比", "守岸人"],
          axisIn: { ssYanlan: -1 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 0.2, chr: "赞妮", skill: "a01" },
            { t: 1.0, chr: "菲比", skill: "z11" },
            { t: 2.0, chr: "赞妮", skill: "a01" },
            { t: 3.0, chr: "守岸人", skill: "a01" }
          ],
          why: "`ssYanlanOn` 的对照半边（逐行对齐、**只差 `ssYanlan=-1`** = 默认「不建模」= 【烟岚】的获取链路"
            + "缺【翾舞】code 与「一定时间」时长 ⇒ 不猜）⇒ 消耗事件照样发生（效应伤害 484.5 在），但**没有任何**"
            + "`ss_yanlan_er_atk` ⇒ 赞妮 a01@2 的 `buffIds` 不带它。"
        },
        // ============================================================
        // ★ parallel/suisiui（C697）：穗穗【翾舞】的 600【芳菲信】计时 —— 五张轴
        // ------------------------------------------------------------
        //  原文（1110.json skill[5] 延奏【渌水盈盈】/【仙游碧落】/【翾舞】）：
        //    「消耗至少200/400/600点【芳菲信】…飞仙演舞一定时间后进行第1/2/3次【翾舞】」＋
        //    「【仙游碧落】持续30秒…穗穗不是队伍中登场角色时…每隔一定时间进行一次【翾舞】。
        //     穗穗为队伍中登场角色时，**暂停**飞仙演舞。山河水境不存在时，退出【仙游碧落】状态。」
        //    ＋「每次进行【翾舞】时…为山河水境内敌方目标附加一层【霜渐效应】…」
        //  Wu 2026-12-06 口径：「满600芳菲信，后台不被打断，就是延奏起算 → 6s第一次 → 再6s第二次 →
        //    再6s第三次；次数上限由芳菲信消耗决定，不是无限每6s跳。附加约束：山河水境消失、穗穗切回前台，
        //    都会停止这套计时。」
        //  **观测量 = `effTotal`（有效应伤害）+ 逐行 `hits`**：每次【翾舞】= 一条零伤 `xw1` 行 + 1 层
        //   【霜渐效应】的**即时结算**（`pushEff`）⇒ 直伤一位不动、效应伤害逐层涨。
        //  ⚠ 五张轴都**不设** `ssXwFfx` 之外的轴级输入（`ssXwIv` 取默认 6 秒）⇒ 差异只来自「芳菲信消耗量」
        //     与「在场/场地」这两个变量。
        // ============================================================
        {
          tag: "ssXwOn",
          chains: [0],
          extraPanels: ["千咲"],
          axisIn: { ssXwFfx: 600 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "延1" },
            { t: 2.0, chr: "千咲", skill: "a11" },
            { t: 8.5, chr: "千咲", skill: "a12" }
          ],
          why: "**600 芳菲信 = 3 次【翾舞】**（原文三档里的最高档）。延奏在 t=1 ⇒ 后台飞仙演舞每 6 秒一跳 ⇒ "
            + "`xw1` 落在 **7 / 13 / 19**，每次为山河水境内目标附加 1 层【霜渐效应】（即时结算）⇒ `effTotal` "
            + "三跳累加；两行千咲只提供「穗穗不在场」的在场时间线，不打断计时（Wu 口径「后台不被打断」）。"
            + "与 `ssXwOff` 成对（逐行对齐、**只差 `ssXwFfx=0`**）。"
        },
        {
          tag: "ssXwOff",
          chains: [0],
          extraPanels: ["千咲"],
          axisIn: { ssXwFfx: 0 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "延1" },
            { t: 2.0, chr: "千咲", skill: "a11" },
            { t: 8.5, chr: "千咲", skill: "a12" }
          ],
          why: "`ssXwOn` 的对照半边（**只差 `ssXwFfx=0`**）：0 点【芳菲信】⇒ 三档一个都不命中 ⇒ 一次【翾舞】都不派生"
            + "（`xw1` 行数 0、`effTotal` 归 0）。★ 它同时是「默认值 = 旧口径」的证据：`ssXwFfx` 的 `def` 就是 0，"
            + "所以全部既有基准卡/两条预设基线一位不动。"
        },
        {
          tag: "ssXwStop",
          chains: [0],
          extraPanels: ["千咲"],
          axisIn: { ssXwFfx: 600 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "延1" },
            { t: 4.0, chr: "穗穗", skill: "a01" },
            { t: 10.0, chr: "千咲", skill: "a11" },
            { t: 18.0, chr: "千咲", skill: "a12" }
          ],
          why: "**穗穗切回前台 ⇒ 计时暂停（保留进度）**：`a01@4` 让她重新成为登场角色，`[4, 10)` 这 6 秒**不走表**"
            + "（原文「穗穗为队伍中登场角色时，**暂停**飞仙演舞」）⇒ 三跳被整体后移 6 秒，落在 **13 / 19 / 25**"
            + "（不是 7/13/19，也不是「清零重来」）。千咲 a11@10 一登场就恢复走表 ⇒ 若把「暂停」实现成「丢弃进度」，"
            + "本卡会掉到只有 2 跳或 3 跳但时刻错位。"
        },
        {
          tag: "ssXwExpire",
          chains: [0],
          extraPanels: ["千咲"],
          axisIn: { ssXwFfx: 600 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 22.0, chr: "穗穗", skill: "延1" },
            { t: 25.0, chr: "千咲", skill: "a11" }
          ],
          why: "**山河水境到期 ⇒ 退出【仙游碧落】，计时终止**（不是暂停）：`r1@0` 的窗口到 t=30 结束，延奏却在 t=22 "
            + "⇒ 第 1 跳 28 落在窗内（生产），第 2 跳 34 已越过 `until=30` ⇒ **整行被丢弃**（不生成 0 伤幽灵行）"
            + "⇒ 只有 1 条 `xw1`、`effTotal` 只有 1 层。若「场地到期」被实现成「暂停」，34 那行会照打（多 1 层）。"
        },
        {
          tag: "ssXwReArm",
          chains: [0],
          extraPanels: ["千咲"],
          axisIn: { ssXwFfx: 600 },
          rows: [
            { t: 0.0, chr: "穗穗", skill: "r1" },
            { t: 1.0, chr: "穗穗", skill: "延1" },
            { t: 8.0, chr: "穗穗", skill: "延1" },
            { t: 9.0, chr: "千咲", skill: "a11" }
          ],
          why: "**再次延奏 = 重新起算**（世代号 +1 ⇒ 旧排程作废）：第一条延奏（t=1）本应在 7 打一跳、13/19 再各一跳；"
            + "t=8 的第二条延奏把世代推到 2 ⇒ **13 那行被丢弃**，新链落在 **14 / 20 / 26**。"
            + "所以本卡只有 4 条 `xw1`（7 一跳 + 新链三跳）而不是 1+3+…… 的累加，也不是「两条链并行」。"
        }
      ]
    }
  }
];

const PLANS = [
  { id: "plan_jin", note: "预设队·今折守（与 test-engine.mjs C5 同口径；权威仍是 C5 的 BASELINE 常量）" },
  { id: "plan_zanfei", note: "预设队·赞菲光（同上）" },

  // ★ 参考轴批（2026-12-05）：**参考轴卡**（不是 C5 双基线）—— Wu 新校验的两条长轴，`hidden:true` 的方案。
  //   与上面两条的区别只在「权威是谁」：预设镜像以 test-engine 的 C5 常量为权威；参考轴以**本卡实测**为权威
  //   （Wu 报的校准值是 54.49 秒 / 61.3 秒那一版，引擎复算即卡上数字），所以 `authoritative` / `verifyNote`
  //   逐条写、不许套用「必须与 C5 一致」那句（那会把参考轴当成第三/第四条基线，语义错）。
  {
    id: "plan_zanfei_50s_ref",
    note: "参考轴·赞菲光 54.49s（Wu 2026-12-04 新校验；`data\\方案-预设.js` 的 `zanfei50_ref`，139 行）",
    authoritative: "本卡实测（`baseline-gen` 用当前引擎复算 `plan_zanfei_50s_ref`）：KPI / hitCount 就是权威值；"
      + "★ 它不是 C5 双基线 —— 动机制后本卡漂了先看机制对不对，别拿 C5 的 1,091,341 / 2,291,162 来对账",
    verifyNote: "参考轴：与预设 `plan_zanfei`（67 行 / 24.9 秒）是**两条不同的轴**，KPI 不可互比；"
      + "本卡的用处是「长轴覆盖」——赞菲光 50 多秒那条轴上的追加机制（余烬逐层、光噪层数门、延奏续窗…）落在这一侧。"
      + "判据与其它 rotation 卡同口径：KPI 取 `Math.round(cum)`、命中行数逐条比"
  },
  {
    id: "plan_jin_60s_ref",
    note: "参考轴·今折守 61.3s（同上；`jin60_ref`，112 行）",
    authoritative: "本卡实测（`baseline-gen` 用当前引擎复算 `plan_jin_60s_ref`）：KPI / hitCount 就是权威值；"
      + "★ 它不是 C5 双基线 —— 与 `plan_jin` 的 1,091,341 不是同一个东西（那条 48 行 / 27.8 秒）",
    verifyNote: "参考轴：112 行 / 末行 61.3 秒，比预设 `plan_jin` 长一倍多；折枝在这条轴上穿的是 `gtgzzq`（高天共奏之曲，"
      + "协同 +80% / 协同暴击→队伍攻击 +20% 都落在这里），预设那条穿 `qingyun` ⇒ 两张卡的差是**配装 + 轴长**两件事，"
      + "不要当成机制回退。判据同口径：KPI 取 `Math.round(cum)`、命中行数逐条比"
  },
];

// ============================================================
// 重锁留痕（v376）：把「改前 → 改后」的数值变化写进 manifest.relock.oldValues
//   ★ 为什么要它：`--relock` 只记「何时/为什么」，看不到「旧值是多少」。
//     44 号 §7-Q3 的重锁要求「manifest 里写明原因**与旧值**」→ 生成器在覆盖前把旧卡里的
//     可比数值抽出来（只抽数字路径，不含 generatedAt / 引擎指纹 / 人工备注这类会自然变动的字段）。
// ============================================================
const RELOCK_OLD = {};   // absPath -> { id, values: {path: value} }

function numPaths(obj, prefix, out) {
  if (obj == null) return out;
  if (typeof obj === "number") { out[prefix] = obj; return out; }
  if (Array.isArray(obj)) { obj.forEach((v, i) => numPaths(v, prefix + "[" + i + "]", out)); return out; }
  if (typeof obj === "object") {
    for (const k of Object.keys(obj)) {
      // 只抽「期望值/实测值」这几类字段
      // ★ v446：buffIds 从跳过名单里摘掉（v445「不存/不判/不记」三不管的「记」）——
      //   账本变化也要进重锁 from→to 留痕。它是字符串数组不是数字：按 join("/") 整串记录，
      //   relockDiff 对字符串按内容比（数字路径仍按 1e-9）。旧卡没有该字段 → 新增路径不登记（不会造假漂移）。
      if (/^(generatedAt|engine|verified|verifyNote|note|why|deterministic)$/.test(k)) continue;
      // ★ v465：`targetBuffIds`（对比卡「吃/中侧」账本）与 `buffIds` 同型 —— 此前只有后者被登记，
      //   于是「数字一位没动、只有账本多一条」的对比卡（本批 桃祈 a11 / 渊武 e21 / 白芷 e1 三张）
      //   在 `manifest.relock.oldValues` 里**查不到任何 from→to**（D177「存/判/记三处同批」的「记」漏了一格）。
      if ((k === "buffIds" || k === "targetBuffIds" || k === "soloBuffIds") && Array.isArray(obj[k])) { out[prefix ? prefix + "." + k : k] = obj[k].join("/"); continue; }
      numPaths(obj[k], prefix ? prefix + "." + k : k, out);
    }
  }
  return out;
}

function snapshotOld(file) {
  const j = readJson(file);
  if (!j) return;
  const id = j.id || (j.chr ? "panel/" + j.chr : path.basename(file, ".json"));
  RELOCK_OLD[file] = { id, values: numPaths(j, "", {}) };
}
for (const f of fs.readdirSync(CARDS_DIR).filter((x) => x.endsWith(".json"))) snapshotOld(path.join(CARDS_DIR, f));
for (const f of fs.readdirSync(ROT_DIR).filter((x) => x.endsWith(".json"))) snapshotOld(path.join(ROT_DIR, f));

function relockDiff(file) {
  const old = RELOCK_OLD[file];
  if (!old) return null;                       // 全新文件不算「重锁」
  const now = readJson(file);
  if (!now) return null;
  const id = now.id || (now.chr ? "panel/" + now.chr : path.basename(file, ".json"));
  const vals = numPaths(now, "", {});
  const changes = [];
  for (const k of Object.keys(vals)) {
    if (!(k in old.values)) continue;
    const a = old.values[k], b = vals[k];
    // ★ v446：buffIds 账本是字符串（numPaths 按 join("/") 记录），按内容比；数字路径仍按 1e-9
    if (typeof a === "string" || typeof b === "string") { if (a !== b) changes.push({ path: k, from: a, to: b }); continue; }
    if (Math.abs(a - b) > 1e-9) changes.push({ path: k, from: a, to: b });
  }
  for (const k of Object.keys(old.values)) if (!(k in vals)) changes.push({ path: k, from: old.values[k], to: null });
  if (!changes.length) return null;
  return {
    file: path.relative(WS, file).replace(/\\/g, "/"), id,
    changed: changes.length,
    // 只保留前 24 条最上游的变化（面板/单技能/比值），避免 manifest 爆掉
    changes: changes.slice(0, 24)
  };
}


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

// ============================================================
// v451（E1 补卡）：**出卡名单从 `DATA_CHAR_DB` 派生**，不再维护第二份手写名单
// ------------------------------------------------------------
// 名单来源（v444 §2.1 裁定，本批复核过）：`DATA_CHAR_DB`（数组，条目 `{k: 中文名, …}`）
//   —— 60 人、**全中文键**、无别名混用。**不要**用 `SKILLS` / `CHARS` / `ECHO_CONFIG` 当名单：
//   它们对 10 个老角色用拼音键（`zan/fei/mo/da/jin/zhe/shou/chun/lok/qing`），当名单会漏名、
//   当卡名会造出「莫宁」vs「mo」两套 id（项目踩过双键坑）。
//   ⚠ 出卡还需要 elem/wt/atk（在 DATA_CHAR_DB / 角色-面板.js 里），这与「名单取谁」是两件事；
//   本层只用 DATA_CHAR_DB 的**键集合**，别的表一个都不碰。
// 差集：`DATA_CHAR_DB − cards/*.json` = 「该有卡但还没有」的角色 —— 逐轮零维护，反向差集必须为空
//   （反向差集 = 有卡但不在权威源里，那是真缺陷：卡名写错了）。
// 派生规则（与 v444 p3 干跑同口径；本批 4 人的实测数见 _work\v451-补卡E1.md §2）：
//   cases    = 7 种伤害类型各取「倍率最高、且 0/3/6 链都算得出正伤害」的一条
//              （0 伤害技能自动跳过并顺延到该类型次高 —— 否则闸1 的「存在 0/NaN/负值伤害」直接判红，
//                v444 §2.4 的莫宁 z21 就是这一类：重击·反演要先攒满【相对动能】才替换成形）
//   units    = 5 个增伤区，基质技能 = 派生 cases 里倍率最高的那条（与现网 243 张同口径）
//   rotation = 把 case 技能按类型顺序串成最短轴（≥3 步；不足 3 步用其余高倍率技能补齐）
//   comps    = 空 —— 对比轴要人设计（`soloAxis` / `target` / `targetSkill` 都是人的判断，机器给不出）
// 一律 `pending`（由 machineVerified 兜住，见文件头）。人工 ROLES 条目优先：某角色已有手写条目就不派生。
// ============================================================
const DERIVE_TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "延奏", "声骸"];
const DERIVE_ZONES = [
  { zone: "elem", value: 0.1, label: "属性增伤 +10%" },
  { zone: "deep", value: 0.1, label: "全伤加深 +10%" },
  { zone: "crit", value: 0.1, label: "暴击率 +10%" },
  { zone: "cdm", value: 0.2, label: "暴击伤害 +20%" },
  { zone: "def", value: 0.1, label: "无视防御 +10%" }
];

// ★ v451：派生角色的「**人工定档**」表 —— 名单/卡型可以机器派生，但「这张卡锁的是哪一档」必须人定
//   （v444 §2.5 第 5 条：模态 / 资源档位 / 0 伤害技能该 expectZero 还是该 seed，机器给不出）。
//   本表只登记**必须在卡上写死档位**的角色；没登记的角色按「默认档 + 自动派生」出卡。
const DERIVE_LOCKS = {
  // ★ v596（J-126 绯雪登场位）：两张**成对**输出轴 —— 同一套配装、同一 3 层雪锈，只差「第 4/5 拍绯雪在不在场」：
  //   `fxOnfield`（她在场 ⇒ 目标身上 1/3 层档的霜冻加深与 C6 final 生效）/ `fxOffstage`（延奏离场 ⇒ 两条都不给）。
  //   为什么必须上卡：`migrate-fingerprint` 的 AXES 里没有绯雪（覆盖面缺口，D205），`baseline-run` 的既有 4 张
  //   绯雪轴全是 solo 且**不附加霜渐**（effTotal 0）⇒ 这条机制在两条闸上都看不见，只能靠成对轴守。
  //   档位（实测 v596）：同拍附加读**上一拍**的窗（雪锈从 2 涨到 3 的那拍仍 0.3，下一拍 0.6）。
  "绯雪": {
    rotationExtra: [
      {
        chains: [0], tag: "fxOnfield", extraPanels: ["洛瑟菈"],
        rows: [
          { t: 0.5, chr: "绯雪", skill: "a03" },     // ① 附加霜渐（改写霜冻）⇒ 雪锈 0→1；本拍结算 boost 0
          { t: 1.5, chr: "绯雪", skill: "a03" },     // ② 她在场、雪锈 1 ⇒ 本拍写 0.3、结算吃 0.3
          { t: 2.5, chr: "绯雪", skill: "a03" }      // ③ 她在场、雪锈 2（本拍涨到 3）⇒ 结算仍读上一拍实例 0.3
        ],
        why: "绯雪【细雪】的「**自身为队伍中登场角色时**」= 本拍在场者（v596 / J-126；v583 的 `onfieldChr` 语义）"
          + "：目标受到霜冻伤害加深 30%/60%（1/3 层雪锈）只在她在场的那一拍生效。"
          + "与 `rotation/绯雪@c0.fxNotOnfield` 成对：**同一套配装、同一「雪锈 1→3、三次附加」**，"
          + "唯一差别是第 2/3 拍由谁在行动（她本人 = 在场 / 洛瑟菈 = 她不在场）。"
          + "逐拍：① boost 0（雪锈 0）② 0.3 ③ 0.3（同拍写 0.6、快照读上一拍实例 —— v596 的时序边界）"
      },
      {
        chains: [0], tag: "fxNotOnfield", extraPanels: ["洛瑟菈"],
        rows: [
          { t: 0.5, chr: "绯雪", skill: "a03" },     // ① 她附加 ⇒ 雪锈 1（与 fxOnfield 同一起点）
          { t: 1.5, chr: "洛瑟菈", skill: "e21" },   // ② 队友在行动 ⇒ 她**不在场**（在队！）⇒ 不吃 0.3
          { t: 2.5, chr: "洛瑟菈", skill: "e21" }    // ③ 同上：雪锈已 2/3，仍一位不加
        ],
        why: "同 `rotation/绯雪@c0.fxOnfield` 的**负向半**（v596 / J-126）：第 2/3 拍换成队友（洛瑟菈）在行动 —— "
          + "绯雪仍在队，但**不在场** ⇒ 目标身上的 1/3 层档加深不吃（boost 0/0/0）。"
          + "这一侧正是「不许把『在队』当『在场』」的判据（旧口径下第 2/3 拍会各吃 0.3，实测差 3 段）。"
      },
      // ★ lane-ac（C665）：3 链「编入队伍 2 秒后 +1 层雪锈」的边界卡。默认 `fxJoinAt=0`：
      //   1.9s 首次附加只有固有【细雪】的 1 层；2.0s 事件前先补 C3 的 1 层 ⇒ 雪锈 2、同拍吃 0.3 霜冻加深。
      {
        chains: [3], tag: "fxC3JoinBoundary",
        rows: [
          { t: 1.9, chr: "绯雪", skill: "a03" },
          { t: 2.0, chr: "绯雪", skill: "a03" },
          { t: 2.1, chr: "绯雪", skill: "a01" }
        ],
        why: "绯雪 C3「当角色编入队伍或绯雪恢复意识，2 秒后获得1层【雪锈】，最多通过该方式获取1层」的 2.0s 边界卡"
          + "（lane-ac / C665）：默认 `fxJoinAt=0`，1.9s 时 C3 条件不成立（只有固有【细雪】来源的 1 层），"
          + "2.0s 的首个命中事件前补到 2 层并置 `fxJoinDone`，同拍霜冻结算吃 0.3 加深；2.1s 的普通命中不得再补。"
          + "改回 `雪锈.init=1` 会让 1.9s 提前吃层，本卡与 C665 同时判红。"
      }
    ]
  },
  "洛瑟菈": {
    mode: "霜渐",
    why: "模态必须显式定档：霜渐↔声骸 实测 e21 30832.301 → 28315.379（−8.3%，v444 §2.4）；不写就落「未指定」档 → 换档时卡不响",
    echoPath: true,
    // ★ v480（112 号 J-36）：xlls 雪落无声之愿 p5 的两半都要「**拥有【落雪】时**」才生效 ——
    //   新增的静态门是 `resGate:{res:"落雪",min:1}`（状态机在 `DATA_STATES.洛瑟菈.stack.落雪`）。
    //   两条卡都走 `echoPath:true`（配装通路面板）：**官方 spec 的暴击率已经满 100%** ⇒ `crit +25%` 被
    //   `Math.min(1,…)` 吃掉，数字一位不变（实测 critExp 恒 2.37）；配装通路那张面板只有 4★暴击伤害主词条、
    //   无副词条（critExp 1.1222）⇒ **+0.25 暴击真的看得见**（→1.3572）。鉴别点仍用绝对值 + critExp。
    rotationExtra: [
      {
        tag: "xlSnow", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "a41" },     // ① 还没有【落雪】⇒ 共鸣解放那一下不该有 xlls_p5b
          { t: 1.5, skill: "e21" },     // ② 施加霜渐 ⇒ 得【落雪】(15s)，同时写 25 秒 ICD（到 t=26.5）
          { t: 2.5, skill: "a41" },     // ③ 共鸣解放伤害 + 有落雪 ⇒ p5b 开 6 秒窗（并清掉落雪）
          { t: 4.0, skill: "a01" },     // ④ 窗内（2.5+6=8.5）⇒ 后续命中仍吃 p5b
          { t: 5.5, skill: "变11" },    // ⑤ 又施加霜渐，但 ICD 未到（5.5 < 26.5）⇒ 不该重新得落雪；p5b 仍在窗内
          { t: 10.5, skill: "a41" }     // ⑥ 窗已过期、且没有新落雪 ⇒ p5b 必须消失
        ],
        why: "【落雪】门控成对轴（v480 / 112 号 J-36）：① 无落雪的共鸣解放不吃 ② 有落雪立刻吃 ③ 6 秒窗内后续命中吃"
          + " ④ 5.5 秒再次施加霜渐**不许**刷新落雪（25 秒 ICD 的判据） ⑤ 10.5 秒窗过期后必须不吃。"
          + "这五格裡 ①⑤ 是「无【落雪】不吃」的反向半、②③ 是「有【落雪】吃」的正半 —— 同一张卡、同一面板，"
          + "只差状态这一维（D199 的档位卡形状：拿同一条轴把状态清零再跑，而不是换一条轴比）。"
          + "走 `echoPath` 面板是因为官方 spec 暴击率已满 100%（+25% 被 min(1,…) 吃掉 = 结构性看不见，D267）"
      },
      {
        tag: "xlRitual", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "延1" },     // ① 无【落雪】时施放延奏 ⇒ 不该有 xlls_p5c
          { t: 1.0, skill: "e21" },     // ② 施加霜渐 ⇒ 得【落雪】
          { t: 1.6, skill: "延1" },     // ③ 有落雪时延奏 ⇒ 清掉落雪（p5c 的收件人是**下一位变奏**，本轴没有 ⇒ 结构性 0）
          { t: 2.6, skill: "a41" },     // ④ 共鸣解放伤害：p5b 不该有（落雪已被 ③ 清掉）⇒ 两半互斥
          { t: 20.0, skill: "a41" }     // ⑤ p5c 的窗（1.6+15）也过期；本轴一条都不该剩
        ],
        why: "【落雪】第二半（施放延奏）+ 两半互斥（v480 / 112 号 J-36）：原文「每次清除【落雪】效果时，上述效果"
          + "仅能同时触发一个」—— 落雪被延奏清掉之后，同一段轴上再来共鸣解放也开不了 p5b。"
          + "①⑤ 是「无【落雪】不吃」的两端、④ 是互斥半。"
          + "★ v596（U-01 批）：`xlls_p5c` 补了 `forNext:true + requireSkill:\"变*\"`（原文「使**下一个变奏技能登场**的角色"
          + "冷凝伤害提升25%」）⇒ **本轴是单角色轴（只有洛瑟菈）⇒ p5c 结构性 0**（没有收件人），"
          + "所以这张卡不再承担「p5c 正半」；正半/反半改由 `rotation/洛瑟菈.xlRitualNext@c0`（双角色）与 C659 ⑤ 守。"
          + "本卡保留的价值 = 两半互斥（p5b）+「单角色轴上 p5c 恒 0」这条新事实（C515 ⑤ 同判据）。"
      },
      // ★ v596（U-01 批）：`xlls_p5c` 的正半 —— 收件人必须是「下一个**变奏**技能登场的角色」。
      //   与 `xlRitual` 同一组技能（延1 / e21 / 延1），只在延奏之后补一位**冷凝**队友的登场行：
      //   变1（正半）→ 后续 a1 仍在 15 秒窗内；18.0 秒那一击必须已过期（窗 = 2.5 + 15 = 17.5）。
      //   改前（只有 `scope:\"onfield\"`）窗是给**穿戴者自己**的 ⇒ 散华一手都吃不到、洛瑟菈自己的延1 反而挂上 id。
      {
        tag: "xlRitualNext", chains: [0], extraPanels: ["散华"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "延1" },   // ① 无【落雪】⇒ 不开窗
          { t: 1.0, chr: "洛瑟菈", skill: "e21" },   // ② 施加霜渐 ⇒ 得【落雪】
          { t: 1.6, chr: "洛瑟菈", skill: "延1" },   // ③ 有落雪时延奏 ⇒ 清落雪 + 给「下一位变奏登场者」开 15 秒窗
          { t: 2.5, chr: "散华", skill: "变1" },     // ④ 收件人登场（窗 [2.5, 17.5]）⇒ 冷凝 +25%
          { t: 3.5, chr: "散华", skill: "a1" },      // ⑤ 窗内后续命中仍吃
          { t: 18.0, chr: "散华", skill: "a1" }      // ⑥ 过期 ⇒ 不吃
        ],
        why: "U-01（v596）`xlls_p5c` 收件人正半：原文「角色施放延奏技能时，将清除【落雪】效果，使**下一个变奏技能登场**的"
          + "角色冷凝伤害提升25%，持续15秒」。④⑤ 是正半（变奏登场那一击 + 窗内后续），⑥ 是过期半，① 是「无落雪不给」。"
          + "★ 反向在 `test-engine` C659 ⑤：摘 `forNext` ⇒ 窗退回给穿戴者自己（洛瑟菈延1 那一行挂 id、散华一手不得益）；"
          + "只摘 `requireSkill` ⇒ 散华普通 a1 那一击也会白吃（正半与「普通上场不吃」两半都有人守）。"
      },
      // ★ 下面两张是上面两张的**官方 spec 同轴对照**（逐行相同、只差面板通路）——
      //   C468 ④ 要求每张 `specFrom:"echoConfig"` 卡都有「同角色 + 同链 + 同轴行」的另一档卡，
      //   否则「这条通路真的跑在另一档上」没有证据（v451 的判据，本批不放宽它）。
      //   它们同时把一条重要事实钉在卡上：**官方 spec 的暴击率已满 100%** ⇒ p5b 的 +25% 暴击
      //   在官方面板上一数字不动（critExp 恒 2.37），只体现在账本 `buffIds` 里 ⇒ D267「两半鉴别力分开证」
      //   （数字那一半只有 echoPath 面板看得见，账本那一半两张都能看）。
      {
        tag: "xlSnowOff", chains: [0],
        rows: [
          { t: 0.5, skill: "a41" },
          { t: 1.5, skill: "e21" },
          { t: 2.5, skill: "a41" },
          { t: 4.0, skill: "a01" },
          { t: 5.5, skill: "变11" },
          { t: 10.5, skill: "a41" }
        ],
        why: "`xlSnow` 的官方 spec 同轴对照（逐行相同、面板通路不同）：用来看「暴击率满 100% 时 +25% 暴击"
          + "在数字上结构性看不见」（critExp 恒 2.37、整轴与 `xlSnow` 不同只是因为面板不同）"
      },
      {
        tag: "xlRitualOff", chains: [0],
        rows: [
          { t: 0.5, skill: "延1" },
          { t: 1.0, skill: "e21" },
          { t: 1.6, skill: "延1" },
          { t: 2.6, skill: "a41" },
          { t: 20.0, skill: "a41" }
        ],
        why: "`xlRitual` 的官方 spec 同轴对照（逐行相同、面板通路不同），作用同上"
      },
      // ==========================================================================
      // ★ parallel/ls（C671）：洛瑟菈「切模态」的成对轴 —— 三扇 30 秒窗 / 2 链【酣睡的月光】/ 胶卷·变焦
      //   原文（`_scripts\_appfeng-cache\1109.json`，四处都写「洛瑟菈切换模态时…提前结束」）：
      //     延奏【蒙太奇】霜渐加深 60%/30s（skill[5]）｜固有【慢镜头】冷凝抗 -8%/30s 与 声骸技能 +25%/30s（skill[6]）｜
      //     2 链【酣睡的月光】霜渐 80% / 声骸 40%（mingzuo[1]，另加「追忆期间常驻、退出后保留 30 秒」）。
      //   判据形状（D199 的档位卡：**同一条轴、只差「切没切模态」这一维**）：
      //     `msKeep`    不切 ⇒ 三扇窗 + 2 链两条 + 胶卷 4 层全部在；
      //     `msSwitch`  切走（声骸）再切回（霜渐）⇒ 全部**不在**（切回**不复活**），只剩 1 链那扇 10 秒暴击窗；
      //     `msSame`    切到**同一个**模态 ⇒ 与 `msKeep` **逐位相同**（同模态切换不清层、不结束窗）。
      //   声骸半边另两张（`msSklKeep` / `msSklCut`）：e21 在声骸模态开的那扇 +25% 窗，切走后 `a11`（同时带
      //   普攻/声骸两种伤害类型）必须掉回去 —— 拿同一条轴把「窗在/窗没了」两态各跑一次，而不是换一条轴比。
      // ==========================================================================
      {
        tag: "msKeep", chains: [3],
        rows: [
          { t: 0.5, skill: "延1" },     // ① 蒙太奇：霜渐加深 60%/30s（窗 [0.5, 30.5]）
          { t: 1.0, skill: "e21" },     // ② 慢镜头：冷凝抗 -8%/30s（窗 [1, 31]）+ 1 链暴击窗 10s
          { t: 2.0, skill: "a21" },     // ③ 历历在目：胶卷 +4（霜渐）、c2win=1 ⇒ 2 链两条在
          { t: 3.0, skill: "a41" },     // ④ 窗内的断舍离（对照读数）
          { t: 10.0, skill: "a41" }     // ⑤ 仍在三扇窗内（10 < 30.5）⇒ 与 ④ 同档
        ],
        why: "**不切模态的正半**：三扇 30 秒窗与 2 链两条全在（`ls_yy_gndeep` / `ls_gy_res` / `ls_c2_gndeep`）。"
          + "它是 `msSwitch` / `msSame` 两条臂的基准；三张卡面板、链数、技能行完全一致。"
      },
      {
        tag: "msSwitch", chains: [3],
        rows: [
          { t: 0.5, skill: "延1" },
          { t: 1.0, skill: "e21" },
          { t: 2.0, skill: "a21" },
          { t: 3.0, skill: "a41" },
          { t: 4.0, chr: "洛瑟菈", event: "modeSwitch", mode: "声骸", note: "切声骸" },   // ④ 旧模态的窗/层到此结束
          { t: 6.0, chr: "洛瑟菈", event: "modeSwitch", mode: "霜渐", note: "切回霜渐" },   // ⑤ 切回**不复活**
          { t: 10.0, skill: "a41" }                                                        // ⑥ 与 msKeep ⑤ 同一时点
        ],
        why: "**切走再切回的负半**：按原文「洛瑟菈切换模态时，上述效果提前结束」——三扇窗被删、胶卷清零、"
          + "`c2win` 归 0（2 链两条撤窗且不再开）⇒ ⑥ 只剩 1 链的 10 秒暴击窗（不属这套条款，本来就该留）。"
          + "**切回霜渐不复活的证据** = ⑥ 与 `msKeep` ⑤ 同时点、同技能，但数字明显更小；"
          + "事件行本身不产生命中（命中数三条臂相同）。"
      },
      {
        tag: "msSame", chains: [3],
        rows: [
          { t: 0.5, skill: "延1" },
          { t: 1.0, skill: "e21" },
          { t: 2.0, skill: "a21" },
          { t: 3.0, skill: "a41" },
          { t: 4.0, chr: "洛瑟菈", event: "modeSwitch", mode: "霜渐", note: "同模态切换（没切）" },
          { t: 10.0, skill: "a41" }
        ],
        why: "**同模态切换 = 没切**：与 `msKeep` 只差第 5 行的一条事件行（切到当前模态），其余逐行相同 ⇒ "
          + "整轴累计与 `msKeep` **逐位相同**（引擎 `realSwitch` 不清层、数据规则 `if:\"evRealSwitch\"` 不撤窗）。"
          + "反向证据 = 把这条事件行改成 `mode:\"声骸\"` 就退化成 `msSwitch`（C671 ⑦ 现场改坏判红）。"
      },
      {
        tag: "msSklKeep", chains: [3], mode: "声骸", extraPanels: ["西格莉卡"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "延1" },     // 声骸模态：蒙太奇的霜渐半边**不该开**（写侧模态门）
          { t: 1.0, chr: "洛瑟菈", skill: "e21" },     // 慢镜头声骸半边：队伍声骸技能 +25%/30s（窗 [1, 31]）
          { t: 2.0, chr: "洛瑟菈", skill: "a21" },     // 历历在目：变焦 +1（每层给全队声骸技能暴伤 +10%）
          { t: 8.0, chr: "西格莉卡", skill: "a11" },   // 真·声骸伤害类型（types=["声骸"]）⇒ 三件都看得见
          { t: 10.0, chr: "西格莉卡", skill: "a11" }   // 仍在窗内（10 < 31）
        ],
        why: "**声骸边的正半**：`ls_gy_skl`（+25%）/`ls_c2_skl`（+40%）/`ls_jiao_cdm`（每层变焦）三件全开在声骸模态 ⇒ "
          + "西格莉卡两击都吃。为什么收件人必须是队友：洛瑟菈自己的 `a11`/`a21`/`a41` 在声骸模态由 `DATA_MODS` 动态改为**声骸**伤害类型，"
          + "但蒙太奇这条是 `forNext`（下一位登场角色）⇒ 单角色轴结构性看不见；"
          + "而这两条本来就是**队伍**级条目（原文「队伍中的角色声骸技能伤害加成」），队友吃才是正解。"
          + "与 `msSklCut` 只差两条「切走再切回」的事件行。"
      },
      {
        tag: "msSklCut", chains: [3], mode: "声骸", extraPanels: ["西格莉卡"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "延1" },
          { t: 1.0, chr: "洛瑟菈", skill: "e21" },     // 开那扇声骸技能 +25%/30s（窗 [1, 31]）
          { t: 2.0, chr: "洛瑟菈", skill: "a21" },     // 变焦 +1
          { t: 4.0, chr: "洛瑟菈", event: "modeSwitch", mode: "霜渐", note: "切霜渐 ⇒ 删窗 + 清变焦 + c2win=0" },
          { t: 6.0, chr: "洛瑟菈", event: "modeSwitch", mode: "声骸", note: "切回声骸（**不复活**）" },
          { t: 8.0, chr: "西格莉卡", skill: "a11" },   // 与 `msSklKeep` 同一模态、同一技能，只差窗还在不在
          { t: 10.0, chr: "西格莉卡", skill: "a11" }
        ],
        why: "**声骸边的负半**：切到霜渐当拍删掉 `ls_gy_skl`、清空变焦、`c2win` 归 0（`ls_c2_skl` 门关），"
          + "切回声骸**不复活**（要重新施放追光 e21）⇒ 8.0 / 10.0 两击掉回无窗水平。"
          + "两臂都在声骸模态收尾 ⇒ 干净成对（排除「难度类型随模态变」的混淆）。"
      },
      // ==========================================================================
      // ★ parallel/ls2（C673）：三组成对轴 —— ①追忆/保留 30 秒边界 ②蒙太奇声骸半边 14 秒边界
      //   ③ a11/a21/a41 的伤害类型随模态变（声骸 ↔ 霜渐，同一条轴只差 mode）
      //   口径：每组两张**只差一个维度**（D199 档位卡），数字差必须全部来自那一维。
      // ==========================================================================
      {
        tag: "lsC2Hold", chains: [3], extraPanels: ["绯雪"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "a21" },   // 进入追忆（2 链两条存在）
          { t: 1.0, chr: "洛瑟菈", skill: "a41" },   // 退出追忆 ⇒ 保留期 [1, 31]
          { t: 10.0, chr: "绯雪", skill: "r01" },    // 保留期内：2 链霜渐 +80% 在
          { t: 30.9, chr: "绯雪", skill: "r01" }     // 仍在保留期内（30.9 ≤ 31）
        ],
        why: "**追忆/保留期的正半**：a21 进追忆 → a41 退出 ⇒ 原文「退出追忆状态后，上述效果保留30秒」" +
          "⇒ 30.9 秒那一发仍吃 2 链霜渐 +80%（`c2eff.buff[].if` 的 `t <= res.keepAt`）。" +
          "与 `lsC2Exp` 逐行相同、只差末击时刻（31.1 > 31）⇒ 干净成对。"
      },
      {
        tag: "lsC2Exp", chains: [3], extraPanels: ["绯雪"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "a21" },
          { t: 1.0, chr: "洛瑟菈", skill: "a41" },
          { t: 10.0, chr: "绯雪", skill: "r01" },
          { t: 31.1, chr: "绯雪", skill: "r01" }     // 保留期已过（31.1 > 31）⇒ 2 链两条不在
        ],
        why: "**追忆/保留期的负半**：同一串行、末击挪到 31.1（超过 a41+30）⇒ 霜渐那一发的效应伤害掉回无窗水平" +
          "（末击比值 = 1.8/1.0）。它是「保留 30 秒」这条原文的**边界卡**；C673 ③ 另有 31.0/31.0001 的逐位断言。"
      },
      {
        tag: "lsMsWin", chains: [0], mode: "声骸", extraPanels: ["西格莉卡"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "延1" },       // 蒙太奇·声骸半边：下一个登场角色声骸技能加深 50%/14s（窗 [0.5, 14.5]）
          { t: 10.0, chr: "西格莉卡", skill: "a11" },    // 收件人在窗内（10 ≤ 14.5）⇒ 吃 +50% 技能加深
          { t: 14.4, chr: "西格莉卡", skill: "a11" }     // 仍在窗内（14.4 ≤ 14.5）
        ],
        why: "**蒙太奇声骸半边 · 正半**：原文「处于共鸣模态·声骸时，下一个登场角色声骸技能伤害加深50%，持续14秒」；" +
          "收件人 = `forNext` 的下一位登场者（西格莉卡），与 `lsMsExp` 只差末击时刻。"
      },
      {
        tag: "lsMsExp", chains: [0], mode: "声骸", extraPanels: ["西格莉卡"],
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "延1" },
          { t: 10.0, chr: "西格莉卡", skill: "a11" },
          { t: 15.0, chr: "西格莉卡", skill: "a11" }     // 窗已过（15 > 14.5）⇒ 不吃
        ],
        why: "**蒙太奇声骸半边 · 负半**：末击挪到 15.0（超过 延1+14）⇒ 声骸技能加深不在（`dur` 到期由 `stackStep` 同拍删窗）。" +
          "「切人提前结束」与「洛瑟菈切模态提前结束」两半由 C673 ④（`offOnLeave:\"afterEnter\"` / `modeWin`）与 `msSklCut` 守。"
      },
      {
        tag: "lsTypeSh", chains: [3], mode: "声骸",
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "a21" },      // 追忆（声骸半边 +40% 生效）
          { t: 0.6, chr: "洛瑟菈", skill: "e21" },      // 慢镜头声骸半边 +25%/30s
          { t: 1.0, chr: "洛瑟菈", skill: "延1" },      // 蒙太奇声骸半边 +50%/14s（收件人 = 她自己留下也没关系，`team` 覆盖面）
          { t: 2.0, chr: "洛瑟菈", skill: "a11" },      // 遗忘：声骸模态 ⇒ 伤害类型 = 声骸 ⇒ 三件都吃
          { t: 3.0, chr: "洛瑟菈", skill: "a41" }       // 断舍离：同上
        ],
        why: "**a11/a21/a41 动态伤害类型 · 声骸这一档**：原文三处「·处于共鸣模态·声骸时，此次伤害为**声骸技能伤害**」" +
          "⇒ `DATA_MODS` 的 `when:{skills:[\"a11\",\"a21\",\"a41\"], mode:\"声骸\"}` 把 `types` 改成 [\"声骸\"]，" +
          "后续命中因此吃到 2 链 +40% / 慢镜头 +25% / 蒙太奇 +50%（首行 a21 类型已变，但窗口尚未建立，伤害不变）。" +
          "与 `lsTypeSj` 逐行相同、只差模态。"
      },
      {
        tag: "lsTypeSj", chains: [3], mode: "霜渐",
        rows: [
          { t: 0.5, chr: "洛瑟菈", skill: "a21" },
          { t: 0.6, chr: "洛瑟菈", skill: "e21" },
          { t: 1.0, chr: "洛瑟菈", skill: "延1" },
          { t: 2.0, chr: "洛瑟菈", skill: "a11" },
          { t: 3.0, chr: "洛瑟菈", skill: "a41" }
        ],
        why: "**a11/a21/a41 动态伤害类型 · 霜渐这一档**：同一条轴上换成霜渐模态 ⇒ 三击的伤害类型仍是数据里的「普攻」" +
          "（`DATA_MODS` 的 `mode:\"声骸\"` 门不成立），声骸三件一条都不吃；同时 2 链/慢镜头/蒙太奇的三条**霜渐**半边换成在。" +
          "两卡对照 = 「类型随模态变」这件事在数字上有落点。"
      },
      // ==========================================================================
      // ★ parallel/evcov2（C678）：60.4 秒 modeSwitch 真实长轴 —— 与 migrate-fingerprint 共用行表。
      //   每轮霜渐开窗 → 切声骸清窗/清层 → 声骸重新开窗 → 切回霜渐；六轮覆盖两个方向与切回不复活。
      //   事件行零命中；事件旁路账的 cleared/windows 与后续命中 buffIds/伤害必须一起改变。
      // ==========================================================================
      {
        tag: MODE_SWITCH_COVERAGE_AXIS_ID, chains: [3],
        rows: buildModeSwitchCoverageRows(),
        why: "**60.4 秒洛瑟菈 modeSwitch 覆盖长轴**：六轮「霜渐开蒙太奇/慢镜头/2 链窗 → 切声骸 → 声骸重新开窗 → 切回霜渐」。"
          + "每条 modeSwitch 都是真实事件行、零命中；切走当拍清胶卷/变焦与旧模态窗，切回不复活。"
          + "本卡与 migrate-fingerprint 的 `lsModeLong` 段共用同一份行表，事件行和窗口清理旁路账都进指纹。"
      },
      // ==========================================================================
      // ★ v482（112 号 J-37）：p5b 的「**延长 4 秒 × 至多 6 次 × 0.5 秒 ICD**」补建模 —— 四张成对轴。
      //   原文（`data\声骸-套装.js:17`，库街区 WIKI 合鸣 1219）：「该效果持续期间角色造成共鸣解放伤害时，
      //   将**延长4秒**的持续时间，每0.5秒可触发1次，每次清除【落雪】后该效果至多触发**6次**。」
      //   ⇒ 窗口 = 基础 6 秒 + 6×4 = **30 秒**上限；`a41`（castTypes=共鸣解放）是唯一的延长触发技能。
      //   四张卡各钉一条判据，全部走 `echoPath` 面板（暴击率未满 100% ⇒ 「+25% 暴击」在数字上看得见）：
      //     `xlExtSelf`  开窗那一击**不自延长**（否则 6 秒立刻变 10 秒）
      //     `xlExtChain` 后续命中逐次 +4（6→10→14）
      //     `xlExtMax`   第 7 次不再延长（额度 6 次，上限 30 秒）
      //     `xlExtIcd`   0.4 秒内的第二击不延长、恰好 0.5 秒的那一击延长（判据 `(t-last) < icd`，**0 容差**）
      //   ⚠ 每张卡都自带「该吃 / 不该吃」两半（D199 的档位卡形状：同一条轴、只差状态/时点这一维）。
      // ==========================================================================
      {
        tag: "xlExtSelf", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "e21" },     // 得【落雪】
          { t: 1.5, skill: "a41" },     // 开窗：6 秒 ⇒ [1.5, 7.5]（**不自延长**，否则就是 11.5）
          { t: 7.4, skill: "a01" },     // 窗内（< 7.5）⇒ 有 p5b
          { t: 7.6, skill: "a41" }      // 窗外（> 7.5）且落雪已被清 ⇒ **无** p5b；若开窗那一击自延长过，这击会吃到
        ],
        why: "J-37 ①「**开窗那一击不自延长**」：`ext.noSelf`（原文「该效果**持续期间**…时，将延长4秒」）。"
          + "7.4 / 7.6 两格夹住 6 秒的真实边界（1.5+6=7.5）；反向证据 = 摘掉 `noSelf` 后 7.6 那击立刻吃到"
          + "（v482 报告 §5 R2，整轴 31,859→…）。"
      },
      {
        tag: "xlExtChain", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "e21" },     // 得【落雪】
          { t: 1.5, skill: "a41" },     // 开窗 ⇒ 7.5
          { t: 2.5, skill: "a41" },     // +4 ⇒ 11.5
          { t: 3.5, skill: "a41" },     // +4 ⇒ 15.5
          { t: 12.0, skill: "a01" },    // 窗内（< 15.5）⇒ 有 p5b；只延长一次（11.5）时这击就掉了
          { t: 16.0, skill: "a01" }     // 窗外（> 15.5）⇒ 无 p5b
        ],
        why: "J-37 ②「**后续命中延长 6→10→14**」：两次 `a41` 各 +4 ⇒ 边界 15.5；12.0 吃到、16.0 不吃。"
          + "对照 `xlExtSelf`（同样两条 `a01` 探针在 7.4/7.6）可看出「延长」到底来自哪一次命中。"
      },
      {
        tag: "xlExtMax", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "e21" },     // 得【落雪】
          { t: 1.5, skill: "a41" },     // 开窗 ⇒ 7.5（不自延长）
          { t: 2.5, skill: "a41" },     // 1 ⇒ 11.5
          { t: 3.5, skill: "a41" },     // 2 ⇒ 15.5
          { t: 4.5, skill: "a41" },     // 3 ⇒ 19.5
          { t: 5.5, skill: "a41" },     // 4 ⇒ 23.5
          { t: 6.5, skill: "a41" },     // 5 ⇒ 27.5
          { t: 7.5, skill: "a41" },     // 6 ⇒ 31.5（额度用满）
          { t: 20.0, skill: "a41" },    // 窗内但额度已满 ⇒ **不再延长**（不是 35.5）
          { t: 32.0, skill: "a01" }     // 31.5 之后 ⇒ 无 p5b（第 7 次若也延长，这击会吃到）
        ],
        why: "J-37 ③「**至多 6 次**」：6 次延长 ⇒ 上限 6+24=30 秒（边界 31.5）；20.0 那击在窗内、额度已满 ⇒ "
          + "窗口不动；32.0 因此不吃。反向证据 = 摘掉 `max` 后 20.0 会把它顶到 35.5、32.0 立刻吃到（v482 §5）。"
      },
      {
        tag: "xlExtIcd", chains: [0], echoPath: true,
        rows: [
          { t: 0.5, skill: "e21" },     // 得【落雪】
          { t: 1.5, skill: "a41" },     // 开窗 ⇒ 7.5（不自延长）
          { t: 2.0, skill: "a41" },     // 延长① ⇒ 11.5（`extLast` = 2.0）
          { t: 2.4, skill: "a41" },     // 距 2.0 只 0.4 秒 ⇒ **被 0.5 秒 ICD 挡住**（不延长）
          { t: 2.5, skill: "a41" },     // 距 2.0 恰好 0.5 秒 ⇒ 允许 ⇒ 15.5（判据 `(t-last) < icd`，**0 容差**）
          { t: 14.0, skill: "a01" },    // 窗内（< 15.5）⇒ 有 p5b
          { t: 17.0, skill: "a01" }     // 15.5 之外 ⇒ 无 p5b；**若无 ICD**（2.4 也延长）边界会是 19.5，这击会吃到
        ],
        why: "J-37 ④「**每0.5秒可触发1次**」：2.4 被挡、2.5 放行；17.0 是判别格（有 ICD ⇒ 15.5 之外不吃；"
          + "无 ICD ⇒ 19.5 之内照吃）。2.5−2.0 恰好 0.5 用的是引擎既有 `(t - last) < icd` 判据、不加 epsilon。"
      },
      // ★ 上面四张的**官方 spec 同轴对照**（逐行相同、只差面板通路）—— C468 ④ 要求每张
      //   `specFrom:"echoConfig"` 卡都有「同角色 + 同链 + 同轴行」的另一档卡，否则「真跑在另一档上」没有证据。
      //   同时它们把「官方 spec 暴击率已满 100% ⇒ +25% 暴击在数字上看不见」这件事一起钉住（D267 两半分开证）：
      //   延长只改窗口、不改面板 ⇒ 这一档只体现在账本 `buffIds` 上。
      {
        tag: "xlExtSelfOff", chains: [0],
        rows: [
          { t: 0.5, skill: "e21" }, { t: 1.5, skill: "a41" }, { t: 7.4, skill: "a01" }, { t: 7.6, skill: "a41" }
        ],
        why: "`xlExtSelf` 的官方 spec 同轴对照（逐行相同、面板通路不同）：账本那一半照样看得见，数字那一半看不见（暴击封顶）"
      },
      {
        tag: "xlExtChainOff", chains: [0],
        rows: [
          { t: 0.5, skill: "e21" }, { t: 1.5, skill: "a41" }, { t: 2.5, skill: "a41" },
          { t: 3.5, skill: "a41" }, { t: 12.0, skill: "a01" }, { t: 16.0, skill: "a01" }
        ],
        why: "`xlExtChain` 的官方 spec 同轴对照（逐行相同、面板通路不同）"
      },
      {
        tag: "xlExtMaxOff", chains: [0],
        rows: [
          { t: 0.5, skill: "e21" }, { t: 1.5, skill: "a41" }, { t: 2.5, skill: "a41" }, { t: 3.5, skill: "a41" },
          { t: 4.5, skill: "a41" }, { t: 5.5, skill: "a41" }, { t: 6.5, skill: "a41" }, { t: 7.5, skill: "a41" },
          { t: 20.0, skill: "a41" }, { t: 32.0, skill: "a01" }
        ],
        why: "`xlExtMax` 的官方 spec 同轴对照（逐行相同、面板通路不同）"
      },
      {
        tag: "xlExtIcdOff", chains: [0],
        rows: [
          { t: 0.5, skill: "e21" }, { t: 1.5, skill: "a41" }, { t: 2.0, skill: "a41" }, { t: 2.4, skill: "a41" },
          { t: 2.5, skill: "a41" }, { t: 14.0, skill: "a01" }, { t: 17.0, skill: "a01" }
        ],
        why: "`xlExtIcd` 的官方 spec 同轴对照（逐行相同、面板通路不同）"
      }
    ]
  },
  "琳奈": {
    mode: "震谐",
    why: "模态显式定档（震谐/集谐）：本批 4 张单技能卡两档同值（v444 p14 实测），写死不改变数字，只把「锁的是哪一档」写清",
    // ★ dmg-linna-c3-mofei-card：C3【预调色】时间门的成对输出轴。
    //   高流光臂从 0 起按 1 秒/层积累，e11 吃当时层数并清空；低流光臂从显式 5 层起按 0.5 秒/层衰减，
    //   e11 同样吃当时层数并清空。两臂共同守「唯一读者是 e11、轴行 yd 只是起始量、旧 manual 满层入口已退役」。
    rotationExtra: [{
      chains: [3], tag: "c3PrecolorGain",
      rows: [
        { t: 0.0, skill: "a01", lg: 120 },
        { t: 1.0, skill: "a01" },
        { t: 2.0, skill: "a01" },
        { t: 3.0, skill: "e11" },
        { t: 3.5, skill: "a01" },
      ],
      why: "C3 高流光臂：起手【流光】120、预调色 0；a01@0 初始化战斗高流光分支，@1/@2 各 +1 层，e11@3 吃 2 层（增伤区 +110%）后清空，@3.5 未满 1 秒不再获得。"
        + "若旧 manual 顶 25 层或静态 ch__3_elem_3 恢复，本卡会直接判红。",
    }, {
      chains: [3], tag: "c3PrecolorLoss",
      rows: [
        { t: 0.0, skill: "a01", lg: 119, yd: 5 },
        { t: 0.5, skill: "a01" },
        { t: 1.0, skill: "a01" },
        { t: 1.2, skill: "e11" },
        { t: 1.3, skill: "a01" },
      ],
      why: "C3 低流光对照臂：起手【流光】119、预调色显式 5；战斗低流光每 0.5 秒 −1，@0.5/@1.0 后剩 3 层，e11@1.2 吃 3 层（增伤区 +165%）后清空。"
        + "与高流光臂同链同面板，只改流光/起始层数与观测时刻，差值只能来自 C3 时间门。",
    }],
  },
  "秧秧·玄翎": {
    // ★ v453（M1·机制真缺口 ①）：C1【禾雀随风初绽】的落点必须单独出一条轴。
    //   原文（1610.json mingzuo[0]）：「施放共鸣技能·剑式流转·苍、共鸣技能·剑式流转·羽时，召唤玄翎之影·抗坠，
    //   造成秧秧·玄翎攻击 337.98% 的湮灭伤害，此次伤害为重击伤害。」
    //   为什么机器派生选不到 e01：派生只取「7 种伤害类型各一条倍率最高」，她的 7 类里
    //   普攻=e12(523%)、重击=z51(1988.1%)、变奏=变1(116.59%) 已经把名额占掉，
    //   而 e01（共鸣技能 116.6%）只是**同类型里倍率较低**的另一条 → 永远选不到。
    //   ★ 为什么用 `rotationExtra` 而不是 `cases`：C1 的伤害是 `DATA_STATES` 的 **append 规则**产出的，
    //     只在 `runSimulation` 里触发；单技能卡走的是「一键一算」的通路，实测
    //     `case/秧秧·玄翎/e01` 在链 0/1 **同值 2,864.982**（看不见 337.98% 的玄翎之影）→ 单据卡表达不了这一格。
    //     输出轴会真的跑 `runSimulation`，所以用「两条轴的 c0 / c1 对照」来钉。
    echoPath: true,
    rotationExtra: [{
      tag: "c1",
      chains: [0, 1],
      rows: [{ t: 0.5, skill: "e01" }, { t: 1.5, skill: "e11" }, { t: 2.5, skill: "变1" }],
      why: "「C1 链数门」—— C1 的玄翎之影（337.98%）是 append 规则，只有 runSimulation 里才会追加；"
        + "链 0 不该有（实测 2 行 e01/e11 直伤 1,049.347）、链 1 起每次施放多一条 z52（整轴 7,056.080）。"
        + "这条轴存在的唯一目的就是让「0 链白不白吃 C1」在卡网上看得见"
    }, {
      // ★ v590（112 号 P1-2）：z51「附加【虚湮效应】至上限」的**本击触发**（套装 p3）＋【恒守之誓】读**附加前**层数
      //   与下一张 `z51none` **逐行相同**，唯一差别是套装（mlhy ↔ none）⇒ 差值只能来自命理崩毁之弦 p3。
      tag: "z51pre",
      chains: [0],
      setOverride: { "秧秧·玄翎": "mlhy" },
      rows: [{ t: 0.5, skill: "a04" }, { t: 1.0, skill: "a04" }, { t: 2.0, skill: "z51" }],
      why: "「z51 至上限那一拍」—— 两条前置 a04 各附加 1 层（目标 2 层），z51 把目标补到上限 3 层。"
        + "本卡钉的是【恒守之誓】的读层时刻：z51 那一行 `deepMult` 必须是**附加前**的 2 层（1.2；若读成补满后的 3 层会是 1.3，"
        + "整轴当场从 225,998 掉/涨到别的值）；a04 两行的 mlhy 窗与 z51 那一拍的**刷新**也一并留在账本里。"
        + "⚠「套装 p3 在**首次**附加那一拍就吃到」由 `rotation/秧秧·玄翎@c0.echoPath`（z51 单发、SET_BY_ELEM 给 mlhy）守 —— "
        + "本卡里 a04 已先把窗打开，z51 只负责刷新，所以本卡对那一格**没有**鉴别力",
    }, {
      tag: "z51none",
      chains: [0],
      setOverride: { "秧秧·玄翎": "none" },
      rows: [{ t: 0.5, skill: "a04" }, { t: 1.0, skill: "a04" }, { t: 2.0, skill: "z51" }],
      why: "对照组（v590）：行与 `z51pre` 逐行相同、把套装换成 `none`（无套装 ⇒ 真·完整惰性）⇒ "
        + "z51 那一行**一条 mlhy_p3 都不该有**；与 z51pre 的比值就是套装 p3 的收益（攻+20% 与 解放加深+30% 的合成）"
    }, {
      // ★ J-71：有限血多怪卡。A 的血量由同面板单发实测校准到「两次 a04 不死、z51 必死」：
      //   floor((2×10127.57985362555 + 131222.17560773334)/2) = 75738。
      //   B 用 1e9 有限血保证一直是活怪；两臂都是有限血两怪，唯一差别是 A 是否在 z51 被击败。
      tag: "multiKill",
      chains: [0],
      setOverride: { "秧秧·玄翎": "mlhy" },
      monsters: [{ hp: 75738, name: "A" }, { hp: 1000000000, name: "B" }],
      monMode: 0,
      rows: [{ t: 0.5, skill: "a04" }, { t: 1.5, skill: "a04" },
             { t: 2.5, skill: "z51" }, { t: 3.5, skill: "a04" }],
      why: "J-71 有限血多怪·转火臂：A=75738（同面板校准，两次 a04 后仍活、z51 单发击杀）→ B=1e9。"
        + "z51 后必须记录 1 次 kill、1 次 switch、1 次 clear；B 的 a04 因目标层数已清而回到单层伤害。"
        + "mlhy 本击窗与羽誓层数仍走生产规则；expect.mon 同时守队列、击杀、转火和清层。"
    }, {
      tag: "multiNoKill",
      chains: [0],
      setOverride: { "秧秧·玄翎": "mlhy" },
      monsters: [{ hp: 1000000000, name: "A" }, { hp: 1000000000, name: "B" }],
      monMode: 0,
      rows: [{ t: 0.5, skill: "a04" }, { t: 1.5, skill: "a04" },
             { t: 2.5, skill: "z51" }, { t: 3.5, skill: "a04" }],
      why: "J-71 有限血多怪·不转火对照：与 multiKill 逐行相同，只把 A 提到 1e9（z51 不打死）。"
        + "必须 0 kill / 0 switch / 0 clear；最后一发 a04 仍打在已补满的 A 上，stateSnap=3。"
        + "与 multiKill 成对，差值只能来自转火清层，不是套装或链号。"
    }, {
      // ============================================================
      //  ★ parallel/yytake（C693）：**「取走 1 层虚湮」的成对轴**（`yyTakeOn` ↔ `yyTakeOff`）
      // ------------------------------------------------------------
      //  为什么要专门出卡（D40 尾句 / D205）：「秧秧·玄翎 e01/e11 命中消耗 1 层虚湮」这条机制
      //  在**既有卡网里一行都看不见** —— 4 张官方秧秧轴（`@c0/c1/c3/c6`，行 = e12/z51/变1）与
      //  2 张 c1 轴（行 = e01/e11/变1）里，e01/e11 **全部早于任何一次虚湮附加** ⇒ 命中那一刻 0 层、
      //  `take` 结构性 no-op（这也是本批 `baseline-run` 1235/1235 漂移 0 的原因，不是漏跑）。
      //  这两张卡把「消耗真的发生」钉在卡网上，牙齿有两层：
      //    ① 摘掉数据侧那条 `take` 规则 ⇒ 没有消耗 ⇒ 穗穗【山河水境】第三圆点（C691）不触发
      //       ⇒ `yyTakeOn` 掉到 `yyTakeOff` 的读数（本批 lane 实测：e01 265.2654 → 310.3594、a01 145.9089 → 170.7128）；
      //    ② 两臂**逐行相同**、只差轴级输入 `ssVoidPen`（1 = 按原文接入 / 0 = 旧口径「不建模」）
      //       ⇒ 差值只可能来自「消耗 → 湮灭穿透」这一条链，不会与配装/链号/时刻混淆。
      // ============================================================
      tag: "yyTakeOn",
      chains: [0],
      extraPanels: ["穗穗"],
      axisIn: { ssVoidPen: 1 },
      rows: [
        { t: 0.0, chr: "穗穗", skill: "r1" },              // 展开【山河水境】30 秒（C691 的场地门）
        { t: 1.0, chr: "秧秧·玄翎", skill: "a04" },        // 附加 1 层虚湮
        { t: 2.0, chr: "秧秧·玄翎", skill: "a04" },        // 2 层
        { t: 3.0, chr: "秧秧·玄翎", skill: "a04" },        // 3 层（基础上限）
        { t: 4.0, chr: "秧秧·玄翎", skill: "e01" },        // 命中取走 1 层 ⇒ 2 层；同时触发 C691（自己吃）
        { t: 5.0, chr: "秧秧·玄翎", skill: "a01" }         // 观测行：后续命中继续吃 6% 防御 + 12% 抗性
      ],
      why: "「消耗 1 层虚湮」的正向臂：a04×3 把目标堆到 3 层 → e01 命中取走 1 层（剩 2 层）⇒ 【山河水境】第三圆点"
        + "「消耗【虚湮效应】层数后，湮灭伤害无视 6% 防御 + 12% 湮灭抗性 30 秒」在 e01 这一拍**本击就吃**、"
        + "并延续到 a01@5。与 `yyTakeOff` 逐行相同、只差 `ssVoidPen` ⇒ 差值只来自这条链。"
    }, {
      tag: "yyTakeOff",
      chains: [0],
      extraPanels: ["穗穗"],
      axisIn: { ssVoidPen: 0 },
      rows: [
        { t: 0.0, chr: "穗穗", skill: "r1" },
        { t: 1.0, chr: "秧秧·玄翎", skill: "a04" },
        { t: 2.0, chr: "秧秧·玄翎", skill: "a04" },
        { t: 3.0, chr: "秧秧·玄翎", skill: "a04" },
        { t: 4.0, chr: "秧秧·玄翎", skill: "e01" },
        { t: 5.0, chr: "秧秧·玄翎", skill: "a01" }
      ],
      why: "`yyTakeOn` 的对照半边（逐行对齐、**只差 `ssVoidPen=0`** = v692 之前「不建模」的口径）"
        + " ⇒ 消耗照样发生（层数 3→2，逐行 `defF` 与吃臂逐位相同），但**一条 `ss_shanhe_voidpen_*` 都不许出现** ⇒"
        + " e01/a01 两行回到「只吃虚湮减防」的绝对值。判据的牙齿在反面：把数据侧那条 `take` 规则摘掉，"
        + "`yyTakeOn` 会掉到本卡的读数（= 消耗没发生）。"
    }, {
      // ============================================================
      //  ★ dmg-r5-guanzhu-card（2026-12-12）：C2【贯珠】输出轴（**append 只能由 runSimulation 产出**）
      // ------------------------------------------------------------
      //  原文（`_scripts\_appfeng-cache\1610.json` mingzuo[1]【戛剑棹歌而远】C2 段，逐字）：
      //    「…触发一次以下效果：·获得贯珠，上限1层，施放普攻·苍剑式、普攻·羽剑式时，召唤玄翎之影·贯珠攻击目标，
      //      造成秧秧·玄翎攻击337.98%的湮灭伤害，此次伤害为重击伤害。召唤玄翎之影·贯珠后移除贯珠。…」
      //  为什么必须出**输出轴卡**（113 §4 末句）：C2 的伤害是 `DATA_STATES` 的 `append` 规则产出的，
      //    只在 `runSimulation` 里追加；单技能卡走「一键一算」通路 ⇒ `case/秧秧·玄翎/a01` 看不见它
      //    （与 C1【抗坠】同一格，见本块上方 v453 的注释）。
      //  轴设计（一条轴里自带对照，两半边都要能红）：
      //    · a01 @0.5 —— 进战那一拍（`on:"enter"` 规则）已经给了 1 层贯珠 ⇒ 本行 = a01 主体 + z52 追加；
      //    · a04 @1.5 —— 贯珠已被上一行「召唤后移除」⇒ 本行**只有主体**（对照：不动 take 就出双发）；
      //    · revive @2.5 —— 恢复意识 ⇒ 再得 1 层（同一条 C2 规则的第二个入口，顺带 +2 苍翎 / 重置绝息·流岚 ICD）；
      //    · a11 @3.5 —— 羽剑式那一家（`when.skills` 的另一半）⇒ 再追加一发 z52。
      //  ⚠ 鉴别力缺口（如实登记）：本卡在 @c3 上，**对 `chainMin:2` 这道链门没有鉴别力**（门本来就满足）——
      //    0 链那半边由 `test-engine C818` 的「摘 enter ⇒ 0 层 ⇒ 1 击（不追加）」反向臂守，本卡只守「C2 条款成立时真的追加、且只追加一次」。
      //  ★ 为什么是 **@c3** 而不是 @c2：C247「轴卡链号口径」规定 extra 机制卡只准 0/1/3/4/6（主卡 0/1/3/6）——
      //    C2 条款在 3 链同样成立（`chainMin:2`），而 2 链不在卡网口径里。改用 3 链是**服从卡网口径**，
      //    不是把机制挪链；C3「额外附加 1 层虚湮」的副作用只在 `buffIds`（`yy_c3_deep`）与目标层数上可见，不碰贯珠那条规则。
      tag: "guanzhu",
      chains: [3],
      rows: [
        { t: 0.5, skill: "a01" },           // 苍剑式：主体 + 【贯珠】追加
        { t: 1.5, skill: "a04" },           // 苍剑式：贯珠已被移除 ⇒ 只有主体
        { t: 2.5, event: "revive" },        // 恢复意识 ⇒ 再得 1 层贯珠（同一条规则的第二个入口）
        { t: 3.5, skill: "a11" }            // 羽剑式：主体 + 【贯珠】追加
      ],
      why: "C2【贯珠】的正向臂（dmg-r5-guanzhu-card）：`append` 规则只在 runSimulation 里产出 ⇒ 必须用输出轴守。"
        + "a01@0.5 与 a11@3.5 各追加一条 z52（337.98% / 重击），a04@1.5 因「召唤后移除贯珠」**只有主体** ⇒ "
        + "同一张卡里既有追加行、也有对照行；摘掉数据侧那条 `if: res.贯珠 > 0` / `take` ⇒ a04 那一行会多出第三发，"
        + "整轴 +1 命中；摘掉 `append` ⇒ 追加两发消失、整轴 −2 命中。"
        + "轴落在 **3 链**（C247：extra 卡只准 0/1/3/4/6；C2 条款 `chainMin:2` 在 3 链成立）——"
        + "⚠ 本卡对 `chainMin:2` 链门无鉴别力，0 链那半边由 C818 的摘 enter 臂守"
    }],
    why: "覆盖「配装通路」（SET_BY_ELEM：湮灭→mlhy）—— 额外出一张配装通路轴，让卡看得见那条通路的账本变化；" +
      "并补一条 e01→e11 的 C1 链数门轴（链 0 / 链 1 对照）"
  },
  // ------------------------------------------------------------
  // ★ v452（E2）第二小批：莫宁 / 爱弥斯 / 陆·赫斯 / 西格莉卡 / 炽霞
  //   共同点：机器能派生卡型，但**「这张卡锁的是哪一档」必须人定**（v444 §2.5 第 5 条）——
  //   本批 5 人各有一个「自动口径摸不到的档」，逐条写在这里而不是塞进卡里的备注。
  // ------------------------------------------------------------
  "莫宁": {
    // 派生层会因为「0/3/6 链都算不出正伤害」跳过 z21/z11（顺延到 z01 37%）——
    // 这是 v451 就有的口径（0 伤害技能自动跳过），但**不能就此把这两个技能从覆盖里删掉**：
    cases: ["z11", "z21"],
    // ★ B0（2026-12-11 · W-22 / W-01=A）：`zeroCases: ["z21"]` 已移除 —— 拆掉 `block` 之后，
    //   z21 单行**不再归 0**（资源不足只记账 + 保留可得性诊断）⇒ `case/莫宁/z21` 现在有真实伤害，
    //   不再需要 `expectZero`（卡上的 `zeroWhy` 同步删除）。
    // ★ B0 集成登记（2026-12-11 · Lane C 必修 #19，**显式声明卡面迁移与归因**）：
    //   1) 拆 `block` 的直接后果是派生层把 **5 张莫宁轴**（`rotation/莫宁@c0/c1/c3/c6` + `echoPath@c0`）
    //      的「重击」行从 `z11`（143.16%，旧卡带 `pre:100` 的 seed）换成 **`z21`**（258.46%）——
    //      挑选规则没变（`picked` 按倍率降序取第一条「0/3/6 链都 > 0」的重击）：改前 z21 被 block 归 0 ⇒ 顺延到 z11，
    //      现在 z21 能算出正伤害且倍率更高 ⇒ 它被选中。**这是数据语义改正的必然后果，不是卡面偷换。**
    //   2) 卡面 Δ = **+1,787**，必须拆成两笔（Lane C 要求逐笔可归因）：
    //      · **解挡 +4,007.305** = z21 那一行从「被 block 归 0」变成「按释放结算 258.46%」；
    //      · **换行 −2,220** = 旧卡那行 z11（带 `pre:100` 的 seed，本来就 > 0）不再出现在轴里。
    //      ⇒ `+4,007.305 − 2,220 = +1,787`（三档链逐张复现；把 block 装回去则 −4,007 ⇒ 24,418 = 纯基底）。
    //   3) **z11 的覆盖不退场**：`C469` 仍用 `SEED_CASES` 守「z11 seed 前/后 = 2219.631」（断言级），
    //      `cases: ["z11","z21"]` 两张单技能卡也都在；缺口只有「整轴里的 z11 位」这一格，如实登记。
    echoPath: true,
    // ★ v452：注入卡的「基质技能」默认取 cases 里倍率最高那条（这里 = r11 522.33%），但 r11 = 临界协议，
    //   两条静态条目 `mo_crit_proto` / `mo_cdm_proto` 带 `erConv`（共鸣效率 → 暴击/爆伤，上限 80/160）——
    //   实测 r11 的 critExp = 1.761958 而空面板公式只认 1.025 → `unit/莫宁/r11/crit+0.1` 与 `cdm+0.2`
    //   两张卡必然判红（比值 1.089128 / 1.055075 ≠ 公式 1.048780 / 1.009756）。换成 e21（298.22%）后
    //   实测两张卡逐位吻合（1.048780488 / 1.009756098）。**不是放过它**：r11 的 erConv 由
    //   `rotation/莫宁@c0~c6` 的整轴数字钉住（r11 就在那条轴里）。
    unitSkill: "e21",
    // ★ B0（W-22）：`zeroWhy` 整块删除 —— 没有 expectZero 卡了（z21 单行现在按释放结算）
    note: "★ B0（W-22/W-01=A）：重击不再被挡 —— z21（258.46%）单行直接结算（资源不足只记账、保留可得性诊断），"
      + "z11（位势转换 143.16%）靠 seed 前置列 100 打开广域（`SEED_CASES`），两者都由人工补回、不进输出轴；"
      + "注入卡基质换成 e21（r11 带 erConv 共鸣效率→双爆，双爆注入的公式推导对不上，实测 critExp 1.761958 vs 空面板 1.025）",
    rotationExtra: [{
      tag: "defFlat0",
      chains: [0],
      echo: moDefFlatEcho(false),
      rows: [{ t: 0.5, skill: "a01" }, { t: 1, skill: "r11" }, { t: 1.5, skill: "a01" }],
      why: "Q-01 固定防御 0 对照：莫宁 r11 为 DEF 缩放技能；同中性面板不配置「防御固定」，fixDef 必须为 0。"
    }, {
      tag: "defFlat70",
      chains: [0],
      echo: moDefFlatEcho(true),
      rows: [{ t: 0.5, skill: "a01" }, { t: 1, skill: "r11" }, { t: 1.5, skill: "a01" }],
      why: "Q-01 固定防御有值臂：与 defFlat0 仅差第 1 槽「防御固定」第 1 档 +70；r11 伤害必须按防御面板比值提升。"
    }, {
      tag: "rev",
      chains: [0],
      rows: [{ t: 0.5, skill: "变1" }, { t: 1.5, skill: "a11" }, { t: 2.5, skill: "z21", pre: 100 }],
      why: "「反演档」—— 单技能卡跑不动重击·反演（原文：达到 100 点【相对动能】时重击替换为重击·反演，"
        + "而基准模式下连反演都不能施放，数据侧 blockWhy「基准模式下无法施放重击·反演」），"
        + "所以另出这一条 3 步轴：变1 进【广域观测】→ a11 攒【相对动能】→ z21（前置列 100 顶满）真正吃到 258.46% 倍率"
    }, {
      // ★ v454（M1b）莫宁 C2 后半条「谐振场额外 +20% 偏谐值累积效率」的成对轴（链 1 / 链 3）
      //   ★ 为什么是链 3 不是链 2：轴卡的 chains 有常驻口径闸（**C247**：只许 0/1/3/6、同角色不许重链），
      //     C2 的门槛是「2 链起」→ 落在允许档位上的第一个档就是 3。
      //     「2 链这个边界值本身」由运行时常驻断言 **C472** 直接跑 chain=2 覆盖（不受卡口径限制），两边合起来才完整。
      //   ★ 为什么是「两次处决」而不是一次：一次边界（10 行 a11 → t=6.0 处决）实测**只验得出链门** ——
      //     把额外项写成乘算那一档 0.1（0.5×1.2）时，10 行 = 100.8 照样满 ⇒ 两张卡仍全绿（探针 p4 实测）。
      //     加上「第一次处决清零 + 5 秒真空期 → 重新攒满」的第二次处决（t=16.0）才把口径量级也逼出来（p6 实测矩阵）：
      //       链 3 / 加算 0.2 → 每行 9.52，解锁（t≥11.0）后 11 行 = 104.7 ⇒ 第二次**打出** ⇒ 整轴 172,244.771
      //       链 3 / 乘算 0.1 → 每行 8.96，同样 11 行 = 98.6 ⇒ 第二次**被挡** ⇒ 整轴跌到 103,287.881 ⇒ 卡判红
      //       链 3 / 没接（0） → 每行 8.4，11 行 = 92.4 ⇒ 被挡 ⇒ 同上判红
      //       链 1（原文门槛外，不吃这 20%）⇒ 每行 8.4 ⇒ 第二次被挡 ⇒ 103,287.881
      //     ⚠ 唯一还抓不到的是「整体效率 ×1.2」（= boost 0.8，与加算同为 2 链起）：它 11 行 = 110.9 也满 ⇒
      //       与正确档同值，卡网看不出 —— 由 C472 的**每段增量比值 == 1.7/1.5** 判据守（那一档比值 1.2，判红）。
      tag: "c2field",
      chains: [1, 3],
      rows: (() => {
        const r = [{ t: 0.5, skill: "r01" }];
        for (let t = 1.0; t <= 17.0 + 1e-9; t = +(t + 0.5).toFixed(1)) r.push({ t, skill: "a11" });
        r.push({ t: 6.0, skill: "谐1" }, { t: 16.0, skill: "谐1" });
        return r;
      })(),
      why: "「C2 谐振场累积效率档」—— 原文（1209.json mingzuo[1] 第二句）「谐振场、强谐振场还会使生效范围内"
        + "附近队伍中所有角色偏谐值累积效率额外提升20%」（2 链起）。同一条轴、只差链号，打两次【谐度破坏】："
        + "r01 展开谐振场 → a11 连打填槽 → t=6.0 第一次处决 → a11 继续打（处决后 5 秒真空期不涨槽，t≥11.0 重新涨）→ t=16.0 第二次处决。"
        + "★ 处决判据是「槽满 100」（`hg.v < HARM_GAUGE.max` 就挡；账本文案里的 95 只是 Math.round(94.5)，别看错）。"
        + "链 3（吃满 +20%，效率 170% → 每行 9.52）两次都打出 = 整轴 172,244.771；"
        + "链 1（原文门槛外，效率仍 150% → 每行 8.4）第一次打出、**第二次被挡** = 整轴 103,287.881（差 68,956.890）。"
        + "★ 第二次处决这一格同时守住**口径量级**：写成乘算 0.1（0.5×1.2）时每行只有 8.96、11 行 = 98.6 ⇒ 第二次也被挡 ⇒ 本卡判红；"
        + "整体 ×1.2（boost 0.8）这一档卡看不出（11 行 = 110.9 也满），由常驻断言 C472 的比值判据守。"
        + "★ 为什么必须专门出卡：偏谐槽的逐行值**不进卡的 hits 字段**（卡记 dmg/cum/mult/段序/buffIds），"
        + "v454 实测全库 1,002 张老卡**零漂移**（指纹 AXES 里莫宁那条轴的处决行也不在边界上）"
        + "⇒ 这条机制接没接、接成 0.7 还是 0.6，老卡网一位都看不见。这两张卡就是补这个盲区。"
    }],
    why: "机器派生 + 人工定档：重击选 z01（z21/z11 在单行输入下是 0 伤害，见 zeroCases 与「反演档」）+ "
      + "配装通路轴（她的手写行 set=yinshi，与官方 xgxhz 差 +36.9%）"
  },
  "爱弥斯": {
    // z02（重击·爱弥斯·二段蓄力 232%）：**施放类型 = 重击、伤害类型 = 共鸣解放**。
    //   ★ v453 回原文核对（这是「施放类型 ≠ 伤害类型」的典型坑，写清免得再被混）：
    //     `_scripts\_appfeng-cache\1210.json` skill[0]（校准无垠）desc 逐字写着「**该技能伤害为共鸣解放伤害**」
    //     —— 说的是**伤害类型**；而它本身是「重击·爱弥斯·二段蓄力」→ **施放类型 = 重击**。
    //     数据侧 `z02: castTypes:["重击"], type:"共鸣解放"` 与原文**逐条一致** ⇒ v453 核对结论：**不改数据**。
    //   为什么派生选不到它：派生只取「7 种伤害类型各一条倍率最高」，而「共鸣解放」这一类里
    //     r31（1789%）倍率更高 → **派生口径把它挤掉**（不是引擎里有任何压制规则）。
    //   可她是 C1 唯一能测的落点（C1 的 +300% 爆伤只挂在 z01/z02/z11/z12 上）→ 人工补这一张。
    cases: ["z02"],
    note: "C1「即刻响应」由 case/爱弥斯/z02（seed 资源列=1，见 SEED_CASES）单独守；"
      + "仍不覆盖的面：延1 模态 buff（震谐/聚爆）、震谐轨迹追加段（e01/e11 要 r21 前置）、同步率/共鸣率（不落在伤害上）",
    why: "机器派生 + 人工补 1 张 z02：只有它能让 C1 的 +300% 爆伤真正算进数字"
  },
  "陆·赫斯": {
    rotationExtra: [{
      tag: "cut",
      chains: [0, 3],
      rows: [{ t: 0.5, skill: "e11", energy: 300 }, { t: 1.5, skill: "e21", energy: 300 }, { t: 2.5, skill: "e31", energy: 300 }],
      why: "「黄金的裁量档」—— **真资源【日髓能流】= 300**（轴行「日髓能流」字段 `energy`）才进【黄金的裁量】，"
        + "e11/e21/e31 倍率 +110%；★ B0（W-15）：改前这张卡用的是轴行「资源」列（`res:300`），"
        + "而 W-15 把门统一成「真资源唯一真值」⇒ 资源列不再开门，卡同步改用 `energy`"
        + "（自动轴/自动 case 的日髓能流默认 300，但**没有 e31 先进入状态**，所以仍需这一档）"
    }, {
      // ★ v470（M3e）：流金溯真之式 5 件套 —— 「叠至3层」的**边界成对轴**（D209；鉴别点用绝对值，D243）
      //   她/他原有那条官方轴（r1 → z1 → e31 → 变1）**第一行就是 r1**，之前一记普攻都没有
      //   ⇒ 层数恒 0、`liujin_p5b` 的 3 层门一行都看不见（结构性 0）。这一对轴把「2 层 vs 3 层」钉在边界上。
      tag: "lj3",
      chains: [0],
      rows: [
        { t: 0.5, skill: "a01" },        // 普攻伤害 → 第 1 层
        { t: 1.0, skill: "a02" },        // 第 2 层
        { t: 1.5, skill: "a03" },        // 第 3 层（5 秒窗内，距首层 1.0s）
        { t: 2.0, skill: "r1" }          // cast=共鸣解放、type=普攻 ⇒ 观测行：吃 3 层衍射 +30% 与 3 层门普攻 +40%
      ],
      why: "「3 层满」档（v470）：3 记普攻伤害（a01/a02/a03，type 均为普攻）在 5 秒窗内叠满 3 层 ⇒ 后半段「叠至3层时，"
        + "施放共鸣解放时，普攻伤害加成提升40%」成立；观测行 r1 的 type 是**普攻**（cast=共鸣解放）⇒ 那一记整个吃 +40%"
    }, {
      tag: "lj2",
      chains: [0],
      rows: [
        { t: 0.5, skill: "a01" },
        { t: 1.0, skill: "a02" },
        { t: 2.0, skill: "r1" }
      ],
      why: "「2 层」半边（与 lj3 成对）：只叠 2 层 ⇒ ① 衍射增伤只有 +20%、② 「3 层门」**不达** ⇒ 普攻 +40% 一点都不给。"
        + "两张卡唯一的差别就是第 3 记普攻 ⇒ 末行 dmg 差 = 0.10 衍射桶 + 0.40 普攻桶（绝对值，不是比值）"
    }, {
      tag: "ljOff",
      chains: [0],
      setOverride: { "陆·赫斯": "yongzhu" },
      rows: [
        { t: 0.5, skill: "a01" },
        { t: 1.0, skill: "a02" },
        { t: 1.5, skill: "a03" },
        { t: 2.0, skill: "r1" }
      ],
      why: "**套装门**成对轴（v470）：行与 lj3 逐行相同，只把套装换成 `yongzhu`（同为「衍射伤害提升10%」的 2 件套；"
        + "它的 5 件套要「10 层光噪」，本轴不施加光噪 ⇒ 惰性）⇒ `stack.流金层` 不叠（`hasBuff('liujin_own')` 不成立）、"
        + "`liujin_p5a/p5b` 一条都不该出现"
    }, {
      // ★ dmg-r5-reader-cards（2026-12-12）：**【续写白昼】→ 目标【集谐·干涉】转移**的鉴别卡
      // ------------------------------------------------------------
      //  原文（1510.json skill[6] 雪下的脉搏）：「队伍中的角色施放【谐度破坏】时，如果目标有【集谐·偏移】效果，
      //    则陆·赫斯失去所有【续写白昼】层数，**使目标额外获得相同层数的【集谐·干涉】**…该效果冷却时间为1秒。」
      //  原文（1510.json skill[6] 前半）：「队伍中的角色直接造成的伤害**击败带有【集谐·干涉】效果的目标**时…
      //    获得【续写白昼】，且**层数与目标的【集谐·干涉】层数相同**。」
      //  why 要这一张：dmg-r5-readers 接通了「转移」这一句，但卡网上**没有一条轴排过 `谐1`**（谐度破坏）
      //    ⇒ 这条读者一行都看不见（结构性 0 观测，D205/D209）。本卡把整条链在轴里真跑一遍：
      //    ① 陆·赫斯 空04 附加【集谐·偏移】；
      //    ② 达妮娅 C2「集谐·偏移 附加 ⇒ 目标积累偏谐值上限 100%」把偏谐值槽写满 ⇒ 谐1 **真的处决**（偏移 → 干涉 1 层），
      //       清宵被动「队伍每次附加【集谐·干涉】→ 目标 +1 层」把它抬到 **2 层**；
      //    ③ r1 击杀 A（带 2 层干涉）⇒ 按原文层数获得【续写白昼】= **2**；
      //    ④ 转火 B：空04 再挂偏移 → 谐1 触发**转移**（续写白昼 2 → 0 ⇒ 目标 +2 层干涉，账本 `续写Cd = t+1`）；
      //    ⑤ r1@5.6 观测行：目标带 2 层【集谐·干涉】⇒ 6 链「视为额外 +2 层」+ 通用项 ⇒ `finalMult = 1.048`。
      //  鉴别力（成对/反向都钉在数上）：
      //    · 摘掉转移规则的 `target` 步 ⇒ ⑤ 那一行的 finalMult 1.048 → 1.000（且 2.6 那一行也会掉，因为 A 的干涉没了）；
      //    · 把 `add:"removed"` 改成常量 ⇒ 转移层数与 ④ 的目标层数脱钩；
      //    · 摘掉 1 秒 ICD ⇒ 第二次谐1 照旧（本卡两拍相隔 3 秒，**不**触发 ICD，ICD 由 C823 ⑤ 守）。
      //  ★ C5 臂（同一条轴换链 5）：实测 `finalMult = 1.024`、r1@2.6 = 76807.471、整轴 cum = 232885 —— 与 C6 的差别
      //    只有「六链视为 +2 层」那一项（0.024）。本卡按「一卡一链」出在 C6；C5 的 1.024 由 C823 ④ 与本节读数守。
      tag: "xwXfer",
      chains: [6],
      extraPanels: ["达妮娅", "清宵"],
      mateChains: { "达妮娅": 2, "清宵": 0 },
      monsters: [{ hp: 100000, name: "A" }, { hp: 900000, name: "B" }],
      monMode: 0,
      // ★ 【偏谐值】槽预置满值 ⇒ 第一发 `谐1` **真的处决**（偏移 → 干涉）。
      //   不预置的话槽要从 0 攒（1.4/段、上限 100 ⇒ 约 72 段）⇒ 处决在短轴上结构性不可观测。
      //   卡里只预置**轴前**状态，处决/转移/击杀全部由引擎按生产规则跑出来（不是把结果写进 expect）。
      hgV: 100,
      rows: [
        { t: 0.3, chr: "清宵", skill: "a01" },       // 清宵在场（被动：每次附加干涉 → 目标 +1 层）
        { t: 0.6, chr: "达妮娅", skill: "a01" },     // 达妮娅在场（C2：附加偏移 ⇒ 偏谐值槽写满）
        { t: 1.0, skill: "空04" },                   // 陆·赫斯：附加【集谐·偏移】
        { t: 1.6, skill: "谐1" },                    // 谐度破坏：处决（偏移 → 干涉 1 层）+ 清宵 +1 ⇒ A = 2 层
        { t: 2.6, skill: "r1" },                     // 击杀 A（带 2 层干涉）⇒【续写白昼】= 2；转火 B
        { t: 3.6, skill: "空04" },                   // B：再挂【集谐·偏移】
        { t: 4.6, skill: "谐1" },                    // **转移**：续写白昼 2 → 0 ⇒ B +2 层干涉（本拍 0 伤：偏谐槽已空）
        { t: 5.6, skill: "r1" }                      // 观测行：B 带 2 层干涉 ⇒ finalMult 1.048（C6）
      ],
      why: "【续写白昼】→【集谐·干涉】转移的**唯一观测轴**（整条链真跑）：空04 挂偏移 → 达妮娅 C2 写满偏谐槽 → "
        + "谐1 处决（偏移转干涉 1 层）+ 清宵被动 +1 ⇒ A 带 2 层 → r1 击杀 A ⇒ 续写白昼 = 2 → 转火 B → 空04 挂偏移 → "
        + "谐1 触发转移（2 → 0，B 得 2 层）→ r1@5.6 的 `finalMult = 1.048`。"
        + "★ A 的 100000 血是按本面板校准的「处决 + 三发小技能不死、r1 必死」；改成别的血会让链断在半路（这是刻意的：卡红=链断）。"
        + "★ C5 同轴实测 finalMult = 1.024（差别只有六链那 +2 层 0.024）"
    }],
    note: "本批仍不覆盖：变奏使【日髓能流】+100 的获取链（要轴行手填）、终局之释义/日髓点数（未建模，103 号登记）"
      + "｜★ v470：流金溯真之式 5 件套已接线（`stack.流金层` 真层数 + 3 层门的 40%），由 lj3/lj2/ljOff 三张轴 + C501 守；"
      + "**后半段「40% 的持续时间原文没给」** ⇒ 按「该次施放」落（`start/end = t`），口径见报告 §登记项",
    why: "机器派生 + 人工补 2 张「黄金的裁量档」轴（链 0 / 3），把 res≥300 的 +110% 钉住；"
      + "v470 再补 3 张「流金层」轴（lj3 / lj2 / ljOff）把 5 件套的真层数与 3 层门钉在边界上"
  },
  "西格莉卡": {
    rotationExtra: [{
      tag: "deling",
      chains: [0, 3],
      rows: [{ t: 0.5, skill: "z11", dl: 60 }, { t: 1.5, skill: "e11" }, { t: 2.5, skill: "e21" }, { t: 3.5, skill: "e31" }],
      why: "「日灵档」—— 日灵能量（手填框 dl=60，上限 60）≥30 时 z11 消耗 30 换「本次符语系 +50% 倍率 + 1 层天赋？」；"
        + "自动轴/自动 case 的 dl 恒 0（界面默认）→ 这一档看不见（实测 e11 26,913.618 → 49,545.524）"
    }, {
      // ★ v462（M3b）：固有【语义共鸣】的**层数两态成对轴**（D209）
      //   为什么要专门出卡：她自己那条官方轴（s01/z11/e01/r1/变1/q21）里**一次声骸技能都没施放**
      //   （她的技能 castTypes 全是 普攻/共鸣技能/重击，声骸只在**伤害类型**上）⇒ 语义的祝福层数恒 0，
      //   全库 1,018 张卡对这个机制一位都看不见（`baseline-run` 实测：6 张西格莉卡卡只有 buffIds 多一条
      //   `xg_pass_er`、数字一位没动）。
      //   行序（D215/D221④）：`q` 是**声骸技能占位条**（`type:"声骸"`、mult 0、不造成伤害），
      //   叠层的 `stackStep` 在事件**之前**跑 ⇒ 观测量必须另起一击（末行 e11 / r1）。
      tag: "yiyi1",
      chains: [0, 6],
      rows: [
        { t: 0.3, skill: "a01" },
        { t: 0.8, skill: "q" },
        { t: 1.2, skill: "q" },          // 同一个 code 再来一次 —— 守「同名声骸仅可触发一次」
        { t: 1.8, skill: "e11" },
        { t: 2.5, skill: "r1" }
      ],
      why: "【语义共鸣】「1 层」档 + **同名去重** —— `q` = 声骸技能占位条（mult 0、不造成伤害，只当「施放声骸技能」事件）。"
        + "两次 `q` 是**同一个 code** ⇒ 按原文「同名声骸仅可触发一次该效果」只该叠 **1 层**；末两行 e11（声骸技能伤害）"
        + "与 r1（共鸣解放伤害）在 1 层下结算。与 yiyi6 成对：两张卡只差「层的来源」，观测行伤害差 = 3%/层 与满层 30% 的合计"
    }, {
      tag: "yiyi6",
      chains: [0, 6],
      extraPanels: ["仇远", "坎特蕾拉"],
      rows: [
        { t: 0.3, skill: "a01" },
        { t: 0.8, skill: "q" },                                  // 西格莉卡自己的声骸技能
        { t: 1.1, chr: "仇远", skill: "z11" },
        { t: 1.4, chr: "仇远", skill: "z21" },
        { t: 1.7, chr: "仇远", skill: "e1" },
        { t: 2.0, chr: "坎特蕾拉", skill: "e11" },
        { t: 2.3, chr: "坎特蕾拉", skill: "a31" },
        { t: 3.0, skill: "e11" },
        { t: 3.8, skill: "r1" }
      ],
      why: "【语义共鸣】「满 6 层」档 —— 6 个**不同 code** 的施放声骸技能（西格莉卡 q / 仇远 z11·z21·e1 / 坎特蕾拉 e11·a31，"
        + "全库 castTypes 含「声骸」的 code 只有这 7 个 + q）⇒ 层数顶到 6：每层 气动+3%/声骸技能增伤+3%（全队），"
        + "满 6 层再给她自己两条 +30%（气动 / 声骸技能增伤）。末两行**故意一行是声骸技能（e11）、一行不是（r1）**："
        + "r1 只该吃气动那条、**不该吃声骸技能增伤那条** ⇒ 把 `zone:\"skill\", type:\"声骸\"` 的类型过滤也钉住"
    }, {
      // ============================================================
      // ★ v483（套装线收口 · `xjtdzl` 息界同调之律 p3 **前半**）：**收益卡 + 完整惰性对照**
      //   原文（`data\声骸-套装.js:32`）「角色**施放声骸技能**时，自身**重击伤害加成提升30%，持续4秒**」；
      //   条目 = `xjtdzl_p3a_{chr}`（`chr:"*"` + `wear:true` + id 模板 `{chr}`）。
      //   为什么选她当「名单外」见证人：这套今天只被仇远穿（卡网 `spec.set`；手写配装表 / `SET_BY_ELEM` 两条通路 0 人），
      //     而**全库只有仇远**有「施放类型含声骸 + 伤害类型 = 重击」的技能 ⇒ 换人见证只能走「先开窗、后吃窗」的形状：
      //     她 e11 的 `type` 是「声骸」、`castTypes` 含「重击」，施放 e11 会在**她本人**名下开一条 4 秒窗，
      //     随后 0.7 秒的 z11（伤害类型 = 重击）正好落在窗内 ⇒ 通用写法下她**能吃到** +30%（复制/绑角色写法下 0）。
      //   ⚠ 对照套装必须是**真·完整惰性**（D258）：本批用 `none`（无套装，p2/p5 = `-`）。
      //     ★ v489 改动：原来用 `sxbazm`（失序彼岸之梦）当惰性对照 —— 本批把它的 p3
      //     「角色共鸣能量为 0 时，自身暴击率提升 20%，声骸技能伤害加成提升 35%」接上之后，
      //     它**不再是 0 读点**（v464 §1 的结论就此过期），拿它当对照会把 +20%/+35% 带进两侧。
      //     **不许拿 `fylmzy`（焚羽猎魔之影）当对照**：它的 p3 是「造成声骸/重击伤害时 暴击 +20%」，本轴两样都触发。
      // ============================================================
      tag: "xjWear",
      chains: [0],
      setOverride: { 西格莉卡: "xjtdzl" },
      rows: [
        { t: 0.5, skill: "e11" },
        { t: 1.2, skill: "z11" },
        { t: 3.0, skill: "e21" },
        { t: 3.7, skill: "z11" }
      ],
      why: "**收益卡（v483）**：西格莉卡穿【息界同调之律】—— 她不在该套的穿戴者名单里（只有仇远）。"
        + "通用写法（`chr:\"*\"` + `wear:true` + id 模板）之后，她施放 e11（声骸）时会在**自己**名下开一条 4 秒窗，"
        + "随后 z11（重击伤害）吃到 +30%；3.0 秒再施 e21（声骸）重开一次窗、3.7 秒的 z11 再吃一次。"
        + "对照侧 = `xjLazy`（同一条轴、只把套装换成 `none`）⇒ 差额全部来自这一条 p3 前半。"
        + "⚠ p3 **后半**（「队伍中角色声骸技能伤害加成提升4%…可叠4层…同名声骸仅可触发1次」）**未接** = 队伍型 + "
        + "同名去重账本 ⇒ 按派单硬约束停下报经理（112 号 **J-43**），本卡数字里不含那半条。"
    }, {
      tag: "xjLazy",
      chains: [0],
      setOverride: { 西格莉卡: "none" },
      rows: [
        { t: 0.5, skill: "e11" },
        { t: 1.2, skill: "z11" },
        { t: 3.0, skill: "e21" },
        { t: 3.7, skill: "z11" }
      ],
      why: "`xjWear` 的**对照侧**：与 `xjWear` 逐行相同，只把套装换成 `none`（无套装）—— "
        + "**真·完整惰性**（D258）⇒"
        + "两张卡的差额只剩「施放声骸技能后 4 秒内重击 +30%」这一项（D243 的绝对值判据）。"
        + "★ v489：本卡同时充当 `sbWear`（失序彼岸之梦）的对照组 —— 两侧都穿 `none` vs `sxbazm` 只差那两条 3 件套效果。"
    }, {
      // ============================================================
      // ★ v489（112 号 J-2 姊妹项 / v459 §2.4 的 J-14 反例）：**失序彼岸之梦 3 件套收益卡**
      //   原文（`data\声骸-套装.js:38`）「角色共鸣能量为 0 时，自身暴击率提升 20%，声骸技能伤害加成提升 35%。」
      //   · 两个乘区、一条条件；条件读**轴级输入** `resEnergy`（默认 0 = 条件成立）。
      //   · 轴选择：她 e11/e21 的**伤害类型 = 声骸**（吃 +35%），z11 是重击（只吃 +20% 暴击）⇒
      //     同一张轴上「类型鉴别」天然成立（比值两档不同：声骸行 > 重击行）。
      //   · 对照侧 = `xjLazy`（逐行相同、套装 `none`）⇒ 差额**全部**来自这两条 3 件套 p3。
      //   · 撤销档（C537 做内存断言）：`AxisIn.set('resEnergy', 100)` ⇒ 本卡数字必须**逐位等于** `xjLazy`。
      // ============================================================
      tag: "sbWear",
      chains: [0],
      setOverride: { 西格莉卡: "sxbazm" },
      rows: [
        { t: 0.5, skill: "e11" },
        { t: 1.2, skill: "z11" },
        { t: 3.0, skill: "e21" },
        { t: 3.7, skill: "z11" }
      ],
      why: "**收益卡（v489）**：西格莉卡穿【失序彼岸之梦】。共鸣能量默认 0（= 进战/放完共鸣解放后的状态，"
        + "v459 记的上界口径）⇒ 3 件套 p3 全程成立：4 行都吃「暴击率 +20%」，两行 e（伤害类型 = 声骸）"
        + "再吃「声骸技能伤害 +35%」。对照侧 = `xjLazy`（同轴、套装 `none`）⇒ 差额全部来自这两条。"
        + "★ 与 v483 的 `xjLazy` 的关系：那张卡原来是 `sxbazm`（当时 0 读点），本批接上后改成 `none` 保持惰性。"
    }],
    note: "本批仍不覆盖：符文（4 枚上限/成对消耗/三种组合）与句点（100 点）—— 未建模，103 号 A15；天赋？层数只由前置列给。"
      + "★ v462：固有【语义共鸣】已接线（`stack.祝福` + 静态 `xg_pass_er`），由 deling/yiyi1/yiyi6 三组轴 + C487 守；"
      + "**共鸣效率段在她现有 6 张卡上恒 0**（标准面板 ER = 100%，原文门槛 125%）⇒ 只能由 C487 的内存断言验",
    why: "机器派生 + 人工补 2 张「日灵档」轴（链 0 / 3），把 dl≥30 的 +50% 倍率钉住；"
      + "v462 再补 4 张「语义的祝福」层数两态轴（yiyi1 / yiyi6 × 链 0/6），把固有【语义共鸣】的每层与满层两档钉住"
  },
  "炽霞": {
    echoPath: true,
    note: "v444「先别出面板卡」的依据（`wt=迅刀` 对佩枪）已被 v448 修掉 ⇒ 本批给面板卡；"
      + "白值实测 whiteAtk **887**（官方专武「停驻之烟」佩枪真值，不再是基础攻击 300 —— 那正是 v444 p7 抓到的「专武没装上」）",
    why: "v444「先别出面板卡」的依据（`wt=迅刀` 对佩枪）已被 v448 修掉 → 本批给出面板卡，"
      + "白值实测 887（= 官方专武「停驻之烟」佩枪的真值，不再是基础攻击 300）；另出 1 张配装通路轴（SET_BY_ELEM 热熔→bbfs）"
  }
};

/** 权威源 − 已有卡 = 待补角色（不含手写 ROLES 条目）
 *  ★ 形状：`DATA_CHAR_DB` 是**数组**（`CHAR_DB = window.DATA_CHAR_DB`，条目 `{k: 中文名, elem, wt, atk…}`），
 *    不是以角色名为键的对象 —— 名单取 `c.k`（v444 p19「n=60 / 唯一 60 / 全中文键」就是这个口径）。 */
function pendingChrs(engine) {
  const all = JSON.parse(engine.run(`JSON.stringify((window.DATA_CHAR_DB||[]).map(function(c){ return c.k; }))`));
  const listed = new Set(ROLES.map((r) => r.chr));
  const carded = new Set(fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith(".json"))
    .map((f) => path.basename(f, ".json")));
  const reverse = [...carded].filter((c) => all.indexOf(c) < 0);   // 有卡但不在权威源里 = 卡名写错
  const unlisted = all.filter((c) => !listed.has(c));              // 派生范围：没有手写条目的角色（含已有卡的）
  return { all, listed: [...listed], carded: [...carded], unlisted,
    pend: all.filter((c) => !listed.has(c) && !carded.has(c)), reverse };
}

function deriveRoles(engine) {
  const inv = pendingChrs(engine);
  // ★ 派生范围的两条口径（很重要，别改成「只看有没有卡文件」）：
  //   ① 带 `--chars=…` → 对点名的角色出/刷新卡（新角色就是这样进来的）；
  //   ② 不带 `--chars` → **只刷新已有卡的派生角色**（这样全量重生成能重锁它们，与老卡一样可维护），
  //      不会顺手给「还没准备好前置」的角色出卡（v444 §2.4 的 5 人：莫宁 z21 口径 / 爱弥斯·陆·赫斯 res=0 档 / 西格莉卡日灵档）。
  let names = ONLY.length ? inv.unlisted.filter((c) => ONLY.includes(c)) : inv.unlisted.filter((c) => inv.carded.indexOf(c) >= 0);
  if (inv.reverse.length) {
    console.error("✗ 反向差集非空（有卡但不在 DATA_CHAR_DB 里，先查卡名）：" + inv.reverse.join("、"));
    process.exit(1);
  }
  const out = [];
  for (const cn of names) {
    const skills = JSON.parse(engine.run(`JSON.stringify((SKILLS[${JSON.stringify(cn)}]||[]).map(function(s){
      var ts = (s.types && s.types.length) ? s.types : [s.type];
      return { id: s.id, mult: Number(s.mult) || 0, types: ts, type: (s.types && s.types[0]) || s.type };
    }))`));
    if (!skills.length) { console.warn(`（跳过 ${cn}：技能表为空 → 出不了任何卡）`); continue; }
    const pv = panelOf(cn);                       // 顺带 installPanels，给下面的试跑一个确定面板
    engine.installPanels([pv.spec]);
    const picked = [];
    const skipped = [];
    for (const t of DERIVE_TYPES) {
      const cands = skills.filter((s) => s.types.indexOf(t) >= 0 && s.mult > 0).sort((a, b) => b.mult - a.mult);
      for (const c of cands) {
        if (picked.some((p) => p.id === c.id)) continue;
        const ok = [0, 3, 6].every((ch) => engine.runSkill(cn, c.id, ch, null).dmg > 0);
        if (ok) { picked.push({ ...c, type: t }); break; }
        skipped.push(`${c.id}(${t},${c.mult}%)`);
      }
    }
    if (!picked.length) { console.warn(`（跳过 ${cn}：7 种伤害类型里没有一条能算出正伤害）`); engine.installBare([cn]); continue; }
    // 输出轴：case 技能按类型顺序串起来，不足 3 步用其余高倍率技能补齐
    const rowSkills = picked.map((c) => c.id);
    const spare = skills.filter((s) => s.mult > 0 && rowSkills.indexOf(s.id) < 0).sort((a, b) => b.mult - a.mult);
    while (rowSkills.length < 3 && spare.length) rowSkills.push(spare.shift().id);
    const mainSkill = picked.slice().sort((a, b) => b.mult - a.mult)[0].id;
    const lock = DERIVE_LOCKS[cn] || {};
    // ★ v452（E2）：`lock.cases` = 人工点名的追加单技能卡 —— 机器派生只取「7 类各一条倍率最高的」，
    //   有些技能必须钉住却永远选不到（爱弥斯 C1 的落点 z02 在数据里声明成「共鸣解放」，被 r31 1789% 压掉；
    //   莫宁 z21/z11 在单行输入下是 0 伤害会被「0 伤害跳过」顺延掉）。
    //   ★ 它们**不进输出轴**（`rowSkills` 仍只由 `picked` 来）—— 0 伤害行不该混进整轴累计。
    const extraCases = (lock.cases || [])
      .filter((sid) => picked.every((p) => p.id !== sid))
      .map((sid) => {
        const sk = skills.filter((s) => s.id === sid)[0] || { id: sid, mult: 0, types: null, type: "" };
        return { id: sid, mult: Number(sk.mult) || 0, types: sk.types, type: (sk.types && sk.types[0]) || sk.type || "" };
      });
    const caseList = picked.concat(extraCases);
    const rotRows = rowSkills.map((sid, i) => ({ t: +(0.5 + i * 1.0).toFixed(1), chr: cn, skill: sid }));
    out.push({
      chr: cn,
      derived: true,
      ...(lock.mode ? { mode: lock.mode } : {}),
      why: `自动派生（名单 = DATA_CHAR_DB 减「已有卡文件」的差集）：单技能卡按「7 种伤害类型各取倍率最高一条」出，`
        + `注入卡取 5 个增伤区（基质技能 ${lock.unitSkill || mainSkill}），输出轴 = 上述技能串成的最短轴 × 链 ${[0, 1, 3, 6].join("/")}；`
        + `对比卡（comp）为 0 张 —— 轴要人设计`
        + (lock.why ? `｜人工定档：${lock.why}` : ""),
      cases: caseList.map((c) => c.id),
      // ★ v452（E2）：人工点名的「语义就是 0」单技能卡（闸1 要求显式声明，否则按「存在 0 伤害」判红）
      ...(lock.zeroCases ? { zeroCases: lock.zeroCases } : {}),
      // ★ v452：每张 expectZero 卡「凭什么就是 0」—— 写进卡上，人工核时不用回来猜（先例：相里要 延1 只有
      //   一个 `expectZero:true`，没说依据，v385 之后一直靠报告 §多 的一句话）
      ...(lock.zeroWhy ? { zeroWhy: lock.zeroWhy } : {}),
      comps: [],
      units: DERIVE_ZONES.map((z) => ({ ...z, skill: lock.unitSkill || mainSkill })),
      rotation: {
        chains: [0, 1, 3, 6],
        ...(lock.mode ? { mode: lock.mode } : {}),
        rows: rotRows,
        // ★ v451：配装通路覆盖卡（同一套轴 × 链 0，面板换成引擎自己的配装通路结果）
        // ★ v452：`lock.rotationExtra` 追加人工定档轴（「反演档」/「黄金的裁量档」/「日灵档」），
        //   与 echoPath 卡共存；`rows` 里不给 `chr` 也行（这里统一补本角色），其余轴行字段原样透传
        //   （`pre` / `res` / `dl` 都是引擎认的轴行字段，`fullRow()` 不会剥掉它们）。
        ...((lock.echoPath || (lock.rotationExtra || []).length) ? {
          extra: [
            ...(lock.echoPath ? [{
              chains: [0], rows: rotRows, tag: "echoPath", echoPath: true,
              why: `配装通路覆盖轴（链 0，与 rotation/${cn}@c0 **同一条轴**）—— 唯一差别是面板：`
                + `它取引擎自己的配装通路（配装源表手写行 → 否则 buildDefaultEchoConfig / SET_BY_ELEM 自动配置），`
                + `而不是官方推荐 spec。v447 查明此前 862 张卡全走官方 spec，这条通路的账本变化一张卡都看不见。`
            }] : []),
            ...(lock.rotationExtra || []).map((ex) => ({
              ...ex,
              rows: ex.rows.map((r) => ({ chr: cn, ...r }))
            }))
          ]
        } : {})
      },
      // 机器派生的角色没有人工备注；把「哪些候选因为 0 伤害被跳过」与「人工补了哪些卡/哪一档」都留进卡里
      // ★ v452：人工用 `lock.cases` 补回来的技能不算「被跳过」—— 第一版这里照写「0 伤害技能已跳过：z21/z11」，
      //   而实际上两张卡都在卡上（z21 走 expectZero、z11 走 seed），文案自相矛盾。
      deriveNote: [
        (() => {
          const ghost = skipped.filter((s) => caseList.every((c) => s.indexOf(c.id + "(") !== 0));
          return ghost.length ? `0 伤害技能已跳过：${ghost.join("、")}` : "";
        })(),
        lock.note || ""
      ].filter(Boolean).join("｜")
    });
    // ★ 派生期的试跑会把标准面板（含专武）写进 ECHO_CONFIG，而 Proxy 的「autoConfig 空壳不许覆盖真面板」
    //   守卫会让 restore() 复原不了它（D190 同源）→ 这里先把武器清掉，避免 weaponResoBuffs 给全队加属性
    //   （core.mjs 顶部隔离协议第 2 条）。
    engine.installBare([cn]);
  }
  return out;
}

const htmlPath = path.join(WS, "鸣潮伤害模拟器.html");
const engineInfo = {
  git: gitHead(),
  gitNote: "生成时的 HEAD。基准文件本身随后会被提交，所以 manifest 里的 commit 通常比「装了基准的 HEAD」早一格；数字的真正指纹是下面的 htmlSha（引擎 HTML 的 sha256）",
  htmlSha: sha256File(htmlPath),
  // ★ v443 F3：这一处从此**不再手抄数字** —— 现读 test-engine.mjs 的 C5 常量（文件顶部的 TEST_ENGINE_BASELINE）。
  //   为什么必须改：这份手抄的第三本账在 v431「未建模批 1c」重锁 plan 卡（2,392,877 → 2,481,431，
  //     见本仓 manifest.relock.history 里 mode=verified 那条 reason「plan_zanfei 镜像同步 2481431」）之后
  //     没人同步，一直停在 v394 的旧值：差 88,554，而且全仓没有任何读方（v441 体检 F3/F4「无消费者的账本必然腐烂」）。
  //   现在由 `baseline-run` 的【闸1b · 基线账本三方交叉】+ `test-engine` C453 双向锁死；
  //     能拦什么、拦不住什么写在这两个文件头部（★ 同一轮把三处一起改口它拦不住，别当万能）。
  //   —— 下面是这份账本的手抄史，保留备查（数字不再从这里取）：
  //   v381：这里的数字跟着 test-engine.mjs 的 BASELINE 走（权威是 C5 常量）；v380 起忘了同步（一直写着 v379 的 1,190,900）。
  //   v382（星域三段递进 + 轴行 r1→r01）→ 1,121,524。
  //   v387（惊龙破空合成）→ 1,151,568 ｜ v388（今折守排密 + 韶光改自动）→ 1,079,476。
  //   v390（B12 突破属性六项接线）→ 1,096,112 ｜ 2,393,655。
  //   v393（B12-D 霜渐本体 + 四条持续治疗补跳数）→ 1,091,342 ｜ 2,393,655（守岸人 r01 治疗 10 跳 → 隐世回光窗口位移，−4,769.670）。
  //   v394（异常效应倍率换权威公式 3674×f(n)）→ 1,091,342 ｜ 2,392,877（光噪 f(1) 0.30849→0.30）。
  testBaseline: TEST_ENGINE_BASELINE,   // = { plan_jin, plan_zanfei }，来自 test-engine.mjs 的 BASELINE 代码行
  critMode: eng.run(`CRIT_MODE`),
  isolation: "每次运行前 restore 全部 ECHO_CONFIG；非参演角色 weaponName 清空（见 core.mjs 顶部隔离协议）"
};

const written = [];
const skipped = [];

// ★ v451：手写条目 + DATA_CHAR_DB 派生条目（派生只补「权威源里有、cards 里没有、也没手写」的角色）
// ★ 参考轴批：`--plans=` 时**不派生角色**（只出方案卡，不碰角色卡，也不做面板试跑）
const DERIVED = PLANS_ONLY.length ? [] : deriveRoles(eng);
const ALL_ROLES = ROLES.concat(DERIVED);
{
  const inv = pendingChrs(eng);
  const newly = DERIVED.filter((r) => inv.pend.indexOf(r.chr) >= 0).map((r) => r.chr);
  const refreshed = DERIVED.filter((r) => inv.carded.indexOf(r.chr) >= 0).map((r) => r.chr);
  console.log(`名单：DATA_CHAR_DB ${inv.all.length} 人 ｜ 手写条目 ${ROLES.length} ｜ 已有卡 ${inv.carded.length}`
    + ` ｜ 本次派生 ${DERIVED.length}` + (newly.length ? `（新出卡 ${newly.join("、")}）` : "") + (refreshed.length ? `（刷新 ${refreshed.join("、")}）` : "")
    + ` ｜ 仍未出卡 ${inv.pend.length - newly.length}`
    + (inv.pend.length - newly.length > 0 ? `（${inv.pend.filter((c) => newly.indexOf(c) < 0).join("、")} —— 要出卡请用 --chars 点名）` : ""));
}

for (const role of ALL_ROLES) {
  if (PLANS_ONLY.length) continue;                 // ★ 参考轴批：`--plans=` 只出方案卡，角色卡一张都不动
  if (ONLY.length && !ONLY.includes(role.chr)) continue;
  const cn = role.chr;
  const elem = eng.run(`CHARS[${JSON.stringify(cn)}].elem`);
  const pv = panelOf(cn);
  const key = pv.spec.key;                       // 轴行写法（canonKey 已统一，key = 中文名）
  const canon = eng.run(`canonKey(${JSON.stringify(cn)})`);
  const rotPrinted = [];
  // ★ v451：`role.mode` = 该角色的共鸣模态**显式定档**（写进 spec.mode，面板/单技能/输出轴一起锁）。
  //   为什么必须显式写：不写就落在「未指定」档 —— 今天与首档同值，但换档时卡不会响（v444 §2.4：
  //   洛瑟菈 霜渐↔声骸 实测 −8.3%，e21 30832.301 → 28315.379）。写死档位 = 「这张卡锁的是哪一档」有据可查。
  const pvSpec = role.mode ? { ...pv.spec, mode: role.mode } : pv.spec;

  // ---- 面板卡 ----
  const caseLists = role.cases.map((sid) => role.cases.indexOf(sid));
  eng.installPanels([pvSpec]);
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
      spec: pvSpec,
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
        + (role.mode ? `｜★ 模态显式定档「${role.mode}」（spec.mode 写入；本角色另有其它模态，换档会改伤害）` : "")
        + (role.deriveNote ? `｜${role.deriveNote}` : "")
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
    // ★ v392：带条件门的卡（COND_CASES）先把条件写进轴行再跑
    // ★ v406：再加一类「状态门」（SEED_CASES）—— 把轴行字段直接写进去（由 initFromAxis 读成资源初值）
    const _cc = COND_CASES[cn + "|" + sid] || null;
    const _sd = SEED_CASES[cn + "|" + sid] || null;
    const _extra = (_cc || _sd)
      ? Object.assign({}, _cc && _cc.cond ? { cond: _cc.cond } : {}, _sd || {})
      : null;
    for (const c of CHAIN_LEVELS) {
      eng.installPanels([pvSpec]);
      const r = eng.runSkill(key, sid, c, _extra);
      rows.push({ chain: c, hits: r.hits, dmg: r.dmg, parts: r.parts, buffIds: r.buffIds });
    }
    // 确定性探针：同一张卡再跑一次，必须逐位相同（§3.4 闸1 末条）
    eng.installPanels([pvSpec]);
    const again = eng.runSkill(key, sid, 0, _extra);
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
      // ★ v446：buffIds 不再剥键（v445 查明这里把 summarize() 算好的账本剥掉 = 「不存」的根因）。
      //   逐链行存「该技能全部命中的去重排序并集」，比较器按集合比并点名进/出 id。
      rows: rows.map((r) => ({ chain: r.chain, dmg: r.dmg, hits: r.hits, parts: r.parts, buffIds: r.buffIds })),
      // ★ v385：语义为 0 的技能卡（见 role.zeroCases）—— 结构校验要求显式声明
      expectZero: !!(role.zeroCases && role.zeroCases.indexOf(sid) >= 0),
      // ★ v452（E2）：expectZero 的**依据**（闸1 只要求「声明了就必须真的是 0」，不问你凭什么）
      ...(role.zeroWhy && role.zeroWhy[sid] ? { zeroWhy: role.zeroWhy[sid] } : {}),
      // ★ v392 条件列：本卡把哪个条件门打开了（复跑时按同一个 cond，否则数字对不上）
      ...(_cc ? { cond: _cc.cond, condWhy: _cc.why } : {}),
      // ★ v406：本卡把哪个**状态门**打开了（轴行附加字段；复跑时按同一份 seed）
      ...(_sd ? { seed: _sd, seedWhy: "状态门：见数据侧 DATA_STATES 的 initFromAxis（漂湮 C5 需要「处于暗涌」）" } : {}),
      // ★ v386 B10：见 role.windowCases —— 链加成是「先触发、后窗口」型（如鉴心 C4：z1 之后 14 秒内 r1/r2 +80%），
      //   单技能卡只跑这一行、没有前置，所以「7 链同值」是**正确行为**，不是机制没接。
      //   baseline-run 的「链不敏感但被 chain≥N 条目点名」启发式据此放行；机制本身由同角色的输出轴卡（z1→r1）守。
      chainWindow: !!(role.windowCases && role.windowCases.indexOf(sid) >= 0),
      verified: "pending",
      verifyNote: ChainNote(rows)
        + (role.mode ? `｜★ 本卡锁在共鸣模态「${role.mode}」档（spec.mode 显式写入；不写会落「未指定」档，换档时卡不响 —— v444 §2.4）` : "")
        + (role.zeroWhy && role.zeroWhy[sid] ? `｜★ expectZero 依据：${role.zeroWhy[sid]}` : "")
        + (role.deriveNote ? `｜${role.deriveNote}` : "")
    });
  }

  // ---- 对比卡（维度②③） ----
  for (const comp of role.comps) {
    // ★ v396 批 0：`comp.modes = {角色: 模态}` —— 只给这张对比卡参演的角色装共鸣模态
    //   （心=电磁 才走【霆心域】/ 延奏导电加深；达妮娅=集谐 才走「集谐·偏移」那半条）。
    //   模态写进 spec.mode（installPanels 已支持），卡片原样存下来 → 跑测器按同一个模态复跑。
    const specs = comp.panels.map((p) => {
      const s = panelOf(p).spec;
      // ★ v467（112 号 J-28）：`comp.setOverride = { 角色: 套装id }` —— 只换这张卡里该角色的**套装 id**，
      //   5 槽主词条 / 副词条 / 武器 / 链数一位不动 ⇒ 专用于「队里有人穿、受益者没穿」的**反向卡**（D209）。
      //   为什么要这个口子：`chr` 绑角色的套装条目一旦被改成 `chr:"*"`（v465 踩过的白吃写法），
      //   触发就退化成「队里有人穿」，而**普通对比卡的比值两边同乘**根本看不出来 —— 只有把受益者的
      //   套装换成别的、再把「吃/中侧绝对伤害」存进卡里，才能让「白吃」当场变成漂移。
      const base = (comp.setOverride && comp.setOverride[p]) ? { ...s, set: comp.setOverride[p] } : s;
      // ★ v485（112 号 J-34）：`comp.hbOverride = { 角色: 点数 }` —— 只改这张卡里该角色的【谐度破坏增幅】
      //   （`ECHO_CONFIG[chr].harmBoost`）。专用于「按**受益者**换算 vs 按**施放者**换算」的成对卡（D209）：
      //   两个人的值必须拉开（施放者 50 / 受益者 10），否则主语错位在数字上**看不出来**（全队默认都是 10）。
      //   不写 = 不设该键 = 引擎缺省 10（既有 900+ 张卡一位不动）。
      const base2 = (comp.hbOverride && comp.hbOverride[p] != null) ? { ...base, hb: Number(comp.hbOverride[p]) } : base;
      return (comp.modes && comp.modes[p]) ? { ...base2, mode: comp.modes[p] } : base2;
    });
    eng.installPanels(specs);
    for (const [k, v] of Object.entries(comp.chains || {})) eng.setChain(k, v);
    // ★ default-full-resources（2026-12-10）：**对比卡的「背景资源」显式钉 0**。
    //   这批把 §4.1 的玩家资源改成默认满值；对比卡的语义是「两条臂只差一个触发器」——
    //   若两臂都带着满值资源（例：仇远【挑灯问剑】600 ⇒ 固有【竹照】恒开 +30% 声骸技能），
    //   "no trigger ⇒ ×1" 就不再成立（实测漂移 12 张：1.5 / 1.1449 / 1.717 …）。
    //   处理 = 把**背景角色**的那一格在两条臂上都显式填 0（= 玩家在轴行填 0，D199 档位口径），
    //   让比值仍只归因到被证的那条触发器；不改任何断言的容差。
    const COMP_RES_ZERO = {
      "comp/仇远~弗洛洛/a33/noTrigger": { "仇远": { td: 0 } },
      "comp/仇远~弗洛洛/a33/outro": { "仇远": { td: 0 } },
      "comp/仇远~西格莉卡/z11/mateWearsMeNot": { "仇远": { td: 0 } },
      "comp/仇远~西格莉卡/z11/mateBothWear": { "仇远": { td: 0 } },
      "comp/尤诺/a11/afterSelf-pledge": { "尤诺": { gbs: 0 } },
      "comp/尤诺/r31/afterSelf-pledge": { "尤诺": { gbs: 0 } },
      // 这张卡的对照臂原本吃「进场 10 层」（默认满值后变 24）⇒ 显式钉回 10 层，比值仍只归因到 pre:13 那一格
      "comp/弗洛洛/a11/ysGain": { "弗洛洛": { ys: 10 } },
      "comp/景燃~布兰特/变1/ghTeam": { "景燃": { gh: 0, ghx: 0 } },
      "comp/景燃/变1/ghSelfOnly": { "景燃": { gh: 0, ghx: 0 } },
      "comp/景燃~布兰特/变1/ghNoShield": { "景燃": { gh: 0, ghx: 0 } },
      "comp/景燃/变1/ghNoHit": { "景燃": { gh: 0, ghx: 0 } },
      "comp/赞妮~菲比/z13/lightNoise": { "赞妮": { ember: 0 } },
      "comp/菲比~赞妮/z13/lightNoise": { "赞妮": { ember: 0 } },
      // ★ multiplier-pool-resources（2026-12-10）：【焰光】默认满值 100 后，这两张「r01 前置 → z13」卡的
      //   两条臂都会自动吃满 40 点 ⇒ 比值恒 1（实测 ×1.000000）。把背景焰光钉 0（= 旧口径的「开场 0 点」），
      //   让比值继续只归因到 r01 给的 +50 点（solo 臂 0 点、r01 臂 40 点）。
      "comp/赞妮/z13/afterSelf-c0": { "赞妮": { yg: 0 } },
      "comp/赞妮/z13/afterSelf-c6": { "赞妮": { yg: 0 } },
    };
    const _zRes = COMP_RES_ZERO[comp.id];
    const _pinRow = (r) => {
      const z = _zRes && _zRes[String(r.chr)];
      return z ? Object.assign({}, r, z) : r;
    };
    const _axisPinned = comp.axis.map(_pinRow);
    const _soloPinned = comp.soloAxis.map(_pinRow);
    const withMate = eng.runAxis(_axisPinned.map(fullRow));
    const solo = eng.runAxis(_soloPinned.map(fullRow));
    const pick = (res) => res.hits.filter((h) => h.sid === comp.targetSkill && sameChr(h.chr, comp.target));
    const w = summarize(pick(withMate)), s = summarize(pick(solo));
    const ratio = s.dmg ? +(w.dmg / s.dmg).toFixed(9) : null;
    card.comps.push({
      id: comp.id,
      kind: "source",
      target: comp.target,
      targetSkill: comp.targetSkill,
      panels: comp.panels.map((p, i) => ({
        chr: p, spec: specs[i],
        expect: roundNums(panelOf(p).panel),
        source: panelOf(p).source
      })),
      chains: comp.chains || {},
      axis: _axisPinned,          // ★ 存**钉过 0 的**那份（baseline-run 原样重放，必须与算的是同一组行）
      soloAxis: _soloPinned,
      expect: {
        targetDmg: w.dmg, targetHits: w.hits, targetParts: w.parts,
        soloDmg: s.dmg, soloHits: s.hits, soloParts: s.parts,
        // ★ 对照侧与吃/中侧同一口径：完整数组（去重排序），逐段按 idx + eq3(dmg) 硬判。
        targetBuffIds: w.buffIds, soloBuffIds: s.buffIds,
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
  //   ★ v602（lane-maint）：基座按**本卡实测基准伤害**反解（含武器谐振），所以从「每角色一次」挪进循环。
  for (const u of role.units) {
    eng.installBare([key]);
    const base = eng.hitDirect(key, u.skill, []);
    const uBasis = unitBasis(eng, cn, key, base);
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
      // v378：`role.pending = true` 的新角色，注入卡也标 pending（老角色不受影响，不会被「降级」）
      // ★ v443 F2：这里原来是 `(PENDING_ALL || role.pending) ? "pending" : "verified"` ——
      //   不带 --pending-all 时**机器生成的注入卡被默认分支直接标成 verified**，
      //   这就是全库 140 张「权威」卡、0 处人工登记的来历（v441 体检 F2）。
      //   从此只能得到 pending；要成权威必须走 `node _scripts\baseline-verify.mjs --card=… --by=… --ref=…`。
      //   那 140 张历史遗留卡不在这里降级，由 writeJson 前的 inheritMarks() 按 id 保留原状态（见上）。
      verified: machineVerified({ kind: "unit", id: `unit/${cn}/${u.skill}/${u.zone}+${u.value}` }),
      verifyNote: `公式推导核对：${formula.text}；绝对值不入断言（只比比值 + 注入是否真被消费），所以面板/引擎数值变化不会污染本卡`
    });
  }

  // ---- 输出轴卡（v378：支持 `rotation.chains = [0,1,3,6]` 一轴多链） ----
  //   ★ v396 批 0：`rotation.mode` —— 整条轴装在某个共鸣模态下跑（心=电磁 → 霆心域那条路才通）；
  //     `rotation.extraPanels` —— 轴里出现的**非本角色**也要装标准面板（否则她只带 snapshot 的默认配置，
  //     会随「本次进程里之前装过谁的武器」漂移；丽贝卡 z31 在 心 的轴里就踩过这个坑）。
  const rotSpecBase = role.rotation.mode ? { ...pv.spec, mode: role.rotation.mode } : pv.spec;
  const _extraRotSpecs = (role.rotation.extraPanels || []).map((p) => panelOf(p).spec);
  const rotAllSpecs = [rotSpecBase].concat(_extraRotSpecs);
  eng.installPanels(rotAllSpecs);
  const rotSpecs = (Array.isArray(role.rotation.chains) && role.rotation.chains.length)
    ? role.rotation.chains.map((c) => ({ chain: c, file: `${cn}@c${c}.json`, id: `rotation/${cn}@c${c}` }))
    : [{ chain: role.rotation.chain, file: `${cn}.json`, id: `rotation/${cn}` }];
  for (const rs of rotSpecs) {
    eng.installPanels(rotAllSpecs);
    eng.setChain(key, rs.chain);
    const rot = eng.runAxis(role.rotation.rows.map(fullRow));
    const rotCard = {
      schema: "ww-baseline/1",
      id: rs.id,
      chr: cn, key, chain: rs.chain,
      multiChain: rotSpecs.length > 1,
      panels: [{ chr: cn, spec: rotSpecBase }].concat(_extraRotSpecs.map((s) => ({ chr: s.key, spec: s }))),
      rows: role.rotation.rows,
      why: rotSpecs.length > 1
        ? `多链输出轴（同一套轴 × 链 ${rs.chain}）——细网：守「只在某几链才出现的伤害/窗口」（v378 B6 新增能力）`
        : `最短输出轴（${role.rotation.rows.length} 步）——粗网：单技能卡定位「哪个技能」，本卡定位「整轴有没有变」`,
      expect: {
        cum: Math.round(rot.cum),
        cumRaw: +rot.cum.toFixed(3),
        hits: rot.hits.map((h) => ({ sid: h.sid, idx: h.idx, dmg: +h.dmg.toFixed(3), buffIds: [...new Set(h.buffIds || [])].sort() })),
        hitCount: rot.hits.length,
        effTotal: +(rot.effTotal || 0).toFixed(3)
      },
      // ★ 新卡一律 pending（本轮只「钉住现状」，不宣称已核）
      verified: "pending",
      verifyNote: rotSpecs.length > 1
        ? "整轴累计按 Math.round 比（与 C5 同口径）；逐命中行按 3 位小数比。多链卡之间互为对照：某链若出现别的链没有的命中行/倍率跳变，就是「链专属机制」的落点"
        : "整轴累计按 Math.round 比（与 C5 同口径）；逐命中行按 3 位小数比"
    };
    inheritMarks(rotCard, path.join(ROT_DIR, rs.file));   // v443 F2：继承人工登记 / 保留冻结遗留，机器不升 verified
    writeJson(path.join(ROT_DIR, rs.file), rotCard);
    written.push(path.join(ROT_DIR, rs.file));
    rotPrinted.push(`${rs.id}（链 ${rs.chain}，${rotCard.expect.hitCount} 命中 / ${rotCard.expect.cum}）`);
  }

  // ---- 附加输出轴卡（v401 迁移批 2-4）：`rotation.extra = [{ chains:[6], rows:[...], why, tag }]` ----
  //   为什么需要：有些机制**只在某一条链的某一段窗口**上才出现（仇远 C6「退出【淋漓醉墨】→ 600%」要
  //   先攒满 600 点挑灯问剑、进 8 秒状态、再退出），而角色原来的那条最短轴（链 0）故意不碰它。
  //   老卡保持不变（不改 `rotation` 就不会重锁），新卡一律 pending。
  for (const ex of (role.rotation.extra || [])) {
    if (!ex || !ex.rows || !ex.rows.length) continue;
    // ★ v463（M3c）：手写 ROLES 条目的 extra 轴行通常**不写 `chr`**（派生层在 deriveRoles 里补，手写层没人补 →
    //   引擎 `initTeam` 拿到 undefined 直接抛 `charAt`）。这里统一补齐，与派生层同一口径（行内自带 chr 优先）。
    const exRows = ex.rows.map((r) => ({ chr: cn, ...r }));
    // ★ v451（E1）：`ex.echoPath = true` —— 这张轴跑在**引擎自己的配装通路**上（不是官方推荐 spec）。
    //   目的：v447 查明现网 862 张卡的面板全走官方 spec，于是「配装源表手写行 / SET_BY_ELEM 自动配置」
    //   这两条真实通路的账本变化，卡一张都看不见。带 `specFrom:"echoConfig"` 的卡由比较器**现读**
    //   通路结果（core.useEchoConfig），改那两条通路 → 数字变 → 判红。
    const echoCfg = ex.echoPath ? eng.useEchoConfig(key) : null;
    // ★ v469（经理派单 A-2）：`ex.setOverride = 套装id` —— 与 v467 的 `comp.setOverride` **同一语义**
    //   （只换这张卡里本角色的**套装 id**，5 槽 / 副词条 / 武器 / 链数一位不动）。
    //   为什么需要：卡网里光主的官方 spec `set = null`（官方 WIKI 没给推荐合鸣）⇒ 凡 `fromSet:"yongzhu"`
    //   的判据在涉及光主的卡上**结构性不成立**（v468 的 D248 第三因）。要把「10 层光噪门」变成可观测漂移，
    //   只能在这张卡里让光主穿上 `yongzhu` —— 补判据卡，而不是去改 `AXES` 或放宽判据。
    const exSetOv = (ex.setOverride && ex.setOverride[cn]) ? ex.setOverride[cn] : null;
    const exSpecBase = ex.echoPath
      ? { key, setName: echoCfg.set, ...echoCfg, mode: ex.mode || pvSpec.mode }
      : {
          ...pv.spec,
          ...(exSetOv ? { set: exSetOv } : {}),
          ...(ex.mode ? { mode: ex.mode } : {}),
          // Q-01：附加轴可覆盖声骸面板（用于固定防御 0/有值成对卡）；其余字段继承官方 spec。
          ...(ex.echo || {}),
          // ★ v463（M3c）：`ex.er` = 这张附加轴的面板**手填共鸣效率**（单位 %）——
          //   用来造 ER 型门槛的「过门槛 / 不过门槛」成对轴（无惧浪涛之勇「共鸣效率达到250%后 全属性伤害+30%」）。
          //   其余字段与官方 spec 完全一致 ⇒ 两张卡的唯一差别就是 ER 这一维。
          ...(ex.er != null ? { er: ex.er } : {})
        };
    const exPanels = (ex.extraPanels || []).map((p) => panelOf(p).spec);
    const exAll = [exSpecBase].concat(exPanels);
    eng.installPanels(exAll);
    const exChains = (Array.isArray(ex.chains) && ex.chains.length) ? ex.chains : [ex.chain];
    const exTag = ex.tag ? "." + ex.tag : "";
    for (const c of exChains) {
      if (ex.echoPath) eng.useEchoConfig(key); else eng.installPanels(exAll);
      eng.setChain(key, c);
      for (const [mate, mateChain] of Object.entries(ex.mateChains || {})) eng.setChain(mate, mateChain);
      const monOpts = Array.isArray(ex.monsters) && ex.monsters.length
        ? { monsters: ex.monsters, monMode: ex.monMode || 0 } : null;
      const runOpts = { ...(monOpts || {}), ...(ex.axisIn ? { axisIn: ex.axisIn } : {}), ...(ex.hgV != null ? { hgV: ex.hgV } : {}) };
      const rot = eng.runAxis(exRows.map(fullRow), runOpts);
      const hasEvents = exRows.some((r) => r && r.event);
      const card = {
        schema: "ww-baseline/1",
        id: `rotation/${cn}@c${c}${exTag}`,
        chr: cn, key, chain: c, multiChain: exChains.length > 1, extra: true,
        panels: ex.echoPath
          ? [{ chr: cn, spec: exSpecBase, specFrom: "echoConfig", specAtGen: echoCfg }]
          : [{ chr: cn, spec: exSpecBase }].concat(exPanels.map((s) => ({ chr: s.key, spec: s }))),
        rows: exRows,
        ...(monOpts ? { monsters: ex.monsters, monMode: ex.monMode || 0 } : {}),
        ...(ex.mateChains ? { mateChains: ex.mateChains } : {}),
        ...(ex.axisIn ? { axisIn: ex.axisIn } : {}),
        // ★ dmg-r5-reader-cards（2026-12-12）：`hgV` = 轴前预置【偏谐值】槽（引擎原生支持；见 core.runAxis 注释）
        ...(ex.hgV != null ? { hgV: ex.hgV } : {}),
        why: ex.why || (ex.echoPath
          ? `配装通路覆盖轴（链 ${c}）—— 面板取**引擎自己的配装通路**（配装源表手写行 / SET_BY_ELEM 自动配置：${echoCfg.set}），不是官方推荐 spec`
          : `附加输出轴（链 ${c}）—— 专门守「只在链 ${c} 才出现的机制窗口」`),
        expect: {
          cum: Math.round(rot.cum),
          cumRaw: +rot.cum.toFixed(3),
          hits: rot.hits.map((h) => ({ sid: h.sid, idx: h.idx, dmg: +h.dmg.toFixed(3), buffIds: [...new Set(h.buffIds || [])].sort() })),
          hitCount: rot.hits.length,
          effTotal: +(rot.effTotal || 0).toFixed(3),
          ...(hasEvents ? { eventCount: rot.events.length, events: rot.events } : {}),
          ...(monOpts ? { mon: rot.mon } : {})
        },
        verified: "pending",
        verifyNote: "整轴累计按 Math.round 比（与 C5 同口径）；逐命中行按 3 位小数比。"
          + (ex.echoPath
            ? `★ 这张是「配装通路覆盖卡」：面板不来自 panel.spec，而是比较器每次**现读**引擎的配装通路`
              + `（core.useEchoConfig：\`data\\方案-配装.js\` 手写行 → 否则 buildDefaultEchoConfig/SET_BY_ELEM），`
              + `所以改配装源表或 SET_BY_ELEM 会直接让本卡判红（v447 查明此前 862 张卡全走官方 spec、看不见这条通路）。`
              + `生成时的配置见 panels[0].specAtGen（套装 ${echoCfg.set}／武器 ${echoCfg.weaponName || "(未预设，走 DEF_WN 默认专武)"}／${(echoCfg.slots || []).length} 槽）。`
            : "★ 这张是「机制窗口卡」：轴里每一行的时间点都是刻意的（进状态 / 窗口内 / 窗口过期后退出），改轴等于改证明对象")
      };
      const exFile = `${cn}${exTag}@c${c}.json`;
      inheritMarks(card, path.join(ROT_DIR, exFile));   // v443 F2
      writeJson(path.join(ROT_DIR, exFile), card);
      written.push(path.join(ROT_DIR, exFile));
      rotPrinted.push(`${card.id}（链 ${c}，${card.expect.hitCount} 命中 / ${card.expect.cum}）`);
    }
  }

    inheritMarks(card, path.join(CARDS_DIR, cn + ".json"));   // v443 F2：机器不抹人工登记、也不批量降级
  writeJson(path.join(CARDS_DIR, cn + ".json"), card);
  written.push(path.join(CARDS_DIR, cn + ".json"));
  console.log(`✔ ${cn}：面板 1 张 ｜ 单技能 ${card.cases.length} 张（${card.cases.filter(c => c.chainSensitive).length} 条链敏感）｜ 对比 ${card.comps.length} ｜ 注入 ${card.units.length} ｜ 输出轴 ${rotPrinted.length} 条（${rotPrinted.join("、")}）`);
}

// ---- 预设方案卡（两条既有基线的只读镜像）+ 参考轴卡（hidden 方案，权威 = 本卡实测） ----
//   ★ 参考轴批（2026-12-05）：`--plans=<id,id>` 只重生成指定的方案卡（可只跑参考轴那两张），
//     不必为了两张卡把 60 张角色卡全量重生成（全量重生成会刷 60 个文件的 generatedAt/engine 戳记）。
if (!ONLY.length) {
  const want = PLANS_ONLY.length ? PLANS.filter((p) => PLANS_ONLY.includes(p.id)) : PLANS;
  if (PLANS_ONLY.length && want.length !== PLANS_ONLY.length) {
    const miss = PLANS_ONLY.filter((id) => !PLANS.some((p) => p.id === id));
    console.error(`✗ --plans 里有不认识的方案 id：${miss.join("、")}（可选：${PLANS.map((p) => p.id).join(" / ")}）`);
    process.exit(1);
  }
  for (const p of want) {
    const r = eng.planKpi(p.id);
    // 参考轴卡要记「行数 / 末秒」：直接读引擎里已解析好的这条方案（`applyPlan` 之后 PLANS 里带 axis）
    const pv = (eng.api.PLANS || []).find((x) => x && x.id === p.id) || {};
    const axisRows = Array.isArray(pv.axis) ? pv.axis : [];
    const nRows = axisRows.length;
    const lastT = nRows ? axisRows[nRows - 1].t : null;
    const card = {
      schema: "ww-baseline/1",
      id: `rotation/${p.id}`,
      plan: p.id,
      why: p.note + (p.authoritative && nRows
        ? `｜轴 ${nRows} 行 / 末行 ${lastT} 秒 / 命中 ${r.hits} 次 / KPI ${r.kpi}（raw ${r.raw.toFixed(6)}）` : ""),
      expect: { kpi: r.kpi, hitCount: r.hits },
      // ★ 参考轴批：参考轴不是 C5 双基线 ⇒ 这两句由 PLANS 条目逐条给（预设镜像仍用原来的固定文案）
      authoritative: p.authoritative || "test-engine.mjs 的 BASELINE 常量（本卡只是镜像，方便一眼看到是否漂）",
      verified: "pending",
      verifyNote: p.verifyNote || "与 test-engine.mjs C5 的 BASELINE 必须一致；不一致说明基准体系自己的隔离有问题"
    };
    inheritMarks(card, path.join(ROT_DIR, p.id + ".json"));   // v443 F2
      writeJson(path.join(ROT_DIR, p.id + ".json"), card);
    written.push(path.join(ROT_DIR, p.id + ".json"));
    console.log(`✔ ${p.id}：KPI ${r.kpi}（${r.hits} 命中${nRows ? ` / 轴 ${nRows} 行 / 末行 ${lastT} 秒` : ""}）`);
  }
}

// ---- manifest ----
const manifest = {
  schema: "ww-baseline/1",
  generatedAt: new Date().toISOString(),
  engine: engineInfo,
  generator: "baseline-gen.mjs",
  // v374：manifest 永远登记**全部**已有角色（用 --chars 只重生成一部分时不缩表）
  // ★ v451：名单不再来自手写 ROLES —— 直接登记「磁盘上有卡的角色」（= DATA_CHAR_DB 里已出卡的那部分），
  //   这样 `--chars=…` 局部重生成时既不会缩表，也不会把「还没出卡」的派生候选登记进来。
  roles: readAllCards().map((c) => c.chr).sort(),
  counts: {
    panels: readAllCards().length,
    cases: readAllCards().reduce((a, c) => a + (c.cases || []).length, 0),
    comps: readAllCards().reduce((a, c) => a + (c.comps || []).length, 0),
    units: readAllCards().reduce((a, c) => a + (c.units || []).length, 0),
    exempt: readAllCards().reduce((a, c) => a + (c.exempt || []).length, 0),
    rotations: fs.readdirSync(ROT_DIR).filter((f) => f.endsWith(".json")).length
  },
  files: (function () {
    // 覆盖「本次写的 + 磁盘上已有的全部卡」（--chars 局部重生成时也要给全套指纹）
    const all = new Set(written);
    for (const f of fs.readdirSync(CARDS_DIR).filter((x) => x.endsWith(".json"))) all.add(path.join(CARDS_DIR, f));
    for (const f of fs.readdirSync(ROT_DIR).filter((x) => x.endsWith(".json"))) all.add(path.join(ROT_DIR, f));
    all.add(path.join(BASE_DIR, "manifest.json"));
    return [...all].filter((p) => fs.existsSync(p)).sort()
      .map((p) => ({ path: path.relative(WS, p).replace(/\\/g, "/"), sha256: sha256File(p) }));
  })(),
  relock: {
    mode: RELOCK, reason: REASON, at: new Date().toISOString(),
    // v376：重锁留痕 —— 每张**已存在**的卡在被覆盖前后的数值差异（只抽数字路径）
    oldValues: [...written].map(relockDiff).filter(Boolean)
      .map((d) => ({ ...d, changes: d.changes.map((c) => ({ ...c, from: typeof c.from === "number" ? +c.from.toFixed(6) : c.from, to: c.to == null ? null : (typeof c.to === "number" ? +c.to.toFixed(6) : c.to) })) })),
    // 历史：保留最近 10 次重锁的（时间/原因/旧值），不会被下一次重锁覆盖
    history: [
      {
        at: new Date().toISOString(), mode: RELOCK, reason: REASON,
        oldValues: [...written].map(relockDiff).filter(Boolean)
          .map((d) => ({ ...d, changes: d.changes.map((c) => ({ ...c, from: typeof c.from === "number" ? +c.from.toFixed(6) : c.from, to: c.to == null ? null : (typeof c.to === "number" ? +c.to.toFixed(6) : c.to) })) }))
      },
      ...((readJson(path.join(BASE_DIR, "manifest.json")) || {}).relock || {}).history || []
    ].slice(0, 10)
  }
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
function fullRow(r) {
  // lane-cons1：事件行保持 EV1 七字段契约，不补技能行的 mult/times/res/note（更不许补 skill）。
  if (r && r.event) return { ...r };
  return { ...r, mult: null, times: 1, res: r.res || 0, note: r.note || "" };
}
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

/** 维度④ 的解析基座：双爆基数 + 防御常数 + 目标等级（全部从引擎读出，写进卡里当断言依据）
 *  ★ v374 B4 修正：注入卡跑的是 installBare 的**空面板**（武器也清掉了），所以基数只能用角色自身
 *    的 crit/cdm；旧版把「默认专武副词条 wpCrit/wpCdm」加了进去 → 有专武暴击的角色（嘉贝莉娜/奥古斯塔/
 *    尤诺/千咲）公式比值必然对不上（实测 18 张 unit 卡报漂移，全是这个原因，不是引擎错）。
 *  ★ v602（lane-maint）：基座改为**以本卡实测基准伤害为准**（`baseHit` = installBare 后那一击的 hit 读数）。
 *    病灶：`installBare` 只清「面板」，**武器谐振的静态条目照样生效** —— 千般渡带 crit 0.12（重击·承天 6 层）、
 *    驭冕铸雷之权带 defIgnore 0.072×5。旧版只复刻「CHARS 基础 + wpOf 副词条 + 突破」，漏掉谐振这一块 ⇒
 *    公式比值与实测比值必然对不上（景燃 3 条 + 奥古斯塔 1 条只能人工改写，每次全量重生成就被打回）。
 *    现在（数据驱动、不认角色名、不放宽任何闸）：
 *      · `cr` = 实测 `critRate`（引擎已 `min(1, …)` 夹上限，与公式里的 `min(1, …)` 同口径）
 *      · `cd` = 由 `critExp = 1 + min(1,cr)×(cd−1)` 反解 ⇒ 谐振爆伤自动进基座
 *      · `defIgn` = 由 `defF = C/(D×(1−i)+C)` 反解 ⇒ 谐振穿防自动进基座（**只在非 0 时写进卡**，其余卡一字不动）
 *    来源仍以「角色基础 + wpOf 副词条 + 突破」为底，差额单列成「武器谐振/静态」，可逐卡复核；
 *    反解回代与实测 critExp/defF 对不上时把差异写进 `basisNote`（不静默改公式）。
 *    牙齿仍在 `cmpUnit`：`ratio === formulaValue` 硬判 + 基座五项硬闸 —— 本函数只负责把基数算对。
 */
function unitBasis(engine, cn, key, baseHit) {
  // ★ v374 B4：注入卡跑的是 installBare 的**空面板**，武器的 crit/cdm 是否还算进去由 wpOf() 决定，
  //   而 wpOf 读的就是 ECHO_CONFIG → **必须在 installBare 之后**取基数（否则会拿到装面板时的武器）。
  engine.installBare([key]);
  const o = JSON.parse(engine.run(`(function(key){
    var wp = wpOf(key) || {};
    var c = CHARS[key] || {};
    var b = (typeof brkOf === 'function') ? brkOf(key) : {crit:0, cdm:0};
    return JSON.stringify({ baseCrit: c.crit, baseCdm: c.cdm, wpCrit: wp.crit || 0, wpCdm: wp.cdm || 0,
      wpName: wp.name || '',   // ★ v602：空面板下 wpOf 认定的武器 —— 写进基座文案供人工复核谐振来源
      brkCrit: b.crit || 0, brkCdm: b.cdm || 0,
      targetLevel: targetLevel(), targetDefUp: targetDefenseUp(), charTerm: 800 + 8 * 90,
      // ★ v496（D344）：防御项不再在本脚本里复刻「1592 × (等级+120)/220」，直接读引擎唯一出处
      defTermNow: targetDefenseTerm() });
  })(${JSON.stringify(key)})`));
  // ★ v390 B12：突破属性六项里的「暴击 8% / 爆伤 16%」也进 Engine.Damage.hit 的双爆累加器
  //   → 注入卡的公式基数必须跟着算进去（否则 critExp(cr+Δ)/critExp(cr) 与实测比值对不上，49 张卡报漂移）
  const cr0 = +(o.baseCrit + o.wpCrit + o.brkCrit).toFixed(6);   // 旧口径（角色 + 副词条 + 突破）
  const cd0 = +(o.baseCdm + o.wpCdm + o.brkCdm).toFixed(6);
  const C = o.charTerm, D = +o.defTermNow.toFixed(6);
  const h = baseHit || {};
  const rate = Number.isFinite(h.critRate) ? h.critRate : null;
  const exp = Number.isFinite(h.critExp) ? h.critExp : null;
  const dF = Number.isFinite(h.defF) ? h.defF : null;
  const notes = [];
  // ── 双爆：cd 由 critExp 反解（cr 直接用引擎夹过上限的 critRate，与公式 min(1,·) 同口径）
  let cr = cr0, cd = cd0;
  if (rate != null && exp != null) {
    if (rate > 0) {
      cr = +rate.toFixed(6);
      cd = +(1 + (exp - 1) / rate).toFixed(6);
      const back = 1 + Math.min(1, cr) * (cd - 1);
      if (Math.abs(back - exp) > 1e-9) notes.push(`双爆反解回代 ${back.toFixed(9)} ≠ 实测 critExp ${exp}（未采用，保留旧口径 ${cr0}/${cd0}）`);
    } else {
      notes.push(`实测 critRate=0 ⇒ 爆伤无法反解，退回「角色 + 副词条 + 突破」口径 ${cr0}/${cd0}`);
    }
  } else {
    notes.push("调用方没给基准伤害读数 ⇒ 双爆退回「角色 + 副词条 + 突破」口径");
  }
  // ── 无视防御：defF = C/(D×(1−i)+C) ⇒ i = 1 − (C/defF − C)/D（引擎把 i 夹到 0.9 上限）
  let defIgn = 0;
  if (dF != null && dF > 0) {
    const i6 = +(1 - (C / dF - C) / D).toFixed(6);
    const back = C / (D * (1 - Math.min(0.9, i6)) + C);
    if (Math.abs(back - dF) > 1e-9) notes.push(`defF 反解回代 ${back.toFixed(9)} ≠ 实测 ${dF}（取 ${i6}）`);
    if (i6 > 1e-6) defIgn = i6;
  }
  const crExtra = +(cr - cr0).toFixed(6);   // 武器谐振 / 静态条目带出的那一块
  const cdExtra = +(cd - cd0).toFixed(6);
  const wpTag = o.wpName ? `，空面板下 wpOf 武器 = ${o.wpName}` : "";
  return {
    cr, cd,
    // 只在非 0 时写字段：没吃谐振穿防的角色，卡与旧版逐字节相同
    ...(defIgn ? { defIgn, defIgnTotal: `${defIgn}（引擎实测 defF 反解：面板 0 + 武器谐振/静态 ${defIgn}${wpTag}）` } : {}),
    ...(notes.length ? { basisNote: notes.join("｜") } : {}),
    critTotal: crExtra
      ? `${cr}（引擎实测 critRate：角色 90 级基础 ${o.baseCrit} + 空面板下 wpOf 仍带出的武器副词条 ${o.wpCrit} + 突破 ${o.brkCrit} + 武器谐振/静态 ${crExtra}${wpTag}）`
      : `${cr}（角色 90 级基础 ${o.baseCrit} + 空面板下 wpOf 仍带出的武器副词条 ${o.wpCrit} + 突破 ${o.brkCrit}）`,
    cdmTotal: cdExtra
      ? `${cd}（引擎实测反解：基础 ${o.baseCdm} + 武器副词条 ${o.wpCdm} + 突破 ${o.brkCdm} + 武器谐振/静态 ${cdExtra}）`
      : `${cd}（基础 ${o.baseCdm} + 武器副词条 ${o.wpCdm} + 突破 ${o.brkCdm}）`,
    charTerm: C,
    defTerm: D,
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
  // v380 B7：`skill`（技能类型增伤）与 elem 在同一个「增伤区」桶里（dmgMult = 1 + 全伤 + 属性 + 技能类型 + 效应），
  //   所以公式与 elem 完全相同；注入卡不带 type（对所有技能生效），故 x0 就取 base.dmgMult − 1。
  if (zone === "elem" || zone === "deep" || zone === "skill") {
    const x0 = zone === "deep" ? base.deepMult - 1 : base.dmgMult - 1;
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
    // ★ v602（lane-maint）：基座里的「已有无视防御」也必须进公式（武器谐振会带出 0.3 / 0.36），
    //   且引擎把 (defIgn + 虚湮层) 夹在 0.9 上限 —— 公式同一口径，否则谐振角色必然对不上。
    const i0 = b.defIgn || 0;
    const f = (i) => C / (D * (1 - Math.min(0.9, i)) + C);
    const head = i0 ? `defF(${fmt(i0)}+${value})/defF(${fmt(i0)})` : `defF(${value})/defF(0)`;
    return { text: `${head}，defF(i)=${C}/(${D}×(1−i)+${C})`, value: +(f(i0 + value) / f(i0)).toFixed(9) };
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
