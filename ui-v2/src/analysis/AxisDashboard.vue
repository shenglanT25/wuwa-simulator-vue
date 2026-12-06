<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { captureDashboardReturn, findReturnHit, restoreDashboardReturn } from './dashboardNavigation.js'
import { analysisRange, formatDamage, formatTime, selectAnalysisEvents } from './axisAnalysis.js'
import { selectBuffUsage, selectDamageBySecond, selectDashboardKpis, selectEffectSummary, selectTopHits } from './axisDashboard.js'
import AnalysisEvents from './AnalysisEvents.vue'
import BuffWindows from './BuffWindows.vue'
import CumulativeChart from './CumulativeChart.vue'
import './axisDashboard.css'

const props = defineProps({ result: Object, members: Array, names: Map, timingSummary: Object })
const emit = defineEmits(['inspect'])
const dialog = ref(null)
const opener = ref(null)
const opened = ref(false)
const tab = ref('overview')
const rangeStart = ref('')
const rangeEnd = ref('')
const character = ref('all')
const topLimit = ref(10)
const buffQuery = ref('')
const selectedBuff = ref('')
let pendingHit = null
let pendingSource = null
let pendingReturnHit = null
const fullRange = computed(() => analysisRange(props.result))
const range = computed(() => ({ start: rangeStart.value === '' ? fullRange.value.start : Number(rangeStart.value),
  end: rangeEnd.value === '' ? fullRange.value.end : Number(rangeEnd.value) }))
const rangeError = computed(() => !Number.isFinite(range.value.start) || !Number.isFinite(range.value.end) || range.value.start > range.value.end)
const kpis = computed(() => selectDashboardKpis(props.result, props.members, props.timingSummary))
const seconds = computed(() => selectDamageBySecond(props.result, { ...range.value, members: props.members, character: character.value }))
const topHits = computed(() => selectTopHits(props.result, { ...range.value, members: props.members, character: character.value, limit: topLimit.value }))
const buffUsage = computed(() => selectBuffUsage(props.result, { ...range.value, members: props.members, character: character.value, query: buffQuery.value }))
const effectSummary = computed(() => selectEffectSummary(props.result, { ...range.value, members: props.members, character: character.value }))
const windows = computed(() => buffUsage.value.flatMap(group => group.windows.map((window, index) => ({ id: `${group.key}:${index}`, name: group.name, ...window }))))
const selectedWindowKey = computed(() => selectedBuff.value ? `${selectedBuff.value}:0` : '')
const events = computed(() => selectAnalysisEvents(props.result, props.names).filter(event => event.t >= range.value.start && event.t <= range.value.end
  && (character.value === 'all' || (event.kind === 'hit' && props.members.some(member => member.key === character.value && [member.key, member.name].includes(props.result.hits[event.hitIndex].chr))))))
const cumulative = computed(() => props.result.cumulative.filter(point => point.t >= range.value.start && point.t <= range.value.end))
const peak = computed(() => Math.max(1, ...seconds.value.map(second => second.total)))
const selectedUsage = computed(() => buffUsage.value.find(group => group.key === selectedBuff.value))
const tabs = [{ id: 'overview', label: '总览' }, { id: 'timeline', label: '时间线' }, { id: 'hits', label: '命中' }, { id: 'buffs', label: 'Buff' }, { id: 'effects', label: '效应' }]
const characterName = value => props.names.get(value) ?? props.members.find(member => member.key === value)?.name ?? value
const format = value => value == null ? '未知' : formatDamage(value)
function resetFilters() {
  rangeStart.value = ''; rangeEnd.value = ''; character.value = 'all'; topLimit.value = 10
  buffQuery.value = ''; selectedBuff.value = ''
}
function saveInspectionState(event) {
  return captureDashboardReturn({ tab: tab.value, rangeStart: rangeStart.value, rangeEnd: rangeEnd.value,
    character: character.value, topLimit: topLimit.value, buffQuery: buffQuery.value, selectedBuff: selectedBuff.value },
  event, 'hits', dialog.value?.scrollTop)
}
async function restoreInspectionState(saved) {
  const state = restoreDashboardReturn(saved)
  if (!state) return false
  for (const key of ['rangeStart', 'rangeEnd', 'character', 'topLimit', 'buffQuery', 'selectedBuff']) {
    if (key === 'topLimit' && ![10, 20].includes(state[key])) continue
    if (key === 'character' && state[key] !== 'all' && !props.members.some(member => member.key === state[key])) continue
    if (key === 'selectedBuff' && !buffUsage.value.some(group => group.key === state[key])) continue
    if (key === 'rangeStart') rangeStart.value = state[key]
    else if (key === 'rangeEnd') rangeEnd.value = state[key]
    else if (key === 'character') character.value = state[key]
    else if (key === 'topLimit') topLimit.value = state[key]
    else if (key === 'buffQuery') buffQuery.value = state[key]
    else if (key === 'selectedBuff') selectedBuff.value = state[key]
  }
  tab.value = 'hits'
  pendingReturnHit = findReturnHit(state, topHits.value)
  if (dialog.value.open) dialog.value.close()
  dialog.value.showModal()
  opened.value = true
  await nextTick()
  await nextTick()
  dialog.value.scrollTop = state.scrollTop
  const index = pendingReturnHit?.hitIndex
  if (Number.isInteger(index)) {
    const row = [...dialog.value.querySelectorAll('[data-hit-index]')]
      .find(item => Number(item.dataset.hitIndex) === index)
    row?.setAttribute('data-return-hit', '')
    row?.querySelector('button')?.focus({ preventScroll: true })
    dialog.value.scrollTop = state.scrollTop
  }
  pendingReturnHit = null
  return true
}
function open() {
  dialog.value.showModal(); opened.value = true; dialog.value.scrollTop = 0; resetFilters()
}
function inspect(event, source = null) { pendingHit = event; pendingSource = source; dialog.value.close() }
function selectWindow(key) {
  const group = buffUsage.value.find(item => item.windows.some((window, index) => `${item.key}:${index}` === key))
  selectedBuff.value = selectedBuff.value === group?.key ? '' : group?.key ?? ''
}
function closed() {
  opened.value = false; selectedBuff.value = ''
  const hit = pendingHit; pendingHit = null
  if (hit) emit('inspect', { ...hit, source: pendingSource }); else opener.value?.focus()
  pendingSource = null
}
watch(() => props.result, resetFilters)
defineExpose({ saveInspectionState, restoreInspectionState })
</script>

