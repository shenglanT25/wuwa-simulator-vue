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
 *   3. `scope:'target'` × stack 按目标分桶（`bucketOf`：数值资源才分桶；非数值差异进报告）。
 *   4. flag 只允许布尔写（`set` 必须布尔值/布尔表达式；`gain/take` 一律拒绝）。
 *   5. `param`/`na` 默认关闭，只有显式 `allowGenParamNa` 才放行（与 B1a 的 C13/C2 同一开关）。
 *   6. `gate` 沿用现有表达式语法（旧 `if`/`chainMin`/`gate{res,min}` 翻成既有变量表达式，不造新语法）。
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
import { validateModel, collectAxisReads, DEFAULT_SIG_KEYS, KINDS } from './resource-model-schema.mjs';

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
    title: 'scope:target × stack 按目标分桶',
    decision: '旧 `targetScoped:true` → `scope:"target"`；数值资源（energy/stack/count）按目标分桶（bucket=perTarget）；window/flag/form/internal 只声明 scope、不分桶（总账 §3.13）。',
    enforced: 'bucketOf() 的产物写进每条资源的 `legacy.notes`；报告单列「非数值 targetScoped」差异（引擎 `_set` 对它们**也**按目标记账）。',
    note: '现库 3 条 targetScoped 全是非数值（2 时刻戳 + 1 flag）⇒ 按本口径 0 条进桶；差异由 B1c 定夺（放宽口径 or 改引擎）。',
  },
  {
    id: 'F4-flag-bool',
    title: 'flag 只允许布尔写',
    decision: '`kind:"flag"` 的资源：`set` 必须是布尔字面量或布尔表达式；`gain/take` 一律拒绝（flag 不参与数值写）。',
    enforced: 'assertFlagWrites() + B1a C8；违规先报 ADAPTER.FLAG_NUMERIC_WRITE（不等 validateModel）。',
    note: '现库 1 条违规：景燃 `lx` 用 1/1/0 写；B1c 改成 true/false 即可（引擎 `_set` 对 flag 走 `!!v`，运行时等价）。',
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
};

/** 时刻戳类资源的键名线索（与总账 §4.1 同一张表；不是充分条件，还要时间写点/哨兵佐证）。 */
export const TIMESTAMP_KEY = /(Until|Last|At|From|Start|Done|Used|Ok|Ready)$/;
const TIMESTAMP_LABEL = /(时刻|时间|窗口|截止|到期|起点|结束|失效)/;
/** `t` 作为独立变量出现（`res.stk > 0 ? res.winStart : t` 也算）。 */
const TIME_VAR = /(^|[^\w.$])t([^\w]|$)/;
/** 开窗写法：`t + N`（N 为字面量）。 */
const OPEN_EXPR = /^\s*t\s*\+\s*([\d.]+)\s*$/;
/** 保留式开窗：`max(res.<键>, t + N)`（已在窗内不刷新）。 */
const KEEP_EXPR = /^\s*max\(\s*res\.([^\s,()]+)\s*,\s*t\s*\+\s*([\d.]+)\s*\)\s*$/;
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
  { legacy: 'rules[].tick/append/emit/buff/add/use/target/log/write/stamp/seqPush/seqClear/heal/...', model: '—', transform: '不在资源模型面（乘区/Buff/追加段/序列/治疗）：逐 op 计数进未映射' },
  { legacy: 'rules[].set（数值/flag/form）', model: '—', transform: '模型无写原语：逐条进未映射；布尔 flag 写先过 F4' },
  { legacy: 'rules[].set（t + N / max(res, t+N) / -1、0 关窗）', model: 'WindowDef.open/refresh/close', transform: '只升「单开窗 + 无 if + 单技能触发 + 哨兵 -99」的子集' },
  { legacy: 'stack.<键>', model: 'resources[].kind:"stack"', transform: 'max/label/mode 直搬；dur/decay 无模型字段 ⇒ 未映射' },
  { legacy: 'stack.<键>.buff[].per/zone', model: 'passives[]（linear）', transform: '只搬纯 {id,name,per,zone(,team,scope,elemType)} 形；其余进未映射' },
  { legacy: 'res.<键>.passive', model: 'readers[]', transform: '旧条目只有散文（what/kind），缺 threshold/per/zone ⇒ 未映射（1 条）' },
  { legacy: 'DATA_AXIS_FIELDS._axis.fields[]', model: 'axisInputs[]', transform: '按本角色实际读取的键取子集；label/opts/unit 进未映射' },
  { legacy: 'DATA_RES_GAIN.<角色>', model: 'SourceDef[]', transform: 'normal/coop 两支无对应 when 键 ⇒ 整块未映射（不猜分支）' },
  { legacy: 'DATA_STATES_GENERIC[]', model: '—', transform: '受益者条件包（whenSet）无模型字段 ⇒ 整块未映射' },
];

