<script setup>
import { computed, nextTick, ref } from 'vue'
import EchoSlotEditor from './EchoSlotEditor.vue'
import EquipmentPanel from './EquipmentPanel.vue'
import { echoCost } from './echoLoadout.js'
import { createEchoSubTemplateStore } from './echoSubTemplates.js'
import { createEchoLoadoutTemplateStore, extractSubsFromLoadoutTemplate } from './echoLoadoutTemplates.js'

const props = defineProps({ member: Object, catalog: Object, options: Object, apply: Function })
const templates = ref([])
const templateStore = createEchoSubTemplateStore()
const templateName = ref('')
const setFilter = ref('')
const templateMessage = ref('')
const templateError = ref('')
const fullTemplates = ref([])
const fullTemplateStore = createEchoLoadoutTemplateStore()
const fullTemplateName = ref('')
const fullMessage = ref('')
const fullError = ref('')
const subTemplateSourceId = ref('')
const setOptions = computed(() => [...new Set(templates.value.map(item => item.setName).filter(Boolean))])
const visibleTemplates = computed(() => templates.value.filter(item => !setFilter.value || item.setName === setFilter.value))
const setLabel = computed(() => props.catalog?.sets?.find(set => set.id === props.member.set)?.name ?? props.member.set)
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

function refreshTemplates() {
  const result = templateStore.list()
  templates.value = result.templates
  templateError.value = result.error
  const fullResult = fullTemplateStore.list()
  fullTemplates.value = fullResult.templates
  fullError.value = fullResult.error
}

