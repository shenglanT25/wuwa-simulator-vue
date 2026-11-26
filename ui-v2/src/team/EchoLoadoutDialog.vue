<script setup>
import { computed, nextTick, ref } from 'vue'
import EchoSlotEditor from './EchoSlotEditor.vue'
import EquipmentPanel from './EquipmentPanel.vue'
import { echoCost } from './echoLoadout.js'

const props = defineProps({ member: Object, options: Object, apply: Function })
const dialog = ref(null)
const draft = ref(null)
const message = ref('')
const cost = computed(() => draft.value ? echoCost(draft.value.slots) : 0)
let opener

function loadDraft() {
  const { slots, subTier, fixedAtk, echo4c, mode } = props.member.echo
  const editableSlots = JSON.parse(JSON.stringify(slots)).map(slot => ({ ...slot, subs: slot.subs ?? [] }))
  draft.value = { slots: editableSlots, subTier, fixedAtk, echo4c, mode }
}

function open(event) {
  opener = event.currentTarget
  message.value = ''
  loadDraft()
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function close() {
  draft.value = null
  opener?.focus()
}

async function commit(reset = false) {
  const error = props.apply(props.member.key, reset ? null : draft.value)
  message.value = error || (reset ? '已恢复来源配装' : '已应用并重算')
  if (reset && !error) {
    await nextTick()
    if (dialog.value?.open) loadDraft()
  }
}
</script>

<template>
  <button class="echo-loadout-open" type="button" aria-haspopup="dialog" @click="open">高级配装</button>
  <dialog ref="dialog" class="echo-loadout-dialog" :aria-label="member.name + ' · 高级配装'" @close="close" @click.self="dialog.close()">
    <header class="drawer-header">
      <h2>{{ member.name }} · 高级配装</h2>
      <button type="button" autofocus @click="dialog.close()">关闭</button>
    </header>
    <EquipmentPanel v-if="draft" :panel="member.echo.panel" />
    <form v-if="draft" @submit.prevent="commit()">
      <p>配装来源 · {{ member.echo.baseSource }}{{ member.echo.customized ? '，已覆盖' : '' }}</p>
      <div class="echo-settings">
        <label>默认副词条档位
          <select v-model.number="draft.subTier">
            <option v-for="tier in options.subTiers" :key="tier.value" :value="tier.value">{{ tier.label }}档</option>
          </select>
        </label>
        <label v-if="member.echo.modes.length">共鸣模态
          <select v-model="draft.mode"><option v-for="mode in member.echo.modes" :key="mode">{{ mode }}</option></select>
        </label>
        <label><input v-model="draft.fixedAtk" type="checkbox"> 启用固定第二主条</label>
        <label><input v-model="draft.echo4c" type="checkbox"> 启用首位声骸加成</label>
      </div>
      <p>总 COST {{ cost }} / {{ options.maxCost }}<strong v-if="cost > options.maxCost"> · 超出上限</strong></p>
      <div class="echo-slots">
        <EchoSlotEditor v-for="(slot, index) in draft.slots" :key="index" v-bind="{ slot, index, options }"
          :default-tier="draft.subTier" :fixed-atk="draft.fixedAtk" @change="draft.slots[index] = $event" />
      </div>
      <footer>
        <button type="submit" :disabled="cost > options.maxCost">应用配装并重算</button>
        <button v-if="member.echo.customized" type="button" @click="commit(true)">恢复来源配装</button>
        <p role="status">{{ message }}</p>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.echo-loadout-open { margin-top: .45rem; }
.echo-loadout-dialog {
  width: min(54rem, calc(100% - 2rem)); max-height: calc(100dvh - 2rem); padding: 1rem;
  background: var(--background); color: var(--text); border: 1px solid var(--line);
  border-radius: .65rem; overflow: auto; overscroll-behavior: contain;
}
.echo-loadout-dialog::backdrop { background: rgb(0 0 0 / 58%); }
.echo-settings, .echo-slots { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .65rem; }
.echo-settings label { display: flex; align-items: center; gap: .35rem; flex-wrap: wrap; }
strong { color: var(--danger); }
footer { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; margin-top: .75rem; }
footer p { margin: 0; }
</style>
