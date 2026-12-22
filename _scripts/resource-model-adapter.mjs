#!/usr/bin/env node
/**
 * resource-model-adapter.mjs — 旧资源声明 → 统一资源模型（B1b · **只读迁移适配器**）
 *
 * 性质：**只读**。只从 `data/` 读出旧声明并生成模型包，**不写 `data/`、不改引擎、不碰生产文件**；
 * 产物只落在 `.jxai/tmp/resource-model-dryrun/`（`--out` 可改，但拒绝写进 `data/`）。
 *
 * 依据：`_scripts/resource-model-schema.mjs`（B1a 六实体契约与 `validateModel`）、
 * `_work/resource-mechanics-unified-master-2026-12-11.md` §3.2–§3.6 / §3.14 / §3.15、`_work/dmg-res-model-b1a-integration.md`。
 *
 * 转换面（旧 → 新）：
 *   DATA_STATES.<角色>.res.<键>      → ResourceDef（+ 时刻戳子集升 WindowDef）
 *   DATA_STATES.<角色>.stack.<键>    → ResourceDef{kind:'stack'}（`dur/decay` 模型无字段 ⇒ 进未映射清单）
 *   rules[].gain                     → SourceDef（amount 的确定性只在这里）
 *   rules[].take                     → ConsumerDef{mode:'upTo'|'all'}
 *   rules[].clear                    → ConsumerDef{mode:'clear'}
 *   rules[].set                      → 数值/flag/时刻戳写入（模型**无写原语** ⇒ 逐条进未映射；窗口子集升 WindowDef）
 *   stack.<键>.buff[]（纯线性形）      → PassiveDef{kind:'linear'}
 *   res.<键>.gen:'unknown'           → determinism + AnomalyDef{kind:'genUnknown'}
 *   DATA_AXIS_FIELDS._axis.fields    → AxisInputDef（按本角色实际读取的键取子集）
 *   DATA_AXIS_FIELDS.<角色>.fields   → ui.rowField（B1a 无 RowInputDef）
 *   DATA_AXIS_RES_COL.<角色>         → ui.resCol（找不到同名资源 ⇒ 未映射）
 *   DATA_COND_TERMS.<术语>           → ui.condTerm（同名资源只读引用）
 *
 * 六项**已冻结口径**（本文件是唯一执行点，`FROZEN` 导出给报告与测试引用）：
 *   1. 事件枚举 = 生产数据实际 24 种（旧文档 18 种已过期；见 `deriveEventEnum`）。
 *   2. 乘区词表 = 从现有代码/类型派生（`DATA_ZONES` 的 add∪buffOnly∪sideChannel∪buff）。
 *   3. `scope:'target'` 的**所有 state 类型**都按目标分桶（`bucketOf`；B1d · W-20 裁定 = 引擎 `st.tres` 事实，ADR-8）。
 *   4. flag 只允许布尔写（`set` 必须布尔值/布尔表达式；`gain/take` 一律拒绝）。
 *   5. `param`/`na` 默认关闭，只有显式 `allowGenParamNa` 才放行（与 B1a 的 C13/C2 同一开关）。
 *   6. `gate` 沿用现有表达式语法（旧 `if`/`chainMin`/`gate{res,min}` 翻成既有变量表达式，不造新语法）。
 *
 * B1d 起窗口三处放宽（仍只读）：init `0` 在模型层归一 -99 哨兵（生产数据不改）、`opens[].dur` 收表达式、
 * close-only 窗口用 `open.fromInit`（起点由带负数哨兵的 init 表达式决定）。
 *
 * B1e 起第四处放宽：**开窗写点在引擎内联钩子里**的窗口用 `open.fromEngine` 做 typed 桥接
 * （`hook` + `source{file,line}` + `writes` + `notModeled`），并由 `verifyEngineOpen` **读引擎源码**校验；
 * 桥接只登记「谁打开这个窗」和「哪些行为模型不建模」，**不猜**桶宽/排程/间隔（schema C26 判红）。
 * 桥接还带数据前提（`autoConsume` 与五件 res 都在）——数据一撤就退回 `window.partial`，不静默留假开窗点。
 *
 * 用法：
 *   node _scripts/resource-model-adapter.mjs --dry-run [--out <目录>] [--allow-gen-param-na] [--json]
 *   node _scripts/resource-model-adapter.mjs --selftest [--json]
 *   退出码：0 = 全部包通过 validateModel 且对账 0 差异；1 = 有硬错误；2 = 用法/读数据失败。
 *
 * 导入：
 *   import { loadLegacy, convertCharacter, convertAll, reconcile, deriveEventEnum, deriveZoneEnum, FROZEN } from './resource-model-adapter.mjs';
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { validateModel, collectAxisReads, DEFAULT_SIG_KEYS, KINDS, DECAYS, NEVER_OPEN_SENTINEL, NEG_SENTINEL } from './resource-model-schema.mjs';

// ────────────────────────────────────────────────────────────── 冻结口径

/**
 * 六项冻结口径。`enforced` 写「哪段代码/哪个校验真正吃得到」，报告直接引用这段，
 * 避免出现「写了口径但没人执行」的哑口径。
 */
export const FROZEN = [
  {
    id: 'F1-event-enum',
    title: '事件枚举 = 生产数据实际 24 种',
    decision: '`on` 只接受生产数据里真实出现的 24 种（DATA_STATES.rules 18 种 ∪ DATA_DUET.gates 6 种）；旧文档的 18 种按过期处理。',
    enforced: 'deriveEventEnum() → validateModel(bundle, { eventEnum }) 的 SCHEMA 硬校验；未知 `on` 在适配器侧先报 ADAPTER.EVENT_UNKNOWN。',
    note: '引擎另有 `switchTarget`（EVENT_KINDS 第 6 类）当前 0 条声明使用：不在 24 种内，写了会被拒（要扩枚举须显式改口径）。',
  },
  {
    id: 'F2-zone-enum',
    title: '乘区词表从现有代码/类型派生',
    decision: '`zone` 词表 = `data/枚举-乘区.js` 的 DATA_ZONES 中 add ∪ buffOnly ∪ sideChannel ∪ buff（removed 表不复活）。',
    enforced: 'deriveZoneEnum() → validateModel(bundle, { zoneEnum }) 的 SCHEMA 硬校验（未知乘区判红）。',
    note: '不维护第二份词表：词表加了新乘区，适配器自动跟上。',
  },
  {
    id: 'F3-target-bucket',
    title: 'scope:target 的所有 state 类型都按目标分桶（W-20 裁定）',
    decision: '旧 `targetScoped:true` → `scope:"target"`；**energy/stack/count/flag/form/internal/window 一律按目标分桶**（bucket=perTarget）。',
    enforced: 'bucketOf() 的产物写进每条资源的 `legacy.notes`；B1a 的 ACCOUNT 侧不另设「非数值不分桶」分支。',
    note: 'B1d 裁定（ADR-8）：引擎事实 —— `_set` 只看 `resDef[rid].targetScoped`，flag/时刻戳与数值资源一样写进 `st.tres[key]`，读侧 `_targetResView`/`_targetResValue` 也按同一把 key 取；模型若只对数值资源分桶，会与引擎账本不符。原 targetScoped.nonNumeric（千咲 3 条）随之清零。',
  },
  {
    id: 'F4-flag-bool',
    title: 'flag 只允许布尔写',
    decision: '`kind:"flag"` 的资源：`set` 必须是布尔字面量或布尔表达式；`gain/take` 一律拒绝（flag 不参与数值写）。',
    enforced: 'assertFlagWrites() + B1a C8；违规先报 ADAPTER.FLAG_NUMERIC_WRITE（不等 validateModel）。',
    note: '景燃 `lx` 的 1/1/0 已在 B1d 按派单改成 true/true/false（引擎 `_set` 对 flag 走 `!!v` ⇒ 逐位等价，由 test-engine/baseline 证明 0 漂移）；本类保留为回归护栏，现库应为 0 条。',
  },
  {
    id: 'F5-param-na',
    title: 'param / na 默认关闭',
    decision: '`gen` 默认只认 known|unknown；`param`/`na` 只有显式 `--allow-gen-param-na` 才放行（与 B1a C13/C2 同一开关）。',
    enforced: 'convertCharacter({ allowGenParamNa })：关闭时 param/na 先报 ADAPTER.GEN_PARAM_DISABLED；开启时交给 validateModel 的 C13/C2 复核。',
    note: '现库 0 条 param/na —— 关闭是默认档，不是「数据里没有所以不管」。',
  },
  {
    id: 'F6-gate-expression',
    title: 'gate 沿用现有表达式语法，不造新语法',
    decision: '旧 `if`（已有表达式）、`chainMin`（→ `chain >= N`）、`gate:{res,min}`（→ `res.<键> >= <min>`）统一翻成**既有变量表达式**，不使用新 DSL。',
    enforced: 'gateExprs()：产物只用旧库已在用的变量（`res./chain/mode/target/removed` 等）；表达式里的 `res.<键>` 由 B1a REF 再校验一次。',
    note: '旧 `gate:{res,min}` 是结构化简写、不是表达式；翻译保留 `>=` 语义（`min` 非正时退化为 `> 0`）。',
  },
];

// ────────────────────────────────────────────────────────────── 常量

/** 与 schema-check 同一份数据清单（只读载入用）。 */
export const DATA_FILES = [
  '角色-面板.js', '角色-技能.js', '增益-BUFFS.js', '武器-数据.js', '声骸-套装.js', '枚举-效应.js',
  '枚举-乘区.js', '枚举-声骸.js', '效应-倍率.js', '机制-状态.js', '机制-修正.js', '方案-预设.js',
  '方案-配装.js', '声骸-推荐.js', '怪物-数据.js', '_manifest.js',
];

/** 适配器硬错误码（fail-fast；报告里逐条列出，退出码 1）。 */
export const ADAPTER_CODES = {
  DATA_LOAD: 'ADAPTER.DATA_LOAD',
  SCHEMA: 'ADAPTER.SCHEMA',
  KIND_AMBIGUOUS: 'ADAPTER.KIND_AMBIGUOUS',
  KIND_UNKNOWN: 'ADAPTER.KIND_UNKNOWN',
  TARGET_NOT_RESOURCE: 'ADAPTER.TARGET_NOT_RESOURCE',
  FLAG_NUMERIC_WRITE: 'ADAPTER.FLAG_NUMERIC_WRITE',
  EVENT_UNKNOWN: 'ADAPTER.EVENT_UNKNOWN',
  ZONE_UNKNOWN: 'ADAPTER.ZONE_UNKNOWN',
  AXIS_UNDECLARED: 'ADAPTER.AXIS_UNDECLARED',
  GEN_PARAM_DISABLED: 'ADAPTER.GEN_PARAM_DISABLED',
  GEN_UNKNOWN_NO_WHY: 'ADAPTER.GEN_UNKNOWN_WITHOUT_WHY',
  GEN_UNKNOWN_NO_SOURCE: 'ADAPTER.GEN_UNKNOWN_WITHOUT_UNKNOWN_SOURCE',
  MODEL_INVALID: 'ADAPTER.MODEL_INVALID',
  ENGINE_OPEN_DRIFT: 'ADAPTER.ENGINE_OPEN_DRIFT',
};

/** B1e：引擎源文件（开窗钩子的证据来源；`_scripts/_inline.js` 是它的旧摘录，不作为证据）。 */
export const ENGINE_FILE = '鸣潮伤害模拟器.html';

/**
 * B1e：**引擎内联开窗的 typed 桥接登记表**（当前只有一条）。
 *
 * 为什么是桥接而不是数据规则：`_consumeArm` 的判据里有两个只有引擎才看得见的字段
 * （`ev.consumeTick` / `ev.seqTick` —— 规则 `if` 的 env 只给 `auto`），并且它同时**往同一遍遍历插回运行时行**
 * （`_consumePush` → `spliceRuntimeEvents`），模型没有运行时排程原语。硬拆成「数据写 arm + 引擎排程」
 * 会得到两个真相（手写 r02 轴行、tick 行会各自走一套手臂逻辑）。所以模型只登记：
 * 「开窗点 = 这个 hook 的这一行；它写了哪些键；哪些行为模型**不建模**」，并逐条**读源码校验**。
 *
 * `requires` = 桥接成立的数据前提（fail-closed）：数据里 `autoConsume` 还在、且 `res` 里五件都还在，
 * 桥接才生效；数据一撤，桥接自动失效、窗口退回 `window.partial`（不静默保留一个假开窗点）。
 */
export const ENGINE_OPEN_BRIDGES = [
  {
    chr: '心',
    rid: 'chilingArm',
    hook: '_consumeArm',
    // ★ dmg-jingran-yinghuo（2026-12-12）：行号 11803 → 11842 —— 本批在 `_evInfo` 后面插了 `_castKeyOf`
    //   （`oncePerAction` 的施放身份）共 39 行，钩子定义整体下移；证据行号必须同步（留旧行号 = 证据错位，D-类硬错误）。
    // ★ fix-append-beforehit（2026-12-12）：行号 11842 → 11861 —— 本批把 `hitAdds` 的 `beforeHit` 档拆成
    //   「数值贡献 / 结算簿记」两截（`_bhSettle`），在它之前插了 19 行注释与代码，钩子定义整体下移 19 行。
    //   证据行号必须同步（adapter 的 ENGINE_OPEN_DRIFT 会抓，留旧行号 = 证据错位）。
    // ★ dmg-g6-readers（2026-12-12）：行号 11861 → **11868** —— 本批在 `TL.preloadBuffs` 里加了
    //   `if (b.resGate) continue;`（7 行：含 6 行注释与 1 行判据），`_consumeArm` 整体下移 7 行。
    //   证据行号必须同步（同上：留旧行号 = 证据错位）。
    // ★ dmg-r6-governance（2026-12-12）：行号 11868 → **11869** —— H4 在 `monAbsorbHit` 增加
    //   `dmgVal>0` 守卫 1 行，`_consumeArm` 整体下移 1 行；证据行号必须同步。
    // ★ dmg-queue-k1-pilot（2026-12-12）：行号 11869 → **11927** —— K1（牌型队列）在 `_seqOf` / `_seqInit` /
    //   `_seqPush` 三处扩写 + 新增 `_seqConvert` + `seedAxis` 同步重铺 + 结果新增 `seq` 视图，共 +58 行；
    //   证据行号必须同步（adapter 的 ENGINE_OPEN_DRIFT 会抓）。
    // ★ suisui-energy-formula（2026-12-12）：行号 11927 → **11957**（+30） —— 本批给 `AxisIn` 补 `provided(key)`
    //   （「显式 0 与未填」的唯一判据，穗穗【水云息】/【芳菲信】的公式默认 + 手填覆盖要用它），
    //   并把判据绑进表达式 env（`_noAxisProvided` / `window.__axisProvided` / `_fn` 形参 `axisProvided`
    //   / `_env` 的 `axisProvided: _axisProvidedExpr`）——共 +30 行，`_consumeArm` 定义整体下移；
    //   证据行号必须同步。
    source: { file: ENGINE_FILE, line: 11957 },
    // ★ parallel/event-dodge-success（2026-12-12）：行号 11957 → **12038**（+81） —— 本批在行内管线里插了
    //   「派生前置事件」的调用点（`Mech.actionEvents` ＋ 注释共 81 行，位置在 `_consumeArm` 之前），
    //   钩子定义整体下移 81 行；证据行号必须同步（adapter 的 ENGINE_OPEN_DRIFT 会抓，留旧行号 = 证据错位）。
    // ★ buff-model-p3p4（2026-12-13）：行号 12038 → **12051**（+13）—— 实例生命周期与逐击贡献回读插入
    //   命中管线，`_consumeArm` 定义整体下移 13 行；只更新证据行号，不改桥接语义。
    // ★ lily-integration（2026-12-15）：行号 12051 → **12063**（+12）—— 原生引擎新增「茜染怀想之花」
    //   治疗触发窗口（`_healSetWindows` 一个分支）共 +12 行，`_consumeArm` 定义整体下移；只同步证据行号。
    // ★ lily-duet-mechanics（2026-12-15）：行号 12063 → **12110**（+47）—— 本批新增莉莉/同奏辅助
    //   生命周期、同奏挂钩与响应变奏替换；`_consumeArm` 定义整体下移，只同步证据行号。
    // ★ 2026-12-15 三角色机制修复批：行号 12110 → **12143**（+33）—— `Engine.Damage.hit` 的 `_hbOf`
    //   纳入生效中的 zone:harm buff（+14 行）与 `TL.harmStep` 接入响应倍率 buff（+19 行），`_consumeArm`
    //   定义整体下移；只同步证据行号。
    source: { file: ENGINE_FILE, line: 12215 },
    writes: ['chilingArm'],
    // 只点名**这个钩子**做了、而模型面表达不了的三件（世代票/到期清层在 `_consumeExpire` 等别的钩子里，
    // 不属于本开窗点的「不建模」范围 —— 校验器就是靠这条把「顺手多写」抓出来）。
    notModeled: ['bucket', 'schedule', 'emitRow'],
    requires: { autoConsumeStack: 'chiling', resDeclared: ['chiling', 'chilingUntil', 'chilingGainSec', 'chilingNext', 'chilingGen'] },
    why: '原文（1311.json skill[3]「敕令」段）「队伍中在场角色造成伤害后，心将在后续3秒内自动消耗【敕令】，'
      + '该效果每秒至多获得1次，重复获得时刷新该效果持续时间」⇒ 开窗（arm = t + 3）与固定秒桶、首次消费排程'
      + '都在 `_consumeArm` 一处完成；数据层只有关窗写点（转相 / down 写 -1）',
  },
];

/** `notModeled` 词表 → 钩子正文里必须能看见的标记（看不见就是登记过期，判 drift）。 */
const NOT_MODELED_EVIDENCE = {
  bucket: /Math\.floor\s*\(\s*t\s*\/|bucket/i,
  schedule: /_consumePush|spliceRuntimeEvents/,
  generation: /chilingGen|generation|Gen\b/,
  expiry: /_consumeExpire|Expire/,
  emitRow: /consumeTick|excludeSelf|_isEmitRow/,
};

/** 时刻戳类资源的键名线索（与总账 §4.1 同一张表；不是充分条件，还要时间写点/哨兵佐证）。 */
export const TIMESTAMP_KEY = /(Until|Last|At|From|Start|Done|Used|Ok|Ready)$/;
const TIMESTAMP_LABEL = /(时刻|时间|窗口|截止|到期|起点|结束|失效)/;
/** 「冷却/下次可用」类标签只有**配上时间写点**才算时刻戳（否则「冷却层数」这类计数会被误判成 form）。 */
const TIMEY_LABEL = /(冷却|下次|可触发|可获得|可消耗|可召唤)/;
/** `t` 作为独立变量出现（`res.stk > 0 ? res.winStart : t` 也算）。 */
const TIME_VAR = /(^|[^\w.$])t([^\w]|$)/;
/** 开窗写法：`t + N`（N 为字面量）。 */
const OPEN_EXPR = /^\s*t\s*\+\s*([\d.]+)\s*$/;
/** 保留式开窗：`max(res.<键>, t + N)`（已在窗内不刷新）。 */
const KEEP_EXPR = /^\s*max\(\s*res\.([^\s,()]+)\s*,\s*t\s*\+\s*([\d.]+)\s*\)\s*$/;
/** 保留式开窗（条件写法，与运行时 `_rmOpenSpecOf` 的同名分支逐字同源）：
 *  `t <= res.<键> ? res.<键> : t + N` —— 窗内**保持原截止时刻**、过期才开 N 秒（比 max 写法更严：不延长）；
 *  引用键必须是被写的这个资源本身（与 max 写法同一约束）。 */
const KEEP_TERNARY = /^\s*t\s*<=\s*res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*\?\s*res\.\1\s*:\s*t\s*\+\s*([\d.]+)\s*$/;
/** `axisVal('<key>')` 单独成值 = 生成量未知。 */
const AXIS_ONLY = /^\s*axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)\s*$/;

/** 旧字段 → 新位置（报告与 `legacy-to-model.json` 的字段表；`transform` 说明怎么搬的）。 */
export const FIELD_MAP = [
  { legacy: 'res.<键>', model: 'resources[].id/chr/key', transform: 'id = "<角色>.<键>"，键不改名（指纹/存档不断链）' },
  { legacy: 'label', model: 'label', transform: '直搬（必填）' },
  { legacy: 'max: number', model: 'max{mode:"const",value}', transform: '数值直搬' },
  { legacy: 'max: string', model: 'max{mode:"expr",value}', transform: '表达式直搬（允许读 res.，如赞妮 yan）' },
  { legacy: 'max（flag/internal/form）', model: '—', transform: '丢弃（B1a C1：非数值资源不得有 max）' },
  { legacy: 'init: 0', model: 'init{mode:"zero"}', transform: '零值档' },
  { legacy: 'init === max', model: 'init{mode:"full"}', transform: '默认满值档（仅数值资源）' },
  { legacy: 'init: number', model: 'init{mode:"const",value}', transform: '常量档' },
  { legacy: 'init: string', model: 'init{mode:"expr",value}', transform: '表达式档（C15：不得读 res.）' },
  { legacy: 'flag: true', model: 'kind:"flag" + init{const,boolean}', transform: '布尔资源（C1：无 max）' },
  { legacy: 'internal: true', model: 'kind:"internal" + ui.internal', transform: '内部簿记（不进满值/异常）' },
  { legacy: 'chainMin', model: 'unlock.chainMin', transform: '直搬（唯一门）' },
  { legacy: 'onlyMode', model: 'unlock.onlyMode', transform: '直搬' },
  { legacy: 'gen / genWhy', model: 'determinism.gen / determinism.why', transform: '缺省→known；unknown 必须带非空 why（C13）' },
  { legacy: 'skillPool: true', model: 'pool.skillPool', transform: '直搬（C9：数值 + label + max）' },
  { legacy: 'targetScoped: true', model: 'scope:"target"', transform: '按目标分桶（F3）' },
  { legacy: 'note', model: 'note', transform: '直搬（散文，不参与 axisVal 扫描）' },
  { legacy: 'initFromAxis[键]', model: 'ui.rowField', transform: '直搬；与 DATA_AXIS_FIELDS.<角色>.fields 对账' },
  { legacy: 'DATA_AXIS_RES_COL.<角色>', model: 'ui.resCol', transform: '按 label 找同名资源；找不到进未映射' },
  { legacy: 'DATA_COND_TERMS.<术语>', model: 'ui.condTerm', transform: '同名资源只读引用（C11）；`_deprecated` 进未映射' },
  { legacy: 'rules[].gain', model: 'SourceDef.amount', transform: 'const / expr / unknown（axisVal 单独成值）' },
  { legacy: 'rules[].take', model: 'ConsumerDef{mode:"upTo"|"all"}', transform: 'take 语义 = min(当前, N)（引擎 `_steps`+`_set`）⇒ upTo；"all" → all' },
  { legacy: 'rules[].clear', model: 'ConsumerDef{mode:"clear"}', transform: '清零（与 all 的「消耗量」语义分开）' },
  { legacy: 'rules[].if', model: 'SourceDef/ConsumerDef.gate[]', transform: '既有表达式直搬（F6）' },
  { legacy: 'rules[].chainMin', model: 'gate[] + "chain >= N"', transform: '既有变量表达式（F6）' },
  { legacy: 'rules[].gate{res,min}', model: 'gate[] + "res.<键> >= <min>"', transform: '结构化简写 → 既有表达式（F6）' },
  { legacy: 'rules[].set', model: 'stateWrites[]', transform: 'B1c：赋值型写原语（set/add/take/clear），flag 布尔 / 数值分型；窗口写点带 role=open|refresh|close|stamp' },
  { legacy: 'rules[].set（数值/flag/form）', model: '—', transform: '唯一例外：flag 的数值写（F4 拒绝，登记 flag.numericWrite）' },
  { legacy: 'rules[].set（t + N / max(res, t+N) / -1、0 关窗）', model: 'WindowDef.opens[]/refresh/close + StateWriteDef.role', transform: '收窄后升窗：多条开窗、带 if、非命中触发都可表达；init 必须是负数哨兵' },
  { legacy: 'stack.<键>', model: 'resources[].kind:"stack"', transform: 'max/label/mode 直搬；B1c 起 dur/decay 进 resources[].stack' },
  { legacy: 'stack.<键>.dur / decay', model: 'resources[].stack.dur / .stack.decay', transform: 'B1c 新字段（dur:{mode,value}、decay ∈ refresh|layer|none|tick）' },
  { legacy: 'stack.<键>.buff[].per/zone', model: 'passives[]（linear）', transform: 'B1c 起支持 min/gate/onlySkills/onlyTypes/type/forChr/who/presence/elemType/effect 修饰' },
  { legacy: 'stack.<键>.buff[].value + if + who', model: 'passives[]（conditional）', transform: 'B1c 新档：条件成立给固定值（不随层数放大）' },
  { legacy: 'rules[].anyChr', model: 'sources/consumers/stateWrites[].anyChr + attribution.by="anyChr"', transform: 'B1c 新归属：队伍中任意角色触发，收益记给资源持有者（C21 双向）' },
  { legacy: 'rules[].take.icd', model: 'consumers[].icd', transform: 'B1c 新字段（清宵 jue 的 1 秒 ICD）' },
  { legacy: 'rules[].if / chainMin / gate（消耗侧）', model: 'consumers[].gate[]', transform: 'B1c 新字段：消耗侧的门不再只写进 note' },
  { legacy: 'res.<键>.passive', model: 'readers[]', transform: '旧条目只有散文（what/kind），缺 threshold/per/zone ⇒ 未映射（1 条，待裁）' },
  { legacy: 'DATA_AXIS_FIELDS._axis.fields[]', model: 'axisInputs[]', transform: '按本角色实际读取的键取子集；label/opts/unit 进未映射' },
  { legacy: 'DATA_RES_GAIN.<角色>', model: 'resGain{branches, window}', transform: 'B1c 新实体：normal/coop 两支 + 「同类每 N 秒」窗口规则' },
  { legacy: 'DATA_STATES_GENERIC[]', model: 'scope:"generic" 的模型包', transform: 'B1c 新实体：whenSet/instantiate + 自带 res/stack/rules；无资源的块进 genericRule.outOfFace' },
  { legacy: 'DATA_AXIS_RES_COL.<角色>（无同名 res）', model: 'manualFields[]', transform: 'B1c 新实体：id=<角色>.resCol，label/kind/why 直搬' },
];

/** 未映射类别（报告按此分组）。
 *  `blocksB1c`：这条缺口是否还要 B1c 补模型字段（B1c 已补的类别整类消失）。
 *  `nature`：unmapped（模型仍缺）｜ambiguous（真歧义）｜pending（待 Wu 裁定）｜beyond-model（超出资源模型面）｜data-defect（数据卫生，不改生产数据）。
 */
