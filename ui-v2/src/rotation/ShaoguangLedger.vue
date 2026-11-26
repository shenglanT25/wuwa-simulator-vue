<script setup>
defineProps({ ledger: Object, names: Map })
const emit = defineEmits(['jump'])
const time = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 })
</script>

<template>
  <section class="shaoguang-ledger" aria-label="韶光结算（只读）">
    <h3>韶光结算 <small>只读 · {{ ledger.manual ? '手填' : '自动' }}</small></h3>
    <p v-if="ledger.manual">手填覆盖前累计 {{ ledger.accumulated }} 层。</p>
    <dl>
      <div><dt>扣除前</dt><dd>{{ ledger.before }} 层</dd></div>
      <div><dt>计入倍率</dt><dd>{{ ledger.used }} 层</dd></div>
      <div><dt>实际扣除</dt><dd>{{ ledger.spent }} 层</dd></div>
      <div><dt>扣除后</dt><dd>{{ ledger.after }} 层</dd></div>
    </dl>
    <p v-if="ledger.gainedAfter.length">
      本击随后获得 +{{ ledger.gainedAfter.reduce((sum, gain) => sum + gain.add, 0) }} 层，
      余 {{ ledger.gainedAfter.at(-1).pool }} 层。
    </p>
    <p v-else>引擎未记录本击随后获得韶光。</p>
    <details v-if="ledger.sources.length">
      <summary>{{ ledger.manual ? '覆盖前累计来源' : '扣除前韶光来源' }}（{{ ledger.sources.length }} 笔）</summary>
      <ol>
        <li v-for="(source, index) in ledger.sources" :key="index">
          <span>{{ time.format(source.t) }} 秒 · {{ names.get(source.chr) ?? source.chr }} · {{ source.name || source.skill }}</span>
          <span>{{ source.elem }}{{ source.kind === 'coop' ? '协同' : '属性命中' }}{{ source.win ? ' · 驭时窗口' : '' }} · +{{ source.add }} 层 · 余 {{ source.pool }} 层</span>
          <button v-if="source.rowIndex !== null" type="button" @click="emit('jump', source.rowIndex, source.hitIndex)">
            定位第 {{ source.rowIndex + 1 }} 步
          </button>
          <span v-else>引擎未关联轴行</span>
        </li>
      </ol>
    </details>
    <p v-else>本轮暂无已记录的累计来源。</p>
  </section>
</template>

<style scoped>
.shaoguang-ledger { margin-block: .65rem; padding: .65rem .75rem; border: 1px solid var(--line); }
h3 { margin: 0 0 .35rem; font-size: 1rem; }
small, li span:not(:first-child) { color: var(--muted); }
p, summary, li { font-size: .85rem; }
p { margin: .25rem 0; }
dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .65rem; margin: .45rem 0; }
dt { font-size: .8rem; color: var(--muted); }
dd { margin: 0; font-variant-numeric: tabular-nums; }
summary { cursor: pointer; }
ol { padding-inline-start: 1.4rem; margin: .4rem 0 0; }
li + li { margin-block-start: .45rem; }
li span { display: block; }
li button { margin-top: .15rem; }
</style>
