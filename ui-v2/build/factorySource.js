import { sliceEngine } from './legacySource.js'
import { blazeRowSource, observeBlaze } from './blazeTraceSource.js'
import { observeAutoSource } from './autoSourceTrace.js'
import { observeBuffTrace } from './buffTraceSource.js'
import { buffWindowTraceSource, observeBuffWindowTrace } from './buffWindowTraceSource.js'
import { engineObservation } from './engineObservation.js'
import { resourceLedgerSource, observeResourceLedger } from './resourceLedgerSource.js'
import { resourceStateSource, observeResourceState } from './resourceStateSource.js'
import { observeResourceModelRuntime } from './resourceModelRuntimeSource.js'
import { resourceAnomalySource } from './resourceAnomalySource.js'
import { observeSpectro } from './spectroTraceSource.js'
import { observeEffectOwner } from './effectOwnerSource.js'
import { rowBuffCandidatesSource } from './rowBuffCandidatesSource.js'
import { rowOverridesSource } from './rowOverridesSource.js'
import { echoLoadoutSource } from './echoLoadoutSource.js'
import { targetQueueSource } from './targetQueueSource.js'

// 旧引擎使用可变全局。每场计算独立执行原始声明，外部只取得限定的读数接口。
// `modelLoaderSource` 只给测试的「摘掉某个生产判据」用（默认 = 生产 loader 源码；改它会直接影响计算结果，
// 所以生产路径不传 —— C743 的静态契约仍盯生产文件的默认值）。
export function factorySource({ data, body, modelLoaderSource }) {
  const observation = engineObservation(sliceEngine(body))
  observeBlaze(observation)
  observeAutoSource(observation)
  observeBuffTrace(observation)
  observeBuffWindowTrace(observation)
  observeSpectro(observation)
  observeEffectOwner(observation)
  observeResourceLedger(observation)
  observeResourceState(observation)
  // ★ B2a：统一资源模型运行时 loader（默认关闭；锚点依赖 observeResourceState 先注入的 `_rsReset();`）
  observeResourceModelRuntime(observation, modelLoaderSource)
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
    // ★ 技能帧表本地覆盖的唯一应用口（parallel/skill-segments-frame-editor）。
    //   只改 DATA_SKILLS_DB 里那一条技能的 segments（深拷贝），不碰 hits / 倍率 / buff / 资源；
    //   必须在 ensureChar / loadSkillsFor 之前跑 —— SKILLS 是那一刻才从 DATA_SKILLS_DB 装载的。
    //   无覆盖时不进任何循环 ⇒ 旧行为逐位不变；覆盖被删掉时按原引用还原（恢复默认 = 重新读 data）。
    const _segOverridesApplied = Object.create(null);
    function _segSkillDefOf(chr, code) {
      const db = window.DATA_SKILLS_DB;
      if (!db) return null;
      const list = db[chr] || db[chrCN(chr)];
      if (!Array.isArray(list)) return null;
      for (const item of list) if (item && item.code === code) return item;
      return null;
    }
    function _segStepsOk(steps, count) {
      if (!Array.isArray(steps) || !count || steps.length !== count) return false;
      const seen = new Set();
      for (const step of steps) {
        if (!step || typeof step !== 'object') return false;
        const hit = step.hit;
        if (!Number.isInteger(hit) || hit < 0 || hit >= count || seen.has(hit)) return false;
        seen.add(hit);
        for (const field of ['startFrame', 'damageFrame', 'endFrame', 'cancelFromFrame', 'cancelToFrame']) {
          if (!Number.isInteger(step[field]) || step[field] < 0) return false;
        }
      }
      return true;
    }
    function _segSegmentsOk(segments, count) {
      if (!segments || segments.fps !== 60) return false;
      if (segments.status !== 'video' && segments.status !== 'derived' && segments.status !== 'pending-video') return false;
      return _segStepsOk(segments.steps, count);
    }
    function _segRestore(key) {
      const saved = _segOverridesApplied[key];
      if (!saved) return;
      if (saved.had) saved.def.segments = saved.value;
      else delete saved.def.segments;
      delete _segOverridesApplied[key];
    }
    function applySkillSegmentOverrides(overrides) {
      const next = overrides && typeof overrides === 'object' && !Array.isArray(overrides) ? overrides : {};
      for (const key of Object.keys(_segOverridesApplied)) if (!Object.hasOwn(next, key)) _segRestore(key);
      for (const key of Object.keys(next)) {
        const parts = String(key).split('|');
        if (parts.length !== 2 || !parts[0] || !parts[1]) throw new RangeError('技能帧表覆盖键无效：' + key);
        const def = _segSkillDefOf(parts[0], parts[1]);
        if (!def) throw new RangeError('技能帧表覆盖找不到技能：' + key);
        const entry = next[key];
        const count = Array.isArray(def.hits) ? def.hits.length : 0;
        if (!entry || !_segSegmentsOk(entry.segments, count)) throw new RangeError('技能帧表覆盖无效：' + key);
        if (!Object.hasOwn(_segOverridesApplied, key)) {
          _segOverridesApplied[key] = { def: def, had: Object.hasOwn(def, 'segments'), value: def.segments };
        }
        def.segments = JSON.parse(JSON.stringify(entry.segments));
        // 同一 createLegacy 里再次 applyInput 时，已装载的技能要用新段表重新装载（三种键形一起清）。
        delete SKILLS[parts[0]];
        const cn = chrCN(parts[0]);
        if (cn !== parts[0]) delete SKILLS[cn];
        const canon = canonKey(parts[0]);
        if (canon && canon !== parts[0] && canon !== cn) delete SKILLS[canon];
      }
    }
    function applyInput(input) {
      // 帧表覆盖先于任何技能装载：ensureChar / loadSkillsFor 之后改 DATA_SKILLS_DB 已经晚了。
      applySkillSegmentOverrides(input.skillSegmentOverrides);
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
    // ★ resource-anomaly-consumption（2026-12-11）：轴级输入的当前值（与 calculationSettings 同一份口径）。
    //   只给判定用：某个未知生成量的轴级输入被用户填了非 0 ⇒ 这条资源在**本轴**不再是「未知生成」。
    function axisInputValues() {
      const fields = (typeof AxisIn !== 'undefined' && AxisIn.fields) ? AxisIn.fields() : [];
      return Object.fromEntries(fields.map(field => [field.key, AxisIn.val(field.key)]));
    }
    ${resourceLedgerSource}
    ${resourceAnomalySource}
    ${resourceStateSource}
    // ★ B2b：loader 本体不在工厂顶层注入 —— 它必须是 window.Mech 那个 IIFE 的局部函数，
    //   才能复用正式写口 _set / 表达式求值器 _num（见 resourceModelRuntimeSource.js 的锚点 ①）。
    ${blazeRowSource}
    ${rowOverridesSource}
    ${echoLoadoutSource}
    ${targetQueueSource}
    ${buffWindowTraceSource}
    function uiAxisList() {
      const src = window.DATA_UI_AXES && Array.isArray(window.DATA_UI_AXES.presets) ? window.DATA_UI_AXES.presets : [];
      if (src.length) return src.filter(item => item && item.id).map(item => ({
        id: item.id, name: item.name || item.id, category: item.category || 'verified',
        note: typeof item.note === 'string' ? item.note : ''
      }));
      return PLANS.filter(plan => !plan.hidden).map(plan => ({ id: plan.id, name: plan.name, category: 'verified', note: '' }));
    }
    function uiAxisDefaultId() {
      if (window.DATA_UI_AXES && window.DATA_UI_AXES.default) return window.DATA_UI_AXES.default;
      const list = uiAxisList();
      return list.length ? list[0].id : '';
    }
    return {
      rowSettings, parseRowOverrides,
      // 轴卡/方案导入与 UI 保存共用同一份资源覆盖归一化；坏输入在返回前拒绝，不落盘。
      normalizeResourceStateOverrides(input) {
        if (!input || !Array.isArray(input.rows)) return input;
        return { ...input, rows: input.rows.map(row => {
          if (!row || typeof row !== 'object') return row;
          if (!Object.hasOwn(row, 'resourceStateOverrides') && !Object.hasOwn(row, 'resourceFixes')) return row;
          // ★ resource-anomaly-consumption（2026-12-11）：行级资源异常处置与覆盖同一处归一化
          //   （轴卡/方案导入与 UI 保存共用；坏输入在返回前拒绝，不落盘）。
          const clean = readResourceStateOverrides(chrCN(row.chr), row.resourceStateOverrides);
          const fixes = readResourceFixes(chrCN(row.chr), row.resourceFixes, row.skill);
          const next = { ...row };
          if (Object.keys(clean).length) next.resourceStateOverrides = clean;
          else delete next.resourceStateOverrides;
          if (fixes) next.resourceFixes = fixes;
          else delete next.resourceFixes;
          return next;
        }) };
      },
      // 乘区词表与中文名取自原版（DATA_ZONES / ZONE_LABEL），UI 只补原版没登记的键。
      zones: () => ({
        add: window.DATA_ZONES?.add ?? [],
        buffOnly: window.DATA_ZONES?.buffOnly ?? [],
        sideChannel: window.DATA_ZONES?.sideChannel ?? [],
        all: window.DATA_ZONES?.all ?? [],
        labels: typeof ZONE_LABEL === 'object' ? { ...ZONE_LABEL } : {},
      }),
      catalog: () => ({
        // ★ 2026-12-15：Vue 轴库只展示 DATA_UI_AXES 的三类轴（已核验 / 待核验；自建轴由本地工作区提供）。
        //   旧预设 plan_jin / plan_zanfei 与隐藏参考方案仍保留在 PLANS，旧测试/引擎按 id 调用不受影响。
        presets: uiAxisList(),
        defaultPresetId: uiAxisDefaultId(),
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
        // ★ 2026-12-15：待核验轴带完整 input（轴行 + 配装 + 帧表覆盖），直接返回快照；
        //   已核验轴沿用 PLANS（含 hidden 参考方案，供基准体系与测试按 id 调用）。
        const uiPending = (window.DATA_UI_AXES && Array.isArray(window.DATA_UI_AXES.presets) ? window.DATA_UI_AXES.presets : [])
          .find(item => item && item.id === id && item.input && typeof item.input === 'object');
        if (uiPending) return JSON.parse(JSON.stringify(uiPending.input));
        const plan = PLANS.find(item => item.id === id);
        if (!plan) throw new RangeError('未知预设：' + id);
        const out = {version: 1, presetId: id, rows: plan.axis};
        if (plan.skillSegmentOverrides && typeof plan.skillSegmentOverrides === 'object' && !Array.isArray(plan.skillSegmentOverrides)) {
          out.skillSegmentOverrides = JSON.parse(JSON.stringify(plan.skillSegmentOverrides));
        }
        return out;
      },
      teamView(input) {
        applyInput(input);
        return Object.entries(TEAM).filter(([, key]) => key).map(([slot, key]) => {
          const cfg = ECHO_CONFIG[key];
          const weaponName = wpOf(key).name || '';
          const first4c = first4cOf(key)?.name || '';
          return { slot, key, name: chrCN(key), chain: cfg.chain || 0,
            axisFields: (axisFieldsDecl(key)?.fields ?? []).map(({ row, label }) => ({ row, label })),
            weapon: cfg.weapon || 1, weaponName, set: cfg.set, first4c, echo: echoLoadoutView(input, key),
            skills: (SKILLS[key] || []).map(({id, name, type, branch, group, sname}) => {
              // ★ parallel/skill-segments（阶段 1）：段表从**数据侧**读 —— 引擎 loadSkillsFor 的白名单
              //   不拷 segments，阶段 1 也不改引擎（数值路径 0 行）。这里只给只读展示用：
              //   段号 / 倍率 / 前摇 / 判定 / 后摇 / 取消窗；pending-video = 帧位未录入（不是猜的值）。
              //   ⚠ 本文件整体是模板字符串：注释里不许出现反引号与美元花括号。
              const db = window.DATA_SKILLS_DB;
              const list = (db && (db[key] || db[chrCN(key)])) || [];
              const def = list.find(item => item.code === id);
              return { id, name, type, branch, group, sname,
                // ★ C704：响应派生技能（数据侧 harmResp.respSkill）—— 轴里不计直伤（引擎拒绝并写 respDerived）。
                //   catalog/teamView 阶段多数角色还没经 ensureChar 注册 ⇒ 回落到同一份 DATA_CHAR_DB（同 characters 口径）。
                respOnly: (CHARS[key]?.harmResp?.respSkill
                  || CHAR_DB.find(char => canonKey(char.k) === key)?.harmResp?.respSkill) === id,
                hits: def && Array.isArray(def.hits) ? def.hits.slice() : null,
                segments: def && def.segments ? JSON.parse(JSON.stringify(def.segments)) : null };
            }),
            weapons: [...new Set([weaponName, ...(WEAPON_DB[charWType(key)] || []).map(w => w.n)])].filter(Boolean),
            echoes: [...new Set([first4c, ...first4cList(key).map(e => e.name)])].filter(Boolean)
          };
        });
      },
      teamAxis(input) {
        applyInput(input);
        const keys = [TEAM.main, TEAM.sub1, TEAM.sub2];
        // ★ 2026-12-15：默认轴优先匹配 UI 轴库（已核验 / 待核验），不再匹配已隐藏的旧预设，
        //   否则换人不换队时会把旧 48 行预设轴顶回来。
        const ui = window.DATA_UI_AXES && Array.isArray(window.DATA_UI_AXES.presets) ? window.DATA_UI_AXES.presets : [];
        for (const item of ui) {
          if (!item || !item.id) continue;
          let team = null, axis = null;
          if (item.input && item.input.team && Array.isArray(item.input.rows)) {
            team = item.input.team; axis = item.input.rows;
          } else {
            const plan = PLANS.find(p => p && p.id === item.id);
            if (plan) { team = plan.team; axis = plan.axis; }
          }
          if (!team || !axis) continue;
          if (keys.every((key, i) => key === [team.main, team.sub1, team.sub2][i])) return axis;
        }
        const legacy = PLANS.find(p => !p.hidden
          && keys.every((key, i) => key === [p.team.main, p.team.sub1, p.team.sub2][i]));
        return legacy ? legacy.axis : buildDefaultAxisForTeam(keys);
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
          // ★ resource-buff-editing：行级资源覆盖（本行前/后 DATA_STATES 值）随事件带进引擎。
          //   默认无键 ⇒ 观察层一次都不写（旧轴逐位不变）。
          ev.resourceStateOverrides = row?.resourceStateOverrides;
          // ★ resource-anomaly-consumption（2026-12-11）：行级「资源异常处置」（满消耗 / 手填消耗）。
          //   同样默认无键 ⇒ _raApplyFixes 一次都不写；一次确认只作用于**本行这一个事件**。
          ev.resourceFixes = row?.resourceFixes;
          ev.resourceGain = input.resourceRules?.[ev.skill];
          ev.blazeBefore = hasBlaze(ev) ? readBlazeBefore(row) : null;
        }
        // ★ B2a：统一资源模型运行时（默认关闭）—— 只在这里开/关；flag 关闭时 _rm 为惰性诊断对象，引擎一次都不读模型。
        window.__ResourceModelRuntime.open(input);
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
          effectOwners: res.effectOwners ?? [],
          spectroApplications: res.spectroApplications,
          resourceLedger: res.resourceLedger,
          // ★ B2a：模型运行时读数（enabled/ok/errors/steps/ledger）—— 只读诊断，不参与任何数字。
          resourceModelRuntime: window.__ResourceModelRuntime.report(),
          // ★ resource-buff-editing：逐行的资源流转台账（前值/后值/差值 + 覆盖痕迹）。
          axisInitial: res.axisInitial ?? {},
          resourceStateLedger: res.resourceStateLedger ?? [],
          // ★ K1（parallel/dmg-queue-k1-pilot）：**牌型队列的只读视图**（角色 → 队列名 → {max,types,unknown,entries}）。
          //   只含声明了 types 的 K1 队列（当前 = 弗洛洛【乐声】）；其余角色为空对象 ⇒ 界面那一段不渲染。
          seq: res.seq ?? {},
          // ★ resource-anomaly-consumption（2026-12-11）：**唯一判定**结果 ——
          //   生成行（生成量未知）/ 消耗方异常 / 被动方异常，三处 UI 都只读这一份。
          resourceAnomalies: resAnomalyScan(input.rows, res.resourceStateLedger, axisInputValues()),
          cumulative: effect && res.cumSeries
            ? effCumSeries(res.cumSeries, res.effDetail, effect) : res.cumSeries
        };
      }
    };
  }`
}
