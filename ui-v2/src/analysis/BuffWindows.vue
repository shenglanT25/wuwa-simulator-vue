<script setup>
import { computed, ref, watch } from 'vue'
import { formatTime } from './axisAnalysis.js'
import { analysisBuffGroups } from './analysisBuffs.js'

const props = defineProps({ windows: Array, range: Object, selected: String, snapshotOnly: Boolean,
  members: { type: Array, default: () => [] } })
const emit = defineEmits(['select'])
const page = ref(0), size = 50
const groups = computed(() => analysisBuffGroups(props.windows, props.range))
const visible = computed(() => groups.value.slice(page.value * size, (page.value + 1) * size))
watch(groups, () => { page.value = 0 })
const time = value => Number.isFinite(value) ? `${formatTime(value)} 秒` : '未记录'
const treeGroups = [
  { id: 'skills', label: '技能触发', kinds: ['normal', 'circuit', 'skill', 'liberation', 'intro', 'outro'] },
  { id: 'core', label: '固有／武器／共鸣链', kinds: ['innate', 'weapon', 'chain'] },
  { id: 'echo', label: '声骸套装／首位声骸', kinds: ['set', 'firstEcho'] },
  { id: 'other', label: '其他来源', kinds: ['other'] },
]
const slotLabel = slot => ({ main: '主C', sub1: '副C1', sub2: '副C2' }[slot] ?? slot ?? '角色')
const sections = computed(() => {
  const nodes = props.members.map(member => ({
    key: member.key, name: member.name, label: `${member.name}（${slotLabel(member.slot)}）`,
    groups: treeGroups.map(group => ({ ...group, items: [] })),
  }))
  for (const group of visible.value) {
    const first = group.windows[0]
    const owner = nodes.find(node => node.key === first.ownerKey) ?? nodes.find(node => node.name === first.ownerName)
    if (!owner) continue
    const target = owner.groups.find(item => item.kinds.includes(first.categoryKey)) ?? owner.groups.at(-1)
    target.items.push(group)
  }
  return nodes.map(node => ({ ...node, groups: node.groups.filter(group => group.items.length) })).filter(node => node.groups.length)
})
function coverage(group) {
  if (props.snapshotOnly || group.duration === null) return '—'
  const prefix = group.lowerBound ? '至少 ' : ''
  return `${prefix}${formatTime(group.duration)} 秒${group.ratio === null ? ' / —' : ` / ${(group.ratio * 100).toFixed(1)}%`}`
}
function statusLabel(group) {
  if (props.snapshotOnly) return '仅末次快照'
  if (group.windows.some(item => item.stillOpen)) return '轴末仍开'
  if (group.windows.every(item => item.exact)) return '已确认窗口'
  return '窗口待确认'
}
function windowText(item) {
  return `${time(item.start)} · ${item.actorName} · ${item.label} · ${item.reads.length} 条已关联命中`
}
</script>

<template>
  <section class="analysis-buff-list" aria-label="逐条 Buff 列表">
    <header class="buff-catalog-header">
      <div><h3>逐条 Buff</h3><p>按当前配队角色与来源分类，查看本轴实际触发与覆盖率。</p></div>
    </header>
    <p v-if="snapshotOnly" class="analysis-empty">仅末次快照，历史覆盖率未记录。</p>
    <p v-if="!groups.length" class="analysis-empty">当前筛选下没有 Buff 窗口。</p>
    <p v-else class="analysis-track-key">覆盖率按所选区间中已确认的窗口计算；分类与命名和行编辑器「逐条 Buff」一致。</p>
    <section v-for="member in sections" :key="member.key" class="analysis-buff-member" :data-buff-member="member.key">
      <h4>{{ member.label }}</h4>
      <section v-for="group in member.groups" :key="group.id" class="analysis-buff-source-group" :data-buff-group="group.id">
        <h5>{{ group.label }}</h5>
        <ul>
          <li v-for="item in group.items" :key="item.key">
            <div class="buff-copy">
              <span class="buff-category-text">{{ item.windows[0].categoryLabel }}</span>
              <button type="button" class="buff-name" :title="`${item.windows[0].categoryLabel} · ${item.name}`"
                @click="emit('select', { ...item.windows[0], kind: 'window', t: item.windows[0].triggerAt ?? item.windows[0].start })">{{ item.name }}</button>
              <small class="buff-meta"> · {{ item.windows.length }} 条窗口 · 覆盖 {{ coverage(item) }}</small>
            </div>
            <strong class="buff-state">{{ statusLabel(item) }}</strong>
            <details class="analysis-buff-windows">
              <summary>窗口明细</summary>
              <ul>
                <li v-for="windowItem in item.windows" :key="windowItem.key">
                  <button type="button" class="analysis-text-button" :aria-pressed="windowItem.key === selected"
                    @click="emit('select', { ...windowItem, kind: 'window', t: windowItem.triggerAt ?? windowItem.start })">{{ windowText(windowItem) }}</button>
                </li>
              </ul>
            </details>
          </li>
        </ul>
      </section>
    </section>
    <div v-if="groups.length > size" class="analysis-pagination">
      <button type="button" :disabled="page === 0" @click="page--">上一页</button><span>第 {{ page + 1 }} / {{ Math.ceil(groups.length / size) }} 页</span>
      <button type="button" :disabled="(page + 1) * size >= groups.length" @click="page++">下一页</button>
    </div>
  </section>
</template>

<style scoped>
.buff-catalog-header { display: flex; flex-wrap: wrap; gap: .4rem .8rem; align-items: start; justify-content: space-between; margin-bottom: .35rem; }
.buff-catalog-header h3 { margin: 0; }
.buff-catalog-header p { margin: .15rem 0 0; color: var(--muted); font-size: .8rem; }
.analysis-buff-member { margin-top: .6rem; padding-top: .45rem; border-top: 1px solid var(--line); }
.analysis-buff-member > h4 { margin: 0 0 .35rem; color: var(--text); font-size: .95rem; }
.analysis-buff-source-group { margin-block: .4rem; }
.analysis-buff-source-group h5 { margin: 0 0 .25rem; color: var(--accent); font-size: .78rem; font-weight: 650; }
.analysis-buff-source-group ul { list-style: none; padding: 0; margin: 0; display: grid; gap: .3rem; }
.analysis-buff-source-group > ul > li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .35rem .6rem; align-items: start; padding: .4rem .5rem; background: var(--surface); border: 1px solid var(--line); border-radius: .35rem; }
.buff-copy { min-width: 0; font-size: .82rem; overflow-wrap: anywhere; }
.buff-category-text { display: block; color: var(--accent); font-size: .72rem; }
.buff-name { padding: 0; color: var(--text); background: none; border: 0; font: inherit; font-weight: 650; text-align: start; text-decoration: underline dotted var(--accent); text-underline-offset: 3px; }
.buff-name:hover { color: var(--accent); }
.buff-meta { color: var(--muted); }
.buff-state { font-size: .78rem; white-space: nowrap; color: var(--muted); }
.analysis-buff-windows { grid-column: 1 / -1; margin: 0; font-size: .78rem; }
.analysis-buff-windows summary { cursor: pointer; color: var(--muted); }
.analysis-buff-windows ul { list-style: none; margin: .25rem 0 0; padding: 0; display: grid; gap: .15rem; }
.analysis-buff-windows li { padding: 0; border: 0; background: none; }
@media (max-width: 720px) {
  .buff-state { white-space: normal; text-align: right; }
}
</style>
