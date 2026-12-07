<script setup>
import { formatMatrixWeapon, TEAM_MATRIX_CHAINS, TEAM_MATRIX_FIXED_WEAPONS } from './teamMatrixConfig.js'

const props = defineProps({
  attributes: { type: Array, default: () => [] },
  fixed: { type: Object, required: true },
  chainValues: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['toggle-fixed', 'set-fixed', 'toggle-chain', 'reset'])
const isFixed = attr => props.fixed[attr.id] !== undefined
const selectedChains = attr => props.chainValues[attr.id] ?? TEAM_MATRIX_CHAINS
const fixedOptions = attr => attr.type === 'chain' ? TEAM_MATRIX_CHAINS : TEAM_MATRIX_FIXED_WEAPONS
</script>

<template>
  <section class="team-matrix-config" aria-label="养成对比定量与变化配置">
    <div class="team-matrix-config-head">
      <div>
        <h3>固定／变化配置</h3>
        <p class="team-matrix-note">6 个属性中选 3–6 个定量，其余属性做笛卡尔积。未自定义链值时最少 4 个定量；自定义链值子集时最少 3 个。</p>
      </div>
      <button type="button" :disabled="disabled" @click="emit('reset')">恢复默认</button>
    </div>
    <div class="team-matrix-config-scroll">
      <table class="team-matrix-config-table">
        <thead><tr><th>角色 / 属性</th><th>状态</th><th>定量值</th><th>变化取值</th></tr></thead>
        <tbody>
          <tr v-for="attr in attributes" :key="attr.id">
            <th scope="row">{{ attr.label }}</th>
            <td><label><input type="checkbox" :checked="isFixed(attr)" :disabled="disabled" @change="emit('toggle-fixed', attr)" /> {{ isFixed(attr) ? '定量' : '变化' }}</label></td>
            <td>
              <select v-if="isFixed(attr)" :value="fixed[attr.id]" :disabled="disabled" :aria-label="`${attr.label}定量值`" @change="emit('set-fixed', attr.id, Number($event.target.value))">
                <option v-for="value in fixedOptions(attr)" :key="value" :value="value">{{ attr.type === 'weapon' ? formatMatrixWeapon(value) : `${value} 链` }}</option>
              </select>
              <span v-else class="team-matrix-muted">—</span>
            </td>
            <td>
              <div v-if="!isFixed(attr) && attr.type === 'chain'" class="team-matrix-chain-options" :aria-label="`${attr.label}变化链值`">
                <button v-for="value in TEAM_MATRIX_CHAINS" :key="value" type="button" :disabled="disabled" :class="{ active: selectedChains(attr).includes(value) }" :aria-pressed="selectedChains(attr).includes(value)" @click="emit('toggle-chain', attr, value)">{{ value }}</button>
              </div>
              <span v-else-if="!isFixed(attr)">1 阶 / 5 阶</span>
              <span v-else class="team-matrix-muted">固定</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="team-matrix-note">0 阶＝引擎 0 阶·非完整无武器：移除武器副词条，但仍保留武器白值与 1 阶谐振；队伍视图也会显示 1 阶。</p>
  </section>
</template>
