#!/usr/bin/env node
/**
 * resource-model-schema.mjs — 统一资源机制模型的静态契约（B1a 起，B1c 升 v2）
 *
 * 依据：`_work/resource-mechanics-unified-master-2026-12-11.md` §3.2 / §3.2b / §3.3–§3.6 / §3.15 / §3.17、
 *       `_work/dmg-res-model-b1b.md` §6（B1c 必修缺口 1~9）。
 * 性质：**只做校验，不产出、不改写任何生产数据**；schema 通过后再由适配器迁移声明。
 *
 * 模型形状（一个「模型包」= 一个角色的声明集合；通用套装块另立 `scope:"generic"` 包）：
 *
 *   {
 *     version: 2,
 *     scope: 'character' | 'generic',        // v2：通用块（旧 DATA_STATES_GENERIC）自成一包
 *     whenSet: 'nybs', instantiate: 'perWearer',   // 仅 scope:'generic'
 *     axisInputs:  [ AxisInputDef ],         // ↔ 现库 DATA_AXIS_FIELDS._axis.fields
 *     resources:   [ ResourceDef ],           // 含 kind:'window'（时刻窗）/ 'form'（时刻戳）/ 'stack'（层数）
 *     stateWrites: [ StateWriteDef ],        // v2：set/add/take/clear 写原语（旧 rules[].set 的唯一归宿）
 *     sources:     [ SourceDef ],             // 生成来源（确定性只在这里）
 *     consumers:   [ ConsumerDef ],           // 消耗方（W-01：只记账，不 gate 技能）；v2 起带 gate/icd
 *     passives:    [ PassiveDef ],            // 阈值 / 线性 / 条件型读者（v2：linear 可挂只对部分技能/类型/角色生效）
 *     anomalies:   [ AnomalyDef ],            // 异常派生视图的声明（不产伤害）
 *     manualFields:[ ManualFieldDef ],        // v2：无资源对象的手填列（旧 DATA_AXIS_RES_COL 对不上 res 时）
 *     resGain:     ResGainDef                 // v2：旧 DATA_RES_GAIN（normal/coop 两支 + 窗口规则）
 *   }
 *
 * 硬规则（errors，`HARD_RULES`）：任一条命中即 `ok:false`。
 *   SCHEMA  形状 / 必填字段 / 未知键 / id 命名
 *   REF     跨实体引用必须可解析（res / source / readers；表达式里的 res.<key> 也要能解析）
 *   C1      kind 必填且与 max 自洽；无 max 不得 init:"full"（INV-18）
 *   C2      determinism.gen 与「来源里有没有未知档」双向一致
 *   C4      ConsumerDef 必须有 mode；fixed/upTo 必须有 amount
 *   C8      flag 不得被数值写（无 SourceDef；消耗只允许 clear；v2 起写原语只允许 set/clear）
 *   C9      skillPool 资源必须是数值资源 + 有 label + 有 max
 *   C13     gen ∈ known|unknown，且 unknown 必须带非空 why（旧字段 genWhy）
 *   C14     axisVal('<key>') 与 amount.unknownInput 必须有同名 axisInputs 声明
 *   C15     init 表达式不得引用资源（res.<key>）—— 建场时 res 为空，跨资源读恒 0
 *   C16     WindowDef 必须写 opens[]/close；init 是负数哨兵；非窗口不得有窗口字段
 *   C17     StateWriteDef：op ∈ set|add|take|clear；写值类型必须与目标 kind 自洽（flag 布尔 / 数值）
 *   C19     kind 附属结构：stack{dur,decay} 只给 stack；form{role} 只给 form
 *   C20     PassiveDef 扩展：linear 必有 per 且无 value；conditional 必有 value 且无 per/threshold
 *   C21     anyChr 归属双向：anyChr:true ⇔ attribution.by="anyChr"
 *   C22     通用包：scope="generic" 必须写 whenSet + instantiate；角色包不得写
 *   C23     ResGainDef：res 必须指向本包数值资源；分支 kind 唯一；cap/dur/icd 数值自洽
 *   C24     ManualFieldDef：id 必须是「<角色>.resCol」，且 label 不得与已有资源同名（防双入口）
 *   C25     WindowDef：opens[] 非空、每条 dur>0/refresh 合法；refresh 缺省取资源级；
 *           窗口至少有一条 role="open"/"refresh" 的开窗写点（保留式续期写法也算开窗写原语）
 *
 * 告警（warnings，不判红）：C7 死资源、W14 死输入、W_UI_ENTRY 多主入口、W_SIG 指纹缺 resVintage、
 *   W_WINDOW_MAX 窗口哨兵上限过小。
 *
 * 用法：
 *   node _scripts/resource-model-schema.mjs --selftest [--json]
 *   node _scripts/resource-model-schema.mjs --file <模型.json> [--json]
 *   退出码：0 = 合法；1 = 有硬错误；2 = 用法/读文件失败。
 *
 * 导入（迁移适配器 / 引擎侧 A2）：
 *   import { validateModel, SAMPLE_MODEL } from './resource-model-schema.mjs';
 *   const r = validateModel(bundle);   // { ok, errors:[{code,path,message}], warnings, counts, codes }
 *
 * 口径提醒：
 *   · `SAMPLE_MODEL` 是**校验器自证用的示例**（取自 pilot 四人形状 + v2 新结构），不得接入生产引擎。
 *   · 散文类字段（why / note / hint / label / noReaderWhy / legacy.notes）**不做** axisVal 扫描：
 *     原文摘录里写 `axisVal('<key>')` 是文档占位，不是读取点（pilot schema-check 同口径）。
 *   · 事件名 `on` 与乘区 `zone` 的枚举属于引擎/数据侧真值，这里只查类型与（可选的）显式枚举：
 *     适配器调 `validateModel(bundle, { eventEnum, zoneEnum })` 传入生产枚举即可升级为硬校验。
 */
import fs from 'node:fs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

// ────────────────────────────────────────────────────────────── 枚举与常量

export const SCHEMA_VERSION = 2;

/** 数值资源：必须声明 max，默认满值只能走 init.mode="full"。 */
const NUMERIC_KINDS = ['energy', 'stack', 'count'];
/** 非数值资源：不得声明 max（C1）。 */
const PLAIN_KINDS = ['flag', 'form', 'internal'];
export const KINDS = [...NUMERIC_KINDS, ...PLAIN_KINDS, 'window'];

/** C13：gen 只取这两档；param/na 是 §3.15 括号里的扩展档，需显式开启（见 opts.allowGenParamNa）。 */
export const GEN = ['known', 'unknown'];
export const GEN_EXT = ['param', 'na'];
export const SCOPES = ['self', 'team', 'target'];
export const INIT_MODES = ['full', 'zero', 'const', 'expr', 'keep'];
export const MAX_MODES = ['const', 'expr'];
export const PHASES = ['pre', 'before', 'beforeHit', 'after', 'afterEffects', 'settle'];
export const PERS = ['action', 'hit', 'segment', 'tick', 'stack'];
export const AMOUNT_MODES = ['const', 'expr', 'unknown', 'param'];
/** v2：`anyChr` = 「队伍中任意角色触发」（旧 rules[].anyChr），收益仍记给资源持有者。 */
export const ATTRIBUTION_BY = ['self', 'caster', 'owner', 'evChr', 'consumeBy', 'anyChr'];
export const ATTRIBUTION_SCOPE = ['self', 'team'];
export const CONSUMER_MODES = ['fixed', 'all', 'upTo', 'clear'];
export const CONSUMER_AMOUNT_MODES = ['const', 'expr', 'unknown'];
/** v2：linear = 每点/每层；conditional = 条件成立时给固定值（旧 stack.buff 的 value 形）。 */
export const PASSIVE_KINDS = ['threshold', 'linear', 'conditional'];
export const COMPARATORS = ['>=', '>'];
export const ANOMALY_KINDS = ['genUnknown', 'paramMissing', 'branchAmbiguous'];
export const RESOLVE_BY = ['consume', 'param', 'branch', 'passive'];
export const REFRESH_MODES = ['reset', 'keep'];
export const CLOSE_WHENS = ['expire', 'cond'];
export const BLOCKING_KEYS = ['knownEnough', 'allConsume', 'thresholdReached'];
export const DEFAULT_SIG_KEYS = ['skill', 'known', 'actual', 'cap', 'ambiguous', 'param', 'resVintage'];
/** v2 新枚举（逐条对应 B1c 缺口）。 */
export const STATE_WRITE_OPS = ['set', 'add', 'take', 'clear'];
/** 写点相对窗口/时刻戳资源的角色：开窗 / 续期 / 关窗 / 纯时刻记录。 */
export const STATE_WRITE_ROLES = ['open', 'refresh', 'close', 'stamp'];
export const DECAYS = ['refresh', 'layer', 'none', 'tick'];
/** 时刻戳资源的语义角色：窗口（可升 WindowDef）/ 冷却（下次可用）/ 记录型时间戳 / 条件态。 */
export const FORM_ROLES = ['window', 'icd', 'stamp', 'cond'];
/** 旧 stack.buff 的 scope 口径（登场/后台）—— 与 reader 的受益者 scope 是两件事。 */
export const PRESENCES = ['onfield', 'backstage', 'any'];
/** 通用块实例化口径：perWearer = 穿戴者各一份 st；owner = 归块主自己一份。 */
export const INSTANTIATES = ['perWearer', 'owner'];
export const RES_GAIN_BRANCHES = ['normal', 'coop'];
export const MANUAL_FIELD_KINDS = ['gate', 'layers'];
export const BUNDLE_SCOPES = ['character', 'generic'];

/** 散文/原文摘录字段：不参与 axisVal 扫描（见文件头「口径提醒」）。 */
const PROSE_KEYS = new Set(['why', 'note', 'hint', 'label', 'noReaderWhy', 'notes', 'shape']);

/** 硬规则表：导出给测试做「每条规则都有牙」的元检查，也给报告直接引用。 */
export const HARD_RULES = [
  { code: 'SCHEMA', title: '形状 / 必填字段 / 未知键 / id 命名', doc: '§3.2–§3.6' },
  { code: 'REF', title: '跨实体与表达式引用必须可解析', doc: '§3.3–§3.6' },
  { code: 'C1', title: 'kind 与 max 自洽；无 max 不得 init:"full"', doc: '§3.15 C1 · INV-18' },
  { code: 'C2', title: 'determinism.gen 与来源未知档双向一致', doc: '§3.15 C2' },
  { code: 'C4', title: 'ConsumerDef 必须有 mode；fixed/upTo 必须有 amount', doc: '§3.15 C4' },
  { code: 'C8', title: 'flag 不得被数值写（无来源；消耗只允许 clear；写原语只 set/clear）', doc: '§3.15 C8 · INV-10' },
  { code: 'C9', title: 'skillPool 资源必须数值 + 有 label + 有 max', doc: '§3.15 C9' },
  { code: 'C13', title: 'gen ∈ known|unknown 且 unknown 必须带非空 why（旧 genWhy）', doc: '§3.15 C13 · pilot schema S5' },
  { code: 'C14', title: "axisVal('<key>') / unknownInput 必须有同名 axisInputs 声明", doc: '§3.15 C14 · pilot schema S5' },
  { code: 'C15', title: 'init 表达式不得引用资源（res.<key>）', doc: '§3.15 C15 · §3.16 K2' },
  { code: 'C16', title: 'WindowDef 必填 opens[](非空，或 open.fromInit:true)/close；init 负哨兵（fromInit 走带哨兵的表达式）；非窗口不得有窗口字段', doc: '§3.2b · B1c 缺口 9 · B1d' },
  { code: 'C17', title: 'StateWriteDef 原语与值类型自洽（flag 布尔 / 数值），clear 不带值', doc: 'B1c 缺口 1 · §3.15 C8' },
  { code: 'C19', title: 'kind 附属结构：stack{dur,decay} 只给 stack，form{role} 只给 form', doc: 'B1c 缺口 4' },
  { code: 'C20', title: 'PassiveDef 扩展：linear 有 per 无 value；conditional 有 value 无 per/threshold', doc: 'B1c 缺口 5' },
  { code: 'C21', title: 'anyChr 归属双向：anyChr:true ⇔ attribution.by="anyChr"', doc: 'B1c 缺口 8' },
  { code: 'C22', title: '通用包 scope:"generic" 必写 whenSet + instantiate，角色包不得写', doc: 'B1c 缺口 7' },
  { code: 'C23', title: 'ResGainDef：res 指向本包数值资源、分支 kind 唯一、cap/dur/icd 自洽', doc: 'B1c 缺口 6' },
  { code: 'C24', title: 'ManualFieldDef：id=<角色>.resCol，label 不得与资源同名', doc: 'B1c 缺口 12' },
  { code: 'C25', title: 'WindowDef opens[] 每条 dur>0（正数或表达式，表达式里的 res/axisVal 必须可解析）/ refresh 合法', doc: 'B1c 缺口 9 · B1d' },
  { code: 'C26', title: 'WindowDef open.fromEngine：hook 标识符 + source{file,line} + writes 含本资源键 + notModeled 词表；禁写桶宽/排程字段；与 fromInit/opens[] 互斥', doc: 'B1e · 引擎内联开窗的 typed 桥接' },
];

/** 告警表：只提示，不判红。 */
export const WARN_RULES = [
  { code: 'C7', title: '无 UI 入口、无来源、无读者的「死资源」', doc: '§3.15 C7 · I1' },
  { code: 'W14', title: '声明了但全模型没有读的轴级输入（死输入）', doc: '§4.3' },
  { code: 'W_UI_ENTRY', title: '一条资源写了多个主入口', doc: '§3.2 ui' },
  { code: 'W_SIG', title: '异常指纹缺 resVintage', doc: '§3.12' },
  { code: 'W_WINDOW_MAX', title: '窗口哨兵上限过小（会把开窗时刻夹掉）', doc: '§3.2b' },
  { code: 'W_WINDOW_CLOSE_GATE_ONLY', title: 'close.cond 只读本资源自身且不含时刻判据（那是「窗还在」的门，不是提前关窗的触发）', doc: 'B1e · B2 边界' },
];

