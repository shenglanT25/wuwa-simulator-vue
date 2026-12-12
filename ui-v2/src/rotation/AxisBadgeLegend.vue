<script setup>
import { ref } from 'vue'
import { popoverShift } from './popoverPlacement.js'

const badges = [
  ['手改', '显式修改了倍率、次数、前置或条件等行设置。'],
  ['资源', '填写了资源、消耗或角色专属字段。'],
  ['起手', '本角色的起手行有显式起手值（含 0）。'],
  ['段计划', '本行已启用技能分段计划。'],
  ['切人策略未启用', '旧轴保留了切人策略，但未启用段计划，当前不参与结算。'],
  ['关Buff', '关闭了本行 Buff、效应或辅助效果。'],
  ['派生', '本行存在引擎已归属的自动派生伤害。'],
]
// 悬浮浮窗按触发按钮位置自动定位：水平夹在视口内，下方放不下时向上展开。
const shift = ref(0)
const up = ref(false)
function place(event) {
  const details = event.currentTarget
  shift.value = 0
  up.value = false
  if (!details.open) return
  const summary = details.querySelector('summary')
  const dl = details.querySelector('dl')
  if (!summary || !dl) return
  const rect = summary.getBoundingClientRect()
  const box = dl.getBoundingClientRect()
  shift.value = popoverShift(rect.right, box.width, document.documentElement.clientWidth)
  const spaceBelow = window.innerHeight - rect.bottom
  up.value = spaceBelow < box.height + 8 && rect.top > spaceBelow
}
</script>

<template>
  <details class="badge-legend" @toggle="place">
    <summary>徽标说明</summary>
    <dl :class="{ 'is-up': up }" :style="{ insetInlineEnd: `${-shift}px` }">
      <div v-for="[label, description] in badges" :key="label">
        <dt><span class="row-badge" :data-badge="label">{{ label }}</span></dt>
        <dd>{{ description }}</dd>
      </div>
    </dl>
  </details>
</template>