export const UNMAPPED_CLASSES = [
  { code: 'rule.op.outOfResourceFace', blocksB1c: false, nature: 'beyond-model', desc: '乘区/Buff/追加段/序列/治疗等非资源原语（不在资源模型面）' },
  { code: 'genericRule.outOfFace', blocksB1c: false, nature: 'beyond-model', desc: '通用块里只有乘区/Buff/追加段规则（没有资源实体）—— 逐规登记，不硬造实体' },
  { code: 'flag.numericWrite', blocksB1c: false, nature: 'data-defect', desc: 'flag 被数值 set 写（F4 拒绝；B1d 已把景燃 lx 的 1/1/0 改成 true/true/false，现库应为 0 条，保留作回归护栏）' },
  { code: 'window.partial', blocksB1c: true, nature: 'pending', desc: '窗口候选但数据层没有开窗写点（开窗点在引擎内联且**没有** open.fromEngine 桥接登记）—— init 0 归一 -99、动态时长、close-only(fromInit)、引擎内联(fromEngine，B1e) 均已可表达' },
  { code: 'stack.buff.shape', blocksB1c: true, nature: 'ambiguous', desc: 'stack.buff 形状模型仍表达不了（无 per 也无 value / per+value 双算 / 未知键）' },
  { code: 'passive.legacyProse', blocksB1c: false, nature: 'out-of-scope', desc: '旧 res.passive 散文：能机械核对出「已由现有 rules/stack 结构化」的登记在此（不另挂 PassiveDef，避免与 stack.buff 双算）；核不出的仍逐条写缺哪件套' },
  { code: 'resGain.noResource', blocksB1c: true, nature: 'ambiguous', desc: 'DATA_RES_GAIN 指向的【资源】在本角色没有同名声明' },
  { code: 'resCol.ambiguous', blocksB1c: true, nature: 'ambiguous', desc: '资源列 label 命中多条资源' },
  { code: 'targetScoped.nonNumeric', blocksB1c: false, nature: 'out-of-scope', desc: 'B1d 起不再产出：W-20 裁定按引擎 st.tres 事实，所有 state 类型都按目标分桶（ADR-8）' },
  { code: 'reader.expression', blocksB1c: false, nature: 'out-of-scope', desc: 'add/use/if/set 里的资源读取未抽成 PassiveDef（属乘区面，B1d 按表达式抽 198 处）' },
  { code: 'axisInput.extraFields', blocksB1c: false, nature: 'out-of-scope', desc: 'AxisInputDef 无 label/opts/unit 字段（UI 文案丢失）' },
  { code: 'condTerm.deprecated', blocksB1c: false, nature: 'out-of-scope', desc: '条件术语已 `_deprecated`（迁移时物理删除或留待下一批）' },
  { code: 'phase.synthetic', blocksB1c: false, nature: 'out-of-scope', desc: '非命中事件的 phase 由引擎缺省派生（pre），模型仍要求必填' },
  { code: 'per.derived', blocksB1c: false, nature: 'out-of-scope', desc: '旧规则无 per 字段，按 on 派生（hit→hit，事件→action）' },
  { code: 'determinism.inferred', blocksB1c: false, nature: 'ambiguous', desc: '旧声明缺 gen，但来源里有 axisVal ⇒ 包内派生 unknown（来源聚合，不是猜）' },
  { code: 'res.max.dropped', blocksB1c: false, nature: 'out-of-scope', desc: 'C1 要求非数值资源不得有 max，旧哨兵值被丢弃（值仍留在 legacy.notes/未映射明细）' },
];

// ────────────────────────────────────────────────────────────── 小工具

class AdapterError extends Error {
  constructor(code, at, message) {
    super(message);
    this.name = 'AdapterError';
    this.code = code;
    this.at = at || '';
  }
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const present = (v) => v !== undefined && v !== null;
const typeName = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const clone = (v) => (v === undefined ? undefined : structuredClone(v));
const sortedUnique = (a) => [...new Set(a)].sort();
const asArray = (v) => (Array.isArray(v) ? v : []);

function reqString(v, code, at, what) {
  if (typeof v !== 'string' || !v.trim()) {
    throw new AdapterError(code, at, `${what} 必须是非空字符串（当前 ${typeName(v)}：${JSON.stringify(v)}）`);
  }
  return v;
}

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const countBy = (list) => list.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m; }, {});

// ────────────────────────────────────────────────────────────── B1e：引擎内联开窗的证据校验

/** 从 `openIdx` 的 `{` 起做括号配平（跳过字符串/模板/注释），返回整段花括号。 */
function blockOf(text, openIdx) {
  let depth = 0;
  let i = openIdx;
  let mode = null;
  let quote = '';
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (mode === 'line') { if (c === '\n') mode = null; i++; continue; }
    if (mode === 'block') { if (c === '*' && n === '/') { mode = null; i += 2; continue; } i++; continue; }
    if (mode === 'str') {
      if (c === '\\') { i += 2; continue; }
      if (c === quote) mode = null;
      i++; continue;
    }
    if (c === '/' && n === '/') { mode = 'line'; i += 2; continue; }
    if (c === '/' && n === '*') { mode = 'block'; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') { mode = 'str'; quote = c; i++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return { start: openIdx, end: i + 1 }; }
    i++;
  }
  return { start: openIdx, end: text.length };
}

/** 钩子的**定义**行（1 基）：`const x = function` / `function x(` / `x = (`。 */
function hookDefLines(text, hook) {
  const esc = escapeRe(hook);
  const nameRe = new RegExp(`(^|[^A-Za-z0-9_$])${esc}([^A-Za-z0-9_$]|$)`);
  const defRe = new RegExp(`(function\\s+${esc}\\s*\\(|${esc}\\s*=\\s*(?:function|\\())`);
  const out = [];
  text.split('\n').forEach((line, i) => { if (nameRe.test(line) && defRe.test(line)) out.push(i + 1); });
  return out;
}

/**
 * B1e：校验一条 `open.fromEngine` 桥接的**证据**（读引擎源码，不看声明）。
 *
 * 三件事都必须能在源码里看见：
 *   ① 钩子定义就在登记的那一行（行号漂了报 drift，并给出实际行号 —— 不许留旧行号）；
 *   ② `writes` 里每个键在钩子正文里真的被**开窗式**写过（`"键", …, t + …`；只关窗不算）；
 *   ③ `notModeled` 里每项在正文里都有对应标记（登记过期 = 声称「不建模」的东西已经不在了）。
 *
 * @returns {{ok:boolean, errors:Array<{code:string,at:string,message:string}>, evidence:object|null}}
 */
export function verifyEngineOpen(engine, bridge) {
  const at = `${bridge.chr}.${bridge.rid}.open.fromEngine`;
  const errors = [];
  const push = (message) => errors.push({ code: ADAPTER_CODES.ENGINE_OPEN_DRIFT, at, message });
  if (!engine || typeof engine.text !== 'string' || !engine.text) {
    push(`证据文件 ${bridge.source.file} 没有载入（loadLegacy 读不到它）—— hook 与行号无从校验`);
    return { ok: false, errors, evidence: null };
  }
  if (engine.file !== bridge.source.file) {
    push(`证据文件不一致：登记 ${bridge.source.file}，实际载入 ${engine.file}`);
  }
  const defined = hookDefLines(engine.text, bridge.hook);
  if (defined.length === 0) {
    push(`引擎里找不到钩子 ${bridge.hook} 的定义（function/闭包赋值）—— 开窗点已改名或删除，桥接失效`);
    return { ok: false, errors, evidence: null };
  }
  if (!defined.includes(bridge.source.line)) {
    push(`钩子 ${bridge.hook} 的定义现在在第 ${defined.join(' / ')} 行，登记写的是第 ${bridge.source.line} 行`
      + ' —— 请更新 ENGINE_OPEN_BRIDGES 的 source.line（留旧行号等于证据错位）');
  }
  const defLine = defined.includes(bridge.source.line) ? bridge.source.line : defined[0];
  const lines = engine.text.split('\n');
  let offset = 0;
  for (let i = 0; i < defLine - 1 && i < lines.length; i++) offset += lines[i].length + 1;
  const braceAt = engine.text.indexOf('{', offset);
  const block = braceAt < 0 ? null : blockOf(engine.text, braceAt);
  const body = block ? engine.text.slice(block.start, block.end) : '';
  if (!body) {
    push(`钩子 ${bridge.hook} 的正文取不到（第 ${defLine} 行之后没有成对花括号）`);
    return { ok: false, errors, evidence: null };
  }
  for (const key of bridge.writes) {
    const openWrite = new RegExp(`["']${escapeRe(key)}["'][^;\\n]*t\\s*\\+`);
    if (!openWrite.test(body)) {
      push(`钩子正文里没有「${key} = t + …」这样的开窗写（只关窗/只记录都不算开窗点）`);
    }
  }
  for (const token of bridge.notModeled) {
    const re = NOT_MODELED_EVIDENCE[token];
    if (!re) { push(`notModeled 词 "${token}" 没有证据规则 —— 词表与校验脱节`); continue; }
    if (!re.test(body)) push(`notModeled 声明了 "${token}"，但钩子正文里看不到对应标记（${re}）—— 登记过期`);
  }
  return {
    ok: errors.length === 0, errors,
    evidence: {
      file: bridge.source.file, line: defLine, hook: bridge.hook,
      writes: [...bridge.writes], notModeled: [...bridge.notModeled],
      bodyLines: body.split('\n').length,
    },
  };
}

/** 转换时的 fail-fast 版本：证据校验不过就硬错误（不带病产出模型包）。 */
function assertEngineOpen(engine, bridge) {
  const r = verifyEngineOpen(engine, bridge);
  if (!r.ok) {
    throw new AdapterError(ADAPTER_CODES.ENGINE_OPEN_DRIFT, `${bridge.chr}.${bridge.rid}`,
      r.errors.map((e) => e.message).join('；'));
  }
  return r.evidence;
}

/** 桥接的数据前提（fail-closed）：`autoConsume` 还在、五件 `res` 还在、init 是常量负哨兵。 */
function bridgeApplies(bridge, resDefs, legacy) {
  const state = (legacy.states || {})[bridge.chr] || {};
  const ac = state.autoConsume;
  if (!isObj(ac) || String(ac.stack) !== bridge.requires.autoConsumeStack) return false;
  for (const k of bridge.requires.resDeclared) if (!isObj(resDefs[k])) return false;
  const def = resDefs[bridge.rid];
  if (!isObj(def)) return false;
  const init = def.init;
  return typeof init === 'number' && Number.isFinite(init) && init <= -1;
}

// ────────────────────────────────────────────────────────────── 载入旧声明

/**
 * 载入引擎源码（`open.fromEngine` 的证据；B1e）。
 * 文件不存在时返回 null（桥接会报 drift，而不是假装校验过）。
 */
function loadEngineSource(ws, file = ENGINE_FILE) {
  const full = path.join(ws, file);
  try {
    const text = fs.readFileSync(full, 'utf8');
    return { file, abs: full, text, lineCount: text.split('\n').length };
  } catch {
    return null;
  }
}

/**
 * 用与 schema-check 相同的 vm 沙箱载入 `data/*.js`（只读；不执行任何写盘代码）。
 * 返回旧声明的只读视图（不做任何转换）。
 */
export function loadLegacy(ws, { files = DATA_FILES } = {}) {
  const ctx = { window: {}, console };
  vm.createContext(ctx);
  const loaded = [];
  const missing = [];
  for (const f of files) {
    const full = path.join(ws, 'data', f);
    try {
      vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: f });
      loaded.push(f);
    } catch (e) {
      missing.push({ file: f, message: e.message });
    }
  }
  const W = ctx.window || {};
  if (!W.DATA_STATES || !isObj(W.DATA_STATES)) {
    throw new AdapterError(ADAPTER_CODES.DATA_LOAD, 'data/机制-状态.js',
      `载入后没有 window.DATA_STATES（缺失：${missing.map((m) => m.file).join('、') || '无'}）`);
  }
  return {
    ws,
    loaded,
    missing,
    // B1e：引擎源码 = `open.fromEngine` 桥接的**证据**（只读一次；`_scripts/_inline.js` 是旧摘录，不作证据）。
    engine: loadEngineSource(ws),
    states: W.DATA_STATES,
    statesGeneric: asArray(W.DATA_STATES_GENERIC),
    axisFields: W.DATA_AXIS_FIELDS || {},
    axisResCol: W.DATA_AXIS_RES_COL || {},
    resGain: W.DATA_RES_GAIN || {},
    condTerms: W.DATA_COND_TERMS || {},
    axisRowInputs: W.DATA_AXIS_ROW_INPUTS || {},
    fields: asArray(W.DATA_FIELDS),
    duet: W.DATA_DUET || {},
    zones: W.DATA_ZONES || {},
    // ★ B5a：近似项表（DATA_APPROX.items）—— 表达式 `approxV('<id>', …)`/`approx('<id>')` 的声明口。
    approx: W.DATA_APPROX || {},
  };
}

// ────────────────────────────────────────────────────────────── 口径派生（F1 / F2）

/**
 * F1：事件枚举 = 生产数据实际出现的 `on`（DATA_STATES.rules ∪ DATA_DUET.gates）。
 * 旧文档写的 18 种只是「DATA_STATES 面」的口径，漏了同奏门（cap/gain/respond/cast/perStack/stacks）6 种 ⇒ 24。
 */
export function deriveEventEnum(legacy) {
  const states = legacy.states || {};
  const fromRules = new Map();
  for (const chr of Object.keys(states)) {
    for (const rule of asArray(states[chr] && states[chr].rules)) {
      if (present(rule.on)) fromRules.set(rule.on, (fromRules.get(rule.on) || 0) + 1);
    }
  }
  const fromDuet = new Map();
  for (const g of asArray(legacy.duet && legacy.duet.gates)) {
    if (g && present(g.on)) fromDuet.set(g.on, (fromDuet.get(g.on) || 0) + 1);
  }
  const events = sortedUnique([...fromRules.keys(), ...fromDuet.keys()]);
  const byName = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  return {
    events,
    count: events.length,
    breakdown: { states: fromRules.size, duet: fromDuet.size, total: events.length },
    tally: { states: [...fromRules.entries()].sort(byName), duet: [...fromDuet.entries()].sort(byName) },
    engineOnly: ['switchTarget'],
  };
}

/** F2：乘区词表 = DATA_ZONES 的 add ∪ buffOnly ∪ sideChannel ∪ buff（removed 不复活）。 */
export function deriveZoneEnum(legacy) {
  const z = legacy.zones || {};
  const pick = (k) => asArray(z[k]).filter((x) => typeof x === 'string' && x.trim());
  const zones = sortedUnique([...pick('add'), ...pick('buffOnly'), ...pick('sideChannel'), ...pick('buff')]);
  return {
    zones,
    count: zones.length,
    excluded: { removed: pick('removed'), nonDamage: pick('nonDamage') },
    source: 'data/枚举-乘区.js · DATA_ZONES（add ∪ buffOnly ∪ sideChannel ∪ buff）',
  };
}

// ────────────────────────────────────────────────────────────── 写点索引

/**
 * 把「哪些规则写了哪条资源」先聚起来：分类、窗口判定、覆盖对账都靠它。
 * 写点目标必须在 `res` 或 `stack` 里（否则 TARGET_NOT_RESOURCE —— 旧库当前 0 条）。
 */
function indexWrites(chr, def) {
  const res = def.res || {};
  const stack = def.stack || {};
  const map = new Map();
  const ensure = (rid) => {
    if (!map.has(rid)) map.set(rid, { gain: [], take: [], clear: [], set: [] });
    return map.get(rid);
  };
  const check = (rid, at) => {
    if (!res[rid] && !stack[rid]) {
      throw new AdapterError(ADAPTER_CODES.TARGET_NOT_RESOURCE, at,
        `${chr}: 规则写了未声明的资源 "${rid}"（既不在 res 也不在 stack）—— 迁移后引用悬空`);
    }
  };
  asArray(def.rules).forEach((rule, i) => {
    for (const [rid, value] of Object.entries(rule.gain || {})) {
      check(rid, `${chr}.rules[${i}].gain.${rid}`);
      ensure(rid).gain.push({ ruleIndex: i, value, rule });
    }
    for (const [rid, value] of Object.entries(rule.take || {})) {
      check(rid, `${chr}.rules[${i}].take.${rid}`);
      ensure(rid).take.push({ ruleIndex: i, value, rule });
    }
    for (const rid of asArray(rule.clear)) {
      check(rid, `${chr}.rules[${i}].clear`);
      ensure(rid).clear.push({ ruleIndex: i, rule });
    }
    for (const [rid, value] of Object.entries(rule.set || {})) {
      check(rid, `${chr}.rules[${i}].set.${rid}`);
      ensure(rid).set.push({ ruleIndex: i, value, rule });
    }
  });
  return map;
}

/** 资源被表达式读取的次数（add/use/if/buff.value/set 值等）；只用于写 noReaderWhy 与报告。 */
function countReadSites(def, rid) {
  const needle = new RegExp(`(?<![\\w$])res\\s*\\.\\s*${escapeRe(rid)}(?![\\w$])`, 'u');
  let n = 0;
  const walk = (v) => {
    if (typeof v === 'string') { if (needle.test(v)) n++; return; }
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (!isObj(v)) return;
    for (const [k, c] of Object.entries(v)) {
      if (k === 'why' || k === 'note') continue;
      walk(c);
    }
  };
  walk(def);
  return n;
}

/**
 * ★ B5a：声明级参数资源的**强证据** —— 被其它资源的**写表达式**（gain/take/set 的值）读 `res.<键>`。
 * 只读在 `if` 里的资源不算参数（那属于纯输入/门控，另由 inputOnly 表达）。
 * 例：莫宁.jingGain 被 `gain.jing = "(approx('moning_energy') ? res.jingGain : 0) * max(1,segs)"` 读取。
 */
function paramReadByWriteExpr(rules, rid) {
  for (const rule of asArray(rules)) {
    if (!isObj(rule)) continue;
    for (const op of ['gain', 'take', 'set']) {
      const spec = rule[op];
      if (!isObj(spec)) continue;
      for (const value of Object.values(spec)) {
        if (typeof value === 'string' && isSelfRef(rid, value)) return true;
      }
    }
  }
  return false;
}

// ────────────────────────────────────────────────────────────── 资源分类

const numericKindOf = (def) => {
  if (def.skillPool === true) return { kind: 'energy', basis: 'skillPool:true' };
  const label = String(def.label || '');
  if (/[层枚]/.test(label)) return { kind: 'stack', basis: 'label 含 层/枚' };
  return { kind: 'count', basis: '有 max 的数值资源（默认 count）' };
};

const isTimestamp = (rid, def, setWrites) => {
  const keyHit = TIMESTAMP_KEY.test(rid);
  const label = String(def.label || '');
  const sentinel = def.init === -99 || def.init === -1;
  const timeWrite = setWrites.some((w) => typeof w.value === 'string' && TIME_VAR.test(w.value));
  const labelHit = TIMESTAMP_LABEL.test(label) || (TIMEY_LABEL.test(label) && timeWrite);
  if (!keyHit && !labelHit) return false;
  return sentinel || timeWrite || labelHit;
};

/**
 * kind 判定（与总账 §4.1 同序，但**行为证据优先**、名称只作线索）：
 *   stack 表 → stack；flag → flag；internal → internal；时刻戳 → form；有 max → 数值；否则歧义 fail-fast。
 */
export function classifyKind({ rid, def, surface, setWrites = [] }) {
  if (surface === 'stack') return { kind: 'stack', basis: 'DATA_STATES.stack 声明' };
  if (def.flag === true) return { kind: 'flag', basis: 'flag:true' };
  if (def.internal === true) return { kind: 'internal', basis: 'internal:true' };
  if (isTimestamp(rid, def, setWrites)) return { kind: 'form', basis: '时刻戳（键名/标签 + 时间写点或哨兵 init）' };
  if (present(def.max)) return numericKindOf(def);
  throw new AdapterError(ADAPTER_CODES.KIND_AMBIGUOUS, rid,
    `资源 "${rid}" 无法判定 kind：没有 max、不是 flag/internal、名称与写点也不像时刻戳 —— 总账 §4.1 明令「待人工判定，禁止猜」`);
}

/**
 * F3：分桶计划（B1d · W-20 裁定，见 ADR-8）。
 * 引擎事实：`_set` 只判 `resDef[rid].targetScoped`，flag/时刻戳/窗口与数值资源一样写进 `st.tres[key]`；
 * 读侧 `_resTargetView` / `_targetResValue` 也按同一把 key 取 ⇒ **所有 state 类型都按目标分桶**。
 * 若模型只给数值资源分桶，模型账本会与引擎账本不符（千咲 2 时刻戳 + 1 flag 就是实例）。
 * @param {string} kind 资源类型（保留入参：分桶与 kind 无关，是 scope 的函数）
 * @param {string} scope 'self' | 'team' | 'target'
 */
export function bucketOf(kind, scope) {
  return scope === 'target' ? 'perTarget' : 'self';
}

// ────────────────────────────────────────────────────────────── 值转换

function toMax(def, at) {
  if (!present(def.max)) throw new AdapterError(ADAPTER_CODES.SCHEMA, at, `${at} 是数值资源但没有 max`);
  if (isNum(def.max)) return { mode: 'const', value: def.max };
  if (typeof def.max === 'string' && def.max.trim()) return { mode: 'expr', value: def.max };
  throw new AdapterError(ADAPTER_CODES.SCHEMA, at, `max 必须是有限数或非空表达式（当前 ${typeName(def.max)}）`);
}

function toInit(def, kind, { surface, maxKept, at }) {
  if (surface === 'stack') return { mode: 'zero' };
  if (kind === 'flag') {
    if (typeof def.init !== 'boolean') {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.init`,
        `flag 资源的 init 必须是布尔（当前 ${typeName(def.init)}）—— 旧库 flag 的 init 也是布尔`);
    }
    return { mode: 'const', value: def.init };
  }
  if (typeof def.init === 'boolean') {
    throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.init`, `非 flag 资源的 init 不能是布尔（当前 ${JSON.stringify(def.init)}）`);
  }
  if (typeof def.init === 'string') {
    if (maxKept && present(def.max) && def.max === def.init) return { mode: 'full' };
    return { mode: 'expr', value: def.init };
  }
  if (!isNum(def.init)) throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.init`, `init 必须是数字/表达式/布尔（当前 ${typeName(def.init)}）`);
  if (maxKept && isNum(def.max) && def.init === def.max) return { mode: 'full' };
  if (def.init === 0 && kind !== 'form') return { mode: 'zero' };
  return { mode: 'const', value: def.init };
}

/**
 * 表达式里的「外参键」（B5a）：`axisVal('<k>')` / `approxV('<id>', …)` / `approx('<id>')`。
 * 这些键**不是**资源、也不是同一份状态机里的数 —— 模型求值必须交给引擎同一份表达式求值器
 * （loader 侧 `_num`），但「读了哪些外参」要写进 `amount.inputs` 供审计与 schema 逐键核声明。
 * 同一 id 三类写法只留一次（排序后确定性）。
 */
export function externInputsOf(expr) {
  const out = new Set();
  const text = String(expr);
  const patterns = [
    /axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
    /approxV\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
    /approx\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) out.add(m[1]);
  }
  return [...out].sort();
}

/**
 * 量的写法（B5a 扩两处，均为**生产写法逐字可核**的等价识别，不猜语义）：
 *   · 纯 `axisVal('k')` ⇒ unknown（读数留痕；引擎侧 gain 必须就是同键 axisVal）；
 *   · take 的 `min(res.<本键>, axisVal('k'))` ⇒ unknown（引擎 take 语义 = min(当前, 输入)，upTo 同义）；
 *   · 其余表达式若读外参（axisVal/approxV/approx）⇒ `expr + inputs[]`（loader 校验 inputs 键已声明，
 *     求值走引擎同一表达式求值器 —— 与引擎逐位同源）。
 */
function amountOf(value, at, rid = null) {
  if (isNum(value)) return { mode: 'const', value };
  if (typeof value === 'string' && value.trim()) {
    const m = value.match(AXIS_ONLY);
    if (m) return { mode: 'unknown', unknownInput: m[1] };
    if (rid) {
      const wrapped = value.trim().match(new RegExp(
        `^min\\(\\s*res\\.${escapeRe(rid)}\\s*,\\s*axisVal\\(\\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\\s*\\)\\s*\\)$`, 'u'));
      if (wrapped) return { mode: 'unknown', unknownInput: wrapped[1] };
    }
    const inputs = externInputsOf(value);
    return inputs.length ? { mode: 'expr', value, inputs } : { mode: 'expr', value };
  }
  throw new AdapterError(ADAPTER_CODES.SCHEMA, at,
    `生成/消耗量必须是数字或非空表达式（当前 ${typeName(value)}：${JSON.stringify(value)}）`);
}

/** 引擎 `_phaseOf`：声明有 phase 就用，否则 add/use 归 before、其余归 pre。 */
const phaseOf = (rule) => rule.phase || ((rule.add || rule.use) ? 'before' : 'pre');

/** F6：把旧 `if` / `chainMin` / `gate{res,min}` 翻译成**既有表达式**（不新造语法）。 */
function gateExprs(rule, at) {
  const out = [];
  if (present(rule.if)) {
    if (typeof rule.if !== 'string' || !rule.if.trim()) {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.if`, 'if 必须是非空表达式字符串');
    }
    out.push(rule.if);
  }
  if (present(rule.chainMin)) {
    if (!Number.isInteger(rule.chainMin) || rule.chainMin < 0) {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.chainMin`, 'chainMin 必须是非负整数');
    }
    if (rule.chainMin > 0) out.push(`chain >= ${rule.chainMin}`);
  }
  if (present(rule.gate)) {
    if (!isObj(rule.gate)) {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.gate`, 'gate 必须是 {res,min} 对象（旧库唯一形状）');
    }
    const keys = Object.keys(rule.gate).sort();
    if (keys.join(',') !== 'min,res') {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.gate`,
        `gate 只认识 {res,min}（当前 ${keys.join('+')}）—— 新形状须先冻结口径`);
    }
    const gres = reqString(rule.gate.res, ADAPTER_CODES.SCHEMA, `${at}.gate.res`, 'gate.res');
    if (!isNum(rule.gate.min)) throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.gate.min`, 'gate.min 必须是有限数');
    out.push(`res.${gres} ${rule.gate.min > 0 ? '>=' : '>'} ${rule.gate.min}`);
  }
  return out;
}

/** 旧规则没有 per：命中档按命中、事件档按动作；派生结果写进 note，报告单列。 */
function perOf(rule) {
  if (present(rule.tick)) return 'tick';
  return rule.on === 'hit' ? 'hit' : 'action';
}


// ────────────────────────────────────────────────────────────── 主转换

const NO_READER_TEMPLATE = (n) => (n > 0
  ? `旧声明没有 passive 读者；资源在 ${n} 处表达式里被读取（add/use/if/set 值），B1c 未抽成 PassiveDef（属乘区面，B1d 按表达式抽）`
  : '旧声明没有 passive 读者，也没有表达式读取点（资源只作记账/UI 入口；B1c 按原文复核是否死资源）');

