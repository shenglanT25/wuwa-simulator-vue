<script setup>
import { computed } from 'vue'
import { formatSeconds, segmentRows } from './skillSegments.js'

// 只读技能段表（阶段 1）：输出轴行检查器里展示「本技能 N 段 · 前摇 / 判定 / 后摇 / 取消窗」。
// 数据侧没有 segments 时整块不渲染；`pending-video` 只展示段号/倍率，时间列显式「待校准」。
const props = defineProps({ skill: Object })
const view = computed(() => segmentRows(props.skill))
</script>

<template>
  <section v-if="view" class="skill-segments" aria-label="技能段（只读）">
    <h3>技能段 · {{ view.rows.length }} 段<template v-if="view.rows.some(row => row.coop)"> · 含协同段</template></h3>
    <p v-if="!view.calibrated" class="seg-pending" data-seg-pending>
      帧位待视频校准（60fps 整数帧未录入）—— 只展示段数与倍率分区，不参与任何计算。
    </p>
    <ol class="seg-list">
      <li v-for="(row, index) in view.rows" :key="row.id" :data-seg-id="row.id">
        <div class="seg-title">
          <b>{{ index + 1 }}</b>
          <span>{{ row.name }}</span>
          <span v-if="row.mult != null" class="seg-mult">倍率 {{ row.mult }}%</span>
          <span v-if="row.coop" class="seg-coop">协同</span>
        </div>
        <dl v-if="view.calibrated" class="seg-times">
          <div><dt>前摇</dt><dd>{{ formatSeconds(row.windup) }}s</dd></div>
          <div><dt>判定</dt><dd>{{ formatSeconds(row.damageAt) }}s</dd></div>
          <div><dt>后摇</dt><dd>{{ formatSeconds(row.recovery) }}s</dd></div>
          <div><dt>取消窗</dt><dd>{{ formatSeconds(row.cancelFrom) }}–{{ formatSeconds(row.cancelTo) }}s</dd></div>
        </dl>
        <p v-else class="seg-uncalibrated">前摇 / 判定 / 后摇 / 取消窗：待校准</p>
      </li>
    </ol>
    <p v-if="view.source" class="seg-source">来源：{{ view.source }}</p>
  </section>
</template>

<style scoped>
.skill-segments { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.skill-segments h3 { margin-block: 0 .35rem; font-size: .95rem; }
.seg-pending { margin-block: 0 .4rem; padding: .3rem .45rem; font-size: .8rem; color: var(--text);
  border-inline-start: 3px solid var(--accent); background: var(--background); }
.seg-list { margin: 0; padding-inline-start: 1.1rem; display: grid; gap: .3rem; }
.seg-list li { padding-block: .15rem; }
.seg-title { display: flex; flex-wrap: wrap; gap: .2rem .55rem; align-items: baseline; font-size: .86rem; }
.seg-mult { color: var(--muted); }
.seg-coop { padding-inline: .3rem; border: 1px solid var(--line); border-radius: .25rem; font-size: .75rem; }
.seg-times { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .15rem .5rem; margin: .2rem 0 0; font-size: .8rem; }
.seg-times div { display: grid; }
.seg-times dt { color: var(--muted); font-size: .74rem; }
.seg-times dd { margin: 0; }
.seg-uncalibrated { margin: .15rem 0 0; font-size: .78rem; color: var(--muted); }
.seg-source { margin: .4rem 0 0; font-size: .74rem; color: var(--muted); overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .seg-times { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>