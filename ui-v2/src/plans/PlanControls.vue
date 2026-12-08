<script setup>
import { computed, ref, watch } from 'vue'
import { maxFileBytes } from './planFile.js'

const props = defineProps({ workspace: Object, options: Array })
const emit = defineEmits(['error'])
const { plans, active, source, status, saveState, savedAt, lastError, syncState, saveNow, retryRemote,
  saveAs, rename, open, duplicateCurrent, importFile, selectPreset, exportFile } = props.workspace
const name = ref('')
const picker = ref(null)
const busy = ref(false)
const timeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const saveLabel = computed(() => {
  if (saveState.value === 'saving') return { state: 'saving', text: '保存中…' }
  if (saveState.value === 'dirty') return { state: 'dirty', text: '未保存' }
  if (saveState.value === 'failed') return { state: 'failed', text: `保存失败：${lastError.value || '未知原因'}` }
  return { state: 'saved', text: savedAt.value ? `已保存 ${timeFormat.format(savedAt.value)}` : '已保存' }
})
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

function save(action = saveAs) {
  try {
    action(name.value)
    name.value = ''
  } catch (cause) {
    emit('error', cause.message)
  }
}

function duplicate() {
  try {
    const name = duplicateCurrent()
    if (!name) throw new Error('复制失败，请检查当前方案；原方案未改变')
    props.workspace.status.value = `已复制为：${name}`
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
    importFile(await file.text(), file.name)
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
    const filename = (active.value ?? '当前方案').replace(/[<>:"/\\|?*]/g, '_')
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
      <label>载入预设
        <select :disabled="busy" value="" @change="selectPreset($event.target.value); $event.target.value = ''">
          <option value="" disabled>选择预设</option>
          <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label>自建方案
        <select :value="active ?? ''" :disabled="busy" @change="open($event.target.value); $event.target.value = active ?? ''">
          <option value="" disabled>当前草稿</option>
          <option v-for="plan in plans" :key="plan.name" :value="plan.name">{{ plan.name }}</option>
        </select>
      </label>
      <button type="button" :disabled="busy" @click="duplicate">复制当前轴</button>
      <form class="heading-controls" @submit.prevent="save()">
        <input v-model="name" placeholder="方案名称" aria-label="方案名称" maxlength="60" :disabled="busy" required>
        <button type="submit" :disabled="busy">另存方案</button>
        <button v-if="active" type="button" :disabled="busy || !name.trim()" @click="save(rename)">重命名</button>
      </form>
      <input ref="picker" type="file" accept=".json,application/json" hidden @change="load">
      <button type="button" :disabled="busy" @click="picker.click()">导入 JSON</button>
      <button type="button" :disabled="busy" @click="download">导出方案</button>
    </div>
    <p v-if="status || source" class="import-status" role="status">{{ [status, source && `轴卡来源 ${source}`].filter(Boolean).join(' · ') }}</p>
  </section>
</template>

<style scoped>
.workspace-controls { flex: 1 1 100%; min-width: 0; }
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
.import-status { margin: .35rem 0 0; }
.save-now[data-state=failed], .save-state[data-state=failed] { color: var(--danger, #ff9e95); }
.save-state { font-size: .8rem; color: var(--muted); }
.sync-state { font-size: .8rem; color: var(--muted); }
.sync-state[data-state=conflict] { color: var(--danger, #ff9e95); }
.is-confirming { border-color: var(--danger, #ff9e95); color: var(--danger, #ff9e95); }
</style>
