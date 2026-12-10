<script setup>
import { computed, ref } from 'vue'
import { anomalyKindLabel, anomalySummary, fixDraftMap, fixOptions, fixedSummary, withFix } from './resourceAnomaly.js'

// 行检查器的「资源异常」分区：生成量未知 ⇒ 消耗方/被动方的三个选择（满消耗 / 手填总消耗 / 按已知量）。
// 判定不在本组件：`items`/`gen` 来自 `result.resourceAnomalies`（唯一判定），这里只管展示与提交草稿。
const props = defineProps({ items: { type: Array, default: () => [] }, gen: { type: Array, default: () => [] },
  fixes: { type: Array, default: null }, apply: Function })
const emit = defineEmits(['locate'])
const error = ref('')
const status = ref('')
const manual = ref({})
const draft = computed(() => fixDraftMap(props.fixes))
const visible = computed(() => props.items.length > 0 || props.gen.length > 0)

// 确认写进 row.resourceFixes 时带上**事件指纹**（sig）：上游生成/消耗一变，旧确认自动失效并重新标异常。
function save(item, entry) {
  error.value = ''
  status.value = ''
  const res = item.rid
  const next = withFix(props.fixes, res, entry ? { ...entry, sig: item.sig } : null)
  const message = props.apply({ resourceFixes: next })
  if (message) { error.value = message; return }
  status.value = !entry ? '已取消处置（异常保留）'
    : entry.mode === 'manual' ? '已按手填总消耗重算'
      : entry.mode === 'known' ? '已按已知量确认' : '已按满消耗重算'
  delete manual.value[res]
}
function manualValue(item) {
  const value = manual.value[item.rid]
  if (value != null) return value
  return draft.value[item.rid]?.mode === 'manual' ? String(draft.value[item.rid].amount) : String(fixOptions(item).full ?? '')
}
</script>

<template>
  <fieldset v-if="visible" class="resource-anomaly" data-resource-anomaly>
    <legend>资源异常（生成量未知）</legend>
    <p class="anomaly-note" data-resource-anomaly-note>
      这些资源<b>部分来源</b>的「每次获得多少」原文没给数（轴级输入默认 0）。已知部分已按台账自动结算：
      固定消耗够扣、阈值已达成就只留提示；不够扣、或「消耗全部」有未知来源时才需要选一个处置 ——
      处置只固定<b>本行这一个事件</b>，后续再出现未知生成会重新提示。
    </p>
    <ul v-if="gen.length" class="anomaly-gen" data-resource-anomaly-gen>
      <li v-for="item in gen" :key="`gen-${item.rid}`" :data-gen-res="item.rid">
        <span class="anomaly-tag is-gen">{{ item.param ? '参数未知' : '生成量未知' }}</span>
        <span>本行生成【{{ item.label }}】：{{ item.amount == null ? '—' : item.amount }}</span>
        <small v-if="item.param">外参 {{ (item.paramKeys || []).join('、') }}</small>
        <small v-else-if="item.axisKeys?.length">轴级输入 {{ item.axisKeys.join('、') }}（填了就不再提示）</small>
        <small v-else>{{ item.why }}</small>
      </li>
    </ul>
    <ul v-if="items.length" class="anomaly-list" data-resource-anomaly-list>
      <li v-for="item in items" :key="item.id" :data-anomaly-id="item.id"
        :data-resolved="item.resolved ? 'yes' : 'no'" :data-blocking="item.blocking ? 'yes' : 'no'">
        <div class="anomaly-head">
          <span class="anomaly-tag" :class="item.blocking ? 'is-consume' : 'is-note'">{{ anomalyKindLabel(item.kind) }}</span>
          <span class="anomaly-label">{{ item.label }}</span>
          <span class="anomaly-num">{{ anomalySummary(item) }}</span>
          <span v-if="item.resolved" class="anomaly-ok" data-anomaly-resolved>
            {{ item.fixed ? '已处置 · ' + fixedSummary(item) : '已自动处理' }}
          </span>
        </div>
        <p v-if="item.note" class="anomaly-note-row" data-anomaly-note>{{ item.note }}</p>
        <div class="anomaly-actions">
          <button type="button" data-anomaly-locate @click="emit('locate', item.srcRowIndex)">
            定位来源行（第 {{ item.srcRowIndex + 1 }} 步）
          </button>
          <!-- 参数未知只补参数、分支歧义先明确分支：这两类不给消耗三选一 -->
          <span v-if="item.resolveBy === 'param'" class="anomaly-hint" data-anomaly-param>
            参数未知：请在外部参数表补 {{ (item.paramKeys || []).join('、') || '该参数' }}（补完自动重算）
          </span>
          <span v-else-if="item.resolveBy === 'branch'" class="anomaly-hint" data-anomaly-branch>
            同 code 多分支消耗不明确（{{ item.skill }}）：请明确走哪一支，或手填本次消耗
          </span>
          <template v-else>
            <button type="button" data-anomaly-fix="full" @click="save(item, { mode: 'full' })">
              ① 满消耗（{{ fixOptions(item).full == null ? '全部' : `消耗 ${fixOptions(item).full}` }}）
            </button>
            <label class="anomaly-manual">② 手填总消耗
              <input type="number" min="0" step="1" :max="fixOptions(item).full ?? undefined" data-anomaly-amount
                :value="manualValue(item)" :aria-label="`${item.label} 手填消耗`"
                @input="manual[item.rid] = $event.target.value">
            </label>
            <button type="button" data-anomaly-fix="manual"
              :disabled="manualValue(item) === ''" @click="save(item, { mode: 'manual', amount: manualValue(item) })">按手填重算</button>
            <button type="button" data-anomaly-fix="known" @click="save(item, { mode: 'known' })">
              ③ 按已知量消耗（{{ fixOptions(item).known }}）
            </button>
          </template>
          <button v-if="item.fixed" type="button" data-anomaly-clear @click="save(item, null)">取消处置</button>
        </div>
      </li>
    </ul>
    <p v-if="error" role="alert" class="anomaly-error">{{ error }}</p>
    <p v-else-if="status" role="status" class="anomaly-status">{{ status }}</p>
  </fieldset>
