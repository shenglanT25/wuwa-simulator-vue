<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import DamageDonutChart from './DamageDonutChart.vue'
import { formatDamage } from '../format/damage.js'
import { stableRankingString } from '../ranking/axisRanking.js'
import {
  CHAIN_VALUES, DISTRIBUTION_DIMENSIONS, TIMING_MODES,
  chainCompositionView, computeChainCompositions, currentChainOf, memberSlot, timingScope,
} from './damageComposition.js'

const props = defineProps({
  snapshot: { type: Object, default: null },
  timing: { type: Object, default: null },
  range: { type: Object, default: null },
  dimension: { type: String, default: 'actor' },
  timingMode: { type: String, default: 'ideal' },
  actor: { type: String, default: 'all' },
  runtime: { type: Object, default: () => ({}) },
})

const members = computed(() => Array.isArray(props.snapshot?.members) ? props.snapshot.members : [])
const memberKey = ref('')
const selectedChains = ref([])
const resultsByChain = ref({})
const computing = ref(false)
const progress = ref({ completed: 0, total: 0, current: '' })
const error = ref('')
const cache = new Map()
let controller = null
let ready = false

const memberIndex = computed(() => Math.max(0, members.value.findIndex(member => member.key === memberKey.value || member.name === memberKey.value)))
const member = computed(() => members.value[memberIndex.value] ?? null)
const currentChain = computed(() => currentChainOf(props.snapshot?.input, member.value, memberIndex.value))
const signature = computed(() => stableRankingString(props.snapshot?.input ?? null))
const scope = computed(() => timingScope(props.timing, props.timingMode, props.range))
const dimensionLabel = computed(() => DISTRIBUTION_DIMENSIONS.find(item => item.key === props.dimension)?.label ?? '按角色')
const modeLabel = computed(() => TIMING_MODES.find(item => item.key === props.timingMode)?.label ?? '理想')
const actorLabel = computed(() => {
  if (!props.actor || props.actor === 'all') return ''
  if (props.actor === 'unknown') return '仅归属未记录'
  const target = members.value.find(item => item.key === props.actor || item.name === props.actor)
  return `仅看 ${target?.name ?? props.actor}`
})
const cardEntries = computed(() => selectedChains.value
  .filter(chain => resultsByChain.value[chain])
  .map(chain => {
    const entry = resultsByChain.value[chain]
    const view = chainCompositionView(entry, {
      dimension: props.dimension, timing: props.timing, timingMode: props.timingMode,
      actor: props.actor, range: props.range, maxSlices: 6,
    })
    return { chain, entry, ...view }
  }))

function defaultMemberKey() {
  const current = memberKey.value
  if (members.value.some(item => item.key === current || item.name === current)) return current
  return members.value[0]?.key ?? ''
}
function defaultChains() {
  const chain = currentChain.value
  return CHAIN_VALUES.includes(chain) ? [chain] : [0]
}
function resetForMember() {
  selectedChains.value = defaultChains()
  resultsByChain.value = {}
  error.value = ''
  progress.value = { completed: 0, total: 0, current: '' }
}
function changeMember(value) {
  if (computing.value || value === memberKey.value) return
  memberKey.value = value
  cancel()
  resetForMember()
  autoRun()
}
function toggleChain(chain) {
  if (computing.value) return
  const next = selectedChains.value.includes(chain)
    ? selectedChains.value.filter(value => value !== chain)
    : [...selectedChains.value, chain].sort((left, right) => left - right)
  selectedChains.value = next
  error.value = ''
}
function selectAll() {
  if (computing.value) return
  selectedChains.value = [...CHAIN_VALUES]
  error.value = ''
}
function selectCurrent() {
  if (computing.value) return
  selectedChains.value = defaultChains()
  error.value = ''
}
function cancel() {
  controller?.abort()
  controller = null
  computing.value = false
}
async function run() {
  if (computing.value || !props.snapshot || !member.value || !selectedChains.value.length) return
  cancel()
  const runController = new AbortController()
  controller = runController
  computing.value = true
  error.value = ''
  resultsByChain.value = {}
  progress.value = { completed: 0, total: selectedChains.value.length, current: '' }
  try {
    await computeChainCompositions(props.snapshot.input, members.value, {
      memberKey: member.value.key ?? member.value.name,
      chains: selectedChains.value,
      signal: runController.signal,
      simulateAxisFn: props.runtime?.simulateAxisFn,
      cache,
      onProgress: value => { if (controller === runController) progress.value = value },
      onResult: item => {
        if (controller !== runController) return
        resultsByChain.value = { ...resultsByChain.value, [item.chain]: item }
      },
    })
  } catch (cause) {
    if (cause?.name !== 'AbortError' && controller === runController) error.value = cause?.message ?? String(cause)
  } finally {
    if (controller === runController) { controller = null; computing.value = false }
  }
}
async function autoRun() {
  if (!ready || !props.snapshot || !member.value) return
  await nextTick()
  if (!computing.value) run()
}
if (members.value.length) {
  memberKey.value = defaultMemberKey()
  selectedChains.value = defaultChains()
}