const AXIS_CALL = /axisVal\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)/g;
/** B5a：表达式里的近似项读取（approxV('<id>', …) / approx('<id>')）—— 与 axisVal 一样属于「外参」。 */
const APPROX_CALL = /(?:approxV|approx)\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g;
// 表达式里的资源引用（res.<键>）：键允许中文/下划线/数字，遇空格与运算符即止。
const RES_REF = /(?<![\w$])res\s*\.\s*([^\s.()[\]{},;:+\-*/%<>=!&|?'"]+)/gu;
// init 里出现任何 res.<key> / res['x'] 都算跨资源读（C15）。
const INIT_RES_HINT = /(?<![\w$])res\s*[.[]/;
/**
 * B1d：`open.fromInit` 的窗口 init 表达式必须自带**负数哨兵分支**（`… ? axisVal('x') + 24 : -1`），
 * 否则「未开窗」没有可判状态（进场默认 0 = t=0 就在窗内）。
 * 只认分支/参数位置上的负数字面量：`x - 1` 这类减法不算（前一个非空白字符必须是 `:`、`,`、`(` 或行首）。
 */
export const NEG_SENTINEL = /(?:^|[:,(])\s*-\s*\d/;
/** B1d：窗口「从未开窗」的模型侧哨兵（legacy `init:0` 在模型层归一成它，生产数据不改）。 */
export const NEVER_OPEN_SENTINEL = -99;

/**
 * B1e：`open.fromEngine` 的「引擎内联行为」词表 —— 只准点名，不准猜。
 *
 * 背景：有的窗口在数据层**没有**开窗写点，开窗发生在引擎的具名钩子（closure/函数）里，
 * 而且那个钩子同时做了模型面没有的几件事（固定秒桶、往同一遍遍历插回运行时行、世代票…）。
 * 模型层只能**如实登记**「开窗点 = 这个 hook 的这一行」，并把不建模的部分逐项点名；
 * 谁把桶宽/间隔/下次时刻写成字段，谁就是在把「猜」伪装成「已核事实」（C26 判红）。
 */
export const ENGINE_OPEN_NOT_MODELED = {
  bucket: '固定秒桶：同一时间桶只开/刷一次（桶宽与比较口径属引擎，模型不猜）',
  schedule: '首次消费排程：hook 会往同一遍遍历插回运行时行（模型无运行时排程原语）',
  generation: '排程世代票：作废旧排程靠世代号，属引擎状态机',
  expiry: '到期清理：到点清层/清窗由 hook 处理',
  emitRow: '自伤行排除：hook 生成的派生命中所产行不回灌窗',
};
export const ENGINE_OPEN_NOT_MODELED_TOKENS = Object.keys(ENGINE_OPEN_NOT_MODELED);
/** B1e：`open.fromEngine` 里**禁止**出现的「猜」字段（写了就等于声称模型知道桶宽/排程）。 */
export const ENGINE_OPEN_FORBIDDEN = ['bucket', 'interval', 'armWindow', 'period', 'dur', 'next', 'schedule', 'firstTick'];

/**
 * B1e：`close.cond` 是不是「只读本资源自身、又没有时刻判据」的**纯存在门**。
 * 是 ⇒ 它连「到期」都不是，只是「窗还在」；真正的关窗触发在 `StateWriteDef.role="close"` 的 on/when 上。
 * 判据只此一份：schema 的 `W_WINDOW_CLOSE_GATE_ONLY` 与 compile 的读数都调它。
 */
export function isCloseGateOnly(cond, key) {
  if (typeof cond !== 'string' || !cond.trim() || !key) return false;
  if (/(^|[^\w.])t\s*(<=|>=|<|>)/.test(cond)) return false;
  const refs = scanResourceRefs(cond);
  return refs.length > 0 && refs.every((k) => k === key);
}

// ────────────────────────────────────────────────────────────── 小工具

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const present = (v) => v !== undefined && v !== null;

function typeName(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function deepFreeze(v) {
  if (v && typeof v === 'object') {
    for (const c of Object.values(v)) deepFreeze(c);
    Object.freeze(v);
  }
  return v;
}

function sameSet(a, b) {
  const x = [...new Set(a)].sort();
  const y = [...new Set(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

// ────────────────────────────────────────────────────────────── 采集器

function newCtx(options) {
  const opts = {
    allowUnknownFields: false,
    allowGenParamNa: false,
    eventEnum: null,
    zoneEnum: null,
    ...options,
  };
  const errors = [];
  const warnings = [];
  const stats = {
    resources: 0, windows: 0, forms: 0, stacks: 0, sources: 0, consumers: 0, passives: 0,
    anomalies: 0, axisInputs: 0, stateWrites: 0, manualFields: 0, resGain: 0, generic: 0,
  };
  return {
    opts,
    errors,
    warnings,
    stats,
    err(code, at, message) { errors.push({ code, path: at || '', message }); },
    warn(code, at, message) { warnings.push({ code, path: at || '', message }); },
  };
}

// ────────────────────────────────────────────────────────────── 字段级小工具
// 共同约定：出错返回「空值」（''/undefined/[]/null），让调用方继续走完其余字段，
// 一次校验把所有问题都点出来，而不是修一个报一个。

function unknownKeys(ctx, obj, at, allowed, code = 'SCHEMA') {
  if (ctx.opts.allowUnknownFields || !isObj(obj)) return;
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) {
      ctx.err(code, at ? `${at}.${k}` : k,
        `未知字段 "${k}"（可用：${allowed.join(' / ')}）—— 拼错不会报错、只会静默不生效`);
    }
  }
}

function stringField(ctx, holder, key, at, { code = 'SCHEMA', optional = false, allowEmpty = false } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（必填字符串）`);
    return '';
  }
  if (typeof v !== 'string') { ctx.err(code, p, `${key} 必须是字符串（当前 ${typeName(v)}）`); return ''; }
  if (!allowEmpty && !v.trim()) { ctx.err(code, p, `${key} 不能为空`); return ''; }
  return v;
}

function enumField(ctx, holder, key, at, list, { code = 'SCHEMA', optional = false } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（可用：${list.join(' / ')}）`);
    return '';
  }
  if (!list.includes(v)) {
    ctx.err(code, p, `${key}=${JSON.stringify(v)} 不在 ${list.join(' / ')} 里`);
    return '';
  }
  return v;
}

function boolField(ctx, holder, key, at, { code = 'SCHEMA', optional = false } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（必填 true/false）`);
    return undefined;
  }
  if (typeof v !== 'boolean') { ctx.err(code, p, `${key} 必须是布尔（当前 ${typeName(v)}）—— 写字符串会被当真值，语义含混`); return undefined; }
  return v;
}

function numberField(ctx, holder, key, at, { code = 'SCHEMA', optional = false, min = null, integer = false, positive = false } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（必填数字）`);
    return NaN;
  }
  if (!isNum(v)) { ctx.err(code, p, `${key} 必须是有限数（当前 ${typeName(v)}：${JSON.stringify(v)}）`); return NaN; }
  if (integer && !Number.isInteger(v)) { ctx.err(code, p, `${key} 必须是整数（当前 ${v}）`); return NaN; }
  if (positive && !(v > 0)) { ctx.err(code, p, `${key} 必须大于 0（当前 ${v}）`); return NaN; }
  if (min !== null && v < min) { ctx.err(code, p, `${key} 不能小于 ${min}（当前 ${v}）`); return NaN; }
  return v;
}

function objectField(ctx, holder, key, at, { code = 'SCHEMA', optional = false, allowed = null } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（必填对象）`);
    return null;
  }
  if (!isObj(v)) { ctx.err(code, p, `${key} 必须是对象（当前 ${typeName(v)}）`); return null; }
  if (allowed) unknownKeys(ctx, v, p, allowed, code);
  return v;
}

function arrayField(ctx, holder, key, at, { code = 'SCHEMA', optional = false } = {}) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) {
    if (!optional) ctx.err(code, p, `缺 ${key}（必填数组）`);
    return [];
  }
  if (!Array.isArray(v)) { ctx.err(code, p, `${key} 必须是数组（当前 ${typeName(v)}）`); return []; }
  return v;
}

// ────────────────────────────────────────────────────────────── 表达式扫描

/** 收集 axisVal('<key>') 读取点与 amount.unknownInput 声明点（跳过散文字段）。 */
export function collectAxisReads(doc) {
  const calls = [];
  const inputs = [];
  const walk = (v, at) => {
    if (typeof v === 'string') {
      for (const m of v.matchAll(AXIS_CALL)) calls.push({ key: m[1], at: at || '(root)' });
      return;
    }
    if (Array.isArray(v)) { v.forEach((c, i) => walk(c, `${at}[${i}]`)); return; }
    if (!isObj(v)) return;
    for (const [k, c] of Object.entries(v)) {
      if (PROSE_KEYS.has(k)) continue;
      if (k === 'unknownInput' && typeof c === 'string') inputs.push({ key: c, at: `${at}.unknownInput` });
      walk(c, at ? `${at}.${k}` : k);
    }
  };
  walk(doc, '');
  return { calls, inputs };
}

/** 抽表达式里的 res.<key> 引用。 */
export function scanResourceRefs(expr) {
  const out = [];
  if (typeof expr !== 'string') return out;
  for (const m of expr.matchAll(RES_REF)) out.push(m[1]);
  return out;
}

// ────────────────────────────────────────────────────────────── 各实体校验

function validateAxisInputs(ctx, list) {
  const keys = new Set();
  list.forEach((f, i) => {
    const at = `axisInputs[${i}]`;
    if (!isObj(f)) { ctx.err('SCHEMA', at, 'AxisInputDef 必须是对象'); return; }
    unknownKeys(ctx, f, at, ['key', 'type', 'def', 'min', 'max', 'note', 'unit']);
    const key = stringField(ctx, f, 'key', at);
    if (key) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) ctx.err('SCHEMA', `${at}.key`, `key="${key}" 必须是标识符（axisVal('<key>') 要按字面量对账）`);
      if (keys.has(key)) ctx.err('SCHEMA', `${at}.key`, `key="${key}" 重复声明`);
      keys.add(key);
    }
    stringField(ctx, f, 'type', at, { optional: true });
    numberField(ctx, f, 'def', at, { optional: true });
    const min = numberField(ctx, f, 'min', at, { optional: true });
    const max = numberField(ctx, f, 'max', at, { optional: true });
    if (isNum(min) && isNum(max) && max < min) ctx.err('SCHEMA', at, `max(${max}) 小于 min(${min})`);
    stringField(ctx, f, 'note', at, { optional: true, allowEmpty: true });
    ctx.stats.axisInputs++;
  });
  return keys;
}

/** C15：init 只允许读链/模态/axisVal，不得读 res。 */
function checkInitRefs(ctx, expr, at) {
  if (!INIT_RES_HINT.test(expr)) return;
  const refs = scanResourceRefs(expr);
  ctx.err('C15', at,
    `init 表达式读了资源 ${refs.length ? refs.map((r) => `res.${r}`).join('、') : 'res.<…>'} —— 建场时 Mech.initTeam 用空 res 求值，`
    + '跨资源读恒取 0（pilot 实测：符文 init 读 res.句点 恒 2）。跨资源量只能写进 max，不能写进 init（§3.16 K2）');
}

function checkAttribution(ctx, holder, at) {
  const a = objectField(ctx, holder, 'attribution', at, { allowed: ['by', 'scope'] });
  if (!a) return;
  const by = enumField(ctx, a, 'by', `${at}.attribution`, ATTRIBUTION_BY);
  enumField(ctx, a, 'scope', `${at}.attribution`, ATTRIBUTION_SCOPE);
  // C21：anyChr（队伍中任意角色触发）必须与归属口径双向一致，否则「谁触发」与「记给谁」各说各话。
  const flagged = holder.anyChr === true;
  if (flagged && by && by !== 'anyChr') {
    ctx.err('C21', `${at}.attribution.by`,
      `anyChr:true（队伍中任意角色触发）却把归属写成 "${by}" —— 必须写 by:"anyChr"，否则迁移后会按「本人触发」判门`);
  }
  if (!flagged && by === 'anyChr') {
    ctx.err('C21', `${at}.anyChr`, 'attribution.by="anyChr" 必须同时写 anyChr:true（缺了等于声明与字段打架）');
  }
}

/** C21：anyChr 只在三元实体上生效，且必须是布尔。 */
function checkAnyChrField(ctx, holder, at) {
  if (!present(holder.anyChr)) return;
  if (typeof holder.anyChr !== 'boolean') {
    ctx.err('C21', `${at}.anyChr`, `anyChr 必须是布尔（当前 ${typeName(holder.anyChr)}）`);
  }
}

/**
 * 表达式里的资源引用必须是本包声明过的资源 **键**（不是全局 id）。
 * 口径：旧库表达式住在 `DATA_STATES.<chr>` 里，`res.<键>` 读的是本角色 `res` 的键，
 * 所以这里按「角色 → 键集合」解析；角色缺失时退回全包键并集（避免误报掩盖真问题）。
 */
function checkExprRefs(ctx, expr, at, keys) {
  for (const key of scanResourceRefs(expr)) {
    if (!keys.has(key)) {
      ctx.err('REF', at, `表达式引用了未声明的资源 res.${key} —— 引擎读出来恒 0（拼错就是这个症状）`);
    }
  }
}

function exprKeysFor(indexes, chr) {
  return (chr && indexes.keysByChr.get(chr)) || indexes.allKeys;
}

function keysOfRes(indexes, res) {
  return exprKeysFor(indexes, indexes.resourceChr.get(res));
}

function checkInit(ctx, def, at, kind, keys) {
  const init = objectField(ctx, def, 'init', at, { allowed: ['mode', 'value'] });
  if (!init) return;
  const mode = enumField(ctx, init, 'mode', `${at}.init`, INIT_MODES);
  if (kind === 'window') {
    // §3.2b + v2：负哨兵 = 「进场时窗在过去（已关）」。生产件用 -99 / -1 两种写法，
    // 0 或正数会让「未开窗」看起来像「窗内」—— 这条是窗口语义的地基，不能放宽。
    // B1d：`open.fromInit:true` 的窗口起点由 init 表达式决定（如 `axisVal('fllCmdAt') >= 0 ? … + 24 : -1`），
    // 此时 init 必须是**带负数哨兵分支的表达式**；常量 init 一律仍按负哨兵校验（常量 = 窗永不靠 init 打开）。
    const fromInit = isObj(def.open) && def.open.fromInit === true;
    if (fromInit) {
      if (mode !== 'expr') {
        ctx.err('C16', `${at}.init`,
          'open.fromInit 要求窗口 init 是表达式（起点由轴级输入/初值决定）；常量 init 配 fromInit 自相矛盾 —— 常量哨兵表示「窗永远不打开」');
        return;
      }
      const expr = stringField(ctx, init, 'value', `${at}.init`, { code: 'C16' });
      if (!expr) return;
      checkInitRefs(ctx, expr, `${at}.init.value`);
      if (!NEG_SENTINEL.test(expr)) {
        ctx.err('C16', `${at}.init.value`,
          'open.fromInit 的 init 表达式必须自带负数哨兵分支（如 `axisVal(\'x\') >= 0 ? axisVal(\'x\') + 24 : -1`）'
          + '—— 没有哨兵时「未开窗」会被当成 t=0 就在窗内');
      }
      return;
    }
    if (mode !== 'const' || !isNum(init.value) || init.value > -1) {
      ctx.err('C16', `${at}.init`, '窗口的 init 必须是负数哨兵 {mode:"const", value:-99|-1|…}（负数 = 进场时窗已关）');
    }
    return;
  }
  if (mode === 'full') {
    if (!NUMERIC_KINDS.includes(kind) || !present(def.max)) {
      ctx.err('C1', `${at}.init`, 'init.mode="full" 只允许「有 max 的数值资源」（flag/form/internal/窗口 / 无上限 ⇒ 禁止 full）—— INV-18');
    }
    if (present(init.value)) ctx.err('SCHEMA', `${at}.init.value`, 'mode="full" 不写 value（取值 = max）');
    return;
  }
  if (mode === 'zero' || mode === 'keep') {
    if (present(init.value)) ctx.err('SCHEMA', `${at}.init.value`, `mode="${mode}" 不写 value`);
    return;
  }
  if (mode === 'const') {
    if (kind === 'flag') {
      if (typeof init.value !== 'boolean') ctx.err('SCHEMA', `${at}.init.value`, 'flag 的 init 必须是布尔（true/false）—— 旧库 flag 的 init 也是布尔');
    } else if (!isNum(init.value)) {
      ctx.err('SCHEMA', `${at}.init.value`, 'mode="const" 的 value 必须是有限数');
    }
    return;
  }
  if (mode === 'expr') {
    const expr = stringField(ctx, init, 'value', `${at}.init`, { code: 'C15' });
    if (expr) checkInitRefs(ctx, expr, `${at}.init.value`);
  }
}

function checkMax(ctx, def, at, kind, keys) {
  if (kind === 'window') {
    // §3.2b：窗口的 max 是哨兵上限（pilot 用 9999），只作夹取，不是数值资源。
    const mx = numberField(ctx, def, 'max', at, { code: 'C16', positive: true });
    if (isNum(mx) && mx < 1000) ctx.warn('W_WINDOW_MAX', `${at}.max`, `窗口哨兵上限只有 ${mx}（生产件多为 9999/1e9）—— 太小会把开窗时刻夹掉`);
    return;
  }
  if (NUMERIC_KINDS.includes(kind) || kind === 'internal') {
    // B5a：internal 是「内部簿记的数值」（形态 0/1、剩余次数 0/2），生产数据与引擎 `_set` 都按 max 夹取
    // （穗穗.ssForm / 绯雪.fxForm / fxHy2 实测有 max）⇒ 与数值资源同一条校验，不再落到 PLAIN_KINDS 的「不得有 max」。
    const max = objectField(ctx, def, 'max', at, { allowed: ['mode', 'value'], code: 'C1' });
    if (!max) return;
    const mode = enumField(ctx, max, 'mode', `${at}.max`, MAX_MODES, { code: 'C1' });
    if (mode === 'const') {
      numberField(ctx, max, 'value', `${at}.max`, { code: 'C1', min: 0 });
    } else if (mode === 'expr') {
      const expr = stringField(ctx, max, 'value', `${at}.max`, { code: 'C1' });
      if (expr) checkExprRefs(ctx, expr, `${at}.max.value`, keys);
    }
    return;
  }
  if (PLAIN_KINDS.includes(kind) && present(def.max)) {
    ctx.err('C1', `${at}.max`,
      `kind="${kind}" 不得有 max（flag/form 不是数值资源，不参与满值与异常）—— §3.15 C1 会把现状 40 条无 max 的资源逼出真身`);
  }
}

function checkDeterminism(ctx, def, at) {
  const det = objectField(ctx, def, 'determinism', at, { allowed: ['gen', 'why', 'genWhy'] });
  if (!det) return;
  if (present(det.why) && present(det.genWhy)) {
    ctx.err('SCHEMA', `${at}.determinism`, 'why 与 genWhy 只能写一个（why 是模型字段，genWhy 是旧库字段的兼容别名）');
  }
  const genList = ctx.opts.allowGenParamNa ? [...GEN, ...GEN_EXT] : GEN;
  const gen = enumField(ctx, det, 'gen', `${at}.determinism`, genList, { code: 'C13' });
  const why = present(det.why) ? det.why : det.genWhy;
  if (present(why) && typeof why !== 'string') {
    ctx.err('SCHEMA', `${at}.determinism.why`, `why 必须是字符串（当前 ${typeName(why)}）`);
  }
  if ((gen === 'unknown' || gen === 'param') && !String(present(why) ? why : '').trim()) {
    ctx.err('C13', `${at}.determinism`,
      gen === 'unknown'
        ? 'gen="unknown" 必须写非空 why（旧字段 genWhy）：资源异常面板会把这条整条纳入「生成量未知」，'
          + '说不出原因、也没告诉用户该填哪个轴级输入（§3.15 C13）'
        : 'gen="param" 必须写非空 why 说明缺哪个外参（§3.8 四值区分）');
  }
}

