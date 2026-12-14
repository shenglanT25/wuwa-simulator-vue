<script setup>
import { computed, ref, watch } from 'vue'
import { normalizeAxisTiming, previewLoopCopy } from './axisTiming.js'
import { deriveCopySegments } from './axisStructure.js'

const props = defineProps({
  timing: { type: Object, default: () => ({}) },
  idealEnd: { type: Number, default: 0 },
  rows: { type: Array, default: () => [] },
  copying: Boolean,
  showCopySegments: { type: Boolean, default: true },
})
const emit = defineEmits(['apply', 'copyLoop', 'deleteSegment'])
const draft = ref({})

function numberOr(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}
function syncTiming() {
  const plan = normalizeAxisTiming(props.timing ?? {})
  draft.value = {
    mode: plan.mode === 'countup' ? 'countup' : 'countdown',
    startupStart: numberOr(plan.startupStart, 0),
    startupEnd: numberOr(plan.startupEnd, 0),
    practicalDuration: numberOr(plan.practicalDuration, 120),
    loopStart: numberOr(plan.loopStart, 0),
    loopEnd: numberOr(plan.loopEnd, 0),
    copies: numberOr(plan.copies, 2),
    gap: numberOr(plan.gap, 0.2),
    ...(plan.loopSegments ? { loopSegments: plan.loopSegments.map(range => ({ ...range })) } : {}),
  }
}
watch(() => props.timing, syncTiming, { immediate: true, deep: true })

const practicalEnd = computed(() => draft.value.startupStart + draft.value.practicalDuration)
const preview = computed(() => previewLoopCopy(props.rows, draft.value, draft.value.copies, draft.value.gap))
const domainEnd = computed(() => Math.max(practicalEnd.value, draft.value.loopEnd, numberOr(props.idealEnd, 0), preview.value.afterEnd, 1))
const loopValid = computed(() => draft.value.loopEnd > draft.value.loopStart)
const hasOvertime = computed(() => domainEnd.value > practicalEnd.value)
const canCopy = computed(() => preview.value.valid && !props.copying)
const currentCopySegments = computed(() => deriveCopySegments(props.rows, props.timing))
function segmentTitle(item, index) {
  return `复制${index + 1}：${fixed(item.start)}–${fixed(item.end)} 秒，剩余 ${item.rowCount} 行；点击删除整段`
}
function deleteSegment(index) { emit('deleteSegment', index) }
function percent(value) { return Math.max(0, Math.min(100, value / domainEnd.value * 100)) }
function band(start, end) {
  const left = percent(start)
  return { left: `${left}%`, width: `${Math.max(0, percent(end) - left)}%` }
}
function fixed(value) { return Number(value).toFixed(2).replace(/\.?0+$/, '') }
function apply() { emit('apply', { ...draft.value }) }
function copyLoop() {
  if (!canCopy.value) return
  emit('copyLoop', { ...draft.value })
}
</script>

