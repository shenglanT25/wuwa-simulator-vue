<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { recognizeEchoImage } from './echoImageOcr.js'
import { parseEchoImageOcr } from './echoImageParser.js'
import { SET_LABELS } from './echoImageData.js'
import { createEchoLoadoutTemplateStore } from './echoLoadoutTemplates.js'

const props = defineProps({ members: Array, catalog: Object, applyLoadout: Function })
const file = ref(null)
const previewUrl = ref('')
const loadouts = ref([])
const selectedIndex = ref(0)
const targetKey = ref('')
const busy = ref(false)
const progress = ref(0)
const status = ref('')
const error = ref('')
const picker = ref(null)
const jsonPicker = ref(null)
const loadoutTemplateStore = createEchoLoadoutTemplateStore()
const loadoutTemplates = ref([])
const loadoutTemplateName = ref('')
const templateStatus = ref('')
const templateError = ref('')

const selected = computed(() => loadouts.value[selectedIndex.value] ?? null)
const jsonText = computed(() => selected.value ? JSON.stringify(selected.value, null, 2) : '')
const targetMembers = computed(() => props.members ?? [])
const canApply = computed(() => Boolean(selected.value && targetKey.value && !busy.value))
const setOptions = computed(() => Object.entries(SET_LABELS).filter(([id]) => id !== 'none').map(([id, name]) => ({ id, name })))
const templatePlaceholder = computed(() => selected.value
  ? `${selected.value.character || '配装'}＋${selected.value.setName || SET_LABELS[selected.value.set] || '主副词条'}＋日期`
  : '主副词条模板名称')

function refreshLoadoutTemplates() {
  const result = loadoutTemplateStore.list()
  loadoutTemplates.value = result.templates
  if (result.error) templateError.value = result.error
}

onMounted(refreshLoadoutTemplates)

function chooseTarget(loadout) {
  const match = targetMembers.value.find(member => member.key === loadout?.characterKey || member.name === loadout?.character)
  targetKey.value = match?.key ?? targetMembers.value[0]?.key ?? ''
}

function selectLoadout(index) {
  selectedIndex.value = index
  chooseTarget(loadouts.value[index])
}

function resetResult(message = '') {
  loadouts.value = []
  selectedIndex.value = 0
  targetKey.value = ''
  progress.value = 0
  error.value = ''
  templateStatus.value = ''
  templateError.value = ''
  loadoutTemplateName.value = ''
  status.value = message
}

function chooseFile(event) {
  const next = event.target.files?.[0] ?? null
  event.target.value = ''
  if (!next) return
  if (!next.type.startsWith('image/')) { error.value = '请选择 PNG、JPG 或 WebP 图片'; return }
  if (next.size > 20 * 1024 * 1024) { error.value = '图片超过 20 MiB，请压缩后重试'; return }
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  file.value = next
  previewUrl.value = URL.createObjectURL(next)
  resetResult('图片已选择，点「开始离线识别」。')
}

async function recognize() {
  if (!file.value || busy.value) return
  busy.value = true
  error.value = ''
  progress.value = 0
  status.value = '正在加载离线中文 OCR…'
  try {
    const ocr = await recognizeEchoImage(file.value, { onProgress: value => { progress.value = value } })
    const results = parseEchoImageOcr(ocr, props.catalog)
    if (!results.length) throw new Error('没有识别到角色卡，请确认是库街区导出的完整配装图片')
    loadouts.value = results
    selectLoadout(0)
    status.value = `识别完成，共找到 ${results.length} 个角色。请复核警告后导出或应用。`
  } catch (cause) {
    error.value = cause.message || '识别失败，请换一张更清晰的图片'
    status.value = ''
  } finally {
    busy.value = false
  }
}

