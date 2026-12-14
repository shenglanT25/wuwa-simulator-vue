<script setup>
import { computed, ref } from 'vue'
import { normalizeSegPlan, normalizeSwitchPolicy, segmentCountOf, toggleSegmentSelection } from './skillSegmentPlan.js'

const props = defineProps({ row: Object, skill: Object, apply: Function })
const status = ref('')
const count = computed(() => segmentCountOf(props.skill))
const planEnabled = computed(() => props.row?.segPlan != null)
const hasOrphanSwitchPolicy = computed(() => props.row?.switchPolicy != null && props.row?.segPlan == null)
const plan = computed(() => normalizeSegPlan(props.row?.segPlan, count.value) ?? {})
const policy = computed(() => normalizeSwitchPolicy(props.row?.switchPolicy) ?? {})
const mode = computed(() => policy.value.mode ?? 'remainingAction')
const pending = computed(() => props.skill?.segments?.status === 'pending-video' || props.skill?.segments?.calibrated === false)

function applyField(field, value) {
  const ok = props.apply?.(field, value) !== false
  status.value = ok ? '已应用并重算' : '应用失败，请检查输入'
  return ok
}
function togglePlan() {
  applyField('segPlan', planEnabled.value ? undefined : { at: 'last' })
}
function toggleSegment(field, index) {
  applyField('segPlan', toggleSegmentSelection(plan.value, field, index, count.value))
}
function setCancelAfter(event) {
  const value = event.target.value
  applyField('segPlan', { ...plan.value, cancelAfter: value === '' ? undefined : Number(value) })
}
function setAt(event) {
  applyField('segPlan', { ...plan.value, at: event.target.value })
}
function setMode(event) {
  const next = { ...policy.value, mode: event.target.value }
  if (next.mode !== 'frames') delete next.lingerFrames
  else if (next.lingerFrames == null) next.lingerFrames = 0
  applyField('switchPolicy', next)
}
function setLingerFrames(event) {
  const value = event.target.value
  applyField('switchPolicy', { ...policy.value, mode: mode.value, lingerFrames: value === '' ? undefined : Number(value) })
}
function setLeaveFrame(event) {
  const value = event.target.value
  applyField('switchPolicy', { ...policy.value, leaveFrame: value === '' ? undefined : Number(value) })
}
function setKeepPending(event) {
  applyField('switchPolicy', { ...policy.value, keepPendingSegments: event.target.checked })
}
</script>