<template>
  <div class="axis-dashboard">
    <button ref="opener" type="button" aria-haspopup="dialog" aria-label="打开输出轴分析" @click="open">输出轴分析</button>
    <dialog ref="dialog" class="dashboard-dialog" aria-labelledby="dashboard-title" @close="closed" @click.self="dialog.close()">
      <header class="dashboard-header"><h2 id="dashboard-title">输出轴分析</h2><button type="button" autofocus @click="dialog.close()">关闭</button></header>
      <div v-if="opened" class="dashboard-body">
        <div class="dashboard-filters">
          <label>起始秒<input v-model.number="rangeStart" type="number" min="0" step="0.1" placeholder="0"></label>
          <label>结束秒<input v-model.number="rangeEnd" type="number" min="0" step="0.1" :placeholder="String(fullRange.end)"></label>
          <label>角色<select v-model="character"><option value="all">全部角色</option><option v-for="member in members" :key="member.key" :value="member.key">{{ member.name }}</option></select></label>
          <button type="button" @click="resetFilters">重置筛选</button>
        </div>
        <p v-if="rangeError" role="alert" class="dashboard-error">时间范围须为有限数字，且起始秒不能大于结束秒。</p>
        <div class="dashboard-tabs" role="tablist" aria-label="输出轴分析页签">
          <button v-for="item in tabs" :key="item.id" type="button" role="tab" :aria-selected="tab === item.id" @click="tab = item.id">{{ item.label }}</button>
        </div>
        <section v-show="tab === 'overview'" role="tabpanel" aria-label="总览">
          <dl class="dashboard-kpis">
            <div><dt>总伤害</dt><dd>{{ format(kpis.total) }}</dd></div><div><dt>平均 DPS</dt><dd>{{ format(kpis.dps) }}</dd></div>
            <div><dt>时长</dt><dd>{{ kpis.duration == null ? '未知' : `${kpis.duration.toFixed(2)} 秒` }}</dd></div>
            <div><dt>直伤</dt><dd>{{ format(kpis.direct) }}</dd></div><div><dt>效应</dt><dd>{{ format(kpis.effect) }}</dd></div>
            <div><dt>命中 / 轴步</dt><dd>{{ kpis.hitCount ?? '未知' }} / {{ kpis.stepCount ?? '未知' }}</dd></div>
            <template v-if="timingSummary">
              <div><dt>实战窗口伤害</dt><dd>{{ format(kpis.practicalDamage) }}</dd></div><div><dt>超时伤害</dt><dd>{{ format(kpis.overtimeDamage) }}</dd></div>
              <div><dt>启动段伤害</dt><dd>{{ format(kpis.startupDamage) }}</dd></div><div><dt>单轮循环伤害</dt><dd>{{ format(kpis.loopDamage) }}</dd></div>
              <div><dt>实战 DPS</dt><dd>{{ format(kpis.practicalDps) }}</dd></div><div><dt>循环 DPS</dt><dd>{{ format(kpis.loopDps) }}</dd></div>
              <div><dt>理想 DPS</dt><dd>{{ format(kpis.idealDps) }}</dd></div>
            </template>
          </dl>
          <h3>角色伤害占比</h3>
          <div class="share-bar" aria-hidden="true"><span v-for="(part, index) in kpis.shares" :key="part.name" :class="`share-${index}`" :style="{ flex: part.share }"></span></div>
          <ul class="share-legend"><li v-for="(part, index) in kpis.shares" :key="part.name"><i :class="`share-${index}`"></i>{{ part.name }} {{ format(part.damage) }}（{{ (part.share * 100).toFixed(1) }}%）</li></ul>
          <p v-if="kpis.missing.length" class="dashboard-muted">缺失字段：{{ kpis.missing.join('、') }}（显示为未知）</p>
        </section>
        <section v-show="tab === 'timeline'" role="tabpanel" aria-label="时间线">
          <CumulativeChart :points="cumulative" :range="range" />
          <h3>每秒伤害</h3>
          <div v-if="!seconds.length" class="dashboard-muted">当前范围没有伤害记录。</div>
          <ul class="second-bars"><li v-for="second in seconds" :key="second.second"><span>{{ second.second }}–{{ second.end }}s</span><div class="second-track"><i :style="{ width: `${second.total / peak * 100}%` }"><b v-for="part in second.byCharacter" :key="part.key" :class="`share-${Math.max(0, kpis.shares.findIndex(item => item.name === part.name))}`" :style="{ flex: part.damage }"></b><em v-if="second.unattributedEffect" class="share-4" :style="{ flex: second.unattributedEffect }"></em></i></div><strong>{{ format(second.total) }}</strong></li></ul>
          <AnalysisEvents :events="events" @inspect="inspect" />
        </section>
        <section v-show="tab === 'hits'" role="tabpanel" aria-label="命中">
          <label class="top-limit">显示数量<select v-model.number="topLimit"><option :value="10">Top 10</option><option :value="20">Top 20</option></select></label>
          <table v-if="topHits.length" class="hit-table"><thead><tr><th>时间</th><th>角色</th><th>技能</th><th>伤害</th><th>Buff</th><th>定位</th></tr></thead><tbody>
            <tr v-for="hit in topHits" :key="hit.key" :data-hit-index="hit.hitIndex"><td data-label="时间">{{ formatTime(hit.t) }}s</td><td data-label="角色">{{ characterName(hit.chr) }}</td><td data-label="技能">{{ hit.name }}<small>{{ hit.skill }}</small></td><td data-label="伤害">{{ format(hit.damage) }}</td><td data-label="Buff">{{ hit.buffNames.slice(0, 2).join('、') }}<small v-if="hit.buffNames.length > 2">等 {{ hit.buffNames.length }} 条</small></td><td data-label="定位"><button v-if="hit.rowIndex !== null" type="button" @click="inspect(hit, 'hits')">第 {{ hit.rowIndex + 1 }} 步</button><span v-else>无归属</span></td></tr>
          </tbody></table><p v-else class="dashboard-muted">当前范围没有命中记录。</p>
        </section>
        <section v-show="tab === 'buffs'" role="tabpanel" aria-label="Buff">
          <label class="buff-search">筛选 Buff<input v-model="buffQuery" type="search" placeholder="名称或 ID"></label>
          <BuffWindows :windows="windows" :range="range" :selected="selectedWindowKey" @select="selectWindow" />
          <ul class="buff-usage"><li v-for="group in buffUsage" :key="group.key"><button type="button" :aria-pressed="selectedBuff === group.key" @click="selectedBuff = selectedBuff === group.key ? '' : group.key">{{ group.name }}</button><span>{{ group.triggerCount }} 次窗口 · 持续 {{ formatTime(group.totalDuration) }}s · 关联 {{ group.hitCount }} 击</span></li></ul>
          <div v-if="selectedUsage"><h3>{{ selectedUsage.name }} · 关联命中</h3><ul class="associated-hits"><li v-for="hit in selectedUsage.associatedHits" :key="hit.hitIndex"><button type="button" @click="inspect({ rowIndex: props.result.hits[hit.hitIndex].rowIdx, hitIndex: hit.hitIndex })">{{ formatTime(hit.t) }}s · {{ characterName(hit.chr) }} · {{ hit.name }}</button><span>{{ format(hit.damage) }}</span></li></ul></div>
        </section>
        <section v-show="tab === 'effects'" role="tabpanel" aria-label="效应">
          <p class="dashboard-muted">效应伤害来自原版独立账本；未记录归属的效应保留为未知。</p>
          <table v-if="effectSummary.items.length" class="effect-table"><thead><tr><th>效应</th><th>伤害</th><th>次数</th><th>首次</th><th>末次</th><th>最高层数</th></tr></thead><tbody><tr v-for="item in effectSummary.items" :key="item.name"><td data-label="效应">{{ item.name }}</td><td data-label="伤害">{{ format(item.damage) }}</td><td data-label="次数">{{ item.count }}</td><td data-label="首次">{{ formatTime(item.firstT) }}s</td><td data-label="末次">{{ formatTime(item.lastT) }}s</td><td data-label="最高层数">{{ item.maxStacks ?? '未知' }}</td></tr></tbody></table>
          <p v-else class="dashboard-muted">当前范围没有效应伤害记录。</p>
          <details v-for="item in effectSummary.items" :key="item.name"><summary>{{ item.name }} · {{ item.count }} 条明细</summary><ul><li v-for="detail in item.details" :key="detail.index">{{ formatTime(detail.t) }}s · {{ detail.stacks ?? '未知' }} 层 · {{ format(detail.damage) }}{{ detail.owner ? ` · ${characterName(detail.owner)}` : ' · 归属未知' }}</li></ul></details>
        </section>
      </div>
    </dialog>
  </div>
</template>
