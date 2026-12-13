<script setup>
import { ref, watch } from 'vue'
const props = defineProps({ skill: String, skillName: String, rules: Object, apply: Function })
const gain = ref(''), confirmed = ref(false), status = ref('')
watch(() => [props.skill, props.rules], () => { gain.value = props.rules[props.skill] ?? ''; confirmed.value = false }, { immediate: true })
function save(remove = false) {
  const next = { ...props.rules }
  if (remove) delete next[props.skill]
  else {
    if (gain.value === '' || !confirmed.value) return
    next[props.skill] = Number(gain.value)
  }
  status.value = props.apply(next)
}
</script>
<template>
  <section>
    <h4>尘微之声生成规则 · {{ skillName || '当前技能' }}</h4>
    <p>当前规则：{{ rules[skill] ?? '未知' }} 点／动作（确认后写入引擎真资源，受 100 点上限夹取）</p>
    <label>生成点数 <input v-model="gain" type="number" min="0" max="100" step="1"></label>
    <label><input v-model="confirmed" type="checkbox"> 确认作为该技能的生成规则</label>
    <button type="button" :disabled="!confirmed || gain === ''" @click="save()">确认并重算</button>
    <button type="button" :disabled="rules[skill] == null" @click="save(true)">撤销规则</button>
    <p role="status">{{ status }}</p>
  </section>
</template>
