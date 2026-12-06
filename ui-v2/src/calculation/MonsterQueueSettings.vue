<script setup>
import { computed } from 'vue'
import MonsterQueueEntry from './MonsterQueueEntry.vue'
import MonsterQueueResult from './MonsterQueueResult.vue'
import { duplicateEntries } from './monsterQueue.js'

const props = defineProps({ drafts: Array, gate: Object, catalog: Object, view: Object })
// 纯展示层：所有变更以事件交回持有草稿 ref 的 CalculationSettings 同步合并，避免旧 props 竞态。
const emit = defineEmits(['replace', 'patch', 'add', 'remove', 'front', 'patch-gate', 'switch'])
const duplicates = computed(() => duplicateEntries(props.drafts, props.catalog))
const tierOptions = computed(() => props.catalog.axisInputs.find(field => field.key === 'targetTier')?.opts ?? [])
function sync(index, values) {
  emit('patch-gate', { cost: values.cost, ...(values.tier === undefined ? {} : { tier: values.tier }) })
}
</script>

<template>
  <fieldset class="queue-settings">
    <legend>多怪队列</legend>
    <p>队列第一只是初始目标。击杀后引擎自动推进到下一只活怪；轴上「切换目标」事件可手动转火，「锁定目标」事件按目标派发规则。</p>
    <MonsterQueueEntry v-for="(draft, index) in drafts" :key="index" :draft="draft" :catalog="catalog" :index="index"
      @update:draft="emit('replace', index, $event)"
      @patch="emit('patch', index, $event)" @remove="emit('remove', index)" @front="emit('front', index)" @sync="sync(index, $event)" />
    <p v-if="duplicates.length" class="queue-warning" role="alert">第 {{ duplicates.map(i => i + 1).join('、') }} 只与前面的目标同名/同 id：转火按名称识别会 fail-closed，请给自建目标改个不同的名字。</p>
    <button type="button" @click="emit('add')">添加目标</button>
    <fieldset class="queue-gate">
      <legend>计算口径（全轴共用）</legend>
      <p>Cost 与阶级的计算读轴级输入（原版口径，整条轴共用）；上面每只的 Cost／危险等级是登记信息，点「同步计算口径」可把它写到这里。</p>
      <label>Cost 计算口径
        <select :value="gate.cost" aria-label="Cost 计算口径" @change="emit('patch-gate', { cost: $event.target.value })">
          <option v-for="cost in [1, 3, 4]" :key="cost" :value="cost">{{ cost }}C</option>
        </select>
      </label>
      <label>阶级计算口径
        <select :value="gate.tier" aria-label="阶级计算口径" @change="emit('patch-gate', { tier: $event.target.value })">
          <option v-for="option in tierOptions" :key="option.v" :value="option.v">{{ option.label }}</option>
        </select>
      </label>
      <label>溢出模式
        <select :value="gate.mode" aria-label="溢出模式" @change="emit('patch-gate', { mode: $event.target.value })">
          <option :value="0">状态1 · 只转余量（默认）</option>
          <option :value="1">状态2 · 转临死那一击全额</option>
        </select>
      </label>
      <p>状态1：上一只吃剩的余量转给下一只，总扣血 = 这一击的量；状态2：下一只吃临死那一击的全额，两本账合计会多出「全额 − 余量」。没有下一只活怪时余量丢弃。</p>
    </fieldset>
    <MonsterQueueResult v-if="view" :view="view" @switch="emit('switch', $event)" />
  </fieldset>
</template>

<style scoped>
.queue-settings { min-width: 0; margin: .6rem 0; border: 1px solid var(--line); }
.queue-gate { min-width: 0; margin: .5rem 0; border: 1px dashed var(--line); }
.queue-warning { color: var(--danger); }
</style>