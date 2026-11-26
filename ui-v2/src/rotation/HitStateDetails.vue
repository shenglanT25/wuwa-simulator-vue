<script setup>
defineProps({ hit: Object, showShaoguang: { type: Boolean, default: true } })
</script>

<template>
  <section class="hit-state" aria-label="资源和目标状态（只读）">
    <template v-if="showShaoguang && (hit.shg?.length || hit.shgSpend)">
      <h4>韶光账本（只读）</h4>
      <p v-if="hit.shgSpend">
        {{ hit.shgSpend.manual ? '手填后' : '消耗前' }} {{ hit.shgSpend.pool + hit.shgSpend.use }} 层，
        用于倍率并消耗 {{ hit.shgSpend.use }} 层，扣除后 {{ hit.shgSpend.pool }} 层。
      </p>
      <ul v-if="hit.shg?.length">
        <li v-for="(gain, index) in hit.shg" :key="index">
          {{ gain.elem }}{{ gain.kind === 'coop' ? '协同' : '属性命中' }}{{ gain.win ? ' · 驭时窗口' : '' }}，
          {{ gain.pool - gain.add }} → {{ gain.pool }} 层（+{{ gain.add }}）
        </li>
      </ul>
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
      <li v-for="(state, name) in hit.targetState" :key="name">{{ name }} · {{ state.stacks }} 层 · 截止 {{ state.until }} 秒</li>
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
