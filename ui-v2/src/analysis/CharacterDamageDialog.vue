<script setup>
import { computed, ref } from 'vue'
import { characterDamageByType } from './characterDamage.js'
import { formatDamage } from './axisAnalysis.js'

const props = defineProps({ result: Object, members: Array })
const dialog = ref(null)
const selected = ref('')
const dialogOpen = ref(false)
const member = computed(() => props.members.find(item => item.key === selected.value) ?? props.members[0])
const groups = computed(() => dialogOpen.value
  ? characterDamageByType(props.result.hits, member.value, props.result.effectDetails, props.result.effectOwners) : [])

function open() {
  dialogOpen.value = true
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}
</script>

<template>
  <button class="damage-chart-open" type="button" aria-haspopup="dialog" @click="open">角色伤害分布</button>
  <dialog ref="dialog" class="damage-chart-dialog" aria-label="角色伤害分布" @close="dialogOpen = false" @click.self="dialog.close()">
    <header class="drawer-header">
      <h2>角色伤害分布</h2>
      <button type="button" autofocus @click="dialog.close()">关闭</button>
    </header>
    <label>角色
      <select :value="member?.key" @change="selected = $event.target.value">
        <option v-for="item in members" :key="item.key" :value="item.key">{{ item.name }}</option>
      </select>
    </label>
    <p>按命中伤害类型统计，并计入该角色触发的异常效应持续伤害；占比以该角色合计伤害为分母。</p>
    <ul v-if="groups.length" class="damage-types">
      <li v-for="group in groups" :key="group.type">
        <div><strong>{{ group.type }}</strong><span>{{ formatDamage(group.damage) }} · {{ (group.share * 100).toFixed(1) }}%</span></div>
        <div class="damage-track" aria-hidden="true"><i :style="{ width: `${group.share * 100}%` }"></i></div>
      </li>
    </ul>
    <p v-else>当前角色没有可统计的伤害。</p>
  </dialog>
</template>

<style scoped>
.damage-chart-open { min-height: 36px; font-size: .8rem; }
.damage-chart-dialog {
  width: min(32rem, calc(100% - 1rem)); max-height: 85dvh; padding: 1rem; overflow: auto;
  background: var(--background); color: var(--text); border: 1px solid var(--line); border-radius: .65rem;
}
.damage-chart-dialog::backdrop { background: rgb(0 0 0 / 58%); }
p { color: var(--muted); font-size: .85rem; }
.damage-types { list-style: none; padding: 0; display: grid; gap: .65rem; }
.damage-types li > div:first-child { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .2rem .5rem; }
.damage-track { height: .45rem; margin-top: .25rem; background: var(--line); border-radius: .25rem; overflow: hidden; }
.damage-track i { display: block; height: 100%; background: var(--accent); }
</style>
