<script setup>
import { computed } from 'vue'
import { formatSeconds } from './skillSegments.js'

const props = defineProps({ hit: Object, showShaoguang: { type: Boolean, default: true }, explicitMissing: Boolean })
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const fmt = value => number.format(value)
const signed = value => `${value > 0 ? '+' : ''}${fmt(value)}`
const harmonize = computed(() => Number.isFinite(props.hit?.hg?.v) ? props.hit.hg : null)
</script>

<template>
  <section class="hit-state" aria-label="资源和目标状态（只读）">
    <template v-if="showShaoguang && (hit.shg?.length || hit.shgSpend)">
      <h4>韶光账本（只读）</h4>
      <p v-if="hit.shgSpend">
        {{ hit.shgSpend.manual ? '手填后' : '消耗前' }} {{ fmt(hit.shgSpend.pool + hit.shgSpend.use) }} 层，
        用于倍率并消耗 {{ fmt(hit.shgSpend.use) }} 层，扣除后 {{ fmt(hit.shgSpend.pool) }} 层。
      </p>
      <ul v-if="hit.shg?.length">
        <li v-for="(gain, index) in hit.shg" :key="index">
          {{ gain.elem }}{{ gain.kind === 'coop' ? '协同' : '属性命中' }}{{ gain.win ? ' · 驭时窗口' : '' }}，
          {{ fmt(gain.pool - gain.add) }} → {{ fmt(gain.pool) }} 层（{{ signed(gain.add) }}）
        </li>
      </ul>
    </template>
    <template v-if="harmonize">
      <h4>偏谐值槽（只读）</h4>
      <p>{{ fmt(harmonize.before) }} → {{ fmt(harmonize.v) }} / {{ fmt(harmonize.max) }}（{{ signed(harmonize.v - harmonize.before) }}）<template v-if="harmonize.blocked"> · 本击未累积</template><template v-if="harmonize.exec"> · 处决 {{ fmt(harmonize.exec) }}</template></p>
    </template>
    <template v-if="hit.blaze">
      <h4>焰光（只读）</h4>
      <p>
        释放前 {{ fmt(hit.blaze.opening) }} 点 → 动作后 {{ fmt(hit.blaze.remaining) }} 点<template v-if="hit.blaze.spent != null">，本击实际扣除 {{ fmt(hit.blaze.spent) }} 点</template><template v-if="hit.blaze.actionGain">，动作获得 {{ signed(hit.blaze.actionGain) }} 点</template><template v-if="hit.blaze.refill">，六链回补 {{ signed(hit.blaze.refill) }} 点</template><template v-if="hit.blaze.conversions?.length">，本击效应转化 {{ signed(hit.blaze.conversions.reduce((total, item) => total + item.gained, 0)) }} 点</template>。
      </p>
    </template>
    <template v-if="explicitMissing">
      <h4>资源增减</h4>
      <p>引擎未记录本笔的资源增减。</p>
    </template>
    <template v-if="Object.keys(hit.stateSnap ?? {}).length">
      <h4>命中状态快照（只读）</h4>
      <ul><li v-for="(value, name) in hit.stateSnap" :key="name">{{ name }} · {{ value }}</li></ul>
    </template>
    <template v-if="Number.isFinite(hit.zf?.embers)">
      <h4>赞妮机制快照（只读）</h4>
      <p>烈阳余烬 {{ hit.zf.embers }} 层 · 本事件结算后账本值</p>
    </template>
    <h4>目标状态快照（只读）</h4>
    <ul v-if="Object.keys(hit.targetState ?? {}).length">
      <li v-for="(state, name) in hit.targetState" :key="name">{{ name }} · {{ state.stacks }} 层 · 截止 {{ formatSeconds(state.until) }} 秒</li>
    </ul>
    <p v-else>{{ hit.targetState ? '这份快照没有目标状态条目。' : '引擎未记录本次命中的目标状态快照。' }}</p>
  </section>
</template>

<style scoped>
.hit-state { font-size: .88rem; }
h4 { margin: .55rem 0 .2rem; }
p, ul { margin: 0; }
ul { padding-inline-start: 1.3rem; }
</style>