function validateResource(ctx, def, at, indexes) {
  if (!isObj(def)) { ctx.err('SCHEMA', at, 'ResourceDef 必须是对象'); return null; }
  unknownKeys(ctx, def, at, ['id', 'chr', 'key', 'label', 'kind', 'max', 'init', 'unit', 'unlock',
    'determinism', 'scope', 'pool', 'readers', 'noReaderWhy', 'ui', 'legacy', 'note',
    'stack', 'form', 'opens', 'open', 'refresh', 'close', 'engineGain', 'inputOnly', 'param']);
  ctx.stats.resources++;

  const id = stringField(ctx, def, 'id', at);
  const chr = stringField(ctx, def, 'chr', at);
  const key = stringField(ctx, def, 'key', at);
  stringField(ctx, def, 'label', at);
  if (id && chr && key && id !== `${chr}.${key}`) {
    ctx.err('SCHEMA', `${at}.id`, `id 必须是「<角色>.<键>」（当前 "${id}"，应为 "${chr}.${key}"）—— 键沿用旧 res 键，否则指纹/存档断链`);
  }
  const kind = enumField(ctx, def, 'kind', at, KINDS);
  if (kind === 'window') ctx.stats.windows++;
  if (kind === 'form') ctx.stats.forms++;
  if (kind === 'stack') ctx.stats.stacks++;

  const keys = exprKeysFor(indexes, chr);
  checkMax(ctx, def, at, kind, keys);
  checkInit(ctx, def, at, kind, keys);
  stringField(ctx, def, 'unit', at, { optional: true });
  stringField(ctx, def, 'note', at, { optional: true, allowEmpty: true });

  const unlock = objectField(ctx, def, 'unlock', at, { optional: true, allowed: ['chainMin', 'onlyMode', 'cond'] });
  if (unlock) {
    numberField(ctx, unlock, 'chainMin', `${at}.unlock`, { optional: true, integer: true, min: 0 });
    stringField(ctx, unlock, 'onlyMode', `${at}.unlock`, { optional: true });
    stringField(ctx, unlock, 'cond', `${at}.unlock`, { optional: true });
  }

  checkDeterminism(ctx, def, at);
  // ★ B5a：零写条目资源的三种「模型不接管写入」标记 —— 每条都必须有数据/引擎证据，语义互斥。
  //   · engineGain：生成在引擎内联 `DATA_RES_GAIN.<角色>.resKey`（RES_AUTO 经 Mech.stateSet 写本键）；
  //   · inputOnly ：init 是轴级输入的原样拷贝（`axisVal('<键>')`），资源只被 if/读者使用；
  //   · param     ：声明级参数（被其它资源的写表达式以 res.<键> 读取，原文未给数）。
  //   三者的运行时语义都是 steps=0（loader 一次都不写）——标记只解释「为什么不写」，不放宽任何数字。
  const engineGain = stringField(ctx, def, 'engineGain', at, { optional: true });
  if (engineGain && engineGain !== 'DATA_RES_GAIN') {
    ctx.err('C2', `${at}.engineGain`, `engineGain 只支持 "DATA_RES_GAIN"（引擎内联 RES_AUTO 的唯一数据源），当前 "${engineGain}"`);
  }
  const inputOnly = boolField(ctx, def, 'inputOnly', at, { optional: true });
  const param = boolField(ctx, def, 'param', at, { optional: true });
  const externalFlags = [engineGain !== '', inputOnly === true, param === true].filter(Boolean).length;
  if (externalFlags > 1) ctx.err('C2', at, 'engineGain / inputOnly / param 只能写一个（三种「不接管写入」的语义互斥）');
  if (inputOnly === true) {
    const init = isObj(def.init) ? def.init : null;
    if (!init || init.mode !== 'expr' || typeof init.value !== 'string' || !/axisVal\s*\(/.test(init.value)) {
      ctx.err('C2', `${at}.inputOnly`, 'inputOnly 要求 init 是读 axisVal 的表达式（纯轴级输入的原样拷贝）');
    }
  }
  enumField(ctx, def, 'scope', at, SCOPES);

  const pool = objectField(ctx, def, 'pool', at, { optional: true, allowed: ['skillPool', 'resName', 'resPerPoint', 'resMax'] });
  if (pool) {
    const isPool = boolField(ctx, pool, 'skillPool', `${at}.pool`, { code: 'C9' });
    stringField(ctx, pool, 'resName', `${at}.pool`, { optional: true });
    numberField(ctx, pool, 'resPerPoint', `${at}.pool`, { optional: true, positive: true });
    numberField(ctx, pool, 'resMax', `${at}.pool`, { optional: true, positive: true });
    if (isPool === true) {
      if (kind && !['energy', 'stack'].includes(kind)) {
        ctx.err('C9', `${at}.pool.skillPool`, `倍率池资源必须是数值资源（kind=energy/stack，当前 "${kind}"）`);
      }
      if (!present(def.max)) ctx.err('C9', `${at}.pool.skillPool`, '倍率池资源必须有 max（每点倍率要按上限夹取）');
      if (!String(present(def.label) ? def.label : '').trim()) {
        ctx.err('C9', `${at}.label`, '倍率池资源必须有 label（引擎按 label 与 sd.resName 对齐，缺了永远匹配不上）');
      }
    }
  }

  // readers：既接受 inline PassiveDef，也接受已声明的 passive id（跨资源读者只能挂 id）。
  const readers = arrayField(ctx, def, 'readers', at);
  readers.forEach((r, i) => {
    const rAt = `${at}.readers[${i}]`;
    if (typeof r === 'string') {
      if (!r.trim()) ctx.err('SCHEMA', rAt, '读者 id 不能为空');
      else indexes.readerRefs.push({ id: r, at: rAt });
      return;
    }
    if (isObj(r)) { validatePassive(ctx, r, rAt, indexes, id); return; }
    ctx.err('SCHEMA', rAt, '必须是 PassiveDef 对象或已声明的 passive id 字符串');
  });
  if (readers.length === 0) {
    const why = stringField(ctx, def, 'noReaderWhy', at, { optional: true });
    if (!why) {
      ctx.err('SCHEMA', `${at}.noReaderWhy`,
        'readers 为空时必须写 noReaderWhy（为什么这条资源没有读者）—— I1 的硬化版：不写就等于「死资源」不讲原因');
    }
  }

  const ui = objectField(ctx, def, 'ui', at, { optional: true, allowed: ['rowField', 'axisField', 'axisKey', 'resCol', 'condTerm', 'hint', 'internal'] });
  if (ui) {
    for (const k of ['rowField', 'axisField', 'axisKey', 'resCol', 'condTerm', 'hint']) {
      stringField(ctx, ui, k, `${at}.ui`, { optional: true });
    }
    boolField(ctx, ui, 'internal', `${at}.ui`, { optional: true });
    const entries = ['rowField', 'resCol', 'condTerm'].filter((k) => present(ui[k]) && String(ui[k]).trim());
    if (entries.length > 1) {
      ctx.warn('W_UI_ENTRY', `${at}.ui`,
        `一条资源只允许一个主入口（同时写了 ${entries.join(' / ')}）—— 双入口会让「本行消耗几个」与「资源当前值」各说各话（§4.2 丹瑾/赞妮同款冲突）`);
    }
  }

  const legacy = objectField(ctx, def, 'legacy', at, { optional: true, allowed: ['shape', 'ruleIndexes', 'notes'] });
  if (legacy) {
    stringField(ctx, legacy, 'shape', `${at}.legacy`, { optional: true, allowEmpty: true });
    arrayField(ctx, legacy, 'ruleIndexes', `${at}.legacy`, { optional: true }).forEach((v, i) => {
      if (!Number.isInteger(v) || v < 0) ctx.err('SCHEMA', `${at}.legacy.ruleIndexes[${i}]`, '规则下标必须是非负整数');
    });
    arrayField(ctx, legacy, 'notes', `${at}.legacy`, { optional: true }).forEach((v, i) => {
      if (typeof v !== 'string') ctx.err('SCHEMA', `${at}.legacy.notes[${i}]`, '留痕必须是字符串');
    });
  }

  checkWindowFields(ctx, def, at, kind, keys);
  checkStackFields(ctx, def, at, kind, keys);
  checkFormFields(ctx, def, at, kind);
  return { id, kind, at };
}

/**
 * opens[].dur（B1d）：窗口时长可以是**正数**，也可以是**表达式**（旧库 `t + (chain >= 4 ? 17 : 10)`）。
 * 表达式里的 `res.<键>` 必须能在本角色解析（REF）；`axisVal('<key>')` 由全局 C14 兜底。
 * 纯数字字符串（"0"/"-1"）不当表达式：那是数值写法的伪装，正负都该直接写数字。
 */
function durField(ctx, holder, key, at, keys) {
  const p = `${at}.${key}`;
  const v = holder[key];
  if (!present(v)) { ctx.err('C25', p, '缺 dur（窗口时长：正数或表达式）'); return undefined; }
  if (isNum(v)) {
    if (!(v > 0)) ctx.err('C25', p, `dur 必须大于 0（当前 ${v}）`);
    return v;
  }
  if (typeof v === 'string') {
    const expr = v.trim();
    if (!expr) { ctx.err('C25', p, 'dur 表达式不能为空'); return undefined; }
    if (/^-?\s*\d+(\.\d+)?$/.test(expr)) {
      ctx.err('C25', p, `dur 写成了字符串数字（"${v}"）—— 常量时长请直接写数字，表达式必须是真表达式`);
      return undefined;
    }
    checkExprRefs(ctx, expr, p, keys);
    return expr;
  }
  ctx.err('C25', p, `dur 必须是正数或非空表达式（当前 ${typeName(v)}）`);
  return undefined;
}

/**
 * B1e（C26）：`open.fromEngine` —— 引擎内联开窗的 **typed 桥接**。
 *
 * 只允许写四件事（+ note）：
 *   · `hook`       引擎里的具名钩子（标识符；适配器按它在引擎源码里定位开窗点）
 *   · `source`     `{file, line}`：钩子定义所在的文件与 **1 基行号**（证据，不是描述）
 *   · `writes`     钩子真正写入的资源键（必须含本资源键；模型不替它补写点）
 *   · `notModeled` 钩子里模型**不建模**的行为（`ENGINE_OPEN_NOT_MODELED` 词表，逐项点名）
 *
 * 这里只校验**形状**；「那一行真的是这个钩子 / 钩子真的写了这些键 / 不建模的标记真的在」
 * 由适配器读引擎源码做**证据校验**（`verifyEngineOpens`，读不到就 drift 硬错误）。
 */
function checkEngineOpen(ctx, fe, at, def) {
  if (!isObj(fe)) { ctx.err('C26', at, 'open.fromEngine 必须是对象 {hook, source{file,line}, writes[], notModeled[]}'); return; }
  // 禁写字段先进白名单（否则同一条会报两遍），再用**点名**的方式说清为什么不行（比「未知字段」更能拦住「猜」）。
  unknownKeys(ctx, fe, at, ['hook', 'source', 'writes', 'notModeled', 'note', ...ENGINE_OPEN_FORBIDDEN], 'C26');
  for (const k of ENGINE_OPEN_FORBIDDEN) {
    if (present(fe[k])) {
      ctx.err('C26', `${at}.${k}`,
        `open.fromEngine 不许写 ${k}：引擎内联的桶宽/间隔/排程/时长不在模型侧建模 —— 猜出来的值会被当成已核事实`
        + '（要建模就先把它声明化，见 B1e 报告「可表达性表」）');
    }
  }
  const hook = stringField(ctx, fe, 'hook', at, { code: 'C26' });
  if (hook && !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(hook)) {
    ctx.err('C26', `${at}.hook`, `hook 必须是引擎里的标识符（闭包名/函数名），当前 ${JSON.stringify(hook)} —— 适配器要按它在源码里定位开窗点`);
  }
  const src = objectField(ctx, fe, 'source', at, { allowed: ['file', 'line'], code: 'C26' });
  if (src) {
    const file = stringField(ctx, src, 'file', `${at}.source`, { code: 'C26' });
    if (file) {
      if (/^[A-Za-z]:|^[\\/]/.test(file)) ctx.err('C26', `${at}.source.file`, `file 必须是仓库内相对路径（当前 ${JSON.stringify(file)}）`);
      if (file.split(/[\\/]/).includes('..')) ctx.err('C26', `${at}.source.file`, 'file 不得含 ..（证据必须在仓库内）');
    }
    numberField(ctx, src, 'line', `${at}.source`, { code: 'C26', positive: true, integer: true });
  }
  const writes = arrayField(ctx, fe, 'writes', at, { code: 'C26' });
  if (writes.length === 0) {
    ctx.err('C26', `${at}.writes`, 'writes 必须列出 hook 实际写入的资源键（空数组等于「不知道它写了什么」）');
  }
  writes.forEach((w, i) => {
    if (typeof w !== 'string' || !w.trim()) ctx.err('C26', `${at}.writes[${i}]`, '资源键必须是非空字符串');
    else if (writes.indexOf(w) !== i) ctx.err('C26', `${at}.writes[${i}]`, `重复的资源键 "${w}"`);
  });
  if (def.key && writes.length && !writes.includes(def.key)) {
    ctx.err('C26', `${at}.writes`, `writes 必须含本资源键 "${def.key}"（桥接的是「谁打开这个窗」，不是别的资源）`);
  }
  const nm = arrayField(ctx, fe, 'notModeled', at, { code: 'C26' });
  if (nm.length === 0) {
    ctx.err('C26', `${at}.notModeled`,
      'notModeled 必须逐项点名 hook 里模型不建模的行为（留空 = 声称已全部建模；可用：'
      + ENGINE_OPEN_NOT_MODELED_TOKENS.join(' / ') + '）');
  }
  nm.forEach((t, i) => {
    if (typeof t !== 'string' || !ENGINE_OPEN_NOT_MODELED_TOKENS.includes(t)) {
      ctx.err('C26', `${at}.notModeled[${i}]`,
        `${JSON.stringify(t)} 不在词表里（可用：${ENGINE_OPEN_NOT_MODELED_TOKENS.join(' / ')}）—— 自造词会让「没建模什么」无法审计`);
    } else if (nm.indexOf(t) !== i) {
      ctx.err('C26', `${at}.notModeled[${i}]`, `重复项 "${t}"`);
    }
  });
  stringField(ctx, fe, 'note', at, { optional: true, allowEmpty: true });
}

/** §3.2b + v2：窗口 = 时刻资源；opens[] / open / refresh / close 三条语义必须显式声明（C16 / C25）。 */
function checkWindowFields(ctx, def, at, kind, keys) {
  const WINDOW_KEYS = ['opens', 'open', 'refresh', 'close'];
  const WHY_OUTSIDE = {
    opens: '普通资源的开/关请用 StateWriteDef/Source/Consumer（opens[] 只属窗口）',
    open: 'open{fromInit|fromEngine} 只描述「窗口起点从哪来」，只属 kind="window"',
    refresh: 'refresh 是窗口的续期口径（reset/keep），普通资源请用 stack.decay',
    close: 'close 是窗口的关窗口径（expire/cond），普通资源请用 StateWriteDef.role="close"',
  };
  if (kind !== 'window') {
    for (const k of WINDOW_KEYS) {
      if (present(def[k])) {
        ctx.err('C16', `${at}.${k}`, `${k} 只允许写在 kind="window" 的资源上 —— ${WHY_OUTSIDE[k]}`);
      }
    }
    return;
  }
  // v2：多开窗是常态（同一窗被 2~4 个技能以不同时长打开），单点写法用长度 1 的 opens[]。
  const opens = arrayField(ctx, def, 'opens', at, { code: 'C16' });
  // B1d：close-only 窗口（起点由 init 表达式/轴级输入决定）用 open.fromInit 表达，此时 opens[] 可以为空。
  // B1e：开窗点在引擎内联钩子里的窗口用 open.fromEngine（typed 桥接）表达，同样 opens[] 为空。
  const open = objectField(ctx, def, 'open', at, { optional: true, allowed: ['fromInit', 'fromEngine', 'note'], code: 'C16' });
  let fromInit = false;
  let fromEngine = false;
  if (open) {
    const fi = boolField(ctx, open, 'fromInit', `${at}.open`, { code: 'C16', optional: true });
    if (present(open.fromInit) && fi !== true) {
      ctx.err('C16', `${at}.open.fromInit`, 'open.fromInit 只能写 true（没有「由 init 决定的起点」就不要写 open）');
    }
    fromInit = fi === true;
    if (present(open.fromEngine)) {
      fromEngine = true;
      checkEngineOpen(ctx, open.fromEngine, `${at}.open.fromEngine`, def);
      if (fromInit) {
        ctx.err('C26', `${at}.open`, 'open.fromInit 与 open.fromEngine 互斥：一个窗只有一条「起点从哪来」—— 两条都写等于两个真相');
      }
      if (opens.length > 0) {
        ctx.err('C26', `${at}.open.fromEngine`,
          `fromEngine 只用于「数据层没有开窗写点」的窗（当前 opens[] 有 ${opens.length} 条）—— 已有数据开窗就不再缺来源，不许两头都算`);
      }
    }
    stringField(ctx, open, 'note', `${at}.open`, { optional: true, allowEmpty: true });
  }
  if (opens.length === 0 && !fromInit && !fromEngine) {
    ctx.err('C16', `${at}.opens`,
      '窗口至少要写一条开窗（opens[] 非空，或 open.fromInit:true 表示起点由 init 表达式决定，'
      + '或 open.fromEngine 表示开窗在引擎具名钩子里）—— 没有任何开窗来源的时刻资源是 form/icd，不是窗口');
  }
  opens.forEach((o, i) => {
    const oAt = `${at}.opens[${i}]`;
    if (!isObj(o)) { ctx.err('C16', oAt, '开窗项必须是对象 {on, when?, gate?, dur, refresh?}'); return; }
    unknownKeys(ctx, o, oAt, ['on', 'when', 'gate', 'dur', 'refresh'], 'C16');
    stringField(ctx, o, 'on', oAt, { code: 'C16' });
    durField(ctx, o, 'dur', oAt, keys);
    if (present(o.when) && !isObj(o.when)) ctx.err('C16', `${oAt}.when`, 'when 必须是对象（与 SourceDef.when 同形）');
    arrayField(ctx, o, 'gate', oAt, { code: 'C16', optional: true }).forEach((g, gi) => {
      if (typeof g !== 'string' || !g.trim()) ctx.err('C16', `${oAt}.gate[${gi}]`, '门必须是非空表达式字符串');
      else checkExprRefs(ctx, g, `${oAt}.gate[${gi}]`, keys);
    });
    if (present(o.refresh)) enumField(ctx, o, 'refresh', oAt, REFRESH_MODES, { code: 'C25' });
  });
  enumField(ctx, def, 'refresh', at, REFRESH_MODES, { code: 'C16' });
  const close = objectField(ctx, def, 'close', at, { allowed: ['when', 'cond', 'gate'], code: 'C16' });
  if (close) {
    const when = enumField(ctx, close, 'when', `${at}.close`, CLOSE_WHENS, { code: 'C16' });
    const cond = stringField(ctx, close, 'cond', `${at}.close`, { code: 'C16', optional: true });
    if (when === 'cond' && !cond) {
      ctx.err('C16', `${at}.close.cond`, 'close.when="cond" 必须写 cond 表达式（到点关用 when="expire"）');
    }
    if (when === 'expire' && cond) {
      ctx.err('C16', `${at}.close.cond`, 'close.when="expire" 不写 cond（条件提前关请用 when="cond"）');
    }
    if (cond) checkExprRefs(ctx, cond, `${at}.close.cond`, keys);
    // B1e：`close.cond` 只承载「门」，不承载「触发」——事件驱动的提前结束写在 StateWriteDef.role="close"。
    // 若整条 cond 只读本资源自身、又不含时刻判据，那它连「到期」都不是，只是「窗还在」⇒ 告警点名（B2 别拿它当触发）。
    if (cond && isCloseGateOnly(cond, def.key)) {
      ctx.warn('W_WINDOW_CLOSE_GATE_ONLY', `${at}.close.cond`,
        `close.cond 只读本资源自身（${cond}）且没有时刻判据 —— 这是「窗还在」的门，不是关窗触发；`
        + '事件驱动的提前结束在 StateWriteDef.role="close" 的 on/when 上（B2 必须读那里，不能把这条 cond 当判据）');
    }
    arrayField(ctx, close, 'gate', `${at}.close`, { code: 'C16', optional: true }).forEach((g, gi) => {
      if (typeof g !== 'string' || !g.trim()) ctx.err('C16', `${at}.close.gate[${gi}]`, '门必须是非空表达式字符串');
      else checkExprRefs(ctx, g, `${at}.close.gate[${gi}]`, keys);
    });
  }
}

/** v2（B1c 缺口 4）：层数资源的 dur/decay 语义（旧 stack.dur / stack.decay）。 */
function checkStackFields(ctx, def, at, kind, keys) {
  if (kind !== 'stack') {
    if (present(def.stack)) {
      ctx.err('C19', `${at}.stack`, `stack{dur,decay} 只允许写在 kind="stack" 的资源上（当前 kind="${kind}"）`);
    }
    return;
  }
  const stack = objectField(ctx, def, 'stack', at, { optional: true, allowed: ['dur', 'decay'], code: 'C19' });
  if (!stack) return;
  if (present(stack.dur)) {
    if (isNum(stack.dur)) {
      if (!(stack.dur > 0)) ctx.err('C19', `${at}.stack.dur`, `dur 必须大于 0（当前 ${stack.dur}）`);
    } else if (isObj(stack.dur)) {
      const mode = enumField(ctx, stack.dur, 'mode', `${at}.stack.dur`, MAX_MODES, { code: 'C19' });
      if (mode === 'const') numberField(ctx, stack.dur, 'value', `${at}.stack.dur`, { code: 'C19', positive: true });
      else if (mode === 'expr') {
        const expr = stringField(ctx, stack.dur, 'value', `${at}.stack.dur`, { code: 'C19' });
        if (expr) checkExprRefs(ctx, expr, `${at}.stack.dur.value`, keys);
      }
    } else {
      ctx.err('C19', `${at}.stack.dur`, 'dur 必须是正数，或 {mode:"const"|"expr", value}');
    }
  }
  if (present(stack.decay)) enumField(ctx, stack, 'decay', `${at}.stack`, DECAYS, { code: 'C19' });
}

/** v2：时刻戳资源的语义角色（窗口 / 冷却 / 记录 / 条件态）—— 没有 role 的时刻戳会被当成任意解释。 */
function checkFormFields(ctx, def, at, kind) {
  if (kind !== 'form') {
    if (present(def.form)) {
      ctx.err('C19', `${at}.form`, `form{role} 只允许写在 kind="form" 的资源上（当前 kind="${kind}"）`);
    }
    return;
  }
  const form = objectField(ctx, def, 'form', at, { allowed: ['role'], code: 'C19' });
  if (form) enumField(ctx, form, 'role', `${at}.form`, FORM_ROLES, { code: 'C19' });
}

function checkSourceAmount(ctx, src, at, indexes) {
  const amount = objectField(ctx, src, 'amount', at, { allowed: ['mode', 'value', 'expr', 'unknownInput', 'paramKeys', 'inputs'], code: 'C2' });
  if (!amount) return;
  const mode = enumField(ctx, amount, 'mode', `${at}.amount`, AMOUNT_MODES, { code: 'C2' });
  const forbid = { const: ['expr', 'unknownInput', 'paramKeys', 'inputs'], expr: ['unknownInput', 'paramKeys'], unknown: ['value', 'expr', 'paramKeys', 'inputs'], param: ['value', 'expr', 'unknownInput', 'inputs'] }[mode];
  if (forbid) {
    for (const k of forbid) {
      if (present(amount[k])) ctx.err('SCHEMA', `${at}.amount.${k}`, `mode="${mode}" 时不写 ${k}`);
    }
  }
  if (mode === 'const') {
    numberField(ctx, amount, 'value', `${at}.amount`, { code: 'C2' });
  } else if (mode === 'expr') {
    if (present(amount.value) && present(amount.expr)) ctx.err('SCHEMA', `${at}.amount`, 'value 与 expr 只能写一个');
    const expr = typeof amount.value === 'string' ? amount.value : (typeof amount.expr === 'string' ? amount.expr : '');
    if (!expr.trim()) ctx.err('SCHEMA', `${at}.amount`, 'mode="expr" 必须给表达式字符串（value 或 expr）');
    else {
      checkExprRefs(ctx, expr, `${at}.amount`, keysOfRes(indexes, src.res));
      checkAmountInputs(ctx, amount, `${at}.amount`, expr, indexes);
    }
  } else if (mode === 'unknown') {
    stringField(ctx, amount, 'unknownInput', `${at}.amount`, { code: 'C14' });
  } else if (mode === 'param') {
    const keys = arrayField(ctx, amount, 'paramKeys', `${at}.amount`, { code: 'C2' });
    if (keys.length === 0) ctx.err('C2', `${at}.amount.paramKeys`, 'mode="param" 必须列出 paramKeys（缺哪些外参）');
    keys.forEach((k, i) => { if (typeof k !== 'string' || !k.trim()) ctx.err('SCHEMA', `${at}.amount.paramKeys[${i}]`, '外参名必须非空字符串'); });
  }
}

/**
 * B5a：`amount.inputs` —— 表达式读了外参就必须逐条留痕（读数可审计，不猜）。
 * 双向判据：读了没列 = 红；列了没读 = 红；列了但外参没有声明口 = 红。
 * 声明口：axisVal 键 → axisInputs（现库 `DATA_AXIS_FIELDS._axis`）；approx/approxV 键 → DATA_APPROX.items。
 */
function checkAmountInputs(ctx, amount, at, expr, indexes) {
  const inputs = arrayField(ctx, amount, 'inputs', at, { optional: true, code: 'C2' });
  const actual = externKeysOfExpr(expr);
  const axisKeysInExpr = new Set([...String(expr).matchAll(AXIS_CALL)].map((m) => m[1]));
  const approxKeys = Array.isArray(ctx.opts.approxKeys) ? ctx.opts.approxKeys : [];
  const declared = [];
  inputs.forEach((k, i) => {
    if (typeof k !== 'string' || !k.trim()) { ctx.err('C2', `${at}.inputs[${i}]`, '外参名必须是非空字符串'); return; }
    if (declared.includes(k)) { ctx.err('C2', `${at}.inputs[${i}]`, `外参 "${k}" 重复列了`); return; }
    declared.push(k);
    if (!actual.has(k)) ctx.err('C2', `${at}.inputs[${i}]`, `表达式没有读 "${k}" —— inputs 必须逐条是表达式里真实出现的外参`);
    if (!indexes.axisKeys.has(k) && !approxKeys.includes(k) && !axisKeysInExpr.has(k)) {
      // axisVal 键的声明口由 C14 统一判（同一条错误不重复报两条码）；approx 键在这里判（C14 不扫 approx）。
      ctx.err('C2', `${at}.inputs[${i}]`, `approx 外参 "${k}" 没有声明口（DATA_APPROX.items）`);
    }
  });
  if (actual.size !== declared.length) {
    ctx.err('C2', at, `表达式读了外参 ${[...actual].sort().join('/') || '(无)'}，但 inputs 列的是 ${declared.join('/') || '(空)'} —— 读数必须逐条留痕`);
  }
}

/** 表达式里的外参键（axisVal / approxV / approx，同一 id 只留一次，排序确定性）。 */
export function externKeysOfExpr(expr) {
  const out = new Set();
  const text = String(expr || '');
  for (const re of [AXIS_CALL, APPROX_CALL]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) out.add(m[1]);
  }
  return out;
}

