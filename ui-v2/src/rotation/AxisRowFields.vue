<script setup>
import { groupSkillOptions, skillOptionLabel } from './skillOptions.js'
import { computed } from 'vue'
import AxisTimeInput from './AxisTimeInput.vue'

const props = defineProps({ row: Object, members: Array, names: Map })
const emit = defineEmits(['commit'])
const member = computed(() => props.members.find(item => [item.key, item.name].includes(props.row.chr)))
const actor = computed(() => member.value?.key ?? props.row.chr)
const skills = computed(() => member.value?.skills ?? [])
const skillGroups = computed(() => [...groupSkillOptions(skills.value)])

// 计算失败时仍显示最后一次提交成功的字段。
function change(field, previous, event) {
  const select = event.currentTarget
  const value = select.value
  select.value = previous
  emit('commit', field, value)
}
</script>

<template>
  <td><AxisTimeInput :time="row.t" :step="row.rowIndex + 1" @commit="emit('commit', 't', $event)" /></td>
  <td>
    <select class="axis-field" :aria-label="`第 ${row.rowIndex + 1} 步角色`" :value="actor"
      @change="change('chr', actor, $event)">
      <option v-if="!member" :value="actor">{{ names.get(actor) ?? actor }}</option>
      <option v-for="item in members" :key="item.key" :value="item.key">{{ item.name }}</option>
    </select>
  </td>
  <td>
    <select class="axis-field" :aria-label="`第 ${row.rowIndex + 1} 步技能`" :value="row.skill"
      @change="change('skill', row.skill, $event)">
      <option v-if="row.skill !== '进战' && !skills.some(skill => skill.id === row.skill)" :value="row.skill">{{ row.skill }}</option>
      <optgroup v-for="[branch, entries] in skillGroups" :key="branch" :label="branch">
        <option v-for="skill in entries" :key="skill.id" :value="skill.id">{{ skillOptionLabel(skill) }}</option>
      </optgroup>
      <option value="进战">进战标记</option>
    </select>
  </td>
</template>
