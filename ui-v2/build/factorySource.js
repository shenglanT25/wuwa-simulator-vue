import { sliceEngine } from './legacySource.js'

// 旧引擎使用可变全局。每场计算独立执行原始声明，外部只取得限定的读数接口。
export function factorySource({ data, body }) {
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
    ${sliceEngine(body)}
    function renderPlanBar() {}
    function renderTeamBar() {}
    function renderAxisTable() {}
    function recalc() {}
    return {
      catalog: () => ({
        presets: PLANS.map(({id, name}) => ({id, name})),
        axisInputs: AxisIn.fields()
      }),
      preset(id) {
        const plan = PLANS.find(item => item.id === id);
        if (!plan) throw new RangeError('未知预设：' + id);
        return {version: 1, presetId: id, rows: plan.axis};
      },
      calculate(input) {
        if (input.presetId !== undefined) {
          this.preset(input.presetId);
          applyPlan(input.presetId);
        }
        if (input.team) Object.assign(TEAM, input.team);
        axisState = input.rows;
        COND_GLOBAL = input.conditions ?? {};
        if (input.critMode !== undefined) CRIT_MODE = input.critMode;
        for (const chr of new Set([...Object.values(TEAM), ...axisState.map(row => row.chr)])) {
          if (chr && !ensureChar(chr)) throw new RangeError('未知角色：' + chr);
        }
        for (const [chr, cfg] of Object.entries(input.loadout ?? {})) {
          if (!ensureChar(chr)) throw new RangeError('未知配装角色：' + chr);
          ECHO_CONFIG[chr] = migrateEchoCfg({ ...ECHO_CONFIG[chr], ...cfg });
        }
        if (input.target) {
          const { resist, hp, ...other } = input.target;
          Object.assign(TARGET_CFG, other, { resist: { ...TARGET_CFG.resist, ...resist } });
          if (hp !== undefined) TARGET_CFG.hp = monHpNorm(hp);
        }
        for (const [key, value] of Object.entries(input.axisInputs ?? {})) {
          if (!AxisIn.set(key, value)) throw new RangeError('无效轴级输入：' + key);
        }
        const res = runSimulation(currentAxis());
        const effect = res.effTotal || 0;
        return {
          total: res.cum + effect,
          direct: res.cum,
          effect,
          hits: res.hits,
          effectDetails: res.effDetail ?? [],
          cumulative: effect && res.cumSeries
            ? effCumSeries(res.cumSeries, res.effDetail, effect) : res.cumSeries
        };
      }
    };
  }`
}
