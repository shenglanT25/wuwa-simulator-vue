<script setup>
import { computed } from 'vue'
import AxisSkillSelect from './AxisSkillSelect.vue'
import AxisTimeInput from './AxisTimeInput.vue'
import { eventLabel, eventSummary } from './axisEvent.js'
import { skillsForMode } from './modeTimeline.js'
import { skillOptionLabel } from './skillOptions.js'

const props = defineProps({ row: Object, members: Array, names: Map, mode: String,
  timerDisplay: Function, timerToActual: Function, countdown: Boolean })
const emit = defineEmits(['commit', 'event'])
const member = computed(() => props.members.find(item => [item.key, item.name].includes(props.row.chr)))
const actor = computed(() => member.value?.key ?? props.row.chr)
const skills = computed(() => skillsForMode(member.value, props.mode))
// 技能名直接显示在单元格文本里（可换行），下拉只作透明编辑层，长名不再被裁掉。
const skillLabel = computed(() => {
  const skill = skills.value.find(item => item.id === props.row.skill)
  return skill ? skillOptionLabel(skill) : props.row.skill
})
// 计算失败时仍显示最后一次提交成功的角色。
function changeActor(event) {
  const select = event.currentTarget
  const value = select.value
  select.value = actor.value
  emit('commit', 'chr', value)
}
</script>

<template>
  <td><AxisTimeInput :time="row.t" :display-time="timerDisplay ? timerDisplay(row.t) : row.t"
    :countdown="countdown" :to-actual="timerToActual" :step="row.rowIndex + 1" @commit="emit('commit', 't', $event)" /></td>
  <td>
    <div class="axis-actor">
      <select class="axis-field" :aria-label="`第 ${row.rowIndex + 1} 步角色`" :value="actor"
        @change="changeActor">
        <option v-if="!member" :value="actor">{{ names.get(actor) ?? actor }}</option>
        <option v-for="item in members" :key="item.key" :value="item.key">{{ item.name }}</option>
      </select>
      <span v-if="mode" class="axis-mode-tag" :title="`当前模态 · ${mode}`">模态 · {{ mode }}</span>
    </div>
  </td>
  <td class="axis-skill-td">
    <button v-if="row.event" type="button" class="axis-field event-field" :data-event="row.event"
      :title="eventSummary(row)" @click.stop="emit('event')"><span class="axis-kind is-event">事件</span> · {{ eventLabel(row) }}<small v-if="eventSummary(row)"> · {{ eventSummary(row) }}</small><span class="event-edit-entry">编辑</span></button>
    <template v-else-if="row.skill === '进战'">
      <span class="axis-kind is-marker">标记</span>
      <select class="axis-field marker-select" :aria-label="`第 ${row.rowIndex + 1} 步进战标记`" :value="row.skill"
        @change="emit('commit', 'skill', $event.target.value)">
        <option value="进战">进战标记</option>
        <option v-for="item in skills" :key="item.id" :value="item.id">改为技能 · {{ item.name || '技能名称未记录' }}</option>
      </select>
    </template>
    <div v-else class="axis-skill-cell" :title="skillLabel">
      <span class="axis-kind is-skill">技能</span>
      <span class="axis-skill-name">{{ skillLabel }}</span>
      <AxisSkillSelect :skill="row.skill" :skills="skills" :step="row.rowIndex + 1" allow-marker
        @commit="emit('commit', 'skill', $event)" />
    </div>
  </td>
</template>