function checkEntityId(ctx, id, res, suffix, at) {
  if (!id || !res) return;
  if (!new RegExp(`^${escapeRegExp(res)}#${suffix}\\d+$`).test(id)) {
    ctx.err('SCHEMA', `${at}.id`, `id 必须是「${res}#${suffix}<n>」（当前 "${id}"）—— 迁移后断言与账本按 id 点名单条`);
  }
}

function validateSource(ctx, src, at, indexes) {
  if (!isObj(src)) { ctx.err('SCHEMA', at, 'SourceDef 必须是对象'); return null; }
  unknownKeys(ctx, src, at, ['id', 'res', 'on', 'phase', 'when', 'gate', 'amount', 'per', 'icd',
    'oncePerChr', 'oncePerAction', 'attribution', 'anyChr', 'why', 'legacyRule', 'note']);
  ctx.stats.sources++;

  const id = stringField(ctx, src, 'id', at);
  const res = stringField(ctx, src, 'res', at);
  if (res && !indexes.resourceIds.has(res)) ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id`);
  checkEntityId(ctx, id, res, 'src', at);

  const on = stringField(ctx, src, 'on', at);
  if (on && Array.isArray(ctx.opts.eventEnum) && !ctx.opts.eventEnum.includes(on)) {
    ctx.err('SCHEMA', `${at}.on`, `on="${on}" 不在引擎事件表（${ctx.opts.eventEnum.join(' / ')}）—— 派发器拒收，规则永不触发`);
  }
  enumField(ctx, src, 'phase', at, PHASES);
  objectField(ctx, src, 'when', at, { optional: true });
  arrayField(ctx, src, 'gate', at, { optional: true }).forEach((g, i) => {
    if (typeof g !== 'string' || !g.trim()) ctx.err('SCHEMA', `${at}.gate[${i}]`, '门必须是表达式字符串');
    else checkExprRefs(ctx, g, `${at}.gate[${i}]`, keysOfRes(indexes, res));
  });
  checkSourceAmount(ctx, src, at, indexes);
  enumField(ctx, src, 'per', at, PERS);
  numberField(ctx, src, 'icd', at, { optional: true, min: 0 });
  boolField(ctx, src, 'oncePerChr', at, { optional: true });
  boolField(ctx, src, 'oncePerAction', at, { optional: true });
  checkAnyChrField(ctx, src, at);
  checkAttribution(ctx, src, at);
  stringField(ctx, src, 'why', at);
  stringField(ctx, src, 'note', at, { optional: true, allowEmpty: true });
  if (present(src.legacyRule) && !Number.isInteger(src.legacyRule)) {
    ctx.err('SCHEMA', `${at}.legacyRule`, 'legacyRule 必须是整数（原 rules[] 下标）或 null');
  }
  return { id, res, at };
}

function validateConsumer(ctx, use, at, indexes) {
  if (!isObj(use)) { ctx.err('SCHEMA', at, 'ConsumerDef 必须是对象'); return null; }
  unknownKeys(ctx, use, at, ['id', 'res', 'on', 'phase', 'when', 'gate', 'icd', 'mode', 'amount', 'cap', 'clamp',
    'ambiguous', 'thisHit', 'attribution', 'anyChr', 'oncePerAction', 'why', 'legacyRule', 'note']);
  ctx.stats.consumers++;

  const id = stringField(ctx, use, 'id', at);
  const res = stringField(ctx, use, 'res', at);
  if (res && !indexes.resourceIds.has(res)) ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id`);
  checkEntityId(ctx, id, res, 'use', at);

  const on = stringField(ctx, use, 'on', at);
  if (on && Array.isArray(ctx.opts.eventEnum) && !ctx.opts.eventEnum.includes(on)) {
    ctx.err('SCHEMA', `${at}.on`, `on="${on}" 不在引擎事件表（${ctx.opts.eventEnum.join(' / ')}）`);
  }
  enumField(ctx, use, 'phase', at, PHASES);
  objectField(ctx, use, 'when', at, { optional: true });
  // v2（B1c 缺口 2）：消耗侧也要能表达「满足什么条件才扣」，否则消耗会在不该发生的行发生。
  arrayField(ctx, use, 'gate', at, { optional: true }).forEach((g, i) => {
    if (typeof g !== 'string' || !g.trim()) ctx.err('SCHEMA', `${at}.gate[${i}]`, '门必须是表达式字符串');
    else checkExprRefs(ctx, g, `${at}.gate[${i}]`, keysOfRes(indexes, res));
  });
  // v2（B1c 缺口 3）：旧 take 的触发间隔（清宵 jue 的 1 秒 ICD）。
  numberField(ctx, use, 'icd', at, { optional: true, min: 0 });
  // ★ dmg-jingran-yinghuo（2026-12-12）：`oncePerAction` = 「每次施放只触发一次」（旧 `rules[].oncePerAction`）。
  //   与 SourceDef 同名字段同一口径；ConsumerDef / StateWriteDef 一起收，才能让「施放时扣一次」这类规则搬家不丢门。
  boolField(ctx, use, 'oncePerAction', at, { optional: true });
  checkAnyChrField(ctx, use, at);

  const mode = enumField(ctx, use, 'mode', at, CONSUMER_MODES, { code: 'C4' });
  if (mode === 'fixed' || mode === 'upTo') {
    // B5a：unknown 消耗量允许落到轴级输入（`axisVal('<键>')` / `min(res.<本键>, axisVal('<键>'))`），
    //   与 source 的 unknown 同一个留痕口径（unknownInput 必须声明）。
    const amount = objectField(ctx, use, 'amount', at, { allowed: ['mode', 'value', 'unknownInput', 'inputs'], code: 'C4' });
    if (amount) {
      const am = enumField(ctx, amount, 'mode', `${at}.amount`, CONSUMER_AMOUNT_MODES, { code: 'C4' });
      if (am === 'const') numberField(ctx, amount, 'value', `${at}.amount`, { code: 'C4', min: 0 });
      else if (am === 'expr') {
        const expr = stringField(ctx, amount, 'value', `${at}.amount`, { code: 'C4' });
        if (expr) {
          checkExprRefs(ctx, expr, `${at}.amount.value`, keysOfRes(indexes, res));
          checkAmountInputs(ctx, amount, `${at}.amount`, expr, indexes);
        }
      } else if (am === 'unknown') {
        if (present(amount.value)) {
          ctx.err('C4', `${at}.amount.value`, 'mode="unknown" 不写 value（消耗量由轴级输入/资源列给）');
        }
        stringField(ctx, amount, 'unknownInput', `${at}.amount`, { code: 'C14' });
      }
    }
  } else if (mode && present(use.amount)) {
    ctx.err('C4', `${at}.amount`,
      `mode="${mode}" 不写 amount（all = 全部、clear = 清零，都不是固定量）—— 禁止裸 res.x - N 写回`);
  }
  numberField(ctx, use, 'cap', at, { optional: true, positive: true });
  const clamp = objectField(ctx, use, 'clamp', at, { optional: true, allowed: ['max', 'min'] });
  if (clamp) {
    if (present(clamp.max) && !isNum(clamp.max)) {
      if (typeof clamp.max !== 'string' || !clamp.max.trim()) ctx.err('SCHEMA', `${at}.clamp.max`, 'clamp.max 必须是数字或表达式字符串');
      else checkExprRefs(ctx, clamp.max, `${at}.clamp.max`, keysOfRes(indexes, res));
    }
    numberField(ctx, clamp, 'min', `${at}.clamp`, { optional: true, min: 0 });
  }
  arrayField(ctx, use, 'ambiguous', at, { optional: true }).forEach((s, i) => {
    if (typeof s !== 'string' || !s.trim()) ctx.err('SCHEMA', `${at}.ambiguous[${i}]`, '同码多分支必须逐条写清（非空字符串）');
  });
  boolField(ctx, use, 'thisHit', at, { optional: true });
  checkAttribution(ctx, use, at);
  stringField(ctx, use, 'why', at);
  stringField(ctx, use, 'note', at, { optional: true, allowEmpty: true });
  if (present(use.legacyRule) && !Number.isInteger(use.legacyRule)) {
    ctx.err('SCHEMA', `${at}.legacyRule`, 'legacyRule 必须是整数（原 rules[] 下标）或 null');
  }
  return { id, res, mode, at };
}

function validatePassive(ctx, pas, at, indexes, defaultRes = '') {
  if (!isObj(pas)) { ctx.err('SCHEMA', at, 'PassiveDef 必须是对象'); return null; }
  unknownKeys(ctx, pas, at, ['id', 'res', 'kind', 'threshold', 'cmp', 'per', 'value', 'min', 'gate',
    'onlySkills', 'onlyTypes', 'skillType', 'forChr', 'who', 'presence', 'elemType', 'effect', 'zone', 'buffRef',
    'scope', 'duration', 'thisHit', 'why', 'legacyRule', 'note', 'enforcedBy', 'rule']);
  ctx.stats.passives++;

  const id = stringField(ctx, pas, 'id', at);
  const res = present(pas.res) ? stringField(ctx, pas, 'res', at) : defaultRes;
  if (!res) ctx.err('REF', `${at}.res`, '读者必须点名它读哪条资源（res）');
  else if (!indexes.resourceIds.has(res)) ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id`);
  if (id) checkEntityId(ctx, id, res, 'pas', at);

  const kind = enumField(ctx, pas, 'kind', at, PASSIVE_KINDS);
  if (kind === 'threshold') {
    const th = pas.threshold;
    if (!present(th)) ctx.err('SCHEMA', `${at}.threshold`, 'kind="threshold" 必须给 threshold（数字或表达式）');
    else if (isNum(th)) { /* ok */ }
    else if (typeof th === 'string' && th.trim()) checkExprRefs(ctx, th, `${at}.threshold`, keysOfRes(indexes, res));
    else ctx.err('SCHEMA', `${at}.threshold`, 'threshold 必须是数字或表达式字符串');
    enumField(ctx, pas, 'cmp', at, COMPARATORS);
    if (present(pas.per)) ctx.err('SCHEMA', `${at}.per`, 'kind="threshold" 不写 per（每点系数是 linear 的字段）');
    if (present(pas.value)) ctx.err('C20', `${at}.value`, 'kind="threshold" 不写 value（固定增益是 conditional 的字段）');
  } else if (kind === 'linear') {
    const per = pas.per;
    if (!present(per)) ctx.err('C20', `${at}.per`, 'kind="linear" 必须给 per（每点/每层系数）—— 固定增益请用 kind="conditional"+value');
    else if (isNum(per)) { /* ok */ }
    else if (typeof per === 'string' && per.trim()) checkExprRefs(ctx, per, `${at}.per`, keysOfRes(indexes, res));
    else ctx.err('SCHEMA', `${at}.per`, 'per 必须是数字或表达式字符串');
    if (present(pas.value)) {
      ctx.err('C20', `${at}.value`, 'kind="linear" 不写 value（会与 per 双算；固定增益请用 kind="conditional"+value）');
    }
    if (present(pas.threshold)) ctx.err('SCHEMA', `${at}.threshold`, 'kind="linear" 不写 threshold');
    if (present(pas.cmp)) ctx.err('SCHEMA', `${at}.cmp`, 'kind="linear" 不写 cmp（阈值比较子只属于 threshold）');
  } else if (kind === 'conditional') {
    // v2（B1c 缺口 5）：旧 stack.buff 里「value + if + who」那一类 —— 条件成立时给固定值，不随层数线性放大。
    const value = pas.value;
    if (!present(value)) ctx.err('C20', `${at}.value`, 'kind="conditional" 必须给 value（条件成立时叠加的固定值）');
    else if (isNum(value)) { /* ok */ }
    else if (typeof value === 'string' && value.trim()) checkExprRefs(ctx, value, `${at}.value`, keysOfRes(indexes, res));
    else ctx.err('SCHEMA', `${at}.value`, 'value 必须是数字或表达式字符串');
    if (present(pas.per)) ctx.err('C20', `${at}.per`, 'kind="conditional" 不写 per（不随层数线性放大）');
    if (present(pas.threshold) || present(pas.cmp)) {
      ctx.err('C20', `${at}.threshold`, 'kind="conditional" 不写 threshold/cmp（门槛请写进 gate，或改用 kind="threshold"）');
    }
  }

  /**
   * v2：旧 stack.buff 的修饰面。语义分工：
   *   gate        —— 何时生效（旧 `if`）
   *   min         —— 满 N 层才生效的额外档（旧 `min`；增量 = per × N，见 `_work/dmg-res-model-b1c.md`）
   *   onlySkills / onlyTypes / skillType / elemType / effect —— 只对哪些技能/伤害类型/施放类型/元素/效应生效
   *   forChr      —— 只给名单里的角色（旧 `forChr`）
   *   who         —— 归属角色（旧 `who`，账本点名）
   *   presence    —— 登场/后台口径（旧 `scope:onfield|backstage`，与受益者 scope 是两件事）
   */
  if (present(pas.min)) numberField(ctx, pas, 'min', at, { code: 'C20', integer: true, positive: true });
  arrayField(ctx, pas, 'gate', at, { optional: true }).forEach((g, i) => {
    if (typeof g !== 'string' || !g.trim()) ctx.err('SCHEMA', `${at}.gate[${i}]`, '门必须是表达式字符串');
    else checkExprRefs(ctx, g, `${at}.gate[${i}]`, keysOfRes(indexes, res));
  });
  for (const k of ['onlySkills', 'onlyTypes', 'forChr']) {
    arrayField(ctx, pas, k, at, { optional: true }).forEach((v, i) => {
      if (typeof v !== 'string' || !v.trim()) ctx.err('SCHEMA', `${at}.${k}[${i}]`, `${k} 的每一项都必须是非空字符串`);
    });
  }
  for (const k of ['skillType', 'elemType', 'effect', 'who']) stringField(ctx, pas, k, at, { optional: true });
  if (present(pas.presence)) enumField(ctx, pas, 'presence', at, PRESENCES, { code: 'C20' });

  // ★ B4：`enforcedBy:'ruleGate'` = 从规则门抽出来的**只读镜像**（阈值门仍由引擎 `if` 判定，模型不产乘区）。
  //   这类条目不点名乘区（zone 可省），也**不得**挂 per/value/buffRef —— 否则就成了第二本账。
  const ruleHost = stringField(ctx, pas, 'rule', at, { optional: true });
  if (ruleHost && ruleHost !== 'windowBuff') {
    ctx.err('SCHEMA', `${at}.rule`, `rule="${ruleHost}" 只支持 windowBuff（窗口规则读者）`);
  }
  if (ruleHost === 'windowBuff') {
    if (kind !== 'conditional') ctx.err('C20', `${at}.rule`, 'windowBuff 只允许 kind="conditional"（固定值窗口读者）');
    if (!present(pas.buffRef)) ctx.err('SCHEMA', `${at}.buffRef`, 'windowBuff 必须点名生产 rules[].buff 的 buffRef');
    if (!Number.isInteger(pas.legacyRule)) ctx.err('SCHEMA', `${at}.legacyRule`, 'windowBuff 必须给真实 rules[] 下标');
  }
  const enforcedBy = stringField(ctx, pas, 'enforcedBy', at, { optional: true });
  if (enforcedBy && enforcedBy !== 'ruleGate') {
    ctx.err('SCHEMA', `${at}.enforcedBy`, `enforcedBy="${enforcedBy}" 只支持 ruleGate（模型侧没有其他执法面）`);
  }
  const ruleGateMirror = enforcedBy === 'ruleGate';
  if (ruleGateMirror && kind !== 'threshold') {
    ctx.err('SCHEMA', `${at}.enforcedBy`, 'enforcedBy="ruleGate" 只允许 kind="threshold"（门镜像不承载线性/条件增益）');
  }
  if (ruleGateMirror && (present(pas.per) || present(pas.value) || present(pas.buffRef))) {
    ctx.err('SCHEMA', `${at}.enforcedBy`, 'enforcedBy="ruleGate" 的阈值读者不得写 per/value/buffRef（会与引擎同门双算）');
  }

  const zone = stringField(ctx, pas, 'zone', at, { optional: ruleGateMirror });
  if (zone && Array.isArray(ctx.opts.zoneEnum) && !ctx.opts.zoneEnum.includes(zone)) {
    ctx.err('SCHEMA', `${at}.zone`, `zone="${zone}" 不在乘区词表（${ctx.opts.zoneEnum.join(' / ')}）—— 写错会被静默丢弃`);
  }
  stringField(ctx, pas, 'buffRef', at, { optional: true });
  enumField(ctx, pas, 'scope', at, SCOPES);
  numberField(ctx, pas, 'duration', at, { optional: true, positive: true });
  boolField(ctx, pas, 'thisHit', at, { optional: true });
  stringField(ctx, pas, 'why', at);
  stringField(ctx, pas, 'note', at, { optional: true, allowEmpty: true });
  if (present(pas.legacyRule) && !Number.isInteger(pas.legacyRule)) {
    ctx.err('SCHEMA', `${at}.legacyRule`, 'legacyRule 必须是整数（原 rules[] 下标）或 null');
  }
  return { id, res, at };
}

/**
 * v2（B1c 缺口 1）：StateWriteDef —— 赋值型写原语。
 * 与 SourceDef（+N）/ ConsumerDef（−N）的区别：`set` 是**覆盖**，`clear` 是清零/置 false，
 * `add`/`take` 是相对写（预留给 B1d 的「同拍派生」与引擎内部转移）。flag 只允许 set/clear。
 */
function validateStateWrite(ctx, wr, at, indexes) {
  if (!isObj(wr)) { ctx.err('SCHEMA', at, 'StateWriteDef 必须是对象'); return null; }
  unknownKeys(ctx, wr, at, ['id', 'res', 'op', 'value', 'on', 'phase', 'when', 'gate', 'role', 'icd',
    'clamp', 'thisHit', 'attribution', 'anyChr', 'oncePerAction', 'why', 'legacyRule', 'note'], 'C17');
  ctx.stats.stateWrites++;

  const id = stringField(ctx, wr, 'id', at);
  const res = stringField(ctx, wr, 'res', at);
  if (res && !indexes.resourceIds.has(res)) ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id`);
  if (id && res && !new RegExp(`^${escapeRegExp(res)}#(set|add|take|clear)\\d+$`).test(id)) {
    ctx.err('SCHEMA', `${at}.id`, `id 必须是「${res}#<op><n>」（op ∈ set/add/take/clear；当前 "${id}"）`);
  }
  const kind = indexes.resourceKinds.get(res);
  const op = enumField(ctx, wr, 'op', at, STATE_WRITE_OPS, { code: 'C17' });
  if (op && id && res && !new RegExp(`^${escapeRegExp(res)}#${op}\\d+$`).test(id)) {
    ctx.err('C17', `${at}.id`, `op="${op}" 与 id 后缀不一致（id 必须写 #${op}<n>）`);
  }

  const on = stringField(ctx, wr, 'on', at);
  if (on && Array.isArray(ctx.opts.eventEnum) && !ctx.opts.eventEnum.includes(on)) {
    ctx.err('SCHEMA', `${at}.on`, `on="${on}" 不在引擎事件表（${ctx.opts.eventEnum.join(' / ')}）`);
  }
  enumField(ctx, wr, 'phase', at, PHASES);
  objectField(ctx, wr, 'when', at, { optional: true });
  // B5a：set 写点的 icd（引擎 `_steps` 的 icd 门对 set 同样生效；漏同步会让模型与引擎的“这条何时能再触发”不一致）。
  numberField(ctx, wr, 'icd', at, { optional: true, min: 0 });
  // ★ dmg-jingran-yinghuo（2026-12-12）：`oncePerAction` = 「每次施放只触发一次」的规则级门（旧 `rules[].oncePerAction`）
  //   —— 与 source/consumer 同名字段同一口径；写点漏搬会让「施放时开窗/置层」变成「每击都写」。
  boolField(ctx, wr, 'oncePerAction', at, { optional: true });
  arrayField(ctx, wr, 'gate', at, { optional: true }).forEach((g, i) => {
    if (typeof g !== 'string' || !g.trim()) ctx.err('SCHEMA', `${at}.gate[${i}]`, '门必须是表达式字符串');
    else checkExprRefs(ctx, g, `${at}.gate[${i}]`, keysOfRes(indexes, res));
  });
  if (present(wr.role)) {
    // role 只对时刻类资源（窗口/时刻戳）有意义，指向「这条写点是开窗/续期/关窗/纯记录」。
    if (kind !== 'window' && kind !== 'form') {
      ctx.err('C17', `${at}.role`, `role 只允许写在 kind=window|form 的目标上（当前 kind="${kind}"）`);
    } else {
      enumField(ctx, wr, 'role', at, STATE_WRITE_ROLES, { code: 'C17' });
    }
  }

  // 写值：clear 不带值；add/take 只能给数值目标；set 按目标 kind 定类型（flag 布尔 / 数值）。
  if (op === 'clear') {
    if (present(wr.value)) ctx.err('C17', `${at}.value`, 'op="clear" 不写 value（清零/置 false 由 op 表达）');
  } else if (op === 'add' || op === 'take') {
    if (kind === 'flag') {
      ctx.err('C8', `${at}.op`, `flag 资源不得做相对写（op="${op}"）—— 布尔只有 set/clear（INV-10）`);
    }
    const value = objectField(ctx, wr, 'value', at, { allowed: ['mode', 'value'], code: 'C17' });
    if (value) {
      const vm = enumField(ctx, value, 'mode', `${at}.value`, ['const', 'expr'], { code: 'C17' });
      if (vm === 'const') numberField(ctx, value, 'value', `${at}.value`, { code: 'C17', min: 0 });
      else if (vm === 'expr') {
        const expr = stringField(ctx, value, 'value', `${at}.value`, { code: 'C17' });
        if (expr) checkExprRefs(ctx, expr, `${at}.value.value`, keysOfRes(indexes, res));
      }
    }
  } else if (op === 'set') {
    const value = objectField(ctx, wr, 'value', at, { allowed: ['mode', 'value', 'inputs'], code: 'C17' });
    if (value) {
      const vm = enumField(ctx, value, 'mode', `${at}.value`, ['const', 'expr'], { code: 'C17' });
      if (vm === 'const') {
        if (kind === 'flag') {
          if (typeof value.value !== 'boolean') {
            ctx.err('C8', `${at}.value.value`,
              `flag 资源只能被布尔写（set 的 const 值必须是 true/false，当前 ${typeName(value.value)}:${JSON.stringify(value.value)}）—— INV-10 / F4`);
          }
        } else if (typeof value.value !== 'number' || !Number.isFinite(value.value)) {
          ctx.err('C17', `${at}.value.value`,
            `数值资源（kind="${kind}"）的 set 常量必须是有限数（当前 ${typeName(value.value)}:${JSON.stringify(value.value)}）`);
        }
      } else if (vm === 'expr') {
        const expr = stringField(ctx, value, 'value', `${at}.value`, { code: 'C17' });
        if (expr) {
          checkExprRefs(ctx, expr, `${at}.value.value`, keysOfRes(indexes, res));
          checkAmountInputs(ctx, value, `${at}.value`, expr, indexes);
          // 数值字面量表达式写进 flag 是「数值写」的伪装形态（如 set:"1"），F4 同口径拒绝。
          if (kind === 'flag' && /^[\s\d.]+$/.test(expr)) {
            ctx.err('C8', `${at}.value.value`, `flag 的 set 表达式是纯数字字面量（"${expr}"）—— 这是数值写，flag 只接受布尔（INV-10）`);
          }
        }
      }
    }
  }

  // clamp：只对数值目标的 set/add/take 有意义（防 0 链填超上限，如达妮娅黯核）。
  const clamp = objectField(ctx, wr, 'clamp', at, { optional: true, allowed: ['max', 'min'] });
  if (clamp) {
    if (kind === 'flag') ctx.err('C17', `${at}.clamp`, 'flag 资源不写 clamp（布尔没有区间）');
    if (present(clamp.max) && !isNum(clamp.max)) {
      if (typeof clamp.max !== 'string' || !clamp.max.trim()) ctx.err('C17', `${at}.clamp.max`, 'clamp.max 必须是数字或表达式字符串');
      else checkExprRefs(ctx, clamp.max, `${at}.clamp.max`, keysOfRes(indexes, res));
    }
    numberField(ctx, clamp, 'min', `${at}.clamp`, { optional: true, min: 0 });
  }
  boolField(ctx, wr, 'thisHit', at, { optional: true });
  checkAnyChrField(ctx, wr, at);
  checkAttribution(ctx, wr, at);
  stringField(ctx, wr, 'why', at);
  stringField(ctx, wr, 'note', at, { optional: true, allowEmpty: true });
  if (present(wr.legacyRule) && !Number.isInteger(wr.legacyRule)) {
    ctx.err('SCHEMA', `${at}.legacyRule`, 'legacyRule 必须是整数（原 rules[] 下标）或 null');
  }
  return { id, res, op, at };
}

