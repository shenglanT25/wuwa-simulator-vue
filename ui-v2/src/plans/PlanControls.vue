<script setup>
import { ref } from 'vue'
import { maxFileBytes } from './planFile.js'

const props = defineProps({ workspace: Object, options: Array })
const emit = defineEmits(['error'])
const { plans, active, source, status, saveAs, rename, open, importFile, selectPreset, exportFile } = props.workspace
const name = ref('')
const picker = ref(null)
const busy = ref(false)

function save(action = saveAs) {
  try {
    action(name.value)
    name.value = ''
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
</style>