<template>
  <section class="axis-timing" aria-label="时间轴三窗口设置" data-axis-timing>
    <div class="axis-timing-fields">
      <label>启动段起点<input v-model.number="draft.startupStart" type="number" min="0" step="any" @change="apply"></label>
      <label>启动段终点<input v-model.number="draft.startupEnd" type="number" min="0" step="any" @change="apply"></label>
      <label>循环段起点<input v-model.number="draft.loopStart" type="number" min="0" step="any" @change="apply"></label>
      <label>循环段终点<input v-model.number="draft.loopEnd" type="number" min="0" step="any" @change="apply"></label>
      <label>计时方式
        <select v-model="draft.mode" @change="apply">
          <option value="countdown">倒计时</option><option value="countup">正计时</option>
        </select>
      </label>
      <label>实战窗口（秒）<input v-model.number="draft.practicalDuration" type="number" min="0.1" step="any" @change="apply"></label>
      <label>循环总份数（含原段）<input v-model.number="draft.copies" type="number" min="2" max="50" step="1" @change="apply"></label>
      <label>循环间隔（秒）<input v-model.number="draft.gap" type="number" min="0" step="any" @change="apply"></label>
    </div>
    <div class="axis-copy-preview" aria-label="循环复制预览" data-copy-preview>
      <template v-if="preview.valid">
        循环区间 {{ fixed(preview.loopStart) }}–{{ fixed(preview.loopEnd) }} 秒 · 当前总份数（含原段）{{ preview.copies }} ·
        将新增 {{ preview.addedCopies }} 份 / {{ preview.addedRows }} 行 ·
        追加时间 {{ fixed(preview.appendStart) }}–{{ fixed(preview.appendEnd) }} 秒 · 复制后轴末 {{ fixed(preview.afterEnd) }} 秒
      </template>
      <template v-else-if="loopValid && !preview.loopRowCount">循环区间内没有轴行，无法复制。</template>
      <template v-else>循环段终点须大于起点，份数须为 2–50 的整数。</template>
    </div>
    <div class="axis-timing-actions">
      <button type="button" :disabled="!canCopy" @click="copyLoop">{{ copying ? '复制成功，请稍候…' : '复制循环段到末尾' }}</button>
      <small v-if="!loopValid">循环段终点须大于起点</small>
    </div>
    <div class="axis-timing-bands" aria-label="三窗口时间带">
      <div class="axis-timing-track">
        <span class="axis-timing-label">实战 / 超时</span>
        <div class="axis-timing-rail">
          <i class="is-practical" data-band="practical" :style="band(draft.startupStart, practicalEnd)" title="实战窗口"></i>
          <i v-if="hasOvertime" class="is-overtime" data-band="overtime" :style="band(practicalEnd, domainEnd)" title="超时区"></i>
        </div>
      </div>
      <div class="axis-timing-track">
        <span class="axis-timing-label">循环 / 理想轴</span>
        <div class="axis-timing-rail">
          <i class="is-ideal" data-band="ideal" :style="band(0, domainEnd)" title="理想轴"></i>
          <i v-if="loopValid" class="is-loop" data-band="loop" :style="band(draft.loopStart, draft.loopEnd)" title="循环窗口"></i>
        </div>
      </div>
      <div class="axis-timing-track">
        <span class="axis-timing-label">当前轴结构</span>
        <div class="axis-timing-rail" aria-label="启动段、原循环段与各复制段">
          <i v-if="draft.startupEnd > draft.startupStart" class="is-startup" data-band="startup" :style="band(draft.startupStart, draft.startupEnd)" title="启动段"><em>启动</em></i>
          <i v-if="loopValid" class="is-loop" data-band="loop-original" :style="band(draft.loopStart, draft.loopEnd)" title="原循环段"><em>原循环</em></i>
          <template v-for="(item, index) in currentCopySegments" :key="`${item.start}-${item.end}-${index}`">
            <button v-if="showCopySegments" type="button" class="is-copy" :class="`copy-${index % 4}`" :data-band="`copy-${index + 1}`" :style="band(item.start, item.end)" :title="segmentTitle(item, index)" :aria-label="segmentTitle(item, index)" @click="deleteSegment(index)"><em>复制{{ index + 1 }}</em></button>
            <i v-else class="is-copy" :class="`copy-${index % 4}`" :data-band="`copy-${index + 1}`" :style="band(item.start, item.end)"><em>复制{{ index + 1 }}</em></i>
          </template>
        </div>
      </div>
      <div class="axis-timing-scale"><span>0s</span><span>{{ practicalEnd.toFixed(1) }}s</span><span>{{ domainEnd.toFixed(1) }}s</span></div>
    </div>
    <div v-if="showCopySegments && currentCopySegments.length" class="axis-copy-segments" aria-label="复制段列表" data-copy-segments>
      <div class="axis-copy-segment-head" aria-hidden="true"><span>复制段</span><span>实际时间范围</span><span>行数</span><span></span></div>
      <div v-for="(item, index) in currentCopySegments" :key="`list-${item.start}-${item.end}-${index}`" class="axis-copy-segment" :data-copy-segment="index + 1">
        <button type="button" class="is-copy-name" :title="segmentTitle(item, index)" @click="deleteSegment(index)">复制{{ index + 1 }}</button>
        <span>{{ fixed(item.start) }}–{{ fixed(item.end) }} 秒</span><span>{{ item.rowCount }} 行</span>
        <button type="button" :data-delete-segment="index + 1" :aria-label="`删除复制段 ${index + 1}`" @click="deleteSegment(index)">删除</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.axis-timing { min-width: 0; margin-top: .45rem; padding: .55rem; background: var(--surface); border: 1px solid var(--line); border-radius: .45rem; }
