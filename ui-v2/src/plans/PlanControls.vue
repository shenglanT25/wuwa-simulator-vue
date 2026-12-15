<script setup>
import { computed, ref, watch } from 'vue'
import { maxFileBytes } from './planFile.js'

const props = defineProps({ workspace: Object, options: Array })
const emit = defineEmits(['error'])
const { plans, active, source, status, saveState, savedAt, lastError, syncState, saveNow, retryRemote,
  saveAs, setNote, rename, open, newBlank, importFile, selectPreset, exportFile } = props.workspace
const activePreset = props.workspace.activePreset ?? ref(null)
const name = ref('')
const draftNote = ref('')
const picker = ref(null)
const busy = ref(false)
const timeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const saveLabel = computed(() => {
  if (saveState.value === 'saving') return { state: 'saving', text: '保存中…' }
  if (saveState.value === 'dirty') return { state: 'dirty', text: '未保存' }
  if (saveState.value === 'failed') return { state: 'failed', text: `保存失败：${lastError.value || '未知原因'}` }
  return { state: 'saved', text: savedAt.value ? `已保存 ${timeFormat.format(savedAt.value)}` : '已保存' }
})
const verifiedOptions = computed(() => (props.options ?? []).filter(option => (option.category ?? 'verified') === 'verified'))
const pendingOptions = computed(() => (props.options ?? []).filter(option => option.category === 'pending'))
const currentPreset = computed(() => (props.options ?? []).find(option => option.value === activePreset.value) ?? null)
const currentPlan = computed(() => active.value === null ? null : (plans.value.find(plan => plan.name === active.value) ?? null))
// 预设载入后是“当前草稿（基于某预设）”：值始终是 draft，这样再次选择同一个预设也能触发 change 重新载入原轴。
const selectValue = computed(() => active.value !== null ? `plan:${active.value}` : 'draft')
const showDraftOption = computed(() => active.value === null)
const draftOptionLabel = computed(() => currentPreset.value ? `${currentPreset.value.label}（当前草稿）` : '当前草稿（未保存）')
const axisLabel = computed(() => active.value ?? currentPreset.value?.label ?? '当前方案')
const categoryLabel = category => category === 'pending' ? '待核验轴' : '已核验轴'
const trimmedName = computed(() => name.value.trim())
const saveNameLabel = computed(() => active.value === null ? '保存为新方案' : '保存名称')
// 命名框始终回显当前自建方案的已保存名称，避免命名后看不到保存命名、误以为没保存。
watch([active, () => currentPlan.value?.name ?? null], ([value, planName]) => {
  name.value = value !== null ? (planName ?? value) : ''
  if (value === null) draftNote.value = ''
}, { immediate: true })

// 载入另一端会丢弃本机改动：先点一次进入确认态，再点才执行。
const confirming = ref(false)
watch(syncState, () => { confirming.value = false })
function loadRemote() {
  if (!confirming.value) {
    confirming.value = true
    return
  }
  confirming.value = false
  retryRemote()
}
const syncLabel = computed(() => ({
  connecting: '正在连接局域网存档', online: '已同步到电脑存档', offline: '局域网存档未连接',
  conflict: '另一端已更新，本机改动未上传', local: '',
}[syncState.value] ?? ''))

async function saveName() {
  const value = trimmedName.value
  if (!value) {
    emit('error', '请输入方案名称')
    return
  }
  try {
    if (active.value !== null && value === active.value) {
      await saveNow()
      if (saveState.value === 'failed') emit('error', lastError.value || '保存失败')
    } else if (active.value !== null && !plans.value.some(plan => plan.name === value)) {
      rename(value)
    } else {
      saveAs(value, draftNote.value)
    }
    draftNote.value = ''
  } catch (cause) {
    emit('error', cause.message)
  }
}

function saveCopy() {
  const value = trimmedName.value
  if (!value) {
    emit('error', '请输入方案名称')
    return
  }
  try {
    saveAs(value, draftNote.value)
    draftNote.value = ''
  } catch (cause) {
    emit('error', cause.message)
  }
}

function createBlank() {
  const wasDraft = active.value === null
  try {
    if (!newBlank()) throw new Error('新建空白方案失败，当前方案未改变')
    name.value = ''
    draftNote.value = ''
    props.workspace.status.value = wasDraft ? '已新建空白方案，原草稿已另存为自建方案' : '已新建空白方案'
  } catch (cause) {
    emit('error', cause.message)
  }
}

