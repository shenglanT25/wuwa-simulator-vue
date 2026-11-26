<script setup>
defineProps({ trace: Object })
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 })
const fmt = value => number.format(value)
const delta = value => `${value > 0 ? '+' : ''}${fmt(value)}`
</script>

<template>
  <section class="blaze-ledger" aria-label="焰光结算（只读）">
    <h3>焰光结算 <small>只读</small></h3>
    <p>动作开始 {{ fmt(trace.opening) }} 点<span v-if="trace.afterManual != null">，手动前置后 {{ fmt(trace.afterManual) }} 点</span>。</p>
    <p v-if="trace.beforeEffects !== (trace.afterManual ?? trace.opening)">本次附加效应前 {{ fmt(trace.beforeEffects) }} 点。</p>
    <p v-for="(source, index) in trace.conversions" :key="index">
      本击转化 {{ fmt(source.layers) }} 层{{ source.effect }}，焰光入账 {{ delta(source.gained) }} 点。
    </p>
    <dl>
      <div><dt>扣除前</dt><dd>{{ fmt(trace.before) }} 点</dd></div>
      <div><dt>实际扣除</dt><dd>{{ fmt(trace.before - trace.after) }} 点</dd></div>
      <div><dt>扣除后</dt><dd>{{ fmt(trace.after) }} 点</dd></div>
      <div v-if="trace.afterRules !== trace.after"><dt>回补后</dt><dd>{{ fmt(trace.afterRules) }} 点（{{ delta(trace.afterRules - trace.after) }}）</dd></div>
      <div><dt>资源列贡献 · {{ fmt(trace.resourcePoints) }} 点</dt><dd>{{ delta(trace.resourceMult) }} 个倍率百分点</dd></div>
      <div><dt>{{ trace.requestedSpend == null ? '自动判定' : '指定消耗' }}贡献</dt><dd>{{ delta(trace.spendMult) }} 个倍率百分点</dd></div>
    </dl>
    <p v-if="trace.overriddenSpendMult">手填倍率覆盖了消耗加算（原加算 {{ delta(trace.overriddenSpendMult) }} 个百分点），焰光已实际扣除。</p>
  </section>
</template>

<style scoped>
.blaze-ledger { margin-block: .65rem; padding: .65rem .75rem; border: 1px solid var(--line); }
h3 { margin: 0 0 .4rem; font-size: .95rem; }
small, dt { color: var(--muted); font-size: .8rem; }
p { margin: .25rem 0; }
dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .4rem .65rem; margin: .45rem 0 0; }
dd { margin: 0; font-variant-numeric: tabular-nums; }
</style>
