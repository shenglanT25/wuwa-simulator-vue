<script setup>
defineProps({ trace: Object, canSpend: Boolean })
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 })
const fmt = value => number.format(value)
const delta = value => `${value > 0 ? '+' : ''}${fmt(value)}`
</script>

<template>
  <section class="blaze-ledger" aria-label="焰光结算（只读）">
    <h3>焰光结算 <small>只读</small></h3>
    <p>继承 {{ fmt(trace.opening) }} 点<span v-if="trace.afterManual != null && trace.afterManual !== trace.opening">，旧版前置后 {{ fmt(trace.afterManual) }} 点</span>。</p>
    <p v-if="trace.manualBefore != null">手填 {{ fmt(trace.manualBefore) }} 点，池内实际设为 {{ fmt(trace.appliedBefore) }} 点。</p>
    <p>附加效应前 {{ fmt(trace.beforeEffects) }} 点。</p>
    <p v-for="(source, index) in trace.conversions" :key="index">
      本击转化 {{ fmt(source.layers) }} 层{{ source.effect }}，焰光入账 {{ delta(source.gained) }} 点。
    </p>
    <dl>
      <template v-if="canSpend">
        <div><dt>扣除前</dt><dd>{{ fmt(trace.before) }} 点</dd></div>
        <div><dt>实际扣除</dt><dd>{{ fmt(trace.spent) }} 点<span v-if="trace.requestedSpend != null">／手填 {{ fmt(trace.requestedSpend) }}</span></dd></div>
        <div><dt>扣除后</dt><dd>{{ fmt(trace.after) }} 点</dd></div>
      </template>
      <div v-if="trace.actionGain"><dt>动作获得</dt><dd>{{ delta(trace.actionGain) }} 点</dd></div>
      <div v-if="trace.refill"><dt>六链回补</dt><dd>{{ delta(trace.refill) }} 点</dd></div>
      <div><dt>动作后余额</dt><dd>{{ fmt(trace.remaining) }} 点</dd></div>
      <template v-if="trace.resourcePoints != null">
        <div><dt>资源列贡献 · {{ fmt(trace.resourcePoints) }} 点</dt><dd>{{ delta(trace.resourceMult) }} 个倍率百分点</dd></div>
        <div><dt>实际消耗贡献</dt><dd>{{ delta(trace.spendMult) }} 个倍率百分点</dd></div>
      </template>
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
