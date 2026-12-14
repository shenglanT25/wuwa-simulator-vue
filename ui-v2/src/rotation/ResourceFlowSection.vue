<script setup>
import ResourceWriteTable from './ResourceWriteTable.vue'
import RowResourceSection from './RowResourceSection.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { overrideDraft, overridePayload, queueFlowSummary, selectQueueFlow, selectResourceChanges, selectResourceFlow } from './resourceFlow.js'

// 行检查器「资源流转」区（resource-buff-editing 2026-12-10）。
//
// 解决的是审计 F6/R5：角色自己的资源层数（雪锈/黯核/胶卷…）在界面上完全不可见，
// 用户只能从 buff 名字里的「30%/60%」反推「到底吃到几层」，于是每次改轴都要靠试。
//
// 输入 → 交互：
//   · 「本行前 / 下一事件前」两列可编辑 = `row.resourceStateOverrides`（显式覆盖，默认空 = 不影响旧轴）；
//     保存走 `parseRowOverrides`（按 `res.max` / `stack.max` 夹取、未知资源拒绝），重算后本区与伤害一起刷新。
//   · 「显示内部记账键」开关只影响展示（`flag` / 时间戳 / 世代 / ICD 这类键默认折叠）。
//   · `stack.*` 与引擎同口径并入资源声明；res/stack 同键只显示一行，不重复累计。
const props = defineProps({ settings: Object, records: { type: Array, default: () => [] }, rowIndex: Number,
  names: { type: Map, default: () => new Map() }, save: Function, anomalies: { type: Array, default: () => [] },
  gen: { type: Array, default: () => [] }, fixes: Array, apply: Function, skill: String, rules: Object,
  applyRules: Function, ruleVisible: Boolean, skillName: String })
const emit = defineEmits(['locate'])
const includeInternal = ref(false)
const draft = ref(overrideDraft(props.settings?.resourceStateOverrides))
const error = ref('')
const status = ref('')
// 抽屉按轴行挂载。重算只刷新 flow 与 queues，编辑基准只在保存或放弃时更新。
const signature = () => JSON.stringify(overridePayload(draft.value))
const saved = ref(signature())
const dirty = computed(() => signature() !== saved.value)
defineExpose({ dirty })
function warnUnload(event) {
  event.preventDefault()
  try { event.returnValue = true } catch {
    // Node/jsdom 的原生 Event 可能只有 getter；真实浏览器里 returnValue 可写。
  }
}
watch(dirty, (pending, _, cleanup) => {
  if (!pending || typeof window === 'undefined') return
  window.addEventListener('beforeunload', warnUnload)
  cleanup(() => window.removeEventListener('beforeunload', warnUnload))
}, { flush: 'sync' })
const flow = computed(() => selectResourceFlow(props.settings, { includeInternal: includeInternal.value }))
const writes = computed(() => (props.records.length ? props.records : props.settings?.resourceStateRecords ?? [])
  .filter(record => props.rowIndex == null || record.rowIndex === props.rowIndex)
  .flatMap(record => record.writes ?? [])
  .filter(write => includeInternal.value || !write.internal)
  .sort((a, b) => a.order - b.order))
const changes = computed(() => selectResourceChanges(props.records, { rowIndex: props.rowIndex,
  includeInternal: includeInternal.value, names: props.names,
  declarations: new Map((props.settings?.resourceStates?.rows ?? []).map(item => [item.key, item])) }))
// ★ K1（parallel/dmg-queue-k1-pilot）：牌型队列（只读）。没有 K1 队列的角色恒为空数组 ⇒ 这一段不渲染。
const queues = computed(() => selectQueueFlow(props.settings?.seq))
const queueText = computed(() => queueFlowSummary(queues.value))
const fmt = value => (value == null ? '—' : Number.isInteger(value) ? String(value) : value.toFixed(2))
const signed = value => (value == null || Math.abs(value) < 1e-9 ? '—' : `${value > 0 ? '+' : ''}${fmt(value)}`)

async function save() {
  error.value = ''
  status.value = ''
  const payload = overridePayload(draft.value)
  const message = props.save?.({ resourceStateOverrides: payload ?? {} }) ?? '无法保存资源覆盖'
  if (message) { error.value = message; return }
  await nextTick() // 等待父组件把引擎夹取后的存量传回。
  reset()
  status.value = payload ? '已保存资源覆盖并重算' : '已清除资源覆盖并重算'
}
function reset() {
  draft.value = overrideDraft(props.settings?.resourceStateOverrides)
  saved.value = signature()
  error.value = ''
  status.value = ''
}
function clearRow(row) {
  draft.value.before[row.key] = ''
  draft.value.after[row.key] = ''
  error.value = ''
  status.value = ''
}
</script>

