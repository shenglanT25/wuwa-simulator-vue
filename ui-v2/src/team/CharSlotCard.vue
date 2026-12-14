<script setup>
import { computed } from 'vue'
import EquipmentTextDialog from './EquipmentTextDialog.vue'
import { groupByInitial, groupCharacters, pinyinInitial } from './nameSort.js'

const props = defineProps({ member: Object, catalog: Object, members: Array })
const emit = defineEmits(['character', 'loadout'])
const roles = { main: '主C', sub1: '副C 1', sub2: '副C 2' }
const characterGroups = computed(() => groupCharacters(props.catalog.characters))
const weaponGroups = computed(() => {
  const names = [...new Set([props.member.weaponName, ...(props.member.weapons ?? [])])].filter(Boolean)
  return groupByInitial(names)
})

// 角色下拉排除已在其他队伍槽位的角色。
function occupied(key) {
  return props.members.some(member => member.key === key && member.slot !== props.member.slot)
}
</script>

<template>
  <section class="char-card" :data-slot="member.slot" :data-member-key="member.key" :aria-label="member.name + '配置'">
    <h3>{{ member.name }} <small>{{ roles[member.slot] }}</small></h3>
    <div class="char-fields">
      <label>角色
        <select :value="member.key" @change="emit('character', member.slot, $event.target.value)">
          <optgroup v-for="group in characterGroups" :key="group.element" :label="group.element">
            <option v-for="char in group.items" :key="char.key" :value="char.key" :disabled="occupied(char.key)">{{ pinyinInitial(char.name) }} · {{ char.name }}</option>
          </optgroup>
        </select>
      </label>
      <label>共鸣链
        <select :value="member.chain" @change="emit('loadout', member.key, 'chain', Number($event.target.value))">
          <option v-for="n in 7" :key="n" :value="n - 1">{{ n - 1 }} 链</option>
        </select>
      </label>
      <label>武器
        <select :value="member.weaponName" @change="emit('loadout', member.key, 'weaponName', $event.target.value)">
          <optgroup v-for="group in weaponGroups" :key="group.initial" :label="group.initial">
            <option v-for="name in group.items" :key="name" :value="name">{{ group.initial }} · {{ name }}</option>
          </optgroup>
        </select>
      </label>
      <label>谐振
        <select :value="member.weapon" @change="emit('loadout', member.key, 'weapon', Number($event.target.value))">
          <option v-for="n in 5" :key="n" :value="n">{{ n }} 阶</option>
        </select>
      </label>
      <label>声骸套装
        <select :value="member.set" @change="emit('loadout', member.key, 'set', $event.target.value)">
          <option v-for="set in catalog.sets" :key="set.id" :value="set.id">{{ set.name }}</option>
        </select>
      </label>
      <label>首位声骸
        <select :value="member.first4c" @change="emit('loadout', member.key, 'first4c', $event.target.value)">
          <option v-for="name in member.echoes" :key="name">{{ name }}</option>
        </select>
      </label>
      <label v-if="member.echo?.modes?.length">默认模态
        <select :value="member.echo?.mode" :aria-label="member.name + '默认模态'" @change="emit('loadout', member.key, 'mode', $event.target.value)">
          <option v-for="mode in member.echo.modes" :key="mode" :value="mode">{{ mode }}</option>
        </select>
      </label>
    </div>
    <EquipmentTextDialog :member="member" :catalog="catalog" />
    <slot />
  </section>
</template>