/** v2（B1c 缺口 12）：无资源对象的手填列（旧 DATA_AXIS_RES_COL 找不到同名 res 时）。 */
function validateManualField(ctx, mf, at, indexes) {
  if (!isObj(mf)) { ctx.err('SCHEMA', at, 'ManualFieldDef 必须是对象'); return null; }
  unknownKeys(ctx, mf, at, ['id', 'chr', 'label', 'kind', 'unit', 'hint', 'why', 'source'], 'C24');
  ctx.stats.manualFields++;
  const id = stringField(ctx, mf, 'id', at, { code: 'C24' });
  const chr = stringField(ctx, mf, 'chr', at, { code: 'C24' });
  const label = stringField(ctx, mf, 'label', at, { code: 'C24' });
  stringField(ctx, mf, 'why', at, { code: 'C24' });
  enumField(ctx, mf, 'kind', at, MANUAL_FIELD_KINDS, { code: 'C24' });
  for (const k of ['unit', 'hint', 'source']) stringField(ctx, mf, k, at, { optional: true });
  if (id && chr && id !== `${chr}.resCol`) {
    ctx.err('C24', `${at}.id`, `id 必须是「${chr}.resCol」（当前 "${id}"）—— 一条角色只有一个「本次消耗」手填列`);
  }
  // C24：同名必须收敛到资源（C11 的硬化版）—— 同一角色既有资源又有手填列 = 双入口。
  if (label && chr) {
    for (const [rid, meta] of indexes.resourceMeta) {
      if (meta.chr === chr && meta.label === label) {
        ctx.err('C24', `${at}.label`,
          `手填列 "${label}" 与资源 ${rid} 同名 —— 同名必须收敛成资源的 ui.resCol（C11：一个真值一个入口）`);
      }
    }
  }
  return { id, label, at };
}

/** v2（B1c 缺口 6）：旧 DATA_RES_GAIN —— normal/coop 两支 + 窗口规则。 */
function validateResGain(ctx, rg, at, indexes, bundleChr) {
  if (!isObj(rg)) { ctx.err('SCHEMA', at, 'ResGainDef 必须是对象'); return null; }
  unknownKeys(ctx, rg, at, ['id', 'res', 'cap', 'auto', 'branches', 'window', 'why'], 'C23');
  ctx.stats.resGain++;
  const id = stringField(ctx, rg, 'id', at, { code: 'C23' });
  const res = stringField(ctx, rg, 'res', at, { code: 'C23' });
  if (id && bundleChr && id !== `${bundleChr}#resGain`) {
    ctx.err('C23', `${at}.id`, `id 必须是「${bundleChr}#resGain」（当前 "${id}"）`);
  }
  const kind = res ? indexes.resourceKinds.get(res) : undefined;
  if (res && !indexes.resourceIds.has(res)) {
    ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id —— 韶光这类生成链必须在同一包里`);
  } else if (res && !NUMERIC_KINDS.includes(kind)) {
    ctx.err('C23', `${at}.res`, `res="${res}" 的 kind="${kind}" 不是数值资源 —— 生成规则只能挂数值资源`);
  }
  numberField(ctx, rg, 'cap', at, { code: 'C23', positive: true });
  boolField(ctx, rg, 'auto', at, { optional: true });
  stringField(ctx, rg, 'why', at, { optional: true });
  const branches = arrayField(ctx, rg, 'branches', at, { code: 'C23' });
  if (branches.length === 0) ctx.err('C23', `${at}.branches`, 'branches 必须非空（normal / coop 至少一支）');
  const seen = new Set();
  branches.forEach((b, i) => {
    const bAt = `${at}.branches[${i}]`;
    if (!isObj(b)) { ctx.err('C23', bAt, '分支必须是对象 {kind, amount, icd?, why}'); return; }
    unknownKeys(ctx, b, bAt, ['kind', 'amount', 'icd', 'why'], 'C23');
    const bk = enumField(ctx, b, 'kind', bAt, RES_GAIN_BRANCHES, { code: 'C23' });
    if (bk) {
      if (seen.has(bk)) ctx.err('C23', `${bAt}.kind`, `分支 kind="${bk}" 重复（每支只能一条：normal = 属性伤害、coop = 协同攻击）`);
      seen.add(bk);
    }
    const amount = objectField(ctx, b, 'amount', bAt, { allowed: ['mode', 'value'], code: 'C23' });
    if (amount) {
      const am = enumField(ctx, amount, 'mode', `${bAt}.amount`, ['const', 'expr'], { code: 'C23' });
      if (am === 'const') numberField(ctx, amount, 'value', `${bAt}.amount`, { code: 'C23', min: 0 });
      else if (am === 'expr') {
        const expr = stringField(ctx, amount, 'value', `${bAt}.amount`, { code: 'C23' });
        if (expr) checkExprRefs(ctx, expr, `${bAt}.amount.value`, keysOfRes(indexes, res));
      }
    }
    numberField(ctx, b, 'icd', bAt, { code: 'C23', optional: true, min: 0 });
    stringField(ctx, b, 'why', bAt, { code: 'C23' });
  });
  const win = objectField(ctx, rg, 'window', at, { optional: true, allowed: ['on', 'icd', 'dur', 'why'], code: 'C23' });
  if (win) {
    arrayField(ctx, win, 'on', `${at}.window`, { code: 'C23' }).forEach((v, i) => {
      if (typeof v !== 'string' || !v.trim()) ctx.err('C23', `${at}.window.on[${i}]`, '窗口触发技能必须是非空字符串');
    });
    numberField(ctx, win, 'dur', `${at}.window`, { code: 'C23', positive: true });
    numberField(ctx, win, 'icd', `${at}.window`, { code: 'C23', optional: true, min: 0 });
    stringField(ctx, win, 'why', `${at}.window`, { code: 'C23' });
  }
  return { id, res, at };
}

function validateAnomaly(ctx, anm, at, indexes) {
  if (!isObj(anm)) { ctx.err('SCHEMA', at, 'AnomalyDef 必须是对象'); return null; }
  unknownKeys(ctx, anm, at, ['id', 'res', 'source', 'kind', 'resolveBy', 'blockingRule', 'sigKeys',
    'pinAllowed', 'targetScoped', 'ui']);
  ctx.stats.anomalies++;

  const id = stringField(ctx, anm, 'id', at);
  const res = stringField(ctx, anm, 'res', at);
  if (res && !indexes.resourceIds.has(res)) ctx.err('REF', `${at}.res`, `res="${res}" 不是本模型声明过的资源 id`);
  if (id && res && !new RegExp(`^${escapeRegExp(res)}#anm\\d*$`).test(id)) {
    ctx.err('SCHEMA', `${at}.id`, `id 必须是「${res}#anm」（当前 "${id}"）`);
  }
  const source = stringField(ctx, anm, 'source', at, { optional: true });
  if (source && !indexes.sourceIds.has(source)) {
    ctx.err('REF', `${at}.source`, `source="${source}" 不是本模型声明过的来源 id —— 混合来源必须挂来源，不挂资源（§3.6）`);
  }
  enumField(ctx, anm, 'kind', at, ANOMALY_KINDS);
  enumField(ctx, anm, 'resolveBy', at, RESOLVE_BY);

  const blocking = objectField(ctx, anm, 'blockingRule', at, { allowed: BLOCKING_KEYS });
  if (blocking) {
    const filled = BLOCKING_KEYS.filter((k) => present(blocking[k]));
    if (filled.length === 0) ctx.err('SCHEMA', `${at}.blockingRule`, `至少要写一条阻塞判据（${BLOCKING_KEYS.join(' / ')}）`);
    for (const k of filled) {
      if (typeof blocking[k] !== 'string' || !blocking[k].trim()) ctx.err('SCHEMA', `${at}.blockingRule.${k}`, `${k} 必须是非空字符串`);
    }
  }
  const sig = arrayField(ctx, anm, 'sigKeys', at);
  if (sig.length === 0) ctx.err('SCHEMA', `${at}.sigKeys`, 'sigKeys 必须非空（事件指纹键；默认含 skill/known/actual/cap/ambiguous/param/resVintage）');
  sig.forEach((k, i) => { if (typeof k !== 'string' || !k.trim()) ctx.err('SCHEMA', `${at}.sigKeys[${i}]`, '指纹键必须非空字符串'); });
  if (sig.length && !sig.includes('resVintage')) {
    ctx.warn('W_SIG', `${at}.sigKeys`, '指纹缺 resVintage —— 上游生成量变化时旧确认不会失效（§3.12）');
  }
  boolField(ctx, anm, 'pinAllowed', at);
  boolField(ctx, anm, 'targetScoped', at);
  const ui = objectField(ctx, anm, 'ui', at, { optional: true, allowed: ['rowBadge', 'barText'] });
  if (ui) {
    stringField(ctx, ui, 'rowBadge', `${at}.ui`, { optional: true });
    stringField(ctx, ui, 'barText', `${at}.ui`, { optional: true });
  }
  return { id, res, at };
}

// ────────────────────────────────────────────────────────────── 跨实体规则

function checkCrossRules(ctx, indexes) {
  // C2：gen 与「有没有未知来源」双向一致（只对数值资源；窗口的开关不是生成，flag 的写原语不在实体集里）。
  for (const [rid, meta] of indexes.resourceMeta) {
    const { at, kind, gen } = meta;
    const srcs = indexes.sourcesByRes.get(rid) || [];
    const consumers = indexes.consumersByRes.get(rid) || [];
    const writes = indexes.writesByRes.get(rid) || [];
    if (kind === 'window' && srcs.length) {
      ctx.err('SCHEMA', `${at}`, `窗口资源不得声明 SourceDef（当前挂 ${srcs.length} 条）—— 开窗走 opens[] 与 StateWriteDef.role="open"（§3.2b）`);
    }
    if (kind === 'window') {
      // C25：窗口的 opens[] 必须至少有一条对应的开窗写点，且每条开窗写点都必须指向窗口资源。
      //  ★ 开窗写点 = role "open" 或 "refresh"：保留式/条件式写法（`max(res.k, t + N)`、`t <= res.k ? res.k : t + N`）
      //    在窗已过期时同样开窗、窗内不刷新 —— 它的 StateWriteDef 一样带事件（on/phase/when），引擎有处可挂。
      const openWrites = writes.filter((w) => w.role === 'open' || w.role === 'refresh');
      const opens = Array.isArray(meta.opens) ? meta.opens.length : 0;
      if (opens > 0 && openWrites.length === 0) {
        ctx.err('C25', `${at}.opens`, `窗口写了 ${opens} 条 opens[]，但没有任何 StateWriteDef 的 role="open"/"refresh" —— 开窗点必须逐条落到写原语上（否则引擎无事件可挂）`);
      }
    }
    if (kind === 'flag') {
      for (const s of srcs) {
        ctx.err('C8', `${s.at}`, `flag 资源不得被数值写（${rid} 是布尔状态）—— 置位/清位请走 set/clear，不产生成量（§3.15 C8 · INV-10）`);
      }
      for (const u of consumers) {
        if (u.mode && u.mode !== 'clear') {
          ctx.err('C8', `${u.at}`, `flag 资源只允许 mode="clear" 的消耗（当前 "${u.mode}"）—— flag 不参与数值扣减（INV-10）`);
        }
      }
      for (const w of writes) {
        if (w.op === 'add' || w.op === 'take') {
          ctx.err('C8', `${w.at}`, `flag 资源不得做相对写（op="${w.op}"）—— 布尔只有 set/clear（INV-10）`);
        }
      }
    }
    if (NUMERIC_KINDS.includes(kind)) {
      const unknownSrc = srcs.filter((s) => s.mode === 'unknown' || s.mode === 'param');
      if (gen === 'unknown' && unknownSrc.length === 0) {
        ctx.err('C2', `${at}.determinism`,
          `gen="unknown" 但没有任何 amount.mode=unknown|param 的来源 —— 声明说「生成量未知」却点不出未知在哪一条（§3.15 C2 双向）`);
      }
      if (gen === 'known' && unknownSrc.length > 0) {
        ctx.err('C2', `${at}.determinism`,
          `gen="known" 却挂了 ${unknownSrc.length} 条未知来源（${unknownSrc.map((s) => s.id || s.at).join('、')}）—— 聚合确定性会被来源推翻（§3.15 C2 双向）`);
      }
      if (gen === 'na') {
        ctx.err('C2', `${at}.determinism`, `kind="${kind}" 是数值资源，不能 gen="na"（na = 无生成机制，只给窗口/纯态实体）`);
      }
      if (gen === 'param' && !srcs.some((s) => s.mode === 'param')) {
        ctx.err('C2', `${at}.determinism`,
          'gen="param" 但没有任何 amount.mode=param 的来源 —— 「公式已知、外参缺失」必须点在具体来源上（§3.8 四值区分）');
      }
    }
  }

  // C14 反向 + 死输入（告警）：声明的轴级输入必须有人读。
  const used = new Set([...indexes.axisCalls.map((c) => c.key), ...indexes.unknownInputs.map((u) => u.key)]);
  for (const key of indexes.axisKeys) {
    if (!used.has(key)) {
      ctx.warn('W14', `axisInputs.${key}`, `声明了但全模型没有读它（axisVal/unknownInput 都没出现）—— 这个输入框是摆设（§4.3 死输入）`);
    }
  }

  // readers 里用 id 引用的读者必须存在。
  for (const ref of indexes.readerRefs) {
    if (!indexes.passiveIds.has(ref.id)) {
      ctx.err('REF', ref.at, `读者 id "${ref.id}" 不在 passives 里 —— 引用悬空等于这条资源没有读者`);
    }
  }

  // C7（告警）：无 UI 入口、无来源、无写入、无读者的死资源。
  // B5a：带 engineGain / inputOnly / param 证据标记的「模型不接管写入」资源不是死资源（标记本身要过 C2 校验）。
  for (const [rid, meta] of indexes.resourceMeta) {
    const { at, kind, ui } = meta;
    if (kind === 'window' || kind === 'internal') continue;
    if (ui && (present(ui.internal) && ui.internal === true)) continue;
    if (meta.external) continue;
    const hasUi = ui && ['rowField', 'axisField', 'axisKey', 'resCol', 'condTerm'].some((k) => present(ui[k]) && String(ui[k]).trim());
    const srcs = indexes.sourcesByRes.get(rid) || [];
    const writes = indexes.writesByRes.get(rid) || [];
    const readers = indexes.readerCount.get(rid) || 0;
    if (!hasUi && srcs.length === 0 && writes.length === 0 && readers === 0) {
      ctx.warn('C7', at, `既没有 UI 入口、也没有自动来源/写点与读者 —— 死资源（§3.15 C7 / I1）；确属内部簿记请标 kind="internal"`);
    }
  }

  // 池资源的 resName 必须唯一绑定（同一个名字两处声明 ⇒ 引擎按 label 对齐时会取到别人）。
  const poolNames = new Map();
  for (const [rid, meta] of indexes.resourceMeta) {
    const name = meta.poolResName;
    if (!name) continue;
    if (poolNames.has(name)) {
      ctx.err('C9', `${meta.at}.pool.resName`, `resName="${name}" 与 ${poolNames.get(name)} 撞名（一个 resName 只能绑一条池资源）`);
    } else {
      poolNames.set(name, rid);
    }
  }
}