watch(() => props.snapshot, () => {
  if (!ready) return
  cancel()
  memberKey.value = defaultMemberKey()
  resetForMember()
  autoRun()
})
onMounted(() => {
  ready = true
  memberKey.value = defaultMemberKey()
  resetForMember()
  autoRun()
})
onBeforeUnmount(() => { ready = false; cancel() })
</script>

<template>
  <section v-if="members.length" class="chain-composition" aria-label="各共鸣链伤害构成" data-chain-composition>
    <header class="chain-composition-head">
      <div>
        <h3>各共鸣链伤害构成</h3>
        <p class="analysis-track-key">沿用上方「{{ dimensionLabel }} / {{ modeLabel }}」；可自由选择要计算的共鸣链，摆在同一界面查看对比。</p>
      </div>
    </header>
    <div class="analysis-toolbar chain-composition-controls">
      <label>变化角色
        <select :value="memberKey" :disabled="computing" aria-label="变化角色" @change="changeMember($event.target.value)">
          <option v-for="(item, index) in members" :key="item.key" :value="item.key">
            {{ memberSlot(item, index) === 'main' ? '主C' : memberSlot(item, index) === 'sub1' ? '副C1' : '副C2' }} · {{ item.name }}（当前 {{ currentChainOf(snapshot?.input, item, index) }} 链）
          </option>
        </select>
      </label>
      <div class="chain-picks" role="group" aria-label="选择要计算的共鸣链">
        <span class="chain-picks-label">共鸣链</span>
        <button v-for="chain in CHAIN_VALUES" :key="chain" type="button" :disabled="computing"
          :class="{ active: selectedChains.includes(chain) }" :aria-pressed="selectedChains.includes(chain)"
          :data-chain-pick="chain" @click="toggleChain(chain)">{{ chain }}</button>
      </div>
      <button type="button" class="chain-run" :disabled="computing || !selectedChains.length" @click="run">
        {{ computing ? '正在计算…' : '计算选中链' }}
      </button>
      <button v-if="computing" type="button" @click="cancel">取消</button>
      <button type="button" :disabled="computing" @click="selectAll">全选</button>
      <button type="button" :disabled="computing" @click="selectCurrent">仅当前链</button>
    </div>
    <p class="analysis-track-key chain-perf-note">按需计算：只模拟选中共鸣链（每条链只算一次并缓存结果与账本），切换归类、口径或角色筛选不会重算；默认只计算当前链。</p>
    <p v-if="!scope.configured" class="chain-scope-note" role="status">{{ scope.label }}：{{ scope.text }}<template v-if="scope.hint">（{{ scope.hint }}）</template></p>
    <p v-else class="chain-scope-note" role="status">当前口径：{{ scope.label }} {{ scope.text }}<template v-if="dimensionLabel"> · {{ dimensionLabel }}</template><template v-if="actorLabel"> · {{ actorLabel }}</template></p>
    <div v-if="computing" class="chain-progress" role="status">
      <span>正在计算 {{ progress.completed }}/{{ progress.total }} · {{ progress.current || '准备中' }}</span>
      <progress :max="progress.total || 1" :value="progress.completed" aria-label="共鸣链计算进度"></progress>
    </div>
    <p v-if="error" class="dashboard-error" role="alert">{{ error }}</p>
    <div v-if="cardEntries.length" class="chain-grid">
      <article v-for="card in cardEntries" :key="card.chain" class="chain-card" :data-chain-card="card.chain">
        <header class="chain-card-head">
          <div><h4>{{ member?.name }} · 第 {{ card.chain }} 链</h4>
            <p class="analysis-track-key">{{ card.scope.label }} {{ card.scope.text }} · {{ dimensionLabel }}<template v-if="actorLabel"> · {{ actorLabel }}</template></p>
          </div>
          <b class="chain-card-total">{{ formatDamage(card.distribution.total) }}</b>
        </header>
        <template v-if="card.scope.configured && card.slices.length">
          <DamageDonutChart :slices="card.slices" :total="card.distribution.total" :initial-width="420"
            :caption="`${card.chain} 链 · ${modeLabel}`"
            :aria-label="`${member?.name} 第 ${card.chain} 链${dimensionLabel}伤害构成，合计 ${formatDamage(card.distribution.total)}`" />
        </template>
        <p v-else-if="!card.scope.configured" class="analysis-empty">{{ card.scope.text }}（{{ card.scope.hint }}）</p>
        <p v-else class="analysis-empty">当前口径与筛选下没有伤害记录。</p>
      </article>
    </div>
    <p v-else-if="!computing && selectedChains.length" class="analysis-empty">已选择 {{ selectedChains.join('、') }} 链，点「计算选中链」生成图表。</p>
  </section>
