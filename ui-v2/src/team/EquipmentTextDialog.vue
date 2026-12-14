<script setup>
import { computed, ref } from 'vue'
import { firstEchoTextOf, setTextOf, weaponTextOf } from './equipmentTexts.js'

const props = defineProps({ member: Object, catalog: Object })
const dialog = ref(null)
const opener = ref(null)
const weaponName = computed(() => props.member.weaponName || '')
const setName = computed(() => props.catalog.sets?.find(set => set.id === props.member.set)?.name ?? props.member.set)
const weaponText = computed(() => weaponTextOf(weaponName.value))
const setEntry = computed(() => setTextOf(props.member.set))
const firstEchoText = computed(() => firstEchoTextOf(props.member.first4c))

function open(event) {
  opener.value = event.currentTarget
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function close() {
  opener.value?.focus()
}
</script>

<template>
  <button class="equipment-text-open" type="button" aria-haspopup="dialog" @click="open">装备文本</button>
  <dialog ref="dialog" class="equipment-text-dialog" :aria-label="member.name + ' · 装备文本'" @close="close" @click.self="dialog.close()">
    <header class="drawer-header">
      <h2>{{ member.name }} · 装备文本</h2>
      <button type="button" autofocus @click="dialog.close()">关闭</button>
    </header>
    <section>
      <h3>武器</h3>
      <p class="equipment-name">{{ weaponName || '未选择武器' }}</p>
      <p v-if="weaponText" class="equipment-text">{{ weaponText }}</p>
      <p v-else class="equipment-missing">本地武器文本未收录{{ weaponName ? `「${weaponName}」` : '当前武器' }}。</p>
    </section>
    <section>
      <h3>声骸套装</h3>
      <p class="equipment-name">{{ setName || '未选择声骸套装' }}</p>
      <p v-if="setEntry?.text" class="equipment-text">{{ setEntry.text }}</p>
      <p v-else class="equipment-missing">本地套装文本未收录{{ setName ? `「${setName}」` : '当前套装' }}。</p>
    </section>
    <section>
      <h3>首位声骸</h3>
      <p class="equipment-name">{{ member.first4c || '未选择首位声骸' }}</p>
      <p v-if="firstEchoText" class="equipment-text">{{ firstEchoText }}</p>
      <p v-else class="equipment-missing">本地首位声骸文本未收录{{ member.first4c ? `「${member.first4c}」` : '当前首位声骸' }}。</p>
    </section>
  </dialog>
</template>

<style scoped>
.equipment-text-open { margin-top: .45rem; }
.equipment-text-dialog {
  width: min(48rem, calc(100% - 1rem)); max-height: calc(100dvh - 1rem); padding: 1rem;
  background: var(--background); color: var(--text); border: 1px solid var(--line);
  border-radius: .65rem; overflow: auto; overscroll-behavior: contain;
}
.equipment-text-dialog::backdrop { background: rgb(0 0 0 / 58%); }
.equipment-text-dialog section + section { margin-top: 1rem; padding-top: .75rem; border-top: 1px solid var(--line); }
.equipment-text-dialog h3 { margin: 0 0 .25rem; }
.equipment-name { margin: 0 0 .4rem; font-weight: 650; }
.equipment-text, .equipment-missing { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.65; }
.equipment-missing { color: var(--muted); }
@media (max-width: 600px) {
  .equipment-text-dialog { width: calc(100% - .5rem); max-height: 92dvh; padding: .75rem; }
}
</style>
