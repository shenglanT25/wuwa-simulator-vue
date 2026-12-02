<script setup>
import { computed } from 'vue'
import { highTier, selectTarget } from './targetSettings.js'

const props = defineProps({ draft: Object, catalog: Object })
const emit = defineEmits(['update:draft'])
const selected = computed(() => props.catalog.monsters.find(monster => monster.monId === props.draft.source))
const fields = [
  { key: 'level', label: '等级', min: 1, max: 200, step: 1 },
  { key: 'defense', label: '基础防御（Lv100）', min: 1, step: 'any' },
  { key: 'defenseUp', label: '防御提升（%）', min: -100, max: 500, step: 'any' },
  { key: 'dmgReduction', label: '免伤（%）', min: 0, max: 100, step: 'any' },
]

function patch(values) {
  emit('update:draft', { ...props.draft, ...values })
}
function changeTier(tier) {
  patch({ tier, tierGate: tier ? highTier(tier) : props.draft.tierGate })
}
</script>

<template>
  <fieldset class="target-settings">
    <legend>单目标</legend>
    <label>目标来源
      <select :value="draft.source" @change="emit('update:draft', selectTarget($event.target.value, catalog))">
        <option value="">原单目标口径</option>
        <option value="custom">自建目标</option>
        <option v-if="draft.source && draft.source !== 'custom' && !selected" :value="draft.source">{{ draft.name || draft.source }}（不在当前怪物表）</option>
        <optgroup label="怪物资料（非官方）">
          <option v-for="monster in catalog.monsters" :key="monster.monId" :value="monster.monId">
            {{ monster.name }} · {{ monster.cost ? `${monster.cost}C` : 'Cost 未知' }} · {{ monster.tier || '危险等级未知' }}
          </option>
        </optgroup>
      </select>
    </label>
    <label v-if="draft.source === 'custom'">目标名称
      <input type="text" :value="draft.name" @input="patch({ name: $event.target.value })">
    </label>
    <label>Cost
      <select :value="draft.cost" @change="patch({ cost: $event.target.value })">
        <option v-for="cost in [1, 3, 4]" :key="cost" :value="cost">{{ cost }}C</option>
      </select>
    </label>
    <label>危险等级
      <select :value="draft.tier" @change="changeTier($event.target.value)">
        <option value="">未指定</option>
        <option v-for="tier in catalog.monsterTiers" :key="tier">{{ tier }}</option>
      </select>
    </label>
    <label v-if="!draft.tier || Number(draft.tierGate) !== highTier(draft.tier)">危险等级计算口径（沿用方案设置）
      <select :value="draft.tierGate" @change="patch({ tierGate: $event.target.value })">
        <option v-for="option in catalog.axisInputs.find(field => field.key === 'targetTier').opts" :key="option.v" :value="option.v">{{ option.label }}</option>
      </select>
    </label>
    <label>血量（留空不限制）
      <input type="number" min="1" step="any" :value="draft.hp" placeholder="不限制" @input="patch({ hp: $event.target.value })">
    </label>
    <p v-if="selected">资料血量{{ selected.level == null ? '' : `（Lv${selected.level}）` }}：{{ selected.referenceHp ?? '未知' }}。
      <button v-if="selected.referenceHp != null && Number(draft.level) === selected.level" type="button" @click="patch({ hp: selected.referenceHp })">填入资料血量</button>
    </p>
    <p>空白的等级、防御或抗性不视为怪物实测值；计算沿用原版默认。基础防御以 Lv100 为锚，实际防御由引擎按等级计算。</p>
    <label v-for="{ key, label, min, max, step } in fields" :key="key">{{ label }}
      <input type="number" :min="min" :max="max" :step="step" :value="draft[key]" :placeholder="`沿用默认：${catalog.targetDefaults[key]}`"
        @input="patch({ [key]: $event.target.value })">
    </label>
    <label v-for="element in Object.keys(catalog.targetDefaults.resist)" :key="element">{{ element }}抗性（%）
      <input type="number" min="-100" max="200" step="any" :value="draft.resist[element] ?? ''" :placeholder="`沿用默认：${catalog.targetDefaults.resist[element]}%`"
        @input="patch({ resist: { ...draft.resist, [element]: $event.target.value } })">
    </label>
  </fieldset>
</template>
