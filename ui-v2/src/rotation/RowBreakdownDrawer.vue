<script setup>
import { computed, ref, watch } from 'vue'
import HitStateDetails from './HitStateDetails.vue'
import BuffStatus from './BuffStatus.vue'
import SpectroApplications from './SpectroApplications.vue'
import SkillOriginal from './SkillOriginal.vue'
import { selectHitFactors } from './rowBreakdown.js'
import { skillOptionLabel } from './skillOptions.js'

const props = defineProps({ row: Object, names: Map, selectedHit: Number, skill: Object, showShaoguangSummary: Boolean,
  followUp: Object, followUpKind: String, unknownGroup: Object, followUpSummary: Object })
const emit = defineEmits(['closed'])
const drawer = ref(null)
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 })
// 技能类型（伤害类型）与施放类型分开标；都取引擎命中的实际记录，缺记录不补造。
const skillTypes = computed(() => props.row?.hits?.[0]?.detail?.types ?? (props.skill?.type ? [props.skill.type] : []))
const castTypes = computed(() => props.row?.hits?.[0]?.detail?.castTypes ?? skillTypes.value)
const followUpFactors = computed(() => props.followUp ? selectHitFactors(props.followUp) : [])
const followUpCasts = computed(() => props.followUp?.detail?.castTypes ?? [])
let restore
watch([() => props.selectedHit, () => props.row?.rowIndex], ([index]) => {
  if (index == null) return
  const hit = drawer.value?.querySelector('[data-selected-hit]')
  hit?.focus({ preventScroll: true })
  hit?.scrollIntoView?.({ block: 'start' })
}, { flush: 'post' })
function open(onClose) {
  restore = onClose
  if (!drawer.value.open) drawer.value.showModal()
  drawer.value.scrollTop = 0
}
function restoreFocus() {
  emit('closed')
  const callback = restore
  restore = null
  callback?.()
}
function close(onClose) {
  if (onClose) restore = onClose
  drawer.value.close()
}
defineExpose({ open, close, isOpen: () => drawer.value.open })
</script>