</template>

<style scoped>
.chain-composition { margin-top: 1rem; padding-top: .85rem; border-top: 1px solid var(--line); min-width: 0; }
.chain-composition-head h3 { font-size: 1rem; }
.chain-composition-head p { margin: .25rem 0 .55rem; }
.chain-composition-controls { align-items: end; gap: .45rem .65rem; margin-bottom: .35rem; }
.chain-picks { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem; }
.chain-picks-label { font-size: .84rem; color: var(--muted); margin-inline-end: .15rem; }
.chain-picks button { min-width: 2.25rem; min-height: 2.1rem; padding: .25rem .45rem; font-variant-numeric: tabular-nums; }
.chain-picks button.active { border-color: var(--accent); color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); font-weight: 700; }
.chain-run { min-height: 2.35rem; font-weight: 650; }
.chain-scope-note { margin: .25rem 0; font-size: .82rem; color: var(--muted); }
.chain-perf-note { margin: .1rem 0 .25rem; }
.chain-progress { display: grid; gap: .3rem; margin: .5rem 0; font-size: .82rem; color: var(--muted); }
.chain-progress progress { width: 100%; }
.chain-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: .75rem; margin-top: .65rem; align-items: start; }
.chain-card { min-width: 0; padding: .65rem .7rem .55rem; background: var(--background); border: 1px solid var(--line); border-radius: .45rem; }
.chain-card-head { display: flex; justify-content: space-between; align-items: start; gap: .5rem; margin-bottom: .25rem; }
.chain-card-head h4 { font-size: .92rem; }
.chain-card-head p { margin: .2rem 0 0; }
.chain-card-total { color: var(--accent); font-size: .92rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
@media (max-width: 720px) {
  .chain-composition-controls { align-items: stretch; }
  .chain-composition-controls :is(select, button) { min-height: 2.75rem; }
  .chain-picks button { min-width: 2.75rem; min-height: 2.75rem; }
  .chain-grid { grid-template-columns: 1fr; }
}
</style>