// ────────────────────────────────────────────────────────────── 主入口

export function validateModel(doc, options = {}) {
  const ctx = newCtx(options);
  if (!isObj(doc)) {
    ctx.err('SCHEMA', '', '模型包必须是对象 { version, chr, axisInputs, resources, stateWrites, sources, consumers, passives, anomalies }');
    return finish(ctx, null);
  }
  unknownKeys(ctx, doc, '', ['version', 'chr', 'scope', 'whenSet', 'instantiate', 'note', 'axisInputs', 'resources',
    'stateWrites', 'sources', 'consumers', 'passives', 'anomalies', 'manualFields', 'resGain']);
  const version = present(doc.version) ? doc.version : SCHEMA_VERSION;
  if (version !== SCHEMA_VERSION) {
    ctx.err('SCHEMA', 'version', `版本必须是 ${SCHEMA_VERSION}（当前 ${JSON.stringify(doc.version)}）`);
  }

  // C22：通用块（旧 DATA_STATES_GENERIC）自成一包；角色包不得带通用字段。
  const scope = present(doc.scope) ? enumField(ctx, doc, 'scope', '', BUNDLE_SCOPES, { code: 'C22' }) : 'character';
  if (scope === 'generic') {
    ctx.stats.generic++;
    stringField(ctx, doc, 'whenSet', '', { code: 'C22', optional: true });
    const inst = present(doc.instantiate) ? enumField(ctx, doc, 'instantiate', '', INSTANTIATES, { code: 'C22' }) : '';
    if (!String(doc.whenSet || '').trim() && !inst) {
      ctx.err('C22', '', 'scope="generic" 的包必须写 whenSet（套装 id）或 instantiate（逐穿戴者/归块主）—— 否则不知道实例化成谁的 st');
    }
    if (present(doc.instantiate) && !inst) {
      ctx.err('C22', 'instantiate', `instantiate 必须是 ${INSTANTIATES.join(' / ')}`);
    }
  } else {
    for (const k of ['whenSet', 'instantiate']) {
      if (present(doc[k])) ctx.err('C22', k, `${k} 只允许写在 scope="generic" 的包上（角色包不该有套装条件包字段）`);
    }
  }

  const axisList = arrayField(ctx, doc, 'axisInputs', '', { optional: true });
  const axisKeys = validateAxisInputs(ctx, axisList);

  const resources = arrayField(ctx, doc, 'resources', '');
  // 通用块允许「只有乘区/追加段规则、没有资源」的形态（≠角色包：角色包必须声明资源）。
  if (resources.length === 0 && scope !== 'generic') ctx.err('SCHEMA', 'resources', '至少要声明一条 ResourceDef');

  // 先建索引（容忍残缺：索引里只放类型正确的字段），再逐条校验。
  const indexes = {
    resourceIds: new Set(),
    resourceKinds: new Map(),
    resourceChr: new Map(),
    keysByChr: new Map(),
    allKeys: new Set(),
    resourceMeta: new Map(),
    sourceIds: new Set(),
    sourcesByRes: new Map(),
    consumersByRes: new Map(),
    writesByRes: new Map(),
    passiveIds: new Set(),
    readerRefs: [],
    readerCount: new Map(),
    axisKeys,
    axisCalls: [],
    unknownInputs: [],
  };
  resources.forEach((d) => {
    if (!isObj(d)) return;
    if (typeof d.id === 'string' && d.id.trim()) {
      indexes.resourceIds.add(d.id);
      if (typeof d.kind === 'string') indexes.resourceKinds.set(d.id, d.kind);
    }
    if (typeof d.chr !== 'string' || !d.chr.trim() || typeof d.key !== 'string' || !d.key.trim()) return;
    indexes.resourceChr.set(d.id, d.chr);
    indexes.allKeys.add(d.key);
    if (!indexes.keysByChr.has(d.chr)) indexes.keysByChr.set(d.chr, new Set());
    indexes.keysByChr.get(d.chr).add(d.key);
  });

  resources.forEach((def, i) => {
    const at = `resources[${i}]`;
    const meta = validateResource(ctx, def, at, indexes);
    if (!meta || !meta.id) return;
    indexes.resourceMeta.set(meta.id, {
      at, kind: meta.kind, ui: isObj(def.ui) ? def.ui : null,
      chr: typeof def.chr === 'string' ? def.chr : undefined,
      label: typeof def.label === 'string' ? def.label : undefined,
      gen: isObj(def.determinism) ? def.determinism.gen : undefined,
      poolResName: isObj(def.pool) ? def.pool.resName : undefined,
      opens: Array.isArray(def.opens) ? def.opens : null,
      external: (typeof def.engineGain === 'string' && def.engineGain !== '') || def.inputOnly === true || def.param === true,
    });
    indexes.readerCount.set(meta.id, Array.isArray(def.readers) ? def.readers.length : 0);
  });

  // 写原语（v2）：set/add/take/clear 的唯一归宿。
  const stateWrites = arrayField(ctx, doc, 'stateWrites', '', { optional: true });
  stateWrites.forEach((wr, i) => {
    const m = validateStateWrite(ctx, wr, `stateWrites[${i}]`, indexes);
    if (!m || !m.res) return;
    if (!indexes.writesByRes.has(m.res)) indexes.writesByRes.set(m.res, []);
    indexes.writesByRes.get(m.res).push({ id: m.id, at: m.at, op: m.op, role: isObj(wr) ? wr.role : undefined });
  });

  // 来源：先收集 id，再逐条校验（id 冲突/悬空都能点到）。
  const sources = arrayField(ctx, doc, 'sources', '', { optional: true });
  const srcMetas = sources.map((src, i) => validateSource(ctx, src, `sources[${i}]`, indexes));
  srcMetas.forEach((m, i) => {
    if (!m || !m.id) return;
    if (indexes.sourceIds.has(m.id)) ctx.err('SCHEMA', `${m.at}.id`, `来源 id "${m.id}" 重复`);
    indexes.sourceIds.add(m.id);
    if (!m.res) return;
    const amount = isObj(sources[i]) && isObj(sources[i].amount) ? sources[i].amount : {};
    if (!indexes.sourcesByRes.has(m.res)) indexes.sourcesByRes.set(m.res, []);
    indexes.sourcesByRes.get(m.res).push({ id: m.id, at: m.at, mode: amount.mode });
  });

  const consumers = arrayField(ctx, doc, 'consumers', '', { optional: true });
  const useMetas = consumers.map((use, i) => validateConsumer(ctx, use, `consumers[${i}]`, indexes));
  useMetas.forEach((m) => {
    if (!m || !m.res) return;
    if (!indexes.consumersByRes.has(m.res)) indexes.consumersByRes.set(m.res, []);
    indexes.consumersByRes.get(m.res).push({ id: m.id, at: m.at, mode: m.mode });
  });

  const passives = arrayField(ctx, doc, 'passives', '', { optional: true });
  const pasMetas = passives.map((pas, i) => validatePassive(ctx, pas, `passives[${i}]`, indexes));
  pasMetas.forEach((m) => { if (m && m.id) indexes.passiveIds.add(m.id); });

  const anomalies = arrayField(ctx, doc, 'anomalies', '', { optional: true });
  anomalies.forEach((anm, i) => validateAnomaly(ctx, anm, `anomalies[${i}]`, indexes));

  // v2：无资源对象的手填列 + 旧 DATA_RES_GAIN 实体
  const manualFields = arrayField(ctx, doc, 'manualFields', '', { optional: true });
  manualFields.forEach((mf, i) => validateManualField(ctx, mf, `manualFields[${i}]`, indexes));
  if (present(doc.resGain)) {
    validateResGain(ctx, doc.resGain, 'resGain', indexes, typeof doc.chr === 'string' ? doc.chr : '');
  }

  // 表达式级 C14：axisVal('<key>') 与 unknownInput 都要有输入口。
  const { calls, inputs } = collectAxisReads(doc);
  indexes.axisCalls = calls;
  indexes.unknownInputs = inputs;
  for (const c of calls) {
    if (!axisKeys.has(c.key)) {
      ctx.err('C14', c.at,
        `表达式读了 axisVal('${c.key}')，但 axisInputs 里没有同名字段（对应现库 DATA_AXIS_FIELDS._axis.fields）—— `
        + '用户没有输入口，那个默认 0 永远改不了（118 §B1「未知量走轴级输入」）');
    }
  }
  for (const u of inputs) {
    if (!axisKeys.has(u.key)) {
      ctx.err('C14', u.at, `amount.unknownInput="${u.key}" 没有在 axisInputs 声明 —— 未知量必须给输入口（§3.15 C14）`);
    }
  }

  checkCrossRules(ctx, indexes);
  return finish(ctx, doc);
}

function finish(ctx, doc) {
  const codes = [...new Set(ctx.errors.map((e) => e.code))].sort();
  return {
    ok: ctx.errors.length === 0,
    schema: SCHEMA_VERSION,
    errors: ctx.errors,
    warnings: ctx.warnings,
    warnCodes: [...new Set(ctx.warnings.map((w) => w.code))].sort(),
    counts: { ...ctx.stats },
    codes,
    hasDoc: isObj(doc),
  };
}

// ────────────────────────────────────────────────────────────── 示例包（仅自证/文档，不得接生产）

/**
 * 六实体齐备的示例：卡卡罗（残忍 / 杀意 / 杀戮武装窗口）· 坎特蕾拉（迷离 / 蜃境窗口）
 * · 穗穗（芳菲信：未知生成 + 池 + 阈值读者 + 异常）· 卜灵（阴阳相生 flag）· 西格莉卡（句点 / 符文 max 表达式）。
 * 形状逐条对齐 pilot（lane-dmg-res-p0-3）与总账 §3.2/§3.2b/§3.3–§3.6 的示例。
 */
