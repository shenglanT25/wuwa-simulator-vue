<script setup>
defineProps({ applications: Array })
const damage = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <section class="spectro-applications" aria-label="本行光噪（只读）">
    <h3>本行光噪 <small>只读</small></h3>
    <ul>
      <li v-for="(event, index) in applications" :key="index">
        <p>{{ event.effect }}附加 {{ event.afterApply - event.before }} 层（{{ event.before }} → {{ event.afterApply }} 层）</p>
        <template v-if="event.conversion">
          <p>即时结算 {{ event.conversion.layers }} 层，造成 {{ damage.format(event.conversion.damage) }} 效应伤害。转化后目标剩 {{ event.conversion.afterClear }} 层。</p>
          <p v-if="event.conversion.zani">
            赞妮烈阳余烬 {{ event.conversion.zani.emberBefore }} → {{ event.conversion.zani.ember }} 层，焰光入账 +{{ event.conversion.zani.blazeGained }} 点。
          </p>
        </template>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.spectro-applications { margin-block: .65rem; padding: .65rem .75rem; border: 1px solid var(--line); }
h3 { margin: 0 0 .35rem; font-size: .95rem; }
small { color: var(--muted); font-size: .8rem; }
ul { margin: 0; padding-inline-start: 1.25rem; }
p { margin: .15rem 0; }
</style>
