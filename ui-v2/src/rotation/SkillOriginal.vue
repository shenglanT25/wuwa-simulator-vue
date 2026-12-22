<script setup>
import { computed } from 'vue'
import { findSkillOriginal, skillOriginalLines } from './skillOriginals.js'

const props = defineProps({ actor: String, code: String, skill: Object })
const original = computed(() => findSkillOriginal(props.actor, props.skill))
const lines = computed(() => skillOriginalLines(original.value, props.skill, props.code))
const isHeading = text => {
  const value = String(text || '').trim()
  if (!value || value.length > 26) return false
  if (/[。；，、！？：:;]$/.test(value) || /^[·•\-]/.test(value)) return false
  return true
}
</script>

<template>
  <details class="skill-original">
    <summary>技能原文</summary>
    <p>本行动作：{{ code }}{{ skill?.name && skill.name !== code ? ` · ${skill.name}` : '' }}</p>
    <template v-if="original">
      <p class="original-source">原文来源：本地技能缓存 · {{ original.branch }}「{{ original.name }}」{{ original.name !== skill.name ? '（所属分支全文）' : '' }}</p>
      <p class="original-text"><span v-for="(line, index) in lines" :key="index" class="original-line" :class="{ 'is-current': line.current }" :data-current-skill="line.current ? '' : undefined" :data-heading="isHeading(line.text) && !line.current ? '' : undefined">{{ line.text }}<span v-if="line.current" class="current-skill-badge">当前技能</span></span></p>
    </template>
    <p v-else>本地技能缓存未找到与本行动作对应的原文。</p>
  </details>
</template>

<style scoped>
.skill-original {
  margin-block: .65rem;
  padding: 0 .75rem;
  color: #d5dce5;
  background: #0a0c0f;
  border: 1px solid rgba(120, 120, 120, .28);
  border-radius: 3px;
}
.skill-original summary { cursor: pointer; padding-block: .65rem; color: #f1f5f8; font-weight: 650; letter-spacing: .03em; }
.skill-original p { margin-block: 0 .65rem; overflow-wrap: anywhere; }
.skill-original > p { color: #9aa7b6; font-size: .78rem; }
.original-source { color: #9aa7b6; font-size: .78rem; }
.original-text {
  margin-top: .45rem;
  padding: .65rem .75rem;
  color: #d5dce5;
  background: rgba(21, 26, 32, .82);
  border: 1px solid rgba(120, 120, 120, .28);
  border-radius: 2px;
  white-space: pre-wrap;
  font-size: .82rem;
  line-height: 1.85;
  letter-spacing: .01em;
}
.original-line { display: block; min-height: 1.6em; white-space: pre-wrap; overflow-wrap: anywhere; }
.original-line[data-heading] { margin-top: .45rem; color: #f1f5f8; font-weight: 700; }
.original-line[data-heading]:first-child { margin-top: 0; }
.original-line.is-current {
  margin-block: .2rem;
  padding-inline: .55rem;
  color: #d6b25e;
  font-weight: 620;
  background: rgba(214, 178, 94, .13);
  border-inline-start: 3px solid #d6b25e;
}
.current-skill-badge {
  display: inline-block;
  margin-inline-start: .5rem;
  padding: 0 .35rem;
  color: #d6b25e;
  background: rgba(214, 178, 94, .1);
  border: 1px solid #d6b25e;
  border-radius: 2px;
  font-size: .72em;
  vertical-align: .1em;
}
</style>