export const SAMPLE_MODEL = deepFreeze({
  version: 2,
  scope: 'character',
  chr: '示例',
  axisInputs: [
    { key: 'ssFfxHit', type: 'number', def: 0, min: 0, max: 600, note: '芳菲信：普攻·濯雨时/重击·濯雨时命中回复的单次量（原文未给 ⇒ 默认 0）' },
    { key: 'ktlMist', type: 'number', def: 0, min: 0, max: 5, note: '迷离：制造幻影命中回复的单次量（原文未给 ⇒ 默认 0）' },
  ],
  resources: [
    {
      id: '卡卡罗.残忍', chr: '卡卡罗', key: '残忍', label: '残忍',
      kind: 'count', max: { mode: 'const', value: 3 }, init: { mode: 'full' }, unit: '点',
      unlock: { chainMin: 0 },
      determinism: { gen: 'known', why: '共鸣技能灭杀指令命中 +1（原文给数）；杀戮武装窗内禁获由 gate 表达' },
      scope: 'self',
      readers: [],
      noReaderWhy: '残忍只用于技能替换与消耗记账，不进任何乘区（W-01：不足也不 gate 技能）',
      ui: { rowField: 'ccCruel', hint: '填 0 = 从 0 起' },
      legacy: { shape: 'gen,genWhy,init,label,max,note', ruleIndexes: [3] },
    },
    {
      id: '卡卡罗.杀意', chr: '卡卡罗', key: '杀意', label: '杀意',
      kind: 'count', max: { mode: 'const', value: 5 }, init: { mode: 'zero' },
      unlock: { chainMin: 0 },
      determinism: { gen: 'known', why: '杀戮武装状态下普攻狂噬影狱命中 +1（原文给数）' },
      scope: 'self', readers: [], noReaderWhy: '杀意只用于重击「死告」的替换条件，无乘区读者',
      ui: { rowField: 'ccKill' },
    },
    {
      // v2 StackDef：层数资源的时长/衰减语义（旧 stack.dur / stack.decay）
      id: '卡卡罗.剑势', chr: '卡卡罗', key: '剑势', label: '剑势层数',
      kind: 'stack', max: { mode: 'const', value: 3 }, init: { mode: 'zero' }, unit: '层',
      stack: { dur: { mode: 'const', value: 6 }, decay: 'refresh' },
      determinism: { gen: 'known', why: '剑势由「任意角色命中」+1 叠层（原文给数）；每次刷新整窗 6 秒' },
      scope: 'team', readers: ['卡卡罗.剑势#pas1', '卡卡罗.剑势#pas2'],
      ui: { rowField: 'ccSword' },
    },
    {
      // v2 FormDef：冷却型时刻戳（读法 t >= res.x），不是窗口——「收窄」后不该被升 WindowDef
      id: '卡卡罗.斩击Icd', chr: '卡卡罗', key: '斩击Icd', label: '斩击下次可触发时刻',
      kind: 'form', init: { mode: 'const', value: -99 },
      form: { role: 'icd' },
      determinism: { gen: 'known', why: '冷却记账：命中时写 t+4，读法 t >= res.斩击Icd；没有「窗内」语义' },
      scope: 'self', readers: [], noReaderWhy: '冷却戳只作门控，没有乘区读者',
      ui: { rowField: 'kkIcd' },
    },
    {
      id: '卡卡罗.kkSAUntil', chr: '卡卡罗', key: 'kkSAUntil', label: '杀戮武装截止时刻',
      kind: 'window', max: 9999, init: { mode: 'const', value: -99 },
      determinism: { gen: 'known', why: '窗口由变01 显式开窗，没有生成量（不产「生成未知」异常）' },
      scope: 'self', readers: [], noReaderWhy: '窗口由规则读 res.kkSAUntil 判窗内，没有阈值读者',
      opens: [{ on: 'hit', when: { skill: '变01' }, dur: 11 }], refresh: 'reset', close: { when: 'expire' },
      legacy: { shape: 'max,init,note', ruleIndexes: [] },
    },
    {
      id: '坎特蕾拉.迷离', chr: '坎特蕾拉', key: '迷离', label: '迷离',
      kind: 'count', max: { mode: 'const', value: 5 }, init: { mode: 'full' },
      determinism: { gen: 'unknown', why: '制造幻影命中「回复【迷离】」（skill[0]）单次量原文未给 ⇒ 轴级输入 ktlMist，默认 0' },
      scope: 'self', readers: [], noReaderWhy: '迷离只作为浮潜幻海的可用条件，无乘区读者',
      ui: { rowField: 'ktlMistRow' },
    },
    {
      id: '坎特蕾拉.ktlShelUntil', chr: '坎特蕾拉', key: 'ktlShelUntil', label: '蜃境截止时刻',
      kind: 'window', max: 9999, init: { mode: 'const', value: -99 },
      determinism: { gen: 'known', why: '窗口由浮潜幻海开窗；原文「不会重新进入蜃境状态」= refresh:keep' },
      scope: 'self', readers: [], noReaderWhy: '窗口由规则读 res.ktlShelUntil 判窗内',
      opens: [{ on: 'hit', when: { skill: 'z11' }, dur: 8 }], refresh: 'keep',
      close: { when: 'cond', cond: 'res.迷离 === 0' },
    },
    {
      id: '穗穗.ffx', chr: '穗穗', key: 'ffx', label: '芳菲信',
      kind: 'energy', max: { mode: 'const', value: 600 }, init: { mode: 'full' }, unit: '点',
      unlock: { chainMin: 0 },
      determinism: { gen: 'unknown', why: '普攻·濯雨时/重击·濯雨时命中「回复【芳菲信】」单次量原文未给 ⇒ 轴级输入 ssFfxHit，默认 0' },
      scope: 'self',
      pool: { skillPool: false },
      readers: ['穗穗.ffx#pas1'],
      ui: { rowField: 'ffx', axisKey: 'ssFfxHit', hint: '填 0 = 从 0 起' },
      legacy: { shape: 'gen,genWhy,init,label,max,note', ruleIndexes: [12, 13, 41] },
    },
    {
      id: '卜灵.阴阳相生', chr: '卜灵', key: '阴阳相生', label: '阴阳相生',
      kind: 'flag', init: { mode: 'const', value: false },
      determinism: { gen: 'known', why: '布尔状态由规则 set（少阳先写、阴阳相生后读），没有数值生成' },
      scope: 'self', readers: [], noReaderWhy: 'flag 只作技能替换条件，W-01 不 gate 技能',
      ui: { condTerm: '阴阳相生' },
    },
    {
      id: '西格莉卡.句点', chr: '西格莉卡', key: '句点', label: '句点',
      kind: 'count', max: { mode: 'const', value: 100 }, init: { mode: 'zero' },
      determinism: { gen: 'known', why: '符语本源 +50、我即语义清空（原文给数）' },
      scope: 'self', readers: [], noReaderWhy: '句点只驱动符文上限表达式，无阈值读者',
      ui: { rowField: 'xglDian' },
    },
    {
      id: '西格莉卡.符文', chr: '西格莉卡', key: '符文', label: '符文',
      kind: 'count', max: { mode: 'expr', value: 'res.句点 >= 50 ? 4 : 2' }, init: { mode: 'const', value: 2 },
      determinism: { gen: 'known', why: '符文 a11/s21/q01/q11 +1、符语本源 −2（原文给数）；上限按句点分档 = 表达式 max' },
      scope: 'self', readers: [], noReaderWhy: '符文只影响倍率池取用，无阈值读者',
      ui: { rowField: 'xglRune' },
    },
  ],
  sources: [
    {
      id: '卡卡罗.残忍#src1', res: '卡卡罗.残忍', on: 'hit', phase: 'after',
      when: { skills: ['e1', 'e2', 'e3'] }, gate: ['!form.杀戮武装'],
      amount: { mode: 'const', value: 1 }, per: 'hit',
      attribution: { by: 'self', scope: 'self' },
      why: '1301.json skill[2]「共鸣技能灭杀指令命中目标时，获得1点【残忍】」', legacyRule: 3,
    },
    {
      id: '卡卡罗.杀意#src1', res: '卡卡罗.杀意', on: 'hit', phase: 'after',
      when: { skills: ['a12'] }, gate: ['form.杀戮武装'],
      amount: { mode: 'const', value: 1 }, per: 'hit',
      attribution: { by: 'self', scope: 'self' },
      why: '1301.json skill[2]「普攻猎犬剑技·狂噬影狱命中目标时，回复1点【杀意】」', legacyRule: 5,
    },
    {
      id: '坎特蕾拉.迷离#src1', res: '坎特蕾拉.迷离', on: 'hit', phase: 'after',
      when: { skills: ['a11', 'e11'] },
      amount: { mode: 'unknown', unknownInput: 'ktlMist' }, per: 'hit',
      attribution: { by: 'self', scope: 'self' },
      why: '1607.json skill[0]「制造幻影命中目标时回复【迷离】」（单次量未给）', legacyRule: null,
    },
    {
      id: '穗穗.ffx#src1', res: '穗穗.ffx', on: 'hit', phase: 'after',
      when: { skills: ['a11', 'a21'] },
      amount: { mode: 'unknown', unknownInput: 'ssFfxHit' }, per: 'hit',
      attribution: { by: 'self', scope: 'self' },
      why: '原文「普攻·濯雨时、重击·濯雨时命中目标时回复【芳菲信】」（单次量未给）', legacyRule: 12,
    },
    {
      id: '西格莉卡.句点#src1', res: '西格莉卡.句点', on: 'hit', phase: 'pre',
      when: { skill: 'r1' },
      amount: { mode: 'const', value: 50 }, per: 'action',
      attribution: { by: 'self', scope: 'self' },
      why: '原文「施放符语本源时获得 50 点【句点】」', legacyRule: 41,
    },
    {
      id: '西格莉卡.符文#src1', res: '西格莉卡.符文', on: 'hit', phase: 'after',
      when: { skills: ['a11', 's21', 'q01', 'q11'] },
      amount: { mode: 'const', value: 1 }, per: 'hit',
      attribution: { by: 'self', scope: 'self' },
      why: '原文「…命中时获得 1 枚【符文】」', legacyRule: 44,
    },
    {
      // v2 anyChr 归属：队伍中任意角色命中都推进（收益仍记给持有者）
      id: '卡卡罗.剑势#src1', res: '卡卡罗.剑势', on: 'hit', phase: 'after',
      when: { skills: ['a11', 'z11'] }, anyChr: true,
      amount: { mode: 'const', value: 1 }, per: 'hit',
      attribution: { by: 'anyChr', scope: 'team' },
      why: '原文「附近队伍中的角色命中目标时，获得 1 层【剑势】」—— 触发面是任意角色，账记在持有者身上', legacyRule: 8,
    },
  ],
  consumers: [
    {
      id: '卡卡罗.残忍#use1', res: '卡卡罗.残忍', on: 'hit', phase: 'pre',
      when: { skill: 'z21' }, mode: 'fixed', amount: { mode: 'const', value: 3 },
      thisHit: false, attribution: { by: 'self', scope: 'self' },
      why: '1301.json「施放重击「仁慈」时，消耗3点【残忍】」', legacyRule: 4,
    },
    {
      id: '卡卡罗.杀意#use1', res: '卡卡罗.杀意', on: 'hit', phase: 'pre',
      when: { skill: 'z31' }, mode: 'fixed', amount: { mode: 'const', value: 5 },
      thisHit: false, attribution: { by: 'self', scope: 'self' },
      why: '1301.json「施放重击「死告」时，消耗5点【杀意】」', legacyRule: 6,
    },
    {
      id: '坎特蕾拉.迷离#use1', res: '坎特蕾拉.迷离', on: 'hit', phase: 'pre',
      when: { skill: 'z11' }, gate: ['chain >= 1'], icd: 1, mode: 'fixed', amount: { mode: 'const', value: 1 },
      attribution: { by: 'self', scope: 'self' },
      why: '1607.json「拥有【迷离】时，重击替换为浮潜幻海…」按 1 点起消耗记账；C1 起才可用，1 秒内不重复扣', legacyRule: 7,
    },
    {
      id: '穗穗.ffx#use1', res: '穗穗.ffx', on: 'hit', phase: 'pre',
      when: { skill: 'z21' }, mode: 'upTo', amount: { mode: 'const', value: 100 }, cap: 100,
      attribution: { by: 'self', scope: 'self' },
      why: '原文「施放共鸣解放时消耗【芳菲信】，每 1 点增加倍率」，单次最多计入 100 点', legacyRule: 13,
    },
    {
      id: '西格莉卡.句点#use1', res: '西格莉卡.句点', on: 'hit', phase: 'pre',
      when: { skill: 'r11' }, mode: 'clear',
      attribution: { by: 'self', scope: 'self' },
      why: '原文「我即语义：清空【句点】」', legacyRule: 42,
    },
    {
      id: '西格莉卡.符文#use1', res: '西格莉卡.符文', on: 'hit', phase: 'pre',
      when: { skill: 'z11' }, mode: 'upTo', amount: { mode: 'const', value: 2 }, cap: 4,
      attribution: { by: 'self', scope: 'self' },
      why: '原文「符语本源消耗至多 2 枚【符文】」', legacyRule: 45,
    },
  ],
  passives: [
    {
      id: '穗穗.ffx#pas1', res: '穗穗.ffx', kind: 'threshold', threshold: 300, cmp: '>=',
      zone: 'dmg', buffRef: 'ss_ffx_open', scope: 'self', duration: 8,
      why: '原文「【芳菲信】达到 300 点时进入…」', legacyRule: 14,
    },
    {
      // v2 非纯线性：per + min（满 N 层额外档）+ gate + 只对部分技能/登场生效
      id: '卡卡罗.剑势#pas1', res: '卡卡罗.剑势', kind: 'linear', per: 0.05, min: 2,
      gate: ['chain >= 1'], onlySkills: ['z11', 'z21'], presence: 'onfield', elemType: '导电',
      zone: 'atk', scope: 'team', duration: 6,
      why: '原文「满 2 层起，共鸣技能/重击每层攻击 +5%（登场角色）」；满 2 层档 = per × min', legacyRule: 9,
    },
    {
      // v2 conditional：条件成立给固定值（不随层数放大）
      id: '卡卡罗.剑势#pas2', res: '卡卡罗.剑势', kind: 'conditional', value: 0.2,
      gate: ['res.剑势 >= 3'], who: '卡卡罗', zone: 'dmg', scope: 'self',
      why: '原文「满 3 层时，全伤害加深 20%」（固定值，不随层数线性放大）', legacyRule: 10,
    },
  ],
  stateWrites: [
    {
      id: '卡卡罗.残忍#set1', res: '卡卡罗.残忍', op: 'set', value: { mode: 'const', value: 3 },
      on: 'hit', phase: 'pre', when: { skill: 'z21' }, gate: ['chain >= 0'],
      attribution: { by: 'self', scope: 'self' },
      why: '重击「仁慈」施放时把【残忍】写成 3（覆盖式，不是 +3）', legacyRule: 4,
    },
    {
      id: '卡卡罗.剑势#add1', res: '卡卡罗.剑势', op: 'add', value: { mode: 'const', value: 1 },
      on: 'hit', phase: 'after', when: { skills: ['a11'] }, anyChr: true,
      attribution: { by: 'anyChr', scope: 'team' },
      why: '相对写：+1 层（add/take 是给同拍派生与转移预的原语，flag 不得使用）', legacyRule: 8,
    },
    {
      id: '卡卡罗.kkSAUntil#set1', res: '卡卡罗.kkSAUntil', op: 'set', role: 'open',
      value: { mode: 'expr', value: 't + 11' }, on: 'hit', phase: 'pre', when: { skill: '变01' },
      attribution: { by: 'self', scope: 'self' },
      why: '开窗写点：杀戮武装 11 秒（窗口的 open 必须逐条落到写原语上）', legacyRule: 0,
    },
    {
      id: '卡卡罗.kkSAUntil#set2', res: '卡卡罗.kkSAUntil', op: 'set', role: 'close',
      value: { mode: 'const', value: -99 }, on: 'hit', phase: 'pre', when: { skill: 'z11' },
      attribution: { by: 'self', scope: 'self' },
      why: '条件关窗写点：写回 -99 哨兵', legacyRule: 1,
    },
    {
      id: '坎特蕾拉.ktlShelUntil#set1', res: '坎特蕾拉.ktlShelUntil', op: 'set', role: 'open',
      value: { mode: 'expr', value: 'max(res.ktlShelUntil, t + 8)' }, on: 'hit', phase: 'pre',
      when: { skill: 'z11' }, attribution: { by: 'self', scope: 'self' },
      why: '不刷新开窗（refresh:keep）：已在窗内不缩短', legacyRule: 7,
    },
    {
      id: '卡卡罗.斩击Icd#set1', res: '卡卡罗.斩击Icd', op: 'set', role: 'stamp',
      value: { mode: 'expr', value: 't + 4' }, on: 'hit', phase: 'after', when: { skill: 'z11' },
      attribution: { by: 'self', scope: 'self' },
      why: '冷却记账：命中写 t+4（icd 角色的时刻戳，不是窗口）', legacyRule: 9,
    },
    {
      id: '卜灵.阴阳相生#set1', res: '卜灵.阴阳相生', op: 'set', value: { mode: 'const', value: true },
      on: 'hit', phase: 'pre', gate: ['pre >= 2'],
      attribution: { by: 'self', scope: 'self' },
      why: '布尔置位：少阳/少阴都已写好后置阴阳相生（同一 set 内按声明序求值）', legacyRule: 1,
    },
    {
      id: '西格莉卡.符文#clear1', res: '西格莉卡.符文', op: 'clear',
      on: 'hit', phase: 'pre', when: { skill: 'r11' },
      attribution: { by: 'self', scope: 'self' },
      why: '清零写：我即语义清空符文（clear 不带 value）', legacyRule: 42,
    },
  ],
  manualFields: [
    {
      // v2：没有资源对象的手填列（旧 DATA_AXIS_RES_COL 对不上同 label 的 res）
      id: '示例.resCol', chr: '示例', label: '示例手填列', kind: 'gate', unit: '点',
      hint: '填 > 0 = 满足门槛（目标态/单次判定，原文没有对应资源）',
      why: 'C24：同名必须收敛成资源；不同名才允许留手填列，且必须写 why', source: 'DATA_AXIS_RES_COL',
    },
  ],
  resGain: {
    // v2：旧 DATA_RES_GAIN —— normal/coop 两支 + 「同类属性伤害每 N 秒」窗口规则
    id: '示例#resGain', res: '穗穗.ffx', cap: 50, auto: true,
    branches: [
      { kind: 'normal', amount: { mode: 'const', value: 1 }, icd: 3, why: '「造成属性伤害时提供 1 点，同类每 3 秒 1 次」' },
      { kind: 'coop', amount: { mode: 'const', value: 2 }, icd: 3, why: '「协同攻击造成伤害时提供 2 点，同类每 3 秒 1 次」' },
    ],
    window: { on: ['延1'], icd: 1, dur: 20, why: '「触发间隔缩短为每 1 秒，持续 20 秒」' },
  },
  anomalies: [
    {
      id: '穗穗.ffx#anm', res: '穗穗.ffx', source: '穗穗.ffx#src1', kind: 'genUnknown', resolveBy: 'consume',
      blockingRule: { knownEnough: 'no', allConsume: 'always', thresholdReached: 'no' },
      sigKeys: ['skill', 'known', 'actual', 'cap', 'ambiguous', 'param', 'resVintage'],
      pinAllowed: true, targetScoped: false,
      ui: { rowBadge: '生成未知', barText: '芳菲信' },
    },
    {
      id: '坎特蕾拉.迷离#anm', res: '坎特蕾拉.迷离', source: '坎特蕾拉.迷离#src1', kind: 'genUnknown', resolveBy: 'consume',
      blockingRule: { knownEnough: 'no', allConsume: 'always', thresholdReached: 'no' },
      sigKeys: ['skill', 'known', 'actual', 'cap', 'ambiguous', 'param', 'resVintage'],
      pinAllowed: true, targetScoped: false,
    },
  ],
});

// ────────────────────────────────────────────────────────────── 自检用例

const pickRes = (m, id) => {
  const r = m.resources.find((x) => x && x.id === id);
  if (!r) throw new Error(`示例里没有资源 ${id}`);
  return r;
};
const pickSrc = (m, id) => {
  const s = m.sources.find((x) => x && x.id === id);
  if (!s) throw new Error(`示例里没有来源 ${id}`);
  return s;
};
const pickUse = (m, id) => {
  const u = m.consumers.find((x) => x && x.id === id);
  if (!u) throw new Error(`示例里没有消耗 ${id}`);
  return u;
};

/**
 * 自检用例：每条负例只改坏一处，并声明**恰好**应该出现哪些硬规则码。
 * `expect: []` + `ok:true` 是正向用例（含「散文里的 axisVal 不算读取点」这类防误报用例）。
 */
