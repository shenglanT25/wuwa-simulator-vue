// 页面测量和定位独立于纯选择器。关闭的抽屉没有可靠尺寸，不把零宽当成异常。
const one = (root, selector) => root?.querySelector?.(selector)
const all = (root, selector) => Array.from(root?.querySelectorAll?.(selector) ?? [])
const rect = node => node?.getBoundingClientRect?.()
const width = node => Math.round(rect(node)?.width || 0)
const controls = 'input, select, textarea'

export function measureAxis(viewport, drawer, rowIndex) {
  const table = one(viewport, '.rotation-table')
  const wrapper = one(drawer, '.seg-damage-table-wrap')
  const layout = {
    viewport: viewport?.clientWidth || width(viewport), table: width(table),
    viewportRight: rect(viewport)?.right, lastColumnRight: rect(one(table, 'thead th:last-child'))?.right,
    lanes: width(one(viewport, '.rotation-table th.axis-buff-col')), rowIndex,
    drawer: wrapper?.clientWidth || width(drawer), segmentTable: width(one(wrapper, '.seg-damage-table')),
  }
  const invalid = []
  all(drawer, controls).forEach((node, key) => {
    if (!node.willValidate || node.validity?.valid !== false) return
    const label = node.getAttribute('aria-label') || node.labels?.[0]?.textContent.trim() || '本行输入'
    invalid.push({ rowIndex, key, message: `${label} = ${node.value || '空'} · ${node.validationMessage}` })
  })
  for (const alert of all(drawer, '.row-settings-error, .rf-error, .rai-error')) {
    invalid.push({ rowIndex, message: alert.textContent.trim() })
  }
  return { layout, invalid, dirtyRow: one(drawer, '[data-resource-dirty]') ? rowIndex : null }
}

// 只数桌面段表内真实重复的占位文字。段号各异、汇总行或另一个布局的卡片均不计入。
export function countAggregateCells(root) {
  return all(root, '.seg-damage-table tbody .seg-aggregate').filter(node => node.textContent.trim() === '当前聚合结算').length
}

const sections = {
  table: '.rotation-table', lastColumn: '.rotation-table thead th:last-child', lanes: '.rotation-table th.axis-buff-col',
  settings: '.row-settings', conditions: '.cond-block', dead: '[data-dead-fields]', seed: '.axis-start',
  inactive: '[data-axis-fields-inactive]', segments: '.skill-damage-segments', plan: '.skill-segment-plan',
  candidate: '.row-buff-overrides', window: '[data-buff-flow]', resources: '[data-resource-flow]',
  anomaly: '[data-row-resource-section]', invalid: '.row-settings-error, .rf-error, .rai-error', times: '[data-row-times]',
}

export function highlightIssue(root, { section, key }) {
  let target = one(root, sections[section])
  // 用属性值比较，不把导入的 Buff id 或资源名拼进选择器。
  const attributes = { candidate: 'title', window: 'data-buff-id', seed: 'data-axis-start', resources: 'data-resource', anomaly: 'data-anomaly-id' }
  const attr = attributes[section]
  if (attr && key != null) target = all(section === 'seed' ? root : target, `[${attr}]`).find(el => el.getAttribute(attr) === key) ?? target
  if (section === 'invalid' && Number.isInteger(key)) target = all(root, controls)[key] ?? target
  target ??= root
  for (let node = target; node && node !== root; node = node.parentElement) {
    if (node.tagName === 'DETAILS') node.open = true
  }
  target?.scrollIntoView?.({ block: 'center', inline: 'nearest' })
  const control = target?.matches?.(controls) ? target : one(target, controls)
  control?.focus({ preventScroll: true })
  target?.animate?.([{ outline: '3px solid var(--accent)' }, { outline: '3px solid transparent' }], 1800)
}