</template>

<style scoped>
.resource-anomaly { min-width: 0; border: 1px solid var(--line); margin: .55rem 0; }
.anomaly-note { margin: .25rem 0; font-size: .8rem; color: var(--muted); }
.anomaly-gen, .anomaly-list { margin: .3rem 0; padding: 0; list-style: none; display: grid; gap: .4rem; }
.anomaly-gen li { display: flex; flex-wrap: wrap; gap: .35rem; align-items: baseline; font-size: .82rem; }
.anomaly-gen small { color: var(--muted); overflow-wrap: anywhere; }
.anomaly-list li { display: grid; gap: .3rem; padding: .35rem .45rem; border: 1px solid var(--line); border-radius: .35rem; }
.anomaly-head { display: flex; flex-wrap: wrap; gap: .35rem; align-items: baseline; font-size: .84rem; }
.anomaly-tag { padding-inline: .3rem; border-radius: .25rem; border: 1px solid var(--line); font-size: .72rem; }
.anomaly-tag.is-consume { border-color: var(--danger, #ff9e95); color: var(--danger, #ff9e95); }
.anomaly-tag.is-note { border-color: var(--accent); color: var(--accent); }
.anomaly-tag.is-gen { color: var(--muted); }
.anomaly-label { font-weight: 650; }
.anomaly-num { color: var(--muted); }
.anomaly-ok { color: var(--accent); }
.anomaly-note-row { margin: 0; font-size: .78rem; color: var(--muted); }
.anomaly-hint { font-size: .78rem; color: var(--accent); }
.anomaly-actions { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; }
.anomaly-actions button { min-height: 30px; }
.anomaly-manual { display: flex; align-items: center; gap: .3rem; font-size: .8rem; }
.anomaly-manual input { width: 5.5rem; min-height: 30px; background: var(--surface); color: inherit;
  border: 1px solid var(--line); border-radius: .3rem; }
.anomaly-error { color: var(--danger, #ff9e95); font-size: .8rem; }
.anomaly-status { color: var(--accent); font-size: .8rem; }
</style>