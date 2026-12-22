<script setup>
import { computed } from 'vue'
import { buffDisplayName } from './buffDisplayText.js'
import { buffContributionText, buffWindowView } from './buffEvidenceText.js'
import { closeReasonLabel } from './resourceFlow.js'
import { buffStatusView, buffTriggerText, collectBuffTree } from './buffCatalog.js'
import { formatSeconds } from './skillSegments.js'
import CollapsibleHelp from './CollapsibleHelp.vue'

const props = defineProps({
  groups: { type: Object, default: () => ({}) }, states: { type: Object, default: () => ({}) },
  zoneLabels: { type: Object, default: () => ({}) }, names: { type: Map, default: () => new Map() },
  hits: { type: Array, default: () => [] }, buffWindows: { type: Array, default: () => [] },
  members: { type: Array, default: () => [] },
})
const emit = defineEmits(['change', 'locateRow', 'editLoadout'])
const evidenceKind = trace => {
  if (trace.sourceKind && trace.sourceKind !== 'other') return trace.sourceKind
  if (trace.fromSet || /件套/.test(trace.name || '') || String(trace.id).startsWith('set_')) return 'set'
  if (String(trace.id).startsWith('wp:')) return 'weapon'
  if (String(trace.id).startsWith('first-echo:')) return 'firstEcho'
  if (/固有/.test(trace.name || '')) return 'innate'
  if (/^ss_yanlan/.test(trace.id) || /下次延奏|烟岚|延奏/.test(trace.name || '')) return 'outro'
  if (/^sui_effcap/.test(trace.id) || /共鸣解放/.test(trace.name || '')) return 'liberation'
  if (/^ss_shanhe_er_dmg/.test(trace.id)) return 'outro'
  if (/共鸣技能/.test(trace.name || '')) return 'skill'
  if (/变奏/.test(trace.name || '')) return 'intro'
  if (/常态攻击|普攻/.test(trace.name || '')) return 'normal'
  return 'other'
}
const ownerFromName = name => props.members.find(member => String(name || '').startsWith(member.name))?.name || ''
const ownerFromSetId = id => {
  const setId = /^(set_)?([^_]+)_p\d/.exec(String(id))?.[2]
  return props.members.find(member => member.set && member.set === setId)?.name || ''
}
const evidenceOwner = (trace, hit) => trace.owner || trace.sourceChr || trace.chr
  || ownerFromName(trace.name) || ownerFromSetId(trace.id) || hit?.chr || ''