<template>
  <section v-if="writes.length || changes.length || flow.length || settings?.resourceStates?.rows?.length" class="resource-flow" aria-label="资源变化账本（逐笔明细 + 快照净变化 + 显式覆盖）" data-resource-flow>
    <h3>资源变化与覆盖 · {{ settings?.resourceStates?.chr }}</h3>
    <p class="rf-note">
      逐笔明细看每次写入，净变化看行首到行末的余额差。行首快照已含本行前覆盖和异常处置。
      「本行前 / 下一事件前」是显式覆盖输入，留空表示不覆盖；保存、撤销后重算。
    </p>
    <RowResourceSection :anomalies="anomalies" :gen="gen" :fixes="fixes" :apply="apply" :skill="skill" :skill-name="skillName"
      :rules="rules" :apply-rules="applyRules" :rule-visible="ruleVisible" @locate="rowIndex => emit('locate', rowIndex)" />
    <ResourceWriteTable :writes="writes" />
    <div v-if="changes.length" class="rf-change-ledger" data-resource-change-ledger>
      <h4>本步全队资源净变化</h4>
      <p class="rf-note">前后值取引擎行边界快照；记录区间不等于逐笔事件顺序，净增／净减不代表已确认生成／消耗。</p>
      <table class="rf-table">
        <thead><tr><th>步骤／区间</th><th>角色</th><th>资源</th><th>前 → 后</th><th>净变化</th></tr></thead>
        <tbody><tr v-for="change in changes" :key="change.id" :data-resource-change="change.key" :data-resource-owner="change.actor">
          <td>第 {{ change.rowIndex + 1 }} 步 · {{ change.start == null ? '时刻未记录' : `${fmt(change.start)} 秒` }}<template v-if="change.end != null && change.end !== change.start">– {{ fmt(change.end) }} 秒</template></td>
          <td>{{ change.actorName }}</td><th scope="row">{{ change.label }}</th>
          <td>{{ fmt(change.before) }} → {{ fmt(change.after) }}</td><td>{{ signed(change.delta) }}</td>
        </tr></tbody>
      </table>
    </div>
    <table class="rf-table">
      <thead>
        <tr><th scope="col">资源</th><th scope="col">前值</th><th scope="col">后值</th><th scope="col">差值</th><th scope="col">本行前</th><th scope="col">下一事件前</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in flow" :key="row.key" :data-resource="row.key" :data-changed="row.changed ? 'yes' : 'no'" :data-override-only="row.overrideOnly ? 'yes' : 'no'">
          <th scope="row">
            {{ row.label }}
            <span v-if="row.max != null" class="rf-cap">上限 {{ row.max }}</span>
            <span v-if="row.manualBefore || row.manualAfter" class="rf-badge" data-manual>手填覆盖</span>
            <span v-if="row.ignored" class="rf-badge rf-badge-warn" data-ignored>{{ row.overrideOnly ? '不属于本行角色（换角色/导入残留）' : '未生效（引擎拒绝写入）' }}</span>
          </th>
          <td>{{ fmt(row.before) }}</td>
          <td>{{ fmt(row.after) }}</td>
          <td :class="{ 'rf-delta': row.changed }">{{ signed(row.delta) }}</td>
          <td v-if="row.overrideOnly" colspan="2">
            <button type="button" data-clear-resource-override @click="clearRow(row)">清除这条无效覆盖</button>
          </td>
          <template v-else>
            <td>
              <input type="number" min="0" step="1" :placeholder="row.overrideBefore == null ? '—' : ''"
                :aria-label="`${row.label} 本行前值`" :value="draft.before[row.key] ?? ''"
                @input="draft.before[row.key] = $event.target.value">
            </td>
            <td>
              <input type="number" min="0" step="1" :placeholder="row.overrideAfter == null ? '—' : ''"
                :aria-label="`${row.label} 下一事件前值`" :value="draft.after[row.key] ?? ''"
                @input="draft.after[row.key] = $event.target.value">
            </td>
          </template>
        </tr>
      </tbody>
    </table>
    <p v-if="!flow.length" class="rf-empty">本行没有可编辑的资源覆盖项（勾选下方可看全部资源）。</p>
    <!-- ★ K1（parallel/dmg-queue-k1-pilot）：牌型队列（只读）。最左 = 最早获得；「?」= 牌型未知（原文没给的场合不编）。
         口径：读的是**本行角色在轴末的终态**（引擎 `result.seq` 只有终态；逐行快照是后续项）。 -->
    <div v-if="queues.length" class="rf-queue" data-queue-flow data-queue-scope="end" :aria-label="`牌型队列（轴末终态）：${queueText}`">
      <h4>牌型队列（轴末终态）· {{ queueText }}</h4>
      <ul>
        <li v-for="line in queues" :key="line.list" :data-queue="line.list" :data-queue-n="line.n">
          <b>{{ line.list }}</b> {{ line.n }}/{{ line.max ?? '?' }}
          <span class="rf-queue-types">{{ line.types.join(' / ') }}</span>
          <span class="rf-queue-cells">
            <span v-for="(entry, idx) in line.entries" :key="idx" class="rf-queue-cell" :data-unknown="entry === line.unknown ? 'yes' : 'no'">{{ entry === line.unknown ? '?' : entry }}</span>
            <span v-if="!line.entries.length" class="rf-queue-empty">（空）</span>
          </span>
          <span v-if="line.unknownCount" class="rf-queue-unknown">其中 {{ line.unknownCount }} 张牌型未知</span>
        </li>
      </ul>
    </div>
    <div class="rf-actions">
      <button type="button" :disabled="!dirty" data-save-resource-state @click="save">保存覆盖并重算</button>
      <button type="button" :disabled="!dirty" @click="reset">放弃改动</button>
      <label class="rf-toggle"><input type="checkbox" v-model="includeInternal"> 显示内部计时与标记</label>
    </div>
    <p v-if="error" role="alert" class="rf-error">{{ error }}</p>
    <p v-else-if="dirty" role="status" data-resource-dirty>资源覆盖尚未保存</p>
    <p v-else-if="status" role="status">{{ status }}</p>
  </section>
