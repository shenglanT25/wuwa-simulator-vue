<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import AxisRowFields from './AxisRowFields.vue'
import AxisTimeInput from './AxisTimeInput.vue'
import AxisSkillSelect from './AxisSkillSelect.vue'
import AxisFollowUpRow from './AxisFollowUpRow.vue'
import AxisFollowUpCard from './AxisFollowUpCard.vue'
import AxisToolbar from './AxisToolbar.vue'
import AxisEventDialog from './AxisEventDialog.vue'
import { eventLabel, eventSummary } from './axisEvent.js'
import RowBreakdownDrawer from './RowBreakdownDrawer.vue'
import RowOverrideForm from './RowOverrideForm.vue'
import ShaoguangLedger from './ShaoguangLedger.vue'
import BlazeLedger from './BlazeLedger.vue'
import { selectRowBreakdown } from './rowBreakdown.js'
import { selectFollowUps } from './followUps.js'
import RowActions from './RowActions.vue'
import { useRotationWindow } from './useRotationWindow.js'
import { useMobileTimeFocus } from './useMobileTimeFocus.js'
import { skillDescription } from './skillOptions.js'
import { modeAtTime, skillsForMode } from './modeTimeline.js'
import './rotation.css'

const props = defineProps({ rows: Array, names: Map, result: Object, members: Array, rotation: Object, resourceRules: Object, applyResourceRules: Function, zoneLabels: Object })
// 展示列表混排手动轴行与只读的派生小行；派生行不进入可编辑输入。
const showFollowUps = ref(true)
const followUps = computed(() => selectFollowUps(props.rows, props.result))
const displayItems = computed(() => {
  const list = props.rows.map(row => ({ kind: 'row', key: row.key, row, t: row.t, order: row.rowIndex }))
  if (showFollowUps.value) {
    for (const item of followUps.value.items) list.push({ ...item, key: `fu-${item.hit.idx}`, t: item.hit.t, order: item.hit.idx ?? 0 })
    for (const group of followUps.value.unknownSeconds) list.push({ kind: 'unknown', key: `unk-${group.second}`, group, t: group.second, order: 0 })
  }
  const rank = { row: 0, auto: 1, attach: 1, unknown: 2 }
  return list.sort((a, b) => a.t - b.t || rank[a.kind] - rank[b.kind] || a.order - b.order)
})
const { desktop, viewport, rowHeight, followHeight, virtual, visible, before, after, measure, offsetOf } = useRotationWindow(displayItems)
const { keyboardSpace, focus: focusTime, blur: blurTime } = useMobileTimeFocus()
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const drawer = ref(null)
const eventDialog = ref(null)
const inspectedKey = ref(null)
const focusedKey = ref(null)
const selectedHit = ref(null)
const selectedFollowUp = ref(null)
const selectedFollowUpKind = ref(null)
const selectedUnknown = ref(null)
watch(() => props.result, () => { selectedHit.value = null })
defineExpose({ focusRow, inspectHit })
const inspected = computed(() => selectRowBreakdown(props.result,
  props.rows.find(row => row.key === inspectedKey.value)?.rowIndex))

const memberByActor = computed(() => new Map(props.members.flatMap(member => [[member.key, member], [member.name, member]])))
const rowMode = row => modeAtTime(memberByActor.value.get(row?.chr), props.rows, row?.t)
const rowSkills = row => skillsForMode(memberByActor.value.get(row?.chr), rowMode(row))
const rowSkill = row => memberByActor.value.get(row?.chr)?.skills.find(skill => skill.id === row?.skill)
function rowSkillDescription(row) {
  const skill = rowSkill(row)
  return skill?.name && skill.name !== skill.id ? skillDescription(skill) : ''
}
function rowCardDescription(row) {
  return [rowMode(row) ? `模态 · ${rowMode(row)}` : '', rowSkillDescription(row)].filter(Boolean).join(' · ')
}
const inspectedSkill = computed(() => rowSkill(inspected.value))
const editContext = computed(() => inspected.value && props.rotation.inspectSettings(inspected.value.rowIndex))

