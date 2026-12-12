import { h, nextTick, ref, render } from 'vue'
import SkillDamageSegments from './SkillDamageSegments.vue'
import { selectAxisHealth } from './axisHealth.js'
import { countAggregateCells, highlightIssue, measureAxis } from './axisHealthDom.js'

// 仅在体检时复用正式段表，离屏核对文案。多段技能无逐段账本是合法情况，不能据此断言界面重复。
function collectAggregates(contexts, result, rowSkill) {
  const host = globalThis.document?.createElement?.('div')
  if (!host) return
  const cache = new Map()
  try {
    contexts.forEach((context, index) => {
      const skill = rowSkill(context.row)
      if (!(skill?.hits?.length > 1)) return
      const row = result.rows[index]
      const hits = row.hitIndexes.map(i => result.hits[i])
      if (hits.some(hit => Number.isInteger(hit.segmentIndex))) return
      if (!cache.has(skill)) {
        render(h(SkillDamageSegments, { skill, row: { ...row, hits } }), host)
        cache.set(skill, countAggregateCells(host))
      }
      context.aggregateCount = cache.get(skill)
    })
  } finally { render(null, host) }
}

export function useAxisHealth(props, { viewport, drawer, inspected, rowSkill, focusRow, openRow, openEvent }) {
  const panel = ref(null)
  function openHealth() {
    const active = drawer.value.isOpen() ? drawer.value.$el : null
    const samples = measureAxis(viewport.value, active, inspected.value?.rowIndex)
    const rows = props.rotation.inspectAxis()
    collectAggregates(rows, props.result, rowSkill)
    const issues = selectAxisHealth({ rows, result: props.result, ...samples })
    panel.value.open(issues, active ? '已检查整条轴和当前行的输入、布局。定位不会自动修复。'
      : '已检查整条轴和轴表布局。要检查正在编辑的输入与抽屉尺寸，请在行检查器中打开轴体检。')
  }
  async function locateIssue(issue) {
    const row = issue.rowIndex == null ? null : props.rows[issue.rowIndex]
    if (!row) {
      if (drawer.value.isOpen() && !drawer.value.close(() => highlightIssue(viewport.value, issue))) return
      if (!inspected.value) highlightIssue(viewport.value, issue)
      return
    }
    if (row.event) {
      if (drawer.value.isOpen()) drawer.value.close(() => openEvent(row))
      else openEvent(row)
      return
    }
    if (!drawer.value.isOpen()) await focusRow(row.key)
    if (!openRow(row)) return
    await nextTick()
    highlightIssue(drawer.value.$el, issue)
  }
  return { panel, openHealth, locateIssue }
}
