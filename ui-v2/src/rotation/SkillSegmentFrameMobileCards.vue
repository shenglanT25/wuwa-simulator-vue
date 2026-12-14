<script setup>
import { SEGMENT_FRAME_FIELDS } from './skillSegmentFrameFields.js'

defineProps({
  steps: Array,
  coopSet: Set,
  multiplier: Function,
})
const emit = defineEmits(['update-name', 'update-frame'])
</script>

<template>
  <div class="seg-frame-mobile-cards" data-seg-mobile-cards>
    <article v-for="(step, index) in steps" :key="index" class="seg-frame-mobile-card" :data-seg-mobile-step="index">
      <header class="seg-frame-mobile-head">
        <span class="seg-frame-mobile-index">第 {{ index + 1 }} 段</span>
        <label>
          <span class="seg-frame-label">段名称<small class="seg-frame-key">name</small></span>
          <input type="text" :value="step.name" @input="emit('update-name', index, $event.target.value)">
        </label>
      </header>
      <dl class="seg-frame-mobile-readonly">
        <div>
          <dt>倍率段<small class="seg-frame-key">hit</small></dt>
          <dd data-seg-hit>{{ step.hit }}</dd>
        </div>
        <div>
          <dt>技能倍率</dt>
          <dd data-seg-mult>{{ multiplier(step) }}</dd>
        </div>
        <div>
          <dt>协同段</dt>
          <dd data-seg-coop>{{ coopSet.has(step.hit) ? '协同' : '—' }}</dd>
        </div>
      </dl>
      <div class="seg-frame-mobile-grid">
        <label v-for="item in SEGMENT_FRAME_FIELDS" :key="item.field">
          <span class="seg-frame-label">{{ item.label }}<small class="seg-frame-key">{{ item.key }}</small></span>
          <input type="number" min="0" step="1" :value="step[item.field]" @change="emit('update-frame', index, item.field, $event.target.value)">
        </label>
      </div>
    </article>
  </div>
</template>

<style scoped>
.seg-frame-mobile-cards { display: none; }
.seg-frame-label { min-width: 0; }
.seg-frame-key { margin-inline-start: .25rem; font-size: .68rem; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); font-weight: 400; }
@media (max-width: 720px) {
  .seg-frame-mobile-cards { display: grid; gap: .6rem; margin-block: .5rem; min-width: 0; }
  .seg-frame-mobile-card { min-width: 0; padding: .55rem; border: 1px solid var(--line); border-radius: .35rem; background: var(--background); }
  .seg-frame-mobile-head { display: grid; gap: .4rem; min-width: 0; }
  .seg-frame-mobile-index { font-size: .9rem; font-weight: 600; }
  .seg-frame-mobile-card label { display: grid; gap: .2rem; min-width: 0; font-size: .8rem; }
  .seg-frame-mobile-card input { width: 100%; min-width: 0; box-sizing: border-box; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: .25rem; }
  .seg-frame-mobile-readonly { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .35rem; margin: .5rem 0; }
  .seg-frame-mobile-readonly div { min-width: 0; }
  .seg-frame-mobile-readonly dt { font-size: .76rem; color: var(--muted); }
  .seg-frame-mobile-readonly dd { margin: .15rem 0 0; overflow-wrap: anywhere; }
  .seg-frame-mobile-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .45rem .55rem; min-width: 0; }
  .seg-frame-mobile-grid label:last-child { grid-column: span 2; }
}
</style>
