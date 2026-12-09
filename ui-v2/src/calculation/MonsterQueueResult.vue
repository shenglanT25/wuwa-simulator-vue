<script setup>
import { entryLabel } from './monsterQueue.js'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ view: Object })
const emit = defineEmits(['switch'])
const hp = value => value == null ? '不限' : Math.round(value * 100) / 100
const missReasons = { single: '单怪队列，没有可切的目标', unknown: '目标不在队列', same: '就是当前目标', dead: '目标已击败' }
const label = (entry, index) => entryLabel(entry, index)
</script>

<template>
  <fieldset class="queue-result">
    <legend>本场队列结果（引擎旁路账，只读）</legend>
    <ul class="queue-state">
      <li v-for="(entry, index) in view.queue" :key="index" :class="{ current: index === view.idx, dead: entry.dead }">
        <span>#{{ index + 1 }} {{ label(entry, index) }} · {{ hp(entry.hpCur) }} / {{ hp(entry.hpMax) }} HP
          · {{ entry.dead ? `已击败${entry.deadAt == null ? '' : ` @${entry.deadAt}s`}` : '存活' }}<template v-if="index === view.idx"> · 当前目标</template></span>
        <button type="button" :disabled="entry.dead || index === view.idx"
          @click="emit('switch', label(entry, index))">转火到此</button>
      </li>
    </ul>
    <p>扣血合计：直伤 {{ formatDamage(view.book.hit) }} · 效应 {{ formatDamage(view.book.eff) }}（溢出模式 {{ view.mode === 1 ? '状态2 · 转临死一击全额' : '状态1 · 只转余量' }}）</p>
    <p v-if="view.switches.length">转火 {{ view.switches.length }} 次：
      <span v-for="(record, index) in view.switches" :key="index" class="queue-record">#{{ record.from + 1 }} → #{{ record.to + 1 }} @{{ record.t }}s{{ record.via === 'event' ? '（轴事件）' : '（击杀推进）' }}</span>
    </p>
    <p v-if="view.overs.length">溢出 {{ view.overs.length }} 笔：
      <span v-for="(record, index) in view.overs" :key="index" class="queue-record">@{{ record.t }}s {{ record.src === 'eff' ? '效应' : '直伤' }} #{{ record.from + 1 }} → #{{ record.to + 1 }} 转移 {{ formatDamage(record.dmg) }}（{{ record.mode === 1 ? '全额' : '余量' }}）</span>
    </p>
    <p v-if="view.kills.length">击败 {{ view.kills.length }} 只：
      <span v-for="(record, index) in view.kills" :key="index" class="queue-record">{{ record.name || record.monId }} @{{ record.t }}s（{{ record.src === 'eff' ? '效应' : '直伤' }}）</span>
    </p>
    <p v-if="view.clears.length">转火清层 {{ view.clears.length }} 次：
      <span v-for="(record, index) in view.clears" :key="index" class="queue-record">@{{ record.t }}s 清 {{ record.stacks }} 条目标状态{{ record.hgFrom ? ` · 偏谐槽 ${hp(record.hgFrom)}` : '' }}</span>
    </p>
    <p v-if="view.misses.length" class="queue-miss">未生效的切换 {{ view.misses.length }} 次：
      <span v-for="(record, index) in view.misses" :key="index" class="queue-record">@{{ record.t }}s 「{{ record.want }}」· {{ missReasons[record.reason] ?? record.reason }}</span>
    </p>
    <p class="queue-note">「转火到此」会在轴末追加一条「切换目标」事件；击杀自动转火与溢出转移由引擎按队列顺序结算，读数不改计算。</p>
  </fieldset>
</template>

<style scoped>
.queue-result { min-width: 0; margin: .6rem 0; border: 1px solid var(--line); }
.queue-state { list-style: none; margin: .3rem 0; padding: 0; display: grid; gap: .3rem; }
.queue-state li { display: flex; align-items: center; justify-content: space-between; gap: .4rem; flex-wrap: wrap; font-size: .82rem; }
.queue-state li.current { color: var(--accent); }
.queue-state li.dead span { text-decoration: line-through; opacity: .75; }
.queue-state button { font-size: .76rem; }
.queue-record { display: inline-block; margin-inline-end: .5rem; }
.queue-miss { color: var(--danger); }
.queue-note { color: var(--muted); }
</style>