/** 时刻类资源的读法：窗口（t < res.x）与冷却（t >= res.x）靠它区分，是「候选收窄」的机器判据。 */
function readPatterns(rid, text) {
  const k = escapeRe(rid);
  const re = (op) => new RegExp(`t\\s*${op}\\s*res\\.${k}(?![\\w$])`, 'u');
  return { lt: re('<').test(text), lte: re('<=').test(text), gte: re('>=').test(text), gt: re('>').test(text) };
}

const isSelfRef = (rid, v) => typeof v === 'string'
  && new RegExp(`(?<![\\w$.])res\\s*\\.\\s*${escapeRe(rid)}(?![\\w$])`, 'u').test(v);

/**
 * 窗口候选收窄（B1c 缺口 9）：先看**写点结构**，再看读法，最后才看标签。
 *   ① 没有开窗写点 ⇒ 不是窗口候选：标签含「下次/可触发/冷却」判 icd，其余判 stamp（记录/归一化戳）；
 *   ② 有开窗写点 + 有负数关窗写点 ⇒ window（开/关成对是窗口最硬的证据）；
 *   ③ 有开窗写点 + 读法含窗内（`t < res.x` / `t <= res.x`）⇒ window；
 *   ④ 有开窗写点 + 标签是「下次可用」且无窗内读法 ⇒ icd（`t + N` 只是冷却终点）；
 *   ⑤ 其余有开窗写点的按 window（时间戳+开窗写点本身就表达窗；升 WindowDef 仍要过 init 哨兵/写法检查）。
 * 被判 icd/stamp 的资源仍完整建模（form.role + StateWriteDef.role=stamp），只是不升 WindowDef。
 */
const NEXT_LABEL = /(下次|可触发|可获得|可消耗|可召唤|冷却|Icd|Next)/u;
const STAMP_LABEL = /(开始|起点|Start|上次|Last|基准)/u;
/** 「窗」类标签：截止/窗口/到期/结束。关窗写点只有配上它（或窗内读法/开窗写点）才算窗口，否则只是归零簿记。 */
const WINDOW_LABEL = /(截止|窗口|到期|结束|Until|End)/u;

function formRoleOf({ rid, def, setWrites, readText }) {
  const reads = readPatterns(rid, readText);
  const label = String((def && def.label) || '');
  const hasOpen = setWrites.some((w) => openSpecOf(w, rid) !== null);
  const hasClose = setWrites.some((w) => { const n = numericOf(w.value); return n !== null && n <= 0; });
  const windowish = hasOpen || reads.lt || reads.lte || WINDOW_LABEL.test(label) || WINDOW_LABEL.test(rid);
  if (hasClose && windowish) {
    return {
      role: 'window',
      basis: hasOpen ? '开窗写点 + 负数关窗写点成对 ⇒ 窗口' : '只有负数关窗写点（开窗由 init 表达式/轴级输入决定）⇒ 窗口，但 open 写点缺',
    };
  }
  if (!hasOpen) {
    if (NEXT_LABEL.test(label) || NEXT_LABEL.test(rid)) return { role: 'icd', basis: '只有记录写点，标签是「下次可用」⇒ 冷却戳' };
    return { role: 'stamp', basis: STAMP_LABEL.test(label) ? '记录型时间戳（开始/上次/基准）' : '只有记录/归一化写点（既无开窗也非下次可用）' };
  }
  if (reads.lt || reads.lte) return { role: 'window', basis: '开窗写点 + 窗内读法（t<res.x）⇒ 窗口' };
  if (NEXT_LABEL.test(label) || NEXT_LABEL.test(rid)) return { role: 'icd', basis: '开窗写点只是冷却终点（标签「下次可用」且无窗内读法）⇒ 冷却戳' };
  return { role: 'window', basis: '开窗写点 + 截止/窗口类标签 ⇒ 窗口（无显式关窗写点，按到期关）' };
}

/** 动态开窗时长：`t + (chain >= 4 ? 17 : 10)` —— 能识别，但 WindowDef.opens[].dur 只收正数（进 window.partial 待裁）。 */
const DYN_OPEN = /^\s*t\s*\+\s*(.+)$/;

/** 开窗写点 → {kind:'open'|'refresh', dur, durExpr?}；不是开窗写法返回 null。
 *  `rid` 可选：给了就校验「保留式/条件式写法引用的是被写的这个键本身」（与运行时同一约束）。 */
function openSpecOf(w, rid = null) {
  const v = w.value;
  if (typeof v !== 'string') return null;
  const m = v.match(OPEN_EXPR);
  if (m) return { kind: 'open', dur: Number(m[1]), refresh: 'reset' };
  const k = v.match(KEEP_EXPR);
  if (k && (rid === null || k[1] === rid)) return { kind: 'refresh', dur: Number(k[2]), refresh: 'keep' };
  const kt = v.match(KEEP_TERNARY);
  if (kt && (rid === null || kt[1] === rid)) return { kind: 'refresh', dur: Number(kt[2]), refresh: 'keep' };
  const dyn = v.match(DYN_OPEN);
  if (dyn && !/^\s*-/.test(dyn[1])) return { kind: 'open', dur: null, durExpr: String(dyn[1]).trim(), refresh: 'reset' };
  return null;
}

/** 关窗写点：负数/0 哨兵（可带条件 → close.cond；多条件按 || 合，重复条件去重）。 */
function closeSpecOf(closes, chr) {
  const conds = [];
  for (const c of closes) {
    const gates = gateExprs(c.rule, `${chr}.rules[${c.ruleIndex}]`);
    if (gates.length === 1) conds.push(gates[0]);
    else if (gates.length > 1) conds.push(`(${gates.join(' && ')})`);
  }
  const uniq = [...new Set(conds)];
  if (uniq.length === 1) return { when: 'cond', cond: uniq[0] };
  if (uniq.length > 1) return { when: 'cond', cond: uniq.map((c) => `(${c})`).join(' || ') };
  return { when: 'expire' };
}

/** 数值/数值字符串（旧库把哨兵写成 "-99" 字符串的也认）。 */
const numericOf = (v) => {
  if (isNum(v)) return v;
  if (typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v)) return Number(v);
  return null;
};

/** 写点的机器类别：开窗 / 续期 / 关窗 / 纯时刻记录（表达不了返回 null）。 */
function writeKindOf(rid, v) {
  const spec = openSpecOf({ value: v }, rid);
  if (spec) return spec.kind;
  const n = numericOf(v);
  if (n !== null && n <= 0) return 'close';
  if (typeof v === 'string' && v.trim() === 't') return 'stamp';
  if (isSelfRef(rid, v)) return 'stamp';
  return null;
}

/**
 * 写点相对窗口/时刻戳的角色（StateWriteDef.role）。
 * 注意：冷却戳（form.role="icd"）的 `t + N` 是「下次可用时刻」，记 stamp 而不是 open —— 否则窗口对账会被冷却戳污染。
 */
function writeRoleOf(rid, kind, w, formRole) {
  if (kind !== 'window' && kind !== 'form') return undefined;
  const k = writeKindOf(rid, w.value);
  if (k === null) return undefined;
  if (kind === 'form' && formRole !== 'window') return k === 'close' ? 'close' : 'stamp';
  return k === 'open' ? 'open' : k === 'refresh' ? 'refresh' : k === 'close' ? 'close' : 'stamp';
}

/**
 * 窗口判定（收窄 + 可表达性，B1d 放宽三处）：
 *   · 候选 = 角色判为 window（有开窗写点，或关窗写点 + 读法/标签证据）；不是候选 ⇒ 不产 window.partial；
 *   · init：负数哨兵直搬；legacy `0` 在**模型层**归一成 -99 哨兵（生产数据不改，见 ADR-9）；
 *   · 时长：正数或表达式（`t + (chain >= 4 ? 17 : 10)` 这类链分档）；
 *   · close-only：`opens=[]` 且 init 是**带负数哨兵分支的表达式** ⇒ `open.fromInit`（起点由轴级输入决定）；
 *   · 引擎内联：`opens=[]` + 常量负哨兵 + 桥接登记通过源码证据校验 ⇒ `open.fromEngine`（B1e，typed 桥接）；
 *   · 仍表达不了的（开窗写点在引擎内联但无桥接登记、init 正数/无哨兵表达式）逐条进 `window.partial`，写清原因。
 */
function windowPlan(chr, rid, def, writes, readText, engineOpen = null) {
  const role = formRoleOf({ rid, def, setWrites: writes.set, readText });
  const opens = [];
  const closes = [];
  const stamps = [];
  const rejected = [];
  for (const w of writes.set) {
    const k = writeKindOf(rid, w.value);
    if (k === 'open' || k === 'refresh') { opens.push({ ...w, ...openSpecOf(w, rid) }); continue; }
    if (k === 'close') { closes.push(w); continue; }
    if (k === 'stamp') { stamps.push(w); continue; }
    rejected.push(w);
  }
  // 收窄：判为窗口（开窗写点或关窗写点 + 读法/标签证据）才算候选；ICD/记录戳即使写了 t+N 也不是窗口
  const candidate = role.role === 'window';
  if (!candidate) {
    return {
      chr, rid, candidate: false, role: role.role, basis: role.basis, ok: false, reasons: [role.basis], plan: null,
      openRules: [], closeRules: closes.map((c) => c.ruleIndex), stampRules: stamps.map((s) => s.ruleIndex),
      strayOpenRules: opens.map((o) => o.ruleIndex),
    };
  }
  const reasons = [];
  if (!isNum(def.max)) reasons.push('max 不是数值（窗口哨兵上限必须是数字）');

  // ① init：负哨兵直搬 / legacy 0 归一 -99 / 表达式只配 close-only 的 open.fromInit
  const initNum = isNum(def.init) ? def.init : null;
  const initExpr = typeof def.init === 'string' && def.init.trim() ? def.init.trim() : null;
  let modelInit = null;
  let fromInit = null;
  let initNote = '';
  if (initNum !== null) {
    if (initNum < 0) modelInit = { mode: 'const', value: initNum };
    else if (initNum === 0) {
      modelInit = { mode: 'const', value: NEVER_OPEN_SENTINEL };
      initNote = `legacy init=0 → 模型层 ${NEVER_OPEN_SENTINEL}（B1d 哨兵归一，生产数据未改）`;
    } else reasons.push(`init 是正数 ${JSON.stringify(def.init)}（正数会让「未开窗」落在未来）—— 需先裁定`);
  } else if (initExpr) {
    if (opens.length > 0) {
      reasons.push(`init 是表达式（${initExpr}）且另有开窗写点 —— 模型只支持「init 负哨兵 + 事件开窗」或「fromInit 且无事件开窗」两种组合`);
    } else if (NEG_SENTINEL.test(initExpr)) {
      modelInit = { mode: 'expr', value: initExpr };
      fromInit = initExpr;
      initNote = '窗口起点由 init 表达式决定（open.fromInit）';
    } else {
      reasons.push(`init 表达式没有负数哨兵分支（${initExpr}）—— 「未开窗」没有可判状态`);
    }
  } else {
    reasons.push(`init 既不是数字也不是表达式（${typeName(def.init)}）`);
  }

  // ② 开窗来源：没有开窗写点、也不是 fromInit / fromEngine ⇒ 窗永远打不开（开窗点在别处）
  if (opens.length === 0 && !fromInit && !engineOpen) {
    reasons.push('开窗写点不在数据层（init 是常量哨兵 = 窗不靠 init 打开；开窗在引擎内联/尚未迁移）');
  }
  if (engineOpen && fromInit) reasons.push('open.fromInit 与 open.fromEngine 互斥（同一个窗两条起点）');
  for (const o of opens) {
    if (o.durExpr) { if (!String(o.durExpr).trim()) reasons.push(`rules[${o.ruleIndex}] 的开窗时长表达式为空`); }
    else if (!(o.dur > 0)) reasons.push(`rules[${o.ruleIndex}] 的开窗时长 ${o.dur} 不是正数`);
  }
  for (const w of rejected) reasons.push(`rules[${w.ruleIndex}].set = ${JSON.stringify(w.value)} 既不是 t+N 开窗/续期、也不是关闭/归一化写点`);
  const plan = reasons.length === 0 ? {
    init: modelInit,
    ...(fromInit ? { open: { fromInit: true, note: `窗口起点 = ${fromInit}` } } : {}),
    ...(engineOpen ? {
      open: {
        fromEngine: {
          hook: engineOpen.hook,
          source: { file: engineOpen.file, line: engineOpen.line },
          writes: [...engineOpen.writes],
          notModeled: [...engineOpen.notModeled],
          note: `开窗写在引擎内联钩子 ${engineOpen.hook}（${engineOpen.file}:${engineOpen.line}，正文 ${engineOpen.bodyLines} 行）——`
            + ' 模型只登记「谁打开这个窗」与「哪些行为不建模」，不猜桶宽/排程（C26）',
        },
      },
    } : {}),
    opens: opens.map((o) => {
      const gates = gateExprs(o.rule, `${chr}.rules[${o.ruleIndex}]`);
      return {
        on: o.rule.on,
        ...(o.rule.when ? { when: clone(o.rule.when) } : {}),
        ...(gates.length ? { gate: gates } : {}),
        dur: o.durExpr ? String(o.durExpr).trim() : o.dur,
        refresh: o.refresh,
      };
    }),
    refresh: opens.length === 0 ? 'reset' : (opens.every((o) => o.refresh === 'keep') ? 'keep' : 'reset'),
    close: closeSpecOf(closes, chr),
  } : null;
  return {
    chr, rid, candidate: true, role: role.role,
    basis: engineOpen ? `只有负数关窗写点（开窗在引擎内联钩子 ${engineOpen.hook}，B1e 桥接）⇒ 窗口` : role.basis,
    ok: reasons.length === 0, reasons, plan, initNote, fromEngine: !!engineOpen,
    openRules: opens.map((o) => o.ruleIndex), closeRules: closes.map((c) => c.ruleIndex), stampRules: stamps.map((s) => s.ruleIndex),
  };
}

/**
 * F4 的执行点：flag 只能被布尔 set 写。
 * - `gain`/`take` 会生成数值型的 SourceDef/ConsumerDef ⇒ **硬错误**（C8/INV-10，直接 fail-fast）；
 * - `set` 数值写不会进模型（B1c 起 flag 的布尔写走 StateWriteDef；数值写仍是数据缺陷）
 *   ⇒ **拒绝该写并登记 violation**，包仍可产出（引擎 `_set` 对 flag 走 `!!v`，改成 true/false 即等价）。
 */
function assertFlagWrites(chr, rid, kind, writes) {
  if (kind !== 'flag') return [];
  const at = `${chr}.${rid}`;
  if (writes.gain && writes.gain.length) {
    throw new AdapterError(ADAPTER_CODES.FLAG_NUMERIC_WRITE, `${at}.gain`,
      `flag 资源被数值写（gain，rules[${writes.gain.map((w) => w.ruleIndex).join(',')}]）—— C8/INV-10：flag 不参与数值写`);
  }
  if (writes.take && writes.take.length) {
    throw new AdapterError(ADAPTER_CODES.FLAG_NUMERIC_WRITE, `${at}.take`,
      `flag 资源被数值消耗（take，rules[${writes.take.map((w) => w.ruleIndex).join(',')}]）—— 只能 clear`);
  }
  const bad = [];
  for (const w of (writes.set || [])) {
    const v = w.value;
    const boolish = typeof v === 'boolean' || (typeof v === 'string' && v.trim() && !/^[\s\d.]+$/.test(v));
    if (!boolish) bad.push({ ruleIndex: w.ruleIndex, value: v });
  }
  return bad.map((b) => ({
    code: ADAPTER_CODES.FLAG_NUMERIC_WRITE, chr, at: `${at}.set`, ruleIndex: b.ruleIndex, value: b.value,
    message: `flag 资源被数值写（rules[${b.ruleIndex}].set = ${JSON.stringify(b.value)}）—— F4：只允许布尔字面量或布尔表达式；该写被拒绝`,
  }));
}

/** 旧 stack.buff 里模型认识的键（其余一律进未映射，不静默丢）。 */
const BUFF_KEYS = ['id', 'name', 'per', 'value', 'min', 'if', 'zone', 'team', 'scope', 'elemType',
  'onlySkills', 'onlyTypes', 'type', 'forChr', 'who', 'effect', 'dur'];

/**
 * stack.buff[] → PassiveDef（B1c 缺口 5：非纯线性形）。
 *   · 有 per 无 value ⇒ kind:"linear"（每层系数；可挂 min/gate/onlySkills/onlyTypes/skillType/forChr/who/presence/elemType/effect）
 *   · 有 value 无 per ⇒ kind:"conditional"（条件成立给固定值）
 *   · per 与 value 同时出现 ⇒ 不猜（进未映射，属真歧义）
 */
function buffReaderOf(buff, { chr, rid, duration }) {
  if (!isObj(buff)) return { reason: `buff 不是对象（${typeName(buff)}）` };
  const extra = Object.keys(buff).filter((k) => !BUFF_KEYS.includes(k));
  if (extra.length) return { reason: `含模型无字段的键：${extra.join('/')}` };
  const hasPer = present(buff.per);
  const hasValue = present(buff.value);
  if (!hasPer && !hasValue) return { reason: '既没有 per（每层线性）也没有 value（条件固定值）' };
  if (hasPer && hasValue) return { reason: 'per 与 value 同时存在（会双算）—— 原文语义需裁定' };
  if (!present(buff.zone)) return { reason: '没有 zone（乘区未知）' };
  if (present(buff.scope) && !['self', 'team', 'onfield', 'backstage'].includes(buff.scope)) {
    return { reason: `scope="${buff.scope}" 不在 self/team/onfield/backstage 里` };
  }
  const kind = hasValue ? 'conditional' : 'linear';
  const reader = {
    id: null, // 由调用方按顺序补 #pas<n>（保持确定性）
    res: `${chr}.${rid}`,
    kind,
    zone: String(buff.zone),
    scope: (buff.team === true || buff.scope === 'team') ? 'team' : 'self',
    why: `stack.buff${buff.id ? `[${buff.id}]` : ''}「${buff.name || rid}」：`
      + (hasValue ? `条件成立时 ${buff.value} 进 ${buff.zone} 乘区` : `每层 ${buff.per} 进 ${buff.zone} 乘区`),
    note: `旧 buff 形状：${Object.keys(buff).sort().join(',')}`,
  };
  if (hasPer) reader.per = isNum(buff.per) ? buff.per : String(buff.per);
  if (hasValue) reader.value = isNum(buff.value) ? buff.value : String(buff.value);
  if (present(buff.min)) reader.min = buff.min;
  if (present(buff.if)) reader.gate = [String(buff.if)];
  if (present(buff.onlySkills)) reader.onlySkills = asArray(buff.onlySkills).map(String);
  if (present(buff.onlyTypes)) reader.onlyTypes = asArray(buff.onlyTypes).map(String);
  if (present(buff.type)) reader.skillType = String(buff.type);
  if (present(buff.forChr)) reader.forChr = asArray(buff.forChr).map(String);
  if (present(buff.who)) reader.who = String(buff.who);
  if (present(buff.effect)) reader.effect = String(buff.effect);
  if (present(buff.elemType)) reader.elemType = String(buff.elemType);
  if (buff.scope === 'onfield' || buff.scope === 'backstage') reader.presence = buff.scope;
  const dur = present(buff.dur) ? buff.dur : duration;
  if (isNum(dur) && dur > 0) reader.duration = dur;
  if (present(buff.id)) reader.buffRef = String(buff.id);
  return { reader };
}

/**
 * 旧 `res.passive`（散文）的**机械核对**（B1d）：散文里说的「阈值 → 每层 ×N → 乘区」若已经在现有
 * `rules[].set` + `stack` + `stack.buff` 上逐项落地，就登记为「已结构化」（引用原文数字，不新造 PassiveDef，
 * 否则会与 stack.buff 双算）；核不出来的保持待裁。
 * 识别形状（现库唯一一条：卡提希娅·决意）：
 *   rules[i].set[<层数键>] = "min(<上限>, floor(res.<资源> / <阈值>))"，层数键是 stack，
 *   且该 stack 的 buff 里**恰好一条**带数字 `per` + `zone` 且没有 `value`。
 */
function legacyPassiveFacts(rid, stackDefs, rules) {
  const found = [];
  const step = new RegExp(
    `^min\\(\\s*(\\d+)\\s*,\\s*floor\\(\\s*res\\s*\\.\\s*${escapeRe(rid)}\\s*/\\s*(\\d+(?:\\.\\d+)?)\\s*\\)\\s*\\)$`, 'u');
  asArray(rules).forEach((rule, i) => {
    const set = (rule || {}).set;
    if (!isObj(set)) return;
    for (const [stackKey, expr] of Object.entries(set)) {
      if (typeof expr !== 'string') continue;
      const m = expr.trim().match(step);
      if (!m) continue;
      const spec = stackDefs[stackKey];
      if (!isObj(spec)) continue;
      const cands = asArray(spec.buff).filter((b) => isObj(b) && present(b.per) && present(b.zone) && !present(b.value));
      if (cands.length !== 1 || !isNum(cands[0].per)) continue;
      const buff = cands[0];
      found.push({
        ruleIndex: i,
        stackKey,
        cap: Number(m[1]),
        threshold: Number(m[2]),
        per: buff.per,
        zone: String(buff.zone),
        buffId: present(buff.id) ? String(buff.id) : null,
        dur: present(spec.dur) ? clone(spec.dur) : null,
        decay: present(spec.decay) ? String(spec.decay) : null,
      });
    }
  });
  // 多处命中 ⇒ 不认（可能双算或改过形状），留给人工裁。
  return found.length === 1 ? found[0] : null;
}

/** 单比较子资源门：`res.<键> >= N` / `res.<键> > N`（其余（复合门/表达式/近似量）一律不认）。 */
const RES_THRESHOLD_RE = /^res\.([A-Za-z0-9_\u4e00-\u9fa5]+)\s*(>=|>)\s*(\d+(?:\.\d+)?)$/u;

/**
 * ★ B4：规则门 → `PassiveDef{kind:'threshold'}`（**只读镜像**，不产乘区）。
 *
 * 为什么要从**规则门**抽而不是从 `res.passive` 散文抽：散文只有 {what,kind}，缺 threshold/zone，
 * 抽出来只好猜；规则门是生产件里真正生效的那一条 `if`，阈值与比较子都是字面量，可逐字对拍。
 *
 * **二选一（防双算）**四条：
 *   ① 只认「规则 if 恰好只有一个比较子，且比较对象就是本资源」的窄形状；
 *   ② 该规则必须**自己写本资源**（gain/take/set/clear）—— 阈值属于「这条规则何时开工」，不是别处的状态；
 *   ③ 同一资源的读者若已声明同一门表达式，不再重复声明（`seenGates`）；
 *   ④ 产出的条目不写 per/value/buffRef/zone，只写 `threshold/cmp/enforcedBy:'ruleGate'` ——
 *      引擎 `if` 仍是唯一判定，模型侧**没有第二本账**可算。
 * 同阈值多条规则合并成一条（`legacyRule` 记首条，全部下标写进 `note`）。
 */
function thresholdReadersOf({ chr, rid, kind, rules, passives, resourceId }) {
  if (!['count', 'energy', 'stack'].includes(kind)) return [];
  const seenGates = new Set();
  for (const pas of passives) {
    if (!isObj(pas) || pas.res !== resourceId) continue;
    for (const g of asArray(pas.gate)) seenGates.add(String(g).trim());
  }
  const groups = new Map();
  asArray(rules).forEach((rule, i) => {
    if (!isObj(rule) || typeof rule.if !== 'string') return;
    const expr = rule.if.trim();
    const m = expr.match(RES_THRESHOLD_RE);
    if (!m || m[1] !== rid) return;
    const writes = ['gain', 'take', 'set'].some((op) => isObj(rule[op]) && Object.prototype.hasOwnProperty.call(rule[op], rid))
      || (Array.isArray(rule.clear) && rule.clear.includes(rid));
    if (!writes) return;
    if (seenGates.has(expr)) return;
    const cmp = m[2];
    const threshold = Number(m[3]);
    if (!Number.isFinite(threshold)) return;
    const sig = `${cmp}${threshold}`;
    if (!groups.has(sig)) groups.set(sig, { cmp, threshold, rules: [], expr });
    groups.get(sig).rules.push(i);
  });
  return [...groups.values()].map((g) => ({
    id: null,
    res: resourceId,
    kind: 'threshold',
    threshold: g.threshold,
    cmp: g.cmp,
    enforcedBy: 'ruleGate',
    scope: 'self',
    legacyRule: g.rules[0],
    why: `规则 ${g.rules.map((i) => `rules[${i}]`).join('/')} 的门「${g.expr}」—— 资源达阈才开工`
      + `（达阈判定仍由引擎这一条 if 承担；本 PassiveDef 只读数，不另挂乘区）`,
    note: `B4 从规则门安全抽取：cmp=${g.cmp} / threshold=${g.threshold}；规则下标 ${g.rules.join(',')}。`
      + '二选一：引擎 if 是唯一判据，模型侧 applied:false、无 per/value/buffRef ⇒ 结构上不可能双算',
  }));
}

/**
 * 窗口读者：rules[].buff + `if: t <= res.<窗口>` → PassiveDef{kind:'conditional'}。
 * 只认窄形状：单个窗口比较门、chainMin 可选、buff 有固定 value/zone/id、start/end 指向本窗；
 * 不猜时长、不复制第二个判定。模型侧 applied:false，引擎规则仍是唯一生效入口。
 */
function windowBuffReadersOf({ chr, rid, kind, rules, passives, resourceId }) {
  if (!['window', 'form'].includes(kind)) return []; // form 在此阶段尚未升 WindowDef；窗口读者先登记，后面再升级 kind
  const seen = new Set((passives || []).filter((p) => p && p.res === resourceId).map((p) => p.buffRef).filter(Boolean));
  const gate = `t <= res.${rid}`;
  const out = [];
  asArray(rules).forEach((rule, i) => {
    if (!isObj(rule) || String(rule.if || '').trim() !== gate || !Array.isArray(rule.buff)) return;
    for (const buff of rule.buff) {
      if (!isObj(buff) || !isNum(buff.value) || !present(buff.zone) || !present(buff.id)) continue;
      if (present(buff.per) || seen.has(String(buff.id))) continue;
      if (String(buff.start || '') !== 't' || String(buff.end || '') !== `res.${rid}`) continue;
      const reader = {
        id: null, res: resourceId, kind: 'conditional', value: buff.value,
        zone: String(buff.zone), scope: buff.scope === 'team' ? 'team' : 'self',
        gate: [gate], buffRef: String(buff.id), legacyRule: i, rule: 'windowBuff',
        why: `rules[${i}] 的窗口读者「${buff.id}」：${gate} 时固定 ${buff.value} 进 ${buff.zone} 乘区`,
        note: '窗口乘区仍由引擎 rules[].buff 唯一承担；模型只登记读数，applied:false，不另挂增益',
      };
      if (present(rule.chainMin)) reader.gate.push(`chain >= ${rule.chainMin}`);
      if (present(buff.elemType)) reader.elemType = String(buff.elemType);
      if (present(buff.forChr)) reader.forChr = asArray(buff.forChr).map(String);
      if (present(buff.onlySkills)) reader.onlySkills = asArray(buff.onlySkills).map(String);
      out.push(reader);
      seen.add(String(buff.id));
    }
  });
  return out;
}