const statusFromWindow = window => {
  const traces = props.hits.flatMap(hit => hit?.buffTrace ?? []).filter(trace => trace.id === window.id)
  if (traces.some(trace => trace.status === 'skill')) return 'skill'
  if (traces.some(trace => trace.status === 'character')) return 'character'
  if (traces.some(trace => trace.status === 'red')) return 'red'
  if (props.hits.some(hit => hit?.buffIds?.includes(window.id) || hit?.detail?.appliedBuffIds?.includes(window.id))) return 'skill'
  const start = Number(window.start)
  const end = Number.isFinite(Number(window.end)) ? Number(window.end) : Infinity
  const closedAt = Number.isFinite(Number(window.closedAt)) && Number(window.closedAt) > 0 ? Number(window.closedAt) : Infinity
  const stop = Math.min(end, closedAt)
  if (!Number.isFinite(start)) return 'unknown'
  const active = props.hits.filter(hit => Number(hit?.t) >= start - 1e-9 && Number(hit?.t) <= stop + 1e-9)
  if (active.length) return 'unknown'
  if (props.hits.length && props.hits.every(hit => Number(hit?.t) < start - 1e-9)) return 'inactive'
  if (props.hits.length && props.hits.every(hit => Number(hit?.t) > stop + 1e-9)) return 'red'
  return 'unknown'
}
const mergedGroups = computed(() => {
  const entries = new Map()
  for (const list of Object.values(props.groups ?? {})) for (const buff of Array.isArray(list) ? list : []) if (buff?.id) entries.set(buff.id, { ...buff })
  for (const hit of props.hits) {
    for (const trace of hit?.buffTrace ?? []) {
      if (!trace?.id || entries.has(trace.id)) continue
      entries.set(trace.id, { id: trace.id, name: trace.name, status: trace.status || 'unknown', effect: trace.effect === true,
        sourceKind: evidenceKind(trace),
        sourceChr: evidenceOwner(trace, hit), sourceSkill: trace.skill || trace.sourceSkill || null,
        sourceType: trace.sourceType || null, chain: trace.chain || null, setName: trace.setName || null, fromSet: trace.fromSet || null,
        sourceRowIdx: Number.isInteger(trace.sourceRowIdx) ? trace.sourceRowIdx : null,
        sourceLabel: null, sourceSkillName: trace.sourceSkillName || null, sourceAction: trace.sourceAction || '', triggerAt: Number.isFinite(trace.t) ? trace.t : null,
        triggerKind: Number.isInteger(trace.sourceRowIdx) ? 'skill' : 'passive', canForceOn: false, readOnly: true })
    }
    for (const id of [...(hit?.effectBuffIds ?? []), ...(hit?.buffIds ?? [])]) {
      if (!id || entries.has(id)) continue
      const index = hit?.buffIds?.indexOf(id) ?? -1
      entries.set(id, { id, name: hit?.buffs?.[index], status: hit?.buffIds?.includes(id) ? 'skill' : 'unknown', effect: hit?.effectBuffIds?.includes(id) === true,
        sourceKind: String(id).startsWith('wp:') ? 'weapon' : String(id).startsWith('set_') ? 'set' : 'other',
        sourceChr: hit?.chr || '', sourceSkill: hit?.code || hit?.sid || null, sourceType: hit?.type || null,
        chain: null, setName: null, sourceRowIdx: Number.isInteger(hit?.rowIdx) ? hit.rowIdx : null,
        sourceLabel: null, sourceSkillName: hit?.name || null, triggerAt: Number.isFinite(hit?.t) ? hit.t : null,
        triggerKind: Number.isInteger(hit?.rowIdx) ? 'skill' : 'passive', canForceOn: false, readOnly: true })
    }
  }
  for (const window of props.buffWindows) {
    if (!window?.id) continue
    const previous = entries.get(window.id)
    const sourceRowIdx = Number.isInteger(window.sourceRowIdx) ? window.sourceRowIdx : previous?.sourceRowIdx ?? null
    const inferred = { id: window.id, name: window.name || previous?.name, sourceKind: previous?.sourceKind, fromSet: previous?.fromSet || window.fromSet }
    entries.set(window.id, { ...(previous ?? {}), id: window.id, name: window.name || previous?.name,
      status: previous?.status ?? statusFromWindow(window),
      sourceKind: evidenceKind(inferred),
      sourceChr: ownerFromName(window.name) || ownerFromSetId(window.id) || previous?.sourceChr || window.sourceChr || '', sourceSkill: previous?.sourceSkill ?? null,
      sourceType: previous?.sourceType ?? null, chain: previous?.chain ?? null, setName: previous?.setName ?? null,
      sourceRowIdx, sourceLabel: previous?.sourceLabel ?? null,
      sourceSkillName: window.sourceSkillName || previous?.sourceSkillName || null,
      triggerAt: Number.isFinite(window.start) ? window.start : previous?.triggerAt ?? null,
      triggerKind: sourceRowIdx == null ? 'passive' : 'skill', window })
  }
  return { ...props.groups, evidence: [...entries.values()].filter(buff => !Object.values(props.groups ?? {}).some(list => list?.some(item => item.id === buff.id))) }
})
const normalizedGroups = computed(() => {
  const groups = Object.fromEntries(Object.entries(mergedGroups.value).map(([key, list]) => [key, (Array.isArray(list) ? list : []).map(buff => ({ ...buff }))]))
  const isMember = value => props.members.some(member => [member.key, member.name].includes(value))
  for (const list of Object.values(groups)) for (const buff of list) {
    if (buff.sourceKind === 'set' && !isMember(buff.sourceChr)) {
      const owner = props.members.find(member => member.set && (member.set === buff.fromSet || member.set === buff.setName))
      if (owner) buff.sourceChr = owner.name
    }
  }
  return groups
})
const tree = computed(() => collectBuffTree(normalizedGroups.value, props.members, props.names))
const sections = computed(() => {
  const result = tree.value.members.map(member => ({ ...member, groups: member.groups.filter(group => group.items.length) }))
  if (tree.value.unmatched.length) result.push({ key: 'unmatched', label: '来源未确认的证据', groups: [{ id: 'unmatched', label: '来源未确认', items: tree.value.unmatched.map(buff => ({ ...buff, categoryLabel: '来源未确认' })) }] })
  return result
})
const statusOf = buff => buffStatusView(buff)
const displayName = name => buffDisplayName(name, props.zoneLabels)
const zoneText = zone => zone && props.zoneLabels?.[zone] ? props.zoneLabels[zone] : ''
const sourceBase = buff => buff.sourceLabel || buffTriggerText(buff, props.names)
const sourceAction = buff => buff.sourceAction || (buff.effect ? `附加${buff.effect}后` : buff.triggerKind === 'passive' ? '常驻生效' : '触发后')
const fullText = (buff, category) => [displayName(buff.name), category, zoneText(buff.zone), `来源：${sourceBase(buff)} · ${sourceAction(buff)}`, statusOf(buff).label].filter(Boolean).join('\n')
function change(buff, value) {
  if (buff.readOnly) return
  const states = { ...props.states }
  if (value === 'auto') delete states[buff.id]
  else states[buff.id] = value
  emit('change', states)
}
function windowDetail(buff) {
  const window = buff.window
  if (!window) return ''
  const view = buffWindowView(window)
  const closed = window.closedAt == null ? closeReasonLabel(window.closeReason) : `${closeReasonLabel(window.closeReason)} · ${formatSeconds(window.closedAt)} 秒`
  return `${view.stateLabel}；${closed}；${view.sourceRole} · ${view.sourceSkill}`
}
function evidenceSummary(buff) {
  return props.hits.flatMap((hit, hitIndex) => {
    const trace = hit?.buffTrace?.find(item => item.id === buff.id)
    if (!trace && !hit?.buffIds?.includes(buff.id) && !hit?.effectBuffIds?.includes(buff.id)) return []
    const contribution = buffContributionText(trace?.contribution, props.zoneLabels)
    return [`命中 ${hitIndex + 1} · ${formatSeconds(hit.t)} 秒${trace?.exclusionReason ? ` · ${trace.exclusionReason}` : ''}${contribution ? ` · ${contribution}` : ''}`]
  }).join('；')
}
</script>

