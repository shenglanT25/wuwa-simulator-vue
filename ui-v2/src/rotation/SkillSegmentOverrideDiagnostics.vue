<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  message: String,
  diagnostic: Object,
  repair: Function,
  clear: Function,
})
const status = ref('')
const canRepair = computed(() => Boolean(props.diagnostic?.issues?.some(issue => issue.repairable)))
const rawPreview = computed(() => {
  const raw = props.diagnostic?.raw ?? ''
  return raw.length > 4000 ? `${raw.slice(0, 4000)}\n…（仅预览前 4000 字，原文仍保存在 localStorage）` : raw
})
function run(action, success) {
  const failure = action?.() ?? '未接线'
  status.value = failure || success
}
</script>

<template>
  <section v-if="message || status" class="seg-override-diagnostic" role="alert" data-seg-override-diagnostic>
    <h2>技能帧表本机存档异常</h2>
    <p v-if="message" class="seg-override-diagnostic-message">{{ message }}</p>
    <template v-if="diagnostic">
      <p>存储键：<code>{{ diagnostic.storageKey }}</code>。系统不会自动删字段；请先核对坏键，再选择修复或清空。</p>
      <ul class="seg-override-issues">
        <li v-for="(issue, index) in diagnostic.issues" :key="index" data-seg-override-issue>
          <code>{{ issue.key }}</code>：{{ issue.message }}
          <span v-if="!issue.repairable">（无法自动修复，请清空后重新导入）</span>
        </li>
      </ul>
      <details v-if="diagnostic.raw" class="seg-override-raw">
        <summary>查看损坏原文</summary>
        <pre>{{ rawPreview }}</pre>
      </details>
      <div class="seg-override-actions">
        <button type="button" :disabled="!canRepair" data-seg-override-repair
          @click="run(repair, '已移除坏键并保留合法帧表，重算完成')">修复（移除坏键）</button>
        <button type="button" data-seg-override-clear
          @click="run(clear, '已清空全部本机帧表覆盖，重算完成')">清空全部</button>
      </div>
    </template>
    <p v-if="status" class="seg-override-status" role="status">
      {{ status }}
      <button type="button" @click="status = ''">关闭提示</button>
    </p>
  </section>
</template>

<style scoped>
.seg-override-diagnostic { margin: .5rem; padding: .65rem .75rem; border: 1px solid var(--danger, #ff9e95); border-radius: .4rem; background: var(--surface); }
.seg-override-diagnostic h2 { margin: 0 0 .35rem; font-size: .95rem; }
.seg-override-diagnostic p { margin: .3rem 0; font-size: .82rem; }
.seg-override-diagnostic-message { color: var(--danger, #ff9e95); white-space: pre-wrap; }
.seg-override-issues { margin: .35rem 0; padding-inline-start: 1.2rem; font-size: .82rem; }
.seg-override-issues code, .seg-override-diagnostic code { overflow-wrap: anywhere; }
.seg-override-raw summary { cursor: pointer; font-size: .82rem; color: var(--muted); }
.seg-override-raw pre { max-height: 12rem; overflow: auto; padding: .45rem; font-size: .75rem; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--background); }
.seg-override-actions { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .4rem; }
.seg-override-status { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; }
</style>