/** 未映射类别（报告按此分组；`blocksB1c` 表示 B1c 必须先补模型字段）。 */
export const UNMAPPED_CLASSES = [
  { code: 'rule.op.outOfResourceFace', blocksB1c: false, nature: 'out-of-scope', desc: '乘区/Buff/追加段/序列/治疗等非资源原语（不在 B1b 迁移面）' },
  { code: 'stateWrite.numeric', blocksB1c: true, nature: 'unmapped', desc: '数值 set：模型无写原语（SourceDef 是 +N、ConsumerDef 是 −N，都不是赋值）' },
  { code: 'stateWrite.flag', blocksB1c: true, nature: 'unmapped', desc: 'flag set：布尔写也没有模型实体（C8 只禁数值写，没给写原语）' },
  { code: 'flag.numericWrite', blocksB1c: true, nature: 'unmapped', desc: 'flag 被数值 set 写（F4 拒绝该写并登记；B1c 改成 true/false）' },
  { code: 'stateWrite.form', blocksB1c: true, nature: 'unmapped', desc: '时刻戳 set：未升 WindowDef 的写点（开窗触发/条件无法用 open.at 表达）' },
  { code: 'window.rejected', blocksB1c: true, nature: 'ambiguous', desc: '窗口候选被判不升（多开窗/带 if/哨兵不是 -99/写法不是 t+N）' },
  { code: 'stack.duration', blocksB1c: true, nature: 'unmapped', desc: 'stack.dur/decay：模型无字段（层数时长/刷新/衰减语义）' },
  { code: 'stack.buff.shape', blocksB1c: true, nature: 'unmapped', desc: 'stack.buff 非纯线性形（min/if/value/who/onlySkills/onlyTypes/forChr）' },
  { code: 'passive.legacyProse', blocksB1c: true, nature: 'unmapped', desc: '旧 res.passive 只有散文，缺 threshold/per/zone，不能构造 PassiveDef' },
  { code: 'reader.expression', blocksB1c: false, nature: 'out-of-scope', desc: 'add/use/if/set 里的资源读取未抽成 PassiveDef（属乘区面，B1c 按表达式抽）' },
  { code: 'axisInput.extraFields', blocksB1c: false, nature: 'out-of-scope', desc: 'AxisInputDef 无 label/opts/unit 字段（UI 文案丢失）' },
  { code: 'resCol.noResource', blocksB1c: true, nature: 'unmapped', desc: 'DATA_AXIS_RES_COL 有条目但该角色没有同名资源（丹瑾 彤华 / 爱弥斯 即刻响应）' },
  { code: 'resCol.ambiguous', blocksB1c: true, nature: 'ambiguous', desc: '资源列 label 命中多条资源' },
  { code: 'condTerm.deprecated', blocksB1c: false, nature: 'unmapped', desc: '条件术语已 `_deprecated`（迁移时物理删除或留待下一批）' },
  { code: 'resGain.branch', blocksB1c: true, nature: 'unmapped', desc: 'DATA_RES_GAIN 的 normal/coop 分支缺 when 键，整块不迁' },
  { code: 'genericBlock', blocksB1c: true, nature: 'unmapped', desc: 'DATA_STATES_GENERIC 的 whenSet 条件包无模型字段' },
  { code: 'rule.anyChr', blocksB1c: true, nature: 'unmapped', desc: 'anyChr（逐角色实例化）无模型字段' },
  { code: 'consumer.icd', blocksB1c: true, nature: 'unmapped', desc: 'ConsumerDef 无 icd 字段（旧 take 的间隔丢失）' },
  { code: 'consumer.gate', blocksB1c: true, nature: 'unmapped', desc: 'ConsumerDef 无 gate 字段（SourceDef 有）—— 消耗侧的门只能写进 note' },
  { code: 'phase.synthetic', blocksB1c: false, nature: 'out-of-scope', desc: '非命中事件的 phase 由引擎缺省派生（pre），模型仍要求必填' },
  { code: 'per.derived', blocksB1c: false, nature: 'out-of-scope', desc: '旧规则无 per 字段，按 on 派生（hit→hit，事件→action）' },
  { code: 'targetScoped.nonNumeric', blocksB1c: true, nature: 'ambiguous', desc: 'targetScoped 但 kind 非数值：按 F3 不分桶，与引擎 `st.tres` 分桶存在差异' },
  { code: 'determinism.inferred', blocksB1c: false, nature: 'ambiguous', desc: '旧声明缺 gen，但来源里有 axisVal ⇒ 包内派生 unknown（来源聚合，不是猜）' },
  { code: 'res.max.dropped', blocksB1c: false, nature: 'unmapped', desc: 'C1 要求非数值资源不得有 max，旧哨兵值被丢弃' },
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

// ────────────────────────────────────────────────────────────── 载入旧声明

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

// ────────────────────────────────────────────────────────────── 资源分类

const numericKindOf = (def) => {
  if (def.skillPool === true) return { kind: 'energy', basis: 'skillPool:true' };
  const label = String(def.label || '');
  if (/[层枚]/.test(label)) return { kind: 'stack', basis: 'label 含 层/枚' };
  return { kind: 'count', basis: '有 max 的数值资源（默认 count）' };
};

const isTimestamp = (rid, def, setWrites) => {
  const keyHit = TIMESTAMP_KEY.test(rid);
  const labelHit = TIMESTAMP_LABEL.test(String(def.label || ''));
  const sentinel = def.init === -99 || def.init === -1;
  const timeWrite = setWrites.some((w) => typeof w.value === 'string' && TIME_VAR.test(w.value));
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

/** F3：分桶计划。数值资源（energy/stack/count）才进 per-target 桶；window/flag/form/internal 只声明 scope 不分桶（§3.13）。 */
export function bucketOf(kind, scope) {
  if (scope !== 'target') return 'self';
  return ['energy', 'stack', 'count'].includes(kind) ? 'perTarget' : 'scopeOnly';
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

function amountOf(value, at) {
  if (isNum(value)) return { mode: 'const', value };
  if (typeof value === 'string' && value.trim()) {
    const m = value.match(AXIS_ONLY);
    if (m) return { mode: 'unknown', unknownInput: m[1] };
    return { mode: 'expr', value };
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

// ────────────────────────────────────────────────────────────── 窗口候选

/**
 * 判断一条时刻戳资源能否升成 WindowDef。
 * 只升「单开窗 + 无 if + 单技能触发 + 哨兵 -99 + 其余写点只做关窗/保留」；
 * 其余逐条给出拒绝原因（进 window.rejected），**不猜 refresh/cond**。
 */
function windowPlan(chr, rid, def, writes, maxIsNumber) {
  const reasons = [];
  const opens = [];
  const closes = [];
  let keep = false;
  // 「窗口候选」= 至少有一条 `t + N` 开窗写点；`Icd/Last/Next` 这类纯时刻戳不是窗口候选，
  // 不该被算成「被判不升」（那是两类东西，混在一起会把 77 条时刻戳写成 77 个失败候选）。
  const candidate = writes.set.some((w) => typeof w.value === 'string' && OPEN_EXPR.test(w.value));
  if (!candidate) {
    return { chr, rid, candidate: false, ok: false, reasons: ['没有 `t + N` 开窗写点（纯时刻戳/簿记，不是窗口）'], plan: null, openRule: null, closeRules: [], keep: false };
  }
  if (!maxIsNumber) reasons.push('max 不是数值（窗口哨兵上限必须是数字）');
  if (def.init !== -99) reasons.push(`init 不是 -99 哨兵（当前 ${JSON.stringify(def.init)}）`);
  for (const w of writes.set) {
    const v = w.value;
    if (typeof v === 'number' && (v === 0 || v === -1)) { closes.push(w); continue; }
    if (typeof v === 'string') {
      const open = v.match(OPEN_EXPR);
      if (open) { opens.push({ ...w, dur: Number(open[1]) }); continue; }
      const keepM = v.match(KEEP_EXPR);
      if (keepM && keepM[1] === rid) { keep = true; continue; }
    }
    reasons.push(`rules[${w.ruleIndex}].set 写法 ${JSON.stringify(v)} 不能表达成 open/refresh/close`);
  }
  if (opens.length === 0) reasons.push('没有 `t + N` 开窗写点');
  if (opens.length > 1) reasons.push(`多条开窗写点（${opens.length} 条）→ WindowDef.open 只能写一条`);
  if (opens.length === 1) {
    const o = opens[0];
    if (present(o.rule.if)) reasons.push(`开窗规则带 if（rules[${o.ruleIndex}]）→ open.at 表达不了条件`);
    if (o.rule.on !== 'hit') reasons.push(`开窗规则不是命中档（on=${o.rule.on}）`);
    const skills = o.rule.when ? (present(o.rule.when.skill) ? [o.rule.when.skill] : asArray(o.rule.when.skills)) : [];
    if (!present(o.rule.when) || skills.length !== 1) reasons.push('开窗规则的 when 不是单一技能（open.at 需要一个触发点）');
  }
  for (const c of closes) {
    if (present(c.rule.if)) reasons.push(`关窗规则带 if（rules[${c.ruleIndex}]）→ close.cond 表达不了条件`);
  }
  const ok = reasons.length === 0;
  const plan = ok ? {
    open: {
      at: `${opens[0].rule.on}:${present(opens[0].rule.when.skill) ? opens[0].rule.when.skill : asArray(opens[0].rule.when.skills)[0]}`,
      dur: opens[0].dur,
    },
    refresh: keep ? 'keep' : 'reset',
    close: { when: 'expire' },
  } : null;
  return { chr, rid, candidate, ok, reasons, plan, openRule: opens.length === 1 ? opens[0].ruleIndex : null, closeRules: closes.map((c) => c.ruleIndex), keep };
}

// ────────────────────────────────────────────────────────────── 读者 / 写点断言

/**
 * F4 的执行点：flag 只能被布尔 set 写。
 * - `gain`/`take` 会生成数值型的 SourceDef/ConsumerDef ⇒ **硬错误**（C8/INV-10，直接 fail-fast）；
 * - `set` 数值写不会进模型（模型本来就没有写原语）⇒ **拒绝该写并登记 violation**，包仍可产出，
 *   报告逐条点名（B1c 改成 true/false 即可；引擎 `_set` 对 flag 走 `!!v`，运行时等价）。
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

/** stack.buff[] → PassiveDef{kind:'linear'}；形状不纯就回原因（进未映射）。 */
function linearReaderOf(buff, { chr, rid, duration }) {
  if (!isObj(buff)) return { reason: `buff 不是对象（${typeName(buff)}）` };
  const extra = Object.keys(buff).filter((k) => !['id', 'name', 'per', 'zone', 'team', 'scope', 'elemType'].includes(k));
  if (extra.length) return { reason: `含模型无字段的键：${extra.join('/')}` };
  if (!present(buff.per)) return { reason: '没有 per（是动态 buff 而不是每层线性系数）' };
  if (!present(buff.zone)) return { reason: '没有 zone（乘区未知）' };
  const per = isNum(buff.per) ? buff.per : String(buff.per);
  return {
    reader: {
      id: null, // 由调用方按顺序补 #pas<n>（保持确定性）
      res: `${chr}.${rid}`,
      kind: 'linear',
      per,
      zone: String(buff.zone),
      scope: (buff.team === true || buff.scope === 'team') ? 'team' : 'self',
      ...(isNum(duration) && duration > 0 ? { duration } : {}),
      ...(present(buff.id) ? { buffRef: String(buff.id) } : {}),
      why: `stack.buff${buff.id ? `[${buff.id}]` : ''}「${buff.name || rid}」：每层 ${buff.per} 进 ${buff.zone} 乘区`,
      note: `旧 buff 形状：${Object.keys(buff).sort().join(',')}${present(buff.elemType) ? `；elemType=${buff.elemType}（模型无字段）` : ''}`,
    },
  };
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
  if (present(rdef.dur)) push('stack.dur', '—', '模型无字段（未映射）');
  if (present(rdef.decay)) push('stack.decay', '—', '模型无字段（未映射）');
  return out;
}

// ────────────────────────────────────────────────────────────── 主转换

const NO_READER_TEMPLATE = (n) => (n > 0
  ? `旧声明没有 passive 读者；资源在 ${n} 处表达式里被读取（add/use/if/set 值），B1b 未抽成 PassiveDef（属乘区面，B1c 按表达式抽）`
  : '旧声明没有 passive 读者，也没有表达式读取点（资源只作记账/UI 入口；B1c 按原文复核是否死资源）');

/**
 * 把一个角色的旧声明整包转成模型包。
 * @returns {{bundle, mapping, unmapped, counts, windows, ruleOpIndex, opOutOfScope}}
 * @throws {AdapterError} 硬错误（缺字段 / 歧义 / flag 数值写 / 未知事件 / 未知 kind / 口径关闭的 param|na …）
 */
export function convertCharacter(chr, legacy, opts = {}) {
  const allowGenParamNa = opts.allowGenParamNa === true;
  const def = (legacy.states || {})[chr];
  if (!isObj(def)) throw new AdapterError(ADAPTER_CODES.SCHEMA, chr, `DATA_STATES 里没有角色 "${chr}"`);
  const resDefs = def.res || {};
  const stackDefs = def.stack || {};
  const rules = asArray(def.rules);
  const initFromAxis = def.initFromAxis || {};
  const eventEnum = opts.eventEnum || deriveEventEnum(legacy).events;
  const zoneEnum = opts.zoneEnum || deriveZoneEnum(legacy).zones;
  const writes = indexWrites(chr, def);

  const mapping = [];
  const unmapped = [];
  const violations = [];
  const pushUnmapped = (code, entry) => unmapped.push({ class: code, chr, ...entry });
  const opOutOfScope = new Map();

  // 0) 资源身份：`res` 与 `stack` 是同一个运行时槽位（引擎都写 `st.res[键]`）——
  //    同键时**合并成一条** ResourceDef（res 出 max/init/门，stack 出层数读者与时长），并留痕。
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

  // 1) 资源（res + stack，同键合并）
  const resources = [];
  const passives = [];
  const resMeta = new Map();
  const windows = [];
  const resCol = (legacy.axisResCol || {})[chr];
  const resColHit = resCol ? Object.keys(resDefs).filter((rid) => resDefs[rid].label === resCol.label) : [];

  // §1.4 的 N/A：没有任何资源声明（res/stack 都空）的角色不造资源（ResourceDef[] = []），也就不用过 validateModel。
  // 规则若存在，必然只做乘区/Buff/追加段（资源写点会在 indexWrites 提前判 TARGET_NOT_RESOURCE）。
  if (union.size === 0) {
    // 规则仍逐 op 登记（她们只是没有资源，不代表规则不存在）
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
      bundle: { version: 1, chr, note: 'N/A：DATA_STATES 没有 res/stack（总账 §1.4：不凭空造资源）；规则只在乘区面', axisInputs: [], resources: [], sources: [], consumers: [], passives: [], anomalies: [] },
      mapping: [], unmapped: naUnmapped, windows: [], ruleOpIndex: [], violations: [],
      counts: { resources: 0, resKeys: 0, stackKeys: 0, sources: 0, consumers: 0, passives: 0, anomalies: 0, axisInputs: 0, windows: 0, unmapped: naUnmapped.length, outOfScopeRules: rules.length },
    };
  }

  for (const { rid, res: rres, stack: rstack } of union.values()) {
    // 视图：stack 打底、res 覆盖（同键时 res 的 max/init/门优先；stack 的 buff/dur/decay 单独用）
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
    }

    // F4：flag 只允许布尔写（gain/take 直接抛错；set 数值写拒绝并记账）
    violations.push(...assertFlagWrites(chr, rid, cls.kind, w));

    const label = reqString(view.label, ADAPTER_CODES.SCHEMA, at, 'label');
    const id = `${chr}.${rid}`;
    const maxKept = ['energy', 'stack', 'count', 'window'].includes(cls.kind);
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

    const ui = {};
    if (present(initFromAxis[rid])) ui.rowField = reqString(initFromAxis[rid], ADAPTER_CODES.SCHEMA, `${at}.initFromAxis`, 'rowField');
    if (view.internal === true) ui.internal = true;
    if (resCol && resColHit.length === 1 && resColHit[0] === rid) ui.resCol = resCol.label;
    if (resCol && resColHit.length > 1) {
      pushUnmapped('resCol.ambiguous', { at, reason: `DATA_AXIS_RES_COL.${chr} 的 label "${resCol.label}" 命中多条资源`, hits: resColHit });
    }
    if (present((legacy.condTerms || {})[rid])) ui.condTerm = rid;

    // 读者：旧 res.passive（散文）→ 未映射；stack.buff（纯线性）→ PassiveDef
    const readerIds = [];
    if (asArray(view.passive).length) {
      pushUnmapped('passive.legacyProse', {
        at, reason: '旧 passive 只有 {what,kind} 散文，缺 threshold/per/zone，不能构造 PassiveDef', entries: clone(view.passive),
      });
    }
    if (rstack) {
      asArray(rstack.buff).forEach((b, bi) => {
        const built = linearReaderOf(b, { chr, rid, duration: rstack.dur });
        if (!built.reader) { pushUnmapped('stack.buff.shape', { at: `${at}.buff[${bi}]`, reason: built.reason, buff: clone(b) }); return; }
        if (!zoneEnum.includes(built.reader.zone)) {
          throw new AdapterError(ADAPTER_CODES.ZONE_UNKNOWN, `${at}.buff[${bi}].zone`,
            `zone="${built.reader.zone}" 不在乘区词表（${zoneEnum.length} 个：${zoneEnum.join('/')}）—— 写错会被静默丢弃`);
        }
        const n = passives.filter((p) => p.res === id).length + 1;
        built.reader.id = `${id}#pas${n}`;
        passives.push(built.reader);
        readerIds.push(built.reader.id);
        mapping.push({ legacy: `stack.${rid}.buff[${bi}]`, model: `passives[${passives.length - 1}]`, id: built.reader.id, fields: [{ name: 'per/zone', transform: `${built.reader.per}/${built.reader.zone}` }] });
      });
    }
    resource.readers = readerIds;
    if (readerIds.length === 0) resource.noReaderWhy = NO_READER_TEMPLATE(countReadSites(def, rid));
    if (Object.keys(ui).length) resource.ui = ui;

    // legacy 留痕：形状 + 规则下标 + 迁移说明
    const notes = [`kind 判定：${cls.basis}`];
    if (surface === 'stack') notes.push('来自 DATA_STATES.stack（不是 res）');
    if (surface === 'res+stack') notes.push('res 与 stack 同键声明 → 合并为一条（同一运行时槽位 st.res[键]）');
    if (present(rstack && rstack.dur)) notes.push(`旧 stack.dur=${JSON.stringify(rstack.dur)}（模型无字段）`);
    if (present(rstack && rstack.decay)) notes.push(`旧 stack.decay=${JSON.stringify(rstack.decay)}（模型无字段）`);
    if (scope === 'target') notes.push(`scope=target；分桶=${bucketOf(cls.kind, scope)}`);
    if (present(view.max) && !maxKept) notes.push(`旧 max=${JSON.stringify(view.max)} 按 C1 丢弃`);
    if (view.internal === true) notes.push('旧 internal=true（不进满值/异常）');
    resource.legacy = {
      shape: sortedUnique([...Object.keys(rres || {}), ...Object.keys(rstack || {})]).join(','),
      ruleIndexes: sortedUnique([...w.gain, ...w.take, ...w.clear, ...w.set].map((x) => x.ruleIndex)),
      notes,
    };
    if (present(view.note)) resource.note = String(view.note);
    if (rstack && (present(rstack.dur) || present(rstack.decay))) {
      pushUnmapped('stack.duration', {
        at, dur: present(rstack.dur) ? rstack.dur : null, decay: present(rstack.decay) ? rstack.decay : null,
        reason: 'B1a ResourceDef 无 dur/decay 字段（层数时长与刷新/衰减语义）',
      });
    }

    resources.push(resource);
    resMeta.set(rid, { resource, kind: cls.kind, surface, writes: w, def: view, res: rres, stack: rstack });
    mapping.push({
      legacy: `${surface}.${rid}`, model: `resources[${resources.length - 1}]`, id,
      fields: fieldsOf(view, resource, { rid, surface, maxKept, scope, cls, ui }),
    });
  }

  // 1b) 窗口子集：时刻戳 + 单开窗 + 无 if + 单技能 ⇒ WindowDef
  for (const [rid, meta] of resMeta) {
    if (meta.kind !== 'form') continue;
    const plan = windowPlan(chr, rid, meta.def, meta.writes, isNum(meta.def.max));
    windows.push({ chr, rid, candidate: plan.candidate, ok: plan.ok, reasons: plan.reasons, plan: plan.plan });
    if (!plan.candidate) {
      meta.resource.legacy.notes.push('时刻戳（没有 `t + N` 开窗写点，按 form 保留，不是窗口候选）');
      continue;
    }
    if (!plan.ok) {
      pushUnmapped('window.rejected', { at: `${chr}.${rid}`, reasons: plan.reasons });
      continue;
    }
    const resource = meta.resource;
    resource.kind = 'window';
    resource.max = meta.def.max;
    resource.init = { mode: 'const', value: -99 };
    resource.open = plan.plan.open;
    resource.refresh = plan.plan.refresh;
    resource.close = plan.plan.close;
    resource.legacy.notes.push(`升 WindowDef：open=${JSON.stringify(plan.plan.open)} refresh=${plan.plan.refresh} close=expire；`
      + `关窗写点 rules[${plan.closeRules.join(',') || '无'}]（条件关窗未进 close.cond，B1c 补 DSL）`);
    meta.kind = 'window';
  }

  // 2) 来源 / 消耗 / 异常
  const sources = [];
  const consumers = [];
  const anomalies = [];
  const srcCounter = new Map();
  const useCounter = new Map();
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
    if (present(rule.anyChr)) {
      pushUnmapped('rule.anyChr', { at, ruleIndex: i, reason: 'anyChr（逐角色实例化）无模型字段；attribution 按 self/self 落' });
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
        amount: amountOf(value, `${at}.gain.${rid}`),
        per: perOf(rule),
        attribution: { by: 'self', scope: 'self' },
        why,
        legacyRule: i,
        note: `per 由 on 派生（${rule.on}→${perOf(rule)}）；phase ${rule.phase ? '直搬' : '按引擎缺省'}；attribution 按 self/self 落`,
      };
      if (present(when)) src.when = when;
      if (gate.length) src.gate = gate;
      if (present(rule.icd)) src.icd = rule.icd;
      if (present(rule.oncePerChr)) src.oncePerChr = !!rule.oncePerChr;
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

    // 2.2 take / clear → ConsumerDef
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
        attribution: { by: 'self', scope: 'self' }, why, legacyRule: i,
        note: '旧 take 语义 = min(当前, N)（引擎 `_steps` 先算 amt、再由 `_set` 夹 0）⇒ upTo',
      };
      if (mode === 'upTo') {
        // ConsumerDef.amount 只认 {mode,value}（B1a 的 C4），没有 unknownInput：
        // `axisVal(...)` 单独成值时按 expr 落（C14 仍要求该轴级输入已声明）。
        use.amount = amountOf(value, `${at}.take.${rid}`);
        if (use.amount.mode === 'unknown') use.amount = { mode: 'expr', value: String(value).trim() };
      }
      if (present(when)) use.when = when;
      if (gate.length) {
        // B1a 的 ConsumerDef **没有 gate 字段**（SourceDef 有）—— 条件不能静默丢：
        // 逐个登记未映射，并把门写进 note，供 B1c 补 schema。
        use.note += `；旧门未进模型（ConsumerDef 无 gate）：${gate.join(' && ')}`;
        pushUnmapped('consumer.gate', { at: `${at}.take.${rid}`, ruleIndex: i, gates: gate, reason: 'B1a ConsumerDef 无 gate 字段（SourceDef 有）' });
      }
      if (present(rule.icd)) {
        pushUnmapped('consumer.icd', { at: `${at}.take.${rid}`, ruleIndex: i, icd: rule.icd, reason: 'B1a ConsumerDef 无 icd 字段' });
      }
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
        attribution: { by: 'self', scope: 'self' }, why, legacyRule: i,
        note: '旧 clear：flag 写 false、数值写 0（引擎 `_steps`）',
      };
      if (present(when)) use.when = when;
      if (gate.length) {
        use.note += `；旧门未进模型（ConsumerDef 无 gate）：${gate.join(' && ')}`;
        pushUnmapped('consumer.gate', { at: `${at}.clear.${rid}`, ruleIndex: i, gates: gate, reason: 'B1a ConsumerDef 无 gate 字段（SourceDef 有）' });
      }
      consumers.push(use);
      ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'clear', entity: use.id });
      mapping.push({ legacy: `rules[${i}].clear.${rid}`, model: `consumers[${consumers.length - 1}]`, id: use.id, fields: [{ name: 'mode', transform: 'clear' }] });
    }

    // 2.3 set：窗口已消化的写点算 mapped；其余逐条未映射（模型无写原语）
    for (const [rid, value] of Object.entries(rule.set || {})) {
      const meta = resMeta.get(rid);
      if (meta.kind === 'window') {
        const field = typeof value === 'string' && OPEN_EXPR.test(value) ? 'open'
          : typeof value === 'string' && KEEP_EXPR.test(value) ? 'refresh' : 'close';
        ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'set', entity: `${chr}.${rid}#window.${field}` });
        mapping.push({
          legacy: `rules[${i}].set.${rid}`, model: `resources[window].${field}`, id: `${chr}.${rid}`,
          fields: [{ name: field, transform: JSON.stringify(value) }],
        });
        continue;
      }
      const flagNumeric = meta.kind === 'flag' && !(typeof value === 'boolean'
        || (typeof value === 'string' && value.trim() && !/^[\s\d.]+$/.test(value)));
      const clsName = flagNumeric ? 'flag.numericWrite'
        : meta.kind === 'flag' ? 'stateWrite.flag' : meta.kind === 'form' ? 'stateWrite.form' : 'stateWrite.numeric';
      pushUnmapped(clsName, {
        at: `${at}.set.${rid}`, ruleIndex: i, rid, value: clone(value),
        reason: flagNumeric
          ? 'F4：flag 只允许布尔写；该数值写被拒绝（引擎 `_set` 对 flag 走 `!!v`，改 true/false 即等价）'
          : '模型无写原语（SourceDef 是 +N、ConsumerDef 是 −N，都不是赋值）',
      });
      ruleOpIndex.push({ chr, rid, ruleIndex: i, op: 'set', entity: null });
      mapping.push({ legacy: `rules[${i}].set.${rid}`, model: '—（未映射）', id: null, fields: [{ name: 'stateWrite', transform: clsName }] });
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
        // 旧声明没写 gen/genWhy，但是来源聚合出 unknown：why 由来源派生（事实，不是编造原因）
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

    // 异常：一条未知来源一条 AnomalyDef（混合来源必须挂来源，不挂资源 —— §3.6）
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

  // 4) 轴级输入：按**包内实际读取**取子集（与 B1a C14 同一扫描器，杜绝 W14 死输入）
  const draft = { version: 1, chr, note: opts.note || 'B1b 只读迁移（dry-run）', axisInputs: [], resources, sources, consumers, passives, anomalies };
  const { calls, inputs } = collectAxisReads(draft);
  const usedKeys = sortedUnique([...calls.map((c) => c.key), ...inputs.map((i) => i.key)]);
  const axisDeclared = new Map();
  for (const f of asArray((legacy.axisFields || {})._axis && (legacy.axisFields || {})._axis.fields)) axisDeclared.set(f.key, f);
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

  // 5) 未映射：resCol / 非数值 targetScoped / 读者表达式
  if (resCol && resColHit.length === 0) {
    pushUnmapped('resCol.noResource', {
      at: `${chr}.DATA_AXIS_RES_COL`,
      reason: `资源列 "${resCol.label}" 找不到同名 res（本角色 ${Object.keys(resDefs).length} 条）`,
      col: clone(resCol),
    });
  }
  for (const [rid, meta] of resMeta) {
    if (meta.resource.scope === 'target' && bucketOf(meta.kind, 'target') === 'scopeOnly') {
      pushUnmapped('targetScoped.nonNumeric', {
        at: `${chr}.${rid}`, kind: meta.kind,
        reason: 'F3 只对数值资源分桶；引擎 `_set` 对这条也走 st.tres（按目标记账）—— B1c 需定夺',
      });
    }
    if (meta.resource.readers.length) continue;
    const n = countReadSites(def, rid);
    if (n > 0) pushUnmapped('reader.expression', { at: `${chr}.${rid}`, readSites: n });
  }

  const bundle = draft;
  return {
    bundle, mapping, unmapped, windows, ruleOpIndex, violations,
    counts: {
      resources: resources.length,
      resKeys: [...union.values()].filter((u) => u.res).length,
      stackKeys: [...union.values()].filter((u) => u.stack).length,
      sources: sources.length,
      consumers: consumers.length,
      passives: passives.length,
      anomalies: anomalies.length,
      axisInputs: axisInputs.length,
      windows: resources.filter((r) => r.kind === 'window').length,
      unmapped: unmapped.length,
      outOfScopeRules: [...opOutOfScope.values()].reduce((a, b) => a + b.count, 0),
    },
  };
}

