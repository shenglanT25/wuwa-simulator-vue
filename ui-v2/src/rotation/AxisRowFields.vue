<script setup>
import { computed } from 'vue'
import AxisSkillSelect from './AxisSkillSelect.vue'
import AxisTimeInput from './AxisTimeInput.vue'
import { eventLabel, eventSummary } from './axisEvent.js'
import { skillsForMode } from './modeTimeline.js'
import AxisRowBadges from './AxisRowBadges.vue'

const props = defineProps({ row: Object, members: Array, names: Map, mode: String, derivedCount: { type: Number, default: 0 } })
const emit = defineEmits(['commit', 'event'])
const member = computed(() => props.members.find(item => [item.key, item.name].includes(props.row.chr)))
const actor = computed(() => member.value?.key ?? props.row.chr)
const skills = computed(() => skillsForMode(member.value, props.mode))
// 计算失败时仍显示最后一次提交成功的角色。
function changeActor(event) {
  const select = event.currentTarget
  const value = select.value
  select.value = actor.value
  emit('commit', 'chr', value)
}
</script>

<template>
  <td><AxisTimeInput :time="row.t" :step="row.rowIndex + 1" @commit="emit('commit', 't', $event)" /></td>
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
  <td>
    <button v-if="row.event" type="button" class="axis-field event-field" :data-event="row.event"
      :title="eventSummary(row)" @click.stop="emit('event')"><span class="axis-kind is-event">事件</span> · {{ eventLabel(row) }}<small v-if="eventSummary(row)"> · {{ eventSummary(row) }}</small></button>
    <template v-else>
      <span class="axis-kind">技能</span>
      <AxisSkillSelect :skill="row.skill" :skills="skills" :step="row.rowIndex + 1" allow-marker
        @commit="emit('commit', 'skill', $event)" />
      <AxisRowBadges :row="row" :derived-count="derivedCount" />
    </template>
  </td>
</template>
