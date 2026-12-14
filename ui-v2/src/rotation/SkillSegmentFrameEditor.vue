<script setup>
import { computed, ref, watch } from 'vue'
import SkillSegmentFrameTable from './SkillSegmentFrameTable.vue'
import SkillSegmentFrameMobileCards from './SkillSegmentFrameMobileCards.vue'
import { blankSegments, cloneSegments, encodeFrameTable, frameValue, readFrameTable } from './skillSegmentFrames.js'
import { validateSegments } from './skillSegmentValidation.js'

// 技能帧表编辑器（parallel/skill-segments-frame-editor）：**本地覆盖**的唯一编辑入口。
// 只改 segments（帧位/状态/来源），不碰 hits 倍率（倍率真源仍是 data 的 hits[]）。
// 没有 segments 的技能也能编辑：按 hits.length 生成全 0 的空白帧表（pending-video，不参与计算）。
const props = defineProps({
  chr: String, skill: Object, override: Object,
  save: Function, reset: Function, clearAll: Function, exportAll: Function, importAll: Function,
})
const emit = defineEmits(['close', 'saved'])
const hits = computed(() => (Array.isArray(props.skill?.hits) ? props.skill.hits : []))
const coopSet = computed(() => new Set((Array.isArray(props.skill?.coopSegments) ? props.skill.coopSegments : []).map(Number)))
function initialDraft() {
  return cloneSegments(props.override?.segments ?? props.skill?.segments) ?? blankSegments(hits.value)
}
const draft = ref(initialDraft())
const blank = computed(() => !props.override && !props.skill?.segments)
const status = ref('')
const errors = computed(() => validateSegments(draft.value, { hitsCount: hits.value.length }))
const showErrors = computed(() => errors.value.slice(0, 4))
const multiplier = step => (Number.isFinite(hits.value[step?.hit]) ? hits.value[step.hit] : '—')
const fileInput = ref(null)
const importTarget = ref('one')
const statusOptions = [
  { value: 'video', label: '视频校准' },
  { value: 'derived', label: '推导' },
  { value: 'pending-video', label: '待视频校准' },
]

// 保存/恢复默认后父层会重算并换一份 override/skill，草稿随之回到「已保存」状态。
watch(() => [props.override?.segments, props.skill?.segments], () => { draft.value = initialDraft() })

function setFrame(index, field, raw) {
  draft.value.steps[index][field] = frameValue(raw)
}
function setStepName(index, raw) {
  draft.value.steps[index].name = raw
}
function setField(field, raw) {
  draft.value[field] = field === 'endFrame' || field === 'fps' ? frameValue(raw) : raw
}
function setStatus(event) {
  draft.value.status = event.target.value
  if (draft.value.status === 'pending-video') draft.value.calibrated = false
}
function setCalibrated(event) {
  draft.value.calibrated = event.target.checked
  if (draft.value.calibrated && draft.value.status === 'pending-video') draft.value.status = 'video'
}
function save() {
  if (errors.value.length) { status.value = `无法保存：${errors.value[0]}`; return }
  const message = props.save?.(props.chr, props.skill?.id, cloneSegments(draft.value)) ?? ''
  if (message) { status.value = message; return }
  const effective = draft.value.calibrated === true && ['video', 'derived'].includes(draft.value.status)
  status.value = effective ? '已保存本地帧表并重算' : '已保存本地帧表并重算 · 帧表未校准，不会参与计算'
  emit('saved')
}
function resetDefault() {
  const message = props.reset?.(props.chr, props.skill?.id) ?? ''
  if (message) { status.value = message; return }
  draft.value = cloneSegments(props.skill?.segments) ?? blankSegments(hits.value)
  status.value = '已恢复默认：删除本机覆盖，重新读取 data 的原始段表'
}
function clearAllOverrides() {
  const message = props.clearAll?.() ?? '未接线'
  status.value = message || '已清空全部本机帧表覆盖并重算'
}
function download(text, filename) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (cause) { status.value = `无法导出：${cause.message}` }
}
function exportOne() {
  download(encodeFrameTable(props.chr, props.skill?.id, cloneSegments(draft.value)),
    `技能帧表-${props.skill?.name || '当前技能'}.json`)
  status.value = '已导出当前帧表 JSON（未保存的改动也一并导出）'
}
function exportAllOverrides() {
  const text = props.exportAll?.() ?? ''
  if (!text) { status.value = '导出全部失败：本地存储不可用'; return }
  download(text, '技能帧表-全部本地覆盖.json')
  status.value = '已导出全部本地帧表'
}
function pick(kind) {
  importTarget.value = kind
  fileInput.value?.click()
}
async function loadFile(event) {
  const file = event.currentTarget.files?.[0]
  event.currentTarget.value = ''
  if (!file) return
  const text = await file.text()
  if (importTarget.value === 'all') {
    const result = props.importAll?.(text) ?? { error: '未接线', count: 0 }
    status.value = result.error ? `导入全部失败：${result.error}` : `已导入 ${result.count} 条本地帧表（覆盖同键 ${result.replaced} 条）`
    return
  }
  try {
    const data = readFrameTable(text)
    draft.value = cloneSegments(data.segments)
    const same = data.chr === props.chr && data.code === props.skill?.id
    status.value = same ? '已导入当前帧表（点「保存并重算」生效）' : '已导入其他角色或技能的帧表（与当前技能不同，请核对后保存）'
  } catch (cause) { status.value = `无法导入：${cause.message}` }
}
</script>

