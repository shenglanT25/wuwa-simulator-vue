<script setup>
import { computed, ref, watch } from 'vue'
import { SKILL_CODEX_CATEGORIES, renderCodexText, skillCodexFor, skillCodexItems } from './skillCodex.js'

const props = defineProps({ members: { type: Array, default: () => [] } })
const activeMember = ref(props.members[0]?.key ?? '')
const activeCategory = ref(SKILL_CODEX_CATEGORIES[0])
watch(() => props.members, members => {
  if (!members.some(member => member.key === activeMember.value)) activeMember.value = members[0]?.key ?? ''
}, { deep: true })
const member = computed(() => props.members.find(item => item.key === activeMember.value) ?? props.members[0] ?? null)
const record = computed(() => skillCodexFor(member.value?.name ?? member.value?.key ?? ''))
const items = computed(() => skillCodexItems(record.value, activeCategory.value))
const categoryCount = category => skillCodexItems(record.value, category).length
</script>

<template>
  <section class="skill-codex" aria-label="角色技能文本">
    <header class="codex-head">
      <div>
        <h3>角色技能文本</h3>
        <p>当前输出轴角色 · 按技能分类查看完整原文</p>
      </div>
      <div class="codex-members" role="tablist" aria-label="当前轴角色">
        <button v-for="item in members" :key="item.key" type="button" role="tab" :aria-selected="activeMember === item.key"
          :class="{ active: activeMember === item.key }" @click="activeMember = item.key">{{ item.name }}</button>
      </div>
    </header>
    <div class="codex-layout">
      <nav class="codex-categories" role="tablist" aria-label="技能分类">
        <button v-for="category in SKILL_CODEX_CATEGORIES" :key="category" type="button" role="tab"
          :aria-selected="activeCategory === category" :class="{ active: activeCategory === category }"
          @click="activeCategory = category">
          <span>{{ category }}</span><small>{{ categoryCount(category) }}</small>
        </button>
      </nav>
      <div class="codex-content">
        <header class="codex-content-head">
          <span class="codex-kicker">{{ member?.name ?? '未选择角色' }}</span>
          <h4>{{ activeCategory }}</h4>
          <small>{{ items.length }} 条</small>
        </header>
        <p v-if="!record" class="codex-empty">当前角色暂时没有收录技能文本。</p>
        <p v-else-if="!items.length" class="codex-empty">该角色没有「{{ activeCategory }}」条目。</p>
        <article v-for="item in items" :key="item.name" class="codex-skill-card">
          <header><span>{{ activeCategory === '共鸣链文本' ? '共鸣链' : activeCategory }}</span><h5>{{ item.name }}</h5></header>
          <div class="codex-text" v-html="renderCodexText(item.text)"></div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.skill-codex {
  --codex-bg: #0a0c0f;
  --codex-panel: rgba(21, 26, 32, 0.82);
  --codex-card: rgba(0, 0, 0, 0.22);
  --codex-line: rgba(120, 120, 120, 0.28);
  --codex-text: #d5dce5;
  --codex-muted: #9aa7b6;
  --codex-accent: #76cddd;
  --codex-gold: #d6b25e;
  padding: 1rem;
  color: var(--codex-text);
  background: radial-gradient(60rem 26rem at 85% -10%, rgba(118, 205, 221, 0.08), transparent 60%), var(--codex-bg);
  border: 1px solid var(--codex-line);
  border-radius: 3px;
}
.codex-head { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: .6rem 1rem; padding-bottom: .75rem; border-bottom: 1px solid var(--codex-line); }
.codex-head h3 { margin: 0; color: #f1f5f8; font-size: 1.08rem; letter-spacing: .04em; }
.codex-head p { margin: .25rem 0 0; color: var(--codex-muted); font-size: .78rem; }
.codex-members { display: flex; flex-wrap: wrap; gap: .3rem; }
.codex-members button, .codex-categories button { background: var(--codex-card); border: 1px solid var(--codex-line); border-radius: 2px; color: var(--codex-muted); }
.codex-members button { padding: .38rem .65rem; font-size: .8rem; }
.codex-members button:hover, .codex-members button.active { color: var(--codex-accent); border-color: rgba(118, 205, 221, 0.55); background: rgba(118, 205, 221, 0.09); }
.codex-layout { display: grid; grid-template-columns: minmax(9rem, 12rem) minmax(0, 1fr); gap: 1rem; margin-top: .85rem; align-items: start; }
.codex-categories { display: grid; gap: .25rem; position: sticky; top: .5rem; }
.codex-categories button { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .55rem .65rem; font-size: .82rem; text-align: start; }
.codex-categories button small { color: var(--codex-muted); font-size: .68rem; }
.codex-categories button:hover { color: var(--codex-text); border-color: rgba(213, 220, 229, 0.4); }
.codex-categories button.active { color: var(--codex-gold); border-color: rgba(214, 178, 94, 0.5); background: rgba(214, 178, 94, 0.08); }
.codex-content { min-width: 0; padding: .85rem .95rem; background: var(--codex-panel); border: 1px solid var(--codex-line); border-radius: 3px; }
.codex-content-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: .35rem .75rem; padding-bottom: .55rem; margin-bottom: .65rem; border-bottom: 1px dashed var(--codex-line); }
.codex-kicker { color: var(--codex-accent); font-size: .72rem; letter-spacing: .08em; }
.codex-content-head h4 { margin: 0; color: #f1f5f8; font-size: .98rem; }
.codex-content-head small { margin-left: auto; color: var(--codex-muted); font-size: .72rem; }
.codex-skill-card { padding: .65rem .75rem; background: var(--codex-card); border: 1px solid var(--codex-line); border-radius: 2px; }
.codex-skill-card + .codex-skill-card { margin-top: .45rem; }
.codex-skill-card > header { display: flex; flex-wrap: wrap; align-items: baseline; gap: .2rem .55rem; margin-bottom: .35rem; }
.codex-skill-card > header span { color: var(--codex-accent); font-size: .68rem; letter-spacing: .04em; }
.codex-skill-card h5 { margin: 0; color: var(--codex-gold); font-size: .9rem; font-weight: 650; }
.codex-text { color: var(--codex-text); font-size: .82rem; line-height: 1.85; letter-spacing: .01em; overflow-wrap: anywhere; }
.codex-text :deep(.codex-heading) { margin: .65rem 0 .18rem; color: #f1f5f8; font-weight: 700; font-size: .86rem; }
.codex-text :deep(.codex-heading:first-child) { margin-top: 0; }
.codex-text :deep(.codex-hl) { color: var(--codex-gold); }
.codex-text :deep(.codex-title) { color: #f1f5f8; font-weight: 650; }
.codex-text :deep(.codex-ice) { color: var(--codex-accent); }
.codex-text :deep(.codex-fire) { color: #ff9c7c; }
.codex-text :deep(.codex-wind) { color: #8dd6a8; }
.codex-text :deep(.codex-electric) { color: #c8a0ff; }
.codex-text :deep(.codex-dark) { color: #d2a8e8; }
.codex-text :deep(.codex-light) { color: #f4e7b2; }
.codex-text :deep(.codex-term) { color: inherit; border-bottom: 1px dotted rgba(118, 205, 221, 0.55); }
.codex-empty { margin: .3rem 0; color: var(--codex-muted); font-size: .82rem; }
@media (max-width: 720px) {
  .skill-codex { padding: .7rem; }
  .codex-layout { grid-template-columns: 1fr; }
  .codex-categories { position: static; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .codex-content { padding: .65rem .7rem; }
}
</style>