.axis-timing-fields { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .35rem .5rem; }
.axis-timing label { display: grid; gap: .15rem; min-width: 0; color: var(--muted); font-size: .76rem; }
.axis-timing input, .axis-timing select { width: 100%; min-width: 0; padding: .3rem .35rem; color: var(--text); background: var(--background); border: 1px solid var(--line); border-radius: .3rem; font: inherit; }
.axis-copy-preview { margin-top: .45rem; padding: .35rem .5rem; color: var(--muted); background: var(--background); border: 1px dashed var(--line); border-radius: .35rem; font-size: .76rem; line-height: 1.5; overflow-wrap: anywhere; }
.axis-timing-actions { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem .6rem; margin-top: .45rem; }
.axis-timing-actions button { padding: .35rem .6rem; color: var(--accent); background: transparent; border: 1px solid var(--accent); border-radius: .35rem; cursor: pointer; }
.axis-timing-actions button:disabled { cursor: default; opacity: .45; }
.axis-timing-actions small { color: var(--muted); }
.axis-timing-bands { display: grid; gap: .3rem; margin-top: .5rem; }
.axis-timing-track { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr); align-items: center; gap: .4rem; }
.axis-timing-label { color: var(--muted); font-size: .72rem; white-space: nowrap; }
.axis-timing-rail { position: relative; height: 1rem; overflow: hidden; background: var(--background); border: 1px solid var(--line); border-radius: 999px; }
.axis-timing-rail i, .axis-timing-rail button { position: absolute; inset-block: 0; display: block; overflow: hidden; padding: 0; border: 0; font-style: normal; text-align: center; white-space: nowrap; }
.axis-timing-rail button { cursor: pointer; }
.axis-timing-rail em { color: rgb(0 0 0 / 72%); font-size: .62rem; font-style: normal; line-height: 1rem; }
.is-practical { background: #81c9c6; }
.is-overtime { background: #e7a4c5; }
.is-ideal { background: #9daebc; opacity: .55; }
.is-loop, .is-startup { background: #efc582; }
.is-startup { background: #9ecbff; }
.is-copy.copy-0 { background: #f2b37d; }
.is-copy.copy-1 { background: #c4a7e8; }
.is-copy.copy-2 { background: #83cfa0; }
.is-copy.copy-3 { background: #e58f9f; }
.axis-copy-segments { display: grid; gap: .25rem; margin-top: .5rem; font-size: .76rem; }
.axis-copy-segment-head, .axis-copy-segment { display: grid; grid-template-columns: minmax(4.5rem, .8fr) minmax(0, 1.4fr) minmax(3rem, .5fr) auto; align-items: center; gap: .35rem; min-width: 0; }
.axis-copy-segment-head { color: var(--muted); }
.axis-copy-segment { padding: .3rem .35rem; background: var(--background); border: 1px solid var(--line); border-radius: .3rem; }
.axis-copy-segment > span { min-width: 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.axis-copy-segment button { padding: .2rem .4rem; color: var(--accent); background: transparent; border: 1px solid var(--line); border-radius: .25rem; cursor: pointer; }
.axis-copy-segment .is-copy-name { text-align: left; }
.axis-timing-scale { display: flex; justify-content: space-between; margin-left: 5.9rem; color: var(--muted); font-size: .68rem; font-variant-numeric: tabular-nums; }
@media (max-width: 720px) {
  .axis-timing { padding: .45rem; }
  .axis-timing-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .axis-timing-track { grid-template-columns: 4.6rem minmax(0, 1fr); gap: .3rem; }
  .axis-timing-scale { margin-left: 4.9rem; }
  .axis-timing-rail em { font-size: .56rem; }
  .axis-copy-segment-head, .axis-copy-segment { grid-template-columns: minmax(3.8rem, .8fr) minmax(0, 1.2fr) minmax(2.6rem, .5fr) auto; gap: .25rem; }
  .axis-copy-segment { padding: .3rem .25rem; }
  .axis-copy-segment button { padding: .2rem .3rem; }
}
</style>
