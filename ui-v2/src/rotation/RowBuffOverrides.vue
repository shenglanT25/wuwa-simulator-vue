<script setup>
const props = defineProps({ groups: Object, states: Object })
const emit = defineEmits(['change'])
const labels = {
  selfSkill: '本角色 · 本行技能', selfWeapon: '本角色 · 武器', selfSet: '本角色 · 声骸套装',
  selfOther: '本角色 · 常驻／共鸣链／其它技能', teamSkill: '队友 · 技能／共鸣链',
  teamWeapon: '队友 · 武器', teamSet: '队友 · 声骸套装', saved: '已保存的其它覆盖',
}

function change(id, value) {
  const states = { ...props.states }
  if (value === 'auto') delete states[id]
  else states[id] = value
  emit('change', states)
}
</script>

<template>
  <details class="row-buff-overrides">
    <summary>逐条 Buff · {{ Object.keys(states).length }} 项覆盖</summary>
    <p>强制生效从本行开始，按原版持续时间结算。强制不触发会屏蔽本行的对应 Buff。</p>
    <button type="button" :disabled="!Object.keys(states).length" @click="emit('change', {})">全部恢复自动</button>
    <template v-for="(entries, group) in groups" :key="group">
      <fieldset v-if="entries.length">
        <legend>{{ labels[group] }}</legend>
        <label v-for="buff in entries" :key="buff.id" :title="buff.id">
          <span>{{ buff.name }}<small v-if="buff.who"> · {{ buff.who }}</small><small v-if="buff.live"> · 本行命中记录</small></span>
          <select :value="states[buff.id] ?? 'auto'" @change="change(buff.id, $event.target.value)">
            <option value="auto">自动</option>
            <option value="on">强制生效</option>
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
