<script setup>
import { computed } from 'vue'

const props = defineProps({
  row: { type: Object, required: true },
  settings: { type: Object, required: true },
  hits: { type: Array, default: () => [] },
  deltas: { type: Array, default: () => [] },
  skillName: { type: String, default: '' },
  editable: { type: Boolean, default: false },
})
const actualMults = computed(() => props.hits.map(hit => hit.detail?.mult).filter(Number.isFinite))
const customMult = computed(() => props.row.mult === '' || props.row.mult == null ? null : Number(props.row.mult))
const resourceValue = value => Number.isFinite(Number(value)) ? Number(value).toFixed(1) : '—'
const contextText = delta => {
  if (props.settings.resource?.label === delta.label && props.settings.resource.hint) return props.settings.resource.hint
  if (delta.mode === 'manual') return `你手动调整了【${delta.label}】，引擎按实际写入结算。`
  const skill = props.skillName || props.row.skill || '当前技能'
  return `释放【${skill}】时，【${delta.label}】自动${delta.direction === 'gain' ? '获得' : '消耗'}。`
}
</script>

<template>
  <section class="row-resource-summary" aria-label="倍率与资源摘要" data-row-resource-summary>
    <h3>倍率与资源</h3>
    <div class="multiplier-summary">
      <div><span>技能库倍率</span><b>{{ settings.mult }}%</b></div>
      <div><span>自定义倍率</span><b>{{ customMult == null ? '未设置' : `${customMult}%` }}</b></div>
      <div><span>本次实际倍率</span><b>{{ actualMults.length ? actualMults.map(value => `${Number(value.toFixed(6))}%`).join(' / ') : '未记录' }}</b></div>
      <div><span>次数</span><b>{{ row.times ?? 1 }}</b></div>
    </div>
    <div v-if="deltas.length" class="resource-cards">
      <article v-for="delta in deltas" :key="`${delta.actor}:${delta.key}`" class="resource-card" :data-resource-summary="delta.key">
        <header><b>{{ delta.actor }} · {{ delta.label }}</b><span class="resource-change" :class="`is-${delta.mode}-${delta.direction}`">{{ delta.badge }}</span></header>
        <p class="resource-context">{{ contextText(delta) }}</p>
        <div class="resource-flow"><span>释放前 <b>{{ resourceValue(delta.before) }}</b></span><strong>→</strong><span>释放后 <b>{{ resourceValue(delta.after) }}</b></span></div>
      </article>
    </div>
    <p v-else class="resource-empty">本行没有资源生成或消耗。</p>
    <details v-if="editable" class="resource-adjust"><summary>调整资源</summary><slot /></details>
  </section>
</template>

<style scoped>
.row-resource-summary { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border: 1px solid var(--line); border-radius: .45rem; }
.row-resource-summary h3 { margin: 0 0 .45rem; font-size: .95rem; }
.multiplier-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .35rem; margin-bottom: .55rem; }
.multiplier-summary div { min-width: 0; padding: .35rem .4rem; background: var(--background); border: 1px solid var(--line); border-radius: .3rem; }
.multiplier-summary span { display: block; color: var(--muted); font-size: .72rem; }
.multiplier-summary b { display: block; margin-top: .1rem; font-size: .86rem; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.resource-cards { display: grid; gap: .4rem; }
.resource-card { padding: .45rem .55rem; background: var(--background); border: 1px solid var(--line); border-radius: .35rem; }
.resource-card header { display: flex; flex-wrap: wrap; gap: .3rem .6rem; align-items: baseline; justify-content: space-between; }
.resource-card header b { font-size: .84rem; }
.resource-change { padding: .05rem .3rem; border: 1px solid currentColor; border-radius: .25rem; font-size: .74rem; white-space: nowrap; }
.is-auto-gain { color: var(--success); }
.is-auto-consume { color: var(--danger); }
.is-manual-gain { color: var(--info); }
.is-manual-consume { color: var(--warning); }
.resource-context { margin: .25rem 0; color: var(--muted); font-size: .78rem; }
.resource-flow { display: flex; flex-wrap: wrap; gap: .35rem .8rem; align-items: baseline; font-size: .8rem; }
.resource-flow b { font-variant-numeric: tabular-nums; }
.resource-empty { margin: .25rem 0; color: var(--muted); font-size: .8rem; }
.resource-adjust { margin-top: .5rem; }
.resource-adjust > summary { cursor: pointer; color: var(--accent); font-size: .8rem; }
@media (max-width: 720px) {
  .multiplier-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