function download() {
  if (!selected.value) return
  const blob = new Blob([jsonText.value], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${selected.value.character}-完整配装.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  status.value = '已导出完整配装 JSON。'
}

function apply() {
  if (!canApply.value) return
  const message = props.applyLoadout(targetKey.value, selected.value)
  error.value = message
  status.value = message ? '' : `已应用到${targetMembers.value.find(member => member.key === targetKey.value)?.name ?? '当前角色'}并重算。`
}

function saveExtractedTemplate() {
  templateStatus.value = ''
  templateError.value = ''
  if (!selected.value) return
  if (!Array.isArray(selected.value.slots) || selected.value.slots.length !== 5) {
    templateError.value = '需要识别到 5 个声骸槽后才能保存为主副词条模板'
    return
  }
  const date = new Date().toLocaleDateString('zh-CN')
  const setName = selected.value.setName || SET_LABELS[selected.value.set] || ''
  const fallback = `${selected.value.character || '配装'}＋${setName || '主副词条'}＋${date}`
  try {
    const saved = loadoutTemplateStore.save(selected.value, loadoutTemplateName.value || fallback, setName)
    refreshLoadoutTemplates()
    loadoutTemplateName.value = ''
    templateStatus.value = `已确认提取并保存为主副词条模板「${saved.at(-1)?.name ?? fallback}」，可在任一角色「高级配装 → 主副词条模板」中套用。`
  } catch (cause) {
    templateError.value = cause.message
  }
}

async function importJson(event) {
  const next = event.target.files?.[0] ?? null
  event.target.value = ''
  if (!next) return
  try {
    const data = JSON.parse(await next.text())
    if (data?.schema !== 'ww-echo-loadout/1' || !Array.isArray(data.slots) || data.slots.length !== 5) {
      throw new Error('请选择本页导出的完整配装 JSON')
    }
    loadouts.value = [data]
    selectLoadout(0)
    error.value = ''
    status.value = '完整配装 JSON 已载入，可复核后应用。'
  } catch (cause) {
    error.value = cause.message
  }
}

watch(selectedIndex, () => chooseTarget(loadouts.value[selectedIndex.value]))
onBeforeUnmount(() => { if (previewUrl.value) URL.revokeObjectURL(previewUrl.value) })
</script>

<template>
  <section class="echo-image-import" aria-labelledby="echo-image-title">
    <header class="import-heading">
      <div>
        <h2 id="echo-image-title" data-axis-page-title="echo-import" tabindex="-1">库街区配装图片导入</h2>
        <p>离线识别库街区导出的角色配装截图，提取五槽主词条与副词条；确认后可保存为主副词条模板或直接应用到角色。图片不会上传。</p>
      </div>
      <button type="button" @click="picker.click()" :disabled="busy">选择配装图片</button>
      <input ref="picker" type="file" accept="image/png,image/jpeg,image/webp" hidden @change="chooseFile">
    </header>

    <div v-if="previewUrl" class="image-preview">
      <img :src="previewUrl" alt="待识别的库街区配装图片预览">
    </div>

    <div class="import-actions">
      <button type="button" :disabled="!file || busy" @click="recognize">{{ busy ? '正在识别…' : '开始离线识别' }}</button>
      <label>或导入完整配装 JSON
        <button type="button" :disabled="busy" @click="jsonPicker.click()">选择 JSON</button>
        <input ref="jsonPicker" type="file" accept=".json,application/json" hidden @change="importJson">
      </label>
      <progress v-if="busy" :value="progress" max="100" :aria-label="`识别进度 ${progress}%`"></progress>
    </div>

    <p v-if="status" role="status">{{ status }}</p>
    <p v-if="error" role="alert" class="import-error">{{ error }}</p>

    <template v-if="loadouts.length">
      <div class="character-tabs" role="tablist" aria-label="识别到的角色">
        <button v-for="(loadout, index) in loadouts" :key="`${loadout.character}-${index}`" type="button"
          role="tab" :aria-selected="selectedIndex === index" :class="{ active: selectedIndex === index }" @click="selectLoadout(index)">
          {{ loadout.character }} · {{ loadout.setName || '套装待确认' }}
        </button>
      </div>

      <div v-if="selected" class="loadout-review">
        <div class="review-fields">
          <label>应用至队伍角色
            <select v-model="targetKey">
              <option v-for="member in targetMembers" :key="member.key" :value="member.key">{{ member.name }}</option>
            </select>
          </label>
          <label>共鸣链
            <select v-model.number="selected.chain">
              <option v-for="n in 7" :key="n" :value="n - 1">{{ n - 1 }} 链</option>
            </select>
          </label>
          <label>武器
            <input v-model="selected.weaponName" placeholder="未识别时可留空">
          </label>
          <label>套装
            <select v-model="selected.set" @change="selected.setName = SET_LABELS[selected.set] || ''">
              <option v-for="set in setOptions" :key="set.id" :value="set.id">{{ set.name }}</option>
            </select>
          </label>
          <label>首位声骸
            <input v-model="selected.first4c" placeholder="4C 声骸名">
          </label>
        </div>

        <ul v-if="selected.warnings?.length" class="warning-list" aria-label="识别警告">
          <li v-for="warning in selected.warnings" :key="warning">{{ warning }}</li>
        </ul>

        <div class="slot-table-wrap">
          <table>
            <caption>声骸主词条与副词条</caption>
            <thead><tr><th>槽</th><th>声骸</th><th>主词条</th><th>副词条</th></tr></thead>
            <tbody>
              <tr v-for="(slot, index) in selected.slots" :key="index">
                <td>{{ index + 1 }}</td>
                <td>{{ slot.echoName || '未识别' }}<small>COST {{ slot.star }}</small></td>
                <td>{{ slot.main || '未识别' }}<small>{{ slot.mainValue ?? '—' }}{{ slot.main?.includes('率') || slot.main?.includes('伤害') || slot.main?.includes('增伤') || slot.main?.includes('效率') || slot.main?.includes('加成') ? '%' : '' }}</small></td>
                <td>
                  <span v-for="sub in slot.subs" :key="`${sub.k}-${sub.t}`" class="sub-chip" :data-confidence="sub.confidence">
                    {{ sub.k }}{{ sub.t ? ` · ${sub.t}档` : '' }}<small>{{ sub.value }}{{ sub.k.includes('固定') ? '' : '%' }}</small>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <section class="import-template-panel" aria-label="主副词条模板">
          <h3>主副词条模板</h3>
          <p>确认上方识别结果后保存；保存后可在「高级配装 → 主副词条模板」中套用，也可在「副词条模板」中选择它仅提取副词条。</p>
          <div class="import-template-row">
            <label>模板名称
              <input v-model="loadoutTemplateName" maxlength="60" :placeholder="templatePlaceholder">
            </label>
            <button type="button" @click="saveExtractedTemplate">确认提取并保存为主副词条模板</button>
          </div>
          <p v-if="templateStatus" role="status">{{ templateStatus }}</p>
          <p v-if="templateError" class="import-error" role="alert">{{ templateError }}</p>
          <ul v-if="loadoutTemplates.length" class="import-template-list">
            <li v-for="template in loadoutTemplates" :key="template.id">
              <strong>{{ template.name }}</strong>
              <small>{{ template.setName || '未记录套装' }} · {{ template.slots.length }} 槽 · 主词条 {{ template.slots.map(slot => slot.main).filter(Boolean).join(' / ') || '未记录' }} · {{ template.slots.reduce((sum, slot) => sum + slot.subs.length, 0) }} 条副词条</small>
            </li>
          </ul>
        </section>

        <details class="json-preview">
          <summary>完整配装 JSON</summary>
          <pre>{{ jsonText }}</pre>
        </details>

        <div class="review-actions">
          <button type="button" :disabled="!canApply" @click="apply">应用到所选角色并重算</button>
          <button type="button" :disabled="!selected" @click="download">导出完整配装 JSON</button>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.echo-image-import { display: grid; gap: .85rem; }
.import-heading { display: flex; flex-wrap: wrap; align-items: start; justify-content: space-between; gap: .75rem; }
.import-heading p { margin: .35rem 0 0; color: var(--muted); max-width: 62ch; }
.image-preview { display: grid; place-items: center; padding: .6rem; border: 1px solid var(--line); border-radius: .55rem; background: var(--surface); }
.image-preview img { display: block; max-width: 100%; max-height: 28rem; object-fit: contain; border-radius: .35rem; }
.import-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
.import-actions label { display: flex; align-items: center; gap: .4rem; color: var(--muted); }
.import-actions progress { inline-size: min(18rem, 100%); accent-color: var(--accent); }
.import-error { color: var(--danger); }
.character-tabs { display: flex; flex-wrap: wrap; gap: .4rem; padding-bottom: .6rem; border-bottom: 1px solid var(--line); }
.character-tabs button[aria-selected=true] { border-color: var(--accent); color: var(--accent); }
.loadout-review { display: grid; gap: .85rem; }
.review-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: .55rem; }
.review-fields label { display: grid; gap: .2rem; color: var(--muted); font-size: .85rem; }
.review-fields input, .review-fields select { width: 100%; min-width: 0; font: inherit; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: .35rem; padding: .35rem .4rem; }
.warning-list { margin: 0; padding: .6rem .9rem .6rem 1.6rem; border: 1px solid var(--warning); border-radius: .45rem; color: var(--warning); }
.slot-table-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: .5rem; }
.slot-table-wrap table { min-width: 46rem; }
.slot-table-wrap caption { padding: .55rem .6rem; text-align: start; }
.slot-table-wrap td { vertical-align: top; }
.slot-table-wrap small { display: block; color: var(--muted); }
.sub-chip { display: inline-block; margin: 0 .35rem .25rem 0; padding: .15rem .35rem; border: 1px solid var(--line); border-radius: .3rem; }
.sub-chip[data-confidence=low] { border-color: var(--warning); color: var(--warning); }
.import-template-panel { padding: .7rem .8rem; border: 1px solid var(--line); border-radius: .45rem; background: var(--surface); }
.import-template-panel h3 { margin: 0 0 .25rem; font-size: .92rem; }
.import-template-panel p { margin: .25rem 0 .45rem; color: var(--muted); font-size: .8rem; }
.import-template-row { display: flex; flex-wrap: wrap; align-items: end; gap: .5rem; }
.import-template-row label { display: grid; gap: .2rem; flex: 1 1 16rem; color: var(--muted); font-size: .82rem; }
.import-template-row input { width: 100%; min-width: 0; font: inherit; color: var(--text); background: var(--background); border: 1px solid var(--line); border-radius: .35rem; padding: .35rem .45rem; }
.import-template-list { list-style: none; margin: .5rem 0 0; padding: 0; display: grid; gap: .3rem; }
.import-template-list li { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .6rem; padding: .35rem .45rem; background: var(--background); border: 1px solid var(--line); border-radius: .3rem; font-size: .8rem; }
.import-template-list small { color: var(--muted); }
.json-preview pre { max-height: 22rem; overflow: auto; padding: .7rem; background: var(--surface); border: 1px solid var(--line); border-radius: .4rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.review-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
