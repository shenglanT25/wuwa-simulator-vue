<script setup>
import { computed, ref, watch } from 'vue'
import { groupSkillOptions, skillOptionLabel } from './skillOptions.js'
import { modeAtTime, nextRowTime, skillsForMode } from './modeTimeline.js'

const props = defineProps({ rows: Array, members: Array, appendSkill: Function })
const emit = defineEmits(['addEvent'])
const menu = ref(null)
const type = ref('skill')
const memberKey = ref(props.members[0]?.key ?? '')
const skill = ref('')
const member = computed(() => props.members.find(item => item.key === memberKey.value))
const time = computed(() => nextRowTime(props.rows))
const mode = computed(() => modeAtTime(member.value, props.rows, time.value))
const skills = computed(() => skillsForMode(member.value, mode.value))
const groups = computed(() => [...groupSkillOptions(skills.value)])
watch([memberKey, mode], () => { skill.value = '' })

function close() {
  if (menu.value) menu.value.open = false
}
function chooseEvent() {
  close()
  emit('addEvent')
}
function submit() {
  if (!skill.value || !member.value) return
  if (!props.appendSkill(member.value.key, skill.value)) return
  close()
}
</script>

<template>
  <details ref="menu" class="add-row-menu">
    <summary class="add-row-trigger">添加行</summary>
    <div class="add-row-popover">
      <label>添加类型
        <select v-model="type" aria-label="添加行类型">
          <option value="skill">技能</option>
          <option value="event">事件</option>
        </select>
      </label>
      <form v-if="type === 'skill'" @submit.prevent="submit">
        <label>角色
          <select v-model="memberKey" aria-label="添加技能角色">
            <option v-for="item in members" :key="item.key" :value="item.key">{{ item.name }}</option>
          </select>
        </label>
        <label>技能
          <select v-model="skill" :aria-label="`添加技能（第 ${time} 秒）`" required>
            <option value="" disabled>选择技能</option>
            <optgroup v-for="[branch, entries] in groups" :key="branch" :label="branch">
              <option v-for="item in entries" :key="item.id" :value="item.id">{{ skillOptionLabel(item) }}</option>
            </optgroup>
          </select>
        </label>
        <p>追加在 {{ time }} 秒<template v-if="mode"> · 当前模态 {{ mode }}</template></p>
        <button type="submit" :disabled="!skill">添加技能</button>
      </form>
      <form v-else @submit.prevent="chooseEvent">
        <p>事件不产生伤害或命中，用于记录受击、登场、模态与目标变化。</p>
        <button type="submit">继续添加事件</button>
      </form>
    </div>
  </details>
</template>