<template>
  <details class="buff-catalog" aria-label="逐条 Buff 分类" data-buff-catalog>
    <summary class="buff-catalog-summary"><h3>逐条 Buff</h3><small>按角色与来源逐层展开</small></summary>
    <div class="buff-catalog-body">
      <header class="buff-catalog-header"><div><CollapsibleHelp label="功能说明"><p>按当前配队角色与来源分类查看本行实际吃到、角色可享受但本技能未吃到、角色未享受。</p></CollapsibleHelp></div><button type="button" :disabled="!Object.keys(states).length" @click="emit('change', {})">全部恢复自动</button></header>
      <p v-if="!sections.length" class="buff-catalog-empty">当前行没有可列出的 Buff。</p>
      <details v-for="member in sections" :key="member.key" class="buff-member" :data-buff-member="member.key">
        <summary class="buff-member-title">{{ member.label }}<small>{{ member.groups.reduce((count, group) => count + group.items.length, 0) }} 项</small></summary>
        <details v-for="group in member.groups" :key="group.id" class="buff-source-group" :data-buff-group="group.id">
          <summary class="buff-source-title">{{ group.label }}<small>{{ group.items.length }} 项</small></summary>
          <ul>
            <li v-for="buff in group.items" :key="buff.id" :class="`is-${statusOf(buff).key}`" :data-buff-id="buff.id">
              <div class="buff-copy">
                <span class="buff-category-text">{{ buff.categoryLabel }}</span>
                <button type="button" class="buff-name" :title="fullText(buff, buff.categoryLabel)">{{ displayName(buff.name) }}</button>
                <small v-if="zoneText(buff.zone)" class="buff-zone"> · {{ zoneText(buff.zone) }}</small>
                <small class="buff-source"> · 来源：{{ sourceBase(buff) }}</small>
                <small class="buff-action"> · {{ sourceAction(buff) }}</small>
                <small v-if="buff.statusNote" class="buff-status-note"> · {{ buff.statusNote }}</small>
              </div>
              <strong class="buff-state">{{ statusOf(buff).label }}</strong>
              <select v-if="!buff.readOnly" :value="states[buff.id] ?? 'auto'" :aria-label="`${displayName(buff.name)} 开关`" @change="change(buff, $event.target.value)"><option value="auto">自动</option><option value="on" :disabled="buff.canForceOn === false">强制生效</option><option value="off">强制不触发</option></select>
              <button v-else type="button" class="buff-readonly" @click="emit('editLoadout', buff.sourceChr)">去高级配装</button>
              <div class="buff-evidence-inline">
                <p v-if="buff.window">{{ windowDetail(buff) }}</p>
                <p v-if="evidenceSummary(buff)">{{ evidenceSummary(buff) }}</p>
                <button v-if="Number.isInteger(buff.sourceRowIndex)" type="button" @click="emit('locateRow', buff.sourceRowIndex)">定位到第 {{ buff.sourceRowIndex + 1 }} 步</button>
              </div>
            </li>
          </ul>
        </details>
      </details>
    </div>
  </details>
