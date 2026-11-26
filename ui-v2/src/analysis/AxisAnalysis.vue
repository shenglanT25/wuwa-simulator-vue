<script setup>
import { computed, ref, watch } from 'vue'
import { selectSummary } from '../engine/selectors.js'
import { analysisRange, formatDamage, selectAnalysisEvents, selectBuffWindows } from './axisAnalysis.js'
import AnalysisEvents from './AnalysisEvents.vue'
import BuffWindows from './BuffWindows.vue'
import CumulativeChart from './CumulativeChart.vue'

const props = defineProps({ result: Object, members: Array, names: Map })
const emit = defineEmits(['inspect'])
const dialog = ref(null)
const opened = ref(false)
const opener = ref(null)
const selectedBuff = ref('')
let pendingHit = null
const events = computed(() => selectAnalysisEvents(props.result, props.names))
const windows = computed(() => selectBuffWindows(props.result))
const range = computed(() => analysisRange(props.result))
const shares = computed(() => selectSummary(props.result, props.members).shares)
const filtered = computed(() => selectedBuff.value
  ? events.value.filter(event => event.buffIds.includes(selectedBuff.value)) : events.value)
watch(() => props.result, () => { selectedBuff.value = '' })

function open() {
  dialog.value.showModal()
  opened.value = true
  dialog.value.scrollTop = 0
}
function inspect(event) {
  pendingHit = event
  dialog.value.close()
}
function closed() {
  opened.value = false
  selectedBuff.value = ''
  const hit = pendingHit
  pendingHit = null
  if (hit) emit('inspect', hit)
  else opener.value?.focus()
}
</script>

<template>
  <div class="axis-analysis">
    <button ref="opener" type="button" class="analysis-open" aria-haspopup="dialog" @click="open">整轴分析</button>
    <dialog ref="dialog" class="analysis-dialog" aria-labelledby="analysis-title" @close="closed" @click.self="dialog.close()">
      <header class="drawer-header"><h2 id="analysis-title">整轴分析</h2><button type="button" autofocus @click="dialog.close()">关闭</button></header>
      <div v-if="opened" class="analysis-body">
        <CumulativeChart :points="result.cumulative" :range="range" />
        <section aria-label="伤害构成">
          <h3>伤害构成</h3>
          <div class="share-bar" aria-hidden="true">
            <span v-for="(part, index) in shares" :key="part.name" :class="`share-${index}`" :style="{ flex: part.share }"></span>
          </div>
          <ul class="share-legend">
            <li v-for="(part, index) in shares" :key="part.name"><i :class="`share-${index}`"></i>{{ part.name }} {{ formatDamage(part.damage) }}（{{ (part.share * 100).toFixed(1) }}%）</li>
          </ul>
        </section>
        <BuffWindows :windows="windows" :range="range" :selected="selectedBuff" @select="id => selectedBuff = selectedBuff === id ? '' : id" />
        <p v-if="selectedBuff" class="analysis-filter">Buff 筛选 · {{ filtered.length }} 条记录 <button type="button" @click="selectedBuff = ''">清除筛选</button></p>
        <AnalysisEvents :events="filtered" @inspect="inspect" />
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.axis-analysis { display: none; }
@media (min-width: 1024px) { .axis-analysis { display: block; } }
.analysis-open { margin-top: .45rem; }
.analysis-dialog {
  width: min(62rem, calc(100% - 2rem)); max-height: calc(100dvh - 2rem); padding: 1rem;
  background: var(--background); color: var(--text); border: 1px solid var(--line);
  border-radius: .65rem; overflow: auto; overscroll-behavior: contain;
}
.analysis-dialog::backdrop { background: rgb(0 0 0 / 58%); }
.analysis-body { display: grid; gap: .85rem; }
.analysis-filter { margin: 0; }
</style>
