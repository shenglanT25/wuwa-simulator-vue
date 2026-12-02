<script setup>
import { computed } from 'vue'
import { findSkillOriginal } from './skillOriginals.js'

const props = defineProps({ actor: String, code: String, skill: Object })
const original = computed(() => findSkillOriginal(props.actor, props.skill))
</script>

<template>
  <details class="skill-original">
    <summary>技能原文</summary>
    <p>本行动作：{{ code }}{{ skill?.name && skill.name !== code ? ` · ${skill.name}` : '' }}</p>
    <template v-if="original">
      <p class="original-source">原文来源：本地技能缓存 · {{ original.branch }}「{{ original.name }}」{{ original.name !== skill.name ? '（所属分支全文）' : '' }}</p>
      <p class="original-text">{{ original.text }}</p>
    </template>
    <p v-else>本地技能缓存未找到与本行动作对应的原文。</p>
  </details>
</template>

<style scoped>
.skill-original { margin-block: .65rem; border: 1px solid var(--line); border-radius: .55rem; padding: 0 .75rem; }
.skill-original summary { cursor: pointer; padding-block: .65rem; font-weight: 650; }
.skill-original p { margin-block: 0 .65rem; overflow-wrap: anywhere; }
.original-source { color: var(--muted); font-size: .85rem; }
.original-text { white-space: pre-wrap; line-height: 1.6; }
</style>