<template>
  <section v-if="count" class="skill-segment-plan" aria-label="技能段计划">
    <h3>段计划与切人滞留</h3>
    <p v-if="pending" class="seg-plan-pending" role="note" data-seg-plan-pending>
      帧位未校准，段模式不会生效（引擎三重闸未满足）。控件可先编辑并保存。
    </p>
    <p v-if="hasOrphanSwitchPolicy" class="seg-plan-residual" role="alert" data-seg-switch-policy-residual>
      检测到旧轴行残留的 switchPolicy，但该行未启用 segPlan。字段会原样保留、当前不参与结算；启用段计划后才会生效。
    </p>
    <fieldset>
      <legend>段计划（轴行级）</legend>
      <label class="seg-plan-enable">
        <input type="checkbox" :checked="planEnabled" @change="togglePlan"> 为此行启用段计划（默认全打）
      </label>
      <p class="seg-plan-help">轴级「技能分段·段执行」也要打开，且技能帧位已校准，段模式才会生效。</p>
      <fieldset :disabled="!planEnabled" class="seg-plan-fields">
        <legend>只打这几段（only）</legend>
        <div class="seg-choices">
          <label v-for="index in count" :key="`only-${index}`">
            <input type="checkbox" :checked="plan.only?.includes(index - 1)" @change="toggleSegment('only', index - 1)">
            第 {{ index }} 段
          </label>
        </div>
      </fieldset>
      <fieldset :disabled="!planEnabled" class="seg-plan-fields">
        <legend>跳过（skip）</legend>
        <div class="seg-choices">
          <label v-for="index in count" :key="`skip-${index}`">
            <input type="checkbox" :checked="plan.skip?.includes(index - 1)" @change="toggleSegment('skip', index - 1)">
            第 {{ index }} 段
          </label>
        </div>
      </fieldset>
      <p class="seg-plan-help">「只打这几段」与「跳过」互斥；选择一项会清空另一项。</p>
      <div class="seg-plan-grid">
        <label>第几段后取消后摇（cancelAfter）
          <select :disabled="!planEnabled" :value="plan.cancelAfter ?? ''" @change="setCancelAfter">
            <option value="">不取消</option>
            <option v-for="index in count" :key="`cancel-${index}`" :value="index - 1">第 {{ index }} 段后取消后摇</option>
          </select>
        </label>
        <label>加性/资源倍率落点（at）
          <select :disabled="!planEnabled" :value="plan.at ?? 'last'" @change="setAt">
            <option value="last">末段（last）</option>
            <option value="first">首段（first）</option>
          </select>
        </label>
      </div>
      <p class="seg-plan-help">cancelAfter 之后的段不再落地；已经发生的资源扣减不返还。at 只决定加性倍率与资源倍率在哪一段结算一次。</p>
    </fieldset>
    <fieldset :disabled="!planEnabled" data-seg-switch-policy>
      <legend>切人滞留（switchPolicy）</legend>
      <p v-if="!planEnabled" class="seg-plan-help" data-seg-switch-policy-disabled>未启用段计划时，滞留/离场设置不会生效（先在上一组勾「为此行启用段计划」）。</p>
      <div class="seg-plan-grid">
        <label>滞留模式（mode）
          <select :value="mode" @change="setMode">
            <option value="remainingAction">延续到动作结束（remainingAction）</option>
            <option value="frames">按帧数延续（frames）</option>
            <option value="none">立即离场（none）</option>
          </select>
        </label>
        <label>滞留帧数（lingerFrames）
          <input type="number" min="0" step="1" :disabled="mode !== 'frames'" :value="policy.lingerFrames ?? ''" placeholder="0" @change="setLingerFrames">
        </label>
        <label>直接指定离场帧（leaveFrame，可空）
          <input type="number" min="0" step="1" :value="policy.leaveFrame ?? ''" placeholder="留空按模式计算" @change="setLeaveFrame">
        </label>
      </div>
      <label class="seg-plan-enable">
        <input type="checkbox" :checked="!!policy.keepPendingSegments" @change="setKeepPending"> 切人后保留全部未完成段（keepPendingSegments）
      </label>
      <p class="seg-plan-help">滞留只延续动作与未完成段，不算在场。leaveFrame 填写后覆盖模式窗口；帧按 60fps 计。</p>
    </fieldset>
    <p v-if="status" class="seg-plan-status" role="status">{{ status }}</p>
  </section>
</template>

<style scoped>
.skill-segment-plan { min-width: 0; margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.skill-segment-plan h3 { margin-block: 0 .35rem; font-size: .95rem; }
.skill-segment-plan fieldset { min-width: 0; margin-block: .45rem; border: 1px solid var(--line); }
.skill-segment-plan legend { font-size: .85rem; font-weight: 650; }
.seg-plan-pending { margin-block: 0 .45rem; padding: .35rem .45rem; border-inline-start: 3px solid var(--accent); background: var(--background); font-size: .82rem; }
.seg-plan-residual { margin-block: 0 .45rem; padding: .35rem .45rem; border-inline-start: 3px solid var(--danger, #ff9e95); background: var(--background); color: var(--danger, #ff9e95); font-size: .82rem; }
.seg-plan-help { margin: .3rem 0; font-size: .78rem; color: var(--muted); }
.seg-plan-enable { display: flex; align-items: center; gap: .35rem; font-size: .85rem; }
.seg-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: .2rem .5rem; }
.seg-choices label { display: flex; align-items: center; gap: .3rem; min-width: 0; font-size: .82rem; }
.seg-plan-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .6rem; }
.skill-segment-plan label { min-width: 0; }
.skill-segment-plan select, .skill-segment-plan input[type=number] { width: 100%; min-width: 0; color: inherit; background: var(--background); border: 1px solid var(--line); border-radius: .35rem; }
.seg-plan-status { margin: .35rem 0 0; font-size: .8rem; color: var(--muted); }
@media (max-width: 720px) {
  .seg-plan-grid { grid-template-columns: 1fr; }
  .seg-choices { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
