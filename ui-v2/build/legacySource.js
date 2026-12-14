import { readFileSync } from 'node:fs'
import { parse } from 'acorn'

const root = new URL('../../', import.meta.url)
export const legacyHtml = new URL('鸣潮伤害模拟器.html', root)

export function legacySources() {
  const html = readFileSync(legacyHtml, 'utf8')
  const files = [...html.matchAll(/^\s*<script src="(data\/[^/"<>]+\.js)"><\/script>/gm)]
    .map(([, name]) => new URL(name, root))
  const inline = [...html.matchAll(/^\s*<script>\s*\n([\s\S]*?)^\s*<\/script>/gm)]
    .map(([, body]) => body).filter(body => body.includes('function runSimulation('))
  if (!files.length || inline.length !== 1) throw new Error('无法定位原版脚本或数据清单')
  const filesAndCode = files.map(file => [file, readFileSync(file, 'utf8')])
  return { files, body: inline[0], data: filesAndCode.map(([, code]) => code) }
}

export function sliceEngine(body) {
  const statements = parse(body, { ecmaVersion: 'latest' }).body
  const names = node => node.declarations?.map(d => d.id.name) ?? [node.id?.name]
  const locate = name => {
    const index = statements.findIndex(node => names(node).includes(name))
    if (index < 0) throw new Error(`原版脚本缺少计算锚点 ${name}`)
    return index
  }
  const block = (first, last) => {
    if (first > last) throw new Error('原版计算语句顺序发生变化')
    const result = body.slice(statements[first].start, statements[last].end)
    if (result.includes('function recalc(')) throw new Error('原版切片包含界面重算入口')
    return result
  }
  const coreEnd = locate('AXIS_ZANFEI') - 1
  // 经典脚本中 window 属性同时是裸标识符，工厂内显式保留这两个绑定。
  const aliases = statements.slice(0, coreEnd + 1).flatMap(node => {
    const member = node.expression?.left
    const name = member?.property?.name
    return member?.object?.name === 'window' && ['Mon', 'Mech'].includes(name)
      ? [{ end: node.end, code: `\n${name} = window.${name};` }] : []
  })
  let core = block(0, coreEnd)
  for (const { end, code } of aliases.reverse()) {
    const index = end - statements[0].start
    core = core.slice(0, index) + code + core.slice(index)
  }
  const plan = block(locate('AXIS_ZANFEI'), locate('renderPlanBar') - 1)
  const effects = block(locate('EFFECTS'), locate('canApplyEffect'))
  const helpers = ['applyPlan', 'axisState', 'COND_GLOBAL', 'axisFieldsDecl', '_axisRowFieldValues', 'currentAxis', 'condKeysOf',
    'loadSkillsFor', 'ensureChar', 'brkOf', 'buildDefaultEchoConfig', 'firstSkillOf',
    'harmCfg', 'CHAR_MODES',
    // ★ lane-ev1（通用事件框架）：模式时间线整族必须整段带进切片 —— `Mech` 导出对象与 `runSimulation`
    //   都会直接引用它们；漏一个就是 `ReferenceError: modeAt is not defined`（切片是白名单，不是全量）。
    '__MODE_TL', 'modeTLInit', 'modeTLEnd', 'modeTLCursor', '_modeAtX', 'modeAt', 'modeBefore', '_modeBaseOf',
    'modeOfChr', 'echoCur', 'calcSid', 'effCumSeries', 'buildDefaultAxisForTeam',
    'LAST_RES', 'condKeysOfRow', 'resNameOfChr', 'MANUAL_HINTS', 'AxisFieldsApply', 'rowBuffStates', 'normalizeBuffStates',
    'setNameOf', 'manualTeamCtx', '_manualSrcKind', '_manualOwner', '_manualInTeam', '_manualTrigMatch',
    '_manualAffectsRow', 'collectManualBuffs', 'ZONE_LABEL']
  return [core, plan, effects, ...helpers.map(name => block(locate(name), locate(name)))].join('\n\n')
}