const followUpSummary = row => followUps.value.byRowIndex.get(row.rowIndex)
function followUpTitle(row) {
  const bucket = followUpSummary(row)
  if (!bucket) return ''
  const parts = []
  if (bucket.auto) parts.push(`自动协同 ${bucket.auto} 笔`)
  if (bucket.attach) parts.push(`同次施放追加 ${bucket.attach} 笔`)
  return `${parts.join('，')}，合计 ${format.format(bucket.total)}，至第 ${format.format(bucket.until)} 秒。本行直伤与派生分列，未重复计入。`
}

function inspect(row, event) {
  if (event.target.closest('.row-actions, .axis-field, .card-time, .card-skill')) return
  if (row.event) {
    openEvent(row)
    return
  }
  openRow(row)
}

function openEvent(row = null) {
  if (row) {
    eventDialog.value.open(row)
    return
  }
  const last = props.rows.at(-1)
  const chr = memberByActor.value.get(last?.chr)?.key ?? props.members[0]?.key ?? ''
  eventDialog.value.open({ t: last ? Number((last.t + 0.5).toFixed(2)) : 0, chr, event: 'fieldEnter' })
}

function saveEvent(draft, key) {
  if (key == null) {
    const added = props.rotation.appendEvent(draft)
    if (added == null) return props.rotation.error.value
    eventDialog.value.close()
    focusRow(added)
    return ''
  }
  if (!props.rotation.updateEvent(key, draft)) return props.rotation.error.value
  eventDialog.value.close()
  focusRow(key)
  return ''
}

function openRow(row, hitIndex = null) {
  inspectedKey.value = row.key
  selectedHit.value = hitIndex
  selectedFollowUp.value = null
  selectedFollowUpKind.value = null
  selectedUnknown.value = null
  drawer.value.open(() => focusRow(row.key))
}

function openFollowUp(item) {
  if (item.kind === 'unknown') {
    inspectedKey.value = null
    selectedHit.value = null
    selectedFollowUp.value = null
    selectedFollowUpKind.value = null
    selectedUnknown.value = item.group
    drawer.value.open(null)
    return
  }
  const owner = props.rows.find(row => row.rowIndex === item.ownerRowIndex)
  if (!owner) return
  openRow(owner)
  selectedFollowUp.value = item.hit
  selectedFollowUpKind.value = item.kind
}

async function inspectHit(rowIndex, hitIndex) {
  const row = props.rows[rowIndex]
  if (!row || !props.result.rows[rowIndex]?.hitIndexes.includes(hitIndex)) return
  if (!drawer.value.isOpen()) await focusRow(row.key)
  openRow(row, props.result.rows[rowIndex].hitIndexes.indexOf(hitIndex))
}

async function focusRow(key) {
  await nextTick()
  const row = props.rows.find(row => row.key === key)
  if (!row) return
  const selector = `[data-row-key="${key}"] .inspect-row`
  const index = displayItems.value.findIndex(item => item.kind === 'row' && item.row.key === key)
  if (virtual.value && !viewport.value.querySelector(selector)) {
    // 按展示列表的累计高度定位，派生小行也算在内。
    if (index >= 0) viewport.value.scrollTop = offsetOf(index)
    measure()
    await nextTick()
  }
  const button = viewport.value.querySelector(selector)
  button?.focus({ preventScroll: true })
  if (desktop.value) button?.scrollIntoView?.({ block: 'nearest' })
  else button?.closest('li')?.scrollIntoView({ block: 'center', inline: 'nearest' })
}

function insert(marker, key = inspectedKey.value) {
  const inserted = props.rotation.insertAfter(key, marker)
  if (inserted == null) return
  if (drawer.value.isOpen()) drawer.value.close(() => focusRow(inserted))
  else focusRow(inserted)
}

function onEdit(action, row) {
  const fallback = props.rows[row.rowIndex + 1]?.key ?? props.rows[row.rowIndex - 1]?.key
  if (props.rotation.edit(action, row.key)) focusRow(action === 'delete' ? fallback : row.key)
}

function sort() {
  if (props.rotation.sortByTime() && focusedKey.value !== null) focusRow(focusedKey.value)
}
</script>