export const SELFTEST_CASES = [
  { name: '合法样例（六实体齐备）', ok: true, codes: [] },
  {
    name: '缺必填字段：ResourceDef.label', ok: false, codes: ['SCHEMA'],
    mutate: (m) => { delete pickRes(m, '卡卡罗.残忍').label; },
  },
  {
    name: '缺必填字段：SourceDef.why', ok: false, codes: ['SCHEMA'],
    mutate: (m) => { delete pickSrc(m, '卡卡罗.残忍#src1').why; },
  },
  {
    name: '引用悬空：consumers[].res 指向不存在的资源', ok: false, codes: ['REF'],
    mutate: (m) => {
      m.consumers.push({
        id: '不存在.资源#use1', res: '不存在.资源', on: 'hit', phase: 'pre', mode: 'all',
        attribution: { by: 'self', scope: 'self' }, why: '负例：引用悬空',
      });
    },
  },
  {
    name: 'C1：数值资源缺 max', ok: false, codes: ['C1'],
    mutate: (m) => { delete pickRes(m, '西格莉卡.符文').max; },
  },
  {
    name: 'C1：flag 写了 max', ok: false, codes: ['C1'],
    mutate: (m) => { pickRes(m, '卜灵.阴阳相生').max = { mode: 'const', value: 1 }; },
  },
  {
    name: 'C2：gen=unknown 却没有未知来源', ok: false, codes: ['C2'],
    mutate: (m) => { pickSrc(m, '穗穗.ffx#src1').amount = { mode: 'const', value: 1 }; },
  },
  {
    name: 'C2：gen=known 却挂了未知来源', ok: false, codes: ['C2'],
    mutate: (m) => { pickRes(m, '坎特蕾拉.迷离').determinism = { gen: 'known', why: '负例：把未知档说成已知' }; },
  },
  {
    name: 'C4：mode=upTo 却缺 amount', ok: false, codes: ['C4'],
    mutate: (m) => { delete pickUse(m, '西格莉卡.符文#use1').amount; },
  },
  {
    name: 'C8：flag 挂了数值来源', ok: false, codes: ['C8'],
    mutate: (m) => {
      m.sources.push({
        id: '卜灵.阴阳相生#src1', res: '卜灵.阴阳相生', on: 'hit', phase: 'after',
        amount: { mode: 'const', value: 1 }, per: 'hit',
        attribution: { by: 'self', scope: 'self' }, why: '负例：给 flag 数值写',
      });
    },
  },
  {
    name: 'C9：flag 标了 skillPool', ok: false, codes: ['C9'],
    mutate: (m) => { pickRes(m, '卜灵.阴阳相生').pool = { skillPool: true }; },
  },
  {
    name: 'C13：非法 gen', ok: false, codes: ['C13'],
    mutate: (m) => { pickRes(m, '卡卡罗.残忍').determinism = { gen: 'guess', why: '负例：非法枚举' }; },
  },
  {
    name: 'C13：gen=unknown 但 genWhy 只有空白', ok: false, codes: ['C13'],
    mutate: (m) => { pickRes(m, '穗穗.ffx').determinism = { gen: 'unknown', why: '   ' }; },
  },
  {
    name: 'C13：gen=unknown 但完全没写 genWhy', ok: false, codes: ['C13'],
    mutate: (m) => { pickRes(m, '穗穗.ffx').determinism = { gen: 'unknown' }; },
  },
  {
    name: 'C14：axisVal 读了未声明的轴级输入', ok: false, codes: ['C14'],
    mutate: (m) => {
      pickSrc(m, '西格莉卡.句点#src1').amount = { mode: 'expr', value: "axisVal('ssFfxMissing')", inputs: ['ssFfxMissing'] };
    },
  },
  {
    name: 'C14：unknownInput 没在 axisInputs 声明', ok: false, codes: ['C14'],
    mutate: (m) => { pickSrc(m, '穗穗.ffx#src1').amount = { mode: 'unknown', unknownInput: 'ssFfxMissing' }; },
  },
  {
    name: 'C15：init 读其他资源', ok: false, codes: ['C15'],
    mutate: (m) => { pickRes(m, '穗穗.ffx').init = { mode: 'expr', value: 'res.句点 >= 50 ? 4 : 2' }; },
  },
  {
    name: 'C16：窗口缺 refresh', ok: false, codes: ['C16'],
    mutate: (m) => { delete pickRes(m, '卡卡罗.kkSAUntil').refresh; },
  },
  {
    name: 'C16：非法 refresh', ok: false, codes: ['C16'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').refresh = 'merge'; },
  },
  {
    name: 'C16：窗口缺 close', ok: false, codes: ['C16'],
    mutate: (m) => { delete pickRes(m, '卡卡罗.kkSAUntil').close; },
  },
  {
    name: 'C16：窗口缺 opens[]', ok: false, codes: ['C16'],
    mutate: (m) => { delete pickRes(m, '坎特蕾拉.ktlShelUntil').opens; },
  },
  {
    name: 'C16：窗口 init 不是负数哨兵（0 = 看起来像窗内）', ok: false, codes: ['C16'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').init = { mode: 'const', value: 0 }; },
  },
  {
    name: 'SCHEMA：窗口挂了 SourceDef', ok: false, codes: ['SCHEMA'],
    mutate: (m) => {
      m.sources.push({
        id: '卡卡罗.kkSAUntil#src1', res: '卡卡罗.kkSAUntil', on: 'hit', phase: 'after',
        amount: { mode: 'const', value: 1 }, per: 'hit',
        attribution: { by: 'self', scope: 'self' }, why: '负例：窗口用 open 开，不该有数值来源',
      });
    },
  },
  { name: 'gen=param 默认被 C13 拒绝（严格两档）', ok: false, codes: ['C13'], mutate: (m) => {
    pickRes(m, '穗穗.ffx').determinism = { gen: 'param', why: '生命上限百分比缺失' };
    pickSrc(m, '穗穗.ffx#src1').amount = { mode: 'param', paramKeys: ['lifeMaxPct'] };
  } },
  { name: 'gen=param 在 allowGenParamNa 下放行（来源也是 param）', ok: true, codes: [], opts: { allowGenParamNa: true }, mutate: (m) => {
    pickRes(m, '穗穗.ffx').determinism = { gen: 'param', why: '生命上限百分比缺失' };
    pickSrc(m, '穗穗.ffx#src1').amount = { mode: 'param', paramKeys: ['lifeMaxPct'] };
  } },
  { name: '窗口 gen=na 在 allowGenParamNa 下放行（无生成机制）', ok: true, codes: [], opts: { allowGenParamNa: true }, mutate: (m) => {
    pickRes(m, '卡卡罗.kkSAUntil').determinism = { gen: 'na', why: '窗口无生成机制' };
  } },
  {
    name: '散文里的 axisVal 不算读取点', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '穗穗.ffx').note = "原文：`axisVal('<key>')` 只是文档占位，不是读取点"; },
  },
  {
    name: 'max 表达式允许读其他资源（只有 init 禁止）', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '西格莉卡.符文').max = { mode: 'expr', value: 'res.句点 >= 50 ? 4 : 2' }; },
  },
  // ── v2 新结构：StateWriteDef（C17 / C8）
  {
    name: 'v2 正例：窗口 init 用 -1 负哨兵也合法（生产件两种写法都有）', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').init = { mode: 'const', value: -1 }; },
  },
  {
    name: 'v2 正例：数值 set 用布尔字面量以外的一切数值写法（expr 读资源也合法）', ok: true, codes: [],
    mutate: (m) => {
      const w = m.stateWrites.find((x) => x.id === '卡卡罗.残忍#set1');
      w.value = { mode: 'expr', value: 'min(3, res.残忍 + 1)' };
    },
  },
  {
    name: 'C17：数值资源的 set 常量写布尔', ok: false, codes: ['C17'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卡卡罗.残忍#set1').value = { mode: 'const', value: true }; },
  },
  {
    name: 'C17：op=clear 还带 value', ok: false, codes: ['C17'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '西格莉卡.符文#clear1').value = { mode: 'const', value: 0 }; },
  },
  {
    name: 'C17：op 与 id 后缀不一致（set 写成 #add1）', ok: false, codes: ['C17'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卡卡罗.残忍#set1').id = '卡卡罗.残忍#add1'; },
  },
  {
    name: 'C17：role 写在数值资源上（role 只给窗口/时刻戳）', ok: false, codes: ['C17'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卡卡罗.残忍#set1').role = 'open'; },
  },
  {
    name: 'C17：add 的相对量是负数', ok: false, codes: ['C17'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卡卡罗.剑势#add1').value = { mode: 'const', value: -1 }; },
  },
  {
    name: 'C8：flag 的 set 常量写数字（景燃 lx 同款）', ok: false, codes: ['C8'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卜灵.阴阳相生#set1').value = { mode: 'const', value: 1 }; },
  },
  {
    name: 'C8：flag 的 set 表达式是纯数字字面量（数值写伪装）', ok: false, codes: ['C8'],
    mutate: (m) => { m.stateWrites.find((x) => x.id === '卜灵.阴阳相生#set1').value = { mode: 'expr', value: '1' }; },
  },
  {
    name: 'C8：flag 做相对写（op=add）—— 双重 C8（实体级 + 跨实体级）', ok: false, codes: ['C8'],
    mutate: (m) => {
      const w = m.stateWrites.find((x) => x.id === '卜灵.阴阳相生#set1');
      w.op = 'add'; w.id = '卜灵.阴阳相生#add1'; w.value = { mode: 'const', value: 1 };
    },
  },
  // ── v2 新结构：StackDef.dur/decay、FormDef.role（C19）
  {
    name: 'C19：把 stack{dur} 写到数值资源（count）上', ok: false, codes: ['C19'],
    mutate: (m) => { pickRes(m, '卡卡罗.残忍').stack = { dur: { mode: 'const', value: 6 } }; },
  },
  {
    name: 'C19：decay 不在词表里', ok: false, codes: ['C19'],
    mutate: (m) => { pickRes(m, '卡卡罗.剑势').stack.decay = 'auto'; },
  },
  {
    name: 'C19：form{role} 写在非 form 资源上', ok: false, codes: ['C19'],
    mutate: (m) => { pickRes(m, '卡卡罗.残忍').form = { role: 'icd' }; },
  },
  {
    name: 'C19：form.role 不在词表里', ok: false, codes: ['C19'],
    mutate: (m) => { pickRes(m, '卡卡罗.斩击Icd').form = { role: 'cooldown' }; },
  },
  {
    name: 'C19：stack.dur 表达式读了未声明资源', ok: false, codes: ['REF'],
    mutate: (m) => { pickRes(m, '卡卡罗.剑势').stack.dur = { mode: 'expr', value: 'res.不存在 + 6' }; },
  },
  // ── v2 新结构：PassiveDef 非纯线性（C20）
  {
    name: 'C20：linear 缺 per', ok: false, codes: ['C20'],
    mutate: (m) => { delete m.passives.find((p) => p.id === '卡卡罗.剑势#pas1').per; },
  },
  {
    name: 'C20：linear 同时写了 value（会与 per 双算）', ok: false, codes: ['C20'],
    mutate: (m) => { m.passives.find((p) => p.id === '卡卡罗.剑势#pas1').value = 0.2; },
  },
  {
    name: 'C20：conditional 缺 value', ok: false, codes: ['C20'],
    mutate: (m) => { delete m.passives.find((p) => p.id === '卡卡罗.剑势#pas2').value; },
  },
  {
    name: 'C20：conditional 又写 per', ok: false, codes: ['C20'],
    mutate: (m) => { m.passives.find((p) => p.id === '卡卡罗.剑势#pas2').per = 0.1; },
  },
  {
    name: 'C20：满层档 min 写 0', ok: false, codes: ['C20'],
    mutate: (m) => { m.passives.find((p) => p.id === '卡卡罗.剑势#pas1').min = 0; },
  },
  // ── v2 新结构：anyChr 归属（C21）
  {
    name: 'C21：anyChr:true 但归属写成 self', ok: false, codes: ['C21'],
    mutate: (m) => { m.sources.find((s) => s.id === '卡卡罗.剑势#src1').attribution = { by: 'self', scope: 'team' }; },
  },
  {
    name: 'C21：attribution.by=anyChr 但没写 anyChr:true', ok: false, codes: ['C21'],
    mutate: (m) => { delete m.sources.find((s) => s.id === '卡卡罗.剑势#src1').anyChr; },
  },
  // ── v2 新结构：通用包（C22）
  {
    name: 'C22：generic 包缺 whenSet 与 instantiate', ok: false, codes: ['C22'],
    mutate: (m) => { m.scope = 'generic'; },
  },
  {
    name: 'v2 正例：generic 包写 whenSet + instantiate 即合法（旧 DATA_STATES_GENERIC 的形状）', ok: true, codes: [],
    mutate: (m) => { m.scope = 'generic'; m.whenSet = 'nybs'; m.instantiate = 'perWearer'; },
  },
  {
    name: 'C22：角色包写了 whenSet', ok: false, codes: ['C22'],
    mutate: (m) => { m.whenSet = 'nybs'; },
  },
  // ── v2 新结构：ResGainDef（C23）
  {
    name: 'C23：resGain 的 res 指向非数值资源', ok: false, codes: ['C23'],
    mutate: (m) => { m.resGain.res = '卜灵.阴阳相生'; },
  },
  {
    name: 'C23：resGain 的 res 悬空（先报 REF：引用必须先解析）', ok: false, codes: ['REF'],
    mutate: (m) => { m.resGain.res = '穗穗.不存在'; },
  },
  {
    name: 'C23：同名分支重复（两条 normal）', ok: false, codes: ['C23'],
    mutate: (m) => { m.resGain.branches[1].kind = 'normal'; },
  },
  {
    name: 'C23：cap 写 0', ok: false, codes: ['C23'],
    mutate: (m) => { m.resGain.cap = 0; },
  },
  {
    name: 'C23：分支 icd 是负数', ok: false, codes: ['C23'],
    mutate: (m) => { m.resGain.branches[0].icd = -1; },
  },
  {
    name: 'C23：窗口规则缺 dur', ok: false, codes: ['C23'],
    mutate: (m) => { delete m.resGain.window.dur; },
  },
  // ── v2 新结构：ManualFieldDef（C24）
  {
    name: 'C24：手填列 id 不是 <角色>.resCol', ok: false, codes: ['C24'],
    mutate: (m) => { m.manualFields[0].id = '示例.手动'; },
  },
  {
    name: 'C24：手填列与同角色资源同名（双入口）', ok: false, codes: ['C24'],
    mutate: (m) => { m.manualFields[0] = { ...m.manualFields[0], id: '卡卡罗.resCol', chr: '卡卡罗', label: '剑势层数' }; },
  },
  {
    name: 'C24：手填列 kind 不在词表', ok: false, codes: ['C24'],
    mutate: (m) => { m.manualFields[0].kind = 'counter'; },
  },
  // ── v2 新结构：WindowDef opens / 收窄（C25）
  {
    name: 'C25：开窗 dur 写 0', ok: false, codes: ['C25'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = 0; },
  },
  {
    name: 'C25：开窗项 refresh 非法', ok: false, codes: ['C25'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].refresh = 'merge'; },
  },
  {
    name: 'C25：窗口有 opens[] 但没有任何 role="open" 写点', ok: false, codes: ['C25'],
    mutate: (m) => { m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1'); },
  },
  {
    // ★ p0（2026-12-12）：保留式续期写点（role="refresh"）也是「引擎有事件可挂」的开窗写原语 ——
    //   条件式 keep 写法（`t <= res.<键> ? res.<键> : t + N`）在窗已过期时同样开窗，所以 C25 只要求
    //   「至少一条 open/refresh 写点」。据实：坎特蕾拉.ktlShelUntil 的生产声明就是这种形状。
    name: 'C25（p0）：窗口只有保留式续期写点（role="refresh"、条件式 keep 写法）也算开窗有写原语', ok: true, codes: [],
    mutate: (m) => {
      const w = m.stateWrites.find((x) => x.id === '卡卡罗.kkSAUntil#set1');
      w.role = 'refresh';
      w.value = { mode: 'expr', value: 't <= res.kkSAUntil ? res.kkSAUntil : t + 11' };
      pickRes(m, '卡卡罗.kkSAUntil').opens[0].refresh = 'keep';
    },
  },
  {
    name: 'v2 正例：多开窗（不同技能不同时长）+ 逐条 refresh', ok: true, codes: [],
    mutate: (m) => {
      pickRes(m, '卡卡罗.kkSAUntil').opens.push({ on: 'hit', when: { skill: '变11' }, dur: 6, refresh: 'keep' });
      m.stateWrites.push({
        id: '卡卡罗.kkSAUntil#set3', res: '卡卡罗.kkSAUntil', op: 'set', role: 'open',
        value: { mode: 'expr', value: 'max(res.kkSAUntil, t + 6)' }, on: 'hit', phase: 'pre',
        when: { skill: '变11' }, attribution: { by: 'self', scope: 'self' }, why: '第二条开窗（保留式）',
      });
    },
  },
  {
    name: 'v2 正例：开窗带 gate（旧 `if` 不再让窗口候选被拒）', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].gate = ['chain >= 1']; },
  },
  // ── B1d：动态开窗时长（C25 放宽到表达式）与 close-only 窗口（C16 open.fromInit）
  {
    name: 'B1d 正例：开窗时长写表达式（链分档，旧 t + (chain >= 4 ? 17 : 10) 的形状）', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = '(chain >= 4 ? 17 : 10)'; },
  },
  {
    name: 'B1d 正例：开窗时长表达式可读本角色资源', ok: true, codes: [],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = '(res.剑势 > 0 ? 12 : 8)'; },
  },
  {
    name: 'C25：开窗时长表达式读了未声明资源（REF，不是静默 0）', ok: false, codes: ['REF'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = '(res.不存在 > 0 ? 12 : 8)'; },
  },
  {
    name: 'C25：开窗时长写成字符串数字 "0"（数值写法伪装成表达式）', ok: false, codes: ['C25'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = '0'; },
  },
  {
    name: 'C25：开窗时长写成负数字符串 "-1"', ok: false, codes: ['C25'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens[0].dur = ' -1 '; },
  },
  {
    name: 'B1d 正例：close-only 窗口（opens=[] + open.fromInit + 带哨兵的 init 表达式）', ok: true, codes: [],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.init = { mode: 'expr', value: "axisVal('ktlMist') >= 0 ? axisVal('ktlMist') + 24 : -1" };
      r.opens = [];
      r.open = { fromInit: true, note: '起点由轴级输入 ktlMist 决定（旧库 axisVal 表达式）' };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'B1d 正例：fromInit 窗口同样允许事件再开窗（init 表达式 + opens[]）', ok: true, codes: [],
    mutate: (m) => {
      pickRes(m, '卡卡罗.kkSAUntil').init = { mode: 'expr', value: "axisVal('ktlMist') >= 0 ? axisVal('ktlMist') + 24 : -1" };
      pickRes(m, '卡卡罗.kkSAUntil').open = { fromInit: true };
    },
  },
  {
    name: 'C16：opens 为空又没写 open.fromInit（窗口没有开窗来源）', ok: false, codes: ['C16'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').opens = []; },
  },
  {
    name: 'C16：open.fromInit 配常量 init（常量 = 窗永不靠 init 打开，自相矛盾）', ok: false, codes: ['C16'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromInit: true };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C16：open.fromInit 的 init 表达式没有负数哨兵分支', ok: false, codes: ['C16'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.init = { mode: 'expr', value: "axisVal('ktlMist') + 24" };
      r.opens = [];
      r.open = { fromInit: true };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C16：open.fromInit 写 false（字段在、语义空）', ok: false, codes: ['C16'],
    mutate: (m) => { pickRes(m, '卡卡罗.kkSAUntil').open = { fromInit: false }; },
  },
  {
    name: 'C16：非窗口资源写了 open', ok: false, codes: ['C16'],
    mutate: (m) => { pickRes(m, '卡卡罗.残忍').open = { fromInit: true }; },
  },
  // ── B1e：引擎内联开窗的 typed 桥接（open.fromEngine，C26）
  {
    name: 'B1e 正例：open.fromEngine（hook + source{file,line} + writes + notModeled）', ok: true, codes: [],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = {
        fromEngine: {
          hook: '_consumeArm', source: { file: '鸣潮伤害模拟器.html', line: 11803 },
          writes: ['kkSAUntil'], notModeled: ['bucket', 'schedule'],
          note: '开窗写在引擎内联钩子里（证据由适配器读源码校验）',
        },
      };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：fromEngine 缺 hook', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：hook 不是标识符（写成描述性句子）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: 'the arm window in engine', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：source.line 不是正整数（没有可核的行号）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 0 }, writes: ['kkSAUntil'], notModeled: ['bucket'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：source.file 是绝对路径（证据必须落在仓库内）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: '_consumeArm', source: { file: '/abs/a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：writes 没含本资源键（桥接的窗不是这个资源）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['别的键'], notModeled: ['bucket'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：notModeled 留空（等于声称引擎那段已全部建模）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: [] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：notModeled 自造词（没建模什么无法审计）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = { fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['magic'] } };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：fromEngine 里写 bucket/排程（把猜当成已核事实）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.open = {
        fromEngine: {
          hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'],
          notModeled: ['bucket'], bucket: 1, schedule: 3,
        },
      };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
  {
    name: 'C26：fromEngine 与 opens[] 同时写（已有数据开窗就不再缺来源）', ok: false, codes: ['C26'],
    mutate: (m) => {
      pickRes(m, '卡卡罗.kkSAUntil').open = {
        fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] },
      };
    },
  },
  {
    name: 'C26：fromEngine 与 fromInit 同时写（一个窗两条起点）', ok: false, codes: ['C26'],
    mutate: (m) => {
      const r = pickRes(m, '卡卡罗.kkSAUntil');
      r.opens = [];
      r.init = { mode: 'expr', value: "axisVal('ktlMist') >= 0 ? axisVal('ktlMist') + 24 : -1" };
      r.open = {
        fromInit: true,
        fromEngine: { hook: '_consumeArm', source: { file: 'a.html', line: 1 }, writes: ['kkSAUntil'], notModeled: ['bucket'] },
      };
      m.stateWrites = m.stateWrites.filter((w) => w.id !== '卡卡罗.kkSAUntil#set1');
    },
  },
];

export function runSelftest() {
  const rows = SELFTEST_CASES.map((c) => {
    const doc = structuredClone(SAMPLE_MODEL);
    if (c.mutate) c.mutate(doc);
    const r = validateModel(doc, c.opts || {});
    const hitCodes = [...new Set(r.errors.map((e) => e.code))];
    const pass = c.ok ? r.ok : (r.ok === false && sameSet(hitCodes, c.codes));
    return {
      name: c.name,
      ok: pass,
      expectedOk: c.ok,
      expectedCodes: [...c.codes].sort(),
      hitCodes: hitCodes.sort(),
      errors: r.errors,
    };
  });
  const failed = rows.filter((r) => !r.ok);
  return { ok: failed.length === 0, total: rows.length, failed: failed.length, rows };
}

// ────────────────────────────────────────────────────────────── CLI

function printUsage() {
  process.stdout.write([
    '资源统一模型（B1a）静态契约校验器',
    '',
    '用法：',
    '  node _scripts/resource-model-schema.mjs --selftest [--json]',
    '  node _scripts/resource-model-schema.mjs --file <模型.json> [--json]',
    '',
    '退出码：0 = 合法；1 = 有硬错误；2 = 用法或读文件失败。',
    '',
  ].join('\n'));
}

function formatCounts(counts) {
  return `resources=${counts.resources}（窗口 ${counts.windows}）sources=${counts.sources} consumers=${counts.consumers} `
    + `passives=${counts.passives} anomalies=${counts.anomalies} axisInputs=${counts.axisInputs}`;
}

function cliSelftest(json) {
  const report = runSelftest();
  if (json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    for (const row of report.rows) {
      const mark = row.ok ? 'PASS' : 'FAIL';
      const detail = row.ok ? '' : `  期望码=[${row.expectedCodes.join(',')}] 实测码=[${row.hitCodes.join(',')}]`;
      process.stdout.write(`  ${mark}  ${row.name}${detail}\n`);
      if (!row.ok) for (const e of row.errors) process.stdout.write(`        ${e.code} ${e.path}: ${e.message}\n`);
    }
    process.stdout.write(`[resource-model-schema:selftest] ${report.ok ? 'PASS' : 'FAIL'} cases=${report.total} failed=${report.failed}\n`);
  }
  return report.ok ? 0 : 1;
}

function cliValidate(file, json) {
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    process.stderr.write(`[resource-model-schema] 读模型失败：${file} —— ${e.message}\n`);
    return 2;
  }
  const report = validateModel(doc);
  if (json) {
    process.stdout.write(JSON.stringify({ ...report, file }, null, 2) + '\n');
  } else {
    for (const e of report.errors) process.stdout.write(`  ERR ${e.code} ${e.path}: ${e.message}\n`);
    for (const w of report.warnings) process.stdout.write(`  WARN ${w.code} ${w.path}: ${w.message}\n`);
    process.stdout.write(`[resource-model-schema] ${report.ok ? 'PASS' : 'FAIL'} ${formatCounts(report.counts)} `
      + `errors=${report.errors.length} warnings=${report.warnings.length}\n`);
  }
  return report.ok ? 0 : 1;
}

function main(argv) {
  const args = argv.slice(2);
  const json = args.includes('--json');
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) { printUsage(); return 0; }
  if (args.includes('--selftest')) return cliSelftest(json);
  const at = args.indexOf('--file');
  if (at >= 0) {
    const file = args[at + 1];
    if (!file) { process.stderr.write('--file 后面要给模型 JSON 路径\n'); return 2; }
    return cliValidate(file, json);
  }
  process.stderr.write(`未知参数：${args.join(' ')}\n`);
  printUsage();
  return 2;
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (entry === import.meta.url) {
  process.exitCode = main(process.argv);
}