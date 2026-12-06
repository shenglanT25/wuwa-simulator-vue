<script setup>
const badges = [
  ['手改', '显式修改了倍率、次数、前置或条件等行设置。'],
  ['资源', '填写了资源、消耗或角色专属字段。'],
  ['关Buff', '关闭了本行 Buff、效应或辅助效果。'],
  ['派生', '本行存在引擎已归属的自动派生伤害。'],
]
</script>

<template>
  <details class="badge-legend">
    <summary>徽标说明</summary>
    <dl>
      <div v-for="[label, description] in badges" :key="label">
        <dt><span class="row-badge" :data-badge="label">{{ label }}</span></dt>
        <dd>{{ description }}</dd>
      </div>
    </dl>
  </details>
</template>