</template>

<style scoped>
.resource-flow { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.resource-flow h3 { margin-block: 0 .3rem; font-size: .95rem; }
.rf-note { margin: 0 0 .4rem; font-size: .78rem; color: var(--muted); overflow-wrap: anywhere; }
.rf-table { width: 100%; border-collapse: collapse; font-size: .82rem; }
.rf-table th, .rf-table td { padding: .15rem .3rem; text-align: start; border-bottom: 1px solid var(--line); }
.rf-table thead th { font-weight: 600; color: var(--muted); font-size: .76rem; }
.rf-table tbody th { font-weight: 600; }
.rf-cap { margin-inline-start: .3rem; font-size: .72rem; color: var(--muted); }
.rf-badge { margin-inline-start: .3rem; padding-inline: .28rem; border: 1px solid var(--accent); border-radius: .25rem; font-size: .7rem; }
.rf-badge-warn { border-color: var(--danger, #ff9e95); }
.rf-delta { font-weight: 650; }
.rf-table input { width: 4.5rem; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .3rem; }
.rf-table button { background: var(--surface); color: inherit; border: 1px solid var(--danger, #ff9e95); border-radius: .3rem; cursor: pointer; }
.rf-empty { margin: .3rem 0 0; font-size: .8rem; color: var(--muted); }
.rf-queue { margin-block: .45rem 0; padding: .35rem .45rem; border: 1px dashed var(--line); border-radius: .35rem; }
.rf-queue h4 { margin: 0 0 .2rem; font-size: .8rem; font-weight: 600; color: var(--muted); }
.rf-queue ul { margin: 0; padding: 0; list-style: none; font-size: .8rem; }
.rf-queue li { display: flex; flex-wrap: wrap; gap: .3rem; align-items: baseline; }
.rf-queue-types { color: var(--muted); font-size: .74rem; }
.rf-queue-cells { display: inline-flex; gap: .2rem; }
.rf-queue-cell { padding-inline: .3rem; border: 1px solid var(--line); border-radius: .25rem; }
.rf-queue-cell[data-unknown="yes"] { border-style: dashed; color: var(--muted); }
.rf-queue-empty { color: var(--muted); }
.rf-queue-unknown { color: var(--muted); font-size: .74rem; }
.rf-actions { display: flex; flex-wrap: wrap; gap: .4rem .7rem; align-items: center; margin-block: .5rem 0; }
.rf-toggle { display: flex; align-items: center; gap: .3rem; font-size: .78rem; color: var(--muted); }
.rf-error { margin: .3rem 0 0; font-size: .8rem; color: var(--danger, #ff9e95); }
@media (max-width: 720px) {
  .rf-table { font-size: .78rem; }
  .rf-table input { width: 3.2rem; }
}
</style>