/** 生成 `legacy-to-model.json` 里单条资源的字段对照。 */
function fieldsOf(rdef, resource, { rid, surface, maxKept, scope, cls, ui }) {
  const out = [];
  const push = (legacy, model, transform) => out.push({ legacy, model, transform });
  push(`${surface}.${rid}.label`, 'label', '直搬');
  if (present(rdef.max) && maxKept) push('max', `max{mode:'${resource.max.mode}'}`, resource.max.mode === 'const' ? '数值→const' : '表达式→expr');
  if (present(rdef.max) && !maxKept) push('max', '—', 'C1：该 kind 不得有 max，丢弃');
  push('init', `init{mode:'${resource.init.mode}'}`,
    resource.init.mode === 'full' ? 'init===max→full' : resource.init.mode === 'zero' ? '0→zero'
      : resource.init.mode === 'expr' ? '表达式→expr' : '数值→const');
  if (present(rdef.flag)) push('flag', `kind='${cls.kind}'`, '布尔资源');
  if (present(rdef.internal)) push('internal', 'ui.internal', '内部簿记');
  if (present(rdef.chainMin)) push('chainMin', 'unlock.chainMin', '直搬');
  if (present(rdef.onlyMode)) push('onlyMode', 'unlock.onlyMode', '直搬');
  if (present(rdef.gen)) push('gen', `determinism.gen='${rdef.gen}'`, '直搬');
  if (present(rdef.genWhy)) push('genWhy', 'determinism.why', '直搬');
  if (present(rdef.skillPool)) push('skillPool', 'pool.skillPool', '直搬');
  if (present(rdef.targetScoped)) push('targetScoped', `scope='${scope}'`, '按目标（F3）');
  if (present(rdef.note)) push('note', 'note', '直搬');
  if (present(ui.rowField)) push(`initFromAxis.${rid}`, 'ui.rowField', `=${ui.rowField}`);
  if (present(ui.resCol)) push('DATA_AXIS_RES_COL', 'ui.resCol', `=${ui.resCol}`);
  if (present(ui.condTerm)) push('DATA_COND_TERMS', 'ui.condTerm', `=${ui.condTerm}`);
  if (present(rdef.dur)) push('stack.dur', 'stack.dur', `=${JSON.stringify(rdef.dur)}（B1c 起有字段）`);
  if (present(rdef.decay)) push('stack.decay', 'stack.decay', `=${JSON.stringify(rdef.decay)}（B1c 起有字段）`);
  return out;
}

/** 旧 `set` 写点 → StateWriteDef（B1c 缺口 1）。flag 的数值写由调用方先拦掉。 */
function stateWriteOf(chr, rid, kind, w, n, formRole) {
  const v = w.value;
  const num = numericOf(v);
  const value = typeof v === 'boolean' ? { mode: 'const', value: v }
    : num !== null ? { mode: 'const', value: num }
      : amountOf(v, `${chr}.rules[${w.ruleIndex}].set.${rid}`, rid);
  const gates = gateExprs(w.rule, `${chr}.rules[${w.ruleIndex}]`);
  const role = writeRoleOf(rid, kind, w, formRole);
  const wr = {
    id: `${chr}.${rid}#set${n}`,
    res: `${chr}.${rid}`,
    op: 'set',
    value,
    on: w.rule.on,
    phase: phaseOf(w.rule),
    attribution: { by: w.rule.anyChr === true ? 'anyChr' : 'self', scope: 'self' },
    why: w.rule.why,
    legacyRule: w.ruleIndex,
    note: '旧 rules[].set = 覆盖式赋值（引擎 `_set` 按 max 夹取、对 flag 走 !!v）',
  };
  // ★ B5a：写点/来源的 icd 必须随规则落进条目（引擎 `_steps` 的 icd 门对 set 同样生效）。
  //   漏掉时 loader 判「模型 null ≠ 引擎 N」并把该资源整条 fail-closed（心.txy / 景燃.gh/lx / 达妮娅.cores）。
  if (present(w.rule.icd)) wr.icd = w.rule.icd;
  // ★ dmg-jingran-yinghuo（2026-12-12）：`oncePerAction`（按施放去重）随规则落进写点 —— 与 icd 同款：
  //   漏搬 = 模型按「每次命中都写」，而引擎只写第一次。
  if (present(w.rule.oncePerAction)) wr.oncePerAction = !!w.rule.oncePerAction;
  if (w.rule.when) wr.when = clone(w.rule.when);
  if (gates.length) wr.gate = gates;
  if (w.rule.anyChr === true) wr.anyChr = true;
  if (role) wr.role = role;
  return wr;
}

/**
 * 转换一个「声明面」（角色的 res+stack+rules，或通用块的 res+stack+rules）。
 * 角色包与通用块共用同一套转换与校验，避免两份逻辑漂移。
 * @returns {{bundle, mapping, unmapped, violations, windows, ruleOpIndex, counts, na}}
 */
function convertSurface({ chr, resDefs, stackDefs, rules, initFromAxis, legacy, opts, surfaceLabel }) {
  const eventEnum = opts.eventEnum;
  const zoneEnum = opts.zoneEnum;
  const allowGenParamNa = opts.allowGenParamNa === true;
  const writes = indexWrites(chr, { res: resDefs, stack: stackDefs, rules });
  const readText = JSON.stringify({ res: resDefs, stack: stackDefs, rules });

  const mapping = [];
  const unmapped = [];
  const violations = [];
  const pushUnmapped = (code, entry) => unmapped.push({ class: code, chr, ...entry });
  const opOutOfScope = new Map();

  const union = new Map();
  for (const rid of Object.keys(resDefs)) {
    if (!isObj(resDefs[rid])) throw new AdapterError(ADAPTER_CODES.SCHEMA, rid, `res 声明必须是对象（当前 ${typeName(resDefs[rid])}）`);
    union.set(rid, { rid, res: resDefs[rid], stack: null });
  }
  for (const rid of Object.keys(stackDefs)) {
    if (!isObj(stackDefs[rid])) throw new AdapterError(ADAPTER_CODES.SCHEMA, rid, `stack 声明必须是对象（当前 ${typeName(stackDefs[rid])}）`);
    if (union.has(rid)) union.get(rid).stack = stackDefs[rid];
    else union.set(rid, { rid, res: null, stack: stackDefs[rid] });
  }
  if (present(opts.kindOverrides) && !isObj(opts.kindOverrides)) {
    throw new AdapterError(ADAPTER_CODES.SCHEMA, 'kindOverrides', 'kindOverrides 必须是对象');
  }
  for (const rid of Object.keys(opts.kindOverrides || {})) {
    if (!union.has(rid)) {
      throw new AdapterError(ADAPTER_CODES.KIND_UNKNOWN, `${chr}.${rid}`, 'kindOverrides 指向没有声明的资源（不能凭空造资源）');
    }
  }

  const resources = [];
  const passives = [];
  let thresholdMirrors = 0;
  const resMeta = new Map();
  const windows = [];

  // §1.4 的 N/A：没有任何资源声明（res/stack 都空）⇒ 不造资源（ResourceDef[] = []）。
  if (union.size === 0) {
    return {
      na: true, resources, passives, windows, resMeta, sources: [], consumers: [], stateWrites: [], anomalies: [],
      mapping, unmapped, violations, ruleOpIndex: [], counts: null,
    };
  }

  for (const { rid, res: rres, stack: rstack } of union.values()) {
    const view = { ...(rstack || {}), ...(rres || {}) };
    if (!present(view.label) && rstack && present(rstack.label)) view.label = rstack.label;
    const surface = rres && rstack ? 'res+stack' : (rres ? 'res' : 'stack');
    const w = writes.get(rid) || { gain: [], take: [], clear: [], set: [] };
    const at = `${chr}.${rid}`;
    const override = opts.kindOverrides ? opts.kindOverrides[rid] : undefined;
    let cls;
    if (present(override)) {
      if (!KINDS.includes(override)) {
        throw new AdapterError(ADAPTER_CODES.KIND_UNKNOWN, at, `kindOverrides 给了未知 kind "${override}"（可用：${KINDS.join('/')}）`);
      }
      cls = { kind: override, basis: 'kindOverrides（调用方显式指定）' };
    } else if (rstack && !(rres && rres.flag === true)) {
      cls = { kind: 'stack', basis: rres ? 'res+stack 同键（层数声明）' : 'DATA_STATES.stack 声明' };
    } else {
      cls = classifyKind({ rid, def: view, surface: rres ? 'res' : 'stack', setWrites: w.set });
      // ★ B5a（数据面优先）：label 含「层/枚」只说明**名字像层数**，不等于数据里有层数宿。
      //   生产数据只有 `res`（没有同名 `stack`）时，引擎没有 stack 的 dur/decay/buff 语义 ⇒ 它是计数型数值资源。
      //   仍判 stack 会让 loader 对不上 `stack.<键>`（卡提希娅.集意层 / 安可.stk / 尤诺.stacks / 景燃.ghx /
      //   爱弥斯.aimStar·aimBlast·trailSave / 秧秧·玄翎.xyPre / 赞妮.conv / 穗穗.ssForm / 绯雪.fxForm·fxHy2）。
      if (cls.kind === 'stack' && !rstack) {
        cls = { kind: 'count', basis: 'label 含层/枚但 DATA_STATES.stack 没有同名宿 ⇒ count（B5a：数据面优先）' };
      }
    }

    violations.push(...assertFlagWrites(chr, rid, cls.kind, w));

    const label = reqString(view.label, ADAPTER_CODES.SCHEMA, at, 'label');
    const id = `${chr}.${rid}`;
    // ★ B5a：internal 也保留 max —— 生产数据的 internal 资源（穗穗.ssForm / 绯雪.fxForm / fxHy2）
    //   在引擎里同样走 `_set` 的 max 夹取；loader 对 internal 也要求 max 与数据一位不差。
    const maxKept = ['energy', 'stack', 'count', 'window', 'internal'].includes(cls.kind);
    const resource = { id, chr, key: rid, label, kind: cls.kind };

    if (maxKept) resource.max = toMax(view, at);
    else if (present(view.max)) {
      pushUnmapped('res.max.dropped', { at, kind: cls.kind, reason: 'B1a C1：非数值资源不得有 max', value: clone(view.max) });
    }

    const init = toInit(view, cls.kind, { surface: rres ? 'res' : 'stack', maxKept, at });
    if (init.mode === 'full' && !maxKept) {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.init`, 'init===max 但该 kind 不允许 max/full');
    }
    resource.init = init;

    if (present(view.chainMin) || present(view.onlyMode)) {
      resource.unlock = {};
      if (present(view.chainMin)) {
        if (!Number.isInteger(view.chainMin) || view.chainMin < 0) {
          throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.chainMin`, 'chainMin 必须是非负整数');
        }
        resource.unlock.chainMin = view.chainMin;
      }
      if (present(view.onlyMode)) resource.unlock.onlyMode = reqString(view.onlyMode, ADAPTER_CODES.SCHEMA, `${at}.onlyMode`, 'onlyMode');
    }

    const scope = view.targetScoped === true ? 'target' : 'self';
    resource.scope = scope;
    if (view.skillPool === true) resource.pool = { skillPool: true };

    // v2：层数资源的 dur/decay（旧 stack.dur / stack.decay）
    if (cls.kind === 'stack' && (present(view.dur) || present(view.decay))) {
      resource.stack = {};
      if (present(view.dur)) {
        if (isNum(view.dur)) resource.stack.dur = { mode: 'const', value: view.dur };
        else if (typeof view.dur === 'string' && view.dur.trim()) resource.stack.dur = { mode: 'expr', value: view.dur };
        else throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.dur`, `stack.dur 必须是正数或表达式（当前 ${typeName(view.dur)}）`);
      }
      if (present(view.decay)) {
        if (!DECAYS.includes(view.decay)) {
          throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.decay`, `stack.decay="${view.decay}" 不在 ${DECAYS.join('/')} 里`);
        }
        resource.stack.decay = view.decay;
      }
    }

    const ui = {};
    if (present((initFromAxis || {})[rid])) ui.rowField = reqString(initFromAxis[rid], ADAPTER_CODES.SCHEMA, `${at}.initFromAxis`, 'rowField');
    if (view.internal === true) ui.internal = true;
    if (present((legacy.condTerms || {})[rid])) ui.condTerm = rid;

// 读者：旧 res.passive（散文）→ 未映射（能机械核对的登记「已结构化」）；stack.buff（纯线性/条件型）→ PassiveDef
    const readerIds = [];
    if (asArray(view.passive).length) {
      const facts = legacyPassiveFacts(rid, stackDefs, rules);
      pushUnmapped('passive.legacyProse', facts ? {
        at,
        resolvedBy: {
          ruleIndex: facts.ruleIndex,
          stack: `${chr}.${facts.stackKey}`,
          buffId: facts.buffId,
          threshold: facts.threshold,
          per: facts.per,
          zone: facts.zone,
          cap: facts.cap,
          dur: facts.dur,
          decay: facts.decay,
        },
        reason: `旧 passive 散文已由现有结构完整表达（机械核对，不是猜）：stack「${facts.stackKey}」上限 ${facts.cap}`
          + `${facts.dur === null ? '' : ` / dur=${JSON.stringify(facts.dur)}`}${facts.decay ? ` / decay=${facts.decay}` : ''}，`
          + `其 buff${facts.buffId ? ` ${facts.buffId}` : ''} zone=${facts.zone} per=${facts.per}；`
          + `rules[${facts.ruleIndex}] 写 ${facts.stackKey} = min(${facts.cap}, floor(res.${rid}/${facts.threshold}))（阈值 ${facts.threshold} 点折 1 层）。`
          + '资源自身不另挂 PassiveDef（会与 stack.buff 双算）—— B1e 迁移时把散文降级为指向该 stack 的 note',
        entries: clone(view.passive),
      } : {
        at,
        reason: '旧 passive 只有 {what,kind} 散文，缺 threshold/per/zone，且现有 rules/stack 核不出「阈值 → 每层 → 乘区」三件套 —— 待裁，不猜',
        entries: clone(view.passive),
      });
    }
    if (rstack) {
      asArray(rstack.buff).forEach((b, bi) => {
        const built = buffReaderOf(b, { chr, rid, duration: rstack.dur });
        if (!built.reader) { pushUnmapped('stack.buff.shape', { at: `${at}.buff[${bi}]`, reason: built.reason, buff: clone(b) }); return; }
        if (!zoneEnum.includes(built.reader.zone)) {
          throw new AdapterError(ADAPTER_CODES.ZONE_UNKNOWN, `${at}.buff[${bi}].zone`,
            `zone="${built.reader.zone}" 不在乘区词表（${zoneEnum.length} 个：${zoneEnum.join('/')}）—— 写错会被静默丢弃`);
        }
        const n = passives.filter((p) => p.res === id).length + 1;
        built.reader.id = `${id}#pas${n}`;
        passives.push(built.reader);
        readerIds.push(built.reader.id);
        mapping.push({
          legacy: `stack.${rid}.buff[${bi}]`, model: `passives[${passives.length - 1}]`, id: built.reader.id,
          fields: [{ name: 'kind/per|value', transform: built.reader.kind === 'linear' ? `linear per=${built.reader.per}` : `conditional value=${built.reader.value}` }],
        });
      });
    }
    // ★ B4：从**规则门**抽 threshold PassiveDef（派单第 2 条）。判据（安全抽取，四条全成立才出条目）：
    //   ① 规则 `if` **只有一个比较子**且正好是 `res.<本资源> >= N` / `> N`（其余修饰一律不认 —— 复合门交给人工）；
    //   ② 该规则**自己写本资源**（gain/take/set/clear）—— 阈值是「这条规则的入口」而不是别处的散文；
    //   ③ 同一资源的**读者**里没有已声明同一门表达式（同一条门只声明一次）；
    //   ④ 阈值可判（数值），cmp 显式。
    //   **二选一 / 防双算**：条目标 `enforcedBy:'ruleGate'` 且**不带 per/value/buffRef**（不产任何乘区），
    //   引擎的 `if` 仍是唯一判定；loader 侧只读数（`applied:false`）不改门。同阈值多条规则合并成一条并列出全部规则下标。
    for (const th of thresholdReadersOf({ chr, rid, kind: cls.kind, rules, passives, resourceId: id })) {
      const n = passives.filter((p) => p.res === id).length + 1;
      th.id = `${id}#pas${n}`;
      passives.push(th);
      thresholdMirrors++;
      readerIds.push(th.id);
      mapping.push({
        legacy: th.legacyRule, model: `passives[${passives.length - 1}]`, id: th.id,
        fields: [{ name: 'kind/threshold', transform: `threshold ${th.cmp} ${th.threshold}（规则门只读镜像，enforcedBy=ruleGate）` }],
      });
    }
    // 窗口乘区读者（卡卡罗 C3）：只读镜像，不复制引擎的窗口判定或增益。
    for (const wr of windowBuffReadersOf({ chr, rid, kind: cls.kind, rules, passives, resourceId: id })) {
      const n = passives.filter((p) => p.res === id).length + 1;
      wr.id = `${id}#pas${n}`;
      passives.push(wr);
      readerIds.push(wr.id);
      mapping.push({
        legacy: wr.legacyRule, model: `passives[${passives.length - 1}]`, id: wr.id,
        fields: [{ name: 'kind/value', transform: `conditional value=${wr.value}（窗口读者只读镜像）` }],
      });
    }
    resource.readers = readerIds;
    if (readerIds.length === 0) resource.noReaderWhy = NO_READER_TEMPLATE(countReadSites({ res: resDefs, stack: stackDefs, rules }, rid));
    if (Object.keys(ui).length) resource.ui = ui;

    const notes = [`kind 判定：${cls.basis}`];
    if (surface === 'stack') notes.push('来自 DATA_STATES.stack（不是 res）');
    if (surface === 'res+stack') notes.push('res 与 stack 同键声明 → 合并为一条（同一运行时槽位 st.res[键]）');
    if (present(view.dur)) notes.push(`旧 stack.dur=${JSON.stringify(view.dur)} → resources[].stack.dur`);
    if (present(view.decay)) notes.push(`旧 stack.decay=${JSON.stringify(view.decay)} → resources[].stack.decay`);
    if (scope === 'target') notes.push(`scope=target；分桶=${bucketOf(cls.kind, scope)}`);
    if (present(view.max) && !maxKept) notes.push(`旧 max=${JSON.stringify(view.max)} 按 C1 丢弃`);
    if (view.internal === true) notes.push('旧 internal=true（不进满值/异常）');
    resource.legacy = {
      shape: sortedUnique([...Object.keys(rres || {}), ...Object.keys(rstack || {})]).join(','),
      ruleIndexes: sortedUnique([...w.gain, ...w.take, ...w.clear, ...w.set].map((x) => x.ruleIndex)),
      notes,
    };
    if (present(view.note)) resource.note = String(view.note);

    // ★ B5a：零写条目资源的三种「模型不接管写入」形态（每条都要有数据/引擎证据，不许为了准入硬塞）：
    //   ① engineGain —— 生成在引擎内联的 `DATA_RES_GAIN.<角色>.resKey`（RES_AUTO 经 Mech.stateSet 写本键）；
    //   ② inputOnly  —— init 表达式是轴级输入的原样拷贝（`axisVal('<键>')`），资源只被 if/读者使用；
    //   ③ param      —— 声明级参数：被其它资源的**写表达式**以 `res.<键>` 读取（占位值，原文未给数）。
    //   三者的共同语义 = **loader 一次都不写**（steps=0），因此不可能改动任何数字；它们仍要过 schema/loader 的
    //   逐条证据校验（数据源存在 / 轴级输入已声明 / 参数被写表达式引用），不是「死资源白名单」。
    const noWriteOps = !w.gain.length && !w.take.length && !w.clear.length && !w.set.length;
    if (noWriteOps && readerIds.length === 0) {
      const gainCfg = (legacy.resGain || {})[chr];
      const gainKey = (gainCfg && typeof gainCfg.resKey === 'string') ? gainCfg.resKey : '';
      if (gainKey && gainKey === rid) {
        resource.engineGain = 'DATA_RES_GAIN';
        notes.push('零写条目：生成侧在引擎内联 RES_AUTO（DATA_RES_GAIN.resKey）⇒ 模型只声明、不接管写入（B5a）');
      } else if (typeof view.init === 'string' && /axisVal\s*\(/.test(view.init)) {
        resource.inputOnly = true;
        const axisKey = (view.init.match(/axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)/) || [])[1];
        if (axisKey) resource.ui = { ...(resource.ui || {}), axisKey };
        notes.push(`零写条目：纯轴级输入（init = ${view.init}）⇒ 模型只声明、不接管写入（B5a）`);
      } else if (paramReadByWriteExpr(rules, rid)) {
        resource.param = true;
        notes.push('零写条目：声明级参数（被其它资源的写表达式以 res.<键> 读取）⇒ 模型只声明、不接管写入（B5a）');
      }
    }

    resources.push(resource);
    resMeta.set(rid, { resource, kind: cls.kind, surface, writes: w, def: view, res: rres, stack: rstack });
    mapping.push({
      legacy: `${surface}.${rid}`, model: `resources[${resources.length - 1}]`, id,
      fields: fieldsOf(view, resource, { rid, surface, maxKept, scope, cls, ui }),
    });
  }

  // 1b) 时刻戳：先定角色（window/icd/stamp），再决定是否升 WindowDef（收窄规则见 formRoleOf/windowPlan）
  for (const [rid, meta] of resMeta) {
    if (meta.kind !== 'form') continue;
    // B1e：引擎内联开窗的桥接（数据前提 + 源码证据双校验；任一不过就不桥接、退回 window.partial）
    const bridge = ENGINE_OPEN_BRIDGES.find((b) => b.chr === chr && b.rid === rid);
    const engineOpen = bridge && bridgeApplies(bridge, resDefs, legacy) ? assertEngineOpen(legacy.engine, bridge) : null;
    const plan = windowPlan(chr, rid, meta.def, meta.writes, readText, engineOpen);
    windows.push(plan);
    const resource = meta.resource;
    meta.formRole = plan.role;
    if (!resource.form) resource.form = { role: plan.role };
    resource.legacy.notes.push(`form.role=${plan.role}（${plan.basis}）`);
    if (!plan.candidate) continue;
    if (!plan.ok) {
      pushUnmapped('window.partial', {
        at: `${chr}.${rid}`, reasons: plan.reasons,
        reason: '窗口候选但不满足收窄条件 —— 已按 form.role="window" + StateWriteDef 建模，WindowDef 糖待裁',
      });
      continue;
    }
    resource.kind = 'window';
    resource.max = meta.def.max;
    resource.init = plan.plan.init;
    if (plan.plan.open) resource.open = plan.plan.open;
    resource.opens = plan.plan.opens;
    resource.refresh = plan.plan.refresh;
    resource.close = plan.plan.close;
    delete resource.form;
    resource.legacy.notes.push(`升 WindowDef：opens=${plan.plan.opens.length} 条 refresh=${plan.plan.refresh} close=${JSON.stringify(plan.plan.close)}；`
      + `开窗写点 rules[${plan.openRules.join(',')}]、关窗 rules[${plan.closeRules.join(',') || '无'}]`
      + `${plan.plan.open && plan.plan.open.fromInit ? '；open.fromInit（窗起点由 init 表达式决定）' : ''}`
      + `${plan.plan.open && plan.plan.open.fromEngine ? `；open.fromEngine（hook=${engineOpen.hook} @ ${engineOpen.file}:${engineOpen.line}；`
        + `writes=${engineOpen.writes.join('/')}；不建模=${engineOpen.notModeled.join('/')}）` : ''}`
      + `${plan.initNote ? `；${plan.initNote}` : ''}`);
    meta.kind = 'window';
  }

  // 2) 写原语 / 来源 / 消耗 / 异常
  const stateWrites = [];
  const sources = [];
  const consumers = [];
  const anomalies = [];
  const srcCounter = new Map();
  const useCounter = new Map();
  const setCounter = new Map();
  const anmCounter = new Map();
  const unknownByRes = new Map();
  const ruleOpIndex = [];

  rules.forEach((rule, i) => {
    const at = `${chr}.rules[${i}]`;
    if (present(rule.on) && !eventEnum.includes(rule.on)) {
      throw new AdapterError(ADAPTER_CODES.EVENT_UNKNOWN, `${at}.on`,
        `on="${rule.on}" 不在生产事件枚举（${eventEnum.join('/')}，共 ${eventEnum.length} 种）—— 引擎派发器不收`);
    }
    const why = reqString(rule.why, ADAPTER_CODES.SCHEMA, at, 'why（每条规则必须写原文出处）');
    const gate = gateExprs(rule, at);
    const when = present(rule.when) ? clone(rule.when) : undefined;
    if (present(when) && !isObj(when)) throw new AdapterError(ADAPTER_CODES.SCHEMA, `${at}.when`, `when 必须是对象（当前 ${typeName(when)}）`);
    const anyChr = rule.anyChr === true;
    const attribution = { by: anyChr ? 'anyChr' : 'self', scope: 'self' };

    // 2.0 set → StateWriteDef（v2：写原语的唯一归宿）
    for (const [rid, value] of Object.entries(rule.set || {})) {
      const meta = resMeta.get(rid);
      if (!meta) {
        throw new AdapterError(ADAPTER_CODES.TARGET_NOT_RESOURCE, `${at}.set.${rid}`, `${chr}: 规则写了未声明的资源 "${rid}"`);
      }
      const flagNumeric = meta.kind === 'flag' && !(typeof value === 'boolean'
        || (typeof value === 'string' && value.trim() && !/^[\s\d.]+$/.test(value)));
      if (flagNumeric) {
        pushUnmapped('flag.numericWrite', {
          at: `${at}.set.${rid}`, ruleIndex: i, rid, value: clone(value),
          reason: 'F4：flag 只允许布尔写；该数值写被拒绝（引擎 `_set` 对 flag 走 `!!v`，改 true/false 即等价）',
        });
        ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'set', entity: null });
        mapping.push({ legacy: `rules[${i}].set.${rid}`, model: '—（未映射）', id: null, fields: [{ name: 'stateWrite', transform: 'flag.numericWrite' }] });
        continue;
      }
      const n = (setCounter.get(rid) || 0) + 1;
      setCounter.set(rid, n);
      const wr = stateWriteOf(chr, rid, meta.kind, { ruleIndex: i, value, rule }, n, meta.formRole);
      stateWrites.push(wr);
      ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'set', entity: wr.id });
      mapping.push({
        legacy: `rules[${i}].set.${rid}`, model: `stateWrites[${stateWrites.length - 1}]`, id: wr.id,
        fields: [{ name: 'op/value', transform: `set ${wr.value.mode}${wr.role ? ` role=${wr.role}` : ''}` }],
      });
    }

    // 2.1 gain → SourceDef
    for (const [rid, value] of Object.entries(rule.gain || {})) {
      const meta = resMeta.get(rid);
      const resId = `${chr}.${rid}`;
      if (meta.kind === 'flag') {
        throw new AdapterError(ADAPTER_CODES.FLAG_NUMERIC_WRITE, `${at}.gain`,
          `flag 资源 "${rid}" 被数值写（gain）—— C8/INV-10：flag 不参与数值写`);
      }
      const n = (srcCounter.get(rid) || 0) + 1;
      srcCounter.set(rid, n);
      const src = {
        id: `${resId}#src${n}`,
        res: resId,
        on: rule.on,
        phase: phaseOf(rule),
        amount: amountOf(value, `${at}.gain.${rid}`, rid),
        per: perOf(rule),
        attribution: clone(attribution),
        why,
        legacyRule: i,
        note: `per 由 on 派生（${rule.on}→${perOf(rule)}）；phase ${rule.phase ? '直搬' : '按引擎缺省'}`
          + `${anyChr ? '；anyChr：队伍中任意角色触发，收益记给资源持有者' : '；attribution 按 self/self 落'}`,
      };
      if (when) src.when = when;
      if (gate.length) src.gate = gate;
      if (present(rule.icd)) src.icd = rule.icd;
      if (present(rule.oncePerChr)) src.oncePerChr = !!rule.oncePerChr;
      // ★ dmg-jingran-yinghuo（2026-12-12）：`oncePerAction` = 「每次施放只触发一次」的**规则级门**。
      //   模型面必须一起搬（与 icd/oncePerChr 同款）：漏搬 = 模型以为这条每次命中都写，
      //   迁移后按「每击一次」判 ⇒ 收益放大。loader 的 `trigger()` 同批核这个字段（fail-closed）。
      if (present(rule.oncePerAction)) src.oncePerAction = !!rule.oncePerAction;
      if (anyChr) src.anyChr = true;
      sources.push(src);
      const origin = { chr, rid, ruleIndex: i, op: 'gain' };
      if (src.amount.mode === 'unknown' || src.amount.mode === 'param') {
        if (!unknownByRes.has(rid)) unknownByRes.set(rid, []);
        unknownByRes.get(rid).push({ source: src, origin });
      }
      ruleOpIndex.push({ ...origin, entity: src.id });
      mapping.push({
        legacy: `rules[${i}].gain.${rid}`, model: `sources[${sources.length - 1}]`, id: src.id,
        fields: [{ name: 'amount', transform: `mode=${src.amount.mode}` }],
      });
    }

    // 2.2 take / clear → ConsumerDef（v2：带 gate / icd / anyChr）
    for (const [rid, value] of Object.entries(rule.take || {})) {
      const meta = resMeta.get(rid);
      const resId = `${chr}.${rid}`;
      if (meta.kind === 'flag') {
        throw new AdapterError(ADAPTER_CODES.FLAG_NUMERIC_WRITE, `${at}.take`,
          `flag 资源 "${rid}" 被数值消耗（take）—— 只能 clear`);
      }
      const n = (useCounter.get(rid) || 0) + 1;
      useCounter.set(rid, n);
      const mode = value === 'all' ? 'all' : 'upTo';
      const use = {
        id: `${resId}#use${n}`, res: resId, on: rule.on, phase: phaseOf(rule), mode,
        attribution: clone(attribution), why, legacyRule: i,
        note: '旧 take 语义 = min(当前, N)（引擎 `_steps` 先算 amt、再由 `_set` 夹 0）⇒ upTo',
      };
      if (mode === 'upTo') {
        // ★ B5a：`axisVal('k')` / `min(res.<本键>, axisVal('k'))` 保留为 unknown（读数留痕、轴级输入默认 0），
        //   不再降级成 expr（loader 对 expr 读 axisVal 会整条 fail-closed：千咲.锯环残响 / 嘉贝莉娜.ember /
        //   椿.蕊 / 秧秧·玄翎.流响）。
        use.amount = amountOf(value, `${at}.take.${rid}`, rid);
      }
      if (when) use.when = when;
      if (gate.length) use.gate = gate;
      if (present(rule.icd)) use.icd = rule.icd;
      // ★ dmg-jingran-yinghuo（2026-12-12）：按施放去重（与 sources 同源；见 rules[].oncePerAction 的注释）。
      if (present(rule.oncePerAction)) use.oncePerAction = !!rule.oncePerAction;
      if (anyChr) use.anyChr = true;
      consumers.push(use);
      ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'take', entity: use.id });
      mapping.push({ legacy: `rules[${i}].take.${rid}`, model: `consumers[${consumers.length - 1}]`, id: use.id, fields: [{ name: 'mode', transform: mode }] });
    }
    for (const rid of asArray(rule.clear)) {
      const resId = `${chr}.${rid}`;
      const n = (useCounter.get(rid) || 0) + 1;
      useCounter.set(rid, n);
      const use = {
        id: `${resId}#use${n}`, res: resId, on: rule.on, phase: phaseOf(rule), mode: 'clear',
        attribution: clone(attribution), why, legacyRule: i,
        note: '旧 clear：flag 写 false、数值写 0（引擎 `_steps`）',
      };
      if (when) use.when = when;
      if (gate.length) use.gate = gate;
      if (anyChr) use.anyChr = true;
      consumers.push(use);
      ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'clear', entity: use.id });
      mapping.push({ legacy: `rules[${i}].clear.${rid}`, model: `consumers[${consumers.length - 1}]`, id: use.id, fields: [{ name: 'mode', transform: 'clear' }] });
    }

    // 2.4 资源面之外的原语：逐 op 汇总（一个 op 一条未映射）
    for (const op of OUT_OF_FACE_OPS) {
      if (!present(rule[op])) continue;
      if (!opOutOfScope.has(op)) opOutOfScope.set(op, { count: 0, ruleIndexes: [] });
      const rec = opOutOfScope.get(op);
      rec.count++;
      rec.ruleIndexes.push(i);
    }
  });

  for (const [op, rec] of opOutOfScope) {
    pushUnmapped('rule.op.outOfResourceFace', { at: chr, op, n: rec.count, ruleIndexes: rec.ruleIndexes, reason: '不在资源模型面（乘区/Buff/追加段/序列/治疗等）' });
  }

  // 3) 确定性（聚合视图）+ 异常
  for (const [rid, meta] of resMeta) {
    const unknown = unknownByRes.get(rid) || [];
    const rdef = meta.def;
    let gen;
    if (present(rdef.gen)) {
      gen = String(rdef.gen);
      if (gen === 'param' || gen === 'na') {
        if (!allowGenParamNa) {
          throw new AdapterError(ADAPTER_CODES.GEN_PARAM_DISABLED, `${chr}.${rid}.gen`,
            `gen="${gen}" 需要显式开启 allowGenParamNa（F5：param/na 默认关闭；旧库当前 0 条）`);
        }
      } else if (gen !== 'known' && gen !== 'unknown') {
        throw new AdapterError(ADAPTER_CODES.SCHEMA, `${chr}.${rid}.gen`,
          `gen="${gen}" 不是 known/unknown（+param/na 需显式开关）`);
      }
    } else {
      gen = unknown.length ? 'unknown' : 'known';
      if (unknown.length) {
        pushUnmapped('determinism.inferred', {
          at: `${chr}.${rid}`,
          reason: `旧声明没有 gen，但 ${unknown.length} 条来源是 axisVal ⇒ 包内聚合为 unknown（旧库「缺省 known」会与来源矛盾）`,
        });
      }
    }
    const det = { gen };
    if (present(rdef.genWhy)) {
      if (typeof rdef.genWhy !== 'string') throw new AdapterError(ADAPTER_CODES.SCHEMA, `${chr}.${rid}.genWhy`, 'genWhy 必须是字符串');
      det.why = rdef.genWhy;
    }
    if (gen === 'unknown') {
      if (!present(det.why) || !String(det.why).trim()) {
        if (present(rdef.gen)) {
          throw new AdapterError(ADAPTER_CODES.GEN_UNKNOWN_NO_WHY, `${chr}.${rid}.genWhy`, 'gen="unknown" 必须写非空 genWhy（C13）');
        }
        det.why = `旧声明未写 gen/genWhy；来源 ${unknown.map((u) => `rules[${u.origin.ruleIndex}]`).join('、')} 用 axisVal 读取单次量（原文未给数）`;
      }
      if (unknown.length === 0) {
        throw new AdapterError(ADAPTER_CODES.GEN_UNKNOWN_NO_SOURCE, `${chr}.${rid}`,
          'gen="unknown" 但没有任何 amount.mode=unknown 的来源（C2 双向）—— 旧声明与来源不一致');
      }
    } else if (gen === 'known' && unknown.length) {
      throw new AdapterError(ADAPTER_CODES.GEN_UNKNOWN_NO_SOURCE, `${chr}.${rid}`,
        `gen="known" 却挂了 ${unknown.length} 条未知来源（C2 双向）—— 聚合确定性被来源推翻`);
    }
    meta.resource.determinism = det;

    const singleAxis = unknown.length === 1 && unknown[0].source.amount.mode === 'unknown' ? unknown[0].source.amount.unknownInput : null;
    if (singleAxis) {
      meta.resource.ui = { ...(meta.resource.ui || {}), axisKey: singleAxis };
    }
    for (const u of unknown) {
      const n = (anmCounter.get(rid) || 0) + 1;
      anmCounter.set(rid, n);
      const isParam = u.source.amount.mode === 'param';
      const anm = {
        id: `${chr}.${rid}#anm${n}`,
        res: `${chr}.${rid}`,
        source: u.source.id,
        kind: isParam ? 'paramMissing' : 'genUnknown',
        resolveBy: isParam ? 'param' : 'consume',
        blockingRule: isParam ? { knownEnough: 'no' } : { knownEnough: 'no', allConsume: 'always', thresholdReached: 'no' },
        sigKeys: [...DEFAULT_SIG_KEYS],
        pinAllowed: !isParam,
        targetScoped: meta.resource.scope === 'target',
        ui: { rowBadge: isParam ? '参数未知' : '生成未知', barText: meta.resource.label },
      };
      anomalies.push(anm);
      mapping.push({
        legacy: `rules[${u.origin.ruleIndex}].gain.${rid}（未知量）`, model: `anomalies[${anomalies.length - 1}]`, id: anm.id,
        fields: [{ name: 'kind', transform: anm.kind }],
      });
    }
  }

  // 4) 轴级输入：按**包内实际读取**取子集（与 C14 同一扫描器，杜绝 W14 死输入）
  const draft = {
    version: 2, chr, ...(surfaceLabel || {}),
    note: opts.note || 'B1c 只读迁移（dry-run）',
    axisInputs: [], resources, stateWrites, sources, consumers, passives, anomalies,
  };
  const { calls, inputs } = collectAxisReads(draft);
  const usedKeys = sortedUnique([...calls.map((c) => c.key), ...inputs.map((i) => i.key)]);
  const axisDeclared = new Map();
  for (const f of asArray(((legacy.axisFields || {})._axis || {}).fields)) axisDeclared.set(f.key, f);
  const axisInputs = [];
  for (const key of usedKeys) {
    const f = axisDeclared.get(key);
    if (!f) {
      throw new AdapterError(ADAPTER_CODES.AXIS_UNDECLARED, `${chr}.axisInputs.${key}`,
        `包内读了 axisVal('${key}')/unknownInput="${key}"，但 DATA_AXIS_FIELDS._axis 没有同名字段（C14）`);
    }
    const item = { key };
    if (present(f.type)) item.type = String(f.type);
    if (present(f.def)) {
      if (!isNum(f.def)) throw new AdapterError(ADAPTER_CODES.SCHEMA, `${chr}.axisInputs.${key}.def`, '轴级输入的 def 必须是有限数');
      item.def = f.def;
    }
    if (present(f.min)) item.min = f.min;
    if (present(f.max)) item.max = f.max;
    const dropped = ['label', 'opts', 'unit'].filter((k) => present(f[k]) && String(f[k]).trim());
    const note = [present(f.note) ? String(f.note) : '', dropped.length ? `（旧字段 ${dropped.join('/')} 未迁移）` : ''].join('');
    if (note) item.note = note;
    axisInputs.push(item);
  }
  draft.axisInputs = axisInputs;

  // 5) 未映射：读者表达式（targetScoped 的分桶差异已在 B1d 由 W-20 裁定消除：所有 state 都 perTarget）
  for (const [rid, meta] of resMeta) {
    if (meta.resource.readers.length) continue;
    const n = countReadSites({ res: resDefs, stack: stackDefs, rules }, rid);
    if (n > 0) pushUnmapped('reader.expression', { at: `${chr}.${rid}`, readSites: n });
  }

  return {
    na: false, bundle: null, resources, passives, windows, resMeta, stateWrites, sources, consumers, anomalies,
    mapping, unmapped, violations, ruleOpIndex, thresholdMirrors, counts: null,
  };
}

