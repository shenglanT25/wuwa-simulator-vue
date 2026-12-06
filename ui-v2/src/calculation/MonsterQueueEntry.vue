<script setup>
import { computed } from 'vue'
import { selectEntry } from './monsterQueue.js'
import { highTier, targetFieldSpecs } from './targetSettings.js'
import { groupMonsters, pinyinInitial } from '../team/nameSort.js'

const props = defineProps({ draft: Object, catalog: Object, index: Number })
const emit = defineEmits(['update:draft', 'patch', 'remove', 'front', 'sync'])
const selected = computed(() => props.catalog.monsters.find(monster => monster.monId === props.draft.source))
const monsterGroups = computed(() => groupMonsters(props.catalog.monsters))
// 字段级编辑只交增量，由持有草稿 ref 的顶层合并，避免同 tick 连改两字段时旧 props 互相覆盖。
function patch(values) {
  emit('patch', values)
}
</script>

<template>
  <fieldset class="queue-entry">
    <legend>第 {{ index + 1 }} 只<template v-if="index === 0"> · 初始目标</template></legend>
    <div class="queue-entry-actions">
      <button v-if="index > 0" type="button" @click="emit('front')">设为首目标</button>
      <button type="button" @click="emit('sync', { cost: draft.cost, tier: draft.tier ? highTier(draft.tier) : undefined })">同步计算口径</button>
      <button type="button" class="queue-remove" @click="emit('remove')">删除</button>
    </div>
    <label>目标来源
      <select :value="draft.source" @change="emit('update:draft', selectEntry($event.target.value, catalog))">
        <option value="">默认怪（原单目标口径）</option>
        <option value="custom">自建目标</option>
        <option v-if="draft.source && draft.source !== 'custom' && !selected" :value="draft.source">{{ draft.name || draft.source }}（不在当前怪物表）</option>
        <optgroup v-for="group in monsterGroups" :key="group.label" :label="group.label">
          <option v-for="monster in group.items" :key="monster.monId" :value="monster.monId">
            {{ pinyinInitial(monster.name) }} · {{ monster.name }} · {{ monster.cost ? `${monster.cost}C` : 'Cost 未知' }} · {{ monster.tier || '危险等级未知' }}
          </option>
        </optgroup>
      </select>
    </label>
    <label v-if="draft.source === 'custom'">目标名称（必填）
      <input type="text" :value="draft.name" required @input="patch({ name: $event.target.value })">
    </label>
    <label>Cost（登记）
      <select :value="draft.cost" @change="patch({ cost: $event.target.value })">
        <option v-for="cost in [1, 3, 4]" :key="cost" :value="cost">{{ cost }}C</option>
      </select>
    </label>
    <label>危险等级（登记）
      <select :value="draft.tier" @change="patch({ tier: $event.target.value })">
        <option value="">未指定</option>
        <option v-for="tier in catalog.monsterTiers" :key="tier">{{ tier }}</option>
      </select>
    </label>
    <label>血量（留空不限制）
      <input type="number" min="1" step="any" :value="draft.hp" placeholder="不限制" @input="patch({ hp: $event.target.value })">
    </label>
    <p v-if="selected">资料血量{{ selected.level == null ? '' : `（Lv${selected.level}）` }}：{{ selected.referenceHp ?? '未知' }}。
      <button v-if="selected.referenceHp != null && Number(draft.level) === selected.level" type="button" @click="patch({ hp: selected.referenceHp })">填入资料血量</button>
    </p>
    <label v-for="{ key, label, min, max, step } in targetFieldSpecs" :key="key">{{ label }}
      <input type="number" :min="min" :max="max" :step="step" :value="draft[key]" :placeholder="`沿用默认：${catalog.targetDefaults[key]}`"
        @input="patch({ [key]: $event.target.value })">
    </label>
    <label v-for="element in Object.keys(catalog.targetDefaults.resist)" :key="element">{{ element }}抗性（%）
      <input type="number" min="-100" max="200" step="any" :value="draft.resist[element] ?? ''" :placeholder="`沿用默认：${catalog.targetDefaults.resist[element]}%`"
        @input="patch({ resist: { ...draft.resist, [element]: $event.target.value } })">
    </label>
  </fieldset>
</template>

<style scoped>
.queue-entry { min-width: 0; margin: .5rem 0; border: 1px solid var(--line); }
.queue-entry legend { font-size: .85rem; font-weight: 650; }
.queue-entry-actions { display: flex; gap: .35rem; flex-wrap: wrap; margin-block: .3rem; }
.queue-entry-actions button { font-size: .78rem; }
.queue-remove { color: var(--danger); }
</style>