<template>
  <section class="axis-panel" aria-labelledby="rotation-title" :class="{ 'is-time-keyboard-open': keyboardSpace > 0 }"
    :style="keyboardSpace ? { paddingBottom: `${keyboardSpace}px` } : undefined">
    <header class="rotation-heading">
      <h2 id="rotation-title">输出轴 <small>{{ rows.length }} 步</small></h2>
      <p>直伤 {{ format.format(result.direct) }} · 效应 {{ format.format(result.effect) }}</p>
      <button type="button" class="add-event" @click="openEvent(null)">添加事件</button>
      <button v-if="followUps.items.length || followUps.unknownSeconds.length" type="button" class="followup-toggle"
        :aria-pressed="showFollowUps" @click="showFollowUps = !showFollowUps">
        自动派生 {{ followUps.items.length }} 笔<template v-if="followUps.unknownSeconds.length"> · 未确认 {{ followUps.unknownSeconds.reduce((total, group) => total + group.hits.length, 0) }} 笔</template>
      </button>
    </header>
    <AxisToolbar v-if="desktop" :count="rows.length" @sort="sort"
      @marker="insert(true, null)" @copy-segment="(from, to, count, gap) => rotation.copySegment(from, to, count, gap)" />
    <p v-if="!rows.length">输出轴为空。选择配队方案可载入预设轴。</p>
    <div ref="viewport" class="rotation-viewport" :class="{ 'is-virtual': virtual }"
      :style="{ '--rotation-row': `${rowHeight}px`, '--rotation-followup': `${followHeight}px` }" :tabindex="virtual ? 0 : undefined"
      :aria-label="virtual ? '滚动查看输出轴' : undefined" @scroll.passive="measure">
      <table v-if="desktop && rows.length" class="rotation-table" :aria-rowcount="visible.length + 1" aria-label="输出轴">
        <thead><tr><th>步</th><th>秒</th><th>角色</th><th>技能</th><th>命中</th><th>直伤</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-if="before" aria-hidden="true" class="rotation-spacer"><td colspan="7" :style="{ height: `${before}px` }"></td></tr>
          <template v-for="item in visible" :key="item.key">
            <tr v-if="item.kind === 'row'" :data-step="item.row.rowIndex + 1" :data-row-key="item.key" :data-event="item.row.event" :aria-rowindex="item.row.rowIndex + 2" @focusin="focusedKey = item.key" @click="inspect(item.row, $event)">
              <td><button type="button" class="inspect-row" aria-haspopup="dialog" :aria-label="`检查第 ${item.row.rowIndex + 1} 步`">{{ item.row.rowIndex + 1 }}</button></td>
              <AxisRowFields :row="item.row" :members="members" :names="names" :mode="rowMode(item.row)"
                @commit="(field, value) => rotation.updateRow(item.key, field, value)" @event="openEvent(item.row)" />
              <td>{{ item.row.event ? '—' : item.row.hitCount }}</td>
              <td class="row-direct">
                <span v-if="item.row.event" class="event-no-damage">不产生伤害</span>
                <template v-else>
                  <span>{{ format.format(item.row.direct) }}</span>
                  <small v-if="followUpSummary(item.row)" class="followup-sum" :data-followup-sum="item.row.rowIndex" :title="followUpTitle(item.row)">
                    派生 {{ followUpSummary(item.row).count }} 击 · {{ format.format(followUpSummary(item.row).total) }}
                  </small>
                </template>
              </td>
              <td><RowActions :index="item.row.rowIndex" :count="rows.length" @edit="action => onEdit(action, item.row)" /></td>
            </tr>
            <AxisFollowUpRow v-else :item="item" :names="names" @open="openFollowUp" />
          </template>
          <tr v-if="after" aria-hidden="true" class="rotation-spacer"><td colspan="7" :style="{ height: `${after}px` }"></td></tr>
        </tbody>
      </table>
      <ol v-else-if="rows.length" class="rotation-cards" aria-label="输出轴步骤" @focusin="focusTime" @focusout="blurTime">
        <li v-if="before" aria-hidden="true" :style="{ height: `${before}px` }"></li>
        <template v-for="item in visible" :key="item.key">
          <li v-if="item.kind === 'row'" :data-step="item.row.rowIndex + 1" :data-row-key="item.key" :data-event="item.row.event" :aria-posinset="item.row.rowIndex + 1" :aria-setsize="rows.length">
            <article @click="inspect(item.row, $event)">
              <div class="card-main">
                <button type="button" class="inspect-row card-step" aria-haspopup="dialog" :aria-label="`打开第 ${item.row.rowIndex + 1} 步行检查器`">第 {{ item.row.rowIndex + 1 }} 步</button>
                <div v-if="item.row.event" class="card-skill event-card" @click.stop>
                  <span class="card-title" :title="eventSummary(item.row)">
                    <strong>事件 · {{ eventLabel(item.row) }}</strong><small v-if="rowMode(item.row)"> · 模态 · {{ rowMode(item.row) }}</small><small v-if="eventSummary(item.row)"> · {{ eventSummary(item.row) }}</small>
                  </span>
                  <button type="button" class="event-edit" @click="openEvent(item.row)">编辑</button>
                </div>
                <div v-else class="card-skill" @click.stop>
                  <span class="card-title" :title="rowCardDescription(item.row)">
                    <strong>{{ names.get(item.row.chr) ?? item.row.chr }} · {{ item.row.skill }}</strong><small v-if="rowCardDescription(item.row)" v-bind="rowMode(item.row) ? { class: 'card-mode-tag' } : {}"> · {{ rowCardDescription(item.row) }}</small>
                  </span>
                  <AxisSkillSelect :skill="item.row.skill" :skills="rowSkills(item.row)" :step="item.row.rowIndex + 1"
                    @commit="value => rotation.updateRow(item.key, 'skill', value)" />
                </div>
                <strong v-if="item.row.event" class="card-event">不产生伤害</strong>
                <strong v-else class="card-damage">{{ format.format(item.row.direct) }}</strong>
              </div>
              <div class="card-edit">
                <label class="card-time">秒
                  <AxisTimeInput :time="item.row.t" :step="item.row.rowIndex + 1" @commit="value => rotation.updateRow(item.key, 't', value)" />
                </label>
                <span class="card-meta" :title="followUpTitle(item.row)">
                  <template v-if="item.row.event">事件行 · 无命中</template>
                  <template v-else>{{ item.row.hitCount }} 命中<template v-if="followUpSummary(item.row)"> · 派生 {{ followUpSummary(item.row).count }} 击 {{ format.format(followUpSummary(item.row).total) }}</template></template>
                </span>
                <RowActions :index="item.row.rowIndex" :count="rows.length" @edit="action => onEdit(action, item.row)" />
              </div>
            </article>
          </li>
          <AxisFollowUpCard v-else :item="item" :names="names" @open="openFollowUp" />
        </template>
        <li v-if="after" aria-hidden="true" :style="{ height: `${after}px` }"></li>
      </ol>
    </div>
    <RowBreakdownDrawer ref="drawer" :row="inspected" :names="names" :skill="inspectedSkill" :selected-hit="selectedHit"
      :follow-up="selectedFollowUp" :follow-up-kind="selectedFollowUpKind" :unknown-group="selectedUnknown" :follow-up-summary="inspected ? followUpSummary(inspected) : null"
      :show-shaoguang-summary="desktop && editContext?.settings.resource.shaoguang" :zone-labels="zoneLabels"
      @closed="inspectedKey = selectedHit = selectedFollowUp = selectedFollowUpKind = selectedUnknown = null">
      <div v-if="desktop && inspected" class="axis-toolbar">
        <button type="button" @click="insert(false)">行后插入动作</button>
        <button type="button" @click="insert(true)">行后加进战标记</button>
      </div>
      <RowOverrideForm v-if="editContext" :key="inspectedKey" v-bind="editContext" :resource-rules="resourceRules" :apply-resource-rules="applyResourceRules"
        :zone-labels="zoneLabels" :apply="draft => rotation.applyRowOverrides(inspectedKey, draft)"
        :save-resources="(draft, sameSkill) => rotation.saveRowResources(inspectedKey, draft, sameSkill)">
        <template v-if="editContext.settings.resource.blaze">
          <BlazeLedger v-for="(trace, index) in inspected.blaze" :key="index" :trace="trace" :can-spend="editContext.settings.blazeRule.canSpend" />
          <p v-if="!inspected.blaze.length">引擎未记录本行的焰光结算。</p>
        </template>
        <template v-else-if="editContext.settings.resource.shaoguang">
          <ShaoguangLedger v-if="inspected.shaoguang" :ledger="inspected.shaoguang" :names="names" @jump="inspectHit" />
          <p v-else>引擎未记录本行的韶光结算。</p>
        </template>
      </RowOverrideForm>
    </RowBreakdownDrawer>
    <AxisEventDialog ref="eventDialog" :members="members" :apply="saveEvent" />
  </section>
</template>