/**
 * 角色包：声明面 + 角色级额外实体（resGain / manualField / resCol）。
 * @throws {AdapterError} 硬错误（缺字段 / 歧义 / flag 数值写 / 未知事件 / 未知 kind / 口径关闭的 param|na …）
 */
export function convertCharacter(chr, legacy, opts = {}) {
  const state = (legacy.states || {})[chr];
  if (!isObj(state)) throw new AdapterError(ADAPTER_CODES.SCHEMA, chr, `DATA_STATES 里没有角色 "${chr}"`);
  const resDefs = state.res || {};
  const stackDefs = state.stack || {};
  const rules = asArray(state.rules);
  const surface = convertSurface({
    chr,
    resDefs,
    stackDefs,
    rules,
    initFromAxis: state.initFromAxis || {},
    legacy,
    opts,
  });

  if (surface.na) {
    const naOps = new Map();
    rules.forEach((rule, i) => {
      for (const op of OUT_OF_FACE_OPS) {
        if (!present(rule[op])) continue;
        if (!naOps.has(op)) naOps.set(op, { count: 0, ruleIndexes: [] });
        naOps.get(op).count++;
        naOps.get(op).ruleIndexes.push(i);
      }
    });
    const naUnmapped = [...naOps.entries()].map(([op, rec]) => ({
      class: 'rule.op.outOfResourceFace', chr, at: chr, op, n: rec.count, ruleIndexes: rec.ruleIndexes,
      reason: '不在资源模型面（该角色没有资源声明，规则全是乘区/Buff/追加段）',
    }));
    return {
      na: true,
      bundle: {
        version: 2, scope: 'character', chr, note: 'N/A：DATA_STATES 没有 res/stack（总账 §1.4：不凭空造资源）；规则只在乘区面',
        axisInputs: [], resources: [], stateWrites: [], sources: [], consumers: [], passives: [], anomalies: [],
      },
      mapping: [], unmapped: naUnmapped, windows: [], ruleOpIndex: [], violations: [],
      counts: {
        resources: 0, resKeys: 0, stackKeys: 0, sources: 0, consumers: 0, passives: 0, thresholdMirrors: 0, anomalies: 0,
        axisInputs: 0, windows: 0, stateWrites: 0, manualFields: 0, resGain: 0, unmapped: naUnmapped.length, outOfScopeRules: rules.length,
      },
    };
  }

  const unmapped = surface.unmapped;
  const pushUnmapped = (code, entry) => unmapped.push({ class: code, chr, ...entry });
  const mapping = surface.mapping;
  const bundle = {
    version: 2, scope: 'character', chr,
    note: opts.note || 'B1c 只读迁移（dry-run）',
    axisInputs: [], resources: surface.resources, stateWrites: surface.stateWrites,
    sources: surface.sources, consumers: surface.consumers, passives: surface.passives, anomalies: surface.anomalies,
  };

  // resCol：命中唯一同名资源 → ui.resCol；命中多条 → 歧义；一条都没有 → ManualFieldDef（v2）
  const resCol = (legacy.axisResCol || {})[chr];
  const resColHit = resCol ? Object.keys(resDefs).filter((rid) => resDefs[rid].label === resCol.label) : [];
  const manualFields = [];
  if (resCol && resColHit.length === 1) {
    const target = surface.resources.find((r) => r.key === resColHit[0]);
    if (target) {
      target.ui = { ...(target.ui || {}), resCol: resCol.label };
    }
  } else if (resCol && resColHit.length > 1) {
    pushUnmapped('resCol.ambiguous', { at: `${chr}.DATA_AXIS_RES_COL`, reason: `资源列 "${resCol.label}" 命中多条资源`, hits: resColHit });
  } else if (resCol) {
    manualFields.push({
      id: `${chr}.resCol`, chr, label: resCol.label, kind: resCol.kind === 'layers' ? 'layers' : 'gate',
      ...(present(resCol.unit) ? { unit: String(resCol.unit) } : {}),
      ...(present(resCol.hint) ? { hint: String(resCol.hint) } : {}),
      why: reqString(resCol.why, ADAPTER_CODES.SCHEMA, `${chr}.DATA_AXIS_RES_COL.why`, 'why（资源列没有同名资源时必须写原文出处）'),
      source: 'DATA_AXIS_RES_COL',
    });
    mapping.push({ legacy: `DATA_AXIS_RES_COL.${chr}`, model: `manualFields[0]`, id: `${chr}.resCol`, fields: [{ name: 'label/kind', transform: `${resCol.label}/${resCol.kind}` }] });
  }
  if (manualFields.length) bundle.manualFields = manualFields;

  // DATA_RES_GAIN：normal/coop 两支 + 窗口规则（v2 实体）
  const gain = (legacy.resGain || {})[chr];
  let resGain = null;
  if (isObj(gain)) {
    const resId = `${chr}.${gain.resKey || gain.resName}`;
    const resDef = surface.resources.find((r) => r.id === resId);
    if (!resDef) {
      pushUnmapped('resGain.noResource', {
        at: `DATA_RES_GAIN.${chr}`, resName: gain.resName, resKey: gain.resKey,
        reason: `DATA_RES_GAIN 指向的【${gain.resName}】在本角色没有同名资源（resKey=${gain.resKey}）`,
      });
    } else {
      const branches = asArray(gain.rules).map((r) => ({
        kind: r.kind,
        amount: isNum(r.gain) ? { mode: 'const', value: r.gain } : { mode: 'expr', value: String(r.gain) },
        ...(present(r.icd) ? { icd: r.icd } : {}),
        why: reqString(r.why, ADAPTER_CODES.SCHEMA, `DATA_RES_GAIN.${chr}.${r.kind}.why`, 'why'),
      }));
      resGain = {
        id: `${chr}#resGain`, res: resId,
        ...(present(gain.cap) ? { cap: gain.cap } : {}),
        ...(present(gain.auto) ? { auto: !!gain.auto } : {}),
        branches,
        ...(isObj(gain.window) ? {
          window: {
            on: asArray(gain.window.on).map(String),
            ...(present(gain.window.icd) ? { icd: gain.window.icd } : {}),
            dur: gain.window.dur,
            why: reqString(gain.window.why, ADAPTER_CODES.SCHEMA, `DATA_RES_GAIN.${chr}.window.why`, 'why'),
          },
        } : {}),
      };
      bundle.resGain = resGain;
      mapping.push({
        legacy: `DATA_RES_GAIN.${chr}`, model: 'resGain', id: `${chr}#resGain`,
        fields: [
          { name: 'resName/resKey', transform: `→ ${resId}` },
          { name: 'rules[]', transform: `${branches.length} 支：${branches.map((b) => b.kind).join('/')}` },
          { name: 'window', transform: resGain.window ? `on=${resGain.window.on.join(',')} dur=${resGain.window.dur}` : '无' },
        ],
      });
    }
  }

  // 轴级输入：与 convertSurface 内同一扫描器，但这里扫的是**齐备后的包**（含 resGain 的表达式）
  {
    const { calls, inputs } = collectAxisReads(bundle);
    const usedKeys = sortedUnique([...calls.map((c) => c.key), ...inputs.map((i) => i.key)]);
    const axisDeclared = new Map();
    for (const f of asArray(((legacy.axisFields || {})._axis || {}).fields)) axisDeclared.set(f.key, f);
    for (const key of usedKeys) {
      const f = axisDeclared.get(key);
      if (!f) {
        throw new AdapterError(ADAPTER_CODES.AXIS_UNDECLARED, `${chr}.axisInputs.${key}`,
          `包内读了 axisVal('${key}')/unknownInput="${key}"，但 DATA_AXIS_FIELDS._axis 没有同名字段（C14）`);
      }
      const item = { key };
      if (present(f.type)) item.type = String(f.type);
      if (present(f.def)) item.def = f.def;
      if (present(f.min)) item.min = f.min;
      if (present(f.max)) item.max = f.max;
      const dropped = ['label', 'opts', 'unit'].filter((k) => present(f[k]) && String(f[k]).trim());
      const note = [present(f.note) ? String(f.note) : '', dropped.length ? `（旧字段 ${dropped.join('/')} 未迁移）` : ''].join('');
      if (note) item.note = note;
      bundle.axisInputs.push(item);
    }
  }

  return {
    na: false,
    bundle,
    mapping,
    unmapped,
    violations: surface.violations,
    windows: surface.windows,
    ruleOpIndex: surface.ruleOpIndex,
    counts: {
      resources: surface.resources.length,
      resKeys: Object.keys(resDefs).length,
      stackKeys: Object.keys(stackDefs).length,
      sources: surface.sources.length,
      consumers: surface.consumers.length,
      passives: surface.passives.length,
      thresholdMirrors: surface.thresholdMirrors || 0,
      anomalies: surface.anomalies.length,
      axisInputs: bundle.axisInputs.length,
      windows: surface.resources.filter((r) => r.kind === 'window').length,
      stateWrites: surface.stateWrites.length,
      manualFields: manualFields.length,
      resGain: resGain ? 1 : 0,
      unmapped: unmapped.length,
      outOfScopeRules: surface.unmapped.filter((u) => u.class === 'rule.op.outOfResourceFace').reduce((n, u) => n + u.n, 0),
    },
  };
}

/**
 * 通用块（旧 DATA_STATES_GENERIC）→ scope:"generic" 的模型包。
 * 3 块只有乘区/追加段规则（没有资源）⇒ 归「超出模型面」并逐规登记，不硬造实体。
 */
export function convertGenericBlock(block, legacy, opts = {}) {
  if (!isObj(block)) throw new AdapterError(ADAPTER_CODES.SCHEMA, 'generic', `DATA_STATES_GENERIC 的块必须是对象（当前 ${typeName(block)}）`);
  const id = reqString(block.id, ADAPTER_CODES.SCHEMA, 'DATA_STATES_GENERIC', '块 id');
  const rules = asArray(block.rules);
  const surface = convertSurface({
    chr: id,
    resDefs: block.res || {},
    stackDefs: block.stack || {},
    rules,
    initFromAxis: {},
    legacy,
    opts,
    surfaceLabel: {
      scope: 'generic',
      ...(present(block.whenSet) ? { whenSet: String(block.whenSet) } : {}),
      instantiate: present(block.whenSet) ? 'perWearer' : 'owner',
    },
  });
  if (surface.na) {
    const ops = new Map();
    rules.forEach((rule, i) => {
      for (const op of OUT_OF_FACE_OPS) {
        if (!present(rule[op])) continue;
        if (!ops.has(op)) ops.set(op, { count: 0, ruleIndexes: [] });
        ops.get(op).count++;
        ops.get(op).ruleIndexes.push(i);
      }
    });
    if (ops.size === 0) {
      throw new AdapterError(ADAPTER_CODES.SCHEMA, id, '通用块既没有资源也没有可登记的原语 —— 不产空包（避免静默丢弃）');
    }
    return {
      id, whenSet: block.whenSet || null, na: true, ok: true, bundle: null,
      unmapped: [...ops.entries()].map(([op, rec]) => ({
        class: 'genericRule.outOfFace', chr: null, at: `DATA_STATES_GENERIC.${id}`, op, n: rec.count,
        ruleIndexes: rec.ruleIndexes,
        reason: '通用块里只有乘区/Buff/追加段规则（没有资源实体）⇒ 超出资源模型面，逐规登记不硬造',
      })),
      counts: { resources: 0, sources: 0, consumers: 0, stateWrites: 0, passives: 0, anomalies: 0, axisInputs: 0, windows: 0 },
    };
  }
  const bundle = {
    version: 2, scope: 'generic', chr: id,
    ...(present(block.whenSet) ? { whenSet: String(block.whenSet) } : {}),
    instantiate: present(block.whenSet) ? 'perWearer' : 'owner',
    note: `通用块 ${id}${block.status ? `：${String(block.status).slice(0, 120)}` : ''}`,
    axisInputs: [], resources: surface.resources, stateWrites: surface.stateWrites,
    sources: surface.sources, consumers: surface.consumers, passives: surface.passives, anomalies: surface.anomalies,
  };
  const { calls, inputs } = collectAxisReads(bundle);
  const usedKeys = sortedUnique([...calls.map((c) => c.key), ...inputs.map((i) => i.key)]);
  const axisDeclared = new Map();
  for (const f of asArray(((legacy.axisFields || {})._axis || {}).fields)) axisDeclared.set(f.key, f);
  for (const key of usedKeys) {
    const f = axisDeclared.get(key);
    if (!f) {
      throw new AdapterError(ADAPTER_CODES.AXIS_UNDECLARED, `${id}.axisInputs.${key}`,
        `通用块读了 axisVal('${key}')/unknownInput="${key}"，但 DATA_AXIS_FIELDS._axis 没有同名字段（C14）`);
    }
    const item = { key };
    if (present(f.type)) item.type = String(f.type);
    if (present(f.def)) item.def = f.def;
    if (present(f.min)) item.min = f.min;
    if (present(f.max)) item.max = f.max;
    bundle.axisInputs.push(item);
  }
  return {
    id, whenSet: block.whenSet || null, na: false, ok: true, bundle,
    unmapped: surface.unmapped,
    violations: surface.violations,
    windows: surface.windows,
    ruleOpIndex: surface.ruleOpIndex,
    counts: {
      resources: surface.resources.length, sources: surface.sources.length, consumers: surface.consumers.length,
      stateWrites: surface.stateWrites.length, passives: surface.passives.length,
      thresholdMirrors: surface.thresholdMirrors || 0, anomalies: surface.anomalies.length,
      axisInputs: bundle.axisInputs.length, windows: surface.resources.filter((r) => r.kind === 'window').length,
    },
  };
}
// ────────────────────────────────────────────────────────────── 全量转换 + 对账

/**
 * 全量转换（逐角色独立包 + 通用块独立包，避免跨角色引用把 REF 校验搅在一起）。
 * @returns {{characters, generics, errors, summary, unmappedGroups}}
 */