function open(event) {
  opener = event.currentTarget
  message.value = ''
  templateMessage.value = ''
  templateName.value = ''
  setFilter.value = ''
  fullTemplateName.value = ''
  fullMessage.value = ''
  subTemplateSourceId.value = ''
  refreshTemplates()
  loadDraft()
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function close() {
  draft.value = null
  opener?.focus()
}

function templateAction(action, success) {
  templateError.value = ''
  templateMessage.value = ''
  try {
    action()
    refreshTemplates()
    templateMessage.value = success
    return true
  } catch (cause) {
    templateError.value = cause.message
    return false
  }
}

function saveTemplate() {
  const date = new Date().toLocaleDateString('zh-CN')
  const fallback = `${props.member.name}＋${setLabel.value || '未选择套装'}＋${date}`
  if (templateAction(() => templateStore.save(draft.value, templateName.value || fallback, setLabel.value), '副词条模板已保存')) {
    templateName.value = ''
  }
}

function applyTemplate(template) {
  templateError.value = ''
  templateMessage.value = ''
  try {
    const result = templateStore.apply(template, { ...draft.value, modes: props.member.echo.modes }, props.options)
    draft.value = result.draft
    templateMessage.value = ['模板已写入草稿，请确认后点「应用配装并重算」', ...result.warnings].join('；')
  } catch (cause) {
    templateError.value = cause.message
  }
}

function fullTemplateAction(action, success) {
  fullError.value = ''
  fullMessage.value = ''
  try {
    action()
    refreshTemplates()
    fullMessage.value = success
    return true
  } catch (cause) {
    fullError.value = cause.message
    return false
  }
}

function saveFullTemplate() {
  const date = new Date().toLocaleDateString('zh-CN')
  const fallback = `${props.member.name}＋主副词条＋${date}`
  if (fullTemplateAction(() => fullTemplateStore.save(draft.value, fullTemplateName.value || fallback, setLabel.value), '主副词条模板已保存')) {
    fullTemplateName.value = ''
  }
}

function applyFullTemplate(template) {
  fullError.value = ''
  fullMessage.value = ''
  try {
    const result = fullTemplateStore.apply(template, { ...draft.value, modes: props.member.echo.modes }, props.options)
    draft.value = result.draft
    fullMessage.value = ['主副词条模板已写入草稿，请确认后点「应用配装并重算」', ...result.warnings].join('；')
  } catch (cause) {
    fullError.value = cause.message
  }
}

function extractSubTemplate() {
  templateError.value = ''
  templateMessage.value = ''
  const source = fullTemplates.value.find(item => item.id === subTemplateSourceId.value)
  if (!source) {
    templateError.value = '请先选择主副词条模板'
    return
  }
  try {
    templateStore.save(extractSubsFromLoadoutTemplate(source), `${source.name} · 副词条`, source.setName || setLabel.value)
    refreshTemplates()
    templateMessage.value = `已从「${source.name}」仅提取副词条生成模板`
  } catch (cause) {
    templateError.value = cause.message
  }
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
        <label v-if="member.echo.modes.length">默认模态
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
      <fieldset class="echo-full-templates">
        <legend>主副词条模板</legend>
        <p>长期保存五槽主词条与副词条布局；图片导入确认后也会保存到这里，套用时只写入草稿，不直接重算。</p>
        <div class="full-template-actions">
          <label>模板名称
            <input v-model="fullTemplateName" maxlength="60" :placeholder="`${member.name}＋主副词条＋日期`">
          </label>
          <button type="button" @click="saveFullTemplate">保存当前五槽为主副词条模板</button>
        </div>
        <p v-if="fullMessage" role="status">{{ fullMessage }}</p>
        <p v-if="fullError" class="template-error" role="alert">{{ fullError }}</p>
        <ul v-if="fullTemplates.length" class="template-list full-template-list">
          <li v-for="template in fullTemplates" :key="template.id">
            <div class="template-fields">
              <label>名称
                <input :value="template.name" maxlength="60" @change="fullTemplateAction(() => fullTemplateStore.rename(template.id, $event.target.value), '主副词条模板已重命名')">
              </label>
              <span>{{ template.setName || '未记录套装' }} · {{ template.slots.length }} 槽 · 主词条 {{ template.slots.map(slot => slot.main).filter(Boolean).join(' / ') || '未记录' }} · {{ template.slots.reduce((sum, slot) => sum + slot.subs.length, 0) }} 条副词条</span>
              <time :datetime="new Date(template.updatedAt).toISOString()">{{ new Date(template.updatedAt).toLocaleString() }}</time>
            </div>
            <div class="template-buttons">
              <button type="button" @click="applyFullTemplate(template)">套用到草稿</button>
              <button type="button" @click="fullTemplateAction(() => fullTemplateStore.remove(template.id), '主副词条模板已删除')">删除</button>
            </div>
          </li>
        </ul>
        <p v-else>暂无主副词条模板。</p>
      </fieldset>
      <fieldset class="echo-sub-templates">
        <legend>副词条模板</legend>
        <p>长期保存副词条布局，切换角色后仍可套用；不会保存角色身份或 COST、主词条。</p>
        <div class="template-actions sub-extract">
          <label>从主副词条模板提取副词条
            <select v-model="subTemplateSourceId">
              <option value="">选择主副词条模板</option>
              <option v-for="template in fullTemplates" :key="template.id" :value="template.id">{{ template.name }}</option>
            </select>
          </label>
          <button type="button" :disabled="!subTemplateSourceId" @click="extractSubTemplate">仅提取副词条生成模板</button>
        </div>
        <div class="template-actions">
          <label>模板名称
            <input v-model="templateName" maxlength="60" :placeholder="`${member.name}＋${setLabel || '未选择套装'}＋日期`">
          </label>
          <button type="button" @click="saveTemplate">保存当前布局为模板</button>
          <label>按套装筛选
            <select v-model="setFilter">
              <option value="">全部套装</option>
              <option v-for="name in setOptions" :key="name" :value="name">{{ name }}</option>
            </select>
          </label>
        </div>
        <p v-if="templateMessage" role="status">{{ templateMessage }}</p>
        <p v-if="templateError" class="template-error" role="alert">{{ templateError }}</p>
        <ul v-if="visibleTemplates.length" class="template-list">
          <li v-for="template in visibleTemplates" :key="template.id">
            <div class="template-fields">
              <label>名称
                <input :value="template.name" maxlength="60" @change="templateAction(() => templateStore.rename(template.id, $event.target.value), '模板已重命名')">
              </label>
              <span>{{ template.setName || '未记录套装' }} · {{ template.slots.length }} 槽 · {{ template.slots.reduce((sum, slot) => sum + slot.subs.length, 0) }} 条副词条</span>
              <time :datetime="new Date(template.updatedAt).toISOString()">{{ new Date(template.updatedAt).toLocaleString() }}</time>
            </div>
            <div class="template-buttons">
              <button type="button" @click="applyTemplate(template)">套用到草稿</button>
              <button type="button" @click="templateAction(() => templateStore.remove(template.id), '模板已删除')">删除</button>
            </div>
          </li>
        </ul>
        <p v-else>暂无符合条件的模板。</p>
      </fieldset>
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
.echo-full-templates, .echo-sub-templates { margin-top: .8rem; padding: .7rem; border: 1px solid var(--line); border-radius: .45rem; }
.echo-full-templates p, .echo-sub-templates p { margin: .4rem 0; }
.template-actions, .full-template-actions, .template-fields, .template-buttons { display: flex; flex-wrap: wrap; align-items: end; gap: .5rem; }
.template-actions label, .full-template-actions label, .template-fields label { display: grid; gap: .2rem; min-width: 10rem; }
.template-actions input, .template-actions select, .full-template-actions input, .template-fields input { width: 100%; box-sizing: border-box; font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--line); }
.template-list { display: grid; gap: .5rem; margin: .5rem 0 0; padding: 0; list-style: none; }
.template-list li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; padding: .5rem; border-top: 1px solid var(--line); }
.template-list time { color: var(--muted); font-size: .8rem; }
.template-error { color: var(--danger); }
</style>
