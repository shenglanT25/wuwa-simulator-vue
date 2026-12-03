<script setup>
import { computed, nextTick, ref, toRef, watch } from 'vue'
import AxisRowFields from './AxisRowFields.vue'
import AxisTimeInput from './AxisTimeInput.vue'
import AxisSkillSelect from './AxisSkillSelect.vue'
import AxisToolbar from './AxisToolbar.vue'
import RowBreakdownDrawer from './RowBreakdownDrawer.vue'
import RowOverrideForm from './RowOverrideForm.vue'
import ShaoguangLedger from './ShaoguangLedger.vue'
import BlazeLedger from './BlazeLedger.vue'
import { selectRowBreakdown } from './rowBreakdown.js'
import RowActions from './RowActions.vue'
import { useRotationWindow } from './useRotationWindow.js'
import { useMobileTimeFocus } from './useMobileTimeFocus.js'
import { skillDescription } from './skillOptions.js'
import './rotation.css'

const props = defineProps({ rows: Array, names: Map, result: Object, members: Array, rotation: Object, resourceRules: Object, applyResourceRules: Function, zoneLabels: Object })
const { desktop, viewport, rowHeight, virtual, visible, before, after, measure } = useRotationWindow(toRef(props, 'rows'))
const { keyboardSpace, focus: focusTime, blur: blurTime } = useMobileTimeFocus()
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const drawer = ref(null)
const inspectedKey = ref(null)
const focusedKey = ref(null)
const selectedHit = ref(null)
watch(() => props.result, () => { selectedHit.value = null })
defineExpose({ focusRow, inspectHit })
const inspected = computed(() => selectRowBreakdown(props.result,
  props.rows.find(row => row.key === inspectedKey.value)?.rowIndex))

const memberByActor = computed(() => new Map(props.members.flatMap(member => [[member.key, member], [member.name, member]])))
const rowSkill = row => memberByActor.value.get(row?.chr)?.skills.find(skill => skill.id === row?.skill)
function rowSkillDescription(row) {
  const skill = rowSkill(row)
  return skill?.name && skill.name !== skill.id ? skillDescription(skill) : ''
}
const inspectedSkill = computed(() => rowSkill(inspected.value))
const editContext = computed(() => inspected.value && props.rotation.inspectSettings(inspected.value.rowIndex))

function inspect(row, event) {
  if (event.target.closest('.row-actions, .axis-field, .card-time')) return
  openRow(row)
}

function openRow(row, hitIndex = null) {
  inspectedKey.value = row.key
  selectedHit.value = hitIndex
  drawer.value.open(() => focusRow(row.key))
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
  if (virtual.value && !viewport.value.querySelector(selector)) {
    viewport.value.scrollTop = row.rowIndex * rowHeight.value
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
    </header>
    <AxisToolbar v-if="desktop" :count="rows.length" @sort="sort"
      @marker="insert(true, null)" @copy-segment="(from, to, count, gap) => rotation.copySegment(from, to, count, gap)" />
    <p v-if="!rows.length">输出轴为空。选择配队方案可载入预设轴。</p>
    <div ref="viewport" class="rotation-viewport" :class="{ 'is-virtual': virtual }"
      :style="{ '--rotation-row': `${rowHeight}px` }" :tabindex="virtual ? 0 : undefined"
      :aria-label="virtual ? '滚动查看输出轴' : undefined" @scroll.passive="measure">
      <table v-if="desktop && rows.length" class="rotation-table" :aria-rowcount="rows.length + 1" aria-label="输出轴">
        <thead><tr><th>步</th><th>秒</th><th>角色</th><th>技能</th><th>命中</th><th>直伤</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-if="before" aria-hidden="true" class="rotation-spacer"><td colspan="7" :style="{ height: `${before}px` }"></td></tr>
          <tr v-for="row in visible" :key="row.key" :data-step="row.rowIndex + 1" :data-row-key="row.key" :aria-rowindex="row.rowIndex + 2" @focusin="focusedKey = row.key" @click="inspect(row, $event)">
            <td><button type="button" class="inspect-row" aria-haspopup="dialog" :aria-label="`检查第 ${row.rowIndex + 1} 步`">{{ row.rowIndex + 1 }}</button></td>
            <AxisRowFields :row="row" :members="members" :names="names" @commit="(field, value) => rotation.updateRow(row.key, field, value)" />
            <td>{{ row.hitCount }}</td><td>{{ format.format(row.direct) }}</td>
            <td><RowActions :index="row.rowIndex" :count="rows.length" @edit="action => onEdit(action, row)" /></td>
          </tr>
          <tr v-if="after" aria-hidden="true" class="rotation-spacer"><td colspan="7" :style="{ height: `${after}px` }"></td></tr>
        </tbody>
      </table>
      <ol v-else-if="rows.length" class="rotation-cards" aria-label="输出轴步骤" @focusin="focusTime" @focusout="blurTime">
        <li v-if="before" aria-hidden="true" :style="{ height: `${before}px` }"></li>
        <li v-for="row in visible" :key="row.key" :data-step="row.rowIndex + 1" :data-row-key="row.key" :aria-posinset="row.rowIndex + 1" :aria-setsize="rows.length">
          <article @click="inspect(row, $event)">
            <div class="card-main">
              <button type="button" class="inspect-row card-step" aria-haspopup="dialog" :aria-label="`打开第 ${row.rowIndex + 1} 步行检查器`">第 {{ row.rowIndex + 1 }} 步</button>
              <div class="card-skill" @click.stop>
                <span class="card-title" :title="rowSkillDescription(row)">
                  <strong>{{ names.get(row.chr) ?? row.chr }} · {{ row.skill }}</strong><small v-if="rowSkillDescription(row)"> · {{ rowSkillDescription(row) }}</small>
                </span>
                <AxisSkillSelect :skill="row.skill" :skills="memberByActor.get(row.chr)?.skills" :step="row.rowIndex + 1"
                  @commit="value => rotation.updateRow(row.key, 'skill', value)" />
              </div>
              <strong class="card-damage">{{ format.format(row.direct) }}</strong>
            </div>
            <div class="card-edit">
              <label class="card-time">秒
                <AxisTimeInput :time="row.t" :step="row.rowIndex + 1" @commit="value => rotation.updateRow(row.key, 't', value)" />
              </label>
              <span class="card-meta">{{ row.hitCount }} 命中</span>
              <RowActions :index="row.rowIndex" :count="rows.length" @edit="action => onEdit(action, row)" />
            </div>
          </article>
        </li>
        <li v-if="after" aria-hidden="true" :style="{ height: `${after}px` }"></li>
      </ol>
    </div>
    <RowBreakdownDrawer ref="drawer" :row="inspected" :names="names" :skill="inspectedSkill" :selected-hit="selectedHit"
      :show-shaoguang-summary="desktop && editContext?.settings.resource.shaoguang" :zone-labels="zoneLabels"
      @closed="inspectedKey = selectedHit = null">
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
  </section>
</template>
