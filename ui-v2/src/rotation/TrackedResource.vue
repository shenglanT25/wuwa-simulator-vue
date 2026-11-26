<script setup>
const props = defineProps({ rule: Object, record: Object, overrides: Object })
const emit = defineEmits(['change'])
function change(key, value) {
  emit('change', { ...props.overrides, [key]: value })
}
</script>

<template>
  <section class="tracked-resource">
    <h4>{{ rule.label }} · 排轴资源试算</h4>
    <div v-for="[key, label, fallback] in [['before', '释放前资源', record?.before ?? rule.minimum], ['spend', '释放后消耗', rule.consumption]]" :key="key">
      <label>{{ label }}
        <select :value="overrides?.[key] == null ? 'auto' : 'manual'" @change="change(key, $event.target.value === 'auto' ? null : fallback)">
          <option value="auto">自动</option><option value="manual">手动</option>
        </select>
      </label>
      <input v-if="overrides?.[key] != null" :aria-label="label + '手填点数'" type="number" min="0" :max="rule.cap" step="1" :value="overrides[key]" @input="change(key, $event.target.value === '' ? '' : Number($event.target.value))">
    </div>
    <p v-if="rule.minimum">旋音要求超过 50 点，整数试算自动补至 {{ rule.minimum }} 点，自动扣 {{ rule.consumption }} 点。</p>
    <template v-if="record">
      <p>上次结算：继承 {{ record.opening }} 点 → {{ record.manualBefore == null ? '自动补足' : '手填调整' }} {{ record.adjustment }} 点 → 释放前 {{ record.before }} 点。</p>
      <p>请求消耗 {{ record.requested }} 点，实际扣 {{ record.spent }} 点，剩余 {{ record.after }} 点。</p>
      <p v-if="!record.sufficient">资源低于技能门槛，当前伤害仍按选定技能结算。</p>
    </template>
    <p v-if="record?.gain != null">已确认生成 {{ record.gain }} 点，实际入账 {{ record.gained }} 点。</p>
    <p v-if="record?.unknownGain">本技能的常规回复量缺少明确数值，本次未计入生成量。</p>
    <p>资源试算采用独立账本，原版按所选技能计算伤害。</p>
  </section>
</template>
<style scoped>
.tracked-resource { margin-block: .5rem; border: 1px solid var(--line); padding: .6rem; }
h4, p { margin: .3rem 0; }
label { display: inline-flex; align-items: center; gap: .5rem; margin: .25rem; }
input { width: 6rem; }
</style>
