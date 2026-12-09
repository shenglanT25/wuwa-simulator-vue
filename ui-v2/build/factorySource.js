import { sliceEngine } from './legacySource.js'
import { blazeRowSource, observeBlaze } from './blazeTraceSource.js'
import { observeAutoSource } from './autoSourceTrace.js'
import { observeBuffTrace } from './buffTraceSource.js'
import { buffWindowTraceSource, observeBuffWindowTrace } from './buffWindowTraceSource.js'
import { engineObservation } from './engineObservation.js'
import { resourceLedgerSource, observeResourceLedger } from './resourceLedgerSource.js'
import { observeSpectro } from './spectroTraceSource.js'
import { rowBuffCandidatesSource } from './rowBuffCandidatesSource.js'
import { rowOverridesSource } from './rowOverridesSource.js'
import { echoLoadoutSource } from './echoLoadoutSource.js'
import { targetQueueSource } from './targetQueueSource.js'

// 旧引擎使用可变全局。每场计算独立执行原始声明，外部只取得限定的读数接口。
export function factorySource({ data, body }) {
  const observation = engineObservation(sliceEngine(body))
  observeBlaze(observation)
  observeAutoSource(observation)
  observeBuffTrace(observation)
  observeBuffWindowTrace(observation)
  observeSpectro(observation)
  observeResourceLedger(observation)
  return `function createLegacy() {
    const window = Object.create(null);
    const Engine = window.Engine = {};
    const TL = window.TL = {};
    const FEATURES = window.FEATURES = {};
    let Mon, Mech;
    // 原版声明表达式由 Function 编译，显式绑定本场 window，保留原表达式正文。
    function Function(...args) {
      return globalThis.Function('window', ...args).bind(undefined, window);
    }
    ${data.join('\n;\n')}
    ;
    ${observation.result()}
    function renderPlanBar() {}
    function renderTeamBar() {}
    function renderAxisTable() {}
    function recalc() {}
    // 角色轴卡从原版回归工具的启动配装出发，再按卡片安装面板。
    function installCardPanels(input) {
      for (const char of CHAR_DB) ensureChar(char.k);
      for (const [key, cfg] of Object.entries(ECHO_CONFIG)) {
        if (!Object.hasOwn(input.cardPanels, canonKey(key))) {
          cfg.weaponName = '';
          cfg.chain = 0;
        }
      }
      for (const [key, panel] of Object.entries(input.cardPanels)) {
        if (panel.live) continue;
        const spec = panel.spec;
        ECHO_CONFIG[key] = {
          set: spec.set, slots: spec.slots, weaponName: spec.weaponName,
          fixedAtk: spec.fixedAtk !== false, weapon: spec.weapon || 1,
          echo4c: spec.echo4c !== false, chain: spec.chain || 0, subTier: spec.subTier || 7
        };
        if (spec.mode) ECHO_CONFIG[key].mode = spec.mode;
        if (spec.er != null) ECHO_CONFIG[key].er = Number(spec.er);
        if (spec.hb != null) ECHO_CONFIG[key].harmBoost = Number(spec.hb);
      }
      ECHO_CONFIG[input.cardChain.key].chain = input.cardChain.value;
      for (const [mate, chain] of Object.entries(input.mateChains ?? {})) {
        ECHO_CONFIG[canonKey(mate)].chain = Number(chain);
      }
    }
    function applyInput(input) {
      if (input.cardPanels) {
        applyPlan('plan_zanfei');
        installCardPanels(input);
      }
      if (input.presetId !== undefined) {
        if (!PLANS.some(plan => plan.id === input.presetId)) throw new RangeError('未知预设：' + input.presetId);
        applyPlan(input.presetId);
      }
      if (input.team) Object.assign(TEAM, input.team);
      for (const chr of new Set([...Object.values(TEAM), ...(input.rows ?? []).map(row => row.chr)])) {
        if (chr && !ensureChar(chr)) throw new RangeError('未知角色：' + chr);
      }
      for (const [chr, cfg] of Object.entries(input.loadout ?? {})) {
        if (!ensureChar(chr)) throw new RangeError('未知配装角色：' + chr);
        ECHO_CONFIG[chr] = migrateEchoCfg({ ...ECHO_CONFIG[chr], ...cfg });
      }
    }
    ${rowBuffCandidatesSource}
    ${resourceLedgerSource}
    ${blazeRowSource}
    ${rowOverridesSource}
    ${echoLoadoutSource}
    ${targetQueueSource}
    ${buffWindowTraceSource}
    return {
      rowSettings, parseRowOverrides,
      // 乘区词表与中文名取自原版（DATA_ZONES / ZONE_LABEL），UI 只补原版没登记的键。
      zones: () => ({
        add: window.DATA_ZONES?.add ?? [],
        buffOnly: window.DATA_ZONES?.buffOnly ?? [],
        sideChannel: window.DATA_ZONES?.sideChannel ?? [],
        all: window.DATA_ZONES?.all ?? [],
        labels: typeof ZONE_LABEL === 'object' ? { ...ZONE_LABEL } : {},
      }),
      catalog: () => ({
        // ★ 参考轴批（2026-12-05）：hidden:true 的**隐藏参考方案**不进 Vue 的方案目录（与原版
        //   renderPlanBar 同一口径），用户可见列表一位不变；它们仍可经 preset(id) 取轴（引擎/基准体系用）。
        presets: PLANS.filter(plan => !plan.hidden).map(({id, name}) => ({id, name})),
        axisInputs: AxisIn.fields(),
        targetDefaults: { ...targetDefaults(), hp: null },
        monsters: (window.DATA_MONSTERS ?? []).map(row => ({
          monId: String(row.id), name: row.名称, tier: row.危险等级, cost: row.cost档,
          level: row.数据等级 === '未获取' ? null : row.level, referenceHp: row.生命,
          defense: row.防御, resist: row.resist
        })),
        monsterTiers: window.DATA_MONSTER_META?.危险等级档 ?? [],
        critModeDefault: CRIT_MODE,
        conditionTerms: Engine.Cond.terms(),
        // element 供 UI 角色下拉按属性分组：优先引擎面板（CHARS[key].elem），
        // 但 catalog 阶段多数角色还没经 ensureChar 注册 ⇒ 回落到同一份 DATA_CHAR_DB（ensureChar 建角色时也读它）。
        characters: [...new Set(CHAR_DB.map(char => canonKey(char.k)))].map(key => ({
          key,
          name: chrCN(key),
          element: CHARS[key]?.elem || CHAR_DB.find(char => canonKey(char.k) === key)?.elem || '',
        })),
        sets: ECHOES.map(({id, name}) => ({id, name})),
        echo: echoOptions()
      }),
      preset(id) {
        // ★ 参考轴批：这里**不过滤 hidden** —— 隐藏参考方案正是给引擎/基准体系按 id 取轴用的
        const plan = PLANS.find(item => item.id === id);
        if (!plan) throw new RangeError('未知预设：' + id);
        return {version: 1, presetId: id, rows: plan.axis};
      },
      teamView(input) {
        applyInput(input);
        return Object.entries(TEAM).filter(([, key]) => key).map(([slot, key]) => {
          const cfg = ECHO_CONFIG[key];
          const weaponName = wpOf(key).name || '';
          const first4c = first4cOf(key)?.name || '';
          return { slot, key, name: chrCN(key), chain: cfg.chain || 0,
            weapon: cfg.weapon || 1, weaponName, set: cfg.set, first4c, echo: echoLoadoutView(input, key),
            skills: (SKILLS[key] || []).map(({id, name, type, branch, group, sname}) => ({
              id, name, type, branch, group, sname,
              // ★ C704：响应派生技能（数据侧 harmResp.respSkill）—— 轴里不计直伤（引擎拒绝并写 respDerived）。
              //   catalog/teamView 阶段多数角色还没经 ensureChar 注册 ⇒ 回落到同一份 DATA_CHAR_DB（同 characters 口径）。
              respOnly: (CHARS[key]?.harmResp?.respSkill
                || CHAR_DB.find(char => canonKey(char.k) === key)?.harmResp?.respSkill) === id,
            })),
            weapons: [...new Set([weaponName, ...(WEAPON_DB[charWType(key)] || []).map(w => w.n)])].filter(Boolean),
            echoes: [...new Set([first4c, ...first4cList(key).map(e => e.name)])].filter(Boolean)
          };
        });
      },
      teamAxis(input) {
        applyInput(input);
        const keys = [TEAM.main, TEAM.sub1, TEAM.sub2];
        // ★ 参考轴批：只按**可见**方案给默认轴 —— 隐藏参考方案与原版预设同队，若参与匹配，
        //   同一队的默认轴会在「换人不换队」时被它顶替（150 行 vs 48 行），属不该发生的可见变化。
        const plan = PLANS.find(p => !p.hidden
          && keys.every((key, i) => key === [p.team.main, p.team.sub1, p.team.sub2][i]));
        return plan ? plan.axis : buildDefaultAxisForTeam(keys);
      },
      calculate(input) {
        applyInput(input);
        axisState = input.rows;
        COND_GLOBAL = input.conditions ?? {};
        if (input.critMode !== undefined) CRIT_MODE = input.critMode;
        applyTargets(input);
        for (const [key, value] of Object.entries(input.axisInputs ?? {})) {
          if (!AxisIn.set(key, value)) throw new RangeError('无效轴级输入：' + key);
        }
        // 角色卡保留原始回放字段。显式设置全轴条件时，只借用原版的条件合并结果。
        const hasGlobalConditions = Object.keys(COND_GLOBAL).length > 0;
        const mergedAxis = !input.cardPanels || hasGlobalConditions ? currentAxis() : null;
        // 每一行走引擎时都带轴行下标：自动派生行 / 事件行 / 手写行都需要它做「来源行」定位。
        const axis = (input.cardPanels ? axisState.map((row, _rowIdx) => ({
          ...row, _rowIdx, ...(row.offBuffs && !row.buffStates ? { buffStates: rowBuffStates(row) } : {}),
          ...(hasGlobalConditions ? { cond: mergedAxis[_rowIdx].cond } : {})
        })) : mergedAxis).map((row, rowIdx) => (row._rowIdx === rowIdx ? row : { ...row, _rowIdx: rowIdx }));
        for (const ev of axis) {
          const row = input.rows[ev._rowIdx];
          ev.resourceOverrides = row?.resourceOverrides;
          ev.resourceGain = input.resourceRules?.[ev.skill];
          ev.blazeBefore = hasBlaze(ev) ? readBlazeBefore(row) : null;
        }
        const res = simulateWithBuffOverrides(axis);
        const effect = res.effTotal || 0;
        return {
          total: res.cum + effect,
          direct: res.cum,
          duration: res.duration,
          combat: res.combat,
          mon: { max: res.mon.max, hp: res.mon.hp, dead: res.mon.dead }, ...monQueueView(input, res.mon),
          calculationSettings: {
            axisInputs: Object.fromEntries(AxisIn.fields().map(field => [field.key, AxisIn.val(field.key)])),
            conditionKeys: [...new Set([
              ...axisState.flatMap(row => [...condKeysOf(row.chr), ...Object.keys(row.cond ?? {})]),
              ...Object.keys(COND_GLOBAL)
            ])]
          },
          effect,
          hits: res.hits,
          buffs: res.buffs,
          // 全程窗口历史：每次 buffMap.set/delete 一条（终态快照 buffs 看不到刷新/覆盖/多次触发）
          buffWindowHistory: res.buffWindowHistory ?? [],
          autoSources: res.autoSources,
          effectDetails: res.effDetail ?? [],
          spectroApplications: res.spectroApplications,
          resourceLedger: res.resourceLedger,
          cumulative: effect && res.cumSeries
            ? effCumSeries(res.cumSeries, res.effDetail, effect) : res.cumSeries
        };
      }
    };
  }`
}
