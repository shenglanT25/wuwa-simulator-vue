<script setup>
import { computed } from 'vue'
import { groupSkillOptions, skillOptionLabel } from './skillOptions.js'

const props = defineProps({ skill: String, skills: { type: Array, default: () => [] }, step: Number, allowMarker: Boolean })
const emit = defineEmits(['commit'])
const groups = computed(() => [...groupSkillOptions(props.skills)])

function change(event) {
  const select = event.currentTarget
  const value = select.value
  // 计算失败时继续显示上次成功提交的技能。
  select.value = props.skill
  emit('commit', value)
}
</script>

<template>
  <select class="axis-field" :aria-label="allowMarker ? `第 ${step} 步技能` : `切换第 ${step} 步技能`" :value="skill" @change="change">
    <option v-if="skill !== '进战' && !skills.some(item => item.id === skill)" :value="skill">{{ skill }}</option>
    <optgroup v-for="[branch, entries] in groups" :key="branch" :label="branch">
      <option v-for="item in entries" :key="item.id" :value="item.id">{{ skillOptionLabel(item) }}</option>
    </optgroup>
    <option v-if="allowMarker || skill === '进战'" value="进战">进战标记</option>
  </select>
</template>