<template>
  <dialog ref="drawer" class="breakdown-drawer" aria-labelledby="breakdown-title" @close="restoreFocus" @click.self="drawer.close()">
    <header class="drawer-header">
      <h2 id="breakdown-title">行检查器</h2>
      <button type="button" autofocus @click="drawer.close()">关闭</button>
    </header>
    <template v-if="row">
      <p>第 {{ row.rowIndex + 1 }} 步 · {{ names.get(row.chr) ?? row.chr }} · {{ skill ? skillOptionLabel(skill) : row.skill }} · {{ row.t }} 秒</p>
      <p v-if="row.skill !== '进战'" class="skill-types">
        <span>技能类型 <b data-skill-types>{{ skillTypes.join(' / ') || '未记录' }}</b></span>
        <span>施放类型 <b data-cast-types>{{ castTypes.join(' / ') || '未记录' }}</b></span>
      </p>
      <SpectroApplications v-if="row.spectroApplications.length" :applications="row.spectroApplications" />
      <SkillOriginal :key="`${row.rowIndex}:${row.chr}:${row.skill}`" :actor="names.get(row.chr) ?? row.chr" :code="row.skill" :skill="skill" />
    </template>
    <section v-if="followUp" class="breakdown-followup" aria-label="派生伤害详情">
      <h3>派生伤害 · {{ followUp.name || followUp.sid }} · {{ format.format(followUp.dmg) }}</h3>
      <p>{{ format.format(followUp.t) }} 秒 · {{ names.get(followUp.chr) ?? followUp.chr }} · 施放类型 {{ followUpCasts.join(' / ') || '未记录' }}</p>
      <p v-if="followUpKind === 'auto'">引擎记录：本笔由该施放行开启的自动协同结算，未写入可编辑轴行。</p>
      <p v-else>引擎记录：本笔是同一次施放的追加段，未写入可编辑轴行。</p>
      <dl v-if="followUpFactors.length" class="breakdown-factors">
        <div v-for="factor in followUpFactors" :key="factor.key"><dt>{{ factor.label }}<small class="factor-key">{{ factor.key }}</small></dt><dd>{{ format.format(factor.value) }}</dd></div>
      </dl>
      <p v-else>原版未记录这次命中的乘区明细。</p>
    </section>
    <section v-else-if="unknownGroup" class="breakdown-followup" aria-label="来源未确认的命中">
      <h3>来源未确认的自动命中</h3>
      <p>{{ format.format(unknownGroup.second) }} 秒起 · {{ unknownGroup.hits.length }} 笔 · 合计 {{ format.format(unknownGroup.total) }}</p>
      <p>引擎账本没有记录这些命中的来源轴行，因此不计入任何施放行汇总。</p>
      <ul class="unknown-hits">
        <li v-for="hit in unknownGroup.hits" :key="hit.idx">{{ format.format(hit.t) }} 秒 · {{ names.get(hit.chr) ?? hit.chr }} · {{ hit.name || hit.code }} · {{ format.format(hit.dmg) }}</li>
      </ul>
    </section>
    <slot />
    <template v-if="row">
      <p>本行直伤 {{ format.format(row.direct) }}</p>
      <p v-if="followUpSummary" class="followup-summary">
        释放后派生 {{ followUpSummary.count }} 笔 · 合计 {{ format.format(followUpSummary.total) }} · 至第 {{ format.format(followUpSummary.until) }} 秒<template v-if="followUpSummary.auto">（自动协同 {{ followUpSummary.auto }} 笔）</template><template v-if="followUpSummary.attach">（同次施放追加 {{ followUpSummary.attach }} 笔）</template>
      </p>
      <p v-if="row.skill === '进战'">此行记录进战时刻，供原版进战机制判定。</p>
      <p v-else-if="!row.hits.length">原版账本未归属命中到此行。</p>
      <section v-for="(hit, index) in row.hits" :key="hit.idx ?? index" class="breakdown-hit"
        :data-selected-hit="index === selectedHit ? '' : undefined" :tabindex="index === selectedHit ? -1 : undefined">
        <h3>命中 {{ index + 1 }} · {{ hit.name || hit.sid }} · {{ format.format(hit.dmg) }}</h3>
        <button v-if="index === selectedHit" type="button" @click="drawer.scrollTop = 0">回到本行设置</button>
        <dl v-if="hit.factors.length" class="breakdown-factors">
          <div v-for="factor in hit.factors" :key="factor.key"><dt>{{ factor.label }}<small class="factor-key">{{ factor.key }}</small></dt><dd>{{ format.format(factor.value) }}</dd></div>
        </dl>
        <p v-else>原版未记录这次命中的乘区明细。</p>
        <h4>本次命中 Buff 状态</h4>
        <ul v-if="hit.buffs?.length">
          <li v-for="(buff, i) in hit.buffs" :key="i">{{ buff || hit.buffIds?.[i] }} <BuffStatus :status="hit.buffTrace?.find(b => b.id === hit.buffIds[i])?.status" /><BuffStatus v-if="hit.effectBuffIds?.includes(hit.buffIds[i])" status="skill" effect /></li>
        </ul>
        <p v-else>无</p>
        <HitStateDetails :hit="hit" :show-shaoguang="!showShaoguangSummary || !hit.shgSpend" />
      </section>
    </template>
  </dialog>
</template>

<style scoped>
.breakdown-drawer {
  position: fixed; inset: 0 0 0 auto; margin: 0; width: min(34rem, 100%); max-width: 100%;
  height: 100dvh; max-height: 100dvh; padding: 1rem; overflow: auto; overscroll-behavior: contain;
  background: var(--background); color: var(--text); border: 1px solid var(--line);
}
.breakdown-drawer::backdrop { background: rgb(0 0 0 / 58%); }
.breakdown-hit { padding: .75rem; margin-block: .65rem; background: var(--surface); overflow-wrap: anywhere; }
.breakdown-hit[data-selected-hit] { outline: 1px solid var(--accent); outline-offset: -1px; }
.breakdown-factors { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem; }
.breakdown-factors dd { font-size: 1rem; }
.factor-key { margin-inline-start: .3rem; font-size: .7rem; color: var(--muted); }
.breakdown-hit h4 { margin-block: .5rem .2rem; }
.breakdown-hit ul { margin-block: 0; padding-inline-start: 1.3rem; }
.skill-types { display: flex; flex-wrap: wrap; gap: .2rem .9rem; padding: .35rem .5rem; background: var(--surface); border-radius: .4rem; }
.skill-types b { font-weight: 650; color: var(--text); }
.breakdown-followup { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-inline-start: 3px solid var(--accent); overflow-wrap: anywhere; }
.breakdown-followup h3 { margin-block: 0 .35rem; }
.breakdown-followup ul { margin-block: 0; padding-inline-start: 1.2rem; }
.followup-summary { color: var(--muted); }
@media (max-width: 1023px) {
  .breakdown-drawer { inset: auto 0 0; height: 72dvh; border-radius: .8rem .8rem 0 0; }
}
</style>
