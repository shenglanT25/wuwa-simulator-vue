<script setup>
import { computed } from 'vue'
import { formatEchoValue } from './echoLoadout.js'

const props = defineProps({ panel: Object })
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const stats = computed(() => {
  const p = props.panel
  return [
    ['攻击', number.format(p.atk)], ['基础攻击', number.format(p.whiteAtk)],
    ['生命上限', number.format(p.life)], ['固定防御', number.format(p.fixedDef ?? 0)], ['防御', number.format(p.def)],
    ['暴击率', `${formatEchoValue(p.crit)}${p.crit > p.effectiveCrit ? `（结算 ${formatEchoValue(p.effectiveCrit)}）` : ''}`],
    ['暴击伤害', formatEchoValue(p.cdm)], [`${p.elem}伤害加成`, formatEchoValue(p.elemBonus)],
    ['共鸣效率', formatEchoValue(p.er)], ['谐度破坏增幅', number.format(p.hb)],
    ['治疗加成', formatEchoValue(p.healBonus ?? 0)],
    ...Object.entries(p.skill).filter(([, value]) => value).map(([type, value]) => [`${type}伤害加成`, formatEchoValue(value)]),
  ]
})
</script>

<template>
  <section aria-label="有效配装面板">
    <h3>有效配装面板</h3>
    <p>按已应用配装显示，含角色基础、突破、声骸、武器及谐振常驻属性。轴内 Buff 与机制修正见行检查器。</p>
    <dl>
      <div v-for="[label, value] in stats" :key="label" :data-panel-stat="label">
        <dt>{{ label }}</dt><dd>{{ value }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
p { color: var(--muted); margin: .3rem 0; font-size: .85rem; }
dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .45rem; margin: .5rem 0; }
dt { font-size: .8rem; }
dd { font-size: 1rem; }
</style>