export function convertAll(legacy, opts = {}) {
  const eventEnum = opts.eventEnum || deriveEventEnum(legacy).events;
  const zoneEnum = opts.zoneEnum || deriveZoneEnum(legacy).zones;
  const chars = Object.keys(legacy.states || {}).filter((k) => !k.startsWith('_')).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const characters = [];
  const generics = [];
  const errors = [];
  const unmappedSummary = new Map();
  const pushGroup = (code, entry) => {
    if (!unmappedSummary.has(code)) unmappedSummary.set(code, []);
    unmappedSummary.get(code).push(entry);
  };
  // ★ B5a：approxKeys 也要透传给 validateModel（amount.inputs 的 approx 键声明口来自 DATA_APPROX.items）。
  const modelOpts = {
    eventEnum, zoneEnum,
    ...(Array.isArray(opts.approxKeys) ? { approxKeys: opts.approxKeys } : {}),
    ...(opts.allowGenParamNa ? { allowGenParamNa: true } : {}),
  };

  for (const chr of chars) {
    try {
      const r = convertCharacter(chr, legacy, { ...opts, eventEnum, zoneEnum });
      if (r.na) {
        for (const u of r.unmapped) pushGroup(u.class, u);
        characters.push({
          chr, na: true, ok: true, bundle: r.bundle, mapping: [], unmapped: r.unmapped, windows: [], ruleOpIndex: [], counts: r.counts,
          model: { ok: true, errors: [], warnings: [], counts: null, codes: [], warnCodes: [] },
        });
        continue;
      }
      const modelReport = validateModel(r.bundle, modelOpts);
      if (!modelReport.ok) {
        for (const e of modelReport.errors) {
          errors.push({ chr, code: ADAPTER_CODES.MODEL_INVALID, at: e.path, message: `[${e.code}] ${e.message}` });
        }
      }
      for (const u of r.unmapped) pushGroup(u.class, u);
      characters.push({
        chr, ok: modelReport.ok, bundle: r.bundle, mapping: r.mapping, unmapped: r.unmapped,
        windows: r.windows, ruleOpIndex: r.ruleOpIndex, violations: r.violations, counts: r.counts,
        model: { ok: modelReport.ok, errors: modelReport.errors, warnings: modelReport.warnings, counts: modelReport.counts, codes: modelReport.codes, warnCodes: modelReport.warnCodes },
      });
    } catch (e) {
      if (!(e instanceof AdapterError)) throw e;
      errors.push({ chr, code: e.code, at: e.at, message: e.message });
      characters.push({ chr, ok: false, bundle: null, mapping: [], unmapped: [], windows: [], ruleOpIndex: [], counts: null, model: null, failed: { code: e.code, at: e.at, message: e.message } });
    }
  }

  // 通用块（旧 DATA_STATES_GENERIC）：自成一包；只有乘区/Buff/追加段的块逐规登记「超出模型面」
  for (const block of asArray(legacy.statesGeneric)) {
    try {
      const g = convertGenericBlock(block, legacy, { ...opts, eventEnum, zoneEnum });
      for (const u of g.unmapped) pushGroup(u.class, u);
      if (!g.bundle) {
        generics.push({ id: g.id, whenSet: g.whenSet, ok: true, na: true, bundle: null, unmapped: g.unmapped, counts: g.counts, model: { ok: true, errors: [], warnings: [], codes: [] } });
        continue;
      }
      const modelReport = validateModel(g.bundle, modelOpts);
      if (!modelReport.ok) {
        for (const e of modelReport.errors) {
          errors.push({ chr: g.id, code: ADAPTER_CODES.MODEL_INVALID, at: e.path, message: `[${e.code}] ${e.message}` });
        }
      }
      generics.push({
        id: g.id, whenSet: g.whenSet, ok: modelReport.ok, na: false, bundle: g.bundle, unmapped: g.unmapped,
        ruleOpIndex: g.ruleOpIndex, violations: g.violations, counts: g.counts, windows: g.windows || [],
        model: { ok: modelReport.ok, errors: modelReport.errors, warnings: modelReport.warnings, counts: modelReport.counts, codes: modelReport.codes, warnCodes: modelReport.warnCodes },
      });
    } catch (e) {
      if (!(e instanceof AdapterError)) throw e;
      errors.push({ chr: block && block.id, code: e.code, at: e.at, message: e.message });
      generics.push({ id: block && block.id, ok: false, na: false, bundle: null, unmapped: [], counts: null, model: null, failed: { code: e.code, at: e.at, message: e.message } });
    }
  }

  // 全局面：条件术语废弃（一次，不按角色重复）、轴级输入被丢字段（一次）
  for (const [term, meta] of Object.entries(legacy.condTerms || {})) {
    if (meta && meta._deprecated) {
      pushGroup('condTerm.deprecated', { class: 'condTerm.deprecated', chr: null, at: `DATA_COND_TERMS.${term}`, reason: meta._deprecatedWhy || '已标 _deprecated' });
    }
  }
  for (const f of asArray((legacy.axisFields || {})._axis && (legacy.axisFields || {})._axis.fields)) {
    const dropped = ['label', 'opts', 'unit'].filter((k) => present(f[k]) && String(f[k]).trim());
    if (dropped.length) pushGroup('axisInput.extraFields', { class: 'axisInput.extraFields', chr: null, at: `DATA_AXIS_FIELDS._axis.${f.key}`, fields: dropped });
  }

  const violations = [...characters, ...generics].flatMap((c) => (c.violations || []));
  const summary = summarize(characters, generics, errors, legacy, eventEnum, zoneEnum, [...unmappedSummary.entries()]);
  summary.violations = violations.length;
  return {
    characters, generics, errors, violations, summary, legacy,
    unmappedGroups: [...unmappedSummary.entries()].map(([code, entries]) => ({ code, n: entries.length, entries })),
  };
}

/** 所有「声明面」：角色包 + 通用块包（对账与统计都按同一口径遍历）。 */
const surfacesOf = (conv) => [
  ...conv.characters.filter((c) => c.bundle).map((c) => ({ chr: c.chr, bundle: c.bundle, ruleOpIndex: c.ruleOpIndex || [], unmapped: c.unmapped || [], windows: c.windows || [], counts: c.counts || null })),
  ...conv.generics.filter((g) => g.bundle).map((g) => ({ chr: g.id, bundle: g.bundle, ruleOpIndex: g.ruleOpIndex || [], unmapped: g.unmapped || [], windows: [], counts: g.counts || null })),
];

function summarize(characters, generics, errors, legacy, eventEnum, zoneEnum, unmappedGroups) {
  const kindTally = new Map();
  const basisTally = new Map();
  const byClass = new Map();
  for (const g of unmappedGroups) byClass.set(g[0], g[1].length);
  let res = 0, src = 0, use = 0, pas = 0, anm = 0, win = 0, axis = 0, out = 0, resKeys = 0, stackKeys = 0;
  let writes = 0, manual = 0, resGain = 0, genericRes = 0;
  let gSrc = 0, gUse = 0, gPas = 0, gAnm = 0, gWin = 0, gWrites = 0;
  const tally = (c, generic = false) => {
    if (!c.counts) return;
    if (generic) {
      genericRes += c.counts.resources; gSrc += c.counts.sources; gUse += c.counts.consumers;
      gPas += c.counts.passives; gAnm += c.counts.anomalies; gWin += c.counts.windows || 0;
      gWrites += c.counts.stateWrites || 0;
      return;
    }
    res += c.counts.resources; src += c.counts.sources; use += c.counts.consumers;
    pas += c.counts.passives; anm += c.counts.anomalies; win += c.counts.windows;
    axis += c.counts.axisInputs; out += c.counts.outOfScopeRules || 0;
    writes += c.counts.stateWrites || 0; manual += c.counts.manualFields || 0; resGain += c.counts.resGain || 0;
    resKeys += c.counts.resKeys || 0; stackKeys += c.counts.stackKeys || 0;
  };
  for (const c of characters) {
    tally(c);
    if (c.na || !c.bundle) continue;
    for (const r of c.bundle.resources) {
      kindTally.set(r.kind, (kindTally.get(r.kind) || 0) + 1);
      const basis = (r.legacy.notes.find((n) => n.startsWith('kind 判定：')) || '').replace('kind 判定：', '');
      basisTally.set(basis, (basisTally.get(basis) || 0) + 1);
    }
  }
  for (const g of generics) {
    tally(g, true);
    if (!g.bundle) continue;
    for (const r of g.bundle.resources) {
      kindTally.set(r.kind, (kindTally.get(r.kind) || 0) + 1);
      const basis = (r.legacy.notes.find((n) => n.startsWith('kind 判定：')) || '').replace('kind 判定：', '');
      basisTally.set(basis, (basisTally.get(basis) || 0) + 1);
    }
  }
  const legacyRes = Object.values(legacy.states || {}).reduce((n, s) => n + Object.keys(s.res || {}).length, 0);
  const legacyStack = Object.values(legacy.states || {}).reduce((n, s) => n + Object.keys(s.stack || {}).length, 0);
  const legacyStackBuffs = Object.values(legacy.states || {})
    .reduce((n, s) => n + Object.values(s.stack || {}).reduce((m, spec) => m + asArray(spec.buff).length, 0), 0);
  const genericStackBuffs = asArray(legacy.statesGeneric)
    .reduce((n, b) => n + Object.values(b.stack || {}).reduce((m, spec) => m + asArray(spec.buff).length, 0), 0);
  const legacyRules = Object.values(legacy.states || {}).reduce((n, s) => n + asArray(s.rules).length, 0);
  const byName = (a, b) => (a[0] < b[0] ? -1 : 1);
  const natureOf = (code) => (UNMAPPED_CLASSES.find((c) => c.code === code) || {}).nature || 'unmapped';
  const blocksOf = (code) => (UNMAPPED_CLASSES.find((c) => c.code === code) || {}).blocksB1c === true;
  const blocksB1c = [...byClass.entries()].filter(([code]) => blocksOf(code)).reduce((n, [, v]) => n + v, 0);
  return {
    characters: characters.length,
    generics: generics.length,
    genericBundles: generics.filter((g) => g.bundle).length,
    naCharacters: characters.filter((c) => c.na).length,
    failedCharacters: [...characters, ...generics].filter((c) => !c.ok).length,
    errors: errors.length,
    resources: res, resKeys, stackKeys, sources: src, consumers: use, passives: pas, anomalies: anm, windows: win, axisInputs: axis,
    stateWrites: writes, manualFields: manual, resGain,
    genericResources: genericRes, genericSources: gSrc, genericConsumers: gUse, genericPassives: gPas,
    genericAnomalies: gAnm, genericWindows: gWin, genericStateWrites: gWrites,
    resourcesTotal: res + genericRes, stateWritesTotal: writes + gWrites, sourcesTotal: src + gSrc,
    consumersTotal: use + gUse, passivesTotal: pas + gPas, windowsTotal: win + gWin,
    outOfScopeOps: out,
    legacy: {
      res: legacyRes, stack: legacyStack, stackBuffs: legacyStackBuffs, rules: legacyRules,
      genericBlocks: asArray(legacy.statesGeneric).length, genericStackBuffs,
      resGainBlocks: Object.entries(legacy.resGain || {}).filter(([k, v]) => k !== '_meta' && isObj(v)).length,
      resColEntries: Object.keys(legacy.axisResCol || {}).length,
    },
    kinds: [...kindTally.entries()].sort(byName),
    kindBasis: [...basisTally.entries()].sort((a, b) => b[1] - a[1]),
    unmappedByClass: [...byClass.entries()].sort((a, b) => b[1] - a[1]),
    unmappedByNature: [...byClass.entries()].reduce((m, [code, n]) => {
      const nature = natureOf(code);
      m[nature] = (m[nature] || 0) + n;
      return m;
    }, {}),
    unmappedTotal: [...byClass.values()].reduce((a, b) => a + b, 0),
    blocksB1c,
    blockingByClass: [...byClass.entries()].filter(([code]) => blocksOf(code)).map(([code, n]) => ({ code, n, nature: natureOf(code) })).sort((a, b) => b.n - a.n),
    eventEnum: eventEnum.length,
    zoneEnum: zoneEnum.length,
  };
}

/**
 * 双向对账：旧写点 ↔ 模型实体一一对应（不重不漏）。
 * 正向 = 每条旧写点在模板里有归宿；反向 = 每个模型实体都有 legacy 来源。
 */
export function reconcile(conversion) {
  const checks = [];
  let mismatches = 0;
  const add = (name, legacyN, modelN) => {
    const diff = (modelN || 0) - (legacyN || 0);
    if (diff !== 0) mismatches += Math.abs(diff);
    checks.push({ name, legacy: legacyN, model: modelN, diff });
  };

  let gain = 0, take = 0, clear = 0, setOps = 0, setMapped = 0;
  let modelSrc = 0, modelUse = 0, modelAnm = 0, modelWin = 0, modelPas = 0, modelWrites = 0, unknownGain = 0;
  let modelMirrors = 0, mirrorsLegacy = 0, modelWindowBuffs = 0, legacyWindowBuffs = 0;
  let gatesLegacy = 0, gatesModel = 0, icdLegacy = 0, icdModel = 0;
  let durLegacy = 0, durModel = 0, anyChrLegacy = 0;
  const anyChrRules = new Set();
  const surfaces = surfacesOf(conversion);
  const perChr = [];
  for (const c of surfaces) {
    modelSrc += c.bundle.sources.length;
    modelUse += c.bundle.consumers.length;
    modelAnm += c.bundle.anomalies.length;
    modelPas += c.bundle.passives.length;
    for (const p of c.bundle.passives) {
      if (String(p.enforcedBy || '') === 'ruleGate') modelMirrors++;
      if (String(p.note || '').startsWith('窗口乘区仍由引擎 rules[].buff')) modelWindowBuffs++;
    }
    mirrorsLegacy += (c.counts && Number(c.counts.thresholdMirrors)) || 0;
    modelWrites += (c.bundle.stateWrites || []).length;
    for (const r of c.bundle.resources) {
      if (r.kind === 'window') modelWin++;
      if (isObj(r.stack) && isObj(r.stack.dur)) durModel++;
    }
    for (const u of c.bundle.consumers) {
      if (Array.isArray(u.gate) && u.gate.length) gatesModel++;
      if (present(u.icd)) icdModel++;
    }
    for (const e of [...c.bundle.sources, ...c.bundle.consumers, ...(c.bundle.stateWrites || [])]) {
      if (e.anyChr === true) anyChrRules.add(`${c.chr}#${e.legacyRule}`);
    }
    for (const op of c.ruleOpIndex) {
      if (op.op === 'gain') {
        gain++;
        const src = op.entity ? c.bundle.sources.find((s) => s.id === op.entity) : null;
        if (src && src.amount && src.amount.mode === 'unknown') unknownGain++;
      }
      if (op.op === 'take') take++;
      if (op.op === 'clear') clear++;
      if (op.op === 'set') {
        setOps++;
        if (op.entity) setMapped++;
      }
    }
    // 逐包：旧写点 → 模型实体（不重不漏）
    const problems = [];
    const ids = new Set();
    for (const list of [c.bundle.resources, c.bundle.stateWrites || [], c.bundle.sources, c.bundle.consumers, c.bundle.passives, c.bundle.anomalies]) {
      for (const e of list) {
        if (!e.id) problems.push({ reason: '模型实体没有 id', entity: e });
        else if (ids.has(e.id)) problems.push({ reason: `实体 id 重复：${e.id}` });
        else ids.add(e.id);
      }
    }
    for (const op of c.ruleOpIndex) {
      if (op.entity) {
        if (!ids.has(op.entity)) problems.push({ reason: `旧写点指向不存在的实体：${op.op}:${op.rid}:${op.ruleIndex} → ${op.entity}` });
      } else {
        const hit = c.unmapped.some((u) => u.ruleIndex === op.ruleIndex && typeof u.at === 'string' && u.at.endsWith(`set.${op.rid}`));
        if (!hit) problems.push({ reason: `旧写点没有归宿也没有未映射登记：set:${op.rid}:${op.ruleIndex}` });
      }
    }
    // 反向：每个来源/消耗/写原语都必须有 legacyRule 指向真实规则
    for (const s of c.bundle.sources) {
      if (!Number.isInteger(s.legacyRule)) problems.push({ reason: `SourceDef 缺 legacyRule：${s.id}` });
    }
    for (const u of c.bundle.consumers) {
      if (!Number.isInteger(u.legacyRule)) problems.push({ reason: `ConsumerDef 缺 legacyRule：${u.id}` });
    }
    for (const w of (c.bundle.stateWrites || [])) {
      if (!Number.isInteger(w.legacyRule)) problems.push({ reason: `StateWriteDef 缺 legacyRule：${w.id}` });
    }
    perChr.push({ chr: c.chr, ok: problems.length === 0, problems: problems.slice(0, 20) });
    mismatches += problems.length;
  }

  // 旧库口径：消耗侧门 / ICD / 层数时长 / anyChr 的条数（与模型实体一一对应）
  const legacy = conversion.legacy || { states: {}, statesGeneric: [] };
  const legacySurfaces = [
    ...Object.values(legacy.states || {}).filter((s) => isObj(s)),
    ...asArray(legacy.statesGeneric).filter((b) => isObj(b)),
  ];
  for (const state of legacySurfaces) {
    for (const rule of asArray(state.rules)) {
      const takes = Object.keys(rule.take || {});
      const clears = asArray(rule.clear);
      if (rule.if || present(rule.chainMin) || present(rule.gate)) {
        if (takes.length || clears.length) gatesLegacy += takes.length + clears.length;
      }
      if (present(rule.icd) && takes.length) icdLegacy += takes.length;
      const inFace = Object.keys(rule.gain || {}).length || takes.length || clears.length || Object.keys(rule.set || {}).length;
      if (rule.anyChr === true && inFace) anyChrLegacy++;
    }
    for (const spec of Object.values(state.stack || {})) if (present(spec.dur)) durLegacy++;
    for (const rid of Object.keys(state.res || {})) {
      legacyWindowBuffs += windowBuffReadersOf({ chr: '', rid, kind: 'form', rules: state.rules, passives: [], resourceId: rid }).length;
    }
  }

  add('res 键 ↔ ResourceDef', conversion.summary.legacy.res, conversion.summary.resKeys);
  add('stack 键 ↔ ResourceDef{stack}', conversion.summary.legacy.stack, conversion.summary.stackKeys);
  add('gain ↔ SourceDef', gain, modelSrc);
  add('take+clear ↔ ConsumerDef', take + clear, modelUse);
  const flagNumericWrites = conversion.unmappedGroups
    .filter((g) => g.code === 'flag.numericWrite')
    .reduce((n, g) => n + g.n, 0);
  add('set ↔ StateWriteDef + flag 数值写登记', setOps, modelWrites + flagNumericWrites);
  add('未知 gain ↔ AnomalyDef', unknownGain, modelAnm);
  add('stack.dur ↔ resources[].stack.dur', durLegacy, durModel);
  add('消耗侧门 ↔ ConsumerDef.gate', gatesLegacy, gatesModel);
  add('消耗侧 icd ↔ ConsumerDef.icd', icdLegacy, icdModel);
  add('anyChr 规则 ↔ anyChr 实体', anyChrLegacy, anyChrRules.size);

  // stack.buff：读者 ↔ PassiveDef，其余必须在 stack.buff.shape 里逐条登记（不重不漏）
  const unmappedStackBuff = conversion.unmappedGroups
    .filter((g) => g.code === 'stack.buff.shape')
    .reduce((n, g) => n + g.n, 0);
  add('stack.buff ↔ PassiveDef + 未映射',
    conversion.summary.legacy.stackBuffs + conversion.summary.legacy.genericStackBuffs,
    modelPas + unmappedStackBuff - modelMirrors - modelWindowBuffs);
  add('窗口规则 buff ↔ 条件读者（只读镜像）', legacyWindowBuffs, modelWindowBuffs);

  // ★ B4：规则门 ↔ threshold 只读镜像（enforcedBy=ruleGate）。这一对是「二选一」的机器判据：
  //   adapter 从规则门抽出的条数必须恰好等于模型里带 enforcedBy 的条数（不多、不少），
  //   且这些条目按 schema 不承载 per/value/buffRef（不另立乘区）。
  add('规则门 ↔ threshold 只读镜像', mirrorsLegacy, modelMirrors);

  // 窗口：每个 WindowDef 必须至少一条 role=open|refresh 的写点，或显式 open.fromInit（起点由 init 表达式决定），
  // 或 open.fromEngine（开窗在引擎内联钩子，B1e typed 桥接）；每条这类写点必须指向窗口资源
  const windowIds = new Set();
  const windowOwners = new Set();
  const initOpened = new Set();
  const engineOpened = new Set();
  const kindById = new Map();
  for (const c of surfaces) {
    for (const r of c.bundle.resources) {
      kindById.set(r.id, r.kind);
      if (r.kind === 'window') {
        windowIds.add(r.id);
        if (isObj(r.open) && r.open.fromInit === true) initOpened.add(r.id);
        if (isObj(r.open) && isObj(r.open.fromEngine)) engineOpened.add(r.id);
      }
    }
  }
  for (const c of surfaces) {
    for (const w of (c.bundle.stateWrites || [])) {
      // 只有**窗口资源**上的开窗写点参与这条对账；form.role="window" 的待裁资源另计 window.partial
      if ((w.role === 'open' || w.role === 'refresh') && kindById.get(w.res) === 'window') windowOwners.add(w.res);
    }
  }
  const windowsWithoutWrites = [...windowIds].filter((id) => !windowOwners.has(id) && !initOpened.has(id) && !engineOpened.has(id));
  const writesWithoutWindow = [...windowOwners].filter((id) => !windowIds.has(id));
  const windowOk = windowsWithoutWrites.length === 0 && writesWithoutWindow.length === 0;
  if (!windowOk) mismatches += windowsWithoutWrites.length + writesWithoutWindow.length;
  checks.push({
    name: '窗口 ↔ 开窗写点（含 open.fromInit / open.fromEngine）', legacy: windowOwners.size + initOpened.size + engineOpened.size, model: windowIds.size,
    diff: windowOk ? 0 : windowsWithoutWrites.length + writesWithoutWindow.length,
    ok: windowOk, windowsWithoutWrites, writesWithoutWindow, initOpened: [...initOpened], engineOpened: [...engineOpened],
  });

  // 通用块：旧块数 = 通用包数 + 超出模型面的块数（不重不漏）
  const genericOutOfFace = conversion.unmappedGroups
    .filter((g) => g.code === 'genericRule.outOfFace')
    .reduce((n, g) => n + (new Set(g.entries.map((e) => e.at)).size), 0);
  add('DATA_STATES_GENERIC 块 ↔ 通用包 + 面外登记', conversion.summary.legacy.genericBlocks, conversion.summary.genericBundles + genericOutOfFace);

  // ResGain：旧块数 = resGain 实体 + 无同名资源登记
  const resGainDropped = conversion.unmappedGroups
    .filter((g) => g.code === 'resGain.noResource')
    .reduce((n, g) => n + g.n, 0);
  add('DATA_RES_GAIN 块 ↔ resGain + 未映射', conversion.summary.legacy.resGainBlocks, conversion.summary.resGain + resGainDropped);

  checks.push({ name: '逐包一一对应', legacy: surfaces.length, model: perChr.filter((x) => x.ok).length, diff: perChr.filter((x) => !x.ok).length, perChr });
  return {
    ok: mismatches === 0, mismatches, checks,
    totals: {
      gain, take, clear, setOps, setMapped, unknownGain, modelSrc, modelUse, modelAnm, modelWin, modelPas, modelWrites,
      gatesLegacy, gatesModel, icdLegacy, icdModel, anyChrLegacy, anyChrModel: anyChrRules.size,
      durLegacy, durModel, unmappedStackBuff, legacyWindowBuffs, modelWindowBuffs,
    },
  };
}

// ────────────────────────────────────────────────────────────── dry-run（写 .jxai/tmp）

const OUT_DEFAULT = path.join('.jxai', 'tmp', 'resource-model-dryrun');

