<script setup>
import { computed } from 'vue'
import { findSkillOriginal, skillOriginalLines } from './skillOriginals.js'

const props = defineProps({ actor: String, code: String, skill: Object })
const original = computed(() => findSkillOriginal(props.actor, props.skill))
const lines = computed(() => skillOriginalLines(original.value, props.skill, props.code))
</script>

<template>
  <details class="skill-original">
    <summary>技能原文</summary>
    <p>本行动作：{{ code }}{{ skill?.name && skill.name !== code ? ` · ${skill.name}` : '' }}</p>
    <template v-if="original">
      <p class="original-source">原文来源：本地技能缓存 · {{ original.branch }}「{{ original.name }}」{{ original.name !== skill.name ? '（所属分支全文）' : '' }}</p>
      <p class="original-text"><span v-for="(line, index) in lines" :key="index" class="original-line" :class="{ 'is-current': line.current }" :data-current-skill="line.current ? '' : undefined">{{ line.text }}<span v-if="line.current" class="current-skill-badge">当前技能</span></span></p>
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
.original-line { display: block; min-height: 1.6em; white-space: pre-wrap; overflow-wrap: anywhere; }
.original-line.is-current { border-inline-start: 3px solid #d8b45a; padding-inline: .55rem; background: rgb(216 180 90 / 14%); color: #f3d78e; }
.current-skill-badge { display: inline-block; margin-inline-start: .5rem; padding: 0 .35rem; border: 1px solid #d8b45a; border-radius: .25rem; color: #f3d78e; font-size: .75em; vertical-align: .1em; }
</style>
