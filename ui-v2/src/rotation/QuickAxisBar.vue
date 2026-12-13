<script setup>
import { groupSkillOptions, skillOptionLabel } from './skillOptions.js'
import { modeAtTime, nextRowTime, skillsForMode } from './modeTimeline.js'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import './quickAxisBar.css'

const props = defineProps({ members: Array, rows: { type: Array, default: () => [] }, latest: Object, hasRows: Boolean })
const emit = defineEmits(['append', 'locate'])
const activeKey = ref('')
const extraSkill = ref('')
const member = computed(() => props.members.find(item => item.key === activeKey.value) ?? props.members[0])
const appendTime = computed(() => nextRowTime(props.rows))
const mode = computed(() => modeAtTime(member.value, props.rows, appendTime.value))
const skills = computed(() => skillsForMode(member.value, mode.value))
const skillGroups = computed(() => [...groupSkillOptions(skills.value)])
const quickSkills = computed(() => {
  const primaryTypes = ['普攻', '共鸣技能', '共鸣解放', '声骸技能']
  const primary = primaryTypes.map(type => skills.value.find(skill => skill.type === type)).filter(Boolean)
  return [...new Set([...primary, ...skills.value])].slice(0, 4)
})
watch([() => member.value?.key, mode], () => { extraSkill.value = '' })

function append(id) {
  if (id && member.value) emit('append', member.value.key, id)
}

// 配置表单、输入法和模态抽屉使用自己的键盘交互。
function handleKey(event) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
  if (event.target?.closest?.('input, select, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return
  if (!matchMedia('(min-width: 1024px)').matches || !/^[1-4]$/.test(event.key)) return
  const skill = quickSkills.value[Number(event.key) - 1]
  if (!skill) return
  event.preventDefault()
  append(skill.id)
}
onMounted(() => window.addEventListener('keydown', handleKey))
onUnmounted(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <footer class="quick-axis" aria-label="快捷排轴">
    <div class="quick-axis-inner">
      <div class="quick-axis-team" role="group" aria-label="排轴角色">
        <button v-for="entry in members" :key="entry.key" type="button" :aria-pressed="entry.key === member?.key"
          @click="activeKey = entry.key">{{ entry.name }}</button>
      </div>
      <div class="quick-axis-skills" role="group" aria-label="快捷技能">
        <button v-for="(skill, index) in quickSkills" :key="skill.id" type="button" :data-quick="index + 1"
          :aria-keyshortcuts="String(index + 1)" :title="`${skill.name || skill.id} · ${skill.id}`" @click="append(skill.id)">
          <kbd>{{ index + 1 }}</kbd><span>{{ skill.name || '技能名称未记录' }}</span>
        </button>
      </div>
      <div class="quick-axis-more">
        <select v-model="extraSkill" aria-label="全部技能">
          <option value="" disabled>全部技能</option>
          <optgroup v-for="[branch, entries] in skillGroups" :key="branch" :label="branch">
          <option v-for="skill in entries" :key="skill.id" :value="skill.id">{{ skillOptionLabel(skill) }}</option>
        </optgroup>
        </select>
        <button type="button" :disabled="!extraSkill" @click="append(extraSkill)">追加</button>
      </div>
      <div class="quick-axis-status">
        <output aria-live="polite">{{ latest?.label }}</output>
        <button v-if="latest || hasRows" class="quick-axis-locate" :class="{ 'quick-axis-locate-last': !latest }"
          type="button" @click="emit('locate')">{{ latest ? '定位新增行' : '定位最后一行' }}</button>
      </div>
    </div>
  </footer>
</template>
