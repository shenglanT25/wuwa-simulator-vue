<script setup>
const props = defineProps({
  graph: { type: Object, required: true },
  states: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['buff-state', 'locate'])
const statusText = { covered: '实际吃到', mixed: '部分吃到', unknown: '无法确认', 'not-covered': '未吃到' }
function change(id, value) {
  emit('buff-state', id, value)
}
function locate(source) {
  if (Number.isInteger(source.rowIndex)) emit('locate', source.rowIndex)
}
</script>

<template>
  <section class="buff-flow-graph" aria-label="Buff 流向图" data-buff-flow-graph>
    <header class="bfg-header">
      <div>
        <h3>Buff 流向图</h3>
        <p>来源动作 → Buff 窗口 → 本次技能命中</p>
      </div>
      <div class="bfg-legend" aria-label="享受情况图例">
        <span class="is-covered">实际吃到</span>
        <span class="is-mixed">部分吃到</span>
        <span class="is-unknown">无法确认</span>
        <span class="is-not-covered">未吃到</span>
      </div>
    </header>
    <div v-if="!graph.nodes.length" class="bfg-empty">本行没有可确认的 Buff 流向。</div>
    <div v-else class="bfg-scroll">
      <div class="bfg-grid" :style="{ '--bfg-rows': graph.nodes.length }">
        <template v-for="node in graph.nodes" :key="node.id">
          <button type="button" class="bfg-source" :class="{ 'is-unknown': node.source.rowIndex == null }"
            :disabled="node.source.rowIndex == null" :data-source-row="node.source.rowIndex ?? ''"
            :title="node.source.rowIndex == null ? '来源未记录' : '定位到来源行'" @click="locate(node.source)">
            <small>来源</small>
            <b>{{ node.source.label }}</b>
            <span v-if="node.source.rowIndex != null">点击定位</span>
            <span v-else>未记录</span>
          </button>
          <div class="bfg-arrow bfg-arrow-source" aria-hidden="true"></div>
          <article class="bfg-node" :class="`is-${node.status}`" :data-buff-node="node.id" :data-buff-status="node.status">
            <div class="bfg-node-head">
              <b>{{ node.name }}</b>
              <strong>{{ statusText[node.status] }}</strong>
            </div>
            <div class="bfg-node-meta">
              <span>{{ node.who }}<template v-if="node.zone"> · {{ node.zone }}</template></span>
              <span>{{ node.hitLabel }}</span>
              <span v-if="node.contributionLabel">乘区贡献：{{ node.contributionLabel }}</span>
            </div>
            <div class="bfg-window">
              <span>{{ node.window.label }}</span>
              <small>{{ node.window.stateLabel }} · {{ node.window.closeLabel }}</small>
            </div>
            <label class="bfg-toggle">
              <span>享受</span>
              <select :value="states[node.id] ?? 'auto'" :aria-label="`${node.name} 享受开关`"
                @change="change(node.id, $event.target.value)">
                <option value="auto">自动</option>
                <option value="on" :disabled="!node.canForceOn">强制享受</option>
                <option value="off">不享受</option>
              </select>
            </label>
          </article>
          <div class="bfg-arrow bfg-arrow-hit" aria-hidden="true"></div>
        </template>
        <aside class="bfg-current" data-current-skill>
          <small>当前技能命中</small>
          <b>{{ graph.currentSkill.actor }} · {{ graph.currentSkill.skill }}</b>
          <span>第 {{ graph.currentSkill.rowIndex + 1 }} 步<template v-if="graph.currentSkill.time != null"> · {{ graph.currentSkill.timeText }} 秒</template></span>
          <strong>{{ graph.currentSkill.hitCount }} 笔命中</strong>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.buff-flow-graph { margin-block: .65rem; padding: .75rem; border: 1px solid var(--line); border-radius: .55rem; background: var(--surface); }
.bfg-header { display: flex; flex-wrap: wrap; gap: .5rem 1rem; align-items: start; justify-content: space-between; margin-bottom: .55rem; }
.bfg-header h3 { margin: 0; font-size: 1rem; }
.bfg-header p { margin: .15rem 0 0; color: var(--muted); font-size: .78rem; }
.bfg-legend { display: flex; flex-wrap: wrap; gap: .3rem; font-size: .72rem; }
.bfg-legend span { padding: .1rem .35rem; border: 1px solid var(--line); border-radius: 999px; }
.bfg-legend .is-covered { color: #65bd80; border-color: #65bd80; }
.bfg-legend .is-mixed { color: #e5c15c; border-color: #e5c15c; }
.bfg-legend .is-unknown { color: var(--muted); border-color: var(--muted); }
.bfg-legend .is-not-covered { color: #f08080; border-color: #f08080; }
.bfg-empty { padding: .8rem; color: var(--muted); font-size: .82rem; text-align: center; }
.bfg-scroll { overflow-x: auto; padding-bottom: .2rem; }
.bfg-grid { min-width: 680px; display: grid; grid-template-columns: minmax(150px, .8fr) 28px minmax(250px, 1.5fr) 28px minmax(155px, .85fr); grid-auto-rows: minmax(96px, auto); column-gap: .35rem; align-items: stretch; }
.bfg-source, .bfg-node, .bfg-current { border: 1px solid var(--line); border-radius: .45rem; padding: .5rem .6rem; background: var(--background); }
.bfg-source { display: flex; flex-direction: column; gap: .2rem; align-items: flex-start; text-align: start; color: inherit; cursor: pointer; }
.bfg-source:disabled { cursor: default; opacity: .75; }
.bfg-source small, .bfg-current small { color: var(--muted); font-size: .7rem; }
.bfg-source b { font-size: .8rem; line-height: 1.35; }
.bfg-source span { margin-top: auto; color: var(--accent); font-size: .7rem; }
.bfg-source.is-unknown span { color: var(--muted); }
.bfg-node { border-inline-start: 4px solid var(--muted); display: flex; flex-direction: column; gap: .3rem; }
.bfg-node.is-covered { border-inline-start-color: #65bd80; }
.bfg-node.is-mixed { border-inline-start-color: #e5c15c; }
.bfg-node.is-unknown { border-inline-start-color: #e5c15c; }
.bfg-node.is-not-covered { border-inline-start-color: #f08080; }
.bfg-node-head { display: flex; gap: .5rem; align-items: start; justify-content: space-between; }
.bfg-node-head b { font-size: .82rem; line-height: 1.35; }
.bfg-node-head strong { flex: none; font-size: .72rem; }
.bfg-node.is-covered .bfg-node-head strong { color: #65bd80; }
.bfg-node.is-mixed .bfg-node-head strong, .bfg-node.is-unknown .bfg-node-head strong { color: #e5c15c; }
.bfg-node.is-not-covered .bfg-node-head strong { color: #f08080; }
.bfg-node-meta, .bfg-window { display: flex; flex-wrap: wrap; gap: .2rem .6rem; color: var(--muted); font-size: .74rem; }
.bfg-window { padding-top: .25rem; border-top: 1px dashed var(--line); }
.bfg-window small { color: var(--muted); }
.bfg-toggle { margin-top: auto; display: flex; align-items: center; gap: .4rem; font-size: .74rem; }
.bfg-toggle select { margin-left: auto; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .3rem; }
.bfg-arrow { align-self: center; height: 2px; background: var(--muted); position: relative; opacity: .75; }
.bfg-arrow::after { content: ''; position: absolute; right: -1px; top: -4px; border-inline-start: 7px solid var(--muted); border-block: 5px solid transparent; }
.bfg-current { grid-column: 5; grid-row: 1 / span var(--bfg-rows); align-self: center; display: flex; flex-direction: column; gap: .35rem; border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
.bfg-current b { font-size: .9rem; line-height: 1.4; }
.bfg-current span { color: var(--muted); font-size: .76rem; }
.bfg-current strong { margin-top: .3rem; color: var(--accent); font-size: .8rem; }
@media (max-width: 720px) { .bfg-grid { min-width: 640px; } }
</style>
