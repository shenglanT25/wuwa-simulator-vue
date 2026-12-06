<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { stableRankingString } from './axisRanking.js'
import { useAxisRanking } from './useAxisRanking.js'
import './axisRanking.css'

const props = defineProps({ catalog: Object, workspace: Object, team: Object, resourceRules: Object, selectTimingSummary: Function })
const emit = defineEmits(['load'])
const ranking = useAxisRanking()
const dialog = ref(null)
const opener = ref(null)
const opened = ref(false)
let refreshTimer = null
const damageFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
const preciseFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const statusLabels = { pending: '等待计算', ready: '已完成', error: '计算失败' }
const hasTimingMetrics = computed(() => ranking.filtered.value.some(row => [row.practicalDps, row.loopDps, row.idealDps].some(Number.isFinite)))
const context = computed(() => ({ catalog: props.catalog, workspace: props.workspace, team: props.team, resourceRules: props.resourceRules, selectTimingSummaryFn: props.selectTimingSummary }))
const signature = computed(() => stableRankingString({
  rules: props.resourceRules,
  plans: props.workspace?.plans?.value,
  current: props.team?.current?.value?.input,
}))

function scheduleRefresh() {
  clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => ranking.refresh(context.value), 180)
}
function open() {
  dialog.value.showModal()
  opened.value = true
  dialog.value.scrollTop = 0
  ranking.refresh(context.value)
}
function closed() {
  opened.value = false
  clearTimeout(refreshTimer)
  ranking.cancel()
  opener.value?.focus()
}
function load(row) {
  if (row.status !== 'ready') return
  dialog.value.close()
  emit('load', row)
}
function format(value) { return value == null ? '未知' : preciseFormat.format(value) }
function duration(value) { return value == null ? '未知' : `${value.toFixed(2)} 秒` }
watch(signature, () => { if (opened.value) scheduleRefresh() })
onBeforeUnmount(() => { clearTimeout(refreshTimer); ranking.cancel() })
</script>

<template>
  <div class="axis-ranking">
    <button ref="opener" type="button" aria-haspopup="dialog" @click="open">DPS 排行</button>
    <dialog ref="dialog" class="ranking-dialog" aria-labelledby="ranking-title" @close="closed" @click.self="dialog.close()">
      <header class="ranking-header">
        <h2 id="ranking-title">全轴 DPS 排行</h2>
        <button type="button" autofocus @click="dialog.close()">关闭</button>
      </header>
      <div v-if="opened" class="ranking-body">
        <p class="ranking-note">排行使用各轴保存的队伍、配装、目标和输出轴；资源规则统一使用当前设置。</p>
        <div class="ranking-controls">
          <label>搜索名称<input v-model="ranking.query.value" type="search" placeholder="预设、方案或当前草稿"></label>
          <label>来源
            <select v-model="ranking.source.value">
              <option value="all">全部</option><option value="preset">预设</option>
              <option value="plan">自建</option><option value="draft">当前草稿</option>
            </select>
          </label>
          <label>排序
            <select v-model="ranking.sort.value">
              <option value="dps">DPS 从高到低</option><option value="total">总伤从高到低</option>
              <template v-if="hasTimingMetrics"><option value="practicalDps">实战 DPS 从高到低</option><option value="loopDps">循环 DPS 从高到低</option><option value="idealDps">理想 DPS 从高到低</option></template>
              <option value="duration">时长从长到短</option><option value="name">名称</option>
            </select>
          </label>
        </div>
        <p v-if="ranking.loading.value" role="status">正在计算 {{ ranking.progress.value.completed }}/{{ ranking.progress.value.total }}</p>
        <p v-else-if="ranking.error.value" role="alert" class="ranking-error">{{ ranking.error.value }}</p>
        <p v-else role="status">{{ ranking.filtered.value.length }} 条结果</p>
        <p v-if="!ranking.loading.value && !ranking.error.value && !ranking.filtered.value.length" class="ranking-empty">没有符合当前筛选条件的轴。</p>
        <div v-if="ranking.filtered.value.length" class="ranking-table-wrap">
          <table class="ranking-table">
            <thead><tr><th>#</th><th>名称</th><th>来源</th><th>队伍</th><th>总伤害</th><th>平均 DPS</th><template v-if="hasTimingMetrics"><th>实战 DPS</th><th>循环 DPS</th><th>理想 DPS</th></template><th>时长</th><th>直伤</th><th>效应</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="row in ranking.filtered.value" :key="row.key" :data-ranking-row="row.key" :data-status="row.status">
                <td>{{ row.rank ?? '—' }}</td><td class="ranking-name">{{ row.name }}</td><td>{{ row.sourceLabel }}</td><td>{{ row.team }}</td>
                <td>{{ format(row.total) }}</td><td>{{ format(row.dps) }}</td><template v-if="hasTimingMetrics"><td>{{ format(row.practicalDps) }}</td><td>{{ format(row.loopDps) }}</td><td>{{ format(row.idealDps) }}</td></template><td>{{ duration(row.duration) }}</td>
                <td>{{ format(row.direct) }}</td><td>{{ format(row.effect) }}</td>
                <td><span class="ranking-status" :data-state="row.status" :title="row.error">{{ statusLabels[row.status] }}</span></td>
                <td><button type="button" :disabled="row.status !== 'ready'" @click="load(row)">载入</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul v-if="ranking.filtered.value.length" class="ranking-cards">
          <li v-for="row in ranking.filtered.value" :key="row.key" :data-ranking-card="row.key" :data-status="row.status">
            <div class="ranking-card-head"><strong>{{ row.rank ?? '—' }}. {{ row.name }}</strong><span class="ranking-status" :data-state="row.status">{{ statusLabels[row.status] }}</span></div>
            <p>{{ row.sourceLabel }} · {{ row.team }}</p>
            <dl><div><dt>总伤</dt><dd>{{ damageFormat.format(row.total ?? 0) }}</dd></div><div><dt>DPS</dt><dd>{{ damageFormat.format(row.dps ?? 0) }}</dd></div><div><dt>时长</dt><dd>{{ duration(row.duration) }}</dd></div></dl>
            <p class="ranking-card-detail">直伤 {{ format(row.direct) }} · 效应 {{ format(row.effect) }}</p>
            <p v-if="hasTimingMetrics" class="ranking-card-detail">实战 DPS {{ format(row.practicalDps) }} · 循环 DPS {{ format(row.loopDps) }} · 理想 DPS {{ format(row.idealDps) }}</p>
            <p v-if="row.error" class="ranking-error">{{ row.error }}</p>
            <button type="button" :disabled="row.status !== 'ready'" @click="load(row)">载入此轴</button>
          </li>
        </ul>
      </div>
    </dialog>
  </div>
</template>
