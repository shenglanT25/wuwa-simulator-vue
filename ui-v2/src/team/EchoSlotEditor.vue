<script setup>
import { computed } from 'vue'
import { formatEchoValue, subKey } from './echoLoadout.js'

const props = defineProps({ slot: Object, index: Number, options: Object, defaultTier: Number, fixedAtk: Boolean })
const emit = defineEmits(['change'])
const star = computed(() => props.options.stars.find(item => item.cost === props.slot.star))
const subOptions = computed(() => new Map(props.options.subs.map(item => [item.key, item])))

function setStar(value) {
  const { mains } = props.options.stars.find(item => item.cost === value)
  const main = mains.some(item => item.k === props.slot.main) ? props.slot.main : mains[0].k
  emit('change', { ...props.slot, star: value, main })
}

function setSub(index, value) {
  const subs = [...props.slot.subs]
  if (value === null) subs.splice(index, 1)
  else subs[index] = value
  emit('change', { ...props.slot, subs })
}

function addSub(event) {
  setSub(props.slot.subs.length, event.target.value)
  event.target.value = ''
}
</script>

<template>
  <fieldset class="echo-slot" :data-echo-slot="index + 1">
    <legend>槽 {{ index + 1 }}</legend>
    <div class="main-fields">
      <label>COST
        <select :value="slot.star" @change="setStar(Number($event.target.value))">
          <option v-for="item in options.stars" :key="item.cost" :value="item.cost">{{ item.cost }}</option>
        </select>
      </label>
      <label>主词条
        <select :value="slot.main" @change="emit('change', { ...slot, main: $event.target.value })">
          <option v-if="star && !star.mains.some(main => main.k === slot.main)" :value="slot.main">{{ slot.main }} · 原配置（未计入）</option>
          <option v-for="main in star?.mains" :key="main.k" :value="main.k">{{ main.k }} · {{ formatEchoValue(main.v) }}</option>
        </select>
      </label>
    </div>
    <p v-if="fixedAtk && star">第二主条 · {{ star.second.atk ? `攻击 +${star.second.atk}` : `生命 +${star.second.hp}` }}</p>
    <div v-for="(sub, pos) in slot.subs" :key="pos" class="sub-field">
      <label>{{ subKey(sub) }}
        <select :value="sub.t || 0" @change="setSub(pos, Number($event.target.value) ? { k: subKey(sub), t: Number($event.target.value) } : subKey(sub))">
          <option :value="0">继承 · {{ formatEchoValue(subOptions.get(subKey(sub))?.inherited[defaultTier - 1] ?? 0, subOptions.get(subKey(sub))?.flat) }}</option>
          <option v-if="sub.t && !subOptions.get(subKey(sub))?.tiers.some(tier => tier.value === sub.t)" :value="sub.t">原档 {{ sub.t }}</option>
          <option v-for="tier in subOptions.get(subKey(sub))?.tiers" :key="tier.value" :value="tier.value">{{ tier.label }}</option>
        </select>
      </label>
      <button type="button" :aria-label="`移除第 ${pos + 1} 条副词条 ${subKey(sub)}`" @click="setSub(pos, null)">移除</button>
    </div>
    <select aria-label="添加副词条" :disabled="slot.subs.length >= options.maxSubs" @change="addSub">
      <option value="" disabled selected>添加副词条</option>
      <option v-for="sub in options.subs" :key="sub.key" :value="sub.key">{{ sub.key }}</option>
    </select>
  </fieldset>
</template>

<style scoped>
.echo-slot { min-width: 0; margin: 0; border: 1px solid var(--line); border-radius: .45rem; }
.main-fields { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .5rem; }
label { min-width: 0; display: grid; gap: .2rem; }
select { width: 100%; }
p { margin: .45rem 0; color: var(--muted); font-size: .85rem; }
.sub-field { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .4rem; align-items: end; margin-block: .4rem; }
.echo-slot > select { margin-top: .45rem; }
</style>