/** 落盘护栏（compile 复用）：拒绝写 `data/` 与仓库根 —— 模型产物绝不写在生产位置。 */
export function guardOut(ws, outDir) {
  const abs = path.resolve(outDir);
  const dataDir = path.resolve(path.join(ws, 'data'));
  if (abs === dataDir || abs.startsWith(dataDir + path.sep)) {
    throw new AdapterError(ADAPTER_CODES.DATA_LOAD, outDir, '拒绝写入 data/（B1b 是只读迁移，不写生产数据）');
  }
  if (abs === path.resolve(ws)) {
    throw new AdapterError(ADAPTER_CODES.DATA_LOAD, outDir, '拒绝直接写仓库根目录（请给一个子目录）');
  }
  return abs;
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

/**
 * 跑一次 dry-run：转换 → validateModel → 对账 → 落盘报告。**不写任何生产文件**。
 */
export function runDryRun({ ws = process.cwd(), out = OUT_DEFAULT, allowGenParamNa = false, note = '' } = {}) {
  const legacy = loadLegacy(ws);
  const eventEnum = deriveEventEnum(legacy);
  const zoneEnum = deriveZoneEnum(legacy);
  // ★ B5a：approx 键的声明口（DATA_APPROX.items）—— amount.inputs 里允许出现的 approx 键。
  const approxKeys = ((legacy.approx || {}).items || [])
    .map((item) => item && item.id).filter((id) => typeof id === 'string');
  const conv = convertAll(legacy, { allowGenParamNa, eventEnum: eventEnum.events, zoneEnum: zoneEnum.zones, approxKeys, note });
  const rec = reconcile(conv);
  const outDir = guardOut(ws, out);

  // 逐角色包 + 通用块包：先清掉上一次运行的残文件（例如已并入别的角色的旧包），避免「陈包冒充本次产物」
  const modelDir = path.join(outDir, 'model');
  fs.rmSync(modelDir, { recursive: true, force: true });
  for (const c of conv.characters) {
    if (c.bundle) writeJson(path.join(modelDir, `${c.chr}.json`), c.bundle);
  }
  for (const g of conv.generics) {
    if (g.bundle) writeJson(path.join(modelDir, `generic-${g.id}.json`), g.bundle);
  }

  writeJson(path.join(outDir, 'legacy-to-model.json'), {
    note: '旧声明 → 模型实体逐键映射（B1c dry-run）。fields[] 说明每个旧字段搬到了哪、怎么搬。',
    fieldMap: FIELD_MAP,
    characters: conv.characters.map((c) => ({ chr: c.chr, ok: c.ok, entries: c.mapping })),
    generics: conv.generics.map((g) => ({ chr: g.id, whenSet: g.whenSet, ok: g.ok, entries: [] })),
  });

  writeJson(path.join(outDir, 'unmapped.json'), {
    note: '未映射/歧义/待裁/面外 逐条清单（nature=unmapped|ambiguous|pending|beyond-model|data-defect；class 语义见 classes）。',
    byNature: conv.summary.unmappedByNature,
    blocksB1c: conv.summary.blocksB1c,
    blockingByClass: conv.summary.blockingByClass,
    classes: UNMAPPED_CLASSES,
    groups: conv.unmappedGroups.map((g) => ({
      ...g,
      nature: (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).nature || 'unmapped',
      blocksB1c: (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).blocksB1c === true,
    })),
  });

  // B1c 缺口台账：只列仍 blocksB1c 的条目（逐条归类，不静默丢）
  const gaps = conv.unmappedGroups
    .filter((g) => (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).blocksB1c === true)
    .map((g) => ({
      code: g.code,
      n: g.n,
      nature: (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).nature,
      desc: (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).desc,
      items: g.entries.map((e) => ({ chr: e.chr, at: e.at, kind: e.kind, reasons: e.reasons, reason: e.reason, value: e.value })),
    }));
  writeJson(path.join(outDir, 'gaps.json'), {
    note: '仍 blocksB1c 的缺口：每类逐条列 chr/at/原因。nature=pending ⇒ 待裁；ambiguous ⇒ 真歧义。',
    blocksB1c: conv.summary.blocksB1c,
    groups: gaps,
  });

  writeJson(path.join(outDir, 'kinds.json'), {
    kinds: conv.summary.kinds,
    basis: conv.summary.kindBasis,
    legacy: conv.summary.legacy,
    note: 'kind 判定逐条写在 resources[].legacy.notes 的「kind 判定：…」；数值资源默认 count，B1c 按原文复核 energy/stack。',
  });

  const coverage = conv.characters.map((c) => {
    const legacyRes = Object.keys((legacy.states[c.chr] || {}).res || {}).length;
    const legacyStack = Object.keys((legacy.states[c.chr] || {}).stack || {}).length;
    const legacyUnique = new Set([
      ...Object.keys((legacy.states[c.chr] || {}).res || {}),
      ...Object.keys((legacy.states[c.chr] || {}).stack || {}),
    ]).size;
    const legacyRules = asArray((legacy.states[c.chr] || {}).rules).length;
    const count = (op) => c.ruleOpIndex.filter((x) => x.op === op).length;
    const legacySet = count('set');
    const mappedSet = c.ruleOpIndex.filter((x) => x.op === 'set' && x.entity).length;
    return {
      chr: c.chr,
      ok: c.ok,
      legacy: { res: legacyRes, stack: legacyStack, uniqueResources: legacyUnique, rules: legacyRules, gain: count('gain'), take: count('take'), clear: count('clear'), set: legacySet },
      model: c.counts,
      coverage: {
        resources: legacyUnique === 0 ? 1 : (c.counts ? c.counts.resources / legacyUnique : 0),
        gain: count('gain') === 0 ? 1 : (c.counts ? c.counts.sources / count('gain') : 0),
        consume: count('take') + count('clear') === 0 ? 1 : (c.counts ? c.counts.consumers / (count('take') + count('clear')) : 0),
        set: legacySet === 0 ? 1 : mappedSet / legacySet,
      },
      kinds: c.bundle ? countBy(c.bundle.resources.map((r) => r.kind)) : {},
      warnCodes: c.model ? c.model.warnCodes : [],
      errorCodes: c.model ? c.model.codes : (c.failed ? [c.failed.code] : []),
    };
  });
  writeJson(path.join(outDir, 'coverage.json'), {
    characters: coverage,
    generics: conv.generics.map((g) => ({ id: g.id, whenSet: g.whenSet, ok: g.ok, na: g.na, model: g.counts })),
    note: 'coverage = 模型实体数 / 旧声明数；set 全部进 StateWriteDef（flag 数值写是唯一例外，逐条登记）。',
  });

  writeJson(path.join(outDir, 'reconcile.json'), rec);

  const allWindows = [...conv.characters, ...conv.generics].flatMap((c) => c.windows || []);
  writeJson(path.join(outDir, 'windows.json'), {
    note: '时刻戳资源 → WindowDef 判定（B1c 收窄 / B1d 放宽 / B1e 桥接）：候选 = 角色判为 window（开窗写点，或关窗写点 + 读法/标签证据）；ICD/记录戳不参与。'
      + 'B1d 起 init=0 归一为 -99 哨兵、opens[].dur 可为表达式、close-only 可用 open.fromInit；'
      + 'B1e 起「开窗在引擎具名钩子里」的窗用 open.fromEngine（hook + source{file,line} + 读源码校验）桥接，'
      + '并在 notModeled 里逐项点名不建模的行为（不猜桶宽/排程）；'
      + '仍表达不了的（无桥接登记的开窗内联 / init 正数 / 表达式无哨兵）进 window.partial，逐条给原因。',
    summary: {
      forms: (conv.summary.kinds.find(([k]) => k === 'form') || [null, 0])[1],
      windows: conv.summary.windows + conv.summary.genericWindows,
      candidates: allWindows.filter((w) => w.candidate).length,
      promoted: allWindows.filter((w) => w.candidate && w.ok).length,
      partial: allWindows.filter((w) => w.candidate && !w.ok).length,
      fromInit: allWindows.filter((w) => w.candidate && w.ok && w.plan && w.plan.open && w.plan.open.fromInit === true).length,
      fromEngine: allWindows.filter((w) => w.candidate && w.ok && w.plan && w.plan.open && isObj(w.plan.open.fromEngine)).length,
      exprDur: allWindows.filter((w) => w.candidate && w.ok && w.plan && w.plan.opens.some((o) => typeof o.dur === 'string')).length,
      normalizedInit: allWindows.filter((w) => w.candidate && w.ok && /哨兵归一/.test(w.initNote || '')).length,
      closeCond: allWindows.filter((w) => w.candidate && w.ok && w.plan && w.plan.close && w.plan.close.when === 'cond').length,
      roles: allWindows.reduce((m, w) => { m[w.role] = (m[w.role] || 0) + 1; return m; }, {}),
    },
    promoted: allWindows.filter((w) => w.candidate && w.ok),
    partial: allWindows.filter((w) => w.candidate && !w.ok),
    icdOrStamp: allWindows.filter((w) => !w.candidate),
  });

  writeJson(path.join(outDir, 'enums.json'), { eventEnum, zoneEnum });

  // 轴级输入覆盖：全库声明 / 旧库实际读取 / 进模型的子集（三者不同量纲，报告分开写）
  const axisDeclared = asArray(((legacy.axisFields || {})._axis || {}).fields);
  const declaredKeys = axisDeclared.map((f) => f.key);
  const legacyText = JSON.stringify(legacy.states || {});
  const usedInLegacy = sortedUnique([...legacyText.matchAll(/axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)/g)].map((m) => m[1]));
  const inModel = sortedUnique(conv.characters.flatMap((c) => (c.bundle ? c.bundle.axisInputs.map((x) => x.key) : [])));
  const axisCoverage = {
    declared: declaredKeys.length,
    usedInLegacy: usedInLegacy.length,
    inModel: inModel.length,
    deadInLegacy: declaredKeys.filter((k) => !usedInLegacy.includes(k)),
    usedButNotModeled: usedInLegacy.filter((k) => !inModel.includes(k)),
  };

  const summary = {
    generatedAt: new Date().toISOString(),
    ws: path.resolve(ws),
    out: outDir,
    allowGenParamNa,
    frozen: FROZEN.map((f) => ({ id: f.id, title: f.title, decision: f.decision, enforced: f.enforced, note: f.note })),
    // B1e：引擎内联开窗的桥接读数（每条都是读源码校验过的，不是文字声明）
    engineOpens: [...conv.characters, ...conv.generics]
      .flatMap((c) => (c.bundle ? c.bundle.resources : []))
      .filter((r) => isObj(r.open) && isObj(r.open.fromEngine))
      .map((r) => ({ id: r.id, hook: r.open.fromEngine.hook, source: r.open.fromEngine.source, writes: r.open.fromEngine.writes, notModeled: r.open.fromEngine.notModeled })),
    eventEnum,
    zoneEnum,
    axisCoverage,
    counts: conv.summary,
    errors: conv.errors,
    violations: conv.violations,
    warnings: [...conv.characters, ...conv.generics].filter((c) => c.model).flatMap((c) => c.model.warnings.map((w) => ({ chr: c.chr || c.id, ...w }))),
    reconcile: { ok: rec.ok, mismatches: rec.mismatches, checks: rec.checks.map(({ perChr, ...rest }) => rest), totals: rec.totals },
    blocksB1c: conv.summary.blocksB1c,
    // 待裁阻塞（blocksB1c）也判 FAIL：dry-run 是用来看「还剩什么」的，不能让 exit 0 掩盖待裁项（113 §7 跑绿≠看见）。
    failed: conv.errors.length > 0 || conv.violations.length > 0 || !rec.ok || conv.summary.blocksB1c > 0,
  };
  writeJson(path.join(outDir, 'summary.json'), summary);
  fs.writeFileSync(path.join(outDir, 'README.md'), [
    '# 资源统一模型 · B1c dry-run 产物',
    '',
    '> 由 `node _scripts/resource-model-adapter.mjs --dry-run` 生成；**只读迁移**，不写 `data/`、不改引擎。',
    '',
    '| 文件 | 内容 |',
    '|---|---|',
    '| `summary.json` | 总量、六项冻结口径、事件/乘区词表、errors/violations、对账汇总、blocksB1c |',
    '| `legacy-to-model.json` | 旧→新**逐键映射**（每个旧字段搬到哪、怎么搬） |',
    '| `unmapped.json` | 未映射/歧义/待裁**逐条清单**（nature + blocksB1c 两列） |',
    '| `gaps.json` | **仍 blocksB1c 的缺口台账**（逐条 chr/at/原因，nature 标待裁或真歧义） |',
    '| `kinds.json` | 按 `kind` 统计 + kind 判定依据计数 |',
    '| `coverage.json` | **每角色覆盖率**（res/stack/gain/take/clear/set 六列）+ 通用块 |',
    '| `reconcile.json` | legacy ↔ model **双向对账**（15 项 diff 必须 0） |',
    '| `windows.json` | 时刻戳 → WindowDef 判定（收窄后：升窗 / 待裁 / icd·stamp） |',
    '| `enums.json` | 24 种事件枚举、乘区词表（含来源与统计） |',
    '| `model/<角色>.json` | 逐角色模型包（已过 v2 `validateModel`） |',
    '| `model/generic-<块>.json` | 通用块模型包（scope:"generic"） |',
    '',
    `生成时间：${summary.generatedAt}；角色 ${summary.counts.characters}（N/A ${summary.counts.naCharacters}）、通用块 ${summary.counts.generics}（成包 ${summary.counts.genericBundles}）；` +
      `errors=${summary.errors.length}；violations=${summary.violations.length}；对账 ok=${summary.reconcile.ok}；blocksB1c=${summary.blocksB1c}；` +
      `exit=${summary.failed ? 1 : 0}（errors / violations / 对账 / blocksB1c 任一非零即 FAIL —— 待裁项不许被 exit 0 掩盖）。`,
    '',
  ].join('\n'), 'utf8');
  return summary;
}

// ────────────────────────────────────────────────────────────── 自检

/** 资源模型面之外的原语（B1b 不迁，逐 op 汇总进未映射）。 */
const OUT_OF_FACE_OPS = ['add', 'use', 'buff', 'emit', 'append', 'target', 'targets', 'log', 'logEff', 'write', 'tick',
  'stamp', 'seqPush', 'seqClear', 'seqConvert', 'heal', 'burst', 'settleMod', 'settle', 'settleAfter', 'dmgMult', 'field', 'say', 'iec', 'mainLog'];

const FIXTURE_AXIS = {
  _axis: {
    fields: [
      { key: 'mxGain', label: '每击获取', type: 'number', def: 0, min: 0, max: 10, note: '原文未给的单次量' },
      { key: 'mxUse', label: '本次消耗', type: 'number', def: 0, min: 0, max: 10, note: '手填消耗量（fixture 里没人读 ⇒ W14）' },
      { key: 'mxCond', label: '条件开关', type: 'number', def: 0, min: 0, max: 1, note: '通用块条件' },
    ],
  },
};
const FIXTURE_ZONES = {
  add: ['mult', 'dmg', 'elem'], buffOnly: ['utility'], sideChannel: ['effCap'],
  removed: ['fixLife'], nonDamage: ['er'], buff: ['mult', 'dmg', 'elem', 'utility', 'effCap', 'er'],
};
const FIXTURE_EVENTS = ['hit', 'cap', 'stacks'];

function fixture(over = {}) {
  const legacy = {
    states: {
      甲: {
        res: {
          余烬: { label: '余烬', max: 100, init: 100, note: '主资源' },
          标记: { label: '标记', flag: true, init: false, note: '布尔状态' },
          灼窗: { label: '灼窗截止', max: 100000, init: -99, targetScoped: true, note: '窗口' },
          灼冷: { label: '灼冷下次可触发时刻', max: 100000, init: -99, note: '冷却戳（不是窗口）' },
        },
        stack: {
          层数: {
            label: '灼热层数', max: 3, dur: 6, decay: 'refresh',
            buff: [
              { id: 'mx_elem', name: '每层 +10% 冷凝（满 2 层起、只对 z11）', zone: 'elem', per: 0.1, min: 2, if: 'chain >= 1', onlySkills: ['z11'] },
              { id: 'mx_big', name: '满 3 层额外 +20%', zone: 'dmg', value: 0.2, if: 'res.层数 >= 3', who: '甲' },
            ],
          },
        },
        initFromAxis: { 余烬: 'ember' },
        rules: [
          { on: 'hit', phase: 'pre', when: { skill: 'e11' }, gain: { 余烬: 20 }, why: '原文：技能命中获得 20 点' },
          { on: 'hit', phase: 'pre', when: { skill: 'z11' }, if: 'res.余烬 >= 10', icd: 1, take: { 余烬: 'all' }, why: '原文：重击消耗全部（带门与 ICD）' },
          { on: 'hit', phase: 'pre', when: { skill: 'z21' }, take: { 余烬: 30 }, why: '原文：消耗 30 点' },
          { on: 'hit', phase: 'after', when: { skill: 'a11' }, gain: { 余烬: "axisVal('mxGain')" }, why: '原文未给单次量' },
          { on: 'hit', phase: 'after', when: { skill: 'q11' }, set: { 标记: true }, why: '置位' },
          { on: 'hit', phase: 'after', when: { skill: 'q12' }, set: { 标记: false }, why: '清位' },
          { on: 'hit', phase: 'pre', when: { skill: 'e21' }, if: 'chain >= 1', set: { 灼窗: 't + 15' }, why: '开窗 15 秒（带链门）' },
          { on: 'hit', phase: 'after', when: { skill: 'e22' }, set: { 灼窗: -1 }, why: '提前关窗' },
          { on: 'hit', phase: 'after', anyChr: true, gain: { 层数: 1 }, why: '附近队伍中的角色命中时叠一层（任意角色触发）' },
          { on: 'hit', phase: 'pre', when: { skill: 'e31' }, set: { 灼冷: 't + 8' }, why: '冷却戳：下次可触发时刻' },
          { on: 'hit', phase: 'pre', if: 't >= res.灼冷', when: { skill: 'e32' }, gain: { 余烬: 5 }, why: '冷却门（读 t >= res.x）' },
        ],
      },
    },
    statesGeneric: [
      {
        id: 'gx_p5', whenSet: 'gx',
        stack: { 霜: { label: '霜层', max: 3, dur: 15, decay: 'refresh', buff: [{ id: 'gx_elem', zone: 'elem', per: 0.1 }] } },
        rules: [{ on: 'hit', phase: 'after', anyChr: true, gain: { 霜: 1 }, why: '套装 5 件套：任意角色普攻/重击叠层' }],
      },
      {
        id: 'gz_p3', whenSet: 'gz',
        rules: [{ on: 'hit', phase: 'beforeHit', if: "axisVal('mxCond') === 0", add: { crit: 0.2 }, why: '只有乘区（没有资源实体）' }],
      },
    ],
    axisFields: structuredClone(FIXTURE_AXIS),
    axisResCol: { 甲: { label: '本次消耗', kind: 'gate', unit: '点', hint: '填本行消耗量', why: '资源列原文出处' } },
    resGain: {
      甲: {
        resName: '余烬', resKey: '余烬', cap: 50, auto: true,
        rules: [
          { kind: 'normal', gain: 1, icd: 3, why: '「造成属性伤害时提供 1 点，同类每 3 秒 1 次」' },
          { kind: 'coop', gain: 2, icd: 3, why: '「协同攻击提供 2 点」' },
        ],
        window: { on: ['延1'], icd: 1, dur: 20, why: '「触发间隔缩短为每 1 秒，持续 20 秒」' },
      },
    },
    condTerms: {},
    fields: [],
    duet: { gates: [{ on: 'cap' }, { on: 'stacks' }] },
    zones: structuredClone(FIXTURE_ZONES),
  };
  const merge = (a, b) => {
    if (!b || typeof b !== 'object') return a;
    for (const [k, v] of Object.entries(b)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') merge(a[k], v);
      else a[k] = v;
    }
    return a;
  };
  return merge(legacy, over);
}

const fixtureLegacy = fixture();
const fixtureEvents = deriveEventEnum(fixtureLegacy).events;
const fixtureZones = deriveZoneEnum(fixtureLegacy).zones;
const fopts = (extra = {}) => ({ eventEnum: fixtureEvents, zoneEnum: fixtureZones, ...extra });

/** 只换 states 的 fixture（不做深合并——负例要的是「确实缺字段」，不是「在完整样例上补字段」）。 */
function fixtureWithStates(states) {
  const fx = fixture();
  fx.states = states;
  return fx;
}

/** 负例用的最小 states：只声明给定 res 与 rules（不做深合并）。 */
const statesWith = (res, rules = []) => ({ 甲: { res, rules } });

/** 期望码：`code` 必须**恰好**被抛出（AdapterError）。 */
function expectThrow(fn, code) {
  try {
    fn();
    return { ok: false, detail: `没有抛错（期望 ${code}）` };
  } catch (e) {
    return { ok: e instanceof AdapterError && e.code === code, detail: `${e.code || e.name}: ${e.message}` };
  }
}

