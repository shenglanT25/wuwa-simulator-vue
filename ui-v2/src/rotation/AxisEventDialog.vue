<script setup>
import { computed, ref } from 'vue'
import { EVENT_TYPES, eventLabel } from './axisEvent.js'
import { eventFieldsFor } from './axisEventFields.js'

const props = defineProps({ members: Array, apply: Function, targetOptions: { type: Array, default: () => [] } })
const dialog = ref(null)
const draft = ref(null)
const editingKey = ref(null)
const message = ref('')
const selectedMember = computed(() => props.members.find(member => [member.key, member.name].includes(draft.value?.chr)))
const modes = computed(() => selectedMember.value?.echo?.modes ?? [])
const fields = computed(() => eventFieldsFor(draft.value?.event))

function open(row = null) {
  const member = props.members.find(item => [item.key, item.name].includes(row?.chr)) ?? props.members[0]
  editingKey.value = row?.key ?? null
  draft.value = {
    t: row?.t ?? 0,
    chr: member?.key ?? '',
    event: row?.event ?? 'fieldEnter',
    mode: row?.mode ?? member?.echo?.mode ?? '',
    target: row?.target ?? '',
    hpAfter: row?.hpAfter ?? '',
    note: row?.note ?? '',
  }
  message.value = ''
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function openBefore(row, eventType) {
  const member = props.members.find(item => [item.key, item.name].includes(row?.chr)) ?? props.members[0]
  editingKey.value = null
  draft.value = {
    t: Math.max(0, (Number(row?.t) || 0) - 0.5),
    chr: member?.key ?? row?.chr ?? '',
    event: eventType,
    mode: member?.echo?.mode ?? '',
    target: '',
    hpAfter: '',
    note: '',
  }
  message.value = ''
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function changeCharacter(value) {
  draft.value.chr = value
  const member = props.members.find(item => item.key === value)
  if (!member?.echo?.modes?.includes(draft.value.mode)) draft.value.mode = member?.echo?.mode ?? ''
}

function close() {
  dialog.value.close()
}
function reset() {
  draft.value = null
  editingKey.value = null
}

function commit() {
  const error = props.apply(draft.value, editingKey.value)
  if (error) {
    message.value = error
    return
  }
  dialog.value.close()
}

defineExpose({ open, openBefore, close })
</script>

<template>
  <dialog ref="dialog" class="axis-event-dialog" aria-label="轴级事件编辑器" data-event-dialog @close="reset" @click.self="dialog.close()">
    <header class="drawer-header">
      <h2>{{ editingKey == null ? '添加事件' : '编辑事件' }}</h2>
      <button type="button" autofocus @click="close">关闭</button>
    </header>
    <form v-if="draft" @submit.prevent="commit">
      <p class="event-type-hint">字段会随事件类型自动变化</p>
      <div class="event-fields">
        <label>事件类型
          <select v-model="draft.event" aria-label="事件类型">
            <option v-for="(label, value) in EVENT_TYPES" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <label v-if="fields.includes('chr')">角色
          <select :value="draft.chr" aria-label="事件角色" @change="changeCharacter($event.target.value)">
            <option v-for="member in members" :key="member.key" :value="member.key">{{ member.name }}</option>
          </select>
        </label>
        <label v-if="fields.includes('t')">时间（秒）
          <input v-model.number="draft.t" type="number" min="0" step="any" inputmode="decimal" aria-label="事件时间（秒）" required>
        </label>
        <label v-if="fields.includes('mode')">目标模态
          <select v-model="draft.mode" aria-label="事件目标模态">
            <option value="">不指定</option>
            <option v-for="mode in modes" :key="mode" :value="mode">{{ mode }}</option>
          </select>
          <small>仅「切换模态」事件显示。</small>
        </label>
        <label v-if="fields.includes('target')">目标
          <input
            v-model="draft.target" type="text" aria-label="事件目标"
            :list="targetOptions.length ? 'axis-event-targets' : undefined"
            :placeholder="draft.event === 'switchTarget' ? '必填：切到哪一只' : '可选目标标识'"
            :required="draft.event === 'switchTarget'"
          >
          <datalist v-if="targetOptions.length" id="axis-event-targets">
            <option v-for="option in targetOptions" :key="option" :value="option"></option>
          </datalist>
          <small v-if="targetOptions.length">候选来自当前多怪队列；也可手填名字／id／「怪」别名。</small>
        </label>
        <label v-if="fields.includes('hpAfter')">受击后血量
          <input v-model.number="draft.hpAfter" type="number" min="0" step="any" inputmode="decimal" aria-label="受击后血量" placeholder="可选">
          <small>仅「受击」事件显示，填写本次受击后的血量。</small>
        </label>
        <label v-if="fields.includes('note')" class="event-note">备注
          <input v-model="draft.note" type="text" aria-label="事件备注" placeholder="可选">
        </label>
      </div>
      <p class="event-hint">
        {{ eventLabel(draft) }}行只记录事件，不产生伤害或命中。
        <template v-if="draft.event === 'switchTarget'">切目标会清空上一只怪的目标状态（效应层数与偏谐槽）并把目标作用域资源换到新目标；单怪队列下无效。</template>
      </p>
      <footer>
        <button type="submit">{{ editingKey == null ? '添加事件' : '应用事件' }}</button>
        <button type="button" @click="close">取消</button>
        <p v-if="message" role="alert">{{ message }}</p>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.axis-event-dialog {
  width: min(34rem, calc(100% - 2rem)); max-height: calc(100dvh - 2rem); padding: 1rem;
  color: var(--text); background: var(--background); border: 1px solid var(--line);
  border-radius: .65rem; overflow: auto; overscroll-behavior: contain;
}
.axis-event-dialog::backdrop { background: rgb(0 0 0 / 58%); }
.event-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .65rem; }
.event-fields label { display: grid; gap: .2rem; color: var(--muted); font-size: .85rem; }
.event-fields label small { color: var(--muted); font-size: .72rem; line-height: 1.3; }
.event-type-hint { margin: 0 0 .55rem; padding: .35rem .5rem; color: var(--accent); background: var(--surface); border-inline-start: 3px solid var(--accent); border-radius: .3rem; font-size: .82rem; }
.event-fields input, .event-fields select {
  width: 100%; min-width: 0; padding: .4rem .5rem; font: inherit; color: var(--text);
  background: var(--surface); border: 1px solid var(--line); border-radius: .35rem;
}
.event-note { grid-column: 1 / -1; }
.event-hint { color: var(--muted); font-size: .82rem; }
footer { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
footer p { margin: 0; color: var(--danger); }
@media (max-width: 520px) {
  .event-fields { grid-template-columns: minmax(0, 1fr); }
  .event-note { grid-column: auto; }
}
</style>