function loadPlan(event) {
  const value = event.currentTarget.value
  event.currentTarget.value = selectValue.value
  if (!value || value === 'draft' || value.startsWith('__none_')) return
  try {
    let ok = false
    if (value.startsWith('preset:')) ok = selectPreset(value.slice('preset:'.length))
    else if (value.startsWith('plan:')) ok = open(value.slice('plan:'.length))
    if (!ok) emit('error', '无法载入所选方案，请检查方案数据')
  } catch (cause) {
    emit('error', `无法载入所选方案：${cause?.message ?? cause}`)
  }
}

function saveNote(event) {
  try {
    if (!setNote(event.target.value)) throw new Error('当前没有选中的自建方案')
  } catch (cause) {
    emit('error', cause.message)
  }
}

async function load(event) {
  const file = event.currentTarget.files[0]
  event.currentTarget.value = ''
  if (!file) return
  busy.value = true
  try {
    if (file.size > maxFileBytes) throw new Error('文件不能超过 2 MiB')
    const ok = importFile(await file.text(), file.name)
    if (!ok) throw new Error('方案数据无法载入或计算失败')
  } catch (cause) {
    emit('error', `无法导入：${cause.message}`)
  } finally {
    busy.value = false
  }
}

function download() {
  try {
    const blob = new Blob([exportFile()], { type: 'application/json' })
    if (blob.size > maxFileBytes) throw new Error('方案文件超过 2 MiB 导入上限')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const filename = axisLabel.value.replace(/[<>:"/\\|?*]/g, '_').replace(/[. ]+$/g, '') || '当前方案'
    link.href = url
    link.download = `鸣潮方案-${filename}.json`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (cause) {
    emit('error', `无法导出：${cause.message}`)
  }
}
</script>

<template>
  <section class="workspace-controls" aria-label="方案管理">
    <div class="heading-controls">
      <button type="button" class="save-now" :data-state="saveLabel.state" @click="saveNow()">保存</button>
      <output class="save-state" :data-state="saveLabel.state" role="status">{{ saveLabel.text }}</output>
      <button v-if="saveLabel.state === 'failed'" type="button" @click="download">导出备份</button>
      <button v-if="syncState === 'offline'" type="button" @click="retryRemote()">重试连接</button>
      <button v-if="syncState === 'conflict'" type="button" :class="{ 'is-confirming': confirming }" @click="loadRemote()">{{ confirming ? '确认放弃本机改动' : '载入另一端' }}</button>
      <span v-if="syncLabel" class="sync-state" :data-state="syncState">{{ syncLabel }}</span>
    </div>
    <div class="heading-controls">
      <label>载入方案
        <select class="axis-select" :value="selectValue" :disabled="busy" @change="loadPlan">
          <option v-if="showDraftOption" value="draft" disabled>{{ draftOptionLabel }}</option>
          <optgroup label="已核验轴">
            <option v-if="!verifiedOptions.length" value="__none_verified" disabled>暂无已核验轴</option>
            <option v-for="option in verifiedOptions" :key="option.value" :value="`preset:${option.value}`">{{ option.label }}</option>
          </optgroup>
          <optgroup label="待核验轴">
            <option v-if="!pendingOptions.length" value="__none_pending" disabled>暂无待核验轴</option>
            <option v-for="option in pendingOptions" :key="option.value" :value="`preset:${option.value}`">{{ option.label }}</option>
          </optgroup>
          <optgroup label="自建轴">
            <option v-if="!plans.length" value="__none_custom" disabled>暂无自建轴（保存在当前浏览器）</option>
            <option v-for="plan in plans" :key="plan.name" :value="`plan:${plan.name}`">{{ plan.name }}</option>
          </optgroup>
        </select>
      </label>
      <details class="plan-file-menu">
        <summary>方案文件</summary>
        <div class="plan-file-actions">
          <form class="plan-save-form" @submit.prevent="saveName">
            <label class="plan-field">方案名称
              <input :value="name" @input="name = $event.target.value" :placeholder="active === null ? '输入方案名称（必填）' : '方案名称'" aria-label="方案名称" maxlength="60" :disabled="busy" required>
            </label>
            <label v-if="active === null" class="plan-field">备注（可选）
              <input :value="draftNote" @input="draftNote = $event.target.value" placeholder="写点说明、来源或待办…" aria-label="新方案备注" maxlength="500" :disabled="busy">
            </label>
            <div class="plan-save-actions">
              <button type="submit" class="plan-save-name" :disabled="busy || !trimmedName">{{ saveNameLabel }}</button>
              <button v-if="active" type="button" :disabled="busy || !trimmedName || trimmedName === active" @click="saveCopy">另存为副本</button>
            </div>
          </form>
          <button type="button" :disabled="busy" @click="download">导出方案（JSON）</button>
          <input ref="picker" type="file" accept=".json,application/json" hidden @change="load">
          <button type="button" :disabled="busy" @click="picker.click()">导入 JSON</button>
          <button type="button" class="plan-new-blank" :disabled="busy" title="新建空白轴；当前方案仍保留在载入方案列表中" @click="createBlank">新建空白方案</button>
        </div>
      </details>
    </div>
    <div v-if="currentPlan || currentPreset || showDraftOption" class="axis-note" data-axis-note>
      <template v-if="currentPlan">
        <label>本轴备注（可选）
          <input :value="currentPlan.note ?? ''" maxlength="500" :disabled="busy"
            placeholder="写点说明、来源或待办…" aria-label="方案备注" @change="saveNote">
        </label>
      </template>
      <template v-else-if="currentPreset">
        <span class="axis-category" :data-category="currentPreset.category || 'verified'">{{ categoryLabel(currentPreset.category) }}</span>
        <span class="axis-note-text">{{ currentPreset.note || '暂无备注' }}</span>
      </template>
      <template v-else>
        <span class="axis-note-text">当前草稿未保存为自建轴；在「方案文件」里输入方案名称并点「保存为新方案」，之后可写备注。自建轴只保存在当前浏览器，可导出 JSON 备份或换设备导入。</span>
      </template>
    </div>
    <p v-if="!plans.length" class="self-built-hint">「自建轴」为空：自建轴保存在当前浏览器（或在本地局域网存档里），GitHub Pages 不会自动读取你电脑上的旧存档；可用「方案文件 → 保存为新方案」创建，或「导入 JSON」恢复。</p>
    <p v-if="status || source" class="import-status" role="status">{{ [status, source && `轴卡来源 ${source}`].filter(Boolean).join(' · ') }}</p>
  </section>
</template>

<style scoped>
.workspace-controls { flex: 1 1 100%; min-width: 0; }
.workspace-controls .axis-select { width: auto; min-width: 14rem; max-width: min(24rem, 100%); }
.workspace-controls input:not([type='file']) {
  width: 10rem;
  max-width: 100%;
  padding: .4rem .55rem;
  font: inherit;
  color: inherit;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: .35rem;
}
.plan-file-menu { position: relative; }
.plan-file-menu summary { cursor: pointer; }
.plan-file-actions { position: absolute; z-index: 20; left: 0; display: grid; gap: .4rem; min-width: 18rem; max-width: calc(100vw - 2rem); padding: .6rem; background: var(--surface); border: 1px solid var(--line); border-radius: .45rem; box-shadow: 0 .4rem 1.2rem rgb(0 0 0 / 22%); }
.plan-save-form { display: grid; gap: .4rem; }
.plan-field { display: grid; gap: .15rem; font-size: .78rem; color: var(--muted); }
.plan-save-form input { width: 100%; }
.plan-save-actions { display: flex; flex-wrap: wrap; gap: .4rem; }
.plan-save-actions button { flex: 1 1 auto; }
.plan-save-name { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); color: var(--accent); font-weight: 650; }
.plan-new-blank { color: var(--muted); }
@media (min-width: 721px) { .plan-file-actions { right: 0; left: auto; } }
@media (max-width: 720px) { .plan-file-menu { flex-basis: 100%; } }
.axis-note { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; margin-top: .4rem; font-size: .82rem; color: var(--muted); }
.axis-note label { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; color: var(--muted); }
.axis-note input { width: min(26rem, 100%); }
.axis-category { flex: 0 0 auto; padding: .08rem .42rem; border-radius: 999px; font-size: .72rem; border: 1px solid var(--line); color: var(--ink); }
.axis-category[data-category="pending"] { border-color: color-mix(in srgb, var(--warn, #d9a441) 55%, var(--line)); }
.axis-note-text { color: var(--muted); }
.self-built-hint { margin: .35rem 0 0; font-size: .78rem; color: var(--muted); line-height: 1.5; }
.import-status { margin: .35rem 0 0; }
.save-now[data-state=failed], .save-state[data-state=failed] { color: var(--danger, #ff9e95); }
.save-state { font-size: .8rem; color: var(--muted); }
.sync-state { font-size: .8rem; color: var(--muted); }
.sync-state[data-state=conflict] { color: var(--danger, #ff9e95); }
.is-confirming { border-color: var(--danger, #ff9e95); color: var(--danger, #ff9e95); }
</style>
