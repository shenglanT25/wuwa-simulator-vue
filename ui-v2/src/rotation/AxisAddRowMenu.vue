<script setup>
import { computed, ref, watch } from 'vue'
import { groupSkillOptions, skillOptionLabel } from './skillOptions.js'
import { modeAtTime, nextRowTime, skillsForMode } from './modeTimeline.js'
import { popoverShift } from './popoverPlacement.js'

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

// 浮窗默认右缘对齐按钮，窄屏轴头换行时按钮偏左，浮窗左缘会越界被截断
// （390px 实测按钮右缘 70、浮窗 320 → 左缘 −250）。展开时按按钮位置夹进视口，
// 下方放不下时向上展开；技能下拉与事件继续按钮因此始终可点。
const shift = ref(0)
const up = ref(false)
function place() {
  shift.value = 0
  up.value = false
  if (!menu.value?.open) return
  const summary = menu.value.querySelector('summary')
  const box = menu.value.querySelector('.add-row-popover')
  if (!summary || !box) return
  const rect = summary.getBoundingClientRect()
  const popover = box.getBoundingClientRect()
  shift.value = popoverShift(rect.right, popover.width, document.documentElement.clientWidth)
  const spaceBelow = window.innerHeight - rect.bottom
  up.value = spaceBelow < popover.height + 8 && rect.top > spaceBelow
}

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
  <details ref="menu" class="add-row-menu" @toggle="place">
    <summary class="add-row-trigger">添加行</summary>
    <div class="add-row-popover" :class="{ 'is-up': up }" :style="{ insetInlineEnd: `${-shift}px` }">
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