export const SELFTEST_CASES = [
  {
    name: '合法转换（v2）：资源/层数时长/门槛消耗/写原语/窗口/读者/异常/手工列/生成链 全齐，且过 validateModel',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const v = validateModel(r.bundle, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const ember = r.bundle.resources.find((x) => x.key === '余烬');
      const iced = r.bundle.resources.find((x) => x.key === '灼冷');
      const stackRes = r.bundle.resources.find((x) => x.key === '层数');
      // ★ B4：passives 2 → 3 —— 新增的是「规则门镜像」（`if res.余烬 >= 10` + take 余烬 ⇒ threshold 10，
      //   enforcedBy=ruleGate、只读、不产乘区）；原两条 stack.buff 读者不变。
      const mirror = r.bundle.passives.find((p) => p.enforcedBy === 'ruleGate');
      const ok = v.ok
        && r.bundle.resources.length === 5
        && r.bundle.sources.length === 4
        && r.bundle.consumers.length === 2
        && r.bundle.stateWrites.length === 5
        && r.bundle.anomalies.length === 1
        && r.bundle.passives.length === 3
        && mirror && mirror.res === '甲.余烬' && mirror.threshold === 10 && mirror.cmp === '>='
        && mirror.per === undefined && mirror.value === undefined && mirror.buffRef === undefined
        && r.bundle.manualFields.length === 1
        && r.bundle.resGain && r.bundle.resGain.branches.length === 2
        && win.kind === 'window' && win.opens.length === 1 && win.opens[0].dur === 15 && win.opens[0].gate[0] === 'chain >= 1'
        && win.close.when === 'expire'
        && iced.kind === 'form' && iced.form.role === 'icd'
        && ember.max.mode === 'const' && ember.init.mode === 'full'
        && stackRes.stack && stackRes.stack.dur.value === 6 && stackRes.stack.decay === 'refresh'
        && stackRes.readers.length === 2;
      return { ok, detail: v.ok ? JSON.stringify(r.counts) : JSON.stringify(v.errors) };
    },
  },
  {
    name: 'v2：消耗侧门 + icd 落到 ConsumerDef（不再只写进 note）',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const use = r.bundle.consumers.find((u) => u.mode === 'all');
      return { ok: use.gate[0] === 'res.余烬 >= 10' && use.icd === 1, detail: JSON.stringify(use) };
    },
  },
  {
    name: 'v2：写原语 set/add/take/clear 各自分型（flag 布尔 / 数值 / 窗口 role）',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const flagSets = r.bundle.stateWrites.filter((w) => w.res === '甲.标记');
      const winOpen = r.bundle.stateWrites.find((w) => w.role === 'open');
      const winClose = r.bundle.stateWrites.find((w) => w.role === 'close');
      const icdStamp = r.bundle.stateWrites.find((w) => w.res === '甲.灼冷');
      const ok = flagSets.length === 2
        && flagSets.every((w) => w.value.mode === 'const' && typeof w.value.value === 'boolean')
        && winOpen && winOpen.value.mode === 'expr'
        && winClose && winClose.value.mode === 'const' && winClose.value.value === -1
        && icdStamp.role === 'stamp';
      return { ok, detail: JSON.stringify({ flagSets, winOpen, icdStamp }) };
    },
  },
  {
    name: 'v2：stack.buff 非纯线性（min/gate/onlySkills）与条件型（value+if+who）都进 PassiveDef',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const lin = r.bundle.passives.find((p) => p.kind === 'linear');
      const cond = r.bundle.passives.find((p) => p.kind === 'conditional');
      const ok = lin.per === 0.1 && lin.min === 2 && lin.gate[0] === 'chain >= 1' && lin.onlySkills[0] === 'z11'
        && cond.value === 0.2 && cond.who === '甲' && cond.gate[0] === 'res.层数 >= 3' && cond.per === undefined;
      return { ok, detail: JSON.stringify({ lin, cond }) };
    },
  },
  {
    name: 'v2：anyChr 归属双向（实体 anyChr:true + attribution.by="anyChr"）',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const src = r.bundle.sources.find((s) => s.res === '甲.层数');
      return { ok: src.anyChr === true && src.attribution.by === 'anyChr' && validateModel(r.bundle, fopts()).ok, detail: JSON.stringify(src) };
    },
  },
  {
    name: 'v2：resGain 实体（normal/coop 两支 + 窗口规则）；删掉 resKey 后进 resGain.noResource（反向）',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const rg = r.bundle.resGain;
      const okShape = rg.res === '甲.余烬' && rg.cap === 50 && rg.branches.map((b) => b.kind).join(',') === 'normal,coop'
        && rg.window.dur === 20 && rg.window.icd === 1;
      const fx = fixture();
      fx.resGain.甲.resKey = '不存在';
      const r2 = convertCharacter('甲', fx, fopts());
      const dropped = r2.unmapped.filter((u) => u.class === 'resGain.noResource');
      return { ok: okShape && !r2.bundle.resGain && dropped.length === 1, detail: JSON.stringify({ rg, dropped }) };
    },
  },
  {
    name: 'v2：资源列无同名资源 → ManualFieldDef；改成同名资源后收敛成 ui.resCol（反向）',
    run: () => {
      const a = convertCharacter('甲', fixture(), fopts());
      const dropped = a.bundle.manualFields.length === 1 && a.bundle.manualFields[0].id === '甲.resCol';
      const fx = fixture();
      fx.axisResCol.甲.label = '余烬';
      const b = convertCharacter('甲', fx, fopts());
      const ember = b.bundle.resources.find((x) => x.key === '余烬');
      return {
        ok: dropped && !b.bundle.manualFields && ember.ui.resCol === '余烬',
        detail: JSON.stringify({ a: a.bundle.manualFields, b: b.bundle.manualFields, ui: ember.ui }),
      };
    },
  },
  {
    name: 'v2 窗口收窄：读法 t>=res.x 的冷却戳不升窗口（form.role=icd），开窗写点仍进 StateWriteDef',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const iced = r.bundle.resources.find((x) => x.key === '灼冷');
      const w = r.windows.find((x) => x.rid === '灼冷');
      const writes = r.bundle.stateWrites.filter((x) => x.res === '甲.灼冷');
      return {
        ok: iced.kind === 'form' && iced.form.role === 'icd' && w.candidate === false && writes.length === 1 && writes[0].role === 'stamp',
        detail: JSON.stringify({ iced, w, writes }),
      };
    },
  },
  {
    name: 'B1d：legacy init=0 ⇒ 模型层归一 -99 哨兵并升窗（生产数据不改）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.灼窗.init = 0;
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      const note = win.legacy.notes.join('｜');
      return {
        ok: win.kind === 'window' && win.init.mode === 'const' && win.init.value === NEVER_OPEN_SENTINEL
          && partial.length === 0 && /哨兵归一/.test(note) && validateModel(r.bundle, fopts()).ok,
        detail: JSON.stringify({ kind: win.kind, init: win.init, partial: partial.length, note }),
      };
    },
  },
  {
    name: '窗口 init 是正数 ⇒ 仍不升窗、登记 window.partial（正数会让「未开窗」落在未来）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.灼窗.init = 5;
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      return {
        ok: win.kind === 'form' && win.form.role === 'window' && partial.length === 1 && /init 是正数/.test(partial[0].reasons.join()),
        detail: JSON.stringify({ kind: win.kind, partial }),
      };
    },
  },
  {
    name: 'B1d：动态开窗时长（t + 表达式）⇒ 升窗且 opens[].dur 写表达式',
    run: () => {
      const fx = fixture();
      fx.states.甲.rules[6].set = { 灼窗: 't + (chain >= 4 ? 17 : 10)' };
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      const ok = win.kind === 'window' && win.opens[0].dur === '(chain >= 4 ? 17 : 10)'
        && partial.length === 0 && validateModel(r.bundle, fopts()).ok;
      return { ok, detail: JSON.stringify({ kind: win.kind, opens: win.opens, partial: partial.length }) };
    },
  },
  {
    name: 'B1d：close-only 窗口（无开窗写点 + 带哨兵的 init 表达式）⇒ open.fromInit 升窗',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.灼窗.init = "axisVal('mxGain') >= 0 ? axisVal('mxGain') + 24 : -1";
      fx.states.甲.rules[6].set = { 余烬: 20 };             // 去掉开窗写点，只留关窗
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      const rec = reconcile(convertAll(fx, fopts()));
      const winCheck = rec.checks.find((c) => /窗口 ↔ 开窗写点/.test(c.name));
      const ok = win.kind === 'window' && win.opens.length === 0 && win.open && win.open.fromInit === true
        && win.init.mode === 'expr' && partial.length === 0 && winCheck.diff === 0
        && validateModel(r.bundle, fopts()).ok;
      return { ok, detail: JSON.stringify({ kind: win.kind, open: win.open, init: win.init, partial: partial.length, winCheck }) };
    },
  },
  {
    name: 'B1d：close-only 但 init 是常量哨兵（开窗点在引擎内联）⇒ 仍 window.partial，写清原因',
    run: () => {
      const fx = fixture();
      fx.states.甲.rules[6].set = { 余烬: 20 };             // 数据层没有开窗写点，init 仍是 -99
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      return {
        ok: win.kind === 'form' && partial.length === 1 && /开窗写点不在数据层/.test(partial[0].reasons.join()),
        detail: JSON.stringify({ kind: win.kind, partial }),
      };
    },
  },
  {
    name: 'B1e：心.chilingArm 由 open.fromEngine 桥接升窗（hook + 来源行 + 源码证据），window.partial 归 0，且不写桶宽/排程',
    run: ({ ws }) => {
      const leg = loadLegacy(ws);
      const o = fopts({ eventEnum: deriveEventEnum(leg).events, zoneEnum: deriveZoneEnum(leg).zones });
      const r = convertCharacter('心', leg, o);
      const win = r.bundle.resources.find((x) => x.key === 'chilingArm');
      const fe = (win.open && win.open.fromEngine) || null;
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      const rec = reconcile(convertAll(leg, o)).checks.find((c) => /窗口 ↔ 开窗写点/.test(c.name));
      const ok = win.kind === 'window' && win.opens.length === 0 && !!fe
        && fe.hook === '_consumeArm' && fe.source.file === ENGINE_FILE && fe.source.line > 0
        && fe.writes.join(',') === 'chilingArm'
        && fe.notModeled.join(',') === 'bucket,schedule,emitRow'
        && !('bucket' in fe) && !('schedule' in fe) && !('interval' in fe)
        && partial.length === 0 && win.init.mode === 'const' && win.init.value <= -1
        && rec.diff === 0 && rec.engineOpened.includes('心.chilingArm')
        && validateModel(r.bundle, o).ok;
      return { ok, detail: JSON.stringify({ kind: win.kind, open: fe, partial: partial.length, rec: rec && rec.engineOpened }) };
    },
  },
  {
    name: 'B1e：引擎源码证据漂移（改名 / 行号错位 / 开窗写没了 / 不建模标记没了）逐条判 drift；还原复绿',
    run: ({ ws }) => {
      const leg = loadLegacy(ws);
      const bridge = ENGINE_OPEN_BRIDGES[0];
      const text = leg.engine && leg.engine.text;
      if (!text) return { ok: false, detail: '引擎源码没载入' };
      const shift = '// pad\n' + text;
      const cases = [
        ['钩子改名', text.replace('const _consumeArm = function', 'const _consumeArmX = function'), /找不到钩子/],
        ['行号错位', shift, /定义现在在第/],
        ['开窗写没了', text.replace('_cset(sp, "chilingArm", t + sp.armWin, t);', '_cset(sp, "chilingArm", -1, t);'), /没有「chilingArm = t \+ …」/],
        ['桶标记没了', text.replace('Math.floor(t / sp.bucket + 1e-9)', '0').replace(/sp\.bucket/g, '1'), /bucket/],
        ['排程标记没了', text.replace('_consumePush(sp, nt, ev);', 'void nt;'), /schedule/],
      ];
      const hits = [];
      for (const [name, mutated, re] of cases) {
        const v = verifyEngineOpen({ ...leg.engine, text: mutated }, bridge);
        hits.push({ name, ok: v.ok === false && v.errors.some((e) => e.code === ADAPTER_CODES.ENGINE_OPEN_DRIFT && re.test(e.message)) });
      }
      const clean = verifyEngineOpen(leg.engine, bridge);
      const ok = hits.every((x) => x.ok) && clean.ok;
      return { ok, detail: JSON.stringify({ hits, clean: clean.ok, line: clean.evidence && clean.evidence.line }) };
    },
  },
  {
    name: 'B1e：桥接 fail-closed —— 数据里撤掉 autoConsume ⇒ 不再桥接，窗口退回 window.partial（不静默留假开窗点）',
    run: ({ ws }) => {
      const leg = loadLegacy(ws);
      const o = fopts({ eventEnum: deriveEventEnum(leg).events, zoneEnum: deriveZoneEnum(leg).zones });
      const broken = structuredClone(leg.states['心']);
      delete broken.autoConsume;
      const only = { ...leg, states: { ...leg.states, 心: broken } };
      const r = convertCharacter('心', only, o);
      const win = r.bundle.resources.find((x) => x.key === 'chilingArm');
      const partial = r.unmapped.filter((u) => u.class === 'window.partial');
      // 还原：原数据再跑一次，桥接回来（不是硬编码）
      const back = convertCharacter('心', leg, o).bundle.resources.find((x) => x.key === 'chilingArm');
      const ok = win.kind === 'form' && !win.open && partial.length === 1
        && /开窗写点不在数据层/.test(partial[0].reasons.join())
        && back.kind === 'window' && back.open && back.open.fromEngine.hook === '_consumeArm';
      return { ok, detail: JSON.stringify({ kind: win.kind, partial: partial.length }) };
    },
  },
  {
    name: 'B1e：桥接证据在转换期 fail-fast（源码行号错位 ⇒ convertCharacter 直接 ADAPTER.ENGINE_OPEN_DRIFT）',
    run: ({ ws }) => {
      const leg = loadLegacy(ws);
      const shifted = { ...leg, engine: { ...leg.engine, text: '// pad\n' + leg.engine.text } };
      return expectThrow(() => convertCharacter('心', shifted, fopts({
        eventEnum: deriveEventEnum(leg).events, zoneEnum: deriveZoneEnum(leg).zones,
      })), ADAPTER_CODES.ENGINE_OPEN_DRIFT);
    },
  },
  {
    name: 'v2 通用块：有资源的块成 scope:"generic" 包；只有乘区的块逐规登记 genericRule.outOfFace',
    run: () => {
      const conv = convertAll(fixture(), fopts());
      const gx = conv.generics.find((g) => g.id === 'gx_p5');
      const gz = conv.generics.find((g) => g.id === 'gz_p3');
      const gxOk = gx.bundle && gx.bundle.scope === 'generic' && gx.bundle.whenSet === 'gx'
        && gx.bundle.instantiate === 'perWearer' && gx.bundle.resources.length === 1 && validateModel(gx.bundle, fopts()).ok;
      const gzOk = gz.bundle === null && gz.unmapped.length === 1 && gz.unmapped[0].class === 'genericRule.outOfFace';
      const rec = reconcile(conv);
      return { ok: gxOk && gzOk && rec.ok, detail: JSON.stringify({ gx: gx.counts, gz: gz.unmapped, rec: rec.mismatches }) };
    },
  },
  {
    name: '缺字段：资源没有 label → ADAPTER.SCHEMA（fail-fast）',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 余烬: { max: 1, init: 1 } })), fopts()), ADAPTER_CODES.SCHEMA),
  },
  {
    name: '缺字段：来源规则没有 why → ADAPTER.SCHEMA',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 余烬: { label: '余烬', max: 10, init: 0 } }, [{ on: 'hit', phase: 'pre', gain: { 余烬: 1 } }])), fopts()), ADAPTER_CODES.SCHEMA),
  },
  {
    name: '歧义 fail-fast：无 max / 非 flag / 非 internal / 非时刻戳 → ADAPTER.KIND_AMBIGUOUS',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 雾: { label: '雾', init: 0 } })), fopts()), ADAPTER_CODES.KIND_AMBIGUOUS),
  },
  {
    name: '未知 kind：kindOverrides 给非法值 → ADAPTER.KIND_UNKNOWN',
    run: () => expectThrow(() => convertCharacter('甲', fixture(), fopts({ kindOverrides: { 余烬: 'mana' } })), ADAPTER_CODES.KIND_UNKNOWN),
  },
  {
    name: '未知事件：on="wat" → ADAPTER.EVENT_UNKNOWN（不等 validateModel）',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 余烬: { label: '余烬', max: 10, init: 0 } }, [{ on: 'wat', phase: 'pre', gain: { 余烬: 1 }, why: 'x' }])), fopts()), ADAPTER_CODES.EVENT_UNKNOWN),
  },
  {
    name: 'B1d · W-20：targetScoped 的所有 state 类型都分桶（flag/时刻戳也 perTarget），不再报差异',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.targetScoped = true;
      fx.states.甲.res.标记.targetScoped = true;
      const r = convertCharacter('甲', fx, fopts());
      const ember = r.bundle.resources.find((x) => x.key === '余烬');
      const flag = r.bundle.resources.find((x) => x.key === '标记');
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const diff = r.unmapped.filter((u) => u.class === 'targetScoped.nonNumeric');
      const ok = ember.scope === 'target' && bucketOf(ember.kind, ember.scope) === 'perTarget'
        && flag.scope === 'target' && bucketOf(flag.kind, flag.scope) === 'perTarget'
        && win.scope === 'target' && bucketOf(win.kind, win.scope) === 'perTarget'
        && diff.length === 0 && validateModel(r.bundle, fopts()).ok;
      return { ok, detail: JSON.stringify({ buckets: [ember, flag, win].map((x) => `${x.key}:${bucketOf(x.kind, x.scope)}`), diff }) };
    },
  },
  {
    name: 'flag 数值写拒绝：gain 到 flag → ADAPTER.FLAG_NUMERIC_WRITE',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 标记: { label: '标记', flag: true, init: false } }, [{ on: 'hit', phase: 'pre', gain: { 标记: 1 }, why: 'x' }])), fopts()), ADAPTER_CODES.FLAG_NUMERIC_WRITE),
  },
  {
    name: 'flag 数值写拒绝：set:1 → 记 violation + flag.numericWrite；不产 StateWriteDef（F4 拒绝该写，包仍产出）',
    run: () => {
      const r = convertCharacter('甲', fixtureWithStates(statesWith({ 标记: { label: '标记', flag: true, init: false } },
        [{ on: 'hit', phase: 'pre', set: { 标记: 1 }, why: 'x' }])), fopts());
      const v = validateModel(r.bundle, fopts());
      const flagUnmapped = r.unmapped.filter((u) => u.class === 'flag.numericWrite');
      return {
        ok: v.ok && r.violations.length === 1 && r.violations[0].code === ADAPTER_CODES.FLAG_NUMERIC_WRITE
          && flagUnmapped.length === 1 && r.bundle.stateWrites.length === 0 && r.ruleOpIndex.every((x) => x.op !== 'set' || x.entity === null),
        detail: JSON.stringify({ violations: r.violations, unmapped: flagUnmapped.length, errors: v.errors }),
      };
    },
  },
  {
    name: 'param/na 默认关闭：gen="param" → ADAPTER.GEN_PARAM_DISABLED',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.gen = 'param';
      fx.states.甲.res.余烬.genWhy = '缺生命上限百分比';
      return expectThrow(() => convertCharacter('甲', fx, fopts()), ADAPTER_CODES.GEN_PARAM_DISABLED);
    },
  },
  {
    name: 'param/na 开关打开：gen="na" 的时刻戳包放行并过 C13/C2',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.灼窗.gen = 'na';
      fx.states.甲.res.灼窗.genWhy = '窗口没有生成机制';
      const r = convertCharacter('甲', fx, fopts({ allowGenParamNa: true }));
      const v = validateModel(r.bundle, fopts({ allowGenParamNa: true }));
      return { ok: v.ok, detail: JSON.stringify(v.errors) };
    },
  },
  {
    name: 'param 开关只放行 C13：开启后仍受 C2 约束（无 param 来源则判红）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.gen = 'param';
      fx.states.甲.res.余烬.genWhy = '缺生命上限百分比';
      const r = convertCharacter('甲', fx, fopts({ allowGenParamNa: true }));
      const v = validateModel(r.bundle, fopts({ allowGenParamNa: true }));
      const hitC2 = !v.ok && v.errors.some((e) => e.code === 'C2');
      return { ok: hitC2, detail: JSON.stringify(v.errors) };
    },
  },
  {
    name: 'gen=unknown 但没有未知来源 → ADAPTER.GEN_UNKNOWN_WITHOUT_UNKNOWN_SOURCE（C2 双向）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.gen = 'unknown';
      fx.states.甲.res.余烬.genWhy = '原文没给数';
      fx.states.甲.rules[3].gain = { 余烬: 5 };
      return expectThrow(() => convertCharacter('甲', fx, fopts()), ADAPTER_CODES.GEN_UNKNOWN_NO_SOURCE);
    },
  },
  {
    name: 'gen=unknown 但没有 genWhy → ADAPTER.GEN_UNKNOWN_WITHOUT_WHY',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.gen = 'unknown';
      fx.states.甲.res.余烬.genWhy = '   ';
      return expectThrow(() => convertCharacter('甲', fx, fopts()), ADAPTER_CODES.GEN_UNKNOWN_NO_WHY);
    },
  },
  {
    name: '轴级输入：axisVal 未在 _axis 声明 → ADAPTER.AXIS_UNDECLARED（C14 前移）',
    run: () => {
      const fx = fixture();
      fx.states.甲.rules[3].gain = { 余烬: "axisVal('nope')" };
      return expectThrow(() => convertCharacter('甲', fx, fopts()), ADAPTER_CODES.AXIS_UNDECLARED);
    },
  },
  {
    name: '轴级输入：只取包内实际读取的键（不产生死输入 W14）',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const v = validateModel(r.bundle, fopts());
      const keys = r.bundle.axisInputs.map((x) => x.key);
      return { ok: v.ok && keys.length === 1 && keys[0] === 'mxGain' && v.warnCodes.every((c) => c !== 'W14'), detail: JSON.stringify({ keys, warn: v.warnCodes }) };
    },
  },
  {
    name: '写点引用悬空：gain 指向未声明资源 → ADAPTER.TARGET_NOT_RESOURCE',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 余烬: { label: '余烬', max: 10, init: 0 } }, [{ on: 'hit', phase: 'pre', gain: { 不存在: 1 }, why: 'x' }])), fopts()), ADAPTER_CODES.TARGET_NOT_RESOURCE),
  },
  {
    name: '写点引用悬空：set 指向未声明资源 → ADAPTER.TARGET_NOT_RESOURCE（写原语也要点名资源）',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 余烬: { label: '余烬', max: 10, init: 0 } }, [{ on: 'hit', phase: 'pre', set: { 不存在: 1 }, why: 'x' }])), fopts()), ADAPTER_CODES.TARGET_NOT_RESOURCE),
  },
  {
    name: 'stack 面：stack 资源转 ResourceDef{stack}，dur/decay 进 stack 字段，非线性读者进 PassiveDef',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const stackRes = r.bundle.resources.find((x) => x.key === '层数');
      const pas = r.bundle.passives.filter((p) => p.res === '甲.层数');
      const v = validateModel(r.bundle, fopts());
      return {
        ok: v.ok && stackRes.kind === 'stack' && stackRes.stack.dur.mode === 'const' && stackRes.stack.decay === 'refresh'
          && pas.length === 2 && stackRes.readers.length === 2,
        detail: JSON.stringify(v.errors),
      };
    },
  },
  {
    name: '双向对账（fixture）：旧写点与模型实体一一对应（不重不漏，含 set/gate/icd/anyChr/dur/通用块/resGain）',
    run: () => {
      const conv = convertAll(fixture(), fopts());
      const rec = reconcile(conv);
      const byName = Object.fromEntries(rec.checks.map((c) => [c.name, c]));
      const ok = rec.ok
        && byName['set ↔ StateWriteDef + flag 数值写登记'].diff === 0
        && byName['消耗侧门 ↔ ConsumerDef.gate'].diff === 0
        && byName['消耗侧 icd ↔ ConsumerDef.icd'].diff === 0
        && byName['anyChr 规则 ↔ anyChr 实体'].diff === 0
        && byName['stack.dur ↔ resources[].stack.dur'].diff === 0
        && byName['DATA_STATES_GENERIC 块 ↔ 通用包 + 面外登记'].diff === 0
        && byName['DATA_RES_GAIN 块 ↔ resGain + 未映射'].diff === 0
        && byName['逐包一一对应'].diff === 0;
      return { ok, detail: JSON.stringify(rec.checks.map((c) => [c.name, c.diff])) };
    },
  },
  {
    name: '事件枚举（fixture）：3 种；冻结表恰好 6 条且 F1 指向可执行校验',
    run: () => {
      const e = deriveEventEnum(fixture());
      const ok = e.events.join(',') === [...FIXTURE_EVENTS].sort().join(',')
        && FROZEN.length === 6 && !!FROZEN.find((f) => f.id === 'F1-event-enum' && /deriveEventEnum/.test(f.enforced));
      return { ok, detail: JSON.stringify({ events: e.events, frozen: FROZEN.length }) };
    },
  },
  {
    name: '乘区词表：派生 = DATA_ZONES 并集（removed 不复活），且 validateModel 用它判红',
    run: () => {
      const z = deriveZoneEnum(fixture());
      const bad = validateModel({
        version: 2, axisInputs: [],
        resources: [{ id: '甲.层数', chr: '甲', key: '层数', label: '层数', kind: 'stack', max: { mode: 'const', value: 3 }, init: { mode: 'zero' }, determinism: { gen: 'known' }, scope: 'self', readers: [], noReaderWhy: 'x' }],
        sources: [], consumers: [], anomalies: [],
        passives: [{ id: '甲.层数#pas1', res: '甲.层数', kind: 'linear', per: 0.1, zone: '不存在的乘区', scope: 'self', why: 'x' }],
      }, { zoneEnum: z.zones });
      const ok = z.zones.includes('mult') && !z.zones.includes('fixLife') && !bad.ok && bad.errors.some((e) => /乘区词表/.test(e.message));
      return { ok, detail: JSON.stringify({ zones: z.zones.length, err: bad.errors }) };
    },
  },
  {
    name: '未知乘区：stack.buff.zone 不在词表 → ADAPTER.ZONE_UNKNOWN（不等 validateModel）',
    run: () => {
      const fx = fixture();
      fx.states.甲.stack.层数.buff[0].zone = '不存在的乘区';
      return expectThrow(() => convertCharacter('甲', fx, fopts()), ADAPTER_CODES.ZONE_UNKNOWN);
    },
  },
  {
    name: '生产数据：事件枚举 = 24 种（F1），含同奏门 6 种、不含 switchTarget',
    run: ({ ws }) => {
      const legacy = loadLegacy(ws);
      const e = deriveEventEnum(legacy);
      const duet = ['cap', 'gain', 'respond', 'cast', 'perStack', 'stacks'];
      const ok = e.count === 24 && duet.every((x) => e.events.includes(x))
        && !e.events.includes('switchTarget') && e.breakdown.states === 18 && e.breakdown.duet === 6;
      return { ok, detail: JSON.stringify({ count: e.count, states: e.breakdown.states, duet: e.breakdown.duet, events: e.events }) };
    },
  },
  {
    name: 'passive 散文：机械核对出「已由 rules/stack 结构化」⇒ 登记 resolvedBy（不另挂 PassiveDef，避免双算）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.passive = [{ what: '每 30 点折 1 层灼热（≤3 层）', kind: 'threshold' }];
      fx.states.甲.rules.push({ on: 'hit', phase: 'pre', if: 'floor(res.余烬 / 30) > 0', set: { 层数: 'min(3, floor(res.余烬 / 30))' }, why: '阈值换算（fixture）' });
      const r = convertCharacter('甲', fx, fopts());
      const entries = r.unmapped.filter((u) => u.class === 'passive.legacyProse');
      const by = entries.length === 1 ? entries[0].resolvedBy : null;
      const ok = !!by && by.threshold === 30 && by.per === 0.1 && by.zone === 'elem' && by.cap === 3
        && by.stack === '甲.层数' && /已由现有结构完整表达/.test(entries[0].reason)
        // ★ B4：散文本身不产 PassiveDef —— 判据收窄为「没有**非镜像**读者挂在余烬上」；
        //   余烬上那条 enforcedBy=ruleGate 的 threshold 来自规则门 `res.余烬 >= 10`（见上面的 fixture 用例），
        //   不是这段散文，也不带 per/value/buffRef。
        && !r.bundle.passives.some((p) => p.res === '甲.余烬' && !p.enforcedBy)
        && !r.bundle.passives.some((p) => p.res === '甲.余烬' && p.threshold === 30);
      return { ok, detail: JSON.stringify({ entries }) };
    },
  },
  {
    name: 'passive 散文：核不出「阈值 → 每层 → 乘区」时保持待裁（不猜数字）',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.passive = [{ what: '某种增伤', kind: 'threshold' }];
      const r = convertCharacter('甲', fx, fopts());
      const entries = r.unmapped.filter((u) => u.class === 'passive.legacyProse');
      return {
        ok: entries.length === 1 && !entries[0].resolvedBy && /待裁，不猜/.test(entries[0].reason),
        detail: JSON.stringify({ entries }),
      };
    },
  },
  {
    name: '生产数据：每条 set 都有归宿（StateWriteDef；flag 数值写 0 条），且 set 对账 diff=0',
    run: ({ ws }) => {
      const conv = convertAll(loadLegacy(ws), fopts({ eventEnum: deriveEventEnum(loadLegacy(ws)).events, zoneEnum: deriveZoneEnum(loadLegacy(ws)).zones }));
      const rec = reconcile(conv);
      const check = rec.checks.find((c) => c.name === 'set ↔ StateWriteDef + flag 数值写登记');
      const orphan = conv.characters.flatMap((c) => c.ruleOpIndex.filter((x) => x.op === 'set' && !x.entity));
      // flag 数值写已在 B1d 改成布尔（景燃 lx 1/1/0 → true/true/false）⇒ 生产数据 0 条孤儿；
      // 「登记成未映射」这条支路由 fixture 用例「flag 数值写拒绝：set:1」单独守。
      return { ok: check.diff === 0 && orphan.length === 0, detail: JSON.stringify({ diff: check.diff, orphan: orphan.length }) };
    },
  },
  {
    name: '生产数据：blocksB1c 只剩「待裁」类（无 unmapped/ambiguous 残留）',
    run: ({ ws }) => {
      const conv = convertAll(loadLegacy(ws), fopts({ eventEnum: deriveEventEnum(loadLegacy(ws)).events, zoneEnum: deriveZoneEnum(loadLegacy(ws)).zones }));
      const classes = conv.summary.blockingByClass;
      const ok = classes.length <= 4 && classes.every((c) => c.nature === 'pending' || c.nature === 'ambiguous');
      return { ok, detail: JSON.stringify(classes) };
    },
  },
];
export function runSelftest({ ws = process.cwd() } = {}) {
  const rows = SELFTEST_CASES.map((c) => {
    try {
      const r = c.run({ ws });
      return { name: c.name, ok: !!r.ok, detail: r.detail || '' };
    } catch (e) {
      return { name: c.name, ok: false, detail: `${e.code || e.name}: ${e.message}` };
    }
  });
  const failed = rows.filter((r) => !r.ok);
  return { ok: failed.length === 0, total: rows.length, failed: failed.length, rows };
}

// ────────────────────────────────────────────────────────────── CLI

function printUsage() {
  process.stdout.write([
    '资源统一模型（B1b）只读迁移适配器',
    '',
    '用法：',
    '  node _scripts/resource-model-adapter.mjs --dry-run [--ws <仓库根>] [--out <目录>] [--allow-gen-param-na] [--json]',
    '  node _scripts/resource-model-adapter.mjs --selftest [--json]',
    '',
    '  --dry-run   读出 data/ 的旧声明 → 转换 → validateModel → 写 .jxai/tmp/resource-model-dryrun/（不写生产文件）',
    '  --selftest  适配器自检（合法转换/缺字段/歧义/未知 kind/target 分桶/flag 数值写/param·na 开关/对账）',
    '  --out       产物目录（默认 .jxai/tmp/resource-model-dryrun；拒绝写 data/）',
    '  --ws        仓库根（默认当前目录）',
    '  --allow-gen-param-na  放行 gen:"param"|"na"（F5，默认关闭）',
    '',
    '退出码：0 = 全部包通过 validateModel 且对账 0 差异；1 = 有硬错误；2 = 用法/读数据失败。',
    '',
  ].join('\n'));
}

const formatSummary = (s) => {
  const c = s.counts;
  return `角色 ${c.characters}（失败 ${c.failedCharacters}）通用块 ${c.generics}（成包 ${c.genericBundles}）`
    + `resources=${c.resources}+${c.genericResources} stateWrites=${c.stateWrites}+${c.genericStateWrites}`
    + ` sources=${c.sources} consumers=${c.consumers} passives=${c.passives} anomalies=${c.anomalies}`
    + ` windows=${c.windows} axisInputs=${c.axisInputs} manualFields=${c.manualFields} resGain=${c.resGain}`
    + ` kinds=${c.kinds.map(([k, n]) => `${k}:${n}`).join('/')} unmapped=${c.unmappedTotal}`
    + ` blocksB1c=${c.blocksB1c} errors=${c.errors} violations=${c.violations || 0}`;
};

function cliSelftest(json) {
  const report = runSelftest({ ws: process.cwd() });
  if (json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  else {
    for (const row of report.rows) {
      process.stdout.write(`  ${row.ok ? 'PASS' : 'FAIL'}  ${row.name}${row.ok ? '' : `\n        ${row.detail}`}\n`);
    }
    process.stdout.write(`[resource-model-adapter:selftest] ${report.ok ? 'PASS' : 'FAIL'} cases=${report.total} failed=${report.failed}\n`);
  }
  return report.ok ? 0 : 1;
}

function cliDryRun(args) {
  const json = args.includes('--json');
  const at = args.indexOf('--out');
  const wsAt = args.indexOf('--ws');
  const out = at >= 0 ? args[at + 1] : OUT_DEFAULT;
  const ws = wsAt >= 0 ? args[wsAt + 1] : process.cwd();
  if (at >= 0 && !out) { process.stderr.write('--out 后面要给目录\n'); return 2; }
  if (wsAt >= 0 && !ws) { process.stderr.write('--ws 后面要给仓库根\n'); return 2; }
  let summary;
  try {
    summary = runDryRun({ ws, out, allowGenParamNa: args.includes('--allow-gen-param-na') });
  } catch (e) {
    process.stderr.write(`[resource-model-adapter] 失败：${e.code || e.name} ${e.at || ''} ${e.message}\n`);
    return 2;
  }
  if (json) process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  else {
    for (const e of summary.errors) process.stdout.write(`  ERR ${e.code} ${e.chr} ${e.at}: ${e.message}\n`);
    for (const v of summary.violations) process.stdout.write(`  VIOL ${v.code} ${v.chr} ${v.at}（rules[${v.ruleIndex}]）: ${v.message}\n`);
    for (const c of summary.reconcile.checks.filter((x) => x.diff !== 0)) {
      process.stdout.write(`  RECON ${c.name}: legacy=${c.legacy} model=${c.model} diff=${c.diff}\n`);
    }
    for (const c of summary.counts.blockingByClass) {
      process.stdout.write(`  BLOCK ${c.code} n=${c.n} nature=${c.nature}\n`);
    }
    process.stdout.write(`[resource-model-adapter] ${summary.failed ? 'FAIL' : 'PASS'} ${formatSummary(summary)}\n`);
    process.stdout.write(`[resource-model-adapter] out=${summary.out}\n`);
  }
  return summary.failed ? 1 : 0;
}

function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) { printUsage(); return 0; }
  if (args.includes('--selftest')) return cliSelftest(args.includes('--json'));
  if (args.includes('--dry-run')) return cliDryRun(args);
  process.stderr.write(`未知参数：${args.join(' ')}\n`);
  printUsage();
  return 2;
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (entry === import.meta.url) {
  process.exitCode = main(process.argv);
}