<template>
  <section class="seg-frame-editor" aria-label="编辑技能帧表" data-seg-frame-editor>
    <header class="seg-frame-head">
      <h3>编辑技能帧表 · {{ skill?.name || '技能名称未记录' }}</h3>
      <span class="seg-frame-tag" :data-override="override ? 'on' : 'off'">{{ override ? '本机覆盖生效中' : '当前读 data 原始段表' }}</span>
    </header>
    <p v-if="blank" class="seg-frame-blank" role="note" data-seg-frame-blank>
      本技能还没有帧表：已按 {{ hits.length }} 个命中段生成空白帧表（帧位全 0 · 待视频校准）。尚未校准，不会参与计算。
    </p>
    <p class="seg-frame-help">
      帧位是 60fps 的整数帧；倍率与协同标记只读，来自技能原始数据。保存后立即重算，只影响本机。
    </p>
    <div class="seg-frame-globals">
      <label>
        <span class="seg-frame-label">帧率<small class="seg-frame-key">fps</small></span>
        <input type="number" min="1" step="1" :value="draft.fps" @change="setField('fps', $event.target.value)">
      </label>
      <label>
        <span class="seg-frame-label">帧表状态<small class="seg-frame-key">status</small></span>
        <select :value="draft.status" @change="setStatus">
          <option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label class="seg-frame-check">
        <input type="checkbox" :checked="draft.calibrated" @change="setCalibrated">
        <span class="seg-frame-label">已校准<small class="seg-frame-key">calibrated</small></span>
      </label>
      <label>
        <span class="seg-frame-label">动作结束帧<small class="seg-frame-key">endFrame</small></span>
        <input type="number" min="0" step="1" :value="draft.endFrame" @change="setField('endFrame', $event.target.value)">
      </label>
      <label class="seg-frame-wide">
        <span class="seg-frame-label">帧表来源<small class="seg-frame-key">source</small></span>
        <input type="text" :value="draft.source" @input="setField('source', $event.target.value)" placeholder="例如：视频文件 · 第 1831 帧">
      </label>
      <label class="seg-frame-wide">
        <span class="seg-frame-label">备注<small class="seg-frame-key">note</small></span>
        <input type="text" :value="draft.note" @input="setField('note', $event.target.value)" placeholder="为什么是这个帧位">
      </label>
    </div>
    <SkillSegmentFrameTable :steps="draft.steps" :coop-set="coopSet" :multiplier="multiplier"
      @update-name="setStepName" @update-frame="setFrame" />
    <SkillSegmentFrameMobileCards :steps="draft.steps" :coop-set="coopSet" :multiplier="multiplier"
      @update-name="setStepName" @update-frame="setFrame" />
    <ul v-if="showErrors.length" class="seg-frame-errors" data-seg-frame-errors role="alert">
      <li v-for="(message, index) in showErrors" :key="index">{{ message }}</li>
      <li v-if="errors.length > showErrors.length">…共 {{ errors.length }} 条问题</li>
    </ul>
    <div class="seg-frame-actions">
      <button type="button" class="seg-frame-primary" :disabled="errors.length > 0" @click="save">保存并重算</button>
      <button type="button" @click="emit('close')">取消</button>
      <button type="button" :disabled="!override" @click="resetDefault">恢复默认</button>
      <button type="button" @click="exportOne">导出当前帧表 JSON</button>
      <button type="button" @click="pick('one')">导入当前帧表 JSON</button>
      <button type="button" @click="exportAllOverrides">导出全部本地帧表</button>
      <button type="button" @click="pick('all')">导入全部本地帧表</button>
      <button type="button" data-seg-frame-clear-all @click="clearAllOverrides">清空全部本机帧表覆盖</button>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="loadFile">
    </div>
    <p v-if="status" class="seg-frame-status" role="status" data-seg-frame-status>{{ status }}</p>
  </section>
</template>

<style scoped>
.seg-frame-editor { min-width: 0; margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; border: 1px solid var(--line); }
.seg-frame-head { display: flex; flex-wrap: wrap; gap: .4rem .6rem; align-items: baseline; }
.seg-frame-head h3 { margin: 0; font-size: .95rem; }
.seg-frame-tag { padding-inline: .35rem; font-size: .78rem; border: 1px solid var(--line); border-radius: .25rem; color: var(--muted); }
.seg-frame-tag[data-override='on'] { border-color: var(--accent); color: var(--text); }
.seg-frame-blank { margin-block: .4rem; padding: .35rem .45rem; border-inline-start: 3px solid var(--accent); background: var(--background); font-size: .82rem; }
.seg-frame-help { margin: .3rem 0; font-size: .78rem; color: var(--muted); }
.seg-frame-label { min-width: 0; }
.seg-frame-key { margin-inline-start: .25rem; font-size: .68rem; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); font-weight: 400; }
.seg-frame-globals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .45rem .6rem; }
.seg-frame-globals label { display: grid; align-content: start; gap: .2rem; min-width: 0; font-size: .8rem; }
.seg-frame-globals input, .seg-frame-globals select { width: 100%; min-width: 0; box-sizing: border-box; color: inherit; background: var(--background); border: 1px solid var(--line); border-radius: .25rem; }
.seg-frame-globals .seg-frame-wide { grid-column: span 2; }
.seg-frame-check { display: flex; align-items: center; gap: .3rem; }
.seg-frame-check input { width: auto; }
.seg-frame-errors { margin: .3rem 0; padding-inline-start: 1.1rem; color: var(--danger, #ff9e95); font-size: .8rem; }
.seg-frame-actions { display: flex; flex-wrap: wrap; gap: .35rem; }
.seg-frame-primary { border-color: var(--accent); }
.seg-frame-status { margin: .35rem 0 0; font-size: .8rem; color: var(--muted); }
@media (max-width: 720px) {
  .seg-frame-globals { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .seg-frame-globals .seg-frame-wide { grid-column: span 2; }
}
</style>