// ────────────────────────────────────────────────────────────── 全量转换 + 对账

/**
 * 全量转换（逐角色独立包，避免跨角色引用把 REF 校验搅在一起）。
 * @returns {{characters, errors, summary, unmappedGroups}}
 */
export function convertAll(legacy, opts = {}) {
  const eventEnum = opts.eventEnum || deriveEventEnum(legacy).events;
  const zoneEnum = opts.zoneEnum || deriveZoneEnum(legacy).zones;
  const chars = Object.keys(legacy.states || {}).filter((k) => !k.startsWith('_')).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const characters = [];
  const errors = [];
  const unmappedSummary = new Map();
  const pushGroup = (code, entry) => {
    if (!unmappedSummary.has(code)) unmappedSummary.set(code, []);
    unmappedSummary.get(code).push(entry);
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
      const modelReport = validateModel(r.bundle, {
        eventEnum,
        zoneEnum,
        ...(opts.allowGenParamNa ? { allowGenParamNa: true } : {}),
      });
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

  // 全局面：条件术语废弃（一次，不按角色重复）、轴级输入被丢字段（一次）、
  // DATA_RES_GAIN / DATA_STATES_GENERIC（模型无对应实体）
  for (const [term, meta] of Object.entries(legacy.condTerms || {})) {
    if (meta && meta._deprecated) {
      pushGroup('condTerm.deprecated', { class: 'condTerm.deprecated', chr: null, at: `DATA_COND_TERMS.${term}`, reason: meta._deprecatedWhy || '已标 _deprecated' });
    }
  }
  for (const f of asArray((legacy.axisFields || {})._axis && (legacy.axisFields || {})._axis.fields)) {
    const dropped = ['label', 'opts', 'unit'].filter((k) => present(f[k]) && String(f[k]).trim());
    if (dropped.length) pushGroup('axisInput.extraFields', { class: 'axisInput.extraFields', chr: null, at: `DATA_AXIS_FIELDS._axis.${f.key}`, fields: dropped });
  }
  for (const [chr, gain] of Object.entries(legacy.resGain || {})) {
    if (chr === '_meta' || !isObj(gain)) continue;
    pushGroup('resGain.branch', {
      class: 'resGain.branch', chr, at: `DATA_RES_GAIN.${chr}`,
      reason: `normal/coop 两支缺 when 键（${asArray(gain.rules).map((x) => x.kind).join('/') || '—'}），整块不迁；window 触发也需 DSL`,
      resName: gain.resName, resKey: gain.resKey, rules: asArray(gain.rules).length,
    });
  }
  for (const b of asArray(legacy.statesGeneric)) {
    pushGroup('genericBlock', {
      class: 'genericBlock', chr: null, at: `DATA_STATES_GENERIC.${b.id}`,
      reason: '受益者条件包（whenSet）无模型字段；块内 stack/rules 需按受益者实例化',
      whenSet: b.whenSet || null, stacks: Object.keys(b.stack || {}), rules: asArray(b.rules).length,
    });
  }

  const violations = characters.flatMap((c) => (c.violations || []));
  const summary = summarize(characters, errors, legacy, eventEnum, zoneEnum, [...unmappedSummary.entries()]);
  summary.violations = violations.length;
  return {
    characters, errors, violations, summary,
    unmappedGroups: [...unmappedSummary.entries()].map(([code, entries]) => ({ code, n: entries.length, entries })),
  };
}

function summarize(characters, errors, legacy, eventEnum, zoneEnum, unmappedGroups) {
  const kindTally = new Map();
  const basisTally = new Map();
  const byClass = new Map();
  for (const g of unmappedGroups) byClass.set(g[0], g[1].length);
  let res = 0, src = 0, use = 0, pas = 0, anm = 0, win = 0, axis = 0, out = 0, resKeys = 0, stackKeys = 0;
  for (const c of characters) {
    if (!c.counts) continue;
    res += c.counts.resources; src += c.counts.sources; use += c.counts.consumers;
    pas += c.counts.passives; anm += c.counts.anomalies; win += c.counts.windows;
    axis += c.counts.axisInputs; out += c.counts.outOfScopeRules;
    resKeys += c.counts.resKeys; stackKeys += c.counts.stackKeys;
    if (c.na) continue;
    for (const r of c.bundle.resources) {
      kindTally.set(r.kind, (kindTally.get(r.kind) || 0) + 1);
      const basis = (r.legacy.notes.find((n) => n.startsWith('kind 判定：')) || '').replace('kind 判定：', '');
      basisTally.set(basis, (basisTally.get(basis) || 0) + 1);
    }
  }
  const legacyRes = Object.values(legacy.states || {}).reduce((n, s) => n + Object.keys(s.res || {}).length, 0);
  const legacyStack = Object.values(legacy.states || {}).reduce((n, s) => n + Object.keys(s.stack || {}).length, 0);
  const legacyStackBuffs = Object.values(legacy.states || {})
    .reduce((n, s) => n + Object.values(s.stack || {}).reduce((m, spec) => m + asArray(spec.buff).length, 0), 0);
  const legacyRules = Object.values(legacy.states || {}).reduce((n, s) => n + asArray(s.rules).length, 0);
  const byName = (a, b) => (a[0] < b[0] ? -1 : 1);
  return {
    characters: characters.length,
    naCharacters: characters.filter((c) => c.na).length,
    failedCharacters: characters.filter((c) => !c.ok).length,
    errors: errors.length,
    resources: res, resKeys, stackKeys, sources: src, consumers: use, passives: pas, anomalies: anm, windows: win, axisInputs: axis,
    outOfScopeOps: out,
    legacy: { res: legacyRes, stack: legacyStack, stackBuffs: legacyStackBuffs, rules: legacyRules },
    kinds: [...kindTally.entries()].sort(byName),
    kindBasis: [...basisTally.entries()].sort((a, b) => b[1] - a[1]),
    unmappedByClass: [...byClass.entries()].sort((a, b) => b[1] - a[1]),
    unmappedByNature: [...byClass.entries()].reduce((m, [code, n]) => {
      const nature = (UNMAPPED_CLASSES.find((c) => c.code === code) || {}).nature || 'unmapped';
      m[nature] = (m[nature] || 0) + n;
      return m;
    }, {}),
    unmappedTotal: [...byClass.values()].reduce((a, b) => a + b, 0),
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

  let gain = 0, take = 0, clear = 0, setOps = 0, setMapped = 0, windowWrites = 0;
  let modelSrc = 0, modelUse = 0, modelAnm = 0, modelWin = 0, modelPas = 0, unknownGain = 0;
  const perChr = [];
  for (const c of conversion.characters) {
    if (!c.bundle) { perChr.push({ chr: c.chr, ok: false, reason: '包未生成（硬错误）' }); continue; }
    modelSrc += c.bundle.sources.length;
    modelUse += c.bundle.consumers.length;
    modelAnm += c.bundle.anomalies.length;
    modelPas += c.bundle.passives.length;
    for (const r of c.bundle.resources) if (r.kind === 'window') modelWin++;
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
        if (op.entity) { setMapped++; windowWrites++; }
      }
    }
    // 逐角色：旧写点 → 模型实体（不重不漏）
    const problems = [];
    const ids = new Set();
    for (const list of [c.bundle.resources, c.bundle.sources, c.bundle.consumers, c.bundle.passives, c.bundle.anomalies]) {
      for (const e of list) {
        if (!e.id) problems.push({ reason: '模型实体没有 id', entity: e });
        else if (ids.has(e.id)) problems.push({ reason: `实体 id 重复：${e.id}` });
        else ids.add(e.id);
      }
    }
    for (const op of c.ruleOpIndex) {
      if (op.entity) {
        if (!ids.has(op.entity) && !String(op.entity).includes('#window.')) {
          problems.push({ reason: `旧写点指向不存在的实体：${op.op}:${op.rid}:${op.ruleIndex} → ${op.entity}` });
        }
      } else {
        const hit = c.unmapped.some((u) => u.ruleIndex === op.ruleIndex && typeof u.at === 'string' && u.at.endsWith(`set.${op.rid}`));
        if (!hit) problems.push({ reason: `旧写点没有归宿也没有未映射登记：set:${op.rid}:${op.ruleIndex}` });
      }
    }
    // 反向：每个来源/消耗/异常都必须有 legacyRule 指向真实规则
    for (const s of c.bundle.sources) {
      if (!Number.isInteger(s.legacyRule)) problems.push({ reason: `SourceDef 缺 legacyRule：${s.id}` });
    }
    for (const u of c.bundle.consumers) {
      if (!Number.isInteger(u.legacyRule)) problems.push({ reason: `ConsumerDef 缺 legacyRule：${u.id}` });
    }
    perChr.push({ chr: c.chr, ok: problems.length === 0, problems: problems.slice(0, 20) });
    mismatches += problems.length;
  }

  add('res 键 ↔ ResourceDef', conversion.summary.legacy.res, conversion.summary.resKeys);
  add('stack 键 ↔ ResourceDef{stack}', conversion.summary.legacy.stack, conversion.summary.stackKeys);
  add('gain ↔ SourceDef', gain, modelSrc);
  add('take+clear ↔ ConsumerDef', take + clear, modelUse);
  add('未知 gain ↔ AnomalyDef', unknownGain, modelAnm);

  // stack.buff：线性读者 ↔ PassiveDef，其余必须在 stack.buff.shape 里逐条登记（不重不漏）
  const unmappedStackBuff = conversion.unmappedGroups
    .filter((g) => g.code === 'stack.buff.shape')
    .reduce((n, g) => n + g.n, 0);
  add('stack.buff ↔ PassiveDef + 未映射', conversion.summary.legacy.stackBuffs, modelPas + unmappedStackBuff);

  // 窗口：每个 WindowDef 必须至少有一条 mapped 的开窗写点；每条 mapped 窗口写点必须指向 window 资源
  const windowIds = new Set();
  for (const c of conversion.characters) {
    if (!c.bundle) continue;
    for (const r of c.bundle.resources) if (r.kind === 'window') windowIds.add(r.id);
  }
  const windowSetOwners = new Set();
  for (const c of conversion.characters) {
    for (const op of c.ruleOpIndex) {
      if (op.op === 'set' && op.entity && String(op.entity).includes('#window.')) windowSetOwners.add(`${c.chr}.${op.rid}`);
    }
  }
  const windowsWithoutWrites = [...windowIds].filter((id) => !windowSetOwners.has(id));
  const writesWithoutWindow = [...windowSetOwners].filter((id) => !windowIds.has(id));
  const windowOk = windowsWithoutWrites.length === 0 && writesWithoutWindow.length === 0;
  if (!windowOk) mismatches += windowsWithoutWrites.length + writesWithoutWindow.length;
  checks.push({
    name: '窗口 ↔ 开窗写点', legacy: windowSetOwners.size, model: windowIds.size,
    diff: windowOk ? 0 : windowsWithoutWrites.length + writesWithoutWindow.length,
    ok: windowOk, windowsWithoutWrites, writesWithoutWindow,
  });

  checks.push({ name: '逐角色一一对应', legacy: conversion.characters.length, model: perChr.filter((x) => x.ok).length, diff: perChr.filter((x) => !x.ok).length, perChr });
  return {
    ok: mismatches === 0, mismatches, checks,
    totals: { gain, take, clear, setOps, setMapped, windowWrites, unknownGain, modelSrc, modelUse, modelAnm, modelWin, modelPas, unmappedStackBuff },
  };
}

