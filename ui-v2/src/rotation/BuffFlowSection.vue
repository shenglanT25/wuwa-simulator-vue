<script setup>
import { computed } from 'vue'
import { closeReasonLabel, selectBuffFlow } from './resourceFlow.js'

// 行检查器「Buff 流转」区（resource-buff-editing 2026-12-10）。
//
// 只读 `result.buffWindowHistory`（ui-v2 构建旁路的全程窗口历史，原版 html 没有这份数据）：
//   · 本行来源窗口：`sourceRowIdx` = 本行（这一行的动作开的窗）；
//   · 本行续窗：静态条目被本行续窗（`rowHits` 里出现本行，来源在更早的行）—— 单独一段，不混进来源。
// 关闭原因枚举口径（审计 I7）：expire 自然到期 / refresh 同 id 覆盖 / off 规则撤销 /
// delete 普通清理（调用点不可区分时如实写「清理」，不猜）/ end_of_axis 轴结束仍开着。
// Buff 时间泳道仍在轴表旁边，这里不重复造时间轴。
const props = defineProps({ windows: { type: Array, default: () => [] }, rowIndex: Number, names: Map, title: String })
const flow = computed(() => selectBuffFlow(props.windows, props.rowIndex))
const total = computed(() => flow.value.own.length + flow.value.touched.length)
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const fmt = value => (value == null || !Number.isFinite(Number(value)) ? '—' : number.format(Number(value)))
function span(window) {
  const start = fmt(window.start)
  const end = window.end == null ? '常驻' : fmt(window.end)
  return `${start} → ${end} 秒`
}
function closed(window) {
  if (window.closedAt == null) return closeReasonLabel(window.closeReason)
  return `${closeReasonLabel(window.closeReason)} · ${fmt(window.closedAt)} 秒`
}
function source(window) {
  const who = window.sourceChr || '（不明）'
  const skill = window.sourceSkillName || window.sourceSkillId || window.sourceEvent || ''
  return skill ? `${who} · ${skill}` : who
}
</script>

<template>
  <section v-if="rowIndex != null" class="buff-flow" aria-label="Buff 流转（只读）" data-buff-flow>
    <h3>{{ title || 'Buff 流转' }} · {{ total }} 条</h3>
    <p class="bf-note">
      来源 = 打开这条窗口的那一拍（轴行号取自引擎账本）。关闭原因区分：到期 / 同 id 覆盖 / 规则撤销（off）/
      普通清理（delete）/ 轴结束仍开着；拿不到调用点来源时只写「清理」，不猜。
    </p>
    <h4 v-if="flow.own.length">本行来源窗口</h4>
    <ul v-if="flow.own.length" class="bf-list">
      <li v-for="window in flow.own" :key="window.sequence" :data-buff-id="window.id" :data-close-reason="window.closeReason">
        <b>{{ window.name || window.id }}</b>
        <span class="bf-span">{{ span(window) }}</span>
        <span class="bf-close">{{ closed(window) }}</span>
        <span class="bf-src">{{ source(window) }}</span>
      </li>
    </ul>
    <h4 v-if="flow.touched.length">本行续窗（来源在更早的行）</h4>
    <ul v-if="flow.touched.length" class="bf-list">
      <li v-for="window in flow.touched" :key="window.sequence" :data-buff-id="window.id" :data-close-reason="window.closeReason">
        <b>{{ window.name || window.id }}</b>
        <span class="bf-span">{{ span(window) }}</span>
        <span class="bf-close">{{ closed(window) }}</span>
        <span class="bf-src">{{ source(window) }}</span>
      </li>
    </ul>
    <p v-if="!total" class="bf-empty">本行既没有开窗，也没有续窗（Buff 时间泳道里仍可看到全轴窗口）。</p>
  </section>
</template>

<style scoped>
.buff-flow { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.buff-flow h3 { margin-block: 0 .3rem; font-size: .95rem; }
.buff-flow h4 { margin: .4rem 0 .15rem; font-size: .84rem; color: var(--muted); }
.bf-note { margin: 0 0 .4rem; font-size: .78rem; color: var(--muted); overflow-wrap: anywhere; }
.bf-list { margin: 0; padding-inline-start: 1.05rem; display: grid; gap: .2rem; font-size: .82rem; }
.bf-list li { display: flex; flex-wrap: wrap; gap: .2rem .55rem; align-items: baseline; }
.bf-span, .bf-close, .bf-src { color: var(--muted); }
.bf-close { font-weight: 600; color: var(--text); }
.bf-empty { margin: .3rem 0 0; font-size: .8rem; color: var(--muted); }
</style>