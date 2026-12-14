<script setup>
import { computed } from 'vue'
import BuffStatus from './BuffStatus.vue'
import { buffDisplayName } from './buffDisplayText.js'

const props = defineProps({ groups: Object, states: Object, zoneLabels: Object })
const candidates = computed(() => Object.values(props.groups).flat())
const liveCount = computed(() => candidates.value.filter(buff => buff.live).length)
const hiddenIds = computed(() => {
  const ids = new Set(candidates.value.map(buff => buff.id))
  return Object.keys(props.states).filter(id => !ids.has(id))
})
function clearHidden() {
  const states = { ...props.states }
  for (const id of hiddenIds.value) delete states[id]
  emit('change', states)
}
const emit = defineEmits(['change'])
const labels = {
  selfSkill: '本角色 · 本行技能', selfWeapon: '本角色 · 武器', selfSet: '本角色 · 声骸套装',
  selfOther: '本角色 · 常驻／共鸣链／其它技能', teamSkill: '队友 · 技能／共鸣链',
  teamWeapon: '队友 · 武器', teamSet: '队友 · 声骸套装',
}

function change(id, value) {
  const states = { ...props.states }
  if (value === 'auto') delete states[id]
  else states[id] = value
  emit('change', states)
}
const zoneText = zone => zone && props.zoneLabels?.[zone] ? props.zoneLabels[zone] : ''
const displayName = name => buffDisplayName(name, props.zoneLabels)
</script>

<template>
  <details class="row-buff-overrides">
    <summary>逐条 Buff · {{ candidates.length }} 项候选 · 本行 {{ liveCount }} 项命中记录</summary>
    <p v-if="hiddenIds.length">{{ hiddenIds.length }} 项已存覆盖不在当前候选中。<button type="button" @click="clearHidden">清除这些覆盖</button></p>
    <p>强制生效从本行开始，按原版持续时间结算。强制不触发会屏蔽本行的对应 Buff。</p>
    <button type="button" :disabled="!Object.keys(states).length" @click="emit('change', {})">全部恢复自动</button>
    <template v-for="(entries, group) in groups" :key="group">
      <fieldset v-if="entries.length">
        <legend>{{ labels[group] }}</legend>
        <label v-for="buff in entries" :key="buff.id" :title="buff.sourceLabel || displayName(buff.name)">
          <span>{{ displayName(buff.name) }}<small v-if="buff.who"> · {{ buff.who }}</small><BuffStatus :status="buff.status" :effect="buff.effect && !buff.direct" /><BuffStatus v-if="buff.effect && buff.direct" status="skill" effect /><small v-if="buff.zone" class="buff-zone"> · {{ zoneText(buff.zone) }}</small><small v-if="buff.sourceLabel" class="buff-source"> · 来源：{{ buff.sourceLabel }}</small></span>
          <select :value="states[buff.id] ?? 'auto'" @change="change(buff.id, $event.target.value)">
            <option value="auto">自动</option>
            <option value="on" :disabled="buff.canForceOn === false">强制生效</option>
            <option value="off">强制不触发</option>
          </select>
        </label>
      </fieldset>
    </template>
  </details>
</template>

<style scoped>
.row-buff-overrides { margin-block: .65rem; font-size: .85rem; }
summary { cursor: pointer; }
p, small { color: var(--muted); }
fieldset { min-width: 0; border: 1px solid var(--line); margin: .5rem 0; }
label { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .5rem; margin-block: .3rem; }
span { overflow-wrap: anywhere; }
select { background: var(--surface); color: inherit; border: 1px solid var(--line); }
</style>