// ────────────────────────────────────────────────────────────── dry-run（写 .jxai/tmp）

const OUT_DEFAULT = path.join('.jxai', 'tmp', 'resource-model-dryrun');

function guardOut(ws, outDir) {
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
  const conv = convertAll(legacy, { allowGenParamNa, eventEnum: eventEnum.events, zoneEnum: zoneEnum.zones, note });
  const rec = reconcile(conv);
  const outDir = guardOut(ws, out);

  // 逐角色包：先清掉上一次运行的残文件（例如已并入别的角色的旧包），避免「陈包冒充本次产物」
  const modelDir = path.join(outDir, 'model');
  fs.rmSync(modelDir, { recursive: true, force: true });
  for (const c of conv.characters) {
    if (c.bundle) writeJson(path.join(modelDir, `${c.chr}.json`), c.bundle);
  }

  writeJson(path.join(outDir, 'legacy-to-model.json'), {
    note: '旧声明 → 模型实体逐键映射（B1b dry-run）。fields[] 说明每个旧字段搬到了哪、怎么搬。',
    fieldMap: FIELD_MAP,
    characters: conv.characters.map((c) => ({ chr: c.chr, ok: c.ok, entries: c.mapping })),
  });

  writeJson(path.join(outDir, 'unmapped.json'), {
    note: '未映射/歧义/面外 逐条清单（nature=unmapped|ambiguous|out-of-scope；class 语义见 classes）。',
    byNature: conv.summary.unmappedByNature,
    classes: UNMAPPED_CLASSES,
    groups: conv.unmappedGroups.map((g) => ({
      ...g,
      nature: (UNMAPPED_CLASSES.find((c) => c.code === g.code) || {}).nature || 'unmapped',
    })),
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
    note: 'coverage = 模型实体数 / 旧声明数；set 只有升 WindowDef 的子集算映射（模型无写原语）。',
  });

  writeJson(path.join(outDir, 'reconcile.json'), rec);

  const allWindows = conv.characters.flatMap((c) => c.windows || []);
  writeJson(path.join(outDir, 'windows.json'), {
    note: '时刻戳资源 → WindowDef 判定：只有「有 t+N 开窗写点」的才是候选；候选被拒的原因逐条给出，不猜 refresh/cond。',
    candidates: allWindows.filter((w) => w.candidate),
    nonCandidates: allWindows.filter((w) => !w.candidate).length,
    characters: conv.characters.filter((c) => (c.windows || []).some((w) => w.candidate)).map((c) => ({ chr: c.chr, windows: c.windows.filter((w) => w.candidate) })),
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
    eventEnum,
    zoneEnum,
    axisCoverage,
    counts: conv.summary,
    errors: conv.errors,
    violations: conv.violations,
    warnings: conv.characters.filter((c) => c.model).flatMap((c) => c.model.warnings.map((w) => ({ chr: c.chr, ...w }))),
    reconcile: { ok: rec.ok, mismatches: rec.mismatches, checks: rec.checks.map(({ perChr, ...rest }) => rest), totals: rec.totals },
    failed: conv.errors.length > 0 || conv.violations.length > 0 || !rec.ok,
  };
  writeJson(path.join(outDir, 'summary.json'), summary);
  fs.writeFileSync(path.join(outDir, 'README.md'), [
    '# 资源统一模型 · B1b dry-run 产物',
    '',
    '> 由 `node _scripts/resource-model-adapter.mjs --dry-run` 生成；**只读迁移**，不写 `data/`、不改引擎。',
    '',
    '| 文件 | 内容 |',
    '|---|---|',
    '| `summary.json` | 总量、六项冻结口径、事件/乘区词表、errors/violations、对账汇总 |',
    '| `legacy-to-model.json` | 旧→新**逐键映射**（每个旧字段搬到哪、怎么搬） |',
    '| `unmapped.json` | 未映射/歧义**逐条清单**（按 class 分组，class 语义见表内 `classes`） |',
    '| `kinds.json` | 按 `kind` 统计 + kind 判定依据计数 |',
    '| `coverage.json` | **每角色覆盖率**（res/stack/gain/take/clear/set 六列） |',
    '| `reconcile.json` | legacy ↔ model **双向对账**（逐项 diff 必须 0） |',
    '| `windows.json` | 时刻戳 → WindowDef 判定（候选/非候选、拒绝原因） |',
    '| `enums.json` | 24 种事件枚举、32 个乘区词表（含来源与统计） |',
    '| `model/<角色>.json` | 逐角色模型包（已过 B1a `validateModel`） |',
    '',
    `生成时间：${summary.generatedAt}；角色 ${summary.counts.characters}（N/A ${summary.counts.naCharacters}）；` +
      `errors=${summary.errors.length}；violations=${summary.violations.length}；对账 ok=${summary.reconcile.ok}。`,
    '',
  ].join('\n'), 'utf8');
  return summary;
}

// ────────────────────────────────────────────────────────────── 自检

/** 资源模型面之外的原语（B1b 不迁，逐 op 汇总进未映射）。 */
const OUT_OF_FACE_OPS = ['add', 'use', 'buff', 'emit', 'append', 'target', 'targets', 'log', 'logEff', 'write', 'tick',
  'stamp', 'seqPush', 'seqClear', 'heal', 'burst', 'settleMod', 'settle', 'settleAfter', 'dmgMult', 'field', 'say', 'iec', 'mainLog'];

const FIXTURE_AXIS = {
  _axis: {
    fields: [
      { key: 'mxGain', label: '每击获取', type: 'number', def: 0, min: 0, max: 10, note: '原文未给的单次量' },
      { key: 'mxUse', label: '本次消耗', type: 'number', def: 0, min: 0, max: 10, note: '手填消耗量' },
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
        },
        stack: {
          层数: {
            label: '灼热层数', max: 3, dur: 6, decay: 'refresh',
            buff: [{ id: 'mx_stack_elem', name: '每层 +10% 冷凝', zone: 'elem', per: 0.1 }],
          },
        },
        initFromAxis: { 余烬: 'ember' },
        rules: [
          { on: 'hit', phase: 'pre', when: { skill: 'e11' }, gain: { 余烬: 20 }, why: '原文：技能命中获得 20 点' },
          { on: 'hit', phase: 'pre', when: { skill: 'z11' }, take: { 余烬: 'all' }, why: '原文：重击消耗全部' },
          { on: 'hit', phase: 'pre', when: { skill: 'z21' }, take: { 余烬: 30 }, why: '原文：消耗 30 点' },
          { on: 'hit', phase: 'after', when: { skill: 'a11' }, gain: { 余烬: "axisVal('mxGain')" }, why: '原文未给单次量' },
          { on: 'hit', phase: 'after', when: { skill: 'q11' }, set: { 标记: true }, why: '置位' },
          { on: 'hit', phase: 'after', when: { skill: 'q12' }, set: { 标记: false }, why: '清位' },
          { on: 'hit', phase: 'pre', when: { skill: 'e21' }, set: { 灼窗: 't + 15' }, why: '开窗 15 秒' },
          { on: 'hit', phase: 'after', when: { skill: 'e22' }, set: { 灼窗: -1 }, why: '提前关窗' },
          { on: 'hit', phase: 'after', when: { skill: 'a12' }, gain: { 层数: 1 }, why: '叠一层' },
        ],
      },
    },
    statesGeneric: [],
    axisFields: structuredClone(FIXTURE_AXIS),
    axisResCol: {},
    resGain: {},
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
    name: '合法转换：资源/来源/消耗/flag/窗口/线性读者 全齐，且过 validateModel',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const v = validateModel(r.bundle, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const ember = r.bundle.resources.find((x) => x.key === '余烬');
      const ok = v.ok
        && r.bundle.resources.length === 4
        && r.bundle.sources.length === 3
        && r.bundle.consumers.length === 2
        && r.bundle.anomalies.length === 1
        && r.bundle.passives.length === 1
        && win.kind === 'window' && win.open.at === 'hit:e21' && win.open.dur === 15 && win.refresh === 'reset'
        && ember.max.mode === 'const' && ember.init.mode === 'full';
      return { ok, detail: v.ok ? JSON.stringify(r.counts) : JSON.stringify(v.errors) };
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
    name: '歧义（窗口）：候选带 if → 拒绝升窗、进 window.rejected（不猜 close.cond）',
    run: () => {
      const fx = fixture();
      fx.states.甲.rules[6].if = 'chain >= 2';
      const r = convertCharacter('甲', fx, fopts());
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const rej = r.unmapped.filter((u) => u.class === 'window.rejected');
      return { ok: win.kind === 'form' && rej.length === 1 && /带 if/.test(rej[0].reasons.join()), detail: JSON.stringify({ kind: win.kind, rej: rej[0] }) };
    },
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
    name: 'target 分桶：targetScoped 数值资源 → scope=target + perTarget；窗口不分桶且报差异',
    run: () => {
      const fx = fixture();
      fx.states.甲.res.余烬.targetScoped = true;
      const r = convertCharacter('甲', fx, fopts());
      const ember = r.bundle.resources.find((x) => x.key === '余烬');
      const win = r.bundle.resources.find((x) => x.key === '灼窗');
      const diff = r.unmapped.filter((u) => u.class === 'targetScoped.nonNumeric').map((u) => u.at);
      const ok = ember.scope === 'target' && bucketOf(ember.kind, ember.scope) === 'perTarget'
        && win.scope === 'target' && bucketOf(win.kind, win.scope) === 'scopeOnly'
        && diff.some((x) => x.endsWith('灼窗'));
      return { ok, detail: JSON.stringify({ bucket: bucketOf(ember.kind, ember.scope), diff }) };
    },
  },
  {
    name: 'flag 数值写拒绝：gain 到 flag → ADAPTER.FLAG_NUMERIC_WRITE',
    run: () => expectThrow(() => convertCharacter('甲', fixtureWithStates(statesWith({ 标记: { label: '标记', flag: true, init: false } }, [{ on: 'hit', phase: 'pre', gain: { 标记: 1 }, why: 'x' }])), fopts()), ADAPTER_CODES.FLAG_NUMERIC_WRITE),
  },
  {
    name: 'flag 数值写拒绝：set:1 → 记 ADAPTER.FLAG_NUMERIC_WRITE（F4 拒绝该写，包仍产出）',
    run: () => {
      const r = convertCharacter('甲', fixtureWithStates(statesWith({ 标记: { label: '标记', flag: true, init: false } },
        [{ on: 'hit', phase: 'pre', set: { 标记: 1 }, why: 'x' }])), fopts());
      const v = validateModel(r.bundle, fopts());
      const flagUnmapped = r.unmapped.filter((u) => u.class === 'flag.numericWrite');
      return {
        ok: v.ok && r.violations.length === 1 && r.violations[0].code === ADAPTER_CODES.FLAG_NUMERIC_WRITE
          && flagUnmapped.length === 1 && r.ruleOpIndex.every((x) => x.op !== 'set' || x.entity === null),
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
    name: '轴级输入：只取包内实际读取的键（不产生 W14 死输入）',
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
    name: 'stack 面：stack 资源转 ResourceDef{stack}，dur/decay 进未映射，线性 buff → PassiveDef',
    run: () => {
      const r = convertCharacter('甲', fixture(), fopts());
      const stackRes = r.bundle.resources.find((x) => x.key === '层数');
      const pas = r.bundle.passives[0];
      const durLost = stackRes.legacy.notes.some((n) => n.includes('stack.dur'));
      const v = validateModel(r.bundle, fopts());
      return {
        ok: v.ok && stackRes.kind === 'stack' && pas.kind === 'linear' && pas.per === 0.1
          && pas.zone === 'elem' && durLost && stackRes.readers[0] === pas.id,
        detail: JSON.stringify(v.errors),
      };
    },
  },
  {
    name: '双向对账：fixture 的旧写点与模型实体一一对应（不重不漏）',
    run: () => {
      const conv = convertAll(fixture(), fopts());
      const rec = reconcile(conv);
      const byName = Object.fromEntries(rec.checks.map((c) => [c.name, c]));
      const ok = rec.ok
        && byName['gain ↔ SourceDef'].diff === 0
        && byName['take+clear ↔ ConsumerDef'].diff === 0
        && byName['逐角色一一对应'].diff === 0
        && rec.totals.windowWrites === 2;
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
        version: 1, axisInputs: [],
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
  return `角色 ${c.characters}（失败 ${c.failedCharacters}）resources=${c.resources} sources=${c.sources} consumers=${c.consumers} `
    + `passives=${c.passives} anomalies=${c.anomalies} windows=${c.windows} axisInputs=${c.axisInputs} `
    + `kinds=${c.kinds.map(([k, n]) => `${k}:${n}`).join('/')} unmapped=${c.unmappedTotal} errors=${c.errors} violations=${c.violations || 0}`;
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