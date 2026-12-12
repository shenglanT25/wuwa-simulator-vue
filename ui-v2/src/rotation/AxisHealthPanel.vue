<script setup>
import { computed, ref, shallowRef } from 'vue'
import { priorities } from './axisHealth.js'

const emit = defineEmits(['locate'])
const dialog = ref(null), filter = ref('')
const issues = shallowRef([])
const notes = ref('')
const counts = computed(() => priorities.map(priority => ({
  priority, count: issues.value.filter(issue => issue.priority === priority).length,
})))
const visible = computed(() => issues.value.filter(issue => !filter.value || filter.value === issue.priority))
function open(list, scope) {
  issues.value = list
  notes.value = scope
  filter.value = ''
  dialog.value.showModal()
}
function locate(issue) {
  dialog.value.close()
  emit('locate', issue)
}
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="axis-health" aria-labelledby="axis-health-title" @click.self="dialog.close()"
    @keydown.ctrl.z.stop @keydown.ctrl.y.stop>
    <header>
      <h2 id="axis-health-title">轴体检</h2>
      <button type="button" autofocus @click="dialog.close()">关闭</button>
    </header>
    <p>{{ notes }}</p>
    <div class="filters" role="group" aria-label="按优先级筛选">
      <button type="button" :aria-pressed="!filter" @click="filter = ''">全部 {{ issues.length }}</button>
      <button v-for="{ priority, count } in counts" :key="priority" type="button" :data-filter="priority"
        :aria-pressed="filter === priority" @click="filter = priority">{{ priority }} · {{ count }}</button>
    </div>
    <p v-if="!visible.length" role="status">{{ filter ? '此级别没有问题' : '已检查范围内未发现问题' }}</p>
    <ol v-else aria-label="体检结果">
      <li v-for="(issue, index) in visible" :key="index" :data-priority="issue.priority" :data-issue="issue.code">
        <div>
          <b>{{ issue.priority }}</b> · {{ issue.rowIndex == null ? '输出轴' : `第 ${issue.rowIndex + 1} 步` }}
          <h3>{{ issue.title }}</h3>
          <p>{{ issue.evidence }}</p>
        </div>
        <button type="button" :aria-label="`定位${issue.rowIndex == null ? '输出轴' : `第 ${issue.rowIndex + 1} 步`} · ${issue.title}`"
          @click="locate(issue)">定位</button>
      </li>
    </ol>
  </dialog>
</template>

<style scoped>
.axis-health { width: min(42rem, 90vw); max-height: 80vh; background: var(--background); color: var(--text); border: 1px solid var(--line); border-radius: .7rem; }
.axis-health::backdrop { background: rgb(0 0 0 / 50%); }
header, li, .filters { display: flex; align-items: center; gap: .6rem; justify-content: space-between; }
h2, h3, p, ol { margin: 0; padding: 0; }
h2 { font-size: 1.15rem; }
p { margin-top: .25rem; color: var(--muted); font-size: .83rem; }
.filters { position: sticky; top: 0; background: var(--background); flex-wrap: wrap; justify-content: start; padding: .7rem 0; }
button { flex: none; padding: .3rem .6rem; border-radius: .35rem; border: 1px solid var(--line); background: var(--surface); color: inherit; cursor: pointer; }
button[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
li { padding-block: .65rem; border-top: 1px solid var(--line); overflow-wrap: anywhere; font-size: .82rem; }
h3 { font-size: .95rem; margin-top: .2rem; }
b { color: var(--accent); }
[data-priority=P0] b, [data-priority=P1] b { color: var(--danger, #ff9e95); }
</style>