</template>

<style scoped>
.buff-catalog { margin-block: .65rem; border: 1px solid var(--line); border-radius: .45rem; padding: .45rem .6rem; background: var(--surface); }
.buff-catalog-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: .35rem .6rem; cursor: pointer; }
.buff-catalog-summary h3 { display: inline; margin: 0; font-size: .95rem; }
.buff-catalog-summary small { color: var(--muted); font-size: .74rem; font-weight: 400; }
.buff-catalog-body { padding-top: .35rem; }
.buff-catalog-header { display: flex; flex-wrap: wrap; gap: .4rem .8rem; align-items: start; justify-content: space-between; margin-bottom: .5rem; }
.buff-catalog-header h3 { margin: 0; }
.buff-catalog-header p, .buff-catalog-empty { margin: .15rem 0 0; color: var(--muted); font-size: .8rem; }
.buff-member { margin-top: .55rem; padding-top: .4rem; border-top: 1px solid var(--line); }
.buff-member-title { color: var(--text); font-size: .92rem; font-weight: 650; cursor: pointer; }
.buff-member-title small { margin-inline-start: .4rem; color: var(--muted); font-size: .74rem; font-weight: 400; }
.buff-source-group { margin: .35rem 0 .35rem .55rem; padding-inline-start: .45rem; border-inline-start: 2px solid color-mix(in srgb, var(--accent) 35%, var(--line)); }
.buff-source-title { color: var(--accent); font-size: .78rem; font-weight: 650; cursor: pointer; }
.buff-source-title small { margin-inline-start: .35rem; color: var(--muted); font-size: .72rem; font-weight: 400; }
.buff-source-group ul { list-style: none; padding: 0; margin: .25rem 0 0; display: grid; gap: .3rem; }
.buff-source-group li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: .35rem .6rem; align-items: start; padding: .4rem .5rem; background: var(--surface); border: 1px solid var(--line); border-radius: .35rem; }
.buff-copy { min-width: 0; font-size: .82rem; overflow-wrap: anywhere; }
.buff-category-text { display: block; color: var(--accent); font-size: .72rem; }
.buff-name { padding: 0; color: var(--text); background: none; border: 0; font: inherit; font-weight: 650; text-decoration: underline dotted var(--accent); text-underline-offset: 3px; cursor: help; }
.buff-zone { color: var(--info); }
.buff-source, .buff-status-note { color: var(--muted); }
.buff-action { color: var(--accent); }
.buff-state { font-size: .78rem; white-space: nowrap; }
.is-skill .buff-state { color: var(--success); }
.is-character .buff-state { color: var(--warning); }
.is-red .buff-state { color: var(--danger); }
.is-inactive .buff-state, .is-unknown .buff-state { color: var(--muted); }
.buff-readonly { color: var(--muted); font-size: .74rem; }
.buff-evidence-inline { grid-column: 1 / -1; color: var(--muted); font-size: .74rem; }
.buff-evidence-inline p { margin: .15rem 0; }
@media (max-width: 720px) {
  .buff-source-group li { grid-template-columns: minmax(0, 1fr) auto; }
  .buff-evidence-inline { grid-column: 1 / -1; }
  .buff-state { white-space: normal; text-align: right; }
}
</style>
