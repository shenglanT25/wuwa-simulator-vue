<script setup>
import { computed } from 'vue'
import { formatTime } from './axisAnalysis.js'
import { buffConditionLabel, buffContributionText } from '../rotation/buffEvidenceText.js'

const props = defineProps({ item: Object, unlinked: Array, zoneLabels: Object })
const emit = defineEmits(['select'])
const time = value => Number.isFinite(value) ? `${formatTime(value)} 秒` : '未记录'
const window = computed(() => props.item.window)
</script>

<template>
  <dl class="analysis-detail-fields">
    <div><dt>窗口状态</dt><dd>{{ item.label }}</dd></div>
    <div><dt>窗口开始</dt><dd>{{ time(item.start) }}<template v-if="item.start !== null && window.windowConfirmed !== true">（待确认）</template></dd></div>
    <div><dt>声明结束</dt><dd>{{ time(item.declaredEnd) }}</dd></div>
    <div><dt>实际结束</dt><dd>{{ item.stillOpen ? '轴末仍开' : time(item.actualEnd) }}</dd></div>
    <div><dt>触发时刻</dt><dd>{{ time(item.triggerAt) }}</dd></div>
    <div><dt>触发来源</dt><dd><template v-if="item.sourceName">{{ item.actorName }} · {{ item.sourceName }}</template><template v-else>未记录或待确认</template></dd></div>
    <div v-if="window.refreshCount != null"><dt>刷新 / 覆盖</dt><dd>{{ window.refreshCount }} / {{ window.overwriteCount ?? '—' }}</dd></div>
    <div v-if="window.consumedHits"><dt>实例实际读取记录</dt><dd>{{ window.consumedHits.length }} 条</dd></div>
  </dl>
  <button v-if="item.sourceRow" type="button" @click="emit('select', item.sourceRow)">查看来源第 {{ item.sourceRow.rowIndex + 1 }} 步</button>
  <ul v-if="window.conditions?.length" class="analysis-detail-list">
    <li v-for="(condition, index) in window.conditions" :key="index">{{ buffConditionLabel(condition.name) }} · {{ time(condition.at) }} 至 {{ time(condition.until) }}</li>
  </ul>
  <details v-if="item.reads.length" open>
    <summary>本实例关联命中 · {{ item.reads.length }} 条</summary>
    <ul class="analysis-detail-list analysis-read-list">
      <li v-for="read in item.reads" :key="read.record.key">
        <button type="button" class="analysis-text-button" @click="emit('select', read.record)">{{ time(read.record.t) }} · {{ read.record.actorName }} · {{ read.record.name }}</button>
        <span>{{ buffContributionText(read.contribution, zoneLabels) }}</span>
      </li>
    </ul>
  </details>
  <details v-if="window.consumedHits?.length">
    <summary>查看实例读取账本</summary>
    <ul class="analysis-detail-list analysis-read-list">
      <li v-for="(read, index) in window.consumedHits" :key="index">{{ time(read.t) }} · {{ buffContributionText(read, zoneLabels) }}</li>
    </ul>
  </details>
  <details v-if="unlinked?.length">
    <summary>同 Buff 读取，窗口归属未确认 · {{ unlinked.length }} 条</summary>
    <ul class="analysis-detail-list analysis-read-list">
      <li v-for="read in unlinked" :key="read.record.key"><button type="button" class="analysis-text-button" @click="emit('select', read.record)">{{ time(read.record.t) }} · {{ read.record.name }}</button></li>
    </ul>
  </details>
</template>
